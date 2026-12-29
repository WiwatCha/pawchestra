/* The songs and how they become notes. The melodies are old enough to belong to everyone; the arrangement is made here.
   notes: bars split by |, each note is a name, an octave (4 unless said) and beats (1 unless said); - is a rest.
   chords share a bar evenly, or as numbered; m is minor, 5 is only root and fifth. form: the order the bars are played in.
   Everything below counts places in the form: naps: the cat sleeps and a guest musician asks; the next bars are the answer · ducks: a drum roll · lift: [from, semitones up].
   gap: taps closer than this (ms) are played by the game itself on "normal"; [first, from this bar on, then] · star: the same, in the answers that carry the tune everybody knows
   bpm: one number, or [first, last] for a song that speeds up · groove: what the drums play, see band.js */
/* order: who asks first, second, third and last here: 0 frog, 1 duck, 2 owl, 3 bear. The host of a place comes first */
const WORLDS = [
  { id: 'village', name: 'หมู่บ้านโคมไฟ', look: 'lantern', order: [0, 1, 2, 3], need: 0, guests: [], say: 'ออกเดินทางกลับบ้าน หมา แมว หมู พร้อมแล้ว' },
  { id: 'snow', name: 'ป่าหิมะ', look: 'aurora', order: [1, 0, 3, 2], need: 4, guests: ['duck'], say: 'ครอบครัวเป็ดเดินข้ามถนน รัวให้ครบฝูง' },
  { id: 'garden', name: 'สวนซากุระ', look: 'sakura', order: [0, 2, 1, 3], need: 9, guests: ['frog'], say: 'กบขี่ปลา โน้ตกระโดดข้ามช่อง' },
  { id: 'forest', name: 'ป่ากลางคืน', look: 'forest', order: [2, 1, 3, 0], need: 15, guests: ['owl'], say: 'นกฮูกดับไฟ ฟังจังหวะแทนการมอง' },
  { id: 'fair', name: 'งานวัด', look: 'fair', order: [3, 0, 2, 1], need: 22, guests: ['duck', 'frog'], say: 'กบกับเป็ดมาเที่ยวงานวัดด้วยกัน' },
  { id: 'hall', name: 'โรงละครใหญ่', look: 'hall', order: [2, 3, 1, 0], need: 30, guests: ['duck', 'frog', 'owl'], say: 'คอนเสิร์ตปิดทัวร์ ทุกตัวขึ้นเวที' }
];
const DIFFS = [
  { id: 'easy', name: 'ง่าย', gap: 700, fill: 1, look: 2350000 },
  { id: 'normal', name: 'กลาง', gap: 0, fill: 2, look: 2100000 },
  { id: 'hard', name: 'ยาก', gap: 185, fill: 9, look: 1650000 }
];
const SONGS = [
  { id: 'twinkle', world: 0, name: 'Twinkle Twinkle', thai: 'ดาวน้อยเปล่งแสง', by: 'ทำนองฝรั่งเศส ราว ค.ศ. 1761', bpm: 100, beats: 4, groove: 'lullaby', gap: [400], naps: [1, 5, 9, 12, 15],
    chords: 'C|F,C|F,C|G,C|C,F|C,G|C,F|C,G|C|F,C|F,C|G,C', form: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 4, 5, 6, 7, 8, 9, 10, 11],
    notes: 'C C G G|A A G:2|F F E E|D D C:2|G G F F|E E D:2|G G F F|E E D:2|C C G G|A A G:2|F F E E|D D C:2' },
  { id: 'jacques', world: 0, name: 'Frère Jacques', thai: 'นิ้วโป้งอยู่ไหน', by: 'ทำนองฝรั่งเศส ศตวรรษที่ 18', bpm: 108, beats: 4, groove: 'march', gap: [400, 8, 260], naps: [2, 6, 10, 14],
    chords: 'C|C|C|C|C|C|C1,G1,C2|C1,G1,C2', form: [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7, 6, 7],
    notes: 'C D E C|C D E C|E F G:2|E F G:2|G:.5 A:.5 G:.5 F:.5 E C|G:.5 A:.5 G:.5 F:.5 E C|C G3 C:2|C G3 C:2' },
  { id: 'chang', world: 0, name: 'ช้าง ช้าง ช้าง', thai: 'ทำนองพม่าเขว', by: 'เพลงไทยเดิม', bpm: 138, beats: 4, groove: 'fair', gap: [400, 12, 210], naps: [2, 6, 11, 14, 18],
    chords: 'C|C|C|C|C|C,G|Am,G|C|F,G|C|F,C|G,C', form: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    notes: '-:2 G:2|G:2 G:2|- G E:1.5 D:.5|E G C:2|- G E:1.5 D:.5|E C D:1.5 C:.5|A3 C C:1.5 A3:.5|G3 C:2.5 C:.5|A3 C C:1.5 A3:.5|G3 C:2 G|A G E:2|D:2 C:2' },

  { id: 'jingle', world: 1, name: 'Jingle Bells', thai: 'จิงเกิลเบลส์', by: 'James Pierpont ค.ศ. 1857', bpm: 112, beats: 4, groove: 'sleigh', gap: [260], naps: [1, 4, 8, 12, 16], ducks: [7, 15, 19],
    chords: 'C|C|C|C|F|C|D|G|C|C|C|C|F|C|G|C', form: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 12, 13, 14, 15],
    notes: 'E E E:2|E E E:2|E G C:1.5 D:.5|E:4|F F F:1.5 F:.5|F E E E:.5 E:.5|E D D E|D:2 G:2|E E E:2|E E E:2|E G C:1.5 D:.5|E:4|F F F:1.5 F:.5|F E E E:.5 E:.5|G G F D|C:4' },
  { id: 'wish', world: 1, name: 'We Wish You a Merry Christmas', thai: 'สุขสันต์วันคริสต์มาส', by: 'เพลงพื้นบ้านอังกฤษ', bpm: 126, beats: 3, groove: 'waltz', gap: [400], naps: [3, 7, 10, 13, 19], ducks: [18, 24],
    chords: 'C|C|F|D|G|E|Am|F1,G2|C|C|G|Am|G|C|C|F1,G2|C', form: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 8, 1, 2, 3, 4, 5, 6, 7, 16],
    notes: '-:2 G|C5 C5:.5 D5:.5 C5:.5 B:.5|A A A|D5 D5:.5 E5:.5 D5:.5 C5:.5|B G G|E5 E5:.5 F5:.5 E5:.5 D5:.5|C5 A G:.5 G:.5|A D5 B|C5:2 G|C5 C5 C5|B:2 B|C5 B A|G:2 D5|E5 D5 C5|G5 G G:.5 G:.5|A D5 B|C5:3' },
  { id: 'auld', world: 1, name: 'Auld Lang Syne', thai: 'สามัคคีชุมนุม', by: 'เพลงพื้นบ้านสกอตแลนด์', bpm: 100, beats: 4, groove: 'lullaby', key: 5, gap: [280], naps: [1, 5, 9, 13], ducks: [4, 16],
    chords: 'C|C|G|C|F|C|G|F,G|C|C|G|C|F|C|G|F,G|C',
    notes: '-:3 G3|C:1.5 C:.5 C E|D:1.5 C:.5 D E|C:1.5 C:.5 E G|A:3 A|G:1.5 E:.5 E C|D:1.5 C:.5 D E|C:1.5 A3:.5 A3 G3|C:3 A|G:1.5 E:.5 E C|D:1.5 C:.5 D A|G:1.5 E:.5 E G|A:3 A|G:1.5 E:.5 E C|D:1.5 C:.5 D E|C:1.5 A3:.5 A3 G3|C:4' },

  { id: 'joy', world: 2, name: 'Ode to Joy', thai: 'บทเพลงแห่งความสุข', by: 'Ludwig van Beethoven ค.ศ. 1824', bpm: 116, beats: 4, groove: 'march', gap: [255], naps: [1, 5, 9, 12],
    chords: 'C|G|C|C,G|C|G|C|G,C|G|G,C|G,C|Am,G|C|G|C|G,C',
    notes: 'E E F G|G F E D|C C D E|E:1.5 D:.5 D:2|E E F G|G F E D|C C D E|D:1.5 C:.5 C:2|D D E C|D E:.5 F:.5 E C|D E:.5 F:.5 E D|C D G3:2|E E F G|G F E D|C C D E|D:1.5 C:.5 C:2' },
  { id: 'sakura', world: 2, name: 'Sakura Sakura', thai: 'ซากุระ', by: 'เพลงพื้นบ้านญี่ปุ่น', bpm: 92, beats: 4, groove: 'taiko', gap: [310], naps: [1, 4, 7, 10],
    chords: 'Am|Am|F|Dm|Am|Em|F|Dm|Am|Em|Am|Am|Dm|Am',
    notes: 'A A B:2|A A B:2|A B C5 B|A B:.5 A:.5 F:2|E C E F|E E:.5 C:.5 B3:2|A B C5 B|A B:.5 A:.5 F:2|E C E F|E E:.5 C:.5 B3:2|A A B:2|A A B:2|E F B:.5 A:.5 F|E:4' },
  { id: 'first', world: 2, name: 'เพลงแรกของวง', thai: 'ทำนองแต่งเอง', by: 'Pawchestra', bpm: 96, beats: 4, groove: 'pop' },

  { id: 'elise', world: 3, name: 'Für Elise', thai: 'แด่เอลิเซ', by: 'Ludwig van Beethoven ค.ศ. 1810', bpm: 146, beats: 3, groove: 'music box', gap: [390], star: 200, naps: [2, 6, 10, 17, 23],
    chords: 'Am|Am|Am|E|Am|Am|Am|E|Am|Am|C|G|Am|E|E|Am', form: [0, 1, 2, 3, 4, 5, 6, 7, 8, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 1, 2, 3, 4, 5, 6, 7, 15],
    notes: '-:2 E5:.5 D#5:.5|E5:.5 D#5:.5 E5:.5 B:.5 D5:.5 C5:.5|A:1.5 C:.5 E:.5 A:.5|B:1.5 E:.5 G#:.5 B:.5|C5:1.5 E:.5 E5:.5 D#5:.5|E5:.5 D#5:.5 E5:.5 B:.5 D5:.5 C5:.5|A:1.5 C:.5 E:.5 A:.5|B:1.5 E:.5 C5:.5 B:.5|A:2 E5:.5 D#5:.5|A:1.5 B:.5 C5:.5 D5:.5|E5:1.5 G:.5 F5:.5 E5:.5|D5:1.5 F:.5 E5:.5 D5:.5|C5:1.5 E:.5 D5:.5 C5:.5|B:1.5 E:.5 E5|D#5 E5:1.5 D#5:.5|A:3' },
  { id: 'swan', world: 3, name: 'Swan Lake', thai: 'ทะเลสาบหงส์', by: 'Pyotr Ilyich Tchaikovsky ค.ศ. 1876', bpm: 92, beats: 4, groove: 'ballet', key: 2, gap: [320], naps: [1, 4, 8, 11],
    chords: 'Am|Am|F|Dm,E|Am', form: [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 4],
    notes: 'E5:2 A:.5 B:.5 C5:.5 D5:.5|E5:1.5 C5:.5 E5:1.5 C5:.5|E5:1.5 A:.5 C5:.5 A:.5 F:.5 C5:.5|A:2.5 D5:.5 C5:.5 B:.5|A:4' },
  { id: 'mountain', world: 3, name: 'In the Hall of the Mountain King', thai: 'ในถ้ำราชาภูเขา', by: 'Edvard Grieg ค.ศ. 1875', bpm: [104, 184], beats: 4, groove: 'creep', gap: [420], star: 205, naps: [1, 4, 8, 12, 19],
    chords: 'A5|A5|A5|A5|E5|E5|E5|E5|A5', form: [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 0, 1, 2, 3, 8], lift: [[8, 0], [16, 12]],
    notes: 'A3:.5 B3:.5 C:.5 D:.5 E:.5 C:.5 E|D#:.5 B3:.5 D# D:.5 Bb3:.5 D|A3:.5 B3:.5 C:.5 D:.5 E:.5 C:.5 E:.5 A:.5|G:.5 E:.5 C:.5 E:.5 G:2|E:.5 F#:.5 G#:.5 A:.5 B:.5 G#:.5 B|C5:.5 G#:.5 C5 B:.5 G#:.5 B|E:.5 F#:.5 G#:.5 A:.5 B:.5 G#:.5 B|C5:.5 G#:.5 C5 B:2|A3 -:1 A3 -:1' },

  { id: 'birthday', world: 4, name: 'Happy Birthday', thai: 'สุขสันต์วันเกิด', by: 'Patty และ Mildred Hill ค.ศ. 1893', bpm: 112, beats: 3, groove: 'waltz', gap: [400], naps: [1, 5, 9, 13], ducks: [12, 16],
    chords: 'C|C|G|G|C|C|F|C2,G1|C|C|G|G|C|C|F|C2,G1|C',
    notes: '-:2 G:.75 G:.25|A G C5|B:2 G:.75 G:.25|A G D5|C5:2 G:.75 G:.25|G5 E5 C5|B A F5:.75 F5:.25|E5 C5 D5|C5:2 G:.75 G:.25|A G C5|B:2 G:.75 G:.25|A G D5|C5:2 G:.75 G:.25|G5 E5 C5|B A F5:.75 F5:.25|E5 C5 D5|C5:3' },
  { id: 'cancan', world: 4, name: 'Can-Can', thai: 'แคนแคน', by: 'Jacques Offenbach ค.ศ. 1858', bpm: [128, 164], beats: 4, groove: 'march', gap: [340], star: 200, naps: [1, 5, 9, 13, 17], ducks: [8, 16, 23], lift: [[8, 2], [16, 4]],
    chords: 'C,G|C|G|C,G|C,G|C|G|C', form: [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7],
    notes: 'C:2 D:.5 F:.5 E:.5 D:.5|G G G:.5 A:.5 E:.5 F:.5|D D D:.5 F:.5 E:.5 D:.5|C:.5 C5:.5 B:.5 A:.5 G:.5 F:.5 E:.5 D:.5|C:2 D:.5 F:.5 E:.5 D:.5|G G G:.5 A:.5 E:.5 F:.5|D D D:.5 F:.5 E:.5 D:.5|C:.5 G:.5 D:.5 E:.5 C:2' },
  { id: 'korobeiniki', world: 4, name: 'Korobeiniki', thai: 'พ่อค้าเร่', by: 'เพลงพื้นบ้านรัสเซีย', bpm: [124, 158], beats: 4, groove: 'polka', gap: [350], star: 205, naps: [4, 8, 12, 16, 20], ducks: [7, 15, 23],
    chords: 'E|Am|E|Am|Dm|Am|E|Am', form: [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7],
    notes: 'E5 B:.5 C5:.5 D5 C5:.5 B:.5|A A:.5 C5:.5 E5 D5:.5 C5:.5|B:1.5 C5:.5 D5 E5|C5 A A:2|D5:1.5 F5:.5 A5 G5:.5 F5:.5|E5:1.5 C5:.5 E5 D5:.5 C5:.5|B B:.5 C5:.5 D5 E5|C5 A A:2' },

  { id: 'canon', world: 5, name: 'Canon in D', thai: 'แคนนอน', by: 'Johann Pachelbel ราว ค.ศ. 1690', bpm: 84, beats: 4, groove: 'ballet', key: 2, gap: [340], naps: [1, 5, 9, 13], ducks: [8, 16],
    chords: 'C,G|Am,Em|F,C|F,G|C,G|Am,Em|F,C|F,G|C,G|Am,Em|F,C|F,G|C', form: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 8, 9, 10, 11, 12],
    notes: 'E5:2 D5:2|C5:2 B:2|A:2 G:2|A:2 B:2|C5 E5 G5 F5|E5 C5 E5 D5|C5 A C5 G5|F5 A5 G5 F5|G5:.5 E5:.25 F5:.25 G5:.5 E5:.25 F5:.25 G5:.25 G:.25 A:.25 B:.25 C5:.25 D5:.25 E5:.25 F5:.25|E5:.5 C5:.25 D5:.25 E5:.5 E:.25 F:.25 G:.25 A:.25 G:.25 F:.25 G:.25 E:.25 F:.25 G:.25|F:.5 A:.25 G:.25 F:.5 E:.25 D:.25 E:.25 D:.25 C:.25 D:.25 E:.25 F:.25 G:.25 A:.25|F:.5 A:.25 G:.25 A:.5 B:.25 C5:.25 G:.25 A:.25 B:.25 C5:.25 D5:.25 E5:.25 F5:.25 G5:.25|E5:4' },
  { id: 'turca', world: 5, name: 'Rondo Alla Turca', thai: 'มาร์ชตุรกี', by: 'Wolfgang Amadeus Mozart ราว ค.ศ. 1783', bpm: 112, beats: 4, groove: 'polka', gap: [260], naps: [1, 4, 10, 13, 17], ducks: [9, 20],
    chords: 'Am|Am|Am|Em|B,Em|Em|C,G|C,G|Am,E|Am,E|Am|Am,F|Am,Dm|Am1,E1,Am2', form: [0, 1, 2, 3, 4, 1, 2, 3, 5, 6, 7, 8, 9, 1, 10, 11, 12, 1, 10, 11, 13],
    notes: '-:3 B:.25 A:.25 G#:.25 A:.25|C5 D5:.25 C5:.25 B:.25 C5:.25 E5 F5:.25 E5:.25 D#5:.25 E5:.25|B5:.25 A5:.25 G#5:.25 A5:.25 B5:.25 A5:.25 G#5:.25 A5:.25 C6 A5:.5 C6:.5|B5:.5 A5:.5 G5:.5 A5:.5 B5:.5 A5:.5 G5:.5 A5:.5|B5:.5 A5:.5 G5:.5 F#5:.5 E5 B:.25 A:.25 G#:.25 A:.25|B5:.5 A5:.5 G5:.5 F#5:.5 E5 E5:.5 F5:.5|G5:.5 G5:.5 A5:.25 G5:.25 F5:.25 E5:.25 D5 E5:.5 F5:.5|G5:.5 G5:.5 A5:.25 G5:.25 F5:.25 E5:.25 D5 C5:.5 D5:.5|E5:.5 E5:.5 F5:.25 E5:.25 D5:.25 C5:.25 B C5:.5 D5:.5|E5:.5 E5:.5 F5:.25 E5:.25 D5:.25 C5:.25 B B:.25 A:.25 G#:.25 A:.25|B5:.25 A5:.25 G#5:.25 A5:.25 B5:.25 A5:.25 G#5:.25 A5:.25 C6 A5:.5 B5:.5|C6:.5 B5:.5 A5:.5 G#5:.5 A5:.5 E5:.5 F5:.5 D5:.5|C5 B A B:.25 A:.25 G#:.25 A:.25|C5 B A:2' },
  { id: 'tell', world: 5, name: 'William Tell', thai: 'วิลเลียม เทลล์', by: 'Gioachino Rossini ค.ศ. 1829', bpm: [126, 160], beats: 4, groove: 'gallop', gap: [340], star: 190, naps: [1, 5, 9, 13, 21], ducks: [8, 16, 25], lift: [[9, 2], [17, 5]],
    chords: 'C|C|C,G|C|G,C|C', form: [0, 1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4, 5],
    notes: '-:3.5 G:.25 G:.25|G:.5 G:.25 G:.25 G:.5 G:.25 G:.25 C5:.5 D5:.5 E5:.5 G:.25 G:.25|G:.5 G:.25 G:.25 G:.5 C5:.25 E5:.25 D5:.5 B:.5 G:.5 G:.25 G:.25|G:.5 G:.25 G:.25 G:.5 G:.25 G:.25 C5:.5 D5:.5 E5:.5 C5:.25 E5:.25|G5:1.25 F5:.25 E5:.25 D5:.25 C5:.5 E5:.5 C5:.5 G:.25 G:.25|C5:.5 E5:.5 C5:1 C5:2' }
];
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const semi = (n, acc) => STEP[n] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0);

/* ---------- time: a song may speed up, so beats and microseconds are looked up, never multiplied ---------- */
function clockOf(bpm, beats, bars) {
  const total = beats * bars, at = [0];
  if (!Array.isArray(bpm)) { const b = Math.round(60e6 / bpm); for (let i = 1; i <= total + beats * 2; i++) at.push(i * b); }
  else for (let i = 1; i <= total + beats * 2; i++) { const u = Math.min(1, Math.floor((i - 1) / beats) / (bars - 1)); at.push(at[i - 1] + Math.round(60e6 / (bpm[0] + (bpm[1] - bpm[0]) * u))); }
  return clockFrom(at);
}
/* at: the microsecond of every beat */
function clockFrom(at) {
  const last = at.length - 1;
  const us = beat => { const i = Math.max(0, Math.min(last - 1, Math.floor(beat + 1e-9))); return Math.round(at[i] + (beat - i) * (at[i + 1] - at[i])); };
  const beat = t => { let a = 0, b = last - 1; while (a < b) { const m = (a + b + 1) >> 1; if (at[m] <= t) a = m; else b = m - 1; } return a + (t - at[a]) / (at[a + 1] - at[a]); };
  return { us, beat, len: t => { const i = Math.max(0, Math.min(last - 1, Math.floor(beat(t)))); return at[i + 1] - at[i]; } };
}

/* reads the text of a song: melody [{ beat, bar, tone, beats }] and chords [{ beat, beats, root, kind }] */
const canTurn = song => /^(C|F)/.test(song.chords || ''), SAD = { 4: 3, 9: 8, 11: 10 };   // a happy tune in minor: the third, the sixth and the seventh go down
function readSong(song) {
  const N = song.beats, bar = song.notes.split('|'), chord = song.chords.split('|'), form = song.form || bar.map((_, i) => i), sadly = s => song.sad && SAD[s] ? SAD[s] : s, tune = [], chords = [];
  form.forEach((b, i) => {
    let at = i * N; const up = (song.key || 0) + (song.lift || []).reduce((s, [from, n]) => i >= from ? n : s, 0);
    for (const w of bar[b].trim().split(/ +/)) {
      const [, n, acc, o, len] = /^([A-G-])([#b]?)(\d?)(?::([\d.]+))?$/.exec(w), beats = +(len || 1);
      if (n !== '-') tune.push({ beat: at, bar: i, tone: 12 * (+(o || 4) + 1) + sadly(semi(n, acc)) + up, beats }); at += beats;
    }
    if (Math.abs(at - (i + 1) * N) > 1e-6) throw new Error(`${song.id} bar ${b} has ${at - i * N} beats`);
    const parts = chord[b].split(',').map(x => /^([A-G])([#b]?)([m5]?)(\d?)$/.exec(x)), sum = parts.reduce((s, x) => s + +(x[4] || 1), 0); let c = i * N;
    for (const x of parts) { const beats = N * +(x[4] || 1) / sum; const deg = semi(x[1], x[2]); chords.push({ root: (sadly(deg) + up + 120) % 12, kind: !song.sad ? x[3] : SAD[deg] ? '' : x[3] === '5' ? '5' : 'm', beat: c, beats }); c += beats; }
  });
  return { N, bars: form.length, tune, chords, clock: clockOf(song.bpm, N, form.length) };
}

/* Turns a melody into notes for the three animals, one finger most of the time:
   the dog takes the first beat of a bar, and beats the melody leaves free · the pig takes long notes · the cat takes the rest.
   In a nap the whole melody turns grey, and the dog gets a note one beat before every grey one, so it can fill them all.
   x: { N, bars, tune, chords, clock, naps, ducks, gapOf(bar), fill, double, lend } */
function arrange(x) {
  const { N, bars, clock } = x, us = clock.us, whole = b => Math.abs(b - Math.round(b)) < 1e-6, notes = [], soft = [], rolls = [];
  const chordAt = beat => x.chords.filter(h => h.beat <= beat + 1e-6).pop() || x.chords[0], root = beat => 36 + chordAt(beat).root;
  const lends = i => x.lend && i % 2 === 1;   // easy: few notes are left, so in every other bar the dog leaves the first one to the cat
  const asleep = i => x.naps.includes(i), away = i => (x.solos || []).some(o => i >= o.bar && i < o.end), rolling = i => x.ducks.includes(i), span = (a, b) => us(a + b) - us(a);
  const play = t => soft.push({ at: us(t.beat), tone: t.tone, len: span(t.beat, t.beats), tune: true });
  /* too close together for one hand: the note on the beat stays, the game plays the other one */
  const taps = [];
  for (const t of x.tune) {
    if (rolling(t.bar)) { play(t); continue; }
    if (asleep(t.bar)) { if (whole(t.beat)) taps.push({ ...t, grey: true }); else soft.push({ at: us(t.beat), tone: t.tone, len: span(t.beat, t.beats), tune: true, asked: true }); continue; }
    const last = taps[taps.length - 1];
    if (last && !last.grey && (us(t.beat) - us(last.beat)) / 1000 < x.gapOf(t.bar)) { if (whole(t.beat) && !whole(last.beat)) { play(taps.pop()); taps.push(t); } else play(t); } else taps.push(t);
  }
  const wants = new Set(taps.filter(t => t.grey).map(t => Math.round(t.beat) - 1)), dog = new Map();   // the dog's notes, by beat
  for (const t of taps) {
    const add = more => notes.push({ bar: t.bar, beat: t.beat, at: us(t.beat), len: 0, tone: t.tone, ...more });
    if (t.grey) add({ lane: 1, grey: true });
    else if (whole(t.beat) && (wants.has(Math.round(t.beat)) || (t.beats < 2 && Math.round(t.beat) % N === 0 && !lends(t.bar)))) dog.set(Math.round(t.beat), t.tone);
    else if (t.beats >= 2) add({ lane: 3, len: span(t.beat, t.beats <= 2 ? 1.5 : t.beats - 1), tone: root(t.beat), tune: t.tone, hold: true });
    else add({ lane: 1 });
  }
  /* the big show: where the melody walks in whole beats, the cat adds a passing note half a beat later */
  if (x.double) taps.forEach((t, i) => {
    const n = taps[i + 1]; if (!n || t.grey || n.grey || t.bar < 2 || !whole(t.beat) || t.beats >= 2 || n.beat - t.beat < 0.99 || n.beat - t.beat > 1.01 || Math.round(t.beat) % 2 === 0 || us(t.beat + 0.5) - us(t.beat) < 200000) return;
    const h = chordAt(t.beat + 0.5), up = [0, h.kind === 'm' ? 3 : 4, 7].map(k => (h.root + k) % 12), aim = (t.tone + n.tone) / 2 + (n.tone >= t.tone ? 1 : -1);
    let tone = Math.round(aim), d = 0; while (!up.includes(((tone % 12) + 12) % 12)) { d = d <= 0 ? 1 - d : -d; tone = Math.round(aim) + d; }
    notes.push({ bar: t.bar, beat: t.beat + 0.5, at: us(t.beat + 0.5), len: 0, tone, lane: 1, extra: true });
  });
  /* two paws at once: about every third bar begins with the dog and the cat together */
  if (x.pair) for (let i = 2, free = 0; i < bars - 1; i++) {
    if (i < free || away(i)) continue;
    const b = i * N, t = dog.get(b), near = taps.filter(t => !t.grey && t.beat > b - 0.9 && t.beat < b + 0.9 && Math.abs(t.beat - b) > 1e-6); if (!t || asleep(i) || rolling(i) || near.some(t => t.beats >= 2 || Math.abs(us(t.beat) - us(b)) < 250000) || notes.some(n => n.hold && n.at < us(b) && n.at + n.len > us(b) - 1000)) continue;
    const h = chordAt(b), up = h.kind === '5' ? [0, 7] : [0, h.kind === 'm' ? 3 : 4, 7]; let tone = t + 3; while (!up.includes(((tone - h.root) % 12 + 12) % 12)) tone++;
    notes.push({ bar: i, beat: b, at: us(b), len: 0, tone, lane: 1, extra: true }); free = i + 3;
  }
  notes.sort((a, b) => a.at - b.at);
  /* the cat's two lanes: within a bar the higher notes are on the right; a note that repeats, or follows quickly, changes sides */
  for (let i = 0; i < bars; i++) {
    const L = notes.filter(n => n.bar === i && n.lane === 1), tones = [...new Set(L.map(n => n.tone))].sort((a, b) => a - b);
    L.forEach((n, j) => { n.lane = tones.length < 2 ? 1 + (i + j) % 2 : tones.indexOf(n.tone) >= tones.length / 2 ? 2 : 1; });
  }
  const cat = notes.filter(n => n.lane === 1 || n.lane === 2);
  cat.forEach((n, i) => { const p = cat[i - 1]; if (p && !n.grey && n.at - p.at < 250000 && n.lane === p.lane) n.lane = 3 - n.lane; });
  for (const b of wants) if (b >= 0 && !dog.has(b)) dog.set(b, null);
  const held = b => notes.some(n => n.hold && us(b) > n.at - 1000 && us(b) <= n.at + n.len);
  for (let i = 0; i < bars; i++) {
    if (rolling(i) || (lends(i) && !asleep(i) && notes.some(n => n.bar === i))) continue;
    const busy = b => taps.some(t => !t.grey && Math.abs(t.beat - b) < 1e-6) || dog.has(b), mine = () => [...dog.keys()].filter(b => b >= i * N && b < (i + 1) * N).length;
    if (i === 0 && !x.tune.some(t => t.bar === 0 && t.beat === 0)) continue;               // a pickup stays free
    for (let k = 1; k < N && mine() < x.fill; k++) { const b = i * N + k; if (busy(b) || (asleep(i) && k === N - 1) || i === bars - 1) continue; dog.set(b, null); }
    /* the big show: dog and cat together on the strong beats */
    if (x.double && !asleep(i) && i > 1) for (const k of N === 4 ? [0, 2] : [0]) { const b = i * N + k; if (!dog.has(b) && !held(b) && cat.some(n => Math.abs(n.beat - b) < 1e-6)) dog.set(b, null); }
  }
  /* a quick song has hardly a long note: then the pig takes over the first beat of every fourth bar from the dog */
  if (notes.filter(n => n.hold && !away(n.bar)).length < Math.max(3, bars / 8)) for (let i = 1; i < bars - 1; i += 4) {
    const cats = j => x.lend ? notes.findIndex(n => !n.grey && !n.hold && Math.abs(n.beat - j * N) < 1e-6) : -1, free = j => !cat.some(n => n.beat > j * N + 0.1 && n.beat < j * N + 1.4);
    const k = [i, i + 1, i + 2].find(j => j < bars - 1 && !asleep(j) && !rolling(j) && !away(j) && (dog.has(j * N) || (cats(j) >= 0 && free(j))) && !(dog.has(j * N + 1) && cat.some(n => Math.abs(n.beat - j * N - 1) < 0.26)) && !held(j * N) && !held(j * N + 1)); if (k == null) continue;
    const b = k * N, tone = dog.has(b) ? dog.get(b) : notes.splice(cats(k), 1)[0].tone; dog.delete(b); notes.push({ bar: k, beat: b, at: us(b), len: span(b, 1.25), tone: root(b), lane: 3, hold: true, ...(tone ? { tune: tone } : {}) });
  }
  for (const [b, tone] of dog) notes.push({ lane: 0, bar: Math.floor(b / N), beat: b, at: us(b), len: 0, ...(tone ? { tone } : {}) });
  for (const i of x.ducks) {
    const len = us((i + 1) * N - 0.6) - us(i * N), h = chordAt(i * N), up = h.kind === 'm' ? [0, 3, 7] : h.kind === '5' ? [0, 7, 12] : [0, 4, 7], base = 60 + h.root % 12;
    rolls.push({ id: rolls.length, bar: i, at: us(i * N), len, need: Math.max(5, Math.round(len / 1e6 * x.rate)), tones: [0, 1, 2, 3, 4, 5].map(k => base + up[k % 3] + 12 * Math.floor(k / 3)) });
  }
  return { notes, soft, rolls };
}

/* Throw and catch: now and then the lanes are empty and the player plays whatever they like. Every tap throws a note up to the guest,
   and exactly two bars later it comes down again, in the same lane, to be caught. A slow bar is one bar of throwing, one of listening while the guest copies it, one of catching;
   a quick song has two bars of throwing and two of catching. The melody goes on very softly meanwhile.
   Which calls become one: the second and the fourth if there is room, never the first (somebody has to ask first) */
const SOLO = { SLOW: 1900000, BACK: 2, CAP: [5, 8, 10], QUICK: [9e9, 230000, 170000], WANT: [1, 3, 2, 4], MOST: 2, LOW: 0.13 };
function solosOf(x, diff) {
  const at = b => x.clock.us(b * x.N), found = [];
  for (const i of SOLO.WANT) {
    const bar = x.naps[i]; if (bar == null || found.length === SOLO.MOST) continue;
    const len = at(bar + 1) - at(bar) >= SOLO.SLOW ? 1 : 2, back = bar + SOLO.BACK, end = back + len, next = Math.min(x.bars - 1, ...x.naps.filter(b => b > bar), ...x.ducks.filter(b => b > bar)); if (end > next) continue;
    const step = x.clock.us(bar * x.N + 0.5) - at(bar) < SOLO.QUICK[diff] ? 1 : 0.5;
    found.push({ bar, len, end, step, slots: len * x.N / step, cap: SOLO.CAP[diff], start: at(bar), stop: at(bar + len), from: at(back), to: at(end) });
  }
  return found.sort((a, b) => a.bar - b.bar);
}
/* the bars of a solo belong to the player: what was written there is played by the game, softly */
function clearSolos(x, made) {
  const { clock } = x, inside = beat => x.solos.some(o => beat >= o.bar * x.N - 1e-6 && beat < o.end * x.N - 1e-6), gone = made.notes.filter(n => inside(n.beat));
  made.notes = made.notes.filter(n => !inside(n.beat)); made.soft = made.soft.filter(n => !inside(clock.beat(n.at + 2)));
  for (const t of x.tune) if (inside(t.beat)) made.soft.push({ at: clock.us(t.beat), tone: t.tone, len: clock.us(t.beat + t.beats) - clock.us(t.beat), tune: true, low: true });
  /* a grey note that the dog would have brought from in there: the guest plays it, it needs no filling */
  made.notes = made.notes.filter(n => { const lost = n.grey && gone.some(d => d.lane === 0 && Math.abs(d.beat - n.beat + 1) < 1e-6); if (lost) made.soft.push({ at: n.at, tone: n.tone, len: clock.us(n.beat + 1) - n.at, tune: true, asked: true }); return !lost; });
  return made;
}
/* what a tap in a solo sounds like: four notes of the chord of that moment, from left to right upwards, so nothing can sound wrong */
function soloTone(chart, lane, us) {
  const h = chart.chords.filter(c => c.at <= us + 1).pop() || chart.chords[0], up = h.kind === '5' ? [0, 7] : [0, h.kind === 'm' ? 3 : 4, 7], tones = [];
  for (let m = 62; tones.length < 4; m++) if (up.includes(((m - h.root) % 12 + 12) % 12)) tones.push(m); return tones[lane];
}

/* the guests' tricks: a frog carries a fish over to the other lane · the owl puts the lights out for two bars */
function invite(chart, guests, diff) {
  const cat = chart.notes.filter(n => !n.grey && (n.lane === 1 || n.lane === 2)), every = [4, 2, 1][diff], from = diff ? 2 : 4;
  if (guests.includes('frog')) {
    let k = 0;
    cat.forEach((n, i) => { const p = cat[i - 1]; if (n.bar < from || (p && n.at - p.at < 380000)) return; if (k++ % every === 0 && !chart.rolls.some(r => n.at > r.at && n.at < r.at + r.len + 1200000)) n.hop = 3 - n.lane; });
  }
  /* the owl turns the lights off for every other answer: it was heard, now it is played from memory */
  chart.dark = guests.includes('owl') ? chart.calls.filter((c, i) => chart.solos.length ? i > 0 : i % 2).map(c => ({ start: c.from, end: c.to })) : [];
  return chart;
}
function wrap(x, made, more) {
  const { clock, N, bars } = x, us = clock.us, barAt = Array.from({ length: bars + 1 }, (_, i) => us(i * N));
  made.notes.sort((a, b) => a.at - b.at || a.lane - b.lane).forEach((n, i) => { n.id = i; n.next = us(n.beat + 1); });
  made.soft.sort((a, b) => a.at - b.at); const chordsAt = { chords: x.chords.map(h => ({ root: h.root, kind: h.kind, at: us(h.beat) })) };
  return { beatUs: us(1), barUs: us(N), beats: N, bars, barAt, endUs: barAt[bars], us, beat: clock.beat, beatLen: clock.len, naps: [...x.naps], ...made, back: SOLO.BACK * N, voice: (lane, us) => soloTone(chordsAt, lane, us),
    chords: x.chords.map(h => ({ root: h.root, kind: h.kind, minor: h.kind === 'm', at: us(h.beat), len: us(h.beat + h.beats) - us(h.beat), beat: h.beat, beats: h.beats })),
    solos: x.solos || [], calls: callsOf(x.naps, [...x.ducks || [], ...(x.solos || []).map(o => o.bar)], bars, i => barAt[i]), asked: x.tune.filter(t => x.naps.includes(t.bar)).map(t => ({ at: us(t.beat), len: us(t.beat + t.beats) - us(t.beat), tone: t.tone, bar: t.bar })),
    tune: x.tune.map(t => ({ at: us(t.beat), len: us(t.beat + t.beats) - us(t.beat), tone: t.tone, beat: t.beat, beats: t.beats })), ...more };
}

/* the answers: the two or three bars after a nap, long enough to answer in, never in the last bar, under the ducks or in the next nap */
const ANSWER_US = 3100000;
function callsOf(naps, ducks, bars, at) {
  return naps.map((bar, i) => { const stop = Math.min(bars - 1, i + 1 < naps.length ? naps[i + 1] : bars, ...ducks.filter(d => d > bar)); let end = bar + 1; while (end < stop && end < bar + 4 && (end < bar + 3 || at(end) - at(bar + 1) < ANSWER_US)) end++; return { bar, end, from: at(bar + 1), to: at(end) }; }).filter(c => c.end > c.bar + 1);
}
const songOf = id => SONGS.find(s => s.id === id) || SONGS[0];
/* how: { rate: faster or slower, guests: other tricks than the world's own } */
function buildChart(id = 'first', diff = 1, how = {}) {
  const song = songOf(id), D = DIFFS[diff], rate = how.rate || 1, bpm = Array.isArray(song.bpm) ? song.bpm.map(b => b * rate) : song.bpm * rate, guests = how.guests || WORLDS[song.world].guests;
  const x = song.notes ? readSong({ ...song, bpm, sad: how.sad }) : readFirst(bpm);
  Object.assign(x, { naps: song.naps || x.naps, ducks: song.ducks && guests.includes('duck') ? song.ducks : [], fill: D.fill, double: diff === 2, lend: diff === 0, rate: [3, 4.4, 5.6][diff] });
  x.solos = how.solos === false ? [] : solosOf(x, diff); x.naps = x.naps.filter(b => !x.solos.some(o => o.bar === b)); x.pair = diff === 1 && song.world > 0;
  /* on normal the first bar of an answer has all its notes, so that it sounds like what was just heard; in a famous tune every other answer has */
  const calls = callsOf(x.naps, [...x.ducks, ...x.solos.map(o => o.bar)], x.bars, i => x.clock.us(i * x.N)), known = bar => song.star && calls.some((c, i) => i % 2 === 0 && bar > c.bar && bar < c.end), echo = bar => calls.some(c => bar === c.bar + 1);
  x.gapOf = bar => { const [a, from, b] = song.gap || [0], gap = from != null && bar >= from ? b : a; return (D.gap || (diff !== 1 ? gap : known(bar) ? song.star : echo(bar) ? Math.min(gap, 230) : gap)) / rate; };
  const made = clearSolos(x, song.notes || diff !== 1 ? arrange(x) : firstNotes(x));
  return invite(wrap(x, made, { id: song.id, diff, look: D.look, groove: song.groove, order: WORLDS[song.world].order }), guests, diff);
}
/* how demanding a chart is, 1 to 10, from the taps in its busiest eight seconds */
function levelOf(chart) {
  const taps = [...chart.notes.filter(n => !n.grey).map(n => n.at), ...chart.rolls.flatMap(r => Array.from({ length: Math.round(r.need * 0.6) }, (_, i) => r.at + r.len * i / r.need))].sort((a, b) => a - b);
  let most = 0; for (let i = 0, j = 0; j < taps.length; j++) { while (taps[j] - taps[i] > 8e6) i++; most = Math.max(most, j - i + 1); }
  const hops = chart.notes.filter(n => n.hop).length / Math.max(1, taps.length), dark = chart.dark.length ? 0.4 : 0;
  return Math.max(1, Math.min(10, Math.round(1 + 3.9 * Math.log2(Math.max(1, most / 8 / 1.1)) + hops * 1.5 + dark)));
}
if (typeof module !== 'undefined') { Object.assign(globalThis, require('./chart.js'), { clockOf }); module.exports = { SOLO, soloTone, solosOf, SONGS, WORLDS, DIFFS, buildChart, levelOf, clockFrom, clockOf, arrange, wrap, invite, callsOf, songOf, canTurn }; }
