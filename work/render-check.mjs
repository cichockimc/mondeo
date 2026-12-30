import {join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
const [toolkit, work, model, out] = process.argv.slice(2);
const {withViewer} = await import(pathToFileURL(join(toolkit,"tools/browser.mjs")));
for(const v of ['side','back','oblique']) {
  const camera = join(work,v+'-camera.json');
  await withViewer({model,camera,front:'+x'},async page=>{
    async function take(mode,view,folder,file) {
      const data=await page.evaluate(opts=>window.cmt.shot(opts),{mode,view,width:1200,height:800});
      await mkdir(join(out,folder),{recursive:true});
      await writeFile(join(out,folder,file+'.png'),Buffer.from(data.split(',')[1],'base64'));
    }
    for(const mode of ['mask','studio']) await take(mode,'calibrated',v,mode);
    if(v==='side') {
      for(const view of ['front','side','rear','top','front3q','rear3q']) await take('clay',view,'clay',view);
      for(const view of ['front3q','rear3q']) await take('zebra',view,'zebra',view);
    }
  });
}
