// Vimaksh Pixel Lab: app shell. Left: presets, variations, image, export. Centre: live preview. Right: controls.
import { store } from './store.js';
import { SCHEMAS, defaults } from './schema.js';
import { BUILTIN, userPresets, saveUserPreset, deleteUserPreset } from './presets.js';
import { PALETTES } from './engine/core.js';
import { renderField } from './engine/field.js';
import { renderImage } from './engine/image.js';
import { exportPNG, exportSVG, exportJSON, exportCode } from './export.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.flat().filter(k => k != null && k !== false)); return e; };
const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('vimaksh-pixel-lab:' + k)); localStorage.setItem('vimaksh-pixel-lab:' + k, JSON.stringify(v)); } catch { return null; } };
const fmt = (c, v) => (c.step >= 1 ? String(Math.round(v)) : (+v).toFixed(Math.max(0, Math.min(3, -Math.floor(Math.log10(c.step)))))) + (c.unit ?? '');
let presetName = LS('preset') || { field: 'Footer band (site)', image: 'Site style, auto colours' };
const setPresetName = n => { presetName[store.s.mode] = n; LS('preset', presetName); };

// ----- Image source (Mode B): samples, uploads (kept in IndexedDB so a reload keeps your image) ---------------------
const SAMPLES = [['vimaksh-logo.png', 'Vimaksh logo'], ['portrait-1.jpg', 'Portrait'], ['portrait-2.jpg', 'Portrait 2'], ['desk-scene.png', 'Desk scene (site)'], ['erp-card.png', 'ERP card (site)']];
const idb = (() => {
  let p; const db = () => (p ??= new Promise((res, rej) => { const r = indexedDB.open('vimaksh-pixel-lab', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const tx = async (mode, fn) => { const d = await db(); return new Promise(res => { const t = d.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => res(q?.result); t.onerror = () => res(null); }); };
  return { get: k => tx('readonly', s => s.get(k)), set: (k, v) => tx('readwrite', s => s.put(v, k)) };
})();
let img = null, imgSrc = LS('image') || { kind: 'sample', file: SAMPLES[0][0] };
const loadImage = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not open that image')); i.src = src; });
async function useSample(file) { img = await loadImage('/samples/' + file); imgSrc = { kind: 'sample', file }; LS('image', imgSrc); buildLeft(); schedule(); }
async function useFile(f) {
  if (!f || !f.type.startsWith('image/')) return alert('Please choose an image file (PNG, JPG, WebP, GIF, SVG).');
  try { img = await loadImage(URL.createObjectURL(f)); } catch (e) { return alert(e.message); }
  imgSrc = { kind: 'upload', name: f.name }; LS('image', imgSrc); idb.set('upload', f);
  if (store.s.mode !== 'image') store.setMode('image'); else { buildLeft(); schedule(); }
}
async function restoreImage() {
  if (imgSrc.kind === 'upload') { const b = await idb.get('upload'); if (b) { try { img = await loadImage(URL.createObjectURL(b)); return; } catch {} } imgSrc = { kind: 'sample', file: SAMPLES[0][0] }; }
  img = await loadImage('/samples/' + imgSrc.file);
}

// ----- Preview -----------------------------------------------------------------------------------------------------
const out = $('out'), view = $('view'), frames = $('frames');
let zoom = LS('zoom') ?? 'fit', raf = 0, last = null;
const orig = el('img', { alt: 'Original image' });
function schedule() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); }
function render() {
  const mode = store.s.mode, S = store.v, t0 = performance.now();
  let r, note = '';
  if (mode === 'field') {
    const area = S.width * S.height, sc = area > 2.6e6 ? Math.sqrt(2.6e6 / area) : 1;   // keep huge canvases responsive
    r = renderField(S, sc); r.logicalW = S.width; r.logicalH = S.height;
    if (sc < 1) note = ` · preview at ${Math.round(sc * 100)} % (exports are full size)`;
  } else {
    if (!img) { $('info').textContent = 'Loading image…'; return; }
    r = renderImage(img, S, 1); r.logicalW = r.W; r.logicalH = r.H;
  }
  out.width = r.W; out.height = r.H; out.getContext('2d').drawImage(r.canvas, 0, 0);
  last = r;
  const ms = Math.round(performance.now() - t0);
  $('info').textContent = mode === 'field'
    ? `${S.width} × ${S.height} px · ${r.cw} × ${r.ch} squares · ${ms} ms${note}`
    : `${r.gw} × ${r.gh} squares · ${r.palette.length} colours · ${r.W} × ${r.H} px · ${ms} ms`;
  const cmp = mode === 'image' && $('compare').checked;
  if (cmp) { orig.src = img.src; orig.style.objectFit = S.aspect === 'source' ? 'fill' : S.fit; if (!orig.isConnected) frames.prepend(orig); } else orig.remove();
  applyZoom();
}
function applyZoom() {
  if (!last) return;
  const cmp = orig.isConnected, n = cmp ? 2 : 1, W = last.logicalW, H = last.logicalH;
  let z = zoom;
  if (zoom === 'fit') { const vw = view.clientWidth - 60 - (cmp ? 18 : 0), vh = view.clientHeight - 60; z = Math.min(vw / (W * n), vh / H, 4); }
  for (const e of [out, orig]) { e.style.width = W * z + 'px'; e.style.height = H * z + 'px'; }
  $('zoom').querySelectorAll('button').forEach(b => b.classList.toggle('on', String(zoom) === b.dataset.z));
}
$('zoom').append(...[['fit', 'Fit'], ['0.5', '50%'], ['1', '100%'], ['2', '200%'], ['4', '400%']].map(([z, t]) => el('button', { textContent: t, onclick: () => { zoom = z === 'fit' ? 'fit' : +z; LS('zoom', zoom); applyZoom(); } }, )));
$('zoom').querySelectorAll('button').forEach((b, i) => { b.dataset.z = ['fit', '0.5', '1', '2', '4'][i]; });
$('checker').onchange = () => view.classList.toggle('checker', $('checker').checked); view.classList.add('checker');
$('compare').onchange = render;
new ResizeObserver(applyZoom).observe(view);
// drag & drop an image anywhere on the preview
view.addEventListener('dragover', e => { e.preventDefault(); view.classList.add('dragging'); });
view.addEventListener('dragleave', e => { if (e.target === view) view.classList.remove('dragging'); });
view.addEventListener('drop', e => { e.preventDefault(); view.classList.remove('dragging'); useFile(e.dataTransfer.files[0]); });
addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/')); if (f) useFile(f); });

// ----- Right: controls built from the schema -------------------------------------------------------------------
let refreshers = [];
function buildRight() {
  const mode = store.s.mode, DEF = defaults(mode), right = $('right'); right.textContent = ''; refreshers = [];
  SCHEMAS[mode].forEach((g, gi) => {
    const det = el('details', { className: 'g', open: true }, el('summary', { textContent: g.title }));
    for (const c of g.controls) {
      const name = el('span', { textContent: c.label, title: (c.hint ? c.hint + ' · ' : '') + ('def' in c ? 'Double-click to reset' : '') });
      if ('def' in c) name.ondblclick = () => { store.set(c.key, structuredClone(DEF[c.key])); store.commit(); };
      const isMod = () => JSON.stringify(store.v[c.key]) !== JSON.stringify(DEF[c.key]);
      let row, refresh = () => {};
      if (c.type === 'color') {
        const pick = el('input', { type: 'color' }), hex = el('input', { className: 'hex', spellcheck: false });
        pick.oninput = () => { hex.value = pick.value; store.set(c.key, pick.value); }; pick.onchange = () => store.commit();
        hex.onchange = () => { const v = hex.value.trim().replace(/^#?/, '#'); if (/^#[0-9a-f]{6}$/i.test(v)) { store.set(c.key, v.toLowerCase()); store.commit(); } else refresh(); };
        refresh = () => { pick.value = hex.value = store.v[c.key]; };
        row = el('div', { className: 'lbl' }, name, el('div', { className: 'col' }, pick, hex));
      } else if (c.type === 'toggle') {
        const box = el('input', { type: 'checkbox', onchange: () => { store.set(c.key, box.checked); store.commit(); } });
        refresh = () => { box.checked = store.v[c.key]; };
        row = el('div', { className: 'lbl' }, name, box);
      } else if (c.type === 'select') {
        const sel = el('select', { onchange: () => { store.set(c.key, sel.value); store.commit(); } }, c.options.map(([k, t]) => el('option', { value: k, textContent: t })));
        refresh = () => { sel.value = store.v[c.key]; };
        row = [el('div', { className: 'lbl' }, name), sel];
      } else if (c.type === 'seed') {
        const inp = el('input', { type: 'number', step: 1, onchange: () => { const v = parseInt(inp.value); if (Number.isInteger(v)) { store.set(c.key, v); store.commit(); } } });
        const dice = el('button', { textContent: 'New', title: 'A different random pattern', onclick: () => { store.set(c.key, Math.floor(Math.random() * 9999)); store.commit(); } });
        refresh = () => { if (document.activeElement !== inp) inp.value = store.v[c.key]; };
        row = el('div', { className: 'lbl' }, name, el('div', { className: 'seed' }, inp, dice));
      } else if (c.type === 'sizes') {
        row = [el('div', { className: 'lbl' }, name), el('div', { className: 'sizes' }, c.options.map(([t, w, h]) => el('button', { textContent: t, title: `${w} × ${h}`, onclick: () => store.patch({ width: w, height: h }) })))];
      } else if (c.type === 'palette') {
        const wrap = el('div', { className: 'swatches' });
        const load = el('select', { title: 'Replace with a brand palette', onchange: () => { if (load.value) { store.set(c.key, [...PALETTES[load.value].colors]); store.commit(); } load.value = ''; } },
          el('option', { value: '', textContent: 'Load…' }), Object.entries(PALETTES).map(([k, p]) => el('option', { value: k, textContent: p.name })));
        let shown = '';
        refresh = () => {
          const list = store.v[c.key], j = JSON.stringify(list); if (j === shown) return;
          const sw = wrap.querySelectorAll('input[type=color]');
          if (sw.length === list.length) { sw.forEach((s, i) => { if (s !== document.activeElement) s.value = list[i]; s.title = list[i] + ' · right-click to remove'; }); shown = j; return; }   // edit in place: keeps an open colour picker alive
          shown = j; wrap.textContent = '';
          list.forEach((col, i) => {
            const s = el('input', { type: 'color', value: col, title: col + ' · right-click to remove' });
            s.oninput = () => { const l = [...store.v[c.key]]; l[i] = s.value; store.set(c.key, l); };
            s.onchange = () => store.commit();
            s.oncontextmenu = e => { e.preventDefault(); const l = [...store.v[c.key]]; if (l.length > 1) { l.splice(i, 1); store.set(c.key, l); store.commit(); } };
            wrap.append(s);
          });
          wrap.append(el('button', { textContent: '+', title: 'Add a colour', onclick: () => { const l = [...store.v[c.key]]; l.push(l[l.length - 1] ?? '#2d36ff'); store.set(c.key, l); store.commit(); } }), load);
        };
        row = [el('div', { className: 'lbl' }, name), wrap];
      } else {
        const range = el('input', { type: 'range', min: c.min, max: c.max, step: c.step }), num = el('input', { className: 'num', spellcheck: false });
        const paint = v => { range.style.setProperty('--f', ((v - c.min) / (c.max - c.min) * 100).toFixed(1) + '%'); num.value = fmt(c, v); };
        range.oninput = () => { store.set(c.key, +range.value); paint(+range.value); };
        range.onchange = () => store.commit();
        num.onfocus = () => { num.value = String(store.v[c.key]); num.select(); };
        num.onchange = () => { const v = parseFloat(num.value); if (isFinite(v)) { store.set(c.key, Math.min(c.max, Math.max(c.min, v))); store.commit(); } };
        num.onblur = () => paint(store.v[c.key]); num.onkeydown = e => { if (e.key === 'Enter') num.blur(); };
        refresh = () => { const v = store.v[c.key]; range.value = v; if (document.activeElement !== num) paint(v); };
        row = [el('div', { className: 'lbl' }, name, num), range];
      }
      const box = el('div', { className: 'ctl' }, row);
      det.append(box);
      refreshers.push(() => { box.style.display = !c.show || c.show(store.v) ? '' : 'none'; if ('def' in c) name.classList.toggle('mod', isMod()); refresh(); });
    }
    right.append(det);
  });
}

// ----- Left: presets, variations, image, export --------------------------------------------------------------------
function buildLeft() {
  const mode = store.s.mode, left = $('left'); left.textContent = '';
  const item = (name, cfg, user) => el('div', { className: 'p' + (presetName[mode] === name ? ' on' : ''), title: 'Apply', onclick: () => { setPresetName(name); store.apply(cfg); buildLeft(); } },
    el('span', { textContent: name }),
    user && el('i', { textContent: '×', title: 'Delete', onclick: e => { e.stopPropagation(); if (confirm(`Delete “${name}”?`)) { deleteUserPreset(mode, name); buildLeft(); } } }));
  const users = userPresets(mode);
  left.append(el('div', { className: 'sec' }, el('h3', { textContent: 'Presets' }),
    el('div', { className: 'plist' }, Object.entries(BUILTIN[mode]).map(([n, c]) => item(n, c, false))),
    Object.keys(users).length ? [el('h3', { textContent: 'Saved', style: 'margin-top:12px' }), el('div', { className: 'plist' }, Object.entries(users).map(([n, c]) => item(n, c, true)))] : null,
    el('div', { className: 'row', style: 'margin-top:10px' },
      el('button', { textContent: 'Save current…', onclick: () => { const n = prompt('Name this look', presetName[mode]?.replace(/ \(site\)$/, '') || ''); if (!n) return; saveUserPreset(mode, n.trim(), structuredClone(store.v)); setPresetName(n.trim()); buildLeft(); } }),
      el('button', { textContent: 'Reset', title: 'Back to the defaults', onclick: () => { setPresetName(''); store.apply({}); buildLeft(); } }))));
  left.append(el('div', { className: 'sec' }, el('h3', { textContent: 'Explore' }),
    el('button', { className: 'pri', textContent: 'Show 12 variations', onclick: openVariations }),
    el('div', { className: 'note', textContent: 'Pick one to make it the current look. Ctrl+Z goes back.' })));
  if (mode === 'image') {
    const file = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { useFile(file.files[0]); file.value = ''; } });
    left.append(el('div', { className: 'sec' }, el('h3', { textContent: 'Image' }),
      el('div', { className: 'row' }, el('button', { className: 'pri', textContent: 'Upload image…', onclick: () => file.click() }), file),
      el('div', { className: 'note', textContent: imgSrc.kind === 'upload' ? `Using: ${imgSrc.name}` : 'Or drop / paste an image onto the preview.' }),
      el('div', { className: 'samples' }, SAMPLES.map(([f, t]) => el('button', { title: t, className: imgSrc.kind === 'sample' && imgSrc.file === f ? 'on' : '', onclick: () => useSample(f) }, el('img', { src: '/samples/' + f, alt: t }))))));
  }
  const name = () => presetName[mode] || 'custom';
  const imp = el('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: async () => {
    const f = imp.files[0]; imp.value = ''; if (!f) return;
    try { const j = JSON.parse(await f.text()); const m = j.mode === 'image' || j.mode === 'field' ? j.mode : store.s.mode; if (m !== store.s.mode) store.setMode(m); setPresetName(j.name || f.name.replace(/\.json$/, '')); store.apply(j.settings ?? j); buildLeft(); }
    catch (e) { alert('Could not read that file: ' + e.message); } } });
  left.append(el('div', { className: 'sec' }, el('h3', { textContent: 'Export' }),
    el('div', { className: 'row' }, [1, 2, 4].map(s => el('button', { textContent: `PNG ${s}×`, title: s === 1 ? 'Actual size' : `Every square ${s}× bigger, still crisp`, onclick: () => exportPNG(mode, store.v, img, s, name()) }))),
    el('div', { className: 'row', style: 'margin-top:6px' },
      el('button', { textContent: 'SVG', title: mode === 'field' ? 'Squares as vectors; the smooth gradient stays an embedded image' : 'Every square as a vector', onclick: () => exportSVG(mode, store.v, img, name()) }),
      el('button', { textContent: 'JSON', title: 'The settings, to reload later or share', onclick: () => exportJSON(mode, store.v, name()) }),
      mode === 'field' && el('button', { textContent: 'Website code', title: 'A self-contained JS module that draws this graphic live on the site, at any width', onclick: () => exportCode(store.v, name()) }),
      el('button', { textContent: 'Import…', onclick: () => imp.click() }), imp),
    el('div', { className: 'note', textContent: mode === 'field' ? 'PNG and SVG are exact. "Website code" redraws the graphic at the size of its element, like the site\'s footer.' : 'PNG and SVG are exact. Uploaded images stay on this computer.' })));
}

// ----- Variations -------------------------------------------------------------------------------------------------
const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const KINDS = { field: [['seed', 'Patterns (seed)'], ['colours', 'Colours'], ['shape', 'Edge & squares'], ['all', 'Everything']], image: [['palette', 'Palettes'], ['dither', 'Dither & grid'], ['all', 'Everything']] };
function variant(mode, base, kind, R, i) {
  const v = structuredClone(base), pick = a => a[Math.floor(R() * a.length)], label = [];
  const pals = Object.entries(PALETTES);
  if (mode === 'field') {
    if (kind === 'seed' || kind === 'all') { v.seed = Math.floor(R() * 9999); v.pxSeed = Math.floor(R() * 9999); label.push('seed ' + v.seed); }
    if (kind === 'colours' || kind === 'all') {
      const [pk, P] = pick(pals), c = [...P.colors].sort(() => R() - .5), at = j => c[j % c.length];
      Object.assign(v, { heatA: at(0), heatB: at(1), heatC: at(2), heatD: at(3), blob1: at(4), blob1glow: at(4), blob2: at(5), blob2glow: at(5), blob3: at(6), blob3glow: at(6), renderPalette: pk, accent: at(1) });
      v.stops = c.slice(0, 2 + Math.floor(R() * 3)); v.pxPalette = c.slice(0, 3 + Math.floor(R() * 3)); if (v.fill === 'solid') v.solid = at(0);
      label.push(P.name);
    }
    if (kind === 'shape' || kind === 'all') {
      if (v.fill !== 'none') { v.region = pick(['top', 'bottom', 'both', 'edges', 'radial', 'scatter', 'top']); v.rows = 3 + Math.floor(R() * 14); v.amount = .3 + R() * .5; v.curve = +(.8 + R() * 2.4).toFixed(2); v.dither = pick(['clumped', 'clumped', 'noise', 'bayer4', 'bayer8']); label.push(v.region); }
      if (v.fill === 'heat' || v.fill === 'linear') v.fillRender = pick(['smooth', 'smooth', 'cells', 'palette']);
      if (v.pxOn) { v.pxFrom = pick(['bottom', 'top', 'center', 'corners', 'bottom']); v.pxCurve = +(.8 + R() * 3).toFixed(2); v.pxDither = pick(['noise', 'clumped', 'bayer4']); }
      v.cell = pick([8, 10, 12, 14, 14, 16, 20, 24]); label.push(v.cell + 'px');
    }
  } else {
    if (kind === 'palette' || kind === 'all') {
      if (i < 4) { v.palette = 'auto'; v.colors = [4, 6, 10, 16][i]; label.push(`auto, ${v.colors} colours`); }
      else { const [pk, P] = pals[(i - 4) % pals.length]; v.palette = pk; label.push(P.name); }
    }
    if (kind === 'dither' || kind === 'all') { v.dither = pick(['none', 'bayer4', 'bayer8', 'floyd']); v.strength = +(.3 + R() * .9).toFixed(2); v.cols = pick([32, 48, 64, 80, 96, 128]); label.push(`${v.dither}, ${v.cols} across`); }
  }
  return { v, label: label.join(' · ') };
}
let varySeed = 1;
function openVariations() {
  const mode = store.s.mode, kindSel = $('varyKind');
  kindSel.textContent = ''; KINDS[mode].forEach(([k, t]) => kindSel.append(el('option', { value: k, textContent: t })));
  kindSel.value = LS('varyKind-' + mode) || KINDS[mode][0][0];
  $('vary').hidden = false; fillVariations();
}
function fillVariations() {
  const mode = store.s.mode, base = structuredClone(store.v), kind = $('varyKind').value, R = rng(varySeed++ * 7919), grid = $('varyGrid');
  LS('varyKind-' + mode, kind); grid.textContent = ''; $('varyHint').textContent = 'Click one to use it';
  const list = Array.from({ length: 12 }, (_, i) => variant(mode, base, kind, R, i));
  list.forEach(({ v, label }, i) => {
    const c = el('canvas'), fig = el('figure', { onclick: () => { setPresetName((presetName[mode] || 'custom').replace(/ · var.*$/, '') + ' · variation'); store.apply(v); $('vary').hidden = true; buildLeft(); } }, c, el('figcaption', { textContent: label || 'variation ' + (i + 1) }));
    grid.append(fig);
    setTimeout(() => {   // render one per tick so the sheet appears at once
      const r = mode === 'field' ? renderField(v, Math.min(1, Math.sqrt(1.2e6 / (v.width * v.height)))) : (img ? renderImage(img, { ...v, cell: Math.max(1, Math.floor(320 / v.cols)) }, 1) : null);
      if (!r) return;
      const tw = Math.min(r.W, 560), th = Math.round(r.H * tw / r.W); c.width = tw; c.height = th;
      const x = c.getContext('2d'); x.imageSmoothingEnabled = r.W > tw * 1.5; x.drawImage(r.canvas, 0, 0, tw, th);
    }, 30 * i);
  });
}
$('varyMore').onclick = fillVariations; $('varyKind').onchange = fillVariations;
$('varyClose').onclick = () => { $('vary').hidden = true; };
$('vary').onclick = e => { if (e.target === $('vary')) $('vary').hidden = true; };

// ----- Wiring -----------------------------------------------------------------------------------------------------
let shownMode = null;
function sync() {
  const mode = store.s.mode;
  if (mode !== shownMode) {
    shownMode = mode; buildLeft(); buildRight();
    document.querySelectorAll('.modes button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === mode)));
    $('compareWrap').style.display = mode === 'image' ? '' : 'none';
  }
  for (const f of refreshers) f();
  $('undo').disabled = !store.canUndo; $('redo').disabled = !store.canRedo;
  schedule();
}
document.querySelectorAll('.modes button').forEach(b => { b.onclick = () => store.setMode(b.dataset.mode); });
$('undo').onclick = () => store.undo(); $('redo').onclick = () => store.redo();
addEventListener('keydown', e => {
  if (e.target.closest?.('input:not([type=range]):not([type=checkbox]):not([type=color]),select,textarea')) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? store.redo() : store.undo(); }
  else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); store.redo(); }
  else if (k === 'escape') $('vary').hidden = true;
});
store.on(() => queueMicrotask(sync));
sync();
restoreImage().then(schedule).catch(e => { $('info').textContent = e.message; });
