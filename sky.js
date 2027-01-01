const canvas=document.querySelector('#sky'), ctx=canvas.getContext('2d')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const flakes=[], lights=[]
let w,h,frame,last=0
function resize(){
  const dpr=Math.min(devicePixelRatio,2)
  w=innerWidth;h=innerHeight
  canvas.width=w*dpr;canvas.height=h*dpr
  ctx.scale(dpr,dpr)
  flakes.length=0
  for(let i=0;i<Math.min(140,w*h/8500);i++)flakes.push({x:Math.random()*w,y:Math.random()*h,r:Math.random()*1.8+.4,phase:Math.random()*6})
  paint(0)
}
function paint(t){
  cancelAnimationFrame(frame)
  const dt=Math.max(0,Math.min((t-last)*.001,.04))
  last=t;ctx.clearRect(0,0,w,h)
  if(!reduced.matches) for(const f of flakes){
    f.y=(f.y+dt*(9+f.r*12))%h;f.x=(f.x+dt*12*Math.sin(t/1600+f.phase)+w)%w
    ctx.beginPath();ctx.fillStyle='rgba(255,251,241,'+(.16+f.r*.15)+')'
    ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fill()
  }
  for(let i=lights.length-1;i>=0;i--){
    const p=lights[i]
    p.age+=dt
    if(p.age>p.life){lights.splice(i,1);continue}
    const a=p.age
    if(a<0)continue
    const k=reduced.matches ? .5 : a
    const scale=(1-Math.exp(-2.7*k))*.42
    const x=p.x+p.vx*scale,y=p.y+p.vy*scale+53*k*k
    ctx.globalAlpha=1-(a/p.life)**2
    ctx.strokeStyle=p.color;ctx.lineWidth=2.35
    ctx.lineCap='round'
    ctx.shadowColor=p.color;ctx.shadowBlur=5
    ctx.beginPath();ctx.moveTo(x,y)
    ctx.lineTo(x-p.vx*.11*Math.exp(-2.2*k),y-p.vy*.11*Math.exp(-2.2*k)-6*k)
    ctx.stroke();ctx.shadowBlur=0
    ctx.fillStyle='#fff8cf'
    ctx.fillRect(x-1,y-1,2,2)
  }
  ctx.globalAlpha=1
  if(!reduced.matches||lights.length) frame=requestAnimationFrame(paint)
}
export function bloom(x,y,delay=0){
  const color=['#ff9589','#ffdf92','#a6dcff'][Math.floor(Math.random()*3)]
  for(let i=0;i<72;i++){
    const v=(.45+.55*Math.random())*Math.min(w*.65,420)
    lights.push({x,y,age:-delay,life:1+Math.random()*.55,color:i%3?color:'#fff5c5',vx:v*Math.cos(i*2.4),vy:v*Math.sin(i*2.4)})
  }
  if(lights.length>750)lights.splice(0,lights.length-750)
  if(reduced.matches)paint(performance.now())
}
export function celebrate(){
  bloom(w*.19,h*.25);bloom(w*.8,h*.33,.42);bloom(w*.52,h*.2,.9)
}
addEventListener('resize',resize)
reduced.addEventListener('change',resize)
addEventListener('click',e=>{
  if(!e.target.closest('a,button,form,dialog,input,textarea,.paper,.book,.photo')) bloom(e.clientX,e.clientY)
})
resize()
