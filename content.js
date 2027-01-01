export const books = [
  {title:'慢一点的钟',chapters:[
    ['借一分钟','街角有一家修钟铺。店门口挂着一张小纸条，写着「如果你赶时间，可以借一分钟」。\n\n新年前夜，一个姑娘跑进店里。她的末班车快开了。店主拉开抽屉，给她一颗小小的铜扣，让她上车再按。'],
    ['车窗','姑娘赶上了车。她不再着急，还是好奇地按了一下。\n\n窗外的雪忽然停在半空。她看见公交站牌下，一位老先生踮起脚，正要替老伴拂去帽尖上的一小撮雪。车窗慢慢起了雾。'],
    ['归还','第二天，她把铜扣还了回去。「原来这一分钟，是留给我看窗外的呀。」\n\n店主点点头，把扣子缝回了她大衣的袖口。\n\n后来每次出门，扣上袖口，她都会抬头看一眼天。'] ]},
  {title:'海的回信',chapters:[
    ['寄信','她住在离海很远的山里。每天散步，她都挑一块最圆的石头，写上一件今天开心的小事，放进溪水里。\n\n「山茶开了。」「今天我学会了吹口哨。」「有人把我落在车上的伞送回来了。」'],
    ['邮差','一连三个月，没有回信。她问溪水，海是不是太忙了？\n\n溪水说，海看了你的信，高兴得不得了。只是石头太重，没法往上游寄。它托别的邮差去了。'],
    ['到达','傍晚，第一场雪落了下来。一片雪花停在她鼻尖上，很快就化成了一小滴水。\n\n她尝了尝，笑了。在窗台上铺开一块深蓝色的布，接住一封又一封，来自远方的小小回信。'] ]},
  {title:'星期天的灯',chapters:[
    ['空房间','阁楼里有一盏旧台灯。搬家那天，她试了所有插座，都没能点亮它。\n\n到了星期天，朋友来帮忙拆纸箱。两个人坐在地板上吃橘子，灯忽然亮了。'],
    ['修理手册','她给灯换过灯泡，查过电线，甚至对它说过三次拜托。都没有用。\n\n后来她在灯座下找到半张手写的说明书。上面只有一行字，「请把一段不赶时间的下午，放在灯下。」'],
    ['灯亮了','这个星期天，朋友去了远方。她一个人煮了茶，挑出一张喜欢的唱片，给猫梳了很久的毛。\n\n天暗下来的时候，她正坐在灯下，写信告诉朋友，这盏灯终于学会了陪她独处。'] ]}
]
const album=['海风把头发吹乱了，我们谁也没想起来整理。','最后一口草莓蛋糕，照例被你分成了两半。','那天拍了好多张，最喜欢的还是这张笑场。','只有一把伞，还故意绕了远路。']
const demos={
  '小满':{book:'1',photos:[2,1,0],events:'去海边等日落｜太阳下山以后，我们又在堤岸上坐了一个小时，聊各自小时候的糗事。\n野餐时拍照｜你拿相机挡脸，我举着半块三明治。那是我们的第一张合照。\n分一块草莓蛋糕｜你说一人一半，偷偷把有草莓的那一半推给了我。'},
  '阿梨':{book:'2',photos:[1,3],events:'书店里躲雨｜本来只想待十分钟，后来一直聊到店员来收杯子。\n共撑一把伞｜回家才发现我们各自湿了半边肩膀。'}
}
// Use the writer's own salutation in both the reader and the saved card.
export function letterParts(name,letter){
  const opening=letter.match(/^([^\r\n]{1,24}[，,]\s*新年快乐[！!])(?:\r?\n)+/)
  return opening
    ? {heading:opening[1],text:letter.slice(opening[0].length)}
    : {heading:'致'+name,text:letter}
}
export function personalize(name,profile){
  const demo=!profile&&Object.hasOwn(demos,name)?demos[name]:null
  const meta=profile||demo||{}
  const n=[...name].reduce((a,c)=>(a*31+c.codePointAt(0))>>>0,0)
  const book=Number(meta.book||n%books.length)
  return {...meta,name:meta.name||name,demo:!!demo,book:books[book]||books[0],
    poem:meta.poem||'',letter:meta.letter||'',
    from:meta.from||'简一',events:(meta.events||'').split('\n').filter(Boolean).map(s=>s.split(/[|｜]/)),
    photos:demo?demo.photos.map(tile=>({tile,note:album[tile]})):meta.photos||[]}
}
