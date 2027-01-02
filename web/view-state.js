export function currentView(){
 return history.state?.route===location.hash?history.state.view||{}:{};
}

export function rememberView(view){
 try{history.replaceState({...history.state,route:location.hash,view},'');}catch{}
}

export function restoreFilters(container,prefix,state){
 const saved=currentView();
 for(const field of Object.keys(state)){
  const value=saved[field];
  if(typeof value!==typeof state[field])continue;
  if(field==='bookmarked'){state[field]=value;continue;}
  const input=container.querySelector(`#${prefix}-${field==='query'?'search':field}`);
  if(!input||input.options&&![...input.options].some(option=>option.value===value))continue;
  input.value=state[field]=value;
 }
 return Number.isInteger(saved.visible)&&saved.visible>=24?saved.visible:24;
}

let pending,ready=false;
export function savePosition(){
 if(!ready||history.state?.route!==location.hash)return;
 try{history.replaceState({...history.state,top:window.scrollY},'');}catch{}
}

export async function restorePosition(render){
 ready=false;
 const route=location.hash;
 const top=history.state?.route===route?history.state.top:0;
 if(history.state?.route!==route)history.replaceState({route},'');
 window.scrollTo(0,0);
 const task=render();
 pending=task;
 await task;
 if(location.hash!==route||pending!==task)return;
 if(top>0&&!window.scrollY)window.scrollTo(0,top);
 ready=true;
}
