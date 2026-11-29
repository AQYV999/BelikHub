# Landing design notes (BelikHub, Batang)

Decisions locked while running the ui-ux-pro-max, taste-skill, impeccable and Emil Kowalski passes.
Source of truth for the look is the CSS in `assets/`; this file records the rules behind it.

## Identity
- Deep forest teal #0e4a43 (`--color-evergreen`), water green #2c9e8a, soft mint #d6ece3, warm off-white #f8f5ee. Amber (#f0b35a on dark, #b45309 as text) only for "watch" and for money returning upstream.
- Type: Regola. Display text is the light cut, large, tracking about -0.04em; body text is the book cut.
- The visuals are drawn from the subject: contours, the hero scene, the loop ring, the journey map, the elevation chart, two videos rendered from code. No stock imagery, no glass, no decorative cards.

## Structure
- Hero plus four scenes: innovation, how it works, proof, impact and team. One headline and a short line per scene, then the visual.
- Rhythm: off-white, mint, forest (proof), off-white, forest (closing). Detail that is not the point (limits, the comparison table, references, FAQ) sits in closed disclosures.
- Facts come from the product only (5 springs, Rp 15.000, 70/30, Rp 25.000, 87 and 31 tests). No invented statistics, quotes or customers. Built, target, simulated and pending stay apart in `#proof`.

## Motion
- The hero draws itself once (spring, water, the fee returning upstream). The loop ring draws once when it arrives, the slope line draws once, blocks rise softly as they enter. Nothing loops except the two labelled videos and the water on the journey map.
- Ease-out curve `cubic-bezier(0.23, 1, 0.32, 1)`, no ease-in, no `transition: all`.
- Hover effects only under `(hover: hover) and (pointer: fine)`; pressable controls scale to 0.97 on `:active`.
- Reduced motion: fade instead of move; the hero and blocks are simply there, and the loop line is drawn.

## Known, accepted
- Detector flags `cramped-padding` on the phone windows (they clip a picture of a screen) and `cream-palette` (the beige is the brand).
