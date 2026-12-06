# 育成モード → 投げ込み（3Dのブルペン）→ 練習の結果、までを通しで。usage: bp_e2e.py THEME_INDEX MODE(play|quit|cancel) [spread_s]
import asyncio,os,mimetypes,json,sys,time
from playwright.async_api import async_playwright
ROOT='/tmp/ctest';TI=int(sys.argv[1]);MODE=sys.argv[2];SP=float(sys.argv[3]) if len(sys.argv)>3 else .1;OUT='/tmp/pw/e2e_%d_%s'%(TI,MODE)
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0].split('#')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
DRV="""(()=>{window.__d=setInterval(()=>{try{const G=__g,P=G.PIT,b=document.getElementById('throwB'),tap=()=>b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}));if(!__cs.CS||!__cs.CS.bp)return;
 if(G.MODE==='ready'&&document.getElementById('ctlPit').classList.contains('on')&&!b.disabled){window.__e=(Math.random()-.5)*%f;tap()}
 else if(G.MODE==='pitch'&&P&&P.rel&&P.rel.q==null&&G.gtNow()>=P.rel.T+window.__e){tap();(window.__es=window.__es||[]).push(Math.round((P.rel.e-window.__e)*1000))}
 }catch(e){console.log('DRV ERR '+e)}},2);return 1})()"""%SP
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':390,'height':780})
    await pg.route('http://app.local/**',handle);await pg.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    errs=[];pg.on('pageerror',lambda e:(errs.append(str(e)[:300]),print('PAGEERROR',str(e)[:300],flush=True)))
    pg.on('console',lambda m:print('CON',m.text[:200],flush=True) if ('ERR' in m.text or (m.type=='error' and 'Failed to load' not in m.text)) else None)
    await pg.goto('http://app.local/index.html')
    await pg.evaluate("()=>{window.__ci=setInterval(()=>{if(window.__noauto)return;const b=document.querySelector('#ovl button[data-i]');if(b)b.click()},30);__c.quick({sch:'chuken',pos:'P',type:'bal',ht:178,wt:74})}")
    for i in range(80):
      st=await pg.evaluate("(()=>{const I=__c.dayInfo(__c.today()),S=__c.S;return {k:I.k,menu:I.menu,step:S.step,inj:!!S.inj}})()")
      if st['k']=='prac' and st.get('menu')=='pit' and st['step']==0 and not st['inj']:break
      await pg.evaluate("__c.autoRun('day')");await pg.wait_for_timeout(80)
    await pg.evaluate("()=>{window.__noauto=1;const S=__c.S;S.hp=90;S.load=5;S.ab.vel=58;S.ab.ctl=50;S.msgs=[]}");await pg.wait_for_timeout(200)
    t=await pg.query_selector('nav [data-v="main"]')
    if t:await t.click()
    a0=await pg.evaluate("()=>Object.assign({},__c.S.ab)")
    await pg.wait_for_timeout(200);await pg.screenshot(path=OUT+'_0.jpg',type='jpeg',quality=80)
    await pg.click('[data-a="prac"][data-v="1"]');await pg.wait_for_timeout(400);await pg.screenshot(path=OUT+'_1.jpg',type='jpeg',quality=80)
    btns=await pg.evaluate("()=>[...document.querySelectorAll('#ovl button[data-i]')].map(b=>b.innerText)");print('THEMES',btns,flush=True)
    if MODE=='cancel':
      await pg.click('#ovl button[data-i="%d"]'%(len(btns)-1))
    else:
      await pg.click('#ovl button[data-i="%d"]'%TI)
      fr=None;t0=time.time();drv=False;shots=0;done=False
      while time.time()-t0<200 and not done:
        fr=fr or next((f for f in pg.frames if 'match.html' in f.url),None)
        if fr and not drv:
          try:
            if await fr.evaluate('!!(window.__g&&__g.GREADY&&window.__cs&&__cs.CS&&__cs.CS.bp)'):
              print('3D ready after %.1fs'%(time.time()-t0),flush=True);await pg.wait_for_timeout(600);await pg.screenshot(path=OUT+'_2.jpg',type='jpeg',quality=80)
              if MODE=='quit':
                await fr.evaluate(DRV);await pg.wait_for_timeout(9000);await fr.evaluate("clearInterval(window.__d)");await fr.click('#menuB');await pg.wait_for_timeout(300);await pg.screenshot(path=OUT+'_3.jpg',type='jpeg',quality=80);await fr.click('#quitB');done=True;break
              await fr.evaluate(DRV);drv=True
          except Exception as e:print('wait',str(e)[:100])
        if drv:
          s=await fr.evaluate("(()=>({ok:!!document.getElementById('bpOk'),i:__cs.CS&&__cs.CS.bp?__cs.CS.bp.i:-1,mode:__g.MODE}))()")
          if s['i']>=5 and shots==0 and s['mode']=='result':shots=1;await pg.screenshot(path=OUT+'_3.jpg',type='jpeg',quality=80)
          if s['ok']:
            await pg.wait_for_timeout(300);await pg.screenshot(path=OUT+'_4.jpg',type='jpeg',quality=80)
            print('BP',json.dumps(await fr.evaluate("(()=>{const B=__cs.CS.bp;return {sc:B.sc,top:B.top,nP:B.nP,nG:B.nG,hit:B.nHit,log:B.log}})()"),ensure_ascii=False),flush=True)
            print('TAP ERR ms (measured-intended)',await fr.evaluate('window.__es'),'fps',await fr.evaluate('(()=>{const t0=performance.now();let n=0;return new Promise(r=>{const f=()=>{n++;if(performance.now()-t0>1000)r(n);else requestAnimationFrame(f)};f()})})()'),flush=True)
            await fr.click('#bpOk');done=True
        await pg.wait_for_timeout(250)
    await pg.wait_for_timeout(1500)
    r=await pg.evaluate("(a0)=>{const S=__c.S,d={};for(const k of ['vel','ctl','brk'])d[k]=+(S.ab[k]-a0[k]).toFixed(4);return {step:S.step,bp:S.bp,msgs:S.msgs.map(m=>m[0]),d,hp:Math.round(S.hp),m3d:document.getElementById('m3d').className,album:(S.album||[]).slice(-2)}}",a0)
    print('RES',json.dumps(r,ensure_ascii=False),flush=True)
    await pg.screenshot(path=OUT+'_5.jpg',type='jpeg',quality=80)
    print('errors',errs[:5]);await b.close()
asyncio.run(main())
