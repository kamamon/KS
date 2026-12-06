# 育成モード → 3Dの試合 → 育成モード のつなぎを通しで確かめる。
# usage: link.py POS(SS|P|OF) HOW(full|quit|cancel) [試合数=1] [TS=3]
import asyncio,os,mimetypes,json,sys,time
from playwright.async_api import async_playwright
ROOT='/tmp/ctest';POS=sys.argv[1] if len(sys.argv)>1 else 'SS';HOW=sys.argv[2] if len(sys.argv)>2 else 'full'
NG=int(sys.argv[3]) if len(sys.argv)>3 else 1;TS=sys.argv[4] if len(sys.argv)>4 else '3';OUT='/tmp/aptools/link_'+POS+'_'+HOW
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0].split('#')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
DRV="""(()=>{__g.setTS(%s);window.__n=0;window.__d=setInterval(()=>{try{const G=__g,P=G.PIT;if(!__cs.CS)return;
 if(__cs.CS.mode==='pit'){if(G.MODE==='ready'&&document.getElementById('ctlPit').classList.contains('on')){G.setSel([0,1,3,4,5,6][Math.random()*6|0],1+(Math.random()*3|0),1+(Math.random()*3|0));G.startPitch();window.__n++}}
 else if(G.MODE==='pitch'&&P&&!P._a){P._a=1;const n=++window.__n;if(n%%6===0)return;if(n%%7===0){setTimeout(()=>G.userSwing(),120);return}G.autoBat((Math.random()-.5)*.07,(Math.random()-.5)*.024)}
 }catch(e){console.log('DRV ERR '+e)}},15);return 1})()"""%TS
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':390,'height':780})
    await pg.route('http://app.local/**',handle);await pg.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    errs=[];pg.on('pageerror',lambda e:(errs.append(str(e)[:300]),print('PAGEERROR',str(e)[:300],flush=True)))
    pg.on('console',lambda m:print('CON',m.text[:200],flush=True) if ('ERR' in m.text or m.type=='error') else None)
    await pg.goto('http://app.local/index.html')
    await pg.evaluate("(cfg)=>{window.__ci=setInterval(()=>{if(window.__noauto)return;const b=document.querySelector('#ovl button[data-i]');if(b)b.click()},30);__c.quick(cfg)}",{'sch':'chuken','pos':POS,'type':'bal'})
    fr=None
    for g in range(NG):
      # 紅白戦の日まで進める
      for i in range(40):
        st=await pg.evaluate("(()=>{const I=__c.dayInfo(__c.today()),S=__c.S;return {k:I.k,label:I.label,step:S.step,inj:!!S.inj,day:S.day,role:S.role}})()")
        if st['k'] in('rw','pg','tour') and st['step']==0 and not st['inj']:break
        await pg.evaluate("__c.autoRun('day')");await pg.wait_for_timeout(120)
      print('GAME DAY',json.dumps(st,ensure_ascii=False),flush=True)
      await pg.evaluate("window.__noauto=1");await pg.wait_for_timeout(200)
      if g==0:await pg.screenshot(path=OUT+'_1main.jpg',type='jpeg',quality=80)
      btn=await pg.query_selector('[data-a="game"][data-v="3d"]');print('3D button:',await btn.inner_text(),flush=True);await btn.click()
      if HOW=='cancel':
        await pg.wait_for_timeout(1500);await pg.screenshot(path=OUT+'_2loading.jpg',type='jpeg',quality=80);await pg.click('#m3dx')
      else:
        t0=time.time()
        for i in range(600):
          fr=next((f for f in pg.frames if 'match.html' in f.url),None)
          if fr:
            try:
              if await fr.evaluate('!!(window.__g&&__g.GREADY&&window.__cs&&__cs.CS)'):break
            except Exception as e:pass
          await pg.wait_for_timeout(250)
        cs=await fr.evaluate("JSON.stringify({mode:__cs.CS.mode,n:__cs.CS.n,lv:__cs.CS.lv,label:__cs.CS.label,pf:+__cs.CS.pf.toFixed(3),sig:+__cs.CS.sig.toFixed(3),ce:+__cs.CS.ce.toFixed(2),ab:__cs.CS.ab})")
        print('3D started after %.1fs'%(time.time()-t0),cs,'| x button:',await pg.evaluate("getComputedStyle(document.getElementById('m3dl')).display"),flush=True)
        await pg.wait_for_timeout(2500);await pg.screenshot(path=OUT+'_2play%d.jpg'%g,type='jpeg',quality=80)
        await fr.evaluate(DRV);shot=False;t0=time.time()
        while time.time()-t0<420:
          await pg.wait_for_timeout(1500)
          on=await pg.evaluate("document.getElementById('m3d').className")
          if on!='on':break
          s=json.loads(await fr.evaluate("JSON.stringify(__cs.CS?{i:__cs.CS.i,pa:__cs.CS.pa,cur:__cs.CS.cur,rbi:__cs.CS.rbi,er:__cs.CS.er,k:__cs.CS.k,h:__cs.CS.h,bb:__cs.CS.bb,mode:__g.MODE,outs:__g.GAME.outs,n:window.__n}:{done:1})"))
          if not shot and s.get('n',0)>=3:shot=True;await pg.screenshot(path=OUT+'_3mid%d.jpg'%g,type='jpeg',quality=80)
          if HOW=='quit' and s.get('i',0)>=1 and not s.get('done'):
            print('QUIT at',json.dumps(s,ensure_ascii=False),flush=True);await fr.evaluate("clearInterval(window.__d)");await fr.click('#menuB');await pg.wait_for_timeout(400);await pg.screenshot(path=OUT+'_3menu.jpg',type='jpeg',quality=80);await fr.click('#quitB');HOWQ=1
        print('3D ended after %.0fs'%(time.time()-t0),'| log tail:',json.dumps((await fr.evaluate("window.__glog.slice(-8)")),ensure_ascii=False),flush=True)
        await fr.evaluate("clearInterval(window.__d)");print('SCENES',json.dumps(await fr.evaluate("window.__glog.filter(x=>x.includes('打席（')||x.includes('イニング目')).map(x=>x.split(' ').slice(2).join(' '))"),ensure_ascii=False),flush=True)
      for i in range(40):
        if await pg.query_selector('#ovl .dlg'):break
        await pg.wait_for_timeout(250)
      d=await pg.query_selector('#ovl .dlg');print('RESULT DIALOG:',(await d.inner_text()).replace('\n',' / ') if d else None,flush=True)
      await pg.screenshot(path=OUT+'_4result%d.jpg'%g,type='jpeg',quality=80)
      await pg.evaluate("window.__noauto=0");await pg.wait_for_timeout(600)
      print('AFTER',await pg.evaluate("(()=>{const S=__c.S;return JSON.stringify({step:S.step,msg:S.msgs[0]&&S.msgs[0][0],st:S.st.p,m3d:document.getElementById('m3d').className})})()"),flush=True)
      if fr:
        await pg.wait_for_timeout(4500);print('3D idle:',await fr.evaluate("JSON.stringify({idle:__cs.idle,mode:__g.MODE,over:__g.GAME.over})"),flush=True)
      await pg.evaluate("__c.autoRun('day')");await pg.wait_for_timeout(300)
    print('errors',errs[:5]);await b.close()
asyncio.run(main())
