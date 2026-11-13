// Every control in the Pixel Lab, defined once. The panel is built from this, presets and JSON files are checked
// against it, and the engines read exactly these keys. `show` hides a control when it doesn't apply.
import { PALETTES, SITE } from './engine/core.js';

const PAL_OPTS = Object.entries(PALETTES).map(([k, p]) => [k, p.name]);
const DITHER = [['clumped', 'Clumped noise (site edges)'], ['noise', 'Noise'], ['bayer4', 'Bayer 4×4'], ['bayer8', 'Bayer 8×8'], ['none', 'Hard edge']];

export const FIELD = [
  { title: 'Canvas', controls: [
    { key: 'size', type: 'sizes', label: 'Size presets', options: [['Footer band', 1440, 520], ['Section edge', 1440, 98], ['Card 4:3', 480, 360], ['Square', 1080, 1080], ['Banner 16:9', 1920, 1080], ['Portrait 4:5', 1080, 1350], ['Story 9:16', 1080, 1920]] },
    { key: 'width', label: 'Width', min: 16, max: 3840, step: 1, def: 1440, unit: 'px' },
    { key: 'height', label: 'Height', min: 8, max: 3840, step: 1, def: 520, unit: 'px' },
    { key: 'cell', label: 'Square size', min: 2, max: 80, step: 1, def: 14, unit: 'px', hint: 'The site uses 14 px (10 px on phones)' },
    { key: 'transparent', type: 'toggle', label: 'Transparent background', def: true, hint: 'On: only the graphic, nothing behind the squares (what you place on the site)' },
    { key: 'ground', type: 'color', label: 'Background', def: SITE.night, show: v => !v.transparent },
  ] },
  { title: 'Gradient / fill', controls: [
    { key: 'fill', type: 'select', label: 'Fill', def: 'heat', options: [['heat', 'Heat Field (site gradient)'], ['linear', 'Linear gradient'], ['solid', 'Solid colour'], ['none', 'None (pixels only)']] },
    { key: 'solid', type: 'color', label: 'Colour', def: SITE.paper, show: v => v.fill === 'solid' },
    { key: 'stops', type: 'palette', label: 'Gradient colours', def: ['#E42114', '#FF5E55', '#9C2B5A', '#2D36FF'], show: v => v.fill === 'linear' },
    { key: 'angle', label: 'Angle', min: 0, max: 360, step: 1, def: 160, unit: '°', show: v => v.fill === 'linear' },
    { key: 'heatA', type: 'color', label: 'Base 1', def: '#E42114', show: v => v.fill === 'heat' },
    { key: 'heatB', type: 'color', label: 'Base 2', def: '#FF5E55', show: v => v.fill === 'heat' },
    { key: 'heatC', type: 'color', label: 'Base 3', def: '#9C2B5A', show: v => v.fill === 'heat' },
    { key: 'heatD', type: 'color', label: 'Base 4', def: '#2D36FF', show: v => v.fill === 'heat' },
    { key: 'heatAngle', label: 'Base angle', min: 0, max: 360, step: 1, def: 160, unit: '°', show: v => v.fill === 'heat' },
    { key: 'blob1', type: 'color', label: 'Glow bottom-left', def: '#1A3FD8', show: v => v.fill === 'heat' },
    { key: 'blob1glow', type: 'color', label: '… outer', def: '#2D36FF', show: v => v.fill === 'heat' },
    { key: 'blob2', type: 'color', label: 'Glow bottom-right', def: '#5A0C12', show: v => v.fill === 'heat' },
    { key: 'blob2glow', type: 'color', label: '… outer', def: '#8C1414', show: v => v.fill === 'heat' },
    { key: 'blob3', type: 'color', label: 'Glow top', def: '#FF7A70', show: v => v.fill === 'heat' },
    { key: 'blob3glow', type: 'color', label: '… outer', def: '#FF5E55', show: v => v.fill === 'heat' },
    { key: 'blobStrength', label: 'Glow strength', min: 0, max: 1.6, step: .01, def: 1, show: v => v.fill === 'heat' },
    { key: 'fillRender', type: 'select', label: 'Gradient style', def: 'smooth', options: [['smooth', 'Smooth (as on the site)'], ['cells', 'Pixelated squares'], ['palette', 'Pixelated + dithered to a palette']], show: v => v.fill === 'heat' || v.fill === 'linear' },
    { key: 'renderPalette', type: 'select', label: 'Dither palette', def: 'heat', options: [...PAL_OPTS, ['stops', 'Gradient colours']], show: v => v.fill !== 'none' && v.fill !== 'solid' && v.fillRender === 'palette' },
    { key: 'spread', label: 'Dither strength', min: 0, max: 1, step: .01, def: .35, show: v => v.fill !== 'none' && v.fill !== 'solid' && v.fillRender === 'palette' },
    { key: 'grain', label: 'Grain', min: 0, max: 1, step: .01, def: .55, show: v => v.fill === 'heat' || v.fill === 'linear', hint: 'The site uses 0.55' },
  ] },
  { title: 'Pixel edge (where the fill shows)', controls: [
    { key: 'region', type: 'select', label: 'Pixelate', def: 'top', options: [['full', 'Nothing (solid area)'], ['top', 'Top edge'], ['bottom', 'Bottom edge'], ['both', 'Top + bottom'], ['left', 'Left edge'], ['right', 'Right edge'], ['edges', 'All four edges'], ['radial', 'Radial (dissolve outward)'], ['scatter', 'Full area (even dissolve)']], show: v => v.fill !== 'none' },
    { key: 'rows', label: 'Edge depth', min: 1, max: 60, step: 1, def: 7, unit: ' rows', show: v => v.fill !== 'none' && !['full', 'scatter'].includes(v.region) },
    { key: 'amount', label: 'Fill amount', min: 0, max: 1, step: .01, def: .5, show: v => v.fill !== 'none' && v.region === 'scatter' },
    { key: 'curve', label: 'Falloff curve', min: .3, max: 5, step: .05, def: 2, show: v => v.fill !== 'none' && v.region !== 'full' },
    { key: 'density', label: 'Density', min: .2, max: 2, step: .01, def: 1.05, show: v => v.fill !== 'none' && v.region !== 'full' },
    { key: 'dither', type: 'select', label: 'Pattern', def: 'clumped', options: DITHER, show: v => v.fill !== 'none' && v.region !== 'full' },
    { key: 'clump', label: 'Clump width', min: 1, max: 12, step: 1, def: 3, show: v => (v.fill !== 'none' && v.region !== 'full' && v.dither === 'clumped') || (v.pxOn && v.pxDither === 'clumped') },
    { key: 'seed', type: 'seed', label: 'Seed', def: 7, show: v => v.fill !== 'none' },
  ] },
  { title: 'Pixel squares (scattered colour)', controls: [
    { key: 'pxOn', type: 'toggle', label: 'Add pixel squares', def: false },
    { key: 'pxFrom', type: 'select', label: 'Rise from', def: 'bottom', options: [['bottom', 'Bottom'], ['top', 'Top'], ['left', 'Left'], ['right', 'Right'], ['center', 'Centre'], ['corners', 'Corners'], ['all', 'Everywhere']], show: v => v.pxOn },
    { key: 'pxStart', label: 'Starts at', min: 0, max: .95, step: .01, def: 0, show: v => v.pxOn && v.pxFrom !== 'all', hint: '0 = across the whole area, 0.6 = only the last 40 %' },
    { key: 'pxCurve', label: 'Falloff curve', min: .3, max: 5, step: .05, def: 3, show: v => v.pxOn },
    { key: 'pxDensity', label: 'Density', min: .05, max: 2, step: .01, def: 1.15, show: v => v.pxOn },
    { key: 'pxDither', type: 'select', label: 'Pattern', def: 'noise', options: DITHER, show: v => v.pxOn },
    { key: 'pxSparsity', label: 'Thin out', min: 0, max: .95, step: .01, def: 0, show: v => v.pxOn },
    { key: 'pxPalette', type: 'palette', label: 'Colours', def: ['#B9C3FF', '#7C8DFF', '#2D36FF', '#1A18FF'], show: v => v.pxOn },
    { key: 'pxColor', type: 'select', label: 'Colour order', def: 'random', options: [['random', 'Random'], ['depth', 'By depth'], ['diagonal', 'Diagonal stripes']], show: v => v.pxOn },
    { key: 'accent', type: 'color', label: 'Accent', def: SITE.coral, show: v => v.pxOn },
    { key: 'accentRate', label: 'Accent amount', min: 0, max: .2, step: .001, def: .012, show: v => v.pxOn },
    { key: 'pxSeed', type: 'seed', label: 'Seed', def: 5, show: v => v.pxOn },
  ] },
];

export const IMAGE = [
  { title: 'Grid', controls: [
    { key: 'cols', label: 'Squares across', min: 8, max: 320, step: 1, def: 64 },
    { key: 'aspect', type: 'select', label: 'Shape', def: 'source', options: [['source', 'Same as image'], ['1:1', '1:1'], ['4:3', '4:3 (cards)'], ['3:2', '3:2'], ['16:9', '16:9'], ['4:5', '4:5'], ['3:4', '3:4'], ['9:16', '9:16']] },
    { key: 'fit', type: 'select', label: 'Fit', def: 'cover', options: [['cover', 'Fill (crop)'], ['contain', 'Fit (no crop)']], show: v => v.aspect !== 'source' },
    { key: 'cell', label: 'Square size (export)', min: 1, max: 40, step: 1, def: 12, unit: 'px' },
  ] },
  { title: 'Adjust', controls: [
    { key: 'brightness', label: 'Brightness', min: -.5, max: .5, step: .01, def: 0 },
    { key: 'contrast', label: 'Contrast', min: -.8, max: 1.5, step: .01, def: .1 },
    { key: 'saturation', label: 'Saturation', min: -1, max: 1.5, step: .01, def: 0 },
  ] },
  { title: 'Colours', controls: [
    { key: 'palette', type: 'select', label: 'Palette', def: 'auto', options: [['auto', 'From the image (auto)'], ...PAL_OPTS, ['custom', 'Custom']] },
    { key: 'colors', label: 'Number of colours', min: 2, max: 32, step: 1, def: 10, show: v => v.palette === 'auto' },
    { key: 'custom', type: 'palette', label: 'Custom colours', def: ['#0D0E1C', '#2D36FF', '#FF5E55', '#F4F2EE'], show: v => v.palette === 'custom' },
    { key: 'dither', type: 'select', label: 'Dither', def: 'bayer4', options: [['none', 'None (flat)'], ['bayer4', 'Bayer 4×4 (site style)'], ['bayer8', 'Bayer 8×8'], ['floyd', 'Floyd–Steinberg (photo)']] },
    { key: 'strength', label: 'Dither strength', min: 0, max: 1.5, step: .01, def: .6, show: v => v.dither !== 'none' },
    { key: 'seed', type: 'seed', label: 'Seed', def: 1, show: v => v.palette === 'auto' },
  ] },
  { title: 'Clean-up', controls: [
    { key: 'keyBg', type: 'toggle', label: 'Remove background', def: false, hint: 'Removes the colour found in the corners' },
    { key: 'tolerance', label: 'Tolerance', min: .02, max: .6, step: .01, def: .15, show: v => v.keyBg },
    { key: 'despeckle', type: 'toggle', label: 'Remove stray pixels', def: true },
    { key: 'outline', type: 'toggle', label: 'Outline shapes', def: false, hint: 'Needs empty space around the subject (use Remove background)' },
    { key: 'outlineColor', type: 'color', label: 'Outline colour', def: '#0D0E1C', show: v => v.outline },
  ] },
  { title: 'Ground', controls: [
    { key: 'ground', type: 'color', label: 'Background', def: SITE.paper },
    { key: 'transparent', type: 'toggle', label: 'Transparent', def: false },
    { key: 'band', type: 'toggle', label: 'Pixel band at the bottom', def: false, hint: 'The dithered band from the site\'s service cards' },
    { key: 'bandColor', type: 'color', label: 'Band colour', def: '#F3C9A4', show: v => v.band },
    { key: 'bandStart', label: 'Band starts at', min: 0, max: .95, step: .01, def: .61, show: v => v.band },
    { key: 'bandDensity', label: 'Band density', min: .2, max: 2, step: .01, def: .71, show: v => v.band },
  ] },
];

export const SCHEMAS = { field: FIELD, image: IMAGE };

export function defaults(mode) {
  const o = {}; for (const g of SCHEMAS[mode]) for (const c of g.controls) if ('def' in c) o[c.key] = Array.isArray(c.def) ? [...c.def] : c.def; return o;
}
const HEX = /^#[0-9a-f]{6}$/i;
/** Fill a partial settings object with defaults and clamp it, so presets, imports and old saves are always valid. */
export function normalize(mode, p = {}) {
  const o = defaults(mode);
  for (const g of SCHEMAS[mode]) for (const c of g.controls) {
    if (!('def' in c)) continue; const v = p?.[c.key];
    if (c.type === 'color') { if (typeof v === 'string' && HEX.test(v)) o[c.key] = v.toLowerCase(); }
    else if (c.type === 'palette') { if (Array.isArray(v)) o[c.key] = v.filter(x => typeof x === 'string' && HEX.test(x)).map(x => x.toLowerCase()).slice(0, 32); }
    else if (c.type === 'toggle') { if (typeof v === 'boolean') o[c.key] = v; }
    else if (c.type === 'select') { if (c.options.some(([k]) => k === v)) o[c.key] = v; }
    else if (c.type === 'seed') { if (Number.isInteger(v)) o[c.key] = v; }
    else if (typeof v === 'number' && isFinite(v)) o[c.key] = Math.min(c.max, Math.max(c.min, v));
  }
  return o;
}
