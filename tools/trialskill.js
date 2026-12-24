// 스킬 시험판에만 있는 파일: 갈래를 고르면 스킬을 차례로 써 줘요. 저장은 하지 않고, 적도 주인공도 쓰러지지 않아요.
writeSave = () => {};
const TRIAL = { old: false, cur: null, i: 0, at: 0, L: [] };
{ const a = skTick; skTick = () => { if (TRIAL.old) { SKX = []; SK_WAS = {}; SK_SEEN = new WeakMap(); BF_STAR = new WeakSet(); } else a(); }; }
{
  const L = [['풍검사', 'aren', 'wind', '#8fe0ff'], ['중검사', 'aren', 'heavy', '#ffb04a'], ['영검객', 'mujin', 'shade', '#c79aff'], ['광검사', 'mujin', 'frenzy', '#ff8a7a'], ['신궁', 'serin', 'bow', '#a8f08a'], ['석궁사', 'serin', 'xbow', '#ffd06a']];
  const st = document.createElement('style'), bar = document.createElement('div'), row = document.createElement('div'); bar.id = 'trial'; row.id = 'trialRow';
  st.textContent = '#trial,#trialRow{position:fixed;z-index:50;display:flex;gap:6px;justify-content:center;flex-wrap:wrap}#trial{left:0;right:0;bottom:0;padding:8px;background:rgba(6,18,16,.92)}#trialRow{left:0;right:0;top:0;padding:6px;pointer-events:none}#trial button,#trialRow button{font:700 14px Galmuri11,sans-serif;min-height:40px;padding:0 12px;border-radius:8px;border:1px solid #4a7a6c;background:#17342e;color:#e8f4ee;cursor:pointer;pointer-events:auto}#trialName{font:700 16px Galmuri11,sans-serif;color:#fff0c0;background:rgba(6,18,16,.85);border-radius:8px;padding:10px 14px}#trial p{width:100%;text-align:center;margin:0 0 2px;color:#e8f4ee;font:700 14px Galmuri11,sans-serif}#trial.hide,#trialRow.hide{display:none}';
  document.head.append(st); const btn = (t, f, to) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = f; to.append(b); return b; };
  const ti = document.createElement('p'); ti.textContent = '갈래를 고르면 스킬 11가지를 차례로 보여 줘요'; bar.append(ti);
  const name = document.createElement('span'); name.id = 'trialName';
  const foes = () => { G.enemies = []; const p = G.p, f = p.face; for (const [x, y] of [[85, 3], [155, -13], [280, 7]]) { const e = makeEnemy('gob', p.x + f * x, p.y + y); e.hp = e.maxHp = 1e6; e.summoned = true; e.face = -f; e.atkCd = 9; G.enemies.push(e); } TRIAL.f = G.enemies.slice(); };
  const reset = () => { const p = G.p; p.x = 430; p.y = 388; p.z = 0; p.vz = 0; p.face = 1; p.state = 'idle'; p.st = 0; G.projs = []; G.zones = []; G.tw = []; G.sum = []; G.smoke = []; G.traps = []; G.echo = []; keys.clear(); foes(); };
  const show = b => {
    bar.classList.add('hide'); row.classList.remove('hide'); audioInit(); OPT_OPEN = false; JC = null; MIR = null; paused = false; TRIAL.cur = b; TRIAL.i = 0;
    useChar(b[1]); slot().lv = 40; slot().job = b[2]; slot().sto = STORY_KEYS.slice(); useSlot(SAVE.cur); SAVE.tut = 1; JOB_TRY = null; refreshMoves();
    const sl = slot(); sl.skl = sl.skl || {}; TRIAL.L = Object.keys(CH.moves).filter(k => CH.moves[k].skill).sort((x, y) => (x[0] === 'n') - (y[0] === 'n')); for (const k of TRIAL.L) sl.skl[k] = { lv: 5, pc: 0 };
    TOWN.diff = 0; TOWN.dg = 2; newGame(); enterRoom(G.rooms.find(r => r.boss), null); TALK = null; G.mq = null; G.math = null; G.tut = null; G.room.cleared = false; G.waveBanner = 0; reset(); TRIAL.at = G.playT + .9; TRIAL.go = 0; cv.focus(); hasFocus = true;
  };
  setInterval(() => {
    if (!TRIAL.cur || scene !== 'game' || !G || G.mode !== 'play') return; const p = G.p; TALK = null; G.mq = null; G.tipQ = []; G.tipT = 0; G.msgT = 0; p.hp = CFG.player.hp; p.mp = 999; G.room.cleared = false;
    G.enemies = G.enemies.filter(e => TRIAL.f.includes(e)); for (const e of G.enemies) { e.hp = 1e6; if (TRIAL.k !== 'parry') e.atkCd = 9; }
    if (TRIAL.up && G.playT > TRIAL.up) { keys.clear(); TRIAL.up = 0; }
    if (G.playT < TRIAL.at) return;
    const act = TRIAL.L[TRIAL.i++ % TRIAL.L.length], sl = slot(); reset(); sl.load = { ...SK, F: act }; SK = { ...sl.load }; refreshMoves(); const m = MOVES[act], key = Object.keys(SK).find(k => SK[k] === act); TRIAL.k = m.parry ? 'parry' : ''; name.textContent = TRIAL.cur[0] + ' · ' + m.name; TRIAL.at = G.playT + (act === 'as' ? 1.9 : 3.1);
    if (m.parry) { const e = G.enemies[0]; e.state = 'wind'; e.st = 0; }
    if (act === 'as') { p.z = 95; p.vz = 60; p.state = 'jump'; p.st = 0; p.airSkUsed = false; tryAirSkill(false); } else { p.cds[key] = 0; trySkill(key); if (p.chargeKey && (m.charge || m.hold)) { keys.add(p.chargeKey); TRIAL.up = G.playT + .85; } }
  }, 30);
  for (const b of L) btn(b[0], () => show(b), bar).style.color = b[3];
  btn('갈래 고르기', () => bar.classList.remove('hide'), row).id = 'trialOpen'; row.append(name);
  const again = () => { TRIAL.i = Math.max(0, TRIAL.i - 1); TRIAL.at = 0; };
  btn('다시', again, row); btn('다음', () => { TRIAL.at = 0; }, row); const o = btn('지금: 새 효과', () => { TRIAL.old = !TRIAL.old; o.textContent = TRIAL.old ? '지금: 예전 효과' : '지금: 새 효과'; again(); }, row); o.id = 'trialOld';
  row.classList.add('hide'); document.body.append(bar, row);
}
