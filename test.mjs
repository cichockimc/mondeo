import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
let dir=process.argv[2]||"shots";mkdirSync(dir,{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
const p=await b.newPage({viewport:{width:1440,height:880},hasTouch:true});let errors=[];
p.on("console",msg=>{if(msg.type()==='error')errors.push(msg.text());console.log(msg.text())});p.on("pageerror",err=>{console.log(err);errors.push(err.message)});
await p.goto(pathToFileURL(resolve('Mondeo-2008.html')).href);await p.waitForFunction(()=>!!window.mondeo,null,{timeout:15000});
let info=()=>p.evaluate(()=>window.mondeo.info());
async function shot(name,ui=false){
 await p.waitForFunction(()=>!window.mondeo.info().dirty,null,{timeout:9000});
 let stats=await info();assert(stats.triangles>100000);console.log(name,stats.triangles,stats.calls);
 if(ui)await p.screenshot({path:dir+'/'+name+'.jpg',quality:93});
 else {
  const style=await p.addStyleTag({content:'header,footer,aside{display:none!important}'});
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:95});await style.evaluate(s=>s.remove())
 }
}
await shot('studio',true);
async function select(i){await p.locator('nav button').nth(i).click();assert.equal((await info()).current,i)}
for(let i of [0,2,3,4,1,5,6,7]){
 await select(i);await shot(['front3q','side','rear3q','front','back','driver','radio','grid'][i])
}
await select(2);await p.click('#night');assert((await info()).night);await p.click('#lights');await p.click('[data-lamp=stop]');await p.click('[data-lamp=mgla]');await p.click('[data-lamp=cofania]');await p.click('#signals button:nth-child(2)');assert.equal((await info()).signal,2);await shot('menu',true);await p.click('#signals button:nth-child(2)');await p.click('#lights');await shot('nightback');
await select(0);await p.click('#lights');await p.click('[data-lamp=drogowe]');await p.click('[data-lamp=halogeny]');await p.click('#lights');await shot('nightfront');
await p.click('#scene');await p.click('#home');assert(!(await info()).signal);assert(!(await info()).night);
await p.mouse.move(450,410);await p.mouse.down();await p.mouse.move(740,380,{steps:4});await p.mouse.up();await p.mouse.wheel(0,-160);await shot('orbit');
await p.click('#restore');await p.click('#scene');await p.locator('#materials button').nth(1).click();await shot('clay');await p.locator('#materials button').nth(2).click();await shot('zebra');await p.click('#home');
for(let [width,height] of [[390,844],[360,640],[844,390],[320,568],[1280,800]]){
 await p.setViewportSize({width,height});await select(0);await shot('mobile'+width,true);
 assert(await p.evaluate(()=>Array.from(document.querySelectorAll('nav button,.tools>button')).every(b=>{let r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})));
 if(width===390){await select(7);await shot('mobilegrid',true);await select(5);await shot('mobileinside',true)}
}
await p.setViewportSize({width:390,height:844});await p.getByRole('button',{name:'Kratka'}).tap();
assert.equal((await info()).current,7);await p.getByRole('button',{name:'Przód ¾'}).tap();assert.equal((await info()).current,0);
await p.click('#scene');await p.click('#spin');assert((await info()).spin);
await p.touchscreen.tap(240,360);assert(!(await info()).spin);
await p.click('#scene');const [file]=await Promise.all([p.waitForEvent('download',{timeout:45000}),p.click('#save')]);
assert.equal(file.suggestedFilename(),'Mondeo-2008.glb');assert.equal(await file.failure(),null);
assert.deepEqual(errors,[]);console.log('OK');
}finally{await b.close()}


