import {ideas,trackIdeas} from './project-ideas.js';
import {learningKey,readLearning,workspaceFor,writeRecords} from './learning-store.js';
import {seoulDay} from './daily-updates.js';

export const progressKey='whateveriwant-projects-in-progress';
export const historyKey='whateveriwant-project-history';
const statuses=new Set(['progress','completed']);
const knownIds=new Set(ideas.map(idea=>idea.id));
const dailyIds=new Set(trackIdeas.map(idea=>idea.id));

export function readProgress(){
 return parseProgress(JSON.parse(localStorage.getItem(progressKey)??'{}'));
}

export function parseProgress(saved){
 if(!saved||typeof saved!=='object')throw Error('Invalid project progress');
 const entries=Array.isArray(saved)?saved.map(id=>[id,'progress']):Object.entries(saved);
 if(entries.some(([,status])=>!statuses.has(status)))throw Error('Invalid project status');
 return new Map(entries.filter(([id])=>knownIds.has(id)));
}

export function setProgress(id,status){
 if(!knownIds.has(id)||status!==null&&!statuses.has(status))throw Error('Invalid project status');
 const current=readProgress();
 if(status)current.set(id,status);
 else current.delete(id);
 const data=readLearning();
 const work=workspaceFor(data,id);
 if(status==='progress'&&!work.started)work.started=seoulDay();
 work.completed=status==='completed'?seoulDay():'';
 writeRecords({[progressKey]:JSON.stringify(Object.fromEntries(current)),[learningKey]:JSON.stringify(data)});
 return current;
}

function safePaper(paper){
 if(!paper)return null;
 const {title,url,date}=paper;
 return typeof title==='string'&&typeof url==='string'&&url.startsWith('https://')&&typeof date==='string'?{title,url,date}:null;
}

export function projectSnapshot({picks,agentPicks}){
 const related={};
 for(const pick of [...picks,...agentPicks]){
  const paper=safePaper(pick.related);
  if(paper)related[pick.id]=paper;
 }
 return {picks:picks.map(pick=>pick.id),agentPicks:agentPicks.map(pick=>pick.id),related};
}

function parseSnapshot(entry){
 if(!Array.isArray(entry?.picks)||!Array.isArray(entry.agentPicks))throw Error('Invalid picks');
 const restore=ids=>ids.map(id=>{
  if(!dailyIds.has(id))throw Error('Invalid project');
  const related=entry.related?.[id];
  if(related&&!safePaper(related))throw Error('Invalid paper');
  return {id,related};
 });
 return projectSnapshot({picks:restore(entry.picks),agentPicks:restore(entry.agentPicks)});
}

export function parseHistory(history){
 if(!history||typeof history!=='object'||Array.isArray(history))throw Error('Invalid history');
 const days={};
 for(const [day,entry] of Object.entries(history)){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day))throw Error('Invalid day');
  days[day]=parseSnapshot(entry);
  if(entry.alternatives)days[day].alternatives=parseSnapshot(entry.alternatives);
 }
 return days;
}

export function rememberAlternatives(day,rows,agents){
 const seen=JSON.parse(localStorage.getItem(historyKey));
 const original=seen[day],field=agents?'agentPicks':'picks';
 const extra=original.alternatives??={picks:[],agentPicks:[],related:{}};
 const count=extra[field].length;
 for(const {idea,recent} of rows){
  if(original[field].includes(idea.id)||extra[field].includes(idea.id))continue;
  extra[field].push(idea.id);
  const related=safePaper(recent[0]);
  if(related)extra.related[idea.id]=related;
 }
 if(extra[field].length!==count)localStorage.setItem(historyKey,JSON.stringify(seen));
}

export function pastProjects(digest,daily){
 const history={...digest?.history};
 if(digest&&digest.day<daily.day)history[digest.day]=projectSnapshot(digest);
 let seen={},storageError=false;
 try{
  const saved=JSON.parse(localStorage.getItem(historyKey)??'{}');
  if(!saved||Array.isArray(saved)||typeof saved!=='object')throw Error('Invalid project history');
  seen=saved;
  if(!seen[daily.day]){
   seen[daily.day]=projectSnapshot(daily);
   localStorage.setItem(historyKey,JSON.stringify(seen));
  }
 }catch{storageError=true;}
 const days=new Set([...Object.keys(history),...Object.keys(seen)]);
 const past=new Map();
 for(const day of [...days].sort().reverse()){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||day>=daily.day)continue;
  for(const entry of [history[day],seen[day],seen[day]?.alternatives]){
   if(!Array.isArray(entry?.picks)||!Array.isArray(entry.agentPicks))continue;
   const restore=ids=>ids.filter(id=>dailyIds.has(id)).map(id=>({id,related:safePaper(entry.related?.[id])}));
   const snapshot={day,picks:restore(entry.picks),agentPicks:restore(entry.agentPicks)};
   if(!snapshot.picks.length&&!snapshot.agentPicks.length)continue;
   if(entry===seen[day]?.alternatives)past.set(`${day}:alternatives`,snapshot);
   else if(!past.has(day))past.set(day,snapshot);
   else if(JSON.stringify(past.get(day))!==JSON.stringify(snapshot))past.set(`${day}:local`,snapshot);
  }
 }
 return {past,storageError};
}
