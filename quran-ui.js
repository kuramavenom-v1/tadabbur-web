'use strict';
(()=>{
 const pageEl=by('reader-page'), prefKey='tadabbur.quran.display.v1', marksKey='tadabbur.quran.marks.v1';
 const read=(k,d)=>{try{return JSON.parse(get(k))??d;}catch{return d;}};
 const store=(k,v)=>put(k,JSON.stringify(v));
 const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 const btn=(text,fn,cls)=>{const b=make('button',text,cls);b.type='button';b.onclick=fn;return b;};
 const arabicNumber=s=>Number(String(s).trim().replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15)));
 const norm=s=>s.normalize('NFKD').replace(/[\p{M}\u0640\u0670\u06D6-\u06ED]/gu,'').replace(/[ٱأإآ]/g,'ا').replace(/[ىٰ]/g,'ي').replace(/ة/g,'ه').replace(/[^\p{L}\p{N} ]/gu,' ').replace(/\s+/g,' ').trim();
 let model=null, shownPage=0, currentVerse=null, chosen=null, resumeTimer=0, scrollGuard=0, headerVerse=null;
 let pref=read(prefKey,{});
 const themes={white:'أبيض',cream:'كريمي',dark:'داكن'};
 if(!Object.hasOwn(themes,pref.theme))pref.theme='white';
 if(!Number.isInteger(pref.size)||pref.size<22||pref.size>40)pref.size=26;
 function index(){
   if(model)return model;
   const p=globalThis.TadabburTanzilPack;if(!p)return null;
   const suras=[], verses=[], byLocation=new Map();
   for(let page=1;page<=p.pageCount;page++){
      const data=p.getPage(page);
      for(let i=0;i<data.lines.length;i++){
         const section=data.sections[i];
         for(const r of data.lines[i])if(r.t==='text'){
            const name=section.name;const v={id:r.n,surah:r.surah,aya:r.aya,page,name,text:r.s.slice(r.sourceOpeningLength||0)};
            verses[r.n]=v;byLocation.set(`${v.surah}:${v.aya}`,v);
            if(!suras[v.surah])suras[v.surah]={name,first:v,limit:v.aya};else suras[v.surah].limit=v.aya;
         }
      }
   }
   const juz=(globalThis.tadJuzStarts||[]).map(pair=>byLocation.get(pair.join(':')));
   model={suras,verses,byLocation,juz};return model;
 }
 function place(v){
   if(!v||headerVerse===v.id)return;headerVerse=v.id;
   by('qr-surah').textContent=`سورة ${v.name}`;
   let j=index().juz.findIndex(x=>x&&x.id>v.id);if(j<0)j=index().juz.length;
   by('qr-juz').textContent=j?`الجزء ${nf.format(j)}`:'';
 }
 function applyPrefs(){const q=by('tab-mushaf');q.dataset.paper=pref.theme;q.style.setProperty('--qr-font',`${pref.size}px`);by('qr-size').textContent=nf.format(pref.size);by('qr-minus').disabled=pref.size<=22;by('qr-plus').disabled=pref.size>=40;
   for(const b of by('qr-themes').children)b.setAttribute('aria-pressed',String(b.dataset.theme===pref.theme));}
 function openDialog(id){const d=by(id);if(!d.open)d.showModal();}
 function closeDialog(id){const d=by(id);if(d.open)d.close();}
 for(const d of document.querySelectorAll('#tab-mushaf dialog')){const title=d.querySelector('h2');if(!title.id)title.id=`${d.id}-title`;d.setAttribute('aria-labelledby',title.id);}
 for(const b of document.querySelectorAll('#tab-mushaf [data-close]'))b.onclick=()=>b.closest('dialog').close();
 function saveResume(v){if(!v||v.page!==shownPage||document.body.dataset.view!=='mushaf')return;currentVerse=v;place(v);if(!resumeAllowed())return;const newValue=JSON.stringify({page:v.page,verse:v.id});if(get(qrResumeKey)!==newValue)put(qrResumeKey,newValue);}
 function firstVisible(){
   if(!shownPage||document.body.dataset.view!=='mushaf'||shownPage!==current||performance.now()<scrollGuard)return;
   const cards=[...pageEl.querySelectorAll('.mushaf-verse')];if(!cards.length)return;
   const item=cards.find(e=>[...e.getClientRects()].some(r=>r.bottom>=18&&r.top<innerHeight*.6));
   const id=item?.querySelector('.mushaf-verse-marker')?.dataset.verse;
   if(id)saveResume(index().verses[id]);
 }
 addEventListener('scroll',()=>{clearTimeout(resumeTimer);resumeTimer=setTimeout(firstVisible,180);},{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)firstVisible();});
 addEventListener('pagehide',firstVisible);
 function scrollToVerse(v){const hit=pageEl.querySelector(`[data-verse="${v.id}"]`)?.closest('.mushaf-verse');if(!hit)return;
   hit.classList.add('qr-hit');hit.scrollIntoView({block:'center'});scrollGuard=performance.now()+600;setTimeout(()=>hit.classList.remove('qr-hit'),1700);
 }
 addEventListener('tadabbur:quranPage',e=>{
   const {page,data,pin}=e.detail;shownPage=page;
   const m=index();if(!m)return;const first=data.lines[0].find(x=>x.t==='text');
   const v=m.verses[pin]?.page===page?m.verses[pin]:m.verses[first.n];
   saveResume(v);if(pin===v.id&&pin!==first.n)requestAnimationFrame(()=>scrollToVerse(v));
 });
 function jump(v){if(!v)return;for(const d of document.querySelectorAll('#tab-mushaf dialog[open]'))d.close();
   if(document.body.dataset.view==='mushaf')move(v.page,v.id);else{current=v.page;pendingVerse=v.id;location.hash='mushaf';}}
 function getMarks(){const a=read(marksKey,[]);return Array.isArray(a)?a.filter(x=>x&&good(x.page)&&typeof x.id==='string'&&typeof x.name==='string'):[];}
 function targetMark(mark){const m=index();const v=m.verses[mark.verse];return v?.page===mark.page?v:m.verses.find(v=>v?.page===mark.page);}
 function renderMarks(){
   const list=by('qr-bookmarks-list');list.replaceChildren();
   const a=getMarks(), legacy=Number(get(keys.bookmark));
   by('bookmark-status').textContent=a.length?`${nf.format(a.length)} إشارات محفوظة`:'لا توجد إشارات مسمّاة بعد.';
   const r=readResume();if(resumeAllowed()&&get(qrResumeKey)&&good(r.page))list.append(btn(`تابع القراءة · صفحة ${nf.format(r.page)}`,()=>jump(targetMark({page:r.page,verse:r.verse})),'qr-result'));
   if(good(legacy)&&!a.some(x=>x.page===legacy))list.append(btn(`موضعك السابق · صفحة ${nf.format(legacy)}`,()=>jump(targetMark({page:legacy})),'qr-result'));
   for(const x of a){
     const row=make('div',null,'qr-bookmark-row');const v=targetMark(x);
     const label=btn(x.name,()=>jump(v),'qr-result');label.append(make('small',`صفحة ${nf.format(x.page)}${v?` · ${v.name} ${nf.format(v.aya)}`:''}`));
     const del=btn('حذف',()=>{del.hidden=true;confirm.hidden=false;cancel.focus();});del.setAttribute('aria-label',`حذف ${x.name}`);
     const confirm=make('div',null,'qr-fields');confirm.hidden=true;
     const yes=btn('تأكيد الحذف',()=>{store(marksKey,getMarks().filter(t=>t.id!==x.id));renderMarks();});
     const cancel=btn('إلغاء',()=>{confirm.hidden=true;del.hidden=false;del.focus();});confirm.append(yes,cancel);
     row.append(label,del,confirm);list.append(row);
   }
 }
 function saveMark(v,name){if(!v)return;const all=getMarks();if(all.length>=500){by('bookmark-status').textContent='الحد الأقصى ٥٠٠ إشارة.';return;}
   const label=name.trim()||`${v.name} · ${nf.format(v.aya)}`;
   all.unshift({id:`${Date.now()}-${Math.random().toString(36).slice(2,9)}`,name:label,page:v.page,verse:v.id});store(marksKey,all);put(keys.bookmark,String(v.page));updateDay();renderMarks();by('bookmark-status').textContent='تم حفظ الإشارة.';
 }
 let bookmarkAt=null;
 function showBookmarks(v){bookmarkAt=v||currentVerse;by('qr-bookmark-name').value='';renderMarks();openDialog('qr-bookmarks');}
 by('qr-bookmarks-open').onclick=()=>showBookmarks();
 by('qr-bookmark-form').onsubmit=e=>{e.preventDefault();saveMark(bookmarkAt,by('qr-bookmark-name').value);by('qr-bookmark-name').value='';};
 function favoritesLink(){
   const root=by('qr-favorite-shortcut'), q=by('favorites-search').value, matches=getMarks().filter(x=>{const v=targetMark(x);return tadWeb.match(`${x.name} ${x.page} ${nf.format(x.page)} ${v?.name??''}`,q);});root.replaceChildren();
   if(!matches.length)root.append(make('p',q.trim()?'مفيش إشارات مطابقة.':'لسه مفيش إشارات مسمّاة في المصحف.','az-empty'));
   for(const x of matches){const v=targetMark(x),row=make('div',null,'qr-bookmark-row');const open=btn(x.name,()=>jump(v),'qr-result');open.append(make('small',`صفحة ${nf.format(x.page)}${v?` · ${v.name}`:''}`));const del=btn('حذف',()=>{del.hidden=true;confirm.hidden=false;cancel.focus();});del.setAttribute('aria-label',`حذف إشارة ${x.name}`);
    const confirm=make('div',null,'qr-fields');confirm.hidden=true;const yes=btn('تأكيد الحذف',()=>{store(marksKey,getMarks().filter(t=>t.id!==x.id));favoritesLink();by('favorites-search').focus({preventScroll:true});});const cancel=btn('إلغاء',()=>{confirm.hidden=true;del.hidden=false;del.focus();});confirm.append(yes,cancel);row.append(open,del,confirm);root.append(row);}
 }
 by('favorites-search').addEventListener('input',favoritesLink);

 addEventListener('tadabbur:view',e=>{if(e.detail.id==='favorites')favoritesLink();if(e.detail.id==='mushaf'){applyPrefs();by('qr-focus-exit').hidden=true;}});
 if(document.body.dataset.view==='favorites')favoritesLink();
 const audioHint=by('qr-listen-hint');let wasMushaf=false,hintTimer=0;
 function listenHint(view){
   const inside=view==='mushaf';if(inside===wasMushaf)return;wasMushaf=inside;clearTimeout(hintTimer);
   audioHint.textContent=inside?'لو حابب تسمع الآية، اضغط على رقمها.':'';
   if(inside)hintTimer=setTimeout(()=>{audioHint.textContent='';},5000);
 }
 addEventListener('tadabbur:view',e=>listenHint(e.detail.id));listenHint(document.body.dataset.view);
 function fillJump(){const m=index(),s=by('qr-sura-select'),j=by('qr-juz-select');if(!s.length){for(const [i,x] of m.suras.entries())if(x){const o=make('option',x.name);o.value=i;s.append(o);}for(const [i,x] of m.juz.entries())if(x){const o=make('option',`الجزء ${nf.format(i+1)}`);o.value=i;j.append(o);}}
   if(currentVerse){s.value=currentVerse.surah;let i=m.juz.findIndex(v=>v.id>currentVerse.id);j.value=i<0?m.juz.length-1:i-1;}
   by('qr-aya-input').value=currentVerse?.aya||1;by('qr-aya-error').hidden=true;by('error').hidden=true;by('number').value='';
 }
 by('page').onclick=()=>{fillJump();openDialog('qr-jump-box');};
 by('qr-sura-select').onchange=()=>{by('qr-aya-input').value=1;by('qr-aya-error').hidden=true;};
 by('qr-verse-jump').onsubmit=e=>{e.preventDefault();const m=index(),s=Number(by('qr-sura-select').value),a=arabicNumber(by('qr-aya-input').value),v=m.byLocation.get(`${s}:${a}`);if(!v){const err=by('qr-aya-error');err.textContent=`اكتب رقم آية من ١ إلى ${nf.format(m.suras[s].limit)}.`;err.hidden=false;return;}jump(v);};
 by('qr-juz-jump').onsubmit=e=>{e.preventDefault();jump(index().juz[Number(by('qr-juz-select').value)]);};
 let findTimer;
 function search(){const q=norm(by('qr-query').value),out=by('qr-results'),info=by('qr-search-info');out.replaceChildren();if(q.length<2){info.textContent='اكتب حرفين على الأقل.';return;}
   const m=index();let count=0;
   const result=(label,v,sub)=>{const b=btn(label,()=>jump(v),'qr-result');if(sub)b.append(make('small',sub));out.append(b);};
   for(const x of m.suras)if(x&&norm(x.name).includes(q)){count++;if(count<=30)result(`سورة ${x.name}`,x.first,`صفحة ${nf.format(x.first.page)}`);}
   for(const v of m.verses)if(v){const text=v.normalized??(v.normalized=norm(v.text));const modern=v.modern??(v.modern=norm(v.text.replace(/و\u0670/g,'ا').replace(/ى\u0670/g,'ا').replace(/\u0670/g,'ا')));if(text.includes(q)||modern.includes(q)){count++;if(count<=30)result(`${v.name} · الآية ${nf.format(v.aya)}`,v,v.text);}}
   info.textContent=count>30?`أول ٣٠ نتيجة من ${nf.format(count)}. ضيّق البحث لرؤية نتائج أدق.`:count?`${nf.format(count)} نتيجة`:'لا توجد نتائج.';
 }
 by('qr-query').oninput=()=>{clearTimeout(findTimer);findTimer=setTimeout(search,130);};
 by('qr-search-open').onclick=()=>{openDialog('qr-search');by('qr-query').focus();};
 by('qr-options-open').onclick=()=>openDialog('qr-options');
 for(const [k,label] of Object.entries(themes)){const b=btn(label,()=>{pref.theme=k;store(prefKey,pref);applyPrefs();});b.dataset.theme=k;by('qr-themes').append(b);}
 function size(n){pref.size=Math.max(22,Math.min(40,pref.size+n));store(prefKey,pref);applyPrefs();}
 by('qr-minus').onclick=()=>size(-2);by('qr-plus').onclick=()=>size(2);applyPrefs();
 const focus=(on)=>{document.body.classList.toggle('qr-focus',on);by('qr-focus-exit').hidden=!on;if(on)by('qr-focus-exit').focus({preventScroll:true});else by('qr-options-open').focus({preventScroll:true});};
 addEventListener('tadabbur:view',e=>{if(e.detail.id==='mushaf'&&globalThis.tadPrefs?.get('readerTools')===false)focus(true);});
 if(document.body.dataset.view==='mushaf'&&globalThis.tadPrefs?.get('readerTools')===false)focus(true);
 by('qr-focus').onclick=()=>{closeDialog('qr-options');focus(true);};by('qr-focus-exit').onclick=()=>focus(false);
 addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('qr-focus'))focus(false);});
 addEventListener('tadabbur:verse',e=>{chosen=index().verses[e.detail];if(!chosen)return;saveResume(chosen);by('qr-verse-title').textContent=`${chosen.name} · الآية ${nf.format(chosen.aya)}`;by('qr-verse-text').textContent=chosen.text;by('qr-verse-status').textContent='';if(globalThis.tadPrefs?.get('verseAuto')&&typeof globalThis.tadPlayVerse==='function'){globalThis.tadPlayVerse(chosen);}else openDialog('qr-verse');});
 by('qr-verse-save').onclick=()=>{closeDialog('qr-verse');showBookmarks(chosen);};
 async function action(name){const text=chosen?.text;if(text)await tadWeb.text(name,text,by('qr-verse-status'),'تم نسخ الآية.');}
 function setReaderPref(k,v){if(k==='theme'&&Object.hasOwn(themes,v))pref.theme=v;else if(k==='size'&&Number.isInteger(v)&&v>=22&&v<=40)pref.size=v;else return;store(prefKey,pref);applyPrefs();}
 globalThis.tadQuranUI=Object.freeze({preferences:()=>({...pref}),setReaderPref,lookup:n=>index()?.verses[n],at:(s,a)=>index()?.byLocation.get(`${s}:${a}`),current:()=>currentVerse,chosen:()=>chosen,closeOptions:()=>closeDialog('qr-options'),closeVerse:()=>closeDialog('qr-verse'),go:jump});
 by('qr-verse-copy').onclick=()=>void action('copy');by('qr-verse-share').onclick=()=>void action('share');
})();
