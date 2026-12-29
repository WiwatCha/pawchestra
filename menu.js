/* The pages around a song: the tour with its six places, the song of the day, hats, settings, setting the timing, and the end of a song.
   Loaded last: it also starts the game. */
'use strict';
const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
const OWN_WORLD = WORLDS.length;      // the page after the last place: songs opened from a file
let world = Math.min(OWN_WORLD, store.get('world', 0)), daily = { got: 0, last: '', streak: 0, ...store.get('daily', {}) }, taught = store.get('taught', Object.keys(bests).length ? ['dog', 'cat', 'pig', 'fetch'] : []);
const isOpen = i => cfg.all || i === OWN_WORLD || starTotal() >= WORLDS[i].need, hatOpen = h => cfg.all || starTotal() >= h.need;
const placeOf = i => WORLDS[i] || { id: 'own', name: 'เพลงของฉัน', look: song && song.own ? song.look : 'lantern', guests: [], say: 'เปิดเพลงที่แกะจาก Lyrichord หรือไฟล์ MIDI แล้วเล่นได้เลย' };
const songsIn = i => i === OWN_WORLD ? ownSongs() : SONGS.filter(s => s.world === i);

/* ---------- the song plays while it is being chosen ---------- */
let P = null;
function startPreview() {
  stopPreview(); if (R || !loaded || !Sound.ctx || Sound.ctx.state !== 'running' || document.hidden) return;
  Sound.newBus(); Sound.wet((COLOURS[song.look] || {}).wet || 0.16); P = { chart, t0: Sound.now() + 0.12, i: 0, from: performance.now(), list: chart.clip ? [] : bandParts(chart, song.look, { tune: 0.55 }) };
  if (chart.clip) { const mine = P; Sound.tape(chart.clip).then(() => { if (P === mine) { P.t0 = Sound.now() + 0.1; Sound.clip(P.chart.clip, P.t0); } }).catch(() => {}); }
}
function stopPreview() { if (P) { P = null; Sound.stop(0.06); } }
function feedPreview() {
  if (!P || R) return; const now = Sound.now();
  while (P.i < P.list.length && P.t0 + P.list[P.i].us / 1e6 < now + 0.35) { const x = P.list[P.i++]; Sound.asBand(() => x.f(P.t0 + x.us / 1e6)); }
  if (now > P.t0 + P.chart.endUs / 1e6 + 2) { P.i = 0; P.t0 = now + 0.1; if (P.chart.clip) return startPreview(); }
}

/* ---------- the menu ---------- */
let side = false, room = 0;             // is the panel beside the scene, and how wide or high the scene is
function measure() { const b = $('panel').getBoundingClientRect(); if (!b.width) return; side = innerWidth > innerHeight; room = side ? b.left : b.top + 14; $('menu').style.setProperty('--room', (side ? room : innerWidth) + 'px'); }
function openMenu() {
  lessonClose();
  if (R && !R.over) { R.over = true; Sound.ctx.resume(); }
  if (today) { today = null; setSong(store.get('song', 'twinkle'), store.get('diff', 1)); }
  Sound.stop(); R = null; ARC.x = null; TUNE = null; page('menu'); showWorld(false);
  const now = $('songs').querySelector('.song.on'); if (now && hasKeys) now.focus({ preventScroll: true });
}
const levels = new Map();
const levelFor = (s, d) => { const k = s.id + d + (s.own && cfg.full ? 'f' : ''); if (!levels.has(k)) levels.set(k, levelOf(s.own ? ownChart(s, d) : buildChart(s.id, d))); return levels.get(k); };
function starRow(b) { const e = el('span', 'stars'); for (let i = 1; i <= 3; i++) e.append(el('i', b && b.stars >= i ? 'on' : '', '★')); if (b && b.crown) e.append(el('i', 'crown', '♛')); e.setAttribute('role', 'img'); e.setAttribute('aria-label', b ? `${b.stars} ดาว` : 'ยังไม่เคยเล่น'); return e; }
function showWorld(preview = true) {
  const w = placeOf(world), can = isOpen(world), list = songsIn(world), total = starTotal();
  $('total').textContent = `★ ${total}`; $('total').setAttribute('aria-label', `มี ${total} ดาว`);
  $('worldName').textContent = w.name; phrases($('worldSay'), can ? w.say : `ยังไม่เปิด เก็บดาวอีก ${w.need - total} ดวง`); $('worldSay').classList.toggle('shut', !can);
  $('dots').replaceChildren(...[...WORLDS, null].map((_, i) => { const b = el('button', (i === world ? 'on ' : '') + (isOpen(i) ? '' : 'shut')); b.setAttribute('aria-label', placeOf(i).name); b.addEventListener('click', () => goWorld(i)); return b; }));
  if (can && !list.some(s => s.id === song.id) && list.length) { setSong(store.get('last-' + world, list[0].id), diff); if (preview) startPreview(); }
  if (!can) stopPreview();
  $('songs').replaceChildren(...list.map(s => {
    const b = el('button', 'song' + (can && s.id === song.id ? ' on' : '')), best = bestOf(s.id), names = el('span', 'names'), right = el('span', 'side'); b.dataset.song = s.id; b.disabled = !loaded || !can;
    names.append(el('b', '', s.name), el('span', '', s.thai)); right.append(starRow(best), el('span', 'best', best && best.score ? best.score.toLocaleString('en') : `ระดับ ${levelFor(s, diff)}`)); b.append(names, right);
    b.addEventListener('click', () => s.id === song.id && P ? go() : choose(s.id)); if (!s.own) return b;
    const row = el('div', 'ownrow'), x = el('button', 'plain del', 'ลบ'); x.setAttribute('aria-label', `ลบ ${s.name}`); x.addEventListener('click', async () => { if (x.dataset.sure) { await ownDelete(s.id); if (song.id === s.id) { stopPreview(); setSong('twinkle', diff); } showWorld(false); } else { x.dataset.sure = 1; x.textContent = 'ลบเลย?'; setTimeout(() => { delete x.dataset.sure; x.textContent = 'ลบ'; }, 2500); } }); row.append(b, x); return row;
  }));
  $('addOwn').hidden = $('howLong').hidden = world !== OWN_WORLD; [...$('howLong').children].forEach((b, i) => b.classList.toggle('on', !!i === !!cfg.full)); $('songs').classList.toggle('own', world === OWN_WORLD);
  [...$('levels').children].forEach((b, i) => { b.classList.toggle('on', i === diff); b.setAttribute('aria-pressed', i === diff); });
  $('go').disabled = !loaded || !can || !list.length; $('go').textContent = loaded ? 'เล่น' : 'กำลังโหลดเสียง';
  const d = dailyOf(), done = daily.last === d.day; $('daily').replaceChildren(el('b', '', done ? 'เล่นเพลงประจำวันแล้ว' : 'เพลงประจำวัน'), el('span', '', `${songOf(d.song).name} · ${d.say}${daily.streak > 1 ? ` · ${daily.streak} วันติด` : ''}`)); $('daily').classList.toggle('done', done); $('daily').disabled = !loaded;
  measure();
}
function goWorld(i) { world = (i + OWN_WORLD + 1) % (OWN_WORLD + 1); store.set('world', world); wake().then(() => showWorld()); }
const wake = () => Sound.ctx && Sound.ctx.state === 'running' ? Promise.resolve(true) : Sound.unlock().catch(() => false);
/* choosing a song plays it; choosing it once more, or the big button, starts the round */
function choose(id) { setSong(id, diff); store.set('song', id); store.set('last-' + world, id); showWorld(false); wake().then(() => { if (!R) startPreview(); }); }
function setDiff(d) { diff = d; store.set('diff', d); if (songsIn(world).some(s => s.id === song.id)) setSong(song.id, d); showWorld(false); if (P) P.chart = chart, startPreview(); }
function go() { if ($('go').disabled) return; if (!songsIn(world).some(s => s.id === song.id)) return; begin(); }
/* The first song of all begins at once: the first note of every animal and the first solo wait for the player (waitFor in game.js).
   A song with a new trick begins with the lesson for it, once */
function begin() {
  const guests = []; if (chart.rolls.length) guests.push('duck'); if (chart.notes.some(n => n.hop != null)) guests.push('frog'); if (chart.dark.length) guests.push('owl');
  const fresh = guests.filter(k => !knows(k)); if (fresh.length) return openLessons(fresh, true); startRound();
}

/* ---------- the song of the day: the same for everybody, with something added ---------- */
function dailyOf(date = new Date()) {
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-'), n = Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
  const s = SONGS[(n * 7 + Math.floor(n / SONGS.length)) % SONGS.length], own = WORLDS[s.world].guests;
  const twists = [['เร็วขึ้น 15%', { rate: 1.15 }], ['กบขี่ปลา', { guests: [...own, 'frog'] }, 'frog'], ['นกฮูกดับไฟ', { guests: [...own, 'owl'] }, 'owl'], ['เป็ดข้ามถนน', { guests: [...own, 'duck'] }, 'duck']].filter(t => !t[2] || (!own.includes(t[2]) && (t[2] !== 'duck' || s.ducks)));
  if (canTurn(s)) twists.push(['ทำนองเศร้า', { sad: true }]);
  const t = twists[(Math.floor(n / SONGS.length) + SONGS.indexOf(s)) % twists.length]; return { day, n, song: s.id, say: t[0], how: t[1] };
}
function playDaily() { const d = dailyOf(); wake().then(() => { today = d; setSong(d.song, 1, d.how); begin(); }); }

/* ---------- keys and touches outside a song ---------- */
function menuKey(e) {
  const on = document.body.dataset.page, button = e.target.closest && e.target.closest('button,input,summary'), tap = (e.code === 'Space' || e.code === 'Enter') && !e.repeat;
  if (on === 'title') { if (tap && !button) { e.preventDefault(); startGame(); } return; }
  if (on === 'saves') { if (e.code === 'Escape' && !e.repeat) closeSaves(); return; }
  if (on === 'tale') { if (e.repeat) return; if (e.code === 'Escape') return taleEnd(); if (e.code === 'ArrowLeft') return TALE.i && taleGo(TALE.i - 1); if (e.code === 'ArrowRight' || tap && !button) { e.preventDefault(); taleNext(); } return; }
  if (e.code === 'Escape' && !e.repeat) return on === 'menu' ? stopPreview() : on === 'picture' ? page('end') : openMenu();
  if (on === 'tune' && !button && !e.repeat && !e.metaKey && !e.ctrlKey && e.code !== 'Tab') { e.preventDefault(); return tuneTap(e.timeStamp); }
  if (on === 'menu') {
    const list = songsIn(world), i = list.findIndex(s => s.id === song.id);
    if (e.target.matches && e.target.matches('input')) return;
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { e.preventDefault(); return goWorld(world + (e.code === 'ArrowLeft' ? -1 : 1)); }
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { e.preventDefault(); if (!isOpen(world) || !list.length || !loaded) return; choose(list[(i + (e.code === 'ArrowUp' ? -1 : 1) + list.length) % list.length].id); const b = $('songs').querySelector('.song.on'); return b && b.focus({ preventScroll: true }); }
    if (/^Digit[123]$/.test(e.code) && !e.metaKey && !e.ctrlKey) return setDiff(+e.code.slice(5) - 1);
    if (tap && (!button || button.classList.contains('song'))) { e.preventDefault(); return go(); }
  }
  if (!tap || button) return;
  if (on === 'end' && performance.now() - endedAt > 500) { e.preventDefault(); return void startRound(); }
}
/* the band on the menu likes to be patted */
let spots = [], pats = {};
function menuTouch(e) {
  if (document.body.dataset.page === 'tune') { e.preventDefault(); return tuneTap(e.timeStamp); }
  if (document.body.dataset.page === 'title') return titleTouch(e); if (document.body.dataset.page === 'tale') return taleNext();
  if (document.body.dataset.page !== 'menu') return; const hit = spots.filter(s => Math.abs(e.clientX - s.x) < s.w && e.clientY < s.y && e.clientY > s.y - s.h).pop(); if (!hit) return;
  pats[hit.id] = performance.now(); wake().then(ok => { if (!ok) return; if (!Sound.bus) Sound.newBus(); const t = Sound.now(), n = [60, 64, 67, 72][Math.floor(Math.random() * 4)];
    ({ 0: () => Sound.sample('voices', 'bark', t, 0.4), 1: () => Sound.sample('voices', 'mew', t, 0.4), 2: () => Sound.note('bass', n - 24, t, 0.4, 0.6), frog: () => ['tomh', 'toml', 'snare'].forEach((x, i) => Sound.hit(x, t + i * 0.09, 0.4)), duck: () => [0, 4, 7].forEach((x, i) => Sound.note('flute', n + x, t + i * 0.09, 0.2, 0.35)), owl: () => Sound.note('str', n, t, 0.6, 0.35), bear: () => Sound.note('tuba', n - 24, t, 0.5, 0.45) })[hit.id](); });
}
let glowing = 0, thenT = 0;
function drawMenuScene() {
  if (document.body.dataset.page === 'title' || document.body.dataset.page === 'saves' && saveFrom === 'title') return drawTitle(); if (document.body.dataset.page === 'tale') return drawTale();
  const { d } = V, on = document.body.dataset.page, tune = on === 'tune', t = performance.now() / 1000, W = tune ? V.W : side ? room : V.W, H = tune || side ? V.H : room, beat = tune && TUNE ? tuneBeat() : P ? P.chart.beat(Math.max(0, (Sound.now() - P.t0) * 1e6)) : t * 1.5, live = !!P || tune, look = tune ? 'lantern' : placeOf(world).look;
  glowing += ((!tune && !isOpen(world) ? 0 : live ? 1 : 0.6) - glowing) * Math.min(1, (t - thenT) * 2.5); thenT = t; V.menu = true; V.sh = H; V.lamps = tune ? V.H * 0.24 : side ? V.H * 0.13 : 74;
  g.fillStyle = '#150a22'; g.fillRect(0, 0, V.W, V.H); drawPlace(look, glowing, 0, t, beat);
  if (!pets.complete || !pets.naturalWidth) return;
  const fit = v => Math.max(1, Math.floor(v * d) / d), patted = id => (performance.now() - (pats[id] || -1e9)) / 500, hop = id => { const u = (performance.now() - (pats[id] || -1e9)) / 420; return u < 1 && !calm.matches ? Math.sin(Math.PI * u) : 0; }; spots = [];
  if (tune) { const z = fit(Math.min(W / 90, H / 130)), foot = H * (H < 520 ? 0.5 : 0.62); g.drawImage(riserPic(1), W / 2 - 23 * z, foot - 3 * z, 46 * z, 12 * z); drawGuest(0, W / 2, foot, z, beat, 1, { note: noteAt([0, 1, 2].map(k => ({ at: Math.floor(beat) - 1 + k })), beat, 1) }); return tuneDraw(W, foot, z); }
  const z = fit(Math.min(W / 185, H * 0.74 / 97)), foot = H * 0.965, cx = W / 2, back = foot - 39 * z, gap = Math.min(46 * z, W / 4.15);
  for (let i = 0; i < 4; i++) { const id = CAST[i].id, x = cx + (i - 1.5) * gap, y = back + (i % 3 ? -5 * z : 0); g.drawImage(riserPic(live ? 1 : 0), x - 23 * z, y - 3 * z, 46 * z, 12 * z); drawGuest(i, x, y, z, live ? beat : beat + i * 1.7, 1, { act: patted(id) < 1.1 ? 'cheer' : live ? 'play' : 'watch', note: P ? noteAt(playedBy(i, P.chart), (Sound.now() - P.t0) * 1e6, P.chart.beatUs) : undefined, jump: { t: patted(id), big: 1, spin: id !== 'owl' } }); spots.push({ id, x, y, w: 20 * z, h: 44 * z }); }
  for (let k = 0; k < 3; k++) {
    const x = cx + (k - 1) * gap * 1.2, p = calm.matches ? STILL : poseOf(k, beat, null, 60), q = z * 1.25, step = live ? ((Math.floor(beat / 2 * 8 + k * 3) % 8) + 8) % 8 : 0;
    g.globalAlpha = 0.3; g.fillStyle = '#12081c'; g.beginPath(); g.ellipse(x, foot, 14 * q, 3 * q, 0, 0, 7); g.fill(); g.globalAlpha = 1;
    g.save(); g.translate(x, foot - (p.y + hop(k) * 12) * q); g.rotate(p.tilt); g.scale(1 + p.squash, 1 - p.squash); if (performance.now() - (pats[k] || -1e9) < 900) drawPet(g, 8 + k, 0, -24 * q, -43 * q, q); else drawPet(g, k * 2, step, -24 * q, -43 * q, q); g.restore(); spots.push({ id: k, x, y: foot, w: 18 * q, h: 40 * q });
  }
}

/* ---------- hats ---------- */
let dressing = 0;
function openHats(k = dressing) {
  dressing = k; page('wardrobe'); $('who').replaceChildren(...['หมา', 'แมว', 'หมู'].map((name, i) => { const b = el('button', i === k ? 'on' : ''), c = document.createElement('canvas'); c.width = 48; c.height = 52; drawPet(c.getContext('2d'), i * 2, 0, 0, 8, 1); b.append(c, el('span', '', name)); b.addEventListener('click', () => openHats(i)); return b; }));
  $('hats').replaceChildren(...HATS.map(h => { const can = hatOpen(h), b = el('button', (worn[k] === h.id ? 'on ' : '') + (can ? '' : 'shut')), c = document.createElement('canvas'); c.width = 22; c.height = 18; if (h.id) c.getContext('2d').drawImage(hatPic(h.id), 0, 0); b.append(c, el('b', '', h.name), el('span', '', can ? (worn[k] === h.id ? 'ใส่อยู่' : '') : `★ ${h.need}`)); b.disabled = !can; b.addEventListener('click', () => { worn[k] = h.id; store.set('worn', worn); pats[k] = performance.now(); openHats(k); }); return b; }));
  $('hatNext').textContent = (h => h ? `อีก ${h.need - starTotal()} ดาว ได้${h.name}` : 'ได้ครบทุกใบแล้ว')(HATS.find(h => !hatOpen(h)));
}

/* ---------- settings ---------- */
const SPEEDS = [['ช้า', 0.8], ['ปกติ', 1], ['เร็ว', 1.25], ['เร็วมาก', 1.5]];
function saveCfg() { store.set('cfg', cfg); setSong(song.id, diff); }
function openOptions() {
  page('options'); $('volBand').value = cfg.band * 100; $('volTap').value = cfg.tap * 100;
  $('speeds').replaceChildren(...SPEEDS.map(([name, v]) => { const b = el('button', cfg.speed === v ? 'on' : '', name); b.addEventListener('click', () => { cfg.speed = v; saveCfg(); openOptions(); }); return b; }));
  for (const [id, k] of [['optShake', 'shake'], ['optBuzz', 'buzz'], ['optAll', 'all']]) { $(id).checked = cfg[k]; } $('buzzRow').hidden = !navigator.vibrate;
  $('tuneNow').textContent = `ตั้งเวลาแตะ (${syncMs > 0 ? '+' : ''}${syncMs} ms)`;
}

/* ---------- setting the timing: tap along with the frog's drum ---------- */
let TUNE = null; const TUNE_MS = 600, TUNE_NEED = 12;
async function openTune() {
  stopPreview(); if (!await wake()) return problem('เปิดเสียงไม่ได้ ลองกดอีกครั้ง'); Sound.newBus();
  TUNE = { t0: Sound.now() + 0.4, i: 0, clocks: [], taps: [], done: null }; page('tune'); $('tuneAgain').hidden = $('tuneOk').hidden = true; $('tuneBack').hidden = false; phrases($('tuneSay'), 'แตะตามเสียงกลองของกบ 12 ครั้ง'); document.activeElement && document.activeElement.blur();
}
const tuneZero = () => { const s = [...TUNE.clocks].sort((a, b) => a - b); return s[s.length >> 1] || Sound.heardMs(TUNE.t0); };
const tuneBeat = () => Math.max(0, (performance.now() - tuneZero()) / TUNE_MS);
function tuneTap(ms) {
  if (!TUNE || TUNE.done) return; const off = ms - tuneZero(), k = Math.round(off / TUNE_MS); if (k < 0) return; TUNE.taps.push(off - k * TUNE_MS); TUNE.hit = performance.now(); if (TUNE.taps.length < TUNE_NEED + 2) return;
  const s = TUNE.taps.slice(2).sort((a, b) => a - b), mid = s[s.length >> 1], spread = s[Math.floor(s.length * 0.8)] - s[Math.floor(s.length * 0.2)]; TUNE.done = true; $('tuneAgain').hidden = $('tuneOk').hidden = false; $('tuneBack').hidden = true;
  if (spread > 110) return phrases($('tuneSay'), 'จังหวะยังไม่นิ่งพอ ลองใหม่อีกรอบ'); setSync(mid); phrases($('tuneSay'), Math.abs(mid) < 12 ? 'ตรงอยู่แล้ว ไม่ต้องปรับ' : `ตั้งให้แล้ว ${syncMs > 0 ? '+' : ''}${syncMs} ms`);
}
function tuneDraw(W, foot, z) {
  if (!TUNE) return; TUNE.clocks.push(Sound.heardMs(TUNE.t0)); if (TUNE.clocks.length > 61) TUNE.clocks.shift();
  while (TUNE.t0 + TUNE.i * TUNE_MS / 1000 < Sound.now() + 0.35) { const t = TUNE.t0 + TUNE.i++ * TUNE_MS / 1000; Sound.hit('tomh', t, 0.7); Sound.hit('stick', t, 0.5); }
  const n = Math.max(0, TUNE.taps.length - 2), r = Math.min(9, W / 60), fresh = Math.max(0, 1 - (performance.now() - (TUNE.hit || 0)) / 200);
  for (let i = 0; i < TUNE_NEED; i++) { g.fillStyle = i < n ? FX.GOLD : '#ffffff33'; g.beginPath(); g.arc(W / 2 + (i - (TUNE_NEED - 1) / 2) * r * 3, foot + (V.H < 520 ? 20 : 26) * z, r * (i === n - 1 ? 1 + fresh * 0.7 : 1), 0, 7); g.fill(); }
}

/* ---------- the end of a song ---------- */
function finish() {
  R.over = true; Sound.stop(0.2);
  const x = R.round.result(), v = starsOf(R.trip, x), before = starTotal(), key = song.id + ':' + diff, old = today ? null : bests[key], record = !old || x.score > old.score;
  const topToday = today && daily.topDay === today.day ? daily.top : 0; if (today) { daily.topDay = today.day; daily.top = Math.max(topToday, x.score); store.set('daily', daily); }
  if (today) { if (v.stars && daily.last !== today.day) { const y = new Date(); y.setDate(y.getDate() - 1); daily = { ...daily, got: daily.got + 1, last: today.day, streak: daily.last === dailyOf(y).day ? daily.streak + 1 : 1 }; store.set('daily', daily); } }
  else { bests[key] = { score: Math.max(x.score, old ? old.score : 0), stars: Math.max(v.stars, old ? old.stars : 0), crown: v.crown || !!(old && old.crown) }; store.set('bests', bests); }
  page('end'); endedAt = performance.now();
  const title = v.crown ? 'ไม่พลาดเลย!' : v.stars === 3 ? 'สุดยอดวงดนตรี!' : v.home ? 'ถึงบ้านแล้ว!' : x.level === RULES.GUESTS ? 'ครบวงแล้ว!' : R.trip.reach() > 0.7 ? 'อีกนิดเดียว!' : 'ลองอีกทีนะ';
  $('endTitle').textContent = title; $('endSong').textContent = `${song.name} · ${today ? 'เพลงประจำวัน' : DIFFS[diff].name}`; $('endStars').textContent = `ได้ ${v.stars} ดาวจาก 3`;
  $('endBest').textContent = today ? (!topToday ? 'คะแนนแรกของวันนี้' : x.score > topToday ? 'ดีที่สุดของวันนี้!' : 'วันนี้ดีสุด ' + topToday.toLocaleString('en')) + (daily.streak > 1 && daily.last === today.day ? ` · ${daily.streak} วันติด` : '') : !old ? 'คะแนนแรกของเพลงนี้' : record ? 'สถิติใหม่!' : 'สถิติ ' + old.score.toLocaleString('en'); $('endBest').classList.toggle('new', today ? !!topToday && x.score > topToday : record && !!old);
  $('nPerfect').textContent = x.perfect; $('nGood').textContent = x.great + x.fair; $('nMiss').textContent = x.notes - x.hit; $('nCombo').textContent = x.best; $('nFull').textContent = `${x.level}/${RULES.GUESTS}`; R.result = { ...x, ...v };
  /* what the new stars open */
  const after = starTotal(), got = need => need > before && need <= after, news = cfg.all ? [] : [...WORLDS.map((w, i) => got(w.need) && [`เปิดเมืองใหม่ ${w.name}`, () => { world = i; store.set('world', i); openMenu(); }]), ...HATS.map(h => got(h.need) && [`ได้${h.name}`, () => openHats(), h.id])].filter(Boolean);
  $('news').replaceChildren(...news.map(([text, f, hat]) => { const b = el('button'); if (hat) { const c = document.createElement('canvas'); c.width = 22; c.height = 18; c.getContext('2d').drawImage(hatPic(hat), 0, 0); b.append(c); } b.append(el('span', '', text)); b.addEventListener('click', f); return b; }));
  phrases($('tip'), news.length ? '' : tipFor(x)); $('tip').hidden = !!news.length; showSync(); showRiffs(); showNext(v.stars);
  R.result = { ...x, ...v, most: R.most || 0 }; boardOpen({ score: x.score, ...v, title, look: song.look });
}
/* one button on to something new: the next song without a star in this place, or else the first of the next place that is open */
function nextSong() {
  if (today || song.own) return null; const w = song.world, L = songsIn(w), i = L.findIndex(s => s.id === song.id), after = [...L.slice(i + 1), ...L.slice(0, i)], fresh = s => !(bestOf(s.id) && bestOf(s.id).stars);
  const here = after.find(fresh); if (here) return here; const far = WORLDS.findIndex((_, k) => k > w && isOpen(k)); if (far > 0) return songsIn(far).find(fresh) || songsIn(far)[0]; return after[0];
}
function showNext(stars) { const n = stars ? nextSong() : null; $('next').hidden = !n; $('end').classList.toggle('on', !!n); if (n) $('next').replaceChildren(el('span', '', 'เพลงต่อไป'), el('small', '', n.name)); }
function goNext() { const n = nextSong(); if (!n) return openMenu(); world = n.world; store.set('world', world); setSong(n.id, diff); store.set('song', n.id); store.set('last-' + world, n.id); if (R && R.over) { R = null; ARC.x = null; } begin(); }
/* one thing to try next, never a list */
function tipFor(x) {
  if (R.result && R.result.wrong > 9) return `แตะเกินมา ${R.result.wrong} ครั้ง รอให้โน้ตถึงเส้นก่อนค่อยแตะ`;
  if (!R.trip.home()) return `แตะโดน ${TRIP.PASS * 100}% ขึ้นไป แล้ววงจะเดินถึงบ้าน รอบนี้ ${Math.floor(R.trip.rate() * 100)}%${diff && !today ? ` ลองระดับ${DIFFS[diff - 1].name}ก่อนก็ได้` : ''}`;
  if (x.level < RULES.GUESTS) return `รอบหน้า: พอแถบทองมา แตะให้โดนจนไฟครบ ${CAST[castAt(x.level)].name}ยังรอเข้าวงอยู่`;
  if (x.flocks < x.rolls) return 'รอบหน้า: ตอนเป็ดข้ามถนน ใช้สองนิ้วสลับกันรัวช่องกลาง';
  if (x.slept < x.naps) return 'รอบหน้า: พอเห็นผ้าห่มสีม่วง ปล่อยมือจากช่องกลางสองช่อง';
  if (x.solos && x.thrown < x.solos * 4) return 'ลองดู: ตอนช่องว่าง โยนโน้ตขึ้นไปให้เยอะกว่านี้ รับคืนได้ทุกตัว คะแนนจะพุ่ง';
  if (x.dreams < x.naps) return 'ลองดู: ตอนแมวหลับ แตะช่องหมาให้ตรงมากทุกตัว หมาจะคาบโน้ตมาให้ ไฟติดล่วงหน้า';
  if (x.eaten < x.pigNotes) return 'รอบหน้า: กดช่องหมูค้างไว้จนหางของแอปเปิลหมด';
  if (x.hit < x.notes) return `เหลืออีก ${x.notes - x.hit} ตัวจะไม่พลาดเลย`;
  return diff < 2 && !today && !song.own ? `ไม่พลาดเลยสักตัว ลองระดับ${DIFFS[diff + 1].name}ดูไหม` : 'ไม่พลาดเลยสักตัว';
}
function showSync() {
  $('syncValue').textContent = `${syncMs > 0 ? '+' : ''}${syncMs} ms`;
  $('syncText').textContent = R && R.tuned ? 'เกมจูนเวลาให้ตรงมือคุณแล้ว' : 'ปรับเวลาแตะ';
}
/* a picture of this round to send to friends: the place, the band as it was, the score */
function poster() {
  const w = 400, h = 210, k = 3, c = document.createElement('canvas'), p = c.getContext('2d'), x = R.result, put = (im, a, b, z = 1) => p.drawImage(im, a, b, im.width * z, im.height * z); c.width = w * k; c.height = h * k; p.imageSmoothingEnabled = false; p.scale(k, k);
  p.drawImage(paintPlace(song.look, w, h, 'lit'), 0, 0); const l = p.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#12081ccc'); l.addColorStop(0.5, '#12081c55'); l.addColorStop(0.75, '#12081c00'); p.fillStyle = l; p.fillRect(0, 0, w, h);
  [[0, 118], [1, 282], [2, 60], [3, 340]].forEach(([i, a]) => { if (!R.on[i]) { p.globalAlpha = 0.55; put(shadowPic(CAST[i].id), a - 24, 143); p.globalAlpha = 1; } else put(guestPic(CAST[i].id, 1), a - 24, 143); });
  [0, 1, 2].forEach(i => drawPet(p, x.home ? 8 + i : i * 2, 0, 200 + (i - 1) * 48 - 30, 146, 1.25));
  const cols = ['#fffdf2', '#ffe9a0', '#ffd23f', '#ff9d2e'], white = ['#ffffff', '#ffffff', '#ffe9f0', '#ffc9da'], line = (t, px, y, c) => { const im = pixText(t, px, 380, c); put(im, Math.round(200 - im.width / 2), y); };
  line($('endTitle').textContent, 24, -6, white); line(x.score.toLocaleString('en'), 34, 48, cols); [0, 1, 2].forEach(i => put(bigStar(i < x.stars ? 1 : 0), 166 + i * 24, 35)); line(song.name, 15, 100, white);
  R.riffs.filter(r => r.notes.some(n => n.by === 'player')).slice(0, 2).forEach((r, i) => { const im = riffPic(r, 1); p.globalAlpha = 0.6; p.fillStyle = '#12081c'; p.fillRect(i ? w - im.width - 12 : 6, 52, im.width + 6, 32); p.globalAlpha = 1; put(im, i ? w - im.width - 9 : 9, 55); });
  const tag = pixText('PAWCHESTRA', 11, 120, white); put(tag, w - tag.width - 6, h - tag.height - 2); return c;
}
/* the picture is shown first: some browsers and frames neither share nor download, but a picture on the page can always be kept */
let shot = null;
async function showPicture() {
  const blob = await new Promise(ok => poster().toBlob(ok, 'image/png')); if (document.body.dataset.page !== 'end') return;
  if (shot) URL.revokeObjectURL(shot.url); shot = { url: URL.createObjectURL(blob), file: new File([blob], `pawchestra-${song.id}.png`, { type: 'image/png' }) }; $('shot').src = shot.url; page('picture'); if (hasKeys) $('keep').focus({ preventScroll: true });
}
async function sharePicture() {
  const { file, url } = shot;
  try { if (navigator.canShare && navigator.canShare({ files: [file] }) && !hasKeys) return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; }
  const a = el('a'); a.href = url; a.download = file.name; a.click();
}

/* ---------- buttons, and the start ---------- */
const PAW = window.PAW = { get R() { return R; }, get chart() { return chart; }, get song() { return song; }, get sync() { return syncMs; }, get V() { return V; }, get diff() { return diff; }, get P() { return P; }, setSong, setDiff, choose, begin, goWorld, openMenu, draw, finish, songAt, dailyOf, starTotal, cfg, poster, get LES() { return LES; }, get TALE() { return TALE; }, TTL, openTitle, openTale, taleGo, BGM, bgmParts, openSaves, gameNow, gameSet, codeOf, codeRead, openLessons, freeze: null, Sound };   // for tests and the console
const press1 = (id, f) => $(id).addEventListener('click', f);
press1('start', startGame); press1('toSaves', () => openSaves('title')); press1('toSaves2', () => openSaves('menu')); press1('savesBack', closeSaves); press1('codeCopy', copyCode); press1('codeLoad', loadCode); press1('music', () => { cfg.music = cfg.music === false; store.set('cfg', cfg); musicSays(); sfx('tap'); }); press1('toTale', openTale); press1('toTitle', openTitle); press1('taleSkip', taleEnd); press1('taleNext', taleNext); press1('taleBack', () => { sfx('back'); taleGo(TALE.i - 1); });
const musicSays = () => { const on = cfg.music !== false; $('music').classList.toggle('off', !on); $('music').setAttribute('aria-pressed', on); }; musicSays();
press1('toHow', () => openLessons(LESSONS.map(l => l.id), false)); press1('lessonNext', () => { $('lessonNext').blur(); lessonGo(LES.i + 1); }); press1('lessonOut', lessonOut); addEventListener('focus', lessonWake); document.addEventListener('visibilitychange', () => document.hidden || lessonWake()); press1('other', openMenu); press1('next', goNext); press1('riffs', playRiffs); press1('again', startRound); press1('quit', pause); press1('resume', resume); press1('leave', leave); press1('share', showPicture); press1('keep', sharePicture); press1('toEnd', () => page('end'));
press1('syncMinus', () => setSync(syncMs - 10)); press1('syncPlus', () => setSync(syncMs + 10));
press1('prevWorld', () => goWorld(world - 1)); press1('nextWorld', () => goWorld(world + 1)); press1('go', go); press1('daily', playDaily); press1('toHats', () => openHats()); press1('toOptions', openOptions); press1('tuneNow', openTune); press1('tuneAgain', openTune); press1('tuneOk', openMenu);
for (const b of document.querySelectorAll('.back')) b.addEventListener('click', openMenu);
DIFFS.forEach((d, i) => { const b = el('button', '', d.name); b.addEventListener('click', () => setDiff(i)); $('levels').append(b); });
for (const [id, k] of [['volBand', 'band'], ['volTap', 'tap']]) $(id).addEventListener('input', e => { cfg[k] = e.target.value / 100; store.set('cfg', cfg); Sound.volume[k] = cfg[k]; if (P) Sound.loud(k, cfg[k]); else wake().then(() => { if (!Sound.bus) Sound.newBus(); Sound.loud(k, cfg[k]); const f = () => k === 'band' ? Sound.note('str', 67, Sound.now(), 0.3, 0.25) : Sound.note('key', 72, Sound.now(), 0.3, 0.6); if (performance.now() - (pats.vol || 0) > 180) { pats.vol = performance.now(); k === 'band' ? Sound.asBand(f) : f(); } }); });
for (const [id, k] of [['optShake', 'shake'], ['optBuzz', 'buzz'], ['optAll', 'all']]) $(id).addEventListener('change', e => { cfg[k] = e.target.checked; store.set('cfg', cfg); });
$('file').addEventListener('change', e => { ownOpen([...e.target.files]); e.target.value = ''; }); press1('addOwn', () => $('file').click());
['ราวหนึ่งนาที', 'เต็มเพลง'].forEach((t, i) => { const b = el('button', '', t); b.addEventListener('click', () => { cfg.full = !!i; store.set('cfg', cfg); setDiff(diff); }); $('howLong').append(b); });
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); if (!R && e.dataTransfer.files.length) ownOpen([...e.dataTransfer.files]); });
for (const e of document.querySelectorAll('.keys')) e.hidden = !hasKeys;
for (const e of document.querySelectorAll('.lead')) if (e.textContent) phrases(e, e.textContent);
Object.assign(Sound.volume, { band: cfg.band, tap: cfg.tap });
diff = Math.max(0, Math.min(2, store.get('diff', 1))); resize(); setSong(store.get('song', 'twinkle'), diff); location.hash === '#songs' ? openMenu() : openTitle(); requestAnimationFrame(frame);
addEventListener('resize', () => { if (ARC.x) boardFit(); measure(); });
document.fonts && document.fonts.load('700 20px Bai', 'กA1').then(measure);
ownLoad().then(() => { if (!R && world === OWN_WORLD) showWorld(false); });
Sound.load().then(() => {
  loaded = true; if (document.body.dataset.page === 'menu') showWorld(false);
  if (Sound.failed.length) problem('โหลดเสียงจริงไม่ครบ ใช้เสียงสังเคราะห์แทนบางส่วน');
});
