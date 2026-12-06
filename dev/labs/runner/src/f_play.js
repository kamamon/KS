
/* ---------- 場面の基準（位置と向き）。コマの数値はこの向きの中での値 ---------- */
const N12R=leftOf(headOf(U12)).negate(),N23R=leftOf(headOf(U23)).negate();   // 塁間の外側（外野側）
const ANCH=[
 [{p:BASE[1].clone().addScaledVector(U12,3.66),h:135},{p:BASE[2].clone(),h:headOf(U12)}],
 [{p:BASE[2].clone().addScaledVector(U23,4),h:225},{p:BASE[3].clone(),h:headOf(U23)}],
 [{p:BASE[2].clone(),h:90},{p:BASE[3].clone(),h:headOf(U23)}],
 [{p:BASE[3].clone(),h:225},{p:new V3(.1,GY,HB.z+.24),h:headOf(U3H)}]];
const PLAYMAIN=[headOf(U12),headOf(U23),headOf(U23),headOf(U3H)];        // カメラの基準の向き（走る向き）
let CP=ST.play,K=KS[CP];
let groups=[],GPL=[],dirty=true,lastCalc=0,T=0,playing=false,speed=1,selK=0,selP='hip',allMode=false;
const kIdx=n=>K.findIndex(k=>k.n===n);
const endT=()=>K[K.length-1].t+.45;

/* ---------- 投手：①②は投げる（①は足を上げた瞬間にスタート、②は球が本塁に届くときに第二リード）。③④は投げ終わりの形 ---------- */
const PFIRST=[.98,.72];   // 投手が足を上げ始める時刻（①は走者のスタートの合図、②は第二リードのシャッフルを始める合図）
const poffOf=p=>p<2?PFIRST[p]-PKEYS.find(k=>k.n==='足上げ開始').t:-9;
/* 球：投球（本塁まで）、②の打球（中堅の前に落ちる）、④の外野フライ（中堅が捕る） */
const ballM=new THREE.Mesh(new THREE.SphereGeometry(.037,20,14),new THREE.MeshStandardMaterial({color:0xf4f1e8,roughness:.6}));ballM.castShadow=true;ballM.visible=false;S.add(ballM);
const halo=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.3,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,opacity:.75}));s.visible=false;S.add(s);return s})();
const GRAV=9.8,PLATE=new V3(0,GY+.75,HB.z+.3);
function fly(p0,p1,T0,T1){const d=T1-T0,v=new V3((p1.x-p0.x)/d,(p1.y-p0.y+.5*GRAV*d*d)/d,(p1.z-p0.z)/d);return t=>p0.clone().addScaledVector(v,t-T0).add(new V3(0,-.5*GRAV*(t-T0)**2,0))}
let PR=null;                                               // 投球：リリースの位置と時刻
const FLY1={t0:0,t1:0,land:new V3(-15,GY+.037,35)},FLY3={t0:-3.9,t1:1.12,catch:new V3(-7,GY+2,72)};
function ballAt(t){
 if(CP<2&&PREADY){const tr=PREL+POFF;if(t<tr)return null;if(!PR)return null;const tp=PR.t+.47;
  if(t<tp){const u=(t-PR.t)/(tp-PR.t);return PR.p.clone().lerp(PLATE,u).add(new V3(0,-.35*u*u,0))}
  if(CP===1){const tl=tp+2.55;if(t<tl)return fly(PLATE,FLY1.land,tp,tl)(t);const b=t-tl,dir=FLY1.land.clone().sub(PLATE).setY(0).normalize();   // 落ちて弾んで転がる
   const hop=b<.9?Math.max(0,3.6*b-.5*GRAV*b*b):0;return FLY1.land.clone().addScaledVector(dir,Math.min(9,8*b-2.2*b*b)).add(new V3(0,hop,0))}
  return null}
 if(CP===3){if(t>FLY3.t1)return null;return fly(PLATE,FLY3.catch,FLY3.t0,FLY3.t1)(t)}
 return null}
const hitT=()=>PR?PR.t+.47:99;

/* ---------- コマの補間：値ごとの単調な3次補間（行き過ぎない）。足が動く区間は足を上げる ---------- */
function sampleGroup(gr,t){const n=gr.i1-gr.i0+1,KG=K.slice(gr.i0,gr.i1+1);
 const V=(j,p,k)=>KG[j][p][k];const at=j=>{const o={};for(const[p]of PARTS){o[p]={};for(const k in KG[j][p])o[p][k]=V(j,p,k)}return o};
 if(n===1||t<=KG[0].t)return at(0);if(t>=KG[n-1].t)return at(n-1);
 let i=0;while(i<n-2&&t>=KG[i+1].t)i++;
 const out={},h=KG[i+1].t-KG[i].t,u=(t-KG[i].t)/h;
 const h00=2*u**3-3*u**2+1,h10=u**3-2*u**2+u,h01=-2*u**3+3*u**2,h11=u**3-u**2;
 const slope=(j,p,k)=>(V(j+1,p,k)-V(j,p,k))/(KG[j+1].t-KG[j].t);
 const hz=k=>k==='x'||k==='z',planted=(j,p)=>{const L=KG[j][p];return(p==='ll'||p==='rl')&&L.fp>-48&&L.fp<5&&L.y<4};
 // 走りの区間に続く端は、体と手（と浮いている足）を区間の平均の速さで動かしたまま渡す（止まってから走り出さない）
 const tan=(j,p,k)=>{if(j<=0)return gr.pre&&hz(k)&&!planted(0,p)?slope(0,p,k):0;if(j>=n-1)return gr.post&&hz(k)&&(p==='hip'||p==='lh'||p==='rh')?slope(n-2,p,k):0;const a=slope(j-1,p,k),b=slope(j,p,k);if(a*b<=0)return 0;return 2/(1/a+1/b)};
 for(const[p]of PARTS){out[p]={};for(const k in KG[i][p])out[p][k]=h00*V(i,p,k)+h10*h*tan(i,p,k)+h01*V(i+1,p,k)+h11*h*tan(i+1,p,k)}
 if(KG[i].lift!==0)for(const f of['ll','rl']){const a=KG[i][f],b=KG[i+1][f],d=Math.hypot(b.x-a.x,b.z-a.z);if(d>5)out[f].y+=Math.sin(Math.PI*u)*clamp(.22*d,3,KG[i+1].lift===0?8:16)}   // 足を運ぶ間は浮かせる
 return out}
/* その時刻に、どのコマの組（または走りの区間）にいるか */
function groupAt(t){for(let i=0;i<groups.length;i++){const g=groups[i];if(t<=K[g.i1].t+1e-6)return i}return groups.length-1}
const keyPose=(gi,t)=>{const g=groups[gi];setRoot(ANCH[CP][g.a]);return resolveP(sampleGroup(g,t))};

/* ---------- 走りの区間を計画する ---------- */
function footW(R,s,a){const L=R[s],an=toW(L.p),h=wrapA(a.h+L.fy);return{ankle:an,ball:ballFromAnkle(an,h,L.fp),h,fp:L.fp}}
function hipsW(R){return toW(rs('Hips').wp.clone().add(new V3(R.hip.x/100,R.hip.y/100,R.hip.z/100))).setY(0)}
function compute(){
 groups=[];GPL=[];let cur=null;if(PREADY&&!PR)relP();
 K.forEach((k,i)=>{if(k.g){cur=null;return}if(!cur){cur={i0:i,i1:i,a:k.a};groups.push(cur)}else cur.i1=i});
 groups.forEach(g=>{g.pre=g.i0>0&&!!K[g.i0-1].g;g.post=g.i1<K.length-1&&!!K[g.i1+1].g});
 const look=lookFn(CP);
 const segAfter=gi=>{const g0=groups[gi],g1=groups[gi+1],k0=K[g0.i1],k1=K[g1.i0],A0=ANCH[CP][g0.a],A1=ANCH[CP][g1.a];
  const R0=keyPose(gi,k0.t),st=footW(R0,R0.rl.p.y<=R0.ll.p.y?'rl':'ll',A0);const firstSide=R0.rl.fp>R0.ll.fp?'R':'L';
  const fs=firstSide==='R'?'rl':'ll',bs=firstSide==='R'?'ll':'rl',F=footW(R0,fs,A0),Bk=footW(R0,bs,A0),h0=hipsW(R0);
  const R1=keyPose(gi+1,k1.t),endSide=k1.land||(R1.ll.p.y<R1.rl.p.y?'L':'R'),E=footW(R1,endSide==='L'?'ll':'rl',A1),h1=hipsW(R1);
  const os=endSide==='L'?'rl':'ll',O=footW(R1,os,A1),end2=R1[os].p.y<.24&&O.ball.y<GY+.13?{side:endSide==='L'?'R':'L',ball:O.ball,h:O.h}:null;   // もう一方の足も地面に着いて終わるなら、その位置に置く
  const kp=K[Math.max(g0.i0,g0.i1-1)],v0e=g0.i1>g0.i0?Math.hypot(k0.hip.x-kp.hip.x,k0.hip.z-kp.hip.z)/100/Math.max(.05,k0.t-kp.t):null;   // コマの終わりの腰の速さから走り出す
  return{v0e,t0:k0.t,t1:k1.t,h0,h1,first:{side:firstSide,ball:F.ball,h:F.h},back:{side:firstSide==='R'?'L':'R',ankle:Bk.ankle,h:Bk.h,fp:Bk.fp,tto:R0[bs].mode==='free'?0:null},end:{side:endSide,ball:E.ball,h:E.h},end2,gi0:gi,gi1:gi+1}};
 if(CP===0||CP===3){const s=segAfter(0);const gp=planGait({...s,path:mkPath([s.h0,s.h1]),v0:s.v0e||1.8,tau:.82,look});GPL.push({...s,gp})}
 if(CP===1){const s=segAfter(0);const gp=planGait({...s,path:mkPath([s.h0,s.h1]),v0:s.v0e||1.6,v1:1.2,tau:.8,look});GPL.push({...s,gp})}
 if(CP===2){const tT=K[kIdx('二塁を回る')].t,g1=groups[0],k1=K[g1.i0],A1=ANCH[2][g1.a],R1=keyPose(0,k1.t),h1=hipsW(R1);
  // 二塁の回り方：手前で外へふくらみ、半径RRの円で回って、左足でベースの内側の角を踏む（体は内へ傾くので、その瞬間の腰は角の0.34m内、0.24m手前）
  const RR=7.5,COR=new V3(BASE[2].x,GY+.08+BALLY,BASE[2].z-.25),APX=new V3(BASE[2].x-.24,0,BASE[2].z-.25-.34),CC=APX.clone().add(new V3(0,0,-RR));
  const onArc=h=>CC.clone().add(new V3(-Math.cos(h*D2R)*RR,0,Math.sin(h*D2R)*RR));
  let hE=135;for(let i=0;i<30;i++){const q=onArc(hE),d=h1.clone().sub(q);hE=headOf(d)}   // 円を出て三塁の手前の踏み切りへまっすぐ向かう向き
  const A0=onArc(45),S0=BASE[1].clone().addScaledVector(U12,11.5),pts=[S0,S0.clone().lerp(A0,.55).addScaledVector(N12R,.35),A0.clone().addScaledVector(U12,-1.2)];
  for(let h=45;h<=hE+1e-6;h+=(hE-45)/24)pts.push(onArc(h));pts.push(onArc(hE).addScaledVector(fromHead(hE),2.5),h1);
  const full=smoothPath(pts,.08);let sA=0,best=1e9;full.P.forEach((p,i)=>{const d=p.distanceTo(APX);if(d<best){best=d;sA=i}});
  const P1=subPath(full,0,full.L[sA]),P2=subPath(full,full.L[sA],full.len);
  const ha=headOf(pathAt(full,full.L[sA]).t);
  const st0=pathAt(P1,0),lat=new V3(st0.t.z,0,-st0.t.x),T0=-.6,v0=7.6;
  const first={side:'L',ball:st0.p.clone().addScaledVector(lat,.08).setY(GY+BALLY),h:headOf(st0.t)+4,tc:.1};
  const back={side:'R',ankle:st0.p.clone().addScaledVector(st0.t,-.42).addScaledVector(lat,-.08).setY(GY+.2),h:headOf(st0.t)-4,fp:-58,tto:.02};
  const gp1=planGait({t0:T0,t1:tT,path:P1,v0,tau:.5,first,back,end:{side:'L',ball:COR,h:ha+6},look});
  GPL.push({t0:T0,t1:tT,gp:gp1,gi0:-1,gi1:-1,via:1});
  // 二塁を踏んだあと：右足は空中（最後に離れた位置と時刻から続ける）
  const st=gp1.steps,rr=st[st.length-2],sp=clamp(rr.v/gp1.VMAX,0,1),fpTO=-(10+50*Math.pow(sp,.7)+8);
  const R1k=R1,E=footW(R1k,'ll',A1);
  const gp2=planGait({t0:tT,t1:k1.t,path:P2,v0:gp1.vAt(tT),tau:.7,first:{side:'L',ball:COR,h:ha+6,tc:Math.max(.05,st[st.length-1].tc-(tT-st[st.length-1].t))},back:{side:'R',ankle:ankleFromBall(rr.ball,rr.h,fpTO),h:rr.h,fp:fpTO,tto:rr.t+rr.tc-tT},end:{side:'L',ball:E.ball,h:E.h},look});
  GPL.push({t0:tT,t1:k1.t,gp:gp2,gi0:-1,gi1:0})}
 stats()}

/* ---------- 目線の先 ---------- */
const PHEAD=new V3(0,1.75,0);
function lookFn(p){const B2=BASE[2].clone().setY(GY+1.3),B3=BASE[3].clone().setY(GY+1.3),HP=new V3(0,GY+1,HB.z),B2c=BASE[2].clone().setY(GY+.6);
 const low=(b,y)=>b.clone().setY(GY+y),kt=n=>{const i=kIdx(n);return i<0?99:K[i].t};   // 滑り込みはベースの上（地面の近く）を見る
 const sch=p===0?[[0,()=>PHEAD],[1.18,()=>B2],[kt('滑り込み')-.12,()=>low(BASE[2],.15)]]:p===1?[[0,()=>HP],[hitT()+.12,t=>ballAt(t)||FLY1.land],[hitT()+2.62,()=>B3],[kt('三塁に着く')-.6,()=>low(BASE[3],.6)]]
  :p===2?[[0,()=>B2c],[kt('二塁を回る')-.05,()=>B3],[kt('頭から飛ぶ')-.12,()=>low(BASE[3],.1)]]:[[0,t=>ballAt(t)||FLY3.catch],[FLY3.t1+.08,()=>HP],[kt('滑り込み')-.12,()=>low(BASE[0],.15)]];
 return t=>{let i=0;while(i<sch.length-1&&t>=sch[i+1][0])i++;const a=sch[i][1](t);if(i>0){const w=sstep((t-sch[i][0])/.2);if(w<1)return sch[i-1][1](t).lerp(a,w)}return a}}
function lookAt(t){return lookFn(CP)(t)}

/* ---------- その時刻の姿勢 ---------- */
// G ＋ w×(B − A)。腕・体は w、脚は脚ごとの重み（着いている足はそのまま）
function offR(G,A,B,w,wl){const R={cw:G.cw,look:G.look,hip:{},sp:{},hd:{}};
 for(const k in G.hip)R.hip[k]=G.hip[k]+w*(k==='yaw'?wrapA(B.hip[k]-A.hip[k]):B.hip[k]-A.hip[k]);for(const k in G.sp)R.sp[k]=G.sp[k]+w*(B.sp[k]-A.sp[k]);for(const k in G.hd)R.hd[k]=G.hd[k]+w*(B.hd[k]-A.hd[k]);
 for(const s of['lh','rh']){const g=G[s],a=A[s],b=B[s];R[s]={p:g.p.clone().addScaledVector(b.p.clone().sub(a.p),w),pole:lerpD(g.pole,b.pole,w),pr:lerpN(g.pr,b.pr,w),wf:lerpN(g.wf,b.wf,w),wd:lerpN(g.wd,b.wd,w),g:lerpN(g.g,b.g,w),fl:lerpN(g.fl||0,b.fl||0,w)}}
 for(const s of['ll','rl']){const g=G[s],a=A[s],b=B[s],v=clamp(wl[s],0,1);if(g.mode==='plant'||v<=0){R[s]=g;continue}
  R[s]={mode:'free',p:g.p.clone().addScaledVector(b.p.clone().sub(a.p),v),ball:null,fp:g.fp+v*(b.fp-a.fp),fy:g.fy+v*wrapA(b.fy-a.fy),fr:lerpN(g.fr||0,b.fr||0,v),k:lerpN(g.k||0,b.k||0,v),ke:lerpN(g.ke||0,b.ke||0,v),toe:g.toe==null&&b.toe==null?null:lerpN(g.toe||0,b.toe||0,v)}}
 return R}
function poseAt(t){
 for(const s of GPL){if(t<s.t0||t>s.t1)continue;
  const mid=(s.t0+s.t1)/2,ga=s.gi0>=0&&t<mid?s.gi0:s.gi1>=0?s.gi1:s.gi0;setRoot(ANCH[CP][groups[Math.max(0,ga)].a]);
  const RG=gaitPose(s.gp,t);
  const wS=s.gi0>=0?sstep((t-s.t0)/.22):1,wE=s.gi1>=0?sstep((s.t1-t)/.2):1;
  // コマとのつなぎ：走りの姿勢に「境目の時刻でのコマとの差」を少しずつ足す（体は走りの速さのまま進み、着いている足は動かさない）
  if(wS<1){const RK=keyPose(s.gi0,s.t0);setRoot(ANCH[CP][groups[s.gi0].a]);const RG2=gaitPose(s.gp,t),RG0=gaitPose(s.gp,s.t0);return offR(RG2,RG0,RK,1-wS,{ll:1-wS,rl:1-wS})}
  if(wE<1){const RK=keyPose(s.gi1,s.t1);setRoot(ANCH[CP][groups[s.gi1].a]);const RG2=gaitPose(s.gp,t),RG1=gaitPose(s.gp,s.t1),gp=s.gp;
   const wl=sd=>{let l=s.t1-.2;for(const o of gp.steps)if(o.side===sd&&o.t<=t)l=Math.max(l,Math.min(t,o.t+o.tc));if(gp.back.side===sd)l=Math.max(l,Math.min(t,gp.back.tTO));return l>=s.t1-1e-4?1:sstep((t-l)/(s.t1-l))};
   return offR(RG2,RG1,RK,1-wE,{ll:wl('L'),rl:wl('R')})}
  return RG}
 const gi=groupAt(t);const R=keyPose(gi,t);R.look=toL(lookAt(t));return R}
function poseLook(t){const R=poseAt(t);R.look=toL(lookAt(t));return R}

/* ---------- 計測 ---------- */
let STAT={};
function stats(){const o=[];const gp=GPL.length?GPL[GPL.length-1].gp:null;
 if(gp){let vmax=0,n=0;for(const s of GPL){for(let t=Math.max(0,s.t0);t<s.t1;t+=.02)vmax=Math.max(vmax,s.gp.vAt(t));n+=s.gp.N}
  o.push(['最高速',(vmax*3.6).toFixed(1),'km/h'],['歩数',n,'歩']);
  if(CP===0){const t0=K[kIdx('右足を開く')].t-.14,t1=K[kIdx('ベースへ')].t;o.push(['スタートから二塁まで',(t1-t0).toFixed(2),'秒'])}
  if(CP===1){const t0=K[kIdx('右足を開く')].t,t1=K[kIdx('三塁に着く')].t;o.push(['落ちてから三塁まで',(t1-t0+.12).toFixed(2),'秒'])}
  if(CP===2){const t1=K[kIdx('ベースに触れる')].t,tT=K[kIdx('二塁を回る')].t;o.push(['二塁から三塁まで',(t1-tT).toFixed(2),'秒'])}
  if(CP===3){const t1=K[kIdx('ベースへ')].t;o.push(['捕ってから本塁まで',(t1-FLY3.t1).toFixed(2),'秒'])}
  const st=gp.steps.slice(1).map((s,i)=>s.ball.distanceTo(gp.steps[i].ball)),L=st.length?Math.max(...st):0;o.push(['最大の歩幅',(L*100).toFixed(0),'cm'])}
 $('stats').innerHTML=o.map(([a,b,c])=>`<div><span>${a}</span><b>${b}<small>${c}</small></b></div>`).join('')}

/* ---------- 操作盤 ---------- */
const tr=$('time');
$('plays').innerHTML=PLAYN.map(([a,b],i)=>`<button class="chip" data-p="${i}">${i+1}. ${a}<small>${b}</small></button>`).join('');
function setPlay(i,keepT){CP=i;K=KS[CP];ST.play=i;saveST();POFF=poffOf(CP);PR=null;selK=Math.min(selK,K.length-1);if(!keepT){T=0;selK=0}compute();relP();
 [...$('plays').children].forEach((c,j)=>c.classList.toggle('sel',j===i));tr.max=endT();renderKeys();renderParts();renderSliders();resetCam()}
$('plays').onclick=e=>{const b=e.target.closest('[data-p]');if(!b)return;allMode=false;setPlay(+b.dataset.p);stop()};
$('all').onclick=()=>{allMode=true;setPlay(0);playing=true;$('play').textContent='❚❚'};
function renderKeys(){$('keys').innerHTML=K.map((k,i)=>`<button class="chip keych${k.g?' run':''}${i===selK?' sel':''}" data-k="${i}">${k.n}<small>${k.t.toFixed(2)}s</small></button>`).join('')}
function renderParts(){const k=K[selK];$('partsh').textContent=k.g?'走り方（すべての場面に共通）':'動かす部位';
 $('parts').innerHTML=k.g?'':PARTS.map(([p,lab])=>`<button class="chip${p===selP?' sel':''}" data-p="${p}">${lab}</button>`).join('')}
function renderSliders(){const k=K[selK];
 if(k.g){$('sliders').innerHTML=GPARTS.map(([f,lab,mn,mx,u,st])=>`<div class="sl"><label for="g_${f}">${lab}</label><input type="range" id="g_${f}" data-g="${f}" min="${mn}" max="${mx}" step="${st}" value="${G[f]}"><output id="og_${f}">${fmtG(f)}</output></div>`).join('')
  +`<p class="note">${k.n==='二塁を回る'?'このコマの時刻に、左足でベースの内側の角を踏みます。走る道すじは手前で外へふくらみ、体を内側へ倒して回ります。':'走りの区間の足の運び・腕振り・前傾はこのスライダーで決まります（すべての場面に共通）。速さは前後のコマの時刻で決まります。'}</p>`}
 else{const def=PARTS.find(p=>p[0]===selP);
  $('sliders').innerHTML=`<h2>${k.n}・${def[1]}</h2>`+def[2].map(([f,lab,mn,mx,u])=>`<div class="sl"><label for="s_${f}">${lab}</label><input type="range" id="s_${f}" data-f="${f}" min="${mn}" max="${mx}" step="1" value="${k[selP][f]}"><output id="o_${f}">${Math.round(k[selP][f])+u}</output></div>`).join('')}
 $('kt').min=selK?K[selK-1].t+.01:0;$('kt').max=selK<K.length-1?K[selK+1].t-.01:9;$('kt').value=k.t;$('ktv').textContent=k.t.toFixed(3)+'s';$('kt').disabled=selK===0}
const fmtG=f=>{const d=GPARTS.find(p=>p[0]===f);return(d[5]<1?(+G[f]).toFixed(2):Math.round(G[f]))+d[4]};
function stop(){playing=false;$('play').textContent='▶'}
function selectKey(i){selK=clamp(i,0,K.length-1);T=K[selK].t;stop();renderKeys();renderParts();renderSliders()}
$('keys').onclick=e=>{const b=e.target.closest('[data-k]');if(b){allMode=false;selectKey(+b.dataset.k)}};
$('parts').onclick=e=>{const b=e.target.closest('[data-p]');if(!b)return;selP=b.dataset.p;renderParts();renderSliders()};
$('sliders').oninput=e=>{const f=e.target.dataset.f,gk=e.target.dataset.g;
 if(gk){G[gk]=+e.target.value;$('og_'+gk).textContent=fmtG(gk);save();dirty=true;return}
 if(!f)return;const def=PARTS.find(p=>p[0]===selP)[2].find(d=>d[0]===f);K[selK][selP][f]=+e.target.value;$('o_'+f).textContent=e.target.value+def[4];T=K[selK].t;stop();save();dirty=true};
$('kt').oninput=e=>{const v=+e.target.value;K[selK].t=v;$('ktv').textContent=v.toFixed(3)+'s';T=v;renderKeys();tr.max=endT();save();dirty=true};
$('play').onclick=()=>{playing=!playing;if(playing&&T>=endT()-.01)T=0;$('play').textContent=playing?'❚❚':'▶'};
tr.oninput=()=>{T=+tr.value;stop();allMode=false};
$('spd').innerHTML=[['0.1',.1],['0.25',.25],['0.5',.5],['1倍',1]].map(([l,v])=>`<button class="chip${v===speed?' sel':''}" data-v="${v}">${l}</button>`).join('');
$('spd').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;speed=+b.dataset.v;[...$('spd').children].forEach(c=>c.classList.toggle('sel',c===b))};
$('copy').onclick=async()=>{const s=JSON.stringify({keys:KS,gait:G});$('io').hidden=false;$('io').value=s;try{await navigator.clipboard.writeText(s);toast('コピーしました')}catch(e){$('io').select();toast('下の枠の文字を長押しでコピーしてください')}};
$('paste').onclick=()=>{$('io').hidden=false;$('iorow').hidden=false;$('io').value='';$('io').focus()};
$('load').onclick=()=>{try{const v=JSON.parse($('io').value);if(!v||!Array.isArray(v.keys)||!v.keys.every((p,i)=>okPlay(p,i)))throw 0;
 v.keys.forEach((p,i)=>{KS[i]=fixPlay(p,i)});if(v.gait)for(const[k,,mn,mx]of GPARTS)if(typeof v.gait[k]==='number')G[k]=clamp(v.gait[k],mn,mx);
 save();setPlay(CP,true);toast('読み込みました')}catch(e){toast('データの形式が違います')}};
$('reset').onclick=()=>{KS[CP]=clone(DEF[CP]);if(K[selK]&&K[selK].g)Object.assign(G,clone(GDEF));save();setPlay(CP,true);toast('この場面を最初のフォームに戻しました')};
function syncOpts(){for(const id of['ph','bat','follow','glv'])[...$(id).children].forEach(c=>c.classList.toggle('sel',+c.dataset.v===+ST[id]))}
const opt=(id,k,f)=>$(id).onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;ST[k]=+b.dataset.v;saveST();syncOpts();if(f)f();dirty=true};
opt('ph','ph',()=>{if(PREADY){calibP();relP()}});opt('bat','bat',()=>{if(ready)buildHelmet()});opt('follow','follow');opt('glv','glv',()=>showGloveP());
syncOpts();

/* ---------- 投手のリリース位置 ---------- */
function relP(){PR=null;if(!PREADY||CP>1)return;applyPoseP(sampleP(PREL));PMODEL.updateMatrixWorld(true);PR={t:PREL+POFF,p:palmBallP(new V3())}}

/* ---------- カメラ：走者の腰を中心に回る（角度は場面の走る向きが基準）＋固定のカメラ ---------- */
const CAMS=[{n:'横',a:90,e:8,d:5.2},{n:'ななめ前',a:35,e:10,d:5.5},{n:'前',a:0,e:9,d:6},{n:'後ろ',a:180,e:12,d:5.5},{n:'真上',a:0,e:80,d:9},{n:'バックネット',fix:1},{n:'ベースの横',base:1}];
let camSel=0,camA=90,camE=8,camD=5.2,tA=camA,tE=camE,tD=camD;
const camP=new V3(),camL=new V3();let camFov=35,aimS=null;
$('cams').innerHTML=CAMS.map((c,i)=>`<button class="btn cam${i===camSel?' sel':''}" data-c="${i}">${c.n}</button>`).join('');
function setCamSel(i){camSel=i;const c=CAMS[i];if(c.a!=null){tA=c.a;tE=c.e;tD=c.d}[...$('cams').children].forEach((x,j)=>x.classList.toggle('sel',j===i))}
$('cams').onclick=e=>{const b=e.target.closest('[data-c]');if(b)setCamSel(+b.dataset.c)};
let drg=null;cv.addEventListener('pointerdown',e=>{drg={x:e.clientX,y:e.clientY}});addEventListener('pointerup',()=>drg=null);addEventListener('pointercancel',()=>drg=null);
addEventListener('pointermove',e=>{if(!drg)return;if(CAMS[camSel].a==null)return;tA-=(e.clientX-drg.x)*.4;tE=clamp(tE+(e.clientY-drg.y)*.25,-5,88);camA=tA;camE=tE;drg={x:e.clientX,y:e.clientY}});
cv.addEventListener('wheel',e=>{e.preventDefault();tD=clamp(tD*(e.deltaY>0?1.1:.9),2,40)},{passive:false});
function resize(){const w=cv.clientWidth,h=cv.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
new ResizeObserver(resize).observe(cv);resize();
function resetCam(){aimS=null}
const AIM=()=>{const h=ready?B.Hips.getWorldPosition(new V3()):ANCH[CP][0].p.clone();return new V3(h.x,Math.max(GY+.55,h.y-.1),h.z)};
function camTarget(){const c=CAMS[camSel],A=aimS||AIM();if(c.pos)return{pos:c.pos,look:c.look,fov:c.fov};
 if(c.fix)return{pos:new V3(-2.5,GY+7.5,HB.z-24),look:A.clone().lerp(new V3(0,GY,0),.25),fov:30};
 if(c.base){const tgt=CP===0?BASE[2]:CP===1||CP===2?BASE[3]:BASE[0],dir=CP===0?U12:CP===3?U3H:U23,side=leftOf(headOf(dir));return{pos:tgt.clone().addScaledVector(side,5.5).addScaledVector(dir,-1.5).add(new V3(0,1.1,0)),look:tgt.clone().addScaledVector(dir,-1.2).add(new V3(0,.45,0)),fov:34}}
 const base=ST.follow?PLAYMAIN[CP]:PLAYMAIN[CP],a=(base+camA)*D2R,el=camE*D2R,L=ST.follow?A:ANCH[CP][0].p.clone().setY(GY+.9);
 return{pos:new V3(L.x+Math.sin(a)*Math.cos(el)*camD,L.y+Math.sin(el)*camD,L.z+Math.cos(a)*Math.cos(el)*camD),look:L,fov:35}}

/* ---------- ループ ---------- */
let last=performance.now();
function phaseName(t){let n=K[0].n;for(const k of K)if(t>=k.t-1e-4)n=k.n;return n}
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;
 if(ready&&dirty&&now-lastCalc>110){dirty=false;lastCalc=now;compute()}
 if(playing){T+=dt*speed;if(T>endT()){if(allMode&&CP<3){setPlay(CP+1);playing=true;$('play').textContent='❚❚'}else{T=endT();stop();allMode=false}}}
 tr.value=Math.min(T,+tr.max);$('tlab').textContent=T.toFixed(3)+' 秒';$('phase').textContent=`${CP+1}. ${PLAYN[CP][0]}・${phaseName(T)}`;
 if(PMODEL)PMODEL.visible=!window.__hideP;if(PREADY){applyPoseP(sampleP(T-POFF));PMODEL.updateMatrixWorld(true);const h=PB.Hips.getWorldPosition(new V3());pShadow.visible=true;pShadow.position.set(h.x,.006,h.z);pShadow.scale.set(1.3,1.3,1)}
 if(ready&&groups.length){applyPose(poseLook(T));
  const p=ballAt(T);ballM.visible=!!p;if(p)ballM.position.copy(p);
  halo.visible=ballM.visible;if(halo.visible){halo.position.copy(ballM.position);const hs=cam.position.distanceTo(ballM.position)*.016*Math.tan(cam.fov*D2R/2)/.3153;halo.scale.set(hs,hs,1)}
  const bg=CP===3&&T>=FLY3.t1&&T<FLY3.t1+1.2?'捕った！<small>スタート</small>':CP===1&&T>=hitT()+2.55&&T<hitT()+3.8?'打球が落ちた<small>三塁へ</small>':'';$('big').innerHTML=bg;$('big').classList.toggle('on',!!bg)}
 // 影：太陽の向きはそのまま、走者のまわりだけ影を作る
 if(ready){const h=B.Hips.getWorldPosition(new V3());key.target.position.set(h.x,GY,h.z);key.position.set(h.x+5,GY+12.25,h.z+6.4);key.target.updateMatrixWorld()}
 // カメラ
 const A=AIM();aimS=aimS?aimS.lerp(A,.2):A;
 const c=CAMS[camSel];if(c.a!=null){camA+=(tA-camA)*.12;camE+=(tE-camE)*.12;camD+=(tD-camD)*.12}
 const ct=camTarget();camP.lerp(ct.pos,.16);camL.lerp(ct.look,.16);camFov+=(ct.fov-camFov)*.14;
 cam.position.copy(camP);cam.lookAt(camL);if(Math.abs(cam.fov-camFov)>.01){cam.fov=camFov;cam.updateProjectionMatrix()}
 if(DQ)DQ.update();
 R.render(S,cam)}
POFF=poffOf(CP);
{const ct=camTarget();camP.copy(ct.pos);camL.copy(ct.look)}
[...$('plays').children].forEach((c,j)=>c.classList.toggle('sel',j===CP));renderKeys();renderParts();renderSliders();tr.max=endT();
requestAnimationFrame(frame);
window.__b={get PB(){return PB},get PMODEL(){return PMODEL},PROOT,fkAt,swingAng,hjAt,legSag,cfgAt,get K(){return K},get KS(){return KS},get G(){return G},get T(){return T},set T(v){T=v},get ready(){return ready},get PREADY(){return PREADY},get GPL(){return GPL},get groups(){return groups},
 B,POSE,ROOT,S,R,rs,RA,setPlay,pathAt,headOf,gaitPose,ankleRel,legIK,hv,selectKey,compute,poseAt,applyPose,lookAt,ballAt,get model(){return model},get SKIN(){return SKIN},get CP(){return CP},get HELM(){return HELM},
 setA:(a,e,d)=>{tA=camA=a;tE=camE=e;if(d)tD=camD=d},cam:i=>{setCamSel(i)},
 camAt:(p,l,f)=>{CAMS.push({n:'dbg',pos:new V3(...p),look:new V3(...l),fov:f});setCamSel(CAMS.length-1)},
 set:(k,v)=>{ST[k]=v;syncOpts();if(k==='ph'&&PREADY){calibP();relP()}if(k==='bat'&&ready)buildHelmet();if(k==='glv')showGloveP();dirty=true},get PGLV(){return PGLV},get GLOVED(){return GLOVED},glvTest:(gi,x,y,z)=>{const m=makeGlove(gi,new V3(0,0,0),new V3(0,1,0),new V3(0,0,1),new V3(1,0,0));m.position.set(x,y,z);S.add(m);dirty=true;return 1},
 studio:on=>{if(!window.__sv){window.__sv=[];S.children.forEach(o=>{if(o!==ROOT&&!o.isLight&&o!==ballM&&o!==halo&&o!==key.target&&o.visible)window.__sv.push(o)})}
  window.__sv.forEach(o=>o.visible=!on);if(on){if(!window.__gp){const g=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.MeshStandardMaterial({color:lin(0xd9dde4),roughness:1}));g.rotation.x=-Math.PI/2;g.position.y=GY;g.receiveShadow=true;S.add(g);window.__gp=g}
   window.__gp.visible=true;S.background=lin(0xdfe3ea);S.fog=null;window.__hideP=1}else{if(window.__gp)window.__gp.visible=false;S.background=lin(0x0b1220);S.fog=new THREE.Fog(lin(0x0b1220),60,230);window.__hideP=0}},
 facing:t=>{applyPose(poseLook(t));model.updateMatrixWorld(true);const q=B.Hips.getWorldQuaternion(new Q()),f=new V3(0,0,1).applyQuaternion(q);const h=B.Hips.getWorldPosition(new V3());return{h:Math.atan2(f.x,f.z)/D2R,p:h.toArray()}},
 probe:t=>{applyPose(poseLook(t));model.updateMatrixWorld(true);const f=n=>B[n].getWorldPosition(new V3()).toArray();return{hips:f('Hips'),head:f('Head'),lf:f('LeftFoot'),rf:f('RightFoot'),lt:f('LeftToeBase'),rt:f('RightToeBase'),lh:f('LeftHand'),rh:f('RightHand')}}};
}
</script>
</body>
</html>
