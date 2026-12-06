
/* ---------- 塁の位置（本塁の後ろの角から各塁の中心まで27.43m）。向きの角度は +z（中堅方向）から +x（三塁側）へ回る向きを＋ ---------- */
const BD=27.43/Math.SQRT2;
const BASE=[new V3(HB.x,GY,HB.z),new V3(HB.x-BD,GY,HB.z+BD),new V3(HB.x,GY,HB.z+2*BD),new V3(HB.x+BD,GY,HB.z+BD)];   // 本塁・一塁・二塁・三塁
const dirTo=(a,b)=>b.clone().sub(a).setY(0).normalize();
const U12=dirTo(BASE[1],BASE[2]),U23=dirTo(BASE[2],BASE[3]),U3H=dirTo(BASE[3],BASE[0]);
const headOf=d=>Math.atan2(d.x,d.z)/D2R,fromHead=h=>new V3(Math.sin(h*D2R),0,Math.cos(h*D2R));
const leftOf=h=>new V3(Math.cos(h*D2R),0,-Math.sin(h*D2R));   // その向きの人の左手の方向

/* ---------- 走者。ROOT は場面の基準の位置と向き（そのコマの数値はこの向きの中での値：+z＝前、+x＝走者の左） ---------- */
const ROOT=new THREE.Group();S.add(ROOT);
function setRoot(a){ROOT.position.set(a.p.x,GY,a.p.z);ROOT.rotation.set(0,a.h*D2R,0);ROOT.updateMatrixWorld(true)}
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

/* ---------- 道具：片耳のバッティングヘルメット（紺・中央に橙の線）、紺の手袋 ---------- */
const gmesh=(geo,mat)=>{const m=new THREE.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;return m};
function attach(bn,obj){const b=B[bn];if(!b)return;b.updateMatrixWorld(true);
 obj.matrixAutoUpdate=false;obj.matrix.copy(b.matrixWorld).invert().multiply(model.matrixWorld);b.add(obj)}
function gridGeo(nu,nv,fn){const pos=[],idx=[];
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const p=fn(i/nu,j/nv);pos.push(p.x,p.y,p.z)}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;idx.push(a,c,b,b,c,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
const tubeGeo=(pts,r,seg,closed=false)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,closed),seg||Math.max(8,pts.length*4),r,6,closed);
/* 帽子のつばをヘルメットの中へ押し込む（つばの頂点を額の近くまで縮める） */
function flattenBrim(){if(!SKIN)return;const g=SKIN.geometry,P=g.attributes.position,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight;
 const bn=SKIN.skeleton.bones.map(b=>b.name.replace(/[^A-Za-z0-9]/g,'').replace(/^mixamorig/,'')),ih=bn.indexOf('Head');
 const M=new THREE.Matrix4().copy(model.matrixWorld).invert().multiply(SKIN.matrixWorld),Mi=M.clone().invert(),v=new V3();
 for(let i=0;i<P.count;i++){let hw=0;for(const[a,w]of[[SI.getX(i),SW.getX(i)],[SI.getY(i),SW.getY(i)],[SI.getZ(i),SW.getZ(i)],[SI.getW(i),SW.getW(i)]])if(a===ih)hw+=w;if(hw<.5)continue;
  v.fromBufferAttribute(P,i).applyMatrix4(M);if(v.y<1.585||v.z<.086)continue;v.z=.086+(v.z-.086)*.12;v.applyMatrix4(Mi);P.setXYZ(i,v.x,v.y,v.z)}
 P.needsUpdate=true;g.computeBoundingSphere()}
let HELM=null,CAPFIT=null;
/* 帽子の山をヘルメットの内側（殻の92%）へ押し込む（ヘルメットを小さくしても突き抜けない） */
function fitCap(C,Rr){if(!SKIN||CAPFIT)return;const g=SKIN.geometry,P=g.attributes.position,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight;
 const bn=SKIN.skeleton.bones.map(b=>b.name.replace(/[^A-Za-z0-9]/g,'').replace(/^mixamorig/,'')),ih=bn.indexOf('Head');
 const M=new THREE.Matrix4().copy(model.matrixWorld).invert().multiply(SKIN.matrixWorld),Mi=M.clone().invert(),v=new V3(),k=.93;
 for(let i=0;i<P.count;i++){let hw=0;for(const[a,w]of[[SI.getX(i),SW.getX(i)],[SI.getY(i),SW.getY(i)],[SI.getZ(i),SW.getZ(i)],[SI.getW(i),SW.getW(i)]])if(a===ih)hw+=w;if(hw<.5)continue;
  v.fromBufferAttribute(P,i).applyMatrix4(M);if(v.y<1.6)continue;const d=new V3((v.x-C.x)/(Rr.x*k),(v.y-C.y)/(Rr.y*k),(v.z-C.z)/(Rr.z*k)),r=d.length();if(r<=1)continue;
  v.set(C.x+d.x/r*Rr.x*k,C.y+d.y/r*Rr.y*k,C.z+d.z/r*Rr.z*k).applyMatrix4(Mi);P.setXYZ(i,v.x,v.y,v.z)}
 P.needsUpdate=true;g.computeBoundingSphere();CAPFIT=1}
const HM={shell:new THREE.MeshPhysicalMaterial({color:lin(0x1b2747),roughness:.3,metalness:.05,clearcoat:.8,clearcoatRoughness:.2,side:THREE.DoubleSide}),
 stripe:new THREE.MeshStandardMaterial({color:lin(0xd9772b),roughness:.45}),rim:new THREE.MeshStandardMaterial({color:lin(0x0f1526),roughness:.75}),
 vent:new THREE.MeshStandardMaterial({color:lin(0x070a12),roughness:.9})};
function buildHelmet(){if(HELM){HELM.parent.remove(HELM);HELM.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
 const g=new THREE.Group(),C=new V3(0,1.583,-.014),Rr=new V3(.104,.122,.131),side=ST.bat===-1?-1:1;fitCap(C,Rr);   // 右打ちは左耳（＋x）に耳あて
 const at=(ph,th,k=1)=>new V3(Math.sin(th)*Math.sin(ph)*Rr.x*k+C.x,Math.cos(th)*Rr.y*k+C.y,Math.sin(th)*Math.cos(ph)*Rr.z*k+C.z);
 const OPEN_=[[0,80],[25,81],[45,84],[62,88],[75,90],[90,90],[105,96],[125,104],[150,110],[180,112]],FLAP=[[0,80],[25,81],[40,84],[52,100],[60,120],[75,128],[95,129],[112,122],[125,112],[150,110],[180,112]];
 const prof=(tab,a)=>{let i=0;while(i<tab.length-2&&a>tab[i+1][0])i++;const p0=tab[Math.max(0,i-1)],p1=tab[i],p2=tab[i+1],p3=tab[Math.min(tab.length-1,i+2)],u=clamp((a-p1[0])/(p2[0]-p1[0]),0,1);
  const m1=(p2[1]-p0[1])/((p2[0]-p0[0])||1)*(p2[0]-p1[0]),m2=(p3[1]-p1[1])/((p3[0]-p1[0])||1)*(p2[0]-p1[0]);return(2*u**3-3*u**2+1)*p1[1]+(u**3-2*u**2+u)*m1+(-2*u**3+3*u**2)*p2[1]+(u**3-u**2)*m2};
 const edge=ph=>{const a=Math.abs(ph)/D2R,fl=Math.sign(ph)===side;return prof(fl?FLAP:OPEN_,a)*D2R};
 // 殻
 g.add(gmesh(gridGeo(120,26,(u,v)=>{const ph=-Math.PI+2*Math.PI*u;return at(ph,v*edge(ph))}),HM.shell));
 // 縁のゴム
 {const pts=[];for(let i=0;i<120;i++){const ph=-Math.PI+2*Math.PI*i/120;pts.push(at(ph,edge(ph),1.004))}g.add(gmesh(tubeGeo(pts,.0048,240,true),HM.rim))}
 // つば：前の縁から前へ5.5cm、少し下向き
 g.add(gmesh(gridGeo(30,4,(u,v)=>{const ph=(-40+80*u)*D2R,E=at(ph,edge(ph),1.0),L=.05*Math.cos(ph/(40*D2R)*Math.PI/2)**1.3,o=new V3(Math.sin(ph),0,Math.cos(ph));
  return E.addScaledVector(o,L*v).add(new V3(0,-L*v*.18-.003*v*v,0))}),HM.shell));
 // 中央の橙の線（前の縁から頭頂を通って後ろの縁まで）
 {const mid=s=>{const a=(80-192*s)*D2R;return a>=0?at(0,a,1.006):at(Math.PI,-a,1.006)};
  g.add(gmesh(gridGeo(2,60,(u,v)=>mid(v).add(new V3((u-.5)*.013,0,0))),HM.stripe))}
 // 通気穴：上と横の細長いへこみ（殻に沿って貼る）
 for(const[ph0,th0,dph,dth]of[[38,26,22,5],[-38,26,22,5],[128,52,16,5],[-128,52,16,5]]){const sl=gridGeo(10,2,(u,v)=>{const ph=(ph0+(u-.5)*dph)*D2R,th=(th0+(v-.5)*dth*Math.sin(Math.PI*u))*D2R;return at(ph,th,1.004)});g.add(gmesh(sl,HM.vent))}
 // 耳あての穴
 {const p=side*92*D2R,t=104*D2R,c=at(p,t,1.004),n=c.clone().sub(C).normalize();const m=gmesh(new THREE.RingGeometry(.006,.013,20),HM.vent);m.position.copy(c);m.lookAt(c.clone().add(n));g.add(m)}
 attach('Head',g);HELM=g}
/* 手袋：手の骨に付いた三角形のテクスチャを紺に塗る（手首のベルトは茶） */
function paintGloves(){if(!SKIN)return;const mat=SKIN.material,img=mat.map&&mat.map.image;if(!img)return;
 const W=img.width,H=img.height,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(img,0,0);
 const g=SKIN.geometry,UV=g.attributes.uv,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,ix=g.index;
 const bn=SKIN.skeleton.bones.map(b=>b.name.replace(/[^A-Za-z0-9]/g,'').replace(/^mixamorig/,'')),isH=bn.map(n=>/Hand/.test(n));
 const hw=i=>{let w=0;for(const[a,ww]of[[SI.getX(i),SW.getX(i)],[SI.getY(i),SW.getY(i)],[SI.getZ(i),SW.getZ(i)],[SI.getW(i),SW.getW(i)]])if(isH[a])w+=ww;return w};
 const tri=(a,b,c2,col)=>{x.fillStyle=col;x.strokeStyle=col;x.lineWidth=2.2;x.beginPath();for(const[k,j]of[[0,a],[1,b],[2,c2]]){const px=UV.getX(j)*W,py=UV.getY(j)*H;k?x.lineTo(px,py):x.moveTo(px,py)}x.closePath();x.fill();x.stroke()};
 const n=ix?ix.count:UV.count;
 for(let pass=0;pass<2;pass++)for(let t=0;t<n;t+=3){const a=ix?ix.getX(t):t,b=ix?ix.getX(t+1):t+1,c2=ix?ix.getX(t+2):t+2,w=Math.min(hw(a),hw(b),hw(c2)),wm=Math.max(hw(a),hw(b),hw(c2));
  if(pass===0&&w>=.55)tri(a,b,c2,'#1c2742');else if(pass===1&&wm>=.55&&w<.55&&w>=.2)tri(a,b,c2,'#7a4a2a')}
 const t=new THREE.CanvasTexture(c);t.flipY=mat.map.flipY;t.encoding=mat.map.encoding;t.wrapS=mat.map.wrapS;t.wrapT=mat.map.wrapT;t.anisotropy=4;mat.map=t;mat.needsUpdate=true}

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
   L1:rs(s+'ForeArm').wp.distanceTo(rs(s+'Arm').wp),L2:rs(s+'Hand').wp.distanceTo(rs(s+'ForeArm').wp),
   fingers:FINGERS.map(f=>[1,2,3].map(j=>{const k=s+'Hand'+f+j,c=s+'Hand'+f+(j+1);if(!B[k]||!B[c])return null;const v=dirAB(k,c);return{k,axis:new V3().crossVectors(v,pn).normalize()}}).filter(Boolean))}}
 for(const s of['Right','Left']){
  const dt=dirAB(s+'UpLeg',s+'Leg'),ds=dirAB(s+'Leg',s+'Foot');
  RA[s+'Leg']={dt,rt:perp(dt,FWD,UPV),ds,rsh:perp(ds,FWD,UPV),L1:rs(s+'Leg').wp.distanceTo(rs(s+'UpLeg').wp),L2:rs(s+'Foot').wp.distanceTo(rs(s+'Leg').wp)}}
 flattenBrim();buildHelmet();try{paintGloves()}catch(e){console.warn(e)}setupDQS();$('msg').remove();ready=true;dirty=true;loadPitcher();
};
{const sc=document.createElement('script');sc.src='player.js';sc.onload=()=>{try{ld.parse(glbBuf(),'',onLoad,onErr)}catch(e){console.error(e);onErr()}};sc.onerror=onErr;document.head.appendChild(sc)}
