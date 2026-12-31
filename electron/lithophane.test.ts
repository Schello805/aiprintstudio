import {it,expect} from "vitest";
import {mkdtemp,rm} from "node:fs/promises";
import {join} from "node:path";
import {tmpdir} from "node:os";
import sharp from "sharp";
import {createRelief, type ReliefOptions} from "./relief";

it.each(["rectangle","rounded","heart","shield","hexagon","circle"] as const)("exports a closed monochrome %s lithophane",async shape=>{
  const dir=await mkdtemp(join(tmpdir(),"litho-"));
  try {
    const file=join(dir,"test.jpg");
    const pixels=Buffer.from(Array.from({length:1024*640},(_,i)=>i%1024<512?0:255));
    await sharp(pixels,{raw:{width:1024,height:640,channels:1}}).jpeg().toFile(file);
    const curveAngle=shape==="rectangle"?0:60;
    const opts:Partial<ReliefOptions>={shape,curveAngle,outputMode:"lithophane",baseMm:0.8,reliefMm:2.4,widthMm:100,resolution:160,layerHeightMm:0.2,borderMm:2,borderHeightMm:2.4,holeDiameterMm:5,colors:["#FF0000","#FFFFFF"],sourceColors:["#FF0000","#FFFFFF"],colorMapping:[0,1]};
    const r=await createRelief(file,dir,opts);
    expect(r.heightMm).toBe(shape==="circle"?100:62.5);
    expect(r.printability.checks.find(c=>c.label==="Mindeststärke")?.status).toBe("ok");
    // A closed shell with one through-hole has Euler characteristic zero.
    expect(r.vertexCount-r.triangleCount/2).toBe(0);
    expect(r.options.colors).toEqual([]);
    expect(r.geometryValidation.valid).toBe(true);
    expect(r.slicer.layerCount).toBe(Math.ceil(r.facts!.height/0.2-1e-6));
    expect(r.slicer.colorChanges).toBe(0);
    const p=r.sectionMesh!.positions;
    const radius=100/(Math.PI/3);
    const thickness=(x:number)=>{
      let max=0;
      for(let i=0;i<p.length;i+=3)if(Math.abs(p[i]-x)<1 && Math.abs(p[i+2])<1)
        max=Math.max(max,curveAngle?radius-Math.hypot(p[i],radius-p[i+1]):p[i+1]);
      return max;
    };
    expect(thickness(-15)).toBeCloseTo(3.2,2);
    expect(thickness(15)).toBeCloseTo(0.8,2);
    if(curveAngle)expect(r.slicer.layerCount).toBeGreaterThan(16);
  } finally {await rm(dir,{recursive:true,force:true});}
});
