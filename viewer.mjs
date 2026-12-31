import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {build,download} from './model.js'
import {updateDisplays,warsawTime} from './interior.js'
import {setHatch,setCargo} from './exterior.js'
import {makeSettings,viewerDefaults,resolvedScene} from './settings.mjs'
import {makeAtmosphere} from './atmosphere.mjs'
import {makeLighting} from './lighting.mjs'
import {weather} from './weather.js'
const $=id=>document.getElementById(id)
const main=document.querySelector('main'),nav=document.querySelector('nav'),canvas=document.querySelector('canvas')
const V=T.Vector3, origin=new V(0,.72,0)
const presets={
 front3q:['Przód ¾',1.13,.254,-1],front:['Przód',1,.053,0],side:['Profil',0,.063,-1],
 rear3q:['Tył ¾',-1.04,.248,1],rear:['Tył',-1,.021,0],
 top:['Góra',.061,1,-.004],detail:['Reflektor',1,.26,-.31],driver:['Kierowca',[-.35,1.115,-.374],[.71,.777,-.28]],passenger:['Pasażer',[-.29,1.145,.38],[.69,.769,0]],
 cockpit:['Kokpit',[-.404,1.004,0],[.45,.70,0]],grid:['Kratka',[-.038,1.13,0],[-1.15,.807,0]],boot:['Bagażnik',-1,.15,-.29],
 gauges:['Zegary',[-.35,1.115,-.375],[.479,.813,-.375]]
}
const query=new URLSearchParams(location.search)
const valid=l=>l==='pl'||l==='en'
function preferred(){
 if(valid(query.get('lang')))return query.get('lang')
 try{const l=localStorage.getItem('lab.language');if(valid(l))return l}catch{}
 return /^pl(-|$)/i.test(navigator.language)?'pl':'en'
}
const english={front3q:'Front ¾',front:'Front',side:'Side',rear3q:'Rear ¾',rear:'Rear',top:'Top',detail:'Headlight',driver:'Driver',passenger:'Passenger',cockpit:'Cockpit',grid:'Partition',boot:'Boot',gauges:'Gauges'}
let lang=preferred(),settings
function language(next){
 lang=next;settings?.translate(lang)
 const pl=lang==='pl'
 document.documentElement.lang=lang
 $('gallery').textContent=pl?'← Galeria':'← Gallery'
 $('language').textContent=pl?'EN':'PL'
 $('city').textContent=pl?'WARSZAWA':'WARSAW'
 $('hp').textContent=pl?'KM':'PS'
 $('language').setAttribute('aria-label',pl?'English':'Polski')
 $('hint').textContent=pl?'Przeciągnij, żeby obrócić · Przybliż kółkiem lub dwoma palcami':'Drag to rotate · Scroll or pinch to zoom'
 nav.setAttribute('aria-label',pl?'Kamery':'Views')
 canvas.setAttribute('aria-label',pl?'Interaktywny model Forda Mondeo':'Interactive Ford Mondeo model')
 for(const b of nav.children)b.textContent=pl?presets[b.dataset.key][0]:english[b.dataset.key]
 for(const [key,labels] of Object.entries({hatch:['Klapa','Hatch'],cargo:['Ładunek','Load'],lights:['Światła','Lights'],spin:['Obrót','Auto-rotate'],plus:['Przybliż','Zoom in'],minus:['Oddal','Zoom out'],home:['Przywróć widok i ustawienia','Reset view and settings']})){
  const label=labels[pl?0:1];$(key).title=label;$(key).setAttribute('aria-label',label)
 }
}
$('language').onclick=()=>{
 language(lang==='pl'?'en':'pl')
 try{localStorage.setItem('lab.language',lang)}catch{}
}
if(location.protocol==='file:')$('gallery').href='https://lab.cichocki.co.uk/'
language(lang)
if(lang==='en')$('busy').textContent='Loading 3D model…'
function show(){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
 renderer.toneMapping=T.ACESFilmicToneMapping
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.012,110),car=build()
 scene.add(car)
 let reflections
 function makeReflections(){
 const studio=new RoomEnvironment(),gen=new T.PMREMGenerator(renderer)
 // Two broad softboxes and lower black flags. The dark bands give the
 // sill, doors and curved chrome a common horizon in the studio.
 for(let s of [-1,1]){
 const light=new T.Mesh(new T.PlaneGeometry(22,2.1),new T.MeshBasicMaterial({color:new T.Color(4.4,4.6,4.9),side:T.DoubleSide}))
 light.position.set(0,6.5,s*10.6);light.rotation.x=.42*s;studio.add(light)
 const flag=new T.Mesh(new T.PlaneGeometry(30,3.25),new T.MeshBasicMaterial({color:0x14181d,side:T.DoubleSide}))
 flag.position.set(0,-1.2,s*8.4);studio.add(flag)
 const edge=new T.Mesh(new T.PlaneGeometry(25,.37),new T.MeshBasicMaterial({color:new T.Color(2.7,2.8,3.0),side:T.DoubleSide}))
 edge.position.set(0,.96,s*8.4);studio.add(edge)
 }
 reflections?.dispose()
 reflections=gen.fromScene(studio,.028,.1,70,{size:128})
 scene.environment=reflections.texture
 scene.environmentIntensity=1.04
 gen.dispose();studio.dispose()
 }
 makeReflections()
 const sun=new T.DirectionalLight(0xfff4e3,1.56);sun.position.set(5,7,-3);scene.add(sun)
 const fill=new T.DirectionalLight(0xe4efff,1.14);fill.position.set(-2,3,5);scene.add(fill)
 const hemi=new T.HemisphereLight(0xfaf9ff,0x797675,.5);scene.add(hemi)
 const shadow=new T.Group();scene.add(shadow)
 function pool(x,z,a,b,alpha,power){
 const size=256,t=new Uint8Array(size*size*4)
 for(let i=0;i<size*size;i++){
 const u=((i%size)+.5)/128-1,v=(Math.floor(i/size)+.5)/128-1
 t[i*4+3]=Math.round(255*Math.exp(-4.9*(Math.abs(u)**power+Math.abs(v)**power)))}
 const map=new T.DataTexture(t,size,size);map.magFilter=T.LinearFilter;map.minFilter=T.LinearFilter;map.needsUpdate=true
 const plane=new T.Mesh(new T.PlaneGeometry(a,b),new T.MeshBasicMaterial({map,opacity:alpha,transparent:true,depthWrite:false,toneMapped:false}))
 plane.rotation.x=-Math.PI/2;plane.position.set(x,-.003,z);shadow.add(plane)}
 pool(-.07,.02,7.85,3.7,.59,3.25);pool(0,0,5.65,2.52,.84,5.4)
 for(let x of [-1.425,1.425])for(let z of [-.798,.798]){pool(x,z,1.21,.77,.87,2.2);pool(x,z,.65,.43,.92,3)}
 const materials=new Set(),probes=[]
 car.updateMatrixWorld(true)
 car.traverse(o=>{
 if(!o.isMesh)return
 materials.add(o.material)
 if(!o.name.match(/^(Body|Mirrors|wheel-|Tailgate|Wipers|Rolled rim|Plate holder|Sideglass)/))return
 const p=o.geometry.attributes.position
 for(let i=0;i<p.count;i+=Math.max(1,Math.floor(p.count/500)))probes.push(new V().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld))
 })
 for(const m of materials){
 if(m.name==='Sea Grey')m.envMapIntensity=.88
 }
 const controls=new OrbitControls(camera,canvas)
 controls.enableDamping=false;controls.enablePan=false;controls.rotateSpeed=.6
 controls.minPolarAngle=.055;controls.maxPolarAngle=Math.PI/2-.008
 let mode='front3q',inside=false,lit=false,spin=false,frame=0,last=0,look=[0,0],eye,heading,tilt
 const options=viewerDefaults(query)
 const rig=makeLighting(car,scene)
 const atmosphere=makeAtmosphere({scene,sun,fill,hemi,renderer,car})
 let live,phase=true,lamps,blinkTimer,minuteTimer,wall=0
 // Keep the two clocks and the automatic sun on Warsaw time. Temperature
 // belongs to the selected weather simulation and needs no network service.
 const degrees={clear:9,cloud:7,wet:6,fog:3,rain:5,snow:-2}
 function updateClock(){
   clearTimeout(minuteTimer)
   if(document.hidden)return
   const now=Date.now()
   if(updateDisplays(warsawTime(now),degrees[live.weather],lamps))schedule()
   minuteTimer=setTimeout(options.period==='auto'?apply:updateClock,60000-now%60000+20)
 }
 function illuminate(){
   lamps=rig.apply(live,phase)
   lit=lamps.low||lamps.park||lamps.drl
   main.dataset.flash=lamps.left||lamps.right
   schedule()
 }
 function apply(){
   live=resolvedScene(options)
   main.dataset.period=live.period
   atmosphere.apply(live)
   if(document.hidden||live.signal==='none'){
     clearInterval(blinkTimer);blinkTimer=0;phase=true
   }else if(!blinkTimer){
     blinkTimer=setInterval(()=>{phase=!phase;illuminate()},400)
   }
   illuminate()
   updateClock()
 }
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){cancelAnimationFrame(frame);frame=0}
   apply()
 })
 let baseX=0,baseY=0,baseDistance=1,baseFov=26
 function layout(){
   const w=innerWidth,h=innerHeight,portrait=w<=760&&w<=h
   const rect=$('settings').getBoundingClientRect()
   let x=baseX,y=baseY
   camera.zoom=1
   if(settings.open){
     if(portrait){
       const top=inside?0:document.querySelector('header').getBoundingClientRect().bottom
       const safeH=rect.top-top
       const initialH=$('tools').getBoundingClientRect().top-top
       camera.zoom=inside?1:Math.max(.38,Math.min(.92,.94*safeH/initialH))
       y=(h-rect.top-top)*.5
     }else{
       const factor=rect.left/w
       camera.zoom=inside&&mode!=='gauges'?1:factor
       x=(w-rect.left)*.5+(inside?0:baseX*factor)
       y=inside?0:baseY*factor
     }
   }
   camera.setViewOffset(w,h,x,y,w,h)
   schedule()
 }
 function lights(on){settings.set('beam',on?'low':'off')}
 settings=makeSettings(main,options,apply,layout)
 const raw=Object.fromEntries(query)
 let hatch=raw.hatch==='1'||raw.view==='boot'&&raw.hatch!=='0'?1:0,goal=hatch,cargo=raw.cargo==='1',surface=+raw.surface||0
 let previousTime=0,loading=false,lastMotion=0
 const wx=weather({scene,car,camera,renderer,schedule})
 const defaults=viewerDefaults(new URLSearchParams())
 const extras=document.createElement('section')
 extras.id='extras'
 extras.innerHTML='<label><span data-i18n="intensity"></span><input type="range" min="15" max="100" step="5" value="65" id="intensity"></label><label><span data-i18n="material"></span><select id="materials"><option value="0" data-i18n="paint"></option><option value="1" data-i18n="clay"></option><option value="2" data-i18n="zebra"></option></select></label><div><button id="save" data-i18n="save"></button><button id="share" data-i18n="share"></button></div>'
 $('worldOptions').append(extras)
 $('intensity').value=raw.intensity||65
 $('intensity').oninput=()=>{if(options.weather!=='rain')settings.set('weather','rain');schedule()}
 const original=new Map()
 car.traverse(o=>{if(o.isMesh)original.set(o,o.material)})
 const clay=new T.MeshStandardMaterial({color:0xc4c2bc,roughness:.67,side:T.DoubleSide})
 const stripes=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'varying vec3 n; varying vec3 p;void main(){n=normalMatrix*normal;vec4 mv=modelViewMatrix*vec4(position,1.);p=mv.xyz;gl_Position=projectionMatrix*mv;}',fragmentShader:'varying vec3 n; varying vec3 p; void main(){vec3 r=reflect(normalize(p),normalize(n));float s=smoothstep(-0.15,0.15,sin(26.*r.y+10.*r.x));gl_FragColor=vec4(mix(vec3(.12,.16,.2),vec3(.95,.94,.9),s),1.);}'})
 function coating(value){
   surface=[1,2].includes(+value)?+value:0;$('materials').value=surface
   for(const [o,m] of original)o.material=inside||!surface?m:surface===1?clay:stripes
   schedule()
 }
 $('materials').onchange=()=>{const choice=$('materials').value;if(inside)select('front3q');coating(choice)}
 function syncCargo(){
   setCargo(cargo);$('cargo').setAttribute('aria-pressed',cargo);$('hatch').setAttribute('aria-pressed',!!goal);schedule()
 }
 function lift(value){
  goal=+!!value;lastMotion=performance.now()
  syncCargo()
 }
 setHatch(hatch);syncCargo()
 $('hatch').onclick=()=>{lift(!goal);if(inside||['front','front3q','detail'].includes(mode))select('rear3q');else if(mode!=='boot')select(mode)}
 $('cargo').onclick=()=>{cargo=!cargo;syncCargo();if(mode!=='boot'||!goal)select('boot')}
 let noticeTimer
 function notice(text){
   let el=$('notice')
   if(!el){el=document.createElement('div');el.id='notice';el.setAttribute('role','status');document.body.append(el)}
   el.textContent=text;el.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.hidden=true,2300)
 }
 $('save').onclick=async()=>{
   if(loading)return
   loading=true;$('save').disabled=true;const active=surface
   try{wx.park();coating(0);await download(car)}
   catch(e){notice(lang==='pl'?'Błąd zapisu GLB':'GLB export failed');console.error(e)}
   finally{coating(active);wx.resume();loading=false;$('save').disabled=false;schedule()}
 }
 $('share').onclick=async()=>{
   const link=new URL(location.protocol==='file:'?'https://lab.cichocki.co.uk/ford-mondeo-mk4/':location.href)
   link.search='';link.hash=''
   const data={lang,view:mode, ...options,hatch:goal,cargo:+cargo,surface,intensity:$('intensity').value}
   for(const [k,v] of Object.entries(data)){
     if(v===defaults[k]||(k==='intensity'&&!live.rain)||(['cargo','surface'].includes(k)&&!v))continue
     link.searchParams.set(k,typeof v==='boolean'?+v:v)
   }
   try{await navigator.clipboard.writeText(link.href);notice(lang==='pl'?'Skopiowano link do sceny':'Scene link copied')}
   catch{window.prompt(lang==='pl'?'Link do sceny':'Scene link',link.href)}
 }
 function reset(){
   wx.reset()
   lift(0);cargo=false;syncCargo();coating(0);$('intensity').value=65
   settings.reset();select('front3q')
 }
 $('defaults').onclick=()=>{reset();settings.close()}
 function preset(name){
   const cfg={
    delivery:['boot','day','wet','hazard',true],
    return:['driver','night','rain','none',false],
    winter:['rear3q','dusk','snow','none',false]
   }[name]
   reset();settings.close()
   Object.assign(options,{period:cfg[1],weather:cfg[2],signal:cfg[3],beam:'auto'})
   cargo=cfg[4];lift(cargo);settings.sync();apply();select(cfg[0])
 }
 for(const name of ['delivery','return','winter'])$(name).onclick=()=>preset(name)
 function draw(time){
 frame=0
 if(spin&&!inside){
 let delta=Math.min(.09,(time-last)/1000);last=time
 camera.position.sub(controls.target).applyAxisAngle(new V(0,1,0),.3*delta).add(controls.target)
 controls.update();schedule()
 }
 if(hatch!==goal){
  const amount=Math.min(.18,Math.max(0,time-lastMotion)/1120);lastMotion=time
  hatch=goal?Math.min(1,hatch+amount):Math.max(0,hatch-amount)
  setHatch(hatch*hatch*(3-2*hatch));schedule()
 }
 atmosphere.tick(time,camera);rig.aim(camera,inside)
 const moving=wx.update((time-previousTime)/1000,{...live,rain:live.rain?Number($('intensity').value)/100:0,inside,surface})
 previousTime=time
 renderer.render(scene,camera);wall++
 if(moving||live.weather==='snow')schedule()
 if(wall===1){$('busy').textContent='';document.body.dataset.state='ready'}
 }
 function schedule(){if(!frame&&!document.hidden&&document.body.dataset.state!=='lost')frame=requestAnimationFrame(draw)}
 function setSpin(on){spin=on;$('spin').setAttribute('aria-pressed',spin);last=performance.now();schedule()}
 function lookAt(){
 const yaw=heading+look[0],pitch=tilt+look[1]
 camera.position.copy(eye);camera.lookAt(eye.clone().add(new V(Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),Math.sin(yaw)*Math.cos(pitch))))
 schedule()}
 const openPoints=[]
 for(let x of [-3.02,-1.18])for(let z of [-.8,.8])openPoints.push(new V(x,2.42,z))
 // Fit at the current angle. A head-on distance cuts both bumpers off
 // when orbiting to the side on a narrow phone. Keep manual dolly as a
 // ratio to the fitted distance, even when the near limit intervenes.
 const openProbes=probes.concat(openPoints)
 let orbit=null
 function fitOrbit(dir,scale){
   const {points,maxW,maxH,targetX,targetY}=orbit
   const right=new V().crossVectors(camera.up,dir).normalize()
   const up=new V().crossVectors(dir,right),rel=new V()
   const tan=Math.tan(T.MathUtils.degToRad(camera.fov/2))
   const width=tan*camera.aspect*maxW,height=tan*maxH
   let dist=0
   for(const point of points){
     rel.subVectors(point,origin)
     dist=Math.max(dist,rel.dot(dir)+Math.max(Math.abs(rel.dot(right))/width,Math.abs(rel.dot(up))/height))
   }
   // Centre the fitted silhouette before applying the user's zoom.
   const unit=innerHeight/(2*tan)
   let left=Infinity,rightmost=-Infinity,top=Infinity,bottom=-Infinity
   for(const point of points){
     rel.subVectors(point,origin)
     const factor=unit/(dist-rel.dot(dir)),x=rel.dot(right)*factor,y=-rel.dot(up)*factor
     left=Math.min(left,x);rightmost=Math.max(rightmost,x)
     top=Math.min(top,y);bottom=Math.max(bottom,y)
   }
   baseX=(innerWidth+left+rightmost)*.5-targetX
   baseY=(innerHeight+top+bottom)*.5-targetY
   baseDistance=dist
   controls.maxDistance=Math.max(15,dist*2)
   orbit.dir=dir;orbit.scale=scale
   orbit.radius=T.MathUtils.clamp(dist*scale,controls.minDistance,controls.maxDistance)
   camera.position.copy(origin).addScaledVector(dir,orbit.radius)
   layout()
 }
 function select(key,manual=true){
 if(!Object.hasOwn(presets,key))key='front3q'
 orbit=null
 mode=key;setSpin(false);touch.clear();if(key==='boot'&&manual)lift(1);origin.set(goal?-.245:0,goal?1.145:.72,0)
 let [name,x,y,z]=presets[key];inside=Array.isArray(x)
 coating(surface)
 const w=innerWidth,h=innerHeight,portrait=w<=760&&w<=h
 // Keep the fine slats and the embossed plate stable at exterior distances.
 camera.near=inside?.012:.09
 camera.clearViewOffset();camera.aspect=w/h;camera.zoom=1
 main.classList.toggle('inside',inside);main.classList.toggle('closeup',key==='detail')
 controls.enabled=!inside
 controls.minAzimuthAngle=key==='boot'?-Math.PI/2-.74:key==='detail'?.45:-Infinity
 controls.maxAzimuthAngle=key==='boot'?-Math.PI/2+.74:key==='detail'?2.84:Infinity
 controls.minPolarAngle=key==='boot'?1.14:key==='detail'?.42:.055
 for(const button of nav.children)button.setAttribute('aria-pressed',button.dataset.key===key)
 shadow.visible=!inside;renderer.toneMappingExposure=inside?1.14:.98
 if(inside){
 eye=new V(...x);const v=new V(...y).sub(eye).normalize()
 heading=Math.atan2(v.z,v.x);tilt=Math.asin(v.y);look=[0,0]
 // Frame the cabin above the control strip, leaving the shift pattern clear.
 const bottom=(portrait?$('tools'):nav).getBoundingClientRect().top
 const top=$('links').getBoundingClientRect().bottom
 camera.fov=portrait?98:Math.min(77,Math.max(key==='cockpit'||key==='driver'?60:58,37*w/h))
 if(key==='gauges'){
   const right=portrait?w:$('tools').getBoundingClientRect().left
   const span=Math.max(.368*h/right,.187*h/Math.max(90,bottom-top))
   camera.fov=2*Math.atan(span/(2*eye.distanceTo(new V(...y))))*180/Math.PI
   camera.setViewOffset(w,h,(w-right)*.5,(h-bottom-top)*.5,w,h)
 }else if(key!=='grid'){
   if(w<h&&key==='driver')heading+=.055
   if(w<h&&!portrait)camera.fov=80
   camera.setViewOffset(w,h,0,(h-bottom)*.53,w,h)
 }
 camera.updateProjectionMatrix();lookAt()
 }else if(key==='boot'){
   controls.target.set(-1.9,1.2,0)
   // Stay behind the rear pillars and outside the arc of the lifting glass.
   controls.minDistance=1.55;controls.maxDistance=12
   const top=document.querySelector('header').getBoundingClientRect().bottom
   const bottom=portrait?$('tools').getBoundingClientRect().top:nav.getBoundingClientRect().top
   camera.fov=Math.min(88,Math.max(38,2*Math.atan(1.58/(4*camera.aspect))*180/Math.PI))
   camera.setViewOffset(w,h,0,(h-top-bottom)*.5,w,h)
   camera.position.copy(controls.target).addScaledVector(new V(-1,.115,-.3).normalize(),Math.max(3.75,1.58/Math.tan(camera.fov*Math.PI/360)*h/Math.max(130,bottom-top)))
   controls.update()
 }else if(key==='detail'){
   const bottom=portrait?$('tools').getBoundingClientRect().top:nav.getBoundingClientRect().top
   const top=document.querySelector('header').getBoundingClientRect().bottom
   camera.fov=35
   camera.setViewOffset(w,h,portrait?0:.025*w,(h-bottom-top)*.5,w,h)
   controls.target.set(2.13,.685,-.648)
   controls.minDistance=.43;controls.maxDistance=10
   const size=Math.max(.73/(camera.aspect*(portrait?.90:.75)),.48*h/(bottom-top))
   camera.position.copy(controls.target).addScaledVector(new V(x,y,z).normalize(),size/.63)
   controls.update()
 }else{
 const top=document.querySelector('header').getBoundingClientRect().bottom,bottom=Math.min(nav.getBoundingClientRect().top,portrait?$('tools').getBoundingClientRect().top:h)
 const maxH=Math.max(.34,(bottom-top)/h-(portrait?0:.055)),maxW=portrait?.929:w<=980?.80:.806
 camera.fov=portrait?38:26
 const dir=new V(x,y,z).normalize()
 controls.target.copy(origin)
 // Enclose the rear corners plus the 90 mm near plane at every angle.
 controls.minDistance=goal?3.35:2.68
 orbit={points:goal?openProbes:probes,maxW,maxH,targetX:w*(portrait?.5:.49),targetY:(top+bottom)*.5-(portrait?0:7)}
 fitOrbit(dir,1)
 controls.update()
 return
 }
 baseDistance=camera.position.distanceTo(controls.target);baseFov=camera.fov
 baseX=camera.view?.enabled?camera.view.offsetX:0
 baseY=camera.view?.enabled?camera.view.offsetY:0
 layout()}
 function zoom(amount){
 if(inside){camera.fov=T.MathUtils.clamp(camera.fov*amount,mode==='gauges'?baseFov*.25:30,103);camera.updateProjectionMatrix()}
 else{camera.position.sub(controls.target).multiplyScalar(amount).add(controls.target);controls.update()}
 schedule()}
 controls.addEventListener('change',()=>{
   if(orbit){
     const direction=camera.position.clone().sub(origin),radius=direction.length()
     if(Math.abs(radius-orbit.radius)>1e-6){
       orbit.scale=radius/baseDistance;orbit.radius=radius
     }
     if(direction.normalize().distanceToSquared(orbit.dir)>1e-12)fitOrbit(direction,orbit.scale)
   }
   schedule()
 })
 function manualOrbit(){
   setSpin(false)
   for(const b of nav.children)b.setAttribute('aria-pressed','false')
 }
 controls.addEventListener('start',manualOrbit)
 for(const [key,[text]] of Object.entries(presets)){
 const b=document.createElement('button');b.dataset.key=key;b.textContent=text;b.onclick=()=>select(key);nav.append(b)}
 $('spin').onclick=()=>{if(inside||mode==='detail'||mode==='boot')select('front3q');setSpin(!spin)}
 $('plus').onclick=()=>zoom(.83);$('minus').onclick=()=>zoom(1.2)
 $('home').onclick=reset
 canvas.addEventListener('dblclick',()=>select(mode))
 let touch=new Map()
 canvas.addEventListener('pointerdown',e=>{if(inside){touch.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture(e.pointerId)}})
 canvas.addEventListener('pointermove',e=>{
 if(!inside||!touch.has(e.pointerId))return
 const [x,y]=touch.get(e.pointerId)
 if(touch.size===1){look[0]+=(x-e.clientX)*.004;look[1]=T.MathUtils.clamp(look[1]+(e.clientY-y)*.003,-.91,1.35);lookAt()}
 else{const [a,b]=[...touch].find(([id])=>id!==e.pointerId)[1]
 zoom(Math.hypot(a-x,b-y)/Math.max(1,Math.hypot(a-e.clientX,b-e.clientY)))}
 touch.set(e.pointerId,[e.clientX,e.clientY])})
 for(const key of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(key,e=>touch.delete(e.pointerId))
 canvas.addEventListener('wheel',e=>{if(inside){e.preventDefault();zoom(e.deltaY>0?1.09:.915)}},{passive:false})
 window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey)return
 if(e.target.isContentEditable||e.target.matches?.('input,select,textarea'))return
 if(/^[0-9]$/.test(e.key))select(Object.keys(presets)[(+e.key+9)%10])
 else if(e.key.toLowerCase()==='t')$('hatch').click()
 else if(e.key.toLowerCase()==='c')$('cargo').click()
 else if(e.key==='Escape')select('front3q')
 else if(e.key==='+'||e.key==='=')zoom(.85)
 else if(e.key==='-')zoom(1.16)
 else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){const n=e.key==='ArrowRight'?1:-1
 if(inside){look[0]+=n*.12;lookAt()}else{manualOrbit();camera.position.sub(controls.target).applyAxisAngle(camera.up,.12*n).add(controls.target);controls.update()}}
 })
 function resize(){
   const previous=mode,wasSpinning=spin,lookBefore=look
   const direction=camera.position.clone().sub(controls.target)
   const scale=inside?camera.fov/baseFov:orbit?.scale??direction.length()/baseDistance
   const preserve=wall&&(wasSpinning||!nav.querySelector('[aria-pressed="true"]')||Math.abs(scale-1)>.001)
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.75))
   renderer.setSize(innerWidth,innerHeight,false);select(previous,false)
   if(!wall)return
   if(inside){look=lookBefore;lookAt();zoom(scale)}
   else if(preserve){
     if(orbit)fitOrbit(direction.normalize(),scale)
     else camera.position.copy(controls.target).addScaledVector(direction.normalize(),baseDistance*scale)
     controls.update()
     for(const b of nav.children)b.setAttribute('aria-pressed','false')
     if(wasSpinning)setSpin(true)
   }
 }
 window.addEventListener('resize',resize)
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();setSpin(false);cancelAnimationFrame(frame);frame=0;document.body.dataset.state='lost';$('err').textContent=lang==='pl'?'Utracono połączenie z WebGL.':'WebGL context lost.'})
 canvas.addEventListener('webglcontextrestored',()=>{$('err').textContent='';makeReflections();document.body.dataset.state='restoring';wall=0;schedule()})
 language(lang)
 apply();mode=query.get('view')||'front3q';resize()
 if(['delivery','return','winter'].includes(query.get('preset')))preset(query.get('preset'))
 // Publish the ready flag only after the first draw, even in a background tab.
 cancelAnimationFrame(frame)
 draw(performance.now())
 if(query.has('debug'))window.mondeo={camera,controls,car,select,lights,scene,renderer,settings,options,get info(){return {wall,mode,lit,inside,spin,lamps,phase,period:live.period,weather:live.weather,moving:wx.moving,hatch,cargo,surface,fov:camera.fov,position:camera.position.toArray(),triangles:renderer.info.render.triangles}}}
}
try{show()}catch(e){document.body.dataset.state='error';$('busy').textContent='';$('err').textContent=lang==='pl'?'Otwórz stronę w przeglądarce z WebGL 2.':'Please use a browser with WebGL 2.';throw e}
