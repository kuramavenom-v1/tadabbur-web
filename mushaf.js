/*
 * Tadabbur unified Mushaf reader contract (v0.3, Android + source task reconciled).
 *
 * The reader (reader.js, globalThis.tadabburReader) is fail-closed: no page, no
 * substitute glyph, no generic font and no external WebView until a verified
 * adapter attaches here. The production adapter code lives in adapter.js
 * (globalThis.tadAdapter, bundled verbatim from the source task's modules).
 *
 * Boot: the adapter attaches ONLY when an owner-approved runtime configuration
 * (globalThis.tadRuntimeConfig) supplies the pinned host public JWK, the
 * platform proof hooks (isTrustedBuild, approveBismillahFont, pageProof,
 * isConfirmedOffline) and optionally storage. Without it, nothing attaches and
 * the reader stays visibly unavailable. No provider API calls, no external
 * font loading, no scripture in this file.
 *
 * Adapter contract (see adapter.js): manifest{schema:1, provider:'Quran Foundation',
 * mushafId:19, riwaya:'Hafs an Asim', pageCount:604, verseCount:6236, revision,
 * lastVerifiedAt}, async readPage(n) (source-ordered lines, 8 on pp.1-2, 15
 * otherwise), async loadVerifiedPageFont(n) (per-page QCF V4 COLRv1 FontFace,
 * family exactly `TadQCF_${n}`), async renderedProof(n,font). Bismillah lines
 * display only in the verified TadQF_Bismillah FontFace, either via
 * adapter.loadVerifiedBismillahFont() or pre-loaded and approved by the adapter
 * at attach time; never the page font, never a handwritten string.
 *
 * Storage planning: full page-font set ~49 MiB; keep room for active + staged
 * copies plus page data (adapter checks navigator.storage.estimate before
 * install). No final app-size claims from the APK alone: corpus arrives by
 * sync, never bundled.
 */
globalThis.tadMushaf = globalThis.tadMushaf || { status: 'unavailable', error: null, manifest: null };
(async () => {
  try {
    const cfg = globalThis.tadRuntimeConfig;
    if (!cfg || !cfg.pinnedJwk || !cfg.platform) return; // gates closed until owner runtime config exists
    const storage = cfg.storage || await globalThis.tadAdapter.openPrivateCache({ expectedOrigin: location.origin });
    const adapter = await globalThis.tadAdapter.adapterFromLocal({ storage, pinnedJwk: cfg.pinnedJwk, platform: cfg.platform });
    if (adapter && globalThis.tadabburReader.attach(adapter)) {
      globalThis.tadMushaf = { status: 'ready', error: null, manifest: adapter.manifest };
    }
  } catch (e) {
    globalThis.tadMushaf = { status: 'unavailable', error: String((e && e.message) || e), manifest: null };
  }
})();
