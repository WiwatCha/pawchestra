/* The lessons and the piano, in a browser: node tests/lesson_test.js [folder for pictures, or -] [part of a name]
   The hands play every lesson without a slip, a player who copies them goes on by itself, one who does not gets another try, and whoever leaves finds the song as it was. */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2] !== '-' && process.argv[2], ONLY = process.argv[3] || '', TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const SIZES = { pc: [1920, 1080], phone: [390, 844, 1], small: [360, 640, 1], side: [844, 390, 1], ipad: [820, 1180, 1], laptop: [1280, 720] };
/* taps what is due, through the piano when there is one. sloppy: never */
const player = how => { const s = window.TAPS = { sloppy: false, down: [] }, send = (on, lane) => how.piano ? FAKE.send([on ? 0x90 : 0x80, [40, 50, 62, 80][lane], on ? 90 : 0]) : on ? press(lane, performance.now()) : letGo(lane, performance.now());
  setInterval(() => { const L = PAW.LES; if (!L || L.mode !== 'try' || !R || R.over || s.sloppy) return; const now = songAt(performance.now());
    for (const d of s.down) if (!d.up && now > d.to) { d.up = true; send(false, d.lane); } s.down = s.down.filter(d => !d.up);
    if (R.wait) { if (!s.waited) { s.waited = true; const n = R.wait; setTimeout(() => { s.waited = false; const lane = n.any ? L.L.toss[0][1] : n.lane; if (n.any) s.toss = 1; send(true, lane); s.down.push({ lane, to: n.at + (n.len || 60000) }); n.mine = true; }, 150); } return; }
    if (R.paused) return; for (const n of R.round.state.notes) if (!n.grey && n.state === 'open' && !n.mine && !(L.first && n.id === L.first.id) && now >= n.at) { n.mine = true; send(true, n.lane); s.down.push({ lane: n.lane, to: n.at + (n.len || 60000) }); }
    for (const x of L.L.toss || []) { const k = L.L.toss.indexOf(x); if (k === s.toss && now >= chart.us(x[0])) { s.toss++; send(true, x[1]); s.down.push({ lane: x[1], to: now + 60000 }); } }
    for (const x of R.round.state.rolls) if (now > x.at && now < x.at + x.len && x.count < x.need && now - (s.duck || 0) > 150000) { s.duck = now; send(true, 1); send(false, 1); } if (s.duck > now) s.duck = 0; }, 5); };
const fake = () => { const input = { name: 'Test Piano', state: 'connected', onmidimessage: null }, access = { inputs: new Map([['a', input]]), onstatechange: null }; window.FAKE = { input, access, send: data => input.onmidimessage({ data: new Uint8Array(data), timeStamp: performance.now() }) }; navigator.requestMIDIAccess = async () => access; };
(async () => {
  const server = http.createServer((q, r) => { const p = path.join(ROOT, q.url === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPE[path.extname(p)] || 'text/plain' }); fs.createReadStream(p).pipe(r); });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch(); let bad = 0;
  const visit = async (name, size, store, f, piano) => {
    if (!name.includes(ONLY)) return;
    const [width, height, touch] = SIZES[size], page = await browser.newPage({ viewport: { width, height }, hasTouch: !!touch, isMobile: !!touch }), errors = [];
    page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text()) && errors.push(m.text()));
    try {
      if (piano) await page.addInitScript(fake); await page.addInitScript(st => { if (!localStorage.length) for (const k in st) localStorage.setItem('pawchestra-2-' + k, JSON.stringify(st[k])); }, store);
      await page.goto(url + '#songs'); await page.waitForFunction(() => window.PAW && !document.querySelector('#go').disabled); await f(page, sel => touch ? page.tap(sel) : page.click(sel), s => OUT && page.screenshot({ path: `${OUT}/${name}-${size}-${s}.jpg`, type: 'jpeg', quality: 80 }));
      assert.deepEqual(errors, []); console.log('ok     ' + name, size);
    } catch (e) { bad++; console.log('FAILED ' + name, size, e.message, (e.stack.match(/lesson_test.js:\d+:\d+/) || [])[0], errors); await page.screenshot({ path: `${OUT || '/tmp'}/${name}-failed.jpg`, type: 'jpeg' }); }
    await page.close();
  };
  const KNOWN = { taught: ['dog', 'cat', 'pig', 'fetch'], cfg: { all: true } };
  /* some lessons, one after the other: watch, try, on to the next */
  const lessons = (size, ids, piano) => visit('lessons-' + ids[0], size, KNOWN, async (page, tap, shot) => {
    const before = await page.evaluate(() => [PAW.song.id, PAW.chart.notes.length, PAW.diff]);
    if (piano) { await tap('#toOptions'); await tap('#toPiano'); await page.waitForFunction(() => PIANO.state === 'ready'); await shot('piano'); await tap('#piano .back'); }
    await page.evaluate(`(${player})(${JSON.stringify({ piano: !!piano })})`); await page.evaluate(ids => Sound.unlock().then(() => PAW.openLessons(ids, false)), ids);
    for (const [i, id] of ids.entries()) {
      await page.waitForFunction(id => PAW.LES.L && PAW.LES.L.id === id && PAW.LES.mode === 'watch' && PAW.LES.ended, id, { timeout: 30000, polling: 20 });
      const seen = await page.evaluate(() => { const r = R.round.result(); return { r, home: R.trip.home(), at: WAY.homeAt, slips: R.trip.state.slips, well: lessonWell(r, R.trip.home(), PAW.LES.L), skipped: chart.notes.filter(n => n.skip).length }; });
      assert.ok(seen.well, id + ' the hands: ' + JSON.stringify(seen)); assert.equal(seen.r.hit, seen.r.notes - seen.skipped); assert.equal(seen.slips, seen.skipped); if (id === 'home') assert.ok(seen.home && seen.at != null, 'not home');
      assert.deepEqual(await page.evaluate(() => taught), KNOWN.taught, 'the hands taught something');
      await page.waitForFunction(() => PAW.LES.state === 'ok', null, { timeout: 30000, polling: 20 }); await page.waitForTimeout(200); await shot(id + '-ok'); assert.ok(await page.evaluate(id => store.get('lessons', []).includes(id), id));
      if (i === ids.length - 1) { await page.waitForTimeout(2200); assert.equal(await page.evaluate(() => PAW.LES.state), 'ok'); }
    }
    await tap('#lessonNext'); assert.deepEqual(await page.evaluate(() => [document.body.dataset.page, PAW.LES, PAW.R]), ['menu', null, null]); assert.deepEqual(await page.evaluate(() => [PAW.song.id, PAW.chart.notes.length, PAW.diff]), before); await page.waitForFunction(() => V.menu, null, { timeout: 2000 });
  }, piano);
  const jobs = [
    () => lessons('phone', ['line', 'dog', 'cat']), () => lessons('pc', ['pig', 'band', 'duck'], true), () => lessons('side', ['frog', 'owl', 'home']), () => lessons('small', ['solo']),
    /* the very first song begins at once, and its notes wait. A song with a new trick shows the lesson for it once */
    () => visit('first', 'small', { cfg: { all: true } }, async (page, tap, shot) => {
      await tap('#go'); await page.waitForFunction(() => PAW.R); assert.equal(await page.evaluate(() => PAW.LES), null, 'a lesson before the first song'); await shot('first'); assert.equal(await page.evaluate(() => PAW.chart.id), 'twinkle'); await page.waitForFunction(() => PAW.R.wait, null, { timeout: 15000 });
      await page.evaluate(() => { PAW.openMenu(); PAW.goWorld(1); }); await page.waitForFunction(() => PAW.song.world === 1); await tap('#go'); await page.waitForFunction(() => PAW.LES && PAW.LES.L); assert.ok(await page.evaluate(() => document.querySelector('#lessonOut').hidden), 'two buttons that do the same'); await tap('#lessonNext'); await page.waitForFunction(() => PAW.R && !PAW.LES);
      await page.evaluate(() => PAW.openMenu()); await tap('#go'); await page.waitForFunction(() => PAW.R, null, { timeout: 3000 }); assert.equal(await page.evaluate(() => PAW.LES), null, 'the lessons came twice');
    }),
    /* nobody taps after the first note: it says so and begins again. Two tries, then the hands once more. The window is left and comes back. Every key */
    () => visit('sloppy', 'laptop', KNOWN, async page => {
      await page.keyboard.press('Tab'); await page.evaluate(() => { document.activeElement.blur(); }); await page.click('#toHow'); await page.waitForFunction(() => PAW.LES && PAW.LES.L && PAW.R && !PAW.R.over); assert.equal(await page.evaluate(() => document.querySelectorAll('#lessonTabs button').length), 10);
      await page.waitForFunction(() => songAt(performance.now()) > 0); await page.keyboard.press('KeyF'); await page.waitForFunction(() => PAW.LES.mode === 'try' && PAW.R.wait, null, { timeout: 9000 }); await page.keyboard.press('KeyJ'); assert.ok(await page.evaluate(() => !!PAW.R.wait), 'another lane let it go'); await page.keyboard.press('KeyF');
      await page.waitForFunction(() => PAW.LES.state === 'again', null, { timeout: 15000 }); await page.waitForFunction(() => PAW.LES.state === 'try' && PAW.LES.fails === 1, null, { timeout: 5000 });
      await page.evaluate(() => dispatchEvent(new Event('blur'))); assert.equal(await page.evaluate(() => PAW.LES.state), 'rest'); assert.equal(await page.evaluate(() => byKeys()), true); await page.waitForTimeout(300); await page.evaluate(() => dispatchEvent(new Event('focus'))); await page.waitForFunction(() => PAW.LES.state === 'try' && !PAW.R.over);
      await page.keyboard.press('ArrowRight'); assert.equal(await page.evaluate(() => PAW.LES.i), 1); await page.keyboard.press('Space'); assert.equal(await page.evaluate(() => PAW.LES.i), 2); await page.keyboard.press('ArrowLeft'); await page.waitForFunction(() => PAW.LES.L.id === 'dog'); await page.setViewportSize({ width: 700, height: 900 }); await page.waitForTimeout(200); await page.keyboard.press('Escape'); assert.equal(await page.evaluate(() => document.body.dataset.page + PAW.LES), 'menunull');
    }),
    /* a small keyboard: the range is set, a key in each part is its lane, and a cable pulled out lets go */
    () => visit('piano', 'phone', KNOWN, async (page, tap, shot) => {
      await tap('#toOptions'); await tap('#toPiano'); await page.waitForFunction(() => PIANO.state === 'ready'); assert.match(await page.textContent('#pianoSay'), /Test Piano/); await tap('#pianoSet'); for (const n of [48, 72]) await page.evaluate(n => { FAKE.send([0x90, n, 80]); FAKE.send([0x80, n, 0]); }, n); assert.deepEqual(await page.evaluate(() => PIANO.range), { lo: 48, hi: 72 }); await page.evaluate(() => FAKE.send([0x90, 57, 80])); await shot('range'); await page.evaluate(() => FAKE.send([0x90, 57, 0])); await tap('#piano .back');
      await tap('#go'); await page.waitForFunction(() => PAW.R && songAt(performance.now()) > PAW.R.first - 500000, null, { timeout: 15000 });
      const lanes = await page.evaluate(() => { const got = []; for (const n of [48, 55, 61, 72, 30, 100]) { FAKE.send([0x99, n, 70]); got.push([0, 1, 2, 3].filter(l => R.held[l]).join()); FAKE.send([0x89, n, 0]); got.push([0, 1, 2, 3].filter(l => R.held[l]).join()); } return got; }); assert.equal(await page.evaluate(() => byKeys()), false); assert.deepEqual(lanes, ['0', '', '1', '', '2', '', '3', '', '0', '', '3', '']);
      assert.deepEqual(await page.evaluate(() => { FAKE.send([0xb0, 64, 127]); FAKE.send([0xf8]); FAKE.send([0x90, 50, 80]); const a = R.held[0]; FAKE.input.state = 'disconnected'; FAKE.access.onstatechange(); return [a, R.held[0], PIANO.state]; }), [true, false, 'none']);
    }, true)];
  const work = async () => { for (let j; (j = jobs.shift());) await j(); }; await Promise.all([work(), work(), work()]);
  await browser.close(); server.close(); console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
})();
