import fs from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {aiPapers,attachSummaries,draftKorean} from './research-summaries.mjs';

const {values}=parseArgs({options:{model:{type:'string'},limit:{type:'string',default:'20'}}});
const limit=Number(values.limit);
if(!Number.isInteger(limit)||limit<1||limit>500)throw Error('Choose --limit between 1 and 500');
const read=async name=>JSON.parse(await fs.readFile(new URL(`../data/${name}.json`,import.meta.url),'utf8'));
const data=await read('research');
data.conferences=await read('conferences');
const featured=new Set((await read('ai-papers')).map(paper=>`https://arxiv.org/abs/${paper.arxiv}`));
const missing=aiPapers(await attachSummaries(data)).filter(item=>!item.tldr.ko&&!featured.has(item.url));
if(!missing.length){console.log('No missing Korean summaries.');process.exit(0);}
const model=values.model;
if(model){
 const response=await fetch('http://127.0.0.1:11434/api/tags',{redirect:'error',signal:AbortSignal.timeout(5000)});
 const {models}=await response.json();
 if(!models.some(entry=>entry.name===model&&!entry.remote_host&&!entry.remote_model&&!/cloud/i.test(model)))throw Error('Specify the exact name of an installed local Ollama model');
}
const drafts={};
let generated=0;
for(const item of missing.slice(0,limit)){
 const key=item.id||item.url;
 const draft={title:item.title,en:item.excerpt||'',ko:'',basis:item.excerpt?'excerpt':'title'};
 if(item.date)draft.source_date=item.date;
 if(model){
  try{draft.ko=await draftKorean(item,model);generated++;}
  catch(error){console.warn(`${key}: ${error.message}`);process.exitCode=1;}
 }
 drafts[key]=draft;
}
const output=`.preview/summary-drafts-${Date.now()}.json`;
await fs.mkdir('.preview',{recursive:true});
await fs.writeFile(output,JSON.stringify(drafts,null,2)+'\n',{flag:'wx'});
console.log(`${missing.length} missing; ${Object.keys(drafts).length} queued; ${generated} generated. Review ${output} before publication.`);
