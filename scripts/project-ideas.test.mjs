import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ideas,trackIdeas,rankProjects,byTrend,dailyDigest} from '../web/project-ideas.js';
import {seoulDay} from '../web/daily-updates.js';

const now=Date.parse('2026-12-28T12:00:00Z');
function paper(title,id,date='2026-12-25',tags=[]){
 const url=`https://arxiv.org/abs/${id}`;
 return {title,date,url,tags,entry_id:'news:'+url,kind:'preprint',entry_kind:'news'};
}
const trends=[paper('Time leakage in intrusion detection','2612.10101'),paper('Network intrusion detection metrics','2612.10102'),paper('Tool permissions for AI agents','2612.10103')];

test('each project has a unique reference, a bilingual experiment and a corresponding exact-match recommendation',()=>{
 assert.equal(new Set(ideas.map(idea=>idea.id)).size,ideas.length);
 assert.equal(new Set(ideas.map(idea=>idea.paper.url)).size,ideas.length);
 for(const idea of ideas){
  for(const field of [idea.title,idea.start,idea.brief,idea.check])assert.ok(field.length===2&&field.every(Boolean));
  assert.ok(idea.paper.credit&&idea.paper.title&&new URL(idea.paper.url).protocol==='https:');
  const saved={...idea.paper,entry_id:'news:'+idea.paper.url,tags:[]};
  assert.equal(rankProjects([saved],trends,now)[0].idea.id,idea.id);
 }
});

test('project recommendations prefer saved topics, then recent papers; trend ranking is independent of bookmarks',()=>{
 assert.equal(rankProjects([],trends,now)[0].idea.id,'flow');
 const saved=[paper('Designing a deep research agent','2612.20100'),paper('Agent benchmark','2612.20101')];
 const ranked=rankProjects(saved,trends,now);
 assert.equal(ranked[0].idea.id,'reading-agent');
 assert.equal(ranked[0].sources[0].entry,saved[0]);
 assert.equal(ranked.sort(byTrend)[0].idea.id,'flow');
 assert.equal(rankProjects([paper('Older saved talk','2201.00001','2022-01-02',['vehicle'])],[],now)[0].idea.id,'can');
 assert.equal(rankProjects([paper('An unrelated favorite','2201.00003')],[],now)[0].idea.id,'paper-map');
 assert.ok(rankProjects([{entry_id:'conference:missing'}],[],now).every(row=>!row.sources.length&&!row.recent.length));
});

test('30 UTC days of distinct dated papers exclude unrelated updates, future records and duplicate versions',()=>{
 const first=paper('ROS 2 latency','2611.00001','2026-11-29');
 const latest=paper('A ROS middleware study','2612.00002v2','2026-12-28');
 const entries=[first,latest,paper('Revised ROS 2 latency','2611.00001v1','2026-11-29'),paper('ROS 2 latency','2611.00003','2026-11-29'),
  paper('Old ROS 2','2611.00004','2026-11-28'),paper('Future ROS 2','2612.00005','2026-12-29'),{...first,title:'ROS 2 roadmap',kind:'official'},
  {...first,title:'ROS 2 research',entry_kind:'conference',date:undefined},paper('Unrelated title','2612.00006','2026-12-28',['ros'])];
 const result=rankProjects([],entries,now)[0];
 assert.equal(result.idea.id,'ros-queue');
 assert.deepEqual(result.recent,[latest,first]);
});

test('project tracks match specific bookmark intent before broad tags',()=>{
 const samples=[['Deep research agents','reading-agent'],['Parallel function calling','parallel-plan'],['멀티 에이전트 협업','study-team'],['Agent memory','tutor-memory'],['Self-Refine','revision-loop'],['MCP tool selection','tool-router'],
  ['Auditing LLM-as-a-Judge biases','judge-bias'],['Over-refusal in LLMs','refusal'],['RAG privacy controls','rag'],
  ['정형 데이터 분석','tabular-race'],['Time series forecasting','bike-forecast'],['Semantic segmentation','shape-unet'],['영화 추천 시스템','movie-picks'],['Variational autoencoders','digit-latent'],['Knowledge distillation','tiny-student']];
 for(const [title,expected] of samples){
  const [top]=rankProjects([paper(title,'2612.10000','2026-12-25',['llm','ml'])],[],now,trackIdeas);
  assert.equal(top.idea.id,expected);
 }
 assert.ok(trackIdeas.every(idea=>idea.lens.length===2&&idea.lens.every(Boolean)));
});

test('agent design and AI/ML exclude security papers and bookmarks while LLM security retains them',()=>{
 const catalog=[paper('Attacks on knowledge distillation','2612.10120','2026-12-25',['ml']),
  paper('Recommender systems','2612.10121','2026-12-25',['security','ml']),paper('시계열 예측 모델 보안','2612.10122'),
  paper('MCP tool selection','2612.10123','2026-12-25',['agents','agent-security']),paper('LLM judge bias','2612.10124','2026-12-25',['security']),
  paper('Attacks on agent memory','2612.10125'),paper('멀티 에이전트 보안','2612.10126'),paper('Tool permissions for AI agents','2612.10127')];
 const ranked=rankProjects(catalog,catalog,now,trackIdeas);
 for(const group of ['agents','ai-ml']){
  const rows=ranked.filter(row=>row.idea.group===group);
  assert.equal(rows.length,6);
  assert.ok(rows.every(row=>!row.recent.length&&!row.sources.length));
 }
 assert.ok(ranked.some(row=>row.idea.group==='llm'&&row.recent.length&&row.sources.length));
});

test('one public pick per track rotates at Korean day boundaries without leaking bookmarks',()=>{
 const before=Date.parse('2026-12-28T14:59:59Z');
 const rows=rankProjects([paper('My private RAG project','2612.11110')],[],before,trackIdeas);
 const digest=dailyDigest(rows,seoulDay(before));
 assert.equal(digest.day,'2026-12-28');
 assert.deepEqual(digest.picks.map(pick=>pick.group),['agents','llm','ai-ml']);
 assert.ok(digest.picks.every(pick=>pick.related===null&&pick.paper.url));
 assert.doesNotMatch(JSON.stringify(digest),/private RAG|2612.11110/);
 assert.deepEqual(digest,dailyDigest([...rows].reverse(),seoulDay(before-3600000)));
 const cycle=Array.from({length:6},(_,index)=>dailyDigest(rows,seoulDay(before+86400000*index)));
 assert.equal(new Set(cycle.flatMap(entry=>entry.picks.map(pick=>pick.id))).size,trackIdeas.length);
 const tomorrow=dailyDigest(rows,seoulDay(before+1000));
 assert.equal(tomorrow.day,'2026-12-29');
 assert.ok(tomorrow.picks.every((pick,index)=>pick.id!==digest.picks[index].id));
});

test('the daily rotation prefers matching recent papers, not unrelated or stale records',()=>{
 const catalog=[paper('Planning for agentic workflows','2612.10111'),paper('LLM judge bias','2612.10112'),paper('Time-series forecasting','2612.10115'),paper('LLM judge bias in 2023','2301.10113','2023-01-03'),paper('More LLM tokens','2612.10114')];
 const rows=rankProjects([],catalog,now,trackIdeas);
 const {picks}=dailyDigest(rows,'2026-12-28');
 assert.deepEqual(picks.map(pick=>pick.related.url),catalog.slice(0,3).map(item=>item.url));
 assert.deepEqual(dailyDigest(rows,'2026-12-30').picks,picks);
});

test('daily references stay identical when the UI sorts same-day papers differently from the build',()=>{
 const catalog=[paper('Safety of LLM judges','2612.11101'),paper('LLM judges for text','2612.11102')];
 const digest=entries=>dailyDigest(rankProjects([],entries,now,trackIdeas),'2026-12-28');
 assert.deepEqual(digest(catalog),digest([...catalog].reverse()));
});
