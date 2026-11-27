# Vimaksh Pixel Lab

A local design tool for the website's 2D graphic elements: the **heat gradient** and the **crisp pixel squares**.

    npm install
    npm run dev        # http://localhost:5180

## Two modes

**Pixel & gradient**: make footer bands, section edges, pixel fields, dissolves and posters.
- Fill: the site's Heat Field gradient (every colour editable), a linear gradient, a solid colour, or none.
- Gradient style: smooth (as on the site), pixelated squares, or pixelated and dithered to a brand palette.
- Pixel edge: pixelate nothing, the top, bottom, both, left, right, all four edges, a radial dissolve, or the whole area.
- Pixel squares: coloured squares rising from an edge (like the blue stat fields and the service-card grounds).

**Image → pixels**: drop, paste or upload any image and get pixel art in the Vimaksh style. Choose a brand palette or
let it pick colours from the image, plus Bayer or Floyd–Steinberg dithering, background removal, outline and the
site's pixel band.

**Icons**: a 27-icon pixel set (12 × 12 squares, one-square stroke) in the Vimaksh identity: home, chart, user,
heart, search, lock, shield, calendar, database, mail, circle, clock, file, folder, copy, cloud, check, close, focus,
grid, arrow, the "> <" mark, chat, play, download, bell and wave. Recolour with brand swatches, make the stroke bold,
fill the inside (solid or dithered), add a pixel shadow, or draw on any icon square by square. **New** and
**Duplicate** make your own icons. Export one icon or the whole set as PNG/SVG, or every icon as an SVG sprite for the
site (`<svg><use href="#vx-home"/></svg>`). Presets here only change the style, so your drawings are kept.

**Hero scene**: the work.vimaksh.in hero as an editable graphic, for social banners and posters: the flowing field
of `> <` chevrons, the Vimaksh mark built from the same squares (it assembles pixel by pixel), the paper, pattern and
grain, and an optional label and headline (`<` and `>` turn red). The preview animates: **Pause** freezes the frame
(exports use it) and **Rebuild mark** replays the assembly. Presets for the website hero (light and dark), LinkedIn
profile and company page, X header, a 9:16 story, pattern only and mark only. Exports PNG/JPG/WebP at 1×–4× and a
**video** (WebM, starting with the mark building). Big designs record a little smaller (up to about 2.6 megapixels),
because the browser's recorder can't keep up beyond that and would write an empty file. The engine
(`src/engine/hero.js`), controls (`src/hero-schema.js`) and presets (`src/hero-presets.js`) come from
`hero-scene-kit`; at frame 12 the "Website hero (site, light)" preset is pixel-identical to the kit's own render.

All modes have presets (the "(site)" ones reproduce graphics on the website today, with the same seeds), your own
saved presets, **12 variations** at a click, undo/redo (Ctrl+Z / Ctrl+Shift+Z), and everything is kept in the browser.

## Export
- **PNG 1× / 2× / 4×**: always crisp; every square stays sharp.
- **SVG**: squares as merged vector paths. For a smooth gradient, the gradient itself is embedded as an image.
- **JSON**: the settings, to share or re-import.
- **Website code** (Pixel & gradient mode): a self-contained JS module with the same engine. Put a `<canvas>` on the
  page and call `mountGraphic(canvas)`. It fills whatever size CSS gives it and redraws on resize, with the square
  size fixed (like the site's footer).

## Files
- `src/engine/core.js`: the site's hash, Bayer matrix and edge formula, plus the brand palettes (from `site-v7`).
- `src/engine/field.js`: the gradient / pixel generator. This is also the code shipped in "Website code".
- `src/engine/image.js`: image to pixel art (sampling, k-means palette, dithering, clean-up, band).
- `src/schema.js`: every control and its default. `src/presets.js`: built-in presets.
- `src/main.js`: the app (panels, preview, variations, image upload). `src/export.js`: exports.

Sample images in `public/samples/`: the team photos are from Wikimedia Commons (CC BY-SA 4.0, see `credits.json`).
