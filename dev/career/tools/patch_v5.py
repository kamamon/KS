# 人物（150人）と親交のしくみを index.html に入れる。patch_v3.py・patch_v4.py のあとに流す（何度流してもよい）
import re
p='/home/claude/career/index.html';s=open(p,encoding='utf-8').read()
def rep(x,y,n=1):
    global s
    if s.count(x)==0 and y in s:return
    assert s.count(x)==n,(x[:80],s.count(x));s=s.replace(x,y)
a=s.index('/* ----- 出会い・イベント');b=s.index('/* ----- 3Dの試合とのつなぎ')
sec=open('/home/claude/career/src/people_section.js',encoding='utf-8').read();assert sec.count('/*STORY*/')==1;sp=open('/home/claude/career/src/special_block.txt',encoding='utf-8').read().strip();assert '`' not in sp and '$' not in sp and '\\' not in sp
sec=sec.replace('/*STORY*/',open('/home/claude/career/src/story_block.js',encoding='utf-8').read().rstrip()+"\n// 特別な出来事（1話だけ・132人）。1行＝名前｜題｜文｜選択肢｜効果｜結果（選択肢は2〜3つ）。親交が「親しい」になると起こる\n`"+sp+"`.split('\\n').forEach(l=>{const a=l.split('｜'),o=[];for(let i=3;i<a.length;i+=3)o.push([a[i],a[i+1],a[i+2]]);STORY[a[0]]={t:a[1],one:1,ch:[{s:2,t:a[1],x:a[2],o}]}});")
sec+=open('/home/claude/career/src/life_section.js',encoding='utf-8').read()
s=s[:a]+sec+s[b:]
# 自由行動：「会いに行く」と、行動の種類に合った出会い
rep("{id:'mate',n:'チームメイトと過ごす',s:'出会い・イベント',hp:5,g:'交流',evp:.55},{id:'town',n:'街へ出かける',s:'出会い・気分転換',hp:9,g:'交流',evp:.75,off:1}];",
    "{id:'mate',n:'チームメイトと過ごす',s:'部や学校の人との出会い',hp:5,g:'交流',evp:.5},{id:'town',n:'街へ出かける',s:'街での出会い・気分転換',hp:9,g:'交流',evp:.7,off:1},{id:'meet',n:'会いに行く',s:'知っている人と仲を深める',hp:-8,g:'交流',meet:1}];")
if 'if(a.meet)' not in s:rep("async function doFree(id){const a=FREE.find(x=>x.id===id),s=SC(),e=effHp();\n","async function doFree(id){const a=FREE.find(x=>x.id===id),s=SC(),e=effHp();\n if(a.meet){if(!await meetPick())return;hpAdd(a.hp);S.step++;return}   // 会いに行く：相手を選ぶ（やめたら、行動は使わない）\n")
rep(" if(Math.random()<(a.evp||.07))await randomEvent();S.step++}"," if(Math.random()<(a.evp||.07))await randomEvent(a.id);S.step++}")
if "await randomEvent('prac')" not in s:rep("if(v==='1')q=await miniGame(MENU[dayInfo(today()).menu].mg,MENU[dayInfo(today()).menu].n);doPractice(q)})}","if(v==='1')q=await miniGame(MENU[dayInfo(today()).menu].mg,MENU[dayInfo(today()).menu].n);doPractice(q);if(Math.random()<.06)await randomEvent('prac')})}")
if "return'meet'" not in s:rep("if(S.hp<42)return'sleep';if(Math.random()<.1)return'mate';","if(S.hp<42)return'sleep';if(Math.random()<.1)return'mate';if(Math.random()<.06&&metN()>2)return'meet';")
# 毎日：疎遠・卒業。食事の絆で体力の回復が増える
rep("function hooks(){const d=today(),m=d.getMonth()+1,dd=d.getDate(),y=S.ty,g=grade(d);\n","function hooks(){const d=today(),m=d.getMonth()+1,dd=d.getDate(),y=S.ty,g=grade(d);relTick();\n")
rep("hpAdd(30+S.ab.sta*.14+(off?10:0)-(S.load>70?8:0));","hpAdd(30+S.ab.sta*.14+(off?10:0)-(S.load>70?8:0)+(S.flags.eat?3:0));")
rep("function fixS(){if(!S)return;if(isP()&&!S.ars)S.ars=autoArs(bpOf(S.ab.brk));if(!S.form)S.form={}}","function fixS(){if(!S)return;if(isP()&&!S.ars)S.ars=autoArs(bpOf(S.ab.brk));if(!S.form)S.form={};if(!S.rel)S.rel={}}")
rep("S.form=JSON.parse(JSON.stringify(c.form||{}))}","S.form=JSON.parse(JSON.stringify(c.form||{}));S.rel={}}")
# 画面：人物
rep("[['main','きょう'],['status','能力'],['plan','予定'],['rec','記録']]","[['main','きょう'],['status','能力'],['people','人物'],['plan','予定'],['rec','記録']]")
rep("nav div{display:grid;grid-template-columns:repeat(4,1fr);","nav div{display:grid;grid-template-columns:repeat(5,1fr);")
rep("S.tab==='status'?vStatus():S.tab==='plan'?vPlan():","S.tab==='status'?vStatus():S.tab==='people'?vPeople():S.tab==='plan'?vPlan():")
VP='''// 人物の画面：出会った人を、親交の深い順に。分類でしぼれる
const bondBar=b=>`<i class="bd">${[0,1,2,3,4].map(i=>`<u class="${b<-10?'ng':stageOf(b)>=i&&(i>0||b>=0)?'on':''}"></u>`).join('')}</i>`;
function vPeople(){const rel=S.rel||{},met=PEOPLE.filter(p=>rel[p.i]),cat=S.pcat||'all',cats=Object.keys(PCAT).filter(c=>met.some(p=>p.cat===c)),list=met.filter(p=>cat==='all'||p.cat===cat).sort((a,b)=>rel[b.i].b-rel[a.i].b);
 return head()+`<section class="pad"><div class="card"><h4>出会った人<small>${met.length}／${PEOPLE.length}人</small></h4><p class="sub" style="margin:0 0 8px">親交が深まるほど、その人との出来事の効果が大きくなる。付き合い方を誤ると、悪いほうへ転ぶこともある。</p>
 <div class="chips">${[['all','全員']].concat(cats.map(c=>[c,PCAT[c][0]])).map(c=>`<button class="${cat===c[0]?'on':''}" data-a="pcat" data-v="${c[0]}">${c[1]}</button>`).join('')}</div></div>
 ${list.length?list.map(p=>{const r=rel[p.i];return `<button class="pp${pOK(p)?'':' away'}" data-a="person" data-v="${p.i}"><b>${p.n}</b><small>${p.r}</small>${bondBar(r.b)}<em>${r.b<-10?'険悪':STG[stageOf(r.b)]}</em></button>`}).join(''):'<p class="sub" style="text-align:center;margin-top:24px">まだ誰とも出会っていない。<br>「チームメイトと過ごす」「街へ出かける」で出会いがある。</p>'}</section>`+nav()}
'''
if 'function vPeople' not in s:rep("function vPlan(){",VP+"function vPlan(){")
if 'pcat(v){S.pcat=v;render()}' not in s:rep("tab(v){S.tab=v;render();scrollTo(0,0)},","tab(v){S.tab=v;render();scrollTo(0,0)},pcat(v){S.pcat=v;render()},\n person(v){const p=PEOPLE[+v],r=relOf(p.i),st=stageOf(r.b);dlg({img:PCAT[p.cat][1],title:p.n,body:`<p><b>${p.r}</b>（${PCAT[p.cat][0]}）</p><p>${p.d}。</p><p>${p.q}</p><p>親交：<b>${r.b<-10?'険悪':STG[st]}</b>（${Math.round(r.b)}／100）・会った回数 ${r.n}</p><p>得意：${fName(p.f)}</p>${p.risk&&(st>=1||r.b<0)?`<p class=\"sub\">付き合い方：${RISKN[p.risk]}</p>`:''}${r.s?'<p class=\"sub\">絆の出来事を経験した。</p>':''}${pOK(p)?'':'<p class=\"sub\">いまは会えない。</p>'}`,btns:['閉じる'],note:false})},")
CSS=""".pp{display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center;text-align:left;background:#fff;color:var(--ink);border:1px solid var(--line);margin:8px 0 0;padding:11px 14px}.pp b{font-size:15px}.pp small{grid-column:1;color:var(--mut);font-size:12px;font-weight:400}.pp .bd{grid-column:2;grid-row:1;display:flex;gap:3px}.pp .bd u{width:14px;height:8px;border-radius:3px;background:#dde3e6}.pp .bd u.on{background:var(--clay)}.pp .bd u.ng{background:#5b6672}.pp em{grid-column:2;grid-row:2;font-style:normal;font-size:12px;color:var(--mut);text-align:right}.pp.away{opacity:.55}
.dlg .btns button small{display:block;font-size:11.5px;font-weight:400;opacity:.8;margin-top:2px}
"""
if '.pp{display:grid' not in s:rep("#gm{position:fixed;inset:0;",CSS+"#gm{position:fixed;inset:0;")
if 'PEOPLE,personEvent' not in s:rep("mkGame,runGame,paRoll,applyPA,autoArs,arsBP,bpOf,get C(){return C}};","mkGame,runGame,paRoll,applyPA,autoArs,arsBP,bpOf,get C(){return C},PEOPLE,personEvent,randomEvent,meetPick,relOf,stageOf,doFree};")
open(p,'w',encoding='utf-8').write(s)
open('/tmp/aptools/career_check.js','w').write(re.search(r'<script>(.*)</script>',s,re.S).group(1))
print('patched v5',len(s))
