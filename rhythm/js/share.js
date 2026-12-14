'use strict';
/* ---------- How We Feel import ---------- */
function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.some(x => x !== ''));
}
const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
function parseHwfDate(v) {
  const m = /^(\d{4})\s+\w{3}\s+(\w{3})\s+(\d{1,2})\s+(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(String(v).trim());
  if (m && MONTHS[m[2].toLowerCase()] != null) {
    let hh = +m[4]; if (m[6]) { const pm = m[6].toUpperCase() === 'PM'; if (hh === 12) hh = pm ? 12 : 0; else if (pm) hh += 12; }
    const d = new Date(+m[1], MONTHS[m[2].toLowerCase()], +m[3]);
    return d.getDate() === +m[3] ? { k: keyOf(d), at: `${pad(hh)}:${m[5]}` } : null;
  }
  const t = Date.parse(v); if (isNaN(t)) return null;
  const d = new Date(t); return { k: keyOf(d), at: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
}
function importHwf(text) {
  const rows = parseCSV(text.replace(/^﻿/, ''));
  if (rows.length < 2) return toast('That file has no check-ins.');
  const head = rows[0].map(h => h.trim().toLowerCase()), col = n => head.indexOf(n);
  const cDate = col('date'), cMood = col('mood keys') >= 0 ? col('mood keys') : col('mood');
  if (cDate < 0 || cMood < 0) return toast('This doesn\'t look like a How We Feel check-in export.');
  const get = (r, n) => { const i = col(n); return i >= 0 ? (r[i] || '').trim() : ''; };
  const split = v => v.split(';').map(x => x.trim()).filter(Boolean);
  let n = 0, skipped = 0;
  for (const r of rows.slice(1)) {
    const dt = parseHwfDate(r[cDate] || ''); if (!dt) { skipped++; continue; }
    const id = `hwf-${dt.k}-${dt.at}`, d = dayOf(dt.k, true);
    d.checkins = d.checkins || [];
    if (d.checkins.some(c => c.id === id)) { cleanDay(dt.k); continue; }
    const emotions = normMoods(split(r[cMood] || '').map(w => w.toLowerCase().replace(/\s+/g, '_')));
    const c = normCheckin({ id, at: dt.at, emotions, people: split(get(r, 'tags (people)')), places: split(get(r, 'tags (places)')), events: split(get(r, 'tags (events)')), note: get(r, 'notes'), src: 'hwf' });
    if (c) { d.checkins.push(c); n++; }
    const sleep = Number(get(r, 'sleep')); if (!d.sleep && sleep > 0 && sleep < 1000) d.sleep = { h: Math.round(sleep / 30) / 2, r: null };
    const ex = Number(get(r, 'exercise')); if (ex > 0) { d.moves = d.moves || []; if (!d.moves.some(m => m.id === id)) d.moves.push({ id, type: 'other', label: 'Exercise', mins: Math.round(ex), at: dt.at, feel: null, src: 'hwf' }); }
    cleanDay(dt.k);
  }
  const prev = state.importedHwf ? state.importedHwf.n : 0;
  state.importedHwf = { at: new Date().toISOString(), n: prev + n };
  _usage = null; save(); render();
  toast(n ? `Imported ${plural(n, 'check-in')} from How We Feel` : 'Nothing new: these check-ins were already here.');
}

/* ---------- Share a day as an image ---------- */
function openShare() {
  const k = keyOf(ui.date), d = state.days[k] || {};
  openSheet({ kind: 'share', k, how: d.shareNote ? d.shareNote.how : '', help: d.shareNote ? d.shareNote.help : '', file: null, url: null });
  makeShareImage();
}
function shareSheet() {
  const S = state.settings;
  return ['💬 Share your day', `${sheet.url ? `<img class="share-preview" src="${sheet.url}" alt="Preview of the picture you will share">` : '<p class="muted">Making the picture…</p>'}
    <div class="field"><label for="sh-how">How are you doing?</label><textarea class="input" id="sh-how" maxlength="300" data-share="how" placeholder="e.g. Rough afternoon, but I paused and went for a walk">${esc(sheet.how)}</textarea></div>
    <div class="field"><label for="sh-help">How you can help today <span style="font-weight:400">(optional)</span></label><textarea class="input" id="sh-help" maxlength="300" data-share="help" placeholder="e.g. A walk together after dinner would be nice">${esc(sheet.help)}</textarea></div>
    <label class="toggle"><input type="checkbox" data-share-food ${S.share.food ? 'checked' : ''}><span>Include what I ate<small>Off by default, so the picture stays about how you're doing.</small></span></label>${((state.days[sheet.k] || {}).craftPhotos || []).length ? `<label class="toggle"><input type="checkbox" data-share-photo ${sheet.noPhoto ? '' : 'checked'}><span>Include today's craft photo</span></label>` : ''}
    <p class="hint">Your day as a yarn and your crafting are included. Private notes never are.</p>`,
    `<span class="spacer"></span><button class="btn primary" data-act="share-send" ${sheet.file ? '' : 'disabled'}>Share</button>`];
}
function shareLines(k) {
  const d = state.days[k] || {}, S = state.settings, out = [];
  if (d.sleep) out.push(['😴', `${fmtH(d.sleep.h)} sleep`, null]);
  const meals = activeMeals(d);
  if (meals.length) {
    const nEat = meals.filter(m => d.meals && d.meals[m.id]).length;
    if (!S.share.food) out.push(['🍽️', `Meals: ${nEat} of ${meals.length}`, meals.filter(m => d.meals && d.meals[m.id]).map(m => `✓ ${m.name}`).join(' · ') || null]);
    else { out.push(['🍽️', `Meals: ${nEat} of ${meals.length}`, null]); }
    if (S.share.food) for (const m of meals) {
      const e = d.meals && d.meals[m.id];
      out.push([e ? '✓' : '○', m.name, e && S.share.food && e.items.length ? e.items.map(itemLabel).join(', ') : null, 'meal', !!e]);
    }
  }
  const ex = d.extra || [];
  if (S.share.food) { for (const e of ex) out.push(['🍪', 'In between', e.items.length ? e.items.map(itemLabel).join(', ') : null]); }
  else if (ex.length) out.push(['🍪', `Something in between${ex.length > 1 ? ` (${ex.length}×)` : ''}`, null]);
  // Crafting: what you worked on, how far along, and whether a photo went in the diary.
  const ce = cbDay(k), cps = ce ? (ce.projects || []).map(cbProject).filter(Boolean) : [];
  if (cps.length) {
    const sub = cps.map(p => { const pr = projProgress(p); return pr ? (cps.length === 1 ? `${pr}% done` : `${p.title || 'Untitled'} ${pr}%`) : null; }).filter(Boolean).join(' · ');
    out.push(['🎨', `Crafted: ${cps.map(p => p.title || 'Untitled').join(', ')}`, [sub, (d.craftPhotos || []).length ? '📷 photo in my craft diary' : ''].filter(Boolean).join(' · ') || null]);
  } else if (ce && ce.rest) out.push(['🎨', 'Craft rest day', null]);
  if ((d.moves || []).length) out.push(['🏃', d.moves.map(m => `${m.label}${m.mins ? ` ${m.mins} min` : ''}`).join(', '), null]);
  for (const c of d.ch || []) out.push([CH[c].ico, CH[c].title + ' ✓', null]);
  const ps = d.pauses || [];
  if (ps.length) { const dr = ps.filter(p => p.u1 && p.u2); out.push(['🌊', `Paused ${ps.length === 1 ? 'once' : ps.length + ' times'}${dr.length ? ` · urge ${avg(dr.map(p => p.u1)).toFixed(0)} → ${avg(dr.map(p => p.u2)).toFixed(0)}` : ''}`, null]); }
  if ((d.resets || []).length) out.push(['💚', plural(d.resets.length, 'kind reset'), null]);
  return out;
}
function wrapText(ctx, text, maxW) {
  const words = String(text).split(/\s+/), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
let pomImgCache = null;
function pomImage() {
  if (!pomImgCache) { const im = new Image(); im.onload = () => { if (sheet && sheet.kind === 'share') makeShareImage(); }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pomSvg(120, 'joy').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); pomImgCache = im; }
  return pomImgCache.complete && pomImgCache.naturalWidth ? pomImgCache : null;
}
// The yarn timeline drawn for the shared picture.
function drawYarnCanvas(ctx, k, ev, x0, y0, w, h, font) {
  ctx.save();
  ctx.fillStyle = '#f3ece6'; roundRect(ctx, x0 - 8, y0 - 20, w + 16, h + 20, 28); ctx.fill();
  ctx.fillStyle = '#776a6d'; ctx.font = `700 26px ${font}`; ctx.fillText(pomOn() ? `${pomName().toUpperCase()}'S YARN OF MY DAY` : 'MY DAY AS A YARN', x0 + 20, y0 + 20);
  const all = [...ev.cis.map(c => c.m), ...ev.marks.map(m => m.m)];
  const lo = Math.min(360, Math.min(...all) - 20), hi = Math.max(1320, Math.max(...all) + 20);
  const X = m => x0 + 30 + (m - lo) / (hi - lo) * (w - 90), cy = y0 + h / 2 + 14, Y = px => cy + 10 * Math.sin(px / 16) + 4 * Math.sin(px / 46);
  const stops = ev.cis.length ? ev.cis : [{ m: lo, col: '#b9a8b0' }], gr = ctx.createLinearGradient(X(lo), 0, X(hi), 0);
  gr.addColorStop(0, stops[0].col); stops.forEach(s0 => gr.addColorStop(Math.max(0, Math.min(1, (X(s0.m) - X(lo)) / (X(hi) - X(lo)))), s0.col)); gr.addColorStop(1, stops[stops.length - 1].col);
  const path = () => { ctx.beginPath(); for (let px = X(lo); px <= X(hi); px += 3) px === X(lo) ? ctx.moveTo(px, Y(px)) : ctx.lineTo(px, Y(px)); };
  ctx.lineCap = 'round'; path(); ctx.strokeStyle = gr; ctx.lineWidth = 16; ctx.stroke();
  path(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.setLineDash([6, 10]); ctx.stroke(); ctx.setLineDash([]);
  ctx.textAlign = 'center';
  for (const c of ev.cis) { const px = X(c.m); ctx.fillStyle = c.col; ctx.beginPath(); ctx.arc(px, Y(px), 10, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke(); ctx.font = `700 24px ${font}`; ctx.fillText(emoLabel(c.w), px, Y(px) - 24); }
  ctx.font = `30px ${font}`; for (const m of ev.marks) { const px = X(m.m); ctx.fillStyle = '#2a2224'; ctx.fillText(m.ico, px, Y(px) + 52); }
  const pim = pomOn() ? pomImage() : null;
  if (pim) ctx.drawImage(pim, X(hi) + 2, Y(X(hi)) - 62, 84, 84);
  else if (ev.crafted) { ctx.font = `34px ${font}`; ctx.fillText('🧶', X(hi) + 30, Y(X(hi)) + 12); }
  ctx.fillStyle = '#9a8f92'; ctx.font = `500 20px ${font}`; for (let m = Math.ceil(lo / 180) * 180; m <= hi; m += 180) ctx.fillText(`${Math.floor(m / 60) % 24}:00`, X(m), y0 + h - 6);
  ctx.restore();
}
function drawShare(k, how, help, photo) {
  const W = 1080, P = 72, font = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif';
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  const lines = shareLines(k), date = parseKey(k);
  // Measure first, then draw at the right height.
  const blocks = [];
  ctx.font = `500 38px ${font}`;
  const notes = [['How I\'m doing', how], ['How you can help today', help]].filter(x => x[1] && x[1].trim()).map(([l, t]) => [l, wrapText(ctx, t.trim(), W - 2 * P - 48)]);
  let H = 340;
  for (const l of lines) H += l[3] === 'meal' ? (l[2] ? 104 : 62) : (l[2] ? 120 : 78);
  if (!lines.length) H += 78;
  for (const n of notes) H += 70 + n[1].length * 52 + 40;
  const phH = photo ? 260 : 0, phW = photo ? Math.min(W - 2 * P, Math.round(phH * photo.width / photo.height)) : 0;
  if (photo) H += phH + 50;
  const yev = yarnEvents(k, state.days[k] || {}), yarnH = yev.cis.length + yev.marks.length >= 1 ? 250 : 0;
  H += yarnH;
  H += 110;
  const SC = 0.6; c.width = Math.round(W * SC); c.height = Math.round(H * SC); ctx.scale(SC, SC);
  // Background like the app: warm off-white with soft pink and blue glows.
  ctx.fillStyle = '#fffaf6'; ctx.fillRect(0, 0, W, H);
  const g1 = ctx.createRadialGradient(0, 0, 0, 0, 0, 700); g1.addColorStop(0, 'rgba(91,206,250,.16)'); g1.addColorStop(1, 'rgba(91,206,250,0)'); ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
  const g2 = ctx.createRadialGradient(W, 0, 0, W, 0, 700); g2.addColorStop(0, 'rgba(245,169,184,.2)'); g2.addColorStop(1, 'rgba(245,169,184,0)'); ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
  // Header drawn as the Today scene: sky, a faint rainbow, hills and Oni-chan.
  const HH = 200, pride = state.settings.look === 'pride';
  ctx.save(); roundRect(ctx, 24, 24, W - 48, HH, 40); ctx.clip();
  const sky = ctx.createLinearGradient(0, 24, 0, 24 + HH); sky.addColorStop(0, '#bfe3ff'); sky.addColorStop(.7, '#ffe3f0'); sky.addColorStop(1, '#fff3e0'); ctx.fillStyle = sky; ctx.fillRect(24, 24, W - 48, HH);
  if (pride) { ctx.globalAlpha = .32; ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982', '#f5a9b8', '#5bcefa'].forEach((cl, i) => { ctx.strokeStyle = cl; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(W * .72, 24 + HH + 120, 300 - i * 9, Math.PI, 2 * Math.PI); ctx.stroke(); }); ctx.globalAlpha = 1; }
  ctx.fillStyle = '#fff2b0'; ctx.beginPath(); ctx.arc(W - 110, 78, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9cc8a3'; ctx.beginPath(); ctx.ellipse(W * .78, 24 + HH + 40, 360, 90, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#86b98f'; ctx.beginPath(); ctx.ellipse(W * .25, 24 + HH + 60, 420, 90, 0, 0, Math.PI * 2); ctx.fill();
  const hp = pomOn() ? pomImage() : null; if (hp) ctx.drawImage(hp, W - 250, 24 + HH - 150, 130, 130);
  ctx.restore();
  ctx.fillStyle = '#2a2224'; ctx.font = `800 58px ${font}`; ctx.fillText(k === keyOf(today()) ? 'My day today' : 'My day', P, 24 + 92);
  ctx.font = `600 32px ${font}`; ctx.fillStyle = '#5a4f52'; ctx.fillText(dfmt(date, { weekday: 'long', day: 'numeric', month: 'long' }), P, 24 + 142);
  // Content sits on a white card with the app's thin rainbow edge.
  const cardTop = 24 + HH + 26;
  ctx.save(); ctx.shadowColor = 'rgba(60,30,90,.10)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 6; ctx.fillStyle = '#ffffff'; roundRect(ctx, 24, cardTop, W - 48, H - cardTop - 90, 36); ctx.fill(); ctx.restore();
  if (pride) { ctx.save(); roundRect(ctx, 24, cardTop, W - 48, H - cardTop - 90, 36); ctx.clip(); const rb = ctx.createLinearGradient(24, 0, W - 24, 0); ['#613915', '#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982', '#f5a9b8', '#5bcefa'].forEach((cl, i, A) => rb.addColorStop(i / (A.length - 1), cl)); ctx.fillStyle = rb; ctx.fillRect(24, cardTop, W - 48, 7); ctx.restore(); }
  let y = 24 + 200 + 26 + 84;
  ctx.textBaseline = 'alphabetic';
  if (!lines.length) { ctx.fillStyle = '#6a6f66'; ctx.font = `500 40px ${font}`; ctx.fillText('Nothing logged yet', P, y + 20); y += 78; }
  for (const [ico, text, sub, kind, done] of lines) {
    if (kind === 'meal') {
      ctx.font = `700 38px ${font}`; ctx.fillStyle = done ? '#6f8f7a' : '#b9b4a8'; ctx.fillText(ico, P + 30, y);
      ctx.font = `500 38px ${font}`; ctx.fillStyle = done ? '#22261f' : '#8b8f86'; ctx.fillText(text, P + 84, y);
      if (sub) { ctx.font = `400 32px ${font}`; ctx.fillStyle = '#6a6f66'; ctx.fillText(wrapText(ctx, sub, W - P * 2 - 84)[0], P + 84, y + 42); y += 42; }
      y += 62;
    } else if (kind === 'mood') {
      const cols = done && done.length ? done : ['#9a9e95'];
      cols.slice(0, 4).forEach((col, i) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(P + 14 + (i % 2) * 22, y - 8 + Math.floor(i / 2) * 22 - (cols.length > 2 ? 11 : 0), 10, 0, Math.PI * 2); ctx.fill(); });
      ctx.fillStyle = '#22261f'; ctx.font = `600 42px ${font}`; ctx.fillText(wrapText(ctx, text, W - P * 2 - 72)[0], P + 72, y + 6);
      if (sub) { ctx.font = `400 32px ${font}`; ctx.fillStyle = '#6a6f66'; ctx.fillText(wrapText(ctx, sub, W - P * 2 - 72)[0], P + 72, y + 48); y += 42; }
      y += 78;
    } else {
      ctx.font = `44px ${font}`; ctx.fillStyle = '#22261f'; ctx.fillText(ico, P, y + 8);
      ctx.font = `600 42px ${font}`; ctx.fillText(text, P + 72, y + 6);
      if (sub) { ctx.font = `400 32px ${font}`; ctx.fillStyle = '#6a6f66'; ctx.fillText(wrapText(ctx, sub, W - P * 2 - 72)[0], P + 72, y + 48); y += 42; }
      y += 78;
    }
  }
  if (yarnH) { drawYarnCanvas(ctx, k, yev, P, y - 10, W - 2 * P, yarnH - 30, font); y += yarnH; }
  if (photo) {
    const w = phW, sc = Math.max(w / photo.width, phH / photo.height), sw = w / sc, sh = phH / sc;
    ctx.save(); roundRect(ctx, P, y - 20, w, phH, 28); ctx.clip();
    ctx.drawImage(photo, (photo.width - sw) / 2, (photo.height - sh) / 2, sw, sh, P, y - 20, w, phH); ctx.restore();
    y += phH + 50;
  }
  for (const [label, rows] of notes) {
    const bh = 70 + rows.length * 52;
    { const nb = ctx.createLinearGradient(P, 0, W - P, 0); nb.addColorStop(0, '#e2f5fd'); nb.addColorStop(.35, '#fde8ee'); nb.addColorStop(.7, '#fff6c9'); nb.addColorStop(1, '#efe2f5'); ctx.fillStyle = nb; }
    roundRect(ctx, P - 8, y - 20, W - 2 * P + 16, bh, 28); ctx.fill();
    ctx.fillStyle = '#7a3fd1'; ctx.font = `800 28px ${font}`; ctx.fillText(label.toUpperCase(), P + 24, y + 26);
    ctx.fillStyle = '#22261f'; ctx.font = `500 38px ${font}`;
    rows.forEach((r, i) => ctx.fillText(r, P + 24, y + 78 + i * 52));
    y += bh + 40;
  }
  { const ft = ctx.createLinearGradient(P, 0, P + 330, 0); ft.addColorStop(0, '#b0207a'); ft.addColorStop(1, '#7a3fd1'); ctx.fillStyle = ft; ctx.font = `700 28px ${font}`; ctx.fillText('🧶 Shared from Rhythm', P, H - 38); }
  return c;
}
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
// The image is made ahead of time, so tapping Share can open the share menu straight away.
function makeShareImage() {
  if (!sheet || sheet.kind !== 'share') return;
  const s0 = sheet, ids = (state.days[s0.k] || {}).craftPhotos || [];
  const go = photo => { if (sheet !== s0) return; const c = drawShare(s0.k, s0.how, s0.help, photo);
  c.toBlob(blob => {
    if (sheet !== s0 || !blob) return;
    if (s0.url) URL.revokeObjectURL(s0.url);
    s0.file = new File([blob], `my-day-${s0.k}.png`, { type: 'image/png' });
    s0.url = URL.createObjectURL(blob);
    const img = $('.share-preview');
    if (img) { img.src = s0.url; const b = $('[data-act=share-send]'); if (b) b.disabled = false; }
    else { s0.keepScroll = true; renderSheet(); }
  }, 'image/png'); };
  if (!ids.length || s0.noPhoto) return go(null);
  if (s0.photoImg) return go(s0.photoImg);
  cbPhoto(ids[ids.length - 1]).then(u => { if (!u) return go(null); const im = new Image(); im.onload = () => { s0.photoImg = im; go(im); }; im.onerror = () => go(null); im.src = u; });
}
function sendShare() {
  const s0 = sheet; if (!s0 || !s0.file) return;
  const d = dayOf(s0.k, true);
  if (s0.how.trim() || s0.help.trim()) d.shareNote = { how: str(s0.how, 300), help: str(s0.help, 300) }; else delete d.shareNote;
  const done = () => { d.shared = nowHM(); save(); closeSheet(); render(); };
  const data = { files: [s0.file] };
  if (state.settings.share.reply) { data.text = `Reply with a heart 💞 ${coupleUrl()}`; if (navigator.canShare && !navigator.canShare(data)) delete data.text; }
  if (navigator.canShare && navigator.canShare(data)) {
    navigator.share(data).then(done).catch(err => { if (err && err.name !== 'AbortError') downloadShare(s0, done); });
  } else downloadShare(s0, done);
}
function downloadShare(s0, done) {
  const a = document.createElement('a'); a.href = s0.url; a.download = s0.file.name; document.body.appendChild(a); a.click(); a.remove();
  toast('Picture saved. Send it from your photos or downloads.'); done();
}
// A daily calendar event with an alarm: a real reminder on the phone, no server needed.
function calendarReminder() {
  const S = state.settings, t = S.share.time.replace(':', ''), d = keyOf(today()).replace(/-/g, '');
  const url = location.href.split('#')[0].split('?')[0];
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rhythm//EN', 'BEGIN:VEVENT', `UID:rhythm-share-${uid()}@rhythm`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART:${d}T${t}00`, `DTEND:${d}T${t}00`, 'RRULE:FREQ=DAILY',
    'SUMMARY:Share your day (Rhythm)', `DESCRIPTION:Open Rhythm and tap Share today: ${url}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Share your day', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'rhythm-share-reminder.ics';
  document.body.appendChild(a); a.click(); a.remove();
  toast('Open the downloaded file and add it to your calendar.');
}

/* ---------- Import / export ---------- */
function readCalorieLocal() {
  try { const raw = localStorage.getItem(CAL_KEY); if (!raw) return null; const o = JSON.parse(raw); return o && typeof o === 'object' && o.days && Object.keys(o.days).length ? o : null; }
  catch (e) { return null; }
}
function importCalorie(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o) || !(o.days || o.dishes) || o.app === 'rhythm') throw new Error('This file is not a Calorie tracker export.');
  let dishes = 0, days = 0, meals = 0;
  const names = new Set(state.dishes.map(d => d.name.toLowerCase()));
  for (const x of Array.isArray(o.dishes) ? o.dishes : []) {
    const name = str(x && x.name, 120);
    if (!name || names.has(name.toLowerCase())) continue;
    names.add(name.toLowerCase());
    state.dishes.push({ id: uid(), name, kcal: clampInt(x.kcal, 0, 20000), slots: normIds(x.slots, SLOT_IDS), ...(x.fav === true ? { fav: true } : {}) });
    dishes++;
  }
  const src = o.days && typeof o.days === 'object' ? o.days : {};
  for (const k of Object.keys(src)) {
    if (!isKey(k)) continue;
    const es = Array.isArray(src[k] && src[k].entries) ? src[k].entries : [];
    let touched = false;
    for (const slot of SLOT_IDS) {
      const items = es.filter(e => e && e.slot === slot).map(e => ({ name: str(e.name, 120), kcal: clampInt(e.kcal, 0, 20000) })).filter(i => i.name).slice(0, 40);
      if (!items.length) continue;
      const d = dayOf(k, true); d.meals = d.meals || {};
      if (d.meals[slot]) continue;
      d.meals[slot] = { id: uid(), at: mealDef(slot).time, items, hb: null, fa: null, moods: [], note: '', imported: true };
      meals++; touched = true;
    }
    if (touched) days++;
  }
  const prev = state.imported || { days: 0, meals: 0 };
  state.imported = { at: new Date().toISOString(), days: prev.days + days, meals: prev.meals + meals };
  state.settings.importOffer = 'dismissed';
  save();
  return { dishes, days, meals };
}
function doImportCalorie(o) {
  try { const r = importCalorie(o); render(); toast(r.meals || r.dishes ? `Imported ${plural(r.meals, 'meal')} over ${plural(r.days, 'day')} and ${plural(r.dishes, 'dish', 'dishes')}` : 'Nothing new to import. Everything was already here.'); }
  catch (e) { toast(e.message || 'Import failed.'); }
}
// The full backup: Rhythm, the Craft projects and all photos.
async function buildBackup() {
  const photos = cb ? await cbAllPhotos() : {};
  const at = new Date().toISOString();
  return { app: 'rhythm', exportedAt: at, ...state, craft: cb || undefined, photos };
}
async function exportBackup(viaShare) {
  toast('Packing your backup…');
  const o = await buildBackup(), at = o.exportedAt, photos = o.photos;
  const json = JSON.stringify(o);
  const name = `rhythm-backup-${keyOf(today())}.json`, file = new File([json], name, { type: 'application/json' });
  let ok = false;
  if (viaShare && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Rhythm backup' }); ok = true; } catch (e) { if (e && e.name === 'AbortError') return toast('Backup not saved'); }
  }
  if (!ok) { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1500); }
  state.settings.lastExport = at; save(); render();
  toast(`Backup saved${Object.keys(photos).length ? ` with ${plural(Object.keys(photos).length, 'photo')}` : ''} 💾`);
}

// ---- Reminders as calendar events ----
// Rhythm has no server to send notifications, so the phone's own calendar does it: two daily repeating
// events with an alarm. Adding the file again after changing the times replaces them (same event ids).
const hmBefore = (hm, m) => { const t = ((toMin(hm) ?? 1380) - m + 1440) % 1440; return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`; };
function remindersIcs() {
  const W = state.settings.windDown, now = new Date(), stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const start = keyOf(addDays(today(), 1)).replace(/-/g, ''), name = pomOn() ? pomName() : 'Rhythm';
  const ev = (id, hm, title, text) => ['BEGIN:VEVENT', `UID:rhythm-${id}@rhythm-app`, `DTSTAMP:${stamp}`, `DTSTART:${start}T${hm.replace(':', '')}00`, 'DURATION:PT10M', 'RRULE:FREQ=DAILY', `SUMMARY:${title}`, `DESCRIPTION:${text}`, 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${title}`, 'END:VALARM', 'END:VEVENT'];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rhythm//Reminders//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Rhythm',
    ...ev('wake', W.wake, '🌅 Good morning from Rhythm', `${name} says good morning. Open Rhythm for your morning routine.`),
    ...ev('wind', hmBefore(W.bed, W.win), '🌙 Time to wind down', `Bedtime is at ${W.bed}. Open Rhythm for your evening routine.`),
    'END:VCALENDAR'].join('\r\n') + '\r\n';
}
function downloadReminders() {
  const blob = new Blob([remindersIcs()], { type: 'text/calendar' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'rhythm-reminders.ics'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  toast('Open the file to add the reminders to your calendar 📅');
}

// ---- Automatic copies: one a day when the app opens, the last 3 kept on this device ----
// They help after a delete, a bad restore or damaged data. They live in this browser,
// so they are no replacement for the weekly backup to Files or Drive.
const AUTO_DB = 'rhythm-backups', AUTO_KEEP = 3;
let autoCopies = []; // newest first: { k, at, days, projects, photos }
function autoDb(mode, fn) {
  return new Promise(resolve => {
    let req; try { req = indexedDB.open(AUTO_DB, 1); } catch (_) { return resolve(null); }
    req.onerror = () => resolve(null);
    req.onupgradeneeded = () => { const db = req.result; for (const n of ['meta', 'copies']) if (!db.objectStoreNames.contains(n)) db.createObjectStore(n); };
    req.onsuccess = () => { const db = req.result; let out = null;
      try { const tx = db.transaction(['meta', 'copies'], mode); fn(tx, v => { out = v; }); tx.oncomplete = () => { db.close(); resolve(out); }; tx.onerror = tx.onabort = () => { db.close(); resolve(null); }; }
      catch (_) { db.close(); resolve(null); } };
  });
}
async function autoLoad() {
  const all = await autoDb('readonly', (tx, set) => { const r = tx.objectStore('meta').getAll(); r.onsuccess = () => set(r.result); });
  autoCopies = (all || []).filter(m => m && isKey(m.k)).sort((a, b) => b.k.localeCompare(a.k));
  return autoCopies;
}
async function autoBackup() {
  const k = keyOf(today()), days = Object.keys(state.days).length;
  await autoLoad();
  // Never let an empty app push out good copies.
  if (!days || autoCopies.some(m => m.k === k)) return;
  const o = await buildBackup();
  const meta = { k, at: o.exportedAt, days, projects: cb && Array.isArray(cb.projects) ? cb.projects.length : 0, photos: Object.keys(o.photos).length };
  const old = [meta, ...autoCopies].slice(AUTO_KEEP).map(m => m.k);
  await autoDb('readwrite', tx => { tx.objectStore('copies').put(o, k); tx.objectStore('meta').put(meta, k); old.forEach(x => { tx.objectStore('copies').delete(x); tx.objectStore('meta').delete(x); }); });
  await autoLoad();
}
async function autoRestore(k) {
  const o = await autoDb('readonly', (tx, set) => { const r = tx.objectStore('copies').get(k); r.onsuccess = () => set(r.result); });
  if (!o) return toast('That copy could not be read.');
  ui.autoOffer = false;
  await restoreBackup(o);
}
const autoLabel = m => `${dfmt(parseKey(m.k), { weekday: 'short', day: 'numeric', month: 'short' })} · ${plural(m.days, 'day')}${m.projects ? ` · ${plural(m.projects, 'project')}` : ''}${m.photos ? ` · ${plural(m.photos, 'photo')}` : ''}`;
// Shown on Today when Rhythm opens without any data but a copy is still here.
function autoOfferCard() {
  const m = autoCopies[0]; if (!m || ui.autoOffer === false) return '';
  return `<section class="card"><h2>💾 Bring your data back?</h2><p class="hint" style="margin:0 0 8px">Rhythm opened without any data, but an automatic copy is still on this device: ${esc(autoLabel(m))}.</p>
    <div class="btn-row"><button class="btn primary" data-act="auto-restore" data-k="${m.k}">Restore this copy</button><button class="btn" data-act="auto-dismiss">Start fresh</button></div></section>`;
}
// Writes a Craft state back into the Craft tab's own storage (used when restoring a backup).
function cbWriteState(st) {
  return new Promise(resolve => {
    let req; try { req = indexedDB.open('craftboard'); } catch (_) { return resolve(false); }
    req.onerror = () => resolve(false);
    req.onupgradeneeded = () => { const db = req.result; for (const n of ['kv', 'photos', 'snapshots']) if (!db.objectStoreNames.contains(n)) db.createObjectStore(n); };
    req.onsuccess = () => { const db = req.result; try { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(st, 'state'); tx.oncomplete = () => { db.close(); cb = st; resolve(true); }; tx.onerror = () => { db.close(); resolve(false); }; } catch (_) { db.close(); resolve(false); } };
  });
}
// Removes the Craft state or some photos again (used when undoing a restore).
function cbDeleteKeys(store, keys) {
  return new Promise(resolve => {
    if (!keys.length) return resolve(true);
    let req; try { req = indexedDB.open('craftboard'); } catch (_) { return resolve(false); }
    req.onerror = () => resolve(false);
    req.onupgradeneeded = () => { try { req.transaction.abort(); } catch (_) {} resolve(false); };
    req.onsuccess = () => { const db = req.result; if (!db.objectStoreNames.contains(store)) { db.close(); return resolve(true); }
      try { const tx = db.transaction(store, 'readwrite'); keys.forEach(k => tx.objectStore(store).delete(k)); tx.oncomplete = () => { db.close(); resolve(true); }; tx.onerror = () => { db.close(); resolve(false); }; } catch (_) { db.close(); resolve(false); } };
  });
}
const cbDeleteState = () => cbDeleteKeys('kv', ['state']).then(ok => { if (ok) cb = null; return ok; });
const cbDeletePhotos = keys => cbDeleteKeys('photos', keys);
async function readFile(input, kind) {
  const file = input.files && input.files[0]; input.value = '';
  if (!file) return;
  if (kind === 'hwf') return importHwf(await file.text());
  if (kind === 'craftphoto') return addCraftPhoto(file, input.dataset.id);
  let o; try { o = JSON.parse(await file.text()); } catch (e) { return toast('That file is not valid JSON.'); }
  if (kind === 'calorie' || (o && o.app === 'calorie-tracker')) return doImportCalorie(o);
  return restoreBackup(o);
}
// Restores a backup object; Undo puts Rhythm, the Craft projects and any overwritten photos back.
async function restoreBackup(o) {
  try {
    const prev = JSON.stringify(state);
    const hasCraft = o.craft && typeof o.craft === 'object' && Array.isArray(o.craft.projects), hasPhotos = o.photos && typeof o.photos === 'object';
    // Snapshot the Craft side too, so Undo can put projects and overwritten photos back.
    const prevCb = hasCraft ? (cb ? JSON.parse(JSON.stringify(cb)) : null) : undefined;
    let prevPhotos = {};
    if (hasPhotos) { const all = await cbAllPhotos(); for (const k of Object.keys(o.photos)) if (k in all) prevPhotos[k] = all[k]; }
    state = normalize(o); save();
    if (hasCraft) await cbWriteState(o.craft);
    if (hasPhotos) await cbWritePhotos(o.photos);
    render();
    toast('Backup restored', { label: 'Undo', fn: async () => {
      state = normalize(JSON.parse(prev)); save();
      if (prevCb) await cbWriteState(prevCb); else if (prevCb === null) await cbDeleteState();
      if (hasPhotos) { await cbDeletePhotos(Object.keys(o.photos).filter(k => !(k in prevPhotos))); await cbWritePhotos(prevPhotos); }
      render(); toast('Restore undone');
    } });
  } catch (e) { toast(e.message || 'Restore failed.'); }
}

/* ---------- Gifts & notes: love cards, Oni-chan's finds and visits between companion apps, as self-contained links (GIFT-FORMAT.md) ---------- */
const GIFT_BG = { charm: '#ffe6c9', seed: '#e2f4d4', nook: '#f4e7d7', rare: '#ece2ff', season: '#dcefff' };
const giftPage = () => new URL('gift/', location.href).href;
// Your Oni-chan as a gift-format look, so a partner's app can draw the visitor as it really is.
function myLook() {
  const L = oniLook(), nori = ONI_NORI[L.nori], rice = ONI_RICE[L.rice], o = { shape: 'onigiri', body: rice[0], trim: nori[0] };
  if (nori[2]) o.stripes = nori[2].slice(0, 6); if (rice[3]) o.dots = rice[3].slice(0, 6);
  return o;
}
function giftFrom() {
  const lk = myLook();
  return { name: giftCut(state.settings.giftName || pomName(), 24), colours: [lk.trim, ...(lk.dots || lk.stripes || [])].slice(0, 4), look: lk };
}
// The look of whoever sent a gift: their look, or else the simple colours.
function giftLook(g) {
  const f = g.from || {}; if (f.look) return f.look;
  const c = f.colours || []; return c.length ? { trim: c[0], dots: c.length > 1 ? c : null } : {};
}
function openGiftSend(replyTo) { openSheet({ kind: 'gift-send', pick: null, note: '', reply: replyTo || null, sent: null, visit: true }); }
// One line for the chat, followed by the link.
function giftLine(m) {
  const who = (m.from && m.from.name) || 'me';
  if (m.kind === 'gift') return `🎁 A little gift from ${who}: ${m.item.name} ${m.item.emoji}`;
  if (m.card && m.card.title) return `${m.card.emoji || '💌'} ${m.card.title}, from ${who}`;
  return `💌 A little note from ${who}`;
}
function buildGift(pick, note, replyTo, visit) {
  const kind = POM_ITEM[pick] ? 'gift' : 'note';
  const msg = { fmt: 'rhythm-gift', v: 1, id: (uid() + Math.random().toString(36).slice(2, 6)).slice(0, 16), kind, sent: new Date().toISOString().replace(/\.\d+Z$/, 'Z'), from: giftFrom() };
  if (note) msg.note = note;
  if (kind === 'gift') {
    const it = POM_ITEM[pick], f = state.companion.found.find(x => x.id === pick);
    msg.item = { emoji: it[1], name: it[2], story: `${pomName()} found it on a night adventure${f ? ` in ${dfmt(parseKey(f.k), { month: 'long' })}` : ''} and wanted you to have it.`.slice(0, 200), colour: GIFT_BG[it[3]] || '#fff4e8' };
  } else if (String(pick).startsWith('love:') && LOVE[pick.slice(5)]) {
    const [emoji, title, colours] = LOVE[pick.slice(5)]; msg.card = { emoji, title, colours };
  } else msg.card = { emoji: '💌', title: 'A little note' };
  if (visit) msg.visit = true;
  if (replyTo) msg.reply_to = replyTo;
  return { msg, text: `${giftLine(msg)}\n${giftPage()}#gift=${toB64url(JSON.stringify(msg))}` };
}
// Reads what's typed in the send sheet into the sheet, so a re-render keeps it.
function giftSendRead() {
  const ta = $('#g-note'), fe = $('#g-from'), vi = $('#g-visit');
  if (ta) sheet.note = ta.value; if (fe) sheet.from = fe.value; if (vi) sheet.visit = vi.checked;
}
async function sendGift() {
  giftSendRead();
  const fn = giftCut(sheet.from ?? '', 24);
  if (sheet.from !== undefined) { if (fn && fn !== pomName()) state.settings.giftName = fn; else delete state.settings.giftName; save(); }
  const note = giftCut(String(sheet.note || '').replace(/\r/g, ''), 280).replace(/\s+$/, '');
  if (!sheet.pick) { toast('Pick what to send first.'); return; }
  if (sheet.pick === 'note' && !note) { toast('Write a few words for your note.'); return; }
  const { text } = buildGift(sheet.pick, note, sheet.reply, sheet.visit);
  sheet.sent = text; sheet.keepScroll = true;
  if (navigator.share) {
    try { await navigator.share({ text }); renderSheet(); return; } catch (e) { if (e && e.name === 'AbortError') { sheet.sent = null; return; } }
  }
  try { await navigator.clipboard.writeText(text); toast('Copied: paste it in your chat'); } catch (_) { toast('Copy the text below and send it in your chat'); }
  renderSheet();
}
// Takes a gift or note from any text: a pasted chat message, a shared link or this page's own address.
function takeGift(text) {
  const g = readGift(text);
  if (!g) { toast('No gift found in that text.'); return false; }
  if (g.error) { toast('This gift needs a newer version of Rhythm.'); return false; }
  state.gifts = state.gifts || [];
  if (!state.gifts.some(x => x.id === g.id)) {
    state.gifts.push(Object.assign(g, { got: Date.now(), seen: false })); state.gifts = state.gifts.slice(-200);
    // Their companion comes along: it sits with Oni-chan today, and tomorrow's story tells about the visit.
    if (g.visit) { const prev = state.visitor; state.visitor = { n: (g.from && g.from.name) || 'Friend', look: giftLook(g), k: keyOf(today()), told: false, count: ((prev && prev.count) || 0) + 1 }; }
    save();
  }
  if (!sheet) render();
  openSheet({ kind: 'gift', id: g.id });
  return true;
}
function readGiftHash() {
  if (!GIFT_RE.test(location.hash)) return false;
  const h = location.hash; history.replaceState(null, '', location.pathname);
  if (sheet) closeSheet();
  ui.view = 'day'; ui.date = today();
  return takeGift(h);
}
async function pasteGift() {
  try { const t = await navigator.clipboard.readText(); if (GIFT_RE.test(t)) { takeGift(t); return; } } catch (_) { /* no clipboard permission: paste by hand */ }
  openSheet({ kind: 'gift-paste' });
}
const giftIsLove = g => g.kind === 'note' && g.card && g.card.colours;
function giftThumb(g) { return g.kind === 'gift' ? g.item.emoji : (g.card && g.card.emoji) || '💌'; }
function giftTitle(g) { return g.kind === 'gift' ? g.item.name : (g.card && g.card.title) || 'A little note'; }
function giftWho(g) { return (g.from && g.from.name) || 'your partner'; }
function giftGuest(g, size) { return g.from && (g.from.look || (g.from.colours || []).length) ? pomSvg(size, 'joy', { guest: true, gl: giftLook(g) }) : ''; }
function giftBg(g) { return g.kind === 'gift' ? g.item.colour || '#fff4e8' : giftIsLove(g) ? `linear-gradient(135deg,${g.card.colours[0]},${g.card.colours[1] || g.card.colours[0]})` : ''; }

function giftSendSheet() {
  const C = state.companion, seen = new Set(), finds = C.found.filter(f => POM_ITEM[f.id] && !seen.has(f.id) && seen.add(f.id)).map(f => POM_ITEM[f.id]), n = pomName();
  if (sheet.sent) return ['💞 On its way', `<div class="gift-sent">${pomSvg(72, 'joy')}<p>Send this message in your chat. Your partner can open the link, or paste the whole message in their own app.</p><textarea class="gift-text" readonly rows="4">${esc(sheet.sent)}</textarea><p class="hint">A gift is a copy: you keep your own find too.</p></div>`,
    `<button class="btn" data-act="gift-copy">📋 Copy again</button><button class="btn primary" data-act="close">Done</button>`];
  const opt = (v, e, l, bg) => `<button type="button" class="gp-it ${sheet.pick === v ? 'on' : ''}" data-act="gift-pick" data-v="${v}" aria-pressed="${sheet.pick === v}"${bg ? ` style="--gp-bg:${bg}"` : ''}><span>${e}</span><small>${esc(l)}</small></button>`;
  const love = Object.entries(LOVE).map(([id, [e, t, c]]) => opt('love:' + id, e, t, `linear-gradient(135deg,${c[0]}33,${c[1]}33)`)).join('');
  return [sheet.reply ? '💞 Send one back' : '💞 Send love or a gift',
    `<p class="muted">It travels as a link, so it works with any app that reads gifts, even one set up differently.</p>
    <p class="gift-grp">Love and plans</p><div class="gift-pick">${love}${opt('note', '💌', 'Just a note')}</div>
    <p class="gift-grp">A gift from ${esc(n)}'s finds</p>${finds.length ? `<div class="gift-pick">${finds.map(i => opt(i[0], i[1], i[2])).join('')}</div>` : `<p class="hint">${esc(n)} hasn't found anything yet. Finds come from night adventures.</p>`}
    <label class="gift-lbl" for="g-note">A few words <small class="muted">(up to 280)</small></label>
    <textarea id="g-note" rows="3" maxlength="280" placeholder="Thought of you today">${esc(sheet.note || '')}</textarea>
    <label class="gift-lbl" for="g-from">Signed</label>
    <input id="g-from" class="gift-from-in" maxlength="24" value="${esc(sheet.from ?? (state.settings.giftName || n))}" placeholder="${esc(n)}">
    <label class="gift-visit">${pomSvg(40, 'joy')}<span><b>${esc(n)} comes along for a visit</b><small>Sits with your partner's companion for the day</small></span><input type="checkbox" id="g-visit" ${sheet.visit ? 'checked' : ''}></label>`,
    `<button class="btn primary" data-act="gift-send">💞 Send</button>`];
}
function giftSheet() {
  const g = (state.gifts || []).find(x => x.id === sheet.id); if (!g) return ['Gift', '<p class="muted">This gift is gone.</p>', ''];
  const when = g.sent ? new Date(g.sent) : g.got ? new Date(g.got) : null, bg = giftBg(g);
  const body = `<div class="gift-view"><div class="gift-big ${bg ? '' : 'note'}"${bg ? ` style="background:${bg}"` : ''}>${esc(giftThumb(g))}</div><h4>${esc(giftTitle(g))}</h4>${g.kind === 'gift' && g.item.story ? `<p class="gift-story">${esc(g.item.story)}</p>` : ''}
    ${g.note ? `<blockquote class="gift-note">${esc(g.note).replace(/\n/g, '<br>')}</blockquote>` : ''}
    <div class="gift-from">${giftGuest(g, 48)}<small>From ${esc(giftWho(g))}${when && !isNaN(when) ? ` · ${esc(dfmt(when, { day: 'numeric', month: 'long' }))}` : ''}${g.visit ? ` · came along for a visit` : ''}</small></div></div>`;
  return [g.kind === 'gift' ? `🎁 A gift from ${esc(giftWho(g))}` : `💞 From ${esc(giftWho(g))}`, body,
    `<button class="btn" data-act="gift-del" data-id="${esc(g.id)}">Remove</button><button class="btn" data-act="gift-back" data-id="${esc(g.id)}">💞 Send one back</button><button class="btn primary" data-act="gift-keep" data-id="${esc(g.id)}">${g.seen ? 'Close' : giftIsLove(g) ? '💞 Aww, thanks' : '💝 Keep it'}</button>`];
}
function giftPasteSheet() {
  return ['📥 Paste a gift', `<p class="muted">Paste the whole chat message, or just the link. Only the gift inside is read: nothing is loaded from the internet.</p><textarea id="g-paste" rows="5" placeholder="🎁 A little gift from …"></textarea>`,
    `<button class="btn primary" data-act="gift-read">Open the gift</button>`];
}
// The Gifts & notes shelf on the Oni tab.
function giftShelfCard() {
  const G = (state.gifts || []).slice().reverse();
  return `<section class="card gift-shelf"><h2>💞 Gifts &amp; notes</h2><p class="muted">Love, gifts and visits from your partner. They live here, apart from ${esc(pomName())}'s own finds.</p>
    ${G.length ? `<div class="gift-row">${G.map(g => { const bg = giftBg(g); return `<button class="gs-it ${g.seen ? '' : 'new'}" data-act="gift-open" data-id="${esc(g.id)}" title="${esc(giftTitle(g))} from ${esc(giftWho(g))}"${bg ? ` style="background:${bg}"` : ''}><span>${esc(giftThumb(g))}</span></button>`; }).join('')}</div>` : '<p class="hint">Nothing yet. When something arrives in your chat, tap Paste a gift.</p>'}
    <div class="gift-acts"><button class="btn primary sm" data-act="gift-new">💞 Send love or a gift</button><button class="btn sm" data-act="gift-paste">📥 Paste a gift</button></div></section>`;
}
// Something new from your partner, on Today: love cards float hearts, gifts show their colour.
function giftCard() {
  const G = (state.gifts || []).filter(g => !g.seen); if (!G.length) return '';
  const g = G[G.length - 1], love = giftIsLove(g), more = G.length > 1 ? ` · ${G.length} new` : '';
  return `<section class="card ${love ? 'love-card' : 'gift-card'}">${love ? `<div class="love-hearts" aria-hidden="true">${'<i>❤</i>'.repeat(7)}</div>` : ''}<div class="love-row"><span class="love-ico">${esc(giftThumb(g))}</span><div><small>${g.kind === 'gift' ? 'A gift' : 'A note'} from ${esc(giftWho(g))}${more}</small><b>${esc(giftTitle(g))}</b>${g.note ? `<p>“${esc(g.note)}”</p>` : ''}</div>${g.visit ? `<span class="gift-guest" title="${esc(giftWho(g))} came along">${giftGuest(g, 44)}</span>` : ''}</div>
    <div class="gift-acts"><button class="btn primary sm" data-act="${love && G.length === 1 ? 'gift-keep' : 'gift-open'}" data-id="${esc(g.id)}">${love && G.length === 1 ? '💞 Aww, thanks' : '🎁 Open it'}</button><button class="btn sm" data-act="gift-back" data-id="${esc(g.id)}">💞 Send one back</button></div></section>`;
}

/* ---------- Toast ---------- */
let toastTimer = null;
function toast(msg, action) {
  const root = $('#toast-root'); clearTimeout(toastTimer);
  root.innerHTML = `<div class="toast" role="status"><span>${esc(msg)}</span>${action ? `<button data-act="toast-action">${esc(action.label)}</button>` : ''}</div>`;
  root._action = action ? action.fn : null;
  toastTimer = setTimeout(() => { root.innerHTML = ''; root._action = null; }, action ? 6000 : 3000);
}

