'use strict';
/* ---------- d3 visuals: living mood map and year garden ---------- */
const viz = { mood: null, garden: null, sig: {} };
const hash01 = (str, salt) => { let h = 2166136261 ^ salt; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; };
const QSIGN = { red: [-1, 1], yellow: [1, 1], blue: [-1, -1], green: [1, -1] };
// Each feeling gets a fixed spot inside its quadrant: x = pleasantness, y = energy, both -1..1.
function emoPoint(w) {
  const q = EMO[w]; if (!q) return null; const [sx, sy] = QSIGN[q];
  return [sx * (0.18 + 0.72 * hash01(w, 1)), sy * (0.18 + 0.72 * hash01(w, 2))];
}
function ciPoint(c) {
  const ps = c.emotions.map(emoPoint).filter(Boolean); if (!ps.length) return null;
  return [d3.mean(ps, p => p[0]), d3.mean(ps, p => p[1])];
}
function drawMoodMap(cs) {
  const el = document.getElementById('moodmap'); if (!el || !window.d3) return;
  const pts = cs.map(c => ({ c, p: ciPoint(c) })).filter(o => o.p);
  const sig = pts.map(o => o.c.id + o.c.emotions.join()).join('|'), animate = viz.sig.mood !== sig; viz.sig.mood = sig;
  const W = 340, H = 250, pad = 14;
  const x = d3.scaleLinear([-1, 1], [pad, W - pad]), y = d3.scaleLinear([-1, 1], [H - pad, pad]);
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Your check-ins today on the mood meter');
  const defs = svg.append('defs');
  const glow = defs.append('filter').attr('id', 'mglow').attr('x', '-100%').attr('y', '-100%').attr('width', '300%').attr('height', '300%');
  glow.append('feGaussianBlur').attr('stdDeviation', 5);
  QUADS.forEach(([q, , col]) => {
    const g = defs.append('radialGradient').attr('id', 'mq-' + q).attr('cx', QSIGN[q][0] > 0 ? '100%' : '0%').attr('cy', QSIGN[q][1] > 0 ? '0%' : '100%').attr('r', '120%');
    g.append('stop').attr('offset', '0%').attr('stop-color', col).attr('stop-opacity', .34);
    g.append('stop').attr('offset', '100%').attr('stop-color', col).attr('stop-opacity', .06);
    const [sx, sy] = QSIGN[q];
    svg.append('rect').attr('x', sx < 0 ? x(-1) : x(0) + 2).attr('y', sy > 0 ? y(1) : y(0) + 2).attr('width', x(0) - x(-1) - 2).attr('height', y(-1) - y(0) - 2).attr('rx', 16).attr('fill', `url(#mq-${q})`);
  });
  svg.append('text').attr('x', x(0) + 6).attr('y', y(1) + 14).text('energy ↑').attr('style', 'font-size:10px;fill:var(--muted);font-weight:600');
  svg.append('text').attr('x', x(1) - 6).attr('y', y(0) - 6).attr('text-anchor', 'end').text('pleasant →').attr('style', 'font-size:10px;fill:var(--muted);font-weight:600');
  // Trail through the day.
  if (pts.length > 1) {
    const path = svg.append('path').attr('d', d3.line().curve(d3.curveCatmullRom.alpha(.5))(pts.map(o => [x(o.p[0]), y(o.p[1])])))
      .attr('fill', 'none').attr('stroke-width', 2.5).attr('stroke-linecap', 'round').attr('style', 'stroke:var(--muted);opacity:.45').attr('stroke-dasharray', '1 6');
    if (animate) { const L = path.node().getTotalLength(); path.attr('stroke-dasharray', `${L} ${L}`).attr('stroke-dashoffset', L).transition().duration(400 + 350 * pts.length).ease(d3.easeCubicInOut).attr('stroke-dashoffset', 0).on('end', () => path.attr('stroke-dasharray', '1 6')); }
  }
  const g = svg.selectAll('g.md').data(pts).join('g').attr('class', (o, i) => 'md' + (i === pts.length - 1 ? ' last' : ''))
    .attr('data-act', 'checkin').attr('data-id', o => o.c.id).attr('transform', o => `translate(${x(o.p[0])},${y(o.p[1])})`);
  const colOf = o => emoColor(o.c.emotions.find(w => EMO[w]));
  g.append('circle').attr('class', 'halo').attr('r', 14).attr('fill', colOf).attr('opacity', .35).attr('filter', 'url(#mglow)');
  const dot = g.append('circle').attr('r', animate ? 0 : 8).attr('fill', colOf).attr('style', 'stroke:var(--surface);stroke-width:2.5');
  g.append('text').attr('y', -14).attr('text-anchor', 'middle').text(o => o.c.at || '').attr('style', 'font-size:10px;font-weight:700;fill:var(--text);paint-order:stroke;stroke:var(--surface);stroke-width:3px');
  if (animate) { dot.transition().delay((o, i) => 300 + i * 350).duration(600).ease(d3.easeBackOut.overshoot(2.2)).attr('r', 8); g.attr('opacity', 0).transition().delay((o, i) => 250 + i * 350).duration(300).attr('opacity', 1); }
}

function gardenSection(y) {
  viz.garden = { y };
  return `<section class="card garden-card"><h2>Your year as a garden <small>${y}</small></h2><div class="garden" id="garden"></div>
    <div class="ylegend" style="margin-top:8px"><span><i style="background:${QUAD.yellow[2]}"></i>heart = mood that day</span><span><i style="background:#b8466e;border-radius:50% 0"></i>petals = you crafted</span><span><i style="background:transparent;box-shadow:inset 0 0 0 2px #6f8f7a"></i>leaf ring = you moved</span><span>bigger = more meals in rhythm</span>${pomOn() ? `<span>🌼 = a seed ${esc(pomName())} found</span>` : ''}</div>
    <p class="hint">Tap a flower to open that day.</p></section>`;
}
function drawGarden({ y }) {
  const el = document.getElementById('garden'); if (!el || !window.d3) return;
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
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', `Year ${y} as a garden`);
  svg.selectAll('text.mh').data(d3.range(12)).join('text').attr('x', m => lab + m * cw + cw / 2).attr('y', 9).attr('text-anchor', 'middle').text(m => dfmt(new Date(y, m, 1), { month: 'narrow' })).attr('style', 'font-size:9px;font-weight:700;fill:var(--muted)');
  svg.selectAll('text.dl').data([1, 5, 10, 15, 20, 25, 30]).join('text').attr('x', 0).attr('y', dd => 14 + (dd - 1) * ch + ch / 2 + 3).text(dd => dd).attr('style', 'font-size:8px;fill:var(--muted)');
  const petal = d3.range(5).map(i => i * 72);
  const fl = svg.selectAll('g.fl').data(days).join('g').attr('class', d => 'fl' + (d.crafted ? ' crafted' : ''))
    .attr('transform', d => `translate(${lab + d.m * cw + cw / 2},${14 + (d.dd - 1) * ch + ch / 2})`);
  fl.filter(d => !d.future).attr('data-act', 'goto-day').attr('data-k', d => d.k).append('title').text(d => d.label);
  const inner = fl.append('g').attr('class', 'in');
  inner.filter(d => !d.logged || d.future).append('circle').attr('r', 1.6).attr('style', d => `fill:var(--muted);opacity:${d.future ? .15 : .3}`);
  const live = inner.filter(d => d.logged && !d.future);
  live.filter(d => d.moved).append('circle').attr('r', 7.6).attr('fill', 'none').attr('stroke', '#6f8f7a').attr('stroke-width', 1.6).attr('opacity', .85);
  const ps = live.filter(d => d.crafted).append('g').attr('class', 'petals');
  ps.selectAll('ellipse').data(d => petal.map(a => ({ a, c: d.petal, n: d.crafted }))).join('ellipse')
    .attr('rx', 2.6).attr('ry', p => p.n > 1 ? 4.6 : 4).attr('cy', -4).attr('transform', p => `rotate(${p.a})`).attr('fill', p => p.c).attr('opacity', .85);
  live.append('circle').attr('r', d => 2.2 + 1.8 * d.size).attr('style', d => `fill:${d.mood ? QUAD[d.mood][2] : 'var(--muted)'};${d.mood ? '' : 'opacity:.55'}`);
  inner.filter(d => d.seed).append('text').attr('x', 3).attr('y', -2).attr('font-size', 9).text(d => d.seed);
  fl.filter(d => d.today).append('circle').attr('r', 8.4).attr('fill', 'none').attr('stroke-dasharray', '2 2').attr('style', 'stroke:var(--text);stroke-width:1');
  if (animate) {
    inner.attr('transform', 'scale(0)').transition().delay(d => d.m * 70 + d.dd * 12).duration(700).ease(d3.easeBackOut.overshoot(1.8)).attr('transform', 'scale(1)');
  }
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
function yarnCard(k, d) {
  if (!window.d3) return '';
  const ev = yarnEvents(k, d); if (ev.cis.length + ev.marks.length < 1) return '';
  viz.yarn = { k };
  return `<section class="card"><h2>🧶 ${pomOn() ? esc(pomName()) + '\'s yarn of your day' : 'Your day as a yarn'}</h2><div class="yarn" id="yarn"></div></section>`;
}
function drawYarn({ k, noPom }) {
  const el = document.getElementById('yarn'); if (!el) return;
  const d = state.days[k] || {}, ev = yarnEvents(k, d);
  const all = [...ev.cis.map(c => c.m), ...ev.marks.map(m => m.m)];
  const lo = Math.min(360, d3.min(all) - 20), hi = Math.max(1320, d3.max(all) + 20);
  const W = 340, H = 104, cy = 58, x = d3.scaleLinear([lo, hi], [14, W - 40]);
  const sig = k + JSON.stringify(ev), animate = viz.sig.yarn !== sig; viz.sig.yarn = sig;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Your day as a yarn thread');
  const gid = 'yg' + k.replace(/-/g, ''), grad = svg.append('defs').append('linearGradient').attr('id', gid).attr('gradientUnits', 'userSpaceOnUse').attr('x1', x(lo)).attr('x2', x(hi)).attr('y1', 0).attr('y2', 0);
  const stops = ev.cis.length ? ev.cis : [{ m: lo, col: '#b9a8b0' }];
  grad.append('stop').attr('offset', 0).attr('stop-color', stops[0].col).attr('stop-opacity', .5);
  stops.forEach(s => grad.append('stop').attr('offset', (x(s.m) - x(lo)) / (x(hi) - x(lo))).attr('stop-color', s.col));
  grad.append('stop').attr('offset', 1).attr('stop-color', stops[stops.length - 1].col);
  const pts = d3.range(x(lo), x(hi) + 1, 3).map(px => [px, cy + 5 * Math.sin(px / 8) + 2 * Math.sin(px / 23)]);
  const line = d3.line().curve(d3.curveBasis);
  const main = svg.append('path').attr('d', line(pts)).attr('fill', 'none').attr('stroke', `url(#${gid})`).attr('stroke-width', 8).attr('stroke-linecap', 'round');
  const ply = svg.append('path').attr('d', line(pts)).attr('fill', 'none').attr('stroke', 'rgba(255,255,255,.55)').attr('stroke-width', 2).attr('stroke-dasharray', '3 5');
  if (animate) for (const p of [main, ply]) { const L = p.node().getTotalLength(), da = p.attr('stroke-dasharray'); p.attr('stroke-dasharray', `${L} ${L}`).attr('stroke-dashoffset', L).transition().duration(1600).ease(d3.easeCubicOut).attr('stroke-dashoffset', 0).on('end', () => p.attr('stroke-dasharray', da)); }
  const yAt = px => cy + 5 * Math.sin(px / 8) + 2 * Math.sin(px / 23);
  // Moods as little tags above the thread.
  const mg = svg.selectAll('g.ym').data(ev.cis).join('g').attr('transform', c => `translate(${x(c.m)},${yAt(x(c.m))})`);
  mg.append('circle').attr('r', 5).attr('fill', c => c.col).attr('style', 'stroke:var(--surface);stroke-width:2');
  mg.append('text').attr('y', -12).attr('text-anchor', 'middle').text(c => emoLabel(c.w)).attr('style', c => `font-size:9.5px;font-weight:700;fill:${c.col}`);
  // Knots below.
  const kg = svg.selectAll('g.yk').data(ev.marks).join('g').attr('transform', m => `translate(${x(m.m)},${yAt(x(m.m))})`);
  kg.append('path').attr('d', 'M-4 0c0-7 8-7 8 0s-8 7-8 0').attr('fill', 'none').attr('style', 'stroke:var(--text);opacity:.55').attr('stroke-width', 2);
  kg.append('text').attr('y', 24).attr('text-anchor', 'middle').attr('font-size', 13).text(m => m.ico).append('title').text(m => m.l);
  if (pomOn() && !viz.yarn.noPom) svg.append('g').attr('transform', `translate(${x(hi) - 6},${yAt(x(hi)) - 26})`).html(pomSvg(36, 'joy').replace('class="pom-svg ', 'class="'));
  else if (ev.crafted) { const g = svg.append('g').attr('transform', `translate(${x(hi) + 8},${yAt(x(hi))})`); g.append('circle').attr('r', 9).attr('fill', '#b0207a'); ['#ffed00', '#00a83a', '#3a6bff'].forEach((c, i) => g.append('path').attr('d', `M-8 ${-4 + i * 4}q8 -4 16 0`).attr('stroke', c).attr('stroke-width', 1.6).attr('fill', 'none')); g.append('title').text('You crafted today'); }
  svg.selectAll('text.yt').data(d3.range(Math.ceil(lo / 180) * 180, hi + 1, 180)).join('text').attr('x', m => x(m)).attr('y', H - 2).attr('text-anchor', 'middle').text(m => `${Math.floor(m / 60) % 24}:00`).attr('style', 'font-size:9px;fill:var(--muted)');
  if (animate) { mg.attr('opacity', 0).transition().delay(c => 300 + (x(c.m) / W) * 1300).attr('opacity', 1); kg.attr('opacity', 0).transition().delay(m => 300 + (x(m.m) / W) * 1300).attr('opacity', 1); }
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
function drawWeb(P) {
  const el = document.getElementById('web'); if (!el) return;
  const W = 340, H = 320, used = new Set(P.links.flatMap(l => [l.source, l.target]));
  const nodes = WEB_NODES.filter(n => used.has(n[0])).map(n => ({ id: n[0], label: n[1], col: n[2], c: P.cnt[n[0]] || 1 }));
  const links = P.links.map(l => ({ ...l }));
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Pattern web');
  svg.append('defs').append('filter').attr('id', 'wglow').append('feGaussianBlur').attr('stdDeviation', 2.5);
  const r = d3.scaleSqrt([1, d3.max(nodes, n => n.c)], [9, 20]);
  const lk = svg.append('g').selectAll('line').data(links).join('line').attr('stroke-linecap', 'round')
    .attr('stroke-width', l => Math.min(9, 1.5 + (l.lift - 1) * 4)).attr('stroke', '#b0207a').attr('opacity', l => Math.min(.85, .25 + (l.lift - 1) * .4));
  const glow = svg.append('g').selectAll('line').data(links.filter(l => l.lift > 1.6)).join('line').attr('stroke', '#ff8c00').attr('stroke-width', 3).attr('filter', 'url(#wglow)').attr('opacity', .5).attr('class', 'webglow');
  const nd = svg.append('g').selectAll('g').data(nodes).join('g').style('cursor', 'grab');
  nd.append('circle').attr('r', n => r(n.c)).attr('fill', n => n.col).attr('opacity', .9).attr('style', 'stroke:var(--surface);stroke-width:2.5');
  nd.append('text').attr('y', n => r(n.c) + 11).attr('text-anchor', 'middle').text(n => n.label).attr('style', 'font-size:10px;font-weight:700;fill:var(--text);paint-order:stroke;stroke:var(--surface);stroke-width:3px');
  const sim = d3.forceSimulation(nodes).force('link', d3.forceLink(links).id(n => n.id).distance(l => 110 / l.lift).strength(.5))
    .force('charge', d3.forceManyBody().strength(-340)).force('center', d3.forceCenter(W / 2, H / 2)).force('collide', d3.forceCollide(n => r(n.c) + 14))
    .force('x', d3.forceX(W / 2).strength(.06)).force('y', d3.forceY(H / 2).strength(.08));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  sim.on('tick', () => {
    nodes.forEach(n => { n.x = clamp(n.x, 30, W - 30); n.y = clamp(n.y, 20, H - 24); });
    for (const s of [lk, glow]) s.attr('x1', l => l.source.x).attr('y1', l => l.source.y).attr('x2', l => l.target.x).attr('y2', l => l.target.y);
    nd.attr('transform', n => `translate(${n.x},${n.y})`);
  });
  nd.call(d3.drag().on('start', (ev, n) => { if (!ev.active) sim.alphaTarget(.3).restart(); n.fx = n.x; n.fy = n.y; })
    .on('drag', (ev, n) => { n.fx = ev.x; n.fy = ev.y; }).on('end', (ev, n) => { if (!ev.active) sim.alphaTarget(0); n.fx = null; n.fy = null; }));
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
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Your years as a spiral');
  const seasons = [['#5b8fd6', -45], ['#4fa877', 45], ['#e3ad2f', 135], ['#e46b5d', 225]];
  const arc = d3.arc().innerRadius(r0 - 10).outerRadius(W / 2 - 6);
  seasons.forEach(([c, st]) => svg.append('path').attr('transform', `translate(${cx},${cy})`).attr('d', arc({ startAngle: st * Math.PI / 180, endAngle: (st + 90) * Math.PI / 180 })).attr('fill', c).attr('opacity', .07));
  const path = svg.append('path').attr('d', d3.line().curve(d3.curveCatmullRom)(pts.map(p => [p.x, p.y]))).attr('fill', 'none').attr('style', 'stroke:var(--border)').attr('stroke-width', 1.5);
  d3.range(12).forEach(m => { const a = (m / 12) * 2 * Math.PI + Math.PI / 12; svg.append('text').attr('x', cx + (W / 2 - 14) * Math.sin(a)).attr('y', cy - (W / 2 - 14) * Math.cos(a) + 3).attr('text-anchor', 'middle').text(dfmt(new Date(2024, m, 1), { month: 'short' })).attr('style', 'font-size:9px;font-weight:700;fill:var(--muted)'); });
  for (let yy = y0; yy <= y; yy++) svg.append('text').attr('x', cx + 3).attr('y', cy - (r0 + (yy - y0) * ring) + 3).text(yy).attr('style', 'font-size:8px;fill:var(--muted);opacity:.8');
  const dots = svg.selectAll('circle.sp').data(pts).join('circle').attr('cx', p => p.x).attr('cy', p => p.y)
    .attr('fill', p => p.mood ? QUAD[p.mood][2] : 'var(--muted)').attr('opacity', p => p.logged ? .9 : .18)
    .attr('data-act', 'goto-day').attr('data-k', p => p.k).style('cursor', 'pointer');
  const rr = p => p.logged ? 1.8 + Math.min(4.5, p.g * .6) : 1.2;
  if (animate) { const L = path.node().getTotalLength(); path.attr('stroke-dasharray', `${L} ${L}`).attr('stroke-dashoffset', L).transition().duration(1800).attr('stroke-dashoffset', 0); dots.attr('r', 0).transition().delay(p => p.i * (1800 / Math.max(1, pts.length))).duration(300).attr('r', rr); }
  else dots.attr('r', rr);
}

// Urge waves: every pause as a wave that rises and passes.
function urgeWavesCard(keys) {
  if (!window.d3) return '';
  const ps = []; for (const k of keys) for (const p of (state.days[k] || {}).pauses || []) if (p.u1 && p.u2) ps.push({ ...p, k });
  if (!ps.length) return '';
  viz.waves = ps;
  const down = ps.filter(p => p.u2 < p.u1).length;
  return `<section class="card"><h2>🌊 Urge waves <small>${plural(ps.length, 'pause')} these two weeks</small></h2><div class="waves" id="waves"></div>
    <p class="hint">Urge ${avg(ps.map(p => p.u1)).toFixed(1)} → ${avg(ps.map(p => p.u2)).toFixed(1)} on average. ${down === ps.length ? 'Every single wave came down.' : `${down} of ${ps.length} waves came down while you waited.`} Urges rise, peak and pass.</p></section>`;
}
function drawWaves(ps) {
  const el = document.getElementById('waves'); if (!el) return;
  const W = 340, H = 150, T = 20, x = d3.scaleLinear([0, T], [26, W - 8]), y = d3.scaleLinear([0, 10], [H - 18, 8]);
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Your urges drawn as waves');
  svg.append('g').attr('transform', `translate(0,${H - 18})`).call(d3.axisBottom(x).ticks(4).tickFormat(t => t + ' min').tickSize(0)).call(g => { g.select('.domain').remove(); g.selectAll('text').attr('style', 'font-size:9px;fill:var(--muted)'); });
  svg.append('g').attr('transform', 'translate(24,0)').call(d3.axisLeft(y).ticks(3).tickSize(0)).call(g => { g.select('.domain').remove(); g.selectAll('text').attr('style', 'font-size:9px;fill:var(--muted)'); });
  const curve = p => { const e = Math.max(8, Math.min(T, p.mins || 15)); return [[0, p.u1 * .8], [1.5, p.u1], [e * .4, p.u2 + (p.u1 - p.u2) * .45], [e * .75, p.u2 + (p.u1 - p.u2) * .1], [e, p.u2], [T, p.u2]]; };
  const area = d3.area().curve(d3.curveBasis).x(q => x(q[0])).y0(y(0)).y1(q => y(q[1])), line = area.lineY1();
  const col = i => d3.interpolateRainbow(.55 + (i / Math.max(1, ps.length)) * .45);
  const sig = ps.map(p => p.id).join(), animate = viz.sig.waves !== sig; viz.sig.waves = sig;
  ps.forEach((p, i) => {
    svg.append('path').attr('d', area(curve(p))).attr('fill', col(i)).attr('opacity', .1);
    const l = svg.append('path').attr('d', line(curve(p))).attr('fill', 'none').attr('stroke', col(i)).attr('stroke-width', 2.2).attr('opacity', .85);
    if (animate) { const L = l.node().getTotalLength(); l.attr('stroke-dasharray', `${L} ${L}`).attr('stroke-dashoffset', L).transition().delay(i * 160).duration(1300).ease(d3.easeSinInOut).attr('stroke-dashoffset', 0); }
  });
}

// Oni-chan's world: an island for each kind of find, fogged until something is found there.
const POM_ISLANDS = [['nook', 'Cozy Cove', 70, 62, '#e9c98f'], ['yarn', 'Charm Isles', 250, 52, '#f2b6cf'], ['seed', 'Sakura Meadow', 175, 120, '#a8d8a0'], ['season', 'Fuji Peaks', 62, 160, '#bcd3f2'], ['rare', 'Star Reef', 272, 160, '#d7c2f5']];
function drawPomMap() {
  const el = document.getElementById('pom-map'); if (!el || !window.d3) return;
  const C = state.companion, have = C.found.filter(f => POM_ITEM[f.id]);
  const W = 340, H = 210;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', `${pomName()}'s world`);
  const defs = svg.append('defs'), sea = defs.append('linearGradient').attr('id', 'sea').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1);
  sea.append('stop').attr('offset', 0).attr('stop-color', '#bfe3f5'); sea.append('stop').attr('offset', 1).attr('stop-color', '#8fc7e8');
  svg.append('rect').attr('width', W).attr('height', H).attr('rx', 18).attr('fill', 'url(#sea)');
  d3.range(9).forEach(i => svg.append('path').attr('d', `M${(i * 47) % 320 + 8} ${18 + (i * 61) % 180}q6 -4 12 0t12 0`).attr('fill', 'none').attr('stroke', '#fff').attr('stroke-width', 1.4).attr('opacity', .6).attr('class', 'mapwave'));
  const blob = (cx, cy, r, seed) => d3.line().curve(d3.curveBasisClosed)(d3.range(10).map(i => { const a = i / 10 * 2 * Math.PI, rr = r * (.78 + .4 * hash01(seed + i, 7)); return [cx + rr * Math.cos(a) * 1.25, cy + rr * Math.sin(a) * .8]; }));
  const route = [];
  for (const [cat, name, ix, iy, col] of POM_ISLANDS) {
    const its = have.filter(f => POM_ITEM[f.id][3] === cat), found = its.length > 0, g = svg.append('g').attr('opacity', found ? 1 : .45);
    g.append('path').attr('d', blob(ix, iy + 3, 34, name)).attr('fill', '#000').attr('opacity', .07);
    g.append('path').attr('d', blob(ix, iy, 34, name)).attr('fill', found ? col : '#dfe6ea').attr('style', 'stroke:#fff;stroke-width:2.5');
    g.append('path').attr('d', blob(ix, iy - 2, 22, name + 'x')).attr('fill', found ? d3.color(col).brighter(.5) : '#eef2f4');
    g.append('text').attr('x', ix).attr('y', iy + 38).attr('text-anchor', 'middle').text(found ? name : '???').attr('style', 'font-size:10px;font-weight:800;fill:#24435a;paint-order:stroke;stroke:#fff;stroke-width:3px');
    if (!found) g.append('text').attr('x', ix).attr('y', iy + 6).attr('text-anchor', 'middle').text('☁️').attr('font-size', 22);
    its.slice(0, 6).forEach((f, i) => g.append('text').attr('x', ix - 26 + (i % 3) * 26).attr('y', iy - 4 + Math.floor(i / 3) * 18).attr('text-anchor', 'middle').attr('font-size', 15).text(POM_ITEM[f.id][1]));
    if (its.length > 6) g.append('text').attr('x', ix + 30).attr('y', iy - 18).text('+' + (its.length - 6)).attr('style', 'font-size:10px;font-weight:800;fill:#24435a');
  }
  for (const s of C.stories.slice(-10)) { const it = s.item && POM_ITEM[s.item]; const isl = it && POM_ISLANDS.find(i => i[0] === it[3]); if (isl) route.push([isl[2], isl[3] - 18]); }
  if (route.length > 1) {
    const p = svg.append('path').attr('d', d3.line().curve(d3.curveCatmullRom)(route)).attr('fill', 'none').attr('stroke', '#b0207a').attr('stroke-width', 2).attr('stroke-dasharray', '1 5').attr('stroke-linecap', 'round');
    const L = p.node().getTotalLength(); p.attr('stroke-dashoffset', L).transition().duration(1500).attr('stroke-dashoffset', 0);
  }
  const at = route.length ? route[route.length - 1] : [W / 2, H / 2 + 10];
  svg.append('g').attr('transform', `translate(${at[0] - 16},${at[1] - 26})`).html(pomSvg(32, '').replace('class="pom-svg ', 'class="'));
}

// Mood palettes: each month's feelings turned into five yarn colours.
const QHUE = { red: 6, yellow: 42, blue: 214, green: 146 }, QNOUN = { red: 'Berry', yellow: 'Honey', blue: 'Lake', green: 'Moss' };
function monthPalette(mk) {
  const c = {};
  for (const k of Object.keys(state.days)) if (k.startsWith(mk)) for (const ci of state.days[k].checkins || []) for (const w of ci.emotions) if (EMO[w]) c[w] = (c[w] || 0) + 1;
  const top = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 5); if (!top.length) return null;
  const tot = d3.sum(top, t => t[1]);
  return top.map(([w, n]) => { const q = EMO[w], h = (QHUE[q] + (hash01(w, 11) - .5) * 34 + 360) % 360, col = d3.hsl(h, .45 + hash01(w, 12) * .3, .5 + hash01(w, 13) * .2).formatHex(); return { w, n, share: n / tot, col, name: `${emoLabel(w)[0].toUpperCase() + emoLabel(w).slice(1)} ${QNOUN[q]}` }; });
}
function skein(col, size) {
  const c = d3.color(col), dk = c.darker(.7).formatHex(), lt = c.brighter(.6).formatHex();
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
  const m = /[#&]love=([^&]+)/.exec(location.hash), sh = /[#&]l=([^&]+)/.exec(location.hash); if (!m && !sh) return false;
  try {
    const o = sh ? unpackLove(sh[1]) : JSON.parse(decodeURIComponent(m[1])); if (!o || !LOVE[o.m]) return false;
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
    <button class="btn primary sm" data-act="love-seen">💞 Aww, thanks</button></section>`;
}
// Short links: the partner page lives at /love/, replies come back as /hi/#<base64> (see couple.html packLove).
// Older replies used readable dots, like /hi/#w.tbx3k1.f.Bo.Text; those still work.
const coupleUrl = () => new URL('../love/', location.href).href;
const LOVE_K = { h: 'heart', w: 'walk', p: 'proud', t: 'tea', c: 'craft', g: 'hug' }, PAL_K = { o: 'ocean', f: 'forest', s: 'sunset', b: 'berry', n: 'night', e: 'earth' };
const unword = x => decodeURIComponent(String(x || '').replace(/_/g, ' '));
function unb64url(s) { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')); return new TextDecoder().decode(Uint8Array.from(b, ch => ch.charCodeAt(0))); }
function unpackLove(raw) {
  raw = String(raw);
  const old = /^[a-z]\./.test(raw), parts = old ? raw.split('.') : unb64url(raw).split('\n');
  const [mk, at36, pk, name, ...rest] = parts, m = LOVE_K[mk]; if (!m) return null;
  const o = { m, at: (parseInt(at36, 36) || Math.floor(Date.now() / 1000)) * 1000 }, t = old ? unword(rest.join('.')) : rest.join('\n');
  if (t) o.t = t; if (PAL_K[pk]) o.c = { n: (old ? unword(name) : name) || 'Friend', p: PAL_K[pk] };
  return o;
}

