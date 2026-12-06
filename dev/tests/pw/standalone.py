# 単体の試合（育成モードでない）：投げる回と打つ回を1回ずつ通して、エラーが出ないかを見る
import asyncio,os,mimetypes,json,sys,time
from playwright.async_api import async_playwright
ROOT='/home/claude/game'
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0].split('#')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
DRV="""(()=>{__g.setTS(3);window.__n=0;window.__d=setInterval(()=>{try{const G=__g,P=G.PIT,b=document.getElementById('throwB');
 if(document.getElementById('ctlPit').classList.contains('on')){if(G.MODE==='ready'&&!b.disabled){G.setSel([0,1,3][Math.random()*3|0],1+(Math.random()*3|0),1+(Math.random()*3|0));b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}));window.__n++}
  else if(G.MODE==='pitch'&&P&&P.rel&&P.rel.q==null&&G.gt>=P.rel.T+(P._e==null?(P._e=(Math.random()-.5)*.12):P._e))b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}))}
 else if(G.MODE==='pitch'&&P&&!P._a&&!P.user){P._a=1;if(++window.__n%5===0)return;G.autoBat((Math.random()-.5)*.07,(Math.random()-.5)*.024)}
 }catch(e){console.log('DRV ERR '+e)}},10);return 1})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':390,'height':780})
    await pg.route('http://app.local/**',handle);await pg.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    errs=[];pg.on('pageerror',lambda e:(errs.append(str(e)[:300]),print('PAGEERROR',str(e)[:300],flush=True)))
    pg.on('console',lambda m:print('CON',m.text[:200],flush=True) if 'ERR' in m.text and 'Failed to load' not in m.text else None)
    await pg.goto('http://app.local/test.html')
    for i in range(400):
      if await pg.evaluate('!!(window.__g&&__g.GREADY)'):break
      await pg.wait_for_timeout(250)
    await pg.wait_for_timeout(500);await pg.screenshot(path='/tmp/pw/sa_0.jpg',type='jpeg',quality=75)
    await pg.evaluate("()=>{const b=document.querySelector('#innSel [data-n=\"1\"]');if(b)b.click();document.getElementById('goB').click()}")
    await pg.evaluate(DRV);t0=time.time();last=''
    while time.time()-t0<200:
      s=await pg.evaluate("JSON.stringify({over:__g.GAME.over,inn:__g.GAME.inn,top:__g.GAME.top,sc:__g.GAME.score,o:__g.GAME.outs,M:__g.MODE})")
      if s!=last:last=s
      if json.loads(s)['over']:break
      await pg.wait_for_timeout(500)
    print('END',last,'%.0fs'%(time.time()-t0));g=await pg.evaluate("window.__glog");print('\n'.join(g[-40:]))
    print('errors',errs[:5]);await b.close()
asyncio.run(main())
