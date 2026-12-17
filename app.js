'use strict';
const by = id => document.getElementById(id);
const total = 604;
const nf = new Intl.NumberFormat('ar-EG');
const dayData = new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'});
const dateLabel = new Intl.DateTimeFormat('ar-EG',{timeZone:'Africa/Cairo',weekday:'long',day:'numeric',month:'long'});
const good = n => Number.isInteger(n) && n >= 1 && n <= total;
const keys = {done:'tadabbur.wird.v1',bookmark:'tadabbur.bookmark.v1'};
const memory = new Map();
function get(key) { if(memory.has(key))return memory.get(key); try{return localStorage.getItem(key)}catch{by('unsaved').hidden=false; return null;} }
function put(key,val){ memory.set(key,val); try{localStorage.setItem(key,val)}catch{by('unsaved').hidden=false;} }
const qrResumeKey='tadabbur.quran.resume.v1';
function resumeAllowed(){try{return globalThis.tadPrefs?.get('resume')??JSON.parse(get('tadabbur.settings.v1'))?.resume!==false;}catch{return true;}}
function readResume(){try{if(!resumeAllowed())return {page:Number(get(keys.bookmark))||1,verse:null};const state=JSON.parse(get(qrResumeKey));if(state&&good(state.page))return state;}catch{}return {page:Number(get(keys.bookmark))||1,verse:null};}
let current = readResume().page, pendingVerse=readResume().verse;
if(!good(current))current=1;
function day(){return dayData.format(new Date());}
function updateDay(){
 const done=get(keys.done)===day(); by('date').textContent=dateLabel.format(new Date());
 by('toggle').textContent=done?'إلغاء علامة الإتمام':'أنهيت ورد اليوم';
 by('toggle').setAttribute('aria-pressed',String(done));by('ward-progress').value=done?1:0;
 by('completed').textContent=done?'تمّ الورد اليوم':'لسه الورد مش مكتمل';
 const resume=readResume();by('bookmark-shortcut').textContent=((resumeAllowed()&&get(qrResumeKey))||get(keys.bookmark))&&good(resume.page)?`تابع من صفحة ${nf.format(resume.page)}`:'افتح المصحف';
}
function updatePage(){by('page').textContent=`${nf.format(current)} من ${nf.format(total)}`;by('page').setAttribute('aria-label',`صفحة ${nf.format(current)} من ${nf.format(total)}. الانتقال السريع`);by('number').placeholder=nf.format(current);by('previous').disabled=current===1;by('next').disabled=current===total;}
function facsimile(){const f=globalThis.tadFacsimile;return (f&&f.status==='ready'&&typeof f.pageUrl==='function')?f:null;}
let mushafSeq=0,typesetFontFamily=null;
function typeset(){const t=globalThis.tadTypeset;return (t&&t.status==='ready'&&typeof t.getPage==='function'&&t.fontFamily&&t.fontUrl)?t:null;}
async function renderTypeset(t,seq){
  by('reader-state').hidden=true;by('reader-ready').hidden=false;
  by('reader-credit').hidden=true;
  updatePage();
  const box=by('reader-page');box.setAttribute('aria-busy','true');
  try{
    if(/^https?:/i.test(t.fontUrl))throw Error('external_font_rejected');
    if(typesetFontFamily!==t.fontFamily){
      const resp=await fetch(t.fontUrl);
      if(!resp.ok)throw Error('font_fetch_failed');
      const buf=await resp.arrayBuffer();
      if(t.fontSha256){
        const hexA=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),x=>x.toString(16).padStart(2,'0')).join('');
        if(hexA!==t.fontSha256)throw Error('font_integrity_failure');
      }
      const font=new FontFace(t.fontFamily,buf);
      await font.load();document.fonts.add(font);typesetFontFamily=t.fontFamily;
    }
    const data=await t.getPage(current);
    if(seq!==mushafSeq)return;
    const sheet=document.createElement('div');sheet.className='mushaf-sheet mushaf-typeset';sheet.lang='ar';sheet.dir='rtl';
    sheet.style.setProperty('--mushaf-typeset-font',t.fontFamily);
    const secs=Array.isArray(data.sections)?data.sections:[];
    for(let li=0;li<(data.lines||[]).length;li++){
      const line=data.lines[li];const sec=secs[li];
      if(sec&&typeof sec.name==='string'&&sec.name&&sec.beginsAtAyah===1){
        const h=document.createElement('div');h.className='mushaf-surah-header';h.textContent='سورة '+sec.name;
        sheet.append(h);
      }
      const row=document.createElement('div');row.className='mushaf-line mushaf-words';
      for(const tok of line){
        if(tok&&tok.t==='verse'&&Number.isInteger(tok.aya)&&tok.aya>=1&&tok.aya<=286){
          const m=document.createElement('button');m.type='button';m.className='mushaf-verse-marker';m.textContent=nf.format(tok.aya);
          m.setAttribute('aria-label',`الآية ${nf.format(tok.aya)}`);
          if(Number.isInteger(tok.verse)){m.dataset.verse=String(tok.verse);m.onclick=()=>window.dispatchEvent(new CustomEvent('tadabbur:verse',{detail:tok.verse}));}
          row.lastElementChild.lastElementChild.append(m);
          row.append(' ');
        }else if(tok&&tok.t==='text'&&typeof tok.s==='string'){
          const verse=document.createElement('span');verse.className='mushaf-verse';verse.dataset.key=`${tok.surah}:${tok.aya}`;
          const prefix=tok.sourceOpeningLength||0;
          if(prefix){const o=document.createElement('span');o.className='mushaf-opening';o.textContent=tok.s.slice(0,prefix);verse.append(o);}
          const body=tok.s.slice(prefix);
          const end=body.lastIndexOf(' ')+1;
          const tail=document.createElement('span');tail.className='mushaf-verse-tail';tail.textContent=body.slice(end);
          verse.append(body.slice(0,end),tail);row.append(verse);
        }
      }
      sheet.append(row);
    }
    if(seq!==mushafSeq)return;
    box.replaceChildren(sheet);
    const pin=pendingVerse;pendingVerse=null;
    window.dispatchEvent(new CustomEvent('tadabbur:quranPage',{detail:{page:current,data,pin}}));
  }catch(e){
    if(seq===mushafSeq){by('reader-ready').hidden=true;by('reader-state').hidden=false;}
  }finally{if(seq===mushafSeq)box.setAttribute('aria-busy','false');}
}
function showMushafPage(){
  const seq=++mushafSeq;
 window.dispatchEvent(new Event('tadabbur:quranLoading'));
  const f=facsimile();
  if(f){
    by('reader-state').hidden=true;by('reader-ready').hidden=false;
    const credit=by('reader-credit');credit.textContent=f.editionCredit||'';credit.hidden=!credit.textContent;
    updatePage();
    const box=by('reader-page');box.textContent='';
    const img=document.createElement('img');img.className='mushaf-facsimile';img.decoding='async';img.alt=`صفحة ${nf.format(current)} من ${nf.format(f.pageCount||604)}`;img.src=f.pageUrl(current);
    box.append(img);
    return;
  }
  const t=typeset();
  if(t){void renderTypeset(t,seq);return;}
  const credit=by('reader-credit');credit.textContent='Quran data provided by Quran Foundation.';credit.hidden=false;
  if(globalThis.tadabburReader.hasSource()){by('reader-state').hidden=true;by('reader-ready').hidden=false;updatePage();void globalThis.tadabburReader.show(current);}
  else{by('reader-ready').hidden=true;by('reader-state').hidden=false;}
}
function move(n,pin=null){if(!good(n)||(!facsimile()&&!typeset()&&!globalThis.tadabburReader.hasSource()))return;current=n;pendingVerse=pin;by('number').value='';by('error').hidden=true;by('number').removeAttribute('aria-invalid');window.scrollTo(0,0);updatePage();showMushafPage();}
function view(){
  const ids=['today','mushaf','adhkar','favorites','more','dhikr','settings','khatma','tasbih','duas','prayer','harvest'];
  const route=location.hash.slice(1);let id=route.startsWith('settings/')?'settings':route==='more/sources/tafsir'?'more':route.startsWith('dhikr/')?'dhikr':route.startsWith('adhkar/')?'adhkar':route;
  if(!ids.includes(id))id='today';
  const tab=(id==='khatma'||id==='tasbih'||id==='duas'||id==='prayer'||id==='harvest')?'today':id==='settings'?'more':id==='dhikr'?(route.endsWith('/favorites')?'favorites':'adhkar'):id;
  const wasReader=document.body.dataset.view==='mushaf';
  document.body.dataset.view=id;
  if(wasReader&&id!=='mushaf')document.body.classList.remove('qr-focus');
  window.scrollTo(0,0);
  for(const x of ids){
    by('tab-'+x).hidden=x!==id;
    const el=document.querySelector(`[data-tab="${x}"]`);
    if(el){if(x===tab)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');}
  }
  updateDay();if(id==='mushaf')showMushafPage();
  if(route==='more/sources/tafsir'){
    by('tad-sources').open=true;requestAnimationFrame(()=>{const h=by('tad-tafsir-source');h.focus({preventScroll:true});h.scrollIntoView({block:'center'});});
  }
  window.dispatchEvent(new CustomEvent('tadabbur:view',{detail:{id,route,tab}}));
}
by('toggle').onclick=()=>{const done=get(keys.done)!==day();put(keys.done,done?day():'');updateDay();dispatchEvent(new CustomEvent('tadabbur:activity',{detail:{kind:'ward',done}}));};
by('bookmark-shortcut').onclick=()=>{const r=readResume();if(good(r.page)){current=r.page;pendingVerse=r.verse;}};
by('previous').onclick=()=>move(current-1); by('next').onclick=()=>move(current+1);
by('jump').onsubmit=e=>{e.preventDefault(); const t=by('number').value.trim().replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15));if(!/^\d{1,3}$/.test(t)||!good(Number(t))){by('error').textContent=`اكتب رقم صفحة من ١ إلى ${nf.format(total)}.`;by('error').hidden=false;by('number').setAttribute('aria-invalid','true');by('number').focus();return;}document.getElementById('qr-jump-box').close();move(Number(t));};
by('number').oninput=()=>{by('error').hidden=true;by('number').removeAttribute('aria-invalid');};
window.addEventListener('hashchange',view);window.addEventListener('pageshow',updateDay);document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateDay();});updatePage();view();

window.addEventListener('tadabbur:readerAvailable',()=>{if(location.hash==='#mushaf')showMushafPage();});
/* RTL book: drag the current leaf to the right to go forward. */
(()=>{let start=null;const el=by('reader-page');
el.addEventListener('touchstart',e=>{const t=e.changedTouches[0];start=e.touches.length===1&&(window.visualViewport?.scale??1)<=1.02?[t.clientX,t.clientY]:null;},{passive:true});
el.addEventListener('touchcancel',()=>{start=null;},{passive:true});
el.addEventListener('touchend',e=>{if(!start||e.touches.length)return;const [x,y]=start;start=null;const t=e.changedTouches[0],dx=t.clientX-x,dy=t.clientY-y;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5&&!e.target.closest('button')){move(current+(dx>0?1:-1));}},{passive:true});})();

by('tad-font-license').addEventListener('toggle',async e=>{
  if(!e.target.open||e.target.dataset.loaded==='yes')return;
  const pre=by('tad-font-license-text');pre.textContent='جارٍ فتح رخصة الخط…';
  try{const r=await fetch('licenses-OFL.txt');if(!r.ok)throw Error('font license unavailable');pre.textContent=await r.text();e.target.dataset.loaded='yes';}
  catch{pre.textContent='تعذّر فتح نسخة الرخصة المرفقة. يمكنك فتحها من الرابط أدناه.';}
});
