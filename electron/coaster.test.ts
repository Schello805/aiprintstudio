import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import JSZip from "jszip";
import { expect, it } from "vitest";
import { createRelief } from "./relief";
import { validateIpcReliefOptions } from "./ipc-validation";
import { validateGeneratedExportBuffer } from "./export-validation";

it("creates a round, flat colored coaster without stretching a rectangular logo", async () => {
  const directory = await mkdtemp(join(tmpdir(), "flat-coaster-"));
  try {
    const source = join(directory, "logo.svg");
    await writeFile(source, '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160"><rect x="30" y="50" width="60" height="60" fill="red"/><rect x="120" y="50" width="60" height="60" fill="yellow"/></svg>');
    const palette = ["#000000", "#FF0000", "#FFFFFF", "#FFFF00"];
    const result = await createRelief(source, directory, validateIpcReliefOptions({
      processingMode: "coaster", pipelineKind: "coaster", baseMm: 3, widthMm: 100, reliefMm: 4, resolution: 96,
      colors: palette, sourceColors: palette, colorMapping: [0, 1, 2, 3], sideColorIndex: 0
    }));
    expect(result.widthMm).toBe(100);
    expect(result.heightMm).toBe(100);
    expect(result.geometryValidation.valid).toBe(true);
    expect(result.geometryValidation.stats.connectedComponents).toBe(1);
    const heights = new Set(result.preview.positions.filter((_, index) => index % 3 === 1));
    expect([...heights].sort()).toEqual([0, 3]);
    const red = result.preview.colorParts.find(part => part.color === "#FF0000")!;
    expect(red.indices.length).toBeGreaterThan(0);
    const points = red.indices.map(vertex => [result.preview.positions[vertex * 3], result.preview.positions[vertex * 3 + 2]]);
    const width = Math.max(...points.map(p => p[0])) - Math.min(...points.map(p => p[0]));
    const height = Math.max(...points.map(p => p[1])) - Math.min(...points.map(p => p[1]));
    expect(width / height).toBeCloseTo(1, 1);
    const stl = await readFile(result.stlPath), threeMf = await readFile(result.threeMfPath);
    expect((await validateGeneratedExportBuffer(".stl", stl)).valid).toBe(true);
    expect((await validateGeneratedExportBuffer(".3mf", threeMf)).valid).toBe(true);
    const archive = await JSZip.loadAsync(threeMf);
    expect(JSON.parse(await archive.file("Metadata/project_settings.config")!.async("string")).filament_colour).toEqual(palette);
    expect(result.threeMfPath).toContain("untersetzer.3mf");
  } finally { await rm(directory, { recursive: true, force: true }); }
});
