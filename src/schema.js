// Every control in the Pixel Lab, defined once. The panel is built from this, presets and JSON files are checked
// against it, and the engines read exactly these keys.
//
// Layout: the first group in each mode is the short "basic" set, always visible. The other groups are folded
// "more" sections. `show` hides a control when it doesn't apply; `ui: 'chips'` shows a select as buttons;
// `half: true` puts two controls on one row.
import { PALETTES, SITE } from './engine/core.js';
import { ICONS, N as ICON_N } from './engine/icons.js';
import { HERO } from './hero-schema.js';

const PAL_OPTS = Object.entries(PALETTES).map(([k, p]) => [k, p.name]);
const DITHER = [['clumped', 'Clumped'], ['noise', 'Noise'], ['bayer4', 'Bayer 4×4'], ['bayer8', 'Bayer 8×8'], ['none', 'Hard edge']];
const grad = v => v.fill === 'heat' || v.fill === 'linear';
const edged = v => v.fill !== 'none' && v.region !== 'full';

export const FIELD = [
  { title: 'Design', basic: true, controls: [
    { key: 'size', type: 'sizes', label: 'Size', options: [['Footer', 1440, 520], ['Edge', 1440, 98], ['Card 4:3', 480, 360], ['Square', 1080, 1080], ['16:9', 1920, 1080], ['4:5', 1080, 1350], ['9:16', 1080, 1920]] },
    { key: 'fill', type: 'select', ui: 'chips', label: 'Fill', def: 'heat', options: [['heat', 'Heat'], ['linear', 'Gradient'], ['solid', 'Solid'], ['none', 'None']] },
    { key: 'solid', type: 'color', label: 'Colour', def: SITE.paper, show: v => v.fill === 'solid' },
    { key: 'fillRender', type: 'select', ui: 'chips', label: 'Gradient style', def: 'smooth', options: [['smooth', 'Smooth'], ['cells', 'Pixelated'], ['palette', 'Dithered']], show: grad },
    { key: 'region', type: 'select', ui: 'chips', cols: 3, label: 'Pixelate', def: 'top', options: [['full', 'None'], ['top', 'Top'], ['bottom', 'Bottom'], ['both', 'Top + bottom'], ['left', 'Left'], ['right', 'Right'], ['edges', 'All edges'], ['radial', 'Radial'], ['scatter', 'Full area']], show: v => v.fill !== 'none' },
    { key: 'rows', label: 'Edge depth', min: 1, max: 60, step: 1, def: 7, unit: ' rows', show: v => edged(v) && v.region !== 'scatter' },
    { key: 'amount', label: 'Fill amount', min: 0, max: 1, step: .01, def: .5, show: v => v.fill !== 'none' && v.region === 'scatter' },
    { key: 'cell', label: 'Square size', min: 2, max: 80, step: 1, def: 14, unit: 'px', hint: 'The site uses 14 px (10 px on phones)' },
    { key: 'seed', type: 'seed', label: 'Pattern', def: 7, show: edged },
    { key: 'pxOn', type: 'toggle', label: 'Scattered pixel squares', def: false, hint: 'Coloured squares rising from an edge, like the stat fields' },
    { key: 'transparent', type: 'toggle', label: 'Transparent background', def: true, hint: 'On: only the graphic, nothing behind the squares' },
    { key: 'ground', type: 'color', label: 'Background', def: SITE.night, show: v => !v.transparent },
  ] },
  { title: 'Colours', show: v => v.fill !== 'none' && v.fill !== 'solid', controls: [
    { key: 'heatA', type: 'color', half: true, removable: true, label: 'Base 1', def: '#E42114', show: v => v.fill === 'heat' },
    { key: 'heatB', type: 'color', half: true, removable: true, label: 'Base 2', def: '#FF5E55', show: v => v.fill === 'heat' },
    { key: 'heatC', type: 'color', half: true, removable: true, label: 'Base 3', def: '#9C2B5A', show: v => v.fill === 'heat' },
    { key: 'heatD', type: 'color', half: true, removable: true, label: 'Base 4', def: '#2D36FF', show: v => v.fill === 'heat' },
    { key: 'blob1', type: 'color', half: true, removable: true, label: 'Glow bottom-left', def: '#1A3FD8', show: v => v.fill === 'heat' },
    { key: 'blob1glow', type: 'color', half: true, removable: true, label: '… outer', def: '#2D36FF', show: v => v.fill === 'heat' },
    { key: 'blob2', type: 'color', half: true, removable: true, label: 'Glow bottom-right', def: '#5A0C12', show: v => v.fill === 'heat' },
    { key: 'blob2glow', type: 'color', half: true, removable: true, label: '… outer', def: '#8C1414', show: v => v.fill === 'heat' },
    { key: 'blob3', type: 'color', half: true, removable: true, label: 'Glow top', def: '#FF7A70', show: v => v.fill === 'heat' },
    { key: 'blob3glow', type: 'color', half: true, removable: true, label: '… outer', def: '#FF5E55', show: v => v.fill === 'heat' },
    { key: 'stops', type: 'palette', label: 'Gradient colours', def: ['#E42114', '#FF5E55', '#9C2B5A', '#2D36FF'], show: v => v.fill === 'linear' },
    { key: 'heatAngle', label: 'Angle', min: 0, max: 360, step: 1, def: 160, unit: '°', show: v => v.fill === 'heat' },
    { key: 'angle', label: 'Angle', min: 0, max: 360, step: 1, def: 160, unit: '°', show: v => v.fill === 'linear' },
    { key: 'blobStrength', label: 'Glow strength', min: 0, max: 1.6, step: .01, def: 1, show: v => v.fill === 'heat' },
    { key: 'grain', label: 'Grain', min: 0, max: 1, step: .01, def: .55, show: grad, hint: 'The site uses 0.55' },
    { key: 'renderPalette', type: 'palettePick', label: 'Dither palette', def: 'heat', options: [...PAL_OPTS, ['stops', 'Gradient colours']], show: v => grad(v) && v.fillRender === 'palette' },
    { key: 'spread', label: 'Dither strength', min: 0, max: 1, step: .01, def: .35, show: v => grad(v) && v.fillRender === 'palette' },
  ] },
  { title: 'Edge pattern', show: edged, controls: [
    { key: 'dither', type: 'select', ui: 'chips', cols: 3, label: 'Pattern', def: 'clumped', options: DITHER },
    { key: 'curve', label: 'Falloff', min: .3, max: 5, step: .05, def: 2 },
    { key: 'density', label: 'Density', min: .2, max: 2, step: .01, def: 1.05 },
    { key: 'clump', label: 'Clump width', min: 1, max: 12, step: 1, def: 3, show: v => v.dither === 'clumped' || (v.pxOn && v.pxDither === 'clumped') },
  ] },
  { title: 'Pixel squares', show: v => v.pxOn, controls: [
    { key: 'pxPalette', type: 'palette', label: 'Colours', def: ['#B9C3FF', '#7C8DFF', '#2D36FF', '#1A18FF'] },
    { key: 'pxFrom', type: 'select', ui: 'chips', cols: 4, label: 'Rise from', def: 'bottom', options: [['bottom', 'Bottom'], ['top', 'Top'], ['left', 'Left'], ['right', 'Right'], ['center', 'Centre'], ['corners', 'Corners'], ['all', 'All over']] },
    { key: 'pxStart', label: 'Starts at', min: 0, max: .95, step: .01, def: 0, show: v => v.pxFrom !== 'all', hint: '0 = across the whole area, 0.6 = only the last 40 %' },
    { key: 'pxDensity', label: 'Density', min: .05, max: 2, step: .01, def: 1.15 },
    { key: 'pxCurve', label: 'Falloff', min: .3, max: 5, step: .05, def: 3 },
    { key: 'pxSparsity', label: 'Thin out', min: 0, max: .95, step: .01, def: 0 },
    { key: 'pxDither', type: 'select', ui: 'chips', cols: 3, label: 'Pattern', def: 'noise', options: DITHER },
    { key: 'pxColor', type: 'select', ui: 'chips', label: 'Colour order', def: 'random', options: [['random', 'Random'], ['depth', 'By depth'], ['diagonal', 'Diagonal']] },
    { key: 'accent', type: 'color', label: 'Accent colour', def: SITE.coral },
    { key: 'accentRate', label: 'Accent amount', min: 0, max: .2, step: .001, def: .012 },
    { key: 'pxSeed', type: 'seed', label: 'Pattern', def: 5 },
  ] },
  { title: 'Exact size', controls: [
    { key: 'width', label: 'Width', min: 16, max: 3840, step: 1, def: 1440, unit: 'px' },
    { key: 'height', label: 'Height', min: 8, max: 3840, step: 1, def: 520, unit: 'px' },
  ] },
];

export const IMAGE = [
  { title: 'Design', basic: true, controls: [
    { key: 'image', type: 'imagePick', label: 'Image' },
    { key: 'cols', label: 'Detail', min: 8, max: 320, step: 1, def: 64, unit: ' squares', hint: 'Squares across the image' },
    { key: 'palette', type: 'palettePick', label: 'Colours', def: 'auto', options: [['auto', 'From the image'], ...PAL_OPTS, ['custom', 'Custom']] },
    { key: 'colors', label: 'Number of colours', min: 2, max: 32, step: 1, def: 10, show: v => v.palette === 'auto' },
    { key: 'custom', type: 'palette', label: 'Custom colours', def: ['#0D0E1C', '#2D36FF', '#FF5E55', '#F4F2EE'], show: v => v.palette === 'custom' },
    { key: 'dither', type: 'select', ui: 'chips', label: 'Dither', def: 'bayer4', options: [['none', 'Flat'], ['bayer4', 'Site'], ['bayer8', 'Fine'], ['floyd', 'Photo']] },
    { key: 'keyBg', type: 'toggle', label: 'Remove background', def: false, hint: 'Removes the colour found in the corners' },
    { key: 'band', type: 'toggle', label: 'Pixel band at the bottom', def: false, hint: 'The dithered band from the site\'s service cards' },
  ] },
  { title: 'Shape & size', controls: [
    { key: 'aspect', type: 'select', ui: 'chips', cols: 4, label: 'Shape', def: 'source', options: [['source', 'Original'], ['1:1', '1:1'], ['4:3', '4:3'], ['3:2', '3:2'], ['16:9', '16:9'], ['4:5', '4:5'], ['3:4', '3:4'], ['9:16', '9:16']] },
    { key: 'fit', type: 'select', ui: 'chips', label: 'Fit', def: 'cover', options: [['cover', 'Fill (crop)'], ['contain', 'Fit (no crop)']], show: v => v.aspect !== 'source' },
    { key: 'cell', label: 'Square size (export)', min: 1, max: 40, step: 1, def: 12, unit: 'px' },
  ] },
  { title: 'Adjust', controls: [
    { key: 'brightness', label: 'Brightness', min: -.5, max: .5, step: .01, def: 0 },
    { key: 'contrast', label: 'Contrast', min: -.8, max: 1.5, step: .01, def: .1 },
    { key: 'saturation', label: 'Saturation', min: -1, max: 1.5, step: .01, def: 0 },
    { key: 'strength', label: 'Dither strength', min: 0, max: 1.5, step: .01, def: .6, show: v => v.dither !== 'none' },
    { key: 'seed', type: 'seed', label: 'Colour pick', def: 1, show: v => v.palette === 'auto' },
  ] },
  { title: 'Clean-up', controls: [
    { key: 'tolerance', label: 'Background tolerance', min: .02, max: .6, step: .01, def: .15, show: v => v.keyBg },
    { key: 'despeckle', type: 'toggle', label: 'Remove stray pixels', def: true },
    { key: 'outline', type: 'toggle', label: 'Outline shapes', def: false, hint: 'Needs empty space around the subject (use Remove background)' },
    { key: 'outlineColor', type: 'color', label: 'Outline colour', def: '#0D0E1C', show: v => v.outline },
  ] },
  { title: 'Background', controls: [
    { key: 'transparent', type: 'toggle', label: 'Transparent', def: false },
    { key: 'ground', type: 'color', label: 'Background colour', def: SITE.paper, show: v => !v.transparent },
    { key: 'bandColor', type: 'color', label: 'Band colour', def: '#F3C9A4', show: v => v.band },
    { key: 'bandStart', label: 'Band starts at', min: 0, max: .95, step: .01, def: .61, show: v => v.band },
    { key: 'bandDensity', label: 'Band density', min: .2, max: 2, step: .01, def: .71, show: v => v.band },
  ] },
];

const BRAND = ['#1A18FF', '#2D36FF', '#7C8DFF', '#DDE4FF', '#E42114', '#FF5E55', '#0D0E1C', '#2C1412', '#F4F2EE', '#FFFFFF'];
export const ICON = [
  { title: 'Design', basic: true, controls: [
    { key: 'icon', type: 'iconPick', label: 'Icons', def: 'home' },
    { key: 'view', type: 'select', ui: 'chips', label: 'Show', def: 'icon', options: [['icon', 'This icon (draw)'], ['sheet', 'Whole set']] },
    { key: 'color', type: 'color', swatches: BRAND, label: 'Colour', def: '#1A18FF' },
    { key: 'weight', type: 'select', ui: 'chips', label: 'Stroke', def: 'thin', options: [['thin', 'Thin'], ['bold', 'Bold']] },
    { key: 'fill', type: 'select', ui: 'chips', label: 'Inside', def: 'none', options: [['none', 'Empty'], ['solid', 'Filled'], ['dither', 'Dithered']] },
    { key: 'fillColor', type: 'color', swatches: BRAND, label: 'Inside colour', def: '#7C8DFF', show: v => v.fill !== 'none' },
    { key: 'shadow', type: 'toggle', label: 'Pixel shadow', def: false, hint: 'A copy of the stroke, offset, in a second colour' },
    { key: 'transparent', type: 'toggle', label: 'Transparent background', def: true },
    { key: 'bg', type: 'color', swatches: BRAND, label: 'Background', def: '#DDE4FF', show: v => !v.transparent },
    { key: 'edits', type: 'edits', def: {} },
  ] },
  { title: 'Shadow', show: v => v.shadow, controls: [
    { key: 'shadowColor', type: 'color', swatches: BRAND, label: 'Shadow colour', def: '#FF5E55' },
    { key: 'shadowX', label: 'Offset right', min: 0, max: 3, step: 1, def: 1, unit: ' sq' },
    { key: 'shadowY', label: 'Offset down', min: 0, max: 3, step: 1, def: 1, unit: ' sq' },
  ] },
  { title: 'Size & spacing', controls: [
    { key: 'ditherAmount', label: 'Dither amount', min: .1, max: .9, step: .05, def: .5, show: v => v.fill === 'dither' },
    { key: 'pad', label: 'Padding', min: 0, max: 4, step: 1, def: 1, unit: ' sq' },
    { key: 'cell', label: 'Square size (export)', min: 1, max: 48, step: 1, def: 8, unit: 'px', hint: 'Each icon is 12 squares: 8 px = 96 px icon (plus padding)' },
  ] },
  { title: 'Whole set', show: v => v.view === 'sheet', controls: [
    { key: 'cols', label: 'Icons per row', min: 3, max: 14, step: 1, def: 6 },
    { key: 'gap', label: 'Gap', min: 1, max: 10, step: 1, def: 4, unit: ' sq' },
  ] },
];

export const SCHEMAS = { field: FIELD, image: IMAGE, icons: ICON, hero: HERO };

export function defaults(mode) {
  // Colours lower-case, the same as normalize() stores them, so a preset never looks "(edited)" just from letter case.
  const lc = x => (typeof x === 'string' && HEX.test(x) ? x.toLowerCase() : x);
  const o = {}; for (const g of SCHEMAS[mode]) for (const c of g.controls) if ('def' in c) o[c.key] = Array.isArray(c.def) ? c.def.map(lc) : lc(c.def); return o;
}
const HEX = /^#[0-9a-f]{6}$/i;
/** Fill a partial settings object with defaults and clamp it, so presets, imports and old saves are always valid. */
export function normalize(mode, p = {}) {
  const o = defaults(mode);
  for (const g of SCHEMAS[mode]) for (const c of g.controls) {
    if (!('def' in c)) continue; const v = p?.[c.key];
    if (c.type === 'color') { if (typeof v === 'string' && HEX.test(v)) o[c.key] = v.toLowerCase(); else if (c.removable && v === '') o[c.key] = ''; }
    else if (c.type === 'palette') { if (Array.isArray(v)) o[c.key] = v.filter(x => typeof x === 'string' && HEX.test(x)).map(x => x.toLowerCase()).slice(0, 32); }
    else if (c.type === 'toggle') { if (typeof v === 'boolean') o[c.key] = v; }
    else if (c.type === 'select' || c.type === 'palettePick') { if (c.options.some(([k]) => k === v)) o[c.key] = v; }
    else if (c.type === 'seed') { if (Number.isInteger(v)) o[c.key] = v; }
    else if (c.type === 'edits') { o.edits = {}; if (v && typeof v === 'object') for (const [n, r] of Object.entries(v)) if (/^[\w -]{1,40}$/.test(n) && Array.isArray(r) && r.length === ICON_N && r.every(x => typeof x === 'string' && x.length === ICON_N && /^[#.]+$/.test(x))) o.edits[n] = r; }
    else if (c.type === 'text' || c.type === 'textarea') { if (typeof v === 'string') o[c.key] = v.slice(0, c.type === 'text' ? 200 : 2000); }
    else if (c.type === 'iconPick') { if (typeof v === 'string') o[c.key] = v; }
    else if (typeof v === 'number' && isFinite(v)) o[c.key] = Math.min(c.max, Math.max(c.min, v));
  }
  if (mode === 'icons' && !ICONS[o.icon] && !o.edits[o.icon]) o.icon = 'home';
  return o;
}
