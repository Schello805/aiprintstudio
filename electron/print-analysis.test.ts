import { expect,it } from "vitest";
import { cleanIslands,narrowWalls } from "./print-analysis";
import { assignColors,section,simplify } from "../src/domain/print-plan";
import { mkdtemp,readFile,rm,writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import JSZip from "jszip";
import { createRelief } from "./relief";

it("preserves strokes while absorbing specks",()=>{
  const r=cleanIslands([1,0,2,0,0,0,0,2,0,0,0,0,2,0,0],5,0.2,0.2,0.4,0,true);
  expect(r.output.slice(0,3)).toEqual([0,0,2]);
  expect(r.fine).toBe(1);
});
it("distinguishes a narrow stroke from a printable one",()=>{
  const mesh={vertices:[[0,0,0],[0.3,0,0],[0.3,5,0],[0,5,0],[0,0,1],[0.3,0,1],[0.3,5,1],[0,5,1]],triangles:[[0,3,7],[0,7,4],[1,2,6],[1,6,5]]} as import("./relief-export").Mesh;
  expect(narrowWalls(mesh,0.5,0.4)).toBe(true);
  expect(narrowWalls(mesh,0.5,0.2)).toBe(false);
});
it("merges two reds into one 3MF slot and slices only the first 0.6 mm in color",async()=>{
 const dir=await mkdtemp(join(tmpdir(),"aps-plan-"));
 try {
  const file=join(dir,"test.svg");
  await writeFile(file,'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="white"/><rect x="20" y="20" width="30" height="60" fill="red"/><rect x="50" y="20" width="30" height="60" fill="#ee0000"/></svg>');
  const sourceColors=["#FF0000","#EE0000","#FFFFFF"],colors=simplify(sourceColors);
  expect(colors).toEqual(["#FF0000","#FFFFFF"]);
  const r=await createRelief(file,dir,{processingMode:"coaster",pipelineKind:"coaster",baseMm:3,widthMm:100,resolution:80,colors,sourceColors,colorMapping:assignColors(sourceColors,colors),layerHeightMm:0.15});
  const archive=await JSZip.loadAsync(await readFile(r.threeMfPath));
  expect(JSON.parse(await archive.file("Metadata/project_settings.config")!.async("string")).filament_colour).toEqual(colors);
  expect(r.facts!.overhang).toBe(0);
  expect(r.slicer.layerCount).toBe(20);
  expect(r.slicer.colorChanges).toBe(4);
  expect(r.facts!.fractions.reduce((a,b)=>a+b)).toBeCloseTo(1);
  const red=r.preview.colorParts.find(p=>p.color===colors[0])!;
  expect(section(r.preview.positions,red.indices,2.9,100)[300]).toHaveLength(2);
  expect(section(r.preview.positions,red.indices,2.3,100)[300]).toHaveLength(0);
  const eco=await createRelief(file,dir,{...r.options,economy:true});
  expect(eco.slicer.colorChanges).toBe(2);
  expect(eco.facts!.fractions[0]).toBeCloseTo(r.facts!.fractions[0]/2,3);
  expect(eco.geometryValidation.valid).toBe(true);
 }finally{await rm(dir,{recursive:true,force:true});}
});
