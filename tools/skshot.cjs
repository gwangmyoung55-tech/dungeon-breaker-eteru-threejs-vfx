// 스킬 시험: node skshot.cjs <게임폴더> <출력폴더> [noete] — 갈래마다 스킬을 쓰게 하고 화면과 (체력 · 자리 · 난수 횟수) 흐름을 기록해요
// ONLY=wind,aren 으로 갈래(aren · mujin · serin = 전직 전)를, ACT=s1,as 로 스킬을 골라요. SHOT=0이면 흐름만 (빠름)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [dir, out, mode = ''] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const B = { aren: ['aren', null], wind: ['aren', 'wind'], heavy: ['aren', 'heavy'], mujin: ['mujin', null], shade: ['mujin', 'shade'], frenzy: ['mujin', 'frenzy'], serin: ['serin', null], bow: ['serin', 'bow'], xbow: ['serin', 'xbow'] };
const MT = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (mode === 'noete' && /img\/ete\//.test(f)) { r.writeHead(404); return r.end(); }
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const b = await chromium.launch(), res = {}, names = {}, errs = [], only = process.env.ONLY && process.env.ONLY.split(','), acts = process.env.ACT && process.env.ACT.split(',');
  const SHOTS = (process.env.TS || '.1,.2,.28,.36,.44,.52,.6,.7,.8,.95,1.1,1.3,1.6,2,2.6').split(',').map(Number);
  for (const bt in B) {
    if (only && !only.includes(bt)) continue; const [cls, job] = B[bt];
    const pg = await b.newPage({ viewport: { width: 960, height: 600 } });
    pg.on('pageerror', e => errs.push(bt + ' ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
    await pg.addInitScript(() => { localStorage.setItem('db_test_seed', '1'); let s = 12345; window.__rn = 0; Math.random = () => { window.__rn++; s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      window.__seed = v => { s = v; window.__rn = 0; }; let q = []; window.requestAnimationFrame = f => { q.push(f); return q.length; }; window.__now = 1000; performance.now = () => window.__now;
      window.__step = () => { window.__now += 1000 / 60; const c = q; q = []; c.forEach(f => f(window.__now)); }; });
    await pg.goto(`http://localhost:${srv.address().port}/index.html`, { waitUntil: 'load' }); await pg.waitForTimeout(700);
    const setup = ([cls, job]) => {
      const i = SAVE.slots.findIndex(s => s.cls === cls); SAVE.cur = i; SAVE.slots[i].lv = 40; SAVE.slots[i].job = job; useSlot(i); JOB_TRY = null; refreshMoves();
      return Object.entries(CH.moves).filter(q => q[1].skill).map(q => [q[0], MOVES[q[0]].name]);
    };
    const list = await pg.evaluate(setup, [cls, job]); names[bt] = Object.fromEntries(list);
    for (const [act] of list) {
      if (acts && !acts.includes(act)) continue;
      await pg.evaluate(([act, lv]) => {
        const sl = slot(); sl.skl = sl.skl || {}; for (const k in CH.moves) if (CH.moves[k].skill) sl.skl[k] = { lv, pc: 0 };
        __seed(777); TOWN.diff = 0; TOWN.dg = 2; const kk = Object.keys(SK), had = kk.find(k => SK[k] === act); if (act !== 'as' && !had) { sl.load = { ...SK, F: act }; SK = { ...sl.load }; } refreshMoves(); newGame(); TALK = null; if (typeof JC !== 'undefined') JC = null; G.mq = null; G.math = null; hasFocus = true; paused = false; G.tut = null; keys.clear();
        enterRoom(G.rooms.find(r => r.boss), null); TALK = null; for (let k = 0; k < 30; k++) { __step(); TALK = null; }
        G.enemies = []; G.zones = []; G.projs = []; G.waveBanner = 0; G.msgT = 0; G.tipT = 0; if (G.tipQ) G.tipQ = []; G.room.cleared = false;
        const p = G.p; for (const [x, y] of [[505, 388], [575, 372], [700, 392]]) { const e = makeEnemy(ETYPES.gob ? 'gob' : 'sling', x, y); e.hp = e.maxHp = 1e5; e.summoned = true; e.state = 'idle'; e.st = 0; e.face = -1; e.atkCd = 9; G.enemies.push(e); }
        p.x = 420; p.y = 385; p.face = 1; p.state = 'idle'; p.hp = 1e6; p.mp = 999; p.inv = 0; for (let k = 0; k < 3; k++) { for (const e of G.enemies) e.atkCd = 9; __step(); }
        __seed(4242); const key = Object.keys(SK).find(k => SK[k] === act), m = MOVES[act]; window.__key = null;
        if (m.parry) { const e = G.enemies[0]; e.state = 'wind'; e.st = 0; }
        if (act === 'as') { p.z = 95; p.vz = 60; p.state = 'jump'; p.st = 0; p.airSkUsed = false; tryAirSkill(false); } else { p.cds[key] = 0; trySkill(key); if (p.chargeKey && (m.charge || m.hold)) keys.add(window.__key = p.chargeKey); }
        window.__n = 0;
      }, [act, +(process.env.LV || 5)]);
      const tr = []; let n = 0;
      for (const t of SHOTS) {
        const T = t, k = Math.round(T * 60) - n; n += k;
        tr.push(...await pg.evaluate(k => { const L = []; for (let i = 0; i < k; i++) { if (__key && ++__n > 50) { keys.delete(__key); __key = null; } for (const e of G.enemies) e.atkCd = 9; __step(); TALK = null; const p = G.p; L.push([Math.round(p.hp), Math.round(p.x), Math.round(p.y), G.enemies.map(e => e.state[0] + Math.round(e.x) + ',' + Math.round(e.hp)).join('/'), G.projs.map(q => Math.round(q.x)).join(','), G.tw.length, G.sum.length, G.echo.length, Math.round(p.z), Math.round(p.mp), __rn].join('|')); } return L; }, k));
        if (process.env.SHOT !== '0') fs.writeFileSync(`${out}/${bt}-${act}_${t.toFixed(2)}.png`, await pg.locator('canvas').first().screenshot());
      }
      res[bt + '-' + act] = tr;
    }
    await pg.close();
  }
  const f = out + '/trace' + (only ? '_' + only[0] : '') + '.json'; fs.writeFileSync(f, JSON.stringify(res)); if (process.env.NAMES) console.log(JSON.stringify(names)); console.log(Object.keys(res).length + '가지', '오류', errs.length, [...new Set(errs)].slice(0, 4)); await b.close(); srv.close();
})();
