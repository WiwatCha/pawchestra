/* Pawchestra: clock, input, picture and pages. The rules are in rules.js, the songs in songs.js. */
'use strict';
const $ = id => document.getElementById(id);
const canvas = $('game'), g = canvas.getContext('2d');
let song, chart, BEAT, BAR;     // what is played now: setSong()
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const hasKeys = matchMedia('(hover: hover) and (pointer: fine)').matches;
const DEBUG = location.hash === '#debug';

const LOOK_AHEAD = 2100000;   // µs a note takes from the top to the line
const LATE_INPUT = 45000;     // a tap may reach the page a little after it happened
const COLOR = ['#ffb454', '#7fd0ff', '#ff93ad'], INK = '#fff3e2';
const KEYS = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
const WORD = { perfect: 'ตรงมาก', early: 'เร็วไป', late: 'ช้าไป', good: 'ดี', miss: 'พลาด' };

/* saved on this device only */
const store = {
  get(k, d) { try { const v = localStorage.getItem('pawchestra-p1-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('pawchestra-p1-' + k, JSON.stringify(v)); } catch {} }
};
let syncMs = store.get('sync2', 0), bests = store.get('bests', {}), rounds = 0;   // bests: by song, { score, stars, crown }
let endedAt = 0;
function setSong(id) { song = songOf(id); chart = buildChart(song.id); BEAT = chart.beatUs; BAR = chart.barUs; waySong(); scenes = null; store.set('song', song.id); }
let R = null;                 // the round being played
const pets = new Image(); pets.src = 'assets/pets.png';

/* ---------- the clock: song time follows the sound, on the computer's clock ---------- */
const songAt = ms => R.paused ? R.frozen : Math.round((ms - R.zeroMs) * 1000);
const inputAt = ms => songAt(ms) - syncMs * 1000;
const audioAt = us => R.t0 + us / 1e6;

/* ---------- a round ---------- */
let starting = false;
async function startRound() {
  if (starting || (R && !R.over)) return;
  starting = true; const ready = await Sound.unlock(); starting = false;
  if (!ready) { problem('เปิดเสียงไม่ได้ ลองกดอีกครั้ง'); return; }
  problem('');
  Sound.newBus();
  const count = chart.beats === 3 ? 3 : rounds++ ? 3 : 4, t0 = Sound.now() + 0.25 + count * BEAT / 1e6;
  R = { round: createRound(chart), trip: createTrip(BEAT), catches: [null, null], t0, zeroMs: Sound.heardMs(t0), clocks: [], settleUntil: -BEAT / 2, locked: false, over: false, paused: false, frozen: 0, todo: [], held: {}, sounds: {}, echoes: new Map(),
    singing: true, taps: [], tuned: 0, words: [], fx: [], run: 0, bad: [-1e9, -1e9, -1e9, -1e9], flash: [-1e9, -1e9, -1e9, -1e9], purr: null, dream: -1e12, dreamEnd: -1e12, oops: [-1e9, -1e9, -1e9], jumps: [null, null, null], cheer: 0, woke: -1e12, story: 0 };
  wayStart(); planBand(count);
  ARC.x = null; page('hud');
  document.activeElement && document.activeElement.blur();
  showScore(); tell('');
}
function sing(n, t) {
  if (n.lane === 0) return [Sound.hit('kick', t, 0.75), n.tone && Sound.note('key', n.tone, t, 0.7, 0.7)];
  if (n.lane === 3) return [Sound.note('bass', n.tone + 12, t, 0, 0.6), Sound.note('bass', n.tone, t, 0.5, 0.35), n.tune && Sound.note('key', n.tune, t, n.len / 1e6, 0.7)];
  return [Sound.note('key', n.tone, t, 0.7, 0.7)];
}
/* the quiet band under the player: it goes on whatever is missed */
function planBand(count) {
  const plan = (us, f) => R.todo.push({ us, f });
  for (let i = 1; i <= count; i++) plan(-i * BEAT, t => Sound.hit('stick', t, 0.5));
  for (const h of chart.chords) {
    [0, h.minor ? 3 : 4, 7].forEach((iv, i) => {
      const midi = 48 + (h.root + iv) % 12;
      plan(h.at, t => { Sound.note('chord', midi, t + i * 0.012, h.len / 1e6 * 0.95, 0.17); Sound.note('pad', midi + 12, t, h.len / 1e6 - 0.05, 0.05); });
    });
    plan(h.at, t => Sound.note('bass', 36 + h.root, t, h.len / 1e6 * 0.9, 0.16));
  }
  for (const n of chart.soft) plan(n.at, t => Sound.note('key', n.tone, t, n.len / 1e6, n.tune ? 0.42 : 0.22));
  for (let us = 0; us < chart.endUs; us += BEAT / 2) plan(us, t => Sound.hit('shaker', t, us % BEAT ? 0.09 : 0.05));
  /* The player's own notes are part of the song: they sound exactly on the beat, not when the tap gets through the speakers.
     A missed note is cut off, and the melody stays silent until the next hit. */
  for (const n of R.round.state.notes) if (!n.grey) plan(n.at, t => { if (R.singing && n.state === 'open') n.voice = sing(n, t); });
  R.todo.sort((a, b) => a.us - b.us);
}
function feedBand() { const until = Sound.now() + 0.4; while (R.todo.length && audioAt(R.todo[0].us) < until) { const x = R.todo.shift(); x.f(audioAt(x.us)); } }

/* one page at a time; the road and the lanes stay behind it */
function page(name) { for (const p of ['menu', 'start', 'pause', 'end', 'hud']) $(p).hidden = p !== name && !(p === 'hud' && name === 'pause'); }
function finish() {
  R.over = true; Sound.stop();
  const x = R.round.result(), v = starsOf(R.trip, x), old = bests[song.id], record = !old || x.score > old.score;
  bests[song.id] = { score: Math.max(x.score, old ? old.score : 0), stars: Math.max(v.stars, old ? old.stars : 0), crown: v.crown || !!(old && old.crown) }; store.set('bests', bests);
  page('end'); endedAt = performance.now();
  const title = v.crown ? 'ไม่พลาดเลย!' : v.stars === 3 ? 'สุดยอดวงดนตรี!' : v.home ? 'ถึงบ้านแล้ว!' : R.trip.reach() > 0.7 ? 'อีกนิดเดียว!' : 'ลองอีกทีนะ';
  $('endTitle').textContent = title; $('endSong').textContent = song.name;
  $('endStars').textContent = `ได้ ${v.stars} ดาวจาก 3`;
  $('endBest').textContent = !old ? 'คะแนนแรกของเพลงนี้' : record ? 'สถิติใหม่!' : 'สถิติ ' + old.score.toLocaleString('en'); $('endBest').classList.toggle('new', record && !!old);
  $('nPerfect').textContent = x.perfect; $('nGood').textContent = x.great + x.fair; $('nMiss').textContent = x.notes - x.hit + v.wrong; $('nCombo').textContent = x.best;
  phrases($('tip'), tipFor(x)); showSync();
  R.result = { ...x, ...v }; boardOpen({ score: x.score, ...v, title, look: song.look });
}

/* ---------- choosing a song ---------- */
const LEVEL = ['', 'ง่าย', 'ปานกลาง', 'ท้าทาย'];
function openMenu() {
  if (R && !R.over) { R.over = true; Sound.ctx.resume(); }
  Sound.stop(); R = null; ARC.x = null; page('menu');
  $('songs').replaceChildren(...SONGS.map(s => {
    const b = document.createElement('button'), best = bests[s.id], el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
    b.className = `song ${s.look}`; b.dataset.song = s.id; b.disabled = !loaded;
    const names = el('span', 'names', ''), side = el('span', 'side', ''), stars = el('span', 'stars', ''); names.append(el('b', '', s.name), el('span', '', s.thai));
    for (let i = 1; i <= 3; i++) stars.append(el('i', best && best.stars >= i ? 'on' : '', '★')); if (best && best.crown) stars.append(el('i', 'crown', '♛'));
    stars.setAttribute('role', 'img'); stars.setAttribute('aria-label', best ? `${best.stars} ดาว` : 'ยังไม่เคยเล่น');
    side.append(best ? stars : el('span', 'level l' + s.level, LEVEL[s.level]), el('span', 'best', best ? best.score.toLocaleString('en') : '')); b.append(names, side);
    b.addEventListener('click', () => choose(s.id)); return b;
  }));
  const now = $('songs').querySelector(`[data-song="${song.id}"]`); if (now && hasKeys) now.focus({ preventScroll: true });
}
/* the first time, the rules come before the song */
function choose(id) { setSong(id); if (!store.get('taught', false)) return openHow(true); startRound(); }
let playNext = false;
function openHow(then) { playNext = then; $('play').textContent = then ? 'เริ่มเล่น' : 'เลือกเพลง'; page('start'); }
function goOn() { store.set('taught', true); if (playNext) startRound(); else openMenu(); }
function moveFocus(code) {
  const all = [...$('songs').children], i = all.indexOf(document.activeElement), cols = all.filter(b => b.offsetTop === all[0].offsetTop).length, by = { ArrowDown: cols, ArrowUp: -cols, ArrowRight: 1, ArrowLeft: -1 }[code];
  if (by) all[i < 0 ? 0 : Math.max(0, Math.min(all.length - 1, i + by))].focus();
}
/* one thing to try next, never a list */
function tipFor(x) {
  if (!R.trip.home()) return `แตะโดน ${TRIP.PASS * 100}% ขึ้นไป แล้ววงจะเดินถึงบ้าน รอบนี้ ${Math.floor(R.trip.rate() * 100)}%`;
  if (x.slept < x.naps) return 'รอบหน้า: พอเห็นผ้าห่มสีม่วง ปล่อยมือจากช่องกลางสองช่อง';
  if (x.dreams < x.naps) return 'ลองดู: ตอนแมวหลับ แตะช่องหมาให้ตรงมากทุกตัว หมาจะเอาโน้ตไปเติมให้แมวจนเป็นห้องฝัน ×3';
  if (x.eaten < x.pigNotes) return 'รอบหน้า: กดช่องหมูค้างไว้จนหางของแอปเปิลหมด';
  if (x.hit < x.notes) return `เหลืออีก ${x.notes - x.hit} ตัวจะไม่พลาดเลย`;
  return 'ไม่พลาดเลยสักตัว';
}
function showSync() {
  $('syncValue').textContent = `${syncMs > 0 ? '+' : ''}${syncMs} ms`;
  $('syncText').textContent = R && R.tuned ? 'เกมจูนเวลาให้ตรงมือคุณแล้ว' : 'ปรับเวลาแตะ';
}
/* taps that are all late (or all early) by the same amount: the game moves to the player, a part at a time */
function tune(d) {
  R.taps.push(d / 1000); const by = learnSync(R.taps, syncMs); if (!by) return;
  R.taps = []; R.tuned += by; syncMs += by; store.set('sync2', syncMs);
}
function setSync(ms) { syncMs = Math.max(-300, Math.min(400, Math.round(ms))); store.set('sync2', syncMs); showSync(); }
function leave() { if (R && !R.over) openMenu(); }
/* a pause stops the audio clock itself, so every sound already planned keeps its place in the song */
function pause() {
  if (!R || R.over) return;
  clearTimeout(R.waking);
  if (!R.paused) {
    const ms = performance.now();
    fingers.clear(); keysDown.clear();
    for (let lane = 0; lane < 4; lane++) R.held[lane] = false;
    R.round.forgive(3); events(); stopPig();
    R.frozen = songAt(ms); R.paused = true; Sound.ctx.suspend();
  }
  R.waking = 0; $('resume').textContent = 'เล่นต่อ'; page('pause');
}
function resume() {
  if (!R || !R.paused || R.waking) return;
  let n = 3; const round = R;
  const count = async () => {
    if (R !== round) return;
    if (n) { $('resume').textContent = String(n--); round.waking = setTimeout(count, 450); return; }
    if (!await Sound.unlock() || R !== round || !round.waking) { round.waking = 0; $('resume').textContent = 'เล่นต่อ'; return; }
    round.waking = 0; page('hud'); round.clocks = []; round.locked = false; round.settleUntil = round.frozen + 400000;
    round.zeroMs = Sound.heardMs(round.t0); round.paused = false;
  };
  count();
}
function problem(text) { $('problem').textContent = text; $('problem').hidden = !text; }

/* ---------- taps ---------- */
function press(lane, ms) {
  if (!R || R.over || R.paused) return;
  const us = inputAt(ms), x = R.round.press(lane, us);
  if (songAt(ms) > -BEAT) R.flash[lane] = songAt(performance.now());
  const now = Sound.now();
  if (x.kind === 'hit') {
    const n = x.note, voice = n.voice || (n.voice = sing(n, now)); R.singing = true;
    Sound.hit('stick', now, 0.2);   // the tap itself: short and soft
    if (lane === 3) { stopPig(); R.sounds.pig = voice[0]; }
    tune(x.d);
  } else if (x.kind === 'extra') Sound.hit('hat', now, 0.12);
  events();
}
function release(lane, ms) {
  if (!R || R.over || R.paused) return;
  R.round.release(lane, inputAt(ms));
  events();
}
const fingers = new Map();
canvas.addEventListener('pointerdown', e => {
  if (!R || R.over || R.paused) return;
  const lane = laneAt(e.clientX); if (lane == null) return;
  e.preventDefault(); fingers.set(e.pointerId, lane); R.held[lane] = true; press(lane, e.timeStamp);
});
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => {
  const lane = fingers.get(e.pointerId); if (lane == null) return;
  fingers.delete(e.pointerId); letGo(lane, e.timeStamp);
});
const keysDown = new Set();
addEventListener('keydown', e => {
  if (e.code === 'Escape' && !e.repeat) return !$('end').hidden || !$('start').hidden ? openMenu() : R && R.paused ? resume() : pause();
  if (!$('menu').hidden && e.code.startsWith('Arrow')) { e.preventDefault(); return moveFocus(e.code); }
  if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && !(e.target.closest && e.target.closest('button'))) {   // Space does nothing during a song
    if (!$('pause').hidden) { e.preventDefault(); return resume(); }
    if (!$('start').hidden) { e.preventDefault(); return goOn(); }
    if (!$('end').hidden && performance.now() - endedAt > 500) { e.preventDefault(); return void startRound(); }
  }
  const lane = KEYS[e.code]; if (lane == null || e.repeat || e.metaKey || e.ctrlKey || e.altKey || !R || R.over || R.paused) return;
  e.preventDefault(); keysDown.add(e.code); R.held[lane] = true; press(lane, e.timeStamp);
});
addEventListener('keyup', e => { if (keysDown.delete(e.code)) letGo(KEYS[e.code], e.timeStamp); });
/* a lane is let go only when no finger and no key is on it any more */
function letGo(lane, ms) {
  if ([...fingers.values()].includes(lane) || [...keysDown].some(k => KEYS[k] === lane)) return;
  if (R) R.held[lane] = false;
  release(lane, ms);
}
canvas.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('blur', pause);

/* ---------- what the rules say happened ---------- */
function events() {
  const now = songAt(performance.now());
  for (const e of R.round.drain()) {
    if (e.type === 'hit') {
      const lane = e.note.lane;
      const perfect = e.grade === 'perfect'; R.run = perfect ? R.run + 1 : 0;
      word(lane, perfect ? WORD.perfect : `${WORD.good} ${e.d < 0 ? WORD.early : WORD.late}`, perfect ? 'perfect' : 'good', now);
      show(perfect ? 'perfect' : 'good', lane, now);
      jump(animalOf(lane), now, e.grade === 'perfect' ? 1 : MOVES.LEAN);
      if (animalOf(lane) < 2) R.catches[animalOf(lane)] = { at: now, lane };
      R.trip.right();
    }
    if (e.type === 'miss') { R.singing = false; for (const v of e.note.voice || []) if (v) v.stop(); R.oops[animalOf(e.note.lane)] = now; slipped('miss', e.note.lane, e.note.at, now); }
    if (e.type === 'extra') slipped('extra', e.lane, e.us, now);
    if (e.type === 'fetch') {
      const f = e.fetch; f.born = now;
      if (f.grey) { Sound.note('key', f.grey.tone, audioAt(f.at), 0.7, 0.6); Sound.hit('stick', audioAt(f.at), 0.3); }
      else Sound.hit('snare', audioAt(f.at), 0.42);
    }
    if (e.type === 'back') {
      const lane = e.fetch.grey ? e.fetch.grey.lane : 0;
      word(lane, '+50 ฟรี', 'small', now, COLOR[0]); show('glint', lane, now); jump(0, now, 0.8);
    }
    if (e.type === 'asleep') { tell('แมวหลับ อย่าแตะช่องกลาง', 'cat', 2); R.purr = Sound.sample('voices', 'purr', Sound.now(), 0.35, { attack: 0.3, release: 0.3 }); }
    if (e.type === 'slept') { quiet(); tell(`แมวหลับเต็มอิ่ม โน้ตแมว ×${e.bonus}`, 'cat', 3); Sound.sample('voices', 'mew', Sound.now(), 0.3); jump(1, now, 1); }
    if (e.type === 'dream') { quiet(); R.dream = now; R.dreamEnd = (e.nap.bar + 1 + RULES.BONUS_BARS) * BAR; tell(`ห้องฝัน! โน้ตแมว ×${e.bonus}`, 'cat', 4); Sound.sample('fx', 'clean', Sound.now(), 0.4); show('party', 1, now); show('party', 2, now); }
    if (e.type === 'woken') { quiet(); R.woke = now; jump(1, now, 1); waySlip(R.trip.slip('woken', e.lane, e.us), 1, now, true); tell('แมวตื่นแล้ว รอบนี้ไม่มีโบนัส', 'cat', 3); Sound.sample('voices', 'meow', Sound.now(), 0.5); }
    if (e.type === 'eaten') { word(3, 'หมดลูก!', 'perfect', now); show('perfect', 3, now); jump(2, now, 1.1); if (!R.held[3]) stopPig(); }
    if (e.type === 'short') { word(3, 'ปล่อยเร็วไป', 'small', now, FX.BAD); R.run = 0; stopPig(); R.oops[2] = now; }
  }
  cheer(now);
  showScore();
}
/* an animal leaps from wherever it is now, so quick notes never make it snap back to the ground */
function jump(k, at, big, spin = false) {
  const old = R.jumps[k];
  if (old && old.spin && at - old.at < MOVES.JUMP * BEAT) return;   // a cheer is seen to its end
  R.jumps[k] = { at, big, spin, from: calm.matches ? 0 : pose(k, at).y };
}
/* every ten in a row all three jump and turn around together */
function cheer(now) {
  const n = Math.floor(R.round.state.combo / MOVES.CHEER_EVERY);
  if (n > R.cheer) for (let k = 0; k < 3; k++) jump(k, now, 1.25, true);
  if (n > R.cheer) { for (let i = 0; i < 4; i++) show('party', i, now); const c = $('combo'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
  R.cheer = n;
}
function quiet() { if (R.purr) R.purr.stop(); R.purr = null; }
function stopPig() { if (R.sounds.pig) R.sounds.pig.stop(); R.sounds.pig = null; }
function word(lane, text, kind, at, color = INK) { R.words = R.words.filter(w => w.lane !== lane); R.words.push({ lane, text, kind, at, color }); }
let seeds = 0, loaded = false;
function show(kind, lane, at) { R.fx.push({ kind, lane, at, seed: seeds++ % 997, step: kind === 'perfect' ? fxStep(R.run) : 0 }); }
/* a note missed and the late tap that was meant for it are one slip, and are shown once */
function slipped(kind, lane, us, now) {
  const what = R.trip.slip(kind, lane, us); R.run = 0; if (!what) return;
  waySlip(what, animalOf(lane), now); R.bad[lane] = now; word(lane, WORD.miss, 'miss', now); show('miss', lane, now);
}
/* Thai has no spaces between words: break lines only where the sentence has one */
function phrases(el, text) { el.replaceChildren(...text.split(' ').flatMap(t => { const s = document.createElement('span'); s.className = 'nb'; s.textContent = t; return [s, ' ']; })); }
/* one message at a time; a smaller one does not push out a bigger one */
function tell(text, who = '', rank = 0) {
  const now = performance.now(), el = $('story');
  if (text && now < R.story && rank < R.rank) return;
  R.story = text ? now + 2300 : 0; R.rank = rank; el.classList.toggle('on', !!text);
  if (text) { phrases(el, text); el.style.color = who === 'cat' ? '#d9ccff' : ''; }
}
function showScore() {
  const s = R.round.state, a = s.score.toLocaleString('en'), b = s.combo > 2 ? `${s.combo} ติดกัน` : '';
  if ($('score').textContent !== a) $('score').textContent = a;
  if ($('combo').textContent !== b) $('combo').textContent = b;
}

/* ---------- sizes ---------- */
let V = {};
function resize() {
  const W = innerWidth, H = innerHeight, d = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
  const w = Math.min(W, Math.max(H < 520 ? 480 : 380, Math.min(H * 0.92, 860))), wide = (W - w) / 2 >= 150;
  const top = wide ? 0 : 64, floor = H - roadOf(H), pad = Math.round(Math.max(104, Math.min(H * 0.25, 220)));
  /* the notes cross a band above the pads; its middle is the line, and there a treat's middle is exactly on the beat */
  const treatZoom = Math.max(1, Math.round(Math.min(w / 4 * 0.62, 104) / 17 * d)) / d, band = Math.round(treatZoom * 5.5 + 5), padTop = floor - pad + 8, line = padTop - band;
  V = { W, H, floor, d, w, x: (W - w) / 2, lane: w / 4, top, pad, padTop, band, line, treatZoom, wide, zoom: Math.max(1, Math.round(Math.min(pad * 0.62, w / 4 * 0.85) / 44 * d)) / d };
  document.body.classList.toggle('wide', wide);
  document.documentElement.style.setProperty('--half', w / 2 + 'px');
  document.documentElement.style.setProperty('--road', H - floor + 'px');
  scenes = null;
}
let scenes = null;
addEventListener('resize', resize);
const laneAt = x => { const i = Math.floor((x - V.x) / V.lane); return i < 0 || i > 3 ? (V.wide ? null : Math.max(0, Math.min(3, i))) : i; };
const mid = lane => V.x + (lane + 0.5) * V.lane;
const yAt = (us, now) => V.line - (us - now) / LOOK_AHEAD * (V.line - V.top);
const roll = n => { const x = Math.imul(n + 11, 2654435761) >>> 0; return ((x ^ x >>> 15) >>> 0) % 10007 / 10007; };
const clamp01 = v => Math.max(0, Math.min(1, v)), smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };

/* ---------- pictures made once ---------- */
const TREATS = [
  { colors: { a: '#fff6e0', b: '#e3c794' }, rows: ['..aa.........aa..', '.aaaa.......aaab.', '.aaaaaaaaaaaaaab.', '..aaaaaaaaaaaab..', '.aaaaaaaaaaaaaab.', '.aaab.......aabb.', '..bb.........bb..'] },
  { colors: { a: '#7fc4f2', b: '#4a90c8', c: '#e6f6ff', k: '#14233f' }, rows: ['.....aaaaa.....a.', '...aaaaaaaaa..aa.', '..aaaaaaaaaaaaaa.', '.akaaaaaaaaaaaa..', '.aaaaaaaaaaaaaaa.', '..bcccccccba..ba.', '....cccccb.....b.'] },
  { colors: { a: '#ff6b6b', b: '#c93f4c', c: '#ffd0c8', g: '#6fd06f', k: '#6b4630' }, rows: ['.....k.gg.', '.....kgg..', '..aaakaaa.', '.acaaaaaaa', '.acaaaaaaa', '.aaaaaaaab', '.aaaaaaabb', '..aaaaabb.', '...bb.bb..'] }
];
const treatPics = new Map();
function treat(kind, grey) {
  const key = kind + (grey ? 'g' : ''); if (treatPics.has(key)) return treatPics.get(key);
  const T = TREATS[kind], c = document.createElement('canvas'), p = c.getContext('2d'), at = (x, y) => { const v = (T.rows[y] || '')[x]; return v && v !== '.' ? v : ''; };
  c.width = Math.max(...T.rows.map(r => r.length)) + 2; c.height = T.rows.length + 2;
  for (let y = -1; y <= T.rows.length; y++) for (let x = -1; x < c.width - 1; x++) {
    const v = at(x, y), edge = !v && (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1));
    if (!v && !edge) continue;
    p.fillStyle = edge ? '#1a0d26' : grey ? (v === 'b' || v === 'k' ? '#77708f' : '#a7a0bd') : T.colors[v]; p.fillRect(x + 1, y + 1, 1, 1);
  }
  treatPics.set(key, c); return c;
}
const glows = new Map();
function glow(color) {
  if (glows.has(color)) return glows.get(color);
  const c = document.createElement('canvas'), p = c.getContext('2d'); c.width = c.height = 64;
  const l = p.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, color + 'cc'); l.addColorStop(0.4, color + '44'); l.addColorStop(1, color + '00');
  p.fillStyle = l; p.fillRect(0, 0, 64, 64); glows.set(color, c); return c;
}
const SCENE = {
  lantern: { sky: ['#2a1440', '#7a2e54', '#e0704a'], hills: ['#6d2a50', '#4a1c40', '#2d1230'], moon: '#ffd9a0', lamp: '#ffb454', drift: ['#ffd98a', 3, -1] },
  aurora: { sky: ['#0b1a3a', '#1d4a73', '#4f93a6'], hills: ['#6f9cb8', '#48748f', '#284a63'], moon: '#f2fbff', lamp: '#ffd98a', drift: ['#ffffff', 3, 1] },
  sakura: { sky: ['#2a1742', '#7d3f73', '#d98496'], hills: ['#7a4470', '#57305a', '#3a2145'], moon: '#ffe6ee', lamp: '#ffa3c4', drift: ['#ffc2d8', 4, 1] }
};
/* snow, petals or fireflies, beside the lanes and never over them */
function drawDrift(now) {
  if (!V.wide || calm.matches) return; const [col, size, way] = SCENE[song.look].drift; g.fillStyle = col;
  for (let i = 0; i < 26; i++) { const u = (now / 1e6 / (9 + roll(i) * 8) + roll(i + 40)) % 1, v = u < 0 ? u + 1 : u, left = i % 2, room = V.x - 12, x = roll(i + 90) * room + Math.sin(v * 9 + i) * 14, y = (way > 0 ? v : 1 - v) * V.floor; g.globalAlpha = 0.7 * Math.min(1, v * 8, (1 - v) * 8); if (x > 0 && x < room) g.fillRect(Math.round(left ? x : V.W - x), Math.round(y), size, size); }
  g.globalAlpha = 1;
}
/* the place: a village green at dusk with paper lanterns; and the same place in the cat's dream */
function paintScene(dream) {
  const c = document.createElement('canvas'), p = c.getContext('2d'), { W, H, d } = V; c.width = canvas.width; c.height = canvas.height; p.scale(d, d);
  const sky = p.createLinearGradient(0, 0, 0, H);
  (dream ? ['#1b1454', '#4a2f8c', '#a565b0'] : SCENE[song.look].sky).forEach((v, i) => sky.addColorStop(i / 2, v));
  p.fillStyle = sky; p.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { p.globalAlpha = (dream ? 0.9 : 0.45) * roll(i + 200); p.fillStyle = INK; const s = roll(i) < 0.2 ? 3 : 2; p.fillRect(roll(i * 3) * W, roll(i * 5 + 1) * H * 0.5, s, s); }
  p.globalAlpha = 1;
  if (V.wide) {
  const moon = Math.min(W, H) * 0.09, mx = V.x * 0.32, my = H * 0.56;
  p.fillStyle = dream ? '#f3e6ff' : SCENE[song.look].moon; p.beginPath(); p.arc(mx, my, moon, 0, 7); p.fill();
  }
  (dream ? ['#5b3a93', '#40277a', '#2a1a5c'] : SCENE[song.look].hills).forEach((v, k) => {
    p.fillStyle = v; p.beginPath(); p.moveTo(0, H);
    for (let x = 0; x <= W + 12; x += 12) p.lineTo(x, H * (0.6 + k * 0.1) - Math.sin(x / (190 - k * 30) + k * 2.1) * H * 0.045 - Math.sin(x / 71 + k) * H * 0.012);
    p.lineTo(W, H); p.fill();
  });
  for (let i = 0; i < Math.ceil(W / 88); i++) {   // lanterns on a string
    const x = 44 + i * 88, y = H * 0.08 + Math.sin(i * 1.9) * 9 + (i % 2) * 14, col = dream ? '#c9b2ff' : SCENE[song.look].lamp;
    if (x > V.x - 30 && x < V.x + V.w + 30) continue;   // nothing glows behind the notes
    p.strokeStyle = '#1a0d2699'; p.lineWidth = 2; p.beginPath(); p.moveTo(x, 0); p.lineTo(x, y - 14); p.stroke();
    p.drawImage(glow(col), x - 46, y - 46, 92, 92); p.fillStyle = col; p.beginPath(); p.roundRect(x - 13, y - 15, 26, 30, 9); p.fill(); p.fillStyle = '#1a0d2655'; p.fillRect(x - 13, y - 6, 26, 2); p.fillRect(x - 13, y + 4, 26, 2);
  }
  /* the lanes: dark and straight, so the notes always stand out */
  p.fillStyle = dream ? '#160e3ee6' : '#190c28e6'; p.fillRect(V.x, 0, V.w, H);
  for (let i = 0; i < 4; i++) { const l = p.createLinearGradient(0, V.line, 0, V.top), col = COLOR[animalOf(i)]; l.addColorStop(0, col + '2e'); l.addColorStop(0.5, col + '00'); p.fillStyle = l; p.fillRect(V.x + i * V.lane, V.top, V.lane, V.line - V.top); }
  for (let i = 0; i <= 4; i++) { const l = p.createLinearGradient(0, V.top, 0, V.line); l.addColorStop(0, '#ffffff00'); l.addColorStop(1, '#ffffff38'); p.fillStyle = l; p.fillRect(V.x + i * V.lane - 1, V.top, 2, V.line - V.top); }
  return c;
}

/* ---------- the picture, worked out from the song time alone ---------- */
function draw(now) {
  if (!scenes) scenes = [paintScene(false), paintScene(true)];
  const { d, W, H } = V, S = R && R.round.state;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(scenes[0], 0, 0);
  const dream = R ? Math.min(smooth((now - R.dream) / 500000), smooth((R.dreamEnd - now) / 600000)) : 0;
  if (dream > 0) { g.globalAlpha = dream; g.drawImage(scenes[1], 0, 0); g.globalAlpha = 1; }
  g.scale(d, d); g.imageSmoothingEnabled = false; drawDrift(R ? now : performance.now() * 1000); g.textAlign = 'center'; g.textBaseline = 'middle';
  drawWay(R ? now : 0);
  if (!R) { drawPads(0, null); return; }

  g.save(); g.beginPath(); g.rect(V.x, V.top, V.w, V.floor - V.top); g.clip();
  for (let us = Math.max(0, Math.ceil(now / BAR) * BAR); us < now + LOOK_AHEAD && us <= chart.endUs; us += BAR) { g.fillStyle = '#ffffff1f'; g.fillRect(V.x, yAt(us, now) - 1, V.w, 2); }
  for (const nap of S.naps) if (nap.start < now + LOOK_AHEAD && nap.end > now && nap.state !== 'woken') drawBlanket(nap, now);
  drawLine(now, S);
  g.beginPath(); g.rect(V.x, V.top, V.w, V.padTop - V.top + 14); g.save(); g.clip();   // a note that was missed sinks behind the pads
  for (const n of S.notes) if (n.at < now + LOOK_AHEAD * 1.1 && n.at + n.len > now - 400000) drawNote(n, now);
  g.restore();
  drawPads(now, S); drawFx(now); drawAnimals(now, S); drawWords(now);
  if (now < 0) drawCount(now);
  g.restore();
}
function drawBlanket(nap, now) {
  const x = V.x + V.lane + 5, w = V.lane * 2 - 10, y0 = Math.max(V.top, yAt(nap.end, now)), y1 = Math.min(V.line, yAt(nap.start, now));
  if (y1 <= y0) return;
  g.fillStyle = '#6652b8b0'; g.beginPath(); g.roundRect(x, y0, w, y1 - y0, 16); g.fill();
  g.save(); g.clip(); g.fillStyle = '#ffffff12';
  for (let i = 0; i < 9; i++) { const y = yAt(nap.start + (i + 0.5) * BAR / 9, now); g.fillRect(x, y - 5, w, 10); }
  g.restore();
}
function drawNote(n, now) {
  if (['hit', 'eaten', 'short'].includes(n.state) || (n.grey && n.at < now)) return;
  const kind = animalOf(n.lane), missed = n.state === 'missed', pic = n.filled ? treat(0) : treat(kind, n.grey || missed);
  const z = V.treatZoom, w = pic.width * z, h = pic.height * z;
  const y = n.state === 'held' ? V.line : yAt(n.at, now), x = mid(n.lane);
  if (missed) g.globalAlpha = clamp01(1 - (now - n.at) / 420000);
  if (n.hold) {
    const y0 = yAt(n.at + n.len, now), l = g.createLinearGradient(0, y0, 0, y), col = missed ? '#8c859c' : COLOR[2];
    if (y > y0) { l.addColorStop(0, col + '66'); l.addColorStop(1, col + 'dd'); g.fillStyle = l; g.beginPath(); g.roundRect(x - w * 0.2, y0, w * 0.4, y - y0, 10); g.fill(); }
  }
  if (n.state !== 'held') {
    if (!n.grey && !missed || n.filled) { g.globalAlpha = 0.7; g.drawImage(glow(n.filled ? COLOR[0] : COLOR[kind]), x - w, y - w, w * 2, w * 2); g.globalAlpha = 1; }
    g.drawImage(pic, x - w / 2, y - h / 2, w, h);
  }
  g.globalAlpha = 1;
}
/* the shape a treat has to land in: its outline, in the lane's colour */
function target(kind) {
  const key = 'target' + kind; if (treatPics.has(key)) return treatPics.get(key);
  const T = TREATS[kind], c = document.createElement('canvas'), p = c.getContext('2d'), at = (x, y) => { const v = (T.rows[y] || '')[x]; return !!v && v !== '.'; };
  c.width = Math.max(...T.rows.map(r => r.length)) + 2; c.height = T.rows.length + 2;
  for (let y = -1; y <= T.rows.length; y++) for (let x = -1; x < c.width - 1; x++) {
    const v = at(x, y), edge = !v && (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1));
    if (v || edge) { p.fillStyle = edge ? COLOR[kind] : '#150a22'; p.fillRect(x + 1, y + 1, 1, 1); }
  }
  treatPics.set(key, c); return c;
}
/* where to tap: a white line across a dark band. In each lane it gets brighter as the next note comes, and brightest on the beat */
function drawLine(now, S) {
  const { line, band, lane, treatZoom: z } = V, asleep = S.naps.some(n => n.state !== 'woken' && now > n.start - 140000 && now < n.end);
  g.fillStyle = '#0d0617'; g.fillRect(V.x, line - band, V.w, band * 2);
  for (let i = 0; i < 4; i++) {
    const kind = animalOf(i), x = V.x + i * lane, bad = now - R.bad[i] < 420000, rest = asleep && kind === 1, col = bad ? '#7d4a5c' : rest ? '#6652b8' : COLOR[kind];
    const next = S.notes.find(n => n.lane === i && n.state === 'open' && !n.grey), away = next ? (next.at - now) / BEAT : 9, near = rest ? 0 : clamp01(away < 0 ? 1 + away * 3 : 1 - away), hot = bad ? 0 : clamp01(1 - (now - R.flash[i]) / 180000);
    const l = g.createLinearGradient(0, line - band, 0, line + band), thick = 6 + Math.round(4 * Math.max(near ** 3, hot));
    l.addColorStop(0, col + '00'); l.addColorStop(0.5, col + (near > 0.5 ? 'aa' : '66')); l.addColorStop(1, col + '00'); g.fillStyle = l; g.fillRect(x, line - band, lane, band * 2);
    g.fillStyle = col; g.fillRect(x, line - thick / 2 - 2, lane, thick + 4);
    g.fillStyle = bad ? '#b98a99' : rest ? '#a596e6' : '#ffffff'; g.fillRect(x, line - thick / 2, lane, thick);
    if (!rest) { const pic = target(kind), w = pic.width * z, h = pic.height * z; g.globalAlpha = bad ? 0.5 : 1; g.drawImage(pic, x + lane / 2 - w / 2, line - h / 2, w, h); g.globalAlpha = 1; }
  }
}
function drawPads(now, S) {
  const asleep = S && S.naps.some(n => n.state === 'asleep' || (n.state === 'ahead' && now > n.start - 140000)), gap = 5, h = V.pad - 16;
  const pad = (x, w, col, on, bad = 1) => {
    const y = V.padTop + (on ? 3 : 0), l = g.createLinearGradient(0, y, 0, y + h);
    g.fillStyle = '#12081c'; g.beginPath(); g.roundRect(x, V.padTop + 3, w, h, 18); g.fill();
    l.addColorStop(0, col + (on ? 'cc' : '66')); l.addColorStop(1, col + (on ? '88' : '2b')); g.fillStyle = l; g.beginPath(); g.roundRect(x, y, w, h, 18); g.fill();
    if (bad < 1) { g.globalAlpha = 1 - bad; g.fillStyle = '#1b1024cc'; g.fill(); g.globalAlpha = 1; }   // a missed note: the light goes out for a moment
  };
  for (let i = 0; i < 4; i++) {
    if (asleep && (i === 1 || i === 2)) continue;
    const on = R && (R.held[i] || now - R.flash[i] < 110000);
    const bad = R ? clamp01((now - R.bad[i]) / 420000) : 1, shake = bad < 1 && !calm.matches ? Math.sin(bad * 26) * 4 * (1 - bad) : 0;
    pad(V.x + i * V.lane + gap + shake, V.lane - gap * 2, COLOR[animalOf(i)], on && bad >= 1, bad);
  }
  if (hasKeys) {
    g.font = `700 ${Math.min(40, V.lane * 0.26)}px Bai,sans-serif`;
    for (let i = 0; i < 4; i++) { g.globalAlpha = asleep && (i === 1 || i === 2) ? 0 : 0.9; g.fillStyle = INK; g.fillText('DFJK'[i], V.x + i * V.lane + V.lane * 0.17, V.padTop - 8 + V.pad * 0.34); }
    g.globalAlpha = 1;
  }
  if (asleep) pad(V.x + V.lane + gap, V.lane * 2 - gap * 2, '#8570e0', false);
}
/* animals stay under the line, always: poseOf gets the room between the ground and the top of the pads */
const STILL = { y: 0, squash: 0, tilt: 0, spin: 1 };
function pose(k, now) {
  if (calm.matches) return STILL;
  const j = R.jumps[k];
  return poseOf(k, now / BEAT, j && { ...j, t: (now - j.at) / BEAT }, (V.floor - 16 - V.padTop) / V.zoom);
}
function sprite(row, col, x, foot, face, p = STILL) {
  const w = 48 * V.zoom, h = 44 * V.zoom, up = p.y * V.zoom, snap = v => Math.round(v * V.d) / V.d, near = 1 - Math.min(0.5, p.y / 60);
  g.globalAlpha = 0.3 * near; g.fillStyle = '#12081c'; g.beginPath(); g.ellipse(x, V.floor - 18, w * 0.3 * near * (1 + p.squash), 4 * V.zoom * near, 0, 0, 7); g.fill(); g.globalAlpha = 1;
  g.save(); g.translate(snap(x), snap(foot - up)); g.rotate(p.tilt); g.scale(face * p.spin * (1 + p.squash), 1 - p.squash); g.drawImage(pets, col * 48, row * 44, 48, 44, -w / 2, -h, w, h); g.restore();
}
/* what was tapped is caught in the air: from the line it goes down into the mouth, never up among the notes.
   x, y: the mouth. keep: the dog still has to bring it back; otherwise it is swallowed */
function drawCaught(k, now, x, y, keep) {
  const c = R.catches[k]; if (!c) return;
  const t = (now - c.at) / BEAT, pic = treat(k), big = V.treatZoom, fly = calm.matches ? 1 : smooth(t / 0.24), gone = keep ? 0 : smooth((t - 0.8) / 0.2); if (gone >= 1) return;
  const z = (big + (V.zoom - big) * fly) * (1 - gone * 0.8), cx = mid(c.lane) + (x - mid(c.lane)) * fly, from = V.line, cy = from + (y - from) * fly;
  g.drawImage(pic, cx - pic.width * z / 2, cy - pic.height * z / 2, pic.width * z, pic.height * z);
}
const mouth = (p, x, foot, face, mx, my) => [x + face * p.spin * mx * V.zoom, foot - (p.y + my * (1 - p.squash)) * V.zoom];
function drawAnimals(now, S) {
  if (!pets.complete || !pets.naturalWidth) return;
  const foot = V.floor - 16, beat = calm.matches ? 0 : now / BEAT, step = k => ((Math.floor((beat / 2 + k) * 8) % 8) + 8) % 8;
  const shake = k => !calm.matches && now - R.oops[k] < 300000 ? Math.sin(now / 24000) * 4 : 0;

  /* cat: goes to the lane of the next note, or lies across both when asleep */
  const nap = S.naps.find(n => now >= n.start - 140000 && now < n.end && (n.state === 'ahead' || n.state === 'asleep')), center = V.x + V.lane * 2;
  if (nap) {
    const breath = calm.matches ? 0 : Math.sin(now / 420000) * 0.025;
    sprite(6, 0, center, foot + 7 * V.zoom, 1, { ...STILL, squash: -breath });
    g.fillStyle = '#e8e0ff'; for (let i = 0; i < 3; i++) { const u = calm.matches ? 0.5 : ((now / 1900000 + i / 3) % 1 + 1) % 1; g.globalAlpha = Math.sin(Math.PI * u); g.font = `700 ${13 + u * 12}px Bai,sans-serif`; g.fillText('z', center + V.zoom * 20 + u * 26, foot - V.zoom * 16 - u * (V.pad * 0.34)); } g.globalAlpha = 1;
  } else {
    const list = S.notes.filter(n => !n.grey && (n.lane === 1 || n.lane === 2)), i = list.findIndex(n => n.at > now), next = list[i < 0 ? list.length - 1 : i], last = list[i < 0 ? list.length - 1 : Math.max(0, i - 1)];
    const a = mid(last.lane), b = mid(next.lane), u = i <= 0 ? 1 : smooth((now - last.at) / Math.min(520000, Math.max(1, next.at - last.at))), woke = now - R.woke < 900000;
    const going = u < 1 && a !== b, p = pose(1, now), leap = going && !calm.matches ? Math.sin(Math.PI * u) * 13 : 0;   // from lane to lane it leaps
    if (woke) sprite(6, 3, center, foot + 7 * V.zoom, 1, { ...p, tilt: 0 });
    else { const q = { ...p, y: Math.max(p.y, leap) }, x = a + (b - a) * u + shake(1), face = b < a ? -1 : 1; sprite(going ? 3 : 2, step(0.3), x, foot, face, q); drawCaught(1, now, ...mouth(q, x, foot, face, going ? 15 : 11, 24), false); }
  }

  /* pig: chews its apple smaller and smaller while the lane is held */
  const eating = S.notes.find(n => n.state === 'held'), px = mid(3) + shake(2);
  if (eating) {
    const u = clamp01((now - eating.at) / (eating.len * RULES.HOLD_NEEDED)), chew = calm.matches ? 0 : Math.abs(Math.sin(now / BEAT * Math.PI * 2)) * 0.12, p = pose(2, now);
    sprite(4, 0, px, foot, 1, { ...p, squash: p.y > 0 ? p.squash : chew, tilt: p.tilt * 0.5 });   // munches and wiggles
    const pic = treat(2), z = V.zoom * 1.5, left = Math.ceil(pic.width * (1 - Math.floor(u * 4) / 4)), ax = mid(3) + V.lane * 0.42 - pic.width * z, ay = V.padTop + 6;
    if (left > 0) g.drawImage(pic, pic.width - left, 0, left, pic.height, ax + (pic.width - left) * z, ay, left * z, pic.height * z);
    g.fillStyle = '#12081c99'; g.beginPath(); g.roundRect(mid(3) - V.lane * 0.4, V.floor - 14, V.lane * 0.8, 6, 3); g.fill();
    g.fillStyle = u >= 1 ? INK : COLOR[2]; g.beginPath(); g.roundRect(mid(3) - V.lane * 0.4, V.floor - 14, V.lane * 0.8 * Math.max(0.04, u), 6, 3); g.fill();
  } else sprite(4, step(0.6), px, foot, 1, pose(2, now));

  /* dog: with something in its mouth it runs, and is there exactly when the note comes back */
  const home = mid(0), f = S.fetches.filter(f => !f.done).pop(), done = S.fetches.filter(f => f.done).pop();
  const placeOf = f => f.grey ? mid(f.grey.lane) : home;
  if (f) {
    const u = clamp01((now - (f.at - BEAT)) / BEAT), before = S.fetches[S.fetches.indexOf(f) - 1], from = before && f.at - before.at <= BEAT * 1.01 ? placeOf(before) : home, to = placeOf(f), out = f.grey || from !== to ? 0 : V.lane * 0.3;
    const x = from + (to - from) * smooth(u / 0.85) + Math.sin(Math.PI * u) * out, face = to < from || (out && u > 0.5) ? -1 : 1, bob = calm.matches ? 0 : Math.abs(Math.sin(u * Math.PI * 3)) * 5, lean = calm.matches ? 0 : Math.cos(u * Math.PI * 6) * 0.09 * face, p = pose(0, now), up = Math.max(bob / V.zoom, p.y);   // leaps off, then gallops
    sprite(1, ((Math.floor(now / 62000) % 8) + 8) % 8, x, foot, face, { ...p, y: up, tilt: lean });
    drawCaught(0, now, ...mouth({ ...p, y: up }, x, foot, face, 13, 23), true);
  } else {
    const from = done ? placeOf(done) : home, back = done && from !== home ? smooth((now - done.at) / 700000) : 1;
    const x = from + (home - from) * back + shake(0), face = back < 1 ? -1 : 1, p = pose(0, now); sprite(back < 1 ? 1 : 0, step(0), x, foot, face, p); if (!done || R.catches[0] && R.catches[0].at > done.at) drawCaught(0, now, ...mouth(p, x, foot, face, 10, 23), false);
  }
}
/* ---------- what a tap looks like: numbers in fx.js ---------- */
const ringPic = () => { if (glows.has('ring')) return glows.get('ring'); const c = document.createElement('canvas'), p = c.getContext('2d'); c.width = c.height = 128; const l = p.createRadialGradient(64, 64, 20, 64, 64, 64); l.addColorStop(0, '#ffd76a00'); l.addColorStop(0.6, '#ffd76a66'); l.addColorStop(0.8, '#fff6d8e6'); l.addColorStop(1, '#ffb45400'); p.fillStyle = l; p.fillRect(0, 0, 128, 128); glows.set('ring', c); return c; };
/* a star of four points in big pixels; r: how long its arms are, in pixels of its own */
function pixelStar(x, y, r, px, color, heart) {
  const s = v => Math.round(v * V.d) / V.d; x = s(x - px / 2); y = s(y - px / 2); g.fillStyle = color;
  g.fillRect(x - r * px, y, (2 * r + 1) * px, px); g.fillRect(x, y - r * px, px, (2 * r + 1) * px);
  if (r > 1) g.fillRect(x - px, y - px, 3 * px, 3 * px);
  if (heart) { g.fillStyle = heart; g.fillRect(x, y, px, px); if (r > 2) { g.fillRect(x - px, y, 3 * px, px); g.fillRect(x, y - px, px, 3 * px); } }
}
function drawFx(now) {
  R.fx = R.fx.filter(f => now - f.at < FX.MS[f.kind] * 1000);
  const reach = fxReach(V.lane, V.line - V.top, LOOK_AHEAD, BEAT), px = Math.max(2, Math.round(V.lane / 48)), padTop = V.padTop, padH = V.pad - 16;
  for (const f of R.fx) {
    const u = clamp01((now - f.at) / 1000 / FX.MS[f.kind]), x = mid(f.lane), y = V.line, col = COLOR[animalOf(f.lane)];
    if (f.kind === 'perfect' || f.kind === 'good') {   // the pad lights up from the line down
      const gold = f.kind === 'perfect', l = g.createLinearGradient(0, padTop, 0, padTop + padH), c = gold ? FX.GOLD : FX.MINT; l.addColorStop(0, c + (gold ? 'ee' : '99')); l.addColorStop(gold ? 0.75 : 0.45, c + '00');
      g.globalAlpha = (1 - u) ** 2; g.fillStyle = l; g.beginPath(); g.roundRect(x - V.lane / 2 + 5, padTop, V.lane - 10, padH, 18); g.fill();
      if (!calm.matches) {   // and a light runs along the line, further the longer the streak
        const e = 1 - (1 - u) ** 3, far = V.lane * (gold ? 0.5 + f.step * 0.5 : 0.42) * e, w = V.lane * 0.34;
        for (const side of [-1, 1]) { const hx = x + side * far, b = g.createLinearGradient(hx - w / 2, 0, hx + w / 2, 0); b.addColorStop(0, c + '00'); b.addColorStop(0.5, gold ? '#fffbe8' : c); b.addColorStop(1, c + '00'); g.globalAlpha = (1 - u) * (gold ? 1 : 0.8); g.fillStyle = b; g.fillRect(hx - w / 2, y - (gold ? 4 : 3), w, gold ? 8 : 6); }
      }
      if (gold && !calm.matches) { const w = V.lane * (0.45 + 0.75 * (1 - (1 - u) ** 3)); g.globalAlpha = (1 - u) ** 1.5; g.imageSmoothingEnabled = true; g.drawImage(ringPic(), x - w / 2, y + 4 - w * 0.13, w, w * 0.26); g.imageSmoothingEnabled = false; }
    }
    g.globalAlpha = 1; if (calm.matches) continue;
    const n = FX.BITS[f.kind] + f.step * FX.MORE;
    for (let i = 0; i < n; i++) {
      const b = bitAt(f.kind, i, f.seed, u), bx = x + b.x * V.lane, by = b.down != null ? padTop + b.down * padH : y - b.up * reach; if (by > padTop + padH || b.shine <= 0) continue;
      g.globalAlpha = clamp01(b.shine);
      if (f.kind === 'perfect' || f.kind === 'glint') pixelStar(bx, by, Math.max(0, Math.round(b.size * (f.kind === 'perfect' ? 2.4 : 1.4))), px, i % 3 ? FX.GOLD : col, INK);
      else { const q = f.kind === 'good' ? px * Math.max(1, Math.round(b.size * 2.4)) : px * Math.max(1, Math.round(b.size * 2.6)); g.fillStyle = f.kind === 'good' ? (i % 2 ? FX.MINT : INK) : f.kind === 'miss' ? ['#6e6480', '#8c839d', '#4c4460'][i % 3] : [FX.GOLD, FX.MINT, ...COLOR, INK][i % 6]; if (f.kind === 'good') { g.beginPath(); g.arc(bx, by, q / 2, 0, 7); g.fill(); } else g.fillRect(Math.round(bx - q / 2), Math.round(by - q / 2), q, f.kind === 'party' ? Math.max(px, q * Math.abs(Math.cos(u * 9 + i))) : q); }
    }
    if (f.kind === 'perfect') {   // the star on the line itself: opens at once, closes slowly
      const r = u < 0.16 ? u / 0.16 : (1 - u) / 0.84, arm = Math.round(r * Math.min(5 + f.step, reach / px)); g.globalAlpha = Math.min(1, r * 1.6); if (arm > 0) pixelStar(x, y, arm, px, FX.GOLD, '#fffdf2');
    }
    g.globalAlpha = 1;
  }
}
function drawWords(now) {
  for (const w of R.words) {
    const age = (now - w.at) / 1000, long = w.kind === 'perfect' ? 620 : 540; if (age > long) continue;
    const big = w.kind === 'perfect', part = V.lane * (big ? 0.25 : w.kind === 'miss' ? 0.25 : w.kind === 'good' ? 0.215 : w.text.length > 8 ? 0.17 : 0.2), size = Math.min(big || w.kind === 'miss' ? 38 : 32, part), t = clamp01(age / 170);
    const pop = calm.matches ? 1 : big ? 1 + Math.sin(Math.PI * t) * 0.22 * (1 - t * 0.4) : 1, y = V.padTop + 4 + size * 0.5 + (w.kind === 'miss' && !calm.matches ? smooth(age / long) * 9 : 0);
    g.save(); g.translate(mid(w.lane), y); g.scale(pop, pop); if (w.kind === 'miss' && !calm.matches) g.rotate(smooth(age / 200) * 0.09);
    g.globalAlpha = clamp01((long - age) / 160); g.font = `700 ${size}px Bai,sans-serif`; g.lineJoin = 'round'; g.lineWidth = Math.max(5, size * 0.22); g.strokeStyle = '#190c28'; g.strokeText(w.text, 0, 0);
    if (big) { const l = g.createLinearGradient(0, -size * 0.5, 0, size * 0.5); l.addColorStop(0.2, '#fffdf2'); l.addColorStop(0.9, FX.GOLD); g.fillStyle = l; } else g.fillStyle = w.kind === 'good' ? FX.MINT : w.kind === 'miss' ? FX.BAD : w.color;
    g.fillText(w.text, 0, 0); g.restore();
  }
}
function drawCount(now) {
  const n = Math.ceil(-now / BEAT); if (n > 4) return;
  g.globalAlpha = 1 - clamp01((n * BEAT + now) / BEAT) * 0.7; g.fillStyle = INK; g.font = `700 ${Math.min(130, V.w * 0.24)}px Bai,sans-serif`; g.fillText(String(n), V.x + V.w / 2, V.top + (V.line - V.top) * 0.4); g.globalAlpha = 1;
}

/* ---------- the loop ---------- */
let frames = [], broken = false;
function step() {
  if (!R || R.over || R.paused) return;
  if (!R.locked) {   // during the count-in the clock settles, then it stays put for the whole round
    R.clocks.push(Sound.heardMs(R.t0)); const s = R.clocks.slice(-41).sort((a, b) => a - b); R.zeroMs = s[s.length >> 1];
    if (songAt(performance.now()) > R.settleUntil) R.locked = true;
  }
  if (Sound.ctx.state !== 'running') return pause();
  feedBand();
  R.round.advance(songAt(performance.now()) - syncMs * 1000 - LATE_INPUT); events();
  if (R.story && performance.now() > R.story) tell('');
  if (songAt(performance.now()) > chart.endUs + 700000) finish();
}
/* a picture drawn now is seen about one and a half frames later, so it shows that moment */
const screenLag = () => frames.length < 10 ? 20 : Math.min(30, 1.5 * (frames[frames.length - 1] - frames[0]) / (frames.length - 1));
function frame() {
  requestAnimationFrame(frame);
  const t = performance.now(); frames.push(t); while (frames[0] < t - 1000) frames.shift();
  try { if (ARC.x) boardDraw(t); step(); if (PAW.freeze == null) draw(R ? songAt(performance.now() + screenLag()) : 0); }
  catch (e) { if (!broken) { broken = true; console.error(e); } }   // one bad frame must not stop the game
  if (DEBUG && R) { const x = R.round.result(); $('debug').hidden = false; $('debug').textContent = `ภาพ/วินาที ${frames.length}\nแตะห่าง (กลาง) ${(x.median / 1000).toFixed(0)} ms\nปรับเวลา ${syncMs} ms\nความหน่วงเสียง ${((Sound.ctx.outputLatency || 0) * 1000).toFixed(0)} ms\nตรงมาก ${x.perfect}/${x.hit}/${x.notes}\nคาบ ${x.fetched} ฝัน ${x.dreams}/${x.slept}/${x.naps}\nหมู ${x.eaten}/${x.pigNotes}`; }
}
const PAW = window.PAW = { get R() { return R; }, get chart() { return chart; }, get song() { return song; }, get sync() { return syncMs; }, get V() { return V; }, yAt, setSong, choose, openMenu, draw, finish, songAt, freeze: null, Sound };   // for tests and the console

$('play').addEventListener('click', goOn);
$('how').addEventListener('click', () => openHow(false));
$('other').addEventListener('click', openMenu);
$('again').addEventListener('click', startRound);
$('quit').addEventListener('click', pause);
$('resume').addEventListener('click', resume);
$('leave').addEventListener('click', leave);
$('syncMinus').addEventListener('click', () => setSync(syncMs - 10));
$('syncPlus').addEventListener('click', () => setSync(syncMs + 10));
for (const el of document.querySelectorAll('.keys')) el.hidden = !hasKeys;
for (const el of document.querySelectorAll('.lead, #start .rules span')) if (el.textContent) phrases(el, el.textContent);
setSong(store.get('song', 'jingle')); resize(); openMenu(); requestAnimationFrame(frame);
addEventListener('resize', () => { if (ARC.x) boardFit(); });
document.fonts && document.fonts.load('700 20px Bai', 'กA1');
Sound.load().then(() => {
  loaded = true; $('loading').hidden = true; if (!$('menu').hidden) openMenu();
  if (Sound.failed.length) problem('โหลดเสียงจริงไม่ครบ ใช้เสียงสังเคราะห์แทนบางส่วน');
});
