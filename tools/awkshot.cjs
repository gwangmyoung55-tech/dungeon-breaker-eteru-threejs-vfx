// 각성기 시험: node awkshot.cjs <게임폴더> <출력폴더> [noete|slow] — 직업 6개의 각성을 정해진 시간마다 찍고 적 체력 흐름을 기록해요
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [dir, out, mode = ''] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const JOBS = process.env.BASE ? [['aren', 'base'], ['mujin', 'base'], ['serin', 'base']] : [['aren', 'wind'], ['aren', 'heavy'], ['mujin', 'shade'], ['mujin', 'frenzy'], ['serin', 'bow'], ['serin', 'xbow']];
const TS = (process.env.TS || '0.5,0.95,1.05,1.12,1.2,1.35,1.5,1.65,1.8,1.9,1.97,2.05,2.15,2.3,2.5,2.8').split(',').map(Number);
const MT = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (mode === 'noete' && /img\/ete\//.test(f)) { r.writeHead(404); return r.end(); }
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const b = await chromium.launch(), res = {}, errs = [];
  for (const [hero, job] of JOBS) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(job)) continue;
    const pg = await b.newPage({ viewport: { width: 1000, height: 640 } });
    pg.on('pageerror', e => errs.push(job + ' ' + e.message)); pg.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(job + ' ' + m.text()); });
    await pg.addInitScript(dg => { window.__dg = dg; localStorage.setItem('db_test_seed', '1'); let s = 12345; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      window.__seed = v => { s = v; }; let q = []; window.requestAnimationFrame = f => { q.push(f); return q.length; }; window.__now = 1000;
      performance.now = () => window.__now; window.__step = () => { window.__now += 1000 / 60; const c = q; q = []; c.forEach(f => f(window.__now)); }; }, process.env.DG || 0);
    await pg.goto(`http://localhost:${srv.address().port}/index.html`, { waitUntil: 'load' }); await pg.waitForTimeout(700);
    const info = await pg.evaluate(([hero, job]) => {
      const i = SAVE.slots.findIndex(s => s.cls === hero); SAVE.cur = i; const s = SAVE.slots[i]; s.lv = 30; s.job = job === 'base' ? '' : job; TOWN.dg = +(window.__dg || 0); TOWN.diff = 0; useSlot(i);
      __seed(777); newGame(); G.msgT = 0; hasFocus = true; paused = false; if (typeof TALK !== 'undefined') TALK = null; if (typeof JC !== 'undefined') JC = null; if (G.mq) G.mq = null;
      G.enemies = []; [['gob', 420, 330], ['boar', 540, 380], ['shield', 640, 340], ['archer', 760, 390], ['gob', 330, 400]].forEach(([t, x, y]) => { const e = makeEnemy(t, x, y); e.hp = e.max = 1e6; G.enemies.push(e); });
      G.p.x = 260; G.p.y = 365; G.p.inv = 99; __seed(4242); for (let k = 0; k < 20; k++) __step(); G.waveBanner = 0; G.tut = null; G.p.state = 'idle'; G.p.awk = 100; __seed(99); tryAwk();
      return { job: curJob(), sty: G.awk && G.awk.d.sty, talk: !!TALK, fy: [CFG.floorTop, CFG.floorBot] }; }, [hero, job]);
    console.log(job, JSON.stringify(info)); const hp = []; let el = 0;
    for (const t of TS) {
      const h = await pg.evaluate(t => { const L = []; let n = 0; while ((G.awk ? G.awk.t < t : true) && n++ < (G.awk ? 400 : 18)) { __step(); if (G.enemies) L.push(G.enemies.map(e => Math.round(e.hp)).join('/')); if (!G.awk) { if (!window.__e0) window.__e0 = 1; } } return L; }, t);
      hp.push(...h); fs.writeFileSync(`${out}/${process.env.BASE ? hero : job}_${t}.png`, await pg.locator('canvas').first().screenshot());
    }
    res[process.env.BASE ? hero : job] = hp; await pg.close();
  }
  fs.writeFileSync(`${out}/hp.json`, JSON.stringify(res)); console.log('오류', errs.length, [...new Set(errs)].slice(0, 5)); await b.close(); srv.close();
})();
