import {distanceKm,bearingDeg} from '../meteorology.mjs';
import {validFrame} from '../precipitation.mjs';
const caches=new WeakMap(), pairCache=new WeakMap();
export function components(frame){
 if(!frame?.grid||!validFrame(frame))return null;if(caches.has(frame))return caches.get(frame);
 const g=frame.grid,n=g.rows*g.cols,labels=new Int32Array(n);labels.fill(-1);const queue=new Int32Array(n),parts=[];
 const rate=i=>g.packed[i]===null?null:g.packed[i]*g.scale+g.offset;
 for(let i=0;i<n;i++){if(labels[i]!==-1||!(rate(i)>0))continue;const id=parts.length;let tail=1,head=0,lat=0,lon=0,weight=0,max=0;queue[0]=i;labels[i]=id;
  while(head<tail){const j=queue[head++],row=Math.floor(j/g.cols),col=j%g.cols,r=rate(j),y=g.north-row*g.dlat,x=g.west+col*g.dlon,w=r*Math.cos(y*Math.PI/180);lat+=y*w;lon+=x*w;weight+=w;max=Math.max(max,r);
   for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;const rr=row+dr,cc=col+dc;if(rr<0||rr>=g.rows||cc<0||cc>=g.cols)continue;const k=rr*g.cols+cc;if(labels[k]===-1&&rate(k)>0){labels[k]=id;queue[tail++]=k}}
  }
  parts.push({id,lat:lat/weight,lon:lon/weight,maximum:max,count:tail,cells:queue.slice(0,tail)});
 }
 const res={frame,grid:g,labels,parts};caches.set(frame,res);return res;
}
function same(a,b){return ['north','west','dlat','dlon','rows','cols'].every(k=>a[k]===b[k])}
function best(map){let id=null,n=0,tie=false;for(const [k,v] of map){if(v>n){id=k;n=v;tie=false}else if(v===n){tie=true}}return tie?null:{id,n}}
export function matchStorms(previous,current){
 if(!previous||!current)return null;let prevCache=pairCache.get(current);if(prevCache?.previous===previous)return prevCache.result;
 const a=components(previous),b=components(current),dt=(Date.parse(current.time)-Date.parse(previous.time))/3600000;
 if(!a||!b||!same(a.grid,b.grid)||!(dt>0))return null;
 const forward=a.parts.map(()=>new Map()),back=b.parts.map(()=>new Map());
 for(let i=0;i<a.labels.length;i++){const p=a.labels[i],q=b.labels[i];if(p<0||q<0)continue;forward[p].set(q,(forward[p].get(q)??0)+1);back[q].set(p,(back[q].get(p)??0)+1)}
 const tracks=new Map();
 for(const q of b.parts){const chosen=best(back[q.id]);if(!chosen||chosen.id===null)continue;const p=a.parts[chosen.id],reciprocal=best(forward[p.id]);if(!reciprocal||reciprocal.id!==q.id)continue;
  const overlap=chosen.n,union=p.count+q.count-overlap;
  tracks.set(q.id,{previous:p,current:q,dt,kmh:distanceKm(p,q)/dt,bearing:bearingDeg(p,q),overlapCells:overlap,overlapFraction:overlap/union,priorAlternatives:forward[p.id].size,currentAlternatives:back[q.id].size});
 }
 const result={previous:a,current:b,tracks};pairCache.set(current,{previous,result});return result
}
export function componentAt(frame,point){
 const c=components(frame);if(!c||!point)return null;const g=c.grid,i=Math.floor((g.north+g.dlat/2-point.lat)/g.dlat),j=Math.floor((point.lon-g.west+g.dlon/2)/g.dlon);if(i<0||j<0||i>=g.rows||j>=g.cols)return null;return c.parts[c.labels[i*g.cols+j]]??null
}
export function selectedComponent(frame,point){
 const c=components(frame);if(!c||!c.parts.length)return null;if(point)return componentAt(frame,point);return c.parts.reduce((a,b)=>b.maximum>a.maximum?b:a);
}
// Constant-translation scenario on the native component footprint. No assertion that the storm persists.
export function linearArrival(track,grid,observer){
 if(!track||!grid||!observer)return null;
 const km=111.1950802335329,cos=Math.cos(observer.lat*Math.PI/180),x=v=>(v-observer.lon)*km*cos,y=v=>(v-observer.lat)*km;
 const vx=(x(track.current.lon)-x(track.previous.lon))/track.dt,vy=(y(track.current.lat)-y(track.previous.lat))/track.dt;
 let earliest=Infinity;
 const slab=(low,high,v)=>v===0?(low<=0&&high>=0?[-Infinity,Infinity]:null):[Math.min(-low/v,-high/v),Math.max(-low/v,-high/v)];
 for(const i of track.current.cells){const row=Math.floor(i/grid.cols),col=i%grid.cols,lat=grid.north-row*grid.dlat,lon=grid.west+col*grid.dlon;
  const ax=slab(x(lon-grid.dlon/2),x(lon+grid.dlon/2),vx),ay=slab(y(lat-grid.dlat/2),y(lat+grid.dlat/2),vy);if(!ax||!ay)continue;
  const t0=Math.max(0,ax[0],ay[0]),t1=Math.min(ax[1],ay[1]);if(t0<=t1)earliest=Math.min(earliest,t0)
 }
 return Number.isFinite(earliest)?earliest:null;
}
