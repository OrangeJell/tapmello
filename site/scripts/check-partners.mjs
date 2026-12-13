// Check the published embed URLs only. HEAD never downloads game bundles.
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {appendFile, writeFile} from 'node:fs/promises';
import {catalogueFor} from '../src/discovery.mjs';
const queue = catalogueFor('en').games.filter(g=>g.provider);
const file = process.argv[2] || 'partner-health.ndjson';
await writeFile(file,'',{flag:'wx'});
async function worker(){
  while(queue.length){
    const {id,url}=queue.shift();
    const {stdout}=await promisify(execFile)('curl',['-sI','--max-time','9','-o','/dev/null','-w','%{http_code} %{time_total}',url]).catch(()=>({stdout:'000 0'}));
    const [status,seconds]=stdout.split(' ').map(Number);
    const result={id,status,seconds};
    if(status!==200 && status!==429){
      const retry=await promisify(execFile)('curl',['-sL','--max-redirs','3','--max-time','8',
        '--max-filesize','1500000','-o','/dev/null','-w','%{http_code}',url]).catch(()=>({stdout:'000'}));
      result.get=Number(retry.stdout);
    }
    await appendFile(file,JSON.stringify(result)+'\n');
    if(status===429 || result.get===429) {
      queue.length=0;
      process.exitCode=1;
    }
    await new Promise(resolve=>setTimeout(resolve,400));
  }
}
await Promise.all(Array.from({length:4},worker));
