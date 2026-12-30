import {build} from "esbuild";
import {readFileSync,writeFileSync} from 'node:fs';
const out=await build({entryPoints:['main.js'],bundle:true,minify:true,write:false,legalComments:"inline",target:"es2020"});
let page=readFileSync('index.html','utf8').replace('<!--APP-->',()=>'<script>'+out.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>\n<!-- '+readFileSync('node_modules/three/LICENSE','utf8')+' -->');
writeFileSync('Mondeo-2008.html',page);
