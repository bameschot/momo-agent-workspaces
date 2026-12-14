// Cycle module. Logging is one tap (None / Spotting / Light / Heavy); everything else is worked out
// from what is already logged: sleep, body notes, moods, movement, cravings and crafting.
const PERIOD = ['None', 'Spotting', 'Light', 'Heavy'];
function cycleActive() { return state.settings.cycle !== false; }
const kDiff = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 864e5);
const hasPeriod = d => d && d.period != null;

function cycleStarts() {
  const ks = Object.keys(state.days).filter(k => (state.days[k].period || 0) >= 2).sort(), out = [];
  ks.forEach((k, i) => { if (!out.length || kDiff(ks[i - 1], k) > 7) out.push(k); });
  return out;
}
function cycleLens(starts) { const out = []; for (let i = 1; i < starts.length; i++) { const n = kDiff(starts[i - 1], starts[i]); if (n >= 15 && n <= 90) out.push(n); } return out; }
function bleedLen(start) { let n = 0, gap = 0; for (let i = 0; i < 12; i++) { const d = state.days[keyOf(addDays(parseKey(start), i))]; if (d && d.period >= 1) { n = i + 1; gap = 0; } else if (++gap > 1) break; } return Math.max(1, n); }
function cycleDayOf(k, starts) { starts = starts || cycleStarts(); let s = null; for (const x of starts) if (x <= k) s = x; if (!s) return null; const n = kDiff(s, k) + 1; return n <= 90 ? n : null; }

// Phases: an estimate from your own average cycle and period length. Ovulation is placed 14 days before the next period.
const PHASES = [
  { id: 'men', name: 'Period', e: '🩸', c: '#e64980' },
  { id: 'fol', name: 'Follicular', e: '🌱', c: '#40c057' },
  { id: 'ovu', name: 'Ovulation', e: '🌕', c: '#fab005' },
  { id: 'lut', name: 'Luteal', e: '🍂', c: '#845ef7' },
];
const PH = Object.fromEntries(PHASES.map(p => [p.id, p]));
function phaseOf(n, L, P) { const O = Math.max(P + 3, L - 14); return n <= P ? 'men' : n < O - 1 ? 'fol' : n <= O + 1 ? 'ovu' : 'lut'; }
function cyInfo(k) {
  k = k || keyOf(today());
  const starts = cycleStarts(), lens = cycleLens(starts), avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  const L = lens.length ? Math.round(avg(lens.slice(-6))) : 28, P = starts.length ? Math.round(avg(starts.slice(-6).map(bleedLen))) : 5;
  const n = cycleDayOf(k, starts), last = starts[starts.length - 1] || null;
  return { starts, lens, L, P, n, last, phase: n ? phaseOf(n, Math.max(L, n <= L ? L : n), P) : null, late: n && n > L + 3 ? n - L : 0, next: last ? addDays(parseKey(last), L) : null };
}
const PHASE_GENERAL = {
  men: ['Energy is often lower in the first days.', 'Cramps, tiredness and a heavier head are common.', 'Gentle movement, warmth and extra rest can help.'],
  fol: ['Energy often climbs once bleeding stops.', 'Many people feel stronger in workouts now.', 'A good time for new things or harder tasks, if you feel like it.'],
  ovu: ['Many people feel at their most energetic and strong.', 'Some feel a short twinge on one side of the belly.', 'Sleep is often better around now.'],
  lut: ['Later in this phase many people notice worse sleep, more cravings or mood dips (PMS).', 'Workouts can feel heavier. Lighter sessions are fine.', 'Regular meals help with cravings.'],
};

// Per-day values used for the phase comparison.
const CY_METRICS = [
  { id: 'fog', l: 'Brain fog', u: '/5', f: v => v.toFixed(1), th: 0.4, worse: 1, v: d => { const g = d.gp || {}, m = Math.max(g.fogAM || 0, g.fogPM || 0); return m || null; }, line: (a, o) => `${a > o ? 'More' : 'Less'} brain fog than usual (${a.toFixed(1)} vs ${o.toFixed(1)} out of 5)` },
  { id: 'dizzy', l: 'Dizzy standing up', u: '/3', f: v => v.toFixed(1), th: 0.3, worse: 1, v: d => d.gp && d.gp.dizzy != null ? d.gp.dizzy : null, line: (a, o) => `${a > o ? 'More' : 'Less'} dizzy when standing up` },
  { id: 'sleepH', l: 'Sleep', u: 'h', f: v => fmtH(Math.round(v * 2) / 2), th: 0.33, worse: -1, v: d => d.sleep ? d.sleep.h : null, line: (a, o) => `Sleep about ${Math.round(Math.abs(a - o) * 60)} min ${a < o ? 'shorter' : 'longer'} than usual` },
  { id: 'wake', l: 'Awake in the night', u: '%', f: v => Math.round(v * 100) + '%', th: 0.15, worse: 1, v: d => d.sleep && d.sleep.bed ? (d.sleep.wk ? 1 : 0) : null, line: (a, o) => `Awake in the night ${a > o ? 'more' : 'less'} often (${Math.round(a * 100)}% vs ${Math.round(o * 100)}% of nights)` },
  { id: 'early', l: 'Woke before 05:30', u: '%', f: v => Math.round(v * 100) + '%', th: 0.15, worse: 1, v: d => wokeAt(d) ? (toMin(wokeAt(d)) < 330 ? 1 : 0) : null, line: (a, o) => `Woke before 05:30 ${a > o ? 'more' : 'less'} often` },
  { id: 'low', l: 'Low mood', u: '%', f: v => Math.round(v * 100) + '%', th: 0.15, worse: 1, v: d => (d.checkins || []).length ? ((d.checkins || []).some(c => (c.emotions || []).some(w => EMO[w] === 'blue')) ? 1 : 0) : null, line: (a, o) => `Low or tired moods ${a > o ? 'more' : 'less'} often` },
  { id: 'tense', l: 'Tense or stressed', u: '%', f: v => Math.round(v * 100) + '%', th: 0.15, worse: 1, v: d => (d.checkins || []).length ? ((d.checkins || []).some(c => (c.emotions || []).some(w => EMO[w] === 'red')) ? 1 : 0) : null, line: (a, o) => `Tense or stressed ${a > o ? 'more' : 'less'} often` },
  { id: 'crave', l: 'Cravings', u: '/day', f: v => v.toFixed(1), th: 0.3, worse: 1, v: (d, any) => any ? (d.pauses || []).length + (d.resets || []).length : null, line: (a, o) => `${a > o ? 'More' : 'Fewer'} cravings (${a.toFixed(1)} vs ${o.toFixed(1)} a day)` },
  { id: 'moved', l: 'Moved', u: '%', f: v => Math.round(v * 100) + '%', th: 0.15, worse: -1, v: (d, any) => any ? ((d.moves || []).length ? 1 : 0) : null, line: (a, o) => `Moved on ${a > o ? 'more' : 'fewer'} days (${Math.round(a * 100)}% vs ${Math.round(o * 100)}%)` },
  { id: 'mins', l: 'Workout length', u: 'min', f: v => Math.round(v) + 'm', th: 10, worse: -1, v: d => { const m = (d.moves || []).reduce((a, x) => a + (x.mins || 0), 0); return m || null; }, line: (a, o) => `${a > o ? 'Longer' : 'Shorter'} workouts (${Math.round(a)} vs ${Math.round(o)} min)` },
  { id: 'craft', l: 'Crafted', u: '%', f: v => Math.round(v * 100) + '%', th: 0.15, worse: -1, v: (d, any, k) => any ? (cbDay(k) && (cbDay(k).projects || []).length ? 1 : 0) : null, line: (a, o) => `Crafted ${a > o ? 'more' : 'less'} often` },
];
function cyDays() {
  const ci = cyInfo(), out = [], t = keyOf(today());
  ci.starts.forEach((s, i) => {
    const done = ci.starts[i + 1], len = done ? kDiff(s, done) : null, P = bleedLen(s), end = done ? len : kDiff(s, t) + 1;
    for (let n = 1; n <= Math.min(end, 90); n++) { const k = keyOf(addDays(parseKey(s), n - 1)), d = state.days[k]; out.push({ k, d: d || {}, n, ci: i, phase: phaseOf(n, len || Math.max(ci.L, n), P) }); }
  });
  return out;
}
function phaseStats() {
  const days = cyDays(), res = {};
  CY_METRICS.forEach(m => {
    const all = [], per = { men: [], fol: [], ovu: [], lut: [] };
    days.forEach(x => { const any = hasData(x.d) || !!x.d.gp; const v = m.v(x.d, any, x.k); if (v == null) return; all.push(v); per[x.phase].push(v); });
    const mean = a => a.length ? a.reduce((p, q) => p + q, 0) / a.length : null;
    res[m.id] = { all: mean(all), n: all.length, ph: Object.fromEntries(Object.entries(per).map(([p, a]) => [p, { v: mean(a), n: a.length }])) };
  });
  return res;
}
function phaseLines(ph, st) {
  st = st || phaseStats();
  return CY_METRICS.map(m => { const s = st[m.id], p = s.ph[ph]; if (s.n < 10 || !p || p.n < 4 || p.v == null) return null; const diff = p.v - s.all; if (Math.abs(diff) < m.th) return null; return { t: m.line(p.v, s.all), worse: Math.sign(diff) === m.worse }; }).filter(Boolean);
}

// Ring for the current cycle.
function cycleRing(ci, size) {
  const L = Math.max(ci.L, ci.n || 0), R = size / 2 - 8, cx = size / 2, cy = size / 2, gap = L > 40 ? 0.6 : 1.2;
  const arc = (a0, a1, r) => { const p = a => [cx + r * Math.sin(a), cy - r * Math.cos(a)]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return `M${x0.toFixed(1)},${y0.toFixed(1)}A${r},${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(1)},${y1.toFixed(1)}`; };
  let s = `<svg class="cy-ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">`;
  for (let n = 1; n <= L; n++) {
    const a0 = (n - 1) / L * 2 * Math.PI + gap * Math.PI / 180, a1 = n / L * 2 * Math.PI - gap * Math.PI / 180, ph = phaseOf(n, L, ci.P);
    const k = ci.last ? keyOf(addDays(parseKey(ci.last), n - 1)) : null, d = k && state.days[k], bled = d && d.period >= 1, past = ci.n && n < ci.n;
    s += `<path d="${arc(a0, a1, R)}" stroke="${bled ? '#d6336c' : PH[ph].c}" stroke-opacity="${bled ? 1 : past ? 0.55 : 0.28}" stroke-width="${n === ci.n ? 14 : 9}" fill="none" stroke-linecap="butt"/>`;
  }
  if (ci.n) { const a = (ci.n - 0.5) / L * 2 * Math.PI; s += `<circle cx="${(cx + (R) * Math.sin(a)).toFixed(1)}" cy="${(cy - R * Math.cos(a)).toFixed(1)}" r="5" fill="#fff" stroke="#212529" stroke-width="2"/>`; }
  s += `<text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="${size / 6}" font-weight="700" fill="currentColor">${ci.n ? 'Day ' + ci.n : '–'}</text><text x="${cx}" y="${cy + size / 9}" text-anchor="middle" font-size="${size / 13}" fill="currentColor" opacity=".7">${ci.phase ? PH[ci.phase].name : 'no data yet'}</text></svg>`;
  return s;
}
function periodChips(k) {
  const d = state.days[k] || {};
  return `<div class="chips cy-chips">${PERIOD.map((l, i) => `<button class="chip calm ${d.period === i ? 'on' : ''}" data-act="cy-set" data-k="${k}" data-v="${i}" aria-pressed="${d.period === i}">${i ? '🩸 ' : '○ '}${l}</button>`).join('')}</div>`;
}
function expectList(ph) {
  const mine = phaseLines(ph);
  if (mine.length) return `<p class="cy-exp-h">From your own notes, in this phase:</p><ul class="cy-exp">${mine.map(x => `<li class="${x.worse ? 'w' : 'b'}">${esc(x.t)}</li>`).join('')}</ul>`;
  return `<p class="cy-exp-h">What many people notice in this phase:</p><ul class="cy-exp">${PHASE_GENERAL[ph].map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="hint">After 2 to 3 cycles this switches to what your own notes show.</p>`;
}
function cycleLogSheet() {
  const t = today(), k = ui.cyK || keyOf(t);
  return ['🩸 Period', `<p class="lead" style="margin-top:0">Pick a day, then how much you bled.</p><div class="chips" style="margin-bottom:12px">${Array.from({ length: 14 }, (_, i) => { const kk = keyOf(addDays(t, -i)), d = state.days[kk] || {}; return `<button class="chip ${kk === k ? 'on' : ''}" data-act="cy-day" data-k="${kk}">${i === 0 ? 'Today' : i === 1 ? 'Yesterday' : esc(dfmt(parseKey(kk), { weekday: 'short', day: 'numeric' }))}${d.period >= 1 ? ' 🩸' : d.period === 0 ? ' ○' : ''}</button>`; }).join('')}</div>${periodChips(k)}`,
    '<span class="spacer"></span><button class="btn primary" data-act="close">Done</button>'];
}

// Heatmap: symptoms by cycle day.
const CY_ROWS = [
  ['bleed', '🩸 Bleeding', d => d.period != null ? d.period / 3 : null],
  ['fog', '🌫️ Brain fog', d => { const g = d.gp || {}, v = Math.max(g.fogAM || 0, g.fogPM || 0); return v ? (v - 1) / 4 : null; }],
  ['dizzy', '💫 Standing up', d => d.gp && d.gp.dizzy != null ? d.gp.dizzy / 3 : null],
  ['early', '⏰ Woke early', d => wokeAt(d) ? (toMin(wokeAt(d)) < 330 ? 1 : 0) : null],
  ['sleep', '😴 Short sleep', d => d.sleep ? Math.max(0, Math.min(1, (8 - d.sleep.h) / 3)) : null],
  ['low', '🌧️ Low mood', d => (d.checkins || []).length ? ((d.checkins || []).some(c => (c.emotions || []).some(w => EMO[w] === 'blue')) ? 1 : 0) : null],
  ['tense', '⚡ Tense', d => (d.checkins || []).length ? ((d.checkins || []).some(c => (c.emotions || []).some(w => EMO[w] === 'red')) ? 1 : 0) : null],
  ['crave', '🌊 Cravings', d => (d.pauses || []).length ? Math.min(1, d.pauses.length / 2) : (eatsOf(d).length || d.gp ? 0 : null)],
  ['move', '🏃 Moved', d => (d.moves || []).length ? 1 : (hasData(d) ? 0 : null)],
];
function cycleData() {
  const ci = cyInfo(), L = Math.min(45, Math.max(28, ...ci.lens, 0)), agg = {};
  CY_ROWS.forEach(([id]) => { agg[id] = Array.from({ length: L }, () => []); });
  cyDays().forEach(x => { if (x.n > L) return; CY_ROWS.forEach(([id, , f]) => { const v = f(x.d); if (v != null) agg[id][x.n - 1].push(v); }); });
  const mean = a => a.length ? a.reduce((p, q) => p + q, 0) / a.length : null, avg = {};
  CY_ROWS.forEach(([id]) => { avg[id] = agg[id].map(mean); });
  return { ...ci, L, avg, agg };
}
function cycleSvg(cd) {
  const cw = 9, rh = 18, lw = 92, W = lw + cd.L * cw + 4, H = 30 + CY_ROWS.length * rh;
  let s = `<svg class="cy-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Symptoms by cycle day"><g font-size="9" fill="currentColor">`;
  for (let n = 0; n < cd.L; n++) { const ph = phaseOf(n + 1, cd.L, cd.P); s += `<rect x="${lw + n * cw}" y="14" width="${cw}" height="4" fill="${PH[ph].c}" fill-opacity=".7"/>`; if (n === 0 || (n + 1) % 7 === 0) s += `<text x="${lw + n * cw + cw / 2}" y="10" text-anchor="middle" opacity=".7">${n + 1}</text>`; }
  CY_ROWS.forEach(([id, label], r) => { const y = 24 + r * rh;
    s += `<text x="0" y="${y + 12}" font-size="10">${esc(label)}</text>`;
    cd.avg[id].forEach((v, n) => { const x = lw + n * cw; s += v == null ? `<rect x="${x + 1}" y="${y + 2}" width="${cw - 2}" height="${rh - 4}" rx="2" fill="none" stroke="currentColor" stroke-opacity=".12"/>` : `<rect x="${x + 1}" y="${y + 2}" width="${cw - 2}" height="${rh - 4}" rx="2" fill="${id === 'bleed' ? '#d6336c' : id === 'move' ? '#2f9e44' : '#7048e8'}" fill-opacity="${(0.1 + 0.9 * v).toFixed(2)}"><title>Day ${n + 1}: ${Math.round(v * 100)}% (${cd.agg[id][n].length} days)</title></rect>`; }); });
  return s + '</g></svg>';
}
function phaseTable(st, forGp) {
  st = st || phaseStats();
  const rows = CY_METRICS.filter(m => st[m.id].n >= 6);
  if (!rows.length) return '';
  return `<div class="gp-scroll"><table class="cy-table"><thead><tr><th></th>${PHASES.map(p => `<th>${forGp ? '' : p.e + ' '}${p.name}</th>`).join('')}<th>All</th></tr></thead><tbody>${rows.map(m => { const s = st[m.id]; return `<tr><td>${esc(m.l)}</td>${PHASES.map(p => { const c = s.ph[p.id]; if (!c.n || c.v == null) return '<td class="mu">–</td>'; const diff = c.v - s.all, cls = c.n >= 4 && Math.abs(diff) >= m.th ? (Math.sign(diff) === m.worse ? 'w' : 'b') : ''; return `<td class="${cls}">${m.f(c.v)}</td>`; }).join('')}<td class="mu">${m.f(s.all)}</td></tr>`; }).join('')}</tbody></table></div>`;
}
function cycleFlags(ci) {
  const out = [];
  if (ci.lens.length >= 2) { const mn = Math.min(...ci.lens), mx = Math.max(...ci.lens); if (mx - mn > 7) out.push(`Cycle length varies a lot: from ${mn} to ${mx} days.`); }
  ci.lens.forEach(l => { if (l > 35) out.push(`One cycle was long (${l} days).`); if (l < 21) out.push(`One cycle was short (${l} days).`); });
  if (ci.late) out.push(`The current cycle is ${ci.late} days longer than usual so far.`);
  return [...new Set(out)];
}
function cycleLinesAll(ci, st, phases = true) {
  const lines = [`${ci.starts.length} period${ci.starts.length === 1 ? '' : 's'} noted, last one started ${dfmt(parseKey(ci.last), { day: 'numeric', month: 'long' })}.`];
  if (ci.lens.length) lines.push(`Cycle length: ${ci.lens.join(', ')} days (average ${ci.L}). Bleeding usually lasts about ${ci.P} days.`);
  lines.push(...cycleFlags(ci));
  if (phases) PHASES.forEach(p => { const l = phaseLines(p.id, st); if (l.length) lines.push(`${p.name} phase: ${l.map(x => x.t.charAt(0).toLowerCase() + x.t.slice(1)).join('; ')}.`); });
  return lines;
}
function cycleHtml(forGp) {
  const ci = cyInfo(); if (!ci.starts.length) return forGp ? '' : '<p class="muted">Tap your bleeding on period days. After your first period, your charts appear here.</p>';
  const st = phaseStats(), cd = cycleData();
  return `<div class="cy-wrap"><ul class="cy-lines">${cycleLinesAll(ci, st, forGp).map(l => `<li>${esc(l)}</li>`).join('')}</ul>${forGp ? '' : '<p class="hint" style="margin:10px 0 0">Each phase compared with your whole cycle. Orange: worse than usual. Green: better than usual.</p>'}${phaseTable(st, forGp)}<h3 class="jr-sub" style="margin-top:14px">By cycle day</h3><div class="cy-scroll">${cycleSvg(cd)}</div><p class="hint">Darker means stronger or more often, averaged over your cycles. The coloured strip shows the estimated phases. ${ci.starts.length < 3 ? 'Patterns get clearer after about 3 cycles.' : ''}</p></div>`;
}
function cycleText() {
  const ci = cyInfo(); if (!ci.starts.length) return [];
  return [...cycleLinesAll(ci, phaseStats()), `Period start dates: ${ci.starts.map(k => dfmt(parseKey(k), { day: 'numeric', month: 'short' })).join(', ')}.`];
}

// Month calendar and year of cycles (Journey).
function cycleMonthCard(mk) {
  if (!cycleActive()) return '';
  const ci = cyInfo(); if (!ci.starts.length && !Object.values(state.days).some(hasPeriod)) return '';
  const [y, m] = mk.split('-').map(Number), first = new Date(y, m - 1, 1), days = new Date(y, m, 0).getDate(), lead = (first.getDay() + 6) % 7, tk = keyOf(today());
  let cells = Array.from({ length: lead }, () => '<span></span>').join('');
  for (let i = 1; i <= days; i++) {
    const k = keyOf(new Date(y, m - 1, i)), d = state.days[k] || {}, n = k <= tk ? cycleDayOf(k, ci.starts) : null, ph = n ? phaseOf(n, Math.max(ci.L, n), ci.P) : null;
    cells += `<span class="cyc-d ${k === tk ? 'today' : ''}" style="${ph ? `background:color-mix(in srgb,${PH[ph].c} 18%,transparent)` : ''}"><b>${i}</b><small>${n || ''}</small><i class="${d.period >= 1 ? 'bl' + d.period : d.period === 0 ? 'no' : ''}"></i></span>`;
  }
  return `<section class="card"><h2>🩸 Cycle this month</h2><div class="cyc-cal">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<span class="h">${x}</span>`).join('')}${cells}</div><p class="hint">Small number: cycle day. Red line: bleeding (thicker is heavier). Grey line: you noted no blood. Background: estimated phase.</p><div class="cy-legend">${PHASES.map(p => `<span><i style="background:${p.c}"></i>${p.name}</span>`).join('')}</div></section>`;
}
function cycleYearCard() {
  if (!cycleActive()) return '';
  const ci = cyInfo(), cut = keyOf(addDays(today(), -365)), rows = [];
  ci.starts.forEach((s, i) => { if (s < cut) return; const next = ci.starts[i + 1], len = next ? kDiff(s, next) : kDiff(s, keyOf(today())) + 1;
    const ds = Array.from({ length: Math.min(len, 60) }, (_, j) => { const k = keyOf(addDays(parseKey(s), j)); return { k, d: state.days[k] || {} }; });
    const fogs = ds.map(x => CY_METRICS[0].v(x.d)).filter(v => v != null), sl = ds.map(x => x.d.sleep && x.d.sleep.h).filter(Boolean), mean = a => a.reduce((p, q) => p + q, 0) / a.length;
    rows.push({ s, len, open: !next, ds, fog: fogs.length ? mean(fogs) : null, sleep: sl.length ? mean(sl) : null }); });
  if (!rows.length) return '';
  const max = Math.max(35, ...rows.map(r => r.len));
  return `<section class="card"><h2>🩸 Your cycles this year</h2><div class="cyy">${rows.reverse().map(r => `<div class="cyy-r"><span class="cyy-l">${esc(dfmt(parseKey(r.s), { day: 'numeric', month: 'short' }))}</span><span class="cyy-bar">${r.ds.map((x, j) => `<i style="width:${100 / max}%;background:${x.d.period >= 1 ? '#d6336c' : PH[phaseOf(j + 1, r.open ? Math.max(ci.L, j + 1) : r.len, ci.P)].c};opacity:${x.d.period >= 1 ? 1 : .35}"></i>`).join('')}</span><span class="cyy-n">${r.open ? `day ${r.len}` : `${r.len} d`}${r.len > 35 && !r.open ? ' ⚠️' : ''}<small>${[r.fog != null ? `fog ${r.fog.toFixed(1)}` : '', r.sleep ? `sleep ${fmtH(Math.round(r.sleep * 2) / 2)}` : ''].filter(Boolean).join(' · ')}</small></span></div>`).join('')}</div><p class="hint">One row per cycle, newest on top. Red: bleeding. ⚠️ a cycle longer than 35 days.</p></section>`;
}
function renderCycle() {
  const ci = cyInfo();
  return `${ci.starts.length ? `<section class="card cy-card"><div class="cy-top stack">${cycleRing(ci, 170)}<div><h2>${PH[ci.phase].e} ${PH[ci.phase].name} phase</h2>${expectList(ci.phase)}</div></div></section>` : ''}<section class="card"><h2>🔄 Does my cycle change me?</h2>${cycleHtml(false)}<details class="gp-src"><summary>📚 Sources: thuisarts.nl</summary><ul>${GP_SRC.filter(x => /premenstrueel|vaginaal/.test(x[1])).map(([l, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(l)}</a></li>`).join('')}</ul></details></section>${monthsWithData() >= 3 ? '' : cycleYearCard()}`;
}
function cycleSheet() { return ['🩸 Your cycle', renderCycle(), '<span class="spacer"></span><button class="btn primary" data-act="close">Close</button>']; }
