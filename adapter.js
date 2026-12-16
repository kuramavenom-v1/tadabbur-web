'use strict';
// Bundled verbatim from the source task's adapter-prep modules (mushaf-adapter.mjs + private-cache.mjs).
// Only export keywords stripped and each module wrapped in a block; no content changes.
globalThis.tadAdapter=(()=>{const M={};
{
// Tadabbur production adapter, gated until owner runtime config, verified source and device proof exist.
// No URLs, credentials, networking defaults, saved font bodies or Quran content in this module.
const COUNT=604, VERSES=6236, WEEK=7*24*60*60*1000;
const textDecoder=new TextDecoder('utf-8',{fatal:true});
const sha=/^[a-f0-9]{64}$/;
const byName=/^[a-zA-Z0-9._-]{1,64}$/;
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const must=(ok,why)=>{if(!ok)throw Error(why);};
function bin(v){return v instanceof Uint8Array?v:new Uint8Array(v);}
function utf(v){return textDecoder.decode(bin(v));}
function pos(n,min,max){return Number.isInteger(n)&&n>=min&&n<=max;}
function safe(t){return typeof t==='string'&&t.length>0&&t.length<160&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>]/u.test(t);}
function validAsset(a,cap){return a&&sha.test(a.sha256)&&pos(a.bytes,1,cap);}
async function digest(data){return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bin(data))));}
function b64u(s){must(typeof s==='string'&&/^[a-zA-Z0-9_-]+$/.test(s),'bad_signature_encoding');return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));}

async function verifyManifest(envelope,pinnedJwk){
  must(envelope&&typeof envelope.payload==='string'&&envelope.payload.length<=400000,'invalid_envelope');
  const key=await crypto.subtle.importKey('jwk',pinnedJwk,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  const payload=new TextEncoder().encode(envelope.payload);
  const signature=b64u(envelope.signature);must(signature.length===64,'bad_signature_length');
  must(await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,signature,payload),'untrusted_manifest');
  const m=JSON.parse(envelope.payload);
  must(m.schema===1&&m.provider==='Quran Foundation'&&m.mushafId===19&&m.riwaya==='Hafs an Asim'&&m.pageCount===COUNT&&m.verseCount===VERSES&&typeof m.revision==='string'&&byName.test(m.revision),'wrong_edition');
  const t=Date.parse(m.lastVerifiedAt);must(Number.isFinite(t)&&t<=Date.now()+300000,'invalid_source_timestamp');
  must(m.mode==='revision'||m.mode==='withdrawn','unknown_release_mode');
  if(m.mode==='withdrawn')return m;
  must(Array.isArray(m.pages)&&m.pages.length===COUNT&&validAsset(m.bismillah,2500000)&&validAsset(m.bismillahFont,500000),'incomplete_revision');
  must(m.pages.every((p,i)=>p.n===i+1&&validAsset(p.page,1000000)&&validAsset(p.font,400000)&&Array.isArray(p.probes)&&p.probes.length>0&&p.probes.length<=6&&p.probes.every(safe)),'invalid_page_manifest');
  return m;
}
function assets(m){return [...m.pages.flatMap(p=>[p.page,p.font]),m.bismillah,m.bismillahFont];}
async function readVerified(asset,read){
  const data=await read(asset.sha256);must(data instanceof ArrayBuffer||data instanceof Uint8Array,'asset_missing');
  const v=bin(data);must(v.byteLength===asset.bytes&&await digest(v)===asset.sha256,'asset_integrity_failure');return v;
}
function checkedBismillah(v){
  const f=JSON.parse(utf(v));must(f.verseKey==='1:1'&&safe(f.text)&&f.endMarkerIncluded===false,'unverified_bismillah');return f.text;
}
function hydratePage(data,m,n,bismillah){
  const p=JSON.parse(utf(data));
  must(p.page===n&&p.revision===m.revision&&p.mushafId===19&&pos(p.firstVerse,1,VERSES)&&pos(p.lastVerse,p.firstVerse,VERSES)&&pos(p.startChapter,1,114)&&pos(p.startJuz,1,30)&&pos(p.endJuz,p.startJuz,30),'page_mismatch');
  must(Array.isArray(p.lines)&&p.lines.length===(n<=2?8:15),'bad_line_count');
  for(const [i,l] of p.lines.entries()){
    must(l.number===i+1,'unordered_lines');
    if(l.type==='bismillah'){
      must(l.approvedAssetRequired===true&&pos(l.chapter,2,114)&&l.chapter!==9,'invalid_bismillah_slot');
      l.text=bismillah;
    } else if(l.type==='surah_name'){
      must(pos(l.chapter,1,114)&&safe(l.text),'invalid_surah_heading');
    } else {
      must(['words','center'].includes(l.type)&&Array.isArray(l.words)&&l.words.length>0&&l.words.length<=48&&l.words.every(w=>safe(w.glyph)&&pos(w.verse,p.firstVerse,p.lastVerse)&&pos(w.wordId,1,500000)&&['word','end'].includes(w.type)),'invalid_verse_line');
    }
  }
  return p;
}
async function installRevision(envelope,{storage,transport,pinnedJwk,platform}){
  // transport is an approved, app-specific updater supplied by the owner. It is never a public raw API proxy.
  const m=await verifyManifest(envelope,pinnedJwk);
  const prior=await storage.current();
  const old=prior?await verifyManifest(prior,pinnedJwk):null;
  must(!old||Date.parse(m.lastVerifiedAt)>Date.parse(old.lastVerifiedAt)||(m.lastVerifiedAt===old.lastVerifiedAt&&m.revision===old.revision&&m.mode===old.mode),'rollback_manifest');
  if(m.mode==='withdrawn'){await storage.withdraw(envelope,prior);return {status:'unavailable'};}
  must(Date.now()-Date.parse(m.lastVerifiedAt)<=WEEK,'stale_online_manifest');
  must(await platform.isTrustedBuild(m),'device_not_vetted');
  const missing=[]; const all=new Map(assets(m).map(x=>[x.sha256,x]));
  for(const a of all.values()) if(!await storage.has(a.sha256))missing.push(a);
  must(await storage.hasSpace(missing.reduce((x,a)=>x+a.bytes,0)),'insufficient_local_space');
  // Keep memory bounded. Content-addressed entries are immutable and shared by unchanged revisions.
  for(const a of missing){const data=await readVerified(a,d=>transport.readAsset(d));await storage.put(a.sha256,data);}
  const bismillah=checkedBismillah(await readVerified(m.bismillah,d=>storage.read(d)));
  let edge=0; const verseIds=new Set(); const ends=new Set();
  for(const e of m.pages){
    const p=hydratePage(await readVerified(e.page,d=>storage.read(d)),m,e.n,bismillah);
    must(p.firstVerse===edge||p.firstVerse===edge+1,'verse_boundary_gap');edge=p.lastVerse;
    for(const l of p.lines)if(l.words)for(const w of l.words){
      verseIds.add(w.verse);if(w.type==='end'){must(!ends.has(w.verse),'duplicated_verse_marker');ends.add(w.verse);}
    }
    // Verify each font's bytes even when already cached, not just path presence.
    const font=await readVerified(e.font,d=>storage.read(d));must(utf(font.slice(0,4))==='wOF2','not_woff2');
  }
  must(edge===VERSES&&verseIds.size===VERSES&&ends.size===VERSES,'incomplete_verse_set');
  const bfont=await readVerified(m.bismillahFont,d=>storage.read(d));must(utf(bfont.slice(0,4))==='wOF2','not_woff2');
  await storage.activate(envelope,prior);return {status:'ready',revision:m.revision};
}
async function adapterFromLocal({storage,pinnedJwk,platform,documentRef=document}){
  const signed=await storage.current();if(!signed)return null;
  const m=await verifyManifest(signed,pinnedJwk);if(m.mode==='withdrawn')return null;
  if(!await platform.isTrustedBuild(m))return null;
  if(Date.now()-Date.parse(m.lastVerifiedAt)>WEEK&&!await platform.isConfirmedOffline())return null;
  const load=(ref)=>readVerified(ref,k=>storage.read(k));
  const bismillah=checkedBismillah(await load(m.bismillah));
  const bfont=await new FontFace('TadQF_Bismillah',await load(m.bismillahFont),{display:'block'}).load();
  must(bfont.status==='loaded'&&await platform.approveBismillahFont(bfont,bismillah),'bismillah_render_failed');
  documentRef.fonts.add(bfont);
  const opened=async()=>{
    const now=await storage.current();must(now&&now.payload===signed.payload&&now.signature===signed.signature,'inactive_revision');
    must(Date.now()-Date.parse(m.lastVerifiedAt)<=WEEK||await platform.isConfirmedOffline(),'stale_local_revision');
  };
  return {
    manifest:Object.fromEntries(['schema','provider','mushafId','riwaya','pageCount','verseCount','revision','lastVerifiedAt'].map(k=>[k,m[k]])),
    async readPage(n){await opened();must(pos(n,1,COUNT),'bad_page_number');return hydratePage(await load(m.pages[n-1].page),m,n,bismillah);},
    async loadVerifiedPageFont(n){await opened();must(pos(n,1,COUNT),'bad_font_number');return new FontFace(`TadQCF_${n}`,await load(m.pages[n-1].font),{display:'block'}).load();},
    async renderedProof(n,font){await opened();return !!(font?.family===`TadQCF_${n}`&&font.status==='loaded'&&await platform.pageProof({page:n,revision:m.revision,font,probes:m.pages[n-1].probes}));}
  };
}
Object.assign(M,{verifyManifest,installRevision,adapterFromLocal,hydratePage});}
{
// Option for a fixed, approved secure app-local WebView origin; prefer native sandbox cache on mobile.
// No access to network, other origins, device paths or the owner's bookmarks.
const sha=/^[a-f0-9]{64}$/;
const assert=(ok,why)=>{if(!ok)throw Error(why);};
const result=r=>new Promise((ok,bad)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error);});
const finished=tx=>new Promise((ok,bad)=>{tx.oncomplete=ok;tx.onerror=()=>bad(tx.error);tx.onabort=()=>bad(tx.error||Error('storage_transaction_aborted'));});
function same(x,y){return x?.payload===y?.payload&&x?.signature===y?.signature;}
async function openPrivateCache({expectedOrigin}){
  assert(isSecureContext&&expectedOrigin===location.origin&&location.protocol==='https:'&&typeof indexedDB!=='undefined','unsafe_cache_origin');
  const r=indexedDB.open('tadabbur-content-revisions-v1',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('metadata');r.result.createObjectStore('assets');};
  const db=await result(r);
  function key(k){assert(typeof k==='string'&&sha.test(k),'bad_asset_key');return k;}
  async function read(k){return result(db.transaction('assets').objectStore('assets').get(key(k)));}
  async function current(){return (await result(db.transaction('metadata').objectStore('metadata').get('current')))??null;}
  async function activate(m,previous,clear=false){
    const tx=db.transaction(['metadata','assets'],'readwrite');const done=finished(tx);const metadata=tx.objectStore('metadata');
    const cur=await result(metadata.get('current'));
    if(!same(cur,previous)){tx.abort();return done;}
    if(clear)tx.objectStore('assets').clear();
    metadata.put(m,'current');await done;
  }
  return {current,read,
    async has(k){return (await result(db.transaction('assets').objectStore('assets').getKey(key(k))))!==undefined;},
    async hasSpace(bytes){const q=await navigator.storage?.estimate?.();return q&&Number.isFinite(q.quota)&&Number.isFinite(q.usage)&&q.quota-q.usage>=bytes+16*1048576;},
    async put(k,v){const tx=db.transaction('assets','readwrite');const done=finished(tx);tx.objectStore('assets').put(v,key(k));await done;},
    activate:(envelope,prior)=>activate(envelope,prior),withdraw:(envelope,prior)=>activate(envelope,prior,true)
  };
}
Object.assign(M,{openPrivateCache});}
return M;})();
