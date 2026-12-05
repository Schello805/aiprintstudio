import { describe, expect, it } from "vitest";
import { canExportStudioWorkflow, deriveStudioWorkflow, getStudioSectionState } from "./studio-workflow";

const current = { hasSource: true, busy: false, hasResult: true, stale: false, hasError: false };

describe("studio workflow", () => {
  it("keeps later sections unavailable until a source and a first result exist", () => {
    const empty = deriveStudioWorkflow({ ...current, hasSource: false });
    expect(empty).toBe("source");
    expect(getStudioSectionState(empty, "source")).toBe("current");
    expect(getStudioSectionState(empty, "settings")).toBe("locked");
    expect(getStudioSectionState(empty, "review")).toBe("locked");
    const configured = deriveStudioWorkflow({ ...current, hasResult: false });
    expect(configured).toBe("settings");
    expect(getStudioSectionState(configured, "source")).toBe("complete");
    expect(getStudioSectionState(configured, "settings")).toBe("current");
    expect(canExportStudioWorkflow(configured)).toBe(false);
  });

  it("makes export available only after creating a result with matching settings", () => {
    const state = deriveStudioWorkflow(current);
    expect(state).toBe("review");
    expect(getStudioSectionState(state, "settings")).toBe("complete");
    expect(getStudioSectionState(state, "review")).toBe("current");
    expect(getStudioSectionState(state, "export")).toBe("available");
    expect(canExportStudioWorkflow(state)).toBe(true);
  });

  it("returns emphasis to settings after an edit and locks the obsolete export", () => {
    const state = deriveStudioWorkflow({ ...current, stale: true });
    expect(state).toBe("stale");
    expect(getStudioSectionState(state, "settings")).toBe("current");
    expect(getStudioSectionState(state, "review")).toBe("available");
    expect(getStudioSectionState(state, "export")).toBe("locked");
    expect(canExportStudioWorkflow(state)).toBe(false);
  });

  it("emphasizes the running calculation and keeps export locked", () => {
    const state = deriveStudioWorkflow({ ...current, busy: true, stale: true, hasError: true });
    expect(state).toBe("creating");
    expect(getStudioSectionState(state, "settings")).toBe("complete");
    expect(getStudioSectionState(state, "review")).toBe("current");
    expect(getStudioSectionState(state, "export")).toBe("locked");
    expect(canExportStudioWorkflow(state)).toBe(false);
  });

  it("returns failed generation to settings without exposing an older export", () => {
    const state = deriveStudioWorkflow({ ...current, hasError: true });
    expect(state).toBe("error");
    expect(getStudioSectionState(state, "settings")).toBe("current");
    expect(getStudioSectionState(state, "review")).toBe("locked");
    expect(getStudioSectionState(state, "export")).toBe("locked");
    expect(canExportStudioWorkflow(state)).toBe(false);
    expect(deriveStudioWorkflow({ ...current, hasError: false })).toBe("review");
  });
});
