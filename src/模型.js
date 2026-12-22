const T=THREE,ortho=new T.OrthographicCamera(-8,8,8,-8,.1,100),R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:false}),pi=Math.PI
let S=new T.Scene()
let eye=new T.PerspectiveCamera(64,1,.035,46),C=ortho,inside=false;stage.prepend(R.domElement);R.setPixelRatio(1);R.outputColorSpace=T.SRGBColorSpace;R.shadowMap.enabled=true;R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;R.shadowMap.type=T.VSMShadowMap
S.add(new T.HemisphereLight(0xfff8ef,0xe8c6a2,1.51))
let sun=new T.DirectionalLight(0xfff6e9,.81);sun.position.set(5,14,6);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:34});sun.shadow.mapSize.setScalar(smallGPU?1024:2048);sun.shadow.normalBias=.012;sun.shadow.bias=-.00025;sun.shadow.radius=8;sun.shadow.blurSamples=8;S.add(sun)
const ivory=0xfff6e7,wall=0xeaddca,cab=0xb5a394,oak=0xab7952,dark=0x332c29,wood=0x79523a,stone=0xe3d8c9,glass=0x526061,linen=0xe5d9ca,lit=new T.MeshBasicMaterial({color:0xfff6cf}),mats=new Map(),cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,32),sphere=new T.SphereGeometry(1,24,16)
function mesh(geo,x,y,z,w,h,d,c,parent=S){if(!mats.has(c))mats.set(c,c.isMaterial?c:new T.MeshStandardMaterial({color:c,roughness:.82}));let o=new T.Mesh(geo,mats.get(c));o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=c!==lit;o.receiveShadow=true;parent.add(o);return o}
function B(x,y,z,w,h,d,c,p){return mesh(cube,x,y,z,w,h,d,c,p)}
function D(x,y,z,r,h,c){return mesh(cyl,x,y,z,r,h,r,c)}
function E(x,y,z,w,h,d,c){return mesh(sphere,x,y,z,w,h,d,c)}

const lamps=[],floorCircuits=[[],[]]
for(const {i,name,room} of lampCatalog){
 const level=i<18?0:['主卧','次卧','浴室','楼梯厅'].includes(room)?1:null
 if(level===null)continue
 lamps[i]={name,i,level,bulb:new T.MeshBasicMaterial({color:0xfff3c6}),lights:[],effects:[],targets:[],on:true}
 floorCircuits[level].push(lamps[i])
}
let floor=0,modeled=floorCircuits[0]
function bind(i,o){if(o.isLight)lamps[i].lights.push([o,o.intensity]);else if(o.material===lamps[i].bulb){o.castShadow=false;o.userData.circuit=i;lamps[i].targets.push(o)}else lamps[i].effects.push(o);return o}
function source(i,x,y,z,intensity,r=3.1){let p=new T.PointLight([1,12,13].includes(i)?0xffddac:0xffbe73,intensity,r,2);p.position.set(x,y,z);S.add(p);return bind(i,p)}
function pool(i,x,z,w,d,y,v){return bind(i,halo(x,z,w,d,y,'#ffca7b',v))}
function dot(i,x,y,z){let m=D(x,y,z,.049,.019,dark);m.castShadow=false;bind(i,D(x,y-.011,z,.031,.007,lamps[i].bulb))}
function plant(x,z){D(x,.25,z,.26,.5,ivory);D(x,.51,z,.23,.03,wood);for(let i=0;i<10;i++){let a=i*2.4,h=.65+i*.055;let o=E(x+.22*Math.sin(a),h,z+.22*Math.cos(a),.105,.4,.05,[0x334a2f,0x536a3c,0x65783a][i%3]);o.rotation.order='YXZ';o.rotation.y=a;o.rotation.x=.69}}
function surface(draw,w=512,h=512){const a=document.createElement('canvas');a.width=w;a.height=h;draw(a.getContext('2d'),w,h);let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
function grain(bg,ink){return new T.MeshStandardMaterial({roughness:.56,map:surface((g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=ink;for(let i=0;i<620;i++){let y=rand()*h;g.lineWidth=rand()*1.9;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(135,y+rand()*11,385,y-rand()*9,w,y);g.stroke()}})})}
function roundBox(x,y,z,w,h,d,r,c){let seg=c===leather||c===0xbfa88e||c===0xd9c9b3||c===0xc49757||c===0xf4ead6?40:8;let geo=new T.BoxGeometry(w,h,d,seg,seg,seg),p=geo.attributes.position,n=geo.attributes.normal,b=new T.Vector3(w/2-r,h/2-r,d/2-r),lo=b.clone().negate(),v=new T.Vector3(),q=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);q.copy(v).clamp(lo,b);v.sub(q).normalize();n.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(r).add(q);p.setXYZ(i,v.x,v.y,v.z)}return mesh(geo,x,y,z,1,1,1,c)}
function halo(x,z,w,d,y,color,strength){let m=surface((g,w,h)=>{let f=g.createRadialGradient(64,64,0,64,64,64);f.addColorStop(0,color);f.addColorStop(1,'#ffb34a00');g.fillStyle=f;g.fillRect(0,0,w,h)},128,128);let o=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:m,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:strength}));o.position.set(x,y,z);o.rotation.x=-pi/2;S.add(o);return o}
