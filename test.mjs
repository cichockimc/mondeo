// npm test -- [output-dir] [--quick] [--desktop|--mobile]
// Set LIVE_URL to test a deployment. The same UI assertions run on the local build.
import { chromium } from 'playwright';
import { frostIndicator } from './interior.js';
import assert from 'node:assert/strict';
import { mkdir, open } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const dir = resolve(args.find(s => !s.startsWith('-')) || 'shots');
const quick = args.includes('--quick');
const base = new URL(process.env.LIVE_URL || pathToFileURL(resolve('Mondeo-2008.html')));
const url = new URL(base);
url.searchParams.set('debug', '1');
url.searchParams.set('lang', 'pl');
url.searchParams.set('view', 'front3q');
const views = ['front3q','front','side','rear3q','rear','top','detail','driver','passenger','cockpit','grid','boot','gauges'];
const cabin = new Set(['driver','passenger','cockpit','grid','gauges']);
assert.deepEqual([-2,0,3,4,5].map(frostIndicator),['red','amber','amber','amber','']);
await mkdir(dir, {recursive:true});

async function check(browser, touch) {
  const prefix = touch ? 'mobile-' : '';
  const viewport = touch ? {width:390, height:844} : {width:1360, height:840};
  const page = await browser.newPage({
    viewport, isMobile:touch, hasTouch:touch, deviceScaleFactor:1,
    locale:'pl-PL', acceptDownloads:true
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message.slice(0,300)));
  page.on('console', m => { if (m.type()==='error') errors.push(m.text().slice(0,300)); });
  page.on('response', r => { if (r.status()>=400) errors.push(r.status()+' '+r.url().slice(0,180)); });
  page.setDefaultTimeout(60000);
  // Capture just what the page writes. Never read or modify the system clipboard.
  await page.addInitScript(() => {
    // Read the text actually painted onto both textures, including
    // weather changes when the hour and minute stay the same.
    window.instrumentText={};
    const fillText=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(value,x,y,...rest){
      if(x===751&&y===246)window.instrumentText.cluster=value;
      if(x===565&&y===206)window.instrumentText.radio=value;
      if(x===648&&y===246)window.instrumentText.temp=value;
      return fillText.call(this,value,x,y,...rest);
    };
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
      async writeText(text){window.copiedScene=text;}
    }});
  });
  const info = () => page.evaluate(() => window.mondeo.info);
  const press = async selector => {
    const btn=page.locator(selector);
    if (touch) await btn.tap(); else await btn.click();
  };
  const waitDraw = wall => page.waitForFunction(old => window.mondeo.info.wall>old,wall);
  async function ready(target) {
    const res = await page.goto(target.href,{waitUntil:'domcontentloaded'});
    if (res) assert.ok(res.ok(),res.status()+' '+target);
    await page.waitForFunction(()=>window.mondeo?.info.wall>0||document.body.dataset.state==='error');
    assert.equal(await page.getAttribute('body','data-state'),'ready',errors.join('\n'));
    assert.equal((await page.textContent('#err')).trim(),'');
    assert.deepEqual(errors,[]);
  }
  async function shot(name) {
    await page.screenshot({path:join(dir,prefix+name+'.jpg'),quality:92,timeout:90000});
    const s=await info();
    console.log(prefix+name,'view='+s.mode,'draws='+s.wall);
  }
  async function select(name) {
    const wall=(await info()).wall;
    await press('nav [data-key="'+name+'"]');
    await waitDraw(wall);
    const s=await info();
    assert.equal(s.mode,name);
    assert.equal(s.inside,cabin.has(name),name+' camera');
    assert.ok(s.position.every(Number.isFinite));
  }
  async function choose(key,value='toggle') {
    const selector='[data-setting="'+key+'"][data-value="'+value+'"]';
    await press(selector);
    if (value!=='toggle') assert.equal(await page.getAttribute(selector,'aria-pressed'),'true',key+'='+value);
  }
  async function layout() {
    const invalid = await page.evaluate(() => {
      const problems=[];
      if(document.body.scrollWidth>innerWidth+1 || document.body.scrollHeight>innerHeight+1) problems.push('overflow');
      for(const b of document.querySelectorAll('nav button,#tools button,#language,#gallery')){
        const r=b.getBoundingClientRect();
        if(r.width && r.height && getComputedStyle(b).visibility!=='hidden' &&
           (r.left<-.5 || r.top<-.5 || r.right>innerWidth+.5 || r.bottom>innerHeight+.5))
          problems.push(b.id||b.dataset.key);
      }
      return problems;
    });
    assert.deepEqual(invalid,[],JSON.stringify(page.viewportSize())+' layout '+invalid.join(', '));
  }
  async function orbitChecks() {
    // Exercise all controls in a single task, without waiting for a full
    // turn of the animation or rendering dozens of intermediate frames.
    const result=await page.evaluate(()=>{
      const {camera,controls,car,select,options}=window.mondeo;
      const click=id=>document.getElementById(id).click();
      const key=(key,target=document.body)=>target.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
      const turn=n=>{for(let i=0;i<n;i++)key('ArrowRight');};
      const closeUp=()=>{for(let i=0;i<18;i++)click('plus');};
      function limits() {
        camera.updateMatrixWorld(true);
        const point=camera.position.clone();
        let width=0,nearest=Infinity;
        car.traverseVisible(o=>{
          if(!o.isMesh||!/^Body/.test(o.name))return;
          const positions=o.geometry.attributes.position;
          for(let i=0;i<positions.count;i+=4){
            point.fromBufferAttribute(positions,i).applyMatrix4(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
            nearest=Math.min(nearest,-point.z);
            width=Math.max(width,Math.abs(point.applyMatrix4(camera.projectionMatrix).x));
          }
        });
        return {width,nearest};
      }
      select('front');turn(13);
      const {width}=limits(),side=controls.getDistance(),angle=controls.getAzimuthalAngle();
      window.dispatchEvent(new Event('resize'));
      const drift=Math.abs(controls.getAzimuthalAngle()-angle);
      select('front');click('plus');turn(13);
      const zoom=controls.getDistance()/side;
      select('rear');closeUp();turn(2);
      const clearance=limits().nearest-camera.near;
      select('boot');closeUp();turn(30);
      const bootX=camera.position.x;
      click('home');click('world');
      const field=document.getElementById('materials');
      field.focus();key('f',field);
      const fog=options.fog;
      click('close');click('home');
      return {width,drift,zoom,clearance,bootX,fog};
    });
    assert.ok(result.width>0 && result.width<1,'Side lost after orbit '+JSON.stringify(result));
    assert.ok(result.drift<1e-6,'Resize lost the keyboard orbit');
    assert.ok(Math.abs(result.zoom-.83)<.001,'Orbit lost manual zoom');
    assert.ok(result.clearance>0,'Near plane intersects rear body');
    assert.ok(result.bootX< -2.5,'Boot camera passed through the side glass');
    assert.equal(result.fog,false,'Form keystroke toggled the fog lamps');
  }
  async function drag() {
    const before=(await info()).position;
    if (touch) {
      const cdp=await page.context().newCDPSession(page);
      for(const [type,x] of [['touchStart',100],['touchMove',164],['touchMove',212],['touchEnd',0]])
        await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:335}]:[]});
      await cdp.detach();
    } else {
      await page.mouse.move(460,420);await page.mouse.down();
      await page.mouse.move(545,455);await page.mouse.up();
    }
    await page.waitForFunction(p=>window.mondeo.info.position.some((x,i)=>Math.abs(x-p[i])>.001),before);
  }
  async function boot() {
    await select('boot');
    await page.waitForFunction(()=>window.mondeo.info.hatch>.99);
    const wasLoaded=(await info()).cargo;
    await press('#cargo');
    assert.equal((await info()).cargo,!wasLoaded);
    if(wasLoaded) await press('#cargo');
    await shot('boot');
    await select('rear3q');
    assert.ok((await info()).hatch>.99,'Changing the camera must not close the hatch');
    await press('#hatch');
    await page.waitForFunction(()=>window.mondeo.info.hatch<.01);
    await press('#home');
  }
  // The painted controls and the framing must survive a view switch on
  // both phone and desktop. Test them in one browser turn, before a new draw.
  async function instruments() {
    const result=await page.evaluate(()=>{
      const {car,camera,select,settings}=window.mondeo;
      const dial=car.getObjectByName('Interior diesel cluster');
      const gear=car.getObjectByName('Interior six-speed pattern');
      const ctx=dial.material.map.image.getContext('2d');
      const ink=(x,y)=>{
        const [r,g]=ctx.getImageData(x,y,1,1).data;
        return g>200?'green':r>200?g>120?'amber':'red':'off';
      };
      const states=[];
      settings.set('beam','auto');
      for(const [weather,fog] of [['fog','front'],['snow','both'],['rain','off'],['clear','off']]){
        settings.set('weather',weather);settings.set('fog',fog);
        states.push([ink(427,265),ink(336,242),ink(302,406),ink(373,406)]);
      }
      settings.reset();
      const bottom=Math.min(document.querySelector('nav').getBoundingClientRect().top,
        innerWidth<=760&&innerWidth<=innerHeight?document.querySelector('#tools').getBoundingClientRect().top:innerHeight);
      const bounds=(key,mesh)=>{
        select(key);camera.updateMatrixWorld(true);
        const p=mesh.geometry.attributes.position,pt=camera.position.clone(),xs=[],ys=[];
        for(let i=0;i<p.count;i++){
          pt.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld).project(camera);
          xs.push((1+pt.x)*innerWidth/2);ys.push((1-pt.y)*innerHeight/2);
        }
        return {left:Math.min(...xs),right:Math.max(...xs),bottom:Math.max(...ys)};
      };
      const driver=bounds('driver',gear),passenger=bounds('passenger',gear);
      const gauges=bounds('gauges',dial);
      const trim=car.getObjectByName('Interior quarter window trim');
      return {states,driver,passenger,gauges,bottom,width:innerWidth,trim:!!trim};
    });
    assert.deepEqual(result.states,[['amber','green','green','off'],['red','green','green','amber'],
      ['off','green','off','off'],['off','off','off','off']]);
    assert.ok(result.trim);
    for(const view of [result.driver,result.passenger,result.gauges]){
      assert.ok(view.bottom<result.bottom && view.left>0 && view.right<result.width,JSON.stringify(result));
    }
    // Check projected text size rather than width alone. On landscape
    // phones the height above the controls limits the size of the dials.
    const projectedFont=(result.gauges.right-result.gauges.left)*25/1400;
    assert.ok(projectedFont>=Math.min(9,result.width*.016),'Small cluster readout: '+projectedFont);
  }
  async function lampsAndWeather() {
    await select('rear');
    await press('#lights');
    for(const beam of ['drl','park','low','high']){
      await choose('beam',beam);
      assert.ok((await info()).lamps[beam],beam);
    }
    await choose('fog','front');
    assert.equal((await info()).lamps.rearFog,false);
    await choose('fog','both');
    await choose('brake');await choose('reverse');
    let lights=(await info()).lamps;
    assert.ok(lights.fog && lights.rearFog && lights.brake && lights.reverse);
    await choose('signal','hazard');
    for(const phase of [false,true])
      await page.waitForFunction(v=>window.mondeo.info.lamps.left===v && window.mondeo.info.lamps.right===v,phase);
    for(const side of ['left','right']) {
      await choose('signal',side);
      await page.waitForFunction(k=>window.mondeo.info.lamps[k]&&!window.mondeo.info.lamps[k==='left'?'right':'left'],side);
    }
    await choose('signal','none');
    await choose('fog','off');await choose('beam','auto');
    await press('#worldTab');
    await choose('period','night');await choose('weather','wet');
    assert.ok((await info()).lamps.low);
    await press('#close');await shot('brakes');
    await select('driver');
    await press('#world');
    await choose('period','day');await choose('weather','clear');
    assert.ok((await info()).lamps.drl);
    for (const weather of ['cloud','fog','snow','rain']) {
      await choose('weather',weather);
      const s=await info();assert.equal(s.weather,weather);
      if(weather!=='cloud')assert.ok(s.lamps.low,weather);
      const display=await page.evaluate(()=>window.instrumentText);
      assert.equal(display.temp,({cloud:7,fog:3,snow:-2,rain:5})[weather]+' °C');
      assert.equal(display.cluster,display.radio);
    }
    await page.waitForFunction(()=>window.mondeo.info.moving);
    await choose('period','dusk');
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('#settings').isHidden());
    assert.equal((await info()).mode,'driver');
    await shot('rain');
    await press('#world');
    for(const value of ['slow','fast','intermittent','off','auto'])await choose('wipers',value);
    await choose('period','auto');
    assert.ok(['day','dusk','night'].includes((await info()).period));
    await press('#close');await press('#home');
    assert.equal((await info()).moving,false,'Home must park the wipers immediately');
    const s=await info();
    assert.equal(s.period,'studio');assert.equal(s.weather,'clear');
    assert.equal(s.mode,'front3q');assert.ok(!Object.values(s.lamps).some(Boolean));
    for(const [key,state] of [['h','signal'],['b','brake'],['f','fog'],['l','beam'],['n','period'],['w','wipers']]){
      const old=await page.evaluate(k=>window.mondeo.options[k],state);
      await page.keyboard.press(key);
      assert.notEqual(await page.evaluate(k=>window.mondeo.options[k],state),old,'shortcut '+key);
    }
    await press('#home');
  }
  async function saveAndShare() {
    await select('side');
    await press('#world');
    for(const value of ['1','2','0']) {
      const n=(await info()).wall;
      await page.selectOption('#materials',value);
      await waitDraw(n);
      assert.equal(await page.inputValue('#materials'),value);
    }
    await press('#share');
    await page.waitForFunction(()=>!!window.copiedScene);
    const copied=new URL(await page.evaluate(()=>window.copiedScene));
    assert.equal(copied.searchParams.get('view'),'side');
    const [file] = await Promise.all([page.waitForEvent('download',{timeout:90000}),press('#save')]);
    assert.match(file.suggestedFilename(),/\.glb$/i);
    assert.equal(await file.failure(),null);
    const glb=await open(await file.path(),'r');
    try {
      const header=Buffer.alloc(12);await glb.read(header,0,12,0);
      assert.equal(header.toString('ascii',0,4),'glTF');
      assert.equal(header.readUInt32LE(4),2);
      assert.equal(header.readUInt32LE(8),(await glb.stat()).size);
    } finally {await glb.close();}
    if(await page.locator('#settings').isVisible())await press('#close');
  }
  try {
    await ready(url);
    assert.equal((await info()).mode,'front3q');
    const number = await page.textContent('#ca small');
    assert.equal(number,'WE 5092T');
    const trim = await page.evaluate(number => {
      const ends=[],letters=[],badges=[];
      const {car}=window.mondeo;
      car.updateMatrixWorld(true);
      car.traverse(o=>{
        if(!o.isMesh)return;
        if(o.name===number){
          ends.push(Math.sign(o.matrixWorld.elements[12]));
          // Unbevelled extents in plate millimetres, including the 40 mm gap.
          const shapes=o.geometry.parameters.shapes;
          letters.push(shapes.map(shape=>{
            const x=shape.getPoints(16).map(pt=>pt.x+260);
            return [Math.round(Math.min(...x)),Math.round(Math.max(...x))];
          }));
        }
        if(['MONDEO','2.0 TDCi'].includes(o.material.name)){
          badges.push([o.material.name,o.parent.name,!o.material.map,o.geometry.type]);
        }
      });
      return {ends:ends.sort(),letters,badges:badges.sort()};
    },number);
    assert.deepEqual(trim.ends,[-1,1],'Registration on front and rear');
    for(const letters of trim.letters)assert.deepEqual(letters,
      [[64,118],[132,186],[226,269],[282,325],[338,381],[394,437],[451,501]]);
    assert.deepEqual(trim.badges,['2.0 TDCi','MONDEO'].map(name=>[name,'Liftback panel',true,'ExtrudeGeometry']));
    // E86005: turn signals are in the clear, stationary upper chamber.
    const {rear,halos}=await page.evaluate(()=>{
      const out={};
      window.mondeo.car.traverse(o=>{
        if(!o.isMesh||!['tylL','tylP','stop','trzeci','mgla','cofania'].includes(o.material.name))return;
        o.geometry.computeBoundingBox();
        const {min,max}=o.geometry.boundingBox;
        // Parts sharing a material may be batched. Count complete triangles
        // on either side of the centreline rather than counting meshes.
        const {position}=o.geometry.attributes, index=o.geometry.index;
        const z=i=>position.getZ(index?index.getX(i):i);
        let left=0,right=0;
        for(let i=0;i<(index?.count??position.count);i+=3){
          if(Math.max(z(i),z(i+1),z(i+2))<-.35)left++;
          if(Math.min(z(i),z(i+1),z(i+2))>.35)right++;
        }
        (out[o.material.name]??=[]).push({left,right,bottom:min.y,top:max.y,onLid:o.parent.name==='Liftback panel'});
      });
      const effects=window.mondeo.scene.getObjectByName('Light_effects');
      const halos=['reverse','rearFog'].map(k=>effects.children.filter(o=>o.name==='Glow_'+k).length);
      return {rear:out,halos};
    });
    assert.deepEqual(halos,[2,2]);
    for(const side of ['tylL','tylP']){
      assert.equal(rear[side].length,1);
      assert.equal(rear[side][0].onLid,false);
      assert.ok(rear.stop.every(s=>!s.onLid && s.top<rear[side][0].bottom));
    }
    assert.equal(rear.trzeci.length,1);
    assert.ok(rear.trzeci[0].onLid);
    for(const light of ['mgla','cofania']){
      const parts=rear[light];
      assert.ok(parts.every(p=>p.onLid),light+' must move with the hatch');
      for(const side of ['left','right'])assert.ok(parts.some(p=>p[side]>0),light+' missing on '+side);
    }
    const {cluster,radio,temp}=await page.evaluate(()=>window.instrumentText);
    assert.match(cluster,/^([01]\d|2[0-3]):[0-5]\d$/);
    assert.equal(radio,cluster);
    assert.equal(temp,'9 °C');
    const keys=await page.locator('nav [data-key]').evaluateAll(nodes=>nodes.map(n=>n.dataset.key));
    for(const key of views)assert.ok(keys.includes(key),'Missing camera '+key);
    const back=new URL(await page.getAttribute('#gallery','href'),page.url());
    assert.equal(back.pathname,'/');
    if(base.protocol==='https:')assert.equal(back.origin,base.origin);
    await layout();await shot('front3q');
    if(touch)await orbitChecks();
    await press('#language');
    assert.equal(await page.getAttribute('html','lang'),'en');
    assert.match(await page.textContent('[data-key="driver"]'),/Driver/i);
    assert.match(await page.textContent('#gallery'),/Gallery/i);
    await press('#language');
    assert.equal(await page.getAttribute('html','lang'),'pl');
    assert.match(await page.textContent('[data-key="driver"]'),/Kierowca/i);
    await instruments();
    for(const key of quick||touch?['driver','gauges','grid','rear3q']:views.filter(k=>k!=='front3q'&&k!=='boot')){
      await select(key);
      if(!quick && (!touch||key==='driver'||key==='grid'||key==='gauges'))await shot(key);
    }
    await boot();await drag();
    await press('#spin');assert.equal((await info()).spin,true);
    await press('#home');assert.equal((await info()).spin,false);
    const start=(await info()).position;
    await press('#plus');assert.notDeepEqual((await info()).position,start);
    await press('#minus');
    if(!quick&&!touch){
      await lampsAndWeather();
      await saveAndShare();
    }
    if(touch){
      await press('#lights');await choose('beam','auto');await press('#worldTab');
      await choose('period','night');assert.ok((await info()).lamps.low);
      await shot('settings');await press('#close');await press('#home');
      for (const [width,height] of [[320,568],[844,390],[390,844]]){
        const n=(await info()).wall;
        await page.setViewportSize({width,height});await waitDraw(n);await layout();
      }
    }
    if(!quick){
      const link=new URL(url);
      for(const [k,v] of Object.entries({lang:'en',view:'rear',period:'dusk',weather:'wet',beam:'auto',brake:'1',rearFog:'1'}))link.searchParams.set(k,v);
      await ready(link);
      const s=await info();
      assert.equal(s.mode,'rear');assert.equal(s.period,'dusk');assert.equal(s.weather,'wet');
      assert.ok(s.lamps.brake && s.lamps.low && s.lamps.rearFog);
      assert.equal(await page.getAttribute('html','lang'),'en');
      await shot('deeplink');
    }
    assert.deepEqual(errors,[]);
    console.log('OK',touch?'mobile':'desktop',base.href);
  } catch(e) {
    console.error('Page errors:',errors);
    await shot('failure').catch(()=>{});
    throw e;
  } finally {await page.close();}
}

const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,
  args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try {
  if(!args.includes('--mobile')) await check(browser,false);
  if(!args.includes('--desktop')) await check(browser,true);
} finally { await browser.close(); }
