'use strict';

/* ---------- Constants ---------- */
const STORE = 'rhythm.v1';
const CAL_KEY = 'calorie-tracker.v1';
// Slot ids match the Calorie tracker, so its history maps one to one.
const DEFAULT_MEALS = [
  { id: 'breakfast', name: 'Breakfast',       time: '08:00', ico: '🍳', on: true },
  { id: 'morning',   name: 'Morning snack',   time: '10:30', ico: '🍎', on: false },
  { id: 'lunch',     name: 'Lunch',           time: '12:30', ico: '🥗', on: true },
  { id: 'afternoon', name: 'Afternoon snack', time: '15:30', ico: '🍌', on: true },
  { id: 'dinner',    name: 'Dinner',          time: '18:30', ico: '🍽️', on: true },
  { id: 'evening',   name: 'Evening snack',   time: '20:30', ico: '🌙', on: true },
];
const SLOT_IDS = DEFAULT_MEALS.map(m => m.id);
// Mood meter in the style of How We Feel: energy (high/low) x pleasantness.
const QUADS = [
  ['red', 'High energy, unpleasant', '#e46b5d'], ['yellow', 'High energy, pleasant', '#e3ad2f'],
  ['blue', 'Low energy, unpleasant', '#5b8fd6'], ['green', 'Low energy, pleasant', '#4fa877'],
];
const QUAD = Object.fromEntries(QUADS.map(q => [q[0], q]));
const EMO_WORDS = {
  red: 'stressed anxious worried frustrated irritated annoyed tense nervous restless overwhelmed frazzled jittery angry livid scared frightened apprehensive concerned uneasy troubled conflicted confused distracted panicked pressured embarrassed jealous',
  yellow: 'happy excited energized motivated focused productive enthusiastic eager confident optimistic hopeful upbeat curious inspired proud accomplished amazed alive buoyant challenged chatty pleased pleasant good celebrating playful surprised absorbed attentive',
  blue: 'tired exhausted sad lonely bored meh bleh down drained fatigued weary spent burned_out apathetic disconnected disengaged disheartened hurting miserable numb pessimistic despair ashamed guilty brooding burdened avoidant groggy poopy',
  green: 'calm content relaxed chill peaceful grateful at_ease comfortable mellow relieved satisfied fulfilled connected supported valued included carefree thoughtful pensive rejuvenated clear ok safe loved cozy',
};
const EMO = {};
for (const q of Object.keys(EMO_WORDS)) for (const w of EMO_WORDS[q].split(' ')) EMO[w] = q;
const emoLabel = w => String(w).replace(/_/g, ' ');
const EMO_DESC = {
  stressed: 'Too much on your plate', anxious: 'Uneasy about what might happen', worried: 'Thoughts keep circling a problem', frustrated: 'Blocked from what you want', irritated: 'Small things get under your skin', annoyed: 'Mildly bothered by something', tense: 'Body tight, braced for something', nervous: 'Jittery before something matters', restless: 'Can\'t settle or sit still', overwhelmed: 'More than you can handle now', frazzled: 'Scattered and worn thin', jittery: 'Shaky, buzzing energy', angry: 'Strong heat at something unfair', livid: 'Furious, boiling over', scared: 'Sensing danger or threat', frightened: 'Suddenly afraid', apprehensive: 'Dreading what comes next', concerned: 'Caring, with some worry', uneasy: 'Something feels a bit off', troubled: 'Something weighs on your mind', conflicted: 'Pulled two ways at once', confused: 'Can\'t make sense of it', distracted: 'Attention keeps slipping away', panicked: 'Sudden, urgent fear', pressured: 'Pushed to do or be more', embarrassed: 'Self-conscious after a slip', jealous: 'Wanting what someone else has',
  happy: 'Light and glad', excited: 'Looking forward with energy', energized: 'Full of get-up-and-go', motivated: 'Ready to get things done', focused: 'Locked in on one thing', productive: 'Getting things done', enthusiastic: 'Keen and all in', eager: 'Can\'t wait to start', confident: 'Trusting yourself', optimistic: 'Expecting good things', hopeful: 'Believing it can get better', upbeat: 'Cheerful and positive', curious: 'Wanting to know more', inspired: 'Sparked with new ideas', proud: 'Pleased with what you did', accomplished: 'You achieved something', amazed: 'Wow, filled with wonder', alive: 'Awake and fully here', buoyant: 'Light, bouncing back', challenged: 'Stretched in a good way', chatty: 'Wanting to talk and share', pleased: 'Quietly satisfied', pleasant: 'Nice, easy feeling', good: 'Simply doing well', celebrating: 'Marking a happy moment', playful: 'Silly and light-hearted', surprised: 'Caught off guard, nicely', absorbed: 'Lost in what you\'re doing', attentive: 'Alert and tuned in',
  tired: 'Low on energy', exhausted: 'Completely drained', sad: 'Heavy and low', lonely: 'Missing connection', bored: 'Nothing holds your interest', meh: 'Neither here nor there', bleh: 'Flat and a bit off', down: 'Low mood', drained: 'Emptied out by something', fatigued: 'Body and mind worn out', weary: 'Tired of it all', spent: 'Nothing left to give', burned_out: 'Worn down over a long time', apathetic: 'Hard to care about anything', disconnected: 'Far from others or yourself', disengaged: 'Checked out', disheartened: 'Lost some hope', hurting: 'In emotional pain', miserable: 'Deeply unhappy', numb: 'Feeling very little', pessimistic: 'Expecting the worst', despair: 'All hope seems gone', ashamed: 'Feeling bad about who you are', guilty: 'Feeling bad about something you did', brooding: 'Stuck on dark thoughts', burdened: 'Carrying a heavy load', avoidant: 'Wanting to hide from it', groggy: 'Foggy and slow', poopy: 'Just a crummy day',
  calm: 'Still and steady', content: 'Happy with how things are', relaxed: 'Loose and unhurried', chill: 'Easygoing, no rush', peaceful: 'Quiet inside', grateful: 'Thankful for something', at_ease: 'Comfortable, nothing to prove', comfortable: 'Physically and mentally cosy', mellow: 'Soft and gentle', relieved: 'A weight has lifted', satisfied: 'You have what you need', fulfilled: 'Life feels meaningful', connected: 'Close to others', supported: 'Others have your back', valued: 'Seen and appreciated', included: 'Part of the group', carefree: 'No worries right now', thoughtful: 'Reflecting kindly', pensive: 'Quietly lost in thought', rejuvenated: 'Recharged and fresh', clear: 'Mind feels clear', ok: 'Fine, nothing special', safe: 'Protected and secure', loved: 'Cared for deeply', cozy: 'Warm and snug',
};
const emoColor = w => (EMO[w] ? QUAD[EMO[w]][2] : '#9a9e95');
const PEOPLE = ['By Myself', 'Partner', 'Family', 'Friends', 'Kids', 'Co-Workers'];
const PLACES = ['Home', 'Work', 'Outside', 'Going Out', 'Holiday', 'Commute'];
const EVENTS = ['Working', 'Resting', 'Hobbies', 'Crafting', 'House Work', 'Fitness', 'Eating', 'Hanging Out', 'Selfcare', 'Children', 'Traveling'];
const HUNGER = { 1: 'Starving', 2: 'Very hungry', 3: 'Hungry', 4: 'A little hungry', 5: 'Neutral', 6: 'Satisfied', 7: 'Comfortably full', 8: 'Full', 9: 'Very full', 10: 'Painfully full' };
const URGE = { 1: 'Barely there', 2: 'Faint', 3: 'Mild', 4: 'Noticeable', 5: 'Medium', 6: 'Strong', 7: 'Pulling', 8: 'Very strong', 9: 'Intense', 10: 'Overwhelming' };
const TRIGGERS = [
  ['skipped', 'Skipped a meal or got too hungry'], ['shortnight', 'Short night or tired'], ['stress', 'Stress'],
  ['bored', 'Boredom'], ['lonely', 'Lonely'], ['sad', 'Sad or low'], ['social', 'Social or celebrating'],
  ['there', 'Food was just there'], ['ruined', '"The day is ruined anyway"'], ['restrict', 'I had been holding back'], ['other', 'Something else'],
];
const TRIGGER = Object.fromEntries(TRIGGERS);
const NEEDS = [['rest', 'Rest'], ['comfort', 'Comfort'], ['break', 'A break'], ['connection', 'Connection'], ['fun', 'Fun or reward'], ['food', 'Real food, I was hungry'], ['unsure', 'Not sure']];
const KIND_NEXT = ['Have my next meal as normal', 'Drink some water and rest', 'Go to bed a bit earlier', 'A short walk outside', 'Talk to someone I like'];
const DEFAULT_ALTS = ['Short walk outside', 'Cup of tea', 'Shower or bath', 'Text or call someone', 'Go to bed early', 'Five minutes of tidying', 'Music and a stretch'];
const WIND = ['Put the phone away', 'Dim the lights', 'Something calming: read, stretch or shower', 'Into bed only when you feel sleepy', 'Awake for a long time? Get up for something calm, then try again'];
// Morning routine, based on CBT for insomnia: the same wake time every day anchors your body clock.
const MORN = ['Up at your fixed time, even after a short night', 'Daylight within 30 minutes: curtains open or a short walk', 'Water and breakfast within an hour', 'No lying in or snoozing in bed'];
const KIND_LINES = [
  'Everyone eats more than they planned sometimes. It doesn\'t cancel anything you\'ve done. Your next meal is just a normal one.',
  'Talk to yourself the way you would talk to a good friend right now. No making up for it: just carry on with your rhythm.',
  'One moment doesn\'t define your day, let alone you. The best next step is your next regular meal.',
  'Guilt tends to fuel the next round; kindness breaks the cycle. You noticed, and noticing is the skill you\'re building.',
];
const SURF_PROMPTS = [
  'Notice where you feel the urge in your body. Chest, throat, stomach, hands?',
  'Urges rise, peak and fall, like a wave. You don\'t have to do anything with it.',
  'Breathe out a little longer than you breathe in.',
  'Is it getting stronger, weaker, or changing shape? Just watch.',
  'You\'re not fighting it. You\'re letting it pass by.',
  'Whatever you decide afterwards is okay. Right now you\'re only noticing.',
];

const CH_GROUPS = [['move', '🏃 Moving more'], ['calm', '😴 Sleep and calm'], ['eat', '🍽️ Kind eating'], ['joy', '🎨 Joy and connection']];
const CHALLENGES = [
  { id: 'stairs', g: 'move', ico: '🪜', title: 'Take the stairs wherever you can', target: 3, hint: 'At work, at the station, in shops. Small climbs add up.' },
  { id: 'afterwalk', g: 'move', ico: '🚶', title: '10-minute walk after lunch or dinner', target: 4, hint: 'Good for digestion and a calmer evening.' },
  { id: 'hourly', g: 'move', ico: '⏱️', title: 'Stand up and move every hour', target: 3 },
  { id: 'stop', g: 'move', ico: '🚏', title: 'Get off a stop early or park further away', target: 3 },
  { id: 'kettle', g: 'move', ico: '🫖', title: '10 squats while the kettle boils', target: 4 },
  { id: 'bike', g: 'move', ico: '🚲', title: 'Cycle or walk instead of taking the car', target: 2 },
  { id: 'dance', g: 'move', ico: '💃', title: 'Dance to one song', target: 3 },
  { id: 'walkcall', g: 'move', ico: '📞', title: 'Walk while you\'re on a phone call', target: 2 },
  { id: 'teeth', g: 'move', ico: '🪥', title: 'Calf raises while brushing your teeth', target: 5 },
  { id: 'plank', g: 'move', ico: '🧱', title: 'A 20-second plank', target: 3 },
  { id: 'shopfoot', g: 'move', ico: '🛍️', title: 'Do an errand on foot', target: 2 },
  { id: 'daylight', g: 'calm', ico: '☀️', title: '10 minutes of daylight before noon', target: 4, hint: 'Morning light helps you sleep at night.' },
  { id: 'stretch', g: 'calm', ico: '🧘', title: '5 minutes of stretching before bed', target: 4, hint: 'Doubles as wind-down for better sleep.' },
  { id: 'bedtime', g: 'calm', ico: '🛏️', title: 'In bed by your bedtime', target: 4, hint: 'More sleep means quieter cravings.' },
  { id: 'screens', g: 'calm', ico: '📵', title: 'Screens away 30 minutes before bed', target: 3 },
  { id: 'breaths', g: 'calm', ico: '🌬️', title: 'Three slow breaths when stress hits', target: 4 },
  { id: 'phonefree', g: 'calm', ico: '🌳', title: 'A walk without your phone', target: 1 },
  { id: 'outside', g: 'calm', ico: '☕', title: 'Take your coffee or tea break outside', target: 3 },
  { id: 'water', g: 'eat', ico: '💧', title: 'A glass of water with every meal', target: 5 },
  { id: 'table', g: 'eat', ico: '🍽️', title: 'One meal at the table, no screen', target: 4, hint: 'Eating with attention makes meals more satisfying.' },
  { id: 'savour', g: 'eat', ico: '😋', title: 'Savour the first three bites', target: 4, hint: 'Taste, not rules. Pleasure is part of feeling full.' },
  { id: 'snackplate', g: 'eat', ico: '🥣', title: 'Put a snack on a plate and sit down', target: 3, hint: 'Enjoy it on purpose, no guilt.' },
  { id: 'nobreakfastskip', g: 'eat', ico: '🥐', title: 'Eat breakfast within 2 hours of waking', target: 5, hint: 'Regular eating keeps evening hunger calmer.' },
  { id: 'craft15', g: 'joy', ico: '🧶', title: '15 minutes of crafting on a weekday', target: 2 },
  { id: 'onegood', g: 'joy', ico: '✨', title: 'Notice one good thing today', target: 5 },
  { id: 'reachout', g: 'joy', ico: '💌', title: 'Send a kind message to someone', target: 2 },
  { id: 'sky', g: 'joy', ico: '🌅', title: 'Look at the sky for a minute', target: 4 },
];
const CH = Object.fromEntries(CHALLENGES.map(c => [c.id, c]));
const BINGO = ['Walk in the rain', 'Try a new sport or class', 'A walk with your partner', 'Stairs only for a whole week', 'Dance to three songs',
  'Walk a route you\'ve never taken', 'Sport 3 times in one week', 'A walk without your phone', 'Morning walk before work', 'Walk in the woods, dunes or a park',
  'Watch the sunset on a walk', 'Shopping on foot or by bike', '10-minute yoga or stretch video', 'Go for a swim', '10,000 steps in one day',
  'Two walks in one weekend', 'Invite a friend for a walk', 'Stretch after every workout for a week', 'A walk on your lunch break'];
const BINGO_CRAFT = ['Finish a small project', 'Try a new craft technique', 'Craft for 30 minutes on a weekday', 'Make something for someone else', 'Start an idea from your list', 'Craft with a friend or your partner nearby'];
const SPORTS = ['Gym', 'Running', 'Swimming', 'Yoga', 'Cycling', 'Class', 'Tennis', 'Dance', 'Other sport'];

/* ---------- Helpers ---------- */
const $ = s => document.querySelector(s);
const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const mondayOf = d => addDays(d, -((d.getDay() + 6) % 7));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ---------- Gift format v1 (see GIFT-FORMAT.md): self-contained gifts between companion apps ---------- */
const GIFT_RE = /[#&]gift=([A-Za-z0-9_-]{16,4500})/, GIFT_ID = /^[A-Za-z0-9_-]{6,40}$/;
const toB64url = s => { let b = ''; for (const c of new TextEncoder().encode(s)) b += String.fromCharCode(c); return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const fromB64url = s => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
const giftCut = (s, n) => [...String(s ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim()].slice(0, n).join('');
const giftHex = c => (/^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : null);
// Mixes two #rrggbb colours (t = share of b), and a short id for a look so each guest's SVG ids are unique.
const mixHex = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const lookId = l => { let h = 2166136261; for (const ch of JSON.stringify(l)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const giftHexes = (a, n) => (Array.isArray(a) ? a : []).map(giftHex).filter(Boolean).slice(0, n);
// A visitor's look: body (rice) and trim (nori) colours, flag stripes on the trim, sprinkle dots. All optional.
function giftLookClean(l) {
  if (!l || typeof l !== 'object') return null;
  const o = {}, shape = giftCut(l.shape, 16), body = giftHex(l.body), trim = giftHex(l.trim), stripes = giftHexes(l.stripes, 6), dots = giftHexes(l.dots, 6);
  if (shape) o.shape = shape; if (body) o.body = body; if (trim) o.trim = trim; if (stripes.length) o.stripes = stripes; if (dots.length) o.dots = dots;
  return Object.keys(o).length ? o : null;
}
// Checks and cleans a decoded message. Returns null when it isn't a valid v1 gift, { error } for a newer version.
function giftClean(o) {
  if (!o || typeof o !== 'object' || o.fmt !== 'rhythm-gift') return null;
  if (o.v !== 1) return { error: 'newer-version' };
  if (!GIFT_ID.test(o.id) || !['gift', 'note'].includes(o.kind)) return null;
  const out = { fmt: 'rhythm-gift', v: 1, id: o.id, kind: o.kind };
  if (typeof o.sent === 'string' && !isNaN(Date.parse(o.sent))) out.sent = o.sent;
  if (o.from && typeof o.from === 'object') { out.from = { name: giftCut(o.from.name, 24), colours: giftHexes(o.from.colours, 4) }; const lk = giftLookClean(o.from.look); if (lk) out.from.look = lk; }
  if (o.visit === true) out.visit = true;
  if (o.note) { const n = [...String(o.note).replace(/\r/g, '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim()].slice(0, 280).join(''); if (n) out.note = n; }
  if (o.card && typeof o.card === 'object') { out.card = { emoji: giftCut(o.card.emoji, 8), title: giftCut(o.card.title, 40) }; const cc = giftHexes(o.card.colours, 2); if (cc.length) out.card.colours = cc; }
  if (o.item && typeof o.item === 'object') out.item = { emoji: giftCut(o.item.emoji, 8), name: giftCut(o.item.name, 40), story: giftCut(o.item.story, 200), colour: giftHex(o.item.colour) };
  if (GIFT_ID.test(o.reply_to)) out.reply_to = o.reply_to;
  if (out.kind === 'gift' && !(out.item && out.item.emoji && out.item.name)) return null;
  return out;
}
// Finds a gift anywhere in a piece of text (a chat message, a link, a shared url).
function readGift(text) {
  const m = GIFT_RE.exec(String(text || '')); if (!m) return null;
  let o; try { o = JSON.parse(fromB64url(m[1])); } catch (_) { return null; }
  return giftClean(o);
}
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nowHM = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const toMin = hm => { const m = /^(\d{1,2}):(\d{2})$/.exec(hm || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; };
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const fmt = n => Math.round(n).toLocaleString('en-GB');
const dfmt = (d, o) => d.toLocaleDateString('en-GB', o);
const isHM = v => typeof v === 'string' && /^\d{2}:\d{2}$/.test(v) && toMin(v) < 1440 && +v.slice(3) < 60;
const isKey = k => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k) && keyOf(parseKey(k)) === k;
const clampInt = (v, min, max) => { if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null; const n = Math.round(Number(v)); return Number.isFinite(n) && n >= min && n <= max ? n : null; };
const str = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const fmtH = h => `${String(h).replace('.5', '½')}h`;
const plural = (n, w, p) => `${n} ${n === 1 ? w : (p || w + 's')}`;
const fmtGap = m => { const h = Math.floor(m / 60), r = m % 60; return h ? `${h} hour${h === 1 ? '' : 's'}${r >= 15 ? ` ${r} minutes` : ''}` : `${m} minutes`; };
const isShort = s => s && (s.h < 6.5 || (s.r && s.r <= 2));
const mealDef = id => state.settings.meals.find(m => m.id === id) || DEFAULT_MEALS.find(m => m.id === id);

/* ---------- State ---------- */
function defaultState() {
  return {
    version: 1,
    settings: { meals: DEFAULT_MEALS.map(m => ({ ...m })), detail: 'full', showCalories: false, gapHours: 4,
      windDown: { on: true, bed: '23:00', wake: '07:00', win: 60 }, share: { on: true, time: '21:00', food: false }, move: { sportMin: 2, sportGoal: 3, walkMins: 30 }, challenges: ['stairs'], alts: [...DEFAULT_ALTS], routine: { morn: [...MORN], wind: [...WIND] }, theme: 'system', oni: { rice: 'white', nori: 'classic' }, cycle: false, lastExport: null, introSeen: false, importOffer: null },
    dishes: [], days: {}, weeks: {}, imported: null, bingo: {}, weights: [], importedHwf: null,
  };
}
const normMoods = a => [...new Set((Array.isArray(a) ? a : []).filter(x => typeof x === 'string' && /^[a-z_]{2,30}$/.test(x)))].slice(0, 8);
const normTags = a => [...new Set((Array.isArray(a) ? a : []).map(x => str(x, 40)).filter(Boolean))].slice(0, 12);
const normIds = (a, ids) => (ids ? [...new Set((Array.isArray(a) ? a : []).filter(x => ids.includes(x)))] : []);
function normItems(a) {
  return (Array.isArray(a) ? a : []).slice(0, 40).map(x => { const o = { name: str(x && x.name, 120), kcal: x ? clampInt(x.kcal, 0, 20000) : null }, n = x ? clampInt(x.n, 2, 50) : null, p = x ? str(x.p, 40) : ''; if (n) o.n = n; if (p) o.p = p; return o; }).filter(x => x.name);
}
function normEat(e) {
  if (!e || typeof e !== 'object') return null;
  const o = { id: str(e.id, 40) || uid(), at: isHM(e.at) ? e.at : null, items: normItems(e.items), hb: clampInt(e.hb, 1, 10), fa: clampInt(e.fa, 1, 10), moods: normMoods(e.moods), note: str(e.note, 500) };
  if (e.quick === true) o.quick = true;
  if (e.imported === true) o.imported = true;
  return o;
}
function normPause(p) {
  if (!p || typeof p !== 'object') return null;
  return { id: str(p.id, 40) || uid(), at: isHM(p.at) ? p.at : null, moods: normMoods(p.moods), before: str(p.before, 500),
    hungry: ['yes', 'no', 'unsure'].includes(p.hungry) ? p.hungry : null, u1: clampInt(p.u1, 1, 10), u2: clampInt(p.u2, 1, 10),
    mins: clampInt(p.mins, 0, 60) || 0, choice: ['enjoy', 'other', 'eat', 'craft'].includes(p.choice) ? p.choice : null, alt: str(p.alt, 80), way: /^[a-z]{2,10}$/.test(p.way || '') ? p.way : '', helped: (Array.isArray(p.helped) ? p.helped : []).filter(h => typeof h === 'string' && /^[a-z]{2,10}$/.test(h)).slice(0, 10) };
}
function normCheckin(c) {
  if (!c || typeof c !== 'object') return null;
  const o = { id: str(c.id, 60) || uid(), at: isHM(c.at) ? c.at : null, emotions: normMoods(c.emotions), people: normTags(c.people), places: normTags(c.places), events: normTags(c.events), note: str(c.note, 3000) };
  if (c.src === 'hwf') o.src = 'hwf';
  return o.emotions.length || o.note || o.people.length || o.events.length ? o : null;
}
function normMove(m) {
  if (!m || typeof m !== 'object') return null;
  const type = ['sport', 'walk', 'other'].includes(m.type) ? m.type : 'other';
  const o = { id: str(m.id, 60) || uid(), type, label: str(m.label, 40) || (type === 'walk' ? 'Walk' : 'Exercise'), mins: clampInt(m.mins, 0, 1000) || 0, at: isHM(m.at) ? m.at : null, feel: clampInt(m.feel, 1, 3) };
  if (m.src === 'hwf') o.src = 'hwf';
  return o;
}
function normReset(r) {
  if (!r || typeof r !== 'object') return null;
  return { id: str(r.id, 40) || uid(), at: isHM(r.at) ? r.at : null, triggers: normIds(r.triggers, TRIGGERS.map(t => t[0])),
    needs: normIds(r.needs, NEEDS.map(n => n[0])), note: str(r.note, 500), kind: str(r.kind, 300) };
}
/* ---------- Oni-chan, the onigiri companion ---------- */
// Glow comes from kind things you did; it is never shown as a score and never goes down.
// The love cards, the same on the partner page (couple.html). They travel as gift-format notes with card colours.
const LOVE = { heart: ['❤️', 'A big heart for you', ['#ff5c8a', '#b0207a']], walk: ['🚶', 'Walk together tonight?', ['#3fbf7f', '#2f6fd6']], proud: ['🌟', 'So proud of you', ['#ffb300', '#ff6a3d']], tea: ['🫖', 'I\'ll make you tea', ['#c98a5b', '#7a3fd1']], craft: ['🧶', 'Craft date this weekend?', ['#ff8c00', '#b0207a']], hug: ['🤗', 'Hug incoming', ['#ff7ac8', '#7a3fd1']] };
const POM_ITEMS = [
  ['c-chime', '🎐', 'Glass wind chime', 'charm'], ['c-lantern', '🏮', 'Paper lantern', 'charm'], ['c-carp', '🎏', 'Koinobori streamer', 'charm'], ['c-card', '🎴', 'Hanafuda card', 'charm'], ['c-kite', '🪁', 'Little kite', 'charm'], ['c-dolls', '🎎', 'Hina dolls', 'charm'],
  ['s-sakura', '🌸', 'Sakura seed', 'seed'], ['s-asagao', '🌺', 'Morning-glory seed', 'seed'], ['s-kiku', '🌼', 'Chrysanthemum seed', 'seed'], ['s-lotus', '🪷', 'Lotus seed', 'seed'], ['s-bamboo', '🎋', 'Tanabata bamboo twig', 'seed'], ['s-ume', '💮', 'Plum-blossom cutting', 'seed'],
  ['n-cat', '🐱', 'Lucky-cat figurine', 'nook'], ['n-moon', '🌙', 'Moon night light', 'nook'], ['n-book', '📖', 'Pocket picture book', 'nook'], ['n-zabuton', '🛋️', 'Zabuton cushion', 'nook'], ['n-bonsai', '🌳', 'Tiny bonsai', 'nook'], ['n-fuji', '🗻', 'Mount Fuji print', 'nook'], ['n-candle', '🕯️', 'Paper-lantern candle', 'nook'], ['n-shell', '🐚', 'Shell from the beach', 'nook'], ['n-brush', '🖌️', 'Calligraphy brush', 'nook'], ['n-bell', '🔔', 'Tiny temple bell', 'nook'], ['n-crane', '🦢', 'Paper crane', 'nook'], ['n-tanuki', '🦝', 'Tanuki figurine', 'nook'],
  ['r-ribbon', '🎀', 'Rainbow ribbon', 'rare'], ['r-star', '⭐', 'Fallen star', 'rare'], ['r-rainbow', '🌈', 'Bottled rainbow', 'rare'], ['r-marble', '🔮', 'Dream marble', 'rare'], ['r-trophy', '🏆', 'Finished-project trophy', 'rare'],
  ['w-snow', '❄️', 'Snowflake that never melts', 'season'], ['w-rabbit', '🐇', 'Snow rabbit', 'season'], ['sp-chick', '🐣', 'Spring chick', 'season'], ['su-firework', '🎆', 'Summer firework', 'season'], ['au-leaf', '🍁', 'Red maple leaf', 'season'], ['au-acorn', '🌰', 'Shiny acorn', 'season'],
];
const POM_ITEM = Object.fromEntries(POM_ITEMS.map(i => [i[0], i]));
const POM_STORIES = {
  craft: ['{n} watched you make things today and tried origami for the first time. The paper bird flew off and came back with {i}.', '{n} visited the little market under the bridge and traded a song for {i}.', 'Inspired by your making, {n} folded a tiny paper hat for a snail, who gave {i} in thanks.'],
  move: ['{n} rolled down the big hill by the meadow, twice (onigiri are very good at rolling), and found {i} at the bottom.', '{n} went for a long night walk along the canal and spotted {i} in the reeds.', '{n} raced a hedgehog to the old oak. Nobody won, but {n} found {i}.'],
  brave: ['{n} heard how you paused today and felt brave too. It climbed the tallest bookshelf and found {i}.', 'Being kind to yourself is the bravest thing, {n} says. It crossed the wobbly rope bridge and found {i}.'],
  calm: ['{n} lay in the grass and counted stars until one fell softly nearby: {i}.', '{n} sat by the koi pond listening to the frogs and found {i} on the shore.', '{n} watched the moon with a sleepy moth and was given {i}.'],
  golden: ['{n} followed the golden thread you spun today, all the way to the end of the rainbow, and found {i}.', 'Your golden thread lit up the night sky. {n} climbed it like a ladder and brought back {i}.'],
  any: ['{n} wandered through the bamboo forest and came back with {i}.', '{n} helped a lost ladybug find home and was thanked with {i}.', '{n} explored the attic of an old cottage and found {i}.', '{n} followed a trail of fireflies and found {i} at the end.'],
};
const pomOn = () => state.settings.companion !== false;
const POM_DEFAULT_NAME = 'Oni-chan';
const pomName = () => (state.companion && state.companion.name) || POM_DEFAULT_NAME;
function dayGlow(k) {
  const d = state.days[k] || {}, e = cbDay(k), t = { meals: eatsOf(d).length, checkins: (d.checkins || []).length, pauses: (d.pauses || []).length, resets: (d.resets || []).length, moves: (d.moves || []).length + (d.ch || []).length, sleep: d.sleep ? 1 : 0, crafted: e && (e.projects || []).length ? 1 : 0, finished: cb && Array.isArray(cb.projects) ? Math.min(2, cb.projects.filter(p => p.status === 'done' && p.endDate === k).length) : 0 };
  const g = Math.min(3, t.meals) + Math.min(2, t.checkins) + 2 * Math.min(2, t.pauses + t.resets) + Math.min(2, t.moves) + t.sleep + 2 * t.crafted + 3 * t.finished;
  return { g: d.enough ? Math.max(g, 6) : g, t };
}
const GLOW_FULL = 6, GLOW_ADV = 2;
const seeded = (k, salt) => hash01(k, salt);
function pomSeason(dt) { const m = dt.getMonth(); return m === 11 || m < 2 ? ['w-snow', 'w-rabbit'] : m < 5 ? ['sp-chick'] : m < 8 ? ['su-firework'] : ['au-leaf', 'au-acorn']; }
function pomAdventure(k) {
  const { g, t } = dayGlow(k); if (g < GLOW_ADV) return null;
  const finished = cb && Array.isArray(cb.projects) && cb.projects.some(p => p.status === 'done' && p.endDate === k);
  let theme = finished || t.crafted ? 'craft' : t.pauses + t.resets ? 'brave' : t.moves ? 'move' : t.checkins ? 'calm' : 'any';
  const have = new Set(state.companion.found.map(f => f.id));
  let pool = POM_ITEMS.filter(i => !have.has(i[0]) && (i[3] === 'charm' || i[3] === 'seed' || i[3] === 'nook' || (i[3] === 'season' && pomSeason(parseKey(k)).includes(i[0])) || (i[3] === 'rare' && g >= GLOW_FULL && i[0] !== 'r-trophy')));
  let item = finished && !have.has('r-trophy') ? 'r-trophy' : null;
  if (!item && pool.length) { const pref = theme === 'craft' ? pool.filter(i => i[3] === 'charm' || i[3] === 'nook') : theme === 'move' ? pool.filter(i => i[3] === 'seed') : pool; const ps = pref.length ? pref : pool; item = ps[Math.floor(seeded(k, 3) * ps.length)][0]; }
  if (goldenDay(k)) { const rare = POM_ITEMS.filter(i => i[3] === 'rare' && i[0] !== 'r-trophy' && !have.has(i[0])); if (rare.length && !finished) { item = rare[Math.floor(seeded(k, 9) * rare.length)][0]; theme = 'golden'; } }
  const st = POM_STORIES[theme], text = st[Math.floor(seeded(k, 5) * st.length)];
  return { k, theme, item, text };
}
// Runs when the app opens: every finished day since the last check may hold an adventure.
function visitStory(k) {
  const V = state.visitor, n = pomName(), v = V.n, i = Math.floor(hash01(k, 41) * 4);
  return [`${v} came to visit! ${n} and ${v} sat on the hill and counted rainbows until the stars came out.`, `${v} knocked on the nook door with a paper kite. ${n} and ${v} flew it together until the wind fell asleep.`, `${n} showed ${v} every treasure in the nook. ${v} said the bottled rainbow was the best thing ever.`, `${v} and ${n} rolled down the hill side by side, giggling, and fell asleep in the soft grass.`][i];
}
function pomCatchUp() {
  if (!pomOn()) return;
  const C = state.companion, tk = keyOf(today());
  let from = C.last ? keyOf(addDays(parseKey(C.last), 1)) : keyOf(addDays(today(), -1));
  if (from < keyOf(addDays(today(), -7))) from = keyOf(addDays(today(), -7));
  let changed = false;
  for (let dt = parseKey(from); keyOf(dt) < tk; dt = addDays(dt, 1)) {
    const k = keyOf(dt), a = pomAdventure(k);
    if (a) { C.stories.push({ k, theme: a.theme, item: a.item, text: a.text, seen: false }); if (a.item) C.found.push({ id: a.item, k }); }
    const V = state.visitor; if (V && V.k === k && !V.told) { V.told = true; C.stories.push({ k, theme: 'visit', item: null, text: visitStory(k), seen: false }); }
    C.last = k; changed = true;
  }
  if (C.stories.length > 60) C.stories = C.stories.slice(-60);
  if (changed) save();
}
// A visiting companion uses the same body with its partner's colours (see couple.html).
const VISITOR_PALS = { ocean: ['#2f6fd6', '#5bcefa', '#2fbfa8', '#1d4e89'], forest: ['#2aa84a', '#9cd67a', '#6b8e23', '#c4a35a'], sunset: ['#ff8c00', '#ff5c8a', '#ffd400', '#e40303'], berry: ['#a24bd1', '#ff5c9a', '#7a3fd1', '#f5a9b8'], night: ['#24408e', '#732982', '#5b3fc4', '#a6c8ff'], earth: ['#8a5a2b', '#c47a3c', '#e0a560', '#613915'] };
// Colour options: rice and nori are picked separately in Settings.
const ONI_SPRINKLES = ['#e40303', '#ff8c00', '#ffd400', '#00a83a', '#3a6bff', '#a24bd1', '#5bcefa', '#f5a9b8'];
const ONI_RICE = { white: ['#fffdf7', '#e9dfcf', 'White rice'], sakura: ['#ffe3ec', '#f2b9c9', 'Sakura pink'], matcha: ['#e6f3d4', '#b9d69b', 'Matcha green'], lesbian: ['#fffdf7', '#e9dfcf', 'Lesbian sprinkles', ['#d52d00', '#ff9a56', '#d362a4', '#a30262']], yukari: ['#eee0f8', '#c9addf', 'Purple yukari'], rainbow: ['#fffdf7', '#e9dfcf', 'Rainbow sprinkles', ONI_SPRINKLES], nonbinary: ['#fffdf7', '#e9dfcf', 'Non-binary sprinkles', ['#fcf434', '#9c59d1', '#2c2c2c']] };
const ONI_NORI = { classic: ['#2e4a3b', 'Classic nori'], black: ['#1e1e24', 'Midnight'], lilac: ['#9a83d4', 'Lilac'], pink: ['#e68cb2', 'Pink'], gold: ['#cf9d32', 'Gold'],
  // Flag bands: the nori is drawn as the flag's stripes, top to bottom.
  lesbian: ['#d52d00', 'Lesbian flag', ['#d52d00', '#ff9a56', '#ffffff', '#d362a4', '#a30262']], nonbinary: ['#fcf434', 'Non-binary flag', ['#fcf434', '#ffffff', '#9c59d1', '#2c2c2c']],
  rainbow: ['#e40303', 'Rainbow flag', ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982']], trans: ['#5bcefa', 'Trans flag', ['#5bcefa', '#f5a9b8', '#ffffff', '#f5a9b8', '#5bcefa']] };
const ONI_BODY = 'M50 12C57 12 61 16 65 23L85 60C92 73 86 88 70 88L30 88C14 88 8 73 15 60L35 23C39 16 43 12 50 12Z';
function oniLook() { const o = (state && state.settings && state.settings.oni) || {}; return { rice: ONI_RICE[o.rice] ? o.rice : 'white', nori: ONI_NORI[o.nori] ? o.nori : 'classic' }; }
function pomSvg(size, mood, opt = {}) {
  const gear = opt.guest ? { back: '', body: '', front: '' } : pomGear(state.settings.companion !== false ? pomLevel().i : 0);
  // A round-cornered onigiri with a nori band and a face. A guest uses its partner's colours (opt.cols).
  // A guest is drawn from a gift-format look (opt.gl): body, trim, stripes and dots.
  const gl = opt.guest ? opt.gl || {} : null, look = opt.look || oniLook();
  const rice = gl ? [gl.body || '#fffdf7', gl.body ? mixHex(gl.body, '#5a4a3a', .2) : '#e9dfcf'] : ONI_RICE[look.rice];
  const nori = gl ? gl.trim || (gl.stripes && gl.stripes[0]) || '#2e4a3b' : ONI_NORI[look.nori][0], stripes = gl ? gl.stripes || null : ONI_NORI[look.nori][2];
  const dots = gl ? gl.dots || null : rice[3] || null;
  const uid2 = size + (gl ? 'g' + lookId(gl) : look.rice + look.nori);
  const spots = [[38, 34, 20], [56, 28, -30], [62, 40, 40], [44, 44, -15], [30, 52, 25], [70, 52, -35], [50, 22, 10], [26, 64, -20], [74, 66, 30]];
  const sprinkles = dots ? spots.map(([x, y, r], i) => `<rect x="${x - 2.4}" y="${y - 1}" width="4.8" height="2" rx="1" fill="${dots[i % dots.length]}" transform="rotate(${r} ${x} ${y})"/>`).join('') : '';
  const grains = '<path d="M41 30q2 -1.5 4 0M58 36q2 -1.5 4 0M33 46q2 -1.5 4 0M66 44q2 -1.5 4 0M47 40q2 -1.5 4 0" fill="none" stroke="' + rice[1] + '" stroke-width="1.3" stroke-linecap="round"/>';
  const eyes = mood === 'sleep' ? '<path d="M37 52q4 4 8 0M55 52q4 4 8 0" fill="none" stroke="#2a2224" stroke-width="2.6" stroke-linecap="round"/>'
    : mood === 'joy' ? '<path d="M37 53q4 -5 8 0M55 53q4 -5 8 0" fill="none" stroke="#2a2224" stroke-width="2.8" stroke-linecap="round"/>'
    : '<circle cx="41" cy="52" r="3.6" fill="#2a2224"/><circle cx="59" cy="52" r="3.6" fill="#2a2224"/><circle cx="42.3" cy="50.6" r="1.2" fill="#fff"/><circle cx="60.3" cy="50.6" r="1.2" fill="#fff"/>';
  return `<svg class="pom-svg ${mood || ''}" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
    <defs><clipPath id="oc${uid2}"><path d="${ONI_BODY}"/></clipPath><radialGradient id="og${uid2}" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="${rice[0]}"/><stop offset="1" stop-color="${rice[1]}"/></radialGradient></defs>
    <ellipse cx="50" cy="93" rx="30" ry="4" fill="#000" opacity=".08"/>
    ${gear.back}<path d="${ONI_BODY}" fill="url(#og${uid2})"/>
    <g clip-path="url(#oc${uid2})">${grains}${sprinkles}${stripes ? stripes.map((c, i) => `<rect x="35" y="${(66 + i * 22 / stripes.length).toFixed(2)}" width="30" height="${(22 / stripes.length + .3).toFixed(2)}" fill="${c}"/>`).join('') : `<rect x="35" y="66" width="30" height="30" rx="3" fill="${nori}"/>`}<path d="M39 70v16M61 70v16" stroke="#fff" stroke-opacity=".12" stroke-width="1.5"/>${gear.body}</g>
    <path d="${ONI_BODY}" fill="none" stroke="${rice[1]}" stroke-width="1.6"/>
    ${eyes}<ellipse cx="33" cy="59" rx="4.5" ry="2.6" fill="#ff8fb1" opacity=".6"/><ellipse cx="67" cy="59" rx="4.5" ry="2.6" fill="#ff8fb1" opacity=".6"/>
    <path d="M46 59q4 3.5 8 0" fill="none" stroke="#2a2224" stroke-width="2.2" stroke-linecap="round"/>
    ${gear.front}${mood === 'sleep' ? '<text x="78" y="26" font-size="12" font-weight="700" fill="#7a3fd1">z</text><text x="86" y="16" font-size="9" font-weight="700" fill="#7a3fd1">z</text>' : ''}
  </svg>`;
}
let pomLastGlow = null;
function pomStorySheet() {
  const C = state.companion, s = C.stories.find(x => !x.seen) || C.stories[C.stories.length - 1];
  if (!s) return ['Stories', '<p class="muted">No adventures yet.</p>', ''];
  const it = s.item && POM_ITEM[s.item], n = pomName();
  const text = s.text.replace(/\{n\}/g, n).replace('{i}', it ? `${it[1]} ${it[2].toLowerCase()}` : 'a lovely memory');
  const left = C.stories.filter(x => !x.seen && x !== s).length;
  return [`🌙 ${esc(dfmt(parseKey(s.k), { weekday: 'long' }))} night`, `<div class="pom-story"><div class="pom-stage">${pomSvg(110, 'joy')}${it ? `<div class="pom-find">${it[1]}</div>` : ''}</div>
    <p class="pom-tale">${esc(text)}</p>${it ? `<p class="pom-got">New for the nook: <b>${esc(it[2])}</b>${it[3] === 'seed' ? ' · it will bloom in your year garden' : ''}</p>` : ''}</div>`,
    `<button class="btn primary block" data-act="pom-seen" data-k="${s.k}">${left ? `Next story (${left} more)` : 'Lovely'}</button>`];
}
function pomNookSheet() {
  const C = state.companion, n = esc(pomName()), have = new Map(C.found.map(f => [f.id, f.k]));
  const placed = C.placed.filter(id => have.has(id));
  const groups = [['nook', 'Cozy things'], ['charm', 'Lucky charms'], ['seed', 'Seeds (bloom in your garden)'], ['season', 'Seasonal'], ['rare', 'Rare finds']];
  // Only what has been found is shown; each group says how many are still out there.
  const nFound = POM_ITEMS.filter(i => have.has(i[0])).length;
  const body = `<div class="pom-map" id="pom-map"></div>${gameNookHtml()}<div class="pom-room">${pomSvg(96, '')}<div class="pom-shelf">${placed.length ? placed.map(id => `<span>${POM_ITEM[id][1]}</span>`).join('') : '<small class="muted">Tap a find below to put it in the nook</small>'}</div></div>
    <h3 class="pom-h">🎁 Finds <small>${nFound} of ${POM_ITEMS.length} found</small></h3>
    ${groups.map(([g, l]) => { const its = POM_ITEMS.filter(i => i[3] === g), got = its.filter(i => have.has(i[0])); return `<details class="pom-grp" ${ui.pomGrp === g || (got.length && !ui.pomGrp && g === groups.find(([x]) => POM_ITEMS.some(i => i[3] === x && have.has(i[0])))?.[0]) ? 'open' : ''}><summary>${l} <small>${got.length}/${its.length}</small></summary>${got.length ? `<div class="pom-grid">${got.map(i => `<button class="pom-item ${placed.includes(i[0]) ? 'on' : ''}" data-act="pom-place" data-v="${i[0]}" title="${esc(i[2])}"><span>${i[1]}</span><small>${esc(i[2])}</small></button>`).join('')}</div>` : ''}${got.length < its.length ? `<p class="hint pom-left">${its.length - got.length} more still out there</p>` : ''}</details>`; }).join('')}
    <p class="hint">${n} finds things on nights after a day with a little glow. There's no streak to keep: a quiet day is just a rest day.</p>`;
  return [`🏡 ${n}'s nook`, body, ''];
}

function normalize(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !raw.settings) throw new Error('This file is not a Rhythm backup.');
  const out = defaultState(), s = raw.settings || {}, S = out.settings;
  S.meals = DEFAULT_MEALS.map(def => {
    const m = (Array.isArray(s.meals) ? s.meals : []).find(x => x && x.id === def.id) || {};
    return { ...def, name: str(m.name, 40) || def.name, time: isHM(m.time) ? m.time : def.time, on: typeof m.on === 'boolean' ? m.on : def.on };
  });
  S.detail = ['full', 'light', 'tick'].includes(s.detail) ? s.detail : 'full';
  S.showCalories = s.showCalories === true;
  S.gapHours = clampInt(s.gapHours, 2, 8) || 4;
  S.windDown = { on: !(s.windDown && s.windDown.on === false), bed: s.windDown && isHM(s.windDown.bed) ? s.windDown.bed : '23:00', wake: s.windDown && isHM(s.windDown.wake) ? s.windDown.wake : '07:00', win: s.windDown && [30, 45, 60, 90].includes(+s.windDown.win) ? +s.windDown.win : 60 };
  S.share = { on: !(s.share && s.share.on === false), time: s.share && isHM(s.share.time) ? s.share.time : '21:00', food: !!(s.share && s.share.food === true) };
  S.move = { sportMin: clampInt(s.move && s.move.sportMin, 0, 14) ?? 2, sportGoal: clampInt(s.move && s.move.sportGoal, 0, 14) ?? 3, walkMins: clampInt(s.move && s.move.walkMins, 5, 300) || 30 };
  if (S.move.sportGoal < S.move.sportMin) S.move.sportGoal = S.move.sportMin;
  if (Array.isArray(s.challenges)) S.challenges = normIds(s.challenges, CHALLENGES.map(c => c.id)).slice(0, 3);
  if (Array.isArray(s.alts)) S.alts = s.alts.map(a => str(a, 80)).filter(Boolean).slice(0, 20);
  const rl = (v, def) => Array.isArray(v) ? [...new Set(v.map(a => str(a, 80)).filter(Boolean))].slice(0, 15) : [...def];
  S.routine = { morn: rl(s.routine && s.routine.morn, MORN), wind: rl(s.routine && s.routine.wind, WIND) };
  S.themeChosen = s.themeChosen === true;
  S.theme = S.themeChosen && ['system', 'light', 'dark'].includes(s.theme) ? s.theme : 'light';
  S.look = s.look === 'studio' ? 'studio' : 'pride';
  S.companion = s.companion !== false;
  S.body = s.body !== false;
  { const o = s.oni || {}; S.oni = { rice: ONI_RICE[o.rice] ? o.rice : 'white', nori: ONI_NORI[o.nori] ? o.nori : 'classic' }; }
  S.cycle = s.cycle === true; // off by default
  { const n = giftCut(s.giftName, 24); if (n) S.giftName = n; } // how gifts are signed
  { const p = s.parts || {}; S.parts = {}; for (const k of ['craft', 'challenges', 'bingo', 'story']) if (p[k] === false) S.parts[k] = false; if (Array.isArray(p.chSaved)) S.parts.chSaved = normIds(p.chSaved, CHALLENGES.map(c => c.id)).slice(0, 3); }
  if (s.story && Number.isFinite(+s.story.ep)) S.story = { ep: Math.max(0, Math.min(200, Math.floor(+s.story.ep))), readOn: /^\d{4}-\d{2}-\d{2}$/.test(s.story.readOn) ? s.story.readOn : null };
  S.weather = s.weather && Number.isFinite(+s.weather.lat) && Number.isFinite(+s.weather.lon) ? { name: str(s.weather.name, 60) || 'My town', country: str(s.weather.country, 4), lat: Math.round(+s.weather.lat * 10) / 10, lon: Math.round(+s.weather.lon * 10) / 10, here: !!s.weather.here } : null;
  S.share.reply = !(s.share && s.share.reply === false);
  S.lastExport = typeof s.lastExport === 'string' ? s.lastExport : null;
  S.introSeen = s.introSeen === true;
  S.importOffer = s.importOffer === 'dismissed' ? 'dismissed' : null;
  for (const d of (Array.isArray(raw.dishes) ? raw.dishes : []).slice(0, 3000)) {
    const name = str(d && d.name, 120);
    if (!name) continue;
    out.dishes.push({ id: str(d.id, 40) || uid(), name, kcal: clampInt(d.kcal, 0, 20000), slots: normIds(d.slots, SLOT_IDS), ...(d.fav === true ? { fav: true } : {}), ...(str(d.p, 40) ? { p: str(d.p, 40) } : {}), ...(recipeClean(d.rec) ? { rec: recipeClean(d.rec) } : {}) });
  }
  const days = raw.days && typeof raw.days === 'object' ? raw.days : {};
  for (const k of Object.keys(days)) {
    if (!isKey(k) || !days[k] || typeof days[k] !== 'object') continue;
    const dd = days[k], o = {};
    if (dd.sleep && typeof dd.sleep === 'object') {
      const h = Number(dd.sleep.h);
      if (Number.isFinite(h) && h >= 0 && h <= 16) { o.sleep = { h: Math.round(h * 2) / 2 }; if (isHM(dd.sleep.bed) && isHM(dd.sleep.up)) { o.sleep.bed = dd.sleep.bed; o.sleep.up = dd.sleep.up; const wk = clampInt(dd.sleep.wk, 1, 3), aw = clampInt(dd.sleep.aw, 0, 600); if (wk) { o.sleep.wk = wk; o.sleep.aw = aw || 0; } } }
    }
    const meals = {};
    for (const slot of SLOT_IDS) { const e = dd.meals && normEat(dd.meals[slot]); if (e) meals[slot] = e; }
    if (Object.keys(meals).length) o.meals = meals;
    const extra = (Array.isArray(dd.extra) ? dd.extra : []).map(normEat).filter(Boolean); if (extra.length) o.extra = extra;
    const pauses = (Array.isArray(dd.pauses) ? dd.pauses : []).map(normPause).filter(Boolean); if (pauses.length) o.pauses = pauses;
    const resets = (Array.isArray(dd.resets) ? dd.resets : []).map(normReset).filter(Boolean); if (resets.length) o.resets = resets;
    const rdone = v => Array.isArray(v) ? [...new Set(v.map(x => str(x, 80)).filter(Boolean))].slice(0, 20) : [];
    const wind = rdone(dd.wind); if (wind.length) o.wind = wind;
    const morn = rdone(dd.morn); if (morn.length) o.morn = morn;
    if (isHM(dd.shared)) o.shared = dd.shared;
    const cp = normIds(dd.craftPhotos, null); if (Array.isArray(dd.craftPhotos)) { const ids = dd.craftPhotos.filter(x => typeof x === 'string' && /^[\w-]{4,60}$/.test(x)).slice(0, 12); if (ids.length) o.craftPhotos = ids; }
    if (dd.craftDone === true) o.craftDone = true;
    if (dd.enough === true) o.enough = true;
    { const pr = clampInt(dd.period, 0, 3); if (pr != null) o.period = pr; }
    if (dd.gp && typeof dd.gp === 'object') { const g = dd.gp, q = {}; if (isHM(g.wake)) q.wake = g.wake; const dz = clampInt(g.dizzy, 0, 3); if (dz != null) q.dizzy = dz; const fa = clampInt(g.fogAM, 1, 5), fp = clampInt(g.fogPM, 1, 5); if (fa) q.fogAM = fa; if (fp) q.fogPM = fp; const pl = clampInt(g.pl, 30, 220), ps = clampInt(g.ps, 30, 220); if (pl) q.pl = pl; if (ps) q.ps = ps; const n = str(g.note, 300); if (n) q.note = n; if (Object.keys(q).length) o.gp = q; }
    const checkins = (Array.isArray(dd.checkins) ? dd.checkins : []).map(normCheckin).filter(Boolean); if (checkins.length) o.checkins = checkins;
    const moves = (Array.isArray(dd.moves) ? dd.moves : []).map(normMove).filter(Boolean); if (moves.length) o.moves = moves;
    const ch = normIds(dd.ch, CHALLENGES.map(c => c.id)); if (ch.length) o.ch = ch;
    const off = normIds(dd.trioOff, ['checkin', 'sleep', 'meals3', 'move', 'craft', 'share']); if (off.length) o.trioOff = off;
    if (dd.shareNote && typeof dd.shareNote === 'object') { const how = str(dd.shareNote.how, 300), help = str(dd.shareNote.help, 300); if (how || help) o.shareNote = { how, help }; }
    if (Object.keys(o).length) out.days[k] = o;
  }
  const weeks = raw.weeks && typeof raw.weeks === 'object' ? raw.weeks : {};
  for (const k of Object.keys(weeks)) {
    if (!isKey(k) || !weeks[k]) continue;
    const helped = str(weeks[k].helped, 1000), tryNext = str(weeks[k].tryNext, 1000);
    if (helped || tryNext) out.weeks[k] = { helped, tryNext };
  }
  if (raw.bingo && typeof raw.bingo === 'object') for (const m of Object.keys(raw.bingo)) {
    if (!/^\d{4}-\d{2}$/.test(m) || !raw.bingo[m]) continue;
    const done = {}; for (const [i, k] of Object.entries(raw.bingo[m])) if (/^[0-8]$/.test(i) && isKey(k)) done[i] = k;
    if (Object.keys(done).length) out.bingo[m] = done;
  }
  out.weights = (Array.isArray(raw.weights) ? raw.weights : []).filter(w => w && isKey(w.d) && Number.isFinite(Number(w.kg)) && w.kg > 20 && w.kg < 400).map(w => ({ d: w.d, kg: Math.round(Number(w.kg) * 10) / 10 })).slice(-2000);
  { const c = raw.companion && typeof raw.companion === 'object' ? raw.companion : {};
    out.companion = { name: str(c.name, 24) || POM_DEFAULT_NAME, last: isKey(c.last) ? c.last : null,
      found: (Array.isArray(c.found) ? c.found : []).filter(f => f && POM_ITEM[f.id] && isKey(f.k)).map(f => ({ id: f.id, k: f.k })).slice(0, 200),
      placed: (Array.isArray(c.placed) ? c.placed : []).filter(id => POM_ITEM[id]).slice(0, 8),
      stories: (Array.isArray(c.stories) ? c.stories : []).filter(x => x && isKey(x.k) && typeof x.text === 'string').map(x => ({ k: x.k, theme: str(x.theme, 10), item: POM_ITEM[x.item] ? x.item : null, text: str(x.text, 300), seen: !!x.seen })).slice(-60) }; }
  out.wx = {}; if (raw.wx && typeof raw.wx === 'object') for (const [k, w] of Object.entries(raw.wx)) if (isKey(k) && w && Number.isFinite(+w.c)) out.wx[k] = { c: +w.c | 0, t: Math.round(+w.t || 0), s: Math.max(0, +w.s || 0), p: Math.max(0, +w.p || 0) };
  out.wxAt = Number(raw.wxAt) || 0;
  if (isKey(raw.ritual)) out.ritual = raw.ritual;
  if (isKey(raw.eveRitual)) out.eveRitual = raw.eveRitual;
  if (isKey(raw.letterSeen)) out.letterSeen = raw.letterSeen;
  if (/^\d{4}-\d{2}$/.test(raw.monthLetterSeen)) out.monthLetterSeen = raw.monthLetterSeen;
  if (Array.isArray(raw.gpQs)) out.gpQs = raw.gpQs.filter(q => q && typeof q.t === 'string').map(q => ({ id: str(q.id, 40) || uid(), t: str(q.t, 300), at: isKey(q.at) ? q.at : null })).filter(q => q.t).slice(0, 30);
  if (raw.nudge && isKey(raw.nudge.k)) out.nudge = { k: raw.nudge.k, id: str(raw.nudge.id, 40) };
  if (raw.visitor && isKey(raw.visitor.k)) {
    const V = raw.visitor, look = giftLookClean(V.look) || (VISITOR_PALS[V.p] ? { trim: VISITOR_PALS[V.p][0], dots: VISITOR_PALS[V.p] } : null);
    if (look) out.visitor = { n: giftCut(V.n, 24) || 'Friend', look, k: V.k, told: !!V.told, count: clampInt(V.count, 0, 9999) || 1 };
  }
  // Love notes from before the gift format become notes on the Gifts & notes shelf.
  const oldLove = (Array.isArray(raw.love) ? raw.love : []).filter(l => l && LOVE[l.m]).map(l => {
    const [emoji, title, colours] = LOVE[l.m], at = Number(l.at) || Date.now(), g = { fmt: 'rhythm-gift', v: 1, id: ('love-' + String(l.id || at).replace(/[^A-Za-z0-9_-]/g, '')).slice(0, 40), kind: 'note', sent: new Date(at).toISOString().replace(/\.\d+Z$/, 'Z'), card: { emoji, title, colours }, got: at, seen: !!l.seen };
    if (typeof l.t === 'string' && l.t.trim()) g.note = l.t; return g;
  });
  out.gifts = []; for (const g of [...oldLove, ...(Array.isArray(raw.gifts) ? raw.gifts : [])]) { const c = giftClean(g); if (c && !c.error && !out.gifts.some(x => x.id === c.id)) out.gifts.push(Object.assign(c, { got: Number(g.got) || 0, seen: !!g.seen })); }
  out.gifts = out.gifts.slice(-200);
  out.sharedProjects = (Array.isArray(raw.sharedProjects) ? raw.sharedProjects : []).filter(x => typeof x === 'string').slice(-200);
  if (raw.importedHwf && typeof raw.importedHwf === 'object') out.importedHwf = { at: str(raw.importedHwf.at, 40), n: clampInt(raw.importedHwf.n, 0, 1e6) || 0 };
  if (raw.imported && typeof raw.imported === 'object') out.imported = { at: str(raw.imported.at, 40), days: clampInt(raw.imported.days, 0, 1e6) || 0, meals: clampInt(raw.imported.meals, 0, 1e7) || 0 };
  return out;
}
const loadIssue = { msg: null };
function load() {
  let raw = null;
  try { raw = localStorage.getItem(STORE); }
  catch (e) { loadIssue.msg = 'Browser storage is unavailable, so nothing you enter will be saved.'; return normalize(defaultState()); }
  if (!raw) return normalize(defaultState());
  try { return normalize(JSON.parse(raw)); }
  catch (e) {
    const backupKey = `${STORE}.unreadable-${new Date().toISOString()}`;
    try { localStorage.setItem(backupKey, raw); loadIssue.msg = `Your saved data could not be read. It was kept under "${backupKey}" and the app started fresh.`; }
    catch (_) { loadIssue.msg = 'Your saved data could not be read.'; }
    return normalize(defaultState());
  }
}
function save() {
  try { localStorage.setItem(STORE, JSON.stringify(state)); return true; }
  catch (e) { toast('Not saved: browser storage is unavailable or full. Export a backup first.'); return false; }
}
let state = null; // loaded in events.js, once every file is in
const ui = { fold: {}, yarnOpen: true, lens: 'garden', year: new Date().getFullYear(), view: 'day', date: today(), weekOf: mondayOf(today()), sleepH: 7, editSleep: null, delArmed: false };
let sheet = null, timer = null;

const dayOf = (k, create) => state.days[k] || (create ? (state.days[k] = {}) : {});
const eatsOf = d => [...Object.values(d.meals || {}), ...(d.extra || [])];
const activeMeals = d => state.settings.meals.filter(m => m.on || (d.meals && d.meals[m.id])).sort((a, b) => toMin(a.time) - toMin(b.time));
// A meal you built from ingredients: how many servings it makes and what goes in (each with kcal for the amount used).
function recipeClean(r) {
  if (!r || typeof r !== 'object' || !Array.isArray(r.ing)) return null;
  const ing = r.ing.slice(0, 60).map(i => { const name = str(i && i.name, 120); if (!name) return null; const o = { name, kcal: clampInt(i.kcal, 0, 20000) }, n = Math.round(Number(i.n)); if (n > 1) o.n = Math.min(50, n); if (str(i.p, 40)) o.p = str(i.p, 40); return o; }).filter(Boolean);
  return ing.length ? { serv: Math.max(1, Math.min(20, Math.round(Number(r.serv)) || 1)), ing } : null;
}
const itemLabel = i => `${i.n > 1 ? i.n + '× ' : ''}${i.name}`;
const itemKcal = i => (i.kcal || 0) * (i.n || 1);
const kcalOf = d => eatsOf(d).reduce((a, e) => a + e.items.reduce((x, i) => x + itemKcal(i), 0), 0);
const hasData = d => !!(d && (d.sleep || eatsOf(d).length || (d.pauses || []).length || (d.resets || []).length || (d.checkins || []).length || (d.moves || []).length || (d.ch || []).length));
function lastAteMin(d) { let t = null; for (const e of eatsOf(d)) { const m = toMin(e.at); if (m != null && (t == null || m > t)) t = m; } return t; }
function cleanDay(k) { const d = state.days[k]; if (d) { for (const f of ['extra', 'pauses', 'resets', 'wind', 'morn', 'checkins', 'moves', 'ch', 'trioOff', 'craftPhotos']) if (d[f] && !d[f].length) delete d[f]; if (d.meals && !Object.keys(d.meals).length) delete d.meals; if (!Object.keys(d).length) delete state.days[k]; } }

