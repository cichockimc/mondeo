// Mk4 pre-facelift, left-hand drive. Work in dashboard coordinates:
// +x passenger, +y up, +z towards the back of the car, in metres.
import * as T from 'three';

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
function gauges(c) {
  c.fillStyle='#101214'; c.fillRect(0,0,1400,620);
  function dial(x,y,r,count,major,scale,needle,title) {
    const a=i=>PI*(.81+1.38*i/count);
    const p=(i,k)=>[x+r*k*Math.cos(a(i)),y+r*k*Math.sin(a(i))];
    const g=c.createRadialGradient(x,y,20,x,y,r);
    g.addColorStop(0,'#27292b');g.addColorStop(1,'#111317');
    c.beginPath(); c.arc(x,y,r,0,2*PI); c.fillStyle=g;c.fill();
    for(let i=0;i<=count;i++) {
      const long=i%major===0;
      line(c,...p(i,long?.858:.91),...p(i,.966),'#e5eef3',long?4:2);
      if(long)label(c,String(i*scale),...p(i,.748),30);
    }
    label(c,title,x,y+99,17,'#deddda');
    if(scale<1) {
      for(let i=23;i<30;i++) {
        c.beginPath();c.arc(x,y,r*.933,a(i),a(i+1)-.014);
        c.strokeStyle='#f63525';c.lineWidth=11;c.stroke();
      }
    }
    c.shadowColor='#060608';c.shadowBlur=7;
    line(c,...p(needle,-.16),...p(needle,.94),'#ef3122',7);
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
    label(c,s===1?'½':'°C',x,y-15,15);
  }
  rect(c,591,217,218,237,5,'#100808','#36373a',4);
  rect(c,597,223,206,225,2,'#710c0a');
  const amber='#ff7763'; const txt=(s,y,size)=>label(c,s,700,y,size,amber,'monospace');
  txt('  9 °C     08:45 ',246,20);line(c,599,267,801,267,'#d23a29',2);
  txt('Zasięg',297,22);txt('648 km',342,34);
  line(c,599,378,801,378,'#d23a29',2);
  txt('  1543 km',400,22);txt('  74.2 km',431,22);
  label(c,'( ! )',699,493,26,'#fa4b28','Arial','bold');
}
function radio(c) {
  c.fillStyle='#a9aaab';c.fillRect(0,0,840,980);
  const gradient=c.createLinearGradient(0,0,0,50);
  gradient.addColorStop(0,'#dbdddf');gradient.addColorStop(.15,'#c3c4c5');gradient.addColorStop(.9,'#9d9d9e');
  function button(x,y,w,h,txt='',sz=15) {
    c.save(); c.translate(x,y);c.scale(1,h/50);
    rect(c,0,0,w,50,9,gradient,'#373737',2.3);
    c.restore();
    if(txt) label(c,txt,x+w/2,y+h*.49,sz,'#252728','Arial','bold');
  }
  for(let i=0;i<3;i++)button(134+i*201,20,170,53,['▴     ▾','','▴     ▾'][i],17);
  label(c,'△',420,48,40,'#ab2117','Arial','bold');
  rect(c,96,111,648,327,54,'#4d5155','#f0f1f2',4);
  rect(c,104,119,632,295,47,'#b8b9ba','#181c1e',3);
  button(357,128,126,17,'⏏',13);
  rect(c,212,155,416,12,6,'#18191b','#6b6c6f',2);
  rect(c,231,184,378,43,3,'#361614','#5a5b5b',4);
  label(c,' FM1  TROJKA    08:45',420,206,26,'#ff6654','monospace','bold');
  for(let i=0;i<5;i++){
    button(128,165+42*i,74,42,['CD','AUX','FM','AM','TA'][i]);
    button(638,165+42*i,74,42,['MENU','SCAN','◀◀','▶▶','☎'][i],14);
  }
  label(c,'6000 CD',275,244,14,'#303339','Arial','bold');
  for(let i=0;i<3;i++){
    button(231,260+43*i,94,30,String(i+1));button(515,260+43*i,94,30,String(i+4));
  }
  button(336,364,44,32,'–',19);button(460,364,44,32,'+',19);
  rect(c,152,468,536,211,32,'#999a9b','#47484b',4);
  for(let i=0;i<3;i++) {
    button(236+124*i,473,123,48,['AUTO','♨','A/C'][i],18);
    button(236+124*i,616,123,48,['↻','OFF','❄'][i],16);
  }
  rect(c,238,527,365,82,4,'#271517','#74777b',3);
  label(c,'20.5°      20.5°',420,566,34,'#ff6950','monospace','bold');
  label(c,'▂▄▆',422,556,17,'#ff6950');
  label(c,'AUTO',422,589,13,'#ff6950','Arial','bold');
  for(const x of [156,606]) {
    button(x,474,77,45,'▴');button(x,521,77,40,'▾');
  }
  line(c,57,710,783,710,'#45484b',5);
  rect(c,122,719,596,193,19,'#a4a6a7','#242629',9);
  rect(c,332,875,176,39,19,'#3f4143');
  rect(c,342,881,156,17,7,'#e2e4e5');
  for(const x of [76,764])line(c,x,75,x,933,'#d8dadb',5);
  line(c,77,933,763,933,'#d8dadb',5);
}
function panelLights(c,w,h,source) {
  // Backlight the displays without making the whole faceplate glow at night.
  c.fillStyle='#000';c.fillRect(0,0,w,h);
  for(const [x,y,width,height] of [[233,186,374,39],[240,529,361,78]]){
    c.drawImage(source.image,x,y,width,height,x,y,width,height);
  }
  label(c,"△",420,48,40,"#d72a1a","Arial","bold");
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
function weave(c,w,h){
  c.fillStyle='#525963';c.fillRect(0,0,w,h);
  for(let j=0;j<32;j++)for(let i=0;i<32;i++){
    const x=8*i+(j%2)*4,y=j*8;
    c.fillStyle='#a2a5a8';c.fillRect(x,y,5,3);
    c.fillStyle='#858992';c.fillRect(x+2,y+4,5,2);
    c.fillStyle='#383d43';c.fillRect(x,y+4,2,3);
  }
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
  const a=[],uv=[],idx=[],n=20;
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
    cloth=material(0x383d46,.91),inset=mapped(weave,256,256,0x666c74,0,.9),
    speedo=mapped(gauges,1400,620,0x18191c,.58),cd=mapped(radio,840,980,0xaeb0b2,.19),
    badge=mapped(oval,500,200,0x13234a,.1,.27);
  cloth.name='seat bolsters';inset.name='Trend cloth';cd.name='6000CD and EATC';
  speedo.name='diesel cluster';badge.name='steering oval';
  if(cd.map){cd.emissiveMap=texture(840,980,(c,w,h)=>panelLights(c,w,h,cd.map));cd.emissiveIntensity=.84;}
  if(inset.map){inset.map.wrapS=inset.map.wrapT=T.RepeatWrapping;inset.map.repeat.set(2.9,3.6);}
  // Fine-grain dash and leather. A repeatable texture avoids noise differences between exports.
  const grain=texture(256,256,(ctx,w,h)=>{
    const pix=ctx.createImageData(w,h);
    let n=1347;
    for(let i=0;i<pix.data.length;i+=4){
      n=(1664525*n+1013904223)>>>0;
      pix.data[i]=pix.data[i+1]=pix.data[i+2]=187+(n>>>26);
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
  box(cab,carpet,0,.261,.067,1.53,.07,2.012,.022);
  box(cab,carpet,0,.47,1.355,1.28,.36,.424,.065);
  box(cab,carpet,0,.642,1.797,1.30,.062,.84,.023);
  for(const side of [-1,1]){
    box(cab,dark,.67*side,.771,1.79,.113,.184,.79,.046);
    box(cab,dark,.715*side,.442,-.76,.127,.307,.393,.041);
    box(cab,dark,.795*side,.549,.061,.094,.51,1.951,.043);
    box(cab,dark,.748*side,.818,1.352,.183,.280,.636,.05);
    box(cab,dark,.664*side,.881,1.826,.144,.213,.566,.041);
    box(cab,carpet,.387*side,.302,-.4,.55,.016,.655,.008);
  }
  // Upper dashboard rolls down to the door cards. The binnacle and vents
  // stand proud of it, with a deep recessed cluster rather than a flat decal.
  box(cab,dash,0,.806,-.699,1.57,.172,.396,.071);
  box(cab,dash,0,.834,-.875,1.345,.09,.298,.041);
  box(cab,dark,0,.636,-.677,1.54,.256,.376,.07);
  box(cab,carpet,0,.446,-.812,1.48,.292,.124,.042);
  for(const side of [-1,1]){
    const slit=box(cab,black,side*.335,.891,-.809,.516,.006,.035,.003);
    slit.rotation.y=side*.048;
    for(let i=0;i<3;i++) box(cab,dash,side*.335,.895,-.82+i*.011,.51,.003,.004).rotation.y=side*.048;
  }
  box(cab,black,.431,.636,-.488,.482,.184,.048,.022);
  box(cab,dark,.431,.634,-.478,.478,.179,.032,.015);
  box(cab,black,.431,.691,-.458,.124,.033,.021,.01);
  box(cab,trim,.431,.687,-.444,.108,.015,.012,.005);
  panel(cab,alu,[[.193,.81],[.573,.79],[.608,.78],[.634,.753],[.63,.746],[.231,.748]],-.518,.02,.004);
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
    ring(hood,black,x,y,.017,.063,.0046,48);
    ring(hood,chrome,x,y,.022,.063,.0016,48);
    disc(hood,trim,x,y,.018,.008); disc(hood,chrome,x,y,.021,.0056);
  }
  box(hood,black,0,-.075,.033,.352,.036,.052,.016);
  // Four circular directional vents with rotatable centre paddles.
  function vent(x,y,z,angle){
    const p=group(cab,x,y,z,-.225,-Math.sign(x)*.08);
    disc(p,dash,0,0,-.027,.054,.095);
    ring(p,trim,0,0,.021,.046,.006);
    ring(p,chrome,0,0,.025,.0436,.0022);
    disc(p,black,0,0,.021,.041);
    p.rotation.z=angle;
    for(const j of [-2,-1,0,1,2])box(p,dark,0,j*.013,.026,2*Math.sqrt(.039**2-(j*.013)**2),.01,.006,.0026);
    box(p,black,0,0,.03,.069,.012,.009,.004);
    soft(p,chrome,0,0,.036,.039,.008,.009);
  }
  soft(cab,dash,0,.856,-.608,.43,.186,.314);
  for(const s of [-1,1]){
    vent(s*.08,.868,-.482,s*.146);
    vent(s*.666,.78,-.506,s*1.07);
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
  const panelRoot=group(cab,0,.65,-.424,-.335);
  const shape=[[-.111,.159],[-.07,.164],[0,.166],[.07,.164],[.111,.159],[.137,.151],[.162,.107],[.16,.087],[.124,.044],[.113,-.16],[-.113,-.16],[-.124,.044],[-.16,.087],[-.162,.107],[-.137,.151]];
  panel(panelRoot,dark,shape,-.17,.155,.009);
  panel(panelRoot,alu,shape,-.011,.009,.005);
  face(panelRoot,cd,0,0,.0036,.224,.316);
  for(const [x,y,r] of [[0,.059,.0188],[-.089,-.045,.013],[.089,-.045,.013]]){
    disc(panelRoot,black,x,y,.006,r+.001,.006);
    disc(panelRoot,chrome,x,y,.012,r,.01);
    disc(panelRoot,alu,x,y,.018,r-.002,.004);
    ring(panelRoot,chrome,x,y,.019,r-.002,.001,26);
    box(panelRoot,trim,x,y+r*.6,.0205,.0015,.004,.001);
  }
  for(const s of [-1,1]){
    hose(panelRoot,key,[[s*.113,.143,.004],[s*.128,.14,.004],[s*.15,.098,.004],[s*.121,.061,.004],[s*.114,.069,.004]],.0011,16);
    box(panelRoot,chrome,s*.105,-.216,.036,.011,.15,.021,.005).rotation.x=-.86;
  }
  // The wheel and its spokes share the same inclined axis as the column.
  const wheel=group(cab,center,.80,-.26,-.438);
  const rim=leather.clone();rim.name='stitched wheel';
  ring(wheel,rim,0,0,0,.17,.018,72);
  ring(wheel,trim,0,0,.007,.154,.0012,64);
  for(let i=0;i<88;i++){
    const a=2*PI*i/88;
    if(Math.abs(Math.sin(a))<.2 || (Math.sin(a)<0&&Math.abs(Math.cos(a))>.43))continue;
    rod(wheel,trim,[.153*Math.cos(a),.153*Math.sin(a),.008],[.153*Math.cos(a+.033),.153*Math.sin(a+.033),.008],.00072,4);
  }
  for(const s of [-1,1]){
    const grip=soft(wheel,rim,s*.154,.058,.001,.036,.073,.044);grip.rotation.z=s*.29;
    const top=[[.057,.042],[.098,.039],[.155,.036],[.165,.022],[.165,-.008],[.109,-.012],[.085,-.023],[.071,-.104],[.044,-.106]];
    const lower=[[.052,-.073],[.099,-.098],[.114,-.112],[.089,-.133],[.05,-.109]];
    const reflect=pts=>pts.map(([x,y])=>[x*s,y]);
    panel(wheel,rim,reflect(top),-.022,.033,.005);
    panel(wheel,rim,reflect(lower),-.022,.033,.005);
    panel(wheel,alu,reflect([[.065,.042],[.092,.039],[.124,.034],[.127,-.006],[.094,-.011],[.078,-.078],[.109,-.103],[.09,-.129],[.058,-.103],[.045,-.048]]),.01,.012,.003);
    const buttons=group(wheel,s*.10,.015,.027);buttons.rotation.z=-s*.07;
    box(buttons,trim,0,0,0,.039,.037,.005,.002);
    box(buttons,alu,0,0,.002,.037,.035,.005,.002);
    box(buttons,trim,0,0,.005,.018,.016,.005,.002);
    box(buttons,chrome,0,0,.008,.015,.013,.004,.002);
    for(let j=0;j<4;j++){
      const a=.0112;
      const mark=box(buttons,dark,(j%2?0:j===0?1:-1)*a,(j%2===0?0:j===1?1:-1)*a,.006,.006,.0015,.001);
      mark.rotation.z=(j%2===0?1:0)*PI*.5;
    }
    const stalk=group(cab,center+s*.067,.737,-.382,-.05);
    rod(stalk,dark,[0,0,0],[s*.102,.043,.028],.009);
    rod(stalk,leather,[s*.061,.026,.017],[s*.102,.043,.028],.014,16,.017);
    for(const j of [.081,.096])rod(stalk,trim,[s*j,j*.421,j*.27],[s*(j+.002),j*.421+.001,j*.27+.0005],.017,16);
  }
  rod(cab,dark,[center,.70,-.512],[center,.797,-.257],.068,32,.051);
  const horn=group(wheel,0,-.009,.003);
  panel(horn,leather,[[-.074,.038],[-.054,.048],[0,.053],[.054,.048],[.074,.038],[.077,.003],[.058,-.084],[.046,-.095],[-.046,-.095],[-.058,-.084],[-.077,.003]],-.012,.043,.008);
  soft(horn,rim,0,.017,.034,.167,.08,.033);
  box(horn,dark,0,-.069,.04,.049,.011,.003,.001);
  for(const s of [-1,1]){
    hose(horn,dark,[[s*.056,.017,.045],[s*.061,.014,.045],[s*.067,.015,.045]],.0007,5);
    hose(horn,dark,[[s*.057,.014,.045],[s*.061,.011,.045],[s*.066,.012,.045]],.0007,5);
  }
  const srs=mapped((c)=>{c.fillStyle='#202227';c.fillRect(0,0,256,64);label(c,'AIRBAG',128,32,40,'#57595a','Arial','bold');},256,64,0x202227);
  srs.name='airbag emblem';
  face(horn,srs,0,-.069,.042,.046,.01);
  soft(horn,chrome,0,.012,.05,.068,.029,.009);
  const logo=add(horn,new T.CircleGeometry(1,48),badge,0,.012,.055);
  logo.scale.set(.031,.0125,1);
  for(const [x,h,w] of [[-.53,.071,.055],[-.424,.071,.063],[-.317,.108,.041]]){
    rod(cab,black,[x,.507,-.692],[x,.377,-.603],.009);
    const ped=group(cab,x,.376,-.60,-.36);
    box(ped,dark,0,0,0,w,h,.017,.007);
    for(let k=-2;k<=2;k++)box(ped,trim,k*w/6,0,.01,.003,h*.85,.003);
  }
  // Manual shift console, leather gaiter, handbrake and twin drinks recess.
  box(cab,dark,0,.364,-.009,.249,.202,.952,.031);
  box(cab,trim,0,.456,-.134,.226,.033,.723,.016);
  box(cab,alu,0,.473,-.102,.203,.009,.602,.004);
  box(cab,dark,0,.469,-.390,.212,.035,.074,.012);
  box(cab,chrome,0,.48,-.2,.158,.013,.172,.006);
  box(cab,black,0,.486,-.2,.148,.015,.163,.007);
  const shifter=group(cab,0,.488,-.20);
  cushion(shifter,leather,[[0,.068,.075,0],[.017,.061,.07,-.002],[.023,.058,.058,.002],[.046,.046,.047,.011],[.058,.038,.044,.004],[.069,.026,.028,.013],[.085,.017,.017,.012]]);
  for(const s of [-1,1])hose(shifter,trim,[[.053*s,.008,.066],[.039*s,.031,.058],[.021*s,.064,.041],[.01*s,.084,.026]],.0011,8);
  rod(shifter,chrome,[0,.081,.012],[0,.117,.014],.016,24);
  rod(shifter,black,[0,.101,.014],[0,.121,.014],.019,24);
  soft(shifter,leather,0,.139,.014,.062,.075,.062);
  const lever=group(shifter,0,.139,.014,-.92);
  soft(lever,chrome,0,0,.027,.051,.055,.021);
  const gears=mapped((c)=>{
    c.fillStyle='#b8bbbe';c.fillRect(0,0,256,256);
    for(const [x,a,b] of [[39,'R',''],[98,'1','2'],[157,'3','4'],[216,'5','6']]){
      label(c,a,x,44,37,'#15181d','Arial','bold');label(c,b,x,212,37,'#15181d','Arial','bold');
      line(c,x,75,x,b?181:128,'#15181d',6);
    }
    line(c,39,128,216,128,'#15181d',6);
  },256,256,0xb8bbbe);
  gears.name='six-speed pattern';
  add(lever,new T.CircleGeometry(.021,32),gears,0,0,.038);
  box(cab,chrome,.038,.482,.077,.108,.011,.206,.005);
  box(cab,black,.038,.488,.077,.1,.009,.196,.004);
  for(const z of [.035,.12]) {
    const cup=group(cab,.038,.49,z,-PI/2);
    ring(cup,dark,0,0,0,.043,.005);
    disc(cup,black,0,0,.004,.041);
  }
  rod(cab,black,[-.083,.47,.217],[-.088,.528,.01],.021,16,.016);
  rod(cab,leather,[-.088,.526,.104],[-.088,.528,-.021],.017,20);
  rod(cab,chrome,[-.088,.528,-.021],[-.088,.528,-.029],.011,20);
  box(cab,dark,0,.464,.302,.213,.189,.282,.032);
  box(cab,leather,0,.566,.30,.232,.072,.306,.033);
  // Seat facings are separate contoured cloth patches. Their UV scale keeps
  // the characteristic fine crosshatch visible in passenger views.
  function upholstery(p,point,flip=false){
    const a=[],uv=[],ix=[];
    for(let j=0;j<=12;j++) for(let i=0;i<=10;i++){
      const u=i/10,t=j/12;
      a.push(...point(2*u-1,t));uv.push(u,t);
      if(i<10&&j<12){
        const k=11*j+i;
        if(flip) ix.push(k,k+11,k+1,k+1,k+11,k+12);
        else ix.push(k,k+1,k+11,k+1,k+12,k+11);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(a,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(ix);geo.computeVertexNormals();add(p,geo,inset,0,0,0);
    for(const s of [-1,1])hose(p,cloth,Array.from({length:7},(_,i)=>point(s,i/6)),.0032,10);
  }
  function headrest(p,x,y,z,w,h){
    for(const s of [-1,1]){
      rod(p,chrome,[x+.055*s,y-h*.5-.096,z],[x+.055*s,y,z],.006);
      rod(p,dark,[x+.055*s,y-h*.5-.066,z],[x+.055*s,y-h*.5-.04,z],.013);
    }
    const rest=group(p,x,y,z,-.15);
    cushion(rest,cloth,[[-.515*h,.002,.001,0],[-.49*h,w*.29,.042,0],[-.42*h,w*.449,.055,0],[-.22*h,w*.498,.063,0],[h*.16,w*.5,.066,0],[h*.34,w*.45,.059,0],[h*.46,w*.331,.038,0],[h*.51,w*.002,.001,0]]);
    for(const s of [-1,1])hose(rest,trim,[[s*.404*w,-.4*h,-.032],[s*.432*w,.04*h,-.041],[s*.36*w,.39*h,-.025]],.0016,10);
  }
  for(const s of [-1,1]){
    const seat=group(cab,s*.39,.47,.10);
    box(seat,dark,0,-.108,0,.475,.11,.463,.042);
    for(const k of [-1,1])box(seat,black,k*.178,-.165,.002,.036,.038,.524,.009);
    cushion(seat,cloth,[[-.092,.197,.184,0],[-.074,.229,.235,0],[-.029,.242,.253,0],[.017,.238,.246,0],[.032,.213,.233,.001],[.035,.001,.001,0]]);
    for(const k of [-1,1]){
      soft(seat,cloth,k*.191,.01,-.001,.11,.124,.477);
      const wing=soft(seat,cloth,k*.169,.273,.195,.14,.503,.174);
      wing.rotation.x=.245;
    }
    const seatTop=(u,t)=>[u*(.158-.012*t),.036+.01*u*u+.009*(1-t)-.055*Math.exp(-t*22),-.224+t*.447];
    upholstery(seat,seatTop,true);
    hose(seat,cloth,[-1,-.5,0,.5,1].map(u=>seatTop(u,.365)),.0014,8);
    const back=group(seat,0,.025,.202,.235);
    cushion(back,cloth,[[-.045,.20,.066,0],[.004,.223,.086,0],[.128,.227,.093,0],[.241,.219,.08,0],[.35,.208,.072,0],[.452,.194,.066,0],[.49,.181,.061,0],[.52,.154,.049,0],[.536,.095,.032,0],[.542,.001,.001,0]]);
    const backTextile=(u,t)=>[u*(.146-.035*t),.012+t*.365,-.095-.012*Math.sin(PI*t)+.02*t-.009*u*u];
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
    upholstery(seat,(u,t)=>[u*.17,.002+.012*u*u+.009*(1-t)-.033*Math.exp(-t*44),-.221+.412*t],true);
    soft(seat,cloth,s*.187,-.019,0,.1,.118,.46);
    const back=group(bench,s*.409,0,0);
    upholstery(back,(u,t)=>[u*(.169-.023*t),.027+.34*t,-.072-.013*u*u-.011*Math.sin(PI*t)],true);
    soft(back,cloth,s*.187,.218,-.029,.101,.436,.142);
    headrest(cab,.414*s,1.063,1.285,.209,.142);
    box(bench,black,.618*s,.347,-.083,.043,.261,.008).rotation.z=-s*.115;
    box(bench,black,.632*s,.47,-.044,.059,.018,.092,.008);
    box(cab,red,.199*s,.541,1.032,.038,.021,.034,.005);
  }
  box(bench,dark,0,.217,-.067,.296,.437,.03,.014);
  box(bench,cloth,0,.218,-.079,.285,.423,.056,.026);
  box(bench,dark,0,.408,-.108,.067,.019,.011,.005);
  box(cab,cloth,0,.557,.938,.254,.084,.312,.034);
  // Door trims
  for(const s of [-1,1]) {
    // Door cards are modelled in elevation, front of car to the left for +z glass.
    for(const rear of [false,true]){
      const door=group(cab,s*.79,rear?.05:0,rear?.767:-.109,0,-s*PI/2);
      const span=rear?.44:.424;
      const outline=pts=>pts.map(([u,y])=>[s*u*span,y]);
      const low=rear?.373:.308;
      const ridge=door;
      panel(ridge,dash,outline([[-1,.801],[-1,.911],[1,.95],[1,.851]]),-.034,.082,.011);
      panel(ridge,dark,outline([[-1,.896],[-1,.9],[1,.939],[1,.935]]),.056,.004,.001);
      panel(door,dash,outline([[-1,low],[rear?.57:1,low],[1,.639],[1,.883],[-1,.834]]),-.044,.077,.012);
      panel(door,dark,outline([[-.95,.544],[-.79,.62],[-.32,.673],[.85,.737],[.933,.691],[.894,.492],[.738,.46],[-.754,.489]]),.042,.011,.012);
      panel(door,alu,outline([[-.348,.755],[-.257,.786],[.67,.815],[.853,.807],[.781,.794],[-.297,.749]]),.046,.005,.004);
      panel(door,black,outline([[-.745,.746],[-.762,.798],[-.451,.814],[-.379,.795],[-.416,.74],[-.708,.724]]),.046,.004,.006);
      hose(door,chrome,[[-.661*span*s,.747,.058],[-.595*span*s,.752,.069],[-.504*span*s,.769,.07],[-.482*span*s,.784,.055]],.014,9);
      box(door,dark,-.71*span*s,.765,.065,.026,.046,.016,.005);
      box(door,dark,0,.502,.073,span*1.595,.065,.119,.03);
      hose(door,alu,[[-.43*s*span,.667,.043],[-.366*s*span,.641,.09],[-.158*s*span,.567,.118],[.03*s*span,.525,.1]],.019,11);
      const controls=group(door,-s*.53*span,.538,.089,-PI/2);
      box(controls,black,0,0,0,.122,.053,.01,.004);
      for(let j=0;j<(s===-1&&!rear?4:1);j++){
        const x=.041*(j%2)-.024,y=j<2?.011:-.011;
        box(controls,dash,x,y,.008,.037,.018,.012,.005);
        box(controls,alu,x+.009,y,.015,.003,.013,.001);
      }
      const speaker=group(door,-.736*span*s,.411,.053);
      disc(speaker,black,0,0,0,.073);
      ring(speaker,trim,0,0,.002,.074,.003);
      for(let j=-6;j<=6;j++)box(speaker,dark,0,j*.009,.003,Math.sqrt(.067**2-(j*.009)**2)*2,.005,.002);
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

