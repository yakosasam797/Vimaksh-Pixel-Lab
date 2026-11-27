// Exports: crisp PNG at 1×/2×/4×, SVG (merged runs of squares), settings JSON, and a drop-in JS module for the site.
import coreSrc from './engine/core.js?raw';
import fieldSrc from './engine/field.js?raw';
import { renderField } from './engine/field.js';
import { renderImage } from './engine/image.js';
import { renderIcon, renderSheet, spriteSVG } from './engine/icons.js';
import { renderHero } from './engine/hero.js';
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
  const r = mode === 'field' ? renderField(S, scale) : mode === 'icons' ? renderIcons(S, scale) : mode === 'hero' ? renderHero(S, scale) : renderImage(img, S, scale);
  const what = mode === 'icons' ? (S.view === 'sheet' ? 'icon-set' : 'icon-' + S.icon) : mode === 'hero' ? 'hero-' + name : name;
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


// ----- Hero scene video ---------------------------------------------------------------------------------------------
// WebM at 30 fps, starting with the mark building (recorder from hero-scene-kit/editor.js). The browser's recorder
// works in real time, and at large sizes it can't keep up and writes an empty file, so the size is capped at
// VIDEO_MAX_PX, and an empty result is retried once smaller.
export const VIDEO_MAX_PX = 2.6e6;
/** The scale a video will actually record at: S.videoScale, or less for big designs. */
export const videoScaleFor = S => Math.min(S.videoScale || 2, Math.sqrt(VIDEO_MAX_PX / (S.width * S.height)));

function recordOnce(S, k, startTime, onProgress) {
  return new Promise((resolve, reject) => {
    const even = v => Math.max(2, Math.round(v / 2) * 2);   // encoders want even sizes
    const c = Object.assign(document.createElement('canvas'), { width: even(S.width * k), height: even(S.height * k) });
    const sk = c.width / S.width;
    const type = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
    if (!type) return reject(new Error('This browser cannot record WebM video. Try Chrome or Edge.'));
    const rec = new MediaRecorder(c.captureStream(30), { mimeType: type, videoBitsPerSecond: 12e6 }), chunks = [];
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    rec.onerror = e => reject(e.error || new Error('Recording failed'));
    rec.onstop = () => resolve({ blob: new Blob(chunks, { type: 'video/webm' }), W: c.width, H: c.height });
    const frame = (e, reveal) => renderHero(S, sk, { canvas: c, time: startTime + e * S.speed, reveal });
    frame(0, 0);
    rec.start(500);
    let t0 = 0;
    const tick = now => {
      if (!t0) t0 = now;
      const e = (now - t0) / 1000, build = Math.min(1, e / S.buildTime);
      frame(e, S.reveal * (1 - Math.pow(1 - build, 3)));
      onProgress(Math.min(1, e / S.videoSeconds));
      if (e < S.videoSeconds) requestAnimationFrame(tick); else setTimeout(() => rec.stop(), 120);
    };
    setTimeout(() => requestAnimationFrame(tick), 300);   // let the encoder start before the build begins
  });
}

/** Record and download the video. onProgress(0..1). Resolves with { W, H }. */
export async function exportVideo(S, startTime, name, onProgress = () => {}) {
  if (!window.MediaRecorder) throw new Error('This browser cannot record video. Try Chrome or Edge.');
  let k = videoScaleFor(S);
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await recordOnce(S, k, startTime, onProgress);
    if (r.blob.size > 4000) { download(r.blob, `vimaksh-hero-${slug(name)}-${r.W}x${r.H}.webm`); return r; }
    k *= .75;   // the recorder wrote nothing: try again smaller
  }
  throw new Error('The browser could not record this video. Try a smaller size or a shorter video.');
}
