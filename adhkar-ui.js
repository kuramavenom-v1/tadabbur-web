'use strict';
(() => {
  const el = (tag, cls, text) => {const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
  const labels={morning:'الصباح',evening:'المساء',other:'أوقات أخرى','before-sleep':'قبل النوم','after-waking':'عند الاستيقاظ','post-prayer':'بعد الصلاة',home:'المنزل',food:'الطعام',travel:'السفر',miscellaneous:'متنوّعة'};
  const filters={morning:labels.morning,evening:labels.evening,'before-sleep':labels['before-sleep'],'after-waking':labels['after-waking'],'post-prayer':labels['post-prayer'],home:labels.home,food:labels.food,travel:labels.travel,miscellaneous:labels.miscellaneous,other:labels.other,all:'الكل'};
  const items=(globalThis.tadAdhkar||[]).filter(x=>typeof x.id==='string'&&!!x.arabic);
  const categories=x=>Array.isArray(x.categories)?x.categories.filter(k=>k in labels):(x.occasion==='الصباح والمساء'?['morning','evening']:x.occasion==='الصباح'?['morning']:x.occasion==='المساء'?['evening']:['other']);
  const categoryItems=k=>k==='all'?items:items.filter(x=>k==='other'?categories(x).some(c=>c!=='morning'&&c!=='evening'):categories(x).includes(k));
  const preferred=()=>{
    const h=Number(new Intl.DateTimeFormat('en',{timeZone:'Africa/Cairo',hour:'numeric',hourCycle:'h23'}).format(new Date()));
    const k=h>=16?'evening':'morning';return categoryItems(k).length?k:'all';
  };
  const target=(x,k)=>{
    const n=x.repeatTargets?.[k];return Number.isSafeInteger(n)&&n>=1&&n<=10000?n:null;
  };
  const time=(x,k)=>k!=='all'&&categories(x).includes(k)?k:categories(x).includes(preferred())?preferred():categories(x)[0]||'other';
  const dateKey=()=>dayData.format(new Date());
  const storage={fav:'tadabbur.azkar.favorites.v1',font:'tadabbur.azkar.font.v1',progress:'tadabbur.azkar.progress.v1'};
  const read=(key,def)=>{try{return JSON.parse(get(key))??def;}catch{return def;}};
  const write=(key,val)=>put(key,JSON.stringify(val));
  let filter=preferred(), digitSize=read(storage.font,29), stateDay=dateKey();
  if(!Number.isInteger(digitSize)||digitSize<23||digitSize>41)digitSize=29;
  const saved=()=>{const v=read(storage.fav,[]);return new Set(Array.isArray(v)?v:[]);};
  let sessionCounts={};const opt=k=>globalThis.tadPrefs?.get(k);
  function counts(){if(opt('azSave')===false)return sessionCounts;const v=read(storage.progress,{});return v.date===dateKey()&&v.values&&typeof v.values==='object'?v.values:{};}
  const key=(x,k)=>`${k}:${x.id}`;
  function count(x,k){const row=counts()[key(x,k)],n=row?.n;return Number.isSafeInteger(n)&&n>=0?Math.min(n,target(x,k)??99999):0;}
  function isDone(x,k){const goal=target(x,k);return goal==null?counts()[key(x,k)]?.done===true:count(x,k)>=goal;}
  function setState(x,k,n,done=isDone(x,k)){const values=counts();values[key(x,k)]={n,done};if(opt('azSave')===false)sessionCounts=values;else {write(storage.progress,{date:dateKey(),values});dispatchEvent(new CustomEvent('tadabbur:activity',{detail:{kind:'adhkar'}}));}}
  const space=(tag,cls)=>el(tag,cls);
  const number=(n)=>nf.format(n);
  const pair=(done,goal)=>goal==null?number(done):`${number(done)} / ${number(goal)}`;
  const button=(title,fn,cls)=>{const b=el('button',cls,title);b.type='button';b.onclick=fn;return b;};
  const anchor=(label,href,cls)=>{const a=el('a',cls,label);a.href=href;return a;};
  const urlFor=(x,k,back)=>`#dhikr/${encodeURIComponent(x.id)}/${k}${back==='favorites'?'/favorites':''}`;
  function font(){for(const n of document.querySelectorAll('.az'))n.style.setProperty('--az-size',`${digitSize}px`);}
  function favoriteButton(x,onChange){
    const b=button('',()=>{const set=saved();if(set.has(x.id))set.delete(x.id);else set.add(x.id);write(storage.fav,[...set]);paint();onChange?.();});
    const paint=()=>{const active=saved().has(x.id);b.textContent=active?'♥ محفوظ':'♡ حفظ';b.setAttribute('aria-label',active?'إزالة من المفضّلة':'إضافة للمفضّلة');b.setAttribute('aria-pressed',String(active));};
    paint();return b;
  }
  function displayed(x){return opt('azMarks')===false?x.arabic.replace(/[\u064B-\u0652\u0670]/g,''):x.arabic;}
  function source(x){
    const s=el('small','az-source');s.append('المصدر: ');
    if(typeof x.source==='string'&&x.source.startsWith('https://')){const a=anchor(x.reference||'عرض المصدر',x.source);a.target='_blank';a.rel='noopener noreferrer';s.append(a);}else s.append(x.reference||'غير متاح');
    if(typeof x.grade==='string'&&x.grade)s.append(el('span','az-grade',`درجة الحديث: ${x.grade}${x.gradeBy?` · ${x.gradeBy}`:''}`));
    if(opt('azSource')!==false)return s;const fold=el('details','az-source');s.classList.remove('az-source');fold.append(el('summary',null,'مصدر الذكر'),s);return fold;
  }
  function progress(){
    let goals=0,done=0;
    for(const x of items)for(const k of categories(x)){goals++;if(isDone(x,k))done++;}
    const pct=goals?Math.round(done*100/goals):0, p=el('div','az-progress'), title=el('div','az-progress-title');
    const out=el('output',null,goals?`${number(pct)}٪`:'');title.append(el('strong',null,'إنجاز الأذكار اليوم'),out);p.append(title);
    if(goals){const bar=el('progress');bar.max=goals;bar.value=done;bar.setAttribute('aria-label','الأذكار المكتملة اليوم');p.append(bar,el('p',null,`${number(done)} من ${number(goals)} مكتملة`));}
    else p.append(el('p',null,'لا توجد أذكار في القائمة الحالية.'));
    return p;
  }
  function renderHome(){
    const h=by('az-home'),k=preferred();
    const head=el('div','today-card-head');const badge=el('span','today-ico today-az-badge','✧');badge.setAttribute('aria-hidden','true');
    const copy=el('div');copy.append(el('h3',null,k==='morning'?'أذكار الصباح':k==='evening'?'أذكار المساء':'أذكار اليوم'),el('p',null,'تابع قراءتك وعدّادك اليومي'));head.append(badge,copy);
    const link=anchor('افتح الأذكار','#adhkar','button az-home-link');link.onclick=()=>{filter=preferred();};
    h.replaceChildren(head,progress(),link);
  }
  function card(x,i,k,back){
    const d=el('article','az-card'),top=el('div','az-card-top'),head=el('div','az-card-meta',`ذكر ${number(i+1)} · ${x.occasion||labels[k]}`);
    top.append(head,favoriteButton(x,back==='favorites'?renderFavorites:null));
    const text=el('p','az-text',displayed(x));text.lang='ar';
    const bottom=el('div','az-card-bottom'), label=el('span','az-count',isDone(x,k)?'✓ تم':target(x,k)!==null?pair(count(x,k),target(x,k)):'');label.dir='ltr';
    bottom.append(anchor('افتح الذكر',urlFor(x,k,back),'az-button az-primary'),label);
    label.hidden=opt('azCount')===false;d.append(top,el('h3',null,x.title),text,source(x),bottom);return d;
  }
  function renderList(){
    by('az-date').textContent=dateLabel.format(new Date());
    const controls=by('az-filters');controls.replaceChildren();
    for(const [k,label] of Object.entries(filters))if(categoryItems(k).length){const b=button(label,()=>{filter=k;renderList();by('az-filters').querySelector(`[data-filter="${k}"]`)?.focus({preventScroll:true});});b.dataset.filter=k;b.setAttribute('aria-pressed',String(k===filter));controls.append(b);}
    by('az-progress').replaceChildren(progress());
    by('adhkar-list').replaceChildren(...categoryItems(filter).map((x,i)=>card(x,i,time(x,filter),'adhkar')));
  }
  function renderFavorites(){const f=saved(), q=by('favorites-search').value, list=items.filter(x=>f.has(x.id)&&tadWeb.match(`${x.title} ${x.arabic} ${x.occasion}`,q));by('az-favorites').replaceChildren(...(list.length?list.map((x,i)=>card(x,i,time(x,filter),'favorites')):[el('p','az-empty',q.trim()?'مفيش أذكار محفوظة مطابقة.':'لسه مفيش أذكار في المفضّلة. اضغط «حفظ» في بطاقة أي ذكر.')]));}
  by('favorites-search').addEventListener('input',renderFavorites);
  async function share(action,text,notice){await tadWeb.text(action,text,notice,'تم نسخ الذكر.');}
  let refreshDetail=null;
  function renderDetail(route,tab){
    const detail=by('az-detail');detail.replaceChildren();refreshDetail=null;
    const [,id,k]=route.split('/');const x=items.find(x=>encodeURIComponent(x.id)===id&&categories(x).includes(k));
    if(!x){detail.append(anchor('الرجوع إلى الأذكار','#adhkar','az-button'));return;}
    const toolbar=el('div','az-toolbar'),tools=el('div','az-tools');
    const size=(step)=>{digitSize=Math.max(23,Math.min(41,digitSize+step));write(storage.font,digitSize);font();fontState();};
    const down=button('أ−',()=>size(-3)),up=button('أ+',()=>size(3));down.setAttribute('aria-label','تصغير الخط');up.setAttribute('aria-label','تكبير الخط');
    function fontState(){down.disabled=digitSize<=23;up.disabled=digitSize>=41;}fontState();
    const toCounter=button('العدّاد ↓',()=>{counter.scrollIntoView({block:'start'});repeat.focus({preventScroll:true});});
    toCounter.textContent=opt('azCount')===false?'التكرار ↓':'العدّاد ↓';tools.append(down,up,favoriteButton(x),toCounter);toolbar.append(anchor(tab==='favorites'?'› المفضّلة':'› الأذكار',`#${tab}`,'az-button'),tools);
    const list=tab==='favorites'?items.filter(i=>saved().has(i.id)):categoryItems(filter==='all'?'all':filter==='other'?'other':k),i=list.indexOf(x);
    const panel=el('article','az-panel');panel.append(el('div','az-card-meta',`${labels[k]}${i>=0?` · ${number(i+1)} من ${number(list.length)}`:''}`),el('h1',null,x.title),el('p','az-text',displayed(x)),source(x));
    const actions=el('div','az-tools');actions.append(button('نسخ',()=>void share('copy',x.arabic,notice)),button('مشاركة',()=>void share('share',x.arabic+(x.reference?`\n\nالمصدر: ${x.reference}${x.source?` · ${x.source}`:''}`:''),notice)));
    if(typeof x.audio==='string'&&/^azkar-audio\/[\w.-]+\.(?:m4a|mp3|ogg)$/.test(x.audio)){
      const a=new Audio(x.audio);a.volume=(opt('volume')??100)/100;a.muted=opt('sound')===false;const b=button('تشغيل الصوت',()=>{if(a.paused){a.play().catch(()=>{notice.textContent='تعذّر تشغيل الصوت.';});}else a.pause();});
      a.onplay=()=>{b.textContent='إيقاف الصوت';};a.onpause=()=>{b.textContent='تشغيل الصوت';};
      addEventListener('hashchange',()=>a.pause(),{once:true});actions.append(b);
    }
    const notice=el('p','az-status az-action-status');notice.setAttribute('role','status');panel.append(actions,notice);
    const counter=el('article','az-panel az-counter'),dial=el('div','az-dial'),inner=el('div','az-dial-inner'),out=el('output'),status=el('p','az-status');
    out.dir='ltr';out.setAttribute('aria-live','polite');out.setAttribute('aria-label','عدد مرات التكرار');status.setAttribute('role','status');
    const goal=target(x,k);
    inner.append(out,el('small',null,goal==null?'عدّاد شخصي':'مرات التكرار'));dial.append(inner);
    const repeat=button('اضغط للتكرار',()=>{const now=count(x,k);if(now<(goal??99999)){setState(x,k,now+1);feedback();refresh();}},'az-primary az-repeat');
    const resetRow=el('div','az-reset-row'),confirm=el('div','az-tools'),reset=button('إعادة الضبط',()=>{confirm.hidden=false;yes.focus();},'az-reset');
    const yes=button('صفّر العدّاد',()=>{setState(x,k,0,false);confirm.hidden=true;refresh();repeat.focus();});
    const cancel=button('إلغاء',()=>{confirm.hidden=true;reset.focus();});confirm.append(yes,cancel);confirm.hidden=true;resetRow.append(reset,confirm);
    const complete=goal==null?button('',()=>{setState(x,k,count(x,k),!isDone(x,k));refresh();}):null;
    if(complete)resetRow.prepend(complete);
    function refresh(){const now=count(x,k),done=isDone(x,k);dial.hidden=opt('azCount')===false;out.textContent=pair(now,goal);dial.style.setProperty('--pct',`${goal?Math.round(now*100/goal):done?100:0}%`);repeat.disabled=now>=(goal??99999);reset.disabled=now===0;status.textContent=done?'✓ تم إكمال الذكر':'';if(complete){complete.textContent=done?'إلغاء علامة القراءة':'أنهيت قراءة الذكر';complete.setAttribute('aria-pressed',String(done));}}
    refreshDetail=refresh;refresh();counter.append(dial,repeat,status,resetRow);
    if(goal===null)counter.append(el('p','az-hint','لا يوجد عدد تكرار محدد في المصدر المعروض. العدّ هنا شخصي.'));
    const steps=el('div','az-step');
    if(i>0)steps.append(anchor('الذكر السابق',urlFor(list[i-1],time(list[i-1],k),tab),'az-button'));
    if(i>=0&&i<list.length-1)steps.append(anchor('الذكر التالي',urlFor(list[i+1],time(list[i+1],k),tab),'az-button'));
    detail.append(toolbar,panel,counter,steps);
  }
  function render(){const id=document.body.dataset.view;refreshDetail=null;font();if(id==='today')renderHome();if(id==='adhkar')renderList();if(id==='favorites')renderFavorites();if(id==='dhikr'){const route=location.hash.slice(1);renderDetail(route,route.endsWith('/favorites')?'favorites':'adhkar');}}
  let audioContext;
  function feedback(){
    if(opt('azVibrate')&&typeof navigator.vibrate==='function')navigator.vibrate(18);
    if(!opt('azTap')||opt('sound')===false||!opt('volume'))return;
    try{const Type=globalThis.AudioContext||globalThis.webkitAudioContext;audioContext||=new Type();const a=audioContext, n=a.createOscillator(), g=a.createGain();void a.resume().catch(()=>{});n.type='sine';n.frequency.value=550;g.gain.setValueAtTime(.035*opt('volume')/100+.0001,a.currentTime);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+.06);n.connect(g);g.connect(a.destination);n.start();n.stop(a.currentTime+.07);}catch{}
  }
  function resetProgress(){sessionCounts={};write(storage.progress,{date:dateKey(),values:{}});dispatchEvent(new CustomEvent('tadabbur:activity',{detail:{kind:'azReset'}}));render();}
  globalThis.tadAzkarSettings=Object.freeze({favorite:id=>saved().has(id),toggleFavorite:id=>{const f=saved();if(f.has(id))f.delete(id);else f.add(id);write(storage.fav,[...f]);return f.has(id);},size:()=>digitSize,setSize:n=>{if(Number.isInteger(n)&&n>=23&&n<=41){digitSize=n;write(storage.font,n);font();}},resetProgress,summary:()=>{let n=0,all=0;for(const x of items)for(const k of categories(x)){all++;if(isDone(x,k))n++;}return {n,all};}});
  addEventListener('tadabbur:view',render);addEventListener('tadabbur:settings',e=>{if(e.detail.key.startsWith('az')&&document.body.dataset.view!=='settings')render();});
  function rollover(){if(stateDay!==dateKey()){stateDay=dateKey();sessionCounts={};if(refreshDetail)refreshDetail();else render();}}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)rollover();});setInterval(rollover,60000);render();
})();
