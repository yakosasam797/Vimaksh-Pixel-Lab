// Built-in presets. Each is partial: anything left out uses the default from schema.js.
// The "(site)" presets reproduce work.vimaksh.in; the LinkedIn ones reproduce the exported banners.

export const DARK = {
  bg: '#0F1020', textColor: '#F4F5FF', labelColor: '#9AA0C8', patternColor: '#DDE4FF', dotAlpha: .06, crossAlpha: .14,
  cMist: '#1A1D45', cGlyph: '#5D6BFF', cCoralD: '#C7423B', cRedD: '#8F130B',
};
export const LIGHT = {
  bg: '#F4F2EE', textColor: '#0B0A14', labelColor: '#6B5B5E', patternColor: '#2C1412', dotAlpha: .1, crossAlpha: .2,
  cMist: '#DDE4FF', cGlyph: '#2D36FF', cCoralD: '#E14A42', cRedD: '#B5180E',
};

const site = { width: 1440, height: 900, markX: .6, markY: .52, markSize: .64, cells: 56, textOn: true, labelOn: true, label: 'Boil the Ocean.',
  headline: 'We turn <what if?> into products, platforms and experiments you can actually use.', bracketStyle: 'highlight',
  textX: 40, textY: 110, textSize: 48, textWidth: 560, time: 12 };
const linkedin = { width: 1584, height: 396, markX: .7, markY: .5, markSize: .86, cells: 56, textOn: true, labelOn: false,
  headline: '<Boil the Ocean.>', bracketStyle: 'brackets', textX: 56, textY: 46, textSize: 56, textWidth: 900, time: 13.7, speed: .5 };

export const HERO_PRESETS = {
  'Website hero (site, light)': { ...LIGHT, ...site },
  'Website hero (site, dark)': { ...DARK, ...site },
  'LinkedIn profile <Boil the Ocean.> light': { ...LIGHT, ...linkedin },
  'LinkedIn profile <Boil the Ocean.> dark': { ...DARK, ...linkedin },
  'LinkedIn company page': { ...LIGHT, ...linkedin, width: 1128, height: 191, markX: .72, markSize: .9, textX: 40, textY: 30, textSize: 40 },
  'X header': { ...LIGHT, ...linkedin, width: 1500, height: 500, markX: .7, markSize: .8, textX: 60, textY: 60, textSize: 64 },
  'Story 9:16, mark low': { ...DARK, ...site, width: 1080, height: 1920, markX: .5, markY: .68, markSize: .78, textX: 72, textY: 180, textSize: 76, textWidth: 900 },
  'Pattern only': { ...LIGHT, width: 1920, height: 1080, markOn: false, textOn: false },
  'Mark only, transparent': { ...LIGHT, width: 1080, height: 1080, fieldOn: false, textOn: false, transparent: true, markX: .5, markY: .5, markSize: .8 },
};
