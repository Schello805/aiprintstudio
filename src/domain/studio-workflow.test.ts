import { describe, expect, it } from "vitest";
import { canExportStudioWorkflow, deriveStudioWorkflow, getStudioWorkflowSteps } from "./studio-workflow";

const current = { hasSource: true, busy: false, hasResult: true, stale: false, hasError: false };

describe("studio workflow", () => {
  it("keeps later stages unavailable until a source and a first result exist", () => {
    const empty = deriveStudioWorkflow({ ...current, hasSource: false });
    expect(empty).toBe("source");
    expect(getStudioWorkflowSteps(empty).filter(step => !step.disabled).map(step => step.id)).toEqual(["source"]);
    const configured = deriveStudioWorkflow({ ...current, hasResult: false });
    expect(configured).toBe("settings");
    expect(getStudioWorkflowSteps(configured).find(step => step.id === "preview")?.disabled).toBe(true);
    expect(canExportStudioWorkflow(configured)).toBe(false);
  });

  it("allows saving only a successfully created result with matching settings", () => {
    const state = deriveStudioWorkflow(current);
    expect(state).toBe("review");
    expect(getStudioWorkflowSteps(state).find(step => step.status === "current")?.id).toBe("preview");
    expect(getStudioWorkflowSteps(state).find(step => step.id === "export")?.disabled).toBe(false);
    expect(canExportStudioWorkflow(state)).toBe(true);
  });

  it("retains the old preview after an edit while locking its obsolete export", () => {
    const state = deriveStudioWorkflow({ ...current, stale: true });
    expect(state).toBe("stale");
    expect(getStudioWorkflowSteps(state).find(step => step.status === "current")?.id).toBe("settings");
    expect(getStudioWorkflowSteps(state).find(step => step.id === "preview")?.disabled).toBe(false);
    expect(getStudioWorkflowSteps(state).find(step => step.id === "export")?.disabled).toBe(true);
    expect(canExportStudioWorkflow(state)).toBe(false);
  });

  it("blocks source changes and export while replacing a previous result", () => {
    const state = deriveStudioWorkflow({ ...current, busy: true, stale: true, hasError: true });
    expect(state).toBe("creating");
    expect(getStudioWorkflowSteps(state).every(step => step.disabled)).toBe(true);
    expect(canExportStudioWorkflow(state)).toBe(false);
  });

  it("keeps a failed generation from exposing an older result as a current export", () => {
    const state = deriveStudioWorkflow({ ...current, hasError: true });
    expect(state).toBe("error");
    expect(canExportStudioWorkflow(state)).toBe(false);
    expect(getStudioWorkflowSteps(state).find(step => step.id === "settings")?.disabled).toBe(false);
    expect(getStudioWorkflowSteps(state).find(step => step.id === "export")?.disabled).toBe(true);
    expect(deriveStudioWorkflow({ ...current, hasError: false })).toBe("review");
  });
});
