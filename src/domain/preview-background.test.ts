import { expect, it } from "vitest";
import { defaultPreviewBackground } from "./preview-background";

it("uses white behind black PLA regardless of the original palette", () => {
  expect(defaultPreviewBackground("black", [{ color: "#FFFFFF", indices: [0, 1, 2] }])).toBe("light");
});
it("uses white for predominantly dark original geometry, not a small black detail", () => {
  const black = { color: "#111827", indices: Array(12).fill(0) };
  const white = { color: "#FFFFFF", indices: [0, 1, 2] };
  expect(defaultPreviewBackground("original", [black, white])).toBe("light");
  expect(defaultPreviewBackground("original", [{ ...black, indices: [0, 1, 2] }, { ...white, indices: Array(12).fill(0) }])).toBe("dark");
});
it("keeps the existing contrast for other inspection modes and empty geometry", () => {
  for (const mode of ["white", "light", "gold", "wireframe", "normals", "original"]) expect(defaultPreviewBackground(mode, [])).toBe("dark");
});
