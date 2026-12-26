import {parentPort} from 'node:worker_threads';
globalThis.self=globalThis;
self.postMessage=v=>parentPort.postMessage(v);
// Node worker_threads serializes File as Blob, unlike browser structured clone;
// restore metadata only in this test adapter.
await import('../worker.js');
parentPort.on('message',data=>{if(data.files)data.files=data.files.map((f,i)=>f instanceof File?f:new File([f],data.testFileNames?.[i]||'data.csv'));self.onmessage({data});});
