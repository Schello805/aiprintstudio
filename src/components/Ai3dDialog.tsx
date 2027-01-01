import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { CheckCircle2, ChevronRight, Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  formatApiCost,
  type Ai3dDiagnostic,
  type Ai3dModel,
  type Ai3dResult,
  type SettingsStatus
} from "../types/studio";
import { SaveExportButton } from "./CommonControls";

export function Ai3dDialog({ close }: { close: () => void }) {
  const [prompt, setPrompt] = useState("Einstöckiges Haus, 80 × 60 × 65 mm, mit überstehendem Satteldach und Schornstein. Mittige Eingangstür mit Stufe, je zwei gleich große eingelassene Fenster vorne und hinten mit Fensterbänken.");
  const [followUp, setFollowUp] = useState("");
  const cancelled = useRef(false);
  const [stopping, setStopping] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [diagnostic, setDiagnostic] = useState<Ai3dDiagnostic>(null);
  const [result, setResult] = useState<Ai3dResult | null>(null);
  const [previousResults, setPreviousResults] = useState<Ai3dResult[]>([]);
  const [apiStatus, setApiStatus] = useState<SettingsStatus | null>(null);
  const [models, setModels] = useState<Ai3dModel[]>([]);
  const [selectedModel, setSelectedModel] = useState("");
  const [loadingModels, setLoadingModels] = useState(false);
  const [modelError, setModelError] = useState("");
  const [reload, setReload] = useState(0);
  const [progress, setProgress] = useState({
    phase: "Anfrage vorbereiten",
    progress: 0,
    estimatedCostEur: null as number | null,
    exactTokenUsage: false,
    inputTokens: 0,
    outputTokens: 0
  });

  const refreshApiStatus = useCallback(async () => {
    if (!window.desktop) return;
    setApiStatus(await window.desktop.getSettingsStatus());
  }, []);

  useEffect(() => {
    void refreshApiStatus();

  }, [refreshApiStatus]);
  useEffect(() => window.desktop?.onAi3dProgress((nextProgress) => setProgress(nextProgress)), []);
  useEffect(() => {
    if (!apiStatus?.openAiConfigured || !window.desktop) return;
    let active = true;
    setLoadingModels(true);
    setModelError("");
    void window.desktop.getAi3dModels().then(list => {
      if (!active) return;
      setModels(list);
      const saved = localStorage.getItem("ai-print-studio.ai3d-model");
      const preferred = saved || "gpt-5.6-terra";
      setSelectedModel(list.some(m => m.id === preferred) ? preferred : "");
      if (!list.length) setModelError("Dieser API-Zugang meldet keine Modelle.");
    }).catch(err => {
      if (!active) return;
      setModels([]);
      setSelectedModel("");
      const message = err instanceof Error ? err.message.replace(/^Error invoking remote method .*?: Error: /, "") : "";
      setModelError(message.includes("HTTP 401")
        ? "OpenAI hat die Anmeldung abgelehnt (HTTP 401). Prüfe deinen API-Schlüssel oder ersetze ihn oben."
        : message || "Modellliste konnte nicht geladen werden.");
    }).finally(() => { if (active) setLoadingModels(false); });
    return () => { active = false; };
  }, [apiStatus?.openAiConfigured, reload]);

  const [inlineApiKey, setInlineApiKey] = useState("");
  const [inlineBusy, setInlineBusy] = useState(false);

  async function saveInlineKey() {
    setInlineBusy(true); setError(null);
    try {
      if (!window.desktop) throw new Error("Die Desktop-Verbindung ist nicht verfügbar.");
      await window.desktop.saveOpenAiKey(inlineApiKey);
      await refreshApiStatus();
      setReload(n => n + 1);
      setInlineApiKey("");
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Der API-Schlüssel konnte nicht gespeichert werden.");
    } finally { setInlineBusy(false); }
  }
  function begin() {
    cancelled.current = false;
    setStopping(false);
    setNotice("");
    setBusy(true);
    setError(null);
    setDiagnostic(null);
  }
  async function cancel() {
    if (!busy || cancelled.current || !window.desktop) return;
    cancelled.current = true;
    setStopping(true);
    try {
      await window.desktop.cancelAi3d();
    } catch {
      setNotice("Abbruch konnte nicht bestätigt werden. Das Ergebnis wird verworfen.");
    }
  }
  function finish(local = false) {
    if (cancelled.current) setNotice(local ? "Beispiel abgebrochen." :
      "Erstellung abgebrochen. Bereits verarbeitete API-Token können Kosten verursachen.");
    setStopping(false);
    setBusy(false);
  }
  async function submit(instruction: string, existing?: Ai3dResult) {
    setProgress({
      phase: "Anfrage vorbereiten",
      progress: 2,
      estimatedCostEur: null as number | null,
      exactTokenUsage: false,
      inputTokens: 0,
      outputTokens: 0
    });
    begin();
    try {
      if (!window.desktop) throw new Error("Prompt zu 3D ist nur in der installierten App verfügbar.");
      const next = await window.desktop.createAi3d(instruction, existing?.plan, selectedModel);
      if (cancelled.current) return;
      if (existing) setPreviousResults((current) => [...current, existing]);
      else setPreviousResults([]);
      setResult(next);
      setFollowUp("");
    } catch (nextError) {
      if (cancelled.current) return;
      const nextDiagnostic = await window.desktop?.getLastAi3dDiagnostic() ?? null;
      if (cancelled.current) return;
      setDiagnostic(nextDiagnostic);
      setError(nextDiagnostic?.message ?? (nextError instanceof Error ? nextError.message : "Das KI-Modell konnte nicht erstellt werden."));
    } finally { finish(); }
  }
  async function loadExample() {
    if (!window.desktop) return;
    begin();
    setProgress(current => ({ ...current, phase:"Beispiel lokal erstellen", progress: 5, estimatedCostEur:null }));
    try {
      const example = await window.desktop.getAi3dExample();
      if (cancelled.current) return;
      setResult(example);
      setPreviousResults([]);
    } catch {
      if (cancelled.current) return;
      setError("Das lokale Beispiel konnte nicht erstellt werden.");
    } finally { finish(true); }
  }
  function undoRevision() {
    setPreviousResults((current) => {
      const previous = current.at(-1);
      if (previous) setResult(previous);
      return current.slice(0, -1);
    });
  }
  const selectedModelDetails = models.find((model) => model.id === selectedModel);
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !busy && close()}>
      <section className="modal ai3d-modal" role="dialog" aria-modal="true" aria-labelledby="ai3d-title">
        <button className="modal-close" onClick={close} disabled={busy} aria-label="Dialog schließen"><X /></button>
        <div className="modal-icon"><Sparkles /></div>
        <p className="eyebrow">KI · VOLLSTÄNDIGES 3D-OBJEKT</p>
        <h2 id="ai3d-title">{result ? "3D-Modell prüfen und weiterentwickeln" : "Prompt zu druckbarer STL"} <span className="beta-badge">BETA</span></h2>
        {(!apiStatus?.openAiConfigured || modelError.includes("HTTP 401")) && (
          <div className="ai-key-inline-panel notice">
            <Sparkles />
            <div style={{ flex: 1 }}>
              <strong>{apiStatus?.openAiConfigured ? "OpenAI API-Schlüssel ersetzen" : "OpenAI API-Schlüssel hinterlegen"}</strong>
              <p>Für Prompt zu 3D wird ein OpenAI API-Schlüssel benötigt. Er wird lokal gespeichert und steht dir direkt ohne Passwort zur Verfügung.</p>
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <input
                  type="password"
                  value={inlineApiKey}
                  onChange={(event) => setInlineApiKey(event.target.value)}
                  placeholder="sk-••••••••••••••••••••"
                  autoComplete="off"
                  spellCheck={false}
                  style={{ flex: 1, padding: "8px 12px", borderRadius: 8, background: "#1c222b", border: "1px solid #333d4b", color: "#f3f4f6" }}
                />
                <button
                  className="primary-button"
                  onClick={() => void saveInlineKey()}
                  disabled={inlineBusy || inlineApiKey.trim().length < 10}
                >
                  {inlineBusy ? "Speichert …" : "Schlüssel speichern"}
                </button>
              </div>
            </div>
          </div>
        )}
        {apiStatus?.openAiConfigured && models.length > 0 && !result && <div className="notice"><CheckCircle2 /> Modellliste von OpenAI geladen.</div>}
        {apiStatus?.openAiConfigured && <div className="ai-model-picker">
          <div className="ai-model-heading">
            <label htmlFor="ai3d-model">OpenAI-Modell {models.length > 0 && `(${models.length})`}</label>
            <button type="button" disabled={busy || loadingModels} onClick={() => setReload(n => n + 1)}>Aktualisieren</button>
          </div>
          <select id="ai3d-model" value={selectedModel} disabled={busy || loadingModels || !models.length}
            onChange={event => {
              setSelectedModel(event.target.value);
              localStorage.setItem("ai-print-studio.ai3d-model", event.target.value);
            }}>
            <option value="" disabled>{loadingModels ? "Modelle werden geladen …" : "Modell auswählen"}</option>
            {[true,false].map(text => {
              const group = models.filter(m => m.textCandidate === text);
              return group.length > 0 && <optgroup key={String(text)} label={text ? "Text und Code" : "Weitere Modelle"}>
                {group.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </optgroup>;
            })}
          </select>
          {modelError && <span role="alert">{modelError}</span>}
          <small>Für CAD braucht das Modell strukturierte Textantworten und Streaming. Die Liste enthält auch andere Modelltypen.</small>
          {selectedModelDetails && <small>{selectedModelDetails.typicalCostEur == null
            ? "Preis unbekannt. Bei der Erstellung können API-Kosten anfallen."
            : `Beispielkosten ca. ${formatApiCost(selectedModelDetails.typicalCostEur)} für 1.000 Eingabe- und 2.000 Ausgabetoken.`}</small>}
        </div>}
        {!result && <>
          <p>OpenAI plant das Objekt. Vorschau, Geometrie und STL entstehen lokal.</p>
          <label htmlFor="ai3d-prompt">OBJEKT BESCHREIBEN</label>
          <textarea id="ai3d-prompt" rows={5} maxLength={800} value={prompt} onChange={(event) => setPrompt(event.target.value)} disabled={busy} />
        </>}
        {result && <div className="ai3d-workspace">
          {!result.billing && <div className="notice">Lokales Beispiel · Änderungen per KI können API-Kosten verursachen.</div>}
          <CadPlanPreview geometry={result.geometry} />
          {result.geometry.components > 1 && <div className="notice">Das Modell enthält {result.geometry.components} getrennte Oberflächen. Prüfe vor dem Druck, ob Teile frei schweben.</div>}
          <div className="ai3d-result-summary">
            <div><strong>{result.plan.title}</strong><small>{result.plan.primitives.length} Formelemente · {result.geometry.dimensions.join(" × ")} mm</small></div>
            <div className="ai3d-result-actions">
              {previousResults.length > 0 && <button className="secondary-button" onClick={undoRevision} disabled={busy}>Letzte Änderung zurück</button>}
              <SaveExportButton path={result.stlPath} label="STL speichern" />
            </div>
          </div>
          <div className="ai3d-follow-up">
            <label htmlFor="ai3d-follow-up">MODELL WEITER BEARBEITEN</label>
            <textarea
              id="ai3d-follow-up"
              rows={3}
              maxLength={800}
              value={followUp}
              placeholder="Zum Beispiel: Füge unten links und rechts zwei Haustüren hinzu."
              onChange={(event) => setFollowUp(event.target.value)}
              disabled={busy}
            />
            <button className="primary-button" disabled={busy || loadingModels || !selectedModelDetails || followUp.trim().length < 3} onClick={() => void submit(followUp, result)}>
              {busy ? "Änderung wird konstruiert …" : "Änderung anwenden"} <ChevronRight />
            </button>
          </div>
        </div>}
        <div className="notice">{result ? "Für Änderungen werden deine Folgeanweisung und der aktuelle CAD-Bauplan an OpenAI übertragen. Vorschau, Geometrie und STL werden lokal erzeugt." : "Nur deine Beschreibung wird an OpenAI übertragen. Geometrie und STL werden anschließend lokal auf deinem Mac erzeugt."}</div>
        <div className="api-cost-notice">
          <strong>OpenAI-API-Kosten</strong>
          <span>OpenAI rechnet jede Erstellung und Folgeänderung direkt über deinen eigenen API-Account ab. Während der Erstellung zeigt AI Print Studio eine laufende Schätzung in Euro; der Tokenverbrauch wird nach Abschluss korrigiert. AI Print Studio erhebt keine zusätzlichen Gebühren.</span>
        </div>
        {busy && <div className="ai-live-progress" aria-live="polite">
          <div className="ai-progress-heading">
            <div>
              <strong>{progress.phase}</strong>
              <small>Phasenfortschritt · geschätzt</small>
            </div>
            <span>{Math.round(progress.progress)} %</span>
          </div>
          <div className="ai-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress.progress)}>
            <span style={{ width: `${Math.max(2, progress.progress)}%` }} />
          </div>
          <div className="ai-cost-live">
            <div>
              <small>AKTUELLE API-KOSTEN</small>
              <strong>{progress.estimatedCostEur == null ? "Preis unbekannt" : `ca. ${formatApiCost(progress.estimatedCostEur)}`}</strong>
            </div>
            <span>{progress.exactTokenUsage ? "Tokenverbrauch vollständig" : `${progress.inputTokens + progress.outputTokens} Token · laufende Schätzung`}</span>
          </div>
          <p>Der Balken zeigt den Arbeitsabschnitt, da OpenAI keinen exakten Gesamtfortschritt liefert. Die Euro-Anzeige nutzt die gemeldeten bzw. während des Streams geschätzten Token und einen festen USD/EUR-Schätzkurs.</p>
        </div>}
        {!busy && result?.billing && <div className="ai-cost-result">
          <span>Letzte OpenAI-Anfrage</span>
          <strong>{result.billing.estimatedCostEur == null ? "Preis unbekannt" : `ca. ${formatApiCost(result.billing.estimatedCostEur)}`}</strong>
          <small>{result.billing.inputTokens.toLocaleString("de-DE")} Eingabe-Token · {result.billing.outputTokens.toLocaleString("de-DE")} Ausgabe-Token</small>
        </div>}
        {error && <div className="ai-error-diagnostic">
          <div>
            <strong>Erstellung fehlgeschlagen</strong>
            <p>{error}</p>
          </div>
          {diagnostic && <dl>
            <div><dt>Diagnose-ID</dt><dd>{diagnostic.id}</dd></div>
            <div><dt>Letzte Phase</dt><dd>{diagnostic.stage}</dd></div>
            <div><dt>Modell</dt><dd>{diagnostic.model}</dd></div>
            <div><dt>Laufzeit</dt><dd>{Math.max(1, Math.round(diagnostic.elapsedMs / 1000))} s</dd></div>
            <div><dt>Technische Ursache</dt><dd>{diagnostic.technicalCause}</dd></div>
          </dl>}
          <div className="ai-error-actions">
            {diagnostic && <button className="secondary-button" onClick={() => void window.desktop?.showItemInFolder(diagnostic.logPath)}>Diagnose-Log im Finder</button>}
            <button className="secondary-button" disabled={busy || loadingModels || !selectedModelDetails || (result ? followUp.trim().length < 3 : prompt.trim().length < 10)} onClick={() => void submit(result ? followUp : prompt, result ?? undefined)}>Bewusst erneut versuchen</button>
          </div>
          <small>Die App startet fehlgeschlagene API-Anfragen nicht automatisch neu, damit bei unklarer Übertragung keine doppelten OpenAI-Kosten entstehen. API-Schlüssel und Prompttext stehen nicht im Log.</small>
        </div>}
        {notice && <div className="notice" role="status">{notice}</div>}
        <div className={busy ? "modal-actions cad-cancel" : "modal-actions"}>
          <button className={busy ? "cancel-job-button" : "secondary-button"} onClick={busy ? () => void cancel() : close} disabled={stopping}>
            {stopping ? "Wird abgebrochen …" : busy ? "Erstellung abbrechen" : result ? "Schließen" : "Abbrechen"}
          </button>
          {!result && !busy && <button className="secondary-button" onClick={() => void loadExample()}>Beispielhaus lokal öffnen</button>}
          {!result && !busy && <button className="primary-button" disabled={loadingModels || !selectedModelDetails || apiStatus?.openAiConfigured !== true || prompt.trim().length < 10} onClick={() => void submit(prompt)}>3D-Modell erstellen <ChevronRight /></button>}
        </div>
      </section>
    </div>
  );
}

function CadPlanPreview({ geometry }: { geometry: Ai3dResult["geometry"] }) {
  const [width,depth,height] = geometry.dimensions;
  const span = Math.max(width, depth, height, 20);
  const mesh = useMemo(() => {
    const data = new THREE.BufferGeometry();
    data.setAttribute("position",new THREE.BufferAttribute(geometry.positions,3));
    data.computeVertexNormals();
    return data;
  },[geometry]);
  useEffect(() => () => mesh.dispose(), [mesh]);
  return (
    <div className="cad-preview">
      <div className="panel-label">STL-VORSCHAU · ZIEHEN ZUM DREHEN</div>
      <Canvas key={span} camera={{ position: [span * 1.15, span * 1.25, span * 1.9], fov: 42, near: 0.1, far: span * 10 }}>
        <color attach="background" args={["#090d13"]} />
        <ambientLight intensity={0.65} />
        <directionalLight position={[-span, span * 1.5, span]} intensity={2.2} />
        <directionalLight position={[span, span, -span]} intensity={1.1} />
        <mesh geometry={mesh} rotation={[-Math.PI/2,0,0]} position={[-width/2,0,depth/2]}>
          <meshStandardMaterial color="#d9e5cf" roughness={0.72} />
        </mesh>
        <gridHelper args={[span * 2.5, 24, "#344151", "#202936"]} position={[0, -0.05, 0]} />
        <OrbitControls makeDefault target={[0, height/2, 0]} enableDamping minDistance={span * 0.3} maxDistance={span * 5} />
      </Canvas>
    </div>
  );
}
