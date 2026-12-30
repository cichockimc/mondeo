import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {plate} from './wheels.js';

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
export const paint=mat("Sea Grey",0x59626b,.245,.59);
const trim=mat("Tworzywo",0x16181a,.51,.08),gap=mat("Szczelina",0x080a0c,.83,0),jet=mat("Czerń",0x0a0e12,.22,.34),
 steel=mat("Satyna",0xb5b8b9,.28,.7),chrome=mat("Chrom",0xdfe2e4,.137,.92),liner=mat("Podsufitka",0xb3b1a8,.92,0),
 glass=mat("Szkło",0x45636c,.118,.36,{transparent:true,opacity:.29,depthWrite:false,side:T.FrontSide}),
 glass2=glass.clone(),rubber=mat("Uszczelka",0x14171b,.46),
 mirror=mat("Lusterko",0xb9c8cf,.09,1);
glass2.name="Szkło tylne";glass2.opacity=.36;
export const bulbs={};
function light(name,c,l,r=.24,m=.4){
 const b=mat(name,c,r,m,{emissive:l,emissiveIntensity:0});bulbs[name]=b;return b;
}
const pos=light("postojowe",0xebe6da,0xffdda8),low=light("mijania",0xbfc4c4,0xffeacd),
 high=light("drogowe",0xd3d6d4,0xffefd2),fog=light("halogeny",0xccccbe,0xffdfad),
 stop=light("stop",0xad0410,0xff0203),third=light("trzeci",0x8c0410,0xff1210),
 tails=light("pozycyjne",0x930716,0xff0102),rev=light("cofania",0xd2d0c7,0xffe9c6),
 fogRear=light("mgla",0xa20716,0xff0202),signal=[light("lewy",0xc56c0f,0xff6200),light("prawy",0xc56c0f,0xff6200)],
 red=mat("Klosz rubin",0x810b14,.18,.41),reflect=mat("Odblask",0xae0613,.23,.35),
 lens=mat("Szkło reflektorów",0xc8d3e2,.1,.39,{transparent:true,depthWrite:false,opacity:.2}),
 rib=mat("Pryzmat",0xede5df,.2,.38),smoke=mat("Grafit",0x42474d,.32,.47);
let root,part,cache;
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
const topEdge=x=>interp(x,[[B,1.065],[-1.78,1.061],[-1.52,1.044],[-1,1.019],[-.2,.98],[.93,.928],[1.54,.891],[F,.831]]);
const belt=x=>topEdge(x)-interp(x,[[B,.087],[-1.72,.104],[-.25,.093],[.86,.094],[1.45,.087],[F,.09]]);
const bot=x=>interp(x,[[B,.247],[-1.86,.208],[-1.42,.198],[-.97,.184],[.88,.176],[1.425,.182],[F,.181]]);
const swell=(x,y)=>Math.hypot(abs(x)-1.425,max(0,y-.316));
function width(x,y) {
 let h=topEdge(x),l=belt(x),q=(y-bot(x))/(l-bot(x)),d=swell(x,y);
 let mid=interp(x,[[B,.897],[-1.84,.914],[-1.43,.922],[-1,.916],[-.35,.913],[.64,.919],[1.4,.924],[F,.891]]);
 let base=interp(q,[[0,-.062],[.04,-.036],[.09,-.024],[.208,-.028],[.226,-.031],[.26,-.024],[.44,-.011],[.8,.002],[.97,.001],[1,0]]);
 if(y>l)base=interp((y-l)/(h-l),[[0,0],[.09,-.011],[.33,-.025],[.7,-.043],[1,-.071]]);
 let w=mix(mid+base,.9428,interp(d,[[.346,1],[.37,.995],[.45,.30],[.473,.055],[.48,0],[1,0]])*clamp((x-B)/.21)*clamp((F-x)/.21));
 return min(.943,w);
}
function side(x,y,s,off=0){return [x,y,(width(x,y)+off)*s]}
function archY(x){
 let d=abs(abs(x)-1.425);return d>=.358?bot(x):.315+sqrt(max(0,.358**2-d*d));
}
function capHeight(f,z){
 return f?interp(abs(z),[[0,.732],[.3,.727],[.48,.74],[.555,.802],[.71,.84],[.815,.847],[.93,.83]]):interp(abs(z),[[0,1.093],[.58,1.084],[.83,1.065]]);
}
function endX(f,y){
 return f?interp(y,[[.14,2.295],[.2,2.309],[.255,2.304],[.45,2.345],[.493,2.35],[.57,2.34],[.69,2.307],[.81,2.22],[.88,2.16]]):
 interp(y,[[.16,-2.31],[.23,-2.374],[.294,-2.403],[.376,-2.39],[.39,-2.414],[.55,-2.428],[.595,-2.42],[.642,-2.37],[.775,-2.365],[.802,-2.397],[.86,-2.39],[.91,-2.367],[1.024,-2.33],[1.09,-2.365]]);
}
function cap(f,z,y,off=0){
 let x=f?F:B, w=width(x,y),t=clamp(abs(z)/w);
 let k=f?sqrt(max(0,1-pow(t,3.45))):sqrt(max(0,1-pow(t,5.1)));
 let recess=f?0:.062*clamp((.416-.6*max(0,.8-y)-abs(z))/.067)*clamp((.815-y)/.026)*clamp((y-.644)/.022);
 return [mix(x,endX(f,y)+recess,k)+(f?1:-1)*off*(.19+.81*k),y,z+Math.sign(z)*off*(1-k)];
}
function sheet() {
 part="Body";
 for(let s of [-1,1]){
  let X=[B,-1.783,-1.067,1.067,1.783,F];
  for(let n=0;n<5;n++){
   let xx=u=>n%2?mix(X[n],X[n+1],.5-.5*cos(PI*u)):mix(X[n],X[n+1],u);
   for(let j=0;j<2;j++)skin(paint,n===2?87:56,j?12:48,(u,v)=>{
    let x=xx(u),y=j?mix(belt(x),topEdge(x),v):mix(n%2?archY(x):bot(x),belt(x),v);
    return side(x,y,s)
   },s<0);
  }
  for(let axle of [-1.425,1.425]){
   let arch=(u,d=0)=>{let a=PI*clamp((u-.1)/.8),x=axle+(.358+d)*cos(a),y=.315+(.358+d)*sin(a);
    if(u<.1||u>.9)y=mix(bot(x),.315,min(u,1-u)*10);return [x,y]};
   let at=(u,d=0)=>side(...arch(u,d),s);
   skin(trim,80,3,(u,v)=>{let [x,y,z]=at(u);return [x,y,z-v*s*.29]});
   skin(gap,80,2,(u,v)=>{let [x,y]=arch(u);return [x,mix(.168,y,v),s*.65]});
   skin(paint,80,5,(u,v)=>{let [x,y,z]=at(u,.005*v);return [x,y,z-.014*(1-v)**2*s]});
   strip(paint,u=>at(u,.004),.003,90)
  }
  strip(trim,u=>side(mix(-1.069,1.069,u),mix(.189,.18,u),s),.009);
 }
 for(let f of [false,true]){
  let x=f?F:B;
  skin(paint,128,90,(u,v)=>{
   let t=sin((u-.5)*PI),yt=capHeight(f,t*width(x,topEdge(x)));
   let y=mix(bot(x)+(f?-.032:-.045)*(1-t*t),mix(yt,topEdge(x),pow(t,24)),v);
   return cap(f,t*width(x,y),y);
  },!f)
 }
 // Bonnet and the short sheet metal return below the rear screen.
 for(let f of [true,false]){
  let x=f?F:B,x0=f?.93:-2.035;
  let surface=(u,v)=>{
   let t=2*u-1,y=mix(capHeight(f,t*width(x,topEdge(x))),topEdge(x),pow(t,24)),z=t*width(x,y);
   let p=cap(f,z,y),x1=mix(x0,x,v),w=width(x1,topEdge(x1)),r=1-t*t;
   let c=f?.019:.017;
   let h=mix(topEdge(x0)+c*r,p[1],v)+r*(f?.051:.009)*sin(v*PI);
   let ridge=f?interp(abs(t),[[0,0],[.49,0],[.587,.008],[.62,.014],[.67,.006],[.79,.004],[1,0]])*sin(PI*v):0;
   return [mix(x0+(f?.161:-.139)*r,p[0],v),mix(h,topEdge(x1),pow(t,12))+ridge,mix(t*w,z,v**3)];
  };
  skin(paint,96,48,surface,f);
  if(f)for(let s of [-1,1])strip(gap,u=>surface(.5+s*(.457-.079*u),u),.00295,60);
 }
 part="Floor";box(trim,[-.02,.169,0],[3.99,.084,1.33],.027);
 for(let [x,d] of [[0,2.12],[2,.412],[-2.064,.537]])box(trim,[x,.235,0],[d,.137,1.604],.035);
}

const archRoof=x=>interp(x,[[-2.035,1.064],[-1.89,1.097],[-1.39,1.284],[-1.09,1.373],[-.8,1.427],[-.38,1.447],[-.06,1.426],[.137,1.385],[.383,1.273],[.93,.928]]);
function rail(x){
 let h=topEdge(x),y=archRoof(x);
 return width(x,h)-max(0,y-h)*interp(x,[[-2.035,.45],[-1.5,.5],[-1,.39],[0,.39],[.93,.337]])
}
function canopy(x,t,o=0){
 let y=archRoof(x),r=1-t*t,w=rail(x),dx=interp(x,[[-2.035,-.139],[-1.26,-.063],[-.98,0],[.01,0],[.3,.071],[.93,.161]]);
 let c=interp(x,[[-2.035,.017],[-1.33,.063],[-.55,.054],[.05,.071],[.73,.046],[.93,.019]]);
 return [x+dx*r,y+c*(1-t*t*.82-.18*t**8)+o,t*w]
}
function windowPt(x,h,s,o=0){
 let a=topEdge(x),b=archRoof(x),u=clamp((h-a)/(b-a||.001)),w=mix(width(x,a),rail(x),u)+.012*sin(u*PI);
 return [x,h,s*(w+o)]
}
const wLow=x=>topEdge(x)+interp(x,[[-1.663,.076],[-1.55,.04],[-1.33,.015],[-1.07,.011],[-.23,.011],[.68,.01],[.805,.009]]);
const wHigh=x=>archRoof(x)-interp(x,[[-1.663,.075],[-1.475,.065],[-.66,.043],[-.13,.042],[.14,.047],[.67,.062],[.805,.072]]);
function greenhouse(){
 part="Roof";
 let A=[-2.035,-2.007,-1.151,.068,.891,.93];
 for(let j=0;j<A.length-1;j++){
  let screen=j===1||j===3;let pt=(u,v,o=0)=>canopy(mix(A[j],A[j+1],u),v*2-1,o);
  if(!screen){
   skin(paint,44,48,pt,true,"Body");
   if(j===2)skin(liner,22,22,(u,v)=>pt(u,v,-.025));
  }else{
   skin(j===1?glass2:glass,40,44,pt,true,"Windscreen");
   for(let k of [0,1]){
    strip(trim,u=>pt(k,u,.0006),.004);
    let edge=(u,v)=>pt(mix(k,1-k,v*(k?.035:.043)),u,.0007);
    skin(jet,48,2,edge);
    skin(trim,36,2,(u,v)=>pt(u,mix(k,1-k,v*.019),.001));
   }
  }
 }
 for(let s of [-1,1]){
  strip(paint,u=>canopy(mix(-1.935,.865,u),s,-.004),.011,84);
  strip(rubber,u=>canopy(mix(-1.16,.055,u),s*.94,.001),.0068);
  let X=[-2.035,-1.663,.805,.93];
  for(let i=0;i<3;i++){
   let xx=u=>mix(X[i],X[i+1],u);
   for(let j=0;j<(i===1?3:1);j++){
    let pane=i===1&&j===1;
    let at=(u,v,o=0)=>{
     let x=xx(u),lo=wLow(x),hi=max(wHigh(x),lo+.001);
     let y=i!==1?mix(topEdge(x),archRoof(x),v):[mix(topEdge(x),lo,v),mix(lo,hi,v),mix(hi,archRoof(x),v)][j];
     return windowPt(x,y,s,o)
    };
    skin(pane?glass:paint,i===1?106:30,12,at,s<0,pane?"Sideglass":"Body");
    if(pane){
     for(let k of [0,1]){
      strip(trim,u=>at(u,k,.001),.01,90);
      strip(rubber,u=>at(k,u),.007,10);
      strip(jet,u=>at(u,k,.001),.005,84);
     }
    }else{
     skin(liner,32,3,(u,v)=>at(u,v,-.021));
     for(let k of [0,1])skin(trim,64,2,(u,v)=>at(u,k,-.022*v))
    }
   }
  }
  for(let [x,d,a] of [[-.22,.162,-.032],[-1.235,.057,.148],[.749,.13,-.117]]){
   let fn=(u,v,o=.006)=>{let X=x+v*a+d*(u-.5),h=mix(wLow(X),wHigh(X),v);return windowPt(X,h,s,o)};
   skin(jet,10,16,fn);skin(trim,10,8,(u,v)=>fn(u,v,-.03));
   for(let k of [0,1]){strip(rubber,u=>fn(k,u),.005);skin(trim,12,2,(u,v)=>fn(k,u,mix(-.03,.005,v)))}
   if(x===-.22)strip(gap,v=>fn(.46,v,.008),.003)
  }
  part="Doors";
  for(let coords of [
   [[.814,.935],[.852,.851],[.86,.619],[.845,.387],[.811,.235]],
   [[-.227,.982],[-.265,.886],[-.279,.648],[-.276,.426],[-.267,.236]],
   [[-1.244,1.032],[-1.326,.923],[-1.30,.805],[-1.257,.748],[-1.155,.668],[-1.058,.531],[-.953,.269],[-.931,.237]]
  ]){const crv=new T.CatmullRomCurve3(coords.map(([x,y])=>new T.Vector3(x,y,0)));
   strip(gap,u=>{let {x,y}=crv.getPoint(u);return side(x,y,s,.0009)},.0028,70)}
  strip(gap,u=>side(mix(-.93,.811,u),mix(.237,.235,u),s,.001),.0025);
  for(let x of [-1.053,-.054]){
   let y=belt(x)-.064,z=s*width(x,y);
   oval(smoke,[x,y,z],[.102,.041,.0036]);
   oval(trim,[x,y+.004,z+.003*s],[.074,.031,.004]);
   let fn=u=>[x+.12*(u-.5)*1.57,y+.004*sin(PI*u),z+s*(.005+.023*sin(PI*u)**.52)];
   strip(paint,fn,.0157,30,10);
   box(paint,[x-.078,y,z+.012*s],[.044,.033,.03],.01);
   box(paint,[x+.076,y,z+.012*s],[.04,.033,.03],.011);
   if(x>-.1&&s===-1)oval(steel,[x-.082,y,z+.028*s],[.008,.008,.002]);
  }
  part="Mirrors";
  let p=windowPt(.694,1.011,s);
  box(trim,[.702,.991,s*.859],[.108,.058,.162],.021,[.03,0,.08]);
  oval(trim,[.687,1.04,s*.975],[.089,.076,.119]);
  oval(paint,[.705,1.058,s*.978],[.087,.067,.12]);
  oval(jet,[.64,1.042,s*.981],[.038,.074,.119],[0,-.23*s,0]);
  oval(mirror,[.624,1.042,s*.981],[.032,.068,.111],[0,-.23*s,0]);
 }
 // Interior mirror, wiper arms, roof mast, and liftback rear wash/wipe.
 part="Wipers";
 line(trim,[[.24,1.361,0],[.18,1.311,0],[.126,1.302,0]],.013);
 box(trim,[.139,1.293,0],[.057,.083,.269],.023,[0,-.145,.055]);
 box(mirror,[.109,1.294,-.006],[.007,.068,.242],.003,[0,-.145,.055]);
 for(let j=0;j<2;j++){
  let arm=u=>canopy(.84-.045*sin(PI*u),mix(j?-.89:-.02,j?-.04:.829,u),.011);
  strip(trim,arm,.007,44);line(trim,[canopy(.899,j?-.72:.093,.009),arm(.27),arm(.54)],.008)
 }
 let arm=u=>canopy(-1.932+.021*sin(PI*u),mix(.204,.886,u),.013);
 strip(trim,arm,.009,42);line(trim,[canopy(-1.959,0,.01),canopy(-1.934,.051,.023),arm(.59)],.011);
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
  let sub=meshes.map(o=>{o.updateMatrix();let g=o.geometry;g.applyMatrix4(o.matrix);root.remove(o);return g.index?g.toNonIndexed():g});
  let g=mergeGeometries(sub);add(g,meshes[0].material,meshes[0].name);
 }
}
export function exterior(parent,details=true){
 root=new T.Group();root.name="Mondeo";parent.add(root);
 sheet();greenhouse();if(details)fascias();batch();
}

