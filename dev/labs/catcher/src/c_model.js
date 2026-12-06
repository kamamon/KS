
/* ---------- 捕手。本塁の後ろ（足の間の中心が本塁の後ろの角から 83cm 後ろ）に、投手の方を向いて立つ ---------- */
const CX=0,CZ=-19.35,MZ=.48;                                 // 捕手の位置と、ミットで捕る面（捕手の前 40cm）
const ROOT=new THREE.Group();ROOT.position.set(CX,GY,CZ);S.add(ROOT);
const B={},REST={};let model=null,boneList=[],ready=false,SKIN=null;
const rs=k=>REST[B[k].uuid];
const FWD=new V3(0,0,1),UPV=new V3(0,1,0),DNV=new V3(0,-1,0);
const eul=(p,y,r)=>new Q().setFromEuler(new THREE.Euler(p*D2R,y*D2R,r*D2R,'YXZ'));
const dirV=(az,el)=>new V3(-Math.sin(az*D2R)*Math.cos(el*D2R),Math.sin(el*D2R),Math.cos(az*D2R)*Math.cos(el*D2R));
const dirAB=(a,b)=>rs(b).wp.clone().sub(rs(a).wp).normalize();
function perp(v,ref,alt){const r=ref.clone().sub(v.clone().multiplyScalar(ref.dot(v)));if(r.lengthSq()<1e-4){r.copy(alt).sub(v.clone().multiplyScalar(alt.dot(v)))}if(r.lengthSq()<1e-4){const x=new V3(1,0,0);r.copy(x).sub(v.clone().multiplyScalar(x.dot(v)))}return r.normalize()}
function frameQ(a,b){const c=new V3().crossVectors(a,b);return new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a,b,c))}
const mapF=(a0,b0,a1,b1)=>frameQ(a1,b1).multiply(frameQ(a0,b0).invert());
const RA={};const FINGERS=['Thumb','Index','Middle','Ring','Pinky'];

const ld=new THREE.GLTFLoader();
const glbBuf=()=>{const s=atob(window.PLAYER_GLB),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer};
const onErr=()=>{$('msg').textContent='モデルを読み込めませんでした。'};
const onLoad=g=>{
 ROOT.updateMatrixWorld(true);
 model=g.scene;ROOT.add(model);
 model.traverse(o=>{if(o.isMesh||o.isSkinnedMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;if(o.isSkinnedMesh&&!SKIN)SKIN=o}
  if(o.isBone){const k=o.name.replace(/[^A-Za-z0-9]/g,'').replace(/^mixamorig/,'');B[k]=o;boneList.push(o)}});
 model.updateMatrixWorld(true);
 const inv=new Q();model.getWorldQuaternion(inv).invert();const mInv=new THREE.Matrix4().copy(model.matrixWorld).invert();
 for(const o of boneList){REST[o.uuid]={q:o.quaternion.clone(),p:o.position.clone(),wq:o.getWorldQuaternion(new Q()).premultiply(inv),wp:o.getWorldPosition(new V3()).applyMatrix4(mInv)}}
 for(const s of['Right','Left']){
  const du=dirAB(s+'Arm',s+'ForeArm'),df=dirAB(s+'ForeArm',s+'Hand'),ha=dirAB(s+'Hand',s+'HandMiddle1');
  const a=rs(s+'HandIndex1').wp.clone().sub(rs(s+'Hand').wp),b=rs(s+'HandPinky1').wp.clone().sub(rs(s+'Hand').wp);
  let n=new V3().crossVectors(a,b).normalize();const toMid=new V3(-Math.sign(rs(s+'Hand').wp.x),0,0);if(n.dot(toMid)<0)n.negate();
  const pn=perp(ha,n,FWD);                                   // 手のひらの向き（手のひらから外へ）。手の甲→指の向きと直交させる
  RA[s]={du,ru:perp(du,FWD,DNV),df,rf:perp(df,FWD,DNV),ha,pn,
   L1:rs(s+'ForeArm').wp.distanceTo(rs(s+'Arm').wp),L2:rs(s+'Hand').wp.distanceTo(rs(s+'ForeArm').wp),dHM:rs(s+'HandMiddle1').wp.distanceTo(rs(s+'Hand').wp),
   fingers:FINGERS.map(f=>[1,2,3].map(j=>{const k=s+'Hand'+f+j,c=s+'Hand'+f+(j+1);if(!B[k]||!B[c])return null;const v=dirAB(k,c);return{k,axis:new V3().crossVectors(v,pn).normalize()}}).filter(Boolean))}}
 for(const s of['Right','Left']){
  const dt=dirAB(s+'UpLeg',s+'Leg'),ds=dirAB(s+'Leg',s+'Foot');
  RA[s+'Leg']={dt,rt:perp(dt,FWD,UPV),ds,rsh:perp(ds,FWD,UPV),L1:rs(s+'Leg').wp.distanceTo(rs(s+'UpLeg').wp),L2:rs(s+'Foot').wp.distanceTo(rs(s+'Leg').wp)}}
 flattenBrim();buildGear();setupDQS();$('msg').remove();ready=true;dirty=true;loadPitcher();
};
{const sc=document.createElement('script');sc.src='player.js';sc.onload=()=>{try{ld.parse(glbBuf(),'',onLoad,onErr)}catch(e){console.error(e);onErr()}};sc.onerror=onErr;document.head.appendChild(sc)}
