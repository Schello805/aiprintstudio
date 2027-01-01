import { getManifold, extractSolidMesh } from "./solid-mesh.js";
import { encodeBinaryStl } from "./relief-export.js";
import { validateMeshGeometry } from "./mesh-quality.js";

export const cadTypes = ["box", "cylinder", "roof", "leaf", "ellipsoid", "cone", "ear", "limb", "cutBox", "cutCylinder"] as const;

export type CadPrimitive = {
  type: typeof cadTypes[number];
  name: string;
  position: [number, number, number];
  size: [number, number, number];
  rotation?: [number, number, number];
};

export type CadPlan = {
  title: string;
  widthMm: number;
  depthMm: number;
  heightMm: number;
  primitives: CadPrimitive[];
};

type Vec3 = [number, number, number];


export function validateCadPlan(value: unknown): CadPlan {
  if (!value || typeof value !== "object") throw new Error("OpenAI hat keinen gültigen CAD-Bauplan geliefert.");
  const plan = value as Partial<CadPlan>;
  if (typeof plan.title !== "string" || !Array.isArray(plan.primitives) || !plan.primitives.length || plan.primitives.length > 80) {
    throw new Error("Der CAD-Bauplan ist leer oder zu komplex.");
  }
  if (
    plan.title.trim().length < 1 ||
    plan.title.length > 120 ||
    [plan.widthMm, plan.depthMm, plan.heightMm].some((dimension) =>
      typeof dimension !== "number" || !Number.isFinite(dimension) || dimension < 5 || dimension > 300
    )
  ) {
    throw new Error("Der CAD-Bauplan enthält ungültige Gesamtmaße.");
  }
  for (const primitive of plan.primitives) {
    if (!primitive || !cadTypes.includes(primitive.type) || typeof primitive.name !== "string" || !Array.isArray(primitive.position) || primitive.position.length !== 3 || !Array.isArray(primitive.size) || primitive.size.length !== 3) {
      throw new Error("Der CAD-Bauplan enthält eine unbekannte Form.");
    }
    if (primitive.rotation !== undefined && (!Array.isArray(primitive.rotation) || primitive.rotation.length !== 3)) {
      throw new Error("Der CAD-Bauplan enthält eine ungültige Drehung.");
    }
    if ([...primitive.position, ...primitive.size].some((number) => !Number.isFinite(number) || Math.abs(number) > 300)
      || (primitive.rotation ?? [0, 0, 0]).some((number) => !Number.isFinite(number) || Math.abs(number) > 360)) {
      throw new Error("Der CAD-Bauplan enthält ungültige Abmessungen.");
    }
    if (primitive.size.some((number) => number < 1.2)) throw new Error("OpenAI hat ein Bauteil unter 1,2 mm erzeugt.");
  }
  return plan as CadPlan;
}

export function buildCadPlanningRequest(instruction: string, existingPlan?: CadPlan): string {
  const normalized = instruction.trim();
  if (normalized.length < 3 || normalized.length > 800) {
    throw new Error("Die Anweisung muss zwischen 3 und 800 Zeichen enthalten.");
  }
  const rules = `Design a coherent, recognizable single-piece FDM model. Follow the user's dimensions, exact counts, style and exclusions. Work in millimeters. Before returning the plan, check the silhouette from front and side, symmetry, clearances, all contact points and actual bounds. Use the user's language for names.
Coordinates: +X right, +Y toward the back, +Z up. Front is y=0. Place the base on z=0. For every shape except leaf, position is the CENTER OF THE BOTTOM FACE before rotation. size = [full width X, full depth Y, full height Z]. For an unrotated box at [40,30,3] of size [70,50,36], the front wall is at y=5 and the top at z=39. Attach a front panel at y=5 with depth 2 so it intersects the wall. Start a roof at z=38.5. Rotate around position by right-handed degrees about fixed X, then Y, then Z. Use [0,0,0] by default.
box is rectangular. roof is a gable with ridge parallel to Y. cylinder and cone stand along Z with elliptical footprints. ellipsoid spans z=0 to height locally. For animals, prioritize anatomy and gesture. Use limb for arms, legs and tail segments instead of chains of balls. It extends along local +Z from a broad rounded base to a narrower rounded end. Its size is [maximum width,maximum depth,total length]. Overlap joints by at least a third of their diameter and align their axes. Sink paw and cheek volumes well into supporting parts. Use ear for pointed feline ears, never cones. Its rounded triangular shell faces -Y, includes a recessed inner ear and rises along +Z. Use depth at least 5 mm. Embed its bottom third into the skull and tilt tips slightly outwards. For cats use a short muzzle, shallow inset eyes, a continuous neck and haunches, asymmetric forepaws and a gaze directed at the subject. Preserve the requested pose. For leaf primitives position is the stem attachment and size is [length,width,thickness], arching along local +X. NEVER approximate requested curved or detailed leaves with boxes.
All positive parts are fused, then cutBox and cutCylinder subtract from the WHOLE model. Use cuts for actual bores, slots and recessed windows. Extend through-cuts 0.5 mm past both faces. For a shallow front recess in a facade at y=0, use depth 3 and center y=0.5. Keep walls at least 1.2 mm. Overlap adjoining solids by 0.4–1 mm, avoid floating or tangent parts. No extra pedestal unless requested.
Choose proportions before detailing. Use a few large masses and well-spaced secondary details, with visible depth and consistent margins. Only when designing a house, consider a roof slightly wider than the walls, inset openings with lintels and a clear entrance where appropriate. Avoid arbitrary decorative clutter. Keep the plan within 80 operations and 300 mm per axis.`;
  if (!existingPlan) return `Create a printable constructive CAD plan for this request: ${normalized}
${rules}`;
  const validated = validateCadPlan(existingPlan);
  return `Revise the existing printable CAD plan according to this follow-up instruction: ${normalized}
Return the complete replacement plan, not a patch. Preserve every existing feature that the instruction does not explicitly change. Keep names and coordinates stable where possible.
Existing CAD plan:
${JSON.stringify(validated)}
${rules}`;
}

export async function buildCadModel(plan: CadPlan) {
  validateCadPlan(plan);
  const { Manifold } = await getManifold();
  const resources: InstanceType<typeof Manifold>[] = [];
  function keep(solid: InstanceType<typeof Manifold>) {
    resources.push(solid);
    return solid;
  }
  function shape({type, size: [w,d,h]}: CadPrimitive) {
    switch (type) {
      case "box": case "cutBox":
        return keep(keep(Manifold.cube([w,d,h])).translate([-w/2,-d/2,0]));
      case "roof":
        return keep(Manifold.hull([-d/2,d/2].flatMap(y =>
          [[-w/2,y,0],[w/2,y,0],[0,y,h]] as Vec3[])));
      case "limb":
      case "ear": {
        // Work in unit coordinates so the rounded ends stay inside the
        // declared dimensions even for very short or narrow parts.
        const oval = (rx:number, ry:number, rz:number, y:number, z:number) =>
          keep(keep(keep(Manifold.sphere(1,32)).scale([rx,ry,rz])).translate([0,y,z]));
        const ear = type === "ear";
        const base = oval(.5,.5,.24,0,.24);
        const tip = ear ? oval(.073,.14,.064,.13,.936) : oval(.34,.34,.17,0,.83);
        let solid = keep(Manifold.hull([base,tip]));
        if (ear) {
          const bowl = keep(Manifold.hull([
            oval(.31,.36,.15,-.34,.38),
            oval(.046,.16,.045,-.13,.79)
          ]));
          solid = keep(solid.subtract(bowl));
        }
        return keep(solid.scale([w,d,h]));
      }
      case "ellipsoid":
        return keep(keep(keep(Manifold.sphere(1,48)).scale([w/2,d/2,h/2])).translate([0,0,h/2]));
      case "leaf": {
        const sections = Array.from({length:19}, (_,i) => {
          const t=i/18, arch=Math.sin(Math.PI*t)*w*0.12-t*t*w*0.08;
          const radius=Math.max(0.6,d/2*Math.sin(Math.PI*t)**0.72);
          return [-radius,radius].flatMap(y => [[w*t,y,arch],[w*t,y,arch+h]] as Vec3[]);
        });
        return keep(Manifold.union(sections.slice(1).map((section,i) =>
          keep(Manifold.hull([...sections[i],...section])))));
      }
      default:
        return keep(keep(Manifold.cylinder(h,1,type==="cone" ? 0 : 1,64)).scale([w/2,d/2,1]));
    }
  }
  try {
    const positive: typeof resources = [], cuts: typeof resources = [];
    for (const primitive of plan.primitives) {
      const rotated=keep(shape(primitive).rotate(primitive.rotation ?? [0,0,0]));
      const solid=keep(rotated.translate(primitive.position));
      (primitive.type.startsWith("cut") ? cuts : positive).push(solid);
    }
    if (!positive.length) throw new Error("Der Bauplan enthält nur Aussparungen.");
    const body=keep(Manifold.union(positive));
    const model=cuts.length ? keep(body.subtract(keep(Manifold.union(cuts)))) : body;
    if (model.isEmpty()) throw new Error("Die Aussparungen entfernen das gesamte Modell.");
    const {min,max}=model.boundingBox();
    const dimensions=max.map((v,i)=>v-min[i]);
    if (dimensions.some(n=>!Number.isFinite(n) || n>300.001)) throw new Error("Das fertige Modell überschreitet 300 mm.");
    const mesh=extractSolidMesh(keep(model.translate([-min[0],-min[1],-min[2]])).getMesh());
    const report=validateMeshGeometry(mesh);
    if (!report.valid) throw new Error("CAD-Geometrie fehlerhaft. " + report.errors.join(" "));
    return {
      stl: encodeBinaryStl(mesh, "AI Print Studio CAD"),
      dimensions: dimensions.map(n=>Math.round(n*100)/100),
      components: report.stats.connectedComponents,
      positions: new Float32Array(mesh.triangles.flatMap(face=>face.flatMap(i=>mesh.vertices[i])))
    };
  } finally {
    for (const resource of resources.reverse()) resource.delete();
  }
}

export function exampleHouse(): CadPlan {
  const primitives: CadPrimitive[] = [];
  const add = (type: CadPrimitive["type"], name: string, position: Vec3, size: Vec3, rotation: Vec3 = [0,0,0]) =>
    primitives.push({type,name,position,size,rotation});
  add("box","Sockel",[40,31,0],[76,56,4]);
  add("box","Wände",[40,31,3],[74,54,38]);
  add("box","Traufe",[40,31,39],[80,58,2]);
  add("roof","Satteldach",[40,31,40],[80,58,25]);
  add("cylinder","First",[40,60,63.5],[3,3,58],[90,0,0]);
  add("box","Kamin",[59,43,48],[8,8,14]);
  add("box","Kaminhut",[59,43,60],[10,10,3]);
  add("cutBox","Kaminöffnung",[59,43,57],[5,5,8]);
  for(const x of [18,62])for(const side of [1,-1]){
   const y=31-27*side;
   add("box","Rahmen",[x,y,14],[16,2,18]);
   add("box","Fensterbank",[x,y,12],[18,4,2.4]);
   for(const dx of [-3.45,3.45])for(const z of [16,23.5])add("cutBox","Scheibe",[x+dx,y,z],[5.5,5,6.1]);
  }
  add("box","Türrahmen",[40,4,3],[16,3,28]);
  add("cutBox","Tür",[40,4,4],[12,5,25]);
  add("box","Stufe",[40,3,0],[18,6,4]);
  for(let i=0;i<3;i++) add("cutBox","Giebelöffnung",[40,2,46+i*3],[16-4*i,5,1.5]);
  return {title:"Beispielhaus · Satteldach und vier Fenster",widthMm:80,depthMm:60,heightMm:65,primitives};
}
