/* =====================================================================
   練習（育成モードの通常練習を、3Dの中で）：場面の mode が
     cage  フリー打撃（打撃練習）     knock ノック（守備練習）
     steal 盗塁（走塁・ダッシュ）     pace  ペース走（冬のランメニュー）
   CS.dr＝{kind,title,n 本数,i,sc 点の合計,log,th テーマ,tap タイミング押し,btn ボタンの字,cam カメラ,ball 球の位置,frame 毎フレーム,press 押したとき,hideF 野手を出さない,q0 q1 点→効果の直し方}
   終わると結果のカードを出し、cs-done で {mode, q（0〜1。練習の効果になる）, sc, n, th, …} を返す。途中でやめると cs-quit（res なし）。
   タイミング押し（tapSet）は投球のリリースと同じ輪・同じ幅（relQ）：ずれ 0.03秒まで完璧、0.07秒までナイス、0.12秒までふつう。
   ===================================================================== */
const DRN={cage:'フリー打撃',knock:'ノック',steal:'盗塁',pace:'ペース走'},DRU={cage:'球',knock:'球',steal:'本',pace:'本'};
const QCOL=q=>q>=1?'#ffd34d':q>=.4?'#6ee7b7':q>-.2?'#fff':'#fca5a5',QS=q=>clamp((q+.6)/1.6,0,1),rnd=(a,b)=>a+Math.random()*(b-a),pickR=a=>a[Math.random()*a.length|0];
// タイミング押し：時刻 T に合わせて押す。cb(q, e)。0.45秒より前の押しは数えない。w＝幅の倍率
function tapSet(T,label,cb,w){CS.dr.tap={T,label,q:null,e:null,w:w||1,cb}}
function tapDo(g){const X=CS.dr.tap;if(!X||X.q!=null)return false;const e=g==null?null:g-X.T;if(e!=null&&e<-.45)return false;
 X.e=e;X.q=e==null?-.6:relQ(e,X.w);X.tFix=gt;relLabel(e==null?'押せず':X.q>=1?'完璧！':X.q>=.4?'ナイス':X.q>-.2?(e<0?'少し早い':'少し遅い'):e<0?'早すぎ':'遅すぎ',QCOL(X.q));X.cb(X.q,e);return true}
function drPress(g){const D=CS&&CS.dr;if(!D||D.done)return;if(D.press)D.press(g);else tapDo(g)}
function drFrame(dt){const D=CS.dr,X=D.tap;if(D.done)return;if(X&&X.q==null&&gt>X.T+.15)tapDo(null);if(D.frame)D.frame(dt)}
function drNew(kind,c){const D={kind,title:c.label||DRN[kind],unit:DRU[kind],n:clamp(c.n|0||{cage:10,knock:8,steal:3,pace:1}[kind],1,30),i:0,sc:0,log:[],th:c.theme||'',tap:null,btn:'',q0:35,q1:50,res:{},c};
 ({cage:cageNew,knock:knockNew,steal:stealNew,pace:paceNew})[kind](D,c);return D}
function drStart(){const D=CS.dr;csHud();drHud();({cage:cageStart,knock:knockStart,steal:stealStart,pace:paceStart})[D.kind](D)}
function drClean(D){FORCEP=null;if(PMODEL)PMODEL.visible=true;model.visible=true;const e=g$('ctlRun');if(e)e.classList.remove('on');G$.classList.remove('run');if(D.R){D.R.rig.show(false);D.R.busy=false;D.R.fn=null}PLAY=null;applySetP()}
const drWho=()=>{const D=CS.dr;return`${D.title} ${Math.min(Math.max(D.i,1),D.n)}／${D.n}${D.unit}`+(D.who?'　'+D.who:'')};
function drHud(){const D=CS.dr,e=g$('bpS');if(e)e.innerHTML=`<i>${D.sub||D.title}</i><br><b>${D.sc}</b> 点`+(D.hud?'　'+D.hud:'')}
function drAdd(pts,row){const D=CS.dr;pts=clamp(Math.round(pts),0,100);D.sc+=pts;D.log.push([pts].concat(row||[]));drHud();return pts}
const drQ=D=>clamp((D.sc/Math.max(1,D.log.length)-D.q0)/D.q1,0,1),drRes=D=>Object.assign({mode:D.kind,q:+drQ(D).toFixed(3),sc:D.sc,n:D.log.length,th:D.th},D.res||{});
function drFinish(rows,voice){const D=CS.dr,q=drQ(D),avg=Math.round(D.sc/Math.max(1,D.log.length)),c=g$('card');D.done=1;D.tap=null;D.press=null;MODE='title';hud();const e=g$('ctlRun');if(e)e.classList.remove('on');
 c.innerHTML=`<h2>${D.title} 終了</h2><p class="bpR">${q>.75?'◎':q>.4?'○':'△'} ${avg}<small>点（1${D.unit}あたり）</small></p><div class="bpL">${rows.map(r=>`<span>${r[0]}</span><b>${r[1]}</b>`).join('')}</div><p style="font-size:13px;opacity:.9">${voice[q>.75?0:q>.4?1:2]}</p><div class="row"><button class="go" id="bpOk">練習を終える</button></div>`;
 g$('bpOk').onclick=()=>{g$('ovl').classList.remove('on');csDone(false)};g$('ovl').classList.add('on')}
function drMenu(c){const D=CS.dr;c.innerHTML=`<h2>${D.title}</h2><p>${Math.min(D.i,D.n)}／${D.n}${D.unit}　${D.sc}点</p><p style="font-size:13px;opacity:.85">${D.how||''}</p>`+
  (D.kind==='cage'?`<p style="margin:4px 0 0">打撃のやさしさ</p><div class="row" id="asSel">${Object.entries(ASSIST).map(([k,v])=>`<button data-a="${k}" class="${k===AK?'sel':''}">${v.n}</button>`).join('')}</div>`:'')+
  `<div class="row"><button class="go" id="backB">続ける</button><button id="quitB">やめる（練習はおまかせ）</button></div>`;
 if(D.kind==='cage')g$('asSel').onclick=e=>{const b=e.target.closest('[data-a]');if(b){AK=b.dataset.a;saveSet();[...g$('asSel').children].forEach(x=>x.classList.toggle('sel',x===b))}};
 g$('backB').onclick=()=>showMenu(false);g$('quitB').onclick=()=>csDone(true);g$('ovl').classList.add('on')}
function drContact(o){const D=CS.dr;if(D.contact)D.contact(o)}
function drTake(kmh){const D=CS.dr;if(D.take)D.take(kmh)}
let drLater=(ms,fn)=>{const me=CS;setTimeout(()=>{if(CS===me&&!me.dr.done)fn()},ms)};

/* ---------- フリー打撃（cage）：打撃投手の球を n 球。野手は立たない。打球の行方まで見せる。
   1球の点＝当たりの質（打球の速さと角度。最高80）＋テーマの上乗せ（最高20）。ファウル15、空振り0、見逃しのストライク5、ボールの見送り45。
   テーマ th：con センター返し（中堅から左右15度に上乗せ）／pow 長打を狙う（飛距離に上乗せ）／eye 実戦形式（変化球とボール球が混ざる。ボールの見送り55、ボール球を打つと半分） ---------- */
const CGN={con:'センター返し',pow:'長打を狙う',eye:'実戦形式'};
function cageNew(D,c){if(!CGN[D.th])D.th='con';D.sub=CGN[D.th];D.hideF=1;D.q0=30;D.q1=45;D.res={best:0,far:0,hr:0,good:0};
 D.how=D.th==='eye'?'変化球とボール球が混ざる。ストライクだけを打ち、ボールは見送る。':D.th==='pow'?'カーソルを球に合わせて振る。遠くへ飛ばすほど点が高い。':'カーソルを球に合わせて振る。強い当たりを中堅の方向へ返すほど点が高い。';
 D.contact=cageHit;D.take=cageTake}
function cageStart(D){CS.octl=D.th==='eye'?80:92;cageNext();say(`${D.title} ${D.n}球`,D.how,3.2)}
function cageNext(){const D=CS.dr;D.i++;const eye=D.th==='eye',out=eye&&Math.random()<.42;let c,r;
 for(;;){c=Math.random()*5|0;r=Math.random()*5|0;if((c>=1&&c<=3&&r>=1&&r<=3)!==out)break}
 if(D.th==='pow'&&r===3&&Math.random()<.6)r=2;
 FORCEP=[eye?pickR([0,0,0,3,4,5]):0,c,r];D.cur={};MODE='ready';prepPitch();hud()}
function cageAfter(ms){const D=CS.dr;drLater(ms,()=>{if(D.i>=D.n)cageEnd();else cageNext()})}
function cageHit(o){const D=CS.dr,H=PIT.HIT,L=H.fl.land,sp=Math.atan2(L.x-HB.x,L.z-HB.z)/D2R,ev=H.ev,la=H.la,strike=PIT.strike;PIT.done=true;PIT.noCatch=1;PIT.o={k:o.k==='F'?'F':'X'};
 if(o.k==='F'){PIT.ballEnd=PIT.contact+Math.min(H.fl.t,2.5);const p=drAdd(15,['F']);say('ファウル',`${Math.round(ev)}km/h　+${p}点`,1.3);cageAfter(1500);return}
 const e=clamp((ev-80)/70,0,1),a=la>=8&&la<=32?1:la>=0&&la<8||la>32&&la<=42?.55:la<0?.3:.15;let base=55*e*(.5+.5*a)+25*a,b=0,note='';
 if(D.th==='con'){if(Math.abs(sp)<=15){b=20;note='センター返し'}else if(Math.abs(sp)<=27)b=10}
 else if(D.th==='pow'){if(o.k==='HR'){b=20;note='柵越え'}else if(H.dist>=85){b=16;note='大きな当たり'}else if(H.dist>=65)b=8}
 else if(strike)b=20;else{base*=.5;note='ボール球に手を出した'}
 const kind=la<0?'ゴロ':la<8?'低いライナー':la<=25?'ライナー':la<=42?'フライ':'打ち上げた',p=drAdd(base+b,[Math.round(ev),Math.round(la),Math.round(H.dist),Math.round(sp)]);
 D.res.best=Math.max(D.res.best,Math.round(ev));D.res.far=Math.max(D.res.far,Math.round(H.dist));if(o.k==='HR')D.res.hr++;if(p>=70)D.res.good++;
 PIT.ballEnd=PIT.contact+Math.min(H.fl.t+1.3,5.2);
 say(p>=85?'会心の当たり！':o.k==='HR'?'柵越え！':p>=70?'いい当たり':kind,`${Math.round(ev)}km/h・${Math.round(H.dist)}m`+(note?'・'+note:'')+`　+${p}点`,1.9);
 cageAfter(clamp((H.fl.t+1.5)*1000,2200,4300))}
function cageTake(kmh){const D=CS.dr,eye=D.th==='eye',sw=PIT.tap!=null,st=PIT.strike;PIT.done=true;PIT.relax=gt+.2;
 const p=drAdd(sw?0:st?(eye?10:5):(eye?55:45),[sw?'M':st?'S':'B']);if(!sw&&!st&&eye)D.res.good++;
 say(sw?'空振り':st?'見逃し':eye?'よく見た':'ボール',`${PITCH[PIT.pt].n} ${kmh}km/h　+${p}点`,1.3);MODE='result';hud();cageAfter(1500)}
function cageEnd(){const D=CS.dr,R=D.res;drFinish([['いい当たり',R.good+'球'],['いちばん速い打球',R.best?R.best+'km/h':'—'],['いちばん飛んだ打球',R.far?R.far+'m':'—']].concat(R.hr?[['柵越え',R.hr+'本']]:[]),
  ['監督「いい当たりが続いたな。その形を体に覚えさせろ」','監督「悪くない。芯でとらえる球を、あと2、3球ふやせ」','監督「当てにいくな。カーソルを球に合わせて、しっかり振れ」'])}
// 確かめ用：人が打つときのずれ（simUserCS と同じ）で、フリー打撃の点の出方を見る
function simCage(n,o){o=o||{};const sa=o.sa==null?.065:o.sa,st=o.st==null?.032:o.st,se=o.se==null?.05:o.se,A=AS(),pf=CS?CS.pf:1,D=CS.dr,save={PIT,MD:MD.map(x=>JSON.parse(JSON.stringify(x))),sc:D.sc,log:D.log.slice(),res:JSON.stringify(D.res),i:D.i},p0=pitchP0(),T={n:0,sc:0,k:{}};
 const sayS=say,dl=drLater;say=()=>{};drLater=()=>{};try{for(let i=0;i<n;i++){const eye=D.th==='eye',out=eye&&Math.random()<.42;let c,r;for(;;){c=Math.random()*5|0;r=Math.random()*5|0;if((c>=1&&c<=3&&r>=1&&r<=3)!==out)break}
   const pt=eye?pickR([0,0,0,3,4,5]):0,C=ctlAim(COLX[c],ROWY[r],CS.octl,0),P=aimFrom(pt,C.x,C.y,p0),pts=P.sim.pts,p=atT(pts,DT,tAtZ(pts,DT,PF)),strike=isStrike(pts);
   const px=p.x+gauss()*se,py=p.y+gauss()*se,sw=Math.abs(px)<ZX+.02&&py>ZB-.02&&py<ZT+.02;const sc0=D.sc;
   PIT={P,pt,plate:p,strike,tR:0,tA:1,contact:0,tap:sw?0:null,HIT:null};
   if(!sw){D.sc+=clamp(strike?(eye?10:5):(eye?55:45),0,100);T.k[strike?'S':'B']=(T.k[strike?'S':'B']||0)+1}
   else{const a=new V3(p.x+gauss()*sa,p.y+gauss()*sa,PF),d=Math.hypot(p.x-a.x,p.y-a.y);if(d<A.ar){a.x+=(p.x-a.x)*A.ap;a.y+=(p.y-a.y)*A.ap}
    const xc=XC0+KX*(ZB0-ballChar(a).z),tH=tAtZ(pts,DT,BZ+xc);a.y+=atT(pts,DT,tH).y-p.y;
    const uI=tH-(tIm-tLa),e=gauss()*st*A.slow,u=uI+e,uA=Math.abs(e)<.2?u-clamp(e*A.te,-A.tm,A.tm):u,Tb=clamp(tLa+(uA-uLa),0,tLa),H=powHit(gCompute({pitch:P,aim:a,tRel:Tb-uA}),pf);
    if(!H){T.k.M=(T.k.M||0)+1}else{PIT.HIT=H;const q=judge(H);cageHit(q);T.k[q.k]=(T.k[q.k]||0)+1}}
   T.n++;T.sc+=D.sc-sc0}}finally{say=sayS;drLater=dl}
 PIT=save.PIT;MD=save.MD;D.sc=save.sc;D.log=save.log;D.res=JSON.parse(save.res);D.i=save.i;return T}

/* あとの練習（ノック・盗塁・ペース走）は、この下に続く */
/* ---------- ノック（knock）：自分の守備位置（c.pos。投手と捕手は遊撃、外野手は中堅）で、監督の打球を n 球受ける。動きは試合と同じ野手の動き（fbPlay）。
   押すのは3回、どれも輪がボタンの縁に重なる瞬間：①打つ瞬間に「構える」（合うと捕球の幅が広がる）②球がグラブに届く瞬間に「捕る」（大きく外すと、はじく・落とす）③球を離す瞬間に「投げる」（大きく外すと悪送球）
   1球の点＝構え20＋捕球45＋送球35（送球のない球は 構え25＋捕球75）。内野はゴロ7：フライ3、外野はフライ65：前に落ちる打球35（拾って二塁へ返す） ---------- */
const KPOS={'1B':'一塁手','2B':'二塁手','3B':'三塁手','SS':'遊撃手','OF':'中堅手','LF':'左翼手','CF':'中堅手','RF':'右翼手'};
function knockNew(D,c){D.pos=KPOS[c.pos]||'遊撃手';D.fd=FIELD.find(f=>f.n===D.pos);D.inf=!!D.fd.inf;D.sub=D.pos+'でノック';D.res={nice:0,err:0,perfect:0};
 D.how='白い輪がボタンの縁に重なる瞬間に押す。監督が打つ瞬間に「構える」、球が届く瞬間に「捕る」、球を離す瞬間に「投げる」。';
 D.contact=knockHit;D.frame=knockFrame;D.cam=knockCam}
function knockStart(D){D.F=fldOf(D.pos);if(PMODEL)PMODEL.visible=false;MODE='pitch';PIT=null;PLAY=null;fbPrep();hud();say(`${D.title} ${D.n}球`,D.how,3.6);drLater(2600,knockNext)}
function mkHit(ev,la,sp){const v=ev/3.6,hv=v*Math.cos(la*D2R),c=new V3(HB.x,GY+.8,HB.z+.5),vo=new V3(hv*Math.sin(sp*D2R),v*Math.sin(la*D2R),hv*Math.cos(sp*D2R)),w2=new V3(),fl=flyBall(c,vo,w2),L=fl.land.clone().sub(HB);
 return{t:tIm,c,vo,w2,fl,ev,la,dist:Math.hypot(L.x,L.z)}}
// 自分の所へ来る打球を作る：ねらった種類になるまで作り直す（judge が、だれがどう捕るかを決める）
function knockBall(D){const f=D.fd,fly=Math.random()<(D.inf?.3:.65);
 for(let i=0;i<90;i++){const easy=i>60;let H;
  if(D.inf)H=fly?mkHit(rnd(70,88),rnd(40,58),f.th+rnd(-5,5)):mkHit(rnd(96,easy?112:134),rnd(-8,-1),f.th+rnd(-1,1)*(easy?3:8));
  else H=fly?mkHit(rnd(120,140),rnd(25,38),f.th+rnd(-1,1)*(easy?4:12)):mkHit(rnd(128,150),rnd(-2,6),f.th+rnd(-7,7));
  const o=judge(H);
  if(D.inf||fly){if(o.k===(fly?'FO':'GO')&&o.f&&o.f.n===D.pos&&(!fly||o.tc>1.5))return{H,o,fly}}
  else if((o.k==='1B'||o.k==='2B')&&!o.inf){let I=null,Fc=null;for(const F of FLD)if(!F.f.inf){const x=intercept(F,H);if(!I||x.s<I.s){I=x;Fc=F}}if(Fc===D.F)return{H,o,fly:false}}}
 const H=D.inf?mkHit(108,-4,f.th):mkHit(128,31,f.th);return{H,o:judge(H),fly:!D.inf}}
function knockNext(){const D=CS.dr;if(D.i>=D.n){knockEnd();return}D.i++;PLAY=null;PIT=null;fbPrep();D.F.thr=null;D.F.catch=null;MD=K.map(()=>({}));
 const B=knockBall(D),tC=gt+2.1;D.cur=B;D.st={q1:null,q2:null,q3:null,ph:0,tC,end:0};
 PIT={t0:gt+1e6,tR:gt+1e6,tA:1,pt:0,tap:tC-(tIm-tLa),TbTap:tLa,HIT:B.H,contact:null,done:true,noBall:1,user:false,P:{p0:new V3(0,GY+1.5,HB.z+16)}};
 tapSet(tC,'構える',q=>{D.st.q1=q},1.2);hud()}
function knockHit(o){const D=CS.dr,S=D.st,F=D.F,tC=PIT.contact;PLAY={o,t0:tC,moves:[],runs:0,outs:0,tEnd:1e9,msgs:[]};fbPlay(o);PLAY.cam1=null;PLAY.cam2=null;
 if(!F.catch){S.ph=9;drLater(1200,()=>{D.i--;knockNext()});return}   // 自分の所へ来なかった（めったにない）：やり直す
 S.tK=F.catch.tArr;S.thr=F.thr&&F.thr.tF>=S.tK-.05?F.thr:null;S.ph=1}
function knockFrame(){const D=CS.dr,S=D.st;if(!S||!PIT)return;
 if(S.ph===1&&D.tap&&D.tap.q!=null){S.ph=2;tapSet(S.tK,'捕る',knockCatch,S.q1>=.4?1.3:S.q1>-.2?1.1:.9)}}
function knockCatch(q,e){const D=CS.dr,S=D.st,F=D.F,r=F.rig,fly=PIT.o.k==='FO';S.q2=q;
 if(q<=-.6){   // はじく・落とす：球は前へこぼれ、送球はしない
  const p0=ball.visible?ball.position.clone():F.A.p.clone().setY(GY+.4),dir=dirH(p0,HB),t0=gt;PIT.noCatch=1;
  PIT.ballFn=t=>{const s=Math.max(0,t-t0),u=Math.min(1,s/.7);return new V3(p0.x+dir.x*1.7*u,Math.max(GY+RB,p0.y-4.9*s*s+(fly?0:1.6*s)),p0.z+dir.z*1.7*u)};
  F.acts=F.acts.filter(a=>a.t0<=gt);const A=F.A,K0=r.FBK.READY;F.acts.push({t0:gt+.45,pose:()=>r.standPose(A,K0)});
  D.res.err++;knockDone(fly?'落球':'はじいた',e==null?'捕るボタンを押せなかった':e<0?'捕るのが早い':'捕るのが遅い',1500);return}
 if(q>=1)D.res.perfect++;
 if(S.thr){S.ph=3;tapSet(S.thr.tRel,'投げる',knockThrow,1.2)}else knockDone(q>=.4?'ナイスキャッチ！':'捕った',fly?'フライ':'ゴロ',1500)}
function knockThrow(q,e){const D=CS.dr,S=D.st,T=S.thr;S.q3=q;
 if(q<=-.6){const tw=T.tw.clone().add(new V3(rnd(-1,1)*1.3,rnd(1.2,2),rnd(-1,1)*.8)),fn=flyArc(T.p0,tw,T.tRel,T.tArr),old=PIT.ballFn;
  PIT.ballFn=t=>t<T.tRel?old(t):t<T.tArr+.8?fn(t):null;D.res.err++;knockDone('悪送球',e==null?'投げるボタンを押せなかった':e<0?'離すのが早い':'離すのが遅い',Math.max(1500,(T.tArr-gt)*1000+1100));return}
 knockDone(S.q2>=.4&&q>=.4?'ナイスプレー！':'アウト',null,Math.max(1200,(T.tArr-gt)*1000+900))}
const KQN=q=>q>=1?'完璧':q>=.4?'ナイス':q>-.2?'ふつう':'×';
function knockDone(title,why,ms){const D=CS.dr,S=D.st;if(S.end)return;S.end=1;S.ph=8;const a=QS(S.q1==null?-.6:S.q1),b=QS(S.q2),c=S.q3==null?0:QS(S.q3);
 const p=drAdd(S.thr?20*a+45*b+35*c:25*a+75*b,[S.q1,S.q2,S.q3,D.cur.fly?1:0]);if(title==='ナイスプレー！'||title==='ナイスキャッチ！')D.res.nice++;
 const me=CS,tSay=title==='ナイスプレー！'||title==='アウト'?Math.max(0,ms-900):0;
 setTimeout(()=>{if(CS===me)say(title,(why?why+'　':`構え ${KQN(S.q1==null?-.6:S.q1)}・捕球 ${KQN(S.q2)}`+(S.q3!=null?`・送球 ${KQN(S.q3)}`:'')+'　')+`+${p}点`,1.6)},tSay);
 drLater(ms+700,knockNext)}
function knockCam(){const D=CS.dr,F=D.F,S=D.st;if(!F||!F.rig.ready||!F.acts.length)return null;let a=null;for(const x of F.acts)if(gt>=x.t0)a=x;const hp=a&&a.st?a.p.clone().setY(GY+.95):F.rig.hipsWorld(),back=dirH(HB,hp),k=D.inf?1:1.7;
 const rt=new V3(back.z,0,-back.x).multiplyScalar(.75*k*(G$.classList.contains('lh')?-1:1)),p=hp.clone().setY(GY).addScaledVector(back,7.6*k).add(new V3(0,3*k,0)).add(rt),l=HB.clone().setY(GY+1).lerp(hp.clone().setY(GY+1),.4).add(rt);   // 自分の後ろ・少し上から。ボタンに隠れないよう、選手を画面の左（左投げの置き方では右）へ寄せる
 if(ball.visible&&PIT&&PIT.contact!=null)l.lerp(ball.position,.45);
 if(S&&S.thr&&S.q2!=null&&S.q2>-.6&&gt>S.thr.tRel-.25){const tw=S.thr.tw,side=dirH(hp,tw);return{p:hp.clone().setY(GY).addScaledVector(side,-5.5*k).addScaledVector(back,2.5).add(new V3(0,2.6*k,0)),l:tw.clone().lerp(ball.visible?ball.position:tw,.5),f:44}}
 return{p,l,f:D.inf?48:42}}
function knockEnd(){const D=CS.dr,R=D.res;if(PMODEL)PMODEL.visible=true;PIT=null;PLAY=null;fbPrep();
 drFinish([['ナイスプレー',R.nice+'球'],['完璧な捕球',R.perfect+'球'],['エラー',R.err+'個']],['監督「いい動きだ。足が動いている」','監督「捕るまではいい。最後まで丁寧にいけ」','監督「球から目を切るな。輪が重なる瞬間まで待て」'])}
/* ---------- 走る練習の操作：左下「左」・右下「右」を交互に押すと走る（速く交互に押すほど速い）。まん中の「滑る」は盗塁の最後に出る ---------- */
function runUI(){if(g$('ctlRun'))return;const d=document.createElement('div');d.id='ctlRun';d.innerHTML='<div id="runT"></div><div id="runG"><i></i><b></b></div><div id="runP"><u></u></div><button class="bigbtn pe" id="runL">左</button><i id="runSR"></i><button class="bigbtn pe" id="runS">滑る</button><button class="bigbtn pe" id="runR">右</button>';G$.appendChild(d);
 for(const[id,sd]of[['runL','L'],['runR','R'],['runS','S']])g$(id).addEventListener('pointerdown',e=>{e.preventDefault();const D=CS&&CS.dr;if(D&&!D.done&&D.runPress)D.runPress(sd,gtAt(e.timeStamp)-(e.pointerType==='touch'?REL.lat:0))})}
function runOn(D){runUI();G$.classList.add('run');g$('ctlRun').classList.add('on');g$('runS').classList.remove('on');g$('runSR').style.opacity='0';D.taps=[];D.last='';D.cad=0}
// 交互押し：前と違う側だけ数える。cad＝直近0.6秒の1秒あたりの回数（なめらかに追う）
function runTap(D,sd,g){if(sd===D.last)return false;D.last=sd;D.taps.push(g);if(D.taps.length>40)D.taps.shift();return true}
function runCad(D,dt){const n=D.taps.filter(t=>t>gt-.6).length/.6;D.cad+=(n-D.cad)*Math.min(1,dt*7);return D.cad}
function runGauge(lo,hi,max,txt,pr){const g=g$('runG'),z=g.firstChild,m=g.lastChild,D=CS.dr;z.style.left=clamp(lo/max,0,1)*100+'%';z.style.width=clamp((hi-lo)/max,0,1)*100+'%';m.style.left=clamp(D.cad/max,0,1)*100+'%';g$('runT').textContent=txt||'';g$('runP').firstChild.style.width=clamp(pr==null?1:pr,0,1)*100+'%'}

/* ---------- 盗塁（steal）：一塁からリードを取り、投手が動いたらスタート、二塁へ滑り込む。走者の動きは走塁の工房のコマ（リード→右足を開く→交差→スタート→2歩目→走る→足から滑る）。
   ①スタート：投手が動いてから押すまでの速さ（動く前に押すと、けん制でアウト）②走り：左右の交互押しの速さ（1秒に7.5回で最高）③滑り込み：「滑る」の輪が重なる瞬間
   二塁に着くまでの秒数が、投球（投げ終わりまで＋0.45秒）と捕手の送球（2.05秒前後）より早ければセーフ。走力が高いほど走る区間が短い（走力50で2.77秒）
   1本の点＝スタート35＋走り40＋滑り込み25、セーフで＋8 ---------- */
function stealNew(D,c){D.sub='盗塁の練習';D.spd=clamp(+(c.ab&&c.ab.spd)||50,5,99);D.res={safe:0,best:0,rt:0};
 D.how='投手が動いたら「左」か「右」を押してスタート。左右を交互に速く押して走り、二塁の手前で出る「滑る」を、輪が重なる瞬間に押す。';
 D.frame=stealFrame;D.cam=stealCam;D.runPress=stealPress;D.ball=stealBall}
function stealStart(D){runOn(D);D.R=freeRig();D.R.rig.show(true);MODE='pitch';hud();say(`${D.title} ${D.n}本`,D.how,3.8);stealPrep();drLater(2600,stealNext)}
function stealPrep(){const D=CS.dr,r=D.R.rig,A0={p:r.BASE[1].clone().addScaledVector(r.U12,3.66),h:135},KK=r.KEYS;PIT=null;PLAY=null;fbPrep();applySetP();D.A0=A0;
 D.st={ph:-1,s:0,tP0:1e9};D.R.fn=()=>({P:r.standPose(A0,KK.LEAD),look:MOUND.clone().setY(GY+1.4)});g$('runS').classList.remove('on');g$('runSR').style.opacity='0';D.taps=[];D.last='';D.cad=0}
function stealNext(){const D=CS.dr;if(D.i>=D.n){stealEnd();return}D.i++;stealPrep();const r=D.R.rig,KK=r.KEYS,A0=D.A0,A1={p:r.BASE[2].clone(),h:r.headOf(r.U12)},S=D.st;
 S.ph=0;S.tP0=gt+rnd(1.6,3.6);S.TR=2.77*(1.12-D.spd*.0024);S.kSum=0;S.kN=0;S.k=.8;
 S.seq=[{t:0,k:KK.LEAD},{t:.12,k:KK.PIVOT},{t:.27,k:KK.READ},{t:.41,k:KK.START},{t:.53,k:KK.STEP2}];
 S.pl=r.planSlide({t0:.53,tTake:.53+S.TR,A0,K0:KK.STEP2,A1,seq:[{t:0,k:KK.SL_TAKE},{t:.17,k:KK.SL_DOWN,lift:0},{t:.47,k:KK.SL_BASE,lift:0},{t:.73,k:KK.SL_STOP,lift:0},{t:3,k:KK.SL_STOP,lift:0}]});
 S.tThrow=PREL+.45+rnd(1.95,2.15);   // 投手が動いてから、送球が二塁に届くまで
 // 二塁には遊撃手が入る
 const ss=fldOf('遊撃手'),bag=r.BASE[2],Kc=ss.rig.FBK,tA=S.tP0+S.tThrow;fldMove(ss,S.tP0+.7,bag.clone().addScaledVector(dirH(bag,HB),.5),HB,Kc.TARGET,5.5);
 const Ac=ss.A,tw=ss.rig.pocketOf(Ac,Kc.TARGET);ss.acts.push({t0:tA-.45,pose:()=>ss.rig.standPose(Ac,Kc.TARGET),catch:{tw:()=>tw,w:catchW(tA,.4,.6)}});S.tw=tw;S.ss=ss;
 D.R.fn=()=>{const s=S.s;return{P:S.ph<1?r.standPose(A0,KK.LEAD):s<.53?r.seqPose(A0,S.seq,s):r.poseSlide(S.pl,s),look:S.ph<1?MOUND.clone().setY(GY+1.4):r.BASE[2].clone().setY(GY+.4),lean:72}};hud()}
// 球：投手の手 → 捕手 → 二塁へ
function stealBall(t){const D=CS.dr,S=D.st;if(!S||S.ph<0||S.tP0>1e8)return PREADY?palmBallP(new V3()):null;const u=t-S.tP0;if(u<PREL)return PREADY?palmBallP(new V3()):null;
 const m=CAT.mittW();if(!S.p0)S.p0=palmBallP(new V3());if(u<PREL+.45)return S.p0.clone().lerp(m,(u-PREL)/.45);
 const c0=m.clone().add(new V3(0,.55,.3)),fly=Math.max(.8,c0.distanceTo(S.tw)/31),tRel=S.tThrow-fly;if(u<tRel)return u<tRel-.25?m:m.clone().lerp(c0,(u-(tRel-.25))/.25);
 if(u<S.tThrow){if(!S.arc)S.arc=flyArc(c0,S.tw,tRel,S.tThrow);return S.arc(u)}return S.ss.rig.pocketW()}
function stealPress(sd,g){const D=CS.dr,S=D.st;if(!S||S.ph<0||S.ph>=4)return;
 if(sd==='S'){if(S.ph===2&&S.q==null&&g$('runS').classList.contains('on')){const e=S.s>=S.pl.tTake?S.s-S.pl.tTake:-(S.pl.tTake-S.s)/Math.max(.55,S.k);S.e=e;S.q=relQ(e,1.3);S.tFix=gt;relLabel(S.q>=1?'完璧！':S.q>=.4?'ナイス':S.q>-.2?(e<0?'少し早い':'少し遅い'):e<0?'早すぎ':'遅すぎ',QCOL(S.q))}return}
 if(S.ph===0){if(g<S.tP0){S.ph=5;D.R.fn=null;D.R.A=D.A0;D.R.K=D.R.rig.KEYS.LEAD;const p=drAdd(0,['early']);say('けん制でアウト','投手が動く前に飛び出した　+0点',1.8);S.tP0=1e9;drLater(2300,stealNext);return}
  S.rt=g-S.tP0;S.ph=1;S.s=0;runTap(D,sd,g);return}
 if(S.ph===1||S.ph===2)runTap(D,sd,g)}
function stealFrame(dt){const D=CS.dr,S=D.st,R=D.R;if(!S||S.ph<0)return;
 if(gt>=S.tP0&&S.tP0<1e8)applyPoseP(sampleP(clamp(gt-S.tP0,0,PKEYS[PKEYS.length-1].t)));
 const cad=runCad(D,dt);
 if(S.ph===0){runGauge(0,0,9,gt<S.tP0?'投手をよく見て…':'スタート！');if(gt>S.tP0+1.3){S.ph=5;const p=drAdd(4,['late']);say('スタートできず','投手が投げ終わってしまった　+4点',1.8);S.tP0=1e9;applySetP();drLater(2300,stealNext)}return}
 if(S.ph===1){S.s+=dt;if(S.s>=.53)S.ph=2}
 else if(S.ph===2){const tT=S.pl.tTake;
  if(S.s<tT){const k=clamp(.55+.53*cad/7.5,.55,1.08);S.k+=(k-S.k)*Math.min(1,dt*6);S.s+=dt*S.k;S.kSum+=S.k*dt;S.kN+=dt;
   const rem=(tT-S.s)/Math.max(.55,S.k),b=g$('runS'),rg=g$('runSR');if(rem<1.15&&S.q==null){b.classList.add('on');rg.style.opacity='1';rg.style.borderColor='#fff';rg.style.transform='scale('+(1+clamp(rem/REL.span,0,1.2)*1.2).toFixed(3)+')'}}
  else{S.s+=dt;const rg=g$('runSR');if(S.q==null){const u=-(S.s-tT)/REL.span;rg.style.transform='scale('+(1+Math.max(u,-.2)*1.1).toFixed(3)+')';rg.style.borderColor='#f87171';if(S.s>tT+.15){S.q=-.6;S.e=null;relLabel('滑れず',QCOL(-.6))}}
   if(S.s>=tT+.47&&!S.done)stealDone()}
  if(S.q!=null){g$('runS').classList.remove('on');g$('runSR').style.opacity='0'}}
 runGauge(6.2,9,9,S.ph<2||S.s<S.pl.tTake?'左右を交互に！':'',1-clamp((S.s-.53)/S.TR,0,1))}
function stealDone(){const D=CS.dr,S=D.st;S.done=1;S.ph=4;const q=S.q==null?-.6:S.q,pen=q>=.4?0:q>-.2?.05:q>-.6?.12:.2,T=gt-S.tP0+pen,safe=T<=S.tThrow,kA=S.kN?S.kSum/S.kN:.55;
 const a=S.rt<=.2?35:S.rt<.55?35-27*(S.rt-.2)/.35:4,b=40*clamp((kA-.6)/.45,0,1),c=25*QS(q),p=drAdd(a+b+c+(safe?8:0),[+S.rt.toFixed(2),+kA.toFixed(2),+q.toFixed(2),+T.toFixed(2),safe?1:0]);
 if(safe)D.res.safe++;if(!D.res.best||T<D.res.best)D.res.best=+T.toFixed(2);D.res.rt=+((D.res.rt*(D.log.length-1)+S.rt)/D.log.length).toFixed(2);
 const me=CS;setTimeout(()=>{if(CS===me)say(safe?'セーフ！':'アウト',`${T.toFixed(2)}秒（送球 ${S.tThrow.toFixed(2)}秒）・スタート ${S.rt.toFixed(2)}秒　+${p}点`,2)},Math.max(0,(S.tThrow-T)*1000)+250);
 drLater(Math.max(0,(S.tThrow-T)*1000)+2700,stealNext)}
function stealCam(){const D=CS.dr,S=D.st,R=D.R;if(!R||!R.rig.ready||!S)return null;const r=R.rig,up=new V3(0,1,0);
 if(S.ph<1||S.ph===5){const A=D.A0.p,d=dirH(MOUND,A);return{p:A.clone().addScaledVector(d,4.6).addScaledVector(dirH(r.BASE[2],r.BASE[1]),1.6).setY(GY+2.1),l:MOUND.clone().setY(GY+1.2).lerp(r.BASE[2].clone().setY(GY+.6),.3),f:50}}
 const hp=r.hipsWorld(),side=dirH(HB,r.BASE[2]);return{p:hp.clone().setY(GY).addScaledVector(r.U12,-5.6).addScaledVector(side,1.9).add(new V3(0,2.3,0)),l:r.BASE[2].clone().setY(GY+.7).lerp(hp.clone().setY(GY+.9),.35),f:46}}
function stealEnd(){const D=CS.dr,R=D.res;D.R.fn=null;D.R.rig.show(false);applySetP();
 drFinish([['セーフ',R.safe+'本'],['いちばん速いタイム',R.best?R.best.toFixed(2)+'秒':'—'],['スタートの平均',R.rt?R.rt.toFixed(2)+'秒':'—']],['監督「いいスタートだ。迷いがない」','監督「走りはいい。あとはスタートと滑り込みだ」','監督「投手の動き出しを見ろ。左右をしっかり交互に」'])}

/* ---------- ペース走（pace）：外野の芝をポールからポールへ（半径70mの弧、およそ93m）。n 本（奇数本目は左から右、偶数本目は帰り）。
   前半（4分の3）：1秒に4.3〜5.8回の帯を守る（速すぎるとスタミナが減り、切れると足が止まる）。最後の4分の1：ラストスパート（6.5回より速く）
   1本の点＝帯に入っていた時間の割合 ×65 ＋ スパートの速さ ×35 ---------- */
function paceNew(D,c){D.sub='ペース走';D.n=clamp(c.n|0||2,1,6);D.hideF=1;D.res={inb:0,spurt:0,bate:0};
 D.how='「左」「右」を交互に押して走る。印を緑の帯の中に保つ（速すぎるとバテる）。最後は「ラストスパート」で全力。';
 D.frame=paceFrame;D.cam=paceCam;D.runPress=(sd,g)=>{const S=D.st;if(S&&S.ph===1&&sd!=='S')runTap(D,sd,g)}}
function paceStart(D){runOn(D);D.R=freeRig();D.R.rig.show(true);if(PMODEL)PMODEL.visible=false;model.visible=false;MODE='pitch';hud();say(`${D.title} ${D.n}本`,D.how,3.8);pacePrep(0);drLater(2800,paceNext)}
const paceP=th=>new V3(HB.x+Math.sin(th*D2R)*70,GY,HB.z+Math.cos(th*D2R)*70);
function pacePrep(i){const D=CS.dr,r=D.R.rig,sg=i%2?-1:1,a0=38*sg,a1=-38*sg,via=[];for(let k=1;k<8;k++)via.push(paceP(a0+(a1-a0)*k/8));
 const P0=paceP(a0),P1=paceP(a1),A0={p:P0,h:hTo(P0,via[0])},A1={p:P1,h:hTo(via[6],P1)},Dn=93/5.7;
 D.st={ph:0,s:0,Dn,pl:r.planRun({t0:0,tDur:Dn,A0,K0:r.KEYS.ARRIVE,A1,K1:r.KEYS.ARRIVE,via,v0:1.2,v1:1.6}),sta:1,inb:0,tot:0,sp:0,spN:0,bate:0,A0,A1,sg};
 D.R.fn=()=>({P:r.poseRun(D.st.pl,D.st.s),look:null,lean:D.st.s>D.st.Dn*.75?66:50});D.taps=[];D.last='';D.cad=0}
function paceNext(){const D=CS.dr;if(D.i>=D.n){paceEnd();return}pacePrep(D.i);D.i++;D.st.ph=1;D.st.s=.01;hud();say(D.i%2?'用意、スタート':'折り返し','左右を交互に',1.1)}
function paceFrame(dt){const D=CS.dr,S=D.st;if(!S)return;const cad=runCad(D,dt);if(S.ph!==1){runGauge(4.3,5.8,9,'',S.sta);return}
 const fr=S.s/S.Dn,spurt=fr>=.75,lo=spurt?6.5:4.3,hi=spurt?9:5.8;
 if(!spurt){S.tot+=dt;if(cad>=lo&&cad<=hi)S.inb+=dt;if(cad>hi)S.sta-=(cad-hi)*.075*dt;else if(cad>=lo)S.sta=Math.min(1,S.sta+.012*dt);if(S.sta<=0&&!S.bate){S.bate=1;S.sta=0;say('バテた','飛ばしすぎた',1.4)}}
 else{S.sp+=cad*dt;S.spN+=dt;if(!S.said){S.said=1;say('ラストスパート！','全力で',1.2)}}
 let k=clamp(.3+cad*.118,.3,1.3);if(S.bate)k=Math.min(k,.62);S.s+=dt*k;
 runGauge(lo,hi,9,spurt?'ラストスパート！':S.bate?'バテた…':cad>hi?'速すぎる':cad<lo?'もっと速く':'いいペース',S.sta);
 if(S.s>=S.Dn){S.ph=2;const a=S.tot?S.inb/S.tot:0,b=clamp(((S.spN?S.sp/S.spN:0)-4.2)/3.4,0,1),p=drAdd(65*a+35*b,[+a.toFixed(2),+b.toFixed(2),S.bate]);D.res.inb=Math.round((D.res.inb*(D.log.length-1)+a*100)/D.log.length);D.res.spurt=Math.max(D.res.spurt,Math.round((S.spN?S.sp/S.spN:0)*10)/10);D.res.bate+=S.bate;
  say(a>=.8&&b>=.6?'ナイスラン！':'ゴール',`ペース ${Math.round(a*100)}%・スパート ${b>=.75?'◎':b>=.4?'○':'△'}　+${p}点`,1.9);drLater(2400,paceNext)}}
function paceCam(){const D=CS.dr,R=D.R,S=D.st;if(!R||!R.rig.ready||!S)return null;const hp=S.ph===0?S.A0.p.clone().setY(GY+.95):R.rig.hipsWorld(),out=dirH(HB,hp),tan=new V3(out.z,0,-out.x).multiplyScalar(-S.sg);   // tan＝走る向き
 return{p:hp.clone().setY(GY).addScaledVector(tan,-5.8).addScaledVector(out,3.2).add(new V3(0,2.5,0)),l:hp.clone().setY(GY+1).addScaledVector(tan,3.5),f:48}}
function paceEnd(){const D=CS.dr,R=D.res;D.R.fn=null;D.R.rig.show(false);drFinish([['帯に入っていた時間',R.inb+'%'],['スパートの速さ',R.spurt+'回/秒'],['バテた回数',R.bate+'回']],['監督「ペースを守って、最後に上げる。それでいい」','監督「前半は我慢だ。最後に全部出せ」','監督「飛ばしすぎるな。緑の帯の中で走れ」'])}
