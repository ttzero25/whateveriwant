import {execFileSync} from 'node:child_process';

export function bookmarkHistory(root){
 const files=['research','conferences','robotics-security','robotics-conferences','network-security','network-conferences'];
 const history=new Map();
 const git=(args,input)=>execFileSync('git',args,{cwd:root,input,maxBuffer:64*1024*1024});
 const objects=git(['rev-list','--objects','--until=2026-12-21T23:59:59+09:00','HEAD','--',...files.map(file=>`data/${file}.json`)])
  .toString().split('\n').filter(line=>line.endsWith('.json'));
 for(let start=0;start<objects.length;start+=32){
  const batch=objects.slice(start,start+32);
  const bytes=git(['cat-file','--batch'],batch.map(line=>line.split(' ')[0]+'\n').join(''));
  let offset=0;
  for(const line of batch){
   const end=bytes.indexOf(10,offset),size=Number(bytes.toString('ascii',offset,end).split(' ')[2]);
   const data=JSON.parse(bytes.toString('utf8',end+1,end+1+size));
   offset=end+size+2;
   const watch=line.includes('robotics-')?'robotics-feed':line.includes('network-')?'network-feed':'ai-feed';
   const groups=Array.isArray(data)?data:[data];
   for(const group of groups){
    const sources=new Map(group.sources?.map(source=>[source.id,source.name]));
    for(const item of group.items||[]){
     const source=item.venue||group.id||item.source;
     const id=item.id?'conference:'+item.id:'news:'+item.url;
     if(!history.has(id))history.set(id,[item.title,group.name||sources.get(source)||source,source,item.date||item.year||group.year,watch,item.id?item.url:undefined]);
    }
   }
  }
 }
 return Object.fromEntries(history);
}
