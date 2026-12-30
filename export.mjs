import {build} from 'esbuild';
import {chromium} from 'playwright';
const data=await build({stdin:{contents:"import {build,download} from './model.js';window.run=()=>download(build("+process.argv.includes("--initial")+"))",resolveDir:process.cwd()},bundle:true,write:false});
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
const p=await b.newPage();p.on("console",msg=>console.log(msg.text()));p.on("pageerror",err=>console.error(err));
await p.addScriptTag({content:data.outputFiles[0].text});let file=p.waitForEvent('download');
await p.evaluate(()=>window.run());await(await file).saveAs(process.argv[2]||'Mondeo-2008.glb');
}finally{await b.close()}
