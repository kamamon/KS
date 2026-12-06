#!/bin/bash
# 試合のページを育成モードへ写し、確かめ用の写し（ライブラリを手元から読む）を作る
set -e
cp /home/claude/game/index.html /home/claude/career/match.html
cp /home/claude/game/player.js /home/claude/career/player.js
rm -rf /tmp/ctest && mkdir -p /tmp/ctest
cp -r /home/claude/career/index.html /home/claude/career/img /home/claude/career/player.js /tmp/ctest/
cp /home/claude/game/three.min.js /home/claude/game/GLTFLoader.js /tmp/ctest/
sed -e 's#https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js#three.min.js#' -e 's#https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js#GLTFLoader.js#' /home/claude/career/match.html > /tmp/ctest/match.html
grep -c "three.min.js\|GLTFLoader.js" /tmp/ctest/match.html
echo SYNCED
