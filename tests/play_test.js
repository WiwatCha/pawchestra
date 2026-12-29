/* Plays whole songs in a real browser with a pretend player, on six screens, and takes pictures.
   node tests/play_test.js [folder for pictures, or -] [part of the runs, such as 1/2, or songs, such as jingle,elise] */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.resolve(__dirname, '..'), OUT = process.argv[2] && process.argv[2] !== '-' ? process.argv[2] : null, WHICH = process.argv[3] || '1/1', [part, parts] = WHICH.split('/').map(Number);
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, q.url === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); });
/* a player: keys or fingers, `late` ms off, may leave notes out, tap the sleeping cat or leave the ducks alone */
const bot = ({ touch, late = 0, wake = false, slips = 0, ducks = true, fresh = false }) => {
  const R = PAW.R, el = document.getElementById('game'), codes = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'], box = document.documentElement.getBoundingClientRect();
  const half = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--half')), x = l => box.width / 2 - half + half / 2 * (l + 0.5);
  const send = (l, down, ts) => { const e = touch ? new PointerEvent(down ? 'pointerdown' : 'pointerup', { pointerId: 10 + l, clientX: x(l), clientY: innerHeight - 40, bubbles: true, cancelable: true }) : new KeyboardEvent(down ? 'keydown' : 'keyup', { code: codes[l], bubbles: true });
    Object.defineProperty(e, 'timeStamp', { value: ts }); (touch ? el : document.body).dispatchEvent(e); };
  const at = (us, f) => { const go = () => { if (PAW.R !== R || R.over) return; const w = (us - PAW.songAt(performance.now())) / 1000; w > 1 || R.paused && !R.wait || !R.locked && !R.wait ? setTimeout(go, Math.max(4, Math.min(w - 1, 200))) : f(R.zeroMs + us / 1000); }; go(); };
  const met = new Set(); let i = 0; for (const n of PAW.chart.notes) { if (n.grey || slips && ++i % slips === 0) continue; const len = n.hold ? n.len + 40000 : 90000, kind = [0, 1, 1, 2][n.lane];
    if (fresh && !met.has(kind)) { met.add(kind); const go = () => { if (PAW.R.wait && PAW.R.wait.lane === n.lane) setTimeout(() => { send(n.lane, true, performance.now()); at(n.at + len, ts => send(n.lane, false, ts)); }, 400); else setTimeout(go, 10); }; go(); continue; }   // somebody new looks first and taps when the game waits
    at(n.at + late * 1000, ts => send(n.lane, true, ts)); at(n.at + late * 1000 + len, ts => send(n.lane, false, ts)); }
  /* in a solo one note is thrown on every beat, and caught two bars later; somebody new throws the first one when the game waits */
  for (const o of PAW.chart.solos) for (let k = 0; k < PAW.chart.beats; k++) for (const b of [0, 2 * PAW.chart.beats]) { const us = PAW.chart.us(o.bar * PAW.chart.beats + k + b), l = [1, 2, 0, 3][k]; at(us + late * 1000 * !!b, ts => send(l, true, ts)); at(us + late * 1000 * !!b + 90000, ts => send(l, false, ts)); }
  if (ducks) for (const x of PAW.chart.rolls) for (let k = 0; k < x.need; k++) { const us = x.at + x.len * 0.9 * (k + 0.5) / x.need; at(us, ts => send(1 + k % 2, true, ts)); at(us + 50000, ts => send(1 + k % 2, false, ts)); }
  if (wake) for (const more of [0, 90000]) at(PAW.chart.barAt[PAW.chart.naps[0]] + PAW.chart.beatUs + more, ts => { send(1, true, ts); send(1, false, ts + 50); });
};
const SIZES = { pc: [1920, 1080], phone: [390, 844, 1], small: [360, 640, 1], side: [844, 390, 1], ipad: [820, 1180, 1], laptop: [1280, 720] };
const ALL = [   // every song once, every trick, every difficulty
  ['pc', { slips: 7, song: 'jingle' }], ['pc', { song: 'first', fresh: true }], ['phone', { late: 40, song: 'wish' }], ['small', { late: 100, song: 'twinkle' }], ['phone', { song: 'twinkle', diff: 0, fresh: true }], ['side', { wake: true, song: 'birthday' }], ['ipad', { song: 'joy' }],
  ['laptop', { pause: true, song: 'jacques' }], ['phone', { song: 'elise', diff: 2 }], ['pc', { song: 'tell', diff: 2 }], ['small', { song: 'auld', diff: 0, ducks: false }], ['side', { song: 'mountain', diff: 0 }], ['ipad', { song: 'cancan', diff: 1 }],
  ['laptop', { song: 'swan' }], ['phone', { song: 'turca', slips: 5 }], ['pc', { song: 'canon' }], ['small', { song: 'korobeiniki', diff: 2 }], ['side', { song: 'sakura' }], ['laptop', { song: 'chang', diff: 2 }]];
const RUNS = ALL.filter(([, how], i) => parts ? i % parts === part - 1 : WHICH.split(',').includes(how.song)), SHOTS = [4, 13, 24];   // seconds into the song
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] }); let bad = 0;
  const run = async ([size, how]) => {
    const [width, height, touch] = SIZES[size], diff = how.diff == null ? 1 : how.diff, page = await browser.newPage({ viewport: { width, height }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: 1 }), errors = [];
    page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text())); page.on('response', r => r.status() >= 400 && !r.url().includes('favicon') && errors.push(r.status() + ' ' + r.url()));
    const tag = `${size}-${how.song}`, shot = name => OUT && page.screenshot({ path: `${OUT}/${tag}-${name}.jpg`, type: 'jpeg', quality: 80 });
    try {
      await page.addInitScript(([d, fresh]) => { if (!localStorage.length) { localStorage.setItem('pawchestra-2-cfg', '{"all":true}'); localStorage.setItem('pawchestra-2-diff', String(d)); if (!fresh) localStorage.setItem('pawchestra-2-taught', '["dog","cat","pig","fetch"]'); } }, [diff, !!how.fresh]);
      await page.goto(url + '#songs'); await page.waitForFunction(() => document.querySelector('.song:not(:disabled)')); await page.evaluate(id => PAW.goWorld(SONGS.find(s => s.id === id).world), how.song); await page.waitForSelector(`[data-song="${how.song}"]:not(:disabled)`);
      /* the first song of a place is chosen already: choosing it once more would start it */
      const pick = `[data-song="${how.song}"]`; if (!await page.evaluate(id => PAW.song.id === id, how.song)) await (touch ? page.tap(pick) : page.click(pick));
      await page.evaluate(() => Sound.unlock()); await page.waitForFunction(id => PAW.song.id === id, how.song); await page.waitForTimeout(500); await shot('menu'); if (touch) await page.tap('#go'); else await page.keyboard.press('Space');
      /* a lesson only for somebody new, or where the place has a new trick; it can be left at once */
      await page.waitForFunction(() => PAW.R || PAW.LES); const lesson = await page.evaluate(() => !!PAW.LES); assert.equal(lesson, await page.evaluate(id => WORLDS[SONGS.find(s => s.id === id).world].guests.length > 0, how.song), 'a lesson'); if (lesson) { await page.waitForFunction(() => PAW.LES.L); if (touch) await page.tap(await page.isVisible('#lessonOut') ? '#lessonOut' : '#lessonNext'); else await page.keyboard.press('Escape'); }
      await page.waitForFunction(() => PAW.R && !PAW.LES); assert.equal(await page.evaluate(() => PAW.P), null, 'the preview goes on'); if (how.fresh) await page.evaluate(() => { window.WAITS = []; let was = null; setInterval(() => { const w = PAW.R && PAW.R.wait; if (w && !w.any && w !== was) WAITS.push(w.lane); was = w; }, 5); });
      await page.evaluate(`(${bot})(${JSON.stringify({ touch: !!touch, ...how })})`);
      await page.evaluate(() => { window.GAP = 0; let last = 0; const tick = t => { if (last) GAP = Math.max(GAP, t - last); last = t; requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
      await page.evaluate(() => { const a = Sound.ctx.createAnalyser(), d = new Float32Array(a.fftSize = 32768); Sound.master.connect(a); window.LOUD = { peak: 0, rms: [] }; setInterval(() => { a.getFloatTimeDomainData(d); let q = 0; for (const v of d) { q += v * v; LOUD.peak = Math.max(LOUD.peak, Math.abs(v)); } LOUD.rms.push(+(20 * Math.log10(Math.sqrt(q / d.length) + 1e-6)).toFixed(0)); }, 3000); });
      for (const [i, sec] of SHOTS.entries()) { await page.waitForFunction(us => PAW.songAt(performance.now()) > us, sec * 1e6, { timeout: 60000 }); await shot(sec);
        if (how.pause && !i) { await page.keyboard.press('Escape'); await page.waitForTimeout(700); await shot('pause'); const a = await page.evaluate(() => [PAW.songAt(performance.now()), PAW.R.paused]); assert.ok(a[1]); await page.waitForTimeout(200); assert.equal(await page.evaluate(() => PAW.songAt(performance.now())), a[0]); await page.keyboard.press('Escape'); await page.waitForFunction(() => !PAW.R.paused); } }
      await page.waitForFunction(() => PAW.R && PAW.R.result, null, { timeout: 60000 }); const x = await page.evaluate(() => PAW.R.result); await page.waitForTimeout(2600); await shot('end'); const loud = await page.evaluate(() => LOUD); assert.ok(loud.peak > 0.1 && loud.peak <= 1, 'loudness ' + loud.peak);
      const way = await page.evaluate(() => [PAW.R.trip.home(), WAY.x, PAW.R.trip.rate()]); console.log(tag, DIFFS[diff], `hit ${x.hit}/${x.notes} score ${x.score} stars ${x.stars}${x.crown ? ' crown' : ''} band ${x.level} answers ${x.answered}/${x.calls} caught ${x.caught}/${x.mine} flocks ${x.flocks}/${x.rolls} median ${(x.median / 1000).toFixed(1)} ms peak ${loud.peak.toFixed(2)} dB ${loud.rms.join(' ')}`);
      if (how.slips) { assert.ok(x.hit < x.notes); assert.equal(way[0], way[2] >= 0.8); assert.ok(way[0] || way[1] < 0.95); await page.close(); assert.deepEqual(errors, []); return; }
      assert.ok(way[0] && way[1] > 0.98, 'home'); assert.equal(x.hit, x.notes, await page.evaluate(() => 'missed ' + PAW.R.round.state.notes.filter(n => !n.grey && !n.grade).map(n => `${n.lane}@${n.at / 1e6}`).join(' ') + ', longest frame ' + Math.round(window.GAP) + ' ms')); assert.equal(x.level, 4, 'full orchestra'); assert.equal(x.answered, x.calls); if (how.fresh) assert.deepEqual(await page.evaluate(() => WAITS.map(l => [0, 1, 1, 2][l]).sort()), [0, 1, 2], 'the first note of each animal waits'); assert.equal(x.flocks, how.ducks === false ? 0 : x.rolls, 'ducks');
      if (!how.late || how.late < 60) assert.equal(x.dreams, x.naps - (how.wake ? 1 : 0)); else assert.equal(x.slept, x.naps);
      assert.equal(x.stars, 3); assert.equal(x.crown, !how.wake);
      const sync = await page.evaluate(() => PAW.sync); assert.ok(Math.abs(sync - (how.late || 0)) < 16, 'the game learns how late the player is: ' + sync); assert.ok(x.perfect >= x.notes - 20, 'and then the taps are spot on'); assert.equal(x.eaten, x.pigNotes);
      await page.waitForTimeout(300); if (touch) await page.tap('#again'); else await page.keyboard.press('Space');
      const t0 = Date.now(); await page.waitForFunction(() => !PAW.R.over && PAW.songAt(performance.now()) > 0); const again = Date.now() - t0; assert.ok(again < 3100, `slow to start again: ${again}`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, 'too wide');
      await page.evaluate(() => PAW.openMenu()); await page.waitForTimeout(150); await shot('menu2'); assert.equal(await page.evaluate(() => document.querySelectorAll('.song.on .stars i.on').length), x.stars); assert.ok(await page.evaluate(() => [...document.querySelectorAll('#menu button')].filter(b => b.offsetParent).every(b => { const r = b.getBoundingClientRect(); return r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && r.left >= -1; })), 'a button is off the screen');
      assert.deepEqual(errors, []);
    } catch (e) { bad++; console.log('FAILED', tag, e.message, errors); await shot('failed'); }
    await page.close();
  };
  const DIFFS = ['easy', 'normal', 'hard'], list = [...RUNS], work = async () => { for (let r; (r = list.shift());) await run(r); }; await Promise.all(Array.from({ length: 4 }, work));
  await browser.close(); server.close(); console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
})();
