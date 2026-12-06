# 専用の物語・特別な出来事の表示を「人物」の画面に足す。patch_v5.py のあとに流す（何度流してもよい）
import re
p='/home/claude/career/index.html';s=open(p,encoding='utf-8').read()
def up(olds,new):
    global s
    if new in s:return
    for o in olds:
        if s.count(o)==1:s=s.replace(o,new);return
    raise AssertionError(new[:80])
ROW='data-a="person" data-v="${p.i}"><b>${p.n}'
up([ROW+'${STORY[p.n]?`<i class="stm">物語 ${r.c||0}／${STORY[p.n].ch.length}</i>`:\'\'}</b>',ROW+'</b>'],ROW+'${stMark(p)}</b>')
DET="<p>得意：${fName(p.f)}</p>"
up([DET+"${STORY[p.n]?`<p>物語「${STORY[p.n].t}」：${r.c||0}／${STORY[p.n].ch.length}話<br><span class=\\\"sub\\\">${stHint(p)}</span></p>`:''}",DET],DET+"${stLine(p)}")
if '.stm{' not in s:up([".pp.away{opacity:.55}"],".pp.away{opacity:.55}.stm{font-style:normal;font-size:11px;font-weight:600;color:var(--clay);border:1px solid currentColor;border-radius:99px;padding:1px 7px;margin-left:8px;vertical-align:1px;white-space:nowrap}")
if 'STORY,stNext,stHint' not in s:up(["PEOPLE,personEvent,randomEvent,meetPick,relOf,stageOf,doFree};"],"PEOPLE,personEvent,randomEvent,meetPick,relOf,stageOf,doFree,STORY,stNext,stHint};")
open(p,'w',encoding='utf-8').write(s)
open('/tmp/aptools/career_check.js','w').write(re.search(r'<script>(.*)</script>',s,re.S).group(1))
print('patched v6',len(s))
