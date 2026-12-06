/* ---------- 投手用グローブ（左手用）：写真（手のひら・甲・親指側・小指側の4面）から形を作り、その写真をそのまま貼る ----------
   手のひらの写真の輪郭で幅、横の写真の輪郭で厚みを高さごとに決める（角の丸い断面。横の写真の三日月のとおり、指先はポケット側へ曲がる）。
   表面は、断面のどこにあるかで4枚の写真を混ぜて貼る。網の穴と指先の間は、手のひら・甲の写真の型で抜く。
   H：手首（手の骨の付け根）、U：手首→指先、N：手のひらの向き（ポケット側）、Bv：親指の側。すべてモデルの基本姿勢の座標 */
const GLVTEX=[];
function gloveTex(i){if(GLVTEX[i])return GLVTEX[i];const mk=(src,srgb)=>{const t=new THREE.Texture();const im=new Image();im.onload=()=>{t.image=im;t.needsUpdate=true;if(typeof dirty!=='undefined')dirty=true};im.src=src;if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t};
 return GLVTEX[i]={map:mk(GLOVEIMG[i],true),msk:mk(GLOVEMSK[i],false)}}
function makeGlove(gi,H,U,N,Bv){const D=GLOVED[gi],HM=D.HM,u0=.095,NR=96,NT=120,PE=2.4,D0=.02,VP=.55;
 const at=(arr,v)=>{const f=clamp(v,0,1)*(arr.length-1),i=Math.floor(f),j=Math.min(i+1,arr.length-1);return arr[i]+(arr[j]-arr[i])*(f-i)};
 const se=(x,pe=PE)=>Math.sign(x)*Math.pow(Math.abs(x),2/pe),sm=(e0,e1,x)=>{const t=clamp((x-e0)/(e1-e0),0,1);return t*t*(3-2*t)};
 const pk=(u,v)=>D0*Math.pow(Math.max(0,1-(u/.8)**2),1.3)*Math.pow(Math.max(0,1-((v-VP)/.35)**2),1.3);   // ポケットのくぼみ
 const uvOf=(k,v,b,n)=>{const[t,bt,x0,kk]=D.uv[k],y=t+v*(bt-t),x=k==='F'?x0+b/kk:k==='B'?x0-b/kk:k==='T'?x0-n/kk:x0+n/kk;return[x/D.W,1-y/D.H]};
 const pos=[],UV={F:[],B:[],T:[],P:[]},idx=[],MW=[];
 const MST=[],MCT=[],put=(v,b,n,ct,st)=>{MST.push(st);MCT.push(Math.abs(ct));const p=H.clone().addScaledVector(U,u0+HM/2-v*HM).addScaledVector(Bv,b).addScaledVector(N,n);pos.push(p.x,p.y,p.z);for(const k of'FBTP')UV[k].push(...uvOf(k,v,b,n));
  const sd=sm(.8,.97,Math.abs(ct)),fb=1-sd;MW.push(st>0?fb:0,st<=0?fb:0,ct>0?sd:0,ct<=0?sd:0)};
 // 厚みは親指側と小指側の写真で違う：断面の横の位置で2つの輪郭の間をつなぐ
 const sec=(v,w=.5)=>{const bT=at(D.bT,v),bP=at(D.bP,v),nF=at(D.nFP,v)+(at(D.nFT,v)-at(D.nFP,v))*w,nB=at(D.nBP,v)+(at(D.nBT,v)-at(D.nBP,v))*w;return{bc:(bT+bP)/2,nc:(nF+nB)/2,hb:Math.max(.003,(bT-bP)/2),hn:Math.max(.003,(nF-nB)/2)}};
 for(let r=0;r<=NR;r++){const v=.004+.992*r/NR;
  for(let c=0;c<=NT;c++){const th=c/NT*Math.PI*2,ct=Math.cos(th),st=Math.sin(th),c0=sec(v,(se(ct,2.6)+1)/2),b=c0.bc+c0.hb*se(ct,2.6);let n=c0.nc+c0.hn*se(st,st>0?3.2:2.4);
   if(st>0)n-=pk((b-c0.bc)/c0.hb,v)*sm(0,.55,st);put(v,b,n,ct,st)}}
 for(let r=0;r<NR;r++)for(let c=0;c<NT;c++){const i=r*(NT+1)+c,j=i+NT+1;idx.push(i,i+1,j,i+1,j+1,j)}
 for(const[r,v]of[[0,.004],[NR,.996]]){const c0=sec(v),ci=pos.length/3;put(v,c0.bc,c0.nc,0,1);for(let c=0;c<NT;c++){const i=r*(NT+1)+c;r?idx.push(ci,i,i+1):idx.push(ci,i+1,i)}}   // 上と下をふさぐ
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));for(const k of'FBTP')geo.setAttribute('uv'+k,new THREE.Float32BufferAttribute(UV[k],2));
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(UV.F,2));geo.setIndex(idx);geo.computeVertexNormals();
 {const nr=geo.attributes.normal,i=Math.round(NR/2)*(NT+1)+Math.round(NT*3/4),q=new V3(nr.getX(i),nr.getY(i),nr.getZ(i));if(q.dot(N)>0){idx.reverse();geo.setIndex(idx);geo.computeVertexNormals()}}   // 法線を外向きに（θ=270°が手の甲側）
 // 写真の混ぜ方：面の向きで決める（前を向けば手のひら、横を向けば横の写真）。ポケットの内側（断面の前の半分の奥）は手のひらの写真だけ
 {const nr=geo.attributes.normal,q=new V3();for(let i=0;i<nr.count;i++){q.set(nr.getX(i),nr.getY(i),nr.getZ(i));const f=q.dot(N),b=q.dot(Bv),p=4;
   let w=[Math.pow(Math.max(0,f),p),Math.pow(Math.max(0,-f),p),Math.pow(Math.max(0,b),p),Math.pow(Math.max(0,-b),p)];const st=MST[i],ca=MCT[i];
   if(st>.35&&ca<.8){const k=sm(.35,.6,st)*(1-sm(.6,.8,ca));w=[w[0]+(1-w[0])*k,w[1]*(1-k),w[2]*(1-k),w[3]*(1-k)]}
   const sw=w[0]+w[1]+w[2]+w[3]||1;for(let j=0;j<4;j++)MW[i*4+j]=w[j]/sw}}
 geo.setAttribute('mw',new THREE.Float32BufferAttribute(MW,4));
 const T=gloveTex(gi),mat=new THREE.MeshStandardMaterial({color:0xffffff,map:T.map,roughness:gi===1?.5:.6,metalness:0,side:THREE.DoubleSide});
 mat.onBeforeCompile=sh=>{sh.uniforms.mskT={value:T.msk};const dv='varying vec2 vF;\nvarying vec2 vB;\nvarying vec2 vT;\nvarying vec2 vP;\nvarying vec4 vW;\n';
  sh.vertexShader='attribute vec2 uvF;\nattribute vec2 uvB;\nattribute vec2 uvT;\nattribute vec2 uvP;\nattribute vec4 mw;\n'+dv+sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vF=uvF;vB=uvB;vT=uvT;vP=uvP;vW=mw;');
  sh.fragmentShader='uniform sampler2D mskT;\n'+dv+sh.fragmentShader.replace('#include <map_fragment>',
   '{float wa=vW.x+vW.y;if(wa>.3){float a=(texture2D(mskT,vF).r*vW.x+texture2D(mskT,vB).r*vW.y)/wa;if(a<.5)discard;}}\n#ifdef USE_MAP\n vec4 texelColor=(mapTexelToLinear(texture2D(map,vF))*vW.x+mapTexelToLinear(texture2D(map,vB))*vW.y+mapTexelToLinear(texture2D(map,vT))*vW.z+mapTexelToLinear(texture2D(map,vP))*vW.w)/max(1e-3,vW.x+vW.y+vW.z+vW.w);\n diffuseColor*=texelColor;\n#endif')};
 mat.customProgramCacheKey=()=>'glove'+gi;
 const me=new THREE.Mesh(geo,mat);me.castShadow=true;me.receiveShadow=true;me.frustumCulled=false;return me}
