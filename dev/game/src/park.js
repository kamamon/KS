/* ---------- 球場の違い：学校のグラウンド／地方球場／県営球場（ナイター。もとの見た目）／甲子園 ----------
   もとの外野席（PARK0.stands）と照明塔（PARK0.lights）は県営球場のもの。ここでは、ホームの後ろ〜ファウルゾーンの客席、外野席の大小、スコアボード、学校の景色を足して、setPark で切りかえる */
const PARKS={school:{n:'学校のグラウンド',sky:0xb9d9f4,fog:[170,560],hemi:1.0,key:1.5,rim:.3,em:.18},local:{n:'地方球場',sky:0xb3d5f2,fog:[170,560],hemi:1.0,key:1.5,rim:.3,em:.2},
 pref:{n:'県営球場',sky:0x0b1220,fog:[60,230],hemi:.75,key:1.45,rim:.55,night:1,poles:1,em:.6},koshien:{n:'甲子園',sky:0xa9cff0,fog:[190,600],hemi:1.05,key:1.55,rim:.3,poles:1,em:.22}};
const PARK={cur:'pref',g:{school:[],local:[],pref:[],koshien:[]},sb:{},sig:''};
function parkTex(dots,cols,base,rep,tint){const c=document.createElement('canvas');c.width=1024;c.height=256;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,1024,256);
 for(let i=0;i<dots;i++){x.fillStyle=cols[(Math.random()*cols.length)|0];x.globalAlpha=.45+Math.random()*.5;x.fillRect(Math.floor(Math.random()*512)*2,Math.floor(Math.random()*42)*6+1,2,4)}
 x.globalAlpha=1;for(const[u0,u1,col]of tint||[]){x.fillStyle=col;x.fillRect(u0*1024,0,(u1-u0)*1024,256)}
 x.globalAlpha=.4;x.fillStyle='#0b1220';for(let r=0;r<256;r+=6)x.fillRect(0,r,1024,1);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=THREE.RepeatWrapping;t.repeat.set(rep,1);return t}
// 帯の形：角度 a0〜a1（中堅が0°）を N 分け。内側の半径 rin(角度)、奥行き d0〜d1、高さ h0〜h1
function parkBand(a0,a1,rin,d0,d1,h0,h1,mat,N){N=N||72;const ps=[],uv=[],ix=[];for(let i=0;i<=N;i++){const a=a0+(a1-a0)*i/N,th=a*D2R,r=rin(a);for(const[k,d,h]of[[0,d0,h0],[1,d1,h1]]){ps.push(HB.x+Math.sin(th)*(r+d),GY+h,HB.z+Math.cos(th)*(r+d));uv.push(i/N,k)}}
 for(let i=0;i<N;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
 const m=new THREE.Mesh(g,mat);m.visible=false;S.add(m);return m}
const parkOut=a=>fenceR(clamp(a,-45,45)*D2R)+3,                                            // 外野：フェンスの後ろ
 parkIn=off=>a=>{const A=Math.abs(((a+180)%360+360)%360-180);return Math.min(104,off/Math.sin(clamp(A-45,5,90)*D2R))};   // 内野：ファウルラインから off m 外。ホームの後ろは半径 off の弧
const parkMat=(tex,em)=>new THREE.MeshStandardMaterial({map:tex,roughness:1,side:THREE.DoubleSide,emissive:lin(0x1a2233),emissiveMap:tex,emissiveIntensity:em}),parkFlat=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:lin(c),roughness:1,side:THREE.DoubleSide},o||{}));
function parkBoard(w,h,r,y){const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,fog:false}));m.position.set(HB.x,GY+y,HB.z+r);m.rotation.y=Math.PI;m.visible=false;S.add(m);
 const bk=new THREE.Mesh(new THREE.BoxGeometry(w+1.2,h+1.2,1),parkFlat(0x16241c));bk.position.set(HB.x,GY+y,HB.z+r+.6);bk.visible=false;S.add(bk);return{m,bk,c,t}}
(function(){const crowd=['#e8e2d0','#c9443a','#3a6fc9','#e0b43a','#ffffff','#2a8a5a','#d97a2a','#1d2536'],summer=['#ffffff','#ffffff','#f4f1e6','#e8e2d0','#cfe3f5','#f6d7d0','#e0b43a','#3a6fc9','#c9443a'],G=PARK.g,add=(k,...m)=>G[k].push(...m);
 // 県営球場（ナイター）：内野席とホームの後ろ。スコアボード
 {const t=parkTex(12000,crowd,'#202c44',1),rin=parkIn(19);add('pref',parkBand(52,308,rin,0,0,0,1.4,parkFlat(0x1d4a2a)),parkBand(52,308,rin,0,17,1.4,12,parkMat(t,.6),96));
  const b=parkBoard(26,9.5,fenceR(0)+30,29);PARK.sb.pref=b;add('pref',b.m,b.bk)}
 // 地方球場：外野は芝の土手、内野は低い客席。小さなスコアボード
 {const tg=parkTex(500,crowd,'#3f7a3a',2),ti=parkTex(2600,crowd,'#5b6672',1),rin=parkIn(17);
  add('local',parkBand(-50,50,parkOut,0,12,4.1,7.5,parkMat(tg,.15)),parkBand(70,290,rin,0,0,0,1.3,parkFlat(0x24523a)),parkBand(70,290,rin,0,9,1.3,6.5,parkMat(ti,.18),80));
  const b=parkBoard(15,6,fenceR(0)+9,9.5);PARK.sb.local=b;add('local',b.m,b.bk);
  for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,7,6),parkFlat(0x4a5560));p.position.set(HB.x+s*6,GY+3.5,HB.z+fenceR(0)+9.6);p.visible=false;S.add(p);add('local',p)}}
 // 甲子園：大きな外野席とアルプス、ホームの後ろの屋根、大きなスコアボード
 {const to=parkTex(19000,summer,'#3a4a66',2),ti=parkTex(19500,summer,'#3a4a66',1,[[.03,.2,'rgba(255,205,40,.42)'],[.8,.97,'rgba(70,110,230,.36)']]),rin=parkIn(20);
  add('koshien',parkBand(-58,58,parkOut,0,58,4.3,38,parkMat(to,.22),96),parkBand(48,312,rin,0,0,0,1.5,parkFlat(0x163d24)),parkBand(48,312,rin,0,40,1.5,26,parkMat(ti,.22),120),
   parkBand(118,242,rin,14,46,31,35,parkFlat(0xc9ced4,{metalness:.2,roughness:.6}),48),parkBand(118,242,rin,45.5,45.5,26,35,parkFlat(0x8d949c),48));
  const b=parkBoard(46,17,fenceR(0)+46,47);PARK.sb.koshien=b;add('koshien',b.m,b.bk)}
 // 学校のグラウンド：バックネット、校舎、木
 {const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.strokeStyle='rgba(30,70,50,.9)';x.lineWidth=3;x.strokeRect(0,0,64,64);const nt=new THREE.CanvasTexture(c);nt.wrapS=nt.wrapT=THREE.RepeatWrapping;nt.repeat.set(90,10);
  add('school',parkBand(118,242,parkIn(15),0,0,0,9,new THREE.MeshBasicMaterial({map:nt,transparent:true,side:THREE.DoubleSide}),40));
  for(const a of[118,149,180,211,242]){const th=a*D2R,p=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,9.4,6),parkFlat(0x3d4a44));p.position.set(HB.x+Math.sin(th)*15,GY+4.7,HB.z+Math.cos(th)*15);p.visible=false;S.add(p);add('school',p)}
  const w=document.createElement('canvas');w.width=512;w.height=128;const y=w.getContext('2d');y.fillStyle='#e9e2cf';y.fillRect(0,0,512,128);y.fillStyle='#5d7890';for(let r=0;r<3;r++)for(let i=0;i<16;i++)y.fillRect(10+i*31.5,14+r*38,22,22);y.fillStyle='#b9b09a';y.fillRect(0,0,512,6);
  const wt=new THREE.CanvasTexture(w);wt.encoding=THREE.sRGBEncoding;
  for(const[bx,bz,ry,bw]of[[-34,-62,.25,70],[58,-40,-1.0,46]]){const bd=new THREE.Mesh(new THREE.BoxGeometry(bw,15,12),new THREE.MeshStandardMaterial({map:wt,roughness:1}));bd.position.set(HB.x+bx,GY+7.5,HB.z+bz);bd.rotation.y=ry;bd.visible=false;S.add(bd);add('school',bd)}
  const lf=new THREE.MeshStandardMaterial({color:lin(0x2f6b34),roughness:1}),tk=parkFlat(0x5b4630);
  const tree=(x,z,s)=>{const a=new THREE.Mesh(new THREE.SphereGeometry(4.2*s,8,6),lf),b=new THREE.Mesh(new THREE.CylinderGeometry(.45*s,.6*s,6*s,6),tk);a.position.set(x,GY+8.2*s,z);a.scale.y=1.25;b.position.set(x,GY+3*s,z);a.visible=b.visible=false;S.add(a);S.add(b);add('school',a,b)};
  for(let i=0;i<19;i++){const th=(-54+108*i/18)*D2R,r=fenceR(clamp(th,-45*D2R,45*D2R))+15+(i%3)*6;tree(HB.x+Math.sin(th)*r,HB.z+Math.cos(th)*r,.7+(i*7%5)*.07)}
  for(const[tx,tz]of[[-70,-20],[-62,-36],[74,-12],[40,-64],[10,-72],[-8,-76]])tree(HB.x+tx,HB.z+tz,1)}
})();
// スコアボード：チーム名とイニングごとの点（育成モードから渡された分＋いまの回）
function sbDraw(force){const b=PARK.sb[PARK.cur];if(!b)return;const sb=CS&&CS.sb,me=sb?sb.me:(GAME.uFirst?0:1),tot=[0,0];tot[me]=GAME.score[1];tot[1-me]=GAME.score[0];
 const nm=sb?sb.n:(me===0?['あなた','相手']:['相手','あなた']),ls=[0,1].map(t=>(sb?sb.ls[t]:[]).map(v=>parseInt(v)||0)),inn=GAME.inn,half=GAME.top?0:1,sig=[PARK.cur,nm,tot,inn,half,GAME.balls,GAME.strikes,GAME.outs].join('|');if(!force&&sig===PARK.sig)return;PARK.sig=sig;
 const c=b.c,x=c.getContext('2d'),W=c.width,H=c.height,k=H/384;x.fillStyle='#0d241a';x.fillRect(0,0,W,H);x.strokeStyle='#e9efe6';x.lineWidth=5*k;x.strokeRect(6*k,6*k,W-12*k,H-12*k);
 const n=Math.max(9,inn),x0=250,cw=(W-x0-120)/n,row=[150*k,268*k];x.textBaseline='middle';x.textAlign='center';x.fillStyle='#cfd8cc';x.font=`bold ${34*k}px sans-serif`;
 for(let i=0;i<n;i++)x.fillText(i+1,x0+cw*(i+.5),62*k);x.fillText('計',W-66,62*k);
 for(const t of[0,1]){x.fillStyle='#ffffff';x.font=`bold ${46*k}px sans-serif`;x.textAlign='left';x.fillText(String(nm[t]).slice(0,5),26,row[t],x0-40);x.textAlign='center';x.font=`bold ${48*k}px sans-serif`;
  let s=0;for(let i=0;i<n;i++){let v=ls[t][i];if(v==null){if(sb&&i===inn-1&&t<=half)v=Math.max(0,tot[t]-s);else continue}s+=v;x.fillStyle=i===inn-1&&t===half?'#ffd23f':'#ffffff';x.fillText(v,x0+cw*(i+.5),row[t])}
  x.fillStyle='#ffd23f';x.font=`bold ${56*k}px sans-serif`;x.fillText(tot[t],W-66,row[t])}
 x.font=`bold ${30*k}px sans-serif`;x.textAlign='left';const dot=(lab,nn,max,col,px)=>{x.fillStyle='#cfd8cc';x.fillText(lab,px,340*k);for(let i=0;i<max;i++){x.beginPath();x.arc(px+44*k+i*34*k,340*k,12*k,0,7);x.fillStyle=i<nn?col:'#2a4034';x.fill()}};
 dot('B',GAME.balls,3,'#3fbf5f',x0);dot('S',GAME.strikes,2,'#ffd23f',x0+190*k);dot('O',GAME.outs,2,'#e2513f',x0+350*k);b.t.needsUpdate=true}
function setPark(k){k=PARKS[k]?k:'pref';PARK.cur=k;const P=PARKS[k];for(const n in PARK.g)for(const m of PARK.g[n])m.visible=n===k;
 PARK0.stands.visible=k==='pref';PARK0.stands.material.emissiveIntensity=P.em;for(const o of PARK0.lights)o.visible=!!(P.night||o.isMesh&&P.poles);
 const sky=lin(P.sky);S.background=sky;S.fog.color.copy(sky);S.fog.near=P.fog[0];S.fog.far=P.fog[1];hemi.intensity=P.hemi;key.intensity=P.key;rim.intensity=P.rim;sbDraw(true)}
window.__parkOK=1;setPark('pref');
