import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {aiPapers} from './research-summaries.mjs';
const data=JSON.parse(await fs.readFile(new URL('../dist/research.json',import.meta.url),'utf8'));
const robotics=JSON.parse(await fs.readFile(new URL('../dist/robotics-security.json',import.meta.url),'utf8'));
assert.deepEqual(robotics.sources.map(s=>s.id),['ros','robotics','autonomy']);
assert.ok(robotics.items.length,'No saved robotics updates to publish');
for(const item of robotics.items)assert.ok(item.tags.every(tag=>['security','ros','autonomy','sensors'].includes(tag)));
assert.ok(robotics.archive.items.length,'Conference archive is empty');
assert.equal(new Set(robotics.archive.items.map(i=>i.id)).size,robotics.archive.items.length);
for(const [index,item] of robotics.archive.items.entries()){
 assert.ok(robotics.archive.sources.some(s=>s.id===item.venue&&s.year===item.year));
 assert.ok(item.tags.length&&item.tags.every(t=>['autonomy','vehicle','ros','physical'].includes(t)));
 assert.equal(item.date,undefined,'Do not invent paper publication dates');
 if(index)assert.ok(robotics.archive.items[index-1].year>=item.year);
}
const network=JSON.parse(await fs.readFile(new URL('../dist/network-security.json',import.meta.url),'utf8'));
const networkTags=['protocol','routing','wireless','defense','traffic','privacy','security'];
assert.deepEqual(network.sources.map(s=>s.id),['netsec','wireless']);
for(const item of network.items)assert.ok(item.tags.every(tag=>networkTags.includes(tag)));
assert.equal(new Set(network.archive.items.map(i=>i.id)).size,network.archive.items.length);
if(!network.archive.items.length)console.warn('Network conference archive is empty; retained saved data.');
for(const [index,item] of network.archive.items.entries()){
 assert.ok(network.archive.sources.some(s=>s.id===item.venue&&s.year===item.year));
 assert.ok(item.tags.length&&item.tags.every(t=>networkTags.includes(t)));
 assert.equal(item.date,undefined,'Do not invent paper publication dates');
 if(index)assert.ok(network.archive.items[index-1].year>=item.year);
}
for(const item of [...network.items,...network.archive.items]){
 assert.ok(item.title&&item.url,'Publication metadata missing');
 assert.equal(new URL(item.url).protocol,'https:');
 assert.equal(item.description,undefined,'Full source body must not be published');
}

const expected=['openai','anthropic','arxiv'];
assert.deepEqual(data.sources.map(s=>s.id),expected);
assert.equal(data.conferences.length,5);
assert.ok(data.items.length,'No saved news to publish');
const keyPapers=data.items.filter(item=>item.featured);
assert.ok(keyPapers.some(item=>item.tags.includes('llm'))&&keyPapers.some(item=>!item.tags.includes('llm')));
assert.equal(new Set(data.items.map(item=>item.url)).size,data.items.length);
for(const paper of keyPapers){
 assert.ok(paper.url.startsWith('https://arxiv.org/abs/')&&paper.kind==='preprint');
 assert.ok(paper.tldr.ko&&paper.tldr.en&&paper.concept?.slug);
}
for(const item of [...data.items,...robotics.items,...robotics.archive.items,...data.conferences.flatMap(c=>c.items)]){
 assert.ok(item.title&&item.url,'Publication metadata missing');
 assert.equal(new URL(item.url).protocol,'https:');
 assert.equal(typeof item.tldr?.ko,'string');
 assert.equal(typeof item.tldr?.en,'string');
 assert.ok(!item.tldr.en||item.tldr.en.split(/\s+/).length<=25,'Excerpt too long');
 assert.equal(item.description,undefined,'Full source body must not be published');
}
const securityNews=JSON.parse(await fs.readFile(new URL('../dist/security-news.json',import.meta.url),'utf8'));
const entries=[...data.sources,...robotics.sources,...network.sources,...data.conferences,...robotics.archive.sources,...network.archive.sources,...securityNews.sources];
const failed=entries.filter(source=>source.status!=='ok');
const papers=aiPapers(data),translated=papers.filter(paper=>paper.tldr.ko);
const coverage=`Korean summaries: ${translated.length}/${papers.length} AI papers (${translated.filter(paper=>paper.tldr.basis==='title').length} based on titles).`;
console.log(coverage);
for(const s of failed)console.warn(`Source needs attention: ${s.id} (${s.status}); saved data retained.`);
if(process.env.GITHUB_STEP_SUMMARY){
 await fs.appendFile(process.env.GITHUB_STEP_SUMMARY,`## Research collection\n\n${coverage}\n\n| Source | Status | Last success |\n|---|---|---|\n`+entries.map(source=>`| ${source.name}${source.year?' '+source.year:''} | ${source.status} | ${source.last_success||'Never'} |`).join('\n')+'\n');
}
console.log('PASS: deployable research data and source statuses');

assert.equal(securityNews.sources.length,4);
assert.ok(securityNews.items.some(i=>i.region==='kr')&&securityNews.items.some(i=>i.region==='global'));
for(const item of securityNews.items){
 const source=securityNews.sources.find(s=>s.id===item.source);assert.ok(source);
 assert.ok(source.hosts.includes(new URL(item.url).hostname));assert.equal(new URL(item.url).protocol,'https:');
 assert.equal(item.region,source.region);assert.ok(Number.isFinite(Date.parse(item.published_at)));
 assert.ok(item.excerpt.split(/\s+/).length<=25);assert.equal(item.description,undefined);
}
console.log('PASS: security news sources, dates, bounded excerpts and domestic/international coverage');
