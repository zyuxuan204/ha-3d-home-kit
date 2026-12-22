import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8')
const cfg=vm.runInNewContext(read('src/设备.js')+';({resolveCircuits,command,lampCatalog})')
const ids=cfg.resolveCircuits({bindings:{0:'switch.test',37:'light.a',38:'light.b',41:'climate.room'}})
assert.equal(ids[37],'light.a')
assert.equal(ids[1],null)
for(const bindings of [{10:'switch.a'},{0:'switch.a',1:'switch.a'},{0:'cover.a'},{18:'light.a'},{1:'script.a'},{2:'switch.bad id'}])assert.throws(()=>cfg.resolveCircuits({bindings}))
assert.equal(cfg.command(37,'lamp',true,{state:'off'})[0],'turn_on')
assert.equal(cfg.command(37,'lamp',true,{state:'unavailable'}),undefined)
assert.equal(new Set(cfg.lampCatalog.map(x=>x.i)).size,cfg.lampCatalog.length)
const bundle=read('dist/openhome-scene.js')
assert(!bundle.includes('lovelace/config'))
let Card
vm.runInNewContext(bundle,{HTMLElement:class{attachShadow(){}},customElements:{get(){},define(k,c){if(k==='openhome-scene')Card=c}}})
let hits=0
const app=new Card()
app.refresh=()=>{}
app.setConfig({bindings:{0:'light.test'}})
app.hass={states:{},callService(){hits++}}
app.ids=ids
await assert.rejects(app.h.callService('switch','turn_on',{entity_id:'switch.test'}))
app.cfg.enable_control=true
await assert.rejects(app.h.callService('switch','turn_on',{entity_id:'switch.other'}))
app.h.callService('switch','turn_on',{entity_id:'switch.test'})
assert.equal(hits,1)
console.log('PASS · mapping, rejection, read-only and explicit control')

app.cfg.enable_appliances=true
await assert.rejects(app.h.callService('switch','turn_on',{entity_id:'switch.other'}))
app.cfg.appliance_allowlist=['switch.other']
app.h.callService('switch','turn_on',{entity_id:'switch.other'})
assert.equal(hits,2)
await assert.rejects(app.h.callService('switch','turn_on',{entity_id:[]}))

const setup=vm.runInNewContext(read('src/设备.js')+';class OpenHomeScene{};'+read('src/配置.js')+';({setupPlan,choicesFor,OpenHomeScene})',{HTMLElement:class{},customElements:{define(){}}})
assert.equal(setup.OpenHomeScene.getStubConfig().enable_control,false)
const demo=(name,state='off')=>({state,attributes:{friendly_name:name}})
const h={states:{'light.a':demo('灯带'),'switch.b':demo('客厅筒灯'),'light.c':demo('客厅筒灯'),'light.d':demo('餐桌吊灯','unavailable'),'cover.a':demo('客厅梦幻帘','open'),'climate.b':demo('主卧空调'),'light.f':demo('书房灯带')},entities:{'light.a':{device_id:'abc'},'light.f':{area_id:'r'}},devices:{abc:{area_id:'r'}},areas:{r:{name:'客厅'}}}
const plan=setup.setupPlan(setup.choicesFor(h))
assert.deepEqual({...plan},{0:'light.a',42:'climate.b'})
assert.equal(setup.setupPlan(setup.choicesFor(h),{0:'light.manual'})[0],'light.manual')
assert.equal(setup.setupPlan(setup.choicesFor(h),{3:'light.a'})[0],undefined)
assert.equal(read('dist/ha-3d-home-kit.js'),bundle)
assert(!read('打开样板间.html').includes('import {demoLife}'))
console.log('PASS · duplicate, area, offline, cover, manual overrides, packaged demo')

assert.equal(setup.setupPlan(setup.choicesFor({states:{'light.d':demo('餐桌吊灯')}}))[1],'light.d')
assert.equal(setup.choicesFor({...h,connected:false}).length,0)
