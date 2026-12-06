/* ---------- 投手：投球フォーム工房と同じ選手モデル・同じ完成フォームで、マウンドから投げる。
   体の向きは投球フォーム工房と同じ（キャラクターの前＝三塁側、本塁＝キャラクターの左）。左投手は左右を反転して作る ---------- */
const PKEYS=[{"n":"セット","t":0,"hip":{"x":-3,"y":-3,"z":0,"yaw":0,"pitch":3,"roll":0},"sp":{"p":5,"y":0,"r":0},"hd":{"y":80,"p":2},"ra":{"az":30,"el":-60,"f":100,"rot":-45,"pr":10},"rh":{"p":15,"y":0},"la":{"az":-30,"el":-60,"f":100,"rot":-45,"pr":10},"lh":{"p":15,"y":0},"ll":{"x":22,"y":0,"z":0,"k":-10,"fp":0,"fy":5,"fr":0},"rl":{"x":-4,"y":0,"z":0,"k":5,"fp":0,"fy":0,"fr":0}},{"n":"足上げ開始","t":0.42,"hip":{"x":-4,"y":-2,"z":0,"yaw":-6,"pitch":2,"roll":0},"sp":{"p":5,"y":-2,"r":0},"hd":{"y":84,"p":2},"ra":{"az":30,"el":-63,"f":100,"rot":-45,"pr":10},"rh":{"p":15,"y":0},"la":{"az":-30,"el":-63,"f":100,"rot":-45,"pr":10},"lh":{"p":15,"y":0},"ll":{"x":10,"y":14,"z":8,"k":12,"fp":-14,"fy":-10,"fr":0},"rl":{"x":-4,"y":0,"z":0,"k":5,"fp":0,"fy":0,"fr":0}},{"n":"足上げ頂点","t":0.92,"hip":{"x":-5,"y":-1,"z":0,"yaw":-18,"pitch":-1,"roll":-2},"sp":{"p":4,"y":-5,"r":0},"hd":{"y":97,"p":0},"ra":{"az":28,"el":-68,"f":92,"rot":-45,"pr":10},"rh":{"p":15,"y":0},"la":{"az":-28,"el":-68,"f":92,"rot":-45,"pr":10},"lh":{"p":15,"y":0},"ll":{"x":-8,"y":50,"z":30,"k":15,"fp":-35,"fy":-30,"fr":0},"rl":{"x":-4,"y":0,"z":0,"k":5,"fp":0,"fy":0,"fr":0}},{"n":"真下に下ろす","t":1.18,"hip":{"x":6,"y":-7,"z":0,"yaw":-18,"pitch":0,"roll":-2},"sp":{"p":4,"y":-6,"r":0},"hd":{"y":97,"p":0},"ra":{"az":32,"el":-72,"f":86,"rot":-40,"pr":10},"rh":{"p":15,"y":0},"la":{"az":-32,"el":-72,"f":86,"rot":-40,"pr":10},"lh":{"p":15,"y":0},"ll":{"x":4,"y":17,"z":8,"k":30,"fp":-25,"fy":-28,"fr":10},"rl":{"x":-4,"y":0,"z":0,"k":14,"fp":0,"fy":0,"fr":0}},{"n":"かかと跳ね上げ","t":1.36,"hip":{"x":34,"y":-13,"z":0,"yaw":-14,"pitch":-2,"roll":0},"sp":{"p":3,"y":-8,"r":0},"hd":{"y":93,"p":0},"ra":{"az":130,"el":-58,"f":20,"rot":5,"pr":40},"rh":{"p":5,"y":0},"la":{"az":-82,"el":-20,"f":62,"rot":-5,"pr":-10},"lh":{"p":0,"y":0},"ll":{"x":52,"y":22,"z":4,"k":48,"fp":-22,"fy":-15,"fr":85},"rl":{"x":-3,"y":0,"z":0,"k":-15,"fp":0,"fy":0,"fr":10}},{"n":"着地直前","t":1.49,"hip":{"x":60,"y":-16,"z":0,"yaw":-2,"pitch":0,"roll":0},"sp":{"p":3,"y":-14,"r":-2},"hd":{"y":90,"p":-2},"ra":{"az":118,"el":-12,"f":74,"rot":58,"pr":20},"rh":{"p":0,"y":0},"la":{"az":-90,"el":12,"f":35,"rot":0,"pr":-40},"lh":{"p":0,"y":0},"ll":{"x":92,"y":9,"z":5,"k":-20,"fp":-8,"fy":22,"fr":40},"rl":{"x":0,"y":0,"z":0,"k":-40,"fp":5,"fy":0,"fr":25}},{"n":"着地","t":1.55,"hip":{"x":70,"y":-19,"z":0,"yaw":28,"pitch":4,"roll":2},"sp":{"p":3,"y":-32,"r":-4},"hd":{"y":60,"p":-10},"ra":{"az":100,"el":8,"f":92,"rot":88,"pr":0},"rh":{"p":-10,"y":0},"la":{"az":-92,"el":15,"f":40,"rot":10,"pr":-60},"lh":{"p":0,"y":0},"ll":{"x":108,"y":0,"z":6,"k":-72,"fp":0,"fy":50,"fr":0},"rl":{"x":12,"y":2,"z":0,"k":-50,"fp":-22,"fy":30,"fr":10}},{"n":"しなり","t":1.665,"hip":{"x":82,"y":-13,"z":0,"yaw":74,"pitch":14,"roll":2},"sp":{"p":16,"y":0,"r":6},"hd":{"y":12,"p":-18},"ra":{"az":94,"el":14,"f":95,"rot":178,"pr":0},"rh":{"p":-40,"y":0},"la":{"az":-28,"el":-8,"f":105,"rot":-10,"pr":-60},"lh":{"p":0,"y":0},"ll":{"x":108,"y":0,"z":6,"k":-80,"fp":0,"fy":50,"fr":0},"rl":{"x":38,"y":4,"z":2,"k":-75,"fp":-34,"fy":68,"fr":12}},{"n":"リリース","t":1.7,"hip":{"x":86,"y":-7,"z":0,"yaw":88,"pitch":15,"roll":0},"sp":{"p":22,"y":8,"r":6},"hd":{"y":8,"p":-26},"ra":{"az":80,"el":40,"f":22,"rot":95,"pr":20},"rh":{"p":-10,"y":0},"la":{"az":-25,"el":-18,"f":112,"rot":-20,"pr":-60},"lh":{"p":0,"y":0},"ll":{"x":108,"y":0,"z":6,"k":-85,"fp":0,"fy":50,"fr":0},"rl":{"x":50,"y":5,"z":2,"k":-82,"fp":-40,"fy":80,"fr":12}},{"n":"振り抜き","t":1.86,"hip":{"x":96,"y":-12,"z":4,"yaw":104,"pitch":32,"roll":4},"sp":{"p":34,"y":18,"r":12},"hd":{"y":-6,"p":-32},"ra":{"az":-40,"el":-55,"f":25,"rot":-20,"pr":70},"rh":{"p":20,"y":0},"la":{"az":-30,"el":-50,"f":80,"rot":0,"pr":-40},"lh":{"p":0,"y":0},"ll":{"x":108,"y":0,"z":6,"k":-80,"fp":0,"fy":50,"fr":0},"rl":{"x":74,"y":34,"z":16,"k":-85,"fp":-30,"fy":85,"fr":5}},{"n":"右足を払う","t":1.99,"hip":{"x":106,"y":-11,"z":12,"yaw":98,"pitch":22,"roll":2},"sp":{"p":20,"y":8,"r":4},"hd":{"y":-5,"p":-20},"ra":{"az":0,"el":-60,"f":35,"rot":-20,"pr":40},"rh":{"p":15,"y":0},"la":{"az":-25,"el":-55,"f":75,"rot":-5,"pr":-20},"lh":{"p":0,"y":0},"ll":{"x":108,"y":0,"z":6,"k":-70,"fp":0,"fy":52,"fr":0},"rl":{"x":112,"y":14,"z":44,"k":-75,"fp":-10,"fy":75,"fr":0}},{"n":"フィニッシュ","t":2.22,"hip":{"x":112,"y":-12,"z":20,"yaw":92,"pitch":14,"roll":2},"sp":{"p":12,"y":2,"r":0},"hd":{"y":-2,"p":-12},"ra":{"az":15,"el":-62,"f":40,"rot":-20,"pr":20},"rh":{"p":10,"y":0},"la":{"az":-15,"el":-55,"f":70,"rot":-10,"pr":0},"lh":{"p":0,"y":0},"ll":{"x":108,"y":0,"z":6,"k":-55,"fp":0,"fy":55,"fr":0},"rl":{"x":122,"y":0,"z":50,"k":-70,"fp":0,"fy":70,"fr":0}}];
const PREL=PKEYS.find(k=>k.n==='リリース').t,PPARTS=['hip','sp','hd','ra','rh','la','lh','ll','rl'];
const PGRIP={Right:{Thumb:[25,20,15],Index:[30,45,25],Middle:[30,45,25],Ring:[55,65,40],Pinky:[55,65,40]},Left:{Thumb:[10,10,10],Index:[25,30,20],Middle:[25,30,20],Ring:[28,32,22],Pinky:[30,34,22]}};;
const PB={},PREST={},PRA={};let PMODEL=null,PBL=[],PREADY=false,POFF=0;
const PROOT=new THREE.Group();PROOT.rotation.y=Math.PI/2;S.add(PROOT);
const prs=k=>PREST[PB[k].uuid],pdirAB=(a,b)=>prs(b).wp.clone().sub(prs(a).wp).normalize();
function sampleP(t){const K=PKEYS,n=K.length;
 const V=(j,p,k)=>K[j][p][k];
 const at=j=>{const o={};for(const p of PPARTS){o[p]={};for(const k in K[j][p])o[p][k]=V(j,p,k)}return o};
 if(t<=K[0].t)return at(0);if(t>=K[n-1].t)return at(n-1);
 let i=0;while(i<n-2&&t>=K[i+1].t)i++;
 const out={},h=K[i+1].t-K[i].t,u=(t-K[i].t)/h;
 const h00=2*u**3-3*u**2+1,h10=u**3-2*u**2+u,h01=-2*u**3+3*u**2,h11=u**3-u**2;
 const slope=(j,p,k)=>(V(j+1,p,k)-V(j,p,k))/(K[j+1].t-K[j].t);
 const tan=(j,p,k)=>{if(j<=0||j>=n-1)return 0;const a=slope(j-1,p,k),b=slope(j,p,k);if(a*b<=0)return 0;return 2/(1/a+1/b)};
 for(const p of PPARTS){out[p]={};for(const k in K[i][p]){
  out[p][k]=h00*V(i,p,k)+h10*h*tan(i,p,k)+h01*V(i+1,p,k)+h11*h*tan(i+1,p,k)}}
 return out}

function applyPoseP(P){
 for(const o of PBL){const r=PREST[o.uuid];o.quaternion.copy(r.q);o.position.copy(r.p)}
 const D={};
 D.Hips=eul(P.hip.pitch,P.hip.yaw,-P.hip.roll);
 const hipPos=prs('Hips').wp.clone().add(new V3(P.hip.x/100,P.hip.y/100,P.hip.z/100));
 const s3=eul(P.sp.p/3,P.sp.y/3,-P.sp.r/3);
 D.Spine=D.Hips.clone().multiply(s3);D.Spine1=D.Spine.clone().multiply(s3);D.Spine2=D.Spine1.clone().multiply(s3);
 D.Neck=D.Spine2.clone().multiply(eul(P.hd.p*.5,P.hd.y*.4,0));D.Head=D.Neck.clone().multiply(eul(P.hd.p*.5,P.hd.y*.6,0));
 D.LeftShoulder=D.Spine2.clone();D.RightShoulder=D.Spine2.clone();
 // arms: anatomical hinge model
 const ch=D.Spine2,cf=FWD.clone().applyQuaternion(ch),cd=DNV.clone().applyQuaternion(ch);
 for(const s of['Right','Left']){const A=s==='Right'?P.ra:P.la,W=s==='Right'?P.rh:P.lh,sg=s==='Right'?1:-1,ra=PRA[s];
  const u=dirV(A.az,A.el).applyQuaternion(ch);
  const r=perp(u,cf,cd).applyAxisAngle(u,sg*A.rot*D2R);
  const fl=A.f*D2R,f=u.clone().multiplyScalar(Math.cos(fl)).add(r.clone().multiplyScalar(Math.sin(fl))).normalize();
  const rf=r.clone().multiplyScalar(Math.cos(fl)).sub(u.clone().multiplyScalar(Math.sin(fl))).normalize();
  D[s+'Arm']=mapF(ra.du,ra.ru,u,r);
  D[s+'ForeArm']=new Q().setFromAxisAngle(f,-sg*A.pr*D2R).multiply(mapF(ra.df,ra.rf,f,rf));
  const wf=new Q().setFromAxisAngle(new V3().crossVectors(ra.ha,ra.pn).normalize(),W.p*D2R),wd=new Q().setFromAxisAngle(ra.pn,sg*W.y*D2R);
  D[s+'Hand']=D[s+'ForeArm'].clone().multiply(wf).multiply(wd)}
 // legs: two-bone IK with knee direction, twist-free frames
 for(const s of['Left','Right']){const L=s==='Left'?P.ll:P.rl,ra=PRA[s+'Leg'];
  const H=hipPos.clone().add(prs(s+'UpLeg').wp.clone().sub(prs('Hips').wp).applyQuaternion(D.Hips));
  const T=prs(s+'Foot').wp.clone().add(new V3(L.x/100,L.y/100,L.z/100));
  const d=T.clone().sub(H);const dn=d.clone().normalize();const dist=clamp(d.length(),.05,(ra.L1+ra.L2)*.999);
  const ca=clamp((ra.L1*ra.L1+dist*dist-ra.L2*ra.L2)/(2*ra.L1*dist),-1,1);
  const pole=perp(dn,dirV(L.k,0),FWD);
  const Kn=H.clone().add(dn.clone().multiplyScalar(ra.L1*ca)).add(pole.clone().multiplyScalar(ra.L1*Math.sqrt(1-ca*ca)));
  const Tp=H.clone().add(dn.clone().multiplyScalar(dist));
  const th=Kn.clone().sub(H).normalize(),sh=Tp.clone().sub(Kn).normalize();
  const at=perp(th,sh.clone().negate().add(pole.clone().multiplyScalar(.02)),pole);
  const cf_=th.dot(sh),sf_=-sh.dot(at),as=th.clone().multiplyScalar(sf_).add(at.clone().multiplyScalar(cf_)).normalize();
  D[s+'UpLeg']=mapF(ra.dt,ra.rt,th,at);
  D[s+'Leg']=mapF(ra.ds,ra.rsh,sh,perp(sh,as,pole));
  D[s+'Foot']=eul(-L.fp,L.fy,s==='Left'?L.fr:-L.fr)}
 for(const b of ORDER){if(!PB[b]||!D[b])continue;const r=prs(b),pk=PARENT[b];
  const Dp=pk?D[pk]:new Q(),Qwp=pk?prs(pk).wq:r.wq.clone().multiply(r.q.clone().invert());
  PB[b].quaternion.copy(Qwp.clone().invert().multiply(Dp.clone().invert()).multiply(D[b]).multiply(Qwp).multiply(r.q))}
 // fingers: grip the ball (right) / relaxed in glove (left)
 for(const s of['Right','Left'])for(const ch of PRA[s].fingers)ch.forEach((j,i)=>{const deg=PGRIP[s][FINGERS[PRA[s].fingers.indexOf(ch)]][i];const r=prs(j.k);
  PB[j.k].quaternion.copy(r.q).multiply(r.wq.clone().invert().multiply(new Q().setFromAxisAngle(j.axis,deg*D2R)).multiply(r.wq))});
 const hp=PB.Hips.parent;PMODEL.updateMatrixWorld(true);
 PB.Hips.position.copy(hipPos.clone().applyMatrix4(PMODEL.matrixWorld).applyMatrix4(new THREE.Matrix4().copy(hp.matrixWorld).invert()));
}

function palmBallP(out){const s='Right';const h=PB[s+'Hand'].getWorldPosition(new V3()),i1=PB[s+'HandIndex1'].getWorldPosition(new V3()),p1=PB[s+'HandPinky1'].getWorldPosition(new V3());
 const n=new V3().crossVectors(i1.clone().sub(h),p1.clone().sub(h)).normalize().multiplyScalar(PRA[s].psg*ST.ph);   // 鏡像では外積の向きが逆になる
 const i2=PB[s+'HandIndex2'].getWorldPosition(new V3()),m2=PB[s+'HandMiddle2'].getWorldPosition(new V3());
 return out.copy(i2).add(m2).multiplyScalar(.5).lerp(h,.35).addScaledVector(n,.04)}
/* 軸足をプレートに合わせる：セットの構えで右足（左投手は左足）の外側がプレートの前の縁に触れる位置 */
function calibP(){PROOT.scale.z=ST.ph;PROOT.position.set(0,0,-.3);PROOT.updateMatrixWorld(true);applyPoseP(PKEYS[0]);PMODEL.updateMatrixWorld(true);
 const f=PB.RightFoot.getWorldPosition(new V3());PROOT.position.x+=-f.x;PROOT.position.z+=-.125-f.z;PROOT.updateMatrixWorld(true);PMODEL.updateMatrixWorld(true)}
/* 投手の足元の影（ぼかした円） */
const pShadow=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(0,0,0,.55)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.visible=false;S.add(m);return m})();
function loadPitcher(){try{ld.parse(glbBuf(),'',g=>{
 PROOT.scale.z=1;PROOT.updateMatrixWorld(true);
 PMODEL=g.scene;PROOT.add(PMODEL);
 PMODEL.traverse(o=>{if(o.isMesh||o.isSkinnedMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}
  if(o.isBone){const k=o.name.replace(/[^A-Za-z0-9]/g,'').replace(/^mixamorig/,'');PB[k]=o;PBL.push(o)}});
 PMODEL.updateMatrixWorld(true);
 const inv=new Q();PMODEL.getWorldQuaternion(inv).invert();const mInv=new THREE.Matrix4().copy(PMODEL.matrixWorld).invert();
 for(const o of PBL){PREST[o.uuid]={q:o.quaternion.clone(),p:o.position.clone(),wq:o.getWorldQuaternion(new Q()).premultiply(inv),wp:o.getWorldPosition(new V3()).applyMatrix4(mInv)}}
 for(const s of['Right','Left']){
  const du=pdirAB(s+'Arm',s+'ForeArm'),df=pdirAB(s+'ForeArm',s+'Hand');
  const ha=pdirAB(s+'Hand',s+'HandMiddle1');
  const a=prs(s+'HandIndex1').wp.clone().sub(prs(s+'Hand').wp),b=prs(s+'HandPinky1').wp.clone().sub(prs(s+'Hand').wp);
  let n=new V3().crossVectors(a,b).normalize();const toMid=new V3(-Math.sign(prs(s+'Hand').wp.x),0,0);const sg=n.dot(toMid)>=0?1:-1;n.multiplyScalar(sg);
  PRA[s]={du,ru:perp(du,FWD,DNV),df,rf:perp(df,FWD,DNV),ha,pn:n,psg:sg,
   fingers:FINGERS.map(f=>[1,2,3].map(j=>{const k=s+'Hand'+f+j,c=s+'Hand'+f+(j+1);if(!PB[k]||!PB[c])return null;const v=pdirAB(k,c);return{k,axis:new V3().crossVectors(v,n).normalize()}}).filter(Boolean))}}
 for(const s of['Right','Left']){
  const dt=pdirAB(s+'UpLeg',s+'Leg'),ds=pdirAB(s+'Leg',s+'Foot');
  PRA[s+'Leg']={dt,rt:perp(dt,FWD,UPV),ds,rsh:perp(ds,FWD,UPV),L1:prs(s+'Leg').wp.distanceTo(prs(s+'UpLeg').wp),L2:prs(s+'Foot').wp.distanceTo(prs(s+'Leg').wp)}}

 try{buildGloveP()}catch(e){console.warn(e)}
 PREADY=true;calibP();dirty=true},e=>console.error(e))}catch(e){console.error(e)}}
/* 投手のグローブ：左手に付ける（左投手はモデルごと鏡に映すので右手用になる）。色の違う2つを作り、設定で切り替える */
let PGLV=null;
function buildGloveP(){const s='Left',H=prs(s+'Hand').wp.clone(),U=PRA[s].ha.clone(),N=PRA[s].pn.clone(),Lt=new V3().crossVectors(U,N).normalize();
 const ts=Math.sign(prs(s+'HandThumb1').wp.clone().sub(H).dot(Lt))||1,Bv=Lt.clone().multiplyScalar(ts);
 const g=new THREE.Group();g.userData={H,U,N,Bv};PGLV=[0,1].map(i=>{const m=makeGlove(i,H,U,N,Bv);g.add(m);return m});PGLV.g=g;showGloveP();
 const b=PB[s+'Hand'];PMODEL.updateMatrixWorld(true);g.matrixAutoUpdate=false;g.matrix.copy(b.matrixWorld).invert().multiply(PMODEL.matrixWorld);b.add(g)}
function showGloveP(){if(PGLV)PGLV.forEach((m,i)=>m.visible=i===ST.glv)}
