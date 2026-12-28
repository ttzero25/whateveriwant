import {readBookmarks} from './bookmark-store.js';
import {loadCatalog,recoverBookmarks} from './bookmarks.js';
import {rankProjects,byTrend,tracks,trackIdeas,generalIdeas,dailyDigest} from './project-ideas.js';
import {seoulDay} from './daily-updates.js';

const groups={ai:['AI · ML','AI & ML'],robotics:['로봇 · 차량','Robotics & vehicles'],network:['네트워크 · 보안','Network & security']};

async function loadDigest(){
 const response=await fetch('./security-projects.json',{cache:'no-cache',signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('Project digest unavailable');
 const digest=await response.json();
 if(!Object.keys(tracks).every(group=>digest.picks.some(pick=>pick.group===group&&trackIdeas.some(idea=>idea.group===group&&idea.id===pick.id))))throw Error('Outdated or incomplete project digest');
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

function projectCard({idea,sources,recent},mode,translate,pick){
 const card=document.createElement('article');
 card.className='project-card';card.dataset.project=idea.id;
 if(pick){
  card.classList.add('daily-pick');
  if(!recent.length&&pick.related)recent=[{...pick.related,kind:'preprint'}];
 }
 const personalized=sources.length>0&&mode!=='recent'&&mode!=='daily';
 const trend=translate(`최근 30일 · 관련 ${recent.length}편`,`${recent.length} related in 30 days`);
 const why=personalized?translate(`★ 북마크 ${sources.length}건`,`★ Saved: ${sources.length}`):recent.length?trend:translate('기본 제안','Starter idea');
 const label=pick?translate('일일 추천','Daily pick'):translate(...(tracks[idea.group]||groups[idea.group]));
 card.innerHTML=`<div class="project-meta"><strong>${label}${idea.securityDesign?translate(' · 보안 접목',' · Security focus'):''}</strong><span>${translate(`약 ${idea.hours}시간`,`~${idea.hours} h`)}</span><span>${idea.stack}</span></div>
  <h3 class="project-title">${translate(...idea.title)}</h3><p>${translate(...idea.brief)}</p>
  <div class="project-reason"><strong>${why}</strong>${personalized&&recent.length?`<span>${trend}</span>`:''}</div>
  <details><summary>${translate('실험 계획 보기','Experiment plan')}</summary>
   ${idea.lens?`<h4>${translate('논문에서 가져온 아이디어','From paper to experiment')}</h4><p>${translate(...idea.lens)}</p>`:''}
   <h4>${translate('첫 구현','First build')}</h4><p>${translate(...idea.start)}</p>
   <h4>${translate('무엇을 측정할까?','What to measure')}</h4><p>${translate(...idea.check)}</p>
   <button type="button" class="chip">${translate('계획서 다운로드','Download plan')} .md ↓</button></details>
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
 card.querySelector('button').addEventListener('click',()=>downloadPlan(idea,papers,translate));
 return card;
}

export async function renderProjects(main,lang,section){
 const translate=(ko,en)=>lang==='en'?en:ko;
 const archive=section==='archive';
 const single=Object.hasOwn(tracks,section);
 const title=archive?translate('일반 토이 프로젝트','General projects'):translate('토이 프로젝트 추천','Project ideas');
 const description=archive?translate('AI·로봇·네트워크의 일반 실험을 모아 두었어요.','Explore general AI, robotics and networking experiments.'):
  section==='agents'?translate('도구 선택과 역할 분담부터 기억 만료와 실행 승인까지, AI 에이전트를 직접 설계해 보세요. 보안 접목 프로젝트에서는 작업 성공률과 정보 보호를 함께 평가합니다.','Design AI agents that choose tools, share work, expire memories and request approval. Security projects measure task success alongside safeguards.'):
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
 const daily=archive?null:digest||dailyDigest(ranked,seoulDay(now));
 const dailyPicks=new Map(daily?.picks.map(pick=>[pick.id,pick]));
 const modes={all:translate('전체 주제','All topics'),saved:translate('북마크 기반','From bookmarks'),recent:translate('최근 연구','Recent research')};
 const filters=archive||single?modes:{daily:translate('일일 추천','Daily picks'),...modes};
 const warnings=[];
 if(unreadable)warnings.push(translate('북마크를 읽을 수 없어 개인화를 제외했어요.','Could not read bookmarks. Personalization is off.'));
 if(recovered.length<missingCount)warnings.push(translate('제목을 찾지 못한 예전 북마크는 제외했어요.','Older bookmarks without titles were skipped.'));
 if(partial)warnings.push(translate('일부 연구 목록을 불러오지 못했어요. 기본 논문과 읽을 수 있는 자료만 표시합니다.','Some feeds are unavailable. Showing core references and available matches.'));
 if(!archive&&!digest)warnings.push(translate('배포된 추천을 읽지 못해 보유한 자료로 다시 골랐어요.','The published picks are unavailable. Using local matches.'));
 const methodology=archive?translate('북마크와 일치하는 주제가 없으면 논문 지도를 제안합니다. 일반 실험은 세 Watch의 논문을 참고합니다.','Unmatched bookmarks suggest a research map. General projects draw on all three Watch feeds.'):translate('한국 날짜를 기준으로 매일 분야별 실험을 순환합니다. AI 에이전트 설계는 10일 중 4일에 보안 접목 프로젝트를 하나씩 소개합니다. 그 외에는 AI Watch에서 최근 관련 논문이 있는 주제를 우선합니다. 일치하는 논문이 없으면 기본 참고 논문을 표시합니다. 공고일은 최초 제출일과 다를 수 있어요.','Picks rotate daily on Korean time. Four days in each ten-day agent design cycle feature a security project. Otherwise we prefer topics with recent matches in AI Watch. Without a match we use the core paper. Announcement dates may differ from first submission.');
 results.innerHTML=`${warnings.length?`<p class="feed-warning" role="alert">${warnings.join(' ')} <button class="chip" id="retry-projects">${translate('다시 시도','Retry')}</button></p>`:''}
  <div class="archive-filters project-filters"><div class="research-pills" role="group" aria-label="${translate('추천 기준','Recommendation source')}">
   ${Object.entries(filters).map(([key,label])=>`<button type="button" class="chip" data-mode="${key}">${label}</button>`).join('')}</div>
   ${section==='agents'?`<label class="project-scope"><input type="checkbox" id="project-secure">${translate('보안 접목만 보기','Security projects only')}</label>`:''}
   ${archive?`<label>${translate('분야','Topic')}<select id="project-topic"><option value="all">${translate('전체','All')}</option>${Object.entries(groups).map(([key,label])=>`<option value="${key}">${translate(...label)}</option>`).join('')}</select></label>`:'<span id="project-date"></span>'}
   <label class="project-bookmark" hidden>${translate('기준 글','Seed')}<select id="project-bookmark"><option value="">${translate('모든 북마크','All bookmarks')}</option></select></label></div>
  <div class="project-status"><span role="status" id="project-count"></span><details><summary>${translate('추천 기준','How this works')}</summary><p>${methodology} ${translate('북마크는 이 브라우저에서 원 논문·제목·태그 순으로 비교합니다. 최근 연구는 30일(UTC) 안에 게시·공고된 논문의 제목을 자동 매칭해 중복 없이 많은 순으로 표시합니다.','Bookmarks are matched locally by reference, title and tags. Recent research ranks topics by distinct title matches published or announced in the past 30 days (UTC).')}</p></details></div>
  <div class="research-results" id="project-list"></div>
  ${archive?'':`<div class="watch-reading"><a href="#/projects/archive">${translate('일반 프로젝트 모음 · AI, 로봇, 네트워크','General projects · AI, robotics and networking')} →</a></div>`}`;
 if(daily){
  const refreshed=digest?.last_success?` · ${translate('arXiv 수집','arXiv checked')} ${seoulDay(digest.last_success)}`:'';
  results.querySelector('#project-date').textContent=`${translate('추천일','Picks')} ${daily.day} KST${refreshed}`;
 }
 const list=results.querySelector('#project-list'),topic=results.querySelector('#project-topic');
 const seed=results.querySelector('#project-bookmark');
 const secure=results.querySelector('#project-secure');
 if(secure)secure.checked=location.hash==='#/projects/agents/security';
 bookmarks.forEach((entry,index)=>seed.add(new Option(entry.title,String(index))));
 let mode=section==='saved'?'saved':archive||single?'all':'daily';
 function update(){
  seed.parentElement.hidden=mode!=='saved'||bookmarks.length<2;
  const rows=mode==='saved'&&seed.value?rank([bookmarks[Number(seed.value)]]):ranked;
  const active=single?section:topic?.value||'all';
  const picks=mode==='all'||mode==='daily'?dailyPicks:new Map();
  const matches=rows.filter(row=>{
   if(active!=='all'&&row.idea.group!==active)return false;
   if(secure?.checked&&!row.idea.securityDesign)return false;
   if(mode==='daily')return picks.has(row.idea.id);
   if(mode==='saved')return row.sources.length;
   return mode!=='recent'||row.recent.length;
  });
  if(mode==='recent')matches.sort(byTrend);
  if(single&&mode==='all')matches.sort((left,right)=>Number(picks.has(right.idea.id))-Number(picks.has(left.idea.id)));
  for(const button of results.querySelectorAll('[data-mode]')){
   const active=mode===button.dataset.mode;
   button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));
  }
  results.querySelector('#project-count').textContent=translate(`프로젝트 ${matches.length}개`,`${matches.length} project${matches.length===1?'':'s'}`);
  const makeCard=row=>projectCard(row,mode,translate,picks.get(row.idea.id));
  list.replaceChildren();
  if(archive)list.append(...matches.map(makeCard));
  else for(const [key,label] of Object.entries(tracks)){
   const group=matches.filter(row=>row.idea.group===key);
   if(!group.length)continue;
   const column=document.createElement('section');column.className='project-column';column.dataset.track=key;
   column.innerHTML=`<h2>${translate(...label)}</h2>`;
   column.append(...group.map(makeCard));list.append(column);
  }
  list.classList.toggle('one-track',!archive&&list.childElementCount===1);
  if(matches.length)return;
  const message=mode==='saved'?translate('이 분야와 연결된 북마크가 없어요. Watch에서 관심 있는 글에 ☆를 눌러 보세요.','No bookmarks match this topic. Save a Watch entry with ☆ to get started.'):translate('최근 30일간 일치하는 논문이 없어요. 전체 주제에서 기본 실험을 살펴보세요.','No matching papers in the last 30 days. Choose All topics for starter ideas.');
  list.innerHTML=`<div class="empty">${message}</div>`;
 }
 topic?.addEventListener('change',update);
 secure?.addEventListener('change',()=>{
  history.replaceState(history.state,'',secure.checked?'#/projects/agents/security':'#/projects/agents');
  update();
 });
 seed.addEventListener('change',()=>{if(topic)topic.value='all';update();});
 for(const button of results.querySelectorAll('[data-mode]'))button.addEventListener('click',()=>{mode=button.dataset.mode;update();});
 results.querySelector('#retry-projects')?.addEventListener('click',()=>renderProjects(main,lang,section));
 update();
}
