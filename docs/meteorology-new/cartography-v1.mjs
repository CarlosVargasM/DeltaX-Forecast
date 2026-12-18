// Public-domain Natural Earth cartographic reference. Meteorological cells retain native coordinates.
function eachGeometry(geom,polygon,line){
 if(!geom)return;switch(geom.type){
 case 'Polygon':polygon(geom.coordinates);break;
 case 'MultiPolygon':for(const p of geom.coordinates)polygon(p);break;
 case 'LineString':line(geom.coordinates);break;
 case 'MultiLineString':for(const l of geom.coordinates)line(l);break;
 case 'GeometryCollection':for(const g of geom.geometries)eachGeometry(g,polygon,line);break;
 }
}
function path(ctx,coords,x,y,close){if(!coords.length)return;ctx.moveTo(x(coords[0][0]),y(coords[0][1]));for(let i=1;i<coords.length;i++)ctx.lineTo(x(coords[i][0]),y(coords[i][1]));if(close)ctx.closePath()}
export function drawLand(ctx,data,x,y){
 if(!data)return;
 for(const f of data.land??[]){ctx.beginPath();eachGeometry(f.geometry,rings=>{for(const r of rings)path(ctx,r,x,y,true)},()=>{});ctx.fillStyle=f.iso==='PAN'?'#324941':'#263d37';ctx.fill('evenodd')}
}
export function drawBorders(ctx,data,x,y,dpr){
 if(!data)return;ctx.strokeStyle='#a9c4bb';ctx.lineWidth=.9*dpr;ctx.beginPath();for(const g of data.lines??[])eachGeometry(g,()=>{},l=>path(ctx,l,x,y,false));ctx.stroke();
}
function overlaps(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
export function drawPlaces(ctx,data,x,y,w,h,dpr,{language='es',avoid=[],bounds=null}={}){
 if(!data)return;const reserved=[...avoid];ctx.font=Math.round(11*dpr)+'px system-ui';ctx.textBaseline='middle';ctx.textAlign='left';
 const places=[...(data.places??[])].sort((a,b)=>(a.rank??99)-(b.rank??99));
 for(const c of places){if(bounds&&(c.lon<bounds.west||c.lon>bounds.east||c.lat<bounds.south||c.lat>bounds.north))continue;const px=x(c.lon),py=y(c.lat);if(px<3*dpr||px>w-3*dpr||py<3*dpr||py>h-3*dpr)continue;const name=language==='es'&&c.name==='Panama City'?'Ciudad de Panamá':c.name;const tw=ctx.measureText(name).width,th=14*dpr;
 ctx.fillStyle='#e1e9e6';ctx.beginPath();ctx.arc(px,py,2.2*dpr,0,2*Math.PI);ctx.fill();
 const offsets=[[5*dpr,-th/2],[-tw-5*dpr,-th/2],[-tw/2,-th-4*dpr],[-tw/2,4*dpr]];
 const p=offsets.map(([dx,dy])=>({x:px+dx,y:py+dy,w:tw+3*dpr,h:th})).find(b=>b.x>=2*dpr&&b.x+b.w<=w-2*dpr&&b.y>=2*dpr&&b.y+b.h<=h-2*dpr&&!reserved.some(a=>overlaps(a,b)));if(!p)continue;
 reserved.push(p);ctx.strokeStyle='#0c1722';ctx.lineWidth=3*dpr;ctx.strokeText(name,p.x,p.y+th/2);ctx.fillStyle='#edf5f1';ctx.fillText(name,p.x,p.y+th/2);
 }
}
