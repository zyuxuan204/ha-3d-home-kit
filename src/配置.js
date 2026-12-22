// 只读取 HA 提供给当前用户的状态，不向设备发指令。
const setupSlots=[
 ...lampCatalog.map(l=>({...l,domains:['light','switch']})),
 {i:18,name:'客厅梦幻帘',room:'客厅',domains:['cover']},
 {i:19,name:'书房窗帘',room:'书房',domains:['cover']},
 ...acRooms.map((room,j)=>({i:40+j,name:room+'空调',room,domains:['climate']}))
]
const setupNormalize=s=>s.normalize('NFKC').replace(/[\s·_-]/g,'').toLowerCase()
function choicesFor(h){
 if(h?.connected===false||h?.connection?.connected===false)return []
 return Object.entries(h?.states||{}).flatMap(([id,s])=>{
  if(!/^(light|switch|climate|cover)[.][a-z0-9_]+$/.test(id))return []
  const e=h.entities?.[id],dev=h.devices?.[e?.device_id]
  const area=h.areas?.[e?.area_id||dev?.area_id]?.name||''
  const name=s.attributes?.friendly_name||id
  const domain=id.split('.')[0]
  const ok=domain==='cover'?validCover(s):domain==='climate'?validState(s):validLamp(s)
  return [{id,name,area,domain,ok}]
 }).sort((a,b)=>a.name.localeCompare(b.name,'zh'))
}
function setupPlan(items,bindings={}){
 const result={...bindings},busy=new Set(Object.values(bindings)),hits=new Map(),count=new Map()
 for(const slot of setupSlots){
  if(slot.i===18||result[slot.i])continue
  const room=setupNormalize(slot.room)
  const names=[slot.name,slot.short,slot.key].filter(Boolean).map(setupNormalize)
  const wanted=new Set(names.map(n=>n.startsWith(room)?n:room+n))
  const candidates=items.filter(e=>{
   if(!slot.domains.includes(e.domain)||e.area&&setupNormalize(e.area)!==room)return false
   const n=setupNormalize(e.name)
   return wanted.has(n)||n.length>=4&&[slot.name,slot.short].filter(Boolean).map(setupNormalize).includes(n)||!!e.area&&wanted.has(room+n)
  })
  for(const {id} of candidates)count.set(id,(count.get(id)||0)+1)
  hits.set(slot.i,candidates)
 }
 for(const [i,c] of hits)if(c.length===1&&c[0].ok&&!busy.has(c[0].id)&&count.get(c[0].id)===1)result[i]=c[0].id
 return result
}
class OpenHomeEditor extends HTMLElement{
 constructor(){super();this.attachShadow({mode:'open'});this.tab='一楼';this.note=''}
 setConfig(c){resolveCircuits(c);this.cfg=c;this.render()}
 set hass(h){
  const changed=this.h?.connected!==h.connected||this.h?.states!==h.states||this.h?.entities!==h.entities
  this.h=h
  if(changed&&!this.shadowRoot.activeElement)this.render()
 }
 update(bindings,enable=false){
  const cfg={...this.cfg,bindings,enable_control:enable,enable_appliances:false}
  resolveCircuits(cfg)
  this.cfg=cfg
  this.render()
  this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:cfg},bubbles:true,composed:true}))
 }
 render(){
  if(!this.cfg||!this.h)return
  const items=choicesFor(this.h),b=this.cfg.bindings||{},root=this.shadowRoot
  const tabs=['一楼','二楼','其他','已绑定']
  const group=i=>i<20||i===40||i===41?'一楼':i>=31&&i<=36||i===39||i===44?'其他':'二楼'
  root.innerHTML=`<style>
  :host{display:block;color:var(--primary-text-color,#20344a);font:14px/1.5 system-ui}
  header{padding:18px;border-radius:18px;background:linear-gradient(125deg,#152944,#275763);color:white}
  strong{font-size:19px}p{margin:6px 0 12px}button,select{cursor:pointer;border:none;font:inherit;border-radius:10px;padding:9px 10px}
  button{background:#bdf5e5;color:#153845;font-weight:600}button:disabled{opacity:.5}nav{display:flex;gap:4px;margin:12px 0;flex-wrap:wrap}
  nav button,select{background:var(--secondary-background-color,#edf2f7);color:inherit}button[aria-pressed=true]{background:#226c70;color:white}
  label{display:grid;gap:3px;padding:7px 0}select{max-width:100%;width:100%;min-width:0}small{opacity:.8}
  footer{border-top:1px solid #8997aa66;margin-top:10px;padding:10px 0}footer label{display:block}
  </style><header><strong>三维住宅 · 设备配置</strong><p></p><button>一键匹配设备</button></header><p role="status"></p><nav></nav><section></section><footer><label><input type="checkbox"> 我已核对全部绑定，允许控制这些设备</label><small>更换绑定会恢复只读并关闭额外家电控制。保存后生效。其他品牌需先接入 HA。</small></footer>`
  const q=s=>root.querySelector(s)
  q('header p').textContent='已绑定 '+Object.keys(b).length+' 个点位 · 可选 '+items.length+' 个实体'
  q('header button').onclick=()=>{
   const next=setupPlan(choicesFor(this.h),b)
   this.note='新增 '+(Object.keys(next).length-Object.keys(b).length)+' 项。仅精确匹配，重名、离线、梦幻帘和未识别项请手选。'
   this.tab='已绑定';this.update(next)
  }
  q('[role=status]').textContent=this.note||'保留已有绑定。先查看匹配结果，再决定是否允许控制。'
  for(const tab of tabs){
   const btn=document.createElement('button');btn.textContent=tab
   btn.setAttribute('aria-pressed',String(this.tab===tab))
   btn.onclick=()=>{this.tab=tab;this.render()};q('nav').append(btn)
  }
  for(const slot of setupSlots){
   const i=slot.i
   if(this.tab==='已绑定'?!b[i]:group(i)!==this.tab)continue
   const label=document.createElement('label'),sel=document.createElement('select')
   label.append(slot.name,sel);sel.setAttribute('aria-label',slot.name)
   sel.add(new Option('暂不绑定',''))
   for(const e of items.filter(e=>slot.domains.includes(e.domain))){
    const o=new Option((e.ok?'':'[不可用] ')+e.name+' · '+e.id,e.id)
    o.disabled=e.id!==b[i]&&(!e.ok||Object.values(b).includes(e.id));sel.add(o)
   }
   if(b[i]&&!items.some(e=>e.id===b[i]))sel.add(new Option('未找到 · '+b[i],b[i]))
   sel.value=b[i]||''
   sel.onchange=()=>{
    const next={...b};if(sel.value)next[i]=sel.value;else delete next[i]
    this.note='已调整，恢复只读。请核对后保存。';this.update(next)
   }
   if(i===18){const note=document.createElement('small');note.textContent='仅限位置代表叶片角度的电机。0% 透光，100% 遮挡。';label.append(note)}
   q('section').append(label)
  }
  if(!q('section').children.length)q('section').textContent='尚无匹配。按楼层手选，或先在 HA 设置房间和设备名称。'
  const box=q('input');box.checked=this.cfg.enable_control===true
  box.disabled=!box.checked&&(!Object.keys(b).length||Object.values(b).some(id=>!items.some(e=>e.id===id&&e.ok)))
  box.onchange=()=>{this.note=box.checked?'允许控制所列设备，含相关快捷动作。':'已恢复只读。';this.update(b,box.checked)}
 }
}
customElements.define('openhome-scene-editor',OpenHomeEditor)
OpenHomeScene.getConfigElement=()=>document.createElement('openhome-scene-editor')
OpenHomeScene.getStubConfig=()=>({title:'我的家',enable_control:false,enable_appliances:false,bindings:{}})
if(typeof window!=='undefined'){
 window.customCards=window.customCards||[]
 window.customCards.push({type:'openhome-scene',name:'三维住宅 · 3D Home Kit',description:'两层交互样板间，按房间匹配灯光、窗帘与空调',preview:false})
}
