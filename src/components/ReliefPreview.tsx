import { LayerView } from "./LayerView";
import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Box, CheckCircle2, Wrench, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { SettingTooltip } from "../SettingTooltip";
import { isExcellentReliefResult, type ReliefResult } from "../types/studio";
import { defaultPreviewBackground } from "../domain/preview-background";
import { SaveExportButton } from "./CommonControls";

export function ReliefPreview({ result, recolor }: { recolor?: (color:string,next:string)=>void; result: NonNullable<ReliefResult> }) {
  const [layers,setLayers]=useState(false);
  const [picked,setPicked]=useState("");
  const upright=result.facts?.footprint;
  const centerY=upright ? result.facts!.height/2 : result.options.baseMm + result.options.reliefMm/2;
  const modelSize = Math.max(result.widthMm, result.heightMm);
  const [materialView, setMaterialView] = useState<"original" | "white" | "black" | "gold" | "light" | "normals" | "wireframe">(result.options.outputMode === "lithophane" ? "light" : "original");
  const [showGrid, setShowGrid] = useState(true);
  const [backgroundOverride, setBackgroundOverride] = useState<{ key: string; value: "dark" | "light" } | null>(null);
  const backgroundKey = `${result.stlPath}:${materialView}`;
  const previewBackground = backgroundOverride?.key === backgroundKey
    ? backgroundOverride.value
    : defaultPreviewBackground(materialView, result.preview.colorParts);
  const [autoRotate, setAutoRotate] = useState(false);
  const [cameraRevision, setCameraRevision] = useState(0);
  const geometries = useMemo(() => {
    const parts = result.preview.colorParts.length
      ? result.preview.colorParts
      : [{ color: "#B7F58A", indices: result.preview.indices }];
    return parts.map((part) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(result.preview.positions, 3));
      if (result.options.outputMode==="lithophane") {
        // Approximate transmitted light from local thickness, including the frame.
        const position=geometry.getAttribute("position");
        const light=new Float32Array(position.count*3);
        const angle=result.options.curveAngle*Math.PI/180;
        const radius=angle>0 ? result.widthMm/angle : 0;
        for(let i=0;i<position.count;i++){
          const x=position.getX(i), y=position.getY(i);
          const thickness=radius ? radius-Math.hypot(x,radius-y) : y;
          const intensity=thickness<0.001 ? 0.17 : Math.exp(-1.25*Math.max(0,thickness-0.8));
          light.set([intensity,intensity*0.94,intensity*0.82],i*3);
        }
        geometry.setAttribute("color",new THREE.BufferAttribute(light,3));
      }
      geometry.setIndex(part.indices);
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      return { geometry, color: part.color };
    });
  }, [result]);

  useEffect(() => () => geometries.forEach(({ geometry }) => geometry.dispose()), [geometries]);

  const isText=result.options.pipelineKind==="text";
  const isEmblemPreview = result.options.pipelineKind === "emblem";
  const previewColor = (color: string) => {
    if (materialView === "white") return "#F5F3EA";
    if (materialView === "black") return "#22262C";
    if (materialView === "gold") return "#D7A827";
    if (!isEmblemPreview) return color;
    const rgb = /^#?([0-9a-f]{6})$/i.exec(color)?.[1];
    if (!rgb) return color;
    const r = parseInt(rgb.slice(0, 2), 16), g = parseInt(rgb.slice(2, 4), 16), b = parseInt(rgb.slice(4, 6), 16);
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    // Nur die Vorschau wird entschärft: fast schwarze Wappen-Seiten sehen im
    // WebGL-Licht sonst welliger aus als der echte STL/3MF-Export im Slicer.
    return luminance < 34 ? "#24282E" : color;
  };

  return (
    <div className="preview-card">
      <div className="panel-label">{layers ? "SCHICHTVORSCHAU" : result.options.pipelineKind === "coaster" ? "3D-VORSCHAU · FERTIGE MOTIVSEITE" : "3D-VORSCHAU · ZIEHEN ZUM DREHEN"}</div>
      <div className="preview-canvas">
        {layers ? <LayerView result={result}/> : <Canvas
          key={`${result.stlPath}-${cameraRevision}`}
          shadows={isText}
          camera={{ position: isText ? [modelSize*0.12,modelSize*1.55,modelSize*1.14] : upright ? [0,centerY+modelSize*0.16,modelSize*2.35] : [modelSize * 0.82, modelSize * 0.72, modelSize * 1.25], fov: 31 }}
          dpr={[1.5, 2.5]}
          gl={{ antialias: true, powerPreference: "high-performance" }}
        >
        <color attach="background" args={[previewBackground === "dark" ? "#0b0e13" : "#F4F5F2"]} />
        <ambientLight intensity={isText ? 0.68 : materialView === "light" ? 0.45 : isEmblemPreview ? 2.1 : 1.5} />
        {isText ? <directionalLight castShadow position={[-modelSize,modelSize*0.85,-modelSize*0.55]} intensity={3.1}
          shadow-mapSize={[2048,2048]} shadow-camera-left={-modelSize*0.7} shadow-camera-right={modelSize*0.7}
          shadow-camera-top={modelSize*0.7} shadow-camera-bottom={-modelSize*0.7} shadow-camera-far={modelSize*3}
          shadow-normalBias={0.025} shadow-bias={-0.0001}/> : <directionalLight position={[60, 100, 80]} intensity={isEmblemPreview ? 1.65 : 3.2} />}
        <directionalLight position={[-50, 35, -60]} intensity={isText ? 0.3 : isEmblemPreview ? 0.7 : 1.1} color="#b6d7ff" />
        {materialView === "light" && <pointLight position={[0, -modelSize * 0.45, 0]} intensity={180} color="#ffdca0" distance={modelSize * 2.5} />}
        <group rotation-x={upright ? Math.PI/2 : 0} position-y={upright?.lift??0}>
        {geometries.map(({ geometry, color }, index) => (
          <mesh castShadow={isText} receiveShadow={isText} onClick={event=>{
            if(event.delta>4 || !recolor || materialView!=="original")return;
            event.stopPropagation(); setPicked(color);
          }} geometry={geometry} key={`${color}-${index}`}>
            {materialView === "normals" ? <meshNormalMaterial side={THREE.DoubleSide} />
              : materialView === "wireframe" ? <meshBasicMaterial color="#79c7ff" wireframe />
              : materialView === "light" && result.options.outputMode==="lithophane" ? <meshBasicMaterial vertexColors side={THREE.DoubleSide}/>
              : materialView === "light" ? <meshPhysicalMaterial color="#fff4d6" roughness={0.4} transmission={0.72} thickness={result.options.baseMm + result.options.reliefMm} transparent opacity={0.94} side={THREE.DoubleSide} />
              : <meshStandardMaterial flatShading={isText} color={previewColor(color)} roughness={materialView === "gold" ? 0.24 : isEmblemPreview ? 0.92 : materialView === "black" ? 0.82 : 0.62} metalness={materialView === "gold" ? 0.68 : 0.02} side={THREE.FrontSide} />}
          </mesh>
        ))}
        </group>
        {showGrid && <gridHelper args={[modelSize * 1.6, 18, previewBackground === "dark" ? "#2e3944" : "#89939D", previewBackground === "dark" ? "#1b222b" : "#CDD2D6"]} />}
        <OrbitControls makeDefault autoRotate={autoRotate} autoRotateSpeed={1.6} target={[0,centerY,0]} minDistance={modelSize * 0.72} maxDistance={modelSize * 2.8} enableDamping />
        </Canvas>}
      </div>
      <div className="preview-tools" aria-label="3D-Prüfansichten">
        <button className={layers?"active":""} onClick={()=>setLayers(!layers)}>{layers?"Zur 3D-Ansicht":"Schichten"}</button>
        {!layers && <>
        {recolor && picked && materialView==="original" && <label className="picked">Farbe ändern <input type="color" value={picked} onChange={e=>recolor(picked,e.target.value.toUpperCase())}/></label>}
        <select value={materialView} onChange={(event) => setMaterialView(event.target.value as typeof materialView)} aria-label="Materialansicht">
          <option value="original">Originalfarben</option><option value="white">Weißes PLA</option><option value="black">Schwarzes PLA</option><option value="gold">Gold Silk</option><option value="light">Lithophan-Licht</option><option value="normals">Normalen prüfen</option><option value="wireframe">Drahtgitter</option>
        </select>
        <button className={autoRotate ? "active" : ""} onClick={() => setAutoRotate((current) => !current)}>Drehen</button>
        <button className={showGrid ? "active" : ""} onClick={() => setShowGrid((current) => !current)}>Druckbett</button>
        <button
          className={previewBackground === "light" ? "active" : ""}
          onClick={() => setBackgroundOverride({ key: backgroundKey, value: previewBackground === "dark" ? "light" : "dark" })}
          title="Wechselt nur den Hintergrund der Vorschau. Der Export bleibt unverändert."
        >Hintergrund: {previewBackground === "dark" ? "Schwarz" : "Weiß"}</button>
        <button onClick={() => setCameraRevision((current) => current + 1)}>Kamera zurücksetzen</button></>}
      </div>
    </div>
  );
}

export function ReliefPreviewPlaceholder({ ready = false }: { ready?: boolean }) {
  return (
    <div className="preview-card preview-placeholder">
      <div className="panel-label">3D-VORSCHAU</div>
      <Box />
      <strong>Dein Modell erscheint hier</strong>
      <span>{ready ? "Stelle links den Druck ein und klicke auf „Modell erstellen“." : "Wähle links eine Vorlage. Danach stellst du deinen Druck ein."}</span>
    </div>
  );
}

export function ReliefLoadingPreview({
  progress,
  onCancel
}: {
  progress: { phase: string; detail: string; progress: number };
  onCancel: () => void;
}) {
  return (
    <div className="preview-card preview-loading" aria-live="polite">
      <div className="panel-label">3D-VORSCHAU WIRD ERSTELLT</div>
      <div className="mesh-spinner" aria-hidden="true"><span /><span /><span /><Box /></div>
      <strong>{progress.phase}</strong>
      <p>{progress.detail}</p>
      <div className="relief-progress-line">
        <div className="relief-progress-track"><span style={{ width: `${Math.max(2, progress.progress)}%` }} /></div>
        <small>{Math.round(progress.progress)} %</small>
      </div>
      <button className="cancel-job-button" onClick={onCancel}><X /> Abbrechen</button>
    </div>
  );
}

type ReliefResultSummaryProps = { result: NonNullable<ReliefResult>; optimize: () => void; stale?: boolean };
type ReliefExportPanelProps = { result: NonNullable<ReliefResult>; stale?: boolean };

function ReliefResultSummaryContent({ result, optimize, stale = false }: ReliefResultSummaryProps) {
  const excellent = isExcellentReliefResult(result);
  const multicolor = result.options.colors.length > 1;
  return (
    <>
      <div className="result-summary">
        <div className="result-check"><CheckCircle2 /></div>
        <div className="result-copy">
          <strong className="result-heading">{stale ? "Vorschau noch nicht aktuell" : result.printability.status !== "ready" ? "Modell erstellt – Hinweise prüfen" : excellent ? "Hervorragendes Modell" : "Modell erfolgreich erstellt"}</strong>
          <p className="result-dimensions">{result.widthMm.toLocaleString("de-DE",{maximumFractionDigits:1})} × {result.heightMm.toLocaleString("de-DE",{maximumFractionDigits:1})} mm{multicolor ? ` · ${result.options.colors.length} Druckfarben` : " · Einfarbig"}</p>
        </div>
      </div>
      {stale && <p className="result-stale-notice" role="status">Einstellungen geändert – Modell zuerst aktualisieren.</p>}
      {!stale && result.printability.status !== "ready" && <p className="result-warning-notice">{result.printability.issues.join(" ")}</p>}
      <details className="result-technical-details">
        <summary>Technische Prüfung anzeigen</summary>
        <div className="result-technical-content">
          <p>Druckscore {result.printability.score}/100 · {result.triangleCount.toLocaleString("de-DE")} Dreiecke · ca. {result.printability.estimatedVolumeCm3.toFixed(1)} cm³ · Kontur {result.contourQuality.score}/100</p>
          <p>{result.printability.issues.join(" ")}</p>
          <div className="print-checks"><span className="ok" title="Dateistruktur, Koordinaten und grundlegende Meshintegrität von STL und 3MF wurden geprüft.">✓ Exportprüfung</span>{result.printability.checks.map((check) => <span className={check.status} key={check.label} title={check.detail}>{check.status === "ok" ? "✓" : "!"} {check.label}</span>)}</div>
          {!excellent && <button className="optimize-button" disabled={stale} onClick={optimize}><Wrench /> Qualität vergleichen</button>}
        </div>
      </details>
    </>
  );
}

export function ReliefResultSummary({ result, optimize, stale = false }: ReliefResultSummaryProps) {
  return (
    <section className={`result-card preview-result result-review ${result.printability.status}${stale ? " stale" : ""}`} aria-label="Modellprüfung">
      <ReliefResultSummaryContent result={result} optimize={optimize} stale={stale} />
    </section>
  );
}

export function ReliefExportPanel({ result, stale = false }: ReliefExportPanelProps) {
  const multicolor = result.options.colors.length > 1;
  const recommendedFormat = multicolor ? "3MF" : "STL";
  const formats = multicolor
    ? [{ format: "3MF", path: result.threeMfPath }, { format: "STL", path: result.stlPath }]
    : [{ format: "STL", path: result.stlPath }, { format: "3MF", path: result.threeMfPath }];
  return (
    <div className="export-section relief-export-panel">
      <p className="export-intro">Speichere das geprüfte Modell für deinen Slicer.</p>
      {stale && <p className="result-stale-notice" role="status">Aktualisiere zuerst das Modell in Schritt 2. Danach kannst du die neue Datei speichern.</p>}
      <p className="export-format-help">3MF enthält Farben und Bauteile. STL enthält nur Geometrie.</p>
      <div className="export-save-actions">
        {formats.map(({ format, path }) => <div className="export-choice" key={`${format}-${path}`}>
          <SaveExportButton path={path} label={`${format} speichern`} disabled={stale} variant={format === recommendedFormat ? "primary" : "secondary"} />
          {format === recommendedFormat && <span className="export-recommended">{multicolor ? "Empfohlen für Farbdruck" : "Empfohlen für einfarbigen Druck"}</span>}
        </div>)}
      </div>
      <p className="export-next-step">Danach die Datei im Slicer öffnen, Drucker und Material wählen und slicen.</p>
    </div>
  );
}

/** Combined layout retained for callers that do not need separate workflow sections. */
export function ReliefResultCard({ result, optimize, stale = false }: ReliefResultSummaryProps) {
  return (
    <section className={`result-card preview-result ${result.printability.status}${stale ? " stale" : ""}`} aria-label="Modellprüfung und Export">
      <ReliefResultSummaryContent result={result} optimize={optimize} stale={stale} />
      <div className="export-heading"><h3>4 · Datei speichern</h3></div>
      <ReliefExportPanel result={result} stale={stale} />
    </section>
  );
}

export function SlicerAnalysisCard({ result }: { result: NonNullable<ReliefResult> }) {
  return (
    <section className="slicer-card">
      <div className="slicer-summary">
        <div className="slicer-title"><div><strong>Lokale Druckschätzung</strong><span>{result.options.nozzleMm?.toLocaleString("de-DE")}-mm-Düse · {result.slicer.layerHeightMm.toString().replace(".", ",")} mm Schichthöhe</span></div><SettingTooltip text={"Schätzt den späteren Druck lokal aus der Modellgeometrie.\nBeispiel: Prüfe vor dem Export grob Druckdauer, Materialbedarf, Schichten und Farbwechsel."} /></div>
        <dl>
          <div><dt>Druckzeit <SettingTooltip text={"Geometriebasierte Näherung für die reine Druckdauer.\nBeispiel: Bewegungs- und Beschleunigungswerte deines Druckerprofils können die echte Zeit verändern."} /></dt><dd>ca. {Math.floor(result.slicer.estimatedMinutes / 60)} h {result.slicer.estimatedMinutes % 60} min</dd></div>
          <div><dt>Material <SettingTooltip text={"Schätzt Gewicht und Filamentlänge mit PLA-Dichte und 1,75-mm-Filament.\nBeispiel: Andere Materialien und die Fülldichte im Slicer verändern den realen Verbrauch."} /></dt><dd>{result.slicer.materialGrams.toFixed(1)} g · {result.slicer.filamentMeters.toFixed(1)} m</dd></div>
          <div><dt>Schichten <SettingTooltip text={"Berechnet die Zahl der horizontalen Lagen aus Modellhöhe und gewählter Schichthöhe.\nBeispiel: 5,4 mm Modellhöhe ergeben ungefähr 27 Schichten."} /></dt><dd>{result.slicer.layerCount}</dd></div>
          <div><dt>Farbwechsel <SettingTooltip text={"Schätzt notwendige Wechsel zwischen den aktivierten AMS-Farben über alle Schichten.\nBeispiel: Mehr gleichzeitig sichtbare Farben erhöhen Wechsel und Druckdauer."} /></dt><dd>{result.slicer.colorChanges}</dd></div>
        </dl>
      </div>
      {result.facts && result.options.colors.length>1 && <div className="print-plan">
        {result.options.colors.map((c,i)=><span key={i}><i style={{background:c}}/> Filament {i+1} · ca. {((result.facts?.fractions[i]??0)*result.slicer.materialGrams).toFixed(2)} g</span>)}
        <small>{result.options.pipelineKind==="coaster"?"Aus den Volumen der Farbkörper":"Grobe Aufteilung nach sichtbaren Flächen und Höhe"} · Vollmaterial PLA, ohne Spülverluste</small>
      </div>}
      <small>Geometriebasierte lokale Schätzung – die endgültige Druckzeit hängt vom Druckerprofil im Slicer ab.</small>
    </section>
  );
}
