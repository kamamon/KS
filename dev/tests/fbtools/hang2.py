import asyncio,os,mimetypes,json,sys,time
from playwright.async_api import async_playwright
ROOT='/home/claude/game';WAITS=float(sys.argv[1]) if len(sys.argv)>1 else 45
drv=json.load(open('/tmp/fbtools/smoke.json'))[1]['js']
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0]
  fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':420,'height':860})
    await pg.route('http://app.local/**',handle);await pg.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    pg.on('pageerror',lambda e:print('PAGEERROR',str(e)[:300],flush=True));pg.on('crash',lambda *_:print('CRASH',flush=True))
    await pg.goto('http://app.local/test.html')
    for i in range(400):
      if await pg.evaluate('!!(window.__g&&__g.GREADY)'):break
      await pg.wait_for_timeout(250)
    c=await pg.context.new_cdp_session(pg)
    got=asyncio.Event();info={}
    def onp(ev):
      info['f']=[(f.get('functionName'),f['location'].get('lineNumber'),f['location'].get('columnNumber')) for f in ev['callFrames'][:8]];got.set()
    c.on('Debugger.paused',onp)
    await pg.evaluate("__g.setUF(0);document.getElementById('goB').click();1");await pg.wait_for_timeout(2300)
    await pg.evaluate(drv)
    await pg.wait_for_timeout(int(WAITS*1000))
    try:
      r=await asyncio.wait_for(pg.evaluate("JSON.stringify({n:window.__n,gt:+__g.gt.toFixed(1),mode:__g.MODE,last:(window.__glog||[]).slice(-2)})"),timeout=8);print('responsive',r,flush=True)
    except Exception as e:
      print('UNRESPONSIVE',type(e).__name__,flush=True)
      await c.send('Debugger.enable');await c.send('Debugger.pause')
      try:
        await asyncio.wait_for(got.wait(),timeout=8);print('STACK',info['f'],flush=True)
      except Exception as e2:print('no pause event',type(e2).__name__,flush=True)
    await b.close()
asyncio.run(main())
