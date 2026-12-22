/* ============ روايات — reading app ============ */
(function(){
'use strict';
const CFG = window.RIWAYAT_CONFIG || {};            // {supabaseUrl, supabaseKey}
const S = {
  books: [], byId: {}, view: 'home', cat: 'الكل',
  settings: load('rw_settings', {size: 20, theme: 'paper', serif: true, line: 1.95}),
  progress: load('rw_progress', {}),   // id -> {p:0..1, ts}
  marks: load('rw_marks', {}),         // id -> [{p, ts, text}]
  shelf: load('rw_shelf', []),         // ids added to my library
  user: null, profile: null, backend: false
};
const $ = s => document.querySelector(s);
const view = $('#view');
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function load(k,d){ try{ const v=JSON.parse(localStorage.getItem(k)); return v==null?d:v; }catch(e){ return d; } }
function save(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
let toastT;
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>t.hidden=true,2200); }
function nf(n){ return new Intl.NumberFormat('ar-EG').format(n||0); }

/* ---------- covers: deterministic generative art ---------- */
const PAL=[
 ['#7B2D26','#F3E4D0','#E8B87A'],['#1F3A5F','#EAF0F6','#8FB3D9'],['#2F4B3F','#F1EDE2','#C9A227'],
 ['#3A2E4F','#EFE7F5','#B79BD6'],['#6B3A1E','#F7EBDD','#D98E5A'],['#1C1C1C','#F2EEE6','#B9A06A'],
 ['#5A1F2B','#F6E9E4','#C97B84'],['#123C46','#E6F1F2','#7FB8BF'],['#4A3B12','#F5EEDC','#D4B24C'],
 ['#26264A','#ECECF7','#8C8CD6'],['#5C2C1E','#F4E7DC','#E0A17A'],['#20303C','#EDF1F3','#9FB6C4']
];
function hash(s){ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619);} return Math.abs(h); }
function wrap(txt, max){ const w=txt.split(/\s+/), out=[]; let line=[]; let n=0;
  for(const x of w){ if(n+x.length+1>max && line.length){ out.push(line.join(' ')); line=[x]; n=x.length; } else { line.push(x); n+=x.length+1; } }
  if(line.length) out.push(line.join(' ')); return out; }
function cover(b){
  const h=hash(b.id), p=PAL[h%PAL.length], kind=h%6, W=300, H=440;
  const rtl = b.l==='ar';
  const title = b.t.replace(/\s*[;:].*$/,'').slice(0,70);
  let maxc = rtl? 15 : 17, lines = wrap(title, maxc).slice(0,4), fs = 40;
  // shrink until the longest line fits inside the cover width
  for(let i=0;i<10;i++){
    const est = Math.max(...lines.map(l=>l.length)) * fs * (rtl?0.47:0.52);
    if(est <= 252) break;
    fs -= 2;
    if(fs < 24){ maxc = Math.max(8, maxc-1); lines = wrap(title, maxc).slice(0,4); fs = 34; }
  }
  if(lines.length>3) fs = Math.min(fs, 30);
  else if(lines.length>2) fs = Math.min(fs, 34);
  const fam = rtl? "Amiri,serif" : "Georgia,serif";
  let art='';
  if(kind===0) art=`<circle cx="150" cy="150" r="96" fill="none" stroke="${p[2]}" stroke-width="2" opacity=".55"/><circle cx="150" cy="150" r="66" fill="${p[2]}" opacity=".14"/>`;
  if(kind===1) art=`<path d="M60 300 Q150 130 240 300" fill="none" stroke="${p[2]}" stroke-width="2.5" opacity=".6"/><path d="M85 300 Q150 175 215 300" fill="none" stroke="${p[2]}" stroke-width="1.5" opacity=".4"/>`;
  if(kind===2) art=`<g opacity=".5" stroke="${p[2]}" stroke-width="1.6">${Array.from({length:7},(_,i)=>`<line x1="40" y1="${70+i*40}" x2="260" y2="${70+i*40}"/>`).join('')}</g>`;
  if(kind===3) art=`<g opacity=".5">${Array.from({length:5},(_,i)=>`<rect x="${40+i*46}" y="${70+((i%2)*26)}" width="26" height="${150-((i%2)*30)}" rx="13" fill="${p[2]}" opacity=".25"/>`).join('')}</g>`;
  if(kind===4) art=`<g opacity=".45" stroke="${p[2]}" stroke-width="2" fill="none"><rect x="52" y="60" width="196" height="180" rx="90"/><rect x="76" y="84" width="148" height="132" rx="66"/></g>`;
  if(kind===5) art=`<g opacity=".55"><path d="M40 250 L110 150 L170 220 L230 120 L262 250 Z" fill="${p[2]}" opacity=".22"/><circle cx="222" cy="86" r="18" fill="${p[2]}" opacity=".4"/></g>`;
  const blockH = lines.length*fs*1.16;
  const topY = Math.max(120, 300 - blockH);
  const tsp = lines.map((l,i)=>`<text stroke="none" x="150" y="${topY + i*fs*1.16}" font-family="${fam}" font-size="${fs}" font-weight="700" fill="${p[1]}" text-anchor="middle">${esc(l)}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
   <rect width="${W}" height="${H}" fill="${p[0]}"/>
   <rect x="0" y="0" width="${W}" height="${H}" fill="url(#g${h%3})"/>
   <defs><linearGradient id="g${h%3}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs>
   ${art}
   <rect x="14" y="14" width="${W-28}" height="${H-28}" fill="none" stroke="${p[1]}" stroke-opacity=".35" stroke-width="1.4" rx="4"/>
   <g transform="translate(0,${lines.length>2?10:0})">${tsp}</g>
   <line x1="90" y1="${330}" x2="210" y2="${330}" stroke="${p[2]}" stroke-width="1.6" opacity=".8"/>
   <text stroke="none" x="150" y="${368}" font-family="${fam}" font-size="15" fill="${p[1]}" opacity=".82" text-anchor="middle">${esc((b.a||'').slice(0,28))}</text>
   ${rtl?'':`<text x="150" y="${400}" font-family="Georgia,serif" font-size="10" letter-spacing="2.5" fill="${p[1]}" opacity=".45" text-anchor="middle">RIWAYAT</text>`}
  </svg>`;
}
function coverOf(b){ return `<div class="cover">${b.cover_url?`<img src="${esc(b.cover_url)}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">`:cover(b)}</div>`; }
function bookCard(b){ return `<div class="book" data-book="${esc(b.id)}">${coverOf(b)}<div class="bt" dir="auto">${esc(b.t)}</div><div class="ba" dir="auto">${esc(b.a||'')}</div></div>`; }

/* ---------- data ---------- */
async function boot(){ try{
  try{ const r=await fetch('books.json'); const d=await r.json(); S.books=d.books||[]; }
  catch(e){ S.books=[]; }
  S.byId={}; S.books.forEach(b=>S.byId[b.id]=b);
  if(CFG.supabaseUrl && window.RW_API) { S.backend=true; await RW_API.init(CFG); }
  document.body.dataset.theme = S.settings.theme==='night'?'dark':'light';
  route(location.hash.slice(1)||'home');
  window.addEventListener('hashchange',()=>route(location.hash.slice(1)||'home'));
  document.addEventListener('click',onClick);
 }catch(e){ var v=document.getElementById('view'); if(v) v.textContent='BOOTERR '+e.message+' | '+e.stack.split('\n')[1]; }
}

/* ---------- helpers ---------- */
function sorted(list, key){
  const a=list.slice();
  if(key==='new') a.sort((x,y)=>(y.y||'0').localeCompare(x.y||'0'));
  else if(key==='read') a.sort((x,y)=>(S.progress[y.id]?1:0)-(S.progress[x.id]?1:0) || x.r-y.r);
  else a.sort((x,y)=>x.r-y.r);
  return a;
}
function norm(s){ return String(s||'').replace(/[\u064B-\u0652\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').toLowerCase(); }
function searchBooks(q){
  const nq=norm(q).trim(); if(!nq) return [];
  return S.books.filter(b=>norm(b.t+' '+b.a+' '+(b.c||[]).join(' ')).includes(nq)).slice(0,60);
}
function categories(){
  const c={}; S.books.forEach(b=>(b.c||[]).forEach(x=>c[x]=(c[x]||0)+1));
  return Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,14).map(x=>x[0]);
}
function progressOf(id){ const p=S.progress[id]; return p?p.p:0; }
function continueList(){ return Object.entries(S.progress).sort((a,b)=>b[1].ts-a[1].ts).map(([id])=>S.byId[id]).filter(Boolean).slice(0,10); }

/* ---------- views ---------- */
function renderHome(){
  const cont=continueList(), trend=sorted(S.books,'top').slice(0,6), newest=sorted(S.books,'new').slice(0,6);
  const cats=categories();
  return `
  ${cont.length?`<div class="hero"><div class="hero-card" data-book="${esc(cont[0].id)}">
     ${coverOf(cont[0])}
     <div style="flex:1;min-width:0">
       <p>أكمل قراءتك</p><h3>${esc(cont[0].t)}</h3>
       <div class="hero-progress"><i style="width:${Math.round(progressOf(cont[0].id)*100)}%"></i></div>
       <div class="hero-cta">تابع من حيث توقفت ←</div>
     </div></div></div>`:''}
  <div class="sec"><div class="sec-head"><h2>الكتب الرائجة</h2><span class="more" data-go="trending">الكل</span></div></div>
  <div class="shelf">${trend.map(bookCard).join('')}</div>
  <div class="chips">${['الكل',...cats].map(c=>`<button class="chip ${c===S.cat?'is-on':''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
  <div class="sec"><div class="sec-head"><h2>${S.cat==='الكل'?'مختارات لك':esc(S.cat)}</h2></div></div>
  <div class="grid">${sorted(S.books.filter(b=>S.cat==='الكل'||(b.c||[]).includes(S.cat)),'top').slice(0,24).map(bookCard).join('')}</div>
  <div class="sec"><div class="sec-head"><h2>أضيف حديثًا</h2><span class="more" data-go="new">الكل</span></div></div>
  <div class="shelf">${newest.map(bookCard).join('')}</div>`;
}
function renderTrending(){
  const books=sorted(S.books,'top').slice(0,40);
  if(window.RWAPI && RWAPI.trendingAccounts){ RWAPI.trendingAccounts().then(h=>{ if(h){ const v=document.getElementById('view'); if(v) v.innerHTML += h; } }); }
  return `<div class="sec"><div class="sec-head"><h2>الرائج الآن</h2></div>
   <p style="color:var(--ink3);font-size:13px;margin:0 0 14px">الأكثر قراءة هذا الأسبوع</p></div>
   <div class="grid">${books.map(bookCard).join('')}</div>`;
}
function renderSearch(q){
  const res=q? searchBooks(q):[];
  return `<div class="searchbar">
     <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
     <input id="q" placeholder="ابحث باسم الكتاب أو الكاتب" value="${esc(q||'')}" autocomplete="off">
   </div>
   <div id="results">${renderResults(q)}</div>`; }
function renderResults(q){
  const res=q? searchBooks(q):[];
  return `${!q?`<div class="sec"><div class="sec-head"><h2>تصفح بالتصنيف</h2></div></div>
     <div class="chips">${categories().map(c=>`<button class="chip" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
     <div class="sec"><div class="sec-head"><h2>مؤلفون</h2></div></div>
     <div class="chips">${[...new Set(S.books.map(b=>b.a).filter(Boolean))].slice(0,24).map(a=>`<button class="chip" data-author="${esc(a)}">${esc(a)}</button>`).join('')}</div>`
   :`<div class="sec" style="color:var(--ink3);font-size:13px;margin:10px 0">${res.length? res.length+' نتيجة':'لا نتائج'}</div>
     ${res.map(b=>`<div class="result-row" data-book="${esc(b.id)}">${coverOf(b)}<div style="min-width:0"><div class="rt">${esc(b.t)}</div><div class="ra">${esc(b.a||'')} • ${esc((b.c||[])[0]||'')}</div></div></div>`).join('')}`}`;
}
function renderBook(b){
  const p=progressOf(b.id), marks=(S.marks[b.id]||[]);
  return `<div class="sec" style="padding-top:14px">
    <div style="display:flex;gap:16px">
      <div style="width:120px;flex:0 0 auto">${coverOf(b)}</div>
      <div style="flex:1;min-width:0">
        <h1 style="font-size:19px;margin:2px 0 6px;line-height:1.45">${esc(b.t)}</h1>
        <div style="color:var(--ink3);font-size:13px">${esc(b.a||'')}</div>
        <div style="color:var(--ink3);font-size:12px;margin-top:8px">${esc((b.c||[]).join(' • '))}${b.y?' • '+esc(b.y):''}</div>
        <div style="color:var(--ink3);font-size:12px;margin-top:4px">${b.w?nf(Math.round(b.w/1000))+' ألف كلمة':''}</div>
      </div>
    </div>
    <p style="color:var(--ink2);font-size:14px;line-height:1.8;margin:18px 0 16px">${esc(b.d||('من كلاسيكيات '+(b.l==='ar'?'الأدب العربي':'الأدب العالمي')+'. نص كامل متاح للقراءة.') )}</p>
    <button class="btn brand" data-read="${esc(b.id)}">${p?'أكمل القراءة':'ابدأ القراءة'}</button>
    ${b.up?`<div style="display:flex;gap:10px;margin-top:10px">
      <button class="btn ghost" data-like="${esc(b.bid)}">♥ إعجاب (${b.likes||0})</button>
      ${b.file_url&&!/\.(txt)$/i.test(b.file_url)?`<a class="btn ghost" href="${esc(b.file_url)}" target="_blank">فتح الملف</a>`:''}
    </div>`:''}
    <div style="display:flex;gap:10px;margin-top:10px">
      <button class="btn ghost" data-shelf="${esc(b.id)}">${S.shelf.includes(b.id)?'في مكتبتي ✓':'أضف لمكتبتي'}</button>
    </div>
    ${marks.length?`<div class="sec-head"><h2>إشاراتك</h2></div>${marks.map(m=>`<div class="result-row" data-read="${esc(b.id)}" data-pos="${m.p}"><div style="font-size:13px;color:var(--ink2)">${esc(m.text||'')}</div></div>`).join('')}`:''}
  </div>`;
}

/* ---------- router ---------- */
function route(r){
  const [name,arg]=r.split('/');
  S.view=name||'home';
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('is-on',t.dataset.tab===S.view));
  if(name==='book' && S.byId[arg]) { view.innerHTML=renderBook(S.byId[arg]); if(window.RWAPI) RWAPI.bump(S.byId[arg].id,'view'); return; }
  if(name==='search'){
    view.innerHTML=renderSearch(arg?decodeURIComponent(arg):'');
    const i=$('#q'), box=$('#results');
    if(i){ i.focus();
      i.oninput=()=>{ if(box) box.innerHTML=renderResults(i.value);
        if(window.RWAPI){ RWAPI.userSearch(i.value).then(h=>{ if(h && box) box.innerHTML = h + box.innerHTML; }); } };
    }
    return;
  }
  if(name==='trending'){ view.innerHTML=renderTrending(); return; }
  if(name==='new'){ view.innerHTML=`<div class="sec"><div class="sec-head"><h2>أضيف حديثًا</h2></div></div><div class="grid">${sorted(S.books,'new').slice(0,60).map(bookCard).join('')}</div>`; return; }
  if(name==='me'){ view.innerHTML=renderMe(); return; }
  if(name==='u' && arg){ view.innerHTML='<div class="empty">…</div>'; if(window.RWAPI) window.RWAPI.profilePage(decodeURIComponent(arg)).then(h=>{ if(view) view.innerHTML=h; }); return; }
  view.innerHTML=renderHome();
}
function renderMe(){
  if(!S.user) return `<div class="empty"><div style="font-size:15px;color:var(--ink2);margin-bottom:16px">سجّل بحساب جوجل عشان تحفظ مكتبتك وتشاركها</div>
    <button class="btn brand" id="btnGoogle" style="max-width:280px;margin:0 auto">الدخول بحساب جوجل</button>
    <div style="margin-top:16px"><a class="btn ghost" href="riwayat.apk" download style="max-width:280px;margin:0 auto">حمّل تطبيق أندرويد (APK)</a></div></div>`;
  if(window.RWAPI && RWAPI.me && RWAPI.me()){
    const m=RWAPI.me();
    return `<div class="profile-head"><div class="avatar">${esc((m.name||'ر')[0])}</div>
      <div class="pname">${esc(m.name||m.username)}</div><div class="puser" dir="ltr">@${esc(m.username||'')}</div>
      ${m.age?`<div class="puser">${esc(m.age)} سنة</div>`:''}</div>
      <div class="sec"><button class="btn" id="btnUpload">ارفع كتاب من جهازك</button></div>
      <div class="sec" style="padding-top:12px"><a class="btn ghost" href="#u/${esc(m.username||'')}">شوف صفحتي العامة</a></div>
      <div class="sec" style="padding-top:12px"><a class="btn ghost" href="riwayat.apk" download>حمّل تطبيق أندرويد (APK)</a></div>
      <div class="sec" style="padding-top:12px"><button class="btn ghost" id="btnSignOut">خروج</button></div>`;
  }
  return `<div class="profile-head"><div class="avatar">${esc((S.user.name||'ر')[0])}</div>
   <div class="pname">${esc(S.user.name)}</div><div class="puser">@${esc(S.user.username||'')}</div></div>
   <div class="stats"><div class="stat"><b>${nf((S.user.uploads||0))}</b><span>كتب رفعتها</span></div>
   <div class="stat"><b>${nf(S.user.views||0)}</b><span>مشاهدة</span></div>
   <div class="stat"><b>${nf(S.user.reads||0)}</b><span>قراءة</span></div>
   <div class="stat"><b>${nf(S.user.likes||0)}</b><span>إعجاب</span></div></div>
   <div class="sec"><button class="btn" id="btnUpload">ارفع كتاب من جهازك</button></div>
   <div class="sec" style="padding-top:14px"><a class="btn ghost" href="riwayat.apk" download>حمّل تطبيق أندرويد (APK)</a></div>`;
}

/* ---------- interactions ---------- */
function onClick(e){
  const t=e.target.closest('[data-book],[data-read],[data-cat],[data-go],[data-shelf],[data-author],[data-like],.tab,#btnSearch,#btnAccount,#btnGoogle,#btnUpload,#rBack,#rSettings,#rBookmark');
  if(!t) return;
  if(t.dataset.like){ if(window.toggleLike) window.toggleLike(t.dataset.like); return; }
  if(t.dataset.book){ location.hash='book/'+t.dataset.book; return; }
  if(t.dataset.read){ openReader(t.dataset.read, t.dataset.pos); return; }
  if(t.dataset.cat){ S.cat=t.dataset.cat; location.hash='home'; route('home'); return; }
  if(t.dataset.author){ location.hash='search/'+encodeURIComponent(t.dataset.author); route('search/'+encodeURIComponent(t.dataset.author)); return; }
  if(t.dataset.go){ location.hash=t.dataset.go; return; }
  if(t.dataset.shelf){ const id=t.dataset.shelf; const i=S.shelf.indexOf(id); if(i<0)S.shelf.push(id); else S.shelf.splice(i,1); save('rw_shelf',S.shelf); route(location.hash.slice(1)||'home'); return; }
  if(t.classList.contains('tab')){ location.hash=t.dataset.tab; return; }
  if(t.id==='btnSearch'){ location.hash='search'; return; }
  if(t.id==='btnAccount'){ location.hash='me'; return; }
  if(t.id==='btnGoogle'){ if(window.RW_API&&S.backend) RW_API.signIn(); else toast('سجّل الدخول من نسخة الويب'); return; }
  if(t.id==='rBack'){ closeReader(); return; }
  if(t.id==='rSettings'){ openSettings(); return; }
  if(t.id==='rBookmark'){ addMark(); return; }
}

/* ---------- reader ---------- */
const R={ id:null, el:null, chapters:[], chars:0 };
async function openReader(id, pos){
  const b=S.byId[id]; if(!b) return;
  R.id=id; if(window.RWAPI) RWAPI.bump(id,'read'); $('#reader').hidden=false; document.body.style.overflow='hidden';
  $('#rTitle').textContent=b.t;
  $('#reader').dataset.rt=S.settings.theme;
  const c=$('#rContent'); c.className='r-content loading'; c.textContent='جارٍ فتح الكتاب…';
  const body=$('#rBody'); body.scrollTop=0;
  try{
    let text = await loadText(b);
    const html = toHtml(text, b);
    c.className='r-content'; c.innerHTML=html; c.dir = b.l==='ar'?'rtl':'ltr'; c.style.textAlign = b.l==='ar'?'justify':'left';
    c.style.fontSize=S.settings.size+'px'; c.style.lineHeight=S.settings.line;
    c.style.fontFamily=S.settings.serif?'var(--serif)':'var(--ui)';
    const p = pos!=null? parseFloat(pos) : progressOf(id);
    requestAnimationFrame(()=>{ body.scrollTop = p * (body.scrollHeight-body.clientHeight); updProgress(); });
    body.onscroll=()=>{ updProgress(); };
  }catch(err){ c.className='r-content'; c.innerHTML='<p style="text-align:center;color:var(--ink3)">تعذّر فتح الملف. تأكد من الاتصال بالإنترنت.</p>'; }
}
async function loadText(b){
  const res=await fetch(b.f);
  if(!res.ok) throw new Error('http '+res.status);
  if(b.f.endsWith('.gz')){
    if(!window.DecompressionStream) throw new Error('no decompressor');
    const ds=new DecompressionStream('gzip');
    const stream=res.body.pipeThrough(ds);
    return await new Response(stream).text();
  }
  return await res.text();
}
function cleanHeading(t){
  return t.replace(/[\[\]{}<>|]/g,' ').replace(/\s*[.,;:]+\s*$/,'').replace(/\s+/g,' ').trim();
}
function toHtml(text,b){
  const rtl=b.l==='ar';
  let blocks=text.split(/\n{2,}/).map(s=>s.trim()).filter(Boolean);
  // skip Project Gutenberg front matter: start at the first chapter heading
  if(!rtl){
    const i=blocks.findIndex(x=>/^(chapter\s+[ivxlcdm\d]+|chapter\s+one|book\s+[ivxlcdm]+|part\s+[ivxlcdm]+)/i.test(x.replace(/\n/g,' ').trim()) && x.length<90);
    if(i>0) blocks=blocks.slice(i);
  }
  let out=`<h1>${esc(b.t)}</h1><div class="meta">${esc(b.a||'')}</div>`;
  for(const blk of blocks){
    const one=blk.replace(/\n/g,' ').replace(/\s+/g,' ').trim();
    if(one.length<80 && /^(الفصل|الباب|الجزء|chapter|part|book|مقدمة|تمهيد)/i.test(one)) out+=`<h2>${esc(cleanHeading(one))}</h2>`;
    else out+=`<p>${esc(one)}</p>`;
  }
  return out;
}
function updProgress(){
  const body=$('#rBody'); if(!body) return;
  const max=body.scrollHeight-body.clientHeight;
  const p=max>0? Math.min(1,Math.max(0,body.scrollTop/max)):0;
  $('#rProg').style.width=(p*100)+'%';
  if(R.id){ S.progress[R.id]={p:p, ts:Date.now()}; if(Math.random()<.25) save('rw_progress',S.progress); }
}
function closeReader(){
  save('rw_progress',S.progress);
  $('#reader').hidden=true; document.body.style.overflow='';
  const b=S.byId[R.id]; if(b) route(location.hash.slice(1)||'home');
}
function openSettings(){
  const s=S.settings;
  $('#sheetInner').innerHTML=`<h3>إعدادات القراءة</h3>
   <div class="row"><span class="lbl">حجم الخط</span><div class="stepper"><button data-size="-1">−</button><b>${s.size}</b><button data-size="1">+</button></div></div>
   <div class="row"><span class="lbl">المظهر</span><div class="seg">${[['paper','فاتح'],['sepia','سيبيا'],['night','ليلي']].map(([k,n])=>`<button data-theme="${k}" class="${s.theme===k?'is-on':''}">${n}</button>`).join('')}</div></div>
   <div class="row"><span class="lbl">الخط</span><div class="seg"><button data-serif="1" class="${s.serif?'is-on':''}">نسخ</button><button data-serif="0" class="${!s.serif?'is-on':''}">حديث</button></div></div>
   <div class="row"><span class="lbl">تباعد الأسطر</span><div class="seg">${[[1.7,'ضيق'],[1.95,'عادي'],[2.2,'واسع']].map(([v,n])=>`<button data-line="${v}" class="${s.line==v?'is-on':''}">${n}</button>`).join('')}</div></div>`;
  $('#sheet').hidden=false;
  $('#sheet').onclick=e=>{
    if(e.target.id==='sheet'){ $('#sheet').hidden=true; return; }
    const b=e.target.closest('button'); if(!b) return;
    if(b.dataset.size){ S.settings.size=Math.min(32,Math.max(15,S.settings.size+parseInt(b.dataset.size))); }
    if(b.dataset.theme){ S.settings.theme=b.dataset.theme; document.body.dataset.theme=b.dataset.theme==='night'?'dark':'light'; $('#reader').dataset.rt=b.dataset.theme; }
    if(b.dataset.serif){ S.settings.serif=b.dataset.serif==='1'; }
    if(b.dataset.line){ S.settings.line=parseFloat(b.dataset.line); }
    save('rw_settings',S.settings);
    const c=$('#rContent'); c.style.fontSize=S.settings.size+'px'; c.style.lineHeight=S.settings.line; c.style.fontFamily=S.settings.serif?'var(--serif)':'var(--ui)';
    openSettings();
  };
}
function addMark(){
  if(!R.id) return;
  const body=$('#rBody'); const max=body.scrollHeight-body.clientHeight;
  const p=max>0? body.scrollTop/max:0;
  const arr=S.marks[R.id]||[];
  arr.push({p:p, ts:Date.now(), text:'صفحة '+Math.round(p*100)+'%'});
  S.marks[R.id]=arr; save('rw_marks',S.marks); toast('تمت إضافة إشارة');
}

window.RW = {S, route, toast, nf};
document.addEventListener('DOMContentLoaded', boot);
})();
/* روايات — الحسابات: جوجل، البروفايل العام، الرفع، العدادات */
(function(){
'use strict';
const SB = { url: 'https://nhwxyyqwpvpimobqpmaa.supabase.co', key: 'sb_publishable_B0_HFSZiJOO9bxDJj5LBeg_qfJTHk7j' };
const SITE = location.origin + location.pathname;
const $ = s => document.querySelector(s);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let S = null;                    // window.RW.S
let session = load('rw_session', null);
let me = null;                   // profile row

function load(k,d){ try{const v=JSON.parse(localStorage.getItem(k)); return v==null?d:v;}catch(e){return d;} }
function save(k,v){ try{localStorage.setItem(k,JSON.stringify(v));}catch(e){} }
function toast(m){ if(window.RW&&RW.toast) RW.toast(m); }

function sb(path, opts){
  opts = opts || {};
  const h = Object.assign({'apikey':SB.key,'Authorization':'Bearer '+((session&&session.access_token)||SB.key)}, opts.headers||{});
  return fetch(SB.url+path, Object.assign({}, opts, {headers:h}));
}
async function sbj(path, opts){ const r=await sb(path,opts); if(!r.ok) throw new Error('sb '+r.status); const t=await r.text(); return t?JSON.parse(t):null; }

/* ---------- session ---------- */
function parseHash(){
  if(!location.hash.includes('access_token')) return false;
  const p = new URLSearchParams(location.hash.slice(1));
  const at = p.get('access_token'), rt = p.get('refresh_token');
  if(!at) return false;
  session = {access_token:at, refresh_token:rt, at:Date.now()};
  save('rw_session', session);
  history.replaceState(null,'',SITE);
  return true;
}
function uidFromToken(){
  try{ const p = JSON.parse(atob(session.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))); return p.sub; }catch(e){ return null; }
}
async function refresh(){
  if(!session || !session.refresh_token) return false;
  try{
    const r = await fetch(SB.url+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{'apikey':SB.key,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:session.refresh_token})});
    if(!r.ok) return false;
    const d = await r.json();
    session = {access_token:d.access_token, refresh_token:d.refresh_token, at:Date.now()};
    save('rw_session', session); return true;
  }catch(e){ return false; }
}
async function loadMe(){
  if(!session) return null;
  const uid = uidFromToken(); if(!uid) return null;
  try{
    const rows = await sbj('/rest/v1/rw_profiles?uid=eq.'+uid+'&select=*');
    me = rows && rows[0] ? rows[0] : null;
  }catch(e){ me = null; }
  return me;
}
function signIn(){
  location.href = SB.url + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(SITE);
}
function signOut(){ session=null; me=null; save('rw_session',null); location.hash='me'; location.reload(); }

/* ---------- profile ---------- */
async function completeProfile(){
  const uid = uidFromToken(); if(!uid) return;
  const sh = document.getElementById('sheet'), inner = document.getElementById('sheetInner');
  if(!sh||!inner) return;
  inner.innerHTML = `<h3>كمّل حسابك</h3>
    <div class="row"><span class="lbl">الاسم</span><input id="pfName" class="inp" placeholder="اسمك اللي يظهر للناس"></div>
    <div class="row"><span class="lbl">اليوزرنيم</span><input id="pfUser" class="inp" dir="ltr" placeholder="username"></div>
    <div class="row"><span class="lbl">السن (اختياري)</span><input id="pfAge" class="inp" type="number" inputmode="numeric" placeholder="—"></div>
    <div style="margin-top:14px"><button class="btn brand" id="pfSave">حفظ ومتابعة</button></div>`;
  sh.hidden = false;
  document.getElementById('pfSave').onclick = async () => {
    const uname = (document.getElementById('pfUser').value||'').trim().toLowerCase().replace(/[^a-z0-9_]/g,'');
    const name = (document.getElementById('pfName').value||'').trim() || uname;
    const age = parseInt(document.getElementById('pfAge').value||'0',10)||null;
    if(uname.length<3){ toast('اليوزرنيم ٣ حروف على الأقل'); return; }
    const row = {uid:uid, username:uname, name:name, age:age};
    const r = await sb('/rest/v1/rw_profiles',{method:'POST',headers:{'Content-Type':'application/json','Prefer':'resolution=merge-duplicates'},body:JSON.stringify(row)});
    if(!r.ok){ toast('اليوزرنيم مستخدم، جرّب غيره'); return; }
    me = row; sh.hidden = true; render();
  };
}

async function profilePage(username){
  let p=null, books=[];
  try{
    const rows = await sbj('/rest/v1/rw_profiles?username=eq.'+encodeURIComponent(username)+'&select=*');
    p = rows && rows[0];
    if(p){ books = await sbj('/rest/v1/rw_books?uploader=eq.'+p.uid+'&select=*&order=created_at.desc') || []; }
  }catch(e){}
  if(!p) return '<div class="empty">مفيش حساب بالاسم ده</div>';
  const total = books.reduce((a,b)=>a+(b.views||0),0), reads = books.reduce((a,b)=>a+(b.reads||0),0), likes = books.reduce((a,b)=>a+(b.likes||0),0);
  return `<div class="profile-head"><div class="avatar">${esc((p.name||'ر')[0])}</div>
    <div class="pname">${esc(p.name||p.username)}</div><div class="puser" dir="ltr">@${esc(p.username)}</div>
    ${p.age?`<div class="puser">${esc(p.age)} سنة</div>`:''}</div>
    <div class="stats">
      <div class="stat"><b>${books.length}</b><span>كتاب</span></div>
      <div class="stat"><b>${total}</b><span>مشاهدة</span></div>
      <div class="stat"><b>${reads}</b><span>قراءة</span></div>
      <div class="stat"><b>${likes}</b><span>إعجاب</span></div></div>
    <div class="sec"><div class="sec-head"><h2>كتب ${esc(p.name||p.username)}</h2></div></div>
    ${books.length? books.map(b=>`<div class="result-row" data-up="${esc(b.file_url||'')}" data-title="${esc(b.title)}">
        <div style="min-width:0"><div class="rt">${esc(b.title)}</div><div class="ra">${esc(b.author||'')} • ${b.views||0} مشاهدة • ${b.likes||0} إعجاب</div></div></div>`).join('')
      : '<div class="empty">لسه مرفعش كتب</div>'}`;
}

async function userSearch(q){
  if(!q || q.length<2) return '';
  try{
    const rows = await sbj('/rest/v1/rw_profiles?or=(username.ilike.*'+encodeURIComponent(q)+'*,name.ilike.*'+encodeURIComponent(q)+'*)&select=username,name&limit=8');
    if(!rows || !rows.length) return '';
    return `<div class="sec"><div class="sec-head"><h2>حسابات</h2></div></div>` +
      rows.map(p=>`<div class="result-row" data-profile="${esc(p.username)}"><div class="avatar" style="width:44px;height:44px;font-size:18px;margin:0">${esc((p.name||'ر')[0])}</div>
        <div style="min-width:0"><div class="rt">${esc(p.name||p.username)}</div><div class="ra" dir="ltr">@${esc(p.username)}</div></div></div>`).join('');
  }catch(e){ return ''; }
}

/* ---------- upload ---------- */
async function uploadBook(){
  if(!session){ toast('سجّل دخول الأول'); signIn(); return; }
  const f = document.createElement('input'); f.type='file'; f.accept='.txt,.epub,.pdf';
  f.onchange = () => {
    const file = f.files[0]; if(!file) return;
    const sh = document.getElementById('sheet'), inner = document.getElementById('sheetInner');
    if(!sh||!inner) return;
    inner.innerHTML = `<h3>ارفع كتاب</h3>
      <div class="row"><span class="lbl">الملف</span><span style="font-size:12px;color:var(--ink3)" dir="ltr">${esc(file.name)}</span></div>
      <div class="row"><span class="lbl">اسم الكتاب</span><input id="upTitle" class="inp" value="${esc(file.name.replace(/\.[^.]+$/,''))}"></div>
      <div class="row"><span class="lbl">الكاتب</span><input id="upAuthor" class="inp" placeholder="اسم الكاتب"></div>
      <div style="margin-top:14px"><button class="btn brand" id="upGo">ارفع</button></div>`;
    sh.hidden = false;
    document.getElementById('upGo').onclick = async () => {
      const title = (document.getElementById('upTitle').value||'').trim();
      const author = (document.getElementById('upAuthor').value||'').trim();
      if(!title){ toast('اكتب اسم الكتاب'); return; }
      toast('بيرفع…');
      try{
        const uid = uidFromToken();
        const path = uid + '/' + Date.now() + '-' + file.name.replace(/[^\w.\-]+/g,'_');
        const up = await fetch(SB.url+'/storage/v1/object/riwayat/'+path, {method:'POST', headers:{'apikey':SB.key,'Authorization':'Bearer '+session.access_token,'Content-Type':file.type||'application/octet-stream','x-upsert':'true'}, body:file});
        if(!up.ok) throw new Error('upload '+up.status);
        const url = SB.url + '/storage/v1/object/public/riwayat/' + path;
        const ext = (file.name.split('.').pop()||'').toLowerCase();
        const row = {title:title, author:author, lang:/[\u0600-\u06FF]/.test(title)?'ar':'en', file_url:url, file_type:ext, uploader:uid, uploader_name:(me&&me.name)||''};
        const ins = await sb('/rest/v1/rw_books',{method:'POST',headers:{'Content-Type':'application/json','Prefer':'return=representation'},body:JSON.stringify(row)});
        if(!ins.ok) throw new Error('row '+ins.status);
        sh.hidden = true; toast('اترفع ✓'); location.hash='u/'+((me&&me.username)||'');
      }catch(e){ toast('الرفع فشل: '+e.message); }
    };
  };
  f.click();
}

/* ---------- uploaded books in the library ---------- */
async function mergeUploads(){
  if(!window.RW || !RW.S) return;
  try{
    const rows = await sbj('/rest/v1/rw_books?select=*&order=created_at.desc&limit=200');
    if(!rows) return;
    const S2 = RW.S;
    rows.forEach(b=>{
      const id = 'up-' + b.id;
      if(S2.byId[id]) return;
      const item = {id:id, t:b.title, a:b.author||'', l:b.lang||'ar', y:(b.created_at||'').slice(0,4),
        c:[b.category||'مرفوع'], f:b.file_url, w:0, r:1500, d:b.description||'كتاب مرفوع من أحد القراء.',
        cover_url:b.cover_url, up:true, views:b.views||0, likes:b.likes||0, uploader:b.uploader_name||'', bid:b.id};
      S2.books.unshift(item); S2.byId[id]=item;
    });
    if(rows.length) render();
  }catch(e){}
}

async function trendingAccounts(){
  try{
    const books = await sbj('/rest/v1/rw_books?select=uploader,likes,views,uploader_name') || [];
    if(!books.length) return '';
    const profs = await sbj('/rest/v1/rw_profiles?select=uid,username,name') || [];
    const byUid = {};
    profs.forEach(p=>byUid[p.uid]=p);
    const agg = {};
    books.forEach(b=>{ if(!b.uploader) return;
      const a = agg[b.uploader] || (agg[b.uploader]={uid:b.uploader, books:0, likes:0, views:0, name:b.uploader_name||''});
      a.books++; a.likes += b.likes||0; a.views += b.views||0; });
    const list = Object.values(agg).map(a=>Object.assign(a, {username:(byUid[a.uid]||{}).username, name:(byUid[a.uid]||{}).name || a.name}))
      .filter(a=>a.username).sort((x,y)=>(y.likes+y.views)-(x.likes+x.views)).slice(0,10);
    if(!list.length) return '';
    return `<div class="sec"><div class="sec-head"><h2>حسابات رائجة</h2></div></div>` +
      list.map(a=>`<div class="result-row" data-profile="${esc(a.username)}">
        <div class="avatar" style="width:46px;height:46px;font-size:19px;margin:0">${esc((a.name||'ر')[0])}</div>
        <div style="min-width:0"><div class="rt">${esc(a.name||a.username)}</div>
        <div class="ra" dir="ltr">@${esc(a.username)}</div></div>
        <div style="margin-inline-start:auto;font-size:11.5px;color:var(--ink3);text-align:end">${a.books} كتاب<br>${a.likes} إعجاب</div></div>`).join('');
  }catch(e){ return ''; }
}

async function likeState(bid){
  if(!session) return {count:0, liked:false};
  try{
    const uid = uidFromToken();
    const [c, mine] = await Promise.all([
      sbj('/rest/v1/rw_books?id=eq.'+bid+'&select=likes'),
      sbj('/rest/v1/rw_likes?book_id=eq.'+bid+'&uid=eq.'+uid+'&select=book_id')
    ]);
    return {count:(c&&c[0]&&c[0].likes)||0, liked:!!(mine&&mine.length)};
  }catch(e){ return {count:0, liked:false}; }
}
async function toggleLike(bid){
  if(!session){ toast('سجّل دخول الأول'); signIn(); return; }
  const uid = uidFromToken();
  const st = await likeState(bid);
  if(st.liked) await sb('/rest/v1/rw_likes?book_id=eq.'+bid+'&uid=eq.'+uid,{method:'DELETE'});
  else await sb('/rest/v1/rw_likes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({uid:uid, book_id:bid})});
  render();
}
window.toggleLike = toggleLike;

/* ---------- counters ---------- */
function bump(bookId, kind){ try{ sb('/rest/v1/rpc/rw_bump',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_book:bookId,p_kind:kind})}); }catch(e){} }

/* ---------- hook into the app ---------- */
function render(){ if(window.RW && RW.route) RW.route(location.hash.slice(1)||'home'); }

function boot(){
  S = window.RW && RW.S;
  parseHash();
  loadMe().then(()=>{ if(session && !me) completeProfile(); render(); });
  document.addEventListener('click', async e=>{
    const g = e.target.closest('#btnGoogle,[data-profile],[data-up],#btnUpload,#btnSignOut');
    if(!g) return;
    if(g.id==='btnGoogle'){ signIn(); return; }
    if(g.id==='btnUpload'){ uploadBook(); return; }
    if(g.id==='btnSignOut'){ signOut(); return; }
    if(g.dataset.profile){ location.hash='u/'+g.dataset.profile; return; }
    if(g.dataset.up){ window.open(g.dataset.up,'_blank'); return; }
  });
  // reader hooks
  const origOpen = window.openReaderHook;
  window.RWAPI = { signIn, signOut, bump, userSearch, profilePage, trendingAccounts, mergeUploads, me:()=>me, hasSession:()=>!!session };
  setTimeout(mergeUploads, 900);
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', ()=>setTimeout(boot,300));
else setTimeout(boot,300);
})();
