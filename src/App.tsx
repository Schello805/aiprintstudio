import { beds, assignColors, simplify } from "./domain/print-plan";
import { useEffect, useRef, useState } from "react";
import { createPaletteLoader } from "./domain/palette-loader";
import {
  Box,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Circle,
  Cpu,
  FolderOpen,
  HardDrive,
  History,
  ImagePlus,
  Info,
  Layers3,
  MemoryStick,
  Palette,
  Save,
  Settings2,
  ShieldCheck,
  Sparkles,
  Type,
  UploadCloud,
  X
} from "lucide-react";
import { SettingTooltip } from "./SettingTooltip";
import {
  automaticSmoothingForMode,
  mapReliefPassProgress,
  meaningfulReliefIssueCount,
  minimumFeatureForMode,
  optimizationVariants,
  rankReliefCandidate,
  resolveReliefMode
} from "./domain/relief-optimization";
import appLogoMark from "../build/icon-mark-v2.png";
import {
  darkestColorIndex,
  lightestColorIndex,
  detectPalette,
  formatStorage,
  isExcellentReliefResult,
  modeTooltips,
  optimalResolution,
  parameterTooltips,
  RELIEF_ENGINE_VERSION,
  type AppMetrics,
  type HistoryEntry,
  type LegalPage,
  type PipelineKind,
  type ProcessingMode,
  type ProductShape,
  type QualityProfile,
  type ReliefResult,
  type SelectedImage,
  type StudioProject,
  type StudioTool,
  type UpdateInfo,
  type View
} from "./types/studio";
import { deriveStudioWorkflow, getStudioSectionState, type StudioSectionId } from "./domain/studio-workflow";
import { NumberField } from "./components/CommonControls";
import {
  ReliefLoadingPreview,
  ReliefPreview,
  ReliefPreviewPlaceholder,
  ReliefResultSummary,
  ReliefExportPanel,
  SlicerAnalysisCard
} from "./components/ReliefPreview";
import { TextToStlDialog } from "./components/TextToStlDialog";
import { Ai3dDialog } from "./components/Ai3dDialog";
import { Settings } from "./components/SettingsView";
import { EmptyState, Footer, HistoryView, InfoView, LegalView, StudioHub } from "./components/AppViews";

const navigation = [
  { id: "studio" as const, label: "Studio", icon: Sparkles },
  { id: "history" as const, label: "Verlauf", icon: History },
  { id: "settings" as const, label: "Einstellungen", icon: Settings2 },
  { id: "info" as const, label: "Über & Technik", icon: Info }
];

export function App() {
  const [view, setView] = useState<View>("studio");
  const [studioTool, setStudioTool] = useState<StudioTool>("home");
  const [legalPage, setLegalPage] = useState<LegalPage>(null);
  const [version, setVersion] = useState("0.1.0");
  const [appMetrics, setAppMetrics] = useState<AppMetrics | null>(null);
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [updateCheckFailed, setUpdateCheckFailed] = useState(false);
  const [updateInstalling, setUpdateInstalling] = useState(false);
  const [updateProgressPercent, setUpdateProgressPercent] = useState<number | null>(null);
  const [file, setFile] = useState<SelectedImage | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [sourcePreviewMode, setSourcePreviewMode] = useState<"original" | "heightmap">("original");
  const [fileError, setFileError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [palettePending, setPalettePending] = useState(false);
  const [generatedInputKey, setGeneratedInputKey] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<StudioSectionId | null>(null);
  const workflowPanel = useRef<HTMLDivElement>(null);
  const [reliefProgress, setReliefProgress] = useState({ phase: "Vorbereiten", detail: "Die lokale 3D-Engine wird gestartet …", progress: 0 });
  const activeReliefJob = useRef<string | null>(null);
  const reliefProgressWindow = useRef({ start: 1, end: 96 });
  const recoveryLoaded = useRef(false);
  const paletteLoader = useRef(createPaletteLoader(detectPalette));
  useEffect(() => () => paletteLoader.current.cancel(), []);
  const [result, setResult] = useState<ReliefResult>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [raiseLightAreas, setRaiseLightAreas] = useState(false);
  const [profile, setProfile] = useState<QualityProfile>("balanced");
  const [widthMm, setWidthMm] = useState(100);
  const [coasterShape, setCoasterShape] = useState<"circle" | "rectangle">("circle");
  const [coasterHeightMm, setCoasterHeightMm] = useState(100);
  const [baseMm, setBaseMm] = useState(1.6);
  const [reliefMm, setReliefMm] = useState(4);
  const [smoothing, setSmoothing] = useState(2);
  const [detail, setDetail] = useState(1);
  const [processingMode, setProcessingMode] = useState<ProcessingMode>("auto");
  const isCoaster = studioTool === "image" && processingMode === "coaster";
  const [includeLogoBackground, setIncludeLogoBackground] = useState(true);
  const optimizeForStandardNozzle = true;
  const reduceTo250kTriangles = true;
  const [productShape, setProductShape] = useState<ProductShape>("source");
  const [borderMm, setBorderMm] = useState(0);
  const [holeDiameterMm, setHoleDiameterMm] = useState(0);
  const [curveAngle, setCurveAngle] = useState(0);
  const [multicolorEnabled, setMulticolorEnabled] = useState(false);
  const [colorCount, setColorCount] = useState(4);
  const [sourceColors, setSourceColors] = useState(["#111827", "#F5F5F4", "#22C55E", "#F59E0B"]);
  const [colors, setColors] = useState(["#111827", "#F5F5F4", "#22C55E", "#F59E0B"]);
  const [colorMapping, setColorMapping] = useState([0, 1, 2, 3]);
  const [sideColorIndex, setSideColorIndex] = useState(0);
  const [printer,setPrinter]=useState(Object.keys(beds)[0]);
  const [nozzle,setNozzle]=useState(0.4);
  const [layer,setLayer]=useState(0.2);
  const [economy,setEconomy]=useState(false);
  const [cleanColors,setCleanColors]=useState(true);
  const bed=beds[printer];
  const similar=simplify(colors);
  function applyColors(palette:string[],mapping:number[]) {
    const used=[...new Set(palette.filter((_,i)=>mapping.includes(i)))];
    const targets=mapping.map(i=>Math.max(0,used.indexOf(palette[i])));
    setColors(used); setColorCount(used.length); setColorMapping(targets);
    setSideColorIndex(targets[darkestColorIndex(sourceColors)]??0);
  }
  function changeColor(old:string,next:string) {
    applyColors(colors.map(c=>c.toUpperCase()===old.toUpperCase()?next:c),colorMapping);
  }
  function reduceColors(limit:number) {
    const kept=simplify(colors,limit);
    const indices=assignColors(colors,kept);
    applyColors(kept,colorMapping.map(i=>indices[i]));
  }
  const bodyColorIndex = isCoaster ? (colorMapping[lightestColorIndex(sourceColors.length ? sourceColors : colors)] ?? 0) : sideColorIndex;
  const [textDialogOpen, setTextDialogOpen] = useState(false);
  const [ai3dDialogOpen, setAi3dDialogOpen] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    try { return JSON.parse(localStorage.getItem("ai-print-studio-history") ?? "[]") as HistoryEntry[]; }
    catch { return []; }
  });

  const modelInputKey = JSON.stringify({
    source: file?.path, studioTool, widthMm, coasterHeightMm, baseMm, reliefMm,
    profile, processingMode, includeLogoBackground, productShape, coasterShape,
    borderMm, holeDiameterMm, curveAngle, multicolorEnabled, sourceColors, colors,
    colorMapping, sideColorIndex, nozzle, layer, economy, cleanColors
  });
  const resultStale = Boolean(result && generatedInputKey !== modelInputKey);
  const workflow = deriveStudioWorkflow({ hasSource: Boolean(file), busy, hasResult: Boolean(result), stale: resultStale, hasError: Boolean(fileError && !result) });
  const sectionState = (section: StudioSectionId) => {
    const state = getStudioSectionState(workflow, section);
    if (busy || state === "locked" || !activeSection || getStudioSectionState(workflow, activeSection) === "locked") return state;
    if (activeSection === section) return "current";
    return state === "current" ? "available" : state;
  };
  const jumpTo = (id: string) => {
    const section = document.getElementById(id);
    if (!section) return;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    if (workflowPanel.current?.contains(section)) {
      workflowPanel.current.scrollTo({ top: section.offsetTop, behavior });
    }
    section.focus({ preventScroll: true });
  };

  useEffect(() => {
    void window.desktop?.getVersion().then(setVersion);
  }, []);

  useEffect(() => {
    if (!window.desktop) return;
    void window.desktop.getRecovery()
      .then((stored) => {
        recoveryLoaded.current = true;
        const project = stored as StudioProject | null;
        if (project?.schemaVersion === 1 && project.source) {
          applyProject(
            project,
            project.engineVersion === RELIEF_ENGINE_VERSION
              ? "Willkommen zurück. Vorlage und Einstellungen sind geladen – erstelle jetzt dein Modell."
              : "Dein Projekt ist geladen. Erstelle das Modell mit der aktuellen App-Version neu."
          );
        }
      })
      .catch(() => { recoveryLoaded.current = true; });
  }, []);

  useEffect(() => {
    let active = true;
    const refresh = () => void window.desktop?.getAppMetrics()
      .then((metrics) => { if (active) setAppMetrics(metrics); })
      .catch(() => undefined);
    refresh();
    const timer = window.setInterval(refresh, 1_500);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const check = () => {
      if (!window.desktop) return;
      void window.desktop.checkForUpdate()
        .then((update) => {
          if (!active) return;
          setUpdateInfo(update);
          setUpdateCheckFailed(false);
        })
        .catch(() => {
          if (active) setUpdateCheckFailed(true);
        });
    };
    const initial = window.setTimeout(check, 1_500);
    const timer = window.setInterval(check, 6 * 60 * 60 * 1_000);
    const offProgress = window.desktop?.onUpdateProgress?.((progress) => {
      if (!active) return;
      setUpdateProgressPercent(progress.phase === "error" ? null : progress.percent);
      if (progress.phase === "ready" || progress.phase === "error") {
        setUpdateInstalling(false);
      }
    });
    return () => {
      active = false;
      window.clearTimeout(initial);
      window.clearInterval(timer);
      offProgress?.();
    };
  }, []);

  useEffect(() => window.desktop?.onReliefProgress((jobId, progress) => {
    if (activeReliefJob.current !== jobId) return;
    const mapped = mapReliefPassProgress(progress.progress, reliefProgressWindow.current.start, reliefProgressWindow.current.end);
    setReliefProgress((current) => ({
      ...progress,
      // Interne Varianten und Größenkorrekturen besitzen jeweils einen
      // eigenen 0–100-Fortschritt. In der UI werden sie in ein einziges,
      // monotones Gesamtfenster abgebildet. 100 bleibt dem echten Abschluss
      // inklusive Vorschau, STL und 3MF vorbehalten.
      progress: current.progress >= 100 ? 100 : Math.min(99, Math.max(current.progress, mapped))
    }));
  }), []);


  async function selectFile(targetTool: Exclude<StudioTool, "home" | "text" | "prompt"> = "image") {
    setFileError(null);
    setUploadStatus("Dateiauswahl wird geöffnet …");
    try {
      if (!window.desktop) {
        throw new Error("Die Desktop-Verbindung ist nicht verfügbar. Bitte starte die installierte App neu und verwende nicht die Browser-Vorschau.");
      }
      const selected = await window.desktop.selectImage();
      if (!selected) {
        setUploadStatus("Keine Datei ausgewählt.");
        return;
      }
      applySelectedImage(selected);
      setStudioTool(targetTool);
      if (targetTool === "lithophane") {
        setMulticolorEnabled(false); setProfile("photo"); setProcessingMode("height"); setBaseMm(0.8); setReliefMm(2.4);
        setRaiseLightAreas(false); setProductShape("rectangle"); setBorderMm(2); setHoleDiameterMm(0); setCurveAngle(0);
      } else {
        setProductShape("source"); setBorderMm(0); setHoleDiameterMm(0); setCurveAngle(0);
      }
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "Das Bild konnte nicht geöffnet werden.");
      setUploadStatus(null);
    }
  }

  function applySelectedImage(selected: SelectedImage) {
    setActiveSection("settings");
    setPalettePending(true);
    void paletteLoader.current.load(selected.dataUrl, palette => {
      setPalettePending(false);
      setColorCount(palette.length); setSourceColors(palette); setColors(palette);
      setColorMapping(palette.map((_, index) => index)); setSideColorIndex(darkestColorIndex(palette));
    });
    setFileError(null);
    setFile(selected);
    setPreview(selected.dataUrl);
    setSourcePreviewMode("original");
    setProfile(selected.suggestedProfile);
    setProcessingMode(selected.format === "svg" ? "wordmark" : selected.suggestedProfile === "logo" ? "vector" : "depth");
    if (selected.format === "svg") setIncludeLogoBackground(true);
    setResult(null);
    setUploadStatus(selected.format === "svg"
      ? `${selected.width} × ${selected.height} SVG geladen · beste Qualität: echte Pfade für Logo/Text aktiv.`
      : selected.suggestedProfile === "logo"
        ? `${selected.width} × ${selected.height} Pixel geladen · PNG/JPG ist erlaubt, aber mit einer SVG-Datei wird Logo-Schrift deutlich sauberer.`
        : `${selected.width} × ${selected.height} Pixel geladen · Profil „Foto“ empfohlen.`);
  }

  async function createTextSource(options: Parameters<NonNullable<typeof window.desktop>["createTextImage"]>[0]) {
    if (!window.desktop) throw new Error("Text zu STL ist nur in der installierten Desktop-App verfügbar.");
    const selected = await window.desktop.createTextImage(options);
    applySelectedImage(selected);
    if (!file || studioTool!=="text") {
      setBaseMm(1.6); setReliefMm(2); setBorderMm(0); setProductShape("rounded");
      setIncludeLogoBackground(true); setMulticolorEnabled(false);
    }
    setStudioTool("text");
    setTextDialogOpen(false);
  }

  async function generateRelief(repair = false) {
    if (!file || busy || palettePending) return;
    const inputKey = modelInputKey;
    setActiveSection("review");
    const jobId = crypto.randomUUID();
    activeReliefJob.current = jobId;
    reliefProgressWindow.current = { start: 1, end: repair ? 4 : 90 };
    setReliefProgress({ phase: "Vorbereiten", detail: "Die lokale 3D-Engine wird gestartet …", progress: 1 });
    setBusy(true); setFileError(null); setResult(null);
    try {
      if (!window.desktop) throw new Error("Die lokale 3D-Engine ist nicht erreichbar. Bitte starte die App neu.");
      // Eine Reparatur darf niemals das vom Nutzer gewählte Verfahren ändern.
      // Insbesondere bleibt ein Wappen im Vektormodus und wird nicht mehr
      // stillschweigend als Wortlogo neu interpretiert.
      const textWithBaseplate = studioTool === "text" && includeLogoBackground;
      const effectiveMode = resolveReliefMode(processingMode, file.suggestedProfile);
      const wordmarkWithBackground = (effectiveMode === "wordmark" && (repair || includeLogoBackground)) || textWithBaseplate;
      const effectiveResolution = isCoaster ? 320 : studioTool==="text" ? 512 : wordmarkWithBackground
        // Feine Logo-Schriften enthalten oft Antialias-Rauschen. 512px erkennt
        // dieses Rauschen als echte Mikro-Konturen; 256px liefert sichtbar
        // ruhigere Vektorkonturen und bleibt trotzdem scharf genug für Druck.
        ? 256
        : effectiveMode === "auto" && file.suggestedProfile === "logo"
          ? 384
          : repair ? Math.min(384, optimalResolution[profile]) : optimalResolution[profile];
      const automaticSmoothing = automaticSmoothingForMode(effectiveMode);
      const automaticDetail = isCoaster ? 0 : effectiveMode === "depth" ? 0.75 : 1;
      const pipelineKind: PipelineKind = studioTool === "text"
        ? "text"
        : studioTool === "lithophane"
          ? "lithophane"
          : isCoaster
            ? "coaster"
          : effectiveMode === "vector"
            ? "emblem"
            : effectiveMode === "wordmark"
              ? "wordmark"
              : effectiveMode === "depth" || effectiveMode === "height"
                ? "photo"
                : "auto";
      const request: Parameters<NonNullable<typeof window.desktop>["createRelief"]>[2] = {
        sourceName: file.name,
        widthMm,
        coasterHeightMm,
        baseMm: (isCoaster || studioTool === "lithophane" || textWithBaseplate) ? baseMm : 1.6,
        reliefMm,
        resolution: effectiveResolution,
        invert: false, profile, smoothing: automaticSmoothing, detail: automaticDetail,
        processingMode: effectiveMode,
        pipelineKind,
        includeBackground: isCoaster || wordmarkWithBackground,
        nozzleMm: nozzle, layerHeightMm: layer, economy, cleanColors,
        minimumFeatureMm: effectiveMode === "wordmark" && includeLogoBackground
          ? nozzle
          : minimumFeatureForMode(effectiveMode, file.suggestedProfile, repair || optimizeForStandardNozzle) * nozzle / 0.4,
        sourceColors: multicolorEnabled ? sourceColors : [],
        colors: multicolorEnabled ? colors : [],
        colorMapping: multicolorEnabled ? colorMapping : [],
        sideColorIndex: multicolorEnabled ? bodyColorIndex : 0,
        outputMode: studioTool === "lithophane" ? "lithophane" : "relief",
        shape: isCoaster ? coasterShape : (studioTool === "lithophane" || textWithBaseplate) ? productShape : "source",
        borderMm: textWithBaseplate ? borderMm : (studioTool === "lithophane" ? borderMm : 0),
        borderHeightMm: borderMm > 0 ? reliefMm : 0,
        holeDiameterMm: studioTool === "lithophane" ? holeDiameterMm : 0,
        holePosition: "top-center",
        curveAngle: studioTool === "lithophane" ? curveAngle : 0,
        mirrorX: false
      };
      let currentResolution = effectiveResolution;
      let selectedSmoothing = automaticSmoothing;
      let selectedDetail = automaticDetail;
      if (repair) {
        const optimizationMode = pipelineKind === "emblem" ? "vector" : effectiveMode;
        const candidates = optimizationVariants(optimizationMode, effectiveResolution, automaticDetail);
        let bestRank = Number.NEGATIVE_INFINITY;
        for (let index = 0; index < candidates.length; index += 1) {
          const variant = candidates[index];
          const passStart = 4 + index / candidates.length * 46;
          const passEnd = 4 + (index + 1) / candidates.length * 46;
          reliefProgressWindow.current = { start: passStart, end: passEnd };
          setReliefProgress({
            phase: "Varianten vergleichen",
            detail: `Lokale Qualitätsvariante ${index + 1} von ${candidates.length} wird geprüft …`,
            progress: Math.round(passStart)
          });
          const candidate = await window.desktop.createRelief(jobId, file.path, {
            ...request,
            resolution: variant.resolution,
            smoothing: variant.smoothing,
            detail: variant.detail
          });
          if (!candidate) throw new Error("Vorgang abgebrochen");
          const recommended = optimizationMode === "vector" ? 1 : automaticSmoothing;
          const rank = rankReliefCandidate({
            score: candidate.printability.score,
            contourScore: candidate.contourQuality.score,
            issueCount: meaningfulReliefIssueCount(candidate.printability.issues),
            triangleCount: candidate.triangleCount,
            smoothing: variant.smoothing,
            recommendedSmoothing: recommended,
            geometryValid: candidate.geometryValidation.valid,
            transitionsOk: candidate.printability.checks.find((check) => check.label === "Übergänge")?.status === "ok",
            stlBytes: candidate.fileBytes.stl,
            threeMfBytes: candidate.fileBytes.threeMf
          });
          if (rank > bestRank) {
            bestRank = rank;
            selectedSmoothing = variant.smoothing;
            selectedDetail = variant.detail;
            currentResolution = variant.resolution;
          }
          if (isExcellentReliefResult(candidate)) {
            selectedSmoothing = variant.smoothing;
            selectedDetail = variant.detail;
            currentResolution = variant.resolution;
            setReliefProgress({ phase: "Hervorragend", detail: `Variante ${index + 1} erfüllt alle lokalen Qualitätsprüfungen.`, progress: Math.round(passEnd) });
            break;
          }
        }
        setSmoothing(selectedSmoothing);
        setDetail(selectedDetail);
        setReliefProgress({ phase: "Beste Variante erstellen", detail: `Glättung ${selectedSmoothing} und Detail ${selectedDetail.toFixed(2).replace(".", ",")} liefern lokal das beste Ergebnis.`, progress: 52 });
      }
      request.smoothing = selectedSmoothing;
      request.detail = selectedDetail;
      request.resolution = currentResolution;
      reliefProgressWindow.current = { start: repair ? 52 : 2, end: 90 };
      let next = await window.desktop.createRelief(jobId, file.path, request);
      for (let attempt = 0; next && reduceTo250kTriangles && (next.triangleCount > 250_000 || next.fileBytes.stl > 25_000_000 || next.fileBytes.threeMf > 25_000_000) && attempt < 8; attempt += 1) {
        const triangleFactor = Math.sqrt(225_000 / Math.max(1, next.triangleCount));
        const fileFactor = Math.sqrt(23_000_000 / Math.max(1, next.fileBytes.stl, next.fileBytes.threeMf));
        let reducedResolution = Math.max(32, Math.floor(currentResolution * Math.min(0.88, triangleFactor, fileFactor)));
        if (reducedResolution >= currentResolution) reducedResolution = Math.max(32, currentResolution - 32);
        if (reducedResolution >= currentResolution) break;
        const reductionStart = 90 + attempt * 0.85;
        reliefProgressWindow.current = { start: reductionStart, end: Math.min(97, reductionStart + 1.75) };
        setReliefProgress({
          phase: "Meshgröße reduzieren",
          detail: `Die Exportgröße wird automatisch angepasst (${next.triangleCount.toLocaleString("de-DE")} Dreiecke, ${(Math.max(next.fileBytes.stl, next.fileBytes.threeMf) / 1_048_576).toFixed(1).replace(".", ",")} MB) …`,
          progress: Math.round(reductionStart)
        });
        currentResolution = reducedResolution;
        next = await window.desktop.createRelief(jobId, file.path, {
          ...request,
          resolution: currentResolution
        });
      }
      if (next) {
        if (next.triangleCount > 250_000 || next.fileBytes.stl > 25_000_000 || next.fileBytes.threeMf > 25_000_000) {
          throw new Error("Das Modell überschreitet trotz automatischer Reduzierung 250.000 Dreiecke oder 25 MB. Bitte wähle ein weniger komplexes Motiv.");
        }
        setReliefProgress({ phase: "Fertig", detail: "Vorschau, STL und 3MF sind vollständig erstellt.", progress: 100 });
        setResult(next);
        setGeneratedInputKey(inputKey);
        setUploadStatus(null);
        window.requestAnimationFrame(() => jumpTo("studio-review"));
        const entry: HistoryEntry = {
          id: crypto.randomUUID(), name: file.name, createdAt: new Date().toISOString(),
          triangleCount: next.triangleCount,
          widthMm: next.widthMm, heightMm: next.heightMm, profile, score: next.printability.score
        };
        setHistory((current) => {
          const updated = [entry, ...current].slice(0, 50);
          localStorage.setItem("ai-print-studio-history", JSON.stringify(updated));
          return updated;
        });
      }
    } catch (error) {
      setActiveSection("settings");
      const message = error instanceof Error ? error.message : "Das Modell konnte nicht erstellt werden.";
      if (message.includes("Vorgang abgebrochen")) setUploadStatus("Erstellung abgebrochen. Deine Vorlage und Einstellungen bleiben erhalten.");
      else setFileError(message);
    } finally {
      if (activeReliefJob.current === jobId) activeReliefJob.current = null;
      setBusy(false);
    }
  }

  const rebuild=useRef(false);
  useEffect(()=>{
    if(rebuild.current){rebuild.current=false;void generateRelief();}
  });
  const upright=result?.facts?.footprint;
  const scale=result?Math.min(1,bed[0]/(upright?.width??result.widthMm),bed[1]/(upright?.depth??result.heightMm),upright?bed[2]/result.facts!.height:1):1;
  const tooLarge=scale<1 || (result?.facts?.height??0)>bed[2];
  const fitWidth=Math.floor(widthMm*scale),fitHeight=Math.floor(coasterHeightMm*scale);
  const canFit=scale<1 && fitWidth>=20 && (!(isCoaster && coasterShape==="rectangle") || fitHeight>=20);
  const thin=isCoaster && baseMm<1.2;
  const merge=multicolorEnabled && similar.length<colors.length;
  const usedColors=colors.filter((_,i)=>i===bodyColorIndex || result?.facts?.fractions[i]);
  const narrow=result?.facts?.narrow || !!result?.facts?.fine;
  const enlarge=narrow && !tooLarge && widthMm*1.25<=Math.min(300,bed[0]) && (upright?.depth??result?.heightMm??0)*1.25<=bed[1] && (!upright || result!.facts!.height*1.25<=bed[2]) && (!isCoaster || coasterShape!=="rectangle" || coasterHeightMm*1.25<=300);

  async function repairAndRegenerate() {
    await generateRelief(true);
  }

  function currentProject(): StudioProject | null {
    if (!file || studioTool === "prompt" || studioTool === "home") return null;
    return {
      schemaVersion: 1,
      engineVersion: RELIEF_ENGINE_VERSION,
      savedAt: new Date().toISOString(),
      source: file,
      tool: studioTool,
      settings: {
        widthMm, baseMm, reliefMm, smoothing, detail, processingMode, profile, raiseLightAreas,
        printer, nozzle, layer, economy, cleanColors, multicolorEnabled, colorCount, sourceColors, colors, colorMapping, sideColorIndex,
        includeLogoBackground, optimizeForStandardNozzle,
        reduceTo250kTriangles, productShape, coasterShape, coasterHeightMm, borderMm, holeDiameterMm, curveAngle
      }
    };
  }

  useEffect(() => {
    if (!recoveryLoaded.current || !file || palettePending || !window.desktop) return;
    const timer = window.setTimeout(() => {
      const project: StudioProject | null = studioTool === "prompt" || studioTool === "home" ? null : {
        schemaVersion: 1,
        engineVersion: RELIEF_ENGINE_VERSION,
        savedAt: new Date().toISOString(),
        source: file,
        tool: studioTool,
        settings: {
          widthMm, baseMm, reliefMm, smoothing, detail, processingMode, profile, raiseLightAreas,
          printer, nozzle, layer, economy, cleanColors, multicolorEnabled, colorCount, sourceColors, colors, colorMapping, sideColorIndex,
          includeLogoBackground, optimizeForStandardNozzle, reduceTo250kTriangles,
          productShape, coasterShape, coasterHeightMm, borderMm, holeDiameterMm, curveAngle
        }
      };
      if (project) void window.desktop?.saveRecovery(project).catch(() => undefined);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [file, studioTool, widthMm, baseMm, reliefMm, smoothing, detail, processingMode, profile, raiseLightAreas, printer, nozzle, layer, economy, cleanColors, multicolorEnabled, colorCount, sourceColors, colors, colorMapping, sideColorIndex, includeLogoBackground, optimizeForStandardNozzle, reduceTo250kTriangles, productShape, coasterShape, coasterHeightMm, borderMm, holeDiameterMm, curveAngle, palettePending]);

  function applyProject(loaded: StudioProject, message: string) {
    paletteLoader.current.cancel();
    setPalettePending(false);
    setActiveSection("settings");
    const settings = loaded.settings;
    setView("studio"); setStudioTool(loaded.tool); setFile(loaded.source); setPreview(loaded.source.dataUrl);
    setPrinter(Object.hasOwn(beds,settings.printer??"") ? settings.printer! : Object.keys(beds)[0]);
    setNozzle(settings.nozzle??0.4); setLayer(settings.layer??0.2); setCleanColors(settings.cleanColors??true); setEconomy(settings.economy??false);
    setWidthMm(settings.widthMm); setBaseMm(settings.baseMm); setReliefMm(settings.reliefMm);
    setSmoothing(settings.smoothing); setDetail(settings.detail); setProcessingMode(settings.processingMode);
    setProfile(settings.profile); setRaiseLightAreas(settings.raiseLightAreas);
    setMulticolorEnabled(loaded.tool !== "lithophane" && settings.multicolorEnabled); setColorCount(settings.colorCount);
    setSourceColors(settings.sourceColors); setColors(settings.colors); setSideColorIndex(settings.sideColorIndex);
    setColorMapping(settings.colorMapping ?? settings.colors.map((_, index) => index));
    setIncludeLogoBackground(settings.includeLogoBackground);
    setProductShape(settings.productShape ?? "source"); setBorderMm(settings.borderMm ?? 0);
    setCoasterShape(settings.coasterShape ?? "circle"); setCoasterHeightMm(settings.coasterHeightMm ?? 100);
    setHoleDiameterMm(settings.holeDiameterMm ?? 0); setCurveAngle(settings.curveAngle ?? 0);
    setResult(null); setFileError(null); setUploadStatus(message);
  }

  async function saveProject() {
    const project = currentProject();
    if (!project || palettePending || !window.desktop) return;
    try {
      const path = await window.desktop.saveProject(project);
      if (path) setUploadStatus(`Projekt gespeichert: ${path.split("/").at(-1)}`);
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "Das Projekt konnte nicht gespeichert werden.");
    }
  }

  async function openProject() {
    if (!window.desktop) return;
    try {
      const loaded = await window.desktop.openProject() as StudioProject | null;
      if (!loaded?.source || loaded.schemaVersion !== 1) return;
      applyProject(loaded, "Projekt vollständig wiederhergestellt.");
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "Das Projekt konnte nicht geöffnet werden.");
    }
  }

  async function cancelRelief() {
    const jobId = activeReliefJob.current;
    if (!jobId || !window.desktop) return;
    setReliefProgress((current) => ({
      ...current,
      phase: "Wird abgebrochen",
      detail: "Worker und laufende Berechnung werden sicher beendet …"
    }));
    await window.desktop.cancelRelief(jobId);
  }

  function returnToToolSelection() {
    const hasProgress = Boolean(file || result);
    if (hasProgress && !window.confirm("Aktuellen Studio-Stand verwerfen?\n\nBild, Einstellungen, Farbauswahl und noch nicht exportierte Änderungen gehen dabei verloren.")) return;
    paletteLoader.current.cancel();
    setPalettePending(false);
    setActiveSection(null);
    setStudioTool("home");
    setFile(null);
    setPreview(null);
    setResult(null);
    void window.desktop?.clearRecovery().catch(() => undefined);
  }

  if (legalPage) {
    return <LegalView page={legalPage} onClose={() => setLegalPage(null)} version={version} />;
  }

  return (
    <div className="app-shell">
      <div className="window-titlebar" aria-hidden="true" />
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><img src={appLogoMark} alt="" /></div>
          <div><strong>AI Print</strong><span>STUDIO</span></div>
        </div>
        <nav aria-label="Hauptnavigation">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button key={id} className={view === id ? "nav-item active" : "nav-item"} onClick={() => setView(id)}>
              <Icon size={19} /><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-status sidebar-monitor">
          <div className="monitor-heading"><span className="status-dot" /><div><strong>Lokale Verarbeitung</strong><span>{busy ? "Berechnung läuft" : "Bereit · läuft offline"}</span></div></div>
          <div className="monitor-metric">
            <div><Cpu /><span>APP CPU</span><strong>{appMetrics ? `${appMetrics.cpuPercent.toFixed(0)} %` : "–"}</strong></div>
            <span className="monitor-track"><span style={{ width: `${Math.min(100, appMetrics?.cpuPercent ?? 0)}%` }} /></span>
          </div>
          <div className="monitor-metric">
            <div><MemoryStick /><span>APP RAM</span><strong>{appMetrics ? `${Math.round(appMetrics.ramMb)} MB` : "–"}</strong></div>
            <span className="monitor-track memory"><span style={{ width: `${Math.min(100, appMetrics ? appMetrics.ramMb / appMetrics.totalMemoryMb * 100 : 0)}%` }} /></span>
          </div>
          <div className="monitor-metric storage">
            <div><HardDrive /><span>FREIER SPEICHER</span><strong>{appMetrics?.freeStorageBytes ? formatStorage(appMetrics.freeStorageBytes) : "–"}</strong></div>
            <span className="monitor-track storage"><span style={{ width: `${Math.min(100, appMetrics?.totalStorageBytes ? appMetrics.freeStorageBytes / appMetrics.totalStorageBytes * 100 : 0)}%` }} /></span>
            <em>{appMetrics?.freeStorageBytes ? "Freier Speicher auf deinem Mac" : "Speicherprüfung nicht verfügbar"}</em>
          </div>
          <div className={`monitor-update ${updateInfo?.available ? "available" : ""}`}>
            <UploadCloud />
            <div>
              <span>APP-UPDATE</span>
              <strong>{updateInstalling
                ? `Update läuft (${Math.round(updateProgressPercent ?? 0)} %)`
                : updateInfo?.available
                  ? `Version ${updateInfo.latestVersion} verfügbar`
                  : updateInfo
                    ? `Version ${updateInfo.currentVersion} aktuell`
                    : updateCheckFailed
                      ? "Prüfung momentan nicht möglich"
                      : "Wird geprüft …"}</strong>
            </div>
            {updateInfo?.available && (
              <button
                disabled={updateInstalling}
                onClick={() => {
                  if (!window.desktop) return;
                  if (updateInfo.directDownload) {
                    setUpdateInstalling(true);
                    setUpdateProgressPercent(2);
                    void window.desktop.installUpdate(updateInfo.url).catch(() => {
                      setUpdateInstalling(false);
                      setUpdateProgressPercent(null);
                    });
                  } else {
                    void window.desktop.openExternal(updateInfo.url);
                  }
                }}
              >
                {updateInstalling ? `${Math.round(updateProgressPercent ?? 0)} %` : "Installieren"}
              </button>
            )}
          </div>
          <small>{appMetrics ? `${appMetrics.processCount} App-Prozesse · Live` : "Messung wird gestartet …"}</small>
        </div>
      </aside>

      <main className={view === "studio" && studioTool !== "home" && studioTool !== "prompt" ? "studio-main" : undefined}>
        <header className="topbar">
          <div><p className="eyebrow">LOKALE 3D-WERKSTATT</p><h1>{view === "studio" ? "Neues Modell" : view === "history" ? "Verlauf" : view === "settings" ? "Einstellungen" : "Über & Technik"}</h1></div>
          <div className="privacy-pill"><ShieldCheck size={16} /> Verarbeitung auf deinem Mac</div>
        </header>

        {view === "studio" && studioTool === "home" && (
          <StudioHub
            openImage={() => void selectFile("image")}
            openText={() => { setStudioTool("text"); setTextDialogOpen(true); }}
            openLithophane={() => void selectFile("lithophane")}
            openPrompt={() => { setStudioTool("prompt"); setAi3dDialogOpen(true); }}
          />
        )}

        {view === "studio" && studioTool !== "home" && (
          <section className="workspace">
            <div className="tool-context">
              <button disabled={busy} onClick={returnToToolSelection}>← Alle Werkzeuge</button>
              <span>{studioTool === "prompt" ? <Sparkles /> : studioTool === "text" ? <Type /> : <ImagePlus />}{studioTool === "image" ? "Bild zu 3D" : studioTool === "text" ? "Schrift zu 3D" : studioTool === "lithophane" ? "Foto zu Lithophan" : <>Prompt zu 3D <b className="beta-badge">BETA</b></>}</span>
              {studioTool !== "prompt" && <div className="project-actions">
                <button disabled={busy} onClick={() => void openProject()}><FolderOpen /> Projekt öffnen</button>
                <button disabled={!file || busy || palettePending} title="Bild und Einstellungen für später sichern – dies ist noch keine Druckdatei." onClick={() => void saveProject()}><Save /> Projekt speichern</button>
              </div>}
            </div>
            <div className="intro">
              <h2>{studioTool === "text" ? "Von Schrift zum druckbaren Objekt." : studioTool === "prompt" ? "Von deiner Idee zum vollständigen 3D-Modell." : studioTool === "lithophane" ? "Vom Foto zum leuchtenden Lithophan." : "Vom Bild zum druckbaren Objekt."}</h2>
              <p>{studioTool === "text" ? "Gestalte saubere Schriftzüge und exportiere sie lokal als STL oder farbige 3MF." : studioTool === "prompt" ? "Beschreibe dein Objekt. Die KI optimiert die Konstruktion und erzeugt eine druckbare STL." : studioTool === "lithophane" ? "Helligkeit wird in Materialstärke übersetzt – flach oder sanft gewölbt und vollständig lokal." : "Arbeite die Schritte links durch. Die 3D-Vorschau rechts bleibt dabei immer sichtbar."}</p>
            </div>
            {studioTool === "prompt" && !ai3dDialogOpen && (
              <div className="prompt-workspace-card">
                <Sparkles /><div><strong>KI-Modell aus einer Beschreibung</strong><p>Erstelle beispielsweise ein Haus, eine Figur oder ein Ersatzteil als vollständiges 3D-Objekt.</p></div>
                <button className="primary-button" onClick={() => setAi3dDialogOpen(true)}>Prompt eingeben <ChevronRight /></button>
              </div>
            )}
            {studioTool !== "prompt" && (
              <>
            <div className="studio-workbench">
              <div className="studio-editor" ref={workflowPanel} role="region" aria-label="Druckablauf" tabIndex={0}>
            {fileError && <div className="error-banner" role="alert"><strong>Das hat noch nicht geklappt</strong><span>{fileError}</span><button className="diagnostic-log-button" onClick={() => void window.desktop?.showDiagnosticLogs()}>Fehlerdetails öffnen</button><button onClick={() => setFileError(null)} aria-label="Fehlermeldung schließen"><X /></button></div>}
            {uploadStatus && !fileError && <div className="upload-status" role="status"><CheckCircle2 /> {uploadStatus}</div>}
                <section className={`workflow-section source-section workflow-${sectionState("source")}`} id="studio-source" tabIndex={-1} aria-labelledby="source-title" aria-current={sectionState("source") === "current" ? "step" : undefined} onFocusCapture={() => setActiveSection("source")} onPointerDown={() => setActiveSection("source")}>
                  <div className="section-heading"><span className="section-number">1</span><div><h3 id="source-title">{studioTool === "text" ? "Schriftzug gestalten" : "Vorlage wählen"}</h3><p>{file ? "Du kannst deine Vorlage jederzeit wechseln." : "Hier beginnt dein Druckprojekt."}</p></div></div>
                  <fieldset disabled={busy} className="workflow-fieldset">
                    <div className={preview ? "upload-card has-preview" : "upload-card"}>
                      {preview ? <>
                        <div className="panel-label">{sourcePreviewMode === "heightmap" && result && !isCoaster ? "HÖHENKARTE" : "DEINE VORLAGE"}</div>
                        <button className="source-select" aria-label={studioTool === "text" ? "Schriftzug ändern" : "Bild wechseln"} onClick={() => studioTool === "text" ? setTextDialogOpen(true) : void selectFile(studioTool === "lithophane" ? "lithophane" : "image")}>
                          <img src={sourcePreviewMode === "heightmap" && result && !isCoaster ? result.heightmapDataUrl : preview} alt={sourcePreviewMode === "heightmap" && !isCoaster ? "Verarbeitete Höhenkarte" : "Vorschau der gewählten Vorlage"} />
                          <span className="file-overlay"><ImagePlus size={16} /> {studioTool === "text" ? "Schriftzug ändern" : "Bild wechseln"}</span>
                        </button>
                        {result && !isCoaster && <div className="source-preview-toggle"><button className={sourcePreviewMode === "original" ? "active" : ""} onClick={() => setSourcePreviewMode("original")}>Original</button><button className={sourcePreviewMode === "heightmap" ? "active" : ""} onClick={() => setSourcePreviewMode("heightmap")}>Höhenkarte</button></div>}
                      </> : <>
                        <div className="upload-icon">{studioTool === "text" ? <Type size={28} /> : <UploadCloud size={28} />}</div>
                        <h3>{studioTool === "text" ? "Deinen Text eingeben" : "Bild oder SVG auswählen"}</h3>
                        <p>{studioTool === "text" ? "Schriftart und Ausrichtung festlegen." : "PNG, JPG, WEBP oder SVG · bis 25 MB"}</p>
                        <button className="choose-file-button" onClick={() => studioTool === "text" ? setTextDialogOpen(true) : void selectFile(studioTool === "lithophane" ? "lithophane" : "image")}>{studioTool === "text" ? "Text eingeben" : "Datei auswählen"}</button>
                      </>}
                    </div>
                  </fieldset>
                  {file && <div className="source-file-info"><strong>{file.name}</strong><span>{file.width} × {file.height} {file.format === "svg" ? "SVG" : "px"} · {(file.size / 1_048_576).toFixed(1)} MB</span></div>}
                </section>
                <section className={`workflow-section settings-section workflow-${sectionState("settings")}`} id="studio-settings" tabIndex={-1} aria-labelledby="settings-title" aria-current={sectionState("settings") === "current" ? "step" : undefined} onFocusCapture={() => setActiveSection("settings")} onPointerDown={() => setActiveSection("settings")}>
                  <div className="section-heading"><span className="section-number">2</span><div><h3 id="settings-title">Druck einstellen</h3><p>{studioTool === "lithophane" ? "Drucker, Lichtdurchlässigkeit und Form festlegen." : "Ergebnisart, Maße und Farben festlegen."}</p></div></div>
                  <fieldset disabled={busy} className="workflow-fieldset">
            <div className="conversion-options">
              <div className="print-plan printer-controls">
                <label>Drucker <select value={printer} onChange={e=>setPrinter(e.target.value)}>{Object.keys(beds).map(name=><option key={name}>{name}</option>)}</select></label>
                <div className="plan-actions">
                  <label>Düse <select value={nozzle} onChange={e=>{setNozzle(+e.target.value); setLayer(Math.min(layer,+e.target.value/2));}}>{[0.2,0.4,0.6].map(n=><option key={n} value={n}>{n.toLocaleString("de-DE")} mm</option>)}</select></label>
                  <label>Schicht <select value={layer} onChange={e=>setLayer(+e.target.value)}>{[0.1,0.15,0.2,0.3].filter(n=>n<=nozzle/2).map(n=><option key={n} value={n}>{n.toLocaleString("de-DE")} mm</option>)}</select></label>
                </div>
                <small>{Number.isFinite(bed[0]) && `Anycubic · ${bed.join(" × ")} mm · `}Diese Werte auch im Slicer einstellen.</small>
              </div>
              {studioTool === "image" ? <div className="option-group">
                <div className="option-heading"><span className="option-label">ERGEBNISART</span><span className="quality-pill">Qualität wird automatisch eingestellt</span></div>
                <div className="mode-grid primary-modes">
                  <button aria-pressed={processingMode === "auto"} className={processingMode === "auto" ? "mode-option has-tooltip selected" : "mode-option has-tooltip"} onClick={() => { setProcessingMode("auto"); if (file) setProfile(file.suggestedProfile); }} aria-description={modeTooltips.auto}>
                    <Sparkles /><div><strong>Automatisch</strong><span>Passendes Verfahren wählen lassen</span></div><SettingTooltip text={modeTooltips.auto} />
                  </button>
                  <button aria-pressed={processingMode === "vector"} className={processingMode === "vector" ? "mode-option has-tooltip selected" : "mode-option has-tooltip"} onClick={() => { setProcessingMode("vector"); setProfile("logo"); }} aria-description={modeTooltips.vector}>
                    <Layers3 /><div><strong>Wappen & Emblem</strong><span>Innenflächen bleiben erhalten</span></div><SettingTooltip text={modeTooltips.vector} />
                  </button>
                  <button aria-pressed={processingMode === "wordmark"} className={processingMode === "wordmark" ? "mode-option has-tooltip selected" : "mode-option has-tooltip"} onClick={() => { setProcessingMode("wordmark"); setProfile("logo"); setIncludeLogoBackground(true); }} aria-description={modeTooltips.wordmark}>
                    <Type /><div><strong>Logo mit Text</strong><span>Offene Buchstabenräume</span></div><SettingTooltip text={modeTooltips.wordmark} />
                  </button>
                  <button aria-pressed={processingMode === "depth"} className={processingMode === "depth" ? "mode-option has-tooltip selected" : "mode-option has-tooltip"} onClick={() => { setProcessingMode("depth"); setProfile("photo"); }} aria-description={modeTooltips.depth}>
                    <Box /><div><strong>Foto & 3D-Tiefe</strong><span>Lokale KI-Tiefenschätzung</span></div><SettingTooltip text={modeTooltips.depth} />
                  </button>
                  <button aria-pressed={isCoaster} className={isCoaster ? "mode-option has-tooltip selected" : "mode-option has-tooltip"} onClick={() => { if (!isCoaster) { setProcessingMode("coaster"); setProfile("logo"); setBaseMm(3); setWidthMm(100); setMulticolorEnabled(true); } }} aria-description={modeTooltips.coaster}>
                    <Circle /><div><strong>Untersetzer</strong><span>Glatte, farbige Oberseite</span></div><SettingTooltip text={modeTooltips.coaster} />
                  </button>
                </div>
              </div> : studioTool === "text" ? <div className="text-quality-summary"><Type /><div><strong>Schriftzug</strong><span>{includeLogoBackground ? `Buchstaben ${reliefMm.toLocaleString("de-DE")} mm erhaben · Gesamtdicke ${(baseMm+reliefMm).toLocaleString("de-DE")} mm` : "Einzelne Buchstaben ohne Grundplatte"}</span></div></div> : <div className="text-quality-summary"><Layers3 /><div><strong>Lithophan-Profil automatisch aktiv</strong><span>Helle Stellen sind {baseMm.toLocaleString("de-DE")} mm dünn, dunkle bis zu {(baseMm+reliefMm).toLocaleString("de-DE")} mm dick.</span></div></div>}
              <>
                  {isCoaster && <div className="product-options coaster-options">
                    <div className="product-shape-row">
                      <span>UNTERSETZERFORM</span>
                      <div>{(["circle", "rectangle"] as const).map(shape => <button key={shape} className={coasterShape === shape ? "selected" : ""} aria-pressed={coasterShape === shape} onClick={() => setCoasterShape(shape)}>{shape === "circle" ? "Rund" : "Rechteckig"}</button>)}</div>
                    </div>
                  </div>}
                  <div className="parameter-grid essential-parameters">
                    <NumberField label={isCoaster && coasterShape === "circle" ? "DURCHMESSER" : "BREITE"} tooltip={isCoaster ? coasterShape === "circle" ? "Außendurchmesser des runden Untersetzers." : "Außenbreite des rechteckigen Untersetzers. Das Motiv wird ohne Verzerrung eingepasst." : parameterTooltips.width} value={widthMm} unit="mm" min={20} max={300} step={5} setValue={setWidthMm} />
                    {isCoaster && coasterShape === "rectangle" && <NumberField label="HÖHE" tooltip="Außenhöhe des rechteckigen Untersetzers. Für ein Quadrat Breite und Höhe gleich wählen." value={coasterHeightMm} unit="mm" min={20} max={300} step={5} setValue={setCoasterHeightMm} />}
                    {(studioTool === "lithophane" || (studioTool === "text" && includeLogoBackground)) && (
                      <NumberField label={studioTool==="lithophane"?"MINDESTSTÄRKE":"PLATTENSTÄRKE"} tooltip={studioTool==="lithophane"?"Materialstärke der hellsten Bildbereiche.":"Stärke der Grundplatte unter dem Schriftzug."} value={baseMm} unit="mm" min={0.8} max={10} step={0.2} setValue={setBaseMm} />
                    )}
                    {isCoaster
                      ? <NumberField label="DICKE" tooltip="Gesamtdicke des Untersetzers. Alle Motivfarben liegen auf derselben ebenen Oberseite." value={baseMm} unit="mm" min={0.8} max={10} step={0.2} setValue={setBaseMm} />
                      : <NumberField label={studioTool==="lithophane"?"ZUSATZDICKE":studioTool==="text"?"SCHRIFTDICKE":"RELIEFHÖHE"} tooltip={studioTool==="lithophane"?"Zusätzliche Materialstärke an den dunkelsten Stellen.":parameterTooltips.relief} value={reliefMm} unit="mm" min={0.5} max={20} step={studioTool==="lithophane"?0.1:0.5} setValue={setReliefMm} />}
                  </div>
                  {isCoaster && <p className="notice">{coasterShape === "rectangle" && "Ecken: 2 mm Radius. "}Kanten oben und unten gerundet: {Math.min(0.4, baseMm / 4).toFixed(1).replace(".", ",")} mm Radius. Die großen Flächen bleiben eben. Motiv {Math.min(economy?2*layer:0.6, baseMm - 0.2).toFixed(1).replace(".", ",")} mm tief; Rand und Körper in Hintergrundfarbe. Druckexport: Motivseite unten, zuerst {Math.ceil(Math.min(economy?2*layer:0.6,baseMm-0.2)/layer)} Farbschichten bei {layer.toLocaleString("de-DE")} mm, danach Hintergrundfarbe.</p>}
                  {studioTool === "text" && (
                    <div className="text-baseplate-card">
                      <button
                        className={includeLogoBackground ? "background-toggle selected" : "background-toggle"}
                        onClick={() => {
                          setIncludeLogoBackground((current) => {
                            const next = !current;
                            if (next && productShape === "source") setProductShape("rounded");
                            return next;
                          });
                        }}
                        aria-pressed={includeLogoBackground}
                      >
                        <Layers3 />
                        <div>
                          <strong>Platte unter dem Text</strong>
                          <span>{includeLogoBackground ? "Buchstaben fest mit der Platte verbinden" : "Freistehende Buchstaben ohne Grundplatte"}</span>
                        </div>
                        <SettingTooltip text={"Erzeugt eine durchgehende Grundplatte unter dem Text (z. B. für Türschilder, Namensschilder oder mehrfarbigen AMS-Druck mit andersfarbiger Unterlage).\nDeaktiviert: Die Buchstaben werden als einzelne, freistehende Körper gedruckt."} />
                        <span className="toggle-track"><span /></span>
                      </button>
                      {includeLogoBackground && (
                        <div className="product-shape-row">
                          <span>PLATTENFORM</span>
                          <div>
                            {(["rounded", "rectangle", "circle"] as ProductShape[]).map((shape) => (
                              <button
                                aria-pressed={productShape===shape} className={productShape === shape ? "selected" : ""}
                                onClick={() => setProductShape(shape)}
                                key={shape}
                              >
                                {({ rectangle: "Rechteck", rounded: "Abgerundet", circle: "Oval / Kreis", shield: "Wappen", hexagon: "Sechseck", heart: "Herz", source: "Motiv" })[shape] ?? shape}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  {studioTool === "lithophane" && <div className="product-options">
                    <div className="product-shape-row">
                      <span>AUSSENFORM</span>
                      <div>{(["rectangle", "rounded", "circle", "shield", "hexagon", "heart"] as ProductShape[]).map((shape) => <button aria-pressed={productShape===shape} className={productShape === shape ? "selected" : ""} onClick={() => setProductShape(shape)} key={shape}>{({ rectangle: "Rechteck", rounded: "Abgerundet", circle: "Kreis", shield: "Wappen", hexagon: "Sechseck", heart: "Herz", source: "Motiv" })[shape]}</button>)}</div>
                    </div>
                    {productShape==="circle" && <small>Für den Kreis wird das Foto mittig quadratisch zugeschnitten.</small>}
                    <div className="product-quick-options">
                      <button aria-pressed={borderMm>0} className={borderMm > 0 ? "selected" : ""} onClick={() => setBorderMm((current) => current > 0 ? 0 : 2)}><Layers3 /><span><strong>Rahmen</strong><small>{borderMm > 0 ? `${borderMm} mm aktiv` : "Ohne Rand"}</small></span><span className="toggle-track"><span /></span></button>
                      <button aria-pressed={holeDiameterMm>0} className={holeDiameterMm > 0 ? "selected" : ""} onClick={() => setHoleDiameterMm((current) => current > 0 ? 0 : 5)}><Box /><span><strong>Aufhängeloch</strong><small>{holeDiameterMm > 0 ? `${holeDiameterMm} mm mittig oben` : "Deaktiviert"}</small></span><span className="toggle-track"><span /></span></button>
                    </div>
                    {studioTool === "lithophane" && <label className="curve-control"><span><strong>Wölbung</strong><small>{curveAngle}° · {curveAngle ? "Gewölbt · stehend" : "Gerade · stehend"}</small></span><input type="range" min="0" max="90" step="5" value={curveAngle} onChange={(event) => setCurveAngle(Number(event.target.value))} /></label>}
                  </div>}
                  <div className="compact-option-grid">
                  {processingMode === "wordmark" && (
                    <>
                      <div className={file?.format === "svg" ? "svg-workflow-note ready" : "svg-workflow-note"}>
                        <Type />
                        <div>
                          <strong>{file?.format === "svg" ? "SVG-Pfade direkt aktiv" : "PNG/JPG wird lokal zu SVG vektorisiert"}</strong>
                          <span>{file?.format === "svg" ? "Beste Qualität: Schrift und Signet werden aus echten Kurven extrudiert." : "PNG funktioniert. Für lesbare kleine Schrift, offene Buchstabenräume und glatte Konturen ist eine echte SVG-Datei aber deutlich besser."}</span>
                        </div>
                      </div>
                      <button
                        className={includeLogoBackground ? "background-toggle selected" : "background-toggle"}
                        onClick={() => setIncludeLogoBackground((current) => !current)}
                        aria-pressed={includeLogoBackground}
                      >
                        <Layers3 />
                        <div>
                          <strong>Hintergrund mitdrucken</strong>
                          <span>{includeLogoBackground ? "Grundfläche bleibt erhalten; Text und Signet werden darüber angehoben" : "Nur Signet und Schrift werden freigestellt exportiert"}</span>
                        </div>
                        <SettingTooltip text={"Legt fest, ob die Bildfläche als zusammenhängende Grundplatte Teil des Modells bleibt.\nBeispiel: Aktiv für ein quadratisches App-Logo; deaktiviert für einen freistehenden Schriftzug."} />
                        <span className="toggle-track"><span /></span>
                      </button>
                    </>
                  )}
                  {studioTool !== "lithophane" && <div className={multicolorEnabled ? "multicolor-panel active" : "multicolor-panel"}>
                    <button className="multicolor-toggle" onClick={() => setMulticolorEnabled((current) => !current)} aria-pressed={multicolorEnabled}>
                      <Palette />
                      <div><strong>Mehrfarbig drucken</strong><span>{multicolorEnabled ? `${colors.length} Farben werden als 3MF-Filamentplätze exportiert` : "Farben gemeinsam als 3MF speichern"}</span></div>
                      <span className="toggle-track"><span /></span>
                    </button>
                    {multicolorEnabled && palettePending && <p className="notice" role="status">Die Farben deiner Vorlage werden erkannt …</p>}
                    {multicolorEnabled && !palettePending && (
                      <div className="color-setup">
                        <div className="print-plan">
                          <strong>{sourceColors.length} Bildfarben → {colors.length} Filamente</strong>
                          <small>Wähle die eingelegten Farben hier oder klicke in der 3D-Ansicht auf eine Motivfarbe. Gleiche Farben teilen sich einen Platz.</small>
                          <div className="color-swatches">{colors.map((c,i)=><label className="color-swatch" key={i}>
                            <input type="color" aria-label={`Filament ${i+1}`} value={c} onChange={e=>changeColor(c,e.target.value.toUpperCase())}/>
                            <span>Filament {i+1}<small>{c} {i===bodyColorIndex && (isCoaster?"· Körper":"· Seiten")}</small></span>
                          </label>)}</div>
                          <div className="plan-actions">
                            <button onClick={()=>applyColors(colors,assignColors(sourceColors,colors))}>Automatisch zuordnen</button>
                            {colors.length>1 && <button onClick={()=>reduceColors(colors.length-1)}>Eine Farbe weniger</button>}
                            <button onClick={()=>applyColors(sourceColors,sourceColors.map((_,i)=>i))}>Originalfarben zurücksetzen</button>
                          </div>
                          <details><summary>Bildfarben einzeln zuordnen</summary>
                            {sourceColors.map((c,i)=><label className="map-row" key={i}><i style={{background:c}}/>{c} →
                              <select value={colorMapping[i]??i} onChange={e=>applyColors(colors,sourceColors.map((_,j)=>j===i?+e.target.value:colorMapping[j]??j))}>
                                {colors.map((v,k)=><option key={k} value={k}>Filament {k+1} · {v}</option>)}
                              </select></label>)}
                          </details>
                          {isCoaster && layer<0.3 && <label><input type="checkbox" checked={economy} onChange={e=>setEconomy(e.target.checked)}/> Farbwechsel sparen · nur zwei Motivschichten<br/><small>Bei hellen Farben kann der Unterbau durchscheinen.</small></label>}
                          <label><input type="checkbox" checked={cleanColors} onChange={e=>setCleanColors(e.target.checked)}/> Isolierte Rasterflecken unter {nozzle.toLocaleString("de-DE")} mm bereinigen</label>
                        </div>
                      </div>
                    )}
                  </div>}
                  </div>
                </>
            </div>

                  </fieldset>
            <div className="action-bar workflow-action">
              <div><Box size={20} /><div><strong>{busy ? "Dein Modell wird berechnet" : palettePending ? "Farben werden erkannt …" : resultStale ? "Änderungen übernehmen" : result ? "Vorschau ist auf dem aktuellen Stand" : file ? "Einstellungen fertig?" : "Vorlage fehlt noch"}</strong><span>{busy ? "Du kannst die Berechnung rechts abbrechen." : palettePending ? "Die Bildfarben werden für den Druck vorbereitet." : resultStale ? "Das bisherige Modell zeigt noch die alten Einstellungen." : result ? "Rechts prüfen und als Druckdatei speichern." : file ? "Erstelle jetzt die Vorschau und deine Druckdateien." : "Wähle oben ein Bild oder gestalte einen Schriftzug."}</span></div></div>
              <button className="primary-button" disabled={!file || busy || palettePending} onClick={() => result && !resultStale ? jumpTo("studio-review") : void generateRelief()}>{busy ? "Modell wird erstellt …" : palettePending ? "Farben werden erkannt …" : resultStale ? "Modell aktualisieren" : result ? "Modell prüfen" : "Modell erstellen"} <ChevronRight size={18} /></button>
            </div>
                </section>
                <section className={`workflow-section review-section export-panel workflow-${sectionState("review")}`} id="studio-review" tabIndex={-1} aria-labelledby="review-title" aria-current={sectionState("review") === "current" ? "step" : undefined} onFocusCapture={() => setActiveSection("review")} onPointerDown={() => setActiveSection("review")}>
                  <div className="section-heading"><span className="section-number">3</span><div><h3 id="review-title">Modell prüfen</h3><p>Kontrolliere Form und Farben in der Vorschau rechts.</p></div></div>
                  {result && !busy ? <>
                    <ReliefResultSummary result={result} stale={resultStale} optimize={() => void repairAndRegenerate()} />
                    {!resultStale && <div className="print-plan">
                      {isCoaster && !economy && layer<0.3 && result.slicer.colorChanges>0 && <button className="workflow-next" onClick={()=>{setEconomy(true);rebuild.current=true;}}>Auf zwei Farbschichten reduzieren · geringere Deckkraft möglich</button>}
                      <strong>Druckprüfung · {result.options.colors.length || 1} {result.options.colors.length>1?"Filamente":"Filament"}</strong>
                      <span>{result.geometryValidation.valid?"✓ Geschlossene Geometrie":"⚠ Geometrie prüfen"} · {isCoaster?"Motiv unten":studioTool==="lithophane"?"Stehend auf der Unterkante":"Grundfläche unten"}</span>
                      {Number.isFinite(bed[0]) && <span>{tooLarge?"⚠ Modell größer als der Bauraum":"✓ Passt in den Bauraum"}</span>}
                      {result.facts && <>
                        <span>{result.facts.overhang>0.5 ? "⚠ Steile Überhänge – Stützen im Slicer prüfen" : "✓ Keine größeren steilen Überhänge erkannt"}</span>
                        {!!result.facts.cleaned && <span>✓ {result.facts.cleaned} kleine Farbflecken entfernt</span>}
                        {!!result.facts.specks && <span>⚠ {result.facts.specks} winzige Farbflecken</span>}
                        {narrow && <span>⚠ Stichprobe zeigt Details unter {nozzle.toLocaleString("de-DE")} mm. Mit feinerer Düse drucken oder Motiv vergrößern.</span>}
                        {enlarge && <button className="workflow-next" onClick={()=>{
                          setWidthMm(widthMm*1.25);
                          if(isCoaster && coasterShape==="rectangle")setCoasterHeightMm(coasterHeightMm*1.25);
                          rebuild.current=true;
                        }}>Um 25 % vergrößern und neu prüfen</button>}
                      </>}
                      {isCoaster && multicolorEnabled && result.facts && usedColors.length<colors.length && <button className="workflow-next" onClick={()=>{
                        const mapping=assignColors(colors,usedColors);
                        applyColors(usedColors,colorMapping.map(i=>mapping[i]));
                        rebuild.current=true;
                      }}>Ungenutzte Filamente entfernen · {colors.length} → {usedColors.length}</button>}
                      {merge && <span>Ähnliche Farben · {colors.length} → {similar.length} Filamente</span>}
                      {thin && <span>Untersetzer auf 1,2 mm verstärken</span>}
                      {canFit && <span>Auf {fitWidth} mm Breite verkleinern</span>}
                      {(merge || thin || canFit || !!result.facts?.specks) && <button className="workflow-next" onClick={()=>{
                        if(merge)reduceColors(colors.length);
                        if(thin)setBaseMm(1.2);
                        if(canFit){setWidthMm(fitWidth);if(isCoaster && coasterShape==="rectangle")setCoasterHeightMm(fitHeight);}
                        if(result.facts?.specks)setCleanColors(true);
                        rebuild.current=true;
                      }}>Vorschläge anwenden und neu prüfen</button>}
                    </div>}
                    <details className="print-estimate"><summary>Druckzeit & Material einschätzen</summary><SlicerAnalysisCard result={result} /></details>
                    {!resultStale && <button className="workflow-next" onClick={() => jumpTo("studio-export")}>Weiter zum Speichern <ChevronRight size={16} /></button>}
                  </> : <p className="workflow-help">{busy ? "Dein Modell wird gerade erstellt. Der Fortschritt erscheint rechts." : "Erstelle zuerst dein Modell in Schritt 2. Danach kannst du hier das Ergebnis prüfen."}</p>}
                </section>
                <section className={`workflow-section export-panel workflow-${sectionState("export")}`} id="studio-export" tabIndex={-1} aria-labelledby="export-title" aria-current={sectionState("export") === "current" ? "step" : undefined} onFocusCapture={() => setActiveSection("export")} onPointerDown={() => setActiveSection("export")}>
                  <div className="section-heading"><span className="section-number">4</span><div><h3 id="export-title">Datei speichern</h3><p>Die fertige Druckdatei für deinen Slicer.</p></div></div>
                  {result && !busy ? <ReliefExportPanel result={result} stale={resultStale} /> : <p className="workflow-help">Nach der Berechnung kannst du dein Modell hier als 3MF oder STL speichern.</p>}
                </section>
                <details className="project-help"><summary>Projekt oder Druckdatei – was ist der Unterschied?</summary><p>Mit „Projekt speichern“ oben sicherst du deine Vorlage und Einstellungen zum Weiterarbeiten. Die Druckdatei speicherst du in Schritt 4 als 3MF oder STL.</p></details>
              </div>
              <div className="studio-output">
                <section className={`workflow-section preview-section${resultStale ? " is-stale" : ""}`} id="studio-preview" tabIndex={-1} aria-labelledby="preview-title" onFocusCapture={() => setActiveSection("review")} onPointerDown={() => setActiveSection("review")}>
                  <div className="section-heading"><div><h3 id="preview-title">Deine 3D-Vorschau</h3><p>{busy ? "Die Vorschau entsteht gerade auf deinem Mac." : resultStale ? "Noch die bisherige Version – bitte links aktualisieren." : result ? "Ziehen zum Drehen · Scrollen zum Zoomen." : "Erstelle links dein Modell. Die Vorschau bleibt hier sichtbar."}</p></div><span className={`model-status ${resultStale ? "changed" : result ? "ready" : ""}`}>{busy ? "Wird erstellt" : resultStale ? "Nicht aktuell" : result ? "Aktuell" : "Noch kein Modell"}</span></div>
                  {busy ? <ReliefLoadingPreview progress={reliefProgress} onCancel={() => void cancelRelief()} /> : result ? <ReliefPreview result={result} recolor={multicolorEnabled && !resultStale ? (old,next)=>{changeColor(old,next);rebuild.current=true;} : undefined} /> : <ReliefPreviewPlaceholder ready={Boolean(file)} />}
                  {result?.options.outputMode==="lithophane" && <p className="preview-print-note">STL und 3MF stehen auf der Unterkante. Für besseren Halt im Slicer einen Brim prüfen.</p>}
                  {result?.options.pipelineKind === "coaster" && <p className="preview-print-note">Die Vorschau zeigt die fertige Motivseite. Für den Druck liegt diese Seite in der 3MF automatisch unten auf dem Druckbett.</p>}
                </section>
              </div>
            </div>
              </>
            )}
          </section>
        )}

        {view === "history" && (history.length ? <HistoryView entries={history} clear={() => { setHistory([]); localStorage.removeItem("ai-print-studio-history"); }} /> : <EmptyState icon={Clock3} title="Noch keine Modelle" text="Fertige Modelle erscheinen nach der ersten Umwandlung hier." />)}
        {view === "settings" && <Settings />}
        {view === "info" && <InfoView version={version} />}

        <Footer version={version} openLegal={setLegalPage} />
      </main>
      {textDialogOpen && <TextToStlDialog close={() => { setTextDialogOpen(false); if (!file) setStudioTool("home"); }} create={createTextSource} />}
      {ai3dDialogOpen && <Ai3dDialog close={() => { setAi3dDialogOpen(false); if (studioTool === "prompt") setStudioTool("home"); }} />}
    </div>
  );
}
