/* =====================================================================
   野手7人（一塁手・二塁手・遊撃手・三塁手・左翼手・中堅手・右翼手）。投手と捕手は別の作り（打球は追わない）。
   一塁手は参考画像 first_baseman_reference の構え・捕球。ほかの野手も同じコマを使い、グラブは投手と同じもの。
   F.acts＝その時刻からの姿勢の作り方（あとの時刻のものが優先）。catch があれば、グラブのポケットを球の位置へ寄せる。
   st＝その場にいるだけ（画面の外なら姿勢の計算も描画も省く）。アウトかヒットかは judge が先に決めていて、野手はそれに合わせて動く。
   ===================================================================== */
const MOUND=new V3(0,GY,HB.z+18.44),hTo=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)/D2R,dirH=(a,b)=>b.clone().sub(a).setY(0).normalize();
const wrapH=a=>{while(a>180)a-=360;while(a<-180)a+=360;return a},fbA=(p,h)=>({p:p.clone().setY(GY),h}),lerpA=(a,b,w)=>({p:a.p.clone().lerp(b.p,w),h:a.h+wrapH(b.h-a.h)*w});
const hFwd=h=>new V3(Math.sin(h*D2R),0,Math.cos(h*D2R)),hLeft=h=>new V3(Math.cos(h*D2R),0,-Math.sin(h*D2R));
const flyArc=(p0,p1,T0,T1)=>{const d=T1-T0,v=new V3((p1.x-p0.x)/d,(p1.y-p0.y+4.9*d*d)/d,(p1.z-p0.z)/d);return t=>p0.clone().addScaledVector(v,t-T0).add(new V3(0,-4.9*(t-T0)**2,0))};
const FLD=[],GOFF={GROUND:[.1,.43],FORE:[.59,.33],BACKR:[-.46,.41]};   // GOFF＝そのコマでのポケットの位置（左・前 m）
const fldOf=n=>FLD.find(F=>F.f.n===n)||null,fbOK=()=>FLD.length>0&&FLD.every(F=>F.rig.ready);
const offBag=k=>{if(k.rl.y<4)return k;const o=JSON.parse(JSON.stringify(k));o.rl.y=0;return o};   // ベースに足を置くコマを、地面の上で使うとき
const shiftK=(k,dx,dz)=>{const o=JSON.parse(JSON.stringify(k));for(const p of['hip','lh','rh','ll','rl']){o[p].x+=dx;o[p].z+=dz}return o};   // コマを基準の中で前後左右へずらした写し（cm）
const catchW=(tK,a,b)=>t=>sstepG((t-(tK-.28))/.25)*(1-sstepG((t-(tK+a))/b));
// 読み込んだ選手の写しを作る（形と絵は共有、骨と材質は別）。野手は1回だけ読み込んで、あとは写しで作る
function cloneRig(src){const c=src.clone(true),a=[],b=[];src.traverse(o=>a.push(o));c.traverse(o=>b.push(o));const map=new Map(a.map((o,i)=>[o,b[i]]));
 b.forEach((o,i)=>{if(!o.isSkinnedMesh)return;const s=a[i];o.skeleton=s.skeleton.clone();o.bindMatrix.copy(s.bindMatrix);o.skeleton.bones=s.skeleton.bones.map(x=>map.get(x));o.bind(o.skeleton,o.bindMatrix);o.material=s.material.clone()});return c}
/* ---------- 投球の前・投球に合わせて・構えを解く ---------- */
// 定位置で力を抜いて立つ（01）。一塁に走者がいれば、一塁手はベースについて的を見せる（05）
function fbPrep(){if(!fbOK())return;const bag=baseP(1),hold=!!GAME.bases[0];
 for(const F of FLD){const r=F.rig,K=r.FBK;let A,key=K.READY2;
  if(F===FB&&hold){const h=hTo(bag,MOUND);A=fbA(bag.clone().addScaledVector(hFwd(h),.36).addScaledVector(hLeft(h),.1),h);key=K.HOLD}
  else{const p=fpos(F.f);A=fbA(p,hTo(p,HB))}
  F.A=A;F.key=key;F.hold=F===FB&&hold;F.catch=null;F.acts=[{t0:-1e9,st:1,p:A.p,pose:()=>r.standPose(A,key)}]}}
// 投球に合わせて小さく跳び（04）、打つ瞬間に低く構える（02）。ベースについていた一塁手は、跳びながら二塁寄りへ離れる
function fbPitch(){if(!fbOK())return;const tR=PIT.tR;
 for(const F of FLD){if(!F.A)continue;const r=F.rig,K=r.FBK,A0=F.A,key0=F.key;let A1=A0;
  if(F.hold){const bag=baseP(1),p=bag.clone().addScaledVector(dirH(bag,baseP(2)),2).addScaledVector(dirH(bag,HB),.4);A1=fbA(p,hTo(p,HB))}
  const seq=[{t:tR-.3,k:key0},{t:tR-.1,k:K.HOP},{t:tR+.14,k:K.SET}],Aof=F.hold?t=>lerpA(A0,A1,sstepG((t-(tR-.26))/.36)):()=>A0;
  F.acts=[{t0:-1e9,st:1,p:A1.p,pose:t=>r.seqPose(Aof(t),seq,t)}];F.A=A1;F.key=K.SET}}
function fbRelax(){if(!fbOK())return;for(const F of FLD){if(!F.A||F.key!==F.rig.FBK.SET)continue;const r=F.rig,K=r.FBK,A=F.A,t0=gt+.15,seq=[{t:t0,k:K.SET},{t:t0+.6,k:K.READY}];
  F.acts.push({t0,st:1,p:A.p,pose:t=>r.seqPose(A,seq,t)});F.key=K.READY}}
/* ---------- 動きの部品 ---------- */
// その場で向きを変えて打球を見る
function fldTurn(F,t0,pt){const r=F.rig,K=r.FBK,A0=F.A,A1=fbA(A0.p,hTo(A0.p,pt)),k0=F.key,sq=[{t:t0,k:k0},{t:t0+.7,k:K.READY}],Aof=t=>lerpA(A0,A1,sstepG((t-t0)/.7));
 F.acts.push({t0,st:1,p:A0.p,pose:t=>r.seqPose(Aof(t),sq,t)});F.A=A1;F.key=K.READY}
// p へ走って、face の方を向いて K1 で止まる。着く時刻を返す
function fldMove(F,t0,p,face,K1,spd){const r=F.rig,A0=F.A,A1=fbA(p,hTo(p,face)),d=A0.p.distanceTo(A1.p),k0=F.key;K1=K1||r.FBK.READY;
 if(d<.8){const sq=[{t:t0,k:k0},{t:t0+.6,k:K1}],Aof=t=>lerpA(A0,A1,sstepG((t-t0)/.6));F.acts.push({t0,pose:t=>r.seqPose(Aof(t),sq,t)});F.A=A1;F.key=K1;return t0+.6}
 const T=clamp(d/(spd||5)+.5,.9,9),run=r.planRun({t0,tDur:T,A0,K0:k0,A1,K1,v0:1,v1:1.3});F.acts.push({t0,pose:t=>r.poseRun(run,t)});F.A=A1;F.key=K1;return t0+T}
// 打球の方へ寄る（カバー）：近づきすぎず、走るのは14mまで
function fldBack(F,t0,pt){const A0=F.A,g=pt.clone().setY(GY),d=A0.p.distanceTo(g),m=Math.min(d*.4,14);if(m<2){fldTurn(F,t0,pt);return}fldMove(F,t0,A0.p.clone().addScaledVector(dirH(A0.p,g),m),g,null,5)}
// 送球：A1 で key の姿勢から、tw へ投げる。o.tArr＝着く時刻が決まっているとき／o.T＝捕ってから離すまで／o.minArr＝これより早くは着かせない
function fldThrow(F,A1,key,tF,tw,o){const r=F.rig,K=r.FBK,A2=fbA(A1.p,hTo(A1.p,tw)),p0=r.handOf(A2,K.THROW_REL),fly=Math.max(.3,p0.distanceTo(tw)/(o.spd||30));
 let T=o.T||.7;if(o.tArr!=null)T=o.tArr-fly-tF;if(o.minArr!=null)T=Math.max(T,o.minArr-fly-tF);T=Math.max(.42,T);const tRel=tF+T,tX=tF+Math.min(T*.4,.4);
 const sq=[{t:tF+.04,k:key},{t:Math.max(tF+T*.5,tRel-.38),k:K.THROW_SET},{t:tRel,k:K.THROW_REL},{t:tRel+.2,k:K.THROW_FOLLOW},{t:tRel+.9,k:K.READY}],Aof=t=>lerpA(A1,A2,sstepG((t-tF-.04)/Math.min(T*.5,.5)));
 F.acts.push({t0:tF+.04,pose:t=>r.seqPose(Aof(t),sq,t),look:t=>t<tRel+.3?tw:null});F.A=A2;F.key=K.READY;
 return F.thr={p0,tw,tF,tRel,tArr:tRel+fly,hold:t=>t<tX?r.pocketW():r.toW(r.POSE.rh)}}
// 転がる（落ちた）打球に追いつく所：野手が 6.3m/s で走って、地面の球に届く最初の時刻
function intercept(F,H){const p0=F.A.p,v=6.3;for(let s=.5;s<9;s+=.05){const b=hitPos(H,s);if(b.y>GY+.6)continue;if(Math.hypot(b.x-p0.x,b.z-p0.z)<=v*(s-.45))return{s,p:b}}
 const b=hitPos(H,9);return{s:Math.max(9,.45+Math.hypot(b.x-p0.x,b.z-p0.z)/v),p:b}}
// 野手を映すカメラの置き場所：捕る所 Q から本塁の方へ D m、ファウル側へ side m、高さ up m
function camSpot(Q,D,up,side){const d=dirH(Q,HB),sv=new V3(d.z,0,-d.x);return Q.clone().setY(GY).addScaledVector(d,D).addScaledVector(sv,side*(Q.x>HB.x?-1:1)).setY(GY+up)}
/* ---------- 飛び込み（資料の dive）：低く踏み切って腹ばいで滑り、グラブの腕を伸ばす。コマは走者のヘッドスライディングと同じものを、グラブが基準の点に来るようにずらして使う ---------- */
function diveSeq(r,s){const K=r.RK.HF2,sh=(k,z)=>shiftK(k,0,z);   // HF2：腰の z＝踏み切り-382、空中-262、着地-180（左手は-94）。s＝踏み切りから着地までの距離の縮め方
 return[{t:0,k:sh(K[0],296-202*s)},{t:.17,k:sh(K[1],176-82*s),lift:0},{t:.33,k:sh(K[2],94),lift:0},{t:.7,k:sh(K[2],134),lift:0},{t:9,k:sh(K[2],134),lift:0}]}
// pt（地面の点）へ飛び込み、tK にグラブが届く。cp があれば捕る（球の位置へグラブを寄せる）
function fldDive(F,t0,tK,pt,cp){const r=F.rig,A0=F.A,g=pt.clone().setY(GY),hD=hTo(A0.p,g),dir=dirH(A0.p,g),A1=fbA(g,hD),D=A0.p.distanceTo(g),s=clamp((D-.86)/2.02,.5,1),X=.86+2.02*s,tT=tK-.33,sq=diveSeq(r,s);
 const ct=cp?{tw:()=>cp,w:catchW(tK,.15,.3)}:null,k0=F.key;
 if(D-X>1.2&&tT-t0>=.6){const Sd=r.planSlide({t0,tTake:tT,A0,K0:k0,A1,seq:sq});F.acts.push({t0,pose:t=>r.poseSlide(Sd,t),catch:ct})}   // 遠いときは走ってから
 else{const tS=Math.max(Math.min(t0,tT-.2),tT-Math.max(.3,(D-X)/5+.3)),pre=[{t:tS,k:k0},{t:tT,k:sq[0].k}],abs=sq.map(q=>({t:tT+q.t,k:q.k,lift:q.lift}));
  const Aof=t=>{const w=sstepG((t-tS)/(tT-tS)),h=A0.h+wrapH(hD-A0.h)*w;return{p:A0.p.clone().addScaledVector(dir,(D-X)*w).addScaledVector(hFwd(h),X*w),h}};   // その場で向きを変えながら沈む（体の位置は動かさない）
  F.acts.push({t0:tS,pose:t=>r.seqPose(Aof(t),pre,t)},{t0:tT,pose:t=>r.seqPose(A1,abs,t),catch:ct})}
 F.A=A1;F.key=sq[4].k}
/* ---------- 打球に合わせて全員が動く ---------- */
function fbPlay(o){if(!fbOK())return;const tC=PIT.contact,H=PIT.HIT,gb=o.k==='GO'||o.k==='1B'&&o.inf,Fm=o.f?fldOf(o.f.n):null,bag=baseP(1);
 for(const F of FLD){if(!F.A)return;const A0=F.A,k0=F.key,r=F.rig;F.acts=[{t0:-1e9,st:1,p:A0.p,pose:()=>r.standPose(A0,k0)}];F.catch=null}
 const ss=fldOf('遊撃手'),sb=fldOf('二塁手'),tb=fldOf('三塁手'),rest=(pt,tb0)=>{for(const F of FLD)if(F.acts.length===1){if(F.f.inf)fldTurn(F,tC+.3,pt);else fldBack(F,tC+(tb0||.4),pt)}};
 if(gb){const tFd=tC+o.tfd,pk=o.pk;
  if(Fm===FB){fbGround(o);PLAY.cam2={t0:tC+.35,F:FB,p:camSpot(pk,15,4.5,4),f:32};if(PLAY.cam1)PLAY.cam1.t0=tFd+.45}
  else{let g=null;const c=fbCover(o,tw=>{if(Fm){g=fldGround(Fm,o,tw);return g.tArr}return tC+o.tOut});   // 捕った野手が一塁へ送球。投手が捕ったときは球だけ飛ぶ
   const p0=g?g.p0:pk.clone().setY(GY+1.65),tRel=g?g.tRel:c.tArr-Math.max(.3,p0.distanceTo(c.tw)/30),thr=flyArc(p0,c.tw,tRel,c.tArr);
   PIT.ballFn=t=>{if(t<tFd)return undefined;if(t<tRel)return g?g.hold(t):t<tFd+.1?pk.clone().setY(GY+RB):null;if(t<c.tArr)return thr(t);return FB.rig.pocketW()};
   if(Fm){PLAY.cam2={t0:tC+.35,F:Fm,p:camSpot(pk,15,4.5,4),f:32};if(PLAY.cam1)PLAY.cam1.t0=tRel+.05}}
  const cv=Fm===ss?sb:ss;if(cv&&cv!==Fm)fldMove(cv,tC+.25,baseP(2),pk,null,5);if(tb&&tb!==Fm)fldMove(tb,tC+.3,baseP(3),pk,null,4);   // 二塁・三塁のベースカバー
  rest(pk)}
 else if(o.k==='FO'){if(Fm){fldFly(Fm,o);if(o.tc>1.3)PLAY.cam2={t0:tC+Math.max(.5,o.tc-2.8),F:Fm,p:Fm.f.inf?camSpot(o.cp,15,4.5,4):camSpot(o.cp,22,7,6),f:32}}rest(o.cp)}
 else if(o.k==='HR'){const L=H.fl.land,th=Math.atan2(L.x-HB.x,L.z-HB.z),rr=Math.min(fenceR(th)-2.5,Math.hypot(L.x-HB.x,L.z-HB.z)),q=new V3(HB.x+Math.sin(th)*rr,GY,HB.z+Math.cos(th)*rr);
  let Fn=null,bd=1e9;for(const F of FLD)if(!F.f.inf){const d=F.A.p.distanceTo(q);if(d<bd){bd=d;Fn=F}}if(Fn)fldMove(Fn,tC+.4,q,L,null,6);   // いちばん近い外野手がフェンスまで追う
  for(const F of FLD)if(F.acts.length===1)fldTurn(F,tC+.4,L)}
 else{   // 外野へ抜けた：いちばん早く追いつける外野手が拾って二塁へ返す。二塁には内野手が入る
  let I=null,Fc=null;for(const F of FLD)if(!F.f.inf){const x=intercept(F,H);if(!I||x.s<I.s){I=x;Fc=F}}
  let Fd=null;if(H.la<10){let bl=1e9;for(const F of FLD)if(F.f.inf){const tb=tReach(H,F.f.r);if(!tb)continue;const q=hitPos(H,tb),lat=Math.hypot(q.x-F.A.p.x,q.z-F.A.p.z);if(lat<bl){bl=lat;Fd={F,tb,q,lat}}}
   if(Fd&&(Fd.lat>6.5||Fd.lat<1.9||Fd.tb<.6))Fd=null}
  if(Fd)fldDive(Fd.F,tC+.1,tC+Fd.tb,Fd.q.clone().addScaledVector(dirH(Fd.F.A.p,Fd.q),-.5),null);   // 抜けていくゴロに飛び込むが、グラブの先を抜ける
  const g=I.p.clone().setY(GY),left=g.x>HB.x,busy=F=>F.acts.length>1;let cv=left?sb:ss,rl=left?ss:sb;if(busy(cv)){const x=cv;cv=rl;rl=x}const b2=baseP(2),Kc=cv.rig.FBK;
  const tcv=fldMove(cv,tC+.3,b2,g,Kc.TARGET,5),Ac=cv.A,tw=cv.rig.pocketOf(Ac,Kc.TARGET),ch=fldChase(Fc,I,tw,tcv+.3),thr=flyArc(ch.p0,tw,ch.tRel,ch.tArr);
  cv.acts.push({t0:ch.tArr-.45,pose:()=>cv.rig.standPose(Ac,Kc.TARGET),catch:{tw:()=>tw,w:catchW(ch.tArr,.4,.5)}});
  PIT.ballFn=t=>{if(t<tC+I.s)return undefined;if(t<ch.tRel)return ch.hold(t);if(t<ch.tArr)return thr(t);return cv.rig.pocketW()};
  PLAY.cam2={t0:tC+Math.max(.7,I.s-2.2),F:Fc,p:camSpot(g,22,7,7),f:32,tRel:ch.tRel,t1:ch.tRel+.3};if(PLAY.cam1)PLAY.cam1.t0=Math.max(tC+RUN1-1.2,Math.min(tC+I.s+.9,tC+RUN1-.5));
  if(!busy(rl))fldMove(rl,tC+.3,b2.clone().addScaledVector(dirH(b2,g),Math.min(14,b2.distanceTo(g)*.35)),g,null,5.5);   // もう1人は中継に出る
  if(!busy(tb))fldMove(tb,tC+.3,baseP(3),g,null,4);if(!busy(FB))fldMove(FB,tC+.45,bag.clone().addScaledVector(dirH(bag,MOUND),.9),g,null,3.5);
  rest(g)}}
/* ---------- 一塁手：内野ゴロでベースに入り、的を見せて（06）、送球の高さ・それ方に合わせて体を伸ばして捕る（25〜30） ---------- */
function fbCover(o,arrOf){const F=FB,r=F.rig,K=r.FBK,tC=PIT.contact,bag=baseP(1),A0=F.A,pk=o.pk,A1=fbA(bag,hTo(bag,pk));
 const names=['ST_CHEST','ST_LOW','ST_HIGH','ST_GLOVE','ST_BACK'],w=[.5,.14,.12,.14,.1];let x=Math.random(),ci=0;while(ci<4&&x>=w[ci]){x-=w[ci];ci++}if(FTHROW!=null)ci=FTHROW;
 const ck=K[names[ci]],tw=r.pocketOf(A1,ck).add(new V3((Math.random()-.5)*.1,(Math.random()-.5)*.1,(Math.random()-.5)*.1)),tArr=arrOf(tw);
 const t0=tC+.16,d=A0.p.distanceTo(bag),Tr=Math.max(.6,Math.min(clamp(d/4.2+.4,.8,1.7),tArr-.6-t0)),run=r.planRun({t0,tDur:Tr,A0,K0:F.key,A1,K1:K.TARGET,v0:1,v1:1.3});
 const t1=t0+Tr,ts=Math.max(t1+.05,tArr-.42),seq=[{t:t1,k:K.TARGET},{t:ts,k:K.TARGET},{t:tArr-.03,k:ck},{t:tArr+.4,k:ck},{t:tArr+1.15,k:shiftK(K.READY,10,95)}];   // 捕ったら、走者の通り道を空けて内野側へ離れる
 F.acts.push({t0,pose:t=>r.poseRun(run,t)},{t0:t1,pose:t=>r.seqPose(A1,seq,t),catch:{tw:()=>tw,w:catchW(tArr,.3,.5)}});F.A=A1;F.key=K.TARGET;F.catch={ci,name:names[ci],tArr};return{tw,tArr}}
/* ---------- ゴロを捕る：正面（08/09）・グラブ側（10）・逆シングル（11）。捕った姿勢 A1 とコマを返す ---------- */
function fldField(F,o){const r=F.rig,K=r.FBK,tC=PIT.contact,H=PIT.HIT,A0=F.A,pk=o.pk.clone().setY(GY),tF=tC+o.tfd;
 const pa=hitPos(H,o.tfd-.1).setY(GY),dB=pk.clone().sub(pa);if(dB.lengthSq()<1e-6)dB.copy(dirH(HB,pk));dB.normalize();
 const hF=Math.atan2(-dB.x,-dB.z)/D2R,lx=pk.clone().sub(A0.p).dot(hLeft(A0.h)),kn=lx>1.1?'FORE':lx<-1.1?'BACKR':'GROUND',off=GOFF[kn],key=K[kn];
 const A1=fbA(pk.clone().addScaledVector(hFwd(hF),-off[1]).addScaledVector(hLeft(hF),-off[0]),hF),d=A1.p.distanceTo(A0.p),t0=tC+.12,t1=tF-.06,ct={tw:()=>pk.clone().setY(GY+RB+.015),w:catchW(tF,.1,.3)};
 if(d<1||t1-t0<.5){const seq=[{t:t0,k:F.key},{t:Math.max(t0+.1,t1),k:key},{t:tF+.2,k:key}],Aof=t=>lerpA(A0,A1,sstepG((t-t0)/Math.max(.1,t1-t0)));F.acts.push({t0,pose:t=>r.seqPose(Aof(t),seq,t),catch:ct})}
 else{const run=r.planRun({t0,tDur:t1-t0,A0,K0:F.key,A1,K1:key,v0:1.2,v1:1.5});F.acts.push({t0,pose:t=>r.poseRun(run,t),catch:ct})}
 F.catch={name:kn,tArr:tF};return{A1,key,tF,kn}}
// 内野手：捕って一塁へ送球
function fldGround(F,o,tw){const g=fldField(F,o);return fldThrow(F,g.A1,g.key,g.tF,tw,{tArr:PIT.contact+o.tOut,spd:30})}
// 一塁手：捕って自分でベースを踏む
function fbGround(o){const F=FB,r=F.rig,K=r.FBK,g=fldField(F,o),bag=baseP(1),tArr=PIT.contact+o.tOut,tGo=g.tF+.2,h2=hTo(g.A1.p,bag),A2=fbA(bag.clone().addScaledVector(hFwd(h2),-.14),h2);
 const run2=r.planRun({t0:tGo,tDur:Math.max(.5,tArr-tGo),A0:g.A1,K0:g.key,A1:A2,K1:r.KEYS.ARRIVE,v0:1,v1:1.6}),sq2=[{t:tArr+.12,k:r.KEYS.ARRIVE},{t:tArr+.8,k:shiftK(K.READY,0,-115)}];   // 踏んだら下がって走者の通り道を空ける
 F.acts.push({t0:tGo,pose:t=>r.poseRun(run2,t)},{t0:tArr+.12,pose:t=>r.seqPose(A2,sq2,t)});F.A=A2;F.key=r.KEYS.ARRIVE;PIT.ballFn=t=>t<g.tF?undefined:F.rig.pocketW()}
// 外野手：抜けた打球に追いついて拾い、二塁へ返す
function fldChase(F,I,tw,minArr){const r=F.rig,K=r.FBK,tC=PIT.contact,A0=F.A,tI=tC+I.s,g=I.p.clone().setY(GY),hT=hTo(A0.p,g),h1=hT+clamp(wrapH(hTo(g,HB)-hT),-80,80),off=GOFF.GROUND;
 const A1=fbA(g.clone().addScaledVector(hFwd(h1),-off[1]).addScaledVector(hLeft(h1),-off[0]),h1),t0=tC+.3,d=A1.p.distanceTo(A0.p),T=tI-.05-t0,ct={tw:()=>g.clone().setY(GY+RB+.015),w:catchW(tI,.1,.3)};
 if(d<1||T<.6){const sq=[{t:t0,k:F.key},{t:t0+Math.max(.2,T),k:K.GROUND}],Aof=t=>lerpA(A0,A1,sstepG((t-t0)/Math.max(.2,T)));F.acts.push({t0,pose:t=>r.seqPose(Aof(t),sq,t),catch:ct})}
 else{const run=r.planRun({t0,tDur:T,A0,K0:F.key,A1,K1:K.GROUND,v0:1.2,v1:2});F.acts.push({t0,pose:t=>r.poseRun(run,t),catch:ct})}
 F.catch={name:'CHASE',tArr:tI};return fldThrow(F,A1,K.GROUND,tI,tw,{T:.85,minArr,spd:32})}
/* ---------- フライ・ライナー：落ちてくる所へ入って頭の上で（14）、高いライナーは跳んで（15）、横は腕を伸ばして（17） ---------- */
function fldFly(F,o){const r=F.rig,K=r.FBK,tC=PIT.contact,H=PIT.HIT,A0=F.A,fl=H.fl,liner=o.how==='ライナー';let ts=o.tc,cp=o.cp.clone();
 let mode='';if(!liner){const at=h=>{let i=fl.pts.length-1;while(i>0&&fl.pts[i].y<GY+h)i--;return i};let i=at(1.9);ts=i*fl.dt;cp=fl.pts[i].clone();
  const d0=Math.hypot(cp.x-A0.p.x,cp.z-A0.p.z),slack=ts-.25-(d0/6.2+.5),back=Math.abs(wrapH(hTo(cp,HB)-hTo(A0.p,cp)))>100;   // 余裕がないとき：走りながら捕る（後ろへは肩越し）。前や横でぎりぎりなら飛び込む
  if(d0>4&&slack<.5)mode=slack<.15&&!back?'dive':'run';if(FFLY&&d0>3)mode=FFLY;
  if(mode==='dive'){i=at(.5);ts=i*fl.dt;cp=fl.pts[i].clone()}}
 o.tc=ts;const tK=tC+ts,g=cp.clone().setY(GY),lx=g.clone().sub(A0.p).dot(hLeft(A0.h)),hy=cp.y-GY;let kn='POP',off=[.1,.24];
 if(mode==='dive'||liner&&Math.abs(lx)>1.7&&hy<1.35&&A0.p.distanceTo(g)>1.7){fldDive(F,tC+(liner?.05:.25),tK,g,cp);F.catch={name:'DIVE',tArr:tK};PIT.ballFn=t=>t<tK?undefined:F.rig.pocketW();return}
 if(mode==='run'){const T=r.planThru({t0:tC+.25,tB:tK,A0,K0:F.key,bag:g,over:5,v1:1.4,K1:r.RK.OVR,drift:0,v0:1.2});
  F.acts.push({t0:tC+.25,pose:t=>r.poseThru(T,t),catch:{tw:()=>cp,w:catchW(tK,.2,.35)}});F.A=T.A1;F.key=r.RK.OVR;F.catch={name:'RUN',tArr:tK};PIT.ballFn=t=>t<tK?undefined:F.rig.pocketW();return}
 if(liner){   // 高さと左右で捕り方を選ぶ（off＝そのコマでのポケットの位置：左・前 m）
  if(hy>2.2){kn='JUMP';off=[.15,.09]}else if(hy>1.55){if(lx>.9){kn='REACH';off=[.67,.12]}else{kn='ST_HIGH';off=[.19,.34]}}
  else if(hy>.8){if(lx>.6){kn='ST_GLOVE';off=[1.05,.41]}else if(lx<-.6){kn='ST_BACK';off=[-.35,.6]}else{kn='TARGET';off=[.36,.76]}}
  else if(lx>.6){kn='FORE';off=[.59,.33]}else if(lx<-.6){kn='BACKR';off=[-.46,.41]}else{kn='GROUND';off=[.1,.43]}}
 let h1=A0.h;if(!liner){const hT=hTo(A0.p,g);h1=A0.p.distanceTo(g)<1.5?hTo(g,HB):hT+clamp(wrapH(hTo(g,HB)-hT),-80,80)}   // 後ろへ追うときは半身で
 const key=offBag(K[kn]),A1=fbA(g.clone().addScaledVector(hFwd(h1),-off[1]).addScaledVector(hLeft(h1),-off[0]),h1),d=A1.p.distanceTo(A0.p),t0=tC+(liner?.05:.25),hold=kn==='JUMP'?.1:.35,ct={tw:()=>cp,w:catchW(tK,.25,.4)};
 if(d<1.2||tK-t0<.75){const t1=Math.max(t0+.12,tK-.05),seq=[{t:t0,k:F.key},{t:t1,k:key},{t:tK+hold,k:key},{t:tK+hold+.6,k:K.SECURE}],Aof=t=>lerpA(A0,A1,sstepG((t-t0)/(t1-t0)));F.acts.push({t0,pose:t=>r.seqPose(Aof(t),seq,t),catch:ct})}
 else if(liner){const run=r.planRun({t0,tDur:tK-.05-t0,A0,K0:F.key,A1,K1:key,v0:1.5,v1:1.5}),seq=[{t:tK+hold,k:key},{t:tK+hold+.6,k:K.SECURE}];
  F.acts.push({t0,pose:t=>r.poseRun(run,t),catch:ct},{t0:tK+hold,pose:t=>r.seqPose(A1,seq,t)})}
 else{const Tr=Math.min(tK-.5-t0,d/4.5+.6),run=r.planRun({t0,tDur:Tr,A0,K0:F.key,A1,K1:K.READY,v0:1.2,v1:1.4}),tu=Math.max(t0+Tr+.02,tK-.9);   // 落ちてくる所に入って待ち、最後に両手を上げる
  const seq=[{t:tu,k:K.READY},{t:Math.max(tu+.2,tK-.3),k:key},{t:tK+hold,k:key},{t:tK+hold+.6,k:K.SECURE}];
  F.acts.push({t0,pose:t=>r.poseRun(run,t)},{t0:t0+Tr,pose:t=>r.seqPose(A1,seq,t),catch:ct})}
 F.A=A1;F.key=K.SECURE;F.catch={name:kn,tArr:tK};PIT.ballFn=t=>t<tK?undefined:F.rig.pocketW()}
/* ---------- 毎フレーム：画面に入っている野手だけ姿勢を作って描く ---------- */
const FRU=new THREE.Frustum(),FRM=new THREE.Matrix4(),FSP=new THREE.Sphere(new V3(),2.4);
function fbFrame(){if(!fbOK())return;if(CS&&(CS.bp||CS.dr&&CS.dr.hideF)){for(const F of FLD)F.rig.show(false);return}   // 投げ込み・フリー打撃：野手は出さない
 FRU.setFromProjectionMatrix(FRM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const lk=ball.visible?ball.position.clone():PIT&&PIT.P?PIT.P.p0.clone():HB.clone().setY(GY+1.2);
 for(const F of FLD){if(!F.acts.length)continue;const r=F.rig;let a=null;for(const x of F.acts)if(gt>=x.t0)a=x;if(!a)continue;
  if(a.st){FSP.center.copy(a.p).setY(GY+1);if(!FRU.intersectsSphere(FSP)){r.show(false);continue}}
  r.show(true);const R=a.pose(gt),look=(a.look&&a.look(gt))||lk;
  if(a.catch)r.frameCatch(R,gt,look,a.catch.tw(gt),a.catch.w(gt));else r.frame(R,gt,look);
  if(!a.st){FSP.center.copy(r.hipsWorld());if(!FRU.intersectsSphere(FSP))r.show(false)}}}
