// Renders the two looping graphic videos of the landing page:  landing/videos/{aliran-belik,iuran-70-30}.{mp4,webm,webp}
//
//   node scripts/render-landing-videos.cjs [flow|split|all] [--preview]
//
// Needs sharp and ffmpeg, neither is a project dependency:
//   npm i --no-save sharp @ffmpeg-installer/ffmpeg      (or point NODE_PATH at a copy)
// --preview writes a few PNG frames to $PREVIEW_DIR (default: ./video-preview) and stops, so a scene can be looked at before encoding.
//
// Every frame is drawn from code (SVG -> sharp -> raw pixels -> ffmpeg). Nothing is filmed, nothing has text in it:
// the labels live in the HTML, so screen readers, translation and editing keep working.
//
// Loop rule: each scene is periodic in its length T. Every moving thing travels a whole number of its own spacing
// per loop (distance = speed * T = k * spacing), and every pulse repeats a whole number of times in T, so the last frame
// flows straight into the first and no event marks the loop point.

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const sharp = require('sharp');
const FFMPEG = require('@ffmpeg-installer/ffmpeg').path;

const W = 1120, H = 700, FPS = 30;
const OUT = path.join(__dirname, '..', 'landing', 'videos');
const C = { bg: '#124734', deep: '#0e3a2a', water: '#8fd3b5', pale: '#d9f2e6', amber: '#f0a53a', leaf: '#a8d98a' };

// ---------- motion helpers ----------

// The landing's ease-out token, cubic-bezier(0.23, 1, 0.32, 1), solved numerically
function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (t) => ((ax * t + bx) * t + cx) * t;
  const Y = (t) => ((ay * t + by) * t + cy) * t;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 40; i++) {
      const v = X(t);
      if (Math.abs(v - x) < 1e-7) break;
      if (v < x) lo = t; else hi = t;
      t = (lo + hi) / 2;
    }
    return Y(t);
  };
}
const easeOut = cubicBezier(0.23, 1, 0.32, 1);
const mod = (a, n) => ((a % n) + n) % n;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const f1 = (n) => Math.round(n * 10) / 10;

// ---------- geometry ----------

function sampleCubic(p, n = 260) {
  const pts = [];
  let len = 0, prev = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    const x = u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0];
    const y = u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1];
    if (prev) len += Math.hypot(x - prev.x, y - prev.y);
    prev = { x, y, s: len };
    pts.push(prev);
  }
  return { pts, len };
}
function join(a, b) { // b starts where a ends
  const off = a.len;
  return { pts: a.pts.concat(b.pts.slice(1).map((q) => ({ x: q.x, y: q.y, s: q.s + off }))), len: a.len + b.len };
}
function at(poly, s) {
  s = Math.max(0, Math.min(poly.len, s));
  let lo = 0, hi = poly.pts.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (poly.pts[m].s <= s) lo = m; else hi = m; }
  const a = poly.pts[lo], b = poly.pts[hi], k = (s - a.s) / ((b.s - a.s) || 1);
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}
const d3 = (p) => `M${p[0][0]} ${p[0][1]}C${p[1][0]} ${p[1][1]} ${p[2][0]} ${p[2][1]} ${p[3][0]} ${p[3][1]}`;

// ---------- topographic background (marching squares over a smooth height field) ----------

function contourPaths(peaks, wave) {
  const cell = 8, nx = Math.ceil(W / cell) + 1, ny = Math.ceil(H / cell) + 1;
  const height = (x, y) => {
    let v = 0;
    for (const [cx, cy, s, a] of peaks) v += a * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * s * s));
    return v + wave * Math.sin(x / 83 + 1.3) * Math.cos(y / 97 + 0.4) + wave * 0.6 * Math.sin((x + y) / 131);
  };
  const g = [];
  for (let j = 0; j < ny; j++) { g.push(new Float32Array(nx)); for (let i = 0; i < nx; i++) g[j][i] = height(i * cell, j * cell); }
  let weak = '', strong = '';
  for (let li = 0, lv = 0.08; lv < 1.7; lv += 0.09, li++) {
    let d = '';
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const a = g[j][i], b = g[j][i + 1], c = g[j + 1][i + 1], e = g[j + 1][i];
        const idx = (a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (e > lv ? 1 : 0);
        if (idx === 0 || idx === 15) continue;
        const x0 = i * cell, y0 = j * cell;
        const top = [x0 + cell * (lv - a) / (b - a), y0], right = [x0 + cell, y0 + cell * (lv - b) / (c - b)];
        const bottom = [x0 + cell * (lv - e) / (c - e), y0 + cell], left = [x0, y0 + cell * (lv - a) / (e - a)];
        const S = {
          1: [[left, bottom]], 2: [[bottom, right]], 3: [[left, right]], 4: [[top, right]], 5: [[left, top], [bottom, right]],
          6: [[top, bottom]], 7: [[left, top]], 8: [[left, top]], 9: [[top, bottom]], 10: [[top, right], [left, bottom]],
          11: [[top, right]], 12: [[left, right]], 13: [[bottom, right]], 14: [[left, bottom]],
        }[idx];
        for (const [p, q] of S) d += `M${f1(p[0])} ${f1(p[1])}L${f1(q[0])} ${f1(q[1])}`;
      }
    }
    if (li % 5 === 0) strong += d; else weak += d; // every fifth line is an index contour, as on a survey map
  }
  return { weak, strong };
}
async function background(peaks, wave) {
  const { weak, strong } = contourPaths(peaks, wave);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${C.bg}"/>` +
    `<path d="${weak}" fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="1.2"/>` +
    `<path d="${strong}" fill="none" stroke="#fff" stroke-opacity=".15" stroke-width="1.6"/></svg>`;
  return sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer();
}

// ---------- small drawings ----------

function house(x, y, k, color, a) { // x,y = bottom centre
  const w = 22 * k, h = 15 * k, r = 11 * k;
  return `<g fill="${C.deep}" stroke="${color}" stroke-opacity="${a}" stroke-width="${2 * k}" stroke-linejoin="round">` +
    `<rect x="${f1(x - w / 2)}" y="${f1(y - h)}" width="${f1(w)}" height="${f1(h)}"/>` +
    `<path d="M${f1(x - w / 2 - 3 * k)} ${f1(y - h)}L${f1(x)} ${f1(y - h - r)}L${f1(x + w / 2 + 3 * k)} ${f1(y - h)}Z"/></g>`;
}
function tree(x, y, k, color) {
  return `<g fill="${C.deep}" stroke="${color}" stroke-width="${2 * k}" stroke-linejoin="round"><rect x="${f1(x - 2.5 * k)}" y="${f1(y - 10 * k)}" width="${f1(5 * k)}" height="${f1(10 * k)}"/>` +
    `<circle cx="${x}" cy="${f1(y - 22 * k)}" r="${f1(14 * k)}"/></g>`;
}

// ====================================================================================================
// Scene 1: water from the five springs down to their villages. Speed and thickness follow the real debit.
// ====================================================================================================
const FLOW = { T: 12, name: 'aliran-belik', posterAt: 3.7 };
const SPEED_PER_LPS = 26;      // px per second for each L/s
const SPACING = 95;            // target gap between water capsules, adjusted per spring so the loop closes
const DASH = 30;
const SPRINGS = [              // debit in L/s as on the landing; x,y are drawing positions, ordered high to low like the real heights
  { q: 2.1, color: C.amber, phase: 0.00, p: [[150, 70], [60, 250], [300, 420], [190, 590]] },   // Gunungsari, Waspada
  { q: 4.8, color: C.water, phase: 0.37, p: [[400, 110], [520, 250], [330, 430], [430, 600]] }, // Bismo
  { q: 6.1, color: C.water, phase: 0.71, p: [[650, 170], [560, 300], [760, 440], [665, 610]] }, // Kalisari
  { q: 4.7, color: C.water, phase: 0.19, p: [[870, 240], [960, 340], [800, 450], [895, 600]] }, // Wonokerto
  { q: 3.7, color: C.water, phase: 0.53, p: [[1030, 330], [950, 420], [1110, 500], [1045, 585]] }, // Pandansari
].map((s) => {
  const v = SPEED_PER_LPS * s.q;
  const k = Math.round(v * FLOW.T / SPACING);
  const spacing = v * FLOW.T / k;
  const poly = sampleCubic(s.p);
  return { ...s, v, k, spacing, period: FLOW.T / k, width: 2.2 + 0.85 * s.q, poly, d: d3(s.p), arrival: mod((poly.len - DASH) / v, FLOW.T / k) };
});

function frameFlow(t) {
  let g = '';
  for (const s of SPRINGS) {
    const tau = t + s.phase * s.period;
    g += `<path d="${s.d}" fill="none" stroke="${s.color}" stroke-opacity=".16" stroke-width="${f1(s.width + 3)}" stroke-linecap="round"/>`;
    g += `<path d="${s.d}" fill="none" stroke="${s.color}" stroke-width="${f1(s.width)}" stroke-linecap="round" stroke-dasharray="${DASH} ${f1(s.spacing - DASH)}" stroke-dashoffset="${f1(mod(-s.v * tau, s.spacing) * 100) / 100}"/>`;
  }
  for (const s of SPRINGS) {
    const tau = t + s.phase * s.period;
    const [sx, sy] = s.p[0], [ex, ey] = s.p[3];
    // source: a ring leaves the spring each time a new capsule does
    const pd = Math.min(0.9, s.period * 0.85), u = mod(tau, s.period) / pd;
    if (u < 1) g += `<circle cx="${sx}" cy="${sy}" r="${f1(13 + 22 * easeOut(u))}" fill="none" stroke="${s.color}" stroke-opacity="${f1((0.6 * (1 - u)) * 100) / 100}" stroke-width="2"/>`;
    g += `<circle cx="${sx}" cy="${sy}" r="12" fill="${C.deep}" stroke="${s.color}" stroke-width="3"/><circle cx="${sx}" cy="${sy}" r="4" fill="${s.color}"/>`;
    // village: its roofs light up when a capsule arrives
    const since = mod(tau - s.arrival, s.period) / 0.9;
    const glow = 1 - easeOut(clamp01(since));
    g += `<circle cx="${ex}" cy="${ey - 14}" r="52" fill="${s.color}" fill-opacity="${f1(0.3 * glow * 100) / 100}"/>`;
    g += house(ex - 28, ey + 2, 1, s.color, 0.75) + house(ex + 28, ey + 4, 0.85, s.color, 0.75) + house(ex, ey - 2, 1.15, s.color, 0.95);
  }
  return svg(g);
}

// ====================================================================================================
// Scene 2: one Rp 15.000 fee, ten dots of Rp 1.500: seven go to the pipe, three to the green belt.
// ====================================================================================================
const SPLIT = { T: 6, name: 'iuran-70-30', posterAt: 2.4 };
const EMIT = 0.6, SPEED = 230;
const PATTERN = ['A', 'A', 'B', 'A', 'A', 'B', 'A', 'B', 'A', 'A']; // 7 A + 3 B per cycle, the 3 spread out
const trunk = sampleCubic([[215, 350], [330, 290], [420, 410], [520, 350]]);
const branchA = sampleCubic([[520, 350], [640, 350], [740, 215], [895, 190]]);
const branchB = sampleCubic([[520, 350], [640, 350], [740, 485], [895, 515]]);
const route = { A: join(trunk, branchA), B: join(trunk, branchB) };
const arrivals = { A: [], B: [] };
PATTERN.forEach((b, k) => arrivals[b].push(mod(k * EMIT + route[b].len / SPEED, SPLIT.T)));
const mix = (a, b, k) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
function sinceLast(list, t, T) { return Math.min(...list.map((a) => mod(t - a, T))); }

function frameSplit(t) {
  let g = '';
  // track widths 10 : 7 : 3 = the whole fee, 70% and 30%
  g += `<path d="${d3([[215, 350], [330, 290], [420, 410], [520, 350]])}" fill="none" stroke="${C.pale}" stroke-opacity=".14" stroke-width="10" stroke-linecap="round"/>`;
  g += `<path d="${d3([[520, 350], [640, 350], [740, 215], [895, 190]])}" fill="none" stroke="${C.water}" stroke-opacity=".16" stroke-width="7" stroke-linecap="round"/>`;
  g += `<path d="${d3([[520, 350], [640, 350], [740, 485], [895, 515]])}" fill="none" stroke="${C.leaf}" stroke-opacity=".16" stroke-width="3" stroke-linecap="round"/>`;
  g += `<circle cx="520" cy="350" r="13" fill="${C.deep}" stroke="${C.pale}" stroke-opacity=".55" stroke-width="3"/>`;

  // dots in flight
  const nMin = Math.floor((t - 4.5) / EMIT), nMax = Math.floor(t / EMIT);
  for (let n = nMin; n <= nMax; n++) {
    const b = PATTERN[mod(n, PATTERN.length)], r = route[b];
    const s = SPEED * (t - n * EMIT);
    if (s < 0 || s > r.len) continue;
    const p = at(r, s);
    const fadeIn = clamp01(s / 26), fadeOut = clamp01((r.len - s) / 26);
    const col = mix(C.pale, b === 'A' ? C.water : C.leaf, clamp01((s - trunk.len) / 70));
    g += `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(9 * (0.6 + 0.4 * fadeOut))}" fill="${col}" fill-opacity="${f1(fadeIn * fadeOut * 100) / 100}"/>`;
  }

  // source: a ring leaves the house with every dot
  const u = mod(t, EMIT) / 0.5;
  if (u < 1) g += `<circle cx="150" cy="350" r="${f1(40 + 26 * easeOut(u))}" fill="none" stroke="${C.pale}" stroke-opacity="${f1(0.5 * (1 - u) * 100) / 100}" stroke-width="2"/>`;
  g += `<circle cx="150" cy="350" r="40" fill="${C.deep}" stroke="${C.pale}" stroke-opacity=".7" stroke-width="3"/>` + house(150, 366, 1.5, C.pale, 0.95);

  // pipe (tank) and green belt (trees): each gets a small push when a dot lands
  const bumpA = 1 - easeOut(clamp01(sinceLast(arrivals.A, t, SPLIT.T) / 0.9));
  const bumpB = 1 - easeOut(clamp01(sinceLast(arrivals.B, t, SPLIT.T) / 0.9));
  g += `<circle cx="960" cy="190" r="78" fill="${C.water}" fill-opacity="${f1(0.24 * bumpA * 100) / 100}"/>`;
  g += `<g transform="translate(960 190) scale(${f1((1 + 0.05 * bumpA) * 1000) / 1000}) translate(-960 -190)">` +
    // a pipe: elbow tube, a flange at each end, and a drop leaving the open end
    `<path d="M934 238V190Q934 160 964 160H1004" fill="none" stroke="${C.water}" stroke-width="26"/>` +
    `<path d="M934 238V190Q934 160 964 160H1004" fill="none" stroke="${C.deep}" stroke-width="18"/>` +
    `<rect x="919" y="228" width="30" height="10" rx="3" fill="${C.deep}" stroke="${C.water}" stroke-width="3"/>` +
    `<rect x="996" y="145" width="10" height="30" rx="3" fill="${C.deep}" stroke="${C.water}" stroke-width="3"/>` +
    `<path d="M1022 176C1022 176 1010 190 1010 198a12 12 0 0 0 24 0C1034 190 1022 176 1022 176Z" fill="${C.water}" fill-opacity=".85"/></g>`;
  g += `<circle cx="960" cy="515" r="78" fill="${C.leaf}" fill-opacity="${f1(0.24 * bumpB * 100) / 100}"/>`;
  g += `<g transform="translate(960 530) scale(${f1((1 + 0.06 * bumpB) * 1000) / 1000}) translate(-960 -530)">` +
    tree(930, 540, 1, C.leaf) + tree(992, 540, 1, C.leaf) + tree(961, 548, 1.25, C.leaf) + `</g>`;
  return svg(g);
}

// ---------- rendering ----------

const svg = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${inner}</svg>`;

async function frameRaw(bg, svgText) {
  return sharp(bg, { raw: { width: W, height: H, channels: 3 } }).composite([{ input: Buffer.from(svgText) }]).removeAlpha().raw().toBuffer();
}

function encoder(args, file) {
  const p = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-an', ...args, file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => { p.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg exited with ' + c)))); });
  p.stdin.on('error', () => {});
  return { p, done };
}
const write = (stream, buf) => new Promise((res) => { if (stream.write(buf)) res(); else stream.once('drain', res); });

async function renderScene(scene, bg, frame, preview) {
  const N = scene.T * FPS;
  if (preview) {
    const dir = process.env.PREVIEW_DIR || path.join(process.cwd(), 'video-preview');
    fs.mkdirSync(dir, { recursive: true });
    // the last frame, then the first two: the step from last to first must look like any other step
    for (const t of [0, 1 / FPS, scene.T * 0.25, scene.T * 0.5, scene.T - 1 / FPS]) {
      const buf = await frameRaw(bg, frame(t));
      await sharp(buf, { raw: { width: W, height: H, channels: 3 } }).png().toFile(path.join(dir, `${scene.name}-${t.toFixed(2)}.png`));
    }
    console.log(`${scene.name}: preview frames in ${dir}`);
    return;
  }
  fs.mkdirSync(OUT, { recursive: true });
  const mp4 = encoder(['-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'], path.join(OUT, `${scene.name}.mp4`));
  const webm = encoder(['-c:v', 'libvpx-vp9', '-crf', '36', '-b:v', '0', '-deadline', 'good', '-cpu-used', '3', '-row-mt', '1', '-pix_fmt', 'yuv420p'], path.join(OUT, `${scene.name}.webm`));
  for (let i = 0; i < N; i++) {
    const buf = await frameRaw(bg, frame(i / FPS));
    await Promise.all([write(mp4.p.stdin, buf), write(webm.p.stdin, buf)]);
    if (i === Math.round(scene.posterAt * FPS)) {
      await sharp(buf, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 82 }).toFile(path.join(OUT, `${scene.name}.webp`));
    }
  }
  mp4.p.stdin.end(); webm.p.stdin.end();
  await Promise.all([mp4.done, webm.done]);
  for (const ext of ['mp4', 'webm', 'webp']) console.log(`${scene.name}.${ext}  ${(fs.statSync(path.join(OUT, `${scene.name}.${ext}`)).size / 1024).toFixed(0)} KB`);
}

(async () => {
  const which = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'all';
  const preview = process.argv.includes('--preview');
  if (which === 'flow' || which === 'all') {
    const bg = await background([[150, 40, 280, 1.0], [700, -20, 320, 0.75], [1100, 250, 260, 0.4]], 0.07);
    await renderScene(FLOW, bg, frameFlow, preview);
  }
  if (which === 'split' || which === 'all') {
    const bg = await background([[980, 130, 250, 0.95], [980, 560, 230, 0.7], [120, 380, 220, 0.55]], 0.06);
    await renderScene(SPLIT, bg, frameSplit, preview);
  }
})().catch((e) => { console.error(e); process.exit(1); });
