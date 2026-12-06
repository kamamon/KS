#!/bin/sh
cd /home/claude/game && python3 tools/build.py >/dev/null && node --check /tmp/gtools/gcheck.js && sed -e 's#https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js#three.min.js#' -e 's#https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js#GLTFLoader.js#' index.html > test.html && echo BUILT
