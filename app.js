import {blessings,wishCard,keepsake} from './cards.js'
import './overture.js'
import {books,personalize,letterParts} from './content.js'
import {greeting,generalGreeting,morning,snippets,surprisesFor} from './poetry.js'
import {celebrate,bloom} from './sky.js'
const $=s=>document.querySelector(s)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const button=(action,label,style='primary')=>`<button class="${style}" data-action="${action}">${label}</button>`
const next=label=>button('next',label)
const stamp=()=>Array.from(crypto.getRandomValues(new Uint8Array(20)),v=>v.toString(16).padStart(2,'0')).join('')
const id=location.hash.slice(1)
const commonPages=[['新年祝福',newYear],['相册',album],['往事',events],['赠书',book],['女书',nushu]]
let pages
let chapter=0,g,state={},timer,playing=false
const page=$('#page'),audio=$('#audio')
if(id)$('#examples').hidden=true
function toast(msg){
  $('#toast').textContent=msg
  clearTimeout(timer)
  timer=setTimeout(()=>$('#toast').textContent='',3200)
}
async function post(url,body){
  const r=await fetch('https://jllvcbogwzdljvjgrlrz.supabase.co/functions/v1/mail/'+url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  if(!r.headers.get('content-type')?.includes('json'))throw Error('没有连上邮局，请稍后再试。')
  const result=await r.json()
  if(!r.ok)throw Error(result.error)
  return result
}
function musicState(){
  playing=!audio.paused
  const label=playing?'暂停音乐':'播放音乐'
  const icon=$('#music')
  icon.setAttribute('aria-pressed',playing)
  icon.setAttribute('aria-label',label)
  icon.title=label
  if($('#listen'))$('#listen').textContent=playing?'Ⅱ  暂停《落雪来信》':'▷  听《落雪来信》'
}
function music(){
  if(!playing){audio.volume=.68;audio.play().catch(()=>toast('配乐暂时无法播放，请稍后再试。'))}
  else audio.pause()
}
audio.onplay=audio.onpause=musicState
$('#music').onclick=music
$('#about').onclick=()=>{
  $('#understood').textContent=g?'继续读信':'去拆信'
  $('#examples').hidden=!!id||!!g
  $('#info').showModal()
}
$('.close').onclick=$('#understood').onclick=()=>$('#info').close()
const phrase=$('#phrase'),reveal=$('#reveal')
function maskPhrase(show){
  reveal.setAttribute('aria-pressed',String(show))
  reveal.textContent=show?'隐藏':'显示'
}
function askPhrase(needed){
  $('#phraseEntry').hidden=!needed
  $('#name').enterKeyHint=needed?'next':'go'
  $('.intro').textContent=needed?'填上名字和约好的歌名，拆开这封信。':'有一份为你准备的惊喜，等你来拆。'
}
reveal.onclick=()=>{maskPhrase(reveal.getAttribute('aria-pressed')!=='true');phrase.focus()}
if(id)post('envelope',{id}).then(data=>askPhrase(data.locked)).catch(()=>{})
$('#name').oninput=()=>{
  $('#notice').textContent=''
  if(!id)askPhrase(false)
  phrase.value=''
  maskPhrase(false)
}
phrase.oninput=()=>$('#notice').textContent=''
window.addEventListener('pageshow',event=>{if(event.persisted&&g?.showCard)location.reload()})
$('#home').onclick=e=>{
  e.preventDefault()
  if((state.draft||state.recollection)&&!confirm('返回邮局会清空还没寄出的内容，确定返回吗？'))return
  location.reload()
}
window.addEventListener('hashchange',()=>location.reload())
$('#open').onsubmit=async e=>{
  e.preventDefault()
  const name=$('#name').value.trim()
  if(!name){
    $('#notice').textContent='先写上名字，我才能找到你的信。'
    return $('#name').focus()
  }
  if(!$('#phraseEntry').hidden&&!phrase.value.trim()){
    $('#notice').textContent='请输入我们约好的歌名。'
    return phrase.focus()
  }
  if($('#openButton').disabled)return
  $('#openButton').disabled=true
  try{
    const entered=phrase.value.trim()
    const data=await post('open',{id,name,phrase:entered})
    if(data.locked){
      askPhrase(true)
      return phrase.focus()
    }
    phrase.value=''
    maskPhrase(false)
    const {profile,selection:bookshelf,preview,showCard,access}=data
    const selection=bookshelf||preview
    g={...personalize(name,profile),selection,showCard,additions:profile?.additions||[],additionsLinked:!!profile,greeting:showCard?greeting:generalGreeting}
    pages=commonPages.filter(([,view])=>!g.hideAlbum||view!==album)
    if(showCard)pages.push(['贺卡',card])
    g.surprises=surprisesFor(selection?.volumes,books.indexOf(g.book),g.hideAlbum)
    state={access,photo:0,leaf:0,blessing:null,draft:'',stamp:stamp(),entry:0,recollection:'',memoryStamp:stamp()}
    // Use only the title this reader already supplied, never a public song list.
    if(showCard&&g.songNote)state.songTitle=entered.normalize('NFKC').replace(/[\s《》〈〉「」“”]/gu,'')
    $('#welcome').hidden=true
    $('#journey').hidden=false
    document.body.classList.add('inside')
    go(0);celebrate()
  }catch(err){$('#notice').textContent=err.message}
  finally{$('#openButton').disabled=false}
}
function go(index){
  if(!pages[index])return
  if(index!==chapter)state.composing=false
  chapter=index
  $('#chapters').innerHTML=pages.map(([c],i)=>`<button data-action="go-${i}" ${i===chapter?'aria-current="step"':''}>${c}</button>`).join('')
  render()
  page.focus({preventScroll:true})
  window.scrollTo(0,0)
}
function render(){
  const active=document.activeElement?.dataset.action
  const view=state.writing && chapter===pages.length-1 ? reply : pages[chapter][1]
  page.innerHTML=view()+`<div class="foot">${chapter>0?button('prev','‹　上一页','textBtn'):''}${g.demo?'<small>示例信件 · 人物与回忆均为虚构</small>':''}</div>`
  for(const [i,btn] of page.querySelectorAll('.wishStrip').entries()){
    wishCard(i,true).then(c=>btn.replaceChildren(c)).catch(()=>btn.textContent='第'+(i+1)+'幅')
  }
  if(active)page.querySelector('[data-action="'+active+'"]')?.focus({preventScroll:true})
  page.classList.remove('show');void page.offsetWidth;page.classList.add('show')
}
function newYear(){
  return `<article class="paper newYear">
    <div class="letterhead">
      <h2>致${esc(g.name)}</h2>
      <div class="postage" aria-hidden="true"><span></span><b>冬日邮局<i>2027.01.01</i>✦</b></div>
    </div>
    <div class="greetingText"> ${g.greeting.split('\n').map(line=>`<p>${esc(line)}</p>`).join('')}</div>
    <details class="enclosure">
      <summary><img width="44" src="mark.svg" alt=""><span><b>随信附诗</b><strong>《${morning.title}》</strong></span></summary>
      <div class="longPoem">
        <div class="credits">作者：${morning.author}<br>为你读诗：${morning.reader}</div>
        ${morning.text.split('\n').map(line=>`<p>${esc(line)}</p>`).join('')}
        ${button('fold','收起附诗 ↑','link')}
      </div>
    </details>
    <button class="tune" id="listen" data-action="music">${playing?'Ⅱ  暂停':'▷  听'}《落雪来信》</button>
    ${g.showCard?'':button('saveCard','保存新年祝福','link saveGreeting')}</article>
  <div class="inline actions">${button('fire','✧ 为我放烟花','secondary')}${next(g.hideAlbum?'一起做过的事':'翻开相册')}</div>`
}
function surprise(place,title){
  if(place==='book' && title!==g.surprises.bookmark)return ''
  const poem=snippets[g.surprises[place]]
  if(!poem)return ''
  return `<details class="slip" data-place="${place}" ${state[place+'Open']?'open':''}>
    <summary><span aria-hidden="true">${poem.icon}</span>${poem.hint}</summary>
    <div class="fragment">
      <p>${esc(poem.lines)}</p>
      <cite>${poem.author}《${poem.title}》</cite>
      <div>节选${poem.credit?' · '+poem.credit:''}　<a href="${poem.url}" target="_blank" rel="noreferrer">读原作 ↗</a></div>
    </div>
  </details>`
}
page.addEventListener('toggle',({target})=>{
  if(target.matches('.slip'))state[target.dataset.place+'Open']=target.open
},true)
function album(){
  const p=g.photos[state.photo]
  if(!p)return `<div class="paper"><p class="script">Our memories</p><h2>我们的回忆</h2>
    <p>选一张喜欢的照片，放进我们的相框。</p><label class="frame">${state.local?'<img src="'+state.local+'" alt="你选的合照">':'＋'}<input type="file" accept="image/*" id="photoInput" aria-label="选择照片"></label>
    <small>照片仅在这次浏览中显示，不会上传。${state.local?'点照片可更换。':''}</small>${surprise('album')}</div>${next('一起做过的事')}`
  return `<h2>我们的回忆</h2><figure class="photo">
  ${p.tile!=null?`<div role="img" aria-label="示例合照" class="sample" style="background-position:${p.tile%2*100}% ${Math.floor(p.tile/2)*100}%"></div>`:`<button class="enlarge" data-action="enlarge" aria-label="放大第 ${state.photo+1} 张照片"><img alt="我们的合照" src="${esc(p.src)}"></button>`}
  <figcaption>${esc(p.note)}</figcaption>${surprise('album')}</figure>
  ${g.photos.length>1?`<div class="inline flip"><button class="round" data-action="left" aria-label="上一张照片">‹</button> ${state.photo+1} / ${g.photos.length} <button class="round" data-action="right" aria-label="下一张照片">›</button></div>`:''}${next('一起做过的事')}`
}
const viewer=$('#viewer')
viewer.onclick=()=>viewer.close()
viewer.onclose=()=>viewer.querySelector('img').removeAttribute('src')
function memoryPages(){
  const originals=g.events.map(([caption,note])=>({caption,note,art:g.eventArt?.[caption]}))
  return originals.concat(g.additions.map(caption=>({caption,friend:true})))
}
function events(){
  const entries=memoryPages(),item=entries[state.entry],total=entries.length
  if(state.composing)return `<section class="paper memories composing">
    <p class="script">You & me</p><h2>写一件往事</h2>
    <label for="recollection">你还记得我们一起做过什么？</label>
    <textarea id="recollection" maxlength="600" placeholder="我还记得……" ${state.posting?'readonly':''}>${esc(state.recollection)}</textarea>
    <small>写好寄出后，${g.additionsLinked?'会留在这本回忆册里，':''}我会在写信台收到你的名字和这段话。</small>
    <div class="inline">${button('leaveMemory','先不写了','link')}
    <button data-action="postMemory" class="primary" ${state.posting?'disabled':''}>${state.posting?'寄送中…':'寄出这段回忆'}</button></div>
  </section>`
  const art=Number.isInteger(item?.art)?`<img class="sceneArt" width="242" height="242" alt="" src="assets/memory-${item.art}.webp">`:''
  return `<article class="paper memories">
    <p class="script">You & me</p><h2>一起做过的事</h2>
    ${item?`<div class="memoryLeaf" aria-live="polite">
      ${art}
      ${item.friend?`<small>${esc(g.name)} 写下的往事</small>`:''}
      <p class="memoryCaption ${item.friend?'penned':''}">${esc(item.caption)}</p>
      ${item.note?`<p>${esc(item.note)}</p>`:''}
    </div>`: `<div class="blankLeaf"><img width="66" src="mark.svg" alt=""><p>我们一起做过的事，你最先想起哪一件？</p></div>`}
    ${total>1?`<div class="inline pageTurns"><button data-action="previousMemory" aria-label="上一段往事">‹</button>
      <span>${state.entry+1} / ${total}</span>
      <button data-action="nextMemory" aria-label="下一段往事">›</button></div>`:''}
    ${g.plan?`<div class="plan">下次见面<p>${esc(g.plan)}</p></div>`:''}
    ${state.entry>=g.events.length-1?surprise('events'):''}
    ${button('addMemory',state.recollection?'继续写那段往事':total?'✎　我也写一件':'✎　写下第一件往事','tune memoryInvite')}
  </article>${next('看看我的赠书')}`
}
function volumeRow(v){
  const format=v.format==='pdf'?'PDF':'EPUB'
  const size=v.bytes>=1048576?(v.bytes/1048576).toFixed(1)+' MB':Math.ceil(v.bytes/1024)+' KB'
  return `<li class="volume">
    ${v.cover?`<img class="jacket" src="${esc(v.cover)}" alt="">`:'<span class="jacket"></span>'}
    <div><strong>${esc(v.title)}</strong><span>${esc(v.author)}</span>
      ${v.detail?`<span>${esc(v.detail)}</span>`:''}
    </div>
    ${v.url?`<a class="getBook" href="${esc(v.url)}" download="${esc(v.title)}.${format.toLowerCase()}" aria-label="下载《${esc(v.title)}》 ${format}，${size}">
      <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>下载</span>
      <small>${format} · ${size}</small>
    </a>`:`<small>${format}</small>`}
    ${v.note?`<p class="bookNote">${esc(v.note)}</p>`:''}
    ${surprise('book',v.title)}
  </li>`
}
function book(){
  if(g.selection){
    const {volumes}=g.selection
    const count=['','一','两','三'][volumes.length]
    return `<article class="paper shelf">
      <h2>送给${esc(g.name)}的${count}本书</h2>
      <ul>${volumes.map(volumeRow).join('')}</ul>
      <small>${!volumes[0].url?'从我发给你的专属链接进入，才能下载赠书。':volumes.some(v=>v.format==='pdf')?'PDF 可直接打开，EPUB 请用电子书阅读器打开。':'下载后，用手机或电脑上的 EPUB 阅读器打开。'}</small>
    </article>${next('读女书祝福')}`
  }
  const {title,chapters}=g.book,[heading,body]=chapters[state.leaf-1]||[]
  return `<div class="book ${state.leaf?'':'cover'}">${!state.leaf?`<small>赠予 ${esc(g.name)}</small><h2>${title}</h2>
  <div class="bookArt">✦</div><p>冬日邮局 · 新年短篇</p>${button('read','翻开第一页','secondary')}`:
  `<h2>${heading}</h2><p class="story">${esc(body)}</p><div class="inline flip">${button('back','‹','turn')} ${state.leaf} / ${chapters.length} ${button('read',state.leaf===chapters.length?'↺':'›','turn')}</div>`}</div>
  <div class="inline actions">${button('saveBook','保存赠书','secondary')}${next('读女书祝福')}</div>`
}
const wishViewer=$('#wishViewer')
function nushu(){
  const strips=blessings.map((wish,i)=>`<button class="wishStrip" data-action="blessing-${i}" aria-haspopup="dialog"
    aria-label="打开第${i+1}幅女书${state.blessing===i?'，'+wish:''}">
    </button>`).join('')
  return `<div class="paper wishes"><p class="script">Five wishes</p><h2>藏在女书里的祝福</h2>
    <p>挑一张，看看写了什么。</p>
    <div class="wishStrips">${strips}</div>
    <div id="wishReading">${wishReading()}</div>
    <small>湖南江永的女性曾用女书写信，互诉心事。</small>
  </div>${g.showCard?next('拆开新年贺卡'):finish()}`
}
function wishReading(){
  return state.blessing===null?'':`<h3>${blessings[state.blessing]}</h3>${surprise('nushu')}`
}
async function openWish(index){
  const i=(index+blessings.length)%blessings.length
  state.blessing=i
  const preview=$('.wishArt'),link=$('#saveWish')
  link.removeAttribute('href')
  preview.textContent='正在展开…'
  $('.wishNav span').textContent=`${i+1} / ${blessings.length}`
  if(!wishViewer.open)wishViewer.showModal()
  try{
    await document.fonts.ready
    const art=await wishCard(i)
    if(!wishViewer.open||state.blessing!==i)return
    const img=new Image()
    img.alt='女书书法，'+blessings[i]
    img.src=art.toDataURL('image/png')
    preview.replaceChildren(img)
    link.download='女书 · '+blessings[i]+'.png'
    link.href=img.src
  }catch{preview.textContent='这张卡片没能展开，请重新点开试试。'}
}
$('#wishViewer .close').onclick=()=>wishViewer.close()
$('.wishNav button:first-child').onclick=()=>openWish(state.blessing-1)
$('.wishNav button:last-child').onclick=()=>openWish(state.blessing+1)
wishViewer.onclose=()=>{
  if(!$('#wishReading'))return
  $('#wishReading').innerHTML=wishReading()
  page.querySelectorAll('.wishStrip').forEach((btn,i)=>{
    btn.setAttribute('aria-label',`打开第${i+1}幅女书${state.blessing===i?'，'+blessings[i]:''}`)
  })
}
function reply(){
  return `<div class="paper"><p class="script">Dear friend</p><h2>给${esc(g.from)}的回信</h2>
  <p>写一句祝福，或告诉我你记得的那个瞬间。</p>
  <textarea placeholder="新的一年，我想对你说……" maxlength="600" aria-label="回信内容" id="draft">${esc(state.draft)}</textarea>
  <small>寄出后，邮局主人会收到你的名字和这段话。</small>
  ${button('send','寄出回信')}${button('cancel',g.showCard?'先不寄，回到贺卡':'先不寄，回到女书','link')}</div>`
}
const songCard=$('#songCard')
$('#songCard .close').onclick=()=>songCard.close()
songCard.onclose=()=>{
  $('#songName').textContent=''
  $('#songNote').textContent=''
}
function card(){
  if(!g.letter)return `<article class="paper pending">
    <div class="envelope"><span aria-hidden="true">♥</span></div>
    <h2>致${esc(g.name)}</h2><p>这封信还在路上。</p>
  </article>${finish()}`
  const {heading,text}=letterParts(g.name,g.letter)
  return `<article class="paper card"><div class="banner"></div><h2>${esc(heading)}</h2>
    <p class="wish">${esc(text)}</p>
    <div class="letterFoot">
      ${state.songTitle?`<button class="recordButton" data-action="song" aria-haspopup="dialog"><span class="vinyl" aria-hidden="true"></span>为什么是这首歌？</button>`:''}
      <p class="sign">——${esc(g.from)}</p>
    </div>
    ${g.poem?`<details class="slip"><summary>随卡附诗</summary><div class="fragment"><p>${esc(g.poem)}</p></div></details>`:''}
    ${button('saveCard','保存这封信','link')}</article>${finish()}`
}
function finish(){
  return `${state.sent?'<p class="thanks">回信已寄到冬日邮局，谢谢你。</p>':`<p class="thanks">礼物收下就好，不用回礼。</p>${button('write','我也想写几句','secondary')}`}
    ${button('end','收好礼物 · 看年末纪念卡','primary')}`
}
function download(blob,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob);a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
async function saveCard(){
  const c=document.createElement('canvas'),ctx=c.getContext('2d')
  const image=new Image();image.src='assets/winter.webp'
  await Promise.all([image.decode(),document.fonts.ready])
  c.width=1120
  const wrap=(s,font)=>{
    ctx.font=font
    const lines=[]
    for(const part of s.split('\n')){
      let line=''
      for(const ch of part){
        if(ctx.measureText(line+ch).width>940){lines.push(line);line=''}
        line+=ch
      }
      lines.push(line)
    }
    return lines
  }
  const headline='62px Brush,serif',body='40px serif'
  const {heading,text}=g.showCard?letterParts(g.name,g.letter):{heading:'致'+g.name,text:g.greeting}
  const title=wrap(heading,headline),lines=wrap(text,body),sign=wrap('——'+g.from,body)
  const height=870+title.length*88+(lines.length+sign.length)*73
  if(height>8000){
    return download(new Blob([heading+'\n\n'+text+'\n\n——'+g.from],{type:'text/plain;charset=utf-8'}),'新年信.txt')
  }
  c.height=height
  ctx.fillStyle='#fff7e7';ctx.fillRect(0,0,c.width,c.height)
  ctx.drawImage(image,0,0,1120,630)
  ctx.font='56px Brush,serif';ctx.fillStyle='#fff7e7';ctx.fillText('冬日邮局',138,294)
  ctx.font='45px Script,cursive';ctx.fillStyle='#ffda91';ctx.fillText('Happy New Year',98,370)
  ctx.fillStyle='#162f4c'
  let y=750
  ctx.font=headline
  for(const l of title){ctx.fillText(l,85,y);y+=88}
  ctx.font=body
  for(const l of lines){ctx.fillText(l,85,y+=73)}
  ctx.textAlign='right';y+=40
  for(const l of sign){ctx.fillText(l,1035,y+=73)}
  c.toBlob(b=>b?download(b,g.showCard?'新年贺卡.png':'新年祝福.png'):toast('保存失败，请截图留念。'))
}
function saveBook(){
  const {title,chapters}=g.book
  download(new Blob([`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title><style>body{background:#fff7ea;color:#1a324c;max-width:32em;padding:10%;margin:auto;font:20px/2 serif}h2{margin-top:3em}p{white-space:pre-line}</style><h1>${title}</h1>赠予 ${esc(g.name)}${chapters.map(([h,p])=>'<h2>'+h+'</h2><p>'+p+'</p>').join('')}<hr>冬日邮局`],{type:'text/html;charset=utf-8'}),title+'.html')
}
page.oninput=e=>{
  if(e.target.id==='draft')state.draft=e.target.value
  if(e.target.id==='recollection')state.recollection=e.target.value
}
page.onchange=e=>{
  const file=e.target.files?.[0]
  if(!file)return
  const img=new Image(),src=URL.createObjectURL(file)
  img.onload=()=>{if(state.local)URL.revokeObjectURL(state.local);state.local=src;render()}
  img.onerror=()=>{URL.revokeObjectURL(src);toast('这张照片打不开，换一张试试吧。')}
  img.src=src
}
$('#journey').onclick=async e=>{
  const btn=e.target.closest('[data-action]')
  if(!btn)return
  const [action,index]=btn.dataset.action.split('-'),i=Number(index)
  switch(action){
    case 'go':return go(i)
    case 'next':return go(chapter+1)
    case 'prev':return go(chapter-1)
    case 'music':return music()
    case 'fold':{
      const poem=btn.closest('details')
      poem.open=false
      poem.querySelector('summary').focus({preventScroll:true})
      return poem.scrollIntoView({block:'center'})
    }
    case 'fire':return showFireworks()
    case 'finale':return showFireworks(true)
    case 'song':
      if(!g.showCard||!state.songTitle)return
      $('#songName').textContent='《'+state.songTitle+'》'
      $('#songNote').textContent=g.songNote
      return songCard.showModal()
    case 'enlarge':
      viewer.querySelector('img').src=g.photos[state.photo].src
      return viewer.showModal()
    case 'left':case 'right':state.photo=(state.photo+g.photos.length+(action==='left'?-1:1))%g.photos.length;break
    case 'previousMemory':case 'nextMemory':{
      const n=memoryPages().length
      state.entry=(state.entry+n+(action==='nextMemory'?1:-1))%n
      break
    }
    case 'addMemory':
      state.composing=true;render();return $('#recollection').focus()
    case 'leaveMemory':state.composing=false;break
    case 'postMemory':{
      if(state.posting)return
      const message=state.recollection.trim()
      if(!message){toast('先写下一件我们一起做过的事吧。');return $('#recollection').focus()}
      state.posting=true
      btn.disabled=true
      $('#recollection').readOnly=true
      try{
        await post('memory',{id,name:g.name,message,stamp:state.memoryStamp,access:state.access})
        g.additions.push(message)
        state.entry=memoryPages().length-1
        state.recollection='';state.memoryStamp=stamp();state.composing=false
        toast('这段往事已寄到冬日邮局。')
      }catch(err){toast(err.message)}
      finally{state.posting=false}
      if(pages[chapter][1]===events)go(chapter)
      return
    }
    case 'read':state.leaf=(state.leaf+1)%(g.book.chapters.length+1);break
    case 'back':state.leaf--;break
    case 'blessing':return openWish(i)
    case 'write':state.writing=true;render();return $('#draft').focus()
    case 'cancel':state.writing=false;return go(chapter)
    case 'saveCard':return saveCard().catch(()=>toast('保存失败，请截图留念。'))
    case 'saveBook':return saveBook()
    case 'send':
      if(!state.draft.trim()){toast('还没有写下回信哦。');return $('#draft').focus()}
      btn.disabled=true
      try{
        await post('reply',{id,name:g.name,message:state.draft,stamp:state.stamp,access:state.access})
        state.sent=true;state.writing=false;state.draft=''
        toast('回信已寄到冬日邮局');celebrate();return go(chapter)
      }catch(err){toast(err.message);btn.disabled=false;return}
    case 'end':
      if(state.recollection&&!confirm('还有一段往事没寄出，确定收好礼物吗？'))return
      return showKeepsake()
    case 'prevPrint':case 'nextPrint':
      return displayPrint(action==='nextPrint'?1:-1)
  }
  render()
}
let fireTimer
function showFireworks(finale=false){
  clearTimeout(fireTimer)
  const message=document.createElement('div')
  message.id='sparkWish'
  message.setAttribute('role','status')
  if(finale){
    message.className='farewell'
    for(const words of ['感谢相遇，','2027因为有你更美好，','新年快乐！']){
      const line=document.createElement('span')
      line.textContent=words
      message.append(line)
    }
  }else message.textContent=g.name+'，新年快乐！'
  $('#sparkWish')?.remove()
  document.body.append(message)
  document.body.classList.add('fireworks')
  $('#journey').inert=true
  celebrate()
  for(const [x,y,delay] of [[.29,.32,1.37],[.68,.2,1.86],[.46,.36,2.38]])bloom(innerWidth*x,innerHeight*y,delay)
  if(finale){
    bloom(innerWidth*.22,innerHeight*.37,3.1)
    bloom(innerWidth*.76,innerHeight*.24,3.6)
  }
  fireTimer=setTimeout(()=>{
    document.body.classList.remove('fireworks')
    $('#journey').inert=false
    message.remove()
    if(finale)page.focus({preventScroll:true})
  },finale?5500:3950)
}

function showKeepsake(){
  const photos=g.photos.filter(p=>p.src)
  if(state.local)photos.push({src:state.local})
  const drawings=memoryPages().filter(m=>Number.isInteger(m.art)).map(m=>({
    src:'assets/memory-'+m.art+'.webp',caption:m.caption
  }))
  state.prints=[...photos,...drawings,null]
  state.printIndex=photos.length?state.photo:Math.min(state.entry,drawings.length)
  page.innerHTML=`<section class="souvenir">
    <h2>年末纪念卡</h2>
    <div id="printPreview" aria-live="polite"></div>
    ${state.prints.length>1?`<div class="inline flip">
      <button class="round" data-action="prevPrint" aria-label="上一张纪念卡">‹</button>
      <span id="printCount"></span>
      <button class="round" data-action="nextPrint" aria-label="下一张纪念卡">›</button>
    </div>`:''}
    <a id="savePrint" download="冬日邮局 · 年末纪念卡.png" class="primary">保存年末纪念卡</a>
    <small>也可以长按图片保存</small>
    <div>${button('finale','✧ 再放一场烟花','textBtn')}${button('go-0','再读一遍','textBtn')}</div>
  </section>`
  showFireworks(true)
  scrollTo(0,0)
  displayPrint(0)
}
async function displayPrint(step){
  const count=state.prints.length
  const index=state.printIndex=(state.printIndex+step+count)%count
  const picture=state.prints[index],yearWish=state.blessing??4
  const preview=$('#printPreview'),link=$('#savePrint')
  if($('#printCount'))$('#printCount').textContent='选一张喜欢的　'+(index+1)+' / '+count
  link.removeAttribute('href')
  preview.setAttribute('aria-busy','true')
  try{
    await document.fonts.ready
    const card=await keepsake({name:g.name,yearWish,picture,volumes:g.selection?.volumes||[g.book]})
    if(!preview.isConnected||index!==state.printIndex)return
    const img=new Image()
    img.alt='给'+g.name+'的年末纪念卡，'+(picture?.caption||(picture?'我们的合照':'赠书'))+'，'+blessings[yearWish]
    img.src=card.toDataURL('image/png')
    preview.replaceChildren(img)
    link.href=img.src
  }catch{
    if(index===state.printIndex)preview.innerHTML=button('nextPrint','图片未能加载，点此再试','secondary')
  }finally{
    if(index===state.printIndex)preview.removeAttribute('aria-busy')
  }
}

export async function collectBook(book,onProgress=()=>{},parts=[]){
  const todo=Array.from({length:book.parts},(_,i)=>i).filter(i=>!parts[i]).values()
  let received=parts.filter(Boolean).length
  async function load(i){
    for(let n=0;n<4;n++){
      const controller=new AbortController()
      const timer=setTimeout(()=>controller.abort(),60000)
      try{
        const r=await fetch(book.url+'/'+i,{referrerPolicy:'no-referrer',signal:controller.signal,redirect:'error'})
        if(!r.ok)throw Object.assign(Error('读取失败'),{status:r.status})
        const part=await r.blob()
        if(part.size!==Math.min(1800000,book.bytes-1800000*i))throw Error('文件不完整')
        parts[i]=part
        onProgress(Math.floor(100*++received/book.parts))
        return
      }catch(err){
        if(err.status===403||n===3)throw err
        await new Promise(resolve=>setTimeout(resolve,700*2**n))
      }finally{clearTimeout(timer)}
    }
  }
  let error
  await Promise.all(Array.from({length:3},async()=>{
    for(const i of todo){
      if(error)break
      try{await load(i)}catch(e){error=e}
    }
  }))
  if(error)throw error
  const file=new Blob(parts,{type:book.format==='pdf'?'application/pdf':'application/epub+zip'})
  if(file.size!==book.bytes)throw Error('请再试一次')
  return file
}

const bookTransfers=new Map()
page.addEventListener('click',async e=>{
  const link=e.target.closest('a.getBook')
  if(!link)return
  const book=g.selection.volumes.find(b=>b.url===link.href)
  if(!book||book.parts<=1)return
  e.preventDefault()
  let state=bookTransfers.get(book.url)
  if(state?.busy)return toast('正在下载，请稍候。')
  if(!state){state={parts:[]};bookTransfers.set(book.url,state)}
  state.busy=true
  const label=link.querySelector('span')
  const show=text=>{label.textContent=text;link.setAttribute('aria-label',text+'《'+book.title+'》')}
  show('准备中')
  try{
    const blob=await collectBook(book,p=>show(p+'%'),state.parts)
    link.href=URL.createObjectURL(blob)
    show('再保存')
    link.click()
    toast('文件已备好。如未自动下载，请点「再保存」。')
    bookTransfers.delete(book.url)
  }catch(err){
    show('重试')
    toast(err.status===403?'下载已过期，请重新拆信。':'下载中断了，点重试可接着下载。')
  }finally{state.busy=false}
})
