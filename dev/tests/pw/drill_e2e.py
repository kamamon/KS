# 育成モードの practice3D(メニュー) を、3Dの練習まで通しで動かす。usage: drill_e2e.py POS 'menu[:最初の選択肢],menu,…' [shot]
import asyncio,os,mimetypes,json,sys,time
from playwright.async_api import async_playwright
ROOT='/tmp/ctest';POS=sys.argv[1];MENUS=sys.argv[2].split(',');SHOT=len(sys.argv)>3
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0].split('#')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
DRV="""(()=>{if(window.__d)clearInterval(window.__d);let last=0,side='L';window.__d=setInterval(()=>{try{const G=__g,C=__cs.CS,P=G.PIT,g=G.gtNow();if(!C)return;const D=C.dr,b=document.getElementById('throwB'),tap=()=>b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}));
 if(C.bp){if(G.MODE==='ready'&&!b.disabled){window.__e=(Math.random()-.5)*.08;tap()}else if(G.MODE==='pitch'&&P&&P.rel&&P.rel.q==null&&g>=P.rel.T+window.__e)tap();return}
 if(!D||D.done)return;
 if(D.kind==='cage'){if(G.MODE==='pitch'&&P&&!P._a&&!P.user&&P.P){P._a=1;if(P.strike||Math.random()<.3)G.autoBat((Math.random()-.5)*.05,(Math.random()-.5)*.02)}return}
 if(D.kind==='knock'){const X=D.tap;if(X&&X.q==null){if(X._e==null)X._e=(Math.random()-.5)*.07;if(g>=X.T+X._e)tap()}return}
 const S=D.st;if(!S)return;
 if(D.kind==='steal'){if(S.ph===0&&g>=S.tP0+.25){D.runPress('L',g);last=g;side='R'}else if((S.ph===1||S.ph===2)&&g-last>=.12){D.runPress(side,g);side=side==='L'?'R':'L';last=g}if(S.ph===2&&S.q==null&&S.pl&&S.s>=S.pl.tTake-.03)D.runPress('S',g);return}
 if(D.kind==='pace'){if(S.ph!==1)return;const iv=S.s/S.Dn>=.75?.11:.19;if(g-last>=iv){D.runPress(side,g);side=side==='L'?'R':'L';last=g}}
 }catch(e){console.log('DRV ERR '+e)}},4);return 1})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':390,'height':780})
    await pg.route('http://app.local/**',handle);await pg.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    errs=[];pg.on('pageerror',lambda e:(errs.append(str(e)[:300]),print('PAGEERROR',str(e)[:300],flush=True)))
    pg.on('console',lambda m:print('CON',m.text[:200],flush=True) if ('ERR' in m.text and 'Failed to load' not in m.text) else None)
    await pg.goto('http://app.local/index.html')
    await pg.evaluate("(pos)=>{__c.quick({sch:'chuken',pos,type:'bal',ht:176,wt:72});const S=__c.S;S.hp=90;S.load=5}",POS)
    for spec in MENUS:
      mn,_,first=spec.partition(':');first=int(first) if first else 0;t0=time.time()
      await pg.evaluate("(mn)=>{window.__res=undefined;__c.practice3D(mn).then(r=>{window.__res=r||null}).catch(e=>{window.__res={err:String(e)}})}",mn)
      fr=None;drv=False;nd=0;shots=0
      while time.time()-t0<260:
        r=await pg.evaluate("window.__res")
        if r is not None or await pg.evaluate("window.__res===null"):break
        d=await pg.query_selector('#ovl.on button[data-i]')
        if d:
          txt=await pg.evaluate("()=>[...document.querySelectorAll('#ovl button[data-i]')].map(b=>b.innerText.replace(/\\n/g,'/'))")
          if SHOT and nd==0:await pg.screenshot(path='/tmp/pw/de_%s_%s_0.jpg'%(POS,mn),type='jpeg',quality=78)
          await pg.click('#ovl button[data-i="%d"]'%(first if nd==0 else 0));print('  dlg',txt,flush=True);nd+=1;await pg.wait_for_timeout(250);continue
        if await pg.query_selector('#lfs'):
          c=await pg.query_selector('#lfp button[data-w]')
          if c:
            if SHOT and nd==0:await pg.screenshot(path='/tmp/pw/de_%s_%s_0.jpg'%(POS,mn),type='jpeg',quality=78)
            await pg.click('#lfp button[data-w="%d"]'%first);nd+=1;await pg.wait_for_timeout(200);continue
          t=await pg.query_selector('#mgtap:not([disabled])')
          if t:
            bb=await t.bounding_box();await pg.mouse.move(bb['x']+bb['width']/2,bb['y']+bb['height']/2);await pg.mouse.down();await pg.wait_for_timeout(int(sys.argv[4]) if len(sys.argv)>4 else 900)
            if SHOT and shots==0:await pg.screenshot(path='/tmp/pw/de_%s_%s_1.jpg'%(POS,mn),type='jpeg',quality=78);shots=1
            await pg.mouse.up();await pg.wait_for_timeout(650);continue
          await pg.wait_for_timeout(200);continue
        fr=next((f for f in pg.frames if 'match.html' in f.url),None)
        if fr:
          try:
            st=await fr.evaluate("(()=>({ok:!!(window.__g&&__g.GREADY&&window.__cs&&__cs.CS),card:!!document.getElementById('bpOk')&&document.getElementById('ovl').classList.contains('on')}))()")
            if st['ok'] and not drv:await fr.evaluate(DRV);drv=True
            if st['ok'] and SHOT and shots<3 and drv:
              await pg.wait_for_timeout(2600 if shots==0 else 3500);await pg.screenshot(path='/tmp/pw/de_%s_%s_%d.jpg'%(POS,mn,shots+1),type='jpeg',quality=78);shots+=1
            if st['card']:
              if SHOT:await pg.screenshot(path='/tmp/pw/de_%s_%s_9.jpg'%(POS,mn),type='jpeg',quality=78)
              await fr.click('#bpOk');drv=False;await pg.wait_for_timeout(600)
          except Exception as e:print('  wait',str(e)[:90])
        await pg.wait_for_timeout(300)
      r=await pg.evaluate("(()=>{const r=window.__res;return r&&r.r?Object.assign({},r,{r:Object.assign({},r.r,{log:undefined})}):r})()")
      print('RES',POS,spec,json.dumps(r,ensure_ascii=False)[:420],'%.0fs'%(time.time()-t0),flush=True)
    print('S.dr',json.dumps(await pg.evaluate("__c.S.dr||null"),ensure_ascii=False),'S.bp',await pg.evaluate("__c.S.bp||null"))
    print('errors',errs[:5]);await b.close()
asyncio.run(main())
