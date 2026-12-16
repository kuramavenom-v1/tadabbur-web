'use strict';
(()=>{
const storage='tadabbur.settings.v1', pr='tadabbur.profile.v1';
const defaults=Object.freeze({theme:'dark',tone:'gold',face:'system',scale:100,contrast:false,motion:false,resume:true,readerTools:true,paperLight:100,tafsir:true,verseAuto:false,azMarks:true,azSource:true,azCount:true,azSave:true,azTap:false,azVibrate:false,sound:true,volume:100,loop:'off'});
function read(key,fallback){try{return JSON.parse(get(key))??fallback;}catch{return fallback;}}
function clean(raw){const out={...defaults};if(!raw||typeof raw!=='object')return out;
 for(const k of Object.keys(defaults))if(typeof defaults[k]==='boolean'&&typeof raw[k]==='boolean')out[k]=raw[k];
 const enums={theme:['dark','light','system'],tone:['gold','olive','teal'],face:['system','naskh'],loop:['off','ayah']};for(const k in enums)if(enums[k].includes(raw[k]))out[k]=raw[k];
 if([90,100,110,120,130].includes(raw.scale))out.scale=raw.scale;
 if([80,90,100].includes(raw.paperLight))out.paperLight=raw.paperLight;
 if(Number.isInteger(raw.volume)&&raw.volume>=0&&raw.volume<=100)out.volume=raw.volume;
 return out;
}
let prefs=clean(read(storage,{}));const mq=matchMedia('(prefers-color-scheme: dark)');
function apply(){const h=document.documentElement;h.dataset.theme=prefs.theme==='system'?(mq.matches?'dark':'light'):prefs.theme;h.dataset.accent=prefs.tone;h.dataset.uiFont=prefs.face;h.dataset.highContrast=String(prefs.contrast);h.dataset.reduceMotion=String(prefs.motion);h.dataset.azCounter=String(prefs.azCount);h.style.setProperty('--tad-ui-scale',`${17*prefs.scale/100}px`);h.style.setProperty('--tad-page-light',String(prefs.paperLight/100));h.style.colorScheme=h.dataset.theme;}
function set(k,v){const old=prefs[k];prefs=clean({...prefs,[k]:v});if(prefs[k]!==old){put(storage,JSON.stringify(prefs));apply();dispatchEvent(new CustomEvent('tadabbur:settings',{detail:{key:k,value:prefs[k]}}));}}
function cleanProfile(raw){return {name:typeof raw?.name==='string'?raw.name.trim().slice(0,44):'',since:typeof raw?.since==='string'&&/^\d{4}-\d\d-\d\d$/.test(raw.since)?raw.since:'',photo:typeof raw?.photo==='string'&&raw.photo.length<=95000&&/^data:image\/jpeg;base64,[a-z0-9+/]+={0,2}$/i.test(raw.photo)?raw.photo:''};}
function profile(){return cleanProfile(read(pr,{}));}
function saveProfile(v){put(pr,JSON.stringify(cleanProfile({...v,since:profile().since||new Date().toISOString().slice(0,10)})));}
if(mq.addEventListener)mq.addEventListener('change',apply);else mq.addListener(apply);apply();
globalThis.tadPrefs=Object.freeze({get:k=>prefs[k],set,clean,storage,defaults,profile,cleanProfile,saveProfile,profileKey:pr});
})();
