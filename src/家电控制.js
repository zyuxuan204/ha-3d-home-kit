// 只开放已核实的电热毯与出粮服务，按每次提交时设备的回报重新校验。
// 加餐使用带一个整数参数的 notify 实体。unknown 表示未执行过，不用称重校准按钮。
function careReading(h,index){
 const ids=index?.ids||{},read=k=>h?.states[ids[k]],state=k=>read(k)?.state
 const online=!!h&&h.connected!==false&&h.connection?.connected!==false
 const food=state('food'),feed=read('dispense')
 const params=String(feed?.attributes?.['action params']??'').replace(/\s/g,'')
 const foodBlock=!online?'连接中断':!feed||feed.state==='unavailable'||!/^\[出粮量\(int\)\]$/.test(params)?'未找到可用的按克出粮动作':
  state('feeder')!=='在线'?(state('feeder')==='出粮中'?'设备正在出粮':'喂食器未确认在线'):
  !['null','正常','OK/Ok'].includes(state('feedFault'))?'请检查喂食器故障状态':
  !['余粮充足','余粮不足'].includes(food)?'请确认余粮后再加餐':''
 const heat=read('heat'),a=heat?.attributes||{},on=heat?.state==='heat'
 const valid=online&&['off','heat'].includes(heat?.state)
 const setting=Number.isInteger(a.temperature)&&a.temperature>=25&&a.temperature<=55?a.temperature:null
 const range=valid&&setting!==null&&(a.supported_features&1)&&a.target_temp_step===1&&a.min_temp===25&&a.max_temp===55
 const timer=read('timer'),t=timer?.attributes||{},hours=Number(timer?.state)
 const timed=valid&&t.min===0&&t.max===12&&t.step===1&&Number.isInteger(hours)&&hours>=0&&hours<=12
 const guard=state('protect'),water=state('water')
 const block=!valid?'水暖毯暂不可用':state('heatFault')!=='OK/Ok'?'请检查水暖毯故障状态':
  !['中','高'].includes(water)?'请检查水量':a.preset_mode!=='普通'?'仅在普通模式下开放加热':
  !range?'温度范围待确认':guard!=='on'?(guard==='off'?'防烫伤保护已关闭':'防烫伤保护状态未知'):''
 return {online,foodBlock,guard,block,valid,on,range,setting,timed,hours,modes:acList(a,'hvac_modes'),ids}
}
function careAction(key,value,r){
 if(!r.online)return
 if(key==='feed'&&!r.foodBlock&&Number.isInteger(value)&&value>=10&&value<=50&&value%10===0)
  return ['dispense','notify','send_message',{message:JSON.stringify([value])}]
 if(!r.valid)return
 if(key==='stop'&&r.on&&r.modes.includes('off'))return ['heat','climate','set_hvac_mode',{hvac_mode:'off'}]
 if(key==='guard'&&r.guard==='off')return ['protect','switch','turn_on',{}]
 if(key==='start'&&!r.on&&!r.block&&r.modes.includes('heat')&&r.setting===value)
  return ['heat','climate','set_hvac_mode',{hvac_mode:'heat'}]
 if(key==='degrees'&&r.range&&Number.isInteger(value)&&value>=25&&value<=55&&value!==r.setting&&(!r.block||value<r.setting))
  return ['heat','climate','set_temperature',{temperature:value}]
 if(key==='hours'&&r.on&&r.timed&&Number.isInteger(value)&&value>=1&&value<=12&&value!==r.hours&&(!r.block||(r.hours===0||value<r.hours)))
  return ['timer','number','set_value',{value}]
}
function createCare(by,sources,arranging){
 let page=-1,dead=false,amount=10,edit=null,armed=null,armTimer,cooldown=0,coolTimer
 const busy={},msg={food:'',heat:''}
 const field=(key,value)=>{by(key).textContent=value}
 const line=(key,txt,warn=false)=>{field(key,txt);by(key).classList.toggle('warn',warn)}
 function disarm(){
  clearTimeout(armTimer);armed=null
 }
 function leave(){
  disarm();page=-1;amount=10;edit=null
 }
 function snapshot(fresh=false){
  const {h,index,cfg}=sources()
  return careReading(h,fresh?applianceIndex(h,cfg):index)
 }
 function visible(k){return page===k&&!dead&&!by('choresUI').hidden&&!arranging()}
 function render(){
  if(dead||page<1||by('choresUI').hidden)return
  const r=snapshot(),isFeed=page===2
  if(armed&&(!r.online||!careAction(armed.key,armed.value,r)||r.ids[armed.slot]!==armed.id))disarm()
  if(isFeed){
   const wait=Date.now()<cooldown,b=by('feedNow'),locked=wait||!!busy.food||!!r.foodBlock
   field('grams',amount+' 克')
   by('foodLess').disabled=locked||amount<=10;by('foodMore').disabled=locked||amount>=50
   b.disabled=locked;b.classList.toggle('confirm',!!armed)
   field('feedNow',busy.food?'已提交，等待回报':wait?'暂缓重复投喂':armed?'确认出粮 '+amount+' 克':'加餐 · '+amount+' 克')
   line('foodNote',r.foodBlock||msg.food||(armed?'再次点击确认，本次只发送一次。':'10–50 克，每次调节 10 克。'),!!r.foodBlock)
   return
  }
  if(edit&&(!r.valid||edit.base!==(edit.key==='degrees'?r.setting:r.hours)||!careAction(edit.key,edit.value,r))){
   edit=null;disarm();msg.heat='设备读数已更新，请重新选择。'
  }
  const power=by('heatPower'),apply=by('heatApply'),protect=by('heatProtect'),pending=!!busy.heat
  const deg=edit?.key==='degrees'?edit.value:r.setting,hours=edit?.key==='hours'?edit.value:r.hours
  power.disabled=!careAction(r.on?'stop':'start',r.setting,r)||(!r.on&&(pending||!!edit))||busy.heat?.key==='stop'
  power.classList.toggle('hot',r.on);power.classList.toggle('confirm',armed?.key==='start')
  field('heatPower',!r.valid?'不可用':r.on?'关闭加热':armed?.key==='start'?'确认开启 '+r.setting+'°C':'开启加热')
  field('heatValue',r.valid&&deg!==null?deg+'°C':'—')
  field('timerValue',!r.timed?'—':!hours?'未定时':hours+' 小时')
  for(const [slot,k,n,base] of [['heat','degrees',deg,r.setting],['timer','hours',hours,r.hours]]){
   for(const [name,dir] of [['Less',-1],['More',1]]){
    const value=n+dir
    by(slot+name).disabled=pending||!!edit&&edit.key!==k||(value===base?!edit:!careAction(k,value,r))
   }
  }
  apply.hidden=!edit;apply.disabled=pending;apply.classList.toggle('confirm',!!armed&&!!edit)
  if(edit)field('heatApply',(armed?'确认':'应用')+(edit.key==='degrees'?'双区 '+deg+'°C':'定时 '+hours+' 小时'))
  protect.hidden=!r.valid||r.guard!=='off';protect.disabled=pending
  line('heatNote',pending?'等待设备回报…':r.block&&msg.heat?r.block+' · '+msg.heat:r.block||msg.heat||(armed?.key==='start'?'请确认两区设定温度，再次点击开启。':edit?'调整后需点击应用。':'防烫伤保护已开 · '+(r.on?'可设置关机时间':'开机前请检查设定温度')),!!r.block||!!armed)
 }
 function finish(group,job,value){
  if(dead||busy[group]!==job)return
  clearTimeout(job.timer);delete busy[group];msg[group]=value;render()
 }
 function sync(){
  if(dead)return
  const {h,index}=sources()
  if(!h)return
  for(const [group,job] of Object.entries(busy)){
   const s=h.states[job.id]
   if(h.connected===false||h.connection?.connected===false||!s||s.state==='unavailable'||index.ids[job.slot]!==job.id){
    finish(group,job,'设备连接变化，未确认结果。');continue
   }
   const confirm={degrees:s.attributes?.temperature===job.value,hours:Number(s.state)===job.value,start:s.state==='heat',stop:s.state==='off',guard:s.state==='on',feed:h.states[index.ids.feeder]?.state==='出粮中'}
   if(confirm[job.key])finish(group,job,group==='food'?'设备已上报出粮中，请核对食盆。':'设备已回报更新。')
  }
  render()
 }
 function commit(key,value){
  const feed=key==='feed',group=feed?'food':'heat'
  if(!visible(feed?2:1)||busy[group]&&key!=='stop'||(feed&&Date.now()<cooldown))return
  const {h,index}=sources(),r=snapshot(true),spec=careAction(key,value,r)
  if(!spec){disarm();render();return}
  const [slot,domain,service,args]=spec,id=r.ids[slot]
  if(!id?.startsWith(domain+'.')||index.ids[slot]!==id){disarm();msg[group]='设备映射已变化，请刷新。';render();return}
  const now=Date.now()
  if(feed||key==='start'||(key==='degrees'&&r.on&&value>r.setting)){
   if(!armed||armed.key!==key||armed.value!==value||armed.id!==id||now-armed.at>7500){
    disarm();msg[group]='';armed={key,value,id,slot,at:now}
    armTimer=setTimeout(()=>{disarm();render()},7500);render();return
   }
   if(now-armed.at<450)return
  }
  disarm();edit=null;msg[group]=''
  if(busy[group])clearTimeout(busy[group].timer)
  const job=busy[group]={key,value,slot,id}
  if(feed){
   cooldown=now+60000
   coolTimer=setTimeout(()=>{cooldown=0;render()},60000)
  }
  job.timer=setTimeout(()=>finish(group,job,feed?'未确认出粮，请先检查食盆。':'未收到回报，请核对水暖毯。'),15000)
  render()
  const fail=()=>finish(group,job,feed?'未确认，请检查食盆，避免重复投喂。':'操作失败，请检查设备和权限。')
  try{
   const result=feed?h.callService(domain,service,args,{entity_id:id}):h.callService(domain,service,{entity_id:id,...args})
   Promise.resolve(result).then(()=>{if(feed)finish(group,job,'已发送 '+value+' 克指令，请核对实际出粮。')}).catch(fail)
  }catch{fail()}
 }
 function step(k,dir){
  if(!visible(1)||busy.heat)return
  const r=snapshot(),base=k==='degrees'?r.setting:r.hours
  const value=(edit?.key===k?edit.value:base)+dir
  if(value!==base&&!careAction(k,value,r))return
  disarm();msg.heat='';edit=value===base?null:{key:k,base,value};render()
 }
 for(const [suffix,dir] of [['Less',-1],['More',1]]){
  by('heat'+suffix).onclick=()=>step('degrees',dir)
  by('timer'+suffix).onclick=()=>step('hours',dir)
  by('food'+suffix).onclick=()=>{
   if(!visible(2)||by('food'+suffix).disabled)return
   disarm();msg.food='';amount=Math.max(10,Math.min(50,amount+10*dir));render()
  }
 }
 by('feedNow').onclick=()=>commit('feed',amount)
 by('heatApply').onclick=()=>{if(edit)commit(edit.key,edit.value)}
 by('heatProtect').onclick=()=>commit('guard')
 by('heatPower').onclick=()=>{
  if(by('heatPower').disabled)return
  const r=snapshot()
  commit(r.on?'stop':'start',r.setting)
 }
 return {sync,leave,enter(k){leave();page=k;render()},dispose(){dead=true;leave();clearTimeout(coolTimer);for(const job of Object.values(busy))clearTimeout(job.timer)}}
}
