'use strict';
(()=>{
 async function text(action,value,status,success){
  if(!value)return;
  status.textContent='';
  try{
   if(action==='share'&&navigator.share){await navigator.share({text:value});return;}
   if(action==='copy'&&navigator.clipboard){await navigator.clipboard.writeText(value);status.textContent=success;return;}
  }catch(error){if(error.name==='AbortError')return;}
  const d=document.getElementById('web-select-dialog'), box=document.getElementById('web-select-text');
  box.value=value;if(!d.open)d.showModal();box.focus();box.select();
 }
 const norm=s=>String(s).normalize('NFKD').replace(/[\p{M}\u0640\u06D6-\u06ED]/gu,'').replace(/[ٱأإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').toLowerCase().trim();
 function match(text,query){const terms=norm(query).split(/\s+/).filter(Boolean), source=norm(text);return terms.every(x=>source.includes(x));}
 globalThis.tadWeb=Object.freeze({text,match});
 const button=document.getElementById('web-offline-enable'), status=document.getElementById('web-offline-state');
 const sw=navigator.serviceWorker;
 if(!sw||!isSecureContext){status.textContent='الحفظ بدون إنترنت يحتاج اتصال HTTPS ومتصفحًا يدعم الميزة.';return;}
 button.hidden=false;
 const root=new URL('./',location.href);
 const installed=reg=>reg?.scope===root.href&&reg.active?.state==='activated';
 async function describe(reg){
  if(!installed(reg))return false;
  status.textContent=navigator.storage ? 'المحتوى محفوظ في المتصفح. لو مسحت بيانات الموقع، هتحتاج تحفظه من جديد.' : 'المحتوى محفوظ في المتصفح.';
  button.hidden=true;return true;
 }
 button.addEventListener('click',async()=>{
  button.disabled=true;status.textContent='جارٍ حفظ المصحف والتفسير والأذكار…';
  try{
   if(!navigator.onLine)throw Error('offline');
   const reg=await sw.register('./sw.js',{scope:'./',updateViaCache:'none'});
   if(await describe(reg))return;
   await new Promise((resolve,reject)=>{
    let timer;const worker=reg.installing||reg.waiting||reg.active;
    const done=(fn)=>{clearTimeout(timer);worker?.removeEventListener('statechange',check);fn();};
    const check=()=>{if(installed(reg))done(resolve);else if(worker?.state==='redundant')done(reject);};
    timer=setTimeout(()=>done(reject),45_000);worker?.addEventListener('statechange',check);check();
   });
   if(!await describe(reg))throw Error('offline installation incomplete');
  }catch{status.textContent='الحفظ ما اكتملش. تأكّد إنك متصل بالإنترنت وحاول تاني.';button.hidden=false;}
  finally{button.disabled=false;}
 });
 sw.getRegistration(root.href).then(describe).catch(()=>{});
 sw.addEventListener('controllerchange',()=>sw.getRegistration(root.href).then(describe).catch(()=>{}));
})();
