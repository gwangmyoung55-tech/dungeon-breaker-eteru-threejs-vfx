# 결투장 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 친구가 등록한 캐릭터를 AI가 조종하는 1대1 결투장을 던전 브레이커에 넣는다.

**Architecture:** 상대는 `G.enemies` 안의 특별한 적(`e.t === 'duel'`)이다. 그래서 주인공의 모든 기술이 `hitEnemy`로 그대로 통한다. 상대의 움직임 · 공격 · 그림은 새 파일이 맡고, `movesAt()`로 만든 상대의 기술 표를 읽어 `hurtPlayer`로 때린다. 판 관리는 `exam` · `dojo`처럼 `DUNGEON.special`로 끼운다.

**Tech Stack:** 빌드 없는 전역 스크립트(HTML5 canvas 2D), Cloudflare Worker + Durable Object SQLite, 시험은 Node 22 (`node:test`, `node:sqlite`) + Playwright.

**Spec:** `docs/superpowers/specs/2026-12-30-duel-arena-design.md`

## Global Constraints
- 3판 2선승 · 한 판 60초 · 최대 5판 · 비긴 판 기준 1%p
- 물약 없음 · 각성기 한 경기 한 번 · 각성기 피해 ≤ 상대 최대 체력의 35%
- 배수 x → `1 + (x - 1) / 2` · 연속 피격 2초면 넘어짐 + 무적
- 승점 3 / 1 / 0 · 상대마다 하루(KST) 3경기 · 골드 · 경험치 · 장비 · 도감은 절대 바뀌지 않음
- 결투가 아닌 판의 피해 · 시간 · 난수는 그대로 (`tools/run.sh` + `tools/cmp.py`로 확인)
- 다른 사람의 글자는 `textContent` 또는 canvas로만. 새 스크립트 주석 · 화면 글은 지금처럼 한국어 "~해요"
- 서버 요청은 `MAX_BODY` 4000자 안
- 커밋은 `claude/duel-arena` 브랜치에. 푸시 · 서버 배포 · 게임 공개는 각각 사용자 허락을 받은 뒤

## Review Focus
1. 결투 중 R · P→Enter · C로 나감 → 골드 · 저장 변화 없이 마을로, 결과는 안 보냄 (Task 2)
2. 결과를 보내다 인터넷이 끊김 → 같은 번호로 다시 보내고 승점은 한 번만 (Task 4, 5)
3. 등록한 분신이 옛 판이거나 이상한 값 → 그 분신만 목록에서 빠지고 창은 정상 (Task 1)
4. 초대 코드가 없음 / 서버가 꺼짐 → 연습 분신 셋은 그대로 싸울 수 있음 (Task 5)
5. 양쪽이 같은 순간 쓰러짐 → 비긴 판 한 번으로만 처리 (Task 2)

## 파일
| 파일 | 맡는 일 |
|---|---|
| `js/duel_core.js` (새) | 분신 자료 만들기 · 정리, 배수, 판정 규칙. 화면 · `G` 없음 |
| `js/duel.js` (새) | 결투 판 진행, 상대 AI · 공격 · 그림 · 점수판 |
| `js/duelui.js` (새) | 결투장 창 `#du`, 서버 요청, 건물 |
| `server/duel.js` (새), `server/index.js` | 서버 규칙, 배포된 경매장 서버에 연결 |
| `js/game.js` `render.js` `config.js` `village.js` `records.js` `deco.js` `save.js` `audio.js` `index.html` | 아래에 적은 갈고리만 |
| `tools/duel/*.test.cjs` · `harness.cjs` | 시험 |

읽는 순서: `duel_core.js`는 `save.js` 바로 다음, `duel.js`는 `awk.js` 다음, `duelui.js`는 `auction.js` 다음.

---

### Task 1: 분신 자료와 결투 규칙

**Files:** Create `js/duel_core.js`, `tools/duel/harness.cjs`, `tools/duel/core.test.cjs` · Modify `index.html`

**Interfaces — Produces:**
- `DUEL = { T: 60, need: 2, max: 5, tie: .01, hpK: 3, dmgK: 1, awkCap: .35, lockT: 2 }`
- `duelSnap(sl) → { v: 1, cls, job, lv, eq, load, skl, dye }` · `duelClean(o) → snap | null`
- `duelEff(x) → number` · `duelStats(snap) → { atk, hp, def, crit, critD, moves, sk }` (atk · hp · def는 절반 반영 뒤)
- `duelRound(a, b) → 'me' | 'foe' | 'draw'` (남은 체력 비율) · `duelMatch(L) → '' | 'me' | 'foe' | 'draw'` (판 결과 배열)
- `DUEL_NPC = [{ id, nick, f: snap }]` 아렌 Lv10 · 무진 Lv20 · 세린 Lv30 (Lv20부터 첫 갈래, 장비 없음)
- `harness.cjs`: `open({ api }) → { pg, step(n), close }`. `tools/skshot.cjs`의 가짜 시계 · `db_test_seed` · 고정 난수를 옮긴다. `api`는 `/api` 요청을 받는 가짜 서버 함수

- [ ] **Step 1: 실패하는 시험**
```js
eq(duelEff(1), 1); eq(duelEff(2), 1.5); eq(duelEff(.6), .8);
eq(duelRound(.5, .495), 'draw'); eq(duelRound(.5, .48), 'me'); eq(duelRound(0, 0), 'draw');
eq(duelMatch(['me', 'foe']), ''); eq(duelMatch(['me', 'draw', 'me']), 'me');
eq(duelMatch(['draw', 'draw', 'draw', 'draw', 'draw']), 'draw'); eq(duelMatch(['foe', 'draw', 'draw', 'draw', 'draw']), 'foe');
eq(duelClean(null), null); eq(duelClean({ v: 1, cls: 'x' }), null); eq(duelClean({ v: 2, cls: 'aren' }), null);
eq(duelClean({ ...snap, lv: 9999 }).lv, LV_MAX);
deepEq(duelClean(duelSnap(slot())), duelSnap(slot()));
ok(JSON.stringify(duelSnap(fullGearSlot)).length < 3500);
// duelStats는 지금 캐릭터를 안 바꿔요
const before = JSON.stringify([SAVE, SK, CFG.player]); duelStats(DUEL_NPC[2].f); eq(JSON.stringify([SAVE, SK, CFG.player]), before);
```
- [ ] **Step 2:** `node --test tools/duel/core.test.cjs` → FAIL `duelEff is not defined`
- [ ] **Step 3: 구현.** `duelClean`은 `cleanSlot`에 맡기고 필요한 칸만 남긴다. `duelStats`는 `gearStats` · `enSum` · `lvAtk` · `lvHp` · `movesAt(CHARS[cls], id => skl[id].lv, lv, job)`만 쓰고 `useSlot`은 부르지 않는다. 시험이 실패하면 `v` 확인을 먼저 본다.
- [ ] **Step 4:** 같은 명령 → PASS
- [ ] **Step 5:** 커밋 `결투장: 분신 자료와 규칙`

### Task 2: 결투 판 진행

**Files:** Create `js/duel.js`, `tools/duel/match.test.cjs` · Modify `js/config.js`(`JOB_DG.duel`, `ETYPES.duel`), `js/game.js`

**Interfaces — Consumes:** Task 1 전부. **Produces:**
- `duelStart(foe: { id, nick, f }, onEnd?: (res) => void)` · `duelBegin()` · `duelStep(dt)` · `duelRoundEnd(by?: 'me' | 'foe')`
- `G.duel = { foe, st, e, L: [], t, ph: 'ready' | 'fight' | 'end', phT, awkMe, awkFoe, koMe, koFoe, res }`
- `duelInK(e) → number` 주인공이 주는 피해 배수 · `duelHurt(raw, dir, down) → bool` 상대가 주는 피해

갈고리 (모두 `G.duel`이 없으면 지금과 똑같이):
| 자리 | 바뀜 |
|---|---|
| `newGame` `voidBegin()` 다음 | `duelBegin()` |
| `step` `tryDoors` 앞 | `duelStep(dt)` · 결투 중 문과 방 클리어 확인은 건너뜀 |
| `step` 적 돌리기 | `e.t === 'duel'`이면 `updateEnemy` 대신 `duelFoe(e, dt)` |
| `hitEnemy` `dmg = Math.max(1, …)` 앞 | `dmg *= duelInK(e)`, 각성기면 35%까지 |
| `kill` · `gameOver` 첫 줄 | 쓰러진 쪽을 적고 `return` |
| `usePotion` · `tryAwk` | 결투면 물약 거절 · 두 번째 각성기 거절 |

- [ ] **Step 1: 실패하는 시험** (Playwright, `duelStart(DUEL_NPC[0])`)
```js
// 두 판을 이기면 끝
await ko('foe'); eq(L(), ['me']); await ko('foe'); eq(res(), 'me'); eq(mode(), 'clear');
// 새 판마다 둘 다 체력 가득, 각성 사용 여부는 이어짐
// 시간: 체력 50% 대 40%에서 60초 → 'me'
// 같은 프레임에 둘 다 0 → ['draw'] 하나만
// 물약 키 → 체력 · 물약 수 그대로 / 각성기 두 번째 → G.awk가 안 생김
// 각성기 전체 피해 ≤ e.maxHp * .35 + 1
// 경기 뒤 · R · P→Enter · C: gold, xp, lv, bag, box, pot, book, clears가 시작 전과 같음, 중간에 나가면 onEnd는 안 불림
```
- [ ] **Step 2:** `node --test tools/duel/match.test.cjs` → FAIL
- [ ] **Step 3: 구현.** 판 사이: `ready` 1.5초(움직임 잠금, "1판" 배너) → `fight` → `end` 1.6초. KO는 프레임 끝에 한꺼번에 판정한다. `duelHurt`는 `hurtPlayer`가 곱하는 `MON.dmg` · `defMul()`을 미리 나눠 절반 반영값으로 맞춘다. 양쪽 최대 체력 = 직업 기본 체력 × 절반 반영 배수 × `DUEL.hpK`.
- [ ] **Step 4:** 시험 PASS. 이어서 원본과 비교: `sh tools/run.sh`를 `main`과 이 브랜치에서 돌리고 `python3 tools/cmp.py` → 차이 없음
- [ ] **Step 5:** 커밋 `결투장: 3판 2선승 진행`

### Task 3: 상대 AI · 공격 · 그림

**Files:** Modify `js/duel.js`, `js/render.js` · Create `tools/duel/foe.test.cjs`

**Interfaces — Produces:** `duelThink(e, p, rnd) → { go: [ix, iy], run, act: '' | 'atk1' | 'A' | 'S' | 'D' | 'F' | 'dodge' | 'jump' | 'awk' }` (순수 함수) · `duelFoe(e, dt)` · `drawDuelFoe(e, cam, t)` · `drawDuelHud(t)` · `drawDuelEnd(t)`

AI 규칙: 0.18초마다 생각한다. 근접은 기술 `range` 안으로, 궁수는 260~380px를 지킨다. 쓸 수 있는 스킬 중 닿는 것을 60% 확률로, 아니면 평타(맞으면 `next`로 이어감). 주인공이 기술을 시작하면 30% 확률로 0.2초 뒤 백스텝. 스킬은 MP · 쿨타임을 주인공과 같은 식으로 쓴다. 각성은 게이지 100이고 체력 60% 아래면 쓴다: 0.9초 예고 뒤 한 번, 뛰거나 백스텝하면 피한다.

- [ ] **Step 1: 실패하는 시험**
```js
// duelThink: 멀면 다가감 · 닿으면 공격 · 쿨타임/MP 없으면 그 스킬을 안 고름 · 궁수는 붙으면 물러남
// 6갈래 + 전직 전 3명: 가만히 있는 주인공을 10초 안에 때리고, 오류 0개
// 투사체 기술은 G.projs에 own 'e'로 나가고 백스텝으로 피해짐
// 계속 맞아도 2초 뒤에는 down + inv > 0 (주인공 · 상대 둘 다)
// 균형: 고정 난수 20개로 키 입력 봇 대 같은 레벨 분신 → 판 길이 중앙값 20~45초, 봇 승률 30~70%
```
- [ ] **Step 2:** `node --test tools/duel/foe.test.cjs` → FAIL
- [ ] **Step 3: 구현.** 근접은 `m.acts`마다 한 번 `m.range` · `depthTol`로 판정, `m.shoot` · `m.rain` · `finWave`는 투사체로 바꾼다. 그림은 `heroFrame`이 `CH`를 쓰므로 상대용 칸 고르기를 따로 두고 `jobRowFor(cls, job, f)` → `drawHeroSprite(…, dye)`. 상대 발밑에는 붉은 고리. 점수판: 위 가운데 양쪽 체력 막대 · 별명 · 이긴 판 · 남은 시간, 물약 칸은 숨긴다.
- [ ] **Step 4:** PASS가 될 때까지 `DUEL.hpK` · `dmgK`만 조절. 싸움 · 결과 화면을 960×540과 휴대폰 크기로 찍어 눈으로 확인
- [ ] **Step 5:** 커밋 `결투장: 분신이 싸워요`

### Task 4: 서버

**Files:** Create `server/duel.js`, `server/index.js`, `server/admin.html`, `tools/duel/server.test.cjs`

`server/index.js` · `admin.html`은 지금 배포된 Worker에서 받은 것(비밀번호는 비밀 값이라 들어 있지 않음). 사용자에게 원본 `server/` 폴더가 있으면 그것을 쓴다.

**Interfaces — Produces:** `House.call`이 받는 요청
- `{ op: 'duel' } → { ok, me: { pts, w, l, d, f }, list: [{ pid, nick, f, left }], rank: [{ nick, pts, w, mine }] }` (`left` 오늘 남은 경기, `rank` 위 20명)
- `{ op: 'duelPut', f } → { ok }` · `{ op: 'duelEnd', id, foe, res: 'win' | 'loss' | 'draw' } → { ok, add, pts, left }`
- 표: `fighters (pid PRIMARY KEY, f, made)`, `duels (id PRIMARY KEY, pid, foe, res, add_pts, day, made)`

- [ ] **Step 1: 실패하는 시험** (`node:sqlite`로 `House`를 직접)
```js
// win 3 · draw 1 · loss 0, 같은 상대 4번째 → { ok: true, add: 0, left: 0 }, KST 자정이 지나면 다시 3
// 같은 id를 두 번 → 같은 답, 승점은 한 번 / 다른 사람의 id → err 'other'
// 나 자신 · 없는 상대 → 'gone' / f가 3500자 초과, cls가 셋 중 하나가 아님 → 'bad' / 정지된 사람 → 'ban'
// 결투 요청 전후로 listings · mail · items 내용이 같음, 기존 put · bid · cancel · claim · ack도 그대로
```
- [ ] **Step 2:** `node --test tools/duel/server.test.cjs` → FAIL
- [ ] **Step 3: 구현.** `duelEnd`는 지금 있는 `ops` 표로 같은 번호를 막는다. 표는 `CREATE TABLE IF NOT EXISTS`로만 더한다.
- [ ] **Step 4:** PASS
- [ ] **Step 5:** 커밋 `결투장: 서버 요청`

### Task 5: 결투장 창 · 건물 · 보상

**Files:** Create `js/duelui.js`, `tools/duel/ui.test.cjs`, `img/arena.png` · Modify `index.html`(`#du`), `js/village.js`, `js/audio.js`, `js/records.js`, `js/deco.js`, `js/save.js`

**Interfaces — Consumes:** `duelStart`, `duelSnap`, `duelClean`, `DUEL_NPC`, `auAsk`, `AUME`, `auMk`, `auBtn`. **Produces:** `duOpen()` · `duClose()` · `duIsOpen()` · `duKey(e)` · `SAVE.duel = { win, pend }` (`cleanDuel`로 정리)

```
┌ 결투장 ─────────────── [상대] [순위] ── 닫기 ┐
│ 내 분신: 광검사 Lv32 · 등록함   [지금 모습으로 등록] │
│ 연습  아렌 Lv10 · 무진 Lv20 · 세린 Lv30            │
│ 친구  콩떡  명궁 Lv35   오늘 2번 남음   [결투]     │
└───────────────────────────────┘
```
- 건물: `VST_W` 2600 → 3000, `VBLD`에 `arena` x 2780, `act: 'arena'`. 방 목록(`doorOf`)에서는 뺀다. 그림은 `agent-sprite-forge:generate2dmap`으로 마을 화풍에 맞춰 한 장
- 코드가 없으면 "경매장 초대 코드로 들어오면 친구와 겨룰 수 있어요" + `auOpen` 단추. 운영자 캐릭터는 등록 못 함
- 업적(분류 '전투', 보상 `{}`): `duel1` 첫 승 칭호 「결투가」, `duel10` 10승 칭호 「결투장의 별」. `rewardTxt({})`는 '꾸미기 · 칭호'. `DECO.f_arena = { n: '결투장', bg: '#3a1420', ed: '#ff8a5a', tt: '#ffc09a', a: 'duel10' }`

- [ ] **Step 1: 실패하는 시험**
```js
// 가짜 서버: 등록 → duelPut에 duelSnap(slot())이 감 / 친구를 이기면 duelEnd 한 번, SAVE.duel.win +1, 골드 · 정수 그대로
// 답이 끊기면 SAVE.duel.pend에 남고, 창을 다시 열면 같은 id로 다시 보냄
// 코드 없음 · 서버 500: 연습 상대 3명은 보이고 결투가 시작됨 / 이상한 분신 하나 → 그 줄만 빠짐
// 별명 '<img src=x onerror=1>' → 글자로만 보임 / 연습 승리 → win 그대로
// 건물 앞에서 Z → 창 열림, Esc · X → 닫힘, 거리의 다른 문 여섯 곳은 그대로 열림
```
- [ ] **Step 2:** `node --test tools/duel/ui.test.cjs` → FAIL
- [ ] **Step 3: 구현**
- [ ] **Step 4:** `node --test tools/duel/` 모두 PASS. 거리 · 창을 PC와 휴대폰 크기로 찍어 확인
- [ ] **Step 5:** 커밋 `결투장: 창 · 건물 · 보상`

### Task 6: 공개

- [ ] **Step 1:** 배포 전 지금 서버 스크립트와 설정을 따로 보관하고, 되돌리는 명령을 적어 둔다
- [ ] **Step 2:** 사용자 허락 → Worker 배포. `ADMIN_PW` · `HOUSE` · `ORIGINS` 연결은 유지한다. 확인: 관리 페이지에서 사람 · 매물 수가 배포 전과 같음
- [ ] **Step 3:** 사용자 허락 → 게임 공개(Claude 링크)와 GitHub 푸시. README 표에 새 파일 세 줄
- [ ] **Step 4:** 공개판에서 연습 결투 한 판과 등록 한 번을 해 보고 오류가 없는지 확인
