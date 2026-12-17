import {cellsOf,seriesBounds,rainColor,validFrame} from './precipitation.mjs';
import {distanceKm,bearingDeg,relativeBearing} from './meteorology.mjs';
const rad=Math.PI/180, km=6371.0088*rad;
const finite=Number.isFinite;
export function stormScene(frame,flashes=[],sites=[],observer=null,scale=null,terrain=[]){
 if(!validFrame(frame))return null;
 const bounds=seriesBounds([frame]),lat0=(bounds.north+bounds.south)/2,lon0=(bounds.west+bounds.east)/2;
 const cos=Math.cos(lat0*rad),east=lon=>(lon-lon0)*km*cos,north=lat=>(lat-lat0)*km;
 const x0=east(bounds.west),x1=east(bounds.east),y0=north(bounds.south),y1=north(bounds.north),extent=Math.max(x1-x0,y1-y0);
 let max=0,valid=0,missing=0,rainy=0;
 const cells=[];
 for(const c of cellsOf(frame)){
  if(c.rate===null){missing++;cells.push({x0:east(c.west),x1:east(c.east),y0:north(c.south),y1:north(c.north),rate:null});continue;}
  valid++;if(c.rate===0)continue;
  rainy++;max=Math.max(max,c.rate);cells.push({x0:east(c.west),x1:east(c.east),y0:north(c.south),y1:north(c.north),rate:c.rate});
 }
 const colorMax=Math.max(max,finite(scale)?scale:0), height=rate=>rate===null||colorMax===0?0:extent*.25*Math.log1p(rate)/Math.log1p(colorMax);
 for(const c of cells){c.z=height(c.rate);c.color=c.rate===null?'#3b444f':rainColor(c.rate,colorMax)}
 const inBounds=p=>p&&finite(p.lat)&&finite(p.lon)&&p.lat>=bounds.south&&p.lat<=bounds.north&&p.lon>=bounds.west&&p.lon<=bounds.east;
 const point=p=>({...p,x:east(p.lon),y:north(p.lat)});
 return {time:frame.time,source:frame.source,kind:frame.kind,bounds,x0,x1,y0,y1,extent,cells,terrain:terrain.filter(inBounds).map(point),valid,missing,rainy,max,colorMax,flashes:flashes.filter(inBounds).map(point),sites:sites.filter(inBounds).map(point),observer:inBounds(observer)?point(observer):null};
}
// Bearings use horizontal positions only. This compass strip is not optical camera anchoring.
const directionCache=new WeakMap();
export function stormCompass(frame,flashes,observer,heading){
 if(!validFrame(frame)||!observer||!finite(heading))return null;
 let cached=directionCache.get(frame);
 if(!cached||cached.lat!==observer.lat||cached.lon!==observer.lon){
 const rain=[];
 for(const c of cellsOf(frame)){
  if(!(c.rate>0))continue;
  const p={lat:(c.south+c.north)/2,lon:(c.west+c.east)/2};
  const nearest={lat:Math.max(c.south,Math.min(observer.lat,c.north)),lon:Math.max(c.west,Math.min(observer.lon,c.east))};
  const distance=distanceKm(observer,nearest);
  rain.push({bearing:bearingDeg(observer,p),distance,rate:c.rate,overhead:distance===0});
 }
 cached={lat:observer.lat,lon:observer.lon,rain};directionCache.set(frame,cached);
 }
 const electric=[];
 for(const p of flashes??[])if(finite(p.lat)&&finite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180)electric.push({bearing:relativeBearing(bearingDeg(observer,p),heading),distance:distanceKm(observer,p)});
 return {rain:cached.rain,electric,heading};
}
export class StormPerspective{
 constructor(canvas){
  this.canvas=canvas;this.ctx=canvas.getContext('2d');if(!this.ctx)throw Error('Canvas unavailable');
  this.scene=null;this.yaw=-.48;this.pitch=.66;this.zoom=1;this.frameRequest=null;
  let drag=null;const pointers=new Map();let pinch=null;const queue=()=>{if(this.frameRequest===null)this.frameRequest=requestAnimationFrame(()=>{this.frameRequest=null;this.draw()})};
  canvas.addEventListener('pointerdown',e=>{pointers.set(e.pointerId,[e.clientX,e.clientY]);drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);if(pointers.size===2){const [a,b]=pointers.values();pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);}});
  canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.size===2){const [a,b]=pointers.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch>0&&d>0)this.zoom*=d/pinch;pinch=d;queue();return;}if(!drag)return;this.yaw+=(e.clientX-drag[0])*.009;this.pitch=Math.max(.12,Math.min(Math.PI/2,this.pitch+(e.clientY-drag[1])*.006));drag=[e.clientX,e.clientY];queue()});
  const end=e=>{pointers.delete(e.pointerId);pinch=null;drag=pointers.size===1?[...pointers.values()][0]:null;};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
  canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom*=Math.exp(-e.deltaY*.001);queue()},{passive:false});
  canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')this.yaw-=.15;else if(e.key==='ArrowRight')this.yaw+=.15;else if(e.key==='ArrowUp')this.pitch=Math.min(Math.PI/2,this.pitch+.1);else if(e.key==='ArrowDown')this.pitch=Math.max(.12,this.pitch-.1);else if(e.key==='+')this.zoom*=1.15;else if(e.key==='-')this.zoom/=1.15;else return;e.preventDefault();queue()});
  let tap=null;
  canvas.addEventListener('pointerdown',e=>{tap=pointers.size===1?[e.clientX,e.clientY]:null});
  canvas.addEventListener('pointermove',e=>{if(tap&&Math.hypot(e.clientX-tap[0],e.clientY-tap[1])>6)tap=null});
  canvas.addEventListener('pointerup',e=>{if(!tap)return;tap=null;const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)*canvas.width/rect.width,y=(e.clientY-rect.top)*canvas.height/rect.height;const inside=p=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit};const hit=[...(this.hitSurfaces||[])].reverse().find(r=>inside(r.top));this.selectedRate=hit?hit.rate:null;queue()});
  window.addEventListener('resize',queue);
 }
 set(scene){this.scene=scene;this.selectedRate=null;this.hitSurfaces=[];this.draw()}
 reset(){this.yaw=-.48;this.pitch=.66;this.zoom=1;this.draw()}
 plan(){this.yaw=0;this.pitch=Math.PI/2;this.zoom=1;this.draw()}
 draw(){
  const c=this.canvas,ctx=this.ctx,dpr=window.devicePixelRatio||1,w=Math.max(1,Math.round(c.clientWidth*dpr)),h=Math.max(1,Math.round(c.clientHeight*dpr));
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}ctx.fillStyle='#0a121b';ctx.fillRect(0,0,w,h);
  const s=this.scene;if(!s)return;
  const cos=Math.cos(this.yaw),sin=Math.sin(this.yaw),sp=Math.sin(this.pitch),cp=Math.cos(this.pitch);
  const rotate=(x,y,z=0)=>{const X=cos*x+sin*y,Y=-sin*x+cos*y;return [X,sp*Y+cp*z,Y]};
  const corners=[],zMax=s.max>0?s.extent*.25*Math.log1p(s.max)/Math.log1p(s.colorMax):0;
  for(const x of [s.x0,s.x1])for(const y of [s.y0,s.y1])for(const z of [0,zMax])corners.push(rotate(x,y,z));
  const minX=Math.min(...corners.map(p=>p[0])),maxX=Math.max(...corners.map(p=>p[0])),minY=Math.min(...corners.map(p=>p[1])),maxY=Math.max(...corners.map(p=>p[1]));
  const unit=(h>w?Math.max(w*.98/(maxX-minX||1),h*.72/(maxY-minY||1)):Math.min(w*.96/(maxX-minX||1),h*.9/(maxY-minY||1)))*this.zoom,centerX=(maxX+minX)/2,centerY=(maxY+minY)/2;
  const project=(x,y,z=0)=>{const [X,Y,D]=rotate(x,y,z);return [w*.5+(X-centerX)*unit,h*.5-(Y-centerY)*unit,D]};
  const poly=(points,fill,stroke)=>{ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(const p of points.slice(1))ctx.lineTo(p[0],p[1]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}};
  const line=(a,b,color)=>{ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()};
  const footprint=(x0,x1,y0,y1,z)=>[project(x0,y0,z),project(x1,y0,z),project(x1,y1,z),project(x0,y1,z)];
  poly(footprint(s.x0,s.x1,s.y0,s.y1,0),'#14232c','#667b8c');
  ctx.lineWidth=Math.max(1,dpr*.75);
  // OSM raster tiles projected onto the geographic ground plane.
  const b=s.bounds,span=Math.max(b.east-b.west,b.north-b.south);
  const z=Math.max(0,Math.min(15,Math.floor(Math.log2(360/Math.max(span,0.00001))))),n=2**z;
  const tx=lon=>(lon+180)/360*n,ty=lat=>(1-Math.asinh(Math.tan(Math.max(-85.0511,Math.min(85.0511,lat))*rad))/Math.PI)/2*n;
  const lon=x=>x/n*360-180,lat=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/n)))/rad;
  const east=v=>(v-(b.west+b.east)/2)*km*Math.cos((b.north+b.south)/2*rad),north=v=>(v-(b.north+b.south)/2)*km;
  this.tiles??=new Map();
  ctx.save();const clip=footprint(s.x0,s.x1,s.y0,s.y1,0);ctx.beginPath();clip.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.clip();
  for(let x=Math.max(0,Math.floor(tx(b.west)));x<=Math.min(n-1,Math.floor(tx(b.east)));x++)for(let y=Math.max(0,Math.floor(ty(b.north)));y<=Math.min(n-1,Math.floor(ty(b.south)));y++){
   const k=z+'/'+x+'/'+y;let im=this.tiles.get(k);if(!im){im=new Image();this.tiles.set(k,im);im.onload=()=>this.draw();im.src='https://tile.openstreetmap.org/'+k+'.png';}
   if(!im.complete||!im.naturalWidth)continue;
   const a=project(east(lon(x)),north(lat(y))),u=project(east(lon(x+1)),north(lat(y))),v=project(east(lon(x)),north(lat(y+1)));
   ctx.save();ctx.transform((u[0]-a[0])/256,(u[1]-a[1])/256,(v[0]-a[0])/256,(v[1]-a[1])/256,a[0],a[1]);ctx.globalAlpha=.85;ctx.drawImage(im,0,0,256,256);ctx.fillStyle='#08121b';ctx.globalAlpha=.38;ctx.fillRect(0,0,256,256);ctx.restore();
  }ctx.restore();
  // Native georeferenced DEM samples; no synthetic terrain outside coverage.
  for(const p of s.terrain??[]){const q=project(p.x,p.y,p.z/1000);const t=Math.max(0,Math.min(1,p.z/300));ctx.fillStyle='rgb('+Math.round(42+70*t)+','+Math.round(75+65*t)+','+Math.round(52+45*t)+')';ctx.fillRect(q[0],q[1],Math.max(1,unit*.03),Math.max(1,unit*.03));}
  // Geographic reference grid, equal-distance intervals; no resampling of precipitation.
  const gridStep=s.extent/8;
  if(![...this.tiles.values()].some(im=>im.complete&&im.naturalWidth))for(let x=Math.ceil(s.x0/gridStep)*gridStep;x<s.x1;x+=gridStep)line(project(x,s.y0),project(x,s.y1),'#2a3e4b');
  if(![...this.tiles.values()].some(im=>im.complete&&im.naturalWidth))for(let y=Math.ceil(s.y0/gridStep)*gridStep;y<s.y1;y+=gridStep)line(project(s.x0,y),project(s.x1,y),'#2a3e4b');
  // Shared corner heights form a continuous intensity surface without changing source values.
  const vertices=new Map(),key=(x,y)=>x.toFixed(7)+','+y.toFixed(7);
  for(const r of s.cells){if(r.rate===null)continue;for(const x of [r.x0,r.x1])for(const y of [r.y0,r.y1]){const k=key(x,y),v=vertices.get(k)||[0,0];v[0]+=r.z;v[1]++;vertices.set(k,v)}}
  const vertex=(x,y,r)=>{const v=vertices.get(key(x,y));return project(x,y,r.rate===null?0:(v?v[0]/v[1]:r.z))};
  const edges=new Map(),edgeKey=(a,b)=>[a,b].sort().join('|');
  const cellKeys=r=>[key(r.x0,r.y0),key(r.x1,r.y0),key(r.x1,r.y1),key(r.x0,r.y1)];
  for(const r of s.cells){if(!(r.rate>0))continue;const k=cellKeys(r);for(let i=0;i<4;i++){const e=edgeKey(k[i],k[(i+1)%4]);edges.set(e,(edges.get(e)||0)+1)}}
  this.hitSurfaces=[];
  const sorted=s.cells.map(c=>({c,depth:-sin*(c.x0+c.x1)/2+cos*(c.y0+c.y1)/2})).sort((a,b)=>b.depth-a.depth);
  for(const {c:r} of sorted){
   const base=footprint(r.x0,r.x1,r.y0,r.y1,0),top=[vertex(r.x0,r.y0,r),vertex(r.x1,r.y0,r),vertex(r.x1,r.y1,r),vertex(r.x0,r.y1,r)];
   if(r.z>0&&cp>1e-5){ctx.globalAlpha=.32;for(let i=0;i<4;i++){const j=(i+1)%4,k=cellKeys(r);if(edges.get(edgeKey(k[i],k[j]))>1)continue;if(base[i][2]+base[j][2]>(base[(i+2)%4][2]+base[(i+3)%4][2]))continue;poly([base[i],base[j],top[j],top[i]],r.color)}ctx.globalAlpha=1}
   ctx.globalAlpha=r.rate===null?.35:.78;poly(top,r.color);ctx.globalAlpha=1;if(r.rate!==null)this.hitSurfaces.push({top,rate:r.rate});
  }
  // GLM marks are detections at recorded horizontal coordinates, never lightning bolt altitude or impact locations.
  ctx.lineWidth=1.4*dpr;
  for(const f of s.flashes){const p=project(f.x,f.y,0),r=3.2*dpr;ctx.strokeStyle='#fff1a3';ctx.beginPath();ctx.moveTo(p[0]-r,p[1]);ctx.lineTo(p[0]+r,p[1]);ctx.moveTo(p[0],p[1]-r);ctx.lineTo(p[0],p[1]+r);ctx.stroke()}
  ctx.font=Math.round(12*dpr)+'px system-ui';ctx.textBaseline='middle';
  const pins=[...s.sites,...(s.observer?[{...s.observer,label:'GPS'}]:[])].map(p=>({...p,q:project(p.x,p.y)})).sort((a,b)=>a.q[1]-b.q[1]);
  const occupied=[];
  for(const p of pins){
   const q=p.q,r=4*dpr;if(q[0]<0||q[0]>w||q[1]<0||q[1]>h)continue;
   ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(q[0],q[1],r,0,Math.PI*2);ctx.fill();
   const tw=ctx.measureText(p.label).width+12*dpr,th=19*dpr,x=Math.max(5*dpr,Math.min(w-tw-5*dpr,q[0]+16*dpr));let y=Math.max(th/2+4*dpr,Math.min(h-th/2-4*dpr,q[1]-12*dpr));
   for(let k=0;k<occupied.length;k++){const a=occupied[k];if(x<a.x+a.w&&x+tw>a.x&&Math.abs(y-a.y)<(th+a.h)/2+3*dpr)y=a.y+(th+a.h)/2+3*dpr}
   if(y>h-th/2-4*dpr){y=h-th/2-4*dpr;while(occupied.some(a=>x<a.x+a.w&&x+tw>a.x&&Math.abs(y-a.y)<(th+a.h)/2+3*dpr)&&y>th/2)y-=th+3*dpr}
   occupied.push({x,y,w:tw,h:th});line(q,[x,y],'#dce7f1');ctx.fillStyle='#101417ee';ctx.fillRect(x,y-th/2,tw,th);ctx.fillStyle='#dce7f1';ctx.fillText(p.label,x+6*dpr,y);
  }
  const origin=project(s.x0,s.y0),northArrow=project(s.x0,s.y0+s.extent*.13);
  line(origin,northArrow,'#f3ce68');ctx.fillStyle='#f3ce68';ctx.fillText('N',northArrow[0]+4*dpr,northArrow[1]);ctx.fillStyle='#98a9b9';ctx.fillText(Math.round(gridStep)+' km / grid',14*dpr,h-15*dpr);ctx.textAlign='right';ctx.fillStyle='#fff';ctx.fillText('© OpenStreetMap contributors',w-12*dpr,h-15*dpr);ctx.textAlign='left';if(Number.isFinite(this.selectedRate)){const label=this.selectedRate.toLocaleString(undefined,{maximumFractionDigits:2})+' mm/h';const tw=ctx.measureText(label).width+24*dpr;ctx.fillStyle='#20252aee';ctx.fillRect(w/2-tw/2,12*dpr,tw,30*dpr);ctx.fillStyle='#fff';ctx.fillText(label,w/2-tw/2+12*dpr,27*dpr);}
 }
}
export function drawStormCompass(canvas,result,scale){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;ctx.fillStyle='#101417';ctx.fillRect(0,0,w,h);if(!result)return;
 const x=b=>(b+180)/360*w, mid=h*.66;
 ctx.strokeStyle='#617789';ctx.beginPath();ctx.moveTo(0,mid);ctx.lineTo(w,mid);ctx.stroke();
 const bins=new Float32Array(w);for(const r of result.rain){const col=Math.max(0,Math.min(w-1,Math.floor(x(relativeBearing(r.bearing,result.heading)))));bins[col]=Math.max(bins[col],r.rate)}
 for(let col=0;col<w;col++){const rate=bins[col];if(rate===0)continue;const t=scale>0?Math.log1p(rate)/Math.log1p(scale):0;ctx.strokeStyle=rainColor(rate,scale);ctx.beginPath();ctx.moveTo(col,mid);ctx.lineTo(col,mid-t*h*.52);ctx.stroke()}
 for(const f of result.electric){ctx.fillStyle='#fff1a3';ctx.fillRect(x(f.bearing)-1,mid+4,2,9)}
 ctx.fillStyle='#edf2f6';ctx.textAlign='center';ctx.font='12px system-ui';for(const a of [-180,-90,0,90,180]){ctx.fillText(a===0?'0°':a+'°',Math.max(22,Math.min(w-22,x(a))),h-5)}ctx.strokeStyle='#fff';ctx.beginPath();ctx.moveTo(w/2,0);ctx.lineTo(w/2,mid);ctx.stroke();
}
