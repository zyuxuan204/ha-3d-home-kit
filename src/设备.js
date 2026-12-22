// 编号只在此卡片内部使用。10 已退役，18/19 是窗帘，20 仅开放通道灯详情。
// 灯具编号独立于 HA 的设备名。
const lampCatalog=[
 // 编号、来源房间、来源名称、按钮名称、图标、可选的简短常用名称
 [0,'客厅','灯带','客厅环形灯带','strip','客厅灯带'],
 [2,'客厅','筒灯','客厅筒灯','down'],
 [4,'客厅','轨道灯1','轨道灯 1 · 沙发正上方','track','沙发轨道'],
 [5,'客厅','轨道灯2','轨道灯 2 · 电视侧','track','电视轨道'],
 [3,'客厅','背景墙','电视背景墙灯','tv','电视墙灯'],
 [6,'客厅','落地灯','窗边落地灯','floor','落地灯'],
 [1,'客厅','吊灯','餐桌吊灯','pendant'],
 [7,'餐厅','餐边柜','餐边柜灯','cabinet'],
 [9,'餐厅','筒灯','餐厅筒灯','down'],
 [8,'餐厅','楼梯灯','楼梯踏步灯','stairs','楼梯灯'],
 [14,'书房','灯带','书房灯带','strip'],
 [15,'书房','轨道灯1','书房轨道灯 1 · 书桌上方','track','书桌轨道'],
 [16,'书房','轨道灯2','书房轨道灯 2 · 靠柜侧','track','靠柜轨道'],
 [17,'书房','橱柜灯','书房橱柜灯','cabinet','书房柜灯'],
 [11,'一楼厕所','灯带','卫生间灯带','strip','卫浴灯带'],
 [12,'一楼厕所','筒灯','卫生间筒灯 1','down','卫浴筒灯1'],
 [13,'一楼厕所','筒灯 2','卫生间筒灯 2','down','卫浴筒灯2'],
 [21,'主卧','背景灯','主卧背景灯','wall'],
 [22,'主卧','灯带','主卧灯带','strip'],
 [23,'主卧','筒灯','主卧筒灯','down'],
 [24,'次卧','次卧床头','次卧床头灯','wall'],
 [25,'次卧','灯带','次卧灯带','strip'],
 [26,'次卧','四桶','次卧四联筒灯','quad','次卧四联'],
 [27,'次卧','筒灯','次卧筒灯 1','down','次卧筒灯1'],
 [28,'次卧','筒灯 2','次卧筒灯 2','down','次卧筒灯2'],
 [29,'浴室','灯带','浴室灯带','strip'],
 [30,'浴室','筒灯','浴室筒灯','down'],
 [31,'阁楼','灯带','阁楼灯带 1','strip','阁楼灯带1'],
 [32,'阁楼','柜灯','阁楼柜灯','cabinet'],
 [33,'阁楼','右轨道灯','阁楼右轨道灯','track','阁楼右轨'],
 [34,'阁楼','左轨道灯','阁楼左轨道灯','track','阁楼左轨'],
 [35,'阁楼','灯带 2','阁楼灯带 2','strip','阁楼灯带2'],
 [36,'阁楼','灯带 3','阁楼灯带 3','strip','阁楼灯带3'],
 [37,'楼梯厅','楼梯吊灯','楼梯吊灯','drop'],
 [38,'楼梯厅','走廊灯','二楼走廊灯','down'],
 [39,'露台','露台灯','露台灯','wall']
].map(([i,source,key,name,icon,short=name])=>({
 i,source,key,name,icon,short,room:i===1?'餐厅':source==='一楼厕所'?'一楼卫浴':source==='楼梯厅'?'楼梯厅':source
}))
const lampById=new Map(lampCatalog.map(l=>[l.i,l]))
const acRooms=['餐厅','书房','主卧','次卧','阁楼']
const hvacLabels={off:'关机',heat:'制热',cool:'制冷',dry:'除湿',fan_only:'送风',heat_cool:'冷暖',auto:'自动'}
const fanLabels={low:'低风',medium:'中风',high:'高风',auto:'自动',silent:'静音',turbo:'强风'}
const validState=s=>typeof s?.state==='string'&&!['unknown','unavailable',''].includes(s.state)
const validLamp=s=>s?.state==='on'||s?.state==='off'
const validCover=s=>['open','closed','opening','closing'].includes(s?.state)
const capable=(s,bit)=>validCover(s)&&!!(s.attributes?.supported_features&bit)
const frac=n=>Number.isFinite(n)&&n>=0&&n<=100?n:null
const acList=(a,name)=>Array.isArray(a?.[name])?a[name].filter(v=>typeof v==='string'&&v):[]
function acTemp(a,dir){
 const step=a?.target_temp_step??1
 if(!Number.isFinite(a?.temperature)||!Number.isFinite(a?.min_temp)||!Number.isFinite(a?.max_temp)||!Number.isFinite(step)||step<=0||Math.abs(dir)!==1)return
 const t=Number((a.temperature+dir*step).toFixed(2))
 if(t>=a.min_temp&&t<=a.max_temp&&(a.supported_features&1))return t
}
function resolveCircuits(cfg){
 const ids=Array(40+acRooms.length).fill(null)
 for(const [k,id] of Object.entries(cfg.bindings||{})){
  const i=Number(k)
  const domains=lampById.has(i)?['switch','light']:[18,19].includes(i)?['cover']:i>=40&&i<ids.length?['climate']:[]
  if(String(i)!==k||!Number.isInteger(i)||typeof id!=='string'||!/^[a-z_]+[.][a-z0-9_]+$/.test(id)||!domains.includes(id.split('.')[0])||ids.includes(id))throw Error('mapping')
  ids[i]=id
 }
 return ids
}
// 只接受当前实体声明支持的动作与取值，拒绝外部传入服务名、实体或额外参数。
function command(i,action,value,s){
 if(lampById.has(i)&&action==='lamp'&&validLamp(s)&&typeof value==='boolean'){
  const target=value?'on':'off'
  if(s.state!==target)return ['turn_'+target,{},n=>n?.state===target]
 }
 if((i===18||i===19)&&validCover(s)){
  if(action==='position'&&capable(s,4)&&Number.isInteger(value)&&frac(value)!==null&&value!==s.attributes?.current_position)
   return ['set_cover_position',{position:value},n=>n?.attributes?.current_position===value]
  if(action==='open'&&capable(s,1))return ['open_cover',{},null]
  if(action==='stop'&&capable(s,8))return ['stop_cover',{},null]
  if(action==='close'&&capable(s,2))return ['close_cover',{},null]
 }
 if(i>=40&&i<40+acRooms.length&&validState(s)){
  const a=s.attributes
  if(action==='mode'&&value!==s.state&&Object.hasOwn(hvacLabels,value)&&acList(a,'hvac_modes').includes(value))
   return ['set_hvac_mode',{hvac_mode:value},n=>n?.state===value]
  if(s.state==='off')return
  if(action==='fan'&&(a.supported_features&8)&&value!==a.fan_mode&&acList(a,'fan_modes').includes(value))
   return ['set_fan_mode',{fan_mode:value},n=>n?.attributes?.fan_mode===value]
  if(action==='temp'&&Number.isFinite(value)&&[acTemp(a,-1),acTemp(a,1)].includes(value))
   return ['set_temperature',{temperature:value},n=>n?.attributes?.temperature===value]
 }
}
