'use strict';
(()=>{
 const key='tadabbur.khatma.v1', main=by('kh-main'), dlg=by('kh-confirm'), empty=()=>({active:null,history:[]});
 const daysMs=86400000, dateRE=/^\d{4}-\d\d-\d\d$/;
 const number=s=>{const n=String(s).trim().replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15));return /^\d{1,3}$/.test(n)?Number(n):NaN;};
 const ordinal=x=>dateRE.test(x??'')?Date.parse(x+'T00:00:00Z')/daysMs:NaN;
 const dateGood=x=>typeof x==='string'&&Number.isInteger(ordinal(x))&&new Date(ordinal(x)*daysMs).toISOString().slice(0,10)===x;
 const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
 const modes={duration:604,pages:604,juz:30};
 const textDate=x=>new Intl.DateTimeFormat('ar-EG',{dateStyle:'medium',timeZone:'UTC'}).format(ordinal(x)*daysMs);
 let shown=0;
 function plan(raw,history){
  if(!raw||!dateGood(raw.start)||!Object.hasOwn(modes,raw.mode)||!int(raw.quota,1,modes[raw.mode])||!int(raw.pausedDays,0,36500)||!raw.read||Array.isArray(raw.read)||typeof raw.read!=='object')throw Error('invalid plan');
  const {start,mode,quota,pausedDays}=raw,pause=raw.pause??null,read={};
  if(pause&&(!dateGood(pause)||pause<start))throw Error('invalid pause');
  for(const [p,d] of Object.entries(raw.read)){if(!/^[1-9]\d{0,2}$/.test(p)||!good(+p)||!dateGood(d)||d<start)throw Error('invalid page');read[p]=d;}
  if(history){if(!['done','stopped'].includes(raw.status)||!dateGood(raw.end)||raw.end<start||Object.values(read).some(x=>x>raw.end)||raw.status==='done'&&Object.keys(read).length!==604)throw Error('invalid history');return {start,mode,quota,pausedDays,pause,read,status:raw.status,end:raw.end};}
  return {start,mode,quota,pausedDays,pause,read};
 }
 function clean(raw){if(!raw||!Array.isArray(raw.history)||raw.history.length>6)throw Error('invalid archive');return {active:raw.active==null?null:plan(raw.active,false),history:raw.history.map(p=>plan(p,true))};}
 function state(){try{return clean(JSON.parse(get(key)));}catch{return empty();}}
 function save(s){put(key,JSON.stringify(s));}
 function dayNo(p,now){return Math.max(0,ordinal(p.pause||now)-ordinal(p.start)-p.pausedDays+1);}
 function target(p,n){
  if(n<1)return 0;
  if(p.mode==='duration')return Math.min(604,Math.ceil(604*n/p.quota));
  if(p.mode==='pages')return Math.min(604,n*p.quota);
  const j=n*p.quota;if(j>=30)return 604;
  const position=tadQuranUI.at(...tadJuzStarts[j]);
  return position?position.page-1:0;
 }
 function stats(p,now){
  const n=dayNo(p,now), after=target(p,n),before=target(p,n-1), remaining=[], count=Object.keys(p.read).length;
  for(let page=1;page<=604;page++)if(!p.read[page])remaining.push(page);
  const due=remaining.filter(i=>i<=after), late=due.filter(i=>i<=before), today=Object.values(p.read).filter(x=>x===now).length;
  return {count,after,before,n,due,late,today,remaining};
 }
 const el=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;return x;};
 const a=(txt,href,cls='button')=>{const x=el('a',cls,txt);x.href=href;return x;};
 const b=(txt,fn,cls)=>{const x=el('button',cls,txt);x.type='button';x.onclick=fn;return x;};
 function section(title){const x=el('section','panel kh-section');if(title)x.append(el('h2',null,title));main.append(x);return x;}
 const format=n=>nf.format(n);
 const metric=(value,max)=>{const x=el('progress');x.max=max;x.value=value;x.setAttribute('aria-label','تقدّم الختمة');return x;};
 function openPage(n){if(!good(n))return;const data=tadTypeset.getPage(n),line=data.lines.find(x=>x.some(y=>y.t==='text')),r=line?.find(y=>y.t==='text');if(r)tadQuranUI.go(tadQuranUI.at(r.surah,r.aya));}
 function archive(s,status){const p=s.active;s.history=[{...p,status,end:day()},...s.history].slice(0,6);s.active=null;save(s);}
 function confirm(title,note,label,fn){by('kh-confirm-title').textContent=title;by('kh-confirm-note').textContent=note;by('kh-accept').textContent=label;by('kh-accept').onclick=()=>{dlg.close();fn();};by('kh-cancel').onclick=()=>dlg.close();dlg.showModal();by('kh-cancel').focus();}
 function renderHome(){
  const box=by('kh-home'), old=by('legacy-ward-actions'), p=state().active;
  by('completed').hidden=Boolean(p);by('ward-progress').hidden=Boolean(p);old.hidden=Boolean(p);box.hidden=!p;box.replaceChildren();if(!p)return;
  const v=stats(p,day());
  box.append(el('p','kh-summary',v.n===0?`الخطة تبدأ ${textDate(p.start)}.`:p.pause?'الخطة متوقفة مؤقتًا.':`المقروء اليوم: ${format(v.today)} · المتبقي من الورد: ${format(v.due.length)}`),metric(v.count,604));
  if(v.n>0&&!p.pause&&v.remaining.length)box.append(b(v.due.length?'افتح صفحة الورد':'تابع القراءة',()=>openPage((v.due[0]??v.remaining[0])),'primary'));
 }
 function field(label,input){const x=el('label',null,label);x.append(input);return x;}
 function setup(){
  const c=section('ابدأ ختمة جديدة'), form=el('form'), kind=el('select'), quota=el('input'), start=el('input'), status=el('p','kh-warning');status.setAttribute('role','status');quota.id='kh-quota';quota.inputMode='numeric';quota.required=true;
  for(const [value,label] of [['duration','حسب المدة'],['pages','صفحات يومية'],['juz','أجزاء يومية']]){const opt=el('option',null,label);opt.value=value;kind.append(opt);}kind.id='kh-mode';start.type='date';start.value=day();start.id='kh-start';start.required=true;start.min=day();
  const qLabel=field('عدد الأيام',quota);const apply=()=>{qLabel.firstChild.textContent=kind.value==='duration'?'عدد الأيام':kind.value==='pages'?'عدد الصفحات يوميًا':'عدد الأجزاء يوميًا';quota.value=kind.value==='duration'?'30':kind.value==='pages'?'20':'1';};kind.onchange=apply;apply();
  const two=el('div','kh-two');two.append(field('ابنِ الورد على',kind),qLabel);const go=el('button','primary','ابدأ الختمة');go.type='submit';
  form.append(field('تاريخ البدء',start),two,el('p','settings-note','تُحسب الأجزاء حسب صفحات بداية كل جزء في المصحف المضمّن. تُسجَّل الصفحات بالضغط على زر التسجيل؛ فتح الصفحة وحده لا يحسبها.'),status,go);c.append(form);
  form.onsubmit=e=>{e.preventDefault();const value=number(quota.value), today=day();if(!dateGood(start.value)||start.value<today||!int(value,1,modes[kind.value])){status.textContent=`اختر تاريخًا من اليوم فصاعدًا، وعددًا من ١ إلى ${format(modes[kind.value])}.`;return;}
   const s=state();if(s.active)return;s.active={start:start.value,mode:kind.value,quota:value,pausedDays:0,pause:null,read:{}};save(s);render();
  };
 }
 function renderReader(page){
  const box=by('kh-reader'), p=state().active;
  box.hidden=!p||!good(page)||p.start>day()||Boolean(p.pause)||document.body.dataset.view!=='mushaf';box.replaceChildren();if(box.hidden)return;
  const done=Boolean(p.read[page]), status=el('span','kh-summary');status.setAttribute('role','status');
  const btn=b(done?'الصفحة مسجّلة · إلغاء':'سجّل الصفحة كمقروءة',()=>{
   const s=state(), v=s.active, now=day();if(!v||v.pause||v.start>now||shown!==page)return;
   const exists=v.read[page];if(exists)delete v.read[page];else v.read[page]=now;
   if(Object.keys(v.read).length===604){archive(s,'done');box.replaceChildren(el('strong','kh-warning','أتممت الختمة.'),a('راجع سجلّك','#khatma'));return;}
   save(s);renderReader(page);const focus=by('kh-record');focus?.focus({preventScroll:true});by('kh-page-status').textContent=exists?'أُلغي تسجيل الصفحة.':'تم تسجيل الصفحة.';
  });btn.id='kh-record';status.id='kh-page-status';box.append(btn,status);
 }
 function render(){
  renderHome();if(document.body.dataset.view!=='khatma')return;
  main.replaceChildren();const h=el('header','kh-header');h.append(a('‹  الرئيسية','#today','kh-link'),el('h1',null,'ختمة القرآن'),el('p',null,'خطّة للورد، وسجلّ لما قرأت فعلًا.'));main.append(h);
  const s=state(), p=s.active, now=day();
  if(!p)setup();else{
   const v=stats(p,now), c=section('خطّتك الحالية'), amount=el('p','kh-counter',`${format(v.count)} من ${format(604)} صفحة`);c.append(amount,metric(v.count,604),el('p',null,`${new Intl.NumberFormat('ar-EG',{style:'percent',maximumFractionDigits:1}).format(v.count/604)} من الختمة`));
   c.append(el('p','settings-note',`بدأت الخطة في ${textDate(p.start)} · ${p.mode==='duration'?`${format(p.quota)} يومًا`:p.mode==='pages'?`${format(p.quota)} صفحة يوميًا`:`${format(p.quota)} جزء يوميًا`}`));
   if(p.pause)c.append(el('p','kh-warning','الخطة متوقفة مؤقتًا. لن تزيد الأيام المتأخرة خلال الوقف.'));
   else if(v.n===0)c.append(el('p','kh-warning',`أول ورد من ${textDate(p.start)}.`));
   else c.append(el('p',null,`ورد اليوم: ${format(v.after-v.before)} صفحة · قرأت ${format(v.today)} صفحة اليوم.`),el('p','kh-warning',v.due.length?`متبقي ${format(v.due.length)} صفحة من الورد المستحق${v.late.length?`، منها ${format(v.late.length)} من الأيام السابقة`:''}.`:'أتممت الورد المستحق.'));
   const actions=el('div','kh-actions');
   if(v.n&&!p.pause&&v.remaining.length)actions.append(b(v.due.length?'افتح الورد':'تابع القراءة',()=>openPage(v.due[0]??v.remaining[0]),'primary'));
   if(v.n)actions.append(b(p.pause?'استأنف الخطة':'أوقف مؤقتًا',()=>{const next=state();if(!next.active)return;const a=next.active,today=day();if(a.pause){a.pausedDays+=Math.max(0,ordinal(today)-ordinal(a.pause));a.pause=null;}else a.pause=today;save(next);render();}));
   actions.append(b('إنهاء الخطة',()=>confirm('تنهي الختمة الحالية؟','هنحتفظ بعدد الصفحات المقروءة في سجل الختمات. تقدر تبدأ خطة جديدة بعد الإنهاء.','أنه الخطة',()=>{const next=state();if(next.active){archive(next,'stopped');render();}}),'settings-danger'));c.append(actions);
  }
  const archiveBox=section('سجلّ الختمات');
  if(!s.history.length)archiveBox.append(el('p','settings-note','لا توجد ختمات سابقة على هذا المتصفح.'));
  else{const list=el('ul');for(const x of s.history)list.append(el('li',null,`${x.status==='done'?'مكتملة':'منتهية دون إكمال'} · ${format(Object.keys(x.read).length)} / ${format(604)} صفحة · ${textDate(x.end)}`));archiveBox.append(list,el('p','settings-note','يعرض آخر ستّ خطط.'))}
 }
 globalThis.tadKhatma=Object.freeze({clean,stats,read:state});
 addEventListener('tadabbur:view',render);
 addEventListener('tadabbur:quranLoading',()=>{shown=0;renderReader(0);});
 addEventListener('tadabbur:quranPage',e=>{shown=e.detail.page;renderReader(shown);});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderHome();});
 render();
})();
