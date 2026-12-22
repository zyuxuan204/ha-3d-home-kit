function createAir(by,closeOthers,send,press){
 let level=0,selected=40,values=[],pending=new Map(),lastButtons=''
 const buttons=[],strip=[],index=()=>selected-40
 function show(i){
  closeOthers('acBox')
  selected=i
  by('airUI').hidden=false
  paint()
 }
 by('closeAir').onclick=()=>{by('airUI').hidden=true;by('air').setAttribute('aria-expanded','false')}
 by('acSummary').onclick=by('air').onclick=()=>{if(by('airUI').hidden)show(selected);else by('closeAir').onclick()}
 const temp=(n,u)=>Number.isFinite(n)?Number(n.toFixed(1))+u:'—'
 for(const [k,name] of acRooms.entries()){
  const b=makeButton(name,()=>{selected=40+k;paint()})
  b.setAttribute('role','tab');b.setAttribute('aria-controls','airBody')
  b.onkeydown=e=>{
   if(!['ArrowRight','ArrowLeft'].includes(e.key))return
   e.preventDefault();selected=40+(k+acRooms.length+(e.key==='ArrowLeft'?-1:1))%acRooms.length;paint();buttons[index()].focus()
  }
  b.id='ac-tab-'+k
  buttons.push(b);by('airTabs').append(b)
  const small=makeButton('',()=>show(40+k))
  small.innerHTML='<span>'+name+'</span><small></small>'
  strip.push(small);by('acStrip').append(small)
 }
 function adjust(dir){
  const t=acTemp(values[selected]?.attributes,dir)
  if(Number.isFinite(t))send(selected,'temp',t)
 }
 by('cooler').onclick=()=>adjust(-1);by('warmer').onclick=()=>adjust(1)
 function paint(){
  let n=0,active=0
  for(const [k,name] of acRooms.entries()){
   const v=values[40+k],ok=validState(v),on=ok&&v.state!=='off'
   const here=k===2*level||k===2*level+1
   if(here&&ok)n++
   if(here&&on)active++
   strip[k].hidden=!here
   const b=buttons[k],item=strip[k],current=v?.attributes?.current_temperature
   b.setAttribute('aria-selected',String(index()===k));b.tabIndex=index()===k?0:-1
   const mode=ok?(hvacLabels[v.state]||'运行中'):'不可用'
   const info=name+'空调 · '+mode+(ok&&Number.isFinite(current)?' · 室温 '+temp(current,'°'):'')
   for(const node of [b,item]){
    node.classList.toggle('running',on);node.setAttribute('aria-label',info);node.title=info
   }
   item.lastElementChild.textContent=!ok?'—':Number.isFinite(current)?temp(current,'°'):mode
  }
  by('acCount').textContent=n?active+' / '+n+' 运行':'暂不可用'
  by('air').classList.toggle('running',active>0)
  if(by('airUI').hidden)return
  by('air').setAttribute('aria-expanded','true')
  by('airBody').setAttribute('aria-labelledby',buttons[index()].id)
  const i=selected,s=values[i],a=s?.attributes||{},ok=validState(s),on=ok&&s.state!=='off',busy=pending.has(i)
  by('acRoom').textContent=acRooms[index()]+'空调 · '+(!ok?'不可用':hvacLabels[s.state]||'运行中')
  by('acIndoor').textContent='室温 '+temp(ok?a.current_temperature:null,'°')
  by('acTarget').textContent=temp(ok?a.temperature:null,'°')
  by('cooler').disabled=!on||busy||acTemp(a,-1)===undefined
  by('warmer').disabled=!on||busy||acTemp(a,1)===undefined
  const modes=ok?acList(a,'hvac_modes').filter(x=>Object.hasOwn(hvacLabels,x)):[],fans=ok&&(a.supported_features&8)?acList(a,'fan_modes'):[]
  const sig=JSON.stringify([i,ok,busy,s?.state,a.fan_mode,modes,fans])
  if(sig!==lastButtons){
   lastButtons=sig
   by('acModes').replaceChildren(...modes.map(v=>{
    const b=makeButton(hvacLabels[v],()=>send(i,'mode',v))
    press(b,v===s.state);b.disabled=busy||v===s.state
    b.setAttribute('aria-label',acRooms[index()]+'空调 · '+hvacLabels[v])
    if(v==='off')b.className='offMode'
    return b
   }))
   by('fanHead').hidden=by('acFans').hidden=!fans.length
   by('acFans').replaceChildren(...fans.map(v=>{
    const b=makeButton(Object.hasOwn(fanLabels,v)?fanLabels[v]:v,()=>send(i,'fan',v))
    press(b,v===a.fan_mode);b.disabled=busy||!on||v===a.fan_mode
    return b
   }))
  }
  by('acNote').textContent=!ok?'此房间当前没有可用的空调。':busy?'正在等待空调回报…':!on?'选择运行模式即可开机，开机后可调温度和风速。':'轻点模式、温度或风速，直接调节这台空调。'
 }
 return {level(k){level=k;selected=k?42:40;by('acTitle').textContent=k?'二楼空调':'一楼空调';paint()},
  set(state,requests){values=state;pending=requests;paint()}}
}
function createDream(by,closeOthers,send,slats,gauze,redraw){
 const sheet=by('blindUI'),slider=by('tilt')
 let last,reported=null,dragging=false
 function draw(amount){
  // 该电机的「位置」对应叶片旋转。没有开合行程时保持展开示意，不虚构第二个测量值。
  const f=(amount??50)/100
  for(const [o,back,x] of slats){
   o.position.x=back.position.x=x
   o.rotation.y=back.rotation.y=(f-1)*Math.PI/2
   back.position.z=o.position.z+.025
  }
  gauze.opacity=amount===null?.64:.35+.65*f
  by('curtainArt').style.setProperty('--shade',String(f))
  by('tiltValue').textContent=amount===null?'位置未知':amount+'% · '+(amount===0?'透光透影':amount===100?'不透影':'部分透影')
  slider.setAttribute('aria-valuetext',by('tiltValue').textContent)
  redraw()
 }
 function sync(){
  dragging=false;slider.value=String(reported??0)
  draw(reported)
 }
 function apply(n){
  if(slider.disabled){sync();return}
  const value=Math.round(n)
  sync()
  if(value!==reported)send(18,'position',value)
 }
 function show(visible,origin){
  if(visible)closeOthers(origin)
  sheet.hidden=!visible;sync()
 }
 by('closeBlind').onclick=()=>show(false)
 const motor=[['pullOpen','open',1],['pullStop','stop',8],['pullClose','close',2]]
 for(const [id,act] of motor)by(id).onclick=()=>{if(!by(id).disabled){sync();send(18,act)}}
 slider.oninput=()=>{if(!slider.disabled){dragging=true;draw(Number(slider.value))}}
 slider.onchange=()=>apply(Number(slider.value))
 slider.onpointercancel=sync
 slider.onblur=()=>{if(dragging)sync()}
 by('lightThrough').onclick=()=>apply(0)
 by('privacy').onclick=()=>apply(100)
 return {show,set(s,busy){
  last=s
  const ok=validCover(last)
  reported=ok?frac(last.attributes?.current_position):null
  by('shade').disabled=!ok
  by('shade').title='梦幻帘'+(!ok?' · 不可用':reported!==null?' · 叶片 '+reported+'%':'')+' · 查看详情'
  for(const [id,act,bit] of motor)by(id).disabled=!capable(last,bit)||(!!busy&&act!=='stop')||(act==='stop'&&busy?.action==='stop')
  slider.disabled=by('lightThrough').disabled=by('privacy').disabled=!capable(last,4)||reported===null||!!busy
  by('blindStatus').textContent=!ok?'设备暂不可用':busy?'等待窗帘回报…':!capable(last,4)?'此设备未提供位置控制':last.state==='opening'?'帘布正在打开':last.state==='closing'?'帘布正在关闭':reported===null?'位置暂无回报':'米家位置 · '+reported+'%'
  if(!dragging||slider.disabled)sync()
 }}
}
