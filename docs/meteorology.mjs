export const countries = ['PA','SV','PE','DO'];
export function distanceKm(a,b){
 const valid=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180;
 if(!valid(a)||!valid(b)) throw new Error('Coordenadas inválidas');
 const rad=x=>x*Math.PI/180;
 const h=Math.sin(rad(b.lat-a.lat)/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(rad(b.lon-a.lon)/2)**2;
 return 6371.0088*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))));
}
export function validObservation(o){
 return o&&countries.includes(o.country)&&typeof o.site==='string'&&typeof o.source==='string'&&o.source.trim()&&typeof o.time==='string'&&Number.isFinite(Date.parse(o.time))&&['station','radar','lightning','forecast','satellite'].includes(o.kind)&&Number.isFinite(o.lat)&&Math.abs(o.lat)<=90&&Number.isFinite(o.lon)&&Math.abs(o.lon)<=180;
}

// Distance to published observations, never inferred from missing records.
export function nearbyObservations(observer, observations){return observations.filter(validObservation).filter(o=>o.kind==='lightning'||o.kind==='radar').map(o=>({...o,distanceKm:distanceKm(observer,o)})).sort((a,b)=>a.distanceKm-b.distanceKm)}

export function bearingDeg(a,b){distanceKm(a,b);const rad=Math.PI/180;const d=(b.lon-a.lon)*rad;const y=Math.sin(d)*Math.cos(b.lat*rad);const x=Math.cos(a.lat*rad)*Math.sin(b.lat*rad)-Math.sin(a.lat*rad)*Math.cos(b.lat*rad)*Math.cos(d);return (Math.atan2(y,x)/rad+360)%360}
export function relativeBearing(bearing,heading){return ((bearing-heading+540)%360)-180}
