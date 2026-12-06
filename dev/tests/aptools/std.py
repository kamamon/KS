# ふつうの試合（単体）で、先攻（自分が打つ）の1球目の投球中の画面を撮る
import asyncio,os,mimetypes,json,sys,time
from playwright.async_api import async_playwright
ROOT='/home/claude/game'
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0].split('#')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':390,'height':780})
    await pg.route('http://app.local/**',handle);await pg.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    pg.on('pageerror',lambda e:print('PAGEERROR',str(e)[:300],flush=True))
    await pg.goto('http://app.local/test.html')
    for i in range(400):
      if await pg.evaluate('!!(window.__g&&__g.GREADY)'):break
      await pg.wait_for_timeout(250)
    await pg.evaluate("__g.setUF(1);document.getElementById('goB').click();1")
    for i in range(200):
      if await pg.evaluate("__g.MODE==='pitch'"):break
      await pg.wait_for_timeout(50)
    await pg.wait_for_timeout(500);await pg.screenshot(path='/tmp/aptools/std_a.jpg',type='jpeg',quality=80)
    await pg.wait_for_timeout(700);await pg.screenshot(path='/tmp/aptools/std_b.jpg',type='jpeg',quality=80)
    print(await pg.evaluate("JSON.stringify({mode:__g.MODE,rigs:__g.RIGS.map(R=>[R.busy,R.rig.root?R.rig.root.visible:null])})"))
    await b.close()
asyncio.run(main())
