const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),RI=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const EZ={d:43.75,s:93.75,a:-.675,b:2.839,c:2.536},easeOf=(con,kmh)=>1/(1+Math.exp(-(EZ.a+EZ.b*(con-EZ.d)/(EZ.s-EZ.d)-EZ.c*(kmh-130)/20))),pct=v=>Math.round(clamp(v,.01,.99)*100);
/* 相手の選手の能力（対戦中に見える）。チームの強さ lv（0〜100）から作る。
   打者：ミート・パワー・走力。打順ごとの型（1番 俊足、2番 巧打、3番 巧打と長打、4・5番 長打、下位ほど低い）。
   投手：ストレートの球速＝100＋強さ×0.57（強さ34で約120、50で約130、64で約137、75で約143、86で約150km/h）、制球、変化球。型：本格派（速いが粗い）／技巧派（遅いが制球と変化球）／バランス */
const OBT=[[4,-6,10],[5,-5,4],[8,5,0],[2,12,-4],[0,8,-4],[2,0,0],[-2,-2,0],[-4,-4,0],[-7,-8,-2]];
function oppBat(lv,i,f){const t=OBT[i],v=(d,k)=>clamp(Math.round(lv+d+RI(-6,6)+(f===k?6:0)),5,99);return{con:v(t[0],'con'),pow:v(t[1],'pow'),spd:v(t[2],'spd')}}
function pitAb(p,f){const w=p.pow,t=f==='vel'?0:f==='ctl'||f==='brk'?1:RI(0,2);p.kmh=clamp(Math.round(100+w*.57+[3,-3,0][t]+RI(-2,2)),100,158);p.ctl=clamp(Math.round(w+[-6,7,0][t]+RI(-5,5)),5,99);p.brk=clamp(Math.round(w+[-3,6,0][t]+RI(-5,5)),5,99);return p}
/* 1打席を1球ずつ計算する（3Dの試合と同じ考え方で、3Dで測った数字に合わせてある）。
   o＝{con ミート, pow パワー, spd 走力, kmh 球速（ふだん投げるストレート）, ctl 投手の制球, brk 変化球, zr0 ストライクの割合の基準, loc コースを突くぶん（km/h。3Dで測った平均：自分が投げるとき 3.5、相手の投手 1.7）, c2 追い込まれてからのミートの上乗せ, hq 安打の割合の上乗せ}
   1球ごと：ストライクかボールか（制球）→ 振るか（追い込まれるまでは見ることが多い）→ 当たるか（当てやすさ）→ ファウルかフェアか → フェアなら、パワーで長打・本塁打の割合が決まる。
   me＝自分の打席：人が3Dで打つときに近づけてある（ストライクは積極的に振る。当たりも少しよい。3Dで、人の入力のずれを模して測った成績よりは少し控えめ） */
function paSim(o){let b=0,s=0;const zr=clamp((o.zr0||.67)+(o.ctl-50)*.003,.45,.8),bq=1.5+(o.brk-50)*.1;
 for(;;){const zone=Math.random()<zr,near=Math.random()<.55,two=s>=2,E=clamp(easeOf(o.con+(two?o.c2||0:0),o.kmh+(o.loc||0)+(Math.random()<.42?bq:0)+Math.random()*7-3.5)*(zone?1:near?.7:.35),.01,.98);
  if(Math.random()>=(o.me?(zone?(two?.95:.75):near?(two?.4:.14):(two?.1:.03)):(zone?(two?.85:.41):near?(two?.45:.17):(two?.14:.03)))){if(zone)s++;else b++}
  else if(Math.random()<E){if(Math.random()<clamp(.43-.29*E,.1,.5)){if(s<2)s++}else return inPlay(o,E)}
  else s++;
  if(s>=3)return'K';if(b>=4)return'BB'}}
// フェアの打球：パワーが高いほど、長打・本塁打の割合が上がる（フェアのうち本塁打：パワーD ほぼ0％、B 約2％、S 約6％。長打：D 12％、S 18％）
function inPlay(o,E){const p=clamp(o.pow,0,100),x=Math.random(),hr=2e-5*Math.max(0,p-35)**2*(.5+.8*E)*(o.me?1.3:1),xb=.07+p*.0012+(o.me?.02:0),hit=clamp(.25+p*.0014+(o.spd-50)*.0012+(o.hq||0)+(o.me?.03:0),.15,.55);
 if(x<hr)return'HR';if(x<xb)return Math.random()<clamp(.1+(o.spd-50)*.004,.03,.3)?'3B':'2B';if(x<hit)return'1B';if(x<hit+.02)return'E';return Math.random()<.54?'GO':'FO'}

const HITS=['1B','2B','3B','HR'];
function run(o,N){const T={K:0,BB:0,H:0,HR:0,XB:0,AB:0};for(let i=0;i<N;i++){const k=paSim(o);if(k==='K')T.K++;if(k==='BB')T.BB++;else T.AB++;if(HITS.includes(k)){T.H++;if(k==='HR')T.HR++;if(k!=='1B')T.XB++}}
 return `K% ${(100*T.K/N).toFixed(1)} BB% ${(100*T.BB/N).toFixed(1)} AVG ${(T.H/T.AB).toFixed(3)} HR% ${(100*T.HR/N).toFixed(2)}`}
const cases=[[129.7,70,20],[129.7,70,44],[129.7,70,69],[129.7,70,94],[129.7,44,50],[129.7,94,50],[115.7,44,44],[141.8,80,80]];
console.log('— 自分が投げる（3Dで測った値と比べる）');
for(const[k,c,p]of cases)console.log(k,'ミート',c,'パワー',p,'|',run({con:c,pow:p,spd:50,kmh:k,ctl:50,brk:40,loc:3.5},60000));
console.log('— 自分が打つ（zr0 .6）');
for(const[k,c,p]of[[130,43.75,50],[130,93.75,50],[150,93.75,50],[130,70,20],[130,70,44],[130,70,69],[130,70,94],[120,43.75,44]])console.log(k,'ミート',c,'パワー',p,'|',run({con:c,pow:p,spd:50,kmh:k,ctl:50,brk:50,zr0:.6,loc:1.7,me:1},60000));
