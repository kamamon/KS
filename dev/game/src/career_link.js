/* =====================================================================
   育成モード（高校球児編）とのつなぎ。
   育成モードのページが、この試合のページを match.html#career として枠の中で開く。準備ができたら cs-ready を送る。
   試合そのもの（イニング・打順・継投）は育成モードの側が進め、自分の出番だけを「場面」としてここへ送ってくる：
     cs-start {mode:'bat'：自分の1打席／'pit'：自分が投げる回（3アウトか交代まで）, inn・top（回と表裏）, outs, bases[一,二,三], score[自分,相手], ab（能力）, lv（相手の強さ）,
               打席＝ord（打順）／登板＝bat（相手の打順）, np0（ここまでの球数）, pleft（あと何球でスタミナ切れ）, pmax（投げられる球数）, ko（あと何点で交代）, lim（あと何点でサヨナラ負け）}
   終わったら cs-done {res, hold（結果の文字を見せておく時間 ms）}。途中でやめたら cs-quit。
     打席 res＝{k（K・BB・GO・FO・1B・2B・3B・HR）, runs（入った点）, outs（増えたアウト）, bases, at（打者の着いた塁。4＝生還、0＝アウト）}
     登板 res＝{outs, bases, runs, k, bb, h, np（この回の球数）, bf（打者の数）, log[[結果,点]…], pulled（'sta'＝スタミナ切れ／'ko'＝打ち込まれて交代）}
   能力の反映：ミート→ミートカーソルの手助けの大きさ／パワー→打球の速さ／走力→一塁までの時間／球速→球の速さ／制球→狙いからのずれ／変化球→回転数。
   スタミナの残りが1/4を切ると、球が遅くなり、ずれが大きくなる。相手の強さ→相手投手の球速・制球、相手打者の狙いとタイミングの正確さ・打球の速さ。
   制球（ab.ctl）：game.js の ctlAim。変化球（ars＝[{i:球種の番号, lv:変化量 1〜7, k:キレ 0〜5}…]。i＝0 はストレートのノビ）：投げられる球種と、球ごとの曲がり・速さ。
   フォーム（form＝{bat:{lift,sw,fin,st{…}}, pit:{slot,lift,twist,stride,tempo}}）：打席では自分の打撃フォーム、登板では自分の投球フォームで動く。
   フォームを決める画面：cs-form-open {kind:'bat'|'pit', form} で開き、cs-form {kind, form（やめたら null）} を返す。
   ===================================================================== */
const CSMODE=location.hash==='#career',PITCH0=PITCH.map(p=>Object.assign({},p)),PSEL0=PSEL.slice();
let csIdle=0;const csPost=m=>{try{window.parent.postMessage(m,'*')}catch(e){}};
function csReady(){GAME.over=true;csIdle=gt+3.6;
 try{g$('hintB').textContent='画面をなぞって黄色の輪を動かし、投げた瞬間に薄く出る所を目安に「打つ」。やさしさ・途中でやめるのは ≡ から';
  const st=document.createElement('style');st.textContent='#csSt{position:absolute;left:50%;top:92px;transform:translateX(-50%);display:none;align-items:center;gap:7px;font-size:12px;background:rgba(8,14,26,.6);padding:3px 10px;border-radius:999px;white-space:nowrap}#csSt div{width:84px;height:7px;border-radius:4px;background:rgba(255,255,255,.22);overflow:hidden}#csSt i{display:block;height:100%;width:100%;background:#34d399}#csSt b{font-variant-numeric:tabular-nums}#ovl{z-index:6}#g.op #who{border-radius:12px;text-align:center;line-height:1.35}#who small{display:block;font-size:12px}#who small b{color:#fde68a}#g.op #csSt{top:112px}#g.op #csMx{top:136px}.opT{width:100%;border-collapse:collapse;font-size:12px;margin:6px 0 2px;font-variant-numeric:tabular-nums}.opT th{font-weight:400;opacity:.75;font-size:11px;padding:2px 3px}.opT td{padding:2px 3px;text-align:center;border-top:1px solid rgba(255,255,255,.14)}.opT td:first-child,.opT th:first-child{text-align:left}.opT tr.cur td{background:rgba(250,204,21,.2);font-weight:700}.opP{font-size:12px;opacity:.9;margin:4px 0;line-height:1.5}#csMx{position:absolute;left:50%;top:116px;transform:translateX(-50%);display:none;font-size:11px;background:rgba(8,14,26,.5);padding:2px 9px;border-radius:999px;white-space:nowrap;font-variant-numeric:tabular-nums}#g.lh #ctlPit .bigbtn{right:auto;left:14px}#g.lh #pts{margin-right:0;justify-content:flex-end}#g.lh #gridW{margin-left:auto}#g.lh #relR,#g.lh #relT{right:auto;left:14px}#g.lh #fullB{right:auto;left:118px}#g.lh #spdL{right:auto;left:104px}#g.dr #fullB,#g.dr #spdL{display:none}#bpS{position:absolute;left:8px;top:8px;display:none;background:rgba(8,14,26,.72);border-radius:12px;padding:7px 12px;font-size:12px;line-height:1.45;backdrop-filter:blur(4px)}#bpS b{font-size:17px;font-variant-numeric:tabular-nums}#bpS i{font-style:normal;opacity:.8}#g.bp #sb,#g.dr #sb{display:none}#g.bp #bpS,#g.dr #bpS{display:block}#g.dr #pts,#g.dr #grid,#g.dr #gridL,#g.dr #gridW{display:none}#g.run #ctlPit{display:none}#ctlRun{position:absolute;left:0;right:0;bottom:0;height:0;display:none}#ctlRun.on{display:block}#ctlRun .bigbtn{position:absolute;bottom:calc(16px + env(safe-area-inset-bottom));width:104px;height:104px;font-size:22px}#runL{left:14px}#runR{right:14px}#runS{left:50%;margin-left:-48px;width:96px!important;height:96px!important;display:none;background:radial-gradient(circle at 35% 30%,#fff,#ffd34d)}#runS.on{display:block}#runSR{position:absolute;left:50%;margin-left:-48px;bottom:calc(16px + env(safe-area-inset-bottom));width:96px;height:96px;border-radius:50%;border:5px solid #fff;box-sizing:border-box;pointer-events:none;opacity:0;box-shadow:0 0 8px rgba(0,0,0,.55)}#runG{position:absolute;left:14px;right:14px;bottom:calc(136px + env(safe-area-inset-bottom));height:16px;border-radius:9px;background:rgba(8,14,26,.72);overflow:hidden}#runG i{position:absolute;top:0;bottom:0;background:rgba(52,211,153,.75)}#runG b{position:absolute;top:-2px;bottom:-2px;width:5px;margin-left:-2px;background:#fff;border-radius:3px;box-shadow:0 0 4px #000}#runT{position:absolute;left:0;right:0;bottom:calc(158px + env(safe-area-inset-bottom));text-align:center;font:800 14px "Noto Sans JP",system-ui;text-shadow:0 2px 6px #000}#runP{position:absolute;left:14px;right:14px;bottom:calc(126px + env(safe-area-inset-bottom));height:5px;border-radius:3px;background:rgba(8,14,26,.6);overflow:hidden}#runP u{display:block;height:100%;background:#fbbf24;width:100%}#ctlRun .bigbtn.hit{filter:brightness(1.25)}#g.bp #pts,#g.bp #grid{pointer-events:none}#g.bp #pts button:not(.sel){opacity:.45}.bpR{font-size:30px;font-weight:900;margin:2px 0 6px}.bpR small{font-size:14px;font-weight:700;margin-left:6px}.bpL{display:grid;grid-template-columns:auto auto;gap:3px 14px;justify-content:center;margin:8px 0;font-size:14px}.bpL b{text-align:right;font-variant-numeric:tabular-nums}#g.lh #gridL{text-align:right;margin:0 2px 3px 0}';document.head.appendChild(st);
  const d=document.createElement('div');d.id='csSt';d.innerHTML='<span>スタミナ</span><div><i></i></div><b></b>';G$.appendChild(d);
  const b=document.createElement('div');b.id='bpS';G$.appendChild(b);const m=document.createElement('div');m.id='csMx';G$.appendChild(m)}catch(e){}
 say('育成モード','試合の準備ができました',3);csPost({type:'cs-ready'})}
// 打撃の手助け。試合（CS.op あり）では一定で、ミートの差は「当てやすさ」（game.js の easeOf）で出す。練習のフリー打撃では、自分のミートと相手の強さの差で決まる（m＝0 相手が40上 〜 .5 同じ 〜 1 自分が40上）：輪の大きさ、輪の中の球へ狙いを寄せる割合、タイミングのずれを減らす割合
function csAS(){if(CS.asK!==AK){const b=ASSIST[AK],m=CS.op?.5:clamp(.5+((CS.ab.con||40)-CS.lv)/80,0,1);CS.asK=AK;CS.as=Object.assign({},b,{ar:b.ar*(.8+.4*m),ap:Math.min(.9,b.ap*(.7+.6*m)),te:Math.min(.95,b.te*(.8+.4*m)),tm:b.tm*(.8+.5*m)})}return CS.as}
const csFat=()=>{const s=(CS.pleft-CS.np)/Math.max(1,CS.pmax);return s<.25?(.25-Math.max(0,s))/.25:0};   // 疲れ 0〜1
// 球の速さ・曲がりと、相手打者の正確さを決める。
// 自分の球種（CS.pl）：変化量 lv で曲がりの大きさ（回転の効き・回転数・軸）、キレ k で回転数と球速が少し上がる。フォークとチェンジアップは回転を減らすほど落ちる。ストレートの k はノビ（回転数）。腕の角度（CS.tilt）で回転の軸が傾く。
// 相手打者は、相手の強さ lv と自分の投手としての力 pr（球速・制球・変化球。疲れると下がる）の差 d で決まる：ce＝狙いとタイミングのずれの倍率、cpf＝打球の速さの倍率。
// これに、1球ごとの球威（リリースの出来と、球速が相手にとってどれだけ速いか。game.js の stuffOf）が掛かる。
// 同じ強さ（d＝0）で、リリースがふつうに合えば9回あたり3〜4点、押さない球（棒球）ばかりだと7〜8点。被本塁打は、相手がいくら強くても1打席あたり2%ほどまで（simPitCS で測った）
function csSpeed(){const pit=CS.mode==='pit',fa=pit?csFat():0,sp=CS.f*(1-.06*fa),fb=PITCH0[0];
 PITCH.forEach((p,i)=>{const b=PITCH0[i],a=pit&&CS.pl?CS.pl[i]:null;let kmh=b.kmh,rpm=b.rpm,eff=b.eff,pos=b.pos;
  if(a){const k=a.k||0,m=.15+.133*a.lv;
   if(i===0){rpm*=1+.025*k;eff=Math.min(100,eff+k)}
   else{if(i===1){pos=b.pos*Math.min(1.25,m*1.15);rpm=fb.rpm-(fb.rpm-b.rpm)*m}
    else if(i===5)rpm=2300-(2300-b.rpm)*m-25*k;
    else if(i===6){rpm=2150-(2150-b.rpm)*m-25*k;kmh=fb.kmh*(.95-(.95-b.kmh/fb.kmh)*m)}
    else eff=Math.min(98,b.eff*m);
    if(i<=4)rpm*=1+.03*k;kmh*=1+.006*k}}
  p.kmh=kmh*sp;p.rpm=rpm*(a||!pit?1:CS.bf2);p.eff=eff;p.pos=pos+(pit?CS.tilt:0)});
 if(pit){const d=CS.lv-(CS.pr-8*fa);CS.ce=clamp(d>=0?.61-d*.006:.61-d*.0115,.4,1.5);CS.cpf=(CS.ob?1:clamp(.96+d*.0015,.86,.975))*(1+.2*(1-sp))}}   // 遅い球は当たっても飛びにくいので、そのぶんを打球の速さで戻す（球の遅い投手が得をしないように）
// 投げられる球種のボタンを作り直す（list が無ければ、もとの球種）
function csPits(list){PSEL.length=0;if(!list){PSEL.push(...PSEL0);if(CS)CS.pl=CS.pq=null}
 else{CS.pl={0:{lv:0,k:0}};CS.pq={};PSEL.push(0);for(const a of list){const i=a.i|0;if(i===0)CS.pl[0].k=clamp(a.k|0,0,5);else if(a.lv>0&&PITCH0[i]&&!CS.pl[i]){PSEL.push(i);CS.pl[i]={lv:clamp(a.lv|0,1,7),k:clamp(a.k|0,0,5)}}}
  for(const i in CS.pl)CS.pq[i]=+i===0?1+.03*CS.pl[i].k:.75+.05*CS.pl[i].lv+.04*CS.pl[i].k}
 g$('pts').innerHTML=PSEL.map(i=>`<button data-i="${i}">${PITCH[i].n}</button>`).join('');selPT=0;syncPit()}
/* ----- フォーム・利き腕 ----- */
const PKEYS0=JSON.parse(JSON.stringify(PKEYS)),PFORM0={slot:0,lift:0,twist:0,stride:0,tempo:0,glove:0,tb:0,pause:0,start:'set'},BFORM0={lift:1,sw:1,fin:0,st:{}};
const kq=(n,t,o)=>Object.assign({n,t},JSON.parse(JSON.stringify(o)));
// 振りかぶる投げ方の出だし（本塁を向いて立つ → 一歩引いて腕を上げる → 軸足を入れて横向きになる）。そのあと「足上げ頂点」につながる
const WIND={
 w0:{hip:{x:-8,y:-2,z:0,yaw:80,pitch:3,roll:0},sp:{p:4,y:0,r:0},hd:{y:6,p:0},ra:{az:26,el:-52,f:112,rot:-45,pr:10},rh:{p:15,y:0},la:{az:-26,el:-52,f:112,rot:-45,pr:10},lh:{p:15,y:0},ll:{x:-22,y:0,z:-24,k:-78,fp:0,fy:78,fr:0},rl:{x:-4,y:0,z:0,k:-78,fp:0,fy:72,fr:0}},
 w1:{hip:{x:-20,y:-3,z:-4,yaw:76,pitch:0,roll:0},sp:{p:-5,y:0,r:0},hd:{y:8,p:6},ra:{az:11,el:75,f:45,rot:50,pr:10},rh:{p:10,y:0},la:{az:-11,el:75,f:45,rot:50,pr:10},lh:{p:10,y:0},ll:{x:-50,y:0,z:-20,k:-70,fp:0,fy:70,fr:0},rl:{x:-4,y:0,z:0,k:-70,fp:0,fy:72,fr:0}},
 n1:{hip:{x:-16,y:-3,z:-3,yaw:76,pitch:2,roll:0},sp:{p:2,y:0,r:0},hd:{y:8,p:0},ra:{az:26,el:-46,f:114,rot:-45,pr:10},rh:{p:15,y:0},la:{az:-26,el:-46,f:114,rot:-45,pr:10},lh:{p:15,y:0},ll:{x:-44,y:0,z:-20,k:-70,fp:0,fy:70,fr:0},rl:{x:-4,y:0,z:0,k:-70,fp:0,fy:72,fr:0}},
 w2:{hip:{x:-5,y:-2,z:0,yaw:22,pitch:2,roll:0},sp:{p:4,y:-2,r:0},hd:{y:62,p:2},ra:{az:28,el:-50,f:104,rot:-45,pr:10},rh:{p:15,y:0},la:{az:-28,el:-50,f:104,rot:-45,pr:10},lh:{p:15,y:0},ll:{x:-6,y:12,z:-2,k:-20,fp:-12,fy:20,fr:0},rl:{x:-4,y:0,z:0,k:0,fp:0,fy:8,fr:0}}};
// アンダースロー（slot −60 より下）で足していく差。SUB[コマ][部位]{値}。ひざを深く折り、上体を横へ倒し、腕を腰より下から振る
let SUB={"着地直前":{hip:{y:-8,pitch:6},sp:{p:8,r:-10},ra:{el:-22,az:-16,f:-14,rot:-30}},"着地":{hip:{y:-18,pitch:14,roll:0},sp:{p:14,r:-24},ra:{az:-70,el:-38,f:-18,rot:-39},hd:{p:-12}},"しなり":{hip:{y:-32,pitch:20},sp:{p:16,r:-40},ra:{az:-51,el:-25,f:-18,rot:-81},hd:{p:-24},rl:{y:-4}},"リリース":{hip:{y:-37,pitch:22},sp:{p:16,r:-46},ra:{az:-27,el:20,f:-1,rot:-35},hd:{p:-30},rl:{y:-6}},"振り抜き":{hip:{y:-26,pitch:10},sp:{p:8,r:-20},ra:{el:30,az:-10},hd:{p:-12}},"右足を払う":{hip:{y:-12,pitch:2},sp:{p:2,r:-8}}};   // 手の位置の目標（リリースで地面から約30cm、体の横50cm）に合わせて探した値（/tmp/aptools/subfit.py）
// 投球フォーム：もとのコマ（スリークォーター・セットポジション）に差を足して作り直す。
// slot 腕の角度（−100 アンダー、−60 サイド、0 スリークォーター、+60 オーバー）／lift 足の上げ方（−100〜+100）／twist 体のひねり（0〜100）／stride 踏み出しの幅（−15〜+12 cm）／tempo 足を下ろすまでの間（−25〜+40 %）
// glove グラブの位置（−100 低く〜+100 高く）／tb テイクバック（−100 小さく〜+100 大きく）／pause 上げた足を止める間（0〜40＝0.4秒）／start 構え（set セットポジション、wind ワインドアップ、nowind ノーワインドアップ）
function pitchForm(F){F=Object.assign({},PFORM0,F||{});const s0=clamp(+F.slot||0,-100,60)/100,s=Math.max(s0,-.6),u=Math.max(0,-s0-.6)/.4,li=clamp(+F.lift||0,-100,100)/100,tw=clamp(+F.twist||0,0,100)/100,sd=clamp(+F.stride||0,-15,12),tp=1+clamp(+F.tempo||0,-25,40)/100,
  gl=clamp(+F.glove||0,-100,100)/100,tb=clamp(+F.tb||0,-100,100)/100,pa=clamp(+F.pause||0,0,40)/100;
 let K=JSON.parse(JSON.stringify(PKEYS0));const ix=n=>K.findIndex(k=>k.n===n),add=(n,part,o,w)=>{const k=K[ix(n)][part];for(const a in o)k[a]+=o[a]*(w==null?1:w)};
 // 腕の角度（サイドまで）
 add('着地','ra',{el:20*s});add('しなり','ra',{el:30*s});add('リリース','ra',{el:42*s});add('振り抜き','ra',{el:12*s});
 for(const[n,w]of[['着地',.3],['しなり',.8],['リリース',1],['振り抜き',.7],['右足を払う',.3]])add(n,'sp',{r:PSR*s,p:-6*s},w);
 // アンダースロー
 if(u>0)for(const n in SUB)for(const part in SUB[n])add(n,part,SUB[n][part],u);
 // 足の上げ方・体のひねり・踏み出し
 add('足上げ開始','ll',{y:6*li});add('足上げ頂点','ll',{y:22*li,z:8*li,k:8*li});add('真下に下ろす','ll',{y:6*li});
 add('足上げ開始','hip',{yaw:-12*tw});add('足上げ頂点','hip',{yaw:-45*tw});add('足上げ頂点','sp',{y:-14*tw});add('真下に下ろす','hip',{yaw:-30*tw});add('真下に下ろす','sp',{y:-10*tw});
 for(const n of['着地直前','着地','しなり','リリース','振り抜き','右足を払う','フィニッシュ']){add(n,'ll',{x:sd});add(n,'hip',{x:sd*.6});add(n,'rl',{x:sd*.5})}
 // グラブの位置（ボールを持つ手も一緒に動く）
 for(const[n,w]of[['セット',1],['足上げ開始',1],['足上げ頂点',1],['真下に下ろす',.6]])for(const a of['la','ra'])add(n,a,{el:(gl>0?30:24)*gl,f:(gl>0?16:-22)*gl},w);
 // テイクバック：大きく＝腕を伸ばして後ろへ大きく引く／小さく＝ひじをたたんで体の近くを通す
 add('かかと跳ね上げ','ra',tb>0?{az:16*tb,el:8*tb,f:-12*tb}:{az:32*tb,el:-14*tb,f:-58*tb});add('着地直前','ra',tb>0?{az:14*tb,el:8*tb,f:-28*tb}:{az:14*tb,el:-6*tb,f:-24*tb});
 // 構え：振りかぶる投げ方は、出だしのコマを差しかえる
 if(F.start==='wind'||F.start==='nowind'){const wd=F.start==='wind',i2=ix('足上げ頂点'),t2=K[i2].t,sh=(wd?1.75:1.42)-t2;K=K.slice(i2);for(const k of K)k.t+=sh;
  const w0=kq('正面で構える',0,WIND.w0),w1=kq(wd?'振りかぶる':'一歩引く',wd?.75:.55,wd?WIND.w1:WIND.n1),w2=kq('軸足を入れる',wd?1.25:.95,WIND.w2);
  for(const k of[w0,w1,w2])for(const a of['la','ra']){k[a].el+=(gl>0?30:24)*gl*(k===w1&&wd?0:1);k[a].f+=(gl>0?16:-22)*gl*(k===w1&&wd?0:1)}
  K=[w0,w1,w2].concat(K)}
 // 上げた足を止める間
 if(pa>0){const i=ix('足上げ頂点'),c=JSON.parse(JSON.stringify(K[i]));c.n='足を止める';for(let j=i+1;j<K.length;j++)K[j].t+=pa;c.t=K[i].t+pa;K.splice(i+1,0,c)}
 // 間：足を下ろすまでをゆっくり／速く
 {const i3=ix('真下に下ろす'),t3=K[i3].t,dt=t3*(tp-1);K.forEach((k,i)=>{k.t=i<=i3?k.t*tp:k.t+dt})}
 PKEYS.length=0;PKEYS.push(...K);PREL=K[ix('リリース')].t;
 return s0<0?-s0*45:-s0*25}   // 返り値：回転の軸の傾き（横・下から投げるほど横回転が増える）
let PSR=14;   // 腕を上げるほど体をグラブ側へ傾ける量（確かめて決めた）
// 打撃フォームの追加の調整（打撃フォーム工房の構えの調整に足す分）
const BEXTRA=[['ben','上体の前かがみ',-8,16,v=>v?(v>0?'深く ':'起こす ')+Math.abs(v)+'°':'標準'],['tw','肩の入れ方',0,25,v=>v?'深く '+v+'°':'標準'],['hx','頭の位置',-8,8,v=>v?(v>0?'投手寄り ':'捕手寄り ')+Math.abs(v)+'cm':'標準']];
function stanceMD2(){const b=sv('ben'),t=sv('tw'),h=sv('hx');if(b)for(const[ki,w]of[[0,1],[1,1],[2,1],[3,1],[4,.8],[5,.4]])addD(MD[ki],{sp:{p:b*.7},hip:{pitch:b*.3}},w);
 if(t)for(const[ki,w]of[[0,.4],[1,.7],[2,1],[3,1],[4,.8]])addD(MD[ki],{sp:{y:-t},hip:{yaw:-t*.25}},w);if(h)for(const[ki,w]of[[0,1],[1,1],[2,1],[3,.7],[4,.4]])addD(MD[ki],{hip:{x:h*.6},sp:{r:h*.9}},w)}
function setBatForm(f){f=f||BFORM0;ST.lift=[0,1,2,3].includes(f.lift)?f.lift:1;ST.sw=[0,1,2].includes(f.sw)?f.sw:1;ST.fin=f.fin?1:0;ST.st={};
 for(const[k,,mn,mx]of STANCE.concat(BEXTRA))if(f.st&&typeof f.st[k]==='number'&&isFinite(f.st[k]))ST.st[k]=clamp(f.st[k],mn,mx);
 placeBatter();ROOT.position.set(BX*ST.bat,GY,BZ);ROOT.scale.z=ST.bat;ROOT.updateMatrixWorld(true)}
// 利き腕：打者（1 右打ち／−1 左打ち）、投手（1 右投げ／−1 左投げ）。どちらも鏡に映した形で立つ。投手は軸足がプレートに触れる位置に置き直す
function setHands(bat,ph){bat=bat===-1?-1:1;ph=ph===-1?-1:1;if(ST.bat!==bat){ST.bat=bat;ROOT.position.set(BX*bat,GY,BZ);ROOT.scale.z=bat;ROOT.updateMatrixWorld(true)}
 if(ST.ph!==ph||!setHands.done){setHands.done=1;ST.ph=ph;const save=PKEYS.slice(),rel=PREL;PKEYS.length=0;PKEYS.push(...PKEYS0);calibP();PKEYS.length=0;PKEYS.push(...save);PREL=rel}}
// 画面の上の見出し：打席なら相手投手、登板なら打者の名前。ライバルとの対決は名前を出す
/* 相手の能力（育成側から来る。無ければ相手の強さ lv から作る）：打者9人 ob＝{n,con,pow,spd}、投手 op＝{kmh 球速,ctl,brk}。
   画面には、いまの相手の能力と、当てやすさ（登板：ふだん出るストレート＝最高球速より5km/hほど下の目安／打席：相手のストレート）を出す */
const OSL=[3,1,6,8,5,0,-3,-5,-7],csEsc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const csOb=(a,lv,bn)=>OSL.map((d,i)=>{const x=a&&a[i]||{},v=(q,z)=>clamp(q==null||isNaN(+q)?z:+q,1,99);return{n:x.n||bn&&bn[i]||'',con:v(x.con,lv+8+d),pow:v(x.pow,lv+d),spd:v(x.spd,lv)}}),
 csOp=(x,lv)=>{x=x||{};const v=(q,z)=>clamp(q==null||isNaN(+q)?z:+q,1,99),brk=v(x.brk,lv);return{kmh:clamp(+x.kmh||110+lv*.38,95,165),ctl:v(x.ctl,lv),brk,bq:1.5+(brk-50)*.1}};
const csEzNow=()=>{if(!CS||CS.dr||CS.bp)return null;if(CS.op)return easeOf(CS.con,PITCH[0].kmh);const B=csBat();return B?easeOf(B.con-(CS.cadj||0),PITCH[0].kmh-5):null},pct=v=>Math.round(clamp(v,.01,.99)*100);
function csOpp(){if(!CS||CS.dr||CS.bp)return'';const e=csEzNow(),r=(l,v)=>`${l}<b>${RK(v)}</b>`;
 if(CS.op)return`<small><b>${Math.round(PITCH[0].kmh)}</b>km/h ${r('制球',CS.op.ctl)} ${r('変化球',CS.op.brk)}　当てやすさ <b>${pct(e)}%</b></small>`;
 const B=csBat();return B?`<small>${r('ミート',B.con)} ${r('パワー',B.pow)} ${r('走力',B.spd)}　当てやすさ <b>${pct(e)}%</b></small>`:''}
function csOppList(){if(!CS||CS.dr||CS.bp)return'';
 if(CS.op)return`<p class="opP">相手の投手${CS.pn?' '+csEsc(CS.pn):''}：ストレート <b>${Math.round(PITCH[0].kmh)}</b>km/h・制球 <b>${RK(CS.op.ctl)}</b>・変化球 <b>${RK(CS.op.brk)}</b><br>あなたのミート <b>${RK(CS.ab.con||0)}</b>・パワー <b>${RK(CS.ab.pow||0)}</b>　当てやすさ <b>${pct(csEzNow())}%</b></p>`;
 if(!CS.ob)return'';const v=PITCH[0].kmh-5,cur=GAME.bat[0]%9;
 return`<table class="opT"><tr><th>相手の打線</th><th>ミート</th><th>パワー</th><th>走力</th><th>当てやすさ</th></tr>${CS.ob.map((b,i)=>`<tr class="${i===cur?'cur':''}"><td>${i+1} ${csEsc(b.n)}</td><td>${RK(b.con)}</td><td>${RK(b.pow)}</td><td>${RK(b.spd)}</td><td>${pct(easeOf(b.con-(CS.cadj||0),v))}%</td></tr>`).join('')}</table><p class="opP">当てやすさ＝ストレート（いま約${Math.round(v)}km/h）を振ったときに当たる確率の目安。速い球・いいコース・いいリリースほど下がる。</p>`}
const csRv=()=>!!(CS&&CS.rv&&CS.mode==='pit'&&GAME.bat[0]%9===CS.rv.slot),
 csWho=()=>CS.dr?drWho():CS.bp?bpWho():CS.mode==='bat'?CS.label+'　'+(CS.duel?CS.duel+'との対決':'あなたの打席'+(CS.pn?'（投手 '+CS.pn+'）':'')):CS.label+'　'+(csRv()?CS.rv.name+'との対決':(GAME.bat[0]%9+1)+'番'+(CS.bn?' '+CS.bn[GAME.bat[0]%9]:'打者'));
// 試合で最初の場面：球場を見せてから、いつもの視点へ下りる（画面にさわると飛ばせる）。打席はホームの後ろの高い所から外野とスコアボード、登板は外野寄りの高い所から内野の客席
function csIntro(pit){INTRO=pit?{t0:performance.now(),dur:3000,p:new V3(-9*ST.ph,GY+15,HB.z+46),p2:new V3(-7*ST.ph,GY+12,HB.z+40),l:new V3(0,GY+7,HB.z-16),f:50}:{t0:performance.now(),dur:3000,p:new V3(0,GY+7.5,HB.z-11),p2:new V3(0,GY+9,HB.z-9),l:new V3(0,GY+17,HB.z+125),f:46}}
addEventListener('pointerdown',()=>{if(INTRO&&performance.now()-INTRO.t0>300)INTRO.t0=performance.now()-INTRO.dur*.42},true);
function csHud(){const e=g$('csSt'),mx=g$('csMx');if(!e)return;const on=!!CS&&CS.mode==='pit'&&!CS.bp&&!CS.dr;e.style.display=on?'flex':'none';if(mx){mx.style.display=on?'block':'none';if(on)mx.textContent=`最高球速 ${Math.round(maxKmh())}km/h・出やすさ ${maxMark()}`}if(!on)return;
 const s=clamp((CS.pleft-CS.np)/Math.max(1,CS.pmax),0,1),b=e.querySelector('i');b.style.width=Math.round(s*100)+'%';b.style.background=s<.12?'#ef4444':s<.25?'#f59e0b':'#34d399';e.querySelector('b').textContent=(CS.np0+CS.np)+'球'}
// 振りかぶる投げ方でも、一塁か二塁に走者がいればセットポジションで投げる
function csStartForm(f,bases){if(!f||!f.start||f.start==='set')return f;const on=bases?(bases[0]||bases[1]):(GAME.bases[0]||GAME.bases[1]);return on?Object.assign({},f,{start:'set'}):f}
function csPitch(){if(CS.pform&&CS.pform.start&&CS.pform.start!=='set'){CS.tilt=pitchForm(csStartForm(CS.pform));applySetP()}csSpeed();CS.np++;csHud()}   // 自分が1球投げるたび
function csBatHand(){if(CS&&CS.mode==='pit'&&CS.obh){const b=CS.obh[GAME.bat[0]%9]===-1?-1:1;if(b!==ST.bat){setHands(b,ST.ph);RUN1=4.25-(b<0?.12:0)}}}
function csClear(){for(const R of RIGS){R.busy=false;R.run=null;R.thru=null;R.sl=null;R.A=null;R.fn=null;R.rig.show(false)}GAME.bases=[null,null,null]}
function csStart(c){const ab=c.ab||{},lv=c.lv||50,bp=c.mode==='bp',dk=DRN[c.mode]?c.mode:null,pit=c.mode==='pit'||bp||!!dk&&dk!=='cage',top=c.top!==false,sc=c.score||[0,0],fm=c.form||{},game=!bp&&!dk,op=game&&!pit?csOp(c.op,lv):null,ob=game&&pit?csOb(c.ob,lv,c.bn):null,cadj=clamp(+c.cadj||0,-20,20);if(FE)feClose();showMenu(false);csClear();
 const hd=c.hand||{};setHands(pit?(hd.obh?hd.obh[(c.bat|0)%9]:1):hd.bat,hd.ph);setBatForm(pit?null:fm.bat);const tilt=pitchForm(pit?csStartForm(fm.pit,c.bases):null);   // 打席：自分の打撃フォームと、ふつうの投手。登板：自分の投球フォームと、ふつうの打者
 Object.assign(GAME,{inn:c.inn||1,top,score:[sc[1]||0,sc[0]||0],balls:0,strikes:0,outs:clamp(c.outs|0,0,2),over:false,bat:[pit?(c.bat|0):0,pit?0:Math.max(0,(c.ord|0)-1)],nInn:99,uFirst:pit?(top?0:1):(top?1:0)});
 // pf：自分の打球の速さの倍率。試合の打席（op あり）ではパワーで決まる（遅い球は飛びにくいぶんを戻す）
 CS={mode:pit?'pit':'bat',outs0:GAME.outs,cur:null,rbi:0,at:0,runs:0,k:0,h:0,bb:0,bf:0,np:0,log:[],np0:c.np0|0,pleft:c.pleft==null?999:c.pleft,pmax:c.pmax||100,ko:c.ko||99,lim:c.lim||99,label:c.label||'試合',lv,ab,asK:null,as:null,op,ob,cadj,con:clamp((ab.con||40)+cadj,1,99),
  pf:op?POWF(ab.pow||40)*(1+.2*(1-op.kmh/148)):(p=>p<=40?.8+p*.0026:.904+(p-40)*.0006)(clamp(ab.pow||40,0,99))*(pit?1:1-clamp((lv-50)*.0014,-.03,.06)),cpf:1,ce:1,ct:pit?.62:1,tilt:pit?tilt:0,pl:null,pq:null,ctl:pit?(ab.ctl==null?50:ab.ctl)+(c.ctlUp||0):62,bn:pit&&c.bn||null,pn:c.pn||'',duel:c.duel||'',rv:pit&&c.rv||null,sb:c.sb||null,pform:pit?fm.pit||null:null,obh:pit&&hd.obh||null,octl:clamp((op?op.ctl:lv)*.9+12,25,92),pr:((ab.vel||40)*1.2+(ab.ctl||40)+(ab.brk||40))/3.2,sig0:pit?clamp(.085-(ab.ctl||40)*.0007,.03,.08):.04,sig:.04,
  f:pit?clamp((+c.vmax||108+(ab.vel||40)*.62)/148,.8,1.1):op?op.kmh/148:clamp(.8+lv*.0028,.84,1.04),cnd:c.cnd?{body:clamp(+c.cnd.body||0,.05,1),form:clamp(+c.cnd.form||0,.05,1.3)}:null,bf2:pit?clamp(.72+(ab.brk||40)*.0038,.75,1.05):1};
 if(dk)CS.dr=drNew(dk,c);
 if(bp)CS.bp={n:clamp(c.n|0||10,3,30),i:0,th:BPC[c.theme]?c.theme:'ctl',sc:0,top:0,streak:0,best:0,nP:0,nG:0,nHit:0,req:null,flash:0,log:[]};
 csPits(pit&&c.ars?c.ars:null);csSpeed();RUN1=pit?4.25:clamp(4.6-(ab.spd||40)*.008,3.85,4.45)-(ST.bat<0?.12:0);   // 左打ちは一塁が近い
 const F=aimFrom(0,0,(ZT+ZB)/2,pitchP0());uLa=tAtZ(F.sim.pts,DT,BZ+XC0)-(tIm-tLa)-.03;PIT=null;PLAY=null;model.visible=true;if(PMODEL)PMODEL.visible=true;
 const on=[];(c.bases||[]).forEach((x,i)=>{if(x){const R=freeRig();if(R){GAME.bases[i]=R;standOn(R,i+1);on.push(i+1)}}});
 G$.classList.toggle('lh',pit&&ST.ph<0);   // 左投げは、球種とコースを右、「投げる」を左に置く（選手が左に映るため）
 setPark(c.park);G$.classList.toggle('bp',bp);G$.classList.toggle('dr',!!dk);G$.classList.toggle('op',!!(op||ob));gridDot(null);FULL=false;spdShow(null);if(bp){bpStart();return}if(dk){drStart();return}
 if(c.intro)csIntro(pit);MODE='ready';prepPitch();hud();csHud();
 const open1=()=>{if(pit&&relHint())return;say(`${GAME.inn}回${top?'表':'裏'}`,(pit?(csRv()?CS.rv.name+'との対決　':'あなたが投げる　'):(CS.duel?CS.duel+'との対決　':'あなたの打席　'))+['ノーアウト','1アウト','2アウト'][GAME.outs]+(on.length?'・走者 '+on.map(b=>b+'塁').join(' '):'・走者なし'),2.2)};
 if(INTRO){const me=CS;say(PARKS[PARK.cur].n,(CS.sb?CS.sb.n[0]+' − '+CS.sb.n[1]+'　':'')+CS.label,2.3);setTimeout(()=>{if(CS===me)open1()},INTRO.dur-200)}else open1()}
// 1打席の結果（打球が飛んだプレーの終わり、四球、三振）
function csPlay(k,runs){if(CS.mode==='bat'){CS.cur=k;CS.rbi+=runs;const m=PLAY&&PLAY.moves&&PLAY.moves.find(m=>m.from===0);CS.at=m&&!(m.opt&&m.opt.out)?m.to:0}
 else{CS.bf++;CS.runs+=runs;CS.log.push([k,runs]);if(k==='K')CS.k++;else if(k==='BB')CS.bb++;else if(k!=='GO'&&k!=='FO')CS.h++}}
// 次の打者へ進む前：打席ならここで終わり。登板なら、サヨナラ・スタミナ切れ・失点で交代かどうかを見る
function csNext(){if(CS.mode==='bat'){csDone();return true}
 if(GAME.outs>=3)return false;
 if(CS.runs>=CS.lim){csDone();return true}
 const why=CS.pleft-CS.np<=0?'sta':CS.runs>=CS.ko?'ko':null;if(why){csDone(false,why);return true}csBatHand();if(csRv())say(CS.rv.name+'との対決','ライバルが打席に入る',2);return false}
function csInning(){csDone(false,null,3)}
function csDone(quit,pulled,o3){const c=CS,bases=GAME.bases.map(b=>b?1:0),outs=o3||GAME.outs;
 const res=c.dr?(quit?null:drRes(c.dr)):c.bp?(quit?null:bpRes(c.bp)):c.mode==='bat'?(quit?null:{mode:'bat',k:c.cur||'GO',runs:c.rbi,outs:Math.max(0,outs-c.outs0),bases,at:c.at}):{mode:'pit',outs:Math.min(3,outs),bases,runs:c.runs,k:c.k,bb:c.bb,h:c.h,np:c.np,bf:c.bf,log:c.log,pulled:pulled||null};
 csClear();PITCH.forEach((p,i)=>Object.assign(p,PITCH0[i]));RUN1=4.25;
 if(c.dr)drClean(c.dr);CS=null;G$.classList.remove('lh','bp','dr','op');g$('gridL').textContent='コース（投手から見て）';if(BPM)BPM.g.visible=BPM.t.visible=false;csPits(null);setHands(1,1);setBatForm(null);pitchForm(null);PIT=null;PLAY=null;GAME.over=true;MODE='title';csIdle=gt+3.6;showMenu(false);hud();csHud();
 if(pulled)say('投手交代',pulled==='sta'?'スタミナが切れた':'監督がベンチから出てきた',2.6);else if(quit)say('おまかせに切り替え',c.bp||c.dr?'練習の画面に戻ります':'試合の画面に戻ります',2);
 csPost({type:quit?'cs-quit':'cs-done',res,hold:pulled?2300:quit||c.bp||c.dr?300:c.mode==='bat'?600:900})}
function csMenu(c){if(CS.dr){drMenu(c);return}
 if(CS.bp){c.innerHTML=`<h2>投げ込み</h2><p>${CS.bp.i}／${CS.bp.n}球　${CS.bp.sc}点</p><p style="font-size:13px;opacity:.85">「投げる」のあと、白い輪がボタンに重なる瞬間にもう一度押す。合うほど球が走り、的に集まる。</p><div class="row"><button class="go" id="backB">続ける</button><button id="quitB">やめる（練習はおまかせ）</button></div>`;g$('backB').onclick=()=>showMenu(false);g$('quitB').onclick=()=>csDone(true);g$('ovl').classList.add('on');return}
 c.innerHTML=`<h2>${CS.label}</h2><p>${GAME.inn}回${GAME.top?'表':'裏'}　${CS.mode==='bat'?'あなたの打席':`あなたは投手・${CS.np0+CS.np}球`}</p>${csOppList()}<p style="margin:4px 0 0">打撃のやさしさ</p><div class="row" id="asSel">${Object.entries(ASSIST).map(([k,v])=>`<button data-a="${k}" class="${k===AK?'sel':''}">${v.n}</button>`).join('')}</div>
  <div class="row"><button class="go" id="backB">続ける</button><button id="quitB">残りはおまかせにして戻る</button></div>`;
 g$('asSel').onclick=e=>{const b=e.target.closest('[data-a]');if(b){AK=b.dataset.a;saveSet();[...g$('asSel').children].forEach(x=>x.classList.toggle('sel',x===b))}};
 g$('backB').onclick=()=>showMenu(false);g$('quitB').onclick=()=>csDone(true);g$('ovl').classList.add('on')}
/* ----- 投げ込み（ブルペン）：捕手の要求（コースと球種）へ、リリースを合わせて投げる。打者も野手も立たない。
   1球の点＝リリースの出来（60）＋的までの近さ（30。自分の制球なりに測る）＋的に命中（10）＋3球続けてナイス以上（5）。n 球の平均が、その日の練習の効果になる（q＝(平均−35)/55。リリースのずれが 0.05秒ほどで ◎ .75、0.08秒で ○ .55、0.12秒で △ .3、押さなければ 0。制球の数値にはほとんどよらない）。
   テーマ th：ctl コースを突く（四隅と両端）／brk 変化球を磨く（変化球が7割、低め）／vel 真っすぐで押す（ストレートが9割） ----- */
const BPC={ctl:[[1,1],[3,1],[1,3],[3,3],[1,3],[3,3],[1,2],[3,2]],brk:[[1,3],[2,3],[3,3],[1,3],[3,3],[3,2],[1,2]],vel:[[1,1],[2,1],[3,1],[1,2],[3,2],[1,3],[3,3],[2,2]]},BPN={ctl:'コースを突く',brk:'変化球を磨く',vel:'真っすぐで押す'};
let BPM=null;
const bpCourse=(c,r)=>c===2&&r===2?'真ん中':(c===1?'内角':c===3?'外角':'真ん中')+(r<=1?'高め':r>=3?'低め':c===2?'':'');
const bpWho=()=>{const B=CS.bp;return`投げ込み ${Math.min(B.i,B.n)}／${B.n}球`+(B.req?`　${bpCourse(B.req.c,B.req.r)}へ ${PITCH[B.req.pt].n}`:'')};
function bpHud(){const B=CS.bp,e=g$('bpS');if(e)e.innerHTML=`<i>${BPN[B.th]}</i><br><b>${B.sc}</b> 点${B.top?`　<i>最速</i> <b>${B.top}</b><i>km/h</i>`:''}<br><i>最高球速 ${Math.round(maxKmh())}km/h・出やすさ ${maxMark()}</i>`}
function bpMesh(){if(BPM)return BPM;const w=ZX*2/3,h=(ZT-ZB)/3,pts=[];for(const k of[1,2])pts.push(new V3(-ZX+w*k,ZB,PF),new V3(-ZX+w*k,ZT,PF),new V3(-ZX,ZB+h*k,PF),new V3(ZX,ZB+h*k,PF));
 const g=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.9,depthTest:false})),t=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:0xffd34d,transparent:true,opacity:.55,side:THREE.DoubleSide,depthTest:false}));
 g.renderOrder=t.renderOrder=6;g.visible=t.visible=false;S.add(g);S.add(t);return BPM={g,t}}
function bpFrame(){const B=CS.bp,M=bpMesh(),on=!!B.req&&MODE!=='title';M.g.visible=M.t.visible=on;if(!on)return;M.t.position.set(COLX[B.req.c],ROWY[B.req.r],PF);M.t.material.color.set(gt<B.flash?0x34d399:0xffd34d);M.t.material.opacity=gt<B.flash?.85:.6+.14*Math.sin(gt*5)}
// 次の要求：前の球と同じ所は続けない。フォークは低めへ
function bpNext(){const B=CS.bp,brk=PSEL.filter(i=>i>0),pb=B.th==='brk'?.7:B.th==='vel'?.1:.35,pt=brk.length&&Math.random()<pb?brk[Math.random()*brk.length|0]:0,L=BPC[B.th];let c;
 do{c=L[Math.random()*L.length|0]}while(B.req&&c[0]===B.req.c&&c[1]===B.req.r);
 B.i++;B.req={pt,c:c[0],r:pt===5?3:c[1]};selPT=pt;selC=[B.req.c,B.req.r];syncPit();
 if(B.i===B.n)say('ラスト1球',`${bpCourse(B.req.c,B.req.r)}へ ${PITCH[pt].n}`,1.3);else if(B.i>1)say(bpCourse(B.req.c,B.req.r),PITCH[pt].n,1)}
function bpStart(){const B=CS.bp;model.visible=false;g$('gridL').textContent='捕手の要求';bpNext();MODE='ready';prepPitch();hud();csHud();bpHud();
 say(`投げ込み ${B.n}球`,'「投げる」のあと、白い輪がボタンに重なる瞬間にもう一度',3.4)}
// 1球の結果
function bpEnd(kmh){const B=CS.bp,R=PIT.rel||{},q=R.q==null?-.6:R.q,p=PIT.plate,cx=COLX[B.req.c],cy=ROWY[B.req.r],dx=p.x-cx,dy=p.y-cy,d=Math.hypot(dx,dy),sg=ctlSig(CS.ctl,0);
 const hit=Math.abs(dx)<=ZX/3+RB&&Math.abs(dy)<=(ZT-ZB)/6+RB,good=q>=.4;B.streak=good?B.streak+1:0;B.best=Math.max(B.best,B.streak);
 const pts=Math.min(100,Math.round(60*(q+.6)/1.6+30*clamp(1-d/(3*sg),0,1)+(hit?10:0)+(B.streak>=3?5:0)));
 B.sc+=pts;B.log.push([+q.toFixed(2),Math.round(d*100),hit?1:0,kmh,PIT.pt,pts]);if(q>=1)B.nP++;else if(good)B.nG++;if(hit){B.nHit++;B.flash=gt+1.1}if(PIT.pt===0)B.top=Math.max(B.top,kmh);
 PIT.done=true;gridDot(p,hit?'hit':'');
 say(`${kmh}km/h`+(PIT.max?'　最高球速！':''),`${PIT.full?'全力・':''}${R.e==null&&R.q!=null?'棒球':q>=1?'完璧なリリース':good?'ナイスリリース':q>-.2?'リリースはふつう':'リリースが合わない'}・${PIT.miss?PIT.miss:hit?'的に命中':'的から'+Math.round(d*100)+'cm'}　+${pts}点`+(B.streak>=3?`　${B.streak}球続けてナイス`:''),1.6);
 MODE='result';hud();bpHud();const me=CS;setTimeout(()=>{if(CS!==me)return;if(B.i>=B.n)bpFinish();else{bpNext();MODE='ready';prepPitch();hud()}},1650)}
const bpQ=B=>clamp((B.sc/Math.max(1,B.log.length)-35)/55,0,1),bpRes=B=>({mode:'bp',q:+bpQ(B).toFixed(3),sc:B.sc,n:B.log.length,top:B.top,perfect:B.nP,good:B.nG,hit:B.nHit,streak:B.best,th:B.th});
function bpFinish(){const B=CS.bp,q=bpQ(B),avg=Math.round(B.sc/B.n),c=g$('card');B.req=null;MODE='title';hud();
 c.innerHTML=`<h2>投げ込み 終了</h2><p class="bpR">${q>.75?'◎':q>.4?'○':'△'} ${avg}<small>点（1球あたり）</small></p><div class="bpL"><span>完璧なリリース</span><b>${B.nP}球</b><span>ナイスリリース</span><b>${B.nG}球</b><span>的に命中</span><b>${B.nHit}球</b><span>続けてナイス以上</span><b>${B.best}球</b>${B.top?`<span>最速</span><b>${B.top}km/h</b>`:''}</div><p style="font-size:13px;opacity:.9">捕手「${q>.75?'ナイスボール！ きょうは球が走ってる':q>.4?'悪くない。リリースがそろえば、もっといい球がいく':'力みすぎだ。輪がボタンに重なる瞬間だけ見ろ'}」</p><div class="row"><button class="go" id="bpOk">練習を終える</button></div>`;
 g$('bpOk').onclick=()=>{g$('ovl').classList.remove('on');csDone(false)};g$('ovl').classList.add('on')}
// 登板の最初の何回かは、投げ方を知らせる
function relHint(){let n=0;try{n=+localStorage.getItem('rel_n')||0;localStorage.setItem('rel_n',n+1)}catch(e){}if(n>=4)return false;say('投げ方','「投げる」のあと、白い輪がボタンに重なる瞬間にもう一度。合うほど球威が上がる',3.6);return true}
/* ----- フォームを決める画面：選手が動きをくり返すのを見ながら、下のつまみで変える ----- */
const FECAM={bat:[['正面',-90,8,7.4],['投手側',0,10,7.4],['捕手側',180,12,7]],pit:[['横',[8.4,1.05,-.85],[0,.1,-.85],34],['正面',[0,1.1,-10.5],[0,.2,-.6],24],['後ろ',[-1.4,2.3,6.4],[0,-.1,-2.2],34]]};
const FESEG={bat:[['lift','足の上げ方',['すり足','小さく上げる','高く上げる','ノーステップ']],['sw','スイングの軌道',['ダウン','レベル','アッパー']],['fin','振り終わり',['両手のまま','上の手を離す']]],pit:[['slot','投げ方',[['オーバー',55],['スリークォーター',0],['サイド',-60],['アンダー',-100]]],['start','構え（走者が一・二塁にいるときは、いつもセットポジション）',[['セットポジション','set'],['ワインドアップ','wind'],['ノーワインドアップ','nowind']]]]};
const FESL={pit:[['slot','腕の角度',-100,60,v=>v>35?'オーバースロー':v>-30?'スリークォーター':v>-80?'サイドスロー':'アンダースロー'],['lift','足の上げ方',-100,100,v=>v?(v>0?'高く ':'低く ')+Math.abs(v)+'%':'標準'],['twist','体のひねり',0,100,v=>v?v+'%':'標準'],['stride','踏み出しの幅',-15,12,v=>v?(v>0?'広く ':'狭く ')+Math.abs(v)+'cm':'標準'],['glove','グラブの位置',-100,100,v=>v?(v>0?'高く ':'低く ')+Math.abs(v)+'%':'標準'],['tb','テイクバックの大きさ',-100,100,v=>v?(v>0?'大きく ':'小さく ')+Math.abs(v)+'%':'標準'],['pause','上げた足を止める間',0,40,v=>v?(v/100).toFixed(2)+'秒':'なし'],['tempo','足を下ろすまでの間',-25,40,v=>v?(v>0?'ゆったり ':'速く ')+Math.abs(v)+'%':'標準']]};
function feCam(){const c=FECAM[FE.kind][FE.cam];if(FE.kind==='bat'){const a=c[1]*(FE.cam===0?ST.bat:1)*D2R,el=c[2]*D2R,d=c[3],l=new V3(BX*ST.bat*.55,GY-.1,BZ+.35);CAMO={p:new V3(l.x+Math.sin(a)*Math.cos(el)*d,GY+1.0+Math.sin(el)*d,l.z+Math.cos(a)*Math.cos(el)*d),l,f:35}}
 else CAMO={p:new V3(c[1][0]*ST.ph,GY+c[1][1],c[1][2]),l:new V3(c[2][0]*ST.ph,GY+c[2][1],c[2][2]),f:c[3]}}
function feApply(){if(FE.kind==='bat'){setBatForm(FE.form);try{const F=aimFrom(0,0,(ZT+ZB)/2,pitchP0());MD=K.map(()=>({}));gCompute({pitch:F,aim:new V3(0,(ZT+ZB)/2,PF),tRel:tLa-uLa})}catch(e){console.warn(e)}applySetP()}else pitchForm(FE.form)}
function feFrame(dt){const F=FE;if(F.kind==='bat'){const e=K[K.length-1].t;F.t=F.hold!=null?F.hold:(F.t+dt)%(e+.8);applyPose(sample(Math.min(F.t,e)));if(DQ)DQ.update()}
 else{const e=PKEYS[PKEYS.length-1].t;F.t=F.hold!=null?F.hold:(F.t+dt)%(e+.9);applyPoseP(sampleP(Math.min(F.t,e)));PMODEL.updateMatrixWorld(true);ball.visible=F.t<PREL;if(ball.visible)ball.position.copy(palmBallP(new V3()));halo.visible=false}}
function feVal(k){return k.startsWith('st.')?+(FE.form.st[k.slice(3)]||0):k==='start'?FE.form.start||'set':+FE.form[k]||0}
function feUI(){let el=g$('feP');if(!el){const st=document.createElement('style');st.textContent='#g.fe>*:not(#feP){display:none!important}#feP{position:absolute;left:0;right:0;bottom:0;max-height:50%;display:flex;flex-direction:column;background:rgba(10,16,28,.93);border-radius:16px 16px 0 0;pointer-events:auto;font-size:13px}#feP .feh{display:flex;justify-content:space-between;align-items:center;padding:10px 14px 6px}#feP .feh b{font-size:15px;white-space:nowrap}#feP .feh span{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px}#feP .feh button{margin-left:0;padding:7px 8px}#feP button{font:inherit;color:#fff;background:rgba(255,255,255,.12);border:0;border-radius:9px;padding:7px 10px;margin-left:6px}#feP .feb{overflow-y:auto;padding:0 14px 6px;-webkit-overflow-scrolling:touch}#feP .fr{padding:6px 0}#feP .fr>span{display:flex;justify-content:space-between;color:#b8c4d6}#feP .fr output{color:#fff}#feP input[type=range]{width:100%;margin:2px 0 0;accent-color:#f5b301}#feP .seg{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}#feP .seg button{margin:0;flex:1 1 auto}#feP .seg button.sel{background:#f5b301;color:#1a1300;font-weight:700}#feP .fef{display:flex;gap:8px;padding:8px 14px calc(12px + env(safe-area-inset-bottom))}#feP .fef button{margin:0;flex:1;padding:11px}#feP .fef .ok{background:#f5b301;color:#1a1300;font-weight:700;flex:2}';document.head.appendChild(st);el=document.createElement('div');el.id='feP';G$.appendChild(el)}
 const bat=FE.kind==='bat',sl=bat?STANCE.concat(BEXTRA).map(a=>['st.'+a[0],lr(a[1]),a[2],a[3],a[4]]):FESL.pit,pv=v=>isNaN(+v)?v:+v;
 el.innerHTML=`<div class="feh"><b>${bat?'打撃フォーム':'投球フォーム'}</b><span>${FE.sw?`<button data-f="side">${ST.bat<0?'左':'右'}打席</button>`:''}<button data-f="cam">見る向き：${FECAM[FE.kind][FE.cam][0]}</button><button data-f="reset">標準に戻す</button></span></div><div class="feb">`
  +FESEG[FE.kind].map(([k,n,o])=>`<div class="fr"><span>${n}</span><div class="seg" data-k="${k}">${o.map((x,i)=>{const v=Array.isArray(x)?x[1]:i;return`<button data-v="${v}" class="${feVal(k)===v?'sel':''}">${Array.isArray(x)?x[0]:lr(x)}</button>`}).join('')}</div></div>`).join('')
  +sl.map(([k,n,mn,mx,f])=>`<label class="fr"><span>${n}<output>${f(feVal(k))}</output></span><input type="range" min="${mn}" max="${mx}" step="1" value="${feVal(k)}" data-k="${k}"></label>`).join('')
  +`</div><div class="fef"><button data-f="cancel">やめる</button><button class="ok" data-f="ok">このフォームに決める</button></div>`;
 const set=(k,v)=>{if(k.startsWith('st.'))FE.form.st[k.slice(3)]=v;else FE.form[k]=v;feApply()};
 el.oninput=e=>{const k=e.target.dataset.k;if(!k)return;const v=+e.target.value;set(k,v);const f=sl.find(a=>a[0]===k);e.target.parentNode.querySelector('output').textContent=f[4](v);if(k==='slot')el.querySelectorAll('.seg[data-k=slot] button').forEach(b=>b.classList.toggle('sel',+b.dataset.v===v))};
 el.onclick=e=>{const b=e.target.closest('button');if(!b)return;const f=b.dataset.f,sg=b.closest('.seg');
  if(sg){const y=g$('feP').querySelector('.feb').scrollTop;set(sg.dataset.k,pv(b.dataset.v));feUI();g$('feP').querySelector('.feb').scrollTop=y}
  else if(f==='side'){setHands(-ST.bat,1);feApply();feCam();feUI()}   // 両打ち：左右の打席を切りかえて見る（フォームは鏡写しで同じ）
  else if(f==='cam'){FE.cam=(FE.cam+1)%FECAM[FE.kind].length;feCam();b.textContent='見る向き：'+FECAM[FE.kind][FE.cam][0]}
  else if(f==='reset'){FE.form=bat?{lift:1,sw:1,fin:0,st:{}}:Object.assign({},PFORM0);feApply();feCam();feUI()}
  else if(f==='ok'||f==='cancel'){const m={type:'cs-form',kind:FE.kind,form:f==='ok'?JSON.parse(JSON.stringify(FE.form)):null};feClose();csPost(m)}}}
function feOpen(kind,form,hand){if(CS)return;csClear();showMenu(false);PIT=null;PLAY=null;GAME.over=true;MODE='title';const bat=kind==='bat';model.visible=bat;form=form||{};hand=hand||{};setHands(bat?hand.bat:1,bat?1:hand.ph);
 FE={kind:bat?'bat':'pit',form:bat?{lift:[0,1,2,3].includes(form.lift)?form.lift:1,sw:[0,1,2].includes(form.sw)?form.sw:1,fin:form.fin?1:0,st:Object.assign({},form.st||{})}:Object.assign({},PFORM0,form),t:0,cam:0,hold:null,sw:bat&&hand.sw?1:0};
 if(bat)pitchForm(null);else setBatForm(null);feApply();feCam();feUI();G$.classList.add('fe');hud()}
function feClose(){FE=null;CAMO=null;G$.classList.remove('fe');const el=g$('feP');if(el)el.innerHTML='';setHands(1,1);setBatForm(null);pitchForm(null);model.visible=true;ball.visible=false;applySetP();csIdle=gt+.4}
window.addEventListener('message',e=>{const m=e.data;if(!m||e.source!==window.parent)return;if(m.type==='cs-start'&&GREADY)csStart(m);else if(m.type==='cs-form-open'&&GREADY)feOpen(m.kind,m.form,m.hand);else if(m.type==='cs-ping'&&GREADY&&!CS)csPost({type:'cs-ready'})});

window.__cs={get CS(){return CS},get FE(){return FE},get idle(){return CSMODE&&!CS&&!FE&&gt>csIdle},start:c=>csStart(c),form:(k,f,h)=>feOpen(k,f,h),sub:o=>{SUB=o;if(FE)feApply()},wind:o=>{Object.assign(WIND,o);if(FE)feApply()},probe:()=>{PMODEL.updateMatrixWorld(true);const w=n=>{const v=PB[n].getWorldPosition(new V3());return[+(v.x*100).toFixed(0),+((v.y-GY)*100).toFixed(0),+(v.z*100).toFixed(0)]};return{hand:w('RightHand'),elbow:w('RightForeArm'),sh:w('RightArm'),head:w('Head'),hip:w('Hips'),lf:w('LeftFoot'),rf:w('RightFoot'),lk:w('LeftLeg'),rk:w('RightLeg'),gl:w('LeftHand'),ball:(()=>{const v=palmBallP(new V3());return[+(v.x*100).toFixed(0),+((v.y-GY)*100).toFixed(0),+(v.z*100).toFixed(0)]})()}},keys:()=>PKEYS.map(k=>k.n+'@'+k.t.toFixed(2)),subGet:()=>JSON.parse(JSON.stringify(SUB)),poseAt:t=>{applyPoseP(sampleP(t));return window.__cs.probe()},hold:t=>{if(FE)FE.hold=t},cam:i=>{if(FE){FE.cam=i;feCam()}},psr:v=>{PSR=v;if(FE)feApply()},pitch:()=>PITCH.map(p=>Object.assign({},p)),psel:()=>PSEL.slice(),brk:()=>{const p0=pitchP0();return PSEL.map(i=>{const P=aimFrom(i,0,(ZT+ZB)/2,p0),pts=P.sim.pts,a=pts[0],b=pts[pts.length-1],m=pts[pts.length>>1],c=a.clone().add(b).multiplyScalar(.5);return PITCH[i].n+' '+Math.round(P.v0.length()*3.6)+'km/h 横'+((m.x-c.x)*100).toFixed(0)+' 縦'+((m.y-c.y)*100).toFixed(0)})}};
