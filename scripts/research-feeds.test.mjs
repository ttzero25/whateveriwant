import test from 'node:test';
import assert from 'node:assert/strict';
import {parseFeed,classify,safeURL,selectArxivPapers} from './research-feeds.mjs';
import {aiPaperTags} from '../web/ai-topics.js';
import {createFeedRequest} from './feed-request.mjs';
import {attachSummaries,draftKorean} from './research-summaries.mjs';
test('title notes track the exact title, not a changing RSS excerpt',async()=>{
 const item={url:'https://arxiv.org/abs/2612.31278',title:'A Black-box Test for Assessing Concept Learning in LLMs',excerpt:'Updated excerpt.'};
 const {items}=await attachSummaries({items:[item,{...item,title:'Different title'}]});
 assert.equal(items[0].tldr.basis,'title');assert.ok(items[0].tldr.ko);assert.equal(items[0].tldr.en,item.excerpt);
 assert.equal(items[1].tldr.ko,'');
});
test('summary drafts use only public paper fields and reject malformed output',async()=>{
 const item={title:'Speech recognition',excerpt:'We study speech recognition.',other:'not part of the request'};
 const reply=ko=>async (url,options)=>{
  assert.equal(new URL(url).hostname,'127.0.0.1');
  assert.deepEqual(JSON.parse(JSON.parse(options.body).prompt),{title:item.title,excerpt:item.excerpt});
  return Response.json({response:JSON.stringify({ko})});
 };
 const sentence='음성 인식 방법을 연구한다.';
 assert.equal(await draftKorean(item,'local',reply(sentence)),sentence);
 for(const invalid of ['English only','<a>음성 인식 방법을 연구한다.</a>',null])await assert.rejects(draftKorean(item,'local',reply(invalid)));
});
import {parseFeed as parseNetwork} from './network-feeds.mjs';
import {parseFeed as parseRobotics} from './robotics-feeds.mjs';
test('Anthropic keeps dates and titles within the same card or listing row',()=>{
 const html=`<article><header><p><a href="/team">Team</a></p><time>Sep 9, 2026</time></header>
 <h3><a href="/research/example">One</a></h3><p>A short description.</p></article>
 <li><div><a href="/news/example"><span><h3>Two</h3></span></a><div><time>Sep 8, 2026</time></div></div></li>
 <article><time>Sep 7, 2026</time><a href="https://outside.invalid/"><h2>External</h2></a></article>`;
 const items=parseFeed('anthropic',html);
 assert.deepEqual(items.map(item=>[item.title,item.date,new URL(item.url).pathname]),[['One','2026-09-09','/research/example'],['Two','2026-09-08','/news/example']]);
 assert.equal(items[0].excerpt,'A short description.');
});
test('arXiv retries are paced, capped and cannot block the next source',async()=>{
 const trace=[],responses=[new Response(null,{status:429,headers:{'Retry-After':'6'}}),new Response(null,{status:503}),new Response(null,{status:503}),new Response('ok')];
 const request=createFeedRequest(async url=>{trace.push(new URL(url).pathname);return responses.shift();},async delay=>trace.push(delay));
 const [first,second]=await Promise.allSettled([request('https://export.arxiv.org/first'),request('https://export.arxiv.org/second')]);
 assert.match(first.reason.message,/503/);assert.equal(second.value,'ok');
 assert.deepEqual(trace,[3100,'/first',6000,'/first',4000,'/first',3100,'/second']);
});
test('permanent failures and long Retry-After do not trigger another request',async()=>{
 for(const status of [404,429]){
  const request=createFeedRequest(async()=>new Response(null,{status,headers:{'Retry-After':status===429?'120':'1'}}),async()=>assert.fail('unexpected retry'));
  await assert.rejects(request('https://example.org/feed'),new RegExp(String(status)));
 }
});
test('Atom error messages do not replace last successful feed dates',()=>{
 const xml='<feed><entry><title>Error</title><id>https://arxiv.org/api/errors</id><published>2026-08-01</published></entry></feed>';
 assert.throws(()=>parseNetwork('netsec',xml));assert.throws(()=>parseRobotics('robotics',xml));
});
test('official URLs only; external scripts cannot become navigation targets',()=>{
 assert.equal(safeURL('javascript:alert(1)','openai'),null);
 assert.equal(safeURL('https://openai.com.attacker.invalid/story','openai'),null);
 assert.equal(safeURL('/research/example','anthropic'),'https://www.anthropic.com/research/example');
});
test('RSS retains news and products as well as research, preserving titles without full text',()=>{
 const xml='<rss><channel><item><title>Prompt injection &amp; safety</title><link>https://openai.com/index/example</link><pubDate>Wed, 09 Sep 2026 00:00:00 GMT</pubDate><description>Full article body must not be saved</description></item><item><title>Store opening</title><link>https://openai.com/index/shop</link><pubDate>Wed, 09 Sep 2026 00:00:00 GMT</pubDate><category>Company</category></item></channel></rss>';
 const items=parseFeed('openai',xml);
 assert.equal(items.length,2);assert.equal(items[0].title,'Prompt injection & safety');
 assert.equal(items[1].channel,'news');assert.equal(items[1].category,'Company');
 assert.equal(items[0].published_at,'2026-09-09T00:00:00.000Z');
 assert.deepEqual(items[0].tags,['security','safety']);assert.equal(items[0].description,undefined);
});
test('arXiv uses announcement dates and deduplicates feed entries',()=>{
 const item='<item><title>A language model benchmark</title><link>https://arxiv.org/abs/2609.00001</link><pubDate>Wed, 09 Sep 2026 00:00:00 -0400</pubDate><description>We study prompt injection in language models.</description></item>';
 const items=parseFeed('arxiv','<rss><channel>'+item+item+'</channel></rss>');
 assert.equal(items.length,1);assert.equal(items[0].date_kind,'announced');assert.equal(items[0].kind,'preprint');assert.ok(items[0].tags.includes('security'));
});
test('Anthropic parser uses dated publication rows and rejects broken layouts',()=>{
 const html='<a href="/research/example"><time>Sep 9, 2026</time><span class="PublicationList__subject">Alignment</span><span class="PublicationList__title">A research title</span></a>';
 assert.equal(parseFeed('anthropic',html)[0].date,'2026-09-09');
 assert.throws(()=>parseFeed('anthropic','<html>Temporarily unavailable</html>'));
 assert.throws(()=>parseFeed('arxiv','<html>Server error</html>'));
 assert.deepEqual(parseFeed('arxiv','<rss><channel></channel></rss>'),[]);
});
test('classifies topic candidates without inventing incident status',()=>{
 assert.deepEqual(classify('A prompt injection defense benchmark'),['security','evaluation']);
 assert.deepEqual(classify('A new optimization method'),[]);
});
test('arXiv topics retain non-LLM work, recognize overlapping fields and distinguish NLP from LLMs',()=>{
 assert.deepEqual(aiPaperTags('Word segmentation','cs.CL'),['nlp']);
 assert.deepEqual(aiPaperTags('Image classification','cs.CV cs.LG'),['vision','ml']);
 assert.deepEqual(aiPaperTags('Policy training','cs.RO','We apply reinforcement learning.'),['robotics','rl']);
 const xml='<rss><channel><item><title>Text evaluation</title><link>https://arxiv.org/abs/2609.00001</link><category>cs.CL</category><pubDate>Wed, 09 Sep 2026 00:00:00 GMT</pubDate><description>We evaluate large language models.</description></item></channel></rss>';
 const [paper]=parseFeed('arxiv',xml);
 assert.ok(['evaluation','llm','nlp'].every(tag=>paper.tags.includes(tag)));
});
test('agent security is a subset of agent research, not every security or user-agent paper',()=>{
 assert.deepEqual(aiPaperTags('Routing in multi-agent systems'),['agents']);
 assert.deepEqual(aiPaperTags('MCP server permissions'),['agents','agent-security']);
 assert.deepEqual(aiPaperTags('Safer delegation','','Prompt injection defenses for AI agents'),['agents','agent-security']);
 assert.deepEqual(aiPaperTags('Privacy of HTTP User-Agent headers','cs.CR'),['security']);
 assert.deepEqual(aiPaperTags('Contrast agents for imaging'),[]);
});
test('agent design and security each get a selection slot even when the primary field is full',()=>{
 const items=['Search','Coding agents','Securing agentic systems','MCP security'].map((title,index)=>({category:'cs.AI',title,published_at:`2026-09-0${9-index}`,tags:['research'],url:`https://arxiv.org/abs/${index}`}));
 assert.deepEqual(selectArxivPapers(items,1).map(item=>item.title),['Search','Coding agents','Securing agentic systems']);
});
test('agent projects reserve space for design papers after the agent and security quotas fill',()=>{
 const items=['New model','Coding agents','MCP security','Attacks on agent memory','Agentic planning','Multi-agent debate'].map((title,index)=>({category:'cs.AI',title,published_at:`2026-09-0${9-index}`,tags:['research'],url:`https://arxiv.org/abs/${index}`}));
 assert.deepEqual(selectArxivPapers(items,1).map(item=>item.title),['New model','Coding agents','MCP security','Agentic planning']);
});
test('offensive and defensive projects have independent slots after agent and security quotas fill',()=>{
 const items=['Agentic planning','Agent security','SOC agents for alert triage','Tool permissions for agents','Agent memory poisoning','AI agent red teaming'].map((title,index)=>({category:'cs.AI',title,published_at:`2026-09-0${9-index}`,tags:['research'],url:`https://arxiv.org/abs/${index}`}));
 assert.deepEqual(selectArxivPapers(items,1).map(item=>item.title),['Agentic planning','Agent security','SOC agents for alert triage','Agent memory poisoning']);
});
test('security work gets a slot after both language and LLM quotas fill',()=>{
 const items=['LLM performance','More LLM tokens','LLM over-refusal','LLM guardrails'].map((title,index)=>({category:'cs.CL',title,published_at:`2026-09-0${9-index}`,tags:['research'],url:`https://arxiv.org/abs/${index}`}));
 assert.deepEqual(selectArxivPapers(items,1).map(item=>item.title),['LLM performance','LLM over-refusal']);
});
test('AI/ML project slot prioritizes general modeling, not security papers',()=>{
 const items=['New model','Attacks on recommender systems','Machine unlearning','Collaborative filtering','Knowledge distillation'].map((title,index)=>({category:'cs.LG',title,published_at:`2026-09-0${9-index}`,tags:['research'],url:`https://arxiv.org/abs/${index}`}));
 assert.deepEqual(selectArxivPapers(items,1).map(item=>item.title),['New model','Collaborative filtering']);
});
test('arXiv selection caps categories independently and keeps cross-cutting LLM and RL papers once',()=>{
 const items=[['cs.LG','New model'],['cs.LG','LLMs'],['cs.LG','RLHF'],['cs.LG','Other'],['cs.SD','Speech'],['cs.CV','Vision'],['cs.CR','Security']].map(([category,title],index)=>({category,title,published_at:`2026-09-0${9-index}`,tags:['research'],url:`https://arxiv.org/abs/${index}`}));
 assert.deepEqual(selectArxivPapers(items.reverse(),1).map(item=>item.title),['New model','LLMs','RLHF','Speech','Vision','Security']);
});

test('Anthropic news cards can separate the headline and date across links',()=>{
 const html='<a href="/new-model"><h2>Introducing a new model</h2></a><a href="/new-model"><time>Sep 1, 2026</time><p>A description that must not become the title</p></a>';
 const items=parseFeed('anthropic',html,'https://www.anthropic.com/news');
 assert.equal(items.length,1);assert.equal(items[0].title,'Introducing a new model');assert.equal(items[0].channel,'news');assert.equal(items[0].date,'2026-09-01');
});
test('OpenAI product announcements are not silently filtered out',()=>{
 const xml='<rss><channel><item><title>A new model</title><link>https://openai.com/index/new-model</link><pubDate>Wed, 09 Sep 2026 11:00:00 GMT</pubDate><category>Product</category></item></channel></rss>';
 assert.equal(parseFeed('openai',xml)[0].channel,'news');
});
