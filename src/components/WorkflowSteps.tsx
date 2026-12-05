import { useId } from "react";
import { getStudioWorkflowSteps, type StudioWorkflowState, type StudioWorkflowStepId } from "../domain/studio-workflow";

export function WorkflowSteps({ state, onSource, onSettings, onPreview, onExport }: {
  state: StudioWorkflowState;
  onSource: () => void;
  onSettings: () => void;
  onPreview: () => void;
  onExport: () => void;
}) {
  const id = useId();
  const actions: Record<StudioWorkflowStepId, () => void> = {
    source: onSource, settings: onSettings, preview: onPreview, export: onExport
  };
  const labels = { current: "Aktueller Schritt", complete: "Erledigt", available: "Verfügbar", locked: "Noch nicht verfügbar" };
  return (
    <nav className="workflow-steps" aria-label="Schritte zum Druckmodell">
      <ol>
        {getStudioWorkflowSteps(state).map(step => (
          <li key={step.id} className={`workflow-step ${step.status}`}>
            <button type="button" className="workflow-step-button" disabled={step.disabled}
              onClick={actions[step.id]} aria-current={step.status === "current" ? "step" : undefined}
              aria-label={`Schritt ${step.number}: ${step.label}. ${labels[step.status]}`}
              aria-describedby={`${id}-${step.id}`}>
              <span className="workflow-step-number" aria-hidden="true">{step.status === "complete" ? "✓" : step.number}</span>
              <span className="workflow-step-content">
                <strong>{step.label}</strong>
                <small id={`${id}-${step.id}`}>{step.description}</small>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
