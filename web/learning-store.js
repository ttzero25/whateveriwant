export const learningKey='whateveriwant-learning';
export const paperStates={queue:['읽을 예정','To read'],reading:['읽는 중','Reading'],read:['읽음','Read'],built:['구현 완료','Implemented']};
export const documentStates={read:['읽음','Read'],done:['학습 완료','Completed']};

export function isRecord(value){
 return !!value&&typeof value==='object'&&!Array.isArray(value);
}

export function validRepo(url){
 if(url==='')return true;
 try{
  const link=new URL(url);
  return link.origin==='https://github.com'&&!link.username&&!link.password&&/^\/[\w.-]+\/[\w.-]+\/?$/.test(link.pathname);
 }catch{return false;}
}

export function parseLearning(data){
 if(!isRecord(data)||![data.documents,data.papers,data.workspaces].every(isRecord))throw Error('Invalid learning data');
 const documents={},papers={},workspaces={};
 for(const [id,value] of Object.entries(data.documents)){
  if(!/^[\w-]+\/[\w-]+$/.test(id)||!isRecord(value)||!Number.isSafeInteger(value.opened)||value.opened<0||typeof value.status!=='string'||
    value.status!==''&&!Object.hasOwn(documentStates,value.status))throw Error('Invalid document progress');
  documents[id]={status:value.status,opened:value.opened};
 }
 for(const [id,state] of Object.entries(data.papers)){
  if(!/^(news:https:\/\/|conference:)/.test(id)||!Object.hasOwn(paperStates,state)||typeof state!=='string')throw Error('Invalid reading status');
  papers[id]=state;
 }
 for(const [id,work] of Object.entries(data.workspaces)){
  if(!/^[a-z0-9-]+$/.test(id)||Object.hasOwn(Object.prototype,id)||!isRecord(work))throw Error('Invalid workspace');
  const {notes,repo,steps,started,completed}=work;
  if(typeof notes!=='string'||typeof repo!=='string'||!validRepo(repo)||!Array.isArray(steps)||steps.length!==5||
   steps.some(step=>typeof step!=='boolean')||![started,completed].every(date=>typeof date==='string'&&(!date||/^\d{4}-\d{2}-\d{2}$/.test(date))))throw Error('Invalid project record');
  workspaces[id]={notes,repo,steps,started,completed};
 }
 return {documents,papers,workspaces};
}

export function readLearning(){
 const stored=localStorage.getItem(learningKey);
 return stored===null?{documents:{},papers:{},workspaces:{}}:parseLearning(JSON.parse(stored));
}

export function editLearning(change){
 const data=readLearning();
 change(data);
 localStorage.setItem(learningKey,JSON.stringify(parseLearning(data)));
 return data;
}

export function workspaceFor(data,id){
 return data.workspaces[id]??={notes:'',repo:'',steps:Array(5).fill(false),started:'',completed:''};
}

export function writeRecords(records){
 const previous=[];
 try{
  for(const [key,value] of Object.entries(records)){
   const old=localStorage.getItem(key);
   if(old===value)continue;
   localStorage.setItem(key,value);
   previous.push([key,old]);
  }
 }catch(error){
  for(const [key,value] of previous.reverse()){
   if(value===null)localStorage.removeItem(key);
   else localStorage.setItem(key,value);
  }
  throw error;
 }
}
