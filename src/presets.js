// Built-in presets. The "(site)" ones reproduce graphics that are on the Vimaksh website today, with the same seeds.
// Each preset is partial: anything left out uses the default from schema.js.
import { PALETTES, SITE, mix } from './engine/core.js';
import { HERO_PRESETS } from './hero-presets.js';

const ERP = SITE.erp, B = PALETTES.blues.colors;
export const BUILTIN = {
  field: {
    'Footer band (site)': { width: 1440, height: 520, cell: 14, transparent: true, ground: SITE.night, fill: 'heat', fillRender: 'smooth', grain: .55, region: 'top', rows: 7, curve: 2, density: 1.05, dither: 'clumped', clump: 3, seed: 7, pxOn: false },
    'Section edge, paper (site)': { width: 1440, height: 98, cell: 14, transparent: true, fill: 'solid', solid: SITE.paper, region: 'top', rows: 7, curve: 2, density: 1.05, dither: 'clumped', seed: 3, pxOn: false },
    'Section edge, night (site)': { width: 1440, height: 98, cell: 14, transparent: true, fill: 'solid', solid: SITE.night, region: 'top', rows: 7, curve: 2, density: 1.05, dither: 'clumped', seed: 4, pxOn: false },
    'Blue pixel field (site stats)': { width: 360, height: 264, cell: 12, transparent: false, ground: SITE.card, fill: 'none', pxOn: true, pxFrom: 'bottom', pxStart: 0, pxCurve: 3, pxDensity: 1.15, pxDither: 'noise', pxSparsity: 0, pxPalette: B.slice(1), pxColor: 'random', accent: SITE.coral, accentRate: .012, pxSeed: 5 },
    'Card ground, ERP orange (site)': { width: 480, height: 360, cell: 10, transparent: false, ground: mix(ERP, '#FFFFFF', .84), fill: 'none', pxOn: true, pxFrom: 'bottom', pxStart: 22 / 36, pxCurve: 1, pxDensity: 1 / 1.4, pxDither: 'bayer4', pxSparsity: 0, pxPalette: [mix(ERP, '#FFFFFF', .68)], accentRate: 0 },
    'Portrait band, blue (site)': { width: 400, height: 500, cell: 10, transparent: false, ground: '#DDE4FF', fill: 'none', pxOn: true, pxFrom: 'bottom', pxStart: .6, pxCurve: 1, pxDensity: 1 / 1.6, pxDither: 'bayer4', pxSparsity: .55, pxPalette: B.slice(1, 4), pxColor: 'diagonal', accentRate: 0, pxSeed: 1 },
    'Heat poster, pixelated': { width: 1080, height: 1350, transparent: true, cell: 18, fill: 'heat', fillRender: 'palette', renderPalette: 'heatField', spread: .3, grain: 0, region: 'full', pxOn: false },
    'Heat dissolve': { width: 1440, height: 640, cell: 16, transparent: true, ground: SITE.night, fill: 'heat', fillRender: 'smooth', grain: .55, region: 'scatter', amount: .62, curve: 1, density: 1, dither: 'clumped', seed: 11, pxOn: false },
    'Heat, both edges': { width: 1440, height: 420, cell: 14, transparent: true, ground: SITE.paper, fill: 'heat', fillRender: 'smooth', grain: .55, region: 'both', rows: 8, curve: 2, density: 1.05, dither: 'clumped', seed: 21, pxOn: false },
    'Dusk sky bands': { width: 1344, height: 512, transparent: true, cell: 8, fill: 'linear', stops: PALETTES.heat.colors, angle: 180, fillRender: 'palette', renderPalette: 'heat', spread: .9, grain: 0, region: 'full', pxOn: false },
    'Radial heat glow': { width: 1080, height: 1080, cell: 18, transparent: true, ground: SITE.paper, fill: 'heat', fillRender: 'cells', grain: .3, region: 'radial', rows: 14, curve: 1.6, density: 1.05, dither: 'clumped', seed: 2, pxOn: false },
    'Blue rain from top': { width: 1440, height: 400, cell: 12, transparent: false, ground: SITE.night, fill: 'none', pxOn: true, pxFrom: 'top', pxStart: 0, pxCurve: 2.4, pxDensity: 1, pxDither: 'clumped', pxPalette: B, pxColor: 'depth', accent: SITE.coral, accentRate: .006, pxSeed: 9 },
  },
  image: {
    'Site style, auto colours': { cols: 64, palette: 'auto', colors: 10, dither: 'bayer4', strength: .6, despeckle: true },
    'Royal blues': { cols: 64, palette: 'blues', dither: 'bayer4', strength: .8, contrast: .2 },
    'Heat': { cols: 64, palette: 'heat', dither: 'bayer4', strength: .7, contrast: .15 },
    'ERP card (warm + band)': { cols: 48, aspect: '4:3', fit: 'contain', palette: 'warm', dither: 'none', keyBg: true, tolerance: .18, despeckle: true, ground: mix(ERP, '#FFFFFF', .84), band: true, bandColor: mix(ERP, '#FFFFFF', .68), bandStart: 22 / 36, bandDensity: 1 / 1.4 },
    'Desk-scene palette': { cols: 84, palette: 'desk', dither: 'none', despeckle: true },
    'Portrait (team photo)': { cols: 40, aspect: '4:5', fit: 'cover', palette: 'auto', colors: 8, dither: 'none', contrast: .25, despeckle: true },
    'Ink & paper': { cols: 96, palette: 'ink', dither: 'bayer8', strength: 1, contrast: .3 },
    'Photo, smooth (Floyd–Steinberg)': { cols: 160, palette: 'auto', colors: 16, dither: 'floyd', strength: .85, despeckle: false },
  },
};

BUILTIN.icons = {
  'Electric blue (clear)': {},
  'Night on mist': { color: '#15172B', transparent: false, bg: '#E2E6F6' },
  'Ink on paper (site)': { color: '#2C1412', transparent: false, bg: SITE.paper },
  'Coral shadow': { color: SITE.night, shadow: true, shadowColor: SITE.coral, shadowX: 1, shadowY: 1, transparent: false, bg: SITE.paper },
  'Dithered blues': { color: '#1A18FF', fill: 'dither', fillColor: '#7C8DFF', ditherAmount: .5, transparent: false, bg: '#DDE4FF' },
  'Bold red': { color: SITE.red, weight: 'bold' },
  'Night mode': { color: '#DDE4FF', shadow: true, shadowColor: '#2D36FF', transparent: false, bg: SITE.night },
  'Heat tile': { color: '#FFFFFF', fill: 'solid', fillColor: SITE.coral, transparent: false, bg: SITE.red, pad: 2 },
};

// Hero scene (work.vimaksh.in hero): presets from hero-scene-kit.
BUILTIN.hero = HERO_PRESETS;

const key = mode => 'vimaksh-pixel-lab:presets:' + mode;
export const userPresets = mode => { try { return JSON.parse(localStorage.getItem(key(mode))) || {}; } catch { return {}; } };
export const saveUserPreset = (mode, name, v) => { const u = userPresets(mode); u[name] = v; localStorage.setItem(key(mode), JSON.stringify(u)); };
export const deleteUserPreset = (mode, name) => { const u = userPresets(mode); delete u[name]; localStorage.setItem(key(mode), JSON.stringify(u)); };
