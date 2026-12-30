import {join} from "node:path";
import {readFileSync,writeFileSync} from "node:fs";
const [out, mode]=process.argv.slice(2);
const read=file=>JSON.parse(readFileSync(join(out,file),"utf8"));
const mesh=read("mesh.json");
const names=new Set(mesh.primitives.map(p=>p.node));
const body="Body.*";
const roof=body;
const source="https://xr793.com/wp-content/uploads/2022/09/2008-Ford-Mondeo-UK.pdf#page=28";
const axleNote="Wartość przyjęta dla tego modelu, zależna od odsadzenia obręczy. Kontrola regresji.";
const rows=[];
const add=(name,axis,from,to,mm,tolerance_mm,ref=source)=>rows.push({name,axis,from,to,mm,tolerance_mm,source:ref});
if(mode==="spec"){
 if(![...names].some(n=>n.startsWith("Body"))) throw Error("Expected a triangle mesh named Body. Check mesh.json");
 add('Długość nadwozia','x','min:'+body,'max:'+body,4778,3);
 add('Szerokość bez lusterek','z','min:'+body,'max:'+body,1886,3);
 if([...names].some(n=>n.startsWith("Mirrors"))) add('Szerokość z lusterkami','z','min:Mirrors.*','max:Mirrors.*',2078,5);
 const patterns=[
   ["wheel-front-left-tyre","wheel-front-right-tyre","wheel-rear-left-tyre","wheel-rear-right-tyre"],
   ["Wheel.FL","Wheel.FR","Wheel.RL","Wheel.RR"],
   ["Wheel.Front.L","Wheel.Front.R","Wheel.Rear.L","Wheel.Rear.R"]
 ];
 const choice=patterns.find(set=>set.every(n=>names.has(n)));
 if(choice){
   const [fl,fr,rl,rr]=choice.map(n=>n.replaceAll(".","[.]"));
   add('Wysokość bez anteny','y','min:'+ [fl,fr,rl,rr].join('|'),'max:'+roof,1500,4);
   add('Rozstaw osi','x','center:'+fl+'|'+fr,'center:'+rl+'|'+rr,2850,2);
   add('Rozstaw przednich kół','z','center:'+fl,'center:'+fr,1588,2,axleNote);
   add('Rozstaw tylnych kół','z','center:'+rl,'center:'+rr,1604,2,axleNote);
 }else{
   console.warn("Tyre mesh names unavailable, only body envelope dimensions checked.");
 }
 writeFileSync(join(out,"spec.json"),JSON.stringify(rows,null,2)+"\n");
}else{
 const dim=read("dimensions.json");
 const issues=dim.filter(d=>!d.pass).length;
 console.log("Wymiary (mm), przekroczenia tolerancji: "+issues+"/"+dim.length);
 for(const d of dim) console.log(d.name+": "+d.measured_mm.toFixed(1)+" / "+d.mm+" (±"+d.tolerance_mm+")"+(d.pass?"":" !"));
 for (const [title,data] of [["Całość",mesh.primitives],["Poszycie",mesh.primitives.filter(x=>x.node.startsWith("Body"))]]){
   const sum=key=>data.reduce((v,p)=>v+p[key],0);
   console.log(title+": trójkąty "+sum('triangles')+", zdegenerowane "+sum('degenerate')+", krawędzie brzegowe "+sum('boundary_edges')+", niewłaściwe połączenia "+sum('nonmanifold_edges')+", niespójne krawędzie "+sum('inconsistent_winding'));
 }
 for(const [dir,label] of [['side','Profil'],['back','Tył'],['oblique','Skos']]){
   const s=read(dir+'/errors.json');
   console.log(label+": IoU "+(s.iou*100).toFixed(2)+"%, gorszy P95 "+s.max_directional_p95_px.toFixed(2)+" px, łączny RMS "+s.combined_px.rmse.toFixed(2)+" px");
 }
}
