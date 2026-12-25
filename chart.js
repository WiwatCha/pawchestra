/* The first song: our own 16 bar passage (C, 96 BPM) from the first game, with two closing bars.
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
  { cat: [[0, 72, 'H']], pig: [[0, 3]], dog: [2], chords: [[0, 0, 4]] }
];
function firstChart() {
  const beatUs = 625000, barUs = 4 * beatUs, notes = [], naps = [], soft = [], chords = [];
  const us = (bar, beat) => bar * barUs + Math.round(beat * beatUs), lane = side => side === 'L' ? 1 : 2;
  BARS.forEach((b, bar) => {
    if (b.nap) naps.push(bar);
    let c = 0;
    for (const [root, minor, beats] of b.chords) { chords.push({ root, minor: !!minor, at: us(bar, c), len: beats * beatUs }); c += beats; }
    const root = beat => { const h = chords.filter(h => h.at <= us(bar, beat)).pop(); return 36 + h.root; };
    for (const beat of b.dog || []) notes.push({ lane: 0, bar, at: us(bar, beat), len: 0 });
    for (const [beat, tone, side] of b.cat || []) notes.push({ lane: lane(side), bar, at: us(bar, beat), len: 0, tone });
    for (const [beat, tone, side] of b.grey || []) notes.push({ lane: lane(side), bar, at: us(bar, beat), len: 0, tone, grey: true });
    for (const [beat, held] of b.pig || []) notes.push({ lane: 3, bar, at: us(bar, beat), len: Math.round(held * beatUs), tone: root(beat), hold: true });
    for (const [beat, tone, beats] of b.soft || []) soft.push({ at: us(bar, beat), tone, len: beats * beatUs });
  });
  notes.sort((a, b) => a.at - b.at || a.lane - b.lane).forEach((n, i) => { n.id = i; });
  return { beatUs, barUs, beats: 4, bars: BARS.length, endUs: BARS.length * barUs, notes, naps, soft, chords };
}
if (typeof module !== 'undefined') module.exports = { firstChart };
