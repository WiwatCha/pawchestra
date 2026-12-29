const test = require('node:test'), assert = require('node:assert');
Object.assign(globalThis, require('../chart.js'), require('../songs.js'));
const { parseLyrichord, parseMidi, ownChart, ownPart } = require('../import.js'), { createRound } = require('../rules.js');
/* a made-up song: 120 beats, 100 beats a minute, a note on every beat and a long one at the end of a bar */
const song = (more = {}, n = 160) => { const beats = Array.from({ length: n }, (_, i) => +(0.7 + i * 0.6).toFixed(3)), notes = []; for (let i = 1; i + 4 <= n; i += 4) { [60, 62, 64].forEach((m, k) => notes.push({ t0: beats[i + k] + 0.01, t1: beats[i + k] + 0.5, midi: m + (i % 3) })); }
  return { name: 'x', res: { beats, chords: beats.map((_, i) => i < 2 ? { root: -1, q: '', bass: -1 } : { root: [0, 9, 5, 7][Math.floor(i / 4) % 4], q: Math.floor(i / 4) % 4 === 1 ? 'm7' : '', bass: -1 }), notes, meter: { num: 4, den: 4, bpb: 4 }, bar_starts: beats.map((_, i) => i).filter(i => i % 4 === 1), phase: 1, ...more }, saved: null, audio: null }; };
const file = songs => JSON.stringify({ lyrichord: 1, songs });
const clean = c => { const r = createRound(c), ev = []; for (const n of c.notes) if (!n.grey) { ev.push([n.at, 'press', n.lane]); if (n.hold) ev.push([n.at + n.len, 'release', n.lane]); } ev.sort((a, b) => a[0] - b[0]); for (const [t, k, l] of ev) { r.advance(t); r[k](l, t); } r.advance(c.endUs + 1e6); return r.result(); };
test('a Lyrichord song: bars start where they start there, chords go on where none was heard', () => {
  const [s] = parseLyrichord(file([song()])); assert.equal(s.data.phase, 1); assert.equal(s.data.N, 4); assert.deepEqual(s.data.chords[0], { root: 0, kind: '' }); assert.deepEqual(s.data.chords[6], { root: 9, kind: 'm' });
  for (const d of [0, 1, 2]) { const c = ownChart({ id: 'a' + d, ...s }, d), x = clean(c); assert.equal(c.barAt[0], 0); assert.ok(c.endUs > 40e6 && c.endUs <= 62.1e6, String(c.endUs)); assert.equal(x.hit, x.notes); assert.equal(x.dreams, x.naps); assert.ok(x.notes > 40, String(x.notes)); assert.ok(c.bars % 4 === 0); }
});
test('edits made in Lyrichord are used, and so is its hook', () => {
  const e = song({ sections: [{ beat: 1, name: 'Verse' }, { beat: 33, name: 'Pre-Hook' }, { beat: 41, name: 'Hook' }] }); e.saved = { edits: { 41: { root: 4, q: 'm', bass: -1 } } }; const [s] = parseLyrichord(file([e]));
  assert.deepEqual(s.data.chords[41], { root: 4, kind: 'm' }); assert.equal(s.data.hook, 41); assert.equal(ownPart(s.data, false).start, 41); assert.equal(ownPart(s.data, true).start, 1);
});
test('three beats, two beats and six beats in a bar', () => { for (const [bpb, N] of [[3, 3], [2, 4], [6, 3], [4, 4], [7, 4]]) assert.equal(parseLyrichord(file([song({ meter: { bpb } })]))[0].data.N, N); });
test('beats that wander stay beats: no note is lost off the grid', () => {
  const e = song(); e.res.beats = e.res.beats.map((t, i) => +(t + Math.sin(i * 1.7) * 0.04).toFixed(3)); const [s] = parseLyrichord(file([e])), c = ownChart({ id: 'w', ...s }, 1); for (let i = 1; i < c.barAt.length; i++) assert.ok(c.barAt[i] > c.barAt[i - 1]); assert.equal(clean(c).hit, clean(c).notes);
});
test('own songs have questions and answers too: at least four in a minute, slow or quick, and ducks only before a question', () => {
  for (const sec of [0.35, 0.47, 0.6, 0.8, 1]) { const e = song({}, Math.round(110 / sec)); const t = e.res.beats.map((_, i) => +(0.7 + i * sec).toFixed(3)), at = b => t[Math.round((b - 0.7) / 0.6)]; for (const n of e.res.notes) { n.t0 = at(n.t0 - 0.01) + 0.01; n.t1 = n.t0 + sec * 0.8; } e.res.beats = t;
    const [s] = parseLyrichord(file([e])), c = ownChart({ id: 's' + sec, ...s }, 1), r = createRound(c); assert.ok(r.state.calls.length >= 4, `${sec}: ${r.state.calls.length}`); for (const x of c.rolls) assert.ok(c.naps.includes(x.bar + 1)); assert.equal(clean(c).level, 4, String(sec)); }
});
test('files that are not songs say so in Thai', () => { for (const t of ['nonsense', '{}', file([]), file([{ name: 'a', res: { beats: [], chords: [] } }])]) assert.throws(() => parseLyrichord(t), /[ก-๙]/); assert.throws(() => parseMidi(new Uint8Array([1, 2, 3]).buffer), /MIDI/); });
/* MIDI */
const vlq = n => { const b = [n & 127]; while ((n >>= 7)) b.unshift(n & 127 | 128); return b; }, u32 = n => [n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255], ch = s => [...s].map(c => c.charCodeAt(0));
const track = ev => { let last = 0; const out = []; for (const [t, ...b] of ev.sort((a, b) => a[0] - b[0])) { out.push(...vlq(t - last), ...b); last = t; } out.push(0, 255, 47, 0); return [...ch('MTrk'), ...u32(out.length), ...out]; };
const midi = (names = ['Piano', 'Voice']) => { const chords = [[0, 255, 3, names[0].length, ...ch(names[0])]], mel = [[0, 255, 3, names[1].length, ...ch(names[1])]], drums = [];
  for (let b = 0; b < 32; b++) { const r = [0, 9, 5, 7][b % 4], m = b % 4 === 1; for (const k of [0, m ? 3 : 4, 7]) { chords.push([b * 1920, 144, 48 + r + k, 80]); chords.push([b * 1920 + 1900, 128, 48 + r + k, 0]); } for (let k = 0; k < 4; k++) { mel.push([b * 1920 + k * 480, 145, 72 + (b + k) % 7, 90], [b * 1920 + k * 480 + 400, 145, 72 + (b + k) % 7, 0]); drums.push([b * 1920 + k * 480, 153, 36, 90], [b * 1920 + k * 480 + 100, 137, 36, 0]); } }
  return new Uint8Array([...ch('MThd'), 0, 0, 0, 6, 0, 1, 0, 4, 1, 224, ...track([[0, 255, 81, 3, 7, 161, 32], [0, 255, 88, 4, 4, 2, 24, 8]]), ...track(chords), ...track(mel), ...track(drums)]).buffer; };
test('MIDI: the melody is found by its name or by how it sounds, chords and tempo are read', () => {
  for (const names of [['Piano', 'Voice'], ['a', 'b']]) { const [s] = parseMidi(midi(names), 'My song.mid'); assert.equal(s.name, 'My song'); assert.equal(s.data.tune.length, 128); assert.ok(s.data.tune.every(t => t.tone >= 72)); assert.deepEqual([0, 4, 8, 12].map(b => s.data.chords[b].root + s.data.chords[b].kind), ['0', '9m', '5', '7']); assert.ok(Math.abs(s.data.beats[2] - 1) < 1e-6);
    const c = ownChart({ id: 'm' + names[0], ...s }, 1), x = clean(c); assert.equal(x.hit, x.notes); assert.ok(x.notes > 60); }
});
