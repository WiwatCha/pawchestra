/* The music of the first page and of the story, and the small sounds of buttons. One tune of the game's own, played by the band in a different mood for every scene.
   It goes on by itself: every frame looks at the page that is open and at what should be heard there. */
'use strict';
/* a tune: words of note and length in beats, - is a rest. Bars of four */
const PAW_A = 'g5 .5 e5 .5 g5 .5 e5 .5 c6 1 g5 1 | a5 .5 f5 .5 a5 .5 f5 .5 c5 1 - 1 | b4 .5 d5 .5 f5 .5 d5 .5 g5 1 f5 1 | e5 .5 g5 .5 e5 .5 d5 .5 c5 1 - 1';
const PAW_B = 'g5 .5 e5 .5 g5 .5 e5 .5 c6 1 g5 1 | a5 .5 f5 .5 a5 .5 f5 .5 d6 1 c6 1 | d5 .5 e5 .5 f5 .5 g5 .5 a5 .5 b5 .5 g5 1 | c6 1 g5 .5 e5 .5 c5 1 - 1';
const PAW_C = 'c6 1.5 b5 .5 a5 1 e5 1 | g5 1.5 e5 .5 b4 2 | a5 .5 g5 .5 f5 .5 e5 .5 f5 1 a5 1 | g5 .5 a5 .5 b5 .5 d6 .5 g5 1 - 1';
const SNEAK = 'a4 .5 - .5 c5 .5 - .5 e5 .5 d#5 .5 e5 .5 - .5 | f5 .5 e5 .5 d5 .5 - .5 b4 .5 - .5 d5 .5 - .5 | c5 .5 - .5 a4 .5 - .5 c5 .5 b4 .5 a4 .5 - .5 | g#4 .5 - .5 b4 .5 - .5 e4 1 - 1';
const SNEAK2 = 'a4 .5 - .5 c5 .5 - .5 e5 .5 d#5 .5 e5 .5 - .5 | g5 .5 f5 .5 d5 .5 - .5 f5 .5 - .5 a5 .5 - .5 | e5 .5 d#5 .5 e5 .5 c5 .5 b4 .5 a4 .5 g#4 .5 b4 .5 | a4 1 - 1 a3 1 - 1';
const SONGBOOK = { paw: { tune: [PAW_A, PAW_B, PAW_C, PAW_B], chords: 'C F G C C F G C Am Em F G C F G C' }, short: { tune: [PAW_A, PAW_B], chords: 'C F G C C F G C' }, sneak: { tune: [SNEAK, SNEAK2], chords: 'Am Dm Am E Am Dm Am Am' } };
/* the moods: loud, so that all are about equally so · tempo · up: half tones · lead: who plays the tune, how loud · style: what goes on below it */
const MOODS = {
  title: { loud: 1.3, song: 'paw', bpm: 108, lead: [['flute', 0.24], ['mar', 0.2]], style: 'bounce', jokes: true },
  0: { loud: 2, song: 'short', bpm: 96, up: -2, lead: [['acc', 0.2]], style: 'bounce' },
  1: { loud: 1.8, song: 'short', bpm: 66, up: 5, lead: [['bell', 0.26]], style: 'lullaby' },
  2: { loud: 1.7, song: 'sneak', bpm: 112, lead: [['pizz', 0.42]], style: 'sneak' },
  3: { loud: 1.6, song: 'short', bpm: 100, lead: [['flute', 0.2], ['acc', 0.16]], style: 'bounce', wrong: true },
  4: { loud: 1.6, song: 'short', bpm: 116, up: 2, lead: [['brass', 0.17], ['bell', 0.15]], style: 'grand' },
  5: { loud: 1.2, song: 'paw', bpm: 150, lead: [['flute', 0.22], ['mar', 0.2]], style: 'march', jokes: true }
};
const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, midiOf = w => NOTE[w[0]] + (w[1] === '#' ? 1 : 0) + 12 * (+w[w.length - 1] + 1);
/* [{ at: beats, f(t, sec) }] in order, and how many beats it takes. sec: the length of a beat */
function bgmParts(mood) {
  const M = MOODS[mood], B = SONGBOOK[M.song], up = M.up || 0, S = Sound, list = [], add = (at, f) => list.push({ at, f }), chords = B.chords.split(' ');
  const wobble = n => M.wrong ? [0, 0, 1, 0, -1, 0, 0, 2, 0, 0, -1][n % 11] : 0; let at = 0, n = 0;
  for (const w of B.tune.join(' ').replace(/\|/g, ' ').trim().split(/\s+(?=[a-g-])/)) {
    const [name, long] = w.split(/\s+/), len = +long; if (name !== '-') { const midi = midiOf(name) + up, k = n++; for (const [i, [part, amp]] of M.lead.entries()) add(at + (M.wrong ? [0, 0.06, 0, 0.14, 0.02][(k + i * 2) % 5] : 0), (t, sec) => S.note(part, midi + wobble(k + i * 5), t, Math.max(0.12, len * sec * (part === 'pizz' ? 0.5 : 0.86)), amp)); } at += len;
  }
  const beats = chords.length * 4;
  chords.forEach((c, bar) => {
    const root = NOTE[c[0].toLowerCase()] + up, minor = c[1] === 'm', tones = [0, minor ? 3 : 4, 7], b = bar * 4, near = (x, low) => low + (((root + x - low) % 12) + 12) % 12, chord = (at, part, amp, long) => tones.forEach(x => add(at, (t, sec) => S.note(part, near(x, 60), t, long * sec, amp))), low = (at, x, amp, long = 0.6) => add(at, (t, sec) => S.note('tuba', near(x, 36), t, long * sec, amp)), hit = (at, name, amp) => add(at, t => S.hit(name, t, amp));
    if (M.style === 'bounce') { low(b, 0, 0.3); low(b + 2, 7, 0.26); chord(b + 1, 'pizz', 0.14, 0.5); chord(b + 3, 'pizz', 0.14, 0.5); for (let k = 0; k < 8; k++) hit(b + k / 2, 'shaker', k % 2 ? 0.12 : 0.06); hit(b + 1, 'wood', 0.12); hit(b + 3, 'wood', 0.12); if (bar % 4 === 3) { hit(b + 3.5, 'wood', 0.16); hit(b + 3.75, 'wood', 0.12); } }
    if (M.style === 'lullaby') { for (let k = 0; k < 8; k++) add(b + k / 2, (t, sec) => S.note('harp', near(tones[[0, 1, 2, 1][k % 4]], k % 4 === 2 ? 60 : 55), t, 1.6 * sec, k % 2 ? 0.13 : 0.18)); add(b, (t, sec) => S.note('str', near(0, 43), t, 3.8 * sec, 0.09)); }
    if (M.style === 'sneak') { low(b, 0, 0.26, 0.35); low(b + 1.5, 7, 0.16, 0.25); low(b + 2, 0, 0.24, 0.35); hit(b + 1, 'wood', 0.16); hit(b + 3, 'wood', 0.16); hit(b + 3.5, 'wood', 0.1); for (let k = 0; k < 4; k++) hit(b + k, 'stick', 0.07); }
    if (M.style === 'grand') { chord(b, 'str', 0.12, 3.8); low(b, 0, 0.26, 0.9); low(b + 2, 7, 0.22, 0.9); for (const k of [0, 0.75, 1, 2, 2.75, 3]) hit(b + k, 'snare', 0.07); hit(b, 'kick', 0.3); hit(b + 2, 'kick', 0.24); if (bar % 4 === 0) hit(b, 'cym', 0.1); }
    if (M.style === 'march') { for (const k of [0, 1, 2, 3]) { low(b + k, k % 2 ? 7 : 0, 0.26, 0.5); chord(b + k + 0.5, 'pizz', 0.13, 0.4); hit(b + k, 'kick', 0.26); hit(b + k + 0.5, 'hat', 0.09); } hit(b + 1, 'clap', 0.12); hit(b + 3, 'clap', 0.12); if (bar % 4 === 3) [3, 3.25, 3.5, 3.75].forEach((k, i) => hit(b + k, 'snare', 0.08 + i * 0.03)); }
    /* in the rest at the end of a line somebody has a word to say */
    if (M.jokes && bar % 4 === 3) add(b + 3, t => [() => S.sample('voices', 'bark', t, 0.2), () => S.sample('voices', 'mew', t, 0.2), () => { S.note('tuba', 50, t, 0.1, 0.3); S.note('tuba', 57, t + 0.12, 0.14, 0.3); }, () => S.sample('voices', 'bark', t, 0.2, { semi: 4 })][(bar - 3) / 4 % 4]());
  });
  return { list: list.sort((a, b) => a.at - b.at), beats };
}

/* ---------- it plays by itself ---------- */
const BGM = { key: null, bus: null, list: [], beats: 1, i: 0, lap: 0, t0: 0, sec: 1 };
const bgmWant = () => { const on = document.body.dataset.page; return cfg.music === false || document.hidden ? null : on === 'title' || on === 'saves' && saveFrom === 'title' ? 'title' : on === 'tale' && TALE ? TALE.i : null; };
/* a way to the speakers that Sound.stop() does not close */
function ownBus(level) { const x = Sound.ctx.createGain(); x.gain.value = level; x.connect(Sound.out); return x; }
function into(bus, f) { const was = Sound.into; Sound.into = bus; try { f(); } finally { Sound.into = was; } }
function bgmStop(slow = 0.12) { const b = BGM.bus; BGM.key = BGM.bus = null; if (b) { b.gain.setTargetAtTime(0, Sound.now(), slow); setTimeout(() => b.disconnect(), slow * 8000 + 50); } }
function feedBgm() {
  if (!Sound.ctx || Sound.ctx.state !== 'running') return; const want = bgmWant(); if (want !== BGM.key) bgmStop(); if (want == null || !loaded) return; const now = Sound.now();
  if (BGM.key == null) { const p = bgmParts(want); Object.assign(BGM, { key: want, bus: ownBus(cfg.band * 0.9 * MOODS[want].loud), list: p.list, beats: p.beats, i: 0, lap: 0, sec: 60 / MOODS[want].bpm, t0: now + (want === 'title' ? 0.1 : 0.35) }); Sound.wet(want === 1 ? 0.3 : 0.16); }
  for (let n = 0; n < 200; n++) { const x = BGM.list[BGM.i], t = BGM.t0 + (BGM.lap * BGM.beats + x.at) * BGM.sec; if (t > now + 0.35) break; if (t > now - 0.08) into(BGM.bus, () => x.f(t, BGM.sec)); if (++BGM.i >= BGM.list.length) { BGM.i = 0; BGM.lap++; } }
}
/* where the ear is in the tune, in beats, so that the picture moves with it. null: it does not play */
const bgmBeat = () => BGM.key == null || !BGM.bus ? null : Math.max(0, (Sound.now() - BGM.t0 - (Sound.ctx.outputLatency || 0)) / BGM.sec);

/* ---------- small sounds ---------- */
const run = (part, notes, gap, amp, long = 0.3) => t => notes.forEach((n, i) => Sound.note(part, n, t + i * gap, long, amp));
const SFX = {
  tap: t => { Sound.note('mar', 84, t, 0.15, 0.3); Sound.hit('stick', t, 0.1); }, back: run('mar', [79, 72], 0.06, 0.28, 0.15), page: t => { Sound.note('mar', 79, t, 0.15, 0.26); Sound.note('mar', 84, t + 0.06, 0.15, 0.26); },
  start: t => { run('mar', [72, 76, 79, 84, 88], 0.055, 0.34)(t); Sound.note('bell', 96, t + 0.28, 0.6, 0.3); Sound.sample('voices', 'bark', t + 0.3, 0.3, { semi: 2 }); }, open: run('harp', [67, 72, 76, 79], 0.05, 0.3), hat: t => { Sound.note('pizz', 67, t, 0.2, 0.4); Sound.note('pizz', 79, t + 0.07, 0.2, 0.4); },
  save: t => { run('bell', [79, 84, 88, 91], 0.08, 0.3, 0.6)(t); Sound.sample('voices', 'purr', t + 0.2, 0.3, { dur: 0.7 }); }, load: run('harp', [60, 64, 67, 72, 76, 79, 84], 0.05, 0.32, 0.6), gone: run('tuba', [55, 54, 48], 0.13, 0.4, 0.14), no: run('tuba', [46, 46], 0.12, 0.36, 0.09),
  drop: k => t => Sound.note('mar', [60, 62, 64, 67, 69, 72, 74, 76, 79, 84][k], t, 0.2, 0.24), pop: k => t => { Sound.note('pizz', 60 + k * 5, t, 0.2, 0.36); Sound.note('pizz', 72 + k * 5, t + 0.05, 0.2, 0.3); }, quack: t => { Sound.note('acc', 63, t, 0.07, 0.3); Sound.note('acc', 60, t + 0.12, 0.1, 0.3); }, peep: run('flute', [96, 98], 0.09, 0.16, 0.06), flutter: t => { for (let i = 0; i < 9; i++) Sound.hit('tri', t + i * 0.09, 0.025 + 0.004 * i); Sound.note('bell', 91, t, 0.3, 0.1); }, sniff: run('flute', [79, 82, 86], 0.16, 0.13, 0.12)
};
let sfxBus = null;
/* plays one, now or as soon as the browser lets us. Nothing waits longer than a moment */
function sfx(name, k) {
  const f = k == null ? SFX[name] : SFX[name](k), go = () => { if (!loaded) return; if (!sfxBus) sfxBus = ownBus(1); sfxBus.gain.value = cfg.tap; into(sfxBus, () => f(Sound.now() + 0.005)); }, asked = performance.now();
  if (Sound.ctx && Sound.ctx.state === 'running') go(); else if (navigator.userActivation ? navigator.userActivation.isActive : true) wake().then(ok => ok && performance.now() - asked < 400 && go());
}
/* letters that are being written tick quietly; hush() ends that */
let quill = null;
function hush() { if (quill) { quill.gain.setTargetAtTime(0, Sound.now(), 0.02); const q = quill; setTimeout(() => q.disconnect(), 300); quill = null; } }
function scribble(count, gap, voice, from = 0) {
  if (!loaded || !Sound.ctx || Sound.ctx.state !== 'running') return; hush(); quill = ownBus(cfg.tap); const t = Sound.now() + 0.03 + from, low = [64, 72, 60][voice] || 67;
  into(quill, () => { for (let i = 0; i < count; i += 3) Sound.note('pizz', low + [0, 4, 2, 7, 5][(i * 7 + count) % 5], t + i * gap, 0.06, 0.13); });
}
/* every button makes a sound of its own kind. Not in a round and not in a lesson: there only the song is heard */
const QUIET = new Set(['start', 'taleNext', 'taleBack', 'quit', 'go', 'daily', 'again', 'resume', 'pianoTry', 'tuneNow', 'tuneAgain', 'music']), KIND = { taleSkip: 'back', toEnd: 'back', other: 'back', leave: 'back', toTitle: 'back', toTale: 'open', toHats: 'open', toOptions: 'open', toSaves: 'open', toSaves2: 'open' };
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button,input[type=checkbox]'), on = document.body.dataset.page; if (!b || b.disabled || on === 'hud' || on === 'lesson' || on === 'tune' || QUIET.has(b.id) || b.dataset.sfx === 'own' || b.classList.contains('song')) return; sfx(b.closest('#hats') ? 'hat' : b.classList.contains('back') ? 'back' : KIND[b.id] || 'tap'); }, true);
