// 通过 HA 已有连接读取。PVE 节点和 HA Core 的资源使用率不得相互代替。
// HA 官方 Proxmox VE 的节点键与 VM、容器的键不同。多节点与缺项时拒绝推断。
const meterCache=new WeakMap()
function nodePair(registry){
 if(!registry||typeof registry!=='object')return null
 if(meterCache.has(registry))return meterCache.get(registry)
 const rows=Object.values(registry).filter(e=>e?.platform==='proxmoxve'&&e.entity_id?.startsWith('sensor.')&&['node_cpu','node_memory_percentage'].includes(e.translation_key))
 const cpu=rows.find(e=>e.translation_key==='node_cpu'),ram=rows.find(e=>e.translation_key==='node_memory_percentage')
 const pair=rows.length===2&&cpu?.device_id&&ram?.device_id===cpu.device_id&&ram.entity_id!==cpu.entity_id?{cpu:cpu.entity_id,memory:ram.entity_id}:null
 meterCache.set(registry,pair)
 return pair
}
function readStats(hass,cfg,offline,core){
 function usage(name){
  const config=cfg?.usage?.[name]??(name==='server'&&!offline?nodePair(hass.entities):null),rows=[]
  if(!offline&&config)for(const [key,title] of [['cpu','CPU'],['memory','内存']]){
   const id=config[key],s=typeof id==='string'&&id.startsWith('sensor.')?hass.states[id]:null
   const v=s?.attributes?.unit_of_measurement==='%'&&s.state?.trim()?frac(+s.state):null
   if(v!==null)rows.push([title,v])
  }
  return rows
 }
 const sm=cfg?.pve_sample
 const snapshot=sm&&Number.isFinite(sm.at)&&sm.at>0&&sm.at<Date.now()+300000&&frac(sm.cpu)!==null&&Number.isFinite(sm.used)&&Number.isFinite(sm.total)&&sm.total>0&&sm.used>=0&&sm.used<=sm.total?
  {at:sm.at,rows:[['CPU',sm.cpu],['内存',sm.used/sm.total*100]],amount:sm.used.toFixed(2)+' / '+sm.total.toFixed(2)+' GiB'}:null
 return {demo:cfg.demo===true,online:!offline,version:hass.config?.version,node:usage('server'),snapshot,core:offline?null:core}
}
function showHost(by,closeOthers){
 let data={online:false,node:[]}
 const specs=[['平台','Home Assistant']]
 const percent=v=>Number(v.toFixed(1))+'%'
 function group(title,metrics,note){
  const box=document.createElement('div'),h=document.createElement('h4')
  h.textContent=title;box.append(h)
  for(const [name,n] of metrics){
   const row=document.createElement('div'),key=document.createElement('span'),rail=document.createElement('i'),fill=document.createElement('i'),value=document.createElement('b')
   key.textContent=name;value.textContent=percent(n)
   fill.style.width=n+'%';rail.append(fill);row.append(key,rail,value);box.append(row)
  }
  if(note){const s=document.createElement('small');s.textContent=note;box.append(s)}
  by('usage').append(box)
 }
 function render(){
  const {online,version,node,snapshot,core}=data
  by('liveState').textContent=data.demo?'本地模拟':online?'已连接':'已断开'
  by('linkState').classList.toggle('online',online)
  const metrics=node.length?node:core?.rows||snapshot?.rows||[]
  by('metersTitle').textContent=node.length?'PVE · 实时':core?'HA Core · 实时':snapshot?'PVE · 快照':'未配置'
  for(const [id,key,label] of [['cpuValue','CPU','CPU —'],['ramValue','内存','内存 —']]){
   const match=metrics.find(row=>row[0]===key)
   by(id).textContent=match?key+' '+percent(match[1]):metrics.length?key+' —':label
  }
  if(by('machineUI').hidden)return
  by('usage').replaceChildren()
  if(node.length)group('PVE 宿主机 · 实时',node,'来自绑定的节点传感器')
  else if(snapshot)group('PVE 宿主机 · 快照',snapshot.rows,new Date(snapshot.at).toLocaleString('zh-CN',{hour12:false})+' · '+snapshot.amount)
  if(core)group('HA Core · 实时',core.rows,'仅 HA 核心进程 · '+new Date(core.at).toTimeString().slice(0,5)+' 更新')
  const rows=specs.slice()
  if(version)rows.push(['HA Core',version])
  by('facts').replaceChildren()
  for(const [label,value] of rows){
   const row=document.createElement('div'),title=document.createElement('span'),valueBox=document.createElement('b')
   title.textContent=label;valueBox.textContent=value;row.append(title,valueBox);by('facts').append(row)
  }
  by('machineNote').textContent=!online?'HA 已断开，实时读数已隐藏。':node.length?'节点数据来自 HA。':'PVE 整机实时传感器尚未绑定。'
 }
 by('server').onclick=()=>{
  closeOthers('hostBox');by('machineUI').hidden=false;by('machineTitle').textContent='家庭服务器'
  render()
 }
 by('closeMachine').onclick=()=>{by('machineUI').hidden=true}
 return v=>{data=v;render()}
}
