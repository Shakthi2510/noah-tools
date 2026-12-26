import {mkdir,rm,cp,readdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve(import.meta.dirname,'..'),out=join(root,'dist');
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
const files=['index.html','styles.css','app.js','config.js','catalog.js','tool-finder.js','engines.js','process.js','spreadsheet.js','security.js','safe-xml.js','worker.js','worker-client.js','sw.js','manifest.webmanifest','icon.png','icon-192.png','icon-512.png','LICENSE','SECURITY.md','THIRD_PARTY.md','.nojekyll','_headers'];
for(const f of files)await cp(join(root,f),join(out,f));
const hashes={};for(const f of await readdir(out))hashes[f]=createHash('sha256').update(await readFile(join(out,f))).digest('hex');await writeFile(join(out,'checksums.json'),JSON.stringify(hashes,null,2));
console.log('Static release built with only allowlisted files. Experimental engines, tests, and source-only materials excluded.');
