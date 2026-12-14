'use strict';
/* ---------- Rendering: Today ---------- */
function render() {
  applyTheme();
  { const ct = document.querySelector('a.tab[href="craft.html"]'); if (ct) ct.hidden = (state.settings.parts || {}).craft === false; }
  document.querySelectorAll('.tab[data-view]').forEach(b => { const on = b.dataset.group === 'journey' ? ui.view === 'journey' : b.dataset.view === ui.view || (b.dataset.view === 'day' && ui.view === 'move'); b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false'); });
  setTimeout(hydrateCbPhotos, 0);
  viz.mood = viz.garden = viz.yarn = viz.web = viz.spiral = viz.waves = null;
  $('#main').innerHTML = (loadIssue.msg ? `<div class="card soft-box">${esc(loadIssue.msg)}</div>` : '') +
    (ui.view === 'day' ? renderDay() : ui.view === 'food' ? renderFood() : ui.view === 'journey' ? renderJourney() : ui.view === 'move' ? renderMove() : ui.view === 'pom' ? renderPomTab() : renderSettings());
  { const fab = $('.pause-fab'); if (fab) fab.hidden = true; }
  pomGlowCheck();
  if (ui.view === 'pom') drawPomMap();
  if (ui.view === 'settings') settingsTabs();
  if (viz.mood) drawMoodMap(viz.mood);
  if (viz.garden) drawGarden(viz.garden);
  if (window.d3) { if (viz.yarn) drawYarn(viz.yarn); if (viz.web) drawWeb(viz.web); if (viz.spiral) drawSpiral(viz.spiral); if (viz.waves) drawWaves(viz.waves); }
}
function applyTheme() { document.documentElement.dataset.look = state.settings.look; const t = state.settings.theme; if (t === 'system') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = t; }

function renderDay() {
  const k = keyOf(ui.date), tk = keyOf(today()), isToday = k === tk, S = state.settings;
  const d = state.days[k] || {};
  let h = isToday ? '' : `<div class="periodbar"><button class="navbtn" data-act="day-prev" aria-label="Previous day">‹</button>
    <div class="period-label"><strong>${isToday ? greeting() : esc(dfmt(ui.date, { weekday: 'long' }))}</strong><small>${esc(dfmt(ui.date, { day: 'numeric', month: 'long', year: ui.date.getFullYear() === today().getFullYear() ? undefined : 'numeric' }))}${state.wx && state.wx[k] ? ` · ${WX_ICON(state.wx[k].c)} ${state.wx[k].t}°` : ''}</small></div>
    <button class="navbtn" data-act="day-next" aria-label="Next day" ${isToday ? 'disabled' : ''}>›</button></div>`;
  if (!isToday) h += `<button class="jump" data-act="day-today">Back to today</button>`;
  if (!S.introSeen) h += introCard();
  else if (S.importOffer !== 'dismissed' && !state.imported && readCalorieLocal()) h += importOfferCard();
  if (isToday && installEvt) h += `<section class="card"><div class="row"><div><b>📲 Put Rhythm on your home screen</b><small class="muted" style="display:block">Opens as its own app, works offline.</small></div><button class="btn primary sm" data-act="install">Install</button></div></section>`;
  if (isToday) return h + todayBody(k, d);
  if (isToday) h += craftHero();
  if ((d.craftPhotos || []).length) h += `<section class="card"><h2>📷 Craft diary</h2><div class="diary">${d.craftPhotos.map(id => `<div class="dph"><img data-cbphoto="${esc(id)}" alt="Craft photo"></div>`).join('')}</div></section>`;
  h += sleepCard(k, d, isToday);
  if (isToday) h += nudgeCard(d);
  h += rhythmCard(d, isToday);
  h += moodCard(d);
  h += yarnCard(k, d);
  h += moveTodayCard(k, d, isToday);
  if (!isToday) h += craftCard(k);
  if (isToday) h += ideaCard();
  h += `<div class="act-row"><button class="btn" data-act="extra">＋ Something in between</button><button class="btn soft" data-act="reset">I ate more than I wanted</button></div>`;
  h += momentsCard(d);
  h += shareCard(d, isToday);
  if (isToday) h += windCard(d);
  return h;
}
function introCard() {
  return `<section class="card intro"><h2>Welcome to Rhythm</h2>
    <p>This isn't a diet app. There's no goal to fail and no foods you're not allowed. It helps with the things that actually break the overeat-and-regret cycle:</p>
    <ul><li><b>Eat regularly</b>: three meals and planned snacks, so hunger never builds up.</li>
    <li><b>Notice</b> how hungry and full you are, and how you feel.</li>
    <li><b>Pause</b> when an urge hits, and let it pass before you choose.</li>
    <li><b>Reset kindly</b> after eating more than you wanted. No making up for it.</li>
    <li><b>Sleep</b>, because short nights make everything harder.</li></ul>
    <div class="btn-row"><button class="btn primary" data-act="intro-ok">Let's start</button></div></section>`;
}
function importOfferCard() {
  return `<section class="card"><h2>Bring your Calorie tracker history?</h2>
    <p>Your meals and dishes from the Calorie tracker can be copied in, so the patterns in Week have more to work with. Treats become normal foods, and calories stay hidden.</p>
    <div class="btn-row"><button class="btn primary" data-act="import-cal">Import</button><button class="btn" data-act="import-dismiss">Not now</button></div></section>`;
}
function sleepCard(k, d, isToday) {
  if (k > keyOf(today())) return '';
  let h = `<section class="card"><h2>${isToday ? 'Last night' : 'That night'}</h2>${sleepForm(k)}`;
  const s = d.sleep;
  if (s && isShort(s) && isToday) h += `<div class="short-night"><b>Short night, so today may feel harder.</b> After little sleep, food looks more rewarding and the brake is weaker, especially in the evening. That's biology, not weakness.
    <ul><li>Have a proper breakfast</li><li>Don't skip your afternoon snack</li><li>Expect stronger urges tonight. Pause is there for you</li><li>Aim for an earlier night if you can</li></ul></div>`;
  return h + '</section>';
}
function nudgeCard(d) {
  const S = state.settings, now = nowMin(), bed = toMin(S.windDown.bed) ?? 1380;
  const meals = activeMeals(d).filter(m => m.on);
  const last = lastAteMin(d);
  const next = meals.find(m => !(d.meals && d.meals[m.id]) && toMin(m.time) >= now - 60 && (last == null || toMin(m.time) > last));
  let msg = '';
  if (last != null && now - last >= S.gapHours * 60 && now < bed - 60) msg = `It's been about ${fmtGap(now - last)} since you last ate. Eating something now keeps hunger from building up and makes the evening calmer.`;
  else if (last == null && meals[0] && now > toMin(meals[0].time) + 120 && now < bed - 60) msg = 'Nothing logged yet today. If you haven\'t eaten, a proper meal now is a kind thing to do.';
  if (!next && !msg) return '';
  return `<section class="card nudge">${next ? `<div class="next"><span class="ico" aria-hidden="true">${next.ico}</span><div><small>Next up</small><b>${esc(next.name)}</b> <span class="muted">around ${next.time}</span></div><button class="btn primary sm" data-act="log" data-slot="${next.id}">Log</button></div>` : ''}${msg ? `<p class="gap">${esc(msg)}</p>` : ''}</section>`;
}
function eatSummary(e) {
  const parts = [];
  if (e.at) parts.push(e.at);
  if (e.items.length) parts.push(e.items.slice(0, 2).map(itemLabel).join(', ') + (e.items.length > 2 ? ` +${e.items.length - 2}` : ''));
  if (e.hb || e.fa) parts.push(`hunger ${e.hb || '–'} → ${e.fa || '–'}`);
  if (e.moods.length) parts.push(e.moods.map(emoLabel).join(', '));
  if (state.settings.showCalories) { const k = e.items.reduce((a, i) => a + itemKcal(i), 0); if (k) parts.push(`${fmt(k)} kcal`); }
  return esc(parts.join(' · ') || 'Eaten');
}
function rhythmCard(d, isToday) {
  const meals = activeMeals(d), now = nowMin();
  const eaten = meals.filter(m => d.meals && d.meals[m.id]).length;
  let h = `<section class="card"><h2>Your rhythm <small>${eaten} of ${meals.length} eaten</small></h2><ul class="meals">`;
  for (const m of meals) {
    const e = d.meals && d.meals[m.id];
    if (e) h += `<li class="meal done"><button class="meal-main" data-act="log" data-slot="${m.id}"><span class="ico" aria-hidden="true">${m.ico}</span><span class="mm"><b>${esc(m.name)}</b><small>${eatSummary(e)}${e.items.length ? '' : ' · <u>add what you ate</u>'}</small></span></button><span class="check on" aria-label="Eaten">✓</span></li>`;
    else {
      const past = !isToday || toMin(m.time) < now - 120;
      h += `<li class="meal"><button class="meal-main" data-act="log" data-slot="${m.id}"><span class="ico" aria-hidden="true">${m.ico}</span><span class="mm"><b>${esc(m.name)}</b><small>${past ? 'Not logged' : 'around ' + m.time}</small></span></button><button class="check" data-act="tick" data-slot="${m.id}" aria-label="Mark ${esc(m.name)} as eaten">✓</button></li>`;
    }
  }
  h += '</ul>';
  if (!meals.length) h += '<p class="muted">No meals in your rhythm. Turn some on in Settings.</p>';
  if (state.settings.showCalories) { const kc = kcalOf(d); if (kc) h += `<p class="kc muted">About ${fmt(kc)} kcal logged</p>`; }
  return h + '</section>';
}
function momentsCard(d) {
  const rows = [];
  for (const e of d.extra || []) rows.push([e.at || '', `<button class="mbody" data-act="extra-edit" data-id="${e.id}">🍪 <b>${esc(e.at || '')}</b> In between<small>${eatSummary(e)}</small></button>`, 'extra', e.id]);
  for (const p of d.pauses || []) {
    const bits = [];
    if (p.u1 && p.u2) bits.push(`urge ${p.u1} → ${p.u2}`);
    if (p.choice === 'enjoy') bits.push('chose to enjoy it slowly');
    else if (p.choice === 'other') bits.push(p.alt ? `chose: ${p.alt}` : 'chose something else');
    else if (p.choice === 'eat') bits.push('was really hungry, so ate');
    else if (p.choice === 'craft') bits.push('chose crafting');
    if (p.moods.length) bits.push(p.moods.map(emoLabel).join(', '));
    rows.push([p.at || '', `<div class="mbody">🌊 <b>${esc(p.at || '')}</b> Paused<small>${esc(bits.join(' · ') || 'Took a moment')}</small></div>`, 'pauses', p.id]);
  }
  for (const r of d.resets || []) {
    const bits = r.triggers.map(t => TRIGGER[t].replace(/"/g, '').toLowerCase());
    rows.push([r.at || '', `<div class="mbody">💚 <b>${esc(r.at || '')}</b> Kind reset<small>${esc(bits.join(', ') || 'Noticed and moved on')}${r.kind ? ` · next: ${esc(r.kind)}` : ''}</small></div>`, 'resets', r.id]);
  }
  if (!rows.length) return '';
  rows.sort((a, b) => a[0].localeCompare(b[0]));
  return `<section class="card"><h2>Moments</h2><ul class="moments">${rows.map(r => `<li>${r[1]}<button class="x-btn" data-act="del-moment" data-type="${r[2]}" data-id="${r[3]}" aria-label="Remove">×</button></li>`).join('')}</ul></section>`;
}
function shareCard(d, isToday) {
  const S = state.settings;
  if (isToday && S.share.on && !d.shared && nowMin() >= toMin(S.share.time)) {
    return `<section class="card share-due"><h2>💬 Share your day</h2><p>Send a quick picture of today to your partner. It only takes a moment.</p>
      <button class="btn primary block" data-act="share">Share today</button></section>`;
  }
  if (!hasData(d) && !isToday) return '';
  return `<button class="btn block share-btn" data-act="share">💬 ${isToday ? 'Share today' : 'Share this day'}${d.shared ? ` <small class="muted">· shared at ${d.shared}</small>` : ''}</button>`;
}
function routinesCard(k, d) {
  if (k !== keyOf(today())) return '';
  const S = state.settings, W = S.windDown, h = new Date().getHours(), eve = h >= 12 || h < 4;
  const m = (d.morn || []).filter(x => S.routine.morn.includes(x)).length, w = (d.wind || []).filter(x => S.routine.wind.includes(x)).length;
  const part = (act, ico, title, sub, n, tot, hot) => `<button class="rt-btn ${hot ? 'hot' : ''} ${tot && n >= tot ? 'stuck' : ''}" data-act="${act}"><span class="rt-ico">${ico}</span><span><b>${title}</b><small>${sub}</small></span><em>${n}/${tot}</em></button>`;
  return `<section class="routine-top">${part('morning', '🌅', 'Morning', `up at ${W.wake}`, m, S.routine.morn.length, !eve)}${part('evening', '🌙', 'Evening', `from ${hmMinus(W.bed, W.win)} · bed ${W.bed}`, w, S.routine.wind.length, eve)}</section>`;
}
function windCard(d) {
  const S = state.settings; if (!S.windDown.on) return '';
  const now = nowMin(), bed = toMin(S.windDown.bed);
  const inWindow = bed >= 60 ? (now >= bed - 60 || now < 240) : (now >= bed + 1380 || now < bed + 240);
  if (!inWindow) return '';
  const done = d.wind || [];
  return `<section class="card wind"><h2>Wind down <small>bedtime ${S.windDown.bed}</small></h2>
    <p class="muted" style="font-size:13.5px">More sleep is one of the strongest levers for calmer eating tomorrow.</p>
    ${S.routine.wind.map((w, i) => `<button class="chk ${done.includes(w) ? 'on' : ''}" data-act="wind" data-i="${i}"><i>${done.includes(w) ? '✓' : ''}</i>${esc(w)}</button>`).join('')}</section>`;
}

/* ---------- Rendering: Week ---------- */
function renderWeek() {
  const mon = ui.weekOf, tk = keyOf(today()), S = state.settings;
  const keys = Array.from({ length: 7 }, (_, i) => keyOf(addDays(mon, i)));
  const isCur = keyOf(mon) === keyOf(mondayOf(today()));
  const sun = addDays(mon, 6);
  let h = `<div class="periodbar"><button class="navbtn" data-act="wk-prev" aria-label="Previous week">‹</button>
    <div class="period-label"><strong>${isCur ? 'This week' : 'Week of ' + esc(dfmt(mon, { day: 'numeric', month: 'short' }))}</strong><small>${esc(dfmt(mon, { day: 'numeric', month: 'short' }))} – ${esc(dfmt(sun, { day: 'numeric', month: 'short' }))}</small></div>
    <button class="navbtn" data-act="wk-next" aria-label="Next week" ${isCur ? 'disabled' : ''}>›</button></div>`;
  if (!isCur) h += `<button class="jump" data-act="wk-today">Back to this week</button>`;

  const past = keys.filter(k => k <= tk);
  let planned = 0, eaten = 0; const sleeps = [], pauses = [], resets = [];
  for (const k of past) {
    const d = state.days[k] || {}, meals = S.meals.filter(m => m.on);
    const due = k < tk ? meals : meals.filter(m => toMin(m.time) <= nowMin());
    planned += due.length; eaten += due.filter(m => d.meals && d.meals[m.id]).length;
    if (d.sleep) sleeps.push(d.sleep.h);
    pauses.push(...(d.pauses || [])); resets.push(...(d.resets || []));
  }
  // Day grid
  const maxH = 10;
  h += `<section class="card"><h2>Your week</h2><div class="wgrid">
    <div></div>${keys.map((k, i) => `<div class="h ${k === tk ? 'today' : ''}">${esc(dfmt(addDays(mon, i), { weekday: 'narrow' }))}</div>`).join('')}
    <div class="rl">Meals</div>${keys.map(k => { const d = state.days[k] || {}; const ms = S.meals.filter(m => m.on || (d.meals && d.meals[m.id])); return `<div class="c dots ${k > tk ? 'fut' : ''}" data-act="goto-day" data-k="${k}" title="${ms.filter(m => d.meals && d.meals[m.id]).length} of ${ms.length} eaten">${ms.map(m => `<i class="dot ${d.meals && d.meals[m.id] ? 'on' : ''}"></i>`).join('')}</div>`; }).join('')}
    <div class="rl">Sleep</div>${keys.map(k => { const s = (state.days[k] || {}).sleep; return `<div class="c sleepcell">${s ? `<div class="sbar ${isShort(s) ? 'short' : ''}" style="height:${Math.max(4, Math.min(1, s.h / maxH) * 30)}px"></div><small>${String(s.h).replace('.5', '½')}</small>` : `<small>–</small>`}</div>`; }).join('')}
    <div class="rl">Moments</div>${keys.map(k => { const d = state.days[k] || {}; const p = (d.pauses || []).length, r = (d.resets || []).length; return `<div class="c">${p ? `<span title="Pauses">🌊${p > 1 ? p : ''}</span>` : ''}${r ? `<span title="Kind resets">💚${r > 1 ? r : ''}</span>` : ''}</div>`; }).join('')}
  </div></section>`;

  const drops = pauses.filter(p => p.u1 && p.u2), mw0 = moveWeek(mon);
  // Only numbers that have something in them; an empty week shows a single calm line.
  h += statGrid([
    [`${eaten}<span class="muted" style="font-size:14px"> / ${planned}</span>`, 'regular meals and snacks', planned],
    [sleeps.length ? fmtH(Math.round(avg(sleeps) * 2) / 2) : '', `average sleep (${plural(sleeps.length, 'night')})`, sleeps.length],
    [pauses.length, `${pauses.length === 1 ? 'pause' : 'pauses'}${drops.length ? `, urge ${avg(drops.map(p => p.u1)).toFixed(0)} → ${avg(drops.map(p => p.u2)).toFixed(0)}` : ''}`, pauses.length],
    [resets.length, resets.length === 1 ? 'kind reset' : 'kind resets', resets.length],
    [`${mw0.sport}<span class="muted" style="font-size:14px"> / ${S.move.sportMin}+</span>`, 'sport sessions', mw0.sport],
    ['✓', 'weekend walk', mw0.walk]]);

  // Kind wins
  const wins = [];
  const bf = past.filter(k => state.days[k] && state.days[k].meals && state.days[k].meals.breakfast).length;
  if (bf) wins.push(['🍳', `Breakfast on ${plural(bf, 'day')}. That sets up the whole day.`]);
  const fullDays = past.filter(k => k < tk && S.meals.filter(m => m.on).every(m => state.days[k] && state.days[k].meals && state.days[k].meals[m.id])).length;
  if (fullDays) wins.push(['🌿', `${plural(fullDays, 'day')} with your full rhythm.`]);
  if (pauses.length) wins.push(['🌊', `You paused ${plural(pauses.length, 'time')} and chose, instead of being pulled.`]);
  if (resets.length) wins.push(['💚', `${plural(resets.length, 'time')} you met a hard moment with kindness instead of guilt.`]);
  const good = past.filter(k => state.days[k] && state.days[k].sleep && !isShort(state.days[k].sleep)).length;
  const mw = moveWeek(mon);
  if (mw.sport >= S.move.sportMin && S.move.sportMin) wins.push(['🏃', `Sport ${plural(mw.sport, 'time')}${mw.sport >= S.move.sportGoal ? ', right on your usual rhythm' : ', your minimum is covered'}.`]);
  if (mw.walk) wins.push(['🌳', 'A good weekend walk.']);
  if (good) wins.push(['😴', `${plural(good, 'good night')} of sleep.`]);
  if (!wins.length) wins.push(['🌱', 'A fresh week. Every meal is a new start.']);
  h += `<section class="card"><h2>Kind wins</h2><ul class="ins">${wins.map(w => `<li><span aria-hidden="true">${w[0]}</span><span>${esc(w[1])}</span></li>`).join('')}</ul></section>`;

  h += urgeWavesCard(Array.from({ length: 14 }, (_, i) => keyOf(addDays(sun, -i))).filter(k => k <= tk));
  // Patterns
  const ins = insights(keyOf(sun) < tk ? keyOf(sun) : tk);
  h += `<section class="card"><h2>Your patterns <small>last 4 weeks</small></h2>${ins.need
    ? `<p class="muted">Patterns show up after about a week of noticing. ${plural(ins.need, 'more day')} with check-ins to go.</p>`
    : `<ul class="ins">${ins.list.map(w => `<li><span aria-hidden="true">${w[0]}</span><span>${esc(w[1])}</span></li>`).join('')}</ul>`}</section>`;

  h += loggingLoadCard(past, tk);

  if (S.showCalories) {
    const kd = past.filter(k => k < tk && state.days[k] && kcalOf(state.days[k]) > 0);
    if (kd.length) h += `<section class="card"><h2>Calories <small>for information only</small></h2><p>About <b>${fmt(avg(kd.map(k => kcalOf(state.days[k]))))}</b> kcal a day on ${plural(kd.length, 'day')} with calories.</p></section>`;
  }

  const wk = state.weeks[keyOf(mon)] || {};
  h += `<details class="card fold-card" ${wk.helped || wk.tryNext ? 'open' : ''}><summary><b>📝 Reflection</b><small>${wk.helped || wk.tryNext ? 'your notes' : 'what helped, what to try'}</small></summary>
    <div class="field"><label for="wk-helped">What helped this week?</label><textarea class="input" id="wk-helped" data-week="helped" placeholder="Even small things count">${esc(wk.helped || '')}</textarea></div>
    <div class="field" style="margin-bottom:0"><label for="wk-try">What would you like to try next week?</label><textarea class="input" id="wk-try" data-week="tryNext" placeholder="One small, kind experiment">${esc(wk.tryNext || '')}</textarea></div></details>`;
  return h;
}
// A compact grid of numbers; rows whose condition is empty are left out.
function statGrid(rows) {
  const r = rows.filter(x => x[2]);
  return r.length ? `<div class="stat-grid">${r.map(([big, small]) => `<div class="tile"><b class="num">${big}</b><small>${small}</small></div>`).join('')}</div>` : '';
}
// Shows how much detail actually gets logged, so a too-high barrier is visible.
function loggingLoadCard(past, tk) {
  const S = state.settings, all = [];
  for (const k of past) { const d = state.days[k]; if (d) all.push(...eatsOf(d).filter(e => !e.imported)); }
  const emptyDays = past.filter(k => k < tk && !hasData(state.days[k])).length;
  if (all.length < 4 && !emptyDays) return '';
  const n = all.length || 1;
  const food = all.filter(e => e.items.length).length, hunger = all.filter(e => e.hb || e.fa).length, mood = all.filter(e => e.moods.length).length, quick = all.filter(e => e.quick).length;
  const bar = (l, v) => `<div class="lbar"><span>${l}</span><div class="b"><i style="width:${Math.round(v / n * 100)}%"></i></div><span class="v num">${v}/${all.length}</span></div>`;
  let tip;
  if (all.length >= 4 && S.detail === 'full' && (quick / n > 0.4 || food / n < 0.4 || mood / n < 0.3)) tip = 'Quite a few meals are just ticked or have few details. That\'s completely fine. If logging food and mood feels like a chore, try Light mode (hunger only) in Settings. Less to log means less to push back against.';
  else if (emptyDays >= 3) tip = `Nothing was logged on ${plural(emptyDays, 'day')}. No problem at all. If logging keeps slipping, a lighter mode in Settings might fit better.`;
  else tip = 'Logging seems manageable right now. If it starts to feel heavy, you can switch to a lighter mode in Settings anytime.';
  return `<section class="card"><h2>How logging is going <small>${keyOf(ui.weekOf) === keyOf(mondayOf(today())) ? 'this week' : 'that week'}</small></h2>
    ${all.length >= 1 ? bar('Hunger', hunger) + (S.detail === 'full' ? bar('Food', food) + bar('Mood', mood) : '') + bar('Just ticked', quick) : ''}
    <p class="hint">${esc(tip)}</p></section>`;
}
function insights(endKey) {
  const end = parseKey(endKey), S = state.settings;
  const keys = Array.from({ length: 28 }, (_, i) => keyOf(addDays(end, -i)));
  const withData = keys.filter(k => { const d = state.days[k]; return d && (d.sleep || (d.pauses || []).length || (d.resets || []).length || (d.checkins || []).length || (d.moves || []).length || eatsOf(d).some(e => !e.imported)); });
  if (withData.length < 5) return { need: 5 - withData.length };
  const out = [];
  const D = k => state.days[k] || {};
  const hard = k => (D(k).pauses || []).length + (D(k).resets || []).length;
  // 1. Sleep and urges
  const sl = keys.filter(k => D(k).sleep);
  const sh = sl.filter(k => isShort(D(k).sleep)), ok = sl.filter(k => !isShort(D(k).sleep));
  if (sh.length >= 2 && ok.length >= 2) {
    const a = avg(sh.map(hard)), b = avg(ok.map(hard));
    if (a > b && a >= 0.3) out.push(['😴', b > 0.05 ? `After short nights you had about ${(a / b).toFixed(1)}× as many urges and overeating moments (${a.toFixed(1)} vs ${b.toFixed(1)} a day). Sleep is one of your strongest levers.` : `Urges and overeating moments showed up after short nights (${a.toFixed(1)} a day), and hardly after better nights.`]);
    else if (b >= a && b > 0.3) out.push(['😴', 'Sleep doesn\'t seem to be the main driver of your urges right now. Look at the other patterns.']);
  } else if (sh.length >= 3 && sl.length >= 4 && sh.length / sl.length > 0.6) out.push(['😴', `${sh.length} of ${sl.length} logged nights were short. That alone makes cravings louder. Wind-down and an earlier bedtime are worth a try.`]);
  // 2. Skipped meals before overeating
  const rs = []; keys.forEach(k => (D(k).resets || []).forEach(r => rs.push([k, r])));
  if (rs.length >= 2) {
    const sk = rs.filter(([k, r]) => { const t = toMin(r.at); if (t == null) return false; const d = D(k); return S.meals.filter(m => m.on && toMin(m.time) < t - 60).some(m => !(d.meals && d.meals[m.id])); }).length;
    if (sk / rs.length >= 0.5) out.push(['🍽️', `In ${sk} of ${rs.length} overeating moments, an earlier meal or snack had been skipped that day. Regular meals protect your evenings.`]);
  }
  // 3. Time of day
  const times = []; keys.forEach(k => [...(D(k).pauses || []), ...(D(k).resets || [])].forEach(x => { const t = toMin(x.at); if (t != null) times.push(t); }));
  if (times.length >= 3) {
    const parts = [['in the morning', t => t >= 300 && t < 720], ['in the afternoon', t => t >= 720 && t < 1020], ['in the evening', t => t >= 1020 && t < 1260], ['late at night', t => t >= 1260 || t < 300]];
    const best = parts.map(([l, f]) => [l, times.filter(f).length]).sort((a, b) => b[1] - a[1])[0];
    if (best[1] / times.length >= 0.5) out.push(['🕘', `Most urges come ${best[0]} (${best[1]} of ${times.length}). That's a good moment to plan a snack or something kind for yourself.`]);
  }
  // 4. Feelings before urges
  const cnt = {};
  keys.forEach(k => {
    (D(k).pauses || []).forEach(p => p.moods.forEach(m => { const l = emoLabel(m); cnt[l] = (cnt[l] || 0) + 1; }));
    (D(k).resets || []).forEach(r => r.triggers.forEach(t => { const l = { shortnight: 'tired', stress: 'stressed', bored: 'bored', lonely: 'lonely', sad: 'sad', skipped: 'too hungry', restrict: 'holding back', ruined: '"the day is ruined"' }[t]; if (l) cnt[l] = (cnt[l] || 0) + 1; }));
  });
  const top = Object.entries(cnt).filter(x => x[1] >= 2).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
  if (top.length) out.push(['💭', `What shows up most before urges: ${top.join(' and ')}. Those are signals of a need, not of weak willpower.`]);
  // 5. Hunger before and fullness after meals
  for (const m of S.meals) {
    const hb = [], fa = [];
    keys.forEach(k => { const e = D(k).meals && D(k).meals[m.id]; if (e) { if (e.hb) hb.push(e.hb); if (e.fa) fa.push(e.fa); } });
    if (hb.length >= 3 && avg(hb) <= 2.5) out.push(['🕰️', `You often start ${m.name.toLowerCase()} very hungry (about ${avg(hb).toFixed(0)}/10). A snack 2 to 3 hours before might make it calmer.`]);
    if (fa.length >= 3 && avg(fa) >= 8.5) out.push(['🫶', `${m.name} often ends very full (about ${avg(fa).toFixed(0)}/10). Starting it less hungry usually helps more than willpower.`]);
  }
  // 6. Pauses help
  const ps = []; keys.forEach(k => (D(k).pauses || []).forEach(p => { if (p.u1 && p.u2) ps.push(p); }));
  if (ps.length >= 2) { const a = avg(ps.map(p => p.u1)), b = avg(ps.map(p => p.u2)); if (a - b >= 1) out.push(['🌊', `Pausing works for you: urges went from about ${a.toFixed(0)} to ${b.toFixed(0)} on average.`]); }
  const mv = keys.filter(k => withData.includes(k) && (D(k).moves || []).length), nm = keys.filter(k => withData.includes(k) && !(D(k).moves || []).length);
  if (mv.length >= 3 && nm.length >= 3) { const a = avg(mv.map(hard)), b = avg(nm.map(hard)); if (b - a >= 0.25) out.push(['🏃', `On days you moved, urges and overeating moments were less common (${a.toFixed(1)} vs ${b.toFixed(1)} a day).`]); }
  if (cb) {
    const cr = keys.filter(k => withData.includes(k) && ((cbDay(k) || {}).projects || []).length), nc = keys.filter(k => withData.includes(k) && !((cbDay(k) || {}).projects || []).length);
    if (cr.length >= 3 && nc.length >= 3) {
      const a = avg(cr.map(hard)), b = avg(nc.map(hard));
      const pleasant = ks => { let pl = 0, all = 0; ks.forEach(k => (D(k).checkins || []).forEach(c => c.emotions.forEach(w => { if (EMO[w]) { all++; if (EMO[w] === 'green' || EMO[w] === 'yellow') pl++; } }))); return all >= 3 ? pl / all : null; };
      const pa = pleasant(cr), pb = pleasant(nc);
      if (b - a >= 0.25) out.push(['🎨', `On days you crafted, urges and overeating moments were less common (${a.toFixed(1)} vs ${b.toFixed(1)} a day). Crafting is good for you.`]);
      else if (pa != null && pb != null && pa - pb >= 0.15) out.push(['🎨', `On days you crafted, ${Math.round(pa * 100)}% of your mood words were pleasant, against ${Math.round(pb * 100)}% on other days.`]);
    }
  }
  const moodQ = {}; keys.forEach(k => (D(k).checkins || []).forEach(c => c.emotions.forEach(w => { if (EMO[w]) moodQ[EMO[w]] = (moodQ[EMO[w]] || 0) + 1; })));
  const tq = Object.values(moodQ).reduce((a, b) => a + b, 0);
  if (tq >= 8 && (moodQ.blue || 0) / tq >= 0.4) out.push(['💙', 'A lot of your check-ins sit in low energy and unpleasant (tired, drained, low). Rest, sleep and gentle movement are worth more than extra effort right now.']);
  if (!out.length) out.push(['🌱', 'No clear patterns yet. Keep noticing; patterns usually show up after a few weeks.']);
  return { list: out };
}

/* ---------- Rendering: Settings ---------- */
const SET_TABS = [['me', '🙂 Me'], ['crave', '🌊 Cravings'], ['body', '🩺 Body'], ['look', '🎨 Look'], ['remind', '⏰ Reminders'], ['data', '💾 Data']];
// Which tab a settings card belongs to, by its heading.
const SET_GROUP = t => /alternatives|Pause on your home screen/i.test(t) ? 'crave' : /Body notes|Getting support/i.test(t) ? 'body' : /Import|Backup|Delete all data/i.test(t) ? 'data'
  : /routine|Sharing|Couple|Wind/i.test(t) ? 'remind' : /Companion|Appearance|Weather/i.test(t) ? 'look' : 'me';
// Rice and nori colour pickers, each with a live preview.
function oniColours() {
  const L = oniLook(), sw = (kind, id, col, label, on) => `<button type="button" class="oni-sw ${on ? 'on' : ''}" data-act="oni-${kind}" data-v="${id}" aria-pressed="${on}" title="${esc(label)}"><span style="background:${col}"></span><small>${esc(label)}</small></button>`;
  return `<div class="oni-pick"><div class="oni-prev">${pomSvg(88, 'joy')}</div><div class="oni-opts">
    <span class="lab">Rice</span><div class="oni-row">${Object.entries(ONI_RICE).map(([id, c]) => sw('rice', id, id === 'rainbow' ? `radial-gradient(circle,${c[0]} 45%,transparent 46%),conic-gradient(${ONI_SPRINKLES.join(',')})` : `linear-gradient(135deg,${c[0]},${c[1]})`, c[2], L.rice === id)).join('')}</div>
    <span class="lab">Nori</span><div class="oni-row">${Object.entries(ONI_NORI).map(([id, c]) => sw('nori', id, c[0], c[1], L.nori === id)).join('')}</div></div></div>`;
}
function settingsTabs() {
  const main = $('#main'); if (!main || ui.view !== 'settings') return;
  const cur = ui.setTab || 'me';
  main.insertAdjacentHTML('afterbegin', `<div class="jr-head"><h2 class="jr-t">Settings</h2><div class="chips set-tabs">${SET_TABS.map(([id, l]) => `<button class="chip ${cur === id ? 'on' : ''}" data-act="set-tab" data-v="${id}">${l}</button>`).join('')}</div></div>`);
  for (const sec of main.querySelectorAll('section.card')) { const h = sec.querySelector('h2'); sec.hidden = (sec.classList.contains('preset-card') ? 'me' : SET_GROUP(h ? h.textContent : '')) !== cur; }
  for (const el of main.children) { if (el.classList.contains('jr-head') || el.matches('section.card')) continue; const secs = el.querySelectorAll('section.card');
    if (secs.length) { const any = [...secs].some(x => !x.hidden); el.hidden = !any; if (any && el.tagName === 'DETAILS') { el.open = true; el.classList.add('flat'); } } else el.hidden = cur !== 'me'; }
}
function renderSettings() {
  const S = state.settings, cal = readCalorieLocal();
  const seg = (name, val, opts) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button class="${val === v ? 'on' : ''}" data-act="set" data-name="${name}" data-v="${v}">${l}</button>`).join('')}</div>`;
  const pr = presetOf(S);
  return `
  <section class="card preset-card"><h2>How much do you want today?</h2>
    <div class="presets">${Object.entries(PRESETS).map(([id, P]) => `<button class="preset ${pr === id ? 'on' : ''}" data-act="preset" data-v="${id}" aria-pressed="${pr === id}"><b>${P.label}</b><small>${esc(P.hint)}</small></button>`).join('')}</div>
    <p class="hint">${pr ? 'You can still fine-tune everything below.' : 'Your own mix. Pick one above to reset to a preset.'}</p></section>
  <section class="card" id="routines"><h2>🌅 🌙 Morning and evening routines</h2>
    <p class="hint" style="margin:0 0 10px">Based on CBT for insomnia: get up at the same time every day, and give yourself a calm window before bed. Both routines sit at the top of Today, and you can open them any time.</p>
    <div class="rt-times"><div class="field"><label for="wake">Wake-up time</label><input class="input" type="time" id="wake" value="${S.windDown.wake}" data-setting="windDown.wake"></div>
    <div class="field"><label for="bed">Bedtime</label><input class="input" type="time" id="bed" value="${S.windDown.bed}" data-setting="windDown.bed"></div></div>
    <div class="field"><label for="win">Evening routine starts</label><select class="input" id="win" data-setting="windDown.win">${[30, 45, 60, 90].map(n => `<option value="${n}" ${S.windDown.win === n ? 'selected' : ''}>${n} minutes before bed</option>`).join('')}</select></div>
    <label class="toggle"><input type="checkbox" data-setting="windDown.on" ${S.windDown.on ? 'checked' : ''}><span>Open the routines by themselves<small>Morning when you open the app before noon, evening when your window starts.</small></span></label>
    ${[['morn', '🌅 Morning activities'], ['wind', '🌙 Evening activities']].map(([k, l]) => `<h3 class="rt-h">${l}</h3>
      <div class="rt-list">${S.routine[k].map((a, i) => `<div class="rt-row"><input class="input" value="${esc(a)}" maxlength="80" data-rtk="${k}" data-i="${i}" aria-label="Activity ${i + 1}"><button class="x-btn" data-act="rt-up" data-k="${k}" data-i="${i}" aria-label="Move up" ${i ? '' : 'disabled'}>↑</button><button class="x-btn" data-act="rt-del" data-k="${k}" data-i="${i}" aria-label="Remove">×</button></div>`).join('')}</div>
      <div class="inline" style="margin-top:6px"><input class="input" id="rt-new-${k}" maxlength="80" placeholder="Add an activity"><button class="btn" data-act="rt-add" data-k="${k}">Add</button></div>
      <button class="btn sm rt-reset" data-act="rt-reset" data-k="${k}">Back to the suggested list</button>`).join('')}
  </section>
  <details class="card set-more"><summary><h2>Fine-tune</h2><small>meals, sleep, movement, sharing, imports, backup, look</small></summary>
  <section class="card"><h2>Your rhythm</h2>
    <p class="hint" style="margin:0 0 8px">The usual advice is three meals and two or three planned snacks, about every 3 to 4 hours. Change times to fit your day.</p>
    ${S.meals.map(m => `<div class="set-meal"><input type="checkbox" ${m.on ? 'checked' : ''} data-meal="${m.id}" data-f="on" aria-label="Include ${esc(m.name)}"><input class="input" value="${esc(m.name)}" maxlength="40" data-meal="${m.id}" data-f="name" aria-label="Name"><input class="input" type="time" value="${m.time}" data-meal="${m.id}" data-f="time" aria-label="Time for ${esc(m.name)}"></div>`).join('')}
    <div class="field" style="margin:12px 0 0"><label for="gap">Gentle nudge when you haven't eaten for</label>
      <select class="input" id="gap" data-setting="gapHours">${[3, 4, 5, 6].map(n => `<option value="${n}" ${S.gapHours === n ? 'selected' : ''}>${n} hours</option>`).join('')}</select></div>
  </section>
  <section class="card"><h2>What to log per meal</h2>
    ${seg('detail', S.detail, [['full', 'Full'], ['light', 'Light'], ['tick', 'Tick only']])}
    <p class="hint">${S.detail === 'full' ? 'Food, hunger before and after, and mood. Everything except the tick is optional.' : S.detail === 'light' ? 'Just hunger before and fullness after. Quick, and still trains noticing.' : 'Only mark meals as eaten. Good for busy or heavy weeks.'}</p>
  </section>
  <section class="card"><h2>Calories</h2>
    <label class="toggle"><input type="checkbox" data-setting="showCalories" ${S.showCalories ? 'checked' : ''}><span>Show calories<small>Off by default. When on, you can add calories to food and see a total, without a goal or colours.</small></span></label>
  </section>
  <section class="card"><h2>Movement</h2>
    <div class="field"><label for="sp-min">Sport sessions a week: your minimum</label><select class="input" id="sp-min" data-setting="move.sportMin">${[0, 1, 2, 3, 4, 5].map(n => `<option value="${n}" ${S.move.sportMin === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
    <div class="field"><label for="sp-goal">Your usual week</label><select class="input" id="sp-goal" data-setting="move.sportGoal">${[1, 2, 3, 4, 5, 6, 7].map(n => `<option value="${n}" ${S.move.sportGoal === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
    <div class="field" style="margin-bottom:0"><label for="walk-m">A good weekend walk is at least</label><select class="input" id="walk-m" data-setting="move.walkMins">${[20, 30, 45, 60, 90].map(n => `<option value="${n}" ${S.move.walkMins === n ? 'selected' : ''}>${n} minutes</option>`).join('')}</select></div>
  </section>
  <section class="card"><h2>Import from How We Feel</h2>
    <p>Export your check-ins in How We Feel and pick the CSV file here. Moods, who/where/what tags and notes come in; sleep and exercise minutes too, where they were filled in. Importing again skips what's already here.</p>
    ${state.importedHwf ? `<p class="hint">Last import: ${esc(state.importedHwf.at ? dfmt(new Date(state.importedHwf.at), { day: 'numeric', month: 'long' }) : '')}, ${plural(state.importedHwf.n, 'check-in')}.</p>` : ''}
    <label class="btn file-btn">Import How We Feel CSV<input type="file" accept=".csv,text/csv,text/comma-separated-values" data-file="hwf"></label>
  </section>
  <section class="card"><h2>Sharing your day</h2>
    <label class="toggle"><input type="checkbox" data-setting="share.on" ${S.share.on ? 'checked' : ''}><span>Remind me to share<small>A "Share your day" card appears on Today from this time.</small></span></label>
    <div class="field" style="margin:8px 0 12px"><label for="share-time">Time</label><input class="input" type="time" id="share-time" value="${S.share.time}" data-setting="share.time"></div>
    <button class="btn" data-act="share-cal">📅 Add daily reminder to my phone's calendar</button>
    <p class="hint">A web app can't send notifications on its own, so this adds a daily calendar event with an alarm at ${S.share.time}. Tap it to open Rhythm.</p>
  </section>
  <section class="card"><h2>My alternatives</h2>
    <p class="hint" style="margin:0 0 6px">Things you can choose instead after a pause. Make them yours.</p>
    <div>${S.alts.map((a, i) => `<div class="alt-row"><span>${esc(a)}</span><button class="x-btn" data-act="alt-del" data-i="${i}" aria-label="Remove ${esc(a)}">×</button></div>`).join('')}</div>
    <div class="inline" style="margin-top:8px"><input class="input" id="alt-new" maxlength="80" placeholder="Add your own"><button class="btn" data-act="alt-add">Add</button></div>
  </section>
  <section class="card"><h2>Import from Calorie tracker</h2>
    <p>Copies your logged meals and saved dishes. Days you already logged here are kept as they are, so importing twice is safe.</p>
    ${state.imported ? `<p class="hint">Last import: ${esc(state.imported.at ? dfmt(new Date(state.imported.at), { day: 'numeric', month: 'long', year: 'numeric' }) : '')}, ${plural(state.imported.meals, 'meal')} over ${plural(state.imported.days, 'day')}.</p>` : ''}
    <div class="btn-row"><button class="btn primary" data-act="import-cal" ${cal ? '' : 'disabled'}>Import from this device</button>
    <label class="btn file-btn">Import an export file<input type="file" accept="application/json,.json" data-file="calorie"></label></div>
    ${cal ? '' : '<p class="hint">No Calorie tracker data found in this browser. Export it there (Settings, Export) and import the file here.</p>'}
  </section>
  <section class="card"><h2>🍙 Companion</h2><label class="toggle"><input type="checkbox" data-setting="companion" ${S.companion ? 'checked' : ''}><span>Show my onigiri friend<small>A little friend who gathers glow from what you log and goes on adventures. Never sad, no streaks.</small></span></label>
    ${S.companion ? `<div class="field" style="margin-top:8px"><label for="pom-name">Name</label><input class="input" id="pom-name" maxlength="24" value="${esc(pomName())}" data-setting="pomName"></div>${oniColours()}` : ''}</section>
  <section class="card"><h2>🌦️ Weather link</h2>${S.weather ? `<p>Linked to <b>${esc(S.weather.name)}</b>${S.weather.country ? ' (' + esc(S.weather.country) + ')' : ''}. Sunny and grey days show up in your pattern web.</p><button class="btn sm" data-act="wx-unlink">Unlink</button>`
    : `<p class="hint" style="margin:0 0 8px">See whether grey days shift your mood or urges. Only your town's rounded location is sent to Open-Meteo, a free weather service.</p><button class="btn primary sm" data-act="wx-geo" style="margin-bottom:8px">📍 Use my location</button><div class="btn-row"><input class="input" id="wx-town" placeholder="…or type your town, e.g. Utrecht" style="flex:1;min-width:0"><button class="btn sm" data-act="wx-link">Link</button></div>`}</section>
  <section class="card"><h2>💞 Couple mode</h2><p class="hint" style="margin:0 0 8px">Your partner gets a tiny page to pick a picture (or their own photo), write a few words and send it to you as an image on WhatsApp. If they tick the extra box, it also lands on your Today screen. No accounts, no server.</p>
    <label class="toggle"><input type="checkbox" data-setting="share.reply" ${S.share.reply ? 'checked' : ''}><span>Add the reply link to my daily picture</span></label>
    <button class="btn sm" data-act="couple-send" style="margin-top:8px">Send the reply page to your partner</button></section>
  <section class="card"><h2>🧩 Parts of Rhythm</h2><p class="hint" style="margin:0 0 8px">Switch off what you don't use. It disappears everywhere: Today, the ＋ wheel and your routines. What you logged stays.</p><div class="parts">${[['craft', '🎨', 'Crafting', (S.parts || {}).craft !== false, 'part'], ['pom', '🧶', 'Pom', S.companion, 'pom-toggle'], ['challenges', '🏅', 'Challenges', (S.parts || {}).challenges !== false, 'part'], ['bingo', '🎯', 'Bingo', (S.parts || {}).bingo !== false, 'part'], ['cycle', '🩸', 'Cycle', S.cycle === true, 'cy-toggle'], ['body', '🩺', 'Body notes', S.body !== false, 'gp-toggle'], ['share', '💬', 'Sharing with your partner', S.share.on, 'share-toggle'], ['story', '📖', 'Bedtime story', (S.parts || {}).story !== false, 'part']].map(([p, e, l, on, act]) => `<button class="part ${on ? 'on' : ''}" data-act="${act}" data-p="${p}" aria-pressed="${!!on}"><span>${e}</span>${l}<i>${on ? 'On' : 'Off'}</i></button>`).join('')}</div></section>
  <section class="card"><h2>🩺 Body notes</h2><p class="hint" style="margin:0 0 8px">Part of your morning routine: wake-up time, how standing up went, and brain fog. One more tap for fog in the evening. Make a summary for your huisarts any time.</p><div class="act-row"><button class="btn sm" data-act="gp-toggle">${S.body ? 'Turn off' : 'Turn on'}</button><button class="btn sm" data-act="gp-sum">Summary for my GP</button></div><div class="act-row" style="margin-top:8px"><button class="btn sm" data-act="cy-toggle">${S.cycle === true ? '🩸 Cycle: on' : '🩸 Cycle: off'}</button>${S.cycle !== false ? '<button class="btn sm" data-act="cy-open">Cycle chart</button>' : ''}</div>${gpSources()}</section>
  <section class="card"><h2>🌊 Pause on your home screen</h2><p class="hint" style="margin:0 0 8px">For a craving, skip the app and go straight to calming down. On Android: press and hold the Rhythm icon on your home screen, then drag <b>🌊 Pause</b> or <b>🆘 SOS</b> to an empty spot. Pause lets you choose; SOS starts the method that works best for you straight away.</p><button class="btn sm" data-act="pause">Try the Pause now</button></section>
  <section class="card"><h2>Appearance</h2>${seg('look', S.look, [['pride', '🌈 Rainbow'], ['studio', 'Soft studio']])}<div style="height:8px"></div>${seg('theme', S.theme, [['light', 'Light'], ['dark', 'Dark'], ['system', 'Match phone']])}</section>
  </details>
  <section class="card"><h2>Backup</h2>
    <p class="hint" style="margin:0 0 8px">Everything stays on this device. The backup includes your Craft projects and photos. Rhythm reminds you once a week.${S.lastExport ? ` Last backup: ${esc(dfmt(new Date(S.lastExport), { day: 'numeric', month: 'short' }))}.` : ''}</p>
    <div class="btn-row"><button class="btn primary" data-act="backup-share">💾 Save to Drive / share</button><button class="btn" data-act="export">Download file</button><label class="btn file-btn">Restore backup<input type="file" accept="application/json,.json" data-file="backup"></label></div>
  </section>
  <a class="card all-apps" href="../index.html"><span>🏠</span><span><b>All my apps</b><small>Back to the Esmee-o-sphere home page</small></span><span>›</span></a>
  <section class="card support"><h2>Getting support</h2>
    <p>An app can help you notice patterns, but it can't replace a person who knows you. If the overeating-and-regret cycle happens often, feels out of control or weighs on your mood, your GP (huisarts) can refer you to a psychologist or dietitian who works with CBT-E or intuitive eating.</p>
    <p>For ongoing trouble sleeping, the standard treatment is CBT for insomnia (CBT-I), which your GP can also arrange. Asking for help is a practical step, not a sign that something is wrong with you.</p>
    <p><a href="https://www.thuisarts.nl" target="_blank" rel="noopener">Thuisarts.nl</a></p>
  </section>
  <section class="card"><h2>Delete all data</h2>
    <button class="btn danger-btn" data-act="wipe">${ui.delArmed ? 'Tap again to delete everything' : 'Delete all Rhythm data'}</button>
    <p class="hint">Only removes Rhythm's data. The Calorie tracker is not touched.</p></section>`;
}

