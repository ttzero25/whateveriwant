import {readBookmarks} from './bookmark-store.js';
import {loadCatalog,recoverBookmarks} from './bookmarks.js';
import {rankProjects,byTrend,tracks,agentTypes,ideas,trackIdeas,generalIdeas,dailyDigest,dailyOptions,difficulty} from './project-ideas.js';
import {currentView,rememberView} from './view-state.js';
import {pastProjects,readProgress,setProgress,rememberAlternatives} from './project-store.js';
import {seoulDay} from './daily-updates.js';

const groups={ai:['AI · ML','AI & ML'],robotics:['로봇 · 차량','Robotics & vehicles'],network:['네트워크 · 보안','Network & security']};
const levels={starter:['초급','Beginner'],intermediate:['중급','Intermediate'],advanced:['고급','Advanced']};

async function loadDigest(){
 const response=await fetch('./security-projects.json',{cache:'no-cache',signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('Project digest unavailable');
 const digest=await response.json();
 const complete=(picks,labels,field)=>Array.isArray(picks)&&picks.length===Object.keys(labels).length&&Object.keys(labels).every(key=>{
  const pick=picks.find(entry=>entry[field]===key);
  return pick&&trackIdeas.some(idea=>idea.id===pick.id&&idea.group===pick.group&&idea.agentType===pick.agentType);
 });
 if(!complete(digest.picks,tracks,'group')||!complete(digest.agentPicks,agentTypes,'agentType')||
  !digest.agentPicks.some(agent=>digest.picks.some(pick=>pick.id===agent.id)))throw Error('Outdated or incomplete project digest');
 return digest;
}

function downloadPlan(idea,papers,translate){
 const references=papers.map(paper=>`- ${paper.title.replace(/[\\<>[\]`*_]/g,'\\$&')} (${paper.credit})\n  <${paper.url}>`).join('\n');
 const notes=[`# ${translate(...idea.title)}`,idea.stack,translate(...idea.brief),...(idea.lens?[translate(...idea.lens)]:[]),`## ${translate('실험 계획','Experiment plan')}`,
  `- [ ] ${translate(...idea.start)}\n- [ ] ${translate(...idea.check)}`,`## ${translate('참고 논문','References')}`,references,`## ${translate('결과와 한계','Results and limitations')}\n`];
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([notes.join('\n\n')],{type:'text/markdown;charset=utf-8'}));
 link.download=`${idea.id}.md`;
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}

function progressLabel(button,status,translate){
 const active=button.dataset.status===status;
 button.setAttribute('aria-pressed',String(active));
 if(button.dataset.status==='completed'){
  button.textContent=active?translate('✓ 완료','✓ Completed'):translate('완료로 표시','Mark complete');
  button.title=active?translate('완료 표시 해제','Remove from completed'):button.textContent;
 }else{
  button.textContent=active?translate('✓ 진행 중','✓ In progress'):translate('진행 중으로 표시','Mark in progress');
  button.title=active?translate('진행 중 표시 해제','Remove from in progress'):button.textContent;
 }
 button.setAttribute('aria-label',button.title);
}

function projectCard({idea,sources,recent},mode,translate,pick,status){
 const card=document.createElement('article');
 card.className='project-card';card.dataset.project=idea.id;
 const historical=mode==='history';
 if(historical)recent=[];
 if(pick){
  card.classList.add('daily-pick');
  if(!recent.length&&pick.related)recent=[{...pick.related,kind:'preprint'}];
 }
 const personalized=sources.length>0&&(mode==='saved'||mode==='all');
 const trend=historical?translate('추천 당시 관련 논문','Related at the time'):translate(`최근 30일 · 관련 ${recent.length}편`,`${recent.length} related in 30 days`);
 const why=personalized?translate(`★ 북마크 ${sources.length}건`,`★ Saved: ${sources.length}`):recent.length?trend:translate('기본 제안','Starter idea');
 const label=historical?translate('지난 추천','Past pick'):pick?translate('일일 추천','Daily pick'):translate(...(tracks[idea.group]||groups[idea.group]));
 const subtype=idea.agentType?` · ${translate(...agentTypes[idea.agentType])}`:'';
 card.innerHTML=`<div class="project-meta"><strong>${label}${subtype}</strong><span>${translate(...levels[difficulty(idea)])} · ${translate(`약 ${idea.hours}시간`,`~${idea.hours} h`)}</span><span>${idea.stack}</span></div>
  <h3 class="project-title">${translate(...idea.title)}</h3><p>${translate(...idea.brief)}</p>
  <div class="project-reason"><strong>${why}</strong>${personalized&&recent.length?`<span>${trend}</span>`:''}
   <div class="project-actions" role="group" aria-label="${translate('프로젝트 상태','Project status')}">
    <button type="button" class="chip project-progress" data-status="progress"></button>
    <button type="button" class="chip project-complete" data-status="completed"></button>
   </div></div>
  <a class="work-open" href="#/projects/work/${idea.id}">${translate('작업 공간 열기','Open workspace')} →</a>
  <details><summary>${translate('실험 계획 보기','Experiment plan')}</summary>
   ${idea.lens?`<h4>${translate('논문에서 가져온 아이디어','From paper to experiment')}</h4><p>${translate(...idea.lens)}</p>`:''}
   <h4>${translate('첫 구현','First build')}</h4><p>${translate(...idea.start)}</p>
   <h4>${translate('무엇을 측정할까?','What to measure')}</h4><p>${translate(...idea.check)}</p>
   <button type="button" class="chip project-download">${translate('계획서 다운로드','Download plan')} .md ↓</button></details>
  <div class="project-papers"><h4>${translate('참고 논문','References')}</h4></div>`;
 if(personalized){
  const example=document.createElement('span');example.className='project-seed';
  const {entry,weight}=sources[0];
  const reason=weight===5?translate('저장한 논문','Saved paper'):weight===0?translate('지도에 넣어 볼 글','Start your map with'):weight===1?translate('관련 주제','Shared topic'):translate('관련 글','Related bookmark');
  example.textContent=`${reason} · ${entry.title}`;
  card.querySelector('.project-reason').append(example);
 }
 const papers=[idea.paper,...recent.map(match=>({title:match.title,url:match.url,credit:`Watch · ${match.kind==='preprint'?translate('프리프린트 공고','Preprint announced'):match.name} · ${match.date}`}))];
 const references=card.querySelector('.project-papers');
 const extra=document.createElement('details');
 papers.forEach((paper,index)=>{
  const link=document.createElement('a');link.href=paper.url;link.target='_blank';link.rel='noopener noreferrer';link.lang='en';
  const credit=document.createElement('small');credit.textContent=paper.credit;
  link.append(credit,paper.title+' ↗');
  (index<2?references:extra).append(link);
 });
 if(recent.length>1){
  const summary=document.createElement('summary');
  summary.textContent=translate(`관련 논문 ${recent.length-1}편 더 보기`,`More related papers (${recent.length-1})`);
  extra.prepend(summary);references.append(extra);
 }
 for(const button of card.querySelectorAll('[data-status]'))progressLabel(button,status,translate);
 card.querySelector('.project-download').addEventListener('click',()=>downloadPlan(idea,papers,translate));
 return card;
}

function setupProgress(results,ranked,translate,onChange){
 const panel=results.querySelector('.progress-panel');
 const message=results.querySelector('#progress-error');
 let current=new Map();
 try{current=readProgress();}catch{message.hidden=false;}
 function refreshGroup(status){
  const group=panel.querySelector(`#project-${status}`);
  const entries=group.querySelector('.progress-entries');
  for(const entry of entries.querySelectorAll('details[data-id]'))if(current.get(entry.dataset.id)!==status)entry.remove();
  for(const [id,value] of current){
   if(value!==status)continue;
   if(entries.querySelector(`[data-id="${id}"]`))continue;
   const idea=ideas.find(item=>item.id===id);
   const entry=document.createElement('details');entry.dataset.id=id;
   const summary=document.createElement('summary');summary.textContent=translate(...idea.title);
   entry.append(summary);entries.append(entry);
   entry.addEventListener('toggle',()=>{
    if(!entry.open||entry.querySelector('.project-card'))return;
    const row=ranked.find(item=>item.idea.id===id)||{idea,sources:[],recent:[]};
    entry.append(projectCard(row,'progress',translate,null,status));
   });
  }
  const count=entries.childElementCount;
  group.hidden=!count;
  group.querySelector('h2').textContent=status==='completed'?translate(`완료한 프로젝트 ${count}개`,`Completed (${count})`):translate(`진행 중인 프로젝트 ${count}개`,`In progress (${count})`);
 }
 function refresh(){
  panel.hidden=!current.size;
  refreshGroup('progress');
  refreshGroup('completed');
 }
 results.addEventListener('click',event=>{
  const button=event.target.closest('.project-actions [data-status]');
  if(!button)return;
  const id=button.closest('[data-project]').dataset.project;
  const status=button.dataset.status;
  try{current=setProgress(id,current.get(id)===status?null:status);}catch{message.hidden=false;return;}
  message.hidden=true;
  refresh();
  onChange();
  for(const toggle of results.querySelectorAll(`[data-project="${id}"] [data-status]`))progressLabel(toggle,current.get(id),translate);
  if(!button.isConnected){
   const target=panel.querySelector(`#project-progress [data-id="${id}"]>summary, #project-completed:not([hidden])>summary`)
    ||results.querySelector(`#project-list [data-project="${id}"] [data-status="${status}"]`)
    ||results.querySelector('[data-mode][aria-pressed=true]');
   target?.focus({preventScroll:true});
  }
 });
 refresh();
 return id=>current.get(id);
}

export async function renderProjects(main,lang,section){
 const translate=(ko,en)=>lang==='en'?en:ko;
 const archive=section==='archive';
 const agents=section==='agents';
 const single=Object.hasOwn(tracks,section);
 const title=archive?translate('일반 토이 프로젝트','General projects'):translate('토이 프로젝트 추천','Project ideas');
 const description=archive?translate('AI·로봇·네트워크의 일반 실험을 모아 두었어요.','Explore general AI, robotics and networking experiments.'):
  agents?translate('세 유형에서 매일 하나씩 추천합니다. 일반 설계는 에이전트의 동작을 구현하고, Offensive는 모의 게임과 가상 기록에서 실패를 찾고, Defensive는 예방 장치를 설계합니다.','Get one daily pick per type. Build agent behavior in General design, study failures in games and synthetic traces in Offensive, and design safeguards in Defensive.'):
  section==='ai-ml'?translate('자전거 수요 예측부터 영화 추천까지, 직접 모델을 학습하고 결과를 비교하는 AI/ML 실험을 매일 하나씩 추천합니다.','From bike demand forecasts to movie recommendations, train models and compare their results with a new AI/ML pick each day.'):
  translate('AI 에이전트 설계, LLM 보안, AI/ML에서 매일 논문 기반 프로젝트를 하나씩 추천합니다.','Get one paper-inspired project each day for AI agent design, LLM security and AI/ML.');
 document.title=`${title} — whateveriwant`;
 document.querySelector('#breadcrumb').textContent=title;
 main.innerHTML=`<header class="research-intro project-intro"><div class="eyebrow">PROJECT LAB</div><h1>${title}</h1>
  <p>${description}</p>
  <div class="watch-reading">${single||archive?`<a href="#/projects">← ${translate('분야별 일일 추천','All daily picks')}</a>`:''}<a href="#/bookmarks">${translate('내 북마크','My bookmarks')} →</a><a href="#/research">AI Research Watch →</a>${archive?'<a href="#/robotics-security">ROS Watch →</a><a href="#/network-security">Network Watch →</a>':''}</div></header>
  ${archive?'':`<nav class="project-tracks" aria-label="${translate('프로젝트 분야','Project track')}">${Object.entries(tracks).map(([key,label])=>`<a href="#/projects/${key}" ${section===key?'aria-current="page"':''}>${translate(...label)}</a>`).join('')}</nav>`}
  <section id="project-results"><p role="status">${translate('북마크와 연구 동향을 비교하고 있어요…','Matching bookmarks and research…')}</p></section>`;
 const results=main.querySelector('#project-results');
 const [{items,partial},digest]=await Promise.all([loadCatalog(),archive?null:loadDigest().catch(()=>null)]);
 if(!results.isConnected)return;
 let saved=[],unreadable=false;
 try{saved=[...readBookmarks().values()];}catch{unreadable=true;}
 const missing=new Set(saved.filter(entry=>!entry.title).map(entry=>entry.entry_id));
 const missingCount=missing.size;
 const recovered=missingCount?await recoverBookmarks(missing,items):[];
 if(!results.isConnected)return;
 const bookmarks=[...saved.filter(entry=>entry.title),...recovered];
 const now=Date.now();
 const catalog=archive?items:items.filter(item=>item.watch==='ai-feed');
 const rank=entries=>rankProjects(entries,catalog,now,archive?generalIdeas:trackIdeas);
 const ranked=rank(bookmarks);
 const today=seoulDay(now);
 const daily=archive?null:digest?.day===today?digest:dailyDigest(ranked,today);
 const {past,storageError}=daily?pastProjects(digest,daily):{past:new Map()};
 const modes={all:translate('전체 주제','All topics'),saved:translate('북마크 기반','From bookmarks'),recent:translate('최근 연구','Recent research')};
 const filters=archive?modes:{daily:translate('일일 추천','Daily picks'),history:translate('지난 추천','Past picks'),...modes};
 const types={all:['전체','All'],...agentTypes};
 const route=location.hash.split('/')[3];
 let agentType=route==='security'?'defensive':Object.hasOwn(agentTypes,route)?route:'all';
 const warnings=[];
 if(storageError)warnings.push(translate('이 브라우저의 추천 기록을 읽거나 저장할 수 없어요.','Could not read or save picks in this browser.'));
 if(unreadable)warnings.push(translate('북마크를 읽을 수 없어 개인화를 제외했어요.','Could not read bookmarks. Personalization is off.'));
 if(recovered.length<missingCount)warnings.push(translate('제목을 찾지 못한 예전 북마크는 제외했어요.','Older bookmarks without titles were skipped.'));
 if(partial)warnings.push(translate('일부 연구 목록을 불러오지 못했어요. 기본 논문과 읽을 수 있는 자료만 표시합니다.','Some feeds are unavailable. Showing core references and available matches.'));
 if(!archive&&!digest)warnings.push(translate('배포된 추천을 읽지 못해 보유한 자료로 다시 골랐어요.','The published picks are unavailable. Using local matches.'));
 const methodology=archive?translate('북마크와 일치하는 주제가 없으면 논문 지도를 제안합니다. 일반 실험은 세 Watch의 논문을 참고합니다.','Unmatched bookmarks suggest a research map. General projects draw on all three Watch feeds.'):translate('한국 날짜를 기준으로 에이전트 설계는 유형별로 한 주제씩 순환합니다. 전체 추천에는 월·목·토에 일반 설계, 화·금에 Offensive, 수·일에 Defensive를 소개합니다. LLM 보안과 AI/ML은 최근 관련 논문이 있는 주제를 우선합니다. 공고일은 최초 제출일과 다를 수 있어요.','Agent picks rotate daily by type on Korean time. The overview features General design on Mon/Thu/Sat, Offensive on Tue/Fri and Defensive on Wed/Sun. LLM security and AI/ML favor recent matches. Announcement dates may differ from first submission.');
 results.innerHTML=`${warnings.length?`<p class="feed-warning" role="alert">${warnings.join(' ')} <button class="chip" id="retry-projects">${translate('다시 시도','Retry')}</button></p>`:''}
  <p id="progress-error" class="feed-warning" role="alert" hidden>${translate('이 브라우저에서 진행 상태를 읽거나 저장할 수 없어요.','Could not read or save progress in this browser.')}</p>
  <div class="progress-panel" hidden>
   <section id="project-progress" hidden><h2></h2><div class="progress-entries"></div></section>
   <details id="project-completed" hidden><summary><h2></h2></summary><div class="progress-entries"></div></details>
   <span>${translate('이 브라우저에만 저장','Saved in this browser only')}</span>
  </div>
  ${agents?`<div class="project-types" role="group" aria-label="${translate('에이전트 설계 유형','Agent design type')}">
   ${Object.entries(types).map(([key,label])=>`<button type="button" data-agent-type="${key}">${translate(...label)}</button>`).join('')}</div>`:''}
  <div class="archive-filters project-filters"><div class="research-pills" role="group" aria-label="${translate('추천 기준','Recommendation source')}">
   ${Object.entries(filters).map(([key,label])=>`<button type="button" class="chip" data-mode="${key}">${label}</button>`).join('')}</div>
   ${archive?`<label>${translate('분야','Topic')}<select id="project-topic"><option value="all">${translate('전체','All')}</option>${Object.entries(groups).map(([key,label])=>`<option value="${key}">${translate(...label)}</option>`).join('')}</select></label>`:`<span id="project-date"></span><label class="project-history" hidden>${translate('추천일','Picks')}<select id="project-day"></select> KST</label>`}
   <label class="project-bookmark" hidden>${translate('기준 글','Seed')}<select id="project-bookmark"><option value="">${translate('모든 북마크','All bookmarks')}</option></select></label></div>
  <div class="project-status"><span role="status" id="project-count"></span><details><summary>${translate('추천 기준','How this works')}</summary><p>${methodology} ${translate('북마크는 이 브라우저에서 원 논문·제목·태그 순으로 비교합니다. 최근 연구는 30일(UTC) 안에 게시·공고된 논문의 제목을 자동 매칭해 중복 없이 많은 순으로 표시합니다.','Bookmarks are matched locally by reference, title and tags. Recent research ranks topics by distinct title matches published or announced in the past 30 days (UTC).')}</p></details></div>
  <div class="archive-filters project-options">
   <label>${translate('난이도','Difficulty')} <select id="project-level"><option value="">${translate('전체','All')}</option>${Object.entries(levels).map(([key,label])=>`<option value="${key}">${translate(...label)}</option>`).join('')}</select></label>
   <label>${translate('소요 시간','Duration')} <select id="project-hours"><option value="">${translate('전체','All')}</option>${[3,4,5,6].map(hours=>`<option value="${hours}">${translate(`${hours}시간 이내`,`Up to ${hours}h`)}</option>`).join('')}</select></label>
   <div class="daily-options">
    <label><input type="checkbox" id="skip-progress" checked> ${translate('진행 중 제외','Skip in progress')}</label>
    <label><input type="checkbox" id="skip-completed" checked> ${translate('완료 제외','Skip completed')}</label>
    <button class="chip" id="next-projects">${translate('다른 추천','Other picks')} ↻</button>
   </div>
  </div>
  <div class="research-results" id="project-list"></div>
  ${archive?'':`<div class="watch-reading"><a href="#/projects/archive">${translate('일반 프로젝트 모음 · AI, 로봇, 네트워크','General projects · AI, robotics and networking')} →</a></div>`}`;
 const statusOf=setupProgress(results,ranked,translate,()=>{if(mode==='daily'){offset=0;update();}});
 const day=results.querySelector('#project-day');
 if(daily){
  for(const [key,entry] of past){
   const extra=key.endsWith(':alternatives');
   if(extra&&!(agents?entry.agentPicks:entry.picks).some(pick=>!single||trackIdeas.find(idea=>idea.id===pick.id)?.group===section))continue;
   const suffix=extra?translate('다른 추천','Other picks'):translate('방문 당시','As seen');
   const label=key===entry.day?entry.day:`${entry.day} · ${suffix}`;
   day.add(new Option(label,key));
  }
  day.addEventListener('change',update);
  const refreshed=digest?.last_success?` · ${translate('arXiv 수집','arXiv checked')} ${seoulDay(digest.last_success)}`:'';
  results.querySelector('#project-date').textContent=`${translate('추천일','Picks')} ${daily.day} KST${refreshed}`;
 }
 const list=results.querySelector('#project-list'),topic=results.querySelector('#project-topic');
 const seed=results.querySelector('#project-bookmark');
 const typeButtons=results.querySelectorAll('[data-agent-type]');
 bookmarks.forEach((entry,index)=>seed.add(new Option(entry.title,String(index))));
 const savedView=currentView();
 let mode=Object.hasOwn(filters,savedView.mode)?savedView.mode:section==='saved'?'saved':archive||single?'all':'daily';
 if(unreadable&&mode==='saved')mode=single||archive?'all':'daily';
 const level=results.querySelector('#project-level'),hours=results.querySelector('#project-hours');
 const progress=results.querySelector('#skip-progress'),completed=results.querySelector('#skip-completed');
 const next=results.querySelector('#next-projects');
 for(const input of [topic,day,level,hours]){
  if(input===day&&mode!=='history'&&savedView.date!==today)continue;
  if(input&&[...input.options].some(option=>option.value===savedView[input.id]))input.value=savedView[input.id];
 }
 const savedIndex=bookmarks.findIndex(entry=>entry.entry_id===savedView.seed);
 if(savedIndex>=0)seed.value=String(savedIndex);
 progress.checked=savedView.progress!==false;
 completed.checked=savedView.completed!==false;
 let offset=savedView.date===today?savedView.offset||0:0;
 next.addEventListener('click',()=>{offset++;update();});
 for(const input of [level,hours,progress,completed])input.addEventListener('change',()=>{offset=0;update();});
 function update(){
  rememberView({mode,date:today,offset,seed:bookmarks[seed.value]?.entry_id,progress:progress.checked,completed:completed.checked,
   'project-level':level.value,'project-hours':hours.value,'project-day':day?.value,'project-topic':topic?.value});
  results.querySelector('.daily-options').hidden=mode!=='daily';
  results.querySelector('.project-options').hidden=mode==='history';
  seed.parentElement.hidden=mode!=='saved'||bookmarks.length<2;
  if(day){
   day.parentElement.hidden=mode!=='history'||!past.size;
   results.querySelector('#project-date').hidden=mode==='history';
  }
  const rows=mode==='saved'&&seed.value?rank([bookmarks[Number(seed.value)]]):ranked;
  const active=single?section:topic?.value||'all';
  const selected=mode==='history'?past.get(day.value):mode==='all'||mode==='daily'?daily:null;
  const featured=agents?selected?.agentPicks:selected?.picks;
  let picks=new Map(featured?.map(pick=>[pick.id,pick]));
  let matches=rows.filter(row=>{
   if(active!=='all'&&row.idea.group!==active)return false;
   if(agents&&agentType!=='all'&&row.idea.agentType!==agentType)return false;
   if(mode==='history')return picks.has(row.idea.id);
   if(level.value&&level.value!==difficulty(row.idea)||hours.value&&row.idea.hours>Number(hours.value))return false;
   if(mode==='daily'){
    const status=statusOf(row.idea.id);
    return !(progress.checked&&status==='progress'||completed.checked&&status==='completed');
   }
   if(mode==='saved')return row.sources.length;
   return mode!=='recent'||row.recent.length;
  });
  if(mode==='daily'){
   const options=dailyOptions(featured,matches,agents,offset);
   picks=options.selected;
   next.disabled=!options.hasMore;
   matches=matches.filter(row=>picks.has(row.idea.id));
   if(!storageError&&matches.some(row=>!featured.some(pick=>pick.id===row.idea.id))){
    try{rememberAlternatives(today,matches,agents);}
    catch{results.querySelector('#progress-error').hidden=false;}
   }
  }
  if(mode==='recent')matches.sort(byTrend);
  if(single&&mode==='all')matches.sort((left,right)=>Number(picks.has(right.idea.id))-Number(picks.has(left.idea.id)));
  for(const button of typeButtons)button.setAttribute('aria-pressed',String(button.dataset.agentType===agentType));
  for(const button of results.querySelectorAll('[data-mode]')){
   const active=mode===button.dataset.mode;
   button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));
  }
  results.querySelector('#project-count').textContent=translate(`프로젝트 ${matches.length}개`,`${matches.length} project${matches.length===1?'':'s'}`);
  const makeCard=row=>projectCard(row,mode,translate,picks.get(row.idea.id),statusOf(row.idea.id));
  list.replaceChildren();
  if(archive)list.append(...matches.map(makeCard));
  else for(const [key,label] of Object.entries(agents?agentTypes:tracks)){
   const group=matches.filter(row=>(agents?row.idea.agentType:row.idea.group)===key);
   if(!group.length)continue;
   const column=document.createElement('section');column.className='project-column';column.dataset.track=key;
   column.innerHTML=`<h2>${translate(...label)}</h2>`;
   column.append(...group.map(makeCard));list.append(column);
  }
  list.classList.toggle('one-track',!archive&&list.childElementCount===1);
  if(matches.length)return;
  const message=mode==='history'?translate('아직 지난 추천이 없어요. 날짜가 바뀌면 오늘의 추천을 여기서 다시 볼 수 있어요.','No past picks yet. Today’s picks will be here tomorrow.'):
   mode==='daily'||level.value||hours.value?translate('조건에 맞는 프로젝트가 없어요. 필터를 변경하거나 전체 주제를 살펴보세요.','No matching projects. Change the filters or browse all topics.'):
   mode==='saved'?translate('이 분야와 연결된 북마크가 없어요. Watch에서 관심 있는 글에 ☆를 눌러 보세요.','No bookmarks match this topic. Save a Watch entry with ☆ to get started.'):translate('최근 30일간 일치하는 논문이 없어요. 전체 주제에서 기본 실험을 살펴보세요.','No matching papers in the last 30 days. Choose All topics for starter ideas.');
  list.innerHTML=`<div class="empty">${message}</div>`;
 }
 topic?.addEventListener('change',update);
 for(const button of typeButtons)button.addEventListener('click',()=>{
  agentType=button.dataset.agentType;
  history.replaceState(history.state,'',agentType==='all'?'#/projects/agents':`#/projects/agents/${agentType}`);
  update();
 });
 seed.addEventListener('change',()=>{if(topic)topic.value='all';update();});
 for(const button of results.querySelectorAll('[data-mode]'))button.addEventListener('click',()=>{mode=button.dataset.mode;update();});
 results.querySelector('#retry-projects')?.addEventListener('click',()=>renderProjects(main,lang,section));
 update();
}
