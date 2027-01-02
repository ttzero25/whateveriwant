import {bookmarkKey,readBookmarks,serializeBookmarks,parseBookmarks} from './bookmark-store.js';
import {progressKey,historyKey,readProgress,parseProgress,parseHistory} from './project-store.js';
import {learningKey,readLearning,parseLearning,writeRecords,isRecord} from './learning-store.js';

const format='whateveriwant-personal';
const readHistory=()=>parseHistory(JSON.parse(localStorage.getItem(historyKey)??'{}'));

export function exportPersonal(){
 return JSON.stringify({format,version:1,bookmarks:JSON.parse(serializeBookmarks(readBookmarks())),
  progress:Object.fromEntries(readProgress()),history:readHistory(),learning:readLearning()});
}

export function parseBackup(text){
 const data=JSON.parse(text);
 if(data?.format!==format)return {bookmarks:parseBookmarks(text)};
 if(data.version!==1||!isRecord(data.progress))throw Error('Invalid personal backup');
 const bookmarks=parseBookmarks(JSON.stringify(data.bookmarks));
 const progress=parseProgress(data.progress);
 if(progress.size!==Object.keys(data.progress).length)throw Error('Unknown project');
 return {bookmarks,progress,history:parseHistory(data.history),learning:parseLearning(data.learning)};
}

function mergeHistory(incoming){
 const history=readHistory();
 for(const [day,snapshot] of Object.entries(incoming)){
  if(!history[day]){history[day]=snapshot;continue;}
  if(!snapshot.alternatives)continue;
  const extra=history[day].alternatives??={picks:[],agentPicks:[],related:{}};
  for(const field of ['picks','agentPicks'])extra[field]=[...new Set([...extra[field],...snapshot.alternatives[field]])];
  extra.related={...snapshot.alternatives.related,...extra.related};
 }
 return history;
}

export function restorePersonal(backup){
 const bookmarks=readBookmarks(),progress=readProgress(),learning=readLearning();
 for(const [id,record] of backup.bookmarks){
  if(!bookmarks.has(id)||!bookmarks.get(id).title)bookmarks.set(id,record);
 }
 for(const [id,status] of backup.progress){
  if(!progress.has(id)&&!learning.workspaces[id])progress.set(id,status);
 }
 for(const field of ['documents','papers','workspaces']){
  learning[field]={...backup.learning[field],...learning[field]};
 }
 for(const [id,work] of Object.entries(learning.workspaces))if(progress.get(id)!=='completed')work.completed='';
 writeRecords({[bookmarkKey]:serializeBookmarks(bookmarks),[progressKey]:JSON.stringify(Object.fromEntries(progress)),
  [historyKey]:JSON.stringify(mergeHistory(backup.history)),[learningKey]:JSON.stringify(learning)});
 window.updateBookmarkCount?.();
}
