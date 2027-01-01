// Only the uploaded ink layer is used for the script. All coordinates are in source pixels.
export const blessings=['马上有钱','月经正常，身体健康','成为自己','万事顺遂','心想事成']
const inkWindows=[
  [468,295,144,1160],[408,336,264,1100],[470,345,140,1084],
  [449,180,148,1078],[466,94,148,1304]
]
const inks=new Map()
function canvas(width,height){
  return Object.assign(document.createElement('canvas'),{width,height})
}
async function image(src){
  const img=new Image()
  img.src=src
  await img.decode()
  return img
}
async function readInk(index){
  const original=await image('assets/nushu-'+(index+1)+'.png')
  const [x,y,w,h]=inkWindows[index]
  const layer=canvas(w,h),ctx=layer.getContext('2d')
  ctx.drawImage(original,x,y,w,h,0,0,w,h)
  const pixels=ctx.getImageData(0,0,w,h),data=pixels.data
  // Red separates black ink from all three paper colours. Sample the blank margin
  // of each row to account for gradients, including the overhanging first stroke.
  for(let row=0;row<h;row++){
    const start=row*w*4
    const paper=Math.max(data[start],data[start+(w-1)*4],1)
    for(let p=start;p<start+w*4;p+=4){
      const coverage=1-data[p]/paper
      data[p+3]=coverage<.06?0:Math.round(255*coverage)
      data[p]=26;data[p+1]=20;data[p+2]=18
    }
  }
  ctx.putImageData(pixels,0,0)
  return layer
}
function ink(i){
  if(!inks.has(i))inks.set(i,readInk(i).catch(e=>{inks.delete(i);throw e}))
  return inks.get(i)
}
function fit(ctx,img,cx,cy,w,h){
  const ratio=Math.min(w/img.width,h/img.height)
  const width=img.width*ratio,height=img.height*ratio
  ctx.drawImage(img,cx-width/2,cy-height/2,width,height)
}
function box(c,x,y,w,h,r,fill,stroke,lw=2){
  c.beginPath();c.roundRect(x,y,w,h,r)
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.stroke()}
}
function text(c,str,x,y,size,font,color,max){
  c.fillStyle=color;c.font=size+'px '+font+',serif'
  c.textAlign='center';c.textBaseline='middle'
  c.fillText(str,x,y,max)
}
const gold='#ffda91',paper='#fff5dc',red='#a02a23',blue='#152f52'
function star(c,x,y,r,color){
  c.save();c.translate(x,y);c.fillStyle=color
  c.beginPath();c.moveTo(0,-r)
  for(let k=0;k<4;k++){
    c.quadraticCurveTo(r*.09,-r*.09,r,0)
    c.rotate(Math.PI/2)
  }
  c.fill();c.restore()
}
function flower(c,x,y,r){
  c.save();c.translate(x,y);c.rotate(x)
  for(let k=0;k<5;k++){
    c.rotate(2*Math.PI/5);c.beginPath();c.ellipse(0,-r*.58,r*.43,r*.51,0,0,Math.PI*2)
    c.fillStyle=k%2?'#ffeed0':'#ffd7a9';c.fill()
  }
  for(let k=0;k<10;k++){
    c.rotate(Math.PI/5);c.fillStyle='#a43925';c.beginPath();c.arc(0,-r*.32,r*.055,0,Math.PI*2);c.fill()
  }
  c.restore()
}
function branch(c){
  c.save();c.strokeStyle='#eab96f';c.lineCap='round'
  for(const [width,d] of [[6,'M0 360 Q126 308 150 186 L206 127'],[3,'M87 302 Q94 215 47 161 M148 194 Q132 136 147 113 M102 290 L189 258 L235 210 M51 332 L125 344']]){
    c.lineWidth=width;c.stroke(new Path2D(d))
  }
  for(const [x,y,r] of [[84,268,28],[55,177,15],[147,115,13],[197,137,27],[150,205,19],[196,249,20],[230,215,10],[117,345,12]])flower(c,x,y,r)
  c.restore()
}
function texture(c,w,h){
  let seed=47
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let k=0;k<w*h/38;k++){
    c.fillStyle=k%2?'#ffedbc24':'#600d1012'
    c.fillRect(random()*w,random()*h,random()*3,random()*3)
  }
}
export async function wishCard(index,small=false){
  const script=await ink(index)
  const w=small?310:800,h=1200,c=canvas(w,h).getContext('2d')
  const bg=c.createLinearGradient(0,0,w,h)
  bg.addColorStop(0,'#981e22');bg.addColorStop(.5,'#c83b2e');bg.addColorStop(1,'#8b171d')
  box(c,0,0,w,h,0,bg)
  box(c,16,16,w-32,h-32,8,null,gold,small?5:2)
  if(!small){
    box(c,28,28,w-56,h-56,10,null,'#e4a55c',1.5)
    for(const [x,y] of [[48,48],[752,48],[48,1152],[752,1152]])star(c,x,y,16,gold)
    branch(c)
    c.save();c.translate(w,h-117);c.rotate(Math.PI);branch(c);c.restore()
    for(const [x,y,r] of [[156,427,21],[202,690,11],[93,728,21],[155,917,15],[645,285,12],[705,458,22],[597,510,12],[645,735,21],[228,380,9],[570,805,9]])star(c,x,y,r,gold)
    text(c,'冬 日 邮 局   ·   二 〇 二 七',400,84,26,'serif',gold,520)
    text(c,blessings[index],400,1059,64,'Brush',paper,664)
    text(c,'女 书 祝 福    /    0'+(index+1),400,1131,23,'serif',gold,540)
  }
  const x=w/2,y=small?600:554,r=small?110:136,height=small?954:848
  box(c,x-r-8,y-height/2-8,r*2+16,height+16,r+8,null,gold,small?4:2)
  box(c,x-r,y-height/2,r*2,height,r,paper)
  texture(c,w,h)
  fit(c,script,x,y,r*2-22,height-112)
  if(small){
    flower(c,x,71,31);star(c,x,1128,32,gold)
  }
  return c.canvas
}

export async function keepsake({name,yearWish,picture,volumes}){
  const c=canvas(1080,1500).getContext('2d')
  const [winter,script,photo]=await Promise.all([image('assets/winter.webp'),ink(yearWish),picture?image(picture.src):null])
  box(c,0,0,1080,1500,0,paper)
  texture(c,1080,1500)
  c.drawImage(winter,0,0,1080,608)
  box(c,20,20,1040,1460,6,null,'#dbac68',3)
  box(c,30,30,1020,1440,4,null,'#dbac68',1)
  text(c,'冬 日 邮 局     /     年 末 纪 念',299,132,30,'serif',gold,450)
  text(c,'给'+name,299,247,85,'Brush',paper,454)
  text(c,'2026  —  2027',299,352,65,'Script',gold,450)
  star(c,299,434,16,gold)
  if(photo){
    c.save()
    c.shadowColor='#43261530';c.shadowBlur=20;c.shadowOffsetY=10
    box(c,80,563,920,574,3,'#fffcf2')
    c.restore()
    fit(c,photo,540,849,880,530)
    c.save();c.translate(540,563);c.rotate(-.055)
    box(c,-107,-25,214,50,1,'#e2bb79cc')
    c.restore()
    if(picture.caption)text(c,picture.caption,540,1196,39,'Brush',blue,900)
  }else{
    text(c,'送给你的书',540,708,54,'Brush',red,840)
    const books=await Promise.all(volumes.map(v=>v.cover?image(v.cover):null))
    const col=912/volumes.length
    volumes.forEach((v,i)=>{
      const x=84+col*(i+.5)
      if(books[i])fit(c,books[i],x,944,col-60,345)
      else{box(c,x-113,781,226,326,8,red);text(c,v.title,x,940,35,'Brush',paper,202)}
      text(c,v.title,x,1167,32,'serif',blue,col-16)
    })
  }
  c.strokeStyle='#cda16b';c.setLineDash([6,10]);c.beginPath();c.moveTo(90,1250);c.lineTo(990,1250);c.stroke();c.setLineDash([])
  box(c,104,1274,102,166,6,red)
  box(c,110,1280,90,154,4,paper,gold)
  fit(c,script,155,1357,75,137)
  text(c,'新年快乐，祝你尽兴，祝你幸运。',606,1317,38,'serif',blue,716)
  text(c,blessings[yearWish],603,1398,60,'Brush',red,660)
  star(c,257,1396,14,'#c99950');star(c,946,1396,14,'#c99950')
  return c.canvas
}
