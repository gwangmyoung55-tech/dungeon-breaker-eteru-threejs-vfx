#!/bin/bash
# run.sh <게임폴더> <출력폴더> [noete]: 직업 6개를 셋으로 나눠 함께 돌려요
cd "$(dirname "$0")"; for j in wind,heavy shade,frenzy bow,xbow; do ONLY=$j node awkshot.cjs $1 $2/${j%%,*} $3 & done; wait
