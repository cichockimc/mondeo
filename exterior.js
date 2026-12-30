import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {plate,medallion} from './wheels.js';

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
 glass=mat("Szkło",0x243b44,.136,.4,{transparent:true,opacity:.37,depthWrite:false,side:T.DoubleSide}),
 glass2=glass.clone(),rubber=mat("Uszczelka",0x14171b,.46),
 mirror=mat("Lusterko",0xb9c8cf,.09,1);
glass2.name="Szkło tylne";glass2.opacity=.61;glass2.envMapIntensity=.24;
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
const topEdge=x=>interp(x,[[B,1.091],[-1.78,1.087],[-1.52,1.069],[-1,1.052],[-.2,1.004],[.93,.942],[1.54,.904],[F,.831]]);
const belt=x=>topEdge(x)-interp(x,[[B,.087],[-1.72,.104],[-.25,.093],[.86,.094],[1.45,.087],[F,.09]]);
const bot=x=>interp(x,[[B,.314],[-1.86,.269],[-1.42,.232],[-.97,.218],[.88,.216],[1.425,.224],[F,.224]]);
const swell=(x,y)=>Math.hypot(abs(x)-1.425,max(0,y-.316));
function width(x,y) {
 let h=topEdge(x),l=belt(x),q=(y-bot(x))/(l-bot(x)),d=swell(x,y);
 let mid=interp(x,[[B,.842],[-1.96,.851],[-1.84,.862],[-1.43,.897],[-1,.902],[-.35,.906],[.64,.91],[1.4,.906],[F,.864]]);
 let base=interp(q,[[0,-.062],[.04,-.036],[.09,-.024],[.208,-.028],[.226,-.031],[.26,-.024],[.44,-.011],[.8,.002],[.97,.001],[1,0]]);
 if(y>l)base=interp((y-l)/(h-l),[[0,0],[.09,-.011],[.33,-.025],[.7,-.043],[1,-.071]]);
 // The rear corner narrows at the valance, without a second flare below the lamp.
 if(x<-1.79){
  const roll=interp(y,[[.26,-.077],[.325,-.048],[.406,-.028],[.443,-.02],[.54,-.009],[.72,.002],[.86,.001],[1,0]]);
  base=mix(base,roll,clamp((-1.79-x)/.22)*clamp((1.012-y)/.075))
 }
 let w=mix(mid+base,.94-.035*clamp((.463-y)/.243),interp(d,[[.346,1],[.37,.989],[.45,.34],[.491,.055],[.514,0],[1,0]])*clamp((x-B)/.21)*clamp((F-x)/.21));
 return min(.940,w);
}
function side(x,y,s,off=0){return [x,y,(width(x,y)+off)*s]}
function archY(x){
 let d=abs(abs(x)-1.425);return d>=.358?bot(x):.315+sqrt(max(0,.358**2-d*d));
}
function capHeight(f,z){
 return f?interp(abs(z),[[0,.735],[.3,.731],[.48,.745],[.566,.801],[.72,.831],[.815,.832],[.93,.83]]):interp(abs(z),[[0,1.11],[.58,1.105],[.83,1.091]]);
}
function endX(f,y){
 return f?interp(y,[[.14,2.222],[.2,2.272],[.255,2.299],[.45,2.345],[.493,2.35],[.57,2.34],[.69,2.307],[.81,2.22],[.88,2.16]]):
 interp(y,[[.16,-2.239],[.23,-2.283],[.275,-2.349],[.324,-2.38],[.411,-2.411],[.438,-2.414],
 [.45,-2.42],[.522,-2.428],[.602,-2.421],[.635,-2.412],[.648,-2.395],[.653,-2.382],[.675,-2.375],[.841,-2.36],[.866,-2.388],[.921,-2.381],[.96,-2.365],[1.044,-2.34],[1.11,-2.365]]);
}
function cap(f,z,y,off=0){
 let x=f?F:B, w=width(x,y),t=clamp(abs(z)/w);
 let k=f?sqrt(max(0,1-pow(t,3.45))):sqrt(max(0,1-pow(t,5.1)));
 const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
 // Rounded trapezoid with straight returns at the sides of the plate recess.
 const edge=.37-.42*(.866-y)-abs(z),low=y-.69;
 const corner=(edge+low-Math.hypot(edge-low,.015))*.5;
 let recess=f?0:.058*ease(corner/.041)*ease((.873-y)/.022);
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
  strip(trim,u=>side(mix(-1.048,1.048,u),mix(.217,.216,u),s),.0025);
 }
 for(let f of [false,true]){
  let x=f?F:B;
  skin(paint,f?128:244,f?90:154,(u,v)=>{
   let t=sin((u-.5)*PI),yt=capHeight(f,t*width(x,topEdge(x)));
   let y=mix(bot(x)+(f?-.037:-.051)*(1-t*t),mix(yt,topEdge(x),pow(t,24)),v);
   return cap(f,t*width(x,y),y);
  },!f,f?"Body":"Body.Rear")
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
  skin(paint,96,48,surface,f,f?"Body":"Body.Rear");
  if(f)for(let s of [-1,1])strip(gap,u=>surface(.5+s*(.458-.065*u),u),.00295,60);
 }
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
 let c=interp(x,[[-2.035,.017],[-1.33,.063],[-.55,.054],[.05,.071],[.73,.046],[.93,.019]]);
 return [x+dx*r,y+c*(1-t*t*.82-.18*t**8)+o,t*w]
}
function windowPt(x,h,s,o=0){
 let a=topEdge(x),b=archRoof(x),u=clamp((h-a)/(b-a||.001)),w=mix(width(x,a),rail(x),u)+.012*sin(u*PI);
 return [x,h,s*(w+o)]
}
const wLow=x=>topEdge(x)+interp(x,[[-1.56,.081],[-1.46,.04],[-1.27,.015],[-1.07,.011],[-.23,.011],[.68,.01],[.805,.009]]);
const wHigh=x=>archRoof(x)-interp(x,[[-1.56,.072],[-1.475,.065],[-.66,.043],[-.13,.042],[.14,.047],[.67,.062],[.805,.072]]);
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
    skin(pane?glass:paint,i===1?106:30,12,at,s<0,pane?"Sideglass":"Body");
    if(pane){
     for(let k of [0,1]){
      strip(trim,u=>at(u,k,.001),.01,90);
      strip(rubber,u=>at(k,u),.007,10);
      strip(jet,u=>at(u,k,.001),.005,84);
     }
    }else{
     skin(liner,32,3,(u,v)=>at(u,v,-.021));
     for(let k of [0,1])skin(trim,64,2,(u,v)=>at(u,k,-.022*v),!k)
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
   [[.814,.954],[.852,.851],[.86,.619],[.845,.387],[.811,.254]],
   [[-.227,1.007],[-.265,.886],[-.279,.648],[-.276,.426],[-.267,.254]],
   [[-1.244,1.065],[-1.326,.923],[-1.30,.805],[-1.257,.748],[-1.155,.668],[-1.058,.531],[-.953,.269],[-.931,.254]]
  ]){const crv=new T.CatmullRomCurve3(coords.map(([x,y])=>new T.Vector3(x,y,0)));
   strip(gap,u=>{let {x,y}=crv.getPoint(u);return side(x,y,s,.0009)},.0028,70)}
  strip(gap,u=>side(mix(-.93,.811,u),mix(.254,.254,u),s,.001),.0025);
  for(let x of [-1.053,-.054]){
   let y=belt(x)-.059,z=s*width(x,y);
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
  oval(trim,[.687,1.04,s*.934],[.086,.067,.105]);
  oval(paint,[.705,1.058,s*.935],[.085,.058,.104]);
  oval(jet,[.64,1.042,s*.938],[.034,.066,.102],[0,-.23*s,0]);
  oval(mirror,[.624,1.042,s*.938],[.03,.058,.096],[0,-.23*s,0]);
 }
 // Interior mirror, wiper arms, roof mast, and liftback rear wash/wipe.
 part="Wipers";
 line(trim,[[.24,1.361,0],[.18,1.311,0],[.126,1.302,0]],.013);
 box(trim,[.139,1.293,0],[.057,.083,.269],.023,[0,-.145,.055]);
 box(mirror,[.109,1.294,-.006],[.007,.068,.242],.003,[0,-.145,.055]);
 for(let j=0;j<2;j++){
  part="WiperFront"+j;
  let arm=u=>canopy(.848-.01*sin(PI*u),mix(j?.22:-.606,j?.79:.165,u),.009);
  strip(trim,arm,.007,44);line(trim,[canopy(.899,j?.03:-.745,.009),arm(.26),arm(.5)],.008)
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
function grilles(){
 part="Grille";
 for(let upper of [true,false]){
  let map=(u,v,o=.007)=>{
   let y=(upper?(.531+.171*v):(.206+.249*v))+.009*(2*u-1)**2;
   let w=upper?.37+.091*v-.035*max(0,1-v*5)**2:.588-.089*v-.034*v**7;
   return cap(true,w*(2*u-1),y,o)
  };
  skin(gap,58,18,map);frame(map,trim,.01);
  let n=upper?18:17;
  for(let i=1;i<n;i++)strip(trim,v=>map(i/n,v,.012),.004,12);
  for(let i=1;i<(upper?6:5);i++){
   let v=i/(upper?6:5);
   strip(trim,u=>map(u,v,.013),.0062,34);
   strip(smoke,u=>map(u,v+.011,.016),.0021,34)
  }
  if(upper){
   frame((u,v)=>map(u,v,.016),chrome,.006);
   skin(chrome,60,5,(u,v)=>cap(true,(u-.5)*(.951+.02*v),.704+.028*v+.008*(2*u-1)**2,.018+.005*sin(PI*v)));
   strip(trim,u=>cap(true,mix(-.475,.475,u),.733+.008*(2*u-1)**2,.015),.0028)
  }else{
   let p=(u,v)=>cap(true,mix(-.511,.511,u),.367+.089*v,.018);
   skin(trim,45,4,p);
   strip(trim,u=>cap(true,mix(-.611,.611,u),.18+.023*(2*u-1)**2,.007),.011,60);
  }
 }
 badge(true,.621,.102);
 const tab=plate();tab.position.set(2.362,.383,0);root.add(tab);
 box(trim,[2.34,.383,0],[.042,.127,.533],.009);
 strip(gap,u=>cap(true,mix(-.514,.514,u),.705+.008*(2*u-1)**2,.002),.003,54)
}
function headlamp(s) {
 part="Headlamp";
 let amber=signal[s>0?1:0];
 function L(u,v,o=.007){
  let t=1-(1-u)**1.77;
  let low=.572+.086*t+.018*t*t;
  let high=interp(u,[[0,.587],[.155,.735],[.35,.788],[.56,.802],[.88,.809],[1,.803]]);
  let y=mix(low,high,v),k=.552+.433*t+.014*v;
  let a=cap(true,s*k*width(F,y),y,o);
  return a
 }
 skin(chrome,68,16,L);frame(L,gap,.0065);frame((u,v)=>L(u,v,.016),steel,.0026);
 for(let i=1;i<5;i++)strip(rib,u=>L(.025+u*.86,i*.028,.017),.0012,48);
 strip(smoke,u=>L(.075+.85*u,.175,.018),.0024,48);
 for(let [x,y,rx,ry,m] of [[.222,.505,.103,.347,high],[.487,.529,.138,.404,low]]){
  let p=(u,v,o=.023,a=1)=>L(x+a*rx*v*cos(u*PI*2),y+a*ry*v*(sin(u*PI*2)-.22*cos(u*PI*2)),o);
  skin(smoke,44,4,(u,v)=>p(u,.001+.999*v,.020,1.078));
  skin(m,48,8,(u,v)=>p(u,.001+.999*v,.021+.005*v*v));
  for(let [a,r,m] of [[1,.0045,chrome],[.9,.0017,rib],[.39,.003,steel]])strip(m,u=>p(u,1,.027,a),r,48);
  for(let j=0;j<20;j++)strip(chrome,v=>p(j/20,.46+.4*v,.026),.00095,6,4);
  skin(chrome,28,6,(u,v)=>p(u,.001+v*.302,.029+.006*(1-v)));
  strip(m,u=>p(u,1,.033,.263),.003,32)
 }
 skin(pos,12,3,(u,v)=>L(.12+u*.118,.136+v*.074,.027));
 skin(rib,26,6,(u,v)=>L(.68+u*.296,.18+v*.671,.021));
 skin(amber,30,6,(u,v)=>L(.708+u*.273,.421+.22*v+.115*u,.025));
 for(let i=0;i<21;i++)strip(chrome,v=>L(.691+i*.014,.229+v*.622,.026),.0013,6);
 strip(steel,v=>L(.676-.049*(v-.5),v,.024),.004,16);
 skin(lens,54,10,(u,v)=>L(u,v,.029+.012*sin(PI*v)));
 strip(gap,u=>L(u,1,.014),.004,60);
 let fogpanel=(u,v,o=.01)=>{
  let y=.283+.024*u+.072*v+.043*u*v;
  return cap(true,s*(.762+.21*u-.044*v*(1-u))*width(F,y),y,o)
 };
 skin(steel,40,7,fogpanel);frame(fogpanel,trim,.007);
 skin(fog,36,7,(u,v)=>fogpanel(.061+u*.864,.111+.78*v,.014));
 for(let i=0;i<5;i++)strip(chrome,u=>fogpanel(.047+.906*u,.153+i*.149,.018),.0014,32);
 skin(lens,28,7,(u,v)=>fogpanel(u,v,.022));
 let arc=(u,v)=>side(.928+.212*u,belt(.928+.212*u)+(.017*v-.017)*(.1+.9*sin(u*PI)**.4),s,.006);
 skin(chrome,25,4,(u,v)=>arc(u,v*2));frame((u,v)=>arc(u,v*2),smoke,.002);
 skin(amber,20,3,(u,v)=>arc(.05+.598*u,.37+v*1.28));
 let lower=L(1,0,.009);
 strip(gap,u=>side(mix(1.736,F,u),mix(.539,.635,u),s,.001),.0025);
 line(gap,[side(F,.635,s,.001),cap(true,s*width(F,.656)*.994,.656,.001),lower],.0025,15);
}

// Coordinates shared by the reflector stack, the lens and the quarter-panel seam.
// A single curved wrap avoids a rectangular patch where the lens turns onto the side.
function tail(s) {
 part="RearLamps";
 const top=u=>interp(u,[[0,.876],[.043,.94],[.225,1.014],[.397,1.041],[.52,1.027],[.785,.972],[.941,.941],[1,.92]]);
 const lamp=(u,v,o=.009)=>{
  const y=mix(.859+.009*u,top(u),v);
  const w=width(B,y),z=mix(.361+.023*v,w,1-(1-u)**2);
  const p=cap(false,s*z,y,o);
  p[0]+=.022*u**5*(1-(2*v-1)**4*.36);
  return p
 };
 skin(red,76,22,lamp);frame(lamp,gap,.0028);
 const bandTop=u=>Math.min(.921,top(u)-.003);
 const band=(u,v,o=.014)=>lamp(u,(.004+v*(bandTop(u)-.863-.009*u))/(top(u)-.859-.009*u),o);
 skin(tails,72,7,band);
 skin(stop,38,6,(u,v)=>band(.392+u*.548,.075+v*.84,.016));

 if(s<0)skin(fogRear,30,5,(u,v)=>band(.056+.251*u,.12+.75*v,.016));
 for(let i=1;i<=3;i++)strip(red,u=>band(.014+.957*u,i*.244,.016),.00115,52);
 // E86005: indicator above stop/tail. Keep the split clear of both moving edges.
 const bright=(u,v,o=.015)=>{
  const k=.081+u*.779,lo=.927+.0015*Math.cos(u*PI);
  const hi=Math.max(lo+.001,top(k)-.025-.017*(2*u-1)**6);
  return lamp(k,(mix(lo,hi,v)-.859-.009*k)/(top(k)-.859-.009*k),o)
 };
 skin(steel,72,14,bright);
 const dir=light(s>0?"tylP":"tylL",0xa6a9ac,0xff5100,.22,.48);
 skin(dir,45,12,(u,v)=>bright(.386+.583*u,.036+v*.928,.017));
 if(s>0)skin(rev,26,9,(u,v)=>bright(.05+.235*u,.05+.9*v,.017));
 // Prismatic facets under the clear lens.
 const prism=mat("Pryzmat klosza",0xb5bdc3,.29,.57,{vertexColors:true});
 const facet=skin(prism,66,19,(u,v)=>bright(u,v,.0171+.001*((Math.round(u*66)+Math.round(v*19))%2)));
 const colors=[];
 for(let j=0;j<=19;j++)for(let i=0;i<=66;i++){
  const intensity=.17+.81*((i+j)%2);
  colors.push(intensity,intensity,intensity)
 }
 facet.geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
 // Transmit the flashing / reversing bulb through the clear prismatic cover.
 prism.transparent=true;prism.opacity=.55;prism.depthWrite=false;
 frame(bright,rib,.00115);
 skin(lens,72,16,(u,v)=>lamp(u,v,.019+.003*sin(PI*v)));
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
 const ref=(u,v,o=.005)=>cap(false,s*(.57+.153*u+.009*(1-v)*(2*u-1)),.458-.031*v+.004*(2*u-1)**6*v,o);
 skin(reflect,32,5,ref);frame(ref,trim,.0026);
 for(let i=1;i<4;i++)strip(red,u=>ref(u,i/4,.007),.0012,25)
}
function inscription(str,z,y,w) {
 const cv=document.createElement('canvas');cv.width=512;cv.height=96;
 let c=cv.getContext('2d');c.textAlign='center';c.textBaseline='middle';
 c.font='bold 78px Arial';c.letterSpacing='11px';c.lineWidth=7;c.strokeStyle='#272c31';c.strokeText(str,256,50,497);
 let grad=c.createLinearGradient(0,11,0,84);
 ['#fff','#aeb3ba','#fefefe','#515354','#fff'].forEach((q,i)=>grad.addColorStop(i*.25,q));
 c.fillStyle=grad;c.fillText(str,256,47,497);
 let map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=6;
 let material=mat(str,0xffffff,.25,.19,{map,alphaTest:.42});
 skin(material,24,2,(u,v)=>cap(false,z+(u-.5)*w,y+.03*(v-.5),.006))
}
function hatch(){
 part="Tailgate";
 strip(gap,u=>cap(false,mix(-.458,.458,u),.653,.003),.0035);
 strip(smoke,u=>cap(false,mix(-.431,.431,u),.96,.001),.0016);
 strip(trim,u=>cap(false,mix(-.351,.351,u),.859,.007),.0054);
 let tab=plate();tab.rotation.y=PI;tab.position.set(-2.333,.788,0);tab.userData.onLid=true;root.add(tab);
 inscription('MONDEO',-.454,.826,.202);inscription('2.0 TDCi',.456,.826,.136);
 badge(false,.912,.075);
 let light=(u,v,o=.01)=>cap(false,(u-.5)*(.297+.083*v),1.043+.035*v,o);
 skin(red,42,6,light);frame(light,gap,.0027);
 // Five W5W bulbs behind the red lens, attached to the hatch.
 for(let j=-2;j<=2;j++){
  const pos=cap(false,.058*j,1.061,.011);
  oval(third,pos,[.004,.0125,.024]);
 }
 skin(lens,44,8,(u,v)=>light(u,v,.016));
 part="Valance";
 let valance=(u,v,o=.009)=>cap(false,(.70-.038*v**4)*(2*u-1),.276+.072*v-.011*v*(2*u-1)**6,o);
 skin(trim,72,8,valance);strip(gap,u=>valance(u,1),.0036,52);
 for(let i=0;i<4;i++){
  let z=(i-1.5)*.239;
  let opening=(u,v)=>cap(false,z+(u-.5)*.186,.317+(.013*(2*v-1))*min(1,.31+sin(u*PI)*2.8),.014);
  skin(gap,20,4,opening);frame(opening,jet,.0019);
 }
 strip(smoke,u=>cap(false,mix(-.78,.78,u),.458,.002),.00125,90);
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
 part="Tailgate";
 skin(glass2,44,46,screen,true,"Tailgate.Glass");
 for(let k of [0,1]){
  let s=k*2-1;
  skin(paint,52,8,(u,v)=>canopy(rearStation(u),s*mix(screenLimit(u),1,v)),!k,"Body");
  skin(jet,44,4,(u,v)=>screen(u,mix(k,1-k,v*.032),.0009));
  strip(trim,u=>screen(u,k,.001),.0038,54);
  skin(jet,44,3,(u,v)=>screen(mix(k,1-k,v*(k?.07:.09)),u,.0007));
  strip(gap,u=>screen(k,u,.002),.0039,46);
 }
 // Painted return at the base of the window.
 skin(paint,46,3,(u,v)=>screen(v*.036,u,.002),false,"Body.Tailgate");
 strip(trim,u=>screen(.036,u,.0032),.0031,46);
 for(let k of [0,1])strip(trim,u=>screen(u,k,-.006),.008,54);
 // Printed heating wires follow the curved glass.
 const heat=mat("Ścieżki ogrzewania",0x683f2d,.6,.24);
 for(let i=0;i<10;i++)strip(heat,u=>screen(.11+.09*i,.019+.962*u,.0004),.00055,32,4);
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
 const matting=mat("Wykładzina",0x292b2d,.94,0);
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
 // Molded inner tailgate trim, the recessed pull and the catch.
 skin(shell,38,27,(u,v)=>{
  let p=join(backEdge(-1,v),backEdge(1,v),u);
  p[0]+=.012*sin(u*PI)*sin(v*PI);
  return p
 });
 skin(paint,46,6,(u,v)=>join(threshold(u),join(backEdge(-1,0),backEdge(1,0),u),v));
 skin(shell,52,9,(u,v)=>join(join(backEdge(-1,1),backEdge(1,1),u),
   canopy(-2.035,(2*u-1)*screenLimit(0),-.037),v));
 skin(paint,52,3,(u,v)=>canopy(-2.035,(2*u-1)*screenLimit(0),-.037*v));
 strip(trim,u=>canopy(-2.035,(2*u-1)*screenLimit(0),-.034),.009,52);
 box(trim,[-2.28,.671,0],[.078,.046,.128],.013);
 box(gap,[-2.291,.643,0],[.036,.016,.052],.003);
 box(steel,[-2.287,.641,0],[.012,.016,.016],.004);
 box(gap,[-2.204,.764,-.23],[.045,.066,.195],.02);
 box(shell,[-2.178,.783,-.23],[.016,.027,.192],.01);
 box(trim,[-2.185,.879,.289],[.035,.142,.182],.018);
 box(shell,[-2.161,.885,.289],[.015,.129,.167],.012);
 for(let s of [-1,1]){
  skin(paint,44,8,(u,v)=>join(rearLip(s,u),backEdge(s,u),v));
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
  let surround=t=>{
   let p=rearLip(s,t);return [-2.258+.122*t,mix(.692,1.036,t),p[2]-.043*s]
  };
  skin(paint,52,10,(u,v)=>join(rearLip(s,u),surround(u),v));
  strip(rubber,surround,.011,56,8);
  skin(trim,44,8,(u,v)=>{
   let p=surround(u);
   return join(p,[-2.048,p[1]-.017,p[2]+s*.035],v)
  });
  skin(paint,24,6,(u,v)=>join(deck(s,u),join(surround(1),inner(0),u),v));
  strip(rubber,u=>join(surround(1),inner(0),u),.011,26,8);
  box(shell,[-2.156,.832,.628*s],[.148,.339,.149],.03);
  box(trim,[-2.054,.859,.615*s],[.137,.259,.107],.024);
  box(shell,[-1.716,.782,.61*s],[.52,.206,.127],.028);
  line(trim,[[-1.897,1.078,.57*s],[-1.894,1.085,.604*s],[-1.884,1.104,.651*s]],.013,12);
  oval(chrome,[-1.899,1.079,.57*s],[.016,.016,.016]);
  box(trim,[-1.147,1.378,.444*s],[.081,.036,.059],.009);
  for(let x of [-1.545,-2.062]){
   box(gap,[x,.684,.496*s],[.078,.013,.07],.005);
   line(steel,[[x-.018,.69,.508*s],[x-.018,.698,.482*s],[x+.018,.698,.482*s],[x+.018,.69,.508*s]],.0036,13)
  }
  box(gap,[-1.892,.87,.565*s],[.115,.055,.04],.011);
  box(mat("Lampka",0xe6d6af,.5,0,{emissive:0xf3c880,emissiveIntensity:.5}),[-1.893,.869,.544*s],[.09,.035,.006],.0026)
 }
 let thresholdInner=u=>[-2.258,.692,mix(-.413,.413,u)];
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
 box(matting,[-1.808,.671,0],[.743,.02,1.115],.009);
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
