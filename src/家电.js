// 只用当前 HA 前端提供的设备名、平台和实体能力。索引仅在内存中，重名不猜。
const soundRooms=['客厅','书房','主卧']
const workTabs=['打印台','生活家电','宠物与电量']
const powerBoxes=['耗材箱','机箱']
const lifePlatforms=['xiaomi_home','bambu_lab','dreame_vacuum','lg_thinq','home_connect','smartthings','midea_smart_home']
function applianceIndex(h,cfg){
 const keys=new Map(),cells=new Map(),reg=h.entities||{},dev=h.devices||{}
 function bind(key,id){keys.set(key,keys.has(key)?null:id)}
 for(const [id,s] of Object.entries(h.states)){
  const domain=id.split('.')[0]
  if(!['media_player','sensor','vacuum','climate','switch','number','notify'].includes(domain))continue
  const e=reg[id],p=e?.platform
  if(p&&!lifePlatforms.includes(p))continue
  const d=dev[e?.device_id],a=s.attributes||{},label=String(a.friendly_name||'').trim(),name=String(d?.name_by_user||d?.name||'').trim()
  const read=(n)=>name===n||(!d?.name_by_user&&(label===n||label.startsWith(n+' ')))
  const key=e?.translation_key||'',unit=a.unit_of_measurement,dc=a.device_class
  if(domain==='media_player'){
   if((p!=='xiaomi_home'&&d?.model!=='xiaomi.wifispeaker.lx06')||dc==='tv'||dc==='receiver')continue
   const k=soundRooms.findIndex(room=>read(room+'音响')||read(room+'音箱'))
   if(k>=0)bind('zone'+k,id)
   continue
  }
  if(domain==='vacuum'){
   if(p==='dreame_vacuum')bind('sweep',id)
   continue
  }
  if(p==='xiaomi_home'&&d&&e.device_id){
   if(domain==='notify'&&d.model==='xiaomi.wifispeaker.lx06'&&label.endsWith('播放文本')){
    const zone=soundRooms.findIndex(room=>name===room+'音响'||name===room+'音箱')
    if(zone>=0)bind('voice'+zone,id)
   }
   if(d.model==='qushui.blanket.mj1'&&read('米家智能温控水暖毯')){
    if(domain==='climate'&&label.endsWith(' 电热毯'))bind('heat',id)
    if(domain==='number'&&label.endsWith(' 定时关机')&&unit==='h')bind('timer',id)
    if(domain==='switch'&&label.endsWith(' 防烫伤保护'))bind('protect',id)
    if(domain==='sensor'&&label.endsWith('电热毯 故障'))bind('heatFault',id)
   }
   if(d.model==='petkit.feeder.p570'&&read('智能喂食器SOLO')){
    if(domain==='notify'&&label.endsWith('宠物喂食机 喂食机出粮'))bind('dispense',id)
    if(domain==='sensor'&&label.endsWith('宠物喂食机 故障'))bind('feedFault',id)
   }
  }
  if(domain!=='sensor')continue
  if(!p||p==='xiaomi_home'){
   if(read('3D打印机')&&unit==='W'&&(dc==='power'||/电功率|功率$/.test(label)))bind('watts',id)
   powerBoxes.forEach((n,k)=>{
    if(!read(n))return
    if(unit==='%'&&(dc==='humidity'||/相对湿度|湿度$/.test(label)))bind('rh'+k,id)
    if(['°C','°F','℃'].includes(unit)&&(dc==='temperature'||/温度$/.test(label)))bind('temp'+k,id)
   })
   if(read('米家智能温控水暖毯')){
    for(const side of ['A','B'])if(['°C','°F','℃'].includes(unit)&&label.endsWith(side+'区当前温度'))bind('blanket'+side,id)
    if(label.endsWith('水量档位'))bind('water',id)
   }
   if(read('米家智能微压IH电饭煲3L')&&label.endsWith('电饭煲 工作状态'))bind('rice',id)
   if(read('智能喂食器SOLO')&&/余粮状态|余粮$/.test(label))bind('food',id)
   if(read('智能喂食器SOLO')&&/设备状态$/.test(label))bind('feeder',id)
   if(unit==='%'&&(dc==='battery'||/电池电量$/.test(label))&&p==='xiaomi_home'){
    const text=(name||label.replace(/\s*电池.*$/,'')).slice(0,18)
    const alias={'小米无线开关（蓝牙版）':'客厅无线开关','餐边柜':'餐边柜人体传感器','小米人脸识别智能门锁 X 2':'消防楼梯门锁','领普人体存在传感器ES3':'餐厅存在传感器'}
    const title=Object.hasOwn(alias,text)?alias[text]:/^[\u4e00-\u9fa5A-Za-z0-9 ·-]{1,18}$/.test(text)&&/[\u4e00-\u9fa5]/.test(text)&&!/\d{5}/.test(text)?text:'电池设备'
    const group=e.device_id||id
    if(!cells.has(group))cells.set(group,{title,items:[]})
    cells.get(group).items.push(id)
   }
  }
  if(p==='bambu_lab'&&['print_status','print_progress','remaining_time'].includes(key))bind(key,id)
  if(p==='midea_smart_home'&&e.device_id){
   const text=[d?.model,d?.name,d?.name_by_user,label].filter(Boolean).join(' ')
   const wash=/\bTG100SC83\b|洗衣机|滚筒洗衣|Cylinder Washing Machine|\b0xDB\b/i.test(text)
   const dry=/\bTH100HS83\b|烘干机|干衣机|Clothes Dryer|\b0xDC\b/i.test(text)
   if(wash===dry||/洗碗|洗烘一体/.test(text))continue
   const family=wash?'wash':'dry'
   if(key==='running_status'||(!key&&id.endsWith('_running_status')))bind(family,id)
   if((key==='remain_time'||(!key&&id.endsWith('_remain_time')))&&unit==='min')bind(family+'Min',id)
  }
  if(['lg_thinq','home_connect','smartthings'].includes(p)){
   const text=(name+' '+label).toLowerCase()
   if(/dish[ _-]?washer|洗碗|洗烘一体/.test(text))continue
   const wash=/洗衣机|\bwasher\b/.test(text),dry=/烘干机|干衣机|\bdryer\b/.test(text)
   if(key==='washer_machine_state'||key==='dryer_machine_state')bind(key.startsWith('washer')?'wash':'dry',id)
   else if(['operation_state','current_state'].includes(key)&&wash!==dry)bind(wash?'wash':'dry',id)
  }
 }
 // 控制实体与保护读数必须属于同一实物。缺失或重名时禁止拼接不同设备。
 for(const [primary,parts] of [['heat',['timer','protect','heatFault','water','blanketA','blanketB']],['dispense',['food','feeder','feedFault']]]){
  const parent=reg[keys.get(primary)]?.device_id
  if(parent)for(const key of parts)if(reg[keys.get(key)]?.device_id!==parent)keys.delete(key)
 }
 // 多打印机时只联动一台明确匹配的任务。洗护支持在卡片中显式指定状态传感器。
 const jobDevice=reg[keys.get('print_status')]?.device_id
 for(const k of ['print_progress','remaining_time'])if(!jobDevice||reg[keys.get(k)]?.device_id!==jobDevice)keys.delete(k)
 for(const k of ['wash','dry']){
  const id=cfg?.appliances?.[k]
  if(id&&/^sensor\.[a-z0-9_]+$/.test(id)&&h.states[id])keys.set(k,id)
 }
 for(const k of ['wash','dry']){
  const parent=reg[keys.get(k)]?.device_id
  if(!parent||reg[keys.get(k+'Min')]?.device_id!==parent)keys.delete(k+'Min')
 }
 if(keys.get('wash')&&keys.get('wash')===keys.get('dry')){keys.delete('wash');keys.delete('dry')}
 return {ids:Object.fromEntries(keys),midea:mideaIndex(h),cells:[...cells.values()],entities:h.entities,devices:h.devices,options:cfg?.appliances}
}
const playerInfo=s=>{
 const a=s?.attributes||{},ok=!!s&&!['unavailable','off',''].includes(s.state)
 const volume=Number.isFinite(a.volume_level)&&a.volume_level>=0&&a.volume_level<=1?Math.round(a.volume_level*100):null
 return {state:s?.state||'',features:ok?a.supported_features|0:0,volume:ok?volume:null,muted:ok&&typeof a.is_volume_muted==='boolean'?a.is_volume_muted:null}
}
function playerCommand(action,v,player){
 const {features:f,state,volume,muted}=player
 if(action==='play'&&(f&16384)&&state!=='playing')return ['media_play',{},null]
 if(action==='pause'&&(f&1)&&state!=='paused'&&state!=='idle')return ['media_pause',{},null]
 if(action==='previous'&&(f&16))return ['media_previous_track',{},null]
 if(action==='next'&&(f&32))return ['media_next_track',{},null]
 if(action==='mute'&&(f&8)&&muted!==null&&typeof v==='boolean'&&v!==muted)return ['volume_mute',{is_volume_muted:v},null]
 if(action==='level'&&(f&4)&&volume!==null&&Number.isInteger(v)&&frac(v)!==null&&v!==volume)return ['volume_set',{volume_level:v/100},null]
}
function lifeSnapshot(h,index,offline,pending){
 const get=id=>offline?undefined:h.states[id]
 const read=key=>get(index.ids[key])
 function number(s){
  return validState(s)&&s.state.trim()&&Number.isFinite(+s.state)?+s.state:null
 }
 const words={on:'已开启',off:'已关闭',online:'在线',offline:'离线',standby:'待机',idle:'待机',docked:'已回充',cleaning:'清扫中',returning:'回充中',paused:'已暂停',pause:'已暂停',error:'异常',running:'运行中',run:'运行中',finish:'完成',finished:'完成',completed:'已完成',complete:'完成',prepare:'准备中',failed:'失败',ready:'就绪',stop:'已停止',stopped:'已停止',washing:'洗涤中',drying:'烘干中',delayedstart:'预约中',delayed_start:'预约中',charging:'充电中',printing:'打印中',sufficient:'余粮充足',enough:'余粮充足',low:'余粮不足',empty:'缺粮'}
 function status(key){
  const s=read(key)
  if(offline)return '连接中断'
  if(!s)return '未接入'
  if(!validState(s))return s.state==='unavailable'?'暂不可用':'待回报'
  const word=s.state.trim().toLowerCase()
  if(Object.hasOwn(words,word))return words[word]
  let title
  try{title=h.formatEntityState?.(s)}catch{}
  return String(title||s.state).slice(0,26)
 }
 const players=soundRooms.map((_,k)=>({...playerInfo(read('zone'+k)),waiting:pending.has(50+k)}))
 function degrees(t){
  const v=number(t)
  const c=v===null?null:t.attributes.unit_of_measurement==='°F'?(v-32)*5/9:v
  return c===null?'—':Number(c.toFixed(1))+'°C'
 }
 const blanket=['A','B'].map(k=>degrees(read('blanket'+k))),water=status('water'),rice=status('rice')
 const warm=!!(index.ids.heat||index.ids.blanketA||index.ids.blanketB)
 const warmState=({heat:'加热中',off:'已关闭'})[read('heat')?.state]||'暂无读数'
 const daily=warm?[['水量',validState(read('water'))?water:'—','A 区 '+blanket[0]+'　　B 区 '+blanket[1]]]:[]
 const other=[]
 if(validState(read('rice')))other.push(['餐厅电饭煲',rice])
 if(index.ids.sweep)other.push(['扫地机器人',status('sweep')])
 const native=mideaReport(index.midea,get,degrees,number,h.config?.time_zone)
 const laundry=['wash','dry'].map((k,i)=>{
  if(native[k])return native[k]
  if(!index.ids[k])return null
  const minutes=number(read(k+'Min')),work=status(k),readable=validState(read(k))
  const fields=[['状态',work]]
  if(readable&&minutes!==null&&minutes>0)fields.push(['预计剩余',Math.ceil(minutes)+' 分钟'])
  return {fields,work,readable,alert:work==='异常'}
 })
 const count=[...laundry,native.cold].filter(x=>x?.readable).length+other.filter(r=>!['暂不可用','待回报','连接中断'].includes(r[1])).length+Number(warm&&(validState(read('heat'))||blanket.some(t=>t!=='—')))
 const boxes=powerBoxes.map((title,k)=>{
  const rh=frac(number(read('rh'+k)))
  return {title,temp:degrees(read('temp'+k)),rh:rh===null?'—':Math.round(rh)+'%'}
 })
 const cells=[]
 for(const {title,items} of index.cells){
  const levels=items.map(id=>frac(number(get(id)))).filter(v=>v!==null)
  if(levels.length)cells.push([title,Math.min(...levels)])
 }
 cells.sort((a,b)=>a[1]-b[1])
 const watts=number(read('watts')),pct=read('print_progress'),time=read('remaining_time'),left=number(time)
 const progress=pct?.attributes?.unit_of_measurement==='%'?frac(number(pct)):null
 const unit=time?.attributes?.unit_of_measurement
 const remaining=left!==null&&left>=0&&['h','min','s'].includes(unit)?Math.ceil(left*(unit==='h'?60:unit==='s'?1/60:1)):null
 const food=status('food'),feeder=status('feeder')
 return {players,boxes,daily,cells,food,feeder,offline,needsFood:!['离线','暂不可用'].includes(feeder)&&/不足|缺粮|无粮|少粮|低粮|耗尽/.test(food),
  watts:watts!==null&&watts>=0?Number(watts.toFixed(1))+' W':'—',history:!!read('watts'),
  job:status('print_status'),progress,remaining,warmState,other,laundry,cold:native.cold,count}
}

function createLife(by,closeOthers,send,more,care,bell){
 let zone=0,page=0,data,sliding=null,last='',openGroup='',workOrigin='choresBox'
 const speaker=by('speakerUI'),chores=by('choresUI'),slider=by('speakerGain')
 const put=(id,value)=>{by(id).textContent=value}
 function el(tag,value){const n=document.createElement(tag);n.textContent=value;return n}
 function icon(path){const i=document.createElement('i');i.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';return i}
 const dots='M9 7h6M12 13a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM7 3h10q2 0 2 2v14q0 2-2 2H7q-2 0-2-2V5q0-2 2-2Z'
 const lineIcons=['M4 3h16v18H4ZM4 7h16M7 18h10M9 7v4l3 2 3-2V7M12 13v2','M7 5h10M7 3h10a3 3 0 0 1 3 3v15H4V6a3 3 0 0 1 3-3ZM12 9a4.5 4.5 0 1 0 .1 0','M7 19c-3-1-1-5 1-6l2-2a3 3 0 0 1 4 0l2 2c2 1 4 5 1 6-2 1-3-1-5-1s-3 2-5 1ZM7 6a1.5 2 0 1 0 3 0 1.5 2 0 1 0-3 0ZM14 6a1.5 2 0 1 0 3 0 1.5 2 0 1 0-3 0ZM2 10a1.5 2 0 1 0 3 0 1.5 2 0 1 0-3 0ZM19 10a1.5 2 0 1 0 3 0 1.5 2 0 1 0-3 0Z']
 const zoneKeys=soundRooms.map((room,k)=>{
  const b=makeButton('',()=>selectZone(k)),state=el('small','')
  b.append(icon(dots),el('span',room),state);by('zoneKeys').append(b)
  return {b,state}
 })
 const workKeys=workTabs.map((name,k)=>{
  const b=makeButton('',()=>selectWork(k)),value=el('b','')
  b.append(icon(lineIcons[k]),el('span',name),value);by('workKeys').append(b)
  return {b,value}
 })
 function tabset(id,labels,select){
  const tabs=labels.map((name,k)=>{
   const b=makeButton(name,()=>select(k))
   b.setAttribute('role','tab')
   b.onkeydown=e=>{
    const dir={ArrowRight:1,ArrowLeft:-1}[e.key]
    if(!dir)return
    e.preventDefault();const next=(k+dir+labels.length)%labels.length
    select(next);tabs[next].focus()
   }
   by(id).append(b);return b
  })
  return k=>tabs.forEach((b,i)=>{b.tabIndex=k===i?0:-1;b.setAttribute('aria-selected',String(k===i))})
 }
 const tabs=tabset('soundTabs',soundRooms,selectZone),topics=tabset('workTabs',workTabs,selectWork)
 function selectZone(k){
  if(!data)return
  if(speaker.hidden)closeOthers('musicBox')
  speaker.hidden=false
  zone=k;sliding=null;tabs(zone);renderPlayer();showAudio()
 }
 function selectWork(k,origin,group=''){
  if(!data)return
  bell.close()
  if(chores.hidden){workOrigin=origin||'choresBox';closeOthers(workOrigin)}
  chores.hidden=false;page=k;topics(page);openGroup=group
  renderWork();care.enter(k===1?(openGroup==='warm'?1:-1):k)
  chores.scrollTop=0
 }
 by('soundQuick').onclick=()=>selectZone(zone)
 by('printQuick').onclick=()=>selectWork(0,'printerBox')
 by('laundryQuick').onclick=()=>selectWork(1,'laundryBox','laundry')
 by('warmQuick').onclick=()=>selectWork(1,'warmBox','warm')
 by('dailyQuick').onclick=()=>selectWork(2,'choresBox')
 const groupIds=['laundry','cold','warm']
 function foldPanels(){
  for(const key of groupIds){
   by(key+'Fold').setAttribute('aria-expanded',String(openGroup===key))
   by(key+'Body').hidden=key!==openGroup
  }
 }
 for(const key of groupIds)by(key+'Fold').onclick=()=>{
  if(chores.hidden||page!==1||by(key+'Group').hidden)return
  bell.close()
  openGroup=openGroup===key?'':key
  foldPanels()
  if(openGroup==='warm')care.enter(1)
  else care.leave()
 }
 function laundryETA(){
  const times=data.laundry.map((e,i)=>e?.eta?(i?'烘干':'洗衣')+'约 '+e.eta+' 分钟':'').filter(Boolean)
  return times.length===2?'洗烘均运行中':times[0]
 }
 function readout(id,title,item){
  const root=by(id)
  root.replaceChildren()
  if(!item)return
  if(title)root.append(el('strong',title))
  for(const [name,v,warn] of item.fields){
   const row=el('div','')
   row.classList.toggle('alarm',!!warn)
   row.classList.toggle('eta',name==='预计剩余')
   row.append(el('span',name),el('b',v));root.append(row)
  }
 }
 function renderHome(){
  const entries=data.laundry.filter(Boolean),n=entries.filter(e=>e.readable).length
  const alert=entries.some(e=>e.alert),running=entries.find(e=>['运行中','洗涤中','烘干中','已暂停'].includes(e.work))
  const brief=alert?'请查看告警':laundryETA()||(running?running.work:!n?'暂无读数':n<entries.length?n+' / '+entries.length+' 台可读':n+' 台可读')
  const cool=data.cold?.fields.filter(r=>['冷藏','冷冻'].includes(r[0])&&r[1]!=='—').map(r=>r[1]).join(' / ')
  const groups={laundry:entries.length,cold:data.cold,warm:data.daily.length}
  for(const key of groupIds)by(key+'Group').hidden=!groups[key]
  if(openGroup&&!groups[openGroup]){openGroup='';care.leave();bell.close()}
  put('laundryBrief',brief);by('laundryBrief').classList.toggle('alarm',alert)
  put('coldBrief',cool||(data.cold?.readable?'查看状态':'暂无读数'))
  put('warmBrief',data.warmState)
  readout('washRead','洗衣机',data.laundry[0])
  readout('dryRead','烘干机',data.laundry[1])
  readout('coldBody','',data.cold)
  rows('dailyReport',data.daily)
  rows('houseOther',data.other)
  by('noHome').hidden=!!(Object.values(groups).some(Boolean)||data.other.length||data.offline)
  foldPanels()
 }
 by('closeSpeaker').onclick=()=>{speaker.hidden=true;sliding=null}
 by('closeChores').onclick=()=>{chores.hidden=true;care.leave();bell.close()}
 by('powerChart').onclick=()=>{if(!chores.hidden&&page===0&&data.history)more('watts',workOrigin)}
 const showState=p=>({playing:'播放中',paused:'已暂停',idle:'空闲',on:'已开启',off:'已关闭',standby:'待机',buffering:'缓冲中',unavailable:'不可用',unknown:'待回报'})[p.state]||(data.offline?'已断开':p.state?'待回报':'未匹配')
 function act(action,value){
  const p=data.players[zone]
  if(speaker.hidden||p.waiting||!playerCommand(action,value,p))return
  send(50+zone,action,value)
 }
 const controls=[['soundPrevious','previous'],['soundPlay','play'],['soundPause','pause'],['soundNext','next']]
 for(const [id,key] of controls)by(id).onclick=()=>act(key)
 by('soundDown').onclick=()=>act('level',Math.max(0,data.players[zone].volume-5))
 by('soundUp').onclick=()=>act('level',Math.min(100,data.players[zone].volume+5))
 by('soundMute').onclick=()=>act('mute',!data.players[zone].muted)
 const gain=n=>put('gainValue',n===null?'—':n+'%')
 slider.oninput=()=>{if(!speaker.hidden&&!slider.disabled){sliding=zone;gain(+slider.value)}}
 slider.onchange=()=>{
  const v=+slider.value,ok=sliding===zone&&!slider.disabled;sliding=null
  if(ok)act('level',v)
  renderPlayer()
 }
 slider.onpointercancel=slider.onblur=()=>{if(sliding!==null){sliding=null;renderPlayer()}}
 function renderPlayer(){
  const p=data.players[zone],v=p.volume
  put('soundRoom',soundRooms[zone]+'音箱');put('soundState',showState(p))
  by('soundCover').classList.toggle('playing',p.state==='playing')
  by('soundCover').classList.toggle('uncertain',['on','unknown','buffering'].includes(p.state)&&!!(p.features&1))
  put('speakerHint',p.muted===true?'已静音':p.muted===false?'声音已开启':'')
  for(const [id,key] of controls)by(id).disabled=p.waiting||!playerCommand(key,null,p)
  const mute=by('soundMute')
  mute.disabled=p.waiting||!playerCommand('mute',!p.muted,p)
  mute.setAttribute('aria-label',p.muted?'取消静音':'静音')
  mute.setAttribute('aria-pressed',String(p.muted===true))
  mute.replaceChildren(icon('M3 9h4l5-4v14l-5-4H3Z'+(p.muted?'M16 10l5 5m-5 0 5-5':'M16 9q3 3 0 6M19 6q6 6 0 12')))
  slider.disabled=p.waiting||!(p.features&4)||v===null
  if(slider.disabled)sliding=null
  if(sliding===null){slider.value=v??0;gain(v)}
  by('soundDown').disabled=slider.disabled||v===0;by('soundUp').disabled=slider.disabled||v===100
  put('soundNote',p.waiting?'指令已发送，等待读数更新':data.offline?'HA 连接中断':!p.state?'未匹配到唯一的小爱音箱':!p.features?'当前设备未提供可用控制':v===null?'音箱未回报音量，调音暂不可用':'仅控制'+soundRooms[zone]+'音箱 · 音量每次微调 5%')
 }
 function rows(id,items){
  by(id).replaceChildren(...items.map(([name,value,hint])=>{
   const item=el('div','')
   item.append(el('span',name),el('b',value))
   if(hint)item.append(el('small',hint))
   return item
  }))
 }
 function renderWork(){
  ;['workPrint','workClean','workCare'].forEach((id,k)=>by(id).hidden=k!==page)
  if(page===0){
   put('socketWatts',data.watts);put('socketInfo',data.watts==='—'?'暂无功率读数':'实时功率')
   by('powerChart').disabled=!data.history
   by('boxMetrics').replaceChildren(...data.boxes.map(box=>{
    const n=el('div','')
    n.append(el('small',box.title),el('b',box.temp),el('b',box.rh));return n
   }))
   const job=[['打印任务',data.job]]
   if(data.job!=='未接入'&&data.progress!==null)job.push(['任务进度',Math.round(data.progress)+'%'])
   if(data.job!=='未接入'&&data.remaining!==null)job.push(['预计剩余',data.remaining+' 分钟'])
   rows('jobReport',job)
  }else if(page===1){
   renderHome()
  }else{
   rows('petReport',[['智能喂食器',data.feeder],['余粮',data.food]])
   const low=data.cells.filter(([,v])=>v<=20).length
   put('batteryHead',data.cells.length?'电量巡检 · '+data.cells.length+' 台'+(low?'　'+low+' 台低电量':''):'暂无可用电量读数')
   by('batteryList').replaceChildren(...data.cells.map(([label,n])=>{
    const item=el('div',''),meter=el('i',''),bar=el('i','')
    bar.style.width=n+'%';meter.append(bar)
    item.classList.toggle('warn',n<=20);item.append(el('span',label),meter,el('b',Math.round(n)+'%'));return item
   }))
  }
  put('workNote',data.offline?'HA 连接中断，暂不显示读数。':['插座只读。功率不能判断打印进度。','','米家设备按电量升序排列，20% 及以下标为低电量。'][page])
  by('workNote').hidden=page===1&&!data.offline
 }
 function showAudio(){
  const p=data.players[zone]
  put('soundQuickTitle',soundRooms[zone]+'小爱')
  put('soundQuickState',data.offline?'已断开':p.muted?'已静音':showState(p))
  put('soundVol',p.volume==null||data.offline?'':p.volume+'%')
  by('soundQuick').classList.toggle('playing',p.state==='playing')
 }
 function applianceTiles(){
  const {offline,job,progress,remaining,boxes}=data
  const printing=['打印中','运行中'].includes(job)
  put('printerUsage',offline?'已断开':'插座功率 '+data.watts)
  const first=boxes.find(b=>b.temp!=='—'||b.rh!=='—')
  put('printerMeta',offline?'':printing&&progress!==null?'进度 '+Math.round(progress)+'%':first?first.title+' '+first.temp+' · '+first.rh:'')
  put('printerJob',offline?'':printing&&remaining!==null?'剩余 '+remaining+' 分钟':job==='未接入'?'':job)
  by('printQuick').classList.toggle('activeJob',printing)
  const ends=[]
  data.laundry.forEach((item,i)=>{
   const id=i?'drySummary':'washSummary'
   const end=item?.fields.find(([key])=>key==='预计结束')?.[1]
   const eta=offline?null:item?.eta
   put(id,offline?'已断开':!item?'未接入':item.alert?'有告警':eta?'约 '+eta+' 分钟':item.work||'暂无读数')
   by(id).classList.toggle('activeJob',!!eta||/运行中|洗涤中|烘干中/.test(item?.work||''))
   by(id).classList.toggle('alarm',!!item?.alert)
   if(eta&&end)ends.push([eta,(i?'烘干':'洗衣')+'预计 '+end+' 结束'])
  })
  put('laundryEnd',ends.sort((a,b)=>a[0]-b[0])[0]?.[1]||'')
  put('warmReading',!offline&&data.daily.length?data.daily[0][2]:'')
  put('warmSummary',offline?'已断开':data.warmState)
  showAudio()
 }
 function refresh(next){
  const sig=JSON.stringify(next)
  if(last===sig)return
  last=sig;data=next
  const playing=data.players.filter(p=>p.state==='playing').length
  const mapped=data.players.filter(p=>p.state).length
  put('speakerSummary',data.offline?'已断开':playing?playing+' 台播放中':mapped+' 台已接入')
  zoneKeys.forEach(({b,state},k)=>{
   const p=data.players[k];state.textContent=showState(p)
   b.classList.toggle('active',p.state==='playing')
   b.setAttribute('aria-label',soundRooms[k]+'音箱 · '+showState(p))
  })
  const low=data.cells.filter(([,v])=>v<=20).length
  const alert=[data.needsFood?'需添粮':'',low?low+' 台低电量':''].filter(Boolean).join(' · ')
  put('attention',alert)
  put('dailySummary',data.offline?'已断开':alert||data.food)
  by('dailyQuick').classList.toggle('alarm',!!alert)
  applianceTiles()
  const count=data.count,attention=data.laundry.some(e=>e?.alert)
  const values=[data.job==='打印中'||data.job==='运行中'?data.job:data.watts,attention?'洗烘告警':laundryETA()||(count?count+' 台可读':'待接入'),data.feeder==='离线'?'离线':data.food]
  workKeys.forEach(({b,value},k)=>{
   value.textContent=data.offline?'已断开':values[k]
   b.setAttribute('aria-label','查看'+workTabs[k])
   b.classList.toggle('warn',k===2&&data.needsFood||k===1&&attention)
  })
  if(!speaker.hidden)renderPlayer()
  if(!chores.hidden)renderWork()
 }
 tabs(0)
 return {refresh,print:()=>selectWork(0,workOrigin),level(k){
  zone=k?2:0;sliding=null;tabs(zone)
  if(data)showAudio()
 },failure:(i,msg)=>{if(!speaker.hidden&&i===50+zone)put('soundNote',msg)}}
}
