'use strict';
(()=>{
 const cats={all:'الكل',quran:'القرآن الكريم',prophets:'دعاء الأنبياء',distress:'الكرب والهم',provision:'الرزق',forgiveness:'المغفرة',healing:'الشفاء',parents:'الوالدان',travel:'السفر',general:'أدعية عامة'};
 const batch=globalThis.tadVerifiedSunnah, knownAdhkar=new Map(batch.adhkar.map(x=>[x.id,x]));
 const catalogue=[...globalThis.tadVerifiedDuaQuran.dua,...batch.dua];
 const key='tadabbur.duas.favorites.v1', ids=new Set(catalogue.filter(x=>!x.ref).map(x=>x.id));let tab='all';
 function clean(x){if(!Array.isArray(x)||x.length>ids.size||x.some(y=>!ids.has(y)))throw Error('invalid bookmarks');return [...new Set(x)];}
 function saved(){try{return new Set(clean(JSON.parse(get(key))));}catch{return new Set();}}
 const el=(tag,cls,s)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(s!=null)x.textContent=s;return x;};
 const btn=(s,fn)=>{const x=el('button',null,s);x.type='button';x.onclick=fn;return x;};
 const fmt=n=>nf.format(n);
 let entries;
 function load(){if(entries)return entries;entries=catalogue.map(raw=>{
   const d=raw.ref?knownAdhkar.get(raw.ref):raw;
   if(!d)return null;
   if(d.kind!=='quran')return {id:d.id,title:d.title,type:d.kind,ref:d.reference??d.attributionLabel,c:d.categories,script:[d.arabic],source:d.hadithUrl,grade:d.grade,gradeBy:d.gradeBy,shared:raw.ref};
   const verses=d.verses.map(r=>tadQuranUI.at(r.surah,r.ayah));
   if(!verses.length||verses.some((v,i)=>!v||v.text!==d.verses[i].arabic))return null;
   const ref=`${d.source.chapterAr} · ${d.source.firstAyah===d.source.lastAyah?'الآية '+fmt(d.source.firstAyah):'الآيات '+fmt(d.source.firstAyah)+' إلى '+fmt(d.source.lastAyah)}`;
   return {id:d.id,title:d.title,type:d.kind,ref,c:d.categories,verses,script:verses.map(v=>v.text)};
 }).filter(Boolean);return entries;}
 function renderCard(d,isFav=false){
  const x=el('article','panel dua-card');x.dataset.dua=d.id;
  const b=el('blockquote');b.lang='ar';for(const t of d.script)b.append(el('p',null,t));
  const mention=el('p','kh-summary'), actions=el('div','kh-actions'), status=el('p','kh-summary');status.setAttribute('role','status');
  if(d.source){const citation=el('a',null,d.ref);citation.href=d.source;citation.target='_blank';citation.rel='noopener noreferrer';mention.append('المصدر: ',citation);if(d.grade)mention.append(el('small',null,` · ${d.grade}${d.gradeBy?` (${d.gradeBy})`:''}`));}else mention.textContent=d.ref;
  const text=d.script.join('\n')+'\n\n'+(d.type==='general'?d.ref:`المصدر: ${d.ref}${d.source?' · '+d.source:''}`);
  const favorite=()=>d.shared?globalThis.tadAzkarSettings.favorite(d.id):saved().has(d.id);
  const fav=btn('',()=>{let on;
   if(d.shared)on=globalThis.tadAzkarSettings.toggleFavorite(d.id);
   else {const f=saved();if(f.has(d.id))f.delete(d.id);else f.add(d.id);put(key,JSON.stringify([...f]));on=f.has(d.id);}
   state();if(isFav){renderFavorites();by('favorites-search').focus({preventScroll:true});}else status.textContent=on?'تم الحفظ في المفضّلة.':'أُزيل من المفضّلة.';});fav.className='dua-save';
  function state(){const on=favorite();fav.textContent=on?'إزالة من المفضّلة':'حفظ';fav.setAttribute('aria-pressed',String(on));}
  state();actions.append(fav,btn('نسخ',()=>void tadWeb.text('copy',text,status,'تم نسخ النص والمرجع.')),btn('مشاركة',()=>void tadWeb.text('share',text,status,'تم النسخ.')));
  if(d.verses)actions.append(btn('افتح في المصحف',()=>tadQuranUI.go(d.verses[0])));
  if(d.shared){const open=el('a','button','افتح الذكر والعدّاد');open.href=`#dhikr/${encodeURIComponent(d.shared)}/travel`;actions.append(open);}
  x.append(el('h2',null,d.title),b,mention,actions,status);return x;
 }
 const searchable=d=>[d.title,d.ref,...d.c.map(c=>cats[c]),...d.script].join(' ');
 function list(){
  const filters=by('dua-filters'), q=by('dua-search').value;filters.replaceChildren();
  for(const [id,label] of Object.entries(cats)){if(id!=='all'&&!load().some(d=>d.c.includes(id)))continue;const b=btn(label,()=>{tab=id;list();filters.querySelector(`[data-dua-filter="${id}"]`).focus({preventScroll:true});});b.dataset.duaFilter=id;b.setAttribute('aria-pressed',String(id===tab));filters.append(b);}
  const rows=load().filter(d=>(tab==='all'||tab==='quran'||d.c.includes(tab))&&tadWeb.match(searchable(d),q));
  by('dua-list').replaceChildren(...(rows.length?rows.map(d=>renderCard(d)):[el('p','az-empty','مفيش أدعية مطابقة.')]));
  by('dua-count').textContent=rows.length?`عدد النتائج: ${fmt(rows.length)}`:'';
 }
 function renderFavorites(){const f=saved(), box=by('dua-favorites'),q=by('favorites-search').value;const rows=load().filter(d=>!d.shared&&f.has(d.id)&&tadWeb.match(searchable(d),q));box.replaceChildren(...(rows.length?rows.map(d=>renderCard(d,true)):[el('p','az-empty',q.trim()?'مفيش أدعية محفوظة مطابقة.':'لسه مفيش أدعية محفوظة.')]));}
 by('dua-search').addEventListener('input',list);by('favorites-search').addEventListener('input',renderFavorites);
 function view(){if(document.body.dataset.view==='duas')list();if(document.body.dataset.view==='favorites')renderFavorites();}
 globalThis.tadDuas=Object.freeze({clean});addEventListener('tadabbur:view',view);view();
})();
