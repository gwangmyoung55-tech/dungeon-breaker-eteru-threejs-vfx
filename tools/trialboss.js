// 보스 시험판에만 있는 파일: 보스를 고르면 보스방에서 기술을 차례로 보여 줘요. 저장은 하지 않고, 주인공은 쓰러지지 않아요.
writeSave = () => {};
const TRIAL = { old: false, cur: null, i: 0, at: 0 };
{ const a = bfxTick; bfxTick = () => { if (TRIAL.old) { BFX = []; BF_TH = null; BF_STAR = new WeakSet(); BF_SEEN = new WeakMap(); } else a(); }; }
{
  const HIT = ['기본 공격', 'hit'], LEAP = ['뛰어내려 찍기', 'leap'], CH_ = ['돌진', 'charge'], SH = ['땅 울리기', 'shock'], PH = ['단계 바뀜', 'phase'];
  const L = [['고블린 대장', 'boss', 0, 0, [HIT, CH_, LEAP, ['도끼 회오리', 'spin'], PH]], ['골렘 왕', 'rockking', 1, 0, [HIT, SH, LEAP, ['낙석 비', 'rockRain'], PH]], ['흑철 기사단장', 'darkknight', 2, 0, [HIT, CH_, LEAP, ['삼연 검기', 'triWave'], ['그림자 베기', 'blink'], PH]],
    ['서리 거인 왕', 'icelord', 3, 0, [HIT, SH, LEAP, ['얼음 감옥', 'iceRing'], PH]], ['화염 군주', 'flamelord', 4, 0, [HIT, CH_, LEAP, ['불기둥 행진', 'flameMarch'], ['용암 해일', 'lavaTide'], PH]], ['심해의 무녀', 'priestess', 5, 0, [HIT, SH, ['물기둥', 'geyser'], PH]],
    ['폭풍 거신', 'titan', 6, 0, [HIT, SH, LEAP, ['번개 기둥', 'boltLine'], PH]], ['균열 골렘 왕', 'r_rockking', 1, 3, [HIT, ['땅 가르기', 'fissure'], LEAP, PH]], ['공허의 왕', 'king', 'void', 0, [['휘두르기', 'sweep'], ['그림자 이동', 'blink'], ['지키지 못한 칼', 'mujin'], ['이름 없는 숲', 'serin']]]];
  const st = document.createElement('style'), bar = document.createElement('div'), op = document.createElement('button'), bs = []; bar.id = 'trial';
  st.textContent = '#trial{position:fixed;left:0;right:0;bottom:0;z-index:50;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;padding:8px;background:rgba(6,18,16,.92)}#trial button,#trialOpen{font:700 14px Galmuri11,sans-serif;min-height:40px;padding:0 12px;border-radius:8px;border:1px solid #4a7a6c;background:#17342e;color:#eafff6;cursor:pointer}#trial button[aria-pressed=true]{background:#ff9a3c;border-color:#ff9a3c;color:#1a0e04}#trial button:focus-visible{outline:2px solid #ffd59a;outline-offset:2px}#trialOpen{display:none;position:fixed;left:50%;bottom:4px;transform:translateX(-50%);z-index:50;min-height:36px;font-size:13px}@media(max-height:500px){#trial.hide{display:none}#trial.hide+#trialOpen{display:block}}';
  document.head.append(st); op.type = 'button'; op.id = 'trialOpen'; op.textContent = '보스 고르기'; op.onclick = () => bar.classList.remove('hide');
  const put = () => { const [, t] = TRIAL.cur, e = makeEnemy(t, 760, 390); e.summoned = true; e.phase = (PHASES[t] || []).length; e.atkCd = 9; e.face = -1; G.enemies = [e]; G.zones = []; G.projs = []; if (G.void) { G.void.ph = 1; G.void.fearT = 999; G.void.steal = null; } TRIAL.e = e; TRIAL.at = G.playT + .8; };
  const show = b => {
    bar.classList.add('hide'); audioInit(); OPT_OPEN = false; JC = null; MIR = null; paused = false; TRIAL.cur = b; TRIAL.i = 0;
    useChar('aren'); slot().lv = 35; slot().sto = STORY_KEYS.slice(); SAVE.tut = 1; JOB_TRY = null; TOWN.diff = b[3]; if (b[2] === 'void') startVoid(); else { TOWN.dg = b[2]; newGame(); }
    enterRoom(G.rooms.find(r => r.boss), null); TALK = null; G.mq = null; G.math = null; G.tut = null; G.room.cleared = false; G.waveBanner = 0; G.p.x = 440; G.p.y = 390; put(); cv.focus(); hasFocus = true;
  };
  setInterval(() => {
    const b = TRIAL.cur, e = TRIAL.e; if (!b || scene !== 'game' || !G || G.mode !== 'play') return; TALK = null; G.mq = null; G.tipQ = []; G.p.hp = CFG.player.hp; G.zones.length > 60 && (G.zones = []);
    if (!G.enemies.includes(e) || e.dead) return put(); e.hp = e.maxHp; e.brk = brkMax(e); e.atkCd = 9; G.enemies = G.enemies.filter(q => q.t === e.t);
    if (e.state !== 'idle' || G.playT < TRIAL.at || G.p.state === 'dead') return;
    const [n, a] = b[4][TRIAL.i++ % b[4].length], d = ETYPES[e.t], dx = Math.abs(G.p.x - e.x), near = a === 'hit' || a === 'sweep'; if (near && dx > d.reach * .9 && dx < 900 && G.playT < TRIAL.at + 3) { TRIAL.i--; return; }
    e.st = 0; e.vx = 0; e.face = G.p.x >= e.x ? 1 : -1;
    if (a === 'phase') { e.state = 'roar'; e.phaseRoar = true; sfx('roar'); G.shake = 10; } else if (a === 'hit') e.state = 'wind'; else if (a === 'charge') e.state = 'prep'; else if (a === 'leap') e.state = 'slamPrep'; else if (a === 'shock') e.state = 'shockPrep'; else if (G.void) kingCast(e, a); else startPattern(e, d, a);
    G.msg = n; G.msgT = 1.6; TRIAL.at = G.playT + 2.6;
  }, 60);
  for (const b of L) { const q = document.createElement('button'); q.type = 'button'; q.textContent = b[0]; q.setAttribute('aria-pressed', false); q.onclick = () => { bs.forEach(o => o.setAttribute('aria-pressed', o === q)); show(b); }; bs.push(q); bar.append(q); }
  const t = document.createElement('button'); t.type = 'button'; const lab = () => { t.textContent = TRIAL.old ? '지금: 예전 효과' : '지금: 새 효과'; }; lab();
  t.onclick = () => { TRIAL.old = !TRIAL.old; lab(); TRIAL.i = Math.max(0, TRIAL.i - 1); cv.focus(); hasFocus = true; }; bar.append(t); document.body.append(bar, op);
}
