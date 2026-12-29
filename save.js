/* Saving and loading. The game saves by itself after every song. Here somebody keeps three games apart, starts a new one, or takes a game to another device as a code.
   A saved game holds the stars, the scores, the hats and where the tour is; not the timing, the volume or songs from files: those belong to the device. */
'use strict';
let saveFrom = 'title';
const hasGame = () => Object.keys(bests).some(k => !k.startsWith('own-')) || daily.got > 0;
const gameNow = () => ({ v: 1, at: Date.now(), bests: Object.fromEntries(Object.entries(bests).filter(([k]) => !k.startsWith('own-'))), daily: { ...daily }, taught: [...taught], worn: [...worn], world, song: store.get('song', 'twinkle'), diff, lessons: store.get('lessons', []), tale: store.get('story', false) });
const within = (v, lo, hi, or) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : or;
/* only what the game knows gets in, whatever a code or an old save holds. null: this is no saved game */
function gameFrom(x) {
  if (!x || typeof x !== 'object' || x.v !== 1 || !x.bests || typeof x.bests !== 'object') return null; const list = (v, ok) => Array.isArray(v) ? [...new Set(v.filter(ok))] : [], b = {};
  for (const s of SONGS) for (const d of [0, 1, 2]) { const o = x.bests[`${s.id}:${d}`]; if (o && typeof o === 'object') b[`${s.id}:${d}`] = { score: within(o.score, 0, 1e8, 0), stars: within(o.stars, 0, 3, 0), crown: !!o.crown }; }
  const D = x.daily && typeof x.daily === 'object' ? x.daily : {}, day = /^\d{4}-\d\d-\d\d$/.test(D.last) ? D.last : '';
  return { v: 1, at: within(x.at, 0, 8e14, 0), bests: b, daily: { got: within(D.got, 0, 9999, 0), last: day, streak: within(D.streak, 0, 9999, 0), ...(/^\d{4}-\d\d-\d\d$/.test(D.topDay) ? { topDay: D.topDay, top: within(D.top, 0, 1e8, 0) } : {}) }, taught: list(x.taught, k => k === 'basics' || k === 'fetch' || LESSONS.some(l => l.id === k)), worn: [0, 1, 2].map(i => Array.isArray(x.worn) && HATS.some(h => h.id === x.worn[i]) ? x.worn[i] : ''),
    world: within(x.world, 0, OWN_WORLD, 0), song: SONGS.some(s => s.id === x.song) ? x.song : 'twinkle', diff: within(x.diff, 0, 2, 1), lessons: list(x.lessons, k => LESSONS.some(l => l.id === k)), tale: !!x.tale };
}
const starsIn = x => Object.values(x.bests).reduce((n, b) => n + b.stars, 0) + x.daily.got;
/* the game that is played now becomes this one. What it was is kept once, so nothing is lost by a slip of the finger */
function gameSet(x, keep = true) {
  if (keep && hasGame()) store.set('undo', gameNow()); const own = Object.fromEntries(Object.entries(bests).filter(([k]) => k.startsWith('own-')));
  bests = { ...own, ...x.bests }; daily = { ...x.daily }; taught = [...x.taught]; worn = [...x.worn]; world = x.world; today = null; TTL.fresh = true;
  for (const [k, v] of Object.entries({ bests, daily, taught, worn, world, song: x.song, diff: x.diff, lessons: x.lessons, story: x.tale })) store.set(k, v); for (let i = 0; i <= OWN_WORLD; i++) try { localStorage.removeItem('pawchestra-2-last-' + i); } catch {}
  levels.clear(); setSong(x.song, x.diff);
}
const EMPTY = () => gameFrom({ v: 1, at: 0, bests: {} });
/* ---------- the code: letters and digits only, with a sum at the end that finds a slip in copying ---------- */
const sumOf = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
function codeOf(x) { const b = {}; for (const [k, v] of Object.entries(x.bests)) b[k] = [v.score, v.stars, v.crown ? 1 : 0]; const s = btoa(JSON.stringify({ ...x, bests: b })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return `PAW1.${s}.${sumOf(s)}`; }
function codeRead(text) { try { const m = /PAW1\.([\w-]+)\.([0-9a-z]+)/.exec(text.replace(/\s+/g, '')); if (!m || sumOf(m[1]) !== m[2]) return null; const x = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))); for (const k in x.bests) { const [score, stars, crown] = x.bests[k]; x.bests[k] = { score, stars, crown: !!crown }; } return gameFrom(x); } catch { return null; } }

/* ---------- the page ---------- */
const slotGet = i => gameFrom(store.get('slot-' + i, null));
function slotSet(i, x) { store.set('slot-' + i, x); return JSON.stringify(store.get('slot-' + i, null)) === JSON.stringify(x); }
const dayOf = ms => { const d = new Date(ms); return isNaN(d) || !ms ? '' : d.toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
const saveSay = (text, bad = false) => { phrases($('saveSay'), text); $('saveSay').classList.toggle('bad', bad); };
/* a button that asks once more before it does something */
function sureButton(text, sure, f, cls = 'plain') { const b = el('button', cls, text); b.dataset.sfx = 'own'; let t = 0; b.addEventListener('click', () => { if (!sure) return f(); if (b.dataset.sure) { clearTimeout(t); return f(); } b.dataset.sure = 1; b.textContent = sure; sfx('no'); t = setTimeout(() => { delete b.dataset.sure; b.textContent = text; }, 3000); }); return b; }
/* the three with the hats of that game */
function trio(x) { const c = el('canvas', 'trio'); c.width = 108; c.height = 50; const p = c.getContext('2d'); [0, 1, 2].forEach(k => drawPet(p, k * 2, 0, k * 32 - 4, 6, 1, x.worn[k])); return c; }
function saveCard(name, x, buttons) { const row = el('div', 'slot' + (x ? '' : ' empty')), text = el('div', 'what'); text.append(el('b', '', name), el('span', '', x ? `★ ${starsIn(x)} · ${placeOf(x.world).name}` : 'ว่างอยู่')); if (x && x.at) text.append(el('small', '', dayOf(x.at))); const b = el('div', 'do'); b.append(...buttons); row.append(...(x ? [trio(x)] : []), text, b); return row; }
function openSaves(from = document.body.dataset.page) {
  if (from !== 'saves') saveFrom = from === 'title' ? 'title' : 'menu'; const first = document.body.dataset.page !== 'saves'; page('saves'); if (first) { saveSay('เกมเซฟให้เองทุกครั้งที่จบเพลง ช่องข้างล่างไว้เก็บแยก หรือแบ่งกันเล่นหลายคน'); $('saveCode').value = ''; }
  const now = gameNow(), can = hasGame(), undo = gameFrom(store.get('undo', null)), after = text => { openSaves('saves'); saveSay(text); };
  $('slots').replaceChildren(
    saveCard('เกมตอนนี้', { ...now, at: 0 }, [...(undo ? [sureButton('ย้อนกลับ', '', () => { const back = undo; gameSet(back); if (!can) store.set('undo', null); sfx('load'); after('ย้อนกลับไปเกมก่อนหน้าแล้ว'); })] : []), sureButton('เริ่มใหม่', 'แน่ใจนะ?', () => { gameSet(EMPTY()); sfx('gone'); after('เริ่มเกมใหม่แล้ว เปลี่ยนใจกดย้อนกลับได้'); })]),
    ...[1, 2, 3].map(i => { const x = slotGet(i), save = sureButton(x ? 'เซฟทับ' : 'เซฟ', x ? 'ทับเลย?' : '', () => { const ok = slotSet(i, gameNow()); sfx(ok ? 'save' : 'no'); after(ok ? `เซฟลงช่อง ${i} แล้ว` : ''); if (!ok) saveSay('เบราว์เซอร์นี้ไม่ยอมให้เก็บเซฟ ใช้รหัสข้างล่างแทนได้', true); }); save.disabled = !can;
      return saveCard(`ช่อง ${i}`, x, [save, ...(x ? [sureButton('โหลด', '', () => { gameSet(x); sfx('load'); after(`โหลดช่อง ${i} แล้ว กดกลับแล้วเล่นต่อได้เลย`); }, 'plain load'), sureButton('ลบ', 'ลบเลย?', () => { store.set('slot-' + i, null); sfx('gone'); after(`ลบช่อง ${i} แล้ว`); })] : [])]); }));
  $('codeCopy').disabled = !can;
}
function closeSaves() { if (saveFrom === 'title') openTitle(false); else openMenu(); }
async function copyCode() { const box = $('saveCode'); box.value = codeOf(gameNow()); let ok = false; try { await navigator.clipboard.writeText(box.value); ok = true; } catch { box.focus(); box.select(); try { ok = document.execCommand('copy'); } catch {} } sfx('save'); saveSay(ok ? 'คัดลอกรหัสแล้ว เอาไปวางที่เครื่องอื่นแล้วกดโหลดจากรหัส' : 'คัดลอกเองจากช่องรหัสข้างล่างได้เลย'); }
function loadCode() { const x = codeRead($('saveCode').value); if (!x) { sfx('no'); return saveSay($('saveCode').value.trim() ? 'รหัสนี้ไม่ครบหรือมีตัวผิด ลองคัดลอกใหม่ทั้งหมด' : 'วางรหัสในช่องก่อน แล้วกดอีกครั้ง', true); } gameSet(x); sfx('load'); openSaves('saves'); saveSay(`โหลดจากรหัสแล้ว ได้ ${starsIn(x)} ดาว`); $('saveCode').value = ''; }
