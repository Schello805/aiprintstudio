import { Save } from "lucide-react";
import { useState } from "react";
import { SettingTooltip } from "../SettingTooltip";

type SaveExportButtonProps = { path: string; label: string; disabled?: boolean; variant?: "primary" | "secondary" };

export function SaveExportButton(props: SaveExportButtonProps) {
  return <SaveExportAction key={props.path} {...props} />;
}

function SaveExportAction({ path, label, disabled = false, variant = "secondary" }: SaveExportButtonProps) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const save = async () => {
    if (!window.desktop || busy || disabled) return;
    setBusy(true);
    setStatus("idle");
    try {
      const savedPath = await window.desktop.saveGeneratedFile(path);
      if (savedPath) setStatus("saved");
    } catch {
      setStatus("error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <button
      className={`${variant === "primary" ? "primary-button" : "secondary-button"} export-save-button ${status}`}
      onClick={() => void save()}
      disabled={busy || disabled}
      title={disabled ? "Modell zuerst aktualisieren, damit die Datei zu deinen Einstellungen passt." : status === "saved" ? "Gespeichert – erneut klicken, um einen anderen Speicherort zu wählen." : undefined}
    >
      <Save size={14} />
      {busy ? "Speichern …" : status === "saved" ? `${label.replace(" speichern", "")} gespeichert` : status === "error" ? "Erneut versuchen" : label}
    </button>
  );
}

export function NumberField({
  label,
  tooltip,
  value,
  unit,
  min,
  max,
  step,
  setValue
}: {
  label: string;
  tooltip: string;
  value: number;
  unit?: string;
  min: number;
  max: number;
  step: number;
  setValue: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <label className="number-field has-tooltip">
      <span>{label}</span>
      <div>
        <input
          type="number"
          aria-description={tooltip}
          value={draft ?? value}
          min={min}
          max={max}
          step={step}
          onFocus={() => setDraft(String(value))}
          onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
          onChange={(event) => {
            const text = event.target.value;
            setDraft(text);
            const parsed = Number(text);
            if (text.trim() && Number.isFinite(parsed) && parsed >= min && parsed <= max) setValue(parsed);
          }}
          onBlur={(event) => {
            const text = event.target.value;
            const parsed = Number(text);
            if (text.trim() && Number.isFinite(parsed)) setValue(Math.max(min, Math.min(max, parsed)));
            setDraft(null);
          }}
        />
        {unit && <small>{unit}</small>}
      </div>
      <SettingTooltip text={tooltip} />
    </label>
  );
}
