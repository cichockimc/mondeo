import * as T from 'three';

// Selection and flash phase are separate. A hazard blink must never clear a
// steady brake lamp, reverse bulb, rear fog light or the driver's displays.
export function lampState({beam,signal,fog,rearFog=false,brake,reverse,period,weather},phase=true) {
  const dim=period==='night'||period==='dusk';
  const auto=dim||['fog','rain','snow'].includes(weather);
  const active=beam==='auto'?(auto?'low':'drl'):beam;
  const high=active==='high',low=high||active==='low';
  return {high,low,park:low||active==='park'||fog,drl:active==='drl'&&!fog,
    fog,rearFog:fog&&rearFog,brake,reverse,
    left:phase&&(signal==='hazard'||signal==='left'),
    right:phase&&(signal==='hazard'||signal==='right')};
}
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const texture=(w,h,pixel)=>{
  const data=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=pixel((x+.5)/w,(y+.5)/h);
    data.set(typeof a==='number'?[255,255,255,Math.round(255*clamp(a))]:a,(y*w+x)*4);
  }
  const map=new T.DataTexture(data,w,h);
  map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
  return map;
};
// A ground plane is rotated -90° about X. Increasing v therefore points
// towards the driver's side (-Z). Dipped beams reach farther to the right.
function footprint(kind) {
  const high=kind==='high',fog=kind==='fog';
  return texture(160,128,(x,v)=>{
    const z=v*2-1,cut=high?1:fog?.94:.79-.097*Math.tanh(6*z);
    const spread=(fog?.41:.2)+(.69*x);
    return Math.exp(-2.8*(z/spread)**2-2.35*x*x)*smooth(x/.19)*smooth((cut-x)/(high?.34:.15));
  });
}
function numberPlateMap() {
  return texture(128,32,(u,v)=>{
    const z=(u-.5)*.520,d=1-v,width=.049+.092*d;
    const shape=x=>Math.exp(-(((z-x)/width)**2));
    const lum=(.065+.91*(shape(-.15)+shape(.15))/(1+4.7*d))*(u<.09?.16:1);
    const a=Math.round(255*clamp(lum));return [a,a,a,255];
  });
}
export function makeLighting(car,scene){
  const effects=new T.Group();effects.name='Light_effects';scene.add(effects);
  const lid=car.getObjectByName('Liftback panel')||car;
  const hinge=car.getObjectByName('Liftback hinge');
  const halos=[],pools=[],lamps=[],cluster=[],plateLights=[],courtesy=[];
  const radial=texture(128,128,(u,v)=>{
    const d=4*((u-.5)**2+(v-.5)**2);
    return (.64*Math.exp(-112*d)+.29*Math.exp(-21*d)+.14*Math.exp(-4.1*d))*smooth((1-d)*2.5);
  });
  const spill=texture(96,96,(u,v)=>Math.exp(-14*((u-.5)**2+(v-.5)**2))*smooth(v*6)*smooth((1-v)*6)*smooth(u*6)*smooth((1-u)*6));
  const beam={low:footprint('low'),high:footprint('high'),fog:footprint('fog')};
  const common={transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending};
  function pool(key,x,z,w,d,color,alpha,moving=false){
    const plane=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({...common,map:beam[key]||spill,color}));
    plane.rotation.x=-Math.PI*.5;plane.position.set(x,.002,z);
    plane.name='Light_pool';plane.renderOrder=2;plane.visible=false;
    effects.add(plane);pools.push({plane,key,alpha,moving});
  }
  function glow(key,x,y,z,size,color,strength,axis,moving=false,strip=false){
    const sprite=new T.Sprite(new T.SpriteMaterial({...common,map:radial,color}));
    sprite.name=strip?'Stop_glow':'Glow_'+key;
    sprite.scale.set(size,strip?.19:size,1);
    sprite.renderOrder=5;sprite.visible=false;effects.add(sprite);
    halos.push({sprite,key,position:new T.Vector3(x,y,z),axis:new T.Vector3(...axis).normalize(),moving,strength,strip});
  }
  // Lens locations were measured on the Mondeo shell, including the side
  // repeaters. Low and high beam use different reflector bowls.
  for(let s of [-1,1]){
    const turn=s<0?'left':'right';
    const front=[1,0,s*.19],back=[-1,0,s*.33];
    pool('low',7.36,s*.72,10.1,4.67,0xffe5bc,.49);
    pool('high',8.53,s*.62,12.55,5.35,0xffefd2,.48);
    pool('fog',4.79,s*1.04,5.34,5.05,0xffd699,.41);
    pool(turn,2.27,s*.965,1.85,1.42,0xff820c,.37);
    glow('park',2.316,.590,s*.487,.175,0xffdea5,.36,front);
    glow('drl',2.164,.689,s*.701,.324,0xffdea8,.56,front);
    glow('low',2.164,.689,s*.701,.595,0xffeaba,.95,front);
    glow('high',2.273,.644,s*.536,.89,0xffefd5,1.04,front);
    glow('fog',2.218,.335,s*.661,.408,0xffd599,.72,front);
    glow(turn,1.973,.709,s*.861,.3,0xff950c,.97,[.76,0,s*.63]);
    glow(turn,0.998,.815,s*.931,.144,0xff940c,.82,[.1,0,s]);
    // The outer brake/indicator units stay on the quarter panels.
    pool('park',-2.54,s*.675,1.76,1.34,0xff0704,.13);
    pool('brake',-2.84,s*.713,2.28,1.56,0xff0402,.5);
    pool(turn,-2.68,s*.833,1.85,1.17,0xff7900,.44);
    glow('park',-2.374,.891,s*.665,.254,0xff0603,.16,back);
    glow('park',-2.41,.892,s*.452,.246,0xff0402,.14,back,true);
    glow('brake',-2.357,.894,s*.706,.4,0xff0301,.77,back);
    glow(turn,-2.335,.957,s*.702,.241,0xff8804,.91,back);
    // Two lights in the painted projection over the Polish rear plate.
    const lamp=new T.Mesh(new T.BoxGeometry(.021,.004,.068),
      new T.MeshStandardMaterial({name:'Plate_lamp',color:0x79766b,emissive:0xffd697,emissiveIntensity:0}));
    lamp.visible=false;lamp.name='Plate_light';effects.add(lamp);
    plateLights.push({lamp,position:new T.Vector3(-2.365,.852,s*.15)});
    // Both tailgate connectors (C4LS35/36) carry reverse and rear fog.
    // The illuminated footprints overlap in the middle of the road.
    pool('reverse',-3.43,s*.528,3.85,2.03,0xffeed2,.34,true);
    pool('rearFog',-2.93,s*.509,2.59,1.35,0xff0401,.50,true);
    glow('reverse',-2.4,.953,s*.529,.33,0xffedcf,.81,[-1,0,s*.12],true);
    glow('rearFog',-2.416,.9,s*.509,.415,0xff0401,.92,[-1,0,s*.1],true);
  }
  glow('brake',-2.368,1.061,0,.578,0xff0301,.36,[-1,0,0],true,true);

  const position=l=>l.park?.57:0;
  const levels={
    postojowe:l=>l.park?2.5:0,
    // Reduced-output dipped filament replicates the fleet DRL setting.
    mijania:l=>l.low?3.8:l.drl?1.01:0,
    drogowe:l=>l.high?5.4:0,
    halogeny:l=>l.fog?3.85:0,
    lewy:l=>l.left?3.75:0,prawy:l=>l.right?3.75:0,
    tylL:l=>l.left?3.68:0,tylP:l=>l.right?3.68:0,
    pozycyjne:position,
    stop:l=>l.brake?2.78:position(l),
    trzeci:l=>l.brake?2.66:0,
    cofania:l=>l.reverse?4:0,
    mgla:l=>l.rearFog?3.88:position(l),
    'diesel cluster':l=>l.park?1.12:.48,
    '6000CD and EATC':l=>l.park?1.42:.62
  };
  const seen=new Set();
  car.traverse(o=>{
    if(!o.isMesh)return;
    let m=o.material;
    if(o.name==='PL 2006'&&o.parent?.parent?.userData?.onLid){
      // The die is shared, so clone only the rear white sheet.
      m=o.material=m.clone();m.name='Tablica tylna';
      m.emissive.setHex(0xffdda8);m.emissiveMap=numberPlateMap();m.emissiveIntensity=0;
      lamps.push({m,level:l=>l.park?1.68:0});
    }
    if(seen.has(m))return;
    seen.add(m);
    if(m.name==='Lampka')courtesy.push(m);
    if(!levels[m.name])return;
    if(['pozycyjne','trzeci','stop','mgla'].includes(m.name))m.emissive.setHex(0xff0100);
    lamps.push({m,level:levels[m.name]});
  });

  // Indicator arrows and a blue high-beam symbol on the actual inclined
  // instrument plane. Keep overlays out of the exported static body.
  function indicator(name,key,z,y,points,color){
    const shape=new T.Shape(points.map(([u,v])=>new T.Vector2(u*.001,v*.001)));
    const m=new T.MeshStandardMaterial({name,color:0x000000,emissive:color,emissiveIntensity:0,side:T.DoubleSide});
    const mesh=new T.Mesh(new T.ShapeGeometry(shape),m);
    mesh.name=name;mesh.visible=false;mesh.rotation.order='YXZ';
    mesh.rotation.set(-.22,-Math.PI/2,0);
    mesh.position.set(.4777+Math.sin(.22)*y,.8132+Math.cos(.22)*y,-.375+z);
    effects.add(mesh);cluster.push({mesh,key});
  }
  for(let s of [-1,1]){
    const points=[[-7,-2],[0,-2],[0,-5],[7,0],[0,5],[0,2],[-7,2]].map(([u,v])=>[u*s,v]);
    indicator(s<0?'DashTurn_L':'DashTurn_R',s<0?'left':'right',s*.038,.047,points,0x24ff6c);
  }
  indicator('Dash_high','high',.003,.031,[[-3,-5],[-3,5],[1,5],[4,4],[5,2],[5,-2],[4,-4],[1,-5]],0x267eff);
  for(let j=-1;j<=1;j++)indicator('Dash_high','high',-.0045,.031+j*.0032,[[-3,-.62],[3,-.62],[3,.62],[-3,.62]],0x267eff);

  let scale=1,active={};
  function apply(state,phase=true){
    active=lampState(state,phase);
    const dim=state.period==='night'||state.period==='dusk';
    scale=state.period==='night'?1:dim?.77:.43;
    for(const {m,level} of lamps)m.emissiveIntensity=level(active);
    for(const {mesh,key} of cluster){
      mesh.visible=!!active[key];mesh.material.emissiveIntensity=mesh.visible?2.13:0;
    }
    for(const entry of pools){
      const {plane,key,alpha}=entry;
      plane.visible=!!active[key];
      entry.power=alpha*(dim?1:state.period==='studio'?.24:.3)*(state.wet?1.09:1);
      plane.material.opacity=entry.power;
    }
    for(const {lamp} of plateLights){
      lamp.visible=!!active.park;lamp.material.emissiveIntensity=lamp.visible?2.3:0;
    }
    return active;
  }
  const axis=new T.Vector3(),view=new T.Vector3(),q=new T.Quaternion();
  function aim(camera,inside){
    car.updateWorldMatrix(true,false);
    lid.updateWorldMatrix(true,false);
    const pivot=lid.matrixWorld;
    q.setFromRotationMatrix(pivot);
    const tilt=Math.abs(hinge?.rotation.z||0);
    const groundFactor=Math.cos(tilt)**4;
    for(const m of courtesy)m.emissiveIntensity=1.8*smooth(tilt/.25);
    for(const {lamp,position} of plateLights){
      lamp.position.copy(position).applyMatrix4(pivot);lamp.quaternion.copy(q);
    }
    for(const entry of pools)if(entry.moving)entry.plane.material.opacity=entry.power*groundFactor;
    for(const h of halos){
      const {sprite,key,position,moving,strength}=h;
      sprite.visible=!inside&&!!active[key];
      if(!sprite.visible)continue;
      const matrix=moving?pivot:car.matrixWorld;
      sprite.position.copy(position).applyMatrix4(matrix);
      axis.copy(h.axis).transformDirection(matrix);
      view.subVectors(camera.position,sprite.position).normalize();
      const dot=axis.dot(view);
      const farSide=position.z*camera.position.z<0;
      const visibility=smooth((dot-(farSide?.25:.055))/(farSide?.67:.8));
      sprite.material.opacity=visibility*scale*strength;
      if(sprite.material.opacity<.004)sprite.visible=false;
      if(h.strip)sprite.scale.x=.738*visibility;
    }
  }
  return {apply,aim};
}
