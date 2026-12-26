import {tools,categories,compatible} from './catalog.js?v=2.1.2';
import {prettySize,namesUnique} from './engines.js?v=2.1.2';
import {checkFiles,checkSettings,checkOutputs,extOf} from './security.js?v=2.1.2';
import {startWorker} from './worker-client.js?v=2.1.2';
import {findTools,assessTool,inputLabel,outputLabel,suggestedOutput,recommendActions} from './tool-finder.js?v=2.1.2';
const $=id=>document.getElementById(id),el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
const native=t=>t?.engine==='native';
if(window.self!==window.top){document.body.replaceChildren(el('p','notice','Open NOAH Tools directly in its own browser tab. Embedded file processing is disabled.'));throw Error('Embedded use blocked.');}
const state={category:'All',query:'',files:[],info:[],tool:null,quick:false,busy:false,urls:[],results:[],active:null,inspection:null,thumbnail:null,previewUrl:null,previewMeta:null,revision:0,inspectionState:'idle',finderQuery:'',finderCategory:'All',finderMode:'all',finderView:'recommended',finderOpen:true};
const store={get(k){try{return localStorage.getItem(k);}catch{return null;}},set(k,v){try{localStorage.setItem(k,v);}catch{}}};
function applyTheme(theme){document.documentElement.dataset.theme=theme==='dark'?'dark':'light';$('themeToggle').textContent=theme==='dark'?'☀':'☾';$('themeToggle').setAttribute('aria-label',theme==='dark'?'Switch to light mode':'Switch to dark mode');}
applyTheme(store.get('noah-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
$('themeToggle').onclick=()=>{const t=document.documentElement.dataset.theme==='dark'?'light':'dark';applyTheme(t);store.set('noah-theme',t);};
function renderCards(){
 const visible=findTools({query:state.query,category:state.category,rankCompatibility:false}).map(x=>x.tool);
 $('toolCount').textContent=visible.length+' tools · '+visible.filter(native).length+' available in this release';$('toolGrid').replaceChildren();
 for(const t of visible){const card=el('button','tool-card');card.type='button';card.dataset.cat=t.cat;card.dataset.tool=t.id;const icon=el('span','tool-icon',t.icon);icon.setAttribute('aria-hidden','true');const body=el('div');body.append(el('h3','',t.title),el('p','',t.desc));if(!native(t))body.append(el('span','engine-label','Experimental · disabled'));const arrow=el('span','arrow','↗');arrow.setAttribute('aria-hidden','true');card.append(icon,body,arrow);card.onclick=()=>{openTool(t);applySuggestedOutput(t,state.query);};$('toolGrid').append(card);}
 if(!visible.length)$('toolGrid').append(el('p','empty','No matching tools. Try a different format or keyword.'));
}
function renderFilters(){$('filters').replaceChildren();for(const c of categories){const b=el('button','filter',c==='All'?'All tools':c);b.type='button';b.setAttribute('aria-pressed',String(c===state.category));b.onclick=()=>{state.category=c;renderFilters();renderCards();};$('filters').append(b);}}
$('search').addEventListener('input',e=>{state.query=e.target.value;renderCards();});document.addEventListener('keydown',e=>{if(e.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)&&!document.querySelector('dialog[open]')){e.preventDefault();$('search').focus();}});renderFilters();renderCards();
for(const b of document.querySelectorAll('[data-home-format]'))b.onclick=()=>{state.category='All';state.query=b.dataset.homeFormat;$('search').value=state.query;renderFilters();renderCards();$('tools').scrollIntoView({block:'start'});$('search').focus({preventScroll:true});};
for(const b of document.querySelectorAll('[data-app-tool]'))b.onclick=()=>openTool(tools.find(t=>t.id===b.dataset.appTool));
function bindDrop(zone,input,receive){zone.addEventListener('click',e=>{if(e.target!==input&&!state.busy)input.click();});zone.addEventListener('keydown',e=>{if(e.target===zone&&(e.key==='Enter'||e.key===' ')){e.preventDefault();if(!state.busy)input.click();}});zone.addEventListener('dragover',e=>{e.preventDefault();zone.classList.add('dragover');});zone.addEventListener('dragleave',()=>zone.classList.remove('dragover'));zone.addEventListener('drop',e=>{e.preventDefault();zone.classList.remove('dragover');if(!state.busy)receive([...e.dataTransfer.files]);});input.addEventListener('change',()=>{receive([...input.files]);input.value='';});}
window.addEventListener('dragover',e=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault();});window.addEventListener('drop',e=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault();});
function cleanResults(){for(const u of state.urls)URL.revokeObjectURL(u);state.urls=[];state.results=[];$('results').replaceChildren();$('progressBox').hidden=true;}
function resetPreview(){state.thumbnail?.cancel();state.thumbnail=null;if(state.previewUrl)URL.revokeObjectURL(state.previewUrl);state.previewUrl=null;state.previewMeta=null;$('previewBox').replaceChildren();$('previewBox').hidden=true;}
function showError(msg){$('workError').hidden=!msg;$('workError').textContent=String(msg||'').slice(0,600);if(msg&&$('workDialog').open&&state.busy)$('workError').scrollIntoView({block:'nearest'});}
function currentAssessment(){return assessTool(state.tool,state.files,state.info,state.inspectionState);}
function openTool(t,files=[],quick=false){
 if(state.busy||(!t&&!quick))return;state.inspection?.cancel();state.inspection=null;state.revision++;cleanResults();resetPreview();
 state.tool=t;state.quick=quick;state.files=[];state.info=[];state.inspectionState='idle';state.finderQuery='';state.finderCategory='All';state.finderMode='all';state.finderView='recommended';state.finderOpen=quick&&!t;showError('');
 $('finderSearch').value='';$('finderCategory').value='All';
 try{if(files.length){checkFiles(files);state.files=files;state.inspectionState='pending';}}catch(e){showError(e.message);}
 setWorkTool(t);renderFiles();if(!$('workDialog').open)$('workDialog').showModal();$('workDialog').scrollTop=0;if(state.finderOpen)$('workTitle').focus({preventScroll:true});if(state.files.length)inspectFiles();
}
function setWorkTool(t){
 state.tool=t;$('workTitle').tabIndex=-1;
 $('workTitle').textContent=t?t.title:'Choose what to do';
 $('workDesc').textContent=t?t.desc:'Pick an action for your files, or search the complete toolkit.';
 $('workCategory').textContent=t?t.cat.toUpperCase():'YOUR FILES';
 $('workNotice').hidden=!t||(!t.notice&&native(t));
 $('workNotice').textContent=t?[!native(t)?'Not available in this release. This engine is disabled until security and browser testing are complete.':null,t.notice].filter(Boolean).join(' '):'';
 const accept=!t||t.accept==='*'?'':t.accept.map(x=>'.'+x).join(',');$('workInput').accept=accept;$('replaceInput').accept=accept;
 $('acceptHint').textContent=!t||t.accept==='*'?'Any file type · processed on your device':inputLabel(t);
 $('settings').replaceChildren();
 for(const o of t?.options||[]){const label=el('label','',o.label),input=el(o.type==='select'?'select':'input');input.dataset.setting=o.key;if(o.type==='select'){for(const [v,l] of o.options){const opt=el('option','',l);opt.value=v;input.append(opt);}}else{input.type=o.type;if(o.min!==undefined)input.min=o.min;if(o.max!==undefined)input.max=o.max;if(o.step!==undefined)input.step=o.step;if(o.placeholder)input.placeholder=o.placeholder;if(o.type==='text')input.maxLength=512;}input.value=o.value;input.addEventListener('input',()=>{updateCrop();if(o.key==='format'&&state.quick)renderFinder();});label.append(input);$('settings').append(label);}
 $('processPanel').hidden=!t;
 if(t)$('runTool').textContent=actionLabel(t);
}
function actionLabel(t){if(!t)return 'Process files';if(t.id==='image-convert'||t.id==='csv-json'||t.id==='json-csv'||t.id==='csv-excel'||t.id==='excel-csv'||t.id==='text-docx'||t.id==='image-pdf')return 'Convert files →';if(t.id.includes('compress')||t.id==='gzip')return 'Compress files →';if(t.id==='image-resize')return 'Resize images →';if(t.id==='zip-create')return 'Create ZIP →';if(t.id==='zip-extract')return 'Extract files →';return 'Process files →';}
function applySuggestedOutput(t,q,explicit=null){const target=explicit||suggestedOutput(t,q),field=$('settings').querySelector('[data-setting="format"]');if(target&&field&&[...field.options].some(o=>o.value===target))field.value=target;}
function finderCard(entry,quickAction=false){
 const {tool:t,status,format,title,detail}=entry,button=el('button','finder-item'+(quickAction?' action-card':''));
 button.type='button';button.dataset.tool=t.id;button.dataset.status=status.code;if(format)button.dataset.format=format;button.disabled=state.busy;
 const icon=el('span','finder-item-icon',format?format.toUpperCase():t.icon),body=el('span','finder-item-content'),arrow=el('span','finder-arrow','›');
 icon.setAttribute('aria-hidden','true');arrow.setAttribute('aria-hidden','true');
 body.append(el('span','finder-item-title',title||t.title),el('span','finder-item-formats',detail||t.desc));
 if(!quickAction||status.code==='checking')body.append(el('span','finder-item-status',status.code==='disabled'?'Not available yet':status.code==='different'?'Needs '+inputLabel(t):status.code==='empty'?'Choose files first':status.label));
 button.append(icon,body,arrow);button.onclick=()=>selectFinderTool(t,format);return button;
}
function finderBase(){return {files:state.files,info:state.info,inspection:state.inspectionState};}
function openBrowse(mode='all'){state.finderView='all';state.finderMode=mode;renderFinder();}
function clearFinderSearch(){state.finderQuery='';$('finderSearch').value='';state.finderCategory='All';$('finderCategory').value='All';state.finderMode='all';state.finderView='recommended';renderFinder();}
function renderFinder(){
 $('quickOptions').hidden=!state.quick;if(!state.quick)return;
 $('finderPanel').hidden=!state.finderOpen;$('finderSelected').hidden=state.finderOpen;$('finderToggle').disabled=state.busy;
 if(!state.finderOpen){const format=$('settings').querySelector('[data-setting="format"]')?.value;$('selectedAction').textContent=(state.tool?.title||'Choose a tool')+(format&&format!=='original'?' · '+format.toUpperCase():'');return;}
 const recommended=state.finderView==='recommended',base=finderBase();
 $('finderTotal').textContent=tools.length;
 $('finderRecommended').setAttribute('aria-pressed',String(recommended));$('finderAll').setAttribute('aria-pressed',String(!recommended));
 $('finderBrowse').hidden=recommended;$('finderReset').hidden=!state.finderQuery;$('finderMore').hidden=!recommended;
 $('finderSearch').disabled=state.busy;$('finderCategory').disabled=state.busy;
 for(const [id,mode] of [['finderCompatible','compatible'],['finderAvailable','available']]){$(id).setAttribute('aria-pressed',String(!recommended&&state.finderMode===mode));$(id).disabled=state.busy;}
 for(const button of $('finderFormats').querySelectorAll('button')){button.disabled=state.busy;button.setAttribute('aria-pressed',String(state.finderQuery.toLowerCase().trim()===button.dataset.format));}
 const list=$('finderList'),rec=$('finderRecommendations'),focused=list.contains(document.activeElement)||rec.contains(document.activeElement)?{tool:document.activeElement.dataset.tool,format:document.activeElement.dataset.format}:null;
 list.replaceChildren();rec.replaceChildren();$('finderCount').textContent='';
 if(recommended){
  const actions=recommendActions(base),specific=actions.filter(x=>x.tool.accept!=='*'),generic=actions.filter(x=>x.tool.accept==='*');
  $('finderSummary').textContent=!state.files.length?'Choose files to get personalized suggestions. You can also browse all tools.':state.inspectionState==='pending'?'Checking file formats. Recommended actions will update automatically.':specific.length?'Recommended for your files':'No dedicated converter is ready for these files. General file tools are available below.';
  const primary=(specific.length?specific:generic).slice(0,6);
  if(primary.length){const grid=el('div','action-grid');for(const entry of primary)grid.append(finderCard(entry,true));rec.append(grid);}
  if(specific.length){const more=el('button','finder-inline-link','See all matching tools →');more.type='button';more.onclick=()=>openBrowse('compatible');rec.append(more);}
  if(!state.files.length){$('finderMore').textContent='Browse all '+tools.length+' tools';}
  else $('finderMore').textContent='Browse all '+tools.length+' tools and formats';
 }else{
  const matches=findTools({...base,query:state.finderQuery,category:state.finderCategory,mode:state.finderMode});
  $('finderSummary').textContent=state.finderQuery?'Search results':'Choose a tool from the catalogue';
  $('finderCount').textContent=matches.length+' of '+tools.length+' tools';
  const groups=[
   ['Ready for your files',matches.filter(x=>x.status.canRun)],
   ['Checking file format',matches.filter(x=>x.status.code==='checking')],
   ['Other file types',matches.filter(x=>!x.status.canRun&&!['checking','disabled'].includes(x.status.code))],
   ['Not available in this release',matches.filter(x=>x.status.code==='disabled')]
  ];
  if(!state.files.length)groups[2][0]='Available tools';
  for(const [label,entries] of groups){if(!entries.length)continue;const group=el('section','finder-group'),grid=el('div','finder-grid');group.append(el('h4','',label));for(const entry of entries)grid.append(finderCard(entry));group.append(grid);list.append(group);}
  if(!matches.length){const empty=el('div','finder-empty');empty.append(el('p','','No matching tools. Try a different format or keyword.'));const reset=el('button','secondary','Reset search and filters');reset.type='button';reset.onclick=()=>{clearFinderSearch();openBrowse();$('finderSearch').focus();};empty.append(reset);list.append(empty);}
 }
 if(focused?.tool){const target=[...rec.querySelectorAll('button'),...list.querySelectorAll('button')].find(b=>b.dataset.tool===focused.tool&&b.dataset.format===focused.format);target?.focus({preventScroll:true});}
}
function selectFinderTool(t,format){
 if(state.busy||!t)return;cleanResults();resetPreview();showError('');state.finderOpen=false;setWorkTool(t);applySuggestedOutput(t,state.finderQuery,format);renderFiles();showPreview();$('workDialog').scrollTop=0;$('workTitle').focus({preventScroll:true});
}
for(const format of ['pdf','jpg','png','webp','docx','xlsx','csv','json','zip','mp4','wav']){const b=el('button','finder-format',format.toUpperCase());b.type='button';b.dataset.format=format;b.setAttribute('aria-pressed','false');b.onclick=()=>{if(state.busy)return;state.finderQuery=state.finderQuery.toLowerCase().trim()===format?'':format;state.finderCategory='All';state.finderMode='all';$('finderSearch').value=state.finderQuery;$('finderCategory').value='All';openBrowse();};$('finderFormats').append(b);}
$('finderSearch').addEventListener('input',e=>{if(state.busy)return;state.finderQuery=e.target.value.slice(0,120);state.finderCategory='All';$('finderCategory').value='All';openBrowse();});
$('finderSearch').addEventListener('keydown',e=>{if(e.key==='Enter'&&!state.busy){const matches=$('finderList').querySelectorAll('.finder-item');if(matches.length===1&&matches[0].dataset.status!=='disabled'){e.preventDefault();matches[0].click();}}});
$('finderReset').onclick=()=>{state.finderQuery='';$('finderSearch').value='';renderFinder();$('finderSearch').focus();};
$('finderCategory').addEventListener('change',e=>{if(state.busy)return;state.finderCategory=categories.includes(e.target.value)?e.target.value:'All';renderFinder();});
$('finderRecommended').onclick=()=>{if(!state.busy)clearFinderSearch();};
$('finderAll').onclick=()=>{if(!state.busy){openBrowse();}};
$('finderMore').onclick=()=>{if(!state.busy){openBrowse();$('finderSearch').focus();}};
for(const [id,mode] of [['finderCompatible','compatible'],['finderAvailable','available']])$(id).onclick=()=>{if(state.busy)return;state.finderMode=state.finderMode===mode?'all':mode;renderFinder();};
$('finderToggle').onclick=()=>{if(state.busy)return;cleanResults();resetPreview();showError('');state.finderOpen=true;setWorkTool(null);clearFinderSearch();renderFiles();$('workDialog').scrollTop=0;$('finderSearch').focus({preventScroll:true});};
function changeFiles(files){state.inspection?.cancel();state.inspection=null;state.revision++;state.files=files;state.info=[];state.inspectionState=files.length?'pending':'idle';cleanResults();resetPreview();renderFiles();if(files.length)inspectFiles();}
function addFiles(files){if(state.busy||!files.length)return;showError('');try{const all=[...state.files,...files];checkFiles(all);if(state.tool&&!compatible(state.tool,all))throw Error('These files are not all supported by the selected tool. Use Replace files or choose another tool.');changeFiles(all);}catch(e){showError(e.message);}}
function replaceFiles(files){if(state.busy||!files.length)return;showError('');try{checkFiles(files);if(state.tool&&!compatible(state.tool,files))throw Error('Replacement files are not supported by the selected tool. Your current files were kept.');changeFiles(files);}catch(e){showError(e.message);}}
$('replaceFiles').onclick=()=>{if(!state.busy)$('replaceInput').click();};$('addMore').onclick=()=>{if(!state.busy)$('workInput').click();};
$('replaceInput').addEventListener('change',e=>{replaceFiles([...e.target.files]);e.target.value='';});
function moveFile(from,to){if(state.busy||from===to||to<0||to>=state.files.length)return;const files=[...state.files],item=files.splice(from,1)[0];files.splice(to,0,item);changeFiles(files);}
function renderFiles(){$('fileList').replaceChildren();state.files.forEach((f,i)=>{const row=el('div','file-row'),details=el('span','file-details'),info=el('span','filename',f.name),det=state.info[i],sz=el('span','file-size',prettySize(f.size)+(det?' · '+(det.format==='unknown'?'unknown content':det.format.toUpperCase())+(det.width?' · '+det.width+' × '+det.height:''):' · checking format'));details.append(info,sz);const actions=el('div','file-actions');for(const [label,symbol,disabled,click] of [['Move up','↑',i===0,()=>moveFile(i,i-1)],['Move down','↓',i===state.files.length-1,()=>moveFile(i,i+1)],['Remove','×',false,()=>changeFiles(state.files.filter((_,j)=>j!==i))]]){const b=el('button','',symbol);b.type='button';b.setAttribute('aria-label',label+' '+f.name);b.disabled=state.busy||disabled;b.onclick=click;actions.append(b);}row.append(details,actions);row.draggable=!state.busy;row.ondragstart=e=>{e.dataTransfer.setData('application/x-noah-reorder',String(i));e.dataTransfer.effectAllowed='move';};row.ondragover=e=>{if(e.dataTransfer.types.includes('application/x-noah-reorder')){e.preventDefault();row.classList.add('reorder-target');}};row.ondragleave=()=>row.classList.remove('reorder-target');row.ondrop=e=>{row.classList.remove('reorder-target');const val=e.dataTransfer.getData('application/x-noah-reorder');if(!val)return;e.preventDefault();e.stopPropagation();const n=Number(val);if(Number.isInteger(n)&&n>=0&&n<state.files.length)moveFile(n,i);};$('fileList').append(row);});
 $('fileHeader').hidden=!state.files.length;$('workDrop').hidden=Boolean(state.files.length);$('fileHeading').textContent=state.files.length+(state.files.length===1?' file selected':' files selected');$('addMore').disabled=state.busy;$('replaceFiles').disabled=state.busy;
 const assessment=currentAssessment();$('runTool').disabled=state.busy||!assessment.canRun;$('clearFiles').disabled=state.busy||!state.files.length;$('cancelJob').hidden=!state.busy;$('replaceInput').disabled=state.busy;
 const messages={different:'The selected tool needs a different input format. Your files have been kept; replace them to continue.',mismatch:'The file content does not match its filename or is unknown. Replace it with a valid file; generic file tools are still available.',unverified:'The format check did not complete. Replace the file or use a generic file tool.',checking:'Checking file signatures before enabling this tool.'};
 const questionable=state.inspectionState==='ready'&&state.info.some((d,i)=>d.format==='unknown'||!d.format||!state.files[i]);
 const msg=state.tool?messages[assessment.code]:questionable?'Some file formats could not be identified. Only general file tools will be suggested for unsupported files.':null;$('compatibilityNotice').hidden=!msg;$('compatibilityNotice').dataset.status=assessment.code;$('compatibilityText').textContent=msg||'';$('replaceFiles').disabled=state.busy;
 renderFinder();
}
async function inspectFiles(){
 const rev=state.revision,files=[...state.files];state.inspectionState='pending';const job=startWorker({kind:'inspect',files},{timeout:15000});state.inspection=job;
 try{const info=await job.promise;if(rev!==state.revision||state.inspection!==job)return;state.info=info;state.inspectionState='ready';renderFiles();await showPreview(rev);}
 catch(e){if(rev===state.revision&&state.inspection===job&&!state.busy){state.inspectionState='failed';showError('Format check did not complete: '+e.message);renderFiles();}}
 finally{if(state.inspection===job)state.inspection=null;}
}
async function showPreview(rev=state.revision){resetPreview();if(!state.files.length||!state.info[0]?.width||!currentAssessment().canRun||!native(state.tool)||!['Images','Applications'].includes(state.tool.cat))return;const f=state.files[0];const job=startWorker({kind:'thumbnail',file:f},{timeout:15000});state.thumbnail=job;try{const o=await job.promise;if(rev!==state.revision||state.busy||state.thumbnail!==job)return;state.previewUrl=URL.createObjectURL(o.blob);state.previewMeta={...state.info[0],width:o.sourceWidth||state.info[0].width,height:o.sourceHeight||state.info[0].height};const preview=$('previewBox'),stage=el('div','crop-stage'),im=el('img');im.src=state.previewUrl;im.alt='Sanitized input image preview';stage.append(im);if(state.tool.id==='image-crop'){const mask=el('span','crop-overlay');mask.id='cropOverlay';stage.append(mask);stage.classList.add('crop-interactive');let origin=null;const pos=e=>{const r=stage.getBoundingClientRect();return {x:Math.max(0,Math.min(state.previewMeta.width,Math.round((e.clientX-r.left)/r.width*state.previewMeta.width))),y:Math.max(0,Math.min(state.previewMeta.height,Math.round((e.clientY-r.top)/r.height*state.previewMeta.height)))};};stage.onpointerdown=e=>{if(state.busy||e.button!==0)return;origin=pos(e);stage.setPointerCapture(e.pointerId);};stage.onpointermove=e=>{if(!origin||state.busy)return;const end=pos(e),x=Math.min(origin.x,end.x),y=Math.min(origin.y,end.y),w=Math.abs(origin.x-end.x),h=Math.abs(origin.y-end.y);if(w&&h){for(const [k,v] of Object.entries({x,y,width:w,height:h}))$('settings').querySelector('[data-setting="'+k+'"]').value=v;updateCrop();}};stage.onpointerup=stage.onpointercancel=()=>{origin=null;};}preview.replaceChildren(el('strong','','Input preview'),stage,el('p','','Original: '+state.previewMeta.width+' × '+state.previewMeta.height+' · '+prettySize(f.size)));preview.hidden=false;updateCrop();}catch{}finally{if(state.thumbnail===job)state.thumbnail=null;}}
function updateCrop(){const box=$('cropOverlay'),info=state.previewMeta;if(!box||!info)return;const val=k=>Number($('settings').querySelector('[data-setting="'+k+'"]')?.value||0);const x=val('x'),y=val('y'),w=val('width'),h=val('height');box.hidden=!(x>=0&&y>=0&&w>0&&h>0&&x+w<=info.width&&y+h<=info.height);if(!box.hidden){box.style.left=(x/info.width*100)+'%';box.style.top=(y/info.height*100)+'%';box.style.width=(w/info.width*100)+'%';box.style.height=(h/info.height*100)+'%';}}
function quickStart(files){if(!files.length)return;try{checkFiles(files);openTool(null,files,true);}catch(e){openTool(null,[],true);showError(e.message);}}
bindDrop($('quickDrop'),$('quickInput'),quickStart);$('quickBrowse').addEventListener('click',e=>{e.stopPropagation();$('quickInput').click();});bindDrop($('workDrop'),$('workInput'),addFiles);

$('clearFiles').onclick=()=>{changeFiles([]);showError('');};
function closeWork(){if(state.busy){state.active?.cancel();return;}$('workDialog').close();}$('closeWork').onclick=closeWork;$('workDialog').addEventListener('cancel',e=>{if(state.busy){e.preventDefault();state.active?.cancel();}});$('workDialog').addEventListener('close',()=>{state.revision++;state.inspection?.cancel();state.inspection=null;cleanResults();resetPreview();state.files=[];state.info=[];state.inspectionState='idle';state.tool=null;});
function settings(){const s=Object.create(null);for(const input of $('settings').querySelectorAll('[data-setting]')){if(!input.checkValidity())throw Error('Enter valid values for all options.');s[input.dataset.setting]=input.value;}return checkSettings(state.tool,s);}
function progress(value,message){$('progressBox').hidden=false;$('progressBar').value=Math.max(0,Math.min(100,Number(value)*100||0));$('progressText').textContent=String(message).slice(0,200);}
function url(blob){const u=URL.createObjectURL(blob);state.urls.push(u);return u;}
function setBusy(busy){state.busy=busy;$('workInput').disabled=busy;for(const i of $('settings').querySelectorAll('input,select'))i.disabled=busy;$('runTool').textContent=busy?'Processing…':actionLabel(state.tool);$('closeWork').setAttribute('aria-label',busy?'Cancel operation':'Close tool');renderFiles();}
function saveLink(o){const a=el('a','','Download ↓');a.href=url(new Blob([o.blob],{type:'application/octet-stream'}));a.download=o.name;a.rel='noopener noreferrer';return a;}
function showResults(items){const out=namesUnique(checkOutputs(items));state.results=out;const box=$('results');box.replaceChildren(el('h3','',out.length+' result'+(out.length!==1?'s':'')+' ready'));for(const o of out){const row=el('div','result-row');if(o.width&&o.height&&['image/jpeg','image/png','image/webp'].includes(o.blob.type)){const im=el('img');im.src=url(o.blob);im.alt='Converted image preview';row.append(im);}const body=el('div','filename',o.name);body.append(el('div','file-size',o.note||prettySize(o.blob.size)));row.append(body,saveLink(o));box.append(row);}if(out.length>1){const b=el('button','secondary','Download all as ZIP ↓');b.onclick=async()=>{if(state.busy)return;b.disabled=true;state.active=startWorker({kind:'zip',items:out});setBusy(true);progress(0.1,'Packaging results');try{const o=await state.active.promise;const a=saveLink(o);document.body.append(a);a.click();a.remove();progress(1,'Archive ready.');}catch(e){showError(e.message);}finally{state.active=null;setBusy(false);b.disabled=false;}};box.append(b);}}
$('cancelJob').onclick=()=>state.active?.cancel();
$('runTool').onclick=async()=>{if(state.busy||!currentAssessment().canRun)return;showError('');cleanResults();let s;try{checkFiles(state.files);if(!compatible(state.tool,state.files))throw Error('Selected files are incompatible.');s=settings();}catch(e){showError(e.message);return;}state.revision++;state.inspection?.cancel();state.inspection=null;if(state.inspectionState==='pending')state.inspectionState='idle';state.thumbnail?.cancel();state.thumbnail=null;setBusy(true);progress(.01,'Validating selected files');try{state.active=startWorker({kind:'process',tool:state.tool.id,files:[...state.files],settings:s},{onProgress:progress});const results=await state.active.promise;if(!results.length)throw Error('No output files were generated.');showResults(results);progress(1,'Complete — download your results below.');}catch(e){progress(0,'Processing stopped.');showError(e.message);}finally{state.active=null;setBusy(false);if(state.inspectionState==='idle'&&state.files.length)inspectFiles();}};
const config=window.NOAH_CONFIG||{};let repo=typeof config.repository==='string'?config.repository.replace(/\/$/,''):'';if(!repo&&location.hostname.endsWith('.github.io')){const owner=location.hostname.split('.')[0],project=location.pathname.split('/').filter(Boolean)[0]||owner+'.github.io';repo='https://github.com/'+owner+'/'+project;}if(repo&&!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(repo))repo='';const email=typeof config.contactEmail==='string'&&/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/.test(config.contactEmail.trim())?config.contactEmail.trim():'';
if(repo){$('sourceLink').href=repo;$('sourceLink').target='_blank';$('sourceLink').rel='noopener noreferrer';$('issuesLink').href=repo+'/issues/new';$('issuesLink').target='_blank';$('issuesLink').rel='noopener noreferrer';}else{$('sourceLink').href='LICENSE';$('issuesLink').onclick=e=>{e.preventDefault();$('contactTopic').value='Feature suggestion';openContact();};}
function openContact(){$('contactNote').textContent=email?'Your email app will open with the message.':repo?'Feedback opens a PUBLIC GitHub issue. Do not include private files, personal details, or security exploit details. See SECURITY.md for private reporting.':'No public contact destination is configured yet. Copy your message to share it with the project owner.';$('contactSubmit').textContent=email?'Open email app':repo?'Open GitHub issue':'Copy message';$('contactStatus').textContent='';$('contactDialog').showModal();}
$('contactBtn').onclick=openContact;$('closeContact').onclick=()=>$('contactDialog').close();$('contactForm').onsubmit=async e=>{e.preventDefault();const topic=$('contactTopic').value,body=$('contactMessage').value.slice(0,2000);if(email){location.href='mailto:'+encodeURIComponent(email)+'?subject='+encodeURIComponent('NOAH Tools: '+topic)+'&body='+encodeURIComponent(body);$('contactStatus').textContent='Your email app has been requested.';}else if(repo){window.open(repo+'/issues/new?title='+encodeURIComponent(topic)+'&body='+encodeURIComponent(body),'_blank','noopener,noreferrer');$('contactStatus').textContent='Review and submit your public issue on GitHub.';}else{try{await navigator.clipboard.writeText(topic+'\n\n'+body);$('contactStatus').textContent='Copied. Your message has not been sent.';}catch{$('contactStatus').textContent='Copy the message manually. Nothing has been sent.';}}};
// Disable legacy caching to prevent stale vulnerable modules from persisting.
if('serviceWorker'in navigator)navigator.serviceWorker.getRegistrations().then(regs=>Promise.all(regs.filter(r=>r.scope===new URL('./',location.href).href).map(async r=>{await r.unregister();if('caches'in window)await caches.delete('noah-v1.0.0');}))).catch(()=>{});
