import {test} from 'node:test';
import assert from 'node:assert/strict';
import {unifiedItems,filterUnified} from '../web/robotics-archive.js';
import {parseBookmarks,serializeBookmarks,snapshot} from '../web/bookmark-store.js';
import {recommendPapers} from '../web/paper-recommendations.js';
const data={items:[{title:'ROS update',url:'https://arxiv.org/abs/1',source:'robotics',date:'2026-09-01',tags:['ros']},{title:'ROS update',url:'https://arxiv.org/abs/1',source:'autonomy',date:'2026-09-01',tags:['ros']},{title:'Old update',url:'https://arxiv.org/abs/2',source:'robotics',date:'2025-12-31',tags:['security']}],archive:{items:[{id:'a',title:'ROS paper',url:'https://example.org/list',venue:'ndss',year:2026,tags:['ros']},{id:'b',title:'Physical AI paper',url:'https://example.org/list',venue:'ndss',year:2026,tags:['physical']} ]}};
test('one chronology deduplicates shared preprints without losing source filters or distinct conference papers',()=>{
 const items=unifiedItems(data);assert.equal(items.length,4);assert.deepEqual(items.map(i=>i.year),[2026,2026,2026,2025]);
 assert.equal(items[0].entry_kind,'news');assert.equal(items[1].date,undefined);
 assert.equal(filterUnified(items,{source:'autonomy'}).length,1);assert.equal(filterUnified(items,{source:'robotics'}).length,2);
 assert.equal(filterUnified(items,{kind:'conference'}).length,2);
});
test('search and source/year/topic/type filters apply to the same results',()=>{
 const items=unifiedItems(data);
 assert.equal(filterUnified(items,{query:'ROS',topic:'ros',year:'2026'}).length,2);
 assert.equal(filterUnified(items,{query:'ROS',kind:'conference',source:'ndss',year:'2026'}).length,1);
 assert.equal(filterUnified(items,{year:'2025',kind:'conference'}).length,0);
 assert.equal(filterUnified(items,{query:'No matching paper'}).length,0);
});

test('bookmark backups preserve snapshots and unresolved legacy IDs, and reject unsafe links',()=>{
 const items=unifiedItems(data);
 const saved=snapshot({...items[0],tldr:{ko:'저장한 요약',en:'Saved summary'}},'Robotics','robotics-feed');
 const legacy=parseBookmarks(JSON.stringify([saved.entry_id,'conference:missing']));
 legacy.set(saved.entry_id,saved);
 const restored=parseBookmarks(serializeBookmarks(legacy));
 assert.equal(restored.get(saved.entry_id).tldr.ko,'저장한 요약');
 assert.equal(restored.get(saved.entry_id).url,saved.url);
 assert.ok(restored.has('conference:missing'));
 assert.throws(()=>parseBookmarks(serializeBookmarks([{...saved,url:'javascript:alert(1)'}])));
 assert.throws(()=>parseBookmarks(serializeBookmarks([{...saved,date:{}}])));
 assert.throws(()=>parseBookmarks('{"version":3,"entries":[]}'));
});

test('recommendations use topics and title words from saved snapshots, not just the latest feed',()=>{
 const saved=[{entry_id:'conference:expired',title:'Visual navigation with cameras',tags:['vision']}];
 const candidates=unifiedItems({items:[
  {title:'Scene segmentation',tags:['vision'],source:'arxiv',kind:'preprint',url:'https://arxiv.org/abs/2601.00001',date:'2026-01-10'},
  {title:'Indoor navigation',tags:['vision'],source:'arxiv',kind:'preprint',url:'https://arxiv.org/abs/2601.00002',date:'2026-01-01'},
  {title:'Navigation update',tags:['vision'],source:'lab',kind:'official',url:'https://example.org/update',date:'2026-02-01'},
  {title:'Speech recognition',tags:['audio'],source:'arxiv',kind:'preprint',url:'https://arxiv.org/abs/2601.00003',date:'2026-01-11'}
 ]});
 assert.deepEqual(recommendPapers([],candidates),[]);
 assert.deepEqual(recommendPapers([{entry_id:'conference:missing'}],candidates),[]);
 const results=recommendPapers(saved,candidates);
 assert.deepEqual(results.map(match=>match.paper.title),['Indoor navigation','Scene segmentation']);
 assert.deepEqual(results[0].reasons.map(match=>match.tag||match.word),['vision','navigation']);
 assert.equal(recommendPapers([{...saved[0],tags:[]}],candidates)[0].paper.title,'Indoor navigation');
 assert.deepEqual(recommendPapers([candidates[0]],[]),[]);
});

test('recommendations exclude saved versions and duplicate titles but allow different papers on one conference page',()=>{
 const saved=[{entry_id:'news:https://arxiv.org/abs/2601.00001v1',title:'Earlier version',tags:['security']}];
 const papers=filterUnified(unifiedItems(data),{kind:'conference'});
 const revised={...papers[0],entry_id:'news:https://arxiv.org/abs/2601.00001',url:'https://arxiv.org/abs/2601.00001',title:'Revised version',entry_kind:'news',kind:'preprint'};
 const original=papers.find(paper=>paper.entry_id==='conference:a');
 const duplicate={...original,entry_id:'conference:c',title:'  ROS   PAPER '};
 const matches=recommendPapers(saved,[...papers,...papers,revised,duplicate]);
 assert.deepEqual(matches.map(match=>match.paper.entry_id),['conference:a','conference:b']);
 assert.deepEqual(recommendPapers([...saved,original],[...papers,duplicate]).map(match=>match.paper.entry_id),['conference:b']);
});

test('AI conference collections share the unified list without classifying every ML paper as security',()=>{
 const data={items:[],conferences:[{id:'icml',year:2026,items:[{id:'icml1',title:'Neural network optimization',url:'https://icml.cc/1'}]},{id:'ndss',year:2026,items:[{id:'ndss1',title:'Prompt injection in AI agents',url:'https://ndss-symposium.org/1'}]}]};
 const items=unifiedItems(data);assert.equal(items.length,2);assert.equal(filterUnified(items,{source:'icml',kind:'conference'}).length,1);
 assert.deepEqual(items.find(i=>i.id==='icml1').tags,['ml']);assert.ok(items.find(i=>i.id==='ndss1').tags.includes('security'));
});

test('AI paper filters combine key papers, preprints and conference papers without institution updates',()=>{
 const items=unifiedItems({items:[
  {source:'openai',date:'2026-01-02',url:'https://openai.com/news',title:'LLM release',tags:['research']},
  {source:'arxiv',date:'2026-01-02',url:'https://arxiv.org/abs/1',title:'Vision paper',kind:'preprint',tags:['vision'],featured:true},
  {source:'arxiv',date:'2026-01-02',url:'https://arxiv.org/abs/2',title:'Models',kind:'preprint',tags:['llm']}
 ],conferences:[{id:'icml',year:2026,items:[{id:'icml:1',title:'Evaluating LLMs',url:'https://icml.cc/1'}]}]});
 assert.equal(filterUnified(items,{kind:'papers'}).length,3);
 assert.equal(filterUnified(items,{kind:'preprint'}).length,2);
 assert.equal(filterUnified(items,{kind:'papers',topic:'llm'}).length,2);
 assert.equal(filterUnified(items,{kind:'featured',query:'컴퓨터 비전'}).length,1);
 assert.equal(filterUnified(items,{kind:'updates'}).length,1);
});
