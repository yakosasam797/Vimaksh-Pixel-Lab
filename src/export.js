// Exports: crisp PNG at 1×/2×/4×, SVG (merged runs of squares), settings JSON, and a drop-in JS module for the site.
import coreSrc from './engine/core.js?raw';
import fieldSrc from './engine/field.js?raw';
import { renderField } from './engine/field.js';
import { renderImage } from './engine/image.js';
import { renderIcon, renderSheet, spriteSVG } from './engine/icons.js';
const renderIcons = (S, scale) => (S.view === 'sheet' ? renderSheet(S, scale) : renderIcon(S, S.icon, scale));

export const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
export function download(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const slug = s => (s || 'graphic').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'graphic';

/** PNG, JPG or WebP at 1×–4×. JPG has no transparency, so a clear background becomes the design's background
 *  colour (or white). */
export function exportRaster(mode, S, img, scale, name, fmt = 'png') {
  const r = mode === 'field' ? renderField(S, scale) : mode === 'icons' ? renderIcons(S, scale) : renderImage(img, S, scale);
  const what = mode === 'icons' ? (S.view === 'sheet' ? 'icon-set' : 'icon-' + S.icon) : name;
  let c = r.canvas;
  if (fmt === 'jpg') {
    c = Object.assign(document.createElement('canvas'), { width: r.canvas.width, height: r.canvas.height });
    const x = c.getContext('2d'); x.fillStyle = (!S.transparent && (S.ground || S.bg)) || '#ffffff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(r.canvas, 0, 0);
  }
  const type = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' }[fmt];
  c.toBlob(b => download(b, `vimaksh-${slug(what)}-${r.W}x${r.H}.${fmt}`), type, .95);
}
export const exportPNG = (mode, S, img, scale, name) => exportRaster(mode, S, img, scale, name, 'png');

/** Rows of same-coloured cells merged into single rects, grouped by colour: small, exact SVG. */
function cellRects(cells, cw, ch, cell) {
  const by = new Map();
  for (let y = 0; y < ch; y++) { let x = 0; while (x < cw) { const c = cells[y * cw + x]; if (!c) { x++; continue; } let e = x + 1; while (e < cw && cells[y * cw + e] === c) e++; if (!by.has(c)) by.set(c, []); by.get(c).push(`M${x * cell} ${y * cell}h${(e - x) * cell}v${cell}h-${(e - x) * cell}z`); x = e; } }
  return [...by].map(([c, d]) => `<path fill="${c}" d="${d.join('')}"/>`).join('\n');
}

export function exportSVG(mode, S, img, name) {
  let svg;
  if (mode === 'icons') {
    const r = renderIcons(S, 1), what = S.view === 'sheet' ? 'icon-set' : 'icon-' + S.icon;
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${r.W}" height="${r.H}" viewBox="0 0 ${r.W} ${r.H}" shape-rendering="crispEdges">\n${cellRects(r.cells, r.gw, r.gh, r.cell)}\n</svg>`;
    return download(new Blob([svg], { type: 'image/svg+xml' }), `vimaksh-${slug(what)}.svg`);
  }
  if (mode === 'image') {
    const r = renderImage(img, S, 1);
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${r.W}" height="${r.H}" viewBox="0 0 ${r.W} ${r.H}" shape-rendering="crispEdges">\n${cellRects(r.cells, r.gw, r.gh, r.cell)}\n</svg>`;
  } else {
    const r = renderField(S, 1), parts = [];
    if (!S.transparent) parts.push(`<rect width="${r.W}" height="${r.H}" fill="${S.ground}"/>`);
    if (r.fillCanvas) {
      let defs = '', maskAttr = '';
      if (r.mask) {
        const m = Array.from(r.mask, v => (v ? '#fff' : null));
        defs = `<defs><mask id="edge" maskUnits="userSpaceOnUse" x="0" y="0" width="${r.W}" height="${r.H}">${cellRects(m, r.cw, r.ch, r.cell)}</mask></defs>`;
        maskAttr = ' mask="url(#edge)"';
      }
      parts.push(defs);
      if (S.fill === 'solid') parts.push(`<rect width="${r.W}" height="${r.H}" fill="${S.solid}"${maskAttr}/>`);
      else parts.push(`<image width="${r.W}" height="${r.H}" href="${r.fillCanvas.toDataURL('image/png')}"${maskAttr}/>`);   // gradient + grain kept as an image
    }
    if (r.pixels) parts.push(cellRects(r.pixels, r.cw, r.ch, r.cell));
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${r.W}" height="${r.H}" viewBox="0 0 ${r.W} ${r.H}" shape-rendering="crispEdges">\n${parts.join('\n')}\n</svg>`;
  }
  download(new Blob([svg], { type: 'image/svg+xml' }), `vimaksh-${slug(name)}.svg`);
}

/** Every icon as an SVG <symbol> in one file: put it in the page, then <svg><use href="#vx-home"/></svg>. */
export function exportSprite(S) { download(new Blob([spriteSVG(S)], { type: 'image/svg+xml' }), 'vimaksh-icons-sprite.svg'); }

export function exportJSON(mode, S, name) {
  download(new Blob([JSON.stringify({ app: 'vimaksh-pixel-lab', mode, name, settings: S }, null, 2)], { type: 'application/json' }), `vimaksh-${slug(name)}.json`);
}

/** A self-contained ES module: the same engine as this app plus these settings. Redraws itself on resize. */
export function exportCode(S, name) {
  const strip = s => s.replace(/^import .*$/gm, '');
  const js = `// Vimaksh graphic: "${name}". Made with Vimaksh Pixel Lab, ${new Date().toISOString().slice(0, 10)}.
// Self-contained: no dependencies. It fills the canvas at whatever size CSS gives it, and redraws on resize,
// keeping the square size fixed (like the site's footer edge).
//
// Usage:
//   <canvas class="vx-graphic" style="display:block;width:100%;height:${S.height}px"></canvas>
//   <script type="module">
//     import { mountGraphic } from './vimaksh-${slug(name)}.js';
//     mountGraphic(document.querySelector('.vx-graphic'));
//   </script>

${strip(coreSrc)}
${strip(fieldSrc)}
export const SETTINGS = ${JSON.stringify(S, null, 2)};

export function mountGraphic(canvas, settings = SETTINGS) {
  let raf = 0, last = '';
  const draw = () => { const k = canvas.clientWidth + 'x' + canvas.clientHeight; if (k === last) return; last = k; drawGraphic(canvas, settings); };
  draw();
  new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }).observe(canvas);
}
`;
  download(new Blob([js], { type: 'text/javascript' }), `vimaksh-${slug(name)}.js`);
}
