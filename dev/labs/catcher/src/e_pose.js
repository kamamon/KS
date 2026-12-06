
/* ---------- 姿勢を作る ---------- */
const OPEN={Thumb:[4,8,6],Index:[10,14,8],Middle:[11,15,9],Ring:[13,17,10],Pinky:[15,19,10]};          // 開いた手
const FIST={Thumb:[32,34,30],Index:[78,92,58],Middle:[82,92,58],Ring:[84,92,58],Pinky:[86,92,58]};      // 握りこぶし
const BALLG={Thumb:[34,30,22],Index:[26,40,26],Middle:[26,40,26],Ring:[56,66,40],Pinky:[62,72,42]};     // 球の握り（人さし指と中指を上、親指を下）
const MITTF={Thumb:[-34,-16,-8],Index:[-2,0,0],Middle:[-2,0,0],Ring:[-2,0,0],Pinky:[-2,0,0]};          // ミットの中の指（まっすぐ。親指は手の甲側へ寄せて親指の袋に入れる）
const MPC={f:.115,n:.083},RGP={f:.088,n:.033};   // MPCはミットの形を作るときにポケットの深さに合わせて決め直す。             // 球の中心：ミットのポケット、右手の握り（手首から指の向きと手のひらの向きへ）
const CLV={e0:12,k:.38,max:26,f:.5};                        // 鎖骨：腕の高さ（胸の水平面から）がe0°を超えた分のk倍だけ肩を上げる（最大max°）
const ORDER=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftShoulder','RightShoulder','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot'];
const PARENT={Spine:'Hips',Spine1:'Spine',Spine2:'Spine1',Neck:'Spine2',Head:'Neck',LeftShoulder:'Spine2',RightShoulder:'Spine2',LeftArm:'LeftShoulder',LeftForeArm:'LeftArm',LeftHand:'LeftForeArm',RightArm:'RightShoulder',RightForeArm:'RightArm',RightHand:'RightForeArm',LeftUpLeg:'Hips',LeftLeg:'LeftUpLeg',LeftFoot:'LeftLeg',RightUpLeg:'Hips',RightLeg:'RightUpLeg',RightFoot:'RightLeg'};
const LOOK=new V3(0,1.2,20);                                 // 目線の先（捕手の座標）
const POSE={mitt:new V3(),mn:new V3(0,0,1),rb:new V3(),reachL:0,reachR:0};
/* 手の向き：手のひらの向き（az, el）と、そのまわりの指先の傾き tt から、指の向き f と手のひらの向き n を作る */
function handAE(az,el,tt){const n=dirV(az,el),f0=perp(n,UPV,FWD),f=f0.clone().multiplyScalar(Math.cos(tt*D2R)).add(new V3().crossVectors(n,f0).multiplyScalar(Math.sin(tt*D2R))).normalize();return{f,n}}
function armIK(s,Sh,W,poleDir){const ra=RA[s],d=W.clone().sub(Sh),dn=d.clone().normalize(),dist=clamp(d.length(),.03,(ra.L1+ra.L2)*.999);
 const ca=clamp((ra.L1*ra.L1+dist*dist-ra.L2*ra.L2)/(2*ra.L1*dist),-1,1),pole=perp(dn,poleDir,DNV);
 const E=Sh.clone().addScaledVector(dn,ra.L1*ca).addScaledVector(pole,ra.L1*Math.sqrt(1-ca*ca)),Wr=Sh.clone().addScaledVector(dn,dist);
 return{E,W:Wr,u:E.clone().sub(Sh).normalize(),f:Wr.clone().sub(E).normalize(),pole,short:d.length()-dist}}
function elbowPole(s,Sh,W,deg){const dn=W.clone().sub(Sh).normalize(),down=perp(dn,DNV,FWD),side=perp(dn,new V3(s==='Right'?-1:1,0,0),FWD);
 const sd=side.sub(down.clone().multiplyScalar(side.dot(down))).normalize();return down.multiplyScalar(Math.cos(deg*D2R)).add(sd.multiplyScalar(Math.sin(deg*D2R))).normalize()}
function setArm(D,s,ik,hf,tf=1){const ra=RA[s],u=ik.u,f=ik.f;let r=f.clone().sub(u.clone().multiplyScalar(f.dot(u)));if(r.lengthSq()<1e-6)r=ik.pole.clone();r.normalize();
 const fl=Math.acos(clamp(u.dot(f),-1,1)),rf=r.clone().multiplyScalar(Math.cos(fl)).sub(u.clone().multiplyScalar(Math.sin(fl))).normalize();
 D[s+'Arm']=mapF(ra.du,ra.ru,u,r);const F0=mapF(ra.df,ra.rf,f,rf);
 const a=perp(f,ra.pn.clone().applyQuaternion(F0),r),b=perp(f,hf.n,r),tw=Math.atan2(new V3().crossVectors(a,b).dot(f),a.dot(b));
 D[s+'ForeArm']=new Q().setFromAxisAngle(f,tw*.55*tf).multiply(F0);D[s+'Hand']=mapF(ra.ha,ra.pn,hf.f,hf.n)}
function setFingers(s,ang){RA[s].fingers.forEach((ch,fi)=>ch.forEach((j,i)=>{const r=rs(j.k);B[j.k].quaternion.copy(r.q).multiply(r.wq.clone().invert().multiply(new Q().setFromAxisAngle(j.axis,ang(FINGERS[fi],i)*D2R)).multiply(r.wq))}))}
function applyPose(P){
 for(const o of boneList){const r=REST[o.uuid];o.quaternion.copy(r.q);o.position.copy(r.p)}
 const D={},pos={};
 D.Hips=eul(P.hip.pitch,P.hip.yaw,-P.hip.roll);
 const hipPos=rs('Hips').wp.clone().add(new V3(P.hip.x/100,P.hip.y/100,P.hip.z/100));pos.Hips=hipPos;
 const s3=eul(P.sp.p/3,P.sp.y/3,-P.sp.r/3);
 D.Spine=D.Hips.clone().multiply(s3);D.Spine1=D.Spine.clone().multiply(s3);D.Spine2=D.Spine1.clone().multiply(s3);
 const fk=b=>{const p=PARENT[b];pos[b]=pos[p].clone().add(rs(b).wp.clone().sub(rs(p).wp).applyQuaternion(D[p]))};
 fk('Spine');fk('Spine1');fk('Spine2');fk('Neck');
 // 目線：来る球・二塁などを見る（胸の向きに対する首の回転に直して、首と頭で分ける）
 {const eye=pos.Neck.clone().add(new V3(0,.2,.08).applyQuaternion(D.Spine2)),d=LOOK.clone().sub(eye).applyQuaternion(D.Spine2.clone().invert());
  const yw=clamp(Math.atan2(d.x,d.z)/D2R+P.hd.y,-88,88),cd=Math.asin(clamp(-new V3(0,0,1).applyQuaternion(D.Spine2).y,-1,1))/D2R,pt=clamp(Math.atan2(-d.y,Math.hypot(d.x,d.z))/D2R+P.hd.p,-45,Math.max(-45,Math.min(34,30-cd)));   // 顔は地面に対して30°より下を向かない（あとは目で追う）
  D.Neck=D.Spine2.clone().multiply(eul(pt*.45,yw*.45,0));D.Head=D.Neck.clone().multiply(eul(pt*.55,yw*.55,0))}
 D.LeftShoulder=D.Spine2.clone();D.RightShoulder=D.Spine2.clone();
 fk('LeftShoulder');fk('RightShoulder');fk('LeftArm');fk('RightArm');
 const Ml=new V3(P.lh.x/100,P.lh.y/100,P.lh.z/100),Mr=new V3(P.rh.x/100,P.rh.y/100,P.rh.z/100);
 // 鎖骨：腕を肩より高く上げるときは肩も一緒にすくめ上げる（腕だけを回すと脇の下の肉がつぶれる）
 {const Ut=UPV.clone().applyQuaternion(D.Spine2),Ft=new V3(0,0,1).applyQuaternion(D.Spine2),tg={Left:Ml,Right:Mr};
  for(const s of['Left','Right']){const dir=tg[s].clone().sub(pos[s+'Arm']).normalize(),e=Math.asin(clamp(dir.dot(Ut),-1,1))/D2R,ce=clamp((e-CLV.e0)*CLV.k,0,CLV.max)*(P.cw||0);if(ce<=0)continue;
   const cd=rs(s+'Arm').wp.clone().sub(rs(s+'Shoulder').wp).applyQuaternion(D.Spine2).normalize(),ax=new V3().crossVectors(cd,Ut).normalize();
   const fwd=clamp(dir.dot(Ft),0,1),ax2=new V3().crossVectors(cd,Ft).normalize();
   D[s+'Shoulder']=new Q().setFromAxisAngle(ax2,ce*CLV.f*fwd*D2R).multiply(new Q().setFromAxisAngle(ax,ce*D2R)).multiply(D.Spine2);fk(s+'Shoulder');fk(s+'Arm')}}
 // ミット（左手）と右手：球を受ける所・握る所と向きから手首の位置を逆算し、腕を2関節で合わせる
 const hl=handAE(P.lh.az,P.lh.el,P.lh.tt),Wl=Ml.clone().addScaledVector(hl.f,-MPC.f).addScaledVector(hl.n,-MPC.n);
 const ikL=armIK('Left',pos.LeftArm,Wl,elbowPole('Left',pos.LeftArm,Wl,P.eb.l));
 const hr=handAE(P.rh.az,P.rh.el,P.rh.tt),Wr=Mr.clone().addScaledVector(hr.f,-RGP.f).addScaledVector(hr.n,-RGP.n);
 const ikR=armIK('Right',pos.RightArm,Wr,elbowPole('Right',pos.RightArm,Wr,P.eb.r));
 setArm(D,'Left',ikL,hl);setArm(D,'Right',ikR,hr);
 POSE.mitt.copy(ikL.W).addScaledVector(hl.f,MPC.f).addScaledVector(hl.n,MPC.n);POSE.mn.copy(hl.n);
 POSE.rb.copy(ikR.W).addScaledVector(hr.f,RGP.f).addScaledVector(hr.n,RGP.n);POSE.reachL=ikL.short;POSE.reachR=ikR.short;
 // 足：2関節のIK（ひざの向きを指定）。足首の角度は地面に対して決める
 for(const s of['Left','Right']){const L=s==='Left'?P.ll:P.rl,ra=RA[s+'Leg'];
  const H=hipPos.clone().add(rs(s+'UpLeg').wp.clone().sub(rs('Hips').wp).applyQuaternion(D.Hips));
  const T=rs(s+'Foot').wp.clone().add(new V3(L.x/100,L.y/100,L.z/100));
  const d=T.clone().sub(H),dn=d.clone().normalize(),dist=clamp(d.length(),.05,(ra.L1+ra.L2)*.999);
  const ca=clamp((ra.L1*ra.L1+dist*dist-ra.L2*ra.L2)/(2*ra.L1*dist),-1,1),pole=perp(dn,dirV(L.k,L.ke||0),FWD);
  const Kn=H.clone().add(dn.clone().multiplyScalar(ra.L1*ca)).add(pole.clone().multiplyScalar(ra.L1*Math.sqrt(1-ca*ca))),Tp=H.clone().add(dn.clone().multiplyScalar(dist));
  const th=Kn.clone().sub(H).normalize(),sh=Tp.clone().sub(Kn).normalize();
  const at=perp(th,sh.clone().negate().add(pole.clone().multiplyScalar(.02)),pole),cf_=th.dot(sh),sf_=-sh.dot(at),as=th.clone().multiplyScalar(sf_).add(at.clone().multiplyScalar(cf_)).normalize();
  D[s+'UpLeg']=mapF(ra.dt,ra.rt,th,at);D[s+'Leg']=mapF(ra.ds,ra.rsh,sh,perp(sh,as,pole));D[s+'Foot']=eul(-L.fp,L.fy,s==='Left'?L.fr:-L.fr)}
 for(const bn of ORDER){if(!B[bn]||!D[bn])continue;const r=rs(bn),pk=PARENT[bn];
  const Dp=pk?D[pk]:new Q(),Qwp=pk?rs(pk).wq:r.wq.clone().multiply(r.q.clone().invert());
  B[bn].quaternion.copy(Qwp.clone().invert().multiply(Dp.clone().invert()).multiply(D[bn]).multiply(Qwp).multiply(r.q))}
 // 指：左手はミットの中でほぼまっすぐ。右手は握りの値で開く〜握る、球を持っている間は球の握り
 setFingers('Left',(f,i)=>MITTF[f][i]);
 {const g=clamp(P.rh.g/100,0,1),bh=P.bh||0;setFingers('Right',(f,i)=>{const a=OPEN[f][i]+(FIST[f][i]-OPEN[f][i])*g;return a+(BALLG[f][i]-a)*bh})}
 const hp=B.Hips.parent;model.updateMatrixWorld(true);
 B.Hips.position.copy(hipPos.clone().applyMatrix4(model.matrixWorld).applyMatrix4(new THREE.Matrix4().copy(hp.matrixWorld).invert()));
}
const toW=v=>model.localToWorld(v.clone()),toL=v=>model.worldToLocal(v.clone());
