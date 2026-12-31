import * as T from 'three';
import {canopy} from './exterior.js';

// Local coordinates of the curved windscreen, in metres, measured up from
// the scuttle. Both the blade links and their cleared arcs use this mapping.
const H=1.061, OFFSET=.011;
const blades=[
  {x:-.615, start:.107, length:.650, sweep:1.495},
  {x:.028, start:.154, length:.475, sweep:1.406}
];
const hashGLSL=`
vec3 random3(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.11369,.13787));
 v+=dot(v,v.yxz+19.19);
 return fract((v.xxy+v.yzz)*v.zyx);
}`;

function links(root) {
 const mat=new T.MeshStandardMaterial({color:0x14181d,roughness:.47,metalness:.22});
 const cylinder=new T.CylinderGeometry(1,1,1,8);
 const mesh=new T.InstancedMesh(cylinder,mat,2*(18+6+2));
 mesh.name='Przednie wycieraczki';
 mesh.frustumCulled=false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 root.add(mesh);
 const pose=new T.Object3D(),axis=new T.Vector3(0,1,0),dir=new T.Vector3();
 let n=0;
 function rod(a,b,width){
  dir.subVectors(b,a);
  pose.position.lerpVectors(a,b,.5);
  pose.scale.set(width,dir.length()+.003,width);
  pose.quaternion.setFromUnitVectors(axis,dir.normalize());
  pose.updateMatrix();
  mesh.setMatrixAt(n++,pose.matrix);
 }
 function point(x,h,d){
  const u=.891-.823*h/H;
  const half=canopy(u,1)[2];
  return new T.Vector3(...canopy(u,x/half,d));
 }
 return {
  mesh,
  sweep(amount){
   n=0;
   for(const blade of blades) {
    const a=blade.sweep*amount,c=Math.cos(a),s=Math.sin(a);
    const at=(t,lift)=> {
     const r=blade.start+t*blade.length;
     return point(blade.x+r*c-OFFSET*s,.007+r*s+OFFSET*c,lift);
    };
    let prev=at(0,.008);
    for(let i=1;i<=18;i++){
     const next=at(i/18,.008);
     rod(prev,next,.0064+.0019*Math.sin(Math.PI*i/18));
     prev=next;
    }
    // Offset crank and aero blade adapter. The arm follows the curvature
    // of the glass and stays a little above the rubber lip.
    const tip=blade.start+blade.length*.5;
    const arm=t=>point(blade.x+tip*t*c-OFFSET*s*t,
     -.008+tip*t*s+(.015+OFFSET)*c*t,.012+.012*Math.sin(t*Math.PI*.58));
    prev=arm(0);
    rod(prev,point(blade.x,-.008,.026),.013);
    for(let i=1;i<=6;i++){
     const next=arm(i/6);
     rod(prev,next,.008-(i/6)*.002);
     prev=next;
    }
    rod(at(.442,.017),at(.558,.017),.0115);
   }
   mesh.instanceMatrix.needsUpdate=true;
  }
 };
}

function rainStreaks(root,uniforms){
 const count=3900,vertices=new Float32Array(count*6),attributes=new Float32Array(count*4);
 let seed=161803;
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<count;i++){
  const a=rng(),h=rng(),x=(rng()-.5)*13.6,z=(rng()-.5)*11;
  vertices.set([x,h,z,x,h,z],6*i);
  attributes.set([a,0,a,1],4*i);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(vertices,3));
 g.setAttribute('streak',new T.BufferAttribute(attributes,2));
 const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,toneMapped:false,
  vertexShader:`
  uniform float tm, rain, night, interior;
  uniform vec4 lid;
  attribute vec2 streak;
  varying float opacity;
  void main(){
   float seed=streak.x, fade=streak.y;
   float phase=fract(position.y-tm*(.88+.45*seed));
   vec3 v=vec3(position.x+.67*phase,phase*5.55,position.z-.4*phase);
   v+=vec3(.113,1.,-.07)*fade*(.048+.064*seed)*(.7+.37*rain);
   // Stop drops at the roof, bonnet or tail instead of raining inside.
   vec2 l=abs(v.xz);
   float limit=l.x<2.42 && l.y<.943?max(.94,1.54-max(0.,l.x-.45)*.52):.018;
   if(v.x<-.8 && v.x>-2.39 && l.y<.88)limit=max(limit,1.16);
   if(v.x< -1.15&&v.x>lid.z&&l.y<.614){
    float h1=mix(1.415,lid.y,clamp((-1.15-v.x)/max(.01,-1.15-lid.x),0.,1.));
    float h2=mix(lid.y,lid.w,clamp((lid.x-v.x)/max(.01,lid.x-lid.z),0.,1.));
    limit=max(limit,v.x>lid.x?h1:h2);
   }
   float visible=smoothstep(limit,limit+.085,v.y)*(1.-smoothstep(4.,5.4,v.y));
   opacity=(1.-.89*fade)*visible*(.21+.24*seed)*(.65+.35*rain)*mix(1.,.72,interior);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
  }`,
  fragmentShader:`
  uniform float night;
  varying float opacity;
  void main(){
   gl_FragColor=vec4(mix(vec3(.34,.45,.57),vec3(.75,.85,.99),night),opacity);
  }`
 });
 const obj=new T.LineSegments(g,m);
 obj.name='Deszcz';
 obj.frustumCulled=false;
 obj.renderOrder=1;
 root.add(obj);
 return obj;
}

function droplets(root,source,uniforms,kind){
 const m=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,
  toneMapped:false,uniforms:{...uniforms,windshield:{value:kind}},
  vertexShader:`
   varying vec2 coord,st,sidecoord;
   void main(){
    st=uv;sidecoord=position.xy;
    coord=vec2(position.z,(1.-uv.x)*${H});
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
  uniform float rain,night,tm,windshield,cycles,parked,period,interior;
  varying vec2 coord,st,sidecoord;
  ${hashGLSL}
  // Age of the last pass over a point on either blade, including both
  // the outward sweep and the return stroke of the crank.
  float wipe(vec2 p,float center,float inner,float span,float limit) {
   p-=vec2(center,.007);
   float radius=sqrt(max(.00001,dot(p,p)-${OFFSET}*${OFFSET}));
   float q=(atan(p.y,p.x)-atan(${OFFSET},radius))/limit;
   if(radius<inner||radius>inner+span||q<0.||q>1.) return 1.;
   float sector=acos(clamp(1.-2.*q,-1.,1.))*.15915494;
   if(cycles<sector)return 1.;
   float t=fract(cycles);
   float age=t>=1.-sector?t+sector-1.:t>=sector?t-sector:t+sector;
   float refill=clamp((age*period+parked)*(.21+rain*.41),0.,1.);
   return smoothstep(.01,1.,refill);
  }
  // Micro-beads have independent growth and merging times. Larger drops
  // accelerate down the slope and have a brighter caustic at their foot.
  vec4 bead(vec2 p,float scale,float moving,float wet){
   vec2 q=p*scale;
   float id=floor(q.x);
   vec3 lane=random3(vec2(id,3.795));
   float run=tm*(.035+.118*lane.z)*(rain+.6)+lane.x;
   float accel=run-.125*sin(6.28318*run);
   q.y+=moving*accel*10.;
   vec2 cell=floor(q);
   vec3 h=random3(cell+.267);
   float cycle=fract(tm*(.067+.111*h.z)+h.x);
   float alpha=smoothstep(.0,.21,cycle)*(1.-smoothstep(.91,1.,cycle));
   vec2 center=.27+.46*h.xy;
   center.x+=moving*.095*sin(2.2*p.y*scale+tm*lane.z+lane.x*32.);
   vec2 local=fract(q)-center;
   float radius=(.038+.178*h.z*h.z)*(.7+.30*alpha);
   local.y*=1.-moving*(.23+.26*local.y);
   vec2 d=local/radius;
   float r=dot(d,d);
   float aa=clamp(fwidth(r)*.6,.04,.72);
   float mask=(1.-smoothstep(1.-aa,1.+aa,r));
   float appear=smoothstep(h.y-.035,h.y+.055,(.23+.75*rain)*wet*mix(1.,.33,moving));
   float under=exp(-9.*dot(d-vec2(.16,-.56),d-vec2(.16,-.56)));
   float spec=exp(-38.*dot(d-vec2(-.39,.47),d-vec2(-.39,.47)));
   float edge=smoothstep(.49,.90,r);
   vec3 cold=mix(vec3(.085,.15,.20),vec3(.025,.061,.086),night);
   vec3 color=mix(cold,vec3(.90,.95,1.),clamp(under*.87+spec*1.9+edge*.34,0.,1.));
   return vec4(color,mask*appear*alpha*(.48+.28*edge+.43*spec+.27*under));
  }
  void main(){
   if(st.x<.038||st.x>.967||st.y<.037||st.y>.963)discard;
   float w=windshield<-.5?.67:1.;
   if(windshield>.5&&cycles>0.&&parked<5.) {
    w=min(wipe(coord,-.615,.107,.650,1.495),wipe(coord,.028,.154,.475,1.406));
   }
   vec2 p=windshield<-.5?sidecoord:windshield>.5?coord:vec2(st.y*1.39,st.x);
   vec4 d=bead(p,32.,0.,w);
   vec4 e=bead(p,67.,0.,w);
   vec4 f=bead(p,20.,1.,w);
   vec4 best=(d.a>e.a)?d:e;
   best=best.a>f.a?best:f;
   float haze=w*rain*.055;
   vec3 sky=mix(vec3(.43,.57,.64),vec3(.15,.25,.35),night);
   gl_FragColor=vec4(mix(sky,best.rgb,best.a/(haze+best.a+.00001)),max(best.a,haze)*min(1.,rain*9.));
  }`
 });
 m.forceSinglePass=true;
 const obj=new T.Mesh(source.geometry,m);obj.name='Woda na szybie';
 obj.matrixAutoUpdate=false;obj.renderOrder=2;root.add(obj);
 return {source,obj};
}

// The mirror pass uses the actual car and a small, lazily allocated target.
// Projection is cached with the texture so a still view only needs a few
// reflection updates per second while the lights or the hatch change.
function wetFloor(root,car,camera,renderer,scene,uniforms){
 const target=new T.WebGLRenderTarget(512,288,{samples:0,depthBuffer:true});
 const mirror=new T.PerspectiveCamera();
 const flip=new T.Matrix4().makeScale(1,-1,1);
 const vp=new T.Matrix4(),prior=new T.Matrix4(),projection=new T.Matrix4();
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{...uniforms,vp:{value:vp},reflection:{value:target.texture}},
  vertexShader:`
   uniform mat4 vp;
   varying vec4 screen;
   varying vec2 ground;
   void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    ground=p.xz;
    screen=vp*p;
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  fragmentShader:`
   uniform float rain,tm,night,wet;
   uniform sampler2D reflection;
   varying vec2 ground;
   varying vec4 screen;
   ${hashGLSL}
   float noise(vec2 v){
    vec2 cell=floor(v),f=fract(v);
    f=f*f*(3.-2.*f);
    return mix(mix(random3(cell).x,random3(cell+vec2(1.,0.)).x,f.x),
      mix(random3(cell+vec2(0.,1.)).x,random3(cell+vec2(1.)).x,f.x),f.y);
   }
   void main(){
    float edge=1.-smoothstep(3.,6.,length(ground));
    if(edge<.005||screen.w<=.001)discard;
    vec2 p=ground*4.54,loc=fract(p)-.5;
    vec3 rnd=random3(floor(p));
    float life=fract(tm*(.84+rnd.x*1.17)+rnd.z);
    vec2 drop=loc-(rnd.xy-.5)*.39;
    float d=length(drop),radius=sqrt(life)*(.225+.073*rnd.x);
    float line=1.-smoothstep(.002,.011+min(fwidth(d),.06),abs(d-radius));
    float cover=smoothstep(.0,.3,max(abs(ground.x)-2.20,abs(ground.y)-.85));
    float impact=rain*cover*line*pow(1.-life,2.)*step(rnd.y,.11+.47*rain)*(.5+rnd.z*.48);
    float puddle=noise(ground*vec2(1.6,2.2));
    float grit=noise(ground*vec2(28.,46.));
    vec2 uv=screen.xy/screen.w*.5+.5;
    if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)discard;
    uv+=(vec2((grit-.5)*.009,(puddle-.5)*.012+(grit-.5)*.018)+drop*impact*.035)*wet;
    vec2 u=vec2(.0014,.0033)*(1.7-.75*puddle);
    vec4 a=texture2D(reflection,uv)*.32;
    a+=.17*(texture2D(reflection,uv-u)+texture2D(reflection,uv+u));
    a+=.17*(texture2D(reflection,uv+vec2(-u.x,u.y))+texture2D(reflection,uv-vec2(-u.x,u.y)));
    vec3 color=a.rgb/max(.03,a.a)+vec3(.37,.42,.46)*impact;
    // Keep the city reflection and asphalt texture visible between
    // the tyres. Only blend in the car where its target has coverage.
    float mixin=wet*(.18+.15*puddle+.08*grit);
    float alpha=min(1.,(a.a*mixin+impact*.24*rain)*edge);
    gl_FragColor=vec4(color,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const mesh=new T.Mesh(new T.PlaneGeometry(12,12),material);
 mesh.name='Mokra nawierzchnia';mesh.rotation.x=-Math.PI/2;
 mesh.position.y=-.0055;mesh.renderOrder=-3;root.add(mesh);
 let previous=-100,invalid=true;
 const mirrored=new T.Matrix4();
 function update(tm,force=false){
  if(!mesh.visible){invalid=true;return}
  camera.updateWorldMatrix(true,false);
  const moving=!prior.equals(camera.matrixWorld)||!projection.equals(camera.projectionMatrix);
  if(!invalid&&!force&&tm-previous<(moving?.055:.23))return;
  previous=tm;invalid=false;
  prior.copy(camera.matrixWorld);projection.copy(camera.projectionMatrix);
  mirrored.copy(flip).multiply(camera.matrixWorld).multiply(flip);
  mirrored.decompose(mirror.position,mirror.quaternion,mirror.scale);
  mirror.updateMatrixWorld(true);
  mirror.projectionMatrix.copy(projection);mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  mirror.near=camera.near;mirror.far=camera.far;
  vp.multiplyMatrices(projection,mirror.matrixWorldInverse);
  const oldTarget=renderer.getRenderTarget(),bg=scene.background;
  const hidden=scene.children.filter(o=>o!==car&&!o.isLight&&o.visible);
  const clearAlpha=renderer.getClearAlpha(),clearColor=renderer.getClearColor(new T.Color());
  try {
   for(let o of hidden)o.visible=false;
   scene.background=null;
   renderer.setClearColor(0,0);
   renderer.setRenderTarget(target);
   renderer.render(scene,mirror);
  }finally{
   renderer.setRenderTarget(oldTarget);
   renderer.setClearColor(clearColor,clearAlpha);
   scene.background=bg;
   for(let o of hidden)o.visible=true;
  }
 }
 return {mesh,update,dispose:()=>target.dispose()};
}

export function weather({scene,car,camera,renderer,schedule}){
 const group=new T.Group();
 group.name='Pogoda';group.visible=false;scene.add(group);
 const uniforms={lid:{value:new T.Vector4(-2.34,1.1,-2.375,.66)}};
 const corner=new T.Vector3(),lower=new T.Vector3();
 for(let [k,v] of Object.entries({tm:0,rain:0,wet:0,cycles:0,parked:6,period:1.4,night:0,interior:0}))uniforms[k]={value:v};
 const originals=[],windows=[];
 car.traverse(o=>{
  if(!o.isMesh)return;
  if(/^WiperFront/.test(o.name))originals.push(o);
  if(o.name==='Sideglass')windows.push(droplets(group,o,uniforms,-1));
  if(o.name==='Windscreen'||o.name==='Tailgate.Glass'){
   o.geometry.computeBoundingBox();
   windows.push(droplets(group,o,uniforms,o.geometry.boundingBox.min.x>0?1:0));
  }
 });
 const arms=links(group),streaks=rainStreaks(group,uniforms);
 const floor=wetFloor(group,car,camera,renderer,scene,uniforms);
 let animating=false,active=false,paused=false,t=0,cycles=0,parked=6,period=1.4;
 let wake=0,mode=0;
 const canSleep=typeof schedule==='function',delay=2.6;
 function cancelWake(){if(wake){clearTimeout(wake);wake=0}}
 function swap(state){
  arms.mesh.visible=state;
  for(const o of originals)o.visible=!state;
 }
 // A scene reset parks the blades immediately. A normal switch to Off
 // still lets the current stroke finish before returning to the rest mesh.
 function reset(){
  cancelWake();mode=0;cycles=0;parked=6;period=1.4;
  animating=false;active=false;group.visible=false;swap(false);
  floor.mesh.visible=false;floor.update(t);
 }
 function park(){paused=true;group.visible=false;swap(false)}
 function resume(){paused=false;group.visible=active;swap(animating)}
 // Called before the main render. A true result requests another frame.
 // Static wet surfaces are refreshed on the draw requested by the viewer,
 // while the intermittent dry mode can sleep between full sweeps.
 function update(dt,options={}){
  if(paused)return false;
  const {inside=false,surface=0,period:light,weather:sky}=options;
  const night=options.night??(light==='night');
  const allowed=inside||!surface||surface==='paint';
  const rain=allowed?T.MathUtils.clamp(+(options.rain??(sky==='rain'))||0,0,1):0;
  const wet=allowed&&(rain>0||options.wet||sky==='wet');
  const modeNames={off:0,slow:1,fast:2,auto:3,intermittent:4};
  let wipers=modeNames[options.wipers]??(Number(options.wipers)||0);
  dt=Math.min(Math.max(dt||0,0),.102);
  if(wipers===3&&sky==='snow')wipers=4;
  if(!allowed){wipers=0;animating=false;cycles=0;parked=6}
  const intermittent=wipers===4;
  if(!intermittent||rain>0)cancelWake();
  if(intermittent&&mode!==4&&!animating)parked=6;
  mode=wipers;
  // In the optional sensor setting the lightest rain triggers intermittent
  // sweeps, with a shorter pause as the rainfall builds.
  if(wipers===3)wipers=rain>=.80?2:rain>=.50?1:rain>0&&!animating&&parked>=(.5-rain)*9?1:0;
  if(intermittent)wipers=!animating&&parked>=delay?1:0;
  const before=active;
  if(wipers&&!animating){
   if(parked>=4)cycles=0;
   animating=true;
  }
  if(animating){
   if(wipers)period=wipers===2?.848:1.43;
   const next=cycles+dt/period;
   if(!wipers&&Math.floor(next)>Math.floor(cycles)){
    cycles=Math.floor(next);animating=false;
   }else cycles=next;
   parked=0;
  }else parked+=dt;
  if(intermittent&&!animating&&!rain&&canSleep&&!wake){
   wake=setTimeout(()=>{wake=0;parked=delay;schedule()},Math.max(0,delay-parked)*1000);
  }
  if(animating)cancelWake();
  const more=rain>0||animating||(intermittent&&!canSleep);
  active=!!wet||animating;
  if(!active&&!before)return more;
  group.visible=active;
  swap(animating);
  if(!active){
   floor.mesh.visible=false;
   floor.update(t);
   return more
  }
  t+=dt;
  if(animating)arms.sweep(.5-.5*Math.cos(cycles*Math.PI*2));
  uniforms.tm.value=t;uniforms.night.value=+night;uniforms.wet.value=wet?.72+.28*rain:0;
  uniforms.interior.value=+inside;uniforms.rain.value=rain;
  uniforms.parked.value=parked;uniforms.period.value=period;uniforms.cycles.value=cycles;
  streaks.visible=rain>0;
  streaks.geometry.setDrawRange(0,2*Math.round(3900*rain));
  for(const {obj,source} of windows){
   obj.visible=rain>0&&source.visible;
   if(!obj.visible)continue;
   source.updateWorldMatrix(true,false);
   obj.matrix.copy(source.matrixWorld);obj.matrixWorldNeedsUpdate=true;
   if(source.name==='Tailgate.Glass'){
    corner.set(-2.34,1.10,0).applyMatrix4(source.matrixWorld);
    lower.set(-2.375,.66,0).applyMatrix4(source.matrixWorld);
    uniforms.lid.value.set(corner.x,corner.y,lower.x,lower.y)
   }
  }
  floor.mesh.visible=!!wet&&!inside&&camera.position.y>.02;
  floor.update(t,!more||!before);
  return more;
 }
 function dispose(){
  cancelWake();swap(false);
  const shared=new Set(windows.map(w=>w.source.geometry));
  group.traverse(o=>{
   if(o.geometry&&!shared.has(o.geometry))o.geometry.dispose();
   if(o.isInstancedMesh)o.dispose();
   if(o.material)o.material.dispose()
  });
  floor.dispose();group.removeFromParent()
 }
 return {update,reset,park,resume,dispose,get moving(){return animating}};
}
