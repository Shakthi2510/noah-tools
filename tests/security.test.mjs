import test from 'node:test';
import assert from 'node:assert/strict';
import {LIMITS,checkFiles,checkOutputs,checkSettings,safeArchivePath,safeFilename,inspectRaster,validateInput,detectFormat,readStrictText,safeCSVCell,assertJsonBudget} from '../security.js';
import {parseSafeXML} from '../safe-xml.js';
import {openZip,createZip,parseCSV,jsonCSV,parsePages,gzipFile} from '../engines.js';
import {processNative} from '../process.js';
import {tools} from '../catalog.js';
import {startWorker} from '../worker-client.js';
import {Worker} from 'node:worker_threads';
const file=(data,name)=>new File([data],name);
const get=id=>tools.find(x=>x.id===id);
function png(w,h){const a=new Uint8Array(24),v=new DataView(a.buffer);a.set([137,80,78,71,13,10,26,10]);v.setUint32(8,13);a.set([73,72,68,82],12);v.setUint32(16,w);v.setUint32(20,h);return a;}
test('valid raster header only',()=>assert.deepEqual(inspectRaster(png(300,400)),{format:'png',width:300,height:400}));
test('oversized PNG rejected before decode',()=>assert.throws(()=>inspectRaster(png(100000,100000))));
test('zero dimensions rejected',()=>assert.throws(()=>inspectRaster(png(0,50))));
test('SVG cannot masquerade as raster',()=>assert.throws(()=>inspectRaster(new TextEncoder().encode('<svg><script>alert(1)</script></svg>'))));
test('renamed PNG rejected before decoder',async()=>assert.rejects(()=>validateInput(get('image-convert'),file(png(300,400),'fake.jpg')),/does not match/));
test('signature detection uses content rather than extension',async()=>assert.equal(await detectFormat(file(png(300,400),'fake.zip')),'png'));
test('invalid ZIP magic rejected',async()=>assert.rejects(()=>validateInput(get('zip-extract'),file('not archive','fake.zip'))));
test('invalid UTF-8 rejected',async()=>assert.rejects(()=>readStrictText(file(new Uint8Array([255,254]),'bad.txt'))));
test('binary NUL rejected as text',async()=>assert.rejects(()=>readStrictText(file('hello\0','a.txt'))));
test('text input budget',async()=>assert.rejects(()=>readStrictText(file(new Uint8Array(LIMITS.textBytes+1),'a.txt'))));
test('file count budget',()=>assert.throws(()=>checkFiles(Array.from({length:21},()=>file('a','a.txt')))));
test('file size budget',()=>assert.throws(()=>checkFiles([file(new Uint8Array(LIMITS.fileBytes+1),'a.txt')])));
test('cumulative file size budget',()=>{const f=file(new Uint8Array(LIMITS.fileBytes),'a.txt');assert.throws(()=>checkFiles([f,f,f]));});
test('output budget',()=>{const blob=new Blob([new Uint8Array(LIMITS.fileBytes)]);assert.throws(()=>checkOutputs([{name:'a',blob},{name:'b',blob},{name:'c',blob}]));});
test('output count budget',()=>assert.throws(()=>checkOutputs(Array.from({length:201},()=>({name:'a',blob:new Blob()})))));
test('invalid setting enum and giant numbers rejected',()=>{assert.throws(()=>checkSettings(get('image-convert'),{format:'javascript:'}));assert.throws(()=>checkSettings(get('image-resize'),{width:1e9}));assert.throws(()=>checkSettings(get('application-photo'),{width:'NaN'}));});
test('reserved file names and deceptive characters made safe',()=>{assert.equal(safeFilename('CON.txt'),'file_CON.txt');assert.equal(safeFilename('../hello\u202egnp.exe'),'hello_gnp.exe');assert.equal(safeFilename('abc. '),'abc');});
for(const n of ['../file','a/../../x','/etc/passwd','C:/x','C:\\x','a\\b','a//b','a/./b','a/../b','a/','a. /b','a\0b','a\u202eb']){
 test('archive path policy '+JSON.stringify(n),()=>assert.equal(safeArchivePath(n),n==='a/'));
}
test('safe CSV protects spreadsheet formulas',()=>{for(const s of ['=SUM(A1:A2)','+1','-2','@cmd',' \t=1','\tvalue','\rvalue'])assert.ok(safeCSVCell(s).startsWith("'"));assert.equal(safeCSVCell('normal'),'normal');assert.match(jsonCSV('[{"x":"=1+1"}]'),/'=1\+1/);});
test('JSON depth and tokens bounded',()=>{assert.throws(()=>assertJsonBudget('['.repeat(65)+']'.repeat(65)));assert.throws(()=>assertJsonBudget('['+'0,'.repeat(200001)+'0]'));});
test('CSV cell explosion stopped',()=>assert.throws(()=>parseCSV('x,'.repeat(LIMITS.csvCells+1))));
test('page duplication budget',()=>assert.throws(()=>parsePages('1-100,1',100)));
test('XML namespace and built-in entities',()=>{const d=parseSafeXML('<?xml version="1.0"?><a xmlns:x="urn:x"><x:b attr="1">&amp;&#x41; தமிழ்</x:b></a>');const b=d.getElementsByTagNameNS('urn:x','b')[0];assert.equal(b.textContent,'&A தமிழ்');assert.equal(b.getAttribute('attr'),'1');});
for(const xml of ['<!DOCTYPE x SYSTEM "https://example.invalid/a"><x/>','<!DOCTYPE x [<!ENTITY a "abc">]><x>&a;</x>','<x>&custom;</x>','<x><y></x>','<x/><y/>','<x a="1" a="2"/>','<x:foo/>','<x><?danger a?></x>','<x a="<x"/>','<x>&#0;</x>','<x>'.repeat(50)+'</x>'.repeat(50)])test('XML rejection '+xml.slice(0,45),()=>assert.throws(()=>parseSafeXML(xml)));
const fixture=async()=>new Uint8Array(await (await createZip([{name:'a.txt',blob:new Blob(['hello world'])}],false)).arrayBuffer());
test('ZIP invalid CRC rejected',async()=>{const a=await fixture();a[35]^=255;await assert.rejects(()=>openZip(file(a,'a.zip')));});
test('ZIP local-central mismatch rejected',async()=>{const a=await fixture();new DataView(a.buffer).setUint32(18,1,true);await assert.rejects(()=>openZip(file(a,'a.zip')));});
test('ZIP symlink rejected',async()=>{const a=await fixture(),v=new DataView(a.buffer),cd=v.getUint32(a.length-6,true);v.setUint32(cd+38,0xa0000000,true);await assert.rejects(()=>openZip(file(a,'a.zip')),/symbolic/);});
test('ZIP expansion budget rejected before inflate',async()=>{const a=await fixture(),v=new DataView(a.buffer),cd=v.getUint32(a.length-6,true);v.setUint32(cd+24,0xffffffff,true);await assert.rejects(()=>openZip(file(a,'a.zip')),/expansion/);});
test('ZIP traversal entry rejected',async()=>{const a=await fixture(),v=new DataView(a.buffer),cd=v.getUint32(a.length-6,true);a.set(new TextEncoder().encode('../xx'),30);a.set(new TextEncoder().encode('../xx'),cd+46);await assert.rejects(()=>openZip(file(a,'a.zip')),/Unsafe/);});
test('ZIP encrypted flag rejected',async()=>{const a=await fixture(),v=new DataView(a.buffer),cd=v.getUint32(a.length-6,true);v.setUint16(cd+8,1,true);await assert.rejects(()=>openZip(file(a,'a.zip')));});
test('oversized GZIP expansion rejected',async()=>{const g=await gzipFile(file('0'.repeat(500000),'a.txt'));await assert.rejects(()=>gzipFile(file(g.blob,'a.gz'),true),/safety limit/);});
test('experimental engines fail closed',async()=>assert.rejects(()=>processNative('pdf-merge',[file('%PDF-1.4','a.pdf')],{},()=>{}),/not enabled/));
test('unknown tool IDs fail closed',async()=>assert.rejects(()=>processNative('__proto__',[file('hello','a.txt')],{},()=>{})));
test('actual CSV to XLSX then XLSX to CSV',async()=>{const f=file('a,b\nhello,தமிழ்\n=1,2','a.csv');const [x]=await processNative('csv-excel',[f],{});const [csv]=await processNative('excel-csv',[file(x.blob,x.name)],{});assert.equal(await csv.blob.text(),"a,b\r\nhello,தமிழ்\r\n'=1,2");});
test('actual DOCX roundtrip with escaped text',async()=>{const [x]=await processNative('text-docx',[file('Hello <world> & தமிழ்','a.txt')],{});const [txt]=await processNative('docx-text',[file(x.blob,x.name)],{});assert.equal(await txt.blob.text(),'Hello <world> & தமிழ்');});
test('generate and trim PCM WAV without decoding compressed audio',async()=>{const a=new Uint8Array(44+16000),v=new DataView(a.buffer);const s=(p,t)=>a.set(new TextEncoder().encode(t),p);s(0,'RIFF');v.setUint32(4,a.length-8,true);s(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,16000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);s(36,'data');v.setUint32(40,16000,true);const [o]=await processNative('audio-wav',[file(a,'a.wav')],{start:0,end:.25});assert.equal(o.blob.size,4044);});
// 100 independent malformed/truncated archive specimens; deterministic, non-destructive.
for(let i=0;i<100;i++){test('malformed ZIP fuzz case '+String(i+1).padStart(3,'0'),async()=>{const seed=(i*2654435761)>>>0;let x=seed;const a=new Uint8Array(1+i);for(let j=0;j<a.length;j++){x=(Math.imul(x,1664525)+1013904223)>>>0;a[j]=x>>>24;}if(a.length>=4)a.set([80,75,3,4]);await assert.rejects(()=>openZip(file(a,'fuzz.zip')));});}
class NodeWorkerAdapter{
 constructor(){this.worker=new Worker(new URL('./worker-node-adapter.mjs',import.meta.url));this.worker.on('message',data=>this.onmessage?.({data}));this.worker.on('error',error=>this.onerror?.({preventDefault(){},error}));}
 postMessage(v){this.worker.postMessage({...v,testFileNames:v.files?.map(f=>f.name)});}
 terminate(){this.worker.terminate();}
}
test('worker pipeline completes actual conversion',async()=>{const job=startWorker({kind:'process',tool:'csv-json',files:[file('a,b\n1,2','data.csv')],settings:{}},{WorkerClass:NodeWorkerAdapter,timeout:10000});const results=await job.promise;assert.deepEqual(JSON.parse(await results[0].blob.text()),[{a:'1',b:'2'}]);});
test('worker cancellation rejects and terminates',async()=>{const job=startWorker({kind:'process',tool:'hash',files:[file('hello','a.txt')],settings:{}},{WorkerClass:NodeWorkerAdapter});job.cancel();await assert.rejects(()=>job.promise,/cancelled/);});
test('worker watchdog rejects and terminates stalled worker',async()=>{let terminated=false;class Stalled{postMessage(){}terminate(){terminated=true;}}const job=startWorker({},{WorkerClass:Stalled,timeout:20});await assert.rejects(()=>job.promise,/time limit/);assert.equal(terminated,true);});
// Mutate a valid ZIP payload at different byte positions; the directory is genuine.
for(let i=0;i<24;i++){test('valid ZIP payload corruption '+(i+1),async()=>{const zip=await createZip([{name:'a.txt',blob:new Blob(['abcdefghijklmnopqrstuvwxyz0123456789'])}],false);const a=new Uint8Array(await zip.arrayBuffer());a[35+i]^=1;await assert.rejects(()=>openZip(file(a,'corrupt.zip')),/corrupt/);});}
test('duplicate case-insensitive internal paths are rejected',async()=>{const z=await createZip([{name:'A.txt',blob:new Blob(['a'])},{name:'a.txt',blob:new Blob(['b'])}],false,true);await assert.rejects(()=>openZip(file(z,'duplicate.zip')),/duplicate/);});
test('unsafe internal ZIP paths rejected by writer',async()=>assert.rejects(()=>createZip([{name:'../a.txt',blob:new Blob(['a'])}],false,true),/Unsafe/));
test('prototype-shaped CSV header remains data only',async()=>{const [o]=await processNative('csv-json',[file('__proto__,constructor\na,b','safe.csv')],{});const val=JSON.parse(await o.blob.text());assert.equal(Object.hasOwn(val[0],'__proto__'),true);assert.equal(val[0].__proto__,'a');assert.equal({}.a,undefined);});
test('release policy blocks inline scripts and remote connections',async()=>{const {readFile}=await import('node:fs/promises');const html=await readFile(new URL('../index.html',import.meta.url),'utf8');assert.match(html,/script-src 'self'/);assert.match(html,/connect-src 'none'/);assert.doesNotMatch(html,/unsafe-inline|unsafe-eval|<script[^>]*>\s*[^<\s]/i);});
test('public native application has no package dependencies and avoids DOM HTML injection',async()=>{const {readFile}=await import('node:fs/promises');const pkg=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));assert.equal(Object.keys(pkg.dependencies||{}).length,0);const app=await readFile(new URL('../app.js',import.meta.url),'utf8');assert.doesNotMatch(app,/\.innerHTML\s*=|\.outerHTML\s*=|\beval\s*\(|new Function\s*\(/);});
