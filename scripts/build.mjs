import {attachSummaries} from './research-summaries.mjs';
import {agentTags} from '../web/ai-topics.js';
import {rankProjects,dailyDigest,trackIdeas} from '../web/project-ideas.js';
import {projectSnapshot} from '../web/project-store.js';
import {seoulDay} from '../web/daily-updates.js';
import {bookmarkHistory} from './bookmark-history.mjs';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import MarkdownIt from 'markdown-it';
import katex from 'katex';
import {buildExcerpts} from './excerpt-build.mjs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const root=path.resolve(import.meta.dirname,'..'),output=path.join(root,'dist');
await fs.mkdir(output,{recursive:true});
// Per-file last-commit date (one git call), so article dates reflect real edits
// instead of a frozen constant. Uncommitted/new files fall back to today.
const today=new Date().toISOString().slice(0,10);
const gitDates=new Map();
try{
 const {stdout}=await promisify(execFile)('git',['-C',root,'log','--format=%cs','--name-only'],{maxBuffer:64*1024*1024});
 let cur=today;
 for(const line of stdout.split('\n')){
  if(/^\d{4}-\d{2}-\d{2}$/.test(line))cur=line;
  else if(line&&!gitDates.has(line))gitDates.set(line,cur);
 }
}catch{/* not a git checkout: every doc uses today */}
const docDate=(topic,slug)=>gitDates.get(`content/${topic}/${slug}.md`)||today;

await fs.mkdir(path.join(output,'assets'),{recursive:true});
await fs.cp(path.join(root,'node_modules/katex/dist'),path.join(output,'assets/katex'),{recursive:true});
const originals=JSON.parse(await fs.readFile(path.join(root,'content/en/originals.json'),'utf8'));
const catalog=JSON.parse(await fs.readFile(path.join(root,'content/catalog.json'),'utf8'));
const order=catalog.map(d=>d.slug),levels=catalog.map(d=>d.level),englishTitles=catalog.map(d=>d.englishTitle);
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const md=new MarkdownIt({html:false,linkify:true});
const defaultLink=md.renderer.rules.link_open||((tokens,idx,opts,env,self)=>self.renderToken(tokens,idx,opts));
md.renderer.rules.link_open=(tokens,idx,opts,env,self)=>{
 const token=tokens[idx],href=token.attrGet('href');
 if(href==='../../README.md')token.attrSet('href','#/');
 else if(href?.endsWith('.md')&&!href.startsWith('http'))token.attrSet('href','#/'+path.posix.normalize((env.topic||'ai')+'/'+href).replace(/\.md$/,''));
 else if(href?.startsWith('https://')){token.attrSet('target','_blank');token.attrSet('rel','noopener noreferrer');}
 return defaultLink(tokens,idx,opts,env,self);
};
function mathText(text){
 const re=/\$\$([\s\S]*?)\$\$|\\\(([\s\S]*?)\\\)/g;
 let html='',last=0;
 for(const match of text.matchAll(re)){html+=escape(text.slice(last,match.index));html+=katex.renderToString((match[1]??match[2]).replace(/(?<!\\)%/g, "\\%"),{displayMode:match[1]!==undefined,throwOnError:true,trust:false});last=match.index+match[0].length;}
 return html+escape(text.slice(last));
}
function finalize(html){
 html=html.replace(/<table>/g,'<div class="table-scroll"><table>').replace(/<\/table>/g,'</table></div>');
 const headings=[];
 html=html.replace(/<h2>(.*?)<\/h2>/g,(_,heading)=>{const id='section-'+headings.length;headings.push({id,title:heading.replace(/<[^>]*>/g,'')});return `<h2 id="${id}">${heading}</h2>`;});
 return {html,headings};
}
function sectionHTML(section){return `<h2>${escape(section.heading)}</h2><div class="original-text" lang="en">`+section.blocks.map(block=>{
 if(block.type==='ul'||block.type==='ol')return `<${block.type}>${block.items.map(item=>`<li>${mathText(item)}</li>`).join('')}</${block.type}>`;
 if(block.type==='pre')return `<pre><code>${escape(block.text)}</code></pre>`;
 if(block.type==='quote')return `<blockquote class="source-quote">${mathText(block.text)}</blockquote>`;
 return `<div class="source-paragraph">${mathText(block.text)}</div>`;
}).join('')+`</div><p class="original-reference"><a href="${escape(section.url)}" target="_blank" rel="noopener noreferrer">Google · ${escape(section.heading)} ↗</a></p>`;}
const attribution=`<aside class="attribution"><strong>Source &amp; license</strong><p>Text excerpts from <a href="${originals.source_url}" target="_blank" rel="noopener noreferrer">Google’s Machine Learning Glossary</a>, used under <a href="${originals.license_url}" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. Wording is unchanged; whitespace and layout are normalized. Selected introductory paragraphs are reproduced; later text and source figures are omitted. Any code samples remain under <a href="https://www.apache.org/licenses/LICENSE-2.0" target="_blank" rel="noopener noreferrer">Apache 2.0</a>. <a href="${originals.policy_url}" target="_blank" rel="noopener noreferrer">Google site policies</a>.</p><p>Source checked ${originals.checked_on}. Site titles, navigation, and explanatory diagrams are created for whateveriwant and are not part of the quoted source.</p></aside>`;
const docs=[];
for(const [i,slug] of order.entries()){
 const source=await fs.readFile(path.join(root,'content/ai',slug+'.md'),'utf8');
 const title=source.match(/^# (.+)/m)[1];
 const summary=source.split('\n').filter(l=>l.startsWith('> ')&&!l.includes('TL;DR')).map(l=>l.slice(2)).join(' ');
 const maths=[];
 let body=source.replace(/^# .+\n/,'').replace(/^AI 작성 해설.*\n/m,'');
 body=body.replace(/\$\$([\s\S]*?)\$\$/g,(_,tex)=>{const i=maths.push(katex.renderToString(tex,{displayMode:true,throwOnError:true,trust:false}))-1;return `\n\nMATHPLACEHOLDER${i}END\n\n`;});
 const ko=finalize(md.render(body).replace(/<p>MATHPLACEHOLDER(\d+)END<\/p>/g,(_,i)=>maths[Number(i)]));
 const sections=originals.concepts[slug];
 let enHTML,enSummary,enType='original';
 if(sections){
  enSummary=sections[0].blocks.find(b=>b.type==='p').text;
  enHTML=`<blockquote class="tldr-original"><p><strong>TL;DR · ORIGINAL EXCERPT</strong></p><p>${mathText(enSummary)}</p></blockquote>`+sections.map(sectionHTML).join('')+attribution;
 }else if(slug==='glossary'){
  enType='original';enSummary='Selected original definitions from Google’s Machine Learning Glossary.';
  const unique=[...new Map(Object.values(originals.concepts).flat().map(s=>[s.url,s])).values()].sort((a,b)=>a.heading.localeCompare(b.heading));
  enHTML=`<p>${escape(enSummary)}</p>`+unique.map(sectionHTML).join('')+attribution;
 }else if(slug!=='index'){
  enType='korean';enSummary=summary;enHTML=ko.html;
 }else{
  enType='navigation';enSummary='Explore machine learning, deep learning, and LLM applications.';
  enHTML='<h2>Learning path</h2><p>Site navigation created for whateveriwant. Existing concepts include selected English source excerpts; expanded articles display a Korean-article notice.</p><ol>'+order.filter(s=>!['index','glossary'].includes(s)).map((s,j)=>`<li><a href="#/ai/${s}">${englishTitles[j]}</a></li>`).join('')+'</ol><h2>Suggested routes</h2><p>Foundations: 1 → 2 → 3 → 4 → 5<br>Language models: 4 → 6 → 7 → 8<br>Document-based applications: 6 → 8 → 9 → 10<br>ML models: 2 → 11 → 12 → 13 → 14 → 5<br>Deep learning: 4 → 15 → 3 → 18 → 16 → 17</p>';
 }
 const en={title:englishTitles[i],summary:enSummary,...(enType==='korean'?ko:finalize(enHTML)),source:enType==='korean'?source:sections?sections.map(s=>s.blocks.map(b=>b.text||b.items.join(' ')).join(' ')).join(' '):enSummary,type:enType,date:enType==='korean'?docDate('ai',slug):originals.checked_on};
 docs.push({topic:'ai',slug,title,summary:summary||(slug==='glossary'?'한영 용어를 빠르게 찾아보고 관련 개념으로 이동하세요.':'AI 기초부터 LLM 활용까지, 나에게 맞는 학습 순서를 찾아보세요.'),level:levels[i],track:catalog[i].track,...ko,source,minutes:Math.max(2,Math.ceil(source.length/650)),date:docDate('ai',slug),en});
}
const collections=JSON.parse(await fs.readFile(path.join(root,'content/collections.json'),'utf8'));
for(const {topic,entries} of collections){
 for(const {slug,englishTitle,level} of entries){
  const source=await fs.readFile(path.join(root,'content',topic,slug+'.md'),'utf8');
  const title=source.match(/^# (.+)/m)[1];
  const summary=source.split('\n').filter(l=>l.startsWith('> ')&&!l.includes('TL;DR')).map(l=>l.slice(2)).join(' ');
  const body=source.replace(/^# .+\n/,'').replace(/^AI 작성 해설.*\n/m,'');
  const ko=finalize(md.render(body,{topic}));
  docs.push({topic,slug,title,summary,level,...ko,source,minutes:Math.max(2,Math.ceil(source.length/650)),date:docDate(topic,slug),en:{title:englishTitle,summary,...ko,source,type:'korean',date:docDate(topic,slug)}});
 }
}
for(const topic of ['cs','os'])docs.push(...await buildExcerpts({root,md,finalize,escape,topic,docDate}));
const guides=JSON.parse(await fs.readFile(path.join(root,'content/en/guides.json'),'utf8'));
for(const [route,sections] of Object.entries(guides)){
 const doc=docs.find(entry=>`${entry.topic}/${entry.slug}`===route);
 if(doc?.en.type!=='korean'||sections.length!==3||!sections.every(text=>typeof text==='string'&&text.trim()))throw Error(`Invalid English guide: ${route}`);
 const reference=doc.html.match(/href="(https:\/\/[^"\s]+)"/)?.[1];
 if(!reference)throw Error(`Missing guide reference: ${route}`);
 const [summary,example,check]=sections.map(escape);
 const html=`<blockquote><p><strong>TL;DR</strong></p><p>${summary}</p></blockquote><h2>Worked example</h2><p>${example}</p><h2>Check your understanding</h2><p>${check}</p><h2>Further reading</h2><p><a href="${reference}" target="_blank" rel="noopener noreferrer">Reference from the Korean article ↗</a></p>`;
 doc.en={title:doc.en.title,summary:sections[0],...finalize(html),source:sections.join('\n'),type:'guide',date:gitDates.get('content/en/guides.json')||today};
}
// Fail the build (and therefore the deploy) on any dead internal link or duplicate route,
// so a mistyped relative link can never ship. This is the deploy gate the QA scripts are not.
const routes=new Set(docs.map(d=>`#/${d.topic}/${d.slug}`));
if(routes.size!==docs.length)throw new Error('Duplicate document routes detected.');
const deadLinks=[];
for(const doc of docs)for(const html of [doc.html,doc.en?.html])for(const [,href] of (html||'').matchAll(/href="(#[^"]+)"/g))
 if(href!=='#/'&&!routes.has(href))deadLinks.push(`${doc.topic}/${doc.slug} -> ${href}`);
if(deadLinks.length)throw new Error(`Dead internal links (${deadLinks.length}):\n  `+deadLinks.join('\n  '));
console.log(`Verified ${routes.size} routes and all internal links.`);
await fs.writeFile(path.join(output,'documents.json'),JSON.stringify(docs));
console.log(`Built ${docs.length} documents across ${new Set(docs.map(d=>d.topic)).size} topics.`);

const research=JSON.parse(await fs.readFile(path.join(root,'data/research.json'),'utf8'));
for(const item of research.items){
 const tags=agentTags(item.title,item.excerpt);
 if(tags.length)item.tags=[...new Set([...item.tags.filter(tag=>tag!=='research'),...tags])];
}
research.conferences=JSON.parse(await fs.readFile(path.join(root,'data/conferences.json'),'utf8'));
await attachSummaries(research);
const featured=JSON.parse(await fs.readFile(path.join(root,'data/ai-papers.json'),'utf8'));
for(const paper of featured){
 const url=`https://arxiv.org/abs/${paper.arxiv}`;
 const doc=docs.find(entry=>entry.topic==='ai'&&entry.slug===paper.concept);
 if(!doc)throw Error(`Unknown paper concept: ${paper.concept}`);
 const existing=research.items.find(item=>item.url===url);
 if(existing?.featured)throw Error(`Duplicate featured paper: ${url}`);
 const item=existing||{source:'arxiv',channel:'papers',kind:'preprint',title:paper.title,url,date:paper.date,date_kind:'submitted'};
 item.featured=true;
 item.tags=[...new Set([...paper.tags,...(item.tags||[])])];
 item.concept={slug:doc.slug,ko:doc.title,en:doc.en.title};
 item.tldr={ko:paper.ko,en:paper.en,basis:'summary'};
 if(!existing)research.items.push(item);
}
await fs.writeFile(path.join(output,'research.json'),JSON.stringify(research));
const builtAt=Date.now();
const projects=dailyDigest(rankProjects([],research.items,builtAt,trackIdeas),seoulDay(builtAt));
projects.last_success=research.sources.find(source=>source.id==='arxiv')?.last_success||null;
const projectHistoryFile=path.join(root,'data/project-history.json');
const projectHistory=JSON.parse(await fs.readFile(projectHistoryFile,'utf8'));
projectHistory[projects.day]=projectSnapshot(projects);
if(process.env.SAVE_PROJECT_HISTORY==='true')await fs.writeFile(projectHistoryFile,JSON.stringify(projectHistory,null,2)+'\n');
projects.history=Object.fromEntries(Object.entries(projectHistory).filter(([day])=>day<projects.day));
await fs.writeFile(path.join(output,'security-projects.json'),JSON.stringify(projects));
console.log(`Daily projects (${projects.day} KST): ${projects.picks.map(pick=>pick.id).join(', ')}`);

const robotics=JSON.parse(await fs.readFile(path.join(root,'data/robotics-security.json'),'utf8'));
robotics.archive=JSON.parse(await fs.readFile(path.join(root,'data/robotics-conferences.json'),'utf8'));
await attachSummaries(robotics.archive);
await fs.writeFile(path.join(output,'robotics-security.json'),JSON.stringify(await attachSummaries(robotics)));

const network=JSON.parse(await fs.readFile(path.join(root,'data/network-security.json'),'utf8'));
network.archive=JSON.parse(await fs.readFile(path.join(root,'data/network-conferences.json'),'utf8'));
await attachSummaries(network.archive);
await fs.writeFile(path.join(output,'network-security.json'),JSON.stringify(await attachSummaries(network)));

// Data files have stable URLs (no content hash in the name), so returning visitors can be
// served a stale cached copy after a deploy — the section shows up but its new docs don't.
// Append each data file's content hash as a ?v= query to its fetch() in the emitted scripts,
// so any data change busts the browser cache while unchanged data still caches.
let history={};
try{history=bookmarkHistory(root);}catch(error){console.warn('Bookmark history unavailable:',error.message);}
await fs.writeFile(path.join(output,'bookmark-history.json'),JSON.stringify(history));
await fs.copyFile(path.join(root,'data/security-news.json'),path.join(output,'security-news.json'));
const dataFiles=['documents.json','research.json','security-projects.json','robotics-security.json','network-security.json','security-news.json','bookmark-history.json'];
const dataRev=new Map();
for(const file of dataFiles){
 const hash=createHash('sha256').update(await fs.readFile(path.join(output,file))).digest('hex').slice(0,12);
 dataRev.set(file,`${file}?v=${hash}`);
}
const webFiles=['index.html','style.css','app.js','agents.js','projects.js','project-ideas.js','project-store.js','diagrams.js','theme.js','research.js','robotics.js','network-security.js','robotics-archive.js','ai-topics.js','bookmark-store.js','bookmarks.js','paper-recommendations.js','daily-updates.js','security-news.js','home-updates.js','research-tldr.js','translation.js'];
webFiles.push('view-state.js','learning-store.js','personal-backup.js','workspace.js','study.js','search.js');
const webContents=new Map(await Promise.all(webFiles.map(async file=>[file,await fs.readFile(path.join(root,'web',file),'utf8')])));
const revision=createHash('sha256').update([...webContents.values(),...dataRev.values()].join('\0')).digest('hex').slice(0,12);
const assetNames=new Map(webFiles.filter(file=>file!=='index.html').map(file=>[file,file.replace(/(\.[^.]+)$/,`.${revision}$1`)]));
for(const [file,original] of webContents){
 let content=original;
 for(const [name,versioned] of [...assetNames,...dataRev]){
  for(const quote of ["'",'"'])content=content.replaceAll(quote+'./'+name+quote,quote+'./'+versioned+quote);
 }
 await fs.writeFile(path.join(output,assetNames.get(file)||file),content);
}
console.log(`Cache-busted ${dataRev.size} data files.`);
