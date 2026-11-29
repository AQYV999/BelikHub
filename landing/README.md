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

A hero and four scenes, each one headline, one short line and one strong visual (see `DESIGN.md`):

1. Hero: a drawn picture of a spring, the village and the fee returning upstream.
2. `#innovation`: the eight-step loop as a ring diagram, then the 70/30 fee (loop video and calculator).
3. `#journey` (How it works): the interactive water journey, then the five springs (elevation chart, telemetry, flow video).
4. `#proof`: four evidence lanes, test counts, app screens, five roles, roadmap; limits and the comparison table sit in closed `<details>`.
5. `#impact`: green belt, beneficiaries, indicators, mission, FAQ. References are in the footer.

`assets/showcase.css` and `assets/showcase.js` hold this layer (loaded last). The older stylesheets still style the parts kept from earlier versions (journey, telemetry, calculator, phones, video).

## Photographs

None. The three stock landscapes that used to be here (`images/galeri-*.webp`, originals in `images/src/`) were captioned as Tuk Bismo and Batang but are generic stock, so the page no longer uses them. Put real photographs of the springs and of field work here (with `scripts/optimize-landing-images.cjs`) before showing any photograph as the place.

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

## Videos

`videos/` holds two short loops (MP4, WebM and a WebP poster each) used in the `#gerak` section: water flowing from the five springs
(speed and thickness follow each spring's debit) and the Rp 15.000 fee splitting into ten dots, seven to the pipe and three to the green belt.
They contain no text and no sound; the labels are HTML. They are drawn from code by `scripts/render-landing-videos.cjs`
(needs `sharp` and `@ffmpeg-installer/ffmpeg`: `npm i --no-save sharp @ffmpeg-installer/ffmpeg`; `--preview` writes PNG frames to look at first).
Change a debit or a split in that script, not in a video editor, then render again. Each loop closes exactly: distance = speed x length = a whole number of spacings.
On the page the videos start only when on screen, start paused under `prefers-reduced-motion`, and each has a pause button.

## Third-party code

`board/vendor/` holds React 18.3.1, ReactDOM 18.3.1 and htm 3.1.1 (copied from unpkg at those exact versions), so no page loads script from a CDN.
The only external origin is Google Fonts, for the board and the web app.
