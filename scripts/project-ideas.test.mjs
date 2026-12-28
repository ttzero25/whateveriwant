import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ideas,rankProjects,byTrend} from '../web/project-ideas.js';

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
 const saved=[paper('Authorization for AI agents','2612.20100'),paper('Agent benchmark','2612.20101')];
 const ranked=rankProjects(saved,trends,now);
 assert.equal(ranked[0].idea.id,'tool-gate');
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
