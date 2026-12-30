// 던전 브레이커 — 결투장 규칙: 분신 자료 만들기 · 정리, 능력치 절반 반영, 판 · 경기 판정 (화면 · G는 안 써요)
// 모든 파일은 같은 전역 공간을 써요. (save.js 다음. 싸움은 duel.js, 창은 duelui.js)
/* ───────── 숫자 ───────── */
// T 한 판 시간 · need 이길 판 수 · max 가장 많은 판 · tie 비긴 것으로 보는 체력 비율 차이 · hpK 체력 배수 · dmgK 피해 배수(양쪽) · awkCap 각성기가 깎는 최대 비율 · lockT 연속으로 맞는 최대 시간
const DUEL = { T: 60, need: 2, max: 5, tie: .01, hpK: 3, dmgK: 1, awkCap: .35, lockT: 2 };
/* ───────── 분신 자료: 이름 · 골드 · 가방 · 장비 번호는 안 넣어요 ───────── */
const DUEL_GK = ['s', 'r', 'lv', 'b', 'o', 'n', 'en', 'u', 'set', 'm', 'brk'];
function duelSnap(sl) {
  const eq = {}, skl = {}; for (const k of GSLOTS) { const it = sl.eq && sl.eq[k]; if (!it) continue; const g = eq[k] = {}; for (const q of DUEL_GK) if (it[q] !== undefined && it[q] !== null) g[q] = it[q]; }
  for (const id in sl.skl) skl[id] = sl.skl[id].lv;
  return { v: 1, cls: sl.cls, job: sl.job || '', lv: sl.lv, eq, load: { ...sl.load }, skl, dye: { ...sl.dye } };
}
// 받은 자료 정리: 저장을 정리하는 cleanSlot에 맡기고, 모르는 모양이면 null
function duelClean(o) {
  if (!o || typeof o !== 'object' || o.v !== 1 || !ORDER.includes(o.cls)) return null;
  try {
    const skl = {}, src = o.skl && typeof o.skl === 'object' ? o.skl : {}; for (const id in src) skl[id] = { lv: src[id], pc: 0 };
    return duelSnap(cleanSlot({ lv: o.lv, job: o.job, eq: o.eq, load: o.load, skl, dye: o.dye }, o.cls));
  } catch (e) { return null; }
}
/* ───────── 능력치 ───────── */
const duelEff = x => 1 + (x - 1) / 2;   // 배수 차이는 절반만
// 레벨 · 강화 · 장비를 합친 배수를 절반으로. 지금 캐릭터(CH · MOVES · SAVE)는 안 건드려요
function duelStats(f) {
  const c = CHARS[f.cls], gs = gearStats(f), en = enSum(f), moves = movesAt(c, id => f.skl[id] || 1, f.lv, f.job);
  return {
    atk: duelEff((1 + en.atk / 100) * (1 + gs.atk / 100) * lvAtk(f.lv)), hp: duelEff((1 + en.hp / 100) * (1 + gs.hp / 100) * lvHp(f.lv)), def: duelEff((1 - en.red / 100) * (1 - gs.def / 100)),
    crit: CRIT0 + gs.crit + en.crit + (f.job === 'bow' ? 10 : 0), critD: CRITD0 + gs.critD + en.critD, gs, en, moves, sk: { ...f.load },
  };
}
/* ───────── 판정 ───────── */
// a · b: 남은 체력 비율 (나 · 상대)
const duelRound = (a, b) => Math.abs(a - b) <= DUEL.tie ? 'draw' : a > b ? 'me' : 'foe';
// L: 지난 판 결과들 → 끝났으면 누가 이겼나, 아니면 ''
function duelMatch(L) {
  const n = k => L.filter(x => x === k).length, a = n('me'), b = n('foe');
  if (a >= DUEL.need) return 'me'; if (b >= DUEL.need) return 'foe';
  return L.length < DUEL.max ? '' : a > b ? 'me' : b > a ? 'foe' : 'draw';
}
/* ───────── 연습 분신: 서버 없이도 싸울 수 있어요 ───────── */
const duelNpc = (cls, lv, job, sk) => duelClean({ v: 1, cls, lv, job, eq: {}, load: null, skl: Object.fromEntries(SKEYS.map(k => [CHARS[cls].keys[k], sk])), dye: {} });
const DUEL_NPC = [
  { id: 'npc_aren', nick: '아렌', f: duelNpc('aren', 10, '', 1) },
  { id: 'npc_mujin', nick: '무진', f: duelNpc('mujin', 20, JOBS.mujin[0].id, 2) },
  { id: 'npc_serin', nick: '세린', f: duelNpc('serin', 30, JOBS.serin[0].id, 3) },
];
