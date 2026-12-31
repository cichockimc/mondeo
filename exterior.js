import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {plate,medallion,archLiner} from './wheels.js';

const {sqrt,abs,pow,max,min,PI,sin,cos}=Math;
const clamp=x=>min(1,max(0,x)),mix=(x,y,a)=>x+(y-x)*a;
function interp(t,A,smooth=true) {
  let i=0; while(i<A.length-2 && t>A[i+1][0]) i++;
  let [x,y]=A[i],[X,Y]=A[i+1],a=clamp((t-x)/(X-x));
  if(!smooth)return mix(y,Y,a);
  let [u,v]=A[max(0,i-1)],[w,r]=A[min(i+2,A.length-1)];
  return mix(y,Y,a*a*(3-2*a))+(X-x)*a*(1-a)*((1-a)*(Y-v)/(X-u)-a*(r-y)/(w-x));
}
function mat(name,c,r=.4,m=.1,p={}){return new T.MeshStandardMaterial({name,color:c,roughness:r,metalness:m,side:T.DoubleSide,...p})}
export const paint=mat("Sea Grey",0x545c63,.235,.62);
const trim=mat("Tworzywo",0x16181a,.51,.08),gap=mat("Szczelina",0x080a0c,.83,0),jet=mat("Czerń",0x0a0e12,.22,.34),
 steel=mat("Satyna",0xb5b8b9,.28,.7),chrome=mat("Chrom",0xdfe2e4,.137,.92),liner=mat("Podsufitka",0xb3b1a8,.92,0),
 glass=mat("Szkło",0x2f4857,.116,.54,{transparent:true,opacity:.465,depthWrite:false,side:T.DoubleSide}),
 glass2=new T.MeshPhysicalMaterial({name:"Szkło tylne",color:0x111d23,roughness:.228,specularIntensity:.085,
  transparent:true,opacity:.789,depthWrite:false,side:T.DoubleSide}),
 sideGlass=mat("Szkło boczne",0x182730,.155,.39,{transparent:true,opacity:.615,depthWrite:false}),rubber=mat("Uszczelka",0x14171b,.46),
 mirror=mat("Lusterko",0x9baeb6,.13,.81);
export const bulbs={};
function light(name,c,l,r=.24,m=.4){
 const b=mat(name,c,r,m,{emissive:l,emissiveIntensity:0});bulbs[name]=b;return b;
}
const pos=light("postojowe",0xebe6da,0xffdda8),low=light("mijania",0x858c91,0xffeacd),
 high=light("drogowe",0x959a9b,0xffefd2),fog=light("halogeny",0xccccbe,0xffdfad),
 stop=light("stop",0xad0410,0xff0203),third=light("trzeci",0x8c0410,0xff1210),
 tails=light("pozycyjne",0x930716,0xff0102),rev=light("cofania",0xd2d0c7,0xffe9c6),
 fogRear=light("mgla",0xa20716,0xff0202),signal=[light("lewy",0xc56c0f,0xff6200),light("prawy",0xc56c0f,0xff6200)],
 red=mat("Klosz rubin",0x810b14,.18,.41),reflect=mat("Odblask",0xae0613,.23,.35),
 lens=mat("Szkło reflektorów",0xc8d3e2,.1,.39,{transparent:true,depthWrite:false,opacity:.2}),
 rib=mat("Pryzmat",0xede5df,.2,.38),smoke=mat("Grafit",0x42474d,.32,.47);
let root,part;
function add(g,m,name=part){
 let mesh=new T.Mesh(g,m);mesh.name=name;root.add(mesh);return mesh;
}
function box(m,p,d,r=.005,a=[0,0,0]){
 const b=add(new RoundedBoxGeometry(...d,2,r),m);b.position.set(...p);b.rotation.set(...a);return b;
}
function oval(m,p,d,a=[0,0,0]){
 let b=add(new T.SphereGeometry(1,32,16),m);b.position.set(...p);b.scale.set(...d);b.rotation.set(...a);return b
}
function skin(m,n,k,fn,flip=false,name){
 let P=[],UV=[],I=[];
 for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
  let pt=fn(i/n,j/k); P.push(...pt);UV.push(i/n,j/k);
  if(i<n&&j<k){let a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;I.push(...(flip?[a,c,b,b,c,d]:[a,b,c,b,d,c]))}
 }
 let g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));
 g.setIndex(I);g.computeVertexNormals();
 return add(g,m,name)
}
function strip(m,fn,r=.003,n=40,sides=6){
 let pts=[];for(let i=0;i<=n;i++) pts.push(new T.Vector3(...fn(i/n)));
 return add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,r,sides,false),m);
}
function line(m,A,r=.003,n=30,smooth=true){
 let crv=new T.CatmullRomCurve3(A.map(p=>new T.Vector3(...p)));
 return add(new T.TubeGeometry(crv,n,r,6),m)
}
function band(m,N,fn,U,V,t=.003){
 const at=(a,b)=>fn(mix(U[0],U[1],a),mix(V[0],V[1],b));
 skin(m,N,8,at);
 if(t)for(let i=0;i<2;i++){strip(gap,u=>at(u,i),t,N);strip(gap,u=>at(i,u),t,12)}
}
// Body coordinates are metres, centred between the axles on the road.
const F=1.836,B=-2.088;
// Shared crown at the base of the windscreen. Keep the outboard
// pillars in place and ease into the bonnet and the upper glass.
const cowlCrown=.059;
const crownShape=t=>1-.82*t*t-.18*t**8;
const topEdge=x=>interp(x,[[B,1.091],[-1.78,1.087],[-1.52,1.069],[-1,1.052],[-.2,1.004],[.93,.942],[1.54,.904],[F,.831]]);
const belt=x=>topEdge(x)-interp(x,[[B,.087],[-1.72,.104],[-.25,.093],[.86,.094],[1.45,.087],[F,.09]]);
const bot=x=>interp(x,[[B,.314],[-1.86,.269],[-1.42,.232],[-.97,.218],[.88,.216],[1.425,.224],[F,.224]]);
const swell=(x,y)=>Math.hypot(abs(x)-1.425,max(0,y-.316));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
// Curl the skirt in below the bumper beam. Leave the wheel opening and
// the maximum overhang on the original body stations.
const skirt=(x,y,t=1)=>y+ease((-1.783-x)/(-1.783-B))*ease((.50-y)/.166)*(.03+.037*(1-t*t));
const doorHandles=[-1.022,.006];
const gripY=x=>belt(x)-.055;
function handPocket(x,y){
 if(y<.70||y>.967)return 0;
 let c=x<-.51?doorHandles[0]:doorHandles[1];
 let dx=(x-c-.011)/.081;
 if(abs(dx)>1)return 0;
 let dy=(y-gripY(x)+.003)/.056;
 return .022*ease(1-dx*dx-dy*dy);
}
function width(x,y) {
 let h=topEdge(x),l=belt(x),q=(y-bot(x))/(l-bot(x)),d=swell(x,y);
 let mid=interp(x,[[B,.842],[-1.96,.851],[-1.84,.862],[-1.43,.897],[-1,.902],[-.35,.906],[.64,.91],[1.4,.906],[F,.864]]);
 let base=interp(q,[[0,-.062],[.04,-.036],[.09,-.024],[.208,-.028],[.226,-.031],[.26,-.024],[.44,-.011],[.8,.002],[.97,.001],[1,0]]);
 if(y>l)base=interp((y-l)/(h-l),[[0,0],[.09,-.011],[.33,-.025],[.7,-.043],[1,-.071]]);
 // The rear corner narrows at the valance, without a second flare below the lamp.
 if(x<-1.79){
  const roll=interp(y,[[.26,-.102],[.32,-.067],[.367,-.039],[.406,-.034],[.443,-.029],[.463,-.022],[.54,-.009],[.62,-.003],[.721,-.001],[.86,-.002],[1,0]]);
  base=mix(base,roll,clamp((-1.79-x)/.22)*clamp((1.012-y)/.075))
 }
 // Keep the front and rear junctions on the bumper profiles.
 let body=mid+base;
 if(y<=l){
  // A shallow crown above the pressed lower crease, raked runouts by the arches.
  let crease=.408-.026*x;
  let shift=(crease-y)*.53;
  let ends=ease((x+1.002+shift)/.116)*ease((.938-x+shift)/.091);
  let panel=interp(q,[[0,-.062],[.044,-.03],[.08,-.019],[.17,-.018],[.31,-.008],
    [.53,.005],[.77,.01],[.917,.006],[.978,.002],[1,0]]);
  let inset=.016*ease((crease+.012-y)/.046)*ease((y-.24)/.106);
  let extent=ease((1.27-abs(x))/.32);
  body=mid+mix(base,panel,extent)-inset*ends;
 }
 // Continue the tumblehome through the rear shoulder. The belt and roof
 // use the same section, so the quarter window and filler stay seated.
 if(x<-.85){
  const taper=interp(x,[[B,.074],[-1.80,.071],[-1.56,.058],[-1.25,.034],[-.85,0]]);
  body-=taper*interp(y,[[.72,0],[.865,.255],[.954,.397],[.999,.506],[1.038,.779],[1.087,1]]);
 }
 // Keep a nearly straight chamfer between the wheel opening and the outer fold.
 let lip=.94109-.037*ease((.478-y)/.26);
 if(d>=.62)return body-handPocket(x,y);
 let shoulder=interp(d,[[.355,1],[.37,.925],[.415,.657],[.459,.386],[.48,.242],
    [.488,.174],[.506,.127],[.573,.032],[.62,0],[1,0]]);
 let rollOff=ease((x-B)/.21)*ease((F-x)/.21);
 let w=mix(body,lip,shoulder*rollOff);
 return min(.94109,w)-handPocket(x,y);
}
function side(x,y,s,off=0){return [x,y,(width(x,y)+off)*s]}
function archY(x){
 let d=abs(abs(x)-1.425);return d>=.358?bot(x):.315+sqrt(max(0,.358**2-d*d));
}
function capHeight(f,z){
 return f?interp(abs(z),[[0,.671],[.281,.673],[.369,.682],[.437,.707],[.516,.747],[.573,.772],[.69,.79],[.804,.803],[.86,.82]]):interp(abs(z),[[0,1.11],[.58,1.105],[.83,1.091]]);
}
function endX(f,y){
 return f?interp(y,[[.14,2.224],[.193,2.278],[.256,2.296],[.424,2.343],[.491,2.35],[.557,2.336],[.635,2.296],[.705,2.237],[.76,2.173],[.829,2.078]]):
 interp(y,[[.16,-2.239],[.23,-2.283],[.275,-2.322],[.336,-2.355],[.367,-2.38],[.413,-2.405],[.443,-2.413],
 [.459,-2.422],[.52,-2.42735],[.604,-2.42735],[.63,-2.424],[.643,-2.413],[.667,-2.395],[.695,-2.386],[.76,-2.377],[.838,-2.365],
 [.865,-2.388],[.921,-2.381],[.96,-2.365],[1.044,-2.355],[1.11,-2.365]]);
}
function cap(f,z,y,off=0){
 let x=f?F:B, w=width(x,y),t=clamp(abs(z)/w);
 // A tighter return down the flanks leaves the central plate recess flat.
 const power=f?3.45:5.1-(1.89+.54*ease((.852-y)/.4))*ease((t-.46)/.47);
 let k=sqrt(max(0,1-pow(t,power)));
 // Rounded trapezoid with straight returns at the sides of the plate recess.
 const edge=.37-.42*(.866-y)-abs(z),low=y-.69;
 const corner=(edge+low-Math.hypot(edge-low,.015))*.5;
 let recess=f?0:.058*ease(corner/.041)*ease((.873-y)/.022);
 // Shallow pressed recess for the centre brake light, feathered at each end.
 if(!f&&y>1.012){
  let cut=.48-abs(z)-1.7*(1.085-y);
  recess+=.009*ease(cut/.124)*ease((y-1.019)/.029)*ease((1.098-y)/.019)
 }
 return [mix(x,endX(f,y)+recess,k)+(f?1:-1)*off*(.19+.81*k),y,z+Math.sign(z)*off*(1-k)];
}
// The hood, wing and nose meet at one corner with three independent grids.
// Give their boundary a common rolled section, retaining each patch's winding.
function blendWingNormals(){
 const n=new T.Vector3(),section=new T.Vector3();
 for(const mesh of root.children){
  if(mesh.name!=="Body"||mesh.material!==paint)continue;
  const {position:p,normal}=mesh.geometry.attributes;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   if(x<1.54||x>2.11||y<.76||abs(z)<.691)continue;
   const h=topEdge(min(x,F))-.19*max(0,x-F);
   const w=ease((.29-abs(x-F))/.21)*ease((abs(z)-.691)/.095)*ease((y-h+.057)/.039);
   if(!w)continue;
   const side=ease((abs(z)-.688)/.156);
   section.set(.21+.52*max(0,x-F),1-.32*side,Math.sign(z)*(.82*side+6*max(0,h-y))).normalize();
   n.fromBufferAttribute(normal,i);
   if(n.dot(section)<0)section.negate();
   n.lerp(section,w).normalize();
   normal.setXYZ(i,n.x,n.y,n.z)
  }
 }
}
function sheet() {
 part="Body";
 for(let s of [-1,1]){
  let X=[B,-1.783,-1.067,1.067,1.783,F];
  for(let n=0;n<5;n++){
   // Spend the close-spaced stations on the two finger pockets.
   let stations=[[0,-1.067],[27,-.904],[64,-.092],[98,.11],[143,1.067]];
   let xx=u=>n===2?interp(u*143,stations,false):
    n%2?mix(X[n],X[n+1],.5-.5*cos(PI*u)):mix(X[n],X[n+1],u);
   let columns=n===2?143:n%2?64:n===0?27:12;
   for(let j=0;j<2;j++)skin(paint,columns,j?12:(n===2?64:48),(u,v)=>{
    let x=xx(u),b=belt(x);
    let lo=n%2?.315+.358*sin(PI*u):bot(x);
    let row=n!==2?v:v<=.6875?v*.80/.6875:.8+(v-.6875)*.2/.3125;
    let y=j?mix(b,topEdge(x),v):mix(lo,b,row);
    return side(x,n===0?skirt(x,y):y,s)
   },s<0);
  }
  for(let axle of [-1.425,1.425]){
   let arch=(u,d=0)=>{let a=PI*clamp((u-.1)/.8),x=axle+(.358+d)*cos(a),y=.315+(.358+d)*sin(a);
    if(u<.1||u>.9)y=mix(bot(x),.315,min(u,1-u)*10);return [x,y]};
   let at=(u,d=0)=>side(...arch(u,d),s);
   skin(archLiner,80,3,(u,v)=>{let [x,y,z]=at(u);return [x,y,z-v*s*.29]});
   skin(archLiner,80,2,(u,v)=>{let [x,y]=arch(u);return [x,mix(bot(x),y,v),s*.65]});
   skin(paint,80,5,(u,v)=>{let [x,y,z]=at(u,.005*v);return [x,y,z-.014*(1-v)**2*s]});
   strip(paint,u=>at(u,.004),.003,90)
  }
  strip(trim,u=>side(mix(-1.048,1.048,u),mix(.217,.216,u),s),.0025);
 }
 const noseSegments=224;
 let noseNormals;
 for(let f of [false,true]){
  let x=f?F:B;
  const panel=skin(paint,f?noseSegments:244,f?130:154,(u,v)=>{
   let t=sin((u-.5)*PI),yt=capHeight(f,t*width(x,topEdge(x)));
   let y=mix(bot(x)+(f?-.055:-.051)*(1-t*t),mix(yt,topEdge(x),pow(t,24)),v);
   if(!f)y=skirt(x,y,t);
   return cap(f,t*width(x,y),y);
  },!f,f?"Body":"Body.Rear");
  // Keep the die's original normals on the visible perimeter. Only the
  // hidden vertices fold back into the recess, beneath the lamp or trim.
  if(f){
   noseNormals=panel.geometry.attributes.normal;
   const p=panel.geometry.attributes.position;
   for(let i=0;i<p.count;i++){
    const y=p.getY(i),z=p.getZ(i),d=frontPocket(abs(z)/width(F,y),y);
    if(d>0)p.setXYZ(i,...cap(true,z,y,-d))
   }
  }
 }
 // Bonnet and the short sheet metal return below the rear screen.
 for(let f of [true,false]){
  let x=f?F:B,x0=f?.93:-2.035;
  let surface=(u,v)=>{
   let t=2*u-1,y=mix(capHeight(f,t*width(x,topEdge(x))),topEdge(x),pow(t,24)),z=t*width(x,y);
   let p=cap(f,z,y),x1=mix(x0,x,v),w=width(x1,topEdge(x1)),r=1-t*t;
   // Add the crown after blending into the wing so the back edge of
   // the bonnet coincides with canopy(.93,t) even beside the pillars.
   const crown=f?cowlCrown*crownShape(t)*(1-v):0;
   let h=mix(topEdge(x0)+(f?0:.017*r),p[1],v)+r*(f?.047:.009)*sin(v*PI);
   let ridge=f?interp(abs(t),[[0,0],[.478,0],[.593,-.001],[.627,.005],[.651,.009],[.67,.005],[.733,.003],[1,0]])*sin(PI*v)*ease((.83-v)/.58):0;
   // Keep the full-height wing at |t|=1 and meet the nose at v=1.
   const shoulder=topEdge(x1)-(f?(topEdge(x)-p[1])*v:0);
   return [mix(x0+(f?.161:-.139)*r,p[0],v),mix(h,shoulder,pow(t,12))+crown+ridge,f?t*w+(z-t*width(x,topEdge(x)))*v**3:mix(t*w,z,v**3)];
  };
  if(f){
   // Match the two grids exactly at the leading edge, including the rolled
   // shoulder above the headlamp. Blend the normals through the radius.
   const hood=skin(paint,noseSegments,48,(u,v)=>surface(.5+.5*sin((u-.5)*PI),v),true,"Body");
   const hoodNormals=hood.geometry.attributes.normal;
   const b=new T.Vector3(),c=new T.Vector3(),stride=noseSegments+1;
   for(let i=0;i<stride;i++){
    const k=noseNormals.count-stride+i,l=hoodNormals.count-stride+i;
    b.fromBufferAttribute(noseNormals,k).add(c.fromBufferAttribute(hoodNormals,l)).normalize();
    const smooth=(buffer,index,r)=>{
     for(let j=0;j<r;j++){
      const p=index-j*stride;
      c.fromBufferAttribute(buffer,p).lerp(b,(1-j/r)**2).normalize();
      buffer.setXYZ(p,c.x,c.y,c.z)
     }
    };
    smooth(hoodNormals,l,9);smooth(noseNormals,k,8)
   }
  }else skin(paint,96,48,surface,false,"Body.Rear");
  if(f)for(let s of [-1,1]){
   // Sweep the shut line inboard around the shoulder of the headlamp.
   const rim=bonnetStation+.036;
   const joint=u=>surface(.5+s*mix(.481,rim/2,u**2.5),u);
   strip(gap,joint,.00235,72);
   const y0=joint(1)[1];
   strip(gap,v=>{
    const t=mix(rim,bonnetStation,v*(1.35-.35*v));
    const y=mix(y0,lightUpper(footFromWidth(t)),v);
    return cap(true,s*t*width(F,y),y,.0003+.0067*v*v)
   },.00235,20);
   const [x,y,z]=surface(.5+s*.222,.056);
   oval(rubber,[x,y+.003,z],[.019,.008,.011],[0,0,-.083]);
   oval(jet,[x-.005,y+.008,z],[.014,.006,.009],[0,0,-.132])
  }
 }
 blendWingNormals();
 part="Floor";box(trim,[.058,.235,0],[3.735,.072,1.33],.027);
 for(let [x,d] of [[0,2.12],[1.936,.302],[-1.962,.349]])box(trim,[x,x<0?.379:.293,0],[d,.123,x<0?1.304:1.501],.035);
}

const archRoof=x=>interp(x,[[-2.035,topEdge(-2.035)],[-1.89,1.128],[-1.39,1.302],[-1.09,1.392],[-.8,1.424],[-.38,1.441],[-.06,1.416],[.137,1.37],[.383,1.255],[.93,.942]]);
function rail(x){
 let h=topEdge(x),y=archRoof(x);
 return width(x,h)-max(0,y-h)*interp(x,[[-2.035,.64],[-1.5,.77],[-1,.637],[0,.45],[.93,.42]])
}
export function canopy(x,t,o=0){
 let y=archRoof(x),r=1-t*t,w=rail(x),dx=interp(x,[[-2.035,-.139],[-1.26,-.063],[-.98,0],[.01,0],[.3,.071],[.93,.161]]);
 let c=interp(x,[[-2.035,.017],[-1.33,.063],[-.55,.054],[.05,.071],[.73,.046],[.93,.019]])+(cowlCrown-.019)*ease((x-.05)/.88);
 return [x+dx*r,y+c*crownShape(t)+o,t*w]
}
function windowPt(x,h,s,o=0){
 let a=topEdge(x),b=archRoof(x),u=clamp((h-a)/(b-a||.001)),w=mix(width(x,a),rail(x),u)+.012*sin(u*PI);
 return [x,h,s*(w+o)]
}
const wLow=x=>topEdge(x)+interp(x,[[-1.56,.081],[-1.46,.04],[-1.27,.015],[-1.07,.011],[-.23,.011],[.68,.01],[.805,.009]]);
const wHigh=x=>archRoof(x)-interp(x,[[-1.56,.072],[-1.475,.065],[-.66,.043],[-.13,.042],[.14,.047],[.67,.062],[.805,.072]]);
function doorGrip(x,s){
 // Elongated painted bow over the dished door skin. Each foot has a dark gasket.
 const foot=(dx,offset=0)=>{let X=x+dx,Y=gripY(X);return side(X,Y,s,offset)};
 const slope=Math.atan2(gripY(x+.1)-gripY(x-.1),.2);
 for(let dir of [-1,1]){
  const off=dir*.091,w=dir<0?.049:.04;
  oval(gap,foot(off,.002),[w*.64,.021,.006],[0,0,slope]);
  box(paint,foot(off,.01),[w,.036,.031],.013,[0,0,slope]);
 }
 const handle=(u,v)=>{
  let a=2*PI*v,X=x+mix(-.071,.106,u),swell=sin(PI*u);
  let y=gripY(X)+.002*swell+.0165*cos(a)*(.88+.12*swell);
  let z=width(X,y)+handPocket(X,y)+.016+.017*swell**.72+.012*sin(a);
  return [X,y,z*s]
 };
 skin(paint,32,14,handle,s<0);
 for(let k of [0,1]){
  let [cx,cy,cz]=handle(k,0),[,ey,ez]=handle(k,.5);
  let centerY=(cy+ey)/2,centerZ=(cz+ez)/2;
  skin(paint,14,1,(u,v)=>v?[cx,centerY,centerZ]:handle(k,u),(s<0)!==Boolean(k))
 }
 if(x>-.1&&s===-1){
  let p=foot(-.092,.026);
  oval(steel,p,[.007,.007,.0018]);
  box(gap,[p[0],p[1],p[2]-.002],[.0018,.008,.001],.0004)
 }
}
function doorMirror(s){
 part="Mirrors";
 const signed=(x,n)=>Math.sign(x)*abs(x)**n;
 // Stalk widens into the black underside, rising slightly towards the outside.
 skin(trim,28,9,(u,v)=>{
  let a=2*PI*u,base=1-v;
  return [.702-.009*v+(.077-.022*v)*signed(cos(a),.64),
    .969+.029*v+(.019+.014*base)*signed(sin(a),.65),s*(.777+.163*v)]
 });
 let section=(a,r,depth)=>{
  let z=signed(cos(a),.57)*r,y=signed(sin(a),.67)*r;
  return [.62+depth-.019*z,1.043+.066*y+.003*z-.015*max(0,y)*z,s*(.94553+.092*z)]
 };
 // The glass sits behind the projecting rubber lip, with an independent rear face.
 const rim=(u,v)=>section(2*PI*u,mix(.876,1,v),.002-.009*sin(PI*v));
 skin(trim,48,5,rim);
 skin(mirror,48,6,(u,v)=>section(2*PI*u,.875*v,.006-.005*(1-v*v)));
 for(let k=0;k<2;k++){
  let dome=(u,v)=>{
   let a=PI*(k+u),r=cos(PI*v/2)**.77;
   return section(a,r,.002+.151*sin(PI*v/2))
  };
  skin(k?trim:paint,24,16,dome);
  strip(trim,v=>dome(0,v),.0017,24)
 }
 strip(jet,u=>rim(u,0),.0024,48)
}
function greenhouse(){
 part="Roof";
 let A=[-2.035,-2.007,-1.151,.068,.891,.93];
 rearScreen();
 part="Roof";
 for(let j=2;j<A.length-1;j++){
  let screen=j===3;let pt=(u,v,o=0)=>canopy(mix(A[j],A[j+1],u),v*2-1,o);
  if(!screen){
   skin(paint,44,48,pt,true,"Body");
   if(j===2)skin(liner,22,22,(u,v)=>pt(u,v,-.025));
  }else{
   skin(glass,40,44,pt,true,"Windscreen");
   for(let k of [0,1]){
    strip(trim,u=>pt(k,u,.0006),.004);
    let edge=(u,v)=>pt(mix(k,1-k,v*(k?.035:.043)),u,.0007);
    skin(jet,48,2,edge);
    let edgeWidth=()=>.023;
    skin(paint,44,6,(u,v)=>pt(u,mix(k,1-k,v*edgeWidth(u)),.002),false,'Body');
    skin(jet,42,3,(u,v)=>pt(u,mix(k,1-k,edgeWidth(u)+v*.013),.0015));
    strip(gap,u=>pt(u,mix(k,1-k,edgeWidth(u)),.004),.0027,50);
   }
  }
 }
 for(let s of [-1,1]){
  part="Roof";strip(paint,u=>canopy(mix(-1.935,.865,u),s,-.005),.008,84);
  strip(rubber,u=>canopy(mix(-1.16,.055,u),s*.94,.001),.0068);
  let X=[-2.035,-1.56,.805,.93];
  for(let i=0;i<3;i++){
   let xx=u=>mix(X[i],X[i+1],u);
   for(let j=0;j<(i===1?3:1);j++){
    let pane=i===1&&j===1;
    let at=(u,v,o=0)=>{
     let x=xx(u),lo=wLow(x),hi=max(wHigh(x),lo+.001);
     let y=i!==1?mix(topEdge(x),archRoof(x),v):[mix(topEdge(x),lo,v),mix(lo,hi,v),mix(hi,archRoof(x),v)][j];
     return windowPt(x,y,s,o)
    };
    skin(pane?sideGlass:paint,i===1?106:30,12,at,s<0,pane?"Sideglass":"Body");
    if(pane){
     for(let k of [0,1]){
      // Black frit behind the weather seal. Broaden at the fixed quarter-light.
      skin(jet,106,3,(u,v)=>{
       let x=xx(u),width=.021+.014*ease((-1.08-x)/.15);
       return at(u,mix(k,1-k,v*min(.48,width/max(.001,wHigh(x)-wLow(x)))),.001)
      });
      strip(trim,u=>at(u,k,.002),.011,90);
      strip(rubber,u=>at(k,u,.002),.01,10);
      strip(jet,u=>at(u,k,.001),.005,84);
     }
    }else{
     skin(liner,32,3,(u,v)=>at(u,v,-.021));
     for(let k of [0,1])skin(trim,64,2,(u,v)=>at(u,k,-.022*v),!k)
    }
   }
  }
  for(let [x,d,a] of [[-.17,.176,-.045],[-1.193,.048,.165],[.738,.125,-.117]]){
   let fn=(u,v,o=.006)=>{let X=x+v*a+d*(u-.5),h=mix(wLow(X),max(wLow(X)+.003,wHigh(X)),v);return windowPt(X,h,s,o)};
   skin(jet,10,16,fn);skin(trim,10,8,(u,v)=>fn(u,v,-.03));
   for(let k of [0,1]){strip(rubber,u=>fn(k,u),.005);skin(trim,12,2,(u,v)=>fn(k,u,mix(-.03,.005,v)))}
   if(x===-.17)strip(gap,v=>fn(.46,v,.008),.003)
  }
  part="Doors";
  for(let coords of [
   [[.811,.954],[.885,.851],[.889,.619],[.863,.387],[.821,.254]],
   [[-.177,1.004],[-.188,.886],[-.188,.648],[-.197,.426],[-.213,.254]],
   [[-1.2,1.065],[-1.29,.923],[-1.275,.805],[-1.257,.748],[-1.155,.668],[-1.058,.531],[-.953,.269],[-.931,.254]]
  ]){const crv=new T.CatmullRomCurve3(coords.map(([x,y])=>new T.Vector3(x,y,0)));
   strip(gap,u=>{let {x,y}=crv.getPoint(u);return side(x,y,s,.0009)},.0028,70)}
  strip(gap,u=>side(mix(-.931,.821,u),mix(.254,.254,u),s,.001),.0025);
  for(let x of doorHandles)doorGrip(x,s);
  doorMirror(s);
 }
 // Interior mirror, wiper arms, roof mast, and liftback rear wash/wipe.
 part="Wipers";
 line(trim,[[.24,1.361,0],[.18,1.311,0],[.126,1.302,0]],.013);
 box(trim,[.139,1.293,0],[.057,.083,.269],.023,[0,-.145,.055]);
 box(mirror,[.109,1.294,-.006],[.007,.068,.242],.003,[0,-.145,.055]);
 for(let j=0;j<2;j++){
  part="WiperFront"+j;
  const blade=(z,lift)=>{const x=.877;return canopy(x,z/rail(x),lift)};
  const arm=u=>blade(mix(j?.182:-.508,j?.657:.142,u),.008);
  strip(trim,arm,.0068,32);
  strip(trim,u=>{const x=mix(.897,.877,u);return canopy(x,mix(j?.028:-.615,arm(.5)[2],u)/rail(x),.012+.009*u)},.0069,20);
  strip(trim,u=>blade(mix(arm(.442)[2],arm(.558)[2],u),.017),.0115,12);
 }
 part="Tailgate";
 const arm=(u,o=.012)=>canopy(-1.914+.046*u+.009*sin(PI*u),mix(.201,.776,u),o);
 strip(rubber,u=>arm(u,.006),.005,44);
 strip(trim,u=>arm(u),.0068,44);
 oval(trim,canopy(-1.946,0,.013),[.03,.017,.024]);
 line(trim,[canopy(-1.946,0,.022),canopy(-1.922,.071,.027),arm(.55,.019)],.009);
 box(trim,arm(.55,.018),[.025,.016,.056],.004);
 part="Wipers";
 oval(jet,canopy(-.691,0,.006),[.059,.018,.036]);
 line(trim,[canopy(-.69,0,.005),[-.754,1.555,0],[-.962,1.722,0]],.0042,20);
}
function batch(){
 // Preserve the semantic groups and separate switchable light materials.
 const map=new Map();
 for(let child of [...root.children]){
  if(!child.isMesh)continue;
  let id=child.name+':'+child.material.uuid;
  if(!map.has(id))map.set(id,[]);map.get(id).push(child)
 }
 for(let meshes of map.values()){
  if(meshes.length===1) continue;
  let sub=meshes.map(o=>{o.updateMatrix();let g=o.geometry;g.applyMatrix4(o.matrix);root.remove(o);if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,k)=>k));return g});
  let g=mergeGeometries(sub);add(g,meshes[0].material,meshes[0].name);
 }
}
export function exterior(parent,details=true){
 root=new T.Group();root.name="Mondeo";parent.add(root);
 lidMotion=cargo=null;
 sheet();greenhouse();if(details){fascias();hatchTrim();}
 batch();
 for(let o of root.children){
  if(!o.isMesh)continue;
  const g=o.geometry,n=g.attributes.normal,p=g.attributes.position;
  const a=new T.Vector3(),b=a.clone(),c=a.clone(),triangles=[];
  if(g.index){
   let idx=g.index.array;
   for(let j=0;j<idx.length;j+=3){
    const i=idx[j],k=idx[j+1],l=idx[j+2];
    a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,k);c.fromBufferAttribute(p,l);
    if(b.sub(a).cross(c.sub(a)).lengthSq()>1.01e-24)triangles.push(i,k,l)
   }
   if(triangles.length<idx.length)g.setIndex(triangles)
  }
  for(let j=0;j<n.count;j++)if(a.fromBufferAttribute(n,j).lengthSq()<1.e-9)n.setXYZ(j,0,1,0)
 }
 if(details)installLiftback()
}


function frame(fn,m=gap,r=.004) {
 for(let i of [0,1]){strip(m,u=>fn(u,i),r,60);strip(m,v=>fn(i,v),r,20)}
}
function badge(f,y,r) {
 let s=f?1:-1,x=endX(f,y)+s*(f?.022:.01);
 oval(chrome,[x,y,0],[.014,r*.427,r]);
 let b=add(new T.CircleGeometry(r*.935,64),medallion());b.rotation.y=PI/2*s;
 b.scale.y=.411;b.position.set(x+s*.014,y,0)
}
// The grille, light bowls and body stampings share the same boundary functions.
// Recesses make space behind the clear lenses for the reflectors and bulb caps.
const bonnetStation=.844;
const widthFromFoot=u=>.998-.511*(1-u)**1.68;
const footFromWidth=t=>1-pow(max(0,(.998-t)/.511),1/1.68);
const lightUpper=u=>interp(u,[[0,.566],[.063,.637],[.14,.721],[.18,.748],[.24,.754],[.50,.754],[.79,.762],[.93,.764],[1,.755]]);
const lightLower=u=>.562+.088*(1-(1-u)**1.54);
const mouthWidth=(top,v)=>top?
 .315+.080*v-.046*(1-v)**18-.004*v**16:
 .513-.097*v-.013*v**4-.047*v**20-.01*(1-v)**18;
function frontPocket(t,y){
 const z=t*width(F,y);
 const mouth=(top,v)=>{
  if(v<0||v>1)return 0;
  const half=mouthWidth(top,v);
  return .038*clamp(50*(half-z))*clamp(12*min(v,1-v))
 };
 const u=clamp(footFromWidth(t));
 const lamp=.054*clamp((t-.487)*25)*clamp(15*(1-u))*
   clamp(38*min(y-lightLower(u),lightUpper(u)-y));
 let fogPocket=0;
 if(z>.535&&z<.85&&y>.23&&y<.47){
  let u=clamp((z-.596)/.215),v;
  for(let i=0;i<3;i++){
   v=(y-.272-.043*u)/(.085+.043*u);
   u=(z-.604+.035*v)/(.172+.095*v)
  }
  fogPocket=.055*clamp(13*min(u+.116,v,1-u,1-v));
 }
 return max(lamp,fogPocket,mouth(true,(y-.505)/.132),mouth(false,(y-.211)/.243))
}
const gridPlastic=mat('Żebra wlotów',0x262b31,.57,.11);
const aperture=mat('Wnęka wlotu',0x04060a,.88,.02,{envMapIntensity:.1});
const reflector=mat('Lustro odbłyśnika',0xc1c8cc,.145,.88);
const bright=mat('Fasety',0xced4d5,.244,.6);
const glassFront=mat('Klosz czołowy',0x8dabb8,.084,.53,{transparent:true,depthWrite:false,opacity:.159});
function grilles(){
 part="Grille";
 for(const upper of [true,false]){
  const station=(z,v,d=0)=>{
   const y=upper?.505+.132*v+.009*(z/.396)**2*(1-v):
     .211+.243*v+.014*(z/.512)**2*(1-v);
   return cap(true,z,y,d)
  };
  const map=(u,v,d=0)=>station((2*u-1)*mouthWidth(upper,v),v,d);
  const back=(u,v)=>map(u,v,.002-.034*clamp(10*min(u,v,1-u,1-v)));
  skin(aperture,80,32,back);
  for(const k of [0,1]){
   skin(trim,36,3,(v,t)=>map(k,v,.006-.032*t),Boolean(k));
   skin(trim,52,3,(u,t)=>map(u,k,.006-.032*t),!k);
  }
  // Vertical dividers are cut to the sloping ends of the opening. The plate
  // carrier occupies the upper third of the intake below the bumper bar.
  const limit=upper?1:.72;
  for(let i=-8;i<=8;i++){
   const z=i*(upper?.042:.062);
   let lo=0,hi=limit;
   if(upper)while(lo<1&&mouthWidth(true,lo)<abs(z)+.004)lo+=.01;
   else while(hi>0&&mouthWidth(false,hi)<abs(z)+.004)hi-=.01;
   if(hi<=lo)continue;
   const at=(v,d)=>station(z,mix(lo,hi,v),d);
   skin(aperture,15,2,(v,t)=>at(v,mix(-.029,.004,t)));
   strip(gridPlastic,v=>at(v,.0035),upper?.0019:.0023,16,5);
  }
  for(let i=1;i<6;i++){
   const v=limit*i/6;
   skin(aperture,38,2,(u,t)=>map(u,v,mix(-.026,.008,t)));
   strip(gridPlastic,u=>map(u,v,.008),upper?.0022:.0027,36,6);
  }
  if(upper){
   frame((u,v)=>map(u,v,.006),trim,.0068);
   frame((u,v)=>map(u,v,.011),steel,.0052);
   frame((u,v)=>map(u,v,.0145),chrome,.003);
   const blade=(u,v)=>cap(true,(2*u-1)*(.397+.007*v),.638+.031*v+.001*sin(PI*u),.008+.004*sin(PI*v));
   skin(chrome,54,5,blade);
   strip(steel,u=>blade(u,.07),.003,48);
   strip(trim,u=>blade(u,1),.0016,48)
  }else{
   skin(trim,56,8,(u,v)=>map(u,.717+.283*v,.004));
   strip(gridPlastic,u=>map(u,.722,.007),.0034,44);
   frame((u,v)=>map(u,v,.002),trim,.0065);
   frame((u,v)=>map(u,v,.007),gridPlastic,.0025);
   strip(steel,u=>map(u,0,.008),.0028,56);
  }
 }
 badge(true,.571,.09);
 const tab=plate();tab.position.set(2.362,.383,0);root.add(tab);
 box(trim,[2.34,.383,0],[.042,.127,.533],.009);
 const eye=(u,v,d)=>cap(true,.504+.024*v*cos(2*PI*u),.411+.024*v*sin(2*PI*u),d);
 skin(paint,40,3,(u,v)=>eye(u,mix(.002,1,v),.002));
 strip(trim,u=>eye(u,1,.0021),.0013,44);
 strip(paint,u=>eye(u,.91,.003),.001,44);
}
// Smooth, dissimilar reflector wells. Each well has its own recessed emitter,
// then polished facets with vertical flutes and a collar behind the outer lens.
function well(point,bulb,depth,rim){
 const ring=(u,v,d)=>point(v*cos(u*PI*2),v*sin(u*PI*2),d);
 const bowl=v=>depth+(rim-depth)*v*v;
 skin(steel,42,3,(u,v)=>ring(u,mix(.94,1.045,v),rim-.001));
 skin(reflector,54,11,(u,v)=>ring(u,mix(.14,1,v),bowl(mix(.14,1,v))));
 for(let i=-5;i<=5;i++){
  // Light is redirected by shallow offset facets, widest at the centre.
  skin(i%2===0?reflector:chrome,14,4,(u,v)=>{
   const x=(i+v-.5)*.172,y=(u*2-1)*sqrt(.975-x*x);
   return point(x,y,bowl(sqrt(x*x+y*y))+.0007+v*(1-v)*(.005+.003*cos(6*PI*u+i)))
  })
 }
 strip(chrome,u=>ring(u,.991,rim+.001),.00225,48,6);
 skin(bulb,56,12,(u,v)=>{
  const t=mix(.005,.52,v);
  return ring(u,t,bowl(t)+.005+(.0014*cos(14*PI*u)+.0009*sin(26*PI*u+v))*v)
 });
 strip(smoke,u=>ring(u,.182,depth+.011),.0012,30);
 skin(smoke,36,5,(u,v)=>ring(u,mix(.002,.177,v),depth+.018-.006*v*v));
 strip(steel,u=>ring(u,.148,depth+.014),.001,32);
}
// Reflector headlamp. The cavities share a raised brow. The inner beam
// has a rising floor at the nose, the outer one a wide, almost flat foot.
// Work in lens coordinates so the silvering still follows the wing in 3/4 view.
const bevel=mat('Ramka odbłyśnika',0x797f83,.17,.92);
const recess=mat('Cień wewnątrz reflektora',0x2c3032,.38,.61);
function halogen(L,main){
 const lamp=main?low:high;
 const cx=main?.437:.192,cy=main?.564:.475;
 const depth=main?-.022:-.017;
 function outline(x,y,d){
  const w=main?.144:.082;
  const u=cx+w*x+(main?-.012:.019)*y;
  const v=cy+(main?.34:.291)*y+(main?-.034:.084)*x
     +(main?.018:-.015)*x*x;
  return L(u,v,d)
 }
 function polar(u,r,d){
  const a=2*PI*u;
  const shape=x=>Math.sign(x)*pow(abs(x),.74);
  return outline(shape(cos(a))*r,shape(sin(a))*r,d)
 }
 // Separate reflector facets, with the lamp behind the cutoff shield.
 const bowl=r=>depth+(.004-depth)*r*r;
 for(let i=0;i<28;i++){
  const material=i<14?(i%3===2?chrome:bevel):i%5===2?bevel:chrome;
  skin(material,3,8,(u,v)=>{
   const r=.11+.89*v;
   const flute=(u-.5)*(.0027+.0013*cos(PI*i))+.0011*sin(5*PI*v);
   return polar((i+u)/28,r,bowl(r)+flute*r)
  })
 }
 // Flat strips across the bottom half break up the reflection of the road.
 for(let j=-5;j<=5;j++){
  skin(j%3===0?bevel:chrome,4,6,(u,v)=>{
   const x=.167*(j+u-.5),edge=pow(1-pow(abs(x),2/.74),.37);
   const y=-edge*(.96-.62*v);
   const r=pow(pow(abs(x),2/.74)+pow(abs(y),2/.74),.37);
   return outline(x,y,bowl(r)+.0035+.004*u*(1-u))
  })
 }
 skin(lamp,52,8,(u,v)=>{
  const r=.013+.56*v;
  return polar(u,r,bowl(r)+.006+.0012*cos(18*PI*u)*r)
 });
 // Deep lower return, rolled lip and the narrow shaded inner reveal.
 skin(bevel,56,5,(u,v)=>polar(u,1+.082*v,.005+.006*sin(v*PI)-.006*v));
 strip(main?chrome:recess,u=>polar(u,1.028,.009),main?.0018:.003,56,6);
 strip(chrome,u=>polar(u,.983,.007),.0014,56,5);
 if(main){
  const bridge=(u,v)=>outline((u-.5)*.083-.06*v,-.91+.825*v,-.001+.008*v);
  skin(chrome,4,16,bridge);
  strip(bevel,v=>bridge(.96,v),.001,16);
  skin(bevel,32,7,(u,v)=>polar(u,.158-.154*v,.002+.008*sin(v*PI/2)));
  strip(chrome,u=>polar(u,.16,.003),.0012,36,5);
 }else{
  skin(bright,32,5,(u,v)=>polar(u,.123-.12*v,depth+.004+.008*v));
 }
}

function headlamp(s) {
 part="Headlamp";
 const amber=signal[s>0?1:0];
 const L=(u,v,d=.003)=>{
  const y=mix(lightLower(u),lightUpper(u),v);
  return cap(true,s*widthFromFoot(u)*width(F,y),y,d)
 };
 const edge=(u,v)=>clamp(12*min(u,v,1-u,1-v));
 skin(smoke,66,22,(u,v)=>L(u,v,.002-.034*edge(u,v)));
 skin(bevel,62,20,(u,v)=>L(.021+.957*u,.039+.921*v,.003-.032*edge(u,v)));
 frame((u,v)=>L(u,v,.005),gap,.0045);
 frame((u,v)=>L(u,v,.008),rubber,.0026);
 // The chromed bezel above the reflector pair tapers out below the indicator.
 const brow=u=>interp(u,[[0,.07],[.10,.35],[.20,.80],[.30,.904],[.46,.924],[.558,.86],[.64,.711],[.95,.732]]);
 skin(steel,58,5,(u,v)=>{
  const t=.054+.893*u;
  return L(t,mix(brow(t),.958,v),.004+.005*sin(PI*v))
 });
 strip(chrome,u=>L(.054+.893*u,brow(.054+.893*u),.006),.0017,58);
 halogen(L,false);
 halogen(L,true);
 // Bright longitudinal lines at the inboard tip and flutes along the sill.
 for(let j=0;j<3;j++)strip(j===1?bevel:chrome,u=>L(.03+.108*u,.1+.069*j+.19*u,.008),.0014,19,5);
 for(let j=0;j<24;j++){
  const t=.154+j*.018;
  strip(j%4===0?bevel:steel,v=>L(t+.028*v,.051+.114*v,.005+.004*v),.00091,6,4)
 }
 skin(pos,16,4,(u,v)=>L(.072+.037*u,.217+.097*u+.10*v,.012));
 strip(chrome,u=>L(.038+.913*u,.052,.01),.0012,54);
 const outer=(u,v,d)=>L(.566+.386*u+.081*v*(1-u),.112+.61*v+.022*u,d);
 skin(bevel,32,8,(u,v)=>outer(u,v,.004));
 skin(bright,32,7,(u,v)=>outer(.035+.939*u,.046+.889*v,.006));
 strip(chrome,v=>outer(.03,v,.009),.0024,18);
 skin(amber,36,7,(u,v)=>outer(.09+.861*u+.086*v*(1-u),.167+.228*u+.413*v,.008));
 for(let j=0;j<6;j++)strip(j%2?steel:reflector,u=>outer(.108+.846*u,.184+j*.078+.226*u,.009),.00072,28,5);
 for(let i=1;i<13;i++)strip(reflector,v=>outer(i/13,.043+.85*v,.01),.00048,6,4);
 // The row of short dark prisms is moulded into the upper chrome return.
 for(let j=0;j<10;j++){
  const t=.632+.031*j;
  skin(recess,4,3,(u,v)=>L(t+.012*u+.009*v,.78+.098*v,.011))
 }
 skin(glassFront,66,18,(u,v)=>L(u,v,.013+.014*sin(PI*u)*sin(PI*v)));

 const h=.063;
 strip(gap,u=>cap(true,s*mix(.394,widthFromFoot(h)*width(F,.637),u),.637,.005),.0031,16);
 // Meet the arch on the rolled edge of the wheel opening.
 const y=lightLower(1);
 const endX=1.425+sqrt(.358**2-(.544-.315)**2);
 strip(gap,u=>cap(true,s*mix(.998,1,u*(2-u))*width(F,y),y,.003),.0022,14);
 strip(gap,u=>side(mix(F,endX,u),mix(y,.544,u),s,.0016),.0023,30);
 fogLamp(s);
 const repeat=(u,v,d=.004)=>{
  const x=1.112-.17*u,dy=.021*interp(u,[[0,.37],[.075,.84],[.19,.99],[.82,.99],[.958,.91],[1,.46]]);
  return side(x,belt(x)-.029-.006*(1-u)+(2*v-1)*dy,s,d)
 };
 skin(smoke,32,6,repeat);frame(repeat,rubber,.0017);
 skin(chrome,32,5,(u,v)=>repeat(.02+.96*u,.07+.86*v,.0065));
 skin(amber,22,4,(u,v)=>repeat(.415+.516*u,.28+.475*v,.009));
 for(let j=1;j<4;j++)strip(steel,u=>repeat(.055+.331*u,.16+j*.163,.008),.001,14,4);
 skin(glassFront,31,5,(u,v)=>repeat(u,v,.007+.007*sin(v*PI)));
}
function fogLamp(s){
 const base=(u,v,d=.003)=>{
  const y=.272+.043*u+.085*v+.043*u*v;
  const z=mix(.604-.035*v,.776+.060*v,u)+.017*(1-v)**7*((1-u)**8-u**9);
  return cap(true,s*z,y,d)
 };
 const inset=(u,v,d=-.016)=>base(.054+.898*u,.105+.808*v,d);
 skin(paint,60,25,(u,v)=>{
  const t=-.13+1.13*u;
  return base(t,v,.001-.033*clamp(6.5*u)*clamp(12*(1-u))*clamp(8*v)*clamp(12*(1-v)))
 });
 skin(trim,41,9,(u,v)=>inset(u,v,-.024));
 frame(inset,rubber,.005);
 const face=(u,v,d=-.013)=>inset(.033+.936*u,.068+.869*v,d);
 skin(steel,36,9,(u,v)=>face(u,v,-.021));
 well((x,y,d)=>face(.307+.192*x,.512+.426*y-.04*x,d),fog,-.019,-.004);
 for(let i=1;i<8;i++)strip(bright,u=>face(.54+.43*u,.076+.103*i,-.009),.0015,18,5);
 strip(chrome,u=>face(u,1,-.009),.002,26);
 skin(glassFront,36,8,(u,v)=>face(u,v,-.005+.008*sin(PI*v)*sin(PI*u)));
 strip(gap,u=>base(mix(-.13,.962,u),1,.004),.0021,28)
}

// The repeating prisms have a fixed pitch across the whole reflector.
let prismatic;
function clearReflector(){
 if(prismatic)return prismatic;
 const canvas=document.createElement("canvas");canvas.width=32;canvas.height=32;
 const c=canvas.getContext("2d");
 c.fillStyle='#353c40';c.fillRect(0,0,32,32);
 const edge=[[0,16],[8,0],[24,0],[32,16],[24,32],[8,32]];
 for(let i=0;i<6;i++){
  c.fillStyle=['#7d868d','#4d555b','#ccd3d6','#f9fbf9','#8f9598','#eaedef'][i];
  c.beginPath();c.moveTo(15,14);c.lineTo(...edge[i]);c.lineTo(...edge[(i+1)%6]);c.fill()
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
 prismatic=mat("Pryzmat klosza",0xd5dbde,.34,.35,{map,transparent:true,opacity:.67,depthWrite:false});
 return prismatic
}
const tailCover=lens.clone();
tailCover.color.set(0x7a2c21);tailCover.opacity=.115;
// Lens and reflector share a single curved surface around the rear quarter.
function tail(s) {
 part="RearLamps";
 const top=u=>interp(u,[[0,.866],[.034,.931],[.077,.956],[.218,1.004],[.366,1.034],[.509,1.025],[.766,.974],[.934,.94],[1,.922]]);
 const lamp=(u,v,o=.009)=>{
  const y=mix(.859+.009*u,top(u),v);
  const w=width(B,y),z=mix(.361,w,1-(1-u)**2);
  const p=cap(false,s*z,y,o);
  p[0]+=.022*u**5*(1-(2*v-1)**4*.36);
  return p
 };
 skin(red,76,22,lamp);frame(lamp,gap,.0028);
 const bandTop=u=>Math.min(.924,top(u)-.001);
 const band=(u,v,o=.014)=>lamp(u,(.004+v*(bandTop(u)-.863-.009*u))/(top(u)-.859-.009*u),o);
 skin(tails,72,7,band);
 skin(stop,38,6,(u,v)=>band(.392+u*.548,.075+v*.84,.016));

 skin(fogRear,30,5,(u,v)=>band(.063+.216*u,.12+.75*v,.016));
 for(let i=1;i<=3;i++)strip(red,u=>band(.014+.957*u,i*.244,.016),.00115,52);
 // E86005: indicator above stop/tail. Keep the split clear of both moving edges.
 const bright=(u,v,o=.015)=>{
  const k=.085+u*.715,lo=.929+.0015*Math.cos(u*PI);
  const hi=interp(u,[[0,.932],[.177,.975],[.398,1.001],[.61,.989],[.862,.954],[1,.93]]);
  return lamp(k,(mix(lo,hi,v)-.859-.009*k)/(top(k)-.859-.009*k),o)
 };
 skin(steel,72,14,bright);
 const dir=light(s>0?"tylP":"tylL",0xa6a9ac,0xff5100,.22,.48);
 skin(dir,45,12,(u,v)=>bright(.386+.583*u,.036+v*.928,.017));
 skin(rev,26,9,(u,v)=>bright(.05+.235*u,.05+.9*v,.017));
 // Project the texture along the wrap so the cells do not pinch at the tips.
 const {position,uv}=skin(clearReflector(),66,12,(u,v)=>bright(u,v,.018)).geometry.attributes;
 for(let i=0;i<position.count;i++){
  const run=abs(position.getZ(i))+.72*(position.getX(i)+2.38);
  uv.setXY(i,run/.012,position.getY(i)/.011)
 }
 frame(bright,rib,.00115);
 skin(tailCover,72,16,(u,v)=>lamp(u,v,.019+.003*sin(PI*v)));
 part="Tailgate";
 strip(gap,u=>{
  const y=.653+.448*u;
  const lensStep=clamp((y-.844)/.015)*clamp((1.062-y)/.022);
  return cap(false,hatchWidth(y)*s,y,.003+.019*lensStep)
 },.0036,116);
 part="Valance";
 // Upper bumper joint turns in toward the wheel arch under the lamp.
 const joint=new T.CatmullRomCurve3([[-2.075,.87],[-2.058,.797],[-2.046,.757],[-2.035,.742],[-2.01,.737],[-1.89,.735],[-1.80,.72],[-1.71,.67],[-1.659,.612],[-1.653,.59]].map(([x,y])=>new T.Vector3(x,y,0)));
 strip(gap,t=>{let {x,y}=joint.getPoint(t);return side(x,y,s,.001)},.00195,56);
 const ref=(u,v,o=.005)=>cap(false,s*(.565+.15*u+.01*(1-v)*(2*u-1)),.451-.032*v+.006*(2*u-1)**6*v,o);
 skin(reflect,32,5,ref);frame(ref,trim,.0026);
 for(let i=1;i<4;i++)strip(red,u=>ref(u,i/4,.007),.0012,25)
}
// Separate cast letters on the curved hatch. Work in a unit square per
// character, with an open counter on the O, D and zero and a common rake.
function inscription(str,z,y,w) {
 const widths={M:1.42,O:1.15,N:1.16,D:1.13,E:1,'2':.92,'.':.21,'0':.96,' ':.26,T:1,C:1,i:.2};
 const chars=[...str],spacing=.135,rake=.17;
 const scale=w/(chars.reduce((a,c)=>a+widths[c],0)+spacing*(chars.length-1)+rake);
 const shapes=[];
 let left=-w/2;
 for(const ch of chars){
  const width=widths[ch];
  function trace(points,cut=false){
   const p=cut?new T.Path():new T.Shape();
   for(const [i,point] of points.entries()){
    const args=point.map((n,k)=>k%2?.021*(n-.5):left+scale*(width*n+rake*point[k+1]));
    if(!i)p.moveTo(...args);
    else if(args.length===2)p.lineTo(...args);
    else p.quadraticCurveTo(...args);
   }
   p.closePath();
   if(cut)shapes.at(-1).holes.push(p);else shapes.push(p);
  }
  if(ch==='M')trace([[0,0],[0,1],[.25,1],[.5,.38],[.75,1],[1,1],[1,0],[.83,0],[.83,.7],[.59,0],[.41,0],[.17,.7],[.17,0]]);
  if(ch==='N')trace([[0,0],[0,1],[.24,1],[.8,.29],[.8,1],[1,1],[1,0],[.75,0],[.2,.72],[.2,0]]);
  if(ch==='E')trace([[0,0],[0,1],[1,1],[1,.81],[.22,.81],[.22,.6],[.9,.6],[.9,.41],[.22,.41],[.22,.19],[1,.19],[1,0]]);
  if(ch==='O'||ch==='0'||ch==='D'){
   const r=ch==='D'?0:.34;
   trace([[r,0],[.66,0],[1,0,1,.32],[1,.68],[1,1,.66,1],[r,1],
     ...(r?[[0,1,0,.68],[0,.32],[0,0,r,0]]:[])]);
   trace(r?[[.39,.19],[.61,.19],[.79,.19,.79,.37],[.79,.63],[.79,.81,.61,.81],[.39,.81],
      [.21,.81,.21,.63],[.21,.37],[.21,.19,.39,.19]]:
      [[.21,.19],[.61,.19],[.79,.19,.79,.37],[.79,.63],[.79,.81,.61,.81],[.21,.81]],true);
  }
  if(ch==='2')trace([[0,0],[0,.21],[.12,.36,.62,.57],[.8,.63,.73,.76],[.7,.86,.05,.77],[.05,.96],
     [.97,1.14,.99,.74],[1,.5,.75,.42],[.26,.21],[1,.21],[1,0]]);
  if(ch==='T')trace([[0,1],[1,1],[1,.79],[.62,.79],[.62,0],[.38,0],[.38,.79],[0,.79]]);
  if(ch==='C')trace([[1,1],[.34,1],[0,1,0,.68],[0,.32],[0,0,.34,0],[1,0],[1,.19],[.42,.19],
     [.23,.19,.23,.37],[.23,.63],[.23,.81,.42,.81],[1,.81]]);
  if(ch==='i')trace([[0,0],[1,0],[1,.69],[0,.69]]);
  if(ch==='i'||ch==='.'){
   const a=ch==='i'?.81:0;
   trace([[0,a],[1,a],[1,a+.19],[0,a+.19]]);
  }
  left+=scale*(width+spacing);
 }
 const geo=new T.ExtrudeGeometry(shapes,{depth:.0026,bevelThickness:.00055,bevelSize:.00045,bevelSegments:2,curveSegments:5});
 // Transport the normals with the surface. Recomputing flat triangle
 // normals after bending makes seams across the polished letter faces.
 const {position:p,normal:n}=geo.attributes;
 const basis=new T.Matrix4(),normalMatrix=new T.Matrix3(),dir=new T.Vector3();
 const du=new T.Vector3(),dv=new T.Vector3(),dw=new T.Vector3(),origin=new T.Vector3(),step=.00005;
 for(let i=0;i<p.count;i++){
  const u=z+p.getX(i),v=y+p.getY(i),d=.001+p.getZ(i);
  origin.fromArray(cap(false,u,v,d));
  du.fromArray(cap(false,u+step,v,d)).sub(origin);
  dv.fromArray(cap(false,u,v+step,d)).sub(origin);
  dw.fromArray(cap(false,u,v,d+step)).sub(origin);
  normalMatrix.getNormalMatrix(basis.makeBasis(du,dv,dw));
  dir.fromBufferAttribute(n,i).applyNormalMatrix(normalMatrix);
  n.setXYZ(i,dir.x,dir.y,dir.z);
  p.setXYZ(i,origin.x,origin.y,origin.z);
 }
 add(geo,mat(str,0xe2e5e8,.21,.84));
}
function hatch(){
 part="Tailgate";
 strip(gap,u=>cap(false,mix(-.458,.458,u),.653,.003),.0035);
 strip(smoke,u=>cap(false,mix(-.431,.431,u),.96,.001),.0016);
 strip(trim,u=>cap(false,mix(-.351,.351,u),.859,.007),.0054);
 let tab=plate();tab.rotation.y=PI;tab.position.set(-2.333,.788,0);tab.userData.onLid=true;root.add(tab);
 inscription('MONDEO',-.454,.826,.202);inscription('2.0 TDCi',.456,.826,.136);
 badge(false,.912,.075);
 let light=(u,v,o=.01)=>cap(false,(u-.5)*(.302+.078*v),1.043+.035*v+.002*(2*u-1)**8*(1-v),o);
 skin(red,42,6,light);frame(light,gap,.0027);
 // Five W5W bulbs behind the red lens, attached to the hatch.
 for(let j=-2;j<=2;j++){
  const pos=cap(false,.058*j,1.061,.011);
  oval(third,pos,[.004,.0095,.022]);
 }
 for(let i=1;i<=3;i++)strip(red,u=>light(.032+.936*u,i/4,.0154),.00077,38);
 skin(tailCover,44,8,(u,v)=>light(u,v,.016));
 part="Valance";
 let valance=(u,v,o=.009)=>cap(false,(.648-.023*v**6)*(2*u-1),.329+.057*v+.009*(2*u-1)**6,o);
 skin(trim,72,8,valance);strip(gap,u=>valance(u,1),.0036,52);
 for(let i=0;i<4;i++){
  let z=(i-1.5)*.239;
  let opening=(u,v)=>cap(false,z+(u-.5)*(.186-.012*(2*v-1)**4),.356+.011*(2*v-1),.014);
  skin(gap,20,10,opening);frame(opening,jet,.0019);
 }
 strip(smoke,u=>cap(false,mix(-.798,.798,u),.453,.002),.00125,90);
 // Tow-eye cover on the right of the lower bumper.
 strip(smoke,u=>{
  const rounded=q=>Math.sign(q)*Math.pow(abs(q),.5);
  return cap(false,.337+.027*rounded(cos(u*PI*2)),.412+.024*rounded(sin(u*PI*2)),.0012)
 },.0011,48);
 let capDoor=u=>{
  let f=t=>Math.sign(t)*pow(abs(t),.64);
  let x=-1.49+.091*f(cos(2*PI*u)),y=.967+.063*f(sin(2*PI*u));
  return side(x,y,1,.002)
 };
 strip(gap,capDoor,.00235,62)
}
function fascias(){grilles();for(let s of [-1,1]){headlamp(s);tail(s)}hatch()}





let lidMotion, cargo;
export function setHatch(t){ if(lidMotion)lidMotion(clamp(t)) }
export function setCargo(enabled){if(cargo)cargo.visible=Boolean(enabled)}

// Five-door tailgate. Its window, wiper, inboard light clusters, number
// plate and third brake light all move around the same roof hinge.
const rearStation=u=>mix(-2.035,-1.151,u);
const screenLimit=u=>mix(.618/rail(-2.035),.922,u);
const hatchWidth=y=>interp(y,[[.653,.456],[.656,.51],[.679,.541],[.816,.584],[.937,.617],[1.042,.623],[1.098,.618]]);
function hatchEdge(u,s){
 return canopy(rearStation(u),s*screenLimit(u))
}
function rearScreen(){
 const screen=(u,v,o=0)=>canopy(rearStation(u),(2*v-1)*screenLimit(u),o);
 const frit=glass2.clone();frit.name="Obwódka szyby";frit.color.set(0x0c1116);
 frit.transparent=false;frit.depthWrite=true;frit.opacity=1;
 part="Tailgate";
 skin(glass2,44,46,screen,true,"Tailgate.Glass");
 for(let k of [0,1]){
  let s=k*2-1;
  skin(paint,52,8,(u,v)=>canopy(rearStation(u),s*mix(screenLimit(u),1,v)),!k,"Body");
  // The ceramic frit broadens into the rounded corners of the glass.
  const edge=u=>.044+.057*(1-ease(u/.204))+.027*ease((u-.818)/.182);
  skin(frit,44,4,(u,v)=>screen(u,mix(k,1-k,v*edge(u)),.0009));
  strip(trim,u=>screen(u,k,.001),.0038,54);
  skin(frit,44,3,(u,v)=>screen(mix(k,1-k,v*(k?.07:.09)),u,.0007));
  strip(gap,u=>screen(k,u,.002),.0039,46);
 }
 // Painted return at the base of the window.
 skin(paint,46,3,(u,v)=>screen(v*.036,u,.002),false,"Body.Tailgate");
 strip(trim,u=>screen(.036,u,.0032),.0031,46);
 for(let k of [0,1])strip(trim,u=>screen(u,k,-.006),.008,54);
 // Printed heating wires follow the curved glass.
 const heat=mat("Ścieżki ogrzewania",0x683f2d,.6,.24);
 for(let i=0;i<11;i++)strip(heat,u=>screen(.114+.078*i,.047+.906*u,.0004),.00039,36,4);
}

// Clip along the seam in body coordinates. Separate each triangular facet
// that crosses it, including its interpolated normal and UV coordinates.
function splitSeam(mesh,moving){
 const g=mesh.geometry, attr=g.attributes, idx=g.index.array;
 const coords=attr.position.array, normals=attr.normal.array, tex=attr.uv.array;
 const fields=new Float32Array(attr.position.count);
 let minF=Infinity,maxF=-Infinity;
 for(let i=0;i<fields.length;i++){
  let p=i*3,y=coords[p+1],v=min(y-.653,hatchWidth(y)-abs(coords[p+2]));
  fields[i]=v;minF=min(minF,v);maxF=max(maxF,v);
 }
 if(minF>=0){ moving.add(mesh);return }
 if(maxF<=0)return;
 const colors=attr.color?.array;
 const sides=[0,1].map(()=>({p:[],n:[],uv:[],rgb:[],index:[],keys:new Map()}));
 const emit=(side,ia,ib=ia)=>{
  let part=sides[side];
  if(ib<ia)[ia,ib]=[ib,ia];
  let key=ia*fields.length+ib;
  if(part.keys.has(key))return part.keys.get(key);
  let t=ia===ib?0:fields[ia]/(fields[ia]-fields[ib]);
  let index=part.p.length/3;part.keys.set(key,index);
  for(let k=0;k<3;k++){
   part.p.push(mix(coords[3*ia+k],coords[3*ib+k],t));
   part.n.push(mix(normals[3*ia+k],normals[3*ib+k],t));
   if(colors)part.rgb.push(mix(colors[3*ia+k],colors[3*ib+k],t));
  }
  for(let k=0;k<2;k++)part.uv.push(mix(tex[2*ia+k],tex[2*ib+k],t));
  return index
 };
 for(let i=0;i<idx.length;i+=3){
  for(let side=0;side<2;side++){
   const poly=[];
   for(let j=0;j<3;j++){
    let a=idx[i+j],b=idx[i+(j+1)%3];
    if((fields[a]>=0)===Boolean(side))poly.push(emit(side,a));
    if((fields[a]>=0)!==(fields[b]>=0))poly.push(emit(side,a,b));
   }
   if(poly.length>=3)sides[side].index.push(...poly.slice(0,3));
   if(poly.length===4)sides[side].index.push(poly[0],poly[2],poly[3])
  }
 }
 for(let [i,{p,n,uv,rgb,index}] of sides.entries()){
  let out=new T.BufferGeometry();
  let pos=new T.Float32BufferAttribute(p,3),normal=new T.Float32BufferAttribute(n,3);
  out.setAttribute('position',pos);
  out.setAttribute('normal',normal);
  if(colors)out.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  out.setAttribute('uv',new T.Float32BufferAttribute(uv,2));out.normalizeNormals();
  let a=new T.Vector3(),b=a.clone(),c=a.clone(),keep=[];
  for(let k=0;k<index.length;k+=3){
   a.fromBufferAttribute(pos,index[k]);b.fromBufferAttribute(pos,index[k+1]);c.fromBufferAttribute(pos,index[k+2]);
   if(b.sub(a).cross(c.sub(a)).lengthSq()>1.1e-24)keep.push(index[k],index[k+1],index[k+2])
  }
  out.setIndex(keep);
  if(i){
   let panel=new T.Mesh(out,mesh.material);panel.name=mesh.name+'.Inner';moving.add(panel)
  }else mesh.geometry=out
 }
 g.dispose();
}

function installLiftback(){
 const hinge=new T.Group(),moving=new T.Group();
 hinge.name="Liftback hinge";moving.name="Liftback panel";
 hinge.position.set(-1.151,1.415,0);
 moving.position.copy(hinge.position).negate();
 cargo=new T.Group();cargo.name="Business cargo";cargo.visible=false;
 for(let mesh of [...root.children]){
  if(mesh.name.startsWith('Tailgate')||mesh.name==='Body.Tailgate'||mesh.userData.onLid)moving.add(mesh);
  else if(mesh.name==='Body.Rear'||mesh.name==='RearLamps')splitSeam(mesh,moving);
  else if(mesh.name==="Cargo")cargo.add(mesh)
 }
 hinge.add(moving);root.add(hinge,cargo);
 const supports=[];
 const rod=(radius,length,m,name)=>{
  let bar=new T.Mesh(new T.CylinderGeometry(radius,radius,length,14),m);
  bar.name=name;root.add(bar);return bar
 };
 for(let s of [-1,1]){
  supports.push({
   base:new T.Vector3(-1.899,1.079,.57*s),
   tip:new T.Vector3(-1.506,1.207,.502*s),
   strut:rod(.013,.307,jet,"Lift support"),
   piston:rod(.0065,.265,chrome,"Piston")
  })
 }
 const yAxis=new T.Vector3(0,1,0),tipPoint=new T.Vector3(),axis=new T.Vector3();
 lidMotion=t=>{
  hinge.rotation.z=-t*PI*.37;
  for(let {base,tip,strut,piston} of supports){
   tipPoint.copy(tip).sub(hinge.position).applyQuaternion(hinge.quaternion).add(hinge.position);
   axis.subVectors(tipPoint,base).normalize();
   strut.position.copy(tipPoint).addScaledVector(axis,-.1535);
   strut.quaternion.setFromUnitVectors(yAxis,axis);
   piston.quaternion.copy(strut.quaternion);
   let extension=base.distanceTo(tipPoint)-.294;
   piston.position.copy(base).addScaledVector(axis,extension/2);
   piston.scale.y=extension/.265;
  }
 };
 setHatch(0)
}

function hatchTrim(){
 // Close-fitting felt liner. Under the hatch the contact shadow is strongest
 // at the seat back, over the wheel houses and below the loading lip.
 const felt=document.createElement('canvas');felt.width=512;felt.height=512;
 const context=felt.getContext('2d');
 const fabric=context.createImageData(512,512);
 let state=132;
 for(let iy=0;iy<512;iy++)for(let ix=0;ix<512;ix++){
  state=(Math.imul(1664525,state)+1013904223)>>>0;
  const margin=Math.min(ix,511-ix,iy,511-iy);
  const value=(32+(state>>>27)*.48)*(1-.57*Math.exp(-margin/27));
  fabric.data.set([value,value+1,value+2,255],4*(iy*512+ix))
 }
 context.putImageData(fabric,0,0);
 const carpetMap=new T.CanvasTexture(felt);carpetMap.colorSpace=T.SRGBColorSpace;
 const matting=mat("Wykładzina",0xd1d2d3,.96,0,{map:carpetMap});
 const shell=mat("Osłona bagażnika",0x242629,.64,.015);
 const join=(a,b,t)=>a.map((x,k)=>mix(x,b[k],t));
 const rearLip=(s,t)=>cap(false,s*hatchWidth(.653+.447*t),.653+.447*t);
 const backEdge=(s,t)=>{
  let p=rearLip(s,t);return [-2.233+.042*t,mix(.691,1.034,t),s*(abs(p[2])-.049)]
 };
 const deck=(s,t)=>{
  let a=rearLip(s,1),b=hatchEdge(0,s);
  let p=join(a,b,t);p[1]+=.0054*sin(PI*t);return p
 };
 const threshold=u=>cap(false,mix(-.456,.456,u),.653);
 part="Tailgate";
 // Form the trim as a single moulding. With the hatch open +X faces the user.
 const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
 const pull=(z,y)=>Math.hypot(max(0,abs(abs(z)-.343)-.069),max(0,abs(y-.789)-.009));
 const lining=(z,y)=>{
  const t=(y-.691)/.343;
  let x=backEdge(1,t)[0]+.009*(1-(z/.56)**2);
  x+=.015*smooth((y-.83)/.03)-.016*smooth((y-.985)/.035);
  x+=.034*smooth((.211-abs(z))/.089)*smooth((y-.845)/.047);
  x-=.037*smooth((.032-pull(z,y))/.021);
  x-=.013*smooth((.12-abs(z))/.041)*smooth((.766-y)/.04);
  return [x,y,z]
 };
 skin(shell,122,56,(u,v)=>lining(backEdge(1,v)[2]*(u*2-1),.691+.343*v));
 skin(paint,56,7,(u,v)=>join(threshold(u),lining((2*u-1)*backEdge(1,0)[2],.691),v));
 skin(shell,64,12,(u,v)=>join(lining((u*2-1)*backEdge(1,1)[2],1.034),
   canopy(-2.035,(2*u-1)*screenLimit(0),-.037),v));
 skin(paint,52,3,(u,v)=>canopy(-2.035,(2*u-1)*screenLimit(0),-.037*v));
 strip(trim,u=>canopy(-2.035,(2*u-1)*screenLimit(0),-.034),.009,52);
 // Zinc latch, striker slot and the service access panel below both hand pulls.
 box(trim,[-2.28,.671,0],[.078,.046,.128],.013);
 box(gap,[-2.291,.643,0],[.036,.016,.052],.003);
 box(steel,[-2.287,.641,0],[.012,.016,.016],.004);
 box(gap,[-2.24,.714,0],[.021,.048,.103],.011);
 box(steel,[-2.227,.714,0],[.008,.027,.055],.004);
 box(trim,[-2.221,.711,0],[.006,.021,.022],.002);
 const rim=t=>Math.sign(t)*pow(abs(t),.4);
 strip(gap,u=>{
  let z=.431*rim(cos(2*PI*u)),y=.862+.028*rim(sin(2*PI*u));
  let p=lining(z,y);p[0]+=.0012;return p
 },.0016,120);
 for(const s of [-1,1]){
  const grip=(u,v,o=0)=>{
   const a=2*PI*u;
   let p=lining(s*.343+.084*v*rim(cos(a)),.789+.022*v*rim(sin(a)));
   p[0]+=.003+o;return p
  };
  skin(gap,52,9,(u,v)=>grip(u,.001+.999*v));
  strip(trim,u=>grip(u,1.1,.002),.003,56,8);
  strip(smoke,u=>grip(.55+.4*u,.96,.003),.0018,32)
 }
 for(let s of [-1,1]){
  skin(paint,44,8,(u,v)=>join(rearLip(s,u),lining(backEdge(s,u)[2],.691+u*.343),v));
  skin(paint,22,5,(u,v)=>join(deck(s,u),join(backEdge(s,1),canopy(-2.035,s*screenLimit(0),-.037),u),v));
  skin(trim,44,8,(u,v)=>{let [x,y,z]=hatchEdge(u,s);
   return [x,y-.029*sin(PI*v*.68),z-.029*v*s]});
  strip(trim,u=>{let [x,y,z]=hatchEdge(u,s);return [x,y-.022,z-.015*s]},.014,46);
  strip(gap,u=>{let [x,y,z]=deck(s,u);return [x,y+.001,z]},.0036,34);
  strip(rubber,u=>{let [x,y,z]=backEdge(s,u);return [x-.012,y,z+.004*s]},.005,45);
  // The back of the two-part rear-light units.
  skin(smoke,30,4,(u,v)=>{
   let y=mix(.867,1.039,u),z=hatchWidth(y)*s;
   let p=cap(false,z,y,.027);
   return join(p,cap(false,z,y,-.008),v)
  });
  oval(steel,[-1.506,1.207,.502*s],[.018,.015,.015]);
  line(trim,[[-1.51,1.249,.577*s],[-1.51,1.228,.533*s],[-1.506,1.207,.502*s]],.011,8);
  box(trim,[-1.197,1.382,.443*s],[.104,.039,.056],.009,[0,0,.27]);
  box(rubber,[-2.283,.692,.455*s],[.034,.026,.026],.01)
 }
 strip(trim,u=>canopy(-1.16,mix(-.909,.909,u),-.018),.016,56);
 part="Hatch jamb";
 // Stationary aperture with deep painted flanges, seal and interior side panels.
 for(let s of [-1,1]){
  let inner=u=>{
   let [x,y,z]=hatchEdge(u,s);return [x+.016*(1-u),y-(.06-.021*u),z-s*.031]
  };
  skin(paint,48,6,(u,v)=>join(hatchEdge(u,s),inner(u),v));
  strip(rubber,inner,.011,48,8);
  skin(shell,48,6,(u,v)=>{
   let p=inner(u);return join(p,[p[0],p[1]-.022,p[2]+.054*s],v)
  });
  const channel=new T.CatmullRomCurve3([
   [-2.258,.692,.398],[-2.255,.696,.442],[-2.249,.711,.476],[-2.241,.742,.501],
   [-2.235,.785,.519],[-2.218,.844,.535],[-2.192,.923,.548],[-2.161,.995,.556],[-2.136,1.036,.568]
  ].map(([x,y,z])=>new T.Vector3(x,y,z*s)));
  const surround=t=>channel.getPoint(t).toArray();
  skin(paint,52,10,(u,v)=>join(rearLip(s,u),surround(u),v));
  strip(rubber,surround,.011,56,8);
  skin(trim,44,8,(u,v)=>{
   let p=surround(u);
   return join(p,[-2.048,p[1]-.017,p[2]+s*.035],v)
  });
  skin(paint,24,6,(u,v)=>join(deck(s,u),join(surround(1),inner(0),u),v));
  strip(rubber,u=>join(surround(1),inner(0),u),.011,26,8);
  // Mould the side liners over both wheel housings, with a clipped pocket
  // near the sill and a rounded return into the quarter light.
  const sideLiner=(u,v)=>{
   const x=mix(-2.177,-1.381,u);
   const arch=Math.exp(-((x+1.595)**2)/.062);
   const y=.673+.384*v;
   const z=.551-.036*arch+.047*smooth((v-.39)/.37)+.021*sin(PI*u)
    -.041*smooth((v-.81)/.19)-.04*pow(1-u,7);
   return [x,y,s*z]
  };
  skin(matting,49,33,sideLiner);
  skin(shell,42,9,(u,v)=>join(sideLiner(u,1),[mix(-2.105,-1.386,u),1.032,.706*s],v));
  strip(trim,u=>sideLiner(u,.997),.006,48);
  skin(shell,42,8,(u,v)=>join(surround(u),sideLiner(0,u),v));
  strip(trim,v=>sideLiner(0,v),.0034,37);
  const slot=(u,v,o=0)=>{
   const p=sideLiner(.23+.118*v*rim(cos(PI*2*u)),.26+.185*v*rim(sin(PI*2*u)));
   p[2]-=s*o;return p
  };
  skin(trim,36,7,(u,v)=>slot(u,.001+.999*v,.003));
  strip(shell,u=>slot(u,1,.004),.003,40);
  for(let j=0;j<5;j++)strip(gap,u=>{
   let p=sideLiner(.157+.148*u,.179+.042*j);p[2]-=.007*s;return p
  },.0031,14);
  line(trim,[[-1.897,1.078,.57*s],[-1.894,1.085,.604*s],[-1.884,1.104,.651*s]],.013,12);
  oval(chrome,[-1.899,1.079,.57*s],[.016,.016,.016]);
  box(trim,[-1.147,1.378,.444*s],[.081,.036,.059],.009);
  for(let x of [-1.545,-2.062]){
   box(gap,[x,.684,.496*s],[.078,.013,.07],.005);
   line(steel,[[x-.018,.69,.508*s],[x-.018,.698,.482*s],[x+.018,.698,.482*s],[x+.018,.69,.508*s]],.0036,13)
  }
  box(gap,[-1.892,.909,.586*s],[.115,.055,.04],.011);
  box(mat("Lampka",0xe6d6af,.5,0,{emissive:0xf3c880,emissiveIntensity:.5}),[-1.893,.909,.563*s],[.09,.035,.006],.0026)
 }
 let thresholdInner=u=>[-2.258,.692,mix(-.398,.398,u)];
 skin(paint,52,8,(u,v)=>join(threshold(u),thresholdInner(u),v));
 strip(rubber,thresholdInner,.011,46,8);
 box(trim,[-2.21,.65,0],[.136,.068,.968],.015);
 box(shell,[-2.218,.688,0],[.085,.019,.931],.007);
 for(let i=-31;i<=31;i++)if(abs(i)>4)box(trim,[-2.217,.698,.0145*i],[.056,.003,.004],.0008);
 box(gap,[-2.229,.698,0],[.064,.007,.114],.003);
 line(steel,[[-2.227,.699,-.02],[-2.227,.718,-.019],[-2.227,.718,.019],[-2.227,.699,.02]],.005,19);
 // Close the roof's folded edge and both hinge pockets.
 skin(paint,56,5,(u,v)=>join(canopy(-1.151,mix(-.924,.924,u)),canopy(-1.119,mix(-.873,.873,u),-.036),v));
 strip(rubber,u=>canopy(-1.119,mix(-.873,.873,u),-.032),.012,42,8);
 for(let s of [-1,1]){
  box(trim,[-1.16,1.393,s*.443],[.056,.038,.067],.009);
  box(steel,[-1.16,1.409,s*.443],[.024,.022,.074],.009);
  box(trim,[-1.888,1.087,s*.608],[.067,.026,.062],.009,[0,0,.33]);
  box(smoke,[-1.898,1.075,s*.587],[.047,.019,.041],.008,[0,0,.33])
 }
 box(matting,[-1.808,.671,0],[.743,.02,1.119],.009);
 for(let s of [-1,1])strip(gap,u=>[-1.456-.704*u,.6816,.532*s],.0014,12);
 box(trim,[-2.12,.682,0],[.045,.005,.129],.002);
 box(gap,[-2.118,.685,0],[.029,.002,.104],.001);
 loadSamples()
}

function loadSamples(){
 part="Cargo";
 // One document carton with lever-arch files and one zipped computer bag.
 const kraft=mat("Tektura",0xb08856,.86,0);
 const paper=mat("Papier",0xece7d9,.78,0);
 const tape=mat("Okleina",0xdeb982,.66,0);
 const bag=mat("Torba",0x22242b,.65,.04);
 const navy=mat("Segregatory",0x29496a,.4,0);
 const carton=[-1.82,.807,.266],w=.414;
 box(gap,[-1.82,.682,.266],[.422,.001,.418],.0004);
 box(gap,[-1.835,.682,-.262],[.37,.001,.475],.0004);
 box(kraft,carton,[.417,.251,w],.006);
 box(gap,[-1.82,.932,.266],[.393,.002,.397],.001);
 box(kraft,[-2.027,.958,.266],[.009,.058,w],.003);
 box(kraft,[-1.614,.958,.266],[.009,.058,w],.003);
 for(let s of [-1,1])box(kraft,[-1.82,.958,.266+s*.204],[.407,.058,.009],.002);
 box(tape,[-2.031,.819,.266],[.004,.089,.127],.0017);
 box(gap,[-2.034,.826,.266],[.006,.032,.093],.009);
 for(let j=0;j<5;j++){
  let z=.112+j*.077;
  box(j===3?steel:navy,[-1.823,.977,z],[.326,.143,.074],.004);
  box(paper,[-1.823,1.049,z],[.308,.003,.057],.0013);
  box(smoke,[-1.818,1.051,z],[.304,.001,.001],.0004);
  box(paper,[-1.988,1.019,z],[.004,.045,.046],.001);
  box(smoke,[-1.991,1.021,z],[.001,.006,.024],.0005);
 }
 const cv=document.createElement('canvas');cv.width=512;cv.height=132;let c=cv.getContext('2d');
 c.fillStyle='#eae9e2';c.fillRect(0,0,512,132);c.fillStyle='#22262b';c.font='bold 56px Arial';c.fillText('ARCHIWUM',16,67);
 c.font='32px Arial';c.fillText('Faktury',17,111);
 c.fillStyle='#29496a';c.fillRect(335,0,177,132);c.fillStyle='#f5f5f0';c.font='bold 57px Arial';c.fillText('2008',357,88);
 let labelMap=new T.CanvasTexture(cv);labelMap.colorSpace=T.SRGBColorSpace;labelMap.anisotropy=4;
 let label=add(new T.PlaneGeometry(.247,.062),mat("Etykieta",0xffffff,.73,0,{map:labelMap}));
 label.position.set(-2.033,.743,.266);label.rotation.y=-PI*.5;
 let x=-1.835,z=-.262;
 box(trim,[x,.688,z],[.342,.011,.44],.005);
 box(bag,[x,.769,z],[.367,.164,.478],.032);
 box(trim,[x,.844,z],[.355,.042,.467],.019);
 box(bag,[x-.019,.867,z],[.279,.03,.431],.014);
 for(let [h,matl] of [[.797,smoke],[.819,trim],[.827,jet]])strip(matl,u=>{
  let t=u*PI*2;return [x+.183*Math.sign(cos(t))*pow(abs(cos(t)),.205),h,z+.237*Math.sign(sin(t))*pow(abs(sin(t)),.205)]
 },.0031,76);
 for(let s of [-1,1]){
  box(jet,[x-.182,.763,z+.095*s],[.018,.072,.048],.006);
  box(steel,[x-.19,.774,z+.095*s],[.013,.021,.036],.004)
 }
 line(trim,[[x-.195,.773,z-.096],[x-.232,.782,z-.081],[x-.234,.782,z+.081],[x-.195,.773,z+.096]],.014,25);
 box(gap,[x-.095,.882,z],[.008,.003,.339],.001);
 box(steel,[x-.096,.885,z-.12],[.015,.007,.033],.003)
}
