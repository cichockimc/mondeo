// All profiles and embossed plate drawings below are dimensioned in millimetres.
import * as T from 'three';

export const registration = 'WE 5092T'; // Warszawa, Mokotów.
const tau = 2 * Math.PI;
const material = (color, metalness = .1, roughness = .5, extra = {}) =>
  new T.MeshStandardMaterial({color, metalness, roughness, ...extra});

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
  return {grid,lathe,finish};
}

function tyreMap() {
  const map = surface(2048,400,(c,w,h) => {
    c.fillStyle = '#27282a';
    c.fillRect(0,0,w,h);
    c.fillStyle = '#2e2e2f';
    c.fillRect(0,100,w,200);
    // Alternating pitches and tapered sipes on the shoulders and intermediate ribs.
    for (const sign of [-1,1]) {
      c.save();
      c.translate(0,200);
      c.scale(1,sign);
      for (let i = -1; i <= 64; i++) {
        const x = i*32 + sign*7 + 1.8*Math.sin(i*Math.PI/2);
        for (const [a,b,d,e,width] of [[0,62,14,108,4.6],[14,65,27,101,1.6],[1,19,15,53,3.2],[18,23,28,44,1.7]]) {
          c.beginPath();
          c.moveTo(x+a,b);
          c.bezierCurveTo(x+a+1,b+11,x+d-1,e-9,x+d,e);
          c.lineWidth = width + 1.8;
          c.strokeStyle = '#383838';
          c.stroke();
          c.lineWidth = width;
          c.strokeStyle = '#111113';
          c.stroke();
        }
      }
      c.restore();
    }
    for (let i=0;i<64;i++) {
      c.fillStyle = '#181818';
      const x = 32*i;
      c.beginPath();
      c.moveTo(x,184); c.lineTo(x+11,210); c.lineTo(x+21,217);
      c.lineTo(x+9,213); c.lineTo(x-4,184); c.fill();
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
    for (let i=0;i<160;i++) {
      c.fillStyle = '#303032'; c.fillRect(i*w/160,314,1.2,10);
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
  return [p.finish(),material(0xffffff,0,.83,{vertexColors:true,map,bumpMap:map,bumpScale:.0018})];
}

// 7S71-1130-BF. Seven main vents flare outwards, the seven shorter slots
// sit a half-pitch away at the outer return of the pressing.
function wheelTrim() {
  const p = patches(), step=tau/7;
  p.lathe([[0.01,106,.67],[28,106,.78],[30,105,.8],[32,105,.64],[35,107,.76],[38,111,.95],
    [40,111.7,1],[43,111.5,1],[46,110,1],[55,109.5,1],[65,110,1],[71,111,1]]);
  function vents(rows,offset) {
    const curve = [0,.022,.06,.119,.22,.35,.5,.65,.78,.881,.94,.978,1];
    for (let j=0;j<7;j++) {
      const start=step*j+offset;
      p.grid(curve.length-1,rows.length-1,(i,t)=>{
        const [r,z,cut,depth,ao] = rows[i], fit=Math.min(1,depth/12);
        const f=t+fit*(curve[Math.round(t*(curve.length-1))]-t);
        const a=start+cut+(step-2*cut)*f, s=Math.min(f,1-f);
        const edge=Math.exp(-s*16);
        return [r,a,z-1.32*depth*edge,ao*(1-.81*edge*Math.min(1,depth/12))];
      });
    }
  }
  // [radius, crown, half-angle of opening, edge depression, ambient occlusion]
  vents([[71,111,0,0,1],[73,111.2,0,3,.99],[74,111.4,0,12,.96],[76,112,.086,15,1],
    [80,112.2,.124,16,1],[86,112.7,.132,15,1],[110,112.1,.134,14,1],
    [135,110,.132,15,1],[152,107.5,.125,15,1],[160,106.5,.114,16,1],
    [165,105.4,.08,15,.99],[168,105,.054,15,.97],[169,104.7,0,11,.96],[175,103.8,0,4,1],[179,103.1,0,0,1]],0);
  vents([[179,103.1,0,0,1],[181,102.6,0,5,.97],[184,102,0,10,.96],
    [186,101.8,.11,11,.95],[189,101.4,.158,12,1],[195,100.6,.188,11,1],
    [200,99,.185,10,1],[203,98.6,.121,9,1],[204,98.2,.074,10,.95],[205,98.2,0,8,.97],
    [207,98,0,2,1],[209,97.7,0,0,1]],step/2);
  p.lathe([[209,97.7],[211,97.3],[213,96.2],[214,94],[214,91,.75],[213,88,.56]]);
  for (let k=0;k<7;k++) {
    const a=(k+.5)*step, x=67*Math.cos(a), y=67*Math.sin(a);
    p.lathe([[.02,112,.78],[3.3,112,.77],[4,112.6,.68],[4.9,112.3,.95],
      [5.7,111.6,1],[7,110,1]],14,x,y);
  }
  return p.finish(true);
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
    [113,76,.85],[119,74,.7],[126,68,.43],[130,64,.24],[132,56,.07],
    [138,52,.04],[151,51,.03],[164,53,.04],[168,58,.11],[172,67,.32],
    [177,73,.57],[183,74,.67],[192,73,.47],[198,75,.24],[201,84,.32],[210,89,.6],[214,89,.69],
    [214,82],[203,79],[203,-79],[214,-86],[213,-89],[202,-87],[196,-75],[196,44],[178,50],[93,25],[.01,25]]);
  mesh(assembly,'6.5J × 16',steel.finish(),material(0x404244,.47,.52,{vertexColors:true,side:T.DoubleSide}));
  mesh(assembly,'Ford 7S71-1130-BF',wheelTrim(),material(0x92989e,.47,.45,{vertexColors:true,side:T.DoubleSide}));
  mesh(assembly,'Ford centre',new T.CircleGeometry(.0275,48),medallion()).position.z=.1065;
  for (const x of [-1.425,1.425]) for (const side of [-1,1]) {
    const wheel = assembly.clone();
    wheel.name = 'wheel-'+(x>0?'front':'rear')+'-'+(side>0?'right':'left');
    wheel.children[0].name = wheel.name+"-tyre";
    wheel.position.set(x,.32145,side*(x>0?.794:.802));
    wheel.rotation.y=side>0?0:Math.PI;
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
    const foil=c.createLinearGradient(181,42,204,68);
    ['#9caebc','#c6d5dd','#99a9b8','#c3d6cd','#b3adc6','#aabac4'].forEach((c,i)=>foil.addColorStop(i/5,c));
    c.fillStyle=foil; c.beginPath(); c.roundRect(185,42,18,30,2); c.fill();
    c.fillStyle='#e1e8e8'; c.font='bold 6px sans-serif'; c.fillText('PL',194,59);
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
    W:x=>draw(x,[[0,0],[10,0],[13,50],[22,20],[30,20],[39,50],[42,0],[52,0],
                 [47,80],[37,80],[26,44],[15,80],[5,80]]),
    E:x=>draw(x,[[0,0],[48,0],[48,10],[10,10],[10,35],[42,35],[42,45],
                 [10,45],[10,70],[48,70],[48,80],[0,80]]),
    '5':x=>draw(x,[[3,0],[41,0],[41,10],[13,10],[13,28],[16,27,19,27],
                   [33,27,43,38,43,53],[43,69,33,80,18,80],[11,80,5,78,0,74],
                   [5,65],[9,68,13,70,18,70],[27,70,33,63,33,53],
                   [33,44,27,37,18,37],[13,37,10,38,8,40],[3,34]]),
    '0':x=>draw(x,[[0,21],[0,9,9,0,21,0],[33,0,42,9,42,21],[42,59],
                   [42,71,33,80,21,80],[9,80,0,71,0,59]],
                  [[10,21],[10,59],[10,65,15,70,21,70],[27,70,32,65,32,59],
                   [32,21],[32,15,27,10,21,10],[15,10,10,15,10,21]]),
    '9':x=>draw(x,[[0,21],[0,9,9,0,21,0],[33,0,42,9,42,21],[42,29],
                   [42,35,40,40,37,45],[12,80],[0,80],[22,49],
                   [10,49,0,40,0,28]],
                  [[10,21],[10,28],[10,34,15,39,21,39],[27,39,32,34,32,28],
                   [32,21],[32,15,27,10,21,10],[15,10,10,15,10,21]]),
    '2':x=>draw(x,[[0,15],[3,6,10,0,21,0],[33,0,42,9,42,21],
                   [42,27,40,32,36,37],[13,70],[42,70],[42,80],[0,80],[0,70],
                   [28,31],[31,27,32,24,32,21],[32,15,27,10,21,10],
                   [15,10,11,13,9,18]]),
    T:x=>draw(x,[[0,0],[50,0],[50,10],[30,10],[30,80],[20,80],[20,10],[0,10]])
  };
  // The gap between the district and serial leaves room for the legalization sticker.
  const positions = [61,126,219,276,333,390,447];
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


