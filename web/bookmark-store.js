export const bookmarkKey='whateveriwant-bookmarks';

export function snapshot(item,name,watch){
 const {entry_id,entry_kind,source_ids,year,date,date_kind,kind,title,url,tags,tldr,featured,concept}=item;
 return {entry_id,entry_kind,source_ids,year,date,date_kind,kind,title,url,tags,tldr,featured,concept,name,watch};
}

export function parseBookmarks(text){
 const data=JSON.parse(text);
 const entries=Array.isArray(data)?data.map(entry_id=>({entry_id})):data?.version===2?data.entries:null;
 if(!Array.isArray(entries))throw Error('Unknown bookmark format');
 const bookmarks=new Map();
 for(const entry of entries){
  const id=entry?.entry_id;
  if(typeof id!=='string'||!(/^(news:https:\/\/|conference:)/.test(id)))throw Error('Invalid bookmark ID');
  if(Object.keys(entry).length===1){bookmarks.set(id,{entry_id:id});continue;}
  const fields=[entry.url,entry.date,entry.date_kind,entry.kind,entry.watch,entry.tldr?.ko,entry.tldr?.en,entry.concept?.ko,entry.concept?.en];
  if(fields.some(value=>value!==undefined&&typeof value!=='string'))throw Error('Invalid bookmark fields');
  const url=new URL(entry.url);
  if(url.protocol!=='https:'||url.username||url.password||!entry.title||typeof entry.title!=='string'||
    !Number.isInteger(entry.year)||!Array.isArray(entry.tags)||!entry.tags.every(tag=>typeof tag==='string')||
    !Array.isArray(entry.source_ids)||typeof entry.source_ids[0]!=='string'||typeof entry.name!=='string'||
    (entry.entry_kind==='news'?id!=='news:'+entry.url:entry.entry_kind!=='conference'||!id.startsWith('conference:'))||
    (entry.concept&&(typeof entry.concept.slug!=='string'||!/^[a-z0-9-]+$/.test(entry.concept.slug))))throw Error('Invalid bookmark data');
  bookmarks.set(id,snapshot(entry,entry.name,entry.watch));
 }
 return bookmarks;
}

export function serializeBookmarks(bookmarks){
 return JSON.stringify({version:2,entries:[...bookmarks.values()]});
}

export function readBookmarks(){
 return parseBookmarks(localStorage.getItem(bookmarkKey)??'[]');
}

export function loadBookmarks(){
 try{return readBookmarks();}catch{return new Map();}
}

function writeBookmarks(bookmarks){
 localStorage.setItem(bookmarkKey,serializeBookmarks(bookmarks));
 window.updateBookmarkCount?.();
}

export function setBookmark(id,record){
 const bookmarks=readBookmarks();
 if(record)bookmarks.set(id,record);
 else bookmarks.delete(id);
 writeBookmarks(bookmarks);
}

export function mergeBookmarks(records,legacyOnly=false){
 const bookmarks=readBookmarks();
 let changed=0;
 for(const record of records){
  const existing=bookmarks.get(record.entry_id);
  if(existing?.title||(!existing&&legacyOnly)||(existing&&!record.title))continue;
  bookmarks.set(record.entry_id,record);
  changed++;
 }
 if(changed)writeBookmarks(bookmarks);
 return changed;
}

export async function syncBookmarkFile(handle){
 const original=await (await handle.getFile()).text();
 const remote=parseBookmarks(original);
 if(!remote.size)throw Error('Select a nonempty bookmark backup');
 const incoming=[...remote.values()];
 const local=readBookmarks();
 let exported=0;
 for(const [id,entry] of local){
  const current=remote.get(id);
  if(!current||(!current.title&&entry.title)){
   remote.set(id,entry);
   exported++;
  }
 }
 if(exported){
  const writer=await handle.createWritable({mode:'exclusive'});
  try{
   await writer.write(serializeBookmarks(remote));
   if(await (await handle.getFile()).text()!==original)throw Error('Backup changed during sync');
   await writer.close();
  }catch(error){
   await writer.abort().catch(()=>{});
   throw error;
  }
 }
 const imported=mergeBookmarks(incoming);
 return {imported,exported};
}
