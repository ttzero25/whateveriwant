import {aiPaperTags} from './ai-topics.js';
import {filterUnified} from './robotics-archive.js';

const commonWords=new Set('the and for with from via into that how are can has have its their this you what when not all using based towards toward without between through under over beyond new first study analysis approach framework method methods model models system systems learning data large language neural deep survey review evaluation'.split(' '));
const generalTopics=new Set(['ai','security','ml','evaluation']);

function features(entry){
 const title=entry.title.toLowerCase().replace(/\bllms\b/g,'llm');
 const words=new Set((title.match(/[\p{L}\p{N}]+/gu)||[]).filter(word=>word.length>=3&&!commonWords.has(word)&&!/^[0-9]+$/.test(word)));
 const tags=new Set([...entry.tags,...aiPaperTags(entry.title)]);
 tags.delete('research');
 return {tags,words};
}

export function paperKeys(entry){
 const keys=entry.entry_id?[entry.entry_id]:[];
 if(entry.title)keys.push('title:'+entry.title.toLowerCase().replace(/\s+/g,' ').trim());
 const arxiv=(entry.url||entry.entry_id.slice(5)).match(/^https:\/\/arxiv\.org\/abs\/(\d{4}\.\d+)(?:v\d+)?(?:[?#].*)?$/i);
 if(arxiv)keys.push('arxiv:'+arxiv[1]);
 return keys;
}

function increment(counts,keys){
 for(const key of keys)counts.set(key,(counts.get(key)||0)+1);
}

export function recommendPapers(saved,catalog){
 const topics=new Map(),terms=new Map(),seen=new Set(saved.flatMap(paperKeys));
 for(const entry of saved){
  if(!entry.title)continue;
  const {tags,words}=features(entry);
  increment(topics,tags);
  increment(terms,words);
 }
 if(!topics.size&&!terms.size)return [];
 const papers=filterUnified(catalog,{kind:'papers'});
 const ranked=[];
 for(const paper of papers){
  const keys=paperKeys(paper);
  if(keys.some(key=>seen.has(key)))continue;
  const {tags,words}=features(paper);
  const matches=[];
  for(const tag of tags){
   if(topics.has(tag))matches.push({tag,weight:Math.sqrt(topics.get(tag))*(generalTopics.has(tag)?1:4)});
  }
  for(const word of words){
   if(terms.has(word)&&!tags.has(word))matches.push({word,weight:3*Math.sqrt(terms.get(word))});
  }
  if(!matches.length)continue;
  matches.sort((left,right)=>right.weight-left.weight);
  const score=matches.reduce((sum,match)=>sum+match.weight,0);
  const topic=matches.find(match=>match.tag),term=matches.find(match=>match.word);
  ranked.push({paper,keys,score,reasons:topic&&term?[topic,term]:matches.slice(0,2)});
 }
 ranked.sort((left,right)=>right.score-left.score||right.paper.year-left.paper.year||(right.paper.date||'').localeCompare(left.paper.date||'')||left.paper.entry_id.localeCompare(right.paper.entry_id));
 return ranked.filter(({keys})=>{
  if(keys.some(key=>seen.has(key)))return false;
  for(const key of keys)seen.add(key);
  return true;
 });
}
