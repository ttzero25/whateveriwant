import {excerpt} from './research-summaries.mjs';
import {load} from 'cheerio';
import {arxivFields,aiPaperTags,agentProjectPatterns,secureAgentProjectPatterns,isOffensiveProjectTitle,mlProjectPatterns,isGeneralProjectSource} from '../web/ai-topics.js';
const categories=Object.keys(arxivFields);
const agentProjectTopics=Object.values(agentProjectPatterns);
const secureAgentTopics=Object.values(secureAgentProjectPatterns);
const mlProjectTopics=Object.values(mlProjectPatterns);
export const sources=[
 {id:'openai',name:'OpenAI',url:'https://openai.com/news/rss.xml',home:'https://openai.com/news/'},
 {id:'anthropic',name:'Anthropic',url:'https://www.anthropic.com/research',urls:['https://www.anthropic.com/research','https://www.anthropic.com/news'],home:'https://www.anthropic.com/news'},
 {id:'arxiv',name:'arXiv',url:'https://rss.arxiv.org/rss/'+categories.join('+'),home:'https://arxiv.org/list/cs.AI/recent',description:[categories.join(' · ')+' 논문',categories.join(' · ')+' papers']}
];
export function selectArxivPapers(items,limit=60){
 const selected=new Set(),counts=new Map();
 const sorted=[...items].sort((left,right)=>right.published_at.localeCompare(left.published_at)||Number(right.announcement==='new')-Number(left.announcement==='new')||right.url.localeCompare(left.url));
 for(const item of sorted){
  const tags=aiPaperTags(item.title,item.category,item.excerpt);
  if(tags.length)item.tags=[...new Set([...item.tags.filter(tag=>tag!=='research'),...tags])];
  const field=item.category.split(/\s+/).find(category=>categories.includes(category))||'other';
  const buckets=[field,...item.tags.filter(tag=>['llm','rl','agents','agent-security'].includes(tag))];
  if(secureAgentTopics.some(pattern=>pattern.test(item.title)))buckets.push('secure-agent-projects');
  if(isOffensiveProjectTitle(item.title))buckets.push('offensive-agent-projects');
  else if(isGeneralProjectSource(item)){
   if(agentProjectTopics.some(pattern=>pattern.test(item.title)))buckets.push('agent-projects');
   if(mlProjectTopics.some(pattern=>pattern.test(item.title)))buckets.push('ml-projects');
  }
  if(item.tags.includes('llm')&&(item.tags.some(tag=>['security','safety','privacy'].includes(tag))||/\b(?:guardrails?|over[- ]?refusal|data leakage|instruction hierarchy|contextual integrity|judge biases?)\b/i.test(item.title)))buckets.push('llm-security');
  for(const bucket of buckets){
   const count=counts.get(bucket)||0;
   if(count>=limit)continue;
   selected.add(item);
   counts.set(bucket,count+1);
  }
 }
 return [...selected];
}
const clean=s=>s.replace(/\s+/g,' ').trim();
const security=/\b(cyber\w*|secur\w*|prompt injection|jailbreak\w*|adversarial|poison\w*|backdoor\w*|privacy|phishing|malware|vulnerabilit\w*|threat\w*|cryptograph\w*)\b/i;
const safety=/\b(safe\w*|alignment|safeguard\w*|misuse|interpretabil\w*|decept\w*|red.team|risk\w*)\b/i;
const evaluation=/\b(eval\w*|benchmark\w*|robust\w*|reliab\w*)\b/i;
export function classify(text){return [...(security.test(text)?['security']:[]),...(safety.test(text)?['safety']:[]),...(evaluation.test(text)?['evaluation']:[])];}
export function safeURL(value,source){try{const u=new URL(value,sources.find(s=>s.id===source).url);const hosts={openai:['openai.com'],anthropic:['www.anthropic.com','anthropic.com'],arxiv:['arxiv.org']};return u.protocol==='https:'&&hosts[source].includes(u.hostname)?u.href:null;}catch{return null;}}
export function parseFeed(source,text,feedURL=sources.find(s=>s.id===source).url){
 const $=load(text,{xmlMode:source!=='anthropic'}),items=[];
 function add(title,url,date,categories='',hint=''){
  const link=safeURL(url,source),time=Date.parse(source==='anthropic'&&!/^\d{4}-\d{2}-\d{2}T/.test(date)?date+' UTC':date);
  if(!title||!link||!Number.isFinite(time)||time>Date.now()+86400000)return;
  const tags=classify(title+' '+categories);
  if(source==='arxiv')for(const tag of aiPaperTags(title,categories,hint))if(!tags.includes(tag))tags.push(tag);
  if(source==='arxiv'&&(/\bcs\.CR\b/.test(categories)||/\b(prompt injection|jailbreaks?|data poisoning|backdoors?|membership inference|model extraction|cybersecurity|malware|phishing)\b/i.test(hint))&&!tags.includes('security'))tags.unshift('security');
  items.push({source,title:clean(title),url:link,published_at:new Date(time).toISOString(),category:clean(categories),channel:source==='arxiv'?'papers':source==='anthropic'?(feedURL.includes('/news')?'news':'research'):(/research/i.test(categories)?'research':'news'),date:new Date(time).toISOString().slice(0,10),date_kind:source==='arxiv'?'announced':'published',kind:source==='arxiv'?'preprint':'official',tags:tags.length?tags:['research'],excerpt:excerpt(hint)});
 }
 if(source==='anthropic'){
  $('time').each((_,element)=>{
   const date=$(element),anchor=date.closest('a[href]');
   const card=anchor.length?anchor:date.parents('article,li,div').filter((_,parent)=>{
    const row=$(parent);
    return row.find('time').length===1&&row.find('h2,h3,h4').length===1;
   }).first();
   const heading=card.find('h2,h3,h4').first();
   const link=anchor.attr('href')||heading.closest('a[href]').attr('href')||heading.find('a[href]').attr('href');
   if(!link)return;
   const title=card.find('[class*="__title"]').first().text()||heading.text()||$('a').filter((_,other)=>$(other).attr('href')===link).find('h2,h3,h4').first().text();
   const description=card.find('p').not('header p').first().text();
   add(clean(title),link,date.attr('datetime')||date.text(),card.find('[class*="__subject"],header p').first().text(),description);
  });
  if(!items.length)throw Error('No dated research publications found');
 }else{
  if(!$('rss,feed').length)throw Error('Invalid feed document');
  $('item').each((_,item)=>{
   const el=$(item),title=el.find('title').first().text(),categories=el.find('category').map((_,e)=>$(e).text()).get().join(' ');
   const hint=el.find('description').text();
   // Keep only a short original excerpt; never persist the full abstract.
   const before=items.length;
   add(title,el.find('link').text(),el.find('pubDate').text(),categories,hint);
   if(source==='arxiv'&&items.length>before)items.at(-1).announcement=el.find('arxiv\\:announce_type').text()||'unspecified';
  });
  if($('item').length&&!items.length)throw Error('No usable dated entries');
 }
 return [...new Map(items.map(item=>[item.url,item])).values()];
}
