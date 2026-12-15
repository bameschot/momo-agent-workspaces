'use strict';
/* ---------- Sheets ---------- */
function openSheet(s) { sheet = s; renderSheet(); }
function closeSheet() {
  ui.xPick = null; ui.rPick = null;
  if (sheet && sheet.kind === 'pause' && ['surf', 'choose'].includes(sheet.step) && !sheet.saved) savePause();
  const back = ui.evBack && sheet && sheet.kind !== 'evening';
  if (sheet && sheet.kind === 'evening') ui.evBack = false;
  stopTimer(); sheet = null; $('#sheet-root').innerHTML = ''; document.body.style.overflow = '';
  if (back) { ui.evBack = false; setTimeout(() => { if (!sheet) openSheet({ kind: 'evening', step: 'catch' }); }, 80); }
}
function renderSheet() {
  if (!sheet) return;
  let title = '', body = '', foot = '';
  if (sheet.kind === 'meal') [title, body, foot] = sheet.rec ? recipeSheet() : mealSheet();
  else if (sheet.kind === 'recipe') [title, body, foot] = recipeSheet();
  else if (sheet.kind === 'pause') [title, body, foot] = pauseSheet();
  else if (sheet.kind === 'gplog' || sheet.kind === 'gpsum') [title, body, foot] = gpSheet();
  else if (sheet.kind === 'cyclelog') [title, body, foot] = cycleLogSheet();
  else if (sheet.kind === 'cycle') [title, body, foot] = cycleSheet();
  else if (sheet.kind === 'story') [title, body, foot] = storySheet();
  else if (sheet.kind === 'reset') [title, body, foot] = resetSheet();
  else if (sheet.kind === 'share') [title, body, foot] = shareSheet();
  else if (sheet.kind === 'pom-story') [title, body, foot] = pomStorySheet();
  else if (sheet.kind === 'letter') [title, body, foot] = letterSheet();
  else if (sheet.kind === 'mletter') [title, body, foot] = monthLetterSheet();
  else if (sheet.kind === 'morning') [title, body, foot] = morningSheet();
  else if (sheet.kind === 'evening') [title, body, foot] = eveningSheet();
  else if (sheet.kind === 'pom-nook') [title, body, foot] = pomNookSheet();
  else if (sheet.kind === 'checkin') [title, body, foot] = checkinSheet();
  else if (sheet.kind === 'move') [title, body, foot] = moveSheet();
  else if (sheet.kind === 'chpick') [title, body, foot] = chPickSheet();
  else if (sheet.kind === 'wrapped') [title, body, foot] = wrappedSheet();
  else if (sheet.kind === 'finished') [title, body, foot] = finishedSheet();
  else if (sheet.kind === 'gift-send') [title, body, foot] = giftSendSheet();
  else if (sheet.kind === 'gift') [title, body, foot] = giftSheet();
  else if (sheet.kind === 'gift-paste') [title, body, foot] = giftPasteSheet();
  const scrollTop = $('.sheet-body') ? $('.sheet-body').scrollTop : 0;
  const el = $('#sheet-root .sheet');
  // Same sheet already on screen: update its contents in place, so nothing flashes or re-animates.
  if (el && el._sheet === sheet) {
    $('#sheet-title').innerHTML = title;
    $('.sheet-body').innerHTML = body;
    let f = el.querySelector('.sheet-foot');
    if (foot) { if (!f) { f = document.createElement('div'); f.className = 'sheet-foot'; el.appendChild(f); } f.innerHTML = foot; } else if (f) f.remove();
  } else {
    $('#sheet-root').innerHTML = `<div class="backdrop" data-act="backdrop"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <div class="sheet-head"><h3 id="sheet-title">${title}</h3><button class="close" data-act="close" aria-label="Close">✕</button></div>
      <div class="sheet-body">${body}</div>${foot ? `<div class="sheet-foot">${foot}</div>` : ''}<div class="ocean-waves" aria-hidden="true"><i></i><i></i><i></i></div></div></div>`;
    $('#sheet-root .sheet')._sheet = sheet;
  }
  sheet.zoom = false;
  { const sh = $('#sheet-root .sheet'); if (sh) { sh.classList.toggle('ocean', sheet.kind === 'pause'); sh.classList.toggle('nightfall', sheet.kind === 'evening'); } }
  if (sheet.kind === 'pom-nook') drawPomMap();
  document.body.style.overflow = 'hidden';
  if (sheet.keepScroll) $('.sheet-body').scrollTop = scrollTop;
  sheet.keepScroll = false;
}
function scale(name, val, labels, ends) {
  const z = i => (i <= 3 ? 'z1' : i <= 7 ? 'z2' : 'z3');
  return `<div class="scale">${Array.from({ length: 10 }, (_, j) => j + 1).map(i => `<button type="button" class="sc ${z(i)} ${val === i ? 'on' : ''}" data-act="scale" data-name="${name}" data-v="${i}" aria-label="${i}: ${labels[i]}" aria-pressed="${val === i}">${i}</button>`).join('')}</div>
    <div class="sc-ends"><span>${ends[0]}</span><span>${ends[1]}</span></div><p class="sc-lbl">${val ? esc(labels[val]) : ''}</p>`;
}
function moodPicker(sel) {
  const q = sheet.quad || null, used = moodUsage();
  const picked = sel.length ? `<div class="item-list">${sel.map(w => `<span class="item" style="background:color-mix(in srgb,${emoColor(w)} 22%,var(--surface))"><i class="qdot" style="background:${emoColor(w)}"></i>${esc(emoLabel(w))}<button type="button" data-act="mood" data-v="${esc(w)}" aria-label="Remove ${esc(emoLabel(w))}">×</button></span>`).join('')}</div>` : '';
  if (!q) {
    const top = id => EMO_WORDS[id].split(' ').sort((a, b) => (used[b] || 0) - (used[a] || 0)).slice(0, 3).map(emoLabel).join(' · ');
    return picked + `<div class="meter"><span class="ax ay">energy ↑</span>
      <div class="mgrid">${QUADS.map(([id, l, c]) => { const n = sel.filter(w => EMO[w] === id).length;
        return `<button type="button" class="mq" style="--qc:${c}" data-act="quad" data-v="${id}"><b>${l.replace(', ', '<br>')}</b><small>${esc(top(id))}</small>${n ? `<em>${n}</em>` : ''}</button>`; }).join('')}</div>
      <span class="ax ax2">pleasant →</span></div><p class="hint">Tap the area that fits best to see its feelings.</p>`;
  }
  const [id, l, c] = QUAD[q], words = EMO_WORDS[q].split(' ').sort((a, b) => (used[b] || 0) - (used[a] || 0) || a.localeCompare(b));
  const origin = { red: 'top left', yellow: 'top right', blue: 'bottom left', green: 'bottom right' }[q];
  return picked + `<div class="mzoom ${sheet.zoom ? 'anim' : ''}" style="--qc:${c};transform-origin:${origin}">
    <div class="mzh"><button type="button" class="mback" data-act="quad" data-v="">‹ All feelings</button><b>${esc(l)}</b></div>
    <div class="mwords">${words.map(w => `<button type="button" class="mw ${sel.includes(w) ? 'on' : ''}" data-act="mood" data-v="${w}" aria-pressed="${sel.includes(w)}"><b>${esc(emoLabel(w))}</b>${EMO_DESC[w] ? `<small>${esc(EMO_DESC[w])}</small>` : ''}</button>`).join('')}</div></div>`;
}
let _usage = null, _usageAt = 0;
function moodUsage() {
  if (_usage && Date.now() - _usageAt < 5000) return _usage;
  const c = {};
  for (const d of Object.values(state.days)) {
    for (const ci of d.checkins || []) ci.emotions.forEach(w => { c[w] = (c[w] || 0) + 1; });
    for (const e of [...eatsOf(d), ...(d.pauses || [])]) (e.moods || []).forEach(w => { c[w] = (c[w] || 0) + 1; });
  }
  _usage = c; _usageAt = Date.now(); return c;
}

// Meal or in-between eating
// Ideas from your own meals: what you ate before when you felt like you do now, or your usual for this meal.
function mealIdeas(slot, f) {
  const t0 = today(), dk = state.days[keyOf(t0)] || {}, lastCi = (dk.checkins || []).slice(-1)[0], mood = lastCi && lastCi.emotions[0];
  const byMood = {}, bySlot = {};
  for (let i = 1; i <= 90; i++) { const d = state.days[keyOf(addDays(t0, -i))]; if (!d) continue; const dayMoods = new Set([...(d.checkins || []).flatMap(c => c.emotions)]);
    for (const [s, e] of Object.entries(d.meals || {})) for (const it of e.items || []) { if (s === slot) bySlot[it.name] = (bySlot[it.name] || 0) + 1; if (mood && ((e.moods || []).includes(mood) || dayMoods.has(mood))) byMood[it.name] = (byMood[it.name] || 0) + 1; } }
  const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 4);
  const tm = top(byMood), ts = top(bySlot), list = tm.length ? tm : ts; if (!list.length) return '';
  return `<p class="hint idea-h">${tm.length ? `When you felt ${esc(emoLabel(mood))} before, you had:` : 'Your usual:'}</p><div class="chips">${list.map(nm => `<button type="button" class="chip calm" data-act="idea-add" data-v="${esc(nm)}">＋ ${esc(nm)}</button>`).join('')}</div>`;
}
function openMeal(slot, id) {
  const k = keyOf(ui.date), d = state.days[k] || {}, isToday = k === keyOf(today());
  const e = slot === 'extra' ? (d.extra || []).find(x => x.id === id) : d.meals && d.meals[slot];
  const m = slot === 'extra' ? null : mealDef(slot);
  openSheet({ kind: 'meal', k, slot, existing: !!e,
    f: e ? JSON.parse(JSON.stringify(e)) : { id: uid(), at: isToday ? nowHM() : (m ? m.time : '12:00'), items: [], hb: null, fa: null, moods: [], note: '' },
    input: '', kcal: '' });
}
function itemListHtml(items) {
  const S = state.settings;
  return items.length ? `<div class="item-list">${items.map((it, i) => `<span class="item"><button type="button" class="qty" data-act="item-n" data-i="${i}" data-d="-1" aria-label="One less ${esc(it.name)}">−</button><b class="qn">${it.n || 1}×</b> ${esc(it.name)}${it.p ? ` <small class="muted">${esc(it.p)}</small>` : ''}${S.showCalories && it.kcal ? ` <small class="muted">${fmt(itemKcal(it))}</small>` : ''}<button type="button" class="qty" data-act="item-n" data-i="${i}" data-d="1" aria-label="One more ${esc(it.name)}">＋</button><button type="button" data-act="item-del" data-i="${i}" aria-label="Remove ${esc(it.name)}">×</button></span>`).join('')}</div>` : '';
}
// The items being edited: a meal's foods, or a recipe's ingredients while you build one.
const curItems = () => (sheet.rec ? sheet.rec.items : sheet.f.items);
function foodSearchBox(ph) {
  return `<div class="inline"><input class="input" id="m-item" autocomplete="off" placeholder="${esc(ph)}" maxlength="120" value="${esc(sheet.input)}" data-bind-sheet="input" enterkeyhint="done">
      ${state.settings.showCalories ? `<input class="input kcal-in" type="number" inputmode="numeric" min="0" max="20000" placeholder="kcal" value="${esc(sheet.kcal)}" data-bind-sheet="kcal" aria-label="Calories (optional)">` : ''}
      <button type="button" class="btn" data-act="item-add">Add</button></div>
      <div id="food-res" class="food-res">${foodResults(sheet.input)}</div>`;
}
// ---- Meals built from ingredients (saved with your foods, logged as one item per serving) ----
function openRecipe(id) {
  const d = id && state.dishes.find(x => x.id === id && x.rec);
  const rec = d ? { id: d.id, name: d.name, serv: d.rec.serv, items: JSON.parse(JSON.stringify(d.rec.ing)) } : { id: null, name: '', serv: 1, items: [] };
  openSheet({ kind: 'recipe', rec, input: '', kcal: '' });
}
function recipeSheet() {
  const r = sheet.rec, S = state.settings, tot = r.items.reduce((a, i) => a + itemKcal(i), 0), inMeal = sheet.kind === 'meal';
  const title = r.id ? '🍳 Edit meal' : '🍳 Create a meal';
  const b = `<div class="field"><label for="r-name">Name</label><input class="input" id="r-name" maxlength="80" placeholder="e.g. Pasta pesto" value="${esc(r.name)}" data-bind-rec="name" autocomplete="off"></div>
    <div class="field"><span class="lab">Servings</span><div class="r-serv"><button type="button" class="btn sm" data-act="rec-serv" data-d="-1" aria-label="Fewer servings" ${r.serv <= 1 ? 'disabled' : ''}>−</button><b>${r.serv}</b><button type="button" class="btn sm" data-act="rec-serv" data-d="1" aria-label="More servings" ${r.serv >= 20 ? 'disabled' : ''}>＋</button><small class="muted">${r.serv === 1 ? 'the whole recipe is one serving' : `the recipe makes ${r.serv} servings`}</small></div></div>
    <div class="field"><span class="lab">Ingredients</span>${itemListHtml(r.items)}
      ${foodSearchBox('Search an ingredient: pasta, pesto, kaas…')}
      ${r.items.length ? '' : '<p class="hint">Add everything that goes in, for the whole recipe. For foods from the full database you pick a portion or type grams.</p>'}</div>
    ${S.showCalories && tot ? `<p class="r-tot">≈ <b>${fmt(tot)}</b> kcal in total${r.serv > 1 ? ` · <b>${fmt(Math.round(tot / r.serv))}</b> per serving` : ''}</p>` : ''}`;
  const foot = `${r.id ? '<button class="btn" data-act="rec-del">Delete</button>' : ''}<span class="spacer"></span>${inMeal ? '<button class="btn" data-act="rec-cancel">Back</button>' : ''}<button class="btn primary" data-act="rec-save">${inMeal ? 'Save & add' : 'Save meal'}</button>`;
  return [title, b, foot];
}
function saveRecipe() {
  const r = sheet.rec;
  if (sheet.input.trim()) addItem(sheet.input, sheet.kcal);
  const name = str(r.name, 80);
  if (!name) { toast('Give your meal a name'); sheet.keepScroll = true; renderSheet(); const i = $('#r-name'); if (i) i.focus(); return null; }
  if (!r.items.length) { toast('Add at least one ingredient'); sheet.keepScroll = true; renderSheet(); return null; }
  const clash = state.dishes.find(d => d.name.toLowerCase() === name.toLowerCase() && d.id !== r.id);
  if (clash && clash.rec) { toast(`You already have a meal called ${name}`); return null; }
  const tot = r.items.reduce((a, i) => a + itemKcal(i), 0), rec = recipeClean({ serv: r.serv, ing: r.items });
  const kcal = r.items.some(i => i.kcal != null) ? Math.round(tot / r.serv) : null;
  // A plain food with the same name (say, logged before) becomes this meal.
  let d = state.dishes.find(x => x.id === (r.id || (clash && clash.id)));
  if (d) Object.assign(d, { name, kcal, p: '1 serving', rec }); else state.dishes.push(d = { id: uid(), name, kcal, slots: [], p: '1 serving', fav: true, rec });
  save(); return d;
}
const SERVINGS = [[0.5, '½'], [1, '1'], [1.5, '1½'], [2, '2'], [3, '3']];
const servLabel = s => `${(SERVINGS.find(x => x[0] === s) || [0, String(s)])[1]} serving${s > 1 ? 's' : ''}`;
// Logging a meal you built: how many servings you had.
function servPicker(x) {
  const showK = state.settings.showCalories && x.kcal != null;
  return `<div class="xpick"><div class="xp-h"><span><b>🍳 ${esc(x.name)}</b><small>${plural(x.rec.serv, 'serving')} · ${plural(x.rec.ing.length, 'ingredient')}${showK ? ` · ${fmt(x.kcal)} kcal per serving` : ''}</small></span><button type="button" class="linkbtn" data-act="rpick-back">‹ Back</button></div>
    <div class="xp-por">${SERVINGS.map(([s]) => `<button type="button" class="chip" data-act="rpick-add" data-s="${s}">${servLabel(s)}${showK ? ` <small>${fmt(Math.round(x.kcal * s))} kcal</small>` : ''}</button>`).join('')}</div></div>`;
}
function mealSheet() {
  const S = state.settings, f = sheet.f, det = S.detail, m = sheet.slot === 'extra' ? null : mealDef(sheet.slot);
  const title = m ? `${m.ico} ${esc(m.name)}` : '🍪 Something in between';
  let b = `<div class="field"><label for="m-at">Time</label><input class="input" type="time" id="m-at" value="${esc(f.at || '')}" data-bind="at"></div>`;
  {
    const sugg = state.dishes.filter(x => !sheet.slot || sheet.slot === 'extra' || !x.slots.length || x.slots.includes(sheet.slot))
      .sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || a.name.localeCompare(b.name)).slice(0, 10);
    b += `<div class="field"><span class="lab">What did you eat? <span style="font-weight:400">(optional)</span></span>
      ${itemListHtml(f.items)}
      ${foodSearchBox('Search: egg, stamppot, yoghurt…')}
      <button type="button" class="linkbtn r-new" data-act="rec-new">🍳 Create a meal from ingredients</button>
      ${mealIdeas(sheet.slot, f)}
      ${sugg.length ? `<div class="chips" style="margin-top:4px">${sugg.map(x => { const on = f.items.find(i => i.name.toLowerCase() === x.name.toLowerCase()); return `<button type="button" class="chip ${on ? 'on' : ''}" data-act="dish-add" data-id="${esc(x.id)}">＋ ${esc(x.name)}${on ? ` (${on.n || 1})` : ''}</button>`; }).join('')}</div>` : ''}
    </div>`;
  }
  if (det !== 'tick') {
    b += `<div class="field"><span class="lab">How hungry were you before?</span>${scale('hb', f.hb, HUNGER, ['starving', 'painfully full'])}</div>
      <div class="field"><span class="lab">How full were you after?</span>${scale('fa', f.fa, HUNGER, ['starving', 'painfully full'])}<p class="hint" style="margin:0">You can fill this in later.</p></div>`;
  }
  if (det === 'full') {
    b += `<div class="field"><span class="lab">How were you feeling?</span>${moodPicker(f.moods)}</div>
      <div class="field"><label for="m-note">Note <span style="font-weight:400">(optional)</span></label><textarea class="input" id="m-note" maxlength="500" data-bind="note" placeholder="Where were you, who with, anything you noticed">${esc(f.note)}</textarea></div>`;
  }
  const foot = `${sheet.existing ? '<button class="btn" data-act="meal-del">Remove</button>' : ''}<span class="spacer"></span><button class="btn primary" data-act="meal-save">Save</button>`;
  return [title, b, foot];
}
// Live search: your own foods first, then the food database (tap to pick an amount), then (when online) Open Food Facts.
function foodResults(q) {
  { const rp = ui.rPick && state.dishes.find(d => d.id === ui.rPick && d.rec); if (rp) return servPicker(rp); }
  { const xp = ui.xPick != null && xdb()[ui.xPick]; if (xp) return xdbPicker(xp); }
  q = String(q || '').trim(); if (q.length < 2) return '';
  const lq = q.toLowerCase(), showK = state.settings.showCalories;
  const mine = state.dishes.filter(d => d.name.toLowerCase().includes(lq) && !(sheet && sheet.rec && d.id === sheet.rec.id)).sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0)).slice(0, 5);
  const xs = xdbSearch(q, 15).filter(x => !mine.some(d => d.name.toLowerCase() === x.lo));
  const r = (src, i, name, sub, k) => `<button type="button" class="fr" data-act="food-pick" data-src="${src}" data-i="${i}"><span><b>${esc(name)}</b><small>${esc(sub)}</small></span>${showK && k ? `<em>${fmt(k)} kcal</em>` : ''}<i>＋</i></button>`;
  let h = mine.map(d => r('dish', state.dishes.indexOf(d), d.name, d.rec ? `🍳 your meal · ${plural(d.rec.serv, 'serving')}${sheet && sheet.rec ? '' : ', pick how much'}` : `${d.fav ? '⭐ ' : ''}your food${d.p ? ' · ' + d.p : ''}`, d.kcal)).join('');
  h += xs.map(x => { const [l, g] = xPor(x); return r('xdb', x.i, x.name, `${xSub(x)} · ${xPorLabel(x, l, g)} or your own amount`, xKcal(x, g)); }).join('');
  const off = ui.offQ === lq ? ui.offRes : null;
  if (off === 'loading') h += '<p class="hint">Searching online…</p>';
  else if (off === 'error') h += '<p class="hint">Online search didn\'t work. Are you offline?</p>';
  else if (Array.isArray(off)) h += off.length ? off.map((o, i) => r('off', i, o.name, `${o.brand ? o.brand + ' · ' : ''}${o.p}`, o.kcal)).join('') : '<p class="hint">Nothing found online.</p>';
  else h += `<button type="button" class="linkbtn" data-act="food-online">🔎 Search shop products online for “${esc(q)}”</button>`;
  h += `<button type="button" class="linkbtn" data-act="item-add">＋ Add “${esc(q)}” as you typed it</button>`;
  return h;
}
function foodOnline(q) {
  const lq = q.toLowerCase(); ui.offQ = lq; ui.offRes = 'loading';
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=15&fields=product_name,product_name_nl,brands,nutriments,serving_size,quantity`;
  fetch(url).then(r => r.json()).then(j => {
    ui.offRes = (j.products || []).map(p => { const n = p.nutriments || {}, ks = n['energy-kcal_serving'], k100 = n['energy-kcal_100g']; const name = str(p.product_name_nl || p.product_name, 100); if (!name) return null;
      return { name, brand: str((p.brands || '').split(',')[0], 40), kcal: ks ? Math.round(ks) : k100 ? Math.round(k100) : null, p: ks ? str(p.serving_size || '1 serving', 40) : '100 g' }; }).filter(Boolean).slice(0, 10);
  }).catch(() => { ui.offRes = 'error'; }).finally(() => { if (ui.offQ === lq) { const el = $('#food-res'); if (el && sheet && sheet.kind === 'meal') el.innerHTML = foodResults(sheet.input); } });
}
function addItem(name, kcal, n, p) {
  name = str(name, 120); if (!name) return;
  // "2 eggs", "2x egg", "3 × crackers": a number in front is the amount. Several foods at once: "2 eggs, toast".
  if (name.includes(',') && n == null) { name.split(',').forEach(p => addItem(p, kcal)); return; }
  const m = name.match(/^\s*(\d{1,2})\s*(?:x|×|\*)?\s+(.+)$/i) || name.match(/^\s*(\d{1,2})\s*(?:x|×)\s*(.+)$/i);
  if (m && n == null) { n = Number(m[1]); name = m[2].trim(); }
  n = Math.max(1, Math.min(50, n || 1));
  const nm = x => x.toLowerCase().trim().replace(/(?<=\w\w)(es|s)$/, ''), dish = state.dishes.find(x => nm(x.name) === nm(name));
  if (dish) name = dish.name;
  const pp = p || (dish && dish.p) || '';
  const same = curItems().find(i => nm(i.name) === nm(name) && (i.p || '') === pp);
  if (same) { same.n = Math.min(50, (same.n || 1) + n); sheet.input = ''; sheet.kcal = ''; return; }
  const k = clampInt(kcal, 0, 20000), it = { name, kcal: k != null ? k : dish ? dish.kcal : null };
  if (n > 1) it.n = n;
  if (pp) it.p = pp;
  curItems().push(it);
  sheet.input = ''; sheet.kcal = '';
}
function saveMeal() {
  const f = sheet.f, k = sheet.k;
  if (sheet.input.trim()) addItem(sheet.input, sheet.kcal);
  f.at = isHM(f.at) ? f.at : (f.at && /^\d{1,2}:\d{2}/.test(f.at) ? f.at.slice(0, 5) : null);
  delete f.quick;
  if (f.items.length || f.hb || f.fa || f.moods.length || f.note) delete f.imported;
  const d = dayOf(k, true);
  if (sheet.slot === 'extra') { d.extra = d.extra || []; const i = d.extra.findIndex(x => x.id === f.id); if (i >= 0) d.extra[i] = f; else d.extra.push(f); }
  else { d.meals = d.meals || {}; d.meals[sheet.slot] = f; }
  // Remember new foods as dishes so they're quick to pick next time.
  for (const it of f.items) if (!state.dishes.some(x => x.name.toLowerCase() === it.name.toLowerCase())) state.dishes.push({ id: uid(), name: it.name, kcal: it.kcal, slots: sheet.slot === 'extra' ? [] : [sheet.slot] });
  save(); closeSheet(); render(); toast('Saved');
}

// Pause: notice, check hunger, surf the urge, choose.
function openPause() { openSheet({ kind: 'pause', step: 'feel', p: { id: uid(), at: nowHM(), moods: [], before: '', hungry: null, u1: null, u2: null, mins: 0, choice: null, alt: '', helped: [], way: '' }, dur: 3 }); }
// Ways to ride an urge: one tap starts it. Each has its own short prompts; breathing also shows the breath circle.
const WAYS = {
  breath: ['🫁', 'Breathe', 'Slow breaths, out longer than in', null],
  cold: ['🧊', 'Something cold', 'Cold water on your wrists or face', ['Run cold water over your wrists, or hold something cold.', 'Notice the cold. Where exactly do you feel it?', 'Let the cold pull your attention out of your head.', 'Splash a little on your face if you like.']],
  senses: ['👀', '5 things you see', 'Look around and name them', ['Name 5 things you can see. Say them quietly.', 'Now 4 things you can touch. Feel their texture.', 'Now 3 things you can hear.', '2 things you can smell.', '1 thing you can taste, or a sip of water.']],
  move: ['🚶', 'Step away', 'Leave the kitchen, walk a little', ['Leave the room where the food is.', 'Walk around, go outside, or climb the stairs.', 'Shake out your hands and shoulders.', 'Notice your feet on the ground with each step.']],
  water: ['🫖', 'Tea or water', 'Make something warm, sip slowly', ['Put the kettle on, or pour a big glass of water.', 'Hold the cup with both hands.', 'Sip slowly. Notice the warmth or the cool.', 'The urge can sit next to you while you drink.']],
  song: ['🎵', 'One song', 'Put on a song you love', ['Put on a song you love, loud enough to feel it.', 'Sing along or move a little if you want.', 'Just this song. Nothing else to do.']],
  hands: ['✋', 'Busy hands', 'Fidget, doodle, a few stitches', ['Give your hands something: yarn, a pen, a fidget.', 'A few stitches, a doodle, anything with your fingers.', 'Notice how the urge changes while your hands are busy.']],
};
// Which ways helped you: each use counts 1, each "what helped" tick that matches counts 2, last 90 days.
const WAY_HELP = { breath: 'breath', move: 'walk', water: 'drink', hands: 'craft' };
function waysScore() {
  const sc = Object.fromEntries(Object.keys(WAYS).map(k => [k, 0])), t0 = today();
  for (let i = 0; i < 90; i++) { const d = state.days[keyOf(addDays(t0, -i))]; if (!d) continue;
    for (const p of d.pauses || []) { if (p.way && sc[p.way] != null) sc[p.way] += 1; for (const h of p.helped || []) for (const [k, hk] of Object.entries(WAY_HELP)) if (hk === h) sc[k] += 2; } }
  return sc;
}
const waysByFit = () => { const sc = waysScore(), base = Object.keys(WAYS); return [...base].sort((a, b) => (sc[b] - sc[a]) || base.indexOf(a) - base.indexOf(b)); };
// ---- What helped (after a craving) ----
const HELPS = [['breath', '🫁', 'Breathing'], ['wait', '⏳', 'Waiting it out'], ['name', '💭', 'Naming the feeling'], ['walk', '🚶', 'A walk or moving'], ['drink', '🍵', 'Tea or water'], ['craft', '🧶', 'Crafting'], ['talk', '💬', 'Talking to someone'], ['rest', '🛋️', 'Resting'], ['slow', '🍫', 'Eating it slowly'], ['other', '✨', 'Something else']];
const HELP = Object.fromEntries(HELPS.map(h => [h[0], h]));
function helpCounts(days = 90) {
  const c = {}, t0 = today();
  for (let i = 0; i < days; i++) { const d = state.days[keyOf(addDays(t0, -i))]; if (d) (d.pauses || []).forEach(p => (p.helped || []).forEach(h => { c[h] = (c[h] || 0) + 1; })); }
  return Object.entries(c).filter(([h]) => HELP[h]).sort((a, b) => b[1] - a[1]);
}
function helpedBox() {
  const top = helpCounts().slice(0, 3); if (!top.length) return '';
  return `<div class="soft-box helped-box"><b>💡 What helped you before</b><br>${top.map(([h, n]) => `${HELP[h][1]} ${esc(HELP[h][2].toLowerCase())} <small>(${n}×)</small>`).join(' · ')}</div>`;
}
// ---- Oni-chan's Sunday letter ----
const sundayOf = dt => addDays(dt, (7 - dt.getDay()) % 7);
function letterWeek() { const t = today(), dow = t.getDay(); if (dow === 0 && new Date().getHours() >= 12) return keyOf(t); if (dow === 1) return keyOf(addDays(t, -1)); return null; }
// The Sunday letter as a small envelope in the Today scene.
function letterChip() {
  const wk = letterWeek(); if (!wk || state.letterSeen === wk) return '';
  return `<button class="sc-letter" data-act="letter" data-k="${wk}" aria-label="${pomOn() ? `A letter from ${esc(pomName())}` : 'Your week in a letter'}">💌</button>`;
}
// Links between things in your week. Only says something when the difference is clear.
function letterLinks(endK, n = 7) {
  const end = parseKey(endK), keys = Array.from({ length: n }, (_, i) => keyOf(addDays(end, -(n - 1) + i))), D = k => state.days[k] || {}, out = [];
  const crave = d => (d.pauses || []).length + (d.resets || []).length, fog = d => { const g = d.gp || {}; return Math.max(g.fogAM || 0, g.fogPM || 0) || null; }, mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  // Short nights and the day after
  const pairs = keys.map(k => [D(keyOf(addDays(parseKey(k), 0))).sleep, D(k)]).filter(([s]) => s);
  const shortD = pairs.filter(([s]) => s.h < 6.5).map(x => x[1]), okD = pairs.filter(([s]) => s.h >= 6.5).map(x => x[1]);
  if (shortD.length >= 2 && okD.length >= 2) {
    const cs = mean(shortD.map(crave)), co = mean(okD.map(crave)), fs = mean(shortD.map(fog).filter(Boolean)), fo = mean(okD.map(fog).filter(Boolean));
    if (cs - co >= 0.5) out.push(['😴', `After your ${shortD.length} short nights you had more cravings that day (${cs.toFixed(1)} against ${co.toFixed(1)} after better nights).`]);
    else if (fs && fo && fs - fo >= 0.7) out.push(['😴', `Your ${shortD.length} short nights came with foggier days (fog ${fs.toFixed(1)} against ${fo.toFixed(1)}).`]);
  }
  // Regular meals and evening cravings
  const reg = keys.filter(k => eatsOf(D(k)).length >= 3), irr = keys.filter(k => hasData(D(k)) && eatsOf(D(k)).length < 3);
  if (reg.length >= 2 && irr.length >= 2) { const a = mean(reg.map(k => crave(D(k)))), b = mean(irr.map(k => crave(D(k)))); if (b - a >= 0.5) out.push(['🍽️', `On days with 3 or more meals you had fewer cravings (${a.toFixed(1)} against ${b.toFixed(1)}). Regular meals are doing their work.`]); }
  // Cycle
  if (cycleActive() && cycleStarts().length) { const ph = keys.map(k => { const n = cycleDayOf(k); const ci = cyInfo(k); return n ? phaseOf(n, Math.max(ci.L, n), ci.P) : null; }).filter(Boolean), main = Object.entries(ph.reduce((o, p) => (o[p] = (o[p] || 0) + 1, o), {})).sort((a, b) => b[1] - a[1])[0];
    if (main) { const l = phaseLines(main[0]); out.push(['🩸', `This was mostly your ${PH[main[0]].name.toLowerCase()} phase${l.length ? `, when your notes usually show: ${l[0].t.charAt(0).toLowerCase() + l[0].t.slice(1)}` : ''}.`]); } }
  // Moving and mood
  const mv = keys.filter(k => (D(k).moves || []).length && (D(k).checkins || []).length), nm = keys.filter(k => !(D(k).moves || []).length && (D(k).checkins || []).length);
  const good = k => (D(k).checkins || []).some(c => c.emotions.some(w => EMO[w] === 'green' || EMO[w] === 'yellow')) ? 1 : 0;
  if (mv.length >= 2 && nm.length >= 2) { const a = mean(mv.map(good)), b = mean(nm.map(good)); if (a - b >= 0.3) out.push(['🏃', `Days you moved had a good feeling more often (${Math.round(a * 100)}% against ${Math.round(b * 100)}%).`]); }
  return out;
}
function letterNotes(endK, n = 7) {
  const end = parseKey(endK), keys = Array.from({ length: n }, (_, i) => keyOf(addDays(end, -(n - 1) + i))), D = k => state.days[k] || {}, S = state.settings, out = [];
  const meals = S.meals.filter(m => m.on).map(m => [m, keys.filter(k => D(k).meals && D(k).meals[m.id]).length]).sort((a, b) => b[1] - a[1]);
  if (meals[0] && meals[0][1] >= 2) out.push(['🍽️', `You had ${meals[0][0].name.toLowerCase()} on ${meals[0][1]} of the ${n} days. That steady rhythm is what keeps cravings quieter.`]);
  const ps = keys.flatMap(k => D(k).pauses || []);
  if (ps.length) { const dr = ps.filter(p => p.u1 && p.u2 && p.u2 < p.u1); out.push(['🌊', `You paused ${plural(ps.length, 'time')} when an urge came${dr.length ? `, and the wave got smaller ${dr.length === ps.length ? 'every time' : `${plural(dr.length, 'time')}`}` : ''}. That is real bravery.`]); }
  const hc = {}; ps.forEach(p => (p.helped || []).forEach(h => { hc[h] = (hc[h] || 0) + 1; }));
  const th = Object.entries(hc).sort((a, b) => b[1] - a[1])[0]; if (th && HELP[th[0]]) out.push([HELP[th[0]][1], `${HELP[th[0]][2]} helped you most with cravings. Good to remember.`]);
  if (cb) {
    const cd = keys.filter(k => ((cbDay(k) || {}).projects || []).length).length, fin = (cb.projects || []).filter(p => p.status === 'done' && keys.includes(p.endDate));
    if (fin.length) out.push(['🎉', `You finished ${fin.map(p => `“${esc(p.title || 'a project')}”`).join(' and ')}! I keep thinking about it.`]);
    else if (cd >= 2) out.push(['🧶', `You crafted on ${cd} days. My favourite making days.`]);
  }
  const mv = keys.filter(k => (D(k).moves || []).length + (D(k).ch || []).length).length; if (mv >= 2) out.push(['🏃', `You moved on ${mv} days. Your body noticed, and so did I.`]);
  const sl = keys.map(k => D(k).sleep).filter(Boolean); if (sl.length >= 3) { const a = avg(sl.map(s => s.h)); out.push(['😴', a >= 7 ? `You slept about ${a.toFixed(1)} hours a night. Lovely and rested.` : `You slept about ${a.toFixed(1)} hours a night. A little more rest could make next ${n > 7 ? 'month' : 'week'} softer.`]); }
  const fc = {}; keys.forEach(k => (D(k).checkins || []).forEach(c => c.emotions.forEach(w => { if (EMO[w] === 'green' || EMO[w] === 'yellow') fc[w] = (fc[w] || 0) + 1; })));
  const tf = Object.entries(fc).sort((a, b) => b[1] - a[1])[0]; if (tf) out.push(['💛', `The good feeling that showed up most was “${esc(emoLabel(tf[0]))}”.`]);
  const gd = keys.filter(goldenDay).length; if (gd) out.push(['🧵', `${plural(gd, 'golden thread day')}: all three small steps done.`]);
  return out;
}
function letterSheet() {
  const k = sheet.k, notes = [...letterLinks(k), ...letterNotes(k)], pick = notes.slice(0, 3), ins = insights(k), tip = ins.list && ins.list[0] && ins.list[0][0] !== '🌱' ? ins.list[0] : null;
  const end = parseKey(k), start = addDays(end, -6);
  return [`💌 A letter from ${esc(pomName())}`, `<div class="letter">${pomOn() ? `<div class="letter-pom">${pomSvg(70, 'joy')}</div>` : ''}
    <p class="letter-hi">Dear you,</p>
    <p>I looked back at your week (${esc(dfmt(start, { day: 'numeric', month: 'short' }))} to ${esc(dfmt(end, { day: 'numeric', month: 'short' }))}) and here's what I noticed:</p>
    ${pick.length ? `<ul class="letter-list">${pick.map(([e, t]) => `<li><span>${e}</span><span>${t}</span></li>`).join('')}</ul>` : '<p>It was a quiet week in the app, and that is completely okay. Being here now counts.</p>'}
    ${tip ? `<p class="letter-ps"><b>A thought for next week:</b> ${esc(tip[1])}</p>` : ''}
    <p>Whatever happened, you are doing better than you think.</p>
    <p class="letter-sign">With a warm rice-ball hug,<br><b>${esc(pomName())}</b> 🍙</p></div>`,
    `<span class="spacer"></span><button class="btn primary" data-act="close">Thank you, ${esc(pomName())}</button>`];
}
// ---- Oni-chan's monthly letter: on the 1st to 3rd, a look back at last month ----
function letterMonth() {
  const t = today(); if (t.getDate() > 3) return null;
  const mk = keyOf(addDays(t, -t.getDate())).slice(0, 7);
  return Object.keys(state.days).some(k => k.startsWith(mk) && hasData(state.days[k])) ? mk : null;
}
function monthLetterChip() {
  const mk = letterMonth(); if (!mk || state.monthLetterSeen === mk) return '';
  return `<button class="sc-letter" data-act="mletter" data-k="${mk}" aria-label="${pomOn() ? `A month letter from ${esc(pomName())}` : 'Your month in a letter'}">📜</button>`;
}
function monthLetterSheet() {
  const mk = sheet.k, start = parseKey(mk + '-01'), end = addDays(new Date(start.getFullYear(), start.getMonth() + 1, 1), -1), n = end.getDate(), endK = keyOf(end);
  const month = dfmt(start, { month: 'long' }), pick = [...letterLinks(endK, n), ...letterNotes(endK, n)].slice(0, 3);
  const counts = monthCounts(mk), pal = monthPalette(mk) || [];
  const finds = pomOn() ? state.companion.found.filter(f => f.k.startsWith(mk) && POM_ITEM[f.id]) : [];
  return [`📜 ${esc(month)}, a letter from ${esc(pomName())}`, `<div class="letter">${pomOn() ? `<div class="letter-pom">${pomSvg(70, 'joy')}</div>` : ''}
    <p class="letter-hi">Dear you,</p>
    <p>A whole month! I looked back at ${esc(month)} and here's what I noticed:</p>
    ${pick.length ? `<ul class="letter-list">${pick.map(([e, t]) => `<li><span>${e}</span><span>${t}</span></li>`).join('')}</ul>` : '<p>It was a quiet month in the app, and that is completely okay. You came back, and that counts.</p>'}
    ${counts.length ? `<p class="ml-h">${esc(month)}, gently counted</p><div class="ml-counts">${counts.map(([v, e, l]) => `<div><span>${e}</span><b>${v}</b><small>${l}</small></div>`).join('')}</div>` : ''}
    ${pal.length ? `<p class="ml-h">Your month in yarn colours</p><div class="ml-pal">${pal.map(c => `<span title="${esc(c.name)}">${skein(c.col, Math.round(28 + c.share * 40))}<small>${esc(c.name)}</small></span>`).join('')}</div>` : ''}
    ${finds.length ? `<p class="ml-h">What I found on my adventures</p><p class="ml-finds">${finds.map(f => `<span title="${esc(POM_ITEM[f.id][2])}">${POM_ITEM[f.id][1]}</span>`).join('')}</p>` : ''}
    <p>Thank you for looking after yourself this month, on the easy days and the hard ones.</p>
    <p class="letter-sign">With a warm rice-ball hug,<br><b>${esc(pomName())}</b> 🍙</p></div>`,
    `<span class="spacer"></span><button class="btn primary" data-act="close">Thank you, ${esc(pomName())}</button>`];
}
// ---- Feeling patterns ----
const PARTS = [['Morning', t => t >= 300 && t < 720], ['Afternoon', t => t >= 720 && t < 1020], ['Evening', t => t >= 1020 && t < 1260], ['Night', t => t >= 1260 || t < 300]];
function feelingPatterns(days = 60) {
  const t0 = today(), F = {};
  for (let i = 0; i < days; i++) {
    const k = keyOf(addDays(t0, -i)), d = state.days[k]; if (!d) continue;
    const dow = parseKey(k).getDay(), wkend = dow === 0 || dow === 6;
    const add = (w, at, urge) => { const f = F[w] = F[w] || { n: 0, parts: [0, 0, 0, 0], wk: 0, we: 0, urge: 0 }; f.n++; const tm = toMin(at); if (tm != null) f.parts[PARTS.findIndex(p => p[1](tm))]++; wkend ? f.we++ : f.wk++; if (urge) f.urge++; };
    (d.checkins || []).forEach(c => c.emotions.forEach(w => add(w, c.at, false)));
    (d.pauses || []).forEach(p => p.moods.forEach(w => add(w, p.at, true)));
    eatsOf(d).forEach(e => (e.moods || []).forEach(w => add(w, e.at, false)));
  }
  return Object.entries(F).filter(([w, f]) => EMO[w] && f.n >= 2).sort((a, b) => b[1].n - a[1].n).slice(0, 6).map(([w, f]) => {
    const pi = f.parts.indexOf(Math.max(...f.parts)), timed = f.parts.reduce((a, b) => a + b, 0);
    const when = timed >= 2 && f.parts[pi] / timed >= 0.5 ? PARTS[pi][0].toLowerCase() : '';
    const days = f.wk / 5 > (f.we / 2) * 1.5 ? 'workday' : f.we / 2 > (f.wk / 5) * 1.5 ? 'weekend' : '';
    let s = when || days ? `Mostly on ${days ? days + ' ' : ''}${when ? (when === 'night' ? 'nights' : when + 's') : 's'}` : 'Spread across the day';
    if (s === 'Mostly on workdays' || s === 'Mostly on weekends') s = `Mostly on ${days}s`;
    if (f.urge) s += `. Came before an urge ${plural(f.urge, 'time')}`;
    return { w, f, s: s + '.' };
  });
}
function patternsSection() {
  const P = feelingPatterns();
  if (!P.length) return `<section class="card"><h2>🔎 Feeling patterns</h2><p class="muted">Log a few more feelings and I'll show when each one tends to show up.</p></section>`;
  const mx = Math.max(...P.flatMap(p => p.f.parts), 1);
  return `<section class="card"><h2>🔎 Feeling patterns</h2><p class="muted" style="margin-top:0">Your last 60 days. Darker means more often.</p>
    <div class="fp-grid"><span></span>${PARTS.map(p => `<span class="fp-h">${p[0]}</span>`).join('')}
    ${P.map(p => `<span class="fp-w"><i class="qdot" style="background:${emoColor(p.w)}"></i>${esc(emoLabel(p.w))} <small>${p.f.n}×</small></span>${p.f.parts.map(n => `<span class="fp-c" style="background:${n ? `color-mix(in srgb,${emoColor(p.w)} ${Math.round(18 + 82 * n / mx)}%,var(--surface))` : 'var(--surface2,#f2eeee)'}">${n || ''}</span>`).join('')}`).join('')}</div>
    <ul class="fp-list">${P.map(p => `<li><b>${esc(emoLabel(p.w))}</b>: ${esc(p.s)}</li>`).join('')}</ul>
    <p class="hint">Feelings are signals of a need. Knowing when they come lets you plan something kind for that moment.</p></section>`;
}
function pauseSheet() {
  const p = sheet.p, st = sheet.step;
  // One screen, one tap: pick how to ride the wave and it starts. Details are optional, afterwards.
  if (st === 'feel') {
    const order = waysByFit(), best = waysScore()[order[0]] >= 2 ? order[0] : null;
    return ['🌊 Pause', `<p class="lead">Let the urge pass first. You can still eat afterwards if you want to: you choose, not the urge.</p>
    <div class="dur">${[1, 3, 5].map(n => `<button class="chip calm ${sheet.dur === n ? 'on' : ''}" data-act="p-dur" data-v="${n}">${n} min</button>`).join('')}</div>
    <div class="ways">${order.map(k => { const [e, l, h] = WAYS[k]; return `<button class="way ${k === best ? 'best' : ''}" data-act="p-way" data-v="${k}">${k === best ? '<em>works for you</em>' : ''}<span class="e">${e}</span><b>${esc(l)}</b><small>${esc(h)}</small></button>`; }).join('')}</div>
    <button class="linkish" data-act="p-hungry" data-v="yes">🍽️ Actually, my stomach is really hungry</button>`, ''];
  }
  if (st === 'surf') {
    const w = WAYS[p.way] || WAYS.breath, breath = !w[3];
    return [`${w[0]} ${esc(w[1])}`, `<div class="surf"><div class="timer num" id="pz-left" aria-live="off"></div>${breath ? '<div class="breath" aria-hidden="true"><b id="pz-breath">Breathe in</b></div>' : `<div class="way-big" aria-hidden="true">${w[0]}</div>`}
      <p class="prompt" id="pz-prompt">${esc(breath ? SURF_PROMPTS[0] : w[3][0])}</p>${pomOn() ? `<div class="surf-pom">${pomSvg(56, '')}</div>` : ''}</div>`,
      '<button class="btn" data-act="p-next" data-to="feel">Try another</button><span class="spacer"></span><button class="btn calm" data-act="p-next" data-to="choose">I\'m done</button>'];
  }
  if (st === 'eat') return ['🍽️ Then eat', `<div class="kind-box"><p>Real hunger isn't something to ride out. Eating now is exactly right.</p><p>Have a proper meal or snack, sit down if you can, and enjoy it. Regular eating is what makes urges quieter later on.</p></div>`,
    '<button class="btn" data-act="close">Close</button><span class="spacer"></span><button class="btn primary" data-act="p-log">Log what I eat</button>'];
  if (st === 'choose') return ['🌊 What do you choose?', `${helpedBox()}<div class="field"><span class="lab">How strong is the urge now? <span style="font-weight:400">(optional)</span></span>${scale('u2', p.u2, URGE, ['barely there', 'overwhelming'])}</div>
    <div class="big-choice">
      <button class="${p.choice === 'enjoy' ? 'on' : ''}" data-act="p-choice" data-v="enjoy"><span class="e">🍫</span><span>I'll have it, slowly and on purpose<small>Sit down, no screens, really taste it.</small></span></button>
      ${(() => { const c = currentProject(); return c ? `<button class="${p.choice === 'craft' ? 'on' : ''}" data-act="p-choice" data-v="craft"><span class="e">🧶</span><span>15 minutes on ${esc(c.p.title || 'my project')}<small>Busy hands, something you enjoy.</small></span></button>` : ''; })()}
      <button class="${p.choice === 'other' ? 'on' : ''}" data-act="p-choice" data-v="other"><span class="e">🚶</span><span>I'll do something else<small>Pick one below, or your own.</small></span></button></div>
    ${p.choice === 'other' ? `<div class="chips">${state.settings.alts.map(a => `<button class="chip calm ${p.alt === a ? 'on' : ''}" data-act="p-alt" data-v="${esc(a)}">${esc(a)}</button>`).join('')}</div>` : ''}
    <p class="hint">Both are fine. What matters is that you chose.</p>
    <details class="p-more" ${p.moods.length || p.before ? 'open' : ''}><summary>Add a note for later <span style="font-weight:400">(optional)</span></summary>
      <div class="field"><span class="lab">What were you feeling?</span>${moodPicker(p.moods)}</div>
      <div class="field"><label for="p-before">What happened just before?</label><textarea class="input" id="p-before" maxlength="500" data-bind="before" placeholder="A message, a long day, walking past the kitchen…">${esc(p.before)}</textarea></div></details>`,
    `<span class="spacer"></span><button class="btn calm" data-act="p-done" ${p.choice ? '' : 'disabled'}>Done</button>`];
  // done
  const drop = p.u1 && p.u2 && p.u2 < p.u1;
  return ['🌊 Well done', `<div class="kind-box">${drop ? `<p><b>The urge went from ${p.u1} to ${p.u2}.</b></p>` : ''}
    <p>${p.choice === 'craft' ? 'Enjoy your crafting. Put on some music, settle in, and let your hands take over. It\'s noted as crafting for today.' : p.choice === 'enjoy' ? 'Enjoy it: sit down, take your time, and taste it. When it\'s done, it\'s done. No guilt needed.' : `Good choice${p.alt ? `: ${esc(p.alt.toLowerCase())}` : ''}. If the urge comes back, that's normal. You can pause again.`}</p>
    <p>Stopping to notice is the skill. Whatever you chose is okay.</p></div>
    <div class="field"><span class="lab">What helped, even a little?</span><div class="chips">${HELPS.map(([id, e, l]) => `<button class="chip calm ${(p.helped || []).includes(id) ? 'on' : ''}" data-act="p-helped" data-v="${id}" aria-pressed="${(p.helped || []).includes(id)}">${e} ${esc(l)}</button>`).join('')}</div><p class="hint">I'll remember, and remind you next time.</p></div>`,
    '<span class="spacer"></span><button class="btn calm" data-act="close">Close</button>'];
}
function savePause() {
  const p = sheet.p, d = dayOf(keyOf(today()), true);
  d.pauses = d.pauses || [];
  const i = d.pauses.findIndex(x => x.id === p.id);
  if (i >= 0) d.pauses[i] = { ...p }; else d.pauses.push({ ...p });
  sheet.saved = true; save(); render();
}
function startTimer() {
  sheet.startAt = Date.now(); sheet.endAt = sheet.startAt + sheet.dur * 60000;
  renderSheet(); tick(); timer = setInterval(tick, 250);
}
function stopTimer() { if (timer) clearInterval(timer); timer = null; }
function tick() {
  if (!sheet || sheet.kind !== 'pause' || sheet.step !== 'surf') return stopTimer();
  const now = Date.now(), left = Math.max(0, sheet.endAt - now), el = now - sheet.startAt;
  sheet.p.mins = Math.round(el / 6000) / 10;
  const l = $('#pz-left'), b = $('#pz-breath'), pr = $('#pz-prompt');
  if (l) l.textContent = `${Math.floor(left / 60000)}:${pad(Math.floor(left / 1000) % 60)}`;
  if (b) b.textContent = el % 10000 < 4000 ? 'Breathe in' : 'Breathe out';
  if (pr) { const w = WAYS[sheet.p.way], L = w && w[3] ? w[3] : SURF_PROMPTS, t = L[Math.floor(el / 20000) % L.length]; if (pr.textContent !== t) pr.textContent = t; }
  if (!left) { stopTimer(); sheet.p.mins = sheet.dur; sheet.step = 'choose'; renderSheet(); }
}

// Kind reset after eating more than wanted.
function openReset() { openSheet({ kind: 'reset', step: 'what', r: { id: uid(), at: keyOf(ui.date) === keyOf(today()) ? nowHM() : '20:00', triggers: [], needs: [], note: '', kind: '' }, line: KIND_LINES[Math.floor(Math.random() * KIND_LINES.length)] }); }
function resetSheet() {
  const r = sheet.r, st = sheet.step;
  const chips = (list, sel, act) => `<div class="chips">${list.map(([id, l]) => `<button type="button" class="chip ${sel.includes(id) ? 'on' : ''}" data-act="${act}" data-v="${id}" aria-pressed="${sel.includes(id)}">${esc(l)}</button>`).join('')}</div>`;
  if (st === 'what') return ['💚 Kind reset', `<p class="lead">Thanks for being honest with yourself. This happens to everyone, and noticing it is the important part.</p>
    <div class="field"><span class="lab">What was going on before?</span>${chips(TRIGGERS, r.triggers, 'r-trig')}</div>
    <div class="field"><label for="r-time">Around what time?</label><input class="input" type="time" id="r-time" value="${esc(r.at || '')}" data-bind="at"></div>
    <div class="field"><label for="r-note">Anything else? <span style="font-weight:400">(optional)</span></label><textarea class="input" id="r-note" maxlength="500" data-bind="note">${esc(r.note)}</textarea></div>`,
    '<span class="spacer"></span><button class="btn primary" data-act="r-next" data-to="need">Next</button>'];
  if (st === 'need') return ['💚 What did you need?', `<p class="lead">Overeating is often a way of looking after a need. What were you looking for in that moment?</p>${chips(NEEDS, r.needs, 'r-need')}
    ${r.needs.length && !r.needs.includes('food') && !r.needs.includes('unsure') ? `<p class="hint">Next time that need shows up, a Pause can help you find another way to meet it, or to eat on purpose.</p>` : ''}`,
    '<button class="btn" data-act="r-next" data-to="what">Back</button><span class="spacer"></span><button class="btn primary" data-act="r-next" data-to="next">Next</button>'];
  if (st === 'next') {
    const d = state.days[keyOf(ui.date)] || {}, t = toMin(r.at) ?? nowMin();
    const nm = keyOf(ui.date) === keyOf(today()) ? activeMeals(d).find(m => m.on && !(d.meals && d.meals[m.id]) && toMin(m.time) > t) : null;
    return ['💚 One kind thing', `${nm ? `<div class="soft-box">Your next meal is <b>${esc(nm.name.toLowerCase())}</b> around ${nm.time}. Keep it as normal, with no skipping and no making up for it. Skipping now often leads to the next round.</div>` : `<div class="soft-box">Tomorrow starts with a normal breakfast, with no skipping and no making up for it.</div>`}
      <div class="field"><label for="r-kind">One kind thing for the rest of today</label><input class="input" id="r-kind" maxlength="300" value="${esc(r.kind)}" data-bind="kind" placeholder="Something small and doable"></div>
      <div class="chips">${KIND_NEXT.map(x => `<button type="button" class="chip" data-act="r-kind" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>`,
      '<button class="btn" data-act="r-next" data-to="need">Back</button><span class="spacer"></span><button class="btn primary" data-act="r-done">Done</button>'];
  }
  const extra = [];
  if (r.triggers.includes('ruined')) extra.push('That "the day is ruined anyway" thought has a name: the what-the-hell effect. The day isn\'t ruined. It simply carries on.');
  if (r.triggers.includes('restrict') || r.triggers.includes('skipped')) extra.push('Holding back or skipping meals tends to come back later as an urge. The fix is regular meals, not more control.');
  if (r.triggers.includes('shortnight')) extra.push('Tiredness makes food louder. That\'s your body, not a lack of willpower. Tonight, sleep is the kind thing.');
  return ['💚 Done', `<div class="kind-box"><p>${esc(sheet.line)}</p>${extra.map(x => `<p>${esc(x)}</p>`).join('')}${r.kind ? `<p>Your kind thing: <b>${esc(r.kind)}</b></p>` : ''}</div>`,
    '<span class="spacer"></span><button class="btn primary" data-act="close">Close</button>'];
}

/* ---------- Mood check-ins (How We Feel style) ---------- */
// Feelings you added to a meal or something in between, as entries for the Mood list. Tapping one opens that meal.
function mealFeels(d) {
  const out = [];
  for (const [slot, e] of Object.entries(d.meals || {})) { const m = mealDef(slot); if ((e.moods || []).length) out.push({ id: 'meal-' + slot, at: e.at || (m && m.time) || '', emotions: e.moods, meal: `${m ? m.ico + ' ' + m.name : '🍽️ Meal'}`, open: `data-act="log" data-slot="${esc(slot)}"` }); }
  for (const e of d.extra || []) if ((e.moods || []).length) out.push({ id: 'extra-' + e.id, at: e.at || '', emotions: e.moods, meal: '🍪 In between', open: `data-act="extra-edit" data-id="${esc(e.id)}"` });
  return out;
}
function moodCard(d) {
  const cs = [...(d.checkins || []), ...mealFeels(d)].sort((a, b) => (a.at || '').localeCompare(b.at || ''));
  let h = `<section class="card"><h2>Mood <small>${cs.length ? plural(cs.length, 'entry', 'entries') : ''}</small></h2>`;
  if (cs.some(c => c.emotions.some(w => EMO[w]))) { h += '<div class="moodmap" id="moodmap"></div>'; viz.mood = cs; }
  for (const c of cs) {
    if (c.meal) { h += `<div class="ci-row"><span class="ci-dots">${c.emotions.slice(0, 3).map(w => `<i class="qdot" style="background:${emoColor(w)};margin:0"></i>`).join('')}</span>
      <button class="mbody" ${c.open}><b>${esc(c.at)}</b> ${esc(c.emotions.map(emoLabel).join(', '))}<small>${esc(c.meal)} · Eating</small></button></div>`; continue; }
    const tags = [...c.people, ...c.places, ...c.events];
    h += `<div class="ci-row"><span class="ci-dots">${c.emotions.slice(0, 3).map(w => `<i class="qdot" style="background:${emoColor(w)};margin:0"></i>`).join('')}</span>
      <button class="mbody" data-act="checkin" data-id="${esc(c.id)}"><b>${esc(c.at || '')}</b> ${esc(c.emotions.map(emoLabel).join(', ') || 'Check-in')}
      ${tags.length ? `<small>${esc(tags.join(' · '))}</small>` : ''}${c.note ? `<small>📝 ${esc(c.note.length > 80 ? c.note.slice(0, 80) + '…' : c.note)}</small>` : ''}</button></div>`;
  }
  return h + `<button class="btn ${cs.length ? 'sm' : 'block'}" data-act="checkin" style="${cs.length ? 'margin-top:6px' : ''}">💭 How are you feeling?</button></section>`;
}
function openCheckin(id) {
  const k = keyOf(ui.date), d = state.days[k] || {}, isToday = k === keyOf(today());
  const c = id ? (d.checkins || []).find(x => x.id === id) : null;
  openSheet({ kind: 'checkin', k, existing: !!c, quad: null,
    c: c ? JSON.parse(JSON.stringify(c)) : { id: uid(), at: isToday ? nowHM() : '12:00', emotions: [], people: [], places: [], events: [], note: '' } });
}
function checkinSheet() {
  const c = sheet.c;
  const tagRow = (f, list) => { const all = [...new Set([...list, ...c[f]])]; return `<div class="chips">${all.map(v => `<button type="button" class="chip ${c[f].includes(v) ? 'on' : ''}" data-act="ci-tag" data-f="${f}" data-v="${esc(v)}" aria-pressed="${c[f].includes(v)}">${esc(v)}</button>`).join('')}</div>`; };
  return ['💭 How are you feeling?', `<div class="field"><span class="lab">Energy and pleasantness</span>${moodPicker(c.emotions)}</div>
    <div class="field"><span class="lab">Who were you with?</span>${tagRow('people', PEOPLE)}</div>
    <div class="field"><span class="lab">Where were you?</span>${tagRow('places', PLACES)}</div>
    <div class="field"><span class="lab">What were you doing?</span>${tagRow('events', EVENTS)}</div>
    <div class="field"><label for="ci-note">Note <span style="font-weight:400">(private, never shared)</span></label><textarea class="input" id="ci-note" maxlength="3000" data-bind="note">${esc(c.note)}</textarea></div>
    <div class="field"><label for="ci-at">Time</label><input class="input" type="time" id="ci-at" value="${esc(c.at || '')}" data-bind="at"></div>`,
    `${sheet.existing ? '<button class="btn" data-act="ci-del">Remove</button>' : ''}<span class="spacer"></span><button class="btn primary" data-act="ci-save" ${c.emotions.length || c.note.trim() ? '' : 'disabled'}>Save</button>`];
}
function saveCheckin() {
  const c = normCheckin(sheet.c); if (!c) return toast('Pick a feeling or write a note first.');
  const d = dayOf(sheet.k, true); d.checkins = d.checkins || [];
  const i = d.checkins.findIndex(x => x.id === c.id); if (i >= 0) d.checkins[i] = c; else d.checkins.push(c);
  save(); closeSheet(); render(); toast('Check-in saved');
}

/* ---------- Movement ---------- */
function moveWeek(mon) {
  const S = state.settings; let sport = 0, walk = false, mins = 0;
  for (let i = 0; i < 7; i++) {
    const k = keyOf(addDays(mon, i)), d = state.days[k] || {};
    for (const m of d.moves || []) {
      mins += m.mins || 0;
      if (m.type === 'sport' || (m.type === 'other' && m.mins >= 20)) sport++;
      if (m.type === 'walk' && i >= 5 && (m.mins || 0) >= S.move.walkMins) walk = true;
    }
  }
  return { sport, walk, mins };
}
const chWeek = (id, mon) => Array.from({ length: 7 }, (_, i) => keyOf(addDays(mon, i))).filter(k => (state.days[k] && state.days[k].ch || []).includes(id)).length;
function moveTodayCard(k, d, isToday) {
  const S = state.settings, mon = mondayOf(ui.date), mw = moveWeek(mon), dow = (ui.date.getDay() + 6) % 7;
  const ms = d.moves || [];
  let h = `<section class="card"><h2>Movement <small>this week: sport ${mw.sport} of ${S.move.sportMin}+${mw.walk ? ' · weekend walk ✓' : ''}</small></h2>`;
  for (const m of ms) h += `<div class="ci-row"><span aria-hidden="true">${m.type === 'walk' ? '🚶' : '🏃'}</span><button class="mbody" data-act="move-log" data-id="${esc(m.id)}"><b>${esc(m.label)}</b>${m.mins ? ` · ${m.mins} min` : ''}${m.feel ? ` · ${['', '😮‍💨', '🙂', '🤩'][m.feel]}` : ''}</button></div>`;
  if (isToday && !ms.length) {
    let tip = '';
    if (dow >= 5 && !mw.walk) tip = `It's the weekend: a good walk of ${S.move.walkMins}+ minutes today?`;
    else if (dow < 5 && mw.sport < S.move.sportMin) { const left = S.move.sportMin - mw.sport, daysLeft = 5 - dow; tip = left >= daysLeft ? 'Sport today would cover your minimum for the week.' : `${plural(left, 'sport session')} to go for your minimum this week. No rush.`; }
    if (tip) h += `<p class="hint" style="margin:0 0 8px">${esc(tip)}</p>`;
  }
  h += `<button class="btn ${ms.length ? 'sm' : 'block'}" data-act="move-log" style="${ms.length ? 'margin-top:6px' : ''}">🏃 I moved</button>`;
  const act = S.challenges.map(id => CH[id]).filter(Boolean);
  h += `<div class="ch-head"><b>🌱 Small steps</b><button class="btn sm" data-act="ch-pick">${act.length ? '🔄 Change' : '＋ Pick some'}</button></div>`;
  if (act.length) {
    h += `<div style="margin-top:4px">${act.map(c => { const done = (d.ch || []).includes(c.id), n = chWeek(c.id, mon);
      return `<div class="ch-row"><span class="ico" aria-hidden="true">${c.ico}</span><span class="mm"><b>${esc(c.title)}</b><small>${n >= c.target ? '<span class="pill-ok">Done this week ✓</span>' : `${n} of ${c.target} this week`}</small></span><button class="check ${done ? 'on' : ''}" data-act="ch-tick" data-id="${c.id}" aria-pressed="${done}" aria-label="${esc(c.title)} done today">✓</button></div>`; }).join('')}</div>`;
  }
  return h + '</section>';
}
function openMove(id) {
  const k = keyOf(ui.view === 'day' ? ui.date : today()), d = state.days[k] || {};
  const m = id ? (d.moves || []).find(x => x.id === id) : null;
  openSheet({ kind: 'move', k, existing: !!m, m: m ? { ...m } : { id: uid(), type: '', label: '', mins: 30, feel: null, at: k === keyOf(today()) ? nowHM() : null } });
}
function moveSheet() {
  const m = sheet.m;
  const chip = (type, v) => `<button type="button" class="chip ${m.type === type && m.label === v ? 'on' : ''}" data-act="mv-type" data-type="${type}" data-v="${esc(v)}">${esc(v)}</button>`;
  return ['🏃 I moved', `<div class="field"><span class="lab">What did you do?</span><div class="chips">${chip('walk', 'Walk')}${SPORTS.map(v => chip('sport', v)).join('')}${chip('other', 'Something else')}</div></div>
    <div class="field"><span class="lab">How long?</span><div class="chips">${[10, 15, 20, 30, 45, 60, 90, 120].map(n => `<button type="button" class="chip ${m.mins === n ? 'on' : ''}" data-act="mv-mins" data-v="${n}">${n} min</button>`).join('')}</div></div>
    <div class="field"><span class="lab">How did it feel? <span style="font-weight:400">(optional)</span></span><div class="chips">${[[1, '😮‍💨 Hard work'], [2, '🙂 Good'], [3, '🤩 Great']].map(([v, l]) => `<button type="button" class="chip ${m.feel === v ? 'on' : ''}" data-act="mv-feel" data-v="${v}">${l}</button>`).join('')}</div></div>`,
    `${sheet.existing ? '<button class="btn" data-act="mv-del">Remove</button>' : ''}<span class="spacer"></span><button class="btn primary" data-act="mv-save" ${m.type ? '' : 'disabled'}>Save</button>`];
}
function saveMove() {
  const m = normMove(sheet.m), d = dayOf(sheet.k, true); d.moves = d.moves || [];
  const i = d.moves.findIndex(x => x.id === m.id); if (i >= 0) d.moves[i] = m; else d.moves.push(m);
  save(); closeSheet(); render(); toast(m.type === 'walk' ? 'Walk saved. Nice.' : 'Saved. Well done for moving.');
}
function chPickSheet() {
  const S = state.settings, mine = S.challenges.map(id => CH[id]).filter(Boolean);
  return ['🌱 Your small steps', `<p class="lead">Choose up to three. Each has a gentle weekly target, and missing a day never breaks anything.</p>
    <h3 class="pom-h">Chosen <small>${mine.length} of 3</small></h3>
    ${mine.length ? mine.map(c => `<div class="ch-mine"><span class="e">${c.ico}</span><span class="t">${esc(c.title)}<small>${c.target}× a week</small></span><button class="btn sm" data-act="ch-toggle" data-id="${c.id}">✕ Remove</button></div>`).join('') : '<p class="muted">Nothing chosen yet. Add one below.</p>'}
    ${mine.length >= 3 ? '<p class="hint">You have three. Adding another swaps out the oldest one.</p>' : ''}
    ${CH_GROUPS.map(([g, gl]) => `<h3 class="pom-h">${gl}</h3>${CHALLENGES.filter(c => c.g === g && !S.challenges.includes(c.id)).map(c => `<div class="ch-opt"><span class="e">${c.ico}</span><span class="t">${esc(c.title)}<small>${c.target}× a week${c.hint ? ` · ${esc(c.hint)}` : ''}</small></span><button class="btn sm primary" data-act="ch-toggle" data-id="${c.id}">＋ Add</button></div>`).join('')}`).join('')}`,
    '<span class="spacer"></span><button class="btn primary" data-act="close">Done</button>'];
}
// The same nine squares for everyone in a given month, shuffled by the month.
function bingoSquares(mk) {
  let seed = [...mk].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const a = BINGO.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  const c = BINGO_CRAFT.slice(); for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
  const out = [...a.slice(0, 6), 'Craft something outside', ...c.slice(0, 2)];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const bingoLines = b => { const n = LINES.filter(l => l.every(i => b[i])).length; return Object.keys(b).length === 9 ? 8 : n; };
function renderMove() {
  const S = state.settings, mon = mondayOf(today()), mw = moveWeek(mon), tk = keyOf(today());
  const strip = Array.from({ length: 7 }, (_, i) => { const dt = addDays(mon, i), k = keyOf(dt), ms = (state.days[k] || {}).moves || [], fut = k > tk;
    return `<div class="mv-day ${ms.length ? 'on' : ''} ${k === tk ? 'today' : ''} ${fut ? 'fut' : ''}"><small>${esc(dfmt(dt, { weekday: 'narrow' }))}</small><span>${ms.length ? (ms.some(m => m.type !== 'walk') ? '🏃' : '🚶') : ''}</span></div>`; }).join('');
  let h = `<div class="jr-head pg-head"><button class="pg-back" data-act="nav" data-view="day" aria-label="Back to Today">‹</button><h2 class="jr-t">Move</h2></div><button class="mv-big" data-act="move-log"><span>🏃</span><b>I moved</b><small>a walk, sport, stairs: it all counts</small></button>
    <section class="card"><h2>This week <small>${mw.mins} min</small></h2><div class="mv-strip">${strip}</div>
    <p class="hint" style="margin:8px 0 0">Sport ${mw.sport}× (aim ${S.move.sportMin} to ${S.move.sportGoal}) · weekend walk ${mw.walk ? '✓' : 'not yet'}</p>`;
  const rows = [];
  for (let i = 0; i < 7; i++) { const k = keyOf(addDays(mon, i)); for (const m of (state.days[k] || {}).moves || []) rows.push(`<div class="ci-row"><span aria-hidden="true">${m.type === 'walk' ? '🚶' : '🏃'}</span><span class="mbody"><b>${esc(dfmt(parseKey(k), { weekday: 'short' }))}</b> ${esc(m.label)}${m.mins ? ` · ${m.mins} min` : ''}</span></div>`); }
  h += rows.length ? `<details class="mv-list"><summary>What you logged (${rows.length})</summary>${rows.join('')}</details>` : '';
  h += '</section>';

  const act = S.challenges.map(id => CH[id]).filter(Boolean);
  h += `<section class="card"><h2>Small steps <small>up to 3 at a time</small></h2>${act.map(c => { const n = chWeek(c.id, mon), done = ((state.days[tk] || {}).ch || []).includes(c.id);
    const weeks = new Set(Object.keys(state.days).filter(k => (state.days[k].ch || []).includes(c.id)).map(k => keyOf(mondayOf(parseKey(k))))).size;
    return `<div class="ch-row"><span class="ico" aria-hidden="true">${c.ico}</span><span class="mm"><b>${esc(c.title)}</b><small>${n >= c.target ? '<span class="pill-ok">Done this week ✓</span>' : `${n} of ${c.target} this week`}${weeks > 1 ? ` · practised in ${weeks} weeks` : ''}</small></span><button class="check ${done ? 'on' : ''}" data-act="ch-tick" data-id="${c.id}" aria-pressed="${done}" aria-label="${esc(c.title)} done today">✓</button></div>`; }).join('') || '<p class="muted">No small steps chosen yet.</p>'}
    <button class="btn sm" data-act="ch-pick" style="margin-top:8px">Choose small steps</button></section>`;

  const mk = tk.slice(0, 7), b = state.bingo[mk] || {}, sq = bingoSquares(mk), lines = bingoLines(b);
  h += `<details class="card set-more mv-more"${ui.mvMore ? ' open' : ''}><summary>${partOn('bingo') ? 'Bingo and weight' : 'Weight'}</summary>`;
  if (partOn('bingo'))   h += `<section class="card"><h2>${esc(dfmt(today(), { month: 'long' }))} bingo <small>${lines ? (lines === 8 ? 'full card 🎉' : plural(lines, 'line')) : `${Object.keys(b).length} of 9`}</small></h2>
    <div class="bingo">${sq.map((t, i) => `<button class="${b[i] ? 'on' : ''}" data-act="bingo" data-i="${i}" aria-pressed="${!!b[i]}">${esc(t)}</button>`).join('')}</div>
    <p class="hint">A new card every month. Nothing to lose: whatever you tick is a win.</p></section>`;

  // Monthly weight trend only: averages per month, never a daily number.
  const byM = {}; for (const w of state.weights) (byM[w.d.slice(0, 7)] = byM[w.d.slice(0, 7)] || []).push(w.kg);
  const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(today().getFullYear(), today().getMonth() - 11 + i, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; });
  const pts = months.map((m, i) => [i, byM[m] ? avg(byM[m]) : null]).filter(x => x[1] != null);
  let chart = '<p class="muted" style="font-size:14px">No measurements yet.</p>';
  if (pts.length) {
    const lo = Math.min(...pts.map(p => p[1])) - 1, hi = Math.max(...pts.map(p => p[1])) + 1, W = 320, H = 110, x = i => 14 + i * (W - 28) / 11, y = v => 10 + (hi - v) / (hi - lo) * (H - 34);
    chart = `<svg class="wchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Monthly average weight, last 12 months">
      <polyline fill="none" stroke="var(--calm)" stroke-width="2.5" stroke-linejoin="round" points="${pts.map(p => `${x(p[0])},${y(p[1])}`).join(' ')}"/>
      ${pts.map(p => `<circle cx="${x(p[0])}" cy="${y(p[1])}" r="3.5" fill="var(--calm)"><title>${esc(months[p[0]])}: ${p[1].toFixed(1)} kg</title></circle>`).join('')}
      ${months.map((m, i) => `<text x="${x(i)}" y="${H - 4}" text-anchor="middle">${esc(dfmt(new Date(+m.slice(0, 4), +m.slice(5) - 1, 1), { month: 'narrow' }))}</text>`).join('')}</svg>
      ${pts.length >= 2 ? `<p class="hint">Monthly average now ${pts[pts.length - 1][1].toFixed(1)} kg, ${(() => { const dlt = pts[pts.length - 1][1] - pts[pts.length - 2][1]; return Math.abs(dlt) < 0.3 ? 'about the same as the month before' : `${Math.abs(dlt).toFixed(1)} kg ${dlt < 0 ? 'lower' : 'higher'} than the month before`; })()}.</p>` : ''}`;
  }
  h += `<section class="card"><h2>Weight <small>monthly trend</small></h2>${chart}
    <p class="hint">Only monthly averages are shown, on purpose: day-to-day numbers mostly measure water, not you.</p>
    <div class="inline" style="margin-top:8px"><input class="input" type="date" id="w-date" value="${tk}" max="${tk}" aria-label="Date"><input class="input kcal-in" id="w-kg" inputmode="decimal" placeholder="kg" aria-label="Weight in kg"><button class="btn" data-act="w-add">Add</button></div></section>`;
  h += '</details>';
  return h;
}

