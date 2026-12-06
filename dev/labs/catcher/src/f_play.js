
/* ---------- 来る球：重力・空気抵抗・回転の力（投球フォーム工房と同じ計算）。低い球は地面で弾む ---------- */
const RHO=1.2,RB=.0366,AB=Math.PI*RB*RB,MB=.145,KA=.5*RHO*AB/MB,DT=1/400;
const PITCH=[{n:'ストレート',kmh:148,rpm:2300,pos:0,eff:95},{n:'ツーシーム',kmh:144,rpm:2200,pos:25,eff:90},{n:'カットボール',kmh:139,rpm:2350,pos:-60,eff:50},
 {n:'スライダー',kmh:131,rpm:2450,pos:-110,eff:38},{n:'カーブ',kmh:116,rpm:2550,pos:-180,eff:78},{n:'フォーク',kmh:137,rpm:1170,pos:-5,eff:82},{n:'チェンジアップ',kmh:128,rpm:1750,pos:40,eff:90}];
const PCOL=[0xffd23f,0xff8a3d,0x7fd0ff,0x6ee7a8,0xc792ea,0xff6b8b,0xe8e8e8];
const COLX=[.33,.15,0,-.15,-.33],ROWY=[ZT+.1,ZT-.1,(ZT+ZB)/2,ZB+.1,ZB-.1];   // 外の列・段はゾーンの縁から少し外れた際どい球（フレーミングの対象）
const relP=()=>new V3(.44*ST.ph,1.52,-1.665);              // 投手のリリース（高さ1.77m・横44cm・踏み込み1.59m）
function spinOf(i){const g=PITCH[i],phi=(28.5+g.pos)*D2R,wt=new V3(Math.cos(phi),-ST.ph*Math.sin(phi),0);return{wt,rate:g.rpm*2*Math.PI/60,eff:g.eff/100}}
function simPitch(p0,v0,sp){const p=p0.clone(),v=v0.clone(),pts=[p.clone()];let t=0,bounce=null;const cr=new V3();
 while(p.z>CZ-.5&&t<1.8){const s=v.length();let ax=-KA*.33*s*v.x,ay=-KA*.33*s*v.y-9.8,az=-KA*.33*s*v.z;
  if(!bounce){const S_=RB*sp.rate*sp.eff/s,CL=Math.min(.3,.8*S_);cr.crossVectors(sp.wt,v).normalize();const m=KA*CL*s*s;ax+=cr.x*m;ay+=cr.y*m;az+=cr.z*m}
  v.x+=ax*DT;v.y+=ay*DT;v.z+=az*DT;p.addScaledVector(v,DT);t+=DT;
  if(p.y<GY+RB&&v.y<0){p.y=GY+RB;v.y*=-.42;v.x*=.75;v.z*=.78;if(!bounce)bounce={p:p.clone(),t}}   // 土で弾む（勢いと回転を失う）
  pts.push(p.clone())}
 return{pts,t,bounce}}
const atT=(pts,dt,t)=>{const f=clamp(t/dt,0,pts.length-1),i=Math.floor(f),j=Math.min(i+1,pts.length-1);return pts[i].clone().lerp(pts[j],f-i)};
function tAtZ(pts,dt,z){for(let i=1;i<pts.length;i++)if(pts[i].z<=z){const u=(pts[i-1].z-z)/(pts[i-1].z-pts[i].z);return(i-1+u)*dt}return(pts.length-1)*dt}
function aimAt(i,tx,ty,zt,P0){const p0=(P0||relP()).clone(),s=PITCH[i].kmh/3.6,sp=spinOf(i);let t0=(p0.z-zt)/s;
 const v0=new V3((tx-p0.x)/t0,(ty-p0.y)/t0+4.9*t0,-s).normalize().multiplyScalar(s);let r;
 for(let k=0;k<8;k++){r=simPitch(p0,v0,sp);const tp=tAtZ(r.pts,DT,zt),e=atT(r.pts,DT,tp),ex=tx-e.x,ey=ty-e.y;if(Math.abs(ex)+Math.abs(ey)<.002)break;
  v0.x+=ex/tp;v0.y+=ey/tp;v0.normalize().multiplyScalar(s)}
 return{p0,v0,sp,sim:r}}

/* ---------- 送球：空気抵抗と逆回転（揚力）。二塁ベースの上、ひざの高さへ届くように投げ出す角度を合わせる ---------- */
const SB=new V3(0,GY,HB.z+38.795),SBT=new V3(0,GY+.5,HB.z+38.795);
function simThrow(p0,v0,w,zEnd){const p=p0.clone(),v=v0.clone(),pts=[p.clone()],dt=1/400;let t=0;const cr=new V3();
 while(p.z<zEnd&&t<3){const s=v.length(),Sp=RB*w.length()/s,CL=Sp/(2.32*Sp+.4);let ax=-KA*.35*s*v.x,ay=-KA*.35*s*v.y-9.8,az=-KA*.35*s*v.z;
  cr.crossVectors(w,v).normalize();const m=KA*CL*s*s;ax+=cr.x*m;ay+=cr.y*m;az+=cr.z*m;
  v.x+=ax*dt;v.y+=ay*dt;v.z+=az*dt;p.addScaledVector(v,dt);t+=dt;if(p.y<GY+RB&&v.y<0){p.y=GY+RB;v.y*=-.4;v.x*=.8;v.z*=.8}pts.push(p.clone())}
 return{pts,dt,t,end:p.clone()}}
function aimThrow(p0,s){const tg=SBT,dir=tg.clone().sub(p0).normalize();let r,v0,w;
 for(let k=0;k<16;k++){v0=dir.clone().multiplyScalar(s);w=new V3().crossVectors(dir,UPV).normalize().multiplyScalar(1700*2*Math.PI/60*.85);
  r=simThrow(p0,v0,w,tg.z);const e=r.end,d=p0.distanceTo(tg),ey=tg.y-e.y,ex=tg.x-e.x;if(Math.abs(ey)+Math.abs(ex)<.004)break;dir.y+=ey/d*.95;dir.x+=ex/d*.95;dir.normalize()}
 return{p0,v0,pts:r.pts,dt:r.dt,t:r.t,end:r.end,kmh:s*3.6,ang:Math.asin(clamp(v0.y/s,-1,1))/D2R}}
/* ワンバウンドを胸当てで受けた球：前へ小さく跳ね、転がって止まる */
function simBlock(pc,vc){const p=pc.clone(),v=new V3(vc.x*.06,1.05,2.1),pts=[p.clone()],dt=1/240;let t=0;
 while(t<1.6){v.y-=9.8*dt;p.addScaledVector(v,dt);if(p.y<GY+RB){p.y=GY+RB;if(v.y<0)v.y*=-.32;v.x*=.9;v.z*=.9}if(p.y<=GY+RB+.001){v.x*=1-2.2*dt;v.z*=1-2.2*dt}t+=dt;pts.push(p.clone())}
 return{pts,dt,t,end:p.clone()}}

/* ---------- 計算：コース → 来る球 → 捕る所（ミットとからだ）→ 送球 ---------- */
let PT=null,CT=null,TH=null,BL=null,dirty=true,lastCalc=0;
function addD(o,d,s){for(const p in d){o[p]=o[p]||{};for(const k in d[p])o[p][k]=(o[p][k]||0)+d[p][k]*s}}
/* ワンバウンドを止める形：両ひざを落とし、ミットで股の間をふさぎ、胸を前にかぶせる */
const BLOCK={hip:{x:0,y:-52,z:-2,yaw:0,pitch:16,roll:0},sp:{p:12,y:0,r:0},hd:{y:0,p:-10},lh:{x:0,y:26,z:22,az:0,el:15,tt:180},rh:{x:-4,y:30,z:16,az:0,el:-10,tt:0,g:90},
 eb:{r:-10,l:-10},ll:{x:9,y:-3,z:-20,k:-6,ke:0,fp:-160,fy:6,fr:0},rl:{x:-9,y:-3,z:-20,k:6,ke:0,fp:-160,fy:-6,fr:0}};
function catchMD(bc,vl,ic,ir){const bx=bc.x,by=bc.y,low=by<.5,high=by>1;
 // ミットは横に寝かせて持つ（親指が下、ほかの指が上、指先は捕手の右へ）。上の指の側を少し投手側へ倒す
 let n=vl.clone().negate(),tt=90;
 if(low){n.y+=(.5-by)*2.6;tt=150+(.5-by)*120+bx*120}             // 低め：指先を下へ（三塁側の低めは左下、一塁側の低めは右下）
 else{n.y-=.14;tt+=bx>0?-bx*150:-bx*60;if(high)tt-=(by-1)*160}
 n.normalize();tt=clamp(tt,-10,215);
 const az=Math.atan2(-n.x,n.z)/D2R,el=Math.asin(clamp(n.y,-1,1))/D2R,L=K[ic].lh,R0=K[ir].lh;
 addD(MD[ic],{lh:{x:bx*100-L.x,y:by*100-L.y,z:bc.z*100-L.z,az:az-L.az,el:el-L.el,tt:tt-L.tt}},1);
 addD(MD[ir],{lh:{x:(bx*100-R0.x)*.25,y:(by*100-R0.y)*.25,az:(az-R0.az)*.2,el:(el-R0.el)*.2,tt:(tt-R0.tt)*.15}},1);
 const sy=high?(by-1)*65:low?-(.5-by)*16:0,sp=high?-(by-1)*30:low?(.5-by)*40:0,
  sh=low?(bx<-.2?1.8:1.5):1,body={hip:{x:bx*45*sh,y:sy,roll:-bx*10},sp:{p:sp,r:bx*36*sh,y:bx*14},ll:{x:bx*38*sh},rl:{x:bx*38*sh}};   // 横の球へは両足ごと少し寄って、ひざがつま先と同じ向きのまま捕る（内股にしない）
 addD(MD[ic],body,1);addD(MD[ir],body,.55);if(ST.thr)addD(MD[ic+1],body,.3)}
function blockMD(bc,ic,ir){const sh=clamp(bc.x,-.45,.45),tg=clone(BLOCK);
 tg.hip.x+=sh*80;tg.rh.x+=sh*100;tg.ll.x+=sh*80;tg.rl.x+=sh*80;          // 体ごと球の正面へ動く
 tg.lh.x=bc.x*100;tg.lh.y=clamp(bc.y*100,8,60);tg.lh.z=bc.z*100;               // ミットは球が来る所（股の間の低い所）でふさぐ
 for(const[k,w]of[[ic,1],[ir,.6]])for(const p in tg){const d={};for(const f in tg[p])d[f]=(tg[p][f]-K[k][p][f])*w;addD(MD[k],{[p]:d},1)}}
/* フレーミング：ゾーンの縁（外側12cm以内）の球は、捕ったあとミットをゾーンの内側へ最大6cmだけ止める */
function frameShift(){const q=atT(PT.sim.pts,DT,tAtZ(PT.sim.pts,DT,PF)),dx=q.x>ZX?ZX-q.x:q.x<-ZX?-ZX-q.x:0,dy=q.y>ZT?ZT-q.y:q.y<ZB?ZB-q.y:0,out=Math.hypot(dx,dy);
 if(out>.12)return null;let fx=dx,fy=dy;
 if(out===0){fx=Math.abs(q.x)>ZX-.07?-Math.sign(q.x)*.02:0;fy=q.y>ZT-.07?-.02:q.y<ZB+.07?.02:0}
 const m=Math.hypot(fx,fy);if(m<1e-4)return null;const k=Math.min(1,.06/m);return{x:fx*k*100,y:fy*k*100}}
function pitchRel(){if(!PREADY)return relP();applyPoseP(sampleP(PREL));PMODEL.updateMatrixWorld(true);return palmBallP(new V3())}
function compute(){ROOT.updateMatrixWorld(true);model.updateMatrixWorld(true);
 const[cc,cr]=ST.c,dirt=cr===5,ic=kIdx(CATCH),ir=kIdx(REACH);
 const zc=CZ+(dirt?.22:MZ),P0=pitchRel();     // 投げ出す位置＝投手の手（リリースのコマ）の球
 if(dirt){let best=null;for(const zb of[.5,.8,1.1,1.4,1.7,2,2.3]){const q=aimAt(ST.pt,COLX[cc]*.85,GY+.045,PF+zb,P0),p=atT(q.sim.pts,DT,tAtZ(q.sim.pts,DT,zc)),e=Math.abs(p.y-(GY+.26));if(!best||e<best.e)best={q,e}}PT=best.q}   // 弾んだ球がミットの高さ（26cm）で届くワンバウンド
 else PT=aimAt(ST.pt,COLX[cc],ROWY[cr],PF,P0);
 const tA=tAtZ(PT.sim.pts,DT,zc),pc=atT(PT.sim.pts,DT,tA),vc=pc.clone().sub(atT(PT.sim.pts,DT,tA-.005)).divideScalar(.005);
 PT.tA=tA;PT.tRel=K[ic].t-tA;POFF=PT.tRel-PREL;            // 投手の動きを、リリースが球の投げ出しと重なるようにずらす
 let strike=false;for(const q of PT.sim.pts){if(q.z>PF||q.z<HB.z)continue;if(Math.abs(q.x)<=ZX&&q.y>=ZB-RB&&q.y<=ZT+RB){strike=true;break}}
 if(PT.sim.bounce&&PT.sim.bounce.p.z>HB.z)strike=false;
 const bc=toL(pc),vl=toL(pc.clone().add(vc)).sub(bc).normalize();
 MD=K.map(()=>({}));ENDHOLD=!ST.thr||dirt;FRAME=null;BH=null;TH=null;BL=null;
 if(dirt)blockMD(bc,ic,ir);else catchMD(bc,vl,ic,ir);
 if(ST.rh&&!dirt)for(let k=1;k<=ic;k++){const w=k===1?.5:1,lh=K[k].lh,ml=MD[k].lh||{},r=K[k].rh,mx=lh.x+(ml.x||0),my=lh.y+(ml.y||0),mz=lh.z+(ml.z||0);   // 走者ありは、右手をミットの後ろに軽く握って置く
  addD(MD[k],{rh:{x:(mx-3-r.x)*w,y:(my-4-r.y)*w,z:(mz-12-r.z)*w,az:(0-r.az)*w,el:(5-r.el)*w,tt:(0-r.tt)*w,g:(92-r.g)*w}},1)}
 if(!dirt&&ST.frm)FRAME=frameShift();
 if(dirt)BL=simBlock(pc,vc);
 CT={pc,vc,bc,dirt,strike,spd:vc.length()*3.6};
 if(ST.thr&&!dirt){const ix=kIdx(XFER),il=kIdx(RELEASE);BH=[K[ix].t-.07,K[il].t+.01];
  LOOK.copy(toL(SBT));applyPose(sample(K[il].t));model.updateMatrixWorld(true);const p0=toW(POSE.rb);
  TH=aimThrow(p0,ST.tv/3.6);TH.tRel=K[il].t;TH.ex=K[il].t-K[ic].t;TH.pop=TH.ex+TH.t}
 showStats();setLines();tr.max=dur()}
function showStats(){const p=PITCH[ST.pt],row=(a,b)=>`<div><span>${a}</span><b>${b}</b></div>`;
 $('stats').innerHTML=[['球種',p.n],['捕るときの球速',Math.round(CT.spd)+'<small>km/h</small>'],['捕った高さ',Math.round((CT.pc.y-GY)*100)+'<small>cm</small>'],
  ['捕った左右',(Math.abs(CT.pc.x)<.005?'真ん中':(CT.pc.x>0?'三塁側 ':'一塁側 ')+Math.abs(Math.round(CT.pc.x*100))+'<small>cm</small>')],['判定',CT.dirt?'ボール（ワンバウンド）':CT.strike?'ストライク':'ボール'],
  ['フレーミング',FRAME?Math.round(Math.hypot(FRAME.x,FRAME.y))+'<small>cm 寄せる</small>':'なし']].map(([a,b])=>row(a,b)).join('');
 $('stats2').innerHTML=TH?[['捕ってから投げるまで',TH.ex.toFixed(2)+'<small>秒</small>'],['送球の速さ',Math.round(TH.kmh)+'<small>km/h</small>'],['送球の時間',TH.t.toFixed(2)+'<small>秒</small>'],
  ['ポップタイム',TH.pop.toFixed(2)+'<small>秒</small>'],['二塁で届いた高さ',Math.round((TH.end.y-GY)*100)+'<small>cm</small>'],['投げ出しの角度',(TH.ang>=0?'上 ':'下 ')+Math.abs(TH.ang).toFixed(1)+'<small>°</small>']].map(([a,b])=>row(a,b)).join(''):'';
 const r=CT.dirt?'ワンバウンドを体で前に止めた':TH?`ポップタイム <b>${TH.pop.toFixed(2)}秒</b>（${TH.pop<1.9?'強肩':TH.pop<2.05?'MLB平均なみ':'もう少し速く'}）`:`<b>${CT.strike?'ストライク':'ボール'}</b>を捕球`;
 $('res').innerHTML=r;$('big').innerHTML=CT.dirt?'ブロッキング':TH?`ポップタイム ${TH.pop.toFixed(2)}秒<small>送球 ${Math.round(TH.kmh)}km/h・捕ってから投げるまで ${TH.ex.toFixed(2)}秒</small>`:`${CT.strike?'ストライク':'ボール'}<small>${Math.round(CT.spd)}km/h</small>`}

/* ---------- 表示：投球と送球の線、ボール、二塁の的 ---------- */
const ball=new THREE.Mesh(new THREE.SphereGeometry(RB,18,14),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.4}));ball.castShadow=true;S.add(ball);
const mkLine=(n,col,op)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(n*3),3));g.setDrawRange(0,0);const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:col,transparent:true,opacity:op}));l.frustumCulled=false;S.add(l);return l};
const pLine=mkLine(200,0xffd23f,.85),tLine=mkLine(300,0x7fd0ff,.95);
const halo=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.3,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,opacity:.75}));s.visible=false;S.add(s);return s})();
const ring=new THREE.Mesh(new THREE.RingGeometry(.2,.27,40),new THREE.MeshBasicMaterial({color:0x7fd0ff,transparent:true,opacity:.85,side:THREE.DoubleSide}));ring.position.copy(SBT);S.add(ring);
function setLines(){const tc=K[kIdx(CATCH)].t,arr=pLine.geometry.attributes.position.array,n=200,end=PT.tA;
 for(let j=0;j<n;j++){const q=atT(PT.sim.pts,DT,end*j/(n-1));arr[j*3]=q.x;arr[j*3+1]=q.y;arr[j*3+2]=q.z}pLine.geometry.attributes.position.needsUpdate=true;pLine.material.color.setHex(PCOL[ST.pt]);
 if(TH){const a=tLine.geometry.attributes.position.array,m=300;for(let j=0;j<m;j++){const q=atT(TH.pts,TH.dt,TH.t*j/(m-1));a[j*3]=q.x;a[j*3+1]=q.y;a[j*3+2]=q.z}tLine.geometry.attributes.position.needsUpdate=true}
 ring.visible=!!TH}
const dur=()=>Math.max(K[K.length-1].t+.3,endT()+.05);
function endT(){const tc=K[kIdx(CATCH)].t;if(!CT)return K[K.length-1].t;if(CT.dirt)return tc+1.5;if(ENDHOLD)return tc+1;return Math.max(K[K.length-1].t,TH?TH.tRel+TH.t+.6:0)}
function ballAt(t){if(!PT)return null;if(t<PT.tRel)return PREADY?palmBallP(new V3()):null;   /* 投げる前は投手の手の中 */const tc=K[kIdx(CATCH)].t;
 if(t<tc)return atT(PT.sim.pts,DT,t-PT.tRel);
 if(CT&&CT.dirt){const u=t-tc;return BL?(u<=BL.t?atT(BL.pts,BL.dt,u):BL.end):CT.pc}
 if(TH&&t>=TH.tRel){const u=t-TH.tRel;return u<=TH.t?atT(TH.pts,TH.dt,u):TH.end}
 const m=toW(POSE.mitt);if(BH&&t>=BH[0]){const a=clamp((t-BH[0])/.07,0,1);return m.lerp(toW(POSE.rb),a*a*(3-2*a))}
 return m}
const sm01=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
function mittCloseAt(t){if(!CT)return 0;const tc=K[kIdx(CATCH)].t;if(t<tc-.025)return 0;
 const sq=sm01((t-tc+.025)/.075);                        // 球が入るのに合わせて閉じる
 if(CT.dirt)return .35*sq;
 if(BH&&t>BH[0]-.07)return 1-.72*sm01((t-(BH[0]-.07))/.07);   // 右手に渡すときは少し開く
 return sq}
function lookAt(t){if(!PT||t<PT.tRel)return toL(PT?PT.p0:relP());const tc=K[kIdx(CATCH)].t;
 if(t<tc+.05){const p=atT(PT.sim.pts,DT,Math.min(t,tc-.002)-PT.tRel);return toL(p)}
 if(CT.dirt){const p=ballAt(t);return toL(p||CT.pc)}
 if(TH){const ix=K[kIdx(XFER)].t,u=clamp((t-tc-.05)/Math.max(.05,ix-tc-.05),0,1),s=u*u*(3-2*u);return toL(CT.pc).lerp(toL(SBT),s)}
 return toL(CT.pc)}
/* ストライクゾーンの前の面（本塁の前の縁）。うすく表示 */
{const z=PF,g=new THREE.BufferGeometry().setFromPoints([new V3(ZX,ZB,z),new V3(-ZX,ZB,z),new V3(-ZX,ZT,z),new V3(ZX,ZT,z)]);
 const l=new THREE.LineLoop(g,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.28,depthWrite:false}));S.add(l)}

/* ---------- UI：コマと部位 ---------- */
let T=0,playing=false,speed=.25,selK=kIdx(CATCH),selP='lh';
const tr=$('time');
function renderKeys(){$('keys').innerHTML=K.map((k,i)=>`<button class="chip keych${i===selK?' sel':''}" data-k="${i}">${k.n}<small>${k.t.toFixed(3)}s</small></button>`).join('')}
function renderParts(){$('parts').innerHTML=PARTS.map(([id,nm])=>`<button class="chip${id===selP?' sel':''}" data-p="${id}">${nm}</button>`).join('')}
function renderSliders(){const def=PARTS.find(p=>p[0]===selP),k=K[selK],dirt=ST.c[1]===5,auto=selP==='lh'&&k.n===CATCH&&!dirt,blk=dirt&&(k.n===CATCH||k.n===REACH);
 const md=MD[selK],mod=md&&md[selP]&&Object.values(md[selP]).some(x=>Math.abs(x)>.05);
 $('sliders').innerHTML=`<h2>${k.n}・${def[1]}</h2>`+def[2].map(([f,lab,mn,mx,u])=>`<div class="sl"><label for="s_${f}">${lab}</label><input type="range" id="s_${f}" data-f="${f}" min="${mn}" max="${mx}" step="1" value="${k[selP][f]}"${auto?' disabled':''}><output id="o_${f}">${auto?'自動':Math.round(k[selP][f])+u}</output></div>`).join('')
  +(auto?'<p class="note">捕球のコマのミットは、来た球の位置と向きに合わせて自動で決まります。構えのミットの位置は「捕球の構え」のコマで動かせます。</p>':'')
  +(blk?'<p class="note">ワンバウンドの球では、このコマは「両ひざを落として体で止める形」に自動で置き換わります。</p>':'')
  +(mod&&!auto&&!blk?'<p class="note">このコマにはコースや右手の置き方の分が上乗せされています。ここの数値は上乗せ前の値です。</p>':'');
 $('kt').min=selK?K[selK-1].t+.005:0;$('kt').max=selK<K.length-1?K[selK+1].t-.005:5;$('kt').value=k.t;$('ktv').textContent=k.t.toFixed(3)+'s';$('kt').disabled=selK===0}
function stop(){playing=false;$('play').textContent='▶'}
function selectKey(i){followOn=false;selK=clamp(i,0,K.length-1);T=K[selK].t;stop();renderKeys();renderSliders()}
$('keys').onclick=e=>{const b=e.target.closest('[data-k]');if(b)selectKey(+b.dataset.k)};
$('parts').onclick=e=>{const b=e.target.closest('[data-p]');if(!b)return;selP=b.dataset.p;renderParts();renderSliders()};
$('sliders').oninput=e=>{const f=e.target.dataset.f;if(!f)return;const def=PARTS.find(p=>p[0]===selP)[2].find(d=>d[0]===f);
 K[selK][selP][f]=+e.target.value;$('o_'+f).textContent=e.target.value+def[4];T=K[selK].t;stop();save();dirty=true};
$('kt').oninput=e=>{const v=+e.target.value;K[selK].t=v;$('ktv').textContent=v.toFixed(3)+'s';T=v;renderKeys();save();dirty=true};
$('play').onclick=()=>{playing=!playing;followOn=false;if(playing&&T>=endT()-.01)T=0;$('play').textContent=playing?'❚❚':'▶'};
tr.max=dur();tr.oninput=()=>{T=+tr.value;stop();followOn=false};
$('spd').innerHTML=[['0.1',.1],['0.25',.25],['0.5',.5],['1倍',1]].map(([l,v])=>`<button class="chip${v===speed?' sel':''}" data-v="${v}">${l}</button>`).join('');
$('spd').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;speed=+b.dataset.v;[...$('spd').children].forEach(c=>c.classList.toggle('sel',c===b))};
$('copy').onclick=async()=>{const s=JSON.stringify({keys:K,set:{thr:ST.thr,rh:ST.rh,frm:ST.frm,tv:ST.tv,mc:ST.mc}});$('io').hidden=false;$('io').value=s;try{await navigator.clipboard.writeText(s);toast('コピーしました')}catch(e){$('io').select();toast('下の枠の文字を長押しでコピーしてください')}};
$('paste').onclick=()=>{$('io').hidden=false;$('iorow').hidden=false;$('io').value='';$('io').focus()};
$('load').onclick=()=>{try{const v=JSON.parse($('io').value),keys=Array.isArray(v)?v:v&&v.keys;if(!okKeys(keys))throw 0;K=keys;
 const t=!Array.isArray(v)&&v.set;if(t){for(const k of['thr','rh','frm'])if(t[k]===0||t[k]===1)ST[k]=t[k];if(typeof t.tv==='number')ST.tv=clamp(Math.round(t.tv),105,150);if([0,1,2].includes(t.mc))ST.mc=t.mc;saveST();syncOpts();paintMitt()}
 save();selectKey(kIdx(CATCH));dirty=true;toast('読み込みました')}catch(e){toast('データの形式が違います')}};
$('reset').onclick=()=>{K=clone(DEF);save();selectKey(selK);dirty=true;toast('最初のフォームに戻しました')};

/* ---------- 設定のボタン ---------- */
$('ptype').innerHTML=PITCH.map((p,i)=>`<button class="chip" data-i="${i}">${p.n}<small style="font:500 11px Oswald;margin-left:4px;opacity:.75">${p.kmh}</small></button>`).join('');
$('course').innerHTML=Array.from({length:30},(_,k)=>{const c=k%5,r=(k/5)|0,z=c>0&&c<4&&r>0&&r<4,d=r===5;
 return`<button class="cc${z?' z':''}${d?' d':''}" data-c="${c}" data-r="${r}" aria-label="${d?'ワンバウンド ':'コース '+(r+1)+'段目 '}${c+1}列目">${d&&c===2?'土':''}</button>`}).join('');
function syncOpts(){for(const id of['thr','rh','frm','ph','mc','glv'])[...$(id).children].forEach(c=>c.classList.toggle('sel',+c.dataset.v===+ST[id]));
 [...$('ptype').children].forEach((c,i)=>c.classList.toggle('sel',i===ST.pt));
 [...$('course').children].forEach(c=>c.classList.toggle('sel',+c.dataset.c===ST.c[0]&&+c.dataset.r===ST.c[1]));
 $('tv').value=ST.tv;$('tvv').textContent=ST.tv+'km/h';$('tv').disabled=!ST.thr;
 $('follow').textContent='送球を追う：'+(ST.follow?'オン':'オフ');$('follow').classList.toggle('sel',!!ST.follow);
 const nt=[ST.thr?'二塁へ送球：捕りながら腰を上げ、右足を体の下へ運んで球を右手に握り替え、左足を二塁へ踏み出して投げます。':'捕るだけ：捕ったらミットをその場で止めて、審判に見せます。',
  ST.rh?'右手はミットの後ろに軽く握って置き、すぐに握り替えられるようにします（走者がいるとき）。':'右手は右足の後ろに隠します（ファウルチップから守る。走者がいないとき）。',
  ST.c[1]===5?'ワンバウンド：両ひざを落としてミットで股の間をふさぎ、胸で球を前に落とします。':''].filter(Boolean).join('\n');
 $('optnote').textContent=nt}
const opt=(id,k,f)=>$(id).onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;ST[k]=+b.dataset.v;saveST();syncOpts();if(f)f();dirty=true};
opt('thr','thr',()=>{T=0;stop()});opt('rh','rh',()=>selectKey(kIdx('捕球の構え')));opt('frm','frm');opt('ph','ph',()=>{if(PREADY)calibP();camPh()});opt('glv','glv',()=>showGloveP());opt('mc','mc',()=>{paintMitt();if(!playing)T=K[kIdx('捕球の構え')].t});
$('tv').oninput=e=>{ST.tv=+e.target.value;saveST();syncOpts();dirty=true};
$('ptype').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;ST.pt=+b.dataset.i;saveST();syncOpts();dirty=true};
$('course').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;ST.c=[+b.dataset.c,+b.dataset.r];saveST();syncOpts();renderSliders();dirty=true};
$('go').onclick=()=>{T=0;playing=true;followOn=false;$('play').textContent='❚❚'};
$('follow').onclick=()=>{ST.follow=ST.follow?0:1;saveST();syncOpts()};
syncOpts();renderKeys();renderParts();renderSliders();

/* ---------- カメラ ---------- */
const AIM=()=>{const h=ready?B.Hips.getWorldPosition(new V3()):new V3(CX,0,CZ);return new V3(CX+(h.x-CX)*.5,GY+.62+Math.max(0,h.y-GY-.35)*.55,CZ+.22+(h.z-CZ)*.85)};   // 捕手の腰を追う（送球で前へ出ても画面の真ん中）
const CAMS=[{n:'三塁側',a:90,e:7,d:3.6},{n:'投手側',a:0,e:9,d:3.9},{n:'後ろ',a:180,e:14,d:3.5},{n:'一塁側',a:-90,e:7,d:3.6},{n:'真上',a:0,e:84,d:4.8},
 {n:'センター',pos:new V3(-1.1,GY+3.2,22),look:new V3(0,GY+.85,CZ+.4),fov:5.5},{n:'投手の後ろ',pos:new V3(-1.3,GY+10,50),look:new V3(.25,GY-.75,-20),fov:5.3},{n:'投手と捕手',pos:new V3(1.8,GY+4.7,-34),look:new V3(.3,GY+.2,-11.5),fov:21},{n:'送球',ball:1}];
function camPh(){const c=CAMS.find(c=>c.n==='投手の後ろ');c.pos.x=-1.3*ST.ph;c.look.x=.25*ST.ph}camPh();   // 投げる腕が画面の外側に来るよう、利き腕に合わせて少し横から撮る
let followOn=false,camSel=0,camA=90,camE=7,camD=3.6,tA=camA,tE=camE,tD=camD;
const camP=new V3(),camL=AIM();let camFov=35;
$('cams').innerHTML=CAMS.map((c,i)=>`<button class="btn cam${i===camSel?' sel':''}" data-c="${i}">${c.n}</button>`).join('');
function setCamSel(i){camSel=i;followOn=false;const c=CAMS[i];if(c.a!=null){tA=c.a;tE=c.e;tD=c.d}[...$('cams').children].forEach((x,j)=>x.classList.toggle('sel',j===i))}
$('cams').onclick=e=>{const b=e.target.closest('[data-c]');if(b)setCamSel(+b.dataset.c)};
let drg=null;cv.addEventListener('pointerdown',e=>{drg={x:e.clientX,y:e.clientY}});addEventListener('pointerup',()=>drg=null);addEventListener('pointercancel',()=>drg=null);
addEventListener('pointermove',e=>{if(!drg)return;if(CAMS[camSel].a==null)return;tA-=(e.clientX-drg.x)*.4;tE=clamp(tE+(e.clientY-drg.y)*.25,-5,88);camA=tA;camE=tE;drg={x:e.clientX,y:e.clientY}});
cv.addEventListener('wheel',e=>{e.preventDefault();tD=clamp(tD*(e.deltaY>0?1.1:.9),1.5,30)},{passive:false});
function resize(){const w=cv.clientWidth,h=cv.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
new ResizeObserver(resize).observe(cv);resize();
{const a=camA*D2R,el=camE*D2R,L=AIM();camP.set(L.x+Math.sin(a)*Math.cos(el)*camD,L.y+Math.sin(el)*camD,L.z+Math.cos(a)*Math.cos(el)*camD)}

/* ---------- ループ ---------- */
let last=performance.now();
function phaseName(t){let n=K[0].n;for(const k of K)if(t>=k.t-1e-4)n=k.n;return n}
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;
 if(ready&&dirty&&now-lastCalc>110){dirty=false;lastCalc=now;compute()}
 const tc=K[kIdx(CATCH)].t,fast=TH&&T>TH.tRel+.08;            // 送球が飛んでいる間は少し速く
 if(playing){T+=dt*(fast?Math.max(speed,.5):speed);if(T>endT()){T=endT();stop()}}
 tr.value=Math.min(T,+tr.max);$('tlab').textContent=T.toFixed(3)+' 秒';
 $('phase').textContent=CT&&ENDHOLD&&T>tc?(CT.dirt?'ブロッキング':'捕球（止める）'):TH&&T>K[K.length-1].t?'送球':phaseName(T);
 if(PREADY){applyPoseP(sampleP(T-POFF));PMODEL.updateMatrixWorld(true);const h=PB.Hips.getWorldPosition(new V3());pShadow.visible=true;pShadow.position.set(h.x,.006,h.z);pShadow.scale.set(1.3,1.3,1)}
 if(ready){LOOK.copy(lookAt(T));applyPose(sample(T));setMittClose(mittCloseAt(T));
  const p=ballAt(T);ball.visible=!!p;if(p)ball.position.copy(p);
  const pd=PT?(T-PT.tRel)/PT.tA:0;pLine.geometry.setDrawRange(0,PT&&T>=PT.tRel?Math.max(2,Math.ceil(clamp(pd,0,1)*199)+1):0);
  const td=TH&&T>=TH.tRel?clamp((T-TH.tRel)/TH.t,0,1):0;tLine.geometry.setDrawRange(0,td>0?Math.max(2,Math.ceil(td*299)+1):0);
  halo.visible=ball.visible;if(halo.visible){halo.position.copy(ball.position);const hs=cam.position.distanceTo(ball.position)*.016*Math.tan(cam.fov*D2R/2)/.3153;halo.scale.set(hs,hs,1)}
  $('big').classList.toggle('on',!!CT&&(TH?T>=TH.tRel+TH.t:T>=tc+.05))}
 // カメラ
 const c=CAMS[camSel];let fov=35,lookT,posT;
 if(ST.follow&&TH&&T>TH.tRel+.05&&playing&&c.a!=null)followOn=true;
 if(c.ball||followOn){const b=ball.visible?ball.position:(TH?TH.end:SBT);const A=AIM();lookT=A.clone().lerp(b,.5);lookT.y=Math.max(lookT.y,GY+.8);posT=new V3(A.x+.35,GY+2.1,A.z-3.6);fov=38}
 else if(c.pos){posT=c.pos;lookT=c.look;fov=c.fov}
 else{camA+=(tA-camA)*.12;camE+=(tE-camE)*.12;camD+=(tD-camD)*.12;const a=camA*D2R,el=camE*D2R;lookT=AIM();
  posT=new V3(lookT.x+Math.sin(a)*Math.cos(el)*camD,lookT.y+Math.sin(el)*camD,lookT.z+Math.cos(a)*Math.cos(el)*camD)}
 camP.lerp(posT,.14);camL.lerp(lookT,.14);camFov+=(fov-camFov)*.14;
 cam.position.copy(camP);cam.lookAt(camL);if(Math.abs(cam.fov-camFov)>.01){cam.fov=camFov;cam.updateProjectionMatrix()}
 if(DQ)DQ.update();
 R.render(S,cam)}
requestAnimationFrame(frame);
window.__b={get PGLV(){return PGLV},get GLOVED(){return GLOVED},glvTest:(gi,x,y,z)=>{const m=makeGlove(gi,new V3(0,0,0),new V3(0,1,0),new V3(0,0,1),new V3(1,0,0));m.position.set(x,y,z);S.add(m);dirty=true;return 1},get K(){return K},get PB(){return PB},get PMODEL(){return PMODEL},get POFF(){return POFF},get PREADY(){return PREADY},sampleP,applyPoseP,palmBallP,ballAt,get pShadow(){return pShadow},get MD(){return MD},get T(){return T},set T(v){T=v},get ready(){return ready},get PT(){return PT},get TH(){return TH},get CT(){return CT},get BL(){return BL},get FRAME(){return FRAME},B,POSE,selectKey,
 setA:(a,e,d)=>{camSel=0;tA=camA=a;tE=camE=e;if(d)tD=camD=d},cam:i=>{setCamSel(i)},compute:()=>compute(),
 probe:t=>{LOOK.copy(lookAt(t));applyPose(sample(t));model.updateMatrixWorld(true);const f=n=>B[n].getWorldPosition(new V3()).toArray();const b=ballAt(t);
  return{mitt:toW(POSE.mitt).toArray(),rb:toW(POSE.rb).toArray(),ball:b&&b.toArray(),reachL:POSE.reachL,reachR:POSE.reachR,lh:f('LeftHand'),rh:f('RightHand'),head:f('Head'),hips:f('Hips'),lf:f('LeftFoot'),rf:f('RightFoot'),lt:f('LeftToeBase'),rt:f('RightToeBase')}},
 get model(){return model},get DQ(){return DQ},get GM(){return GM},rs,get SKIN(){return SKIN},S,ROOT,
 set:(k,v)=>{ST[k]=v;syncOpts();renderSliders();if(k==='mc')paintMitt();if(k==='glv')showGloveP();if(k==='ph'){if(PREADY)calibP();camPh()}dirty=true},camAt:(p,l,f)=>{CAMS.push({n:'dbg',pos:new V3(...p),look:new V3(...l),fov:f});camSel=CAMS.length-1;camP.set(...p);camL.set(...l);camFov=f}};
}
</script>
</body>
</html>
