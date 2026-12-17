// Local terrain mesh from central native DEM cells; rainfall is sampled at its own native resolution.
import {validFrame} from './precipitation.mjs';
const num=Number.isFinite, key=(g,c,r)=>g+':'+c+':'+r;
const M=6371008.8*Math.PI/180;
export function terrainPoints(dem,site){
 const out=[];
 for(const rec of dem?.records??[]){const [id,,grid,col,row,z,valid]=rec;if(id!==site||!valid||!num(z))continue;
 const meta=dem.grids?.[grid];if(meta?.crs!=='EPSG:4326'||meta.transform?.length!==6)continue;
 const [a,b,c,d,e,f]=meta.transform;if(![a,b,c,d,e,f].every(num))continue;
 // GeoTIFF affine transform references pixel edges; sample centre at col+0.5,row+0.5.
 const lon=a*(col+.5)+b*(row+.5)+c,lat=d*(col+.5)+e*(row+.5)+f;
 out.push({grid,col,row,z,lon,lat,id:key(grid,col,row)});
 }return out;
}
export function rainAt(frame,lat,lon){
 if(!frame||!validFrame(frame))return null;
 if(frame.grid){const g=frame.grid,c=Math.floor((lon-(g.west-g.dlon/2))/g.dlon),r=Math.floor(((g.north+g.dlat/2)-lat)/g.dlat);if(c<0||r<0||c>=g.cols||r>=g.rows)return null;const v=g.packed[r*g.cols+c];return v===null?null:v*g.scale+g.offset}
 const a=frame.cells.find(c=>lon>=c.west&&lon<c.east&&lat>=c.south&&lat<c.north);return a?.rate??null;
}
export function meshTerrain(dem,site,frame){
 const p=terrainPoints(dem,site);if(!p.length)return null;
 const by=new Map(p.map(q=>[q.id,q]));
 const minLat=Math.min(...p.map(q=>q.lat)),maxLat=Math.max(...p.map(q=>q.lat)),minLon=Math.min(...p.map(q=>q.lon)),maxLon=Math.max(...p.map(q=>q.lon)),minZ=Math.min(...p.map(q=>q.z)),maxZ=Math.max(...p.map(q=>q.z)),lat0=(minLat+maxLat)/2,lon0=(minLon+maxLon)/2,cos=Math.cos(lat0*Math.PI/180);
 let maxRate=null,valid=0,rainy=0;
 for(const q of p){q.x=(q.lon-lon0)*M*cos;q.y=(q.lat-lat0)*M;q.h=q.z-(minZ+maxZ)/2;q.r=rainAt(frame,q.lat,q.lon);if(q.r!==null){maxRate=Math.max(maxRate??0,q.r);valid++;if(q.r>0)rainy++}}
 const scale=Math.max((maxLon-minLon)*M*cos,(maxLat-minLat)*M,maxZ-minZ,1)/2;
 const vertex=q=>{const t=(q.z-minZ)/(maxZ-minZ||1);const base=[.12+.45*t,.37+.32*t,.27+.22*t];const rain=q.r>0? Math.log1p(q.r)/Math.log1p(maxRate):0;const color=rain>0?[.08+.86*rain,.63*(1-rain)+.13,.93*(1-rain)+.12]:base;return [q.x/scale,q.y/scale,q.h/scale,...color]};
 const pointData=p.flatMap(vertex),triangles=[];const used=new Set();
 for(const q of p){const e=by.get(key(q.grid,q.col+1,q.row)),s=by.get(key(q.grid,q.col,q.row+1)),se=by.get(key(q.grid,q.col+1,q.row+1));for(const tri of [[q,e,s],[e,se,s]])if(tri.every(Boolean)){for(const a of tri){triangles.push(...vertex(a));used.add(a.id)}}}
 // Unconnected native samples remain visible as points rather than invent faces across gaps.
 const isolated=p.filter(q=>!used.has(q.id)).flatMap(vertex);
 return {triangles:new Float32Array(triangles),points:new Float32Array(isolated),pointData:new Float32Array(pointData),records:p.length,faces:triangles.length/18,minZ,maxZ,maxRate,valid,rainy,scale,lat0,lon0};
}
export class TerrainRainView{
 constructor(canvas){this.canvas=canvas;this.gl=canvas.getContext('webgl',{antialias:true,alpha:false});if(!this.gl)throw Error('WebGL unavailable');const gl=this.gl;
 const vs=`attribute vec3 aPos;attribute vec3 aColor;uniform float yaw;uniform float pitch;uniform float zoom;uniform float aspect;varying vec3 color;void main(){float x=cos(yaw)*aPos.x+sin(yaw)*aPos.y;float y=-sin(yaw)*aPos.x+cos(yaw)*aPos.y;float py=sin(pitch)*y+cos(pitch)*aPos.z;float pz=cos(pitch)*y-sin(pitch)*aPos.z;gl_Position=vec4(x*zoom/aspect,py*zoom,pz/5.0,1.0);gl_PointSize=3.0;color=aColor;}`;
 const fs=`precision mediump float;varying vec3 color;void main(){gl_FragColor=vec4(color,1.0);}`;
 const compile=(type,s)=>{const sh=gl.createShader(type);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh};
 const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vs));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));this.program=program;this.yaw=-.5;this.pitch=.65;this.zoom=.7;this.tri=gl.createBuffer();this.pts=gl.createBuffer();this.mesh=null;
 let drag=null;canvas.style.touchAction='none';canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(!drag)return;this.yaw+=(e.clientX-drag[0])*.012;this.pitch=Math.max(.1,Math.min(Math.PI/2,this.pitch+(e.clientY-drag[1])*.007));drag=[e.clientX,e.clientY];this.draw()});const end=()=>{drag=null};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom*=Math.exp(-e.deltaY*.001);this.draw()},{passive:false});canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')this.yaw-=.15;else if(e.key==='ArrowRight')this.yaw+=.15;else if(e.key==='ArrowUp')this.pitch=Math.min(Math.PI/2,this.pitch+.1);else if(e.key==='ArrowDown')this.pitch=Math.max(.1,this.pitch-.1);else if(e.key==='+')this.zoom*=1.15;else if(e.key==='-')this.zoom/=1.15;else return;e.preventDefault();this.draw()});
 window.addEventListener('resize',()=>this.draw());
 }
 set(mesh){this.mesh=mesh;const gl=this.gl;if(mesh){gl.bindBuffer(gl.ARRAY_BUFFER,this.tri);gl.bufferData(gl.ARRAY_BUFFER,mesh.triangles,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,this.pts);gl.bufferData(gl.ARRAY_BUFFER,mesh.points,gl.STATIC_DRAW)}this.draw()}
 draw(){const gl=this.gl,canvas=this.canvas;const w=Math.max(1,Math.round(canvas.clientWidth*devicePixelRatio)),h=Math.max(1,Math.round(canvas.clientHeight*devicePixelRatio));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}gl.viewport(0,0,w,h);gl.clearColor(.035,.06,.085,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);if(!this.mesh)return;gl.useProgram(this.program);const uniform=(n,v)=>gl.uniform1f(gl.getUniformLocation(this.program,n),v);uniform('yaw',this.yaw);uniform('pitch',this.pitch);uniform('zoom',this.zoom);uniform('aspect',w/h);const pos=gl.getAttribLocation(this.program,'aPos'),color=gl.getAttribLocation(this.program,'aColor');const draw=(buffer,mode,count)=>{gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(color);gl.vertexAttribPointer(color,3,gl.FLOAT,false,24,12);gl.drawArrays(mode,0,count)};draw(this.tri,gl.TRIANGLES,this.mesh.triangles.length/6);draw(this.pts,gl.POINTS,this.mesh.points.length/6)}
 reset(){this.yaw=-.5;this.pitch=.65;this.zoom=.7;this.draw()}
}
