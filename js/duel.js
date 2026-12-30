// 던전 브레이커 — 결투장 싸움: 3판 2선승 진행 · 분신 움직임 · 공격 · 그리기
// 모든 파일은 같은 전역 공간을 써요. (awk.js 다음. 규칙은 duel_core.js, 창은 duelui.js)
/* G.duel = { foe 상대 {id, nick, f}, me · st 두 사람 능력치, e 분신, L 지난 판 결과, t 남은 시간, ph 'ready' · 'fight' · 'end', phT, awkMe · awkFoe 각성기를 썼나, awkD 이번 각성기 피해, res 경기 결과 }
   분신은 G.enemies 안의 적(e.t === 'duel')이라서 주인공의 기술이 모두 그대로 통해요. 다른 판에서는 G.duel이 없어요 */
let DUEL_NOW = null;   // 지금 상대 { foe, onEnd } — R로 다시 싸울 때도 써요
const DU_READY = 1.5, DU_END = 1.6;
function duelStart(foe, onEnd) { DUEL_NOW = { foe, onEnd }; newGame(JOB_DG.duel); }
// newGame 끝에서: 체력을 결투용으로 바꾸고 첫 판을 열어요
function duelBegin() {
  if (DUNGEON.special !== 'duel' || !DUEL_NOW) return;
  const me = duelStats(duelSnap(slot())), foe = DUEL_NOW.foe, st = duelStats(foe.f);
  CFG.player.hp = Math.round(CH.stats.hp * me.hp * DUEL.hpK);
  const e = makeEnemy('duel', 0, 0); e.maxHp = Math.round(CHARS[foe.f.cls].stats.hp * st.hp * DUEL.hpK);
  G.duel = { foe, me, st, e, onEnd: DUEL_NOW.onEnd, L: [], t: DUEL.T, ph: 'ready', phT: 0, awkMe: false, awkFoe: false, awkD: 0, res: '', inK: me.atk / atkMul() * st.def * DUEL.dmgK };
  G.enemies = [e]; G.p.awk = 0; e.awk = 0; duelReset();
}
// 새 판: 둘 다 제자리 · 체력 가득. 각성 게이지는 이어져요
function duelReset() {
  const D = G.duel, p = G.p, e = D.e; for (const k of ['projs', 'zones', 'pz', 'echo', 'tw', 'sum', 'traps', 'smoke', 'sticky', 'zaps', 'stuck']) G[k] = []; G.link = null; G.awk = null; G.awkFx = []; G.combo = 0; G.slowT = 0;
  Object.assign(p, { x: RW / 2 - 230, y: DOOR_Y, z: 0, vx: 0, vy: 0, vz: 0, face: 1, state: 'idle', st: 0, move: null, hp: CFG.player.hp, mp: CFG.player.mp, inv: 0, dodgeCd: 0, airCd: 0, chain: 0, stunT: 0, lockT: 0, freeT: 0, chillT: 0, burnT: 0, jd: 0, running: 0, bufSk: null, bufAtk: 0 }); for (const k in p.cds) p.cds[k] = 0;
  Object.assign(e, { x: RW / 2 + 230, y: DOOR_Y, z: 0, vx: 0, vy: 0, vz: 0, face: -1, state: 'idle', st: 0, move: null, hp: e.maxHp, inv: 0, dead: false, jug: 0, jugMsg: false, bounced: false, relift: false, downHits: 0, root: 0, vulnK: 0, markT: 0, thrown: null, poison: null, lockT: 0, freeT: 0, flash: 0 }); duelFoeReset(e);
  Object.assign(D, { t: DUEL.T, ph: 'ready', phT: 0 }); G.bannerText = `${D.L.length + 1}판`; G.waveBanner = DU_READY; G.camX = clamp(RW / 2 - W / 2, 0, RW - W); sfx('gate');
}
const duelOff = () => !!G.duel && G.duel.ph !== 'fight';   // 싸우는 중이 아님: 아무도 안 다치고 못 움직여요
// 주인공 → 분신 피해 (hitEnemy): 배수 절반 · 각성기는 한 번에 최대 체력의 35%까지
function duelIn(e, m, dmg) {
  const D = G.duel; dmg = Math.max(1, Math.round(dmg * D.inK)); if (!(G.awk || m === AWK_HIT || m === AWK_FIN)) return dmg;
  dmg = Math.min(dmg, Math.max(0, Math.floor(e.maxHp * DUEL.awkCap) - D.awkD)); D.awkD += dmg; return dmg;
}
function duelRoundEnd() {
  const D = G.duel, e = D.e, p = G.p, r = duelRound(Math.max(0, p.hp) / CFG.player.hp, Math.max(0, e.hp) / e.maxHp);
  D.L.push(r); D.ph = 'end'; D.phT = 0; G.projs = []; G.zones = []; G.waveBanner = DU_END; G.bannerText = r === 'draw' ? '비겼어요' : r === 'me' ? '이겼어요!' : '졌어요'; G.shake = 8; sfx(r === 'me' ? 'clear' : 'thud');
}
function duelFinish(r) {
  const D = G.duel, p = G.p; D.res = r; G.mode = 'clear'; G.endT = 0; p.move = null; p.vx = 0; if (p.hp > 0) { p.state = r === 'me' ? 'victory' : 'idle'; p.st = 0; }
  if (r === 'me') { sfx('clear'); voice('win'); } if (D.onEnd) D.onEnd(r);
}
// 한 프레임 끝에서: 쓰러짐 · 시간 · 판 바꾸기
function duelStep(dt) {
  const D = G.duel; if (G.mode !== 'play') return; D.phT += dt;
  if (D.ph === 'ready') { if (D.phT >= DU_READY) { D.ph = 'fight'; D.phT = 0; } return; }
  if (D.ph === 'end') { if (D.phT < DU_END) return; const r = duelMatch(D.L); if (r) duelFinish(r); else duelReset(); return; }
  D.t = Math.max(0, D.t - dt); if (G.p.hp <= 0 || D.e.hp <= 0 || D.t <= 0) duelRoundEnd();
}
/* ───────── 분신 ───────── */
function duelFoeReset(e) { e.mp = 0; }
function duelFoe(e, dt) { e.st += dt; e.flash = Math.max(0, e.flash - dt); e.inv = Math.max(0, e.inv - dt); physicsE(e, dt); }
function drawDuelEnd(t) {}
function drawDuelFoe(e, cam, t) { const f = G.duel.foe.f; drawHeroSprite(f.cls, jobRowFor(f.cls, f.job, ['idle', 0]), e.x - cam, e.y - e.z, e.face, 1, e.flash > 0, null, 0); }
