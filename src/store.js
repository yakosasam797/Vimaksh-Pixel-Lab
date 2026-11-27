// One state object for the whole app: { mode, field, image, icons, hero }. Undo/redo snapshots it; it is saved in this browser.
import { normalize } from './schema.js';

const KEY = 'vimaksh-pixel-lab:state';
const listeners = new Set(), H = { past: [], future: [], last: null };
const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) return s; } catch {} return {}; };
const init = load(), MODES = ['field', 'image', 'icons', 'hero'];

export const store = {
  s: { mode: MODES.includes(init.mode) ? init.mode : 'field', ...Object.fromEntries(MODES.map(m => [m, normalize(m, init[m])])) },
  get v() { return this.s[this.s.mode]; },
  set(key, value) { this.s[this.s.mode][key] = value; emit(); },
  patch(obj, { record = true } = {}) { Object.assign(this.s[this.s.mode], obj); this.s[this.s.mode] = normalize(this.s.mode, this.s[this.s.mode]); emit(); if (record) this.commit(); },
  apply(obj) { this.s[this.s.mode] = normalize(this.s.mode, obj); emit(); this.commit(); },
  setMode(m) { if (m === this.s.mode) return; this.s.mode = m; emit(); this.commit(); },
  commit() {
    const j = JSON.stringify(this.s); if (j === H.last) return;
    if (H.last !== null) H.past.push(H.last); if (H.past.length > 200) H.past.shift();
    H.future.length = 0; H.last = j; save(); emit();
  },
  undo() { if (!H.past.length) return; H.future.push(H.last); H.last = H.past.pop(); restore(); },
  redo() { if (!H.future.length) return; H.past.push(H.last); H.last = H.future.pop(); restore(); },
  get canUndo() { return H.past.length > 0; },
  get canRedo() { return H.future.length > 0; },
  on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};
H.last = JSON.stringify(store.s);
function restore() { const o = JSON.parse(H.last); store.s = { mode: o.mode, ...Object.fromEntries(MODES.map(m => [m, normalize(m, o[m])])) }; save(); emit(); }
function save() { try { localStorage.setItem(KEY, H.last); } catch {} }
function emit() { for (const f of listeners) f(store.s); }
