'use strict';
const $ = s => document.querySelector(s);
const main = $('#main'), search = $('#search-dialog'), viewer = $('#viewer');
const paths = {
  search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="M16 16l5 5"/>',
  moon:'<path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  zoom:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="M16 16l5 5M7 10.5h7M10.5 7v7"/>',
  right:'<path d="m9 5 7 7-7 7"/>',left:'<path d="m15 5-7 7 7 7"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',back:'<path d="M20 12H4m6 6-6-6 6-6"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  sort:'<path d="M4 5h10M4 10h7M4 15h4M17 6v14m-4-4 4 4 4-4"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5" stroke-width="2"/>',
  file:'<path d="M5 3h9l5 5v13H5zM13 3v6h6M9 13h6M9 17h4"/>',
  print:'<path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h1"/>',
  save:'<path d="M5 4q0-1 1-1h12q1 0 1 1v17l-7-5-7 5z"/>',
  github:'<path d="M9 22v-3.5c-4 1-4-2-6-2.5m12 6v-3.5c0-1.3-.4-2-1-2.5 3.5-.4 7-1.5 7-7 0-1.5-.5-2.6-1.5-3.6.2-.6.5-1.9-.2-3.4C18 2 16 3 15 3.7a13 13 0 0 0-6 0C8 3 6 2 4.7 2c-.7 1.5-.4 2.8-.2 3.4A5 5 0 0 0 3 9c0 5.5 3.5 6.6 7 7-.6.5-1 1.4-1 2.5"/>'
};
const icon = name => '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">'+paths[name]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML=icon(el.dataset.icon));
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem('kn-'+key)) ?? fallback; } catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem('kn-'+key,JSON.stringify(value)); } catch { /* in-memory state still works */ }
}
const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[·–—_-]/g,' ');
const sheetCount = rows => rows.reduce((sum,p)=>sum+p.count,0);
const pages = notebooks.flatMap(book=>{
  book.pages = book.sections.flatMap(section=>section.pages.map(p=>{
    const index=normalize([book.title,book.sub,section.name,p.id,p.title,p.keywords].join(' '));
    const sheets=Array.from({length:p.count},(_,i)=>({
      src:'./sheets/'+p.id+'-'+(i+1)+'.webp?v=ink2', alt:p.title+'，第 '+(i+1)+' 页，共 '+p.count+' 页', w:p.w, h:p.h
    }));
    return {...p,book,section,sheets,index};
  }));
  book.latest=book.pages.map(p=>p.date).sort().at(-1);
  return book.pages;
});
const saved = new Set(read('saved', []));
let category='全部', mode=read('mode','grid'), order='default', theme=read('theme','light');
let focusBook='', pickedSection='', currentNote, lightIndex=0, currentView='', sortNotes='date';
function setTheme(){
  document.documentElement.dataset.theme=theme;
  $('#theme').innerHTML=icon(theme==='dark'?'sun':'moon');
  $('#theme').setAttribute('aria-label',theme==='dark'?'切换浅色模式':'切换深色模式');
}
function activeNav(target,title){
  for(const link of document.querySelectorAll('[data-nav]')) {
    if(link.dataset.nav===target) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  document.title=title+" · Mufeng's Notes";
}
function cover(b){
  return '<span class="cover" style="--cloth:'+b.color+';--ribbon:'+b.ribbon+'"><span class="face"><span class="book-title">'+esc(b.title)+'</span><span class="book-sub">'+esc(b.sub)+'</span>'+art.cover(b.id)+'</span><span class="ribbon"></span></span>';
}
const countBook = b=> b.pages.length+' 篇笔记<i>·</i>'+sheetCount(b.pages)+' 页';
function filters(action,items,selected){
  return '<div class="filter">'+items.map(([val,label])=>'<button data-action="'+action+'" data-value="'+esc(val)+'" aria-pressed="'+(selected===val)+'">'+esc(label)+'</button>').join('')+'</div>';
}
function selectBox(action,items,value,label){
  const selected = items.find(o=>o[0]===value) || items[0];
  return '<label class="sort">'+(action==='order'?icon('sort'):'')+esc(selected[1])+icon('down')+'<select aria-label="'+label+'" data-select="'+action+'">'+items.map(([id,t])=>'<option value="'+esc(id)+'" '+(selected[0]===id?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
}
function shelf(){
  currentView='home'; activeNav('home','我的笔记本');
  const categories = ['全部','数学','计算机','物理','人文与其他'].filter(c=>c==='全部'||notebooks.some(b=>b.category===c));
  const books = notebooks.filter(b=>category==='全部'||category===b.category);
  if(order==='pages')books.sort((a,b)=>sheetCount(b.pages)-sheetCount(a.pages));
  if(order==='recent')books.sort((a,b)=>b.latest.localeCompare(a.latest));
  if(order==='name')books.sort((a,b)=>a.title.localeCompare(b.title,'zh-CN'));
  main.innerHTML='<div class="hero"><div><h1>我的笔记本</h1><div class="stats"><span><b>'+notebooks.length+'</b> 本笔记本</span><span><b>'+pages.length+'</b> 篇笔记</span><span><b>'+sheetCount(pages)+'</b> 页手稿</span></div><a class="start-reading" href="#/notes">浏览全部笔记 '+icon('arrow')+'</a></div>'+art.hero()+'</div>'+
    '<div class="controls">'+filters('category',categories.map(c=>[c,c]),category)+
    '<div class="options">'+selectBox('order',[['default','默认排序'],['pages','页数最多'],['recent','最近更新'],['name','按名称']],order,'笔记本排序')+
    '<div class="switch">'+['grid','list'].map((m,i)=>'<button aria-pressed="'+(m===mode)+'" aria-label="'+(i?'列表视图':'网格视图')+'" data-action="mode" data-value="'+m+'">'+icon(m)+'</button>').join('')+'</div></div></div>'+
    '<div class="books '+mode+'">'+books.map(b=>'<a class="book" href="#/book/'+b.id+'">'+cover(b)+'<span class="info"><span>'+countBook(b)+'</span>'+icon('arrow')+'</span></a>').join('')+'</div>';
}
function mark(p) {
  return '<button class="icon-btn mark" data-action="save" data-value="'+p.id+'" aria-pressed="'+saved.has(p.id)+'" aria-label="'+(saved.has(p.id)?'取消收藏':'收藏')+' '+esc(p.title)+'">'+icon('save')+'</button>';
}
function noteRow(p,details=true){
  return '<div data-page="'+p.id+'" class="row"><a class="row-main" href="#/note/'+p.id+'"><span class="row-label">'+
    icon('file')+'<span class="row-titles"><strong>'+esc(p.title)+'</strong>'+
    (details?'<small>'+esc(p.book.title)+' · '+esc(p.section.name)+'</small>':'')+
    '</span></span><span class="meta"><span class="state">'+p.count+' 页</span><time>'+p.date+'</time></span></a>'+mark(p)+'</div>';
}
function empty(title,desc){
  return '<div class="empty"><h2>'+esc(title)+'</h2><p>'+esc(desc)+'</p></div>';
}
function bookView(b) {
  if(currentView!=='book/'+b.id)pickedSection='';
  currentView='book/'+b.id; activeNav('home',b.title);
  const rows=b.pages.filter(p=>!pickedSection||pickedSection===p.section.name);
  const sidebar=b.sections.length===1?'':'<div class="sections"><button data-action="section" data-value="" aria-pressed="'+(!pickedSection)+'">全部分区 <span>'+b.pages.length+'</span></button>'+
    b.sections.map(s=>'<button data-action="section" data-value="'+esc(s.name)+'" aria-pressed="'+(s.name===pickedSection)+'">'+esc(s.name)+'<span>'+s.pages.length+'</span></button>').join('')+'</div>';
  main.innerHTML='<div class="crumb"><a href="#/">'+icon('back')+' 笔记本</a></div><div class="detail-layout">'+
    '<aside><div class="mini-cover">'+cover(b)+'</div>'+sidebar+'</aside>'+
    '<div class="contents"><h1>'+esc(b.title)+'</h1><p class="hint">'+rows.length+' 篇笔记 · '+sheetCount(rows)+' 页手稿</p>'+
    b.sections.map(s=>{
      const sectionRows=rows.filter(p=>p.section===s);
      return sectionRows.length?'<section><h2>'+esc(s.name)+'</h2>'+sectionRows.map(p=>noteRow(p,false)).join('')+'</section>':'';
    }).join('')+'</div></div>';
}
function notesView(onlySaved=false) {
  const title=onlySaved?'收藏夹':'全部笔记';
  const nav=onlySaved?'saved':'notes';
  if(currentView!==nav)focusBook='';
  currentView=nav;activeNav(nav,title);
  const base=pages.filter(p=>!onlySaved||saved.has(p.id));
  const rows=base.filter(p=>!focusBook||p.book.id===focusBook);
  if(sortNotes==='date')rows.sort((a,b)=>b.date.localeCompare(a.date));
  if(sortNotes==='pages')rows.sort((a,b)=>b.count-a.count);
  main.innerHTML='<div class="index"><h1>'+title+'</h1>'+(onlySaved?'<p class="hint">收藏仅保存在当前浏览器中。</p>':'')+
    (base.length?'<div class="controls"><span>'+rows.length+' 篇 · '+sheetCount(rows)+' 页</span><div class="options">'+
      selectBox('scope',[['','全部笔记本'],...notebooks.filter(b=>base.some(p=>p.book===b)).map(b=>[b.id,b.title])],focusBook,'按笔记本筛选')+
      selectBox('sortNotes',[['date','最近更新'],['book','笔记本顺序'],['pages','页数最多']],sortNotes,'笔记排序')+'</div></div>':'')+
    (rows.length?rows.map(p=>noteRow(p)).join(''):empty('还没有收藏','点击笔记旁的书签图标，即可收藏。'))+'</div>';
}
function reader(p){
  currentView='reader';currentNote=p;activeNav('notes',p.title);
  const group=p.book.pages;
  const place=group.indexOf(p),prev=group[place-1],next=group[place+1];
  main.innerHTML='<div class="reading"><div class="crumb"><a href="#/">笔记本</a>'+icon('right')+'<a href="#/book/'+p.book.id+'">'+esc(p.book.title)+'</a>'+icon('right')+esc(p.section.name)+'</div>'+
    '<article><div class="page-title"><h1>'+esc(p.title)+'</h1>'+mark(p)+'</div>'+
    '<div class="paper-tools"><span class="meta"><time>'+p.date+'</time> · '+p.count+' 页</span>'+
    (p.count>1?selectBox('sheet',p.sheets.map((_,i)=>[String(i),'第 '+(i+1)+' 页']),'0','跳转到指定页'):'')+
    '<button data-action="expand">'+icon('zoom')+'放大</button><button data-action="print">'+icon('print')+'打印</button></div>'+
    '<div class="prose">'+p.sheets.map((im,i)=>'<button class="sheet" data-action="enlarge" data-value="'+i+'" aria-label="放大第 '+(i+1)+' 页"><img decoding="async" '+(i===0?'fetchpriority="high"':'loading="lazy"')+' src="'+im.src+'" alt="'+esc(im.alt)+'" width="'+im.w+'" height="'+im.h+'"></button>').join('')+'</div></article>'+
    '<div class="links">'+(prev?'<a href="#/note/'+prev.id+'">'+icon('left')+' '+esc(prev.title)+'</a>':'<span></span>')+'<a href="#/book/'+p.book.id+'">返回目录</a>'+(next?'<a href="#/note/'+next.id+'">'+esc(next.title)+' '+icon('right')+'</a>':'<span></span>')+'</div></div>';
}
function currentPage(){
  const sheets=Array.from(document.querySelectorAll('.sheet'));
  const first=sheets.findIndex(el=>el.getBoundingClientRect().bottom>Math.min(innerHeight*.35,270));
  return first<0?Math.max(0,sheets.length-1):first;
}
function updatePage(){
  const jump=$('[data-select="sheet"]');
  if(!jump)return;
  const n=currentPage();
  if(jump.selectedIndex!==n){
    jump.selectedIndex=n;
    jump.parentNode.firstChild.textContent=jump.options[n].text;
  }
}
window.addEventListener('scroll',updatePage,{passive:true});
async function printPages(btn){
  const imgs=Array.from(document.querySelectorAll('.sheet img'));
  btn.disabled=true;
  try{
    await Promise.all(imgs.map(img=>{img.loading='eager';return img.decode()}));
    if(btn.isConnected)window.print();
  }catch{
    if(btn.isConnected)btn.textContent='加载失败，请刷新';
  }finally{btn.disabled=false}
}
function render(){
  const [,target,id]=location.hash.split('/');
  if(!target)return shelf();
  if(target==='read'){
    history.replaceState(null,'','#/notes');
    return notesView();
  }
  if(target==='notes'||target==='saved')return notesView(target==='saved');
  const b=notebooks.find(b=>b.id===id);
  const p=pages.find(p=>p.id===id);
  if(target==='book'&&b)return bookView(b);
  if(target==='locate'&&p)return bookView(p.book);
  if(target==='note'&&p)return reader(p);
  currentView='error';activeNav('home','找不到页面');
  main.innerHTML=empty('找不到页面','这条链接可能已失效。')+'<a class="mini" href="#/">'+icon('back')+' 返回书架</a>';
}
function showResults(){
  const q=normalize($('#search').value).trim();
  const words=q.split(/\s+/);
  const books=q?notebooks.filter(b=>words.every(w=>normalize(b.title+' '+b.sub).includes(w))):[];
  const results=q?pages.filter(p=>words.every(w=>p.index.includes(w))).sort((a,b)=>Number(normalize(b.title).includes(q))-Number(normalize(a.title).includes(q))):[...pages].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6);
  $('#results').innerHTML=books.map(b=>'<a class="mini" href="#/book/'+b.id+'"><i style="background:'+b.color+'"></i>'+esc(b.title)+'<small>笔记本</small>'+icon('right')+'</a>').join('')+
    (results.length?'<h3>'+(q?'匹配 '+results.length+' 篇':'最近更新')+'</h3>'+results.map(p=>noteRow(p)).join(''):books.length?'':empty('没有匹配的结果','试试更短的关键词。'));
}
function openSearch(){
  $('#search').value='';showResults();search.showModal();$('#search').focus();
}
function showImage(index){
  const slides=currentNote.sheets;
  const im=slides[index];
  if(!im)return;
  lightIndex=index;
  $('#large').src=im.src;$('#large').alt=im.alt;
  $('#large').classList.remove('actual');
  $('#counter').textContent=(index+1)+' / '+slides.length;
  $('[data-action="prev"]').disabled=index===0;
  $('[data-action="next"]').disabled=index===slides.length-1;
  if(!viewer.open)viewer.showModal();
  $('.image-scroll').scrollTo(0,0);
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('button');
  if(e.target.closest('dialog a'))search.close();
  if(e.target===search||e.target===viewer)e.target.close();
  if(e.target===$('#large'))$('#large').classList.toggle('actual');
  if(!btn)return;
  const {action,value}=btn.dataset;
  switch(action){
    case 'search':return openSearch();
    case 'close':return btn.closest('dialog').close();
    case 'theme':theme=theme==='light'?'dark':'light';write('theme',theme);return setTheme();
    case 'category':category=value;break;
    case 'mode':mode=value;write('mode',mode);break;
    case 'section':pickedSection=value;break;
    case 'print':return printPages(btn);
    case 'expand':return showImage(currentPage());
    case 'save':
      if(saved.has(value))saved.delete(value);else saved.add(value);
      write('saved',[...saved]);
      if(currentView==='saved'&&focusBook&&!pages.some(p=>saved.has(p.id)&&p.book.id===focusBook))focusBook='';
      if(currentView==='reader'&&!search.open){
        btn.setAttribute('aria-pressed',String(saved.has(value)));
        btn.setAttribute('aria-label',(saved.has(value)?'取消收藏 ':'收藏 ')+currentNote.title);
        return;
      }
      if(search.open)showResults();
      break;
    case 'enlarge':return showImage(Number(value));
    case 'next':return showImage(lightIndex+1);
    case 'prev':return showImage(lightIndex-1);
    case 'zoom':return $('#large').classList.toggle('actual');
    default:return;
  }
  render();
  if(e.detail===0)(search.open?search:main).querySelector('[data-action="'+action+'"][data-value="'+CSS.escape(value)+'"]')?.focus({preventScroll:true});
});
$('#search').addEventListener('input',showResults);
$('#search').addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.isComposing)$('#results a')?.click();
});
document.addEventListener('change',e=>{
  if(e.target.dataset.select==='order')order=e.target.value;
  else if(e.target.dataset.select==='sheet'){
    main.querySelectorAll('.sheet')[Number(e.target.value)]?.scrollIntoView({block:'start'});
    return updatePage();
  }
  else if(e.target.dataset.select==='sortNotes')sortNotes=e.target.value;
  else if(e.target.dataset.select==='scope')focusBook=e.target.value;
  else return;
  render();
});
document.addEventListener('keydown',e=>{
  if(e.isComposing)return;
  if(viewer.open){
    if(e.key==='ArrowLeft')showImage(lightIndex-1);
    if(e.key==='ArrowRight')showImage(lightIndex+1);
  } else if(!search.open&&(e.key==='/'||((e.ctrlKey||e.metaKey)&&e.key==='k'))){
    e.preventDefault();openSearch();
  }
});
window.addEventListener('hashchange',()=>{
  search.close();viewer.close();render();window.scrollTo(0,0);main.focus({preventScroll:true});
});
setTheme();render();
