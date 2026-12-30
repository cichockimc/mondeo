import {build} from "esbuild";
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()
let version='local'
try {
 if(git('status','--porcelain')===''){
  const tree=git('rev-parse','HEAD^{tree}')
  if(process.env.SOURCE_COMMIT){
   if(!/^[a-f0-9]{40}$/.test(process.env.SOURCE_COMMIT)||process.env.SOURCE_TREE!==tree)throw new Error('Source revision does not match the local tree')
   version=process.env.SOURCE_COMMIT
  }else version=git('rev-parse','HEAD')
 }
}catch(e){if(process.env.SOURCE_COMMIT)throw e}
if(process.env.SOURCE_COMMIT&&version==='local')throw new Error('Build requires a clean tree')
const out=await build({entryPoints:['viewer.mjs'],bundle:true,minify:true,write:false,legalComments:"inline",target:"es2020"});
let page=readFileSync('index.html','utf8')
 .replace('<!-- revision -->','<meta name="generator" content="ford-mondeo-mk4@'+version.slice(0,12)+'">')
 .replace('<!-- code -->',()=>'<script>'+out.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>\n<!-- '+readFileSync('node_modules/three/LICENSE','utf8')+' -->');
writeFileSync('Mondeo-2008.html',page);
console.log(version,Buffer.byteLength(page),'bytes');
