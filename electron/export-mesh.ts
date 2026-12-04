import { validateMeshGeometry } from "./mesh-quality.js";
import { extractSolidMesh, getManifold } from "./solid-mesh.js";
import type { Mesh } from "./relief-export.js";

/** Preserve closed topology when STL's Float32 coordinates collapse thin faces. */
export async function prepareMeshForExport(mesh: Mesh, materials?: number[]): Promise<{ mesh: Mesh; materials?: number[]; repaired: boolean }> {
  if (materials && materials.length !== mesh.triangles.length) throw new Error("Die Materialzuordnung passt nicht zur Exportgeometrie.");
  const rounded: Mesh = { vertices: mesh.vertices.map(([x, y, z]) => [Math.fround(x), Math.fround(y), Math.fround(z)]), triangles: mesh.triangles };
  if (validateMeshGeometry(rounded).valid) return { mesh, materials, repaired: false };
  const original = validateMeshGeometry(mesh);
  if (!original.valid) throw new Error(`Die Exportgeometrie ist beschädigt: ${original.errors.join(" ")}`);

  const module = await getManifold();
  const input = new module.Mesh({
    numProp: 3,
    vertProperties: Float32Array.from(rounded.vertices.flat()),
    triVerts: Uint32Array.from(mesh.triangles.flat()),
    // Keep material boundaries and map any new triangles to their source face.
    faceID: Uint32Array.from({ length: mesh.triangles.length }, (_, index) => index)
  });
  const solid = new module.Manifold(input);
  try {
    const output = solid.getMesh();
    const repaired = extractSolidMesh(output);
    const report = validateMeshGeometry(repaired);
    if (!repaired.triangles.length || !report.valid) throw new Error(`Die Exportgeometrie konnte nicht geschlossen werden: ${report.errors.join(" ")}`);
    const mapped = materials ? Array.from(output.faceID, index => materials[index]) : undefined;
    if (mapped && (mapped.length !== repaired.triangles.length || mapped.some(value => value === undefined))) {
      throw new Error("Die Materialzuordnung konnte beim Export nicht erhalten werden.");
    }
    return { mesh: repaired, materials: mapped, repaired: true };
  } finally {
    solid.delete();
  }
}
