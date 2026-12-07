# v10：対戦相手の能力表示（試合の画面）。src/game_section.js・src/life_section.js の変更は v3・v5 が入れる。ここは画面の見た目と確かめ用の出口だけ（何度流してもよい）
import re
p='/home/claude/career/index.html';s=open(p,encoding='utf-8').read()
CSS=".gmo{background:#f3f5f6;border-radius:10px;padding:6px 10px;margin-top:6px;font-size:12.5px;line-height:1.55}.gmo p{margin:0;color:#3c4a5c}.gmo b{color:var(--ink)}.gmo p.mu{color:var(--mut);font-size:11.5px}\n"
if '.gmo{' not in s:
    assert s.count(".pas{font-size:13px;color:var(--mut)}")==1;s=s.replace(".pas{font-size:13px;color:var(--mut)}",".pas{font-size:13px;color:var(--mut)}\n"+CSS.rstrip('\n'))
if 'paSim,easeOf' not in s:
    assert s.count("window.__c={")==1;s=s.replace("window.__c={","window.__c={paSim,easeOf,oppInfo,myKmh,")
open(p,'w',encoding='utf-8').write(s)
open('/tmp/aptools/career_check.js','w').write(re.search(r'<script>(.*)</script>',s,re.S).group(1))
print('v10 ok')
