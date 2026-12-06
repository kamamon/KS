# 選手づくり（ポイントの割り振り・中学時代の実績・変化球・フォーム）を index.html に入れる。patch_v3.py のあとに流す（何度流してもよい）
import re
p='/home/claude/career/index.html';s=open(p,encoding='utf-8').read()
def rep(x,y,n=1):
    global s
    if s.count(x)==0 and y in s:return
    assert s.count(x)==n,(x[:80],s.count(x));s=s.replace(x,y)
# ---- データと計算
DATA='''/* ----- 選手づくり：ポイントの割り振り -----
   中学時代の実績（JH）で使えるポイントが大きく変わる。実績が低いほどポイントは少ないが、伸びしろ（潜在能力）は大きい。
   能力を1上げるポイントは、今の値が高いほど重い（stepCost）。投手の変化球はストレートだけから始まり、球種ごとに変化量（1〜7）とキレ（0〜5）を上げる。
   変化球は「変化球ポイント（BP）」で数える：能力の「変化球」＝10＋3×BP。入学後は、変化球の能力が練習で3伸びるたびに1BP を好きな球に割り振れる */
const JH=[{id:'zenkoku',n:'全国大会で活躍',d:'全国に名前を知られた選手。入学前から注目され、期待も大きい',pt:300,pot:-3,ev:8,fame:6},{id:'ken',n:'県大会の上位',d:'県内では名の通った選手',pt:235,pot:0,ev:4,fame:2},{id:'chiku',n:'地区大会どまり',d:'チームの主力だったが、目立つ実績はない',pt:175,pot:3,ev:0,fame:0},
 {id:'hikae',n:'控え・無名',d:'公式戦の経験は少ない。そのぶん伸びしろがある',pt:120,pot:6,ev:-3,fame:0},{id:'shoshin',n:'高校から野球を始める',d:'経験はほとんどない。伸びしろは最も大きい',pt:70,pot:9,ev:-6,fame:0}];
const PITS=[['st','ストレート',0],['tw','ツーシーム',1],['ct','カットボール',2],['sl','スライダー',3],['cv','カーブ',4],['fk','フォーク',5],['ch','チェンジアップ',6]];
const stepCost=v=>v<40?1:v<55?2:v<70?3:5,lvBP=n=>n===0?2:n<4?1:2,kBP=n=>n<3?1:2,brkOf=bp=>10+3*bp,bpOf=b=>Math.max(0,Math.floor((b-10)/3+1e-6));
function arsBP(a){let t=0;for(const id in a||{}){const p=a[id];for(let i=0;i<(p.lv||0);i++)t+=lvBP(i);for(let i=0;i<(p.k||0);i++)t+=kBP(i)}return t}
// 変化球を1段階変える。f：'lv'（変化量）か 'k'（キレ。ストレートはノビ）、d：±1、avail：使える変化球ポイント。返り値：変えられたか
function arsStep(a,id,f,d,avail){const p=a[id]||(a[id]={lv:0,k:0});let ok=true;
 if(d>0){if((f==='lv'?(id==='st'||p.lv>=7):(p.k>=5||(id!=='st'&&!p.lv)))||(f==='lv'?lvBP(p.lv):kBP(p.k))>avail)ok=false;else p[f]++}
 else if(!p[f])ok=false;else{p[f]--;if(f==='lv'&&!p.lv)p.k=0}
 if(!p.lv&&!p.k)delete a[id];return ok}
// 変化球ポイント bp を、よくある形で割り振る（前の版の記録や、確かめ用）
function autoArs(bp){const a={},seq='sl.lv sl.lv cv.lv st.k sl.lv cv.lv fk.lv sl.k sl.lv fk.lv cv.lv st.k fk.lv sl.k ch.lv cv.k sl.lv fk.k ch.lv fk.lv st.k sl.lv cv.lv sl.k fk.lv tw.lv ch.lv fk.k sl.lv cv.k'.split(' ');
 for(const x of seq){const[id,f]=x.split('.');arsStep(a,id,f,1,bp-arsBP(a))}return a}
const arsList=a=>PITS.filter(p=>a&&a[p[0]]&&(p[2]===0?a[p[0]].k>0:a[p[0]].lv>0)).map(p=>({i:p[2],lv:a[p[0]].lv||0,k:a[p[0]].k||0}));
const pointKeys=c=>c.pos==='P'?['vel','ctl','sta','men']:['con','pow','spd','arm','fld','sta','men'];
function pointBase(c){const P=c.pos==='P',b={};for(const k in AB)b[k]=P?(['vel','ctl','sta'].includes(k)?22:k==='brk'?10:k==='men'?25:18):(['vel','ctl','brk'].includes(k)?15:k==='men'?25:22);
 b.pow=clamp(Math.round(b.pow+(c.wt-68)*.22),8,60);b.spd=clamp(Math.round(b.spd-(c.wt-68)*.2),8,60);if(P)b.vel=clamp(Math.round(b.vel+(c.ht-175)*.15),8,60);return b}
const jhOf=c=>JH.find(j=>j.id===c.jh)||JH[2],pointTotal=c=>jhOf(c).pt+(c.type==='soku'?25:c.type==='sozai'?-25:0);
function pointUsed(c){const b=pointBase(c);let t=0;for(const k of pointKeys(c))for(let v=b[k];v<b[k]+(c.al[k]||0);v++)t+=stepCost(v);if(c.pos==='P')for(let v=10;v<brkOf(arsBP(c.ars));v++)t+=stepCost(v);return t}
// いまの割り振りから、能力と潜在能力を作る
function syncPoint(c){const P=c.pos==='P',b=pointBase(c),J=jhOf(c),T=TYPES.find(t=>t.id===c.type),ab={},pot={};
 for(const k in AB){ab[k]=k==='brk'&&P?brkOf(arsBP(c.ars)):b[k]+(pointKeys(c).includes(k)?(c.al[k]||0):0);
  const main=P?['vel','ctl','brk','sta'].includes(k):['con','pow','spd','arm','fld'].includes(k);let q=(main?72:k==='men'?78:58)+T.pot+J.pot+Math.max(0,ab[k]-36)*.4;
  if(k==='pow')q+=(c.wt-68)*.25+(c.ht-172)*.15;if(k==='spd')q-=(c.wt-68)*.22;if(k==='vel')q+=(c.ht-175)*.4;if(k==='arm')q+=(c.ht-172)*.15;pot[k]=clamp(Math.round(q),ab[k]+6,99)}
 c.ab=ab;c.pot=pot}
// あと何 BP ぶん変化球を買えるか（ポイントの割り振りのとき）
function pointBPleft(c){let r=pointTotal(c)-pointUsed(c),bp=arsBP(c.ars),n=0;for(;;){if(brkOf(bp+n+1)>80)break;let q=0;for(let x=brkOf(bp+n);x<brkOf(bp+n+1);x++)q+=stepCost(x);if(q>r)break;r-=q;n++}return n}
const LIFTN=['すり足','小さく上げる','高く上げる','ノーステップ'],SWN=['ダウン','レベル','アッパー'],slotN=v=>v>35?'オーバースロー':v>-30?'スリークォーター':v>-80?'サイドスロー':'アンダースロー';
const formTxt=(kind,f)=>!f?'標準のフォーム':kind==='bat'?`足：${LIFTN[f.lift==null?1:f.lift]}／軌道：${SWN[f.sw==null?1:f.sw]}${f.fin?'／振り終わりで上の手を離す':''}${Object.keys(f.st||{}).filter(k=>f.st[k]).length?'／構えを調整':''}`:`${slotN(f.slot||0)}／${f.start==='wind'?'ワインドアップ':f.start==='nowind'?'ノーワインドアップ':'セットポジション'}${f.lift?`／足を${f.lift>0?'高く':'低く'}上げる`:''}${f.twist?'／体をひねる':''}${f.stride?`／踏み出し${f.stride>0?'広め':'狭め'}`:''}${f.glove?`／グラブ${f.glove>0?'高め':'低め'}`:''}${f.tb?`／テイクバック${f.tb>0?'大きめ':'小さめ'}`:''}${f.pause?'／足を止める':''}${f.tempo?`／${f.tempo>0?'ゆったり':'速い'}始動`:''}`;
'''
if 'const JH=[' not in s:rep("const SCH=[\n",DATA+"const SCH=[\n")
# ---- 画面の部品
UI='''const pips=(n,m,c)=>`<i class="pips ${c||''}">${Array.from({length:m},(_,i)=>`<u class="${i<n?'on':''}"></u>`).join('')}</i>`;
// 変化球の表。mode：'make'＝選手づくり（増減できる）／'grow'＝入学後（余っている変化球ポイントで上げるだけ）
function arsCard(a,mode,avail,note){const row=(id,n,f,lab,max)=>{const p=a[id]||{lv:0,k:0},v=p[f]||0,dis=f==='k'&&id!=='st'&&!p.lv,c=f==='lv'?lvBP(v):kBP(v),can=!dis&&v<max&&c<=avail;
  return `<div class="arr${dis?' off':''}"><span>${lab}</span>${pips(v,max,f)}${mode==='make'?`<button class="mini" data-a="ars" data-k="${id}" data-v="${f}-" ${v?'':'disabled'}>−</button>`:''}<button class="mini" data-a="ars" data-k="${id}" data-v="${f}+" ${can?'':'disabled'}>＋</button></div>`};
 return `<div class="card"><h4>変化球<small>${note}</small></h4>${PITS.map(([id,n])=>{const p=a[id]||{lv:0,k:0};return `<div class="ar${id!=='st'&&!p.lv?' no':''}"><b>${n}${id!=='st'&&!p.lv?'<small>まだ投げられない</small>':''}</b>${id==='st'?row(id,n,'k','ノビ',5):row(id,n,'lv','変化量',7)+row(id,n,'k','キレ',5)}</div>`}).join('')}<p class="sub" style="margin:8px 0 0">変化量＝曲がりの大きさ。キレ・ノビ＝回転数が上がり、球が速く鋭くなる。</p></div>`}
const formCard=(T,P)=>`<div class="card"><h4>フォーム<small>3Dの画面で、動きを見ながら決める</small></h4><p style="font-size:13.5px;margin:0 0 4px">${formTxt(P?'pit':'bat',(T.form||{})[P?'pit':'bat'])}</p><button class="ghost" data-a="form" data-v="${P?'pit':'bat'}">${P?'投球':'打撃'}フォームを決める</button></div>`;
'''
if 'function arsCard' not in s:rep("/* ----- 画面 ----- */\n","/* ----- 画面 ----- */\n"+UI)
# ---- 選手づくりの画面
a=s.index('function vCreate(){');b=s.index('function vSchool(){')
VC='''function vCreate(){const P=C.pos==='P',pt=C.mode==='point';if(pt)syncPoint(C);const keys=P?KEYS_P:KEYS_F,tot=pt?pointTotal(C):0,left=pt?tot-pointUsed(C):0,b=pt?pointBase(C):null;
 const prow=k=>{const v=C.ab[k],c=stepCost(v);return `<div class="pa">${abRow(k,v,C.pot[k])}<div class="pb"><button class="mini" data-a="pt" data-k="${k}" data-v="-5" ${v>b[k]?'':'disabled'}>−5</button><button class="mini" data-a="pt" data-k="${k}" data-v="-1" ${v>b[k]?'':'disabled'}>−1</button><span>${v>=80?'上限':'次の1は '+c+'pt'}</span><button class="mini" data-a="pt" data-k="${k}" data-v="1" ${v<80&&c<=left?'':'disabled'}>＋1</button><button class="mini" data-a="pt" data-k="${k}" data-v="5" ${v<80&&c<=left?'':'disabled'}>＋5</button></div></div>`};
 return `<section class="pad"><h2>選手をつくる</h2><p class="sub">中学を卒業した時点のあなた</p><label class="f">名前<input id="nm" maxlength="10" value="${esc(C.name)}" placeholder="例：一ノ瀬 翔"></label>
 <div class="f">投打${chips('hand',HANDS,C.hand)}</div><div class="f">ポジション${chips('pos',POS.map(p=>[p[1],p[0]]),C.pos)}</div>
 <div class="f two"><label>身長 <b id="v_ht">${C.ht}</b> cm<input type="range" min="158" max="195" value="${C.ht}" data-c="ht"></label><label>体重 <b id="v_wt">${C.wt}</b> kg<input type="range" min="50" max="100" value="${C.wt}" data-c="wt"></label></div>
 <div class="f">つくり方${chips('mode',[['point','ポイントを割り振る'],['custom','カスタム（自由に決める）']],C.mode)}</div>
 ${pt?`<div class="f">中学時代の実績<small class="hint">実績が高いほどポイントが多く、低いほど伸びしろが大きい</small>${JH.map(j=>`<button class="opt ${C.jh===j.id?'on':''}" data-a="set" data-k="jh" data-v="${j.id}"><b>${j.n}<em>${j.pt}pt</em></b><span>${j.d}</span></button>`).join('')}</div>`:''}
 <div class="f">成長のしかた${chips('type',TYPES.map(t=>[t.id,t.id==='soku'?'早熟':t.id==='bal'?'普通':'晩成']),C.type)}${pt?'<small class="hint">早熟：＋25pt・1年目に伸びやすい・伸びしろ小／晩成：−25pt・3年目に伸びやすい・伸びしろ大</small>':''}</div>
 ${pt?`<div class="ptbar ${left<0?'neg':''}"><span>残りポイント</span><b>${left}</b><small>／${tot}</small><button class="mini" data-a="ptReset">割り振りを戻す</button></div>
 <div class="card"><h4>能力<small>縦線が潜在能力（伸びる上限）</small></h4>${pointKeys(C).map(prow).join('')}</div>${P?arsCard(C.ars,'make',pointBPleft(C),'ストレートだけから始まる。ポイントで覚える'):''}`
 :`<div class="card"><h4>能力と潜在能力<small>スライダーで自由に</small></h4>${keys.map(abEdit).join('')}</div>${P?arsCard(C.ars,'make',bpOf(C.ab.brk)-arsBP(C.ars),'「変化球」の能力の分だけ割り振れる（あと '+Math.max(0,bpOf(C.ab.brk)-arsBP(C.ars))+'）'):''}`}
 ${formCard(C,P)}
 <button data-a="toSchool" ${pt&&left<0?'disabled':''}>進路を選ぶ</button><button class="ghost" data-a="title">もどる</button></section>`}
'''
s=s[:a]+VC+s[b:]
# ---- 操作
rep("const ACT={new(){S=null;C={scr:'create',name:'',hand:'右投右打',pos:'SS',ht:172,wt:68,mode:'preset',type:'bal',spec:0};render();scrollTo(0,0)},cont(){try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){S=null}if(!S)return ACT.new();C=null;render()},",
    "const ACT={new(){S=null;C={scr:'create',name:'',hand:'右投右打',pos:'SS',ht:172,wt:68,mode:'point',type:'bal',spec:0,jh:'chiku',al:{},ars:{},form:{}};syncPoint(C);render();scrollTo(0,0)},cont(){try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){S=null}if(!S)return ACT.new();fixS();C=null;render()},")
rep("set(v,el){const k=el.dataset.k;C[k]=k==='spec'?+v:v;if(k==='pos'){C.spec=0;const r=presetAb(C);C.ab=r.ab;C.pot=r.pot}render()},toSchool(){C.name=($('#nm').value||'').trim();C.scr='school';render();scrollTo(0,0)},",
    """set(v,el){const k=el.dataset.k;C[k]=v;if(k==='pos'){C.al={};C.ars={};if(C.mode==='custom'){const r=presetAb(C);C.ab=r.ab;C.pot=r.pot}}render()},
 pt(v,el){const k=el.dataset.k,d=+v,b=pointBase(C);for(let n=Math.abs(d);n>0;n--){const cur=b[k]+(C.al[k]||0);if(d>0){if(cur>=80||stepCost(cur)>pointTotal(C)-pointUsed(C))break;C.al[k]=(C.al[k]||0)+1}else{if(!(C.al[k]>0))break;C.al[k]--}}render()},
 ptReset(){C.al={};C.ars={};render()},
 ars(v,el){const id=el.dataset.k,f=v.slice(0,-1),d=v.endsWith('+')?1:-1;if(C){arsStep(C.ars,id,f,d,C.mode==='point'?pointBPleft(C):bpOf(C.ab.brk)-arsBP(C.ars));render()}else if(S&&d>0&&arsStep(S.ars,id,f,1,bpOf(S.ab.brk)-arsBP(S.ars))){save();render()}},
 form(v){const T=C||S;if(!T||BUSY)return;BUSY=true;if(C)C.name=($('#nm')||{}).value||C.name;form3D(v,(T.form||{})[v],handOf(T.hand)).then(f=>{BUSY=false;if(f){T.form=T.form||{};T.form[v]=f;if(S)save()}render()})},
 toSchool(){C.name=($('#nm').value||'').trim();if(C.mode==='point'){syncPoint(C);if(pointTotal(C)<pointUsed(C))return}C.scr='school';render();scrollTo(0,0)},""")
rep("document.addEventListener('change',e=>{const c=e.target.dataset&&e.target.dataset.c;if(c&&C&&c.indexOf('.')<0)render()});",
    "document.addEventListener('change',e=>{const c=e.target.dataset&&e.target.dataset.c;if(!c||!C)return;if(c==='ab.brk'){while(arsBP(C.ars)>bpOf(C.ab.brk)){const id=Object.keys(C.ars).pop();if(!id)break;const p=C.ars[id];arsStep(C.ars,id,p.k?'k':'lv',-1,0)}render()}else if(c.indexOf('.')<0)render()});")
# ---- 入学時：実績の分の評価・注目度、変化球、フォーム
if 'S.jh=J?J.id:null' not in s:rep(" genRivals(true);reviewRole(true);msg(`${sch.name}の野球部に入部した。"," {const J=c.mode==='point'?jhOf(c):null;S.jh=J?J.id:null;if(J){S.eval=clamp(S.eval+J.ev,5,95);S.fame+=J.fame}S.ars=c.pos==='P'?JSON.parse(JSON.stringify(c.ars||autoArs(bpOf(c.ab.brk)))):null;S.form=JSON.parse(JSON.stringify(c.form||{}))}\n genRivals(true);reviewRole(true);msg(`${sch.name}の野球部に入部した。")
if 'function fixS()' not in s:rep("function newState(c){","// 前の版の記録を今の形に直す\nfunction fixS(){if(!S)return;if(isP()&&!S.ars)S.ars=autoArs(bpOf(S.ab.brk));if(!S.form)S.form={}}\nfunction newState(c){")
# ---- 能力の画面：変化球とフォーム
if '${formCard(S,isP())}' not in s:rep(" <div class=\"card\"><h4>体と立場</h4>"," ${isP()?arsCard(S.ars,'grow',bpOf(S.ab.brk)-arsBP(S.ars),'変化球ポイント あと '+Math.max(0,bpOf(S.ab.brk)-arsBP(S.ars))+'（「変化球」が3伸びるごとに1）'):''}${formCard(S,isP())}\n <div class=\"card\"><h4>体と立場</h4>")
# きょうの画面：変化球ポイントが余っているとき
if '変化球ポイントが ${bpOf(S.ab.brk)-arsBP(S.ars)} 余っている' not in s:rep(" +(S.inj?`<div class=\"inj\">けが："," +(isP()&&bpOf(S.ab.brk)-arsBP(S.ars)>0?`<button class=\"tip\" data-a=\"tab\" data-v=\"status\">変化球ポイントが ${bpOf(S.ab.brk)-arsBP(S.ars)} 余っている。「能力」で割り振ろう ›</button>`:'')\n +(S.inj?`<div class=\"inj\">けが：")
# ---- 見た目
CSS=""".hint{display:block;font-size:12px;color:var(--mut);font-weight:400;margin-top:2px}.opt b em{float:right;font-style:normal;color:var(--teal);font-size:13px}
.ptbar{position:sticky;top:0;z-index:3;background:var(--ink);color:#fff;border-radius:12px;padding:9px 12px;margin-top:12px;display:flex;align-items:baseline;gap:6px}.ptbar b{font-size:24px;font-variant-numeric:tabular-nums}.ptbar.neg b{color:#ff9d8f}.ptbar small{color:#9fb3cf}.ptbar button{margin:0 0 0 auto;background:rgba(255,255,255,.14)}
button.mini{display:inline-block;width:auto;margin:0;padding:6px 11px;font-size:13px;border-radius:9px;min-width:40px}button.mini:disabled,button:disabled{opacity:.35}
.pa{padding:6px 0 8px;border-top:1px solid #eef1f2}.pa:first-of-type{border:0}.pb{display:flex;align-items:center;gap:6px;margin-top:4px}.pb span{flex:1;text-align:center;font-size:12px;color:var(--mut)}
.ar{padding:8px 0;border-top:1px solid #eef1f2}.ar:first-of-type{border:0}.ar>b{display:block;font-size:14.5px}.ar>b small{font-weight:400;color:var(--mut);margin-left:8px;font-size:12px}.ar.no>b{color:#7b8794}
.arr{display:flex;align-items:center;gap:6px;margin-top:5px;font-size:12.5px;color:var(--mut)}.arr>span{width:3.4em}.arr.off{opacity:.4}.pips{flex:1;display:flex;gap:3px}.pips u{flex:1;max-width:22px;height:9px;border-radius:3px;background:#dde3e6}.pips.lv u.on{background:var(--teal)}.pips.k u.on{background:var(--gold)}
button.tip{background:#eaf5f3;color:#1f6f66;border:1px solid #bfe1dc;font-size:13.5px;text-align:left;margin:10px 16px 0;width:calc(100% - 32px)}
"""
if '.ptbar{' not in s:rep("#gm{position:fixed;inset:0;",CSS+"#gm{position:fixed;inset:0;")
# 確かめ用
if 'applyPA,autoArs' not in s:rep("mkGame,runGame,paRoll,applyPA};","mkGame,runGame,paRoll,applyPA,autoArs,arsBP,bpOf,get C(){return C}};")
open(p,'w',encoding='utf-8').write(s)
open('/tmp/aptools/career_check.js','w').write(re.search(r'<script>(.*)</script>',s,re.S).group(1))
print('patched v4',len(s))
