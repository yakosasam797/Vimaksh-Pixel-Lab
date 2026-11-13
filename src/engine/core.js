// Shared pixel maths, taken from the Vimaksh site (site-v7/src/v5/pixelart.js and pixelsaas.js) so every graphic made
// here matches the website exactly: the same seeded hash, the same Bayer matrix, the same edge formula.

/** Seeded integer hash -> [0, 1). Identical to the site's, so seed 7 here is seed 7 there. */
export const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** Ordered-dither (Bayer) matrices, values in (0, 1). bayer(4) equals the site's BAYER. */
export function bayer(n) {
  let m = [[0, 2], [3, 1]];
  while (m.length < n) {
    const k = m.length, o = [];
    for (let y = 0; y < k * 2; y++) { o[y] = []; for (let x = 0; x < k * 2; x++) o[y][x] = 4 * m[y % k][x % k] + [[0, 2], [3, 1]][(y / k) | 0][(x / k) | 0]; }
    m = o;
  }
  const N = n * n; return m.map(r => r.map(v => (v + .5) / N));
}
export const BAYER4 = bayer(4), BAYER8 = bayer(8);

/**
 * Threshold for one cell, by dither style. A cell is drawn when threshold < coverage.
 * 'clumped' is the site's edge noise: hash(x/3, y)*.45 + hash(x, y)*.55, which gives the squares their little runs.
 */
export function threshold(style, x, y, seed, clump = 3) {
  switch (style) {
    case 'clumped': return hash(Math.floor(x / clump), y, seed) * .45 + hash(x, y, seed + 1) * .55;
    case 'noise': return hash(x, y, seed);
    case 'bayer4': return BAYER4[y & 3][x & 3];
    case 'bayer8': return BAYER8[y & 7][x & 7];
    default: return .5;   // 'none': a hard edge
  }
}
/** Coverage curve: k is 0 at the far edge and 1 where the area is solid. The site uses k² × 1.05 for edges. */
export const coverage = (k, curve, density) => (k <= 0 ? 0 : Math.pow(Math.min(1, k), curve) * density);

// ----- Colour helpers --------------------------------------------------------------------------------------------
export const hexRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const rgbHex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const A = hexRgb(a), B = hexRgb(b); return rgbHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
export const rgba = (h, a) => { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; };
/** Perceptual-ish distance ("redmean"), cheap and much better than plain RGB for picking palette colours. */
export function dist2(r1, g1, b1, r2, g2, b2) { const rm = (r1 + r2) / 2, dr = r1 - r2, dg = g1 - g2, db = b1 - b2; return (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db; }
export function nearest(pal, r, g, b) { let best = 0, bd = Infinity; for (let i = 0; i < pal.length; i++) { const p = pal[i], d = dist2(r, g, b, p[0], p[1], p[2]); if (d < bd) { bd = d; best = i; } } return best; }

// ----- Brand palettes, all lifted from the site -----------------------------------------------------------------
const ERP = '#E8730C', NIGHT = '#0D0E1C';
export const PALETTES = {
  blues: { name: 'Royal blues', colors: ['#DDE4FF', '#B9C3FF', '#7C8DFF', '#2D36FF', '#1A18FF'] },
  heat: { name: 'Heat (dusk sky)', colors: ['#2D36FF', '#7C3BB8', '#C3307A', '#E42114', '#FF5E55', '#FF9A7A', '#FFD3C2'] },
  heatField: { name: 'Heat field', colors: ['#1A3FD8', '#2D36FF', '#9C2B5A', '#5A0C12', '#E42114', '#FF5E55', '#FF7A70'] },
  brand: { name: 'Brand core', colors: ['#E42114', '#FF5E55', '#1A18FF', '#2D36FF', '#7C8DFF', '#DDE4FF', '#0D0E1C', '#F4F2EE'] },
  warm: { name: 'ERP warm', colors: [mix(ERP, '#FFFFFF', .84), mix(ERP, '#FFFFFF', .68), mix(ERP, '#FFFFFF', .55), mix(ERP, '#FFFFFF', .2), ERP, mix(ERP, NIGHT, .45), mix(ERP, NIGHT, .72), '#FFFFFF'] },
  desk: { name: 'Desk scene', colors: ['#DDE4FF', '#E8E9F0', '#F7F8FF', '#C9B49C', '#A88F76', '#1C1D2E', '#0D0E1C', '#3A3B52', '#FF5E55', '#E42114', '#FFE97A', '#B59A2A', '#16a34a', '#2C1412'] },
  skin: { name: 'Portrait', colors: ['#F2C9A8', '#E0AC84', '#C98E63', '#A86D47', '#7A4B2F', '#5B3722', '#1B1412', '#6B3E22', '#DDE4FF', '#F3E5DF', '#1A18FF', '#E42114'] },
  ink: { name: 'Ink & paper', colors: ['#0D0E1C', '#2C1412', '#6B5B5E', '#ECEAE4', '#F4F2EE'] },
  mono: { name: 'Night & mist', colors: ['#0D0E1C', '#15172B', '#7C8DFF', '#DDE4FF'] },
};
export const SITE = { paper: '#F4F2EE', paper2: '#ECEAE4', card: '#FBFAF7', night: NIGHT, ink: '#2C1412', coral: '#FF5E55', red: '#E42114', erp: ERP };
