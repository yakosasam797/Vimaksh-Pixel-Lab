// Vimaksh Pixel Lab: app shell. Centre: live preview with a small dock. Right: every edit (presets on top, the basic
// design choices, then folded "more" sections). Top bar: mode, undo/redo, variations, export.
import { store } from './store.js';
import { SCHEMAS, defaults, normalize } from './schema.js';
import { BUILTIN, userPresets, saveUserPreset, deleteUserPreset } from './presets.js';
import { PALETTES } from './engine/core.js';
import { renderField } from './engine/field.js';
import { renderImage } from './engine/image.js';
import { swatch, parseHex } from './picker.js';
import { exportRaster, exportSVG, exportJSON, exportCode, exportSprite, exportVideo, videoScaleFor } from './export.js';
import { renderHero, mountHero, loadHeroFonts, MARK, MARK_BOX } from './engine/hero.js';
import { renderIcon, renderSheet, rowsOf, allNames, ICONS, blank, N as ICON_N } from './engine/icons.js';

const $ = id => document.getElementById(id);
const el = (tag, { dataset, ...props } = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); if (dataset) Object.assign(e.dataset, dataset); e.append(...kids.flat().filter(k => k != null && k !== false)); return e; };
const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('vimaksh-pixel-lab:' + k)); localStorage.setItem('vimaksh-pixel-lab:' + k, JSON.stringify(v)); } catch { return null; } };
const fmt = (c, v) => (c.step >= 1 ? String(Math.round(v)) : (+v).toFixed(Math.max(0, Math.min(3, -Math.floor(Math.log10(c.step)))))) + (c.unit ?? '');
const toast = msg => { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 1800); };
let presetName = LS('preset') || { field: 'Footer band (site)', image: 'Site style, auto colours' };
presetName.icons ??= 'Electric blue (clear)';
presetName.hero ??= 'Website hero (site, light)';
const WORK = ['edits', 'icon', 'view'];
/** In Icons mode a preset is a style: keep the drawings, the open icon and the view. */
const keepWork = cfg => (store.s.mode === 'icons' ? { ...cfg, ...Object.fromEntries(WORK.map(k => [k, store.v[k]])) } : cfg);
const setPresetName = n => { presetName[store.s.mode] = n; LS('preset', presetName); };

// ----- Image source (Mode B): samples and uploads (kept in IndexedDB so a reload keeps your image) ----------------
const SAMPLES = [['vimaksh-logo.png', 'Vimaksh logo'], ['portrait-1.jpg', 'Portrait'], ['portrait-2.jpg', 'Portrait 2'], ['desk-scene.png', 'Desk scene (site)'], ['erp-card.png', 'ERP card (site)']];
const idb = (() => {
  let p; const db = () => (p ??= new Promise((res, rej) => { const r = indexedDB.open('vimaksh-pixel-lab', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const tx = async (mode, fn) => { const d = await db(); return new Promise(res => { const t = d.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => res(q?.result); t.onerror = () => res(null); }); };
  return { get: k => tx('readonly', s => s.get(k)), set: (k, v) => tx('readwrite', s => s.put(v, k)) };
})();
let img = null, uploadUrl = null, imgSrc = LS('image') || { kind: 'sample', file: SAMPLES[0][0] };
const loadImage = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not open that image')); i.src = src; });
const imageChanged = () => { LS('image', imgSrc); refreshAll(); schedule(); };
async function useSample(file) { img = await loadImage('/samples/' + file); imgSrc = { kind: 'sample', file }; imageChanged(); }
async function useFile(f) {
  if (!f || !f.type.startsWith('image/')) return alert('Please choose an image file (PNG, JPG, WebP, GIF or SVG).');
  const url = URL.createObjectURL(f);
  try { img = await loadImage(url); } catch (e) { return alert(e.message); }
  uploadUrl = url; imgSrc = { kind: 'upload', name: f.name }; idb.set('upload', f);
  if (store.s.mode !== 'image') store.setMode('image');
  imageChanged();
}
async function restoreImage() {
  const b = await idb.get('upload'); if (b) uploadUrl = URL.createObjectURL(b);
  if (imgSrc.kind === 'upload' && uploadUrl) { try { img = await loadImage(uploadUrl); return; } catch {} }
  imgSrc = imgSrc.kind === 'sample' ? imgSrc : { kind: 'sample', file: SAMPLES[0][0] };
  img = await loadImage('/samples/' + imgSrc.file);
}
const fileInput = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { useFile(fileInput.files[0]); fileInput.value = ''; } });
document.body.append(fileInput);

// ----- Preview ---------------------------------------------------------------------------------------------------
const out = $('out'), view = $('view'), frames = $('frames'), orig = el('img', { alt: 'Original image' });
let zoom = LS('zoom') ?? 'fit', raf = 0, last = null, compare = LS('compare') ?? false;
function schedule() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); }
function render() {
  const mode = store.s.mode, S = store.v, t0 = performance.now();
  let r, note = '';
  if (mode === 'field') {
    const area = S.width * S.height, sc = area > 2.6e6 ? Math.sqrt(2.6e6 / area) : 1;   // keep huge canvases responsive
    r = renderField(S, sc); r.logicalW = S.width; r.logicalH = S.height;
    if (sc < 1) note = ` · preview ${Math.round(sc * 100)} %`;
  } else if (mode === 'hero') {
    // The hero animates: its own loop (heroLive) draws into the preview canvas every frame. Here only size it.
    last = { logicalW: S.width, logicalH: S.height, W: S.width, H: S.height };
    $('info').textContent = `${S.width} × ${S.height} px · ${heroRecording ? 'recording video…' : heroPlaying ? 'live' : 'paused at frame ' + (+S.time).toFixed(2)}`;
    out.style.cursor = ''; orig.remove(); applyZoom(); return;
  } else if (mode === 'icons') {
    r = S.view === 'sheet' ? renderSheet(S, 1) : renderIcon(S, S.icon, 1);
    const k = S.view === 'sheet' ? 1 : Math.max(1, Math.round(28 / S.cell));   // a single icon is shown big enough to draw on
    r.logicalW = r.W * k; r.logicalH = r.H * k;
  } else {
    if (!img) { $('info').textContent = 'Loading image…'; return; }
    r = renderImage(img, S, 1); r.logicalW = r.W; r.logicalH = r.H;
  }
  out.width = r.W; out.height = r.H; out.getContext('2d').drawImage(r.canvas, 0, 0);
  last = r;
  $('info').textContent = mode === 'field' ? `${S.width} × ${S.height} px${note}` : mode === 'icons' ? (S.view === 'sheet' ? `${r.slots.length} icons · click one to edit it` : `${S.icon} · ${r.W} × ${r.H} px · click or drag to draw`) : `${r.gw} × ${r.gh} squares · ${r.palette.length} colours`;
  out.style.cursor = mode === 'icons' ? (S.view === 'sheet' ? 'pointer' : 'crosshair') : '';
  $('info').title = `Rendered in ${Math.round(performance.now() - t0)} ms`;
  const cmp = mode === 'image' && compare;
  if (cmp) { orig.src = img.src; orig.style.objectFit = S.aspect === 'source' ? 'fill' : S.fit; if (!orig.isConnected) frames.prepend(orig); } else orig.remove();
  applyZoom();
  if (mode === 'image') refreshAll();   // the "From the image" strip shows the colours just picked
}
function applyZoom() {
  if (!last) return;
  const cmp = orig.isConnected, W = last.logicalW, H = last.logicalH;
  let z = zoom;
  if (zoom === 'fit') { const vw = view.clientWidth - 80 - (cmp ? 20 : 0), vh = view.clientHeight - 130; z = Math.min(vw / (W * (cmp ? 2 : 1)), vh / H, 4); }
  for (const e of [out, orig]) { e.style.width = W * z + 'px'; e.style.height = H * z + 'px'; }
  $('zoom').querySelectorAll('button').forEach(b => b.classList.toggle('on', String(zoom) === b.dataset.z));
}
$('zoom').append(...[['fit', 'Fit'], ['1', '100%'], ['2', '200%'], ['4', '400%']].map(([z, t]) => el('button', { textContent: t, dataset: { z }, onclick: () => { zoom = z === 'fit' ? 'fit' : +z; LS('zoom', zoom); applyZoom(); } })));
$('checker').onclick = () => { const on = !view.classList.contains('checker'); view.classList.toggle('checker', on); $('checker').classList.toggle('on', on); };
$('compare').onclick = () => { compare = !compare; LS('compare', compare); $('compare').classList.toggle('on', compare); render(); };
$('compare').classList.toggle('on', compare);
new ResizeObserver(applyZoom).observe(view);
view.addEventListener('dragover', e => { e.preventDefault(); view.classList.add('dragging'); });
view.addEventListener('dragleave', e => { if (e.target === view) view.classList.remove('dragging'); });
view.addEventListener('drop', e => { e.preventDefault(); view.classList.remove('dragging'); useFile(e.dataTransfer.files[0]); });
addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/')); if (f) useFile(f); });

// ----- Right panel: presets ----------------------------------------------------------------------------------------
function buildPresetBar() {
  const mode = store.s.mode, bar = $('presetbar'), users = userPresets(mode), cur = presetName[mode];
  bar.textContent = '';
  const sel = el('select', { title: 'Start from a preset', onchange: () => {
    const [k, ...rest] = sel.value.split(':'), n = rest.join(':'), cfg = k === 'b' ? BUILTIN[mode][n] : userPresets(mode)[n];
    if (cfg) { setPresetName(n); store.apply(keepWork(cfg)); buildPresetBar(); heroRestart(); }
  } },
  el('option', { value: '', textContent: cur ? cur : 'Custom design', disabled: true, hidden: !!(cur && (BUILTIN[mode][cur] || users[cur])) }),
  el('optgroup', { label: 'Presets' }, Object.keys(BUILTIN[mode]).map(n => el('option', { value: 'b:' + n, textContent: n }))),
  Object.keys(users).length && el('optgroup', { label: 'My presets' }, Object.keys(users).map(n => el('option', { value: 'u:' + n, textContent: n }))));
  sel.value = BUILTIN[mode][cur] ? 'b:' + cur : users[cur] ? 'u:' + cur : '';
  const save = el('button', { className: 'icon', textContent: '＋', title: 'Save this design as a preset', onclick: () => {
    const n = prompt('Name this design', (cur || '').replace(/ \(site\)$/, '').replace(/ · variation$/, '')); if (!n) return;
    saveUserPreset(mode, n.trim(), mode === 'icons' ? Object.fromEntries(Object.entries(store.v).filter(([k]) => !WORK.includes(k))) : structuredClone(store.v)); setPresetName(n.trim()); buildPresetBar(); toast('Saved as “' + n.trim() + '”');
  } });
  const del = users[cur] && el('button', { className: 'icon', textContent: '🗑', title: 'Delete this saved preset', onclick: () => { if (confirm(`Delete “${cur}”?`)) { deleteUserPreset(mode, cur); setPresetName(''); buildPresetBar(); } } });
  const reset = el('button', { className: 'icon', textContent: '↺', title: 'Start over (defaults)', onclick: () => { setPresetName(''); store.apply(keepWork({})); buildPresetBar(); heroRestart(); } });
  bar.append(...[sel, save, del, reset].filter(Boolean));
  // Mark the preset as edited once you change anything, so it's clear the design is no longer the preset.
  const opt = sel.selectedOptions[0], base = BUILTIN[mode][cur] ?? users[cur];
  presetEdited = () => { if (!opt || !base || !opt.value) return; const look = o => JSON.stringify(mode === 'icons' ? { ...o, edits: 0, icon: 0, view: 0 } : o); const edited = look(normalize(mode, base)) !== look(store.v); opt.textContent = cur + (edited ? '  (edited)' : ''); };
  presetEdited();
}
let presetEdited = () => {};

// ----- Right panel: controls, built from the schema ---------------------------------------------------------------
/** A typeable hex code box: applies live as soon as the code is valid, commits on Enter / leaving the box. */
function hexField(set, commit, current) {
  const h = el('input', { className: 'hex', spellcheck: false, maxLength: 7, placeholder: '#hex', title: 'Type or paste a hex code, e.g. #2d36ff' });
  h.oninput = () => { const v = parseHex(h.value); if (v) set(v); };
  h.onchange = () => { const v = parseHex(h.value); if (v) { set(v); commit(); } h.value = current(); };
  h.onfocus = () => h.select();
  h.onkeydown = e => { if (e.key === 'Enter') h.blur(); if (e.key === 'Escape') { h.value = current(); h.blur(); } };
  return h;
}
let refreshers = [];
const refreshAll = () => { for (const f of refreshers) f(); presetEdited(); };
function control(c, DEF) {
  const name = el('span', { textContent: c.label, title: ('def' in c ? 'Double-click to reset' : '') });
  if ('def' in c) name.ondblclick = () => { store.set(c.key, structuredClone(DEF[c.key])); store.commit(); };
  const isMod = () => 'def' in c && JSON.stringify(store.v[c.key]) !== JSON.stringify(DEF[c.key]);
  let body, refresh = () => {};
  const commit = v => { store.set(c.key, v); store.commit(); };

  if (c.type === 'color') {
    const hex = hexField(v => { store.set(c.key, v); pick.paint(); }, () => store.commit(), () => store.v[c.key] || DEF[c.key]);
    const pick = swatch(() => store.v[c.key] || DEF[c.key], v => { store.set(c.key, v); if (document.activeElement !== hex) hex.value = v; }, () => store.commit());
    const parts = [pick, hex];
    let x;
    if (c.removable) {
      // × removes this colour from the design; + brings it back (at its default).
      x = el('button', { className: 'rm', onclick: () => commit(store.v[c.key] ? '' : DEF[c.key]) });
      parts.push(x);
    }
    refresh = () => {
      const v = store.v[c.key], off = v === '';
      pick.hidden = off; hex.hidden = off; pick.paint();
      if (document.activeElement !== hex) hex.value = v;
      if (x) { x.textContent = off ? '+ Add' : '×'; x.title = off ? 'Add this colour back' : 'Remove this colour'; x.classList.toggle('add', off); }
    };
    body = c.half ? [el('div', { className: 'lbl' }, name), el('div', { className: 'col' }, ...parts)] : el('div', { className: 'lbl inline' }, name, el('div', { className: 'col' }, ...parts));
    if (c.swatches) {
      const sw = el('div', { className: 'brandsw' }, c.swatches.map(col => el('button', { title: col, style: `background:${col}`, dataset: { col: col.toLowerCase() }, onclick: () => commit(col.toLowerCase()) })));
      const r0 = refresh; refresh = () => { r0(); sw.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.col === store.v[c.key])); };
      body = [body, sw];
    }
  } else if (c.type === 'text' || c.type === 'textarea') {
    // Typing applies live; one undo step per edit (saved when you leave the box).
    const inp = el(c.type === 'text' ? 'input' : 'textarea', { className: 'txt', spellcheck: true, rows: 3, oninput: () => store.set(c.key, inp.value), onchange: () => store.commit() });
    refresh = () => { if (document.activeElement !== inp) inp.value = store.v[c.key]; };
    body = [el('div', { className: 'lbl' }, name), inp];
  } else if (c.type === 'toggle') {
    const box = el('input', { type: 'checkbox', onchange: () => commit(box.checked) });
    refresh = () => { box.checked = store.v[c.key]; };
    body = el('label', { className: 'lbl inline', style: 'cursor:pointer' }, name, el('span', { className: 'switch' }, box, el('span')));
  } else if (c.type === 'select' && c.ui === 'chips') {
    const chips = el('div', { className: 'chips', style: `--cols:${c.cols ?? c.options.length}` }, c.options.map(([k, t]) => el('button', { textContent: t, title: t, dataset: { k }, onclick: () => commit(k) })));
    refresh = () => chips.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === store.v[c.key]));
    body = [el('div', { className: 'lbl' }, name), chips];
  } else if (c.type === 'select') {
    const sel = el('select', { onchange: () => commit(sel.value) }, c.options.map(([k, t]) => el('option', { value: k, textContent: t })));
    refresh = () => { sel.value = store.v[c.key]; };
    body = [el('div', { className: 'lbl' }, name), sel];
  } else if (c.type === 'palettePick') {
    const list = el('div', { className: 'pals' }, c.options.map(([k, t]) => {
      const strip = el('span', { className: 'strip' + (k === 'auto' ? ' auto' : '') });
      const colors = PALETTES[k]?.colors; if (colors) strip.append(...colors.map(col => el('i', { style: `background:${col}` })));
      return el('button', { className: 'pal', dataset: { k }, onclick: () => commit(k) }, strip, el('em', { textContent: t }));
    }));
    refresh = () => list.querySelectorAll('.pal').forEach(b => {
      b.classList.toggle('on', b.dataset.k === store.v[c.key]);
      const s = b.querySelector('.strip');
      if (b.dataset.k === 'stops' || b.dataset.k === 'custom') { const cols = store.v[b.dataset.k === 'stops' ? 'stops' : 'custom'] || []; s.textContent = ''; s.append(...cols.map(col => el('i', { style: `background:${col}` }))); }
      if (b.dataset.k === 'auto' && img && last?.palette && store.v.palette === 'auto') { s.className = 'strip'; s.textContent = ''; s.append(...last.palette.map(col => el('i', { style: `background:${col}` }))); }
    });
    body = [el('div', { className: 'lbl' }, name), list];
  } else if (c.type === 'edits') {
    const box = el('div'); box.style.display = 'none'; return { box, update: () => {}, isMod: () => false };
  } else if (c.type === 'iconPick') {
    const grid = el('div', { className: 'iconpick' }), acts = el('div', { className: 'row2' });
    const ok = n => /^[\w -]{1,40}$/.test(n) && !ICONS[n] && !store.v.edits[n];
    let shown = '';
    refresh = () => {
      const S = store.v, j = JSON.stringify([S.edits, S.icon]);
      if (j === shown) return; shown = j; grid.textContent = '';
      for (const n of allNames(S)) {
        const cv = el('canvas', { width: ICON_N, height: ICON_N }), x = cv.getContext('2d');
        x.fillStyle = '#2C1412'; rowsOf(S, n).forEach((r, yy) => [...r].forEach((ch, xx) => { if (ch === '#') x.fillRect(xx, yy, 1, 1); }));
        grid.append(el('button', { title: n + (S.edits[n] && ICONS[n] ? ' (edited)' : ''), className: (n === S.icon ? 'on' : '') + (S.edits[n] ? ' edited' : ''), onclick: () => store.patch({ icon: n, view: 'icon' }) }, cv));
      }
      const custom = !ICONS[S.icon], edited = !!S.edits[S.icon];
      acts.textContent = '';
      acts.append(
        el('button', { textContent: '＋ New', title: 'Start a blank 12 × 12 icon', onclick: () => {
          const n = (prompt('Name the new icon (letters, numbers, - or _)', 'my-icon') || '').trim(); if (!n) return;
          if (!ok(n)) return alert('Please use a new name with letters, numbers, - or _.');
          store.patch({ edits: { ...store.v.edits, [n]: blank() }, icon: n, view: 'icon' });
        } }),
        el('button', { textContent: '⧉ Duplicate', title: 'Copy this icon as a new one', onclick: () => {
          const n = (prompt('Name the copy', S.icon + '-2') || '').trim(); if (!n) return;
          if (!ok(n)) return alert('Please use a new name with letters, numbers, - or _.');
          store.patch({ edits: { ...store.v.edits, [n]: [...rowsOf(store.v, S.icon)] }, icon: n, view: 'icon' });
        } }),
        custom ? el('button', { textContent: '🗑 Delete', title: 'Delete this icon', onclick: () => { if (!confirm(`Delete the icon “${S.icon}”?`)) return; const e = { ...store.v.edits }; delete e[S.icon]; store.patch({ edits: e, icon: 'home' }); } })
          : el('button', { textContent: '↺ Original', title: 'Undo your drawing on this icon', disabled: !edited, onclick: () => { const e = { ...store.v.edits }; delete e[S.icon]; store.patch({ edits: e }); } }));
    };
    body = [el('div', { className: 'lbl' }, name), grid, acts];
  } else if (c.type === 'imagePick') {
    const grid = el('div', { className: 'imgpick' });
    refresh = () => {
      grid.textContent = '';
      grid.append(el('button', { className: 'up', textContent: 'Upload, drop or paste', title: 'Upload an image', onclick: () => fileInput.click() }));
      if (uploadUrl) grid.append(el('button', { title: 'Your image', className: imgSrc.kind === 'upload' ? 'on' : '', onclick: async () => { img = await loadImage(uploadUrl); imgSrc = { kind: 'upload', name: imgSrc.name || 'upload' }; imageChanged(); } }, el('img', { src: uploadUrl, alt: 'Your image' })));
      SAMPLES.forEach(([f, t]) => grid.append(el('button', { title: t, className: imgSrc.kind === 'sample' && imgSrc.file === f ? 'on' : '', onclick: () => useSample(f) }, el('img', { src: '/samples/' + f, alt: t }))));
    };
    body = [el('div', { className: 'lbl' }, name), grid];
  } else if (c.type === 'seed') {
    const inp = el('input', { type: 'number', step: 1, onchange: () => { const v = parseInt(inp.value); if (Number.isInteger(v)) commit(v); } });
    const dice = el('button', { textContent: '↻ Shuffle', title: 'A different random pattern', onclick: () => commit(Math.floor(Math.random() * 9999)) });
    refresh = () => { if (document.activeElement !== inp) inp.value = store.v[c.key]; };
    body = el('div', { className: 'lbl inline' }, name, el('div', { className: 'seed' }, inp, dice));
  } else if (c.type === 'sizes') {
    const chips = el('div', { className: 'chips', style: '--cols:4' }, c.options.map(([t, w, h]) => el('button', { textContent: t, title: `${w} × ${h} px`, dataset: { w, h }, onclick: () => store.patch({ width: w, height: h }) })));
    refresh = () => chips.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.w === store.v.width && +b.dataset.h === store.v.height));
    body = [el('div', { className: 'lbl' }, name), chips];
  } else if (c.type === 'palette') {
    const wrap = el('div', { className: 'swatches' }); let shown = '';
    const load = el('select', { title: 'Replace with a brand palette', onchange: () => { if (load.value) commit([...PALETTES[load.value].colors]); load.value = ''; } },
      el('option', { value: '', textContent: 'Brand palettes…' }), Object.entries(PALETTES).map(([k, p]) => el('option', { value: k, textContent: p.name })));
    refresh = () => {
      const list = store.v[c.key], j = JSON.stringify(list); if (j === shown) return;
      const sw = wrap.querySelectorAll('.sw');
      if (sw.length === list.length) {   // same number of colours: update in place (keeps a hex box being typed in alive)
        sw.forEach(g => { g.firstChild.paint(); const h = g.children[1]; if (h !== document.activeElement) h.value = list[+g.dataset.i]; });
        shown = j; return;
      }
      shown = j; wrap.textContent = '';
      list.forEach((col, i) => {
        const setAt = v => { const l = [...store.v[c.key]]; l[i] = v; store.set(c.key, l); };
        const h = hexField(v => { setAt(v); s.paint(); }, () => store.commit(), () => store.v[c.key][i]); h.value = col;
        const s = swatch(() => store.v[c.key][i], v => { setAt(v); h.value = v; }, () => store.commit());
        const rm = el('button', { className: 'rm', textContent: '×', title: 'Remove this colour', disabled: list.length < 2, onclick: () => { const l = [...store.v[c.key]]; if (l.length > 1) { l.splice(i, 1); commit(l); } } });
        wrap.append(el('span', { className: 'sw', dataset: { i: String(i) } }, s, h, rm));
      });
      wrap.append(el('button', { textContent: '+', title: 'Add a colour', onclick: () => { const l = [...store.v[c.key]]; l.push(l[l.length - 1] ?? '#2d36ff'); commit(l); } }), load);
    };
    body = [el('div', { className: 'lbl' }, name), wrap];
  } else {
    const range = el('input', { type: 'range', min: c.min, max: c.max, step: c.step }), num = el('input', { className: 'num', spellcheck: false });
    const paint = v => { range.style.setProperty('--f', ((v - c.min) / (c.max - c.min) * 100).toFixed(1) + '%'); num.value = fmt(c, v); };
    range.oninput = () => { store.set(c.key, +range.value); paint(+range.value); };
    range.onchange = () => store.commit();
    num.onfocus = () => { num.value = String(store.v[c.key]); num.select(); };
    num.onchange = () => { const v = parseFloat(num.value); if (isFinite(v)) commit(Math.min(c.max, Math.max(c.min, v))); };
    num.onblur = () => paint(store.v[c.key]); num.onkeydown = e => { if (e.key === 'Enter') num.blur(); };
    refresh = () => { const v = store.v[c.key]; range.value = v; if (document.activeElement !== num) paint(v); };
    body = [el('div', { className: 'lbl' }, name, num), range];
  }
  const box = el('div', { className: 'ctl' + (c.half ? ' half' : '') }, body, c.hint && c.type !== 'toggle' && el('div', { className: 'hint', textContent: c.hint }));
  if (c.hint && c.type === 'toggle') box.title = c.hint;
  return { box, update: () => { box.style.display = !c.show || c.show(store.v) ? '' : 'none'; name.classList.toggle('mod', isMod()); refresh(); }, isMod };
}
function buildBody() {
  const mode = store.s.mode, DEF = defaults(mode), body = $('body'), open = LS('open') || {};
  body.textContent = ''; refreshers = [];
  SCHEMAS[mode].forEach(g => {
    const ctls = g.controls.map(c => control(c, DEF)), wrap = el('div', { className: 'ctls' }, ctls.map(c => c.box));
    ctls.forEach(c => refreshers.push(c.update));
    if (g.basic) { body.append(el('div', { className: 'basic' }, wrap), el('div', { className: 'more-h', textContent: 'More settings' })); return; }
    const count = el('span', { className: 'count' }), key = mode + ':' + g.title;
    const det = el('details', { className: 'g', open: !!open[key], ontoggle: () => { const o = LS('open') || {}; o[key] = det.open; LS('open', o); } }, el('summary', {}, g.title, count), wrap);
    refreshers.push(() => {
      det.style.display = !g.show || g.show(store.v) ? '' : 'none';
      const n = ctls.filter(c => c.box.style.display !== 'none' && c.isMod()).length; count.textContent = n ? `${n} changed` : '';
    });
    body.append(det);
  });
}

// ----- Export menu -----------------------------------------------------------------------------------------------
const pop = $('exportPop'), exportBtn = $('exportBtn');
// Figma-style: a list of [scale] [format] rows and one Export button that downloads them all.
const FORMATS = [['png', 'PNG'], ['jpg', 'JPG'], ['webp', 'WEBP'], ['svg', 'SVG']];
// Rows are kept per mode (the hero has no SVG). Older saves were one list for every mode.
let exportSets = (() => { const v = LS('exportRows'); return Array.isArray(v) ? { field: v, image: v, icons: v } : v || {}; })();
function buildExport() {
  const mode = store.s.mode, name = () => presetName[mode] || 'custom', S = () => (mode === 'hero' ? { ...store.v, time: heroTime() } : store.v);
  const formats = mode === 'hero' ? FORMATS.filter(([k]) => k !== 'svg') : FORMATS;
  const exportRows = exportSets[mode] = (exportSets[mode] || [{ s: 2, f: 'png' }]).filter(r => formats.some(([k]) => k === r.f));
  if (!exportRows.length) exportRows.push({ s: 2, f: 'png' });
  const once = (fn, msg) => () => { try { fn(); toast(msg); } catch (e) { alert('Export failed: ' + e.message); } closePop(); };
  const imp = el('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: async () => {
    const f = imp.files[0]; imp.value = ''; if (!f) return;
    try { const j = JSON.parse(await f.text()); const m = ['image', 'field', 'icons', 'hero'].includes(j.mode) ? j.mode : store.s.mode; if (m !== store.s.mode) store.setMode(m); setPresetName(j.name || f.name.replace(/\.json$/, '')); store.apply(j.settings ?? j); buildPresetBar(); heroRestart(); toast('Settings loaded'); }
    catch (e) { alert('Could not read that file: ' + e.message); } } });
  const save = () => LS('exportRows', exportSets);
  const size = r => (r.f === 'svg' || (mode !== 'field' && mode !== 'hero')) ? '' : `${store.v.width * r.s} × ${store.v.height * r.s}`;
  const rows = el('div', { className: 'xrows' });
  const drawRows = () => {
    rows.textContent = '';
    exportRows.forEach((r, i) => {
      const sc = el('select', { className: 'xs', title: 'Size', disabled: r.f === 'svg', onchange: () => { r.s = +sc.value; save(); drawRows(); } }, [1, 2, 3, 4].map(n => el('option', { value: n, textContent: n + 'x' })));
      const fm = el('select', { className: 'xf', title: 'Format', onchange: () => { r.f = fm.value; save(); drawRows(); } }, formats.map(([k, t]) => el('option', { value: k, textContent: t })));
      sc.value = r.f === 'svg' ? 1 : r.s; fm.value = r.f;
      const rm = el('button', { className: 'xrm', textContent: '−', title: 'Remove', disabled: exportRows.length < 2, onclick: () => { exportRows.splice(i, 1); save(); drawRows(); } });
      rows.append(el('div', { className: 'xrow' }, sc, fm, el('span', { className: 'xsize', textContent: size(r) }), rm));
    });
    go.textContent = exportRows.length > 1 ? `Export ${exportRows.length} files` : `Export ${exportRows[0].f.toUpperCase()}${exportRows[0].f === 'svg' ? '' : ' · ' + exportRows[0].s + 'x'}`;
  };
  const add = el('button', { className: 'xadd', textContent: '+', title: 'Add another size or format', onclick: () => {
    const last = exportRows[exportRows.length - 1], used = exportRows.map(r => r.f + r.s);
    const next = [{ s: 1, f: 'svg' }, { s: 1, f: 'png' }, { s: 4, f: 'png' }, { s: 1, f: 'jpg' }, { s: 3, f: 'png' }].filter(r => formats.some(([k]) => k === r.f)).find(r => !used.includes(r.f + r.s)) ?? { ...last };
    exportRows.push(next); save(); drawRows();
  } });
  const go = el('button', { className: 'pri xgo', onclick: () => {
    try {
      exportRows.forEach((r, i) => setTimeout(() => r.f === 'svg' ? exportSVG(mode, S(), img, name()) : exportRaster(mode, S(), img, r.s, name(), r.f), i * 250));
      toast(exportRows.length > 1 ? `${exportRows.length} files downloaded` : 'Downloaded');
    } catch (e) { alert('Export failed: ' + e.message); }
    closePop();
  } });
  const link = (t, fn, msg) => el('button', { className: 'xlink', textContent: t, onclick: msg ? once(fn, msg) : fn });
  pop.textContent = '';
  pop.append(...[
    el('div', { className: 'xhead' }, el('h4', { textContent: 'Export' }), add),
    rows, go,
    el('hr'),
    mode === 'field' && link('Website code (.js)', () => exportCode(S(), name()), 'Website code downloaded'),
    mode === 'icons' && link('All icons as SVG sprite', () => exportSprite(S()), 'Icon sprite downloaded'),
    mode === 'hero' && link(heroRecording ? 'Recording video…' : `Video (WebM, ${store.v.videoSeconds} s, ${Math.round(store.v.width * videoScaleFor(store.v))} × ${Math.round(store.v.height * videoScaleFor(store.v))})`, recordHeroVideo),
    link('Save settings (.json)', () => exportJSON(mode, S(), name()), 'Settings downloaded'),
    link('Open settings…', () => { imp.click(); closePop(); }),
    imp,
  ].filter(Boolean));
  drawRows();
}
const closePop = () => { pop.hidden = true; exportBtn.setAttribute('aria-expanded', 'false'); };
exportBtn.onclick = e => { e.stopPropagation(); if (pop.hidden) { buildExport(); pop.hidden = false; exportBtn.setAttribute('aria-expanded', 'true'); } else closePop(); };
addEventListener('click', e => { if (!pop.hidden && !e.composedPath().includes(pop)) closePop(); });   // path, not contains: rows are rebuilt inside the click

// ----- Variations ------------------------------------------------------------------------------------------------
const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const KINDS = { field: [['seed', 'Patterns'], ['colours', 'Colours'], ['shape', 'Shapes'], ['all', 'Everything']], image: [['palette', 'Palettes'], ['dither', 'Dither & detail'], ['all', 'Everything']], icons: [['colours', 'Colours'], ['style', 'Style'], ['all', 'Everything']], hero: [['field', 'Field shape'], ['layout', 'Layout'], ['colours', 'Colours'], ['all', 'Everything']] };
const ICON_LOOKS = [['#1a18ff', '#dde4ff'], ['#0d0e1c', '#f4f2ee'], ['#2c1412', '#f4f2ee'], ['#15172b', '#e2e6f6'], ['#e42114', '#ffffff'], ['#ffffff', '#e42114'], ['#dde4ff', '#0d0e1c'], ['#ff5e55', '#0d0e1c'], ['#2d36ff', '#ffffff'], ['#0d0e1c', '#ff5e55'], ['#ffffff', '#2d36ff'], ['#7c8dff', '#15172b']];
const ACCENTS = ['#ff5e55', '#e42114', '#2d36ff', '#7c8dff', '#dde4ff', '#1a18ff'];
function variant(mode, base, kind, R, i) {
  const v = structuredClone(base), pick = a => a[Math.floor(R() * a.length)], label = [], pals = Object.entries(PALETTES);
  if (mode === 'field') {
    if (kind === 'seed' || kind === 'all') { v.seed = Math.floor(R() * 9999); v.pxSeed = Math.floor(R() * 9999); label.push('pattern ' + v.seed); }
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
      v.cell = pick([8, 10, 12, 14, 14, 16, 20, 24]); label.push(v.cell + ' px squares');
    }
  } else if (mode === 'hero') {
    if (kind === 'field' || kind === 'all') {
      v.time = +(R() * 400).toFixed(2); v.fieldOffsetX = +(base.fieldOffsetX + (R() - .5) * 2).toFixed(2); v.fieldOffsetY = +(base.fieldOffsetY + (R() - .5) * 2).toFixed(2);
      v.fieldWarp = +Math.min(6, Math.max(0, base.fieldWarp + (R() - .5) * 1.6)).toFixed(2); label.push('frame ' + v.time.toFixed(0));
    }
    if (kind === 'layout' || kind === 'all') { heroLayout(v, R); label.push(`mark ${Math.round(v.markX * 100)} % · size ${v.markSize.toFixed(2)}`); }
    if (kind === 'colours' || kind === 'all') { const [n, look] = HERO_LOOKS[(i + Math.floor(R() * 3)) % HERO_LOOKS.length]; Object.assign(v, look); label.push(n); }
  } else if (mode === 'icons') {
    if (kind === 'colours' || kind === 'all') { const [fg, bg] = ICON_LOOKS[i % ICON_LOOKS.length], rest = ACCENTS.filter(a => a !== fg && a !== bg); Object.assign(v, { color: fg, bg, transparent: false, shadowColor: pick(rest), fillColor: pick(rest) }); label.push(`${fg} on ${bg}`); }
    if (kind === 'style' || kind === 'all') { v.weight = pick(['thin', 'thin', 'bold']); v.fill = pick(['none', 'none', 'solid', 'dither']); v.shadow = R() < .4; label.push([v.weight, v.fill !== 'none' && v.fill, v.shadow && 'shadow'].filter(Boolean).join(' · ')); }
  } else {
    if (kind === 'palette' || kind === 'all') {
      if (i < 4) { v.palette = 'auto'; v.colors = [4, 6, 10, 16][i]; label.push(`${v.colors} colours from image`); }
      else { const [pk, P] = pals[(i - 4) % pals.length]; v.palette = pk; label.push(P.name); }
    }
    if (kind === 'dither' || kind === 'all') { v.dither = pick(['none', 'bayer4', 'bayer8', 'floyd']); v.strength = +(.3 + R() * .9).toFixed(2); v.cols = pick([32, 48, 64, 80, 96, 128]); label.push(`${v.cols} squares`); }
  }
  return { v, label: label.join(' · ') };
}
let varySeed = 1, varyKind = LS('varyKind') || {};
function openVariations() {
  const mode = store.s.mode, kinds = $('varyKind');
  if (!KINDS[mode].some(([k]) => k === varyKind[mode])) varyKind[mode] = KINDS[mode][0][0];
  kinds.textContent = ''; kinds.append(...KINDS[mode].map(([k, t]) => el('button', { textContent: t, className: k === varyKind[mode] ? 'on' : '', onclick: () => { varyKind[mode] = k; LS('varyKind', varyKind); openVariations(); } })));
  $('vary').hidden = false; fillVariations();
}
function fillVariations() {
  const mode = store.s.mode, base = structuredClone(store.v), kind = varyKind[mode], R = rng(varySeed++ * 7919), grid = $('varyGrid');
  grid.textContent = '';
  Array.from({ length: 12 }, (_, i) => variant(mode, base, kind, R, i)).forEach(({ v, label }, i) => {
    const c = el('canvas');
    grid.append(el('figure', { onclick: () => { setPresetName((presetName[mode] || 'custom').replace(/ · variation$/, '') + ' · variation'); store.apply(v); $('vary').hidden = true; buildPresetBar(); heroRestart(); } }, c, el('figcaption', { textContent: label || 'variation ' + (i + 1) })));
    setTimeout(() => {   // one per tick, so the sheet appears at once and fills in
      const r = mode === 'field' ? renderField(v, Math.min(1, Math.sqrt(1.2e6 / (v.width * v.height)))) : mode === 'hero' ? cloneCanvas(renderHero(v, Math.min(1, 560 / v.width))) : mode === 'icons' ? renderSheet({ ...v, cell: 3, cols: 7, gap: 3 }, 1) : (img ? renderImage(img, { ...v, cell: Math.max(1, Math.floor(320 / v.cols)) }, 1) : null);
      if (!r) return;
      const tw = Math.min(r.W, 560), th = Math.round(r.H * tw / r.W); c.width = tw; c.height = th;
      const x = c.getContext('2d'); x.imageSmoothingEnabled = r.W > tw * 1.5; x.drawImage(r.canvas, 0, 0, tw, th);
    }, 30 * i);
  });
}
$('varyBtn').onclick = openVariations; $('varyMore').onclick = fillVariations;
$('varyClose').onclick = () => { $('vary').hidden = true; };
$('vary').onclick = e => { if (e.target === $('vary')) $('vary').hidden = true; };

// ----- Hero scene: live preview (animated), pause/play, rebuild, video ----------------------------------------------
let heroLive = null, heroPlaying = true, heroRecording = false, heroFonts = null;
const heroTime = () => (heroPlaying && heroLive ? +heroLive.time().toFixed(2) : store.s.hero.time);
function heroStart() {
  if (heroLive) return;
  heroFonts ??= loadHeroFonts('/fonts/');
  try {
    heroLive = mountHero(out, () => store.s.hero, { playing: () => heroPlaying, pausedTime: () => store.s.hero.time, maxScale: 3 });
    heroLive.replay();
  } catch (e) { $('info').textContent = 'Hero scene needs WebGL: ' + e.message; }
}
function heroStop() { heroLive?.stop(); heroLive = null; }
/** After a preset, a variation or a loaded file: jump to its frame and build the mark again. */
function heroRestart() { if (store.s.mode !== 'hero' || !heroLive) return; heroLive.setTime(store.v.time); heroLive.replay(); }
function setHeroPlaying(on) {
  // Pausing keeps the frame on screen in the settings, so exports and the Frame slider match it.
  if (!on && heroLive) { store.set('time', +Math.min(400, heroLive.time()).toFixed(2)); store.commit(); }
  else if (on && heroLive) heroLive.setTime(store.s.hero.time);
  heroPlaying = on;
  $('heroPlay').textContent = on ? '❚❚ Pause' : '▶ Play'; $('heroPlay').title = on ? 'Pause on this frame' : 'Play the flow';
  schedule();
}
$('heroPlay').onclick = () => setHeroPlaying(!heroPlaying);
$('heroRebuild').onclick = () => heroLive?.replay();
async function recordHeroVideo() {
  closePop(); if (heroRecording) return;
  heroRecording = true; schedule();
  const S = { ...store.v }, start = heroTime();
  try {
    await heroFonts;
    await exportVideo(S, start, presetName.hero || 'custom', p => { $('info').textContent = `Recording video… ${Math.round(p * 100)} %`; });
    toast('Video downloaded');
  } catch (e) { alert('Video failed: ' + e.message); }
  heroRecording = false; schedule();
}
const cloneCanvas = r => { const c = el('canvas', { width: r.W, height: r.H }); c.getContext('2d').drawImage(r.canvas, 0, 0); return { ...r, canvas: c }; };
// Brand-only colour sets for the Colours variations (the first two are the site's light and dark).
const HERO_LOOKS = [
  ['Light (site)', { bg: '#F4F2EE', textColor: '#0B0A14', labelColor: '#6B5B5E', patternColor: '#2C1412', cMist: '#DDE4FF', cGlyph: '#2D36FF', cCoral: '#FF5E55', cCoralD: '#E14A42', cRed: '#E42114', cRedD: '#B5180E', accent: '#E42114' }],
  ['Dark (site)', { bg: '#0F1020', textColor: '#F4F5FF', labelColor: '#9AA0C8', patternColor: '#DDE4FF', cMist: '#1A1D45', cGlyph: '#5D6BFF', cCoral: '#FF5E55', cCoralD: '#C7423B', cRed: '#E42114', cRedD: '#8F130B', accent: '#E42114' }],
  ['Mist', { bg: '#DDE4FF', textColor: '#0D0E1C', labelColor: '#2D36FF', patternColor: '#1A18FF', cMist: '#F4F2EE', cGlyph: '#1A18FF', cCoral: '#FF5E55', cCoralD: '#E14A42', cRed: '#E42114', cRedD: '#B5180E', accent: '#E42114' }],
  ['Night, coral field', { bg: '#0D0E1C', textColor: '#F4F2EE', labelColor: '#7C8DFF', patternColor: '#DDE4FF', cMist: '#15172B', cGlyph: '#FF5E55', cCoral: '#DDE4FF', cCoralD: '#7C8DFF', cRed: '#E42114', cRedD: '#8F130B', accent: '#FF5E55' }],
  ['Royal blue', { bg: '#2D36FF', textColor: '#FFFFFF', labelColor: '#DDE4FF', patternColor: '#FFFFFF', cMist: '#1A18FF', cGlyph: '#7C8DFF', cCoral: '#FF5E55', cCoralD: '#E14A42', cRed: '#E42114', cRedD: '#B5180E', accent: '#FF5E55' }],
  ['Paper, red field', { bg: '#F4F2EE', textColor: '#2C1412', labelColor: '#6B5B5E', patternColor: '#2C1412', cMist: '#F4F2EE', cGlyph: '#E42114', cCoral: '#2D36FF', cCoralD: '#1A18FF', cRed: '#E42114', cRedD: '#B5180E', accent: '#E42114' }],
  ['Red', { bg: '#E42114', textColor: '#FFFFFF', labelColor: '#F4F2EE', patternColor: '#FFFFFF', cMist: '#E42114', cGlyph: '#FF5E55', cCoral: '#F4F2EE', cCoralD: '#DDE4FF', cRed: '#0D0E1C', cRedD: '#2C1412', accent: '#0D0E1C' }],
  ['Ink', { bg: '#0D0E1C', textColor: '#F4F2EE', labelColor: '#7C8DFF', patternColor: '#F4F2EE', cMist: '#0D0E1C', cGlyph: '#F4F2EE', cCoral: '#FF5E55', cCoralD: '#C7423B', cRed: '#E42114', cRedD: '#8F130B', accent: '#FF5E55' }],
];
/** A new mark position and size that stays clear of the text (tries a few, keeps the first that fits). */
function heroLayout(v, R) {
  const textRight = v.textOn ? (v.textX + Math.min(v.textWidth, v.width)) / v.width : 0;
  for (let n = 0; n < 40; n++) {
    const size = +(.45 + R() * .5).toFixed(2), hx = size * Math.min(v.width, v.height) / 2 / v.width, hy = size * Math.min(v.width, v.height) / 2 / v.height;
    const x = +(Math.max(.15, textRight + hx + .02) + R() * .5).toFixed(3), y = +(.35 + R() * .3).toFixed(3);
    if (x + hx > .98 || y - hy < -.05 || y + hy > 1.05) continue;
    Object.assign(v, { markX: x, markY: y, markSize: size }); return;
  }
  Object.assign(v, { markX: .78, markY: .5, markSize: .45 });
}

// ----- Top-left logo: the Vimaksh mark in pixels (same arrows and colours as the Hero scene) ------------------------
(function drawBrandMark(cells = 22, cssCell = 1.5) {
  const cv = $('brandMark'); if (!cv) return;
  const k = 8, hi = el('canvas', { width: cells * k, height: cells * k }), g = hi.getContext('2d');   // sample 8×8 per cell
  const [bx, by, bw, bh] = MARK_BOX, sc = cells * k / Math.max(bw, bh);
  g.setTransform(sc, 0, 0, sc, (cells * k - bw * sc) / 2 - bx * sc, (cells * k - bh * sc) / 2 - by * sc);
  g.globalCompositeOperation = 'lighter';
  for (const p of MARK) { g.fillStyle = p.red ? '#00ff00' : '#ff0000'; g.fill(new Path2D(p.d)); }
  const d = g.getImageData(0, 0, cells * k, cells * k).data;
  const dpr = devicePixelRatio || 1, px = Math.max(1, Math.round(cssCell * dpr));   // whole device pixels per square
  cv.width = cv.height = cells * px; cv.style.width = cv.style.height = cells * px / dpr + 'px';
  const x = cv.getContext('2d');
  for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) {
    let r = 0, gr = 0;
    for (let yy = 0; yy < k; yy++) for (let xx = 0; xx < k; xx++) { const i = ((cy * k + yy) * cells * k + cx * k + xx) * 4; r += d[i]; gr += d[i + 1]; }
    const n = k * k * 255; if (Math.max(r, gr) / n < .45) continue;
    x.fillStyle = gr > r ? '#E42114' : '#FF5E55'; x.fillRect(cx * px, cy * px, px, px);
  }
})();

// ----- Wiring ----------------------------------------------------------------------------------------------------
let shownMode = null;
function sync() {
  const mode = store.s.mode;
  if (mode !== shownMode) {
    shownMode = mode; buildPresetBar(); buildBody();
    document.querySelectorAll('.modes button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === mode)));
    $('compare').style.display = mode === 'image' ? '' : 'none';
    document.querySelectorAll('.hero-only').forEach(e => { e.style.display = mode === 'hero' ? '' : 'none'; });
    if (mode === 'hero') heroStart(); else heroStop();
  }
  refreshAll();
  $('undo').disabled = !store.canUndo; $('redo').disabled = !store.canRedo;
  schedule();
}
document.querySelectorAll('.modes button').forEach(b => { b.onclick = () => store.setMode(b.dataset.mode); });

// ----- Icons: draw on the preview (click or drag toggles squares); in the whole-set view, click an icon to edit it ----
let paint = null;
const cellAt = e => { const r = out.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * last.gw), Math.floor((e.clientY - r.top) / r.height * last.gh)]; };
out.addEventListener('pointerdown', e => {
  if (store.s.mode !== 'icons' || !last) return;
  const S = store.v, [gx, gy] = cellAt(e);
  if (S.view === 'sheet') { const d = s => Math.hypot(gx - (s.x + s.w / 2), gy - (s.y + s.h / 2)), s = last.slots?.reduce((a, b) => (d(b) < d(a) ? b : a)); if (s && d(s) < s.w) store.patch({ icon: s.name, view: 'icon' }); return; }
  const x = gx - S.pad, y = gy - S.pad; if (x < 0 || y < 0 || x >= ICON_N || y >= ICON_N) return;
  paint = rowsOf(S, S.icon)[y][x] === '#' ? '.' : '#';   // first square decides: draw or erase
  out.setPointerCapture(e.pointerId); setCell(e);
});
out.addEventListener('pointermove', e => { if (paint) setCell(e); });
const endPaint = () => { if (paint) { paint = null; store.commit(); } };
out.addEventListener('pointerup', endPaint); out.addEventListener('pointercancel', endPaint);
function setCell(e) {
  const S = store.v, [gx, gy] = cellAt(e), x = gx - S.pad, y = gy - S.pad;
  if (x < 0 || y < 0 || x >= ICON_N || y >= ICON_N) return;
  const rows = [...rowsOf(S, S.icon)]; if (rows[y][x] === paint) return;
  rows[y] = rows[y].slice(0, x) + paint + rows[y].slice(x + 1);
  store.set('edits', { ...S.edits, [S.icon]: rows });
}
$('undo').onclick = () => store.undo(); $('redo').onclick = () => store.redo();
addEventListener('keydown', e => {
  if (e.target.closest?.('input:not([type=range]):not([type=checkbox]):not([type=color]),select,textarea')) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? store.redo() : store.undo(); }
  else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); store.redo(); }
  else if (k === 'escape') { $('vary').hidden = true; closePop(); }
});
store.on(() => queueMicrotask(sync));
sync();
restoreImage().then(() => { refreshAll(); schedule(); }).catch(e => { $('info').textContent = e.message; });
