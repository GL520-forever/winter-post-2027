import {generalGreeting} from './poetry.js'
const $=s=>document.querySelector(s)
const editor=$('#editor')
let key='',current='',photos=[],friends=[],letters=[],dirty=false,timer,loading=false
const fields=['name','from','events','book','poem','letter','plan','songNote']
const normal=name=>name.normalize('NFKC').replace(/\s/g,'').toLowerCase()
let cardNames=new Set()
const nameField=editor.elements.namedItem('name')
$('#commonText').textContent=generalGreeting
function updateCard(){
  const name=normal(nameField.value)
  const personal=cardNames.has(name)
  $('#personalCard').hidden=!personal
  $('#commonCard').hidden=!name||personal
  $('#storyLabel').hidden=!personal||selectedBooks().length>0
  for(const field of ['letter','poem','phrase','songNote'])editor.elements.namedItem(field).disabled=!personal
  const phrase=$('#newPhrase')
  const keep=phrase.dataset.owner===name
  phrase.required=personal&&!keep
  phrase.placeholder=keep?'已设置，留空沿用原暗语':'输入一首约好的歌名'
}
nameField.addEventListener('input',updateCard)
const slots=Array.from(document.querySelectorAll('#shelf select'))
const selectedBooks=()=>slots.map(s=>s.value).filter(Boolean)
let bookNotes={}
const noteFields=slots.map((s,i)=>{
  const label=document.createElement('label'),caption=document.createElement('small')
  const note=document.createElement('textarea')
  note.maxLength=300
  note.oninput=()=>bookNotes[s.value]=note.value
  label.append(caption,note)
  label.hidden=true
  s.after(label)
  return {label,caption,note}
})
function updateShelf(){
  const chosen=selectedBooks()
  $('#storyLabel').hidden=chosen.length>0||$('#personalCard').hidden
  slots.forEach((s,i)=>{
    s.dataset.previous=s.value
    const {label,caption,note}=noteFields[i]
    label.hidden=!s.value
    caption.textContent=s.value?'《'+s.selectedOptions[0].dataset.title+'》赠语（可选）':''
    note.placeholder=s.selectedOptions[0]?.dataset.summary||'可填写赠语'
    note.value=bookNotes[s.value]||''
  })
}
$('#shelf').onchange=({target})=>{
  const other=slots.find(s=>s!==target&&s.value===target.value)
  if(other && target.value)other.value=target.dataset.previous||''
  updateShelf()
}
const element=(type,str='')=>Object.assign(document.createElement(type),{textContent:str})
function say(s){
  clearTimeout(timer);$('#message').textContent=s
  timer=setTimeout(()=>$('#message').textContent='',4500)
}
async function request(path,data={}){
  const r=await fetch('https://jllvcbogwzdljvjgrlrz.supabase.co/functions/v1/mail/admin/'+path,{method:'POST',headers:{'X-Post-Key':key,'Content-Type':'application/json'},body:JSON.stringify(data)})
  if(r.status===403){$('.wrap').hidden=true;$('#login').hidden=false}
  const obj=await r.json()
  if(!r.ok)throw Error(obj.error)
  return obj
}
async function refresh(){
  const response=await request('list')
  if(!slots[0].options.length){
    slots.forEach((s,i)=>{
      s.add(new Option(['第一本','第二本','第三本'][i]+' · 未选择',''))
      for(const b of response.books){
        const option=new Option(b.title+' · '+b.author,b.key)
        option.dataset.title=b.title
        option.dataset.summary=b.summary||''
        s.add(option)
      }
    })
    $('#shelf').hidden=!response.books.length
  }
  cardNames=new Set(response.closeFriends.map(normal))
  updateCard()
  friends=response.friends;letters=response.letters
  $('#login').hidden=true;$('.wrap').hidden=false
  $('#mail').textContent='查看往事与回信（'+letters.length+'）'
  showFriends();showLetters()
}
function showFriends(){
  $('#friends').replaceChildren()
  for(const [i,f] of friends.entries()){
    if(!normal(f.name).includes(normal($('#search').value)))continue
    const status=cardNames.has(normal(f.name))?(f.ready?'已写信':'待写信'):'统一祝福'
    const b=element('button',f.name+' · '+status+' · '+f.id.slice(-4))
    if(f.id===current)b.className='active'
    b.onclick=async()=>{
      if(!canLeave())return
      try{edit(await request('read',{id:f.id}))}catch(e){say(e.message)}
    }
    $('#friends').append(b)
  }
  if(!friends.length)$('#friends').textContent='还没有写好的信。'
}
function showLetters(){
  $('#letters').replaceChildren()
  if(!letters.length)$('#letters').textContent='暂时没有收到往事或回信。'
  for(const r of letters){
    const item=element('article')
    item.append(element('strong',r.name+(r.kind==='memory'?' · 往事':' · 回信')),element('small',new Date(r.time).toLocaleString('zh-CN')+' · '+(r.id?'专属信件 '+r.id.slice(-4):'普通入口')),element('p',r.message))
    $('#letters').append(item)
  }
}
function canLeave(){
  return !loading && (!dirty || confirm('放弃尚未保存的内容吗？'))
}
function edit(gift={}){
  dirty=false
  $('#inbox').hidden=true;editor.hidden=false
  current=gift.id||''
  $('#title').textContent=current?'修改新年信':'写一封新年信'
  $('#save').textContent=current?'保存修改':'保存并生成链接'
  for(const f of fields)editor.elements.namedItem(f).value=gift[f]||''
  $('#newPhrase').value=''
  $('#newPhrase').dataset.owner=gift.hasPhrase?normal(gift.name):''
  updateCard()
  bookNotes={...gift.bookNotes}
  slots.forEach((s,i)=>s.value=gift.shelf?.[i]||'')
  updateShelf()
  photos=gift.photos||[]
  $('#hideAlbum').checked=!!gift.hideAlbum
  showPhotos();showFriends()
  $('.share').hidden=!current
  $('#preview').href=$('#url').value=new URL('./',location.href).href+'#'+current
  $('#local').hidden=!['127.0.0.1','localhost','[::1]'].includes(location.hostname)
  editor.scrollIntoView({block:'start'})
}
function showPhotos(){
  $('#photos').replaceChildren()
  photos.forEach((p,i)=>{
    const row=element('div'),img=element('img'),note=element('input'),remove=element('button','移除')
    img.src=p.src;note.placeholder='照片说明';note.maxLength=90;note.value=p.note
    note.oninput=()=>p.note=note.value
    remove.type='button'
    remove.onclick=()=>{photos.splice(i,1);dirty=true;showPhotos()}
    row.append(img,note,remove);$('#photos').append(row)
  })
}
async function shrink(file){
  const img=new Image()
  img.src=URL.createObjectURL(file)
  try{
    await img.decode()
    const scale=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight))
    const canvas=element('canvas')
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale))
    canvas.height=Math.max(1,Math.round(img.naturalHeight*scale))
    const context=canvas.getContext('2d')
    context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height)
    context.drawImage(img,0,0,canvas.width,canvas.height)
    return canvas.toDataURL('image/jpeg',.82)
  }finally{URL.revokeObjectURL(img.src)}
}
$('#files').onchange=async e=>{
  const files=Array.from(e.target.files);e.target.value=''
  if(photos.length+files.length>8)return say('每封信最多放 8 张照片。')
  loading=$('#save').disabled=e.target.disabled=true
  try{
    for(const file of files)photos.push({src:await shrink(file),note:''})
  }catch{say('有照片打不开，请换成 JPG 或 PNG 再试。')}
  finally{showPhotos();loading=$('#save').disabled=e.target.disabled=false}
}
$('#copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('#url').value);say('链接已复制。')}
  catch{$('#url').select();say('链接已选中，请手动复制。')}
}
$('#new').onclick=()=>{if(canLeave())edit()}
$('#mail').onclick=()=>{
  if(loading)return
  if(!$('#inbox').hidden){$('#inbox').hidden=true;editor.hidden=false;return}
  $('#inbox').hidden=false;editor.hidden=true
  refresh().catch(e=>say(e.message))
}
$('#refresh').onclick=()=>refresh().catch(e=>say(e.message))
$('#search').oninput=showFriends
editor.oninput=()=>dirty=true
editor.onsubmit=async e=>{
  e.preventDefault()
  if(loading)return
  const original=friends.find(f=>f.id===current)
  if(original && normal(original.name)!==normal(nameField.value) && editor.elements.namedItem('letter').value.trim()){
    const warning=$('#personalCard').hidden?'改名后这封私人信件将被移除，确定保存吗？':'确定把这封信改给另一位朋友吗？'
    if(!confirm(warning))return
  }
  loading=$('#save').disabled=true
  editor.inert=true
  try{
    const shelf=selectedBooks()
    const gift={...Object.fromEntries(new FormData(editor)),photos,id:current,shelf,hideAlbum:$('#hideAlbum').checked,
      bookNotes:Object.fromEntries(shelf.map(k=>[k,(bookNotes[k]||'').trim()]))}
    const {id}=await request('save',gift)
    edit({...gift,id,hasPhrase:cardNames.has(normal(gift.name))})
    say('已经保存，链接在信件上方。')
    await refresh()
  }catch(e){say(e.message)}
  finally{loading=$('#save').disabled=editor.inert=false}
}
$('#login').onsubmit=async e=>{
  e.preventDefault();key=$('#key').value.trim()
  try{await refresh()}catch(e){say(e.message)}
}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})
refresh().catch(e=>{if($('#login').hidden)say(e.message)})

