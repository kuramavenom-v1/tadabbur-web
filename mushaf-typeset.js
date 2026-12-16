/*
 * Tadabbur typeset pack bridge (v0.2).
 * Exposes the verified bundled Tanzil pack (globalThis.TadabburTanzilPack,
 * tadabbur-tanzil-pack.js) under the app's tadTypeset contract. The renderer
 * never adds a bismillah, displays per-surah aya in verse circles, keeps the
 * canonical verse id for identity only, and treats line breaks as
 * presentation. External font URLs are rejected; the bundled font bytes are
 * hash-verified against the pack pin before display.
 */
globalThis.tadTypeset = (() => {
  const p = globalThis.TadabburTanzilPack;
  if (!p || p.status !== 'ready' || typeof p.getPage !== 'function') {
    return { status: 'unavailable', edition: null, editionCredit: null, editionCreditUrl: null,
             revision: null, pageCount: 604, fontFamily: null, fontUrl: null, fontSha256: null, getPage: null };
  }
  return {
    status: 'ready', edition: p.edition, editionCredit: p.editionCredit,
    editionCreditUrl: p.editionCreditUrl || null, revision: p.revision, pageCount: p.pageCount,
    fontFamily: p.fontFamily, fontUrl: p.fontUrl.replace(/^typeset\//, 'typeset-'), fontSha256: p.fontSha256 || null,
    getPage: n => p.getPage(n)
  };
})();
