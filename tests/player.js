/* A pretend player for the tests that need no browser: plays a chart, throws in the solos and catches what comes down.
   throws: [[lane, slot]] for every solo · hit(note): µs late, or null to leave it out · ducks: drum for them */
const TOSS = [[1, 0], [2, 2], [0, 4], [1, 5]];
function playAll(createRound, chart, { throws = TOSS, hit = () => 0, ducks = true, each = () => {} } = {}) {
  const r = createRound(chart), acts = [], put = (us, f) => { let i = acts.length; while (i && acts[i - 1].us > us) i--; acts.splice(i, 0, { us, f }); }, seen = new Set();
  const plan = n => { if (n.grey || seen.has(n)) return; seen.add(n); const d = hit(n); if (d == null) return; put(n.at + d, () => r.press(n.lane, n.at + d)); if (n.hold) put(n.at + n.len + 1000, () => r.release(n.lane, n.at + n.len + 1000)); };
  r.state.notes.forEach(plan);
  for (const c of r.state.calls) if (c.solo) for (const [lane, slot] of throws) { if (slot >= c.solo.slots) continue; const us = chart.us(c.bar * chart.beats + slot * c.solo.step); put(us, () => { r.press(lane, us); r.state.notes.forEach(plan); }); }
  if (ducks) for (const x of chart.rolls) for (let i = 0; i < x.need; i++) { const us = x.at + Math.round(x.len * (i + 0.5) / x.need); put(us, () => r.press(1 + i % 2, us)); }
  const log = []; let t = 0; const step = us => { r.advance(us); r.state.notes.forEach(plan); for (const e of r.drain()) { log.push(e); each(e, us, r); } };
  while (acts.length || t < chart.endUs + 1e6) { const next = Math.min(acts.length ? acts[0].us : Infinity, t + 100000); step(next); t = Math.max(t, next); while (acts.length && acts[0].us <= next) acts.shift().f(); }
  step(chart.endUs + 2e6); return { r, log, ...r.result() };
}
module.exports = { playAll, TOSS };
