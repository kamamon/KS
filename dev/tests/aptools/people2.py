# 画面のボタンを押して1〜3年進め、付き合い方ごとの育ち方を比べる。usage: people2.py DAYS POS RUNS
import asyncio,os,mimetypes,json,sys
from playwright.async_api import async_playwright
ROOT='/home/claude/career';DAYS=int(sys.argv[1]);POS=sys.argv[2];RUNS=int(sys.argv[3]) if len(sys.argv)>3 else 1;PLANS=sys.argv[4].split(',') if len(sys.argv)>4 else ['train','social','socialbad']
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
JS="""async([pos,plan,days])=>{__c.quick({pos,sch:'chuken',type:'bal'});const S0=__c.S,ovr0=+__c.ovr().toFixed(1),men0=Math.round(S0.ab.men);const wait=ms=>new Promise(r=>setTimeout(r,ms)),q=s=>document.querySelector(s);
 const KW={tempt:'遊びに誘われた',hard:'終わる気配がない',jealous:'よそよそしい',press:'期待が重く',gossip:'噂が広まって',luck:'すすめを試して',special:'との絆\\n',bad:'気まず',meet1:'出会い：',story:'の物語「'},kc={};let nd=0,idle=0,tr=0,clicks=0;const tot={meet:0,mate:0,town:0,train:0,rest:0};
 while(__c.S.scr==='main'&&__c.S.day<days&&idle<400){const S=__c.S,o=q('#ovl');const bs=o?[...o.querySelectorAll('button[data-i]')]:[];
  if(bs.length){const t=o.innerText;nd++;for(const k in KW)if(t.includes(KW[k]))kc[k]=(kc[k]||0)+1;let i=0;
   if(t.includes('だれに会いに行く'))i=0;else if(plan==='socialbad')i=Math.floor(Math.random()*bs.length);else if(t.includes(KW.tempt))i=1;else if(t.includes(KW.hard))i=S.hp<55?1:0;else if(t.includes(KW.gossip))i=0;else if(t.includes(KW.luck))i=0;
   bs[Math.min(i,bs.length-1)].click();clicks++;idle=0;await wait(3);continue}
  const gm=q('#gm');if(gm&&gm.offsetParent){const b=[...gm.querySelectorAll('button')].find(x=>/all|おまかせ|最後まで/.test(x.dataset.v||x.innerText));if(b){b.click();idle=0;await wait(3);continue}}
  let b=q('[data-a=prac][data-v="0"]')||q('[data-a=game][data-v=auto]')||q('[data-a=skip]');
  if(!b&&q('[data-a=free]')){const has=id=>q('[data-a=free][data-v='+id+']');let id;
   if(S.inj)id=has('clinic')?'clinic':'sleep';else if(S.hp<45||S.load>62)id=has('clinic')&&S.load>50?'clinic':S.load>62?'care':'sleep';
   else if(plan==='rest'){id='sleep'}else if(plan==='train'){tr++;id=pos==='P'?['shadow','jog','gym'][tr%3]:['swing','wall','jog','gym'][tr%4]}
   else if(plan==='mix'&&(tr++%3)){id=pos==='P'?['shadow','jog','gym'][tr%3]:['swing','wall','jog','gym'][tr%4]}else{const can=__c.PEOPLE.some(p=>S.rel[p.i]&&S.day-S.rel[p.i].d>=7);id=can&&Math.random()<.7?'meet':has('town')&&Math.random()<.6?'town':'mate'}
   if(!has(id))id='sleep';tot[id==='meet'||id==='mate'||id==='town'?id:['sleep','care','clinic'].includes(id)?'rest':'train']++;b=has(id)}
  if(!b)b=q('[data-a=next]');if(b){b.click();clicks++;idle=0}else idle++;await wait(3)}
 const S=__c.S,rel=S.rel,stg=[0,0,0,0,0];let neg=0,sp=0;for(const i in rel){if(rel[i].b<-10)neg++;else stg[__c.stageOf(rel[i].b)]++;if(rel[i].s)sp++}
 const stc={};for(const i in rel)if(rel[i].c)stc[__c.PEOPLE[i].call]=rel[i].c;return {plan,stc,tr:Object.keys(S.tr||{}),trD:(S.album||[]).filter(a=>a.t.startsWith('特殊能力')).map(a=>a.d+a.t.slice(4)),cond:S.cond,news:(S.news||[]).length,newsH:(S.news||[]).slice(0,3).map(a=>a.h),album:(S.album||[]).map(a=>a.t),ovr0,men0,day:S.day,scr:S.scr,idle,ovr:+__c.ovr().toFixed(1),ev:Math.round(S.eval),fame:+S.fame.toFixed(1),role:S.role,inj:S.nInj,met:Object.keys(rel).length,stg,neg,sp,tot,kc,nd,men:Math.round(S.ab.men),btn:idle>=400?[...document.querySelectorAll('[data-a]')].map(b=>b.dataset.a+':'+(b.dataset.v||'')).slice(0,14):0}}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');pg=await b.new_page(viewport={'width':390,'height':844})
    await pg.route('http://app.local/**',handle);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:400]))
    await pg.goto('http://app.local/index.html')
    for plan in PLANS:
      for it in range(RUNS):
        r=await pg.evaluate(JS,[POS,plan,DAYS]);print(json.dumps(r,ensure_ascii=False))
    print('errors',errs[:6]);await b.close()
asyncio.run(main())
