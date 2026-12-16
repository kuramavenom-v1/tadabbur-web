'use strict';
(()=>{
 let started=false, loadAudio=null;
 async function verified(path,sha,signal){
   const r=await fetch(path,{signal});if(!r.ok)throw Error('reader content file unavailable');
   const bytes=await r.arrayBuffer();const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
   if(digest!==sha)throw Error('reader content hash mismatch');
   return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 }
 const provider={name:'MP3Quran',href:'https://mp3quran.net/eng/privacy'};
 const roster=globalThis.tadVerifiedReciters||[];
 const bundled=new Map();
 function num(n){return String(n).padStart(3,'0');}
 const partOneCodes=new Set(['muhammad-minshawi/r1','abdulbasit-abdulsamad/r3','mishary-alafasy/r1','yasser-dosari/r1']);
 let estimated=null;
 async function durationAudit(signal){
   if(estimated)return estimated;
   const audit=await verified('media-recitation-duration-index.json','a77278edf3fa23b21c8683a5683363cfa0e5d1596797e8cc9dae19f0a58e5d88',signal);
   if(audit.schema!==1||audit.evidence.length!==456)throw Error('invalid duration audit');
   const map=new Map();for(const line of audit.evidence){const key=line.code+':'+line.surah;if(map.has(key)||!partOneCodes.has(line.code)||line.format!=='mp3'||!Number.isFinite(line.decodedMs)||audit.decodedDurations[line.code]?.[line.surah]!==line.decodedMs)throw Error('invalid duration estimate');map.set(key,line);}
   estimated=map;return estimated;
 }
 async function makeRecording(entry,signal,audit){
   const m=await verified('media-'+entry.file,entry.sha,signal);
   if(m.schema!==1||m.catalogueVersion!==53||m.tracks.length!==114||m.verseCount!==6236||m.recordingUrl!==entry.recordingUrl||m.reciter!==entry.name||m.style!==entry.style||Boolean(m.requiresMeasuredMediaDuration)!==entry.measured||m.riwaya!=='hafs_an_asim'||m.counting!=='kufi')throw Error('unrecognized recitation');
   const checkedDurations=partOneCodes.has(m.recordingId)?await audit:null;
   const tracks=m.tracks.map((t,i)=>{
      if(t.surah!==i+1||t.url!==entry.base+num(i+1)+'.mp3'||!Array.isArray(t.cues))throw Error('unrecognized stream');
      const last=t.cues[t.cues.length-1][2];const probe=checkedDurations?.get(m.recordingId+':'+t.surah);
      if(checkedDurations&&(!probe||probe.url!==t.url||probe.lastCue!==last||probe.decodedMs<last-550))throw Error('timing audit did not match media');
      if(entry.measured&&(!Number.isFinite(t.decodedDurationEstimateMs)||t.decodedDurationEstimateMs<last-550))throw Error('missing measured duration');
      const rows=t.cues.map(([ayah,start,end])=>[ayah,start/1000,end/1000]);return {url:t.url,rows,catalogueSeconds:Number.isFinite(t.durationCatalogueMs)?t.durationCatalogueMs/1000:NaN,sampledSeconds:(probe?.decodedMs??(entry.measured?t.decodedDurationEstimateMs:t.sampledDurationMs))/1000};
   });
   return Object.freeze({id:entry.id,name:entry.name,edition:entry.edition,source:provider,track:s=>tracks[s-1]});
 }
 function recitation(){
   if(loadAudio)return loadAudio;
   if(!roster.length)return Promise.reject(Error('no configured recitation records'));
   if(bundled.size===roster.length)return Promise.resolve(globalThis.tadRecitation);
   const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),7000);
   const audit=durationAudit(controller.signal);void audit.catch(()=>{});
   loadAudio=Promise.allSettled(roster.filter(e=>!bundled.has(e.id)).map(async e=>{bundled.set(e.id,await makeRecording(e,controller.signal,audit));})).then(()=>{
     const choices=Object.freeze(roster.map(e=>bundled.get(e.id)).filter(Boolean));
     if(!choices.length)throw Error('no verified audio records');
     globalThis.tadRecitation=Object.freeze({choices,track:s=>(bundled.get('hussary')||choices[0]).track(s),find:id=>bundled.get(id),incomplete:choices.length<roster.length});return globalThis.tadRecitation;
   }).finally(()=>{clearTimeout(timer);loadAudio=null;});return loadAudio;
 }
 globalThis.tadLoadRecitation=recitation;
 function start(){if(started)return;started=true;
   void recitation().catch(e=>console.warn(e.message));
   void verified('media-tafsir-al-muyassar-quranenc-1.0.1.json','334a45d331d159603579775b7b790da1895e11f758b1e3d75d55e2d8738dc1c5').then(m=>{
     if(m.schema!==1||m.edition.version!=='1.0.1'||m.bySurah.length!==114||m.verseCount!==6236)throw Error('unrecognized commentary edition');
     globalThis.tadTafsir=Object.freeze({version:m.edition.version,source:m.edition.sourceUrl,get:(surah,aya,id)=>{
       const row=m.bySurah[surah-1]?.[aya-1];return row?.aya===aya&&row.verse===id?row:null;
     }});dispatchEvent(new Event('tadabbur:tafsir-ready'));
   }).catch(e=>console.warn(e.message));
 }
 addEventListener('tadabbur:view',e=>{if(e.detail.id==='mushaf')start();});
 if(document.body.dataset.view==='mushaf')start();
})();
