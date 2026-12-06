
/* ---------- 設定。thr: 捕ったあと 1 二塁へ送球 / 0 捕るだけ、rh: 右手 0 足の後ろ / 1 ミットの後ろ、frm: フレーミング、ph: 相手投手 1 右 / −1 左、tv: 送球の速さ km/h ---------- */
let ST={thr:1,rh:0,frm:1,ph:1,pt:0,c:[2,2],tv:130,follow:1,mc:0,glv:0};
try{Object.assign(ST,JSON.parse(localStorage.getItem('cform_set'))||{})}catch(e){}
ST.thr=ST.thr?1:0;ST.rh=ST.rh?1:0;ST.frm=ST.frm?1:0;if(ST.ph!==-1)ST.ph=1;ST.follow=ST.follow?1:0;ST.glv=ST.glv===1?1:0;
if(!(ST.pt>=0&&ST.pt<7))ST.pt=0;ST.pt|=0;if(!Array.isArray(ST.c)||ST.c.length!==2)ST.c=[2,2];ST.c=[clamp(ST.c[0]|0,0,4),clamp(ST.c[1]|0,0,5)];
ST.tv=clamp(+ST.tv||130,105,150);ST.mc=[0,1,2].includes(ST.mc)?ST.mc:0;
const saveST=()=>{try{localStorage.setItem('cform_set',JSON.stringify(ST))}catch(e){}};

/* ---------- 基本の動き（右投げの捕手）。捕手の向き：+z＝投手（二塁）方向、+x＝捕手の左（三塁側）、+y＝上。単位 cm と度 ----------
   lh: ミットのポケットの中心と、ポケットの向き（az: 0＝投手方向、＋で一塁側。el: 上向きが＋）、tt: 指先の傾き（0＝上、＋で一塁側へ倒す、180＝下）
   rh: 右手の握る所（球を持つ位置）と、手のひらの向き・指先の傾き、g: 握り（0 開く〜100 握る）
   捕球のコマのミットは、来た球の位置へ自動で動く */
const CATCH='捕球',REACH='ミットを出す',XFER='握り替え',RELEASE='リリース';
const DEF=[
 {n:"立って構える",t:0,hip:{x:0,y:-1,z:0,yaw:0,pitch:2,roll:0},sp:{p:3,y:0,r:0},hd:{y:0,p:0},lh:{x:16,y:75,z:3,az:80,el:0,tt:180},rh:{x:-18,y:78,z:0,az:-90,el:0,tt:180,g:25},eb:{r:10,l:10},ll:{x:9,y:0,z:2,k:-8,ke:0,fp:0,fy:10,fr:0},rl:{x:-9,y:0,z:2,k:8,ke:0,fp:0,fy:-10,fr:0}},
 {n:"しゃがむ",t:1,hip:{x:0,y:-60,z:0,yaw:0,pitch:28,roll:0},sp:{p:12,y:0,r:0},hd:{y:0,p:0},lh:{x:4,y:38,z:34,az:0,el:30,tt:90},rh:{x:-27,y:36,z:2,az:-90,el:0,tt:180,g:55},eb:{r:0,l:20},ll:{x:11,y:2,z:-3,k:-36,ke:30,fp:-8,fy:32,fr:0},rl:{x:-11,y:2,z:-3,k:36,ke:30,fp:-8,fy:-32,fr:0}},
 {n:"捕球の構え",t:2.2,hip:{x:0,y:-58,z:0,yaw:0,pitch:28,roll:0},sp:{p:12,y:0,r:0},hd:{y:0,p:0},lh:{x:4,y:41,z:38,az:0,el:22,tt:90},rh:{x:-27,y:36,z:2,az:-90,el:0,tt:180,g:55},eb:{r:0,l:20},ll:{x:11,y:2,z:-3,k:-36,ke:30,fp:-8,fy:32,fr:0},rl:{x:-11,y:2,z:-3,k:36,ke:30,fp:-8,fy:-32,fr:0}},
 {n:REACH,t:2.42,hip:{x:0,y:-55,z:0,yaw:0,pitch:28,roll:0},sp:{p:12,y:0,r:0},hd:{y:0,p:0},lh:{x:5,y:50,z:50,az:0,el:0,tt:90},rh:{x:-27,y:36,z:2,az:-90,el:0,tt:180,g:55},eb:{r:0,l:30},ll:{x:11,y:2,z:-3,k:-36,ke:30,fp:-8,fy:32,fr:0},rl:{x:-11,y:2,z:-3,k:36,ke:30,fp:-8,fy:-32,fr:0}},
 {n:CATCH,t:2.6,hip:{x:0,y:-55,z:0,yaw:0,pitch:28,roll:0},sp:{p:12,y:0,r:0},hd:{y:0,p:0},lh:{x:5,y:50,z:50,az:0,el:0,tt:90},rh:{x:-27,y:36,z:2,az:-90,el:0,tt:180,g:55},eb:{r:0,l:30},ll:{x:11,y:2,z:-3,k:-36,ke:30,fp:-8,fy:32,fr:0},rl:{x:-11,y:2,z:-3,k:36,ke:30,fp:-8,fy:-32,fr:0}},
 {n:XFER,t:2.88,hip:{x:0,y:-24,z:16,yaw:-18,pitch:8,roll:0},sp:{p:6,y:-12,r:0},hd:{y:0,p:0},lh:{x:5,y:100,z:44,az:120,el:10,tt:-20},rh:{x:1,y:100,z:42,az:-90,el:0,tt:60,g:100},eb:{r:30,l:40},ll:{x:8,y:0,z:36,k:-15,ke:0,fp:0,fy:10,fr:0},rl:{x:-4,y:0,z:8,k:20,ke:0,fp:-5,fy:-35,fr:0}},
 {n:"ステップ",t:3.1,hip:{x:0,y:-22,z:38,yaw:-42,pitch:8,roll:0},sp:{p:6,y:-14,r:4},hd:{y:0,p:0},lh:{x:8,y:110,z:66,az:90,el:-20,tt:0},rh:{x:-28,y:138,z:14,az:180,el:0,tt:0,g:100},eb:{r:80,l:30},ll:{x:6,y:2,z:84,k:-12,ke:0,fp:5,fy:10,fr:0},rl:{x:0,y:2,z:20,k:30,ke:0,fp:-20,fy:-55,fr:0}},
 {n:RELEASE,t:3.27,hip:{x:-2,y:-23,z:52,yaw:0,pitch:14,roll:0},sp:{p:8,y:12,r:8},hd:{y:0,p:0},lh:{x:20,y:100,z:50,az:90,el:-10,tt:0},rh:{x:-36,y:140,z:102,az:0,el:-10,tt:0,g:100},eb:{r:40,l:30},ll:{x:6,y:0,z:92,k:-10,ke:0,fp:0,fy:12,fr:0},rl:{x:-2,y:8,z:14,k:20,ke:0,fp:-50,fy:-25,fr:0}},
 {n:"フォロースルー",t:3.45,hip:{x:0,y:-17,z:64,yaw:10,pitch:30,roll:0},sp:{p:22,y:10,r:0},hd:{y:0,p:0},lh:{x:30,y:62,z:80,az:120,el:-20,tt:150},rh:{x:14,y:62,z:98,az:60,el:-30,tt:120,g:30},eb:{r:10,l:20},ll:{x:6,y:0,z:92,k:-15,ke:0,fp:0,fy:12,fr:0},rl:{x:-4,y:8,z:26,k:30,ke:0,fp:-40,fy:-25,fr:0}},
 {n:"戻り",t:4,hip:{x:0,y:-6,z:72,yaw:0,pitch:4,roll:0},sp:{p:4,y:0,r:0},hd:{y:0,p:0},lh:{x:14,y:120,z:96,az:0,el:0,tt:-20},rh:{x:-6,y:98,z:96,az:-60,el:40,tt:90,g:15},eb:{r:10,l:20},ll:{x:8,y:0,z:92,k:-8,ke:0,fp:0,fy:10,fr:0},rl:{x:-8,y:0,z:66,k:8,ke:0,fp:0,fy:-12,fr:0}}];
const LEG=[['x','左右（＋三塁側）',-40,60,'cm'],['y','高さ',-15,70,'cm'],['z','前後（＋投手側）',-60,110,'cm'],['k','ひざの向き',-180,180,'°'],['ke','ひざの上げ下げ',-40,80,'°'],['fp','つま先の上下',-170,90,'°'],['fy','つま先の向き',-120,120,'°'],['fr','足裏の向き',-60,60,'°']];
const HAND=[['x','左右（＋三塁側）',-60,60,'cm'],['y','高さ',0,200,'cm'],['z','前後（＋投手側）',-50,140,'cm'],['az','向き（＋一塁側）',-180,180,'°'],['el','向き（上下）',-90,90,'°'],['tt','指先の傾き',-180,180,'°']];
const PARTS=[
 ['hip','腰',[['x','左右（＋三塁側）',-40,40,'cm'],['y','高さ',-75,15,'cm'],['z','前後（＋投手側）',-30,100,'cm'],['yaw','回転（＋三塁側へ）',-120,120,'°'],['pitch','前かがみ',-20,60,'°'],['roll','傾き',-30,30,'°']]],
 ['sp','上半身',[['p','前かがみ',-20,70,'°'],['y','ひねり（＋三塁側へ）',-70,70,'°'],['r','傾き',-50,40,'°']]],
 ['hd','頭（目線の微調整）',[['y','左右',-40,40,'°'],['p','上下',-30,40,'°']]],
 ['lh','ミット（左手）',HAND],
 ['rh','右手',[...HAND,['g','握り（0開く〜100握る）',0,100,'']]],
 ['eb','ひじ',[['r','右ひじ（外へ上げる）',-60,100,'°'],['l','左ひじ（外へ上げる）',-60,100,'°']]],
 ['ll','左足',LEG],['rl','右足',LEG]];
const clone=o=>JSON.parse(JSON.stringify(o));
const okKeys=v=>{if(!(Array.isArray(v)&&v.length===DEF.length&&v.every((k,i)=>k&&k.n===DEF[i].n&&typeof k.t==='number'&&PARTS.every(([p])=>k[p]&&typeof k[p]==='object'))))return false;
 v.forEach((k,i)=>PARTS.forEach(([p,,F])=>F.forEach(([f])=>{if(typeof k[p][f]!=='number')k[p][f]=DEF[i][p][f]})));return true};   // 前の版のデータに無い値は基本の値で補う
let K;try{const v=JSON.parse(localStorage.getItem('cform_v3'));K=okKeys(v)?v:clone(DEF)}catch(e){K=clone(DEF)}
const save=()=>{try{localStorage.setItem('cform_v3',JSON.stringify(K))}catch(e){}};
const kIdx=n=>K.findIndex(k=>k.n===n);

/* ---------- 補間：値ごとの単調な3次補間（行き過ぎない）。手の位置だけは速さが途切れないよう前後の傾きの時間平均。MD はコマに上乗せする差分（コース・右手の位置） ---------- */
let MD=[];
let ENDHOLD=false,FRAME=null,BH=null;   // 捕るだけ／ワンバウンドなら捕球のコマで止める。フレーミングのずれ。右手に球を持っている時間
function sample(t){const ic=kIdx(CATCH),tc=K[ic].t,hold=ENDHOLD&&t>tc;const o=sample0(hold?tc:t);o.cw=1;
 if(FRAME&&t>tc){const u=clamp((t-tc-.04)/.14,0,1),s=u*u*(3-2*u);o.lh.x+=FRAME.x*s;o.lh.y+=FRAME.y*s}            // 捕ったあと、ミットをゾーンの内側へ少しだけ止める
 o.bh=0;if(BH){const a=clamp((t-BH[0])/.06,0,1),b=1-clamp((t-BH[1])/.05,0,1);o.bh=Math.min(a*a*(3-2*a),b)}       // 右手に球を握っている（指を球の握りに）
 return o}
function sample0(t){const n=K.length;
 const V=(j,p,k)=>{const d=MD[j];return K[j][p][k]+(d&&d[p]&&d[p][k]||0)};
 const at=j=>{const o={};for(const[p]of PARTS){o[p]={};for(const k in K[j][p])o[p][k]=V(j,p,k)}return o};
 if(t<=K[0].t)return at(0);if(t>=K[n-1].t)return at(n-1);
 let i=0;while(i<n-2&&t>=K[i+1].t)i++;
 const out={},h=K[i+1].t-K[i].t,u=(t-K[i].t)/h;
 const h00=2*u**3-3*u**2+1,h10=u**3-2*u**2+u,h01=-2*u**3+3*u**2,h11=u**3-u**2;
 const slope=(j,p,k)=>(V(j+1,p,k)-V(j,p,k))/(K[j+1].t-K[j].t);
 const cr=(a,b,ha,hb)=>{const m=(hb*a+ha*b)/(ha+hb);return a*b<=0?m:Math.sign(m)*Math.min(Math.abs(m),3*Math.abs(a),3*Math.abs(b))};
 const tan=(j,p,k)=>{if(j<=0||j>=n-1)return 0;const a=slope(j-1,p,k),b=slope(j,p,k);if((p==='lh'||p==='rh')&&'xyz'.includes(k))return cr(a,b,K[j].t-K[j-1].t,K[j+1].t-K[j].t);if(a*b<=0)return 0;return 2/(1/a+1/b)};
 for(const[p]of PARTS){out[p]={};for(const k in K[i][p])out[p][k]=h00*V(i,p,k)+h10*h*tan(i,p,k)+h01*V(i+1,p,k)+h11*h*tan(i+1,p,k)}
 return out}
