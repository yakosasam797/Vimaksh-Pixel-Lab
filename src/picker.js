// The colour picker card: saturation/brightness square, hue bar, a hex box you can type or paste into, RGB boxes,
// an eyedropper (where the browser has one), brand swatches and recently used colours.
// One shared card; swatch(...) makes the little colour button that opens it.

const BRAND = ['#E42114', '#FF5E55', '#9C2B5A', '#5A0C12', '#1A18FF', '#2D36FF', '#7C8DFF', '#DDE4FF', '#0D0E1C', '#2C1412', '#F4F2EE', '#FFFFFF'];
const RECENT_KEY = 'vimaksh-pixel-lab:recentColours';

export const parseHex = s => {
  let v = String(s ?? '').trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{3}$/.test(v)) v = v.replace(/./g, ch => ch + ch);
  return /^[0-9a-f]{6}$/.test(v) ? '#' + v : null;
};
const toRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const toHex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx];
}
function hsvToRgb(h, s, v) {
  const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return [f(5) * 255, f(3) * 255, f(1) * 255];
}
const recent = () => { try { return JSON.parse(localStorage.getItem(RECENT_KEY)) || []; } catch { return []; } };
const remember = h => { try { localStorage.setItem(RECENT_KEY, JSON.stringify([h, ...recent().filter(x => x !== h)].slice(0, 12))); } catch {} };

const mk = (tag, cls, props = {}) => Object.assign(document.createElement(tag), cls ? { className: cls } : {}, props);

let card, sv, svDot, hue, hueDot, hexIn, rgbIn, recentRow, cur = null;
let H = 0, S = 0, V = 0;

function build() {
  card = mk('div', 'cpick', { hidden: true });
  sv = mk('div', 'cp-sv'); svDot = mk('i'); sv.append(svDot);
  hue = mk('div', 'cp-hue'); hueDot = mk('i'); hue.append(hueDot);
  const drop = mk('button', 'cp-drop', { type: 'button', title: 'Pick a colour from the screen', innerHTML: '<svg viewBox="0 0 16 16" width="15" height="15"><path d="M11.5 1.5a2 2 0 0 1 2.9 2.9l-1.7 1.7.7.7-1.4 1.4-.7-.7-5.6 5.6H3.2v-2.5l5.6-5.6-.7-.7 1.4-1.4.7.7z" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>' });
  drop.hidden = !('EyeDropper' in window);
  drop.onclick = async () => { try { const r = await new window.EyeDropper().open(); setHex(r.sRGBHex, true); } catch {} };
  const chip = mk('span', 'cp-chip');
  hexIn = mk('input', 'cp-hex', { spellcheck: false, maxLength: 7, title: 'Type or paste a hex code' });
  hexIn.oninput = () => { const v = parseHex(hexIn.value); if (v) setHex(v, false, true); };
  hexIn.onkeydown = e => { if (e.key === 'Enter') close(); };
  hexIn.onblur = () => { if (cur) paintInputs(); };
  rgbIn = ['R', 'G', 'B'].map(() => mk('input', 'cp-num', { inputMode: 'numeric', maxLength: 3 }));
  rgbIn.forEach(inp => { inp.oninput = () => { const v = rgbIn.map(i => +i.value); if (v.every(n => Number.isFinite(n))) setHex(toHex(...v), false, false, inp); }; inp.onkeydown = e => { if (e.key === 'Enter') close(); }; });
  const row = mk('div', 'cp-row'); row.append(drop, chip, hue);
  const vals = mk('div', 'cp-vals');
  const hexWrap = mk('label', 'cp-field cp-hexf'); hexWrap.append(hexIn, mk('span', '', { textContent: 'Hex' }));
  vals.append(hexWrap, ...rgbIn.map((inp, i) => { const l = mk('label', 'cp-field'); l.append(inp, mk('span', '', { textContent: 'RGB'[i] })); return l; }));
  const brand = mk('div', 'cp-sw'); brand.append(...BRAND.map(c => swatchBtn(c)));
  recentRow = mk('div', 'cp-sw');
  card.append(sv, row, vals, mk('div', 'cp-cap', { textContent: 'Brand' }), brand, mk('div', 'cp-cap cp-rc', { textContent: 'Recent' }), recentRow);
  document.body.append(card);

  drag(sv, (x, y) => { S = x; V = 1 - y; fromHsv(); });
  drag(hue, x => { H = Math.min(359.9, x * 360); fromHsv(); });
  addEventListener('pointerdown', e => { if (!card.hidden && !card.contains(e.target) && e.target !== cur?.anchor) close(); }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !card.hidden) { cur && setHex(cur.start, false); close(); } });
  addEventListener('resize', () => !card.hidden && place());
  document.addEventListener('scroll', () => !card.hidden && place(), true);
}
function swatchBtn(c) {
  const b = mk('button', '', { type: 'button', title: c, style: `background:${c}` });
  b.onclick = () => setHex(c.toLowerCase(), true);
  return b;
}
function drag(elm, fn) {
  const go = e => { const r = elm.getBoundingClientRect(); fn(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))); };
  elm.addEventListener('pointerdown', e => { e.preventDefault(); elm.setPointerCapture(e.pointerId); go(e); elm.onpointermove = go; });
  elm.addEventListener('pointerup', () => { elm.onpointermove = null; });
}
function fromHsv() { const h = toHex(...hsvToRgb(H, S, V)); emit(h); paintAll(); }
function setHex(h, keepHsv = false, fromHexBox = false, skip = null) {
  const [r, g, b] = toRgb(h), [hh, ss, vv] = rgbToHsv(r, g, b);
  if (ss > 0 && vv > 0) H = hh; S = ss; V = vv;   // keep the hue when the colour is grey/black
  emit(h); paintAll(fromHexBox ? hexIn : skip);
}
function emit(h) { if (!cur || h === cur.value) return; cur.value = h; cur.onInput(h); }
function paintAll(skip) {
  sv.style.background = `linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,hsl(${H},100%,50%))`;
  svDot.style.left = S * 100 + '%'; svDot.style.top = (1 - V) * 100 + '%'; svDot.style.background = cur.value;
  hueDot.style.left = H / 360 * 100 + '%'; hueDot.style.background = `hsl(${H},100%,50%)`;
  card.querySelector('.cp-chip').style.background = cur.value;
  paintInputs(skip);
}
function paintInputs(skip) {
  if (skip !== hexIn) hexIn.value = cur.value;   // only the box being typed in is left alone
  toRgb(cur.value).forEach((v, i) => { if (rgbIn[i] !== skip) rgbIn[i].value = v; });
}
function place() {
  const r = cur.anchor.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight;
  let x = r.left, y = r.bottom + 6;
  if (x + w > innerWidth - 8) x = innerWidth - w - 8;
  if (y + h > innerHeight - 8) y = Math.max(8, r.top - h - 6);
  card.style.left = Math.max(8, x) + 'px'; card.style.top = y + 'px';
}
function close() {
  if (!cur) return;
  const c = cur; cur = null; card.hidden = true;
  if (c.value !== c.start) { remember(c.value); c.onCommit(c.value); }
}

/** Open the card for a colour. onInput fires live while dragging/typing, onCommit once when the card closes. */
export function openPicker(anchor, value, onInput, onCommit) {
  if (!card) build();
  if (cur) { if (cur.anchor === anchor) return close(); close(); }
  const v = parseHex(value) || '#000000';
  cur = { anchor, value: v, start: v, onInput, onCommit };
  const [h, s, b] = rgbToHsv(...toRgb(v)); H = h; S = s; V = b;
  recentRow.textContent = ''; const rc = recent(); recentRow.append(...rc.map(swatchBtn));
  recentRow.hidden = card.querySelector('.cp-rc').hidden = !rc.length;
  card.hidden = false; paintAll(); place();
  hexIn.focus(); hexIn.select();
}

/** A colour button (replaces <input type=color>). get() returns the hex; set(hex) applies live; commit() saves. */
export function swatch(get, set, commit, title = 'Click to change the colour') {
  const b = mk('button', 'swatch', { type: 'button', title });
  b.paint = () => { b.style.setProperty('--c', get() || 'transparent'); };
  b.onclick = e => { e.stopPropagation(); openPicker(b, get(), h => { set(h); b.paint(); }, () => commit()); };
  b.paint();
  return b;
}
