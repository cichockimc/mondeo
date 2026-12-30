import * as T from 'three'

// Riverside panorama. Coordinates below are in radians around world Y.
// Generate the skyline once per change of natural light, including a
// smaller second face on each tower to catch the colour of the western sky.
function warsawCity(texture, period) {
  const ctx=texture.image.getContext('2d'), w=4096, h=208
  const night=period==='night', day=period==='day'
  const rng=seed=>()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
  const rand=rng(318), lit=rng(502)
  const rect=(x,y,b,t,c)=>{ctx.fillStyle=c;ctx.fillRect(x,h-y-t,b,t)}
  ctx.clearRect(0,0,w,h)
  const front=night?'#1a273c':day?'#758898':'#545771'
  const edge=night?'#33455b':day?'#bbc6cf':'#ab8488'
  const shore=night?'#15202e':day?'#556868':'#383b51'
  for(let layer=0;layer<2;layer++){
    for(let x=0;x<w;){
      const a=x*2*Math.PI/w
      const core=Math.exp(-Math.pow((a-2.61)*4,2))
      const density=.5+.24*Math.sin(5*a)+.25*Math.cos(11*a)
      let height=(.3+rand()**1.5)*(6+25*core+14*density)*(layer ? .75 : 1)
      if(layer&&rand()<.17)height+=8
      const width=3+Math.floor(rand()*8)
      ctx.globalAlpha=layer?1:.67
      rect(x,0,width,height,front)
      rect(x,0,width*.26,height,edge)
      rect(x+1,height-1,width*.6,2,front)
      if(height>16&&rand()<.25)rect(x+1,height,.7,4,front)
      for(let j=1;j<height-1;j+=2){
        if(day){rect(x+.5,j,width-1,.55,'#bbc9d5');continue}
        for(let i=1;i<width-1;i+=2)if(lit()<.42)
          rect(x+i,j,1.15,.97,lit()>.75?'#ffe09f':'#b1b6c8')
      }
      x+=width*(.76+rand()*.5)
    }
  }
  // A stylised Warsaw skyline seen across the Vistula.
  const x=2.66*w/(Math.PI*2)
  function ellipse(x,y,a,b,color) {
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,h-y,a,b,0,0,2*Math.PI);ctx.fill()
  }
  function line(x,y,X,Y,t,c){
    ctx.strokeStyle=c;ctx.lineWidth=t;ctx.beginPath();ctx.moveTo(x,h-y);ctx.lineTo(X,h-Y);ctx.stroke()
  }
  const sandstone=night?'#8d7468':day?'#bdb4a3':'#c28364',warm=day?'#695f59':'#ffdc9c'
  function tier(hh,width,base){
   rect(x-width/2,base,width,hh,sandstone);rect(x-width/2,base,width*.22,hh,front)
   rect(x-width/2-1,hh+base,width+2,1.1,edge)
   for(let j=base+1;j<base+hh-1;j+=3)for(let i=x-width/2+1;i<x+width/2-1;i+=2.4)
    rect(i,j,.98,1.75,(!day&&lit()<.44)?warm:front)
  }
  tier(21,68,2);tier(12,44,23);tier(27,23,35);tier(6,18,62);tier(10,13,68)
  for(let s of [-1,1])for(let p of [10,5]){rect(x+s*p-1,p===10?61:76,2,6,sandstone);line(x+s*p,p===10?67:82,x+s*p,p===10?71:85,1,edge)}
  ellipse(x+1,73,3.2,3.2,warm);line(x+1,73,x+1,75,.7,front);line(x+1,73,x+3,72,.7,front)
  rect(x-3,78,6,6,sandstone);rect(x-1.5,84,3,7,front);rect(x-.6,91,1.2,14,front)
  if(!day)ellipse(x,105,1.2,1.2,'#ff7848')
  // Cable-stayed bridge, roadway and street lamps.
  const mast=x-287, steel=day?'#d1d8de':'#777d92'
  for(let s of [-1,1]){
    line(mast+s*11,0,mast,72,3,steel)
    for(let j=0;j<12;j++)line(mast,70-j*2.25,mast+s*(120-8.4*j),12,.85,day?edge:'#b0a6aa')
  }
  rect(mast-230,9,425,4,steel);rect(mast-230,9,425,1,front)
  for(let q=-218;q<187;q+=24){
   rect(mast+q,13,1,5,front);if(!day)ellipse(mast+q,18,1.6,.86,'#fec989')
   if((q+218)%72===0)rect(mast+q,0,4,11,front)
  }
  rect(0,0,w,4,shore)
  for(let i=0;i<2000;i++){
    const x=rand()*w
    ellipse(x,3,2+rand()*3,rand()*3,shore)
    if(!day)rect(x,1+lit()*2,1.6,1.1,lit()>.4?'#ffe0ad':'#b8d3ff')
  }
  texture.needsUpdate=true
}

const riverShader = `
  varying vec3 v;
  uniform sampler2D city;
  uniform float storm, snow, mist, wet, dark, sunset;
  uniform vec3 zenith, horizon, asphalt;
  float hash(vec2 p) {
    vec3 n=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    n+=dot(n,n.yzx+33.33);
    return fract((n.x+n.y)*n.z);
  }
  float noise(vec2 p) {
    vec2 q=fract(p),i=floor(p);
    q=q*q*(3.-2.*q);
    return mix(mix(hash(i),hash(i+vec2(1,0)),q.x),
               mix(hash(i+vec2(0,1)),hash(i+vec2(1)),q.x),q.y);
  }
  vec3 skyline(float u, float y) {
    vec4 town=texture2D(city,vec2(u,clamp(.0024+y*5.75,.0024,.999)));
    return mix(horizon,town.rgb,town.a);
  }
  void main() {
    vec3 dir=normalize(v);
    float u=atan(dir.z,dir.x)*.15915494;
    vec3 grey=mix(horizon,zenith,.43);
    grey=mix(grey,vec3(dot(grey,vec3(.33))),storm*.61);
    float key=max(0.,dot(dir,normalize(vec3(-.69,.13,.72))));
    vec3 color;
    #ifdef PAVEMENT
      vec2 p=v.xz+cameraPosition.xz;
      float dist=length(p);
      if(dist>14.)discard;
      float coarse=noise(p*3.5),grain=noise(p*187.)-.5;
      float variation=noise(p*.75)+.46*noise(p*2.2)+.2*coarse;
      // Almost erased parking paint and the scored edge of the promenade.
      float lineDist=abs(mod(p.y,3.3)-1.65);
      float stripe=(1.-smoothstep(.036,.05,lineDist))*step(abs(p.x),3.15);
      stripe*=smoothstep(-.24,.24,grain+coarse-.3);
      float curb=smoothstep(13.42,13.48,dist);
      float joint=1.-smoothstep(.003,.013,abs(fract(p.x*.17+.24)-.5));
      float patina=1.+.075*(variation-.85)+grain*.23;
      color=asphalt*patina*(1.-.19*joint+.34*stripe+.36*curb);
      color+=.05*asphalt*noise(p*39.);
      float ice=smoothstep(.4,.72,variation+.12*grain)*snow;
      ice*=smoothstep(.8,1.35,abs(p.y))*.77+.17;
      color=mix(color,mix(horizon,vec3(.84,.88,.92),.28),ice);
      // Stretched reflections over rough asphalt rather than a perfect mirror.
      if(wet>.0){
        float puddle=smoothstep(.43,.95,variation+grain*.12);
        float rough=grain*.003+(coarse-.5)*.006;
        float incidence=pow(1.-abs(dir.y),2.);
        vec3 bounce=skyline(u+rough,abs(dir.y)*.066+rough);
        bounce=mix(horizon,bounce,.6);
        color=mix(color*.72,bounce,incidence*(.16+.49*puddle));
        color+=vec3(1.,.77,.47)*pow(key,17.)*incidence*(.08+.16*sunset)*puddle;
      }
      color=mix(color,grey,clamp((length(v)-4.)*.035*mist,0.,.6));
    #else
      float height=dir.y+.014;
      float alt=max(height,0.);
      vec2 cloud=dir.xz/(.16+alt);
      float n=.59*noise(cloud*2.)+.27*noise(cloud*5.)+.14*noise(cloud*16.);
      vec3 sky=mix(horizon,zenith,smoothstep(-.045,.44,sqrt(alt)*.84));
      sky+=vec3(1.,.68,.46)*pow(key,36.)*(.07+.17*sunset);
      sky=mix(sky,mix(horizon,vec3(.98),.45),smoothstep(.41,.83,n)*.32*(1.-dark));
      sky=mix(sky,grey*(.87+.23*n),storm*.77);
      if(height<0.){
        float t=(cameraPosition.y+1.)/(.015-height);
        vec2 p=dir.xz*18.+vec2(t*.88)+cameraPosition.xz;
        float ripple=noise(p)*.5+noise(p*2.4)*.3+noise(p*.28)*.2-.5;
        float nearBank=smoothstep(0.,.114,-height);
        vec3 reflected=skyline(u+.004*ripple,abs(height)*.65+.018*ripple);
        vec3 water=mix(horizon*vec3(.53,.70,.79),zenith*.82,nearBank*.68);
        color=mix(water,reflected,.5+dark*.18)*(1.-.15*nearBank);
        color+=ripple*vec3(.17,.18,.19)*(.94-dark*.47);
        color+=pow(key,30.)*vec3(.145,.09,.045)*sunset*(1.-storm);
        color=mix(color,grey*.83,storm*.38);
      }else{
        vec4 buildings=texture2D(city,vec2(u,clamp(.0024+height*5.75,.0024,.999)));
        color=mix(sky,buildings.rgb,buildings.a*(.86-.17*storm));
      }
      color=mix(color,grey,mist*.8);
    #endif
    gl_FragColor=vec4(color,1.);
  }
`

// Billboarding is unnecessary for streaks. Sampling in world space keeps
// the cabin dry and prevents following a drop as the camera orbits.
function precipitation(flakes) {
  const count=flakes?1050:1650, points=[]
  for(let i=0;i<count;i++){
    const x=Math.random()*20-10, z=Math.random()*20-10
    if(Math.abs(x)<2.9&&Math.abs(z)<1.15)continue
    const y=Math.random()*7
    points.push(x,y,z)
    if(!flakes)points.push(x,y+.133,z)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  const material=new T.ShaderMaterial({
    uniforms:{time:{value:0}}, transparent:true,depthWrite:false,
    vertexShader:`
      uniform float time;
      varying float alpha;
      void main(){
        vec3 p=position;
        float id=fract(p.z*137.9);
        p.y=mod(p.y-time*(.76+.41*id)${flakes?'':'-(gl_VertexID%2==1?.133:0.)'},7.)${flakes?'':'+(gl_VertexID%2==1?.133:0.)'};
        ${flakes?'p.x+=sin(time*1.65+id*11.)*.18;':'p.x-=.25*p.y;'}
        vec4 eye=modelViewMatrix*vec4(p,1.);
        alpha=smoothstep(.38,1.7,-eye.z)*(1.-smoothstep(7.,19.,-eye.z))*(.45+id*.55);
        gl_PointSize=clamp(16./max(.1,-eye.z),1.,6.);
        gl_Position=projectionMatrix*eye;
      }
    `,
    fragmentShader:`
      varying float alpha;
      void main(){
        float k=${flakes?'0.8*(1.-smoothstep(.18,.5,length(gl_PointCoord-.5)))':'0.27'};
        gl_FragColor=vec4(.84,.90,.98,k*alpha);
      }
    `
  })
  const object=flakes?new T.Points(geometry,material):new T.LineSegments(geometry,material)
  object.frustumCulled=false
  return object
}

export function makeAtmosphere({scene,sun,fill,hemi}) {
  const group=new T.Group()
  group.visible=false
  scene.add(group)
  const original=[sun,fill,hemi].map(l=>[l.color.clone(),l.intensity,l.position.clone()])
  const base=hemi.groundColor.clone(),ibl=scene.environmentIntensity
  const styles={
    day:[[.26,.53,.76],[.84,.89,.9],[.389,.408,.43],0xfff3db,2.05,1.06,.82,1.07],
    dusk:[[.18,.26,.49],[.92,.565,.39],[.266,.277,.34],0xffb17b,1.51,.83,.44,.74],
    night:[[.016,.031,.079],[.178,.243,.334],[.088,.108,.15],0xbad7ff,.77,.47,.26,.50]
  }
  const u={}
  for(const key of ['storm','snow','mist','wet','dark','sunset'])u[key]={value:0}
  for(const key of ['zenith','horizon','asphalt'])u[key]={value:new T.Vector3()}
  let drops, flakes, lastPeriod
  function init(){
    const c=document.createElement('canvas');c.width=4096;c.height=208
    const city=new T.CanvasTexture(c)
    city.wrapS=T.RepeatWrapping
    u.city={value:city}
    const sky=new T.Mesh(new T.SphereGeometry(1,36,20),new T.ShaderMaterial({
      uniforms:u,side:T.BackSide,depthWrite:false,fragmentShader:riverShader,
      vertexShader:`
        varying vec3 v;
        void main(){
          v=position;
          vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
          gl_Position=p.xyww;
        }
      `
    }))
    sky.frustumCulled=false
    const ground=new T.Mesh(new T.PlaneGeometry(28,28),new T.ShaderMaterial({
      uniforms:u,defines:{PAVEMENT:1},fragmentShader:riverShader,
      vertexShader:`
        varying vec3 v;
        void main(){
          vec4 world=modelMatrix*vec4(position,1.);
          v=world.xyz-cameraPosition;
          gl_Position=projectionMatrix*viewMatrix*world;
        }
      `
    }))
    ground.rotation.x=-Math.PI/2
    ground.position.y=-.008
    group.add(sky,ground)
    drops=precipitation(false);flakes=precipitation(true)
    group.add(drops,flakes)
  }
  function apply({period,weather='clear',wet=false,rain=false}){
    group.visible=period!=='studio'
    if(!group.visible){
      for(const [i,l] of [sun,fill,hemi].entries()){
        const [color,power,pos]=original[i]
        l.color.copy(color);l.intensity=power;l.position.copy(pos)
      }
      hemi.groundColor.copy(base)
      scene.environmentIntensity=ibl
      return
    }
    if(!drops)init()
    if(lastPeriod!==period){warsawCity(u.city.value,period);lastPeriod=period}
    const snow=weather==='snow', fog=weather==='fog', cloud=weather==='cloud'
    const storm=fog||rain||snow?1:cloud ? .83 : 0
    const [top,haze,paving,key,power,back,ambient,brightness]=styles[period]||styles.day
    const dark=period==='night', dusk=period==='dusk'
    hemi.color.setHex(dark?0xacc9ff:0xe7efff)
    sun.color.setHex(key).lerp(hemi.color,storm*.62)
    sun.intensity=power*(1-storm*.52)
    sun.position.set(-5,dusk?2:6,5)
    fill.color.setHex(dark?0xffcfaa:0xc2d9ff);fill.intensity=back
    fill.position.set(3.8,3,-4.4)
    hemi.groundColor.setHex(0x9699a3);hemi.intensity=ambient*(1+storm*.3)
    scene.environmentIntensity=brightness
    u.zenith.value.fromArray(top);u.horizon.value.fromArray(haze);u.asphalt.value.fromArray(paving)
    u.wet.value=+wet;u.snow.value=+snow;u.mist.value=fog ? 1 : rain ? .24 : snow ? .4 : 0
    u.dark.value=+dark;u.sunset.value=+dusk;u.storm.value=storm
    drops.visible=false;flakes.visible=snow
  }
  function tick(time){
    if(!group.visible)return
    if(drops.visible)drops.material.uniforms.time.value=time*.006
    if(flakes.visible)flakes.material.uniforms.time.value=time*.001
  }
  return {apply,tick}
}
