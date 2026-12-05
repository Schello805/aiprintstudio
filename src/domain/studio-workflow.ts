export type StudioWorkflowState = "source" | "settings" | "creating" | "review" | "stale" | "error";
export type StudioWorkflowStepId = "source" | "settings" | "preview" | "export";
export type StudioWorkflowStep = {
  id: StudioWorkflowStepId;
  number: number;
  label: string;
  description: string;
  status: "current" | "complete" | "available" | "locked";
  disabled: boolean;
};

/** A previous result is exportable only while it matches the current settings. */
export function deriveStudioWorkflow(input: {
  hasSource: boolean;
  busy: boolean;
  hasResult: boolean;
  stale: boolean;
  hasError: boolean;
}): StudioWorkflowState {
  if (!input.hasSource) return "source";
  if (input.busy) return "creating";
  if (input.hasError) return "error";
  if (!input.hasResult) return "settings";
  return input.stale ? "stale" : "review";
}

export function canExportStudioWorkflow(state: StudioWorkflowState): boolean {
  return state === "review";
}

const steps: Array<{ id: StudioWorkflowStepId; label: string }> = [
  { id: "source", label: "Vorlage wählen" },
  { id: "settings", label: "Druck einstellen" },
  { id: "preview", label: "Modell prüfen" },
  { id: "export", label: "Datei speichern" }
];

function stepDescription(id: StudioWorkflowStepId, state: StudioWorkflowState): string {
  if (id === "source") return state === "source"
    ? "Ein Bild laden oder einen Schriftzug gestalten."
    : "Vorlage geladen · bei Bedarf wechseln.";
  if (id === "settings") {
    if (state === "source") return "Nach der Auswahl der Vorlage verfügbar.";
    if (state === "stale") return "Änderungen übernehmen: Modell aktualisieren.";
    return "Ergebnisart, Maße und Druckfarben festlegen.";
  }
  if (id === "preview") {
    if (state === "creating") return "Dein Modell wird gerade berechnet.";
    if (state === "error") return "Einstellungen prüfen und erneut erstellen.";
    if (state === "review") return "Form, Farben und Drucklage kontrollieren.";
    if (state === "stale") return "Die Vorschau zeigt noch die letzte Berechnung.";
    return "Zuerst ein Modell aus deiner Vorlage erstellen.";
  }
  if (state === "review") return "3MF mit Farben oder STL ohne Farben speichern.";
  if (state === "stale") return "Nach dem Aktualisieren wieder verfügbar.";
  if (state === "error") return "Nach erfolgreicher Berechnung verfügbar.";
  return "Nach der Berechnung für den Slicer speichern.";
}

export function getStudioWorkflowSteps(state: StudioWorkflowState): StudioWorkflowStep[] {
  const active = state === "source" ? 0 : state === "settings" || state === "stale" ? 1 : 2;
  return steps.map((step, index) => {
    const locked = index === 3 ? !canExportStudioWorkflow(state)
      : index === 2 ? state === "source" || state === "settings"
        : index === 1 && state === "source";
    return {
      ...step,
      number: index + 1,
      description: stepDescription(step.id, state),
      status: index === active ? "current" : locked ? "locked" : index < active ? "complete" : "available",
      disabled: locked || state === "creating"
    };
  });
}
