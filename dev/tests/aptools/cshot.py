import asyncio,os,mimetypes
from playwright.async_api import async_playwright
from PIL import Image
ROOT='/home/claude/career'
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');pg=await b.new_page(viewport={'width':390,'height':844},device_scale_factor=1)
    await pg.route('http://app.local/**',handle);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
    await pg.goto('http://app.local/index.html');n=[0];shots=[]
    async def shot(full=False):
      f=f'/tmp/rs/c_{n[0]}.png';n[0]+=1;await pg.wait_for_timeout(250);await pg.screenshot(path=f,full_page=full);shots.append(f)
    await shot()
    await pg.click('text=はじめから');await pg.fill('#nm','一ノ瀬 翔');await shot(True)
    await pg.click('text=カスタム（自由に決める）');await shot(True)
    await pg.click('text=タイプから選ぶ');await pg.click('text=進路を選ぶ');await shot(True)
    await pg.click('.sch >> nth=1');await shot()
    await pg.click('text=練習する（ミニゲーム）');await pg.wait_for_timeout(1200);await shot()
    await pg.click('#mgskip');await shot(True)
    await pg.click('[data-v="status"]');await shot(True)
    await pg.click('[data-v="plan"]');await shot(True)
    await pg.click('[data-v="main"]')
    # 金曜（紅白戦）まで進めて試合の結果を出す
    await pg.evaluate("(async()=>{window.__ci=setInterval(()=>{const b=document.querySelector('#ovl button[data-i]');if(b&&window.__go)b.click()},3);window.__go=1;while(__c.dayInfo(__c.today()).k!=='rw')await __c.autoRun('day');window.__go=0})()")
    await pg.wait_for_timeout(600);await shot()
    await pg.click('[data-a="game"][data-v="0"]');await shot()
    await pg.click('#ovl button[data-i="0"]');await shot(True)
    await pg.evaluate("(async()=>{window.__go=1;let i=0;while(__c.S.scr==='main'&&i++<400)await __c.autoRun('week');window.__go=0})()")
    await pg.wait_for_timeout(500);await shot(True)
    print('errors',errs[:5],len(shots))
    ims=[Image.open(f).convert('RGB') for f in shots];H=1100;th=[im.resize((int(im.size[0]*min(1,H/im.size[1])*.62) if im.size[1]>H else int(390*.62),int(min(im.size[1],H)*.62) if im.size[1]<=H else int(H*.62))) for im in ims]
    for k in range(0,len(th),7):
      row=th[k:k+7];W=sum(t.size[0] for t in row)+8*len(row);S=Image.new('RGB',(W,max(t.size[1] for t in row)),(40,44,52));x=0
      for t in row:S.paste(t,(x,0));x+=t.size[0]+8
      S.save(f'/tmp/rs/career_{k//7}.jpg',quality=84);print(S.size)
    await b.close()
asyncio.run(main())
