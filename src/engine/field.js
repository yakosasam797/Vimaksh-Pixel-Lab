// Mode A: gradient + pixel graphics (footer band, section edges, pixel fields, dissolves).
// One function, renderField(settings, scale), draws everything. The same file is exported as the website snippet.
import { hash, threshold, coverage, hexRgb, rgba, nearest, PALETTES, BAYER4 } from './core.js';

const makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };

// ----- Fill layer: solid, linear, or the site's Heat Field ------------------------------------------------------
/** CSS linear-gradient angle -> canvas gradient (0deg points up, 90deg right). */
function cssLinear(ctx, W, H, deg, stops) {
  const a = deg * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), len = Math.abs(W * dx) + Math.abs(H * dy);
  const g = ctx.createLinearGradient(W / 2 - dx * len / 2, H / 2 - dy * len / 2, W / 2 + dx * len / 2, H / 2 + dy * len / 2);
  stops.forEach(([c, o]) => g.addColorStop(o, c));
  return g;
}
/** CSS radial-gradient(RX% RY% at X% Y%, ...) with an explicit ellipse size. Fades to the same hue at alpha 0. */
function cssRadial(ctx, W, H, b) {
  const cx = b.x * W, cy = b.y * H, rx = b.rx * W, ry = b.ry * H;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, rgba(b.core, 1)); g.addColorStop(b.mid, rgba(b.glow, b.glowA)); g.addColorStop(b.end, rgba(b.glow, 0));
  ctx.fillStyle = g; ctx.fillRect(-cx / rx, -cy / ry, W / rx, H / ry); ctx.restore();
}
/** The site's .heat background: one linear base and three radial blobs (the first CSS layer is drawn last).
 *  A colour set to '' is removed: base stops drop out, and a glow with neither colour is skipped. */
export function heatLayers(S) {
  const blobs = [
    { x: .6, y: .2, rx: .9, ry: .8, core: S.blob3, glow: S.blob3glow, glowA: .6, mid: .3, end: .65 },
    { x: .85, y: .8, rx: .8, ry: .7, core: S.blob2, glow: S.blob2glow, glowA: .6, mid: .35, end: .7 },
    { x: 0, y: 1, rx: 1.2, ry: .9, core: S.blob1, glow: S.blob1glow, glowA: .55, mid: .28, end: .55 },
  ];
  return {
    base: [[S.heatA, 0], [S.heatB, .4], [S.heatC, .7], [S.heatD, 1]].filter(([c]) => c),
    blobs: blobs.filter(b => b.core || b.glow).map(b => ({ ...b, core: b.core || b.glow, glow: b.glow || b.core })),
  };
}
function paintFill(ctx, S, W, H) {
  if (S.fill === 'solid') { ctx.fillStyle = S.solid; ctx.fillRect(0, 0, W, H); return; }
  if (S.fill === 'linear') {
    const n = S.stops.length; ctx.fillStyle = cssLinear(ctx, W, H, S.angle, S.stops.map((c, i) => [c, n > 1 ? i / (n - 1) : 0])); ctx.fillRect(0, 0, W, H); return;
  }
  if (S.fill === 'heat') {
    const L = heatLayers(S);
    if (L.base.length) { ctx.fillStyle = cssLinear(ctx, W, H, S.heatAngle, L.base); ctx.fillRect(0, 0, W, H); }
    for (const b of L.blobs) cssRadial(ctx, W, H, { ...b, glowA: b.glowA * S.blobStrength });
  }
}
/** The site's grain: fractal noise as black at 1.2× alpha, overlay-blended at 55 %. `amount` replaces the 0.55. */
function grain(data, W, H, amount, seed, step = 1) {
  if (amount <= 0) return;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const gx = (x / step) | 0, gy = (y / step) | 0;
    const t = hash(gx, gy, seed + 77) * .6 + hash(gx >> 1, gy >> 1, seed + 78) * .4, a = Math.min(1, 1.2 * t) * amount, i = (y * W + x) * 4;
    for (let c = 0; c < 3; c++) { const v = data[i + c] / 255, o = v <= .5 ? 0 : 2 * v - 1; data[i + c] = (v + (o - v) * a) * 255; }
  }
}

// ----- Where the fill shows: one bit per cell --------------------------------------------------------------------
function edgeOn(S, x, y, cw, ch) {
  const R = Math.max(1, S.rows), cov = k => threshold(S.dither, x, y, S.seed, S.clump) < coverage(k, S.curve, S.density);
  const band = (d, xx, yy) => (d >= R ? true : threshold(S.dither, xx, yy, S.seed, S.clump) < coverage((d + 1) / R, S.curve, S.density));
  const top = () => band(y, x, y), bottom = () => band(ch - 1 - y, x, ch - 1 - y);
  const left = () => band(x, y, x), right = () => band(cw - 1 - x, y, cw - 1 - x);
  switch (S.region) {
    case 'full': return true;
    case 'top': return top();
    case 'bottom': return bottom();
    case 'both': return top() && bottom();
    case 'left': return left();
    case 'right': return right();
    case 'edges': return top() && bottom() && left() && right();
    case 'radial': {   // solid in the middle, dissolving outward over the last `rows` cells
      const dx = (x + .5 - cw / 2) / (cw / 2), dy = (y + .5 - ch / 2) / (ch / 2), d = Math.hypot(dx, dy) / Math.SQRT2;
      const span = Math.min(1, R / (Math.max(cw, ch) / 2)); return cov((1 - d) / span);
    }
    case 'scatter': return cov(S.amount);   // the whole area pixelated evenly
    default: return true;
  }
}
export function maskCells(S, cw, ch) {
  const m = new Uint8Array(cw * ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) m[y * cw + x] = edgeOn(S, x, y, cw, ch) ? 1 : 0;
  return m;
}

// ----- Pixel layer: coloured squares rising from an edge (the site's pixel fields and card grounds) --------------
export function pixelCells(S, cw, ch) {
  const out = new Array(cw * ch).fill(null), pal = S.pxPalette.length ? S.pxPalette : ['#2D36FF'], n = pal.length, seed = S.pxSeed;
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    let k;
    const fy = (yy) => (yy - S.pxStart * ch) / (ch - S.pxStart * ch), fx = (xx) => (xx - S.pxStart * cw) / (cw - S.pxStart * cw);
    switch (S.pxFrom) {
      case 'bottom': k = fy(y); break;
      case 'top': k = fy(ch - 1 - y); break;
      case 'left': k = fx(cw - 1 - x); break;
      case 'right': k = fx(x); break;
      case 'center': k = 1 - Math.hypot((x + .5 - cw / 2) / (cw / 2), (y + .5 - ch / 2) / (ch / 2)) / Math.SQRT2 - S.pxStart; break;
      case 'corners': k = Math.hypot((x + .5 - cw / 2) / (cw / 2), (y + .5 - ch / 2) / (ch / 2)) / Math.SQRT2 - S.pxStart; break;
      default: k = 1;   // 'all'
    }
    if (!(k > 0) || threshold(S.pxDither, x, y, seed, S.clump) >= coverage(k, S.pxCurve, S.pxDensity)) continue;
    if (S.pxSparsity > 0 && hash(x, y, seed + 7) < S.pxSparsity) continue;
    let c;
    if (S.pxColor === 'depth') c = pal[Math.min(n - 1, Math.floor(Math.min(1, k) * n))];
    else if (S.pxColor === 'diagonal') c = pal[(x + y + seed) % n];
    else c = pal[Math.floor(hash(x, y, seed + 3) * n)];
    if (S.accentRate > 0 && hash(x, y, seed + 11) < S.accentRate) c = S.accent;
    out[y * cw + x] = c;
  }
  return out;
}

// ----- Render ----------------------------------------------------------------------------------------------------
/**
 * Draw a graphic. `scale` multiplies size and cell (2 = a crisp @2x export). Returns the canvas plus the pieces the
 * SVG exporter needs. Width/height can be overridden (the website snippet passes the element's own size).
 */
export function renderField(S, scale = 1, size = null) {
  const W = Math.round((size?.w ?? S.width) * scale), H = Math.round((size?.h ?? S.height) * scale), cell = Math.max(1, Math.round(S.cell * scale));
  const cw = Math.ceil(W / cell), ch = Math.ceil(H / cell);
  const out = makeCanvas(W, H), ctx = out.getContext('2d'); ctx.imageSmoothingEnabled = false;
  if (!S.transparent) { ctx.fillStyle = S.ground; ctx.fillRect(0, 0, W, H); }

  let fillCanvas = null, mask = null;
  if (S.fill !== 'none') {
    const F = makeCanvas(W, H), f = F.getContext('2d');
    paintFill(f, S, W, H);
    if (S.fillRender === 'smooth') {
      if (S.grain > 0 && S.fill !== 'solid') { const id = f.getImageData(0, 0, W, H); grain(id.data, W, H, S.grain, S.seed, scale); f.putImageData(id, 0, 0); }
    } else {
      // Sample the gradient once per cell, then draw the cells: crisp squares of gradient (optionally quantised).
      const src = f.getImageData(0, 0, W, H).data, C = makeCanvas(cw, ch), cc = C.getContext('2d'), cd = cc.createImageData(cw, ch);
      const pal = (PALETTES[S.renderPalette]?.colors ?? S.stops).map(hexRgb);
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
        const sx = Math.min(W - 1, Math.floor((x + .5) * cell)), sy = Math.min(H - 1, Math.floor((y + .5) * cell)), i = (sy * W + sx) * 4, o = (y * cw + x) * 4;
        let r = src[i], g = src[i + 1], b = src[i + 2];
        if (S.fillRender === 'palette') {
          const d = (BAYER4[y & 3][x & 3] - .5) * S.spread * 255; const p = pal[nearest(pal, r + d, g + d, b + d)]; r = p[0]; g = p[1]; b = p[2];
        }
        cd.data[o] = r; cd.data[o + 1] = g; cd.data[o + 2] = b; cd.data[o + 3] = 255;
      }
      if (S.grain > 0 && S.fillRender === 'cells') grain(cd.data, cw, ch, S.grain, S.seed);
      cc.putImageData(cd, 0, 0);
      f.imageSmoothingEnabled = false; f.clearRect(0, 0, W, H); f.drawImage(C, 0, 0, cw * cell, ch * cell);
    }
    fillCanvas = F;
    if (S.region !== 'full') {
      mask = maskCells(S, cw, ch);
      const M = makeCanvas(cw, ch), mc = M.getContext('2d'), md = mc.createImageData(cw, ch);
      for (let i = 0; i < mask.length; i++) md.data[i * 4 + 3] = mask[i] ? 255 : 0;
      mc.putImageData(md, 0, 0);
      const Fm = makeCanvas(W, H), fm = Fm.getContext('2d'); fm.drawImage(F, 0, 0);
      fm.globalCompositeOperation = 'destination-in'; fm.imageSmoothingEnabled = false; fm.drawImage(M, 0, 0, cw * cell, ch * cell);
      ctx.drawImage(Fm, 0, 0);
    } else ctx.drawImage(F, 0, 0);
  }

  let pixels = null;
  if (S.pxOn) {
    pixels = pixelCells(S, cw, ch);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const c = pixels[y * cw + x]; if (c) { ctx.fillStyle = c; ctx.fillRect(x * cell, y * cell, cell, cell); } }
  }
  return { canvas: out, W, H, cell, cw, ch, mask, fillCanvas, pixels };
}

/** Website helper: size a canvas to its element and draw the graphic into it (call again on resize). */
export function drawGraphic(canvas, S, { dpr = Math.min(2, window.devicePixelRatio || 1) } = {}) {
  const w = canvas.clientWidth || S.width, h = canvas.clientHeight || S.height;
  const r = renderField(S, dpr, { w, h });
  canvas.width = r.W; canvas.height = r.H;
  canvas.getContext('2d').drawImage(r.canvas, 0, 0);
  return r;
}
