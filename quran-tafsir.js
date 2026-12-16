'use strict';
(()=>{
function init(){
 const m=globalThis.tadTafsir, ui=globalThis.tadQuranUI;
 if(!m||m.version!=='1.0.1'||typeof m.get!=='function'||!ui)return;
 const d=by('qr-tafsir'), ref=by('qr-tafsir-ref'), text=by('qr-tafsir-text'), foot=by('qr-tafsir-footnotes'), credit=by('qr-tafsir-credit'), b=by('qr-verse-tafsir');
 credit.onclick=()=>d.close();
 function applyTafsir(){b.hidden=globalThis.tadPrefs?.get('tafsir')===false;}
 applyTafsir();addEventListener('tadabbur:settings',applyTafsir);b.onclick=()=>{
   const v=ui.chosen();if(!v)return;
   const row=m.get(v.surah,v.aya,v.id);ref.textContent=`سورة ${v.name} · الآية ${nf.format(v.aya)}`;
   text.textContent=row?.text??'التفسير غير متاح لهذه الآية.';
   foot.textContent=row?.footnotes||'';foot.hidden=!foot.textContent;
   ui.closeVerse();d.showModal();
 };
}
if(globalThis.tadTafsir)init();else addEventListener("tadabbur:tafsir-ready",init,{once:true});
})();
