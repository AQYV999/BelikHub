# Landing design notes (BelikHub, Batang)

Decisions locked while running the ui-ux-pro-max, taste-skill, impeccable and Emil Kowalski passes.
Source of truth for the look is the CSS in `assets/`; this file records the rules behind it.

## Identity
- Warm beige page (`--color-biege` #fdfdf7), evergreen #124734 as the one brand colour, amber #b45309 only for a warning state (text) and #d97706 for fills.
- Type: Regola (light, book, regular, medium), self-hosted. Display max 6rem, tracking no tighter than -0.04em, body measure 65 to 75ch.
- Topographic contours (`contours.svg`, `contours-dark.svg`) are the only texture; they come from the subject (springs on a slope).
- Not used: the blue/navy palette and Libre Bodoni the search suggested, purple or pink gradients, glass as decoration.

## Structure
- Rhythm of full-bleed bands: dark statement band, soft bands for the elevation profile and app screens, dark access band, dark closing band, deeper footer.
- No kicker or eyebrow above headings. Headings carry their own weight.
- Roles are a ruled list, not a grid of equal cards. No caption under any image or phone screen.
- Facts come from the product only (5 springs, Rp 15.000, 70/30, Rp 25.000). No invented statistics, quotes or customers. The FAQ says the app is a demo with sample data.

## Motion
- Hero enters once on load. Two moments inside their own sections: step rules draw, slope line draws. Nothing else moves because the page scrolled.
- Ease-out curve `cubic-bezier(0.23, 1, 0.32, 1)`, no ease-in, no `transition: all`.
- Hover effects only under `(hover: hover) and (pointer: fine)`; pressable controls scale to 0.97 on `:active`.
- Reduced motion: fade instead of move; the hero slider stops autoplaying and stops for good once the visitor steers it.

## Known, accepted
- Detector flags `cramped-padding` on the phone windows (they clip a picture of a screen) and `cream-palette` (the beige is the brand).
- Slide captions sit on a dark translucent pill; the detector cannot composite that over the photo.
