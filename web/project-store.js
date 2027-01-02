import {ideas,trackIdeas} from './project-ideas.js';

export const progressKey='whateveriwant-projects-in-progress';
const historyKey='whateveriwant-project-history';
const statuses=new Set(['progress','completed']);
const knownIds=new Set(ideas.map(idea=>idea.id));
const dailyIds=new Set(trackIdeas.map(idea=>idea.id));

export function readProgress(){
 const saved=JSON.parse(localStorage.getItem(progressKey)??'{}');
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
 localStorage.setItem(progressKey,JSON.stringify(Object.fromEntries(current)));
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
  for(const entry of [history[day],seen[day]]){
   if(!Array.isArray(entry?.picks)||!Array.isArray(entry.agentPicks))continue;
   const restore=ids=>ids.filter(id=>dailyIds.has(id)).map(id=>({id,related:safePaper(entry.related?.[id])}));
   const snapshot={day,picks:restore(entry.picks),agentPicks:restore(entry.agentPicks)};
   if(!snapshot.picks.length&&!snapshot.agentPicks.length)continue;
   if(!past.has(day))past.set(day,snapshot);
   else if(JSON.stringify(past.get(day))!==JSON.stringify(snapshot))past.set(`${day}:local`,snapshot);
  }
 }
 return {past,storageError};
}
