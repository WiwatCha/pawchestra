const test = require('node:test'), assert = require('assert'), { SYNC, learnSync } = require('../sync.js');
const play = (late, spread, rounds = 8, from = 0) => { let sync = from; for (let r = 0; r < rounds; r++) { const taps = []; for (let i = 0; i < SYNC.NEED; i++) taps.push(late - sync + Math.sin(i * 2.4) * spread); sync += learnSync(taps, sync); } return sync; };
test('a player who is always late is met', () => { for (const late of [-80, -30, 40, 100, 140]) assert.ok(Math.abs(play(late, 15) - late) < SYNC.MIN + 5, String(late)); });
test('a player on the beat is left alone', () => assert.equal(play(6, 20), 0));
test('taps all over the place change nothing', () => assert.equal(play(40, 130), 0));
test('never further than the limit', () => { assert.equal(play(400, 5), SYNC.MAX); assert.equal(play(-400, 5), -SYNC.MAX); });
test('too few taps say nothing', () => assert.equal(learnSync([90, 90, 90], 0), 0));
