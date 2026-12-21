import {feedEntries,researchCard,allLabels} from './robotics-archive.js';
import {mergeBookmarks,parseBookmarks,readBookmarks,serializeBookmarks,setBookmark,snapshot} from './bookmark-store.js';

const feeds=[['./research.json','ai-feed'],['./robotics-security.json','robotics-feed'],['./network-security.json','network-feed']];
async function getData(file){
 try{
  const response=await fetch(file,{cache:'no-cache',signal:AbortSignal.timeout(10000)});
  if(response.ok)return await response.json();
 }catch{}
 return null;
}

async function recoverBookmarks(missing){
 const recovered=[];
 const datasets=await Promise.all(feeds.map(([file])=>getData(file)));
 for(const [index,data] of datasets.entries()){
  if(!data)continue;
  const {items,names}=feedEntries(data);
  for(const item of items){
   if(!missing.delete(item.entry_id))continue;
   recovered.push(snapshot(item,names.get(item.source_ids[0])||item.source_ids[0],feeds[index][1]));
  }
 }
 if(!missing.size)return recovered;
 const history=await getData('./bookmark-history.json');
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

export async function renderBookmarks(main,lang){
 const t=(ko,en)=>lang==='en'?en:ko;
 document.title=t('북마크','Bookmarks')+' — whateveriwant';
 document.querySelector('#breadcrumb').textContent=t('북마크','Bookmarks');
 main.innerHTML=`<section class="research-intro"><div class="eyebrow">BOOKMARKS</div><h1>${t('북마크','Bookmarks')}</h1>
  <p>${t('AI·ROS·네트워크에서 저장한 글은 수집 목록이 바뀌어도 이 브라우저에 남습니다. 기기를 옮기거나 사이트 데이터를 지우기 전에 백업하세요.','Saved AI, ROS and network entries stay in this browser even after feed updates. Back them up before changing devices or clearing site data.')}</p>
  <div class="bookmark-tools"><button class="chip" id="export-bookmarks">${t('백업 다운로드','Download backup')}</button><button class="chip" id="import-bookmarks">${t('백업 불러오기','Import backup')}</button><input type="file" id="bookmark-file" accept=".json,application/json" hidden></div>
  <small role="status" id="bookmark-status"></small></section><section id="saved-entries"></section>`;
 const container=main.querySelector('#saved-entries'),status=main.querySelector('#bookmark-status');
 const file=main.querySelector('#bookmark-file'),download=main.querySelector('#export-bookmarks');
 const storageError=t('북마크를 읽거나 저장할 수 없습니다. 사이트 저장 권한과 남은 공간을 확인하세요.','Cannot read or save bookmarks. Check site storage permissions and available space.');
 function render(){
  const saved=[...readBookmarks().values()].sort((left,right)=>(right.year||0)-(left.year||0)||(right.date||'').localeCompare(left.date||''));
  download.disabled=!saved.length;
  if(!saved.length){container.innerHTML=`<div class="empty">${t('아직 북마크한 글이 없습니다. 카드의 ☆를 눌러 저장해보세요.','No bookmarks yet. Tap the ☆ on a card to save it.')}</div>`;return;}
  container.innerHTML=`<div class="section-head"><h2>${t('저장한 글','Saved entries')}</h2><span aria-live="polite">${t(`${saved.length}개 항목`,`${saved.length} entries`)}</span></div><div id="bookmark-results" class="research-results">${saved.filter(entry=>entry.title).map(entry=>researchCard(entry,entry.name,allLabels,lang,true)).join('')}</div>`;
  const results=container.querySelector('#bookmark-results');
  for(const entry of saved)if(!entry.title)results.append(unresolvedCard(entry.entry_id,t));
 }
 async function restoreLegacy(){
  const missing=new Set([...readBookmarks().values()].filter(entry=>!entry.title).map(entry=>entry.entry_id));
  if(!missing.size)return;
  status.textContent=t('이전 북마크의 제목을 찾고 있습니다…','Looking up earlier bookmarks…');
  const recovered=await recoverBookmarks(missing);
  if(!container.isConnected)return;
  const count=mergeBookmarks(recovered,true);
  status.textContent=t(`이전 북마크 ${count}개의 제목을 복원했습니다.`,`Recovered ${count} earlier bookmark titles.`);
  render();
 }
 container.addEventListener('click',event=>{
  const button=event.target.closest('.bookmark-toggle');if(!button)return;
  try{setBookmark(button.dataset.id,null);status.textContent='';render();}catch{status.textContent=storageError;}
 });
 download.addEventListener('click',()=>{
  try{
   const link=document.createElement('a');
   link.href=URL.createObjectURL(new Blob([serializeBookmarks(readBookmarks())],{type:'application/json'}));
   link.download=`whateveriwant-bookmarks-${new Date().toISOString().slice(0,10)}.json`;
   link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }catch{status.textContent=storageError;}
 });
 main.querySelector('#import-bookmarks').addEventListener('click',()=>file.click());
 file.addEventListener('change',async()=>{
  const selected=file.files[0];if(!selected)return;
  file.value='';
  let entries;
  try{entries=parseBookmarks(await selected.text());}
  catch{status.textContent=t('올바른 북마크 백업 파일이 아닙니다.','Invalid bookmark backup.');return;}
  try{
   const added=mergeBookmarks(entries.values());
   status.textContent=t(`기존 목록을 유지하고 ${added}개를 추가했습니다.`,`Kept existing bookmarks and added ${added}.`);
   render();await restoreLegacy();
  }catch{status.textContent=storageError;}
 });
 try{render();await restoreLegacy();}catch{status.textContent=storageError;}
}
