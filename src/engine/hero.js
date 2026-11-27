// Vimaksh hero scene: the website's pixel hero (work.vimaksh.in), as an editable, exportable graphic.
//
// The pixel part is the site's own fragment shader (site src/v5/pixelhero.js), with its fixed numbers turned
// into settings: a flowing field of tiny "> <" chevrons in Electric Blue on Mist, and the six-arrow mark built
// from the same square cells (coral, with the red arrow), which assembles pixel by pixel.
// Around it this module draws, on a 2D canvas: the paper background, the dot-and-cross pattern, the film grain,
// and an optional label and headline, where "<" and ">" are set in the brand red mono like the site's <what if?>.
//
//   await loadHeroFonts('/fonts/');                 // once, before the first render
//   const { canvas, W, H } = renderHero(S, 2);      // a still at 2x (S = settings, see schema.js)
//   const stop = mountHero(previewCanvas, () => S); // live, animated preview; call stop() to end
//
// renderHero(S, scale) returns { canvas, W, H }, the same shape as Pixel Lab's other render functions, so the
// existing PNG/JPG export works with it unchanged.

// The six arrows of the Vimaksh mark (from public/marks/vimaksh-mark.svg, 580 x 580 artboard). red = the red arrow.
export const MARK = [
  { red: false, d: 'M266.659 265.826L214.296 147.278H249.696L287.309 244.963H269.855L307.714 147.278H341.885L289.768 265.826H266.659Z' },
  { red: false, d: 'M266.659 331.127L214.296 449.675H249.696L287.309 351.99H269.855L307.714 449.675H341.885L289.768 331.127H266.659Z' },
  { red: true, d: 'M324.827 243.982L388.664 131L409.844 159.399L353.929 248.057L343.487 234.055L444.555 205.941L465 233.353L338.653 262.52L324.827 243.982Z' },
  { red: false, d: 'M255.454 272.926L178.842 168.185L161.129 198.866L227.028 280.377L235.761 265.25L132.098 249.148L115 278.764L243.891 292.954L255.454 272.926Z' },
  { red: false, d: 'M255.454 324.79L178.842 429.531L161.129 398.85L227.028 317.339L235.761 332.467L132.098 348.568L115 318.953L243.891 304.763L255.454 324.79Z' },
  { red: false, d: 'M299.164 324.79L375.776 429.531L393.489 398.85L327.59 317.339L318.857 332.467L422.52 348.568L439.618 318.953L310.727 304.763L299.164 324.79Z' },
];
export const MARK_BOX = [115, 131, 350, 318.7];   // tight box of the six arrows inside the artboard (same as the site)

export const SANS = "'Inter Tight', ui-sans-serif, sans-serif";
export const MONO = "'JetBrains Mono', ui-monospace, monospace";

/** Load the two brand fonts from `base` (a folder URL holding inter-tight.woff2 and jetbrains-mono-500.woff2). */
export async function loadHeroFonts(base = '/fonts/') {
  const faces = [
    new FontFace('Inter Tight', `url(${base}inter-tight.woff2)`, { weight: '100 900' }),
    new FontFace('JetBrains Mono', `url(${base}jetbrains-mono-500.woff2)`, { weight: '500' }),
  ];
  for (const f of faces) { try { document.fonts.add(await f.load()); } catch (e) { console.warn('Font failed to load:', f.family, e); } }
  await document.fonts.ready;
}

// ---------------------------------------------------------------- WebGL: the pixel field and the mark
const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uCell, uT, uReveal, uPx;
uniform vec4 uMark;      // mark box: x, y (top-left, px), size, 0
uniform vec4 uCopy;      // text box the field thins out under: x0, y0, x1, y1 (px)
uniform vec4 uField;     // scale x, scale y, warp, threshold
uniform vec4 uOpt;       // text fade, edge shimmer, clear margin (cells), pattern style (0 chevrons, 1 squares, 2 dots)
uniform vec2 uOff;       // field offset
uniform vec2 uShow;      // field on, mark on
uniform sampler2D uMask; // r = coral arrows, g = red arrow
uniform vec3 cMist, cGlyph, cCoral, cRed, cCoralD, cRedD;

float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec2(17.1,9.3);a*=.5;}return v;}
float glyph(vec2 s, bool right){
  vec2 g=floor(s*5.); float x=right?g.x:4.-g.x, y=g.y; float d=x-min(y,4.-y);
  return (d>=0.&&d<2.)?1.:0.;
}
void main(){
  vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
  vec2 cell=floor(px/uCell), cc=(cell+.5)*uCell, sub=(px-cell*uCell)/uCell;
  // the flowing field: domain-warped noise, stretched horizontally like scan lines
  vec2 p=cc/uRes.y*uField.xy+uOff; float t=uT;
  vec2 q=vec2(fbm(p+vec2(0.,t*.06)),fbm(p+vec2(5.2,1.3)-vec2(t*.05,0.)));
  float v=fbm(p+uField.z*q+vec2(t*.04,-t*.02));
  // the field thins out under the text
  vec2 inC=step(uCopy.xy,cc)*step(cc,uCopy.zw); float copyFade=inC.x*inC.y;
  float edgeL=smoothstep(uCopy.z+uRes.x*.08,uCopy.z,cc.x)*smoothstep(uCopy.w+uRes.y*.12,uCopy.w,cc.y);
  v-=max(copyFade,edgeL)*uOpt.x;
  float thr=uField.w+(hash(cell+floor(t*6.))-.5)*.035;
  float onB=step(thr,v)*uShow.x;
  // the mark, built of the same cells
  vec2 muv=(cc-uMark.xy)/uMark.z; vec4 m=vec4(0.); float halo=0.;
  if(uShow.y>.5&&muv.x>-.1&&muv.y>-.1&&muv.x<1.1&&muv.y<1.1){
    vec2 uv=clamp(muv,0.,1.);
    if(muv==uv) m=texture2D(uMask,uv);
    float r=uOpt.z*uCell/uMark.z;
    for(int k=0;k<8;k++){float an=float(k)*.7854;vec4 hb=texture2D(uMask,clamp(uv+vec2(cos(an),sin(an))*r,0.,1.));halo=max(halo,max(hb.r,hb.g));}
  }
  float cov=max(m.r,m.g);
  float edge=(cov>.05&&cov<.95)?1.:0.;
  float jit=(noise(cell*.7+vec2(t*1.3,0.))-.5)*uOpt.y*edge;
  float rv=step(hash(cell*1.37+3.1),uReveal*1.15-.05);
  float onM=step(.5,cov+jit)*rv*uShow.y;
  bool isRed=m.g>m.r;
  vec3 col=vec3(0.); float a=0.;
  if(onM>.5){
    float gap=(sub.x<uPx/uCell||sub.y<uPx/uCell)?1.:0.;
    col=isRed?mix(cRed,cRedD,gap*.6):mix(cCoral,cCoralD,gap*.6); a=1.;
  } else if(onB>.5 && halo<.25){
    float g=0.;
    if(uOpt.w<.5){ bool right=mod(cell.y,2.)<1.; vec2 s=(sub-.14)/.72;
      g=(s.x>=0.&&s.y>=0.&&s.x<1.&&s.y<1.)?glyph(s,right):0.; }
    else if(uOpt.w<1.5){ g=(sub.x>.18&&sub.y>.18&&sub.x<.82&&sub.y<.82)?1.:0.; }
    else { g=length(sub-.5)<.28?1.:0.; }
    col=mix(cMist,cGlyph,g); a=1.;
  }
  gl_FragColor=vec4(col*a,a);
}`;

let GL = null;
function getGL() {
  if (GL) return GL;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('WebGL is not available in this browser');
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const cache = {}, U = n => (cache[n] ??= gl.getUniformLocation(prog, n));
  // the mark rasterised once into a mask: coral arrows in red, the red arrow in green
  const S = 512, mc = document.createElement('canvas'); mc.width = mc.height = S;
  const g = mc.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighter';
  const [bx, by, bw, bh] = MARK_BOX, sc = S / Math.max(bw, bh), ox = (S - bw * sc) / 2, oy = (S - bh * sc) / 2;
  g.setTransform(sc, 0, 0, sc, ox - bx * sc, oy - by * sc);
  for (const p of MARK) { g.fillStyle = p.red ? '#00ff00' : '#ff0000'; g.fill(new Path2D(p.d)); }
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mc);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(U('uMask'), 0);
  return (GL = { canvas, gl, U });
}

const rgb = h => { const n = parseInt(String(h).replace('#', '').slice(0, 6), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const STYLE = { chevrons: 0, squares: 1, dots: 2 };

/** Where the mark sits and how big a cell is, in output pixels. Same rule as the site: snapped to the cell grid. */
export function markLayout(S, W, H) {
  const size = Math.min(W, H) * S.markSize;
  const cell = Math.max(2, Math.round(size / S.cells));
  let mx = W * S.markX - size / 2, my = H * S.markY - size / 2;
  mx = Math.round(mx / cell) * cell; my = Math.round(my / cell) * cell;
  return { x: mx, y: my, size: Math.round(size / cell) * cell, cell };
}

function drawPixels(ctx, S, scale, W, H, copy, time, reveal) {
  if (!S.fieldOn && !S.markOn) return;
  const { canvas, gl, U } = getGL();
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  gl.viewport(0, 0, W, H);
  const m = markLayout(S, W, H);
  gl.uniform2f(U('uRes'), W, H); gl.uniform1f(U('uCell'), m.cell); gl.uniform1f(U('uPx'), Math.max(1, scale));
  gl.uniform1f(U('uT'), time); gl.uniform1f(U('uReveal'), reveal);
  gl.uniform4f(U('uMark'), m.x, m.y, m.size, 0);
  gl.uniform4f(U('uCopy'), ...copy);
  gl.uniform4f(U('uField'), S.fieldScaleX, S.fieldScaleY, S.fieldWarp, .75 - S.fieldAmount * .38);
  gl.uniform4f(U('uOpt'), S.textFade, S.shimmer, S.markMargin, STYLE[S.fieldStyle] ?? 0);
  gl.uniform2f(U('uOff'), S.fieldOffsetX, S.fieldOffsetY);
  gl.uniform2f(U('uShow'), S.fieldOn ? 1 : 0, S.markOn ? 1 : 0);
  for (const k of ['cMist', 'cGlyph', 'cCoral', 'cRed', 'cCoralD', 'cRedD']) gl.uniform3fv(U(k), rgb(S[k]));
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  ctx.drawImage(canvas, 0, 0);
}

// ---------------------------------------------------------------- 2D: background, pattern, grain, text
function hexA(h, a) { const [r, g, b] = rgb(h); return `rgba(${r * 255 | 0},${g * 255 | 0},${b * 255 | 0},${Math.max(0, Math.min(1, a))})`; }

/** The site's page pattern: a 24 px dot grid and a faint "+" every 192 px. */
function drawPattern(ctx, S, scale, W, H) {
  const step = 24 * scale, r = .9 * scale;
  ctx.fillStyle = hexA(S.patternColor, S.dotAlpha * S.patternStrength);
  ctx.beginPath();
  for (let y = scale; y < H; y += step) for (let x = scale; x < W; x += step) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2); }
  ctx.fill();
  const big = 192 * scale, arm = 6 * scale;
  ctx.strokeStyle = hexA(S.patternColor, S.crossAlpha * S.patternStrength); ctx.lineWidth = Math.max(1, scale);
  ctx.beginPath();
  for (let y = 96 * scale; y < H + big; y += big) for (let x = 96 * scale; x < W + big; x += big) {
    ctx.moveTo(x, y - arm); ctx.lineTo(x, y + arm); ctx.moveTo(x - arm, y); ctx.lineTo(x + arm, y);
  }
  ctx.stroke();
}

let NOISE = null;
function drawGrain(ctx, S, scale, W, H) {
  if (!NOISE) {
    NOISE = document.createElement('canvas'); NOISE.width = NOISE.height = 220;
    const g = NOISE.getContext('2d'), d = g.createImageData(220, 220);
    let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < d.data.length; i += 4) { const v = rnd() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0);
  }
  ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = S.grain;
  const pat = ctx.createPattern(NOISE, 'repeat'); pat.setTransform(new DOMMatrix().scale(Math.max(1, scale * .9)));
  ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H); ctx.restore();
}

/** Split a headline into styled runs. "<" and ">" become red mono; with bracketStyle 'highlight' the words between
 *  them are red too (like the site's <what if?>); 'brackets' keeps the words in the text colour; 'plain' shows the
 *  brackets as ordinary characters. */
function runs(text, S) {
  const out = []; let inside = false;
  for (const part of String(text).split(/([<>])/)) {
    if (!part) continue;
    if ((part === '<' || part === '>') && S.bracketStyle !== 'plain') { out.push({ t: part, mono: true, accent: true }); inside = part === '<'; continue; }
    out.push({ t: part, mono: false, accent: S.bracketStyle === 'highlight' && inside });
  }
  return out;
}

function layoutText(ctx, S, scale) {
  const size = S.textSize * scale, lh = size * S.lineHeight, maxW = S.textWidth * scale;
  const fSans = `500 ${size}px ${SANS}`, fMono = `500 ${size * .78}px ${MONO}`;
  const measure = (piece) => { ctx.font = piece.mono ? fMono : fSans; ctx.letterSpacing = piece.mono ? '0px' : `${-.035 * size}px`; return ctx.measureText(piece.t).width + (piece.mono ? .16 * size : 0); };
  const lines = [];
  for (const raw of String(S.headline).split('\n')) {
    // break into words (keeping spaces) so long lines can wrap at the text width
    const pieces = runs(raw, S).flatMap(r => r.t.split(/(\s+)/).filter(Boolean).map(t => ({ ...r, t })));
    let line = [], w = 0;
    for (const p of pieces) {
      const pw = measure(p);
      if (w + pw > maxW && line.length && !/^\s+$/.test(p.t)) { lines.push({ pieces: line, w }); line = []; w = 0; if (/^\s+$/.test(p.t)) continue; }
      if (!line.length && /^\s+$/.test(p.t)) continue;
      line.push({ ...p, w: pw }); w += pw;
    }
    lines.push({ pieces: line, w });
  }
  const x0 = S.textX * scale; let y = S.textY * scale;
  const label = S.labelOn && S.label ? { y, size: S.labelSize * scale } : null;
  if (label) y += label.size * 1.45 + S.labelGap * scale;
  ctx.font = fSans; const fm = ctx.measureText('Hg');
  const asc = fm.fontBoundingBoxAscent ?? size * .9, desc = fm.fontBoundingBoxDescent ?? size * .25;
  const headTop = y;
  lines.forEach((l, i) => { l.base = headTop + i * lh + (lh - (asc + desc)) / 2 + asc; });
  const bottom = headTop + lines.length * lh;
  const right = x0 + Math.max(0, ...lines.map(l => l.w));
  const pad = 24 * scale;
  return { S, scale, x0, label, lines, size, fSans, fMono, box: [x0 - pad, (label ? label.y : headTop) - pad, right + pad, bottom + pad] };
}

function drawText(ctx, L) {
  const { S, scale, x0, label, lines, size, fSans, fMono } = L;
  ctx.save(); ctx.textBaseline = 'alphabetic';
  if (label) {
    ctx.font = `500 ${label.size}px ${MONO}`; ctx.letterSpacing = `${.06 * label.size}px`;
    const base = label.y + label.size * 1.1; let x = x0;
    if (S.labelChev) { ctx.fillStyle = S.accent; ctx.fillText('>', x, base); x += ctx.measureText('> ').width; }
    ctx.fillStyle = S.labelColor; ctx.fillText(String(S.label).toUpperCase(), x, base);
  }
  for (const l of lines) {
    let x = x0;
    for (const p of l.pieces) {
      ctx.fillStyle = p.accent ? S.accent : S.textColor;
      if (p.mono) { ctx.font = fMono; ctx.letterSpacing = '0px'; ctx.fillText(p.t, x + .08 * size, l.base - .06 * size); }
      else { ctx.font = fSans; ctx.letterSpacing = `${-.035 * size}px`; ctx.fillText(p.t, x, l.base); }
      x += p.w;
    }
  }
  ctx.restore();
}

/**
 * Render a still. S = settings (schema.js). scale = output multiplier (1, 2, 4).
 * Options: time (field time, default S.time), reveal (0..1, default S.reveal), canvas (reuse a canvas).
 * Returns { canvas, W, H }.
 */
export function renderHero(S, scale = 1, o = {}) {
  const W = Math.round(S.width * scale), H = Math.round(S.height * scale);
  const out = o.canvas || document.createElement('canvas');
  if (out.width !== W) out.width = W; if (out.height !== H) out.height = H;
  const ctx = out.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  if (!S.transparent) { ctx.fillStyle = S.bg; ctx.fillRect(0, 0, W, H); }
  if (S.patternOn) drawPattern(ctx, S, scale, W, H);
  const text = S.textOn ? layoutText(ctx, S, scale) : null;
  const copy = text ? text.box : [-1e5, -1e5, -1e5, -1e5];
  drawPixels(ctx, S, scale, W, H, copy, o.time ?? S.time, o.reveal ?? S.reveal);
  if (S.grain > 0 && !S.transparent) drawGrain(ctx, S, scale, W, H);
  if (text) drawText(ctx, text);
  return { canvas: out, W, H };
}

/**
 * Live preview: animates into `canvas` (sized by CSS) at 30 fps. getS() returns the current settings each frame.
 * Options: playing() -> bool (pause when false), onTime(t) (current field time), assemble (replay the mark build).
 * Returns { stop, replay, time() }.
 */
export function mountHero(canvas, getS, o = {}) {
  let t = getS().time, raf = 0, last = performance.now(), acc = 0, build = 1;   // build: 0..1 progress of the assembly
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const S = getS(), dt = Math.min(.1, (now - last) / 1000); last = now; acc += dt;
    if (acc < 1 / 30) return; const step = acc; acc = 0;
    if (o.playing ? o.playing() : true) t += step * S.speed;
    else if (o.pausedTime) t = o.pausedTime();   // Pixel Lab: when paused, the Frame slider sets the time
    if (build < 1) build = Math.min(1, build + step / Math.max(.2, S.buildTime));
    const reveal = S.reveal * (1 - Math.pow(1 - build, 3));   // the site's ease-out
    const cssW = canvas.clientWidth || S.width, scale = Math.min(o.maxScale ?? Infinity, cssW * (devicePixelRatio || 1) / S.width);   // Pixel Lab: cap when zoomed in
    renderHero(S, scale, { canvas, time: t, reveal });
    o.onTime?.(t);
  };
  raf = requestAnimationFrame(frame);
  return {
    stop: () => cancelAnimationFrame(raf),
    replay: () => { build = 0; },            // rebuild the mark pixel by pixel
    time: () => t, setTime: v => { t = v; },
  };
}
