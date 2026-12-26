import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {tools} from '../catalog.js';
import {recommendActions,outputFormats,assessTool,findTools} from '../tool-finder.js';
const input=(names,formats,inspection='ready')=>({files:names.map(name=>({name})),info:formats.map(format=>({format})),inspection});
const png=input(['photo.png'],['png']);
const ids=r=>r.map(x=>x.tool.id);
test('no files produces no misleading recommendations',()=>assert.deepEqual(recommendActions(),[]));
test('PNG suggestions present immediate JPG and WebP actions without same-format conversion',()=>{
 const a=recommendActions(png);assert.deepEqual(a.slice(0,2).map(x=>x.format),['jpg','webp']);assert.ok(a.slice(0,6).some(x=>x.tool.id==='image-compress'));assert.ok(a.slice(0,6).some(x=>x.tool.id==='image-pdf'));assert.ok(!a.some(x=>x.format==='png'));
});
test('JPG suggestions offer PNG and WebP',()=>assert.deepEqual(recommendActions(input(['photo.jpg'],['jpg'])).filter(x=>x.format).map(x=>x.format),['png','webp']));
test('mixed image types offer all native output formats',()=>assert.deepEqual(recommendActions(input(['a.png','b.jpg'],['png','jpg'])).filter(x=>x.format).map(x=>x.format),['jpg','png','webp']));
test('CSV starts with Excel and JSON conversions',()=>assert.deepEqual(ids(recommendActions(input(['file.csv'],['csv'])).slice(0,2)),['csv-excel','csv-json']));
test('ZIP starts with extraction',()=>assert.equal(recommendActions(input(['file.zip'],['zip']))[0].tool.id,'zip-extract'));
test('JSON starts with a native data tool',()=>assert.equal(recommendActions(input(['file.json'],['json']))[0].tool.id,'json-csv'));
test('PDF recommends only generic available operations, not disabled PDF tools',()=>assert.ok(recommendActions(input(['file.pdf'],['pdf'])).every(x=>x.tool.accept==='*'&&x.tool.engine==='native')));
test('mixed incompatible files recommend only generic operations',()=>assert.ok(recommendActions(input(['a.png','b.csv'],['png','csv'])).every(x=>x.tool.accept==='*')));
test('unknown content and renamed file cannot recommend specialized processing after inspection',()=>{for(const snapshot of [input(['a.png'],['unknown']),input(['a.png'],['jpg']),input(['a.png'],[],'failed')])assert.ok(recommendActions(snapshot).every(x=>x.tool.accept==='*'));});
test('pending inspection suggestions carry checking status, never run permission',()=>{const a=recommendActions(input(['a.png'],[],'pending'));assert.ok(a.some(x=>x.tool.id==='image-convert'));assert.ok(a.filter(x=>x.tool.accept!=='*').every(x=>x.status.code==='checking'&&!x.status.canRun));});
test('all recommendations map to existing native tools and real allowed output options',()=>{for(const name of ['png','jpg','jpeg','webp','gif','bmp','pdf','mp4','wav','csv','tsv','xlsx','json','zip','gz','docx','pptx','txt','md','bin']){const snapshot=input(['a.'+name],[name]);for(const a of recommendActions(snapshot)){assert.deepEqual(a.tool,tools.find(t=>t.id===a.tool.id));assert.equal(a.tool.engine,'native');assert.deepEqual(a.status,assessTool(a.tool,snapshot.files,snapshot.info,snapshot.inspection));if(a.format)assert.ok(outputFormats(a.tool).includes(a.format));}}});
test('complete catalogue remains accessible regardless of recommendations',()=>assert.equal(findTools(png).length,43));
test('guided dialog has file management, separate selection and processing panels',async()=>{const html=await readFile(new URL('../index.html',import.meta.url),'utf8');for(const id of ['fileHeader','fileHeading','addMore','replaceFiles','finderSearch','finderRecommended','finderAll','finderRecommendations','finderMore','finderSelected','finderToggle','processPanel'])assert.ok(html.includes('id="'+id+'"'));assert.ok(html.indexOf('id="fileList"')<html.indexOf('id="finderPanel"'));assert.match(html,/id="processPanel"[^>]*hidden/);});
test('guided flow starts without automatic tool selection, retains worker validation',async()=>{const app=await readFile(new URL('../app.js',import.meta.url),'utf8');assert.match(app,/openTool\(null,files,true\)/);assert.match(app,/if\(state\.busy\|\|!currentAssessment\(\)\.canRun\)return/);assert.match(app,/startWorker\(\{kind:'process'/);assert.doesNotMatch(app,/\.innerHTML\s*=|\.outerHTML\s*=|insertAdjacentHTML\s*\(/);});

test('homepage file types are actual clickable catalogue selectors',async()=>{const html=await readFile(new URL('../index.html',import.meta.url),'utf8');const app=await readFile(new URL('../app.js',import.meta.url),'utf8');for(const format of ['pdf','jpg','png','webp','csv','zip'])assert.match(html,new RegExp('<button[^>]+data-home-format="'+format+'"'));assert.match(app,/state.query=b.dataset.homeFormat/);});
