# 左投右打・両打ち（スイッチヒッター）を選べるようにする。patch_v6.py のあとに流す（何度流してもよい）
import re
p='/home/claude/career/index.html';s=open(p,encoding='utf-8').read()
def up(olds,new):
    global s
    if new in s:return
    for o in olds:
        if s.count(o)==1:s=s.replace(o,new);return
    raise AssertionError(new[:80])
up(["HANDS=[['右投右打','右投右打'],['右投左打','右投左打'],['左投左打','左投左打']];"],"HANDS=[['右投右打','右投右打'],['右投左打','右投左打'],['右投両打','右投両打'],['左投左打','左投左打'],['左投右打','左投右打'],['左投両打','左投両打']];")
up(["<div class=\"f\">投打${chips('hand',HANDS,C.hand)}</div>"],"<div class=\"f\">投打${chips('hand',HANDS,C.hand)}<p class=\"sub\" style=\"margin:6px 0 0\">相手投手と逆の打席は、少し打ちやすい。両打ちは、いつも逆の打席に入る。</p></div>")
if 'handOf,batSide,platoon' not in s:up(["PEOPLE,personEvent,randomEvent,meetPick,relOf,stageOf,doFree,STORY,stNext,stHint};"],"PEOPLE,personEvent,randomEvent,meetPick,relOf,stageOf,doFree,STORY,stNext,stHint,handOf,batSide,platoon,simPA};")
open(p,'w',encoding='utf-8').write(s)
open('/tmp/aptools/career_check.js','w').write(re.search(r'<script>(.*)</script>',s,re.S).group(1))
print('patched v7',len(s))
