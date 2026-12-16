'use strict';
(()=>{
 const mainKey='tadabbur.reminders.v1', seenKey='tadabbur.reminders.seen.v1';
 const toast=by('reminder-toast'), note=by('reminder-toast-message');
 const secure=()=>isSecureContext&&!!navigator.locks&&availableStorage();
 const base=[['morning','أذكار الصباح','08:00'],['evening','أذكار المساء','17:00'],['ward','ورد القرآن','20:00'],['reading','قراءة القرآن','19:00']];
 const prayer={fajr:'صلاة الفجر',dhuhr:'صلاة الظهر',asr:'صلاة العصر',maghrib:'صلاة المغرب',isha:'صلاة العشاء'};
 const baseIds=new Set(base.map(x=>x[0])), prayerIds=new Set(Object.keys(prayer)), dayNames=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
 const textOK=(s,max)=>typeof s==='string'&&s.length<=max&&!/[\p{Cc}\p{Cf}]/u.test(s)&&s.trim()===s;
 const idOK=i=>baseIds.has(i)||prayerIds.has(i)||/^u-[0-9a-f]{16}$/.test(i);
 const initial=()=>[...base.map(([id,title,time])=>({id,title,time,msg:'',on:false,days:[0,1,2,3,4,5,6],since:0})),...Object.entries(prayer).map(([id,title])=>({id,title,time:null,msg:'',on:false,days:[0,1,2,3,4,5,6],since:0}))];
 function availableStorage(){try{void localStorage.getItem(seenKey);return true;}catch{return false;}}
 function clean(raw){if(!Array.isArray(raw)||raw.length>21)throw Error('bad reminders list');const seen=new Set();const result=raw.map(r=>{
  if(!r||typeof r.id!=='string'||!idOK(r.id)||seen.has(r.id)||!textOK(r.title,50)||!r.title||!textOK(r.msg,160)||typeof r.on!=='boolean'||!Number.isSafeInteger(r.since)||r.since<0||r.since>4102444800000||!Array.isArray(r.days)||r.days.length<1||r.days.length>7||r.days.some(d=>!Number.isInteger(d)||d<0||d>6)||new Set(r.days).size!==r.days.length)throw Error('bad reminder');
  if(prayerIds.has(r.id)?r.time!==null:typeof r.time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time))throw Error('bad reminder time');seen.add(r.id);
  return {id:r.id,title:r.title,time:r.time,msg:r.msg,on:r.on,days:[...r.days].sort(),since:r.since};});
  for(const r of initial())if(!seen.has(r.id))result.push(r);if(result.length>21)throw Error('too many reminders');return result;
 }
 function cleanSeen(raw){if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length>160)throw Error('bad sent reminders');const out={};for(const [k,v] of Object.entries(raw)){const [id,date,...rest]=k.split('@');if(rest.length||!idOK(id)||!/^\d{4}-\d\d-\d\d$/.test(date??'')||v!==true)throw Error('bad reminder marker');out[k]=true;}return out;}
 function read(){try{return clean(JSON.parse(localStorage.getItem(mainKey)));}catch{return initial();}}
 function write(rows){localStorage.setItem(mainKey,JSON.stringify(clean(rows)));}
 function seen(){try{return cleanSeen(JSON.parse(localStorage.getItem(seenKey)));}catch{return {};}}
 const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el;};
 const btn=(text,fn)=>{const b=make('button',text);b.type='button';b.onclick=fn;return b;};
 function label(text,input){const l=make('label',text);l.append(input);return l;}
 const dates=t=>[t.getFullYear(),String(t.getMonth()+1).padStart(2,'0'),String(t.getDate()).padStart(2,'0')].join('-');
 const weekday=iso=>new Date(iso+'T12:00:00Z').getUTCDay();
 let visibleSince=document.hidden?Infinity:Date.now(), busy=false;
 function candidate(r,now,calc){
  if(!r.on)return null;
  let due,day,dayIndex;
  if(prayerIds.has(r.id)){const item=calc?.rows.find(p=>p.id===r.id);if(!item)return null;due=+item.time;day=calc.today;dayIndex=weekday(day);}
  else {const [h,m]=r.time.split(':').map(Number);const t=new Date(now.getFullYear(),now.getMonth(),now.getDate(),h,m);if(t.getHours()!==h||t.getMinutes()!==m)return null;due=+t;day=dates(now);dayIndex=now.getDay();}
  if(!r.days.includes(dayIndex)||due<visibleSince||due<r.since||+now-due<0||+now-due>85_000)return null;
  return {key:`${r.id}@${day}`,title:r.title,msg:r.msg};
 }
 function present(rows,preview=false){note.replaceChildren(make('strong',preview?'معاينة التذكير':'تذكير تَدَبَّر'));for(const r of rows)note.append(make('p',r.msg?`${r.title}: ${r.msg}`:r.title));toast.hidden=false;}
 by('reminder-toast-close').onclick=()=>{toast.hidden=true;note.replaceChildren();};
 async function review(){
   if(busy||document.hidden||!secure())return;busy=true;
   try{await navigator.locks.request('tadabbar-site-reminders',async()=>{
    if(document.hidden)return;
    const now=new Date(), rows=read(), due=rows.some(x=>x.on&&prayerIds.has(x.id))?tadPrayer.schedule(now):null, already=seen();
    const found=rows.map(x=>candidate(x,now,due)).filter(x=>x&&!already[x.key]);if(!found.length)return;
    const recent=dates(new Date(+now-4*86400000));for(const k of Object.keys(already))if(k.split('@')[1]<recent)delete already[k];
    for(const x of found)already[x.key]=true;
    localStorage.setItem(seenKey,JSON.stringify(cleanSeen(already)));
    present(found);
   });}catch{}finally{busy=false;}
 }
 function controls(root){
   root.append(make('p','تظهر التذكيرات هنا داخل تَدَبَّر فقط، والصفحة مفتوحة ونشطة وقت الموعد. لو قفلت الموقع أو لم يكن نشطًا، مش هيوصل تنبيه للجهاز.','settings-note'));
   if(!secure()){root.append(make('p','المتصفح لا يوفّر الحفظ المطلوب لتجنّب تكرار التذكير. الميزة غير متاحة هنا.','settings-note'));return;}
   const list=make('div',null,'reminder-list');root.append(list);
   function render(open){
    list.replaceChildren();const rows=read();
    for(const r of rows){const box=make('details',null,'reminder-row');box.dataset.reminder=r.id;box.open=r.id===open;box.append(make('summary',`${r.title} · ${r.on?'مفعّل':'متوقّف'}`));const enabled=make('input');enabled.type='checkbox';enabled.checked=r.on;box.append(label('تفعيل ',enabled));
     let name=null;if(r.id.startsWith('u-')){name=make('input');name.type='text';name.maxLength=50;name.value=r.title;box.append(label('العنوان',name));}
     let clock=null;if(r.time!=null){clock=make('input');clock.type='time';clock.value=r.time;box.append(label('الوقت حسب جهازك',clock));}else box.append(make('p','وقت مدينة الصلاة أو موقع الجهاز المحدد حاليًا. بدون مواقيت صالحة لا يظهر التذكير.','settings-note'));
     const text=make('input');text.type='text';text.maxLength=160;text.value=r.msg;box.append(label('الرسالة (اختياري)',text));const line=make('fieldset');line.append(make('legend','الأيام'));
     const days=dayNames.map((title,i)=>{const x=make('input');x.type='checkbox';x.checked=r.days.includes(i);line.append(label(title+' ',x));line.lastElementChild.classList.add('rem-day');return x;});box.append(line);
     const state=make('p',null,'settings-status');state.setAttribute('role','status');const local=()=>({...r,title:name?.value.trim()??r.title,time:clock?.value??null,on:enabled.checked,msg:text.value.trim(),days:days.map((x,i)=>x.checked?i:-1).filter(i=>i>=0),since:Date.now()});
     const apply=btn('احفظ',()=>{const x=local();try{const latest=read().map(value=>value.id===r.id?x:value);write(latest);box.querySelector('summary').textContent=`${x.title} · ${x.on?'مفعّل':'متوقّف'}`;state.textContent='تم حفظ التذكير.';}catch{state.textContent='اختَر يومًا واحدًا على الأقل، واكتب وقتًا وعنوانًا صالحين.';}});
     const preview=btn('معاينة',()=>{const x=local();if(textOK(x.title,50)&&textOK(x.msg,160)&&x.title)present([x],true);else state.textContent='اكتب عنوانًا ورسالة صالحين للمعاينة.';});
     const actions=make('div',null,'kh-actions');actions.append(apply,preview);
     if(name){const remove=btn('احذف',()=>{remove.hidden=true;confirm.hidden=false;no.focus();});const confirm=make('div',null,'kh-actions');confirm.hidden=true;const yes=btn('تأكيد الحذف',()=>{try{write(read().filter(x=>x.id!==r.id));render();}catch{state.textContent='تعذّر الحذف.';}}),no=btn('إلغاء',()=>{confirm.hidden=true;remove.hidden=false;remove.focus();});confirm.append(yes,no);actions.append(remove,confirm);}
     box.append(actions,state);list.append(box);
    }
    const add=btn('أضف تذكيرًا مخصّصًا',()=>{const all=read();if(all.length>=21)return;const id='u-'+Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('');try{write([...all,{id,title:'تذكير جديد',time:'19:00',on:false,msg:'',days:[0,1,2,3,4,5,6],since:Date.now()}]);render(id);}catch{}});add.disabled=rows.length>=21;list.append(add);
   }
   render();
 }
 globalThis.tadReminders=Object.freeze({clean,cleanSeen,controls});
 document.addEventListener('visibilitychange',()=>{visibleSince=document.hidden?Infinity:Date.now();});
 setInterval(()=>void review(),20_000);
})();
