# 単体の試合：先攻（自分が打つ）で自動で進め、回が進むこと・エラーが出ないことを見る
import asyncio,os,mimetypes,json,sys,time
from playwright.async_api import async_playwright
ROOT='/home/claude/game';DUR=float(sys.argv[1]) if len(sys.argv)>1 else 80
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0].split('#')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':390,'height':780})
    await pg.route('http://app.local/**',handle);await pg.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    pg.on('pageerror',lambda e:print('PAGEERROR',str(e)[:300],flush=True));pg.on('console',lambda m:print('CON',m.text[:200],flush=True) if 'ERR' in m.text else None)
    await pg.goto('http://app.local/test.html')
    for i in range(400):
      if await pg.evaluate('!!(window.__g&&__g.GREADY)'):break
      await pg.wait_for_timeout(250)
    print('menu shown:',await pg.evaluate("document.getElementById('ovl').classList.contains('on')"),'| cs:',await pg.evaluate("JSON.stringify({idle:__cs.idle,cs:!!__cs.CS})"))
    await pg.evaluate("__g.setUF(1);document.getElementById('goB').click();1");await pg.wait_for_timeout(1500)
    await pg.evaluate("""(()=>{__g.setTS(4);window.__n=0;setInterval(()=>{try{const G=__g,P=G.PIT;if(G.GAME.over)return;
      if(G.MODE==='ready'&&document.getElementById('ctlPit').classList.contains('on')){G.setSel([0,1,3,4,5,6][Math.random()*6|0],1+(Math.random()*3|0),1+(Math.random()*3|0));G.startPitch();window.__n++}
      if(G.MODE==='pitch'&&P&&!P._a&&document.getElementById('ctlBat').classList.contains('on')){P._a=1;const n=++window.__n;if(n%5===0)return;if(n%7===0){setTimeout(()=>G.userSwing(),100);return}G.autoBat((Math.random()-.5)*.07,(Math.random()-.5)*.024)}
      }catch(e){console.log('DRV ERR '+e)}},15);return 1})()""")
    t0=time.time()
    while time.time()-t0<DUR:
      r=await asyncio.wait_for(pg.evaluate("JSON.stringify({n:window.__n,gt:+__g.gt.toFixed(0),mode:__g.MODE,inn:__g.GAME.inn,top:__g.GAME.top,sc:__g.GAME.score})"),timeout=15);await asyncio.sleep(5)
    print('OK',r,json.dumps(await pg.evaluate("window.__glog.slice(-4)"),ensure_ascii=False));await b.close()
asyncio.run(main())
