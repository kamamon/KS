import asyncio,os,mimetypes,json,sys
from playwright.async_api import async_playwright
from PIL import Image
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
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
    await pg.goto('http://app.local/test.html#career')
    for i in range(400):
      if await pg.evaluate('!!(window.__g&&__g.GREADY)'):break
      await pg.wait_for_timeout(250)
    await pg.evaluate("__cs.form('bat',{},{bat:-1,ph:1,sw:1})");await pg.wait_for_timeout(600);await pg.screenshot(path='fesw_1.png')
    print('btn',await pg.evaluate("[...document.querySelectorAll('#feP .feh button')].map(b=>b.textContent)"),flush=True)
    await pg.click('#feP [data-f=side]');await pg.wait_for_timeout(600);await pg.screenshot(path='fesw_2.png')
    print('btn',await pg.evaluate("[...document.querySelectorAll('#feP .feh button')].map(b=>b.textContent)"),flush=True)
    await pg.click('#feP [data-f=cancel]');await pg.wait_for_timeout(300)
    await pg.evaluate("__cs.form('bat',{},{bat:1,ph:1})");await pg.wait_for_timeout(400)
    print('btn(no sw)',await pg.evaluate("[...document.querySelectorAll('#feP .feh button')].map(b=>b.textContent)"),flush=True)
    a=Image.open('fesw_1.png');c=Image.open('fesw_2.png');s=Image.new('RGB',(780,780));s.paste(a,(0,0));s.paste(c,(390,0));s.save('fesw.jpg',quality=82)
    print('errors',errs);await b.close()
asyncio.run(main())
