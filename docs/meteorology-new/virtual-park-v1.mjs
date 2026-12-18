// First-person virtual viewpoint from the existing native GLO30 terrain mesh.
// The weather layer is shared with the calibrated camera; terrain is a local published DEM, not a photograph.
import {meshTerrain,terrainPoints} from '../terrain-rain.mjs';
import {distanceKm} from '../meteorology.mjs';
import {cameraBasis} from './optical-bearing-v1.mjs';
const M=6371008.8*Math.PI/180,rad=Math.PI/180,cache=new WeakMap(),renderers=new WeakMap();
export const VIRTUAL_EYE_METRES=1.6;
export const VIRTUAL_FOV=70;
export function virtualPose(heading,elevation){return {alpha:((360-heading)%360+360)%360,beta:90+elevation,gamma:0,absolute:true}}
export function virtualFocal(width){return width/(2*Math.tan(VIRTUAL_FOV*rad/2))}
export function virtualPark(dem,site){
 if(!dem)return null;let entries=cache.get(dem);if(!entries){entries=new Map();cache.set(dem,entries)}if(entries.has(site))return entries.get(site);
 const pts=terrainPoints(dem,site);if(!pts.length){entries.set(site,null);return null}
 const center={lat:pts.reduce((a,p)=>a+p.lat,0)/pts.length,lon:pts.reduce((a,p)=>a+p.lon,0)/pts.length};
 const near=pts.reduce((a,p)=>distanceKm(center,p)<distanceKm(center,a)?p:a);
 const mesh=meshTerrain(dem,site,null);if(!mesh){entries.set(site,null);return null}
 const eye=[(near.lon-mesh.lon0)*M*Math.cos(mesh.lat0*rad)/mesh.scale,(near.lat-mesh.lat0)*M/mesh.scale,(near.z+VIRTUAL_EYE_METRES-(mesh.minZ+mesh.maxZ)/2)/mesh.scale];
 // Rendering clip plane is numerical only, derived from the eye height and the actual mesh extent.
 let far=0;for(let i=0;i<mesh.pointData.length;i+=6)far=Math.max(far,Math.hypot(mesh.pointData[i]-eye[0],mesh.pointData[i+1]-eye[1],mesh.pointData[i+2]-eye[2]));
 const nearClip=Math.max(Number.EPSILON*64,VIRTUAL_EYE_METRES/mesh.scale/1000);
 const result={site,observer:{lat:near.lat,lon:near.lon},groundElevation:near.z,eye,mesh,near:nearClip,far:far+nearClip,eyeHeight:VIRTUAL_EYE_METRES};
 entries.set(site,result);return result;
}
const vertex=`
attribute vec3 aPos;attribute vec3 aColor;
uniform vec3 eye;uniform vec3 right;uniform vec3 up;uniform vec3 forward;
uniform vec2 projection;uniform float nearPlane;uniform float farPlane;
varying vec3 color;
void main(){
 vec3 rel=aPos-eye;float x=dot(rel,right);float y=dot(rel,up);float z=dot(rel,forward);
 float a=(farPlane+nearPlane)/(farPlane-nearPlane);float b=-2.0*farPlane*nearPlane/(farPlane-nearPlane);
 gl_Position=vec4(x*projection.x,y*projection.y,a*z+b,z);gl_PointSize=2.0;color=aColor;
}`;
const fragment=`precision mediump float;varying vec3 color;void main(){gl_FragColor=vec4(color*.87,1.0);}`;
function renderer(canvas){
 if(renderers.has(canvas))return renderers.get(canvas);
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:false});if(!gl){renderers.set(canvas,null);return null}
 const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const r={gl,program,tri:gl.createBuffer(),points:gl.createBuffer(),current:null};renderers.set(canvas,r);return r;
}
// Canvas2D path uses the same original triangles and camera transform. Clip against
// the near plane before the perspective divide; sort visible polygons back-to-front.
export function softwarePolygons(park,basis,w,h,focal){
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 function vertex(a,i){const d=[a[i]-park.eye[0],a[i+1]-park.eye[1],a[i+2]-park.eye[2]];return {x:dot(d,basis.right),y:dot(d,basis.up),z:dot(d,basis.forward),rgb:[a[i+3],a[i+4],a[i+5]]}}
 function clip(poly){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],av=a.z>=park.near,bv=b.z>=park.near;if(av)out.push(a);if(av!==bv){const t=(park.near-a.z)/(b.z-a.z);out.push({x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y),z:park.near,rgb:a.rgb.map((v,j)=>v+t*(b.rgb[j]-v))})}}return out}
 const project=p=>[w/2+focal*p.x/p.z,h/2-focal*p.y/p.z];
 const polys=[],tri=park.mesh.triangles,pts=park.mesh.points;
 for(let i=0;i<tri.length;i+=18){const raw=[vertex(tri,i),vertex(tri,i+6),vertex(tri,i+12)],poly=clip(raw);if(poly.length<3)continue;const xy=poly.map(project);
  if(xy.every(p=>p[0]<0)||xy.every(p=>p[0]>w)||xy.every(p=>p[1]<0)||xy.every(p=>p[1]>h))continue;
  polys.push({xy,z:poly.reduce((a,p)=>a+p.z,0)/poly.length,rgb:raw[0].rgb.map((v,j)=>(v+raw[1].rgb[j]+raw[2].rgb[j])/3)});
 }
 for(let i=0;i<pts.length;i+=6){const p=vertex(pts,i);if(p.z<park.near)continue;const xy=project(p);if(xy[0]>=0&&xy[0]<=w&&xy[1]>=0&&xy[1]<=h)polys.push({xy:[xy],z:p.z,rgb:p.rgb})}
 return polys.sort((a,b)=>b.z-a.z);
}
function renderSoftware(canvas,park,pose,focal,w,h,ratio){
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 const ww=Math.round(w*ratio),hh=Math.round(h*ratio);if(canvas.width!==ww||canvas.height!==hh){canvas.width=ww;canvas.height=hh}
 ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
 if(!park)return null;const basis=cameraBasis(pose,0);if(!basis)return null;
 const polys=softwarePolygons(park,basis,w,h,focal);
 for(const p of polys){ctx.fillStyle='rgb('+p.rgb.map(v=>Math.round(v*.87*255)).join(',')+')';
  if(p.xy.length===1){ctx.fillRect(p.xy[0][0]-1,p.xy[0][1]-1,2,2);continue}
  ctx.beginPath();ctx.moveTo(...p.xy[0]);for(const q of p.xy.slice(1))ctx.lineTo(...q);ctx.closePath();ctx.fill();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.5;ctx.stroke();
 }
 return {records:park.mesh.records,faces:park.mesh.faces,eyeHeight:park.eyeHeight,groundElevation:park.groundElevation,observer:park.observer,backend:'canvas2d',visiblePolygons:polys.length};
}
export function renderVirtualPark(canvas,park,pose,focal,fallback=canvas){
 const w=canvas.clientWidth,h=canvas.clientHeight,ratio=window.devicePixelRatio||1;if(!(w>0&&h>0&&focal>0))return null;
 let r;try{r=renderer(canvas)}catch{renderers.set(canvas,null);r=null}if(!r){fallback.hidden=false;return renderSoftware(fallback,park,pose,focal,w,h,ratio)}const {gl,program}=r,ww=Math.round(w*ratio),hh=Math.round(h*ratio);
 if(canvas.width!==ww||canvas.height!==hh){canvas.width=ww;canvas.height=hh}
 gl.viewport(0,0,ww,hh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 if(!park)return null;const basis=cameraBasis(pose,0);if(!basis)return null;
 if(r.current!==park){gl.bindBuffer(gl.ARRAY_BUFFER,r.tri);gl.bufferData(gl.ARRAY_BUFFER,park.mesh.triangles,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,r.points);gl.bufferData(gl.ARRAY_BUFFER,park.mesh.points,gl.STATIC_DRAW);r.current=park}
 gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.useProgram(program);
 const vec=(name,v)=>gl.uniform3fv(gl.getUniformLocation(program,name),v),scalar=(name,v)=>gl.uniform1f(gl.getUniformLocation(program,name),v);
 vec('eye',park.eye);vec('right',basis.right);vec('up',basis.up);vec('forward',basis.forward);
 gl.uniform2f(gl.getUniformLocation(program,'projection'),2*focal/w,2*focal/h);scalar('nearPlane',park.near);scalar('farPlane',park.far);
 const pos=gl.getAttribLocation(program,'aPos'),col=gl.getAttribLocation(program,'aColor');
 function draw(buffer,mode,count){if(!count)return;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(col);gl.vertexAttribPointer(col,3,gl.FLOAT,false,24,12);gl.drawArrays(mode,0,count)}
 draw(r.tri,gl.TRIANGLES,park.mesh.triangles.length/6);draw(r.points,gl.POINTS,park.mesh.points.length/6);
 return {records:park.mesh.records,faces:park.mesh.faces,eyeHeight:park.eyeHeight,groundElevation:park.groundElevation,observer:park.observer,backend:'webgl'};
}
