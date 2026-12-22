// 原生 Midea 只读。先按实物分组，再按传感器用途取值。时间参数不代表剩余时长。
function mideaIndex(h){
 const registry=h.entities||{},devices=h.devices||{},groups=new Map()
 for(const [id,entry] of Object.entries(registry)){
  const ref=entry.device_id,d=devices[ref],s=h.states[id]
  if(!d||!ref||entry.platform!=='midea'||!s)continue
  const model=[d.model,d.name,d.name_by_user].filter(Boolean).join(' ')
  const which=[/Front Load Washer|滚筒洗衣机|TG100SC83|\(DB\)/i,/Clothes Dryer|干衣机|烘干机|TH100HS83|\(DC\)/i,/Refrigerator|冰箱|\(CA\)/i].map(re=>re.test(model))
  if(which.filter(Boolean).length!==1)continue
  const kind=['wash','dry','cold'][which.indexOf(true)]
  const a=s.attributes||{},name=(a.friendly_name||'').trim(),key=entry.translation_key||'',domain=id.split('.')[0]
  const fields=kind==='wash'?
   [['temp','temperature',/温度$|\btemperature$/i],['wash','wash_time',/洗涤时间$|\bwash time$/i],['spin','dehydration_time',/脱水时间$|\bdehydration time$/i],['mode','mode',/模式$|\bmode$/i]]:
   kind==='dry'?[['temp','dry_temperature',/烘干温度$|\bdry temperature$/i],['door','door_warn',/门警告$|门告警$|\bdoor warning$/i,'binary_sensor'],['ai','ai_switch',/AI ?开关$|\bAI switch$/i,'switch']]:
   [['cool','refrigerator_actual_temp',/冷藏室?实际温度$|\brefrigerator actual temp(?:erature)?$/i],['freeze','freezer_actual_temp',/冷冻室?实际温度$|\bfreezer actual temp(?:erature)?$/i],['coolDoor','refrigerator_door',/冷藏室?门$|\brefrigerator door$/i,'binary_sensor'],['freezeDoor','freezer_door',/冷冻室?门$|\bfreezer door$/i,'binary_sensor']]
  if(kind!=='cold')fields.push(['status','status',/工作状态$|\bstatus$/i],['finish','time_remaining',/剩余时间$|\btime remaining$/i])
  const slot=fields.find(([,k,re,t='sensor'])=>domain===t&&(key===k||(!key&&id.endsWith('_'+k))||re.test(name)))?.[0]
  if(!slot)continue
  if(!groups.has(ref))groups.set(ref,{kind,signals:{}})
  const {signals}=groups.get(ref)
  signals[slot]=Object.hasOwn(signals,slot)?null:id
 }
 const out={}
 for(const {kind,signals} of groups.values())out[kind]=Object.hasOwn(out,kind)?null:signals
 return out
}
// Midea 的 time_remaining 是预计结束时刻。用设备的新值校正倒计时，不据此推断完成。
function timeLeft(status,end,now=Date.now()){
 if(status?.state!=='start'||!validState(end)||end.attributes?.device_class!=='timestamp')return null
 const target=Date.parse(end.state),minutes=Math.ceil((target-now)/60000)
 if(!Number.isFinite(target)||minutes<=0||minutes>24*60||Date.parse(end.last_updated)+90000<Date.parse(status.last_changed))return null
 return {target,minutes}
}
function mideaReport(devices,get,degrees,number,zone){
 const records={}
 for(const [kind,signals] of Object.entries(devices||{})){
  if(!signals)continue
  const fields=[]
  const value=k=>get(signals[k])
  const add=(k,title,text,attention=false)=>{
   if(signals[k])fields.push([title,validState(value(k))&&text?text:'—',attention])
  }
  const temp=(k,name)=>{
   const s=value(k),unit=s?.attributes?.unit_of_measurement
   add(k,name,['°C','°F','℃'].includes(unit)?degrees(s):'')
  }
  const minutes=(k,name)=>{
   const s=value(k),n=number(s)
   add(k,name,n!==null&&n>=0&&s.attributes.unit_of_measurement==='min'?n+' 分钟':'')
  }
  const toggle=(k,title,on,off,alarm=false)=>{
   const state=value(k)?.state
   add(k,title,state==='on'?on:state==='off'?off:'',alarm&&state==='on')
  }
  const current=value('status')?.state
  const work=({idle:'空闲',standby:'待机',start:'运行中',pause:'已暂停',end:'已结束',fault:'故障',delay:'预约中',prevent_wrinkle_end:'防皱结束',delay_pause:'预约暂停',delay_choosing:'预约设置'})[current]
  add('status','状态',work,current==='fault')
  const eta=timeLeft(value('status'),value('finish'))
  if(eta){
   const clock=new Date(eta.target).toLocaleTimeString('zh-CN',{hourCycle:'h23',hour:'2-digit',minute:'2-digit',timeZone:zone})
   fields.push(['预计剩余',eta.minutes+' 分钟'],['预计结束',clock])
  }
  if(kind==='wash'){
   temp('temp','温度')
   add('mode','模式',({normal:'常规',factory_test:'工厂测试',service:'维护',normal_continus:'连续'})[value('mode')?.state?.toLowerCase()])
   minutes('wash','洗涤时长');minutes('spin','脱水时长')
  }else if(kind==='dry'){
   temp('temp','烘干温度')
   toggle('door','门告警','告警','正常',true)
   toggle('ai','AI 功能','开启','关闭')
  }else{
   temp('cool','冷藏');temp('freeze','冷冻')
   toggle('coolDoor','冷藏门','打开','关闭');toggle('freezeDoor','冷冻门','打开','关闭')
  }
  if(!fields.length)continue
  records[kind]={fields,readable:fields.some(row=>row[1]!=='—'),alert:fields.some(row=>row[2]),work,eta:eta?.minutes}
 }
 return records
}
