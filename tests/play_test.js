/* Plays the whole song in a real browser with a pretend player, and takes pictures.
   node tests/play_test.js [folder for pictures] */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.resolve(__dirname, '..'), OUT = process.argv[2];
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, q.url === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); });
/* a player: keys or fingers, `late` ms off, may leave notes out or tap the sleeping cat */
const bot = ({ touch, late = 0, wake = false, slips = false }) => {
  const R = PAW.R, el = document.getElementById('game'), codes = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'], box = document.documentElement.getBoundingClientRect();
  const half = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--half')), x = l => box.width / 2 - half + half / 2 * (l + 0.5);
  const send = (l, down, ts) => { const e = touch ? new PointerEvent(down ? 'pointerdown' : 'pointerup', { pointerId: 10 + l, clientX: x(l), clientY: innerHeight - 40, bubbles: true, cancelable: true }) : new KeyboardEvent(down ? 'keydown' : 'keyup', { code: codes[l], bubbles: true });
    Object.defineProperty(e, 'timeStamp', { value: ts }); (touch ? el : document.body).dispatchEvent(e); };
  const at = (us, f) => { const go = () => { if (PAW.R !== R || R.over) return; const w = (us - PAW.songAt(performance.now())) / 1000; w > 1 || R.paused || !R.locked ? setTimeout(go, Math.max(4, Math.min(w - 1, 200))) : f(R.zeroMs + us / 1000); }; go(); };
  for (const n of PAW.chart.notes) { if (n.grey || slips && (n.id % 7 === 5 || n.id > 40 && n.id < 47)) continue; const len = n.hold ? n.len + 40000 : 90000;
    at(n.at + late * 1000, ts => send(n.lane, true, ts)); at(n.at + late * 1000 + len, ts => send(n.lane, false, ts)); }
  if (wake) at(3 * PAW.chart.barUs + PAW.chart.beatUs, ts => { send(1, true, ts); send(1, false, ts + 50); });
};
const SIZES = { pc: [1920, 1080], phone: [390, 844, 1], small: [360, 640, 1], side: [844, 390, 1], ipad: [820, 1180, 1], laptop: [1280, 720] };
const RUNS = [['pc', { slips: true, song: 'jingle' }], ['pc', { song: 'first' }], ['phone', { late: 40, song: 'wish' }], ['small', { late: 100, song: 'twinkle' }], ['side', { wake: true, song: 'birthday' }], ['ipad', { song: 'joy' }], ['laptop', { pause: true, song: 'jacques' }]];   // every song once
const SHOTS = { 0.4: 'first', 2.3: 'pig', 3.45: 'nap', 4.3: 'dream', 7.4: 'napig', 9.45: 'plain' };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] }); let bad = 0;
  const run = async ([size, how]) => {
    const [width, height, touch] = SIZES[size], page = await browser.newPage({ viewport: { width, height }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: 1 }), errors = [];
    page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text())); page.on('response', r => r.status() >= 400 && !r.url().includes('favicon') && errors.push(r.status() + ' ' + r.url()));
    const tag = size + (how.slips ? 'slips' : ''), shot = name => OUT && page.screenshot({ path: `${OUT}/${tag}-${name}.jpg`, type: 'jpeg', quality: 80 });
    try {
      await page.goto(url); await page.waitForFunction(() => document.querySelector('.song:not(:disabled)')); await shot('menu');
      const pick = `[data-song="${how.song || 'first'}"]`; if (touch) await page.tap(pick); else { await page.focus(pick); await page.keyboard.press('Space'); } await shot('how'); await page.waitForTimeout(100);
      if (touch) await page.tap('#play'); else await page.keyboard.press('Space');
      await page.waitForFunction(() => PAW.R); await page.evaluate(`(${bot})(${JSON.stringify({ touch: !!touch, ...how })})`);
      await page.evaluate(() => { const a = Sound.ctx.createAnalyser(), d = new Float32Array(a.fftSize = 32768); Sound.master.connect(a); window.LOUD = { peak: 0, rms: [] }; setInterval(() => { a.getFloatTimeDomainData(d); let q = 0; for (const v of d) { q += v * v; LOUD.peak = Math.max(LOUD.peak, Math.abs(v)); } LOUD.rms.push(+(20 * Math.log10(Math.sqrt(q / d.length) + 1e-6)).toFixed(0)); }, 1500); });
      const barUs = await page.evaluate(() => PAW.chart.barUs);
      for (const [bar, name] of Object.entries(SHOTS)) { await page.waitForFunction(us => PAW.songAt(performance.now()) > us, +bar * barUs, { timeout: 60000 }); await shot(name);
        if (how.pause && name === 'pig') { await page.keyboard.press('Escape'); await page.waitForTimeout(700); await shot('pause'); const a = await page.evaluate(() => [PAW.songAt(performance.now()), PAW.R.paused]); assert.ok(a[1]); await page.keyboard.press('Escape'); await page.waitForFunction(() => !PAW.R.paused); } }
      await page.waitForFunction(() => PAW.R && PAW.R.result, null, { timeout: 60000 }); const x = await page.evaluate(() => PAW.R.result); await page.waitForTimeout(3200); await shot('end'); const loud = await page.evaluate(() => LOUD); console.log(size, 'peak', loud.peak.toFixed(2), 'dB each 1.5 s', loud.rms.join(' ')); assert.ok(loud.peak > 0.1 && loud.peak <= 1, 'loudness');
      const way = await page.evaluate(() => [PAW.R.trip.home(), WAY.x, PAW.R.trip.rate()]); console.log(tag, JSON.stringify(x), way.join(' '));
      if (how.slips) { assert.ok(x.hit < x.notes); assert.equal(way[0], way[2] >= 0.8); assert.ok(way[0] || way[1] < 0.95); await page.close(); assert.deepEqual(errors, []); return; }
      assert.ok(way[0] && way[1] > 0.98, 'home'); assert.equal(x.hit, x.notes);
      if (!how.late || how.late < 60) assert.equal(x.dreams, x.naps - (how.wake ? 1 : 0)); else assert.equal(x.slept, x.naps);
      assert.equal(x.stars, 3); assert.equal(x.crown, !how.wake);
      const sync = await page.evaluate(() => PAW.sync); console.log(tag, 'sync', sync); assert.ok(Math.abs(sync - (how.late || 0)) < 16, 'the game learns how late the player is'); assert.ok(x.perfect >= x.notes - 20, 'and then the taps are spot on'); assert.equal(x.eaten, x.pigNotes);
      await page.waitForTimeout(600); if (touch) await page.tap('#again'); else await page.keyboard.press('Space');
      const t0 = Date.now(); await page.waitForFunction(() => !PAW.R.over && PAW.songAt(performance.now()) > 0); console.log(size, 'back in play after', Date.now() - t0, 'ms');
      const o = await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth]); assert.ok(o[0] <= 0, 'too wide');
      await page.evaluate(() => PAW.openMenu()); await page.waitForTimeout(150); await shot('menu2'); assert.equal(await page.evaluate(() => document.querySelectorAll('.stars i.on').length), x.stars); assert.ok(await page.evaluate(() => document.querySelector('.songs').lastChild.getBoundingClientRect().right <= innerWidth + 1));
      assert.deepEqual(errors, []);
    } catch (e) { bad++; console.log('FAILED', size, e.message, errors); await shot('failed'); }
    await page.close();
  };
  for (let i = 0; i < RUNS.length; i += 7) await Promise.all(RUNS.slice(i, i + 7).map(run));
  await browser.close(); server.close(); console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
})();
