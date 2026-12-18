// W3C intrinsic Z-X'-Y'' DeviceOrientation; rear camera axis is negative device Z.
import {relativeBearing} from '../meteorology.mjs';
const rad=Math.PI/180, finite=Number.isFinite,normalize=x=>(x%360+360)%360;
export function cameraAxis(e){
 if(!e)return null;
 if(![e.alpha,e.beta,e.gamma].every(finite))return finite(e.webkitCompassHeading)&&e.webkitCompassHeading>=0&&(!finite(e.webkitCompassAccuracy)||e.webkitCompassAccuracy>=0)?{heading:normalize(e.webkitCompassHeading),elevation:null,source:'platform_compass',accuracy:finite(e.webkitCompassAccuracy)?e.webkitCompassAccuracy:null}:null;
 const a=e.alpha*rad,b=e.beta*rad,g=e.gamma*rad,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cg=Math.cos(g),sg=Math.sin(g);
 const east=-(ca*sg+sa*sb*cg),north=-(sa*sg-ca*sb*cg),up=-cb*cg,h=Math.hypot(east,north);
 // Numeric singularity at zenith/nadir: no horizontal azimuth exists at these points.
 const elevation=Math.atan2(up,h)/rad;
 if(e.absolute===true)return {heading:h<=Number.EPSILON*4?null:normalize(Math.atan2(east,north)/rad),elevation,source:'absolute_camera_axis',accuracy:null};
 if(finite(e.webkitCompassHeading)&&e.webkitCompassHeading>=0&&(!finite(e.webkitCompassAccuracy)||e.webkitCompassAccuracy>=0))return {heading:normalize(e.webkitCompassHeading),elevation,source:'platform_compass',accuracy:finite(e.webkitCompassAccuracy)?e.webkitCompassAccuracy:null};
 return {heading:null,elevation,source:'relative_only',accuracy:null};
}
export function guidance(heading,targetBearing){
 if(!finite(heading)||!finite(targetBearing))return null;
 const delta=relativeBearing(targetBearing,heading);
 return {delta,direction:delta<0?'left':delta>0?'right':'aligned',degrees:Math.abs(delta)};
}

// A user-centered fixed map landmark makes the relative frame geographic.
// Only yaw is corrected: pitch/roll are measured, never inferred from compass heading.
export function landmarkYaw(relativePose,targetBearing){
 if(relativePose?.absolute===true||!finite(targetBearing))return null;
 const a=cameraAxis({...relativePose,absolute:true});
 return a?.heading===null||!finite(a?.heading)?null:relativeBearing(a.heading,targetBearing);
}
export function landmarkPose(relativePose,yaw){
 if(!relativePose||relativePose.absolute===true||!finite(yaw)||![relativePose.alpha,relativePose.beta,relativePose.gamma].every(finite))return null;
 return {alpha:normalize(relativePose.alpha+yaw),beta:relativePose.beta,gamma:relativePose.gamma,absolute:true};
}
