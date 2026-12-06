# 人物イベントの確かめ。usage: people.py [all|flow|ui]
import asyncio,os,mimetypes,json,sys
from playwright.async_api import async_playwright
ROOT='/home/claude/career';MODE=sys.argv[1] if len(sys.argv)>1 else 'all'
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
CLICK="""()=>{window.__dl=[];if(window.__ci)clearInterval(window.__ci);window.__ci=setInterval(()=>{const o=document.querySelector('#ovl');const bs=o?[...o.querySelectorAll('button[data-i]')]:[];if(bs.length){window.__dl.push(o.innerText);const f=window.__force;bs[f!=null&&f<bs.length?f:Math.floor(Math.random()*bs.length)].click()}},1)}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');pg=await b.new_page(viewport={'width':390,'height':844})
    await pg.route('http://app.local/**',handle);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:400]))
    await pg.goto('http://app.local/index.html')
    if MODE in('all','each'):
      await pg.evaluate(CLICK)
      for pos in ['SS','P']:
        r=await pg.evaluate("""async(pos)=>{__c.quick({pos,sch:'chuken',type:'bal'});const KW={tempt:'遊びに誘われた',hard:'終わる気配がない',jealous:'よそよそしい',press:'期待が重く',gossip:'噂が広まって',luck:'すすめを試して',special:'との絆\\n',bad:'気まず'},kc={};const S=__c.S,bad=[],cnt={first:0,ev:0,neg:0,bad:0,sp:0},P=__c.PEOPLE;S.eval=55;
          for(const p of P){S.rel={};S.msgs=[];window.__dl=[];S.hp=100;S.load=0;S.inj=null;
            try{await __c.personEvent(p,true);cnt.first++;
              for(const b of [5,25,25,50,50,50,75,75,75,95,95,95,-20,-20]){const r=__c.relOf(p.i);r.b=b;r.d=-99;S.hp=100;S.load=0;S.inj=null;S.eval=b===75?70:55;const n0=window.__dl.length;await __c.personEvent(p,false);const t=window.__dl.slice(n0).join('|');if(/絆/.test(t)&&b===95)cnt.sp++;else if(b<0)cnt.bad++;else cnt.ev++}
            }catch(e){bad.push([p.i,p.n,String(e.stack||e).slice(0,300)])}
            for(const [k,w] of Object.entries(KW))for(const d of window.__dl)if(d.includes(w))kc[k]=(kc[k]||0)+1;const txt=window.__dl.join('\\n')+'\\n'+S.msgs.map(m=>m[0]).join('\\n');if(/undefined|NaN|\\{n\\}|\\{q\\}|null|\\|\\|/.test(txt))bad.push([p.i,p.n,'TEXT',txt.match(/.{0,40}(undefined|NaN|\\{n\\}|\\{q\\}|null|\\|\\|).{0,40}/)[0]]);
            for(const k in S.ab)if(!isFinite(S.ab[k]))bad.push([p.i,'ab',k]);if(!isFinite(S.eval)||!isFinite(S.fame)||!isFinite(S.hp))bad.push([p.i,'state'])}
          return {kc,cnt,bad:bad.slice(0,12),nb:bad.length,sample:window.__dl.slice(-3),msgs:S.msgs.slice(-4)}}""",pos)
        print('EACH',pos,json.dumps(r,ensure_ascii=False)[:2600])
    if MODE in('all','story'):
      await pg.evaluate(CLICK)
      for pos in ['SS','P']:
        r=await pg.evaluate("""async(pos)=>{__c.quick({pos,sch:'chuken',type:'bal'});const S=__c.S,P=__c.PEOPLE,ST=__c.STORY,bad=[],out=[];let nch=0,nalt=0;
          for(const p of P.filter(p=>ST[p.n]))for(const mode of ['good','bad','rand']){S.rel={};S.msgs=[];window.__dl=[];window.__force=mode==='rand'?null:0;const r=__c.relOf(p.i);r.b=10;r.n=2;S.t=new Date(2029,5,20).getTime();
            try{for(let k=0;k<ST[p.n].ch.length;k++){r.b=95;r.d=-99;r.cd=-99;r.w=5;if(mode==='bad')r.v=-3;S.hp=100;S.load=0;S.inj=null;const c=__c.stNext(p);if(!c&&ST[p.n].ch[k].c){S.t=new Date(2029,8,1).getTime()}const c2=__c.stNext(p);if(!c2){bad.push([p.n,k,'no next',__c.stHint(p)]);break}const n0=window.__dl.length;await __c.personEvent(p,false,true);const t=window.__dl.slice(n0).join('|');if(!t.includes('の物語')&&!t.includes('特別な出来事'))bad.push([p.n,k,'not story',t.slice(0,60)]);nch++;if(mode==='bad'&&ST[p.n].ch[k].alt)nalt++}
              if((r.c||0)!==ST[p.n].ch.length)bad.push([p.n,'incomplete',r.c]);if(__c.stNext(p))bad.push([p.n,'next after end']);if(!['最後まで見届けた','もう見た'].includes(__c.stHint(p)))bad.push([p.n,'hint',__c.stHint(p)])
            }catch(e){bad.push([p.n,String(e.stack||e).slice(0,300)])}
            const txt=window.__dl.join('\\n')+'\\n'+S.msgs.map(m=>m[0]).join('\\n');if(/undefined|NaN|\\{n\\}|\\{q\\}|\\{\\?|null|\\|\\|/.test(txt))bad.push([p.n,'TEXT',txt.match(/.{0,40}(undefined|NaN|\\{n\\}|\\{q\\}|\\{\\?|null|\\|\\|).{0,40}/)[0]]);
            for(const k in S.ab)if(!isFinite(S.ab[k])||!isFinite(S.pot[k]))bad.push([p.n,'ab',k]);if(!isFinite(S.eval)||!isFinite(S.fame)||!isFinite(S.hp))bad.push([p.n,'state']);if(mode==='good'&&p.n==='真柴 大地')out.push(window.__dl.slice(-1)[0],S.msgs.slice(-3).map(m=>m[0]).join(' // '))}
          window.__force=null;return {nch,nalt,nb:bad.length,bad:bad.slice(0,10),out}}""",pos)
        print('STORY',pos,json.dumps(r,ensure_ascii=False)[:1800])
    if MODE in('all','flow'):
      await pg.evaluate(CLICK)
      for pos,plan in [('SS','mix'),('P','meet')]:
        r=await pg.evaluate("""async([pos,plan])=>{__c.quick({pos,sch:'chuken',type:'bal'});const S=__c.S,a0=Object.assign({},S.ab);let nfree=0,nmeet=0;const acts=plan==='mix'?['mate','town','mate','town','meet','jog','gym','sleep']:['meet','meet','mate','town'];
          for(let d=0;d<330&&S.scr==='main';d++){for(let k=0;k<3&&S.scr==='main';k++){const st=S.step,dy=S.day;if(document.querySelector('[data-a=free]')){const id=acts[Math.floor(Math.random()*acts.length)];if(S.hp>30){await __c.doFree(id);nfree++;if(id==='meet')nmeet++}}if(S.day!==dy)break}
            await __c.autoRun('day')}
          const rel=S.rel,P=__c.PEOPLE,byc={},stg=[0,0,0,0,0];let neg=0,sp=0;for(const i in rel){const p=P[i];byc[p.cat]=(byc[p.cat]||0)+1;if(rel[i].b<-10)neg++;else stg[__c.stageOf(rel[i].b)]++;if(rel[i].s)sp++}
          return {day:S.day,scr:S.scr,nfree,nmeet,met:Object.keys(rel).length,byc,stg,neg,sp,ev:Math.round(S.eval),fame:+S.fame.toFixed(1),ovr:+__c.ovr().toFixed(1),dl:window.__dl.length,log:S.log.slice(0,8)}}""",[pos,plan])
        print('FLOW',pos,plan,json.dumps(r,ensure_ascii=False)[:2400])
    print('errors',errs[:6]);await b.close()
asyncio.run(main())
