import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {execFileSync as run} from 'node:child_process';
const json=f=>JSON.parse(read(f));
const jpg=f=>'data:image/jpeg;base64,'+read(f).toString('base64');
const asset=(f,clay=false)=>'data:image/jpeg;base64,'+run('convert',[f,'-background','#d5dadc','-flatten',...(clay?['-level','58%,100%,1.45']:[]),'-sampling-factor','4:4:4','-quality','93','jpg:-'],{maxBuffer:5000000}).toString('base64');
const stat=json('final/mesh-summary.json');
const dims=json('final/dimensions.json');
const numbers=x=>x.toLocaleString('pl-PL',{minimumFractionDigits:1,maximumFractionDigits:1});
const shots=['side','back','oblique'].map((key,j)=>{
 let e=['initial','final'].map(v=>json(v+'/'+key+'/errors.json'));
 let output={name:['Profil','Tył','Tył ¾'][j],key,label:['Profil · 768 × 576','Tył · 1200 × 962','Skos kontrolny · 768 × 576'][j],
   photo:jpg(key+'.jpg'),overlay:[],clay:[],before:numbers(e[0].iou*100),after:numbers(e[1].iou*100),p95:e.map(k=>numbers(k.max_directional_p95_px)),
   text:['Linia progów i oba zderzaki są bliższe obrysowi auta. Nadal widać odchyłkę przy wierzchołku dachu i dolnej krawędzi drzwi. Na fotografii nie widać anteny.','Największe różnice pozostały na zewnętrznych krawędziach słupków C i przy nadkolach. Przednie lusterka schowały się za obrysem nadwozia.','Tego zdjęcia nie używano do ustalania proporcji. Dalsza lampa i prawy narożnik zderzaka wychodzą poza kontur. Przyczyną może być zarówno kształt narożnika, jak i niepewna ogniskowa.'][j]};
 for(let v of ['initial','final']){
   output.overlay.push(asset(v+'/'+key+'/overlay.png'));output.clay.push(asset(v+'/'+key+'/contour.png'))
 }
 return output
});
const clay=['front3q','side','rear3q','front','rear','top'].map((k,j)=>({name:['Przód ¾','Profil','Tył ¾','Przód','Tył','Dach'][j],pics:['initial','final'].map(s=>asset(s+'/clay/'+k+'.png',true))}));
const detail=['front3q','rear3q','driver','grid','radio','nightback','nightfront'].map((k,j)=>({name:['Przód','Tył','Kierowca','Kratka','Konsola','Stop','Drogowe'][j],src:jpg('views/'+k+'.jpg')}));
const compare=`<div id="stage"><img id="base" alt="Wersja po korekcie"><img id="layer" alt="Wersja pierwotna"><div id="line"></div><span class="tag left">Pierwsza bryła</span><span class="tag right">Po korekcie</span><input type="range" min="0" max="100" value="50" aria-label="Porównaj wersje"></div>`;
const norfolk='https://www.norfolkcars.co.uk/vehicle-details/used-ford-mondeo-zetec-tdci-140-for-sale-in-norfolk-u235/';
const rear='https://motorgiga.com/ford/mondeo/fotos/fotos-ford-mondeo-dos-volumenes-2008/167913';
let page=`<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mondeo 2008 · Porównanie bryły</title>
<style>
:root{font-family:Inter,"Segoe UI",Arial,sans-serif;color:#202d34;background:#edf0f1}
*{box-sizing:border-box}body{margin:0}main{max-width:1030px;margin:auto;padding:44px 28px}header{display:flex;justify-content:space-between;align-items:end;flex-wrap:wrap;gap:14px}
h1,h2,p{margin:0}h1{font-size:clamp(30px,5.6vw,52px);letter-spacing:-.055em;font-weight:600;line-height:1.16}h2{margin:34px 0 12px;letter-spacing:-.03em}
p{font-size:15px;line-height:1.55;color:#485963;margin-top:10px;max-width:86ch}
a{color:#1b5665;text-underline-offset:3px}button,input{font:inherit;cursor:pointer}
button{border:1px solid #c3cdd0;background:#fff;color:#293943;border-radius:30px;font-size:14px;padding:10px 15px}
button.active{background:#25373f;border-color:#25373f;color:#fff}
.eyebrow{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.15em;margin-bottom:9px;color:#556b73}
nav,.row,#tabs,#angles,.toolbar{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.toolbar{justify-content:space-between;margin:20px 0 12px}
#stage{position:relative;border-radius:14px;overflow:hidden;background:#cdd6d8;isolation:isolate}
#stage img,#hero{width:100%;display:block}#layer,#line,#stage input,.tag{position:absolute;top:0;left:0}
#line{height:100%;width:2px;background:#fff;box-shadow:0 0 6px #0004}
#line:after{content:'↔';display:grid;place-items:center;position:absolute;left:1px;top:50%;transform:translate(-50%,-50%);width:40px;height:40px;font-size:22px;background:#fff;color:#25373f;box-shadow:0 3px 12px #0003;border-radius:50%}
#stage input{width:100%;height:100%;opacity:0;margin:0;cursor:ew-resize;touch-action:pan-y}
#stage:focus-within{outline:3px solid #49849d}.tag{font-size:12px;background:#12242fce;color:#fff;border-radius:50px;padding:7px 11px;top:14px;left:14px;pointer-events:none}.right{right:14px;left:auto}
#stats{font-size:18px;font-weight:600;letter-spacing:-.02em;margin-top:16px;font-variant-numeric:tabular-nums}
#note{margin-top:5px}.table{overflow-x:auto}table{width:100%;font-size:14px;border-collapse:collapse;font-variant-numeric:tabular-nums}
th,td{padding:12px 4px;text-align:right;border-bottom:1px solid #c7d1d5}th:first-child,td:first-child{text-align:left}
#hero{border-radius:14px;margin-top:12px}footer{margin-top:32px;padding-top:18px;border-top:1px solid #cad1d4}
footer p{font-size:13px}#angles{margin-top:17px}.small{font-size:13px}
@media(max-width:620px){main{padding:25px 14px}.tag{top:6px;left:6px;font-size:10px}.right{left:auto;right:6px}button{padding:8px 11px;font-size:13px}th,td{padding:9px 2px;font-size:12px}#stats{font-size:16px}p{font-size:14px}#line:after{width:30px;height:30px;font-size:17px}}
</style>
<main>
<header><div><div class="eyebrow">Ford Mondeo · BA7 · 2008</div><h1>Porównanie bryły</h1></div><nav id="tabs"></nav></header>
<p>Przesuń pionową linię, żeby porównać pierwszą bryłę z poprawionym modelem. Obie wersje oglądasz z tej samej kamery.</p>
<div class="toolbar"><div id="cuts" class="row"></div><div id="mode" class="row"></div></div>
${compare}
<div id="stats"></div><p id="note"></p><p id="source" class="small"></p>
<h2>Mondeo 2.0 TDCi Trend</h2>
<p>Pięciodrzwiowy liftback sprzed liftingu. Grafitowy lakier Sea Grey, kołpaki 16″, polskie tablice WE 487HK i stalowa kratka za tylną kanapą. Wnętrze ma układ 2+2, kierownicę po lewej i ręczną skrzynię sześciobiegową.</p>
<div id="angles"></div><img id="hero" alt="Render gotowego modelu">
<h2>Wymiary modelu</h2>
<div class="table"><table><thead><tr><th>Pomiar w mm</th><th>Założenie</th><th>Model</th><th>Różnica</th></tr></thead><tbody>
${dims.map(d=>'<tr><td>'+d.name+'</td><td>'+d.mm+'</td><td>'+numbers(d.measured_mm)+'</td><td>'+numbers(d.delta_mm)+'</td></tr>').join('')}
</tbody></table></div>
<p class="small">Długość dotyczy poszycia, bez ramki tablicy. Wysokość jest mierzona do dachu bez anteny. Dwa rozstawy kół są wartościami przyjętymi dla osadzenia obręczy w tym modelu. Precyzja pomiaru siatki nie określa dokładności rekonstrukcji.</p>
<h2>Jak sprawdzono kształt</h2>
<p>Kamery wyznaczono z punktów na zdjęciach. Obrysy odniesienia zaznaczono ręcznie z pominięciem cieni. IoU to pole wspólne dwóch sylwetek podzielone przez pole ich sumy. P95 to większy z dwóch 95. percentyli odległości między obrysami, mierzonych w pikselach. Zdjęcia mają różne rozdzielczości.</p>
<p>Wynik opisuje zewnętrzny kontur. Nie ocenia detali, wyposażenia ani wnętrza. Zdjęcia przedstawiają także inne wersje wyposażenia. Kratka i jej uchwyty są rekonstrukcją. Brakuje potwierdzenia, że dokładnie taki zestaw oferowano w Polsce w 2008 roku z homologacją N1.</p>
<p>Plik GLB ma ${stat.triangles.toLocaleString('pl-PL')} trójkątów. Kontrola wykryła ${stat.degenerate} trójkątów o zerowym polu, ${stat.nonmanifold_edges} krawędzi wspólnych dla ponad dwóch ścian i ${stat.inconsistent_winding} niespójnych kierunków krawędzi. Elementy nadwozia i wnętrza są oddzielnymi powierzchniami. To model do oglądania w 3D.</p>
<footer><div class="eyebrow">Materiały odniesienia</div>
<p><a href="${norfolk}">Norfolk Cars, profil i ujęcie pod kątem</a> · <a href="${rear}">MotorGiga, tył</a> · <a href="https://xr793.com/wp-content/uploads/2022/09/2008-Ford-Mondeo-UK.pdf#page=28">Ford Mondeo, katalog 2008</a> · <a href="https://travall.co.uk/products/ford-mondeo-dog-guard-2007-2010">Kształt przegrody do liftbacka</a> · <a href="https://github.com/cichockimc/car-model-toolkit">Narzędzia pomiarowe</a>.</p></footer>
</main>
<script>
const shots=${JSON.stringify(shots)},clay=${JSON.stringify(clay)},detail=${JSON.stringify(detail)};
let tab=0,angle=0,mode=0;
const $=id=>document.querySelector('#'+id);
function cut(){let v=$('stage').querySelector('input').value;$('line').style.left=v+'%';$('layer').style.clipPath='inset(0 '+(100-v)+'% 0 0)'}
function buttons(id,labels,active,fn){
 $(id).replaceChildren();labels.forEach((title,i)=>{let b=document.createElement('button');b.textContent=title;b.className=i===active?'active':'';b.setAttribute('aria-pressed',i===active);b.onclick=()=>fn(i);$(id).append(b)})
}
function draw(){
 buttons('tabs',['Zdjęcia','Surowa bryła'],tab,i=>{tab=i;angle=0;draw()});
 let list=tab?clay:shots;buttons('cuts',list.map(x=>x.name),angle,i=>{angle=i;draw()});
 buttons('mode',tab?[]:['Kontur','Nakładka'],mode,i=>{mode=i;draw()});
 let s=list[angle],imgs=tab?s.pics:mode?s.overlay:s.clay;
 $('base').src=imgs[1];$('layer').src=imgs[0];
 $('stats').textContent=tab?'Bez lakieru · '+s.name:'IoU '+s.before+'% → '+s.after+'%   ·   P95 '+s.p95[0]+' → '+s.p95[1]+' px';
 $('note').textContent=tab?'W pierwszej wersji nie było jeszcze lamp, kratek zderzaka ani wyposażenia kabiny. Przy porównaniu zwróć uwagę na szerokość lusterek, słupki C i dolne krawędzie zderzaków.':s.text;
 $('source').textContent=tab?'':s.label+' · '+(angle===1?'MotorGiga':'Norfolk Cars')+(mode?' · Model na zdjęciu z kryciem 46%.':' · Turkusowa linia pokazuje obrys modelu.');
 cut()
}
function render(i){buttons('angles',detail.map(x=>x.name),i,render);$('hero').src=detail[i].src;$('hero').alt=detail[i].name}
$('stage').querySelector('input').oninput=cut;draw();render(1)
</script></html>`;
write('../output/Mondeo-porownanie.html',page)
