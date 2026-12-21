import {setTimeout as sleep} from 'node:timers/promises';

export function createFeedRequest(request=fetch,wait=sleep){
 let arxivQueue=Promise.resolve();
 async function read(url,arxiv){
  let delay=arxiv?3100:0;
  for(let attempt=0;attempt<3;attempt++){
   if(delay)await wait(delay);
   delay=Math.max(arxiv?3100:0,2000*2**attempt);
   let response;
   try{
    response=await request(url,{headers:{'User-Agent':'whateveriwant-research/1.0 (https://github.com/ttzero25/whateveriwant)'},signal:AbortSignal.timeout(25000)});
    if(response.ok)return await response.text();
   }catch(error){
    if(attempt===2)throw error;
    continue;
   }
   await response.body?.cancel();
   const retry=response.headers.get('Retry-After');
   if(retry){
    const milliseconds=/^\d+$/.test(retry)?Number(retry)*1000:Date.parse(retry)-Date.now();
    if(Number.isFinite(milliseconds))delay=Math.max(delay,milliseconds);
   }
   if(attempt===2||delay>60000||![408,429,500,502,503,504].includes(response.status))throw Error(`HTTP ${response.status}`);
  }
 }
 return url=>{
  if(new URL(url).hostname!=='export.arxiv.org')return read(url,false);
  const next=arxivQueue.then(()=>read(url,true));
  arxivQueue=next.catch(()=>{});
  return next;
 };
}
