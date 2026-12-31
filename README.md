# 던전 브레이커 · Eteru 각성기 · 보스 · 스킬 효과

HTML5 캔버스 2D 횡스크롤 액션 RPG **던전 브레이커**에 [Eteru-ThreeJS-VFX](NOTICE-eteru.md)로 뽑은 각성기 · 보스 공격 · 일반 스킬 효과를 넣은 판이에요.
빌드 없이 `index.html`을 웹 서버로 열면 돼요 (예: `python3 -m http.server`).

![광검사 각성기 비교](docs/images/heavy-before-after.gif)

![보스 공격 비교](docs/images/boss-before-after.png)

![스킬 비교](docs/images/skill-before-after.png)

각성기 · 보스 공격 · 일반 스킬 효과 모두 공개 게임(Claude 링크 · github.io)에 들어가 있어요.

## 어디에 뭐가 있나
| 자리 | 내용 |
|---|---|
| `index.html` · `js/` · `img/` · `fonts/` | 게임 (공개판과 같은 내용) |
| `js/etefx.js` · `js/awk.js` | 각성기 효과 그리기 · 직업마다의 연출 |
| `js/duel_core.js` | 결투장 규칙 · 분신 자료 (화면 없음) |
| `js/duel.js` | 결투장 싸움: 판 진행 · 분신 움직임 · 그리기 |
| `js/duelui.js` | 결투장 창 · 서버에 결과 보내기 |
| `js/bossfx.js` | 보스 공격 효과 (보스를 지켜보며 그리기만 해요) |
| `js/skillfx.js` | 일반 스킬 효과 (주인공의 스킬 진행을 지켜보며 그리기만 해요) |
| `img/ete/` | Eteru로 뽑은 도트 효과 그림 |
| `docs/` | 설계 글 · 비교 그림 |
| `tools/` | 아래 도구 |

첫 기록은 각성기 작업 전 공개판이에요. 둘을 비교하면 바뀐 곳이 보여요.

## 도구
- `tools/awkshot.cjs` · `run.sh`: 각성기를 정해진 순간마다 찍고 적 체력 흐름을 기록 (Playwright 필요). `noete`를 붙이면 새 그림이 없을 때를 시험해요.
- `tools/cmp.py`: 두 기록의 적 체력 흐름이 똑같은지 비교
- `tools/grid.py` · `strip.py`: 찍은 그림을 한 장으로 모으기
- `tools/etebake.mjs` · `etebake.json` · `etesheet.py`: Eteru 효과를 직업 색으로 뽑아 도트 시트로 만들기
- `tools/bossrun.sh` · `bossshot.cjs` · `bosscmp.py` · `bossgrid.py`: 보스 공격 63가지를 찍고, 체력 · 자리 · 난수 흐름이 원본과 같은지 비교
- `tools/skrun.sh` · `skshot.cjs` · `skgrid.py`: 갈래 9 × 스킬 11 = 99가지를 찍고 원본과 흐름 비교 (비교는 `bosscmp.py`)
- `tools/maketrial.py`: 직업 버튼이 있는 시험판 만들기 (`boss`를 붙이면 보스, `skill`을 붙이면 스킬 시험판)

- `tools/polish_chars.py` · `polish_spots.json`: 캐릭터 그림 다듬기 (직업마다 색 맞추기 · 마지막 칸의 얼룩 · 적 그림의 분홍 배경 찌꺼기와 구멍). 원본 커밋에서 다시 만들어요. [비교 그림](docs/images/character-before-after.png)

## 지킬 것
- 피해 · 판정 · 시간은 바꾸지 않아요. 고친 뒤 `cmp.py`로 확인해요.
- 효과 그림을 못 읽으면 예전 효과가 나와야 해요.
- 공개판에 올리기 전에 최신 공개판이 바뀌지 않았는지 먼저 확인해요.

효과 · 글꼴 출처: `NOTICE-eteru.md`, `LICENSE-eteru.txt`, `NOTICE-pixelfx.md`, `fonts/OFL.txt`
