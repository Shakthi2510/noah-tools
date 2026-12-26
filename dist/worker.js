import {processNative} from './process.js?v=2.1.2';
import {processImage,createZip,namesUnique,output} from './engines.js?v=2.1.2';
import {checkFiles,checkOutputs,detectFormat,inspectImage} from './security.js?v=2.1.2';
let busy=false;
self.onmessage=async ({data:m})=>{if(busy)return;busy=true;try{let result;
 if(m.kind==='process')result=await processNative(m.tool,m.files,m.settings,(value,message)=>self.postMessage({type:'progress',value,message}));
 else if(m.kind==='inspect'){checkFiles(m.files);result=[];for(const f of m.files){const format=await detectFormat(f);result.push({format,...(['jpg','png','webp','gif','bmp'].includes(format)?await inspectImage(f):{})});}}
 else if(m.kind==='thumbnail'){checkFiles([m.file]);result=await processImage(m.file,{format:'jpg',quality:65},'thumbnail');}
 else if(m.kind==='zip'){checkOutputs(m.items);result=output('noah-results.zip',await createZip(namesUnique(m.items)));}
 else throw Error('Unsupported job.');
 self.postMessage({type:'done',result});
 }catch(e){self.postMessage({type:'error',message:String(e?.message||'Processing failed.').slice(0,600)});}finally{busy=false;}};
