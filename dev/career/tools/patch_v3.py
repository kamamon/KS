# index.html の「3Dの試合とのつなぎ〜試合」の部分を src/game_section.js で置きかえ、画面まわりを直す（何度流してもよい）
import re,sys
p='/home/claude/career/index.html';s=open(p,encoding='utf-8').read()
a=s.find('/* ----- 3Dの試合とのつなぎ');b=s.find('/* ----- 1日の終わりと節目 ----- */');assert 0<a<b
s=s[:a]+open('/home/claude/career/src/game_section.js',encoding='utf-8').read()+s[b:]
def rep(x,y,must=True):
    global s
    c=s.count(x)
    if c==0 and y in s:return
    assert (c==1) or not must,(x[:70],c);s=s.replace(x,y)
CSS="""#gm{position:fixed;inset:0;z-index:20;background:var(--bg);display:none;flex-direction:column}#gm.on{display:flex}
.gmh{background:var(--ink);color:#fff;padding:calc(10px + env(safe-area-inset-top)) 16px 10px;display:flex;justify-content:space-between;align-items:baseline}.gmh b{font-size:17px}.gmh span{font-size:15px;font-weight:700;color:#f0c64a}
#gmS,.lsw{overflow-x:auto}#gmS{background:#fff;border-bottom:1px solid var(--line);padding:6px 8px}
table.ls{border-collapse:collapse;width:100%;font-size:12.5px;font-variant-numeric:tabular-nums}table.ls th,table.ls td{padding:4px 2px;text-align:center;min-width:19px;border:0}table.ls tr:first-child th{color:var(--mut);font-weight:500;font-size:11px}
table.ls th:first-child{text-align:left;max-width:5.6em;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:12px;padding-right:4px}table.ls tr.my th:first-child{color:var(--teal)}table.ls td:nth-last-child(2){border-left:1px solid var(--line);font-size:14px}table.ls td:last-child{color:var(--mut)}
.lsw{background:#f3f5f6;border-radius:10px;padding:6px 8px;margin-top:10px}
#gmN{display:flex;align-items:center;gap:16px;padding:8px 16px;min-height:56px;font-size:13px}#gmN small{display:block;color:var(--mut);font-size:11px}#gmN .oc i{display:inline-block;width:13px;height:13px;border-radius:50%;border:1.5px solid #8793a1;margin-right:5px;background:#fff}#gmN .oc i.on{background:var(--red);border-color:var(--red)}#gmN .pn{margin-left:auto;text-align:right}#gmN .pn b{font-size:17px}
#gmLog{flex:1;overflow-y:auto;padding:4px 16px 10px;font-size:14px;-webkit-overflow-scrolling:touch}#gmLog p{margin:0;padding:3px 0;color:#3c4a5c}#gmLog p.hd{margin-top:10px;font-weight:700;color:var(--ink);border-bottom:1px solid var(--line)}#gmLog p.sc{color:var(--clay)}#gmLog p.me{color:var(--teal);font-weight:700}
#gmA{background:#fff;border-top:1px solid var(--line);padding:8px 16px calc(12px + env(safe-area-inset-bottom))}#gmA button{margin-top:6px}.gmt b{display:block;font-size:16px}.gmt small{color:var(--mut);font-size:12.5px}.gm2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.gm2 button{font-size:13px;padding:10px 6px}
.pas{font-size:13px;color:var(--mut)}
"""
if '#gm{position:fixed' not in s:rep("#m3d{position:fixed;",CSS+"#m3d{position:fixed;")
rep('<div id="app"></div><div id="ovl"></div><div id="m3d"></div>','<div id="app"></div><div id="gm"></div><div id="ovl"></div><div id="m3d"></div>')
rep("if(!S.inj)desc+=isP()?'3Dでは最大3イニングを自分で投げる（残りは計算）。':'3Dでは自分の打席を操作する。';","if(!S.inj)desc+='試合は実際と同じ形で進む。'+(I.k==='rw'?'紅白戦は7イニング制。':'');")
if '勝負どころだけ3Dで' not in s:rep("""`<button data-a="game" data-v="3d">試合へ（3Dで自分が${isP()?'投げる':'打つ'}）</button><button class="ghost" data-a="game" data-v="mini">ミニゲームですませる</button><button class="ghost" data-a="game" data-v="auto">おまかせ</button>`""",
    """`<button data-a="game" data-v="3d">試合へ（自分の出番は3Dで）</button><button class="ghost" data-a="game" data-v="mini">ミニゲームですませる</button><button class="ghost" data-a="game" data-v="auto">おまかせ（結果だけ）</button>`""")
rep("<td>${s.ip}回</td>","<td>${ipTxt(s.ip)}</td>")
rep("${o.g}試合 ${o.ip}回 防御率","${o.g}試合 ${ipTxt(o.ip)} 防御率")
rep("紅白戦・練習試合・公式戦の自分の打席と登板は、3Dの試合で操作できます（最初の1回は読み込みに10〜20秒ほど）。","試合は実際と同じ形（イニング・打順・継投）で進み、自分の打席と登板は3Dで操作できます（最初の1回は読み込みに10〜20秒ほど）。")
if 'mkGame,runGame' not in s:rep("autoRun,ovr,dayInfo,today,miniGame};","autoRun,ovr,dayInfo,today,miniGame,mkGame,runGame,paRoll,applyPA};")
rep("   試合の自分の打席・登板は、3Dの試合（match.html を枠の中で開く）で操作できる。ミニゲーム・おまかせなら結果の計算のみ。 */","   試合は1試合ぶんを実際の形（イニング・打順・走者・継投）で進める。自分の打席・投げる回は3Dの試合（match.html を枠の中で開く）で操作できる。ミニゲーム・おまかせなら計算のみ。 */")
open(p,'w',encoding='utf-8').write(s)
open('/tmp/aptools/career_check.js','w').write(re.search(r'<script>(.*)</script>',s,re.S).group(1))
print('patched',len(s))
