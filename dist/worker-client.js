import {LIMITS} from './security.js?v=2.1.2';
export function startWorker(message,{onProgress=()=>{},timeout=LIMITS.jobMs,WorkerClass=globalThis.Worker}={}){
 let worker,timer,done=false,rejectPromise;
 const cleanup=()=>{clearTimeout(timer);worker?.terminate();};
 const promise=new Promise((resolve,reject)=>{rejectPromise=reject;const finish=(error,value)=>{if(done)return;done=true;cleanup();error?reject(error):resolve(value);};
 try{if(!WorkerClass)throw Error('Background workers are unavailable in this browser.');worker=new WorkerClass(new URL('./worker.js?v=2.1.2',import.meta.url),{type:'module',name:'noah-isolated-job'});worker.onmessage=({data:m})=>{if(m.type==='progress'){try{onProgress(m.value,m.message);}catch{finish(Error('Progress display failed.'));}}else if(m.type==='done')finish(null,m.result);else if(m.type==='error')finish(Error(String(m.message).slice(0,600)));};worker.onerror=e=>{e.preventDefault?.();finish(Error('Processing worker stopped unexpectedly. Try a smaller or different file.'));};worker.onmessageerror=()=>finish(Error('Invalid processing response.'));timer=setTimeout(()=>finish(Error('Operation exceeded the time limit and was stopped.')),timeout);worker.postMessage(message);}catch(e){finish(e);}});
 return {promise,cancel(){if(done)return;done=true;cleanup();rejectPromise(Error('Operation cancelled.'));}};
}
