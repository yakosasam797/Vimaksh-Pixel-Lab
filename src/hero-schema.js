// Every control of the hero scene, in the same format as Pixel Lab's src/schema.js:
// groups { title, basic?, show?, controls[] }; controls { key, type?, label, def, min/max/step, options, show, half, ui, hint }.
// type defaults to a slider. 'sizes' sets width + height. 'textarea' is multi-line text.
const light = v => v.theme !== 'dark';

export const HERO = [
  { title: 'Design', basic: true, controls: [
    { key: 'size', type: 'sizes', label: 'Size', options: [
      ['Website hero', 1440, 900], ['LinkedIn profile', 1584, 396], ['LinkedIn company', 1128, 191], ['X header', 1500, 500],
      ['YouTube banner', 2560, 1440], ['16:9', 1920, 1080], ['Square', 1080, 1080], ['4:5 post', 1080, 1350], ['Story 9:16', 1080, 1920]] },
    { key: 'width', label: 'Width', min: 100, max: 4000, step: 1, def: 1440, unit: 'px', half: true },
    { key: 'height', label: 'Height', min: 100, max: 4000, step: 1, def: 900, unit: 'px', half: true },
    { key: 'fieldOn', type: 'toggle', label: 'Pixel field', def: true },
    { key: 'markOn', type: 'toggle', label: 'Vimaksh mark', def: true },
    { key: 'textOn', type: 'toggle', label: 'Text', def: true },
    { key: 'transparent', type: 'toggle', label: 'Transparent background', def: false, hint: 'On: no paper, pattern or grain, only the pixels and text' },
  ] },
  { title: 'Text', show: v => v.textOn, controls: [
    { key: 'headline', type: 'textarea', label: 'Headline', def: 'We turn <what if?> into products, platforms and experiments you can actually use.', hint: 'Type < and > to get the red brackets. A new line breaks the line.' },
    { key: 'bracketStyle', type: 'select', ui: 'chips', label: 'Brackets', def: 'highlight', options: [['highlight', 'Red words'], ['brackets', 'Red brackets'], ['plain', 'Plain']], hint: 'Red words: <what if?> all red. Red brackets: only < and > red.' },
    { key: 'textSize', label: 'Size', min: 12, max: 200, step: 1, def: 48, unit: 'px', half: true },
    { key: 'textWidth', label: 'Max width', min: 100, max: 3000, step: 10, def: 560, unit: 'px', half: true },
    { key: 'textX', label: 'Left', min: 0, max: 3000, step: 1, def: 40, unit: 'px', half: true },
    { key: 'textY', label: 'Top', min: 0, max: 3000, step: 1, def: 110, unit: 'px', half: true },
    { key: 'lineHeight', label: 'Line height', min: .8, max: 1.6, step: .01, def: 1.04 },
    { key: 'labelOn', type: 'toggle', label: 'Small label above', def: true },
    { key: 'label', type: 'text', label: 'Label', def: 'Boil the Ocean.', show: v => v.labelOn },
    { key: 'labelChev', type: 'toggle', label: 'Red > before the label', def: true, show: v => v.labelOn },
    { key: 'labelSize', label: 'Label size', min: 8, max: 40, step: 1, def: 11, unit: 'px', half: true, show: v => v.labelOn },
    { key: 'labelGap', label: 'Gap below', min: 0, max: 80, step: 1, def: 18, unit: 'px', half: true, show: v => v.labelOn },
  ] },
  { title: 'Mark', show: v => v.markOn, controls: [
    { key: 'markX', label: 'Position across', min: 0, max: 1, step: .005, def: .6, hint: '0 = left edge, 1 = right edge (centre of the mark)' },
    { key: 'markY', label: 'Position down', min: 0, max: 1, step: .005, def: .52 },
    { key: 'markSize', label: 'Size', min: .1, max: 1.5, step: .01, def: .64, hint: 'As a share of the shorter side. The site uses 0.64.' },
    { key: 'cells', label: 'Squares across the mark', min: 16, max: 160, step: 1, def: 56, hint: 'More = finer pixels. The site uses 56.' },
    { key: 'reveal', label: 'Built', min: 0, max: 1, step: .01, def: 1, hint: 'How much of the mark has assembled. 1 = complete.' },
    { key: 'shimmer', label: 'Edge shimmer', min: 0, max: 1.5, step: .01, def: .55 },
    { key: 'markMargin', label: 'Clear space around it', min: 0, max: 8, step: .5, def: 2.5, unit: ' squares' },
  ] },
  { title: 'Pixel field', show: v => v.fieldOn, controls: [
    { key: 'fieldStyle', type: 'select', ui: 'chips', label: 'Squares show', def: 'chevrons', options: [['chevrons', '> < chevrons'], ['squares', 'Squares'], ['dots', 'Dots']] },
    { key: 'fieldAmount', label: 'Amount', min: 0, max: 1, step: .01, def: .5, hint: 'How much of the area the field covers' },
    { key: 'fieldScaleX', label: 'Stretch across', min: .2, max: 6, step: .05, def: 1.6, half: true },
    { key: 'fieldScaleY', label: 'Stretch down', min: .2, max: 10, step: .05, def: 4.2, half: true },
    { key: 'fieldWarp', label: 'Swirl', min: 0, max: 6, step: .05, def: 2.2 },
    { key: 'fieldOffsetX', label: 'Move across', min: -20, max: 20, step: .01, def: 0, half: true },
    { key: 'fieldOffsetY', label: 'Move down', min: -20, max: 20, step: .01, def: 0, half: true },
    { key: 'textFade', label: 'Clear under text', min: 0, max: 1, step: .01, def: .42 },
  ] },
  { title: 'Motion', controls: [
    { key: 'time', label: 'Frame', min: 0, max: 400, step: .01, def: 12, hint: 'Which moment of the flow a still shows. Change it to get a different field shape.' },
    { key: 'speed', label: 'Flow speed', min: 0, max: 4, step: .01, def: 1, hint: 'Live preview and video. The site runs at 1 (0.5 with reduced motion).' },
    { key: 'buildTime', label: 'Mark build time', min: .2, max: 8, step: .1, def: 2.2, unit: ' s' },
    { key: 'videoSeconds', label: 'Video length', min: 2, max: 30, step: 1, def: 8, unit: ' s', half: true },
    { key: 'videoScale', label: 'Video size', min: 1, max: 3, step: 1, def: 2, unit: '×', half: true, hint: '2× keeps the small chevrons crisp. Big designs record a bit smaller (up to about 2.6 megapixels), because the browser’s recorder can’t keep up beyond that.' },
  ] },
  { title: 'Colours', controls: [
    { key: 'bg', type: 'color', label: 'Background', def: '#F4F2EE', half: true, show: v => !v.transparent },
    { key: 'textColor', type: 'color', label: 'Text', def: '#0B0A14', half: true },
    { key: 'labelColor', type: 'color', label: 'Label', def: '#6B5B5E', half: true },
    { key: 'accent', type: 'color', label: 'Red (brackets)', def: '#E42114', half: true },
    { key: 'cGlyph', type: 'color', label: 'Chevrons', def: '#2D36FF', half: true },
    { key: 'cMist', type: 'color', label: 'Behind chevrons', def: '#DDE4FF', half: true },
    { key: 'cCoral', type: 'color', label: 'Mark arrows', def: '#FF5E55', half: true },
    { key: 'cCoralD', type: 'color', label: '… square lines', def: '#E14A42', half: true },
    { key: 'cRed', type: 'color', label: 'Red arrow', def: '#E42114', half: true },
    { key: 'cRedD', type: 'color', label: '… square lines', def: '#B5180E', half: true },
  ] },
  { title: 'Texture', controls: [
    { key: 'patternOn', type: 'toggle', label: 'Dot and cross pattern', def: true, show: v => !v.transparent },
    { key: 'patternColor', type: 'color', label: 'Pattern colour', def: '#2C1412', show: v => v.patternOn && !v.transparent },
    { key: 'patternStrength', label: 'Pattern strength', min: 0, max: 3, step: .05, def: 1, show: v => v.patternOn && !v.transparent },
    { key: 'dotAlpha', label: 'Dots', min: 0, max: 1, step: .01, def: .1, half: true, show: v => v.patternOn && !v.transparent },
    { key: 'crossAlpha', label: 'Crosses', min: 0, max: 1, step: .01, def: .2, half: true, show: v => v.patternOn && !v.transparent },
    { key: 'grain', label: 'Film grain', min: 0, max: 1, step: .01, def: .22, show: v => !v.transparent, hint: 'The site hero uses 0.22' },
  ] },
];

/** Defaults for every key. */
export const heroDefaults = () => Object.fromEntries(HERO.flatMap(g => g.controls).filter(c => 'def' in c).map(c => [c.key, structuredClone(c.def)]));
