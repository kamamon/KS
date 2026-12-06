# usage: shot.py out_prefix 'JS returning after setup' [wait_ms ...]  — 3Dの画面を撮る
import asyncio,os,mimetypes,json,sys
from playwright.async_api import async_playwright
ROOT='/home/claude/game'
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0].split('#')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
async def main():
  out=sys.argv[1];steps=json.loads(open(sys.argv[2]).read())
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':390,'height':780})
    await pg.route('http://app.local/**',handle);await pg.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    pg.on('pageerror',lambda e:print('PAGEERROR',str(e)[:300],flush=True))
    await pg.goto('http://app.local/test.html#career')
    for i in range(400):
      if await pg.evaluate('!!(window.__g&&__g.GREADY)'):break
      await pg.wait_for_timeout(250)
    n=0
    for st in steps:
      if 'js' in st:
        r=await pg.evaluate(st['js'])
        if r is not None:print('JS',json.dumps(r,ensure_ascii=False)[:1500],flush=True)
      if 'wait' in st:await pg.wait_for_timeout(st['wait'])
      if 'click' in st:await pg.click(st['click'])
      if st.get('shot'):
        await pg.screenshot(path=f'{out}_{n}.jpg',type='jpeg',quality=80);n+=1
    await b.close()
asyncio.run(main())
