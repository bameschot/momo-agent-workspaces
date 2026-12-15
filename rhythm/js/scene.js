'use strict';
/* ---------- Redesign step 1: Oni-chan's living scene, the ＋ ring, Journey, Oni-chan tab, morning ritual ---------- */
function skyPhase() { const h = new Date().getHours(); return h >= 5 && h < 9 ? 'dawn' : h >= 9 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'dusk' : 'night'; }
function wxKind(c) { return c == null ? null : c <= 1 ? 'clear' : c <= 3 ? 'cloud' : c <= 48 ? 'fog' : c <= 67 || (c >= 80 && c <= 82) ? 'rain' : c <= 77 || (c >= 85 && c <= 86) ? 'snow' : 'storm'; }
function rainbowFor(wk, season, ph) {
  // near = 0 (far away) .. 1 (right in front of you)
  let near = { rain: .95, storm: .85, clear: .7, cloud: .45, snow: .3, fog: .2 }[wk || 'clear'];
  near += { winter: -.15, spring: .1, summer: .1, autumn: 0 }[season];
  if (ph === 'night') near -= .2;
  near = Math.max(.1, Math.min(1, near));
  const w = Math.round(85 + near * 85), top = Math.round(150 - near * 110), op = (ph === 'night' ? .22 : .25 + near * .5).toFixed(2), blur = near < .35 ? 1.5 : 0;
  const style = `--rb-w:${w}%;--rb-top:${top}px;--rb-op:${op};--rb-blur:${blur}px`;
  const twin = wk === 'rain' || wk === 'storm' ? `<span class="rbow twin" aria-hidden="true" style="${style}"></span>` : '';
  return `<span class="rbow" aria-hidden="true" style="${style}" title="${near > .8 ? 'A rainbow right here' : near < .35 ? 'A rainbow far away' : 'A rainbow'}"></span>${twin}`;
}
function sceneCard(k, d) {
  // A past day shows a daytime sky for that date, a short look back and a way home to today.
  const isT = k === keyOf(today()), dt = parseKey(k), { g } = dayGlow(k), ph = isT ? skyPhase() : 'day', w = state.wx && state.wx[k], wk = w ? wxKind(w.c) : null;
  const n = isT ? nextThing(d) : { t: g >= GLOW_FULL ? `A full day. ${pomOn() ? `${pomName()} glowed all the way.` : 'Lovely.'}` : hasData(d) ? `Looking back at this day.${pomOn() ? ` ${pomName()} remembers it.` : ''}` : 'Nothing was logged this day. You can still add it below.', b: ['day-today', 'Back to today'] };
  const hr = new Date().getHours(), mood = g >= GLOW_FULL ? 'joy' : isT && ph === 'night' && (hr >= 23 || hr < 6) ? 'sleep' : g >= GLOW_ADV ? 'joy' : '';
  const ev = yarnEvents(k, d), hasYarn = ev.cis.length + ev.marks.length >= 1;

  const L = pomOn() ? pomLevel() : null;
  const btn = n.b ? `<button class="btn primary sm" data-act="${n.b[0]}"${n.b[2] ? ` data-fold="${n.b[2]}"` : ''}${n.b[3] ? ` data-slot="${n.b[3]}"` : ''}>${n.b[1]}</button>` : '';
  const fx = wk === 'rain' || wk === 'storm' ? `<div class="fx rain">${'<i></i>'.repeat(26)}</div>` : wk === 'snow' ? `<div class="fx snow">${'<i></i>'.repeat(22)}</div>` : '';
  const clouds = wk === 'cloud' || wk === 'rain' || wk === 'storm' || wk === 'fog' ? '<span class="cloud c1"></span><span class="cloud c2"></span><span class="cloud c3"></span>' : '<span class="cloud c1 thin"></span>';
  const stars = ph === 'night' || ph === 'dusk' ? `<div class="stars">${Array.from({ length: 24 }, (_, i) => `<i style="left:${(i * 53) % 98}%;top:${(i * 37) % 55 + 3}%;animation-delay:${(i % 5) * .6}s"></i>`).join('')}</div>` : '';
  const mq = moodSkyQuad(d);
  const mo = dt.getMonth(), season = mo === 11 || mo <= 1 ? 'winter' : mo <= 4 ? 'spring' : mo <= 7 ? 'summer' : 'autumn';
  const sdeco = { winter: ['❄', 16, '🧣'], spring: ['🌸', 12, '🌷'], summer: ['✦', 8, '🕶️'], autumn: ['🍂', 12, '🍁'] }[season];
  const seasonFx = wk === 'snow' || wk === 'rain' || wk === 'storm' ? '' : `<div class="season ${season}" aria-hidden="true">${Array.from({ length: sdeco[1] }, (_, i) => `<i style="left:${(i * 61) % 97}%;animation-delay:${(i * 0.9) % 7}s;animation-duration:${7 + (i % 4)}s">${sdeco[0]}</i>`).join('')}</div>`;
  return `<section class="scene ${ph} ${wk || ''} ${mq ? 'mood-' + mq : ''} s-${season}">${seasonFx}
    ${mq ? `<div class="mood-tint" style="--mt:${QUAD[mq][2]}" title="${MOOD_SKY[mq]}"></div>` : ''}${stars}${rainbowFor(wk, season, ph)}<span class="${ph === 'night' ? 'moon' : 'sun'}"></span>${clouds}${fx}${wk === 'fog' ? '<div class="fog"></div>' : ''}
    <div class="sc-top"><span class="sc-when"><button class="sc-prev" data-act="day-prev" aria-label="Earlier days">‹</button>${esc(dfmt(dt, { weekday: 'short', day: 'numeric', month: 'short', year: dt.getFullYear() === today().getFullYear() ? undefined : 'numeric' }))}${isT ? '' : '<button class="sc-prev" data-act="day-next" aria-label="Next day">›</button>'}${w ? ` · ${WX_ICON(w.c)} ${w.t}°` : !isT || state.settings.weather ? '' : ' <button class="sc-wx" data-act="wx-geo" aria-label="Link the weather">📍</button>'}</span><span class="sc-right">${isT ? letterChip() + monthLetterChip() : ''}<button class="sc-glow" data-act="how-pom">${L ? `Lv ${L.i + 1} · ` : ''}✨ ${Math.min(g, GLOW_FULL)}/${GLOW_FULL}</button></span></div>
    <div class="sc-bubble"><span><small class="sc-hi">${isT ? esc(greeting()) : esc(dfmt(dt, { weekday: 'long' }))}</small>${esc(n.t)}</span>${btn}</div>
    <div class="hill h1"></div><div class="hill h2"></div>
    ${pomOn() ? `<button class="sc-pom ${isT && visitorToday() ? 'with-guest' : ''}" data-act="nav" data-view="pom" aria-label="${esc(pomName())}">${pomSvg(92, mood)}<span class="pom-outfit" aria-hidden="true">${sdeco[2]}</span></button>` : ''}${isT && pomOn() && visitorToday() ? `<div class="sc-guest" title="${esc(state.visitor.n)} is visiting">${pomSvg(70, 'joy', { guest: true, gl: state.visitor.look })}${hasData(d) ? '<span class="sc-five">🙌</span>' : '<span class="sc-heart">💞</span>'}<small>${esc(state.visitor.n)}</small></div>` : ''}

  </section>`;
}

// The day as a ring of yarn around Oni-chan: from wake-up (top) round to bedtime. The thread is spun up to now, and
// everything you logged sits on it as a bead. No numbers.
function enoughCard(d) {
  if (d.enough) return `<div class="enough on"><span>💛</span><div><b>Getting through today counts.</b><small>Nothing else needed. Rest when you can.</small></div><button class="btn sm" data-act="enough">Undo</button></div>`;
  return `<button class="enough-link" data-act="enough">😮‍💨 Hard day? <span>Tap to count today as a full day for ${esc(pomName())}.</span></button>`;
}
// What you usually log within 90 minutes of this time, over the last 30 days.
function plusScores() {
  const now = nowMin(), near = at => { const m = toMin(at); return m != null && Math.abs(m - now) <= 90; }, sc = {}, t0 = today();
  for (let i = 1; i <= 30; i++) { const d = state.days[keyOf(addDays(t0, -i))]; if (!d) continue;
    sc.nav = (sc.nav || 0) + eatsOf(d).filter(e => near(e.at)).length;
    sc.checkin = (sc.checkin || 0) + (d.checkins || []).filter(c => near(c.at)).length;
    sc.pause = (sc.pause || 0) + (d.pauses || []).filter(p => near(p.at)).length;
    sc['move-log'] = (sc['move-log'] || 0) + (d.moves || []).filter(m => near(m.at)).length;
    if (d.sleep && now < 720) sc['fold-open'] = (sc['fold-open'] || 0) + 1;
    if (d.shared && near(d.shared)) sc.share = (sc.share || 0) + 1; }
  return sc;
}
function plusRing() {
  const cur = cb && partOn('craft') ? currentProject() : null;
  const items = [['nav', '🍽️', 'Food', 'data-view="food"'], ['checkin', '💭', 'Mood'], ['pause', '🌊', 'Craving'], ['move-log', '🏃', 'Moved'], ...((state.settings.parts || {}).craft !== false ? [['go-craft', '🎨', 'Craft'], ...(cur ? [['crafted', '✅', 'Crafted', `data-id="${esc(cur.p.id)}"`]] : [])] : []), ['gp-open', '😴', 'Sleep & body'], ...(cycleActive() ? [['cy-log', '🩸', 'Period']] : []), ...(state.settings.share.on ? [['share', '💬', 'Share']] : [])];
  { const sc = plusScores(); items.sort((a, b) => (sc[b[0]] || 0) - (sc[a[0]] || 0)); }
  return `<div id="plus-root" class="plus-root" data-act="plus-close"><div class="plus-ring">${items.map(([a, e, l, x], i) => { const pos = plusPos(i, items.length), ang = pos[0], rad = pos[1]; return `<button class="ri ${a === 'pause' ? 'calm' : ''}" data-act="${a}" ${x || ''} style="left:calc(50% + ${Math.round(rad * Math.cos(ang))}px - 35px);top:${Math.round(152 + rad * Math.sin(ang))}px;animation-delay:${i * 40}ms"><span>${e}</span>${l}</button>`; }).join('')}</div><p class="plus-q">What happened?</p>${modeSwitch('plus-modes')}</div>`;
}
// Up to 7 items sit on one arc. With more, the last 3 move to a smaller arc inside it so nothing overlaps.
function plusPos(i, n) {
  if (n <= 7) return [Math.PI * (1 + i / (n - 1)), 146];
  const o = n - 3; return i < o ? [Math.PI * (1 + i / (o - 1)), 146] : [Math.PI * (1 + (i - o) / 2), 72];
}
function openPlus() { closePlus(); document.body.insertAdjacentHTML('beforeend', plusRing()); requestAnimationFrame(() => { const r = $('#plus-root'); if (r) r.classList.add('open'); }); }
function closePlus() { const r = $('#plus-root'); if (r) r.remove(); }
// Journey shows one part at a time: this week, this month, the cycle, and (once there are 3 months of data) the year.
// What you did in a month, counted kindly (only things that add up).
function monthCounts(mk) {
  const days = Object.entries(state.days).filter(([k]) => k.startsWith(mk)).map(([, d]) => d);
  const c = { pauses: days.reduce((a, d) => a + (d.pauses || []).length, 0), checkins: days.reduce((a, d) => a + (d.checkins || []).length, 0), moved: days.filter(d => (d.moves || []).length).length, slept: days.filter(d => d.sleep && d.sleep.h >= 7).length, meals: days.reduce((a, d) => a + eatsOf(d).length, 0), enough: days.filter(d => d.enough).length };
  const line = [[c.meals, '🍽️', 'meals looked after'], [c.checkins, '💭', 'times you checked in with yourself'], [c.pauses, '🌊', 'times you paused for an urge'], [c.moved, '🏃', 'days you moved'], [c.slept, '😴', 'nights of 7 hours or more'], [c.enough, '💛', 'hard days you got through']].filter(x => x[0]);
  return line;
}
function kindCounts() {
  const line = monthCounts(keyOf(today()).slice(0, 7));
  return `<section class="card kind-counts"><h2>🌷 This month, gently counted</h2>${line.length ? line.map(([n, e, l]) => `<div class="kc"><span>${e}</span><b>${n}</b><small>${l}</small></div>`).join('') + '<p class="hint">Only what you did. Nothing here can go down or break.</p>' : '<p class="muted">Your first kind counts appear as soon as you log something this month.</p>'}</section>`;
}
function renderJourney() {
  const yr = monthsWithData() >= 3, parts = [['week', 'This week', () => renderWeek()], ['month', 'This month', () => kindCounts() + renderMonth()], ...(cycleActive() ? [['cycle', 'Cycle', () => renderCycle() + cycleRowsCard(today().getFullYear()) + cycleHeatCard(today().getFullYear())]] : []), ...(yr ? [['year', 'The year', () => renderYear() + cycleYearCard()]] : [])];
  const cur = parts.some(p => p[0] === ui.jrTab) ? ui.jrTab : 'week', part = parts.find(p => p[0] === cur);
  return `<div class="jr-head"><h2 class="jr-t">Journey</h2><div class="chips jr-jump set-tabs" role="tablist">${parts.map(([id, l]) => `<button class="chip ${id === cur ? 'on' : ''}" role="tab" aria-selected="${id === cur}" data-act="jr-jump" data-to="${id}">${l}</button>`).join('')}</div></div>` +
    `<div class="jr-part" id="jr-${cur}">${part[2]()}</div>` + (gpActive() ? '<details class="card fold-card gp-jr"><summary><b>🩺 For my GP</b><small>notes ready for an appointment</small></summary><p class="hint" style="margin:8px 0 8px">Your body notes, sleep, eating, feelings, movement and crafting, ready to show or print.</p><div class="act-row"><button class="btn sm primary" data-act="gp-sum">Ready for my appointment' + ((state.gpQs || []).length ? ' · ' + state.gpQs.length + ' ❓' : '') + '</button><button class="btn sm" data-act="gp-open">Note today</button>' + (cycleActive() ? '<button class="btn sm" data-act="cy-open">🩸 Cycle</button>' : '') + '</div></details>' : '');
}
// Opens one Journey part (used by the tabs and by links such as "Cycle").
const jrScroll = id => { ui.jrTab = id; ui.jrSubj = null; if (ui.view === 'journey') { render(); window.scrollTo({ top: 0, behavior: 'smooth' }); } };
function renderMonth() {
  ui.mk = ui.mk || keyOf(today()).slice(0, 7);
  const [y, m] = ui.mk.split('-').map(Number), cur = keyOf(today()).slice(0, 7);
  const prevSheet = sheet; sheet = { kind: 'wrapped', mk: ui.mk }; let body = '';
  try { body = wrappedSheet()[1]; } catch (_) { body = '<p class="muted">Nothing to show for this month yet.</p>'; } sheet = prevSheet;
  const bar = `<div class="periodbar"><button class="navbtn" data-act="mo" data-d="-1" aria-label="Previous month">‹</button><div class="period-label"><strong>${esc(dfmt(new Date(y, m - 1, 1), { month: 'long', year: 'numeric' }))}</strong><small>your month wrapped</small></div><button class="navbtn" data-act="mo" data-d="1" aria-label="Next month" ${ui.mk >= cur ? 'disabled' : ''}>›</button></div>`, P = jrPeriod('month');
  if (ui.jrSubj) { const sp = subjectPage('month'); if (sp) return bar + sp; }
  return bar + subjectCards('month') + `<section class="card">${body}</section>` + sleepBandCard(ui.mk) + mealClockCard(ui.mk) + monthBlocksCard(ui.mk) + moodStreamCard(P) + feelingsCard(P) + `${cycleMonthCard(ui.mk)}${patternsSection()}${paletteSection(y).replace('Mood palettes', 'Mood palettes this year')}`;
}
// ---- Mood sky: the scene takes on the colour of today's feelings ----
function moodSkyQuad(d) {
  const c = {}; const add = w => { if (EMO[w]) c[EMO[w]] = (c[EMO[w]] || 0) + 1; };
  (d.checkins || []).forEach(x => x.emotions.forEach(add)); (d.pauses || []).forEach(p => (p.moods || []).forEach(add)); eatsOf(d).forEach(e => (e.moods || []).forEach(add));
  const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return top ? top[0] : null;
}
const MOOD_SKY = { green: 'calm green sky', yellow: 'golden sky', red: 'warm, stormy-pink sky', blue: 'soft blue, quiet sky' };
// ---- Yarn constellation: every finished project becomes a star ----
function constellationCard() {
  const done = cb && Array.isArray(cb.projects) ? cb.projects.filter(p => p.status === 'done').sort((a, b) => (a.endDate || '').localeCompare(b.endDate || '')) : [];
  const W = 340, H = 220, sz = { S: 5.5, M: 7, L: 8.5, XL: 10 };
  const pts = done.map((p, i) => { const a = hash01(p.id, 31), b = hash01(p.id, 32); return { p, x: 22 + ((i * 0.618 + a * 0.5) % 1) * (W - 44), y: 22 + b * (H - 44), r: sz[p.actualSize || p.size] || 4 }; });
  const sel = pts.find(s => s.p.id === ui.star) || pts[pts.length - 1];
  const bg = Array.from({ length: 40 }, (_, i) => `<circle cx="${(hash01('bg' + i, 3) * W).toFixed(1)}" cy="${(hash01('bg' + i, 4) * H).toFixed(1)}" r="${(hash01('bg' + i, 5) * 1.1 + .3).toFixed(2)}" fill="#fff" opacity="${(hash01('bg' + i, 6) * .5 + .2).toFixed(2)}"/>`).join('');
  const thread = pts.length > 1 ? `<path d="M${pts.map(s => `${s.x.toFixed(1)} ${s.y.toFixed(1)}`).join(' L')}" fill="none" stroke="url(#cyarn)" stroke-width="1.6" stroke-dasharray="4 4" opacity=".75"/>` : '';
  const stars = pts.map((s, i) => `<g class="cstar ${sel && s.p.id === sel.p.id ? 'on' : ''}" data-act="star" data-id="${esc(s.p.id)}" style="animation-delay:${(i % 7) * .4}s"><circle cx="${s.x.toFixed(1)}" cy="${s.y.toFixed(1)}" r="14" fill="transparent"/><circle cx="${s.x.toFixed(1)}" cy="${s.y.toFixed(1)}" r="${s.r * 2.6}" fill="#fff6c9" opacity=".22"/><path d="M${s.x} ${s.y - s.r * 1.8}L${s.x + s.r * .45} ${s.y - s.r * .45}L${s.x + s.r * 1.8} ${s.y}L${s.x + s.r * .45} ${s.y + s.r * .45}L${s.x} ${s.y + s.r * 1.8}L${s.x - s.r * .45} ${s.y + s.r * .45}L${s.x - s.r * 1.8} ${s.y}L${s.x - s.r * .45} ${s.y - s.r * .45}Z" fill="${['#fdd817', '#f5a9b8', '#5bcefa', '#ffffff', '#ff8c00', '#c785ff'][i % 6]}"/></g>`).join('');
  return `<section class="card constel"><h2>✨ Yarn constellation</h2><p class="muted" style="margin-top:0">${done.length ? `Every finished project is a star, joined by one yarn thread in the order you made them. ${plural(done.length, 'star')} so far.` : 'When you finish a project, it becomes the first star in this sky.'}</p>
    <svg viewBox="0 0 ${W} ${H}" class="csky" role="img" aria-label="Constellation of finished projects"><defs><linearGradient id="cyarn" x1="0" x2="1"><stop offset="0" stop-color="#5bcefa"/><stop offset=".25" stop-color="#f5a9b8"/><stop offset=".5" stop-color="#ffed00"/><stop offset=".75" stop-color="#ff8c00"/><stop offset="1" stop-color="#c785ff"/></linearGradient></defs>${bg}${thread}${stars}</svg>
    ${sel ? `<p class="cstar-cap"><b>${esc(sel.p.title || 'Untitled')}</b> · finished ${esc(sel.p.endDate ? dfmt(parseKey(sel.p.endDate), { day: 'numeric', month: 'long', year: 'numeric' }) : '')}</p>` : ''}</section>`;
}
// ---- Backups with photos, and a weekly reminder ----
function cbAllPhotos() {
  return new Promise(resolve => {
    let req; try { req = indexedDB.open('craftboard'); } catch (_) { return resolve({}); }
    req.onerror = () => resolve({});
    req.onupgradeneeded = () => { try { req.transaction.abort(); } catch (_) {} resolve({}); };
    req.onsuccess = () => { const db = req.result; if (!db.objectStoreNames.contains('photos')) { db.close(); return resolve({}); }
      const out = {}, st = db.transaction('photos', 'readonly').objectStore('photos'), cur = st.openCursor(); const todo = [];
      cur.onsuccess = () => { const c = cur.result; if (c) { if (c.value instanceof Blob) todo.push([String(c.key), c.value]); c.continue(); } else { db.close();
        Promise.all(todo.map(([k, b]) => new Promise(r => { const fr = new FileReader(); fr.onload = () => { out[k] = fr.result; r(); }; fr.onerror = () => r(); fr.readAsDataURL(b); }))).then(() => resolve(out)); } };
      cur.onerror = () => { db.close(); resolve(out); }; };
  });
}
function cbWritePhotos(ph) {
  const ent = Object.entries(ph || {}).filter(([k, v]) => typeof v === 'string' && (v.startsWith('data:image/') || v.startsWith('data:application/pdf')));
  if (!ent.length) return Promise.resolve(0);
  return new Promise(resolve => {
    let req; try { req = indexedDB.open('craftboard'); } catch (_) { return resolve(0); }
    req.onerror = () => resolve(0);
    req.onupgradeneeded = () => { const db = req.result; for (const n of ['kv', 'photos', 'snapshots']) if (!db.objectStoreNames.contains(n)) db.createObjectStore(n); };
    req.onsuccess = async () => { const db = req.result; const blobs = await Promise.all(ent.map(async ([k, v]) => [k, await (await fetch(v)).blob()]));
      const tx = db.transaction('photos', 'readwrite'); blobs.forEach(([k, b]) => tx.objectStore('photos').put(b, k)); tx.oncomplete = () => { db.close(); resolve(blobs.length); }; tx.onerror = () => { db.close(); resolve(0); }; };
  });
}
const backupDue = () => { const S = state.settings, last = S.lastExport ? Date.parse(S.lastExport) : 0; return Object.keys(state.days).length >= 3 && Date.now() - last > 7 * 864e5; };
// ---- Mode switch: Gentle / Balanced / Everything, one tap from Today and the + wheel ----
function modeSwitch(cls) {
  const cur = presetOf(state.settings);
  return `<div class="mode-sw ${cls || ''}" role="group" aria-label="How much to log">${Object.entries(PRESETS).map(([id, P]) => `<button class="${cur === id ? 'on' : ''}" data-act="preset" data-v="${id}" aria-pressed="${cur === id}">${P.label}</button>`).join('')}</div>${cls === 'today-modes' ? `<p class="mode-note">${esc(MODE_NOTE[cur || 'all'])}</p>` : ''}`;
}
// ---- Settings presets ----
const PRESETS = {
  gentle: { label: '🌱 Gentle', hint: 'Only the basics on Today. Meals are one tick. No trio, nudges or share reminder.', set: S => { S.detail = 'tick'; S.windDown.on = true; S.share.on = false; S.companion = true; S.showCalories = false; } },
  balanced: { label: '⚖️ Balanced', hint: 'Adds the trio, feelings, movement and crafting. Hunger before and after meals.', set: S => { S.detail = 'light'; S.windDown.on = true; S.share.on = true; S.companion = true; S.showCalories = false; } },
  all: { label: '🌈 Everything', hint: 'All of it: food and mood per meal, your day as yarn, moments, sharing.', set: S => { S.detail = 'full'; S.windDown.on = true; S.share.on = true; S.share.reply = true; S.companion = true; } },
};
const MODE_NOTE = {
  gentle: 'Today shows only the basics: meals as one tick, sleep, and your companion. No trio, no nudges, no share reminder.',
  balanced: 'Adds the daily trio, feelings, movement and crafting, and asks hunger before and after meals.',
  all: 'Everything: food and mood per meal, the yarn of your day, moments, sharing and all reminders.',
};
const modeOf = () => presetOf(state.settings) || 'all';
const presetOf = S => S.detail === 'tick' && !S.share.on ? 'gentle' : S.detail === 'light' && S.share.on ? 'balanced' : S.detail === 'full' && S.share.on ? 'all' : null;
const monthsWithData = () => new Set(Object.keys(state.days).filter(k => hasData(state.days[k])).map(k => k.slice(0, 7))).size;
// A plain explanation of how Oni-chan grows, with today's numbers filled in.
const visitorToday = () => !!(state.visitor && state.visitor.k === keyOf(today()));
function visitorCard() {
  const V = state.visitor; if (!V) return '';
  return `<section class="card visit-card"><div class="vc-pair">${pomSvg(64, 'joy')}${pomSvg(56, 'joy', { guest: true, gl: V.look })}</div><div><b>${visitorToday() ? `💞 ${esc(V.n)} is visiting today` : `💞 ${esc(V.n)}, your partner's companion`}</b><small>${visitorToday() ? `They're sitting together on the hill. Tomorrow morning ${esc(pomName())} tells you about the visit.` : `Has visited ${plural(V.count, 'time')}. ${esc(V.n)} comes along each time your partner sends you a picture with the Rhythm link.`}</small></div></section>`;
}
function howPomCard() {
  const k = keyOf(today()), { g } = dayGlow(k), L = pomLevel(), gold = goldenDay(k), n = pomName();
  const tonight = g < GLOW_ADV ? `${GLOW_ADV - g} more glow and ${esc(n)} goes on an adventure tonight.` : gold ? 'Golden thread done: a rare find is guaranteed tonight.' : g >= GLOW_FULL ? 'Fully glowing: tonight there is a chance of a rare find.' : `${esc(n)} goes on an adventure tonight. ${GLOW_FULL - g} more glow for a chance at a rare find.`;
  const row = (e, t, d) => `<li><span class="hp-e">${e}</span><span><b>${t}</b><small>${d}</small></span></li>`;
  return `<details class="card how-pom" ${ui.howOpen ? 'open' : ''}><summary><span class="hp-q">❓</span><span><b>How ${esc(n)} grows</b><small>Today: ✨ ${Math.min(g, GLOW_FULL)}/${GLOW_FULL} glow · ${tonight}</small></span></summary>
    <ol class="hp-steps">
      ${row('✨', '1. Everything you log gives glow', 'A meal, check-in, sleep or movement gives +1. A craving pause, a kind reset or crafting gives +2. Finishing a project gives +3. You can never lose glow.')}
      ${row('🌙', `2. Glow sends ${esc(n)} on night adventures`, `With ${GLOW_ADV} glow or more, ${esc(n)} goes out at night and brings back a find for the nook. You hear the story the next morning.`)}
      ${row('🧵', '3. Your daily trio is a golden thread', 'Do all three small things on Today and a rare find is guaranteed that night. Six glow in a day also gives a chance at one.')}
      ${row('🏅', '4. Stickers come from your small steps', 'Each small step has a weekly goal, like taking the stairs 3 times a week. Reach it and a sticker goes in the sticker book. Pick your steps on the Move tab.')}
      ${row('🎀', '5. Outfits come from all your glow together', `At 20, 60, 130, 230 and 380 glow ${esc(n)} gets a bandana, happi coat, explorer backpack, sakura crown and starry cape. You have ${L.g} glow${L.next ? `, so ${L.next[0] - L.g} to go for the ${esc(L.next[1].toLowerCase())}` : ''}.`)}
    </ol>
    <p class="hint">No streaks and no losing. A quiet day is just a rest day.</p></details>`;
}
function renderPomTab() {
  if (!pomOn()) return `<section class="card"><h2>${esc(pomName())} is resting</h2><p class="muted">Your companion is switched off.</p><button class="btn primary" data-act="nav" data-view="settings">Open settings</button></section>`;
  const C = state.companion, unseen = C.stories.some(s => !s.seen);
  const body = visitorCard() + howPomCard() + pomNookSheet()[1] + giftShelfCard();
  return `<div class="pom-head">${pomSvg(84, unseen ? 'joy' : '')}<div><h2>${esc(pomName())}'s world</h2>${unseen ? '<button class="btn primary sm" data-act="pom-story">🌙 Hear last night\'s story</button>' : `<small class="muted">${plural(C.stories.length, 'adventure')} so far</small>`}<button class="btn sm" data-act="letter" data-k="${keyOf(addDays(sundayOf(today()), today().getDay() === 0 && new Date().getHours() >= 12 ? 0 : -7))}">💌 Latest letter</button></div><button class="btn sm" data-act="nav" data-view="settings" style="margin-left:auto">⚙️ Settings</button></div>${body}${constellationCard()}`;
}
// Morning ritual: story, sleep, today's trio. Opens once a day, in the morning.
function morningDue() { const h = new Date().getHours(), tk = keyOf(today()); return state.settings.introSeen && state.ritual !== tk && h >= 4 && h < 13; }
// Evening ritual: wind-down, Oni-chan's goodnight, and the share picture, in one gentle flow.
function eveningDue() {
  const S = state.settings, tk = keyOf(today()), now = nowMin(), bed = toMin(S.windDown.bed) ?? 1380;
  return S.introSeen && S.windDown.on && state.eveRitual !== tk && now >= bed - S.windDown.win && now < bed + 120;
}
function eveMissing() {
  const k = keyOf(today()), d = state.days[k] || {}, now = nowMin(), out = [];
  for (const m of activeMeals(d)) if (m.on && !(d.meals && d.meals[m.id]) && toMin(m.time) <= now) out.push({ id: 'meal:' + m.id, e: '🍽️', l: m.name || 'Meal', s: `planned around ${m.time}`, act: 'ev-go', what: 'meal', v: m.id });
  if (!(d.checkins || []).length) out.push({ id: 'mood', e: '💭', l: 'How was your day?', s: 'one quick mood check-in', act: 'ev-go', what: 'mood' });
  if (!(d.moves || []).length) out.push({ id: 'move', e: '🏃', l: 'Did you move today?', s: 'a walk counts, so do stairs', act: 'ev-go', what: 'move' });
  const cur = cb && partOn('craft') ? currentProject() : null, e = cbDay(k);
  if (cur && !(e && (e.projects || []).length)) out.push({ id: 'craft', e: '🎨', l: `Crafted on ${cur.p.title || 'your project'}?`, s: 'tap if you did, even 10 minutes', act: 'ev-go', what: 'craft', v: cur.p.id });
  return out;
}
function openEvening() { state.eveRitual = keyOf(today()); save(); openSheet({ kind: 'evening', step: eveMissing().length ? 'catch' : eveBodyMissing() ? 'body' : 'wind' }); }
const eveBodyMissing = () => { const d = state.days[keyOf(today())] || {}; return gpActive() && !(d.gp && d.gp.fogPM); };
// One long serial (js/story.js). The next episode unlocks on a new day, once the last one was opened.
function storyState() { return state.settings.story || { ep: 0, readOn: null }; }
function storyEp(k) { const s = storyState(); return Math.min(STORY.length - 1, s.readOn && s.readOn < k ? s.ep + 1 : s.ep); }
function storyRead(k) { const ep = storyEp(k); state.settings.story = { ep, readOn: k }; save(); }
const storyParas = t => t.split('\n\n').map(p => `<p>${esc(p)}</p>`).join('');
function storyBlock(k) {
  const ep = storyEp(k), [t, body] = STORY[ep];
  return `<details class="bedtime"><summary data-act="story-read">📖 ${esc(pomName())} reads: episode ${ep + 1} · ${esc(t)}</summary><div class="story-txt">${storyParas(body)}</div><div class="act-row"><button class="btn sm" data-act="story-open">All episodes</button></div></details>`;
}
function storySheet() {
  const max = Math.max(storyState().ep, 0), i = Math.min(ui.storyI != null ? ui.storyI : max, max), [t, body] = STORY[i];
  return [`📖 ${STORY_TITLE}`, `<p class="hint">Episode ${i + 1} of ${STORY.length} · a new one each evening</p><h3 class="story-h">${esc(t)}</h3><div class="story-txt">${storyParas(body)}</div>${i === STORY.length - 1 ? '<p class="hint">That was the last one. You can read it all again any time.</p>' : ''}`,
    `<button class="btn" data-act="story-go" data-v="${i - 1}" ${i ? '' : 'disabled'}>‹ Earlier</button><span class="spacer"></span><button class="btn" data-act="story-go" data-v="${i + 1}" ${i < max ? '' : 'disabled'}>Later ›</button>`];
}function eveningSheet() {
  const S = state.settings, k = keyOf(today()), d = state.days[k] || {};
  if (sheet.step === 'catch') {
    const miss = eveMissing();
    return ['🌙 Before you wind down', miss.length ? `<p class="lead">A few things aren't logged yet today. Tap any you want to fill in; skip the rest, no problem at all.</p>
      ${miss.map(m => `<div class="ev-row">${m.what === 'gpfog' ? '<span class="ev-tick-sp"></span>' : `<button class="ev-tick" data-act="ev-tick" data-what="${m.what}" ${m.v ? `data-v="${esc(m.v)}"` : ''} aria-label="Done: ${esc(m.l)}">✓</button>`}<span class="ev-txt"><b>${m.e} ${esc(m.l)}</b><small>${m.what === 'mood' ? '' : esc(m.s)}</small>${m.what === 'gpfog' ? `<span class="ev-faces gp-faces">${[1, 2, 3, 4, 5].map(i => `<button data-act="ev-tick" data-what="gpfog" data-v="${i}" aria-label="${esc(GP_FOG[i])}">${['', '🌤️', '⛅', '🌥️', '☁️', '🌫️'][i]}</button>`).join('')}</span><small>1 clear … 5 can't think</small>` : ''}${m.what === 'mood' ? `<span class="ev-faces">${[['calm', '😌'], ['happy', '😊'], ['tired', '😮‍💨'], ['stressed', '😣'], ['sad', '😔']].map(([w, f]) => `<button data-act="ev-tick" data-what="mood" data-v="${w}" aria-label="${esc(emoLabel(w))}">${f}</button>`).join('')}</span>` : ''}</span>${m.what !== 'craft' && m.what !== 'gpfog' ? `<button class="ev-full" data-act="ev-go" data-what="${m.what}" ${m.v ? `data-v="${esc(m.v)}"` : ''} aria-label="Full check-in">Full ›</button>` : ''}</div>`).join('')}
      <p class="hint">✓ logs it quickly. "Full" opens the whole check-in.</p>`
      : '<p class="lead">Everything is logged for today. Lovely. 💛</p>',
      '<span class="spacer"></span><button class="btn primary" data-act="ev-wind">On to winding down</button>'];
  }
  if (sheet.step === 'body') return ['🩺 Your body today', `<p class="lead" style="margin-top:0">One tap for today, then winding down.</p>${gpForm(d, 'pm')}`, '<span class="spacer"></span><button class="btn primary" data-act="ev-wind">On to winding down</button>'];
  if (sheet.step === 'wind') {
    const done = d.wind || [];
    return [`🌙 Wind down · bedtime ${S.windDown.bed}`, `<p class="lead">More sleep is one of the strongest levers for calmer eating tomorrow. Tick what you do.</p>
      <p class="hint">Your wind-down window starts ${state.settings.windDown.win} minutes before bed. Tomorrow you get up at ${S.windDown.wake}, whatever happens tonight.</p>
      ${S.routine.wind.map((w, i) => `<button class="chk ${done.includes(w) ? 'on' : ''}" data-act="wind" data-i="${i}"><i>${done.includes(w) ? '✓' : ''}</i>${esc(w)}</button>`).join('')}<button class="btn sm ghost-edit" data-act="routine-edit">✏️ Edit activities</button>`,
      '<span class="spacer"></span><button class="btn primary" data-act="ev-next">Next</button>'];
  }
  const { g } = dayGlow(k), golden = goldenDay(k), n = pomName();
  const plan = golden ? `${n} is following your golden thread tonight. A rare find is waiting.` : g >= GLOW_ADV ? `${n} has enough glow for an adventure tonight.` : `${n} will rest and watch the stars tonight. Tomorrow is a fresh day.`;
  return [`✨ Goodnight`, `<div class="night-scene">${Array.from({ length: 18 }, (_, i) => `<i style="left:${(i * 53) % 96}%;top:${(i * 37) % 60 + 4}%;animation-delay:${(i % 5) * .5}s"></i>`).join('')}<span class="moon"></span>${pomOn() ? `<div class="ns-pom">${pomSvg(96, 'sleep')}</div>` : ''}</div>
    <p class="pom-tale">${pomOn() ? esc(plan) : 'Sleep well. Tomorrow is a fresh day.'}</p>
    ${partOn('story') ? storyBlock(k) : ''}
    <div class="ev-sum"><span>✨ ${Math.min(g, GLOW_FULL)}/${GLOW_FULL} glow</span><span>🧵 ${trioFor(k).map(id => trioItem(k, id)).filter(i => i && i.done).length}/3 trio</span>${d.sleep ? '' : ''}</div>`,
    `${d.shared ? '' : '<button class="btn" data-act="ev-share">💬 Share today</button>'}<span class="spacer"></span><button class="btn primary" data-act="close">Goodnight 🌙</button>`];
}
function openMorning() {
  const tk = keyOf(today()), d = state.days[tk] || {}, steps = [];
  if (pomOn() && state.companion.stories.some(s => !s.seen)) steps.push('story');
  if ((d.morn || []).filter(x => state.settings.routine.morn.includes(x)).length < state.settings.routine.morn.length) steps.push('wake');
  if (bodyMissing(tk)) steps.push('body');
  { const it = trioFor(tk).map(id => trioItem(tk, id)).filter(Boolean); if (modeOf() !== 'gentle' && it.some(i => !i.done)) steps.push('trio'); }
  if (backupDue()) steps.push('backup');
  if (!steps.length) steps.push('alldone');
  state.ritual = tk; save();
  openSheet({ kind: 'morning', steps, i: 0 });
}
function morningSheet() {
  const st = sheet.steps[sheet.i], last = sheet.i === sheet.steps.length - 1, dots = `<div class="m-dots">${sheet.steps.map((_, j) => `<i class="${j === sheet.i ? 'on' : ''}"></i>`).join('')}</div>`;
  const next = `<span class="spacer"></span><button class="btn primary" data-act="m-next">${last ? 'Let\'s go ✨' : 'Next'}</button>`;
  if (st === 'story') {
    const C = state.companion, ss = C.stories.filter(s => !s.seen), s = ss[ss.length - 1], it = s.item && POM_ITEM[s.item];
    const text = s.text.replace(/\{n\}/g, pomName()).replace('{i}', it ? `${it[1]} ${it[2].toLowerCase()}` : 'a lovely memory');
    return [`🌅 Good morning`, `<div class="pom-story"><div class="pom-stage">${pomSvg(110, 'joy')}${it ? `<div class="pom-find">${it[1]}</div>` : ''}</div><p class="pom-tale">${esc(text)}</p>${ss.length > 1 ? `<p class="hint">…and ${plural(ss.length - 1, 'more adventure')} in ${esc(pomName())}'s world.</p>` : ''}</div>${dots}`, next];
  }
  if (st === 'wake') {
    const done = (state.days[keyOf(today())] || {}).morn || [];
    return [`🌅 Morning routine · up at ${state.settings.windDown.wake}`, `<p class="lead">The same wake time every day, also at weekends and after a bad night, is the strongest anchor for better sleep. Tick what you did.</p>
      ${state.settings.routine.morn.map((w, i) => `<button class="chk ${done.includes(w) ? 'on' : ''}" data-act="morn" data-i="${i}"><i>${done.includes(w) ? '✓' : ''}</i>${esc(w)}</button>`).join('')}<button class="btn sm ghost-edit" data-act="routine-edit">✏️ Edit activities</button>${dots}`, next];
  }
  if (st === 'alldone') return ['🌅 Good morning', '<p class="lead">Everything for this morning is already done. Have a gentle day. 💛</p>', '<span class="spacer"></span><button class="btn primary" data-act="close">Thanks</button>'];
  if (st === 'backup') return ['💾 Weekly backup', `<p class="lead" style="margin-top:0">It's been a week. One tap saves a copy of everything (photos too). Choose Files, iCloud Drive or Google Drive in the share menu.</p><button class="btn primary" data-act="backup-share">💾 Save backup</button>${dots}`, next];
  if (st === 'body') { const tk = keyOf(today()); return ['😴 Sleep & body', `<p class="lead" style="margin-top:0">Last night, and how your body feels now. Skip anything.</p>${sleepCompact(tk)}${gpActive() ? `<h3 class="sl-h">🩺 This morning</h3>${gpForm(state.days[tk] || {}, 'am')}` : ''}${dots}`, next]; }
  const k = keyOf(today()), it = trioFor(k).map(id => trioItem(k, id)).filter(Boolean);
  return ['🧵 Today\'s trio', `<p class="lead">Three small things for today. Do all three and you spin a golden thread, which means a rare find tonight. Missing them costs nothing.</p><div class="trio-row big">${it.map(i => `<div class="trio-i ${i.done ? 'on' : ''}"><span>${i.done ? '✓' : i.ico}</span><small>${esc(i.l)}</small></div>`).join('')}</div>${dots}`, next];
}
function linkWeatherHere() {
  if (!navigator.geolocation) { toast('Location isn\'t available on this device'); return; }
  navigator.geolocation.getCurrentPosition(async pos => {
    state.settings.weather = { name: 'My location', country: '', lat: Math.round(pos.coords.latitude * 10) / 10, lon: Math.round(pos.coords.longitude * 10) / 10, here: true };
    state.wxAt = 0; save(); await fetchWeather(true); render(); toast('Weather follows your location');
  }, () => toast('No location permission. You can type your town in Settings instead.'), { maximumAge: 6 * 36e5, timeout: 15000 });
}


/* ---------- GP log: a short, time-boxed symptom log to take to the huisarts. Notes, not a diagnosis. ---------- */
// Sleep: bedtime, wake-up time and time awake in the night. Hours are worked out from those.
const SL_WK = ['No', 'Once', 'Twice', '3+ times'], SL_AW = [[15, '~15 min'], [30, '~30 min'], [60, '~1 hour'], [120, '2 hours+']];
function sleepHours(bed, up, aw) { const b = toMin(bed), u = toMin(up); if (b == null || u == null) return null; let m = u - b; if (m <= 0) m += 1440; m -= aw || 0; return Math.max(0, Math.round(m / 30) / 2); }
function lastSleep() { const ks = Object.keys(state.days).filter(k => state.days[k].sleep && state.days[k].sleep.bed).sort(); return ks.length ? state.days[ks[ks.length - 1]].sleep : null; }
function sleepDraft(k) { const d = state.days[k] || {}, s = d.sleep || {}, l = lastSleep() || {}, W = state.settings.windDown; return { bed: s.bed || l.bed || W.bed, up: s.up || (d.gp && d.gp.wake) || l.up || W.wake, wk: s.wk || 0, aw: s.aw || 0, saved: !!(s.bed && s.up) }; }
function sleepSet(k, f, v) {
  const d = dayOf(k, true), x = sleepDraft(k), s = { ...(d.sleep || {}), bed: x.bed, up: x.up, wk: x.wk, aw: x.aw };
  if (f) s[f] = v;
  if (f === 'wk' && !v) s.aw = 0;
  if (f === 'wk' && v && !s.aw) s.aw = 30;
  s.h = sleepHours(s.bed, s.up, s.wk ? s.aw : 0); if (s.h == null) return;
  if (!s.wk) { delete s.wk; delete s.aw; }
  d.sleep = s; save();
}
const wokeAt = d => (d.sleep && d.sleep.up) || (d.gp && d.gp.wake) || null;
function sleepForm(k) {
  const x = sleepDraft(k), chip = (f, v, l, on) => `<button class="chip calm ${on ? 'on' : ''}" data-act="sl-set" data-k="${k}" data-f="${f}" data-v="${v}" aria-pressed="${on}">${esc(l)}</button>`;
  return `<div class="sl-form"><div class="inline sl-times"><label>🛏️ Went to bed<input class="input" type="time" data-sl="bed" data-k="${k}" value="${esc(x.bed)}"></label><label>🌅 Woke up<input class="input" type="time" data-sl="up" data-k="${k}" value="${esc(x.up)}"></label></div>
    <div class="field"><span class="lab">Awake in the night?</span><div class="chips">${SL_WK.map((l, i) => chip('wk', i, l, x.wk === i)).join('')}</div></div>
    ${x.wk ? `<div class="field"><span class="lab">Awake for about, in total</span><div class="chips">${SL_AW.map(([m, l]) => chip('aw', m, l, x.aw === m)).join('')}</div></div>` : ''}
    <p class="sl-sum">${x.saved ? `✓ About <b>${fmtH(sleepHours(x.bed, x.up, x.wk ? x.aw : 0))}</b> of sleep` : `<button class="btn sm primary" data-act="sl-ok" data-k="${k}">✓ That's right</button> <span class="muted">about ${fmtH(sleepHours(x.bed, x.up, x.wk ? x.aw : 0))} of sleep</span>`}</p></div>`;
}
function sleepSummary(s) { if (!s) return 'not logged yet'; return s.bed && s.up ? `${s.bed}–${s.up} · ${fmtH(s.h)}${s.wk ? ` · awake ${SL_WK[s.wk].toLowerCase()}` : ''}` : fmtH(s.h); }
// What the morning still needs: sleep not saved, body questions open, or a period question that matters now.
function bodyMissing(k) { const d = state.days[k] || {}, g = d.gp || {}; return !(d.sleep && d.sleep.bed) || (gpActive() && (g.dizzy == null || !g.fogAM)) || (periodAsk(k) && d.period == null); }
function periodAsk(k) {
  if (!cycleActive()) return false; const ci = cyInfo(k), y = state.days[keyOf(addDays(parseKey(k), -1))] || {}, d = state.days[k] || {};
  return !ci.starts.length || d.period >= 1 || y.period >= 1 || (ci.n && ci.n >= ci.L - 3) || !!ui.cyAsk;
}
const usedLately = f => { const t = today(); for (let i = 1; i <= 30; i++) { const d = state.days[keyOf(addDays(t, -i))]; if (d && f(d)) return true; } return false; };
function sleepCompact(k) { const s = (state.days[k] || {}).sleep; if (!s || !s.bed || ui.slEdit === k) return sleepForm(k); return `<div class="sl-done"><span>😴 ${esc(sleepSummary(s))}</span><button class="btn sm" data-act="sl-change" data-k="${k}">Change</button></div>`; }
const GP_DIZZY = ['Fine', 'Dizzy', 'Vision went dark', 'Had to sit or hold on'];
const GP_FOG = [null, 'Clear', 'A bit hazy', 'Foggy', 'Very foggy', 'Can\'t think'];
const GP_SRC = [
  ['Standing up, dizzy or light-headed', 'https://www.thuisarts.nl/duizelig/ik-ben-duizelig'],
  ['Light feeling in your head', 'https://www.thuisarts.nl/licht-gevoel-in-hoofd'],
  ['Sleeping badly, waking early', 'https://www.thuisarts.nl/slecht-slapen/ik-slaap-slecht-wat-kan-zijn'],
  ['Tired, brain fog', 'https://www.thuisarts.nl/moeheid/ik-ben-moe-wat-kan-ik-eraan-doen'],
  ['Eating', 'https://www.thuisarts.nl/gezond-eten/ik-wil-gezond-eten'],
  ['Moving', 'https://www.thuisarts.nl/gezond-leven/ik-wil-gezond-bewegen'],
  ['Stress and feelings', 'https://www.thuisarts.nl/stress/ik-wil-beter-omgaan-met-stress'],
  ['Symptoms before your period (keep notes for 3 months)', 'https://www.thuisarts.nl/premenstrueel-syndroom/hoe-weet-ik-of-ik-premenstrueel-syndroom-heb'],
  ['Irregular periods', 'https://www.thuisarts.nl/vaginaal-bloedverlies/ik-heb-onregelmatig-vaginaal-bloedverlies']
];
function gpSources(open) { return `<details class="gp-src" ${open ? 'open' : ''}><summary>📚 Sources: thuisarts.nl</summary><ul>${GP_SRC.map(([l, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(l)}</a> <small>${u.replace('https://www.', '')}</small></li>`).join('')}</ul></details>`; }
function gpActive() { return state.settings.body !== false; }
function gpForm(d, part) {
  const g = d.gp || {}, chip = (f, v, l, on) => `<button class="chip calm ${on ? 'on' : ''}" data-act="gp-set" data-f="${f}" data-v="${v}" aria-pressed="${on}">${esc(l)}</button>`;
  let h = '';
  if (part !== 'pm') {
    h += `<div class="field"><span class="lab">When you stood up this morning</span><div class="chips">${GP_DIZZY.map((l, i) => chip('dizzy', i, l, g.dizzy === i)).join('')}</div></div>
    <div class="field"><span class="lab">Your head right now</span><div class="chips">${[1, 2, 3, 4, 5].map(i => chip('fogAM', i, GP_FOG[i], g.fogAM === i)).join('')}</div></div>
    ${part === 'am' && !g.pl && !usedLately(x => x.gp && x.gp.pl) ? '' : `<details class="gp-more" ${g.pl || g.ps ? 'open' : ''}><summary>Optional: pulse lying down and standing</summary><p class="hint">Lie down 5 minutes, count your pulse for a minute. Then stand up and count again after 3 minutes. Only if you feel up to it.</p>
      <div class="inline"><input class="input" type="number" inputmode="numeric" min="30" max="220" placeholder="lying" data-gp="pl" value="${g.pl || ''}" aria-label="Pulse lying"><input class="input" type="number" inputmode="numeric" min="30" max="220" placeholder="standing" data-gp="ps" value="${g.ps || ''}" aria-label="Pulse standing"></div></details>`}`;
  }
  if (cycleActive()) h += !part || periodAsk(keyOf(today())) ? `<div class="field"><span class="lab">🩸 Bleeding today?</span>${periodChips(keyOf(today()))}</div>` : '<button class="linkbtn" data-act="cy-ask">🩸 Period today?</button>';
  if (part !== 'am') h += `<div class="field"><span class="lab">${part === 'pm' ? 'Brain fog today, overall' : 'This evening: brain fog today, overall'}</span><div class="chips">${[1, 2, 3, 4, 5].map(i => chip('fogPM', i, GP_FOG[i], g.fogPM === i)).join('')}</div></div>`;
  if (part === 'pm' && !g.note && !ui.noteShow && !usedLately(x => x.gp && x.gp.note)) h += '<button class="linkbtn" data-act="note-show">＋ Add a note</button>';
  else if (part !== 'am') h += `<div class="field"><label for="gp-note">Anything else? <span style="font-weight:400">(optional)</span></label><input class="input" id="gp-note" data-gp="note" maxlength="300" value="${esc(g.note || '')}" placeholder="e.g. headache, very busy day, skipped lunch"></div>`;
  return h;
}
function gpLine(k, d) {
  if (!gpActive()) return '';
  const g = d.gp || {}, bits = [g.dizzy != null ? GP_DIZZY[g.dizzy].toLowerCase() + ' standing up' : '', g.fogAM ? `fog ${g.fogAM}/5 morning` : '', g.fogPM ? `${g.fogPM}/5 evening` : '', d.period ? `🩸 ${PERIOD[d.period].toLowerCase()}` : '', cycleActive() && cycleDayOf(k) ? `cycle day ${cycleDayOf(k)}` : ''].filter(Boolean);
  return `<div class="gp-line"><b>🩺 Body</b><span>${bits.length ? esc(bits.join(' · ')) : 'nothing noted today'}</span><button class="btn sm" data-act="gp-open">${bits.length ? 'Edit' : 'Note'}</button><button class="btn sm" data-act="gp-sum">For my GP</button></div>`;
}
const gpSpan = () => ui.gpFrom && isKey(ui.gpFrom) && ui.gpFrom <= keyOf(today()) ? Math.min(366, kDiff(ui.gpFrom, keyOf(today())) + 1) : (ui.gpDays || 14);
const gpQs = () => state.gpQs || [];
function gpRows() {
  const n = gpSpan(), out = [], t0 = today();
  for (let i = n - 1; i >= 0; i--) { const dt = addDays(t0, -i), k = keyOf(dt), d = state.days[k] || {}, e = cbDay(k);
    out.push({ k, dt, d, g: d.gp || {}, sleep: d.sleep, eats: eatsOf(d), moods: [...new Set((d.checkins || []).flatMap(c => c.emotions))], moves: d.moves || [], crafted: !!(e && (e.projects || []).length) }); }
  return out;
}
function gpSummaryHtml() {
  const rows = gpRows().filter(r => Object.keys(r.g).length || r.d.period || r.sleep || r.eats.length || r.moods.length || r.moves.length || r.crafted), S = state.settings;
  const n = rows.length, dz = rows.filter(r => r.g.dizzy >= 1).length, dark = rows.filter(r => r.g.dizzy >= 2).length, sit = rows.filter(r => r.g.dizzy === 3).length;
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const wakes = rows.map(r => toMin(wokeAt(r.d))).filter(m => m != null), early = wakes.filter(m => m < 330).length;
  const avgT = a => { if (!a.length) return '–'; const m = Math.round(avg(a)); return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
  const fogs = rows.flatMap(r => [r.g.fogAM, r.g.fogPM]).filter(Boolean);
  const pulses = rows.filter(r => r.g.pl && r.g.ps);
  const slept = rows.filter(r => r.sleep);
  const eatDays = rows.filter(r => r.eats.length), firsts = eatDays.map(r => Math.min(...r.eats.map(e => toMin(e.at)).filter(m => m != null))).filter(Number.isFinite);
  const pauses = rows.reduce((a, r) => a + (r.d.pauses || []).length, 0);
  const feel = {}; rows.forEach(r => r.moods.forEach(w => { feel[w] = (feel[w] || 0) + 1; }));
  const topFeel = Object.entries(feel).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([w, c]) => `${emoLabel(w)} (${c} ${c === 1 ? 'day' : 'days'})`);
  const movedDays = rows.filter(r => r.moves.length).length, mins = rows.reduce((a, r) => a + r.moves.reduce((x, m) => x + (m.mins || 0), 0), 0);
  const craftDays = rows.filter(r => r.crafted).length;
  const body = [
    `${rows.some(r => r.sleep && r.sleep.bed) ? '' : `Usual bedtime ${S.windDown.bed}. `}Woke on average at ${avgT(wakes)}${wakes.length ? `, before 05:30 on ${early} of ${wakes.length} mornings` : ''}.`,
    `Standing up in the morning: dizzy on ${dz} of ${n} days, vision went dark on ${dark}, had to sit down or hold on on ${sit}.`,
    `Brain fog (1 clear to 5 can't think): average ${fogs.length ? avg(fogs).toFixed(1) : '–'}, foggy (3 or more) on ${rows.filter(r => (r.g.fogAM || 0) >= 3 || (r.g.fogPM || 0) >= 3).length} of ${n} days.`,
    pulses.length ? `Pulse lying to standing (after 3 min): ${pulses.map(r => `${r.g.pl}→${r.g.ps}`).join(', ')}.` : '',
  ].filter(Boolean);
  const life = [
    slept.filter(r => r.sleep.bed).length ? `Bedtime on average ${avgT(slept.filter(r => r.sleep.bed).map(r => { const m = toMin(r.sleep.bed); return m < 720 ? m + 1440 : m; })).replace(/^(\d\d)/, h => pad(+h % 24))}. Awake in the night on ${slept.filter(r => r.sleep.wk).length} of ${slept.filter(r => r.sleep.bed).length} nights.` : '',
    slept.length ? `Sleep: ${fmtH(Math.round(avg(slept.map(r => r.sleep.h)) * 2) / 2)} a night on average (${slept.length} nights noted), under 6 hours on ${slept.filter(r => r.sleep.h < 6).length}.` : '',
    eatDays.length ? `Eating: ${avg(eatDays.map(r => r.eats.length)).toFixed(1)} meals and snacks a day on average, 3 or more on ${eatDays.filter(r => r.eats.length >= 3).length} of ${eatDays.length} days${firsts.length ? `, first food on average at ${avgT(firsts)}` : ''}.${pauses ? ` Paused for a craving ${pauses} times.` : ''}` : '',
    topFeel.length ? `Feelings noted most: ${topFeel.join(', ')}.` : '',
    `Movement: moved on ${movedDays} of ${n} days${mins ? `, ${mins} minutes in total` : ''}.`,
    `Crafting (my way to relax): on ${craftDays} of ${n} days.`,
  ].filter(Boolean);
  const lines = [`${ui.gpFrom ? `Since ${dfmt(parseKey(ui.gpFrom), { day: 'numeric', month: 'long' })}` : `Last ${ui.gpDays || 14} days`}, ${n} with notes${n ? ` (${dfmt(rows[0].dt, { day: 'numeric', month: 'long' })} to ${dfmt(rows[n - 1].dt, { day: 'numeric', month: 'long' })})` : ''}.`, ...body, ...life];
  const cyOn = cycleActive() && cycleStarts().length > 0, cyS = cyOn ? cycleStarts() : []; rows.forEach(r => { r.cday = cyOn ? cycleDayOf(r.k, cyS) : null; });
  const cell = v => `<td>${v}</td>`;
  const table = `<div class="gp-scroll"><table class="gp-table"><thead><tr><th>Day</th>${cyOn ? '<th>Cycle</th>' : ''}<th>Woke</th><th>Slept</th><th>Standing up</th><th>Fog</th><th>Meals</th><th>Feelings</th><th>Moved</th><th>Craft</th></tr></thead><tbody>${rows.map(r => `<tr>${cell(esc(dfmt(r.dt, { weekday: 'short', day: 'numeric', month: 'short' })))}${cyOn ? cell(`${r.cday || '–'}${r.d.period ? ' 🩸' : ''}`) : ''}${cell(esc(wokeAt(r.d) || '–'))}${cell(r.sleep ? fmtH(r.sleep.h) : '–')}${cell(r.g.dizzy != null ? esc(GP_DIZZY[r.g.dizzy]) : '–')}${cell(`${r.g.fogAM || '–'}/${r.g.fogPM || '–'}`)}${cell(r.eats.length || '–')}${cell(esc(r.moods.slice(0, 2).map(emoLabel).join(', ') || '–'))}${cell(r.moves.length ? esc(r.moves.map(m => m.mins ? `${m.mins}m` : '✓').join(' ')) : '–')}${cell(r.crafted ? '✓' : '–')}</tr>`).join('')}</tbody></table></div>`;
  const notes = rows.filter(r => r.g.note).map(r => `<li>${esc(dfmt(r.dt, { day: 'numeric', month: 'short' }))}: ${esc(r.g.note)}</li>`).join('');
  return { lines, body, life, html: `<div class="gp-sum"><h1>Notes for my GP</h1><p class="gp-sub">${esc(lines[0])}</p>${gpQs().length ? `<h2>My questions</h2><ol>${gpQs().map(q => `<li>${esc(q.t)}</li>`).join('')}</ol>` : ''}<h2>Symptoms</h2><ul>${body.map(l => `<li>${esc(l)}</li>`).join('')}</ul><h2>Daily life</h2><ul>${life.map(l => `<li>${esc(l)}</li>`).join('')}</ul>${table}${cyOn ? `<h2>Cycle</h2>${cycleHtml(true)}` : ''}${notes ? `<h2>My notes</h2><ul>${notes}</ul>` : ''}<h2>Sources</h2><ul class="gp-srclist">${GP_SRC.map(([l, u]) => `<li>${esc(l)}: <a href="${u}" target="_blank" rel="noopener">${u.replace('https://www.', '')}</a></li>`).join('')}</ul><p class="gp-foot">My own daily notes from the Rhythm app, written down to make the appointment easier. Not a diagnosis.</p></div>` };
}
function gpSummaryText() {
  const { lines } = gpSummaryHtml(), rows = gpRows().filter(r => Object.keys(r.g).length || r.d.period || r.sleep || r.eats.length || r.moods.length || r.moves.length || r.crafted);
  const cyOn = cycleActive() && cycleStarts().length > 0, cyS = cyOn ? cycleStarts() : [];
  return ['Notes for my GP', '', ...(gpQs().length ? ['My questions:', ...gpQs().map((q, i) => `${i + 1}. ${q.t}`), ''] : []), ...lines.map(l => '• ' + l), ...(cyOn ? ['', 'Cycle:', ...cycleText().map(l => '• ' + l)] : []), '', ...rows.map(r => `${dfmt(r.dt, { weekday: 'short', day: 'numeric', month: 'short' })}${cyOn && cycleDayOf(r.k, cyS) ? ` (cycle day ${cycleDayOf(r.k, cyS)}${r.d.period ? ', period' : ''})` : ''}: ${r.sleep && r.sleep.bed ? `bed ${r.sleep.bed}, ` : ''}woke ${wokeAt(r.d) || '–'}, slept ${r.sleep ? fmtH(r.sleep.h) : '–'}${r.sleep && r.sleep.wk ? ` (awake ${SL_WK[r.sleep.wk].toLowerCase()} in the night)` : ''}, standing: ${r.g.dizzy != null ? GP_DIZZY[r.g.dizzy].toLowerCase() : '–'}, fog ${r.g.fogAM || '–'}/${r.g.fogPM || '–'}, ate ${r.eats.length}×, ${r.moods.length ? 'felt ' + r.moods.slice(0, 2).map(emoLabel).join(' and ') + ', ' : ''}${r.moves.length ? 'moved, ' : ''}${r.crafted ? 'crafted' : 'no crafting'}${r.g.note ? `. ${r.g.note}` : ''}`), '', 'Sources (thuisarts.nl):', ...GP_SRC.map(([l, u]) => `• ${l}: ${u}`)].join('\n');
}
function gpQsEditor() {
  return `<div class="gp-qs"><b>❓ Questions for your GP</b>${gpQs().length ? `<ul>${gpQs().map(q => `<li><span>${esc(q.t)}</span><button class="linkbtn" data-act="gpq-del" data-id="${esc(q.id)}" aria-label="Remove question">×</button></li>`).join('')}</ul>` : '<p class="hint" style="margin:4px 0">Write them down whenever they come up. They print at the top.</p>'}<div class="inline"><input class="input" id="gpq-in" maxlength="300" placeholder="e.g. Could my iron be low?"><button class="btn" data-act="gpq-add">Add</button></div></div>`;
}
function gpSheet() {
  if (sheet.kind === 'gplog') { const d = state.days[keyOf(today())] || {}; return ['😴 Sleep & body · today', `<p class="lead">A few taps, only what you remember. Skip anything.</p>${sleepForm(keyOf(today()))}<h3 class="sl-h">🩺 Body</h3>${gpForm(d)}${gpQsEditor()}${gpSources()}`, '<span class="spacer"></span><button class="btn primary" data-act="close">Done</button>']; }
  const { html } = gpSummaryHtml();
  return ['🩺 For your huisarts', `<div class="chips" style="margin-bottom:6px">${[14, 30, 60].map(n => `<button class="chip ${!ui.gpFrom && (ui.gpDays || 14) === n ? 'on' : ''}" data-act="gp-days" data-v="${n}">Last ${n} days</button>`).join('')}</div><label class="gp-from">Or from <input class="input" type="date" data-gpfrom="1" max="${keyOf(today())}" value="${esc(ui.gpFrom || '')}"></label>${gpQsEditor()}${html}<p class="hint">Tip: write down your questions too, and bring a list of anything you take (medicines, supplements, caffeine).</p>`,
    '<button class="btn" data-act="gp-copy">Copy as text</button><span class="spacer"></span><button class="btn primary" data-act="gp-print">Print or save PDF</button>'];
}
