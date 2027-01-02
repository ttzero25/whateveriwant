import {ideas} from './project-ideas.js';
import {readProgress,setProgress} from './project-store.js';
import {readLearning,editLearning,workspaceFor,validRepo} from './learning-store.js';

export function renderWorkspace(main,lang,id){
 const translate=(ko,en)=>lang==='en'?en:ko;
 const idea=ideas.find(item=>item.id===id);
 const back=`<a class="back-link" href="#/projects">← ${translate('프로젝트 목록','Project ideas')}</a>`;
 if(!idea){main.innerHTML=back+`<p>${translate('없는 프로젝트입니다.','Project not found.')}</p>`;return;}
 const title=translate(...idea.title);
 document.title=title+' — whateveriwant';
 document.querySelector('#breadcrumb').textContent=translate('프로젝트 작업 공간','Project workspace');
 const tasks=[translate('참고 논문 읽기','Read the reference'),translate('실험 환경 준비','Set up the environment'),translate(...idea.start),translate(...idea.check),translate('결과와 한계 정리','Document results and limitations')];
 main.innerHTML=`${back}<section class="research-intro"><div class="eyebrow">PROJECT WORKSPACE</div><h1>${title}</h1><p>${translate(...idea.brief)}</p>
  <small>${idea.stack} · ${translate(`약 ${idea.hours}시간`,`~${idea.hours} h`)}</small>
  <div class="watch-reading"><a href="${idea.paper.url}" target="_blank" rel="noopener noreferrer">${idea.paper.title} ↗</a></div></section>
  <section class="work-area personal-box">
   <div class="bookmark-tools"><button class="chip" data-work="progress"></button><button class="chip" data-work="completed"></button><span id="work-dates"></span></div>
   <h2>${translate('실험 체크리스트','Experiment checklist')} <span id="work-count"></span></h2>
   <progress max="5" value="0" aria-label="${translate('진척도','Progress')}"></progress>
   ${tasks.map((task,index)=>`<label class="work-task"><input type="checkbox" data-step="${index}">${task}</label>`).join('')}
   <label for="work-notes">${translate('실험 메모','Experiment notes')}</label><textarea id="work-notes" rows="5" maxlength="30000"></textarea>
   <label for="work-repo">${translate('GitHub 저장소','GitHub repository')}</label><input id="work-repo" type="url" placeholder="https://github.com/owner/repo">
   <div class="bookmark-tools"><a id="work-link" target="_blank" rel="noopener noreferrer" hidden>${translate('저장소 열기','Open repository')} ↗</a>
    <button class="chip" id="work-download">${translate('실험 보고서 다운로드','Download report')} .md ↓</button></div>
   <small role="status" id="work-message"></small>
  </section>`;
 const box=main.querySelector('.work-area');
 const notes=box.querySelector('#work-notes'),repo=box.querySelector('#work-repo'),link=box.querySelector('#work-link');
 const message=box.querySelector('#work-message');
 const inputs=[...box.querySelectorAll('[data-step]')];
 const error=()=>{message.textContent=translate('저장할 수 없어요. 브라우저 저장 권한과 여유 공간을 확인하세요.','Could not save. Check browser permissions and free space.');};
 let work,status;
 try{work=workspaceFor(readLearning(),id);status=readProgress().get(id);}
 catch{error();for(const input of box.querySelectorAll('input,textarea,button'))input.disabled=true;return;}
 notes.value=work.notes;repo.value=work.repo;
 inputs.forEach((input,index)=>input.checked=work.steps[index]);
 function render(){
  const count=inputs.filter(input=>input.checked).length;
  box.querySelector('progress').value=count;
  box.querySelector('#work-count').textContent=`${count}/5 · ${count*20}%`;
  box.querySelector('#work-dates').textContent=[work.started&&translate(`시작 ${work.started}`,`Started ${work.started}`),work.completed&&translate(`완료 ${work.completed}`,`Completed ${work.completed}`)].filter(Boolean).join(' · ');
  const progress=box.querySelector('[data-work=progress]'),completed=box.querySelector('[data-work=completed]');
  progress.textContent=status==='progress'?translate('진행 중 · 일시 중지','In progress · Pause'):work.started||status==='completed'?translate('다시 진행','Resume'):translate('프로젝트 시작','Start project');
  completed.textContent=status==='completed'?translate('✓ 완료 · 해제','✓ Completed · Undo'):translate('완료하기','Mark complete');
  for(const button of [progress,completed]){
   button.classList.toggle('active',status===button.dataset.work);
   button.setAttribute('aria-pressed',String(status===button.dataset.work));
  }
  const invalid=!validRepo(repo.value.trim());
  repo.setAttribute('aria-invalid',String(invalid));
  link.hidden=invalid||!work.repo;
  if(work.repo)link.href=work.repo;
  message.textContent=invalid?translate('저장소 주소가 저장되지 않았어요. https://github.com/사용자/저장소 형식으로 입력하세요.','Repository URL not saved. Use https://github.com/owner/repo.'):
   translate('이 브라우저에 자동 저장 · 북마크에서 통합 백업 가능','Auto-saved locally · Backup available in Bookmarks');
 }
 box.addEventListener('input',event=>{
  const input=event.target;
  const url=repo.value.trim();
  if(input===repo&&!validRepo(url)){render();return;}
  try{
   work=editLearning(data=>{
    const record=workspaceFor(data,id);
    if(input===notes)record.notes=notes.value;
    else if(input===repo)record.repo=url;
    else record.steps[Number(input.dataset.step)]=input.checked;
   }).workspaces[id];
   render();
  }catch{if(input.type==='checkbox')input.checked=!input.checked;error();}
 });
 for(const button of box.querySelectorAll('[data-work]'))button.addEventListener('click',()=>{
  try{
   const next=button.dataset.work;
   status=setProgress(id,status===next?null:next).get(id);
   work=workspaceFor(readLearning(),id);render();
  }catch{error();}
 });
 box.querySelector('#work-download').addEventListener('click',()=>{
  const body=[`# ${title}`,translate(...idea.brief),box.querySelector('#work-dates').textContent,idea.paper.url,work.repo,
   tasks.map((task,index)=>`- [${inputs[index].checked?'x':' '}] ${task}`).join('\n'),`## ${translate('실험 메모','Notes')}`,notes.value].filter(Boolean).join('\n\n');
  const download=document.createElement('a');
  download.href=URL.createObjectURL(new Blob([body],{type:'text/markdown;charset=utf-8'}));
  download.download=`${id}-report.md`;download.click();setTimeout(()=>URL.revokeObjectURL(download.href),1000);
 });
 render();
}
