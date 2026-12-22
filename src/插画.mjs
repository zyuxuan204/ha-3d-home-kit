// 面板插图在构建时内联，不访问外部图标或图片服务。
const stops=colors=>colors.split(' ').map((c,i,a)=>'<stop offset="'+(i/(a.length-1))+'" stop-color="#'+c+'"/>').join('')
const gradient=(name,c,attr='x2="0" y2="1"')=>'<linearGradient id="'+name+'" '+attr+'>'+stops(c)+'</linearGradient>'
const toRight='x2="1" y2="0"'
const radial=(name,c)=>'<radialGradient id="'+name+'" cx=".38" cy=".2" r=".84">'+stops(c)+'</radialGradient>'
const svg=(box,defs,body)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box+'" aria-hidden="true"><defs>'+defs+'</defs>'+body+'</svg>'
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const metal=gradient('metal','8293aa 48556a 354156 1e2939')+gradient('topcase','afbecd 6e8199',toRight)+gradient('rack','162230 081221')
const feet='<ellipse cx="60" cy="132" rx="52" ry="6" fill="#020916" opacity=".34"/>'
const nas=svg('0 0 120 144',metal.replaceAll('id="','id="n')+gradient('wood','dfa875 80472e b97c50',toRight),feet+
 '<path fill="url(#nmetal)" d="M6 39L74 22l40 12v85L73 132 6 114Z"/><path fill="url(#ntopcase)" d="M6 39 74 22l40 12-41 18Z"/>'+
 '<g transform="matrix(1 .21 0 1 9 44)">'+repeat(13,i=>'<path stroke="#192235" stroke-width="1.7" d="M4 '+(4+i*4)+'l51 -1"/>')+'<path stroke="#c1c9cf" d="M4 62h49" opacity=".6"/></g>'+
 '<path fill="url(#nrack)" d="M73 52l41-18v85L73 132Z"/><g transform="matrix(1 -.37 0 1 77 55)">'+repeat(9,i=>'<rect x="'+i*2.65+'" width="1.9" height="70" rx=".7" fill="url(#wood)"/>')+
 '<circle cx="29" cy="7" r="2.4" fill="#233349" stroke="#dde3eb" stroke-width=".7"/><circle cx="29" cy="7" r="1.2" fill="#a9e8ee"/><path stroke="#b2cce7" stroke-width="1.8" d="M29 53v5m0 3v5"/></g>'+
 '<path d="M6 39 73 52l41-18M73 52v80" stroke="#d9edff" fill="none" stroke-width=".7"/>')
const icon=svg('0 0 100 94',radial('sunfill','fffccb ffe269 ffa329')+radial('cloudfill','ffffff d4e3fa a0bcdd')+radial('moonfill','fffce9 f6eed6 cccdea'),
 '<g class="solar"><circle cx="52" cy="44" r="26" fill="url(#sunfill)"/>'+repeat(12,i=>'<path transform="rotate('+30*i+' 52 44)" d="M52 10V5" stroke-width="4.5" stroke-linecap="round" stroke="#ffe18a"/>')+'</g>'+
 '<g class="lunar"><path d="M66 12A34 34 0 1 0 87 58 33 33 0 0 1 66 12" fill="url(#moonfill)"/><path d="m76 30 2 7 6 2-6 2-2 7-2-7-6-2 6-2zm-34-25 1.6 5L48 12l-4.4 1-1.6 5-1-5-5-1 5-2z" fill="#fffce8"/></g>'+
 '<path class="mist" d="M26 70a17 17 0 1 1 3-34 25 25 0 0 1 47 5A15 15 0 1 1 78 70Z" fill="url(#cloudfill)" stroke="#fff" stroke-opacity=".5"/>'+
 '<path id="rainIcon" stroke="#93dcff" stroke-width="5" stroke-linecap="round" d="m31 77-4 8m23-8-4 8m23-8-4 8"/><path id="snowIcon" stroke="white" stroke-width="6" stroke-linecap="round" d="M30 81h.1m20 4h.1m20-4h.1"/>')
// 设备卡与服务器沿用同一视角的金属机身，插图不承担在线状态指示。
const printer=svg('0 0 120 144',
 gradient('pFrame','b4c5d8 63778f 42526b')+gradient('pTop','c8d7df 73869d',toRight)+gradient('pSide','354963 1b2a41',toRight)+gradient('pCavity','101c2a 244156 101a2b')+gradient('pSpool','a3e8e4 417888',toRight),
 feet+
 '<path d="M8 28 45 16l67 8-35 13Z" fill="url(#pTop)"/><path d="m19 27 29-8 53 6-25 9Z" fill="#3e5369"/><path d="M8 28 77 37v96L8 121Z" fill="url(#pFrame)"/><path d="m77 37 35-13v94l-35 15Z" fill="url(#pSide)"/>'+
 '<g transform="matrix(1 .139 0 1 12 32)"><rect width="61" height="85" rx="3" fill="#132133"/><rect x="4" y="11" width="53" height="68" rx="1.5" fill="url(#pCavity)"/><path stroke="#a5bac9" stroke-width="1.8" d="M10 17v53m40-53v53M6 25h50M6 63h49"/><path d="m6 63 7-7h36l6 7Z" fill="#596e85"/>'+
 '<path d="M23 60v-9l4-2 3-8h7l3 8 4 2v9Z" fill="url(#pSpool)"/>'+repeat(5,i=>'<path d="M24 '+(51+i*1.8)+'h19" stroke="#296979" opacity=".5"/>')+
 '<rect x="24" y="18" width="19" height="16" rx="3" fill="url(#pFrame)"/><path d="M29 34h9l-4 5h-2Z" fill="#ddbb85"/><path d="M4 12h21L4 54ZM57 78H18L57 19Z" fill="#e0efff" opacity=".09"/><rect x="42" y="3" width="13" height="5" rx="1" fill="#608395"/><path d="M44 5h5" stroke="#b8e6fb"/></g>'+
 '<path d="M80 44 108 33v78l-28 12Z" fill="#142439" opacity=".5"/>'+repeat(6,i=>'<path d="M91 '+(89+i*3)+'l12-5" stroke="#091929" stroke-width="1.6"/>')+
 '<path d="M8 28 77 37l35-13M77 37v96" stroke="#f2f7ff" stroke-width=".9" fill="none"/>')
const laundry=svg('0 0 120 144',
 gradient('lFront','c1b5a8 958f8b 6e6e70',toRight)+gradient('lCap','dfdad3 8f939c',toRight)+radial('lGlass','748599 243548 0c1524')+gradient('lRing','e8e4df 5c6676 a6a9ae'),
 feet+'<path d="m17 18 31-8 54 6-31 10Z" fill="url(#lCap)"/><path d="m71 26 31-10v106l-31 12Z" fill="#62646c"/>'+
 repeat(2,i=>'<g transform="matrix(1 .145 0 1 17 '+(18+i*54)+')"><rect width="54" height="54" rx="1.6" fill="url(#lFront)"/><rect x="1" y="1" rx=".8" width="52" height="9" fill="#30313a"/><circle cx="27" cy="5.5" r="3.4" fill="url(#lRing)"/><rect x="41" y="4" width="8" height="2" rx=".4" fill="#a0c8d8"/><path stroke="#8f8d8b" d="M4 5h12"/><circle cx="27" cy="31" r="19" fill="url(#lRing)"/><circle cx="27" cy="31" r="17.5" fill="#16202e"/><circle cx="27" cy="31" r="14" fill="url(#lGlass)"/><path d="M13 32q1-15 16-14L15 37Z" fill="#c8e2ff" opacity=".19"/><path d="M20 43q12 5 18-6" fill="none" stroke="#8596ae" stroke-width="1.2"/><path stroke="#3d404c" d="M1 53.4h53"/></g>')+
 '<path d="M75 32 97 24v42l-22 8ZM75 86l22-8v41l-22 8Z" fill="#535662"/><path d="M71 80l31-11" stroke="#32394b"/><path d="M17 18l54 8 31-10M71 26v108" stroke="#e7e7e7" fill="none" stroke-width=".85"/>')
export function drawIcons(html){
 for(const [id,art] of [['nasArt',nas],['printerArt',printer],['laundryArt',laundry],['meteoIcon',icon]])html=html.replace('id="'+id+'"'+(id==='meteoIcon'?' aria-hidden="true"':'')+'>',m=>m+art)
 return html
}
