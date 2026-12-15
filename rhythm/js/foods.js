// ---- The full food database (NEVO and USDA, shared with the calorie tracker, see js/fooddb.js) ----
// Values there are kcal per 100 g, or per 100 ml for liquids (NEVO's per-100-g value times a typical density).
let xdbList = null;
function xdb() {
  if (xdbList) return xdbList;
  const por = s => (s ? s.split('|').map(x => { const i = x.lastIndexOf(':'); return [x.slice(0, i), Number(x.slice(i + 1))]; }).filter(q => q[0] && q[1] > 0) : []);
  xdbList = [
    ...XDB_NEVO.map(([code, name, nl, syn, c, kcal, p, dens]) => ({ id: 'n' + code, nl: nl || '', syn: syn || '', name, c, k: dens ? kcal * dens : kcal, ml: !!dens, por: por(p) })),
    ...XDB_USDA.map(([fdc, name, c, kcal, ml, p]) => ({ id: 'u' + fdc, nl: '', syn: '', name, c, k: kcal, ml: ml === 1, por: por(p), us: true })),
  ];
  xdbList.forEach((x, i) => { x.i = i; x.lo = x.name.toLowerCase(); x.tn = x.lo.split(/[^a-z0-9à-ÿ']+/).filter(Boolean); x.to = (x.nl + ' ' + x.syn).toLowerCase().split(/[^a-z0-9à-ÿ']+/).filter(Boolean); });
  return xdbList;
}
const xUnit = x => (x.ml ? 'ml' : 'g');
const xKcal = (x, g) => Math.round((x.k * g) / 100);
const xPor = x => x.por[0] || [`100 ${xUnit(x)}`, 100];
// "1 slice (≈35 g)" already says the amount; "1 medium bagel" gets it added.
const xPorLabel = (x, l, g) => (/\d\s*(g|ml)\b/.test(l) ? l : `${l} (${g} ${xUnit(x)})`);
function xdbSearch(q, limit) {
  q = String(q || '').toLowerCase().trim(); if (q.length < 2) return [];
  const words = q.split(/\s+/), pre = (t, w) => t.some(x => x.startsWith(w)), out = [];
  for (const x of xdb()) {
    const nl = x.nl.toLowerCase(), whole = t => t === q || (t.startsWith(q) && /^[\s,(]/.test(t.slice(q.length)));
    const sc = whole(x.lo) || whole(nl) ? 0 : x.lo.startsWith(q) || nl.startsWith(q) ? .5 : words.every(w => pre(x.tn, w)) ? 1 : words.every(w => pre(x.tn, w) || pre(x.to, w)) ? 2 : (x.lo + ' ' + x.nl + ' ' + x.syn).toLowerCase().includes(q) ? 3 : -1;
    if (sc >= 0) out.push([sc, x]);
  }
  return out.sort((a, b) => a[0] - b[0] || a[1].name.length - b[1].name.length).slice(0, limit || 10).map(y => y[1]);
}
const xSub = x => `${x.us ? '' : 'NL · '}${x.nl && x.nl.toLowerCase() !== x.lo ? x.nl + ' · ' : ''}${XDB_CATS[x.c][2]}`;
// Choosing how much: the food's usual portions, or your own grams / ml.
function xdbPicker(x) {
  const showK = state.settings.showCalories, u = xUnit(x);
  return `<div class="xpick"><div class="xp-h"><span><b>${esc(x.name)}</b><small>${esc(xSub(x))}${showK ? ` · ${fmt(Math.round(x.k))} kcal per 100 ${u}` : ''}</small></span><button type="button" class="linkbtn" data-act="xdb-back">‹ Back</button></div>
    <div class="xp-por">${[...x.por, ...(x.por.some(p => p[1] === 100) ? [] : [[`100 ${u}`, 100]])].map(([l, g]) => `<button type="button" class="chip" data-act="xdb-add" data-i="${x.i}" data-g="${g}" data-l="${esc(xPorLabel(x, l, g))}">${esc(xPorLabel(x, l, g))}${showK ? ` <small>${fmt(xKcal(x, g))} kcal</small>` : ''}</button>`).join('')}</div>
    <div class="xp-g"><input class="input" id="xdb-g" inputmode="decimal" placeholder="Or type the amount" aria-label="Amount in ${u}"><span>${u}</span><button type="button" class="btn sm primary" data-act="xdb-grams" data-i="${x.i}">Add</button></div></div>`;
}
function xdbAdd(i, g, label) {
  const x = xdb()[i]; g = Number(String(g).replace(',', '.')); if (!x || !(g > 0) || g > 5000) return false;
  addItem(x.name, xKcal(x, g), 1, label || `${Math.round(g)} ${xUnit(x)}`); ui.xPick = null; return true;
}

// ---- Food module: the day's meals, your foods and the database ----
function renderFood() {
  const k = keyOf(ui.date), d = state.days[k] || {}, S = state.settings, isT = k === keyOf(today()), tab = ['day', 'mine', 'find'].includes(ui.fdTab) ? ui.fdTab : 'day';
  let h = `<div class="fd-tabs" role="tablist">${[['day', '🍽️', 'Day'], ['mine', '⭐', 'My foods'], ['find', '🔍', 'Find']].map(([id, e, l]) => `<button class="fd-tab ${tab === id ? 'on' : ''}" role="tab" aria-selected="${tab === id}" data-act="fd-tab" data-v="${id}"><span aria-hidden="true">${e}</span> ${l}</button>`).join('')}</div>`;
  if (tab === 'day') return h + foodTimeline(k, d, isT);
  if (tab === 'mine') return h + foodMine();
  return h + foodFind();
}
// The day as a timeline: meals and in-between moments in time order, with a "now" line today.
function foodTimeline(k, d, isT) {
  const S = state.settings, meals = activeMeals(d).filter(m => m.on), all = eatsOf(d), kc = kcalOf(d), nItems = all.reduce((a, e) => a + e.items.reduce((x, i) => x + (i.n || 1), 0), 0);
  let h = `<div class="periodbar"><button class="navbtn" data-act="day-prev" aria-label="Previous day">‹</button><div class="period-label"><strong>🍽️ Food</strong><small>${esc(isT ? 'today' : dfmt(ui.date, { weekday: 'long', day: 'numeric', month: 'long' }))}</small></div><button class="navbtn" data-act="day-next" aria-label="Next day" ${isT ? 'disabled' : ''}>›</button></div>`;
  const rows = [];
  meals.forEach((m, i) => { const e = d.meals && d.meals[m.id], plan = isT ? usualTime(m.id) : m.time; rows.push({ e, ico: m.ico, name: m.name, t: toMin(e && e.at) ?? toMin(plan) ?? 0, at: e && e.at, plan, act: `data-act="log" data-slot="${m.id}"`, ord: i }); });
  (d.extra || []).forEach((e, i) => rows.push({ e, ico: '🍪', name: 'In between', t: toMin(e.at) ?? 24 * 60, at: e.at, act: `data-act="extra-edit" data-id="${esc(e.id)}"`, ord: 100 + i }));
  rows.sort((a, b) => a.t - b.t || a.ord - b.ord);
  const foods = e => e.items.length ? `<ul class="tl-foods">${e.items.map(i => `<li><span>${esc(itemLabel(i))}${i.p ? ` <small>${esc(i.p)}</small>` : ''}</span>${S.showCalories && i.kcal ? `<em>${fmt(itemKcal(i))}</em>` : ''}</li>`).join('')}</ul>` : '<p class="tl-none">ticked off, no foods added</p>';
  const now = isT ? toMin(nowHM()) : null; let nowDone = now == null;
  const nowLine = () => `<li class="tl-now" aria-label="Now"><span class="tl-dot"></span><b>now ${nowHM()}</b><i></i></li>`;
  h += '<section class="card fd-day"><ol class="tl">';
  for (const r of rows) {
    if (!nowDone && r.t > now) { h += nowLine(); nowDone = true; }
    h += `<li class="tl-it ${r.e ? 'on' : 'todo'}"><span class="tl-dot"></span><div class="tl-b"><div class="tl-h"><span>${r.ico} <b>${esc(r.name)}</b>${r.at ? ` · <b>${esc(r.at)}</b>` : ''}</span><button class="btn sm ${r.e ? '' : 'primary'}" ${r.act}>${r.e ? 'Edit' : '＋ Add'}</button></div>${r.e ? foods(r.e) : `<p class="tl-none">around ${esc(r.plan)}</p>`}</div></li>`;
  }
  if (!nowDone) h += nowLine();
  h += '</ol>';
  h += `<div class="fd-tot"><span><b>${all.length}</b> ${all.length === 1 ? 'moment' : 'moments'} · <b>${nItems}</b> foods${S.showCalories && kc ? ` · <b>≈ ${fmt(kc)}</b> kcal` : ''}</span><button class="linkbtn" data-act="fd-kcal-toggle">${S.showCalories ? 'Hide calories' : 'Show calories'}</button></div>`;
  h += `<div class="act-row"><button class="btn" data-act="extra">＋ Something in between</button><button class="btn soft" data-act="reset">I ate more than I wanted</button></div></section>`;
  return h;
}
// Your foods and meals, and what you ate most.
function foodMine() {
  const S = state.settings; let h = '';
  // Most eaten this month
  const cnt = {}; const t0 = today(); for (let i = 0; i < 30; i++) for (const e of eatsOf(state.days[keyOf(addDays(t0, -i))] || {})) for (const it of e.items) cnt[it.name] = (cnt[it.name] || 0) + (it.n || 1);
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 8);
  if (top.length) h += `<section class="card"><h2>📊 Most eaten, last 30 days</h2><div class="fd-top">${top.map(([n, c]) => `<span><b>${esc(n)}</b><small>${c}×</small></span>`).join('')}</div></section>`;
  // My foods
  h += `<section class="card"><h2>⭐ My foods & meals <small>${state.dishes.length || ''}</small></h2><div class="act-row" style="margin:0 0 8px"><button class="btn sm" data-act="rec-new">🍳 Create a meal from ingredients</button></div>${state.dishes.length ? '' : '<p class="hint">Foods you log are saved here automatically. Meals you build from ingredients show up here and in meal search.</p>'}${!state.dishes.length ? '' : `<input class="input" id="fd-q" placeholder="Filter your foods" value="${esc(ui.fdQ || '')}" autocomplete="off"><div id="fd-list">${myFoodsList()}</div>`}</section>`;
  return h;
}
// Search and browse the food database.
function foodFind() {
  const S = state.settings; let h = '';
  const xc = String(ui.fdCat || '').startsWith('x:') ? XDB_CATS.findIndex(c => c[0] === ui.fdCat.slice(2)) : -1;
  h += `<section class="card"><h2>🔍 Food database <small>${fmt(xdb().length)} foods</small></h2><p class="hint" style="margin:0 0 8px">The same foods you can search from any meal. Tap ☆ to add one to My foods. Shop products can be found online from the meal search.</p>
    <input class="input" id="fd-dbq" placeholder="Search all ${fmt(xdb().length)} foods (English or Dutch)" value="${esc(ui.fdDbQ || '')}" autocomplete="off"><div id="fd-dbres" class="fd-db">${fdDbResults()}</div>
    <h3 class="fd-sub">Browse by kind</h3><div class="chips">${XDB_CATS.map(([id, l]) => `<button class="chip ${ui.fdCat === 'x:' + id ? 'on' : ''}" data-act="fd-cat" data-v="x:${id}">${esc(l)}</button>`).join('')}</div>${xc >= 0 ? (() => { const all = xdb().filter(x => x.c === xc).sort((a, b) => a.name.localeCompare(b.name)); return `<div class="fd-db">${all.slice(0, 250).map(xRow).join('')}</div>${all.length > 250 ? `<p class="hint">Showing 250 of ${fmt(all.length)}. Search above to find the rest.</p>` : ''}`; })() : ''}
    <p class="hint">Calories per 100 g or 100 ml from <b>NEVO-online 2025/9.0</b> (Dutch foods, marked NL; "Gebaseerd op gegevens van NEVO-online versie 2025/9.0, RIVM, Bilthoven en andere gegevens") and <b>USDA FoodData Central</b> SR Legacy (public domain). Portion sizes are estimates, not part of either source. Liquids are converted to ml with a typical density.</p></section>`;
  return h;
}
const haveFood = n => state.dishes.some(x => x.name.toLowerCase() === n.toLowerCase());
function xRow(x) { const [l, g] = xPor(x); return `<div class="fd-row"><span><b>${esc(x.name)}</b><small>${esc(xSub(x))} · ${esc(xPorLabel(x, l, g))}${state.settings.showCalories ? ` · ${fmt(xKcal(x, g))} kcal` : ''}</small></span>${haveFood(x.name) ? '<span class="muted">⭐</span>' : `<button class="btn sm" data-act="fd-keep-x" data-i="${x.i}" aria-label="Add ${esc(x.name)} to my foods">☆</button>`}</div>`; }
function fdDbResults() {
  const q = String(ui.fdDbQ || '').trim(); if (q.length < 2) return '';
  const b = xdbSearch(q, 50);
  return b.length ? b.map(xRow).join('') : '<p class="muted">Nothing found. Try fewer letters, or the Dutch name.</p>';
}
function myFoodsList() {
  const q = (ui.fdQ || '').toLowerCase().trim(), S = state.settings;
  const list = state.dishes.filter(x => !q || x.name.toLowerCase().includes(q)).sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || a.name.localeCompare(b.name)).slice(0, 60);
  if (!list.length) return `<p class="muted">${q ? 'No match.' : 'Foods you log are saved here automatically.'}</p>`;
  return list.map(x => `<div class="fd-row"><button class="fav ${x.fav ? 'on' : ''}" data-act="fd-fav" data-id="${esc(x.id)}" aria-label="Favourite">${x.fav ? '⭐' : '☆'}</button><span><b>${esc(x.name)}</b>${x.rec ? `<small>🍳 ${plural(x.rec.serv, 'serving')} · ${plural(x.rec.ing.length, 'ingredient')}${S.showCalories && x.kcal != null ? ` · ${fmt(x.kcal)} kcal per serving` : ''}</small>` : x.p ? `<small>${esc(x.p)}</small>` : ''}</span>${x.rec ? `<button class="btn sm" data-act="rec-edit" data-id="${esc(x.id)}">Edit</button>` : S.showCalories ? `<input class="input kcal-in" inputmode="numeric" data-fdkcal="${esc(x.id)}" value="${x.kcal ?? ''}" placeholder="kcal" aria-label="Calories for ${esc(x.name)}">` : ''}<button class="linkbtn" data-act="fd-del" data-id="${esc(x.id)}" aria-label="Remove ${esc(x.name)}">×</button></div>`).join('');
}
