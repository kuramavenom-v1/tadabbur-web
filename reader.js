'use strict';
// Developer fixture-free reader. No provider API calls, external font loading, or religious fallback.
(() => {
  const integer = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  const kind = new Set(['words','center','surah_name','bismillah']);
  const ready = document.getElementById('reader-ready');
  const status = document.getElementById('reader-state');
  const pageEl = document.getElementById('reader-page');
  let source = null, renderSequence = 0, bismillahFont = null;
  const cache = new Map();
  function matchesManifest(m) {
    return m && m.schema === 1 && m.provider === 'Quran Foundation' && m.mushafId===19 &&
      m.riwaya==='Hafs an Asim' && m.pageCount===604 && m.verseCount===6236 &&
      typeof m.revision==='string' && /^[a-zA-Z0-9._-]{1,64}$/.test(m.revision) &&
      typeof m.lastVerifiedAt==='string' && Number.isFinite(Date.parse(m.lastVerifiedAt));
  }
  function checkPage(pack, n, manifest) {
    if (!pack || pack.revision!==manifest.revision || pack.page!==n || pack.mushafId!==19 ||
      !Array.isArray(pack.lines) || pack.lines.length!==(n<=2?8:15)) throw Error('bad_page_layout');
    for (const [i,line] of pack.lines.entries()) {
      if (!line || line.number!==i+1 || !kind.has(line.type)) throw Error('bad_line');
      if (line.type==='surah_name' || line.type==='bismillah') {
        if (!integer(line.chapter,1,114) || (line.type==='bismillah' && [1,9].includes(line.chapter)) || !safeLine(line.text)) throw Error('bad_heading');
      } else if (!Array.isArray(line.words) || !line.words.length || line.words.length>48 ||
        line.words.some(w=>!w || !safeLine(w.glyph) || !integer(w.verse,1,6236) || !['word','end'].includes(w.type))) throw Error('bad_words');
    }
    return pack;
  }
  function safeLine(s) {
    return typeof s==='string' && s.length>0 && s.length<160 && !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>]/u.test(s);
  }
  function state(title,text) {
    const h=document.createElement('h3');h.textContent=title;
    const p=document.createElement('p');p.textContent=text;status.replaceChildren(h,p);status.hidden=false;
  }
  function makePage(pack) {
    const sheet=document.createElement('article');sheet.lang='ar';sheet.dir='rtl';sheet.className='mushaf-sheet';sheet.setAttribute('aria-label',`صفحة ${new Intl.NumberFormat('ar-EG').format(pack.page)}`);
    for (const row of pack.lines) {
      const line=document.createElement('div');line.className=`mushaf-line mushaf-${row.type}`;
      if (row.type==='surah_name'||row.type==='bismillah') line.textContent=row.text;
      else for (const w of row.words) {
        const span=document.createElement('span');span.className='mushaf-glyph';span.textContent=w.glyph;
        if(typeof w.accessibleText==='string'&&safeLine(w.accessibleText))span.setAttribute('aria-label',w.accessibleText);
        line.append(span);
      }
      sheet.append(line);
    }
    return sheet;
  }
  async function show(n) {
    if (!source || !integer(n,1,604)) return false;
    const seq=++renderSequence, selected=source;
    pageEl.replaceChildren(); pageEl.setAttribute('aria-busy','true');
    state('لحظة واحدة','بنجهّز صفحة المصحف.');
    try {
      const old=cache.get(n);
      const pack=old?.pack ?? checkPage(await selected.readPage(n),n,selected.manifest);
      const font=old?.font ?? await selected.loadVerifiedPageFont(n);
      if (pack.lines.some(l=>l.type==='bismillah') && !bismillahFont) {
        if (typeof selected.loadVerifiedBismillahFont==='function') {
          const bf=await selected.loadVerifiedBismillahFont();
          if (!(bf instanceof FontFace) || bf.status!=='loaded' || bf.family!=='TadQF_Bismillah') throw Error('unverified_bismillah_font');
          document.fonts.add(bf); bismillahFont=bf;
        } else if (document.fonts.check('1em TadQF_Bismillah','بسم')) {
          bismillahFont={family:'TadQF_Bismillah'}; // pre-loaded and approved by the adapter at attach time
        } else throw Error('unverified_bismillah_font');
      }
      // An adapter supplies a loaded, separately verified QCF V4 color FontFace. No generic glyph fallback.
      if (!(font instanceof FontFace) || font.status!=='loaded' || !/^TadQCF_[0-9]{1,3}$/.test(font.family) || font.family!==`TadQCF_${n}`) throw Error('unverified_color_font');
      if (seq!==renderSequence || selected!==source) return false;
      if(typeof selected.renderedProof!=='function'||!await selected.renderedProof(n,font)) throw Error('unverified_renderer');
      if (seq!==renderSequence || selected!==source) return false;
      const sheet=makePage(pack);sheet.style.setProperty('--mushaf-page-font',font.family);if(bismillahFont)sheet.style.setProperty('--mushaf-bismillah-font',bismillahFont.family);document.fonts.add(font);
      cache.set(n,{pack,font});if(cache.size>4){const k=cache.keys().next().value;const item=cache.get(k);document.fonts.delete(item.font);cache.delete(k);}
      pageEl.replaceChildren(sheet);status.hidden=true;return true;
    } catch {
      if(seq===renderSequence&&selected===source) state('الصفحة مش متاحة','الصفحة ما اتعرضتش لأن التحقق منها أو تحميل الخط ما كملش. جرّب تاني بعد المزامنة.');
      return false;
    } finally {if(seq===renderSequence)pageEl.setAttribute('aria-busy','false');}
  }
  function attach(adapter) {
    if (!adapter || !matchesManifest(adapter.manifest) || typeof adapter.readPage!=='function' || typeof adapter.loadVerifiedPageFont!=='function' || typeof adapter.renderedProof!=='function' || (typeof adapter.loadVerifiedBismillahFont!=='function' && !document.fonts.check('1em TadQF_Bismillah','بسم'))) return false;
    for(const x of cache.values())document.fonts.delete(x.font);
    cache.clear();if(bismillahFont){document.fonts.delete(bismillahFont);bismillahFont=null;}++renderSequence;source=adapter;ready.hidden=false;window.dispatchEvent(new Event('tadabbur:readerAvailable'));return true;
  }
  function detach() {
    ++renderSequence;source=null;for(const x of cache.values())document.fonts.delete(x.font);cache.clear();if(bismillahFont){document.fonts.delete(bismillahFont);bismillahFont=null;}pageEl.replaceChildren();pageEl.setAttribute('aria-busy','false');ready.hidden=true;
    state('المصحف غير متاح حاليًا','المحتوى المعتمد غير متاح على الجهاز. مفيش نص بديل أو صفحات غير مراجَعة.');
  }
  globalThis.tadabburReader=Object.freeze({attach,detach,show,hasSource:()=>Boolean(source)});
})();
