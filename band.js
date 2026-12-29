/* The orchestra: what the band plays under the player, and who plays it.
   The three friends always have a soft piano, chords and a shaker. Every guest musician who got its answer (rules.js: calls)
   adds one part of the arrangement: 1 the frog's drums and marimba · 2 the ducks' flutes · 3 the owl's strings · 4 the bear's tuba, bells and choir.
   No player state is kept here: bandParts() is a list of moments, each with the guest it needs: 0 nobody, 1 to 4 as above. */
'use strict';
const CAST = [
  { id: 'frog', name: 'กบ', color: '#a9ec84', join: 'กบเข้าวงแล้ว!', last: 'กบมาแล้ว ครบวง!' },
  { id: 'duck', name: 'เป็ด', color: '#ffe27a', join: 'เป็ดเข้าวงแล้ว!', last: 'เป็ดมาแล้ว ครบวง!' },
  { id: 'owl', name: 'นกฮูก', color: '#d9b8ff', join: 'นกฮูกเข้าวงแล้ว!', last: 'นกฮูกมาแล้ว ครบวง!' },
  { id: 'bear', name: 'หมี', color: '#ffb98a', join: 'หมีเข้าวงแล้ว!', last: 'หมีมาแล้ว ครบวง!' }
];
/* drums, sixteen steps to a bar of four (twelve to a bar of three): x loud, o soft */
const GROOVES = {
  pop: { kick: ['x.......x.x.....', 0.5], snare: ['....x.......x...', 0.3], hat: ['x.o.x.o.x.o.x.o.', 0.16] },
  lullaby: { kick: ['x.......x.......', 0.36], wood: ['....x.......x...', 0.2], tri: ['x...............', 0.16], tamb: ['..o...o...o...o.', 0.16] },
  march: { kick: ['x.......x.......', 0.5], march: ['....x..x....x.xx', 0.3], hat: ['..x...x...x...x.', 0.16] },
  fair: { kick: ['x.....x.x.......', 0.5], clap: ['....x.......x...', 0.26], tri: ['x.......x.......', 0.2], wood: ['..x..x....x..x..', 0.2] },
  sleigh: { jing: ['x.o.x.o.x.o.x.o.', 0.26], kick: ['x.......x.......', 0.44], clap: ['....x.......x...', 0.2] },
  waltz: { kick: ['x...........', 0.46], hat: ['....x...x...', 0.2], tamb: ['....x...x.o.', 0.18] },
  taiko: { taiko: ['x.....x.x.......', 0.62], wood: ['............x.x.', 0.2] },
  'music box': { tri: ['x...........', 0.15], kick: ['x...........', 0.26], wood: ['........o...', 0.16] },
  ballet: { timp: ['x...............', 0.4], tamb: ['........x...o...', 0.18], hat: ['..o...o...o...o.', 0.1] },
  creep: { timp: ['x...x...x...x...', 0.4], march: ['..o...o...o...o.', 0.22], hat: ['x.x.x.x.x.x.x.x.', 0.1] },
  polka: { kick: ['x...x...x...x...', 0.46], open: ['..x...x...x...x.', 0.15], snare: ['..x...x...x...x.', 0.2] },
  gallop: { kick: ['x...x...x...x...', 0.46], march: ['x.xxx.xxx.xxx.xx', 0.22], hat: ['..x...x...x...x.', 0.14] }
};
/* who doubles the melody, who breaks the chords, per place */
const COLOURS = {
  lantern: { lead: 'flute', arp: 'mar', wet: 0.14 }, aurora: { lead: 'bell', arp: 'harp', wet: 0.24 }, sakura: { lead: 'flute', arp: 'koto', wet: 0.18 },
  forest: { lead: 'flute', arp: 'harp', wet: 0.34 }, fair: { lead: 'acc', arp: 'mar', wet: 0.1 }, hall: { lead: 'flute', arp: 'harp', wet: 0.36 }
};
const COLOUR_AMP = { flute: 0.27, bell: 0.3, acc: 0.22, mar: 0.24, harp: 0.26, koto: 0.24 };

/* the phrase a guest plays while the cat sleeps, each in its own voice; 4: all of them together */
function askWith(who, midi, t, dur) {
  const S = Sound, low = midi - 12 * Math.ceil(Math.max(0, midi - 60) / 12), high = midi < 66 ? midi + 12 : midi;
  if (who === 0 || who === 4) { S.note('mar', midi, t, Math.max(0.5, dur), who ? 0.3 : 0.48); S.hit('toml', t, who ? 0.1 : 0.15); }
  if (who === 1 || who === 4) S.note('flute', high, t, Math.max(0.18, dur * 0.94), who === 4 ? 0.18 : 0.38);
  if (who === 2) { S.note('str', high, t, Math.max(0.2, dur * 0.96), 0.48); S.note('pizz', high, t, 0.4, 0.36); }
  if (who === 3 || who === 4) { S.note('tuba', low - 12, t, Math.max(0.2, dur * 0.9), who === 4 ? 0.2 : 0.36); S.note('brass', low, t, Math.max(0.18, dur * 0.9), who === 4 ? 0.16 : 0.24); }
}
/* [{ us, level, f(t) }], in order. t is the time on the audio clock. count: sticks before the start · lead: beats at the start where nobody plays yet, counted too
   who(bar): which guest asks in that nap */
function bandParts(chart, look, { count = 0, lead = 0, tune = 0, who = bar => Math.min(4, chart.naps.indexOf(bar)) } = {}) {
  const list = [], us = chart.us, C = COLOURS[look] || COLOURS.lantern, hush = look === 'hall' ? 0.78 : 1,   // the big theatre echoes by itself
     N = chart.beats, S = Sound;
  const guest = (part, midi, t, dur, amp) => S.note(part, midi, t, dur, amp * 0.8 * hush);   // the guests stay behind the player's own piano
  const add = (at, level, f) => list.push({ us: at, level, f }), sec = (a, b) => (us(a + b) - us(a)) / 1e6;
  for (let i = 1; i <= count; i++) add(-i * chart.beatUs, 0, t => S.hit('stick', t, 0.5)); for (let i = 0; i < lead; i++) add(us(i), 0, t => S.hit('stick', t, 0.5));
  for (const n of chart.asked) list.push({ us: n.at, level: 0, ask: true, f: t => askWith(who(n.bar), n.tone, t, n.len / 1e6) });

  /* always: chords, bass, shaker, and the notes the player does not get */
  for (const h of chart.chords) {
    const third = h.kind === 'm' ? 3 : 4, tones = h.kind === '5' ? [0, 7] : [0, third, 7], len = h.len / 1e6;
    tones.forEach((iv, i) => { const midi = 48 + (h.root + iv) % 12; add(h.at, 0, t => { S.note('chord', midi, t + i * 0.012, len * 0.95, 0.16); S.note('pad', midi + 12, t, len - 0.05, 0.045); }); });
    add(h.at, 0, t => S.note('bass', 36 + h.root, t, len * 0.9, 0.16));

    /* 3: strings, close together and never far from the last chord · 1: broken chords on the marimba, or what the place has */
    tones.forEach(iv => { const midi = 55 + (h.root + iv - 55 + 120) % 12; add(h.at - 50000, 3, t => guest('str', midi, t, len, 0.17)); });
    add(h.at - 50000, 3, t => guest('str', 43 + (h.root - 43 + 120) % 12, t, len, 0.15));
    const steps = Math.round(h.beats * 2);
    for (let k = 0; k < steps; k++) { const midi = 60 + h.root % 12 + tones[[0, 1, 2, 1][k % 4] % tones.length] + (k % 4 === 2 ? 0 : 12 * (k % 8 > 3 ? 1 : 0)); add(us(h.beat + k / 2), 1, t => guest(C.arp, midi, t, sec(h.beat, 0.9), COLOUR_AMP[C.arp] * (k % 2 ? 0.7 : 1))); }

    /* 4: tuba on one and three, plucked strings between, the choir above */
    for (let k = 0; k < h.beats; k++) {
      const low = 34 + (h.root + (k % 2 && h.beats > 1 ? 7 : 0) - 34 + 120) % 12;
      if (N === 3 ? k === 0 : k % 2 === 0 || h.beats < 3) add(us(h.beat + k), 4, t => guest('tuba', low, t, sec(h.beat, 0.8), 0.24));
      tones.forEach(iv => add(us(h.beat + k + 0.5), 4, t => guest('pizz', 60 + (h.root + iv) % 12, t, 0.5, 0.11)));
    }
    tones.forEach(iv => { const midi = 64 + (h.root + iv - 64 + 120) % 12; add(h.at - 80000, 4, t => guest('choir', midi, t, len, 0.1)); });
  }
  for (const n of chart.soft) if (!n.asked) add(n.at, 0, t => S.note('key', n.tone, t, n.len / 1e6, n.low ? 0.13 : n.tune ? 0.42 : 0.22));
  if (tune) for (const n of chart.tune) add(n.at, 0, t => S.note('key', n.tone, t, n.len / 1e6, tune));
  for (let b = 0; b < chart.bars * N; b += 0.5) add(us(b), 0, t => S.hit('shaker', t, b % 1 ? 0.09 : 0.05));

  /* 1: and the drums, with a turn at the end of every fourth bar */
  const G = GROOVES[chart.groove] || (N === 3 ? GROOVES.waltz : GROOVES.pop), steps = N * 4;
  for (let bar = 0; bar < chart.bars; bar++) {
    const turn = bar % 4 === 3 && N === 4 && !/lullaby|music box|ballet|taiko/.test(chart.groove), last = bar === chart.bars - 1;
    for (const [name, [row, amp]] of Object.entries(G)) for (let k = 0; k < steps; k++) {
      const c = row[k % row.length]; if (c === '.' || (turn && k >= 12 && name !== 'kick') || (last && k > 0)) continue;
      const loud = amp * 1.25 * hush * (c === 'o' ? 0.55 : 1);
      add(us(bar * N + k / 4), 1, name === 'timp' ? t => S.note('timp', 36 + (chart.chords.filter(h => h.at <= us(bar * N + k / 4) + 1).pop().root + 0) % 12, t, 1.1, loud) : t => S.hit(name, t, loud));
    }
    if (turn && !last) [[12, 'tomh'], [13, 'tomh'], [14, 'toml'], [15, 'toml']].forEach(([k, n], i) => add(us(bar * N + k / 4), 1, t => S.hit(n, t, 0.3 + i * 0.05)));
    if (bar % 8 === 0 && bar) add(us(bar * N), 3, t => S.hit('cym', t, 0.2));
    if (bar % 4 === 0 && bar) add(us(bar * N), 4, t => guest('timp', 36 + chart.chords.filter(h => h.at <= us(bar * N) + 1).pop().root % 12, t, 1.2, 0.34));
  }
  /* 2 and 4: the melody again, higher and softer; the player's piano stays in front */
  for (const n of chart.tune) {
    if (!tune && (chart.solos || []).some(o => n.at >= o.start - 1000 && n.at < o.to - 1000)) continue;   // while the player makes the tune, nobody else plays one
    const up = n.tone < 66 ? 12 : n.tone > 86 ? -12 : 0, long = Math.max(0.16, n.len / 1e6 * 0.92);
    add(n.at, 2, t => guest(C.lead, n.tone + up, t, long, COLOUR_AMP[C.lead]));
    if (n.len > 180000) add(n.at, 4, t => { guest('brass', n.tone + (n.tone > 74 ? -12 : 0), t, long, 0.13); guest('bell', n.tone + (n.tone < 72 ? 24 : 12), t, 0.6, 0.12); });
  }
  /* the last chord rings, for whoever is still there */
  const end = chart.endUs, h = chart.chords[chart.chords.length - 1];
  if (h) add(end, 1, t => { S.hit('kick', t, 0.5); S.hit('cym', t, 0.24); });
  if (h) [0, h.kind === 'm' ? 3 : h.kind === '5' ? 7 : 4, 7, 12].forEach((iv, i) => { add(end, 0, t => S.note('key', 60 + h.root % 12 + iv, t + i * 0.03, 1.8, 0.34)); add(end - 40000, 3, t => guest('str', 55 + h.root % 12 + iv, t, 1.5, 0.14)); add(end, 4, t => guest('brass', 58 + h.root % 12 + iv, t, 1.3, 0.16)); });
  return list.sort((a, b) => a.us - b.us);
}
/* What the four are seen to play, in the order of CAST, as [{ at, high }]: the frog the loud strokes of the drums, the duck the melody, the owl a stroke of the bow
   on every beat, the bear the notes of the tuba. The same moments as in bandParts(). high: 0 a low note to 2 a high one */
function strokesOf(chart) {
  const us = chart.us, N = chart.beats, G = GROOVES[chart.groove] || (N === 3 ? GROOVES.waltz : GROOVES.pop), drum = [], bow = [], tuba = [], tones = chart.tune.map(n => n.tone), lo = Math.min(...tones), third = Math.max(1, (Math.max(...tones) - lo) / 3);
  for (let bar = 0; bar < chart.bars; bar++) {
    const turn = bar % 4 === 3 && N === 4 && !/lullaby|music box|ballet|taiko/.test(chart.groove), last = bar === chart.bars - 1;
    for (let k = 0; k < N * 4; k++) if (!(last && k) && (turn && k >= 12 || Object.entries(G).some(([name, [row]]) => !/hat|open|tri|jing/.test(name) && row[k % row.length] === 'x' && !(turn && k >= 12)))) drum.push({ at: us(bar * N + k / 4) });
    for (let k = 0; k < N; k++) bow.push({ at: us(bar * N + k) });
  }
  for (const h of chart.chords) for (let k = 0; k < h.beats; k++) if (N === 3 ? k === 0 : k % 2 === 0 || h.beats < 3) tuba.push({ at: us(h.beat + k) });
  return [drum, chart.tune.map(n => ({ at: n.at, high: Math.min(2, Math.floor((n.tone - lo) / third)) })), bow, tuba];
}
/* a guest walks on: a quick run up the chord in its own voice, so the ear hears who it is */
function bandJoin(who, full, chart, now, t) {
  const h = chart.chords.filter(x => x.at <= now).pop() || chart.chords[0], voice = ['', '', 'flute', 'pizz', 'brass'][who + 1], third = h.kind === 'm' ? 3 : h.kind === '5' ? 7 : 4;
  if (full) { Sound.hit('cym', t + 0.28, 0.4); Sound.sample('fx', 'clean', t, 0.4); }
  if (who === 0) return ['tomh', 'tomh', 'toml', 'toml', 'snare'].forEach((n, i) => Sound.hit(n, t + i * 0.055, 0.34));
  [0, third, 7, 12, 12 + third].forEach((iv, i) => Sound.note(voice, 60 + h.root % 12 + iv, t + i * 0.055, 0.3, 0.3));
}
if (typeof module !== 'undefined') module.exports = { CAST, GROOVES, COLOURS, bandParts, strokesOf };
