function norm(s){return s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f’'‘]/g,'').replace(/[\s‐‑–—-]+/g,' ').replace(/(hw|p)\s*(\d+)\b/g,'$1$2').replace(/基尔霍[夫弗]|基尔荷夫|基尔霍芙/g,'基尔霍夫').trim()}
const nav=document.getElementById('nav'),find=document.getElementById('find'),button=document.getElementById('navbtn')
const fields=[...nav.querySelectorAll('details a')].map(a=>{
 const section=document.getElementById(a.hash.slice(1));return {a,section,txt:norm(section.textContent+' '+(section.dataset.keys||''))}
})
function show(){let term=norm(find.value),count=0
 for(const {a,txt} of fields){
 let yes=/^hw\d+$/.test(term)?txt.split(' ').includes(term):txt.includes(term);a.classList.toggle('hidden',!yes);if(yes)count++
 }
 for(const d of nav.querySelectorAll('details')){
 let hit=d.querySelector('a:not(.hidden)');d.classList.toggle('hidden',!hit);d.open=!!(term&&hit)
 }
 document.getElementById('count').textContent=term?count+' 个相关小节':''
}
find.addEventListener('input',show)
button.addEventListener('click',()=>{nav.classList.toggle('show');if(nav.classList.contains('show'))find.focus()})
nav.addEventListener('click',e=>{if(e.target.closest('a'))nav.classList.remove('show')})
let active=null
let scheduled=false
function track(){
 scheduled=false
 const current=fields.find(({section})=>{const b=section.getBoundingClientRect();return b.top<=innerHeight*.31&&b.bottom>innerHeight*.31})
 if(current===active)return
 if(active)active.a.classList.remove('on')
 if(!find.value&&active&&active.a.parentElement!==current?.a.parentElement)active.a.parentElement.open=false
 active=current
 if(!active)return
 const a=active.a
 a.classList.add('on')
 if(!find.value){
  a.parentElement.open=true
  const r=a.getBoundingClientRect()
  if(!nav.matches(':hover')&&nav.offsetWidth&&(r.bottom>innerHeight-28||r.top<6))nav.scrollTop+=r.top-innerHeight*.42
 }
}
function requestTracking(){if(!scheduled){scheduled=true;requestAnimationFrame(track)}}
window.addEventListener('scroll',requestTracking,{passive:true})
window.addEventListener('resize',requestTracking)
window.addEventListener('load',requestTracking)
find.addEventListener('input',()=>{if(!find.value&&active)active.a.parentElement.open=true})
button.addEventListener('click',()=>{if(active&&nav.classList.contains('show')&&!find.value)active.a.scrollIntoView({block:'nearest'})})
requestTracking()

const dict=document.querySelector('#dict'),query=document.querySelector('#query'),entries=document.querySelector('.entries')
const words=[...entries.children].map(e=>({e,text:norm(e.querySelector('.en').textContent+' '+e.querySelector('.cn').textContent)}))
function refine(){
 let q=norm(query.value),n=0
 if(/^kirchhoffs?( laws?)?$/.test(q))q='kirchhoff'
 if(/^基尔霍夫(热)?辐射定律$/.test(q))q='基尔霍夫定律(热辐射)'
 if(/^基尔霍夫电路定律$/.test(q))q='基尔霍夫定律(电路)'
 for(let {e,text} of words){let ok=text.includes(q);e.classList.toggle('hidden',!ok);if(ok)n++}
 document.querySelector('#matches').textContent=n?n+' 条术语　·　点击英文或小节号跳到讲解':'未找到术语，试试更短的关键词'
 entries.scrollTop=0
}
query.addEventListener('input',refine)
document.querySelector('.dictionary').addEventListener('click',()=>{query.value=find.value;dict.showModal();refine();query.focus();query.select()})
document.querySelector('#closeDict').onclick=()=>dict.close()
dict.addEventListener('click',e=>{
 const a=e.target.closest('a')
 if(a){e.preventDefault();dict.close();nav.classList.remove('show');location.hash=a.hash;document.getElementById(a.hash.slice(1)).scrollIntoView()}
 else if(e.target===dict){let r=dict.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dict.close()}
})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dict.open)nav.classList.remove('show')})
query.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();document.querySelector('.entry:not(.hidden) a')?.click()}})


const photo=document.createElement('dialog')
photo.id='photo'
photo.setAttribute('aria-label','查看插图')
photo.innerHTML='<div class="bar"><span>插图<span class="onSmall">　·　左右滑动查看</span></span><button type="button">关闭</button></div><div class="canvas"></div><div class="desc"></div>'
document.body.append(photo)
photo.querySelector('button').onclick=()=>photo.close()
photo.onclick=e=>{if(e.target===photo)photo.close()}
photo.addEventListener('close',()=>{photo.querySelector('.canvas').replaceChildren()})
for(const g of document.querySelectorAll('figure svg')){
 g.setAttribute('tabindex','0');g.setAttribute('role','button')
 g.setAttribute('aria-label','放大插图　'+g.getAttribute('aria-label'))
 function zoom(){
  const c=photo.querySelector('.canvas')
  c.innerHTML=g.outerHTML.replace(/id="v/g,'id="zoomv').replace(/url\(#v/g,'url(#zoomv')
  c.firstElementChild.removeAttribute('tabindex');c.firstElementChild.setAttribute('role','img')
  photo.querySelector('.desc').textContent=g.nextElementSibling.textContent
  photo.showModal();c.scrollTo(0,0)
 }
 g.addEventListener('click',zoom)
 g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();zoom()}})
}


function revealApplication(){
 const element=document.getElementById(location.hash.slice(1))
 const block=element?.closest('details.further')
 if(!block)return
 block.open=true
 block.scrollIntoView({block:'start'})
}
document.addEventListener('click',event=>{
 const link=event.target.closest('a[href^="#"]')
 if(link && link.hash===location.hash)revealApplication()
})
window.addEventListener('hashchange',revealApplication)
window.addEventListener('load',revealApplication)
revealApplication()

;(()=>{
 const box=document.getElementById('poltool')
 if(!box)return
 const q=id=>box.querySelector('#pol'+id),phase=q('phase'),amp=q('amp'),time=q('time')
 const fmt=x=>String(Math.round(x*100)/100).replace('-','−')
 const presets=[...box.querySelectorAll('[data-phase]')]
 const times={0:'0',25:'T/4',50:'T/2',75:'3T/4',100:'T'}
 function update(){
  const deg=+phase.value,a=+amp.value,step=+time.value,r=deg*Math.PI/180,turn=2*Math.PI
  const h=step*turn/100,x=Math.cos(h),y=a*Math.cos(r-h)
  const left=deg>0,linear=!a||deg===0||Math.abs(deg)===180,circular=a===1&&Math.abs(deg)===90
  const shape=linear?(a?'线偏振':'水平线偏振'):(circular?(left?'左旋圆偏振':'右旋圆偏振'):'椭圆偏振')+(left?' · 逆时针':' · 顺时针')
  const car=a*Math.cos(r),cai=a*Math.sin(r)
  let val=fmt(car)
  if(Math.abs(cai)>1e-8){
   const hasReal=Math.abs(car)>1e-8
   val=(hasReal?fmt(car):'')+(cai<0?'−':hasReal?'+':'')+(Math.abs(Math.abs(cai)-1)<1e-8?'':fmt(Math.abs(cai)))+'i'
  }
  q('coeff').textContent=val
  q('phaseout').textContent=(deg>0?'+':'')+fmt(deg)+'°'
  q('ampout').textContent=a.toFixed(1)
  q('tout').textContent=times[step]||fmt(step/100)+' T'
  q('x').textContent='Eₓ = '+fmt(x)
  q('y').textContent='Eᵧ = '+fmt(y)
  if(q('state').textContent!==shape)q('state').textContent=shape
  phase.setAttribute('aria-valuetext',q('phaseout').textContent)
  time.setAttribute('aria-valuetext',q('tout').textContent)
  presets.forEach(b=>b.setAttribute('aria-pressed',String(deg===+b.dataset.phase)))
  const scale=102/Math.max(1,a),dx=scale*x,dy=-scale*y,dist=Math.hypot(dx,dy),px=146+dx,py=135+dy
  let path=''
  for(let n=0;n<=180;n++){
   const t=n*turn/180
   path+=(n?'L':'M')+(146+scale*Math.cos(t)).toFixed(2)+' '+(135-scale*a*Math.cos(r-t)).toFixed(2)
  }
  q('track').setAttribute('d',path)
  q('proj').setAttribute('d','M146 '+py+'H'+px+'V135')
  q('shaft').setAttribute('d','M146 135L'+px+' '+py)
  q('tip').setAttribute('transform','translate('+px+' '+py+') rotate('+Math.atan2(dy,dx)*180/Math.PI+') scale('+Math.min(1,dist/18)+')')
 }
 for(const el of [phase,amp,time])el.addEventListener('input',update)
 presets.forEach(b=>b.onclick=()=>{phase.value=b.dataset.phase;time.value=0;update()})
 q('step').onclick=()=>{const t=+time.value;time.value=t+25>100?t-75:t+25;update()}
 q('reset').onclick=()=>{time.value=0;update()}
 update()
})()

;(()=>{
const root=document.getElementById('mw-lab')
if(!root)return
const canvas=root.querySelector('canvas'),read=root.querySelector('#mw-read')
let mode='coherent',count=1
const density=(x,coherent)=>{
 const v=(x-.5)*2.44*Math.PI
 const envelope=(v===0?1:Math.sin(v)/v)**2
 return envelope*(coherent?Math.cos(5*v)**2:1)
}
function sample(coherent,seed=5051){
 const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const pts=[]
 while(pts.length<8000){
  const x=random()
  if(random()<density(x,coherent))pts.push([x,random()])
 }
 return pts
}
const sets=[sample(false),sample(true),sample(false,2173)]
function draw(){
 const w=Math.max(200,canvas.clientWidth),h=canvas.clientHeight,r=Math.min(3,Math.max(2,window.devicePixelRatio||1))
 if(!h)return
 canvas.width=Math.round(w*r);canvas.height=Math.round(h*r)
 const g=canvas.getContext('2d')
 g.scale(r,r)
 const coherent=mode==='coherent',points=sets[mode==='one'?2:Number(coherent)]
 const top=h*.67
 g.fillStyle='#132f40';g.fillRect(0,0,w,top)
 g.fillStyle=count>1000?'rgba(168,240,224,.79)':'#c3fdf0'
 for(let k=0;k<count;k++){
  const [px,py]=points[k]
  g.beginPath();g.arc(w*px,3+(top-6)*py,count===1?3.4:(count<100?2.2:(w>510?1.28:.94)),0,Math.PI*2);g.fill()
 }
 g.beginPath()
 for(let i=0;i<=w;i++){
  const y=h-4-(h-top-14)*density(i/w,coherent)*(coherent?1:.5)
  if(i===0)g.moveTo(i,y);else g.lineTo(i,y)
 }
 g.strokeStyle='#058273';g.lineWidth=1.8;g.stroke()
 g.lineTo(w,h-4);g.lineTo(0,h-4);g.closePath();g.fillStyle='rgba(12,149,123,.10)';g.fill()
}
function update(){
 for(const el of root.querySelectorAll('button'))el.setAttribute('aria-pressed',String(el.dataset.path?el.dataset.path===mode:+el.dataset.count===count))
 const explanation=mode==='marked'?'两条路径有了不同的记录。条纹消失，中央仍比两侧密。':mode==='one'?'只开一条缝，落点仍然分散。在这个对称装置中，比较同样多的电子，整体分布和记录了路径时相同。':'两条路径没有留下可区分的记录。密集区之间有几乎收不到电子的暗带。'
 read.textContent=count===1?'只留下一处落点。单凭这一次，无法判断哪里更容易接收到电子。':count===40?'点还很少，偶然的空白看起来也像暗纹。切到 600 个，看看哪些空白还能保留。':explanation
 draw()
}
root.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.dataset.path)mode=b.dataset.path
 if(b.dataset.count)count=+b.dataset.count
 update()
})
if(typeof ResizeObserver!=='undefined')new ResizeObserver(draw).observe(canvas)
else window.addEventListener('resize',draw)
update()
})()

const lab=document.getElementById('freq')
if(lab){
 const fig=lab.parentElement.previousElementSibling.querySelector('svg')
 const w0=Math.sqrt(6000),R=3,V=10,L=.1,C=1/600
 const q=u=>document.getElementById(u),fmt=n=>(Math.abs(n)<0.0001?0:n).toFixed(2)
 let xW=w=>45+277*w/160, amp=w=>V/Math.hypot(R,w*L-1/(w*C)),yI=w=>161-120*amp(w)/(V/R)
 let path=''
 for(let j=1;j<=500;j++){let w=j*.32;path+=(j===1?'M':'L')+xW(w).toFixed(2)+' '+yI(w).toFixed(2)}
 function set(w){
 let xl=w*L,xc=1/(w*C),X=xl-xc,mod=Math.hypot(R,X),ang=-Math.atan2(X,R)*180/Math.PI
 q('omega').textContent=fmt(w)+' rad/s'
 q('xl').textContent=fmt(xl)+' Ω';q('xc').textContent=fmt(xc)+' Ω'
 q('zmag').textContent=fmt(mod)+' Ω';q('iamp').textContent=fmt(V/mod)+' A'
 q('status').textContent=(Math.abs(X)<.0001?'谐振 · 电压与电流同相':(X>0?'感性 · 电流滞后 ':'容性 · 电流超前 ')+fmt(Math.abs(ang))+'°')+'　｜　平均功率 '+fmt(.5*R*(V/mod)**2)+' W'
 let line=(x,y,t,v,c,d='')=>'<path d="M'+x+' '+y+'L'+t+' '+v+'" stroke="'+c+'" stroke-width="'+(d?1:2)+'" stroke-dasharray="'+d+'"/>'
 let tx=(x,y,s,c='#284662',a='middle')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="14" text-anchor="'+a+'">'+s+'</text>'
 let B='#2065ac',G='#008477',O='#ba5318',S='#9bafc3',aX=xW(w),aY=yI(w),unit=Math.min(27,73/Math.max(Math.abs(X),0.001)),dx=378+unit*R,dy=100-unit*X
 fig.innerHTML=line(45,22,45,161,S)+line(45,161,323,161,S)+line(xW(w0),36,xW(w0),163,S,'4 3')+tx(xW(w0),182,'ω₀')+tx(323,182,'ω')+tx(44,15,'Iₘ (A)')+tx(24,47,'3.33')+tx(24,165,'0')+tx(311,26,'电流峰值',B,'end')+'<path d="'+path+'" fill="none" stroke="'+B+'" stroke-width="2.6"/>'+line(aX,161,aX,aY,O,'3 3')+'<circle cx="'+aX+'" cy="'+aY+'" r="5" fill="'+O+'"/>'+line(348,13,348,185,'#d9e2ec','1 1')+line(371,100,647,100,S,'4 3')+line(378,100,378,16,S,'4 3')+line(378,100,378,184,S,'4 3')+tx(360,17,'Im')+tx(651,117,'Re')+line(378,100,dx,100,B)+line(dx,100,dx,dy,G)+line(378,100,dx,dy,O)+tx(522,47,'R = 3.00 Ω',B,'start')+tx(522,69,'X = '+fmt(X)+' Ω',G,'start')+tx(522,143,'Z = '+fmt(mod)+' Ω',O,'start')+tx(522,165,'φ = '+fmt(-ang)+'°',O,'start')+(Math.abs(X)>.06?'<path fill="none" stroke="'+O+'" stroke-width="1.3" d="M'+(378+unit*1.45)+' 100 A'+unit*1.45+' '+unit*1.45+' 0 0 '+(X>0?0:1)+' '+(378+1.45*unit*R/mod)+' '+(100-1.45*unit*X/mod)+'"/>':'')+'<circle cx="'+dx+'" cy="'+dy+'" r="4" fill="'+O+'"/>'
 }
 lab.oninput=()=>set(+lab.value)
 for(const b of document.querySelectorAll('[data-omega]'))b.onclick=()=>{let w=b.dataset.omega==='res'?w0:+b.dataset.omega;lab.value=w;set(w)}
 set(+lab.value)
}
