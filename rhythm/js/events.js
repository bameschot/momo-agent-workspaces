'use strict';
state = load();
/* ---------- Events ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  const act = t.dataset.act, S = state.settings;
  if (act !== 'plus' && e.target.closest('#plus-root')) { closePlus(); if (act !== 'plus-close' && ui.view !== 'day' && ['fold-open'].includes(act)) { ui.view = 'day'; ui.date = today(); } }
  if (act === 'fold-open' && ui.view !== 'day') { ui.view = 'day'; ui.date = today(); }
  if (act === 'backdrop') { if (e.target === t) closeSheet(); return; }
  // Undo for every tick: remember today before a tick-type action, and offer to put it back.
  const UNDO = { 'ch-tick': 'Step', wind: 'Wind-down', morn: 'Morning', 'ev-tick': 'Logged', bingo: 'Bingo', 'p-helped': null, enough: null, 'trio-tog': null, 'rt-tick': 'Routine' };
  const undoSnap = act in UNDO && UNDO[act] ? JSON.stringify(state.days) : null;
  if (undoSnap) setTimeout(() => { if (JSON.stringify(state.days) === undoSnap) return; toast(`✓ ${UNDO[act]}`, { label: 'Undo', fn: () => { state.days = JSON.parse(undoSnap); save(); render(); if (sheet) { sheet.keepScroll = true; renderSheet(); } } }); }, 30);
  switch (act) {
    case 'nav': { const v = t.dataset.view; ui.view = v; if (v === 'food') ui.date = today(); ui.delArmed = false; render(); window.scrollTo(0, 0); break; }
    case 'jr-jump': jrScroll(t.dataset.to); break;
    case 'jr-subj': ui.jrSubj = t.dataset.v || null; render(); window.scrollTo({ top: 0 }); break;
    case 'yb': ui.yb = t.dataset.v; render(); break;
    case 'set-tab': ui.setTab = t.dataset.v; render(); window.scrollTo(0, 0); break;
    case 'day-prev': ui.date = addDays(ui.date, -1); render(); break;
    case 'day-next': if (keyOf(ui.date) < keyOf(today())) ui.date = addDays(ui.date, 1); render(); break;
    case 'day-today': ui.date = today(); render(); break;
    case 'goto-day': ui.date = parseKey(t.dataset.k); ui.view = 'day'; render(); window.scrollTo(0, 0); break;
    case 'wk-prev': ui.weekOf = addDays(ui.weekOf, -7); render(); break;
    case 'wk-next': ui.weekOf = addDays(ui.weekOf, 7); render(); break;
    case 'wk-today': ui.weekOf = mondayOf(today()); render(); break;
    case 'intro-ok': S.introSeen = true; save(); render(); break;
    case 'import-dismiss': S.importOffer = 'dismissed'; save(); render(); break;
    case 'import-cal': { const o = readCalorieLocal(); if (o) doImportCalorie(o); else toast('No Calorie tracker data found in this browser.'); break; }
    case 'log': openMeal(t.dataset.slot); break;
    case 'extra': openMeal('extra'); break;
    case 'extra-edit': openMeal('extra', t.dataset.id); break;
    case 'tick': {
      const k = keyOf(ui.date), slot = t.dataset.slot, d = dayOf(k, true); d.meals = d.meals || {};
      d.meals[slot] = { id: uid(), at: k === keyOf(today()) ? nowHM() : mealDef(slot).time, items: [], hb: null, fa: null, moods: [], note: '', quick: true };
      save(); render();
      toast(`${mealDef(slot).name} eaten`, { label: 'Undo', fn: () => { const dd = state.days[k]; if (dd && dd.meals) delete dd.meals[slot]; cleanDay(k); save(); render(); } });
      break;
    }
    case 'del-moment': {
      const k = keyOf(ui.date), d = state.days[k]; if (!d || !d[t.dataset.type]) break;
      const arr = d[t.dataset.type], i = arr.findIndex(x => x.id === t.dataset.id); if (i < 0) break;
      const [gone] = arr.splice(i, 1), type = t.dataset.type; cleanDay(k); save(); render();
      toast('Removed', { label: 'Undo', fn: () => { const dd = dayOf(k, true); (dd[type] = dd[type] || []).push(gone); save(); render(); } });
      break;
    }
    case 'reset': openReset(); break;
    case 'quad': sheet.quad = t.dataset.v || null; sheet.zoom = !!sheet.quad; sheet.keepScroll = true; renderSheet(); break;
    case 'checkin': openCheckin(t.dataset.id); break;
    case 'ci-tag': { const f = t.dataset.f, v = t.dataset.v, c = sheet.c; c[f] = c[f].includes(v) ? c[f].filter(x => x !== v) : [...c[f], v]; sheet.keepScroll = true; renderSheet(); break; }
    case 'ci-save': saveCheckin(); break;
    case 'ci-del': {
      const k = sheet.k, d = state.days[k], c = sheet.c; if (d) { d.checkins = (d.checkins || []).filter(x => x.id !== c.id); cleanDay(k); }
      save(); closeSheet(); render(); toast('Removed', { label: 'Undo', fn: () => { (dayOf(k, true).checkins = dayOf(k, true).checkins || []).push(c); save(); render(); } }); break;
    }
    case 'move-log': openMove(t.dataset.id); break;
    case 'mv-type': sheet.m.type = t.dataset.type; sheet.m.label = t.dataset.v; sheet.keepScroll = true; renderSheet(); break;
    case 'mv-mins': sheet.m.mins = Number(t.dataset.v); sheet.keepScroll = true; renderSheet(); break;
    case 'mv-feel': sheet.m.feel = sheet.m.feel === Number(t.dataset.v) ? null : Number(t.dataset.v); sheet.keepScroll = true; renderSheet(); break;
    case 'mv-save': saveMove(); break;
    case 'mv-del': {
      const k = sheet.k, d = state.days[k], m = sheet.m; if (d) { d.moves = (d.moves || []).filter(x => x.id !== m.id); cleanDay(k); }
      save(); closeSheet(); render(); toast('Removed', { label: 'Undo', fn: () => { (dayOf(k, true).moves = dayOf(k, true).moves || []).push(m); save(); render(); } }); break;
    }
    case 'ch-tick': {
      const k = keyOf(ui.view === 'day' ? ui.date : today()), d = dayOf(k, true), id = t.dataset.id; d.ch = d.ch || [];
      const had = d.ch.includes(id); d.ch = had ? d.ch.filter(x => x !== id) : [...d.ch, id]; cleanDay(k); save();
      const before = chWeek(id, mondayOf(parseKey(k)));
      render(); if (had) toast(`${CH[id].ico} Unticked`); if (!had && before === CH[id].target) { if (pomOn()) pomPop(0, dayGlow(keyOf(today())).g, `${CH[id].ico} ${CH[id].title}: weekly target reached. A sticker for the nook!`, '🏅 New sticker!'); else toast(`${CH[id].ico} Done for this week. Lovely.`); } break;
    }
    case 'trio-tog': {
      const k = keyOf(today()), d = dayOf(k, true), id = t.dataset.id, had = (d.trioOff || []).includes(id);
      d.trioOff = had ? d.trioOff.filter(x => x !== id) : [...(d.trioOff || []), id]; cleanDay(k); save(); render();
      toast(had ? `${TRIO_CHECKS[id][0]} Ticked again` : `${TRIO_CHECKS[id][0]} Unticked. What you logged stays.`, had ? null : { label: 'Undo', fn: () => { const dd = dayOf(k, true); dd.trioOff = (dd.trioOff || []).filter(x => x !== id); cleanDay(k); save(); render(); } }); break;
    }
    case 'ch-pick': openSheet({ kind: 'chpick' }); break;
    case 'ch-toggle': { const S2 = state.settings, id = t.dataset.id; if (S2.challenges.includes(id)) S2.challenges = S2.challenges.filter(x => x !== id); else if (S2.challenges.length < 3) S2.challenges.push(id); else { const old = S2.challenges.shift(); S2.challenges.push(id); toast(`Swapped out ${CH[old].title.toLowerCase()}`); } save(); sheet.keepScroll = true; renderSheet(); render(); break; }
    case 'bingo': {
      const mk = keyOf(today()).slice(0, 7), b = state.bingo[mk] = state.bingo[mk] || {}, i = t.dataset.i, before = bingoLines(b);
      if (b[i]) delete b[i]; else b[i] = keyOf(today());
      if (!Object.keys(b).length) delete state.bingo[mk];
      save(); render(); const after = bingoLines(state.bingo[mk] || {});
      if (after > before) toast(after === 8 ? '🎉 Full card! What a month.' : '🎉 Bingo! A full line.'); break;
    }
    case 'w-add': {
      const kg = Number(String($('#w-kg').value).replace(',', '.')), d = $('#w-date').value;
      if (!isKey(d) || !(kg > 20 && kg < 400)) { toast('Enter a date and a weight in kg.'); break; }
      state.weights.push({ d, kg: Math.round(kg * 10) / 10 }); state.weights.sort((a, b) => a.d.localeCompare(b.d)); save(); render(); toast('Added to your monthly trend'); break;
    }
    case 'lens': ui.lens = t.dataset.v; render(); break;
    case 'wrapped': openWrapped(t.dataset.mk); break;
    case 'finished': openFinished(t.dataset.id); break;
    case 'finished-skip': markProjectShared(t.dataset.id); render(); break;
    case 'finished-send': { const s0 = sheet; if (!s0 || !s0.file) break; const done = () => { markProjectShared(s0.id); closeSheet(); render(); };
      if (navigator.canShare && navigator.canShare({ files: [s0.file] })) navigator.share({ files: [s0.file] }).then(done).catch(err => { if (err && err.name !== 'AbortError') downloadShare(s0, done); }); else downloadShare(s0, done); break; }
    case 'crafted': { const was = (cbDay(keyOf(today())) || { projects: [] }).projects.includes(t.dataset.id); cbToggleCrafted(t.dataset.id).then(ok => { render(); if (ok && !was && !pomOn()) toast('🎨 Crafting noted. Enjoy it!'); else if (!ok) toast('Could not save to Craft. Try opening Craft.'); }); break; }
    case 'yr': ui.year += Number(t.dataset.d); render(); break;
    case 'share': openShare(); break;
    case 'install': if (installEvt) { const e = installEvt; installEvt = null; e.prompt(); e.userChoice.finally(() => render()); } break;
    case 'share-send': sendShare(); break;
    case 'pom-story': openSheet({ kind: 'pom-story' }); break;
    case 'plus': openPlus(); break;
    case 'evening': openEvening(); break;
    case 'ev-next': sheet.step = 'night'; renderSheet(); break;
    case 'ev-wind': sheet.step = sheet.step === 'catch' && eveBodyMissing() ? 'body' : 'wind'; renderSheet(); break;
    case 'sl-set': { sleepSet(t.dataset.k, t.dataset.f, Number(t.dataset.v)); render(); if (sheet) { sheet.keepScroll = true; renderSheet(); } break; }
    case 'sl-ok': { sleepSet(t.dataset.k); render(); if (sheet) { sheet.keepScroll = true; renderSheet(); } break; }
    case 'enough': { const k = keyOf(today()), d = dayOf(k, true); if (d.enough) delete d.enough; else d.enough = true; cleanDay(k); save(); render(); if (d.enough) toast('💛 Getting through counts. Be gentle with yourself tonight.'); break; }
    case 'gp-days': ui.gpFrom = null; ui.gpDays = Number(t.dataset.v) || 14; sheet.keepScroll = true; renderSheet(); break;
    case 'gp-toggle': S.body = !S.body; save(); render(); toast(S.body ? '🩺 Body notes on' : 'Body notes off. What you noted stays.'); break;
    case 'gp-open': openSheet({ kind: 'gplog' }); break;
    case 'cy-open': if (sheet) closeSheet(); ui.view = 'journey'; render(); jrScroll('cycle'); break;
    case 'cy-toggle': S.cycle = S.cycle !== true; save(); render(); toast(S.cycle ? '🩸 Cycle on' : 'Cycle off. What you noted stays.'); break;
    case 'cy-set': { const k = t.dataset.k || keyOf(today()), d = dayOf(k, true), v = Number(t.dataset.v); if (d.period === v) delete d.period; else d.period = v; cleanDay(k); save(); render(); if (sheet) { sheet.keepScroll = true; renderSheet(); } break; }
    case 'cy-day': ui.cyK = t.dataset.k; sheet.keepScroll = true; renderSheet(); break;
    case 'cy-log': ui.cyK = null; openSheet({ kind: 'cyclelog' }); break;
    case 'story-read': if (!t.closest('details').open) storyRead(keyOf(today())); break;
    case 'story-open': storyRead(keyOf(today())); ui.storyI = null; openSheet({ kind: 'story' }); break;
    case 'story-go': ui.storyI = Number(t.dataset.v); renderSheet(); break;
    case 'gp-sum': openSheet({ kind: 'gpsum' }); break;
    case 'gp-set': { const d = dayOf(keyOf(today()), true), g = d.gp = d.gp || {}, f = t.dataset.f, v = Number(t.dataset.v); if (g[f] === v) delete g[f]; else g[f] = v; if (!Object.keys(g).length) delete d.gp; save(); render(); if (sheet) { sheet.keepScroll = true; renderSheet(); } break; }
    case 'gp-copy': { const txt = gpSummaryText(); (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Copied. Paste it in a message or email.')).catch(() => { if (navigator.share) navigator.share({ text: txt }).catch(() => {}); }); break; }
    case 'gp-print': { let pr = document.getElementById('print-root'); if (!pr) { pr = document.createElement('div'); pr.id = 'print-root'; document.body.append(pr); } pr.innerHTML = gpSummaryHtml().html; window.print(); break; }
    case 'ev-tick': {
      const w = t.dataset.what, v = t.dataset.v, k = keyOf(today()), d = dayOf(k, true), at = nowHM();
      if (w === 'meal') { const m = state.settings.meals.find(x => x.id === v); (d.meals = d.meals || {})[v] = { id: uid(), at: m ? m.time : at, items: [], moods: [], note: '', quick: true }; }
      else if (w === 'mood') { (d.checkins = d.checkins || []).push({ id: uid(), at, emotions: [v && EMO[v] ? v : 'calm'], people: [], places: [], events: [], note: '' }); }
      else if (w === 'gpfog') { (d.gp = d.gp || {}).fogPM = Number(v) || 3; }
      else if (w === 'move') { (d.moves = d.moves || []).push({ id: uid(), type: 'other', label: 'Moved', mins: 0, at }); }
      else if (w === 'craft') { cbToggleCrafted(v).then(() => { render(); if (sheet && sheet.kind === 'evening') renderSheet(); }); }
      if (w !== 'craft') { save(); render(); sheet.keepScroll = true; renderSheet(); }
      toast('✓ Logged'); break;
    }
    case 'ev-go': {
      const w = t.dataset.what;
      if (w === 'craft') { cbToggleCrafted(t.dataset.v).then(() => { render(); if (sheet && sheet.kind === 'evening') renderSheet(); toast('🎨 Crafting noted'); }); break; }
      ui.evBack = true;
      if (w === 'meal') openMeal(t.dataset.v); else if (w === 'mood') openCheckin(); else if (w === 'move') openMove();
      break;
    }
    case 'ev-share': closeSheet(); openShare(); break;
    case 'plus-close': closePlus(); break;
    case 'go-craft': location.href = 'craft.html'; break;
    case 'wx-geo': linkWeatherHere(); break;
    case 'mo': { const [yy, mm] = (ui.mk || keyOf(today()).slice(0, 7)).split('-').map(Number), dt = new Date(yy, mm - 1 + Number(t.dataset.d), 1); ui.mk = keyOf(dt).slice(0, 7); render(); break; }
    case 'm-next': if (sheet.i < sheet.steps.length - 1) { if (sheet.steps[sheet.i] === 'story') { state.companion.stories.forEach(x => { x.seen = true; }); save(); } sheet.i++; renderSheet(); } else { if (sheet.steps.includes('story')) { state.companion.stories.forEach(x => { x.seen = true; }); save(); } closeSheet(); render(); } break;
    case 'craft-done': dayOf(keyOf(today()), true).craftDone = true; save(); render(); break;
    case 'craft-edit': { const d0 = state.days[keyOf(today())]; if (d0) { delete d0.craftDone; cleanDay(keyOf(today())); } save(); render(); break; }
    case 'pom-toggle': S.companion = !S.companion; save(); render(); break;
    case 'share-toggle': S.share.on = !S.share.on; save(); render(); break;
    case 'sl-change': ui.slEdit = t.dataset.k; sheet.keepScroll = true; renderSheet(); break;
    case 'cy-ask': ui.cyAsk = true; if (sheet) { sheet.keepScroll = true; renderSheet(); } else render(); break;
    case 'note-show': ui.noteShow = true; sheet.keepScroll = true; renderSheet(); break;
    case 'gpq-add': { const inp = $('#gpq-in'), v = inp ? str(inp.value, 300) : ''; if (v) { state.gpQs = state.gpQs || []; state.gpQs.push({ id: uid(), t: v, at: keyOf(today()) }); save(); toast('❓ Saved for your GP'); } sheet.keepScroll = true; renderSheet(); break; }
    case 'gpq-del': state.gpQs = (state.gpQs || []).filter(q => q.id !== t.dataset.id); save(); sheet.keepScroll = true; renderSheet(); break;
    case 'food-pick': { const i = Number(t.dataset.i), src = t.dataset.src;
      if (src === 'dish') { const x = state.dishes[i]; if (x && x.rec && !sheet.rec) { ui.rPick = x.id; sheet.keepScroll = true; renderSheet(); break; } if (x) addItem(x.name, x.kcal, 1, x.p); }
      else if (src === 'db') { const f = FOOD_DB[i]; if (f) addItem(f[0], f[4], 1, f[3]); }
      else if (src === 'xdb') { ui.xPick = i; sheet.keepScroll = true; renderSheet(); break; }
      else if (src === 'off') { const o = (ui.offRes || [])[i]; if (o) addItem(o.brand ? `${o.name} (${o.brand})` : o.name, o.kcal, 1, o.p); }
      sheet.input = ''; sheet.keepScroll = true; renderSheet(); break; }
    case 'rpick-add': { const x = state.dishes.find(d => d.id === ui.rPick), s = Number(t.dataset.s); if (x && s > 0) addItem(x.name, x.kcal == null ? null : Math.round(x.kcal * s), 1, servLabel(s)); ui.rPick = null; sheet.keepScroll = true; renderSheet(); break; }
    case 'rpick-back': ui.rPick = null; { const el = $('#food-res'); if (el) el.innerHTML = foodResults(sheet.input); } break;
    case 'rec-new': if (sheet && sheet.kind === 'meal') { sheet.rec = { id: null, name: str(sheet.input, 80), serv: 1, items: [] }; sheet.input = ''; sheet.kcal = ''; ui.xPick = ui.rPick = null; renderSheet(); $('.sheet-body').scrollTop = 0; } else openRecipe(); break;
    case 'rec-edit': openRecipe(t.dataset.id); break;
    case 'rec-cancel': sheet.rec = null; sheet.input = ''; ui.xPick = ui.rPick = null; renderSheet(); break;
    case 'rec-serv': sheet.rec.serv = Math.max(1, Math.min(20, sheet.rec.serv + Number(t.dataset.d))); sheet.keepScroll = true; renderSheet(); break;
    case 'rec-save': { const d = saveRecipe(); if (!d) break;
      if (sheet.kind === 'meal') { sheet.rec = null; sheet.input = ''; ui.xPick = null; addItem(d.name, d.kcal, 1, servLabel(1)); renderSheet(); toast(`🍳 ${d.name} saved and added`); }
      else { closeSheet(); render(); toast(`🍳 ${d.name} saved. Pick it when you log a meal.`); } break; }
    case 'rec-del': { const i = state.dishes.findIndex(d => d.id === sheet.rec.id); if (i >= 0) { const [g] = state.dishes.splice(i, 1); save(); closeSheet(); render(); toast('Meal deleted', { label: 'Undo', fn: () => { state.dishes.splice(i, 0, g); save(); render(); } }); } break; }
    case 'xdb-add': if (xdbAdd(Number(t.dataset.i), t.dataset.g, t.dataset.l)) { sheet.keepScroll = true; renderSheet(); } break;
    case 'xdb-grams': { const inp = $('#xdb-g'); if (xdbAdd(Number(t.dataset.i), inp ? inp.value : '')) { sheet.keepScroll = true; renderSheet(); } else if (inp) { inp.focus(); toast('Type an amount, like 150'); } break; }
    case 'xdb-back': ui.xPick = null; { const el = $('#food-res'); if (el) el.innerHTML = foodResults(sheet.input); } break;
    case 'food-online': foodOnline(sheet.input.trim()); { const el = $('#food-res'); if (el) el.innerHTML = foodResults(sheet.input); } break;
    case 'fd-tab': ui.fdTab = t.dataset.v; render(); window.scrollTo({ top: 0 }); break;
    case 'fd-cat': ui.fdCat = ui.fdCat === t.dataset.v ? null : t.dataset.v; render(); break;
    case 'fd-keep': { const f = FOOD_DB[Number(t.dataset.i)]; if (f && !state.dishes.some(x => x.name.toLowerCase() === f[0].toLowerCase())) { state.dishes.push({ id: uid(), name: f[0], kcal: f[4], slots: [], p: f[3], fav: true }); save(); toast(`⭐ ${f[0]} added to your foods`); } render(); break; }
    case 'fd-keep-x': { const x = xdb()[Number(t.dataset.i)]; if (x && !haveFood(x.name)) { const [l, g] = xPor(x); state.dishes.push({ id: uid(), name: x.name, kcal: xKcal(x, g), slots: [], p: xPorLabel(x, l, g), fav: true }); save(); toast(`⭐ ${x.name} added to your foods`); } render(); break; }
    case 'fd-fav': { const x = state.dishes.find(y => y.id === t.dataset.id); if (x) { if (x.fav) delete x.fav; else x.fav = true; save(); render(); } break; }
    case 'fd-del': { const i = state.dishes.findIndex(y => y.id === t.dataset.id); if (i >= 0) { const [g] = state.dishes.splice(i, 1); save(); render(); toast('Removed', { label: 'Undo', fn: () => { state.dishes.splice(i, 0, g); save(); render(); } }); } break; }
    case 'fd-kcal-toggle': S.showCalories = !S.showCalories; save(); render(); break;
    case 'edit-close': ui.editOpen = false; ui.fold = {}; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); break;
    case 'yarn-toggle': ui.yarnOpen = !ui.yarnOpen; render(); break;
    case 'part': { const P = S.parts = S.parts || {}, p = t.dataset.p, on = P[p] === false; P[p] = on; if (p === 'challenges') { if (!on) { P.chSaved = S.challenges.slice(); S.challenges = []; } else if (!S.challenges.length && P.chSaved) S.challenges = P.chSaved.slice(); } save(); render(); break; }
    case 'fold-open': ui.editOpen = true; ui.fold[t.dataset.fold] = true; render(); { const f = document.querySelector(`details[data-fold=${t.dataset.fold}]`); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'start' }); } break;
    case 'gift-new': openGiftSend(); break;
    case 'gift-pick': { giftSendRead(); sheet.pick = t.dataset.v; sheet.keepScroll = true; renderSheet(); break; }
    case 'gift-send': sendGift(); break;
    case 'gift-copy': navigator.clipboard.writeText(sheet.sent).then(() => toast('Copied'), () => { const ta = $('.gift-text'); if (ta) ta.select(); }); break;
    case 'gift-paste': pasteGift(); break;
    case 'gift-read': { const ta = $('#g-paste'), v = ta ? ta.value : '', g = readGift(v); if (!g) toast('No gift found in that text.'); else if (g.error) toast('This gift needs a newer version of Rhythm.'); else { closeSheet(); takeGift(v); } break; }
    case 'gift-open': openSheet({ kind: 'gift', id: t.dataset.id }); break;
    case 'gift-keep': { const g = (state.gifts || []).find(x => x.id === t.dataset.id); if (g && !g.seen) { g.seen = true; save(); } closeSheet(); render(); break; }
    case 'gift-back': { const g = (state.gifts || []).find(x => x.id === t.dataset.id); if (g && !g.seen) { g.seen = true; save(); render(); } openGiftSend(t.dataset.id); break; }
    case 'gift-del': { const prev = JSON.stringify(state.gifts || []); state.gifts = (state.gifts || []).filter(x => x.id !== t.dataset.id); save(); closeSheet(); render(); toast('Gift removed', { label: 'Undo', fn: () => { state.gifts = JSON.parse(prev); save(); render(); } }); break; }
    case 'wx-link': { const v = str(($('#wx-town') || {}).value, 80); if (v) linkWeather(v); break; }
    case 'wx-unlink': S.weather = null; state.wx = {}; state.wxAt = 0; save(); render(); break;
    case 'couple-send': { const text = `Here's a little page to send me a heart, a walk invite or a little gift back 💞 ${coupleUrl()}`; if (navigator.share) navigator.share({ text }).catch(() => {}); else location.href = 'https://wa.me/?text=' + encodeURIComponent(text); break; }
    case 'pom-nook': openSheet({ kind: 'pom-nook' }); break;
    case 'pom-seen': { const st = state.companion.stories.find(x => !x.seen && x.k === t.dataset.k); if (st) st.seen = true; save(); if (state.companion.stories.some(x => !x.seen)) renderSheet(); else { closeSheet(); render(); } break; }
    case 'oni-rice': case 'oni-nori': { const S = state.settings, f = act === 'oni-rice' ? 'rice' : 'nori', v = t.dataset.v;
      if ((f === 'rice' ? ONI_RICE : ONI_NORI)[v]) { S.oni = { ...oniLook(), [f]: v }; pomImgCache = null; save(); render(); } break; }
    case 'pom-place': { const C = state.companion, id = t.dataset.v; if (POM_ITEM[id]) ui.pomGrp = POM_ITEM[id][3]; C.placed = C.placed.includes(id) ? C.placed.filter(x => x !== id) : [...C.placed, id].slice(-8); save(); render(); if (sheet) { sheet.keepScroll = true; renderSheet(); } break; }
    case 'share-cal': calendarReminder(); break;
    case 'pause': openPause(); break;
    case 'morn': { const k = keyOf(today()), d = dayOf(k, true), i = S.routine.morn[Number(t.dataset.i)]; if (!i) break; d.morn = d.morn || []; d.morn = d.morn.includes(i) ? d.morn.filter(x => x !== i) : [...d.morn, i]; cleanDay(k); save(); if (sheet && sheet.kind === 'morning') { sheet.keepScroll = true; renderSheet(); } else render(); break; }
    case 'morning': openMorning(); break;
    case 'wind': { const d = dayOf(keyOf(today()), true), i = S.routine.wind[Number(t.dataset.i)]; if (!i) break; d.wind = d.wind || []; d.wind = d.wind.includes(i) ? d.wind.filter(x => x !== i) : [...d.wind, i]; cleanDay(keyOf(today())); save(); render(); if (sheet && sheet.kind === 'evening') { sheet.keepScroll = true; renderSheet(); } break; }
    case 'close': closeSheet(); break;
    case 'toast-action': { const fn = $('#toast-root')._action; $('#toast-root').innerHTML = ''; if (fn) fn(); break; }
    // sheet controls
    case 'scale': { const tgt = sheet.kind === 'pause' ? sheet.p : sheet.f, v = Number(t.dataset.v); tgt[t.dataset.name] = tgt[t.dataset.name] === v ? null : v; sheet.keepScroll = true; renderSheet(); break; }
    case 'mood': { const tgt = sheet.kind === 'pause' ? sheet.p : sheet.kind === 'checkin' ? sheet.c : sheet.f, v = t.dataset.v, key = sheet.kind === 'checkin' ? 'emotions' : 'moods'; tgt[key] = tgt[key].includes(v) ? tgt[key].filter(x => x !== v) : [...tgt[key], v].slice(-5); sheet.keepScroll = true; renderSheet(); break; }
    case 'idea-add': addItem(t.dataset.v, ''); sheet.keepScroll = true; renderSheet(); break;
    case 'item-add': addItem(sheet.input, sheet.kcal); sheet.keepScroll = true; renderSheet(); const inp = $('#m-item'); if (inp) inp.focus(); break;
    case 'item-del': curItems().splice(Number(t.dataset.i), 1); sheet.keepScroll = true; renderSheet(); break;
    case 'item-n': { const it = curItems()[Number(t.dataset.i)]; if (it) { const n = (it.n || 1) + Number(t.dataset.d); if (n < 1) curItems().splice(Number(t.dataset.i), 1); else if (n === 1) delete it.n; else it.n = Math.min(50, n); } sheet.keepScroll = true; renderSheet(); break; }
    case 'dish-add': { const x = state.dishes.find(y => y.id === t.dataset.id); if (x && x.rec) { ui.rPick = x.id; ui.xPick = null; sheet.keepScroll = true; renderSheet(); const el = $('#food-res'); if (el) el.scrollIntoView({ block: 'nearest' }); break; } if (x) addItem(x.name, x.kcal, 1); sheet.keepScroll = true; renderSheet(); break; }
    case 'meal-save': saveMeal(); break;
    case 'meal-del': {
      const k = sheet.k, d = state.days[k], slot = sheet.slot, f = sheet.f;
      if (d) { if (slot === 'extra') d.extra = (d.extra || []).filter(x => x.id !== f.id); else if (d.meals) delete d.meals[slot]; cleanDay(k); }
      save(); closeSheet(); render();
      toast('Removed', { label: 'Undo', fn: () => { const dd = dayOf(k, true); if (slot === 'extra') (dd.extra = dd.extra || []).push(f); else (dd.meals = dd.meals || {})[slot] = f; save(); render(); } });
      break;
    }
    case 'p-next': sheet.step = t.dataset.to; if (sheet.step !== 'surf') stopTimer(); renderSheet(); break;
    case 'p-hungry': sheet.p.hungry = t.dataset.v; sheet.step = t.dataset.v === 'yes' ? 'eat' : 'surf'; if (sheet.step === 'eat') { sheet.p.choice = 'eat'; savePause(); } renderSheet(); break;
    case 'p-log': { closeSheet(); ui.date = today(); ui.view = 'day'; render(); const d = state.days[keyOf(today())] || {}; const nm = activeMeals(d).find(m => m.on && !(d.meals && d.meals[m.id]) && Math.abs(toMin(m.time) - nowMin()) <= 90); openMeal(nm ? nm.id : 'extra'); break; }
    case 'p-dur': sheet.dur = Math.min(5, Number(t.dataset.v) || 3); sheet.keepScroll = true; renderSheet(); break;
    case 'p-way': { stopTimer(); sheet.p.way = t.dataset.v; sheet.step = 'surf'; if (sheet.p.hungry == null) sheet.p.hungry = 'no'; startTimer(); break; }
    case 'p-choice': sheet.p.choice = t.dataset.v; if (t.dataset.v !== 'other') sheet.p.alt = ''; sheet.keepScroll = true; renderSheet(); break;
    case 'p-helped': { const h = sheet.p.helped = sheet.p.helped || [], v = t.dataset.v, i = h.indexOf(v); if (i >= 0) h.splice(i, 1); else h.push(v); savePause(); sheet.keepScroll = true; renderSheet(); break; }
    case 'mletter': state.monthLetterSeen = t.dataset.k; save(); render(); openSheet({ kind: 'mletter', k: t.dataset.k }); break;
    case 'letter': state.letterSeen = t.dataset.k; save(); render(); openSheet({ kind: 'letter', k: t.dataset.k }); break;
    case 'p-alt': sheet.p.alt = sheet.p.alt === t.dataset.v ? '' : t.dataset.v; sheet.keepScroll = true; renderSheet(); break;
    case 'p-done': { savePause(); sheet.step = 'done'; renderSheet(); const c = currentProject(); if (sheet.p.choice === 'craft' && c && !((cbDay(keyOf(today())) || {}).projects || []).includes(c.p.id)) cbToggleCrafted(c.p.id).then(() => render()); break; }
    case 'r-trig': case 'r-need': { const f = act === 'r-trig' ? 'triggers' : 'needs', v = t.dataset.v, r = sheet.r; r[f] = r[f].includes(v) ? r[f].filter(x => x !== v) : [...r[f], v]; sheet.keepScroll = true; renderSheet(); break; }
    case 'r-kind': sheet.r.kind = t.dataset.v; renderSheet(); break;
    case 'r-next': sheet.step = t.dataset.to; renderSheet(); break;
    case 'r-done': {
      const r = sheet.r; r.at = isHM(r.at) ? r.at : null;
      const d = dayOf(keyOf(ui.date), true); (d.resets = d.resets || []).push({ ...r });
      save(); sheet.step = 'done'; renderSheet(); render(); break;
    }
    // settings
    case 'set': {
      const n = t.dataset.name; S[n] = t.dataset.v; if (n === 'theme') S.themeChosen = true; save(); render(); break;
    }
    case 'routine-edit': closeSheet(); ui.view = 'settings'; render(); setTimeout(() => { const el = document.getElementById('routines'); if (el) el.scrollIntoView({ behavior: 'smooth' }); }, 50); break;
    case 'rt-del': { const L = S.routine[t.dataset.k]; if (L) { L.splice(Number(t.dataset.i), 1); save(); render(); } break; }
    case 'rt-up': { const L = S.routine[t.dataset.k], i = Number(t.dataset.i); if (L && i > 0) { [L[i - 1], L[i]] = [L[i], L[i - 1]]; save(); render(); } break; }
    case 'rt-add': { const k = t.dataset.k, inp = document.getElementById('rt-new-' + k), v = str(inp && inp.value, 80); if (v && S.routine[k] && !S.routine[k].includes(v) && S.routine[k].length < 15) { S.routine[k].push(v); save(); render(); } break; }
    case 'rt-reset': S.routine[t.dataset.k] = t.dataset.k === 'morn' ? [...MORN] : [...WIND]; save(); render(); break;
    case 'alt-del': S.alts.splice(Number(t.dataset.i), 1); save(); render(); break;
    case 'alt-add': { const v = str($('#alt-new').value, 80); if (v && !S.alts.includes(v)) { S.alts.push(v); save(); render(); } break; }
    case 'export': exportBackup(false); break;
    case 'backup-share': exportBackup(true); break;
    case 'how-pom': ui.howOpen = true; ui.view = 'pom'; render(); window.scrollTo(0, 0); break;
    case 'star': ui.star = t.dataset.id; render(); break;
    case 'preset': { const P = PRESETS[t.dataset.v]; if (P) { P.set(S); save(); const inPlus = !!t.closest('#plus-root'); if (inPlus) closePlus(); render(); toast(`${P.label} mode: ${P.hint}`); } break; }
    case 'rem-ics': downloadReminders(); break;
    case 'auto-restore': autoRestore(t.dataset.k); break;
    case 'auto-dismiss': ui.autoOffer = false; render(); break;
    case 'wipe':
      if (!ui.delArmed) { ui.delArmed = true; render(); setTimeout(() => { ui.delArmed = false; if (ui.view === 'settings') render(); }, 5000); break; }
      { const prev = JSON.stringify(state); state = defaultState(); state.settings.introSeen = true; ui.delArmed = false; save(); render();
        toast('All Rhythm data deleted', { label: 'Undo', fn: () => { state = normalize(JSON.parse(prev)); save(); render(); } }); }
      break;
  }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (sheet && t.dataset.bind) { (sheet.kind === 'pause' ? sheet.p : sheet.kind === 'reset' ? sheet.r : sheet.kind === 'checkin' ? sheet.c : sheet.kind === 'move' ? sheet.m : sheet.f)[t.dataset.bind] = t.value; return; }
  if (sheet && sheet.rec && t.dataset.bindRec) { sheet.rec[t.dataset.bindRec] = t.value; return; }
  if (sheet && t.dataset.bindSheet) { sheet[t.dataset.bindSheet] = t.value; if (t.id === 'm-item') { ui.xPick = ui.rPick = null; const el = $('#food-res'); if (el) el.innerHTML = foodResults(t.value); } return; }
  if (t.id === 'fd-dbq') { ui.fdDbQ = t.value; const el = $('#fd-dbres'); if (el) el.innerHTML = fdDbResults(); return; }
  if (t.id === 'fd-q') { ui.fdQ = t.value; const el = $('#fd-list'); if (el) el.innerHTML = myFoodsList(); return; }
  if (sheet && sheet.kind === 'finished' && t.dataset.finnote !== undefined) { sheet.note = t.value; clearTimeout(sheet._t); sheet._t = setTimeout(makeFinishedImage, 400); return; }
  if (sheet && sheet.kind === 'share' && t.dataset.share) { sheet[t.dataset.share] = t.value; clearTimeout(sheet._t); sheet._t = setTimeout(makeShareImage, 350); return; }
  if (t.dataset.week) {
    const k = keyOf(ui.weekOf); state.weeks[k] = state.weeks[k] || { helped: '', tryNext: '' };
    state.weeks[k][t.dataset.week] = t.value.slice(0, 1000);
    if (!state.weeks[k].helped && !state.weeks[k].tryNext) delete state.weeks[k];
    clearTimeout(t._t); t._t = setTimeout(save, 400);
  }
});
document.addEventListener('change', e => {
  const t = e.target, S = state.settings;
  if (t.dataset.file) return readFile(t, t.dataset.file);
  if (t.dataset.fdkcal) { const x = state.dishes.find(y => y.id === t.dataset.fdkcal); if (x) { x.kcal = clampInt(t.value, 0, 20000); save(); } return; }
  if (t.dataset.gpfrom) { ui.gpFrom = isKey(t.value) ? t.value : null; sheet.keepScroll = true; renderSheet(); return; }
  if (t.dataset.sl) { if (isHM(t.value)) { sleepSet(t.dataset.k, t.dataset.sl, t.value); render(); if (sheet) { sheet.keepScroll = true; renderSheet(); } } return; }
  if (t.dataset.gp) { const d = dayOf(keyOf(today()), true), g = d.gp = d.gp || {}, f = t.dataset.gp; if (f === 'pl' || f === 'ps') { const n = parseInt(t.value, 10); if (n >= 30 && n <= 220) g[f] = n; else delete g[f]; } else if (t.value) g[f] = f === 'note' ? str(t.value, 300) : t.value; else delete g[f]; if (!Object.keys(g).length) delete d.gp; save(); render(); return; }
  if (t.dataset.sharePhoto !== undefined && sheet) { sheet.noPhoto = !t.checked; makeShareImage(); return; }
  if (t.dataset.shareFood !== undefined) { S.share.food = t.checked; save(); makeShareImage(); return; }
  if (t.dataset.meal) {
    const m = S.meals.find(x => x.id === t.dataset.meal); if (!m) return;
    if (t.dataset.f === 'on') m.on = t.checked;
    else if (t.dataset.f === 'name') m.name = str(t.value, 40) || DEFAULT_MEALS.find(x => x.id === m.id).name;
    else if (t.dataset.f === 'time' && isHM(t.value)) m.time = t.value;
    save(); render(); return;
  }
  if (t.dataset.rtk) { const L = S.routine[t.dataset.rtk], i = Number(t.dataset.i), v = str(t.value, 80); if (L && v && i < L.length) { L[i] = v; save(); } return; }
  if (t.dataset.setting) {
    const s = t.dataset.setting;
    if (s === 'gapHours') S.gapHours = clampInt(t.value, 2, 8) || 4;
    else if (s === 'showCalories') S.showCalories = t.checked;
    else if (s === 'windDown.on') S.windDown.on = t.checked;
    else if (s === 'windDown.bed' && isHM(t.value)) S.windDown.bed = t.value;
    else if (s === 'windDown.wake' && isHM(t.value)) S.windDown.wake = t.value;
    else if (s === 'windDown.win') S.windDown.win = [30, 45, 60, 90].includes(+t.value) ? +t.value : 60;
    else if (s === 'share.on') S.share.on = t.checked;
    else if (s === 'companion') S.companion = t.checked;
    else if (s === 'share.reply') S.share.reply = t.checked;
    else if (s === 'pomName') state.companion.name = str(t.value, 24) || POM_DEFAULT_NAME;
    else if (s === 'move.sportMin') { S.move.sportMin = clampInt(t.value, 0, 14) ?? 2; if (S.move.sportGoal < S.move.sportMin) S.move.sportGoal = S.move.sportMin; }
    else if (s === 'move.sportGoal') { S.move.sportGoal = clampInt(t.value, 0, 14) ?? 3; if (S.move.sportGoal < S.move.sportMin) S.move.sportMin = S.move.sportGoal; }
    else if (s === 'move.walkMins') S.move.walkMins = clampInt(t.value, 5, 300) || 30;
    else if (s === 'share.time' && isHM(t.value)) S.share.time = t.value;
    save(); render();
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && sheet) closeSheet();
  if (e.key === 'Enter' && e.target.id === 'xdb-g') { e.preventDefault(); const b = $('[data-act="xdb-grams"]'); if (b) b.click(); }
  if (e.key === 'Enter' && e.target.id === 'm-item') { e.preventDefault(); addItem(sheet.input, sheet.kcal); sheet.keepScroll = true; renderSheet(); const i = $('#m-item'); if (i) i.focus(); }
  if (e.key === 'Enter' && e.target.id === 'alt-new') { e.preventDefault(); const v = str(e.target.value, 80); if (v && !state.settings.alts.includes(v)) { state.settings.alts.push(v); save(); render(); const i = $('#alt-new'); if (i) i.focus(); } }
});
// Pick up changes from another tab, and refresh time-based nudges.
window.addEventListener('storage', e => { if (e.key === STORE && !sheet) { state = load(); render(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !sheet) { render(); fetchWeather(false); readCraftboard().then(c => { cb = c; pomCatchUp(); pomPopPrev = null; if (!sheet) render(); }); } });
window.addEventListener('pageshow', e => { if (e.persisted) readCraftboard().then(c => { cb = c; if (!sheet) render(); }); });
setInterval(() => { if (!sheet && !document.hidden && ui.view === 'day' && !document.activeElement.matches('input,textarea,select')) render(); }, 60000);

readGiftHash();
document.addEventListener('toggle', e => { const f = e.target; if (f.matches && f.matches('details.fold')) ui.fold[f.dataset.fold] = f.open; }, true);
window.addEventListener('hashchange', () => { if (GIFT_RE.test(location.hash)) { readGiftHash(); render(); } });
setTimeout(() => fetchWeather(false), 1500);
setTimeout(() => { if (sheet || ui.view !== 'day') return; if (morningDue()) openMorning(); else if (eveningDue()) openEvening(); }, 900);
{ const hv = location.hash.slice(1); if (hv === 'plus') { history.replaceState(null, '', location.pathname); setTimeout(openPlus, 300); } else if (['day', 'move', 'settings', 'pom', 'food', 'journey'].includes(hv)) { ui.view = hv; history.replaceState(null, '', location.pathname); } }
render();
if (new URLSearchParams(location.search).get('pause')) { history.replaceState(null, '', location.pathname); openPause(); }
else if (new URLSearchParams(location.search).get('sos')) { history.replaceState(null, '', location.pathname); openPause(); sheet.p.way = waysByFit()[0]; sheet.p.hungry = 'no'; sheet.step = 'surf'; startTimer(); }
readCraftboard().then(c => { cb = c; pomCatchUp(); pomPopPrev = null; if (!sheet) render();
  // The daily automatic copy, once Craft is loaded so its projects and photos are included.
  setTimeout(() => autoBackup().then(() => { if (!sheet && ui.view === 'day' && !Object.keys(state.days).length && autoCopies.length) render(); }), 2000); });
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (!sheet) render(); });
window.addEventListener('appinstalled', () => { installEvt = null; if (!sheet) render(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
