#!/bin/sh
# 스킬 시험을 갈래마다 나눠 넷씩 함께 돌려요: skrun.sh <게임폴더> <출력폴더> [noete]
cd "$(dirname "$0")"
printf '%s\n' wind heavy shade frenzy bow xbow aren mujin serin | xargs -P 4 -I{} sh -c 'ONLY={} timeout 170 node skshot.cjs "$0" "$1" $2 2>&1 | cut -c1-1500' "$1" "$2" "$3"
