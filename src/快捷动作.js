// 仅响应按钮。仅使用已经通过本地配置唯一性校验的线路，禁止倒换和全域关断。
function createRoutines(by,sources,send,arranging){
 const dark=by('darkScene'),privacy=by('privateScene'),label=by('sceneStatus')
 let batch=null,curtain=null,results=['',''],disposed=false
 const offline=h=>!h||h.connected===false||h.connection?.connected===false
 const show=(slot,msg)=>{results[slot]=msg;label.textContent=results.filter(Boolean).join(' · ')}
 const member=(h,id,l)=>/^(light|switch)[.]/.test(id)&&validLamp(h.states[id])
 function scan(){
  const {h,ids,pending}=sources()
  let missing=0,wait=false
  const lit=[]
  for(const l of lampCatalog){
   const id=ids[l.i]
   if(!member(h,id,l)){missing++;continue}
   if(pending.has(l.i))wait=true
   if(h.states[id].state==='on')lit.push({i:l.i,id})
  }
  return {missing,lit,wait}
 }
 function finishLights(reason){
  const b=batch
  if(!b)return
  batch=null;clearTimeout(b.timer)
  const {h,pending}=sources()
  for(const {i} of b.lit)if(pending.get(i)?.batch===b)pending.delete(i)
  const off=b.lit.filter(v=>h.states[v.id]?.state==='off').length
  const detail=b.missing?'，跳过 '+b.missing+' 路不可用':''
  show(0,reason||(off===b.lit.length?'已关闭 '+off+' 路':'已关 '+off+' 路，'+(b.lit.length-off)+' 路未确认')+detail)
 }
 dark.onclick=()=>{
  const {h,pending,refresh}=sources(),{missing,lit,wait}=scan()
  if(disposed||arranging()||batch||offline(h)||wait||!lit.length||dark.disabled)return
  const b=batch={lit,missing}
  for(const {i,id} of lit)pending.set(i,{action:'lamp',id,batch:b,ack:n=>n?.state==='off'})
  b.timer=setTimeout(()=>{if(batch===b){finishLights();refresh()}},14000)
  refresh()
  for(const domain of ['light','switch']){
   const group=lit.filter(l=>l.id.startsWith(domain+'.'))
   if(!group.length||batch!==b||offline(h))continue
   const fail=()=>{
    if(batch!==b)return
    for(const {i} of group)if(pending.get(i)?.batch===b)pending.delete(i)
    refresh()
   }
   try{Promise.resolve(h.callService(domain,'turn_off',{entity_id:group.map(l=>l.id)})).catch(fail)}catch{fail()}
  }
 }
 const capableCurtain=s=>capable(s,2)&&capable(s,4)&&capable(s,8)&&frac(s.attributes?.current_position)!==null
 function finishPrivacy(msg){
  const job=curtain
  if(!job)return
  curtain=null;clearTimeout(job.timer)
  const {pending}=sources()
  if(pending.get(18)===job)pending.delete(18)
  show(1,msg)
 }
 function cancel(){
  if(!curtain)return
  finishPrivacy('隐私动作已取消')
 }
 // 本户已核实开停关控制帘布、米家位置调叶片。HA 不提供独立帘布行程。
 // 先留出行程时间。设备仍报告运动时继续等，超时、主动暂停或断线后不补发。
 function beginTilt(job){
  if(curtain!==job)return
  const {h,ids,pending,refresh}=sources(),s=h.states[job.id]
  const end=msg=>{if(curtain===job){finishPrivacy(msg);refresh()}}
  if(offline(h)||ids[18]!==job.id||pending.get(18)!==job||!capableCurtain(s)||s.state==='opening')return end('状态变化，已取消叶片调节')
  if(Date.now()-job.start>60000)return end('未确认帘布停止，请检查窗帘')
  if(s.state==='closing'){
   job.timer=setTimeout(()=>beginTilt(job),1500)
   return
  }
  if(s.attributes.current_position===100)return end('叶片 100% · 请核对帘布已合上')
  job.phase='tilt'
  show(1,'正在调节叶片至 100%')
  job.timer=setTimeout(()=>end('叶片未回报 100%，请核对窗帘'),18000)
  try{
   Promise.resolve(h.callService('cover','set_cover_position',{entity_id:job.id,position:100}))
    .catch(()=>end('叶片调节失败，请检查窗帘'))
  }catch{end('叶片调节失败，请检查窗帘')}
 }
 privacy.onclick=()=>{
  const {h,ids,pending,refresh}=sources(),id=ids[18],s=h.states[id]
  if(disposed||arranging()||offline(h)||privacy.disabled)return
  if(curtain){send(18,'stop');return}
  if(!id?.startsWith('cover.')||!capableCurtain(s)||pending.has(18)||!['closed','open'].includes(s.state))return
  const job=curtain={id,action:'privacy',phase:'closing',start:Date.now()}
  pending.set(18,job)
  show(1,'正在合帘，稍后调叶片 · 请保留本页')
  refresh()
  const fail=()=>{if(curtain===job){finishPrivacy('合帘未确认，已取消叶片调节');refresh()}}
  job.timer=setTimeout(fail,15000)
  try{
   Promise.resolve(h.callService('cover','close_cover',{entity_id:id})).then(()=>{
    if(curtain!==job)return
    clearTimeout(job.timer)
    job.timer=setTimeout(()=>beginTilt(job),30000)
   }).catch(fail)
  }catch{fail()}
 }
 function update(){
  const {h,ids,pending}=sources(),lost=offline(h),s=h.states[ids[18]]
  if(batch){
   const left=batch.lit.filter(l=>pending.get(l.i)?.batch===batch).length
   if(lost||!left)finishLights(lost?'连接中断，请核对灯光':'')
   else show(0,'正在关灯 · 等待 '+left+' 路')
  }
  if(curtain){
   if(lost||ids[18]!==curtain.id||pending.get(18)!==curtain||!capableCurtain(s))finishPrivacy('连接或设备状态变化，已中止')
   else if(curtain.phase==='closing'&&s.state==='opening')finishPrivacy('检测到开帘，已取消叶片调节')
   else if(curtain.phase==='tilt'&&s.attributes.current_position===100)finishPrivacy('叶片 100% · 请核对帘布已合上')
  }
  const {lit,wait,missing}=scan()
  dark.disabled=lost||!!batch||wait||!lit.length
  dark.title=lost?'连接中断':(lit.length?'关闭 '+lit.length+' 路亮灯':'暂无已知亮灯')+(missing?' · '+missing+' 路不可用':'')+' · 不含消防通道灯'
  dark.setAttribute('aria-busy',String(!!batch))
  if(!batch&&lit.length&&results[0].startsWith('已关闭'))show(0,'')
  privacy.disabled=lost||!capableCurtain(s)||(!curtain&&(pending.has(18)||!['closed','open'].includes(s?.state)))
  privacy.classList.toggle('running',!!curtain)
  privacy.lastElementChild.textContent=curtain?'停止动作':'隐私模式'
  privacy.setAttribute('aria-label',curtain?'停止隐私模式动作':'一键隐私模式')
  privacy.title=curtain?'暂停客厅帘布并取消后续动作':'合上客厅帘布，再将叶片调至 100%'
  if(!curtain&&results[1].startsWith('叶片 100%')&&(s?.attributes?.current_position!==100||s.state==='opening'))show(1,'')
 }
 return {update,cancel,dispose(){
  disposed=true
  if(batch)finishLights('')
  if(curtain)cancel()
 }}
}
