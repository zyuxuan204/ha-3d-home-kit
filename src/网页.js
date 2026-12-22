// 宽屏将详情放在入口所在的侧栏，同一套 HA 控件随可用空间移动，保持状态、权限和回报逻辑一致。
function createWorkspace(by,shell,prefs,save,closeOthers,press,redraw){
 const desktop=matchMedia('(hover: hover) and (pointer: fine)').matches
 const display=by('displayUI'),options=by('viewOptions')
 let wide=false
 function arrange(){
  shell.classList.toggle('noQuickLights',by('favoriteBox').hidden)
  shell.classList.toggle('noQuickAir',by('acBox').hidden)
  shell.classList.toggle('noQuickWeather',by('weatherBox').hidden)
 }
 function names(on){
  press(by('roomNames'),on)
  shell.classList.toggle('hideRooms',!on)
 }
 names(prefs.labels===true)
 by('roomNames').onclick=()=>{prefs.labels=!prefs.labels;names(prefs.labels);save();redraw()}
 by('editFromMenu').onclick=()=>by('edit').onclick()
 options.onclick=()=>{
  const open=display.hidden
  closeOthers()
  display.hidden=!open
 }
 by('closeDisplay').onclick=()=>{display.hidden=true}
 function resize(){
  const active=desktop&&shell.clientWidth>=1024&&shell.clientHeight>=540&&shell.clientWidth>shell.clientHeight
  if(active===wide)return
  // 不能在调整浏览器大小、退出全屏等操作中丢掉用户已打开的详情。
  if(!active){display.hidden=true;by('officeUI').hidden=true}
  wide=active
  shell.classList.toggle('web',wide)
  const tone=by('tone'),weather=by('weatherFx')
  if(wide)by('displaySettings').append(tone,weather)
  else{
   by('toolbar').insertBefore(tone,by('home'))
   by('weatherBox').append(weather)
  }
  arrange()
 }
 return {resize,arrange,active:()=>wide}
}
// 两个电机共用开、停、关。客厅的百分比属于叶片，书房的百分比属于帘布。
function createCoverKeys(by,send,closeOthers,arranging){
 const sheet=by('officeUI'),slider=by('opening')
 const controls=[]
 const captions=['打开','暂停','关闭'],actions=['open','stop','close'],bits=[1,8,2]
 let position=null,dragging=false
 for(const [slot,i,room] of [['livingActions',18,'客厅'],['officeActions',19,'书房'],['officeMotor',19,'书房详情']]){
  for(let k=0;k<3;k++){
   const b=makeButton(captions[k],()=>{
    if(b.disabled||arranging())return
    send(i,actions[k])
   })
   b.setAttribute('aria-label',room+'窗帘 · '+captions[k])
   by(slot).append(b);controls.push({b,i,k})
  }
 }
 function sync(){
  dragging=false;slider.value=String(position??0)
  by('openingValue').textContent=position===null?'未回报':position+'%'
  by('officeArt').style.setProperty('--gapSize',(position??0)*.45+'%')
 }
 by('closeOffice').onclick=()=>{sheet.hidden=true;sync()}
 slider.oninput=()=>{
  if(slider.disabled||sheet.hidden)return
  dragging=true;by('openingValue').textContent=slider.value+'%'
  by('officeArt').style.setProperty('--gapSize',Number(slider.value)*.45+'%')
 }
 slider.onchange=()=>{
  const next=Number(slider.value),ok=dragging&&!sheet.hidden&&!slider.disabled
  sync()
  if(ok&&next!==position)send(19,'position',next)
 }
 slider.onpointercancel=sync;slider.onblur=()=>{if(dragging)sync()}
 return {show(origin){closeOthers(origin);sheet.hidden=false;sync()},set(state,pending){
  for(const {b,i,k} of controls){
   const s=state[i],p=pending.get(i),act=actions[k]
   b.disabled=!capable(s,bits[k])||!!p&&(act!=='stop'||p.action==='stop')
   b.setAttribute('aria-busy',String(p?.action===act))
  }
  const s=state[19]
  position=validCover(s)?frac(s.attributes?.current_position):null
  slider.disabled=!capable(s,4)||position===null||pending.has(19)
  by('officeNote').textContent=!validCover(s)?'设备暂不可用':pending.has(19)?'等待窗帘回报…':slider.disabled?'当前只能使用已支持的帘布按钮。':'0% 全关，100% 全开。松开后执行。'
  if(!dragging||slider.disabled)sync()
 }}
}
// 预报和功率都只在用户展开时读取，缩回后立刻取消订阅。
// 参考 Home Assistant frontend 的 src/data/weather.ts 与 src/data/history.ts。
function createReports(by,sources,conditions,closeOthers,native,returnPrint){
 const pane=by('reportUI'),body=by('reportBody'),choices=by('reportChoices')
 let generation=0,unsubscribe,timer,topic,entityId,selected,connected
 const text=(id,value)=>{by(id).textContent=value}
 function label(tag,value){const e=document.createElement(tag);e.textContent=value;return e}
 const clock=t=>new Date(t).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})
 const day=t=>{const d=new Date(t);return (d.getMonth()+1)+'月'+d.getDate()+'日'}
 const condition=s=>Object.hasOwn(conditions,s)?conditions[s]:'—'
 function stop(){
  generation++
  if(timer)clearTimeout(timer)
  timer=null
  const end=unsubscribe;unsubscribe=null
  if(end)try{Promise.resolve(end()).catch(()=>{})}catch{}
 }
 function forecast(data,unit){
  const days=selected==='daily',entries=Array.isArray(data)?data:[]
  const items=entries.filter(a=>Number.isFinite(a?.temperature)&&Number.isFinite(Date.parse(a.datetime))).slice(0,days?7:12)
  const deg=n=>Math.round(n)+(unit==='°F'?'°F':'°')
  body.replaceChildren(...items.map(a=>{
   const row=label('div',''),t=Date.parse(a.datetime)
   row.append(label('span',days?day(t):clock(t)),label('span',condition(a.condition)),label('b',(Number.isFinite(a.templow)?deg(a.templow)+' – ':'')+deg(a.temperature)))
   return row
  }))
  return items.length>0
 }
 function chart(history,start,end){
  if(!Array.isArray(history))return false
  const samples=history.map(p=>[p.lu*1000,typeof p.s==='string'&&p.s.trim()?Number(p.s):NaN]).filter(([t])=>Number.isFinite(t)&&t<=end)
  const clean=samples.filter(([,w])=>Number.isFinite(w)&&w>=0)
  if(!clean.length)return false
  const peak=clean.reduce((m,[,v])=>Math.max(m,v),0),scale=Math.max(1,peak)
  const canvas=document.createElement('canvas')
  canvas.width=780;canvas.height=330
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label','打印插座功率历史，峰值 '+peak+' 瓦')
  const c=canvas.getContext('2d')
  c.strokeStyle='#cbecff24';c.lineWidth=2
  for(let i=0;i<=4;i++){c.beginPath();c.moveTo(0,10+i*77);c.lineTo(780,10+i*77);c.stroke()}
  c.strokeStyle='#88eddd';c.lineWidth=4;c.lineJoin='round';c.beginPath()
  let y=null
  for(const [t,w] of samples){
   const x=Math.max(0,780*(t-start)/(end-start))
   if(y!==null)c.lineTo(x,y)
   if(!Number.isFinite(w)||w<0){y=null;continue}
   const py=318-w/scale*308
   if(y===null)c.moveTo(x,py);else c.lineTo(x,py)
   y=py
  }
  if(y!==null)c.lineTo(780,y)
  c.stroke()
  const ticks=label('div','')
  ticks.append(label('span',clock(start)),label('span',clock((start+end)/2)),label('span',clock(end)))
  body.replaceChildren(label('small','时段峰值　'+Number(peak.toFixed(1))+' W'),canvas,ticks)
  return true
 }
 function summary(s){
  const a=s?.attributes||{},today=topic==='weather'
  text('reportCaption',today?'室外 · '+condition(s?.state):'打印机供电插座 · 实时')
  text('reportNumber',!validState(s)?'—':today?(Number.isFinite(a.temperature)?Number(a.temperature.toFixed(1))+(a.temperature_unit==='°F'?'°F':'°C'):'—'):s.state.trim()&&Number.isFinite(+s.state)?Number((+s.state).toFixed(1))+' W':'—')
  text('reportMeta',today?[Number.isFinite(a.humidity)?'湿度 '+a.humidity+'%':'',Number.isFinite(a.wind_speed)&&a.wind_speed_unit?'风速 '+a.wind_speed+' '+a.wind_speed_unit:''].filter(Boolean).join('　'):'功率随打印阶段变化')
 }
 function load(key){
  stop()
  selected=key
  const round=generation,{h}=sources(),s=h.states[entityId]
  for(const b of choices.children)b.setAttribute('aria-pressed',String(b.report===key))
  body.replaceChildren()
  if(!connected||!s){text('reportNote','连接中断，读数暂不可用。');return}
  text('reportNote','正在读取…')
  function finish(draw){
   if(round!==generation||pane.hidden)return
   stop()
   let ok=false
   try{ok=draw()}catch{}
   text('reportNote',ok?(topic==='weather'?'预报来自 Home Assistant':'历史取自 HA · 更新至 '+clock(Date.now())):'暂无可用数据')
  }
  const missing=()=>finish(()=>false)
  timer=setTimeout(missing,9000)
  try{
   if(topic==='weather'){
    const unit=s.attributes?.temperature_unit
    if(!key||!h.connection?.subscribeMessage)return finish(()=>forecast(s.attributes?.forecast,unit))
    const callback=m=>finish(()=>forecast(m?.forecast,unit))
    Promise.resolve(h.connection.subscribeMessage(callback,{type:'weather/subscribe_forecast',forecast_type:key,entity_id:entityId}))
     .then(cancel=>{if(round!==generation)return cancel?.();unsubscribe=cancel}).catch(missing)
   }else{
    const end=Date.now(),start=end-key*3600000,id=entityId
    if(!id||!id.startsWith('sensor.')||s.attributes?.unit_of_measurement!=='W')return missing()
    h.callWS({type:'history/history_during_period',start_time:new Date(start).toISOString(),end_time:new Date(end).toISOString(),minimal_response:true,no_attributes:true,entity_ids:[id]})
     .then(data=>finish(()=>chart(data?.[id],start,end))).catch(missing)
   }
  }catch{missing()}
 }
 function open(key,origin){
  const source=sources(),h=source.h
  if(!source[key]||!h.states[source[key]])return
  closeOthers(key==='weather'?'weatherBox':origin||'printerBox');pane.hidden=false;topic=key;entityId=source[key]
  const w=topic==='weather',s=h.states[entityId],f=s.attributes?.supported_features||0
  connected=h.connected!==false&&h.connection?.connected!==false
  text('reportTitle',w?'天气预报':'打印功率')
  choices.setAttribute('aria-label',w?'预报周期':'历史时段')
  const opts=w?[['daily','按天',1],['hourly','逐小时',2]].filter(([,name,bit])=>f&bit):[[1,'1 小时'],[6,'6 小时'],[24,'24 小时']]
  choices.replaceChildren(...opts.map(([k,name])=>{const b=makeButton(name,()=>load(k));b.report=k;return b}))
  choices.hidden=opts.length<2;summary(s);load(opts[0]?.[0])
 }
 function sync(offline){
  if(pane.hidden)return
  const source=sources(),s=source.h.states[entityId]
  if(offline||entityId!==source[topic]||!s){
   stop();connected=false;summary(null);body.replaceChildren()
   text('reportNote','连接或设备状态已变化。');return
  }
  summary(s)
  if(!connected){connected=true;load(selected)}
 }
 by('reportBack').onclick=()=>{const back=topic==='watts';closeOthers();if(back)returnPrint()}
 by('nativeReport').onclick=()=>native(topic)
 return {open,stop,sync}
}
