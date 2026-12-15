'use strict';
/* ---------- Craftboard (read from the same device) ---------- */
let cb = null;
let installEvt = null;
function readCraftboard() {
  return new Promise(resolve => {
    if (!('indexedDB' in window)) return resolve(null);
    let req; try { req = indexedDB.open('craftboard'); } catch (_) { return resolve(null); }
    req.onupgradeneeded = () => { try { req.transaction.abort(); } catch (_) { /* never create an empty database */ } };
    req.onerror = () => resolve(null); req.onblocked = () => resolve(null);
    req.onsuccess = () => {
      const db = req.result;
      try { const g = db.transaction('kv', 'readonly').objectStore('kv').get('state'); g.onsuccess = () => { db.close(); resolve(g.result && typeof g.result === 'object' ? g.result : null); }; g.onerror = () => { db.close(); resolve(null); }; }
      catch (_) { db.close(); resolve(null); }
    };
  });
}
const cbDay = k => (cb && cb.days && cb.days[k]) || null;
const cbProject = id => (cb && Array.isArray(cb.projects) ? cb.projects.find(p => p.id === id) : null);
const cbDisc = id => (cb && Array.isArray(cb.disciplines) ? cb.disciplines.find(x => x.id === id) : null);
function craftCard(k) {
  const e = cbDay(k), isToday = k === keyOf(today());
  const ps = e ? (Array.isArray(e.projects) ? e.projects : []).map(cbProject).filter(Boolean) : [];
  if (!ps.length && !(e && e.rest)) {
    return isToday ? `<section class="card"><h2>🎨 Crafting</h2><p class="muted" style="font-size:14px">Did you craft today?</p><a class="btn sm" href="craft.html?checkin=1" style="display:inline-flex;align-items:center;text-decoration:none;color:inherit">Craft check-in</a></section>` : '';
  }
  return `<section class="card"><h2>🎨 Crafting <a href="craft.html${isToday ? '?checkin=1' : ''}" style="font-size:13px;color:var(--accent-strong);font-weight:600">${isToday ? 'Edit' : 'Open'}</a></h2>${ps.length ? `<div class="craft-row">${ps.map(p => { const di = cbDisc(p.disciplineId); return `<span>${di ? esc(di.emoji) + ' ' : ''}${esc(p.title || 'Untitled')}</span>`; }).join('')}</div>` : '<p class="muted">Rest day</p>'}</section>`;
}
function greeting() { const h = new Date().getHours(); return h < 6 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; }
// The project you're most likely working on: pinned first, then the one you crafted on most recently.
function currentProject() {
  if (!cb || !Array.isArray(cb.projects)) return null;
  const active = cb.projects.filter(p => p.status === 'active');
  if (!active.length) return null;
  const last = id => Object.keys(cb.days || {}).filter(k => (cb.days[k].projects || []).includes(id)).sort().pop() || '';
  return active.map(p => ({ p, last: last(p.id) })).sort((a, b) => (b.p.pinned ? 1 : 0) - (a.p.pinned ? 1 : 0) || b.last.localeCompare(a.last) || (b.p.updated || 0) - (a.p.updated || 0))[0];
}
function projProgress(p) {
  if (p.status === 'done') return 100;
  if (Array.isArray(p.steps) && p.steps.length && !p.ongoing) return Math.round(p.steps.filter(x => x.done).length / p.steps.length * 100);
  return Math.max(0, Math.min(100, Number(p.progress) || 0));
}
const photoCache = new Map();
function cbPhoto(id) {
  if (photoCache.has(id)) return Promise.resolve(photoCache.get(id));
  return new Promise(resolve => {
    let req; try { req = indexedDB.open('craftboard'); } catch (_) { return resolve(null); }
    req.onupgradeneeded = () => { try { req.transaction.abort(); } catch (_) {} };
    req.onerror = () => resolve(null);
    req.onsuccess = () => { const db = req.result; try { const g = db.transaction('photos', 'readonly').objectStore('photos').get(id); g.onsuccess = () => { db.close(); const u = g.result instanceof Blob ? URL.createObjectURL(g.result) : null; photoCache.set(id, u); resolve(u); }; g.onerror = () => { db.close(); resolve(null); }; } catch (_) { db.close(); resolve(null); } };
  });
}
function craftHero() {
  if (!cb) return '';
  const tk = keyOf(today()), e = cbDay(tk), cur = currentProject(), dd = state.days[tk] || {};
  const todayIds = e ? (e.projects || []).filter(id => cbProject(id)) : [];
  const active = Array.isArray(cb.projects) ? cb.projects.filter(p => p.status === 'active') : [];
  if (!cur && !todayIds.length) {
    return `<section class="card hero"><div class="hb"><div class="row"><div><b>🎨 Nothing on the go right now</b><small>Pick an idea and start something you'll enjoy.</small></div><a class="btn primary sm" href="craft.html?tab=projects" style="text-decoration:none;display:inline-flex;align-items:center">Projects</a></div></div></section>`;
  }
  // Photos: every project you crafted on today (max 5), otherwise the one you're most likely to pick up.
  const shown = (todayIds.length ? todayIds.map(cbProject) : [cur.p]).filter(Boolean).slice(0, 5);
  const done = todayIds.length > 0, compact = done && dd.craftDone;
  const tiles = shown.map((p, i) => {
    const di = cbDisc(p.disciplineId), ph = Array.isArray(p.photos) && p.photos.length ? p.photos[p.photos.length - 1] : null, pr = projProgress(p);
    if (ph) cbPhoto(ph).then(u => { const el = document.getElementById('hero-ph-' + i); if (u && el) el.style.backgroundImage = `linear-gradient(180deg,transparent 40%,rgba(0,0,0,.5)),url("${u}")`; });
    return `<a href="craft.html" id="hero-ph-${i}" class="ph" style="text-decoration:none${di && /^#[0-9a-f]{6}$/i.test(di.color) ? `;background-color:${di.color}` : ''}"><span>${di ? esc(di.emoji) + ' ' : ''}${esc(p.title || 'Untitled')}${pr ? ` <small>${pr}%</small>` : ''}</span></a>`;
  }).join('');
  const strip = `<div class="ph-strip n${shown.length}${compact ? ' small' : ''}">${tiles}</div>`;
  if (compact) {
    return `<section class="card hero">${strip}<div class="hb"><div class="row"><div><b>✓ Crafted today</b><small>${todayIds.length === 1 ? esc(cbProject(todayIds[0]).title || 'Untitled') : plural(todayIds.length, 'project')}${(dd.craftPhotos || []).length ? ` · ${plural(dd.craftPhotos.length, 'photo')}` : ''}</small></div><button class="btn sm" data-act="craft-edit">✎ Edit</button></div></div></section>`;
  }
  const last = id => Object.keys(cb.days || {}).filter(k => (cb.days[k].projects || []).includes(id)).sort().pop() || '';
  const chips = [...new Set([...todayIds, ...active.slice().sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || last(b.id).localeCompare(last(a.id))).map(x => x.id)])].slice(0, 8).map(cbProject).filter(Boolean);
  const sub = done ? `Tap every project you worked on, then Done` : cur && cur.last ? `Last time ${cur.last === keyOf(addDays(today(), -1)) ? 'yesterday' : esc(dfmt(parseKey(cur.last), { weekday: 'long', day: 'numeric', month: 'short' }))} · tap what you worked on` : 'Tap what you worked on';
  return `<section class="card hero">${strip}
    <div class="hb"><b>${done ? 'Lovely, you crafted today' : 'Crafting today?'}</b><small>${sub}</small>
    <div class="craft-chips">${chips.map(x => { const on = todayIds.includes(x.id), dx = cbDisc(x.disciplineId); return `<button class="chip ${on ? 'on' : ''}" data-act="crafted" data-id="${esc(x.id)}" aria-pressed="${on}">${on ? '✓ ' : (dx ? esc(dx.emoji) + ' ' : '')}${esc(x.title || 'Untitled')}</button>`; }).join('')}</div>
    ${done ? `<div class="row" style="margin-top:10px"><label class="link-btn file-btn" style="padding-left:0;flex:1">📷 Add a photo<input type="file" accept="image/*" data-file="craftphoto" data-id="${esc(todayIds[todayIds.length - 1])}"></label><button class="btn primary sm" data-act="craft-done">Done ✓</button></div>` : ''}</div></section>`;
}
function ideaCard() {
  if (!cb || !Array.isArray(cb.projects)) return '';
  const ideas = cb.projects.filter(p => p.status === 'idea' || p.status === 'planned');
  if (!ideas.length) return '';
  const hrs = sz => (cb.settings && cb.settings.sizeHours && cb.settings.sizeHours[sz]) || { XS: 1, S: 3, M: 8, L: 20, XL: 40 }[sz] || 8;
  const dow = today().getDay(), weekend = dow === 0 || dow === 5 || dow === 6;
  const pick = ideas.slice().sort((a, b) => (b.status === 'planned' ? 1 : 0) - (a.status === 'planned' ? 1 : 0) || hrs(a.size) - hrs(b.size))[0];
  return `<section class="card idea-card"><h2>✨ ${weekend ? 'Craft idea for this weekend' : 'Waiting for you'} <small>${plural(ideas.length, 'idea')}</small></h2>
    <p style="font-size:14px"><b>${esc(pick.title || 'Untitled')}</b> <span class="muted">· about ${hrs(pick.size)} ${hrs(pick.size) === 1 ? 'hour' : 'hours'}</span></p>
    <a href="craft.html?tab=projects">See all ideas ›</a></section>`;
}
// Records crafting today in Craftboard's own data, the same way its check-in does.
function cbToggleCrafted(id) {
  return new Promise(resolve => {
    let req; try { req = indexedDB.open('craftboard'); } catch (_) { return resolve(false); }
    req.onupgradeneeded = () => { try { req.transaction.abort(); } catch (_) {} };
    req.onerror = () => resolve(false);
    req.onsuccess = () => {
      const db = req.result;
      try {
        const tx = db.transaction('kv', 'readwrite'), st = tx.objectStore('kv'), g = st.get('state');
        g.onsuccess = () => {
          const s = g.result; if (!s || typeof s !== 'object') { tx.abort(); return; }
          const t = keyOf(today()); s.days = s.days || {}; s.activity = Array.isArray(s.activity) ? s.activity : [];
          const e = s.days[t] || (s.days[t] = { projects: [], mood: '' }); e.projects = Array.isArray(e.projects) ? e.projects : [];
          if (e.projects.includes(id)) { e.projects = e.projects.filter(x => x !== id); if (!e.projects.length && !e.mood && !e.rest) delete s.days[t]; }
          else { e.projects.push(id); delete e.rest; if (!s.activity.includes(t)) { s.activity.push(t); s.activity.sort(); } }
          const pr = (s.projects || []).find(x => x.id === id); if (pr) pr.updated = Date.now();
          st.put(s, 'state'); cb = s;
        };
        tx.oncomplete = () => { db.close(); resolve(true); };
        tx.onerror = tx.onabort = () => { db.close(); resolve(false); };
      } catch (_) { db.close(); resolve(false); }
    };
  });
}

async function compressImage(file, max = 1600, q = 0.82) {
  const bmp = await createImageBitmap(file);
  const sc = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); if (bmp.close) bmp.close();
  return new Promise(r => c.toBlob(r, 'image/jpeg', q));
}
// Saves the photo with the project in Craft (so it shows in its gallery too) and on today's page.
async function addCraftPhoto(file, pid) {
  let blob; try { blob = await compressImage(file); } catch (e) { return toast('That photo could not be read.'); }
  const id = uid();
  const ok = await new Promise(resolve => {
    let req; try { req = indexedDB.open('craftboard'); } catch (_) { return resolve(false); }
    req.onupgradeneeded = () => { try { req.transaction.abort(); } catch (_) {} };
    req.onerror = () => resolve(false);
    req.onsuccess = () => {
      const db = req.result;
      try {
        const tx = db.transaction(['kv', 'photos'], 'readwrite');
        tx.objectStore('photos').put(blob, id);
        const g = tx.objectStore('kv').get('state');
        g.onsuccess = () => { const s = g.result; const pr = s && (s.projects || []).find(x => x.id === pid); if (!pr) { tx.abort(); return; } pr.photos = [...(pr.photos || []), id]; pr.updated = Date.now(); tx.objectStore('kv').put(s, 'state'); cb = s; };
        tx.oncomplete = () => { db.close(); resolve(true); };
        tx.onerror = tx.onabort = () => { db.close(); resolve(false); };
      } catch (_) { db.close(); resolve(false); }
    };
  });
  if (!ok) return toast('Could not save the photo.');
  const k = keyOf(today()), d = dayOf(k, true); d.craftPhotos = [...(d.craftPhotos || []), id];
  photoCache.delete(id); save(); render(); toast('📷 Added to your craft diary');
}
function renderDiary() {
  const y = ui.year, cy = today().getFullYear(), entries = [];
  for (const k of Object.keys(state.days).filter(k => k.startsWith(String(y))).sort().reverse()) for (const id of state.days[k].craftPhotos || []) entries.push([k, id]);
  let h = `<div class="periodbar"><button class="navbtn" data-act="yr" data-d="-1" aria-label="Previous year">‹</button><div class="period-label"><strong>${y}</strong><small>craft diary</small></div><button class="navbtn" data-act="yr" data-d="1" aria-label="Next year" ${y >= cy ? 'disabled' : ''}>›</button></div>
    ${lensBar()}`;
  if (!entries.length) return h + `<section class="card"><p>No photos yet. After you tap "I crafted" on Today, you can add a photo of what you made that day. They collect here, month by month.</p></section>`;
  let month = '';
  h += '<section class="card">';
  for (const [k, id] of entries) {
    const m = k.slice(0, 7);
    if (m !== month) { if (month) h += '</div>'; month = m; h += `<h2 style="margin-top:${h.endsWith('<section class="card">') ? 0 : 14}px">${esc(dfmt(parseKey(k), { month: 'long' }))}</h2><div class="diary">`; }
    h += `<button class="dph" data-act="goto-day" data-k="${k}"><img data-cbphoto="${esc(id)}" alt="Craft photo from ${esc(dfmt(parseKey(k), { day: 'numeric', month: 'long' }))}"><span>${parseKey(k).getDate()}</span></button>`;
  }
  return h + '</div></section>';
}
function hydrateCbPhotos() { document.querySelectorAll('img[data-cbphoto]').forEach(img => cbPhoto(img.dataset.cbphoto).then(u => { if (u) img.src = u; else img.closest('.dph') && img.closest('.dph').classList.add('missing'); })); }

function monthStats(mk) {
  const [y, m] = mk.split('-').map(Number), last = new Date(y, m, 0).getDate(), tk = keyOf(today()), S = state.settings;
  const keys = Array.from({ length: last }, (_, i) => keyOf(new Date(y, m - 1, i + 1))).filter(k => k <= tk);
  const r = { mk, days: keys.length, eaten: 0, planned: 0, sleeps: [], words: {}, quads: {}, sport: 0, walks: 0, moveMins: 0, steps: 0, pauses: 0, drops: [], resets: 0, crafted: 0, photos: [], checkins: 0, bingo: bingoLines(state.bingo[mk] || {}), bingoN: Object.keys(state.bingo[mk] || {}).length };
  for (const k of keys) {
    const d = state.days[k] || {}, ms = S.meals.filter(x => x.on);
    if (hasData(d)) { r.planned += ms.length; r.eaten += ms.filter(x => d.meals && d.meals[x.id]).length; }
    if (d.sleep) r.sleeps.push(d.sleep.h);
    for (const c of d.checkins || []) { r.checkins++; c.emotions.forEach(w => { r.words[w] = (r.words[w] || 0) + 1; if (EMO[w]) r.quads[EMO[w]] = (r.quads[EMO[w]] || 0) + 1; }); }
    for (const mv of d.moves || []) { r.moveMins += mv.mins || 0; if (mv.type === 'walk') r.walks++; else if (mv.type === 'sport' || mv.mins >= 20) r.sport++; }
    r.steps += (d.ch || []).length;
    for (const pz of d.pauses || []) { r.pauses++; if (pz.u1 && pz.u2) r.drops.push(pz.u1 - pz.u2); }
    r.resets += (d.resets || []).length;
    if (((cbDay(k) || {}).projects || []).length) r.crafted++;
    r.photos.push(...(d.craftPhotos || []));
  }
  r.finished = cb && Array.isArray(cb.projects) ? cb.projects.filter(x => x.status === 'done' && String(x.endDate || '').startsWith(mk)) : [];
  return r;
}
function openWrapped(mk) { openSheet({ kind: 'wrapped', mk }); }
function wrappedSheet() {
  const r = monthStats(sheet.mk), name = dfmt(parseKey(sheet.mk + '-01'), { month: 'long', year: 'numeric' });
  const topWords = Object.entries(r.words).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const qTot = Object.values(r.quads).reduce((a, b) => a + b, 0);
  let b = `<p class="lead">Here's what ${esc(dfmt(parseKey(sheet.mk + '-01'), { month: 'long' }))} looked like. Every bit of it counts.</p>` + (statGrid([
    [r.planned ? Math.round(r.eaten / r.planned * 100) + '%' : '', 'regular meals and snacks', r.planned], [r.sleeps.length ? fmtH(Math.round(avg(r.sleeps) * 2) / 2) : '', 'average sleep', r.sleeps.length],
    [r.crafted, r.crafted === 1 ? 'day crafting' : 'days crafting', r.crafted], [r.finished.length, r.finished.length === 1 ? 'project finished' : 'projects finished', r.finished.length],
    [r.sport, 'sport sessions', r.sport], [r.walks, r.walks === 1 ? 'walk' : 'walks', r.walks],
    [r.steps, 'small steps ticked', r.steps], [`${r.bingoN}/9`, `bingo${r.bingo ? ` · ${r.bingo === 8 ? 'full card' : plural(r.bingo, 'line')}` : ''}`, r.bingoN],
    [r.pauses, `${r.pauses === 1 ? 'pause' : 'pauses'}${r.drops.length ? `, urge −${avg(r.drops).toFixed(0)}` : ''}`, r.pauses], [r.resets, r.resets === 1 ? 'kind reset' : 'kind resets', r.resets]]) || '<p class="muted">Nothing logged this month yet.</p>');
  if (qTot) b += `<section class="card"><h2>Your moods <small>${plural(r.checkins, 'check-in')}</small></h2><div style="display:flex;height:14px;border-radius:7px;overflow:hidden;margin-bottom:8px">${QUADS.map(q => r.quads[q[0]] ? `<i style="width:${r.quads[q[0]] / qTot * 100}%;background:${q[2]}"></i>` : '').join('')}</div>
    ${topWords.length ? `<p style="font-size:14px">Most often: ${topWords.map(([w, n]) => `<b>${esc(emoLabel(w))}</b> (${n})`).join(', ')}</p>` : ''}</section>`;
  if (r.finished.length) b += `<section class="card"><h2>🏆 Finished</h2><div class="craft-row">${r.finished.map(x => `<span>${esc(x.title || 'Untitled')}</span>`).join('')}</div></section>`;
  if (r.photos.length) b += `<section class="card"><h2>📷 Craft diary</h2><div class="diary">${r.photos.slice(0, 9).map(id => `<div class="dph"><img data-cbphoto="${esc(id)}" alt=""></div>`).join('')}</div></section>`;
  setTimeout(hydrateCbPhotos, 0);
  return [`🎁 ${esc(name)}, wrapped`, b, '<span class="spacer"></span><button class="btn primary" data-act="close">Close</button>'];
}
function wrappedCard() {
  const t = today(); if (t.getDate() > 7) return '';
  const prev = new Date(t.getFullYear(), t.getMonth() - 1, 1), mk = `${prev.getFullYear()}-${pad(prev.getMonth() + 1)}`;
  const any = Object.keys(state.days).some(k => k.startsWith(mk)); if (!any) return '';
  return `<section class="card" style="background:var(--rasp-soft);border-color:transparent"><h2>🎁 Your ${esc(dfmt(prev, { month: 'long' }))}, wrapped</h2><button class="btn primary sm" data-act="wrapped" data-mk="${mk}">Open</button></section>`;
}
// ---- Finished projects: share a picture ----
function recentFinished() {
  if (!cb || !Array.isArray(cb.projects)) return [];
  const from = keyOf(addDays(today(), -14));
  return cb.projects.filter(x => x.status === 'done' && x.endDate && x.endDate >= from && !(state.sharedProjects || []).includes(x.id));
}
function finishedCard() {
  const f = recentFinished()[0]; if (!f) return '';
  return `<section class="card" style="background:var(--accent-soft);border-color:transparent"><h2>🏆 You finished ${esc(f.title || 'a project')}!</h2><p style="font-size:14px">That's worth celebrating. Want to show your partner?</p>
    <div class="btn-row"><button class="btn primary sm" data-act="finished" data-id="${esc(f.id)}">Share a picture</button><button class="btn sm" data-act="finished-skip" data-id="${esc(f.id)}">Not now</button></div></section>`;
}
function openFinished(id) { const pr = cbProject(id); if (!pr) return; openSheet({ kind: 'finished', id, note: '', file: null, url: null }); makeFinishedImage(); }
function finishedSheet() {
  return ['🏆 Share your finished project', `${sheet.url ? `<img class="share-preview" src="${sheet.url}" alt="Preview">` : '<p class="muted">Making the picture…</p>'}
    <div class="field"><label for="fin-note">A few words <span style="font-weight:400">(optional)</span></label><textarea class="input" id="fin-note" maxlength="200" data-finnote placeholder="e.g. Finally done, and so soft!">${esc(sheet.note)}</textarea></div>`,
    `<span class="spacer"></span><button class="btn primary" data-act="finished-send" ${sheet.file ? '' : 'disabled'}>Share</button>`];
}
async function makeFinishedImage() {
  const s0 = sheet; if (!s0 || s0.kind !== 'finished') return;
  const pr = cbProject(s0.id), di = pr && cbDisc(pr.disciplineId);
  const W = 1080, font = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif';
  let img = null; const ph = pr && pr.photos && pr.photos.length ? pr.photos[pr.photos.length - 1] : null;
  if (ph) { const u = await cbPhoto(ph); if (u) img = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; }); }
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  ctx.font = `500 40px ${font}`;
  const noteLines = s0.note.trim() ? wrapText(ctx, s0.note.trim(), W - 144) : [];
  const imgH = img ? 900 : 420, H = imgH + 260 + noteLines.length * 54 + (noteLines.length ? 30 : 0);
  c.width = W; c.height = H;
  ctx.fillStyle = '#fbf6ef'; ctx.fillRect(0, 0, W, H);
  if (img) { const sc = Math.max(W / img.width, imgH / img.height), w = img.width * sc, h = img.height * sc; ctx.drawImage(img, (W - w) / 2, (imgH - h) / 2, w, h); }
  else { const g = ctx.createLinearGradient(0, 0, W, imgH); g.addColorStop(0, '#d9577f'); g.addColorStop(1, '#e7a36b'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, imgH); ctx.font = `200px ${font}`; ctx.textAlign = 'center'; ctx.fillText(di ? di.emoji : '🏆', W / 2, imgH / 2 + 70); ctx.textAlign = 'left'; }
  let y = imgH + 90;
  ctx.fillStyle = '#b8466e'; ctx.font = `700 30px ${font}`; ctx.fillText('🏆 FINISHED' + (pr.endDate ? ' · ' + dfmt(parseKey(pr.endDate), { day: 'numeric', month: 'long' }).toUpperCase() : ''), 72, y);
  y += 72; ctx.fillStyle = '#2a2224'; ctx.font = `800 60px ${font}`; ctx.fillText(wrapText(ctx, (di ? di.emoji + ' ' : '') + (pr.title || 'My project'), W - 144)[0], 72, y);
  ctx.font = `500 40px ${font}`; ctx.fillStyle = '#4a3f42'; noteLines.forEach((l, i) => ctx.fillText(l, 72, y + 74 + i * 54));
  c.toBlob(blob => {
    if (sheet !== s0 || !blob) return;
    if (s0.url) URL.revokeObjectURL(s0.url);
    s0.file = new File([blob], `finished-${(pr.title || 'project').replace(/[^\w]+/g, '-').toLowerCase()}.png`, { type: 'image/png' }); s0.url = URL.createObjectURL(blob);
    const el = $('.share-preview'); if (el) { el.src = s0.url; const bt = $('[data-act=finished-send]'); if (bt) bt.disabled = false; } else { s0.keepScroll = true; renderSheet(); }
  }, 'image/png');
}
function markProjectShared(id) { state.sharedProjects = [...new Set([...(state.sharedProjects || []), id])].slice(-200); save(); }

/* ---------- Year: one block per day ---------- */
const LENSES = [['garden', '🌸 Garden'], ['spiral', '🌀 Spiral'], ['patterns', '🕸️ Patterns'], ['stream', '🌈 Moods'], ['weeks', '🟩 Weeks'], ['flow', '🧶 Craft flow'], ['palette', '🧶 Palettes'], ['overall', 'Everything'], ['meals', 'Meals'], ['sleep', 'Sleep'], ['mood', 'Mood'], ['move', 'Movement'], ['craft', 'Crafting'], ['diary', 'Craft diary']];
function dayMood(d, k) {
  const c = {};
  for (const ci of d.checkins || []) ci.emotions.forEach(w => { if (EMO[w]) c[EMO[w]] = (c[EMO[w]] || 0) + 2; });
  for (const e of [...eatsOf(d), ...(d.pauses || [])]) (e.moods || []).forEach(w => { if (EMO[w]) c[EMO[w]] = (c[EMO[w]] || 0) + 1; });
  const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
  return top ? top[0] : null;
}
function cellColor(k, lens) {
  const d = state.days[k] || {}, S = state.settings, mix = (c, p) => `color-mix(in srgb, ${c} ${p}%, var(--surface-2))`;
  if (lens === 'meals') { const ms = S.meals.filter(m => m.on); const n = ms.filter(m => d.meals && d.meals[m.id]).length; return n ? mix('var(--accent)', 25 + 75 * n / ms.length) : null; }
  if (lens === 'sleep') { if (!d.sleep) return null; return mix('var(--calm)', Math.max(15, Math.min(100, (d.sleep.h - 4) / 4 * 100))); }
  if (lens === 'mood') { const q = dayMood(d, k); return q ? QUAD[q][2] : null; }
  if (lens === 'move') { const ms = d.moves || []; if (ms.some(m => m.type === 'sport' || (m.type === 'other' && m.mins >= 20))) return '#2f8f9d'; if (ms.length) return mix('#2f8f9d', 45); return (d.ch || []).length ? mix('#2f8f9d', 20) : null; }
  if (lens === 'craft') { const e = cbDay(k); if (!e) return null; const p = (e.projects || []).map(cbProject).filter(Boolean)[0]; if (p) { const di = cbDisc(p.disciplineId); return di && /^#[0-9a-f]{6}$/i.test(di.color) ? di.color : '#b8466e'; } return e.rest ? mix('#b8466e', 20) : null; }
  // Everything: how many kind things happened, never a judgement.
  const ms = S.meals.filter(m => m.on);
  let n = 0;
  if (ms.length && ms.filter(m => d.meals && d.meals[m.id]).length >= ms.length - 1) n++;
  if (d.sleep && !isShort(d.sleep)) n++;
  if ((d.moves || []).length || (d.ch || []).length) n++;
  if ((d.checkins || []).length || (d.pauses || []).length || (d.resets || []).length) n++;
  const e = cbDay(k); if (e && (e.projects || []).length) n++;
  return hasData(d) || e ? mix('var(--accent)', 15 + n * 17) : null;
}
function lensBar() { return `<div class="ylens2" role="group"><span class="lg">Pictures</span>${LENSES.slice(0, 7).filter(([id]) => id !== 'palette' && (id !== 'flow' || cb)).map(([id, l]) => `<button class="chip ${ui.lens === id ? 'on' : ''}" data-act="lens" data-v="${id}">${l}</button>`).join('')}<span class="lg">Block per day</span>${LENSES.slice(7).map(([id, l]) => `<button class="chip ${ui.lens === id ? 'on' : ''}" data-act="lens" data-v="${id}">${l}</button>`).join('')}</div>`; }
function renderYear() {
  if (ui.lens === 'diary') return renderDiary();
  if (ui.lens === 'palette') ui.lens = 'overall';
  const y = ui.year, tk = keyOf(today()), cy = today().getFullYear();
  let h = `<div class="periodbar"><button class="navbtn" data-act="yr" data-d="-1" aria-label="Previous year">‹</button><div class="period-label"><strong>${y}</strong><small>${ui.lens === 'garden' ? 'one flower per day' : 'one block per day'}</small></div><button class="navbtn" data-act="yr" data-d="1" aria-label="Next year" ${y >= cy ? 'disabled' : ''}>›</button></div>`;
  if (ui.jrSubj) { const sp = subjectPage('year'); if (sp) return h + sp; }
  h += subjectCards('year') + lensBar();
  if (ui.lens === 'stream') return h + moodStreamCard(jrPeriod('year')) + feelingsCard(jrPeriod('year'));
  if (ui.lens === 'weeks') return h + yearBlocksCard(y);
  if (ui.lens === 'flow') return h + (craftStreamCard(y) || '<section class="card"><p class="muted">No Craft data found in this browser.</p></section>');
  if (ui.lens === 'garden') return h + gardenSection(y);
  if (ui.lens === 'spiral') return h + spiralSection(y);
  if (ui.lens === 'patterns') return h + patternSection(y);
  if (ui.lens === 'palette') return h + paletteSection(y);
  h += `<section class="card"><div class="ygrid"><div></div>${Array.from({ length: 12 }, (_, m) => `<div class="yh">${esc(dfmt(new Date(y, m, 1), { month: 'narrow' }))}</div>`).join('')}`;
  for (let day = 1; day <= 31; day++) {
    h += `<div class="yd">${day % 5 === 0 || day === 1 ? day : ''}</div>`;
    for (let m = 0; m < 12; m++) {
      const dt = new Date(y, m, day);
      if (dt.getMonth() !== m) { h += '<span class="yc x"></span>'; continue; }
      const k = keyOf(dt), col = k <= tk ? cellColor(k, ui.lens) : null;
      h += `<button class="yc ${k === tk ? 'today' : ''}" ${col ? `style="background:${col}"` : ''} data-act="goto-day" data-k="${k}" aria-label="${esc(dfmt(dt, { day: 'numeric', month: 'long' }))}" ${k > tk ? 'disabled' : ''}></button>`;
    }
  }
  h += '</div>';
  const lg = {
    overall: [['color-mix(in srgb,var(--accent) 30%,var(--surface-2))', 'a few kind things'], ['var(--accent)', 'lots of kind things']],
    meals: [['color-mix(in srgb,var(--accent) 40%,var(--surface-2))', 'some meals'], ['var(--accent)', 'full rhythm']],
    sleep: [['color-mix(in srgb,var(--calm) 25%,var(--surface-2))', 'short night'], ['var(--calm)', '8h or more']],
    mood: QUADS.map(q => [q[2], q[1].toLowerCase()]),
    move: [['#2f8f9d', 'sport'], ['color-mix(in srgb,#2f8f9d 45%,var(--surface-2))', 'walk or other'], ['color-mix(in srgb,#2f8f9d 20%,var(--surface-2))', 'small steps']],
    diary: [], craft: [['#b8466e', 'crafted (project colour)'], ['color-mix(in srgb,#b8466e 20%,var(--surface-2))', 'rest day']],
  }[ui.lens];
  h += `<div class="ylegend">${lg.map(([c, l]) => `<span><i style="background:${c}"></i>${esc(l)}</span>`).join('')}<span><i style="background:var(--surface-2)"></i>nothing logged</span></div>`;
  if (ui.lens === 'craft' && !cb) h += '<p class="hint">No Craft data found in this browser.</p>';
  const wms = Array.from({ length: 12 }, (_, m) => `${y}-${pad(m + 1)}`).filter(mk => Object.keys(state.days).some(k => k.startsWith(mk)) || (cb && Object.keys(cb.days || {}).some(k => k.startsWith(mk))));
  if (wms.length) h += `<div style="margin-top:12px"><span class="lab" style="font-size:13px;color:var(--muted);font-weight:700">Month wrapped</span><div class="chips" style="margin-top:6px">${wms.map(mk => `<button class="chip" data-act="wrapped" data-mk="${mk}">🎁 ${esc(dfmt(parseKey(mk + '-01'), { month: 'short' }))}</button>`).join('')}</div></div>`;
  return h + '<p class="hint">Tap a day to open it.</p></section>';
}


/* ---------- Today at a glance: a Now card, quick buttons, and folded details ---------- */
// Your usual time for a meal: the middle of when you logged it over the last 30 days (3 or more times), else your plan.
function usualTime(slot) {
  const t = today(), ms = [];
  for (let i = 1; i <= 30; i++) { const e = ((state.days[keyOf(addDays(t, -i))] || {}).meals || {})[slot]; const m = e && toMin(e.at); if (m != null) ms.push(m); }
  if (ms.length < 3) return mealDef(slot).time;
  ms.sort((a, b) => a - b); const m = ms[Math.floor(ms.length / 2)]; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}
function nextThing(d) {
  const S = state.settings, now = nowMin(), bed = toMin(S.windDown.bed) ?? 1380, C = state.companion;
  const meals = activeMeals(d).filter(m => m.on), last = lastAteMin(d);
  const next = meals.find(m => !(d.meals && d.meals[m.id]) && toMin(m.time) >= now - 60 && (last == null || toMin(m.time) > last));
  if (pomOn() && C.stories.some(s => !s.seen)) return { t: `${pomName()} has a story from last night`, b: ['pom-story', '🌙 Hear it'] };
  if (!d.sleep && now < 12 * 60) return { t: 'How did you sleep?', b: ['gp-open', '😴 Log sleep'] };
  const gentleMode = modeOf() === 'gentle';
  if (S.share.on && !d.shared && now >= toMin(S.share.time)) return { t: 'Send your partner a picture of today', b: ['share', '💬 Share'] };
  const inWind = S.windDown.on && (now >= bed - 60 || now < 240);
  if (inWind) return { t: `Wind-down time, bedtime ${S.windDown.bed}`, b: ['evening', '🌙 Evening ritual'] };
  // Nudges follow your own usual times, and there is at most one food nudge a day.
  const tk = keyOf(today()), nOk = id => !state.nudge || state.nudge.k !== tk || state.nudge.id === id, mark = id => { if (!state.nudge || state.nudge.k !== tk) { state.nudge = { k: tk, id }; save(); } };
  const late = meals.find(m => { const u = toMin(usualTime(m.id)); return !(d.meals && d.meals[m.id]) && now - u >= 75 && now - u < 300 && (last == null || u > last) && now < bed - 30; });
  if (late && !inWind && !gentleMode && nOk(late.id)) return mark(late.id), { t: `${late.name} isn't logged yet. You usually have it around ${usualTime(late.id)}. A small something now keeps the evening calmer.`, b: ['log', `${late.ico} Log`, null, late.id] };
  if (!gentleMode && last != null && now - last >= S.gapHours * 60 && now < bed - 60 && nOk('gap')) return mark('gap'), { t: `${fmtGap(now - last)} since you last ate. Something now keeps the evening calmer.`, b: ['p-log', '🍽️ Log'] };
  if (next) return { t: `Next: ${next.name} around ${usualTime(next.id)}`, b: ['log', `${next.ico} Log`, null, next.id] };
  return { t: 'All set for now. Enjoy your day.', b: null };
}
function fold(id, title, status, body, defOpen) {
  if (!body || !body.trim()) return '';
  const open = ui.fold[id] ?? !!defOpen;
  return `<details class="card fold" data-fold="${id}" ${open ? 'open' : ''}><summary><span class="ft">${title}</span><small>${status}</small></summary><div class="fold-body">${body}</div></details>`;
}
function todayBody(k, d) {
  const S = state.settings, meals = activeMeals(d).filter(m => m.on), eaten = meals.filter(m => d.meals && d.meals[m.id]).length;
  const cis = d.checkins || [], mv = d.moves || [], chs = (d.ch || []).length, isT = k === keyOf(today());
  const mode = modeOf(), gentle = mode === 'gentle', full = mode === 'all';
  let h = (isT ? giftCard() : '') + sceneCard(k, d) + (isT && !gentle ? `<div class="trio-top">${trioRow(k)}</div>` : '') + daySoFar(k, d) + (isT ? wrappedCard() + finishedCard() : '');
  // Everything to edit sits in one fold-out, so Today stays calm.
  let ed = fold('sleep', '😴 Sleep & body', sleepSummary(d.sleep), sleepCard(k, d, isT) + gpLine(k, d), false);
  const mealStatus = `${eaten} of ${meals.length}${(d.extra || []).length ? ` · ${(d.extra || []).length} in between` : ''}`;
  ed += fold('meals', '🍽️ Meals', mealStatus, (gentle || !isT ? '' : nudgeCard(d)) + rhythmCard(d, isT) + `<div class="act-row"><button class="btn" data-act="extra">＋ Something in between</button><button class="btn soft" data-act="reset">I ate more than I wanted</button></div>`);
  const fe = [...cis, ...mealFeels(d)];
  ed += fold('feel', '💭 Feelings', fe.length ? `${plural(fe.length, 'entry', 'entries')} · ${[...new Set(fe.flatMap(c => c.emotions))].slice(0, 2).map(emoLabel).join(', ')}` : 'no check-in yet', moodCard(d));
  ed += fold('move', '🏃 Movement', `${mv.length ? mv.map(m => m.label).join(', ') : 'nothing yet'}${S.challenges.length ? ` · ${chs} of ${S.challenges.length} steps` : ''}`, moveTodayCard(k, d, isT));
  if (partOn('craft')) { const ce = cbDay(k), n = ce ? (ce.projects || []).filter(id => cbProject(id)).length : 0;
    const ph = d.craftPhotos || [], diary = ph.length ? `<section class="card"><h2>📷 Craft diary</h2><div class="diary">${ph.map(id => `<div class="dph"><img data-cbphoto="${esc(id)}" alt="Craft photo"></div>`).join('')}</div></section>` : '';
    ed += fold('craft', '🎨 Crafting', n ? `✓ ${n === 1 ? esc(cbProject(ce.projects.find(id => cbProject(id))).title || 'crafted') : plural(n, 'project')}` : isT ? 'not yet today' : 'nothing that day', (isT ? craftHero() : craftCard(k)) + diary, false); }
  if (full) { const ps = (d.pauses || []).length + (d.resets || []).length;
    ed += fold('more', isT ? '✨ More for today' : '✨ More from this day', [ps ? plural(ps, 'pause') : '', d.shared ? `shared at ${d.shared}` : isT && S.share.on ? `share from ${S.share.time}` : ''].filter(Boolean).join(' · ') || (isT ? 'pauses, evening, sharing' : 'pauses and sharing'), momentsCard(d) + (S.share.on ? shareCard(d, isT) : '') + (isT ? windCard(d) + ideaCard() : '')); }
  // The edit panel only shows once a row in "Today so far" opens it.
  if (ui.editOpen) h += `<div class="edit-today" id="edit-today"><div class="et-head"><b>✏️ ${isT ? 'Today' : 'This day'} in detail</b><button class="btn sm" data-act="edit-close">Done</button></div>${ed}</div>`;
  return h;
}
// Morning and evening routines in one row; the one that is due now is highlighted.
function routinesRow(d) {
  const S = state.settings, hr = new Date().getHours(), eve = hr >= 12 || hr < 4;
  const m = (d.morn || []).filter(x => S.routine.morn.includes(x)).length, w = (d.wind || []).filter(x => S.routine.wind.includes(x)).length;
  const b = (act, ico, l, n, tot, hot) => `<button class="rr-b ${hot ? 'hot' : ''} ${tot && n >= tot ? 'done' : ''}" data-act="${act}">${ico} ${l} <em>${n}/${tot}</em></button>`;
  return `<div class="dsf-r rr"><span class="dsf-i">${eve ? '🌙' : '🌅'}</span><span class="dsf-t"><b>Routines</b></span>${b('morning', '🌅', 'Morning', m, S.routine.morn.length, !eve)}${b('evening', '🌙', 'Evening', w, S.routine.wind.length, eve)}</div>`;
}
// One calm list of the day. Each row opens the place to change it.
function partOn(p) { const P = state.settings.parts || {}; if (p === 'craft') return P.craft !== false && !!cb; return P[p] !== false; }
function daySoFar(k, d) {
  const isT = k === keyOf(today()), meals = activeMeals(d).filter(m => m.on), eaten = meals.filter(m => d.meals && d.meals[m.id]).length;
  const items = eatsOf(d).flatMap(e => e.items || []).slice(0, 3).map(itemLabel).join(', ');
  const cis = d.checkins || [], mv = d.moves || [], g = d.gp || {};
  const body = [g.dizzy != null ? GP_DIZZY[g.dizzy].toLowerCase() : '', g.fogAM || g.fogPM ? `fog ${Math.max(g.fogAM || 0, g.fogPM || 0)}/5` : ''].filter(Boolean).join(', ');
  const row = (ico, l, st, attrs, on) => `<button class="dsf-r ${on ? 'on' : ''}" ${attrs}><span class="dsf-i">${ico}</span><span class="dsf-t"><b>${l}</b><small>${st}</small></span><span class="dsf-a">›</span></button>`;
  let h = '';
  if (isT) h += routinesRow(d);
  h += row('😴', 'Sleep & body', esc([d.sleep ? sleepSummary(d.sleep) : 'not logged yet', body].filter(Boolean).join(' · ')), isT ? 'data-act="gp-open"' : 'data-act="fold-open" data-fold="sleep"', !!d.sleep);
  if (isT && cycleActive()) { const ci = cyInfo(k); h += row('🩸', 'Cycle', ci.n ? `Day ${ci.n} · ${PH[ci.phase].name}${ci.late ? ` · ${ci.late} days later than usual` : ''}${d.period >= 1 ? ' · bleeding' : ''}` : 'tap on bleeding days', 'data-act="cy-open"', !!ci.n); }
  h += row('🍽️', 'Food', `${eaten} of ${meals.length}${(d.extra || []).length ? ` + ${(d.extra || []).length} in between` : ''}${items ? ' · ' + esc(items) : ''}`, isT ? 'data-act="nav" data-view="food"' : 'data-act="fold-open" data-fold="meals"', meals.length && eaten >= meals.length);
  const fe = [...cis, ...mealFeels(d)];
  h += row('💭', 'Feelings', fe.length ? esc([...new Set(fe.flatMap(c => c.emotions))].slice(0, 3).map(emoLabel).join(', ')) : 'no check-in yet', 'data-act="fold-open" data-fold="feel"', fe.length);
  h += row('🏃', 'Movement', mv.length ? esc(mv.map(m => m.label + (m.mins ? ` ${m.mins}m` : '')).join(', ')) : 'nothing yet', isT ? 'data-act="nav" data-view="move"' : 'data-act="fold-open" data-fold="move"', mv.length);
  if (partOn('craft')) { const ce = cbDay(k), n = ce ? (ce.projects || []).filter(id => cbProject(id)).length : 0; h += row('🎨', 'Crafting', n ? 'crafted ✓' : 'not yet', 'data-act="fold-open" data-fold="craft"', n); }
  if (modeOf() === 'all') { const ps = (d.pauses || []).length + (d.resets || []).length; h += row('✨', 'Moments', ps ? plural(ps, 'pause') + (d.shared ? ` · shared at ${d.shared}` : '') : d.shared ? `shared at ${d.shared}` : 'pauses, kind resets, sharing', 'data-act="fold-open" data-fold="more"', ps || d.shared); }
  const ev = yarnEvents(k, d);
  if (ev.cis.length + ev.marks.length >= 1) {
    h += row('🧶', pomOn() ? `${esc(pomName())}'s yarn of your day` : 'Your day as a yarn', ui.yarnOpen ? 'tap to fold away' : 'see your day as one thread', 'data-act="yarn-toggle"', true);
    if (ui.yarnOpen) { viz.yarn = { k }; h += '<div class="yarn dsf-yarn" id="yarn"></div>'; }
  }
  if (isT && backupDue()) h += row('💾', 'Weekly backup', 'one tap: save a copy to Files or Drive', 'data-act="backup-share"', false);
  return `<section class="card dsf"><h2>${isT ? 'Today so far' : 'This day'}</h2>${h}${isT ? `<div class="dsf-enough">${enoughCard(d)}</div>` : ''}</section>`;
}

/* ---------- Gentle game layer: daily trio, Oni-chan levels and challenge stickers ---------- */
const TRIO_CHECKS = {
  checkin: ['💭', 'Mood check-in', d => (d.checkins || []).length > 0, 'checkin'],
  sleep: ['😴', 'Log your sleep', d => !!d.sleep, 'fold-open', 'sleep'],
  meals3: ['🍽️', 'Log 3 meals', d => eatsOf(d).length >= 3, 'p-log'],
  move: ['🏃', 'Move a little', d => (d.moves || []).length > 0, 'move-log'],
  craft: ['🎨', 'Craft a bit', (d, k) => !!(cbDay(k) && (cbDay(k).projects || []).length), null],
  share: ['💬', 'Share your day', d => !!d.shared, 'share'],
};
// Three small things for the day, picked from your own small steps and daily checks. Same three all day.
function trioFor(k) {
  const S = state.settings, picks = [];
  if (S.challenges.length) picks.push('ch:' + S.challenges[Math.floor(hash01(k, 21) * S.challenges.length)]);
  const pool = Object.keys(TRIO_CHECKS).filter(x => (x !== 'share' || S.share.on) && (x !== 'craft' || cb)).sort((a, b) => hash01(k + a, 22) - hash01(k + b, 22));
  for (const x of pool) { if (picks.length >= 3) break; picks.push(x); }
  return picks;
}
function trioItem(k, id) {
  const d = state.days[k] || {};
  if (id.startsWith('ch:')) { const c = CH[id.slice(3)]; return c ? { ico: c.ico, l: c.title, done: (d.ch || []).includes(c.id), act: 'ch-tick', id: c.id } : null; }
  const t = TRIO_CHECKS[id]; if (!t) return null;
  const logged = !!t[2](d, k), off = (d.trioOff || []).includes(id);
  return { ico: t[0], l: t[1], done: logged && !off, act: logged ? 'trio-tog' : t[3], fold: logged ? null : t[4], id: logged ? id : undefined, auto: true };
}
const goldenDay = k => { if ((state.days[k] || {}).enough) return true; return goldenDay0(k); };
const goldenDay0 = k => { const it = trioFor(k).map(id => trioItem(k, id)).filter(Boolean); return it.length === 3 && it.every(i => i.done); };
function trioRow(k) {
  const it = trioFor(k).map(id => trioItem(k, id)).filter(Boolean), n = it.filter(i => i.done).length;
  return `<div class="trio"><small class="trio-h">${n === 3 ? '🧵 Golden thread! A rare find tonight' : `Today's trio · ${n}/3 for a golden thread`}</small><div class="trio-row">${it.map(i => `<button class="trio-i ${i.done ? 'on' : ''}" ${i.act ? `data-act="${i.act}"` : ''}${i.id && i.done ? ' aria-pressed="true" title="Tap to untick"' : ''}${i.id ? ` data-id="${i.id}"` : ''}${i.fold ? ` data-fold="${i.fold}"` : ''}><span>${i.done ? '✓' : i.ico}</span><small>${esc(i.l)}</small></button>`).join('')}</div></div>`;
}
// Levels grow with all the glow ever gathered; nothing is ever taken away.
const POM_LEVELS = [[0, 'Little Oni-chan'], [20, 'Bandana'], [60, 'Happi coat'], [130, 'Explorer backpack'], [230, 'Sakura crown'], [380, 'Starry cape']];
let tgCache = { at: 0, v: 0 };
function totalGlow() {
  if (Date.now() - tgCache.at < 400) return tgCache.v;
  const keys = new Set([...Object.keys(state.days), ...(cb && cb.days ? Object.keys(cb.days) : [])]);
  let v = 0; for (const k of keys) v += Math.min(GLOW_FULL + 4, dayGlow(k).g) + (goldenDay(k) ? 3 : 0);
  tgCache = { at: Date.now(), v }; return v;
}
function pomLevel() { const g = totalGlow(); let i = 0; while (i + 1 < POM_LEVELS.length && g >= POM_LEVELS[i + 1][0]) i++; return { i, g, name: POM_LEVELS[i][1], next: POM_LEVELS[i + 1] || null }; }
// Outfits drawn on the onigiri: back = behind the body, body = clipped to the rice, front = on top.
function pomGear(lv) {
  let back = '', body = '', front = '';
  if (lv >= 5) back += '<path d="M18 50q32 48 64 0l8 38q-40 14 -80 0z" fill="#5b3fc4" opacity=".9"/><circle cx="24" cy="80" r="1.6" fill="#ffd400"/><circle cx="76" cy="82" r="1.6" fill="#ffd400"/><circle cx="14" cy="70" r="1.4" fill="#ffd400"/><circle cx="86" cy="70" r="1.4" fill="#ffd400"/>';
  if (lv >= 3) back += '<rect x="72" y="36" width="20" height="26" rx="6" fill="#c47a3c"/><path d="M75 39q7 -9 14 0" stroke="#8a5428" fill="none" stroke-width="2"/><rect x="77" y="46" width="11" height="6" rx="2" fill="#e0a560"/>';
  if (lv >= 2) body += '<path d="M0 56L35 64V100H0Z" fill="#2f4f8f"/><path d="M100 56L65 64V100H100Z" fill="#2f4f8f"/><path d="M33 64V100M67 64V100" stroke="#fff" stroke-width="3"/><circle cx="20" cy="78" r="2.2" fill="#fff" opacity=".85"/><circle cx="80" cy="78" r="2.2" fill="#fff" opacity=".85"/>';
  if (lv >= 4) front += [[36, 27], [42, 19], [50, 14], [58, 19], [64, 27]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#ffb7c8"/><circle cx="${x}" cy="${y}" r="1.8" fill="#fff2a8"/>`).join('');
  else if (lv >= 1) front += '<path d="M31 31Q50 25 69 31L72 38Q50 32 28 38Z" fill="#e40303"/><circle cx="42" cy="31" r="1.3" fill="#fff"/><circle cx="50" cy="29.6" r="1.3" fill="#fff"/><circle cx="58" cy="31" r="1.3" fill="#fff"/><path d="M70 33l11 -6l-2 7zM70 35l10 5l-5 3z" fill="#e40303"/>';
  return { back, body, front };
}
// Stickers: one for each small step that reached its weekly target, week by week.
function stickers() {
  const byWeek = {};
  for (const [k, d] of Object.entries(state.days)) for (const id of d.ch || []) { const w = keyOf(mondayOf(parseKey(k))); (byWeek[w] = byWeek[w] || {})[id] = (byWeek[w][id] || 0) + 1; }
  const out = []; for (const [w, m] of Object.entries(byWeek)) for (const [id, n] of Object.entries(m)) if (CH[id] && n >= CH[id].target) out.push({ w, id });
  return out.sort((a, b) => b.w.localeCompare(a.w));
}
function gameNookHtml() {
  const L = pomLevel(), st = stickers(), golden = Object.keys(state.days).filter(goldenDay).length;
  const pct = L.next ? Math.round((L.g - POM_LEVELS[L.i][0]) / (L.next[0] - POM_LEVELS[L.i][0]) * 100) : 100;
  return `<div class="lvl"><b>Level ${L.i + 1} · ${esc(L.name)}</b><small>${L.next ? `${L.next[0] - L.g} glow to ${esc(L.next[1].toLowerCase())}` : 'Fully dressed for every adventure'} · ${plural(golden, 'golden thread')}</small><div class="pp-bar"><i style="width:${pct}%"></i></div></div>
    <details class="pom-grp"><summary>🏅 Sticker book <small>${st.length}</small></summary>${st.length ? `<div class="stk">${st.slice(0, 40).map(x => `<div class="stk-i" title="${esc(CH[x.id].title)}"><span>${CH[x.id].ico}</span><small>${esc(dfmt(parseKey(x.w), { day: 'numeric', month: 'short' }))}</small></div>`).join('')}</div>` : '<p class="hint" style="margin:0">Reach a small step\'s weekly target and its sticker lands here.</p>'}</details>`;
}

/* ---------- Oni-chan reacts the moment you log something ---------- */
let pomPopPrev = null;
const POP_SAY = {
  meals: ['Yum, a meal in rhythm!', 'Regular meals keep me glowing.', 'Thank you for feeding you.'],
  checkins: ['Thanks for telling me how you feel.', 'Noticing is a superpower.', 'Feelings logged, heart lighter.'],
  pauses: ['That was brave. Double glow!', 'You rode the wave. Double glow!', 'Pausing counts double!'],
  resets: ['So kind to yourself. Double glow!', 'Being gentle counts double.', 'Reset with love. Double glow!'],
  moves: ['Wheee, you moved!', 'Your body says thank you.', 'Movement glow!'],
  sleep: ['Sleep logged. Rest matters most.', 'Good morning, sleepyhead.'],
  crafted: ['Crafting! My favourite. Double glow!', 'Making magic! Double glow!', 'You made something lovely.'],
  finished: ['You FINISHED something! Triple glow!', 'A finished project! I\'m so proud. Triple glow!'],
};
function pomGlowCheck() {
  if (!pomOn()) return;
  const k = keyOf(today()), cur = dayGlow(k);
  cur.golden = goldenDay(k); cur.lv = pomLevel().i;
  const prev = pomPopPrev; pomPopPrev = cur;
  if (!prev) return;
  if (cur.lv > prev.lv) return pomPop(0, cur.g, `${pomName()} got a new look: ${POM_LEVELS[cur.lv][1].toLowerCase()}! Tap ${pomName()} to see.`, `Level ${cur.lv + 1}! 🎉`);
  if (cur.golden && !prev.golden) return pomPop(cur.g - prev.g, cur.g, 'All three done. A rare find is guaranteed tonight.', '🧵 Golden thread!');
  if (cur.g <= prev.g) return;
  { const p = document.querySelector('.sc-pom'); if (p) { p.classList.remove('bounce'); void p.offsetWidth; p.classList.add('bounce'); } return; }
  const what = cur.t.finished > prev.t.finished ? 'finished' : Object.keys(cur.t).find(x => cur.t[x] > prev.t[x]) || 'meals';
  const says = POP_SAY[what] || POP_SAY.meals, say = says[Math.floor(Math.random() * says.length)];
  pomPop(cur.g - prev.g, cur.g, say);
}
function pomPop(add, g, say, head) {
  let el = document.getElementById('pom-pop');
  if (!el) { el = document.createElement('div'); el.id = 'pom-pop'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  const full = g >= GLOW_FULL, left = Math.max(0, GLOW_ADV - g);
  const tail = full ? 'Fully glowing: rare finds tonight! 🌟' : left ? `${left} more for an adventure tonight` : 'Adventure tonight ✨';
  el.innerHTML = `<div class="pp-in"><div class="pp-sprite">${pomSvg(58, 'joy')}<div class="pp-burst">${'<i></i>'.repeat(8)}</div></div>
    <div class="pp-txt"><b>${head ? esc(head) : `+${add} glow ✨`} <span>${Math.min(g, GLOW_FULL)}/${GLOW_FULL}</span></b><small>${esc(say)}</small><div class="pp-bar"><i style="width:${Math.min(100, g / GLOW_FULL * 100)}%"></i></div><small class="muted">${esc(tail)}</small></div></div>`;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  if (navigator.vibrate) try { navigator.vibrate(18); } catch (_) {}
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 3200);
}

