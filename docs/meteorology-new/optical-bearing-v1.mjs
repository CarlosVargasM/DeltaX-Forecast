// Calibrated optical bearing overlay. A sky pixel specifies an azimuth, not a cloud altitude.
// Intrinsics use a centered pinhole approximation, calibrated against a fixed distant object.
import {bearingDeg,distanceKm,relativeBearing} from '../meteorology.mjs';
import {rainColor} from '../precipitation.mjs';
import {preparePanorama} from './rain-panorama-v2.mjs';
const rad=Math.PI/180,finite=Number.isFinite,norm=x=>(x%360+360)%360,eps=Number.EPSILON*16;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const combine=(a,b,c,s,t)=>a.map((v,i)=>v+s*b[i]+t*c[i]);
// W3C device orientation intrinsic Z-X'-Y''. Portrait axes are fixed to the device.
export function cameraBasis(pose,screenAngle=0){
 if(!pose||pose.absolute!==true||![pose.alpha,pose.beta,pose.gamma,screenAngle].every(finite))return null;
 const a=pose.alpha*rad,b=pose.beta*rad,g=pose.gamma*rad,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cg=Math.cos(g),sg=Math.sin(g),s=screenAngle*rad;
 const right=[ca*cg-sa*sb*sg,sa*cg+ca*sb*sg,-cb*sg],up=[-sa*cb,ca*cb,sb],forward=[-(ca*sg+sa*sb*cg),-(sa*sg-ca*sb*cg),-cb*cg];
 return {right:right.map((v,i)=>v*Math.cos(s)+up[i]*Math.sin(s)),up:up.map((v,i)=>v*Math.cos(s)-right[i]*Math.sin(s)),forward};
}
export function fitFocal(firstPose,secondPose,pixel,viewport,screenAngle=0){
 const a=cameraBasis(firstPose,screenAngle),b=cameraBasis(secondPose,screenAngle);if(!a||!b||!viewport||!pixel)return null;
 const z=dot(a.forward,b.forward);if(!(z>0))return null;
 const rx=dot(a.forward,b.right)/z,ry=dot(a.forward,b.up)/z,den=rx*rx+ry*ry;
 if(!(den>eps))return null;
 const dx=pixel.x-viewport.w/2,dy=viewport.h/2-pixel.y,f=(dx*rx+dy*ry)/den;
 if(!finite(f)||!(f>0))return null;
 return {f,residualPx:Math.hypot(dx-f*rx,dy-f*ry),horizontalFov:2*Math.atan(viewport.w/(2*f))/rad,verticalFov:2*Math.atan(viewport.h/(2*f))/rad};
}
export function opticalRay(basis,k,x,y){return combine(basis.forward,basis.right,basis.up,(x-k.w/2)/k.f,(k.h/2-y)/k.f)}
export function opticalAngles(ray){
 const [e,n,u]=ray,h=Math.hypot(e,n);
 return {bearing:h<=eps?null:norm(Math.atan2(e,n)/rad),elevation:Math.atan2(u,h)/rad};
}
export function projectRay(basis,k,ray){
 const z=dot(ray,basis.forward);if(!(z>0))return null;
 return {x:k.w/2+k.f*dot(ray,basis.right)/z,y:k.h/2-k.f*dot(ray,basis.up)/z};
}
function intervals(cell){
 const a=cell.center.bearing,angles=cell.corners.map(p=>a+relativeBearing(p.bearing,a));
 const lo=Math.min(...angles),hi=Math.max(...angles),width=hi-lo;
 if(width<=0)return [];const start=norm(lo),end=start+width;
 return end<=360?[[start,end]]:[[start,360],[0,end-360]];
}
const sectorCache=new WeakMap();
export function angularData(prep){
 if(!prep)return null;const cached=sectorCache.get(prep);if(cached)return cached;
 const cells=prep.cells.map(c=>({...c,intervals:intervals(c)})),events=[];
 for(const c of cells)for(const [a,b] of c.intervals){events.push([a,c.cell.rate,1],[b,c.cell.rate,-1])}
 events.sort((a,b)=>a[0]-b[0]);const heap=[],counts=new Map(),segments=[];
 function push(v){heap.push(v);for(let i=heap.length-1;i>0;){const j=(i-1)>>1;if(heap[j]>=heap[i])break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j}}
 function pop(){const q=heap.pop();if(heap.length){heap[0]=q;for(let i=0;;){const l=i*2+1,r=l+1;if(l>=heap.length)break;const j=r<heap.length&&heap[r]>heap[l]?r:l;if(heap[i]>=heap[j])break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j}}}
 function maximum(){while(heap.length&&!(counts.get(heap[0])>0))pop();return heap[0]??0}
 let a=0,i=0;while(i<events.length){const b=events[i][0],rate=maximum();if(b>a&&rate>0){const last=segments.at(-1);if(last&&last.end===a&&last.rate===rate)last.end=b;else segments.push({start:a,end:b,rate})}
  while(i<events.length&&events[i][0]===b){const [,r,d]=events[i++],count=counts.get(r)??0;counts.set(r,count+d);if(d>0&&count===0)push(r)}a=b;
 }
 const result={cells,segments};sectorCache.set(prep,result);return result;
}
export function bearingRain(data,bearing){
 if(!data||!finite(bearing))return null;const b=norm(bearing),matches=data.cells.filter(c=>c.intervals.some(([l,r])=>b>=l&&b<=r));
 if(!matches.length)return null;
 const nearest=matches.reduce((p,c)=>c.center.km<p.center.km?c:p);const maximum=matches.reduce((p,c)=>c.cell.rate>p.cell.rate?c:p);
 return {nearest,maximum,count:matches.length};
}
// Clip the image plane against linear world-ray halfspaces; no elevation or range is synthesized.
export function clipPolygon(poly,fn){
 if(!poly.length)return [];const out=[];
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],fa=fn(a),fb=fn(b),ia=fa>=0,ib=fb>=0;if(ia)out.push(a);
  if(ia!==ib){const t=fa/(fa-fb);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])])}}
 return out;
}
const corners=k=>[[0,0],[k.w,0],[k.w,k.h],[0,k.h]];
const rayAt=(basis,k,p)=>opticalRay(basis,k,p[0],p[1]);
export function skyPolygon(basis,k){return clipPolygon(corners(k),p=>rayAt(basis,k,p)[2])}
const side=(v,a)=>v[0]*Math.cos(a*rad)-v[1]*Math.sin(a*rad);
export function bearingWedge(sky,basis,k,start,end){
 if(!(end>start)||end-start>180)return [];
 return clipPolygon(clipPolygon(sky,p=>side(rayAt(basis,k,p),start)),p=>-side(rayAt(basis,k,p),end))
}
export function bearingLine(sky,basis,k,bearing){
 const a=bearing*rad,s=Math.sin(a),c=Math.cos(a),poly=clipPolygon(sky,p=>{const v=rayAt(basis,k,p);return s*v[0]+c*v[1]});
 const pts=[];for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],v=side(rayAt(basis,k,p),bearing),w=side(rayAt(basis,k,q),bearing);
  if(Math.abs(v)<=eps)pts.push(p);if(v*w<0){const t=v/(v-w);pts.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])}}
 let best=null,d=0;for(const p of pts)for(const q of pts){const l=Math.hypot(p[0]-q[0],p[1]-q[1]);if(l>d){best=[p,q];d=l}}return best;
}
function drawPoly(ctx,poly){if(poly.length<3)return false;ctx.beginPath();ctx.moveTo(...poly[0]);for(let i=1;i<poly.length;i++)ctx.lineTo(...poly[i]);ctx.closePath();return true}
function lineDistance(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy;if(!d)return Infinity;const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/d));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}
function canvasContext(canvas){const w=canvas.clientWidth,h=canvas.clientHeight,d=window.devicePixelRatio||1;if(!w||!h)return null;if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}const ctx=canvas.getContext('2d');ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);return {ctx,w,h}}
function text(ctx,t,x,y,color='#e8f2f9'){ctx.font='12px system-ui';ctx.lineWidth=4;ctx.strokeStyle='#07121c';ctx.strokeText(t,x,y);ctx.fillStyle=color;ctx.fillText(t,x,y)}
export function drawCalibration(canvas,step,language){
 const out=canvasContext(canvas);if(!out)return;const {ctx,w,h}=out;ctx.strokeStyle='#ffda6b';ctx.lineWidth=2;ctx.beginPath();ctx.arc(w/2,h/2,14,0,2*Math.PI);ctx.moveTo(w/2-25,h/2);ctx.lineTo(w/2+25,h/2);ctx.moveTo(w/2,h/2-25);ctx.lineTo(w/2,h/2+25);ctx.stroke();
}
export function renderOptical(canvas,{frame,observer,pose,screenAngle=0,f,flashes=[],language='es',selection=null}){
 const out=canvasContext(canvas);if(!out)return null;const {ctx,w,h}=out,basis=cameraBasis(pose,screenAngle),k={w,h,f};if(!basis||!(f>0))return null;
 const prep=preparePanorama(frame,observer),data=angularData(prep),sky=skyPolygon(basis,k);if(!data)return {basis,k,data:null,flashLines:[],drawn:0,observer,frame};
 // Solid angle is horizontal bearing only: every possible sky elevation along a sector is shown.
 // All overlapping original cells are represented by their maximum continuous rain rate for that bearing.
 let drawn=0;ctx.globalAlpha=.34;for(const s of data.segments){
  ctx.fillStyle=rainColor(s.rate,prep.maximum);for(let a=s.start;a<s.end;){const b=Math.min(s.end,a+90),poly=bearingWedge(sky,basis,k,a,b);if(drawPoly(ctx,poly)){ctx.fill();drawn++}a=b}
 }ctx.globalAlpha=1;
 const flashLines=[];ctx.strokeStyle='#fff2a0';ctx.lineWidth=1.25;ctx.setLineDash([4,7]);for(const point of flashes){const bearing=bearingDeg(observer,point),line=bearingLine(sky,basis,k,bearing);if(!line)continue;ctx.beginPath();ctx.moveTo(...line[0]);ctx.lineTo(...line[1]);ctx.stroke();flashLines.push({point,bearing,km:distanceKm(observer,point),line})}ctx.setLineDash([]);
 if(selection&&finite(selection.bearing)){const l=bearingLine(sky,basis,k,selection.bearing);if(l){ctx.strokeStyle='#ffffff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(...l[0]);ctx.lineTo(...l[1]);ctx.stroke()}}
 return {basis,k,data,flashLines,drawn,observer,frame};
}
export function pickOptical(scene,x,y){
 if(!scene?.data)return null;const a=opticalAngles(opticalRay(scene.basis,scene.k,x,y));if(a.bearing===null||a.elevation<0)return null;
 const flash=scene.flashLines.reduce((best,f)=>{const d=lineDistance([x,y],...f.line);return d<=6&&(!best||d<best.d)?{...f,d}:best},null);
 if(flash)return {kind:'flash',bearing:flash.bearing,km:flash.km,point:flash.point};
 return {kind:'bearing',bearing:a.bearing,rain:bearingRain(scene.data,a.bearing)};
}
