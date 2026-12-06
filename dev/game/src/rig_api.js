
/* ---------- 試合で使う走者の操作（makeRig の中）。時刻はすべて試合の時計（秒） ---------- */
const clk=o=>JSON.parse(JSON.stringify(o));
// 立つ：基準 A（位置 p と向き h）でコマ key の姿勢
function standPose(A,key){setRoot(A);return resolveP(clk(key))}
// 走る：A0 のコマ K0 から、A1 のコマ K1 まで（via の点を通る）。tDur 秒で着く
function planRun(o){
 setRoot(o.A0);const R0=resolveP(clk(o.K0));
 const fsd=R0.rl.fp>R0.ll.fp?'R':'L',fs=fsd==='R'?'rl':'ll',bs=fsd==='R'?'ll':'rl',F=footW(R0,fs,o.A0),Bk=footW(R0,bs,o.A0),h0=o.h0||hipsW(R0);
 setRoot(o.A1);const R1=resolveP(clk(o.K1));const es=R1.ll.p.y<R1.rl.p.y?'L':'R',E=footW(R1,es==='L'?'ll':'rl',o.A1),h1=hipsW(R1);
 const os=es==='L'?'rl':'ll',O=footW(R1,os,o.A1),end2=R1[os].p.y<.24&&O.ball.y<GY+.13?{side:es==='L'?'R':'L',ball:O.ball,h:O.h}:null;
 const pts=[h0,...(o.via||[]),h1],path=pts.length>2?smoothPath(pts):mkPath(pts),t1=o.t0+o.tDur;
 const gp=planGait({t0:o.t0,t1,h0,h1,path,first:o.first||{side:fsd,ball:F.ball,h:F.h},back:o.back||{side:fsd==='R'?'L':'R',ankle:Bk.ankle,h:Bk.h,fp:Bk.fp,tto:R0[bs].mode==='free'?0:null},
  end:{side:es,ball:E.ball,h:E.h},end2,v0:o.v0==null?1.2:o.v0,v1:o.v1,tau:o.tau||.8});
 return{gp,t0:o.t0,t1,A0:o.A0,K0:o.K0,A1:o.A1,K1:o.K1,noStart:!!o.noStart}}
function poseRun(r,t){
 if(t>=r.t1&&!r.noEnd)return standPose(r.A1,r.K1);
 if(t<=r.t0&&!r.noStart)return standPose(r.A0,r.K0);
 setRoot(t<(r.t0+r.t1)/2?r.A0:r.A1);const RG=gaitPose(r.gp,t);
 const wS=r.noStart?1:sstep((t-r.t0)/.22),wE=r.noEnd?1:sstep((r.t1-t)/.2);
 if(wS<1){const RK=standPose(r.A0,r.K0);setRoot(r.A0);const RG2=gaitPose(r.gp,t),RG0=gaitPose(r.gp,r.t0);return offR(RG2,RG0,RK,1-wS,{ll:1-wS,rl:1-wS})}
 if(wE<1){const RK=standPose(r.A1,r.K1);setRoot(r.A1);const RG2=gaitPose(r.gp,t),RG1=gaitPose(r.gp,r.t1),gp=r.gp;
  const wl=sd=>{let l=r.t1-.2;for(const o of gp.steps)if(o.side===sd&&o.t<=t)l=Math.max(l,Math.min(t,o.t+o.tc));if(gp.back.side===sd)l=Math.max(l,Math.min(t,gp.back.tTO));return l>=r.t1-1e-4?1:sstep((t-l)/(r.t1-l))};
  return offR(RG2,RG1,RK,1-wE,{ll:wl('L'),rl:wl('R')})}
 return RG}
// 打者からの受け渡し：その瞬間の骨の回転（腰は世界の向きと位置）を写し、dur 秒で今の姿勢へ混ぜる
let SNAP=null;
function snapFrom(src,t0,dur){const m={};src.traverse(o=>{if(o.isBone)m[o.name]=o.quaternion.clone()});
 let hb=null;src.traverse(o=>{if(o.isBone&&!hb&&/Hips$/.test(o.name))hb=o});
 SNAP={m,hq:hb.getWorldQuaternion(new Q()),hp:hb.getWorldPosition(new V3()),t0,dur}}
function blendSnap(t){if(!SNAP)return;const w=sstep((t-SNAP.t0)/SNAP.dur);if(w>=1){SNAP=null;return}
 for(const o of boneList){const q=SNAP.m[o.name];if(!q)continue;
  if(o===B.Hips){const pq=o.parent.getWorldQuaternion(new Q()),lq=pq.invert().multiply(SNAP.hq),lp=o.parent.worldToLocal(SNAP.hp.clone());o.quaternion.copy(lq.slerp(o.quaternion.clone(),w));o.position.copy(lp.lerp(o.position.clone(),w))}
  else o.quaternion.copy(q.clone().slerp(o.quaternion.clone(),w))}}
function show(v){if(model)model.visible=v}
const mittHand=()=>{if(opt.fielder)setFingers('Left',(f,i)=>f==='Thumb'?[-34,-16,-8][i]:[-2,0,0][i])};   // ミットの中の手：指はまっすぐ、親指は甲の側へ寄せる
function frame(R,t,look){if(look)R.look=toL(look);if(opt.fielder){R.lh.g=0;R.lh.fl=1}applyPose(R);mittHand();if(SNAP){model.updateMatrixWorld(true);blendSnap(t)}if(DQ)DQ.update()}
/* ---------- コマの列：seq=[{t,k,lift}]。値ごとの単調な3次補間（行き過ぎない）。動く足は少し浮かせる。pre＝走りから続く（腰と手は速さを保って入る） ---------- */
const KP=['hip','sp','hd','lh','rh','eb','ll','rl'];
function seqKey(seq,t,pre){const n=seq.length;if(n===1||t<=seq[0].t)return clk(seq[0].k);if(t>=seq[n-1].t)return clk(seq[n-1].k);
 let i=0;while(i<n-2&&t>=seq[i+1].t)i++;const h=seq[i+1].t-seq[i].t,u=(t-seq[i].t)/h,h00=2*u**3-3*u**2+1,h10=u**3-2*u**2+u,h01=-2*u**3+3*u**2,h11=u**3-u**2;
 const V=(j,p,k)=>seq[j].k[p][k]||0,sl=(j,p,k)=>(V(j+1,p,k)-V(j,p,k))/(seq[j+1].t-seq[j].t);
 const tan=(j,p,k)=>{if(j<=0)return pre&&(k==='x'||k==='z')&&(p==='hip'||p==='lh'||p==='rh')?sl(0,p,k):0;if(j>=n-1)return 0;const a=sl(j-1,p,k),b=sl(j,p,k);return a*b<=0?0:2/(1/a+1/b)};
 const out={};for(const p of KP){out[p]={};for(const k in seq[i].k[p])out[p][k]=h00*V(i,p,k)+h10*h*tan(i,p,k)+h01*V(i+1,p,k)+h11*h*tan(i+1,p,k)}
 if(seq[i].lift!==0)for(const f of['ll','rl']){const a=seq[i].k[f],b=seq[i+1].k[f],d=Math.hypot(b.x-a.x,b.z-a.z);if(d>5)out[f].y+=Math.sin(Math.PI*u)*clamp(.22*d,3,seq[i+1].lift===0?8:14)}
 return out}
function seqPose(A,seq,t,pre){setRoot(A);return resolveP(seqKey(seq,t,pre))}
/* ---------- 駆け抜け：A0 から走って tB に塁を全速で踏み、その先 over m で v1 まで落として K1 で止まる（途中で止まらず、歩幅も崩さない） ---------- */
function planThru(o){
 setRoot(o.A0);const R0=resolveP(clk(o.K0));
 const fsd=R0.rl.fp>R0.ll.fp?'R':'L',fs=fsd==='R'?'rl':'ll',bs=fsd==='R'?'ll':'rl',F=footW(R0,fs,o.A0),Bk=footW(R0,bs,o.A0),h0=o.h0||hipsW(R0);
 const first=o.first||{side:fsd,ball:F.ball,h:F.h},back=o.back||{side:fsd==='R'?'L':'R',ankle:Bk.ankle,h:Bk.h,fp:Bk.fp,tto:R0[bs].mode==='free'?0:null};
 const bag=o.bag.clone().setY(0),u0=bag.clone().sub(h0.clone().setY(0)).normalize(),dir=headOf(u0),rt=leftOf(dir).negate();
 const touch=bag.clone().addScaledVector(u0,-.1).addScaledVector(rt,.08).setY(GY+.08+BALLY),hB=touch.clone().addScaledVector(u0,-.24).setY(0);   // 踏む所（塁の手前寄り・ファウル側）と、その瞬間の腰
 const P1=mkPath([h0,hB]),base={t0:o.t0,t1:o.tB,path:P1,first,back,v0:o.v0==null?1.2:o.v0,tau:o.tau||.8};
 let gp1=planGait({...base,end:{side:'L',ball:touch,h:dir}});if(gp1.N!==Math.max(1,Math.round(gp1.Nn)))gp1=planGait({...base,end:{side:'R',ball:touch,h:dir}});   // 歩数を変えずに踏める方の足で
 const st=gp1.steps,last=st[st.length-1],rr=st[st.length-2],side=last.side,oth=side==='L'?'R':'L',sp=clamp(rr.v/gp1.VMAX,0,1),fpTO=-(10+50*Math.pow(sp,.7)+8),vB=gp1.vAt(o.tB-1e-3);
 const v1=o.v1==null?1.4:o.v1,A1={p:hB.clone().addScaledVector(u0,o.over||10).addScaledVector(rt,o.drift==null?.5:o.drift),h:dir};
 setRoot(A1);const R1=resolveP(clk(o.K1)),es=R1.ll.p.y<R1.rl.p.y?'L':'R',E=footW(R1,es==='L'?'ll':'rl',A1),h1=hipsW(R1);
 const os=es==='L'?'rl':'ll',O=footW(R1,os,A1),end2=R1[os].p.y<.24&&O.ball.y<GY+.13?{side:es==='L'?'R':'L',ball:O.ball,h:O.h}:null;
 const P2=mkPath([hB,h1]),Tov=2*P2.len/(vB+v1),t1=o.tB+Tov;                                  // ずっとブレーキ：平均の速さ×時間＝距離
 const gp2=planGait({t0:o.tB,t1,path:P2,v0:vB,v1,Td:Tov,tau:.7,first:{side,ball:touch,h:dir,tc:Math.max(.05,last.tc-(o.tB-last.t))},
  back:{side:oth,ankle:ankleFromBall(rr.ball,rr.h,fpTO),h:rr.h,fp:fpTO,tto:rr.t+rr.tc-o.tB},end:{side:es,ball:E.ball,h:E.h},end2});
 return{tB:o.tB,t1,A1,vB,touch,side,dir,r1:{gp:gp1,t0:o.t0,t1:o.tB,A0:o.A0,K0:o.K0,A1:o.A0,K1:o.K0,noStart:!!o.noStart,noEnd:true},r2:{gp:gp2,t0:o.tB,t1,A0:A1,K0:o.K1,A1,K1:o.K1,noStart:true}}}
const poseThru=(T,t)=>t<T.tB?poseRun(T.r1,t):poseRun(T.r2,t);
/* ---------- 滑り込み：走ってきて tTake に踏み切り、seq（踏み切りからの秒）のコマで滑る。A1＝塁の中心（＋z＝塁へ） ---------- */
function planSlide(o){const r=planRun({...o,tDur:o.tTake-o.t0,K1:o.seq[0].k,v1:null});return{r,tTake:o.tTake,A1:o.A1,seq:o.seq.map(q=>({t:o.tTake+q.t,k:q.k,lift:q.lift}))}}
const poseSlide=(Sd,t)=>t<Sd.tTake?poseRun(Sd.r,t):seqPose(Sd.A1,Sd.seq,t,true);
/* ---------- 捕球：解いた姿勢 R の左手（ミット）を、ポケットが世界の点 tw に来るように動かす（w：0＝コマのまま〜1＝球の位置） ---------- */
function frameCatch(R,t,look,tw,w){if(look)R.look=toL(look);if(opt.fielder){R.lh.g=0;R.lh.fl=1}
 if(tw&&w>0){const p0=R.lh.p.clone();R.lh.p=p0.clone().lerp(toL(tw),w);
  for(let i=0;i<3;i++){applyPose(R);model.updateMatrixWorld(true);const e=tw.clone().sub(pocketW());if(e.length()<.005)break;R.lh.p.add(toL(tw).sub(toL(tw.clone().sub(e))).multiplyScalar(w))}}
 applyPose(R);mittHand();if(SNAP){model.updateMatrixWorld(true);blendSnap(t)}if(DQ)DQ.update()}
// そのコマでの右手（球を持つ手）の位置（世界の座標）。送球の出どころ
function rhandAt(A,key){setRoot(A);const R=resolveP(clk(key));applyPose(R);model.updateMatrixWorld(true);return toW(POSE.rh)}
// そのコマでのポケットの位置（世界の座標）。送球の的を決めるのに使う
function pocketOf(A,key){setRoot(A);const R=resolveP(clk(key));R.lh.g=0;R.lh.fl=1;applyPose(R);model.updateMatrixWorld(true);return pocketW()}
API={G,get ready(){return ready},get HELM(){return HELM},ROOT,B,rs,get model(){return model},BASE,U12,U23,U3H,headOf,fromHead,leftOf,
 KEYS:{LEAD,PIVOT,READ,START,STEP2,ARRIVE,SEC,TAG,SL_TAKE,SL_DOWN,SL_BASE,SL_STOP},
 setRoot,resolveP,applyPose,gaitPose,planGait,mkPath,smoothPath,pathAt,footW,hipsW,toW,toL,standPose,planRun,poseRun,snapFrom,frame,show,
 get POSE(){return POSE},hipsWorld:()=>B.Hips.getWorldPosition(new V3()),
 FBK,RK:{OVR,HF2:[HF2_TAKE,HF2_AIR,HF2_LAND,HF2_BASE]},mirrorK,seqKey,seqPose,planThru,poseThru,planSlide,poseSlide,frameCatch,pocketOf,handOf:rhandAt,pocketW,mittN,blendR,get MITT(){return MITT1}};
