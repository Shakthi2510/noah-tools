// Catalogue discovery only. No file reads, network, dynamic code execution,
// or calls into processing engines. The worker independently validates input.
import {tools,categories,compatible} from './catalog.js?v=2.1.2';
const ALIAS=Object.freeze({jpeg:'jpg',jpg:'jpg',excel:'xlsx',word:'docx',powerpoint:'pptx',text:'txt',markdown:'md',gzip:'gz',photo:'image',photos:'image',images:'image',pictures:'image',picture:'image'});
const GROUPS=Object.freeze({image:['jpg','png','webp','gif','bmp'],audio:['mp3','wav','m4a','aac','ogg','flac','opus'],video:['mp4','webm','mov','mkv','avi','m4v']});
const FIXED_OUTPUTS=Object.freeze({
 'application-certificates':['pdf'],'image-pdf':['pdf'],
 'pdf-merge':['pdf'],'pdf-split':['pdf'],'pdf-extract':['pdf'],'pdf-remove':['pdf'],'pdf-rotate':['pdf'],'pdf-number':['pdf'],'pdf-text':['txt'],'pdf-docx':['docx'],'pdf-compress':['pdf'],'ocr':['txt'],
 'csv-json':['json'],'json-csv':['csv'],'json-format':['json'],'csv-excel':['xlsx'],'excel-csv':['csv'],'docx-text':['txt'],'text-docx':['docx'],'md-html':['html'],'pptx-text':['txt'],
 'zip-create':['zip'],'gzip':['gz'],'metadata':['json'],'hash':['txt'],'duplicates':['json'],'audio-wav':['wav'],'video-gif':['gif']
});
const KEYWORDS=Object.freeze({
 'application-photo':'passport passport size photo identity id photo 20kb 50kb 100kb',
 'application-signature':'application signature 20kb resize',
 'application-certificates':'certificates documents photos scan combine pdf',
 'image-convert':'picture photo change format conversion jpeg jpg png webp gif bmp',
 'image-compress':'reduce file size image photo jpg png kb target 20kb 50kb 100kb',
 'image-crop':'cut trim image crop',
 'image-clean':'remove exif privacy gps metadata',
 'pdf-extract':'organize organise reorder pages',
 'pdf-docx':'word docx editable',
 'pdf-compress':'reduce pdf size',
 'ocr':'scan recognize recognise image text',
 'csv-excel':'spreadsheet xlsx excel',
 'excel-csv':'spreadsheet xlsx excel',
 'zip-create':'archive compress zip',
 'zip-extract':'unzip unpack extract archive',
 'gzip':'gz gzip compress',
 'gunzip':'gz gzip decompress extract',
 'hash':'checksum sha256 sha512 hash',
 'duplicates':'duplicate compare same file',
 'video-compress':'reduce video size',
 'media-audio':'mp3 audio extract soundtrack',
 'audio-wav':'wav trim audio',
 'text-docx':'word docx document'
});
export function normalizeFormat(value){
 const s=String(value??'').toLowerCase().trim().replace(/^\./,'');
 return Object.hasOwn(ALIAS,s)?ALIAS[s]:s;
}
function extensions(t){return t.accept==='*'?[]:[...new Set(t.accept.map(normalizeFormat))];}
export function outputFormats(t){
 const option=t.options.find(o=>o.key==='format'&&o.type==='select');
 if(option)return [...new Set(option.options.map(([v])=>normalizeFormat(v)).filter(v=>v!=='original'))];
 return [...(FIXED_OUTPUTS[t.id]||[])];
}
export function inputLabel(t){return t.accept==='*'?'Any file':extensions(t).map(x=>x.toUpperCase()).join(', ');}
export function outputLabel(t){const out=outputFormats(t);return out.length?out.map(x=>x.toUpperCase()).join(', '):'Depends on input';}
const isNative=t=>t?.engine==='native';
// Format suggestions use extensions plus the bounded worker inspection.
// A header match is not proof of validity; all native processors revalidate.
export function assessTool(tool,files=[],info=[],inspection='idle'){
 if(!tool)return {code:'invalid',canRun:false,compatible:false,label:'Unavailable'};
 if(!isNative(tool))return {code:'disabled',canRun:false,compatible:files.length>0&&compatible(tool,files),label:'Engine disabled'};
 if(!files.length)return {code:'empty',canRun:false,compatible:false,label:'Choose files'};
 if(!compatible(tool,files))return {code:'different',canRun:false,compatible:false,label:'Different file type'};
 if(tool.accept==='*')return {code:'generic',canRun:true,compatible:true,label:'Compatible'};
 if(inspection==='failed')return {code:'unverified',canRun:false,compatible:false,label:'Format unverified'};
 if(inspection!=='ready'||info.length!==files.length)return {code:'checking',canRun:false,compatible:false,label:'Checking files'};
 const matches=files.every((f,i)=>{
  const expected=normalizeFormat(f.name.split('.').pop());
  const observed=normalizeFormat(info[i]?.format);
  return Boolean(observed&&observed!=='unknown'&&observed===expected);
 });
 return matches?{code:'match',canRun:true,compatible:true,label:'Compatible'}:{code:'mismatch',canRun:false,compatible:false,label:'Content mismatch'};
}
const cleanQuery=q=>String(q??'').slice(0,120).toLowerCase().trim();
const words=s=>s.replace(/[^a-z0-9]+/g,' ').trim().split(/\s+/).filter(Boolean);
const knownFormat=new Set([...Object.keys(GROUPS),...Object.values(GROUPS).flat(),'pdf','docx','xlsx','pptx','txt','md','csv','tsv','json','zip','gz','html']);
const expand=f=>Object.hasOwn(GROUPS,f)?GROUPS[f]:[f];
function exactFormat(text){
 const raw=words(text).filter(x=>!['convert','conversion','file','files','format','from','into','the','a'].includes(x));
 if(raw.length!==1)return null;
 const f=normalizeFormat(raw[0]);return knownFormat.has(f)?f:null;
}
export function parseDirection(query){
 const parts=cleanQuery(query).split(/\s*(?:→|->|\bto\b|\binto\b)\s*/);
 if(parts.length!==2)return null;
 const from=exactFormat(parts[0]),to=exactFormat(parts[1]);
 return from&&to?{from,to}:null;
}
const intersects=(a,b)=>a.some(x=>b.includes(x));
function directionalScore(tool,direction){
 const {from,to}=direction,src=expand(from),dst=expand(to),out=outputFormats(tool);
 if(tool.accept==='*'){
  // Generic archive is a genuine conversion from any file; generic metadata
  // or hash reports are not format converters.
  if(!['zip-create','gzip'].includes(tool.id))return -1;
 }else if(!intersects(extensions(tool),src))return -1;
 if(!intersects(out,dst))return -1;
 const principal=['image-convert','image-pdf','pdf-images','pdf-docx','pdf-text','csv-json','json-csv','csv-excel','excel-csv','docx-text','text-docx','md-html','pptx-text','media-convert','media-audio','video-gif','ocr','zip-create','gzip'].includes(tool.id);
 return principal?100:40;
}
const INDEX=new Map(tools.map(t=>{
 const inputs=extensions(t),outputs=outputFormats(t);
 const aliasWords=Object.keys(ALIAS).filter(a=>inputs.includes(ALIAS[a])||outputs.includes(ALIAS[a]));
 const text=[t.title,t.desc,t.cat,t.id,...inputs,...outputs,...aliasWords,KEYWORDS[t.id]||'',t.accept==='*'?'any file generic':''].join(' ').toLowerCase();
 return [t.id,{text,title:t.title.toLowerCase(),formats:[...inputs,...outputs]}];
}));
export function findTools({query='',category='All',mode='all',files=[],info=[],inspection='idle',rankCompatibility=true}={}){
 const q=cleanQuery(query),direction=parseDirection(q),tokens=words(q),validCategory=categories.includes(category)?category:'All';
 return tools.map((tool,index)=>{
  const status=assessTool(tool,files,info,inspection);
  if(validCategory!=='All'&&tool.cat!==validCategory)return null;
  if(mode==='compatible'&&!status.canRun)return null;
  if(mode==='available'&&!isNative(tool))return null;
  const entry=INDEX.get(tool.id);
  let relevance=0;
  if(direction){relevance=directionalScore(tool,direction);if(relevance<0)return null;}
  else if(tokens.length){
   if(!tokens.every(token=>entry.text.includes(token)||entry.formats.includes(normalizeFormat(token))))return null;
   relevance=(entry.title.includes(q)?50:0)+tokens.reduce((n,v)=>n+(entry.title.includes(v)?10:0)+(entry.formats.includes(normalizeFormat(v))?4:0),0);
  }
  const priority=rankCompatibility&&files.length?({match:4,generic:3,checking:2,different:1,mismatch:1,unverified:1,disabled:0,empty:1}[status.code]??0):0;
  return {tool,status,index,relevance,priority};
 }).filter(Boolean).sort((a,b)=>b.relevance-a.relevance||b.priority-a.priority||a.index-b.index);
}
export function suggestedOutput(tool,query){
 const direction=parseDirection(query);
 if(!direction||directionalScore(tool,direction)<0)return null;
 const target=normalizeFormat(direction.to);
 const o=tool.options.find(o=>o.key==='format'&&o.type==='select'&&o.options.some(([v])=>v===target));
 return o?target:null;
}

// Recommendations are presentation-only and use the same assessment as the
// catalogue. Fixed IDs and allowed format choices never grant processing access.
const RECOMMEND_ORDER=['image-convert','image-compress','image-resize','image-pdf','image-crop','image-rotate','application-photo','application-signature','application-certificates','image-clean','csv-excel','csv-json','json-csv','json-format','excel-csv','docx-text','text-docx','md-html','pptx-text','zip-extract','gunzip','audio-wav','zip-create','rename','hash','metadata','duplicates','gzip'];
export function recommendActions(snapshot={}){
 const {files=[],info=[],inspection='idle'}=snapshot;
 if(!files.length)return [];
 const candidates=findTools({files,info,inspection,mode:'available'}).filter(x=>x.status.canRun||x.status.code==='checking');
 const byId=new Map(candidates.map(x=>[x.tool.id,x]));
 const results=[];
 const image=byId.get('image-convert');
 if(image){
  for(const format of outputFormats(image.tool)){
   if(files.every(f=>normalizeFormat(f.name.split('.').pop())===format))continue;
   results.push({...image,format,title:'Convert to '+(format==='webp'?'WebP':format.toUpperCase()),detail:'Change image format'});
  }
 }
 const preferred=RECOMMEND_ORDER.map(id=>byId.get(id)).filter(Boolean);
 const specific=preferred.filter(x=>x.tool.accept!=='*');
 const generic=preferred.filter(x=>x.tool.accept==='*');
 for(const entry of [...specific,...generic]){
  if(entry.tool.id==='image-convert'&&image&&results.length)continue;
  results.push({...entry,format:null,title:entry.tool.title,detail:entry.tool.desc});
 }
 return results;
}
