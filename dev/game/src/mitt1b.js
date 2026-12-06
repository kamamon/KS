/* ---------- 一塁手のファーストミット（左手用）。参考画像：こげ茶の革、黄土色のひも、網は横2本＋縦1本 ----------
   手の骨（手首）H、手首→指 U、手のひらの向き N、親指の側 Bv（すべてモデルの基本姿勢の座標）。
   ポケットの面と甲の面を、楕円に近い輪郭の中の (角度, 半径) の格子で作る。ふちは前（N）へ巻いてすくう形。絵は面に直接かく */
let MITT1=null,MPOCK=null,MPOCK0=null;
function mittTex(back){const c=document.createElement('canvas');c.width=256;c.height=384;const g=c.getContext('2d');
 const gr=g.createLinearGradient(0,0,256,384);gr.addColorStop(0,back?'#6b3d22':'#5e351d');gr.addColorStop(1,back?'#532e19':'#4a2916');g.fillStyle=gr;g.fillRect(0,0,256,384);
 // 革のむら
 for(let i=0;i<900;i++){g.fillStyle=`rgba(${20+Math.random()*40|0},${10+Math.random()*20|0},5,${.04+Math.random()*.05})`;g.fillRect(Math.random()*256,Math.random()*384,2+Math.random()*5,1+Math.random()*3)}
 const tan='#d3a364',dk='#2a160b';
 if(!back){   // ポケット：真ん中を暗く、指の分かれ目の縫い目
  const rg=g.createRadialGradient(118,205,10,118,205,120);rg.addColorStop(0,'rgba(28,14,6,.55)');rg.addColorStop(1,'rgba(28,14,6,0)');g.fillStyle=rg;g.fillRect(0,0,256,384);
  g.strokeStyle='rgba(30,16,8,.7)';g.lineWidth=3;g.beginPath();g.moveTo(150,120);g.quadraticCurveTo(128,220,120,330);g.stroke()}
 else{        // 甲：手首のベルトと当て革
  g.fillStyle='#4a2815';g.fillRect(58,292,140,58);g.strokeStyle=tan;g.lineWidth=2;g.setLineDash([5,4]);g.strokeRect(62,296,132,50);g.setLineDash([]);
  g.fillStyle='#3d2010';g.fillRect(40,330,176,26);g.strokeStyle='rgba(211,163,100,.8)';g.lineWidth=1.5;g.strokeRect(42,332,172,22)}
 // 網（親指と指の間）：向こうが見える暗い窓に、横2本と縦1本の帯
 const wx=back?30:140,wy=50,ww=86,wh=112;g.fillStyle=dk;g.beginPath();g.moveTo(wx+14,wy);g.lineTo(wx+ww-14,wy);g.quadraticCurveTo(wx+ww,wy,wx+ww,wy+14);g.lineTo(wx+ww,wy+wh-14);g.quadraticCurveTo(wx+ww,wy+wh,wx+ww-14,wy+wh);g.lineTo(wx+14,wy+wh);g.quadraticCurveTo(wx,wy+wh,wx,wy+wh-14);g.lineTo(wx,wy+14);g.quadraticCurveTo(wx,wy,wx+14,wy);g.fill();
 g.fillStyle='#c4955a';g.fillRect(wx-3,wy+28,ww+6,15);g.fillRect(wx-3,wy+68,ww+6,15);g.fillRect(wx+ww/2-7,wy-2,14,wh+4);
 g.strokeStyle='rgba(110,72,36,.9)';g.lineWidth=1.5;g.strokeRect(wx-3,wy+28,ww+6,15);g.strokeRect(wx-3,wy+68,ww+6,15);
 // ふちのひも
 g.strokeStyle=tan;g.lineWidth=5;g.setLineDash([9,7]);g.beginPath();g.ellipse(128,192,116,180,0,0,Math.PI*2);g.stroke();g.setLineDash([]);
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}
function buildMitt1B(){const s='Left',H=rs(s+'Hand').wp.clone(),U=RA[s].ha.clone(),N=RA[s].pn.clone(),Lt=new V3().crossVectors(U,N).normalize();
 const ts=Math.sign(rs(s+'HandThumb1').wp.clone().sub(H).dot(Lt))||1,Bv=Lt.clone().multiplyScalar(ts);
 const C0=H.clone().addScaledVector(U,.125).addScaledVector(Bv,.012),NA=64,NR=14;
 // 輪郭（角度0＝指先、90°＝親指の側）：指先へ長く、手首の下まで
 const rho=a=>{const c=Math.cos(a),sn=Math.sin(a),ru=c>0?.158:.142,rb=sn>0?.103:.091,e=2.5;return 1/Math.pow(Math.pow(Math.abs(c)/ru,e)+Math.pow(Math.abs(sn)/rb,e),1/e)};
 const rimZ=a=>.052+.03*Math.max(0,Math.cos(a))+.014*Math.abs(Math.sin(a));        // ふちが前へ巻く量（指先と横で大きい）
 const ZP=.031,zf=(r,a)=>ZP+(rimZ(a)-ZP)*Math.pow(r,2.3),zb=(r,a)=>-.04+(rimZ(a)-.022+.04)*Math.pow(r,2.6);   // ポケットの面は手のひらより前（手が革の中に隠れる）
 const surf=(fz,flip,tex)=>{const pos=[],uv=[],idx=[];
  for(let j=0;j<=NR;j++)for(let i=0;i<=NA;i++){const a=i/NA*Math.PI*2,r=j/NR,R0=rho(a)*r,u=Math.cos(a)*R0,b=Math.sin(a)*R0,p=C0.clone().addScaledVector(U,u).addScaledVector(Bv,b).addScaledVector(N,fz(r,a));
   pos.push(p.x,p.y,p.z);const bx=flip?-b:b;uv.push(.5+bx/.24,.5+(u-.011)/.35)}
  for(let j=0;j<NR;j++)for(let i=0;i<NA;i++){const a=j*(NA+1)+i,b=a+1,c=a+NA+1,d=c+1;flip?idx.push(a,b,c,b,d,c):idx.push(a,c,b,b,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:tex,roughness:.62,metalness:0,side:THREE.DoubleSide}));m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;return m};
 const g=new THREE.Group();g.add(surf(zf,false,mittTex(false)));g.add(surf(zb,true,mittTex(true)));
 // ふち：革の丸みと、黄土色のひも
 const rim=[];for(let i=0;i<NA;i++){const a=i/NA*Math.PI*2,R0=rho(a);rim.push(C0.clone().addScaledVector(U,Math.cos(a)*R0).addScaledVector(Bv,Math.sin(a)*R0).addScaledVector(N,rimZ(a)-.01))}
 const cv=new THREE.CatmullRomCurve3(rim,true);
 const rm=new THREE.Mesh(new THREE.TubeGeometry(cv,NA*2,.0115,8,true),new THREE.MeshStandardMaterial({color:lin(0x4a2814),roughness:.6}));rm.castShadow=true;rm.frustumCulled=false;g.add(rm);
 const lc=document.createElement('canvas');lc.width=64;lc.height=8;const lx=lc.getContext('2d');lx.fillStyle='#4a2814';lx.fillRect(0,0,64,8);lx.fillStyle='#d3a364';lx.fillRect(8,0,26,8);
 const lt=new THREE.CanvasTexture(lc);lt.wrapS=THREE.RepeatWrapping;lt.repeat.set(34,1);lt.encoding=THREE.sRGBEncoding;
 const lm=new THREE.Mesh(new THREE.TubeGeometry(cv,NA*2,.0128,8,true),new THREE.MeshStandardMaterial({map:lt,roughness:.7,transparent:true,alphaTest:.5}));
 {const c2=document.createElement('canvas');c2.width=64;c2.height=8;const x2=c2.getContext('2d');x2.fillStyle='#000';x2.fillRect(0,0,64,8);x2.fillStyle='#fff';x2.fillRect(8,0,26,8);const at=new THREE.CanvasTexture(c2);at.wrapS=THREE.RepeatWrapping;at.repeat.set(34,1);lm.material.alphaMap=at}
 lm.frustumCulled=false;g.add(lm);
 attach(s+'Hand',g);MITT1=g;
 // ポケットの真ん中（球の中心が収まる所）を手の骨の座標で覚える
 const pk=C0.clone().addScaledVector(U,.01).addScaledVector(N,ZP+.037);model.updateMatrixWorld(true);MPOCK=B[s+'Hand'].worldToLocal(model.localToWorld(pk.clone()));MPOCK0=B[s+'Hand'].worldToLocal(model.localToWorld(pk.clone().addScaledVector(N,-.05)))}
const pocketW=()=>MPOCK?B.LeftHand.localToWorld(MPOCK.clone()):model.localToWorld(POSE.lh.clone());
const mittN=()=>B.LeftHand.localToWorld(MPOCK.clone()).sub(B.LeftHand.localToWorld(MPOCK0.clone())).normalize();   // ポケットの向き（世界の座標）
// 一塁手以外の野手：投手と同じグラブ（オレンジ）。形と絵は1つを全員で使い回す
function buildGloveF(){const s='Left',H=rs(s+'Hand').wp.clone(),U=RA[s].ha.clone(),N=RA[s].pn.clone(),Lt=new V3().crossVectors(U,N).normalize();
 const ts=Math.sign(rs(s+'HandThumb1').wp.clone().sub(H).dot(Lt))||1,Bv=Lt.clone().multiplyScalar(ts);let m;
 if(window.__FGLV){m=new THREE.Mesh(window.__FGLV.geometry,window.__FGLV.material);m.frustumCulled=false}else{m=makeGlove(0,H,U,N,Bv);window.__FGLV=m}
 const g=new THREE.Group();g.add(m);attach(s+'Hand',g);MITT1=g;
 const pk=H.clone().addScaledVector(U,.1).addScaledVector(N,.055);model.updateMatrixWorld(true);
 MPOCK=B[s+'Hand'].worldToLocal(model.localToWorld(pk.clone()));MPOCK0=B[s+'Hand'].worldToLocal(model.localToWorld(pk.clone().addScaledVector(N,-.05)))}
// ミットをはめた左手を革の色に塗る（ポケットの革から手の肉がのぞいても目立たない）
function paintMittHand(){if(!SKIN)return;const mat=SKIN.material,img=mat.map&&mat.map.image;if(!img)return;if(window.__FMAP){mat.map=window.__FMAP;mat.needsUpdate=true;return}
 const W=img.width,H=img.height,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(img,0,0);
 const g=SKIN.geometry,UV=g.attributes.uv,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,ix=g.index;
 const bn=SKIN.skeleton.bones.map(b=>b.name.replace(/[^A-Za-z0-9]/g,'').replace(/^mixamorig/,'')),isH=bn.map(n=>/^LeftHand/.test(n));
 const hw=i=>{let w=0;for(const[a,ww]of[[SI.getX(i),SW.getX(i)],[SI.getY(i),SW.getY(i)],[SI.getZ(i),SW.getZ(i)],[SI.getW(i),SW.getW(i)]])if(isH[a])w+=ww;return w};
 x.fillStyle=x.strokeStyle='#40230f';x.lineWidth=2.2;const n=ix?ix.count:UV.count;
 for(let t=0;t<n;t+=3){const a=ix?ix.getX(t):t,b=ix?ix.getX(t+1):t+1,c2=ix?ix.getX(t+2):t+2;if(Math.min(hw(a),hw(b),hw(c2))<.6)continue;
  x.beginPath();[a,b,c2].forEach((j,k)=>{const px=UV.getX(j)*W,py=UV.getY(j)*H;k?x.lineTo(px,py):x.moveTo(px,py)});x.closePath();x.fill();x.stroke()}
 const t=new THREE.CanvasTexture(c);t.flipY=mat.map.flipY;t.encoding=mat.map.encoding;t.wrapS=mat.map.wrapS;t.wrapT=mat.map.wrapT;t.anisotropy=4;mat.map=t;mat.needsUpdate=true;window.__FMAP=t}
