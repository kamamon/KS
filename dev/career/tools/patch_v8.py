# 調子・特殊能力・新聞・アルバム・進路の画面と、日々の処理へのつなぎ。patch_v7.py のあとに流す（何度流してもよい）
import re
p='/home/claude/career/index.html';s=open(p,encoding='utf-8').read()
def up(olds,new):
    global s
    if new in s:return
    for o in olds:
        if s.count(o)==1:s=s.replace(o,new);return
    raise AssertionError(new[:90])
# きょうの画面：調子
A='<div class="g wide">体の状態<span class="pill w${ls[1]}">${ls[0]}</span></div></div>`'
up([A],'<div class="g wide">体の状態<span class="pill w${ls[1]}">${ls[0]}</span><i class="gsp"></i>調子<span class="pill c${(S.cond||0)+2}">${CONDN[(S.cond||0)+2]}</span></div></div>`')
# 能力の画面：調子と特殊能力
up(["\n ${isP()?arsCard(S.ars,'grow',"],"\n ${traitCard()}${isP()?arsCard(S.ars,'grow',")
# 記録の画面：新聞とアルバム
up(['<div class="card log"><h4>できごと</h4>'],'${newsCard()}${albumCard()}<div class="card log"><h4>できごと</h4>')
# 結末
up(["a.innerHTML=S.scr==='end'?vEnd():"],"a.innerHTML=S.scr==='end'?vEnd2():")
up(["pcat(v){S.pcat=v;render()},"],"pcat(v){S.pcat=v;render()},news(v){const a=S.news[+v];if(a)dlg({img:'notice',title:'新聞',body:newsHTML(a),btns:['閉じる'],note:false})},path(v){if(S.end&&PATHS.some(p=>p.id===v&&p.ok(S.end,stN))){S.end.path=v;memo('path','進路が決まった',PATHS.find(p=>p.id===v).n);save();render();scrollTo(0,0)}},")
up(["msg(`<b>${g}年生に進級した。</b>新入部員が入ってきた。`,'big');"],"memo(null,`${g}年生に進級`,'新入部員が入ってきた。');msg(`<b>${g}年生に進級した。</b>新入部員が入ってきた。`,'big');")
# メンバー発表・けが・入部・古い記録
up(["msg(`<b>メンバー発表：${roleLabel()}</b>${up?'に昇格した！':'に降格した…'}`,up?'big':'bad');S.stop=1}}"],"msg(`<b>メンバー発表：${roleLabel()}</b>${up?'に昇格した！':'に降格した…'}`,up?'big':'bad');if(up)memo(role==='レギュラー'?'r2':'r1',role==='レギュラー'?(isP()?'エースの座をつかんだ':'レギュラーをつかんだ'):'初めてのベンチ入り','メンバー発表で名前を呼ばれた。');S.stop=1}}")
up(["function injuryCheck(w){if(S.inj||w<=0)return;const p="],"function injuryCheck(w){if(S.inj||w<=0)return;if(has('kg'))w*=.7;const p=")
up(["S.inj={part,days,sev};S.nInj++;ev(-1);S.stop=1;msg("],"S.inj={part,days,sev};S.nInj++;ev(-1);S.stop=1;if(sev>0)memo(null,`けが（${part}）`,`全治およそ${days}日。グラウンドの外から、仲間の練習を見る日々。`);msg(")
up([" genRivals(true);reviewRole(true);msg(`${sch.name}の野球部に入部した。"]," fixLife();memo('in','入部',`${sch.name}の野球部へ。3年間が始まる。`);genRivals(true);reviewRole(true);msg(`${sch.name}の野球部に入部した。")
# 人物の説明：ライバルとの対決の成績
up(["${stLine(p)}"],"${stLine(p)}${r.dw||r.dl?`<p>対決の成績：${r.dw||0}勝 ${r.dl||0}敗</p>`:''}")
CSS=""".gsp{flex:1}.g.wide{gap:8px}.pill.c0{background:var(--red)}.pill.c1{background:var(--warn)}.pill.c2{background:#8a95a1}.pill.c3{background:var(--teal)}.pill.c4{background:var(--green)}
.cnd{font-weight:800}.cnd.c0{color:var(--red)}.cnd.c1{color:var(--warn)}.cnd.c3{color:var(--teal)}.cnd.c4{color:var(--green)}
.tr{display:inline-block;font-size:12.5px;font-weight:700;color:var(--ink);background:#eef3f5;border:1px solid var(--line);border-radius:8px;padding:2px 9px}.tr.ng{color:var(--red);border-color:#e5b8b0;background:#fbefed}.trs{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.npp{background:#f4f1e8;border:1px solid #d9d2bf;border-radius:6px;padding:12px 14px;font-family:serif}.npp small{color:#7a715c;font-size:11.5px}.npp h3{font-size:18px;line-height:1.35;margin:6px 0 8px;border-bottom:2px solid #2a2a2a;padding-bottom:6px;color:#1a1a1a}.npp p{font-size:13.5px;line-height:1.75;margin:0;color:#2a2a2a}
.nws{display:block;width:100%;text-align:left;background:#f4f1e8;color:#1a1a1a;border:1px solid #d9d2bf;border-radius:8px;margin:8px 0 0;padding:9px 12px;font-weight:700;font-size:13.5px;font-family:serif}.nws small{display:block;font-weight:400;color:#7a715c;font-size:11px;margin-bottom:2px}
.alb{display:grid;grid-template-columns:auto 1fr;gap:1px 10px;padding:8px 0;border-bottom:1px solid #eef1f2}.alb small{color:var(--mut);font-size:11.5px;grid-row:1/3;white-space:nowrap;padding-top:2px}.alb b{font-size:14px}.alb span{font-size:12.5px;color:var(--mut)}
"""
if '.npp{' not in s:up(["#gm{position:fixed;inset:0;"],CSS+"#gm{position:fixed;inset:0;")
if 'gainTrait,TRAITS' not in s:up(["stNext,stHint,handOf,batSide,platoon,simPA};"],"stNext,stHint,handOf,batSide,platoon,simPA,gainTrait,TRAITS,TG,clubOf,lineups,supBase,newsAfter,memo,PATHS,stN,finish,playGame};")
open(p,'w',encoding='utf-8').write(s)
open('/tmp/aptools/career_check.js','w').write(re.search(r'<script>(.*)</script>',s,re.S).group(1))
print('patched v8',len(s))
