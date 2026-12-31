import { estimateMeshVolume, type Mesh, type MaterialVolume } from "./relief-export.js";

// Only absorb isolated specks. Long fine lines and disconnected background
// holes deserve a warning rather than a destructive change to the artwork.
export function cleanIslands(cells: number[], width: number, dx: number, dy: number, nozzle: number, body: number, apply: boolean) {
  const seen = new Uint8Array(cells.length);
  const output = cells.slice();
  let specks = 0, fine = 0;
  for (let start=0; start<cells.length; start++) {
    const color = cells[start];
    if (seen[start] || color < 0 || color === body) continue;
    const queue = [start], borders = new Map<number, number>();
    seen[start] = 1;
    let left=width, right=0, top=cells.length, bottom=0;
    for (let j=0; j<queue.length; j++) {
      const i=queue[j], x=i%width, y=Math.floor(i/width);
      left=Math.min(left,x); right=Math.max(right,x); top=Math.min(top,y); bottom=Math.max(bottom,y);
      for (const n of [x ? i-1 : -1, x+1<width ? i+1 : -1, i-width, i+width]) {
        if (n<0 || n>=cells.length || cells[n]<0) continue;
        if (cells[n]!==color) borders.set(cells[n], (borders.get(cells[n])??0)+1);
        else if (!seen[n]) { seen[n]=1; queue.push(n); }
      }
    }
    const w=(right-left+1)*dx, h=(bottom-top+1)*dy;
    const neighbor=[...borders].sort((a,b)=>b[1]-a[1])[0];
    if (Math.max(w,h)<nozzle && neighbor) {
      specks++;
      if (apply) for (const i of queue) output[i]=neighbor[0];
    } else if (Math.min(w,h)<nozzle) fine++;
  }
  return {output, specks, fine};
}

export function printFacts(mesh: Mesh, materials: number[] | undefined, slots: number, body: number, parts?: MaterialVolume[], firstLayer=0.2) {
  const weights = Array<number>(Math.max(1,slots)).fill(0);
  let overhang = 0, minZ=Infinity, maxZ=-Infinity;
  for (const [, ,z] of mesh.vertices) { minZ=Math.min(minZ,z); maxZ=Math.max(maxZ,z); }
  for (let i=0;i<mesh.triangles.length;i++) {
    const [ia,ib,ic]=mesh.triangles[i], a=mesh.vertices[ia], b=mesh.vertices[ib], c=mesh.vertices[ic];
    const x=b[0]-a[0], y=b[1]-a[1], z=b[2]-a[2];
    const u=c[0]-a[0], v=c[1]-a[1], w=c[2]-a[2];
    const nz=x*v-y*u;
    if (nz<0 && Math.min(a[2],b[2],c[2])>minZ+firstLayer && -nz>Math.hypot(y*w-z*v,z*u-x*w)) overhang+=-nz/2;
    if (!parts && nz>0) weights[materials?.[i]??body]+=nz/2*Math.max(0,(a[2]+b[2]+c[2])/3-minZ);
  }
  if (parts) for (const part of parts) weights[part.material]+=estimateMeshVolume(part.mesh);
  const total=weights.reduce((a,b)=>a+b,0);
  return {fractions:weights.map((n,i)=>total ? n/total : Number(i===body)), overhang, height:maxZ-minZ, minZ};
}

// Sample wall thickness along both axes. Ignore isolated corner cuts and
// require a narrow span to persist for at least one nozzle diameter.
export function narrowWalls(mesh:Mesh, plane:number, nozzle:number) {
  for (const axis of [0,1]) {
    const rows=new Map<number,number[]>();
    for (const tri of mesh.triangles) {
      const points:number[][]=[];
      for(let j=0;j<3;j++){
        const a=mesh.vertices[tri[j]],b=mesh.vertices[tri[(j+1)%3]];
        if((a[2]>plane)===(b[2]>plane))continue;
        const t=(plane-a[2])/(b[2]-a[2]);
        points.push([axis,1-axis].map(k=>a[k]+(b[k]-a[k])*t));
      }
      if(points.length!==2)continue;
      const [[x,y],[u,v]]=points, step=nozzle/4;
      for(let r=Math.ceil(Math.min(y,v)/step);r*step<Math.max(y,v);r++){
        const row=rows.get(r)??[];
        row.push(x+(u-x)*(r*step-y)/(v-y)); rows.set(r,row);
      }
    }
    const runs=new Map<number,{x:number;length:number}[]>();
    for(const r of [...rows.keys()].sort((a,b)=>a-b)){
      const row=rows.get(r)!.sort((a,b)=>a-b), previous=runs.get(r-1)??[];
      const next=[];
      for(let j=1;j<row.length;j+=2){
        const width=row[j]-row[j-1], x=(row[j]+row[j-1])/2;
        if(width<0.005 || width>=nozzle-0.001)continue;
        const length=1+(previous.find(p=>Math.abs(p.x-x)<nozzle/2)?.length??0);
        if(length>=5)return true;
        next.push({x,length});
      }
      runs.set(r,next);
    }
  }
  return false;
}
