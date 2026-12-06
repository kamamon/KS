
/* ---------- 防具とミット ----------
   読み込んだモデルの頂点（基本姿勢）を測って、体の形に沿うように作り、それぞれの骨に付ける。
   ヘルメット（格子のマスク・のど当て）は頭、胸当ては背骨の3つの骨に分けて（かがむと一緒に曲がる）、肩当ては鎖骨、
   レガースはすね・ももの先・足の甲に分けて付ける。ミットは左手に付け、ポケットの真ん中で球を受ける。 */
const GM={};
function gearMats(){
 const tex=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t};
 const grain=(amp,n)=>tex(256,256,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);for(let i=0;i<n;i++){const d=Math.random()<.5;x.fillStyle=d?`rgba(0,0,0,${amp*Math.random()})`:`rgba(255,255,255,${amp*Math.random()})`;const s=.8+Math.random()*1.8;x.fillRect(Math.random()*w,Math.random()*h,s,s)}});
 const weave=tex(128,128,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);x.strokeStyle='rgba(0,0,0,.10)';x.lineWidth=1;for(let i=0;i<w;i+=4){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke();x.beginPath();x.moveTo(0,i+2);x.lineTo(w,i+2);x.stroke()}});
 weave.repeat.set(14,14);
 GM.shell=new THREE.MeshPhysicalMaterial({color:lin(0x22335c),roughness:.3,metalness:.04,clearcoat:.75,clearcoatRoughness:.22,side:THREE.DoubleSide});
 GM.pad=new THREE.MeshStandardMaterial({color:lin(0x25365f),roughness:.78,map:weave,side:THREE.DoubleSide});
 GM.trim=new THREE.MeshStandardMaterial({color:lin(0xdf7a2c),roughness:.55});
 GM.strap=new THREE.MeshStandardMaterial({color:lin(0x18213b),roughness:.9,map:weave,side:THREE.DoubleSide});
 GM.cage=new THREE.MeshStandardMaterial({color:lin(0x1a243f),roughness:.33,metalness:.55});
 GM.rubber=new THREE.MeshStandardMaterial({color:lin(0x121828),roughness:.7});
 GM.leather=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.52,map:grain(.1,9000),side:THREE.DoubleSide});
 GM.lace=new THREE.MeshStandardMaterial({color:lin(0x3d2210),roughness:.75});
 GM.mittTrim=new THREE.MeshStandardMaterial({color:lin(0x4a2e18),roughness:.6,side:THREE.DoubleSide});
 GM.buckle=new THREE.MeshStandardMaterial({color:lin(0xdf7a2c),roughness:.4,metalness:.1})}
/* ミットの色：革・革ひも・ふち取り */
/* ミットを閉じる：親指の側（下のあご）と指の側（上のあご）を、手の甲寄りの真ん中の線を軸に前へたたむ。c＝0で開き、1で球をつかむ */
let MFOLD=null;
function setMittClose(c){const F=MFOLD;if(!F||Math.abs(c-F.c)<.004)return;F.c=c;const P=F.geo.attributes.position,Nm=F.geo.attributes.normal,n0=P.count;
 const sm=(e0,e1,x)=>{const t=clamp((x-e0)/(e1-e0),0,1);return t*t*(3-2*t)},p=new V3();
 for(let i=0;i<n0;i++){const v=F.LV[i],b=F.LB[i],n=F.LN[i],db=b-F.HB[i],dn=n-F.HN[i],thumb=db>0,w=c*(1-sm(.62,.95,v))*sm(.008,.06,Math.abs(db)),ph=w*(thumb?24:34)*D2R,cs=Math.cos(ph),sn=Math.sin(ph);
  let b2,n2,nb,nn;if(thumb){b2=F.HB[i]+db*cs-dn*sn;n2=F.HN[i]+db*sn+dn*cs;nb=F.NBv[i]*cs-F.NN[i]*sn;nn=F.NBv[i]*sn+F.NN[i]*cs}
  else{b2=F.HB[i]+db*cs+dn*sn;n2=F.HN[i]-db*sn+dn*cs;nb=F.NBv[i]*cs+F.NN[i]*sn;nn=-F.NBv[i]*sn+F.NN[i]*cs}
  p.copy(F.H).addScaledVector(F.U,F.u0+F.HM/2-v*F.HM).addScaledVector(F.Bv,b2).addScaledVector(F.N,n2);P.setXYZ(i,p.x,p.y,p.z);
  p.copy(F.U).multiplyScalar(F.NU[i]).addScaledVector(F.Bv,nb).addScaledVector(F.N,nn);Nm.setXYZ(i,p.x,p.y,p.z)}
 P.needsUpdate=true;Nm.needsUpdate=true}
/* ミットの色：0＝写真のまま（黒×金）、1＝茶、2＝オレンジ（写真の明るさの濃淡はそのまま、革と縁の色だけ塗りかえる） */
const MT=[];
const mkTex=img=>{const t=new THREE.Texture(img);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;t.needsUpdate=true;return t};
function recolTex(img,leaf,bind){const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');g.drawImage(img,0,0);
 const d=g.getImageData(0,0,c.width,c.height),p=d.data;
 for(let i=0;i<p.length;i+=4){const r=p[i],gg=p[i+1],b=p[i+2],L=(.299*r+.587*gg+.114*b)/255,yel=r>110&&gg>70&&b<gg*.62&&r-b>60,t=yel?bind:leaf,k=yel?Math.pow(L/.66,.8):clamp(Math.pow(L/.12,.5),.3,1.45);   // 濃淡は弱めて写す（黒革の強い光沢がそのまま明るく出ないように）
  p[i]=Math.min(255,t[0]*k);p[i+1]=Math.min(255,t[1]*k);p[i+2]=Math.min(255,t[2]*k)}
 g.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}
function paintMitt(){if(!GM.mitt)return;const t=MT[ST.mc]||MT[0];if(t&&GM.mitt.map!==t){const first=!GM.mitt.map;GM.mitt.map=t;if(first)GM.mitt.needsUpdate=true}}
const gmesh=(geo,mat)=>{const m=new THREE.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;return m};
function attach(bn,obj){const b=B[bn];if(!b)return;b.updateMatrixWorld(true);
 obj.matrixAutoUpdate=false;obj.matrix.copy(b.matrixWorld).invert().multiply(model.matrixWorld);b.add(obj)}
/* 格子状の面：fn(u,v) が点を返す */
function gridGeo(nu,nv,fn,col){const pos=[],idx=[],cols=[];
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const p=fn(i/nu,j/nv);pos.push(p.x,p.y,p.z);if(col){const c=col(i/nu,j/nv);cols.push(c,c*.8,c*.62)}}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;idx.push(a,c,b,b,c,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));if(col)g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));g.setIndex(idx);g.computeVertexNormals();return g}
const tubeGeo=(pts,r,seg)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),seg||Math.max(8,pts.length*4),r,6,false);
function mergeGeo(list){const pos=[],nor=[],idx=[];let o=0;for(const g0 of list){const g=g0.index?g0:g0;const P=g.attributes.position,N=g.attributes.normal;
  for(let i=0;i<P.count;i++){pos.push(P.getX(i),P.getY(i),P.getZ(i));nor.push(N.getX(i),N.getY(i),N.getZ(i))}
  if(g.index)for(let i=0;i<g.index.count;i++)idx.push(g.index.getX(i)+o);else for(let i=0;i<P.count;i++)idx.push(i+o);o+=P.count}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(idx);return g}

/* 体の頂点（基本姿勢・モデルの座標）と、いちばん重みの大きい骨 */
function bodyPts(){const g=SKIN.geometry,P=g.attributes.position,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight;
 const bn=SKIN.skeleton.bones.map(b=>b.name.replace(/[^A-Za-z0-9]/g,'').replace(/^mixamorig/,''));
 const M=new THREE.Matrix4().copy(model.matrixWorld).invert().multiply(SKIN.matrixWorld),out=[];
 for(let i=0;i<P.count;i++){let best=0,bi=0;for(const[a,w]of[[SI.getX(i),SW.getX(i)],[SI.getY(i),SW.getY(i)],[SI.getZ(i),SW.getZ(i)],[SI.getW(i),SW.getW(i)]])if(w>best){best=w;bi=a}
  out.push({p:new V3().fromBufferAttribute(P,i).applyMatrix4(M),b:bn[bi]})}
 return out}
/* 帽子のつばをヘルメットの中へ押し込む（つばの頂点を額の近くまで縮める） */
function flattenBrim(){if(!SKIN)return;const g=SKIN.geometry,P=g.attributes.position,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight;
 const bn=SKIN.skeleton.bones.map(b=>b.name.replace(/[^A-Za-z0-9]/g,'').replace(/^mixamorig/,'')),ih=bn.indexOf('Head');
 const M=new THREE.Matrix4().copy(model.matrixWorld).invert().multiply(SKIN.matrixWorld),Mi=M.clone().invert(),v=new V3();
 for(let i=0;i<P.count;i++){let hw=0;for(const[a,w]of[[SI.getX(i),SW.getX(i)],[SI.getY(i),SW.getY(i)],[SI.getZ(i),SW.getZ(i)],[SI.getW(i),SW.getW(i)]])if(a===ih)hw+=w;if(hw<.5)continue;
  v.fromBufferAttribute(P,i).applyMatrix4(M);if(v.y<1.585||v.z<.086)continue;v.z=.086+(v.z-.086)*.12;v.applyMatrix4(Mi);P.setXYZ(i,v.x,v.y,v.z)}
 P.needsUpdate=true;g.computeBoundingSphere()}

/* 手足を包む殻：骨の軸（a0→a1）のまわりで、頂点までの距離を角度ごとに測り、少し外側に面を張る */
function limbShape(pts,a0,a1,front,tr){const ax=a1.clone().sub(a0),L=ax.length();ax.normalize();const f=perp(ax,front,UPV),l=new V3().crossVectors(ax,f).normalize();
 const NT=24,NP=36,R=Array.from({length:NT},()=>new Array(NP).fill(0));
 for(const q of pts){const d=q.clone().sub(a0),t=d.dot(ax)/L;if(t<tr[0]||t>tr[1])continue;const r=d.sub(ax.clone().multiplyScalar(d.dot(ax))),rl=r.length();
  const ph=Math.atan2(r.dot(l),r.dot(f)),it=clamp(Math.floor((t-tr[0])/(tr[1]-tr[0])*NT),0,NT-1),ip=clamp(Math.floor((ph+Math.PI)/(2*Math.PI)*NP),0,NP-1);R[it][ip]=Math.max(R[it][ip],rl)}
 for(let it=0;it<NT;it++){const row=R[it],mx=Math.max(...row)||.04;for(let ip=0;ip<NP;ip++)if(!row[ip]){let a=0,c=0;for(let d=1;d<NP&&!c;d++){for(const k of[ip-d,ip+d]){const r=row[(k+NP)%NP];if(r){a+=r;c++}}}row[ip]=c?a/c:mx}}
 for(let it=0;it<NT;it++)if(R[it].every(x=>!x))R[it]=R[it-1]?R[it-1].slice():new Array(NP).fill(.045);
 const S=R.map((row,it)=>row.map((_,ip)=>{let s=0,w=0;for(let dt=-2;dt<=2;dt++)for(let dp=-2;dp<=2;dp++){const r=R[clamp(it+dt,0,NT-1)][(ip+dp+NP)%NP],k=1/(1+dt*dt+dp*dp);s+=r*k;w+=k}return s/w}));
 const rad=(t,ph)=>{const ft=clamp((t-tr[0])/(tr[1]-tr[0])*NT-.5,0,NT-1),fp=((ph+Math.PI)/(2*Math.PI)*NP-.5+NP)%NP,i0=Math.floor(ft),i1=Math.min(i0+1,NT-1),j0=Math.floor(fp),j1=(j0+1)%NP,u=ft-i0,w=fp-j0;
  return(S[i0][j0]*(1-w)+S[i0][j1]*w)*(1-u)+(S[i1][j0]*(1-w)+S[i1][j1]*w)*u};
 return{ax,f,l,L,rad,pt:(t,ph,r)=>a0.clone().addScaledVector(ax,t*L).addScaledVector(f,Math.cos(ph)*r).addScaledVector(l,Math.sin(ph)*r)}}

function buildGear(){if(!SKIN)return;gearMats();const BP=bodyPts();
 const has=(...n)=>q=>n.includes(q.b),pick=f=>BP.filter(f).map(q=>q.p);
 /* ---- ヘルメット：頭を包む殻（前は顔の部分を開ける）＋格子のマスク＋のど当て ---- */
 {const g=new THREE.Group(),C=new V3(0,1.588,-.01),R=new V3(.107,.121,.121),place=geo=>{geo.scale(R.x,R.y,R.z);geo.translate(C.x,C.y,C.z);return geo};
  const sp=(ph,th,k=1)=>new V3(-Math.cos(ph)*Math.sin(th)*R.x*k+C.x,Math.cos(th)*R.y*k+C.y,Math.sin(ph)*Math.sin(th)*R.z*k+C.z);
  g.add(gmesh(place(new THREE.SphereGeometry(1,48,16,0,Math.PI*2,0,62*D2R)),GM.shell));
  g.add(gmesh(place(new THREE.SphereGeometry(1,40,12,150*D2R,240*D2R,62*D2R,63*D2R)),GM.shell));
  // 縁取り（顔の開口と下の縁）
  const edge=[];for(let k=0;k<=12;k++)edge.push(sp((30+120*k/12)*D2R,62*D2R,1.01));
  const sideL=[],sideR=[],bot=[];for(let k=0;k<=8;k++){const th=(62+63*k/8)*D2R;sideL.push(sp(30*D2R,th,1.01));sideR.push(sp(150*D2R,th,1.01))}
  for(let k=0;k<=24;k++)bot.push(sp((150+240*k/24)*D2R,125*D2R,1.01));
  for(const e of[edge,sideL,sideR,bot])g.add(gmesh(tubeGeo(e,.0062),GM.rubber));
  // 格子のマスク：顔の前に曲面を作り、横と縦の棒を通す
  const cage=(u,v)=>{const w=.066+.028*Math.sin(Math.PI*clamp(v*.95,0,1)),zc=.104+.048*Math.sin(Math.PI*Math.min(1,(1-v)*1.08));
   return new V3(u*w,1.43+.212*v,zc-(1-Math.cos(u*Math.PI/2))*.06)};
  const bars=[];const line=(f,n)=>{const p=[];for(let k=0;k<=n;k++)p.push(f(k/n));bars.push(tubeGeo(p,.0047,n*3))};
  for(const v of[.02,.27,.5,.72,.95])line(s=>cage(-1+2*s,v),16);
  line(s=>cage(0,.02+.93*s),12);for(const u of[-.42,.42])line(s=>cage(u,.02+.5*s),8);for(const u of[-1,1])line(s=>cage(u,.02+.93*s),10);
  for(const u of[-1,1])line(s=>{const a=cage(u,.5),b=sp(u<0?30*D2R:150*D2R,92*D2R,1.0);return a.lerp(b,s)},4);   // マスクの横を殻へつなぐ
  g.add(gmesh(mergeGeo(bars),GM.cage));
  // のど当て
  g.add(gmesh(gridGeo(6,4,(u,v)=>{const x=(u-.5)*.09*(1-.25*v);return new V3(x,1.425-.075*v,.104-.018*v-.12*x*x)}),GM.shell));
  attach('Head',g)}
 /* ---- 胸当て：胴の前の面を高さごとに測り、そこから少し浮かせて張る。縦に3つに分け、背骨の3つの骨に付ける ---- */
 {const T=pick(has('Hips','Spine','Spine1','Spine2','Neck','LeftShoulder','RightShoulder'));
  const ys=[],NX=21,X0=-.2,DX=.02,front=[],back=[];
  for(let y=.94;y<=1.46;y+=.02){ys.push(y);const fr=new Array(NX).fill(null),bk=new Array(NX).fill(null);
   for(const p of T){if(Math.abs(p.y-y)>.015)continue;const i=Math.round((p.x-X0)/DX);if(i<0||i>=NX)continue;if(p.z>-.005)fr[i]=fr[i]==null?p.z:Math.max(fr[i],p.z);if(p.z<-.035)bk[i]=bk[i]==null?p.z:Math.min(bk[i],p.z)}   // 前の面は前半分の頂点、背中は後ろ半分の頂点だけで測る（まばらな所で反対側を拾わない）
   const fill=(a,sgn)=>{const ok=a.map((v,i)=>v!=null?i:-1).filter(i=>i>=0);if(!ok.length)return a.fill(0);const lo=ok[0],hi=ok[ok.length-1];
    for(let i=0;i<NX;i++){if(a[i]!=null)continue;if(i<lo)a[i]=a[lo]-sgn*(lo-i)*DX*1.3;else if(i>hi)a[i]=a[hi]-sgn*(i-hi)*DX*1.3;else{let j=i;while(a[j]==null)j++;let k=i;while(a[k]==null)k--;a[i]=a[k]+(a[j]-a[k])*(i-k)/(j-k)}}return a};
   front.push(fill(fr,1));back.push(fill(bk,-1))}
  const sm=A=>A.map((row,j)=>row.map((_,i)=>{let s=0,w=0;for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++){const r=A[clamp(j+dj,0,A.length-1)],v=r[clamp(i+di,0,NX-1)],k=1/(1+dj*dj+di*di);s+=v*k;w+=k}return s/w}));
  const FS=sm(sm(front)),BS=sm(back);
  const look=(A,x,y)=>{const fj=clamp((y-.94)/.02,0,ys.length-1),fi=clamp((x-X0)/DX,0,NX-1),j0=Math.floor(fj),j1=Math.min(j0+1,ys.length-1),i0=Math.floor(fi),i1=Math.min(i0+1,NX-1),u=fi-i0,w=fj-j0;
   return(A[j0][i0]*(1-u)+A[j0][i1]*u)*(1-w)+(A[j1][i0]*(1-u)+A[j1][i1]*u)*w};
  const yb=u=>.995+.03*u**4,yt=x=>1.402-.052*Math.exp(-((x/.058)**2)),Xw=v=>.152+.03*(v<.35?(v/.35)**2*(3-2*v/.35):1);
  const pp=(u,v,out)=>{const x=u*Xw(v),y0=yb(u),y=y0+v*(yt(x)-y0),q=.006*(.5-.5*Math.cos(2*Math.PI*(y-.995)/.058))-.0045*Math.exp(-((x/.008)**2))-.004*Math.exp(-(((Math.abs(x)-.062)/.007)**2))-.0035*Math.exp(-(((Math.abs(x)-.118)/.007)**2));   // 縦の溝と横のふくらみ（キルティング）
   return new V3(x,y,look(FS,x,y)+(out?.026+q:.008))};
  const segs=[['Spine',0,.36],['Spine1',.33,.70],['Spine2',.67,1]];
  for(const[bn,v0,v1]of segs){const g=new THREE.Group(),nv=Math.max(4,Math.round((v1-v0)*30));
   g.add(gmesh(gridGeo(72,nv*2,(u,v)=>pp(-1+2*u,v0+(v1-v0)*v,1)),GM.pad));
   for(const s of[-1,1]){g.add(gmesh(gridGeo(1,nv,(u,v)=>pp(s,v0+(v1-v0)*v,u<.5)),GM.pad));const e=[];for(let k=0;k<=nv;k++)e.push(pp(s,v0+(v1-v0)*k/nv,1).add(new V3(0,0,-.004)));g.add(gmesh(tubeGeo(e,.0068),GM.trim))}
   if(v0===0){g.add(gmesh(gridGeo(26,1,(u,v)=>pp(-1+2*u,0,v<.5)),GM.pad));const e=[];for(let k=0;k<=26;k++)e.push(pp(-1+2*k/26,0,1).add(new V3(0,-.003,-.004)));g.add(gmesh(tubeGeo(e,.0068,60),GM.trim))}
   if(v1===1){g.add(gmesh(gridGeo(26,1,(u,v)=>pp(-1+2*u,1,v<.5)),GM.pad));const e=[];for(let k=0;k<=26;k++)e.push(pp(-1+2*k/26,1,1).add(new V3(0,.002,-.004)));g.add(gmesh(tubeGeo(e,.0068,60),GM.trim))}
   if(v0===0){const tab=new THREE.Mesh(new THREE.BoxGeometry(.05,.03,.014),GM.buckle),c=pp(0,.07,1);tab.position.set(c.x,c.y,c.z+.004);g.add(tab)}   // 前の下の橙色の留め具
   attach(bn,g)}
  // 肩当て（鎖骨の骨に付けて、腕を上げると一緒に上がる）
  for(const s of[1,-1]){const g=new THREE.Group(),c=new V3(s*.168,1.318,-.026),r=new V3(.088,.066,.1),tq=new Q().setFromAxisAngle(new V3(0,0,1),-s*34*D2R),TH=80*D2R;
   const geo=new THREE.SphereGeometry(1,28,10,0,Math.PI*2,0,TH);geo.scale(r.x,r.y,r.z);geo.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(tq));geo.translate(c.x,c.y,c.z);g.add(gmesh(geo,GM.pad));   // 外へ34°傾けて肩の上と外側をおおう
   const at=(ph,th,e=0)=>new V3(-Math.cos(ph)*Math.sin(th)*(r.x+e),Math.cos(th)*(r.y+e),Math.sin(ph)*Math.sin(th)*(r.z+e)).applyQuaternion(tq).add(c);
   const rim=[];for(let k=0;k<=36;k++)rim.push(at(k/36*Math.PI*2,TH,.002));g.add(gmesh(tubeGeo(rim,.0062,72),GM.trim));
   const top=[];for(let k=0;k<=12;k++)top.push(at(Math.PI/2*(s>0?1:1),(-70+140*k/12)*D2R,.004));
   attach(s>0?'LeftShoulder':'RightShoulder',g)}
  // 背中のベルト（Y字）と腰のベルト、橙色の留め具
  const bz=(x,y)=>look(BS,x,y)-.011;
  const ribbon=(path,w)=>{const pos=[],idx=[];for(let k=0;k<path.length;k++){const p=path[k],q=path[Math.min(k+1,path.length-1)],o=path[Math.max(k-1,0)],tg=q.clone().sub(o).normalize(),sd=new V3().crossVectors(tg,new V3(0,0,-1)).normalize();
    const a=p.clone().addScaledVector(sd,w/2),b=p.clone().addScaledVector(sd,-w/2);pos.push(a.x,a.y,a.z,b.x,b.y,b.z);if(k<path.length-1){const i=k*2;idx.push(i,i+1,i+2,i+1,i+3,i+2)}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return gmesh(g,GM.strap)};
  const path=(x0,y0,x1,y1,n)=>{const p=[];for(let k=0;k<=n;k++){const x=x0+(x1-x0)*k/n,y=y0+(y1-y0)*k/n;p.push(new V3(x,y,bz(x,y)))}return p};
  const up=new THREE.Group();up.add(ribbon(path(.1,1.42,.012,1.24,12),.046),ribbon(path(-.1,1.42,-.012,1.24,12),.046));attach('Spine2',up);
  const lo=new THREE.Group();lo.add(ribbon(path(0,1.25,0,1.07,10),.05),ribbon(path(-.175,1.07,.175,1.07,24),.042));
  const bk=new THREE.Mesh(new THREE.BoxGeometry(.05,.034,.012),GM.buckle);bk.position.set(0,1.07,bz(0,1.07)-.005);lo.add(bk);
  
  attach('Spine',lo)}
 /* ---- レガース：すねの殻（真ん中に縦の筋）、ひざの丸い当て、ももの先の当て、足の甲の当て、ふくらはぎのベルト ---- */
 for(const s of['Left','Right']){const sg=s==='Left'?1:-1,Kn=rs(s+'Leg').wp,An=rs(s+'Foot').wp,Hp=rs(s+'UpLeg').wp,Tb=rs(s+'ToeBase').wp;
  const shin=limbShape(pick(has(s+'Leg')),Kn,An,FWD,[-.08,1.04]);
  const out=ph=>ph*Math.sign(shin.l.x*sg||1);   // 外側をプラスの角にそろえる
  const ribs=ph=>.006*Math.exp(-((ph/.2)**2))+.0035*Math.exp(-(((Math.abs(ph)-.8)/.12)**2));
  const P1=1.92,shellR=(t,ph)=>shin.rad(t,ph)+.013+ribs(ph)+.012*clamp((t-.88)/.12,0,1);
  const g=new THREE.Group();
  g.add(gmesh(gridGeo(22,26,(u,v)=>{const ph=(-1+2*u)*P1,t=.1+.9*v;return shin.pt(t,ph,shellR(t,ph))}),GM.shell));
  for(const e of[-1,1]){const p=[];for(let k=0;k<=20;k++){const t=.1+.9*k/20;p.push(shin.pt(t,e*P1,shellR(t,e*P1)+.002))}g.add(gmesh(tubeGeo(p,.0055,40),GM.trim))}
  {const p=[];for(let k=0;k<=24;k++){const ph=(-1+2*k/24)*P1;p.push(shin.pt(1,ph,shellR(1,ph)+.002))}g.add(gmesh(tubeGeo(p,.0055,48),GM.trim))}
  // ふくらはぎのベルト（後ろ半分）
  for(const t of[.32,.58,.84]){g.add(gmesh(gridGeo(16,1,(u,v)=>{const ph=P1+(2*Math.PI-2*P1)*u,tt=t-.035+.07*v;return shin.pt(tt,ph,shin.rad(tt,ph)+.005)}),GM.strap))}
  // ひざの当て：ひざの前に丸い殻を2枚重ねる
  {// ひざのまわりの頂点（もも・すね両方）を測り、前に出ている所をすべて包む楕円の殻にする
   const kv=BP.filter(q=>q.b===s+'UpLeg'||q.b===s+'Leg').map(q=>{const d=q.p.clone().sub(Kn);return{a:d.dot(shin.ax),f:d.dot(shin.f),l:d.dot(shin.l)}}).filter(q=>q.a>-.065&&q.a<.065&&q.f>0);
   const lc=kv.reduce((m,q)=>m+q.l,0)/Math.max(1,kv.length),rl=Math.max(...kv.map(q=>Math.abs(q.l-lc)))+.017,ra=.09,a0=-.006;
   let rf=.06;for(const q of kv){const w=1-((q.l-lc)/rl)**2-((q.a-a0)/ra)**2;if(w>.35)rf=Math.max(rf,q.f/Math.sqrt(w))}rf+=.015;
   const kc=Kn.clone().addScaledVector(shin.l,lc).addScaledVector(shin.ax,a0),KD={rf,rl,ra,kc};
   for(const[sz,off]of[[1,0],[.74,.018]]){const geo=gridGeo(20,14,(u,v)=>{const a=(-1+2*u)*1.5,b=(-1+2*v)*1.3,ca=Math.cos(a),cb=Math.cos(b);
     return kc.clone().addScaledVector(shin.f,rf*ca*cb*(sz===1?1:.98)+off).addScaledVector(shin.l,rl*Math.sin(a)*cb*sz).addScaledVector(shin.ax,ra*Math.sin(b)*sz-off*1.4)});g.add(gmesh(geo,GM.shell))}
   const dm=(a,b,e)=>kc.clone().addScaledVector(shin.f,(rf+e)*Math.cos(a)*Math.cos(b)).addScaledVector(shin.l,(rl+e)*Math.sin(a)*Math.cos(b)).addScaledVector(shin.ax,(ra+e)*Math.sin(b)),rim=[];
   for(let k=0;k<=40;k++){const u=k/40,A=1.5,Bm=1.3;let a,b;if(u<.25){a=-A+8*A*u;b=-Bm}else if(u<.5){a=A;b=-Bm+8*Bm*(u-.25)}else if(u<.75){a=A-8*A*(u-.5);b=Bm}else{a=-A;b=Bm-8*Bm*(u-.75)}rim.push(dm(a,b,.002))}
   g.add(gmesh(tubeGeo(rim,.0055,90),GM.trim))}
  attach(s+'Leg',g);
  // ももの先の当て（ひざの上）
  {const th=limbShape(pick(has(s+'UpLeg')),Hp,Kn,FWD,[.55,1.02]),g2=new THREE.Group();
   g2.add(gmesh(gridGeo(14,8,(u,v)=>{const ph=(-1+2*u)*1.15,t=.74+.24*v;return th.pt(t,ph,th.rad(t,ph)+.016)}),GM.shell));
   const e=[];for(let k=0;k<=14;k++){const ph=(-1+2*k/14)*1.15;e.push(th.pt(.74,ph,th.rad(.74,ph)+.018))}g2.add(gmesh(tubeGeo(e,.005,30),GM.trim));
   const bt=[];g2.add(gmesh(gridGeo(16,1,(u,v)=>{const ph=1.15+(2*Math.PI-2.3)*u,t=.8+.05*v;return th.pt(t,ph,th.rad(t,ph)+.005)}),GM.strap));
   attach(s+'UpLeg',g2)}
  // 足の甲の当て
  {const ft=limbShape(pick(has(s+'Foot')),An,Tb,new V3(0,1,0),[-.1,1.05]),g3=new THREE.Group();
   g3.add(gmesh(gridGeo(12,8,(u,v)=>{const ph=(-1+2*u)*1.25,t=.02+.62*v;return ft.pt(t,ph,ft.rad(t,ph)+.012)}),GM.shell));
   const e=[];for(let k=0;k<=12;k++){const ph=(-1+2*k/12)*1.25;e.push(ft.pt(.64,ph,ft.rad(.64,ph)+.014))}g3.add(gmesh(tubeGeo(e,.0045,24),GM.trim));
   attach(s+'Foot',g3)}}
 /* ---- キャッチャーミット：写真（前・後ろ・親指側・小指側の4面）から形を作り、その写真をそのまま貼る。
        前の写真の輪郭で幅、横の写真の輪郭で厚みを高さごとに決め（角の丸い断面）、前の面の真ん中をポケットとしてくぼませる。
        表面は、面の向きに合わせて4枚の写真を混ぜて貼る（前を向いた所は前の写真、横を向いた所は横の写真） ---- */
 {const s='Left',H=rs(s+'Hand').wp,U=RA[s].ha.clone(),N=RA[s].pn.clone(),Lt=new V3().crossVectors(U,N).normalize();
  const ts=Math.sign(rs(s+'HandThumb1').wp.clone().sub(H).dot(Lt))||1,Bv=Lt.clone().multiplyScalar(ts);   // Bv：親指の側
  const D=MITTD,HM=D.HM,u0=.121,NR=96,NT=120,PE=2.4,D0=.042,VP=.52;
  const at=(arr,v)=>{const f=clamp(v,0,1)*(arr.length-1),i=Math.floor(f),j=Math.min(i+1,arr.length-1);return arr[i]+(arr[j]-arr[i])*(f-i)};
  const se=(x,pe=PE)=>Math.sign(x)*Math.pow(Math.abs(x),2/pe),sm=(e0,e1,x)=>{const t=clamp((x-e0)/(e1-e0),0,1);return t*t*(3-2*t)};
  const pk=(u,v)=>D0*Math.pow(Math.max(0,1-(u/.8)**2),1.3)*Math.pow(Math.max(0,1-((v-VP)/.42)**2),1.3);   // ポケットのくぼみ
  const uvOf=(k,v,b,n)=>{const[t,bt,x0,kk]=D.uv[k],y=t+v*(bt-t),x=k==='F'?x0-b/kk:k==='B'?x0+b/kk:k==='T'?x0+n/kk:x0-n/kk;return[x/D.W,1-y/D.H]};
  const pos=[],UV={F:[],B:[],T:[],P:[]},idx=[],MW=[],LV=[],LB=[],LN=[],put=(v,b,n,ct,st)=>{const p=H.clone().addScaledVector(U,u0+HM/2-v*HM).addScaledVector(Bv,b).addScaledVector(N,n);pos.push(p.x,p.y,p.z);LV.push(v);LB.push(b);LN.push(n);for(const k of'FBTP')UV[k].push(...uvOf(k,v,b,n));
    // どの写真を貼るかは、断面のどこにあるか（前・後ろ・横）で決める。ポケットの内側の斜面は前の写真だけにする
    const sd=sm(.8,.97,Math.abs(ct)),fb=1-sd;MW.push(st>0?fb:0,st<=0?fb:0,ct>0?sd:0,ct<=0?sd:0)};
  const sec=v=>{const bT=at(D.bT,v),bP=at(D.bP,v),nF=at(D.nF,v),nB=at(D.nB,v);return{bc:(bT+bP)/2,nc:(nF+nB)/2,hb:Math.max(.003,(bT-bP)/2),hn:Math.max(.003,(nF-nB)/2)}};
  for(let r=0;r<=NR;r++){const v=.004+.992*r/NR,c0=sec(v);
   for(let c=0;c<=NT;c++){const th=c/NT*Math.PI*2,ct=Math.cos(th),st=Math.sin(th),b=c0.bc+c0.hb*se(ct,2.6);let n=c0.nc+c0.hn*se(st,st>0?5.5:2.4);   // 前（ポケット側）は縁まで厚く平ら、手の甲側は丸く
    if(st>0)n-=pk((b-c0.bc)/c0.hb,v)*sm(0,.55,st);put(v,b,n,ct,st)}}
  for(let r=0;r<NR;r++)for(let c=0;c<NT;c++){const i=r*(NT+1)+c,j=i+NT+1;idx.push(i,i+1,j,i+1,j+1,j)}
  for(const[r,v]of[[0,0],[NR,1]]){const c0=sec(v),ci=pos.length/3;put(v,c0.bc,c0.nc,0,1);for(let c=0;c<NT;c++){const i=r*(NT+1)+c;r?idx.push(ci,i,i+1):idx.push(ci,i+1,i)}}   // 上と下をふさぐ
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));for(const k of'FBTP')geo.setAttribute('uv'+k,new THREE.Float32BufferAttribute(UV[k],2));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(UV.F,2));geo.setIndex(idx);geo.computeVertexNormals();
  {const nr=geo.attributes.normal,i=Math.round(NR/2)*(NT+1)+Math.round(NT*3/4),q=new V3(nr.getX(i),nr.getY(i),nr.getZ(i));if(q.dot(N)>0){idx.reverse();geo.setIndex(idx);geo.computeVertexNormals()}}   // 法線が外向きになる並びにする（θ=270°が手の甲側）
  geo.setAttribute('mw',new THREE.Float32BufferAttribute(MW,4));
  MPC.f=u0+HM/2-VP*HM;{const c0=sec(VP);MPC.n=c0.nc+c0.hn-D0+.0366}      // 球がおさまる所＝ポケットのいちばん深い所の前
  GM.mitt=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.62,metalness:0,side:THREE.DoubleSide});
  GM.mitt.onBeforeCompile=sh=>{const dv='varying vec2 vF;\nvarying vec2 vB;\nvarying vec2 vT;\nvarying vec2 vP;\nvarying vec4 vW;\n';
   sh.vertexShader='attribute vec2 uvF;\nattribute vec2 uvB;\nattribute vec2 uvT;\nattribute vec2 uvP;\nattribute vec4 mw;\n'+dv+sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vF=uvF;vB=uvB;vT=uvT;vP=uvP;vW=mw;');
   sh.fragmentShader=dv+sh.fragmentShader.replace('#include <map_fragment>','#ifdef USE_MAP\n vec4 texelColor=(mapTexelToLinear(texture2D(map,vF))*vW.x+mapTexelToLinear(texture2D(map,vB))*vW.y+mapTexelToLinear(texture2D(map,vT))*vW.z+mapTexelToLinear(texture2D(map,vP))*vW.w)/max(1e-3,vW.x+vW.y+vW.z+vW.w);\n diffuseColor*=texelColor;\n#endif')};
  const g=new THREE.Group(),me=gmesh(geo,GM.mitt);me.frustumCulled=false;g.add(me);attach('LeftHand',g);
  {const nr=geo.attributes.normal,cnt=nr.count,NU=new Float32Array(cnt),NBv=new Float32Array(cnt),NN=new Float32Array(cnt),HB=new Float32Array(cnt),HN=new Float32Array(cnt);
   for(let i=0;i<cnt;i++){const q=new V3(nr.getX(i),nr.getY(i),nr.getZ(i));NU[i]=q.dot(U);NBv[i]=q.dot(Bv);NN[i]=q.dot(N);const c0=sec(LV[i]);HB[i]=c0.bc;HN[i]=c0.nc-c0.hn*.55}   // ちょうつがい：真ん中の線の、手の甲寄り
   MFOLD={geo,H:H.clone(),U,Bv,N,u0,HM,LV,LB,LN,NU,NBv,NN,HB,HN,c:0}}
  const img=new Image();img.onload=()=>{MT[0]=mkTex(img);MT[1]=recolTex(img,[118,70,34],[186,140,84]);MT[2]=recolTex(img,[206,88,26],[30,27,25]);paintMitt()};img.src=MITTIMG}
}
