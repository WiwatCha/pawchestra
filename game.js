/* Pawchestra: clock, input, picture. The rules are in rules.js, the songs in songs.js, the band in band.js,
   the guests on stage in stage.js, the pages in menu.js. */
'use strict';
const $ = id => document.getElementById(id);
const canvas = $('game'), g = canvas.getContext('2d');
let song, chart, BEAT, LOOK;    // what is played now: setSong(). BEAT follows the tempo; LOOK: µs a note takes from the top to the line
let diff = 1;                   // which of DIFFS
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const hasKeys = matchMedia('(hover: hover) and (pointer: fine)').matches;
const byKeys = () => hasKeys && !(window.PIANO && window.PIANO.used);   // are D F J K shown? Not to somebody at a piano, where D and F are other keys
const DEBUG = location.hash === '#debug';

const LATE_INPUT = 45000;     // a tap may reach the page a little after it happened
const COLOR = ['#ffb454', '#7fd0ff', '#ff93ad'], INK = '#fff3e2';
const KEYS = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
const WORD = { perfect: 'ตรงมาก', early: 'เร็วไป', late: 'ช้าไป', good: 'ดี', miss: 'พลาด' };

/* saved on this device only. The first version kept its records under another name: they are read once, never changed */
const store = {
  get(k, d) { try { const v = localStorage.getItem('pawchestra-2-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('pawchestra-2-' + k, JSON.stringify(v)); } catch {} }
};
let syncMs = store.get('sync2', null), bests = store.get('bests', null), rounds = 0;   // bests: by song and difficulty, { score, stars, crown }
/* the offset of the days when a note's edge, not its middle, met the line is not used any more */
if (syncMs == null) { try { syncMs = JSON.parse(localStorage.getItem('pawchestra-p1-sync2') || '0') || 0; } catch { syncMs = 0; } }
if (!bests) {
  bests = {}; try { const old = JSON.parse(localStorage.getItem('pawchestra-p1-bests') || '{}'); for (const id in old) if (songOf(id).id === id) bests[id + ':1'] = { ...old[id], score: 0 }; } catch {}
}
const cfg = { band: 1, tap: 1, speed: 1, shake: true, buzz: true, all: false, ...store.get('cfg', {}) };
const bestOf = (id, d = diff) => bests[id + ':' + d], starTotal = () => Object.entries(bests).reduce((n, [k, b]) => n + (k.startsWith('own-') ? 0 : b.stars || 0), 0) + daily.got;   // own songs earn no stars for the tour
let endedAt = 0, today = null;    // today: the song of the day, while it is being played
function useChart(what, c, d) { song = what; chart = c; diff = d; BEAT = chart.beatUs; LOOK = Math.round(chart.look / cfg.speed); waySong(); }
function setSong(id, d = diff, how) { const own = typeof ownSong === 'function' && ownSong(id); if (own) return useChart(own, ownChart(own, d), d); const x = songOf(id); useChart({ ...x, look: WORLDS[x.world].look }, buildChart(x.id, d, how), d); }
let R = null;                 // the round being played
let LES = null;               // the lessons that are open: lessons.js
const pets = new Image(); pets.crossOrigin = 'anonymous'; pets.src = 'assets/pets.png';
const poses = new Image(); poses.crossOrigin = 'anonymous'; poses.src = 'assets/pets-poses.png';   // paws in the air, and ears down

/* ---------- the clock: song time follows the sound, on the computer's clock ---------- */
const songAt = ms => R.paused ? R.frozen : Math.round((ms - R.zeroMs) * 1000);
const inputAt = ms => songAt(ms) - syncMs * 1000;
const audioAt = us => R.t0 + us / 1e6;

/* ---------- a round ---------- */
/* everything the game keeps about one round. t0: when it begins on the audio clock · first: its first tap, in song time */
const newRound = (t0, first) => ({ round: createRound(chart), trip: createTrip(BEAT), catches: [null, null], t0, zeroMs: Sound.heardMs(t0), clocks: [], settleUntil: first - BEAT / 2, first, locked: false, wait: null, over: false, paused: false, frozen: 0, todo: [], held: {}, sounds: {}, echoes: new Map(),
    singing: true, mine: [], taps: [], tuned: 0, words: [], fx: [], run: 0, bad: [-1e9, -1e9, -1e9, -1e9], flash: [-1e9, -1e9, -1e9, -1e9], purr: null, dream: -1e12, dreamEnd: -1e12, oops: [-1e9, -1e9, -1e9], jumps: [null, null, null], cheer: 0, woke: -1e12, lamp: -1e12, over4: null, story: 0,
    joined: [-1e12, -1e12, -1e12, -1e12], left: [-1e12, -1e12, -1e12, -1e12], on: [false, false, false, false], fullAt: null, light: 0, hops: [null, null, null, null], done: null, shake: -1e12, runners: [], pops: [], riffs: [], tossAt: -1e12 });
let starting = false;
async function startRound() {
  if (starting || (R && !R.over)) return;
  starting = true; const ready = await Sound.unlock(); starting = false;
  if (!ready) { problem('เปิดเสียงไม่ได้ ลองกดอีกครั้ง'); return; }
  if (chart.clip) { starting = true; problem('กำลังเปิดเสียงเพลง'); try { await Sound.tape(chart.clip); } catch { chart.clip = null; } starting = false; }
  problem('');
  stopPreview(); Sound.newBus(); Sound.wet((COLOURS[song.look] || {}).wet || 0.16);
  /* counted in up to the first tap: the empty beats many songs begin with are part of it */
  BEAT = chart.beatUs; const want = chart.beats === 3 || rounds++ ? 3 : 4, first = Math.min(...chart.notes.filter(n => !n.grey).map(n => n.at), ...chart.rolls.map(x => x.at)), lead = Math.min(want, Math.floor(chart.beat(first) + 1e-6)), count = want - lead, t0 = Sound.now() + 0.25 + count * BEAT / 1e6;
  R = newRound(t0, first);
  wayStart(); planBand(count, lead); planTaps();
  ARC.x = null; page('hud');
  document.activeElement && document.activeElement.blur();
  showScore(); tell(''); if (!taught.includes('dog') && !taught.includes('cat')) tell('แตะตอนโน้ตถึงเส้น', '', 9);
}
/* the band under the player: it goes on whatever is missed, but only with the musicians who are on stage */
function planBand(count, lead) {
  if (chart.clip) { R.todo = bandParts({ ...chart, chords: [], soft: [], tune: [], bars: 0, endUs: 9e15 }, song.look, { count }).filter(x => x.us < 0); Sound.clip(chart.clip, R.t0, 0); return; }
  R.todo = bandParts(chart, song.look, { count, lead, who: bar => { const s = R.round.state, c = s.calls.find(c => c.bar === bar); return castAt(c && c.who >= 0 ? c.who : s.level); } });
}
/* The player's own notes are part of the song: they sound exactly on the beat, not when the tap gets through the speakers.
   A missed note is cut off, and the melody stays silent until the next hit. A note that waits for the player has no sound before the tap */
function planTaps() {
  R.mine = R.round.state.notes.filter(n => !n.grey).sort((a, b) => a.at - b.at);
}
const waits = n => LES ? lessonWaits(n) : n.solo ? false : !knows(KINDS[animalOf(n.lane)]);
function sing(n, t) {
  if (n.solo) return [Sound.note('key', n.tone, t, 0.8, 0.75), Sound.note('bell', n.tone + 12, t, 0.5, 0.16)];
  if (n.lane === 0) return [Sound.hit('kick', t, 0.75), n.tone && Sound.note('key', n.tone, t, 0.7, 0.7)];
  if (n.lane === 3) return [Sound.note('bass', n.tone + 12, t, 0, 0.6), Sound.note('bass', n.tone, t, 0.5, 0.35), n.tune && Sound.note('key', n.tune, t, n.len / 1e6, 0.7)];
  return [Sound.note('key', n.tone, t, 0.7, 0.7)];
}
function feedBand() {
  const until = Sound.now() + 0.4;
  while (R.todo.length && audioAt(R.todo[0].us) < until) { const x = R.todo.shift(); if (!x.level || R.on[x.level - 1]) Sound.asBand(() => x.f(audioAt(x.us))); }
  while (R.mine.length && audioAt(R.mine[0].at) < until) { const n = R.mine.shift(); if (R.singing && n.state === 'open' && !waits(n)) n.voice = sing(n, audioAt(n.at)); }
}

/* one page at a time; the road and the lanes stay behind it */
function page(name) { for (const p of ['title', 'tale', 'saves', 'menu', 'lesson', 'pause', 'end', 'hud', 'options', 'wardrobe', 'tune', 'piano', 'picture']) $(p).hidden = p !== name && !(p === 'hud' && name === 'pause'); document.body.dataset.page = name; }
/* taps that are all late (or all early) by the same amount: the game moves to the player, a part at a time */
function tune(d) {
  R.taps.push(d / 1000); const by = learnSync(R.taps, syncMs); if (!by) return;
  R.taps = []; R.tuned += by; syncMs += by; store.set('sync2', syncMs);
}
function setSync(ms) { syncMs = Math.max(-300, Math.min(400, Math.round(ms))); store.set('sync2', syncMs); showSync(); }
function leave() { if (R && !R.over) openMenu(); }
/* a pause stops the audio clock itself, so every sound already planned keeps its place in the song */
function pause() {
  if (LES) return lessonRest(); if (!R || R.over) return;
  clearTimeout(R.waking); if (R.wait) { R.wait = null; R.paused = true; }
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
/* a new player's first dog, cat and pig note waits on the line until it is tapped: everything else stands still, like in a pause */
const KINDS = ['dog', 'cat', 'pig'], knows = k => taught.includes(k), learn = k => { if (!knows(k) && !watching()) { taught.push(k); store.set('taught', taught); } };
function waitFor(now) {
  /* the first solo of all waits too, until any lane is tapped */
  const solo = (LES ? LES.mode === 'try' : !knows('solo')) && R.round.state.calls.find(c => c.solo && now >= c.start && now < c.stop && !c.notes.length);
  if (solo) { R.wait = { any: true, lane: null, at: solo.start }; R.frozen = solo.start; R.paused = true; Sound.ctx.suspend(); tell('ตาเรา! แตะช่องไหนก็ได้|โยนโน้ตขึ้นไป', '', 9); return true; }
  const n = R.round.state.notes.find(n => !n.grey && n.state === 'open' && n.at <= now && waits(n)); if (!n) return false;
  R.wait = n; R.frozen = n.at; R.paused = true; Sound.ctx.suspend();
  const key = `กด ${'DFJK'[n.lane]}`; tell(byKeys() ? (n.hold ? `${key} ค้างไว้|จนหมูเคี้ยวหมด` : `โน้ตถึงเส้นแล้ว ${key}`) : n.hold ? 'แตะช่องหมูค้างไว้|จนเคี้ยวหมด' : `โน้ตถึงเส้นแล้ว แตะช่อง${['หมา', 'แมว'][animalOf(n.lane)]}`, '', 9); return true;
}
async function goFrom(n, lane = n.lane) {
  const round = R; R.wait = null; R.going = true; const ready = await Sound.unlock(); round.going = false; if (!ready || R !== round || R.over) return void (R === round && (R.wait = n));
  R.clocks = []; R.locked = false; R.settleUntil = n.at + 400000; R.zeroMs = Sound.heardMs(R.t0); R.paused = false; R.story = 0; tell(''); press(lane, 0, n.at); if (n.any) return;
  for (let l = 0; l < 4; l++) if (l !== n.lane && R.held[l] && R.round.state.notes.some(x => !x.grey && x.state === 'open' && x.lane === l && Math.abs(x.at - n.at) < 60000)) press(l, 0, n.at);   // two keys at once, and one of them started the song again
}
function problem(text) { $('problem').textContent = text; $('problem').hidden = !text; }

/* ---------- taps ---------- */
/* the tap itself: short and soft, and another pitch in every lane, so two keys at once are heard as two */
const click = (lane, t, amp) => Sound.sample('lantern', 'stick', t, amp, { semi: [-7, 0, 4, -12][lane] });
function press(lane, ms, at) {
  if (!R || R.over) return; if (at == null && watching()) return lessonEager(); if (R.wait) { if (R.wait.any || lane === R.wait.lane) goFrom(R.wait, lane); return; } if (R.paused) return;   // going: goFrom looks at the held lanes itself
  const us = at == null ? inputAt(ms) : at, x = R.round.press(lane, us);
  R.flash[lane] = songAt(performance.now());
  const now = Sound.now();
  if (x.kind === 'hit') {
    const n = x.note, voice = n.voice || (n.voice = sing(n, now)); R.singing = true;
    click(lane, now, 0.24);
    if (n.hold) { stopPig(); R.sounds.pig = voice[0]; }
    if (at == null) tune(x.d);
    if (cfg.buzz && navigator.vibrate && !watching()) navigator.vibrate(x.grade === 'perfect' ? 12 : 6);
  } else if (x.kind === 'throw') { if (!x.call.full || x.note) { click(lane, now, 0.2); Sound.note('key', chart.voice(lane, us), now, 0.8, 0.75); if (cfg.buzz && navigator.vibrate && !watching()) navigator.vibrate(8); } else { Sound.hit('stick', now, 0.15); word(lane, 'เต็มแล้ว', 'small', R.flash[lane]); } }
  else if (x.kind === 'duck') { const k = x.roll.count - 1; Sound.hit('wood', now, 0.5); if (!x.over) Sound.note('mar', x.roll.tones[k % x.roll.tones.length], now, 0.4, 0.55); }
  else if (x.kind === 'along') click(lane, now, 0.24);
  else if (x.kind === 'extra') Sound.hit('hat', now, 0.12);
  else if (x.kind === 'free') Sound.hit('stick', now, 0.2);   // warming up
  events();
}
function release(lane, ms) {
  if (!R || R.over || R.paused) return;
  R.round.release(lane, inputAt(ms));
  events();
}
const fingers = new Map();
canvas.addEventListener('pointerdown', e => {
  if (lessonWake()) return;
  if (!R) return menuTouch(e);
  if (R.over || (R.paused && !R.wait && !R.going)) return;
  const lane = laneAt(e.clientX); if (lane == null) return;
  e.preventDefault(); fingers.set(e.pointerId, lane); R.held[lane] = true; press(lane, e.timeStamp);
});
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => {
  const lane = fingers.get(e.pointerId); if (lane == null) return;
  fingers.delete(e.pointerId); letGo(lane, e.timeStamp);
});
const keysDown = new Set();
addEventListener('keydown', e => {
  if (LES && lessonKey(e)) return;
  if (!R || R.over) return menuKey(e);
  if (e.code === 'Escape' && !e.repeat) return R.paused && !R.wait ? resume() : pause();
  if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && R.paused && !R.wait && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); return resume(); }   // Space does nothing during a song
  const lane = KEYS[e.code]; if (lane == null || e.repeat || e.metaKey || e.ctrlKey || e.altKey || !R || R.over || (R.paused && !R.wait && !R.going)) return;
  e.preventDefault(); if (window.PIANO) window.PIANO.used = false; keysDown.add(e.code); R.held[lane] = true; press(lane, e.timeStamp);
});
addEventListener('keyup', e => { if (keysDown.delete(e.code)) letGo(KEYS[e.code], e.timeStamp); });
/* a lane is let go only when no finger and no key is on it any more */
function letGo(lane, ms) {
  if ([...fingers.values()].includes(lane) || [...keysDown].some(k => KEYS[k] === lane) || (window.PIANO && [...PIANO.down.values()].includes(lane))) return;
  if (R) R.held[lane] = false;
  release(lane, ms);
}
canvas.addEventListener('click', () => lessonWake());   // a phone lets the sound begin on a click only
canvas.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); stopPreview(); if (Sound.ctx) { bgmStop(0.03); hush(); } } });
addEventListener('blur', pause);

/* ---------- what the rules say happened ---------- */
function events() {
  const now = songAt(performance.now());
  let list; while ((list = R.round.drain()).length) for (const e of list) {
    if (soloEvent(e, now) || stageEvent(e, now)) continue;
    if (e.type === 'hit') {
      const lane = e.note.lane; if (lane !== 3) learn(KINDS[animalOf(lane)]);   // the pig is learnt when an apple has been eaten
      R.bad[lane] = -1e9;   // a right tap lights its pad again at once, also right after a slip
      const perfect = e.grade === 'perfect'; R.run = perfect ? R.run + 1 : 0;
      word(lane, perfect ? WORD.perfect : `${WORD.good} ${e.d < 0 ? WORD.early : WORD.late}`, perfect ? 'perfect' : 'good', now);
      show(perfect ? 'perfect' : 'good', lane, now);
      jump(animalOf(lane), now, e.grade === 'perfect' ? 1 : MOVES.LEAN);
      if (animalOf(lane) < 2) R.catches[animalOf(lane)] = { at: now, lane };
      R.trip.right();
    }
    if (e.type === 'miss') { R.singing = false; for (const v of e.note.voice || []) if (v) v.stop(); R.oops[animalOf(e.note.lane)] = now; slipped('miss', e.note.lane, e.note.at, now); }
    if (e.type === 'along') show('good', e.lane, now);
    if (e.type === 'extra' && e.stray) R.taps = [];   // somebody who taps anything says nothing about their timing
    if (e.type === 'extra') slipped('extra', e.lane, e.us, now);
    if (e.type === 'fetch') {
      const f = e.fetch; f.born = now;
      if (f.grey) { Sound.note('key', f.grey.tone, audioAt(f.at), 0.7, 0.6); Sound.hit('stick', audioAt(f.at), 0.3); }
      else Sound.hit('snare', audioAt(f.at), 0.42);
    }
    if (e.type === 'back') {
      const lane = e.fetch.grey ? e.fetch.grey.lane : 0;
      if (!R.words.some(w => w.lane === lane && w.kind !== 'small' && now - w.at < 450000)) word(lane, `+${e.fetch.points} ฟรี`, 'small', now, COLOR[0]);   // never over what the last tap was
      show('glint', lane, now); jump(0, now, 0.8); if (!knows('fetch')) { learn('fetch'); tell('แตะตรงมาก หมาคาบ|คะแนนฟรีมาให้', '', 1); }
    }
    if (e.type === 'asleep') { R.purr = Sound.sample('voices', 'purr', Sound.now(), 0.28, { attack: 0.3, release: 0.3 }); if (!R.round.asking() && !R.round.state.calls.some(c => c.bar === e.nap.bar)) tell('แมวหลับ พักช่องกลางก่อน', 'cat', 3); }
    if (e.type === 'call') tell(`${whoAsks(e.call.who)}เล่นให้ฟัง พักช่องกลางก่อน`, castAt(e.call.who), 5);
    if (e.type === 'answer') tell(e.call.solo ? 'รับโน้ตของเราให้ครบ!' : e.call.who > 3 ? 'ถึงตาเรา ตอบให้ครบทุกตัว' : 'ถึงตาเรา แตะให้ไฟติดครบ', '', 5), e.call.who < 4 && hopGuest(castAt(e.call.who), now, 0.8);
    if (e.type === 'lamp') { R.lamp = now; R.lampBy = e.by; const c = R.round.asking(); if (c && c.who < 4) hopGuest(castAt(c.who), now, e.by > 0 ? 0.45 : 0.2); }
    if (e.type === 'left') { R.done = { call: e.call, at: now }; const more = R.round.state.calls.some(c => c.state === 'ahead'); tell(e.call.who > 3 ? 'เกือบแล้ว!' : more ? `เดี๋ยว${whoAsks(e.call.who)}มาใหม่` : `รอบหน้า${whoAsks(e.call.who)}รออยู่`, '', 2); }
    if (e.type === 'encore' && e.call.solo) soloKeep(e.call, now);
    if (e.type === 'encore') { R.done = { call: e.call, at: now }; R.fullAt = Math.ceil(chart.beat(now)); tell(`ทั้งวงปรบมือ! +${e.points.toLocaleString('en')}`, '', 4); Sound.asBand(() => Sound.sample('crowd', 'cheer2', Sound.now() + 0.05, 0.2)); for (let i = 0; i < 4; i++) { show('party', i, now); R.joined[i] = now; } bandCheers(now, 1.1); }
    if (e.type === 'slept') { quiet(); Sound.sample('voices', 'mew', Sound.now(), 0.3); jump(1, now, 1); }
    if (e.type === 'dream') { quiet(); R.dream = now; R.dreamEnd = chart.barAt[Math.min(chart.bars, e.nap.bar + 1 + RULES.BONUS_BARS)]; Sound.sample('fx', 'clean', Sound.now(), 0.4); show('party', 1, now); show('party', 2, now); }
    if (e.type === 'woken') { quiet(); R.woke = now; jump(1, now, 1); waySlip(R.trip.slip('woken', e.lane, e.us), 1, now, true); word(e.lane, 'ตื่นเลย!', 'miss', now); tell('แมวตื่นเลย! ฟังให้จบก่อน', 'cat', 5); Sound.sample('voices', 'meow', Sound.now(), 0.5); }
    if (e.type === 'eaten') { learn('pig'); word(3, 'หมดเกลี้ยง!', 'perfect', now); show('perfect', 3, now); jump(2, now, 1.1); if (!R.held[3]) stopPig(); }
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
/* every ten in a row all three jump and turn around together, and the band after them */
function cheer(now) {
  const n = Math.floor(R.round.state.combo / MOVES.CHEER_EVERY);
  if (n > R.cheer) { for (let k = 0; k < 3; k++) jump(k, now, 1.25, true); bandCheers(now); }
  if (n > R.cheer) { for (let i = 0; i < 4; i++) show('party', i, now); const c = $('combo'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
  R.cheer = n;
}
/* who comes first, second, third and last depends on the place. 4: the whole band */
const castAt = i => i > 3 ? 4 : (chart.order || [0, 1, 2, 3])[i];
const whoAsks = i => i > 3 ? 'ทั้งวง' : CAST[castAt(i)].name;
function quiet() { if (R.purr) R.purr.stop(); R.purr = null; }
function stopPig() { if (R.sounds.pig) R.sounds.pig.stop(); R.sounds.pig = null; }
function word(lane, text, kind, at, color = INK) { R.words = R.words.filter(w => w.lane !== lane); R.words.push({ lane, text, kind, at, color }); }
let seeds = 0, loaded = false;
function show(kind, lane, at) { R.fx.push({ kind, lane, at, seed: seeds++ % 997, step: kind === 'perfect' ? fxStep(R.run) : 0 }); }
/* a note missed and the late tap that was meant for it are one slip, and are shown once */
function slipped(kind, lane, us, now) {
  const what = R.trip.slip(kind, lane, us); R.run = 0; if (!what) return;
  if (what === 'ufo') R.shake = now; if (!LES || LES.L.road) waySlip(what, animalOf(lane), now); R.bad[lane] = now; word(lane, WORD.miss, 'miss', now); show('miss', lane, now);
}
/* Thai has no spaces between words: break lines only where the sentence has one, or at a | that nobody sees */
function phrases(el, text) { const box = document.createElement('span'); box.append(...text.split(/( |\|)/).map(t => { if (t === ' ') return t; const s = document.createElement(t === '|' ? 'wbr' : 'span'); if (t !== '|') { s.className = 'nb'; s.textContent = t; } return s; })); el.replaceChildren(box); }
/* one message at a time; a smaller one does not push out a bigger one */
function tell(text, who = '', rank = 0) {
  const now = performance.now(), el = $('story');
  if (text && now < R.story && rank < R.rank) return;
  R.story = text ? now + 2300 : 0; R.rank = rank; el.classList.toggle('on', !!text);
  if (text) { phrases(el, text); el.style.color = who === 'cat' ? '#d9ccff' : who === '' || who > 3 ? '' : CAST[who].color; }
}
function showScore() {
  const s = R.round.state, a = s.score.toLocaleString('en'), b = [s.level ? `วง ×${s.level + 1}` : '', s.combo > 2 ? `${s.combo} ติดกัน` : ''].filter(Boolean).join(' · ');
  if ($('score').textContent !== a) $('score').textContent = a;
  if ($('combo').textContent !== b) $('combo').textContent = b;
}

/* ---------- sizes ---------- */
let V = {};
/* the notes cross a band above the pads; its middle is the line, and there a treat's middle is exactly on the beat */
function hitBand(lane, pad, floor, d) {
  const treatZoom = Math.max(1, Math.round(Math.min(lane * 0.62, 104) / 17 * d)) / d, band = Math.round(treatZoom * 5.5 + 5), padTop = floor - pad + 8;
  return { treatZoom, band, padTop, line: padTop - band };
}
function resize() {
  const W = innerWidth, H = innerHeight, d = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
  const w = Math.min(W, Math.max(H < 520 ? 480 : 380, Math.min(H * 0.92, 860))), wide = (W - w) / 2 >= 150;
  const face = Math.max(1, Math.floor((H >= 950 ? 3 : H >= 760 ? 2 : 1.5) * d) / d), top = wide ? 0 : 62 + Math.round(45 * face), floor = H - roadOf(H), pad = Math.round(Math.max(104, Math.min(H * (wide ? 0.25 : 0.225), 220))), { treatZoom, band, padTop, line } = hitBand(w / 4, pad, floor, d);   // face: how big the guests are above the lanes
  V = { W, H, face, sh: floor, lamps: wide ? H * 0.1 : 62, floor, d, w, x: (W - w) / 2, lane: w / 4, top, pad, padTop, band, line, treatZoom, wide, zoom: Math.max(1, Math.round(Math.min(pad * 0.62, w / 4 * 0.85) / 44 * d)) / d };
  document.body.classList.toggle('wide', wide);
  document.documentElement.style.setProperty('--half', w / 2 + 'px');
  document.documentElement.style.setProperty('--road', H - floor + 'px');
  if (LES) lessonView(V); lanes = null;
}
let lanes = null;
addEventListener('resize', () => { if (typeof WAY !== 'undefined') resize(); });   // not before every file is here
const laneAt = x => { const i = Math.floor((x - V.x) / V.lane); return i < 0 || i > 3 ? (V.wide ? null : Math.max(0, Math.min(3, i))) : i; };
const mid = lane => V.x + (lane + 0.5) * V.lane;
const yAt = (us, now) => V.line - (us - now) / LOOK * (V.line - V.top);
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
/* the lanes: dark and straight, so the notes always stand out; the place shines through at the top on a narrow screen */
function paintLanes(dream) {
  const c = document.createElement('canvas'), p = c.getContext('2d'), { d } = V, dark = dream ? '#160e3e' : (PLACE[song.look] || PLACE.lantern).lane; c.width = canvas.width; c.height = canvas.height; p.scale(d, d);
  if (V.wide) { p.fillStyle = mixHex(dark, (PLACE[song.look] || PLACE.lantern).sky[1], 0.3); p.fillRect(V.x, 0, V.w, V.floor); }   // nothing shines through beside the towns
  const l = p.createLinearGradient(0, 0, 0, V.line); l.addColorStop(0, dark + (V.wide ? 'e4' : '70')); l.addColorStop(V.wide ? 0.25 : 0.2, dark + (V.wide ? 'f0' : 'e0')); l.addColorStop(0.75, dark + 'f0'); p.fillStyle = l; p.fillRect(V.x, 0, V.w, V.floor);
  for (let i = 0; i < 4; i++) { const m = p.createLinearGradient(0, V.line, 0, V.top), col = COLOR[animalOf(i)]; m.addColorStop(0, col + '38'); m.addColorStop(0.5, col + '00'); p.fillStyle = m; p.fillRect(V.x + i * V.lane, V.top, V.lane, V.line - V.top); }
  for (let i = 0; i <= 4; i++) { const m = p.createLinearGradient(0, V.top, 0, V.line); m.addColorStop(0, '#ffffff00'); m.addColorStop(1, '#ffffff38'); p.fillStyle = m; p.fillRect(V.x + i * V.lane - 1, V.top, 2, V.line - V.top); }
  return c;
}

/* ---------- the picture, worked out from the song time alone ---------- */
function draw(now) {
  const { d } = V, S = R && R.round.state;
  g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (!R || LES && !LES.L) return drawMenuScene();
  BEAT = chart.beatLen(now); if (!lanes || lanes.look !== song.look) { lanes = [paintLanes(false), paintLanes(true)]; lanes.look = song.look; }
  if (LES) return drawLesson(now, S);
  const dream = Math.min(smooth((now - R.dream) / 500000), smooth((R.dreamEnd - now) / 600000)), jolt = calm.matches || !cfg.shake ? 0 : Math.max(0, 1 - (now - R.shake) / 380000) ** 2;
  if (now >= R.shake && jolt > 0) g.translate(Math.sin(now / 9000) * 7 * jolt, Math.cos(now / 7000) * 5 * jolt);
  const c = R.round.asking(); R.light += ((S.level + (c && S.level < 4 ? c.lit / c.need * 0.8 : 0)) / 4 - R.light) * 0.04; V.menu = false; V.sh = V.floor;
  drawPlace(song.look, R.light, dream, now / 1e6, chart.beat(now)); if (R.fullAt != null) drawFireworks(chart.beat(now), R.fullAt, V.wide);
  drawStage(now, S);
  g.setTransform(1, 0, 0, 1, 0, 0); if (dream < 1) g.drawImage(lanes[0], 0, 0); if (dream > 0) { g.globalAlpha = dream; g.drawImage(lanes[1], 0, 0); g.globalAlpha = 1; } g.setTransform(d, 0, 0, d, 0, 0);
  drawEdges(now, S); drawWay(now); if (!V.wide) drawFaces(now, S); drawPops(now);

  g.save(); g.beginPath(); g.rect(V.x, V.top, V.w, V.floor - V.top); g.clip();
  for (const at of chart.barAt) if (at > now && at < now + LOOK) { g.fillStyle = '#ffffff1f'; g.fillRect(V.x, yAt(at, now) - 1, V.w, 2); }
  for (const nap of S.naps) if (nap.start < now + LOOK && nap.end > now && nap.state !== 'woken') drawBlanket(nap, now);
  drawAnswer(now, S); drawSolo(now, S); drawOwlDark(now); if (now < R.first) drawCount(now); for (const x of S.rolls) if (x.at < now + LOOK && x.at + x.len > now) drawCrossing(x, now);
  drawLine(now, S);
  g.beginPath(); g.rect(V.x, V.top, V.w, V.padTop - V.top + 14); g.save(); g.clip();   // a note that was missed sinks behind the pads
  drawPairs(now, S); for (const n of S.notes) if (n.at < now + LOOK * 1.1 && n.at + n.len > now - (n.grey ? 1000000 : 400000)) drawNote(n, now);
  drawTossed(now, S); g.restore();
  drawPads(now, S); drawFx(now); drawAnimals(now, S); drawRunners(now, S); if (R.wait) drawWait(); drawWords(now);
  g.restore(); drawLamps(now, S);
}
function drawBlanket(nap, now) {
  const x = V.x + V.lane + 5, w = V.lane * 2 - 10, y0 = Math.max(V.top, yAt(nap.end, now)), y1 = Math.min(V.line, yAt(nap.start, now));
  if (y1 <= y0) return;
  g.fillStyle = '#6652b8b0'; g.beginPath(); g.roundRect(x, y0, w, y1 - y0, 16); g.fill();
  g.save(); g.clip(); g.fillStyle = '#ffffff12';
  for (let i = 0; i < 9; i++) { const y = yAt(nap.start + (i + 0.5) * (nap.end - nap.start) / 9, now); g.fillRect(x, y - 5, w, 10); }
  g.restore();
}
/* two notes at one moment belong together: a bar of light from one to the other */
function drawPairs(now, S) {
  const L = S.notes; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; if (a.at !== b.at || a.grey || b.grey || a.state !== 'open' || b.state !== 'open' || a.at > now + LOOK || a.hop != null || b.hop != null) continue;
    const y = yAt(a.at, now), x0 = mid(Math.min(a.lane, b.lane)), x1 = mid(Math.max(a.lane, b.lane)), h = Math.max(4, Math.round(V.lane * 0.07)); g.globalAlpha = Math.min(seenOf(a, now), 0.9); g.fillStyle = '#190c28'; g.fillRect(x0, y - h / 2 - 2, x1 - x0, h + 4); g.fillStyle = FX.GOLD; g.fillRect(x0, y - h / 2, x1 - x0, h); g.globalAlpha = 1; }
}
function drawNote(n, now) {
  if (['hit', 'eaten', 'short'].includes(n.state)) return;
  if (n.grey) return drawAsked(n, now);
  const kind = animalOf(n.lane), missed = n.state === 'missed', pic = treat(kind, missed);
  const z = V.treatZoom, w = pic.width * z, h = pic.height * z;
  const hop = n.hop != null && !missed ? hopOf(n, now) : null, y = (n.state === 'held' ? V.line : yAt(n.at, now)) - (hop ? hop.up : 0), x = hop ? hop.x : mid(n.lane), seen = n.state === 'held' || missed ? 1 : seenOf(n, now); if (seen <= 0) return;
  g.globalAlpha = missed ? clamp01(1 - (now - n.at) / 420000) : seen;
  if (n.hold) {
    const y0 = yAt(n.at + n.len, now), l = g.createLinearGradient(0, y0, 0, y), col = missed ? '#8c859c' : COLOR[2];
    if (y > y0) { l.addColorStop(0, col + '66'); l.addColorStop(1, col + 'dd'); g.fillStyle = l; g.beginPath(); g.roundRect(x - w * 0.2, y0, w * 0.4, y - y0, 10); g.fill(); }
  }
  if (n.state !== 'held') {
    if (!missed) { const gold = n.asked != null && answering(n); g.globalAlpha = (gold ? 1 : 0.7) * seen; g.drawImage(glow(gold ? FX.GOLD : COLOR[kind]), x - w, y - w, w * 2, w * 2); g.globalAlpha = seen; }
    if (hop) drawLily(n, now, z);
    g.drawImage(pic, x - w / 2, y - h / 2, w, h); if (n.solo && !missed) drawOwn(n, now, x, y, w);
    if (hop && hop.gone < 1) { const f = riderPic(hop.air ? 1 : 0), q = z * 0.92, off = hop.gone * V.lane * 0.3 * (n.hop < n.lane ? 1 : -1); g.globalAlpha = seen * (1 - hop.gone); g.drawImage(f, x + off - f.width * q / 2, y - h * 0.22 - f.height * q, f.width * q, f.height * q); }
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
    const free = S && S.calls.some(c => c.solo && now > c.start - 100000 && now < c.stop), beat = free && !calm.matches ? 1 - ((chart.beat(now) % 1) + 1) % 1 : free ? 0.5 : 0;   // in a solo every pad calls, on the beat
    const bad = R ? clamp01((now - R.bad[i]) / 420000) : 1, shake = bad < 1 && !calm.matches ? Math.sin(bad * 26) * 4 * (1 - bad) : 0;
    pad(V.x + i * V.lane + gap + shake, V.lane - gap * 2, COLOR[animalOf(i)], on && bad >= 1, bad);
    if (free) { g.globalAlpha = 0.15 + 0.4 * beat; g.strokeStyle = FX.GOLD; g.lineWidth = 4; g.beginPath(); g.roundRect(V.x + i * V.lane + gap + 2, V.padTop + 2, V.lane - gap * 2 - 4, h - 4, 16); g.stroke(); g.globalAlpha = 1; }
  }
  if (byKeys()) {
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
  return poseOf(k, chart.beat(now), j && { ...j, t: (now - j.at) / BEAT }, (V.floor - 16 - V.padTop) / V.zoom);
}
function sprite(row, col, x, foot, face, p = STILL) {
  const w = 48 * V.zoom, h = 44 * V.zoom, up = p.y * V.zoom, snap = v => Math.round(v * V.d) / V.d, near = 1 - Math.min(0.5, p.y / 60);
  g.globalAlpha = 0.3 * near; g.fillStyle = '#12081c'; g.beginPath(); g.ellipse(x, V.floor - 18, w * 0.3 * near * (1 + p.squash), 4 * V.zoom * near, 0, 0, 7); g.fill(); g.globalAlpha = 1;
  g.save(); g.translate(snap(x), snap(foot - up)); g.rotate(p.tilt); g.scale(face * p.spin * (1 + p.squash), 1 - p.squash); drawPet(g, row, col, -w / 2, -h, V.zoom); g.restore();
}
/* what was tapped is caught in the air: from the line it goes down into the mouth, never up among the notes.
   x, y: the mouth. keep: the dog still has to bring it back; otherwise it is swallowed */
function drawCaught(k, now, x, y, keep) {
  const c = R.catches[k]; if (!c) return;
  const t = (now - c.at) / BEAT, pic = treat(k), big = V.treatZoom, fly = calm.matches ? 1 : smooth(t / 0.24), gone = keep ? 0 : smooth((t - 0.8) / 0.2); if (gone >= 1) return;
  const z = (big + (V.zoom - big) * fly) * (1 - gone * 0.8), cx = mid(c.lane) + (x - mid(c.lane)) * fly, from = V.line, cy = from + (y - from) * fly;
  g.drawImage(pic, cx - pic.width * z / 2, cy - pic.height * z / 2, pic.width * z, pic.height * z);
}
/* paws in the air while all three turn around, ears down for a moment after a slip */
const cheers = (k, now) => { const j = R.jumps[k]; return j && j.spin && now >= j.at && now - j.at < (MOVES.JUMP + 0.4) * BEAT; };
function animal(k, row, col, x, foot, face, p, now) { const mood = cheers(k, now) ? 0 : now - R.oops[k] < 460000 && now >= R.oops[k] ? 1 : -1; if (mood < 0 || !poses.naturalWidth) sprite(row, col, x, foot, face, p); else sprite(8 + k, mood, x, foot, face, p); }
const mouth = (p, x, foot, face, mx, my) => [x + face * p.spin * mx * V.zoom, foot - (p.y + my * (1 - p.squash)) * V.zoom];
function drawAnimals(now, S) {
  if (!pets.complete || !pets.naturalWidth) return;
  const foot = V.floor - 16, beat = calm.matches ? 0 : chart.beat(now), step = k => ((Math.floor((beat / 2 + k) * 8) % 8) + 8) % 8;
  const shake = k => !calm.matches && now - R.oops[k] < 300000 ? Math.sin(now / 24000) * 4 : 0;

  /* cat: goes to the lane of the next note, or lies across both when asleep */
  const nap = S.naps.find(n => now >= n.start - 140000 && now < n.end && (n.state === 'ahead' || n.state === 'asleep')), center = V.x + V.lane * 2;
  if (nap) {
    const breath = calm.matches ? 0 : Math.sin(now / 420000) * 0.025;
    const c = S.calls.find(c => c.bar === nap.bar), at = c ? mid(1) : center;   // the cat makes room for the one who asks
    sprite(6, 0, at, foot + 7 * V.zoom, 1, { ...STILL, squash: -breath });
    if (c) { const who = castAt((c.who < 0 ? S.level : c.who) % 4), come = smooth((now - nap.start + 140000) / 300000), note = noteAt(askedIn(nap.bar), now, BEAT); g.drawImage(glow(CAST[who].color), mid(2) - 34 * V.zoom, foot - 46 * V.zoom, 68 * V.zoom, 56 * V.zoom); drawGuest(who, mid(2), foot + (1 - come) * 50 * V.zoom, V.zoom, beat, 1, { note, jump: hopOn(note, 0.7), room: (V.floor - 16 - V.padTop) / V.zoom }); }
    g.fillStyle = '#e8e0ff'; for (let i = 0; i < 3; i++) { const u = calm.matches ? 0.5 : ((now / 1900000 + i / 3) % 1 + 1) % 1; g.globalAlpha = Math.sin(Math.PI * u); g.font = `700 ${13 + u * 12}px Bai,sans-serif`; g.fillText('z', at + V.zoom * 12 + u * 16, foot - V.zoom * 16 - u * (V.pad * 0.34)); } g.globalAlpha = 1;
  } else {
    const list = S.notes.filter(n => !n.grey && (n.lane === 1 || n.lane === 2)), i = list.findIndex(n => n.at > now), next = list[i < 0 ? list.length - 1 : i] || { lane: 1.5 }, last = list[i < 0 ? list.length - 1 : Math.max(0, i - 1)] || next;
    const a = mid(last.lane), b = mid(next.lane), u = i <= 0 ? 1 : smooth((now - last.at) / Math.min(520000, Math.max(1, next.at - last.at))), woke = now - R.woke < 900000;
    const going = u < 1 && a !== b, p = pose(1, now), leap = going && !calm.matches ? Math.sin(Math.PI * u) * 13 : 0;   // from lane to lane it leaps
    if (woke) sprite(6, 3, center, foot + 7 * V.zoom, 1, { ...p, tilt: 0 });
    else { const q = { ...p, y: Math.max(p.y, leap) }, x = a + (b - a) * u + shake(1), face = b < a ? -1 : 1; if (going) sprite(3, step(0.3), x, foot, face, q); else animal(1, 2, step(0.3), x, foot, face, q, now); drawCaught(1, now, ...mouth(q, x, foot, face, going ? 15 : 11, 24), false); }
  }

  /* pig: chews its apple smaller and smaller while the lane is held */
  const eating = S.notes.find(n => n.state === 'held'), px = mid(3) + shake(2);
  if (eating) {
    const u = clamp01((now - eating.at) / (eating.len * RULES.HOLD_NEEDED)), chew = calm.matches ? 0 : Math.abs(Math.sin(chart.beat(now) * Math.PI * 2)) * 0.12, p = pose(2, now);
    sprite(4, 0, px, foot, 1, { ...p, squash: p.y > 0 ? p.squash : chew, tilt: p.tilt * 0.5 });   // munches and wiggles
    const pic = treat(2), z = V.zoom * 1.5, left = Math.ceil(pic.width * (1 - Math.floor(u * 4) / 4)), ax = mid(3) + V.lane * 0.42 - pic.width * z, ay = V.padTop + 6;
    if (left > 0) g.drawImage(pic, pic.width - left, 0, left, pic.height, ax + (pic.width - left) * z, ay, left * z, pic.height * z);
    g.fillStyle = '#12081c99'; g.beginPath(); g.roundRect(mid(3) - V.lane * 0.4, V.floor - 14, V.lane * 0.8, 6, 3); g.fill();
    g.fillStyle = u >= 1 ? INK : COLOR[2]; g.beginPath(); g.roundRect(mid(3) - V.lane * 0.4, V.floor - 14, V.lane * 0.8 * Math.max(0.04, u), 6, 3); g.fill();
  } else animal(2, 4, step(0.6), px, foot, 1, pose(2, now), now);

  /* dog: with something in its mouth it runs, and is there exactly when the note comes back */
  const home = mid(0), f = S.fetches.filter(f => !f.done).pop(), done = S.fetches.filter(f => f.done).pop();
  const placeOf = f => f.grey ? home + V.lane * 0.42 : home;   // as far as the edge of the blanket
  if (f) {
    const u = clamp01((now - f.from.at) / (f.at - f.from.at)), before = S.fetches[S.fetches.indexOf(f) - 1], from = before && f.at - before.at <= BEAT * 1.01 ? placeOf(before) : home, to = placeOf(f), out = f.grey || from !== to ? 0 : V.lane * 0.3;
    const x = from + (to - from) * smooth(u / 0.85) + Math.sin(Math.PI * u) * out, face = to < from || (out && u > 0.5) ? -1 : 1, bob = calm.matches ? 0 : Math.abs(Math.sin(u * Math.PI * 3)) * 5, lean = calm.matches ? 0 : Math.cos(u * Math.PI * 6) * 0.09 * face, p = pose(0, now), up = Math.max(bob / V.zoom, p.y);   // leaps off, then gallops
    sprite(1, ((Math.floor(now / 62000) % 8) + 8) % 8, x, foot, face, { ...p, y: up, tilt: lean });
    drawCaught(0, now, ...mouth({ ...p, y: up }, x, foot, face, 13, 23), true);
  } else {
    const from = done ? placeOf(done) : home, back = done && from !== home ? smooth((now - done.at) / 700000) : 1;
    const x = from + (home - from) * back + shake(0), face = back < 1 ? -1 : 1, p = pose(0, now); if (back < 1) sprite(1, step(0), x, foot, face, p); else animal(0, 0, step(0), x, foot, face, p, now); if (!done || R.catches[0] && R.catches[0].at > done.at) drawCaught(0, now, ...mouth(p, x, foot, face, 10, 23), false);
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
  const reach = fxReach(V.lane, V.line - V.top, LOOK, BEAT), px = Math.max(2, Math.round(V.lane / 48)), padTop = V.padTop, padH = V.pad - 16;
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
  const n = Math.ceil((R.first - now) / BEAT); if (n > 4) return;
  g.globalAlpha = 1 - clamp01((n * BEAT + now - R.first) / BEAT) * 0.7; g.fillStyle = INK; g.font = `700 ${Math.min(130, V.w * 0.24)}px Bai,sans-serif`; g.fillText(String(n), V.x + V.w / 2, V.top + (V.line - V.top) * 0.4); g.globalAlpha = 1;
}

/* ---------- the loop ---------- */
let frames = [], broken = false;
/* a picture drawn now is seen about one and a half frames later, so it shows that moment */
const screenLag = () => frames.length < 10 ? 20 : Math.min(30, 1.5 * (frames[frames.length - 1] - frames[0]) / (frames.length - 1));
function step() {
  if (!R || R.over || R.paused) return;
  if (!R.locked) {   // during the count-in the clock settles, then it stays put for the whole round
    R.clocks.push(Sound.heardMs(R.t0)); const s = R.clocks.slice(-41).sort((a, b) => a - b); R.zeroMs = s[s.length >> 1];
    if (songAt(performance.now()) > R.settleUntil) R.locked = true;
  }
  if (Sound.ctx.state !== 'running') return pause();
  if (waitFor(songAt(performance.now()))) return;
  feedBand(); if (LES) lessonStep(songAt(performance.now()));
  for (const x of R.round.state.rolls) if (!x.told && songAt(performance.now()) > x.at - BEAT * 2) { x.told = true; tell('เป็ดมาแล้ว รัวช่องกลาง!', 1, 6); }
  R.round.advance(songAt(performance.now()) - syncMs * 1000 - LATE_INPUT); events();
  if (R.story && performance.now() > R.story) tell('');
  if (LES) return lessonEnd(songAt(performance.now())); if (songAt(performance.now()) > chart.endUs + 1100000) finish();
}
function frame() {
  requestAnimationFrame(frame);
  const t = performance.now(); frames.push(t); while (frames[0] < t - 1000) frames.shift();
  try { if (ARC.x) boardDraw(t); step(); feedPreview(); feedBgm(); if (PAW.freeze == null) draw(R ? songAt(performance.now() + screenLag()) : 0); }
  catch (e) { if (!broken) { broken = true; console.error(e); } }   // one bad frame must not stop the game
  if (DEBUG && R) { const x = R.round.result(); $('debug').hidden = false; $('debug').textContent = `ภาพ/วินาที ${frames.length}\nแตะห่าง (กลาง) ${(x.median / 1000).toFixed(0)} ms\nปรับเวลา ${syncMs} ms\nความหน่วงเสียง ${((Sound.ctx.outputLatency || 0) * 1000).toFixed(0)} ms\nตรงมาก ${x.perfect}/${x.hit}/${x.notes}\nคาบ ${x.fetched} ฝัน ${x.dreams}/${x.slept}/${x.naps} ตอบ ${x.answered}/${x.calls}\nหมู ${x.eaten}/${x.pigNotes}`; }
}
