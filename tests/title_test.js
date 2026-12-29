/* The first page and the story, in a browser on six screens: node tests/title_test.js [folder for pictures, or -]
   Somebody new sees the story once, on the way to the songs; who has played before does not; and every button is on the screen. */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2] !== '-' && process.argv[2], TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const SIZES = { pc: [1920, 1080], phone: [390, 844, 1], small: [360, 640, 1], side: [844, 390, 1], ipad: [820, 1180, 1], laptop: [1280, 720] };
(async () => {
  const server = http.createServer((q, r) => { const p = path.join(ROOT, q.url === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPE[path.extname(p)] || 'text/plain' }); fs.createReadStream(p).pipe(r); });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch(); let bad = 0;
  for (const [size, [width, height, touch]] of Object.entries(SIZES)) for (const still of size === 'phone' ? [false, true] : [false]) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: !!touch, isMobile: !!touch, reducedMotion: still ? 'reduce' : 'no-preference' }), page = await context.newPage(), errors = [], name = size + (still ? '-still' : ''); page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text()));
    const on = () => page.evaluate(() => document.body.dataset.page), press = s => touch ? page.tap(s) : page.click(s), shot = s => OUT && page.screenshot({ path: `${OUT}/${name}-${s}.png` });
    const fits = () => page.evaluate(() => { const all = [...document.querySelectorAll('.page:not([hidden]) button,.page:not([hidden]) p')].filter(b => b.offsetParent).map(b => [b.id, b.getBoundingClientRect()]); return all.filter(([, r]) => r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1).map(x => x[0]); });
    try {
      await page.goto(url); await page.waitForTimeout(1500); assert.equal(await on(), 'title'); assert.deepEqual(await fits(), []);
      for (const s of [2, 7, 18.2, 19.7, 23]) { await page.evaluate(s => { TTL.t0 = performance.now() - s * 1000; }, s); await page.waitForTimeout(120); await shot('title-' + s); }
      const nose = await page.evaluate(() => TTL.spots.map(s => [s.x, s.y - s.h / 3])); assert.equal(nose.length, 3); for (const [k, [x, y]] of nose.entries()) { await (touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)); await page.waitForTimeout(150); assert.deepEqual(await page.evaluate(k => [TTL.said.k, TTL.pokes[k]], k), [k, 1], 'a pat on the nose'); } await shot('pat');
      await press('#start'); assert.equal(await on(), 'tale', 'somebody new sees the story');
      for (let i = 0; i < 6; i++) {
        assert.equal(await page.evaluate(() => PAW.TALE.i), i); await page.evaluate(() => { PAW.TALE.t0 -= 6000; }); await page.waitForTimeout(1700); assert.deepEqual(await fits(), [], 'scene ' + i); await shot('tale-' + i);
        assert.ok(await page.evaluate(() => PAW.TALE.joke)); if (i === 2) { await press('#taleBack'); assert.equal(await page.evaluate(() => PAW.TALE.i), 1); await press('#taleNext'); assert.equal(await page.evaluate(() => PAW.TALE.i), 1, 'first the rest of the words'); await press('#taleNext'); await page.evaluate(() => { PAW.TALE.t0 -= 6000; }); await page.waitForTimeout(100); }
        await press('#taleNext');
      }
      /* who has never played goes straight on into the first song */
      await page.waitForFunction(() => PAW.R && !PAW.LES, null, { timeout: 15000 }); assert.equal(await page.evaluate(() => PAW.song.id), 'twinkle'); await page.waitForFunction(() => PAW.R.wait, null, { timeout: 15000 }); await shot('first'); await page.evaluate(() => { taught.push('cat'); store.set('taught', taught); PAW.openMenu(); });
      assert.equal(await on(), 'menu'); await press('#toTitle'); assert.equal(await on(), 'title'); await press('#start'); assert.equal(await on(), 'menu', 'the story comes by itself only once');
      await page.evaluate(() => PAW.openTitle()); await press('#toTale'); assert.equal(await on(), 'tale'); await press('#taleSkip'); assert.equal(await on(), 'menu');
      await page.reload(); assert.equal(await on(), 'title'); if (!touch) { await page.evaluate(() => document.activeElement.blur()); await page.keyboard.press('Space'); assert.equal(await on(), 'menu'); }
      await page.evaluate(() => { localStorage.clear(); localStorage.setItem('pawchestra-2-bests', '{"twinkle:1":{"score":9,"stars":1}}'); }); await page.reload(); assert.equal(await page.textContent('#start'), 'เล่นต่อ'); await press('#start'); assert.equal(await on(), 'tale', 'who has played but not seen the story sees it too'); await page.reload(); await press('#start'); assert.equal(await on(), 'tale', 'closing the page halfway does not count'); await press('#taleSkip'); assert.equal(await on(), 'menu', 'skipping goes to the songs'); await page.reload(); await press('#start'); assert.equal(await on(), 'menu', 'and it is not shown again');
      assert.deepEqual(errors, []); console.log('ok', name);
    } catch (e) { bad++; console.log('FAILED', name, e.message, errors); await shot('failed'); }
    await context.close();
  }
  await browser.close(); server.close(); console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
})();
