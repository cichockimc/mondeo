// Mk4 pre-facelift, left-hand drive. Work in dashboard coordinates:
// +x passenger, +y up, +z towards the back of the car, in metres.
import * as T from 'three';

import {canopy} from './exterior.js';

const PI=Math.PI, v=(...p)=>new T.Vector3(...p);
const material=(color,roughness=.68,metalness=0,opts={}) =>
  new T.MeshStandardMaterial({color,roughness,metalness,...opts});
function texture(w,h,draw) {
  if(typeof document==='undefined') return null;
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);
  t.colorSpace=T.SRGBColorSpace; t.anisotropy=4;
  return t;
}
function label(ctx,str,x,y,size,color='#eef0ee',font='Arial',weight='normal') {
  ctx.font=weight+' '+size+'px '+font;
  ctx.fillStyle=color; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(str,x,y);
}
function rect(ctx,x,y,w,h,r,col,border,stroke=1) {
  ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fillStyle=col; ctx.fill();
  if(border) {ctx.strokeStyle=border;ctx.lineWidth=stroke;ctx.stroke();}
}
function line(ctx,x,y,X,Y,col,w) {
  ctx.beginPath(); ctx.moveTo(x,y);ctx.lineTo(X,Y);
  ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();
}
// The model has one active set of instruments. Keep the painted faces and
// mesh materials intact when time or the outside temperature changes.
let displays;
const clock=new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export const warsawTime=(now=Date.now())=>clock.format(now);
function tripHeader(c,time,temperature){
  c.fillStyle='#710c0a';c.fillRect(599,226,202,39);
  label(c,temperature+' °C',648,246,25,'#ff7763','monospace');
  label(c,time,751,246,25,'#ff7763','monospace');
}
function tunerLCD(c,time){
  rect(c,201,180,438,52,5,'#271714','#535457',6);
  label(c,'FM1  TROJKA',331,206,29,'#ff633c','monospace','bold');
  label(c,time,565,206,29,'#ff633c','monospace','bold');
}
// BA7 mid-series cluster. Keep the steady warning lamps on the dial texture.
// Flashing turn indicators stay on the separate meshes in lighting.mjs.
function warningLamps(c,ice,lights){
  c.save();
  c.lineWidth=3.5;c.lineCap='round';c.lineJoin='round';
  const draw=(path,x,y,color,flip=1)=>{
    c.save();c.translate(x,y);c.scale(flip,1);c.strokeStyle=color;
    c.stroke(new Path2D(path));c.restore();
  };
  const green='#47ff77',amber='#ffb428';
  const lamp='M-1 -13 C21 -14 21 14 -1 13 Q-6 1 -1 -13 Z';
  if(lights.park){
    draw(lamp+' M-9 -9 L-21 -4 M-9 -2 L-21 3 M-9 5 L-21 10 M-9 12 L-21 17',337,255,green);
  }
  const fog=lamp+' M-14 -16 C-22 -6 -5 3 -16 16';
  if(lights.fog)draw(fog+' M-8 -10 L-23 -5 M-8 -1 L-23 4 M-8 8 L-23 13',303,419,green);
  if(lights.rearFog)draw(fog+' M-8 -9 H-23 M-8 0 H-23 M-8 9 H-23',372,419,amber,-1);
  if(ice){
    c.translate(427,265);
    for(let i=0;i<6;i++){
      draw('M0 0 V-19 M-6 -13 L0 -8 L6 -13',0,0,ice==='red'?'#ff3227':amber);
      c.rotate(PI/3);
    }
  }
  c.restore();
}
export const frostIndicator=degrees=>degrees<0?'red':degrees<=4?'amber':'';
export function updateDisplays(time,temperature,lights={}){
  if(!displays)return false;
  const {cluster,radio,light}=displays;
  const degrees=Math.round(temperature);
  const tick=time!==displays.time;
  const ice=frostIndicator(degrees);
  const state=[ice,!!lights.park,!!lights.fog,!!lights.rearFog].join('/');
  const changed=state!==displays.lamps;
  if(!tick&&degrees===displays.degrees&&!changed)return false;
  const dial=cluster.image.getContext('2d');
  if(changed){
    // Redraw the printed dials only when a lamp changes, restoring the face
    // underneath each extinguished symbol without transmitting on every blink.
    gauges(dial);
    warningLamps(dial,ice,lights);
    displays.lamps=state;
  }
  tripHeader(dial,time,degrees);
  cluster.needsUpdate=true;
  if(tick){
    tunerLCD(radio.image.getContext('2d'),time);
    light.image.getContext('2d').drawImage(radio.image,204,182,432,48,204,182,432,48);
    radio.needsUpdate=light.needsUpdate=true;
  }
  displays.time=time;displays.degrees=degrees;
  return true;
}
function gauges(c) {
  c.fillStyle='#101214'; c.fillRect(0,0,1400,620);
  function dial(x,y,r,count,major,scale,needle,title) {
    const a=i=>PI*(.81+1.38*i/count);
    const p=(i,k)=>[x+r*k*Math.cos(a(i)),y+r*k*Math.sin(a(i))];
    const g=c.createRadialGradient(x,y,20,x,y,r);
    g.addColorStop(0,'#222426');g.addColorStop(.74,'#101114');g.addColorStop(.94,'#1a1b1d');g.addColorStop(1,'#090a0d');
    c.beginPath(); c.arc(x,y,r,0,2*PI); c.fillStyle=g;c.fill();
    for(let i=0;i<=count;i++) {
      const long=i%major===0;
      line(c,...p(i,long?.858:.91),...p(i,.966),'#e5eef3',long?4:2);
      if(long)label(c,String(i*scale),...p(i,.748),30);
    }
    if(scale<1){
      label(c,'rpm',x-128,y+136,16);
      label(c,'×1000',x-128,y+152,15);
    }else label(c,title,x,y-117,20);
    if(scale<1) {
      for(let i=23;i<30;i++) {
        c.beginPath();c.arc(x,y,r*.933,a(i),a(i+1)-.014);
        c.strokeStyle='#f63525';c.lineWidth=11;c.stroke();
      }
    }
    c.shadowColor='#060608';c.shadowBlur=7;
    line(c,...p(needle,-.16),...p(needle,.81),'#b50e00',10);
    line(c,...p(needle,-.16),...p(needle,.94),'#ff3f28',5);
    c.shadowBlur=0;
  }
  dial(337,337,244,30,5,.2,4.1,'rpm ×1000');
  dial(1063,337,244,52,4,5,0,'km/h');
  rect(c,580,25,240,122,55,'#252728','#656669',2);
  for(const s of [-1,1]) {
    const x=700+s*55,y=57;
    for(let i=-2;i<=2;i++) {
      const a=i*.355; line(c,x+Math.sin(a)*52,y+Math.cos(a)*52,
        x+Math.sin(a)*66,y+Math.cos(a)*66, i===2&&s<0?'#ef3528':'#e2e5e7',3);
    }
    line(c,x,y,x+(s===1?18:-4),y+54,'#ef3028',4);
    label(c,s===1?'0       1/1':'60    120',x,y+16,16);
    if(s===1){
      label(c,'½',x,y+33,13);
      c.fillStyle='#ecedee';c.fillRect(x-22,y-25,11,15);c.fillRect(x-24,y-11,15,2);
      c.fillStyle='#15181a';c.fillRect(x-20,y-23,7,6);
      c.strokeStyle='#ecedee';c.lineWidth=1.8;c.beginPath();c.moveTo(x-12,y-18);
      c.bezierCurveTo(x-4,y-18,x-11,y-11,x-6,y-11);c.lineTo(x-6,y-21);c.lineTo(x-9,y-24);c.stroke();
      c.beginPath();c.moveTo(x-2,y-22);c.lineTo(x+4,y-18);c.lineTo(x-2,y-14);c.fillStyle='#ecedee';c.fill();
    }else label(c,'°C',x,y-15,15);
  }
  rect(c,591,217,218,237,5,'#100808','#36373a',4);
  rect(c,597,223,206,225,2,'#710c0a');
  const amber='#ff7763'; const txt=(s,y,size)=>label(c,s,700,y,size,amber,'monospace');
  tripHeader(c,'--:--','--');line(c,599,267,801,267,'#d23a29',2);
  txt('Zasięg',297,22);txt('648 km',342,34);
  line(c,599,378,801,378,'#d23a29',2);
  txt('  1543 km',400,22);txt('  74.2 km',431,22);
  // Handbrake applied while parked. The column hides the area under the LCD.
  c.save();c.translate(1063,265);c.strokeStyle='#ff3928';c.lineWidth=3;
  c.beginPath();c.arc(0,0,15,0,2*PI);c.stroke();
  c.stroke(new Path2D('M-16 -15 Q-28 0 -16 15 M16 -15 Q28 0 16 15'));
  label(c,'!',0,1,25,'#ff3928','Arial','bold');c.restore();
}
// Geometry and legends share one pixel layout. Coordinates on the
// radio's artwork cover the whole central face, including the lower bin.
function consoleKeys(button){
  for(let i=0;i<3;i++)button(95+i*223,23,204,51,['▴     ▾','△','▴     ▾'][i],i===1?36:18);
  button(356,117,128,21,'⏏',15);
  for(let i=0;i<5;i++){
    button(98,148+51*i,80,47,['CD','AUX','AM/FM','TA','☎'][i],16);
    button(662,148+51*i,80,47,['CLOCK','FAD/BAL','BAS/TRE','MENU','☎'][i],14);
  }
  for(let i=0;i<3;i++){
    for(const x of [205,522]){
      button(x,263+49*i,55,39,x<300?['1','5','*'][i]:['3','7','0'][i],17);
      button(x+56,263+49*i,55,39,x<300?['2','6','9'][i]:['4','8','#'][i],17);
    }
    // Dual-zone 7S7T panel. The two outer rotaries carry AUTO and A/C.
    button(222+132*i,477,129,47,['MONO','demist','recirc'][i],19);
    button(222+132*i,612,129,47,['feet','face','screen'][i],17);
  }
  button(113,477,102,46,'fan+');button(113,527,102,43,'fan-');
  button(624,477,102,46,'ON',18);button(624,527,102,43,'OFF',18);
}
function climateIcon(c,key,x,y,ink){
  c.save();c.translate(x,y);c.strokeStyle=ink;c.fillStyle=ink;
  c.lineWidth=2.6;c.lineCap='round';c.lineJoin='round';
  const path=(...points)=>{
    c.beginPath();points.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.stroke();
  };
  const arrow=(x,y,dx,dy)=>{
    c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
    const d=Math.hypot(dx,dy);
    path([0,0],[d,0]);path([d-4,-3],[d,0],[d-4,3]);c.restore();
  };
  switch(key){
    case 'fan+':case 'fan-':
      if(key==='fan-')c.scale(.62,.62);
      for(let j=0;j<4;j++){
        c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-14,-10,14,-20,0,0);c.fill();
        c.rotate(PI/2);
      }
      break;
    case 'screen':case 'demist':
      if(key==='demist'){
        ink='#975024';label(c,'MAX',-15,0,13,ink,'Arial','bold');c.translate(17,0);
        c.strokeStyle=ink;c.scale(.77,.77);
      }
      c.beginPath();c.moveTo(-12,8);c.lineTo(-18,-9);c.quadraticCurveTo(0,-17,18,-9);
      c.lineTo(12,8);c.quadraticCurveTo(0,4,-12,8);c.stroke();
      for(const k of [-7,0,7])arrow(k,12,0,-16);break;
    case 'recirc':
      path([-21,7],[-21,0],[-13,-3],[-7,-10],[9,-10],[14,-4],[21,-2],[21,7],[-21,7]);
      c.beginPath();c.moveTo(8,3);c.bezierCurveTo(15,-6,-12,-6,-11,2);c.stroke();
      path([-15,-1],[-11,3],[-7,-1]);break;
    case 'face':case 'feet':
      c.beginPath();c.arc(9,-10,3.6,0,PI*2);c.fill();
      path([10,-3],[6,5],[-4,5],[-10,13]);path([16,-2],[11,11],[1,11]);
      if(key==='face')arrow(-16,-5,18,2);else arrow(-16,-10,9,12);break;
    default:c.restore();return false;
  }
  c.restore();return true;
}
function radio(c) {
  const paint=c.createLinearGradient(0,0,840,0);
  for(const [k,color] of [[0,'#686970'],[.04,'#b4b6b7'],[.13,'#999c9f'],[.6,'#a8aaac'],[.96,'#919598'],[1,'#626369']])paint.addColorStop(k,color);
  c.fillStyle=paint;c.fillRect(0,0,840,980);
  for(const x of [32,808])line(c,x,22,x,698,'#66686b',3);
  rect(c,75,14,690,73,21,'#35373a','#d1d2d3',5);
  rect(c,64,100,712,347,65,'#191b1f','#d6d7d8',4);
  rect(c,73,108,694,323,57,'#96999d','#3c3f41',3);
  rect(c,195,148,450,15,6,'#090b0d','#5a5d62',2);
  tunerLCD(c,'--:--');
  label(c,'6000 CD',259,248,17,'#232426','Arial','bold');
  label(c,'VOL ON/OFF',420,248,15,'#232426','Arial','bold');
  for(const x of [187,653])line(c,x-6,153,x+6,153,'#242426',4);
  rect(c,102,465,636,214,34,'#83878a','#292b30',6);
  rect(c,221,525,393,82,4,'#241518','#58595a',3);
  label(c,'20.5°      20.5°',420,566,36,'#ff684c','monospace','bold');
  label(c,'▂▄▆',422,556,18,'#ff694c');
  label(c,'AUTO',422,589,14,'#ff694c','Arial','bold');
  consoleKeys((x,y,w,h,txt,sz=16)=>{
    const g=c.createLinearGradient(x,y,x,y+h);
    g.addColorStop(0,'#d4d7d7');g.addColorStop(.19,'#bec0c2');g.addColorStop(1,'#85878b');
    rect(c,x,y,w,h,6,g,'#37383a',3);
    const cx=x+w/2,cy=y+h/2,ink='#191b1e';
    if(txt==='⏏'){
      c.fillStyle=ink;c.beginPath();
      c.moveTo(cx,cy-6);c.lineTo(cx-7,cy+2);c.lineTo(cx+7,cy+2);c.fill();
      line(c,cx-7,cy+5,cx+7,cy+5,ink,2);
    }else if(txt==='☎'){
      c.beginPath();c.arc(cx-7,cy-6,14,.36,1.21);c.strokeStyle=x<300?'#194f23':'#9e1b1b';c.lineWidth=4;c.stroke();
      for(const s of [-1,1])rect(c,cx-3+5*s,cy-2-5*s,6,6,2,c.strokeStyle);
    }else if(!climateIcon(c,txt,cx,cy,ink))label(c,txt,cx,cy,sz,txt==='△'?'#bc1f17':ink,'Arial','bold');
  });
  line(c,0,714,840,714,'#27292e',8);
  rect(c,78,717,684,195,21,'#111317','#555658',8);
  rect(c,89,718,662,177,18,paint,'#66686a',4);
}
function panelLights(c,w,h,source) {
  c.fillStyle='#000';c.fillRect(0,0,w,h);
  for(const [x,y,width,height] of [[204,182,432,48],[224,527,387,78]]){
    c.drawImage(source.image,x,y,width,height,x,y,width,height);
  }
  label(c,"△",420,48,36,"#bd2817","Arial","bold");
}
function oval(c) {
  let grad=c.createLinearGradient(0,0,0,200);
  grad.addColorStop(0,'#376195');grad.addColorStop(.52,'#092249');grad.addColorStop(1,'#163a71');
  c.fillStyle=grad;c.fillRect(0,0,500,200);
  c.beginPath();c.ellipse(250,100,235,86,0,0,PI*2);c.strokeStyle='#e6ecf3';c.lineWidth=7;c.stroke();
  // Curves of the script inside the steering-wheel oval.
  c.save();c.translate(52,-3);c.scale(1.07,1);
  const p=new Path2D('M67 89C25 77 93 40 119 44C181 48 232 64 274 37C223 81 127 33 99 57C65 79 62 88 93 75 M159 48C119 84 131 145 65 150C33 152 44 115 72 119 M104 100Q118 88 153 93 M184 88C150 82 125 160 165 143C187 136 202 95 184 88C171 94 183 120 210 94L219 88L195 142C221 89 246 73 237 101Q233 118 255 101 M286 93C275 63 219 135 247 143C270 151 296 83 320 52L273 129Q265 161 314 114');
  c.strokeStyle='#f3f5fa';c.lineWidth=9;c.lineCap='round';c.lineJoin='round';c.stroke(p);c.restore();
}
// A full fabric panel, with darker channels where the insert meets the bolster.
// Both thread directions are baked into one mipmapped swatch to avoid moiré.
function weave(c,w,h){
  c.fillStyle='#393a3e';c.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=6){
    for(let x=y%12?0:-3;x<w;x+=6){
      c.fillStyle='#555658';c.fillRect(x,y,4,2);
      c.fillStyle='#252629';c.fillRect(x,y+2,2,3);
      c.fillStyle='#48494b';c.fillRect(x+3,y+3,3,2);
    }
  }
  for(const [x,y] of [[w,0],[0,h]]){
    const edge=c.createLinearGradient(0,0,x,y);
    for(const k of [0,1]){
      edge.addColorStop(k,'rgba(0,0,0,.62)');
      edge.addColorStop(k ? .984 : .016,'rgba(0,0,0,.26)');
      edge.addColorStop(k ? .913 : .087,'rgba(0,0,0,0)');
    }
    c.fillStyle=edge;c.fillRect(0,0,w,h);
  }
  c.setLineDash([6,4]);
  for(const x of [8,w-8])line(c,x,0,x,h,'#727374',1.6);
}

// Static meshes are merged by finish before adding the cabin to the viewer.
// This keeps the steel lattice, seams and switches inexpensive on phones.
function batch(source,destination) {
  source.updateMatrixWorld(true);
  const tables=new Map();
  source.traverse(obj=>{
    if(!obj.isMesh) return;
    const geo=obj.geometry;
    geo.applyMatrix4(obj.matrixWorld);
    const mat=obj.material;
    if(!tables.has(mat))tables.set(mat,{list:[],nv:0,ni:0});
    const entry=tables.get(mat);
    entry.list.push(geo); entry.nv+=geo.attributes.position.count;
    entry.ni+=geo.index?.count??geo.attributes.position.count;
  });
  for(const [mat,{list,nv,ni}] of tables){
    const geo=new T.BufferGeometry();
    for(const [name,count] of [['position',3],['normal',3],['uv',2]]){
      const a=new Float32Array(nv*count);
      let n=0;
      for(const g of list){
        if(g.attributes[name])a.set(g.attributes[name].array,n);
        n+=g.attributes.position.count*count;
      }
      geo.setAttribute(name,new T.BufferAttribute(a,count));
    }
    const indices=nv>65535?new Uint32Array(ni):new Uint16Array(ni);
    let i=0,offset=0;
    for(const g of list){
      const n=g.attributes.position.count;
      if(g.index)for(const j of g.index.array)indices[i++]=offset+j;
      else for(let j=0;j<n;j++)indices[i++]=offset+j;
      offset+=n;g.dispose();
    }
    geo.setIndex(new T.BufferAttribute(indices,1));
    const out=new T.Mesh(geo,mat);
    out.name='Interior '+(mat.name||mat.color.getHexString());
    destination.add(out);
  }
}
function group(p,x=0,y=0,z=0,tilt=0,yaw=0) {
  const g=new T.Group();g.position.set(x,y,z);g.rotation.set(tilt,yaw,0);p.add(g);return g;
}
function add(p,geo,m,x,y,z) {
  const a=new T.Mesh(geo,m);a.position.set(x,y,z);p.add(a);return a;
}
function box(p,m,x,y,z,w,h,d,r=0) {
  const n=r?3:1;
  const g=new T.BoxGeometry(w,h,d,n,n,n);
  if(r){
    r=Math.min(r,w*.499,h*.499,d*.499);
    const a=g.attributes.position,b=g.attributes.normal;
    for(let i=0;i<a.count;i++){
      const q=v().fromBufferAttribute(a,i);
      const dir=v(...q.toArray().map((f,j)=>
        Math.sign(f)*(Math.abs(f)>[w,h,d][j]*.36?1:0)));
      dir.normalize();
      const coord=q.toArray().map((f,j)=>Math.sign(f)*([w,h,d][j]/2-r));
      const out=v(...coord).addScaledVector(dir,r);
      a.setXYZ(i,out.x,out.y,out.z);b.setXYZ(i,dir.x,dir.y,dir.z);
    }
  }
  return add(p,g,m,x,y,z);
}
function soft(p,m,x,y,z,w,h,d) {
  const g=new T.SphereGeometry(1,20,12);
  g.scale(w*.5,h*.5,d*.5);return add(p,g,m,x,y,z);
}
function rod(p,m,a,b,r,n=10,r2=r){
  const from=v(...a),to=v(...b),mid=from.clone().lerp(to,.5);
  const el=add(p,new T.CylinderGeometry(r2,r,from.distanceTo(to),n),m,mid.x,mid.y,mid.z);
  el.quaternion.setFromUnitVectors(v(0,1,0),to.sub(from).normalize());
  return el;
}
function disc(p,m,x,y,z,r,d=.005,n=32){
  return rod(p,m,[x,y,z-d*.5],[x,y,z+d*.5],r,n);
}
function ring(p,m,x,y,z,r,t,n=36){
  return add(p,new T.TorusGeometry(r,t,7,n),m,x,y,z);
}
function hose(p,m,path,r,steps=16){
  return add(p,new T.TubeGeometry(new T.CatmullRomCurve3(path.map(a=>v(...a))),steps,r,7,false),m,0,0,0);
}
function face(p,m,x,y,z,w,h) {
  return add(p,new T.PlaneGeometry(w,h),m,x,y,z);
}
function panel(p,m,pts,z,d,r=.003) {
  const shape=new T.Shape(pts.map(a=>new T.Vector2(...a)));
  shape.closePath();
  return add(p,new T.ExtrudeGeometry(shape,{depth:d,steps:1,bevelThickness:r,bevelSize:r,bevelSegments:2}),m,0,0,z);
}
// Rounded upholstery sections defined by height, half width, depth and centreline.
function cushion(p,m,rows) {
  const a=[],uv=[],idx=[],n=32;
  const rounded=x=>Math.sign(x)*Math.pow(Math.abs(x),.62);
  for(let i=0;i<rows.length;i++){
    const [y,r,d,z]=rows[i];
    for(let k=0;k<=n;k++){
      const t=2*PI*k/n;
      a.push(rounded(Math.sin(t))*r,y,z+rounded(Math.cos(t))*d);
      uv.push(k/n,i/(rows.length-1));
      if(k<n&&i<rows.length-1){
        const j=(n+1)*i+k;idx.push(j,j+1,j+n+1,j+1,j+n+2,j+n+1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(a,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);geo.computeVertexNormals();
  add(p,geo,m,0,0,0);
}
// Surfaces are built in the same local frame as their internals. All trim
// laid onto a curved panel uses the depth function of its supporting panel.
function surface(parent,finish,nu,nv,point) {
  const geo=new T.PlaneGeometry(1,1,nu,nv),pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const uv=geo.attributes.uv;
    pos.setXYZ(i,...point(uv.getX(i),uv.getY(i)));
  }
  geo.computeVertexNormals();
  return add(parent,geo,finish,0,0,0);
}
function arch(parent,finish,edge,rows=40){
  // Horizontal sections [height, half width, Z, front crown].
  return surface(parent,finish,rows,edge.length-1,(u,t)=>{
    const [y,w,z,c]=edge[Math.round(t*(edge.length-1))],a=2*u-1;
    return [a*w,y,z+c*(1-a*a)];
  });
}
function mapped(draw,w,h,base,glow=0,rough=.61) {
  const map=texture(w,h,draw);
  return material(map?0xffffff:base,rough,0,map?{map,emissive:glow?0xffffff:0,emissiveMap:glow?map:null,emissiveIntensity:glow||1}:{});
}

export function interior(parent) {
  const source=new T.Group();source.rotation.y=-PI/2;
  const out=new T.Group();out.name='Mondeo Mk4 Trend cabin';parent.add(out);
  const dark=material(0x191c20),dash=material(0x32363b,.8), trim=material(0x494d50),
    black=material(0x090b0e,.84),carpet=material(0x23262b,.97),leather=material(0x202227,.52),
    alu=material(0xb5b8ba,.4,.33),chrome=material(0xd6dcdf,.25,.65),
    red=material(0x8e1212),key=material(0x808486,.41,.18),
    cloth=material(0x262629,.9,.26),inset=mapped(weave,768,1024,0x393a3e,0,.91),
    speedo=mapped(gauges,1400,620,0x18191c,.58),cd=mapped(radio,840,980,0xaeb0b2,.19),
    badge=mapped(oval,500,200,0x13234a,.1,.27);
  cloth.name='seat bolsters';inset.name='Trend cloth';cd.name='6000CD and EATC';
  speedo.name='diesel cluster';badge.name='steering oval';
  if(cd.map){cd.emissiveMap=texture(840,980,(c,w,h)=>panelLights(c,w,h,cd.map));cd.emissiveIntensity=.84;}
  displays=cd.map?{cluster:speedo.map,radio:cd.map,light:cd.emissiveMap}:null;
  updateDisplays(warsawTime(),9); // Standalone GLB export also needs complete displays.
  inset.metalness=.26;
  // Fine-grain dash and leather. A repeatable texture avoids noise differences between exports.
  const grain=texture(256,256,(ctx,w,h)=>{
    const pix=ctx.createImageData(w,h);
    let n=1347;
    for(let i=0;i<pix.data.length;i+=4){
      n=(1664525*n+1013904223)>>>0;
      pix.data[i]=pix.data[i+1]=pix.data[i+2]=202+(n>>>27);
      pix.data[i+3]=255;
    }
    ctx.putImageData(pix,0,0);
  });
  if(grain) {
    grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(2,2);
    for(const m of [leather,cloth,dash]){
      m.map=grain;m.color.multiplyScalar(1.32);
    }
  }
  const cab=source;
  // Velvet footwells get only bounced light, even under the studio key.
  // The dark surround masks the uncovered floor between the removable mats.
  const felt=material(0x121318,.98,.86), shadow=material(0x050609,.99,.95);
  const mat=mapped((c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#030305');g.addColorStop(.6,'#1e1d20');g.addColorStop(1,'#08080b');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    rect(c,7,5,w-14,h-10,32,'transparent','#343335',3);
    const pixels=c.getImageData(0,0,w,h);
    let seed=222;
    for(let i=0;i<pixels.data.length;i+=4){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const fiber=(seed>>>28)-7;
      for(let j=0;j<3;j++)pixels.data[i+j]+=fiber;
    }
    c.putImageData(pixels,0,0);
  },384,512,0x14151a,0,.99);
  mat.metalness=.82;mat.name='footwell mats';
  box(cab,felt,0,.351,-.29,1.51,.02,.964,.009);
  box(cab,felt,0,.261,.067,1.53,.07,2.012,.022);
  box(cab,carpet,0,.47,1.355,1.28,.36,.424,.065);
  box(cab,carpet,0,.642,1.797,1.30,.062,.84,.023);
  for(const side of [-1,1]){
    box(cab,dark,.67*side,.771,1.79,.113,.184,.79,.046);
    box(cab,dark,.715*side,.442,-.76,.127,.307,.393,.041);
    box(cab,dark,.795*side,.549,.061,.094,.51,1.951,.043);
    box(cab,dark,.748*side,.818,1.352,.183,.280,.636,.05);
    box(cab,dark,.664*side,.881,1.826,.144,.213,.566,.041);
    const bay=group(cab,.418*side,.357,-.354);
    box(bay,felt,0,.002,0,.55,.016,.665,.008);
    face(bay,mat,0,.011,.015,.516,.627).rotation.x=-PI/2;
    box(bay,shadow,0,.139,-.361,.567,.387,.115,.039).rotation.x=-.31;
    box(bay,felt,.268*side,.114,-.117,.081,.248,.49,.034).rotation.z=.12*side;
    box(bay,shadow,-.258*side,.11,-.157,.084,.267,.46,.037).rotation.z=-.17*side;
  }
  // A moulded sill closes the gap between the rear door card, wheelhouse
  // and quarter glass. Hide the inside of the outer skin and filler flap.
  const quarter=material(0x323538,.87,0,{side:T.DoubleSide,map:grain});
  quarter.name='quarter window trim';
  for(const side of [-1,1]){
    const sections=[[.682,.925],[.69,1.012],[.708,1.031],[.746,1.037],[.77,1.044],[.798,1.058],[.81,1.058],[.815,.902]];
    const sill=(u,t)=>{
      const [x,y]=sections[Math.round(t*(sections.length-1))];
      return [side*(x-.061*u**3-.0525*t),y+.018*u,1.174+.657*u];
    };
    surface(cab,quarter,26,sections.length-1,sill);
    hose(cab,dark,Array.from({length:10},(_,i)=>sill(i/9,5/7)),.004,18);
  }
  const footrest=group(cab,-.627,.411,-.415,-.775);
  box(footrest,shadow,0,0,0,.084,.214,.044,.021);
  box(footrest,dark,0,0,.021,.075,.201,.018,.008);
  for(let k=-5;k<=5;k++)box(footrest,trim,0,k*.016,.031,.049,.006,.005,.002);
  // Broad waterfall from the base of the windscreen into the kneeboard.
  // The passenger fascia and its handle are inset into this same skin.
  const frontDepth=(x,y)=>-.487-.096*x*x-.7*(y-.718)**2;
  const fascia=(x,y,offset=0)=>[x,y,frontDepth(x,y)+offset];
  const left=-.78,right=.78;
  const dashTop=material(0x282b30,.84,.30,{map:grain});
  const satin=material(0x777b7e,.47,.41);
  const lower=material(0x15171b,.91,.45,{map:grain});
  surface(cab,lower,60,14,(u,t)=>fascia(left+(right-left)*u,.498+t*.25));
  surface(cab,dashTop,60,14,(u,t)=>fascia(left+(right-left)*u,.721+t*.112,.003+.003*t));
  // The padded upper edge bends to meet the windscreen, dropping at the ends.
  const pad=[[.833,-.4902575],[.857,-.501],[.88,-.526],[.895,-.56],[.902,-.594],[.91,-.72]];
  surface(cab,dashTop,60,pad.length-1,(u,t)=>{
    const [y,z]=pad[Math.round(t*(pad.length-1))],x=1.56*u-.78;
    return [x,y-.026*t*x*x,z-.096*x*x*(1-t)];
  });
  // Use the actual glazing edge for the demister shelf and A-pillar covers.
  // The outer skin otherwise shows through between dashboard and windscreen.
  function windscreen(x,t,elevation){
    const [z,y,b]=canopy(x,t,elevation);
    return [b,y,-z];
  }
  function shelf(u,t){
    const x=1.56*u-.78;
    const edge=windscreen(.895,1.942*u-.971,-.01);
    return [x+(edge[0]-x)*t,.91-.026*x*x+t*(edge[1]-.91+.026*x*x)-.011*Math.sin(PI*t),-.72+(edge[2]+.72)*t];
  }
  surface(cab,dashTop,64,8,shelf);
  hose(cab,dark,Array.from({length:29},(_,i)=>shelf(i/28,1)),.008,36);
  box(cab,shadow,0,.65,-.728,1.542,.31,.349,.03);
  const lining=material(0x999892,.92,.16,{side:T.DoubleSide,map:grain});
  const sail=material(0x25272a,.86,.21,{side:T.DoubleSide});
  for(const side of [-1,1]){
    const defrost=(u,t)=>{
      const [x,y,z]=shelf(.5+side*(.024+.374*u),t);
      return [x,y+.004,z];
    };
    // A pair of narrow recessed slots and the two slats inside them.
    surface(cab,sail,26,2,(u,t)=>defrost(u,.38+t*.16));
    for(const t of [.414,.506]){
      hose(cab,black,Array.from({length:15},(_,i)=>defrost(i/14,t)),.0031,20);
    }
    const pillar=(u,t)=>{
      const [x,y,z]=windscreen(.048+.832*t,side*(.934+.061*u),-.006);
      return [x-side*(.021*Math.sin(u*PI)+.018*u),y-.084*u-.017*Math.sin(PI*u),z+.024*u];
    };
    surface(cab,lining,9,24,pillar);
    hose(cab,dark,Array.from({length:17},(_,i)=>pillar(0,i/16)),.004,24);
    hose(cab,black,Array.from({length:17},(_,i)=>pillar(1,i/16)),.006,24);
    // Swept top of the door card, with a separate mirror sail and tweeter.
    surface(cab,sail,18,7,(u,t)=>{
      const y=.906+.056*u+.049*Math.sin(t*PI*.745);
      return [side*(.727+.11*t),y,-.795+u*1.082];
    });
    hose(cab,black,[[side*.838,.947,-.773],[side*.837,.966,-.478],[side*.837,.981,-.103],[side*.836,.996,.264]],.0076,22);
    surface(cab,sail,8,5,(u,t)=>{
      const top=.962+.112*u;
      return [side*(.748+.029*u),.852+(top-.852)*t,-.801+u*.215];
    });
    const grille=group(cab,side*.755,.974,-.631,.06,-side*1.07);
    disc(grille,sail,0,0,0,.037,.011);
    ring(grille,dark,0,0,.007,.031,.003);
    disc(grille,black,0,0,.008,.028,.004);
    for(let j=-4;j<=4;j++)box(grille,dark,0,.005*j,.011,2*Math.sqrt(.026**2-(.005*j)**2),.002,.001);
  }
  const sensor=group(cab,...shelf(.5,.712));
  soft(sensor,black,0,.004,0,.033,.024,.033);
  ring(sensor,dark,0,0,0,.023,.003).rotation.x=PI/2;
  // A gently bowed brushed strip, following the airbag cover.
  for(const [m,b,o] of [[black,.003,.008],[satin,0,.01]]){
    surface(cab,m,26,8,(u,t)=>{
      const x=.214+u*.396+.029*(1-t)-.022*u*u*(1-t)+(2*u-1)*b;
      const y=.749-.006*u+t*(.065-.022*u*u)+b*(2*t-1);
      return fascia(x,y,o+.0018*Math.sin(t*PI));
    });
  }
  for(const [m,b,o] of [[shadow,.0045,.002],[lower,0,.004]]){
    surface(cab,m,24,15,(u,t)=>{
      const x=.241+u*(.376+.042*t)+(2*u-1)*b;
      const y=.543+.146*t+.005*Math.sin(u*PI)+(2*t-1)*b;
      return fascia(x,y,o+.004*Math.sin(PI*t));
    });
  }
  hose(cab,dark,Array.from({length:9},(_,i)=>fascia(.242+.048*i,.571+.004*Math.sin(PI*i/8),.008)),.0028);
  const pull=group(cab,.439,.649,frontDepth(.439,.649)+.008,-.104,.082);
  box(pull,black,0,0,-.006,.118,.057,.017,.008);
  box(pull,shadow,0,.004,.002,.108,.043,.009,.004);
  box(pull,dark,0,.012,.007,.098,.022,.013,.005);
  box(pull,trim,0,.002,.014,.087,.003,.004,.001);
  box(pull,lower,0,-.019,.006,.103,.016,.012,.004).rotation.x=-.56;
  const center=-.375;
  // Cluster and shroud. A swept elliptical shell leaves the instrument aperture clear.
  const hood=group(cab,center,.793,-.49,-.22);
  const vertices=[],indices=[];
  for(let i=0;i<=32;i++) {
    const a=PI*i/32, x=Math.cos(a),y=Math.sin(a);
    for(const [w,h,d] of [[.235,.159,-.14],[.224,.16,-.011],[.21,.158,.05],[.195,.145,.058],[.181,.128,.051],[.18,.125,.005]]){
      vertices.push(x*w,y*h,d);
    }
    for(let j=0;j<5&&i<32;j++){
      const k=i*6+j;indices.push(k,k+6,k+1,k+1,k+6,k+7);
    }
  }
  const shell=new T.BufferGeometry();
  shell.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  shell.setIndex(indices);shell.computeVertexNormals();
  const hoodMat=dash.clone();hoodMat.map=null;hoodMat.color.setHex(0x32363b);hoodMat.side=T.DoubleSide;hoodMat.name='instrument hood';
  add(hood,shell,hoodMat,0,0,0);
  box(hood,black,0,.006,-.01,.365,.19,.045,.022);
  const dialY=.017;
  face(hood,speedo,0,dialY,.015,.34,.15057);
  for(const s of [-1,1]){
    const x=s*.08816,y=dialY-.00656;
    ring(hood,black,x,y,.017,.063,.0046,64);
    ring(hood,satin,x,y,.02,.062,.002,64);
    ring(hood,chrome,x,y,.022,.063,.00135,64);
    disc(hood,trim,x,y,.018,.008); disc(hood,chrome,x,y,.021,.0056);
  }
  box(hood,black,0,-.075,.033,.352,.036,.052,.016);
  // Four circular directional vents with rotatable centre paddles.
  function vent(x,y,z,angle){
    const p=group(cab,x,y,z,-.225,-Math.sign(x)*.08);
    // Flared socket with a recessed barrel and two broad curved shutters.
    rod(p,dashTop,[0,0,-.063],[0,0,.009],.063,48,.054);
    rod(p,trim,[0,0,.009],[0,0,.019],.054,48,.047);
    ring(p,black,0,0,.018,.045,.0048,56);
    ring(p,chrome,0,0,.021,.0435,.0018,56);
    ring(p,dark,0,0,.016,.0405,.0019,48);
    disc(p,shadow,0,0,.011,.041);
    p.rotation.z=angle;
    for(const s of [-1,1]){
      surface(p,dark,24,12,(u,t)=>{
        const h=.006+.032*(s>0?t:1-t);
        const a=(u*2-1)*Math.sqrt(.039**2-h*h);
        return [a,s*h,.0208-2.8*h*h-1.5*a*a];
      });
      const arc=Array.from({length:13},(_,i)=>{
        const a=(i/6-1)*.038;
        return [a,s*.006,.0207-1.5*a*a];
      });
      hose(p,trim,arc,.001,18);
    }
    box(p,black,0,0,.021,.077,.009,.009,.0035);
    box(p,satin,0,0,.026,.049,.0054,.004,.0017);
    box(p,chrome,0,.0018,.028,.045,.0008,.0008,.0003);
  }
  const waterfall=group(cab,0,.65,-.424,-.335);
  arch(waterfall,dashTop,[
    [-.185,.153,-.083,.037],[-.156,.164,-.047,.033],[-.019,.199,-.038,.035],
    [.048,.219,-.046,.041],[.084,.233,-.055,.055],[.148,.213,-.042,.046],
    [.19,.194,-.047,.058],[.235,.181,-.055,.065],[.271,.156,-.071,.063],
    [.293,.137,-.097,.061],[.312,.115,-.164,.041],[.318,.078,-.24,.018]
  ]);
  for(const s of [-1,1]){
    vent(s*.079,.867,-.482,s*.034);
    vent(s*.672,.783,-.517,s*.108);
  }
  const lights=group(cab,-.65,.678,-.47,-.2,.12);
  box(lights,trim,0,0,-.012,.144,.081,.032,.013);
  disc(lights,chrome,0,0,.002,.034);
  disc(lights,black,0,0,.011,.03,.014);
  box(lights,dash,0,0,.025,.019,.051,.023,.008).rotation.z=.34;
  disc(lights,black,-.05,0,.012,.012,.012);
  for(let i=0;i<5;i++){
    const angle=-.84+i*.407;
    box(lights,alu,.026*Math.sin(angle),.026*Math.cos(angle),.0185,.002,.004,.001).rotation.z=-angle;
  }
  // Silver pre-facelift centre fascia with two tapered side wings.
  const panelRoot=waterfall;
  const wing=[[0,.168],[.086,.166],[.128,.162],[.142,.159],[.151,.154],[.158,.146],[.166,.133],[.179,.106],[.183,.095],[.184,.088],[.182,.081],[.17,.065],[.15,.042],[.139,.024],[.134,.007],[.119,-.151],[.115,-.16]];
  const shape=[...wing,...wing.slice(1).reverse().map(([x,y])=>[-x,y])];
  panel(panelRoot,lower,shape,-.14,.124,.015);
  panel(panelRoot,black,shape,-.012,.013,.004);
  panel(panelRoot,satin,shape,.002,.003,.002);
  cd.color.setHex(0xb9b8b9);cd.metalness=.24;
  // Set each cap proud of a black recess, sampling its legend from the same
  // texture as the radio. No new material per switch or separate draw calls.
  const w=.246,h=.322;
  face(panelRoot,cd,0,0,.0078,w,h);
  function buttonCap(x,y,W,H,depth=.004){
    const X=((x+W/2)/840-.5)*w,Y=(.5-(y+H/2)/980)*h;
    const sx=W*w/840,sy=H*h/980;
    box(panelRoot,black,X,Y,.0087,sx+.0004,sy+.0004,.003,.0013);
    box(panelRoot,key,X,Y,.0095+depth/2,sx-.0002,sy-.0005,depth,.0014);
    const f=face(panelRoot,cd,X,Y,.0097+depth,sx-.001,sy-.001);
    const uv=f.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(x+uv.getX(i)*W)/840,1-(y+(1-uv.getY(i))*H)/980);
  }
  consoleKeys((x,y,W,H)=>buttonCap(x,y,W,H,y<90?.006:.0038));
  buttonCap(91,719,658,178,.003);
  box(panelRoot,black,0,-.132,.012,.065,.011,.011,.005);
  box(panelRoot,chrome,0,-.13,.016,.058,.005,.008,.002);
  // The radio presets are paired, with two small seek/settings buttons
  // tucked below the volume knob. The climate dials sit on a lower row.
  for(const s of [-1,1]){
    disc(panelRoot,black,s*.021,.029,.01,.0069,.004);
    disc(panelRoot,key,s*.021,.029,.013,.0059,.004);
    const arrow=new T.CircleGeometry(.003,3,s<0?PI:0);
    add(panelRoot,arrow,black,s*.021,.029,.01525);
  }
  const knobFace=legend=>mapped((c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,h);
    for(const [k,col] of [[0,'#76787a'],[.16,'#c3c6c9'],[.44,'#a6a8ab'],[.83,'#828386'],[1,'#bcbfc3']])g.addColorStop(k,col);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    c.beginPath();c.arc(w/2,h/2,115,0,2*PI);c.lineWidth=4;c.strokeStyle='#737579';c.stroke();
    if(legend){
      for(const s of [-1,1]){
        c.beginPath();c.arc(128,128,91,1.5*PI+s*.65-.39,1.5*PI+s*.65+.39);
        c.lineWidth=14;c.strokeStyle=s>0?'#aa382a':'#24528a';c.stroke();
      }
      label(c,legend,128,143,legend==='AUTO'?54:63,'#202126','Arial','bold');
    }
  },256,256,0x919295,0,.47);
  for(const [x,y,r] of [[0,.053,.0188],[-.075,-.043,.0124],[.075,-.043,.0124]]){
    const cap=knobFace(x<0?'AUTO':x>0?'A/C':'');
    cap.metalness=.28;cap.color.setHex(0xbdbdbd);
    disc(panelRoot,black,x,y,.01,r+.003,.006);
    ring(panelRoot,satin,x,y,.013,r+.002,.0014);
    disc(panelRoot,trim,x,y,.016,r,.012);
    disc(panelRoot,chrome,x,y,.022,r-.0008,.01);
    add(panelRoot,new T.CircleGeometry(r-.002,40),cap,x,y,.0274);
    ring(panelRoot,trim,x,y,.0268,r-.0018,.00067,40);
    if(x)box(panelRoot,dark,x,y+r*.56,.0278,.0011,.003,.001);
    for(let j=0;j<32;j++){
      const a=2*PI*j/32;
      rod(panelRoot,key,[x+r*Math.cos(a),y+r*Math.sin(a),.016],[x+r*Math.cos(a),y+r*Math.sin(a),.023],.00053,4);
    }
  }
  for(const s of [-1,1]){
    const cap=[[.129,.139],[.137,.142],[.147,.137],[.169,.094],[.169,.085],[.139,.051],[.129,.053]].map(([x,y])=>[s*x,y]);
    panel(panelRoot,dark,cap,.006,.001,.0017);
    panel(panelRoot,satin,cap,.008,.001,.0009);
    hose(panelRoot,trim,[[s*.122,.156,.008],[s*.125,.129,.008],[s*.125,.041,.008],[s*.108,-.15,.008]],.0012,18);
    hose(panelRoot,chrome,[[s*.119,-.075,.008],[s*.108,-.143,.009],[s*.099,-.153,.009],[s*.002,-.153,.009]],.0016,18);
    box(panelRoot,satin,s*.105,-.216,.036,.013,.15,.021,.005).rotation.x=-.86;
  }
  // The wheel and its spokes share the same inclined axis as the column.
  const wheel=group(cab,center,.80,-.26,-.438);
  const rim=leather.clone();rim.name='stitched wheel';
  rim.roughness=.45;rim.metalness=.12;rim.color.setHex(0x1c1b1d);
  // Sculpt the thumb swells as part of the rim, including a recessed
  // section immediately above each spoke and a seam around the leather.
  function steeringRim(a,b){
    const c=Math.cos(a),s=Math.sin(a),grip=Math.exp(-((s-.37)**2)/.0072);
    const rest=Math.exp(-((s-.188)**2)/.003);
    const r=.171-.004*grip+(.0165+.0045*grip-.002*rest)*Math.cos(b);
    return [c*r,s*r,(.019+.003*grip)*Math.sin(b)-.003*rest];
  }
  surface(wheel,rim,112,16,(u,t)=>steeringRim(u*2*PI,t*2*PI));
  for(const a of [.766,PI-.766,PI+.922,2*PI-.922]){
    hose(wheel,dark,Array.from({length:21},(_,i)=>steeringRim(a,PI*i/10)),.00095,20);
  }
  // Each stitch follows the inside radius, including the finger recess.
  for(let i=0;i<144;i++){
    const a=2*PI*i/144;
    if(Math.abs(Math.sin(a))<.25 || (Math.sin(a)<0&&Math.abs(Math.cos(a))>.54))continue;
    rod(wheel,trim,steeringRim(a,2.93),steeringRim(a+.026,2.7),.00065,4);
  }
  const spokeMetal=material(0x7a7d7f,.32,.59);
  const icons=mapped((c,w,h)=>{
    const metal=c.createLinearGradient(0,0,0,h);
    metal.addColorStop(0,'#808182');metal.addColorStop(.21,'#bcbebf');metal.addColorStop(1,'#818385');
    c.fillStyle=metal;c.fillRect(0,0,w,h);
    for(let i=0;i<2;i++){
      const x=128+i*256;
      const legend=(s,a,b,size)=>label(c,s,x+a,128+b,size,'#13161b','Arial','bold');
      if(i){legend('▲',0,-88,37);legend('▼',0,88,37);}
      else {legend('+',0,-88,49);legend('−',0,88,49);}
      for(const s of [-1,1])for(const offset of i?[0]:[-9,9]){
        const e=x+89*s+offset;
        c.fillStyle='#11161d';c.beginPath();
        c.moveTo(e+11*s,128);c.lineTo(e-7*s,113);c.lineTo(e-7*s,143);c.fill();
      }
      rect(c,x-48,80,96,96,26,'#47494d','#daefff',4);
      rect(c,x-38,90,76,76,18,'#a8adaf','#777879',3);
      legend(i?'OK':'M',0,0,34);
    }
  },512,256,0x919498,0,.45);
  icons.name='steering wheel keypad legends';
  for(const s of [-1,1]){
    const reflect=pts=>pts.map(([x,y])=>[x*s,y]);
    const top=[[.054,.036],[.099,.038],[.134,.034],[.16,.041],[.165,.029],[.167,-.017],[.142,-.004],[.097,-.004],[.088,-.01],[.076,-.066],[.078,-.073],[.094,-.084],[.121,-.097],[.104,-.121],[.066,-.104],[.044,-.056]];
    // The lower end of both parts tucks into the leather at the same angle.
    const support=panel(wheel,rim,reflect(top),-.02,.027,.008);
    support.rotation.x=.092;
    const upper=[[.07,.039],[.096,.037],[.119,.034],[.122,.03],[.122,.001],[.118,-.002],[.095,-.004],[.089,-.006],[.085,-.013],[.075,-.062],[.076,-.07],[.079,-.075],[.09,-.082],[.104,-.089],[.12,-.097],[.127,-.102],[.11,-.124],[.102,-.122],[.064,-.104],[.052,-.093]];
    const alloy=panel(wheel,spokeMetal,reflect(upper),.009,.009,.0035);
    alloy.rotation.x=.092;
    hose(wheel,trim,[[.122*s,.036,.018],[.125*s,.015,.019],[.123*s,-.003,.018],
      [.093*s,-.008,.017],[.082*s,-.035,.014],[.079*s,-.069,.011],
      [.092*s,-.081,.01],[.123*s,-.098,.009]],.0013,28);
    const buttons=group(wheel,s*.103,.018,.022);buttons.rotation.z=-s*.085;
    box(buttons,trim,0,0,0,.04,.036,.006,.003);
    box(buttons,spokeMetal,0,0,.003,.038,.034,.007,.003);
    const legends=face(buttons,icons,0,0,.0067,.035,.031);
    const uv=legends.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*.5+(s>0?.5:0));
    box(buttons,trim,0,0,.0068,.014,.012,.003,.0014);
    const keytop=face(buttons,icons,0,0,.0085,.013,.0118);
    const k=keytop.geometry.attributes.uv;
    for(let i=0;i<k.count;i++)k.setXY(i,(.32+.36*k.getX(i))*.5+(s>0?.5:0),.32+.36*k.getY(i));
    const stalk=group(cab,center+s*.067,.737,-.382,-.05);
    rod(stalk,dark,[0,0,0],[s*.102,.043,.028],.009);
    rod(stalk,leather,[s*.061,.026,.017],[s*.102,.043,.028],.014,16,.017);
    for(const j of [.081,.096])rod(stalk,trim,[s*j,j*.421,j*.27],[s*(j+.002),j*.421+.001,j*.27+.0005],.017,16);
  }
  rod(cab,dark,[center,.70,-.512],[center,.797,-.257],.052,32,.042);
  const horn=group(wheel,0,-.009,.003);
  // The upper lip wraps at the sides, then steps into the trapezoidal airbag.
  // Use the very same cross sections for the seam and the embossed lettering.
  const padRows=[
    [-.089,.002,.003,.009],[-.088,.039,.015,.011],[-.084,.057,.025,.011],
    [-.079,.063,.031,.011],[-.07,.065,.034,.011],[-.045,.067,.036,.012],
    [-.013,.071,.038,.012],[.009,.078,.039,.012],[.017,.081,.039,.012],
    [.02,.082,.039,.012],[.025,.083,.039,.012],[.033,.083,.037,.012],
    [.041,.081,.032,.011],[.047,.076,.028,.01],[.051,.064,.024,.01],
    [.054,.045,.02,.009],[.055,.002,.002,.009]
  ];
  cushion(horn,leather,padRows);
  const hornSeam=Array.from({length:25},(_,j)=>{
    const a=(j/12-1)*1.34;
    return [.082*Math.sign(a)*Math.abs(Math.sin(a))**.62,.017,.012+.039*Math.cos(a)**.62];
  });
  hose(horn,dark,hornSeam,.00105,28);
  for(const s of [-1,1]){
    const mark=group(horn,s*.065,.029,.039,0,s*.44);
    hose(mark,trim,[[-.004,-.001,0],[-.001,-.001,0],[.002,-.003,0],[.002,.002,0],[-.001,.001,0],[-.004,.001,0]],.00058,8);
  }
  const srs=mapped((c)=>{
    c.fillStyle='#232427';c.fillRect(0,0,256,64);
    rect(c,5,7,246,50,10,'#1c1d1e','#161719',3);
    label(c,'AIRBAG',128,34,35,'#444549','Arial','bold');
  },256,64,0x202227);
  srs.name='airbag emblem';
  face(horn,srs,0,-.042,.0487,.043,.011).rotation.x=-.077;
  soft(horn,dark,0,.015,.049,.072,.031,.009);
  soft(horn,spokeMetal,0,.015,.051,.068,.028,.009);
  const logo=add(horn,new T.CircleGeometry(1,48),badge,0,.015,.0558);
  logo.scale.set(.03,.012,1);
  for(const [x,h,w] of [[-.51,.063,.055],[-.405,.063,.059],[-.295,.093,.039]]){
    rod(cab,dark,[x,.522,-.644],[x,.418,-.487],.009);
    const ped=group(cab,x,.419,-.483,-.47);
    box(ped,dark,0,0,0,w,h,.017,.007);
    for(let k=-2;k<=2;k++)box(ped,black,k*w/6,0,.009,.004,h*.78,.003,.001);
  }
  // Manual shift console, leather gaiter, handbrake and twin drinks recess.
  const consoleMetal=material(0x37383b,.57,.39);
  const rubber=material(0x111316,.66,.28);
  box(cab,lower,0,.366,-.009,.249,.202,.952,.031);
  box(cab,dark,0,.451,-.134,.226,.031,.723,.015);
  box(cab,consoleMetal,0,.463,-.102,.212,.01,.603,.005);
  box(cab,shadow,0,.47,-.359,.2,.028,.112,.013);
  for(const s of [-1,1]){
    hose(cab,satin,[[s*.113,.51,-.381],[s*.106,.477,-.326],[s*.102,.47,-.205],[s*.101,.468,-.058]],.0046,14);
  }
  // Recess the gaiter below the raised rolled edge of its rounded bezel.
  const shifter=group(cab,0,.468,-.205);
  const signedPow=(x,p)=>Math.sign(x)*Math.pow(Math.abs(x),p);
  const rectangle=(a,p,w,d,y)=>[w*signedPow(Math.sin(a),p),y,d*signedPow(Math.cos(a),p)];
  const bead=(a,y,w,d)=>rectangle(a,.49,w,d,y);
  const layers=[[.001,.089,.095],[.005,.085,.091],[.009,.079,.086],[.009,.074,.081],[.002,.07,.077]];
  surface(shifter,spokeMetal,56,layers.length-1,(u,t)=>bead(2*PI*u,...layers[Math.round(t*(layers.length-1))]));
  box(shifter,shadow,0,-.004,0,.145,.012,.157,.006);
  function folds(a,t){
    const r=.067-.047*t-.003*Math.sin(PI*t);
    const seam=Math.sin(PI*t)**.55;
    const crinkle=.009*Math.sin(a*6+3*t)+.006*Math.cos(4*a-3*t)+.0048*Math.cos(9*a+t*1.2);
    const [x,y,z]=rectangle(a,.54+.46*t,r+seam*crinkle,r+.007*(1-t)+seam*crinkle,.002+.094*t);
    return [x+.003*seam,y+seam*(.006*Math.sin(a*5+2*t)+.003*Math.cos(8*a)),z+.014*t];
  }
  surface(shifter,rubber,60,16,(u,t)=>folds(2*PI*u,t));
  for(const a of [.53,2.67,4.02,5.6]){
    hose(shifter,dark,Array.from({length:17},(_,i)=>folds(a,i/16)),.0013,16);
    hose(shifter,trim,Array.from({length:17},(_,i)=>folds(a+.043,i/16)),.00048,16);
  }
  rod(shifter,chrome,[0,.092,.014],[0,.105,.014],.019,32);
  rod(shifter,black,[0,.103,.014],[0,.116,.014],.02,32);
  soft(shifter,rubber,0,.138,.014,.061,.075,.064);
  const lever=group(shifter,0,.138,.014,-.98);
  soft(lever,spokeMetal,0,0,.022,.053,.057,.025);
  soft(lever,black,0,0,.024,.05,.054,.025);
  const gears=mapped((c)=>{
    const gradient=c.createLinearGradient(0,0,0,256);
    gradient.addColorStop(0,'#505359');gradient.addColorStop(.35,'#131519');gradient.addColorStop(1,'#090a0b');
    c.fillStyle=gradient;c.fillRect(0,0,256,256);
    const legend='#e4e5e6';
    for(const [x,a,b] of [[49,'R',''],[102,'1','2'],[155,'3','4'],[208,'5','6']]){
      label(c,a,x,55,37,legend,'Arial','bold');label(c,b,x,202,37,legend,'Arial','bold');
      line(c,x,83,x,b?171:128,legend,7);
    }
    line(c,49,128,208,128,legend,7);
  },256,256,0x15171a,0,.35);
  gears.name='six-speed pattern';
  add(lever,new T.CircleGeometry(.022,40),gears,0,0,.0367);
  box(cab,consoleMetal,.038,.469,.077,.108,.011,.206,.005);
  box(cab,shadow,.038,.473,.077,.1,.009,.196,.004);
  for(const z of [.035,.12]) {
    const cup=group(cab,.038,.474,z,-PI/2);
    ring(cup,satin,0,0,.006,.044,.003);
    ring(cup,rubber,0,0,.005,.04,.004);
    disc(cup,shadow,0,0,.002,.039);
  }
  box(cab,rubber,-.065,.47,.077,.066,.019,.194,.009);
  rod(cab,black,[-.078,.47,.217],[-.082,.518,.01],.021,16,.016);
  rod(cab,leather,[-.082,.516,.104],[-.082,.518,-.021],.017,20);
  rod(cab,spokeMetal,[-.082,.518,-.021],[-.082,.518,-.029],.011,20);
  box(cab,dark,0,.464,.302,.213,.189,.282,.032);
  box(cab,leather,0,.566,.30,.232,.072,.306,.033);
  for(const s of [-1,1])hose(cab,dark,[[s*.09,.564,.149],[s*.092,.593,.157],[s*.095,.598,.236],[s*.094,.599,.379],[s*.083,.589,.447]],.0013,12);
  // Seat facings are separate contoured cloth patches. Their UV scale keeps
  // the characteristic fine crosshatch visible in passenger views.
  function upholstery(p,point,flip=false){
    const a=[],uv=[],ix=[],cols=16,rows=32;
    for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++){
      const u=i/cols,t=j/rows;
      a.push(...point(2*u-1,t));uv.push(u,t);
      if(i<cols&&j<rows){
        const k=(cols+1)*j+i,l=k+cols+1;
        if(flip) ix.push(k,l,k+1,k+1,l,l+1);
        else ix.push(k,k+1,l,k+1,l+1,l);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(a,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(ix);geo.computeVertexNormals();add(p,geo,inset,0,0,0);
    for(const s of [-1,1])hose(p,dark,Array.from({length:9},(_,i)=>point(s,i/8)),.002,16);
    for(const t of [0,1])hose(p,dark,Array.from({length:9},(_,i)=>point(i/4-1,t)),.002,12);
  }
  function headrest(p,x,y,z,w,h){
    for(const s of [-1,1]){
      rod(p,chrome,[x+.055*s,y-h*.5-.096,z],[x+.055*s,y,z],.006);
      rod(p,dark,[x+.055*s,y-h*.5-.066,z],[x+.055*s,y-h*.5-.04,z],.013);
    }
    const rest=group(p,x,y,z,-.15);
    const sections=[[-.515,.002,.001],[-.49,.29,.042],[-.42,.449,.055],[-.22,.498,.063],
      [.16,.5,.066],[.34,.45,.059],[.46,.331,.038],[.51,.002,.001]];
    cushion(rest,cloth,sections.map(([a,b,d])=>[a*h,b*w,d,0]));
    for(const s of [-1,1]){
      const seam=sections.slice(1,-1).map(([a,b,d])=>[s*b*w*.857,a*h,-.75*d]);
      hose(rest,dark,seam,.00165,16);
      hose(rest,trim,seam.map(([x,y,z])=>[x-.003*s,y,z-.0025]),.00065,16);
    }
  }
  for(const s of [-1,1]){
    const seat=group(cab,s*.39,.47,.10);
    box(seat,dark,0,-.108,0,.475,.11,.463,.042);
    for(const k of [-1,1])box(seat,black,k*.178,-.165,.002,.036,.038,.524,.009);
    cushion(seat,cloth,[[-.092,.197,.184,0],[-.074,.229,.235,0],[-.029,.242,.253,0],[.017,.238,.246,0],[.032,.213,.233,.001],[.035,.001,.001,0]]);
    for(const k of [-1,1]){
      soft(seat,cloth,k*.184,.01,-.001,.127,.124,.48);
      const wing=soft(seat,cloth,k*.169,.273,.195,.14,.503,.174);
      wing.rotation.x=.245;
    }
    const seatTop=(u,t)=>[u*(.152-.012*t),.036+.005*u*u+.006*(1-t)-.032*Math.exp(-t*22)
      +.003*Math.sin(PI*t*3)**2,-.219+t*.422];
    upholstery(seat,seatTop,true);
    for(const t of [.36,.372])hose(seat,cloth,[-1,-.5,0,.5,1].map(u=>seatTop(u,t)),.0014,8);
    for(const k of [-1,1]){
      const path=[[.191,.047,-.194],[.185,.066,-.123],[.183,.072,-.013],[.18,.068,.104]];
      hose(seat,trim,path.map(([x,y,z])=>[k*x,y,z]),.0013,12);
    }
    const back=group(seat,0,.025,.202,.235);
    cushion(back,cloth,[[-.045,.20,.066,0],[.004,.223,.086,0],[.128,.227,.093,0],[.241,.219,.08,0],[.35,.208,.072,0],[.452,.194,.066,0],[.49,.181,.061,0],[.52,.154,.049,0],[.536,.095,.032,0],[.542,.001,.001,0]]);
    const backTextile=(u,t)=>[u*(.146-.035*t),.012+t*.39-.014*t*u*u,-.095-.012*Math.sin(PI*t)+.02*t-.009*u*u];
    upholstery(back,backTextile,true);
    hose(back,cloth,[-1,-.5,0,.5,1].map(u=>backTextile(u,1)),.002,9);
    box(back,cloth,0,.205,.08,.34,.189,.038,.016);
    box(back,carpet,0,.281,.1,.325,.009,.005,.002);
    headrest(seat,0,.702,.33,.235,.20);
    const buckle=group(seat,-s*.244,.051,.13,-.34);
    box(buckle,black,0,0,0,.035,.095,.05,.009);
    box(buckle,red,0,.047,0,.029,.015,.04,.005);
    // Low-profile shoulder belt attached to the B-pillar trim.
    const belt=group(cab,s*.667,.784,.285,-.12);
    box(cab,dark,s*.744,.793,.265,.104,.416,.155,.039);
    box(cab,dash,s*.721,1.109,.242,.063,.298,.118,.026).rotation.z=s*.222;
    box(belt,dark,0,0,0,.006,.789,.046);
    box(belt,black,.011*s,.396,0,.046,.062,.078,.013);
    box(belt,trim,0,.109,0,.016,.048,.052,.006);
    box(belt,chrome,-s*.018,.099,0,.027,.014,.033,.003);
  }
  // Rear bench. The cargo guard follows the descending roof behind it.
  box(cab,dark,0,.369,.887,1.32,.154,.466,.049);
  box(cab,cloth,0,.465,.925,1.298,.12,.47,.052);
  const bench=group(cab,0,.496,1.144,.277);
  box(bench,cloth,0,.231,.005,1.314,.496,.144,.061);
  for(const s of [-1,1]){
    const seat=group(cab,s*.409,.53,.917);
    const basePanel=(u,t)=>[u*.17,.002+.012*u*u+.009*(1-t)-.033*Math.exp(-t*44)
      +.005*Math.sin(t*PI*3)**2,-.221+.412*t];
    upholstery(seat,basePanel,true);
    soft(seat,cloth,s*.187,-.019,0,.1,.118,.46);
    const back=group(bench,s*.409,0,0);
    const backPanel=(u,t)=>[u*(.169-.023*t),.018+.38*t-.022*u*u*t**4,
      -.074-.013*u*u-.011*Math.sin(PI*t)-.0045*Math.sin(PI*4*t)**2];
    upholstery(back,backPanel,true);
    soft(back,cloth,s*.187,.218,-.029,.101,.436,.142);
    headrest(cab,.414*s,1.045,1.285,.22,.149);
    // Two outboard retractors. Follow the bolster down to the sill anchor.
    const strap=material(0x1a1b1d,.94);
    const ribbon=[[.639,1.007,1.23],[.609,.973,1.196],[.569,.89,1.143],
      [.548,.747,1.092],[.543,.636,1.043],[.525,.535,1.009],[.53,.493,1.003]];
    const pts=[],idx=[];
    ribbon.forEach(([x,y,z],i)=>{
      for(const d of [-.021,.021])pts.push((x+d)*s,y,z+.29*d);
      if(i)idx.push(2*i-2,2*i-1,2*i,2*i,2*i-1,2*i+1)
    });
    const web=new T.BufferGeometry();
    web.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    web.setIndex(idx);web.computeVertexNormals();
    strap.side=T.DoubleSide;
    add(cab,web,strap,0,0,0);
    for(const d of [-.02,.02])hose(cab,trim,ribbon.map(([x,y,z])=>[(x+d)*s,y,z+d*.29]),.00085,24);
    box(cab,dark,.679*s,.982,1.257,.166,.072,.114,.021);
    box(cab,black,.637*s,1.009,1.227,.071,.025,.063,.009);
    const tab=group(cab,.545*s,.748,1.074,-.29);
    box(tab,black,0,0,0,.053,.037,.023,.006);
    box(tab,key,-s*.036,-.01,0,.023,.023,.005,.002);
    box(tab,black,-s*.038,-.01,-.002,.008,.012,.003);
    const lock=group(cab,.199*s,.537,1.032,-.39);
    box(lock,black,0,0,0,.051,.059,.053,.008);
    box(lock,red,0,.028,-.008,.036,.013,.029,.004);
    box(lock,trim,0,.029,.014,.033,.009,.007,.002);
    for(const [part,point,rows] of [[back,backPanel,4],[seat,basePanel,3]]){
      for(let i=1;i<rows;i++)for(const d of [-.007,0,.007]){
        const path=Array.from({length:9},(_,j)=>point(j/4-1,i/rows+d));
        hose(part,d?trim:dark,path,d ? .0007 : .00145,12);
      }
    }
    const bolster=group(bench,.185*s,.01,-.07);
    cushion(bolster,cloth,[[-.008,.031,.034,0],[.045,.042,.053,0],[.2,.044,.056,0],
      [.345,.042,.051,0],[.389,.036,.036,0],[.407,.025,.017,0],[.409,.001,.001,0]]);
    hose(bolster,dark,[[.021*s,.03,-.048],[.02*s,.2,-.054],[.019*s,.348,-.049],[.016*s,.386,-.037]],.00135);
  }
  // Folded-down centre armrest, hinge pins and the shadowed recess behind it.
  box(bench,dark,0,.221,-.076,.293,.407,.026,.011);
  box(bench,carpet,0,.22,-.092,.266,.368,.021,.009);
  box(bench,trim,0,.398,-.103,.066,.019,.011,.005);
  for(const s of [-1,1]){
    rod(cab,trim,[.111*s,.571,1.067],[.145*s,.571,1.067],.024,18);
    hose(cab,cloth,[[.11*s,.612,1.059],[.115*s,.611,.976],[.114*s,.611,.807],[.103*s,.607,.77]],.0021,18)
  }
  box(cab,cloth,0,.567,.921,.249,.092,.329,.036);
  for(const s of [-1,1]){
    hose(cab,dark,[[0,.596,.761],[s*.085,.596,.762],[s*.112,.596,.774],[s*.121,.596,.815],[s*.121,.596,1.034]],.0015,22);
  }
  box(cab,dark,0,.567,.755,.113,.021,.008,.003);
  // Door trims. The low grille is an inset perforated panel under
  // a tapered pull, with a small tweeter beside the rear release handle.
  const grille=mapped((c,w,h)=>{
    c.fillStyle='#292a2c';c.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=7)for(let x=y%14?4:0;x<w;x+=8){
      c.fillStyle='#48494b';c.beginPath();c.arc(x,y+1,2.5,0,2*PI);c.fill();
      c.fillStyle='#090a0c';c.beginPath();c.arc(x,y,2.5,0,2*PI);c.fill();
    }
  },384,384,0x1a1a1b,0,.84);
  for(const s of [-1,1]) {
    // Door cards are modelled in elevation, front of car to the left for +z glass.
    for(const rear of [false,true]){
      const door=group(cab,s*.79,rear?.05:0,rear?.767:-.109,0,-s*PI/2);
      const span=rear?.44:.424;
      const outline=pts=>pts.map(([u,y])=>[s*u*span,y]);
      const low=rear?.373:.308;
      const ridge=door;
      panel(ridge,dashTop,outline([[-1,.801],[-1,.911],[1,.95],[1,.851]]),-.034,.082,.011);
      panel(ridge,dark,outline([[-1,.896],[-1,.9],[1,.939],[1,.935]]),.056,.004,.001);
      panel(door,dashTop,outline([[-1,low],[rear?.57:1,low],[1,.639],[1,.883],[-1,.834]]),-.044,.077,.012);
      panel(door,lower,outline([[-.95,.544],[-.79,.62],[-.32,.673],[.85,.737],[.933,.691],[.894,.492],[.738,.46],[-.754,.489]]),.042,.011,.012);
      const insert=[[-.49,.671],[-.432,.687],[.55,.763],[.715,.755],[.763,.721],[.705,.569],[.642,.54],[-.176,.537]];
      panel(door,black,outline(insert),.048,.01,.011);
      panel(door,cloth,outline(insert),.054,.011,.008);
      hose(door,dark,outline([[-.397,.677],[.107,.716],[.557,.75],[.688,.742],[.736,.714],[.691,.592]])
        .map(([x,y])=>[x,y,.073]),.00165,26);
      const recess=[[-.733,.732],[-.755,.749],[-.75,.785],[-.712,.802],[-.45,.811],[-.402,.801],[-.395,.779],[-.44,.75],[-.54,.735]];
      panel(door,lower,outline(recess),.041,.006,.006);
      panel(door,black,outline(recess),.049,.003,.002);
      const handleX=u=>s*span*u;
      const release=[[-.632,.765],[-.626,.772],[-.61,.777],[-.575,.781],[-.49,.785],
        [-.457,.784],[-.443,.781],[-.44,.776],[-.444,.771],[-.459,.767],
        [-.491,.763],[-.58,.755],[-.612,.755],[-.625,.758]];
      panel(door,spokeMetal,outline(release),.054,.011,.005);
      hose(door,chrome,outline([[-.613,.772],[-.559,.776],[-.461,.777]]).map(([x,y])=>[x,y,.07]),.0015,9);
      box(door,dash,handleX(-.682),.767,.063,.022,.044,.016,.005).rotation.z=s*.22;
      box(door,trim,handleX(-.689),.778,.071,.011,.006,.002,.0009);
      if(rear){
        const tweeter=group(door,handleX(-.868),.748,.048);
        disc(tweeter,black,0,0,0,.03,.008);
        ring(tweeter,trim,0,0,.005,.027,.002);
        add(tweeter,new T.CircleGeometry(.025,32),grille,0,0,.005);
      }
      box(door,leather,0,.504,.072,span*1.595,.066,.114,.029);
      hose(door,trim,[[handleX(-.682),.516,.128],[handleX(-.437),.516,.13],[handleX(.332),.517,.13],[handleX(.712),.519,.128]],.001,14);
      const grip=[[-.449,.671,.07],[-.411,.657,.086],[-.307,.608,.107],
        [-.197,.565,.12],[-.092,.534,.12],[-.033,.528,.113]];
      const rail=grip.map(([u,y,z])=>[handleX(u),y,z]);
      hose(door,dark,rail.map(([x,y,z])=>[x,y,z-.004]),.019,24);
      hose(door,spokeMetal,rail,.016,24);
      hose(door,satin,rail.map(([x,y,z])=>[x,y+.007,z+.013]),.0022,18);
      soft(door,spokeMetal,handleX(-.058),.531,.112,.073,.035,.048);
      soft(door,dark,handleX(-.445),.665,.068,.064,.05,.041);
      const controls=group(door,-s*.53*span,.538,.089,-PI/2);
      box(controls,black,0,0,0,.122,.053,.01,.004);
      for(let j=0;j<(s===-1&&!rear?4:1);j++){
        const x=.041*(j%2)-.024,y=j<2?.011:-.011;
        box(controls,dash,x,y,.008,.037,.018,.012,.005);
        box(controls,alu,x+.009,y,.015,.003,.013,.001);
      }
      const speaker=group(door,-.712*span*s,rear?.44:.413,.046);
      box(speaker,black,0,0,0,.175,.131,.016,.007);
      box(speaker,dash,0,0,.007,.168,.125,.014,.006);
      face(speaker,grille,0,0,.0144,.156,.113);
    }
  }
  // Rectangular welded steel mesh, shaped upper corners, bolted at four points.
  const grid=material(0x303439,.39,.42);grid.name='cargo partition';
  const bars=group(cab,0,0,1.425);
  const profile=[[-.638,.686],[-.638,.954],[-.593,1.06],[-.468,1.187],[-.421,1.206],[0,1.219],[.421,1.206],[.468,1.187],[.593,1.06],[.638,.954],[.638,.686]];
  function edge(value,axis) {
    const pts=profile.slice(5).reverse();
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i];
      if((value-a[axis])*(value-b[axis])<=0&&b[axis]!==a[axis])
        return a[1-axis]+(b[1-axis]-a[1-axis])*(value-a[axis])/(b[axis]-a[axis]);
    }
    return 0;
  }
  for(let j=1;j<profile.length;j++){
    // A small overlap at welds keeps the tube end caps independent.
    const p=profile[j-1],q=profile[j],d=Math.hypot(q[0]-p[0],q[1]-p[1]);
    const a=p.map((x,k)=>x+.0014*(x-q[k])/d),b=q.map((x,k)=>x+.0014*(x-p[k])/d);
    rod(bars,grid,[...a,0],[...b,0],.009,10);
  }
  for(const h of [.686,.94])rod(bars,grid,[-.638,h,0],[.638,h,0],.009);
  for(let i=-15;i<=15;i++){
    const x=.041*i;
    rod(bars,grid,[x,.69,0],[x,edge(Math.abs(x),0),0],.0022,6);
  }
  for(let i=1;i<=12;i++){
    const y=.689+i*.041,w=edge(y,1);
    rod(bars,grid,[-w,y,.003],[w,y,.003],.00215,6);
  }
  for(const s of [-1,1]){
    for(const [x,y] of [[.607,1.036],[.638,.718]]) {
      box(bars,grid,x*s,y,.008,.065,.054,.016,.007);
      rod(bars,grid,[x*s,y,0],[(x+.093)*s,y-.093,0],.009);
      disc(bars,key,s*x,y,.019,.009,.008,6);
    }
  }
  batch(source,out);
  return out;
}

