'use strict';
(()=>{
 const key='tadabbur.harvest.v1', main=by('harvest-main'), home=by('harvest-home'), ms=86400000;
 const dateOrdinal=d=>/^\d{4}-\d\d-\d\d$/.test(d)?Date.parse(d+'T00:00:00Z')/ms:NaN;
 const dateKey=n=>new Date(n*ms).toISOString().slice(0,10);
 const fresh=()=>({az:0,taps:0,ward:false});
 function clean(raw){if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length>100)throw Error('bad daily log');const checked={};for(const [d,r] of Object.entries(raw)){const n=dateOrdinal(d);if(!Number.isInteger(n)||dateKey(n)!==d||!r||!Number.isInteger(r.az)||r.az<0||r.az>1000||!Number.isInteger(r.taps)||r.taps<0||r.taps>1e6||typeof r.ward!=='boolean')throw Error('bad daily row');checked[d]={az:r.az,taps:r.taps,ward:r.ward};}return checked;}
 function read(){try{return clean(JSON.parse(get(key)));}catch{return {};}}
 const update=(fn)=>{const r=read(),d=day(),old=r[d]??fresh();fn(old);r[d]=old;const recent=dateOrdinal(d)-89;for(const k of Object.keys(r))if(dateOrdinal(k)<recent||k>d)delete r[k];put(key,JSON.stringify(r));};
 const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x;};
 const btn=(text,fn)=>{const x=el('button',null,text);x.type='button';x.onclick=fn;return x;};
 const link=(text,href,cls)=>{const x=el('a',cls,text);x.href=href;return x;};
 const format=n=>nf.format(n);
 function hi(){const x=by('hijri-date');try{const f=new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric',timeZone:'Africa/Cairo'});if(f.resolvedOptions().calendar!=='islamic-umalqura')return;x.textContent=`${f.format(new Date())} · تقويم أم القرى`;x.title='تاريخ حسابي وقد يختلف عن رؤية الهلال محليًا';x.hidden=false;}catch{}}
 function reading(){
  const s=tadKhatma.read(), dated={};
  const starts=tadJuzStarts.map(pair=>tadQuranUI.at(...pair)?.page);
  for(const p of [...s.history,...(s.active?[s.active]:[])]){
   const unique=Object.entries(p.read);
   for(const [,d] of unique){const x=dated[d]??={pages:0,juz:0};x.pages++;}
   if(starts.length===30&&starts.every(good))for(let i=0;i<30;i++){
    const first=starts[i],last=i<29?starts[i+1]-1:604, values=[];
    for(let j=first;j<=last;j++)values.push(p.read[j]);
    if(values.length&&values.every(Boolean)){const d=values.sort().at(-1),x=dated[d]??={pages:0,juz:0};x.juz++;}
   }
  }
  return {dated,active:s.active};
 }
 function snapshot(){
  const now=day(),r=read(),pages=reading(), rows={};
  for(const d of new Set([...Object.keys(r),...Object.keys(pages.dated),now]))rows[d]={...fresh(),pages:0,juz:0,...r[d],...pages.dated[d]};
  rows[now].az=tadAzkarSettings.summary().n;rows[now].ward=get(keys.done)===now||rows[now].ward;
  let streak=0, ord=dateOrdinal(now);
  for(let i=0;i<=90;i++){const row=rows[dateKey(ord-i)];if(!(row&&(row.az||row.taps||row.ward||row.pages)))break;streak++;}
  const v=pages.active?tadKhatma.stats(pages.active,now):null;
  const due=v&&v.n>0&&!pages.active.pause?v.after-v.before:0;
  const todayDone=v&&due>0?Object.keys(pages.active.read).filter(p=>+p>v.before&&+p<=v.after).length:0;
  return {rows,now,streak,ward:v?(due?{value:todayDone,total:due}:null):rows[now].ward?{value:1,total:1}:null};
 }
 function drawHome(s){hi();const x=s.rows[s.now];home.replaceChildren(el('h3',null,'حصاد اليوم'),el('p','settings-note',x.az||x.taps||x.pages||x.ward?`${format(x.az)} أذكار مكتملة · ${format(x.taps)} تسبيحات · ${format(x.pages)} صفحات مسجّلة`:'تظهر إنجازاتك هنا بعد تسجيلها.'),link('افتح حصاد اليوم','#harvest','button'))}
 function section(s){const x=el('section','panel kh-section');x.append(el('h2',null,s));main.append(x);return x;}
 let horizon=7;
 function render(){
  if(!['harvest','today'].includes(document.body.dataset.view))return;
  const s=snapshot();drawHome(s);if(document.body.dataset.view!=='harvest')return;
  main.replaceChildren();const h=el('header','kh-header');h.append(link('‹ الرئيسية','#today','kh-link'),el('h1',null,'حصاد اليوم'),el('p',null,'ما سجّلته فعلاً، في هذا المتصفح فقط.'));main.append(h);
  const c=section('اليوم'),grid=el('div','harvest-cards'),x=s.rows[s.now];
  for(const [label,value] of [['الأذكار المكتملة',format(x.az)],['تسبيحات العداد',format(x.taps)],['الصفحات المسجّلة',format(x.pages)],['أجزاء اكتملت بالصفحات',format(x.juz)],['أيام متتالية حتى اليوم',format(s.streak)],['تقدّم ورد اليوم',s.ward?new Intl.NumberFormat('ar-EG',{style:'percent'}).format(s.ward.value/s.ward.total):'لم يُسجَّل']]){const a=el('article');a.append(el('h3',null,label),el('strong',null,value));grid.append(a);}c.append(grid);
  const hist=section('سجلّ النشاط'), period=el('div','harvest-window');period.setAttribute('aria-label','الفترة');
  for(const [days,text] of [[7,'٧ أيام'],[30,'٣٠ يومًا']]){const b=btn(text,()=>{horizon=days;render();by('harvest-'+days).focus({preventScroll:true});});b.setAttribute('aria-pressed',String(horizon===days));b.id='harvest-'+days;period.append(b);}hist.append(period);
  const list=el('ol','harvest-history'), ord=dateOrdinal(s.now), rows=Array.from({length:horizon},(_,i)=>{const k=dateKey(ord-i);return [k,s.rows[k]];});
  const max=Math.max(1,...rows.map(([,r])=>(r?.az??0)+(r?.pages??0)));
  const formatter=new Intl.DateTimeFormat('ar-EG',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
  for(const [d,r] of rows){const li=el('li'), title=el('time',null,formatter.format(dateOrdinal(d)*ms));title.dateTime=d;const has=r&&(r.az||r.taps||r.pages||r.ward);const text=el('p','settings-note',has?`${format(r.az)} ذكر · ${format(r.taps)} تسبيح · ${format(r.pages)} صفحة${r.ward?' · ورد مكتمل':''}`:'لا نشاط مسجّل');li.append(title,text);
   if(has&&(r.az||r.pages)){const bar=el('progress');bar.max=max;bar.value=r.az+r.pages;bar.setAttribute('aria-label','مجموع الصفحات والأذكار في هذا اليوم');li.append(bar);}list.append(li);}
  hist.append(list,el('p','settings-note','الأجزاء تُحسب بصفحات الختمة المسجّلة. فتح المصحف لا يزيد العدد. السجل الجديد لا يعيد اختراع نشاط الأيام السابقة، وأذكار وضع الجلسة لا تُحفظ بعد الإغلاق.'));
 }
 globalThis.tadHarvest=Object.freeze({clean,snapshot});
 addEventListener('tadabbur:activity',e=>{const {kind,done}=e.detail;update(r=>{if(kind==='tap')r.taps=Math.min(1e6,r.taps+1);if(kind==='adhkar'||kind==='azReset')r.az=tadAzkarSettings.summary().n;if(kind==='ward')r.ward=done;});render();});
 addEventListener('tadabbur:view',render);document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});render();
})();
