async()=>{const g=()=>{let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)},out=[],ZX=.253,ZH=.57,RB=.0365;
 for(const ctl of [30,50,75])for(const sig of [.03,.05,.08,.12,9]){const sg=.19-.155*ctl/100;let tot=0,n=0,qs=0,hits=0;const N=400;
  for(let s=0;s<N;s++){let sc=0,streak=0;for(let i=0;i<10;i++){const e=sig>1?null:g()*sig,q=e==null?-.6:__g.relQ(e,1),A=__g.ctlAim(0,0.4,ctl,0,q),dx=A.x,dy=A.y-.4,d=Math.hypot(dx,dy),hit=Math.abs(dx)<=ZX/3+RB&&Math.abs(dy)<=ZH/6+RB;streak=q>=.4?streak+1:0;
    sc+=Math.min(100,Math.round(60*(q+.6)/1.6+30*Math.max(0,Math.min(1,1-d/(3*sg)))+(hit?10:0)+(streak>=3?5:0)));qs+=q;hits+=hit?1:0;n++}tot+=sc/10}
  const avg=tot/N;out.push(`ctl ${ctl} σ ${sig>1?'押さない':sig*1000+'ms'} : 平均 ${avg.toFixed(1)}点 q̄ ${(qs/n).toFixed(2)} 命中 ${(100*hits/n).toFixed(0)}% → 旧式 ${Math.max(0,Math.min(1,(avg-20)/60)).toFixed(2)} 新式 ${Math.max(0,Math.min(1,(avg-35)/55)).toFixed(2)}`)}
 return out.join('\n')}
