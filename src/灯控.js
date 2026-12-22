function createLamps(by,stage,lamps,pinData,prefs,save,closeOthers,toggle,detail){
 const glyphs={
  wall:'M5 3v18M5 14h5m0-7h8l3 8H7zM14 16v3',
  quad:'M3 3h18v18H3zM8 8h.1m7.9 0h.1M8 16h.1m7.9 0h.1',
  strip:'M6 5h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM7 9h10v6H7z',
  track:'M2 4h20M8 4v5m9-5v5M6 8l5 3-4 7-5-3zM15 8l5 3-4 7-5-3z',
  pendant:'M12 2v5M8 7h8l5 9H3l5-9m2 13h4',
  drop:'M9 2h6m-3 0v6m-2 3V8h4v3M4 11h16v3H4zM8 14a4 4 0 1 0 8 0',
  floor:'M8 3h8l3 9H5l3-9m4 9v9m-5 0h10',
  stairs:'M2 20h6v-5h5v-5h5V5h4',
  down:'M4 6h16v4H4zM8 14l-3 5m7-5v6m4-6 3 5',
  tv:'M3 5h18v12H3zM8 21h8',
  cabinet:'M4 4h16v10H4zM12 4v10m-8 5h16'
 }

 const icon=key=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyphs[key]+'"/></svg>'
  const quickArt=new Map([
  [0,'客厅灯带','M5 7h22a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM8 12h16v8H8Z','M5.5 9.5h21v13h-21z'],
  [2,'客厅筒灯','M5 9c0-5 22-5 22 0v4c0 5-22 5-22 0ZM5 13c0-5 22-5 22 0M10 20l-3 5m9-5v7m6-7 3 5','M9 15h14l6 13H3Z'],
  [4,'沙发轨道','M3 5h26M10 5v6m13-6v6M8 10l6 3-4 8-6-3zM21 10l6 3-4 8-6-3z','M4 18l6 3-1 7H0ZM17 18l6 3-1 7H12Z'],
  [1,'餐桌吊灯','M16 3v6m-3 3V9h6v3M5 21a11 10 0 0 1 22 0ZM3 21h26m-17 1a4 4 0 0 0 8 0','M6 22h20l4 7H2Z'],
  [15,'书桌轨道','M3 6h26M6 6v5m20-5v5M4 11h24v5H4ZM9 21l-2 4m9-4v5m7-5 2 4','M5 16h22l4 11H1Z'],
  [6,'落地灯','M10 5h12l4 12H6ZM16 17v11m-6 0h12m-1-11v5','M6 17h20l4 9H2Z']
 ].map(([i,,d,beam])=>[i,'<svg aria-hidden="true" viewBox="0 0 32 32"><path class="beam" d="'+beam+'"/><path d="'+d+'"/></svg>']))
 const drawer=by('drawer'),rows=new Map(),tabs=new Map(),roomButtons=new Map(),shortcuts=new Map()
 const rooms=[...new Set(lampCatalog.map(l=>l.room))]
 let active=rooms[0],editing=false,values=[],pending=new Map(),level=0
 const favorites=()=>level?prefs.upstairsFavorites:prefs.favorites
 function changeRoom(k,focus=false){
  active=k
  for(const [name,tab] of tabs){
   const chosen=name===k
   tab.tabIndex=chosen?0:-1;tab.setAttribute('aria-selected',String(chosen))
   if(chosen){
    by('list').setAttribute('aria-labelledby',tab.id)
    if(focus)tab.focus({preventScroll:true})
    if(!drawer.hidden)tab.scrollIntoView({block:'nearest'})
   }
  }
  by('list').scrollTop=0
  render()
 }
 function show(open,pick=false,room=active,origin='favoriteBox'){
  closeOthers(origin)
  if(!open)return
  drawer.hidden=false;editing=pick;by('panel').setAttribute('aria-expanded','true')
  changeRoom(room)
 }
 by('allLights').onclick=by('panel').onclick=()=>show(drawer.hidden||editing)
 by('close').onclick=()=>{drawer.hidden=true;by('panel').setAttribute('aria-expanded','false')}
 by('pick').onclick=()=>show(true,true)
 by('pickAction').onclick=()=>{if(editing)by('close').onclick();else{editing=true;render()}}
 by('passage').onclick=()=>detail(20)
 for(const [k,room] of rooms.entries()){
  const tab=makeButton('',()=>changeRoom(room))
  tab.id='lightTab-'+k
  tab.setAttribute('role','tab');tab.setAttribute('aria-controls','list')
  tab.onkeydown=e=>{
   const dest={ArrowDown:(k+1)%rooms.length,ArrowUp:(k+rooms.length-1)%rooms.length,Home:0,End:rooms.length-1}[e.key]
   if(Number.isInteger(dest)){e.preventDefault();changeRoom(rooms[dest],true)}
  }
  tab.innerHTML='<span>'+room+'</span><small></small>'
  tabs.set(room,tab);by('tabs').append(tab)
  const shortcut=makeButton('',()=>show(true,false,room,'roomBox'))
  shortcut.innerHTML='<span>'+room+'</span><small></small>'
  roomButtons.set(room,shortcut);by('roomGrid').append(shortcut)
 }
 function star(i){
  const a=favorites(),j=a.indexOf(i)
  if(j<0&&!validLamp(values[i]))return
  if(j<0)a.push(i);else a.splice(j,1)
  buildFavorites();render();save()
 }
 for(const l of lampCatalog){
  const {i,name}=l
  if(lamps[i]){
   const pin=lamps[i].pin=makeButton('',null)
   pin.className='pin';pin.innerHTML=icon(l.icon);pin.hidden=true;pin.disabled=true
   if(i===0){pin.id='covePin';pin.innerHTML+='<span><em>客厅</em>灯带</span>'}
   pinData.push([pin,i]);stage.append(pin)
  }
  const wrap=document.createElement('div'),row=makeButton('',()=>editing?star(i):toggle(i)),fav=makeButton('',()=>star(i))
  row.disabled=true;row.className='lightKey';fav.className='favorite'
  row.innerHTML=icon(l.icon)+'<span>'+name+'</span><i></i>'
  fav.innerHTML='<svg viewBox="0 0 24 24"><path d="m12 3 2.85 5.8 6.4.94-4.64 4.51 1.1 6.4L12 17.63l-5.71 3.02 1.1-6.4-4.64-4.51 6.4-.94Z"/></svg>'
  wrap.append(row,fav);by('lightRows').append(wrap)
  if(lamps[i])lamps[i].row=row
  rows.set(i,{row,wrap,fav})
 }
 function buildFavorites(){
  shortcuts.clear()
  by('frequent').replaceChildren()
  for(const i of favorites()){
   const l=lampById.get(i)
   const b=makeButton('',()=>toggle(i))
   b.disabled=true
   b.innerHTML=(quickArt.get(i)||icon(l.icon))+'<span>'+l.short+'</span><small></small>'
   b.title=l.name
   shortcuts.set(i,b);by('frequent').append(b)
  }
  if(!shortcuts.size)by('frequent').append(makeButton('＋ 添加常用灯具',()=>show(true,true)))
 }
 function render(){
  let available=0
  const lit=[]
  by('drawer').classList.toggle('picking',editing)
  by('lightTitle').textContent=editing?'编辑常用开关':'房间灯光'
  by('pickAction').textContent=editing?'完成':'管理常用'
  const counts=new Map(rooms.map(r=>[r,[0,0]]))
  for(const l of lampCatalog){
   const {i,room,name}=l,{row,wrap,fav}=rows.get(i)
   const s=values[i],ok=validLamp(s),on=s?.state==='on',busy=pending.has(i)
   const starred=favorites().includes(i),status=busy?'等待回报':!ok?'不可用':on?'已开':'已关'
   const count=counts.get(room)
   if(ok){available++;count[1]++;if(on)count[0]++}
   wrap.hidden=room!==active||(!ok&&!(editing&&starred))
   row.title=name+' · '+status;row.setAttribute('aria-label',editing?(starred?'移出常用 · ':'设为常用 · ')+name:row.title)
   row.disabled=editing?!ok&&!starred:!ok||busy
   row.setAttribute('aria-pressed',String(editing?starred:on))
   row.lastElementChild.textContent=editing?(starred?'已添加':'添加'):status
   fav.hidden=editing;fav.setAttribute('aria-pressed',String(starred))
   fav.setAttribute('aria-label',(starred?'移出常用 · ':'设为常用 · ')+name)
   if(lamps[i]){
    const pin=lamps[i].pin
    pin.disabled=!ok||busy;pin.title=name+' · '+status
    pin.setAttribute('aria-label',pin.title);pin.classList.toggle('busy',busy)
   }
   if(on)lit.push(l)
   const b=shortcuts.get(i)
   if(b){
    b.disabled=!ok||busy;b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label','常用 · '+name+' · '+status)
    b.setAttribute('aria-busy',String(busy));b.lastElementChild.textContent=busy?'等待':status
   }
  }
  by('allCount').textContent=!available?'暂无读数':lit.length?lit.length+' 路亮起':available+' 路可用'
  const list=by('nowRows')
  if(!lit.length){
   const empty=document.createElement('small')
   empty.textContent=!available?'灯光状态未知':available===lampCatalog.length?'所有灯已关':'已连接的灯均已关'
   list.replaceChildren(empty)
  }else{
   list.replaceChildren(...lit.map(l=>{
    const b=makeButton('',()=>{if(values[l.i]?.state==='on')toggle(l.i)})
    b.disabled=pending.has(l.i)
    b.innerHTML=icon(l.icon)+'<span>'+l.name+'</span><small>'+(b.disabled?'等待':'关灯')+'</small>'
    b.setAttribute('aria-label','关闭 · '+l.name)
    return b
   }))
  }
  for(const [room,[on,total]] of counts){
   const count=on+' / '+total
   roomButtons.get(room).hidden=!lampCatalog.some(l=>l.room===room&&lamps[l.i]?.level===level)
   for(const btn of [tabs.get(room),roomButtons.get(room)]){
    btn.lastElementChild.textContent=count
    btn.setAttribute('aria-label',room+' · '+total+' 路可用，'+on+' 路亮起')
    btn.classList.toggle('hasLight',on>0)
   }
  }
  by('passage').hidden=active!=='书房'||editing||!validLamp(values[20])
  by('passage').disabled=!validLamp(values[20])
  by('noLamps').textContent=counts.get(active)[1]?'':'当前房间暂无可用灯具'
  by('pickNote').textContent=editing?(level?'二楼':'一楼')+'已选 '+shortcuts.size+' 路 · 点灯名增删，不开灯':'全屋 '+available+' 路可用 · 点星标收藏'
 }
 buildFavorites();changeRoom(active)
 return {show,changeRoom,level(k){
  level=k;editing=false;by('favoriteTitle').textContent=k?'二楼常用':'一楼常用'
  buildFavorites();changeRoom(k?'主卧':'客厅')
 },set(state,requests){values=state;pending=requests;render()}}
}
