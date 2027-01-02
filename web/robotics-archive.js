import {renderTLDR} from './research-tldr.js';
import {rememberView,restoreFilters} from './view-state.js';
import {aiTopics,aiPaperTags} from './ai-topics.js';
import {loadBookmarks,mergeBookmarks,setBookmark,snapshot} from './bookmark-store.js';
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const roboticsLabels={autonomy:['자율주행','Autonomous driving'],vehicle:['차량 보안','Vehicle security'],ros:['ROS·미들웨어','ROS & middleware'],physical:['Physical AI·로봇','Physical AI & robotics'],sensors:['센서·인지','Sensors & perception'],security:['보안 연구','Security research']};
function archiveData(data){
 if(data.archive)return data.archive;
 return {sources:data.conferences||[],items:(data.conferences||[]).flatMap(c=>c.items.map(i=>({...i,venue:c.id,year:c.year,tags:aiConferenceTags(i.title)})))};
}
export function aiConferenceTags(title){
 const tags=aiPaperTags(title);
 if(/secur|privacy|attack|jailbreak|prompt injection|backdoor|poison|vulnerabil|membership inference/i.test(title))tags.push('security');
 if(/safety|alignment|safeguard|misuse|interpretabil|decept/i.test(title))tags.push('safety');
 if(/eval|benchmark|robust|reliab/i.test(title))tags.push('evaluation');
 return tags.length?tags:['research'];
}
export function unifiedItems(data){
 const news=new Map();
 for(const item of data.items||[]){
  const existing=news.get(item.url);
  if(existing){if(!existing.source_ids.includes(item.source))existing.source_ids.push(item.source);continue;}
  news.set(item.url,{...item,entry_id:'news:'+item.url,entry_kind:'news',year:Number(item.date.slice(0,4)),source_ids:[item.source]});
 }
 const papers=archiveData(data).items.map(item=>({...item,entry_id:'conference:'+item.id,entry_kind:'conference',source_ids:[item.venue],tags:[...new Set([...(item.tags||[]),...(data.archive?['security']:[])])]}));
 return [...news.values(),...papers].sort((a,b)=>b.year-a.year||(b.published_at||b.date||'').localeCompare(a.published_at||a.date||'')||a.source_ids[0].localeCompare(b.source_ids[0])||a.title.localeCompare(b.title,'en'));
}
function matchesKind(item,kind){
 if(kind==='featured')return item.featured;
 if(kind==='papers')return item.kind==='preprint'||item.entry_kind==='conference';
 if(kind==='preprint')return item.kind==='preprint';
 if(kind==='updates')return item.entry_kind==='news'&&item.kind!=='preprint';
 return kind==='all'||item.entry_kind===kind;
}
export function filterUnified(items,{source='all',year='all',topic='all',kind='all',query=''}={}){
 const term=query.trim().toLowerCase();
 return items.filter(item=>(source==='all'||item.source_ids.includes(source))&&(year==='all'||String(item.year)===String(year))&&(topic==='all'||item.tags.includes(topic))&&matchesKind(item,kind)&&(!term||[item.title,item.tldr?.ko,item.tldr?.en,...item.tags.flatMap(tag=>allLabels[tag]||[])].join(' ').toLowerCase().includes(term)));
}
// Shared card markup for both watch feeds and the Bookmarks page, so styling stays in one place.
export const allLabels={autonomy:['자율주행','Autonomous driving'],vehicle:['차량 보안','Vehicle security'],ros:['ROS·미들웨어','ROS & middleware'],physical:['Physical AI·로봇','Physical AI & robotics'],sensors:['센서·인지','Sensors & perception'],protocol:['프로토콜·TLS·DNS','Protocols · TLS · DNS'],routing:['라우팅·BGP','Routing · BGP'],wireless:['무선·5G·WiFi','Wireless · 5G · WiFi'],defense:['DDoS·침입탐지','DDoS & intrusion detection'],traffic:['트래픽 분석·검열','Traffic analysis & censorship'],privacy:['익명성·Tor·VPN','Anonymity · Tor · VPN'],security:['보안','Security'],safety:['안전성·정렬','Safety & alignment'],evaluation:['평가·신뢰성','Evaluation'],research:['기타 연구·동향','Other research & updates']};
Object.assign(allLabels,aiTopics);
export function feedEntries(data){
 const names=new Map([...(data.sources||[]),...archiveData(data).sources].map(s=>[s.id,s.name]));
 return {items:unifiedItems(data),names};
}
export function researchCard(i,name,labels,lang,bookmarked){
 const t=(ko,en)=>lang==='en'?en:ko;
 const badge=i.entry_kind==='conference'?t('학회 논문','CONFERENCE'):i.kind==='preprint'?'PREPRINT':i.kind==='community'?t('커뮤니티','COMMUNITY'):t('동향','UPDATE');
 const dateLabel=i.date_kind==='submitted'?t('최초 제출일','First submitted'):i.date_kind==='announced'?t('공고일','Announced'):t('게시일','Published');
 const bookmarkLabel=bookmarked?t('북마크 해제','Remove bookmark'):t('북마크 추가','Add bookmark');
 return `<article class="research-item" data-entry-kind="${escape(i.entry_kind)}" data-year="${escape(i.year)}" data-source="${escape(i.source_ids[0])}">
  <div class="research-item-meta"><span>${escape(name)}</span>${i.entry_kind==='conference'?`<span>${escape(i.year)} · ${t('학회 연도','Conference year')}</span>`:`<time datetime="${escape(i.date)}">${escape(i.date)}</time><small>${dateLabel}</small>`}
  <span class="research-badge">${badge}</span>${i.featured?`<span class="research-badge">${t('대표 논문','Key paper')}</span>`:''}
  <button class="bookmark-toggle" data-id="${escape(i.entry_id)}" aria-pressed="${bookmarked}" aria-label="${bookmarkLabel}" title="${bookmarkLabel}">${bookmarked?'★':'☆'}</button></div>
  <h3><a href="${escape(i.url)}" lang="en" target="_blank" rel="noopener noreferrer">${escape(i.title)} <span aria-hidden="true">↗</span></a></h3>
  ${i.tldr?.ko||i.tldr?.en?renderTLDR(i,lang):''}<div class="research-tags">${i.tags.map(tag=>`<span>${escape(Array.isArray(labels[tag])?t(...labels[tag]):tag)}</span>`).join('')}</div>
  ${i.concept?`<a class="paper-concept" href="#/ai/${escape(i.concept.slug)}">${t('관련 개념','Related concept')} · ${escape(t(i.concept.ko,i.concept.en))} →</a>`:''}</article>`;
}
function setupUnifiedFeed(container,data,lang,config){
 const inScope=item=>!config.scope||item.tags?.includes(config.scope);
 const t=(ko,en)=>lang==='en'?en:ko,items=unifiedItems(data).filter(inScope);
 const stored=[...loadBookmarks().values()].filter(item=>item.watch===container.id&&inScope(item));
 const intro=container.parentElement.querySelector('.research-intro');
 if(!intro.querySelector('.watch-reading'))intro.insertAdjacentHTML('beforeend','<div class="watch-reading"></div>');
 intro.querySelector('.watch-reading').insertAdjacentHTML('beforeend',`<a href="#/projects">${t('토이 프로젝트 추천','Project ideas')} →</a>`);
 const available=[...items,...stored];
 const labels=config.scope?Object.fromEntries(Object.entries(config.labels).filter(([tag])=>available.some(item=>item.tags.includes(tag)))):config.labels;
 const sources=[...new Map([...(data.sources||[]),...archiveData(data).sources].map(s=>[s.id,s.name])).entries()]
  .filter(([id])=>!config.scope||available.some(item=>item.source_ids.includes(id)));
 const years=[...new Set(available.map(item=>item.year))].sort((a,b)=>b-a);
 const kinds=config.paperFilters?[
  ['all',t('동향 + 논문','Updates + papers')],['papers',t('논문 전체','All papers')],
  ['featured',t('대표 논문','Key papers')],['preprint',t('프리프린트','Preprints')],
  ['conference',t('학회 논문','Conference papers')],['updates',t('기관 동향','Official updates')]
 ]:[['all',t('동향 + 학회 논문','Updates + conference papers')],['news',t('동향','Updates')],['conference',t('학회 논문','Conference papers')]];
 const state={source:'all',year:'all',topic:'all',kind:'all',query:'',bookmarked:false};let visible=24;
 const options=entries=>entries.map(([value,label])=>`<option value="${escape(value)}">${escape(label)}</option>`).join('');
 container.innerHTML=`<div class="research-controls"><div class="search-wrap"><span class="search-icon" aria-hidden="true">⌕</span><input id="feed-search" type="search" aria-label="${t('동향·논문 통합 검색','Search updates and papers')}" placeholder="${t('동향·논문 제목·요약·주제 검색','Search update and paper titles and summaries')}"></div><div class="archive-filters"><label>${t('출처·학회','Source / conference')} <select id="feed-source">${options([['all',t('전체 출처·학회','All sources and conferences')],...sources])}</select></label><label>${t('연도','Year')} <select id="feed-year">${options([['all',t('전체 연도','All years')],...years.map(y=>[y,y])])}</select></label><label>${t('주제','Topic')} <select id="feed-topic">${options([['all',t('전체 주제','All topics')],...Object.entries(labels).map(([id,names])=>[id,t(...names)])])}</select></label><label>${t('유형','Type')} <select id="feed-kind">${options(kinds)}</select></label><button class="chip" id="feed-bookmarks" aria-pressed="false">${t('북마크만','Bookmarked')}</button><button class="chip" id="feed-reset">${t('초기화','Reset')}</button></div></div><div class="section-head"><h2>${t('최신순으로 보기','Newest first')}</h2><span id="research-count" aria-live="polite"></span></div><p class="research-note">${t('동향은 게시·공고일 최신순, 학회 논문은 학회 연도 최신순으로 모았습니다. 같은 연도에서는 날짜가 있는 동향이 먼저 나옵니다. 학회 논문의 개별 게시일은 추정하지 않습니다.','Updates use publication or announcement dates; conference papers use conference years. Dated updates appear first within each year. Individual conference publication dates are not inferred.')}</p><div id="research-results" class="research-results"></div><details class="archive-sources"><summary>${t('수집 범위·출처 상태','Coverage and source status')}</summary><p class="research-note">${t(...config.coverage)}</p>${[...(data.sources||[]),...archiveData(data).sources].map(s=>`<p><a href="${escape(s.home||s.url)}" target="_blank" rel="noopener noreferrer">${escape(s.name)} ${s.year||''} ↗</a> · ${s.status==='ok'?t('수집 정상','Collection OK'):t('갱신 확인 필요 · 저장 목록 유지','Update needs attention; saved entries retained')} · ${t('최근 성공','Last success')}: ${escape(s.last_success?.slice(0,10)||'—')}</p>`).join('')}</details>`;
 const warning=document.createElement('p');
 warning.className='feed-warning';warning.setAttribute('role','alert');warning.hidden=true;
 container.querySelector('.research-controls').append(warning);
 function storageWarning(){
  warning.hidden=false;
  warning.textContent=t('북마크를 저장하지 못했습니다. 브라우저의 사이트 저장 권한과 남은 공간을 확인하세요.','Could not save bookmarks. Check browser storage permissions and free space.');
 }
 const records=new Map(items.map(item=>[item.entry_id,item]));
 const names=new Map(sources);
 const recordFor=item=>snapshot(item,names.get(item.source_ids[0])||item.source_ids[0],container.id);
 try{
  const missing=[...loadBookmarks().values()].filter(entry=>!entry.title&&records.has(entry.entry_id));
  if(missing.length)mergeBookmarks(missing.map(entry=>recordFor(records.get(entry.entry_id))),true);
 }catch{storageWarning();}
 function update(reset=true){
  const bookmarks=loadBookmarks();
  if(reset)visible=24;
  rememberView({...state,visible});
  const candidates=state.bookmarked?[...bookmarks.values()].map(entry=>records.get(entry.entry_id)||(entry.watch===container.id&&inScope(entry)?entry:null)).filter(Boolean)
   .sort((left,right)=>right.year-left.year||(right.date||'').localeCompare(left.date||'')):items;
  const matches=filterUnified(candidates,state);
  const bookmarkButton=container.querySelector('#feed-bookmarks');
  bookmarkButton.classList.toggle('active',state.bookmarked);
  bookmarkButton.setAttribute('aria-pressed',String(state.bookmarked));
  container.querySelector('#research-count').textContent=t(`${matches.length}개 항목`,`${matches.length} entries`);
  container.querySelector('#research-results').innerHTML=matches.slice(0,visible).map(i=>{
   const source=state.source==='all'?i.source_ids[0]:state.source,name=sources.find(([id])=>id===source)?.[1]||source;
   return researchCard(i,name,labels,lang,bookmarks.has(i.entry_id));
  }).join('')||`<div class="empty">${state.bookmarked?t('북마크한 글이 없습니다. 카드의 ☆를 눌러 저장해보세요.','No bookmarks yet. Tap the ☆ on a card to save it.'):t('조건에 맞는 글이 없습니다. 검색어나 필터를 바꿔보세요.','No matching entries. Try another search or filter.')}</div>`;
  if(matches.length>visible){const button=document.createElement('button');button.className='chip research-more';button.textContent=t(`더 보기 (${matches.length-visible}개 남음)`,`Show more (${matches.length-visible} remaining)`);button.addEventListener('click',()=>{const start=visible;visible+=24;update(false);container.querySelectorAll('.research-item h3 a')[start]?.focus();});container.querySelector('#research-results').append(button);}
 }
 container.querySelector('#feed-search').addEventListener('input',e=>{state.query=e.target.value;update();});
 for(const field of ['source','year','topic','kind'])container.querySelector('#feed-'+field).addEventListener('change',e=>{state[field]=e.target.value;update();});
 container.querySelector('#feed-bookmarks').addEventListener('click',()=>{state.bookmarked=!state.bookmarked;update();});
 container.querySelector('#research-results').addEventListener('click',event=>{
  const button=event.target.closest('.bookmark-toggle');if(!button)return;
  const id=button.dataset.id;
  try{setBookmark(id,button.getAttribute('aria-pressed')==='true'?null:recordFor(records.get(id)));warning.hidden=true;update(false);}
  catch{storageWarning();}
 });
 function reset(preset={}){
  state.query='';container.querySelector('#feed-search').value='';state.bookmarked=false;
  for(const field of ['source','year','topic','kind']){
   state[field]=preset[field]||'all';container.querySelector('#feed-'+field).value=state[field];
  }
  update();
 }
 container.querySelector('#feed-reset').addEventListener('click',()=>reset());
 if(config.paperFilters){
  const shortcuts=document.createElement('div');shortcuts.className='research-pills paper-shortcuts';
  const presets=config.scope?[
   [t('에이전트 전체','All agent updates'),{topic:'all'}],
   [t('에이전트 보안','Agent security'),{topic:'agent-security'}],
   [t('대표 논문','Key papers'),{kind:'featured'}]
  ]:[
   [t('논문 전체','All papers'),{kind:'papers'}],[t('대표 논문','Key papers'),{kind:'featured'}],
   [t('LLM 논문','LLM papers'),{kind:'papers',topic:'llm'}],
   [t('AI 에이전트','AI agents'),{topic:'agents'}],[t('에이전트 보안','Agent security'),{topic:'agent-security'}]
  ];
  for(const [label,preset] of presets){
   const button=document.createElement('button');button.className='chip';button.dataset.preset=preset.topic||preset.kind;
   button.textContent=`${label} · ${filterUnified(items,preset).length}`;
   button.addEventListener('click',()=>{
    reset(preset);container.querySelector('#feed-kind').focus({preventScroll:true});container.scrollIntoView();
   });
   shortcuts.append(button);
  }
  container.parentElement.querySelector('.research-intro').append(shortcuts);
 }
 visible=restoreFilters(container,'feed',state);
 update(false);
}

export function setupAgentFeed(container,data,lang){
 setupUnifiedFeed(container,data,lang,{scope:'agents',paperFilters:true,labels:allLabels,coverage:[
  'AI Research Watch에서 에이전트 관련 글을 제목·발췌 키워드로 선별합니다. 보안 주제에는 안전성 연구도 포함되며 분류에 누락이나 오차가 있을 수 있습니다. arXiv는 프리프린트입니다.',
  'Selected from AI Research Watch using title and excerpt keywords. Agent security includes safety research. Classification is approximate and arXiv entries are preprints.'
 ]});
}
export function setupRoboticsFeed(container,data,lang){
 setupUnifiedFeed(container,data,lang,{labels:roboticsLabels,coverage:['ROS 동향과 arXiv, 보안 4대 학회·VehicleSec의 관련 연구를 함께 검색합니다. 학회 목록은 2025년 이후와 NDSS 2024를 포함합니다. 주제는 키워드 분류이며 arXiv는 프리프린트입니다. 한국어 요약과 짧은 원문 발췌는 제공되는 항목에 표시합니다. 수집 실패 시 저장 목록을 유지합니다.','Search ROS updates, arXiv, four security conferences and VehicleSec together. Conference coverage includes 2025 onward and NDSS 2024. Topics are keyword-based; arXiv is a preprint source. Available summaries or short original excerpts are shown. Saved entries survive collection failures.']});
}
const networkLabels={protocol:['프로토콜·TLS·DNS','Protocols · TLS · DNS'],routing:['라우팅·BGP','Routing · BGP'],wireless:['무선·5G·WiFi','Wireless · 5G · WiFi'],defense:['DDoS·침입탐지','DDoS & intrusion detection'],traffic:['트래픽 분석·검열','Traffic analysis & censorship'],privacy:['익명성·Tor·VPN','Anonymity · Tor · VPN'],security:['네트워크 보안','Network security']};
export function setupNetworkFeed(container,data,lang){
 container.parentElement.querySelector('.research-intro').insertAdjacentHTML('beforeend',`<div class="watch-reading"><a href="#/security-for-ai/mcp-security">${lang==='en'?'MCP and network trust boundaries':'MCP와 네트워크 신뢰 경계'} →</a><a href="#/agents">${lang==='en'?'AI agents & security':'AI 에이전트와 보안'} →</a></div>`);
 setupUnifiedFeed(container,data,lang,{labels:networkLabels,coverage:['arXiv 네트워크 보안 프리프린트와 IEEE S&P·USENIX Security·ACM CCS·NDSS의 네트워크 보안 관련 논문을 함께 검색합니다. 학회 목록은 2025년 이후와 NDSS 2024를 포함하며 제목 키워드로 선별하므로 전체 논문 목록은 아닙니다. arXiv는 프리프린트입니다. 한국어 요약과 짧은 원문 발췌는 제공되는 항목에 표시합니다. 수집 실패 시 저장 목록을 유지합니다.','Search arXiv network-security preprints alongside network-security papers from IEEE S&P, USENIX Security, ACM CCS and NDSS. Conference coverage includes 2025 onward and NDSS 2024, selected by title keywords rather than complete proceedings. arXiv is a preprint source. Available summaries or short original excerpts are shown. Saved entries survive collection failures.']});
}
export function setupAIResearchFeed(container,data,lang){
 container.parentElement.querySelector('.research-intro').insertAdjacentHTML('beforeend',`<div class="watch-reading"><a href="#/agents">${lang==='en'?'Study AI agents & security':'AI 에이전트와 보안 학습하기'} →</a></div>`);
 setupUnifiedFeed(container,data,lang,{paperFilters:true,labels:{...aiTopics,security:['AI 보안','AI security'],safety:['안전성·정렬','Safety & alignment'],evaluation:['평가·신뢰성','Evaluation'],research:['기타 연구·동향','Other research & updates']},coverage:['OpenAI·Anthropic·arXiv 동향과 IEEE S&P·USENIX Security·ACM CCS·NDSS·ICML의 AI 관련 선별 논문을 함께 검색합니다. arXiv 7개 분야와 LLM·강화학습·에이전트·에이전트 보안의 최근 공고를 선별합니다. 주제는 분류 코드와 키워드 기반이며 여러 주제가 겹칠 수 있습니다. 학회 목록은 현재 2026년 선별 목록으로 전체 논문 목록이 아닙니다. 대표 논문은 최초 제출일과 한영 요약을, 그 외 arXiv 논문은 공고일과 짧은 원문 발췌를 표시합니다. 수집 실패 시 저장 목록을 유지합니다.','Search OpenAI, Anthropic and arXiv alongside selected AI papers from IEEE S&P, USENIX Security, ACM CCS, NDSS and ICML. Recent arXiv preprints span seven categories, with additional selection for LLMs, reinforcement learning, agents and agent security. Topics can overlap. Conference entries are a selected 2026 collection, not complete proceedings. Key papers have bilingual summaries and first submission dates. Other arXiv entries use announcement dates and short excerpts. Saved entries survive collection failures.']});
}
