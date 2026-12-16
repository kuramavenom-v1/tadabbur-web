'use strict';
(()=>{
 const A=globalThis.adhan, key='tadabbur.prayer.v1', main=by('prayer-main'), home=by('prayer-home'), MS=86400000;
 const cities={
  cairo:['القاهرة، مصر',30.06263,31.24967,'Africa/Cairo','Egyptian','https://www.geonames.org/360630/cairo.html'],
  tanta:['طنطا، مصر',30.78847,31.00192,'Africa/Cairo','Egyptian','https://www.geonames.org/347497/tanta.html'],
  alex:['الإسكندرية، مصر',31.20176,29.91582,'Africa/Cairo','Egyptian','https://www.geonames.org/361058/alexandria.html'],
  riyadh:['الرياض، السعودية',24.68773,46.72185,'Asia/Riyadh','UmmAlQura','https://www.geonames.org/108410/riyadh.html'],
  makkah:['مكة المكرمة، السعودية',21.42664,39.82563,'Asia/Riyadh','UmmAlQura','https://www.geonames.org/104515/makkah.html'],
  dubai:['دبي، الإمارات',25.07725,55.30927,'Asia/Dubai','Dubai','https://www.geonames.org/292223/dubai.html']
 };
 const methods={auto:'حسب المدينة أو الموقع',Egyptian:'الهيئة المصرية العامة للمساحة',MuslimWorldLeague:'رابطة العالم الإسلامي',UmmAlQura:'أم القرى',Dubai:'دبي',Karachi:'جامعة العلوم الإسلامية، كراتشي'};
 const names={fajr:'الفجر',sunrise:'الشروق',dhuhr:'الظهر',asr:'العصر',maghrib:'المغرب',isha:'العشاء'};
 const periods=Object.keys(names), defaults=()=>({city:'',method:'auto',madhab:'shafi',adjust:Object.fromEntries(periods.map(k=>[k,0]))});
 let gps=null, pendingGPS=false, locationStatus='', cleanup=()=>{}, headingMode=false;
 function clean(x){const d=defaults();if(!x||x.city!==''&&!Object.hasOwn(cities,x.city)||!Object.hasOwn(methods,x.method)||!['shafi','hanafi'].includes(x.madhab)||!x.adjust)throw Error('bad prayer preferences');d.city=x.city;d.method=x.method;d.madhab=x.madhab;
  for(const k of periods){const n=x.adjust[k];if(!Number.isInteger(n)||n< -30||n>30)throw Error('bad adjustment');d.adjust[k]=n;}return d;}
 function read(){try{return clean(JSON.parse(get(key)));}catch{return defaults();}}
 function save(x){put(key,JSON.stringify(clean(x)));}
 const el=(tag,c,t)=>{const x=document.createElement(tag);if(c)x.className=c;if(t!=null)x.textContent=t;return x;};
 const button=(s,fn,c)=>{const x=el('button',c,s);x.type='button';x.onclick=fn;return x;};
 function link(s,url,c){const x=el('a',c,s);x.href=url;return x;}
 function location(p){return gps??cities[p.city]??null;}
 const iso=(dt,tz)=>{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(dt), value=t=>parts.find(p=>p.type===t).value;return `${value('year')}-${value('month')}-${value('day')}`;};
 const formatTime=(d,tz)=>new Intl.DateTimeFormat('ar-EG',{timeZone:tz,hour:'numeric',minute:'2-digit',hour12:true}).format(d);
 const tomorrow=s=>new Date(Date.parse(s+'T00:00:00Z')+MS).toISOString().slice(0,10);
 function calculate(loc,p,day){
   if(!loc||!A||Math.abs(loc[1])>=66)return null;
   try{const [y,m,d]=day.split('-').map(Number), stamp=new Date(y,m-1,d,12), co=new A.Coordinates(loc[1],loc[2]);
    const method=p.method==='auto'?loc[4]:p.method, params=A.CalculationMethod[method]();params.madhab=p.madhab==='hanafi'?A.Madhab.Hanafi:A.Madhab.Shafi;params.highLatitudeRule=A.HighLatitudeRule.recommended(co);
    for(const k of periods)params.adjustments[k]=p.adjust[k];
    const t=new A.PrayerTimes(co,stamp,params), rows=periods.map(id=>({id,time:t[id]}));
    if(rows.some(({time},i)=>!Number.isFinite(time?.getTime())||i>0&&+time<=+rows[i-1].time))return null;
    return {rows,method};
   }catch{return null;}
 }
 function schedule(now=new Date(),p=read(),loc=location(p)){
  if(!loc)return null;const today=iso(now,loc[3]), current=calculate(loc,p,today);
  if(!current)return null;
  const pick=row=>row.id!=='sunrise'&&+row.time>+now;const todayNext=current.rows.find(pick), next=todayNext??calculate(loc,p,tomorrow(today))?.rows.find(pick);
  return {...current,today,next,nextTomorrow:!!next&&!todayNext};
 }
 const min=n=>nf.format(n);
 function remaining(s){if(!s?.next)return '';const diff=Math.max(0,Math.ceil((+s.next.time-Date.now())/60000));return diff>=60?`${min(Math.floor(diff/60))} ساعة و${min(diff%60)} دقيقة`:`${min(diff)} دقيقة`;}
 function locatorRequest(done){
  if(pendingGPS||!navigator.geolocation||!isSecureContext)return;
  pendingGPS=true;locationStatus='جارٍ طلب موقع الجهاز…';done();
  navigator.geolocation.getCurrentPosition(result=>{
    const {latitude,longitude,accuracy}=result.coords;
    if(![latitude,longitude,accuracy].every(Number.isFinite)||Math.abs(latitude)>90||Math.abs(longitude)>180||accuracy>100000){locationStatus='دقّة الموقع غير كافية. جرّب تاني أو اختر مدينة.';}
    else{const zone=Intl.DateTimeFormat().resolvedOptions().timeZone;gps=['موقع الجهاز',Math.round(latitude*10000)/10000,Math.round(longitude*10000)/10000,zone,'MuslimWorldLeague',null,accuracy];locationStatus=accuracy>5000?'دقّة الموقع محدودة. اختَر مدينة إن احتجت توقيتًا أدقّ.':'الموقع من الجهاز فقط، ولم يُحفظ أو يُرسل.';headingMode=false;}
    pendingGPS=false;done();drawHome();
  },err=>{pendingGPS=false;locationStatus=err.code===1?'لا يوجد إذن للموقع. اختَر مدينة بدلًا منه.':'تعذّر تحديد الموقع. جرّب تاني أو اختَر مدينة.';done();},{enableHighAccuracy:false,maximumAge:0,timeout:12000});
 }
 function select(labels,value,onChange){const x=el('select');for(const [k,l] of labels){const o=el('option',null,l);o.value=k;x.append(o);}x.value=value;x.onchange=()=>onChange(x.value);return x;}
 function field(label,x){const l=el('label',null,label);l.append(x);return l;}
 function controls(root,onChange=()=>{}){
   const shell=el('div','pr-controls'), state=el('p','settings-note');state.setAttribute('role','status');
   function renderControls(){
    shell.replaceChildren();const p=read(), loc=location(p);
    const choose=select([['','اختر مدينة'],...Object.entries(cities).map(([id,x])=>[id,x[0]])],gps?'':p.city,v=>{gps=null;headingMode=false;locationStatus='';const n=read();n.city=v;save(n);drawHome();renderControls();onChange();});choose.id='pr-city';
    shell.append(field('المدينة يدويًا',choose));
    if(navigator.geolocation&&isSecureContext){const upd=button(gps?'حدّث موقع الجهاز':'استخدم موقع الجهاز',()=>locatorRequest(()=>{renderControls();onChange();}));upd.id='pr-gps';upd.disabled=pendingGPS;shell.append(upd);if(gps)shell.append(button('أوقف استخدام الموقع',()=>{gps=null;headingMode=false;locationStatus='أُلغي استخدام موقع الجهاز.';renderControls();onChange();drawHome();}));}
    state.textContent=locationStatus||(loc?`المنطقة الزمنية: ${loc[3]}`:'لم يُحدّد الموقع.');shell.append(state);
    if(gps)shell.append(el('p','settings-note',`الأوقات حسب المنطقة المضبوطة على جهازك: ${gps[3]}. الموقع مؤقت لهذه الجلسة ولا يدخل النسخة الاحتياطية.`));
    const change=fn=>{const n=read();fn(n);save(n);drawHome();onChange();renderControls();};
    const method=select(Object.entries(methods),p.method,v=>change(n=>n.method=v));method.id='pr-method';
    const asr=select([['shafi','الجمهور، ظلّ المثل'],['hanafi','حنفي، ظلّ المثلين']],p.madhab,v=>change(n=>n.madhab=v));asr.id='pr-madhab';
    shell.append(field('طريقة الحساب',method),field('حساب العصر',asr));
    const detail=el('details'), sum=el('summary',null,'تعديلات الدقائق لكل وقت'),grid=el('div','kh-two');detail.append(sum,grid);
    for(const k of periods){const input=el('input');input.inputMode='text';input.value=String(p.adjust[k]);input.id='pr-adjust-'+k;input.onchange=()=>{const n=input.value.trim().replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15)), i=Number(n);if(!/^[+-]?\d{1,2}$/.test(n)||Math.abs(i)>30){state.textContent='اكتب عددًا صحيحًا بين ‎−٣٠ و٣٠.';input.value=String(read().adjust[k]);return;}
      const x=read();x.adjust[k]=i;save(x);state.textContent='تم حفظ التعديل.';onChange();drawHome();};grid.append(field(names[k],input));}shell.append(detail);
    if((p.method==='auto'?loc?.[4]:p.method)==='UmmAlQura')shell.append(el('p','settings-note','طريقة أم القرى هنا لا تغيّر وقت العشاء في رمضان تلقائيًا. طابقه مع التقويم الرسمي واضبط الدقائق عند الحاجة.'));
   }
   root.append(shell);renderControls();
 }
 function drawHome(){const p=read(), loc=location(p), s=schedule(new Date(),p,loc);home.replaceChildren(el('h3',null,'مواقيت الصلاة'));
  if(s?.next)home.append(el('p','pr-next',`${names[s.next.id]} · ${formatTime(s.next.time,loc[3])}${s.nextTomorrow?' غدًا':''}`),el('p','settings-note',`${remaining(s)} · ${loc[0]}`));
  else home.append(el('p','settings-note',loc?'تعذّر حساب الوقت القادم لهذا الإعداد.':'اختر مدينة لعرض الصلاة القادمة.'));
  home.append(link(loc?'المواقيت والقبلة':'اختر المدينة','#prayer','button'));
 }
 function panel(root,title){const c=el('section','panel kh-section');c.append(el('h2',null,title));root.append(c);return c;}
 const svg=(tag,attrs={})=>{const x=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,String(v));return x;};
 function compass(c,loc){
  const co=new A.Coordinates(loc[1],loc[2]);const bearing=A.Qibla(co);
  if(Math.abs(loc[1]-21.42251)<0.002&&Math.abs(loc[2]-39.82620)<0.002){c.append(el('p','settings-note','أنت قريب جدًا من موضع الكعبة حسب الإحداثيات. ارجع للعلامات الموجودة في المكان.'));return;}
  const d=el('div','pr-compass'), graphics=svg('svg',{viewBox:'0 0 150 150','aria-hidden':'true'}), circle=svg('circle',{cx:75,cy:75,r:63}), north=svg('text',{x:75,y:23,'text-anchor':'middle'}), arrow=svg('path',{d:'M75 30 86 86 75 78 64 86Z'});
  north.textContent='شمال';graphics.append(circle,north,arrow);
  const rotate=alpha=>{const r=alpha*Math.PI/180;north.setAttribute('x',String(75+51*Math.sin(r)));north.setAttribute('y',String(78-51*Math.cos(r)));arrow.setAttribute('transform',`rotate(${(bearing+alpha)%360} 75 75)`);};rotate(0);
  const exact=el('strong',null,`${min(Math.round(bearing)%360)}° من الشمال الحقيقي`),status=el('p','settings-note','اتجاه الخريطة ثابت. لو موقعك مدينة، فالنتيجة تقريبية لمركزها.');status.setAttribute('role','status');
  d.append(graphics,exact,status);c.append(d);cleanup=()=>{};
  if(!gps||!isSecureContext||!globalThis.DeviceOrientationEvent){d.append(el('p','settings-note','البوصلة الحيّة تحتاج موقع الجهاز ومتصفحًا يدعم مستشعر الاتجاه. الاتجاه العددي متاح الآن.'));return;}
  const stop=()=>{cleanup();cleanup=()=>{};headingMode=false;rotate(0);status.textContent='اتجاه ثابت من الشمال الحقيقي.';enable.textContent='جرّب البوصلة الحيّة';};
  const enable=button('جرّب البوصلة الحيّة',async()=>{
   if(headingMode){stop();return;}
   const t=globalThis.DeviceOrientationEvent;
   try{if(typeof t.requestPermission==='function'&&await t.requestPermission(true)!=='granted')throw Error('permission denied');}catch{status.textContent='مفيش إذن للمستشعر. استخدم الاتجاه الثابت.';return;}
   if(document.body.dataset.view!=='prayer'||!graphics.isConnected)return;
   headingMode=true;enable.textContent='أوقف البوصلة';status.textContent='جارٍ انتظار اتجاه الجهاز. حطّ الهاتف أفقيًا والشاشة في وضع رأسي، وبعيدًا عن المعادن.';
   let received=false;
   const timer=setTimeout(()=>{if(!received){stop();status.textContent='المتصفح لم يرسل اتجاهًا مطلقًا. استخدم الاتجاه الثابت.';}},6000);
   const event=e=>{
    if(!e.absolute||![e.alpha,e.beta,e.gamma].every(Number.isFinite))return;
    received=true;
    if(Math.abs(e.beta)>32||Math.abs(e.gamma)>32||!matchMedia('(orientation: portrait)').matches){status.textContent='خلّي الهاتف أفقيًا والشاشة في وضع رأسي، بعيدًا عن المعادن.';rotate(0);return;}
    rotate(e.alpha);status.textContent='البوصلة بتتحرك مع الجهاز. عايرها لو الاتجاه بيتقلب؛ الدقّة تعتمد على المستشعر.';
   };
   addEventListener('deviceorientationabsolute',event);addEventListener('deviceorientation',event);cleanup=()=>{clearTimeout(timer);removeEventListener('deviceorientationabsolute',event);removeEventListener('deviceorientation',event);};
  });enable.id='pr-compass-start';d.append(enable);
 }
 function drawTable(result){
  const p=read(), loc=location(p), s=schedule(new Date(),p,loc);result.replaceChildren();
  const c=panel(result,'مواقيت الصلاة');
  if(!loc){c.append(el('p','settings-note','اختَر مدينة أو اطلب موقع الجهاز أولًا. مفيش توقيت تقديري بدون موقع.'));return;}
  if(!s){c.append(el('p','kh-warning','تعذّر الحساب لهذه الإحداثيات أو التعديلات. اضبط الطريقة والتعديلات أو ارجع للتقويم المحلي المعتمد.'));}
  else{
   c.append(el('p','settings-note',`${loc[0]} · ${new Intl.DateTimeFormat('ar-EG',{dateStyle:'full',timeZone:loc[3]}).format(new Date())}`));
   if(s.next)c.append(el('p','pr-next',`${names[s.next.id]}${s.nextTomorrow?' غدًا':''} بعد ${remaining(s)}`));
   const table=el('table','pr-table');table.setAttribute('aria-label','المواقيت المحسوبة لليوم');const body=el('tbody');
   for(const {id,time} of s.rows){const tr=el('tr');tr.dataset.next=String(!s.nextTomorrow&&s.next?.id===id);const label=el('th',null,names[id]);label.scope='row';tr.append(label,el('td',null,formatTime(time,loc[3])));body.append(tr);}table.append(body);c.append(table,el('p','settings-note',`الطريقة: ${methods[s.method]}. مواقيت محسوبة وقد تختلف عن التقويم المعتمد. الشروق مش صلاة.`));
   if(Math.abs(loc[1])>48)c.append(el('p','kh-warning','في خطوط العرض العالية، قد تُقدّر أوقات الشفق وفق قاعدة طول الليل. راجع التقويم المحلي.'));
  }
  if(loc[5])c.append(link('إحداثيات المدينة · GeoNames',loc[5],'kh-link'));
 }
 function draw(){
  cleanup();cleanup=()=>{};headingMode=false;drawHome();if(document.body.dataset.view!=='prayer')return;main.replaceChildren();
  const h=el('header','kh-header');h.append(link('‹ الرئيسية','#today','kh-link'),el('h1',null,'الصلاة والقبلة'),el('p',null,'حساب على جهازك، من غير إرسال إحداثياتك.'));main.append(h);
  const result=el('div');result.id='pr-results';main.append(result);const q=panel(main,'اتجاه القبلة');q.id='pr-qibla';
  const show=()=>{if(!result.isConnected)return;cleanup();cleanup=()=>{};headingMode=false;drawTable(result);q.replaceChildren(el('h2',null,'اتجاه القبلة'));const loc=location(read());if(loc&&A)compass(q,loc);else q.append(el('p','settings-note','حدد الموقع لحساب زاوية القبلة.'));};
  controls(panel(main,'المدينة والحساب'),show);show();
 }
 globalThis.tadPrayer=Object.freeze({cities,clean,controls,calculate,schedule});
 addEventListener('tadabbur:view',draw);document.addEventListener('visibilitychange',()=>{if(!document.hidden){drawHome();const r=by('pr-results');if(r)drawTable(r);}});
 setInterval(()=>{if(document.hidden)return;if(document.body.dataset.view==='today')drawHome();const r=by('pr-results');if(r&&document.body.dataset.view==='prayer')drawTable(r);},30000);draw();
})();
