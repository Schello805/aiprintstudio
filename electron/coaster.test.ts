import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import JSZip from "jszip";
import { expect, it } from "vitest";
import { createRelief } from "./relief";
import { validateIpcReliefOptions } from "./ipc-validation";
import { validateGeneratedExportBuffer } from "./export-validation";
import { estimateMeshVolume, type Mesh } from "./relief-export";
import { inspectSlicerCompatibility } from "./slicer-compatibility";

it("creates a round, flat colored coaster without stretching a rectangular logo", async () => {
  const directory = await mkdtemp(join(tmpdir(), "flat-coaster-"));
  try {
    const source = join(directory, "logo.svg");
    await writeFile(source, '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160"><rect x="30" y="50" width="60" height="60" fill="red"/><rect x="120" y="50" width="60" height="60" fill="yellow"/></svg>');
    const palette = ["#000000", "#FF0000", "#FFFFFF", "#FFFF00"];
    const result = await createRelief(source, directory, validateIpcReliefOptions({
      processingMode: "coaster", pipelineKind: "coaster", baseMm: 3, widthMm: 100, reliefMm: 4, resolution: 96,
      coasterHeightMm: 200, // A saved rectangular height must not turn a round coaster into an oval.
      colors: palette, sourceColors: palette, colorMapping: [0, 1, 2, 3], sideColorIndex: 0
    }));
    expect(result.widthMm).toBe(100);
    expect(result.heightMm).toBe(100);
    expect(result.geometryValidation.valid).toBe(true);
    expect(result.geometryValidation.stats.connectedComponents).toBe(1);
    const heights = new Set(result.preview.positions.filter((_, index) => index % 3 === 1).map(z => Number(z.toFixed(3))));
    expect([...heights]).toEqual(expect.arrayContaining([0, 2.4, 3]));
    expect(Math.min(...heights)).toBe(0);
    expect(Math.max(...heights)).toBe(3);
    // Every material must occlude the grid from above and face outwards below.
    let topFaces = 0, bottomFaces = 0;
    for (let index = 0; index < result.preview.indices.length; index += 3) {
      const [a, b, c] = result.preview.indices.slice(index, index + 3).map(vertex => result.preview.positions.slice(vertex * 3, vertex * 3 + 3));
      const normalY = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
      if ([a, b, c].every(vertex => vertex[1] === 3)) {
        expect(normalY).toBeGreaterThan(0);
        topFaces++;
      }
      if ([a, b, c].every(vertex => vertex[1] === 0)) {
        expect(normalY).toBeLessThan(0);
        bottomFaces++;
      }
    }
    expect(topFaces).toBeGreaterThan(0);
    expect(bottomFaces).toBeGreaterThan(0);
    expect(result.options.sideColorIndex).toBe(2); // White background, irrespective of the old side-color slot.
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
    const model = await archive.file("3D/3dmodel.model")!.async("string");
    const metadata = await archive.file("Metadata/model_settings.config")!.async("string");
    expect(model).not.toContain("paint_color");
    expect(model.match(/<item\b/g)).toHaveLength(1);
    let combinedVolume = 0, coloredVolumes = 0;
    for (const [object] of model.matchAll(/<object\b[^>]*>[\s\S]*?<\/object>/g)) {
      if (!object.includes("<mesh>")) continue;
      const material = Number(object.match(/pindex="(\d+)"/)![1]);
      const id = object.match(/id="(\d+)"/)![1];
      const vertices = [...object.matchAll(/<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"/g)].map(m => m.slice(1).map(Number) as [number, number, number]);
      const triangles = [...object.matchAll(/<triangle v1="(\d+)" v2="(\d+)" v3="(\d+)"/g)].map(m => m.slice(1).map(Number) as [number, number, number]);
      const mesh: Mesh = { vertices, triangles };
      combinedVolume += estimateMeshVolume(mesh);
      if (material !== 2) {
        coloredVolumes++;
        expect(Math.min(...vertices.map(v => v[2]))).toBeCloseTo(0, 5);
        expect(Math.max(...vertices.map(v => v[2]))).toBeCloseTo(0.6, 5);
      } else expect(Math.min(...vertices.map(v => v[2]))).toBe(0);
      expect(metadata).toContain(`<part id="${id}" subtype="normal_part">`);
      expect(metadata).toContain(`key="extruder" value="${material + 1}"`);
    }
    expect(coloredVolumes).toBe(2);
    expect(combinedVolume).toBeCloseTo(result.printability.estimatedVolumeCm3 * 1000, 1);
    // Black is configured but absent from the mesh. Only red, yellow and white print.
    expect(result.facts?.fractions[0]).toBe(0);
    expect(result.slicer.colorChanges).toBe(6);
    expect((await inspectSlicerCompatibility(stl, threeMf, { widthMm: 100, heightMm: 100, colorCount: 4 })).every(report => report.compatible)).toBe(true);
    expect(result.threeMfPath).toContain("untersetzer.3mf");
  } finally { await rm(directory, { recursive: true, force: true }); }
});

it.each([[120, 80], [80, 120], [100, 100]])("creates a closed %s × %s mm rectangular coaster with an undistorted thin motif", async (widthMm, heightMm) => {
  const directory = await mkdtemp(join(tmpdir(), "rectangular-coaster-"));
  try {
    const source = join(directory, "rectangular-logo.svg");
    await writeFile(source, '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160"><rect width="240" height="160" fill="white"/><rect x="30" y="50" width="60" height="60" fill="red"/><rect x="120" y="50" width="60" height="60" fill="yellow"/></svg>');
    const palette = ["#FF0000", "#FFFFFF", "#FFFF00"];
    const result = await createRelief(source, directory, validateIpcReliefOptions({
      pipelineKind: "coaster", processingMode: "coaster", shape: "rectangle", widthMm, coasterHeightMm: heightMm, baseMm: 3, resolution: 192,
      sourceColors: palette, colors: palette, colorMapping: [0, 1, 2]
    }));
    expect(result.widthMm).toBe(widthMm);
    expect(result.heightMm).toBe(heightMm);
    expect(result.options.shape).toBe("rectangle");
    const area = widthMm * heightMm - (4 - Math.PI) * 2 ** 2;
    const perimeter = 2 * (widthMm + heightMm) - 2 * (4 - Math.PI) * 2;
    // Integrate the circular rim profile; faceting may remove up to 1 mm³.
    const expectedVolume = area * 3 - 2 * perimeter * 0.4 ** 2 * (1 - Math.PI / 4) + 2 * Math.PI * 0.4 ** 3 * (5 / 3 - Math.PI / 2);
    expect(Math.abs(result.printability.estimatedVolumeCm3 * 1000 - expectedVolume)).toBeLessThan(1);
    const positions = result.preview.positions;
    const xs = positions.filter((_, i) => i % 3 === 0), ys = positions.filter((_, i) => i % 3 === 2);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(widthMm, 5);
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(heightMm, 5);
    const red = result.preview.colorParts.find(part => part.color === "#FF0000")!;
    const points = red.indices.map(vertex => [positions[vertex * 3], positions[vertex * 3 + 2]]);
    const motifWidth = Math.max(...points.map(p => p[0])) - Math.min(...points.map(p => p[0]));
    const motifHeight = Math.max(...points.map(p => p[1])) - Math.min(...points.map(p => p[1]));
    expect(motifWidth / motifHeight).toBeCloseTo(1, 1);
    const stl = await readFile(result.stlPath), threeMf = await readFile(result.threeMfPath);
    expect((await validateGeneratedExportBuffer(".stl", stl)).valid).toBe(true);
    expect((await validateGeneratedExportBuffer(".3mf", threeMf)).valid).toBe(true);
    expect((await inspectSlicerCompatibility(stl, threeMf, { widthMm, heightMm, colorCount: 3 })).every(report => report.compatible)).toBe(true);
    const outlinePoints: number[][] = [];
    for (let triangle = 0; triangle < stl.readUInt32LE(80); triangle++) {
      for (let vertex = 0; vertex < 3; vertex++) {
        const offset = 84 + triangle * 50 + 12 + vertex * 12;
        outlinePoints.push([stl.readFloatLE(offset), stl.readFloatLE(offset + 4), stl.readFloatLE(offset + 8)]);
      }
    }
    // The full-size outline remains at the sides. The flat face perimeter
    // is inset by the 0.4-mm rim radius on both sides of the coaster.
    expect(new Set(outlinePoints.map(point => point[2])).size).toBeGreaterThan(8);
    for (const [cx, cy, cornerX, cornerY] of [[2, 2, 0, 0], [widthMm - 2, 2, widthMm, 0], [2, heightMm - 2, 0, heightMm], [widthMm - 2, heightMm - 2, widthMm, heightMm]]) {
      for (const z of [0, 3]) {
        const arc = outlinePoints.filter(([x, y, pz]) => pz === z && Math.abs(x - cornerX) <= 2.00001 && Math.abs(y - cornerY) <= 2.00001);
        expect(new Set(arc.map(point => point.join(","))).size).toBeGreaterThan(8);
        for (const [x, y] of arc) {
          expect(Math.hypot(x - cx, y - cy)).toBeCloseTo(1.6, 3);
          expect(Math.hypot(x - cornerX, y - cornerY)).toBeGreaterThan(1.22);
        }
      }
    }
    const archive = await JSZip.loadAsync(threeMf);
    const model = await archive.file("3D/3dmodel.model")!.async("string");
    let combinedVolume = 0;
    for (const [object] of model.matchAll(/<object\b[^>]*>[\s\S]*?<\/object>/g)) {
      if (!object.includes("<mesh>")) continue;
      const vertices = [...object.matchAll(/<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"/g)].map(m => m.slice(1).map(Number) as [number, number, number]);
      const triangles = [...object.matchAll(/<triangle v1="(\d+)" v2="(\d+)" v3="(\d+)"/g)].map(m => m.slice(1).map(Number) as [number, number, number]);
      combinedVolume += estimateMeshVolume({ vertices, triangles });
      expect(Math.min(...vertices.map(v => v[2]))).toBeCloseTo(0, 5);
      expect(Math.max(...vertices.map(v => v[2]))).toBeCloseTo(object.includes('pindex="1"') ? 3 : 0.6, 5);
    }
    expect(combinedVolume).toBeCloseTo(result.printability.estimatedVolumeCm3 * 1000, 1);
    expect(JSON.parse(await archive.file("Metadata/project_settings.config")!.async("string")).filament_colour).toEqual(palette);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

it.each([["circle", 3], ["rectangle", 3], ["circle", 0.8], ["rectangle", 2.6]] as const)("prints the %s coaster motif first at %s mm thickness without mirroring the finished face", async (shape, baseMm) => {
  const directory = await mkdtemp(join(tmpdir(), "coaster-face-down-"));
  try {
    const source = join(directory, "asymmetric.svg");
    await writeFile(source, '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80"><rect width="120" height="80" fill="white"/><path d="M30 15h25v7H37v8h14v7H37v10h-7Z" fill="red"/><rect x="75" y="50" width="15" height="10" fill="yellow"/></svg>');
    const palette = ["#FFFFFF", "#FF0000", "#FFFF00"];
    const result = await createRelief(source, directory, {
      processingMode: "coaster", pipelineKind: "coaster", shape, baseMm, widthMm: 120, coasterHeightMm: 80, resolution: 128,
      colors: palette, sourceColors: palette, colorMapping: [0, 1, 2]
    });
    const data = await readFile(result.threeMfPath);
    expect((await validateGeneratedExportBuffer(".3mf", data)).valid).toBe(true);
    const archive = await JSZip.loadAsync(data);
    const model = await archive.file("3D/3dmodel.model")!.async("string");
    const pointKey = (point: number[]) => point.map(value => value.toFixed(4)).join(",");
    let motifVolumes = 0, contactFaces = 0;
    for (const [object] of model.matchAll(/<object\b[^>]*>[\s\S]*?<\/object>/g)) {
      if (!object.includes("<mesh>")) continue;
      const material = Number(object.match(/pindex="(\d+)"/)![1]);
      const vertices = [...object.matchAll(/<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"/g)].map(m => m.slice(1).map(Number));
      const triangles = [...object.matchAll(/<triangle v1="(\d+)" v2="(\d+)" v3="(\d+)"/g)].map(m => m.slice(1).map(Number));
      expect(Math.min(...vertices.map(v => v[2]))).toBeCloseTo(0, 5);
      expect(Math.max(...vertices.map(v => v[2]))).toBeCloseTo(material === 0 ? baseMm : 0.6, 5);
      if (material !== 0) {
        motifVolumes++;
        for (const triangle of triangles) {
          const [a, b, c] = triangle.map(vertex => vertices[vertex]);
          if ([a, b, c].every(v => Math.abs(v[2]) < 1e-5)) {
            expect((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])).toBeLessThan(0);
            contactFaces++;
          }
        }
      }
      const previewPart = result.preview.colorParts.find(part => part.color === palette[material])!;
      const previewPoints = new Set(previewPart.indices.map(index => pointKey(result.preview.positions.slice(index * 3, index * 3 + 3))));
      // Turning the print over around X must restore the finished preview,
      // including the asymmetric F. A simple Z reflection would mirror it.
      const finishedPoints = new Set(vertices.map(([x, y, z]) => pointKey([x - 60, baseMm - z, y - result.heightMm / 2])));
      expect([...finishedPoints].sort()).toEqual([...previewPoints].sort());
      if (material === 1) expect(Math.max(...vertices.map(v => v[0]))).toBeLessThan(60);
    }
    expect(motifVolumes).toBe(2);
    expect(contactFaces).toBeGreaterThan(0);
    expect(result.printability.checks).toContainEqual({ label: "Drucklage", status: "ok", detail: "Motivseite auf dem Druckbett; danach nur Hintergrundfarbe." });
  } finally { await rm(directory, { recursive: true, force: true }); }
});

it.each(["circle", "rectangle"] as const)("rounds both %s rims while retaining broad flat faces and closed motif volumes", async shape => {
  const directory = await mkdtemp(join(tmpdir(), "coaster-rounded-rims-"));
  try {
    const source = join(directory, "edge-to-edge.svg");
    await writeFile(source, '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="red"/><circle cx="50" cy="50" r="10" fill="white"/></svg>');
    const result = await createRelief(source, directory, {
      processingMode: "coaster", pipelineKind: "coaster", shape, baseMm: 3, widthMm: 100, coasterHeightMm: 80, resolution: 128,
      colors: ["#FFFFFF", "#FF0000"], sourceColors: ["#FFFFFF", "#FF0000"], colorMapping: [0, 1]
    });
    const stl = await readFile(result.stlPath), threeMf = await readFile(result.threeMfPath);
    expect((await validateGeneratedExportBuffer(".stl", stl)).valid).toBe(true);
    expect((await validateGeneratedExportBuffer(".3mf", threeMf)).valid).toBe(true);
    const vertices: number[][] = [], capAreas = [0, 0];
    for (let triangle = 0; triangle < stl.readUInt32LE(80); triangle++) {
      const points = [0, 1, 2].map(vertex => {
        const offset = 84 + triangle * 50 + 12 + vertex * 12;
        return [stl.readFloatLE(offset), stl.readFloatLE(offset + 4), stl.readFloatLE(offset + 8)];
      });
      vertices.push(...points);
      for (const [cap, z] of [0, 3].entries()) if (points.every(point => point[2] === z)) {
        const [a, b, c] = points;
        capAreas[cap] += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
      }
    }
    const area = shape === "circle" ? Math.PI * 50 ** 2 : 100 * 80;
    expect(capAreas[0]).toBeGreaterThan(area * 0.95);
    expect(capAreas[1]).toBeCloseTo(capAreas[0], 2);
    const sideInsets = shape === "circle"
      ? [(point: number[]) => 50 - Math.hypot(point[0] - 50, point[1] - 50)]
      : [(p: number[]) => p[0], (p: number[]) => 100 - p[0], (p: number[]) => p[1], (p: number[]) => 80 - p[1]];
    for (const [side, insetOf] of sideInsets.entries()) for (const top of [false, true]) {
      const straightSide = shape === "circle" ? vertices : vertices.filter(point => {
        const along = side < 2 ? point[1] : point[0];
        return along >= 2 - 1e-5 && along <= (side < 2 ? 80 : 100) - 2 + 1e-5;
      });
      const rim = straightSide.map(point => [insetOf(point), top ? 3 - point[2] : point[2]])
        .filter(([inset, z]) => inset >= -1e-5 && inset <= 0.40001 && z >= -1e-5 && z <= 0.40001);
      expect(new Set(rim.map(p => p[1].toFixed(4))).size).toBeGreaterThan(4);
      for (const [inset, z] of rim) expect(Math.abs(Math.hypot(inset - 0.4, z - 0.4) - 0.4)).toBeLessThan(0.003);
    }
    const archive = await JSZip.loadAsync(threeMf);
    const model = await archive.file("3D/3dmodel.model")!.async("string");
    const red = [...model.matchAll(/<object\b[^>]*>[\s\S]*?<\/object>/g)].map(m => m[0]).find(o => o.includes('pindex="1"') && o.includes("<mesh>"))!;
    const colorVertices = [...red.matchAll(/<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"/g)].map(m => m.slice(1).map(Number));
    expect(Math.max(...colorVertices.map(p => p[2]))).toBeCloseTo(0.6, 5);
    for (const insetOf of sideInsets) expect(Math.min(...colorVertices.map(insetOf))).toBeGreaterThan(0.403);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

it("keeps diagonal color islands closed and fills their separations with background", async () => {
  const directory = await mkdtemp(join(tmpdir(), "coaster-islands-"));
  try {
    const source = join(directory, "islands.svg");
    const cells = Array.from({ length: 64 }, (_, index) => {
      const x = index % 8, y = Math.floor(index / 8);
      return (x + y) % 2 ? "" : `<rect x="${8 + x * 6}" y="${8 + y * 6}" width="6" height="6" fill="${index % 3 ? "#ff0000" : "#ff8080"}"/>`;
    }).join("");
    await writeFile(source, `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64">${cells}</svg>`);
    const result = await createRelief(source, directory, {
      pipelineKind: "coaster", processingMode: "coaster", resolution: 64, widthMm: 100, baseMm: 3,
      sourceColors: ["#ffffff", "#ff0000", "#ff8080"], colors: ["#ffffff", "#ff0000", "#ff8080"], colorMapping: [0, 1, 2]
    });
    const data = await readFile(result.threeMfPath);
    expect((await validateGeneratedExportBuffer(".3mf", data)).valid).toBe(true);
    expect(result.geometryValidation.stats.boundaryEdges).toBe(0);
    expect(result.geometryValidation.stats.nonManifoldEdges).toBe(0);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

it("keeps the carrier closed when motif colors cross the circular rim", async () => {
  const directory = await mkdtemp(join(tmpdir(), "coaster-rim-"));
  try {
    const source = join(directory, "rim.svg");
    await writeFile(source, '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="#ff0000"/><path d="M0 39L100 61L100 67L0 45Z" fill="#ff5555"/><path d="M39 0L61 100L67 100L45 0Z" fill="#ffb1b1"/><circle cx="50" cy="50" r="10" fill="#fffefe"/></svg>');
    const palette = ["#FF0000", "#FFFEFE", "#FFB1B1", "#FF5555"];
    const result = await createRelief(source, directory, {
      pipelineKind: "coaster", processingMode: "coaster", resolution: 320, widthMm: 100, baseMm: 3,
      sourceColors: palette, colors: palette, colorMapping: [0, 1, 2, 3]
    });
    const data = await readFile(result.threeMfPath);
    const validation = await validateGeneratedExportBuffer(".3mf", data);
    expect(validation.valid).toBe(true);
    const archive = await JSZip.loadAsync(data);
    const model = await archive.file("3D/3dmodel.model")!.async("string");
    let coloredVolumes = 0;
    for (const [object] of model.matchAll(/<object\b[^>]*>[\s\S]*?<\/object>/g)) {
      if (!object.includes("<mesh>") || object.includes('pindex="1"')) continue;
      coloredVolumes++;
      const vertices = [...object.matchAll(/<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"/g)].map(m => m.slice(1).map(Number));
      // The background wall must remain continuous around the pocket floors.
      expect(Math.max(...vertices.map(([x, y]) => Math.hypot(x - 50, y - 50)))).toBeLessThan(49.998);
      expect(Math.min(...vertices.map(v => v[2]))).toBeCloseTo(0, 5);
      expect(Math.max(...vertices.map(v => v[2]))).toBeCloseTo(0.6, 5);
    }
    expect(coloredVolumes).toBe(3);
    expect(JSON.parse(await archive.file("Metadata/project_settings.config")!.async("string")).filament_colour).toEqual(palette);
  } finally { await rm(directory, { recursive: true, force: true }); }
});
