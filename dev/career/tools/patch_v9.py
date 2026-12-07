# 練習を自分でやる（3D）：投げ込み＝ブルペン、打撃＝フリー打撃、守備＝ノック、走塁＝盗塁、冬のラン＝ペース走。筋力トレーニングはスクワット（2D）。
# 前の棒のミニゲーム（miniGame）は取りのぞく。patch_v8.py のあとに流す（何度流してもよい）
import re
p='/home/claude/career/index.html';s=open(p,encoding='utf-8').read()
def up(olds,new):
    global s
    if new in s:return
    for o in olds:
        if s.count(o)==1:s=s.replace(o,new);return
    raise AssertionError(new[:90])
# 練習：テーマがあれば、伸びる能力の比重をそれに替える
up(["function doPractice(q){const I=dayInfo(today()),M=MENU[I.menu],s=SC(),e=effHp(),k=pracF()*e*(q==null?1:1+q*.25),cost=22*s.strict*M.cost,up=[];\n for(const a in M.ab)if(gr(a,.14*M.ab[a]*k)>.004)up.push(AB[a]);",
    "function doPractice(q,w){const I=dayInfo(today()),M=MENU[I.menu],s=SC(),e=effHp(),k=pracF()*e*(q==null?1:1+q*.25),cost=22*s.strict*M.cost,up=[],W=w||M.ab;\n for(const a in W)if(gr(a,.14*W[a]*k)>.004)up.push(AB[a]);"],
   "function doPractice(q,w,lab){const I=dayInfo(today()),M=MENU[I.menu],s=SC(),e=effHp(),k=pracF()*e*(q==null?1:1+q*.25),cost=22*s.strict*M.cost,up=[],W=w||M.ab;\n for(const a in W)if(gr(a,.14*W[a]*k)>.004)up.push(AB[a]);")
up(["(q!=null?`（ミニゲーム ${q>.75?'◎ 効果アップ大':q>.4?'○ 効果アップ':'△'}）`:''),'good');",
    "(q!=null?`（${w?'ブルペン':'ミニゲーム'} ${q>.75?'◎ 効果アップ大':q>.4?'○ 効果アップ':'△'}）`:''),'good');"],
   "(q!=null?`（${lab||'自分で練習'} ${q>.75?'◎ 効果アップ大':q>.4?'○ 効果アップ':'△'}）`:''),'good');")
BLOCK=r'''/* ===== 練習を自分でやる（3D）：メニューごとに、3Dのどの練習（match.html#career の mode）をするかと、テーマ（伸びる能力の比重。合計はもとのメニューと同じ）を決める。
   practice3D(mn) → {q 出来 0〜1（null はおまかせ）, w 比重（null はもとのまま）, lab 表示の名前}。記録は S.bp（投げ込み：n 回数, top 自己最速 km/h, best 最高点）と S.dr（ほかの練習：種類ごとに n・best、フリー打撃は far 最長・hr、盗塁は time 最速） ===== */
const BPTH=[['ctl','コースを突く','制球が伸びやすい',{ctl:1.3,brk:.5,vel:.3}],['brk','変化球を磨く','変化球が伸びやすい',{ctl:.8,brk:1,vel:.3}],['vel','真っすぐで押す','球速が伸びやすい',{ctl:.8,brk:.5,vel:.8}]];
const DRILLS={cage:{n:'フリー打撃',img:'cage',body:'ケージで10球。画面をなぞってカーソルを球に合わせ、「打つ」で振る。当たりがよいほど練習の効果が上がる。',th:[['con','センター返し','ミートが伸びやすい',{con:1.25,pow:.45}],['pow','長打を狙う','パワーが伸びやすい',{con:.7,pow:1}],['eye','実戦形式','変化球とボール球が混ざる',{con:1,pow:.5,men:.2}]]},
 knock:{n:'ノック',img:'rebound',body:'自分の守備位置で8球。白い輪がボタンの縁に重なる瞬間に押す：打つ瞬間に「構える」、球が届く瞬間に「捕る」、球を離す瞬間に「投げる」。'},
 steal:{n:'盗塁',img:'cones',body:'一塁から3本。投手が動いたら「左」か「右」でスタート、左右を交互に速く押して走り、最後に「滑る」を輪に合わせて押す。'},
 pace:{n:'ペース走',img:'watch',body:'外野を2本。「左」「右」を交互に押して、印を緑の帯の中に保つ（速すぎるとバテる）。最後はラストスパート。'}};
const PRLAB=mn=>({pit:'ブルペンで投げる（3D）',bat:'ケージで打つ（3D）',fld:'ノックを受ける（3D）',run:'盗塁を練習する（3D）',wrun:'自分で走る（3D）',wgt:'自分で上げる（スクワット）'})[mn]||'自分で練習する（3D）';
const drScene=(mode,o)=>{const a=effAb(),h=handOf(S.hand);return Object.assign({mode,ab:Object.assign(abFor3D(),{fld:a.fld,arm:a.arm,sta:a.sta}),form:S.form||{},hand:{ph:h.ph,bat:h.bat||1},ars:arsList(S.ars),park:'school',pos:S.pos,lv:clamp(Math.round(ovr()-8),25,62),vmax:vmax3D(),cnd:cnd3D()},o)};
async function bullpen(o){o=o||{};const hasB=arsList(S.ars).some(a=>a.i>0),L=BPTH.filter(t=>t[0]!=='brk'||hasB),n=o.n||10;
 const i=await dlg({img:'target',title:o.title||'きょうの投げ込み',body:`<p>ブルペンで${n}球。捕手の要求へ、リリースを合わせて投げる。</p><p class="sub">「投げる」のあと、白い輪がボタンに重なる瞬間にもう一度押す。合うほど球が走り、的に集まる。出来がよいほど練習の効果が上がる。</p>`,btns:L.map(t=>`${t[1]}<small>${o.keepW?'':t[2]}</small>`).concat(['やめておく（おまかせで練習）']),note:false});
 if(i>=L.length)return{q:null};
 const t=L[i],r=await play3D(drScene('bp',{theme:t[0],n,label:'投げ込み'}));
 if(!r||r.mode!=='bp')return{q:null};
 const B=S.bp=S.bp||{n:0,top:0,best:0},vm=Math.round(vmax3D());if(B.top>vm)B.top=vm;   // 前の仕組み（完璧なリリースで最高球速を超えた）の記録は、いまの最高球速までに直す
 const b0=B.top;B.n++;B.best=Math.max(B.best,r.sc||0);
 if(r.top>b0){B.top=r.top;if(b0)msg(`<b>自己最速を更新：${r.top}km/h</b>（これまで ${b0}km/h）`,'big');const m=[160,155,150,145,140,135,130].find(m=>r.top>=m&&b0<m);if(m&&(b0||m>=140))memo('kmh'+m,`${m}km/hに届いた`,`ブルペンのスピードガンが ${r.top}km/h を出した。`)}
 return{q:r.q,w:o.keepW?null:t[3],lab:'ブルペン',r}}
function drRecord(kind,r){const D=S.dr=S.dr||{},d=D[kind]=D[kind]||{n:0,best:0};d.n++;d.best=Math.max(d.best,Math.round((r.sc||0)/Math.max(1,r.n||1)));
 if(kind==='cage'){if(r.hr&&!d.hr)memo('cagehr','初めての柵越え','フリー打撃で、打球がフェンスを越えた。');d.hr=(d.hr||0)+(r.hr||0);if((r.far||0)>(d.far||0)){if(d.far&&r.far>=95)msg(`<b>飛距離の自己最長：${r.far}m</b>（これまで ${d.far}m）`,'big');d.far=r.far}}
 if(kind==='steal'&&r.best&&(!d.time||r.best<d.time)){if(d.time)msg(`<b>盗塁の自己最速：${r.best.toFixed(2)}秒</b>（これまで ${d.time.toFixed(2)}秒）`,'big');d.time=r.best}}
// o：n 本数、title 見出し、keepW テーマで比重を替えない、go 説明を出さずに始める
async function drill3D(kind,o){o=o||{};const d=DRILLS[kind],th=o.keepW?null:d.th;
 if(!o.go||th){const btns=(th?th.map(t=>`${t[1]}<small>${t[2]}</small>`):['始める']).concat(['やめておく（おまかせで練習）']),i=await dlg({img:d.img,title:o.title||d.n,body:`<p>${d.body}</p><p class="sub">出来がよいほど練習の効果が上がる。途中でやめるときは右上の ≡ から。</p>`,btns,note:false});
  if(i>=btns.length-1)return{q:null};o=Object.assign({},o,{t:th?th[i]:null})}
 const t=o.t||null,r=await play3D(drScene(kind,Object.assign({label:d.n},t?{theme:t[0]}:{},o.n?{n:o.n}:{})));
 if(!r||r.mode!==kind)return{q:null};drRecord(kind,r);return{q:r.q,w:t?t[3]:null,lab:d.n,r}}
async function practice3D(mn){const P=isP();
 if(mn==='pit')return bullpen();
 if(mn==='bat')return drill3D('cage');
 if(mn==='fld')return drill3D('knock');
 if(mn==='run')return drill3D('steal');
 if(mn==='wrun')return drill3D('pace');
 if(mn==='wgt'){const q=await liftGame();return{q,lab:'スクワット'}}
 if(mn==='adj')return P?bullpen({n:5,keepW:1,title:'大会前の調整（投げ込み5球）'}):drill3D('cage',{n:5,keepW:1,title:'大会前の調整（フリー打撃5球）'});
 // 総合練習・合宿：どれを自分でやるかを選ぶ（総合練習は、選んだものが伸びやすい）
 const L=mn==='all'?[['cage','フリー打撃','ミートが伸びやすい',{con:.8,fld:.35,spd:.3,arm:.25}],['knock','ノック','守備が伸びやすい',{con:.35,fld:.8,spd:.25,arm:.3}],['steal','盗塁','走力が伸びやすい',{con:.35,fld:.35,spd:.7,arm:.3}]]
  :[[P?'bp':'cage',P?'投げ込み':'フリー打撃',''],['knock','ノック',''],['steal','盗塁','']];
 const i=await dlg({img:MENU[mn].img,title:MENU[mn].n,body:'<p>きょうは、どの練習を自分でやる？ 出来がよいほど練習の効果が上がる。</p>',btns:L.map(t=>t[1]+`<small>${t[2]}</small>`).concat(['やめておく（おまかせで練習）']),note:false});
 if(i>=L.length)return{q:null};const t=L[i],b=t[0]==='bp'?await bullpen({keepW:1}):await drill3D(t[0],{keepW:1,go:1});return{q:b.q,w:b.q==null?null:t[3]||null,lab:b.lab}}
/* 筋力トレーニング：スクワット3セット×5回。セットごとに重さを選ぶ（重いほど点が高いが、深さを合わせる幅が狭い）。
   ボタンを押している間しゃがみ、緑の帯の中で離すと立ち上がる。浅いと点が低く、深すぎるとつぶれてそのセットは終わる。回とセットを重ねるほど速く沈む。
   点＝回ごとの出来（0〜1）×重さの倍率（軽め .7／ふつう 1／重め 1.3）の合計 ÷ 13.5 を 0〜1 に切る。おまかせは null */
function liftGame(){return new Promise(res=>{const el=$('#ovl');el.className='on';el.onclick=null;
 const W=[['軽め',.36,.7],['ふつう',.26,1],['重め',.18,1.3]],SETS=3,REPS=5;let set=0,rep=0,tot=0,d=0,hold=false,ph='pick',w=W[1],wi=1,last=0,done=false,sp=1,crush=false;
 el.innerHTML=`<div class="mg lift"><h3>筋力トレーニング（スクワット）</h3><p id="mgi"></p><div id="lfw"><svg id="lfs" viewBox="0 0 200 170"><line x1="24" y1="161" x2="176" y2="161" stroke="#9aa5ab" stroke-width="3"/><g id="lfg"></g></svg><div id="lfd"><i id="lfz"></i><b id="lfb"></b></div></div><div id="mgr"></div><div id="lfp" class="chips"></div><button id="mgtap">押している間、しゃがむ</button><button class="ghost" id="mgskip">おまかせにする</button></div>`;
 const iE=$('#mgi'),gE=$('#lfg'),zE=$('#lfz'),bE=$('#lfb'),rE=$('#mgr'),pE=$('#lfp'),tE=$('#mgtap');
 const close=v=>{if(done)return;done=true;el.className='';el.innerHTML='';res(v)};
 function draw(){const u=clamp(d,0,1.2),ax=106,ay=157,hx=94-8*u,hy=82+42*u,L=38,dx=hx-ax,dy=hy-ay,D=Math.min(2*L-.5,Math.hypot(dx,dy)),m=Math.sqrt(Math.max(0,L*L-D*D/4)),kx=ax+dx/2+m*Math.abs(dy)/D,ky=ay+dy/2+m*dx/D*(dy<0?1:-1);
  const a=(5+31*u)*Math.PI/180,sx=hx+Math.sin(a)*47,sy=hy-Math.cos(a)*47,cx=sx+Math.sin(a)*14,cy=sy-Math.cos(a)*14,pr=10+wi*4;
  gE.innerHTML=`<circle cx="${(sx-3).toFixed(1)}" cy="${(sy-3).toFixed(1)}" r="${pr}" fill="none" stroke="#b45309" stroke-width="7"/><path d="M${ax+12} ${ay}L${ax} ${ay}L${kx.toFixed(1)} ${ky.toFixed(1)}L${hx.toFixed(1)} ${hy.toFixed(1)}L${sx.toFixed(1)} ${sy.toFixed(1)}" fill="none" stroke="#1f2937" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M${sx.toFixed(1)} ${sy.toFixed(1)}l9 9l-7 -11" fill="none" stroke="#1f2937" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="9.5" fill="#1f2937"/><circle cx="${(sx-3).toFixed(1)}" cy="${(sy-3).toFixed(1)}" r="3" fill="#78350f"/>`;
  bE.style.top=clamp(d/1.2,0,1)*100+'%'}
 function info(){iE.textContent=ph==='pick'?`${set+1}セット目：重さを選ぶ（重いほど効果が高いが、合わせる幅が狭い）`:`${set+1}セット目・${Math.min(rep+1,REPS)}回目（${w[0]}）：押している間しゃがみ、緑の帯で離す`;tE.disabled=ph==='pick';zE.style.top=(1-w[1]/2)/1.2*100+'%';zE.style.height=w[1]/1.2*100+'%';zE.style.opacity=ph==='pick'?'.35':'1'}
 function pick(){ph='pick';d=0;crush=false;pE.innerHTML=W.map((x,i)=>`<button data-w="${i}">${x[0]}</button>`).join('');info();draw()}
 function mark(sc){rE.innerHTML+=`<span class="${sc>.8?'mg1':sc>.45?'mg2':'mg3'}">${sc>.8?'◎':sc>.45?'○':sc>0?'△':'×'}</span>`}
 function release(){if(!hold)return;hold=false;if(ph!=='rep')return;const z=w[1]/2,e=d-1;let sc;if(d<1-z)sc=.15+.4*Math.pow(d/(1-z),2);else if(e<=z)sc=1-.35*Math.abs(e)/z;else sc=.35;tot+=sc*w[2];mark(sc);rep++;ph='rise'}
 function tick(now){if(done)return;const dt=Math.min(.05,(now-last)/1000);last=now;
  if(ph==='rep'&&hold){d+=sp*dt;if(d>=1.2){d=1.2;hold=false;crush=true;mark(0);rep=REPS;ph='rise';iE.textContent='つぶれた… このセットはここまで'}}
  else if(ph==='rise'){d-=(crush?1.1:2.8)*dt;if(d<=0){d=0;if(rep>=REPS){set++;rE.innerHTML+=' ';if(set>=SETS){ph='end';iE.textContent='トレーニング終了';tE.disabled=true;setTimeout(()=>close(clamp(tot/13.5,0,1)),750)}else pick()}else{ph='rep';sp=(.82+.07*rep+.06*set)*R(.95,1.05);info()}}}
  draw();requestAnimationFrame(tick)}
 pE.onclick=e=>{const b=e.target.closest('[data-w]');if(!b||ph!=='pick')return;wi=+b.dataset.w;w=W[wi];pE.innerHTML='';rep=0;ph='rep';sp=(.82+.06*set)*R(.95,1.05);info()};
 tE.addEventListener('pointerdown',e=>{e.preventDefault();if(ph==='rep'&&!hold&&d<.03){hold=true;try{tE.setPointerCapture(e.pointerId)}catch(x){}}});
 for(const ev of['pointerup','pointercancel'])tE.addEventListener(ev,release);
 $('#mgskip').onclick=()=>close(null);pick();last=performance.now();requestAnimationFrame(tick)})}
'''
a0=min([i for i in (s.find('/* ===== 練習を自分でやる（3D）'),s.find('/* ----- 投げ込み：3Dのブルペンで10球')) if i>=0] or [-1]);a1=s.index('function skipPractice(){')
if a0<0:a0=a1
assert a0<=a1
s=s[:a0]+BLOCK+s[a1:]
up(["prac(v){lock(async()=>{let q=null;if(v==='1')q=await miniGame(MENU[dayInfo(today()).menu].mg,MENU[dayInfo(today()).menu].n);doPractice(q);if(Math.random()<.06)await randomEvent('prac')})},",
    "prac(v){lock(async()=>{const mn=dayInfo(today()).menu;let q=null,w=null;if(v==='1'){if(mn==='pit'&&isP()){const b=await bullpen();q=b.q;w=b.w||null}else q=await miniGame(MENU[mn].mg,MENU[mn].n)}doPractice(q,w);if(Math.random()<.06)await randomEvent('prac')})},"],
   "prac(v){lock(async()=>{let b={q:null};if(v==='1')b=await practice3D(dayInfo(today()).menu);doPractice(b.q,b.w||null,b.lab);if(Math.random()<.06)await randomEvent('prac')})},")
up(["""'<button data-a="prac" data-v="1">練習する（ミニゲーム）</button><button class="ghost" data-a="prac" data-v="0">おまかせで練習</button>""",
    """'<button data-a="prac" data-v="1">'+(I.menu==='pit'&&isP()?'ブルペンで投げる（3D）':'練習する（ミニゲーム）')+'</button><button class="ghost" data-a="prac" data-v="0">おまかせで練習</button>"""],
   """'<button data-a="prac" data-v="1">'+PRLAB(I.menu)+'</button><button class="ghost" data-a="prac" data-v="0">おまかせで練習</button>""")
# 試合の日
s=s.replace('<button class="ghost" data-a="game" data-v="mini">ミニゲームですませる</button>','<button class="ghost" data-a="game" data-v="mini">勝負どころだけ3Dで（3球）</button>')
# 前の棒のミニゲームを取りのぞく
a=s.find('// ミニゲーム：timing＝')
if a>=0:
    b=s.index('const chips=',a);s=s[:a]+s[b:]
s=s.replace('autoRun,ovr,dayInfo,today,miniGame,mkGame','autoRun,ovr,dayInfo,today,mkGame')
# スクワットの見た目
if '#lfs{' not in s:
    a='.mg h3{font-size:18px}';assert s.count(a)==1
    s=s.replace(a,a+'#lfw{display:flex;gap:16px;align-items:center;justify-content:center;margin:10px 0 6px}#lfs{width:200px;height:170px;background:#eef2f3;border-radius:14px}#lfd{position:relative;width:28px;height:160px;background:#e3e8ea;border-radius:9px;overflow:hidden}#lfz{position:absolute;left:0;right:0;background:#34d399}#lfb{position:absolute;left:0;right:0;height:5px;margin-top:-2px;background:#0f172a}.lift .chips{justify-content:center;min-height:38px}.lift #mgtap:disabled{opacity:.4}')
# 確かめ用の出口
if ',practice3D,' not in s:
    for a in (',finish,playGame,bullpen,doPractice,BPTH};',',finish,playGame};'):
        if s.count(a)==1:s=s.replace(a,',finish,playGame,bullpen,doPractice,BPTH,practice3D,drill3D,liftGame,drScene,DRILLS};');break
    else:raise AssertionError('export')
open(p,'w',encoding='utf-8').write(s)
open('/tmp/aptools/career_check.js','w').write(re.search(r'<script>(.*)</script>',s,re.S).group(1))
print('patched v9',len(s))
