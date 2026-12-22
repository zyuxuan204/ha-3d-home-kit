export function demoLife(h){
 h.entities={};h.devices={}
 function add(id,device,title,sub,state,extra){
  h.devices[device]={name_by_user:title}
  h.entities[id]={device_id:device,entity_id:id,platform:'xiaomi_home'}
  h.states[id]={state,attributes:{friendly_name:title+' '+sub,...extra}}
 }
 ;['客厅','书房','主卧'].forEach((room,k)=>add('media_player.zone'+k,'speaker'+k,room+'音响','播放控制',['playing','idle','paused'][k],{supported_features:16384+1+4+8+16+32,volume_level:[.22,.15,.12][k],is_volume_muted:false}))
 add('sensor.power','socket','3D打印机','功耗参数 电功率','72.3',{device_class:'power',unit_of_measurement:'W'})
 add('switch.outlet','socket','3D打印机','插座开关','on',{})
 add('sensor.energy','socket','3D打印机','耗电量','5.1',{unit_of_measurement:'kWh'})
 ;['耗材箱','机箱'].forEach((n,k)=>{
  add('sensor.t'+k,'box'+k,n,'温湿度传感器 温度',k?'21.2':'68',{unit_of_measurement:k?'°C':'°F'})
  add('sensor.h'+k,'box'+k,n,'温湿度传感器 相对湿度',k?'45':'13',{unit_of_measurement:'%'})
  add('sensor.b'+k,'box'+k,n,'电池 电池电量',k?'78':'100',{device_class:'battery',unit_of_measurement:'%'})
 })
 add('sensor.remote','key','小米无线开关（蓝牙版）','电池 电池电量','18',{unit_of_measurement:'%'})
 add('sensor.blanket_a','blanket','米家智能温控水暖毯','* 自定义 A区当前温度','22',{unit_of_measurement:'°C'})
 add('sensor.blanket_b','blanket','米家智能温控水暖毯','* 自定义 B区当前温度','21',{unit_of_measurement:'°C'})
 add('sensor.blanket_set','blanket','米家智能温控水暖毯','* 自定义 A/B区目标温度','48',{unit_of_measurement:'°C'})
 add('sensor.water','blanket','米家智能温控水暖毯','电热毯 水量档位','高',{})
 add('sensor.rice','cooker','米家智能微压IH电饭煲3L','电饭煲 工作状态','unavailable',{})
 add('sensor.pet','pet','智能喂食器SOLO','宠物喂食机 余粮状态','余粮充足',{})
 add('sensor.feeder','pet','智能喂食器SOLO','宠物喂食机 设备状态','在线',{})
 add('sensor.pet_fault','pet','智能喂食器SOLO','宠物喂食机 故障','null',{})
 add('notify.feed','pet','智能喂食器SOLO','宠物喂食机 喂食机出粮','unknown',{'action params':'[出粮量(int)]'})
 h.devices.pet.model='petkit.feeder.p570'
 const title='米家智能温控水暖毯'
 add('sensor.heat_fault','blanket',title,'电热毯 故障','OK/Ok',{})
 add('switch.guard','blanket',title,'* 更新 防烫伤保护','on',{})
 add('number.timer','blanket',title,'* 自定义 定时关机','2',{min:0,max:12,step:1,unit_of_measurement:'h'})
 add('climate.heat','blanket',title,'电热毯','off',{hvac_modes:['heat','off'],min_temp:25,max_temp:55,target_temp_step:1,preset_mode:'普通',temperature:32,supported_features:401})
 h.devices.blanket.model='qushui.blanket.mj1'
}
