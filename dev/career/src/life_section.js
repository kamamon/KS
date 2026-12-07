/* ----- 調子・特殊能力・打順の名前・親交の支え・ライバルとの対決・新聞・アルバム・進路 -----
   S.cond 調子 −2〜2（S.cd 次に変わるまでの日数）、S.tr 特殊能力 {id:1}、S.tc その積み重ね、S.news 新聞の切り抜き、S.album 思い出、S.mk 一度きりの印、S.end.path 選んだ進路 */
const gaussL=()=>{let u=0;for(let i=0;i<6;i++)u+=Math.random();return(u-3)/.707},CONDN=['絶不調','不調','ふつう','好調','絶好調'];
function fixLife(){if(!S)return;if(S.cond==null){S.cond=0;S.cd=RI(3,6)}S.tr=S.tr||{};S.tc=S.tc||{};S.news=S.news||[];S.album=S.album||[];S.mk=S.mk||{}}
// 思い出のアルバム：key があれば一度きり
function memo(key,t,x){fixLife();if(key){if(S.mk[key])return;S.mk[key]=1}S.album.push({d:dateStr(),t,x:x||''});if(S.album.length>140)S.album.splice(1,1)}
// 調子：4〜7日ごとに変わる。体力・疲れ・けが・直前の試合の出来が効く
function condTick(){fixLife();if(--S.cd>0)return;const o=S.cond,b=o*.4+(S.hp>=70?.35:S.hp<35?-.6:0)-(S.load>60?.6:0)-(S.inj?1:0)+(S.lastEv>2?.6:S.lastEv<-.8?-.4:0);
 S.cond=clamp(Math.round(b+gaussL()*(has('an')?.6:1.05)),-2,2);S.cd=RI(4,7);S.lastEv=0;
 if(S.cond!==o&&S.cond!==0)msg(`調子が${S.cond>o?'上がってきた':'落ちてきた'}（${CONDN[S.cond+2]}）。`,S.cond>o?'good':'')}

/* 特殊能力：[名前, だれ向け（B 野手／P 投手／A 全員）, 説明, 悪い能力なら1] */
const TRAITS={ch:['チャンス◯','B','得点圏に走者がいると、打力が上がる'],vl:['対左投手◯','B','左投手を苦にしない'],nb:['粘り打ち','B','追いこまれても当てる。三振が減る'],gk:['逆境◯','B','終盤に負けている場面で、打力が上がる'],kt:['固め打ち','B','その試合で1本打つと、次の打席も打ちやすい'],sp:['内野安打◯','B','足で安打をかせぐ'],cx:['チャンス×','B','得点圏に走者がいると、力んでしまう',1],
 pn:['対ピンチ◯','P','得点圏に走者を背負うと、球威が上がる'],sr:['尻上がり','P','6回以降に調子が上がる'],ta:['立ち上がり◯','P','1・2回を落ち着いて投げられる'],ks:['奪三振','P','三振を取りやすい'],ub:['打たれ強い','P','点を取られた回でも崩れない'],hk:['制球◯','P','四球が減る'],tx:['立ち上がり×','P','1・2回に球が上ずる',1],
 md:['ムード◯','A','ベンチを明るくする。チームの打力が少し上がる'],kg:['頑丈','A','けがをしにくい'],an:['安定感','A','調子の波が小さい'],ob:['大舞台◯','A','決勝や甲子園で、力が出る']};
// 人との出来事でもらえる能力の組（[野手, 投手]）。効果の符号 t0〜t11
const TG=[['ch','pn'],['vl','ks'],['nb','hk'],['gk','ub'],['sp',null],[null,'sr'],['md','md'],['kg','kg'],['an','an'],['ob','ob'],['kt',null],[null,'ta']];
const has=id=>!!(S&&S.tr&&S.tr[id]);
function gainTrait(id,why){fixLife();const T=TRAITS[id];if(!T||S.tr[id])return false;if(T[1]!=='A'&&(T[1]==='P')!==isP())return false;
 if(id==='cx'&&S.tr.ch||id==='tx'&&S.tr.ta)return false;if(id==='ch')delete S.tr.cx;if(id==='ta')delete S.tr.tx;
 S.tr[id]=1;msg(`<b>特殊能力「${T[0]}」${T[3]?'がついてしまった…':'を身につけた。'}</b>${T[2]}。`,T[3]?'bad':'big');if(!T[3])memo('tr_'+id,`特殊能力「${T[0]}」`,why||T[2]+'。');return true}
function loseTrait(id){if(has(id)){delete S.tr[id];msg(`<b>「${TRAITS[id][0]}」を克服した。</b>`,'big')}}
const grantTG=n=>{const g=TG[n|0],id=g&&g[isP()?1:0];if(id)gainTrait(id)};
// 試合での出来から身につく（紅白戦は数えない）。区切りごとの成績で決まるので、だれでも全部つくわけではない
// twin：区切り（N 回ぶん）がたまったら、その間の成功数（N 回あたり）を返して数え直す。たまるまでは null
function twin(id,dn,ds,N){fixLife();const W=S.tw||(S.tw={}),w=W[id]||(W[id]={n:0,s:0});w.n+=dn;w.s+=ds;if(w.n>=N){const s=w.s*N/w.n;W[id]={n:0,s:0};return s}return null}
function tcBat(G,k,rp,late){if(G.k==='rw')return;const hit=HITS.includes(k)?1:0,ab=k!=='BB'&&k!=='SF';let s;
 if(rp&&ab&&(s=twin('ch',1,hit,30))!=null){if(s>=12)gainTrait('ch','得点圏で30打数'+Math.round(s)+'安打。');else if(s<=4)gainTrait('cx');else if(s>=9)loseTrait('cx')}
 if(G.oph===-1&&ab&&(s=twin('vl',1,hit,30))!=null&&s>=12)gainTrait('vl','左投手から30打数'+Math.round(s)+'安打。');
 if(late&&ab&&(s=twin('gk',1,hit,20))!=null&&s>=8)gainTrait('gk','終盤の劣勢で20打数'+Math.round(s)+'安打。');
 if((s=twin('nb',1,k==='K'?1:0,60))!=null&&s<=3)gainTrait('nb','60打席で三振'+Math.round(s)+'つ。')}
function tcPit(G,rp,out){if(G.k==='rw')return;let s;if(rp&&(s=twin('pn',1,out?1:0,40))!=null&&s>=31)gainTrait('pn','得点圏の走者を背負った40人のうち、'+Math.round(s)+'人を打ち取った。');
 if(G.inn>=6&&(s=twin('sr',1,out?1:0,60))!=null&&s>=46)gainTrait('sr','6回以降の打者60人のうち、'+Math.round(s)+'人を打ち取った。')}
function traitGame(G,M,I,win){fixLife();const c=S.tc,P=isP();if(!M.used||G.k==='rw')return;c.g=(c.g||0)+1;let s;
 if(!P){if(M.pa.length>=3&&(s=twin('kt',1,M.h>=3?1:0,25))!=null&&s>=4)gainTrait('kt','25試合で猛打賞'+Math.round(s)+'回。');if(S.ab.spd>=72&&c.g>=30)gainTrait('sp','走力を磨いた。')}
 else{if(M.outs){if((s=twin('ks',M.outs,M.ks,90))!=null&&s>=30)gainTrait('ks','30イニングで'+Math.round(s)+'奪三振。');if((s=twin('hk',M.outs,M.wb,90))!=null&&s<=5)gainTrait('hk','30イニングで四球'+Math.round(s)+'つ。')}
  if(M.start){const o=1-G.me,r1=parseInt(G.ls[o][0])||0,r2=parseInt(G.ls[o][1])||0;if((s=twin('ta',1,M.outs>=6&&r1+r2===0?1:0,8))!=null){if(s>=6)gainTrait('ta','先発8試合のうち'+Math.round(s)+'試合で、1・2回を無失点。');else if(s>=5)loseTrait('tx')}
   if((s=twin('tx',1,r1>=2?1:0,8))!=null&&s>=3)gainTrait('tx')}}
 if(I.k==='tour'&&win)c.tw=(c.tw||0)+1;if((c.tw||0)>=14)gainTrait('ob','公式戦で14勝。');
 if(Object.keys(S.rel||{}).filter(i=>['mate','sen','kou'].includes(PEOPLE[i].cat)&&stageOf(S.rel[i].b)>=2).length>=6)gainTrait('md','部の仲間たちと親しくなった。');
 if(grade()===3&&S.nInj===0&&!S.mk.kg0){S.mk.kg0=1;gainTrait('kg','2年間、けがなく過ごした。')}}

/* 打順（名前つき）。自分のチームは部の人たち、相手は名字。ライバルの学校なら本人が入る */
const POSW=[['投手','P'],['エース','P'],['左腕','P'],['右腕','P'],['剛腕','P'],['捕手','C'],['一塁手','1B'],['二塁手','2B'],['三塁手','3B'],['遊撃手','SS'],['中堅手','OF'],['外野手','OF'],['内野手','IF'],['四番','1B'],['控え','IF']],posOfP=p=>{for(const[k,v]of POSW)if(p.r.includes(k))return v;return'OF'},surn=p=>p.n.split(' ')[0];
const OPPS='南陽工業 桜丘 城西 緑ヶ丘 三島学園 港南 松風館 大和田 北斗 青葉台 千歳 明星学院 東陵 西条 若葉 清流館 日の出 常盤 朝霧 瑞穂'.split(' ');
const SEI2='青木 石田 上野 遠藤 大野 片山 菊地 久保 小西 酒井 柴崎 杉山 関 高木 千田 土田 寺田 中島 西村 野口 浜田 平野 福田 細川 牧野 三宅 村上 森本 矢野 横山 若林 和田 安藤 今井 岩田 内田 大西 川口 北村'.split(' ');
// 部員と学年（3 最上級生〜1）。夏の大会のあとは最上級生が抜ける
function clubOf(){const g=grade(),nt=S.ty&&S.ty.nt,yr=p=>p.cond.includes('s2')?(g===1?3:0):p.cond.includes('s1')?(g===1?2:g===2?3:0):p.cond.includes('k1')?(g===2?1:g===3?2:0):p.cond.includes('k2')?(g===3?1:0):g;
 return PEOPLE.filter(p=>['mate','sen','kou'].includes(p.cat)).map(p=>({p,y:yr(p),pos:posOfP(p)})).filter(x=>x.y>0&&!(nt&&x.y===3&&g<3)).sort((a,b)=>b.y-a.y||a.p.i-b.p.i)}
function lineups(G){const M=G.my,me=G.me,cl=clubOf(),used=new Set(),take=f=>{const x=cl.find(c=>!used.has(c.p.i)&&f(c));if(x)used.add(x.p.i);return x},E=(n,pi)=>({n,pi,ab:0,h:0,hr:0});
 const need=['C','1B','2B','3B','SS','OF','OF','OF'],mine=!M.P&&M.start?S.pos:null;if(mine){const i=need.indexOf(mine);if(i>=0)need.splice(i,1)}
 const fl=[];for(const ps of need){const x=take(c=>c.pos===ps)||take(c=>c.pos==='IF'&&ps!=='C'&&ps!=='OF')||take(c=>c.pos!=='P');if(x){fl.push(x);if(ps==='C')G.catI=x.p.i}}
 const pk=f=>{const i=fl.findIndex(f);return i>=0?fl.splice(i,1)[0]:fl.shift()},my=[],slots=[3,2,0,1,4,5,6,7].filter(s=>!(mine&&s===M.slot)),
  PF={3:c=>c.p.r.includes('四番')||c.p.f==='pow',2:c=>c.p.f==='con'||c.p.f==='pow',0:c=>c.p.f==='spd',1:c=>['con','fld','spd'].includes(c.p.f),4:c=>c.p.f==='pow'||c.p.f==='arm'};
 slots.forEach(s=>{const x=pk(PF[s]||(()=>true));my[s]=x?E(surn(x.p),x.p.i):E(pick(SEI))});
 if(mine)my[M.slot]=Object.assign(E(S.name),{me:1});
 const pq=cl.filter(c=>c.pos==='P').map(c=>({n:surn(c.p),pi:c.p.i}));my[8]=M.P&&M.start?Object.assign(E(S.name),{me:1}):E((pq[0]||{n:pick(SEI)}).n,(pq[0]||{}).pi);
 if(!G.P[me].me){const a=pq.shift()||{n:pick(SEI)};G.P[me].n=a.n}G.mpq=pq.map(x=>x.n);
 // 相手（打者には打順ごとの能力を持たせる。対戦中に見える）
 const pool=SEI.concat(SEI2).sort(()=>Math.random()-.5),op=pool.slice(0,9).map((n,i)=>Object.assign(E(n),oppBat(G.lv,i)));G.opq=pool.slice(9,14);G.P[1-me].n=G.opq.shift();
 if(G.rv!=null){const p=PEOPLE[G.rv],sn=surn(p),isPt=posOfP(p)==='P';G.duel={pa:0,h:0,k:0,bb:0,hr:0};
  if(isPt){G.rvP=1;G.rvPit=G.P[1-me];G.P[1-me].n=sn;G.P[1-me].rv=1;G.P[1-me].pow+=4;pitAb(G.P[1-me],p.f);G.P[1-me].left=Math.max(G.P[1-me].left,7);op[8]=Object.assign(E(sn),{rv:1},oppBat(G.lv,8));if(p.r.includes('左腕'))G.oph=-1;else if(p.r.includes('右腕'))G.oph=1}
  if(!isPt||p.r.includes('四番')){G.rvS=p.r.includes('四番')?3:p.f==='spd'?0:2;op[G.rvS]=Object.assign(E(sn),{rv:1},oppBat(G.lv+8,G.rvS,p.f))}}   // ライバルは一回り上
 G.ln=[];G.ln[me]=my;G.ln[1-me]=op;
 // 打線に入った親しい仲間・捕手との呼吸
 const sup=G.sup,stI=i=>S.rel&&S.rel[i]?stageOf(S.rel[i].b):0,mates=my.filter(x=>x.pi!=null&&stI(x.pi)>=2).length;
 if(G.k!=='rw'){if(mates){sup.team+=Math.min(3,mates*.4);sup.list.unshift(`チームの結束（親しい仲間が打線に${mates}人）`)}
  if(M.P&&G.catI!=null){const s=stI(G.catI);if(s>=1){sup.pit+=.8*s;sup.ctl=2*s;sup.list.unshift(`捕手・${PEOPLE[G.catI].call}との呼吸`)}}}
 G.T[me].pow+=sup.team;if(!G.P[me].me)G.P[me].pow+=sup.team*.5;return G}
// 投手が代わったら、9番の名前も代える（野手の自分が9番に入っているときは別）
function setPit(G,t,pit){const L=G.ln&&G.ln[t][8];if(!L||L.me&&!G.my.P)return;G.ln[t][8]=Object.assign({n:pit.me?S.name:pit.n,ab:0,h:0,hr:0},pit.me?{me:1}:{})}
// 親交の支え（打順によらない分）：マネージャー・応援・家族・監督
function supBase(G){fixLife();const sup={gen:0,pit:0,clutch:0,team:has('md')?1:0,cap:1,hp:0,ko:0,ctl:0,list:[]},st=n=>{const p=PEOPLE.find(x=>x.n===n),r=p&&S.rel&&S.rel[p.i];return r&&pOK(p)?stageOf(r.b):0};
 if(G.k==='rw')return sup;
 const mg=Math.max(st('水野 花'),st('橘 結衣'),st('小野寺 芽依'));if(mg>=2){sup.cap=1+.03*mg;sup.hp=2*mg;sup.list.push('マネージャーの支え（疲れにくい）')}
 if(G.k==='tour'){const ch=st('五十嵐 隼')+st('森下 琴音')+st('浅野 ひかり');if(ch>=2){sup.clutch=Math.min(4,ch*.7);sup.list.push('スタンドの応援（勝負どころで力が出る）')}
  const fm=PEOPLE.filter(p=>p.cat==='fam').reduce((s,p)=>s+(S.rel&&S.rel[p.i]?stageOf(S.rel[p.i].b):0),0);if(fm>=3){sup.gen+=.6;sup.list.push('家族が見ている')}}
 if(st('権藤 厳')>=3){sup.ko=1;sup.list.push('監督の信頼（長く任せてもらえる）')}
 return sup}
// 自分の打席・投球にかかる上乗せ（調子・左右の相性・支え・特殊能力・ライバル）
const risp=G=>!!(G.B[1]||G.B[2]);
function batAdj(G,pit){let a=platoon(G)+(S.cond||0)*1.5+G.sup.gen;if(risp(G))a+=G.sup.clutch+(has('ch')?3:0)-(has('cx')?3:0);
 if(has('vl')&&G.oph===-1)a+=2.5;if(has('gk')&&G.inn>=7&&G.sc[G.me]<G.sc[1-G.me])a+=3;if(has('kt')&&G.my.h>0)a+=2;if(has('ob')&&G.big)a+=2;if(pit&&pit.rv)a-=3;return a}
function pitAdj(G,pit,slot){let a=(S.cond||0)*1.5+G.sup.gen+G.sup.pit;if(risp(G))a+=G.sup.clutch+(has('pn')?3:0);
 if(has('sr')&&G.inn>=6)a+=2.5;if(G.inn<=2)a+=(has('ta')?2:0)-(has('tx')?2.5:0);if(has('ub')&&pit&&pit.ir>0)a+=2.5;if(has('ob')&&G.big)a+=2;if(slot!=null&&slot===G.rvS)a-=4;return a}
// ライバルとの対決の結果（試合のあと）。w＝1 勝ち／0 分け／−1 負け
function rivalAfter(i,G,played){const p=PEOPLE[i],r=relOf(i),M=G.my,D=G.duel||{pa:0};r.w=(r.w||0)+1;
 if(!played){msg(`${p.call}のプレーを、ベンチから目に焼きつけた。`);gr('men',.08);return''}
 let w=0,t;const rb=G.rvS!=null?G.ln[1-G.me][G.rvS]:null;
 if(M.P&&G.rvS!=null&&D.pa){w=D.h===0?1:D.hr||D.h>=2?-1:0;t=`${p.call}との対決：${D.pa}打席${D.h}安打${D.k?`・${D.k}三振を奪った`:''}。`}
 else if(!M.P&&G.rvP&&D.pa){w=D.hr||D.h>=2||D.h&&D.pa<=3?1:D.h===0&&D.pa>=2?-1:0;t=`${p.call}との対決：${D.pa-D.bb}打数${D.h}安打${D.hr?`・${D.hr}本塁打`:''}${D.k?`・${D.k}三振`:''}。`}
 else if(!M.P&&rb){w=M.h>rb.h?1:M.h<rb.h?-1:0;t=`${p.call}は${rb.ab}打数${rb.h}安打、あなたは${M.ab}打数${M.h}安打。`}
 else if(M.P&&G.rvP){const ro=G.rvPit?G.rvPit.runs:0;w=M.er<ro?1:M.er>ro?-1:0;t=`${p.call}との投げ合い：あなた${M.er}失点、${p.call}${ro}失点。`}
 else{w=G.win>0?1:G.win<0?-1:0;t=''}
 G.rvW=w;r.d=S.day;r.dw=(r.dw||0)+(w>0?1:0);r.dl=(r.dl||0)+(w<0?1:0);
 if(w>0){r.b=clamp(r.b+7,-40,100);gr('men',.15*BST[stageOf(r.b)]);S.fame+=.3;memo('rv'+i,`${p.call}に勝った`,`${G.label}。${t}`);return t+`<b>あなたの勝ち。</b>「次は負けない」と言い残して去っていった。`}
 if(w<0){r.b=clamp(r.b+4,-40,100);gr(mainKey(),.12*BST[stageOf(r.b)]);return t+`<b>相手が上だった。</b>この悔しさを練習にぶつける。`}
 r.b=clamp(r.b+5,-40,100);gr('men',.08);return t+'勝負は、次に持ちこしだ。'}

/* 新聞：公式戦と、目立った練習試合。h 見出し、b 本文、p 紙名 */
function newsAfter(G,I,M,o){fixLife();const k=G.k,P=isP(),sch=SC().name,opp=G.nm[1-G.me],g=grade(),nm=esc(S.name),ip=M.outs/3,played=M.used,full=P&&played&&M.start&&!M.exit,knows=n=>{const p=PEOPLE.find(x=>x.n===n);return p&&S.rel&&S.rel[p.i]?p:null};
 const star=!played?'':P?(full&&M.er===0?'完封':full&&M.er<=2?'完投':M.ks>=10?M.ks+'奪三振':ip>=5&&M.er===0?'好投':''):(M.hr>=2?M.hr+'本塁打':M.hr?'本塁打':M.h>=3?'猛打賞':M.rbi>=3?M.rbi+'打点':G.sayo?'サヨナラ打':'');
 const tsu=knows('土屋 学'),toda=knows('戸田 健');
 if(k==='rw'||k==='pg'&&!(star&&(tsu||S.fame>=6)))return null;
 const sc=`${G.sc[G.me]}−${G.sc[1-G.me]}`,rd=k==='tour'?roundName(I.t,I.r):'',tn=k==='tour'?I.t.name:'練習試合';let h,pp,by='';
 if(k==='pg'){pp='校内新聞';h=`野球部・${nm}（${g}年）が${star}`;if(tsu)by='（新聞部・土屋）'}
 else{pp=I.t.big?'全国紙・スポーツ面':'県民新報・高校野球';if(toda){by='（戸田）';relOf(toda.i).b=clamp(relOf(toda.i).b+1,-40,100)}
  h=o.champ?(star?`${nm}（${g}年）が${star}　${sch}、${tn}を制す`:`${sch}、${tn}で優勝`):o.win?(star?`${sch}・${nm}が${star}　${rd}を突破`:`${sch}、${opp}を下す`):o.draw?`${sch}、${opp}と引き分け`:(star?`${nm}の${star}も及ばず　${sch}、${rd}で敗退`:`${sch}、${rd}で涙`)}
 let b=`${tn}${rd?'・'+rd:''}。${sch}は${opp}${o.draw?'と'+sc+'で引き分けた':'に'+sc+'で'+(o.win?'勝った':'敗れた')}${G.note&&G.note!=='引き分け'?`（${G.note}）`:''}。`;
 if(played)b+=P?`${g}年生の${nm}投手は${M.tag}で${ipTxt(ip)}を投げ、${M.er}失点、${M.ks}奪三振${full?(M.er?'の完投':'の完封'):''}。`:M.pa.length?`${g}年生の${nm}選手は${M.ab}打数${M.h}安打${M.hr?`、${M.hr}本塁打`:''}${M.rbi?`、${M.rbi}打点`:''}。`:'';
 if(G.rv!=null&&o.rvT)b+=`注目の${PEOPLE[G.rv].n}（${opp}）との対決は、${o.rvW>0?nm+'に軍配が上がった':o.rvW<0?PEOPLE[G.rv].n.split(' ')[0]+'が意地を見せた':'決着がつかなかった'}。`;
 if(k==='tour')b+=o.champ?'選手たちはマウンドに集まり、空に指を突き上げた。':o.win?`次は${o.next}。`:g===3&&I.t.id==='summer'?'3年生は、この試合で引退となる。':'チームは、次の大会へ向けて出直す。';
 const a={d:dateStr(),p:pp+by,h,b,s:star?1:0};S.news.unshift(a);S.news.length=Math.min(S.news.length,40);if(star&&k==='tour')S.fame+=.3*(I.t.big||1);
 if(star)memo('news1','初めて新聞に載った',`「${h.replace(/<[^>]+>/g,'')}」`);return a}
const newsHTML=a=>`<div class="npp"><small>${a.p}　${a.d}</small><h3>${a.h}</h3><p>${a.b}</p></div>`;

/* 試合のあとの思い出 */
function memoGame(G,I,M,win,won){const P=isP(),lab=`${I.label}、${G.nm[1-G.me]}戦。`;if(!M.used)return;
 memo('g1','初出場',lab);if(G.k==='tour')memo('t1','公式戦に初めて出た',lab);
 if(G.k==='tour'&&['koshien','senbatsu'].includes(I.t.id))memo('ksn','甲子園の土を踏んだ',`${I.t.name}。スタンドの大きさに、足が震えた。`);
 if(P){memo('p1','初登板',lab);if(M.start)memo('ps1','初先発',lab);if(won)memo('w1','初勝利',lab);const full=M.start&&!M.exit;if(full)memo('cg1','初完投',lab);if(full&&M.er===0)memo('sho1','初完封',lab);if(M.ks>=10)memo('k10','初めての2けた奪三振',`${lab}${M.ks}奪三振。`)}
 else{if(M.h)memo('h1','初安打',lab);if(M.hr)memo('hr1','初本塁打',lab);if(M.h>=3)memo('h3','初めての猛打賞',`${lab}${M.ab}打数${M.h}安打。`);if(G.sayo)memo(null,'サヨナラ打',lab)}}

/* 進路：実力（E.sc）と、人との親交で選べる道が決まる */
const PATHS=[
 {id:'pro',n:'プロ野球へ',ok:E=>E.pro,why:'ドラフトで指名される',x:E=>(E.sc>=84?'ドラフト1位。入団会見のフラッシュの中で、3年間の毎日を思い出した。開幕一軍を目指す日々が始まる。':E.sc>=75?'上位指名。即戦力として期待されている。最初のキャンプで、プロの壁の高さと、自分の武器の両方を知った。':E.sc>=66?'下位指名。二軍の球場で、泥だらけの毎日が始まった。ここから、はい上がる。':'育成指名。背番号は3けた。それでも、プロのユニフォームに変わりはない。支配下登録を目指して、一からやり直す。')},
 {id:'univ1',n:'大学野球の名門へ（推薦）',ok:(E,st)=>E.sc>=52||st('丹羽 智')>=2&&E.sc>=44,why:'実力を認められるか、丹羽監督と親しくなる',x:(E,st)=>'名門大学の野球部へ。部員は100人を超える。4年後のドラフトを目指して、もう一度、ベンチの外から始める。'+(st('丹羽 智')>=2?'入学式の日、丹羽監督は言った。「4年は、思ったより短いぞ」':'')},
 {id:'corp',n:'社会人野球へ',ok:(E,st)=>E.sc>=55||st('薬師寺 徹')>=2&&E.sc>=45,why:'実力を認められるか、薬師寺さんと親しくなる',x:(E,st)=>'社会人野球へ。朝から夕方まで働き、夜にグラウンドへ向かう。目指すは、都市対抗の大舞台だ。'+(st('薬師寺 徹')>=2?'隣のロッカーは、薬師寺さん。「言い訳は、時間のむだだ」は、今も口ぐせだ。':'')},
 {id:'indy',n:'独立リーグへ',ok:(E,st)=>E.sc>=46||st('榎 雄大')>=2,why:'実力を認められるか、榎さんと親しくなる',x:(E,st)=>'独立リーグへ。給料は安く、移動はバス。それでも、毎日野球ができる。ここから、もう一度プロを目指す。'+(st('榎 雄大')>=2?'バスの隣の席で、榎さんが笑った。「あきらめるのは、いつでもできるからな」':'')},
 {id:'usa',n:'アメリカの大学へ',ok:(E,st)=>st('ジョン・ハリス')>=3&&E.sc>=48,why:'ジョンと信頼を築き、実力もつける',x:()=>'海を渡り、アメリカの大学へ。言葉も野球も、一から学び直しだ。空港では、ジョンの家族が大きく手を振っていた。'},
 {id:'coach',n:'指導者を目指す',ok:(E,st)=>st('堀内 義男')>=2||st('権藤 厳')>=3||st('東郷 源')>=3,why:'堀内先生・権藤監督・東郷老人のだれかと深い親交を結ぶ',x:(E,st)=>'教える側へ。大学で学びながら、母校の練習を手伝う。いつか自分のチームを、あの場所へ連れていく。'+(st('東郷 源')>=3?'河川敷では、東郷老人が待っている。「教えることは、まだ山ほどあるぞ」':st('堀内 義男')>=2?'堀内先生は、古いノックバットを譲ってくれた。':'')},
 {id:'univ2',n:'一般入試で大学へ進み、野球を続ける',ok:()=>true,x:()=>'受験勉強を乗りこえて、大学へ。硬式か、準硬式か。どちらにしても、野球はやめない。4年間で、もう一度自分を作り直す。'},
 {id:'work',n:'就職して、草野球を続ける',ok:()=>true,x:(E,st)=>'地元で働き始めた。日曜の朝は、河川敷のグラウンドへ。草野球のユニフォームは、高校のころより少しきつい。'+(st('城戸 昇')>=1?'城戸さんのチームの、新しい三番打者だ。':'')}];
// 物語を最後まで見た人の、その後
const EPI={'真柴 大地':'真柴は大学でも捕手を続けている。年に一度、二人であのノートを開く。','氷室 蓮':'氷室は社会人野球に進んだ。今も、あなたの成績だけは欠かさず見ているらしい。','鷲尾 誠':'鷲尾さんは母校のコーチになった。あの手袋は、今もあなたのかばんに入っている。','黒田 剣':'黒田さんは大学のエースになった。「あの重さ、まだ持ててるか」と、ときどき連絡が来る。',
 '権藤 厳':'権藤監督は、今日もグラウンドで雷を落としている。監督室の棚には、あなたの代の写真が加わった。','水野 花':'水野は大学でトレーナーの勉強を始めた。「けがで泣く選手を、一人でも減らしたいから」','九条 煌':'九条とは、次の舞台でも顔を合わせた。「決着は、まだついてないからな」','御影 零':'御影は、ひじを大事にしながら投げ続けている。年賀状には、ひとことだけ。「負けるな」',
 '堀内 義男':'堀内先生は監督を退いた。今は、近所の子どもたちにキャッチボールを教えている。','相馬 健太':'相馬は大学で野球を続けている。「決勝で会おう」の約束は、まだ生きている。','父':'父は、あなたの試合の切り抜きを、黙ってスクラップ帳に貼り続けている。','小鳥遊 ひなた':'ひなたは遠くの大学へ進んだ。試合の日には、今も必ず連絡が来る。「見てるよ」',
 '東郷 源':'東郷老人は、河川敷で少年野球を教え始めた。「この年で、また監督じゃ」と笑っている。','赤井 蓮':'赤井は草野球チームの四番になった。次は、指導者の資格を取るのだという。','岸田 誠':'岸田スカウトは、今もネット裏で手帳を開いている。次の「立ち姿のいい選手」を探して。','榊原 治':'榊原先生の治療室の寄せ書きに、あなたの名前が加わった。「けがに負けなかった3年間」と添えて。',
 '黒沢 修二':'黒沢さんは、大学で野球を続けている。「あのとき頭を下げてくれたこと、忘れてない」','朝倉 陸':'朝倉は、あなたの背番号を受け継いだ。新チームの柱だ。'};
const stN=n=>{const p=PEOPLE.find(x=>x.n===n),r=p&&S.rel&&S.rel[p.i];return r?stageOf(r.b):0};
function vEnd2(){fixLife();const P=isP(),o=S.st.o,ks=P?KEYS_P:KEYS_F,E=S.end,top=`<p class="sub">${SC().name}・${posName(S.pos)}　${esc(S.name)}</p><h1>3年間の高校野球が終わった</h1><div class="res"><small>秋のドラフト会議</small><b>${E.res}</b></div>`;
 if(!E.path){const av=PATHS.filter(p=>p.ok(E,stN)),no=PATHS.filter(p=>!p.ok(E,stN));
  return `<section class="pad end">${top}<p>${E.pro?'名前が読み上げられた瞬間、3年間の毎日がよみがえった。':'名前は呼ばれなかった。それでも、野球は続けられる。'}この先の道を、自分で選ぶ。</p>
  <div class="card"><h4>進路を選ぶ<small>実力と、3年間の出会いで道が開く</small></h4>${av.map(p=>`<button class="${p.id==='pro'?'':'ghost'}" style="margin-top:8px" data-a="path" data-v="${p.id}">${p.n}</button>`).join('')}${no.length?`<p class="sub" style="margin:12px 0 0">開かなかった道</p>`+no.map(p=>`<p class="sub" style="margin:4px 0 0">・${p.n}（${p.why}）</p>`).join(''):''}</div></section>`}
 const pt=PATHS.find(p=>p.id===E.path),epi=PEOPLE.filter(p=>EPI[p.n]&&S.rel[p.i]&&STORY[p.n]&&(S.rel[p.i].c||0)>=STORY[p.n].ch.length&&!(p.n==='赤井 蓮'&&(S.rel[p.i].v||0)<0));
 return `<section class="pad end">${top}<div class="card"><h4>選んだ道<small>${pt.n}</small></h4><p style="margin:0">${pt.x(E,stN)}</p></div>
 ${epi.length?`<div class="card"><h4>あの人たちのその後</h4>${epi.map(p=>`<p style="font-size:13.5px">${EPI[p.n]}</p>`).join('')}</div>`:''}
 <div class="card"><h4>公式戦の成績</h4><p>${P?`${o.g}試合 ${ipTxt(o.ip)} 防御率 ${o.ip?(o.er*9/o.ip).toFixed(2):'-'}　${o.w}勝 ${o.k}奪三振`:`${o.g}試合 打率 ${o.ab?(o.h/o.ab).toFixed(3).slice(1):'-'}　${o.hr}本塁打 ${o.rbi}打点`}</p>${traitList()}</div>
 <div class="card"><h4>大会の記録</h4>${S.hist.map(h=>`<p style="font-size:13.5px">${h}</p>`).join('')||'<p class="sub" style="margin:0">勝ち上がれなかった</p>'}</div>
 ${albumCard(true)}
 <div class="card"><h4>最後の能力<small>緑の数字は入学からの伸び</small></h4>${ks.map(k=>abRow(k,S.ab[k],S.pot[k],num(k,S.ab[k])-num(k,S.ab0[k]))).join('')}</div><button data-a="new">もう一度はじめから</button></section>`}
/* 画面の部品 */
const traitList=()=>{const ids=Object.keys(S.tr||{});return ids.length?`<div class="trs">${ids.map(id=>`<span class="tr${TRAITS[id][3]?' ng':''}">${TRAITS[id][0]}</span>`).join('')}</div>`:''};
function traitCard(){fixLife();const ids=Object.keys(S.tr);return `<div class="card"><h4>調子と特殊能力<small>調子は数日ごとに変わる</small></h4><p style="margin:0 0 8px">いまの調子：<b class="cnd c${S.cond+2}">${CONDN[S.cond+2]}</b><span class="sub">　試合での力が${S.cond>0?'上がる':S.cond<0?'下がる':'ふだん通り'}</span></p>
 ${ids.length?ids.map(id=>`<p style="margin:6px 0 0"><span class="tr${TRAITS[id][3]?' ng':''}">${TRAITS[id][0]}</span>　<span class="sub">${TRAITS[id][2]}</span></p>`).join(''):'<p class="sub" style="margin:0">特殊能力は、まだない。試合での積み重ねや、人との出来事で身につく。</p>'}</div>`}
function newsCard(){fixLife();return `<div class="card"><h4>新聞の切り抜き<small>${S.news.length}枚</small></h4>${S.news.length?S.news.slice(0,12).map((a,i)=>`<button class="nws" data-a="news" data-v="${i}"><small>${a.d}　${a.p}</small>${a.h}</button>`).join(''):'<p class="sub" style="margin:0">まだない。公式戦の結果や、目立った活躍が記事になる。</p>'}</div>`}
function albumCard(all){fixLife();const l=all?S.album:S.album.slice().reverse();return `<div class="card"><h4>${all?'3年間のアルバム':'思い出のアルバム'}<small>${S.album.length}枚</small></h4>${l.length?l.map(a=>`<div class="alb"><small>${a.d}</small><b>${a.t}</b>${a.x?`<span>${a.x}</span>`:''}</div>`).join(''):'<p class="sub" style="margin:0">まだない。</p>'}</div>`}
