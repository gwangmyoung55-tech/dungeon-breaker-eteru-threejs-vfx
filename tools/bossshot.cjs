// 보스 공격 시험: node bossshot.cjs <게임폴더> <출력폴더> [noete] — 보스마다 기술을 강제로 쓰게 하고 화면과 (체력 · 자리 · 난수 횟수) 흐름을 기록해요
// ONLY=rockking,titan 으로 보스를, ACT=leap 으로 기술을 골라요. SHOT=0이면 흐름만 기록해요 (빠름)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [dir, out, mode = ''] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const B = {
  boss: [0, 0, ['phase', 'hit', 'charge', 'leap', 'spin']], rockking: [1, 0, ['phase', 'hit', 'shock', 'leap', 'rockRain']], darkknight: [2, 0, ['phase', 'hit', 'charge', 'leap', 'triWave', 'blink']],
  icelord: [3, 0, ['phase', 'hit', 'shock', 'leap', 'rockRain', 'iceRing']], flamelord: [4, 0, ['phase', 'hit', 'charge', 'leap', 'flameMarch', 'lavaTide']], priestess: [5, 0, ['phase', 'hit', 'shock', 'geyser', 'tide', 'whirl']],
  titan: [6, 0, ['phase', 'hit', 'shock', 'leap', 'boltLine', 'tornado', 'eye']], king: ['void', 0, ['sweep', 'orb', 'blink', 'aren', 'mujin', 'serin']],
  r_boss: [0, 3, ['phase', 'cloneCharge', 'spin']], r_rockking: [1, 3, ['phase', 'fissure', 'multiLeap']], r_darkknight: [2, 3, ['phase', 'parry', 'triWave', 'blink']], r_icelord: [3, 3, ['phase', 'mirrorWall', 'iceRing']], r_flamelord: [4, 3, ['phase', 'volcano', 'flameMarch']],
};
const MT = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (mode === 'noete' && /img\/ete\//.test(f)) { r.writeHead(404); return r.end(); }
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const b = await chromium.launch(), res = {}, errs = [], only = process.env.ONLY && process.env.ONLY.split(','), acts = process.env.ACT && process.env.ACT.split(',');
  const SHOTS = (process.env.TS || '.15,.35,.5,.62,.7,.78,.88,1,1.12,1.25,1.4,1.6,1.8,2.1,2.5,3').split(',').map(Number);
  for (const bt in B) {
    if (only && !only.includes(bt)) continue; const [dg, diff, list] = B[bt];
    const pg = await b.newPage({ viewport: { width: 960, height: 600 } });
    pg.on('pageerror', e => errs.push(bt + ' ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
    await pg.addInitScript(() => { localStorage.setItem('db_test_seed', '1'); let s = 12345; window.__rn = 0; Math.random = () => { window.__rn++; s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      window.__seed = v => { s = v; window.__rn = 0; }; let q = []; window.requestAnimationFrame = f => { q.push(f); return q.length; }; window.__now = 1000; performance.now = () => window.__now;
      window.__step = () => { window.__now += 1000 / 60; const c = q; q = []; c.forEach(f => f(window.__now)); }; });
    await pg.goto(`http://localhost:${srv.address().port}/index.html`, { waitUntil: 'load' }); await pg.waitForTimeout(700);
    for (const act of list) {
      if (acts && !acts.includes(act)) continue;
      await pg.evaluate(([bt, dg, diff, act]) => {
        const i = SAVE.slots.findIndex(s => s.cls === 'aren'); SAVE.cur = i; SAVE.slots[i].lv = 40; useSlot(i); __seed(777); TOWN.diff = diff;
        if (dg === 'void') { startVoid(); } else { TOWN.dg = dg; newGame(); } TALK = null; if (typeof JC !== 'undefined') JC = null; G.mq = null; G.math = null; hasFocus = true; paused = false; G.tut = null;
        enterRoom(G.rooms.find(r => r.boss), null); TALK = null; for (let k = 0; k < 30; k++) { __step(); TALK = null; }
        G.enemies = []; G.zones = []; G.projs = []; G.waveBanner = 0; G.msgT = 0; G.tipT = 0; if (G.tipQ) G.tipQ = []; G.room.cleared = false;
        const e = makeEnemy(bt, 760, 385), p = G.p; e.hp = e.maxHp; e.summoned = true; e.state = 'idle'; e.st = 0; e.face = -1; e.phase = 3; G.enemies.push(e); window.__e = e; if (G.void) { G.void.ph = 1; G.void.fearT = 99; G.void.steal = null; }
        p.x = act === 'hit' || act === 'sweep' ? 670 : 470; p.y = 385; p.face = 1; p.state = 'idle'; p.hp = p.maxHp = 1e6; p.inv = 0; for (let k = 0; k < 3; k++) { e.atkCd = 9; __step(); }
        __seed(4242); const d = ETYPES[bt]; e.st = 0; e.vx = 0;
        if (act === 'phase') { e.phase = 0; e.hp = Math.floor(e.maxHp * .69); } else if (act === 'hit') e.state = 'wind'; else if (act === 'charge') e.state = 'prep'; else if (act === 'leap') e.state = 'slamPrep'; else if (act === 'shock') e.state = 'shockPrep'; else if (G.void) kingCast(e, act); else startPattern(e, d, act); e.atkCd = 9;
      }, [bt, dg, diff, act]);
      const tr = []; let n = 0;
      for (const t of SHOTS) {
        const T = act === 'aren' || act === 'mujin' || act === 'serin' || act === 'volcano' || act === 'fissure' || act === 'tide' ? t * 1.6 : t, k = Math.round(T * 60) - n; n += k;
        tr.push(...await pg.evaluate(k => { const L = []; for (let i = 0; i < k; i++) { __step(); TALK = null; const p = G.p; L.push([Math.round(p.hp), Math.round(p.x), Math.round(p.y), G.enemies.map(e => e.state[0] + Math.round(e.x) + ',' + Math.round(e.hp)).join('/'), G.zones.length, G.projs.length, __rn].join('|')); } return L; }, k));
        if (process.env.SHOT !== '0') fs.writeFileSync(`${out}/${bt}-${act}_${String(t).padEnd(4, '0')}.png`, await pg.locator('canvas').first().screenshot());
      }
      res[bt + '-' + act] = tr;
    }
    await pg.close();
  }
  const f = out + '/trace' + (only ? '_' + only[0] : '') + '.json'; fs.writeFileSync(f, JSON.stringify(res)); console.log(Object.keys(res).length + '가지', '오류', errs.length, [...new Set(errs)].slice(0, 4)); await b.close(); srv.close();
})();
