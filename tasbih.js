'use strict';
(()=>{
 const key='tadabbur.tasbih.v1', main=by('ts-main'), dialog=by('ts-confirm');
 const stock={subhan:'سبحان الله',hamd:'الحمد لله',akbar:'الله أكبر',tahlil:'لا إله إلا الله',istighfar:'أستغفر الله',salawat:'الصلاة على النبي ﷺ'};
 const maxCount=999999;
 const base=()=>({custom:[],prefs:{goal:0,style:'ring',sound:false,vibrate:false},session:{id:'subhan',count:0,goal:0,since:day()},history:[]});
 const isN=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
 const number=s=>{const n=String(s).trim().replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15));return /^\d{1,4}$/.test(n)?Number(n):null;};
 const safeName=x=>typeof x==='string'&&x.length>0&&x.length<=70&&!/[\p{Cc}\p{Cf}]/u.test(x)&&x.trim()===x;
 const dateOK=x=>{const t=typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&Date.parse(x+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===x;};
 function clean(s){
  if(!s||!Array.isArray(s.custom)||s.custom.length>15||!Array.isArray(s.history)||s.history.length>30||!s.prefs||!s.session)throw Error('invalid tasbih');
  const entries=new Set(Object.keys(stock)),custom=s.custom.map(x=>{if(!x||!/^own-[a-f0-9]{16}$/.test(x.id)||entries.has(x.id)||!safeName(x.name))throw Error('invalid phrase');entries.add(x.id);return {id:x.id,name:x.name};});
  const {goal,style,sound,vibrate}=s.prefs, sess=s.session;
  if(!isN(goal,9999)||!['ring','compact'].includes(style)||typeof sound!=='boolean'||typeof vibrate!=='boolean'||!entries.has(sess.id)||!isN(sess.count,maxCount)||!isN(sess.goal,9999)||!dateOK(sess.since))throw Error('invalid prefs or counter');
  const history=s.history.map(x=>{if(!x||!safeName(x.name)||!isN(x.count,maxCount)||!x.count||!isN(x.goal,9999)||!dateOK(x.since)||!dateOK(x.ended)||x.ended<x.since)throw Error('invalid history');return {name:x.name,count:x.count,goal:x.goal,since:x.since,ended:x.ended};});
  return {custom,prefs:{goal,style,sound,vibrate},session:{id:sess.id,count:sess.count,goal:sess.goal,since:sess.since},history};
 }
 function read(){try{return clean(JSON.parse(get(key)));}catch{return base();}}
 function save(s){put(key,JSON.stringify(s));}
 function pref(k,v){const s=read();if(!Object.hasOwn(s.prefs,k))return;s.prefs[k]=v;if(k==='goal'&&!s.session.count)s.session.goal=v;save(clean(s));}
 const el=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;return x;};
 const btn=(txt,fn,cls)=>{const x=el('button',cls,txt);x.type='button';x.onclick=fn;return x;};
 const link=(txt,href,cls)=>{const x=el('a',cls,txt);x.href=href;return x;};
 const fmt=n=>nf.format(n), date=d=>new Intl.DateTimeFormat('ar-EG',{dateStyle:'medium',timeZone:'UTC'}).format(Date.parse(d+'T00:00:00Z'));
 const title=(s,id=s.session.id)=>stock[id]||s.custom.find(x=>x.id===id)?.name||stock.subhan;
 function section(txt){const c=el('section','panel kh-section');if(txt)c.append(el('h2',null,txt));main.append(c);return c;}
 function field(label,x){const l=el('label',null,label);l.append(x);return l;}
 function confirm(title,note,yes,fn){by('ts-confirm-title').textContent=title;by('ts-confirm-note').textContent=note;by('ts-accept').textContent=yes;by('ts-accept').onclick=()=>{dialog.close();fn();};by('ts-cancel').onclick=()=>dialog.close();dialog.showModal();by('ts-cancel').focus();}
 let last=-Infinity, ctx;
 function feedback(p){
  if(p.vibrate&&typeof navigator.vibrate==='function')navigator.vibrate(17);
  const volume=globalThis.tadPrefs.get('volume');if(!p.sound||globalThis.tadPrefs.get('sound')===false||!volume)return;
  try{const Type=globalThis.AudioContext||globalThis.webkitAudioContext;ctx||=new Type();void ctx.resume().catch(()=>{});const tone=ctx.createOscillator(),amp=ctx.createGain(),t=ctx.currentTime;tone.frequency.value=550;amp.gain.setValueAtTime(.03*volume/100+.0001,t);amp.gain.exponentialRampToValueAtTime(.0001,t+.055);tone.connect(amp);amp.connect(ctx.destination);tone.start();tone.stop(t+.06);}catch{}
 }
 function render(){
  if(document.body.dataset.view!=='tasbih')return;
  main.replaceChildren();const s=read(),h=el('header','kh-header');h.append(link('‹  الرئيسية','#today','kh-link'),el('h1',null,'المسبحة الإلكترونية'),el('p',null,'عداد شخصي، من غير أعداد مفروضة.'));main.append(h);
  const c=section(),controls=el('div','ts-controls'), choice=el('select');choice.id='ts-phrase';
  for(const [id,name] of [...Object.entries(stock),...s.custom.map(x=>[x.id,x.name])]){const o=el('option',null,name);o.value=id;choice.append(o);}choice.value=s.session.id;
  const g=el('input');g.id='ts-goal';g.inputMode='numeric';g.value=String(s.session.goal);
  const fieldError=el('p','kh-warning');fieldError.setAttribute('role','status');controls.append(field('الذِّكر',choice),field('هدف الجلسة (٠ = عدّ حر)',g),fieldError);c.append(controls);
  function setChoice(id){const x=read();x.session={id,count:0,goal:x.prefs.goal,since:day()};save(x);render();}
  choice.onchange=()=>{const id=choice.value,x=read();if(x.session.count){choice.value=x.session.id;confirm('تغيّر الذكر؟','لو عايز تحتفظ بالعدد الحالي، احفظ الجلسة أولًا. تغيير الذكر يبدأ عدادًا جديدًا.','غيّر الذكر',()=>setChoice(id));}else setChoice(id);};
  const counter=el('div','ts-counter'),ring=el('div','ts-ring'),inside=el('div'),current=el('strong'),target=el('small'),status=el('p');status.setAttribute('role','status');ring.dataset.style=s.prefs.style;inside.append(current,target);ring.append(inside);
  const tap=btn('سبِّح',()=>{
    const time=performance.now();if(time-last<95)return;last=time;
    const x=read();if(x.session.count>=maxCount)return;
    x.session.count++;save(x);paint(x);feedback(x.prefs);dispatchEvent(new CustomEvent('tadabbur:activity',{detail:{kind:'tap'}}));
    status.textContent=x.session.goal===x.session.count?'وصلت لهدف الجلسة.':'';
  },'primary');tap.id='ts-tap';
  function paint(x){const {count,goal}=x.session;current.textContent=fmt(count);target.textContent=goal?`الهدف ${fmt(goal)}`:'عدّ حر';ring.style.setProperty('--p',Math.min(100,goal?100*count/goal:0)+'%');tap.setAttribute('aria-label',`سبِّح، العدد ${fmt(count)}`);tap.disabled=count>=maxCount;saveBtn.disabled=reset.disabled=!count;}
  g.onchange=()=>{const n=number(g.value),x=read();if(n===null){g.value=String(x.session.goal);fieldError.textContent='اكتب رقمًا من ٠ إلى ٩٩٩٩.';return;}fieldError.textContent='';x.session.goal=n;save(x);paint(x);};
  const actions=el('div','kh-actions');
  const saveBtn=btn('احفظ الجلسة',()=>{const x=read();if(!x.session.count)return;x.history=[{name:title(x),count:x.session.count,goal:x.session.goal,since:x.session.since,ended:day()},...x.history].slice(0,30);x.session={...x.session,count:0,goal:x.prefs.goal,since:day()};save(x);render();by('ts-message').textContent='تم حفظ الجلسة في السجل.';by('ts-tap').focus({preventScroll:true});});
  const reset=btn('صفّر العدّاد',()=>confirm('تصفّر عداد الجلسة؟','لن تتغيّر الجلسات المحفوظة في السجل.','صفّر العدّاد',()=>{const x=read();x.session.count=0;x.session.since=day();save(x);render();by('ts-message').textContent='تم تصفير العدّاد.';by('ts-tap').focus({preventScroll:true});}),'settings-danger');
  status.id='ts-message';counter.append(ring,tap,status);actions.append(saveBtn,reset,link('الإعدادات','#settings/tasbih','button'));c.append(counter,actions);paint(s);
  const custom=section(), details=el('details'), add=el('summary',null,'أضف ذكرًا من اختيارك'), form=el('form'), entry=el('input'), addStatus=el('p','kh-warning');entry.id='ts-custom';entry.maxLength=70;entry.required=true;addStatus.setAttribute('role','status');const addBtn=el('button','primary','احفظ الذكر');addBtn.type='submit';form.append(field('النص كما تريد عرضه',entry),addStatus,addBtn);details.append(add,form);custom.append(details);
  form.onsubmit=e=>{e.preventDefault();const name=entry.value.trim(), x=read();if(!safeName(name)||[...Object.values(stock),...x.custom.map(v=>v.name)].includes(name)||x.custom.length>=15){addStatus.textContent='النص غير صالح أو موجود بالفعل، أو وصلت للحد الأقصى (١٥ ذكرًا مخصّصًا).';return;}
   const tag=Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('');x.custom.push({id:'own-'+tag,name});save(x);render();by('ts-message').textContent='تم حفظ الذكر. تقدر تختاره من القائمة.';by('ts-phrase').focus({preventScroll:true});};
  const history=section('سجلّ الجلسات');if(!s.history.length)history.append(el('p','settings-note','لسه مفيش جلسات محفوظة.'));else{const list=el('ul');for(const x of s.history)list.append(el('li',null,`${x.name} · ${fmt(x.count)}${x.goal?` من هدف ${fmt(x.goal)}`:''} · ${date(x.ended)}`));history.append(list,el('p','settings-note','يعرض آخر ٣٠ جلسة محفوظة.'));}
 }
 globalThis.tadTasbih=Object.freeze({read,clean,pref,number});
 addEventListener('tadabbur:view',render);render();
})();
