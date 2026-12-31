export const beds: Record<string,number[]> = {
  "Ohne Bauraumprüfung": [Infinity,Infinity,Infinity],
  "Kobra S1":[250,250,250], "Kobra S1 Max":[350,350,350],
  "Kobra 3 / 3 V2":[255,255,260], "Kobra 3 Max / Max V2":[426,420,501],
  "Kobra 2 / Neo / Pro":[220,220,250], "Kobra 2 Plus":[320,320,400],
  "Kobra 2 Max":[426,426,500], "Kobra X / 4":[260,260,260]
};
function distance(a:string,b:string) {
  return Math.hypot(...[1,3,5].map(i=>parseInt(a.slice(i,i+2),16)-parseInt(b.slice(i,i+2),16)));
}
export function assignColors(source:string[], available:string[]) {
  return source.map(c=>available.reduce((best,v,i)=>distance(c,v)<distance(c,available[best]) ? i : best,0));
}
export function simplify(colors:string[], limit=colors.length) {
  const kept=[...colors];
  while(kept.length>1) {
    let best=Infinity, drop=0;
    for(let i=0;i<kept.length;i++) for(let j=i+1;j<kept.length;j++) {
      const d=distance(kept[i],kept[j]);
      if(d<best){best=d;drop=j;}
    }
    if(limit<colors.length ? kept.length<=limit : best>58) break;
    kept.splice(drop,1);
  }
  return kept;
}

// A horizontal cut through the triangle mesh. Each segment contributes
// crossings to scan rows, paired by parity so internal holes stay empty.
export function section(positions:number[],indices:number[],plane:number,size:number,res=600) {
  const rows:number[][]=Array.from({length:res},()=>[]);
  for(let i=0;i<indices.length;i+=3) {
    let x=0,y=0,first=true;
    for(let j=0;j<3;j++){
      const a=indices[i+j]*3,b=indices[i+(j+1)%3]*3;
      const lo=positions[a+1],hi=positions[b+1];
      if((lo>plane)===(hi>plane))continue;
      const t=(plane-lo)/(hi-lo);
      const coord=(k:number)=>((positions[a+k]+t*(positions[b+k]-positions[a+k]))/size+0.5)*res;
      const u=coord(0),v=coord(2);
      if(first){x=u;y=v;first=false;continue;}
      for(let r=Math.max(0,Math.ceil(Math.min(y,v)-0.5));r<res && r+0.5<Math.max(y,v);r++)
        rows[r].push(x+(u-x)*(r+0.5-y)/(v-y));
    }
  }
  return rows.map(row=>row.sort((a,b)=>a-b));
}
