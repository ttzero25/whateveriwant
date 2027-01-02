import {spawnSync} from 'node:child_process';
import {mkdir} from 'node:fs/promises';

const base=process.argv[2]||'http://127.0.0.1:4173/';
const response=await fetch(new URL('documents.json',base),{signal:AbortSignal.timeout(5000)});
if(!response.ok)throw Error('Start the built site with npm run preview');
await response.body.cancel();
await mkdir('.preview',{recursive:true});
const checks=['home','daily-updates','security-news','robotics','os','expansion','ai-menu','agents','bookmarks','projects','personal','research','research-summaries','robotics-archive','preview','network','cs','security'];
const failures=[];
for(const check of checks){
 console.log(`Checking ${check}…`);
 const result=spawnSync(process.execPath,[`scripts/check-${check}.mjs`,base],{stdio:'inherit'});
 if(result.status!==0)failures.push(check);
}
console.log(`${checks.length-failures.length}/${checks.length} browser checks passed`);
if(failures.length)throw Error(`Failed: ${failures.join(', ')}`);
