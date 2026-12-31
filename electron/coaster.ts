import { cleanIslands, printFacts, narrowWalls } from "./print-analysis.js";
import { mkdir, writeFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import sharp from "sharp";
import { contours } from "d3-contour";
import { getManifold, extractSolidMesh } from "./solid-mesh.js";
import { buildColorCellAssignments } from "./material-colors.js";
import { analyseContourQuality, validateMeshGeometry } from "./mesh-quality.js";
import { prepareMeshForExport } from "./export-mesh.js";
import { validateGeneratedExportBuffer } from "./export-validation.js";
import { buildCanonicalMeshPreview, orientMeshLikePreview } from "./relief-meshing.js";
import { encodeBinaryStl, encodeVolumeThreeMf, estimateMeshVolume, sanitizeStem, type Mesh, type MaterialVolume } from "./relief-export.js";
import type { ReliefOptions, ReliefProgress, ReliefResult } from "./relief.js";

export const coasterMotifDepthMm = 0.6;
export const coasterCornerRadiusMm = 2;
export const coasterEdgeRadiusMm = 0.4;

/** Rotate 180 degrees around X, then place the motif face on the print bed. */
function turnOverCoaster(mesh: Mesh, heightMm: number, thicknessMm: number): Mesh {
  return {
    vertices: mesh.vertices.map(([x, y, z]) => [x, heightMm - y, Math.max(0, thicknessMm - z)] as const),
    // Two axis reversals form a rotation: preserve the outward winding.
    triangles: mesh.triangles
  };
}

export async function createCoasterRelief(imagePath: string, outputDirectory: string, options: ReliefOptions, onProgress: (progress: ReliefProgress) => void): Promise<ReliefResult> {
  const colors = options.colors.length ? options.colors : ["#B7F58A"];
  const sourceColors = options.sourceColors.length ? options.sourceColors : colors;
  const lightness = (color: string) => [1, 3, 5].reduce((sum, offset) => sum + parseInt(color.slice(offset, offset + 2), 16), 0);
  const backgroundSourceIndex = sourceColors.reduce((best, color, index) => lightness(color) > lightness(sourceColors[best]) ? index : best, 0);
  const backgroundIndex = options.colorMapping[backgroundSourceIndex] ?? backgroundSourceIndex;
  const background = sourceColors[backgroundSourceIndex];
  const shape = options.shape === "rectangle" ? "rectangle" : "circle";
  const heightMm = shape === "rectangle" ? options.coasterHeightMm : options.widthMm;
  const longestSide = Math.max(options.widthMm, heightMm);
  const columns = Math.max(2, Math.round(options.resolution * options.widthMm / longestSide));
  const rows = Math.max(2, Math.round(options.resolution * heightMm / longestSide));
  const cellColumns = columns - 1, cellRows = rows - 1;
  const motifDepth = Math.min(coasterMotifDepthMm, options.baseMm - 0.2, options.economy ? 2*(options.layerHeightMm ?? 0.2) : Infinity);
  const motifBottom = options.baseMm - motifDepth;
  const edgeRadius = Math.min(coasterEdgeRadiusMm, options.baseMm / 4);
  options = { ...options, sideColorIndex: backgroundIndex, shape, includeBackground: true, borderMm: 0, borderHeightMm: 0, holeDiameterMm: 0, curveAngle: 0 };
  onProgress({ phase: "Motivfarben lesen", detail: "Hintergrundfarbe und dünne Farbdecklage werden vorbereitet …", progress: 18 });
  const rgba = await sharp(imagePath).rotate().resize(columns, rows, { fit: "contain", background }).flatten({ background }).ensureAlpha().raw().toBuffer();
  const detected = buildColorCellAssignments(rgba, Array(cellColumns * cellRows).fill(true), columns, rows, sourceColors);
  const islands = cleanIslands(detected.map(index => options.colorMapping[index] ?? index), cellColumns, options.widthMm/cellColumns, heightMm/cellRows, options.nozzleMm, backgroundIndex, !!options.cleanColors);
  const assignments = islands.output;
  const module = await getManifold();
  const resources: Array<{ delete: () => void }> = [];
  const track = <T extends { delete: () => void }>(resource: T): T => { resources.push(resource); return resource; };
  const readSolid = (solid: InstanceType<typeof module.Manifold>): Mesh => {
    const native = solid.getMesh();
    const mesh = extractSolidMesh(native);
    if (validateMeshGeometry(mesh).valid) return mesh;
    // getMesh serializes to Float32. Round-trip its explicit topology through
    // Manifold to collapse faces lost at that precision, then validate again
    // at the export boundary; never discard individual surface triangles.
    return extractSolidMesh(track(new module.Manifold(native)).getMesh());
  };
  let fullMesh: Mesh;
  const volumes: MaterialVolume[] = [];
  try {
    let outer: InstanceType<typeof module.CrossSection>;
    if (shape === "rectangle") {
      // Expanding an inset rectangle preserves the requested outside dimensions.
      const radius = coasterCornerRadiusMm;
      const core = track(module.CrossSection.square([options.widthMm - 2 * radius, heightMm - 2 * radius]));
      const inset = track(core.translate([radius, radius]));
      outer = track(inset.offset(radius, "Round", 2, 128));
    } else {
      const circle = track(module.CrossSection.circle(options.widthMm / 2, 256));
      outer = track(circle.translate([options.widthMm / 2, heightMm / 2]));
    }
    // Both supported outlines are convex. Rings following a quarter-circle
    // profile create a small fillet at each rim, with flat central faces.
    // The full-size rings preserve the requested width and height at the sides.
    const rimPoints: Array<[number, number, number]> = [];
    for (let step = 0; step <= 8; step++) {
      const angle = step / 8 * Math.PI / 2;
      const z = edgeRadius * (1 - Math.cos(angle));
      const inset = edgeRadius * (1 - Math.sin(angle));
      const ring = track(outer.offset(-inset));
      for (const [x, y] of ring.toPolygons().flat()) {
        rimPoints.push([x, y, z], [x, y, options.baseMm - z]);
      }
    }
    const full = track(track(module.Manifold.hull(rimPoints)).setTolerance(0.001));
    fullMesh = readSolid(full);
    // Keep the curved rim in background color and the motif on the flat face.
    // Four extra microns prevent zero-width color/fillet junctions at Float32
    // precision while keeping the carrier's outer surface continuous.
    let remaining = track(outer.offset(-edgeRadius - 0.004));
    const colored: InstanceType<typeof module.Manifold>[] = [];
    onProgress({ phase: "Farbschichten aufbauen", detail: `Motiv ${motifDepth.toFixed(1).replace(".", ",")} mm tief; darunter durchgehend Hintergrundfarbe …`, progress: 44 });
    for (let material = 0; material < colors.length; material += 1) {
      if (material === backgroundIndex) continue;
      const paddedColumns = cellColumns + 2, paddedRows = cellRows + 2;
      const mask = Array(paddedColumns * paddedRows).fill(0) as number[];
      for (let y = 0; y < cellRows; y += 1) for (let x = 0; x < cellColumns; x += 1) {
        mask[(y + 1) * paddedColumns + x + 1] = Number(assignments[y * cellColumns + x] === material);
      }
      const contour = contours().size([paddedColumns, paddedRows]).thresholds([0.5])(mask)[0];
      const polygons = contour.coordinates.flatMap(polygon => polygon.map(ring => ring.map(([x, y]) => [
        (x - 1) * options.widthMm / cellColumns, (y - 1) * heightMm / cellRows
      ] as [number, number])));
      if (!polygons.length) continue;
      const section = track(new module.CrossSection(polygons, "EvenOdd"));
      // Separate diagonal pixel contacts by two microns. Without this,
      // extruded islands can share a vertical edge and form a non-manifold
      // material volume. The background fills these sub-nozzle separations.
      const separated = track(section.offset(-0.002, "Round", 2, 8));
      const visible = track(separated.intersect(remaining));
      remaining = track(remaining.subtract(visible));
      if (visible.isEmpty()) continue;
      const skin = track(visible.extrude(motifDepth));
      const positioned = track(skin.translate([0, 0, motifBottom]));
      const stable = track(positioned.setTolerance(0.001));
      colored.push(stable);
      volumes.push({ mesh: readSolid(stable), material, name: `Motiv · AMS ${material + 1}` });
    }
    const subtracted = colored.length ? track(full.subtract(track(module.Manifold.union(colored)))) : full;
    const body = track(subtracted.setTolerance(0.001));
    volumes.unshift({ mesh: readSolid(body), material: backgroundIndex, name: "Hintergrund & Unterbau" });
  } finally { for (const resource of resources.reverse()) resource.delete(); }

  const exportMesh = (await prepareMeshForExport(turnOverCoaster(orientMeshLikePreview(fullMesh, heightMm), heightMm, options.baseMm))).mesh;
  const exportParts: MaterialVolume[] = [];
  const previewMesh: Mesh = { vertices: [], triangles: [] }, previewMaterials: number[] = [];
  for (const volume of volumes) {
    const mesh = (await prepareMeshForExport(turnOverCoaster(orientMeshLikePreview(volume.mesh, heightMm), heightMm, options.baseMm))).mesh;
    exportParts.push({ ...volume, mesh });
    const offset = previewMesh.vertices.length;
    // Show the finished motif face in the preview; export it face down.
    // Undo both the print rotation and image-axis reflection, including winding.
    const restored = orientMeshLikePreview(turnOverCoaster(mesh, heightMm, options.baseMm), heightMm);
    for (const vertex of restored.vertices) previewMesh.vertices.push(vertex);
    for (const triangle of restored.triangles) {
      previewMesh.triangles.push(triangle.map(index => index + offset) as [number, number, number]);
      previewMaterials.push(volume.material);
    }
  }
  const preview = buildCanonicalMeshPreview(previewMesh, options.widthMm, heightMm, previewMaterials, colors);
  onProgress({ phase: "Exportieren", detail: "Motivseite nach unten: Die Farbdecklage wird zuerst auf dem Druckbett gedruckt …", progress: 86 });
  const stl = encodeBinaryStl(exportMesh, "AI Print Studio Coaster");
  const threeMf = await encodeVolumeThreeMf(exportMesh, exportParts, colors, backgroundIndex);
  const validations = await Promise.all([validateGeneratedExportBuffer(".stl", stl), validateGeneratedExportBuffer(".3mf", threeMf)]);
  const errors = validations.flatMap(result => result.errors);
  if (errors.length) throw new Error(`Der Untersetzer hat die Exportprüfung nicht bestanden: ${errors.join(" ")}`);
  const geometryValidation = validateMeshGeometry(exportMesh);
  const volumeCm3 = estimateMeshVolume(exportMesh) / 1000;
  const triangleCount = Math.max(...validations.map(result => result.triangleCount));
  const thin = options.baseMm < 1.2;
  const layerHeightMm = options.layerHeightMm ?? 0.2, layerCount = Math.ceil(options.baseMm / layerHeightMm);
  const colorChanges = Math.max(0, exportParts.length - 1) * Math.ceil(motifDepth / layerHeightMm);
  const stem = sanitizeStem(basename(options.sourceName || imagePath, extname(options.sourceName || imagePath)));
  const stlPath = join(outputDirectory, `${stem}-untersetzer.stl`), threeMfPath = join(outputDirectory, `${stem}-untersetzer.3mf`);
  await mkdir(outputDirectory, { recursive: true });
  await Promise.all([writeFile(stlPath, stl), writeFile(threeMfPath, threeMf)]);
  const heightmap = await sharp(Buffer.alloc(256 ** 2, 255), { raw: { width: 256, height: 256, channels: 1 } }).png().toBuffer();
  onProgress({ phase: "Fertig", detail: "Dünne Motivschicht und einfarbiger Unterbau sind geprüft.", progress: 100 });
  return {
    stlPath, threeMfPath, vertexCount: previewMesh.vertices.length, triangleCount, widthMm: options.widthMm, heightMm, options,
    geometryValidation, contourQuality: analyseContourQuality(exportMesh, options.nozzleMm),
    printability: { score: thin ? 75 : 100, status: thin ? "warning" : "ready", issues: [thin ? "Untersetzer dünner als 1,2 mm." : "Keine offensichtlichen Druckprobleme erkannt."], estimatedVolumeCm3: volumeCm3, checks: [
      { label: "Unterbau", status: "ok", detail: `${motifBottom.toFixed(1)} mm in Hintergrundfarbe.` },
      { label: "Motivtiefe", status: "ok", detail: `${motifDepth.toFixed(1)} mm; ${Math.round(motifDepth / layerHeightMm)} Schichten bei ${layerHeightMm.toLocaleString("de-DE")} mm.` },
      { label: "Drucklage", status: "ok", detail: "Motivseite auf dem Druckbett; danach nur Hintergrundfarbe." },
      { label: "Kanten", status: "ok", detail: `Oben und unten mit ${edgeRadius.toFixed(1)} mm Radius gerundet.` },
      { label: "Auflageflächen", status: "ok", detail: "Beidseitig eben bis zur umlaufenden Randrundung." }
    ] },
    fileBytes: { stl: stl.length, threeMf: threeMf.length },
    facts: { narrow: exportParts.some(p=>p.material!==backgroundIndex && narrowWalls(p.mesh,motifDepth/2,options.nozzleMm)), ...printFacts(exportMesh, undefined, colors.length, backgroundIndex, exportParts, layerHeightMm), specks: options.cleanColors ? 0 : islands.specks, cleaned: options.cleanColors ? islands.specks : 0, fine: islands.fine },
    slicer: { layerHeightMm, layerCount, estimatedMinutes: Math.ceil(volumeCm3 * 1000 / 7.5 / 60 + layerCount * 0.12 + colorChanges * 0.35), filamentMeters: volumeCm3 / (Math.PI * (1.75 / 2) ** 2), materialGrams: volumeCm3 * 1.24, colorChanges },
    heightmapDataUrl: `data:image/png;base64,${heightmap.toString("base64")}`, preview,
    colorRegions: sourceColors.map((sourceColor, index) => ({ sourceColor, targetIndex: options.colorMapping[index] ?? index, coveragePercent: detected.filter(material => material === index).length / assignments.length * 100 }))
  };
}
