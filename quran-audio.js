'use strict';
(()=>{
function init(){
 const ui=globalThis.tadQuranUI;
 if(!ui)return;
 const root=by('qr-audio'), a=new Audio();a.preload='none';
 const seek=by('qr-audio-seek'), label=by('qr-audio-place'),msg=by('qr-audio-status'), clock=by('qr-audio-clock'), play=by('qr-audio-play'), mode=by('qr-loop-mode'), loopForm=by('qr-loop-range');
 let selected=null, track=null, currentRow=null, activeLoop=null, startAt=null, waiting=false, timer=0, drawing=false, checkedTiming=false;
 const direct=by('qr-audio-direct'), controls=by('qr-audio-controls'), retry=by('qr-audio-retry');
 const picker=by('qr-reciter-picker'), reciterSelect=by('qr-reciter-select');
 const reciterKey='tadabbur.quran.reciter.v1';let recording=null, trackRecording=null;
 function recordings(set){
   const selectedReciter=recording?set.find(recording.id):set.find(get(reciterKey));
   recording=selectedReciter||set.find('hussary')||set.choices[0];
   reciterSelect.replaceChildren(...set.choices.map(r=>{const o=document.createElement('option');o.value=r.id;o.textContent=r.name;return o;}));
   reciterSelect.value=recording.id;picker.hidden=set.choices.length<2;renderReciter();
 }
 function renderReciter(){
   by('qr-audio-reciter').textContent=recording.name;by('qr-audio-edition').textContent=recording.edition;
   by('qr-audio-edition').hidden=false;
 }
 const sound=()=>globalThis.tadPrefs?.get('sound')!==false;
 const setVolume=()=>{try{a.volume=(globalThis.tadPrefs?.get('volume')??100)/100;}catch{}};setVolume();
 addEventListener('tadabbur:settings',e=>{if(e.detail.key==='volume')setVolume();if(e.detail.key==='sound')a.muted=!sound()||!checkedTiming||a.seeking;if(e.detail.key==='reciter'&&root.hidden)recording=null;});
 let openRun=0, streamRun=0, requested=null, needsReset=false;
 const single=by('qr-audio-single');let verseBounds=null, verseDone=false, endTick=0;
 const status=(s)=>{msg.textContent=s;};
 function cancelEnd(){clearTimeout(endTick);endTick=0;}
 function checkEnd(){
   cancelEnd();if(!single.checked||!verseBounds||!checkedTiming||a.paused||a.seeking||activeLoop)return;
   if(a.currentTime>=verseBounds.last-.025){verseDone=true;a.pause();setTime(verseBounds.last);status('انتهت تلاوة الآية.');paint();return;}
   const remaining=(verseBounds.last-a.currentTime)/a.playbackRate;
   if(remaining<1.25)endTick=setTimeout(checkEnd,Math.max(25,remaining*1000-13));
 }
 function reveal(){root.hidden=false;direct.setAttribute('aria-expanded','true');}
 function failStream(text){
   ++streamRun;waiting=false;clearTimeout(timer);cancelEnd();a.pause();a.muted=!sound();needsReset=true;
   status(text);play.textContent='إعادة المحاولة';
 }
 function resetStream(){
   ++streamRun;waiting=false;clearTimeout(timer);cancelEnd();checkedTiming=false;needsReset=false;
   a.pause();a.removeAttribute('src');a.load();play.textContent='تشغيل';
 }
 function time(s){if(!Number.isFinite(s))return '0:00';const t=Math.max(0,Math.floor(s));return `${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`;}
 function rowAt(t){if(!track||!checkedTiming)return null;const rows=track.rows;let lo=0,hi=rows.length-1,best=-1;while(lo<=hi){const i=(lo+hi)>>1;if(rows[i][1]<=t){best=i;lo=i+1;}else hi=i-1;}return best>=0&&t<rows[best][2]?rows[best]:null;}
 function verseRow(n){return track?.rows.find(r=>r[0]===n);}
 function paint(){if(!selected)return;
   const r=verseDone&&single.checked?null:rowAt(a.currentTime), v=r&&r[0]!==0?ui.at(selected.surah,r[0]):null;
   label.textContent=v?`${v.name} · الآية ${nf.format(v.aya)}`:r?.[0]===0?`${selected.name} · البسملة`:`${selected.name} · الآية ${nf.format(selected.aya)}${single.checked?' · الآية فقط':''}`;
   const d=Number.isFinite(a.duration)?a.duration:track?.rows.at(-1)?.[2]??0;
   seek.min=String(single.checked&&verseBounds?verseBounds.first:0);seek.max=String(single.checked&&verseBounds?verseBounds.last:d||1);if(!drawing)seek.value=String(Math.min(a.currentTime,d));clock.textContent=`${time(a.currentTime)} / ${Number.isFinite(a.duration)?time(a.duration):'—'}`;
   by('qr-audio-prev').disabled=(v??selected).id===1;by('qr-audio-next').disabled=(v??selected).id===6236;by('qr-audio-back').disabled=!a.src;by('qr-audio-next15').disabled=!a.src;seek.disabled=!a.src;
   if(v?.id!==currentRow){currentRow=v?.id;for(const el of document.querySelectorAll('.qr-playing'))el.classList.remove('qr-playing');
     if(v){const marker=document.querySelector(`[data-verse="${v.id}"]`);if(marker)marker.classList.add('qr-playing');else if(by('qr-audio-follow').checked&&!a.paused&&document.body.dataset.view==='mushaf')ui.go(v);}}
 }
 function setTime(t){if(!Number.isFinite(t))return;const lo=single.checked&&verseBounds?verseBounds.first:0;const hi=single.checked&&verseBounds?verseBounds.last:Infinity;try{a.currentTime=Math.max(lo,Math.min(t,hi,Number.isFinite(a.duration)?Math.max(0,a.duration-.01):t));}catch{};}
 function verseLimit(v){const rows=track?.rows.filter(r=>r[0]===v.aya);verseBounds=rows?.length?{first:rows[0][1], last:rows[rows.length-1][2]}:null;verseDone=false;}
 function setLoop(first,last){const group=track?.rows.filter(r=>r[0]>=first&&r[0]<=last)||[];if(!group.length)return false;activeLoop={first:group[0][1],last:group.at(-1)[2]};if(a.src)setTime(activeLoop.first);return true;}
 function stream(){
   if(!track||!selected)return;
   if(!navigator.onLine){failStream('التلاوة تحتاج إلى اتصال بالإنترنت. المصحف والتفسير يظلان متاحين دون إنترنت.');return;}
   if(needsReset||a.error)resetStream();
   const row=verseRow(selected.aya);if(!row){status('لا يوجد توقيت موثوق لهذه الآية.');return;}
   const same=a.getAttribute('src')===track.url;
   if(verseDone){verseDone=false;startAt=verseBounds?.first??row[1];}
   if(!same){checkedTiming=false;a.pause();a.src=track.url;startAt=activeLoop?.first??row[1];a.muted=true;}else if(startAt!==null&&a.readyState>=1){setTime(startAt);startAt=null;a.muted=!sound();}
   const run=++streamRun;status('جارٍ تحميل التلاوة…');waiting=true;clearTimeout(timer);timer=setTimeout(()=>{if(run===streamRun&&waiting)failStream('لم يبدأ البث. تحقّق من الاتصال ثم أعد المحاولة.');},14000);
   a.play().catch(()=>{if(run===streamRun)failStream('تعذّر تشغيل التلاوة. تحقّق من الاتصال ثم جرّب مرة أخرى.');});
 }
 function choose(v,auto){const t=recording?.track(v?.surah);if(!v||!t||!t.rows.length||!t.rows.some(r=>r[0]===v.aya)){controls.hidden=true;status('التلاوة غير متاحة لهذا الموضع.');return;}
   if(selected?.surah!==v.surah||trackRecording!==recording.id){resetStream();activeLoop=null;if(mode.value==='range')mode.value='off';loopForm.hidden=true;}
   selected=v;track=t;trackRecording=recording.id;verseLimit(v);reveal();controls.hidden=false;const r=verseRow(v.aya);currentRow=null;startAt=r[1];
   if(mode.value==='ayah')setLoop(v.aya,v.aya);else if(mode.value==='range'){mode.value='off';loopForm.hidden=true;activeLoop=null;}
   if(a.getAttribute('src')===track.url){setTime(startAt);startAt=null;}
   status('تشغيل التلاوة يحتاج إلى الإنترنت.');label.textContent=`${v.name} · الآية ${nf.format(v.aya)}`;paint();
   if(auto)stream();
 }
 function follow(dir){if(!selected)return;const v=single.checked?null:rowAt(a.currentTime), cur=v?.[0]?ui.at(selected.surah,v[0]):selected;const next=ui.lookup(cur.id+dir);if(next)choose(next,!a.paused);}
 function openPlayer(v=null,auto=false,reload=false){
   const token=++openRun;requested=v;reveal();retry.hidden=true;retry.textContent='إعادة المحاولة';
   if(globalThis.tadRecitation&&!reload){
      recordings(globalThis.tadRecitation);
      const at=v||ui.current();
      if(at){if(root.hidden||!selected){mode.value=globalThis.tadPrefs?.get('loop')||'off';}choose(at,auto);if(globalThis.tadRecitation.incomplete){retry.textContent='إعادة تحميل بيانات بقية القرّاء';retry.hidden=false;}return;}
      if(!by('reader-state').hidden){controls.hidden=true;status('تعذّر فتح المصحف لتحديد موضع التلاوة.');return;}
      controls.hidden=true;status('جارٍ تحديد موضع التلاوة…');
      addEventListener('tadabbur:quranPage',()=>{if(token===openRun)openPlayer(v,false);},{once:true});return;
   }
   if(reload&&selected){resetStream();}controls.hidden=true;status('جارٍ التحقق من بيانات التلاوة…');
   Promise.resolve().then(()=>globalThis.tadLoadRecitation()).then(()=>{
      if(token===openRun)openPlayer(v,false);
   }).catch(()=>{if(token!==openRun)return;status('تعذّر تحميل بيانات التلاوة من التطبيق. أعد المحاولة.');retry.hidden=false;});
 }
 function stop(){++openRun;resetStream();root.hidden=true;direct.setAttribute('aria-expanded','false');controls.hidden=true;retry.hidden=true;requested=null;track=null;selected=null;verseBounds=null;verseDone=false;single.checked=false;startAt=null;currentRow=null;for(const e of document.querySelectorAll('.qr-playing'))e.classList.remove('qr-playing');}
 a.onloadedmetadata=()=>{
   const end=track?.rows.at(-1)?.[2];const t=Number.isFinite(track?.sampledSeconds)?track.sampledSeconds:track?.catalogueSeconds;const d=a.duration;
   const delta=Number.isFinite(t)?Math.min(12,Math.max(5,t*.003)):5;
   if(!Number.isFinite(d)||!end||d<end-.55||!Number.isFinite(t)||Math.abs(d-t)>delta){
      resetStream();startAt=null;failStream('تعذّر مطابقة توقيت التسجيل. لا يمكن تشغيل التلاوة المتزامنة الآن.');paint();return;
   }
   checkedTiming=true;if(startAt!==null){setTime(startAt);startAt=null;}if(!a.seeking)a.muted=!sound();paint();};a.onseeked=()=>{a.muted=!sound();paint();checkEnd();};
 a.onplaying=()=>{if(needsReset)return;waiting=false;clearTimeout(timer);status('');play.textContent='إيقاف مؤقت';paint();checkEnd();};a.onpause=()=>{cancelEnd();if(!needsReset)play.textContent='تشغيل';};
 a.onwaiting=()=>{if(!needsReset&&!a.paused)status('جارٍ تحميل التلاوة…');};
 a.onerror=()=>{if(!root.hidden&&a.getAttribute('src')&&!needsReset)failStream('التلاوة غير متاحة الآن. تحقّق من اتصال الإنترنت، ثم حاول مرة أخرى.');};
 a.ontimeupdate=()=>{if(checkedTiming&&activeLoop&&a.currentTime>=activeLoop.last-.05)setTime(activeLoop.first);checkEnd();paint();};
 a.onended=()=>{if(single.checked&&!activeLoop){verseDone=true;status('انتهت تلاوة الآية.');paint();return;}if(activeLoop){setTime(activeLoop.first);a.play().catch(()=>{});}else{play.textContent='تشغيل';status('انتهت تلاوة السورة.');}};
 play.onclick=()=>{if(!a.paused&&!needsReset){++streamRun;a.pause();waiting=false;clearTimeout(timer);status('');}else stream();};
 by('qr-audio-back').onclick=()=>setTime(a.currentTime-15);by('qr-audio-next15').onclick=()=>setTime(a.currentTime+15);
 by('qr-audio-prev').onclick=()=>follow(-1);by('qr-audio-next').onclick=()=>follow(1);by('qr-audio-close').onclick=stop;
 seek.oninput=()=>{drawing=true;clock.textContent=`${time(Number(seek.value))} / ${time(a.duration)}`;};seek.onchange=()=>{drawing=false;setTime(Number(seek.value));};
 single.onchange=()=>{if(single.checked&&selected){mode.value='off';mode.onchange();verseLimit(selected);if(a.src)setTime(verseBounds.first);}else {verseDone=false;cancelEnd();}paint();};
 mode.onchange=()=>{activeLoop=null;if(mode.value==='range')single.checked=false;loopForm.hidden=mode.value!=='range';if(mode.value==='ayah'&&selected)setLoop(selected.aya,selected.aya);if(!loopForm.hidden&&selected){by('qr-loop-start').value=selected.aya;by('qr-loop-end').value=selected.aya;}};
 loopForm.onsubmit=e=>{e.preventDefault();const n=id=>Number(by(id).value.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15)));const s=n('qr-loop-start'),t=n('qr-loop-end');if(!Number.isInteger(s)||!Number.isInteger(t)||s>t||!verseRow(s)||!verseRow(t)){status('اختَر آيتين بالترتيب من السورة الحالية.');return;}setLoop(s,t);status(`تكرار من الآية ${nf.format(s)} إلى الآية ${nf.format(t)}`);};
 direct.onclick=()=>{if(root.hidden)openPlayer();else if(!controls.hidden)play.focus({preventScroll:true});else if(!retry.hidden)retry.focus({preventScroll:true});};
 retry.onclick=()=>openPlayer(requested||selected,false,true);
 reciterSelect.onchange=()=>{
   const next=globalThis.tadRecitation?.find(reciterSelect.value);if(!next||next===recording)return;
   const row=rowAt(a.currentTime), v=(row?.[0]?ui.at(selected?.surah,row[0]):null)||selected||ui.current(), resumeAudio=!a.paused;
   recording=next;put(reciterKey,next.id);renderReciter();choose(v,resumeAudio);
 };
 by('qr-audio-open').onclick=()=>{ui.closeOptions();if(root.hidden)openPlayer();};
 function playVerse(v){mode.value=globalThis.tadPrefs?.get('loop')||'off';activeLoop=null;loopForm.hidden=true;single.checked=true;ui.closeVerse();openPlayer(v,true);}
 globalThis.tadPlayVerse=playVerse;
 by('qr-verse-listen').onclick=()=>playVerse(ui.chosen());
 addEventListener('tadabbur:quranPage',()=>{if(!root.hidden){currentRow=null;paint();}});
 addEventListener('tadabbur:view',e=>{if(e.detail.id!=='mushaf'&&!root.hidden)stop();});
}
init();
})();
