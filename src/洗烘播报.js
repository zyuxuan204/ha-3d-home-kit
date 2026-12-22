// 提醒由 HA 自动化执行。此处只保存一份家庭共用设置，永远不在浏览器里播报或改音量。
const bellId='input_text.openhome_laundry',bellAlias='洗烘完成 · 小爱提醒'
const bellDefaults='v1|1|1|客厅|30|12|22:00|00:00|07:30|1'
function bellError(raw){
 const a=raw.split('|'),[v,w,d,room,hi,lo,soft,mute,day,skip]=a
 if(!(a.length===10||a.length===11&&a[10]==='1')||v!=='v1'||![w,d,skip].every(n=>/^[01]$/.test(n))||!soundRooms.includes(room))return '设置格式无效'
 if(![day,soft,mute].every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)))return '请填好三个开始时间'
 if(!((day<soft&&soft<mute)||(soft<mute&&mute<day)||(mute<day&&day<soft)))return '请依次设置日间、轻声、静默，可跨午夜'
 if(![hi,lo].every(n=>/^[1-9]\d?$/.test(n))||+hi>60||+lo>30)return '日间可设 1–60%，轻声可设 1–30%'
 if(+lo>+hi)return '轻声音量不能高于日间'
 return ''
}
function createLaundryBell(by,sources,arranging){
 const save=by('bellSave'),info=by('bellInfo'),open=by('bellOpen'),editor=by('bellEdit')
 const keys=['bellWash','bellDry'],times=['bellDayVol','bellLowVol','bellLow','bellMute','bellDay']
 const roomBtns=soundRooms.map((_,i)=>by('bellRoom'+i))
 const press=(b,v)=>b.setAttribute('aria-pressed',String(v))
 let base=null,zone=0,sending='',timer=null,notice='',disposed=false,last=''
 function close(){
  base=null;notice='';editor.hidden=true;by('bellSummary').hidden=false
  open.setAttribute('aria-expanded','false')
 }
 function read(){
  const {h,index}=sources(),helper=h.states[bellId]
  const online=h.connected!==false&&h.connection?.connected!==false
  const ok=online&&!!helper&&!['unavailable','unknown'].includes(helper.state)&&(!h.entities?.[bellId]?.platform||h.entities[bellId].platform==='input_text')
  const status=['wash','dry'].map(k=>h.states[index?.midea?.[k]?.status])
  const rules=Object.keys(h.states).filter(id=>id.startsWith('automation.')&&h.states[id].attributes?.friendly_name===bellAlias)
  const enabled=rules.length===1&&h.states[rules[0]].state==='on'
  return {h,index,online,ok,raw:helper?.state||'',status,enabled}
 }
 function availability(ctx,a){
  const {h,index,online,ok,status,enabled}=ctx
  if(!online)return 'HA 连接已中断'
  if(!ok)return '设置暂不可用'
  if(a[1]==='0'&&a[2]==='0')return '已关闭'
  if(!enabled)return '自动化未启用'
  const missing=status.map((s,i)=>a[i+1]==='1'&&(!validState(s)||!['start','end','fault'].every(v=>s.attributes?.options?.includes(v))))
  if(missing.some(Boolean))return missing.every(Boolean)?'等待洗烘状态':missing[0]?'等待洗衣状态':'等待烘干状态'
  const k=soundRooms.indexOf(a[3]),voice=index?.ids['voice'+k],player=index?.ids['zone'+k]
  if(!voice||!player||!h.states[voice]||h.states[voice].state==='unavailable'||!h.entities?.[voice]?.device_id||h.entities[voice].device_id!==h.entities[player]?.device_id)return '音箱暂不可用'
  const p=playerInfo(h.states[player])
  if(p.volume===0)return '音量为零'
  if(p.muted===null||p.volume===null)return '音箱暂不可用'
  if(p.muted&&(a[10]!=='1'||!(p.features&8)))return '音箱已静音'
  if((p.muted||a[9]==='1')&&['playing','buffering'].includes(p.state))return '播放中，暂不播报'
  return ''
 }
 const draft=()=>['v1',...keys.map(k=>by(k).getAttribute('aria-pressed')==='true'?1:0),soundRooms[zone],...times.map(k=>by(k).value),by('bellSkip').checked?1:0].join('|')+(by('bellWake').checked?'|1':'')
 function done(msg){
  clearTimeout(timer);timer=null;sending='';notice=msg
 }
 function sync(){
  if(disposed)return
  const ctx=read(),{raw,ok}=ctx
  if(sending&&ok&&sending===raw){base=base===null?null:raw;done('已保存')}
  const a=raw.split('|'),brief=ok&&bellError(raw)?'待设置':availability(ctx,a)||a[3]+'小爱'
  if(last!==brief){by('bellBrief').textContent=brief;last=brief}
  if(base===null)return
  const s=draft(),err=bellError(s),why=availability(ctx,s.split('|')),stale=ok&&raw!==base
  const lock=!!sending||!ok||stale
  for(const b of [...keys.map(by),...roomBtns,...times.map(by),by('bellSkip'),by('bellWake')])b.disabled=lock
  save.disabled=lock||!!err||s===base
  save.textContent=sending?'保存中…':notice==='已保存'&&base===s?'已保存':'保存设置'
  const hint=!ok?why:stale?'设置已在别处更改，请返回后重开':err||notice&&notice!=='已保存'&&notice||
   (why.startsWith('等待')?why+'，接入前不会播报。':why==='音箱已静音'?'当前音箱静音，提醒将跳过。':why?why+'。':by('bellWake').checked?'播后恢复静音和音量。静默时段不播报。':'静默时段不补播。音量只降不升，播后恢复。')
  if(info.textContent!==hint)info.textContent=hint
  info.classList.toggle('alarm',!!err||stale||!ok)
 }
 function choose(k){zone=k;roomBtns.forEach((b,i)=>press(b,i===k))}
 const edit=()=>{notice='';sync()}
 open.onclick=()=>{
  if(arranging()||by('choresUI').hidden||by('laundryBody').hidden)return
  base=read().raw;notice=''
  const a=(bellError(base)?bellDefaults:base).split('|')
  keys.forEach((key,i)=>press(by(key),a[i+1]==='1'));choose(soundRooms.indexOf(a[3]))
  times.forEach((key,i)=>by(key).value=a[4+i]);by('bellSkip').checked=a[9]==='1'
  by('bellWake').checked=a[10]==='1'
  open.setAttribute('aria-expanded','true');by('bellSummary').hidden=true;editor.hidden=false;sync()
  by('bellBack').focus({preventScroll:true})
 }
 by('bellBack').onclick=()=>{close();open.focus({preventScroll:true})}
 keys.forEach(k=>by(k).onclick=()=>{press(by(k),by(k).getAttribute('aria-pressed')!=='true');edit()})
 roomBtns.forEach((b,i)=>b.onclick=()=>{if(i!==zone)by('bellWake').checked=false;choose(i);edit()})
 for(const k of [...times,'bellSkip','bellWake'])by(k).oninput=edit
 save.onclick=async()=>{
  const s=draft(),ctx=read()
  if(disposed||base===null||by('choresUI').hidden||by('laundryBody').hidden||arranging()||sending||s===base||bellError(s)||!ctx.ok||ctx.raw!==base)return
  sending=s;notice='';sync()
  timer=setTimeout(()=>{if(sending===s){done('未收到回报，请重新核对');sync()}},9000)
  try{await ctx.h.callService('input_text','set_value',{entity_id:bellId,value:s});sync()}
  catch{if(sending===s){done('未保存，请检查 HA 权限和连接');sync()}}
 }
 close()
 return {close,sync,dispose(){disposed=true;clearTimeout(timer);sending=''}}
}
