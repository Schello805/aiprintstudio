export type StudioWorkflowState = "source" | "settings" | "creating" | "review" | "stale" | "error";
export type StudioSectionId = "source" | "settings" | "review" | "export";
export type StudioSectionState = "current" | "complete" | "locked" | "available";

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

/** Section emphasis follows the work that is currently needed, not scroll position. */
export function getStudioSectionState(state: StudioWorkflowState, section: StudioSectionId): StudioSectionState {
  if (section === "source") return state === "source" ? "current" : "complete";
  if (section === "settings") {
    if (state === "source") return "locked";
    return state === "creating" || state === "review" ? "complete" : "current";
  }
  if (section === "review") {
    if (state === "creating" || state === "review") return "current";
    return state === "stale" ? "available" : "locked";
  }
  return canExportStudioWorkflow(state) ? "available" : "locked";
}
