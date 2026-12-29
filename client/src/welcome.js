import sunrise from './assets/chin-sunrise.webp'
import panorama from './assets/chin-panorama.webp'

const motion = matchMedia('(prefers-reduced-motion: no-preference)')
const mobileReplayMinutes = 5 // Temporary for mobile preview
const key = 'sm:lastVisit'
let last = 0
let closeScene

function remember() {
  last = Date.now()
  try { localStorage.setItem(key, String(last)) } catch { /* Private browsing */ }
}

function welcome() {
  if (document.hidden || !motion.matches) return
  try { last = Math.max(last, Number(localStorage.getItem(key)) || 0) } catch { /* Use this tab only */ }
  const mobile = !matchMedia('(min-width: 1024px)').matches
  const replayMinutes = mobile ? mobileReplayMinutes : 20
  const elapsed = Date.now() - last
  remember()
  if (elapsed >= 0 && elapsed < replayMinutes * 60 * 1000) return
  const layer = document.createElement('div')
  layer.style.cssText = 'position:fixed;inset:0;z-index:99999;overflow:hidden;background:#ffead7 center/cover no-repeat;cursor:pointer'
  layer.style.backgroundImage = 'linear-gradient(#fff4e755,#fff4e733),url(' + panorama + ')'
  layer.setAttribute('aria-hidden', 'true')
  layer.innerHTML = '<div style="position:absolute;top:50%;width:100%;transform:translateY(-50%);text-align:center;color:#09224b;font:bold clamp(36px,4.3vw,72px) Georgia;text-shadow:0 1px 12px #fff,0 0 32px #fff"><img src="/apple-touch-icon.png" alt="" style="display:block;width:min(14vh,138px);margin:0 auto 18px;border-radius:22%">SM Dictionary</div>'
  const brand = layer.firstChild
  const canvas = document.createElement('canvas')
  canvas.width=1170
  canvas.height=2490
  if (mobile) {
    layer.style.background = 'linear-gradient(#a8c8ec,#ebecf4 40%,#ffdfc2 65%,#e7997b)'
    layer.style.touchAction = 'none'
    const hills = document.createElement('div')
    hills.style.cssText = 'position:absolute;inset:0;background:linear-gradient(#f9dbcf99,#ded8e62e),url(' + sunrise + ') 28% bottom/auto 100% no-repeat;transform:scaleX(-1);mask-image:linear-gradient(transparent 42%,#000 62%);filter:saturate(.74)'
    brand.style.fontSize = 'min(8.6vw,6vh)'
    brand.style.letterSpacing = '-.035em'
    brand.style.textShadow = 'none'
    brand.firstChild.style.cssText = 'display:block;width:min(26vw,19vh);border-radius:22%;margin:0 auto min(3vw,2vh)'
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:2'
    layer.prepend(hills)
    layer.append(canvas)
  } else for(const lower of [false,true]){
    const area=document.createElement('canvas')
    area.width=1170
    area.height=1245
    area.style.cssText='position:absolute;width:min(47vh,39vw);height:auto;'+(lower?'bottom:0;right:0;transform:scaleX(-1)':'top:0;left:0')
    layer.append(area)
  }
  const [top,bottom] = mobile ? [] : [...layer.querySelectorAll('canvas')].map(el=>el.getContext('2d'))
  let frame
  function finish(){
    cancelAnimationFrame(frame)
    clearTimeout(timeout)
    layer.remove()
    window.removeEventListener('keydown',finish)
    closeScene = null
  }
  const timeout=setTimeout(finish,4000)
  closeScene=finish
  layer.onclick=finish
  window.addEventListener('keydown',finish)
  document.body.append(layer)
  let ctx=canvas.getContext('2d')
ctx.scale(3,3)
function branch(d,w){ctx.lineCap='round';ctx.strokeStyle='#493022';ctx.lineWidth=w;ctx.stroke(new Path2D(d));ctx.strokeStyle='#976d46';ctx.lineWidth=w*.27;ctx.stroke(new Path2D(d))}
function leaf(x,y,a,l){
ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(l/100,l/100)
let g=ctx.createLinearGradient(-16,0,16,0);['#354717','#798033','#314418','#132c19'].forEach((c,i)=>g.addColorStop(i/3,c));ctx.fillStyle=g;ctx.fill(new Path2D('M0 0Q-32 44 4 100Q35 35 0 0'));ctx.strokeStyle='#acac65';ctx.lineWidth=.9;ctx.stroke(new Path2D('M0 0Q4 50 4 100'));ctx.restore()}
let seed=91
function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const twigs=document.createElement('canvas'),screen=ctx,flowers=[]
twigs.width=1170;twigs.height=2490;ctx=twigs.getContext('2d');ctx.scale(3,3)
function wood(x,y,X,Y,b,w){
 const angle=Math.atan2(Y-y,X-x),s=Math.sin(angle)*w,c=Math.cos(angle)*w
 ctx.fillStyle='#49342b'
 ctx.beginPath();ctx.moveTo(x-s,y+c);ctx.quadraticCurveTo((x+X)/2-s*.55,(y+Y)/2+b+c*.55,X,Y);ctx.quadraticCurveTo((x+X)/2+s*.55,(y+Y)/2+b-c*.55,x+s,y-c);ctx.fill()
}
wood(-12,16,211,71,24,7);wood(-8,18,51,245,-16,6)
wood(42,44,175,147,29,3);wood(24,114,104,191,-2,2)
wood(-14,819,184,669,-53,6);wood(-3,796,56,584,-51,4);wood(11,774,227,747,33,4)
wood(65,730,131,617,-42,2);wood(98,776,160,718,2,2)
let leafSeed=398
function variation(){leafSeed=leafSeed*16807%2147483647;return leafSeed/2147483647}
function olive(length){
 ctx.save()
 ctx.scale((.62+variation()*.59)*length/100,length/100)
 ctx.transform(1,0,variation()*.23-.115,1,0,0)
 const tone=variation()
 const paint=ctx.createLinearGradient(-19,73,19,48)
 const palette=tone<.3?['#354522','#657432','#405325']:tone<.7?['#51632b','#93a243','#566628']:['#798639','#bcca60','#768330']
 palette.forEach((c,i)=>paint.addColorStop(i/2,c))
 ctx.fillStyle=paint
 ctx.fill(new Path2D('M0 4C-5 23 -22 55 -17 81Q-14 98 1 100Q19 98 20 77C21 50 6 24 0 4'))
 ctx.strokeStyle='#dbdc8888';ctx.lineWidth=1.8;ctx.stroke(new Path2D('M0 0Q5 49 1 96'))
 ctx.lineWidth=1
 for(let y=29;y<80;y+=12)for(let side of [-1,1])ctx.stroke(new Path2D('M2 '+y+' q'+(side*8)+' 4 '+(side*12)+' 13'))
 ctx.restore()
}
for(const [x,y,X,Y] of [[8,24,47,18],[56,44,72,81],[111,56,122,29],[137,61,163,91],[188,69,213,45],[27,104,15,143],[39,164,60,160],[86,92,110,86],[132,125,144,156],[46,210,17,229],[50,233,82,225],[79,162,110,160]]){
 wood(x,y,X,Y,4,1.7)
 for(let i=0;i<7;i++){ctx.save();ctx.translate(X,Y);ctx.rotate(i*2.4+variation()*.67);olive(13+variation()*15);ctx.restore()}
}
for(const red of [true,false]){
 const spots=red?[[22,58],[91,53],[157,64],[211,71],[55,123],[122,128],[175,147],[104,191],[47,203],[51,245]]:[[17,705],[38,638],[56,584],[92,664],[131,617],[128,696],[184,669],[160,718],[75,778],[227,747],[192,761]]
 for(const [x,y] of spots){
 const size=.75+rnd()*.37,start=rnd()*.43
 for(let i=0;i<(red?7:3);i++){
 const a=i*2.4+rnd()*.4
 ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(red?.78:1,1)
 const len=(red?35:17)*size*(.8+rnd()*.55);if(red){ctx.scale(1.35,1);ctx.rotate(variation()*.55);olive(len)}else leaf(0,0,0,len);ctx.restore()
 }
 if(!red){
  const dx=18*Math.sin(x*5),dy=19+5*Math.cos(y)
  ctx.save();ctx.translate(x,y);ctx.strokeStyle='#8a4048';ctx.lineWidth=.95
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(dx,7,dx,dy);ctx.stroke()
  ctx.translate(dx,dy);ctx.rotate(-dx*.018)
  const bud=ctx.createLinearGradient(-3,0,3,0)
  bud.addColorStop(0,'#9f284f');bud.addColorStop(.55,'#f488a7');bud.addColorStop(1,'#bc395d')
  ctx.fillStyle=bud;ctx.beginPath();ctx.ellipse(0,3,2.8,4.2,0,0,7);ctx.fill()
  ctx.fillStyle='#813841';ctx.fill(new Path2D('M-3 2L0 -2L3 2L0 1Z'));ctx.restore()
 }
 const count=red?15:6
 for(let i=0;i<count;i++){
 const a=i*2.4+(red?0:x*.32),d=(red?16:21)*Math.sqrt(1-i/count)*size
 const X=x+d*Math.cos(a),Y=y+d*Math.sin(a)*.87
 branch('M'+x+' '+y+'L'+X+' '+Y,1)
 flowers.push({x:X,y:Y,a,red,r:(red?9:11.8)*size*(.7+rnd()*.58),start:start+rnd()*.19,tilt:.65+rnd()*.35,hue:rnd()})
 }
 }
}
ctx=screen
function draw(t,upper){
 ctx.drawImage(twigs,0,0,390,830)
 for(const f of flowers){if(f.red!==upper)continue;
 const {x,y,a,red,r,start,hue}=f,age=(t-start*1.32)/(1.53+.45*hue),p=ease(age),swell=.56+.44*ease(age/.48)
 ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(r*swell,r*f.tilt*swell)
 ctx.fillStyle=red?'#9d102c':'#bd5268';ctx.beginPath();ctx.ellipse(0,-.15,.24,.35,0,0,7);ctx.fill()
 const g=ctx.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,red?'#690f23':'#b63c60');g.addColorStop(.52,red?(hue>.5?'#c70828':'#ac092d'):(hue>.5?'#f8aac3':'#ed92b4'));g.addColorStop(1,red?(hue>.5?'#fa3545':'#e81e37'):'#fff3f3')
 for(let j=-2;j<=2;j++){
 ctx.save();const k=ease((age-.06-.08*(2-Math.abs(j))-.035*Math.sin(j+a))/.77)
 ctx.rotate(j*1.257*(.055+.945*k));ctx.scale(.29+.71*k,.56+.44*k)
 if(!red){
  const blush=ctx.createRadialGradient(0,0,0,0,0,1)
  blush.addColorStop(0,'#8a1c45');blush.addColorStop(.24,'#db547e')
  blush.addColorStop(.52,hue>.5?'#ffd3e0':'#f7aec9');blush.addColorStop(1,hue>.5?'#fff9f4':'#ffe5ef')
  ctx.fillStyle=blush
  ctx.fill(new Path2D('M0 0 C-.27 -.12 -.63 -.65 -.34 -.93 Q-.16 -1.08 0 -.87 Q.17 -1.1 .35 -.91 C.61 -.56 .26 -.14 0 0'))
  ctx.strokeStyle='#b9235a44';ctx.lineWidth=.016
  ctx.stroke(new Path2D('M0 0 Q-.05 -.31 -.21 -.57 M0 0 L0 -.68 M0 0 Q.02 -.35 .21 -.58'))
  ctx.restore();continue
 }
 ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,0)
 ctx.bezierCurveTo(-.65,-.47,-.65,-1.17,0,red?-.94:-.84)
 ctx.bezierCurveTo(.53,-1.21,.72,-.44,0,0);ctx.fill();ctx.restore()
 }
 if(!red){
  ctx.globalAlpha=ease((age-.32)/.46)
  for(let k=0;k<13;k++){
   const angle=k*2.4, radius=.28+.15*(k%4)/3
   const X=Math.cos(angle)*radius,Y=Math.sin(angle)*radius
   ctx.strokeStyle='#942847';ctx.lineWidth=.024
   ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(X,Y);ctx.stroke()
   ctx.fillStyle='#f4be50';ctx.beginPath();ctx.arc(X,Y,.041,0,7);ctx.fill()
  }
  ctx.restore();continue
 }
 ctx.fillStyle=red?'#ffc79f':'#ffde86'
 for(let j=0;j<8;j++){ctx.beginPath();ctx.arc(Math.cos(j*2.4)*p*.29,Math.sin(j*2.4)*p*.29,.043*p,0,7);ctx.fill()}
 ctx.restore()
 }
}

function bird(t,lower){
 const u=t-(lower?.19:0), arrive=ease((u-.55)/.86)
 const leave=ease((t-(lower?2.45:2.32))/.39)
 const fly=Math.max(0,(t-(lower?2.52:2.39))/1.01)
 const land=arrive*(1-leave), glide=ease((u+.21)/1.55)
 const sway=ease((t-2.76)/.74)
 const impact=Math.max(0,u-1.28)
 const dip=5*Math.sin(impact*17)*Math.exp(-impact*5)-3*Math.sin(leave*Math.PI)
 const x=lower?281:270,y=lower?672:153
 const size=lower?.88:1.04
 ctx.save();ctx.translate(x,y);ctx.scale(size,size)
 function path(d,fill){ctx.fillStyle=fill;ctx.fill(new Path2D(d))}
 function grad(a,b,c,d,...colors){let g=ctx.createLinearGradient(a,b,c,d);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
 ctx.save();ctx.translate(127+70*sway,34);ctx.rotate(-dip/127+(lower?-.19:.19)*sway);ctx.translate(-127,-34)
 path('M-46 34Q-6 29 32 38T165 18L165 31Q95 53 33 44Q2 37 -46 34',grad(0,30,0,46,'#ac8958','#593d28','#32251f'))
 branch('M-24 33Q-40 30 -50 17',1.8)
 leaf(-45,23,1.56,19);leaf(-44,24,2.5,18)
 ctx.restore()
 const arc=Math.sin(glide*Math.PI)
 const dx=173*(1-glide)-27*arc-405*fly*fly
 const dy=-78*(1-glide)+arc*(lower?50:36)+Math.sin(2*Math.PI*glide)*-16+dip*land+4*Math.sin(u*11)*(1-arrive)
 ctx.translate(dx,dy-34*leave-(lower?100:73)*Math.sin(fly*2.56))
 ctx.rotate((1-arrive)*(.24*Math.sin(glide*6)-.08)+.21*leave+.05*land*Math.sin(u*5))
 const dark=grad(0,-15,8,24,'#35455a','#101723','#080b14')
 function wing(far){
 ctx.save();ctx.globalAlpha=1-ease((land-.52)/.44);ctx.translate(far?-6:0,-4)
 const beat=Math.sin(u*12+fly*6+(far?.55:0))
 ctx.rotate((far?-.55:-.33)+(1-land)*(beat*1.04-.57)+land*.97)
 ctx.scale((far?.83:1)*(1-.47*land),1-.36*land)
 for(let i=0;i<10;i++){
 ctx.save();ctx.rotate((i-5)*.083)
 const l=79-i*3.8
 path('M0 0Q24 -18 '+l+' -8Q'+(l-4)+' 2 0 5',far?'#17202c':'#101722')
 path('M'+(l-14)+' -10L'+l+' -8Q'+(l-3)+' -3 '+(l-13)+' -2Z',far?'#c4c0a8':'#fff6d7')
 ctx.restore()}
 path('M-8 2Q-3 -19 31 -22L48 -17L34 1Q9 18 -8 2',dark)
 path('M15 -15L37 -19L32 -14L39 -13L29 -8Z','#f2bc42')
 ctx.restore()
 }
 if(land<.97)wing(true)
 ctx.save();ctx.rotate(.07+land*.99)
 for(let i=-2;i<=2;i++){
 ctx.save();ctx.rotate(i*.066)
 path('M7 -5L71 -5Q79 0 71 5L7 5Z',grad(0,-5,0,5,'#d1c4a2','#fff5d5','#e4d6b5'))
 path('M42 -5H58V5H42Z','#131720');ctx.restore()}
 ctx.restore()
 if(land>.25){
 ctx.save();ctx.globalAlpha=land
 for(const n of [-10,3]){ctx.save();ctx.translate(n,0);branch('M0 12L0 30Q-7 28 -7 36M0 30Q4 29 5 35',2.7);ctx.restore()}
 ctx.restore()}
 ctx.save();ctx.rotate(land*.76)
 path('M-24 -4C-16 -22 13 -17 34 -3Q8 24 -13 13Q-25 9 -24 -4',dark)
 path('M14 12Q22 6 30 2L32 9Q21 16 14 12','#fff1cb')
 ctx.restore()
 ctx.save();ctx.translate(-18+land*10,-10-land*16+land*Math.sin(t*5)*1.1)
 path('M-12 -5Q9 -17 13 7L18 '+(16+land*9)+'Q10 '+(11+land*9)+' 0 '+(17+land*9)+'L-9 6Z',grad(-8,0,13,0,'#ffe5a0','#fff0b3','#da9420'))
 ctx.rotate(land*(.09*Math.sin(u*5)-.12))
 path('M-19 -5Q-9 -20 6 -12L9 -5L0 2L-5 9Q-14 6 -19 -5',dark)
 path('M-15 -7Q-43 -12 -54 14Q-37 -1 -17 4L-11 -1Z',grad(0,-9,0,12,'#ffda44','#fff4c7','#dba248'))
 path('M-16 -12Q-49 -13 -54 14Q-42 -2 -14 -3Z',grad(0,-12,0,10,'#f1a30b','#ffdf4b','#e46b07'))
 path('M-36 -10L-39 -17Q-21 -21 -5 -12L-9 -9L-27 -12Z',grad(0,-19,0,-9,'#fff490','#ffa51b','#99400a'))
 path('M-39 -17L-34 -17L-35 -11Z','#512814')
 for(const [r,c] of [[3.5,'#c4aa7b'],[2.6,'#aa3515'],[1.65,'#131216'],[.7,'white']]){ctx.fillStyle=c;ctx.beginPath();ctx.arc(-8-(r<1?.6:0),-6-(r<1?.6:0),r,0,7);ctx.fill()}
 ctx.restore()
 if(land<.96)wing(false)
 ctx.save();ctx.globalAlpha=Math.min(1,land*2)
 path('M-5 -12Q16 -19 25 14L30 28Q-10 17 -5 -12',dark)
 path('M3 4L22 9L26 17L13 13Z','#fff3cf')
 path('M0 0L13 6L15 12L9 8L10 12Z','#e6ab26')
 ctx.restore();ctx.restore()
}


function play(){
 cancelAnimationFrame(frame);layer.style.opacity=1
 const start=performance.now()
 function animate(now){
 const t=(now-start)/1000
  ctx.clearRect(0,0,390,830)
 for(const upper of [true,false]){
  const out=ease((t-(upper?2.78:2.86))/.64)
  const sign=upper?1:-1, pivot=upper?0:830
  ctx.save()
  ctx.translate(-65*out,pivot-sign*58*out)
  ctx.rotate(sign*(.014*Math.sin(4*t)-.16*out))
  ctx.translate(0,-pivot)
  ctx.beginPath();ctx.rect(0,upper?0:415,390,415);ctx.clip()
  draw(t,upper);ctx.restore()
 }
 bird(t,false);bird(t,true)
 if (!mobile) {
   top.clearRect(0,0,1170,1245)
   bottom.clearRect(0,0,1170,1245)
   top.drawImage(canvas,0,0)
   bottom.drawImage(canvas,0,-1245)
 }
 const fade=ease((t-2.96)/.54)
 brand.style.transform='translateY(-50%) scale('+(1-.08*fade)+')'
 layer.style.opacity=1-ease((t-3)/.5)
 if(t<3.5)frame=requestAnimationFrame(animate);else finish()
 }
 frame=requestAnimationFrame(animate)
}


play()
}

export function startWelcome(){
  function check(){
    if(document.hidden || !motion.matches){
      closeScene?.()
      if(document.hidden && motion.matches) remember()
    }else welcome()
  }
  document.addEventListener('visibilitychange',check)
  window.addEventListener('pagehide',()=>{if(motion.matches && !document.hidden)remember();closeScene?.()})
  window.addEventListener('pageshow',e=>{if(e.persisted)check()})
  motion.addEventListener('change',check)
  welcome()
}
