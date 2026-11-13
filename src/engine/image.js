// Mode B: turn any image into pixel art in the Vimaksh style (brand palettes, Bayer dither, the site's pixel band).
import { hash, BAYER4, BAYER8, hexRgb, rgbHex, nearest, dist2, PALETTES } from './core.js';

const makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
const ASPECTS = { '1:1': 1, '4:3': 3 / 4, '3:2': 2 / 3, '16:9': 9 / 16, '3:4': 4 / 3, '4:5': 5 / 4, '9:16': 16 / 9 };

/** Downsample the image to the cell grid (cover or contain), halving in steps so detail averages instead of aliasing. */
function sample(img, S) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const gw = Math.max(2, Math.round(S.cols)), ratio = S.aspect === 'source' ? ih / iw : ASPECTS[S.aspect], gh = Math.max(2, Math.round(gw * ratio));
  let sx = 0, sy = 0, sw = iw, sh = ih, dx = 0, dy = 0, dw = gw, dh = gh;
  const ir = ih / iw;
  if (S.aspect !== 'source') {
    if (S.fit === 'cover') { if (ir > ratio) { sh = iw * ratio; sy = (ih - sh) / 2; } else { sw = ih / ratio; sx = (iw - sw) / 2; } }
    else { if (ir > ratio) { dw = gh / ir; dx = (gw - dw) / 2; } else { dh = gw * ir; dy = (gh - dh) / 2; } }
  }
  let src = img, w = sw, h = sh, ox = sx, oy = sy;
  while (w / 2 > dw * 1.5 && h / 2 > dh * 1.5) {   // stepwise halving
    const c = makeCanvas(Math.round(w / 2), Math.round(h / 2)), x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    x.drawImage(src, ox, oy, w, h, 0, 0, c.width, c.height); src = c; w = c.width; h = c.height; ox = 0; oy = 0;
  }
  const out = makeCanvas(gw, gh), o = out.getContext('2d', { willReadFrequently: true }); o.imageSmoothingQuality = 'high';
  o.drawImage(src, ox, oy, w, h, dx, dy, dw, dh);
  return { gw, gh, data: o.getImageData(0, 0, gw, gh).data };
}

/** k-means++ colour clustering (deterministic), for "auto" palettes taken from the image itself. */
export function autoPalette(px, k, seed = 1) {
  const pts = []; for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 127) pts.push([px[i], px[i + 1], px[i + 2]]);
  if (!pts.length) return ['#000000'];
  const step = Math.max(1, Math.floor(pts.length / 6000)), S = pts.filter((_, i) => i % step === 0);
  const C = [S[Math.floor(hash(1, 2, seed) * S.length)].slice()];
  while (C.length < Math.min(k, S.length)) {
    const d = S.map(p => Math.min(...C.map(c => dist2(p[0], p[1], p[2], c[0], c[1], c[2]))));
    const tot = d.reduce((a, b) => a + b, 0); if (!tot) break;
    let r = hash(C.length, 9, seed) * tot, i = 0; while (r > d[i] && i < d.length - 1) r -= d[i++];
    C.push(S[i].slice());
  }
  for (let it = 0; it < 10; it++) {
    const acc = C.map(() => [0, 0, 0, 0]);
    for (const p of S) { const j = nearest(C, p[0], p[1], p[2]); acc[j][0] += p[0]; acc[j][1] += p[1]; acc[j][2] += p[2]; acc[j][3]++; }
    acc.forEach((a, j) => { if (a[3]) C[j] = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]; });
  }
  return C.sort((a, b) => (a[0] * .3 + a[1] * .59 + a[2] * .11) - (b[0] * .3 + b[1] * .59 + b[2] * .11)).map(c => rgbHex(...c));
}

export function paletteFor(S, data) {
  if (S.palette === 'auto') return autoPalette(data, S.colors, S.seed);
  if (S.palette === 'custom') return S.custom.length ? S.custom : ['#000000', '#ffffff'];
  return PALETTES[S.palette]?.colors ?? PALETTES.brand.colors;
}

/** Image -> grid of hex colours (null = empty / transparent cell). */
export function pixelate(img, S) {
  const { gw, gh, data } = sample(img, S), n = gw * gh;
  // 1. adjust
  const R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n), A = new Uint8Array(n);
  const con = 1 + S.contrast, bri = S.brightness * 255, sat = 1 + S.saturation;
  for (let i = 0; i < n; i++) {
    let r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2]; const l = r * .299 + g * .587 + b * .114;
    r = l + (r - l) * sat; g = l + (g - l) * sat; b = l + (b - l) * sat;
    R[i] = (r - 128) * con + 128 + bri; G[i] = (g - 128) * con + 128 + bri; B[i] = (b - 128) * con + 128 + bri;
    A[i] = data[i * 4 + 3] > 127 ? 1 : 0;
  }
  // 2. key out the background (the colour of the four corners)
  if (S.keyBg) {
    const cs = [0, gw - 1, (gh - 1) * gw, n - 1].filter(i => A[i]);
    if (cs.length) {
      const kr = cs.reduce((s, i) => s + R[i], 0) / cs.length, kg = cs.reduce((s, i) => s + G[i], 0) / cs.length, kb = cs.reduce((s, i) => s + B[i], 0) / cs.length;
      const t = (S.tolerance * 255) ** 2 * 9;
      for (let i = 0; i < n; i++) if (dist2(R[i], G[i], B[i], kr, kg, kb) < t) A[i] = 0;
    }
  }
  // 3. quantise to the palette, with dithering
  const palHex = paletteFor(S, data), pal = palHex.map(hexRgb), out = new Array(n).fill(null), str = S.strength;
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    const i = y * gw + x; if (!A[i]) continue;
    let r = R[i], g = G[i], b = B[i];
    if (S.dither === 'bayer4' || S.dither === 'bayer8') { const t = (S.dither === 'bayer4' ? BAYER4[y & 3][x & 3] : BAYER8[y & 7][x & 7]) - .5, d = t * str * 96; r += d; g += d; b += d; }
    const j = nearest(pal, r, g, b); out[i] = palHex[j];
    if (S.dither === 'floyd') {
      const er = (R[i] - pal[j][0]) * str, eg = (G[i] - pal[j][1]) * str, eb = (B[i] - pal[j][2]) * str;
      const push = (xx, yy, f) => { if (xx < 0 || xx >= gw || yy >= gh) return; const k = yy * gw + xx; if (!A[k]) return; R[k] += er * f; G[k] += eg * f; B[k] += eb * f; };
      push(x + 1, y, 7 / 16); push(x - 1, y + 1, 3 / 16); push(x, y + 1, 5 / 16); push(x + 1, y + 1, 1 / 16);
    }
  }
  // 4. clean-up: replace single stray pixels with the colour around them
  if (S.despeckle) {
    const copy = out.slice();
    for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) {
      const i = y * gw + x, c = copy[i]; if (!c) continue;
      const nb = [copy[i - 1], copy[i + 1], copy[i - gw], copy[i + gw]];
      if (nb.includes(c)) continue;
      const cnt = {}; nb.forEach(v => { if (v) cnt[v] = (cnt[v] || 0) + 1; });
      const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]; if (top && top[1] >= 3) out[i] = top[0];
    }
  }
  // 5. outline around shapes (only where there are empty cells, e.g. after keying out the background)
  if (S.outline) {
    const filled = out.map(v => !!v);
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const i = y * gw + x; if (filled[i]) continue;
      if ((x > 0 && filled[i - 1]) || (x < gw - 1 && filled[i + 1]) || (y > 0 && filled[i - gw]) || (y < gh - 1 && filled[i + gw])) out[i] = S.outlineColor;
    }
  }
  // 6. ground: empty cells get the background, with the site's dithered pixel band rising from the bottom
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    const i = y * gw + x; if (out[i]) continue;
    if (S.band) { const k = (y - S.bandStart * gh) / (gh - S.bandStart * gh); if (k > 0 && k > BAYER4[y & 3][x & 3] / S.bandDensity) { out[i] = S.bandColor; continue; } }
    if (!S.transparent) out[i] = S.ground;
  }
  return { gw, gh, cells: out, palette: palHex };
}

export function renderImage(img, S, scale = 1) {
  const grid = pixelate(img, S), cell = Math.max(1, Math.round(S.cell * scale));
  const c = makeCanvas(grid.gw * cell, grid.gh * cell), x = c.getContext('2d');
  for (let y = 0; y < grid.gh; y++) for (let xx = 0; xx < grid.gw; xx++) { const v = grid.cells[y * grid.gw + xx]; if (v) { x.fillStyle = v; x.fillRect(xx * cell, y * cell, cell, cell); } }
  return { canvas: c, ...grid, cell, W: c.width, H: c.height };
}
