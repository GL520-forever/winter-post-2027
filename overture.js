const show=document.querySelector('#overture')
const canvas=show.querySelector('canvas')
const ctx=canvas.getContext('2d')
const skip=show.querySelector('button')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const tau=2*Math.PI, rand=Math.random
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>1-(1-clamp(x))**3
const colors=['255,166,54','255,68,88','72,182,255','186,115,255','61,240,192','255,224,145']
const sprites=colors.map(rgb=>{
  const s=document.createElement('canvas')
  s.width=s.height=64
  const c=s.getContext('2d')
  if(!c)return s
  const glow=c.createRadialGradient(32,32,0,32,32,32)
  for(const [r,a] of [[0,1],[.1,1],[.21,.62],[.42,.19],[.76,.048],[1,0]])glow.addColorStop(r,'rgba('+rgb+','+a+')')
  c.fillStyle=glow;c.fillRect(0,0,64,64)
  c.fillStyle='#fff8dd';c.beginPath();c.arc(32,32,3.9,0,tau);c.fill()
  return s
})
let w,h,unit,bursts,stars,letters,raf,cleanup,start,paused,active=false
function light(x,y,color,size,alpha){
  if(alpha<=.01)return
  ctx.globalAlpha=Math.min(alpha,1)
  ctx.drawImage(sprites[color],x-size/2,y-size/2,size,size)
}

// 爆开时刻、横纵位置、半径、主色、形状
const score=[
  [-.29,.32,.32,.258,0,'willow'],[.24,.68,.38,.225,1,'peony'],
  [.84,.54,.19,.144,2,'ring'],[1.26,.16,.49,.138,4,'palm'],
  [1.55,.78,.29,.16,3,'ring'],[1.75,.41,.37,.265,5,'peony'],
  [2.25,.66,.48,.157,2,'palm'],[2.63,.22,.24,.18,1,'peony'],
  [2.9,.76,.23,.21,0,'willow'],[3.26,.49,.28,.17,4,'ring'],
  [3.93,.5,.38,.15,0,'palm'],
  [4.85,.115,.33,.135,2,'peony'],[5.14,.88,.25,.13,1,'ring'],
  [5.97,.11,.58,.11,1,'palm'],[6.23,.885,.56,.126,4,'palm'],
  [6.89,.2,.22,.126,0,'willow'],[7.04,.8,.22,.126,0,'willow']
]
function shell([at,u,v,r,color,shape]){
  const palm=shape==='palm',willow=shape==='willow',ring=shape==='ring'
  const radius=r*unit, n=palm?17:ring?88:willow?76:144
  const beams=Array.from({length:n},(_,i)=>{
    const angle=i*tau/n+rand()*.028
    const core=i%4===0
    const power=ring ? (core ? .59 : 1) : palm ? .8+rand()*.3 : willow ? .64+rand()*.45 : Math.sqrt(1-rand()**2)
    return {dx:radius*power*Math.cos(angle),dy:radius*power*Math.sin(angle),
      hue:core?(color===0?5:0):color,
      life:(willow?1.92:ring?1.15:1.45)*(.72+rand()*.38),phase:rand()*tau}
  })
  // Keep the centre clear as the lettering takes shape on narrow screens.
  const narrow=w<h && at>4
  const x=w*u,y=h*(narrow ? (v<.4 ? .165 : .685) : v)
  return {at,x,y,color,radius,palm,willow,ring,beams,
    baseX:x+(rand()-.5)*unit*.23,baseY:h-Math.min(h*.185,w*.189)}
}
function drawShell(s,t){
  const a=t-s.at
  if(a<-.72||a>2.3)return
  const {x,y,radius:r,color}=s
  if(a<0){
    for(let j=0;j<=24;j++){
      const k=clamp(1+(a-j*.006)/.72)
      const px=s.baseX+(x-s.baseX)*k+Math.sin(j*65)*j*.05
      const py=y+(s.baseY-y)*(1-k)*(.48+.52*(1-k))
      light(px,py,0,j?9:22,(1-j/25)**2)
    }
    return
  }
  light(x,y,color,r*4,.22*Math.exp(-2.4*a))
  light(x,y,5,r*.68,.85*Math.exp(-13*a))
  const trail=s.willow ? .59 : s.palm ? .43 : .14
  const drag=s.willow?2.2:3.3
  const fall=r*(s.willow ? .258 : .16)
  const count=s.willow||s.palm?17:5
  const width=Math.min(1.3,Math.max(.72,r/140))
  // A faint continuous streak beneath the bright beads follows the same
  // drag and gravity curve, even when a device skips a few frames.
  if(!s.ring && a<1.2){
    ctx.lineWidth=width*(s.palm?2.1:1)
    ctx.strokeStyle='rgb('+colors[color]+')'
    for(let i=0;i<6;i++){
      const age=Math.max(0,a-i*.08),older=Math.max(0,age-.08)
      if(!age)break
      const k=1-Math.exp(-drag*age),prev=1-Math.exp(-drag*older)
      ctx.globalAlpha=(1-i/6)**2*(1-a/1.2)*(s.palm ? .75 : .43)
      ctx.beginPath()
      for(const b of s.beams){
        if(a>b.life)continue
        ctx.moveTo(x+b.dx*prev,y+b.dy*prev+fall*older**2)
        ctx.lineTo(x+b.dx*k,y+b.dy*k+fall*age**2)
      }
      ctx.stroke()
    }
  }
  for(const b of s.beams){
    if(a>b.life)continue
    const twinkle=.78+.22*Math.cos(b.phase+a*21)
    const opacity=twinkle*(1-(a/b.life)**2)
    for(let j=0;j<=count;j++){
      const f=j/count,age=a-f*trail
      if(age<0)break
      const k=1-Math.exp(-drag*age)
      const dx=x+b.dx*k,dy=y+b.dy*k+fall*age*age
      const sparkle=s.willow && j ? .6+.4*Math.sin(j*17+b.phase+a*19) : 1
      light(dx,dy,b.hue,(s.palm?22:15)*width*(1-f*.6),opacity*(1-f)*sparkle)
    }
  }
}

function makeLetters(){
  // Read the actual stroke mask, including the comma, then give every spark
  // a flight path from the centre of the final shell to a point on a stroke.
  const mask=document.createElement('canvas')
  mask.width=Math.ceil(w);mask.height=Math.ceil(h)
  const c=mask.getContext('2d',{willReadFrequently:true})
  const fs=Math.min(w*.187,h*.149,184)
  function line(text,cy,size,font){
    c.font=font
    c.textAlign='center'
    const bounds=c.measureText(text)
    const y=cy+(bounds.actualBoundingBoxAscent-bounds.actualBoundingBoxDescent)/2
    c.fillText(text,w/2,y)
    if(text==='2027'){
      const end=w/2+bounds.width/2
      c.font='bold '+size*.55+'px serif'
      c.fillText('，',end+size*.18,y)
    }
  }
  const gap=Math.min(h*.108,fs*.79)
  line('2027',h*.418-gap,fs*1.5,'bold '+fs*1.5+'px Georgia, "Times New Roman", serif')
  line('新年快乐',h*.418+gap,fs,fs+'px Brush, "STKaiti", "KaiTi", serif')
  const maskData=c.getImageData(0,0,w,h).data
  const points=[],step=Math.max(1.35,fs/37)
  for(let y=h*.1;y<h*.7;y+=step){
    for(let x=0;x<w;x+=step){
      const px=x+(rand()-.5)*step*.86,py=y+(rand()-.5)*step*.86
      if(maskData[4*(Math.floor(py)*mask.width+Math.floor(px))+3]<85)continue
      const angle=rand()*tau
      points.push({px,py,phase:angle,size:step*(2.4+rand()*1.6),delay:rand()*.33,
        dx:Math.cos(angle)*unit*.085,dy:Math.sin(angle)*unit*.13,hue:rand()<.23?5:0})
    }
  }
  return points
}
function drawLetters(time){
  const glow=clamp((time-4.5)*2)*clamp((7.6-time)*2)
  light(w*.5,h*.4,0,unit*.92,glow*.095)
  for(const p of letters){
    if(time<3.93+p.delay)continue
    const flight=1-ease((time-3.93-p.delay)/.99)
    const fade=clamp((time-7.02-p.delay)/.88)
    const twinkle=.79+.21*Math.sin(time*8+p.phase)
    const k=flight*(1-flight)*3+fade
    const x=p.px+(w*.5-p.px)*flight+p.dx*k
    const y=p.py+(h*.38-p.py)*flight+p.dy*k+h*.16*fade**2
    light(x,y,p.hue,p.size*twinkle,(1-fade)*twinkle)
    if(p.phase<.35)light(x,y,5,p.size*2.9,clamp((twinkle-.91)*10)*(1-fade))
    if(p.phase<.08 && glow>0){
      const k=clamp((Math.sin(time*5+p.delay*70)-.67)*3)*glow
      const len=p.size*k
      ctx.globalAlpha=k*.9
      ctx.fillStyle='#fff8cc'
      ctx.fillRect(x-len,y-.45,len*2,.9)
      ctx.fillRect(x-.45,y-len,.9,len*2)
    }
  }
}
function resize(){
  w=canvas.clientWidth;h=canvas.clientHeight
  const dpr=Math.min(2,devicePixelRatio,2200/Math.max(w,h))
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  ctx.setTransform(dpr,0,0,dpr,0,0)
  ctx.globalCompositeOperation='lighter'
  unit=Math.min(w*1.2,h)
  stars=Array.from({length:Math.min(480,Math.round(w*h/2400))},()=>[rand()*w,rand()*h*.83,rand()**3*9+2,rand()*tau])
  bursts=score.map(shell)
  letters=null
}
function draw(time){
  ctx.clearRect(0,0,w,h)
  for(const [x,y,size,phase] of stars)light(x,y,phase<2?5:2,size,.45+.24*Math.sin(phase+time*1.4))
  for(const s of bursts)drawShell(s,time)
  if(time>=3.93){
    letters??=makeLetters()
    drawLetters(time)
  }
}
function finish(immediate){
  if(!active)return
  active=false
  cancelAnimationFrame(raf)
  removeEventListener('resize',resize)
  removeEventListener('keydown',escapeShow)
  document.removeEventListener('visibilitychange',visibility)
  document.body.classList.remove('opening')
  show.inert=true
  const end=()=>{
    show.hidden=true
    document.body.classList.remove('arrival')
    canvas.width=canvas.height=0
    letters=bursts=stars=null
  }
  if(immediate||reduced.matches)end()
  else{
    document.body.classList.add('arrival')
    cleanup=setTimeout(end,1200)
  }
}
function escapeShow(e){if(e.key==='Escape')finish(true)}
function visibility(){
  if(document.hidden)paused=performance.now()
  else if(paused!=null){
    start+=performance.now()-paused
    paused=null
  }
}
function tick(now){
  if(!active)return
  if(paused==null){
    const t=Math.max(0,(now-start)/1000)
    if(t>=(reduced.matches?2.8:8.05)){finish(false);return}
    try{draw(reduced.matches?(t<1?1.83:5.59):t)}
    catch(err){console.error(err);finish(true);return}
  }
  raf=requestAnimationFrame(tick)
}
function play(){
  if(!ctx){show.hidden=true;document.body.classList.remove('opening');return}
  clearTimeout(cleanup)
  document.body.classList.remove('arrival')
  document.body.classList.add('opening')
  show.hidden=false;show.inert=false;active=true
  start=performance.now();paused=document.hidden?start:null
  resize()
  addEventListener('resize',resize)
  addEventListener('keydown',escapeShow)
  document.addEventListener('visibilitychange',visibility)
  tick(start)
}
skip.onclick=()=>finish(true)
document.querySelector('#replayShow').onclick=()=>{
  document.querySelector('#info').close()
  play()
}
play()
