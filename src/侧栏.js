// 布局、显示范围、两套收藏仅保留在当前浏览器。组件不保存实体标识。
const widgets={weatherBox:'时间与天气',favoriteBox:'常用开关',acBox:'空调速览',sceneBox:'一键操作',roomBox:'房间灯光',nowBox:'正在亮灯',overviewBox:'一楼窗帘',warmBox:'主卧水暖毯',musicBox:'小爱音箱',choresBox:'家电与宠物',hostBox:'家庭服务器',printerBox:'3D 打印机',laundryBox:'洗衣与烘干',linkState:'连接状态'}
const defaultRails=()=>[['weatherBox','favoriteBox','acBox','sceneBox'],['overviewBox','warmBox','musicBox','choresBox','hostBox','printerBox','laundryBox','linkState']]
const defaultScope=()=>({overviewBox:1,warmBox:2})
const defaultFavorites=[0,2,4,1,15,6]
const upperFavorites=[21,22,23,24,37,38]
function readPreferences(){
 let p
 try{p=JSON.parse(localStorage.getItem('openhome.panel.v2'))}catch{}
 const pair=p?.rails
 const ok=Array.isArray(pair)&&pair.length===2&&pair.every(col=>Array.isArray(col)&&col.length<=Object.keys(widgets).length&&col.every(k=>typeof k==='string'&&Object.hasOwn(widgets,k)))&&new Set(pair.flat()).size===pair.flat().length
 const rails=ok?pair:defaultRails()
 if(ok&&!(p.edition>=5)){
  // 沿用用户之前的换边、排序、移除与收藏。新设备卡只跟随原有组件加入。
  if(!(p.edition>=3)&&JSON.stringify(pair)===JSON.stringify([['weatherBox','favoriteBox','acBox'],['overviewBox','hostBox','linkState']]))pair[1].splice(1,0,'musicBox','choresBox')
  if(!(p.edition>=4)&&!pair.flat().includes('sceneBox'))pair[0].push('sceneBox')
  for(const col of rails){
   const after=(id,keys)=>{if(col.includes(id))col.splice(col.indexOf(id)+1,0,...keys.filter(k=>!rails.flat().includes(k)))}
   after('overviewBox',['warmBox'])
   if(rails.flat().includes('choresBox'))after(rails.flat().includes('hostBox')?'hostBox':'choresBox',['printerBox','laundryBox'])
  }
 }
 const scope=defaultScope()
 for(const id of Object.keys(widgets))if([0,1,2].includes(p?.scope?.[id]))scope[id]=p.scope[id]
 const list=(v,fallback)=>Array.isArray(v)?[...new Set(v.filter(i=>lampById.has(i)))]:[...fallback]
 return {edition:5,rails,scope,favorites:list(p?.favorites,defaultFavorites),upstairsFavorites:list(p?.upstairsFavorites,upperFavorites),labels:p?.labels===true,wide:p?.wide===true}
}
function makeButton(label,action){
 const node=document.createElement('button')
 node.type='button';node.textContent=label;node.onclick=action
 return node
}
function createLayout(root,by,shell,prefs,save,closeOthers,redraw,workspace){
 const edit=by('layoutUI'),stacks=[by('leftStack'),by('rightStack')]
 const rails=[by('quick'),by('devices')],handles=new Map(),ghost=by('moveLabel')
 const names=['常驻','仅一楼','仅二楼'],scopeKeys=names.map((_,k)=>by('scope'+k))
 let draft,scope,selected,drag,level=0,full=false,returnAfterDetails=false
 const editing=()=>!edit.hidden
 const shown=id=>!prefs.scope[id]||prefs.scope[id]===level+1
 function arrange(){
  const editingNow=editing(),cols=editingNow?draft:prefs.rails
  const enabled=cols.map(col=>col.filter(id=>editingNow||shown(id)))
  shell.classList.toggle('editingWidgets',editingNow)
  by('floorDock').inert=editingNow
  for(const id of Object.keys(widgets)){
   const w=by(id)
   w.hidden=true
   w.classList.toggle('tile',true)
   w.classList.toggle('otherFloor',editingNow&&!!scope[id]&&scope[id]!==level+1)
   w.classList.toggle('deviceTile',['hostBox','printerBox','laundryBox'].includes(id))
   for(const child of w.children)child.inert=editingNow&&child!==handles.get(id)
   const handle=handles.get(id)
   handle.hidden=!editingNow
   if(editingNow){
    handle.textContent=widgets[id]
    const tag=document.createElement('small')
    tag.className=scope[id]?'scoped':''
    tag.textContent=names[scope[id]||0];handle.append(tag)
    handle.setAttribute('aria-description',tag.textContent)
   }
  }
  enabled.forEach((col,k)=>{
   rails[k].classList.toggle('empty',!editingNow&&!col.length)
   for(const id of col){const w=by(id);w.hidden=false;rails[k].append(w)}
   const link=by(k?'openInfo':'openQuick')
   link.hidden=!col.length;link.setAttribute('aria-label',(k?'右侧栏 · ':'左侧栏 · ')+col.map(id=>widgets[id]).join('、'))
  })
  // 只为默认设备序列对齐。用户重新排序后，卡片按实际位置排列。
  rails[1].classList.toggle('anchored',!editingNow&&enabled[1].join(' ')===defaultRails()[1].filter(id=>!defaultScope()[id]||defaultScope()[id]===level+1).join(' '))
  shell.classList.toggle('emptyLeft',!editingNow&&!enabled[0].length)
  shell.classList.toggle('emptyRight',!editingNow&&!enabled[1].length)
  by('infoText').textContent=enabled[1].includes('overviewBox')?'设备信息':'右侧栏'
  shell.classList.toggle('noWeather',!enabled[0].includes('weatherBox'))
  workspace.arrange();redraw()
 }
 function stopDrag(){
  if(!drag)return
  drag.el.classList.toggle('dragging',false)
  drag.el.style.transform=''
  ghost.hidden=true;drag=null
  for(const col of [...stacks,...rails]){
   col.classList.toggle('over',false);col.classList.toggle('atEnd',false)
   for(const node of col.children)node.classList.toggle('before',false)
  }
 }
 function locate(id){
  const side=draft.findIndex(col=>col.includes(id))
  return [side,side<0?-1:draft[side].indexOf(id)]
 }
 function choose(id){
  selected=id
  const [s,i]=locate(id)
  by('widgetName').textContent=s<0?'添加一个组件':widgets[id]
  by('scopeBar').hidden=s<0
  for(const col of stacks)for(const node of col.children)node.setAttribute('aria-pressed',String(node.widget===id))
  for(const [key,handle] of handles)handle.setAttribute('aria-pressed',String(key===id))
  scopeKeys.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===(scope[id]||0))))
  by('up').disabled=i<1;by('down').disabled=i<0||i===draft[s].length-1
  by('hideWidget').disabled=by('changeSide').disabled=s<0
 }
 function move(side,index){
  const [s,i]=locate(selected);if(s<0)return
  draft[s].splice(i,1)
  if(side>=0)draft[side].splice(index,0,selected)
  else selected=draft[s][Math.min(i,draft[s].length-1)]||draft[1-s][0]
  build()
 }
 function bindDrag(node,id,direct=false){
  node.onpointerdown=e=>{
   if(!editing()||e.button!==0||drag)return
   choose(id)
   drag={id:e.pointerId,el:node,x:e.clientX,y:e.clientY,side:-1}
   node.setPointerCapture(e.pointerId)
  }
  node.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(!drag.active&&Math.hypot(dx,dy)<6)return
   drag.active=true;node.classList.toggle('dragging',true)
   if(direct){
    const rect=shell.getBoundingClientRect()
    ghost.hidden=false;ghost.textContent=widgets[id]
    ghost.style.left=(e.clientX-rect.left)+'px';ghost.style.top=(e.clientY-rect.top)+'px'
   }else node.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale(1.025)'
   drag.side=-1
   const targets=direct?rails:stacks
   targets.forEach((col,k)=>{
    const b=col.getBoundingClientRect()
    const over=e.clientX>=b.left-6&&e.clientX<=b.right+6&&e.clientY>=b.top-14&&e.clientY<=b.bottom+16
    if(direct&&over)col.scrollTop+=e.clientY<b.top+30?-14:e.clientY>b.bottom-30?14:0
    col.classList.toggle('over',over)
    const rest=direct?draft[k].filter(key=>key!==id).map(key=>by(key)):Array.from(col.children).filter(n=>n!==node)
    const i=over?rest.findIndex(n=>{const r=n.getBoundingClientRect();return e.clientY<r.top+r.height/2}):-1
    rest.forEach((n,j)=>n.classList.toggle('before',j===i))
    col.classList.toggle('atEnd',over&&i<0)
    if(over){drag.side=k;drag.index=i<0?rest.length:i}
   })
  }
  node.onpointercancel=node.onlostpointercapture=e=>{if(drag?.id===e.pointerId)stopDrag()}
  node.onpointerup=e=>{
   if(drag?.id!==e.pointerId)return
   const {active,side,index}=drag
   stopDrag()
   if(active&&side>=0)move(side,index)
  }
 }
 for(const [id,title] of Object.entries(widgets)){
  const handle=makeButton('',()=>choose(id))
  handle.className='widgetGrip';handle.setAttribute('aria-label','移动'+title)
  bindDrag(handle,id,true);handles.set(id,handle);by(id).append(handle)
 }
 function build(){
  stopDrag()
  draft.forEach((col,k)=>{
   stacks[k].replaceChildren()
   for(const id of col){
    const node=makeButton('',()=>choose(id))
    node.widget=id
    node.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path stroke-width="3.5" d="M8 5h.1m7.9 0h.1M8 12h.1m7.9 0h.1M8 19h.1m7.9 0h.1"/></svg>'+widgets[id]
    bindDrag(node,id);stacks[k].append(node)
   }
  })
  const pool=Object.keys(widgets).filter(id=>!draft.flat().includes(id))
  by('library').hidden=!pool.length
  by('shelf').replaceChildren(...pool.map(id=>makeButton('＋ '+widgets[id],()=>{
   draft[Number(draft[0].length>draft[1].length)].push(id);selected=id;build()
  })))
  arrange();choose(selected)
 }
 function cancel(){
  stopDrag();edit.hidden=true;arrange()
 }
 by('edit').onclick=()=>{
  const opening=edit.hidden
  closeOthers()
  if(!opening)return
  draft=prefs.rails.map(col=>col.slice());scope={...prefs.scope};selected=draft.flat()[0]
  edit.hidden=false;build()
 }
 by('smallEdit').innerHTML=by('edit').innerHTML
 by('smallEdit').onclick=by('edit').onclick
 scopeKeys.forEach((b,k)=>b.onclick=()=>{if(selected){scope[selected]=k;arrange();choose(selected)}})
 by('up').onclick=()=>{const [s,i]=locate(selected);if(i>0)move(s,i-1)}
 by('down').onclick=()=>{const [s,i]=locate(selected);if(i>=0)move(s,i+1)}
 by('changeSide').onclick=()=>{const [s]=locate(selected);if(s>=0)move(1-s,draft[1-s].length)}
 by('hideWidget').onclick=()=>move(-1)
 by('defaults').onclick=()=>{draft=defaultRails();scope=defaultScope();selected=draft[0][0];build()}
 by('discard').onclick=cancel
 by('applyLayout').onclick=()=>{prefs.rails=draft;prefs.scope=scope;cancel();save()}
 // 顶层浮层只包含自己的组件，退出即恢复 HA 原始导航。旧版 WebKit 可回退到固定定位。
 function expand(next,remember=true){
  const b=by('expand')
  if(!next&&shell.hasAttribute('popover')){
   try{shell.hidePopover()}catch{}
   shell.removeAttribute('popover')
  }
  full=next
  shell.classList.toggle('wide',next);root.host.classList.toggle('wideHost',next)
  if(next&&typeof shell.showPopover==='function'&&!shell.hasAttribute('popover')){
   try{shell.setAttribute('popover','manual');shell.showPopover()}catch{shell.removeAttribute('popover')}
  }
  b.title=next?'退出全屏':'全屏显示'
  b.setAttribute('aria-label',b.title)
  b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+(next?'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4':'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6')+'"/></svg>'
  if(remember){returnAfterDetails=false;prefs.wide=next;save()}
  redraw()
 }
 by('expand').onclick=()=>{closeOthers();expand(!full)}
 const escape=e=>{
  if(e.key!=='Escape')return
  if(!closeOthers()&&full)expand(false)
 }
 const installedAt=location.pathname
 const onPage=()=>location.pathname===installedAt
 const leaving=()=>{
  if(onPage())return
  returnAfterDetails=false
  if(full)expand(false,false)
 }
 const restore=e=>{
  if(!returnAfterDetails||e.detail?.dialog!=='ha-more-info-dialog')return
  returnAfterDetails=false
  if(onPage()&&prefs.wide)expand(true,false)
 }
 window.addEventListener('dialog-closed',restore)
 window.addEventListener('keydown',escape)
 window.addEventListener('location-changed',leaving)
 window.addEventListener('popstate',leaving)
 arrange();expand(prefs.wide&&onPage(),false)
 return {
  revealHA:()=>{if(full){returnAfterDetails=true;expand(false,false)}},
  cancel,level(k){level=k;arrange();for(const rail of rails)rail.scrollTop=0},dispose(){
   stopDrag()
   window.removeEventListener('dialog-closed',restore);window.removeEventListener('keydown',escape);window.removeEventListener('location-changed',leaving);window.removeEventListener('popstate',leaving)
   if(full)expand(false,false)
  }
 }
}
