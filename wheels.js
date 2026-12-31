// All profiles and embossed plate drawings below are dimensioned in millimetres.
import * as T from 'three';

export const registration = 'WE 5092T'; // Warszawa, Mokotów.
const tau = 2 * Math.PI;
const material = (color, metalness = .1, roughness = .5, extra = {}) =>
  new T.MeshStandardMaterial({color, metalness, roughness, ...extra});

// The narrow space above the tread is shielded from the studio lights.
export const archLiner = material(0x090a0b, 0, .97, {
  name:'Nadkole', side:T.DoubleSide, envMapIntensity:.08
});

function mesh(parent, name, geometry, mat) {
  const obj = new T.Mesh(geometry, mat);
  obj.name = name;
  parent.add(obj);
  return obj;
}

function surface(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'), w, h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// Indexed patches share one draw call for the entire formed plastic wheel cover.
function patches() {
  const p = [], uv = [], rgb = [], index = [];
  function grid(n, m, point) {
    const start = p.length / 3;
    for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) {
      const [r, a, z, k = 1, v = i/m, dx = 0, dy = 0] = point(i, j/n);
      p.push((dx+r*Math.cos(a))*.001, (dy+r*Math.sin(a))*.001, z*.001);
      uv.push(1-j/n, v);
      rgb.push(k,k,k);
      if (j && i) {
        const d = start + i*(n+1)+j, b = d-n-1;
        index.push(b-1, d-1, d, b-1, d, b);
      }
    }
  }
  function lathe(rows, n = 84, x = 0, y = 0) {
    grid(n,rows.length-1,(i,t) => {
      const [r,z,k,v] = rows[i];
      return [r,t*tau,z,k,v,x,y];
    });
  }
  function finish(weld = false) {
    // Shared boundaries at the vent patches need common normals. The tyre
    // retains separate seam UVs at one revolution for the sidewall texture.
    if (weld) {
      const pointId = new Map(), remap=[];
      for (let i=0;i<p.length;i+=3) {
        const key = p.slice(i,i+3).map(v=>Math.round(v*1e7)).join(',');
        if (!pointId.has(key)) {
          const j = pointId.size;
          pointId.set(key,j);
          for (let k=0;k<3;k++) {
            p[3*j+k] = p[i+k];
            rgb[3*j+k] = rgb[i+k];
          }
          uv[2*j] = uv[2*i/3]; uv[2*j+1] = uv[2*i/3+1];
        }
        remap.push(pointId.get(key));
      }
      p.length = rgb.length = 3*pointId.size;
      uv.length = 2*pointId.size;
      for (let i=0;i<index.length;i++) index[i]=remap[index[i]];
    }
    const g = new T.BufferGeometry();
    for (const [attr,array,size] of [['position',p,3],['color',rgb,3],['uv',uv,2]]) {
      g.setAttribute(attr, new T.Float32BufferAttribute(array, size));
    }
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  }
  // Build the flat web with actual openings, then sweep each moulded edge
  // down into the steel wheel. All rings use the same local point order.
  function cover(outer, holes, height) {
    const loops = [outer, ...holes.map(h => h[0])];
    const start=p.length/3;
    for (const loop of loops) for (const v of loop) {
      p.push(v.x*.001,v.y*.001,height(v.length())*.001);
      rgb.push(1,1,1); uv.push(0,0);
    }
    for (const [a,b,c] of T.ShapeUtils.triangulateShape(outer,loops.slice(1)))
      index.push(start+a,start+b,start+c);
    for (const rings of holes) {
      const n = rings[0].length;
      grid(n,rings.length-1,(i,t)=>{
        const v=rings[i][Math.round(t*n)%n];
        return [v.length(),v.angle(),height(v.length())-(v.depth||0),v.shade];
      });
    }
  }
  return {grid,lathe,cover,finish};
}

function tyreMap() {
  const map = surface(2048,400,(c,w,h) => {
    c.fillStyle = '#27282a';
    c.fillRect(0,0,w,h);
    c.fillStyle = '#2e2e2f';
    c.fillRect(0,100,w,200);
    // ContiPremiumContact 2. At positive z the outboard shoulder is
    // braced against cornering loads. The inner rib has longer swept cuts.
    for (const sign of [-1,1]) {
      c.save();
      c.translate(0,200);
      c.scale(1,sign);
      for (let i=-1;i<=64;i++) {
        const x=i*32+sign*7+1.8*Math.sin(i*Math.PI/2);
        function sipe(a,b,d,e,width) {
          c.beginPath(); c.moveTo(x+a,b);
          c.bezierCurveTo(x+a+1,b+11,x+d-1,e-9,x+d,e);
          c.lineWidth=width+1.8; c.strokeStyle='#383838'; c.stroke();
          c.lineWidth=width; c.strokeStyle='#101012'; c.stroke();
        }
        sipe(0,65,sign>0?8:14,108,4.1);
        sipe(15,69,sign>0?22:28,100,1.4);
        if(sign<0) sipe(1,27,14,66,3.5);
        else sipe(6,27,10,39,1.9);
        // Arrow-shaped drainage notches cut only into one side of the ribs.
        c.fillStyle='#111214';
        c.beginPath();
        c.moveTo(x,67);c.lineTo(x+8,67);c.lineTo(x-3,54);c.fill();
      }
      c.restore();
    }
    c.save();
    c.scale(1.15,1);
    c.textAlign = 'center';
    for (const [x,label,size] of [[.75,'215/55 R16',28],[.25,'Continental',35],[.52,'ContiPremiumContact 2',15],[.915,'93 V    RADIAL   TUBELESS',13],[.08,'OUTSIDE',14]]) {
      c.font = 'bold '+size+'px '+(size===35?'Georgia,serif':'Arial,sans-serif');
      c.fillStyle='#141416'; c.fillText(label,x*w/1.15+1,356+size*.32);
      c.fillStyle='#393a3a'; c.fillText(label,x*w/1.15,355+size*.32);
    }
    c.restore();
    for (let i=0;i<512;i++) {
      c.fillStyle='#303032';
      c.fillRect(i*w/512,315,1.25,i%8?8:12);
    }
    for (let i=0;i<6;i++) {
      const x=w*(i+.3)/6;
      c.fillStyle='#3a3b3c';
      c.beginPath(); c.moveTo(x,310); c.lineTo(x+6,319); c.lineTo(x-6,319); c.fill();
    }
  });
  map.wrapS = T.RepeatWrapping;
  return map;
}

function tyre() {
  const p=patches();
  const wall = [
    [201,84,.25,0],[210,91,.5,6],[218,95,.7,10],[222,98,.9,14],
    [224,99.5,1,15],[226,99,.9,16],[232,102,1,20],[235,104.2,1,23],
    [236,103.5,.85,24],[250,106.7,1,36],[264,107.5,1,52],[277,106.6,1,66],
    [280,107,1,68],[281,106,.8,69],[286,105,1,74],[296,102.5,1,83],
    [304,99,1,91],[311,94,1,98],[316.2,88,1,104],[318.8,80,1,112]
  ];
  const tread = [[320.1,70,1,120]];
  for (const z of [56,18]) {
    const r = z===56 ? 320.9 : 321.4;
    tread.push([r,z+5,1,190-z-5],[r-.7,z+4,.7,190-z-4],[r-7,z+2.3,.19,190-z-2.3],
      [r-7,z-2.3,.19,190-z+2.3],[r-.7,z-4,.68,190-z+4],[r,z-5,1,190-z+5]);
  }
  const half = [...wall,...tread];
  p.lathe([...half,[321.45,0,1,200],...half.slice().reverse().map(([r,z,k,v])=>[r,-z,k,400-v])]
    .map(([r,z,k,v]) => [r,z,k,v/400]),96);
  const map = tyreMap();
  const tyre=p.finish();
  const {position,color}=tyre.attributes;
  // A short contact patch on the road and occlusion under the wing.
  // Preserve the tyre centre and the nominal outside diameter.
  for(let i=0;i<position.count;i++) {
    const y=position.getY(i), z=Math.abs(position.getZ(i)), h=y+.32145;
    if(h<.032) position.setY(i,h*T.MathUtils.smoothstep(h,.004,.032)-.32145);
    const shade=1-.67*T.MathUtils.smoothstep(y,.15,.316)*(1-.65*T.MathUtils.smoothstep(z,.085,.108))
                 -.42*(1-T.MathUtils.smoothstep(h,0,.047));
    const k=color.getX(i)*shade;
    color.setXYZ(i,k,k,k);
  }
  tyre.computeVertexNormals();
  return [tyre,material(0xffffff,0,.85,{vertexColors:true,map,bumpMap:map,bumpScale:.0018})];
}

// Ford 7S71-1130-BF. The long scoops and short peripheral slots overlap
// radially. Use a quarter-pitch seam so neither opening crosses the sector.
function wheelTrim() {
  const p=patches(), step=tau/7, pitch=12;
  const crown=r=>112-15*((r-80)/135)**2;
  const polar=(r,a)=>new T.Vector2(r*Math.cos(a),r*Math.sin(a));
  p.lathe([[.01,105,.66],[28,105,.69],[29,106,.69],[30,106,.58],[32,108,.7],[37,111,.98],
    [41,111.5],[44,111],[47,109.5],[49,109],[52,110],[56,crown(56)]],7*pitch);
  p.lathe([[212,crown(212)],[213,97],[214,95],[214,91,.75],[213,88,.56]],7*pitch);
  // [distance along the centreline, half-width] at the lip and at the throat.
  const main=[[66,0],[66,6],[67.5,9],[70,10],[95,17],[127,25],[151,28],[166,28],
    [180,25.5],[195,20],[202,16],[204,13],[204.5,0]];
  const throat=[[71,0],[71,5],[72,7],[74,8],[96,13],[126,19],[148,21],[161,21],
    [173,19],[182,16],[187,13],[188,11],[188.5,0]];
  const slot=[[181,0],[180,21],[181,25],[185,29],[194,38],[199,42],[201,42],
    [203,39],[207,26],[209,13],[209.5,0]];
  const slit=[[186,0],[185,19],[186,22],[188,24],[191,27],[193,29],[194,29],
    [195,27],[197,19],[198,10],[198.5,0]];
  const bore = (r)=>Array.from({length:16},(_,i)=>[69+r*Math.cos(tau*i/16),-r*Math.sin(tau*i/16)]);
  const mirror=half=>half.concat(half.slice(1,-1).reverse().map(([x,y])=>[x,-y]));
  function mould(angle, rim, opening, drop) {
    const axis=polar(1,angle);
    return [[0,0,1],[.09,.02,.98],[.23,.13,.94],[.81,.74,.63],[1,1,.29]].map(([t,d,k])=>
      rim.map(([x,y],i)=>{
        const u=x+t*(opening[i][0]-x),v=y+t*(opening[i][1]-y);
        const pt=new T.Vector2(u*axis.x-v*axis.y,v*axis.x+u*axis.y);
        pt.depth=d*drop;pt.shade=k;return pt;
      }));
  }
  for (let j=0;j<7;j++) {
    const a=j*step-Math.PI/2, b=a+step/2;
    const arc=r=>Array.from({length:pitch+1},(_,i)=>polar(r,a+step*(i/pitch-.25)));
    p.cover([...arc(212),...arc(56).reverse()],[
      mould(a,mirror(main),mirror(throat),19),
      mould(b,mirror(slot),mirror(slit),13),
      mould(b,bore(6),bore(4),7)
    ],crown);
  }
  const cover=p.finish(true);
  const {position,normal,color}=cover.attributes;
  const n=new T.Vector3();
  // Analytic normals remove tiny creases where the cuts meet the crown.
  for(let i=0;i<position.count;i++) {
    const x=position.getX(i),y=position.getY(i),r=Math.hypot(x,y)*1000;
    // Shallow shadow around the recessed centre of the pressing.
    const light=color.getX(i)*(.78+.22*T.MathUtils.clamp((r-56)/140,0,1));
    color.setXYZ(i,light,light,light);
    if(r<55.99 || Math.abs(position.getZ(i)*1000-crown(r))>.01)continue;
    const slope=30*(r-80)/135**2;
    n.set(x*slope,y*slope,r*.001).normalize();
    normal.setXYZ(i,n.x,n.y,n.z);
  }
  return cover;
}

export function medallion() {
  const map=surface(256,256,(c)=>{
    const g=c.createLinearGradient(0,15,0,245);
    g.addColorStop(0,'#173970');g.addColorStop(.52,'#011949');g.addColorStop(1,'#162e61');
    c.fillStyle=g; c.fillRect(0,0,256,256);
    c.strokeStyle='#e1e7eb';c.lineWidth=4;
    c.beginPath();c.ellipse(128,128,113,45,0,0,tau);c.stroke();
    c.lineWidth=3;c.lineCap='round';
    c.stroke(new Path2D('M55 115 C51 102 74 97 104 101 Q137 105 154 100 Q140 112 112 107 Q97 116 83 142 C73 161 50 155 57 142 Q60 135 68 134 M78 130 Q101 122 112 125 M134 126 C132 117 114 124 110 139 C104 158 135 150 135 128 Q142 136 152 123 L140 148 Q168 106 165 130 Q167 137 176 129 M194 125 C182 118 166 144 176 147 Q183 151 210 107 L188 144 Q186 154 207 138'));
    c.lineWidth=5;
    c.stroke(new Path2D('M112 106 Q97 116 83 142 M118 126 Q101 151 117 148 M153 124 L139 149 M210 106 L187 146 M64 102 Q75 96 112 103'));
  });
  return material(0xffffff,.2,.23,{map});
}

export function wheels(parent) {
  const assembly = new T.Group();
  const [rubber, compound] = tyre();
  mesh(assembly,'215/55 R16', rubber, compound);
  const steel = patches();
  // Dished steel face behind the cover. The ventilation band is in deep shade.
  steel.lathe([[.01,45,.36],[73,45,.45],[86,57,.49],[97,71,.75],[105,75,.88],
    [113,76,.85],[119,74,.7],[126,68,.43]],80);
  // Roll the ventilation holes in the steel disc into the surface, with
  // four azimuth steps per sector at the join to each circular profile.
  const edge=t=>T.MathUtils.clamp(2*Math.abs(t)-2,-1,1);
  for(let i=0;i<20;i++) {
    steel.grid(16,3,(j,t)=>{
      const a=Math.PI/4-t*tau, bore=[0,17,15,14][j];
      const r=147+(j?bore*Math.cos(a):21*edge(4*t-2.5));
      const angle=tau*i/20+(j?bore*Math.sin(a)/r:tau/40*edge(4*t-1.5));
      return [r,angle,68-(r-126)*10/42-[0,0,1,4][j],[.43,.41,.25,.09][j]];
    });
  }
  steel.lathe([[168,58,.43],[172,67,.32],
    [177,73,.57],[183,74,.67],[192,73,.47],[198,75,.24],[201,84,.32],[210,89,.6],[214,89,.69],
    [214,82],[203,79],[203,-79],[214,-86],[213,-89],[202,-87],[196,-75],[196,35,.1],[178,34,.1],[93,25,.1],[.01,25]],80);
  // Short valve and dust cap through the top slot.
  steel.lathe([[.01,108,.5],[4.4,108,.5],[5,107,.5],[5,98,.45],[4.6,97,.4],
    [5.4,92,.5],[7,80,.54],[7,73,.42]],12,0,192);
  mesh(assembly,'6.5J × 16',steel.finish(true),material(0x303133,.34,.67,{vertexColors:true,side:T.DoubleSide,envMapIntensity:.34}));
  mesh(assembly,'Ford 7S71-1130-BF',wheelTrim(),material(0x9d9fa2,.49,.36,{vertexColors:true,side:T.DoubleSide}));
  const badge=medallion();
  badge.color.setHex(0xbac0cc);
  mesh(assembly,'Ford centre',new T.CircleGeometry(.0275,48),badge).position.z=.1055;
  for (const x of [-1.425,1.425]) for (const side of [-1,1]) {
    const wheel = assembly.clone();
    wheel.name = 'wheel-'+(x>0?'front':'rear')+'-'+(side>0?'right':'left');
    wheel.children[0].name = wheel.name+"-tyre";
    wheel.position.set(x,.32145,side*(x>0?.794:.802));
    wheel.rotation.y=side>0?0:Math.PI;
    // Let the rear trim, badge and valve stop at a different angle. The
    // deformed rubber footprint stays on the road on all four corners.
    if(x<0) for(const part of wheel.children.slice(1)) part.rotation.z=side*.65;
    parent.add(wheel);
  }
}

// White Polish plate, EU field from 2006, before the addition of the eagle.
// The wide spacing after the jurisdiction is reserved for the hologram.
function plateFace() {
  return surface(1560,342,c=>{
    c.scale(3,3);
    c.fillStyle = '#f4f5f3'; c.fillRect(0,0,520,114);
    c.fillStyle = '#123a92'; c.fillRect(0,0,46,114);
    c.fillStyle = '#ffd850';
    for (let i=0;i<12;i++) {
      const a=tau*i/12, x=25+15*Math.cos(a), y=35+15*Math.sin(a);
      c.beginPath();
      for (let j=0;j<10;j++) {
        const r=j%2?1:2.55, b=tau*j/10;
        c.lineTo(x+r*Math.sin(b),y-r*Math.cos(b));
      }
      c.closePath(); c.fill();
    }
    c.fillStyle = '#ffffff'; c.textAlign='center';
    c.font = 'bold 26px Arial, sans-serif'; c.fillText('PL',25,89,30);
    const foil=c.createLinearGradient(193,42,216,68);
    ['#9caebc','#c6d5dd','#99a9b8','#c3d6cd','#b3adc6','#aabac4'].forEach((c,i)=>foil.addColorStop(i/5,c));
    c.fillStyle=foil; c.beginPath(); c.roundRect(197,42,18,30,2); c.fill();
    c.fillStyle='#6383a6';
    for(const y of [44,68])c.fillRect(198,y,16,1.35);
    c.fillStyle='#e1e8e8'; c.font='bold 6px sans-serif'; c.fillText('PL',206,59);
  });
}

function roundBox(w,h,r) {
  const x=w/2, y=h/2, s=new T.Shape();
  s.moveTo(-x+r,-y); s.lineTo(x-r,-y); s.quadraticCurveTo(x,-y,x,-y+r);
  s.lineTo(x,y-r); s.quadraticCurveTo(x,y,x-r,y);
  s.lineTo(-x+r,y); s.quadraticCurveTo(-x,y,-x,y-r);
  s.lineTo(-x,-y+r); s.quadraticCurveTo(-x,-y,-x+r,-y);
  return s;
}

// Polish 2006 series. Dimensions in mm, using the top left of each glyph.
function plateLetters() {
  const letters = [];
  function draw(x, outline, hole) {
    const shape = new T.Shape();
    function trace(path, commands) {
      for (const [i, p] of commands.entries()) {
        const a = p.map((v,k) => k % 2 ? 40-v : x+v-260);
        if (!i) path.moveTo(...a);
        else if (p.length===2) path.lineTo(...a);
        else if (p.length===4) path.quadraticCurveTo(...a);
        else path.bezierCurveTo(...a);
      }
    }
    trace(shape,outline);
    if (hole) {
      const cut = new T.Path();
      trace(cut,hole);
      shape.holes.push(cut);
    }
    letters.push(shape);
  }
  const glyphs = {
    W:x=>draw(x,[[0,0],[10,0],[13,50],[22,20],[32,20],[41,50],[44,0],[54,0],
                 [49,80],[39,80],[27,39],[15,80],[5,80]]),
    E:x=>draw(x,[[0,0],[54,0],[54,10],[10,10],[10,35],[54,35],[54,45],
                 [10,45],[10,70],[54,70],[54,80],[0,80]]),
    '5':x=>draw(x,[[2.5,0],[40.5,0],[40.5,10],[12.5,10],[12.5,28.4],
                   [28.4,25.6,43,38.2,43,54],[43,68.36,31.36,80,17,80],
                   [10.6,80,4.8,77.9,0,73.7],[6.5,66.1],[9.3,68.6,13,70,17,70],
                   [25.84,70,33,62.84,33,54],[33,41.6,19.2,33.7,9,40.2],[2.5,32.2]]),
    '0':x=>draw(x,[[0,21.5],[0,9.63,9.63,0,21.5,0],[33.37,0,43,9.63,43,21.5],
                   [43,58.5],[43,70.37,33.37,80,21.5,80],[9.63,80,0,70.37,0,58.5]],
                  [[10,21.5],[10,58.5],[10,64.85,15.15,70,21.5,70],[27.85,70,33,64.85,33,58.5],
                   [33,21.5],[33,15.15,27.85,10,21.5,10],[15.15,10,10,15.15,10,21.5]]),
    '9':x=>draw(x,[[0,21.5],[0,9.63,9.63,0,21.5,0],[33.37,0,43,9.63,43,21.5],
                   [43,29.5],[43,35,41,39.8,37.6,44.5],[12.3,80],[0,80],[20.7,51],
                   [9.2,50.6,0,41,0,29.5]],
                  [[10,21.5],[10,29.5],[10,35.85,15.15,41,21.5,41],[27.85,41,33,35.85,33,29.5],
                   [33,21.5],[33,15.15,27.85,10,21.5,10],[15.15,10,10,15.15,10,21.5]]),
    '2':x=>draw(x,[[0,15],[3.2,5.8,10.6,0,21.5,0],[33.37,0,43,9.63,43,21.5],
                   [43,27.5,40.7,32,37.3,36.5],[12.5,70],[43,70],[43,80],[0,80],[0,70],
                   [29.5,30.1],[31.7,27.1,33,24.2,33,21.5],[33,15.15,27.85,10,21.5,10],
                   [15.8,10,11.7,13,9.5,18]]),
    T:x=>draw(x,[[0,0],[50,0],[50,10],[30,10],[30,80],[20,80],[20,10],[0,10]])
  };
  // Dz.U. 2007 poz. 1322, figs. 5, 6 and 12. The 40 mm gap is centred
  // at 206 mm from the left edge of the plate (Warszawa-Mokotów).
  const positions = [64,132,226,282,338,394,451];
  [...registration.replace(' ','')].forEach((ch,i)=>glyphs[ch](positions[i]));
  return letters;
}

let plateTemplate;
export function plate() {
  if (plateTemplate) return plateTemplate.clone();
  const root = new T.Group(), panel = new T.Group();
  root.name = registration; root.add(panel);
  panel.rotation.y = Math.PI/2;
  panel.scale.setScalar(.001);
  const dark=material(0x101115,.04,.38);
  function emboss(name,shape,z,depth,bevel,mat) {
    const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,
      bevelSegments:2,curveSegments:9});
    mesh(panel,name,geo,mat).position.z=z+bevel;
  }
  // Open-backed rings avoid thin overlapping triangles behind the lettering.
  function border(name,w,h,r,edge,z,depth,mat) {
    const o=roundBox(w,h,r);
    o.holes.push(new T.Path(roundBox(w-2*edge,h-2*edge,r-2).getPoints(6).reverse()));
    const ring=new T.ExtrudeGeometry(o,{depth,bevelEnabled:false,curveSegments:6});
    mesh(panel,name,ring,mat).position.z=z;
  }
  border('Plate holder',533,129,10,10,0,8,material(0x181a1c,.06,.56));
  border('Rolled rim',520,114,9,5,8,3,dark);
  const face = new T.PlaneGeometry(512,106,18,10);
  const {position,uv} = face.attributes;
  for (let i=0;i<position.count;i++) {
    const x=position.getX(i),y=position.getY(i);
    if(Math.abs(x)>255 && Math.abs(y)>52)position.setXY(i,x*.989,y*.953);
    uv.setXY(i,x/520+.5,y/114+.5);
  }
  mesh(panel,'PL 2006',face,material(0xffffff,.07,.4,{map:plateFace()})).position.z=11.1;
  emboss(registration,plateLetters(),11.1,.85,.36,dark);
  plateTemplate=root;
  return root.clone();
}


