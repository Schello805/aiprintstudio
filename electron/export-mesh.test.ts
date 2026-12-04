import { describe, expect, it } from "vitest";
import { prepareMeshForExport } from "./export-mesh";
import { encodeBinaryStl, encodeThreeMf, normalOf, type Mesh } from "./relief-export";
import { validateMeshGeometry } from "./mesh-quality";
import { validateGeneratedExportBuffer } from "./export-validation";

describe("export precision", () => {
  it("retessellates a closed solid whose thin faces collapse in binary STL and retains colors", async () => {
    const outline = [[80, 80], [81, 80.999999], [82, 82], [80, 82]];
    const mesh: Mesh = {
      vertices: [0, 2].flatMap(z => outline.map(([x, y]) => [x, y, z] as const)),
      triangles: [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]]
    };
    expect(validateMeshGeometry(mesh).valid).toBe(true);
    const before = await validateGeneratedExportBuffer(".stl", encodeBinaryStl(mesh, "precision"));
    expect(before.valid).toBe(false);
    expect(before.errors.join(" ")).toContain("keine Fläche");
    const prepared = await prepareMeshForExport(mesh, mesh.triangles.map((_, index) => index === 2 || index === 3 ? 1 : 0));
    expect(prepared.repaired).toBe(true);
    expect(validateMeshGeometry(prepared.mesh).valid).toBe(true);
    expect((await validateGeneratedExportBuffer(".stl", encodeBinaryStl(prepared.mesh, "precision"))).valid).toBe(true);
    expect((await validateGeneratedExportBuffer(".3mf", await encodeThreeMf(prepared.mesh, undefined, prepared.materials, ["#000000", "#FF0000"]))).valid).toBe(true);
    prepared.mesh.triangles.forEach((face, index) => {
      const points = face.map(vertex => prepared.mesh.vertices[vertex]);
      expect(prepared.materials?.[index]).toBe(normalOf(points[0], points[1], points[2])[2] > 0.85 ? 1 : 0);
    });
  });

  it("leaves already representable closed geometry unchanged", async () => {
    const mesh: Mesh = { vertices: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]], triangles: [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]] };
    const prepared = await prepareMeshForExport(mesh);
    expect(prepared.repaired).toBe(false);
    expect(prepared.mesh).toBe(mesh);
  });

  it("keeps rejecting genuinely open geometry", async () => {
    const mesh: Mesh = { vertices: [[80, 80, 0], [81, 80.999999, 0], [82, 82, 0]], triangles: [[0, 1, 2]] };
    await expect(prepareMeshForExport(mesh)).rejects.toThrow("offene");
  });
});
