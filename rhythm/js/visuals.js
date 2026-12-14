'use strict';
/* ---------- Visuals drawn as plain SVG: mood map, year garden, yarn, pattern web, spiral, urge waves, Oni-chan's map ---------- */
const viz = { mood: null, garden: null, sig: {} };
const hash01 = (str, salt) => { let h = 2166136261 ^ salt; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; };

// ---- A small SVG kit: scales, smooth curves, colours and animations ----
// The curve and colour maths follow d3 (curveBasis, curveCatmullRom, interpolateRainbow), so the pictures look as before.
const fx = v => Math.round(v * 100) / 100;
const lin = (d0, d1, r0, r1) => v => r0 + (v - d0) / (d1 - d0) * (r1 - r0);
const sum = (a, f = v => v) => a.reduce((s, v) => s + f(v), 0);
const mean = (a, f = v => v) => a.length ? sum(a, f) / a.length : NaN;
const range = (a, b, step = 1) => { const n = Math.max(0, Math.ceil((b - a) / step)); return Array.from({ length: n }, (_, i) => a + i * step); };
const svgOpen = (W, H, label) => `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">`;
// Open B-spline (d3.curveBasis).
function curveBasis(pts) {
  if (!pts.length) return '';
  let [x0, y0] = pts[0], d = `M${fx(x0)},${fx(y0)}`; if (pts.length === 1) return d;
  let [x1, y1] = pts[1]; if (pts.length === 2) return d + `L${fx(x1)},${fx(y1)}`;
  const bz = (x, y) => `C${fx((2 * x0 + x1) / 3)},${fx((2 * y0 + y1) / 3)},${fx((x0 + 2 * x1) / 3)},${fx((y0 + 2 * y1) / 3)},${fx((x0 + 4 * x1 + x) / 6)},${fx((y0 + 4 * y1 + y) / 6)}`;
  d += `L${fx((5 * x0 + x1) / 6)},${fx((5 * y0 + y1) / 6)}`;
  for (let i = 2; i < pts.length; i++) { const [x, y] = pts[i]; d += bz(x, y); x0 = x1; y0 = y1; x1 = x; y1 = y; }
  return d + bz(x1, y1) + `L${fx(x1)},${fx(y1)}`;
}
// Closed B-spline (d3.curveBasisClosed), for island shapes.
function curveBasisClosed(pts) {
  const [p0, p1, p2] = pts; let [x0, y0] = p1, [x1, y1] = p2;
  const bz = (x, y) => `C${fx((2 * x0 + x1) / 3)},${fx((2 * y0 + y1) / 3)},${fx((x0 + 2 * x1) / 3)},${fx((y0 + 2 * y1) / 3)},${fx((x0 + 4 * x1 + x) / 6)},${fx((y0 + 4 * y1 + y) / 6)}`;
  let d = `M${fx((p0[0] + 4 * p1[0] + p2[0]) / 6)},${fx((p0[1] + 4 * p1[1] + p2[1]) / 6)}`;
  for (const [x, y] of [...pts.slice(3), p0, p1, p2]) { d += bz(x, y); x0 = x1; y0 = y1; x1 = x; y1 = y; }
  return d + 'Z';
}
// Centripetal Catmull–Rom spline through every point (d3.curveCatmullRom, alpha 0.5).
function curveCatmullRom(pts, alpha = .5) {
  let d = '', n = 0, x0, y0, x1, y1, x2, y2, l01a = 0, l12a = 0, l23a = 0, l01_2a = 0, l12_2a = 0, l23_2a = 0;
  const seg = (x, y) => {
    let ax = x1, ay = y1, bx = x2, by = y2;
    if (l01a > 1e-12) { const a = 2 * l01_2a + 3 * l01a * l12a + l12_2a, m = 3 * l01a * (l01a + l12a); ax = (x1 * a - x0 * l12_2a + x2 * l01_2a) / m; ay = (y1 * a - y0 * l12_2a + y2 * l01_2a) / m; }
    if (l23a > 1e-12) { const b = 2 * l23_2a + 3 * l23a * l12a + l12_2a, m = 3 * l23a * (l23a + l12a); bx = (x2 * b + x1 * l23_2a - x * l12_2a) / m; by = (y2 * b + y1 * l23_2a - y * l12_2a) / m; }
    d += `C${fx(ax)},${fx(ay)},${fx(bx)},${fx(by)},${fx(x2)},${fx(y2)}`;
  };
  for (const [x, y] of pts) {
    if (n) { const dx = x2 - x, dy = y2 - y; l23_2a = Math.pow(dx * dx + dy * dy, alpha); l23a = Math.sqrt(l23_2a); }
    if (n === 0) { n = 1; d = `M${fx(x)},${fx(y)}`; } else if (n === 1) n = 2; else { n = 3; seg(x, y); }
    l01a = l12a; l12a = l23a; l01_2a = l12_2a; l12_2a = l23_2a; x0 = x1; x1 = x2; x2 = x; y0 = y1; y1 = y2; y2 = y;
  }
  if (n === 2) d += `L${fx(x2)},${fx(y2)}`; else if (n === 3) { l23_2a = l23a = 0; seg(x2, y2); }
  return d;
}
// A ring slice around the centre; angles in radians, 0 at the top, clockwise (like d3.arc).
function arcPath(r0, r1, a0, a1) {
  const P = (r, a) => `${fx(r * Math.sin(a))},${fx(-r * Math.cos(a))}`, big = a1 - a0 > Math.PI ? 1 : 0;
  return `M${P(r1, a0)}A${r1},${r1},0,${big},1,${P(r1, a1)}L${P(r0, a1)}A${r0},${r0},0,${big},0,${P(r0, a0)}Z`;
}
const hex2 = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
const rgbHex = (r, g, b) => '#' + hex2(r) + hex2(g) + hex2(b);
// Lighter (k > 0) or darker (k < 0), like d3's brighter/darker.
const shade = (hex, k) => { const f = Math.pow(1 / .7, k), n = parseInt(hex.slice(1), 16); return rgbHex((n >> 16 & 255) * f, (n >> 8 & 255) * f, (n & 255) * f); };
function hslHex(h, s, l) {
  h = h % 360 + (h < 0) * 360; const m2 = l + (l < .5 ? l : 1 - l) * s, m1 = 2 * l - m2;
  const c = h => (h < 60 ? m1 + (m2 - m1) * h / 60 : h < 180 ? m2 : h < 240 ? m1 + (m2 - m1) * (240 - h) / 60 : m1) * 255;
  return rgbHex(c(h >= 240 ? h - 240 : h + 120), c(h), c(h < 120 ? h + 240 : h - 120));
}
function rainbow(t) {
  t -= Math.floor(t); const ts = Math.abs(t - .5), h = (360 * t - 100 + 120) * Math.PI / 180, s = 1.5 - 1.5 * ts, l = .8 - .9 * ts, a = s * l * (1 - l), ch = Math.cos(h), sh = Math.sin(h);
  return rgbHex(255 * (l + a * (-0.14861 * ch + 1.78277 * sh)), 255 * (l + a * (-0.29227 * ch - 0.90649 * sh)), 255 * (l + a * (1.97294 * ch)));
}
// Animations use the browser's own Web Animations; the element keeps its final look as plain attributes.
const EASE = { inOut: 'cubic-bezier(.65,0,.35,1)', out: 'cubic-bezier(.33,1,.68,1)', sine: 'cubic-bezier(.37,0,.63,1)', back: 'cubic-bezier(.34,1.7,.64,1)' };
const anim = (el, frames, { delay = 0, duration = 250, ease = EASE.inOut } = {}) => el && el.animate ? el.animate(frames, { delay, duration, easing: ease, fill: 'backwards' }) : null;
const popIn = (el, o) => anim(el, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { ease: EASE.back, ...o });
const fadeIn = (el, o) => anim(el, [{ opacity: 0 }, { opacity: 1 }], o);
// Draws a line from start to end.
const drawIn = (el, o) => { const L = el.getTotalLength(); return anim(el, [{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }], o); };

const QSIGN = { red: [-1, 1], yellow: [1, 1], blue: [-1, -1], green: [1, -1] };
// Each feeling gets a fixed spot inside its quadrant: x = pleasantness, y = energy, both -1..1.
function emoPoint(w) {
  const q = EMO[w]; if (!q) return null; const [sx, sy] = QSIGN[q];
  return [sx * (0.18 + 0.72 * hash01(w, 1)), sy * (0.18 + 0.72 * hash01(w, 2))];
}
function ciPoint(c) {
  const ps = c.emotions.map(emoPoint).filter(Boolean); if (!ps.length) return null;
  return [mean(ps, p => p[0]), mean(ps, p => p[1])];
}
function drawMoodMap(cs) {
  const el = document.getElementById('moodmap'); if (!el) return;
  const pts = cs.map(c => ({ c, p: ciPoint(c) })).filter(o => o.p);
  const sig = pts.map(o => o.c.id + o.c.emotions.join()).join('|'), animate = viz.sig.mood !== sig; viz.sig.mood = sig;
  const W = 340, H = 250, pad = 14, x = lin(-1, 1, pad, W - pad), y = lin(-1, 1, H - pad, pad);
  let defs = '<filter id="mglow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5"/></filter>', h = '';
  QUADS.forEach(([q, , col]) => {
    const [sx, sy] = QSIGN[q];
    defs += `<radialGradient id="mq-${q}" cx="${sx > 0 ? '100%' : '0%'}" cy="${sy > 0 ? '0%' : '100%'}" r="120%"><stop offset="0%" stop-color="${col}" stop-opacity=".34"/><stop offset="100%" stop-color="${col}" stop-opacity=".06"/></radialGradient>`;
    h += `<rect x="${sx < 0 ? x(-1) : x(0) + 2}" y="${sy > 0 ? y(1) : y(0) + 2}" width="${x(0) - x(-1) - 2}" height="${y(-1) - y(0) - 2}" rx="16" fill="url(#mq-${q})"/>`;
  });
  const lab = 'font-size:10px;fill:var(--muted);font-weight:600';
  h += `<text x="${x(0) + 6}" y="${y(1) + 14}" style="${lab}">energy ↑</text><text x="${x(1) - 6}" y="${y(0) - 6}" text-anchor="end" style="${lab}">pleasant →</text>`;
  // Trail through the day.
  if (pts.length > 1) h += `<path class="mtrail" d="${curveCatmullRom(pts.map(o => [x(o.p[0]), y(o.p[1])]))}" fill="none" stroke-width="2.5" stroke-linecap="round" style="stroke:var(--muted);opacity:.45" stroke-dasharray="1 6"/>`;
  h += pts.map((o, i) => { const col = emoColor(o.c.emotions.find(w => EMO[w]));
    return `<g class="md${i === pts.length - 1 ? ' last' : ''}" data-act="checkin" data-id="${esc(o.c.id)}" transform="translate(${fx(x(o.p[0]))},${fx(y(o.p[1]))})"><circle class="halo" r="14" fill="${col}" opacity=".35" filter="url(#mglow)"/><circle class="dot" r="8" fill="${col}" style="stroke:var(--surface);stroke-width:2.5"/><text y="-14" text-anchor="middle" style="font-size:10px;font-weight:700;fill:var(--text);paint-order:stroke;stroke:var(--surface);stroke-width:3px">${esc(o.c.at || '')}</text></g>`; }).join('');
  el.innerHTML = svgOpen(W, H, 'Your check-ins today on the mood meter') + `<defs>${defs}</defs>${h}</svg>`;
  if (!animate) return;
  const tr = el.querySelector('.mtrail'); if (tr) drawIn(tr, { duration: 400 + 350 * pts.length });
  el.querySelectorAll('g.md').forEach((g, i) => { fadeIn(g, { delay: 250 + i * 350, duration: 300 }); popIn(g.querySelector('.dot'), { delay: 300 + i * 350, duration: 600 }); });
}

function gardenSection(y) {
  viz.garden = { y };
  return `<section class="card garden-card"><h2>Your year as a garden <small>${y}</small></h2><div class="garden" id="garden"></div>
    <div class="ylegend" style="margin-top:8px"><span><i style="background:${QUAD.yellow[2]}"></i>heart = mood that day</span><span><i style="background:#b8466e;border-radius:50% 0"></i>petals = you crafted</span><span><i style="background:transparent;box-shadow:inset 0 0 0 2px #6f8f7a"></i>leaf ring = you moved</span><span>bigger = more meals in rhythm</span>${pomOn() ? `<span>🌼 = a seed ${esc(pomName())} found</span>` : ''}</div>
    <p class="hint">Tap a flower to open that day.</p></section>`;
}
function drawGarden({ y }) {
  const el = document.getElementById('garden'); if (!el) return;
  const tk = keyOf(today()), S = state.settings, days = [];
  const seeds = new Map(pomOn() ? state.companion.found.filter(f => POM_ITEM[f.id][3] === 'seed').map(f => [f.k, POM_ITEM[f.id][1]]) : []);
  for (let m = 0; m < 12; m++) for (let dd = 1; dd <= 31; dd++) {
    const dt = new Date(y, m, dd); if (dt.getMonth() !== m) continue;
    const k = keyOf(dt), d = state.days[k] || {}, e = cbDay(k);
    const crafted = e ? (e.projects || []).map(cbProject).filter(Boolean) : [];
    const ms = S.meals.filter(mm => mm.on), eaten = ms.filter(mm => d.meals && d.meals[mm.id]).length;
    const moved = (d.moves || []).length > 0 || (d.ch || []).length > 0;
    const mood = dayMood(d, k), logged = Object.keys(d).length > 0 || crafted.length > 0;
    const disc = crafted.length ? cbDisc(crafted[0].disciplineId) : null;
    days.push({ k, m, dd, future: k > tk, crafted: crafted.length, petal: disc && /^#[0-9a-f]{6}$/i.test(disc.color) ? disc.color : '#b8466e', moved, mood, logged, size: ms.length ? eaten / ms.length : 0, today: k === tk, seed: seeds.get(k) || null, label: dfmt(dt, { day: 'numeric', month: 'long' }) });
  }
  const sig = y + JSON.stringify(days.map(d => [d.crafted, d.moved, d.mood, d.logged, d.size])), animate = viz.sig.garden !== sig; viz.sig.garden = sig;
  const W = 360, lab = 18, cw = (W - lab) / 12, ch = 17, H = 14 + 31 * ch;
  let h = range(0, 12).map(m => `<text x="${fx(lab + m * cw + cw / 2)}" y="9" text-anchor="middle" style="font-size:9px;font-weight:700;fill:var(--muted)">${esc(dfmt(new Date(y, m, 1), { month: 'narrow' }))}</text>`).join('');
  h += [1, 5, 10, 15, 20, 25, 30].map(dd => `<text x="0" y="${14 + (dd - 1) * ch + ch / 2 + 3}" style="font-size:8px;fill:var(--muted)">${dd}</text>`).join('');
  h += days.map(d => {
    const live = d.logged && !d.future;
    let inner = live ? '' : `<circle r="1.6" style="fill:var(--muted);opacity:${d.future ? .15 : .3}"/>`;
    if (live && d.moved) inner += '<circle r="7.6" fill="none" stroke="#6f8f7a" stroke-width="1.6" opacity=".85"/>';
    if (live && d.crafted) inner += `<g class="petals">${[0, 72, 144, 216, 288].map(a => `<ellipse rx="2.6" ry="${d.crafted > 1 ? 4.6 : 4}" cy="-4" transform="rotate(${a})" fill="${d.petal}" opacity=".85"/>`).join('')}</g>`;
    if (live) inner += `<circle r="${fx(2.2 + 1.8 * d.size)}" style="fill:${d.mood ? QUAD[d.mood][2] : 'var(--muted)'};${d.mood ? '' : 'opacity:.55'}"/>`;
    if (d.seed) inner += `<text x="3" y="-2" font-size="9">${d.seed}</text>`;
    return `<g class="fl${d.crafted ? ' crafted' : ''}" transform="translate(${fx(lab + d.m * cw + cw / 2)},${fx(14 + (d.dd - 1) * ch + ch / 2)})"${d.future ? '' : ` data-act="goto-day" data-k="${d.k}"`}>${d.future ? '' : `<title>${esc(d.label)}</title>`}<g class="in" data-m="${d.m}" data-dd="${d.dd}">${inner}</g>${d.today ? '<circle r="8.4" fill="none" stroke-dasharray="2 2" style="stroke:var(--text);stroke-width:1"/>' : ''}</g>`;
  }).join('');
  el.innerHTML = svgOpen(W, H, `Year ${y} as a garden`) + h + '</svg>';
  if (animate) el.querySelectorAll('g.in').forEach(g => popIn(g, { delay: +g.dataset.m * 70 + +g.dataset.dd * 12, duration: 700 }));
}

/* ---------- More visuals: yarn timeline, pattern web, spiral, urge waves, Oni-chan's map, palettes ---------- */
// Yarn timeline: the day as one thread that takes the colour of each mood check-in, with knots for moments.
function yarnEvents(k, d) {
  const cis = (d.checkins || []).filter(c => c.at && c.emotions.some(w => EMO[w])).map(c => ({ m: toMin(c.at), col: emoColor(c.emotions.find(w => EMO[w])), w: c.emotions.find(w => EMO[w]) })).sort((a, b) => a.m - b.m);
  const marks = [];
  for (const e of Object.values(d.meals || {})) if (e.at) marks.push({ m: toMin(e.at), ico: '🍽️', l: 'Meal' });
  for (const e of d.extra || []) if (e.at) marks.push({ m: toMin(e.at), ico: '🍪', l: 'In between' });
  for (const p of d.pauses || []) if (p.at) marks.push({ m: toMin(p.at), ico: '🌊', l: 'Pause' });
  for (const r of d.resets || []) if (r.at) marks.push({ m: toMin(r.at), ico: '💚', l: 'Kind reset' });
  for (const mv of d.moves || []) if (mv.at) marks.push({ m: toMin(mv.at), ico: mv.type === 'walk' ? '🚶' : '🏃', l: mv.label });
  const e = cbDay(k), crafted = !!(e && (e.projects || []).length);
  return { cis, marks: marks.filter(x => x.m !== null).sort((a, b) => a.m - b.m), crafted };
}
function drawYarn({ k }) {
  const el = document.getElementById('yarn'); if (!el) return;
  const d = state.days[k] || {}, ev = yarnEvents(k, d);
  const all = [...ev.cis.map(c => c.m), ...ev.marks.map(m => m.m)];
  const lo = Math.min(360, Math.min(...all) - 20), hi = Math.max(1320, Math.max(...all) + 20);
  const W = 340, H = 104, cy = 58, x = lin(lo, hi, 14, W - 40);
  const sig = k + JSON.stringify(ev), animate = viz.sig.yarn !== sig; viz.sig.yarn = sig;
  const yAt = px => cy + 5 * Math.sin(px / 8) + 2 * Math.sin(px / 23);
  const gid = 'yg' + k.replace(/-/g, ''), stops = ev.cis.length ? ev.cis : [{ m: lo, col: '#b9a8b0' }];
  const grad = `<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${fx(x(lo))}" x2="${fx(x(hi))}" y1="0" y2="0"><stop offset="0" stop-color="${stops[0].col}" stop-opacity=".5"/>${stops.map(s => `<stop offset="${fx((x(s.m) - x(lo)) / (x(hi) - x(lo)) * 1000) / 1000}" stop-color="${s.col}"/>`).join('')}<stop offset="1" stop-color="${stops[stops.length - 1].col}"/></linearGradient>`;
  const line = curveBasis(range(x(lo), x(hi) + 1, 3).map(px => [px, yAt(px)]));
  let h = `<defs>${grad}</defs><path class="ythr" d="${line}" fill="none" stroke="url(#${gid})" stroke-width="8" stroke-linecap="round"/><path class="ythr" d="${line}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2" stroke-dasharray="3 5"/>`;
  // Moods as little tags above the thread, knots for moments below.
  h += ev.cis.map(c => `<g class="ym" transform="translate(${fx(x(c.m))},${fx(yAt(x(c.m)))})"><circle r="5" fill="${c.col}" style="stroke:var(--surface);stroke-width:2"/><text y="-12" text-anchor="middle" style="font-size:9.5px;font-weight:700;fill:${c.col}">${esc(emoLabel(c.w))}</text></g>`).join('');
  h += ev.marks.map(m => `<g class="ym" transform="translate(${fx(x(m.m))},${fx(yAt(x(m.m)))})"><path d="M-4 0c0-7 8-7 8 0s-8 7-8 0" fill="none" style="stroke:var(--text);opacity:.55" stroke-width="2"/><text y="24" text-anchor="middle" font-size="13">${m.ico}<title>${esc(m.l)}</title></text></g>`).join('');
  if (pomOn() && !viz.yarn.noPom) h += `<g transform="translate(${fx(x(hi) - 6)},${fx(yAt(x(hi)) - 26)})">${pomSvg(36, 'joy').replace('class="pom-svg ', 'class="')}</g>`;
  else if (ev.crafted) h += `<g transform="translate(${fx(x(hi) + 8)},${fx(yAt(x(hi)))})"><circle r="9" fill="#b0207a"/>${['#ffed00', '#00a83a', '#3a6bff'].map((c, i) => `<path d="M-8 ${-4 + i * 4}q8 -4 16 0" stroke="${c}" stroke-width="1.6" fill="none"/>`).join('')}<title>You crafted today</title></g>`;
  h += range(Math.ceil(lo / 180) * 180, hi + 1, 180).map(m => `<text x="${fx(x(m))}" y="${H - 2}" text-anchor="middle" style="font-size:9px;fill:var(--muted)">${Math.floor(m / 60) % 24}:00</text>`).join('');
  el.innerHTML = svgOpen(W, H, 'Your day as a yarn thread') + h + '</svg>';
  if (!animate) return;
  el.querySelectorAll('.ythr').forEach(p => drawIn(p, { duration: 1600, ease: EASE.out }));
  el.querySelectorAll('g.ym').forEach(g => { const tx = +/translate\(([-\d.]+)/.exec(g.getAttribute('transform'))[1]; fadeIn(g, { delay: 300 + (tx / W) * 1300 }); });
}

// Pattern web: which things tend to happen on the same days, from your own last 90 days.
const WEB_NODES = [
  ['short', '😴 Short night', '#8a6fc2'], ['slept', '🛌 Slept 7h+', '#5b8fd6'], ['craft', '🎨 Crafted', '#b0207a'], ['moved', '🏃 Moved', '#2f8f9d'],
  ['paused', '🌊 Paused', '#3a6bff'], ['reset', '💚 Kind reset', '#4fa877'], ['rhythm', '🍽️ Meals in rhythm', '#c47a3c'],
  ['sunny', '☀️ Sunny', '#e3ad2f'], ['grey', '☁️ Grey day', '#8f9aa6'],
  ['q-red', 'Stressed side', QUAD.red[2]], ['q-yellow', 'Bright side', QUAD.yellow[2]], ['q-blue', 'Low side', QUAD.blue[2]], ['q-green', 'Calm side', QUAD.green[2]],
];
function dayFeatures(k) {
  const d = state.days[k] || {}, e = cbDay(k), f = new Set(), S = state.settings;
  if (d.sleep) f.add(d.sleep.h < 6.5 ? 'short' : d.sleep.h >= 7 ? 'slept' : null);
  if (e && (e.projects || []).length) f.add('craft');
  if ((d.moves || []).length || (d.ch || []).length) f.add('moved');
  if ((d.pauses || []).length) f.add('paused');
  if ((d.resets || []).length) f.add('reset');
  const ms = S.meals.filter(m => m.on); if (ms.length && ms.filter(m => d.meals && d.meals[m.id]).length >= Math.max(1, ms.length - 1)) f.add('rhythm');
  const w = state.wx && state.wx[k]; if (w) f.add(w.s >= 4 ? 'sunny' : w.s < 1.5 ? 'grey' : null);
  for (const c of d.checkins || []) for (const wd of c.emotions) if (EMO[wd]) f.add('q-' + EMO[wd]);
  f.delete(null); return f;
}
function patternLinks(endK) {
  const days = []; for (let i = 0; i < 90; i++) { const k = keyOf(addDays(parseKey(endK), -i)); const f = dayFeatures(k); if (f.size) days.push(f); }
  const n = days.length, cnt = {}; for (const f of days) for (const a of f) cnt[a] = (cnt[a] || 0) + 1;
  const links = [];
  for (let i = 0; i < WEB_NODES.length; i++) for (let j = i + 1; j < WEB_NODES.length; j++) {
    const a = WEB_NODES[i][0], b = WEB_NODES[j][0];
    if (a.startsWith('q-') && b.startsWith('q-')) continue; if ((a === 'short' && b === 'slept') || (a === 'sunny' && b === 'grey')) continue;
    if (!cnt[a] || !cnt[b] || cnt[a] < 3 || cnt[b] < 3) continue;
    const both = days.filter(f => f.has(a) && f.has(b)).length; if (both < 3) continue;
    const lift = (both / n) / ((cnt[a] / n) * (cnt[b] / n)); if (lift >= 1.2) links.push({ source: a, target: b, lift, both });
  }
  links.sort((x, y) => y.lift - x.lift);
  return { n, cnt, links: links.slice(0, 14) };
}
function patternSection(y) {
  const P = patternLinks(keyOf(today()));
  viz.web = P;
  const say = { short: 'after a short night', slept: 'after 7 hours of sleep or more', craft: 'on days you crafted', moved: 'on days you moved', paused: 'on days you paused', reset: 'on days with a kind reset', rhythm: 'on days your meals were in rhythm', sunny: 'on sunny days', grey: 'on grey days' };
  const feel = { 'q-red': 'stressed or tense', 'q-yellow': 'bright and energised', 'q-blue': 'low or tired', 'q-green': 'calm and content' };
  const lines = P.links.filter(l => (l.source.startsWith('q-') !== l.target.startsWith('q-'))).slice(0, 4).map(l => { const q = l.source.startsWith('q-') ? l.source : l.target, o = q === l.source ? l.target : l.source; return `${say[o] ? say[o][0].toUpperCase() + say[o].slice(1) : o}, you felt ${feel[q]} ${l.lift.toFixed(1)}× as often as usual.`; });
  return `<section class="card"><h2>🕸️ Pattern web <small>last 90 days · ${P.n} days</small></h2>${P.n < 10 || !P.links.length ? '<p class="muted">The web grows as you log. After a couple of weeks of check-ins the first threads appear.</p>' : '<div class="web" id="web"></div><p class="hint">Thicker, brighter threads mean those things happen together more often for you. Drag the bubbles around.</p>'}
    ${lines.length ? `<ul class="ins" style="margin-top:8px">${lines.map(t => `<li><span aria-hidden="true">✨</span><span>${esc(t)}</span></li>`).join('')}</ul>` : ''}
    ${state.settings.weather ? '' : '<p class="hint">Link your town under ⚙️ Settings to add sunny and grey days to the web.</p>'}</section>`;
}
// A small force layout (the same forces and constants as d3-force): bubbles push apart, threads pull together.
function forceLayout(nodes, links, { W, H, dist, radius, onTick }) {
  const byId = new Map(nodes.map(n => [n.id, n])), ga = Math.PI * (3 - Math.sqrt(5));
  nodes.forEach((n, i) => { const r = 10 * Math.sqrt(.5 + i), a = i * ga; n.x = r * Math.cos(a); n.y = r * Math.sin(a); n.vx = n.vy = 0; n.fx = n.fy = null; });
  links.forEach(l => { l.source = byId.get(l.source); l.target = byId.get(l.target); });
  const deg = new Map(); links.forEach(l => { deg.set(l.source, (deg.get(l.source) || 0) + 1); deg.set(l.target, (deg.get(l.target) || 0) + 1); });
  const jig = () => (Math.random() - .5) * 1e-6, rad = nodes.map(radius);
  let alpha = 1, target = 0, raf = 0;
  const decay = 1 - Math.pow(.001, 1 / 300);
  function tick() {
    alpha += (target - alpha) * decay;
    for (const l of links) { // links
      const s = l.source, t = l.target; let x = t.x + t.vx - s.x - s.vx || jig(), y = t.y + t.vy - s.y - s.vy || jig();
      let len = Math.sqrt(x * x + y * y); len = (len - dist(l)) / len * alpha * .5; x *= len; y *= len;
      const b = deg.get(s) / (deg.get(s) + deg.get(t)); t.vx -= x * b; t.vy -= y * b; s.vx += x * (1 - b); s.vy += y * (1 - b);
    }
    for (const n of nodes) for (const m of nodes) { if (n === m) continue; // repel
      let x = m.x - n.x || jig(), y = m.y - n.y, l = x * x + y * y; if (l < 1) l = Math.sqrt(l); const w = -340 * alpha / l; n.vx += x * w; n.vy += y * w; }
    { const sx = mean(nodes, n => n.x) - W / 2, sy = mean(nodes, n => n.y) - H / 2; nodes.forEach(n => { n.x -= sx; n.y -= sy; }); } // centre
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) { // no overlap
      const a = nodes[i], c = nodes[j], ri = rad[i], rj = rad[j], r = ri + rj;
      let x = a.x + a.vx - c.x - c.vx, y = a.y + a.vy - c.y - c.vy, l = x * x + y * y;
      if (l < r * r) { if (!x) { x = jig(); l += x * x; } l = Math.sqrt(l); l = (r - l) / l; const k = rj * rj / (ri * ri + rj * rj); a.vx += (x *= l) * k; a.vy += (y *= l) * k; c.vx -= x * (1 - k); c.vy -= y * (1 - k); }
    }
    for (const n of nodes) { n.vx += (W / 2 - n.x) * .06 * alpha; n.vy += (H / 2 - n.y) * .08 * alpha; }
    for (const n of nodes) { if (n.fx == null) n.x += n.vx *= .6; else { n.x = n.fx; n.vx = 0; } if (n.fy == null) n.y += n.vy *= .6; else { n.y = n.fy; n.vy = 0; } }
  }
  const loop = () => { tick(); onTick(); raf = alpha < .001 ? 0 : requestAnimationFrame(loop); };
  const restart = () => { if (!raf) raf = requestAnimationFrame(loop); };
  restart();
  return { heat(t) { target = t; restart(); }, stop() { cancelAnimationFrame(raf); raf = 0; } };
}
function drawWeb(P) {
  const el = document.getElementById('web'); if (!el) return;
  const W = 340, H = 320, used = new Set(P.links.flatMap(l => [l.source, l.target]));
  const nodes = WEB_NODES.filter(n => used.has(n[0])).map(n => ({ id: n[0], label: n[1], col: n[2], c: P.cnt[n[0]] || 1 }));
  const links = P.links.map(l => ({ ...l }));
  const cmax = Math.max(...nodes.map(n => n.c)), r = c => 9 + (Math.sqrt(c) - 1) / (Math.sqrt(cmax) - 1 || 1) * 11;
  const glowL = links.filter(l => l.lift > 1.6);
  el.innerHTML = svgOpen(W, H, 'Pattern web') + '<defs><filter id="wglow"><feGaussianBlur stdDeviation="2.5"/></filter></defs>'
    + `<g>${links.map(l => `<line class="wl" stroke-linecap="round" stroke-width="${fx(Math.min(9, 1.5 + (l.lift - 1) * 4))}" stroke="#b0207a" opacity="${fx(Math.min(.85, .25 + (l.lift - 1) * .4))}"/>`).join('')}</g>`
    + `<g>${glowL.map(() => '<line class="wl webglow" stroke="#ff8c00" stroke-width="3" filter="url(#wglow)" opacity=".5"/>').join('')}</g>`
    + `<g>${nodes.map(n => `<g class="wn" style="cursor:grab;touch-action:none"><circle r="${fx(r(n.c))}" fill="${n.col}" opacity=".9" style="stroke:var(--surface);stroke-width:2.5"/><text y="${fx(r(n.c) + 11)}" text-anchor="middle" style="font-size:10px;font-weight:700;fill:var(--text);paint-order:stroke;stroke:var(--surface);stroke-width:3px">${esc(n.label)}</text></g>`).join('')}</g></svg>`;
  const svg = el.querySelector('svg'), lineEls = [...el.querySelectorAll('line.wl')], lineData = [...links, ...glowL], nodeEls = [...el.querySelectorAll('g.wn')];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sim = forceLayout(nodes, links, { W, H, dist: l => 110 / l.lift, radius: n => r(n.c) + 14, onTick() {
    if (!svg.isConnected) return sim && sim.stop();
    nodes.forEach(n => { n.x = clamp(n.x, 30, W - 30); n.y = clamp(n.y, 20, H - 24); });
    lineEls.forEach((e, i) => { const l = lineData[i]; e.setAttribute('x1', fx(l.source.x)); e.setAttribute('y1', fx(l.source.y)); e.setAttribute('x2', fx(l.target.x)); e.setAttribute('y2', fx(l.target.y)); });
    nodeEls.forEach((e, i) => e.setAttribute('transform', `translate(${fx(nodes[i].x)},${fx(nodes[i].y)})`));
  } });
  // Drag a bubble; the others follow along.
  const toSvg = ev => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  nodeEls.forEach((e, i) => e.addEventListener('pointerdown', ev => {
    const n = nodes[i], p0 = toSvg(ev), dx = n.x - p0.x, dy = n.y - p0.y; ev.preventDefault(); e.setPointerCapture(ev.pointerId);
    sim.heat(.3); n.fx = n.x; n.fy = n.y;
    const move = mv => { const p = toSvg(mv); n.fx = p.x + dx; n.fy = p.y + dy; };
    const up = () => { sim.heat(0); n.fx = n.fy = null; e.removeEventListener('pointermove', move); e.removeEventListener('pointerup', up); e.removeEventListener('pointercancel', up); };
    e.addEventListener('pointermove', move); e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
  }));
}

// Seasons spiral: one turn per year, so the same season lines up across years.
function spiralSection(y) {
  viz.spiral = { y };
  return `<section class="card"><h2>🌀 Seasons spiral <small>one turn per year</small></h2><div class="spiral" id="spiral"></div>
    <div class="ylegend" style="margin-top:6px">${QUADS.map(q => `<span><i style="background:${q[2]}"></i>${q[1].toLowerCase()}</span>`).join('')}<span>bigger = more glow</span></div><p class="hint">Winter sits at the top, summer at the bottom. Tap a dot to open that day.</p></section>`;
}
function drawSpiral({ y }) {
  const el = document.getElementById('spiral'); if (!el) return;
  const tk = keyOf(today()), allK = Object.keys(state.days).sort(), first = allK.length ? +allK[0].slice(0, 4) : y;
  const y0 = Math.max(first, y - 2), W = 340, H = 340, cx = W / 2, cy = H / 2, turns = y - y0 + 1;
  const r0 = 34, ring = (W / 2 - 30 - r0) / turns;
  const pts = [];
  for (let yy = y0; yy <= y; yy++) for (let dt = new Date(yy, 0, 1); dt.getFullYear() === yy; dt = addDays(dt, 1)) {
    const k = keyOf(dt); if (k > tk) break;
    const doy = (dt - new Date(yy, 0, 1)) / 864e5, f = (yy - y0) + doy / 365, a = (doy / 365) * 2 * Math.PI + Math.PI * (10 / 365) * 2;
    const r = r0 + f * ring, d = state.days[k] || {}, g = dayGlow(k).g, mood = dayMood(d, k);
    pts.push({ k, x: cx + r * Math.sin(a), y: cy - r * Math.cos(a), g, mood, logged: g > 0 || !!mood, i: pts.length });
  }
  const sig = y + pts.length + ':' + pts.map(p => p.g + (p.mood || '')).join(''), animate = viz.sig.spiral !== sig; viz.sig.spiral = sig;
  let h = [['#5b8fd6', -45], ['#4fa877', 45], ['#e3ad2f', 135], ['#e46b5d', 225]].map(([c, st]) => `<path transform="translate(${cx},${cy})" d="${arcPath(r0 - 10, W / 2 - 6, st * Math.PI / 180, (st + 90) * Math.PI / 180)}" fill="${c}" opacity=".07"/>`).join('');
  h += `<path class="sp-line" d="${curveCatmullRom(pts.map(p => [p.x, p.y]))}" fill="none" style="stroke:var(--border)" stroke-width="1.5"/>`;
  h += range(0, 12).map(m => { const a = (m / 12) * 2 * Math.PI + Math.PI / 12; return `<text x="${fx(cx + (W / 2 - 14) * Math.sin(a))}" y="${fx(cy - (W / 2 - 14) * Math.cos(a) + 3)}" text-anchor="middle" style="font-size:9px;font-weight:700;fill:var(--muted)">${esc(dfmt(new Date(2024, m, 1), { month: 'short' }))}</text>`; }).join('');
  for (let yy = y0; yy <= y; yy++) h += `<text x="${cx + 3}" y="${fx(cy - (r0 + (yy - y0) * ring) + 3)}" style="font-size:8px;fill:var(--muted);opacity:.8">${yy}</text>`;
  const rr = p => p.logged ? 1.8 + Math.min(4.5, p.g * .6) : 1.2;
  h += pts.map(p => `<circle class="sp" cx="${fx(p.x)}" cy="${fx(p.y)}" r="${fx(rr(p))}" style="fill:${p.mood ? QUAD[p.mood][2] : 'var(--muted)'};cursor:pointer;transform-box:fill-box;transform-origin:center" opacity="${p.logged ? .9 : .18}" data-act="goto-day" data-k="${p.k}"/>`).join('');
  el.innerHTML = svgOpen(W, H, 'Your years as a spiral') + h + '</svg>';
  if (!animate) return;
  drawIn(el.querySelector('.sp-line'), { duration: 1800 });
  const step = 1800 / Math.max(1, pts.length);
  el.querySelectorAll('circle.sp').forEach((c, i) => popIn(c, { delay: i * step, duration: 300, ease: EASE.inOut }));
}

// Urge waves: every pause as a wave that rises and passes.
function urgeWavesCard(keys) {
  const ps = []; for (const k of keys) for (const p of (state.days[k] || {}).pauses || []) if (p.u1 && p.u2) ps.push({ ...p, k });
  if (!ps.length) return '';
  viz.waves = ps;
  const down = ps.filter(p => p.u2 < p.u1).length;
  return `<section class="card"><h2>🌊 Urge waves <small>${plural(ps.length, 'pause')} these two weeks</small></h2><div class="waves" id="waves"></div>
    <p class="hint">Urge ${avg(ps.map(p => p.u1)).toFixed(1)} → ${avg(ps.map(p => p.u2)).toFixed(1)} on average. ${down === ps.length ? 'Every single wave came down.' : `${down} of ${ps.length} waves came down while you waited.`} Urges rise, peak and pass.</p></section>`;
}
function drawWaves(ps) {
  const el = document.getElementById('waves'); if (!el) return;
  const W = 340, H = 150, T = 20, x = lin(0, T, 26, W - 8), y = lin(0, 10, H - 18, 8);
  const tick = 'font-size:9px;fill:var(--muted)';
  let h = `<g transform="translate(0,${H - 18})" font-family="sans-serif">${[0, 5, 10, 15, 20].map(t => `<text x="${fx(x(t))}" y="3" dy="0.71em" text-anchor="middle" style="${tick}">${t} min</text>`).join('')}</g>`;
  h += `<g transform="translate(24,0)" font-family="sans-serif">${[0, 5, 10].map(t => `<text x="-3" y="${fx(y(t))}" dy="0.32em" text-anchor="end" style="${tick}">${t}</text>`).join('')}</g>`;
  const curve = p => { const e = Math.max(8, Math.min(T, p.mins || 15)); return [[0, p.u1 * .8], [1.5, p.u1], [e * .4, p.u2 + (p.u1 - p.u2) * .45], [e * .75, p.u2 + (p.u1 - p.u2) * .1], [e, p.u2], [T, p.u2]].map(q => [x(q[0]), y(q[1])]); };
  const col = i => rainbow(.55 + (i / Math.max(1, ps.length)) * .45);
  const sig = ps.map(p => p.id).join(), animate = viz.sig.waves !== sig; viz.sig.waves = sig;
  h += ps.map((p, i) => { const c = curve(p), top = curveBasis(c);
    return `<path d="${top}L${fx(c[c.length - 1][0])},${fx(y(0))}L${fx(c[0][0])},${fx(y(0))}Z" fill="${col(i)}" opacity=".1"/><path class="wv" d="${top}" fill="none" stroke="${col(i)}" stroke-width="2.2" opacity=".85"/>`; }).join('');
  el.innerHTML = svgOpen(W, H, 'Your urges drawn as waves') + h + '</svg>';
  if (animate) el.querySelectorAll('.wv').forEach((l, i) => drawIn(l, { delay: i * 160, duration: 1300, ease: EASE.sine }));
}

// Oni-chan's world: an island for each kind of find, fogged until something is found there.
const POM_ISLANDS = [['nook', 'Cozy Cove', 70, 62, '#e9c98f'], ['charm', 'Charm Isles', 250, 52, '#f2b6cf'], ['seed', 'Sakura Meadow', 175, 120, '#a8d8a0'], ['season', 'Fuji Peaks', 62, 160, '#bcd3f2'], ['rare', 'Star Reef', 272, 160, '#d7c2f5']];
function drawPomMap() {
  const el = document.getElementById('pom-map'); if (!el) return;
  const C = state.companion, have = C.found.filter(f => POM_ITEM[f.id]);
  const W = 340, H = 210;
  const blob = (cx, cy, r, seed) => curveBasisClosed(range(0, 10).map(i => { const a = i / 10 * 2 * Math.PI, rr = r * (.78 + .4 * hash01(seed + i, 7)); return [cx + rr * Math.cos(a) * 1.25, cy + rr * Math.sin(a) * .8]; }));
  let h = `<defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3f5"/><stop offset="1" stop-color="#8fc7e8"/></linearGradient></defs><rect width="${W}" height="${H}" rx="18" fill="url(#sea)"/>`;
  h += range(0, 9).map(i => `<path d="M${(i * 47) % 320 + 8} ${18 + (i * 61) % 180}q6 -4 12 0t12 0" fill="none" stroke="#fff" stroke-width="1.4" opacity=".6" class="mapwave"/>`).join('');
  const label = 'font-size:10px;font-weight:800;fill:#24435a;paint-order:stroke;stroke:#fff;stroke-width:3px';
  for (const [cat, name, ix, iy, col] of POM_ISLANDS) {
    const its = have.filter(f => POM_ITEM[f.id][3] === cat), found = its.length > 0;
    h += `<g opacity="${found ? 1 : .45}"><path d="${blob(ix, iy + 3, 34, name)}" fill="#000" opacity=".07"/><path d="${blob(ix, iy, 34, name)}" fill="${found ? col : '#dfe6ea'}" style="stroke:#fff;stroke-width:2.5"/><path d="${blob(ix, iy - 2, 22, name + 'x')}" fill="${found ? shade(col, .5) : '#eef2f4'}"/>`
      + `<text x="${ix}" y="${iy + 38}" text-anchor="middle" style="${label}">${found ? esc(name) : '???'}</text>${found ? '' : `<text x="${ix}" y="${iy + 6}" text-anchor="middle" font-size="22">☁️</text>`}`
      + its.slice(0, 6).map((f, i) => `<text x="${ix - 26 + (i % 3) * 26}" y="${iy - 4 + Math.floor(i / 3) * 18}" text-anchor="middle" font-size="15">${POM_ITEM[f.id][1]}</text>`).join('')
      + (its.length > 6 ? `<text x="${ix + 30}" y="${iy - 18}" style="font-size:10px;font-weight:800;fill:#24435a">+${its.length - 6}</text>` : '') + '</g>';
  }
  const route = [];
  for (const s of C.stories.slice(-10)) { const it = s.item && POM_ITEM[s.item]; const isl = it && POM_ISLANDS.find(i => i[0] === it[3]); if (isl) route.push([isl[2], isl[3] - 18]); }
  if (route.length > 1) h += `<path class="route" d="${curveCatmullRom(route)}" fill="none" stroke="#b0207a" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round"/>`;
  const at = route.length ? route[route.length - 1] : [W / 2, H / 2 + 10];
  h += `<g transform="translate(${at[0] - 16},${at[1] - 26})">${pomSvg(32, '').replace('class="pom-svg ', 'class="')}</g>`;
  el.innerHTML = svgOpen(W, H, `${pomName()}'s world`) + h + '</svg>';
  const rt = el.querySelector('.route'); if (rt) { const L = rt.getTotalLength(); anim(rt, [{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 1500 }); }
}

// Mood palettes: each month's feelings turned into five yarn colours.
const QHUE = { red: 6, yellow: 42, blue: 214, green: 146 }, QNOUN = { red: 'Berry', yellow: 'Honey', blue: 'Lake', green: 'Moss' };
function monthPalette(mk) {
  const c = {};
  for (const k of Object.keys(state.days)) if (k.startsWith(mk)) for (const ci of state.days[k].checkins || []) for (const w of ci.emotions) if (EMO[w]) c[w] = (c[w] || 0) + 1;
  const top = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 5); if (!top.length) return null;
  const tot = sum(top, t => t[1]);
  return top.map(([w, n]) => { const q = EMO[w], h = (QHUE[q] + (hash01(w, 11) - .5) * 34 + 360) % 360, col = hslHex(h, .45 + hash01(w, 12) * .3, .5 + hash01(w, 13) * .2); return { w, n, share: n / tot, col, name: `${emoLabel(w)[0].toUpperCase() + emoLabel(w).slice(1)} ${QNOUN[q]}` }; });
}
function skein(col, size) {
  const dk = shade(col, -.7), lt = shade(col, .6);
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="${col}"/><path d="M6 15q14 -8 28 0M4 22q16 -9 32 0M7 29q13 -8 26 0" fill="none" stroke="${dk}" stroke-width="1.6" opacity=".7"/><path d="M12 6q-6 14 2 28M26 6q6 14 -2 28" fill="none" stroke="${lt}" stroke-width="1.4" opacity=".7"/><path d="M34 28q6 4 3 9" fill="none" stroke="${col}" stroke-width="2"/></svg>`;
}
function paletteSection(y) {
  const months = Array.from({ length: 12 }, (_, m) => `${y}-${pad(m + 1)}`).map(mk => [mk, monthPalette(mk)]).filter(x => x[1]).reverse();
  return `<section class="card"><h2>🧶 Mood palettes <small>${y}</small></h2>${months.length ? '<p class="hint" style="margin:0 0 10px">Each month\'s feelings, turned into yarn colours for your next project. Bigger skeins are feelings you had more often.</p>' + months.map(([mk, p]) => `<div class="pal"><b>${esc(dfmt(parseKey(mk + '-01'), { month: 'long' }))}</b><div class="pal-row">${p.map(c => `<div class="pal-sk" title="${esc(c.name)} ${c.col}">${skein(c.col, Math.round(30 + c.share * 50))}<small>${esc(c.name)}</small><code>${c.col}</code></div>`).join('')}</div></div>`).join('') : '<p class="muted">Palettes appear once you have mood check-ins this year.</p>'}</section>`;
}

/* ---------- Weather link (Open-Meteo, free and keyless; only a rounded town location is sent) ---------- */
const WX_ICON = c => c === 0 ? '☀️' : c <= 2 ? '🌤️' : c === 3 ? '☁️' : c <= 48 ? '🌫️' : c <= 67 ? '🌧️' : c <= 77 ? '❄️' : c <= 82 ? '🌦️' : c <= 86 ? '🌨️' : '⛈️';
async function linkWeather(name) {
  try {
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&name=${encodeURIComponent(name)}`); const j = await r.json();
    const g = j && j.results && j.results[0]; if (!g) { toast('Couldn\'t find that town'); return; }
    state.settings.weather = { name: str(g.name, 60), country: str(g.country_code || '', 4), lat: Math.round(g.latitude * 10) / 10, lon: Math.round(g.longitude * 10) / 10 };
    state.wxAt = 0; save(); await fetchWeather(true); render(); toast(`Weather linked to ${g.name}`);
  } catch (_) { toast('No connection to the weather service right now'); }
}
async function fetchWeather(force) {
  const W = state.settings.weather; if (!W || !navigator.onLine) return;
  if (W.here && navigator.geolocation && (force || !state.wxAt || Date.now() - state.wxAt >= 6 * 36e5)) navigator.geolocation.getCurrentPosition(pos => { W.lat = Math.round(pos.coords.latitude * 10) / 10; W.lon = Math.round(pos.coords.longitude * 10) / 10; save(); }, () => {}, { maximumAge: 6 * 36e5, timeout: 10000 });
  if (!force && state.wxAt && Date.now() - state.wxAt < 6 * 36e5) return;
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${W.lat}&longitude=${W.lon}&daily=weather_code,temperature_2m_max,sunshine_duration,precipitation_sum&past_days=92&forecast_days=1&timezone=auto`);
    const j = await r.json(), D = j && j.daily; if (!D || !Array.isArray(D.time)) return;
    state.wx = state.wx || {};
    D.time.forEach((k, i) => { if (isKey(k) && D.weather_code[i] !== null) state.wx[k] = { c: D.weather_code[i] | 0, t: Math.round(D.temperature_2m_max[i]), s: Math.round((D.sunshine_duration[i] || 0) / 360) / 10, p: Math.round((D.precipitation_sum[i] || 0) * 10) / 10 }; });
    state.wxAt = Date.now(); save(); if (!sheet) render();
  } catch (_) { /* offline: try again later */ }
}

/* ---------- Couple mode: your partner replies from a tiny page; the reply travels back as a link, no server ---------- */
function readLoveHash() {
  const sh = /[#&]l=([^&]+)/.exec(location.hash); if (!sh) return false;
  try {
    const o = unpackLove(sh[1]); if (!o || !LOVE[o.m]) return false;
    const at = Number(o.at) || Date.now(), id = `${o.m}-${at}`;
    state.love = state.love || [];
    const fresh = !state.love.some(l => l.id === id);
    if (fresh) state.love.push({ id, m: o.m, t: str(o.t, 140), at, seen: false });
    if (fresh && o.c && VISITOR_PALS[o.c.p]) { const prev = state.visitor; state.visitor = { n: str(o.c.n, 20) || 'Friend', p: o.c.p, k: keyOf(today()), told: false, count: ((prev && prev.count) || 0) + 1 }; }
    state.love = state.love.slice(-100); save();
  } catch (_) { return false; }
  history.replaceState(null, '', location.pathname); ui.view = 'day'; ui.date = today(); return true;
}
function loveCard() {
  const L = (state.love || []).filter(l => !l.seen); if (!L.length) return '';
  const l = L[L.length - 1], [ico, txt] = LOVE[l.m];
  return `<section class="card love-card"><div class="love-hearts" aria-hidden="true">${'<i>❤</i>'.repeat(7)}</div><div class="love-row"><span class="love-ico">${ico}</span><div><small>From your partner${L.length > 1 ? ` · ${L.length} new` : ''}</small><b>${esc(txt)}</b>${l.t ? `<p>“${esc(l.t)}”</p>` : ''}</div></div>
    <div class="gift-acts"><button class="btn primary sm" data-act="love-seen">💞 Aww, thanks</button><button class="btn sm" data-act="gift-new">🎁 Send a gift back</button></div></section>`;
}
// Short links: the partner page lives at /love/, replies come back as /hi/#<base64> (see couple.html packLove).
const coupleUrl = () => new URL('../love/', location.href).href;
const LOVE_K = { h: 'heart', w: 'walk', p: 'proud', t: 'tea', c: 'craft', g: 'hug' }, PAL_K = { o: 'ocean', f: 'forest', s: 'sunset', b: 'berry', n: 'night', e: 'earth' };
function unb64url(s) { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')); return new TextDecoder().decode(Uint8Array.from(b, ch => ch.charCodeAt(0))); }
function unpackLove(raw) {
  const [mk, at36, pk, name, ...rest] = unb64url(String(raw)).split('\n'), m = LOVE_K[mk]; if (!m) return null;
  const o = { m, at: (parseInt(at36, 36) || Math.floor(Date.now() / 1000)) * 1000 }, t = rest.join('\n');
  if (t) o.t = t; if (PAL_K[pk]) o.c = { n: name || 'Friend', p: PAL_K[pk] };
  return o;
}

