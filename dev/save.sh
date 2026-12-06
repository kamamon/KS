#!/bin/bash
# 作業場所（/home/claude と /tmp）の今の中身を、リポジトリへ写す（restore.sh の逆）。コミットとプッシュは別に行う。
set -e
R="$(cd "$(dirname "$0")/.." && pwd)"; H=/home/claude
cp $H/career/index.html $H/career/match.html $H/career/player.js "$R/"; mkdir -p "$R/img"; cp $H/career/img/*.jpg "$R/img/"
rm -rf "$R/dev/career/src" "$R/dev/career/tools"; cp -r $H/career/src $H/career/tools "$R/dev/career/"; cp $H/career/DESIGN.md "$R/dev/career/"
rm -rf "$R/dev/game/src"; cp -r $H/game/src "$R/dev/game/"; cp $H/game/tools/build.py "$R/dev/game/tools/"; cp $H/game/DESIGN.md "$R/dev/game/"
cp $H/bat/index.html "$R/dev/labs/bat/"; rm -rf "$R/dev/labs/runner/src" "$R/dev/labs/catcher/src"; cp -r $H/runner/src "$R/dev/labs/runner/"; cp -r $H/catcher/src "$R/dev/labs/catcher/"
cp /tmp/aptools/*.py /tmp/aptools/*.sh /tmp/aptools/*.json "$R/dev/tests/aptools/"; cp /tmp/fbtools/*.py /tmp/fbtools/*.sh /tmp/fbtools/*.json /tmp/fbtools/*.js "$R/dev/tests/fbtools/"
mkdir -p "$R/dev/tests/pw"; cp /tmp/pw/*.py /tmp/pw/*.js /tmp/pw/*.json "$R/dev/tests/pw/"
cmp "$R/match.html" $H/game/index.html && echo "saved to $R"
