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

## Photographs

`images/src/*.jpg` are the originals and are never deployed. The page uses `images/*.webp`, produced by
`scripts/optimize-landing-images.cjs` (needs `sharp`: `npm i --no-save sharp`). Every `<img>` carries `width` and `height`;
the first hero slide is the only eager one (`fetchpriority="high"`), the rest load lazily.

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
