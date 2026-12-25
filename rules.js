/* Pawchestra prototype 1: the rules. No screen and no sound, so Node can test them.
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
  NAP_EARLY: 140000          // a tap this long before the nap already wakes the cat
};
const DOG = 0, CAT = 1, PIG = 2;
const animalOf = lane => lane === 0 ? DOG : lane === 3 ? PIG : CAT;

/* chart: { beatUs, barUs, bars, notes: [{ id, lane, bar, at, len, tone, hold, grey }], naps: [bar] } */
function createRound(chart) {
  const notes = chart.notes.map(n => ({ ...n, state: 'open', grade: null, off: null, points: 0, heldFrom: null, filled: false }));
  const played = notes.filter(n => !n.grey);
  const naps = chart.naps.map(bar => ({
    bar, start: bar * chart.barUs, end: (bar + 1) * chart.barUs, state: 'ahead',
    grey: notes.filter(n => n.grey && n.bar === bar)
  }));
  const s = { score: 0, combo: 0, best: 0, notes, naps, fetches: [], events: [], offsets: [] };
  const say = (type, more) => s.events.push({ type, ...more });
  const windowOf = n => n.lane === 3 ? RULES.PIG_GOOD : RULES.WINDOW.good;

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

  /* The dog brings the note back one beat later: onto a grey note of the sleeping cat if one is there. */
  function fetch(n) {
    const at = n.at + chart.beatUs;
    const grey = notes.find(g => g.grey && !g.filled && g.at === at);
    if (grey) grey.filled = true;
    const f = { from: n, at, grey: grey || null, done: false };
    s.fetches.push(f);
    say('fetch', { fetch: f });
  }

  function press(lane, us) {
    let n = null;
    for (const x of played) {
      if (x.at - RULES.PIG_GOOD > us) break;
      if (x.lane === lane && x.state === 'open' && Math.abs(us - x.at) <= windowOf(x)) { n = x; break; }
    }
    if (!n) {
      const nap = animalOf(lane) === CAT && naps.find(x => (x.state === 'ahead' || x.state === 'asleep') && us >= x.start - RULES.NAP_EARLY && us < x.end);
      if (nap) { nap.state = 'woken'; say('woken', { nap, lane, us }); return { kind: 'woken' }; }
      const near = played.find(x => x.lane === lane && Math.abs(x.at - us) < 450000);
      if (near) s.offsets.push(us - near.at);
      s.combo = 0;
      say('extra', { lane, us });
      return { kind: 'extra' };
    }
    for (const nap of naps) if (animalOf(lane) === CAT && n.bar > nap.bar) settle(nap);
    const d = us - n.at, grade = gradeOf(d);
    n.grade = grade; n.off = d; s.offsets.push(d);
    s.combo++; s.best = Math.max(s.best, s.combo);
    const bonus = animalOf(lane) === CAT ? bonusFor(n.bar) : 1;
    if (n.hold) { n.state = 'held'; n.heldFrom = us; }
    else { n.state = 'hit'; add(n, RULES.POINTS[grade] * bonus); }
    say('hit', { note: n, grade, d, bonus });
    if (lane === 0 && grade === 'perfect') fetch(n);
    return { kind: 'hit', note: n, grade, d };
  }

  function finishHold(n, us) {
    const full = us >= n.at + Math.round(n.len * RULES.HOLD_NEEDED);
    n.state = full ? 'eaten' : 'short';
    add(n, Math.round(RULES.POINTS[n.grade] * (full ? 1 : RULES.HOLD_SHORT)));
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
    for (const n of played) {
      if (n.state === 'open' && us > n.at + windowOf(n)) { n.state = 'missed'; s.combo = 0; say('miss', { note: n }); }
      if (n.state === 'held' && us >= n.at + n.len) finishHold(n, us);
    }
    for (const f of s.fetches) if (!f.done && us >= f.at) { f.done = true; s.score += RULES.FETCH_POINTS; say('back', { fetch: f }); }
  }

  function result() {
    const hit = played.filter(n => n.grade), dogs = played.filter(n => n.lane === 0), pigs = played.filter(n => n.lane === 3);
    const sorted = [...s.offsets].sort((a, b) => a - b);
    return {
      score: s.score, best: s.best, notes: played.length, hit: hit.length,
      perfect: hit.filter(n => n.grade === 'perfect').length,
      great: hit.filter(n => n.grade === 'great').length, fair: hit.filter(n => n.grade === 'good').length,
      fetched: s.fetches.filter(f => f.done).length, dogNotes: dogs.length,
      slept: naps.filter(n => n.state === 'slept' || n.state === 'dream').length,
      dreams: naps.filter(n => n.state === 'dream').length, naps: naps.length,
      eaten: pigs.filter(n => n.state === 'eaten').length, pigNotes: pigs.length,
      median: sorted.length ? sorted[sorted.length >> 1] : 0
    };
  }
  return { state: s, press, release, forgive, advance, result, drain: () => s.events.splice(0), bonusFor };
}
if (typeof module !== 'undefined') module.exports = { RULES, createRound, animalOf, DOG, CAT, PIG };
