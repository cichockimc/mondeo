import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {build,download} from './model.js';
import {bulbs} from './exterior.js';
const $=s=>document.querySelector(s);
const canvas=$('canvas'), renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(2,devicePixelRatio));
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.07;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(27,1,.03,80),controls=new OrbitControls(camera,canvas);
controls.minDistance=.1;controls.maxDistance=20;controls.zoomToCursor=true;controls.enableDamping=false;controls.maxPolarAngle=Math.PI*.522;controls.screenSpacePanning=true;
let car=build();scene.add(car);
const deg=T.MathUtils.degToRad;
const getVec=p=>new T.Vector3(...p);
const hemi=new T.HemisphereLight(0xf6faff,0xa6a298,.96),sun=new T.DirectionalLight(0xfff7ec,1.61);
sun.position.set(3,6,-3);scene.add(hemi,sun);
const back=new T.DirectionalLight(0xc7dafa,1.18);back.position.set(-4,2,4);scene.add(back);
function studio(){
 let W=512,H=256,arr=new Float32Array(W*H*4);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  let u=x/W,v=y/H,a=u*Math.PI*2,h=(v-.5)*Math.PI;
  let c=v<.49?.16+.12*Math.sin(Math.PI*v*2):v<.555?.06:.56+.46*Math.sin(h);
  if(v>.62&&v<.762&&(Math.cos(4*a+.27)>.0))c+=3.1;
  if(v>.57&&v<.613&&Math.cos(2*a-.8)>-.25)c+=1.4;
  if(v>.812&&v<.92&&Math.sin(a+.72)>.08)c+=2.2;
  if(v>.445&&v<.7&&Math.cos(5*a-.15)>.988)c+=1.4;
  if(v<.482&&v>.381)c+=.29+.14*Math.cos(3*a+.85);
  if(v>.551&&v<.655)c+=.4+.29*Math.cos(6*a+.15);
  arr.set([c*.96,c*.99,c*1.05,1],4*(y*W+x))
 }
 let tex=new T.DataTexture(arr,W,H,T.RGBAFormat,T.FloatType);
 tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true;
 let gen=new T.PMREMGenerator(renderer);let env=gen.fromEquirectangular(tex);tex.dispose();gen.dispose();
 return env.texture
}
scene.environment=studio();scene.environmentIntensity=.76;
function shadow(){
 let c=document.createElement('canvas');c.width=1024;c.height=512;let ctx=c.getContext('2d');
 function place(x,z,w,h,r,blur,alpha){
  ctx.save();ctx.filter='blur('+blur+'px)';ctx.fillStyle='rgba(20,27,34,'+alpha+')';ctx.beginPath();
  ctx.roundRect(512+(x-w/2)*156,256-(z+h/2)*156,w*156,h*156,r);ctx.fill();ctx.restore()
 }
 place(0,0,4.69,1.94,86,41,.27);place(0,0,4.29,1.61,49,17,.6);place(0,0,3.92,1.44,52,9,.42);
 for(let x of [1.425,-1.425])for(let z of [.802,-.802]){
  place(x,z,.55,.31,24,9,.67);place(x,z,.32,.23,13,3,.87)
 }
 let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 let mesh=new T.Mesh(new T.PlaneGeometry(1024/156,512/156),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}));
 mesh.rotation.x=-Math.PI/2;mesh.renderOrder=-1;mesh.position.y=-.002;scene.add(mesh);return mesh
}
let plane=shadow();
// Soft pools of light on the ground use the same state as the lamp lenses.
function spill(front,s){
 const cv=document.createElement('canvas');cv.width=256;cv.height=128;
 let ctx=cv.getContext('2d');ctx.scale(1,.5);
 let gr=ctx.createRadialGradient(128,128,0,128,128,126);
 gr.addColorStop(0,front?'#ffe6ad':'#ff321a');gr.addColorStop(.45,front?'#ffdf9a7f':'#ff210a70');gr.addColorStop(1,'#00000000');
 ctx.fillStyle=gr;ctx.fillRect(0,0,256,256);
 let map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
 let light=new T.Mesh(new T.PlaneGeometry(front?3.6:1.72,front?1.28:1.14),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
 light.rotation.x=-Math.PI/2;light.position.set(front?3.36:-2.46,.002,s*.704);light.renderOrder=0;
 scene.add(light);return light
}
const pools=[spill(true,-1),spill(true,1),spill(false,-1),spill(false,1)];
let beam=0,signal=0,night=false,spin=false,inside=false,current=0,surface=0,dirty=true,anchor,look,angleH,angleV;
const lamps={drogowe:false,halogeny:false,mgla:false,stop:false,cofania:false};
const clay=new T.MeshStandardMaterial({color:0xd3d0c8,metalness:.04,roughness:.66,side:T.DoubleSide});
const zebra=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'varying vec3 n; varying vec3 p;void main(){n=normalMatrix*normal;vec4 mv=modelViewMatrix*vec4(position,1.);p=mv.xyz;gl_Position=projectionMatrix*mv;}',fragmentShader:'varying vec3 n; varying vec3 p; void main(){vec3 r=reflect(normalize(p),normalize(n));float s=smoothstep(-0.15,0.15,sin(26.*r.y+10.*r.x));gl_FragColor=vec4(mix(vec3(.12,.16,.2),vec3(.95,.94,.9),s),1.);}'});
const original=new Map();car.traverse(o=>{if(o.isMesh)original.set(o,o.material)});
function material(i){
 surface=i;illuminate();
 for(let [mesh,m] of original)mesh.material=inside||i===0?m:i===1?clay:zebra;
 dirty=true
}
const views=[
 ['Przód ¾', [7.82,2.6,-7.82],[.101,.627,0],5.62],
 ['Profil',[0,1.39,-12.3],[-.033,.71,0],5.62],
 ['Tył ¾',[-7.95,2.79,-7.82],[-.182,.655,0],5.6],
 ['Przód',[8.3,1.59,0],[0,.726,0],3.73],
 ['Tył',[-8.3,1.63,0],[0,.744,0],3.76],
 ['Kierowca',[-.31,1.145,-.374],[.75,.83,-.28],61],
 ['Kokpit',[-.38,.995,0],[.45,.70,0],58],
 ['Kratka',[-.038,1.13,0],[-1.15,.807,0],62],
];
function resize(){
 let w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);
 camera.aspect=w/h;frame(current)
}
function frame(i) {
 current=i;inside=i>=5;document.body.classList.toggle('inside',inside);
 controls.enabled=!inside;plane.visible=!inside;controls.reset();
 let [,eye,target,size]=views[i],a=camera.aspect;
 anchor=getVec(eye);look=getVec(target);
 if(inside){
  setSpin(false);
  camera.position.copy(anchor);camera.lookAt(look);
  angleH=angleV=0;camera.fov=Math.min(98,Math.max(size,2*Math.atan(Math.tan(deg(size*.5))*1.43/a)*180/Math.PI));
 }else{
  controls.target.copy(look);camera.position.copy(anchor);let d=anchor.distanceTo(look);
  let f=Math.max((a<1?size*.95:size)/a, i>=3?2.87:2.98);
  camera.fov=2*Math.atan(f/(2*d))*180/Math.PI;controls.update()
 }
 camera.updateProjectionMatrix();material(surface);setLighting();
 document.querySelectorAll('nav button').forEach((b,k)=>b.setAttribute('aria-pressed',k===i));dirty=true
}
const buttons=(id,labels,cb)=>{
 for(let [i,str] of labels.entries()){
  let b=document.createElement('button');b.textContent=str;b.onclick=()=>{cb(i);sync()};$(id).append(b)
 }
};
buttons('nav',views.map(v=>v[0]),i=>{setSpin(false);frame(i);closePanels()});
buttons('#beams',['Wył.','Pozycje','Mijania'],i=>{beam=i;if(i<2)lamps.drogowe=false});
buttons('#signals',['Lewy','Awaryjne','Prawy'],i=>{signal=signal===i+1?0:i+1});
buttons('#materials',['Lakier','Glina','Pasy'],i=>{if(inside)frame(0);material(i)});
for(let [key,label] of Object.entries({drogowe:'Drogowe',halogeny:'Przeciwmgłowe przednie',mgla:'Przeciwmgłowe tylne',stop:'Hamulec',cofania:'Wsteczny'})){
 let b=document.createElement('button');b.dataset.lamp=key;b.textContent=label;b.onclick=()=>{lamps[key]=!lamps[key];if(key==='drogowe'&&lamps[key])beam=2;sync()};$('#lamps').append(b)
}
function setLighting(){
 scene.environmentIntensity=night?(inside?.15:.25):inside?.47:.72;
 hemi.intensity=night?.24:inside?1.53:.92;sun.intensity=night?.26:inside?1.24:1.47;back.intensity=night?.57:1.14;
 renderer.toneMappingExposure=inside?1.15:1.04;dirty=true
}
function illuminate(){
 for(let [i,mesh] of pools.entries()){
  let intensity=i<2?(beam===2?(lamps.drogowe?.55:.4):lamps.halogeny?.29:0):(lamps.stop?.49:beam?.14:0);
  mesh.visible=night&&!inside&&!surface&&intensity>0;mesh.material.opacity=intensity
 }
}
function emit(blink){
 illuminate();
 const set=(n,on,a)=>bulbs[n].emissiveIntensity=on?a:0;
 set('postojowe',beam>0,3.1);set('pozycyjne',beam>0,.69);set('mijania',beam===2,4.2);set('drogowe',lamps.drogowe,6.2);
 set('halogeny',lamps.halogeny,3);set('cofania',lamps.cofania,3.4);set('mgla',lamps.mgla,3);
 set('stop',lamps.stop,3.8);set('trzeci',lamps.stop,2.95);
 for(let n of ['lewy','tylL'])set(n,blink&&(signal===1||signal===2),3.2);
 for(let n of ['prawy','tylP'])set(n,blink&&(signal===3||signal===2),3.2);
 dirty=true
}
function sync(){
 for(let [q,i] of [['#beams',beam],['#signals',signal-1],['#materials',surface]])document.querySelectorAll(q+' button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
 document.querySelectorAll('[data-lamp]').forEach(b=>b.setAttribute('aria-pressed',lamps[b.dataset.lamp]));
 $('#night').setAttribute('aria-pressed',night);document.body.classList.toggle('night',night);
 emit(signal===0||Math.floor(performance.now()/390)%2===0);setLighting()
}
function clearLights(){for(let k in lamps)lamps[k]=false;beam=signal=0;sync()}
$('#reset').onclick=clearLights;
$('#night').onclick=()=>{night=!night;if(night&&!beam)beam=2;sync()};
function closePanels(){for(let [id,p] of [['#lights','#lightpanel'],['#scene','#scenepanel']]){$(p).hidden=true;$(id).setAttribute('aria-expanded',false)}}
for(let [id,p] of [['#lights','#lightpanel'],['#scene','#scenepanel']]){
 $(id).onclick=()=>{let show=$(p).hidden;closePanels();if(show){$(p).hidden=false;$(id).setAttribute('aria-expanded',true)}}
}
function setSpin(v){spin=v;controls.autoRotate=spin;controls.autoRotateSpeed=1.37;$('#spin').setAttribute('aria-pressed',v);dirty=true}
$('#spin').onclick=()=>{if(inside)frame(0);setSpin(!spin);closePanels()};
$('#home').onclick=()=>{setSpin(false);material(0);night=false;clearLights();frame(0);closePanels()};
$('#restore').onclick=()=>frame(current);
$('#save').onclick=async()=>{
 const b=$('#save');b.disabled=true;b.textContent='Zapisywanie…';const old=surface;
 try{material(0);await download(car)}finally{material(old);b.disabled=false;b.textContent='Zapisz model GLB ↓'}
};
function scale(r){
 if(!inside){camera.position.sub(controls.target).multiplyScalar(r).add(controls.target);controls.update()}
 else{camera.fov=T.MathUtils.clamp(camera.fov*r,25,109);camera.updateProjectionMatrix()}
 dirty=true
}
$('#plus').onclick=()=>scale(.84);$('#minus').onclick=()=>scale(1/.84);
let drag=new Map(),startDist=0;
canvas.addEventListener('pointerdown',e=>{closePanels();setSpin(false);if(inside){canvas.setPointerCapture(e.pointerId);drag.set(e.pointerId,[e.clientX,e.clientY])}});
canvas.addEventListener('pointermove',e=>{
 if(!inside||!drag.has(e.pointerId))return;
 let [x,y]=drag.get(e.pointerId);drag.set(e.pointerId,[e.clientX,e.clientY]);
 if(drag.size>1){
  let [a,b]=drag.values(),distance=Math.hypot(a[0]-b[0],a[1]-b[1]);if(startDist&&distance>1)scale(startDist/distance);startDist=distance;return
 }
 angleH+=(e.clientX-x)*.005;angleV=T.MathUtils.clamp(angleV+(e.clientY-y)*.005,-1.15,1.35);
 let v=look.clone().sub(anchor),sph=new T.Spherical().setFromVector3(v);sph.theta+=angleH;sph.phi-=angleV;sph.makeSafe();camera.lookAt(anchor.clone().add(v.setFromSpherical(sph)));dirty=true
});
for(let ev of ['pointerup','pointercancel'])canvas.addEventListener(ev,e=>{drag.delete(e.pointerId);startDist=0});
canvas.addEventListener('wheel',e=>{if(inside){e.preventDefault();scale(e.deltaY>0?1.09:1/1.09)}},{passive:false});
addEventListener('keydown',e=>{if(e.key==='Escape')closePanels();if(e.key==='+'||e.key==='=')scale(.88);if(e.key==='-')scale(1.136);if(/^[1-8]$/.test(e.key))frame(+e.key-1)});
controls.addEventListener('change',()=>dirty=true);
addEventListener('resize',resize);resize();sync();
let last=0,on=true;
function draw(now){
 if(signal){const tick=Math.floor(now/390)%2===0;if(tick!==on){on=tick;emit(on)}}
 if(spin)controls.update(Math.min(.09,(now-last)/1000));
 last=now;if(dirty){renderer.render(scene,camera);dirty=false}
 requestAnimationFrame(draw)
}
draw(0);$('#status').hidden=true;
window.mondeo={frame,info:()=>({triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,night,signal,beam,lamps,current,spin,inside,dirty}),snapshot(){renderer.render(scene,camera);return canvas.toDataURL('image/jpeg',.94)}};



