/*
 * Tadabbur offline facsimile contract (v0.1).
 *
 * Offline image-only route for an authorized original 604-page facsimile
 * (e.g. the official King Fahd 1441 Hafs edition) bundled as app assets.
 * Official artwork is displayed unaltered: no recoloring, no cropping, no
 * overlays, no unverified verse markers, no search. Page browsing only.
 *
 * A build-time validated pack registers here:
 *   globalThis.tadFacsimile = {
 *     status: 'ready',
 *     edition: string,        // vetted edition name
 *     editionCredit: string,  // required source credit line
 *     revision: string,
 *     pageCount: 604,
 *     pageUrl: (n) => string  // app-origin URL of the verified page image
 *   };
 * Until an authorized pack is bundled, the stub below keeps this route off.
 */
globalThis.tadFacsimile = globalThis.tadFacsimile || {
  status: 'unavailable', edition: null, editionCredit: null, revision: null,
  pageCount: 604, pageUrl: null
};
