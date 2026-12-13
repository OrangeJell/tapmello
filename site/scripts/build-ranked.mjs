// Optional release build using the site's existing GA4 daily export.
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const dataset=process.env.TAPMELO_GA_DATASET;
if(!/^[a-z][a-z0-9-]+\.[a-zA-Z0-9_]+$/.test(dataset||'')) throw Error('Expected TAPMELO_GA_DATASET=project.dataset');
const sql=await readFile(new URL('catalogue-stats.sql',import.meta.url),'utf8');
const dir=await mkdtemp(join(tmpdir(),'tapmelo-'));
try {
  const result=execFileSync('bq',['--format=json','query','--use_legacy_sql=false','--max_rows=20000',sql.replace('PROJECT.DATASET',dataset)],{maxBuffer:16*1024*1024});
  if(!Array.isArray(JSON.parse(result))) throw Error('Missing daily totals');
  const file=join(dir,'stats.json');
  await writeFile(file,result);
  execFileSync('npm',['run','build'],{cwd:new URL('../',import.meta.url),env:{...process.env,TAPMELO_STATS:file},stdio:'inherit'});
} finally {
  await rm(dir,{recursive:true,force:true});
}
