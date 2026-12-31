import { useEffect, useRef, useState } from "react";
import type { ReliefResult } from "../types/studio";
import { section } from "../domain/print-plan";

export function LayerView({result}:{result:NonNullable<ReliefResult>}) {
  const [layer,setLayer]=useState(1);
  const ref=useRef<HTMLCanvasElement>(null);
  const coaster=result.options.pipelineKind==="coaster";
  const {layerHeightMm:step}=result.slicer;
  const height=result.facts?.height ?? result.slicer.layerCount*step;
  const count=Math.max(1,Math.ceil(height/step-1e-6));
  const z=((layer-1)*step+Math.min(layer*step,height))/2;
  useEffect(()=>{
    const ctx=ref.current?.getContext("2d");
    if(!ctx)return;
    const mesh=result.sectionMesh ?? result.preview;
    ctx.clearRect(0,0,600,600);
    const parts=coaster ? result.preview.colorParts : [{indices:mesh.indices,color:"#c4d5e0"}];
    for(const part of parts){
      const rows=section(mesh.positions,part.indices,(result.facts?.minZ??0)+(coaster?height-z:z),Math.max(result.widthMm,result.facts?.footprint?.depth??result.heightMm)*1.06);
      ctx.fillStyle=part.color;
      rows.forEach((xs,y)=>{
        for(let i=1;i<xs.length;i+=2) ctx.fillRect(xs[i-1],coaster?599-y:y,xs[i]-xs[i-1],1);
      });
    }
  },[result,coaster,height,z]);
  return <div className="layer-view"><canvas ref={ref} width={600} height={600} aria-label="Modellquerschnitt"/>
    <label>Schicht {layer} von {count} · Schnitt bei {z.toFixed(2)} mm
      <input type="range" min={1} max={count} value={layer} onChange={e=>setLayer(+e.target.value)}/>
    </label><small>{coaster?"Farbkörper in Druckreihenfolge":"Geometrie ohne Oberflächenfarben"} · ohne Füllmuster und Fahrwege</small></div>;
}
