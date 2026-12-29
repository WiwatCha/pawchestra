const assert = require('assert'), { test } = require('node:test');
const { RULES, createRound } = require('../rules.js'), { SONGS, buildChart } = require('../songs.js');
const { playAll } = require('./player.js');
const chart = buildChart('first', 1, { solos: false }), BEAT = chart.beatUs, BAR = chart.barUs;
/* plays the whole song: off(note) = µs late, or null to leave it out; keep(note) = share of a held note */
function play(off = () => 0, { extra = [], keep = () => 1 } = {}) {
  const r = createRound(chart), acts = extra.map(([lane, us]) => ({ us, go: () => r.press(lane, us) }));
  for (const n of chart.notes) {
    if (n.grey) continue;
    const d = off(n); if (d == null) continue;
    acts.push({ us: n.at + d, go: () => r.press(n.lane, n.at + d) });
    if (n.hold && keep(n) < 1) { const t = n.at + Math.round(n.len * keep(n)); acts.push({ us: t, go: () => r.release(3, t) }); }
  }
  acts.sort((a, b) => a.us - b.us).forEach(a => { r.advance(a.us); a.go(); });
  r.advance(chart.endUs + 1e6);
  return { r, ...r.result(), events: r.drain() };
}
const dogBefore = grey => chart.notes.find(n => n.lane === 0 && n.at === grey.at - BEAT);

test('a clean round: every fetch, every dream, every apple', () => {
  const x = play();
  assert.equal(x.hit, x.notes); assert.equal(x.fetched, x.dogNotes);
  assert.equal(x.dreams, x.naps); assert.equal(x.naps, 4); assert.equal(x.eaten, x.pigNotes);
});
test('every grey note can be filled by the dog, and the beats are free', () => {
  for (const g of chart.notes.filter(n => n.grey)) assert.ok(dogBefore(g), 'bar ' + g.bar);
  for (const n of chart.notes.filter(n => n.lane === 1 || n.lane === 2)) if (chart.naps.includes(n.bar)) assert.ok(n.grey);
});
test('two fingers are always enough', () => {
  for (const n of chart.notes) { if (n.grey) continue;
    const down = chart.notes.filter(m => !m.grey && (m.at === n.at || (m.hold && m.at < n.at && m.at + m.len > n.at)));
    assert.ok(down.length <= 2, 'bar ' + n.bar); }
});
test('the windows, to the microsecond', () => {
  const first = chart.notes[0];
  for (const [d, want] of [[70000, 'perfect'], [70001, 'great'], [140000, 'great'], [140001, 'good'], [210000, 'good']])
    for (const s of [1, -1]) assert.equal(createRound(chart).press(0, first.at + s * d).grade, want);
  assert.equal(createRound(chart).press(0, first.at + 210001).kind, 'extra');
  const pig = chart.notes.find(n => n.hold);
  assert.equal(createRound(chart).press(3, pig.at + 300000).grade, 'good');
  assert.equal(createRound(chart).press(3, pig.at + 300001).kind, 'extra');
});
test('the dog fetches only a perfect tap, 50 points one beat later', () => {
  const r = createRound(chart), n = chart.notes[0];
  r.press(0, n.at); assert.equal(r.state.score, 100);
  r.advance(n.at + BEAT - 1); assert.equal(r.state.score, 100);
  r.advance(n.at + BEAT); assert.equal(r.state.score, 150);
  const q = createRound(chart); q.press(0, n.at + 80000); q.advance(n.at + BEAT); assert.equal(q.state.score, 80);
});
test('a nap: x2 when nobody taps, x3 when the dog filled it, nothing when woken', () => {
  const next = chart.notes.find(n => n.bar === 4 && n.lane === 2), at3 = 3 * BAR;
  const points = o => 100 * play(o.off, o).events.find(e => e.type === 'hit' && e.note.id === next.id).bonus;   // without the band
  assert.equal(points({}), 300);
  assert.equal(points({ off: n => n.lane === 0 && n.bar === 3 ? 100000 : 0 }), 200);
  assert.equal(points({ extra: [[1, at3 + BEAT], [1, at3 + BEAT + 9000]] }), 100);
  assert.equal(points({ extra: [[1, at3 - 140000]] }), 100);
  assert.equal(points({ extra: [[1, at3 - 140001]] }), 300);
});
test('waking the cat costs no combo and nothing but its bonus and one lamp', () => {
  const nap = chart.naps[3], a = play(), b = play(() => 0, { extra: [[1, chart.barAt[nap] + BEAT]] });
  assert.equal(b.best, a.best); assert.equal(b.r.state.naps[3].state, 'woken'); assert.equal(b.events.filter(e => e.type === 'extra').length, 0);
});
test('an early tap on the first note after a nap is that note, not a noise', () => {
  const x = play(n => n.bar === 4 && n.lane === 2 && n.at === 4 * BAR ? -60000 : 0);
  assert.equal(x.dreams, 4);
  assert.equal(x.events.find(e => e.type === 'hit' && e.note.bar === 4).bonus, 3);
});
test('the bonus lasts two bars', () => {
  const x = play(), p = bar => x.events.find(e => e.type === 'hit' && e.note.bar === bar && (e.note.lane === 1 || e.note.lane === 2)).bonus;
  assert.deepEqual([4, 5, 6].map(p), [3, 3, 1]);
});
test('the pig: 80% is enough, less is half', () => {
  const pig = chart.notes.find(n => n.hold), pts = keep => play(() => 0, { keep: n => n.id === pig.id ? keep : 1 }).r.state.notes[pig.id];
  assert.equal(pts(0.8).points, 100); assert.equal(pts(0.8).state, 'eaten');
  assert.equal(pts(0.79).points, 50); assert.equal(pts(0.79).state, 'short');
});
test('one slip is one miss, and nothing played gives nothing', () => {
  const x = play(n => n.id === 5 ? null : 0);
  assert.equal(x.events.filter(e => e.type === 'miss').length, 1);
  const none = play(() => null); assert.equal(none.score, 0); assert.equal(none.slept, 4); assert.equal(none.dreams, 0);
});
test('tapping every lane all the time is worth less than playing badly, on every song', () => {
  for (const id of ['first', 'twinkle', 'joy', 'jingle', 'cancan', 'tell']) for (const diff of [0, 1, 2]) {
    const c = buildChart(id, diff), last = c.endUs, r = createRound(c); for (let t = -200000, k = 0; t < last; t += 110000, k++) { r.advance(t); for (const l of [0, 1, 2, 3]) if (!c.rolls.some(x => t > x.at - 200000 && t < x.at + x.len)) { r.press(l, t); r.release(l, t + 60000); } } r.advance(last + 1e6);
    /* a beginner: three notes out of ten missed, the rest not very exact, and a few wrong taps */
    const q = createRound(c); let i = 0; for (const n of c.notes) { if (n.grey) continue; i++; q.advance(n.at); if (i % 10 < 7) { const t = n.at + (i % 3 - 1) * 110000; q.press(n.lane, t); if (n.hold) q.release(3, t + n.len); } else if (i % 20 === 8) q.press((n.lane + 1) % 4, n.at); } q.advance(last + 1e6);
    assert.ok(r.result().score < q.result().score * 0.6, `${id} ${diff}: mashing ${r.result().score}, beginner ${q.result().score}`); assert.equal(r.result().slept, 0);
  }
});
test('a tap that no note waited for costs 50 points, one early or late tap for a note costs only that note, and the score never goes below nothing', () => {
  const r = createRound(chart), a = chart.notes[0], quiet = chart.notes.find((n, i) => n.at > 5e6 && !chart.notes.some(m => m.lane === 3 && Math.abs(m.at - n.at) < 900000)).at;
  r.press(3, quiet); assert.equal(r.state.score, 0); const q = createRound(chart); q.press(0, a.at); q.press(3, a.at + 100000); assert.equal(q.state.score, 100 - (chart.notes.some(n => n.lane === 3 && Math.abs(n.at - a.at - 100000) < 450000) ? 0 : RULES.WRONG));
  const n = chart.notes.find(n => n.lane === 0 && n.at > 4e6), w = createRound(chart); w.state.score = 500; assert.equal(w.press(0, n.at - 300000).kind, 'extra'); assert.equal(w.state.score, 500); w.press(0, n.at - 290000); assert.equal(w.state.score, 450);
});
test('taps while the count is still running and after the last note are nobody\'s business', () => {
  const r = createRound(chart), first = Math.min(...chart.notes.map(n => n.at)), last = Math.max(...chart.notes.map(n => n.at + n.len)); assert.equal(r.press(1, first - 300001).kind, 'free'); r.advance(last + 1e6); assert.equal(r.press(1, last + 300001).kind, 'free'); assert.ok(!r.drain().some(e => e.type === 'extra')); assert.equal(createRound(chart).press(1, first - 299999).kind, 'extra');
});
test('ten right taps in a row are worth a little more', () => {
  const run = cheer => { const kept = RULES.CHEER; RULES.CHEER = cheer; const r = createRound({ ...chart, naps: [], calls: [] }); let k = 0; for (const n of chart.notes.filter(n => !n.grey)) { if (k === 21) break; k++; r.advance(n.at); r.press(n.lane, n.at + 80000); if (n.hold) r.release(3, n.at + n.len); } RULES.CHEER = kept; return r.state; };
  const a = run(100), b = run(0); assert.equal(a.best, 21); assert.equal(a.score - b.score, 200);
});

/* ---------- call and answer ---------- */
test('a clean round: every call is won, all four guests are in before the last sixth of the song are over, and a fifth call is for the whole band', () => {
  for (const x of SONGS) { const c = buildChart(x.id), seen = []; playAll(createRound, c, { each: (e, us) => { if (e.type === 'level' || e.type === 'encore') seen.push([e.type, e.level, us / c.endUs]); } });
    const five = c.naps.length + c.solos.length > 4; assert.deepEqual(seen.map(e => e[0] + (e[1] || '')), ['level1', 'level2', 'level3', 'level4', ...(five ? ['encore'] : [])], x.id); assert.ok(seen[3][2] < (five ? 0.83 : 0.95), `${x.id} ${seen[3][2]}`); }
});
test('every musician on stage makes a note worth one time more', () => {
  const x = play(), last = x.r.state.notes.filter(n => n.lane === 0 && n.grade).pop(); assert.equal(last.points, 500);
  const r = createRound(chart), n = chart.notes[0]; r.state.level = 2; r.press(0, n.at); assert.equal(r.state.score, 300);
});
test('missing three notes in ten still brings musicians on stage, on every song and difficulty; missing six in ten seldom does', () => {
  let none = 0, sum = 0, poor = 0, k = 0; for (const s of SONGS) for (const diff of [0, 1, 2]) for (let seed = 1; seed <= 8; seed++) {
    let q = seed * 7919 + diff; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) rnd();
    const c = buildChart(s.id, diff, { solos: false }), run = p => { const r = createRound(c); for (const n of c.notes) { if (n.grey) continue; r.advance(n.at); if (rnd() > p) r.press(n.lane, n.at); } r.advance(c.endUs + 1e6); return r.result().level; }; const a = run(0.3), b = run(0.62); if (!a) none++; sum += a; poor += b; k++;
  } assert.ok(none / k < 0.03, `${none} of ${k} rounds without a guest`); assert.ok(sum / k > 2.5, String(sum / k)); assert.ok(poor / k < 1.6, String(poor / k));
});
test('the dog lights one lamp at most before the answer, a wrong tap puts one out, an unanswered guest leaves and comes back', () => {
  for (const id of ['twinkle', 'jacques', 'tell']) { const c = buildChart(id, 1, { solos: false }), r = createRound(c), k = r.state.calls[0]; for (const n of c.notes) if (n.lane === 0 && n.at < k.from) { r.advance(n.at); r.press(0, n.at); } r.advance(k.from + 1000); r.advance(k.from + 2000); assert.equal(k.state, 'answering', id); assert.equal(k.lit, 1, id);
    let t = k.from + 1000; while (c.notes.some(n => n.lane === 3 && Math.abs(n.at - t) < 460000)) t += 50000; r.press(3, t); assert.equal(k.lit, 0);
    r.advance(k.to + 400000); r.advance(k.to + 420000); assert.equal(k.state, 'left'); assert.equal(r.state.level, 0); const second = r.state.calls[1]; r.advance(c.barAt[second.bar] + 1); assert.equal(second.who, 0); }
});
test('the whole band wants every note, with one to spare when the dog has helped', () => {
  const c = buildChart('tell', 1, { solos: false }), go = skip => { const r = createRound(c), k = r.state.calls[4], left = new Set(k.notes.slice(2, 2 + skip).map(n => n.id)); for (const n of c.notes) if (!n.grey && !left.has(n.id)) { r.advance(n.at); r.press(n.lane, n.at); } r.advance(c.endUs + 1e6); return r.result(); };
  assert.equal(go(0).answered, 5); assert.equal(go(0).level, 4); assert.equal(go(1).answered, 5); assert.equal(go(2).answered, 4); assert.equal(go(2).level, 4);
});
test('drumming on for a moment after the ducks does not wake the cat', () => {
  let some = 0; for (const s of SONGS) for (const d of [0, 1, 2]) { const c = buildChart(s.id, d); for (const x of c.rolls) { const nap = c.naps.find(b => b === x.bar + 1); if (nap == null) continue; some++; const r = createRound(c); r.advance(x.at + x.len + 1000); assert.equal(r.press(1, x.at + x.len + 390000).kind, 'free'); assert.equal(r.press(2, x.at + x.len + 700000).kind, 'woken'); } } assert.ok(some > 10, String(some));
});
test('a good answer can be finished before its last note, on every song', () => { for (const s of SONGS) for (const d of [0, 1, 2]) for (const k of createRound(buildChart(s.id, d)).state.calls) if (!k.solo) assert.ok(k.need < k.notes.length && k.need >= 2, `${s.id} ${d}`); });
/* ---------- the ducks ---------- */
const duck = buildChart('jingle'), roll = duck.rolls[0];
test('ducks: either middle lane counts, a full flock pays once, more taps do no harm', () => {
  const r = createRound(duck); r.advance(roll.at - 1); r.drain(); const before = r.state.score;
  for (let i = 0; i < roll.need + 3; i++) assert.equal(r.press(1 + i % 2, roll.at + i * 90000).kind, 'duck');
  const ev = r.drain(); assert.equal(ev.filter(e => e.type === 'flock').length, 1); assert.equal(r.state.score - before, roll.need * RULES.DUCK_POINTS + RULES.FLOCK_POINTS);
  r.advance(roll.at + roll.len); assert.equal(r.drain().find(e => e.type === 'crossed').got, roll.need); assert.equal(r.result().flocks, 1);
});
test('ducks: the dog and the pig are not ducks, and doing nothing costs nothing', () => {
  const r = createRound(duck); assert.notEqual(r.press(0, roll.at + 1000).kind, 'duck'); assert.notEqual(r.press(3, roll.at + 1000).kind, 'duck');
  const q = createRound({ ...duck, notes: [], naps: [], solos: [] }); q.advance(duck.endUs); assert.equal(q.state.score, 0); assert.equal(q.result().ducks, 0); assert.ok(!q.drain().some(e => e.type === 'miss'));
});
test('ducks: a note just before the crossing is still that note', () => {
  for (const s of ['jingle', 'birthday', 'cancan', 'tell']) for (const d of [0, 1, 2]) { const c = buildChart(s, d); for (const x of c.rolls) { const n = c.notes.filter(n => !n.grey && (n.lane === 1 || n.lane === 2) && n.at < x.at).pop(); if (!n || x.at - n.at > 350000) continue; const r = createRound(c), hit = r.press(n.lane, Math.max(n.at, x.at - 100000)); assert.ok(x.at - 100000 - n.at > RULES.WINDOW.good || hit.kind === 'hit', `${s} ${d}`); } }
});
/* two things land on the same beat: the dog's next note, and the note it has just brought to the sleeping cat's lane */
test('tapping along with a note the dog brought does not wake the cat', () => {
  let seen = 0;
  for (const s of SONGS) for (const d of [0, 1, 2]) {
    const c = buildChart(s.id, d), r = createRound(c), tapped = c.notes.filter(n => !n.grey), acts = tapped.map(n => ({ us: n.at, lane: n.lane }));
    for (const g of c.notes) if (g.grey && tapped.some(n => n.lane === 0 && n.next === g.at) && tapped.some(n => n.at === g.at)) { acts.push({ us: g.at + 30000, lane: g.lane, along: true }); seen++; }
    acts.sort((a, b) => a.us - b.us);
    for (const a of acts) { r.advance(a.us - 45000); const x = r.press(a.lane, a.us); if (a.along) assert.ok(['along', 'free'].includes(x.kind), `${s.id} ${d} ${x.kind}`); }
    r.advance(c.endUs + 1e6); assert.equal(r.result().dreams, c.naps.length, `${s.id} ${d}`);
  }
  assert.ok(seen > 100);
});
test('tapping along counts once, only in its own lane and only when the dog brought the note', () => {
  const g = chart.notes.find(n => n.grey), dog = dogBefore(g), other = 3 - g.lane, start = () => { const r = createRound(chart); for (const n of chart.notes) if (!n.grey && n.at <= dog.at) { r.advance(n.at); r.press(n.lane, n.at); } return r; };
  const a = start(), score = a.state.score; assert.equal(a.press(g.lane, g.at - 50000).kind, 'along'); assert.equal(a.state.score, score); assert.equal(a.press(g.lane, g.at).kind, 'woken');
  assert.equal(start().press(other, g.at).kind, 'woken'); assert.equal(start().press(g.lane, g.at + 210001).kind, 'woken');
  assert.equal(createRound(chart).press(g.lane, g.at).kind, 'woken');
});

/* ---------- throw and catch ---------- */
const song = buildChart('twinkle'), solo = song.solos[0], at = slot => song.us(solo.bar * song.beats + slot * solo.step), begin = c => { const r = createRound(c), t = c.solos[0].start; for (const n of c.notes) if (!n.grey && n.at < t) { r.advance(n.at); r.press(n.lane, n.at); if (n.hold) r.release(3, n.at + n.len); } r.advance(t); r.drain(); return r; };
test('a tap in a solo throws a note that comes down in the same lane, exactly two bars later', () => {
  const r = begin(song); for (const [lane, slot] of [[0, 0], [2, 3], [3, 6]]) { const x = r.press(lane, at(slot) + 40000); assert.equal(x.kind, 'throw'); assert.equal(x.note.lane, lane); assert.equal(x.note.at, song.us((solo.bar + 2) * song.beats + slot * solo.step)); assert.ok(!x.note.hold); }
  const list = r.state.notes.map(n => n.at); assert.deepEqual(list, [...list].sort((a, b) => a - b)); assert.equal(r.state.combo, r.state.best);
});
test('one note for one lane and moment, two paws at most, and not more than the guest can carry', () => {
  const r = begin(song); assert.ok(r.press(1, at(0)).note); assert.equal(r.press(1, at(0) + 5000).note, null); assert.ok(r.press(2, at(0)).note); assert.equal(r.press(3, at(0)).note, null);
  for (let k = 1; k < 8; k++) for (const l of [0, 3]) r.press(l, at(k)); assert.equal(r.state.calls.find(c => c.solo).notes.length, solo.cap);
});
test('who throws nothing gets three notes from the guest; what is caught pays, what is not is a miss', () => {
  for (const s of SONGS) for (const d of [0, 1, 2]) { const c = buildChart(s.id, d); const x = playAll(createRound, c, { throws: [] }); assert.equal(x.thrown, 0); assert.equal(x.mine, 3 * c.solos.length, `${s.id} ${d}`); assert.equal(x.caught, x.mine); assert.equal(x.hit, x.notes); assert.equal(x.level, 4, `${s.id} ${d}`); }
  const x = playAll(createRound, song, { hit: n => n.solo ? null : 0 }); assert.equal(x.caught, 0); assert.equal(x.notes - x.hit, x.mine); assert.ok(x.level < 4);
});
test('more notes thrown and caught are worth more, thrown and dropped they are worth less', () => {
  const many = [0, 1, 2, 3, 4, 5, 6, 7].map(k => [k % 4, k]), few = [[1, 0], [2, 2], [1, 4]], a = playAll(createRound, song, { throws: many }), b = playAll(createRound, song, { throws: few }), c = playAll(createRound, song, { throws: many, hit: n => n.solo ? null : 0 });
  assert.ok(a.score > b.score + 1500, `${a.score} ${b.score}`); assert.ok(c.score < b.score);
});
test('playing on while the guest copies the solo costs nothing', () => { const r = begin(song); r.press(1, at(0)); r.advance(solo.stop); const before = r.state.score; assert.equal(r.press(2, solo.stop + 500000).kind, 'free'); assert.equal(r.state.score, before); assert.ok(!r.drain().some(e => e.type === 'extra')); });
test('a late tap for the note before a solo is still that note', () => {
  let some = 0; for (const s of SONGS) for (const d of [0, 1, 2]) { const c = buildChart(s.id, d), o = c.solos[0], n = c.notes.filter(n => !n.grey && !n.hold && n.at < o.start).pop(); if (o.start - n.at > 180000) continue; some++; const r = createRound(c); r.advance(n.at); assert.equal(r.press(n.lane, o.start - 30000).kind, 'hit', `${s.id} ${d}`); }
  const n = song.notes.filter(n => !n.grey && n.at < solo.start).pop(), r = createRound(song); r.advance(n.at); assert.equal(r.press(n.lane, n.at + 100000).kind, 'hit');
});
test('an apple that is dropped takes the crown away, and only the crown', () => {
  const { createTrip, starsOf } = require('../trip.js'), t = createTrip(1), x = playAll(createRound, song); for (let i = 0; i < x.hit; i++) t.right(); assert.ok(starsOf(t, x).crown); const y = starsOf(t, { ...x, eaten: x.eaten - 1 }); assert.equal(y.crown, false); assert.equal(y.stars, 3);
});
