// Explicit source-provided gate positions and bounds; no inferred vertical sweeps.
export function radarGates(volume){
 if(!volume||typeof volume.source!=='string'||!volume.source.trim()||!Number.isFinite(Date.parse(volume.time))||!Array.isArray(volume.sweeps))return [];
 const out=[];
 for(const sweep of volume.sweeps){
  if(!Number.isFinite(sweep.elevationDeg)||!Array.isArray(sweep.gates))continue;
  for(const g of sweep.gates){
   if(!g||g.valid!==true||!Number.isFinite(g.dbz)||!Array.isArray(g.vertices)||g.vertices.length!==8)continue;
   if(!g.vertices.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90))continue;
   if(g.altitudeDatum!=='WGS84')continue;
   out.push({vertices:g.vertices,dbz:g.dbz,elevationDeg:sweep.elevationDeg,time:volume.time,source:volume.source});
  }
 }
 return out;
}
export const faces=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
