/* =====================================================================
   試合：打撃フォーム工房の打者・投球・打球の計算に、投手（グローブ付き）・捕手・走者をつないで、攻守交代のある試合にする。
   表＝コンピュータの攻撃（あなたは投手：球種とコースを選んで投げる）、裏＝あなたの攻撃（打者：カーソルを合わせて打つ）。
   守備の選手はまだいないので、アウトかヒットかは打球の飛び方（落下点・滞空時間・ゴロの速さと向き）で決める。
   ===================================================================== */
ST.glv=ST.glv||0;
S.children.forEach(o=>{if(o.isMesh&&Math.abs(o.rotation.x+Math.PI/2)<1e-6){const d=Math.round((GY-o.position.y)*1000);if(d>=1&&d<=4)o.position.y=GY-[.001,.006,.012,.02][d-1]}});cam.near=.3;cam.updateProjectionMatrix();
for(const o of[pLine,hLine,hDots,land])o.visible=false;
const gauss=()=>{let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
const iL=kIdx(LAUNCH),iC=kIdx(IMPACT),tLa=K[iL].t,tIm=K[iC].t,iToe=kIdx('つま先着地');
const GAME={inn:1,top:true,score:[0,0],balls:0,strikes:0,outs:0,bases:[null,null,null],nInn:3,over:false,bat:[0,0]};
let CS=null,FE=null;   // 育成モードからの指示で動いている間の状態（src/career_link.js）
let TS=1,gt=0,glast=performance.now(),GREADY=false,MODE='load',PIT=null,PLAY=null,CAT=null,RIGS=[],selPT=0,selC=[2,2],uLa=.25,msgT=0;
const curAim=new V3(0,(ZT+ZB)/2,PF),userBats=()=>GAME.top===!!GAME.uFirst,bt=()=>userBats()?1:0,home=()=>GAME.uFirst?0:1,away=()=>1-home();
const halfTxt=()=>userBats()?'あなたの攻撃':'相手の攻撃（あなたが投げる）';
/* 打撃のやさしさ：slow＝投球中の時間の進み（体感速度）、trail＝球の残像、mk＝球の来る所の印が浮かび始める所（飛ぶ時間の割合）、
   ar/ap＝カーソルの輪の大きさと、輪の中の球へ狙いを寄せる割合、te/tm＝振り出しのタイミングのずれを減らす割合と最大 */
// hint：投げた瞬間に薄く出る、だいたいの来る所（act＝実際に通る所の近く／0＝投手が狙った所。e＝さらに散らす量 m、sz＝大きさ m、op＝濃さ）
const ASSIST={easy:{n:'やさしい',slow:.7,trail:1,hint:{act:1,e:.02,sz:.3,op:.62},ar:.2,ap:.8,te:.88,tm:.12},norm:{n:'ふつう',slow:.8,trail:1,hint:{act:0,e:.03,sz:.38,op:.5},ar:.16,ap:.7,te:.8,tm:.09},real:{n:'リアル',slow:1,trail:0,hint:null,ar:.11,ap:.55,te:.65,tm:.06}};
let AK='norm';try{const v=JSON.parse(localStorage.getItem('game_set')||'{}');if(ASSIST[v.ak])AK=v.ak;if([1,3,6,9].includes(v.nInn))GAME.nInn=v.nInn;GAME.uFirst=v.uFirst?1:0}catch(e){}
const AS=()=>CS&&CS.mode==='bat'?csAS():ASSIST[AK],saveSet=()=>{try{localStorage.setItem('game_set',JSON.stringify({ak:AK,nInn:GAME.nInn,uFirst:GAME.uFirst?1:0}))}catch(e){}};

/* ---------- 画面の部品 ---------- */
const G$=document.createElement('div');G$.id='g';document.body.appendChild(G$);
G$.innerHTML=`<div id="sb"><div class="inn" id="sbInn">1回表</div><div class="sc" id="scG"></div>
 <div class="cnt"><span>B</span><span id="cB"></span><span>S</span><span id="cS"></span><span>O</span><span id="cO"></span></div><svg id="dia" viewBox="0 0 44 44"></svg></div>
 <button id="menuB" class="pe" aria-label="メニュー">≡</button><div id="msgB"></div><div id="who"></div>
 <div id="ctlBat"><div id="hintB">画面をなぞって黄色の輪を動かし、投げた瞬間に薄く出る所を目安に「打つ」。やさしさ・先攻後攻は ≡ から</div><button class="bigbtn pe" id="swingB">打つ</button></div>
 <div id="ctlPit"><div id="pts" class="pe"></div><div id="gridL">コース（投手から見て）</div><div id="gridW"><div id="grid" class="pe"></div><i id="gdot"></i></div><i id="relR"></i><b id="relT"></b><b id="spdL"></b><button class="pe" id="fullB">全力</button><button class="bigbtn pe" id="throwB">投げる</button></div>
 <div id="ovl"><div class="card" id="card"></div></div><div id="gload">選手を準備中…</div>`;
const g$=id=>document.getElementById(id);
const PSEL=[0,1,3,4,5,6];   // 投げられる球種
g$('pts').innerHTML=PSEL.map(i=>`<button data-i="${i}">${PITCH[i].n}</button>`).join('');
g$('grid').innerHTML=[0,1,2,3,4].map(r=>[4,3,2,1,0].map(c=>`<button data-c="${c}" data-r="${r}" class="${c>0&&c<4&&r>0&&r<4?'z':''}" aria-label="コース"></button>`).join('')).join('');
function syncPit(){[...g$('pts').children].forEach(b=>b.classList.toggle('sel',+b.dataset.i===selPT));[...g$('grid').children].forEach(b=>b.classList.toggle('sel',+b.dataset.c===selC[0]&&+b.dataset.r===selC[1]))}
g$('pts').onclick=e=>{const b=e.target.closest('[data-i]');if(b){selPT=+b.dataset.i;syncPit()}};
g$('grid').onclick=e=>{const b=e.target.closest('[data-c]');if(b){selC=[+b.dataset.c,+b.dataset.r];syncPit()}};
g$('fullB').addEventListener('pointerdown',e=>{e.preventDefault();if(userBats()||MODE!=='ready'||CS&&CS.dr)return;FULL=!FULL;if(FULL)fullHint();hud()});   // 全力投球：1球ごとに選ぶ
g$('throwB').addEventListener('pointerdown',e=>{e.preventDefault();if(userBats())return;const lat=e.pointerType==='touch'?REL.lat:0;if(CS&&CS.dr){drPress(gtAt(e.timeStamp)-lat);return}if(MODE==='ready')startPitch();else relTap(lat,e.timeStamp)});   // 1回目で投げ始め、2回目でリリース
g$('swingB').addEventListener('pointerdown',e=>{e.preventDefault();if(userBats())userSwing()});
g$('menuB').onclick=()=>showMenu(true);
syncPit();
window.__glog=[];function say(t,sub,dur){window.__glog.push(gt.toFixed(1)+' '+GAME.inn+(GAME.top?'表':'裏')+' '+t+(sub?'（'+sub+'）':'')+' B'+GAME.balls+'S'+GAME.strikes+'O'+GAME.outs+' '+GAME.score.join('-'));const m=g$('msgB');m.innerHTML=t+(sub?`<small>${sub}</small>`:'');m.classList.add('on');msgT=gt+(dur||1.6)}
function hud(){if(window.__parkOK)sbDraw();g$('sbInn').textContent=GAME.inn+'回'+(GAME.top?'表':'裏');const nm=['相手','あなた'],od=[away(),home()];g$('scG').innerHTML=od.map(i=>`<span>${nm[i]}</span><b>${GAME.score[i]}</b>`).join('');
 const d=(n,m,c)=>Array.from({length:m},(_,i)=>`<span class="dot ${c}${i<n?' on':''}"></span>`).join('');
 g$('cB').innerHTML=d(GAME.balls,3,'b');g$('cS').innerHTML=d(GAME.strikes,2,'s');g$('cO').innerHTML=d(GAME.outs,2,'o');
 const bp=[[36,22],[22,8],[8,22]];g$('dia').innerHTML=bp.map(([x,y],i)=>`<rect x="${x-6}" y="${y-6}" width="12" height="12" transform="rotate(45 ${x} ${y})" fill="${GAME.bases[i]?'#facc15':'none'}" stroke="#cbd5e1" stroke-width="1.6"/>`).join('');
 if(CS)g$('who').innerHTML=csEsc(csWho())+csOpp();else g$('who').textContent=userBats()?`あなたの攻撃　${GAME.bat[1]%9+1}番打者`:`相手の攻撃　${GAME.bat[0]%9+1}番打者（あなたは投手）`;
 g$('ctlBat').classList.toggle('on',GREADY&&userBats()&&!GAME.over&&MODE!=='play');g$('ctlPit').classList.toggle('on',GREADY&&!userBats()&&!GAME.over&&MODE!=='play');
 g$('throwB').disabled=!canThrow();g$('swingB').disabled=!(MODE==='pitch'&&PIT&&PIT.tap==null)}
function hudLite(){const fb=g$('fullB'),fd=MODE!=='ready';if(fb.disabled!==fd)fb.disabled=fd;if(fb.classList.contains('on')!==FULL)fb.classList.toggle('on',FULL);
 const a=!canThrow(),b=!(MODE==='pitch'&&PIT&&PIT.tap==null);if(g$('throwB').disabled!==a)g$('throwB').disabled=a;if(g$('swingB').disabled!==b)g$('swingB').disabled=b}
function showMenu(on){const c=g$('card');if(on&&CS){csMenu(c);return}
 if(on){c.innerHTML=`<h2>${GAME.over?'試合終了':'超リアル野球'}</h2>${GAME.over?`<p>相手 ${GAME.score[0]} − ${GAME.score[1]} あなた　${GAME.score[1]>GAME.score[0]?'あなたの勝ち！':GAME.score[1]<GAME.score[0]?'あなたの負け':'引き分け'}</p>`:`<p>${GAME.uFirst?'表はあなたの攻撃（打つ）、裏は相手の攻撃（あなたが投げる）':'表は相手の攻撃（あなたが投げる）、裏はあなたの攻撃（打つ）'}</p>`}
  <p style="font-size:12px;opacity:.85;margin:2px 0 0">投げるときは「投げる」のあと、白い輪がボタンに重なる瞬間にもう一度押す（合うほど球威が上がる）</p><p style="margin:4px 0 0">あなたは</p><div class="row" id="ufSel"><button data-f="1" class="${GAME.uFirst?'sel':''}">先攻（先に打つ）</button><button data-f="0" class="${GAME.uFirst?'':'sel'}">後攻（先に守る）</button></div>
  <p style="margin:4px 0 0">打撃のやさしさ</p><div class="row" id="asSel">${Object.entries(ASSIST).map(([k,v])=>`<button data-a="${k}" class="${k===AK?'sel':''}">${v.n}</button>`).join('')}</div>
  <p style="margin:4px 0 0">イニング</p><div class="row" id="innSel">${[1,3,6,9].map(n=>`<button data-n="${n}" class="${n===GAME.nInn?'sel':''}">${n}回</button>`).join('')}</div>
  <div class="row"><button class="go" id="goB">${GAME.over||MODE==='title'?'試合開始':'はじめから'}</button>${MODE!=='title'&&!GAME.over?'<button id="backB">続ける</button>':''}</div>`;
  g$('innSel').onclick=e=>{const b=e.target.closest('[data-n]');if(b){GAME.nInn=+b.dataset.n;saveSet();[...g$('innSel').children].forEach(x=>x.classList.toggle('sel',x===b))}};
  g$('ufSel').onclick=e=>{const b=e.target.closest('[data-f]');if(b){GAME.uFirst=+b.dataset.f;saveSet();showMenu(true)}};
  g$('asSel').onclick=e=>{const b=e.target.closest('[data-a]');if(b){AK=b.dataset.a;saveSet();[...g$('asSel').children].forEach(x=>x.classList.toggle('sel',x===b))}};
  g$('goB').onclick=()=>{showMenu(false);newGame()};if(g$('backB'))g$('backB').onclick=()=>showMenu(false)}
 g$('ovl').classList.toggle('on',on)}

/* ---------- 3Dの目印：ストライクゾーンの枠、打者のカーソル、投手の狙い ---------- */
const zoneL=(()=>{const g=new THREE.BufferGeometry().setFromPoints([new V3(-ZX,ZB,PF),new V3(ZX,ZB,PF),new V3(ZX,ZT,PF),new V3(-ZX,ZT,PF),new V3(-ZX,ZB,PF)]);
 const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.55,depthTest:false}));l.renderOrder=5;S.add(l);return l})();
const mkRing=(r0,r1,col,op)=>{const m=new THREE.Mesh(new THREE.RingGeometry(r0,r1,48),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,side:THREE.DoubleSide,depthTest:false}));m.renderOrder=6;S.add(m);return m};
const curR=mkRing(.085,.1,0xffd23f,.95),curDot=mkRing(0,.012,0xffd23f,.95),tgtR=mkRing(.06,.075,0x7fd0ff,.9),passR=mkRing(0,.03,0xff6b8b,.9);
const hintS=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,.95)');r.addColorStop(.45,'rgba(255,255,255,.6)');r.addColorStop(.8,'rgba(255,255,255,.22)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);
 const m=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false,depthWrite:false,opacity:0}));m.renderOrder=7;m.visible=false;S.add(m);return m})();
const TRAIL=Array.from({length:10},(_,i)=>{const m=halo.clone();m.material=halo.material.clone();m.material.opacity=.42*(1-i/10);m.visible=false;S.add(m);return m});
// 投球中のスロー（体感速度）：リリースの少し前から、捕手に届く／当たるまで
function slowF(){const s=AS().slow;if(s>=1||!PIT||!userBats())return 1;const u=gt-PIT.tR;let w=sstepG((u+.5)/.35);
 w*=PIT.contact!=null?1-sstepG((gt-PIT.contact)/.3):1-sstepG((u-PIT.tA-.05)/.3);return 1-w*(1-s)}
function updAids(){const A=AS(),on=!!(PIT&&PIT.contact==null&&!PIT.done&&MODE==='pitch'),u=PIT?gt-PIT.tR:0;
 TRAIL.forEach((m,i)=>{const uu=u-(i+1)*.012;m.visible=!!(on&&A.trail&&uu>0&&u<=PIT.tA);if(m.visible){m.position.copy(atT(PIT.P.sim.pts,DT,uu));const hs=cam.position.distanceTo(m.position)*.0135*(1-i*.045);m.scale.set(hs,hs,1)}});
 const H=A.hint,a=on&&userBats()&&H&&PIT.hint?sstepG(u/.07)*(1-sstepG((u-PIT.tPl)/.12)):0;hintS.visible=a>.01;   // 投げた瞬間に浮かび、球が本塁を通ったら消える
 if(hintS.visible){hintS.material.opacity=H.op*a;hintS.position.copy(PIT.hint);hintS.scale.set(H.sz,H.sz,1)}
 curR.scale.setScalar(A.ar/.1)}
let dragP=null;
cv.addEventListener('pointerdown',e=>{if(userBats())dragP={x:e.clientX,y:e.clientY}});
addEventListener('pointermove',e=>{if(!dragP||!userBats())return;const d=cam.position.distanceTo(new V3(0,(ZT+ZB)/2,PF)),wpp=2*d*Math.tan(cam.fov*D2R/2)/cv.clientHeight*1.15;
 curAim.x=clamp(curAim.x-(e.clientX-dragP.x)*wpp,-.6,.6);curAim.y=clamp(curAim.y-(e.clientY-dragP.y)*wpp,GY+.25,GY+1.45);dragP={x:e.clientX,y:e.clientY}});
addEventListener('pointerup',()=>{dragP=null});addEventListener('pointercancel',()=>{dragP=null});

/* ---------- 読み込み：打者のあと、投手・捕手・走者（4人）を順に作る。顔や体の凹凸の絵は打者のものを使い回す ---------- */
let SHARED=null;
function shareTex(root){const keys=['normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap'];
 if(!SHARED){SHARED={};root.traverse(o=>{if(o.isSkinnedMesh)for(const k of keys)if(o.material[k])SHARED[k]=o.material[k]});return}
 root.traverse(o=>{if(o.isSkinnedMesh)for(const k of keys)if(SHARED[k]&&o.material[k]&&o.material[k]!==SHARED[k]){o.material[k].dispose();o.material[k]=SHARED[k]}})}
function gameOnBatter(){shareTex(model);loadPitcher();const steps=[];
 steps.push(next=>{CAT=makeCatcher({onReady:a=>{shareTex(a.model);next()}})});
 for(let i=0;i<4;i++)steps.push(next=>{const r=makeRig({onReady:a=>{shareTex(a.model);a.show(false);next()}});RIGS.push({rig:r,busy:false})});
 for(const i of[1,2,3,4,5,6,7])steps.push(next=>{const r=makeRig({fielder:i===1?1:2,onReady:a=>{shareTex(a.model);a.model.traverse(o=>{if(o.isMesh)o.castShadow=false});a.show(false);next()}});const F={rig:r,acts:[],A:null,f:FIELD[i]};FLD.push(F);if(i===1)FB=F});   // 野手7人（影は本塁のまわりだけなので落とさない）
 let k=0;const go=()=>{if(k<steps.length){g$('gload').textContent=`選手を準備中… ${k+1}/${steps.length+1}`;try{if(CSMODE)csPost({type:'cs-load',i:k+1,n:steps.length+1})}catch(e){}const f=steps[k++];setTimeout(()=>f(go),30)}else waitP()};
 const waitP=()=>{if(!PREADY){setTimeout(waitP,100);return}onAllReady()};go()}
function onAllReady(){
 // 打者にもヘルメット（走者と同じ形を、同じ頭の骨の位置に）
 try{const h=RIGS[0].rig.HELM;if(h){const c=h.clone(true);c.matrixAutoUpdate=false;c.matrix.copy(h.matrix);B.Head.add(c)}}catch(e){console.warn(e)}
 const F=aimFrom(0,0,(ZT+ZB)/2,pitchP0());uLa=tAtZ(F.sim.pts,DT,BZ+XC0)-(tIm-tLa)-.03;   // ストレートのつもりで、振り出す構えになる時刻
 MD=K.map(()=>({}));try{gCompute({pitch:F,aim:new V3(0,(ZT+ZB)/2,PF),tRel:tLa-uLa})}catch(e){console.warn(e)}
 g$('gload').remove();GREADY=true;MODE='title';applySetP();if(CSMODE)csReady();else showMenu(true);hud()}

/* ---------- 投球 ---------- */
function pitchP0(){applyPoseP(sampleP(PREL));PMODEL.updateMatrixWorld(true);return palmBallP(new V3())}
function aimFrom(i,tx,ty,p0,sc){const s=PITCH[i].kmh/3.6*(sc||1),sp=spinOf(i);let t0=(p0.z-PF)/s;
 const v0=new V3((tx-p0.x)/t0,(ty-p0.y)/t0+4.9*t0,-s).normalize().multiplyScalar(s);let r;
 for(let k=0;k<7;k++){r=simPitch(p0,v0,sp);const tp=tAtZ(r.pts,DT,PF),e=atT(r.pts,DT,tp),ex=tx-e.x,ey=ty-e.y;if(Math.abs(ex)+Math.abs(ey)<.002)break;v0.x+=ex/tp;v0.y+=ey/tp;v0.normalize().multiplyScalar(s)}
 return{p0,v0,sp,sim:r}}
function isStrike(pts){for(const q of pts){if(q.z>PF||q.z<HB.z)continue;if(Math.abs(q.x)<=ZX+RB&&q.y>=ZB-RB&&q.y<=ZT+RB)return true}return false}
let FORCEP=null,FORCEH=null,FTHROW=null,FFLY=null;
function cpuPitch(){if(FORCEP){const f=FORCEP;FORCEP=null;return{pt:f[0],tx:COLX[f[1]],ty:ROWY[f[2]]}}const w=[.44,.08,.17,.11,.11,.09],r=Math.random();let a=0,i=0;for(;i<w.length;i++){a+=w[i];if(r<a)break}
 const pt=PSEL[Math.min(i,PSEL.length-1)],inZ=Math.random()<(GAME.balls>=3?.8:.55);
 let c,rr;if(inZ){c=1+Math.floor(Math.random()*3);rr=1+Math.floor(Math.random()*3)}else{do{c=Math.floor(Math.random()*5);rr=Math.floor(Math.random()*5)}while(c>0&&c<4&&rr>0&&rr<4||(c%4===0&&rr%4===0))}
 if(pt===5&&rr<3)rr=3+Math.floor(Math.random()*2);   // フォークは低めへ
 return{pt,tx:COLX[c],ty:ROWY[rr]}}
function applySetP(){applyPoseP(sampleP(0))}
/* 制球：狙った所（tx,ty）から、実際に行く所を決める。ctl 0〜100（高いほど狙いどおり）、fa 疲れ 0〜1。
   ふつうのずれは、ボール何個分か（直径 約7.3cm。ctl 100 で半個、50 で1個半、20 で2個強）。
   たまに失投が出る（ctl 100 で1%、50 で9%、20 で14%）：甘く入る（真ん中へ）／すっぽ抜け（高く、利き腕側へ）／引っかけ（低く、反対側へ） */
const ctlSig=(ctl,fa)=>(.19-.155*clamp(ctl,0,100)/100)*(1+.8*(fa||0));
function ctlAim(tx,ty,ctl,fa,q,full){q=q||0;const sg=ctlSig(ctl,fa)*(1-.25*q)*(full?FULLC.sg:1),pm=clamp((.17-.16*clamp(ctl,0,100)/100)*(1+1.2*(fa||0))*(1-.5*q)*(full?FULLC.pm:1),.004,.45),mid=(ZT+ZB)/2;   // q：リリースの出来（合うほどずれと失投が減る）。full：全力投球（ずれと失投が増える）
 if(Math.random()<pm){const q=Math.random(),a=ST.ph;
  if(q<.45)return{x:tx*.25+gauss()*.05,y:mid+(ty-mid)*.25+gauss()*.05,miss:'甘く入った'};
  if(q<.78)return{x:tx+a*(.15+Math.random()*.22),y:ty+.28+Math.random()*.32,miss:'すっぽ抜け'};
  return{x:tx-a*(.12+Math.random()*.2),y:ty-.26-Math.random()*.28,miss:'引っかけた'}}
 return{x:tx+gauss()*sg,y:ty+gauss()*sg*1.1,miss:null}}
const userCtl=()=>CS?CS.ctl:62,userFa=()=>CS&&CS.mode==='pit'?csFat():0;
/* リリース：1回目の「投げる」で投げ始め、2回目を、白い輪がボタンに重なる瞬間（腕を振り出す瞬間。球が手を離れる REL.d 秒前）に合わせて押す。
   合うほど球威が上がる：球速 +2%、ずれと失投が減り、打者は振り遅れて、当たっても飛ばない。早すぎ・遅すぎ・押さない（棒球）は逆に落ちる。疲れると合わせにくい */
const REL={d:.16,late:.15,span:.95,lat:.04};   // d：合わせる瞬間は、球が手を離れる何秒前か／late：それより遅い押しを受けつける幅／span：輪が縮む時間／lat：画面にさわってから届くまでの遅れの見こみ（指でさわったときだけ引く）
const relQ=(e,w)=>{const a=Math.abs(e)/(w||1);return a<=.03?1:a<=.07?1-(a-.03)/.04*.6:a<=.12?.4-(a-.07)/.05*.6:-.6};   // ずれ e 秒（＋は遅い）→ 完璧 1／ナイス 1〜.4／ふつう .4〜−.2／合わない −.6
function relOpen(){return!!(MODE==='pitch'&&PIT&&PIT.rel&&PIT.rel.q==null)}
function canThrow(){return CS&&CS.dr?!!(CS.dr.press||CS.dr.tap&&CS.dr.tap.q==null):MODE==='ready'||relOpen()}
// 球威：リリースの出来 q と、球速が相手の打者にとってどれだけ速いか（adv。打者の強さ lv が慣れている速さより 10km/h 速いと 1。ex＝全力投球・最高球速の上乗せ）で決まる。ce 打者の狙いとタイミングのずれの倍率、pf 打球の速さの倍率、late 振り遅れ（秒）
function stuffOf(q,kmh,lv,ex){const adv=clamp((kmh-(HV0+lv*.45))/10+(ex||0),-2,3);return{q,adv,ce:(adv>0?1+.14*adv:1+.08*adv)*(q>0?1+.2*q:1+.3*q),pf:(1-.03*adv)*(1-.04*q),late:Math.max(0,adv)*.003+Math.max(0,q)*.002}}
/* 球速：能力の球速は「最高球速」。1球ごとの球速は、そこから何 km/h か落ちる（完璧なリリースで 2〜5、ナイスで 3〜7、ふつうで 5〜9、合わないと 8〜13。疲れは別に上限を下げる）。
   最高球速が出るのは、リリースが完璧で、体調・スタミナ・調子がそろったときに 10球に1回ほど（ナイスならその 0.35倍、ふつうなら 0.1倍。体調 body・調子 form は場面の cnd、スタミナは残り7割から下がり3割で0）。
   全力投球（FULL。1球ごとに選び、投げたら戻る）：最高球速が 30% ほどになり、ほかの球も 1.6km/h 速く、球威が上がる。かわりに制球のずれが FULLC.sg 倍、失投が FULLC.pm 倍 */
let FULL=false;const HV0=107,FULLC={sg:1.35,pm:1.6},CND0={body:1,form:1};
// 最高球速の出やすさ（体調×調子×スタミナ。全部よければ 1）と、最高球速（km/h）
function maxEase(){const cd=CS&&CS.cnd||CND0,s=CS&&CS.mode==='pit'?(CS.pleft-CS.np)/Math.max(1,CS.pmax):1;return cd.body*cd.form*clamp((s-.3)/.4,0,1)}
const maxKmh=()=>CS&&CS.mode==='pit'?PITCH0[0].kmh*CS.f:PITCH[0].kmh,maxMark=()=>{const m=maxEase();return m>=.9?'◎':m>=.5?'○':m>=.2?'△':'×'};
function pitchRoll(q,full,fa){const cd=CS&&CS.cnd||CND0,rel=q>=1?1:q>=.4?.35:q>-.2?.1:0,Vnow=PITCH[0].kmh,Vmax=maxKmh();
 const max=Math.random()<(full?.3:.1)*rel*maxEase();let d=0;
 if(!max){const b=q>=1?[2,5]:q>=.4?[3,7]:q>-.2?[5,9]:[8,13];d=Math.max(full?.6:1.2,b[0]+Math.random()*(b[1]-b[0])-(full?1.6:0)+(1-cd.body)*3+(1-Math.min(1,cd.form))*1.5)}
 const kmh=max?Vmax:Vnow-d;return{max,full,kmh,sc:kmh/Vnow,st:stuffOf(q,kmh,CS?CS.lv:60,(full?.4:0)+(max?.3:0))}}
function fullHint(){let n=0;try{n=+localStorage.getItem('full_n')||0;localStorage.setItem('full_n',n+1)}catch(e){}if(n<3)say('全力投球','球が速くなり、最高球速が出やすい。そのかわり制球が落ちる',2.6)}
function startPitch(){if(!GREADY||GAME.over)return;
 const user=!userBats();if(user&&CS&&CS.mode==='pit')csPitch();   // 育成モード：球数と疲れ
 const ch=user?{pt:selPT,tx:COLX[selC[0]],ty:ROWY[selC[1]]}:cpuPitch(),t0=gt+.35;
 PIT={t0,tR:t0+PREL,pt:ch.pt,tap:null,HIT:null,contact:null,done:false,user,tx:ch.tx,ty:ch.ty,full:user&&FULL};FULL=false;
 if(user){PIT.rel={T:PIT.tR-REL.d,t1:gtNow(),q:null,e:null};planPitch({x:ch.tx,y:ch.ty,miss:null},1,null)}   // 2回目を押すまでは、狙いどおりの球で仮に組んでおく
 else planPitch(ctlAim(ch.tx,ch.ty,CS?CS.octl:60,0),1,null);
 tgtR.position.set(ch.tx,ch.ty,PF);gridDot(null);spdShow(null);fbPitch();MODE='pitch';hud()}
// 球の道すじと、それで決まるもの（捕手の動き・打者の構え・コンピュータの打者の判断）を組む。A 実際に行く所、sp 球速の倍率、st 球威
function planPitch(A,sp,st){const user=PIT.user,p0=pitchP0(),P=aimFrom(PIT.pt,A.x,A.y,p0,sp),pts=P.sim.pts,bp=!!(CS&&CS.bp);
 const zc=CAT.zc,tA=tAtZ(pts,DT,zc),pc=atT(pts,DT,tA),vc=pc.clone().sub(atT(pts,DT,tA-.005)).divideScalar(.005),plate=atT(pts,DT,tAtZ(pts,DT,PF));
 CAT.planCatch(pc,vc);
 Object.assign(PIT,{P,tA,pc,plate,strike:isStrike(pts),tPl:tAtZ(pts,DT,PF),miss:user?A.miss:null,st:st||null,cpu:null,ez:null});
 if(!user&&CS&&CS.op&&!CS.dr)PIT.ez={p:ezP(CS.con),hit:null};   // 自分の打席：この球の当てやすさ
 {const h=AS().hint;if(h){const b=h.act?plate:new V3(PIT.tx,PIT.ty,PF);PIT.hint=new V3(b.x+gauss()*h.e,b.y+gauss()*h.e,PF)}}   // だいたいの来る所
 if(bp)return;   // 投げ込み：打者は立たない
 // 打者：構えと踏み出しの計画（カーソル、またはコンピュータの狙い）
 const keepAim=user?cpuAim():curAim.clone();PIT.aim0=keepAim;
 MD=K.map(()=>({}));gCompute({pitch:P,aim:keepAim,tRel:tLa-uLa});PIT.MD0=MD.map(o=>JSON.parse(JSON.stringify(o)));
 if(user)cpuDecide()}
// 2回目の押し（e＝合わせる瞬間とのずれ。null は押さなかった）で、球を決め直す
const gtAt=ts=>{const n=performance.now();if(!(ts>0)||Math.abs(ts-n)>3000)ts=n;return gt+clamp((ts-glast)/1000,-.3,.1)*TS},gtNow=()=>gtAt(0);   // ts：さわった時刻（イベントの timeStamp。処理が遅れても、さわった瞬間で測る）
function relTap(lat,ts){const R=PIT&&PIT.rel,g=gtAt(ts);if(!R||R.q!=null||MODE!=='pitch'||g<R.t1+.16)return;relFix(g-(lat||0)-R.T)}
function relFix(e){const R=PIT.rel,fa=userFa(),q=e==null?-.6:relQ(e,1-.3*fa),X=pitchRoll(q,PIT.full,fa);R.e=e;R.q=q;R.tFix=gt;PIT.max=X.max;PIT.vf=X.kmh;
 planPitch(ctlAim(PIT.tx,PIT.ty,userCtl(),fa,q,PIT.full),X.sc,X.st);
 relLabel(e==null?'棒球':q>=1?'完璧！':q>=.4?'ナイス':q>-.2?(e<0?'少し早い':'少し遅い'):e<0?'早すぎ':'遅すぎ',q>=1?'#ffd34d':q>=.4?'#6ee7b7':q>-.2?'#fff':'#fca5a5')}
const relName=R=>!R||R.q==null?'':R.e==null?'棒球':R.q>=1?'完璧なリリース':R.q>=.4?'ナイスリリース':R.q>-.2?'':'リリースが合わなかった';
let relLabT=0;
function relLabel(tx,col,dur){const t=g$('relT');t.textContent=tx;t.style.color=col||'#fff';t.classList.add('on');relLabT=gt+(dur||1.2)}
// 輪：合わせる瞬間に向けて縮み、ボタンの縁に重なる。押したあとは色で出来を見せる。投球のリリース（PIT.rel）と、練習のタイミング押し（CS.dr.tap）で共用
function relFrame(){const r=g$('relR'),b=g$('throwB'),t=g$('relT'),R=PIT&&PIT.rel,D=CS&&CS.dr?CS.dr.tap:null,on=relOpen(),don=!!(D&&D.q==null),lab=on?'リリース':CS&&CS.dr?(don&&D.label||CS.dr.btn||'　'):'投げる';
 if(b.textContent!==lab)b.textContent=lab;if(b.classList.contains('rel')!==(on||don))b.classList.toggle('rel',on||don);
 const X=on?R:don?D:null,F=X?null:R&&R.q!=null?R:D&&D.q!=null?D:null;
 if(X){const u=(X.rem?X.rem():X.T-gt)/REL.span;r.style.opacity=u>1.2?'.4':'1';r.style.transform='scale('+(u>=0?1+Math.min(1.2,u)*1.2:1+Math.max(u,-.2)*1.1).toFixed(3)+')';r.style.borderColor=u<-.045?'#f87171':'#fff'}
 else if(F&&F.tFix!=null&&gt<F.tFix+.4){const k=(gt-F.tFix)/.4;r.style.opacity=(1-k).toFixed(2);r.style.transform='scale('+(1+k*(F.q>=.4?.55:.08)).toFixed(3)+')';r.style.borderColor=F.q>=1?'#ffd34d':F.q>=.4?'#34d399':F.q>-.2?'#fff':'#f87171'}
 else if(r.style.opacity!=='0')r.style.opacity='0';
 if(t.classList.contains('on')&&gt>relLabT)t.classList.remove('on')}
// スピードガン：自分が投げた球の速さを、次の球まで出しておく（最高球速は金色）
function spdShow(kmh,max){const e=g$('spdL');if(kmh==null){e.textContent='';return}e.innerHTML=(max?'<small>最高球速</small>':'')+kmh+'<small>km/h</small>';e.classList.toggle('max',!!max)}
// 球が実際に通った所を、コースの表に点で出す（p が無ければ消す）
function gridDot(p,cls){const d=g$('gdot');if(!p){d.style.display='none';return}
 const f=(v,a)=>{let i=0;while(i<3&&v>a[i+1])i++;return 19+i*32+(v-a[i])/(a[i+1]-a[i])*32},xs=COLX.slice().reverse(),ys=ROWY.slice().reverse();
 d.className=cls||'';d.style.left=clamp(f(p.x,xs),4,162)+'px';d.style.top=clamp(166-f(p.y,ys),4,162)+'px';d.style.display='block'}
/* コンピュータの打者：振るかどうか、狙い（球の通る所＋ずれ）、振り出す時刻（＋ずれ） */
/* ---------- 当てやすさ（ミート×球速）とパワー（育成モードの試合） ----------
   当てやすさ＝ねらいとタイミングが合ったスイングが、ボールに当たる確率。打者のミート（0〜100）と球速で決まる：
   130km/h でミートD（43.75）33％・S（93.75）90％、150km/h で D 4％・S 40％（この4点を通る式。EZ を変えれば全体が動く）。
   1球ごとに km/h に直して足し引きする（ezKmh）：コース（真ん中 −4 〜 いっぱい +3、ボール球は10cm外れるごとに +7）、変化球の出来、リリースの出来（±2）。
   当たらないと決まったスイングは、振り遅れ・泳ぐ・球の上下を振る、のどれかで空振りになる。
   パワー＝当たった打球の速さ（POWF）：高いほど、当たったときに遠くへ飛ぶ球が増える。 */
const EZ={d:43.75,s:93.75,a:-.675,b:2.839,c:2.536},easeOf=(con,kmh)=>1/(1+Math.exp(-(EZ.a+EZ.b*(con-EZ.d)/(EZ.s-EZ.d)-EZ.c*(kmh-130)/20)));
const RK=v=>'GFEDCBAS'[clamp(Math.floor(v/12.5),0,7)],POWF=p=>.76+.0019*clamp(p,0,100);
const csBat=()=>CS&&CS.mode==='pit'&&CS.ob?CS.ob[GAME.bat[0]%9]:null;   // いま打席のコンピュータの打者（育成モードの登板）
// この球の当てにくさを、ストレートの球速に直したもの（km/h）
function ezKmh(){const p=PIT.plate,d=Math.min(1,Math.max(Math.abs(p.x)/ZX,Math.abs(p.y-(ZT+ZB)/2)/((ZT-ZB)/2))),out=Math.hypot(Math.max(0,Math.abs(p.x)-ZX),Math.max(0,ZB-p.y,p.y-ZT)),u=PIT.user,pq=CS.pq||{};
 const vf=u&&PIT.vf?PIT.vf:PITCH[0].kmh,bq=PIT.pt>0?(u?1.5+((pq[PIT.pt]||.95)-.95)*22:CS.op.bq):(u?((pq[0]||1)-1)*20:0);
 return vf+(d-.55)*7+out*70+bq+(u&&PIT.st?PIT.st.q*2:0)}
const ezP=con=>clamp(easeOf(con,ezKmh()),.01,.98);
// コンピュータの打者の打球の速さの倍率
const cpuPf=()=>{const B=csBat();return(B?POWF(B.pow)*CS.cpf:POW[GAME.bat[0]%9]*(CS?CS.cpf:1)*(csRv()?1.07:1))*(PIT.st?PIT.st.pf:1)};
// 当てやすさの判定を入れたスイングの計算（PIT.ez＝{p 当てやすさ, hit 当たるかどうか}）。
// 当たらないと決まったら、球の上か下を振る。当たると決まった球も、当てにくい球ほど芯を外しやすい（コンピュータの打者は cpuDecide で、自分の打席はここで上下にずらす）。
// 自分の打席では、狙いとタイミングがもともと合っていなければ当たらない（そこは自分の腕）。コンピュータの打者は、ずれが大きすぎたら球の近くへ出し直す
function ezCompute(aim,tRel){const Z=PIT.ez,G=a=>gCompute({pitch:PIT.P,aim:a,tRel});if(!Z)return{H:G(aim),aim};
 if(Z.hit==null)Z.hit=Math.random()<Z.p;const cpu=!!PIT.user,by=()=>{const pts=PIT.P.sim.pts,xc=XC0+KX*(ZB0-ballChar(aim).z);return atT(pts,DT,tAtZ(pts,DT,BZ+xc)).y};
 if(Z.hit){if(cpu){let H=G(aim);if(!H){aim=aim.clone();aim.y=by()+clamp(aim.y-by(),-.012,.012);H=G(aim)}Z.phys=!!H;return{H,aim}}
  const a1=aim.clone();a1.y+=clamp(gauss()*(.01+.035*(1-Z.p)),-.045,.045);let H=G(a1);if(H){Z.phys=true;return{H,aim:a1}}
  H=G(aim);Z.phys=!!H;return{H,aim}}
 let H=G(aim);Z.phys=!!H;if(H){aim=aim.clone();aim.y=by()+(PIT.pt>=3?1:-1)*(.11+Math.random()*.04);H=G(aim);if(H)H=null}
 return{H,aim}}
function cpuAim(){return new V3(0,(ZT+ZB)/2,PF)}
function cpuDecide(){const p=PIT.plate,dx=Math.max(0,Math.abs(p.x)-ZX),dy=Math.max(0,ZB-p.y,p.y-ZT),out=Math.hypot(dx,dy),two=GAME.strikes>=2;
 const pS=(PIT.strike?(two?.85:.66):out<.12?(two?.45:.28):(two?.14:.05))*(CS&&CS.ct&&!two?CS.ct:1);if(Math.random()>pS){PIT.cpu=null;return}   // CS.ct：育成モードでは、追い込まれるまで少し球を見る
 const st=PIT.st||{ce:1,late:0},ce=(CS?CS.ce:1)*(csRv()?.8:1)*st.ce,brk=[3,4,5].includes(PIT.pt),slow=[4,6].includes(PIT.pt),se=(brk?.05:.03)*ce*(CS&&CS.pq&&CS.pq[PIT.pt]||1);   // CS.pq：育成モードでは球種ごとの出来（変化量とキレ）で打ちにくさが変わる
 const pts=PIT.P.sim.pts,xc=XC0+KX*(ZB0-ballChar(p).z),tH=tAtZ(pts,DT,BZ+xc),ballC=atT(pts,DT,tH),B=csBat();
 if(B){const E=ezP(B.con-(CS.cadj||0)),hit=Math.random()<E,w=1-E,off=PIT.pt>=3;   // 当たる球のずれは当たる範囲の中で、当てやすい球ほど芯に近い
  let ey=clamp(gauss()*(.012+.03*w),-.042,.042),et=clamp(.003+gauss()*(.005+.011*w),-.013,.019);
  if(!hit){if(Math.random()<(off?.4:.6))et=off?-(.046+Math.random()*.03):.056+Math.random()*.03;else ey=(off?1:-1)*(.105+Math.random()*.04)}   // 空振り：速い球は振り遅れか球の下、変化球は泳ぐか球の上
  PIT.ez={p:E,hit};PIT.cpu={aim:new V3(ballC.x+gauss()*.035,ballC.y+ey,PF),uTap:tH-(tIm-tLa)+et,e:[ey,et]};return}
 const aim=new V3(ballC.x+gauss()*se*1.8,ballC.y+gauss()*se*1.05,PF),uTap=tH-(tIm-tLa)+gauss()*(slow?.018:.011)*ce-(slow?.012:0)+st.late*(brk||slow?.4:1);   // 球威のある球には振り遅れる
 PIT.cpu={aim,uTap}}
/* 振る：今の打者のコマから続けて振り出し、狙いの点へバットの芯を出す。当たりはバットとボールの衝突の計算 */
// コンピュータの打者の力（打順ごと）：打球の速さに掛ける
const POW=[.86,.84,.9,.95,.92,.88,.86,.82,.8];
function powHit(H,pf){if(!H||pf>=1)return H;H.vo.multiplyScalar(pf);H.w2.multiplyScalar(pf);H.fl=flyBall(H.c,H.vo,H.w2);const hv=Math.hypot(H.vo.x,H.vo.z),L=H.fl.land.clone().sub(HB);H.ev=H.vo.length()*3.6;H.la=Math.atan2(H.vo.y,hv)/D2R;H.dist=Math.hypot(L.x,L.z);return H}
function swingNow(aim,uT){if(!PIT||PIT.tap!=null)return;const u=uT==null?gt-PIT.tR:uT;if(u>PIT.tA+.02)return;
 const Tb=batT(PIT.tR+u);PIT.tap=PIT.tR+u;PIT.TbTap=Tb;
 const X=ezCompute(aim,Tb-u),H=X.H;aim=X.aim;   // 当たるかどうかは、当てやすさで決まる（自分の打席は、振った時に決まる）
 for(let k=0;k<K.length;k++){if(k<iL)MD[k]=JSON.parse(JSON.stringify(PIT.MD0[k]));else if(k>=iToe){if(PIT.MD0[k].ll)MD[k].ll={...PIT.MD0[k].ll};else delete MD[k].ll}}   // 踏み出した足は動かさない
 PIT.HIT=H?powHit({...H},userBats()?(CS?CS.pf:1):cpuPf()):null;PIT.aim=aim.clone();
 if(FORCEH&&PIT.HIT){const[ev,la,sp]=FORCEH,Hh=PIT.HIT,v=ev/3.6,hv=v*Math.cos(la*D2R);Hh.vo.set(hv*Math.sin(sp*D2R),v*Math.sin(la*D2R),hv*Math.cos(sp*D2R));Hh.fl=flyBall(Hh.c,Hh.vo,Hh.w2);const L=Hh.fl.land.clone().sub(HB);Hh.ev=ev;Hh.la=la;Hh.dist=Math.hypot(L.x,L.z)}   // 確かめ用：打球を指定
 hud()}
function userSwing(){if(MODE!=='pitch'||!PIT||PIT.tap!=null)return;
 // ミートカーソル：輪の中を通る球には、狙いを少し球へ寄せる
 const A=AS(),p=PIT.plate,d=Math.hypot(p.x-curAim.x,p.y-curAim.y),a=curAim.clone();if(d<A.ar){a.x+=(p.x-a.x)*A.ap;a.y+=(p.y-a.y)*A.ap}
 const pts=PIT.P.sim.pts,xc=XC0+KX*(ZB0-ballChar(a).z),tH=tAtZ(pts,DT,BZ+xc);a.y+=atT(pts,DT,tH).y-p.y;   // 当てる深さでの高さに直す
 // タイミングの手助け：ちょうどよい振り出しの時刻とのずれを6割減らす（最大5/100秒まで寄せる）
 const u=gt-PIT.tR,uI=tH-(tIm-tLa),e=u-uI,uA=Math.abs(e)<.2?u-clamp(e*A.te,-A.tm,A.tm):u;
 swingNow(a,uA)}
/* 打者のコマの時刻：振る前は、ストレートのつもりの時刻で振り出す構えまで進んで待つ */
function batT(tq){if(!PIT)return 0;const g=tq==null?gt:tq;if(PIT.tap!=null)return PIT.TbTap+(g-PIT.tap);const u=g-PIT.tR;
 if(PIT.done&&PIT.relax!=null)return tLa*(1-sstepG((g-PIT.relax)/.6));
 return clamp(tLa+(u-uLa),0,tLa)}
const sstepG=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};

/* ---------- 打球の判定（守備の選手はいないので、仮想の野手の位置と速さで決める） ---------- */
const FIELD=[{n:'投手',th:0,r:18.4,inf:1},{n:'一塁手',th:-37,r:31,inf:1},{n:'二塁手',th:-13,r:44,inf:1},{n:'遊撃手',th:13,r:45,inf:1},{n:'三塁手',th:36,r:31,inf:1},
 {n:'左翼手',th:28,r:86},{n:'中堅手',th:0,r:95},{n:'右翼手',th:-28,r:86},{n:'捕手',th:180,r:1.5,inf:1}];
const fpos=f=>new V3(HB.x+Math.sin(f.th*D2R)*f.r,GY,HB.z+Math.cos(f.th*D2R)*f.r);
let RUN1=4.25;   // 打ってから一塁に着くまで
let FB=null,FSLIDE=null;
function judge(H){const fl=H.fl,L=fl.land,lx=L.x-HB.x,lz=L.z-HB.z,th=Math.atan2(lx,lz)/D2R,dist=Math.hypot(lx,lz),foul=a=>Math.abs(a)>45;
 if(fl.hr)return{k:'HR'};
 const ground=H.la<6||(fl.t<.75&&dist<38);
 if(!ground){
  // ライナー：内野手の近くを、手の届く高さで通るか
  for(const f of FIELD.filter(f=>f.inf&&f.r>10)){const p=fpos(f);for(let i=0;i<fl.pts.length;i+=4){const q=fl.pts[i],r=Math.hypot(q.x-HB.x,q.z-HB.z);if(r<f.r-1)continue;
    const t=i*fl.dt,lat=Math.hypot(q.x-p.x,q.z-p.z);if(q.y-GY<2.4&&lat<.6+5*Math.max(0,t-.3))return{k:'FO',f,tc:t,cp:q.clone(),how:'ライナー'};break}}
  let best=null;for(const f of FIELD){const p=fpos(f),d=Math.hypot(L.x-p.x,L.z-p.z),need=.5+d/(f.inf?5.8:6.8);if(need<=fl.t-.1&&(!best||need<best.need))best={f,need}}
  const inPark=dist<(Math.abs(th)<=45?fenceR(th*D2R):40);
  if(best&&inPark&&!(foul(th)&&dist>60))return{k:'FO',f:best.f,tc:fl.t,cp:L.clone(),how:foul(th)?'ファウルフライ':H.la>40?'ポップフライ':'フライ'};
  if(foul(th))return{k:'F'};
  if(fl.wall)return{k:'2B'};if(dist>92&&Math.abs(th)>10&&Math.abs(th)<36)return{k:'3B'};if(dist>60||Math.abs(th)>38&&dist>45)return{k:'2B'};return{k:'1B'}}
 const thg=Math.atan2(H.vo.x,H.vo.z)/D2R;if(foul(thg))return{k:'F'};
 const vg=Math.hypot(H.vo.x,H.vo.z)*.8;
 for(const f of FIELD.filter(f=>f.inf&&f.r>10)){const tb=tReach(H,f.r)||.12+f.r/vg,lat=f.r*Math.abs(Math.sin((thg-f.th)*D2R)),reach=.5+5*Math.max(0,tb-.45);
  if(lat<=reach){const tfd=Math.max(tb,.45+lat/5),tf=tfd+.35,fp=fpos(f),pk=hitPos(H,tfd),me=f.n==='一塁手',tOut=me?tfd+.3+pk.distanceTo(BASE1())/5.2:tf+fp.distanceTo(BASE1())/30+.35;
   return tOut<RUN1?{k:'GO',f,tf,tfd,tOut,fp,pk}:{k:'1B',inf:1,f,tf,tfd,tOut,fp,pk}}}
 if(Math.abs(thg)>40&&vg>28)return{k:'2B'};return{k:'1B'}}
const BASE1=()=>RIGS[0].rig.BASE[1];
const KNAME={'1B':'ヒット','2B':'ツーベース！','3B':'スリーベース！','HR':'ホームラン！'};

/* ---------- 走者 ---------- */
const baseP=b=>RIGS[0].rig.BASE[b%4];
const segH=(a,b)=>{const d=baseP(b).clone().sub(baseP(a)).setY(0);return Math.atan2(d.x,d.z)/D2R};
function freeRig(){const r=RIGS.find(x=>!x.busy);if(r)r.busy=true;return r}
// 塁 b に立つ（次の塁を向く。着いたときの向きのまま）
function standOn(R,b,h){R.base=b;R.run=null;R.thru=null;R.sl=null;R.K=null;R.A={p:baseP(b).clone(),h:h==null?segH(b-1,b):h};R.rig.show(true)}
function runRig(R,from,to,t0,opt){opt=opt||{};const via=[];for(let b=from+1;b<to;b++){const p=baseP(b),d=p.clone().sub(baseP(0)).setY(0).normalize();via.push(p.clone().addScaledVector(d,.9))}   // 回るときは塁の少し外をふくらむ
 const n=to-from,A1={p:baseP(to).clone(),h:segH(to-1,to)},dur=opt.dur||(from===0?RUN1-.3:3.75)+(n-1)*(opt.trot?4.6:3.05)+(opt.trot?n*.9:0);
 R.run=R.rig.planRun({t0,tDur:dur,A0:opt.A0||R.A,K0:R.rig.KEYS.ARRIVE,A1,K1:R.rig.KEYS.ARRIVE,via,v0:opt.v0||1.4,v1:to===4?2:1.6,first:opt.first,back:opt.back,h0:opt.h0,noStart:opt.noStart});
 R.to=to;R.tEnd=t0+dur;R.out=!!opt.out;R.A=A1;return R.tEnd}
// 一塁へ：全速で駆け抜けて、その先で減速する（参考画像 02・03）。きわどいときは頭から滑り込む（04）
function thruRig(R,t0,o){const r=R.rig,bag=baseP(1);R.run=null;R.thru=null;R.sl=null;
 if(o.slide){const A1={p:bag.clone(),h:Math.atan2(bag.x-o.h0.x,bag.z-o.h0.z)/D2R},K=ST.bat<0?r.RK.HF2.map(r.mirrorK):r.RK.HF2;
  R.sl=r.planSlide({t0,tTake:o.tB-.75,A0:o.A0,K0:r.KEYS.ARRIVE,A1,first:o.first,back:o.back,h0:o.h0,noStart:true,v0:o.v0,
   seq:[{t:0,k:K[0]},{t:.17,k:K[1],lift:0},{t:.33,k:K[2],lift:0},{t:.75,k:K[3],lift:0},{t:1.2,k:K[3],lift:0}]});R.A=A1;return o.tB+.6}
 R.thru=r.planThru({t0,tB:o.tB,A0:o.A0,K0:r.KEYS.ARRIVE,first:o.first,back:o.back,h0:o.h0,noStart:true,v0:o.v0,bag,over:8,v1:1.4,K1:r.RK.OVR});R.A=R.thru.A1;return o.tB+1.2}
function rigFrame(R){if(!R.rig.ready)return;const r=R.rig;if(R.fn){const x=R.fn();if(x){r.G.lean0=x.lean||44;r.frame(x.P,gt,x.look||null)}return}   // 練習：姿勢を自分で決める
 r.G.lean0=R.thru||R.sl?72:44;let P,look=ball.visible?ball.position:baseP((R.base||0)+1).clone().setY(GY+1.5);
 if(R.thru){P=r.poseThru(R.thru,gt);look=gt<R.thru.tB?baseP(1).clone().setY(GY+.3):null}
 else if(R.sl){P=r.poseSlide(R.sl,gt);look=baseP(1).clone().setY(GY+.25)}
 else if(R.run)P=r.poseRun(R.run,gt);else if(R.A)P=r.standPose(R.A,R.K||r.KEYS.ARRIVE);else return;
 r.frame(P,gt,look)}

/* ---------- 打ってから：打者を走者に渡し、塁上の走者も進める ---------- */
function startPlay(o){const tC=PIT.contact,occ=GAME.bases.map(b=>!!b),outs0=GAME.outs;PLAY={o,t0:tC,moves:[],runs:0,outs:0,tEnd:tC+1.5};
 const mv=(from,to,opt)=>PLAY.moves.push({from,to,opt:opt||{}}),H=PIT.HIT;PLAY.msgs=[];const msg=(t,a,b)=>PLAY.msgs.push({t,a,b});
 if(o.k==='HR')msg(tC+1,'ホームラン！',`${Math.round(H.ev)}km/h・${Math.round(H.dist)}m`);
 else if(o.k==='1B'&&o.inf)msg(tC+RUN1+.12,'セーフ',`内野安打（${o.f.n}）`);
 else if(KNAME[o.k])msg(tC+Math.min(H.fl.t,1.4),KNAME[o.k],o.inf?`内野安打（${o.f.n}）`:H.la<6?`${Math.round(H.ev)}km/h のゴロが抜けた`:`${Math.round(H.ev)}km/h・${Math.round(H.dist)}m`);
 else if(o.k==='FO')msg(tC+o.tc,'アウト',`${o.how}（${o.f.n}）`);else if(o.k==='GO')msg(tC+o.tOut,'アウト',`ゴロ（${o.f.n}）`);
 const k=o.k;
 if(k==='1B'){if(occ[2])mv(3,4);if(occ[1])mv(2,4);if(occ[0])mv(1,2);mv(0,1)}
 else if(k==='2B'){if(occ[2])mv(3,4);if(occ[1])mv(2,4);if(occ[0])mv(1,3);mv(0,2)}
 else if(k==='3B'){for(let b=3;b>=1;b--)if(occ[b-1])mv(b,4);mv(0,3)}
 else if(k==='HR'){for(let b=3;b>=1;b--)if(occ[b-1])mv(b,4,{trot:1});mv(0,4,{trot:1})}
 else if(k==='GO'){PLAY.outs=1;if(outs0<2){if(occ[0]){if(occ[1]){if(occ[2])mv(3,4);mv(2,3)}mv(1,2)}}mv(0,1,{out:1})}
 else if(k==='FO'){PLAY.outs=1;if(outs0<2&&occ[2]&&Math.hypot(o.cp.x-HB.x,o.cp.z-HB.z)>70&&o.how==='フライ')mv(3,4,{tag:1});mv(0,1,{out:1,stop:1})}
 // 打者→走者：振り終わりの姿勢を写して受け渡す
 const R=freeRig(),tH=tC+.28;PLAY.batter={R,tH};
 for(const m of PLAY.moves){if(m.from===0){m.R=R;continue}m.R=GAME.bases[m.from-1];GAME.bases[m.from-1]=null;
  const t0=tC+(m.opt.tag?o.tc+.15:.05);m.tEnd=runRig(m.R,m.from,m.to,t0,m.opt);if(m.to===4)m.R.score=1;PLAY.tEnd=Math.max(PLAY.tEnd,m.tEnd+.3)}
 const bm=PLAY.moves.find(m=>m.from===0);bm.pending=1;bm.tH=tH;PLAY.tEnd=Math.max(PLAY.tEnd,tH+(bm.to===4?20:RUN1)+.5);
 const first=o.k==='GO'||o.k==='1B'&&o.inf;PLAY.slide=FSLIDE!=null?FSLIDE:first&&Math.abs(o.tOut-RUN1)<.22&&Math.random()<.6;
 if(bm.to===1&&o.k!=='FO')PLAY.tEnd=Math.max(PLAY.tEnd,tC+RUN1+(PLAY.slide?1.5:1.6));
 if(first)PLAY.cam1={t0:tC+o.tfd+.12};else if(o.k==='1B')PLAY.cam1={t0:tC+RUN1-1.9};   // ヒットで一塁へ：駆け抜ける所を見せる
 fbPlay(o);
 for(const m of PLAY.msgs)PLAY.tEnd=Math.max(PLAY.tEnd,m.t+1.3);if(o.k!=='GO')PLAY.tEnd=Math.max(PLAY.tEnd,tC+Math.min(H.fl.t,6)+1)}   // 結果を見せ終わるまで
function batterHandoff(m){const R=m.R;if(!R)return;
 // 打者の足と腰から走り出しの形を作る
 const lf=B.LeftFoot.getWorldPosition(new V3()),rf=B.RightFoot.getWorldPosition(new V3()),hp=B.Hips.getWorldPosition(new V3()).setY(0);
 const h=segH(0,1),front=ST.bat>0?lf:rf,backF=ST.bat>0?rf:lf,fs=ST.bat>0?'L':'R';
 const first={side:fs,ball:front.clone().setY(GY+.042),h},back={side:fs==='L'?'R':'L',ankle:backF.clone(),h,fp:-30,tto:0};
 R.rig.show(true);R.rig.snapFrom(model,gt,.3);model.visible=false;
 const A0={p:hp.clone(),h};R.A=A0;
 if(m.to===1)m.tEnd=thruRig(R,gt,{A0,first,back,h0:hp,v0:1.8,tB:PLAY.t0+RUN1,slide:PLAY.slide});
 else m.tEnd=runRig(R,0,m.to,gt,{...m.opt,A0,first,back,h0:hp,noStart:true,v0:1.8,dur:m.to===4?18:undefined});m.pending=0;PLAY.tEnd=Math.max(PLAY.tEnd,m.tEnd+.4)}
function finishPlay(){const o=PLAY.o;
 for(const m of PLAY.moves){if(!m.R)continue;if(m.to===4||m.opt.out){if(m.to===4&&!(GAME.outs+PLAY.outs>=3&&o.k!=='HR'))PLAY.runs++;m.R.rig.show(false);m.R.busy=false;m.R.run=null;m.R.thru=null;m.R.sl=null;m.R.A=null}
  else{GAME.bases[m.to-1]=m.R;standOn(m.R,m.to)}}
 GAME.outs+=PLAY.outs;if(GAME.outs<3)GAME.score[bt()]+=PLAY.runs;const rn=PLAY.runs;if(CS)csPlay(o.k,GAME.outs<3?rn:0);
 PLAY=null;if(rn>0&&GAME.outs<3){say(`${rn}点`,userBats()?'あなたのチームに点が入った':'相手に点が入った',1.6);hud();MODE='result';setTimeout(()=>nextBatter(),1500)}else nextBatter()}

/* ---------- 1球の終わり、打席の終わり、攻守交代 ---------- */
function endPitch(kind,sub){PIT.done=true;PIT.relax=gt+.2;fbRelax();
 if(kind==='B'){GAME.balls++;if(GAME.balls>=4){say('フォアボール',null,1.6);walk();return}say('ボール',sub)}
 else if(kind==='S'){GAME.strikes++;if(GAME.strikes>=3){GAME.outs++;if(CS)csPlay('K',0);say('三振！',sub);setTimeout(()=>nextBatter(),1300);MODE='result';hud();return}say('ストライク',sub)}
 else if(kind==='F'){if(GAME.strikes<2)GAME.strikes++;say('ファウル',sub)}
 MODE='result';hud();setTimeout(()=>{if(MODE==='result'){MODE='ready';prepPitch()}},1300)}
function walk(){const occ=GAME.bases.map(b=>!!b),t0=gt+.4;PLAY={o:{k:'BB'},t0,moves:[],runs:0,outs:0,tEnd:t0+4.4};
 if(occ[0]){if(occ[1]){if(occ[2])PLAY.moves.push({from:3,to:4,opt:{}});PLAY.moves.push({from:2,to:3,opt:{}})}PLAY.moves.push({from:1,to:2,opt:{}})}
 for(const m of PLAY.moves){m.R=GAME.bases[m.from-1];GAME.bases[m.from-1]=null;m.tEnd=runRig(m.R,m.from,m.to,t0,{v0:1.2});PLAY.tEnd=Math.max(PLAY.tEnd,m.tEnd+.3)}
 const R=freeRig();R.A={p:BASE1().clone().add(new V3(1.5,0,-1.5)),h:segH(0,1)};R.rig.show(true);model.visible=false;   // 打者は一塁まで歩く（簡単に：一塁の手前から）
 const m={from:0,to:1,opt:{},R};PLAY.moves.push(m);m.tEnd=runRig(R,0,1,t0,{A0:{p:baseP(0).clone().add(new V3(-.6,0,.4)),h:segH(0,1)},v0:1,dur:7});PLAY.tEnd=Math.max(PLAY.tEnd,m.tEnd+.3);
 MODE='play';hud()}
function nextBatter(){GAME.balls=0;GAME.strikes=0;GAME.bat[bt()]++;PIT=null;model.visible=true;gridDot(null);   // 球の通った所の点は、次の球を投げるか、打者が替わるまで残す
 if(CS&&csNext())return;
 if(GAME.outs>=3){changeSide();return}
 if(!GAME.top&&GAME.inn>=GAME.nInn&&GAME.score[home()]>GAME.score[away()]){gameOver();return}   // サヨナラ
 MODE='ready';prepPitch();hud()}
function changeSide(){for(const R of GAME.bases)if(R){R.rig.show(false);R.busy=false;R.A=null;R.run=null}GAME.bases=[null,null,null];GAME.outs=0;if(CS){csInning();return}
 if(GAME.top){if(GAME.inn>=GAME.nInn&&GAME.score[home()]>GAME.score[away()]){gameOver();return}GAME.top=false}
 else{if(GAME.inn>=GAME.nInn&&GAME.score[0]!==GAME.score[1]){gameOver();return}if(GAME.inn>=GAME.nInn+3){gameOver();return}GAME.top=true;GAME.inn++}
 say('チェンジ',`${GAME.inn}回${GAME.top?'表':'裏'}　${halfTxt()}`,2);MODE='result';hud();setTimeout(()=>{MODE='ready';prepPitch();hud()},2000)}
function gameOver(){GAME.over=true;MODE='over';hud();{const nm=['相手','あなた'],A=away(),H=home(),d=GAME.score[1]-GAME.score[0];say('試合終了',`${nm[A]} ${GAME.score[A]} − ${GAME.score[H]} ${nm[H]}　${d>0?'あなたの勝ち':d<0?'あなたの負け':'引き分け'}`,3)};setTimeout(()=>showMenu(true),2200)}
function newGame(){for(const R of RIGS){R.busy=false;R.run=null;R.thru=null;R.sl=null;R.A=null;R.rig.show(false)}
 Object.assign(GAME,{inn:1,top:true,score:[0,0],balls:0,strikes:0,outs:0,bases:[null,null,null],over:false,bat:[0,0]});PIT=null;PLAY=null;model.visible=true;gridDot(null);MODE='ready';prepPitch();hud();
 say('プレイボール','1回表　'+halfTxt(),2)}
function prepPitch(){applySetP();CAT.clearCatch();PIT=null;fbPrep();
 if(userBats()&&!GAME.over)setTimeout(()=>{if(MODE==='ready'&&userBats()&&!PIT)startPitch()},1400+(INTRO?Math.max(0,INTRO.dur-(performance.now()-INTRO.t0)):0))}

/* ---------- 毎フレーム ---------- */
function updPitch(){if(!PIT)return;if(PIT.rel&&PIT.rel.q==null&&gt>=PIT.rel.T+REL.late)relFix(null);   // 2回目を押さなかった
 const u=gt-PIT.tR;if(PIT.user&&!PIT.dot&&u>=PIT.tPl){PIT.dot=1;gridDot(PIT.plate,PIT.miss?'bad':'');spdShow(Math.round(PIT.P.v0.length()*3.6),PIT.max)}
 // 投手：投球の動き。リリース前は球を手に
 const tp=clamp(gt-PIT.t0,0,PKEYS[PKEYS.length-1].t);applyPoseP(sampleP(tp));
 if(PIT.cpu&&PIT.tap==null&&u>=PIT.cpu.uTap)swingNow(PIT.cpu.aim,PIT.cpu.uTap);
 // 当たった瞬間
 if(PIT.HIT&&PIT.contact==null){const Tb=batT();if(Tb>=PIT.HIT.t){PIT.contact=gt-(Tb-PIT.HIT.t);const o=judge(PIT.HIT);PIT.o=o;
   if(CS&&CS.dr)drContact(o);
   else if(o.k==='F'){endPitch('F',PIT.user?`${PITCH[PIT.pt].n} ${Math.round(PIT.P.v0.length()*3.6)}km/h`+(PIT.max?'（最高球速）':'')+(PIT.full?'・全力':''):Math.round(PIT.HIT.ev)+'km/h');PIT.ballEnd=PIT.contact+Math.min(PIT.HIT.fl.t,2.5)}
   else{MODE='play';startPlay(o);hud()}}}
 // 球が捕手に届いた（振らなかった・空振り）
 if(!PIT.done&&PIT.contact==null&&u>=PIT.tA){const kmh=Math.round(PIT.P.v0.length()*3.6),rn=relName(PIT.rel),sub=`${PITCH[PIT.pt].n} ${kmh}km/h`+(PIT.max?'（最高球速）':'')+(PIT.full?'・全力':'')+(PIT.miss?`・${PIT.miss}`:rn?'・'+rn:'');
  passR.position.copy(PIT.plate);passR.visible=true;if(CS&&CS.bp)bpEnd(kmh);else if(CS&&CS.dr)drTake(kmh);else endPitch(PIT.tap!=null?'S':PIT.strike?'S':'B',PIT.tap!=null?'空振り　'+sub:sub)}}
// 打球の位置：飛んで、落ちたあとは転がる（ゴロは速さをあまり失わずに転がる）
function hitPos(H,s){const f=H.fl;if(s<=f.t)return atT(f.pts,f.dt,s);
 const a=f.pts[f.pts.length-1],b=f.pts[Math.max(0,f.pts.length-6)],dir=a.clone().sub(b).setY(0).normalize(),vh=Math.hypot(H.vo.x,H.vo.z),gb=H.la<10,v0=vh*(gb?.82:.45),dc=gb?3.2:7,r=Math.min(s-f.t,v0/dc);
 let dd=Math.max(0,v0*r-dc/2*r*r);const d0=Math.hypot(a.x-HB.x,a.z-HB.z),th=Math.atan2(a.x-HB.x,a.z-HB.z);if(Math.abs(th)<=45*D2R)dd=Math.min(dd,Math.max(0,fenceR(th)-1-d0));if(gb)dd=Math.min(dd,Math.max(0,(Math.abs(th)>40*D2R?78:60)-d0));   // 抜けたゴロは外野手が押さえる深さまで
 return a.clone().addScaledVector(dir,dd).setY(GY+RB)}
// 打球が本塁から r m の所に届く時刻（届かなければ null）
function tReach(H,r){for(let s=.04;s<4;s+=.02){const p=hitPos(H,s);if(Math.hypot(p.x-HB.x,p.z-HB.z)>=r)return s}return null}
function ballPos(){if(!PIT)return CS&&CS.dr&&CS.dr.ball?CS.dr.ball(gt):null;if(PIT.noBall&&PIT.contact==null)return null;const u=gt-PIT.tR;
 if(PIT.contact!=null){const s=gt-PIT.contact,o=PIT.o;
  if(PIT.ballFn){const b=PIT.ballFn(gt);if(b!==undefined)return b}   // 一塁手が捕る・送球
  if(o&&o.k==='FO'&&s>=o.tc&&!PIT.noCatch)return null;         // 捕られた
  if(PIT.ballEnd&&gt>PIT.ballEnd)return null;
  return hitPos(PIT.HIT,s)}
 if(u<0)return PREADY?palmBallP(new V3()):null;
 if(u<=PIT.tA)return atT(PIT.P.sim.pts,DT,u);
 if(gt<PIT.tR+PIT.tA+.8)return CAT.mittW();return null}
let camMode='bat';const camPos=new V3(0,1.6,-22),camLook=new V3(0,.6,0);let camF=38;
let CAMO=null,INTRO=null,camWas=0,camT=performance.now();   // INTRO：試合の最初に球場を見せるカメラ（career_link.js の csIntro）
function updCam(dt0){const dt=Math.min(.1,Math.max(0,(performance.now()-camT)/1000));camT=performance.now();let p,l,f;const bp=ball.visible?ball.position:null;if(CAMO){cam.position.copy(CAMO.p);cam.lookAt(CAMO.l);if(cam.fov!==CAMO.f){cam.fov=CAMO.f;cam.updateProjectionMatrix()}return}
 let cut=false;const dc=CS&&CS.dr&&CS.dr.cam?CS.dr.cam():null;
 if(dc){p=dc.p;l=dc.l;f=dc.f;cut=!!dc.cut||camWas!==5;camWas=5}
 else if(PLAY&&PLAY.cam1&&gt>=PLAY.cam1.t0){const b=baseP(1),dH=HB.clone().sub(b).setY(0).normalize(),rt=new V3(dH.z,0,-dH.x);if(rt.x>0)rt.negate();
  p=b.clone().addScaledVector(dH,10.5).addScaledVector(rt,2.6).setY(GY+3);l=b.clone().addScaledVector(rt,-.45).addScaledVector(dH,-.3).setY(GY+.95);f=29;
  if(PLAY.batter&&PLAY.batter.R&&PLAY.batter.R.thru&&gt>PLAY.t0+RUN1){const hp=PLAY.batter.R.rig.hipsWorld();l.lerp(new V3(hp.x,GY+.9,hp.z),.85*sstepG((gt-PLAY.t0-RUN1)/.6))}   /* 駆け抜けたあとは走者を追う */
  cut=!PLAY.cam1.on;PLAY.cam1.on=1;camWas=2}
 else if(PLAY&&PLAY.cam2&&gt>=PLAY.cam2.t0&&(PLAY.cam2.t1==null||gt<PLAY.cam2.t1)){const c=PLAY.cam2,hp=c.F.rig.hipsWorld();p=c.p;l=new V3(hp.x,GY+1.1,hp.z);if(bp)l.lerp(bp,c.tRel&&gt>c.tRel?.8:.12);f=c.f;cut=!c.on;c.on=1;camWas=3}
 else if(PIT&&PIT.contact!=null&&PIT.o&&PIT.o.k!=='F'||PLAY){if(camWas>1)cut=true;camWas=1;const L=PIT&&PIT.HIT?PIT.HIT.fl.land:baseP(1);const t=bp||L;
  l=new V3(HB.x,GY,HB.z+38).lerp(t,.55);p=new V3(HB.x+(t.x-HB.x)*.18,GY+13,HB.z-16);f=50}
 else{if(camWas){cut=true;camWas=0}
  if(userBats()){p=new V3(0,GY+2.25,HB.z-2.7);l=new V3(0,GY-1.6,HB.z+12);f=40}
  else{p=new V3(-.55*ST.ph,GY+3.0,6.6);l=new V3(-.25*ST.ph,GY+.4,-5.5);f=36}   // 左投げは鏡に映した位置から
  if(CS&&CS.bp&&PIT&&gt>=PIT.tR&&MODE!=='ready'){p=new V3(-1.15*ST.ph,GY+2.25,-5.2);l=new V3(0,GY+.74,PF);f=21;cut=true;camWas=4}   // 投げ込み：球が手を離れたら、的を大きく映す
  if(INTRO){const u=clamp((performance.now()-INTRO.t0)/INTRO.dur,0,1),e=u<.4?0:sstepG((u-.4)/.6),a=u<.4?u/.4:1;p=INTRO.p.clone().lerp(INTRO.p2,a).lerp(p,e);l=INTRO.l.clone().lerp(l,e);f=INTRO.f+(f-INTRO.f)*e;cut=true;if(u>=1)INTRO=null}}
 const k=cut?1:1-Math.pow(.02,dt);camPos.lerp(p,k);camLook.lerp(l,k);camF+=(f-camF)*k;cam.position.copy(camPos);cam.lookAt(camLook);if(Math.abs(cam.fov-camF)>.01){cam.fov=camF;cam.updateProjectionMatrix()}}
function gameFrame(now){requestAnimationFrame(gameFrame);const dt=Math.min(.1,(now-glast)/1000)*TS*(GREADY?slowF():1);glast=now;gt+=dt;
 if(CSMODE&&!CS&&!FE&&GREADY&&gt>csIdle)return;   // 育成モードの枠の中で、試合をしていない間は描かない（電池と重さのため）
 if(GREADY){
  if(MODE!=='title'&&!GAME.over||PIT)updPitch();
  // 打者
  if(model.visible){const Tb=batT();const bp0=ballPos();LOOK.copy(toL(bp0||(PIT?PIT.P.p0:new V3(0,GY+1.6,-1.6))));applyPose(sample(Math.min(Tb,K[K.length-1].t)));if(DQ)DQ.update()}
  if(PLAY&&PLAY.msgs)for(const m of PLAY.msgs)if(!m.shown&&gt>=m.t){m.shown=1;say(m.a,m.b,2)}
  if(PLAY){const bm=PLAY.moves.find(m=>m.from===0&&m.pending);if(bm&&gt>=bm.tH&&model.visible)batterHandoff(bm);if(gt>PLAY.tEnd&&!(bm&&bm.pending))finishPlay()}
  // 捕手
  {const u=PIT?gt-PIT.tR:-9,tc=CAT.tCatch,ts=CAT.tSet;let tk=ts;if(PIT&&PIT.contact==null)tk=u<PIT.tA-(tc-ts)?ts:Math.min(tc+.12,tc+(u-PIT.tA));   // 捕ったら構えたまま（送球の動きには入らない）
   const bp=ballPos();CAT.pose(tk,bp||new V3(0,GY+1.5,-1))}
  for(const R of RIGS)if(R.busy)rigFrame(R);
  fbFrame();
  const bp=ballPos();ball.visible=!!bp;if(bp)ball.position.copy(bp);halo.visible=ball.visible;if(halo.visible){halo.position.copy(ball.position);const hs=cam.position.distanceTo(ball.position)*.016;halo.scale.set(hs,hs,1)}
  const ub=userBats()&&!PLAY&&!GAME.over&&MODE!=='title';zoneL.visible=MODE!=='title'&&!PLAY&&!(CS&&CS.dr&&CS.dr.kind!=='cage');curR.visible=curDot.visible=ub;
  if(ub){curR.position.copy(curAim);curDot.position.copy(curAim);curR.lookAt(cam.position);curDot.lookAt(cam.position)}
  tgtR.visible=!userBats()&&MODE==='ready'&&!GAME.over;if(tgtR.visible){tgtR.position.set(COLX[selC[0]],ROWY[selC[1]],PF);tgtR.lookAt(cam.position);tgtR.scale.setScalar(ctlSig(userCtl(),userFa())/.0675*(FULL?FULLC.sg:1))}   // 輪の大きさ＝ふつうのずれの大きさ（制球がよいほど小さい）
  updAids();passR.visible=!!(PIT&&PIT.done&&PIT.contact==null);if(passR.visible)passR.lookAt(cam.position);
  if(gt>msgT)g$('msgB').classList.remove('on');
  if(FE)feFrame(dt);
  if(CS&&CS.bp)bpFrame();if(CS&&CS.dr)drFrame(dt);
  updCam(dt);hudLite();relFrame()}
 R.render(S,cam)}
requestAnimationFrame(gameFrame);window.gameOnBatter=gameOnBatter;
// 確かめ用：コンピュータの打者に n 球投げて、結果を数える（userPitch: true ならランダムな球種とコース）
function simCpu(n){const T={};const add=k=>T[k]=(T[k]||0)+1;const save={PIT,MD:MD.map(o=>JSON.parse(JSON.stringify(o)))};const p0=pitchP0();
 for(let i=0;i<n;i++){const pt=PSEL[Math.floor(Math.random()*PSEL.length)],c=Math.floor(Math.random()*5),r=Math.floor(Math.random()*5),P=aimFrom(pt,COLX[c]+gauss()*.04,ROWY[r]+gauss()*.04,p0);
  const pts=P.sim.pts;PIT={P,pt,plate:atT(pts,DT,tAtZ(pts,DT,PF)),strike:isStrike(pts),tR:0,tA:tAtZ(pts,DT,CAT.zc)};cpuDecide();add(PIT.strike?'zone':'out');
  if(!PIT.cpu){add('take');continue}add('swing');const u=PIT.cpu.uTap,Tb=clamp(tLa+(u-uLa),0,tLa);const H=powHit(gCompute({pitch:P,aim:PIT.cpu.aim,tRel:Tb-u}),POW[i%9]);
  if(!H){add('miss');continue}const o=judge(H);add(o.k);if(o.k!=='F')add('fair')}
 PIT=save.PIT;MD=save.MD;return T}
// 確かめ用：自分が投げたときの相手打者（コンピュータ）との勝負を、打席の単位で n 回。o＝{ce（打者のずれの倍率）, cpf（打球の速さの倍率）, sig（狙いからのずれ m）, f（球速の倍率）, mix（ボール球を混ぜる割合）}
function simPit(n,o){o=o||{};const save={PIT,MD:MD.map(x=>JSON.parse(JSON.stringify(x))),CS,b:GAME.balls,s:GAME.strikes,k:PITCH.map(p=>p.kmh)},T={pa:0,np:0,K:0,BB:0,GO:0,FO:0,'1B':0,'2B':0,'3B':0,HR:0,sw:0,miss:0,foul:0,runs:0,outs:0};let O=0,B=[0,0,0];   // O・B：アウトと走者（3Dの試合と同じ進み方で点を数える）
 const adv=(k,q)=>{let r=0;if(k==='K'){O++}else if(k==='BB'){if(B[0]){if(B[1]){if(B[2])r++;B[2]=1}B[1]=1}B[0]=1}else if(k==='1B'){r+=B[2]+B[1];B=[1,B[0],0]}else if(k==='2B'){r+=B[2]+B[1];B=[0,1,B[0]]}else if(k==='3B'){r+=B[0]+B[1]+B[2];B=[0,0,1]}else if(k==='HR'){r+=B[0]+B[1]+B[2]+1;B=[0,0,0]}
  else if(k==='GO'){if(O<2&&B[0]){if(B[1]){if(B[2])r++;B[2]=1}B[1]=1;B[0]=0}O++}else if(k==='FO'){if(O<2&&B[2]&&q.how==='フライ'&&Math.hypot(q.cp.x-HB.x,q.cp.z-HB.z)>70){r++;B[2]=0}O++}
  if(O>=3){O=0;B=[0,0,0];if(k==='GO'||k==='FO'||k==='K')r=0;T.outs+=3}T.runs+=r};
 CS={ce:o.ce==null?1:o.ce,cpf:o.cpf==null?1:o.cpf,ct:o.ct==null?1:o.ct,mode:'pit'};if(o.f)PITCH.forEach((p,i)=>p.kmh=save.k[i]*o.f);const p0=pitchP0(),sig=o.sig==null?.05:o.sig,mix=o.mix==null?.25:o.mix;
 for(let i=0;i<n;i++){let b=0,st=0;T.pa++;
  for(;;){T.np++;GAME.strikes=st;GAME.balls=b;const pt=PSEL[Math.floor(Math.random()*PSEL.length)],out=Math.random()<mix;let c,r;for(;;){c=Math.random()*5|0;r=Math.random()*5|0;if((c>=1&&c<=3&&r>=1&&r<=3)!==out)break}
   const A=o.ctl==null?{x:COLX[c]+gauss()*sig,y:ROWY[r]+gauss()*sig}:ctlAim(COLX[c],ROWY[r],o.ctl,0),P=aimFrom(pt,A.x,A.y,p0),pts=P.sim.pts;PIT={P,pt,plate:atT(pts,DT,tAtZ(pts,DT,PF)),strike:isStrike(pts),tR:0,tA:tAtZ(pts,DT,CAT.zc)};cpuDecide();
   if(!PIT.cpu){if(PIT.strike)st++;else b++}
   else{T.sw++;const u=PIT.cpu.uTap,Tb=clamp(tLa+(u-uLa),0,tLa),H=powHit(gCompute({pitch:P,aim:PIT.cpu.aim,tRel:Tb-u}),POW[i%9]*CS.cpf);
    if(!H){T.miss++;st++}else{const q=judge(H);if(q.k==='F'){T.foul++;if(st<2)st++}else{T[q.k]++;adv(q.k,q);break}}}
   if(st>=3){T.K++;adv('K');break}if(b>=4){T.BB++;adv('BB');break}}}
 PIT=save.PIT;MD=save.MD;CS=save.CS;GAME.balls=save.b;GAME.strikes=save.s;PITCH.forEach((p,i)=>p.kmh=save.k[i]);
 const h=T['1B']+T['2B']+T['3B']+T.HR,ab=T.pa-T.BB;return Object.assign(T,{kP:+(T.K/T.pa).toFixed(3),bbP:+(T.BB/T.pa).toFixed(3),avg:+(h/ab).toFixed(3),hrP:+(T.HR/T.pa).toFixed(3),obp:+((h+T.BB)/T.pa).toFixed(3),ppa:+(T.np/T.pa).toFixed(2)})}
// 確かめ用：育成モードの登板を、いまの CS（相手の強さ・自分の球・制球）のまま、打席の単位で n 回。o＝{sig 2回目の押しのずれ（秒。null なら q を直接 o.q で指定）, bias 押しのかたより, mix ボール球を混ぜる割合, mid 真ん中へ投げる割合}
function simPitCS(n,o){o=o||{};const save={PIT,MD:MD.map(x=>JSON.parse(JSON.stringify(x))),b:GAME.balls,s:GAME.strikes,bat:GAME.bat[0]},T={pa:0,np:0,K:0,BB:0,GO:0,FO:0,'1B':0,'2B':0,'3B':0,HR:0,sw:0,miss:0,foul:0,runs:0,outs:0,q:0,kmh:0,nf:0,mis:0,max:0,ez:0,lost:0,leak:0,far:0,ev:0,far0:o.far0||85};let O=0,B=[0,0,0];
 const adv=(k,q)=>{let r=0;if(k==='K'){O++}else if(k==='BB'){if(B[0]){if(B[1]){if(B[2])r++;B[2]=1}B[1]=1}B[0]=1}else if(k==='1B'){r+=B[2]+B[1];B=[1,B[0],0]}else if(k==='2B'){r+=B[2]+B[1];B=[0,1,B[0]]}else if(k==='3B'){r+=B[0]+B[1]+B[2];B=[0,0,1]}else if(k==='HR'){r+=B[0]+B[1]+B[2]+1;B=[0,0,0]}
  else if(k==='GO'){if(O<2&&B[0]){if(B[1]){if(B[2])r++;B[2]=1}B[1]=1;B[0]=0}O++}else if(k==='FO'){if(O<2&&B[2]&&q.how==='フライ'&&Math.hypot(q.cp.x-HB.x,q.cp.z-HB.z)>70){r++;B[2]=0}O++}
  if(O>=3){O=0;B=[0,0,0];if(k==='GO'||k==='FO'||k==='K')r=0;T.outs+=3}T.runs+=r};
 const p0=pitchP0(),mix=o.mix==null?.25:o.mix,mid=o.mid||0,sig=o.sig==null?.045:o.sig,fa=o.fa||0;
 for(let i=0;i<n;i++){let b=0,st=0;T.pa++;GAME.bat[0]=i;
  for(;;){T.np++;GAME.strikes=st;GAME.balls=b;const pt=PSEL[Math.floor(Math.random()*PSEL.length)],out=Math.random()<mix;let c,r;if(Math.random()<mid){c=2;r=2}else for(;;){c=Math.random()*5|0;r=Math.random()*5|0;if((c>=1&&c<=3&&r>=1&&r<=3)!==out)break}
   const e=o.q!=null?null:o.none&&Math.random()<o.none?null:(o.bias||0)+gauss()*sig,q=o.q!=null?o.q:e==null?-.6:relQ(e,1-.3*fa),full=Math.random()<(o.full||0),X=pitchRoll(q,full,fa),A=ctlAim(COLX[c],ROWY[r],userCtl(),fa,q,full),P=aimFrom(pt,A.x,A.y,p0,X.sc),pts=P.sim.pts;if(X.max)T.max++;
   T.q+=q;if(A.miss)T.mis++;if(pt===0){T.kmh+=P.v0.length()*3.6;T.nf++}
   PIT={P,pt,plate:atT(pts,DT,tAtZ(pts,DT,PF)),strike:isStrike(pts),tR:0,tA:tAtZ(pts,DT,CAT.zc),st:X.st,vf:X.kmh,user:true,ez:null};cpuDecide();
   if(!PIT.cpu){if(PIT.strike)st++;else b++}
   else{T.sw++;const u=PIT.cpu.uTap,Tb=clamp(tLa+(u-uLa),0,tLa),H=powHit(ezCompute(PIT.cpu.aim,Tb-u).H,cpuPf()),Z=PIT.ez;if(Z){T.ez+=Z.p;if(Z.hit&&!H){T.lost++;(T.lostL=T.lostL||[]).push([PIT.pt,+PIT.plate.x.toFixed(2),+PIT.plate.y.toFixed(2),PIT.strike?1:0,+PIT.cpu.e[0].toFixed(3),+PIT.cpu.e[1].toFixed(3)])}}
    if(!H){T.miss++;st++}else{const q2=judge(H);if(q2.k==='F'){T.foul++;if(st<2)st++}else{T[q2.k]++;T.ev+=H.ev;if(H.dist>=T.far0)T.far++;adv(q2.k,q2);break}}}
   if(st>=3){T.K++;adv('K');break}if(b>=4){T.BB++;adv('BB');break}}}
 PIT=save.PIT;MD=save.MD;GAME.balls=save.b;GAME.strikes=save.s;GAME.bat[0]=save.bat;return T}
// 確かめ用：人が打つときのずれ（狙い σa m、押すタイミング σt 秒・実時間）で n 球。CPU の投球をそのまま使う
function simUser(n,sa,st,ak){const save={PIT,MD:MD.map(o=>JSON.parse(JSON.stringify(o)))},A=ASSIST[ak||AK],T={};const add=k=>T[k]=(T[k]||0)+1;const p0=pitchP0();
 for(let i=0;i<n;i++){const ch=cpuPitch(),P=aimFrom(ch.pt,ch.tx+gauss()*.05,ch.ty+gauss()*.05,p0),pts=P.sim.pts,p=atT(pts,DT,tAtZ(pts,DT,PF));
  if(!isStrike(pts)){add('ball');continue}
  const a=new V3(p.x+gauss()*sa,p.y+gauss()*sa,PF),d=Math.hypot(p.x-a.x,p.y-a.y);if(d<A.ar){a.x+=(p.x-a.x)*A.ap;a.y+=(p.y-a.y)*A.ap}
  const xc=XC0+KX*(ZB0-ballChar(a).z),tH=tAtZ(pts,DT,BZ+xc);a.y+=atT(pts,DT,tH).y-p.y;
  const uI=tH-(tIm-tLa),e=gauss()*st*A.slow,u=uI+e,uA=Math.abs(e)<.2?u-clamp(e*A.te,-A.tm,A.tm):u,Tb=clamp(tLa+(uA-uLa),0,tLa);
  const H=gCompute({pitch:P,aim:a,tRel:Tb-uA});add('swing');if(!H){add('miss');continue}const o=judge(H);add(o.k);if(o.k!=='F'&&o.k!=='FO'&&o.k!=='GO')add('HIT')}
 PIT=save.PIT;MD=save.MD;return T}
// 確かめ用：育成モードの打席（いまの CS の相手の強さ・自分の能力・やさしさ）を、人の打ち方のずれで n 打席。
// o.sa 狙いのずれ m、o.st 押すタイミングのずれ 秒、o.se 球の見きわめのずれ m（見えた所がゾーンなら振る。2ストライクでは少し広く振る）
function simUserCS(n,o){o=o||{};const sa=o.sa==null?.065:o.sa,st=o.st==null?.032:o.st,se=o.se==null?.05:o.se,A=AS(),pf=CS?CS.pf:1,save={PIT,MD:MD.map(x=>JSON.parse(JSON.stringify(x))),b:GAME.balls,s:GAME.strikes},
  T={pa:0,np:0,K:0,BB:0,GO:0,FO:0,'1B':0,'2B':0,'3B':0,HR:0,sw:0,miss:0,foul:0,chase:0,look:0,zone:0,ez:0,phys:0,far:0,ev:0,far0:o.far0||85},p0=pitchP0(),gate=!!(CS&&CS.op&&!CS.dr);
 for(let i=0;i<n;i++){let b=0,s=0;T.pa++;
  for(;;){T.np++;GAME.balls=b;GAME.strikes=s;const ch=cpuPitch(),C=ctlAim(ch.tx,ch.ty,CS?CS.octl:60,0),P=aimFrom(ch.pt,C.x,C.y,p0),pts=P.sim.pts,p=atT(pts,DT,tAtZ(pts,DT,PF)),strike=isStrike(pts);if(strike)T.zone++;
   const px=p.x+gauss()*se,py=p.y+gauss()*se,m=s>=2?.07:.02,sw=Math.abs(px)<ZX+m&&py>ZB-m&&py<ZT+m;
   if(!sw){if(strike){s++;T.look++}else b++}
   else{T.sw++;if(!strike)T.chase++;const a=new V3(p.x+gauss()*sa,p.y+gauss()*sa,PF),d=Math.hypot(p.x-a.x,p.y-a.y);if(d<A.ar){a.x+=(p.x-a.x)*A.ap;a.y+=(p.y-a.y)*A.ap}
    const xc=XC0+KX*(ZB0-ballChar(a).z),tH=tAtZ(pts,DT,BZ+xc);a.y+=atT(pts,DT,tH).y-p.y;
    const uI=tH-(tIm-tLa),e=gauss()*st*A.slow,u=uI+e,uA=Math.abs(e)<.2?u-clamp(e*A.te,-A.tm,A.tm):u,Tb=clamp(tLa+(uA-uLa),0,tLa);PIT={P,plate:p,pt:ch.pt,user:false,ez:null};if(gate){PIT.ez={p:ezP(CS.con),hit:null};T.ez+=PIT.ez.p}const H=powHit(ezCompute(a,Tb-uA).H,pf);if(PIT.ez?PIT.ez.phys:H)T.phys++;
    if(!H){T.miss++;s++}else{const q=judge(H);if(q.k==='F'){T.foul++;if(s<2)s++}else{T[q.k]++;T.ev+=H.ev;if(H.dist>=T.far0)T.far++;break}}}
   if(s>=3){T.K++;break}if(b>=4){T.BB++;break}}}
 PIT=save.PIT;MD=save.MD;GAME.balls=save.b;GAME.strikes=save.s;return T}
window.__g={easeOf,ezKmh,POWF,RK,simUserCS,pitchRoll,get FULL(){return FULL},set FULL(v){FULL=!!v},drPress:g=>drPress(g==null?gtNow():g),simCage,get MD(){return MD},simPitCS,relQ,stuffOf,relTap:()=>relTap(0),gtNow:()=>gtNow(),relFix:e=>relFix(e),get PREL(){return PREL},REL,setPark:k=>setPark(k),camO:(p,l,f)=>{CAMO=p?{p:new V3(p[0],GY+p[1],p[2]),l:new V3(l[0],GY+l[1],l[2]),f:f||35}:null},get PARK(){return PARK},setAK:v=>{if(ASSIST[v])AK=v},setUF:v=>{GAME.uFirst=v;hud()},adv:d=>{gt+=d;return gt},fbPrep:()=>fbPrep(),get FB(){return FB},get FLD(){return FLD},forceHit:a=>{FORCEH=a},forceSlide:v=>{FSLIDE=v},forceThrow:v=>{FTHROW=v},forceFly:v=>{FFLY=v},hitPos,nb:()=>nextBatter(),simUser,simPit,ctlAim,forceP:a=>{FORCEP=a},tolTest:(pt,offs,dy)=>{const save=MD.map(o=>JSON.parse(JSON.stringify(o)));const P=aimFrom(pt||0,0,(ZT+ZB)/2,pitchP0()),pts=P.sim.pts,p=atT(pts,DT,tAtZ(pts,DT,PF)),xc=XC0+KX*(ZB0-ballChar(p).z),tH=tAtZ(pts,DT,BZ+xc),bc=atT(pts,DT,tH),out=[];
 for(const o of offs){const u=tH-(tIm-tLa)+o,Tb=clamp(tLa+(u-uLa),0,tLa);const H=gCompute({pitch:P,aim:new V3(bc.x,bc.y+(dy||0),PF),tRel:Tb-u});out.push(o*1000+'ms:'+(H?judge(H).k+'/'+(H.ev|0)+'/'+(H.la|0):'miss'))}MD=save;return out.join(' ')},putRunner:b=>{const R=freeRig();standOn(R,b);GAME.bases[b-1]=R;hud();return 1},setTS:v=>{TS=v},simCpu,camO:(p,l,f)=>{CAMO=p?{p:new V3(...p),l:new V3(...l),f:f||40}:null},get PB(){return PB},PROOT,get PMODEL(){return PMODEL},get GAME(){return GAME},get PIT(){return PIT},get PLAY(){return PLAY},get MODE(){return MODE},get RIGS(){return RIGS},get CAT(){return CAT},get GREADY(){return GREADY},get gt(){return gt},
 startPitch,userSwing,newGame,curAim,setSel:(pt,c,r)=>{selPT=pt;selC=[c,r];syncPit()},swingAt:a=>swingNow(a),autoBat:(se,te)=>{const p=PIT.plate,pts=PIT.P.sim.pts,xc=XC0+KX*(ZB0-ballChar(p).z),tH=tAtZ(pts,DT,BZ+xc),bc=atT(pts,DT,tH);PIT.cpu={aim:new V3(bc.x+(se||0),bc.y,PF),uTap:tH-(tIm-tLa)+(te||0)};return tH},judge,setTop:v=>{GAME.top=v;hud()},showMenu,say};
