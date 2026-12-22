(()=>{
'use strict'
if(customElements.get('openhome-scene'))return
let library
function getThree(){
 if(!library){
  const scope={}
  /* 三维库 */
  library=scope.THREE
 }
 return library
}
/* 天气 */
/* 设备 */
/* 灯控 */
/* 侧栏 */
/* 负载 */
/* 家电读数 */
/* 洗烘播报 */
/* 家电 */
/* 网页 */
/* 温控与窗帘 */
/* 快捷动作 */
/* 家电控制 */
function createView(root,send,detail,sources){
 root.innerHTML=/* 界面 */
 const THREE=getThree(),stage=root.querySelector('main'),shell=root.querySelector('section'),by=id=>root.getElementById(id)
 const smallGPU=matchMedia('(pointer:coarse)').matches||stage.clientWidth<680
 /* 模型 */
 const sky=S.children.find(o=>o.isHemisphereLight), el=R.domElement,pts=new Map()
 const press=(b,v)=>b.setAttribute('aria-pressed',String(v))
 const message=s=>{by('feedback').textContent=s}
 let theta,phi,size,x,z,night=true,pins=true,frame=0,tap=null,disposed=false,notice='',bad=false
 function hint(){message(bad?'三维显示已暂停，请刷新或使用逐路控制':notice)}
 const updateTime=()=>{
  const date=new Date()
  by('clock').textContent=date.toTimeString().slice(0,5)
  by('weekday').textContent='周'+'日一二三四五六'[date.getDay()]
  by('date').textContent=(date.getMonth()+1)+'月'+date.getDate()+'日'
 }
 updateTime()
 const timer=typeof setInterval==='function'?setInterval(()=>{
  updateTime()
  const {h,index,pending}=sources()
  if(index?.midea?.wash?.finish||index?.midea?.dry?.finish)
   life.refresh(lifeSnapshot(h,index,h.connected===false||h.connection?.connected===false,pending))
 },15000):null
 press(by('tone'),night)
 const zones=roomSets.flatMap((rooms,k)=>rooms.map(([name,u,v])=>{
  const label=document.createElement('span');label.className='room';label.textContent=name;stage.append(label);return [label,u,v,k]
 }))
 const prefs=readPreferences(),pinData=[]
 const save=()=>{
  try{localStorage.setItem('openhome.panel.v2',JSON.stringify(prefs))}
  catch{message('当前浏览器无法保存偏好，本次查看仍可使用')}
 }
 let layout,workspace,reports,stateNow=[],inFlight=new Map()
 const arranging=()=>!by('layoutUI').hidden||(!by('drawer').hidden&&by('drawer').classList.contains('picking'))
 const native=i=>{closeOthers();layout?.revealHA();detail(i)}
 const more=(i,origin)=>workspace?.active()&&['weather','watts'].includes(i)?reports.open(i,origin):native(i)
 const routines=createRoutines(by,sources,send,arranging)
 const care=createCare(by,sources,arranging)
 const bell=createLaundryBell(by,sources,arranging)
 const catalog=createLamps(by,stage,lamps,pinData,prefs,save,closeOthers,toggle,more)
 const air=createAir(by,closeOthers,send,press)
 const dream=createDream(by,closeOthers,send,slats,gauze,redraw)
 const stripNow=by('stripNow')
 stripNow.onclick=()=>toggle(0)
 const gauge=lamps.map(l=>{
  if(!l)return null
  const bar=document.createElement('i')
  by('lampInfoBar').append(bar)
  return bar
 })
 const fill={}
 for(const id of ['livingCover','officeCover']){
  const bar=fill[id]=document.createElement('i')
  bar.className='fill';by(id+'Bar').append(bar)
 }
 let infoOpen=false,quickOpen=false
 function openInfo(open,left=false){
  infoOpen=open&&!left;quickOpen=open&&left
  by('devices').classList.toggle('reveal',infoOpen)
  by('quick').classList.toggle('reveal',quickOpen)
  by('openInfo').setAttribute('aria-expanded',String(infoOpen))
  by('openQuick').setAttribute('aria-expanded',String(quickOpen))
 }
 const panels=['drawer','blindUI','airUI','machineUI','speakerUI','choresUI','layoutUI','displayUI','officeUI','reportUI']
 function closeOthers(origin){
  // 按布局中组件的实际位置决定详情在哪侧打开，拖动换边后仍然生效。
  shell.classList.toggle('fromLeft',prefs.rails[0].includes(origin))
  const had=infoOpen||quickOpen||panels.some(id=>!by(id).hidden)
  if(!by('layoutUI').hidden)layout?.cancel()
  reports?.stop();care.leave();bell.close();openInfo(false)
  for(const id of panels)by(id).hidden=true
  for(const id of ['panel','air'])by(id).setAttribute('aria-expanded','false')
  return had
 }
 by('openInfo').onclick=()=>{const show=!infoOpen;closeOthers();openInfo(show)}
 by('openQuick').onclick=()=>{const show=!quickOpen;closeOthers();openInfo(show,true)}
 by('livingCover').onclick=()=>dream.show(true,'overviewBox')
 const coverKeys=createCoverKeys(by,send,closeOthers,arranging)
 const openStudy=origin=>workspace?.active()?coverKeys.show(origin):more(19)
 by('officeCover').onclick=()=>openStudy('overviewBox')
 by('lampInfo').onclick=()=>catalog.show(true,false,undefined,'overviewBox')
 by('forecast').onclick=()=>more('weather')
 const weatherLayer=createWeather(by,shell)
 let manualTone=false,lastDark
 const hosts=showHost(by,closeOthers),life=createLife(by,closeOthers,send,more,care,bell)
 workspace=createWorkspace(by,shell,prefs,save,closeOthers,press,redraw)
 const conditions={sunny:'晴',clear:'晴','clear-night':'晴夜',partlycloudy:'多云',cloudy:'阴',fog:'雾',rainy:'雨',pouring:'大雨',snowy:'雪','snowy-rainy':'雨夹雪',hail:'冰雹',lightning:'雷暴','lightning-rainy':'雷阵雨',windy:'有风','windy-variant':'多云有风',exceptional:'异常天气'}
 reports=createReports(by,sources,conditions,closeOthers,native,()=>life.print())
 function weather(w){
  const [s,t,unit,h,sunState,speed]=w
  const ok=s&&!['unknown','unavailable'].includes(s)
  by('temp').textContent=ok&&Number.isFinite(t)?Math.round(t)+(unit==='°F'?'°F':'°'):'—'
  by('condition').textContent=ok?conditions[s]||'室外天气':'天气暂不可用'
  by('humidity').textContent=ok&&Number.isFinite(h)?'湿度  '+Math.round(h)+'%':''
  by('forecast').disabled=!ok
  by('miniWeather').textContent=ok?by('condition').textContent+' '+by('temp').textContent:'天气'
  const dark=s==='clear-night'||(s!=='sunny'&&sunState==='below_horizon')
  weatherLayer.update(ok?s:'',dark,speed)
  if(ok&&!manualTone&&(sunState||['clear-night','sunny','clear'].includes(s))&&dark!==lastDark){
   night=dark;press(by('tone'),night);lights();lastDark=dark
  }
 }
 const coverButton=by('shade')
 const study=by('study')
 study.innerHTML=coverButton.innerHTML
 pinData.push([coverButton,18],[study,19])
 function toggle(i){
  if(pts.size||arranging())return
  if(i===18){if(!coverButton.disabled)dream.show(true);return}
  if(i===19){if(!study.disabled)openStudy();return}
  if(lampById.has(i)&&validLamp(stateNow[i])&&!inFlight.has(i))send(i,'lamp',stateNow[i].state!=='on')
 }
 for(const [b,i] of pinData){
  b.onfocus=()=>{if(!b.disabled&&!pts.size)message(b.title)}
  b.onblur=hint
  b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!pts.size)message(b.title)}
  b.onpointerleave=hint
  b.onclick=e=>{if(e.detail===0&&e.pointerType!=='touch'&&e.pointerType!=='mouse')toggle(i)}
 }
 const vec=new T.Vector3()
 function positionPins(){
  const w=stage.clientWidth,h=stage.clientHeight
  const spacing=w<=390?33:w<=540?37:42
  const extraWidth=w<420?15:28
  shell.classList.toggle('tight',w<420)
  const offsets=[[0,0]]
  for(const radius of [1.04,1.48,1.94,2.42])for(let j=0;j<16;j++)offsets.push([radius*Math.cos(j*pi/8),radius*Math.sin(j*pi/8)])
  const used=[],bounds=stage.getBoundingClientRect()
  const blocked=[root.querySelector('.tools'),root.querySelector('.badge')].map(b=>b.getBoundingClientRect())
  for(const [b,i] of pinData){
   b.hidden=true
   if((lamps[i]?.level??0)!==floor)continue
   let [px,py,pz]=marks[i]
   if(lamps[i]?.mount)py*=lamps[i].mount.scale.y
   const p=vec.set(px,py,pz).project(C)
   let a=(1+p.x)*w*.5,c=(1-p.y)*h*.5
   if(!sources().cfg.bindings?.[i]||!pins||p.z< -1||p.z>1||a<0||a>w||c<0||c>h||inside&&((i===6&&C.position.z<4.04)||[11,12,13].includes(i)))continue
   for(const [u,v] of offsets){
    const left=a+u*spacing,top=c+v*spacing
    const extra=i===0?extraWidth:0
    if(left<17+extra||top<17||left>w-17-extra||top>h-17)continue
    if(used.some(([xx,yy,pad])=>Math.hypot(Math.max(0,Math.abs(xx-left)-pad-extra),yy-top)<spacing))continue
    if(blocked.some(r=>left+bounds.left>r.left-19&&left+bounds.left<r.right+19&&top+bounds.top>r.top-19&&top+bounds.top<r.bottom+19))continue
    b.style.left=left+'px';b.style.top=top+'px';b.hidden=false
    used.push([left,top,extra]);break
   }
  }
  for(const [label,u,v,k] of zones){
   label.hidden=true
   if(k!==floor||!pins||inside)continue
   const p=vec.set(u,.6,v).project(C),a=(1+p.x)*w/2,c=(1-p.y)*h/2
   for(const [dx,dy] of [[0,0],[0,20],[0,-20],[0,37],[0,-37],[24,0],[-24,0]]){
    if(a+dx<26||a+dx>w-26||c+dy<13||c+dy>h-13||used.some(([x,y,pad])=>Math.abs(x-a-dx)<44+pad&&Math.abs(y-c-dy)<32))continue
    label.style.left=(a+dx)+'px';label.style.top=c+dy+'px';label.hidden=false;used.push([a+dx,c+dy,0]);break
   }
  }
 }
 function render(){
  if(disposed||bad||!stage.clientWidth||!stage.clientHeight)return
  C=ortho
  const ar=stage.clientWidth/stage.clientHeight
  if(inside){
   C.aspect=ar;C.fov=size;C.position.set(x,1.47,z)
   C.lookAt(x+Math.sin(theta)*Math.cos(phi),1.47+Math.sin(phi),z+Math.cos(theta)*Math.cos(phi))
  }else{
   let r=size*Math.max(1,(ar>1.02?1.25:.955)/ar)/2
   if(floor)r=size*Math.max(1,1.18/ar)*.5
   else if(ar<=1.02)r=Math.max(r,size*.67)
   Object.assign(C,{left:-r*ar,right:r*ar,top:r,bottom:-r})
   C.position.set(x+32*Math.sin(theta)*Math.cos(phi),.68+32*Math.sin(phi),z+32*Math.cos(theta)*Math.cos(phi))
   C.lookAt(x,.68,z)
  }
  C.updateProjectionMatrix()
  for(const [g,u,v] of walls){
   const scale=inside||phi>1.46?1:u*Math.sin(theta)+v*Math.cos(theta)>.25?.22:1
   if(g.scale.y!==scale)R.shadowMap.needsUpdate=true
   g.scale.y=scale
  }
  draw();positionPins()
 }
 function redraw(){if(!frame&&!disposed)frame=requestAnimationFrame(()=>{frame=0;render()})}
 function resetView(){
  pts.clear();tap=null;R.shadowMap.needsUpdate=true
  theta=-.12
  phi=floor?1.055:1.31;size=floor?9.5:10.5;x=0;z=0;redraw()
 }
 const floors=[{scene:S,walls},null]
 function selectFloor(next){
  if(!by('layoutUI').hidden)return
  closeOthers()
  if(next===floor)return
  const prev=floors[floor]
  prev.view=[theta,phi,size,x,z]
  if(!floors[next]){
   S=new T.Scene();walls=[]
   try{createUpperFloor();floors[next]={scene:S,walls}}
   catch(error){S=prev.scene;walls=prev.walls;message('二楼模型载入失败');throw error}
  }
  const dest=floors[next]
  floor=next;modeled=floorCircuits[floor];S=dest.scene;walls=dest.walls
  S.add(sky,sun)
  inside=false;pts.clear();tap=null
  const name=floor?'二楼':'一楼'
  by('floorName').textContent=name;by('floorTitle').textContent=name+'状态'
  stage.setAttribute('aria-label',name+'三维模型')
  press(by('here'),!floor);press(by('upstairs'),!!floor)
  for(const l of lamps)if(l)gauge[l.i].hidden=!modeled.includes(l)
  layout.level(floor);catalog.level(floor);air.level(floor);life.level(floor)
  stripNow.hidden=!!floor
  resetView()
  if(dest.view)[theta,phi,size,x,z]=dest.view
  set(stateNow,inFlight)
  render()
 }
 by('here').onclick=()=>selectFloor(0)
 by('upstairs').onclick=()=>selectFloor(1)
 by('home').onclick=resetView
 by('pins').onclick=()=>{pins=!pins;press(by('pins'),pins);redraw()}
 function zoom(s){size=inside?Math.max(36,Math.min(93,size*s)):Math.max(4,Math.min(23,size*s));redraw()}
 const distance=()=>{const [a,b]=pts.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
 stage.onpointerdown=e=>{
  if(e.button!==0||bad||(!workspace.active()&&closeOthers())||arranging())return
  const item=pinData.find(([b])=>b.contains(e.target))
  tap=pts.size?null:[e.clientX,e.clientY,item?.[1],e.timeStamp]
  stage.setPointerCapture(e.pointerId);pts.set(e.pointerId,e)
 }
 stage.onpointermove=e=>{
  const old=pts.get(e.pointerId);if(!old)return
  if(tap&&Math.hypot(e.clientX-tap[0],e.clientY-tap[1])<6)return
  tap=null
  if(pts.size===2){const d=distance();pts.set(e.pointerId,e);zoom(d/Math.max(1,distance()));return}
  pts.set(e.pointerId,e)
  const dx=e.clientX-old.clientX,dy=e.clientY-old.clientY
  if(inside){theta+=dx*.004;phi=Math.max(-1.33,Math.min(1.33,phi+dy*.004))}
  else{theta-=dx*.008;phi=Math.min(1.57,Math.max(.21,phi+dy*.006))}
  redraw()
 }
 stage.onpointercancel=stage.onlostpointercapture=e=>{if(pts.delete(e.pointerId)){tap=null;redraw()}}
 stage.onpointerup=e=>{
  if(!pts.delete(e.pointerId))return
  const t=tap;tap=null;redraw()
  if(!t||pts.size||e.timeStamp-t[3]>600||Math.hypot(e.clientX-t[0],e.clientY-t[1])>=6||!pins)return
  if(t[2]!==undefined){toggle(t[2]);return}
  if(e.target!==stage&&e.target!==el)return
  const rect=stage.getBoundingClientRect(),ray=new T.Raycaster()
  ray.setFromCamera({x:(e.clientX-rect.left)*2/rect.width-1,y:1-(e.clientY-rect.top)*2/rect.height},C)
  const hit=ray.intersectObjects(S.children,true).find(h=>(true)&&h.object.visible&&(!h.object.material.transparent||h.object.name.endsWith('环形灯槽')))
  if(hit?.object.userData.circuit!==undefined)toggle(hit.object.userData.circuit)
 }
 stage.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(Math.min(.36,Math.max(-.36,e.deltaY*.001))))},{passive:false})
 function lights(){
  const k=modeled.filter(l=>l.on).length/modeled.length
  for(const l of modeled){
   const ring=[0,22,25].includes(l.i)
   if(ring){l.bulb.transparent=true;l.bulb.opacity=l.on?1:.27;l.bulb.depthWrite=false}
   l.bulb.color.setHex(ring?(l.on?0xfff8db:0xcebe9d):l.on?([1,4,5,12,13,29,30,38].includes(l.i)?0xfffcf5:0xfff1bd):l.i===37?(night?0x979398:0xeae0d1):l.i===6&&!night?0xdccab2:0x413c34)
   for(const [o,v] of l.lights)o.intensity=l.on?v*(1.85-.72*k):0
   for(const o of l.effects)o.visible=l.on
   press(l.pin,l.on)
  }
  sky.intensity=night?.67+.20*k:1.34+.08*k
  sky.color.setHex(night?0x97b7fe:0xfff8ef).lerp(new T.Color(0xfffaf4),k*.3)
  sun.intensity=night?.39+.14*k:.83
  sun.color.setHex(night?0x9db8fc:0xfff6e9).lerp(new T.Color(0xfff5e8),k*.3)
  shell.classList.toggle('night',night)
  redraw()
 }
 by('tone').onclick=()=>{manualTone=true;night=!night;press(by('tone'),night);lights()}
 function set(state,pending){
  stateNow=state;inFlight=pending
  coverKeys.set(state,pending);catalog.set(state,pending);air.set(state,pending);dream.set(state[18],pending.get(18))
  const linked=modeled.filter(l=>sources().cfg.bindings?.[l.i])
  let missing=0,n=0
  for(const l of modeled){
   const v=state[l.i]?.state,ok=validLamp(state[l.i])
   if(!ok&&linked.includes(l))missing++
   l.on=v==='on';if(l.on)n++
   gauge[l.i].className=!ok?'lost':l.on?'good':''
  }
  stripNow.disabled=lamps[0].pin.disabled;press(stripNow,state[0]?.state==='on')
  stripNow.textContent=lamps[0].pin.title
  for(const [id,index] of [['livingCover',18],['officeCover',19]]){
   const b=by(id),s=state[index],pos=s?.attributes?.current_position
   b.disabled=!['open','closed','opening','closing'].includes(s?.state)
   const fraction=frac(pos)??(index===19&&s?.state==='open'?100:0)
   fill[id].style.width=(b.disabled?0:fraction)+'%'
   b.lastElementChild.textContent=b.disabled?'不可用':index===18?(frac(pos)===null?'叶片 —':'叶片 '+Math.round(pos)+'%'):Number.isFinite(pos)?'开 '+Math.round(pos)+'%':({open:'已开',closed:'已关',opening:'正打开',closing:'正关闭'})[s.state]
  }
  by('lampInfo').lastElementChild.textContent=missing===linked.length?'未知':n+' 路亮'
  by('issues').textContent=missing===1?linked.find(l=>!['on','off'].includes(state[l.i]?.state)).name.replace('*','')+'不可用':missing?missing+' 路不可用':''
  const sc=state[19],p=sc?.attributes?.current_position
  study.disabled=!['opening','closing','open','closed'].includes(sc?.state)
  if(!study.disabled){
   const open=Number.isFinite(p)?Math.min(100,Math.max(0,p))/100:sc.state==='open'?1:0
   studyFolds.forEach(([o,x,end])=>o.position.x=x+(end-x)*open*.88)
  }
  lights()
  by('state').textContent=!linked.length?'编辑卡片 · 一键匹配设备':(missing===linked.length?'状态未知':n+' 路亮起')+' · '+(linked.length-missing)+'/'+linked.length+' 可用'
  notice=pending.size?'等待设备回报':linked.length&&missing===linked.length?'暂时无法读取灯光状态':''
  hint()
 }
 function resize(){
  if(disposed)return
  workspace.resize()
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return
  if((quickOpen||infoOpen)&&!by('openQuick').getBoundingClientRect().width)openInfo(false)
  if(!floor&&(theta===0||theta===pi/2))theta=w/h>1.02?pi/2:0
  R.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt((smallGPU?1740000:3250000)/(w*h))))
  R.setSize(w,h);hint();redraw()
 }
 const observer=new ResizeObserver(resize)
 el.addEventListener('webglcontextlost',e=>{e.preventDefault();bad=true;hint()})
 el.addEventListener('webglcontextrestored',()=>{bad=false;R.shadowMap.needsUpdate=true;resize()})
 layout=createLayout(root,by,shell,prefs,save,closeOthers,redraw,workspace)
 for(const l of floorCircuits[1])gauge[l.i].hidden=true
 workspace.resize();resetView();resize();observer.observe(stage);observer.observe(shell)
 return {set,weather,hosts,life,reports,routines,care,bell,message,dispose(){
  bell.dispose()
  disposed=true;reports.stop();routines.dispose();care.dispose();layout.dispose();weatherLayer.dispose()
  if(timer)clearInterval(timer);observer.disconnect();cancelAnimationFrame(frame);pts.clear()
  const all=new Set()
  for(const scene of [...floors.filter(Boolean).map(f=>f.scene)])scene.traverse(o=>{
   if(o.geometry)all.add(o.geometry)
   if(o.material){all.add(o.material);for(const v of Object.values(o.material))if(v?.isTexture)all.add(v)}
  })
  all.forEach(o=>o.dispose());sun.shadow.dispose();R.dispose();R.forceContextLoss()
 }}
}
class OpenHomeScene extends HTMLElement {
 constructor(){super();this.attachShadow({mode:'open'});this.pending=new Map();this.ids=[];this.epoch=0}
 setConfig(cfg){
  resolveCircuits(cfg)
  if(this.view||this.failed)this.disconnectedCallback()
  this.cfg=cfg
  if(this.isConnected)this.start()
 }
 getCardSize(){return 12}
 set hass(value){
  const h=Object.create(value)
  const callService=(domain,service,args,target)=>{
   const id=target?.entity_id??args?.entity_id
   const targets=[id].flat()
   const mapped=targets.length>0&&targets.every(k=>typeof k==='string'&&this.ids.includes(k))
   const allowed=Array.isArray(this.cfg?.appliance_allowlist)&&targets.length>0&&targets.every(k=>typeof k==='string'&&this.cfg.appliance_allowlist.includes(k))
   if(this.cfg?.enable_control!==true||(!mapped&&(!allowed||this.cfg?.enable_appliances!==true))){
    this.view?.message('仅查看 · 请检查控制授权')
    return Promise.reject(Error('read only'))
   }
   return value.callService(domain,service,args,target)
  }
  Object.defineProperty(h,'callService',{value:callService})
  if(value.callWS)Object.defineProperty(h,'callWS',{value:value.callWS.bind(value)})
  this.h=h;if(!this.view&&this.isConnected)this.start();this.refresh()}
 connectedCallback(){this.start()}
 disconnectedCallback(){
  this.epoch++;if(this.statsTimer)clearInterval(this.statsTimer)
  if(this.onVisible)document.removeEventListener('visibilitychange',this.onVisible)
  this.onVisible=null
  this.core=null;this.statsTimer=null;this.statsEpoch=0;this.view?.dispose();this.view=null
  for(const p of this.pending.values())clearTimeout(p.timer)
  this.pending.clear();this.atHome=null;this.ids=[];this.signature='';this.lastWeather='';this.lastHosts='';this.failed=false;this.shadowRoot.replaceChildren()
 }
 async start(){
  if(this.view||!this.h||!this.cfg||this.failed)return
  const epoch=++this.epoch
  try{
   this.view=createView(this.shadowRoot,(i,a,v)=>this.request(i,a,v),i=>this.detail(i),()=>({h:this.h,weather:this.weatherId,watts:this.atHome?.ids.watts,ids:this.ids,pending:this.pending,refresh:()=>this.refresh(true),cfg:this.cfg,index:this.atHome}))
   this.shadowRoot.getElementById('homeName').textContent=(this.cfg.title||'我的家')+(this.cfg.enable_control===true?'':' · 只读')
   this.refresh()
   if(epoch!==this.epoch)return
   this.ids=resolveCircuits(this.cfg);this.refresh(true)
   if(typeof setInterval==='function'&&this.h.user?.is_admin&&this.h.config?.components?.includes('hassio')){
    this.pollCore(epoch)
    this.onVisible=()=>{if(!document.hidden&&(!this.core||Date.now()-this.core.at>=60000))this.pollCore(epoch)}
    document.addEventListener('visibilitychange',this.onVisible)
    this.statsTimer=setInterval(()=>this.pollCore(epoch),60000)
   }
  }catch{
   if(epoch!==this.epoch)return
   if(this.view)this.view.message('设备映射无效，请检查编号、实体域和重复绑定')
   else{this.failed=true;this.shadowRoot.textContent='三维显示初始化失败，请使用支持 WebGL 的浏览器或切换到逐路控制。'}
  }
 }
 async pollCore(epoch){
  if(this.epoch!==epoch||this.statsEpoch===epoch)return
  this.statsEpoch=epoch
  let reading=null
  try{
   if(!document.hidden&&this.h?.user?.is_admin&&this.h.connected!==false&&this.h.connection?.connected!==false){
    const data=await this.h.callWS({type:'supervisor/api',method:'GET',endpoint:'/core/stats'})
    if(frac(data?.cpu_percent)!==null&&frac(data?.memory_percent)!==null)
     reading={at:Date.now(),rows:[['CPU',data.cpu_percent],['内存',data.memory_percent]]}
   }
  }catch{}
  if(this.epoch!==epoch)return
  this.statsEpoch=0;this.core=reading;this.refresh()
 }
 detail(i){
  const entityId=i==='weather'?this.weatherId:i==='watts'?this.atHome?.ids.watts:i>=18&&i<=20?this.ids[i]:null
  if(entityId&&this.h.states[entityId])this.dispatchEvent(new CustomEvent('hass-more-info',{bubbles:true,composed:true,detail:{entityId}}))
 }
 refresh(force=false){
  if(!this.view||!this.h)return
  const offline=this.h.connected===false||this.h.connection?.connected===false
  if(!this.weatherId||!this.h.states[this.weatherId])this.weatherId=Object.keys(this.h.states).find(id=>id.startsWith('weather.'))
  const w=offline?null:this.h.states[this.weatherId],a=w?.attributes
  const weather=[w?.state,a?.temperature,a?.temperature_unit,a?.humidity,this.h.states['sun.sun']?.state,a?.wind_speed]
  if(offline||(this.core&&Date.now()-this.core.at>100000))this.core=null
  const hosts=readStats(this.h,this.cfg,offline,this.core)
  if(this.lastHosts!==JSON.stringify(hosts)){this.lastHosts=JSON.stringify(hosts);this.view.hosts(hosts)}
  if(this.lastWeather!==JSON.stringify(weather)){this.lastWeather=JSON.stringify(weather);this.view.weather(weather)}
  const m=this.atHome
  if(!m||m.devices!==this.h.devices||m.entities!==this.h.entities||m.options!==this.cfg?.appliances||force)
   this.atHome=applianceIndex(this.h,this.cfg)
  const state=this.ids.map(id=>offline||!id?null:this.h.states[id])
  for(const [i,p] of this.pending)if(offline||p.ack?.(state[i])||(i>=50&&p.id!==this.atHome.ids['zone'+(i-50)])){
   clearTimeout(p.timer);this.pending.delete(i)
  }
  this.view.routines.update()
  this.view.care.sync()
  this.view.bell.sync()
  this.view.reports.sync(offline)
  this.view.life.refresh(lifeSnapshot(this.h,this.atHome,offline,this.pending))
  const signature=JSON.stringify([state.map((s,i)=>i>=40?[s?.state,s?.attributes]:[18,19].includes(i)?[s?.state,s?.attributes?.current_position,s?.attributes?.supported_features]:s?.state),[...this.pending.keys()]])
  if(!force&&signature===this.signature)return
  this.signature=signature;this.view.set(state,this.pending)
 }
 async request(i,action,value){
  if(!this.view||!Number.isInteger(i)||this.h.connected===false||this.h.connection?.connected===false)return
  const audio=i>=50&&i<50+soundRooms.length
  const id=audio?this.atHome?.ids['zone'+(i-50)]:this.ids[i],prev=this.pending.get(i)
  if(!id||(prev&&!((i===18||i===19)&&action==='stop'&&prev.action!=='stop')))return
  if(audio&&(!id.startsWith('media_player.')||applianceIndex(this.h,this.cfg).ids['zone'+(i-50)]!==id))return
  const spec=audio?playerCommand(action,value,playerInfo(this.h.states[id])):command(i,action,value,this.h.states[id])
  if(!spec)return
  if(i===18&&action==='stop')this.view.routines.cancel()
  if(prev)clearTimeout(prev.timer)
  const [service,args,ack]=spec
  const p={id,action,ack};this.pending.set(i,p)
  const done=msg=>{
   if(this.pending.get(i)!==p)return
   clearTimeout(p.timer);this.pending.delete(i);this.refresh(true)
   if(msg){this.view?.message(msg);if(audio)this.view?.life.failure(i,msg)}
  }
  p.timer=setTimeout(()=>done('未收到设备回报，请检查设备状态'),(i===18||i===19)?22000:10000)
  this.refresh(true)
  try{
   await this.h.callService(id.split('.')[0],service,{entity_id:id,...args})
   if(!ack&&this.pending.get(i)===p){
    clearTimeout(p.timer);p.timer=setTimeout(()=>done(),600)
   }
  }catch{done('操作失败，请检查 HA 权限或连接')}
 }
}
/* 配置 */
customElements.define('openhome-scene',OpenHomeScene)
})()
