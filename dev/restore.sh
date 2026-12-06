#!/bin/bash
# リポジトリの中身から、作業場所（/home/claude と /tmp）を作り直す。
# 道具（build.py・patch_v*.py・確かめ用のスクリプト）は、この道順を前提に書いてある。
set -e
R="$(cd "$(dirname "$0")/.." && pwd)"; H=/home/claude
mkdir -p $H/bat $H/runner $H/catcher $H/game $H/career /tmp/aptools /tmp/fbtools /tmp/gtools /tmp/pw
cp "$R/dev/labs/bat/index.html" $H/bat/
rm -rf $H/runner/src $H/catcher/src; cp -r "$R/dev/labs/runner/src" $H/runner/; cp -r "$R/dev/labs/catcher/src" $H/catcher/
rm -rf $H/game/src; cp -r "$R/dev/game/src" $H/game/; mkdir -p $H/game/tools; cp "$R/dev/game/tools/build.py" $H/game/tools/; cp "$R/dev/game/DESIGN.md" $H/game/
cp "$R/match.html" $H/game/index.html; cp "$R/player.js" $H/game/; cp "$R"/dev/lib/*.js $H/game/
rm -rf $H/career/src $H/career/tools $H/career/img; cp -r "$R/dev/career/src" "$R/dev/career/tools" $H/career/; cp "$R/dev/career/DESIGN.md" $H/career/
cp "$R/index.html" "$R/match.html" "$R/player.js" $H/career/; cp -r "$R/img" $H/career/
cp "$R"/dev/tests/aptools/* /tmp/aptools/; cp "$R"/dev/tests/fbtools/* /tmp/fbtools/; chmod +x /tmp/aptools/*.sh /tmp/fbtools/*.sh
if [ -d "$R/dev/tests/pw" ]; then cp "$R"/dev/tests/pw/* /tmp/pw/; fi
echo "restored: $H/{bat,runner,catcher,game,career}, /tmp/{aptools,fbtools,pw}"
