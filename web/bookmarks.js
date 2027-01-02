import {feedEntries,researchCard,allLabels} from './robotics-archive.js';
import {mergeBookmarks,readBookmarks,serializeBookmarks,setBookmark,snapshot,syncBookmarkFile} from './bookmark-store.js';
import {exportPersonal,parseBackup,restorePersonal} from './personal-backup.js';
import {mountPapers} from './study.js';
import {recommendPapers} from './paper-recommendations.js';
import {loadResearch} from './research.js';
import {loadRobotics} from './robotics.js';
import {loadNetwork} from './network-security.js';

const feeds=[[loadResearch,'ai-feed'],[loadRobotics,'robotics-feed'],[loadNetwork,'network-feed']];
export async function loadCatalog(){
 const results=await Promise.allSettled(feeds.map(async([load,watch])=>{
  const {items,names}=feedEntries(await load());
  return items.map(item=>snapshot(item,names.get(item.source_ids[0])||item.source_ids[0],watch));
 }));
 return {items:results.flatMap(result=>result.value||[]),partial:results.some(result=>result.status==='rejected')};
}

export async function recoverBookmarks(missing,items){
 const recovered=items.filter(item=>missing.delete(item.entry_id));
 if(!missing.size)return recovered;
 let history;
 try{
  const response=await fetch('./bookmark-history.json',{cache:'no-cache',signal:AbortSignal.timeout(10000)});
  if(response.ok)history=await response.json();
 }catch{return recovered;}
 for(const id of missing){
  if(!history?.[id])continue;
  const [title,name,source,when,watch,link]=history[id];
  const paper=id.startsWith('conference:');
  const url=paper?link:id.slice(5);
  if(!url?.startsWith('https://'))continue;
  recovered.push({entry_id:id,entry_kind:paper?'conference':'news',source_ids:[source],name,watch,title,url,
   year:Number(String(when).slice(0,4)),date:paper?undefined:when,date_kind:source==='arxiv'?'announced':'published',
   kind:url.startsWith('https://arxiv.org/')?'preprint':source==='ros'?'community':'official',tags:[]});
 }
 return recovered;
}

function unresolvedCard(id,translate){
 const card=document.createElement('article');card.className='research-item';
 const remove=translate('북마크 해제','Remove bookmark');
 card.innerHTML=`<div class="research-item-meta"><span>${translate('원래 목록에서 찾지 못한 북마크','Bookmark not found in the original feed')}</span><button class="bookmark-toggle" aria-label="${remove}" aria-pressed="true">★</button></div><h3></h3>`;
 card.querySelector('button').dataset.id=id;
 const heading=card.querySelector('h3');
 heading.textContent=id;
 if(id.startsWith('news:https://')){
  const link=document.createElement('a');link.href=id.slice(5);link.textContent=link.href+' ↗';
  link.target='_blank';link.rel='noopener noreferrer';heading.replaceChildren(link);
 }
 return card;
}

function recommendationCard({paper,reasons},translate){
 const card=document.createElement('article');card.className='suggested-paper';
 card.innerHTML=`<div class="research-item-meta"><span></span><time></time><button type="button" class="bookmark-toggle" aria-pressed="false">☆</button></div>
  <h3><a lang="en" target="_blank" rel="noopener noreferrer"></a></h3><p></p>`;
 card.querySelector('span').textContent=paper.name;
 card.querySelector('time').textContent=paper.date||paper.year;
 const button=card.querySelector('button');
 button.dataset.id=paper.entry_id;
 button.setAttribute('aria-label',translate('북마크 추가','Add bookmark')+': '+paper.title);
 const link=card.querySelector('a');
 link.href=paper.url;link.textContent=paper.title+' ↗';
 const labels=reasons.map(({tag,word})=>word||(Array.isArray(allLabels[tag])?translate(...allLabels[tag]):tag));
 card.querySelector('p').textContent=translate('공통점: ','In common: ')+labels.join(' · ');
 return card;
}

export async function renderBookmarks(main,lang){
 const t=(ko,en)=>lang==='en'?en:ko;
 document.title=t('북마크','Bookmarks')+' — whateveriwant';
 document.querySelector('#breadcrumb').textContent=t('북마크','Bookmarks');
 main.innerHTML=`<section class="research-intro"><div class="eyebrow">BOOKMARKS</div><h1>${t('북마크','Bookmarks')}</h1>
  <p>${t('AI·ROS·네트워크에서 저장한 글은 수집 목록이 바뀌어도 이 브라우저에 남습니다. 기기를 옮기거나 사이트 데이터를 지우기 전에 백업하세요.','Saved AI, ROS and network entries stay in this browser even after feed updates. Back them up before changing devices or clearing site data.')}</p>
  <div class="watch-reading"><a href="#/projects/saved">${t('북마크로 토이 프로젝트 추천받기','Get project ideas from your bookmarks')} →</a></div>
  <div class="bookmark-tools"><button class="chip active" id="export-personal">${t('통합 백업 다운로드','Download personal backup')}</button><button class="chip" id="import-bookmarks">${t('백업 불러오기','Import backup')}</button><button class="chip" id="export-bookmarks">${t('북마크만 다운로드','Bookmarks only')}</button><input type="file" id="bookmark-file" accept=".json,application/json" hidden></div>
  <small>${t('통합 백업은 북마크, 프로젝트 상태·메모, 방문 당시 추천과 학습 기록을 담은 평문 파일입니다. 불러올 때 중복된 기록은 이 브라우저의 내용을 우선합니다.','Personal backups are plain text and include bookmarks, projects, notes, local picks and learning history. Existing local records take precedence on import.')}</small>
  ${window.showOpenFilePicker?`<details class="bookmark-file-sync"><summary>${t('다른 기기와 파일로 동기화 · 북마크 전용','Sync via a shared file · Bookmarks only')}</summary>
   <p>${t('개인 클라우드 폴더에 백업을 저장한 뒤 각 기기에서 같은 JSON을 선택하세요. 실행할 때마다 이 브라우저와 파일에 누락된 항목을 추가합니다. 삭제는 공유하지 않아 지운 항목이 다시 나타날 수 있습니다.','Save a backup in a private synced folder. On each device, choose that same JSON file to merge missing entries both ways. Deletions do not sync, so removed items may return.')}</p>
   <button class="chip" id="sync-bookmarks">${t('백업 파일 선택 및 병합','Choose backup and merge')}</button></details>`:''}
  <small role="status" id="bookmark-status"></small></section>
  <section id="bookmark-recommendations" aria-labelledby="recommendation-heading">
   <div class="recommendation-header"><h2 id="recommendation-heading"><span aria-hidden="true">✦</span> ${t('맞춤 추천 논문','Papers for you')}</h2>
   <button class="chip" id="next-papers" hidden>${t('다른 추천','More picks')} <span aria-hidden="true">↻</span></button></div>
   <p id="recommendation-info" role="status"></p>
   <a id="discover-papers" href="#/research" hidden>${t('논문 둘러보기','Browse papers')} →</a>
   <div id="recommended-papers" aria-live="polite"></div>
   <button class="chip" id="retry-papers" hidden>${t('다시 시도','Retry')}</button>
  </section><section id="saved-entries"></section>`;
 const container=main.querySelector('#saved-entries'),status=main.querySelector('#bookmark-status');
 const file=main.querySelector('#bookmark-file'),download=main.querySelector('#export-bookmarks');
 const storageError=t('북마크를 읽거나 저장할 수 없습니다. 사이트 저장 권한과 남은 공간을 확인하세요.','Cannot read or save bookmarks. Check site storage permissions and available space.');
 const banner=main.querySelector('#bookmark-recommendations'),info=banner.querySelector('#recommendation-info');
 const picks=banner.querySelector('#recommended-papers'),next=banner.querySelector('#next-papers'),retry=banner.querySelector('#retry-papers');
 const browse=banner.querySelector('#discover-papers');
 let catalogRequest,ranked=[],offset=0,revision=0,pageSize=3;
 function showPapers(){
  next.hidden=ranked.length<=pageSize;
  picks.replaceChildren(...ranked.slice(offset,offset+pageSize).map(match=>recommendationCard(match,t)));
 }
 new ResizeObserver(([entry])=>{
  const size=entry.contentRect.width<680?1:3;
  if(size===pageSize)return;
  pageSize=size;
  offset-=offset%pageSize;
  showPapers();
 }).observe(banner);
 function renderSaved(saved){
  saved.sort((left,right)=>(right.year||0)-(left.year||0)||(right.date||'').localeCompare(left.date||''));
  download.disabled=!saved.length;
  if(!saved.length){container.replaceChildren();return;}
  container.innerHTML=`<div class="section-head"><h2>${t('저장한 글','Saved entries')}</h2><span aria-live="polite">${t(`${saved.length}개 항목`,`${saved.length} entries`)}</span></div><div id="bookmark-results" class="research-results">${saved.filter(entry=>entry.title).map(entry=>researchCard(entry,entry.name,allLabels,lang,true)).join('')}</div>`;
  const results=container.querySelector('#bookmark-results');
  mountPapers(results,t);
  for(const entry of saved)if(!entry.title)results.append(unresolvedCard(entry.entry_id,t));
 }
 async function refresh(){
  const current=++revision;
  const active=()=>container.isConnected&&current===revision;
  try{
   let saved=[...readBookmarks().values()];
   renderSaved(saved);
   browse.hidden=!!saved.length;
   if(!saved.length){
    ranked=[];showPapers();retry.hidden=true;
    info.textContent=t('아직 북마크한 글이 없습니다. 관심 있는 글에 ☆를 누르면 관련 논문을 추천해 드려요.','No bookmarks yet. Save a post with ☆ to get paper recommendations.');
    return;
   }
   const missing=new Set(saved.filter(entry=>!entry.title).map(entry=>entry.entry_id));
   if(missing.size)status.textContent=t('이전 북마크의 제목을 찾고 있습니다…','Looking up earlier bookmarks…');
   if(!catalogRequest){
    info.textContent=t('관련 논문을 찾고 있어요…','Finding related papers…');
    retry.hidden=true;
    catalogRequest=loadCatalog();
   }
   const {items,partial}=await catalogRequest;
   if(!active())return;
   if(missing.size){
    const recovered=await recoverBookmarks(missing,items);
    if(!active())return;
    const count=mergeBookmarks(recovered,true);
    status.textContent=t(`이전 북마크 ${count}개의 제목을 복원했습니다.`,`Recovered ${count} earlier bookmark titles.`);
    saved=[...readBookmarks().values()];
    renderSaved(saved);
   }
   ranked=recommendPapers(saved,items);offset=0;
   showPapers();retry.hidden=!partial;
   info.textContent=ranked.length?t('저장한 글의 주제와 제목을 이 브라우저에서 비교해 골랐어요.','Matched on this device using topics and titles from your bookmarks.')
    :t('아직 추천할 새 논문이 없어요. 관심 있는 글을 더 저장해 보세요.','No new matches yet. Try saving more posts that interest you.');
   if(partial)info.textContent=items.length?info.textContent+t(' 일부 출처는 제외됐어요.',' Some sources were unavailable.')
    :t('추천 논문을 불러오지 못했어요. 저장한 글은 그대로 남아 있어요.','Papers could not be loaded. Your bookmarks are still available.');
  }catch{if(active())status.textContent=storageError;}
 }
 next.addEventListener('click',()=>{
  offset=offset+pageSize<ranked.length?offset+pageSize:0;
  showPapers();
 });
 retry.addEventListener('click',()=>{catalogRequest=null;refresh();});
 picks.addEventListener('click',event=>{
  const button=event.target.closest('.bookmark-toggle');if(!button)return;
  const {paper}=ranked.find(match=>match.paper.entry_id===button.dataset.id);
  try{
   mergeBookmarks([paper]);
   status.textContent=t('추천 논문을 북마크에 추가했습니다.','Recommended paper saved.');
   refresh();
  }catch{status.textContent=storageError;}
 });
 container.addEventListener('click',event=>{
  const button=event.target.closest('.bookmark-toggle');if(!button)return;
  try{setBookmark(button.dataset.id,null);status.textContent='';refresh();}catch{status.textContent=storageError;}
 });
 function downloadBackup(personal){
  try{
   const link=document.createElement('a');
   const content=personal?exportPersonal():serializeBookmarks(readBookmarks());
   link.href=URL.createObjectURL(new Blob([content],{type:'application/json'}));
   link.download=`whateveriwant-${personal?'personal':'bookmarks'}-${new Date().toISOString().slice(0,10)}.json`;
   link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }catch{status.textContent=storageError;}
 }
 download.addEventListener('click',()=>downloadBackup(false));
 main.querySelector('#export-personal').addEventListener('click',()=>downloadBackup(true));
 main.querySelector('#import-bookmarks').addEventListener('click',()=>file.click());
 const sync=main.querySelector('#sync-bookmarks');
 sync?.addEventListener('click',async()=>{
  sync.disabled=true;
  try{
   const [handle]=await window.showOpenFilePicker({types:[{description:'Bookmark backup',accept:{'application/json':['.json']}}],excludeAcceptAllOption:true});
   if(!sync.isConnected)return;
   const {imported,exported}=await syncBookmarkFile(handle);
   if(!sync.isConnected)return;
   await refresh();
   status.textContent=t(`브라우저에 ${imported}개, 백업 파일에 ${exported}개를 추가했습니다.`,`Added ${imported} to this browser and ${exported} to the backup.`);
  }catch(error){
   if(error.name!=='AbortError')status.textContent=t('병합을 완료하지 못했습니다. 백업 형식, 쓰기 권한 및 다른 기기의 변경을 확인하세요.','Merge incomplete. Check the backup format, write permission and concurrent changes.');
  }finally{sync.disabled=false;}
 });
 file.addEventListener('change',async()=>{
  const selected=file.files[0];if(!selected)return;
  file.value='';
  let backup;
  try{backup=parseBackup(await selected.text());}
  catch{status.textContent=t('올바른 북마크 백업 파일이 아닙니다.','Invalid bookmark backup.');return;}
  try{
   if(!file.isConnected)return;
   if(backup.learning){
    restorePersonal(backup);
    status.textContent=t('통합 백업을 복원했습니다. 기존 기록은 유지했어요.','Personal backup restored. Existing records were kept.');
   }else{
    const added=mergeBookmarks(backup.bookmarks.values());
    status.textContent=t(`기존 목록을 유지하고 ${added}개를 추가했습니다.`,`Kept existing bookmarks and added ${added}.`);
   }
   await refresh();
  }catch{status.textContent=storageError;}
 });
 await refresh();
}
