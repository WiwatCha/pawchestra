/* Pawchestra: the rules. No screen and no sound, so Node can test them.
   Every time is a whole number of microseconds from the start of the song. */
const RULES = {
  WINDOW: { perfect: 70000, great: 140000, good: 210000 },
  PIG_GOOD: 300000,          // the pig chews slowly: this late or early still counts
  POINTS: { perfect: 100, great: 80, good: 50 },
  HOLD_NEEDED: 0.8,          // how much of a held note must be held
  HOLD_SHORT: 0.5,           // let go too soon: this much of the points
  FETCH_POINTS: 50,          // the dog brings a note back
  NAP_BONUS: 2,              // the cat slept the whole bar
  DREAM_BONUS: 3,            // and the dog filled every grey note
  BONUS_BARS: 2,
  NAP_EARLY: 140000,         // a tap this long before the nap already wakes the cat
  /* call and answer: while the cat sleeps, the next guest musician plays a phrase; the bars after it are the answer.
     Every right tap of the answer lights a lamp, and so does a note the dog fetches from the sleeping cat. A wrong tap puts one out.
     All lamps lit: the guest stays to the end, and makes every note worth one time more. If not, it comes back at the next call */
  GUESTS: 4,
  LAMPS: { share: [0.65, 0.7, 0.8], least: 2, early: 1 },   // by difficulty: this share of the answer's notes. early: this many can be lit before it begins
  /* throw and catch: in a solo every tap throws a note up, and it comes down again two bars later. What is caught is worth this much more.
     Whoever throws fewer than LEAST gets the rest from the guest, so there is always something to catch */
  SOLO_BONUS: 3, SOLO_LEAST: 3,
  ENCORE: 1000,              // all four are in: now the whole band asks, and wants every note
  WRONG: 50,                 // a tap that no note was waiting for costs this much
  CHEER: 100, CHEER_EVERY: 10,   // so many right taps in a row
  FREE: 300000,              // taps this long before the first note or after the last one are nobody's business
  /* a family of ducks: tap either middle lane again and again until all are across */
  ROLL_EARLY: 140000, ROLL_LATE: 400000, DUCK_POINTS: 30, FLOCK_POINTS: 200
};
const DOG = 0, CAT = 1, PIG = 2;
const animalOf = lane => lane === 0 ? DOG : lane === 3 ? PIG : CAT;

/* chart: { bars, barAt: [us], diff, notes: [{ id, lane, bar, at, next, len, tone, hold, grey }], naps: [bar], rolls: [{ at, len, need, tones }] }
   next: when the beat after the note is · calls: [{ bar, from, to }]: the nap in which a guest asks, and when the answer is played */
function createRound(chart) {
  const notes = chart.notes.map(n => ({ ...n, state: 'open', grade: null, off: null, points: 0, heldFrom: null, filled: false }));
  const played = notes.filter(n => !n.grey);
  const naps = chart.naps.map(bar => ({
    bar, start: chart.barAt[bar], end: chart.barAt[bar + 1], state: 'ahead',
    grey: notes.filter(n => n.grey && n.bar === bar)
  }));
  const share = RULES.LAMPS.share[chart.diff == null ? 1 : chart.diff];
  const calls = (chart.calls || []).map(c => { const mine = played.filter(n => n.at >= c.from - 1000 && n.at < c.to - 1000); if (mine.length > RULES.LAMPS.least) for (const n of mine) n.asked = c.bar;
    return { ...c, nap: naps.find(n => n.bar === c.bar), notes: mine, need: Math.max(RULES.LAMPS.least, Math.ceil(mine.length * share)), lit: 0, who: -1, state: 'ahead' }; }).filter(c => c.nap && c.notes.length > RULES.LAMPS.least);
  for (const c of calls) c.start = c.nap.start;
  /* a solo is a call too, only that the player writes the notes of the answer. need: known when the throwing is over */
  for (const o of chart.solos || []) calls.push({ bar: o.bar, end: o.end, from: o.from, to: o.to, start: o.start, stop: o.stop, solo: o, nap: null, notes: [], need: 99, lit: 0, who: -1, state: 'ahead', full: false, helped: false });
  calls.sort((a, b) => a.start - b.start);
  const rolls = (chart.rolls || []).map(x => ({ ...x, count: 0, state: 'ahead' }));
  const s = { score: 0, combo: 0, best: 0, notes, naps, calls, rolls, fetches: [], events: [], offsets: [], level: 0 };
  const say = (type, more) => s.events.push({ type, ...more });
  const windowOf = n => n.lane === 3 && !n.solo ? RULES.PIG_GOOD : RULES.WINDOW.good;

  function gradeOf(d) {
    const a = Math.abs(d);
    return a <= RULES.WINDOW.perfect ? 'perfect' : a <= RULES.WINDOW.great ? 'great' : 'good';
  }
  function bonusFor(bar) {
    const nap = naps.find(n => (n.state === 'slept' || n.state === 'dream') && bar > n.bar && bar <= n.bar + RULES.BONUS_BARS);
    return !nap ? 1 : nap.state === 'dream' ? RULES.DREAM_BONUS : RULES.NAP_BONUS;
  }
  function settle(nap) {
    if (nap.state !== 'asleep') return;
    const dream = nap.grey.length > 0 && nap.grey.every(n => n.filled);
    nap.state = dream ? 'dream' : 'slept';
    say(nap.state, { nap, bonus: dream ? RULES.DREAM_BONUS : RULES.NAP_BONUS });
  }
  function add(n, points) { n.points += points; s.score += points; }
  const lose = points => { s.score = Math.max(0, s.score - points); };
  const asking = () => calls.find(c => c.state === 'calling' || c.state === 'answering');
  /* one lamp more or less. The dog can light one while the cat sleeps, the answer has to light the others */
  function light(c, by) {
    const from = c.lit; c.lit = Math.max(0, Math.min(c.need, c.lit + by)); if (c.lit === from) return;
    say('lamp', { call: c, by }); if (c.lit < c.need) return;
    c.state = 'joined'; if (c.who < RULES.GUESTS) { s.level++; say('level', { from: s.level - 1, level: s.level, call: c }); } else { const points = RULES.ENCORE * times(1); s.score += points; say('encore', { call: c, points }); }
  }
  const times = bonus => 1 + s.level + bonus - 1;

  /* The dog brings the note back one beat later: onto a grey note of the sleeping cat if one is there. */
  function fetch(n) {
    const at = n.next;
    const grey = notes.find(g => g.grey && !g.filled && g.at === at);
    if (grey) grey.filled = true;
    const f = { from: n, at, grey: grey || null, done: false };
    s.fetches.push(f);
    say('fetch', { fetch: f });
  }

  /* up it goes: slot is counted from the start of the solo. Answers the note that will come down, or null when there is one already or the guest has its paws full */
  function toss(c, lane, slot, by) {
    if (c.state === 'ahead') open(c);   // a first tap a little early
    const o = c.solo, beat = o.bar * chart.beats + slot * o.step, there = c.notes.filter(n => n.slot === slot); if (there.length > 1 || there.some(n => n.lane === lane)) return null; if (c.notes.length >= o.cap) { c.full = true; return null; }
    const back = beat + chart.back, n = { id: notes.length, lane, bar: Math.floor(back / chart.beats + 1e-9), beat: back, at: chart.us(back), next: chart.us(back + 1), len: 0, tone: chart.voice(lane, chart.us(back)), solo: true, slot, by, up: chart.us(beat), asked: c.bar, state: 'open', grade: null, off: null, points: 0, heldFrom: null, filled: false };
    const i = notes.findIndex(x => x.at > n.at), k = played.findIndex(x => x.at > n.at); i < 0 ? notes.push(n) : notes.splice(i, 0, n); k < 0 ? played.push(n) : played.splice(k, 0, n);
    c.notes.push(n); say('throw', { call: c, note: n, by }); return n;
  }
  /* is this moment part of a solo? A tap a little early already is */
  const soloAt = us => calls.find(c => c.solo && us >= c.start - 110000 && us < c.stop);

  const rollAt = us => rolls.find(x => us >= x.at - RULES.ROLL_EARLY && us < x.at + x.len);
  const first = Math.min(...played.map(n => n.at), ...rolls.map(x => x.at), ...calls.map(c => c.start)), last = Math.max(...played.map(n => n.at + n.len), ...rolls.map(x => x.at + x.len), ...calls.map(c => c.to));
  function press(lane, us) {
    const mine = soloAt(us);
    if (mine && !played.some(x => x.lane === lane && x.state === 'open' && x.at < mine.start && us - x.at <= windowOf(x) && (us < mine.start || us - x.at < us - mine.start))) {
      const o = mine.solo, slot = Math.max(0, Math.min(o.slots - 1, Math.round((chart.beat(us) - o.bar * chart.beats) / o.step))); return { kind: 'throw', note: toss(mine, lane, slot, 'player'), call: mine };
    }
    const roll = animalOf(lane) === CAT && rollAt(us) && !played.some(x => x.lane === lane && x.state === 'open' && x.at < rollAt(us).at && Math.abs(us - x.at) <= RULES.WINDOW.good) && rollAt(us);
    if (roll) {
      roll.state = 'on'; roll.count++; const done = roll.count === roll.need, over = roll.count > roll.need;
      if (!over) s.score += RULES.DUCK_POINTS * times(1);
      say('duck', { roll, lane, over });
      if (done) { roll.state = 'done'; s.score += RULES.FLOCK_POINTS * times(1); say('flock', { roll, lane }); }
      return { kind: 'duck', roll, over };
    }
    let n = null;
    for (const x of played) {
      if (x.at - RULES.PIG_GOOD > us) break;
      if (x.lane === lane && x.state === 'open' && Math.abs(us - x.at) <= windowOf(x)) { n = x; break; }
    }
    if (!n) {
      if (us < first - RULES.FREE || us > last + RULES.FREE) return { kind: 'free' };
      if (calls.some(c => c.solo && us >= c.stop && us < c.from + RULES.WINDOW.good && c.state === 'calling')) return { kind: 'free' };   // still playing after the solo, while the guest copies it
      if (animalOf(lane) === CAT && rolls.some(x => us >= x.at + x.len && us < x.at + x.len + RULES.ROLL_LATE)) return { kind: 'free' };   // still drumming for the ducks
      const nap = animalOf(lane) === CAT && naps.find(x => (x.state === 'ahead' || x.state === 'asleep') && us >= x.start - RULES.NAP_EARLY && us < x.end), call = asking();
      /* two things on one beat: a tap along with a note the dog has brought is with the music, not a noise. It earns nothing more */
      const along = nap && nap.grey.find(x => x.filled && !x.along && x.lane === lane && Math.abs(us - x.at) <= RULES.WINDOW.good);
      if (along) { along.along = true; say('along', { note: along, lane }); return { kind: 'along', note: along }; }
      if (nap) { nap.state = 'woken'; say('woken', { nap, lane, us }); if (call) light(call, -1); return { kind: 'woken' }; }
      /* one tap too early or too late belongs to the note it was meant for: that note is lost already, nothing more */
      const near = played.filter(x => x.lane === lane && !x.excused && !x.grade && Math.abs(x.at - us) < 450000).sort((a, b) => Math.abs(a.at - us) - Math.abs(b.at - us))[0];
      if (near) { near.excused = true; s.offsets.push(us - near.at); } else { lose(RULES.WRONG); if (call) light(call, -1); }
      s.combo = 0;
      say('extra', { lane, us, stray: !near });
      return { kind: 'extra' };
    }
    for (const nap of naps) if (animalOf(lane) === CAT && n.bar > nap.bar) settle(nap);
    const d = us - n.at, grade = gradeOf(d);
    n.grade = grade; n.off = d; s.offsets.push(d);
    s.combo++; s.best = Math.max(s.best, s.combo);
    const bonus = n.solo ? RULES.SOLO_BONUS : animalOf(lane) === CAT ? bonusFor(n.bar) : 1; n.times = times(bonus);
    if (n.hold) { n.state = 'held'; n.heldFrom = us; }
    else { n.state = 'hit'; add(n, RULES.POINTS[grade] * n.times); }
    if (s.combo % RULES.CHEER_EVERY === 0) s.score += RULES.CHEER * times(1);
    say('hit', { note: n, grade, d, bonus });
    const call = calls.find(c => (c.state === 'calling' || c.state === 'answering') && c.notes.includes(n)); if (call) { if (call.state === 'calling') answer(call); light(call, 1); }
    if (lane === 0 && grade === 'perfect') fetch(n);
    return { kind: 'hit', note: n, grade, d };
  }

  function open(c) { c.state = 'calling'; c.who = s.level; if (c.who === RULES.GUESTS && !c.solo) c.need = c.notes.length; say(c.solo ? 'solo' : 'call', { call: c }); }
  function answer(c) { c.state = 'answering'; say('answer', { call: c }); }

  function finishHold(n, us) {
    const full = us >= n.at + Math.round(n.len * RULES.HOLD_NEEDED);
    n.state = full ? 'eaten' : 'short'; if (!full) s.combo = 0;
    add(n, Math.round(RULES.POINTS[n.grade] * n.times * (full ? 1 : RULES.HOLD_SHORT)));
    say(full ? 'eaten' : 'short', { note: n });
  }
  function release(lane, us) {
    const n = played.find(x => x.lane === lane && x.state === 'held');
    if (n) finishHold(n, us);
  }

  /* The game was paused with the lane held: the player did not let go on purpose. */
  function forgive(lane) {
    const n = played.find(x => x.lane === lane && x.state === 'held');
    if (n) finishHold(n, n.at + n.len);
  }

  /* Time has reached `us`: whatever is over is over. */
  function advance(us) {
    for (const nap of naps) {
      if (nap.state === 'ahead' && us >= nap.start) { nap.state = 'asleep'; say('asleep', { nap }); }
      if (us >= nap.end) settle(nap);
    }
    for (const c of calls) {
      if (c.state === 'ahead' && us >= c.start) open(c);
      if (c.solo && !c.helped && us >= chart.barAt[c.bar + c.solo.len - 1] + (c.solo.len === 1 ? c.stop - c.start : 0)) {
        c.helped = true; const o = c.solo, from = (o.len - 1) * chart.beats; for (let k = 0; k < chart.beats && c.notes.length < RULES.SOLO_LEAST; k++) { const slot = (from + k) / o.step; if (!c.notes.some(n => n.slot === slot)) toss(c, 1 + k % 2, slot, 'guest'); }
      }
      if (c.solo && c.need === 99 && us >= c.stop) { c.need = c.who === RULES.GUESTS ? c.notes.length : Math.max(RULES.LAMPS.least, Math.ceil(c.notes.length * share)); say('copied', { call: c }); }
      if (c.state === 'calling' && us >= c.from) answer(c);
      if (c.state === 'answering' && us > c.from && c.notes.every(n => n.state !== 'open')) { c.state = 'left'; say('left', { call: c }); }
    }
    for (const n of played) {
      if (n.state === 'open' && us > n.at + windowOf(n)) { n.state = 'missed'; s.combo = 0; say('miss', { note: n }); }
      if (n.state === 'held' && us >= n.at + n.len) finishHold(n, us);
    }
    for (const f of s.fetches) if (!f.done && us >= f.at) { f.done = true; f.points = RULES.FETCH_POINTS * times(1); s.score += f.points; say('back', { fetch: f }); const c = f.grey && calls.find(c => c.bar === f.grey.bar); if (c && (c.state === 'calling' || c.state === 'answering') && c.lit < RULES.LAMPS.early) light(c, 1); }
    for (const x of rolls) if (x.state !== 'over' && us >= x.at + x.len) { const got = Math.min(x.count, x.need); x.full = got >= x.need; x.state = 'over'; say('crossed', { roll: x, got }); }
  }

  function result() {
    const hit = played.filter(n => n.grade), dogs = played.filter(n => n.lane === 0), pigs = played.filter(n => n.hold), mine = played.filter(n => n.solo);
    const sorted = [...s.offsets].sort((a, b) => a - b);
    return {
      score: s.score, best: s.best, notes: played.length, hit: hit.length,
      perfect: hit.filter(n => n.grade === 'perfect').length,
      great: hit.filter(n => n.grade === 'great').length, fair: hit.filter(n => n.grade === 'good').length,
      fetched: s.fetches.filter(f => f.done).length, dogNotes: dogs.length,
      slept: naps.filter(n => n.state === 'slept' || n.state === 'dream').length,
      dreams: naps.filter(n => n.state === 'dream').length, naps: naps.length,
      thrown: mine.filter(n => n.by === 'player').length, caught: mine.filter(n => n.grade).length, mine: mine.length, solos: calls.filter(c => c.solo).length,
      eaten: pigs.filter(n => n.state === 'eaten').length, pigNotes: pigs.length,
      ducks: rolls.reduce((n, x) => n + Math.min(x.count, x.need), 0), duckNotes: rolls.reduce((n, x) => n + x.need, 0),
      flocks: rolls.filter(x => x.count >= x.need).length, rolls: rolls.length, level: s.level, calls: calls.length, answered: calls.filter(c => c.state === 'joined').length,
      median: sorted.length ? sorted[sorted.length >> 1] : 0
    };
  }
  return { state: s, press, release, forgive, advance, result, rollAt, soloAt, asking, drain: () => s.events.splice(0), bonusFor };
}
if (typeof module !== 'undefined') module.exports = { RULES, createRound, animalOf, DOG, CAT, PIG };
