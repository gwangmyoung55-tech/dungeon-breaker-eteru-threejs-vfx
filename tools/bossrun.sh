#!/bin/sh
# 보스 시험을 여섯 갈래로 나눠 함께 돌려요: bossrun.sh <게임폴더> <출력폴더> [noete]
cd "$(dirname "$0")"
for o in boss,rockking darkknight,icelord flamelord,priestess titan,king r_boss,r_rockking r_darkknight,r_icelord,r_flamelord; do ONLY=$o timeout 170 node bossshot.cjs "$1" "$2" $3 2>&1 | grep 오류 | cut -c1-500 & done; wait
