/* ----- 3Dの試合とのつなぎ：match.html#career を全画面の枠で開き、cs-ready を待って cs-start（場面：回・表裏・アウト・走者・点・能力・フォーム・球種・相手の強さ）を送る。
   打席は1打席ごと、登板は回の頭から3アウトか交代まで。結果（cs-done）か中止（cs-quit）で戻る。枠は開いたまま次の場面でも使う ----- */
let M3D=null;
function open3D(){const wrap=$('#m3d');if(M3D){wrap.className='on';return}
 M3D={ready:false,cb:null,msg:null};wrap.innerHTML='<iframe src="match.html#career" title="3Dの試合"></iframe><div id="m3dl"><b>3Dの画面を準備中</b><div class="ld"><i></i></div><small>最初の1回だけ、10〜20秒ほどかかります</small><button id="m3dx">読み込みをやめる</button></div>';M3D.fr=wrap.querySelector('iframe');
 setTimeout(()=>{const t=$('#m3dl small');if(!M3D.ready&&t)t.textContent='読み込みに時間がかかっています。始まらないときは、下のボタンでやめられます（試合はおまかせで進みます）。'},35000);
 const done=r=>{const cb=M3D.cb;M3D.cb=M3D.msg=null;wrap.className='';if(cb)cb(r)};
 window.addEventListener('message',e=>{if(!e.data||e.source!==M3D.fr.contentWindow)return;const t=e.data.type;
  if(t==='cs-load'){const b=$('#m3dl .ld i');if(b)b.style.width=Math.round(100*e.data.i/e.data.n)+'%'}
  else if(t==='cs-ready'){M3D.ready=true;$('#m3dl').style.display='none';if(M3D.msg)M3D.fr.contentWindow.postMessage(M3D.msg,'*')}
  else if(t==='cs-done'||t==='cs-quit'){const r=e.data.res||null;if(r&&t==='cs-quit')r.quit=1;setTimeout(()=>done(r),e.data.hold||400)}
  else if(t==='cs-form')done(e.data.form||null)});
 $('#m3dx').onclick=()=>done(null);wrap.className='on'}
const ask3D=msg=>new Promise(res=>{open3D();M3D.cb=res;M3D.msg=msg;if(M3D.ready)M3D.fr.contentWindow.postMessage(msg,'*')});
const play3D=cfg=>ask3D(Object.assign({type:'cs-start'},cfg)),form3D=(kind,form,hand)=>ask3D({type:'cs-form-open',kind,form:form||null,hand:{ph:hand.ph,bat:hand.bat||-1,sw:hand.bat?0:1}});   // 両打ちは左打席から見せる（画面のボタンで右打席に切りかえられる。形は鏡写しで同じ）
const handOf=h=>({ph:(h||'')[0]==='左'?-1:1,bat:(h||'')[2]==='左'?-1:(h||'')[2]==='両'?0:1});   // 「右投左打」など → 投げる腕・打つ側（1 右／−1 左／0 両打ち）
// 打席に入る側（両打ちは相手投手と逆の打席）と、左右の相性：相手投手と逆の打席だと少し打ちやすい（両打ちはいつも逆。練習が両方に分かれるぶん、少し割り引く）
const batSide=G=>handOf(S.hand).bat||(G.oph===-1?1:-1),platoon=G=>(batSide(G)!==G.oph?2.25:-.75)-(handOf(S.hand).bat?0:1),sideN=v=>v<0?'左':'右';
/* ----- 試合 -----
   1試合を実際の形で進める：9イニング（紅白戦は7イニング）、表と裏、3アウト、9人の打順、走者、継投。後攻がリードなら最終回の裏はなく、サヨナラもある。
   公式戦は延長10回からタイブレーク（無死一・二塁）、5回10点差・7回7点差でコールド（甲子園・センバツと決勝はなし）。練習試合・紅白戦は同点なら引き分け。
   投手は指名打者制で打席に立たない。1週間500球の球数制限がある。
   自分の出番：野手＝レギュラーは先発（打順は打力で決まる）、ベンチ入りは代打や途中出場。投手＝エースは先発、ほかは救援。
   監督の評価が高いほど長い回を任され、打たれても我慢してもらえる。スタミナ（投げられる球数）が切れたら交代。
   G＝試合の状態。ui があれば画面に経過を出し、自分の打席・投げる回で「3D／おまかせ」を聞く */
const ST3D=1,SLOT=[3,1,6,8,5,0,-3,-5,-7],HITS=['1B','2B','3B','HR'],OUTN={K:'三振',BB:'四球',GO:'ゴロ',FO:'フライ',DP:'併殺打',SF:'犠牲フライ',E:'エラーで出塁','1B':'ヒット','2B':'二塁打','3B':'三塁打',HR:'ホームラン'};
const ipTxt=ip=>{const w=Math.floor(ip+.01),f=Math.round((ip-w)*3);return w+'回'+(f?f+'/3':'')},coldThr=i=>i>=7?7:i>=5?10:99;
/* 当てやすさ（3D の game.js と同じ式・同じ数字。変えるときは両方）：ねらいとタイミングが合ったスイングが、ボールに当たる確率。打者のミートと球速で決まる。
   130km/h でミートD（43.75）33％・S（93.75）90％、150km/h で D 4％・S 40％。 */
const EZ={d:43.75,s:93.75,a:-.675,b:2.839,c:2.536},easeOf=(con,kmh)=>1/(1+Math.exp(-(EZ.a+EZ.b*(con-EZ.d)/(EZ.s-EZ.d)-EZ.c*(kmh-130)/20))),pct=v=>Math.round(clamp(v,.01,.99)*100);
/* 相手の選手の能力（対戦中に見える）。チームの強さ lv（0〜100）から作る。
   打者：ミート・パワー・走力。打順ごとの型（1番 俊足、2番 巧打、3番 巧打と長打、4・5番 長打、下位ほど低い）。ミートは強さ＋8 が中心。
   投手：ストレートの球速＝110＋強さ×0.38（強さ34で約123、50で約129、64で約134、75で約139、86で約143km/h。本格派は＋3）、制球、変化球。型：本格派（速いが粗い）／技巧派（遅いが制球と変化球）／バランス */
const OBT=[[12,-6,10],[13,-5,4],[16,5,0],[10,12,-4],[8,8,-4],[10,0,0],[6,-2,0],[4,-4,0],[1,-8,-2]];   // [ミート, パワー, 走力] の上乗せ。ミートはチームの強さ＋8 が中心（強さ34の相手で D、50で C、64で B、86で S）
function oppBat(lv,i,f){const t=OBT[i],v=(d,k)=>clamp(Math.round(lv+d+RI(-6,6)+(f===k?6:0)),5,99);return{con:v(t[0],'con'),pow:v(t[1],'pow'),spd:v(t[2],'spd')}}
function pitAb(p,f){const w=p.pow,t=f==='vel'?0:f==='ctl'||f==='brk'?1:RI(0,2);p.kmh=clamp(Math.round(110+w*.38+[3,-3,0][t]+RI(-2,2)),100,158);p.ctl=clamp(Math.round(w+[-6,7,0][t]+RI(-5,5)),5,99);p.brk=clamp(Math.round(w+[-3,6,0][t]+RI(-5,5)),5,99);return p}
/* 1打席を1球ずつ計算する（3Dの試合と同じ考え方で、3Dで測った数字に合わせてある）。
   o＝{con ミート, pow パワー, spd 走力, kmh 球速（ふだん投げるストレート）, ctl 投手の制球, brk 変化球, zr0 ストライクの割合の基準, loc コースを突くぶん（km/h。3Dで測った平均：自分が投げるとき 3.5、相手の投手 1.7）, c2 追い込まれてからのミートの上乗せ, hq 安打の割合の上乗せ}
   1球ごと：ストライクかボールか（制球）→ 振るか（追い込まれるまでは見ることが多い）→ 当たるか（当てやすさ）→ ファウルかフェアか → フェアなら、パワーで長打・本塁打の割合が決まる。
   me＝自分の打席：人が3Dで打つときに近づけてある（ストライクは積極的に振る。当たりも少しよい。3Dで、人の入力のずれを模して測った成績よりは少し控えめ） */
function paSim(o){let b=0,s=0;const zr=clamp((o.zr0||.67)+(o.ctl-50)*.003,.45,.8),bq=1.5+(o.brk-50)*.1;
 for(;;){const zone=Math.random()<zr,near=Math.random()<.55,two=s>=2,E=clamp(easeOf(o.con+(two?o.c2||0:0),o.kmh+(o.loc||0)+(Math.random()<.42?bq:0)+Math.random()*7-3.5)*(zone?1:near?.7:.35),.01,.98);
  if(Math.random()>=(o.me?(zone?(two?.95:.75):near?(two?.4:.14):(two?.1:.03)):(zone?(two?.85:.41):near?(two?.45:.17):(two?.14:.03)))){if(zone)s++;else b++}
  else if(Math.random()<E){if(Math.random()<clamp(.43-.29*E,.1,.5)){if(s<2)s++}else return inPlay(o,E)}
  else s++;
  if(s>=3)return'K';if(b>=4)return'BB'}}
// フェアの打球：パワーが高いほど、長打・本塁打の割合が上がる（フェアのうち本塁打：パワーD ほぼ0％、B 約2％、S 約6％。長打：D 12％、S 18％）
function inPlay(o,E){const p=clamp(o.pow,0,100),x=Math.random(),hr=2e-5*Math.max(0,p-35)**2*(.5+.8*E)*(o.me?1.3:1),xb=.07+p*.0012+(o.me?.02:0),hit=clamp(.25+p*.0014+(o.spd-50)*.0012+(o.hq||0)+(o.me?.03:0),.15,.55);
 if(x<hr)return'HR';if(x<xb)return Math.random()<clamp(.1+(o.spd-50)*.004,.03,.3)?'3B':'2B';if(x<hit)return'1B';if(x<hit+.02)return'E';return Math.random()<.54?'GO':'FO'}
// 自分が投げるときの、ふだんのストレートの球速（最高球速から、リリースのぶれ・体調・調子・疲れのぶんを引いたもの）と疲れ fa（0〜1）
const myKmh=pit=>{const cd=cnd3D(),rem=pit&&pit.cap?(pit.cap-pit.np)/pit.cap:1,fa=rem<.25?(.25-Math.max(0,rem))/.25:0;return{fa,kmh:vmax3D()*(1-.06*fa)-5-(1-cd.body)*3-(1-Math.min(1,cd.form))*1.5}};
// 自分の打席（計算）：相手の投手 pit、ミニゲームの出来 q（ミートに±15）
const myPA=(G,pit)=>{const a=effAb();return paSim({me:1,con:a.con+batAdj(G,pit)+(G.q-.5)*30,pow:a.pow,spd:a.spd,kmh:pit.kmh,ctl:pit.ctl,brk:pit.brk,zr0:.6,loc:1.7,c2:has('nb')?8:0,hq:has('sp')?.012+(a.spd-50)*.0014:0})};
const simPA=myPA;   // 確かめ用の出口の名前（前の計算の名前のまま）
// 自分が投げる打席（計算）：打者 L
const myPitPA=(G,pit,slot,L)=>{const a=effAb(),k=myKmh(pit);return paSim({con:L.con-(G.adj+pitAdj(G,pit,slot)),pow:L.pow,spd:L.spd,kmh:k.kmh,ctl:a.ctl+(G.sup.ctl||0)-k.fa*10,brk:a.brk,loc:3.5})};
// 出番の前に見せる、相手の能力
function oppInfo(G,kind){const R=(l,v)=>`${l}<b>${rank(v)}</b>`;
 if(kind==='bat'){const p=G.P[1-G.me],a=effAb();return`<div class="gmo"><p>投手 ${p.n}：ストレート <b>${p.kmh}</b>km/h・${R('制球',p.ctl)}・${R('変化球',p.brk)}</p><p>あなた：${R('ミート',a.con)}・${R('パワー',a.pow)}　当てやすさ <b>${pct(easeOf(a.con+batAdj(G,p),p.kmh))}%</b></p></div>`}
 const pit=G.P[G.me],k=myKmh(pit),T=G.T[G.half],ad=G.adj+pitAdj(G,pit,null);
 return`<div class="gmo">${[0,1,2].map(j=>{const i=(T.i+j)%9,L=G.ln[G.half][i];return`<p>${i+1}番 ${L.n}：${R('ミート',L.con)}・${R('パワー',L.pow)}・${R('走力',L.spd)}　当てやすさ <b>${pct(easeOf(L.con-ad,k.kmh))}%</b></p>`}).join('')}<p class="mu">あなたのストレート 約${Math.round(k.kmh)}km/h（最高 ${Math.round(vmax3D())}km/h）</p></div>`}
// ほかの打者の1打席：打者の強さ b と投手の強さ p（同じものさし）
function paRoll(b,p){const d=clamp((b-p)/100,-.5,.5),u=d>0?d:d*.62,r=Math.random(),pK=clamp(.18-u*.25,.05,.42),pB=clamp(.094+u*.07,.03,.2),pH=clamp(.232+u*.42,.08,.5),pE=.02;   // 弱い側の落ち方はゆるめ（大差になりすぎないように）
 if(r<pK)return'K';if(r<pK+pB)return'BB';if(r<pK+pB+pE)return'E';
 if(r<pK+pB+pE+pH){const x=Math.random(),hr=clamp(.032+u*.1,.004,.12);return x<hr?'HR':x<hr+.03?'3B':x<hr+.2?'2B':'1B'}
 return Math.random()<.54?'GO':'FO'}
// 1打席の結果で走者を進める。返り値：{k（併殺打・犠牲フライに変わることがある）, runs:[かえった走者], outs}
function applyPA(G,k,bat){const B=G.B,o0=G.outs,runs=[],sc=r=>{if(r)runs.push(r)};let outs=0;
 if(k==='K')outs=1;
 else if(k==='BB'){if(B[0]){if(B[1]){sc(B[2]);B[2]=B[1]}B[1]=B[0]}B[0]=bat}
 else if(k==='1B'||k==='E'){sc(B[2]);B[2]=null;if(B[1]){if(Math.random()<(o0===2?.8:.58))sc(B[1]);else B[2]=B[1];B[1]=null}if(B[0]){if(!B[2]&&Math.random()<.28)B[2]=B[0];else B[1]=B[0]}B[0]=bat}
 else if(k==='2B'){sc(B[2]);sc(B[1]);B[2]=B[1]=null;if(B[0]){if(Math.random()<(o0===2?.62:.4))sc(B[0]);else B[2]=B[0]}B[0]=null;B[1]=bat}
 else if(k==='3B'){sc(B[2]);sc(B[1]);sc(B[0]);B[0]=B[1]=null;B[2]=bat}
 else if(k==='HR'){sc(B[2]);sc(B[1]);sc(B[0]);sc(bat);B[0]=B[1]=B[2]=null}
 else if(k==='GO'){
  if(o0<2&&B[0]&&Math.random()<.42){k='DP';outs=2;B[0]=null;if(o0===0){sc(B[2]);B[2]=B[1];B[1]=null}}
  else{outs=1;if(o0<2){if(B[2]&&Math.random()<.5){sc(B[2]);B[2]=null}if(B[1]&&!B[2]&&Math.random()<.55){B[2]=B[1];B[1]=null}if(B[0]&&!B[1]){B[1]=B[0];B[0]=null}}}}
 else if(k==='FO'){outs=1;if(o0<2){if(B[2]&&Math.random()<.55){k='SF';sc(B[2]);B[2]=null}else if(B[1]&&!B[2]&&Math.random()<.22){B[2]=B[1];B[1]=null}}}
 if(o0+outs>=3)runs.length=0;return{k,runs,outs}}
function weekPitch(){S.pw=(S.pw||[]).filter(x=>S.day-x[0]<7);return S.pw.reduce((s,x)=>s+x[1],0)}
// 打順（0＝1番）：打力がチームの中で高いほど中軸、足があれば上位
function myOrder(a,ref){const hit=(a.con+a.pow)/2-ref;return hit>=8?(a.pow>=a.con?3:2):hit>=2?(a.spd>=60?0:4):a.spd>=62&&hit>=-6?1:hit>=-5?5:hit>=-10?6:7}
// 自分が投げるときの、監督の任せ方：cap＝スタミナ（計算での球数にして何球ぶんか。np＝使ったぶん。3Dでは1球で ST3D ぶん減る（いまは 1＝同じ）。実際の球数は G.my.np）、ko＝ここまで失点したら交代、maxInn＝任される回数、big＝1イニングでここまで取られたら交代
function myPit(G,start){const e=S.eval,tr=G.sup?G.sup.ko:0;return{me:true,start,np:0,runs:0,outs:0,inn:0,ir:0,cap:G.my.cap,ko:(start?4+Math.floor(e/25):2+Math.floor(e/30))+tr,maxInn:(start?(e>=80?99:e>=60?7:e>=40?6:5):(e>=70?4:e>=50?3:e>=30?2:1))+tr,big:e>=80?99:4+tr}}
const otherPit=(pow,left,ko)=>pitAb({pow,left,runs:0,np:0,outs:0,koN:ko||5});
function mkGame(I,q){const k=I.k,s=SC(),P=isP(),a=effAb(),tp=teamPow(),reg=S.role==='レギュラー',ben=S.role==='ベンチ入り',e=S.eval;
 const lv=k==='rw'?(reg?tp-4:clamp(rivAvg()-2,20,85)):k==='pg'?clamp(tp+RI(-12,10),25,88):I.t.opp[I.r],myPow=k==='rw'?lv:tp,me=Math.random()<.5?0:1;
 const nmMy=k==='rw'?(reg?'白組':'紅組'):s.name,nmOp=k==='rw'?(reg?'紅組':'白組'):pick(OPPS);
 const G={k,label:I.label,nInn:k==='rw'?7:9,inn:1,half:0,outs:0,B:[null,null,null],sc:[0,0],s0:0,ls:[[],[]],hits:[0,0],me,nm:me?[nmOp,nmMy]:[nmMy,nmOp],lv,myPow,q:q==null?.5:q,adj:q==null?0:(q-.5)*14,
  tb:k==='tour',cold:k==='tour'&&!['koshien','senbatsu'].includes(I.t.id)&&I.r<I.t.days.length-1,T:[null,null],P:[null,null],log:[],autoAll:false,end:false,over:false,wp:null,note:'',
  oph:Math.random()<.25?-1:1,obh:Array.from({length:9},()=>Math.random()<.3?-1:1),
  big:k==='tour'&&(!!I.t.big||I.r>=I.t.days.length-1),park:k!=='tour'?'school':['koshien','senbatsu'].includes(I.t.id)?'koshien':I.t.big||I.r>=I.t.days.length-2?'pref':'local'};G.sup=supBase(G);   // 相手の投手・打者の利き腕（3Dで見た目と打つ側が変わる）
 if(k!=='rw'&&S.rel){const rv=PEOPLE.filter(p=>p.cat==='rival'&&S.rel[p.i]&&pOK(p));if(rv.length&&Math.random()<Math.min(.4,.14*rv.length)){const p=pick(rv);G.rv=p.i;G.nm[1-me]=p.r.split('・')[0]}}   // 出会ったライバルの学校と当たることがある
 G.T[me]={pow:myPow,i:0};G.T[1-me]={pow:lv,i:0};G.P[1-me]=otherPit(lv+2,RI(5,8),6);
 const M=G.my={P,in:false,used:false,start:false,slot:-1,tag:'',enter:0,pUse:0,ph:false,stay:false,cap:0,exit:'',pa:[],ab:0,h:0,hr:0,rbi:0,bb:0,k:0,r:0,outs:0,er:0,ks:0,wb:0,ph2:0,np:0};
 G.P[me]=otherPit(myPow+(k==='rw'?0:3),k==='tour'?RI(5,7):k==='pg'?RI(4,5):RI(3,4));
 if(S.inj)return lineups(G);
 if(P){const cap=M.cap=Math.max(0,Math.min(Math.round((22+S.ab.sta*1.25)*(.62+.38*S.hp/100)*G.sup.cap),500-weekPitch()));
  if(cap>=25&&(k==='rw'?(reg||ben||e>=45):reg)){G.P[me]=myPit(G,true);M.in=M.used=M.start=true;M.tag='先発'}
  else if(cap>=12){M.enter=k==='rw'?1:k==='pg'?(ben?1:Math.random()<.5?8:0):0;M.pUse=k==='tour'&&ben?clamp(.15+e/200,.15,.7):0}}   // 救援：練習試合・紅白戦は先発が降りたら出番（ベンチ外の練習試合は半分の確率で終盤だけ）。公式戦のベンチ入りは評価しだい
 else if(k==='rw'||reg){M.in=M.used=M.start=true;M.slot=myOrder(a,myPow)}
 else{M.enter=k==='pg'?(ben?6:Math.random()<.5?7:0):0;M.ph=k==='tour'&&ben&&Math.random()<clamp(.2+e/140,.2,.85)}   // 控え：練習試合は途中出場、公式戦は代打（評価しだい）
 return lineups(G)}
const gl=(G,ui,t,c)=>{G.log.push([t,c||'']);if(ui)ui.line(t,c)};
const pitPow=(G,pit,slot)=>{if(!pit.me)return pit.pow;const a=effAb(),rem=pit.cap?(pit.cap-pit.np)/pit.cap:0;return(a.vel*1.2+a.ctl+a.brk)/3.2+G.adj+pitAdj(G,pit,slot)-(rem<.25?(.25-Math.max(0,rem))/.25*8:0)};   // 残りが1/4を切ると球威が落ちる
function scoreRuns(G,runs){const bt=G.half,M=G.my,d0=G.sc[G.me]-G.sc[1-G.me];
 for(const r of runs){G.sc[bt]++;if(r.p){r.p.runs++;r.p.ir=(r.p.ir||0)+1;if(r.p.me)M.er++}if(r.me)M.r++}
 if(runs.length){const d1=G.sc[G.me]-G.sc[1-G.me];if(bt===G.me&&d0<=0&&d1>0)G.wp=G.P[G.me];else if(bt!==G.me&&d1<=0)G.wp=null}   // 勝ち投手の権利
 if(bt===1&&G.inn>=G.nInn&&G.sc[1]>G.sc[0]){G.end=true;G.note='サヨナラ'}
 else if(bt===1&&G.cold&&G.sc[1]-G.sc[0]>=coldThr(G.inn)){G.end=true;G.note=G.inn+'回コールド'}}
const nextPit=(G,t,pit)=>{pit.n=(t===G.me?G.mpq:G.opq).shift()||pick(SEI);setPit(G,t,pit);return pit};
function pullMe(G,ui,why){G.my.exit=why;const p=G.P[G.me]=nextPit(G,G.me,otherPit(G.myPow-3,RI(1,2)));gl(G,ui,`投手交代：${esc(S.name)} が降板（${why}）。マウンドには${p.n}`,'me')}
// 自分のチームの守りの前：継投を決める
function mgrPitch(G,ui){const me=G.me,M=G.my;let pit=G.P[me];
 if(pit.me){pit.ir=0;if(pit.inn>=pit.maxInn)return pullMe(G,ui,'任された回を投げ終えた');if(pit.cap-pit.np<8)return pullMe(G,ui,'スタミナ切れ');pit.inn++;return}
 const can=M.P&&!M.used&&!S.inj&&M.cap>=12,force=can&&M.enter&&G.inn>=Math.max(M.enter,G.nInn-1);
 if(pit.left<=0||pit.runs>=pit.koN||force){let use=false;
  if(can){if(M.enter&&G.inn>=M.enter)use=true;else if(M.pUse&&Math.random()<M.pUse+(Math.abs(G.sc[0]-G.sc[1])>=5?.2:0))use=true}
  if(use){pit=G.P[me]=myPit(G,false);pit.inn=1;M.in=M.used=true;M.tag='救援';setPit(G,me,pit);gl(G,ui,`投手交代：${esc(S.name)} がマウンドへ`,'me');return}
  pit=G.P[me]=nextPit(G,me,otherPit(G.myPow-3,RI(1,2)));gl(G,ui,`投手交代：${pit.n}`)}
 pit.left--}
function mgrOpp(G){const o=1-G.me;let pit=G.P[o];if(pit.left<=0||pit.runs>=pit.koN){pit=G.P[o]=nextPit(G,o,otherPit(G.lv-3,RI(1,3),6));G.oph=Math.random()<.25?-1:1;G.opn=1}pit.left--}
const abFor3D=()=>{const a=effAb();return{con:a.con,pow:a.pow,spd:a.spd,vel:a.vel,ctl:a.ctl,brk:a.brk}};
// 3Dの登板に渡す体調と調子（最高球速の出やすさに効く）：body＝体力と体の状態（疲れ・けが）のうち悪いほう、form＝調子。vmax3D＝最高球速（体力で下がる前の能力の球速）
const cnd3D=()=>({body:S.inj?.1:Math.min(S.hp>=70?1:S.hp>=50?.6:S.hp>=30?.3:.1,S.load<35?1:S.load<55?.7:S.load<72?.4:.15),form:[.1,.25,.55,1,1.3][clamp((S.cond|0)+2,0,4)]}),vmax3D=()=>+(108+S.ab.vel*.62).toFixed(1);
const scene0=G=>({inn:G.inn,top:G.half===0,outs:G.outs,bases:G.B.map(x=>x?1:0),score:[G.sc[G.me],G.sc[1-G.me]],lv:Math.round(G.lv),label:G.label,ab:abFor3D(),form:S.form||{},park:G.park,intro:G.s3?0:(G.s3=1),sb:{n:[G.nm[0],G.nm[1]],ls:[G.ls[0].slice(),G.ls[1].slice()],me:G.me}});
const sceneBat=G=>Object.assign(scene0(G),{mode:'bat',ord:G.my.slot+1,lv:Math.round(G.lv-batAdj(G,G.P[1-G.me])),cadj:+batAdj(G,G.P[1-G.me]).toFixed(1),op:(p=>({kmh:p.kmh,ctl:p.ctl,brk:p.brk}))(G.P[1-G.me]),hand:{bat:batSide(G),ph:G.oph},pn:G.P[1-G.me].n,duel:G.P[1-G.me].rv?PEOPLE[G.rv].call:null});
const scenePit=(G,pit)=>Object.assign(scene0(G),{mode:'pit',vmax:vmax3D(),cnd:cnd3D(),lv:Math.round(G.lv-pitAdj(G,pit,null)),cadj:+pitAdj(G,pit,null).toFixed(1),ob:G.ln[1-G.me].map(x=>({n:x.n,con:x.con,pow:x.pow,spd:x.spd})),ctlUp:G.sup.ctl||0,bn:G.ln[1-G.me].map(x=>x.n),rv:G.rvS!=null?{slot:G.rvS,name:PEOPLE[G.rv].call}:null,hand:{ph:handOf(S.hand).ph,obh:G.obh},ars:arsList(S.ars),bat:G.T[G.half].i%9,np0:G.my.np,pleft:Math.floor((pit.cap-pit.np)/ST3D),pmax:Math.round(pit.cap/ST3D),ko:Math.max(1,Math.min(pit.ko-pit.runs,pit.big)),lim:G.half===1&&G.inn>=G.nInn?G.sc[0]-G.sc[1]+1:99});
// 3Dの結果を試合に戻す
function use3Dbat(G,r,bat,pit){G.B=(r.bases||[0,0,0]).map((x,i)=>x?(r.at===i+1?bat:{p:pit}):null);const runs=[];for(let i=0;i<(r.runs||0);i++)runs.push(i===0&&r.at===4?bat:{p:pit});
 let k=r.k;if(k==='GO'&&r.outs>=2)k='DP';else if(k==='FO'&&r.runs>0)k='SF';return{k,runs,outs:r.outs||0}}
function use3Dpit(G,ui,r,pit){const bt=G.half,T=G.T[bt],M=G.my;let i=T.i;
 for(const x of r.log||[]){const L=G.ln[bt][i%9],k=x[0];if(k!=='BB'){L.ab++;if(HITS.includes(k)){L.h++;if(k==='HR')L.hr++}}
  if(i%9===G.rvS&&G.duel){const D=G.duel;D.pa++;if(k==='BB')D.bb++;else if(k==='K')D.k++;else if(HITS.includes(k)){D.h++;if(k==='HR')D.hr++}}
  gl(G,ui,`${i%9+1}番 ${L.n} ${OUTN[k]||k}`+(x[1]?`　<b>${x[1]}点</b>`:''),x[1]?'sc':i%9===G.rvS?'me':'');i++}
 if(G.inn>=6)for(const x of r.log||[])tcPit(G,false,x[0]==='K'||x[0]==='GO'||x[0]==='FO'||x[0]==='DP'||x[0]==='SF');
 T.i+=r.bf||0;G.outs=Math.min(3,r.outs||0);pit.outs+=G.outs;M.outs+=G.outs;pit.np+=(r.np||0)*ST3D;M.np+=r.np||0;M.ks+=r.k||0;M.wb+=r.bb||0;M.ph2+=r.h||0;G.hits[bt]+=r.h||0;
 G.B=(r.bases||[0,0,0]).map(x=>x?{p:pit}:null);const runs=[];for(let j=0;j<(r.runs||0);j++)runs.push({p:pit});scoreRuns(G,runs);
 if(G.outs<3&&!G.end&&r.pulled)pullMe(G,ui,r.pulled==='sta'?'スタミナ切れ':'打ち込まれて交代')}
async function onePA(G,ui){const bt=G.half,T=G.T[bt],my=bt===G.me,pit=G.P[1-bt],slot=T.i%9,M=G.my,o0=G.outs;let res=null,isMe=false;
 if(my&&!M.P&&!S.inj){
  if(!M.in&&!M.used&&M.ph&&G.inn>=6&&slot>=6&&(G.sc[bt]<=G.sc[1-bt]||G.B[1]||G.B[2]||G.inn>=8)){M.in=M.used=true;M.slot=slot;M.tag='代打';M.stay=Math.random()<.5;G.ln[bt][slot]={n:S.name,me:1,ab:0,h:0,hr:0};gl(G,ui,`代打：${esc(S.name)}`,'me')}
  isMe=M.in&&M.slot===slot}
 const bat={p:pit,me:isMe},rp=risp(G),late=G.inn>=7&&G.sc[bt]<G.sc[1-bt],L=G.ln[bt][slot],dv=!isMe&&pit.me&&slot===G.rvS;
 if(dv&&!G.dvS){G.dvS=1;gl(G,ui,`<b>${PEOPLE[G.rv].call}との対決。</b>`,'me')}
 if(isMe){let c='auto';if(ui&&!G.autoAll)c=await ui.turn('bat',G);if(c==='all'){G.autoAll=true;c='auto'}
  if(c==='3d'){const r=await play3D(sceneBat(G));if(r&&r.k)res=use3Dbat(G,r,bat,pit);else G.autoAll=true}
  if(!res)res=applyPA(G,myPA(G,pit),bat)
  const k=res.k;M.pa.push(k);if(k==='BB')M.bb++;else if(k!=='SF'){M.ab++;if(k==='K')M.k++;if(HITS.includes(k)){M.h++;if(k==='HR')M.hr++}}
  if(k!=='DP'&&k!=='E')M.rbi+=res.runs.length;if(M.tag==='代打'&&!M.stay)M.in=false;tcBat(G,k,rp,late);
  if(pit.rv&&G.duel){const D=G.duel;D.pa++;if(k==='BB')D.bb++;else if(k==='K')D.k++;else if(HITS.includes(k)){D.h++;if(k==='HR')D.hr++}}}
 else{let o=pit.me&&L.con!=null?myPitPA(G,pit,slot,L):paRoll(T.pow+SLOT[slot]+(L.rv?4:0),pitPow(G,pit,slot));   // 自分が投げる打席は、打者のミート・パワーと自分の球速で決まる
  if(pit.me){if(o==='BB'&&has('hk')&&Math.random()<.3)o=L.con!=null?myPitPA(G,pit,slot,L):paRoll(T.pow+SLOT[slot],pitPow(G,pit,slot));if((o==='GO'||o==='FO')&&has('ks')&&Math.random()<.12)o='K'}
  res=applyPA(G,o,bat);const k2=res.k;if(k2!=='BB'&&k2!=='SF'){L.ab++;if(HITS.includes(k2)){L.h++;if(k2==='HR')L.hr++}}
  if(pit.me){tcPit(G,rp,res.outs>0);if(dv&&G.duel){const D=G.duel;D.pa++;if(k2==='BB')D.bb++;else if(k2==='K')D.k++;else if(HITS.includes(k2)){D.h++;if(k2==='HR')D.hr++}}}}
 const k=res.k,np=k==='K'?RI(3,7):k==='BB'?RI(4,8):RI(1,5),n=res.runs.length;G.outs=Math.min(3,G.outs+res.outs);pit.np+=np;pit.outs+=G.outs-o0;if(HITS.includes(k))G.hits[bt]++;
 if(pit.me){M.np+=np;M.outs+=G.outs-o0;if(k==='K')M.ks++;else if(k==='BB')M.wb++;else if(HITS.includes(k))M.ph2++}
 scoreRuns(G,res.runs);T.i++;if(isMe&&G.end&&G.note==='サヨナラ'&&res.runs.length)G.sayo=1;
 gl(G,ui,(isMe?`${slot+1}番 <b>${esc(S.name)}</b>`:`${slot+1}番 ${L.n}`)+' '+OUTN[k]+(n?`　<b>${n}点</b>（${G.sc[0]}−${G.sc[1]}）`:''),isMe||dv?'me':n?'sc':'');
 if(pit.me&&G.outs<3&&!G.end){if(pit.np>=pit.cap)pullMe(G,ui,'スタミナ切れ');else if(pit.runs>=pit.ko||pit.ir>=pit.big)pullMe(G,ui,'打ち込まれて交代')}
 if(ui)await ui.tick()}
async function halfInning(G,ui){const bt=G.half,my=bt===G.me,M=G.my;G.outs=0;G.B=[null,null,null];G.s0=G.sc[bt];
 if(G.tb&&G.inn>=10){G.B[1]={};G.B[0]={}}   // タイブレーク：無死一・二塁から（この2人は投手の失点に数えない）
 gl(G,ui,`${G.inn}回${bt?'裏':'表'}　${G.nm[bt]}の攻撃`+(G.tb&&G.inn>=10?'（タイブレーク：無死一・二塁から）':''),'hd');
 if(my){mgrOpp(G);if(G.opn){G.opn=0;gl(G,ui,`相手の投手交代：${G.P[1-G.me].n}（${sideN(G.oph)}投げ・ストレート${G.P[1-G.me].kmh}km/h）`)}}else mgrPitch(G,ui);
 if(!M.P&&!M.in&&!M.used&&!S.inj&&M.enter&&G.inn>=M.enter){M.in=M.used=true;M.slot=RI(6,7);M.tag='途中出場';G.ln[G.me][M.slot]={n:S.name,me:1,ab:0,h:0,hr:0};gl(G,ui,`選手交代：${esc(S.name)} が途中出場（${M.slot+1}番）`,'me')}
 const pit=G.P[1-bt];
 if(!my&&pit.me){let c='auto';if(ui&&!G.autoAll)c=await ui.turn('pit',G);if(c==='all'){G.autoAll=true;c='auto'}
  if(c==='3d'){const r=await play3D(scenePit(G,pit));if(r&&r.mode==='pit'){use3Dpit(G,ui,r,pit);if(r.quit)G.autoAll=true}else G.autoAll=true}}
 while(G.outs<3&&!G.end)await onePA(G,ui);
 G.ls[bt][G.inn-1]=(G.sc[bt]-G.s0)+(G.end&&G.note==='サヨナラ'?'x':'');if(ui)await ui.tick()}
async function runGame(G,ui){const M=G.my,nm=esc(S.name);
 gl(G,ui,`先攻 ${G.nm[0]}　後攻 ${G.nm[1]}（${G.nInn}イニング制）`,'hd');gl(G,ui,`相手の先発は${G.P[1-G.me].n}（${sideN(G.oph)}投げ・ストレート${G.P[1-G.me].kmh}km/h）。${M.P&&M.start?'':`こちらの先発は${G.P[G.me].n}。`}`);if(G.rv!=null)gl(G,ui,`相手には、${PEOPLE[G.rv].n}（${PEOPLE[G.rv].r}）がいる。${G.rvP?'先発のマウンドに上がる。':`${G.rvS+1}番に入っている。`}`,'me');
 if(G.sup.list.length)gl(G,ui,'支え：'+G.sup.list.join('／'),'me');if(S.cond&&!S.inj)gl(G,ui,`今日の調子は${CONDN[S.cond+2]}。`,'me');
 gl(G,ui,S.inj?'けがのため、ベンチから見守る。':M.P?(M.start?`${nm} は先発投手。`:(M.enter||M.pUse)?'ブルペンで出番を待つ。':M.cap<12?'投げられる球数が残っていない。今日は登板なし。':'今日はベンチの外から応援。'):(M.start?`${nm} は${M.slot+1}番で先発出場。`:(M.enter||M.ph)?'ベンチスタート。出番を待つ。':'今日はスタンドから応援。'),'me');
 if(ui)await ui.tick();
 for(;;){
  for(G.half=0;G.half<2&&!G.end;G.half++){
   if(G.half===1&&G.inn>=G.nInn&&G.sc[1]>G.sc[0]){G.ls[1][G.inn-1]='x';break}   // 後攻がリードしていれば最終回の裏はない
   if(G.half===1&&G.cold&&G.sc[1]-G.sc[0]>=coldThr(G.inn)){G.ls[1][G.inn-1]='x';G.end=true;G.note=G.inn+'回コールド';break}
   await halfInning(G,ui)}
  if(G.end)break;
  if(G.cold&&Math.abs(G.sc[0]-G.sc[1])>=coldThr(G.inn)){G.note=G.inn+'回コールド';break}
  if(G.inn>=G.nInn&&G.sc[0]!==G.sc[1]){if(G.inn>G.nInn)G.note='延長'+G.inn+'回';break}
  if(G.inn>=G.nInn&&!G.tb){G.note='引き分け';break}
  if(G.inn>=15){G.lot=Math.random()<.5?0:1;G.note='延長15回・抽選';break}
  G.inn++}
 G.over=true;const d=G.sc[G.me]-G.sc[1-G.me];G.win=d>0?1:d<0?-1:G.lot!=null?(G.lot===G.me?1:-1):0;
 gl(G,ui,`試合終了　${G.nm[0]} ${G.sc[0]} − ${G.sc[1]} ${G.nm[1]}`+(G.note?`（${G.note}）`:''),'hd')}
// イニングスコア
function lsHTML(G){const n=Math.max(G.nInn,G.ls[0].length,G.inn),cell=(t,i)=>{const v=G.ls[t][i];return v!=null?v:(!G.over&&i===G.inn-1&&t===G.half?G.sc[t]-G.s0:'')};
 return`<table class="ls"><tr><th></th>${Array.from({length:n},(_,i)=>`<th>${i+1}</th>`).join('')}<th>計</th><th>安</th></tr>`+[0,1].map(t=>`<tr class="${t===G.me?'my':''}"><th>${G.nm[t]}</th>${Array.from({length:n},(_,i)=>`<td>${cell(t,i)}</td>`).join('')}<td><b>${G.sc[t]}</b></td><td>${G.hits[t]}</td></tr>`).join('')+'</table>'}
// 試合の画面：イニングスコア、いまの場面、経過。自分の出番で止まって聞く
function gameUI(G){const el=$('#gm');let fast=false,wait=null;el.className='on';
 el.innerHTML=`<div class="gmh"><b>${G.label}</b><span id="gmI"></span></div><div id="gmS"></div><div id="gmN"></div><div id="gmLog"></div><div id="gmA"></div>`;const lg=$('#gmLog');
 const stp=p=>Math.max(0,Math.round((1-p.np/Math.max(1,p.cap))*100)),dia=()=>`<svg viewBox="0 0 44 34" width="52" height="40">${[[34,20],[22,8],[10,20]].map(([x,y],i)=>`<rect x="${x-5.5}" y="${y-5.5}" width="11" height="11" transform="rotate(45 ${x} ${y})" fill="${G.B[i]?'#e2ad1c':'#fff'}" stroke="#8793a1" stroke-width="1.4"/>`).join('')}</svg>`;
 const sit=()=>{$('#gmI').textContent=G.over?'試合終了':`${G.inn}回${G.half?'裏':'表'}`;$('#gmS').innerHTML=lsHTML(G);const p=G.P[G.me];
  $('#gmN').innerHTML=G.over?'':`${dia()}<div><small>アウト</small><span class="oc">${[0,1].map(i=>`<i class="${i<G.outs?'on':''}"></i>`).join('')}</span></div><div class="pn">${p&&p.me?`<small>あなたの球数・スタミナ</small><b>${G.my.np}</b>球・残り${stp(p)}%`:G.my.P&&G.my.used?`<small>あなたの球数</small><b>${G.my.np}</b>球（降板）`:''}</div>`};
 const acts=h=>{$('#gmA').innerHTML=h},bar=()=>acts(`<button class="ghost" data-g="fast">${fast?'ふつうの速さに戻す':'早送り'}</button>`);
 el.onclick=e=>{const b=e.target.closest('[data-g]');if(!b)return;const v=b.dataset.g;if(v==='fast'){fast=!fast;bar()}else if(wait){const w=wait;wait=null;w(v)}};bar();sit();
 return{line(t,c){const p=document.createElement('p');if(c)p.className=c;p.innerHTML=t;lg.appendChild(p);lg.scrollTop=lg.scrollHeight},
  tick(){sit();return fast?Promise.resolve():new Promise(r=>setTimeout(r,340))},
  turn(kind){sit();const o=['ノーアウト','1アウト','2アウト'][G.outs]||'',on=[0,1,2].filter(i=>G.B[i]).map(i=>'一二三'[i]).join('・'),sc=`${G.nm[0]} ${G.sc[0]}−${G.sc[1]} ${G.nm[1]}`,p=G.P[G.me];
   return new Promise(res=>{wait=v=>{if(v==='all')fast=true;bar();res(v)};
    acts(`<div class="gmt"><b>${kind==='bat'?'あなたの打席':'あなたが投げる回'}</b><small>${G.inn}回${G.half?'裏':'表'}${kind==='bat'?`・${o}・走者${on?on+'塁':'なし'}・相手は${G.P[1-G.me].n}（${sideN(G.oph)}投げ）${handOf(S.hand).bat?'':`・${sideN(batSide(G))}打席に入る`}${G.P[1-G.me].rv?'・<b>対決</b>':''}`:`・球数 ${G.my.np}・スタミナ 残り${stp(p)}%`}　${sc}</small></div>${oppInfo(G,kind)}<button data-g="3d">3Dで${kind==='bat'?'打つ':'投げる'}</button><div class="gm2"><button class="ghost" data-g="auto">${kind==='bat'?'この打席':'この回'}はおまかせ</button><button class="ghost" data-g="all">最後までおまかせ</button></div>`)})},
  finish(){sit();return new Promise(res=>{wait=()=>{el.className='';el.innerHTML='';el.onclick=null;res()};acts('<button data-g="end">結果を見る</button>')})}}}
// 試合の日。how：'3d'＝試合の画面で進め、自分の出番は3D／'mini'＝3Dで3球だけ（投手は投げ込み、野手はフリー打撃）やって、その出来を反映して計算／それ以外＝計算
async function playGame(how){const I=dayInfo(today()),k=I.k,s=SC(),P=isP(),st=S.st[k==='tour'?'o':'p'],mul=k==='rw'?1:k==='pg'?1.2:1.6,G=mkGame(I),M=G.my;
 if(!AUTO&&how==='mini'&&(M.start||M.enter||M.pUse||M.ph)){const r=await play3D(drScene(P?'bp':'cage',{n:3,theme:P?'ctl':'con',label:P?'勝負どころの3球':'勝負の3スイング'}));G.q=r&&r.q!=null?r.q:.5;G.adj=(G.q-.5)*14}
 const ui=!AUTO&&how==='3d'?gameUI(G):null;await runGame(G,ui);if(ui)await ui.finish();
 const tr=G.sc[G.me],orr=G.sc[1-G.me],win=G.win>0,draw=G.win===0,played=M.used;let line='',dEv=0,dF=0,won=0;
 if(played){st.g++;
  if(P){const ip=M.outs/3,full=M.start&&!M.exit;st.ip=Math.round((st.ip+ip)*3)/3;st.er+=M.er;st.k+=M.ks;S.pw=(S.pw||[]).concat([[S.day,M.np]]);
   dEv=(ip-M.er)*.5-M.er*.5+M.ks*.12;dF=(ip*.5-M.er*.8+M.ks*.1)*.13;gr('ctl',.05*ip);gr('men',.04*ip);
   if(win&&G.wp&&G.wp.me&&(!M.start||M.outs>=(G.nInn>=9?15:12))){st.w++;won=1}
   line=`${M.tag} ${ipTxt(ip)} ${M.er}失点 ${M.ks}奪三振 ${M.np}球`+(full?(M.er?'（完投）':'（完封）'):M.exit?`（${M.exit}）`:'')}
  else{const n=M.pa.length;st.ab+=M.ab;st.h+=M.h;st.hr+=M.hr;st.rbi+=M.rbi;dEv=M.h*1.1+M.hr*1.6+M.bb*.4-M.k*.4-(M.ab>1&&M.h===0?.5:0);dF=M.h*.15+M.hr*.5;gr('con',.05*n);gr('men',.04*n);
   line=n?`${M.ab}打数${M.h}安打`+(M.hr?` ${M.hr}本塁打`:'')+(M.rbi?` ${M.rbi}打点`:'')+(M.bb?` ${M.bb}四球`:'')+(M.tag?`（${M.tag}）`:''):'途中出場（打席なし）'}}
 ev(Math.max(-2.5,dEv)*mul*.6);if(k==='tour')S.fame+=Math.max(-1,dF)*s.expo*(I.t.big||1);else if(k==='pg')S.fame+=Math.max(0,dF)*.2;
 S.lastEv=played?dEv:0;traitGame(G,M,I,win);memoGame(G,I,M,win,won);
 hpAdd(-Math.max(2,(P?(played?Math.min(36,8+M.np*.2):6):M.start?16:played?10:6)-G.sup.hp));if(played)S.load=clamp(S.load+(P?3+M.np*.085:5),0,100);
 const com=!played?(S.inj?'けがのためベンチから見守った。':'出番はなかった。声を出してチームを支えた。'):dEv>2.5?'監督「今日はお前の日だったな」':dEv>.6?'監督「いい内容だ。続けろ」':dEv>-.8?'監督は黙ってうなずいた。':'監督「課題がはっきりしたな」';
 let extra='',champ=0,next='';if(k==='tour'){const y=S.ty[I.t.id]||(S.ty[I.t.id]={alive:true,w:0});if(win){y.w++;if(y.w>=I.t.days.length){y.alive=false;y.champ=true;S.fame+=(played?3:1)*(I.t.big||1);S.hist.push(dateStr()+' '+I.t.name+' 優勝');champ=1;memo(null,`${I.t.name} 優勝`,played?'グラウンドの真ん中で、仲間と抱き合った。':'スタンドから、仲間の胴上げを見つめた。');extra=`<p><b>${I.t.name} 優勝！</b></p>`}else{next=roundName(I.t,y.w);extra=`<p>${next}へ進んだ。</p>`}}else{y.alive=false;S.hist.push(dateStr()+' '+I.t.name+' '+roundName(I.t,I.r)+'で敗退');extra=`<p>${I.t.name}は${roundName(I.t,I.r)}で敗退した。</p>`;if(grade()===3&&['summer','koshien'].includes(I.t.id))memo('last','最後の夏が終わった',`${I.t.name}・${roundName(I.t,I.r)}。${G.nm[1-G.me]}に${tr}−${orr}。`)}S.stop=1}
 const rvT=G.rv!=null?rivalAfter(G.rv,G,played):'';if(rvT)msg(rvT,'good');const art=newsAfter(G,I,M,{win,draw,champ,next,rvT,rvW:G.rvW});
 const wl=draw?'引き分け':win?'勝ち':'負け',nt=G.note&&G.note!=='引き分け'?'・'+G.note:'';
 msg(`<b>${I.label}</b> ${G.nm[G.me]} ${tr} − ${orr} ${G.nm[1-G.me]}（${wl}${nt}）`+(line?'／'+line:''),k==='tour'?'big':win?'good':'');if(extra)msg(extra.replace(/<\/?p>/g,''),'big');
 await dlg({title:`${I.label}　${wl}${nt}`,body:`<div class="lsw">${lsHTML(G)}</div><p><b>${esc(S.name)}</b>：${line||'出場なし'}</p>${!P&&M.pa.length?`<p class="pas">打席：${M.pa.map(x=>OUTN[x]).join('・')}</p>`:''}<p>${com}</p>${rvT?`<p>${rvT}</p>`:''}${extra}`,btns:['OK'],note:false});
 if(art){if(AUTO){if(art.s)msg(`<b>${art.p}</b>「${art.h}」`,'big')}else await dlg({img:'notice',title:'新聞',body:newsHTML(art),btns:['閉じる'],note:false})}
 injuryCheck(played?1.2:0);if(k==='rw'||k==='tour')reviewRole();S.step=1}
