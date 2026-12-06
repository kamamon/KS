
/* ---------- 姿勢を作る（人の関節の可動域を守る） ----------
   手と足は「向きを空間に直接置く」のではなく、前腕・すねに対する関節の角度で決める。
   ・足首：すねに対して背屈30°・底屈50°・内がえし20°・外がえし15°・足の内外転15°まで。地面に着いた足で背屈が足りないときは、母指球を残してかかとを上げる
   ・ひざ：蝶番（横や後ろへは曲がらない）。お皿の向きはつま先の向き（外へ最大20°）
   ・股関節の回旋：つま先（＝お皿）の向きが骨盤に対して内へ40°・外へ55°まで
   ・前腕と手首：前腕の回内外（中間位＝親指が上）・手首の掌屈/背屈・橈屈/尺屈で決める
   ・首：左右75°、上60°、下45°まで */
const OPEN={Thumb:[8,10,8],Index:[12,16,10],Middle:[13,17,11],Ring:[15,19,12],Pinky:[17,21,12]};      // 力を抜いて少し曲げた手
const FIST={Thumb:[32,34,30],Index:[78,92,58],Middle:[82,92,58],Ring:[84,92,58],Pinky:[86,92,58]};   // 握りこぶし
const FLAT={Thumb:[-6,0,0],Index:[0,0,0],Middle:[0,0,0],Ring:[0,0,0],Pinky:[0,0,0]};                 // 伸ばした手（ヘッドスライディングでベースに触れる）
const CLV={e0:12,k:.38,max:26,f:.5};                        // 鎖骨：腕の高さ（胸の水平面から）がe0°を超えた分のk倍だけ肩を上げる（最大max°）
const HC=.055;                                              // 手の位置は手のひらの中心（手首から指の方へ5.5cm）
const JL={df:30,pf:50,abd:15,inv:20,ev:15,toe:55,ir:40,er:55,kout:20,neckY:75,neckUp:60,neckDn:45,spY:40,spR:30};
const ORDER=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftShoulder','RightShoulder','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot'];
const PARENT={Spine:'Hips',Spine1:'Spine',Spine2:'Spine1',Neck:'Spine2',Head:'Neck',LeftShoulder:'Spine2',RightShoulder:'Spine2',LeftArm:'LeftShoulder',LeftForeArm:'LeftArm',LeftHand:'LeftForeArm',RightArm:'RightShoulder',RightForeArm:'RightArm',RightHand:'RightForeArm',LeftUpLeg:'Hips',LeftLeg:'LeftUpLeg',LeftFoot:'LeftLeg',RightUpLeg:'Hips',RightLeg:'RightUpLeg',RightFoot:'RightLeg'};
const POSE={lh:new V3(),rh:new V3(),reachL:0,reachR:0,ankle:{}};
const hv=(h,el=0)=>new V3(Math.sin(h*D2R)*Math.cos(el*D2R),Math.sin(el*D2R),Math.cos(h*D2R)*Math.cos(el*D2R));   // 向き（＋で左＝+x）と上下
const wrapA=a=>{while(a>180)a-=360;while(a<-180)a+=360;return a};
/* 足首から母指球まで（休めの足で前へ13.1cm・下へ10.7cm）。モデルの座標で */
const FAf=.131,FAu=.107,BALLY=.042;
function ankleFromBallM(b,yaw,pitch){const a=-pitch*D2R,f=hv(yaw);return b.clone().addScaledVector(f,-FAf*Math.cos(a)+FAu*Math.sin(a)).add(new V3(0,FAf*Math.sin(a)+FAu*Math.cos(a),0))}
function ballFromAnkleM(an,yaw,pitch){const a=-pitch*D2R,f=hv(yaw);return an.clone().addScaledVector(f,FAf*Math.cos(a)-FAu*Math.sin(a)).add(new V3(0,-(FAf*Math.sin(a)+FAu*Math.cos(a)),0))}
/* 脚の2関節IK：ひざは pole の側へ曲がる（蝶番）。th 太もも、sh すね、at お皿の向き、as すねの前の向き */
function legIK(s,H,T,poleDir){const ra=RA[s+'Leg'],d=T.clone().sub(H),dn=d.clone().normalize(),dist=clamp(d.length(),.05,(ra.L1+ra.L2)*.999);
 const ca=clamp((ra.L1*ra.L1+dist*dist-ra.L2*ra.L2)/(2*ra.L1*dist),-1,1),pole=perp(dn,poleDir,FWD);
 const Kn=H.clone().add(dn.clone().multiplyScalar(ra.L1*ca)).add(pole.clone().multiplyScalar(ra.L1*Math.sqrt(1-ca*ca))),Tp=H.clone().add(dn.clone().multiplyScalar(dist));
 const th=Kn.clone().sub(H).normalize(),sh=Tp.clone().sub(Kn).normalize();
 const at=perp(th,sh.clone().negate().add(pole.clone().multiplyScalar(.02)),pole),cf_=th.dot(sh),sf_=-sh.dot(at),as=th.clone().multiplyScalar(sf_).add(at.clone().multiplyScalar(cf_)).normalize();
 return{Kn,Tp,th,sh,at,as,pole,short:d.length()-dist}}
/* すねに対する足首の角度（背屈＋）と足の内外転（外向き＋） */
function ankleRel(s,sh,as,f){const sg=s==='Left'?1:-1,up=sh.clone().negate(),lat=new V3().crossVectors(as,up);
 const df=Math.asin(clamp(f.dot(up),-1,1))/D2R,fp=f.clone().addScaledVector(up,-f.dot(up)),ab=Math.atan2(fp.dot(lat),fp.dot(as))/D2R;return{df,abOut:-sg*ab,up,lat}}
/* 足の向きを足首の可動域の中へ入れる */
function ankleClamp(s,sh,as,q){const sg=s==='Left'?1:-1,f=FWD.clone().applyQuaternion(q),u=UPV.clone().applyQuaternion(q),a=ankleRel(s,sh,as,f);
 const df=clamp(a.df,-JL.pf,JL.df),ab=-sg*clamp(a.abOut,-JL.abd,JL.abd);
 const f2=as.clone().multiplyScalar(Math.cos(ab*D2R)).addScaledVector(a.lat,Math.sin(ab*D2R)).multiplyScalar(Math.cos(df*D2R)).addScaledVector(a.up,Math.sin(df*D2R)).normalize();
 const n0=a.up.clone().addScaledVector(f2,-a.up.dot(f2)).normalize();let u2=u.clone().addScaledVector(f2,-u.dot(f2));if(u2.lengthSq()<1e-8)u2=n0.clone();u2.normalize();
 const rot=Math.atan2(new V3().crossVectors(n0,u2).dot(f2),n0.dot(u2))/D2R,inv=clamp(-sg*rot,-JL.ev,JL.inv);   // 内がえし＋
 u2=n0.clone().applyAxisAngle(f2,-sg*inv*D2R);return{q:mapF(FWD,UPV,f2,u2),df,f:f2}}
/* 脚を決める。L.mode 'plant'：母指球を地面に固定（背屈が足りなければかかとを上げる）/ 'free'：足首を目標へ */
function solveLeg(D,s,hipPos,hipYaw,L){const ra=RA[s+'Leg'],sg=s==='Left'?1:-1;
 const H=hipPos.clone().add(rs(s+'UpLeg').wp.clone().sub(rs('Hips').wp).applyQuaternion(D.Hips));
 const plant=L.mode==='plant'&&!!L.ball;
 const rel=wrapA(L.fy-hipYaw),relC=plant?(sg>0?clamp(rel,-JL.ir,JL.er):clamp(rel,-JL.er,JL.ir)):rel,yaw=hipYaw+relC;   // 立っている脚：つま先（＝ひざのお皿）の向きは股関節の回旋の範囲
 const pole=hv(yaw+sg*(plant?clamp(L.k||0,-10,JL.kout):clamp(L.k||0,-30,160)),clamp(L.ke||0,-85,85));
 let pitch=L.fp,ik,T;
 if(plant){for(let it=0;it<7;it++){T=ankleFromBallM(L.ball,yaw,pitch);ik=legIK(s,H,T,pole);
   const a=ankleRel(s,ik.sh,ik.as,hv(yaw,pitch));if(a.df>JL.df+.3)pitch=Math.max(-60,pitch-(a.df-JL.df));else if(a.df<-JL.pf-.3)pitch=Math.min(0,pitch+(-JL.pf-a.df));
   else if(ik.short>.003&&pitch>-62&&a.df>-JL.pf+1)pitch=Math.max(-62,pitch-Math.min(12,ik.short/.003,a.df+JL.pf-.5));else break}T=ankleFromBallM(L.ball,yaw,pitch);ik=legIK(s,H,T,pole)}   // 届かないときは、かかとを上げて（底屈して）脚を長く使う
 else{T=L.p;ik=legIK(s,H,T,pole)}
 const fc=ankleClamp(s,ik.sh,ik.as,eul(-pitch,yaw,sg*(L.fr||0)));
 D[s+'UpLeg']=mapF(ra.dt,ra.rt,ik.th,ik.at);D[s+'Leg']=mapF(ra.ds,ra.rsh,ik.sh,perp(ik.sh,ik.as,ik.pole));D[s+'Foot']=fc.q;
 // つま先：母指球が地面にあってかかとが上がるときは指の付け根で曲げて地面に沿わせる（55°まで）
 let tb=L.toe;if(tb==null){const fpA=Math.asin(clamp(-fc.f.y,-1,1))/D2R,ball=ik.Tp.clone().add(rs(s+'ToeBase').wp.clone().sub(rs(s+'Foot').wp).applyQuaternion(fc.q));
  tb=(L.mode==='plant'||ball.y<.075)&&fpA>0?clamp(fpA-2,0,JL.toe):0}
 POSE.ankle[s]={df:fc.df,short:ik.short};return clamp(tb,0,JL.toe)}
/* 腕の2関節IK */
function armIK(s,Sh,W,poleDir){const ra=RA[s],d=W.clone().sub(Sh),dn=d.clone().normalize(),dist=clamp(d.length(),.03,(ra.L1+ra.L2)*.999);
 const ca=clamp((ra.L1*ra.L1+dist*dist-ra.L2*ra.L2)/(2*ra.L1*dist),-1,1),pole=perp(dn,poleDir,DNV);
 const E=Sh.clone().addScaledVector(dn,ra.L1*ca).addScaledVector(pole,ra.L1*Math.sqrt(1-ca*ca)),Wr=Sh.clone().addScaledVector(dn,dist);
 return{E,W:Wr,u:E.clone().sub(Sh).normalize(),f:Wr.clone().sub(E).normalize(),pole,short:d.length()-dist}}
/* 手の向き：前腕に対して決める。中間位（pr=0）は親指が上で手のひらが体の内側。pr＋で回内、wf＋で掌屈、wd＋で尺屈 */
function handOf(s,ik,H){const sg=s==='Left'?1:-1,ua=ik.u,fa=ik.f;
 let hx=new V3().crossVectors(ua,fa);const bend=hx.length(),hx2=new V3().crossVectors(ua,ik.pole.clone().negate()).normalize();
 hx=bend>.3?hx.normalize():hx.multiplyScalar(bend/.3).add(hx2.multiplyScalar(1-bend/.3)).normalize();
 let n=perp(fa,hx.multiplyScalar(sg),UPV);n.applyAxisAngle(fa,clamp(H.pr||0,-85,85)*sg*D2R);
 const thumb=new V3().crossVectors(fa,n).multiplyScalar(-sg).normalize(),wf=clamp(H.wf||0,-60,70)*D2R,wd=clamp(H.wd||0,-20,30)*D2R;
 let f=fa.clone().multiplyScalar(Math.cos(wf)).addScaledVector(n,Math.sin(wf)).normalize();
 f=f.multiplyScalar(Math.cos(wd)).addScaledVector(thumb,-Math.sin(wd)).normalize();
 return{f,n:perp(f,n,thumb)}}
function setArm(D,s,ik,hf,tf=1){const ra=RA[s],u=ik.u,f=ik.f;let r=f.clone().sub(u.clone().multiplyScalar(f.dot(u)));if(r.lengthSq()<1e-6)r=ik.pole.clone();r.normalize();
 const fl=Math.acos(clamp(u.dot(f),-1,1)),rf=r.clone().multiplyScalar(Math.cos(fl)).sub(u.clone().multiplyScalar(Math.sin(fl))).normalize();
 D[s+'Arm']=mapF(ra.du,ra.ru,u,r);const F0=mapF(ra.df,ra.rf,f,rf);
 const a=perp(f,ra.pn.clone().applyQuaternion(F0),r),b=perp(f,hf.n,r),tw=Math.atan2(new V3().crossVectors(a,b).dot(f),a.dot(b));
 D[s+'ForeArm']=new Q().setFromAxisAngle(f,tw*.6*tf).multiply(F0);D[s+'Hand']=mapF(ra.ha,ra.pn,hf.f,hf.n)}
function setFingers(s,ang){RA[s].fingers.forEach((ch,fi)=>ch.forEach((j,i)=>{const r=rs(j.k);B[j.k].quaternion.copy(r.q).multiply(r.wq.clone().invert().multiply(new Q().setFromAxisAngle(j.axis,ang(FINGERS[fi],i)*D2R)).multiply(r.wq))}))}
/* 腰・上半身の回転と、肩・首の位置（順運動学） */
function trunk(hip,sp){const D={},pos={};
 D.Hips=eul(hip.pitch,hip.yaw,-hip.roll);pos.Hips=rs('Hips').wp.clone().add(new V3(hip.x/100,hip.y/100,hip.z/100));
 const s3=eul(sp.p/3,clamp(sp.y,-JL.spY,JL.spY)/3,-clamp(sp.r,-JL.spR,JL.spR)/3);D.Spine=D.Hips.clone().multiply(s3);D.Spine1=D.Spine.clone().multiply(s3);D.Spine2=D.Spine1.clone().multiply(s3);
 const fk=b=>{const p=PARENT[b];pos[b]=pos[p].clone().add(rs(b).wp.clone().sub(rs(p).wp).applyQuaternion(D[p]))};
 fk('Spine');fk('Spine1');fk('Spine2');fk('Neck');D.LeftShoulder=D.Spine2.clone();D.RightShoulder=D.Spine2.clone();
 fk('LeftShoulder');fk('RightShoulder');fk('LeftArm');fk('RightArm');return{D,pos,fk}}
/* 肘の向き：腕を下げているときは後ろ、前や上へ伸ばしているときは下。eb＋で外へ回す */
function elbowDir(s,Sh,p,Dc,eb){const sg=s==='Left'?1:-1,cf=FWD.clone().applyQuaternion(Dc),cu=UPV.clone().applyQuaternion(Dc),dn=p.clone().sub(Sh).normalize();
 const a=clamp(.5+dn.dot(cf)+dn.dot(cu),0,1),base=cu.clone().multiplyScalar(-a).addScaledVector(cf,-(1-a));
 return perp(dn,base.lengthSq()<1e-6?cf.clone().negate():base.normalize(),cf.clone().negate()).applyAxisAngle(dn,clamp(eb||0,-30,90)*sg*D2R)}
/* コマの数値 → 解いた姿勢（モデルの座標） */
function resolveP(P){const R={hip:{...P.hip},sp:{...P.sp},hd:{...P.hd},cw:1,look:LOOK.clone()},T=trunk(P.hip,P.sp);
 for(const s of['l','r']){const H=P[s+'h'],p=new V3(H.x/100,H.y/100,H.z/100),Sd=s==='l'?'Left':'Right';
  R[s+'h']={p,pole:elbowDir(Sd,T.pos[Sd+'Arm'],p,T.D.Spine2,P.eb[s]),pr:H.pr||0,wf:H.wf||0,wd:H.wd||0,g:H.g,fl:H.fl||0}}
 for(const s of['l','r']){const L=P[s+'l'],an=rs(s==='l'?'LeftFoot':'RightFoot').wp.clone().add(new V3(L.x/100,L.y/100,L.z/100)),b=ballFromAnkleM(an,L.fy,L.fp);
  let mode='free',ball=null;if(L.fp>-48&&L.fp<5){if(b.y<.075){mode='plant';ball=b.setY(BALLY)}else if(b.y>.1&&b.y<.16){mode='plant';ball=b.setY(.08+BALLY)}}   // 地面（またはベースの上）に着いた足
  R[s+'l']={mode,p:an,ball,fp:L.fp,fy:L.fy,fr:L.fr||0,k:L.k||0,ke:L.ke||0,toe:null}}
 return R}
const lerpN=(a,b,w)=>a+(b-a)*w,lerpV=(a,b,w)=>a.clone().lerp(b,w),lerpD=(a,b,w)=>{const v=a.clone().lerp(b,w);return v.lengthSq()<1e-6?b.clone():v.normalize()};
/* 解いた姿勢どうしを混ぜる。wf は足 */
function blendR(A,Bp,w,wf=w){if(w<=0&&wf<=0)return A;if(w>=1&&wf>=1)return Bp;const R={cw:lerpN(A.cw,Bp.cw,w),look:lerpV(A.look,Bp.look,w)};
 R.hip={};for(const k in A.hip)R.hip[k]=lerpN(A.hip[k],Bp.hip[k],w);R.sp={};for(const k in A.sp)R.sp[k]=lerpN(A.sp[k],Bp.sp[k],w);R.hd={};for(const k in A.hd)R.hd[k]=lerpN(A.hd[k],Bp.hd[k],w);
 for(const s of['lh','rh']){const a=A[s],b=Bp[s];R[s]={p:lerpV(a.p,b.p,w),pole:lerpD(a.pole,b.pole,w),pr:lerpN(a.pr,b.pr,w),wf:lerpN(a.wf,b.wf,w),wd:lerpN(a.wd,b.wd,w),g:lerpN(a.g,b.g,w),fl:lerpN(a.fl||0,b.fl||0,w)}}
 for(const s of['ll','rl']){const a=A[s],b=Bp[s],m=wf<.5?a:b,ball=a.ball&&b.ball?lerpV(a.ball,b.ball,wf):m.ball;
  R[s]={mode:a.mode===b.mode?a.mode:m.mode,p:lerpV(a.p,b.p,wf),ball,fp:lerpN(a.fp,b.fp,wf),fy:a.fy+wrapA(b.fy-a.fy)*wf,fr:lerpN(a.fr,b.fr,wf),k:lerpN(a.k||0,b.k||0,wf),ke:lerpN(a.ke||0,b.ke||0,wf),toe:a.toe==null&&b.toe==null?null:lerpN(a.toe||0,b.toe||0,wf)}}
 return R}
const LOOK=new V3(0,1.6,10);                                 // 目線の先（モデルの座標）
function applyPose(R){
 for(const o of boneList){const r=REST[o.uuid];o.quaternion.copy(r.q);o.position.copy(r.p)}
 const T=trunk(R.hip,R.sp),D=T.D,pos=T.pos,fk=T.fk,hipPos=pos.Hips;
 // 目線（首と頭で分ける。左右75°・上60°・下45°まで、顔は地面に対して30°より下を向かない）
 {const eye=pos.Neck.clone().add(new V3(0,.2,.08).applyQuaternion(D.Spine2)),d=R.look.clone().sub(eye).applyQuaternion(D.Spine2.clone().invert());
  const yw=clamp(Math.atan2(d.x,Math.max(d.z,.3*Math.abs(d.x)))/D2R+R.hd.y,-JL.neckY,JL.neckY),cd=Math.asin(clamp(-new V3(0,0,1).applyQuaternion(D.Spine2).y,-1,1))/D2R;
  const pt=clamp(Math.atan2(-d.y,Math.hypot(d.x,d.z))/D2R+R.hd.p,-JL.neckUp,Math.max(-JL.neckUp,Math.min(JL.neckDn,30-cd)));
  D.Neck=D.Spine2.clone().multiply(eul(pt*.45,yw*.45,0));D.Head=D.Neck.clone().multiply(eul(pt*.55,yw*.55,0))}
 // 鎖骨：腕を肩より高く上げるときは肩も一緒にすくめ上げる
 {const Ut=UPV.clone().applyQuaternion(D.Spine2),Ft=new V3(0,0,1).applyQuaternion(D.Spine2),tg={Left:R.lh.p,Right:R.rh.p};
  for(const s of['Left','Right']){const dir=tg[s].clone().sub(pos[s+'Arm']).normalize(),e=Math.asin(clamp(dir.dot(Ut),-1,1))/D2R,ce=clamp((e-CLV.e0)*CLV.k,0,CLV.max)*(R.cw||0);if(ce<=0)continue;
   const cd=rs(s+'Arm').wp.clone().sub(rs(s+'Shoulder').wp).applyQuaternion(D.Spine2).normalize(),ax=new V3().crossVectors(cd,Ut).normalize();
   const fwd=clamp(dir.dot(Ft),0,1),ax2=new V3().crossVectors(cd,Ft).normalize();
   D[s+'Shoulder']=new Q().setFromAxisAngle(ax2,ce*CLV.f*fwd*D2R).multiply(new Q().setFromAxisAngle(ax,ce*D2R)).multiply(D.Spine2);fk(s+'Shoulder');fk(s+'Arm')}}
 // 腕：手のひらの中心の位置へ。手の向きは前腕に対して（手首・前腕の可動域の中）
 for(const[s,k]of[['Left','lh'],['Right','rh']]){const H=R[k],Sh=pos[s+'Arm'];let ik,hf,dir=H.p.clone().sub(Sh).normalize();
  for(let it=0;it<3;it++){ik=armIK(s,Sh,H.p.clone().addScaledVector(dir,-HC),H.pole);hf=handOf(s,ik,H);dir=hf.f}
  setArm(D,s,ik,hf);POSE[k].copy(ik.W).addScaledVector(hf.f,HC);POSE[s==='Left'?'reachL':'reachR']=ik.short}
 // 脚
 const toes={Left:solveLeg(D,'Left',hipPos,R.hip.yaw,R.ll),Right:solveLeg(D,'Right',hipPos,R.hip.yaw,R.rl)};
 for(const bn of ORDER){if(!B[bn]||!D[bn])continue;const r=rs(bn),pk=PARENT[bn];
  const Dp=pk?D[pk]:new Q(),Qwp=pk?rs(pk).wq:r.wq.clone().multiply(r.q.clone().invert());
  B[bn].quaternion.copy(Qwp.clone().invert().multiply(Dp.clone().invert()).multiply(D[bn]).multiply(Qwp).multiply(r.q))}
 for(const s of['Left','Right']){const k=s+'ToeBase';if(!B[k]||!toes[s])continue;const r=rs(k);B[k].quaternion.copy(r.q).multiply(r.wq.clone().invert().multiply(new Q().setFromAxisAngle(new V3(1,0,0),-toes[s]*D2R)).multiply(r.wq))}
 // 指：握り（0開く〜100握る）。fl＝1で指を伸ばす
 for(const[s,k]of[['Left','lh'],['Right','rh']]){const g=clamp(R[k].g/100,0,1),fl=clamp(R[k].fl||0,0,1);setFingers(s,(f,i)=>{const a=OPEN[f][i]+(FIST[f][i]-OPEN[f][i])*g;return a+(FLAT[f][i]-a)*fl})}
 const hp=B.Hips.parent;model.updateMatrixWorld(true);
 B.Hips.position.copy(hipPos.clone().applyMatrix4(model.matrixWorld).applyMatrix4(new THREE.Matrix4().copy(hp.matrixWorld).invert()));
}
const toW=v=>model.localToWorld(v.clone()),toL=v=>model.worldToLocal(v.clone());
