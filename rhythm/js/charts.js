'use strict';
/* ---------- Journey charts: subjects, nights, meal clock, mood stream, blocks, cycle rows and heatmap, crafting flow ----------
   Ported from Esmee's Rhythm and drawn as plain SVG with the kit in visuals.js (no d3), so they work offline. */
const median = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const hhmm = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
const daysInMonth = mk => { const [y, m] = mk.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const meanOf = a => { const v = a.filter(x => x != null); return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null; };

// Streams: stack the values around a middle line, the biggest strand in the middle (like d3's silhouette, inside-out).
function streamStack(rows, keys) {
  const tot = k => sum(rows, r => r[k] || 0), top = [], bot = []; let st = 0, sb = 0;
  for (const k of [...keys].sort((a, b) => tot(b) - tot(a))) { if (st <= sb) { top.push(k); st += tot(k); } else { bot.push(k); sb += tot(k); } }
  const series = [...bot.reverse(), ...top].map(key => ({ key, pts: [] }));
  rows.forEach(r => { let y = -sum(series, s => r[s.key] || 0) / 2; for (const s of series) { const v = r[s.key] || 0; s.pts.push([y, y + v]); y += v; } });
  return series;
}
const streamPath = (s, x, y) => curveBasis(s.pts.map((p, i) => [x(i), y(p[1])])) + curveBasis(s.pts.map((p, i) => [x(i), y(p[0])]).reverse()).replace(/^M/, 'L') + 'Z';
const streamMax = series => Math.max(1, ...series.flatMap(s => s.pts.map(p => Math.max(Math.abs(p[0]), Math.abs(p[1])))));

/* ---- The period of the open Journey tab: its days, and how they group into bars ---- */
function jrPeriod(sc) {
  const tk = keyOf(today()); let start, n, at;
  if (sc === 'week') { at = ui.weekOf; start = mondayOf(at); n = 7; }
  else if (sc === 'month') { const [y, m] = (ui.mk || tk.slice(0, 7)).split('-').map(Number); at = new Date(y, m - 1, 1); start = at; n = new Date(y, m, 0).getDate(); }
  else { at = new Date(ui.year, 0, 1); start = at; n = Math.round((new Date(ui.year, 11, 31) - start) / 864e5) + 1; }
  const keys = Array.from({ length: n }, (_, i) => keyOf(addDays(start, i))), past = keys.filter(k => k <= tk);
  const groups = sc === 'year'
    ? Array.from({ length: 12 }, (_, m) => ({ l: dfmt(new Date(at.getFullYear(), m, 1), { month: 'narrow' }), keys: past.filter(k => +k.slice(5, 7) === m + 1) }))
    : keys.map((k, i) => ({ l: sc === 'week' ? dfmt(parseKey(k), { weekday: 'narrow' }) : (i === 0 || (i + 1) % 5 === 0 ? String(i + 1) : ''), keys: k <= tk ? [k] : [], k }));
  return { sc, at, keys, past, groups, y: at.getFullYear(), mk: keyOf(at).slice(0, 7), mon: mondayOf(at) };
}
// Bars, one per group. vals: a number or null per group.
function jrBars(P, vals, max, col, h = 46, fmtV) {
  const n = vals.length, W = 300, bw = W / n, top = Math.max(max, ...vals.filter(v => v != null), 0.0001);
  const bars = vals.map((v, i) => !v ? `<rect x="${fx(i * bw + bw * .15)}" y="${h - 2}" width="${fx(bw * .7)}" height="2" rx="1" style="fill:var(--surface-2)"/>`
    : `<rect x="${fx(i * bw + bw * .15)}" y="${fx(h - Math.max(2, v / top * (h - 2)))}" width="${fx(bw * .7)}" height="${fx(Math.max(2, v / top * (h - 2)))}" rx="${fx(Math.min(3, bw * .3))}" style="fill:${col}"><title>${esc(P.groups[i].k ? dfmt(parseKey(P.groups[i].k), { day: 'numeric', month: 'short' }) : P.groups[i].l)}: ${esc(fmtV ? fmtV(v) : String(Math.round(v * 10) / 10))}</title></rect>`).join('');
  const labs = P.groups.map((g, i) => g.l ? `<text x="${fx(i * bw + bw / 2)}" y="${h + 9}" text-anchor="middle" class="ch-lab ch-sm">${esc(g.l)}</text>` : '').join('');
  return `<svg class="jr-svg" viewBox="0 0 ${W} ${h + 11}" role="img" aria-label="Bars per ${P.sc === 'year' ? 'month' : 'day'}">${bars}${labs}</svg>`;
}
const jrAvg = (P, f) => P.groups.map(g => meanOf(g.keys.map(k => f(state.days[k] || {}, k))));
const jrSum = (P, f) => P.groups.map(g => g.keys.length ? g.keys.reduce((a, k) => a + (f(state.days[k] || {}, k) || 0), 0) : null);

/* ---- Feelings: a mood stream and the feelings you named most ---- */
function jrFeelings(P) {
  const out = [];
  for (const k of P.past) { const d = state.days[k] || {};
    for (const c of d.checkins || []) for (const w of c.emotions || []) if (EMO[w]) out.push({ k, w, q: EMO[w] });
    for (const e of [...eatsOf(d), ...(d.pauses || [])]) for (const w of e.moods || []) if (EMO[w]) out.push({ k, w, q: EMO[w] }); }
  return out;
}
// One ribbon per mood colour: per day for a week or month, per week for a year.
function jrStream(P, h = 60) {
  const F = jrFeelings(P); if (!F.length) return '';
  let buckets, labs;
  if (P.sc === 'year') { const j1 = keyOf(new Date(P.y, 0, 1)), nW = P.y === today().getFullYear() ? Math.floor(kDiff(j1, keyOf(today())) / 7) + 1 : 53;
    buckets = Array.from({ length: nW }, (_, i) => F.filter(x => Math.min(52, Math.floor(kDiff(j1, x.k) / 7)) === i));
    labs = buckets.map((_, i) => { const d = addDays(parseKey(j1), i * 7), p = addDays(d, -7); return i === 0 || d.getMonth() !== p.getMonth() ? dfmt(d, { month: 'narrow' }) : ''; }); }
  else { buckets = P.keys.map(k => F.filter(x => x.k === k)); labs = P.groups.map(g => g.l); }
  const data = buckets.map(b => Object.fromEntries(QUADS.map(q => [q[0], b.filter(x => x.q === q[0]).length])));
  if (data.length < 2) { data.push(data[0]); labs.push(''); }
  const st = streamStack(data, QUADS.map(q => q[0])), W = 300, mx = streamMax(st), x = lin(0, data.length - 1, 0, W), y = lin(-mx, mx, h - 2, 2);
  const paths = st.map(s => `<path d="${streamPath(s, x, y)}" style="fill:${QUAD[s.key][2]}" opacity=".92"><title>${esc(QUAD[s.key][1])}</title></path>`).join('');
  const lt = labs.map((l, i) => l ? `<text x="${fx(Math.min(W - 6, Math.max(6, x(i))))}" y="${h + 9}" text-anchor="middle" class="ch-lab ch-sm">${esc(l)}</text>` : '').join('');
  return `<svg class="jr-svg" viewBox="0 0 ${W} ${h + 11}" role="img" aria-label="Moods through the ${P.sc}">${paths}${lt}</svg>`;
}
const QUAD_LG = () => `<div class="ylegend ch-legend">${QUADS.map(q => `<span><i style="background:${q[2]}"></i>${esc(q[1].toLowerCase())}</span>`).join('')}</div>`;
function moodStreamCard(P, h = 90) {
  return `<section class="card chart"><h2>🌈 Mood stream <small>${P.sc === 'year' ? 'week by week' : 'day by day'}</small></h2>${jrStream(P, h) || '<p class="muted">Name your feelings a few times and they start to flow here as a river of colour.</p>'}${jrFeelings(P).length ? QUAD_LG() + '<p class="hint">A wider stream means you named more feelings then. All feelings are welcome here.</p>' : ''}</section>`;
}
function jrRanked(P) {
  const F = jrFeelings(P); if (!F.length) return '<p class="muted">No feelings named in this period yet.</p>';
  const qc = Object.fromEntries(QUADS.map(q => [q[0], F.filter(x => x.q === q[0]).length]));
  const split = `<div class="jr-split">${QUADS.map(q => qc[q[0]] ? `<i style="flex:${qc[q[0]]};background:${q[2]}" title="${esc(q[1])}">${qc[q[0]] / F.length >= .12 ? Math.round(qc[q[0]] / F.length * 100) + '%' : ''}</i>` : '').join('')}</div>`;
  const cnt = {}; F.forEach(x => { cnt[x.w] = (cnt[x.w] || 0) + 1; });
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 8), mx = top[0][1];
  return split + `<div class="jr-rank">${top.map(([w, n]) => `<div><span>${esc(emoLabel(w))}</span><i style="width:${Math.max(4, n / mx * 100)}%;background:${emoColor(w)}"></i><small>${n}×</small></div>`).join('')}</div>`;
}
const feelingsCard = P => `<section class="card"><h2>💭 Feelings you named <small>${plural(jrFeelings(P).length, 'time')}</small></h2>${jrRanked(P)}</section>`;

/* ---- Your nights: one bar per night, bedtime to waking, with time awake in the night cut out ---- */
function sleepBandCard(mk) {
  const T = '🌙 Your nights', n = daysInMonth(mk), rows = [];
  for (let i = 1; i <= n; i++) {
    const k = `${mk}-${pad(i)}`, s = (state.days[k] || {}).sleep; if (!s || !s.bed || !s.up) continue;
    let b = toMin(s.bed), u = toMin(s.up); if (b == null || u == null) continue;
    if (b < 720) b += 1440; u += 1440; if (u <= b) u += 1440; // minutes from midnight the evening before
    rows.push({ i, k, b, u, wk: s.wk || 0, aw: s.aw || 0 });
  }
  if (rows.length < 2) return `<section class="card"><h2>${T}</h2><p class="muted">Log bedtime and waking for a few nights and they show up here as bars.</p></section>`;
  const W = 340, rh = 8, top = 18, H = top + n * rh + 8, x = lin(18 * 60, 38 * 60, 26, W - 6);
  const ticks = range(20, 37, 2).map(hh => `<line x1="${fx(x(hh * 60))}" x2="${fx(x(hh * 60))}" y1="${top - 4}" y2="${H - 6}" class="ch-grid"/><text x="${fx(x(hh * 60))}" y="11" class="ch-lab" text-anchor="middle">${pad(hh % 24)}</text>`).join('');
  const days = range(0, n).map(j => (j + 1) % 5 === 0 || j === 0 ? `<text x="2" y="${top + j * rh + rh - 1.5}" class="ch-lab">${j + 1}</text>` : '').join('');
  const bars = rows.map(r => {
    const y = top + (r.i - 1) * rh + 1, mid = (r.b + r.u) / 2, gap = r.wk ? Math.max(r.aw || 15, 10) : 0;
    const seg = (a, z) => z > a ? `<rect x="${fx(x(a))}" y="${y}" width="${fx(x(z) - x(a))}" height="${rh - 2}" rx="3" class="ch-sleep"/>` : '';
    return `<g data-act="goto-day" data-k="${r.k}"><title>${esc(dfmt(parseKey(r.k), { day: 'numeric', month: 'short' }))}: ${hhmm(r.b)} to ${hhmm(r.u)}${r.wk ? ', awake in the night' : ''}</title>${gap ? seg(r.b, mid - gap / 2) + seg(mid + gap / 2, r.u) + `<rect x="${fx(x(mid - gap / 2))}" y="${y + 2}" width="${fx(x(mid + gap / 2) - x(mid - gap / 2))}" height="${rh - 6}" class="ch-awake"/>` : seg(r.b, r.u)}</g>`;
  }).join('');
  const mb = median(rows.map(r => r.b)), mu = median(rows.map(r => r.u));
  const guide = `<line x1="${fx(x(mb))}" x2="${fx(x(mb))}" y1="${top}" y2="${H - 6}" class="ch-mid"/><line x1="${fx(x(mu))}" x2="${fx(x(mu))}" y1="${top}" y2="${H - 6}" class="ch-mid"/>`;
  return `<section class="card chart"><h2>${T}</h2><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bedtime and waking for each night this month">${ticks}${guide}${days}${bars}</svg>
    <p class="hint">Usually in bed around <b>${hhmm(mb)}</b> and up around <b>${hhmm(mu)}</b>. The thin dotted part is time awake in the night. Tap a night to open that day.</p></section>`;
}

/* ---- When you ate: one dot per meal on a 24-hour clock, each day of the month a little further out ---- */
function mealClockCard(mk) {
  const T = '🕰️ When you ate', n = daysInMonth(mk), dots = [], ids = state.settings.meals.map(m => m.id);
  const COL = ['#e3ad2f', '#4fa877', '#e46b5d', '#5b8fd6', '#c785ff', '#ff8c00'];
  const col = id => id === 'extra' ? '#b0207a' : COL[Math.max(0, ids.indexOf(id)) % COL.length];
  for (let i = 1; i <= n; i++) {
    const d = state.days[`${mk}-${pad(i)}`]; if (!d) continue;
    for (const [id, e] of Object.entries(d.meals || {})) { const m = toMin(e.at); if (m != null) dots.push({ i, m, id }); }
    for (const e of d.extra || []) { const m = toMin(e.at); if (m != null) dots.push({ i, m, id: 'extra' }); }
  }
  if (dots.length < 3) return `<section class="card"><h2>${T}</h2><p class="muted">After a few logged meals, this clock shows when you usually eat.</p></section>`;
  const W = 300, c = W / 2, r0 = 34, r1 = 132, a = lin(0, 1440, 0, 2 * Math.PI), r = lin(1, Math.max(2, n), r0 + 6, r1 - 6);
  const pt = (m, rad) => [c + rad * Math.sin(a(m)), c - rad * Math.cos(a(m))];
  const hours = range(0, 24, 3).map(hh => { const [lx, ly] = pt(hh * 60, r1 + 9), [gx, gy] = pt(hh * 60, r0), [hx, hy] = pt(hh * 60, r1); return `<line x1="${fx(gx)}" y1="${fx(gy)}" x2="${fx(hx)}" y2="${fx(hy)}" class="ch-grid"/><text x="${fx(lx)}" y="${fx(ly + 3)}" class="ch-lab" text-anchor="middle">${pad(hh)}</text>`; }).join('');
  const night = arcPath(r0, r1, a(toMin(state.settings.windDown.bed) ?? 1380), a(1440 + 7 * 60));
  const pts = dots.map(o => { const [px, py] = pt(o.m, r(o.i)); return `<circle cx="${fx(px)}" cy="${fx(py)}" r="3.6" fill="${col(o.id)}" opacity=".85"/>`; }).join('');
  const used = [...new Set(dots.map(o => o.id))].sort((p, q) => (p === 'extra') - (q === 'extra') || ids.indexOf(p) - ids.indexOf(q));
  const legend = used.map(id => { const ms = dots.filter(o => o.id === id).map(o => o.m), md = id === 'extra' ? null : mealDef(id);
    return `<span><i style="background:${col(id)}"></i>${esc(id === 'extra' ? 'In between' : md ? md.name : id)} <small>~${hhmm(median(ms))}</small></span>`; }).join('');
  return `<section class="card chart"><h2>${T}</h2><svg viewBox="-12 -12 ${W + 24} ${W + 24}" class="ch-round" role="img" aria-label="Meal times this month on a 24-hour clock">
    <path d="${night}" transform="translate(${c},${c})" class="ch-night"/><circle cx="${c}" cy="${c}" r="${r1}" class="ch-ring"/><circle cx="${c}" cy="${c}" r="${r0}" class="ch-ring"/>${hours}${pts}
    <text x="${c}" y="${c - 2}" class="ch-lab" text-anchor="middle">day 1</text><text x="${c}" y="${c + 9}" class="ch-lab" text-anchor="middle">inside</text></svg>
    <div class="ylegend ch-legend">${legend}</div><p class="hint">Midnight is at the top. Each day of the month sits a little further out, so a clear stripe means a steady time.</p></section>`;
}

/* ---- Blocks: the month as a calendar, or the year as week columns; for moving, sleep, mood, meals or crafting ---- */
const YB = [['move', '🏃 Moving'], ['sleep', '😴 Sleep'], ['mood', '💭 Mood'], ['meals', '🍽️ Meals'], ['craft', '🧶 Crafting'], ['overall', '✨ Everything']];
const ybLens = fixed => fixed || (YB.some(x => x[0] === ui.yb) ? ui.yb : 'move');
const ybChips = (L, fixed) => fixed ? '' : `<div class="chips yb-chips">${YB.filter(x => x[0] !== 'craft' || cb).map(([id, l]) => `<button class="chip ${id === L ? 'on' : ''}" data-act="yb" data-v="${id}">${l}</button>`).join('')}</div>`;
const moveCol = mn => mn ? `color-mix(in srgb, #11616b ${Math.round(25 + 75 * Math.min(1, mn / 90))}%, #bfe6e3)` : '#bfe6e3';
const blockColor = (k, L) => { if (L !== 'move') return cellColor(k, L); const mv = (state.days[k] || {}).moves || []; return mv.length ? moveCol(mv.reduce((a, x) => a + (x.mins || 0), 0)) : null; };
function ybLegend(L) {
  const mix = (c, p) => `color-mix(in srgb, ${c} ${p}%, var(--surface-2))`;
  const lg = { move: [['#bfe6e3', 'a little'], [moveCol(45), '45 min'], ['#11616b', '90 min or more']], sleep: [[mix('var(--calm)', 25), 'short night'], ['var(--calm)', '8 hours or more']], mood: QUADS.map(q => [q[2], q[1].toLowerCase()]),
    meals: [[mix('var(--accent)', 40), 'some meals'], ['var(--accent)', 'all your meals']], craft: [['#b8466e', 'crafted (project colour)'], [mix('#b8466e', 20), 'rest day']], overall: [[mix('var(--accent)', 30), 'a few kind things'], ['var(--accent)', 'lots of kind things']] }[L];
  return `<div class="ylegend ch-legend">${lg.map(([c, l]) => `<span><i style="background:${c}"></i>${esc(l)}</span>`).join('')}<span><i style="background:var(--surface-2)"></i>nothing logged</span></div>`;
}
function monthBlocksCard(mk, fixed) {
  const L = ybLens(fixed), [y, m] = mk.split('-').map(Number), n = new Date(y, m, 0).getDate(), off = (new Date(y, m - 1, 1).getDay() + 6) % 7, tk = keyOf(today());
  let cells = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<span class="mb-h">${d}</span>`).join('') + '<span></span>'.repeat(off), days = 0;
  for (let i = 1; i <= n; i++) { const k = `${mk}-${pad(i)}`, fill = k <= tk ? blockColor(k, L) : null;
    if (fill) days++;
    cells += `<button class="mb-c ${k === tk ? 'today' : ''}" ${fill ? `style="background:${fill}"` : ''} ${k > tk ? 'disabled' : `data-act="goto-day" data-k="${k}"`} aria-label="${esc(dfmt(parseKey(k), { day: 'numeric', month: 'long' }))}"><small>${i}</small></button>`; }
  return `<section class="card"><h2>🟩 ${fixed ? 'Your month in blocks' : 'Your month, day by day'} <small>${days ? plural(days, 'day') : ''}</small></h2>${ybChips(L, fixed)}<div class="mb-grid">${cells}</div>${ybLegend(L)}<p class="hint">Same colours as the year view. Tap a day to open it.</p></section>`;
}
function yearBlocksCard(y, fixed) {
  const L = ybLens(fixed), T = fixed ? '🟩 Your year in blocks' : '🟩 Your year, week by week';
  const jan1 = new Date(y, 0, 1), off = (jan1.getDay() + 6) % 7, tk = keyOf(today()), n = Math.round((new Date(y, 11, 31) - jan1) / 864e5) + 1;
  const cs = 6, g = 0.6, X0 = 9, Y0 = 9, W = X0 + 53 * (cs + g) + 2, H = Y0 + 7 * (cs + g) + 4;
  const MN = range(0, 12).map(m => dfmt(new Date(y, m, 1), { month: 'short' }));
  let cells = '', days = 0, mins = 0; const sl = [], moods = {}, perM = Array(12).fill(0);
  for (let i = 0; i < n; i++) {
    const dt = addDays(jan1, i), k = keyOf(dt); if (k > tk) break;
    const d = state.days[k] || {}, w = Math.floor((i + off) / 7), dw = (i + off) % 7, fill = blockColor(k, L); let tip = '';
    if (fill) { days++; perM[dt.getMonth()]++; }
    if (L === 'move' && (d.moves || []).length) { const m = d.moves.reduce((a, x) => a + (x.mins || 0), 0); mins += m; tip = m ? m + ' min' : 'moved'; }
    if (L === 'sleep' && d.sleep && d.sleep.h) { sl.push(d.sleep.h); tip = fmtH(d.sleep.h); }
    if (L === 'mood') { const q = dayMood(d, k); if (q) { moods[q] = (moods[q] || 0) + 1; tip = QUAD[q][1].toLowerCase(); } }
    cells += `<rect x="${fx(X0 + w * (cs + g))}" y="${fx(Y0 + dw * (cs + g))}" width="${cs}" height="${cs}" rx="1.4" style="fill:${fill || 'var(--surface-2)'}" data-act="goto-day" data-k="${k}"><title>${dt.getDate()} ${esc(MN[dt.getMonth()])}${tip ? ': ' + esc(tip) : ''}</title></rect>`;
  }
  const months = range(0, 12).map(m => { const w = Math.floor((kDiff(keyOf(jan1), keyOf(new Date(y, m, 1))) + off) / 7); return `<text x="${fx(X0 + w * (cs + g))}" y="6.5" class="ch-lab ch-sm">${esc(dfmt(new Date(y, m, 1), { month: 'narrow' }))}</text>`; }).join('');
  const wd = ['M', '', 'W', '', 'F', '', 'S'].map((l, i) => l ? `<text x="0" y="${fx(Y0 + i * (cs + g) + cs - .5)}" class="ch-lab ch-sm">${l}</text>` : '').join('');
  const bm = dfmt(new Date(y, perM.indexOf(Math.max(...perM)), 1), { month: 'long' }), topMood = Object.entries(moods).sort((a, b) => b[1] - a[1])[0];
  const line = !days ? 'Nothing logged for this yet. Squares fill in as you go.' : {
    move: `You moved on <b>${days}</b> days${mins ? `, about <b>${fmt(Math.round(mins / 60))}</b> hours in total` : ''}. ${bm} had the most moving days. Rest days count too.`,
    sleep: `<b>${days}</b> nights logged${sl.length ? `, about <b>${fmtH(Math.round(avg(sl) * 2) / 2)}</b> on an average night` : ''}.`,
    mood: `Feelings named on <b>${days}</b> days.${topMood ? ` The colour you saw most: ${esc(QUAD[topMood[0]][1].toLowerCase())}.` : ''}`,
    meals: `Meals looked after on <b>${days}</b> days.`, craft: `Crafting or a rest day on <b>${days}</b> days. ${bm} was your craftiest month.`, overall: `Something kind logged on <b>${days}</b> days.`,
  }[L];
  return `<section class="card chart"><h2>${T}</h2>${ybChips(L, fixed)}<svg class="yb-svg" viewBox="0 0 ${fx(W)} ${fx(H)}" role="img" aria-label="${esc(YB.find(x => x[0] === L)[1])} in ${y}">${months}${wd}${cells}</svg>
    ${ybLegend(L)}<p class="hint">${line} Tap a square to open that day.</p></section>`;
}

/* ---- Cycle: one row per cycle, and which cycle days tend to be harder ---- */
function cycleRowsCard(y) {
  if (!cycleActive()) return '';
  const ci = cyInfo(), tk = keyOf(today()), rows = [];
  ci.starts.forEach((s, i) => { const next = ci.starts[i + 1], end = next ? keyOf(addDays(parseKey(next), -1)) : tk;
    if (s.slice(0, 4) !== String(y) && end.slice(0, 4) !== String(y)) return;
    const len = kDiff(s, end) + 1; if (len > 90) return;
    rows.push({ s, len, open: !next, P: bleedLen(s) }); });
  if (!rows.length) return `<section class="card"><h2>🩸 Your cycles in ${y}</h2><p class="muted">Mark bleeding days and your cycles show up here, one row each.</p></section>`;
  const max = Math.max(35, ...rows.map(r => r.len)), cs = 7, g = 1.4, X0 = 34, RH = cs + 4, W = X0 + max * (cs + g) + 26, H = rows.length * RH + 12;
  const bleed = ['', '#f3a6c4', '#e64980', '#a61e4d'];
  let svg = '';
  rows.forEach((r, i) => { const yy = i * RH;
    svg += `<text x="0" y="${yy + cs}" class="ch-lab ch-sm">${esc(dfmt(parseKey(r.s), { day: 'numeric', month: 'short' }))}</text>`;
    for (let n = 1; n <= r.len; n++) { const k = keyOf(addDays(parseKey(r.s), n - 1)), p = (state.days[k] || {}).period || 0, ph = phaseOf(n, r.open ? Math.max(ci.L, n) : r.len, r.P);
      svg += `<rect x="${fx(X0 + (n - 1) * (cs + g))}" y="${yy}" width="${cs}" height="${cs}" rx="1.5" style="fill:${p ? bleed[p] : PH[ph].c};opacity:${p ? 1 : .5}" data-act="goto-day" data-k="${k}"><title>${esc(dfmt(parseKey(k), { day: 'numeric', month: 'short' }))}: day ${n}${p ? ', ' + esc(PERIOD[p].toLowerCase()) : ''}</title></rect>`; }
    svg += `<text x="${fx(X0 + r.len * (cs + g) + 3)}" y="${yy + cs}" class="ch-lab ch-sm" style="font-weight:700;fill:currentColor">${r.open ? '…' + r.len : r.len + 'd'}${r.len > 35 && !r.open ? ' ⚠️' : ''}</text>`; });
  svg += [1, 14, 28].map(n => `<text x="${fx(X0 + (n - 1) * (cs + g) + cs / 2)}" y="${H - 1}" text-anchor="middle" class="ch-lab ch-sm">day ${n}</text>`).join('');
  const done = rows.filter(r => !r.open).map(r => r.len), avgL = done.length ? Math.round(avg(done)) : null;
  return `<section class="card chart"><h2>🩸 Your cycles in ${y} <small>${plural(rows.length, 'cycle')}${avgL ? ` · about ${avgL} days` : ''}</small></h2><svg viewBox="0 0 ${fx(W)} ${H}" role="img" aria-label="Cycles in ${y}, one row per cycle">${svg}</svg>
    <div class="ylegend ch-legend">${PHASES.map(p => `<span><i style="background:${p.c};opacity:${p.id === 'men' ? 1 : .5}"></i>${esc(p.name)}</span>`).join('')}<span><i style="background:#a61e4d"></i>heavy</span></div>
    <p class="hint">One row per cycle, lined up on day 1. Darker red is heavier bleeding. Phases are an estimate. Tap a square to open that day.</p></section>`;
}
const CY_HEAT = ['fog', 'dizzy', 'sleepH', 'low', 'tense', 'crave'];
function cycleHeatCard(y) {
  if (!cycleActive()) return '';
  const ci = cyInfo(), ds = cyDays().filter(x => x.k.slice(0, 4) === String(y)), N = Math.min(35, Math.max(28, ci.L + 2)), T = '🌡️ Your body across the cycle';
  const empty = `<section class="card"><h2>${T}</h2><p class="muted">After a cycle or two with body notes, this shows which cycle days tend to be harder for you.</p></section>`;
  if (ds.length < 20) return empty;
  const ms = CY_HEAT.map(id => CY_METRICS.find(m => m.id === id)).filter(Boolean), val = (m, x) => m.v(x.d, hasData(x.d), x.k);
  const X0 = 64, cs = (300 - X0) / N, RH = 15; let svg = '', rowsShown = 0;
  for (const m of ms) {
    const all = ds.map(x => val(m, x)).filter(v => v != null); if (all.length < 10) continue;
    const mu = avg(all), sd = Math.sqrt(all.reduce((a, b) => a + (b - mu) ** 2, 0) / all.length); if (!sd) continue;
    const yy = 12 + rowsShown * RH;
    svg += `<text x="0" y="${yy + RH / 2 + 2}" class="ch-lab ch-sm">${esc(m.l)}</text>`;
    for (let n = 1; n <= N; n++) { const vs = ds.filter(x => x.n === n).map(x => val(m, x)).filter(v => v != null);
      let fill = 'var(--surface-2)', tip = 'not enough notes';
      if (vs.length >= 2) { const a = avg(vs), z = Math.max(-1, Math.min(1, (a - mu) / sd * m.worse));
        fill = Math.abs(z) < .15 ? 'color-mix(in srgb, var(--surface-2) 70%, #fff)' : z > 0 ? `color-mix(in srgb, #c2255c ${Math.round(25 + 75 * z)}%, var(--surface-2))` : `color-mix(in srgb, #2f9e6f ${Math.round(25 - 75 * z)}%, var(--surface-2))`;
        tip = `${m.f(a)} (usual ${m.f(mu)})`; }
      svg += `<rect x="${fx(X0 + (n - 1) * cs)}" y="${yy}" width="${fx(cs - .8)}" height="${RH - 2}" rx="1.5" style="fill:${fill}"><title>${esc(m.l)}, cycle day ${n}: ${esc(tip)}</title></rect>`; }
    rowsShown++;
  }
  if (!rowsShown) return empty;
  let band = ''; for (let n = 1; n <= N; n++) band += `<rect x="${fx(X0 + (n - 1) * cs)}" y="2" width="${fx(cs - .8)}" height="6" rx="1.5" style="fill:${PH[phaseOf(n, Math.max(ci.L, n), ci.P)].c}"/>`;
  const H = 12 + rowsShown * RH + 12, ticks = [1, 7, 14, 21, 28].filter(n => n <= N).map(n => `<text x="${fx(X0 + (n - .5) * cs)}" y="${H - 2}" text-anchor="middle" class="ch-lab ch-sm">${n}</text>`).join('');
  return `<section class="card chart"><h2>${T} <small>${y}</small></h2><svg viewBox="0 0 300 ${H}" role="img" aria-label="Symptoms by cycle day">${band}${svg}${ticks}</svg>
    <div class="ylegend ch-legend"><span><i style="background:#2f9e6f"></i>better than usual</span><span><i style="background:color-mix(in srgb, var(--surface-2) 70%, #fff);border:1px solid var(--border)"></i>usual</span><span><i style="background:#c2255c"></i>worse than usual</span></div>
    <p class="hint">Columns are cycle days, the coloured band on top shows the phases. Each square compares that cycle day with your usual for the whole year. Hover or long-press a square for the numbers. Patterns, not a diagnosis.</p></section>`;
}
// Small strip of cycle days for a week or month: bleeding in red, phases in their colours.
function cyStrip(P) {
  const ks = P.keys, W = 300, bw = W / ks.length, tk = keyOf(today());
  return `<svg class="jr-svg" viewBox="0 0 ${W} 22" role="img" aria-label="Cycle days">${ks.map((k, i) => { const p = (state.days[k] || {}).period || 0, ci = k <= tk ? cyInfo(k) : null;
    const c = p ? ['', '#f3a6c4', '#e64980', '#a61e4d'][p] : ci && ci.n ? PH[ci.phase].c : 'var(--surface-2)';
    return `<rect x="${fx(i * bw)}" y="2" width="${fx(Math.max(.6, bw - (bw > 4 ? 1 : 0)))}" height="16" rx="${bw > 4 ? 2 : 0}" style="fill:${c};opacity:${p ? 1 : ci && ci.n ? .55 : 1}"/>`; }).join('')}</svg>`;
}

/* ---- Crafting flow: week by week, one strand per kind of craft ---- */
function craftStreamCard(y) {
  if (!cb || !cb.days) return '';
  const T = `🌈 Your crafting flow in ${y}`, j1 = keyOf(new Date(y, 0, 1)), weeks = 53, per = Array.from({ length: weeks }, () => ({})), disc = {};
  for (const [k, e] of Object.entries(cb.days)) { if (k.slice(0, 4) !== String(y)) continue;
    const w = Math.min(weeks - 1, Math.floor(kDiff(j1, k) / 7));
    for (const id of e.projects || []) { const p = cbProject(id); if (!p) continue; const di = cbDisc(p.disciplineId) || { id: 'other', name: 'Other', emoji: '✨', color: '#8a7f86' };
      disc[di.id] = di; per[w][di.id] = (per[w][di.id] || 0) + 1; } }
  const keys = Object.keys(disc);
  if (!keys.length) return `<section class="card"><h2>${T}</h2><p class="muted">Tick off crafting in Craft and your year turns into a stream of colour here.</p></section>`;
  const last = keyOf(today()).slice(0, 4) === String(y) ? Math.floor(kDiff(j1, keyOf(today())) / 7) : weeks - 1;
  const data = per.slice(0, Math.max(2, last + 1)), st = streamStack(data, keys);
  const W = 300, H = 130, x = lin(0, weeks - 1, 2, W - 2), mx = Math.max(streamMax(st), 1.5), yS = lin(-mx, mx, H - 14, 4);
  const col = k => /^#[0-9a-f]{6}$/i.test(disc[k].color || '') ? disc[k].color : '#b8466e';
  const paths = st.map(s => `<path d="${streamPath(s, x, yS)}" style="fill:${col(s.key)}" opacity=".92" stroke="var(--surface)" stroke-width=".6"><title>${esc(disc[s.key].name)}</title></path>`).join('');
  const months = range(0, 12).map(m => `<text x="${fx(x(kDiff(j1, keyOf(new Date(y, m, 1))) / 7) + 2)}" y="${H - 2}" class="ch-lab ch-sm">${esc(dfmt(new Date(y, m, 1), { month: 'narrow' }))}</text>`).join('');
  const tot = keys.map(k => [k, per.reduce((s, o) => s + (o[k] || 0), 0)]).sort((a, b) => b[1] - a[1]);
  return `<section class="card chart"><h2>${T} <small>week by week</small></h2><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Crafting per week by kind of craft">${paths}${months}</svg>
    <div class="ylegend ch-legend">${tot.map(([k, n]) => `<span><i style="background:${col(k)}"></i>${esc((disc[k].emoji ? disc[k].emoji + ' ' : '') + disc[k].name)} <small>${n}</small></span>`).join('')}</div>
    <p class="hint">The wider the stream, the more you crafted that week. Each strand is one kind of craft, numbers are crafting days.</p></section>`;
}

/* ---- Subjects: a card per subject with a small graph for the open tab's period; tap for all its graphs ---- */
const sleepH = d => d.sleep && d.sleep.h ? d.sleep.h : null;
const fogOf = d => { const g = d.gp || {}, m = Math.max(g.fogAM || 0, g.fogPM || 0); return m || null; };
const mealsFrac = d => { const ms = state.settings.meals.filter(m => m.on); if (!hasData(d) || !ms.length) return null; return ms.filter(m => d.meals && d.meals[m.id]).length / ms.length; };
const moveMins = d => (d.moves || []).length ? Math.max(5, (d.moves || []).reduce((a, m) => a + (m.mins || 0), 0)) : 0;
const craftedOn = (d, k) => ((cbDay(k) || {}).projects || []).length ? 1 : 0;
const momentsN = d => (d.pauses || []).length + (d.resets || []).length;
const jrSubjects = () => [
  ['sleep', '😴', 'Sleep & body'], ...(cycleActive() ? [['cycle', '🩸', 'Cycle']] : []), ['food', '🍽️', 'Food'], ['feel', '💭', 'Feelings'],
  ['move', '🏃', 'Move'], ...(cb && cb.days && partOn('craft') ? [['craft', '🎨', 'Craft']] : []), ['moments', '✨', 'Moments'],
];
const JR = {
  sleep: {
    sum: P => { const h = meanOf(P.past.map(k => sleepH(state.days[k] || {}))), f = meanOf(P.past.map(k => fogOf(state.days[k] || {})));
      return [h ? `${fmtH(Math.round(h * 2) / 2)} a night` : 'no nights logged', f ? `brain fog ${f.toFixed(1)}` : ''].filter(Boolean).join(' · '); },
    mini: P => jrBars(P, jrAvg(P, sleepH), 9, 'var(--calm)', 40, v => fmtH(Math.round(v * 2) / 2)),
    page: P => `<section class="card chart"><h2>😴 Sleep <small>hours a night</small></h2>${jrBars(P, jrAvg(P, sleepH), 9, 'var(--calm)', 70, v => fmtH(Math.round(v * 2) / 2))}</section>`
      + `<section class="card chart"><h2>🌫️ Brain fog <small>1 to 5, lower is clearer</small></h2>${jrBars(P, jrAvg(P, fogOf), 5, '#8a7f86', 50, v => v.toFixed(1))}</section>`
      + `<section class="card chart"><h2>💫 Dizzy standing up <small>0 to 3</small></h2>${jrBars(P, jrAvg(P, d => d.gp && d.gp.dizzy != null ? d.gp.dizzy : null), 3, '#5b8fd6', 40, v => v.toFixed(1))}</section>`
      + (P.sc === 'month' ? sleepBandCard(P.mk) + monthBlocksCard(P.mk, 'sleep') : P.sc === 'year' ? yearBlocksCard(P.y, 'sleep') : ''),
  },
  cycle: {
    sum: P => { if (P.sc === 'week') { const ci = cyInfo(P.past[P.past.length - 1] || keyOf(P.at)); return ci.n ? `day ${ci.n} · ${PH[ci.phase].name.toLowerCase()}` : 'tap on bleeding days'; }
      const ci = cyInfo(), n = ci.starts.filter(s => P.keys[0] <= s && s <= P.keys[P.keys.length - 1]).length; return n ? `${plural(n, 'period')} started · cycle about ${ci.L} days` : 'no period started in this time'; },
    mini: P => cyStrip(P),
    page: P => P.sc === 'month' ? (cycleMonthCard(P.mk) || `<section class="card chart"><h2>🩸 Cycle this month</h2>${cyStrip(P)}</section>`) : P.sc === 'year' ? cycleRowsCard(P.y) + cycleHeatCard(P.y) : `<section class="card chart"><h2>🩸 Cycle this week</h2>${cyStrip(P)}</section>`,
  },
  food: {
    sum: P => { const v = meanOf(P.past.map(k => mealsFrac(state.days[k] || {}))); return v != null ? `${Math.round(v * 100)}% of your meals and snacks` : 'no meals logged'; },
    mini: P => jrBars(P, jrAvg(P, mealsFrac), 1, 'var(--accent)', 40, v => Math.round(v * 100) + '%'),
    page: P => `<section class="card chart"><h2>🍽️ Regular meals <small>share of your meals and snacks</small></h2>${jrBars(P, jrAvg(P, mealsFrac), 1, 'var(--accent)', 60, v => Math.round(v * 100) + '%')}</section>`
      + (P.sc === 'month' ? mealClockCard(P.mk) + monthBlocksCard(P.mk, 'meals') : P.sc === 'year' ? yearBlocksCard(P.y, 'meals') : ''),
  },
  feel: {
    sum: P => { const F = jrFeelings(P); if (!F.length) return 'no feelings named yet'; const c = {}; F.forEach(x => { c[x.w] = (c[x.w] || 0) + 1; }); return 'mostly ' + Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => emoLabel(x[0])).join(', ') + ` · ${F.length} named`; },
    mini: P => jrStream(P, 34),
    page: P => moodStreamCard(P) + feelingsCard(P) + (P.sc === 'month' ? monthBlocksCard(P.mk, 'mood') : P.sc === 'year' ? yearBlocksCard(P.y, 'mood') : ''),
  },
  move: {
    sum: P => { const ds = P.past.filter(k => ((state.days[k] || {}).moves || []).length), m = P.past.reduce((a, k) => a + ((state.days[k] || {}).moves || []).reduce((b, x) => b + (x.mins || 0), 0), 0); return ds.length ? `${plural(ds.length, 'day')} moving${m ? ` · ${m >= 120 ? fmt(Math.round(m / 60)) + ' hours' : m + ' min'}` : ''}` : 'nothing logged yet'; },
    mini: P => jrBars(P, jrSum(P, moveMins), 60, '#2f8f9d', 40, v => Math.round(v) + ' min'),
    page: P => `<section class="card chart"><h2>🏃 Minutes moving</h2>${jrBars(P, jrSum(P, moveMins), 60, '#2f8f9d', 60, v => Math.round(v) + ' min')}</section>`
      + (P.sc === 'month' ? monthBlocksCard(P.mk, 'move') : P.sc === 'year' ? yearBlocksCard(P.y, 'move') : '') + '<button class="btn block" data-act="nav" data-view="move">Small steps, bingo and weight</button>',
  },
  craft: {
    sum: P => { const n = P.past.filter(k => craftedOn({}, k)).length; return n ? `${plural(n, 'day')} crafting` : 'no crafting yet'; },
    mini: P => jrBars(P, jrSum(P, craftedOn), 1, '#b8466e', 40, v => plural(Math.round(v), 'day')),
    page: P => `<section class="card chart"><h2>🎨 Days crafting</h2>${jrBars(P, jrSum(P, craftedOn), 1, '#b8466e', 60, v => plural(Math.round(v), 'day'))}</section>`
      + (P.sc === 'month' ? monthBlocksCard(P.mk, 'craft') : P.sc === 'year' ? craftStreamCard(P.y) + yearBlocksCard(P.y, 'craft') : '') + '<button class="btn block" data-act="go-craft">Open Craft</button>',
  },
  moments: {
    sum: P => { const p = P.past.reduce((a, k) => a + ((state.days[k] || {}).pauses || []).length, 0), r = P.past.reduce((a, k) => a + ((state.days[k] || {}).resets || []).length, 0); return [p ? plural(p, 'pause') : '', r ? plural(r, 'kind reset') : ''].filter(Boolean).join(' · ') || 'no pauses or resets'; },
    mini: P => jrBars(P, jrSum(P, momentsN), 2, '#5b8fd6', 34, v => String(Math.round(v))),
    page: P => `<section class="card chart"><h2>🌊 Pauses and kind resets</h2>${jrBars(P, jrSum(P, momentsN), 2, '#5b8fd6', 50, v => String(Math.round(v)))}</section>` + urgeWavesCard(P.past).replace('these two weeks', P.sc === 'year' ? 'this year' : 'this ' + P.sc),
  },
};
// The subject cards at the top of a tab.
function subjectCards(sc) {
  const P = jrPeriod(sc);
  return `<h3 class="jr-sub">By subject</h3>` + jrSubjects().map(([id, ic, name]) => { const g = JR[id].mini(P);
    return `<button class="card jr-subj" data-act="jr-subj" data-v="${id}"><span class="jr-st"><span class="jr-ic" aria-hidden="true">${ic}</span><span class="jr-tt"><b>${esc(name)}</b><small>${esc(JR[id].sum(P))}</small></span><span class="jr-ar" aria-hidden="true">›</span></span>${g ? `<span class="jr-g">${g}</span>` : ''}</button>`; }).join('');
}
// One subject's page, for the open tab's period. Returns '' when the subject is not available.
function subjectPage(sc) {
  const s = jrSubjects().find(x => x[0] === ui.jrSubj); if (!s) { ui.jrSubj = null; return ''; }
  const P = jrPeriod(sc);
  return `<div class="jr-subhead"><button class="navbtn" data-act="jr-subj" data-v="" aria-label="Back to all subjects">‹</button><span aria-hidden="true">${s[1]}</span><b>${esc(s[2])}</b><small>${esc(JR[s[0]].sum(P))}</small></div>${JR[s[0]].page(P)}`;
}
