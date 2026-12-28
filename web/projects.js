import {readBookmarks} from './bookmark-store.js';
import {loadCatalog,recoverBookmarks} from './bookmarks.js';
import {rankProjects,byTrend} from './project-ideas.js';

const groups={agents:['에이전트 · 보안','Agents & security'],ai:['AI · ML','AI & ML'],robotics:['로봇 · 차량','Robotics & vehicles'],network:['네트워크 · 보안','Network & security']};

function downloadPlan(idea,papers,translate){
 const references=papers.map(paper=>`- ${paper.title.replace(/[\\<>[\]`*_]/g,'\\$&')} (${paper.credit})\n  <${paper.url}>`).join('\n');
 const notes=[`# ${translate(...idea.title)}`,idea.stack,translate(...idea.brief),`## ${translate('실험 계획','Experiment plan')}`,
  `- [ ] ${translate(...idea.start)}\n- [ ] ${translate(...idea.check)}`,`## ${translate('참고 논문','References')}`,references,`## ${translate('결과와 한계','Results and limitations')}\n`];
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([notes.join('\n\n')],{type:'text/markdown;charset=utf-8'}));
 link.download=`${idea.id}.md`;
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}

function projectCard({idea,sources,recent},mode,translate){
 const card=document.createElement('article');
 card.className='project-card';card.dataset.project=idea.id;
 const personalized=sources.length>0&&mode!=='recent';
 const trend=translate(`최근 30일 · 관련 ${recent.length}편`,`${recent.length} related in 30 days`);
 const why=personalized?translate(`★ 북마크 ${sources.length}건`,`★ Saved: ${sources.length}`):recent.length?trend:translate('기본 제안','Starter idea');
 card.innerHTML=`<div class="project-meta"><strong>${translate(...groups[idea.group])}</strong><span>${translate(`약 ${idea.hours}시간`,`~${idea.hours} h`)}</span><span>${idea.stack}</span></div>
  <h2>${translate(...idea.title)}</h2><p>${translate(...idea.brief)}</p>
  <div class="project-reason"><strong>${why}</strong>${personalized&&recent.length?`<span>${trend}</span>`:''}</div>
  <details><summary>${translate('실험 계획 보기','Experiment plan')}</summary>
   <h3>${translate('첫 구현','First build')}</h3><p>${translate(...idea.start)}</p>
   <h3>${translate('무엇을 측정할까?','What to measure')}</h3><p>${translate(...idea.check)}</p>
   <button type="button" class="chip">${translate('계획서 다운로드','Download plan')} .md ↓</button></details>
  <div class="project-papers"><h3>${translate('참고 논문','References')}</h3></div>`;
 if(personalized){
  const example=document.createElement('span');example.className='project-seed';
  const {entry,weight}=sources[0];
  const reason=weight===5?translate('저장한 논문','Saved paper'):weight===0?translate('지도에 넣어 볼 글','Start your map with'):weight===1?translate('관련 주제','Shared topic'):translate('관련 글','Related bookmark');
  example.textContent=`${reason} · ${entry.title}`;
  card.querySelector('.project-reason').append(example);
 }
 const papers=[idea.paper,...recent.map(match=>({title:match.title,url:match.url,credit:`Watch · ${match.kind==='preprint'?'Preprint':match.name} · ${match.date}`}))];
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

export async function renderProjects(main,lang){
 const translate=(ko,en)=>lang==='en'?en:ko;
 const title=translate('토이 프로젝트 추천','Project ideas');
 document.title=`${title} — whateveriwant`;
 document.querySelector('#breadcrumb').textContent=title;
 main.innerHTML=`<header class="research-intro project-intro"><div class="eyebrow">PROJECT LAB</div><h1>${title}</h1>
  <p>${translate('저장한 글을 작은 실험으로 바꿔 보세요. 북마크가 없으면 최근 30일간 Watch에서 관련 논문이 많이 나온 주제부터 보여 드려요.','Turn saved reading into small experiments. Without bookmarks, start with topics that have the most related papers in Watch over the last 30 days.')}</p>
  <div class="watch-reading"><a href="#/bookmarks">${translate('내 북마크','My bookmarks')} →</a><a href="#/research">AI Research Watch →</a><a href="#/robotics-security">ROS Watch →</a><a href="#/network-security">Network Watch →</a></div></header>
  <section id="project-results"><p role="status">${translate('북마크와 연구 동향을 비교하고 있어요…','Matching bookmarks and research…')}</p></section>`;
 const results=main.querySelector('#project-results');
 const {items,partial}=await loadCatalog();
 if(!results.isConnected)return;
 let saved=[],unreadable=false;
 try{saved=[...readBookmarks().values()];}catch{unreadable=true;}
 const missing=new Set(saved.filter(entry=>!entry.title).map(entry=>entry.entry_id));
 const missingCount=missing.size;
 const recovered=missingCount?await recoverBookmarks(missing,items):[];
 if(!results.isConnected)return;
 const bookmarks=[...saved.filter(entry=>entry.title),...recovered];
 const ranked=rankProjects(bookmarks,items);
 const modes={all:translate('추천순','For you'),saved:translate('북마크 기반','From bookmarks'),recent:translate('최근 연구','Recent research')};
 const warnings=[];
 if(unreadable)warnings.push(translate('북마크를 읽을 수 없어 개인화를 제외했어요.','Could not read bookmarks. Personalization is off.'));
 if(recovered.length<missingCount)warnings.push(translate('제목을 찾지 못한 예전 북마크는 제외했어요.','Older bookmarks without titles were skipped.'));
 if(partial)warnings.push(translate('일부 연구 목록을 불러오지 못했어요. 기본 논문과 읽을 수 있는 자료만 표시합니다.','Some feeds are unavailable. Showing core references and available matches.'));
 results.innerHTML=`${warnings.length?`<p class="feed-warning" role="alert">${warnings.join(' ')} <button class="chip" id="retry-projects">${translate('다시 시도','Retry')}</button></p>`:''}
  <div class="archive-filters project-filters"><div class="research-pills" role="group" aria-label="${translate('추천 기준','Recommendation source')}">
   ${Object.entries(modes).map(([key,label])=>`<button type="button" class="chip" data-mode="${key}">${label}</button>`).join('')}</div>
   <label>${translate('분야','Topic')}<select id="project-topic"><option value="all">${translate('전체','All')}</option>${Object.entries(groups).map(([key,label])=>`<option value="${key}">${translate(...label)}</option>`).join('')}</select></label>
   <label class="project-bookmark" hidden>${translate('기준 글','Seed')}<select id="project-bookmark"><option value="">${translate('모든 북마크','All bookmarks')}</option></select></label></div>
  <div class="project-status"><span role="status" id="project-count"></span><details><summary>${translate('추천 기준','How this works')}</summary><p>${translate('직접 고른 실험을 이 브라우저에서만 정렬합니다. 저장한 논문과 제목 키워드, 주제 태그 순으로 우선하며 일치하는 주제가 없으면 논문 지도를 제안합니다. 최근 연구는 AI·ROS·네트워크 Watch의 게시·공고일(UTC) 기준으로 제목이 관련된 논문을 중복 없이 셉니다. 날짜가 없는 학회 자료는 제외합니다. 건수는 이 사이트의 수집 범위에 한하며, Watch 논문은 자동으로 연결한 추가 읽을거리입니다.','Curated experiments are ranked locally by saved references, title keywords and topic tags. Unmatched reading suggests the research map. Recent counts use distinct title matches in AI, ROS and network Watch by publication or announcement date (UTC), excluding undated conference records. Counts reflect this collection only. Watch links are automatically matched further reading.')}</p></details></div>
  <div class="research-results" id="project-list"></div>`;
 const list=results.querySelector('#project-list'),topic=results.querySelector('#project-topic');
 const seed=results.querySelector('#project-bookmark');
 bookmarks.forEach((entry,index)=>seed.add(new Option(entry.title,String(index))));
 let mode='all';
 function update(){
  seed.parentElement.hidden=mode!=='saved'||bookmarks.length<2;
  const rows=mode==='saved'&&seed.value?rankProjects([bookmarks[Number(seed.value)]],items):ranked;
  const matches=rows.filter(row=>(topic.value==='all'||topic.value===row.idea.group)&&(mode==='all'||(mode==='saved'?row.sources.length:row.recent.length)));
  if(mode==='recent')matches.sort(byTrend);
  for(const button of results.querySelectorAll('[data-mode]')){
   const active=mode===button.dataset.mode;
   button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));
  }
  results.querySelector('#project-count').textContent=translate(`프로젝트 ${matches.length}개`,`${matches.length} project${matches.length===1?'':'s'}`);
  list.replaceChildren(...matches.map(row=>projectCard(row,mode,translate)));
  if(matches.length)return;
  const message=mode==='saved'?translate('이 분야와 연결된 북마크가 없어요. Watch에서 관심 있는 글에 ☆를 눌러 보세요.','No bookmarks match this topic. Save a Watch entry with ☆ to get started.'):translate('최근 30일간 일치하는 논문이 없어요. 추천순에서 기본 실험을 살펴보세요.','No matching papers in the last 30 days. Choose For you for starter ideas.');
  list.innerHTML=`<div class="empty">${message}</div>`;
 }
 topic.addEventListener('change',update);
 seed.addEventListener('change',()=>{topic.value='all';update();});
 for(const button of results.querySelectorAll('[data-mode]'))button.addEventListener('click',()=>{mode=button.dataset.mode;update();});
 results.querySelector('#retry-projects')?.addEventListener('click',()=>renderProjects(main,lang));
 update();
}
