import {loadCatalog} from './bookmarks.js';
import {loadBookmarks} from './bookmark-store.js';
import {loadSecurityNews} from './security-news.js';
import {ideas} from './project-ideas.js';
import {currentView,rememberView} from './view-state.js';

function result(title,url,detail,...terms){
 return {title,url,detail,text:[title,detail,...terms].join(' ').toLowerCase()};
}

async function searchFeeds(){
 const [catalog,news]=await Promise.allSettled([loadCatalog(),loadSecurityNews()]);
 const entries=new Map((catalog.value?.items||[]).map(entry=>[entry.entry_id,entry]));
 for(const [id,entry] of loadBookmarks())if(entry.title&&!entries.has(id))entries.set(id,entry);
 const papers=[...entries.values()].map(item=>result(item.title,item.url,`${item.name} · ${item.date||item.year}`,item.tags,item.tldr?.ko,item.tldr?.en));
 const sources=new Map(news.value?.sources.map(source=>[source.id,source.name]));
 const issues=(news.value?.items||[]).map(item=>result(item.title,item.url,sources.get(item.source)||item.source,item.excerpt,item.tags));
 return {papers,issues,partial:catalog.status==='rejected'||catalog.value.partial||news.status==='rejected'};
}

export function setupSearch(main,translate){
 const panel=main.querySelector('#home-search-results');
 const search=main.querySelector('#search');
 search.placeholder=translate('문서, 프로젝트, 논문, 보안 이슈 검색','Search documents, projects, papers and news');
 search.setAttribute('aria-label',search.placeholder);
 const heading=panel.querySelector('h2');
 heading.textContent=translate('통합 검색','Search results');
 const filters=panel.querySelector('.filters'),grid=panel.querySelector('#documents');
 const tabs=document.createElement('div'),message=document.createElement('small'),results=document.createElement('div');
 tabs.className='search-scopes';message.setAttribute('role','status');results.className='search-extras';
 filters.before(tabs,message);grid.after(results);
 const labels={documents:translate('문서','Documents'),projects:translate('프로젝트','Projects'),papers:translate('논문·동향','Papers & updates'),issues:translate('보안 이슈','Security news')};
 for(const scope of Object.keys(labels)){
  const button=document.createElement('button');button.className='chip';button.dataset.scope=scope;
  button.addEventListener('click',()=>{chosen=scope;visible=10;save();render();});tabs.append(button);
 }
 const projects=ideas.map(idea=>result(translate(...idea.title),`#/projects/work/${idea.id}`,idea.stack,...idea.title,...idea.brief,idea.paper.title,idea.tags));
 const saved=currentView();
 let chosen=Object.hasOwn(labels,saved.scope)?saved.scope:'',visible=saved.visible||10,term=saved.query?.trim().toLowerCase()||'';
 let request,feeds;
 function save(){rememberView({...currentView(),scope:chosen,visible});}
 function render(){
  if(!panel.isConnected||!term)return;
  const matches={documents:grid.querySelectorAll('.doc-card')};
  for(const [name,list] of Object.entries({projects,papers:feeds?.papers,issues:feeds?.issues}))matches[name]=list?.filter(item=>item.text.includes(term));
  const active=chosen||(currentView().filter!=='전체'?'documents':Object.keys(matches).find(key=>matches[key]?.length))||'documents';
  for(const button of tabs.children){
   const key=button.dataset.scope;
   button.textContent=`${labels[key]} ${matches[key]?.length??'…'}`;
   button.setAttribute('aria-pressed',String(key===active));button.classList.toggle('active',key===active);
  }
  message.textContent=!feeds?translate('논문과 뉴스를 검색 중입니다…','Searching papers and news…'):feeds.partial?translate('일부 출처는 불러오지 못했어요.','Some sources could not be loaded.'):'';
  grid.hidden=filters.hidden=active!=='documents';
  results.replaceChildren();
  if(active==='documents'||!matches[active])return;
  const list=matches[active];
  if(!list.length)results.textContent=translate('검색 결과가 없어요.','No results.');
  for(const {title,url,detail} of list.slice(0,visible)){
   const link=document.createElement('a'),caption=document.createElement('small');
   link.className='study-link';link.href=url;caption.textContent=detail;
   if(active!=='projects'){link.target='_blank';link.rel='noopener noreferrer';}
   link.append(caption,title,active==='projects'?' →':' ↗');results.append(link);
  }
  if(list.length>visible){
   const more=document.createElement('button');more.className='chip';more.textContent=translate('더 보기','Show more');
   more.addEventListener('click',()=>{visible+=10;save();render();results.children[visible-10].focus();});results.append(more);
  }
 }
 return (query,filter)=>{
  const next=query.trim().toLowerCase();
  if(term!==next)visible=10;
  if(!next)chosen='';
  term=next;
  rememberView({query,filter,scope:chosen,visible});
  if(!term)return;
  request??=searchFeeds().then(data=>{feeds=data;render();});
  render();return request;
 };
}
