// Mode C: pixel icons in the Vimaksh identity. Every icon is a 12×12 bitmap with a one-square stroke ('#' = on).
// Styling (colour, weight, fill, dither, shadow, background) is applied on top, so the whole set stays consistent.
import { BAYER4 } from './core.js';

export const N = 12;
const I = s => s.trim().split('\n').map(r => r.trim());
export const ICONS = {
  home: I(`
    .....##.....
    ....#..#....
    ...#....#...
    ..#......#..
    .#........#.
    #..........#
    #..........#
    #...####...#
    #...#..#...#
    #...#..#...#
    #...#..#...#
    #####..#####`),
  chart: I(`
    #...........
    #...........
    #.........#.
    #........#..
    #..#....#...
    #.#.#..#....
    ##...##.....
    #...........
    #...........
    #...........
    #...........
    ############`),
  user: I(`
    ....####....
    ...#....#...
    ...#....#...
    ...#....#...
    ....####....
    ............
    ..########..
    .#........#.
    #..........#
    #..........#
    #..........#
    #..........#`),
  heart: I(`
    ............
    .###....###.
    #...#..#...#
    #....##....#
    #..........#
    #..........#
    .#........#.
    ..#......#..
    ...#....#...
    ....#..#....
    .....##.....
    ............`),
  search: I(`
    ..####......
    .#....#.....
    #......#....
    #......#....
    #......#....
    #......#....
    .#....#.....
    ..####.#....
    ........#...
    .........#..
    ..........#.
    ...........#`),
  lock: I(`
    ....####....
    ...#....#...
    ..#......#..
    ..#......#..
    ..#......#..
    ############
    #..........#
    #....##....#
    #....##....#
    #..........#
    #..........#
    ############`),
  shield: I(`
    ############
    #..........#
    #..........#
    #.......#..#
    #......#...#
    #..#..#....#
    #...##.....#
    .#........#.
    ..#......#..
    ...#....#...
    ....#..#....
    .....##.....`),
  calendar: I(`
    ..#..#..#...
    ############
    #..........#
    ############
    #..........#
    #..........#
    #..........#
    #..........#
    #..........#
    #..........#
    #..........#
    ############`),
  database: I(`
    .##########.
    #..........#
    .##########.
    #..........#
    .##########.
    #..........#
    .##########.
    #..........#
    .##########.
    #..........#
    .##########.
    ............`),
  mail: I(`
    ............
    ############
    #..........#
    ##........##
    #.#......#.#
    #..#....#..#
    #...#..#...#
    #....##....#
    #..........#
    #..........#
    ############
    ............`),
  circle: I(`
    ....####....
    ..##....##..
    .#........#.
    .#........#.
    #..........#
    #..........#
    #..........#
    #..........#
    .#........#.
    .#........#.
    ..##....##..
    ....####....`),
  clock: I(`
    ....####....
    ..##....##..
    .#........#.
    .#....#...#.
    #.....#....#
    #.....#....#
    #.....####.#
    #..........#
    .#........#.
    .#........#.
    ..##....##..
    ....####....`),
  file: I(`
    #######.....
    #......#....
    #.......#...
    #........#..
    #.........#.
    #.........#.
    #.........#.
    #.........#.
    #.........#.
    #.........#.
    #.........#.
    ###########.`),
  folder: I(`
    #####.......
    #....#......
    #.....######
    #..........#
    ############
    #..........#
    #..........#
    #..........#
    #..........#
    #..........#
    #..........#
    ############`),
  copy: I(`
    #######.....
    #.....#.....
    #.....#.....
    #..#######..
    #..#.....#..
    #..#.....#..
    ####.....#..
    ...#.....#..
    ...#.....#..
    ...#######..
    ............
    ............`),
  cloud: I(`
    ............
    ............
    ............
    ....####....
    ...#....#...
    .###.....##.
    #..........#
    #..........#
    .##########.
    ............
    ............
    ............`),
  check: I(`
    ............
    ............
    ...........#
    ..........#.
    .........#..
    #.......#...
    .#.....#....
    ..#...#.....
    ...#.#......
    ....#.......
    ............
    ............`),
  close: I(`
    #..........#
    .#........#.
    ..#......#..
    ...#....#...
    ....#..#....
    .....##.....
    .....##.....
    ....#..#....
    ...#....#...
    ..#......#..
    .#........#.
    #..........#`),
  focus: I(`
    ###......###
    #..........#
    #..........#
    ............
    ....####....
    ....#..#....
    ....#..#....
    ....####....
    ............
    #..........#
    #..........#
    ###......###`),
  grid: I(`
    .####..####.
    #....##....#
    #....##....#
    #....##....#
    #....##....#
    .####..####.
    .####..####.
    #....##....#
    #....##....#
    #....##....#
    #....##....#
    .####..####.`),
  arrow: I(`
    ............
    ............
    .......#....
    ........#...
    .........#..
    ###########.
    .........#..
    ........#...
    .......#....
    ............
    ............
    ............`),
  mark: I(`
    ............
    ............
    .#........#.
    ..#......#..
    ...#....#...
    ....#..#....
    ...#....#...
    ..#......#..
    .#........#.
    ............
    ............
    ............`),
  chat: I(`
    ............
    ############
    #..........#
    #..........#
    #..##..##..#
    #..........#
    #..........#
    ############
    ..##........
    ..#.........
    ............
    ............`),
  play: I(`
    ..#.........
    ..##........
    ..#.#.......
    ..#..#......
    ..#...#.....
    ..#....#....
    ..#....#....
    ..#...#.....
    ..#..#......
    ..#.#.......
    ..##........
    ..#.........`),
  download: I(`
    .....##.....
    .....##.....
    .....##.....
    ..#..##..#..
    ...#.##.#...
    ....####....
    .....##.....
    ............
    #..........#
    #..........#
    ############
    ............`),
  bell: I(`
    .....##.....
    ....#..#....
    ...#....#...
    ...#....#...
    ..#......#..
    ..#......#..
    ..#......#..
    .#........#.
    ############
    ............
    ....####....
    ............`),
  wave: I(`
    ............
    ............
    ..##....##..
    .#..#..#..#.
    #....##....#
    ............
    ..##....##..
    .#..#..#..#.
    #....##....#
    ............
    ............
    ............`),
};
export const ICON_NAMES = Object.keys(ICONS);
export const blank = () => Array.from({ length: N }, () => '.'.repeat(N));
export const rowsOf = (S, name) => S.edits?.[name] ?? ICONS[name] ?? blank();
export const allNames = S => [...ICON_NAMES, ...Object.keys(S.edits || {}).filter(n => !ICONS[n])];

/** Apply the style to one 12×12 bitmap: returns a grid of colours (null = empty). */
export function styleIcon(S, rows) {
  const w2 = S.weight === 'bold' ? 1 : 0, sx = S.shadow ? Math.max(0, S.shadowX) : 0, sy = S.shadow ? Math.max(0, S.shadowY) : 0;
  const p = S.pad, G = N + w2, W = G + 2 * p + sx, H = G + 2 * p + sy;
  // stroke (optionally thickened by one square to the right and down)
  const st = new Uint8Array(G * G);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (rows[y]?.[x] === '#') {
    st[y * G + x] = 1; if (w2) { st[y * G + x + 1] = 1; st[(y + 1) * G + x] = 1; st[(y + 1) * G + x + 1] = 1; }
  }
  // interior: empty cells that can't reach the border
  const outside = new Uint8Array(G * G), q = [];
  for (let i = 0; i < G; i++) for (const [x, y] of [[i, 0], [i, G - 1], [0, i], [G - 1, i]]) { const k = y * G + x; if (!st[k] && !outside[k]) { outside[k] = 1; q.push(k); } }
  while (q.length) { const k = q.pop(), x = k % G, y = (k / G) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= G || ny >= G) continue; const j = ny * G + nx; if (!st[j] && !outside[j]) { outside[j] = 1; q.push(j); } } }
  const cells = new Array(W * H).fill(S.transparent ? null : S.bg);
  const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) cells[y * W + x] = c; };
  if (S.shadow) for (let k = 0; k < G * G; k++) if (st[k]) put(k % G + p + S.shadowX, ((k / G) | 0) + p + S.shadowY, S.shadowColor);
  if (S.fill !== 'none') for (let k = 0; k < G * G; k++) if (!st[k] && !outside[k]) {
    const x = k % G, y = (k / G) | 0;
    if (S.fill === 'solid' || BAYER4[y & 3][x & 3] < S.ditherAmount) put(x + p, y + p, S.fillColor);
  }
  for (let k = 0; k < G * G; k++) if (st[k]) put(k % G + p, ((k / G) | 0) + p, S.color);
  return { W, H, cells };
}

const draw = (ctx, g, ox, oy, cell) => { for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) { const c = g.cells[y * g.W + x]; if (c) { ctx.fillStyle = c; ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell); } } };
const makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };

export function renderIcon(S, name, scale = 1) {
  const g = styleIcon(S, rowsOf(S, name)), cell = Math.max(1, Math.round(S.cell * scale)), c = makeCanvas(g.W * cell, g.H * cell);
  draw(c.getContext('2d'), g, 0, 0, cell);
  return { canvas: c, W: c.width, H: c.height, cell, grid: g, gw: g.W, gh: g.H, cells: g.cells };
}

/** The whole set on one sheet: `cols` icons per row, `gap` squares between them. */
export function sheetGrid(S) {
  const names = allNames(S), gs = names.map(n => styleIcon(S, rowsOf(S, n))), w = gs[0].W, h = gs[0].H, cols = Math.min(S.cols, names.length), rowsN = Math.ceil(names.length / cols), gap = S.gap, m = S.gap;
  const W = m * 2 + cols * w + (cols - 1) * gap, H = m * 2 + rowsN * h + (rowsN - 1) * gap, cells = new Array(W * H).fill(S.transparent ? null : S.bg), slots = [];
  gs.forEach((g, i) => {
    const ox = m + (i % cols) * (w + gap), oy = m + Math.floor(i / cols) * (h + gap); slots.push({ name: names[i], x: ox, y: oy, w, h });
    for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) { const c = g.cells[y * g.W + x]; if (c) cells[(oy + y) * W + ox + x] = c; }
  });
  return { W, H, cells, slots };
}
export function renderSheet(S, scale = 1) {
  const g = sheetGrid(S), cell = Math.max(1, Math.round(S.cell * scale)), c = makeCanvas(g.W * cell, g.H * cell);
  draw(c.getContext('2d'), g, 0, 0, cell);
  return { canvas: c, W: c.width, H: c.height, cell, grid: g, gw: g.W, gh: g.H, cells: g.cells, slots: g.slots };
}

/** SVG sprite: one <symbol> per icon (id="vx-<name>"), each square merged into runs. Use with <svg><use href="#vx-home"/></svg>. */
export function spriteSVG(S) {
  const sym = allNames(S).map(n => {
    const g = styleIcon({ ...S, transparent: true }, rowsOf(S, n)), by = new Map();
    for (let y = 0; y < g.H; y++) { let x = 0; while (x < g.W) { const c = g.cells[y * g.W + x]; if (!c) { x++; continue; } let e = x + 1; while (e < g.W && g.cells[y * g.W + e] === c) e++; if (!by.has(c)) by.set(c, []); by.get(c).push(`M${x} ${y}h${e - x}v1h-${e - x}z`); x = e; } }
    return `  <symbol id="vx-${n}" viewBox="0 0 ${g.W} ${g.H}">${[...by].map(([c, d]) => `<path fill="${c}" d="${d.join('')}"/>`).join('')}</symbol>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" style="display:none" shape-rendering="crispEdges">\n${sym.join('\n')}\n</svg>`;
}
