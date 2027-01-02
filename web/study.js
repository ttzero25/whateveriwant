import {readLearning,editLearning,documentStates,paperStates} from './learning-store.js';
import {readProgress} from './project-store.js';
import {ideas} from './project-ideas.js';
import {loadBookmarks} from './bookmark-store.js';

const documentId=doc=>`${doc.topic}/${doc.slug}`;
const storageError=translate=>translate('기록을 저장할 수 없어요. 브라우저의 저장 권한과 여유 공간을 확인하세요.','Unable to save. Check browser permissions and free space.');

function stateControl(container,label,states,current,save,translate){
 const field=document.createElement('label'),select=document.createElement('select'),message=document.createElement('small');
 field.className='study-state';
 message.setAttribute('role','status');
 for(const [value,name] of Object.entries(states))select.add(new Option(translate(...name),value));
 select.value=current;
 select.addEventListener('change',()=>{
  try{editLearning(data=>save(data,select.value));current=select.value;message.textContent='';}
  catch{select.value=current;message.textContent=storageError(translate);}
 });
 field.append(label,select,message);
 container.append(field);
 return select;
}

export function mountDocument(header,doc,translate){
 const id=documentId(doc);
 const record=(data,status)=>data.documents[id]={opened:Date.now(),status};
 try{
  const data=editLearning(data=>record(data,data.documents[id]?.status||''));
  stateControl(header,translate('학습 상태','Study status'),{'':['미표시','Unmarked'],...documentStates},data.documents[id].status,record,translate).id='document-state';
 }catch{
  const message=document.createElement('small');message.textContent=storageError(translate);header.append(message);
 }
}

export function mountPapers(container,translate){
 let papers;
 try{papers=readLearning().papers;}catch{container.prepend(storageError(translate));return;}
 for(const card of container.querySelectorAll('.research-item')){
  const id=card.querySelector('.bookmark-toggle').dataset.id;
  stateControl(card,translate('읽기 상태','Reading status'),paperStates,papers[id]||'queue',
   (data,state)=>data.papers[id]=state,translate).className='paper-state';
 }
}

export function markDocuments(grid,translate){
 let documents;
 try{documents=readLearning().documents;}catch{return;}
 for(const card of grid.querySelectorAll('.doc-card')){
  const status=documents[card.hash.slice(2)]?.status;
  if(status)card.querySelector('.doc-meta span:last-child').textContent='✓ '+translate(...documentStates[status]);
 }
}

function addLink(container,href,title,detail){
 const link=document.createElement('a'),caption=document.createElement('small');
 link.className='study-link';link.href=href;
 if(href.startsWith('https:')){link.target='_blank';link.rel='noopener noreferrer';}
 caption.textContent=detail;
 link.append(caption,title);
 container.append(link);
}

export function renderDashboard(main,documents,view,topicName,translate,compact=false){
 const title=translate('학습 대시보드','Study dashboard');
 let data,progress;
 try{data=readLearning();progress=readProgress();}catch{
  if(!compact)main.textContent=translate('학습 기록을 불러오지 못했어요. 브라우저 저장 권한을 확인하세요.','Cannot load study data. Check your browser storage settings.');
  return;
 }
 const active=ideas.filter(idea=>progress.get(idea.id)==='progress');
 const completed=ideas.filter(idea=>progress.get(idea.id)==='completed');
 const paused=ideas.filter(({id})=>{
  const work=data.workspaces[id];
  return !progress.has(id)&&work&&(work.started||work.notes||work.repo||work.steps.some(Boolean));
 });
 const record=doc=>data.documents[documentId(doc)];
 const recent=documents.filter(record).sort((left,right)=>record(right).opened-record(left).opened);
 const saved=[...loadBookmarks().values()].filter(entry=>entry.title).reverse();
 const paperStatus=entry=>data.papers[entry.entry_id]||'queue';
 const reading=saved.filter(entry=>paperStatus(entry)==='reading');
 const openProject=(section,idea,label)=>{
  const work=data.workspaces[idea.id];
  addLink(section,`#/projects/work/${idea.id}`,translate(...idea.title),[label,`${work?.steps.filter(Boolean).length||0}/5`,work?.completed].filter(Boolean).join(' · '));
 };
 const openDoc=(section,doc)=>{
  const status=record(doc).status;
  addLink(section,'#/'+documentId(doc),view(doc).title,topicName(doc.topic)+(status?' · '+translate(...documentStates[status]):''));
 };
 const openPaper=(section,entry)=>addLink(section,entry.url,entry.title+' ↗',translate(...paperStates[paperStatus(entry)]));
 const inProgress=translate('진행 중','In progress');
 if(compact){
  if(!active.length&&!recent.length&&!saved.length&&!paused.length&&!completed.length)return;
  const panel=document.createElement('section');panel.className='personal-box home-personal';
  panel.innerHTML=`<h2><a href="#/dashboard">${title} →</a></h2><div class="study-resume"></div>`;
  const row=panel.lastElementChild;
  if(active.length)openProject(row,active[0],inProgress);
  else if(paused.length)openProject(row,paused[0],translate('작업 기록','Workspace'));
  else if(completed.length)openProject(row,completed[0],translate('완료','Completed'));
  if(recent.length)openDoc(row,recent[0]);
  if(saved.length)openPaper(row,reading[0]||saved[0]);
  main.querySelector('#home-today').before(panel);
  return;
 }
 document.title=title+' — whateveriwant';document.querySelector('#breadcrumb').textContent=title;
 main.innerHTML=`<section class="research-intro"><div class="eyebrow">MY LEARNING</div><h1>${title}</h1>
  <p>${translate('이 브라우저에 저장된 기록입니다.','Records saved in this browser.')} <a href="#/bookmarks">${translate('백업 및 복원','Backup and restore')} →</a></p></section><div class="study-grid"></div>`;
 function group(name,href,linkText){
  const panel=document.createElement('section');panel.className='personal-box';
  panel.innerHTML=`<h2>${name}</h2>${href?`<a class="study-more" href="${href}">${linkText} →</a>`:''}`;
  main.querySelector('.study-grid').append(panel);return panel;
 }
 const projects=group(translate('내 프로젝트','My projects')+` · ${active.length+paused.length+completed.length}`,'#/projects',translate('추천 보기','Explore projects'));
 for(const idea of active)openProject(projects,idea,inProgress);
 for(const idea of paused)openProject(projects,idea,translate('작업 기록','Workspace'));
 if(completed.length){
  const details=document.createElement('details');
  details.innerHTML=`<summary>${translate('완료한 프로젝트','Completed projects')} · ${completed.length}</summary>`;
  for(const idea of completed)openProject(details,idea,translate('완료','Completed'));
  projects.append(details);
 }
 const latest=group(translate('최근 본 문서','Recent documents'));
 for(const doc of recent.slice(0,5))openDoc(latest,doc);
 if(!recent.length)addLink(latest,'#/ai',translate('첫 문서 열기 →','Open a document →'),translate('문서를 열면 여기에 표시돼요.','Recently opened documents appear here.'));
 const topics=group(translate('분야별 학습 완료','Completed by topic'));
 for(const topic of new Set(documents.map(doc=>doc.topic))){
  const list=documents.filter(doc=>doc.topic===topic),done=list.filter(doc=>record(doc)?.status==='done').length;
  const link=document.createElement('a'),meter=document.createElement('progress');
  link.className='topic-progress';link.href='#/'+topic;
  meter.max=list.length;meter.value=done;meter.setAttribute('aria-label',topicName(topic));
  link.append(topicName(topic),meter,`${done}/${list.length}`);topics.append(link);
 }
 const papers=group(translate('저장한 글','Saved entries')+` · ${saved.length}`,'#/bookmarks',translate('읽기 상태 관리','Manage reading statuses'));
 if(!saved.length)addLink(papers,'#/research',translate('논문 둘러보기 →','Browse papers →'),translate('☆로 글을 저장하세요.','Save entries with ☆.'));
 for(const entry of [...reading,...saved.filter(entry=>paperStatus(entry)!=='reading')].slice(0,5))openPaper(papers,entry);
}
