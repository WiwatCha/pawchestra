/* Several keys at once, sent through the browser's own keyboard input: chords, a held apple with other keys, and a chord on which
   a new player's first note waits.   node tests/keys_test.js   (needs Playwright, about 45 seconds) */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.resolve(__dirname, '..'), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, q.url === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); });
const CODE = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
/* apart: ms between two keys of one chord · along: also taps the notes the dog brings to the sleeping cat · fresh: somebody who has never played */
const RUNS = [{ song: 'tell', apart: 0 }, { song: 'turca', apart: 25, along: true }, { song: 'cancan', apart: 45, along: true }, { song: 'mountain', apart: 15, fresh: true }];
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); let bad = 0;
  await Promise.all(RUNS.map(async how => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = []; page.on('pageerror', e => errors.push(e.message));
    try {
      await page.addInitScript(fresh => { localStorage.setItem('pawchestra-2-cfg', '{"all":true}'); localStorage.setItem('pawchestra-2-taught', fresh ? '[]' : '["dog","cat","pig","fetch","solo"]'); }, !!how.fresh);
      await page.goto(url + '#songs'); await page.waitForFunction(() => document.querySelector('.song:not(:disabled)'));
      /* a new player's first note is made part of a chord of two animals */
      await page.evaluate(({ song, fresh }) => { PAW.setSong(song, 2); if (fresh) { const n = PAW.chart.notes, by = n.findIndex(a => !a.grey && a.lane === 0 && n.some(b => b !== a && !b.grey && b.at === a.at)), at = n[by].at; for (const x of n) if (!x.grey && x.at < at) x.at = -9e9; const keep = n.filter(x => x.at > -1e9); keep.forEach((x, i) => { x.id = i; }); PAW.chart.notes.splice(0, n.length, ...keep); } return startRound(); }, how);
      const cdp = await page.context().newCDPSession(page), send = (type, l) => cdp.send('Input.dispatchKeyEvent', { type, code: CODE[l], key: 'dfjk'[l], windowsVirtualKeyCode: [68, 70, 74, 75][l] }), nap = ms => new Promise(r => setTimeout(r, ms));
      let after = -Infinity;
      if (how.fresh) {   // whoever is new looks first, and then presses both keys together, the other one first
        for (;;) {
          await page.waitForFunction(() => PAW.R.wait || ['dog', 'cat', 'pig'].every(k => taught.includes(k) || !PAW.chart.notes.some(n => !n.grey && KINDS[animalOf(n.lane)] === k)) || PAW.R.over, null, { timeout: 40000 });
          const w = await page.evaluate(() => PAW.R.wait && { lane: PAW.R.wait.lane, at: PAW.R.wait.at, all: PAW.chart.notes.filter(n => !n.grey && n.at === PAW.R.wait.at).map(n => [n.lane, n.len / 1000]) }); if (!w) break; await nap(150);
          const keys = w.all.sort((a, b) => (a[0] === w.lane) - (b[0] === w.lane)); for (const [l] of keys) { await send('keyDown', l); await nap(how.apart); }
          after = Math.max(after, w.at); await Promise.all(keys.map(async ([l, len]) => { await nap(Math.max(90, len + 200)); await send('keyUp', l); }));
          if (w.all.length > 1) { const got = await page.evaluate(at => PAW.R.round.state.notes.filter(n => !n.grey && n.at === at).map(n => !!n.grade), w.at); assert.ok(got.every(Boolean), 'a chord on the note that waits: ' + got); how.met = true; break; }
        }
        assert.ok(how.met, 'no chord waited'); console.log('ok    new player, chord on the first note'); return;
      }
      await page.waitForFunction(() => PAW.R && PAW.R.locked); const [zero, notes] = await page.evaluate(() => [PAW.R.zeroMs + performance.timeOrigin, PAW.chart.notes.map(n => ({ lane: n.lane, at: n.at / 1000, len: n.len / 1000, grey: !!n.grey, dog: n.grey && PAW.chart.notes.some(d => !d.grey && d.lane === 0 && d.next === n.at) }))]);
      const acts = [], beat = new Map(); for (const n of notes) { if (n.grey && !(how.along && n.dog && notes.some(m => !m.grey && m.at === n.at))) continue; const i = beat.get(n.at) || 0; beat.set(n.at, i + 1); acts.push([n.at + i * how.apart, 'keyDown', n.lane], [n.at + i * how.apart + (n.len ? n.len + 20 : 80), 'keyUp', n.lane]); }
      for (const x of await page.evaluate(() => PAW.chart.rolls.map(x => [x.at / 1000, x.len / 1000, x.need]))) for (let k = 0; k < x[2]; k++) { const at = x[0] + x[1] * 0.9 * (k + 0.5) / x[2]; acts.push([at, 'keyDown', 1 + k % 2], [at + 40, 'keyUp', 1 + k % 2]); }
      /* in a solo two keys go up together, and are caught together */
      for (const at of await page.evaluate(() => PAW.chart.solos.flatMap(o => [0, 1, 2].flatMap(k => [0, 2 * PAW.chart.beats].map(b => PAW.chart.us(o.bar * PAW.chart.beats + k + b) / 1000))))) for (const l of [0, 3]) acts.push([at + (l ? how.apart : 0), 'keyDown', l], [at + (l ? how.apart : 0) + 80, 'keyUp', l]);
      acts.sort((a, b) => a[0] - b[0]); for (const [t, type, lane] of acts) { const w = zero + t - Date.now(); if (w > 1) await nap(w); await send(type, lane); }
      await page.waitForFunction(() => PAW.R.result, null, { timeout: 30000 }); const x = await page.evaluate(() => ({ ...PAW.R.result, chords: Object.values(PAW.R.round.state.notes.filter(n => !n.grey).reduce((m, n) => { (m[n.at] = m[n.at] || []).push(!!n.grade); return m; }, {})).filter(q => q.length > 1) }));
      console.log('ok   ', how.song, `hit ${x.hit}/${x.notes}, spot on ${x.perfect}, chords ${x.chords.length}, naps slept ${x.slept}/${x.naps}, noises ${x.wrong}`);
      assert.ok(x.chords.length > 5); assert.ok(x.chords.every(q => q.every(Boolean)), 'a chord lost a key'); assert.equal(x.hit, x.notes); assert.equal(x.slept, x.naps); assert.equal(x.wrong, 0); assert.deepEqual(errors, []);
    } catch (e) { bad++; console.log('FAILED', how.song, e.message, errors); } finally { await page.close(); }
  }));
  await browser.close(); server.close(); console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
})();
