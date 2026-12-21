import {stampCollected} from './collection-metadata.mjs';
import {load} from 'cheerio';
import {excerpt} from './research-summaries.mjs';
import fs from 'node:fs/promises';
import * as aiFeeds from './research-feeds.mjs';
import * as roboticsFeeds from './robotics-feeds.mjs';
import * as networkFeeds from './network-feeds.mjs';
import {createFeedRequest} from './feed-request.mjs';
const requestFeed=createFeedRequest();
const robotics=process.argv.includes('--robotics'),network=process.argv.includes('--network');
const {sources,parseFeed}=network?networkFeeds:robotics?roboticsFeeds:aiFeeds;
const only=process.argv.includes('--arxiv')?'arxiv':process.argv.find(arg=>arg.startsWith('--source='))?.slice(9);
if(only!==undefined&&!sources.some(source=>source.id===only))throw Error(`Unknown feed: ${only}`);
const filename=new URL(network?'../data/network-security.json':robotics?'../data/robotics-security.json':'../data/research.json',import.meta.url);
let old={items:[],sources:[]};
try{old=JSON.parse(await fs.readFile(filename,'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
const attempted_at=new Date().toISOString(),results=await Promise.allSettled(sources.map(async source=>{
 if(only&&source.id!==only)return null;
 const urls=source.urls||[source.url];
 const previous=old.sources.find(s=>s.id===source.id);
 const responses=await Promise.allSettled(urls.map(async url=>{
  return parseFeed(source.id,await requestFeed(url),url);
 }));
 const endpoints=responses.map((response,index)=>{
  const url=urls[index];
  if(response.status==='fulfilled')return {url,status:'ok',last_success:attempted_at};
  console.error(`${source.id} (${url}): ${response.reason.message}`);
  return {url,status:'error',last_success:previous?.endpoints?.find(endpoint=>endpoint.url===url)?.last_success||null};
 });
 return {items:responses.flatMap(response=>response.status==='fulfilled'?response.value:[]),endpoints};
}));
const items=[],statuses=[];
for(const [i,result] of results.entries()){
 const source=sources[i],previous=old.sources.find(s=>s.id===source.id);
 const retained=old.items.filter(item=>item.source===source.id);
 if(only&&source.id!==only){
  if(!previous)throw Error('Run a full collection before refreshing one source');
  items.push(...retained);statuses.push(previous);continue;
 }
 if(result.status==='rejected')throw result.reason;
 const {endpoints}=result.value;
 const successful=endpoints.filter(endpoint=>endpoint.status==='ok').length;
 const status=!successful?'error':successful===endpoints.length?'ok':'partial';
 const fresh=[...new Map(result.value.items.map(item=>[item.url,item])).values()];
 const needs=[];
 for(const item of fresh){
  const previousItem=retained.find(old=>old.url===item.url);
  const cached=previousItem?.title===item.title?previousItem:null;
  if(!item.excerpt&&cached?.excerpt)item.excerpt=cached.excerpt;
  if(source.id==='anthropic'&&!item.excerpt)needs.push(item);
 }
 await Promise.all(Array.from({length:3},async()=>{while(needs.length){const item=needs.shift();try{
  const r=await fetch(item.url,{signal:AbortSignal.timeout(20000)});if(!r.ok)continue;
  const $=load(await r.text());let description=$('meta[property="og:description"]').attr('content')||$('meta[name="description"]').attr('content')||'';
  if(!description||description.startsWith('Anthropic is an AI safety'))description=$('main p').map((_,e)=>$(e).text().trim()).get().find(s=>s.length>100)||'';
  item.excerpt=excerpt(description);
 }catch{ /* A missing excerpt does not discard valid publication metadata. */ }}}));
 for(const item of fresh)Object.assign(item,stampCollected(item,retained.find(old=>old.url===item.url),attempted_at));
 const merged=[...new Map([...retained,...fresh].map(item=>[item.url,item])).values()];
 // Retain previous announcements across daily RSS rollovers and outages.
 merged.sort((a,b)=>(b.published_at||b.date).localeCompare(a.published_at||a.date)||Number(b.tags.includes('security'))-Number(a.tags.includes('security'))||a.title.localeCompare(b.title));
 const saved=source.id==='arxiv'?(fresh.length?aiFeeds.selectArxivPapers(merged):retained):merged.slice(0,60);
 items.push(...saved);
 statuses.push({...source,attempted_at,last_success:successful?attempted_at:previous?.last_success||null,status,endpoints,count:saved.length});
 console.log(source.id,successful?`${fresh.length} entries fetched (${status})`:`failed; retained ${retained.length} entries`);
}
items.sort((a,b)=>(b.published_at||b.date).localeCompare(a.published_at||a.date)||a.source.localeCompare(b.source)||a.title.localeCompare(b.title));
await fs.writeFile(filename,JSON.stringify({automation_enabled:process.env.GITHUB_ACTIONS==='true'||old.automation_enabled===true,attempted_at,sources:statuses,items},null,2)+'\n');
if(statuses.every(source=>source.status==='error'))console.warn('All sources failed; showing previously saved data with failure status.');
