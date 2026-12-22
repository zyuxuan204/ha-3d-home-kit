// 以已确认的写实版为唯一几何来源，不生成平面底图。
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {drawIcons} from './插画.mjs'
import {Script} from 'node:vm'
const file=p=>new URL(p,import.meta.url)
const read=p=>readFileSync(file(p),'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n')
function replace(s,a,b){
 if(s.split(a).length!==2)throw Error('来源变化，请核对 '+a)
 return s.replace(a,()=>b)
}
const model=read('模型.js')+'\n'+read('二楼.js')
let three=read('../node_modules/three/build/three.min.js')
three=three.slice(three.indexOf('function(t,e){'))
if(!three.startsWith('function(t,e){')||!three.includes('const e="160"'))throw Error('需使用本项目 three r160')
three=';void '+three.slice(0,three.indexOf('{"object"'))+'{e(scope.THREE={})}'+three.slice(three.indexOf('(this,(function(t)'))
let card=read('卡片.js')
for(const name of ['配置','天气','设备','灯控','侧栏','负载','家电读数','洗烘播报','家电','网页','温控与窗帘','快捷动作','家电控制'])card=replace(card,'/* '+name+' */',read(name+'.js'))
card=replace(card,'/* 模型 */',model)
card=replace(card,'/* 三维库 */',three)
card=replace(card,'/* 界面 */',JSON.stringify('<style>'+read('面板.css')+read('组件.css')+read('家电.css')+read('网页.css')+read('操作.css')+'</style>'+drawIcons(read('布局.html'))))
const bundle='/*'+read('../node_modules/three/LICENSE')+'*/\n'+card
new Script(bundle)
// 本地偏好仅限本卡片的这两个键。
const check=card.slice(card.indexOf('function createWeather')).replaceAll("localStorage.getItem('openhome.weather-background')","").replaceAll("localStorage.setItem('openhome.weather-background',enabled?'on':'off')","").replaceAll("localStorage.getItem('openhome.panel.v2')","").replaceAll("localStorage.setItem('openhome.panel.v2',JSON.stringify(prefs))","")
if(/\bfetch\(|\blocalStorage\b|https?:\/\/(?!www\.w3\.org|threejs.org|discourse.threejs.org)/.test(check))throw Error('禁止远程依赖')
mkdirSync(file('../dist/'),{recursive:true})
writeFileSync(file('../dist/openhome-scene.js'),bundle)
console.log('三维模型已打包',model.split('\n').length,'行',Buffer.byteLength(bundle),'字节')

writeFileSync(file('../dist/ha-3d-home-kit.js'),bundle)
const offline=read('../demo/index.html').replace('/card.js','./dist/ha-3d-home-kit.js')
 .replace("import {demoLife} from '/demo/devices.js'",()=>read('../demo/devices.js').replace('export function demoLife','function demoLife'))
writeFileSync(file('../打开样板间.html'),offline)
