const sessions=new Map();

export function translationButton(target){
 if(!globalThis.Translator?.create)return '';
 const korean=target==='ko';
 const hint=korean?'기기에서 번역합니다. 처음에는 언어 팩 다운로드가 필요할 수 있습니다.':'Translate on this device. A language pack may download on first use.';
 return `<button type="button" class="chip translate" data-translate="${target}" lang="${target}" title="${hint}">${korean?'발췌 번역':'Translate to English'}</button><small class="translation-status" role="status" lang="${target}"></small>`;
}

async function translator(target){
 if(!sessions.has(target)){
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),120000);
  const options={sourceLanguage:target==='ko'?'en':'ko',targetLanguage:target,signal:controller.signal};
  sessions.set(target,globalThis.Translator.create(options).finally(()=>clearTimeout(timeout)));
 }
 return sessions.get(target);
}

async function translateArticle(article,session){
 const copy=article.cloneNode(true);
 const walker=document.createTreeWalker(copy,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  if(!article.isConnected)return;
  const node=walker.currentNode;
  if(!/[가-힣]/.test(node.data)||node.parentElement.closest('code,pre,svg,.katex,.concept-diagram,[translate="no"]'))continue;
  const original=node.data.trim();
  const result=await session.translate(original);
  if(!result.trim())throw Error('Empty translation');
  node.data=node.data.replace(original,()=>result);
 }
 if(!article.isConnected)return;
 copy.lang='en';
 article.replaceWith(copy);
 for(const link of document.querySelectorAll('.toc [data-section]')){
  const heading=document.getElementById(link.dataset.section);
  if(heading)link.textContent=heading.textContent;
 }
}

export async function translateSelection(event){
 const button=event.target.closest('[data-translate]');
 if(!button||button.disabled)return;
 const target=button.dataset.translate,korean=target==='ko';
 const status=button.nextElementSibling;
 const article=button.closest('.reading-layout')?.querySelector('.article');
 const excerpt=button.closest('.research-tldr')?.querySelector('.original-excerpt');
 button.disabled=true;
 status.textContent=korean?'기기 내 번역 준비 중 · 첫 사용 시 언어 팩 다운로드':'Preparing on-device translation. A language pack may download.';
 try{
  const session=await translator(target);
  if(!button.isConnected)return;
  if(korean){
   const result=await session.translate(excerpt.textContent);
   if(!result.trim())throw Error('Empty translation');
   status.textContent='자동 번역 · '+result;
  }else{
   status.textContent='Translating…';
   await translateArticle(article,session);
   if(!button.isConnected)return;
   button.closest('.source-notice').replaceChildren(status);
   status.textContent='Machine translation · Switch to 한국어 for the original article.';
  }
  button.remove();
 }catch{
  sessions.delete(target);
  button.disabled=false;
  status.textContent=korean?'이 기기에서 번역할 수 없습니다. 원문을 표시합니다.':'Translation unavailable. The Korean article is unchanged.';
 }
}
