/* The songs. All but the first are old enough to belong to everyone; the arrangement is made here.
   notes: bars split by |, each note is a name, an octave (4 unless said) and beats (1 unless said); - is a rest.
   chords share a bar evenly, or as numbered. form: the order the bars are played in.
   naps: bars where the cat sleeps. gap: taps closer than this (ms) are played by the game itself; [first, from this bar on, then] */
const SONGS = [
  { id: 'twinkle', name: 'Twinkle Twinkle', thai: 'ดาวน้อยเปล่งแสง', by: 'ทำนองฝรั่งเศส ราว ค.ศ. 1761', bpm: 100, beats: 4, level: 1, look: 'aurora', gap: [400], naps: [3, 7, 11, 15],
    chords: 'C|F,C|F,C|G,C|C,F|C,G|C,F|C,G|C|F,C|F,C|G,C', form: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 4, 5, 6, 7, 8, 9, 10, 11],
    notes: 'C C G G|A A G:2|F F E E|D D C:2|G G F F|E E D:2|G G F F|E E D:2|C C G G|A A G:2|F F E E|D D C:2' },
  { id: 'jacques', name: 'Frère Jacques', thai: 'นิ้วโป้งอยู่ไหน', by: 'ทำนองฝรั่งเศส ศตวรรษที่ 18', bpm: 108, beats: 4, level: 1, look: 'sakura', gap: [400, 8, 260], naps: [3, 7, 11],
    chords: 'C|C|C|C|C|C|C1,G1,C2|C1,G1,C2', form: [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7],
    notes: 'C D E C|C D E C|E F G:2|E F G:2|G:.5 A:.5 G:.5 F:.5 E C|G:.5 A:.5 G:.5 F:.5 E C|C G3 C:2|C G3 C:2' },
  { id: 'birthday', name: 'Happy Birthday', thai: 'สุขสันต์วันเกิด', by: 'Patty และ Mildred Hill ค.ศ. 1893', bpm: 104, beats: 3, level: 1, look: 'sakura', gap: [400], naps: [3, 7, 11],
    chords: 'C|C|G|G|C|C|F|C2,G1|C|C|G|G|C|C|F|C2,G1|C',
    notes: '-:2 G:.75 G:.25|A G C5|B:2 G:.75 G:.25|A G D5|C5:2 G:.75 G:.25|G5 E5 C5|B A F5:.75 F5:.25|E5 C5 D5|C5:2 G:.75 G:.25|A G C5|B:2 G:.75 G:.25|A G D5|C5:2 G:.75 G:.25|G5 E5 C5|B A F5:.75 F5:.25|E5 C5 D5|C5:3' },
  { id: 'jingle', name: 'Jingle Bells', thai: 'จิงเกิลเบลส์', by: 'James Pierpont ค.ศ. 1857', bpm: 112, beats: 4, level: 2, look: 'aurora', gap: [260], naps: [3, 8, 11],
    chords: 'C|C|C|C|F|C|D|G|C|C|C|C|F|C|G|C',
    notes: 'E E E:2|E E E:2|E G C:1.5 D:.5|E:4|F F F:1.5 F:.5|F E E E:.5 E:.5|E D D E|D:2 G:2|E E E:2|E E E:2|E G C:1.5 D:.5|E:4|F F F:1.5 F:.5|F E E E:.5 E:.5|G G F D|C:4' },
  { id: 'joy', name: 'Ode to Joy', thai: 'บทเพลงแห่งความสุข', by: 'Ludwig van Beethoven ค.ศ. 1824', bpm: 116, beats: 4, level: 2, look: 'sakura', gap: [255], naps: [4, 8, 12],
    chords: 'C|G|C|C,G|C|G|C|G,C|G|G,C|G,C|Am,G|C|G|C|G,C',
    notes: 'E E F G|G F E D|C C D E|E:1.5 D:.5 D:2|E E F G|G F E D|C C D E|D:1.5 C:.5 C:2|D D E C|D E:.5 F:.5 E C|D E:.5 F:.5 E D|C D G3:2|E E F G|G F E D|C C D E|D:1.5 C:.5 C:2' },
  { id: 'wish', name: 'We Wish You a Merry Christmas', thai: 'สุขสันต์วันคริสต์มาส', by: 'เพลงพื้นบ้านอังกฤษ', bpm: 126, beats: 3, level: 2, look: 'aurora', gap: [400], naps: [4, 10, 20],
    chords: 'C|C|F|D|G|E|Am|F1,G2|C|C|G|Am|G|C|C|F1,G2|C', form: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 8, 1, 2, 3, 4, 5, 6, 7, 16],
    notes: '-:2 G|C5 C5:.5 D5:.5 C5:.5 B:.5|A A A|D5 D5:.5 E5:.5 D5:.5 C5:.5|B G G|E5 E5:.5 F5:.5 E5:.5 D5:.5|C5 A G:.5 G:.5|A D5 B|C5:2 G|C5 C5 C5|B:2 B|C5 B A|G:2 D5|E5 D5 C5|G5 G G:.5 G:.5|A D5 B|C5:3' },
  { id: 'first', name: 'เพลงแรกของวง', thai: 'ทำนองแต่งเอง', by: 'Pawchestra', bpm: 96, beats: 4, level: 3, look: 'lantern' }
];
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/* Turns a melody into notes for the three animals, one finger most of the time:
   the dog takes the first beat of a bar, and beats the melody leaves free · the pig takes long notes · the cat takes the rest.
   In a nap the whole melody turns grey, and the dog gets a note one beat before every grey one, so it can fill them all. */
function arrange(song) {
  const beatUs = Math.round(60e6 / song.bpm), N = song.beats, barUs = N * beatUs, bar = song.notes.split('|'), chord = song.chords.split('|'), form = song.form || bar.map((_, i) => i);
  const us = beat => Math.round(beat * beatUs), whole = beat => Math.abs(beat - Math.round(beat)) < 1e-6;
  const tune = [], chords = [], soft = [], notes = [];
  form.forEach((b, i) => {
    let at = i * N;
    for (const w of bar[b].trim().split(/ +/)) { const [, n, o, len] = /^([A-G-])(\d?)(?::([\d.]+))?$/.exec(w), beats = +(len || 1); if (n !== '-') tune.push({ beat: at, bar: i, tone: 12 * (+(o || 4) + 1) + STEP[n], beats }); at += beats; }
    if (Math.abs(at - (i + 1) * N) > 1e-6) throw new Error(`${song.id} bar ${b} has ${at - i * N} beats`);
    const parts = chord[b].split(',').map(x => /^([A-G])(m?)(\d?)$/.exec(x)), sum = parts.reduce((s, x) => s + +(x[3] || 1), 0); let c = i * N;
    for (const x of parts) { const beats = N * +(x[3] || 1) / sum; chords.push({ root: STEP[x[1]], minor: !!x[2], at: us(c), len: us(beats) }); c += beats; }
  });
  const root = beat => 36 + chords.filter(h => h.at <= us(beat) + 1).pop().root, asleep = i => song.naps.includes(i);
  const play = t => soft.push({ at: us(t.beat), tone: t.tone, len: us(t.beats), tune: true });
  /* too close together for one hand: the note on the beat stays, the game plays the other one */
  const taps = [];
  for (const t of tune) {
    const [first, from, then] = song.gap, gap = from != null && t.bar >= from ? then : first;
    if (asleep(t.bar)) { if (whole(t.beat)) taps.push({ ...t, grey: true }); else play(t); continue; }
    const last = taps[taps.length - 1];
    if (last && !last.grey && (t.beat - last.beat) * beatUs / 1000 < gap) { if (whole(t.beat) && !whole(last.beat)) { play(taps.pop()); taps.push(t); } else play(t); } else taps.push(t);
  }
  const wants = new Set(taps.filter(t => t.grey).map(t => t.beat - 1)), dog = new Map();   // the dog's notes, by beat
  for (const t of taps) {
    const add = more => notes.push({ bar: t.bar, at: us(t.beat), len: 0, tone: t.tone, ...more });
    if (t.grey) add({ lane: 1, grey: true });
    else if (wants.has(t.beat) || (t.beats < 2 && t.beat % N === 0)) dog.set(t.beat, t.tone);
    else if (t.beats >= 2) { add({ lane: 3, len: us(t.beats <= 2 ? 1.5 : t.beats - 1), tone: root(t.beat), tune: t.tone, hold: true }); }
    else add({ lane: 1 });
  }
  /* the cat's two lanes: within a bar the higher notes are on the right; a note that repeats changes sides */
  form.forEach((_, i) => { const L = notes.filter(n => n.bar === i && n.lane === 1), tones = [...new Set(L.map(n => n.tone))].sort((a, b) => a - b); L.forEach((n, j) => { n.lane = tones.length < 2 ? 1 + (i + j) % 2 : tones.indexOf(n.tone) >= tones.length / 2 ? 2 : 1; }); });
  for (const b of wants) if (b >= 0 && !dog.has(b)) dog.set(b, null);
  form.forEach((_, i) => {
    const busy = b => taps.some(t => !t.grey && t.beat === b) || dog.has(b), mine = () => [...dog.keys()].filter(b => b >= i * N && b < (i + 1) * N).length;
    if (i === 0 && !tune.some(t => t.bar === 0 && t.beat === 0)) return;               // a pickup stays free
    for (let k = 1; k < N && mine() < 2; k++) { const b = i * N + k; if (busy(b) || (asleep(i) && k === N - 1) || i === form.length - 1) continue; dog.set(b, null); }
  });
  for (const [b, tone] of dog) notes.push({ lane: 0, bar: Math.floor(b / N), at: us(b), len: 0, ...(tone ? { tone } : {}) });
  notes.sort((a, b) => a.at - b.at || a.lane - b.lane).forEach((n, i) => { n.id = i; });
  soft.sort((a, b) => a.at - b.at);
  return { beatUs, barUs, beats: N, bars: form.length, endUs: form.length * barUs, notes, naps: [...song.naps], soft, chords };
}
const songOf = id => SONGS.find(s => s.id === id) || SONGS[0];
function buildChart(id = 'first') { const song = songOf(id); return { id: song.id, ...(song.notes ? arrange(song) : firstChart()) }; }
if (typeof module !== 'undefined') { globalThis.firstChart = require('./chart.js').firstChart; module.exports = { SONGS, buildChart }; }
