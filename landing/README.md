# Landing page (BelikHub, Batang)

Static copy of the landing deployed at https://belikhubweb.vercel.app, kept here so it is not lost.
`index.html` is the landing, `404.html` its not-found page, `board/` is the design board page, `assets/` and `images/` are its files.

The site on https://deploytovercel-nine.vercel.app is assembled from:

- `landing/*` at `/` (landing) and `/board`; run `scripts/assemble-nine.sh` to build the deploy folder
- `app/` at `/app` (web app: run `node scripts/sync-mobile-web.mjs` to rebuild it from `mobile/`)
- `vercel.json` derived from the root one by `assemble-nine.sh`: no `functions` block (no `api/` on that project), a CSP with only the origins this site loads, long caching for `/app/_expo` and `/board/vendor`, and no catch-all rewrite (unknown paths get `404.html`)

## Rules the assemble script enforces

- Landing CSS and JS get `?v=<content hash>` in the deployed HTML. Files under `/assets` are cached for a year as `immutable`, so a changed file must have a new URL.
- The assemble step stops if a page references a local file that is not in the folder.

## Structure

A hero and five scenes, each one headline, at most two short sentences and one interactive visual (see `DESIGN.md`):

1. Hero: "Protected springs. Transparent water governance." with a drawn scene and a visible prototype / sample-data label.
2. `#system` (Monitor, Govern, Restore): three pillars over the interactive water journey; the 8-step task record is a closed panel.
3. `#springs`: one schematic slope map for the five springs (height = elevation, line speed = discharge), with the detail card, spring list and indicator tooltips.
4. `#governance`: the 70/30 split as an animated picture driven by the calculator (ten drops of Rp 1,500).
5. `#platform`: five role tabs, each with real screens of the prototype (`images/app/*.webp`).
6. `#impact`: tabs for conservation, status (evidence lanes, tests), roadmap and team. Limits, the comparison table and the FAQ are closed panels; references are in the footer.

Files: `assets/showcase.css` and `explore.css` (new layer, loaded last), `showcase.js` (reveal, nav pill, links into closed panels), `explore.js` (spring map, 70/30 animation, tabs, tooltips), `journey.js` (pillars), `apple-samara.js` (spring data, calculator, nav, phone menu), plus the pruned older stylesheets.

## Prototype screens

`images/app/*.webp` are captured from the design board (`/board`, static phones) with a headless browser, so they are the real screens of the prototype, in Indonesian. To refresh them, run the board and screenshot each `.phone` element (14 screens, 411 x 888). The app text itself still says things like "telemetri langsung" and "terhubung"; the page labels the screens as prototype screens with simulated states.

## Photographs

None. The three stock landscapes that used to be here were captioned as Tuk Bismo and Batang but are generic stock, so they were removed. Put real photographs of the springs and field work here before showing any photograph as the place.

## Languages (English default, Indonesian on request)

- English is the text written in `index.html`. Every translatable element carries `data-i18n="key"` (its inner HTML) or `data-i18n-attr="attr:key;..."` (alt, aria-label, meta content).
- Indonesian is one file, `assets/i18n-id.js` (`window.BH_ID`), keyed by the same names. Text the scripts write at run time (spring details, calculator, button labels) is in the `DYN` table at the top of `assets/i18n.js`, both languages.
- `assets/i18n.js` is the switcher: EN | ID in the header and the phone menu, `?lang=id` deep link, choice kept in `localStorage`, text rewritten in place so the scroll position and navigation survive. Scripts re-render their own text on the `bh:lang` event.
- Add or change text: edit the English in `index.html`, add the same key to `i18n-id.js`, then run `node scripts/i18n-check.cjs`. `assemble-nine.sh` runs it first and stops on any missing key.
- The phone mock-ups in `#tampilan` are screenshots of the Indonesian-only app and are deliberately not translated.

## Claims policy for this page

Four kinds of statement are kept apart (see `#validation`): built and checked, design targets, simulated (sample data), pending validation.
Nothing here says the water is safe to drink, that upstream work raises spring discharge, or that BelikHub is the first of its kind.
Numbers in the text (87 backend tests, 31 mobile tests) were run on 30 November 2026; re-run `npm run test:backend` and `cd mobile && npm test` before changing them.

## Third-party code

`board/vendor/` holds React 18.3.1, ReactDOM 18.3.1 and htm 3.1.1 (copied from unpkg at those exact versions), so no page loads script from a CDN.
The only external origin is Google Fonts, for the board and the web app.
