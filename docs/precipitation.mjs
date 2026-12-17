// Numerical precipitation fields. The original rainfall rate is never bucketed.
import {distanceKm,bearingDeg} from './meteorology.mjs';
export const PRECIPITATION_URL='https://raw.githubusercontent.com/CarlosVargasM/DeltaX-EarthEngine/shared-satellite-archive/data/meteorology/precipitation.json';
const finite=x=>typeof x==='number'&&Number.isFinite(x);
export function validFrame(f){
 return f&&['PA','SV','PE','DO'].includes(f.country)&&typeof f.source==='string'&&f.source.length>0&&Number.isFinite(Date.parse(f.time))&&['observed_estimate','forecast'].includes(f.kind)&&f.unit==='mm/h'&&Array.isArray(f.cells)&&f.cells.length>0&&f.cells.every(c=>[c.west,c.east,c.south,c.north].every(finite)&&c.west>=-180&&c.east<=180&&c.south>=-90&&c.north<=90&&c.west<c.east&&c.south<c.north&&(c.rate===null||finite(c.rate)&&c.rate>=0));
}
export function framesFor(data,country,kind='observed_estimate'){return (Array.isArray(data?.frames)?data.frames:[]).filter(validFrame).filter(f=>f.country===country&&f.kind===kind).sort((a,b)=>Date.parse(a.time)-Date.parse(b.time))}
export function stats(f){const rates=f.cells.map(c=>c.rate).filter(finite);return {valid:rates.length,missing:f.cells.length-rates.length,max:rates.length?rates.reduce((a,b)=>Math.max(a,b),0):null}}
export function nearestRain(observer,f){
 if(!observer||!validFrame(f))return null;
 let best=null;
 for(const c of f.cells){if(!(c.rate>0))continue;const p={lat:Math.max(c.south,Math.min(observer.lat,c.north)),lon:Math.max(c.west,Math.min(observer.lon,c.east))};const km=distanceKm(observer,p);if(!best||km<best.km)best={km,rate:c.rate,bearing:km===0?null:bearingDeg(observer,p),cell:c};}
 return best;
}
// Continuous logarithmic color ramp scaled to the current series, not severity categories.
export function rainColor(rate,scale){if(!finite(rate)||rate<0)return null;if(rate===0)return 'rgba(0,0,0,0)';const t=scale>0?Math.max(0,Math.min(1,Math.log1p(rate)/Math.log1p(scale))):0;return 'hsl('+ (215*(1-t)) +' 94% '+ (62-8*t) +'%)'}
export function seriesBounds(frames){let west=Infinity,east=-Infinity,south=Infinity,north=-Infinity;for(const f of frames)for(const c of f.cells){west=Math.min(west,c.west);east=Math.max(east,c.east);south=Math.min(south,c.south);north=Math.max(north,c.north)}return Number.isFinite(west)?{west,east,south,north}:null}
export function drawRain(canvas,f,bounds,scale,observer){
 const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d');ctx.fillStyle='#0b1118';ctx.fillRect(0,0,w,h);if(!f||!bounds)return;
 const aspect=(bounds.east-bounds.west)*Math.cos((bounds.north+bounds.south)*Math.PI/360)/(bounds.north-bounds.south);const dw=Math.min(w,h*aspect),dh=dw/aspect,ox=(w-dw)/2,oy=(h-dh)/2;
 const x=v=>ox+(v-bounds.west)/(bounds.east-bounds.west)*dw,y=v=>oy+(bounds.north-v)/(bounds.north-bounds.south)*dh;
 for(const c of f.cells){const color=rainColor(c.rate,scale);ctx.fillStyle=color??'#3b444f';ctx.fillRect(x(c.west),y(c.north),x(c.east)-x(c.west),y(c.south)-y(c.north))}
 ctx.strokeStyle='#8995a0';ctx.strokeRect(ox,oy,dw,dh);
 if(observer&&observer.lon>=bounds.west&&observer.lon<=bounds.east&&observer.lat>=bounds.south&&observer.lat<=bounds.north){ctx.beginPath();ctx.arc(x(observer.lon),y(observer.lat),5,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#000';ctx.stroke()}
}
