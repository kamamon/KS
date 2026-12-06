
/* ---------- 走り（実際の疾走の関節角度から） ----------
   脚の角度は骨盤に対する股関節の屈曲（＋）/伸展（−）とひざの屈曲、すねに対する足首の背屈（＋）/底屈（−）で決める。
   最高速の目安：着地 股関節36°（骨盤の前傾12°を引いて太ももは鉛直から前へ24°）・ひざ20°・足首−6°、
   離地 股関節−14°（太ももは後ろへ26°）・ひざ14°・足首−30°、遊脚の最大 股関節80°（もも上げ）・ひざ125°（かかとの引きつけ）。
   加速の初めは体が前へ倒れ、着地は体の真下、離地で脚を後ろへ長く押す（接地時間が長い）。
   1) 着地と離地の脚の形から「母指球が腰の前（後ろ）何cmにあるか」と「腰の高さ」を出し、接地時間＝その距離÷速さ
   2) 着いている足は母指球を固定し、足首の背屈→底屈の流れに合わせてかかとを上げる（すねとの角度は可動域の中）
   3) 浮いている足は股関節・ひざ・足首の角度の時間変化で動かす（離地→かかとをお尻へ→ももを上げる→下ろして着地）
   4) 腰の高さは着地中は脚の形から、空中は放物線。骨盤は前傾し、遊脚側の腰が前へ回る。肩は逆へ回る
   5) 腕は肩の屈曲（前55°）・伸展（後ろ40°）とひじの角度で振り、反対の脚のもも上げと同じ時に一番前 */
const FA=new V3(FAf,-FAu,0);
const HIPDROP=.086,GRAVG=9.8;
function mkPath(pts){const P=[pts[0].clone().setY(0)];for(let i=1;i<pts.length;i++){const p=pts[i].clone().setY(0);if(p.distanceTo(P[P.length-1])>1e-4)P.push(p)}
 const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+P[i].distanceTo(P[i-1]));const len=L[L.length-1];
 const hd=[];for(let i=0;i<P.length-1;i++){const d=P[i+1].clone().sub(P[i]);hd.push(Math.atan2(d.x,d.z))}if(!hd.length)hd.push(0);
 const hAt=s=>{let i=0;while(i<L.length-2&&L[i+1]<s)i++;return hd[Math.min(i,hd.length-1)]};
 const K=L.map(s=>{const a=Math.max(0,s-.6),b=Math.min(len,s+.6);if(b-a<.05)return 0;let dh=hAt(b)-hAt(a);while(dh>Math.PI)dh-=2*Math.PI;while(dh<-Math.PI)dh+=2*Math.PI;return dh/(b-a)});
 return{P,L,len,K}}
const subPath=(full,s0,s1)=>({base:full,off:s0,len:s1-s0});
function smoothPath(ctrl,step=.1){const c=new THREE.CatmullRomCurve3(ctrl.map(p=>new V3(p.x,0,p.z)),false,'centripetal');const n=Math.max(8,Math.ceil(c.getLength()/step));return mkPath(c.getSpacedPoints(n))}
function pathAt(pa,s){if(pa.base)return pathAt(pa.base,s+pa.off);const{P,L,len,K}=pa;if(s<=0){const t=P[1].clone().sub(P[0]).normalize();return{p:P[0].clone().addScaledVector(t,s),t,k:0}}
 if(s>=len){const n=P.length,t=P[n-1].clone().sub(P[n-2]).normalize();return{p:P[n-1].clone().addScaledVector(t,s-len),t,k:0}}
 let lo=0,hi=L.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(L[m]<=s)lo=m;else hi=m}
 const u=(s-L[lo])/(L[hi]-L[lo]||1),p=P[lo].clone().lerp(P[hi],u),t=P[hi].clone().sub(P[lo]).normalize();
 return{p,t,k:K[lo]+(K[hi]-K[lo])*u}}
const sstep=u=>{u=clamp(u,0,1);return u*u*(3-2*u)},lerp=(a,b,u)=>a+(b-a)*u,lerpA=(a,b,u)=>a+wrapA(b-a)*u;   // 角度は近い方へ回って補間
/* 世界の座標での足：母指球⇔足首（向きは世界の角度） */
function ankleFromBall(b,h,fp){const a=-fp*D2R,f=fromHead(h);return b.clone().addScaledVector(f,-FAf*Math.cos(a)+FAu*Math.sin(a)).add(new V3(0,FAf*Math.sin(a)+FAu*Math.cos(a),0))}
function ballFromAnkle(an,h,fp){const a=-fp*D2R,f=fromHead(h);return an.clone().addScaledVector(f,FAf*Math.cos(a)-FAu*Math.sin(a)).add(new V3(0,-(FAf*Math.sin(a)+FAu*Math.cos(a)),0))}
/* 体幹：前傾（加速で大きく）と骨盤の前傾 */
const leanAt=sp=>G.lean+(G.lean0-G.lean)*Math.pow(1-sp,.7),pelvAt=sp=>G.tilt+.45*(leanAt(sp)-G.lean);
/* 速さの割合 sp に対する、着地・離地・遊脚の関節角度（股関節は骨盤に対して） */
// b：止まるためのブレーキ（0〜1）。体を起こし、足を腰の前へ着いて地面を前へ押す
function cfgAt(sp,b=0){const e=Math.pow(sp,.6);return{hipTD:lerp(lerp(28,G.hipTD,sp),40,b),kTD:lerp(lerp(42,20,sp),20,b),dfTD:-6,hipTO:lerp(lerp(-11,G.hipTO,sp),-8,b),kTO:lerp(9,14,sp),pfTO:lerp(lerp(22,30,sp),15,b),hipMax:lerp(66,G.knee,e),kMax:lerp(90,G.kick,e),pelv:lerp(pelvAt(sp),5,b)}}
/* 太ももの鉛直からの角度 th（前＋）とひざの屈曲 k → 足首の位置（腰の関節から前へ x、上へ y） */
function legSag(th,k){const L1=RA.LeftLeg.L1,L2=RA.LeftLeg.L2;return{x:L1*Math.sin(th*D2R)+L2*Math.sin((th-k)*D2R),y:-(L1*Math.cos(th*D2R)+L2*Math.cos((th-k)*D2R)),tilt:th-k}}
function ballOff(p){const a=-p*D2R;return{x:FAf*Math.cos(a)-FAu*Math.sin(a),y:-(FAf*Math.sin(a)+FAu*Math.cos(a))}}
function contactGeom(hip,k,df,pelv){const th=hip-pelv,L=legSag(th,k),pitch=L.tilt+df,b=ballOff(pitch);return{ballX:L.x+b.x,hj:-(L.y+b.y)+BALLY,pitch,th}}
const VMAX=8.8;
/* ---------- 走りの計画 ----------
   spec: {t0,t1,path,v0,v1,tau, first:{side,ball,h}（t0に着地した足）, back:{side,ankle,h,fp,tto}（離れる足）, end/end2, look} */
function planGait(spec){const PA=spec.path,S=PA.len,t0=spec.t0,t1=spec.t1,T=t1-t0,dt=1/240;
 const cadAt=v=>G.cad*(.62+.38*clamp(v/VMAX,0,1));
 const tau=spec.tau||.9,v0=spec.v0||0,v1=spec.v1==null?-1:spec.v1,Td=Math.min(1,T*.3);
 const vel=(vm,t)=>{const a=1-(1-Math.min(1,v0/vm))*Math.exp(-(t-t0)/tau);let d=1;if(v1>=0){const u=sstep((t-(t1-Td))/Td);d=1-u*(1-v1/vm)}return vm*a*d};
 const dist=vm=>{let s=0;for(let t=t0;t<t1;t+=dt)s+=vel(vm,t+dt/2)*dt;return s};
 let lo=.5,hi=25;for(let i=0;i<40;i++){const m=(lo+hi)/2;if(dist(m)<S)lo=m;else hi=m}const vm=(lo+hi)/2;
 const NT=Math.ceil(T/dt)+1,sT=new Float32Array(NT),vT=new Float32Array(NT),phT=new Float32Array(NT);
 {let s=0,ph=0;for(let i=0;i<NT;i++){const t=t0+i*dt,v=vel(vm,t);sT[i]=s;vT[i]=v;phT[i]=ph;s+=v*dt;ph+=cadAt(v)*dt}const k=S/sT[NT-1];for(let i=0;i<NT;i++)sT[i]*=k}
 const idx=t=>clamp((t-t0)/dt,0,NT-1.001),tab=(A,t)=>{const f=idx(t),i=Math.floor(f),u=f-i;return A[i]+(A[i+1]-A[i])*u};
 const brk=t=>v1>=0?sstep((t-(t1-Td))/Td):0;
 const sAt=t=>t<t0?(t-t0)*v0:t>t1?S+(t-t1)*Math.max(v1,0):tab(sT,t),vAt=t=>t<t0?v0:t>t1?Math.max(v1,0):tab(vT,t);
 // 最後の一歩の着地の時刻：コマの足の位置（腰に対して）と、その速さでの着地の脚の形から逆算（着地は腰の前、体が足の上を通り過ぎてからコマになる）
 let tE=t1;if(spec.end){const vE=Math.max(vAt(t1-1e-3),.6),C=cfgAt(clamp(vE/VMAX,0,1),brk(t1)),gT=contactGeom(C.hipTD,C.kTD,C.dfTD,C.pelv),pe=pathAt(PA,S),rel=spec.end.ball.clone().sub(pe.p).setY(0).dot(pe.t);tE=t1-clamp((gT.ballX-rel)/vE,0,.12)}
 // もう一方の足も着いて終わるとき：その足の着地の時刻も、足の位置と着地の脚の形から決める
 let tE2=null;if(spec.end&&spec.end2){const pe=pathAt(PA,S),sB=S+spec.end2.ball.clone().sub(pe.p).setY(0).dot(pe.t);
  const f=t=>{const v=Math.max(vAt(t),.6),C=cfgAt(clamp(v/VMAX,0,1),brk(t));return sAt(t)+contactGeom(C.hipTD,C.kTD,C.dfTD,C.pelv).ballX-sB};
  let a=t0+.1,b=tE-.12;if(b>a){if(f(b)<=0)tE2=b;else if(f(a)>=0)tE2=a;else{for(let i=0;i<30;i++){const m=(a+b)/2;if(f(m)<0)a=m;else b=m}tE2=(a+b)/2}}}
 const other=s=>s==='L'?'R':'L',Nn=tab(phT,tE);let N=Math.max(1,Math.round(Nn));
 if(spec.end){const want=spec.end.side,sideOf=k=>k%2?other(spec.first.side):spec.first.side;if(sideOf(N)!==want)N+=(N+1-Nn<Nn-(N-1)||N<=1)?1:-1;if(N<1)N=1}else N=Math.max(1,Math.floor(Nn+1e-6));
 const tOfPh=ph=>{let a=0,b=NT-1;while(b-a>1){const m=(a+b)>>1;if(phT[m]<=ph)a=m;else b=m}const u=(ph-phT[a])/((phT[b]-phT[a])||1);return t0+(a+u)*dt};
 const scale=spec.end?(tE2!=null&&N>=2?tab(phT,tE2)/(N-1):Nn/N):1;
 const geo=(v,b=0)=>{const sp=clamp(v/VMAX,0,1),C=cfgAt(sp,b),gTD=contactGeom(C.hipTD,C.kTD,C.dfTD,C.pelv),gTO=contactGeom(C.hipTO,C.kTO,-C.pfTO,C.pelv);return{sp,C,gTD,gTO}};
 const steps=[{side:spec.first.side,t:t0,ball:spec.first.ball.clone(),h:spec.first.h}];
 const place=(t,side)=>{const v=vAt(t),g=geo(v,brk(t)),pa=pathAt(PA,sAt(t)+g.gTD.ballX),lat=new V3(pa.t.z,0,-pa.t.x),w=(.1-.05*g.sp)*(side==='L'?1:-1)-turnOff(v,pa.k);
  return{side,t,ball:pa.p.clone().addScaledVector(lat,w).setY(GY+BALLY),h:headOf(pa.t)+(side==='L'?3:-3),ft:pa.t,fl:lat}};
 for(let k=1;k<=N;k++)steps.push(place(spec.end&&k===N?tE:tE2!=null&&N>=2&&k===N-1?tE2:tOfPh(k*scale),k%2?other(spec.first.side):spec.first.side));
 if(spec.end){   // 最後の一歩（と地面に着いて終わるもう一方の足）をコマの位置に合わせる。ずれは手前の6歩へ、進む向きは着地の時刻で、横は横へ配る（脚の形を崩さない）
  const loc=(k,b)=>{const d=b.clone().sub(steps[k].ball).setY(0);return{a:d.dot(steps[k].ft),l:d.dot(steps[k].fl)}};
  const eN=loc(N,spec.end.ball),e2=spec.end2&&N>=2?loc(N-1,spec.end2.ball):eN,M=6;
  for(let k=Math.max(1,N-M);k<N;k++){const same=(N-k)%2===0,e=same?eN:e2,w=k>=N-1&&(same||spec.end2)?1:sstep((k-(N-M))/M),side=steps[k].side;
   const dt=clamp(w*e.a/Math.max(vAt(steps[k].t),.6),-.04,.04),nt=clamp(steps[k].t+dt,steps[k-1].t+.08,tE-.08);steps[k]=place(nt,side);steps[k].ball.addScaledVector(steps[k].fl,w*e.l)}
  steps[N].ball.copy(spec.end.ball);steps[N].h=spec.end.h;if(spec.end2&&N>=2){steps[N-1].ball.copy(spec.end2.ball);steps[N-1].h=spec.end2.h}}
 // 接地時間と、着地・離地の腰の高さ（脚の形から）
 for(let k=0;k<steps.length;k++){const st=steps[k],v=Math.max(vAt(st.t),.6),g=geo(v,brk(st.t)),tNext=k<steps.length-1?steps[k+1].t:st.t+1/cadAt(v);
  st.v=v;st.g=g;st.tc=clamp((g.gTD.ballX-g.gTO.ballX)/v,.085,Math.max(.09,(tNext-st.t)*(k===0?.75:1.15)));
  const ct=Math.cos(turnAng(v,pathAt(PA,sAt(st.t)).k)*D2R);st.hTD=(g.gTD.hj-BALLY)*ct+BALLY;st.hTO=(g.gTO.hj-BALLY)*ct+BALLY}   // カーブでは脚が外へ傾くぶん腰が低い
 if(spec.first.tc!=null)steps[0].tc=spec.first.tc;
 const back={side:spec.back.side,ankle:spec.back.ankle.clone(),h:spec.back.h,fp:spec.back.fp,tTO:t0+(spec.back.tto!=null?spec.back.tto:.035)};
 return{spec,steps,back,sAt,vAt,vm,PA,N,t0,t1,tE,cadAt,VMAX,geo,brk}}
/* ---------- 遊脚の角度の時間変化（u：離地0→着地1） ---------- */
const crv=(P,u)=>{let i=0;while(i<P.length-2&&u>P[i+1][0])i++;const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)],w=clamp((u-b[0])/(c[0]-b[0]),0,1);
 const m1=(c[1]-a[1])/((c[0]-a[0])||1)*(c[0]-b[0]),m2=(d[1]-b[1])/((d[0]-b[0])||1)*(c[0]-b[0]);return(2*w**3-3*w**2+1)*b[1]+(w**3-2*w**2+w)*m1+(-2*w**3+3*w**2)*c[1]+(w**3-w**2)*m2};
function swingAng(u,A,Bc,sp){const hm=lerp(A.hipMax,Bc.hipMax,.5),km=lerp(A.kMax,Bc.kMax,.5);
 const hip=crv([[0,A.hipTO],[.08,A.hipTO-2],[.26,A.hipTO*.35],[.42,.3*hm],[.56,.68*hm],[.73,hm],[.87,.5*(hm+Bc.hipTD)],[1,Bc.hipTD]],u);
 const kn=crv([[0,A.kTO],[.16,.5*(A.kTO+km)],[.4,km],[.56,.86*km],[.73,.6*km],[.87,.3*km],[1,Bc.kTD]],u);
 const df=crv([[0,-A.pfTO],[.2,-.8*A.pfTO],[.45,-8],[.66,10],[.86,6],[1,Bc.dfTD]],u);
 return{hip,kn,df}}
/* 着地中の足首の角度（着地−6°→体重を受けて背屈→離地で底屈） */
const stanceDF=(u,C,sp)=>u<.4?lerp(C.dfTD,8+10*sp,sstep(u/.4)):lerp(8+10*sp,-C.pfTO,sstep((u-.4)/.6));
/* 背屈の角度に合わせて、母指球を固定したまま足の傾きを決める（すねとの角度を守る） */
function plantPitch(s,Hj,ballM,yawM,df,pole){let pitch=-10;for(let it=0;it<4;it++){const T=ankleFromBallM(ballM,yawM,pitch),ik=legIK(s,Hj,T,pole),tilt=Math.atan2(ik.sh.clone().dot(hv(yawM)),-ik.sh.y)/D2R;
  pitch=clamp(-(-tilt)+df,-72,0)}return pitch}
/* ---------- その時刻の走りの姿勢（ROOT の座標の「解いた姿勢」） ---------- */
function gaitPose(gp,t){const{steps,back}=gp,ROOTh=ROOT.rotation.y/D2R;
 const s=gp.sAt(t),v=gp.vAt(t),sp=clamp(v/gp.VMAX,0,1),pa=pathAt(gp.PA,s),h=headOf(pa.t),lat=new V3(pa.t.z,0,-pa.t.x);
 // 歩きの位相 ψ（右足の着地＝0、左足の着地＝0.5）
 let k=0;while(k<steps.length-1&&steps[k+1].t<=t)k++;
 const tA=steps[k].t,tB=k<steps.length-1?steps[k+1].t:tA+1/gp.cadAt(v),psi=(steps[k].side==='R'?0:.5)+.5*clamp((t-tA)/Math.max(.05,tB-tA),0,1.4);
 // 腰の関節の高さ：着地中は脚の形から、空中は放物線
 const hj=hjAt(gp,t);
 // 体幹
 const bk=gp.brk(t),lean=lerp(leanAt(sp),-3,bk),pelv=lerp(pelvAt(sp),5,bk),turn=turnAng(v,pa.k);
 const yawO=G.pyaw*Math.cos(2*Math.PI*(psi-.8))*(.4+.6*sp),rollO=-3*sp*Math.cos(2*Math.PI*(psi-.55));
 const hipW=pa.p.clone().addScaledVector(lat,.012*Math.cos(2*Math.PI*(psi-.05))*(1-.5*sp)).add(new V3(0,GY+hj+HIPDROP*Math.cos(pelv*D2R),0));
 const R={cw:1,hd:{y:0,p:0},look:toL(spec_look(gp,t))};
 R.hip={...v3cm(toL(hipW).sub(rs('Hips').wp)),yaw:wrapNear(h+yawO-ROOTh,0),pitch:pelv,roll:turn*.9+rollO};
 R.sp={p:lean-pelv,y:-yawO*.9+(gp.spec.tw||0),r:turn*.2-rollO*.5};
 const Tk=trunk(R.hip,R.sp),Qc=Tk.D.Spine2,cf=FWD.clone().applyQuaternion(Qc),cu=UPV.clone().applyQuaternion(Qc),cl=new V3(1,0,0).applyQuaternion(Qc);
 // 腕：肩の屈曲・伸展とひじの角度（反対の脚のもも上げが一番高いときに一番前）
 for(const[s2,k2,sg]of[['Left','lh',1],['Right','rh',-1]]){
  const arm=Math.cos(2*Math.PI*(psi-(s2==='Left'?.8:.3))),A=G.arm/100,phi=((G.armF-G.armB)/2+(G.armF+G.armB)/2*arm)*A,eps=G.elb-14*arm,out=cl.clone().multiplyScalar(sg);
  const Sh=Tk.pos[s2+'Arm'];let ua=cu.clone().multiplyScalar(-Math.cos(phi*D2R)).addScaledVector(cf,Math.sin(phi*D2R));ua=ua.multiplyScalar(Math.cos(12*D2R)).addScaledVector(out,Math.sin(12*D2R)).normalize();
  const ant=perp(ua,cf,cu);let fa=ua.clone().multiplyScalar(Math.cos(eps*D2R)).addScaledVector(ant,Math.sin(eps*D2R)).normalize();fa=fa.addScaledVector(out,-.2*Math.max(0,arm)).normalize();   // 前では手が体の中心へ少し寄る
  const E=Sh.clone().addScaledVector(ua,RA[s2].L1),W=E.clone().addScaledVector(fa,RA[s2].L2),p=W.clone().addScaledVector(fa,HC);
  R[k2]={p,pole:E.clone().sub(Sh.clone().lerp(W,.5)).normalize(),pr:0,wf:-8,wd:0,g:G.fist,fl:0}}
 // 脚
 const Hj={};for(const s2 of['Left','Right'])Hj[s2]=Tk.pos.Hips.clone().add(rs(s2+'UpLeg').wp.clone().sub(rs('Hips').wp).applyQuaternion(Tk.D.Hips));
 for(const[side,k2,s2]of[['L','ll','Left'],['R','rl','Right']]){
  const mine=steps.filter(o=>o.side===side);let prev=null,next=null;for(const o of mine){if(o.t<=t)prev=o;else{next=o;break}}
  const sgn=side==='L'?1:-1;let out=null;
  if(prev&&t<=prev.t+prev.tc){                                // 着地中
   const u=(t-prev.t)/prev.tc,C=prev.g.C,yawM=wrapNear(prev.h-ROOTh,0),bM=toL(prev.ball),pole=hv(yawM,0);
   const pitch=plantPitch(s2,Hj[s2],bM,yawM,stanceDF(u,C,prev.g.sp),pole);
   out={mode:'plant',ball:bM,p:ankleFromBallM(bM,yawM,pitch),fp:pitch,fy:yawM,fr:0,k:0,ke:0,toe:null}}
  else if(!prev&&back.side===side&&t<=back.tTO){              // 後ろの足（まだ離れていない）
   const yawM=wrapNear(back.h-ROOTh,0),an=toL(back.ankle),bM=ballFromAnkleM(an,yawM,back.fp);
   out={mode:'plant',ball:bM,p:an,fp:back.fp,fy:yawM,fr:0,k:0,ke:0,toe:null}}
  else{                                                       // 浮いている：股関節・ひざ・足首の角度で動かす
   let A0,tTO,hA,CA,fpA;
   if(prev){tTO=prev.t+prev.tc;CA=prev.g.C;fpA=prev.g.gTO.pitch;A0=ankleFromBall(prev.ball,prev.h,fpA);hA=prev.h}
   else{tTO=back.tTO;A0=back.ankle.clone();hA=back.h;fpA=back.fp;CA=gp.geo(Math.max(gp.vAt(tTO),.6),gp.brk(tTO)).C}
   if(!next){const pa2=pathAt(gp.PA,s+.3);next={t:t+.2,ball:pa2.p.clone().addScaledVector(new V3(pa2.t.z,0,-pa2.t.x),.1*sgn).setY(GY+BALLY),h:headOf(pa2.t),g:gp.geo(Math.max(v,.6),gp.brk(t))}}
   const tTD=next.t,u=clamp((t-tTO)/Math.max(.05,tTD-tTO),0,1),CB=next.g.C,fpB=next.g.gTD.pitch,B0=ankleFromBall(next.ball,next.h,fpB);
   const ang=swingAng(u,CA,CB,sp),hdg=lerpA(hA,next.h,u),fk=legSag(ang.hip-pelv,ang.kn);
   // 太もも・すねは進む向きの縦の面の中（股関節・ひざの角度で決まる位置）。離地と着地の位置へは端でなめらかにつなぐ
   const e0=A0.clone().sub(fkAt(gp,tTO,CA.hipTO,CA.kTO,hA,sgn)),e1=B0.clone().sub(fkAt(gp,tTD,CB.hipTD,CB.kTD,next.h,sgn));
   let an=fkAt(gp,t,ang.hip,ang.kn,hdg,sgn).addScaledVector(e0,1-sstep(u/.35)).addScaledVector(e1,sstep((u-.65)/.35));
   {const w0=sstep((t-tTO)/.02),w1=sstep((t-(tTD-.035))/.035),hy=an.y;an=an.setY(0).lerp(A0.clone().setY(0),1-w0).lerp(B0.clone().setY(0),w1).setY(hy)}
   an.y=Math.max(an.y,GY+.1);
   let pitch=fk.tilt+ang.df;if(u<.1)pitch=lerp(fpA,pitch,sstep(u/.1));if(u>.92)pitch=lerp(pitch,fpB,sstep((u-.92)/.08));
   out={mode:'free',p:toL(an),ball:null,fp:pitch,fy:wrapNear(hdg-ROOTh,0),fr:0,k:0,ke:0,toe:0}}
  R[k2]=out}
 return R}
const v3cm=v=>({x:v.x*100,y:v.y*100,z:v.z*100});
/* 腰の関節の高さ（地面から）：着地中は着地・離地の脚の形の間を、空中は放物線 */
function hjAt(gp,t){const st0=gp.steps;let k=0;while(k<st0.length-1&&st0[k+1].t<=t)k++;const st=st0[k],nx=k<st0.length-1?st0[k+1]:null,sp=clamp(gp.vAt(t)/gp.VMAX,0,1);
 if(t<=st.t+st.tc){const u=clamp((t-st.t)/st.tc,0,1);return lerp(st.hTD,st.hTO,u)-G.bob/100*sp*Math.sin(Math.PI*u)}
 if(nx){const Tf=nx.t-(st.t+st.tc),tf=t-(st.t+st.tc);if(Tf<.03)return lerp(st.hTO,nx.hTD,clamp(tf/Math.max(.03,Tf),0,1));const vy=(nx.hTD-st.hTO+.5*GRAVG*Tf*Tf)/Tf;return st.hTO+vy*tf-.5*GRAVG*tf*tf}
 return st.hTO}
/* その時刻の腰の関節（体の通り道から左右に8.5cm）から、股関節 hip・ひざ kn の角度で伸ばした足首の位置（世界の座標） */
function fkAt(gp,t,hip,kn,hdg,sgn){const pa=pathAt(gp.PA,gp.sAt(t)),lat=new V3(pa.t.z,0,-pa.t.x),sp=clamp(gp.vAt(t)/gp.VMAX,0,1),L=legSag(hip-lerp(pelvAt(sp),5,gp.brk(t)),kn);
 const th=turnAng(gp.vAt(t),pa.k)*D2R;   // カーブでは脚の面が外へ傾く
 return pa.p.clone().addScaledVector(lat,.085*sgn).add(new V3(0,GY+hjAt(gp,t),0)).addScaledVector(fromHead(hdg),L.x).add(new V3(0,L.y*Math.cos(th),0)).addScaledVector(lat,L.y*Math.sin(th))}
const turnAng=(v,k)=>clamp(G.turn/100*Math.atan(v*v*k/9.8)/D2R,-35,35),turnOff=(v,k)=>.85*Math.tan(turnAng(v,k)*D2R);   // カーブで内へ倒れる角度と、足を外へ着く量
const wrapNear=(a,ref)=>{while(a-ref>180)a-=360;while(a-ref<-180)a+=360;return a};
const spec_look=(gp,t)=>gp.spec.look?gp.spec.look(t):pathAt(gp.PA,gp.sAt(t)+8).p.add(new V3(0,GY+1.5,0));
