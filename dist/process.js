import * as E from './engines.js?v=2.1.2';
import {csvToXlsx,xlsxToCSV} from './spreadsheet.js?v=2.1.2';
import {parseSafeXML} from './safe-xml.js?v=2.1.2';
import {LIMITS,checkFiles,checkOutputs,checkSettings,validateInput,readStrictText,assertJsonBudget,detectFormat} from './security.js?v=2.1.2';
import {tools} from './catalog.js?v=2.1.2';
export async function processNative(id,files,settings,progress=()=>{}){
 const tool=tools.find(t=>t.id===id);if(!tool||tool.engine!=='native')throw Error('Tool is not enabled in the verified native engine.');
 checkFiles(files);const s=checkSettings(tool,settings);for(const f of files)await validateInput(tool,f);
 if(['image-pdf','application-certificates'].includes(id))return checkOutputs([await E.imagePDF(files,s)]);
 if(id==='zip-create')return checkOutputs([E.output('files.zip',await E.createZip(files.map(f=>({name:f.name,blob:f}))))]);
 if(id==='duplicates'){const groups=new Map();for(let i=0;i<files.length;i++){const h=await E.hashFile(files[i]);groups.set(h,[...(groups.get(h)||[]),files[i].name]);progress((i+1)/files.length,'Checking file hashes');}const duplicates=[...groups].filter(x=>x[1].length>1).map(([sha256,files])=>({sha256,files}));return [E.output('duplicate-report.json',JSON.stringify({checked:files.length,duplicateGroups:duplicates.length,duplicates},null,2),'application/json')];}
 if(id==='metadata'){const rows=[];for(const f of files)rows.push({name:f.name,sizeBytes:f.size,declaredMime:f.type||'unknown',detectedFormat:await detectFormat(f),modified:new Date(f.lastModified).toISOString()});return [E.output('file-information.json',JSON.stringify(rows,null,2),'application/json')];}
 const out=[];for(let i=0;i<files.length;i++){const f=files[i],n=E.base(f.name);progress(i/files.length,'Processing file '+(i+1)+' of '+files.length);switch(id){
 case 'application-photo':case 'application-signature':out.push(await E.processImage(f,s,id.slice(12)));break;
 case 'image-convert':case 'image-compress':case 'image-resize':case 'image-crop':case 'image-rotate':case 'image-clean':out.push(await E.processImage(f,s,id.replace('image-','')));break;
 case 'csv-json':out.push(E.output(n+'.json',E.csvJSON(await readStrictText(f),({comma:',',tab:'\t',semicolon:';'})[s.delimiter]||','),'application/json'));break;
 case 'json-csv':out.push(E.output(n+'.csv',E.jsonCSV(await readStrictText(f)),'text/csv'));break;
 case 'json-format':{const text=await readStrictText(f);assertJsonBudget(text);out.push(E.output(n+'-formatted.json',JSON.stringify(JSON.parse(text),null,s.style==='compact'?0:2),'application/json'));break;}
 case 'csv-excel':out.push(await csvToXlsx(f));break;
 case 'excel-csv':out.push(...await xlsxToCSV(f));break;
 case 'docx-text':out.push(E.output(n+'.txt',await E.docxText(f),'text/plain'));break;
 case 'text-docx':out.push(await E.textDocx(await readStrictText(f),n+'.docx'));break;
 case 'md-html':out.push(E.output(n+'.html',E.markdownHTML(await readStrictText(f)),'text/html'));break;
 case 'pptx-text':{const entries=await E.openZip(f,{preservePaths:true}),slides=entries.filter(x=>/^ppt\/slides\/slide\d+\.xml$/.test(x.name)).sort((a,b)=>Number(a.name.match(/slide(\d+)/)[1])-Number(b.name.match(/slide(\d+)/)[1]));if(!slides.length||slides.length>LIMITS.pages)throw Error('Invalid or oversized slide deck.');const text=[];let size=0;for(let j=0;j<slides.length;j++){const d=parseSafeXML(await readStrictText(slides[j].blob,LIMITS.xmlBytes));const t='Slide '+(j+1)+'\n'+d.getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/main','t').map(x=>x.textContent).join('\n');size+=t.length;if(size>LIMITS.textBytes*4)throw Error('Slide text exceeds safety limit.');text.push(t);}out.push(E.output(n+'.txt',text.join('\n\n'),'text/plain'));break;}
 case 'zip-extract':out.push(...await E.openZip(f));break;
 case 'gzip':case 'gunzip':out.push(await E.gzipFile(f,id==='gunzip'));break;
 case 'rename':out.push(E.output((s.prefix||'file')+'-'+String(i+Number(s.start||0)).padStart(3,'0')+(E.ext(f.name)?'.'+E.ext(f.name):''),f));break;
 case 'hash':out.push(E.output(n+'-checksum.txt',s.algorithm+'  '+await E.hashFile(f,s.algorithm)+'  '+E.safeName(f.name)+'\n','text/plain'));break;
 case 'audio-wav':out.push(await E.audioWav(f,s));break;
 default:throw Error('Unknown tool.');}checkOutputs(out);progress((i+1)/files.length,'Processing file '+(i+1)+' of '+files.length);}
 return E.namesUnique(checkOutputs(out));
}
