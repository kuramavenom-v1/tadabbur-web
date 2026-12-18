'use strict';
(()=>{
 const L=tadAzkarLibrary, items=L.items, root=by('az-library'), special=new Set(['favorites','all']);
 const store={fav:'tadabbur.azkar.favorites.v1',dua:'tadabbur.duas.favorites.v1',font:'tadabbur.azkar.font.v1',progress:'tadabbur.azkar.progress.v1',last:'tadabbur.azkar.resume.v1'};
 const read=(k,d)=>{try{return JSON.parse(get(k))??d;}catch{return d;}}, write=(k,v)=>put(k,JSON.stringify(v));
 const e=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!=null)a.textContent=text;return a;};
 const b=(label,fn,cls)=>{const a=e('button',cls,label);a.type='button';a.onclick=fn;return a;};
 const l=(label,href,cls='az-button')=>{const a=e('a',cls,label);a.href=href;return a;};
 const date=()=>dayData.format(new Date()), n=x=>nf.format(x), opt=k=>globalThis.tadPrefs?.get(k);
 const isDay=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v);
 let resetLabelId=0;
 let digitSize=read(store.font,29), personal={}, sessionLast=null, stateDay=date(), refresh=null, activeAudio=null, feedbackAudio=null;
 if(!Number.isInteger(digitSize)||digitSize<23||digitSize>41)digitSize=29;
 const preferred=()=>Number(new Intl.DateTimeFormat('en',{timeZone:'Africa/Cairo',hour:'numeric',hourCycle:'h23'}).format(new Date()))>=16?'evening':'morning';
 const groupFor=s=>L.groups.find(g=>g[4].some(([x])=>x===s));
 const slot=(x,s)=>L.context(x,s,preferred());
 const key=(x,k)=>`${k}:${x.id}`;
 const target=(x,k)=>{const v=x.repeatTargets?.[k];return Number.isSafeInteger(v)&&v>=1&&v<=10000?v:null;};
 const progressDoc=()=>{const d=read(store.progress,{});return isDay(d.date)&&d.values&&typeof d.values==='object'&&!Array.isArray(d.values)?d:{date:date(),values:{}};};
 function row(x,k){const p=opt('azSave')===false?{values:personal}:progressDoc(),v=p.values[key(x,k)]||{};return {n:Number.isSafeInteger(v.n)&&v.n>=0?Math.min(v.n,target(x,k)??99999):0,done:v.done===true,doneOn:isDay(v.doneOn)?v.doneOn:isDay(p.date)?p.date:null, steps:x.steps?x.steps.map((part,i)=>Number.isSafeInteger(v.steps?.[i])?Math.max(0,Math.min(part.repeatCount,v.steps[i])):0):null};}
 const completed=(x,k)=>{const t=target(x,k),v=row(x,k);return t==null?v.done:v.n>=t;};
 const completedToday=(x,k)=>completed(x,k)&&row(x,k).doneOn===date();
 const routineSlots=new Set(['morning','evening','night']);
 const routineEntries=k=>L.sectionItems(k).flatMap(x=>x.parts?x.parts.map(part=>({x,part})):[{x,part:null}]);
 const viewOf=(x,k)=>x.arabicByCategory?.[k]?{...x,arabic:x.arabicByCategory[k],title:x.titles?.[k]||x.title}:x;
 const dailyRow=(x,k)=>{const r=row(x,k);return r.doneOn===date()?r:{...r,n:0,done:false};};
 const shownRow=(x,k)=>routineSlots.has(k)?dailyRow(x,k):row(x,k);
 const shownCompleted=(x,k)=>routineSlots.has(k)?completedToday(x,k):completed(x,k);
 const has=(v,k)=>Object.prototype.hasOwnProperty.call(v,k);
 const snapshot=(v,on)=>({n:v.n,done:v.done,doneOn:on,...(v.steps?{steps:[...v.steps]}:{})});
 function setState(x,k,num,marked,steps=null,explicitReset=false){
   const t=target(x,k),done=t==null?marked:num>=t, today=date(),r={n:num,done,doneOn:today,...(steps?{steps}:{})},id=key(x,k);
   const temporary=opt('azSave')===false,p=temporary?{date:today,values:personal}:progressDoc(),old=p.values[id];
   if((explicitReset&&!routineSlots.has(k))||!old)r.beforeDay=null;
   else {const from=isDay(old.doneOn)?old.doneOn:p.date;if(from!==today)r.beforeDay=snapshot(old,from);else if(has(old,'beforeDay'))r.beforeDay=old.beforeDay;else if(!isDay(old.doneOn))r.beforeDay=null;}
   if(temporary)personal[id]=r;
   else {const values={};for(const [id,v] of Object.entries(p.values))if(v&&typeof v==='object'){
     values[id]={...v,doneOn:isDay(v.doneOn)?v.doneOn:p.date};if(!isDay(v.doneOn)&&p.date===today&&!has(v,'beforeDay'))values[id].beforeDay=null;
   }values[id]=r;write(store.progress,{date:today,values});dispatchEvent(new CustomEvent('tadabbur:activity',{detail:{kind:'adhkar'}}));}
 }
 const which=x=>L.duaKeys.has(typeof x==='string'?x:x.id)?store.dua:store.fav;
 const favorites=k=>new Set(Array.isArray(read(k,[]))?read(k,[]):[]);
 const favorite=id=>favorites(which(id)).has(id);
 function toggleFavorite(id){if(!L.byId.has(id))return false;const k=which(id),set=favorites(k);if(set.has(id))set.delete(id);else set.add(id);write(k,[...set]);return set.has(id);}
 const allSaved=()=>items.filter(x=>favorite(x.id));
 const synonyms={'dua-parents':'الوالدين الوالدين بر الوالدين','dua-forgiveness':'المغفرة التوبة اقرأ الاستغفار','insomnia-fright':'الأرق الفزع الاستيقاظ الليل','toilet':'الحمام الخلاء','bow-prostration':'الركوع السجود','worry-distress':'الحزن الهم الكرب','patient-visit':'زيارة المريض','day-night':'اليوم والليلة كل يوم'};
 const titleOf=s=>L.getSection(s)?.title||({favorites:'الأذكار المفضّلة',all:'جميع الأذكار والأدعية'}[s]??'الأذكار');
 const sectionUrl=s=>s?`#adhkar/${s}`:'#adhkar';
 const detailUrl=(x,k,s='',legacy=false)=>`#dhikr/${encodeURIComponent(x.id)}/${k}${legacy?'/favorites':s?`/az-${s}`:''}`;
 const routeData=(route)=>{const p=route.split('/');try{const id=decodeURIComponent(p[1]||''),x=L.byId.get(id),k=p[2],back=p[3]?.replace(/^az-/,'')||'';if(x&&L.validSlot(x,k))return{x,k,back:L.getSection(back)||special.has(back)?back:'',legacy:p[3]==='favorites'};}catch{}return null;};
 function lastRead(){const r=opt('azSave')===false?sessionLast:read(store.last,null);if(r&&typeof r.route==='string')return routeData(r.route);return null;}
 function remember(x,k,s,legacy){const r={route:detailUrl(x,k,s,legacy).slice(1)};if(opt('azSave')===false)sessionLast=r;else if(get(store.last)!==JSON.stringify(r))write(store.last,r);}
 const marks=s=>opt('azMarks')===false?s.replace(/[\u064B-\u0652\u0670]/g,''):s;
 const type=x=>L.types[L.type(x)];
 const navIcon={sun:'M12 4v2m0 12v2M4 12h2m12 0h2M6 6l1.4 1.4m9.2 9.2L18 18M6 18l1.4-1.4m9.2-9.2L18 6M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',moon:'M20 15.1A8.3 8.3 0 0 1 8.9 4a8.4 8.4 0 1 0 11.1 11.1Z',mosque:'M4 20h16M6 20v-8c0-3 6-7 6-7s6 4 6 7v8M10 20v-5h4v5M12 5V3',door:'M4 20h16M7 20V5h10v15M13.5 12h.2',spark:'m12 3 2.1 6.9L21 12l-6.9 2.1L12 21l-2.1-6.9L3 12l6.9-2.1L12 3Z',beads:'M12 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm0 14v4m-2 0h4m-2-14v1m-4 2h1m6 0h1m-4 2v1',hands:'M12 20c-3 0-6-3-8-6v-4m0 4 3 2v-5l-2-2m7 11c3 0 6-3 8-6v-4m0 4-3 2v-5l2-2M12 5v4M9 6l1 3m5-3-1 3',heart:'M12 19 5.5 12.5a4 4 0 0 1 6.5-4.6 4 4 0 0 1 6.5 4.6L12 19Z',search:'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-1 4 5 5'};
 Object.assign(navIcon,{food:'M5 18h14M7 15a5 5 0 0 1 10 0v1H7v-1Zm5-7V6',clothing:'M3 16h18v2H3v-2Zm0 0 9-5 9 5m-9-5V9a2 2 0 1 0-2-2',travel:'m12 3 7 17-7-4-7 4 7-17Z',riding:'M5 11l2-5h10l2 5m-14 0h14l1 2v5H4v-5l1-2Zm2 4h1m8 0h1',water:'M12 3c2 4 5 8 5 11a5 5 0 1 1-10 0c0-3 3-7 5-11Zm-2 12c0 1 1 2 2 2',care:'M12 5v14M5 12h14',rain:'M5 13a4 4 0 0 1 2-7 5 5 0 0 1 9 2h1a3 3 0 1 1 0 6H5m3 3-1 3m5-3-1 3m5-3-1 3',wind:'M3 9h12a2 2 0 1 0-2-2m-10 5h15a2 2 0 1 1-2 2M4 16h7a2 2 0 1 1-2 2',bolt:'m13 3-8 10h6l-1 8 9-11h-6l1-7Z',book:'M12 7c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V5c-4 0-7 0-9 2v14'});
 const iconOverrides={morning:'sun',evening:'moon',home:'door',mosque:'mosque',food:'food',clothing:'clothing',travel:'travel',riding:'riding',toilet:'water',illness:'care','patient-visit':'heart',rain:'rain',wind:'wind',thunder:'bolt','dua-quran':'book','after-waking':'sun','day-night':'moon','night':'moon','post-prayer':'mosque','dua-parents':'heart'};
 const textCount=c=>c===1?'نص واحد':c===2?'نصّان':c<=10?`${n(c)} نصوص`:`${n(c)} نصًّا`;
 const svgNS='http://www.w3.org/2000/svg';
 function icon(name){const w=e('span','azl-icon'),v=document.createElementNS(svgNS,'svg'),p=document.createElementNS(svgNS,'path');v.setAttribute('viewBox','0 0 24 24');v.setAttribute('aria-hidden','true');p.setAttribute('d',navIcon[name]||navIcon.spark);v.append(p);w.append(v);return w;}
 function heading(label,description,kicker='مكتبة تَدَبَّر'){const h=e('header','azl-hero');const title=e('h1',null,label);title.tabIndex=-1;h.append(e('span','azl-kicker',kicker),title,e('p',null,description));return h;}
 function sub(label,desc){const h=e('header','azl-heading');h.append(e('h2',null,label));if(desc)h.append(e('p',null,desc));return h;}
 function external(label,url){const a=l(label,url,'');a.target='_blank';a.rel='noopener noreferrer';return a;}
 function source(x,always=false){
   const s=e('div','az-source');s.append(x.kind==='general'?'النسبة: ':'المصدر: ');
   if(x.source&&/^https:\/\//.test(x.source)){const a=l(x.reference||'عرض المصدر',x.source,'');a.target='_blank';a.rel='noopener noreferrer';s.append(a);}else s.append(x.reference||'دعاء عام غير منسوب');
   if(x.attributionLabel)s.append(e('strong','az-grade',x.attributionLabel));
   if(x.grade)s.append(e('span','az-grade',`${x.kind==='athar'?'حكم الإسناد':'درجة الحديث'}: ${x.grade}${x.gradeBy?` · ${x.gradeBy}`:''}`));
   if(x.kind==='quran'||x.verses||x.parts){const credit=e('span','az-grade','النص بالرسم العثماني من ');credit.append(external('تَنزيل','https://tanzil.net/'));s.append(credit);}
   for(const ref of x.sources||[])if(ref.label&&/^https:\/\//.test(ref.url))s.append(external(ref.label,ref.url));
   for(const ref of x.gradeAlternates||[])if(ref.grade&&/^https:\/\//.test(ref.source)){const more=e('span','az-grade','حكم على رواية أخرى: ');more.append(external(`${ref.grade}${ref.attribution?` · ${ref.attribution}`:''}`,ref.source));s.append(more);}
   if(always||opt('azSource')!==false)return s;const d=e('details','az-source');d.append(e('summary',null,'عرض المصدر'),s);return d;
 }
 function favButton(x,onChange){const f=b('',()=>{const on=toggleFavorite(x.id);state();onChange?.(on);});function state(){const on=favorite(x.id);f.textContent=on?'♥ محفوظ':'♡ حفظ';f.setAttribute('aria-label',on?'إزالة من المفضّلة':'إضافة للمفضّلة');f.setAttribute('aria-pressed',String(on));}state();return f;}
 function meter(label,done,total,includePercent=true){const p=e('div','azl-meter'),h=e('div','azl-meter-top'),pr=e('progress'),stat=e('span'),caption=e('p');stat.dir=includePercent?'ltr':'rtl';h.append(e('strong',null,label),stat);pr.max=total||1;pr.setAttribute('aria-label',label);p.append(h,pr,caption);p.update=value=>{stat.textContent=includePercent?`${n(total?Math.round(100*value/total):0)}٪`:`${n(value)} من ${n(total)}`;pr.value=value;caption.textContent=`${n(value)} من ${n(total)} مكتملة`;};p.update(done);return p;}
 const daySlots=['morning','evening','post-prayer','day-night'];
 const todayPairs=()=>daySlots.flatMap(k=>routineSlots.has(k)?routineEntries(k).map(({x})=>[x,k]):L.sectionItems(k).filter(x=>L.validSlot(x,k)).map(x=>[x,k]));
 function todayStats(){const rows=todayPairs();return{n:rows.filter(([x,k])=>completedToday(x,k)).length,all:rows.length};}
 function todayCard(){const box=e('article','azl-today'),h=e('div','azl-today-head'),t=e('div'),{n:done,all}=todayStats(),k=preferred();t.append(e('span','azl-kicker',dateLabel.format(new Date())),e('h2',null,'أذكار اليوم'));h.append(icon('sun'),t);box.append(h,meter('إنجاز أذكار اليوم',done,all),l(k==='morning'?'افتح أذكار الصباح':'افتح أذكار المساء',sectionUrl(k),'az-button az-primary'));return box;}
 function resumeCard(){const r=lastRead(),box=e('article','azl-mini');box.append(icon('moon'));const t=e('div');t.append(e('h3',null,'آخر ذكر فتحته'),e('p',null,r?viewOf(r.x,r.k).title:'ابدأ قراءة ذكر ليظهر هنا.'));box.append(t);if(r)box.append(l('تابع',detailUrl(r.x,r.k,r.back,r.legacy)));return box;}
 function favoritesCard(){const box=e('article','azl-mini'),copy=e('div'),f=allSaved();copy.append(e('h3',null,'المفضّلة'),e('p',null,f.length?`${n(f.length)} محفوظة`:'احتفظ بالأذكار والأدعية التي ترجع إليها.'));box.append(icon('heart'),copy,l('افتح المفضّلة',sectionUrl('favorites')));return box;}
 function tile(s){const rows=routineSlots.has(s.id)?routineEntries(s.id):L.sectionItems(s.id),a=l('',sectionUrl(s.id),'azl-tile');a.append(icon(iconOverrides[s.id]||s.icon),e('strong',null,s.title),e('p',null,s.description),e('span','azl-tally',textCount(rows.length)));return a;}
 function variantSlot(x,s,query=''){
   const variants=x.arabicByCategory||{},matches=Object.keys(variants).filter(k=>tadWeb.match(`${x.titles?.[k]||x.title} ${variants[k]} ${titleOf(k)}`,query));
   return query.trim()&&matches.length===1?matches[0]:slot(x,s);
 }
 function rowLink(x,s,query=''){const k=variantSlot(x,s,query),v=viewOf(x,k),back=x.arabicByCategory?k:s,a=l('',detailUrl(x,k,back),'azl-result');a.append(e('strong',null,v.title),e('small',null,`${type(v)} · ${occurrence(v,k)}`));return a;}
 const searchText=x=>[x.title,x.arabic,...Object.values(x.titles||{}),...Object.values(x.arabicByCategory||{}),x.instruction,x.note,x.reference,x.occasion,type(x),...L.placements(x).flatMap(k=>[titleOf(k),synonyms[k],...L.groups.filter(g=>g[4].some(([id])=>id===k)).map(g=>g[1])])].filter(Boolean).join(' ');
 function searchBox(hint,list,sections,buttonFilter=true){
   const block=e('section','azl-search'),label=e('label','azl-search-label'),q=e('input','azl-field'),kind=e('select','azl-field'),container=e('div','azl-results'),hits=e('div','azl-result-list'),announce=e('p','azl-note');
   q.type='search';q.placeholder=hint==='ابحث عن ذكر، دعاء أو قسم'?'ابحث في المكتبة':hint;q.setAttribute('aria-label',hint);label.append(icon('search'),q);kind.setAttribute('aria-label','تصفية حسب نوع الذكر');
   for(const [id,name] of [['all','كل الأنواع'],...Object.entries(L.types)])if(id==='all'||list.some(x=>L.type(x)===id)){const o=e('option',null,name);o.value=id;kind.append(o);}
   const bar=e('div',buttonFilter?'azl-search-bar':'azl-search-bar azl-search-only');bar.append(label);if(buttonFilter)bar.append(kind);container.append(announce,hits);block.append(bar,container);
   const isFavorites=hint==='ابحث في الأذكار المفضّلة';
   function paint(){const active=isFavorites||q.value.trim()!==''||kind.value!=='all';container.hidden=!active;if(!active)return;
     const current=(isFavorites?allSaved():list).filter(x=>(kind.value==='all'||kind.value===L.type(x))&&tadWeb.match(searchText(x),q.value));
     const sectionHits=sections&&q.value.trim()?L.groups.flatMap(g=>g[4].map(v=>v[0])).filter((x,i,a)=>a.indexOf(x)===i&&L.sectionItems(x).length&&tadWeb.match(`${titleOf(x)} ${synonyms[x]||''} ${groupFor(x)?.[1]||''} ${L.getSection(x)?.description||''}`,q.value)):[];
     const nodes=[...sectionHits.map(id=>l(`قسم · ${titleOf(id)}`,sectionUrl(id),'azl-result azl-result-section')),...current.map(x=>isFavorites?card(x,'favorites',()=>{paint();q.focus({preventScroll:true});},false,variantSlot(x,'favorites',q.value)):rowLink(x,L.placements(x)[0]||'all',q.value))];
     announce.textContent=nodes.length?`${n(current.length)} نتيجة${sectionHits.length?` · ${n(sectionHits.length)} قسم`:''}`:isFavorites&&!q.value?'لا توجد أذكار محفوظة بعد. احفظ ما تريد أن ترجع إليه من المكتبة.':'لا توجد نتائج مطابقة.';announce.setAttribute('aria-live','polite');hits.replaceChildren(...nodes);
   }
   q.addEventListener('input',paint);kind.onchange=paint;paint();return{block,container};
 }
 function renderHome(){
   const card=by('az-home');if(card)card.replaceChildren(todayCard());
 }
 function libraryHome(){
   const h=heading('الأذكار','اجعل لسانك رطبًا بذكر الله');h.append(icon('beads'));
   const shortcuts=e('div','azl-shortcuts');shortcuts.append(resumeCard(),favoritesCard());const search=searchBox('ابحث عن ذكر، دعاء أو قسم',items,true);
   const shelf=e('div','azl-shelf'), jumps=e('div','azl-group-jumps');jumps.setAttribute('aria-label','انتقل إلى مجموعة');
   for(const [gid,label,mode,desc,rows] of L.groups){const present=rows.map(([id])=>L.getSection(id)).filter(s=>s&&L.sectionItems(s.id).length);if(!present.length)continue;const g=e('details','azl-group'),summary=e('summary','azl-group-summary'),gh=sub(label,desc),cards=e('div','azl-grid');g.open=gid==='day';gh.prepend(icon(mode));summary.append(gh,e('span','azl-group-count',`${n(present.length)} أقسام`));cards.append(...present.map(tile));g.append(summary,cards);shelf.append(g);g.id=`azl-group-${gid}`;jumps.append(b(label,()=>{g.open=true;g.scrollIntoView({block:'start'});summary.focus({preventScroll:true});}));}
   const missed=[...new Set(L.groups.flatMap(g=>g[4].map(([id])=>id)))].filter(id=>id!=='other'&&!L.sectionItems(id).length);
   const info=e('details','azl-coverage');const summary=e('summary',null,'المصادر ونطاق المكتبة');info.append(summary,e('p',null,`${n(items.length)} نصًّا متاحًا من الأذكار والأدعية. تنتمي بعض النصوص إلى أكثر من قسم من غير تكرار السجل المحفوظ.`));
   info.append(e('p',null,'ستجد ما ثبت عند الفزع والاستيقاظ ليلًا. لا نعرض صيغة خاصة للأرق على أنها مأثورة، ولا زر صوت بلا تسجيل موثوق.'));
   if(missed.length)info.append(e('p',null,`موضوعات لم تُضَف بعد لعدم توفر نص مراجع لها في المكتبة: ${missed.map(titleOf).join('، ')}.`));
   const refs=e('div','azl-refs');for(const [name,url] of [['مراجع الحديث، Sunnah.com','https://sunnah.com/'],['ورد الصباح والمساء، الإسلام هاوس','https://islamhouse.com/ar/books/269032'],['حصن المسلم، رسالة الحرمين','https://risala.prh.gov.sa/ar/content/51']]){const a=l(`${name} ↗`,url);a.target='_blank';a.rel='noopener noreferrer';refs.append(a);}info.append(refs);shelf.append(info);
   const today=todayCard();root.replaceChildren(h,search.block,today,shortcuts,jumps,shelf);const setSearch=()=>{[today,shortcuts,jumps,shelf].forEach(x=>x.hidden=!search.container.hidden);};search.block.addEventListener('input',setSearch);search.block.addEventListener('change',setSearch);
 }
 function occurrence(x,k){return L.getSection(k)?.title??x.occasion??type(x);}
 function fullText(x,part=null){if(part)return part.verses.map(v=>v.text).join('\n');if(x.parts)return x.parts.map(p=>p.verses[0].name+'\n'+p.verses.map(v=>v.text).join('\n')).join('\n\n');if(x.steps)return `${x.instruction||''}\n`+x.steps.map(p=>`${p.arabic} (${n(p.repeatCount)})`).join('\n');return x.arabic;}
 function shareText(x,part=null){return fullText(x,part)+(x.reference?`\n\n${x.kind==='general'?'النسبة':'المصدر'}: ${x.reference}${x.source?` · ${x.source}`:''}`:'');}
 const say=(action,x,notice,part=null)=>tadWeb.text(action,action==='share'?shareText(x,part):fullText(x,part),notice,'تم نسخ الذكر.');
 function makeAudio(x,notice){
   const path=typeof x.audio==='string'?x.audio:null;
   if(!path||!/^azkar-audio[-/][\w.-]+\.(?:m4a|mp3|ogg)$/.test(path))return null;
   const play=b('تشغيل الصوت',()=>{if(play.player&&!play.player.paused){play.player.pause();return;}if(activeAudio&&activeAudio!==play.player)activeAudio.pause();const a=play.player??new Audio(path);play.player=a;activeAudio=a;a.volume=(opt('volume')??100)/100;a.muted=opt('sound')===false;
     a.onplay=()=>{play.textContent='إيقاف الصوت';};a.onpause=a.onended=()=>{play.textContent='تشغيل الصوت';};a.play().catch(()=>{notice.textContent='تعذّر تشغيل التسجيل.';});});return play;
 }
 function actions(x,notice,part=null){const bar=e('div','az-tools azl-actions');bar.append(b('نسخ',()=>void say('copy',x,notice,part)),b('مشاركة',()=>void say('share',x,notice,part)));const audio=part?null:makeAudio(x,notice);if(audio)bar.append(audio);return bar;}
 function verseText(verses){const p=e('p','az-text azl-quran-text');for(const [i,v] of verses.entries()){if(i)p.append(' ');const last=v.text.lastIndexOf(' '),tail=e('span','azl-ayah-tail');if(last>=0)p.append(v.text.slice(0,last+1));tail.append(v.text.slice(last+1),e('span','azl-ayah-num',`﴿${n(v.aya)}﴾`));p.append(tail);}return p;}
 function readingText(x,afterSurah){
   const wrap=e('div','azl-text-block');
   if(x.kind==='practice')wrap.append(e('p','azl-instruction',x.instruction));
   else if(x.parts)for(const p of x.parts){const g=e('div','azl-surah-text');g.append(e('strong',null,`سورة ${p.verses[0].name}`),verseText(p.verses));if(afterSurah)afterSurah(g,p);wrap.append(g);}
   else if(x.verses)wrap.append(verseText(x.verses));
   else if(x.steps){if(x.instruction)wrap.append(e('p','azl-instruction',x.instruction));const ol=e('ol','azl-steps-text');for(const part of x.steps){const li=e('li');li.append(e('p','az-text',marks(part.arabic)),e('span','azl-count-note',`${n(part.repeatCount)} مرة`));if(part.phraseSource&&/^https:\/\//.test(part.phraseSource)){const a=l('مصدر اللفظ',part.phraseSource,'azl-cite');a.target='_blank';a.rel='noopener noreferrer';li.append(a);}ol.append(li);}wrap.append(ol);}
   else wrap.append(e('p','az-text',marks(x.arabic)));
   if(x.note&&!x.parts)wrap.append(e('p','az-hint azl-explain',x.note));return wrap;
 }
 function card(x,s,onChange,legacy=false,matchedSlot=null){
   const k=matchedSlot||slot(x,s);x=viewOf(x,k);const t=target(x,k),a=e('article','az-card azl-entry'),h=e('div','az-card-top'),meta=e('span','az-card-meta',[type(x),x.occasion].filter(Boolean).join(' · '));a.dataset.azId=x.id;
   h.append(meta,favButton(x,onChange));const status=e('p','az-status az-action-status');status.setAttribute('role','status');
   const tag=e('span','azl-count-note',x.steps?'للخطوات أعداد منفصلة':x.kind==='practice'?'إرشاد، لا صيغة محددة':t==null?'لا عدد محدد':`${n(t)} ${x.parts?'مجموعات':'مرة'}${s!==k?` · ${occurrence(x,k)}`:''}`);
   const foot=e('div','az-card-bottom');foot.append(l(x.kind==='practice'?'افتح الإرشاد':'افتح الذكر والعدّاد',detailUrl(x,k,s==='favorites'&&!legacy?'favorites':legacy?'':s,legacy),'az-button az-primary'),tag);
   if(opt('azCount')!==false&&(row(x,k).n||completed(x,k)))foot.append(e('span','azl-count-note',completed(x,k)?'✓ مكتمل':`${n(row(x,k).n)} مُنجَز`));
   a.append(h,e('h2',null,x.title),readingText(x),source(x),actions(x,status),status,foot);return a;
 }
 function routineDetails(x,k){
   const d=e('details','azl-routine-details');d.append(e('summary',null,'المصدر والتفاصيل'),source(x,true));
   const times=x.timing?.[k]||({morning:'في الصباح.',evening:'في المساء.',night:'في الليل.'}[k]);
   d.append(e('p',null,`وقت القراءة: ${times}`));
   if(x.repeatNote)d.append(e('p',null,x.repeatNote));
   if(x.parts)d.append(e('p',null,'تُقرأ كل سورة ثلاث مرات في الصباح وثلاث مرات في المساء. العدّاد يسجّل قراءة السور الثلاث معًا في كل جولة.'));
   else if(target(x,k)==null&&!x.repeatNote)d.append(e('p',null,'المصدر لا يحدّد عددًا للتكرار في هذا الموضع.'));
   if(x.merit){const merit=e('p',null,`الفضل: ${x.merit.text||x.merit}`);if(x.merit.url&&/^https:\/\//.test(x.merit.url))merit.append(' ',external('دليل الفضل',x.merit.url));d.append(merit);}
   if(x.variant)d.append(e('p',null,x.variant));
   return d;
 }
 function routineProgress(x,k){
   const wrap=e('div','azl-routine-progress'), out=e('output'),bar=e('progress'),history=e('p','az-hint azl-history'),t=target(x,k);
   wrap.hidden=opt('azCount')===false;out.setAttribute('aria-live','polite');bar.max=t??1;bar.setAttribute('aria-label',`تقدّم ${x.title} اليوم`);
   wrap.append(out,bar,history);
   wrap.update=()=>{const v=dailyRow(x,k),old=row(x,k),done=completedToday(x,k);bar.value=t==null?Number(done):v.n;
     out.textContent=(t==null?(done?'تم تسجيل الإكمال':'لم يُسجَّل الإكمال'):`المُنجَز: ${n(v.n)} من ${n(t)}${x.parts?' (جولات السور الثلاث)':''}`)+(done?' ✓':'');
     const backup=(opt('azSave')===false?personal:progressDoc().values)[key(x,k)]?.beforeDay, past=old.doneOn===date()?backup:old;
     history.hidden=!past?.doneOn||!(past.n||past.done);
     history.textContent=history.hidden?'':`محفوظ من يوم سابق: ${t==null?(past.done?'تمت القراءة':`${n(past.n)} في العدّاد الشخصي`):`${n(past.n)} من ${n(t)}`}.`;
   };return wrap;
 }
 function routineTapCounter(x,k,update,part=null){
   const t=target(x,k),name=x.parts?'السور الثلاث':x.title,wrap=e('div','azl-tap-counter'),digits=e('span','azl-tap-number'),maximum=e('small','azl-tap-target'),label=e('strong'),hint=e('small');
   const locationLabel=part?`، بطاقة سورة ${part.verses[0].name}`:'';
   // The old card saved an unnumbered reading as {n:0,done:true}. Show its
   // equivalent first tap without changing stored progress until a real tap.
   const count=v=>t==null&&v.done?Math.max(1,v.n):v.n, limit=t??99999;
   const tap=b('',()=>{const v=dailyRow(x,k),num=count(v);if(num>=limit)return;
     status.textContent='';setState(x,k,num+1,t==null);feedback();update();},'azl-tap-button');
   const copy=e('div','azl-tap-copy'),status=e('p','azl-tap-reset-status'),dialog=e('dialog','azl-routine-confirm'),title=e('h2',null,'تصفير العدّاد؟'),controls=e('div','azl-routine-nav');
   status.setAttribute('role','status');title.id=`azl-tap-reset-${++resetLabelId}`;dialog.setAttribute('aria-labelledby',title.id);
   let resetDay;
   const reset=b('تصفير العدّاد',()=>{resetDay=date();dialog.showModal();cancel.focus();},'azl-tap-reset');
   reset.setAttribute('aria-label',`تصفير عدّاد ${name}${locationLabel}`);
   const cancel=b('إلغاء',()=>dialog.close(),'az-button');
   const accept=b('صفّر عدّاد اليوم',()=>{
     dialog.close();const sameDay=resetDay===date(),r=sameDay?resetProgress(k,false,key(x,k)):null;update();tap.focus();
     status.textContent=!r?'اتغيّر اليوم، فلم يُصفَّر العدّاد.':r.retained?'لم يُصفَّر سجل قديم لا يمكن فصل تقدّم اليوم فيه عن الأيام السابقة.':r.changed?'اتصفّر عدّاد اليوم.':'';
   },'az-button az-primary');
   controls.append(cancel,accept);dialog.append(title,e('p',null,`سيُصفَّر عدّاد اليوم فقط: ${name} (${titleOf(k)}).${part?' تتصفّر القيمة نفسها في البطاقات الثلاث.':''} لا يمسّ المفضّلة أو الأيام السابقة.`),controls);
   digits.dir='ltr';maximum.dir='ltr';tap.append(digits,maximum);copy.append(label,hint,reset);wrap.append(tap,copy,status,dialog);
   wrap.update=()=>{const v=dailyRow(x,k),done=completedToday(x,k),num=count(v),visible=opt('azCount')!==false;
     tap.dataset.complete=String(done);tap.setAttribute('aria-disabled',String(num>=limit));
     tap.style.setProperty('--tap-pct',`${t==null||!visible?(done?100:0):num*100/t}%`);
     digits.textContent=visible?n(num):num>=limit?'✓':'+';maximum.hidden=!visible||t==null;maximum.textContent=t==null?'':`/ ${n(t)}`;
     label.textContent=num>=limit?'مكتمل ✓':done?'تم تسجيل القراءة ✓':x.parts?'عدّاد مشترك للسور الثلاث':'اضغط للعدّ';
     hint.textContent=t==null?'عدّ شخصي، لا عدد ثابت في المصدر':x.parts?(done?'اكتملت الجولات في البطاقات الثلاث.':'اضغط مرة واحدة بعد قراءة السور الثلاث.'):done?'وصلت إلى العدد الوارد':'كل ضغطة تسجّل تكرارًا واحدًا';
     reset.disabled=!v.n&&!v.done;
     const counts=visible?`، ${n(num)}${t==null?' في العدّاد الشخصي':` من ${n(t)}`}`:'';
     tap.setAttribute('aria-label',`${num>=limit?'مكتمل':x.parts?'سجّل جولة':t==null?'سجّل القراءة':'سجّل تكرارًا'}: ${name}${counts}${locationLabel}`);
   };return wrap;
 }
 function addRoutineCounter(card,x,k,update,part=null){
   const progress=routineProgress(x,k),tap=routineTapCounter(x,k,update,part);
   card.append(progress,tap);
   return ()=>{progress.update();tap.update();};
 }
 function routineCard(x,k,index,part,update){
   x=viewOf(x,k);
   const title=part?`سورة ${part.verses[0].name}`:x.title,t=target(x,k),isQuran=part||x.verses;
   const article=e('article',`az-card azl-entry azl-routine-entry${isQuran?' azl-quran-card':''}`);article.dataset.azId=x.id;if(part)article.dataset.azSurah=String(part.surah);
   const header=e('div','azl-routine-entry-head'),indexChip=e('span','azl-routine-index',n(index+1)),name=e('div'),fav=favButton(x);
   if(part){fav.onclick=()=>{toggleFavorite(x.id);update();};fav.update=()=>{const saved=favorite(x.id);fav.textContent=saved?'♥ السور الثلاث':'♡ السور الثلاث';fav.setAttribute('aria-pressed',String(saved));fav.setAttribute('aria-label',saved?'إزالة السور الثلاث من المفضّلة':'حفظ السور الثلاث في المفضّلة');};}
   indexChip.setAttribute('aria-label',`الذكر ${n(index+1)}`);name.append(e('span','az-card-meta',isQuran?'الرسم العثماني':type(x)),e('h2',null,title));header.append(indexChip,name,fav);
   const text=part?verseText(part.verses):readingText(x),foot=e('div','azl-routine-controls'),notice=e('p','az-status az-action-status');notice.setAttribute('role','status');
   article.append(header,text,e('p','azl-count-note',t==null?'التكرار: لا عدد ثابت في المصدر':`المطلوب: ${n(t)} ${t>=3&&t<=10?'مرات':'مرة'}${part?' لهذه السورة':''}`));
   const updateCounter=addRoutineCounter(article,x,k,update,part);
   foot.append(actions(x,notice,part));const detail=routineDetails(x,k);if(!part)detail.append(l('فتح القارئ',detailUrl(x,k,k)));article.append(foot,notice,detail);
   article.update=()=>{updateCounter();fav.update?.();};return article;
 }
 function routineSection(k){
   const sec=L.getSection(k),rows=routineEntries(k),night=k==='night';
   const hero=heading(sec.title,night?'قراءة الليل وما يُقرأ عند النوم، خارج عدّاد ورد المساء.':k==='morning'?'ورد الصباح، بنصوصه وأعدادِه المأثورة.':'ورد المساء، بنصوصه وأعدادِه المأثورة.',textCount(rows.length));hero.append(icon(iconOverrides[k]||sec.icon));
   const board=e('div','azl-routine-board'),navigation=e('div','azl-routine-nav'),stats=meter(night?'إنجاز أذكار الليل اليوم':'إنجاز القسم اليوم',0,rows.length),status=e('p','az-status az-action-status');status.setAttribute('role','status');
   const grid=e('div','az-list azl-routine-grid'),updates=[];
   const active=()=>rows.find(({x})=>!completedToday(x,k))||rows.at(-1);
   const late=b('إكمال لاحقًا',()=>{const entry=active();if(entry)remember(entry.x,k,k,false);location.hash='#adhkar';},'az-button az-primary');
   const counterReset=b('إعادة ضبط اليوم',()=>{confirm.showModal();cancel.focus();},'az-button');
   const confirm=e('dialog','azl-routine-confirm'),label=e('h2',null,'إعادة ضبط هذا القسم؟');label.id='az-routine-reset-title';confirm.setAttribute('aria-labelledby',label.id);
   const cancel=b('إلغاء',()=>{confirm.close();counterReset.focus();},'az-button'),accept=b('صفّر تقدّم اليوم',()=>{
     confirm.close();const r=resetProgress(k,false);update();status.textContent=r.retained?'صُفّر تقدّم اليوم الذي أمكن فصله. بقيت سجلات قديمة لحماية تقدّمك.':'أُعيد ضبط تقدّم اليوم في هذا القسم فقط.';counterReset.focus();
   },'az-button az-primary'),prompt=e('div','azl-routine-nav');prompt.append(cancel,accept);
   confirm.append(label,e('p',null,'يمسّ هذا الإجراء عدّادات اليوم في هذا القسم فقط. لا يمسّ المفضّلة أو الأقسام الأخرى أو التقدّم المحفوظ من يوم سابق.'),prompt);
   navigation.append(l('المكتبة',sectionUrl()),late,counterReset);if(night)navigation.append(l('أذكار المساء',sectionUrl('evening')));
   board.append(stats,navigation,status,confirm);
   if(k==='evening'&&L.sectionItems('night').length){const companion=e('aside','azl-night-link');companion.append(icon('moon'),e('p',null,'خواتيم البقرة تُقرأ ليلًا، وآية الكرسي هنا عند النوم. كلاهما خارج العشرين.'),l('قراءة الليل وقبل النوم',sectionUrl('night')));board.append(companion);}
   const update=()=>{for(const run of updates)run();stats.update(rows.filter(({x})=>completedToday(x,k)).length);};
   for(let i=0;i<rows.length;i++){
     const {x,part}=rows[i];if(!part){const article=routineCard(x,k,i,null,update);updates.push(article.update);grid.append(article);continue;}
     const group=e('section','azl-linked-group'),legend=e('header','azl-linked-legend');legend.append(e('h2',null,'الإخلاص والفلق والناس'),e('p',null,'يظهر العدّاد المشترك على كل بطاقة. بعد قراءة السور الثلاث سجّل جولة واحدة من أي بطاقة.'));
     group.append(legend);for(;i<rows.length&&rows[i].x===x;i++){const article=routineCard(x,k,i,rows[i].part,update);updates.push(article.update);group.append(article);}i--;
     grid.append(group);
   }
   root.replaceChildren(hero,board,grid);refresh=update;update();
 }
 function section(s){
   if(routineSlots.has(s)&&L.sectionItems(s).length){routineSection(s);return;}
   const sec=L.getSection(s);if(!sec||!L.sectionItems(s).length){libraryHome();return;}
   const rows=L.sectionItems(s),h=heading(sec.title,sec.description,textCount(rows.length)),stats=meter('تقدّم القسم',rows.filter(x=>completed(x,slot(x,s))).length,rows.length,false),results=e('div','az-list azl-section-entries');
   h.append(icon(iconOverrides[s]||sec.icon));results.append(...rows.map(x=>card(x,s)));root.replaceChildren(l('الرجوع إلى المكتبة',sectionUrl()),h,stats,results);
 }
 function renderFavPage(){
   const h=heading('الأذكار المفضّلة','أذكارك وأدعيتك المحفوظة في مكان واحد.'),search=searchBox('ابحث في الأذكار المفضّلة',allSaved(),false,false);h.append(icon('heart'));root.replaceChildren(l('الرجوع إلى المكتبة',sectionUrl()),h,search.block);
 }
 function renderGlobalFav(){const input=by('favorites-search'),q=input.value, list=items.filter(x=>!L.duaKeys.has(x.id)&&favorite(x.id)&&tadWeb.match(searchText(x),q));by('az-favorites').replaceChildren(...(list.length?list.map(x=>card(x,'favorites',renderGlobalFav,true)):[e('p','az-empty',q.trim()?'لا توجد أذكار محفوظة مطابقة.':'لا توجد أذكار محفوظة بعد.')]));}
 by('favorites-search').addEventListener('input',()=>{if(document.body.dataset.view==='favorites')renderGlobalFav();});
 function sizeTo(value){if(Number.isInteger(value)&&value>=23&&value<=41){digitSize=value;write(store.font,value);font();}}
 const font=()=>document.querySelectorAll('.az').forEach(a=>a.style.setProperty('--az-size',`${digitSize}px`));
 function detail(route){
   const node=by('az-detail'),d=routeData(route);node.replaceChildren();if(!d){node.append(l('الرجوع إلى المكتبة',sectionUrl()));return;}
   let {x,k,back,legacy}=d;
   if(!back&&!legacy&&L.getSection(k)&&L.sectionItems(k).includes(x))back=k;
   remember(x,k,back,legacy);
   const from=legacy?'#favorites':sectionUrl(back==='all'?'':back), list=(legacy||back==='favorites')?allSaved():L.getSection(back)?L.sectionItems(back):items, index=list.indexOf(x);
   const toolbar=e('div','az-toolbar'),tools=e('div','az-tools'),small=b('أ−',()=>{sizeTo(Math.max(23,digitSize-3));fontState();}),large=b('أ+',()=>{sizeTo(Math.min(41,digitSize+3));fontState();});
   small.setAttribute('aria-label','تصغير الخط');large.setAttribute('aria-label','تكبير الخط');function fontState(){small.disabled=digitSize<=23;large.disabled=digitSize>=41;}fontState();
   tools.append(small,large,favButton(x));toolbar.append(l(legacy||back==='favorites'?'الرجوع إلى المفضّلة':L.getSection(back)?'الرجوع إلى القسم':'الرجوع إلى المكتبة',from),tools);
   const view=viewOf(x,k);
   const context=e('div','azl-context');if(L.categoryOf(x).length>1&&!L.validSlot(x,back)){context.append(e('span',null,'سجلّ التقدّم:'));for(const c of L.categoryOf(x)){const anchor=l(occurrence(x,c),detailUrl(x,c,back,legacy));if(k===c)anchor.setAttribute('aria-current','page');context.append(anchor);}}
   const panel=e('article',`az-panel azl-reading${x.verses||x.parts?' azl-quran-card':''}`), notice=e('p','az-status az-action-status');notice.setAttribute('role','status');
   const routine=routineSlots.has(k), updates=[];
   const updateRoutine=()=>{for(const run of updates)run();};
   const afterSurah=routine?((card,part)=>{updates.push(addRoutineCounter(card,view,k,updateRoutine,part));}):undefined;
   panel.append(e('div','az-card-meta',[...new Set([type(x),occurrence(x,k),x.occasion].filter(Boolean)),index>=0?`${n(index+1)} من ${n(list.length)}`:null].filter(Boolean).join(' · ')),e('h1',null,view.title),readingText(view,afterSurah));
   if(routine&&!view.parts)updates.push(addRoutineCounter(panel,view,k,updateRoutine));
   panel.append(routine?routineDetails(view,k):source(view),actions(view,notice),notice);
   let counter;
   if(routine){refresh=updateRoutine;updateRoutine();}
   else {
     counter=e('article','az-panel az-counter azl-reading-counter');
     const t=target(x,k);out.dir='rtl';out.setAttribute('aria-label','عدد مرات التكرار');status.setAttribute('role','status');middle.append(out,e('small',null,t==null?'عدّاد شخصي':'المنجَز من المطلوب'));dial.append(middle);
     const repeat=b('اضغط للتكرار',()=>{const v=shownRow(x,k);if(v.n<(t??99999)){setState(x,k,v.n+1,v.done);feedback();update();}},'az-primary az-repeat');
     const resetBar=e('div','az-reset-row'),confirm=e('div','az-tools'),reset=b('إعادة الضبط',()=>{confirm.hidden=false;accept.focus();},'az-reset'),accept=b('صفّر العدّاد',()=>{setState(x,k,0,false,null,true);confirm.hidden=true;update();repeat.focus();}),cancel=b('إلغاء',()=>{confirm.hidden=true;reset.focus();});
     confirm.hidden=true;confirm.append(accept,cancel);const complete=t==null?b('',()=>{setState(x,k,shownRow(x,k).n,!shownCompleted(x,k));update();}):null;
     if(complete)resetBar.append(complete);resetBar.append(reset,confirm);
     function update(){const v=shownRow(x,k),done=shownCompleted(x,k);out.textContent=t==null?n(v.n):`${n(v.n)} من ${n(t)}`;dial.hidden=opt('azCount')===false;dial.style.setProperty('--pct',`${t?100*v.n/t:done?100:0}%`);repeat.disabled=v.n>=(t??99999);reset.disabled=v.n===0&&!done;status.textContent=done?'✓ تم إكمال الذكر.':'';if(complete){complete.textContent=done?'إلغاء علامة القراءة':'أنهيت قراءة الذكر';complete.setAttribute('aria-pressed',String(done));}}
     refresh=update;update();counter.append(dial,repeat,status,resetBar);
     if(t==null)counter.append(e('p','az-hint','لا يحدّد المصدر عددًا لهذا الذكر في هذا الموضع. العدّ شخصي.'));
     else if(x.repeatNote)counter.append(e('p','az-hint',x.repeatNote));
     if(completed(x,k)&&!completedToday(x,k))counter.append(e('p','az-hint','التقدّم من يوم سابق محفوظ. لبدء عدّ جديد، اختر إعادة الضبط.'));
     if(x.kind==='practice'){
       const mark=b('',()=>{setState(x,k,0,!completed(x,k));state();},'az-primary az-repeat');function state(){mark.textContent=completed(x,k)?'إلغاء علامة الاطّلاع':'تم الاطّلاع';mark.setAttribute('aria-pressed',String(completed(x,k)));}state();counter.replaceChildren(mark);refresh=state;
     }else if(x.steps){
       counter.replaceChildren(e('h2',null,'العدّاد لكل خطوة'));const counters=[];x.steps.forEach((part,i)=>{const block=e('section','azl-counter-step'),output=e('output'),add=b(`كرّر الخطوة ${n(i+1)}`,()=>{const v=row(x,k).steps;v[i]=Math.min(v[i]+1,part.repeatCount);setState(x,k,0,v.every((a,j)=>a===x.steps[j].repeatCount),v);feedback();updateSteps();},'az-primary');block.append(e('strong',null,`الخطوة ${n(i+1)}`),output,add);counter.append(block);counters.push([output,add]);});
       function updateSteps(){const v=row(x,k).steps;counters.forEach(([o,add],i)=>{o.textContent=`${n(v[i])} من ${n(x.steps[i].repeatCount)}`;const gated=x.id.startsWith('illness-')&&i>0&&v.slice(0,i).some((a,j)=>a<x.steps[j].repeatCount)||x.id.startsWith('post-prayer-')&&i===x.steps.length-1&&v.slice(0,i).some((a,j)=>a<x.steps[j].repeatCount);add.disabled=v[i]>=x.steps[i].repeatCount||gated;if(gated)add.title='أكمل الخطوات السابقة أولًا';else add.removeAttribute('title');});status.textContent=v.every((a,j)=>a===x.steps[j].repeatCount)?'✓ تم إكمال الذكر.':'';reset.disabled=!v.some(Boolean);dial.hidden=true;}
       accept.onclick=()=>{setState(x,k,0,false,x.steps.map(()=>0),true);confirm.hidden=true;updateSteps();reset.focus();};counter.append(status,resetBar);if(complete)complete.remove();refresh=updateSteps;updateSteps();
     }else if(x.parts){repeat.textContent='أكملت قراءة السور الثلاث';middle.lastChild.textContent='المجموعات المقروءة';}
   }
   const steps=e('div','az-step azl-step');steps.setAttribute('role','navigation');steps.setAttribute('aria-label','التنقل بين الأذكار');
   if(index>0)steps.append(l('الذكر السابق',detailUrl(list[index-1],slot(list[index-1],back||k),back,legacy)));if(index>=0&&index<list.length-1)steps.append(l('الذكر التالي',detailUrl(list[index+1],slot(list[index+1],back||k),back,legacy),'az-button az-primary'));
   node.append(toolbar);if(context.childElementCount)node.append(context);node.append(panel);if(counter)node.append(counter);node.append(steps);
 }
 function feedback(){
   if(opt('azVibrate')&&typeof navigator.vibrate==='function')navigator.vibrate(18);
   if(!opt('azTap')||opt('sound')===false||!opt('volume'))return;
   try{const C=globalThis.AudioContext||globalThis.webkitAudioContext;feedbackAudio||=new C();const a=feedbackAudio,o=a.createOscillator(),g=a.createGain();void a.resume().catch(()=>{});o.frequency.value=550;g.gain.setValueAtTime(.035*opt('volume')/100+.0001,a.currentTime);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+.06);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.07);}catch{}
 }
 function render(){
   activeAudio?.pause();activeAudio=null;refresh=null;font();const id=document.body.dataset.view,route=location.hash.slice(1);
   if(id==='today')renderHome();else if(id==='adhkar'){const s=route.split('/')[1];if(s==='favorites')renderFavPage();else if(s)section(s);else libraryHome();}else if(id==='favorites')renderGlobalFav();else if(id==='dhikr')detail(route);
 }
 function resetProgress(slot=null,paint=true,onlyId=null){
   const today=date();let retained=0,changed=0;
   function scoped(values,fallback){const next={...values};for(const [id,row] of Object.entries(values)){
     if((onlyId&&id!==onlyId)||(slot&&!id.startsWith(`${slot}:`))||!row||typeof row!=='object'||(isDay(row.doneOn)?row.doneOn:fallback)!==today)continue;
     // An early 0.7.0 row with an explicit date but no snapshot may mix older progress with today. Preserve it rather than guessing.
     if(isDay(row.doneOn)&&!has(row,'beforeDay')){retained++;continue;}
     if(row.beforeDay)next[id]=row.beforeDay;else delete next[id];changed++;
   }return next;}
   if(!onlyId||opt('azSave')!==false){const p=progressDoc(),values=scoped(p.values,p.date);if(changed)write(store.progress,{date:p.date,values});}
   if(!onlyId||opt('azSave')===false)personal=scoped(personal,today);
   // Session-only card resets must not overwrite the saved Harvest tally.
   if(changed&&(!onlyId||opt('azSave')!==false))dispatchEvent(new CustomEvent('tadabbur:activity',{detail:{kind:'azReset'}}));if(paint)render();return {changed,retained};
 }
 function summary(){let done=0,all=0;for(const x of items)for(const k of L.categoryOf(x)){all++;if(completedToday(x,k))done++;}return {n:done,all};}
 function cleanProgress(x){
   if(!isDay(x?.date)||!x.values||typeof x.values!=='object'||Array.isArray(x.values))throw Error();const values={};
   function cleanRow(r,item){if(!Number.isInteger(r?.n)||r.n<0||r.n>99999||typeof r.done!=='boolean'||(r.doneOn!==undefined&&!isDay(r.doneOn)))throw Error();
      if(r.steps!==undefined&&(!item.steps||!Array.isArray(r.steps)||r.steps.length!==item.steps.length||r.steps.some((v,i)=>!Number.isSafeInteger(v)||v<0||v>item.steps[i].repeatCount)||r.done!==r.steps.every((v,i)=>v===item.steps[i].repeatCount)))throw Error();
      return {n:r.n,done:r.done,...(r.doneOn?{doneOn:r.doneOn}:{}),...(r.steps?{steps:r.steps}:{})};
   }
   for(const [id,r] of Object.entries(x.values)){
     const [k,key,...extra]=id.split(':'),item=L.byId.get(key);if(extra.length||!item||!L.validSlot(item,k))throw Error();const v=cleanRow(r,item);
     if(has(r,'beforeDay')){if(r.beforeDay===null)v.beforeDay=null;else {v.beforeDay=cleanRow(r.beforeDay,item);if(!isDay(v.beforeDay.doneOn)||v.beforeDay.doneOn===(v.doneOn||x.date))throw Error();}}
     values[id]=v;
   }return {date:x.date,values};
 }
 function cleanResume(r){if(typeof r?.route!=='string'||!r.route.startsWith('dhikr/')||!routeData(r.route))throw Error();return {route:r.route};}
 globalThis.tadAzkarSettings=Object.freeze({favorite,toggleFavorite,size:()=>digitSize,setSize:sizeTo,resetProgress,summary,cleanProgress,cleanResume});
 addEventListener('tadabbur:view',render);addEventListener('tadabbur:settings',ev=>{if(ev.detail.key.startsWith('az')&&document.body.dataset.view!=='settings')render();});
 addEventListener('storage',ev=>{if(Object.values(store).includes(ev.key)&&['today','adhkar','favorites','dhikr'].includes(document.body.dataset.view))render();});
 function rollover(){if(stateDay!==date()){stateDay=date();if(refresh)refresh();else render();}}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)rollover();});setInterval(rollover,60000);render();
})();
