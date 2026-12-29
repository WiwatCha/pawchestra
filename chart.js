/* The first song: our own 16 bar passage (C, 96 BPM) from the first game, with four closing bars.
   dog: beats · cat: [beat, tone, 'L' or 'H'] · pig: [beat, beats held] · grey: [beat, tone, lane] the sleeping cat's notes
   soft: [beat, tone, beats] melody the game plays quietly by itself · chords: [root, minor, beats]
   Never more than two fingers at once, so two thumbs are enough on a phone (tests/rules_test.js checks it). */
const BARS = [
  { dog: [0, 2], soft: [[0, 67, 1], [1, 64, .5], [1.5, 65, .5], [2, 67, 1.5]], chords: [[0, 0, 4]] },
  { dog: [0, 2], cat: [[1, 64, 'L'], [1.5, 65, 'H']], soft: [[0, 62, 1], [2, 62, 1.5]], chords: [[7, 0, 4]] },
  { dog: [3], pig: [[0, 2.5]], soft: [[0, 64, 1], [1, 60, .5], [1.5, 62, .5], [2, 64, 1], [3, 67, 1]], chords: [[9, 1, 4]] },
  { nap: true, dog: [0, 1], grey: [[0, 65, 'H'], [1, 64, 'L'], [2, 62, 'L']], chords: [[5, 0, 2], [7, 0, 2]] },
  { cat: [[0, 67, 'H'], [1, 64, 'L'], [1.5, 65, 'L'], [2, 67, 'H']], dog: [3], chords: [[0, 0, 4]] },
  { dog: [0], cat: [[1, 64, 'H'], [1.5, 65, 'H'], [2, 62, 'L']], soft: [[0, 62, 1]], chords: [[7, 0, 4]] },
  { pig: [[0, 2.5]], cat: [[1, 60, 'L'], [2, 64, 'H']], dog: [3], soft: [[0, 64, 1], [3, 67, 1]], chords: [[9, 1, 4]] },
  { nap: true, dog: [0, 1], pig: [[0, 3]], grey: [[0, 65, 'H'], [1, 64, 'L'], [2, 60, 'L']], chords: [[7, 0, 2], [0, 0, 2]] },
  { dog: [0, 2], cat: [[1, 69, 'L'], [1.5, 69, 'L'], [2, 72, 'H']], soft: [[0, 69, 1]], chords: [[5, 0, 4]] },
  { dog: [0, 2], cat: [[0, 71, 'H'], [1, 71, 'H'], [1.5, 69, 'L']], soft: [[2, 67, 1.5]], chords: [[7, 0, 4]] },
  { pig: [[0, 2]], cat: [[1, 71, 'H'], [2, 67, 'L']], dog: [3], soft: [[0, 67, .5], [.5, 69, .5], [3, 71, 1]], chords: [[4, 1, 4]] },
  { nap: true, dog: [0, 1, 2], grey: [[0, 72, 'H'], [1, 71, 'H'], [2, 69, 'L'], [3, 67, 'L']], chords: [[9, 1, 2], [7, 0, 2]] },
  { dog: [0, 2], cat: [[0, 67, 'H'], [1, 64, 'L'], [1.5, 65, 'L'], [2, 67, 'H']], chords: [[0, 0, 4]] },
  { pig: [[0, 2.5]], cat: [[1, 64, 'H'], [1.5, 65, 'H'], [2, 62, 'L']], soft: [[0, 62, 1]], dog: [3], chords: [[7, 0, 4]] },
  { pig: [[0, 2]], cat: [[1, 60, 'L'], [1.5, 62, 'H']], dog: [2, 3], soft: [[0, 64, 1], [2, 64, 1], [3, 67, 1]], chords: [[9, 1, 4]] },
  { nap: true, dog: [0, 1, 2], pig: [[0, 3]], grey: [[0, 65, 'H'], [1, 64, 'H'], [2, 62, 'L'], [3, 60, 'L']], chords: [[7, 0, 2], [0, 0, 2]] },
  { dog: [0, 2], cat: [[0, 65, 'L'], [1, 69, 'H'], [2, 67, 'L'], [3, 71, 'H']], chords: [[5, 0, 2], [7, 0, 2]] },
  { pig: [[0, 2]], cat: [[1, 72, 'H'], [2, 69, 'L']], dog: [3], soft: [[0, 64, 1], [3, 67, 1]], chords: [[9, 1, 4]] },
  { dog: [0, 2], cat: [[0, 67, 'L'], [1, 69, 'H'], [1.5, 71, 'H'], [2, 74, 'L']], chords: [[7, 0, 4]] },
  { cat: [[0, 72, 'H']], pig: [[0, 3]], dog: [2], chords: [[0, 0, 4]] }
];
/* the melody, chords and clock, in the form songs.js works with */
function readFirst(bpm) {
  const tune = [], chords = [], naps = [];
  BARS.forEach((b, bar) => {
    if (b.nap) naps.push(bar);
    let c = 0; for (const [root, minor, beats] of b.chords) { chords.push({ root, kind: minor ? 'm' : '', beat: bar * 4 + c, beats }); c += beats; }
    const all = [...(b.soft || []), ...(b.cat || []), ...(b.grey || [])].map(([beat, tone, len]) => ({ beat: bar * 4 + beat, bar, tone, len })).sort((a, b) => a.beat - b.beat);
    all.forEach((t, i) => { const next = i + 1 < all.length ? all[i + 1].beat : bar * 4 + 4; tune.push({ beat: t.beat, bar, tone: t.tone, beats: typeof t.len === 'number' ? t.len : next - t.beat }); });
  });
  return { N: 4, bars: BARS.length, tune, chords, naps, clock: clockOf(bpm, 4, BARS.length) };
}
/* the notes as they were written by hand, for the middle difficulty */
function firstNotes(x) {
  const notes = [], soft = [], us = x.clock.us, lane = side => side === 'L' ? 1 : 2;
  BARS.forEach((b, bar) => {
    const root = beat => 36 + x.chords.filter(h => h.beat <= bar * 4 + beat).pop().root;
    const add = (beat, more) => notes.push({ bar, beat: bar * 4 + beat, at: us(bar * 4 + beat), len: 0, ...more }), span = (beat, len) => us(bar * 4 + beat + len) - us(bar * 4 + beat);
    for (const beat of b.dog || []) add(beat, { lane: 0 });
    for (const [beat, tone, side] of b.cat || []) add(beat, { lane: lane(side), tone });
    for (const [beat, tone, side] of b.grey || []) add(beat, { lane: lane(side), tone, grey: true });
    for (const [beat, held] of b.pig || []) add(beat, { lane: 3, len: span(beat, held), tone: root(beat), hold: true });
    for (const [beat, tone, beats] of b.soft || []) soft.push({ at: us(bar * 4 + beat), tone, len: span(beat, beats) });
  });
  return { notes, soft, rolls: [] };
}
if (typeof module !== 'undefined') module.exports = { readFirst, firstNotes };
