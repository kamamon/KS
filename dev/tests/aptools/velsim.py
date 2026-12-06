# 球速を上げる方法のくらべ（県立東川・投手）。usage: sim.py policy[,policy…] runs [q]
import asyncio,os,mimetypes,json,sys
from playwright.async_api import async_playwright
ROOT='/home/claude/career'
POLS=sys.argv[1].split(',');RUNS=int(sys.argv[2]) if len(sys.argv)>2 else 4;Q=float(sys.argv[3]) if len(sys.argv)>3 else None
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
JS=r"""async(cfg)=>{
  const pol=cfg.pol,Q=cfg.q;
  if(!window.__o)window.__o={dlg:window.dlg,pRun:window.pRun,gr:window.gr,pSpecial:window.pSpecial,pStory:window.pStory,autoPick:window.autoPick,personEvent:window.personEvent};
  const O=window.__o;
  __c.quick({pos:'P',sch:'chuken',type:cfg.type||'bal',spec:0,ht:178,wt:74});
  const P=PEOPLE,tal={team:0,gym:0,people:0,bond:0,story:0,other:0},cnt={gym:0,meet:0,mate:0,town:0,rest:0,other:0,story:0,bond:0,neg:0};
  let src='other',sub=null;
  const raw={team:0,gym:0,people:0,bond:0,story:0,other:0},per={},bys=[0,1,2,3,4].map(()=>({n:0,r:0,hp:0}));let cur=null;
  window.gr=(k,a)=>{const g=O.gr(k,a);if(k==='vel'){tal[sub||src]+=g;raw[sub||src]+=a;if(cur){cur.r+=a;if(cur.s)cur.s.r+=a}}return g};
  const wrap=(name,fn)=>async(...x)=>{const pv=sub;sub=name;try{return await fn(...x)}finally{sub=pv}};
  window.pSpecial=wrap('bond',async p=>{cnt.bond++;return O.pSpecial(p)});
  window.pStory=wrap('story',async(p,c)=>{cnt.story++;return O.pStory(p,c)});
  window.personEvent=wrap('people',async(p,first,forced)=>{const r=S.rel[p.i],st=r?stageOf(r.b):0,e=per[p.n]||(per[p.n]={n:0,r:0,v:isVel(p)?1:0,neg:0,hp:0}),h0=S.hp;e.n++;const pv=cur;cur=e;e.s=isVel(p)&&!first?bys[st]:null;if(e.s)e.s.n++;try{return await O.personEvent(p,first,forced)}finally{e.hp+=S.hp-h0;if(e.s)e.s.hp+=S.hp-h0;cur=pv}});
  window.pRun=async(p,tp,kind)=>{window.__kind=kind;window.__risk=p.risk;if(kind==='neg')cnt.neg++;try{return await O.pRun(p,tp,kind)}finally{window.__kind=null}};
  const isVel=p=>fKey(p.f)==='vel',can=p=>S.rel[p.i]&&pOK(p)&&S.day-S.rel[p.i].d>=CD&&S.rel[p.i].b>=-10;
  const pool=()=>pol.startsWith('any')?P.filter(can):P.filter(p=>isVel(p)&&can(p));
  window.dlg=o=>{let i=0;
    if(o.title==='だれに会いに行く？'){const n=o.btns.length-1,ps=o.btns.slice(0,n).map(b=>P.find(p=>b.startsWith(p.call+'<small>'))),ok=ps.map((p,j)=>p&&(pol.startsWith('any')||isVel(p))?j:-1).filter(j=>j>=0);
      if(!ok.length)i=n;else{const st=ok.filter(j=>stNext(ps[j]));i=(st.length?st:ok)[0]}}
    else if(window.__kind==='neg'&&(window.__risk==='tempt'||window.__risk==='hard'))i=Math.min(1,o.btns.length-1);
    return Promise.resolve(i)};
  const N=cfg.n==null?6:cfg.n;
  function choose(off){
    if(pol==='auto')return O.autoPick(off);
    if(pol==='gym')return'gym';
    if(pool().length)return'meet';
    const known=P.filter(p=>S.rel[p.i]&&pOK(p)&&(pol.startsWith('any')||isVel(p))).length;
    if(known<N)return off&&Math.random()<.5?'town':'mate';
    return'gym'}
  async function freeAct(off){let id;if(S.inj)id=off?'clinic':'sleep';else if(S.load>58)id=off?'clinic':'care';else if(S.hp<42)id='sleep';else id=choose(off);
    const st=S.step;src=id==='gym'?'gym':id==='meet'||id==='mate'||id==='town'?'people':'other';AUTO=false;await doFree(id);
    if(S.step===st){src='gym';id='gym';await doFree('gym')}
    cnt[id==='gym'?'gym':id==='meet'?'meet':id==='mate'?'mate':id==='town'?'town':['sleep','care','clinic'].includes(id)?'rest':'other']++;src='other'}
  const v0=S.ab.vel,p0=S.pot.vel,yr=[];let g=0,skip=0;
  while(S.scr==='main'&&g++<1300){const I=dayInfo(today());
    if(S.step===0){if(I.k==='prac'){if(S.inj||S.hp<18||S.load>76){skipPractice();skip++}else{src='team';doPractice(Q);src='other'}}else if(I.k==='off')await freeAct(true);else{AUTO=true;await playGame(false);AUTO=false}}
    let gd=0;while(S.step<2&&gd++<5&&S.scr==='main')await freeAct(I.k==='off');
    AUTO=true;endDay();AUTO=false;
    const d=today();if(d.getMonth()===3&&d.getDate()===1)yr.push(+S.ab.vel.toFixed(1))}
  const rel=S.rel||{},vp=P.filter(p=>rel[p.i]&&isVel(p)),stg=[0,0,0,0,0];for(const p of vp)if(rel[p.i].b>=-10)stg[stageOf(rel[p.i].b)]++;
  Object.assign(window,{dlg:O.dlg,pRun:O.pRun,gr:O.gr,pSpecial:O.pSpecial,pStory:O.pStory,personEvent:O.personEvent});
  for(const k in per)delete per[k].s;return{raw,per,bys,v0:+v0.toFixed(1),p0,vel:+S.ab.vel.toFixed(2),pot:S.pot.vel,kmh:Math.round(108+S.ab.vel*.62),yr,ovr:+ovr().toFixed(1),ev:Math.round(S.eval),inj:S.nInj,skip,res:S.end&&S.end.res,tal:Object.fromEntries(Object.entries(tal).map(([k,v])=>[k,+v.toFixed(2)])),cnt,met:Object.keys(rel).length,velp:vp.length,stg,days:g,ab:Object.fromEntries(Object.entries(S.ab).map(([k,v])=>[k,Math.round(v)]))}}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');pg=await b.new_page(viewport={'width':390,'height':844})
    await pg.route('http://app.local/**',handle);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:400]))
    await pg.goto('http://app.local/index.html')
    for spec in POLS:
      a=spec.split(':');pol=a[0];n=int(a[1]) if len(a)>1 and a[1] else None;typ=a[2] if len(a)>2 else 'bal';rs=[]
      for i in range(RUNS):
        r=await pg.evaluate(JS,{'pol':pol,'q':Q,'n':n,'type':typ});rs.append(r)
      m=lambda f:sum(f(r) for r in rs)/len(rs)
      print('AVG',spec,'q',Q,'vel %.1f→%.1f (pot %.0f→%.1f) kmh %.1f ovr %.1f ev %.0f inj %.1f | team %.2f gym %.2f people %.2f bond %.2f story %.2f | gym %d meet %d mate %d town %d rest %d bond %.1f story %.1f velp %.1f'%(m(lambda r:r['v0']),m(lambda r:r['vel']),m(lambda r:r['p0']),m(lambda r:r['pot']),m(lambda r:108+r['vel']*.62),m(lambda r:r['ovr']),m(lambda r:r['ev']),m(lambda r:r['inj']),*[m(lambda r,k=k:r['tal'][k]) for k in['team','gym','people','bond','story']],*[m(lambda r,k=k:r['cnt'][k]) for k in['gym','meet','mate','town','rest']],m(lambda r:r['cnt']['bond']),m(lambda r:r['cnt']['story']),m(lambda r:r['velp'])),flush=True)
      T={};B=[{'n':0,'r':0,'hp':0} for _ in range(5)];RW={}
      for r in rs:
        for k,v in r['raw'].items():RW[k]=RW.get(k,0)+v/len(rs)
        for i,x in enumerate(r['bys']):
          for k in x:B[i][k]+=x[k]
        for n,e in r['per'].items():
          t=T.setdefault(n,{'n':0,'r':0,'v':e['v'],'hp':0,'k':0});t['n']+=e['n'];t['r']+=e['r'];t['hp']+=e['hp'];t['k']+=1
      print('RAW',spec,{k:round(v,2) for k,v in RW.items()})
      print('STAGE',spec,[(i,x['n']//len(rs),round(x['r']/max(1,x['n']),3),round(x['hp']/max(1,x['n']),1)) for i,x in enumerate(B)])
      top=sorted([(n,t) for n,t in T.items() if t['v']],key=lambda x:-x[1]['r'])
      for n,t in top[:30]:print('  %s 出会えた割合 %.0f%% 会った回数 %.0f 球速の伸び(生) 計%.2f 1回%.3f 体力%.1f'%(n,100*t['k']/len(rs),t['n']/t['k'],t['r']/t['k'],t['r']/max(1,t['n']),t['hp']/max(1,t['n'])))
    print('errors',errs[:6]);await b.close()
asyncio.run(main())
