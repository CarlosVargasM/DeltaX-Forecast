// Directional precipitation footprint: original native cells in azimuth / ground-distance coordinates.
// No cloud altitude, radar volume, optical FOV or unobserved lightning is inferred.
import {cellsOf,seriesBounds,rainColor,stats} from '../precipitation.mjs';
import {bearingDeg,distanceKm,relativeBearing} from '../meteorology.mjs';
import {cellAt,inside} from './observations-v1.mjs';
const rad=Math.PI/180,earth=6371.0088,finite=Number.isFinite,cache=new WeakMap();
const norm=a=>(a%360+360)%360;
function polar(observer,lat,lon){const p={lat,lon};return {bearing:bearingDeg(observer,p),km:distanceKm(observer,p)}}
export function destination(observer,bearing,km){
 const a=observer.lat*rad,b=observer.lon*rad,t=bearing*rad,d=km/earth;
 const y=Math.asin(Math.sin(a)*Math.cos(d)+Math.cos(a)*Math.sin(d)*Math.cos(t));
 const x=b+Math.atan2(Math.sin(t)*Math.sin(d)*Math.cos(a),Math.cos(d)-Math.sin(a)*Math.sin(y));
 return {lat:y/rad,lon:norm(x/rad+180)-180};
}
export function preparePanorama(frame,observer){
 if(!frame||!observer||!inside(frame,observer))return null;
 const previous=cache.get(frame);if(previous?.lat===observer.lat&&previous.lon===observer.lon)return previous;
 const b=seriesBounds([frame]),range=Math.max(...[b.south,b.north].flatMap(lat=>[b.west,b.east].map(lon=>distanceKm(observer,{lat,lon}))));
 const cells=[];let local=0;
 for(const c of cellsOf(frame)){
  if(!(c.rate>0))continue;
  if(observer.lat>=c.south&&observer.lat<=c.north&&observer.lon>=c.west&&observer.lon<=c.east){local++;continue}
  const center=polar(observer,(c.north+c.south)/2,(c.west+c.east)/2);
  const corners=[[c.north,c.west],[c.north,c.east],[c.south,c.east],[c.south,c.west]].map(([lat,lon])=>polar(observer,lat,lon));
  cells.push({cell:c,center,corners});
 }
 const p={lat:observer.lat,lon:observer.lon,range,cells,local,maximum:stats(frame).max??0};cache.set(frame,p);return p;
}
export function projection(heading,range,rect){
 if(!finite(heading)||!(range>0)||!(rect.w>0)||!(rect.h>0))return null;
 const scale=Math.log1p(range);
 const x=angle=>rect.x+(angle+90)/180*rect.w,y=km=>rect.y+rect.h*(1-Math.log1p(km)/scale);
 return {heading,range,rect,x,y,point:({bearing,km})=>[x(relativeBearing(bearing,heading)),y(km)],
  inverse:(px,py)=>{if(px<rect.x||px>rect.x+rect.w||py<rect.y||py>rect.y+rect.h)return null;return {bearing:norm(heading+(px-rect.x)/rect.w*180-90),km:Math.expm1((1-(py-rect.y)/rect.h)*scale)}}};
}
export function projectCell(c,p){
 // Unwrap each corner around its own center to retain cells spanning north or the angular seam.
 const center=relativeBearing(c.center.bearing,p.heading),angles=c.corners.map(v=>center+relativeBearing(v.bearing,c.center.bearing));
 const min=Math.min(...angles),max=Math.max(...angles);if(max< -90||min>90)return null;
 return c.corners.map((v,i)=>[p.x(angles[i]),p.y(v.km)]);
}
export function pickPanorama(scene,x,y){
 if(!scene?.p)return null;
 // Only actual GLM detections may be picked as lightning.
 const flash=scene.flashes.reduce((best,f)=>{const d=Math.hypot(f.x-x,f.y-y);return d<=7&&(!best||d<best.d)?{...f,d}:best},null);
 if(flash)return {kind:'flash',bearing:flash.bearing,km:flash.km,point:flash.point};
 const v=scene.p.inverse(x,y);if(!v)return null;
 const point=destination(scene.observer,v.bearing,v.km),cell=cellAt(scene.frame,point.lat,point.lon);
 if(!cell)return null;
 return {kind:'cell',...v,point,cell};
}
function ticks(range){
 const out=[];for(let e=0;10**e<=range;e++){for(const n of [1,2,5]){const v=n*10**e;if(v<=range)out.push(v)}}
 return out;
}
function label(ctx,txt,x,y,align='center',color='#dbe9f2'){
 ctx.textAlign=align;ctx.lineWidth=3;ctx.strokeStyle='#09141ee8';ctx.strokeText(txt,x,y);ctx.fillStyle=color;ctx.fillText(txt,x,y)
}
export function renderPanorama(canvas,{frame,observer,heading,flashes=[],rect,overlay=false,language='es',selection=null}){
 const ratio=window.devicePixelRatio||1,W=canvas.clientWidth,H=canvas.clientHeight;
 if(W<=0||H<=0)return null;
 const w=Math.round(W*ratio),h=Math.round(H*ratio);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const ctx=canvas.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,W,H);
 const es=language==='es',prep=preparePanorama(frame,observer);
 if(!overlay){const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#0c1825');bg.addColorStop(1,'#182b37');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)}
 const p=prep&&projection(heading,prep.range,rect);
 if(!p){ctx.font='13px system-ui';label(ctx,!observer?(es?'Selecciona GPS o parque':'Select GPS or park'):!finite(heading)?(es?'Rumbo absoluto no disponible':'Absolute heading unavailable'):!frame?(es?'Cargando datos meteorológicos':'Loading weather data'):(es?'Fuera de cobertura':'Outside coverage'),W/2,H*.45);return null}
 const {x,y,w:pw,h:ph}=rect;
 ctx.font='11px system-ui';label(ctx,es?'HUELLA DE LLUVIA · DISTANCIA EN SUPERFICIE':'RAIN FOOTPRINT · SURFACE DISTANCE',x,y-23,'left');
 ctx.save();ctx.beginPath();ctx.rect(x,y,pw,ph);ctx.clip();
 ctx.fillStyle=overlay?'#07132165':'#0b1722';ctx.fillRect(x,y,pw,ph);
 // Fill by original intensity; corners are the published cells, not interpolated cloud shapes.
 const paths=new Map();let drawn=0;
 for(const c of prep.cells){const pts=projectCell(c,p);if(!pts)continue;
   let path=paths.get(c.cell.rate);if(!path){path=new Path2D();paths.set(c.cell.rate,path)}
   path.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)path.lineTo(...pts[i]);path.closePath();drawn++;
 }
 ctx.globalAlpha=overlay ? .68 : .94;for(const [rate,path] of paths){ctx.fillStyle=rainColor(rate,prep.maximum);ctx.fill(path)}ctx.globalAlpha=1;
 // Ground distance guides and compass lines remain visible on top of the original footprint.
 ctx.lineWidth=.8;ctx.strokeStyle='#a8c5d34d';
 const shown=[];for(const km of ticks(prep.range)){const yy=p.y(km);if(shown.some(v=>Math.abs(v-yy)<17)||yy<y+4||yy>y+ph-10)continue;shown.push(yy);ctx.beginPath();ctx.moveTo(x,yy);ctx.lineTo(x+pw,yy);ctx.stroke();label(ctx,km+' km',x+5,yy-3,'left','#d1e0eb')}
 for(const angle of [-90,-45,0,45,90]){const xx=p.x(angle);ctx.strokeStyle=angle===0?'#d6e5efb0':'#a8c5d34d';ctx.setLineDash(angle===0?[4,5]:[]);ctx.beginPath();ctx.moveTo(xx,y);ctx.lineTo(xx,y+ph);ctx.stroke()}ctx.setLineDash([]);
 const shownFlashes=[];for(const f of flashes){const v=polar(observer,f.lat,f.lon),a=relativeBearing(v.bearing,heading);if(Math.abs(a)>90||v.km>prep.range)continue;const [px,py]=p.point(v);shownFlashes.push({x:px,y:py,...v,point:f});ctx.strokeStyle='#fff1a4';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(px-3,py);ctx.lineTo(px+3,py);ctx.moveTo(px,py-3);ctx.lineTo(px,py+3);ctx.stroke()}
 if(selection?.point){const v=polar(observer,selection.point.lat,selection.point.lon);if(Math.abs(relativeBearing(v.bearing,heading))<=90&&v.km<=prep.range){const [px,py]=p.point(v);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(px,py,7,0,2*Math.PI);ctx.stroke()}}
 ctx.restore();ctx.strokeStyle='#7594a5';ctx.lineWidth=1;ctx.strokeRect(x,y,pw,ph);
 for(const angle of [-90,-45,0,45,90]){const xx=p.x(angle),b=Math.round(norm(heading+angle))%360;label(ctx,(angle===0?'▲ ':'')+b+'°',xx,y-7,angle===-90?'left':angle===90?'right':'center')}
 label(ctx,'0 km',x+2,y+ph-4,'left');label(ctx,es?'Rumbo horizontal 180° · no altura':'180° horizontal bearing · not altitude',x+pw/2,y+ph+15);
 return {frame,observer,p,flashes:shownFlashes,cells:drawn,local:prep.local};
}
