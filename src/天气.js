// 背景只响应天气、日夜、尺寸与偏好变化。降水使用独立的低帧率图层，不重绘 Three.js。
function createWeather(by,shell){
 const bg=by('horizon'),fx=by('precip'),button=by('weatherFx'),icon=by('meteoIcon')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let enabled=true,kind='',dark=false,frame=0,time=0,alive=true,paused=false,wind=0
 try{enabled=localStorage.getItem('openhome.weather-background')!=='off'}catch{}
 function seed(n){
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 }
 const random=seed(5796),lattice=Float32Array.from({length:256*256},random)
 const mix=(a,b,t)=>a+(b-a)*t
 const smooth=t=>t*t*(3-2*t)
 function noise(x,y){
  const u=Math.floor(x),v=Math.floor(y),a=smooth(x-u),b=smooth(y-v)
  const at=(x,y)=>lattice[(y&255)*256+(x&255)]
  return mix(mix(at(u,v),at(u+1,v),a),mix(at(u,v+1),at(u+1,v+1),a),b)
 }
 function fbm(x,y,octaves){
  let f=0,a=.51
  for(let j=0;j<octaves;j++){f+=a*noise(x,y);x=x*2.07+21;y=y*2.03+6;a*=.52}
  return f
 }
 function draw(){
  cancelAnimationFrame(frame);frame=0
  if(!alive)return
  const W=shell.clientWidth,H=shell.clientHeight
  const show=enabled&&!!kind
  by('sky').hidden=!show
  button.setAttribute('aria-pressed',String(enabled))
  if(!show||!W||!H||paused)return
  const w=bg.width=Math.min(Math.round(W*1.35),1920),h=bg.height=Math.min(Math.round(H*1.35),1360)
  const ctx=bg.getContext('2d'),rng=seed(351),snow=kind==='snow',rain=kind==='rain',wet=rain||snow,grey=wet||kind==='overcast'||kind==='fog'
  const clear=kind==='sun'||kind==='moon'
  const tall=W/H<1
  function ramp(y1,y2,colors){
   const g=ctx.createLinearGradient(0,y1,0,y2)
   colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
   return g
  }
  ctx.fillStyle=ramp(0,h,dark?['#08132c','#23375c','#495e87','#7d849f']:grey?['#25374d','#506880','#96acbd','#b8bec8']:['#174581','#477eb2','#92bad2','#ffe0ba'])
  ctx.fillRect(0,0,w,h)
  const wide=W/H>1.64
  const sx=w*(tall?.81:wide?.37:.252),sy=h*(tall?.151:wide?.117:.183),r=Math.min(h,w)*.032
  function disc(x,y,r,color){
   ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
  }
  if(!grey){
   if(dark)for(let i=0;i<Math.floor(w*h/3100);i++)disc(rng()*w,rng()*h*.7,.3+rng()*1.08,'rgba(218,230,255,'+(.18+rng()*.64)+')')
   const halo=ctx.createRadialGradient(sx,sy,0,sx,sy,r*10)
   ;(dark?['#dbedffcf','#86c1ff50','#84aaff14','#729aff00']:['#fffef2','#ffe4adc2','#ffe4bd45','#ffe7cd00']).forEach((c,i)=>halo.addColorStop([0,.15,.48,1][i],c))
   disc(sx,sy,r*10,halo)
   disc(sx,sy,dark?r*.75:r,dark?'#eff6ff':'#fffce9')
   if(dark)for(let i=0;i<26;i++){
    const a=rng()*Math.PI*2,t=rng()*r*.55
    disc(sx+t*Math.cos(a),sy+t*Math.sin(a),r*.18*rng(),'#8fabc52b')
   }
  }
  // 云的亮部、层底和天际雾不同，远景噪声只生成一次。
  const clouds=document.createElement('canvas')
  const cw=clouds.width=Math.min(520,Math.ceil(w/2)),ch=clouds.height=Math.min(330,Math.ceil(h/2))
  const gc=clouds.getContext('2d'),im=gc.createImageData(cw,ch)
  for(let j=0;j<ch;j++)for(let i=0;i<cw;i++){
   const y=j/ch,x=i/cw
   const f=fbm(x*4.5,(y+.08*x)*(grey?5:9),6)
   const n=Math.max(0,Math.min(1,(f-(clear?.555:grey?.24:.414))*3.5))
   const a=n*(clear?.54:.86)*(dark?.47:1)
   const lum=(grey?190:239)+26*(.6-y)-(rain?55:15)*n
   im.data.set([lum-8,lum,lum+10,Math.round(a*255)],4*(j*cw+i))
  }
  gc.putImageData(im,0,0);ctx.drawImage(clouds,0,0,w,h)
  // 远山与湖面给半透明玻璃提供有层次的折射底色。
  const line=h*(tall?.8:.932)
  for(let j=0;j<5;j++){
   ctx.beginPath();ctx.moveTo(0,line)
   for(let i=0;i<=w;i++){
    const x=i/w
    const y=line-h*(.026+(.325-j*.062)*(.38+.78*Math.abs(x-.5))*(.34+fbm(x*5.8,8+j*16,8)))
    ctx.lineTo(i,y)
   }
   ctx.lineTo(w,line);ctx.closePath()
   ctx.fillStyle=ramp(h*.67,line,[dark?'#142342':grey?'#203851':'#2d5076',dark?'#293955':grey?'#627588':'#8a99a9'])
   ctx.globalAlpha=.34+j*.115;ctx.fill()
  }
  ctx.globalAlpha=1
  ctx.fillStyle=ramp(line,h,dark?['#465677','#0a1c32']:['#9faebc','#253d54'])
  ctx.fillRect(0,line,w,h-line)
  for(let i=0;i<2200;i++){
   ctx.fillStyle=rng()<.4?'#12223930':'#ffebce30'
   ctx.fillRect(rng()*w,line+rng()*(h-line),rng()*w*.037,.5+rng())
  }
  ctx.fillStyle=ramp(0,h,['#000c2452','#06132912','#020b22a8'])
  ctx.fillRect(0,0,w,h)
  fx.hidden=!wet
  if(!wet)return
  const scale=Math.min(1.33,devicePixelRatio||1)
  fx.width=Math.round(W*scale);fx.height=Math.round(H*scale)
  const c=fx.getContext('2d');c.scale(scale,scale)
  const drops=Array.from({length:Math.min(420,Math.round(W*H/(snow?4900:3460)))},()=>[rng(),rng(),rng()])
  const slant=.105+Math.min(.2,wind*.008)
  function fall(t){
   if(!alive||paused||!enabled)return
   if(!reduce.matches)frame=requestAnimationFrame(fall)
   if(t&&t-time<40)return
   time=t
   c.clearRect(0,0,W,H)
   for(const [x,y,d] of drops){
    const speed=snow?21+d*37:360+d*440
    const v=(y*(H+48)+t*.001*speed)%(H+48)-24
    const u=(x*W+W+ (snow?Math.sin(t*.001+d*24)*18:-v*slant))%W
    c.globalAlpha=.18+.43*d
    if(snow){
     c.fillStyle='#f0f9ff';c.beginPath();c.arc(u,v,.65+1.95*d,0,Math.PI*2);c.fill()
    }else{
     const length=8+17*d
     c.strokeStyle='#d6efff';c.lineWidth=.54+.85*d
     c.beginPath();c.moveTo(u,v);c.lineTo(u-slant*length,v+length);c.stroke()
    }
   }
  }
  fall(0)
 }
 function visibility(){paused=!!document.hidden;draw()}
 document.addEventListener?.('visibilitychange',visibility)
 reduce.addEventListener?.('change',draw)
 const obs=new ResizeObserver(draw);obs.observe(shell)
 button.onclick=()=>{
  enabled=!enabled
  try{localStorage.setItem('openhome.weather-background',enabled?'on':'off')}catch{}
  draw()
 }
 return {update(state,isNight,speed){
  const next=!state?'':/snow|hail/.test(state)?'snow':/rain|pouring/.test(state)?'rain':/clear|sunny/.test(state)?isNight?'moon':'sun':state==='fog'?'fog':/partly|windy/.test(state)?'cloud':'overcast'
  icon.className=next+(isNight?' afterDark':'')
  const sw=Number.isFinite(speed)?Math.round(speed):0
  if(next===kind&&dark===isNight&&sw===wind&&button.getAttribute?.('aria-pressed')!==null)return
  kind=next;dark=isNight;wind=sw;draw()
 },dispose(){alive=false;cancelAnimationFrame(frame);obs.disconnect();document.removeEventListener?.('visibilitychange',visibility);reduce.removeEventListener?.('change',draw)}}
}
