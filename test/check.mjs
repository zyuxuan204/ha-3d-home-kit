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
vm.runInNewContext(bundle,{HTMLElement:class{attachShadow(){}},customElements:{get(){},define(k,c){Card=c}}})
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
