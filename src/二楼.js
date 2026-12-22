// 虚构样板间。米制，X 向右、Y 向上、Z 向屏幕下方。两个楼层复用同一组家具函数。
const marks={},slats=[],studyFolds=[],gauze=new T.MeshStandardMaterial({color:0xfff8f2,transparent:true,side:T.DoubleSide})
let walls=[],seed=312
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const leather=0xcab696,timber=grain('#b78d66','#50321c0a')
const roomSets=[
 [['客厅',-2.3,2.75],['餐厅',2.15,2.65],['书房',-2.7,-1.25],['卫浴',2.85,-1.15]],
 [['主卧',-2,2.78],['次卧',2,2.78],['浴室',2.9,-1.45],['楼梯厅',-.6,-2.6]]
]
function shellRoom(){
 B(0,-.115,0,8.34,.22,7.24,dark)
 for(let k=0;k<24;k++)B(0,0,-3.45+k*.3,8.2,.025,.297,timber)
 for(const [x,z,w,d,nx,nz] of [[0,-3.6,8.4,.14,0,-1],[0,3.6,8.4,.14,0,1],[-4.12,0,.14,7.2,-1,0],[4.12,0,.14,7.2,1,0]]){
  const g=new T.Group();S.add(g);walls.push([g,nx,nz]);B(x,.98,z,w,1.96,d,wall,g)
 }
 for(const x of [-2.85,2.85])B(x,.55,-.65,2.46,1.1,.12,ivory)
 for(let k=0;k<9;k++)B(.65,.11+k*.1,-1-k*.268,1.2,.2,.26,ivory)
 B(1.5,.63,-2.2,.12,1.26,2.6,wall)
 B(2.81,.024,-2.12,2.48,.03,2.8,stone)
 B(2.85,.42,-3.22,2.18,.83,.54,cab);E(2.85,.87,-3.21,.39,.083,.22,ivory)
 B(2.85,1.38,-3.49,1.4,.81,.04,glass)
 D(3.55,.24,-1.4,.28,.45,ivory)
}
function chair(x,z){
 roundBox(x,.47,z,.52,.12,.54,.048,0xc6976b)
 B(x,.71,z+.25,.49,.44,.06,wood)
 for(const u of [-.2,.2])for(const v of [-.2,.2])B(x+u,.23,z+v,.048,.46,.048,wood)
}
function bed(x){
 B(x,.16,1.45,2.3,.32,2.65,wood)
 B(x,.59,.09,2.4,1.12,.14,leather)
 roundBox(x,.45,1.45,2.25,.29,2.6,.12,ivory)
 roundBox(x,.65,1.94,2.28,.19,1.69,.085,x<0?0x738877:0xba8e78)
 for(const u of [-1,1]){
  roundBox(x+u*.51,.697,.62,.88,.22,.58,.1,ivory)
  D(x+u*1.48,.23,.42,.26,.46,cab)
 }
}
function fixture(i,x,z,kind='spot',w=1,d=1){
 const y=1.67
 marks[i]=[x,y,z]
 const part=o=>bind(i,o)
 if(kind==='ring'){
  for(const s of [-1,1]){
   for(const [a,b,c,e] of [[x+s*w/2,z,.035,d],[x,z+s*d/2,w,.035]]){
    const strip=part(B(a,y,b,c,.035,e,lamps[i].bulb))
    strip.name='环形灯槽'
   }
  }
  marks[i]=[x+w/2,y,z+.18]
 }else if(kind==='drop'){
  D(x,1.98,z,.017,.66,wood);part(D(x,y,z,.225,.13,lamps[i].bulb));part(E(x,1.57,z,.108,.117,.108,lamps[i].bulb))
 }else if(kind==='rail'){
  B(x,y,z,w,.034,.04,dark)
  for(const dx of [-.37,0,.37])part(D(x+dx*w,y-.04,z,.065,.08,lamps[i].bulb))
 }else part(D(x,y,z,.08,.044,lamps[i].bulb))
 source(i,x,y-.18,z,kind==='ring'?2.6:1.69,3.35)
 pool(i,x,z,2.32,2.32,.061,.34)
}
function firstFloor(){
 shellRoom()
 B(-2.1,.03,1.51,3.26,.02,2.87,0xd4bfa8)
 B(-2.08,.32,.57,2.77,.47,.92,0x8c6a56)
 for(const x of [-2.96,-2.08,-1.2]){
  roundBox(x,.54,.65,.87,.3,.94,.104,leather)
  roundBox(x,.77,.23,.86,.63,.28,.11,0xe3d1bc)
 }
 D(-2.14,.24,1.96,.56,.41,wood);D(-2.14,.46,1.96,.64,.056,ivory)
 B(-2.27,.24,3.23,2.98,.46,.42,cab);B(-2.27,1.12,3.28,2.32,1.26,.07,glass)
 plant(-3.61,2.57)
 B(2,.82,1.6,2.5,.093,1.14,0xe9e5dd)
 for(const x of [1.22,2.78]){B(x,.4,1.6,.24,.8,.81,wood);chair(x,2.41);chair(x,.77)}
 B(3.83,.5,1.74,.37,.99,2.53,cab)
 B(-2.21,.76,-2.56,2.59,.1,.72,wood);B(-2.2,1.14,-2.62,1.1,.64,.07,dark);chair(-2.21,-1.9)
 B(-3.79,.87,-2.1,.42,1.74,2.22,cab)
 marks[18]=[-3.79,1.22,1.36];marks[19]=[-1.34,1.15,-3.27]
 for(let k=0;k<18;k++){
  const x=-3.59+k*.165
  const a=B(x,.98,-3.34,.152,1.92,.022,ivory)
  studyFolds.push([a,x,k<9?-3.61:-.77])
  const u=-3.94+k*.008
  slats.push([B(u,.95,.44+k*.13,.035,1.82,.126,gauze),B(u,.95,.44+k*.13,.02,1.8,.03,ivory),u])
 }
 for(const item of [[0,-2,1.56,'ring',3.43,3.14],[1,2,1.6,'drop'],[2,-2,1.57],[3,-2.37,3.24],[4,-2,.52,'rail',2.53],[5,-2,2.72,'rail',2.53],[6,-3.56,2.71],[7,3.68,1.57],[8,.63,-2],[9,1.77,.01],[11,2.82,-3],[12,2.15,-1.65],[13,3.52,-1.59],[14,-2.22,-3.07],[15,-2.14,-2.14,'rail',2.3],[16,-3.53,-1.8],[17,-2.52,-.89]])fixture(...item)
}
function createUpperFloor(){
 shellRoom()
 B(0,.76,1.84,.13,1.52,3.4,ivory)
 bed(-2.06);bed(2.06);plant(-3.64,-2.88)
 B(-2.32,.4,-3.16,1.83,.8,.64,wood)
 for(const item of [[21,-2,.21],[22,-2,1.69,'ring',3.46,3.45],[23,-2,1.53],[24,2,.21],[25,2,1.69,'ring',3.46,3.45],[26,2,1.61],[27,1.06,2.55],[28,3,2.55],[29,2.78,-2.86],[30,2.8,-1.35],[37,.64,-2.39,'drop'],[38,-1.19,-1.42]])fixture(...item)
}
function draw(){R.render(S,C)}
firstFloor()
