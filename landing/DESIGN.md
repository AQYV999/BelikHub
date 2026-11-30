# Landing design notes (BelikHub, Batang)

Decisions locked while running the ui-ux-pro-max, taste-skill, impeccable and Emil Kowalski passes.
Source of truth for the look is the CSS in `assets/`; this file records the rules behind it.

## Identity
- Deep forest teal #0e4a43 (`--color-evergreen`), water green #2c9e8a, soft mint #d6ece3, warm off-white #f8f5ee. Amber (#f0b35a on dark, #b45309 as text) only for "watch" and for money returning upstream.
- Type: Regola. Display text is the light cut, large, tracking about -0.04em; body text is the book cut.
- The visuals are drawn from the subject: contours, the hero scene, the loop ring, the journey map, the elevation chart, two videos rendered from code. No stock imagery, no glass, no decorative cards.

## Structure
- Hero plus five scenes: system, springs, governance, platform, impact. One headline, at most two short sentences and one visual per scene.
- Each concept is presented once: the 70/30 split lives only in `#governance`, the five springs only in `#springs`, the five roles only in `#platform`, the water journey only in `#system`.
- Secondary detail (the 8-step record, limits, the comparison table, FAQ, references) sits in closed panels; technical notes use "i" tooltips (hover, focus or tap; the text is also the button's aria-label).
- Rhythm: forest (hero), mint, off-white, forest (governance), off-white, mint, forest (closing).
- Facts come from the product only. Every number is labelled: sample data, working parameter, design target or pending. Built, target, simulated and pending stay apart in the Status tab.

## Motion
- The hero draws itself once. The 70/30 drops fall once when the section arrives (and on Replay). Blocks rise softly as they enter. Water keeps flowing only on the journey map and the spring map; the spring map has a visible pause button.
- Ease-out curve `cubic-bezier(0.23, 1, 0.32, 1)`, no ease-in, no `transition: all`.
- Hover effects only under `(hover: hover) and (pointer: fine)`; pressable controls scale to 0.97 on `:active`.
- Reduced motion: fade instead of move; the hero and blocks are simply there, and the loop line is drawn.

## Known, accepted
- Detector flags `cramped-padding` on the phone windows (they clip a picture of a screen) and `cream-palette` (the beige is the brand).
