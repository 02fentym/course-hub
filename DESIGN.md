# Design

Two registers that share type, indigo and gold.

## Progression map (index.html)
- Mobile-game level map: nine lands bottom to top, one road, original SVG scenery (js/art.js) and the mascot "Bit".
- Chunky 3D level buttons: gold glow = current, indigo with stars = done, grey padlock = locked. Chest ends each unit.
- Hard-edged "lip" shadows, glows and springy motion are intentional here only.
- Type: Baloo 2 (headings, numbers), Nunito (text). Tokens at the top of css/map.css.

## Lesson screen (lesson.html)
- Calm and flat: reading pane left, editor and results right; stacked below 820px.
- No game decoration. Gold = progress and primary action (Check, Continue); indigo = Run, current step, links.
- Verdicts: green pass, red fail, with a plain-language line above the real Java message.
- Code: Source Code Pro. Tokens at the top of css/lesson.css.

## Both
- Light (day) and dark (night), one shared setting. Respects reduced motion. No emoji icons.
- No raster images; all art is authored SVG.
