const test = require('node:test'), assert = require('node:assert'), { midiRead, midiLane, MIDI_KEYS } = require('../midi.js');
test('a key down, a key up, and what is not a key', () => {
  assert.deepEqual(midiRead([0x90, 60, 90]), { on: true, note: 60 }); assert.deepEqual(midiRead([0x95, 60, 0]), { on: false, note: 60 }); assert.deepEqual(midiRead([0x83, 60, 40]), { on: false, note: 60 });
  for (const d of [[0xb0, 64, 127], [0xe0, 0, 64], [0xf8], [0xc0, 5], null]) assert.equal(midiRead(d), null);
});
test('four equal parts from left to right, on every size of keyboard', () => {
  for (const [lo, hi] of [[36, 83], [48, 72], [21, 108], [60, 67], [36, 96]]) {
    const lanes = []; for (let n = lo; n <= hi; n++) lanes.push(midiLane(n, lo, hi)); assert.deepEqual([...new Set(lanes)], [0, 1, 2, 3]); const sizes = [0, 1, 2, 3].map(l => lanes.filter(x => x === l).length); assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, sizes.join()); assert.deepEqual([midiLane(0, lo, hi), midiLane(127, lo, hi)], [0, 3]);
  }
  assert.equal(MIDI_KEYS.hi - MIDI_KEYS.lo + 1, 48);
});
