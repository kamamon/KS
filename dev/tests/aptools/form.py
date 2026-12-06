# フォームを決める画面を開き、形を変えたコマを撮って並べる。usage: form.py OUT '[[kind,form,cam,hold,pre-js],...]' [cropH]
import asyncio,os,mimetypes,json,sys,time
from playwright.async_api import async_playwright
from PIL import Image
ROOT='/home/claude/game';OUT=sys.argv[1];JOBS=json.loads(sys.argv[2]);CH=int(sys.argv[3]) if len(sys.argv)>3 else 400
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0].split('#')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':390,'height':780})
    await pg.route('http://app.local/**',handle);await pg.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    pg.on('pageerror',lambda e:print('PAGEERROR',str(e)[:300],flush=True));pg.on('console',lambda m:print('CON',m.text[:200],flush=True) if m.type in('error','warning') and 'Failed to load' not in m.text else None)
    await pg.goto('http://app.local/test.html#career')
    for i in range(400):
      if await pg.evaluate('!!(window.__g&&__g.GREADY)'):break
      await pg.wait_for_timeout(250)
    ims=[]
    for j,job in enumerate(JOBS):
      kind,form,cam,hold,pre=job[:5];hand=job[5] if len(job)>5 else None
      await pg.evaluate("(a)=>{if(a[4])eval(a[4]);__cs.form(a[0],a[1],a[5]);__cs.cam(a[2]);__cs.hold(a[3])}",[kind,form,cam,hold,pre,hand]);await pg.wait_for_timeout(450)
      if os.environ.get('PROBE') and kind=='pit':print(j,json.dumps(form),hold,json.dumps(await pg.evaluate("__cs.probe()")),flush=True)
      f='/tmp/aptools/_f%d.png'%j;await pg.screenshot(path=f,clip={'x':0,'y':0,'width':390,'height':CH});ims.append(Image.open(f))
    cols=min(int(os.environ.get("COLS","6")),len(ims));rows=(len(ims)+cols-1)//cols;sc=float(os.environ.get("SC",".62"));w=int(390*sc);h=int(CH*sc)
    o=Image.new('RGB',(cols*w,rows*h),'#444')
    for i,im in enumerate(ims):o.paste(im.resize((w,h)),((i%cols)*w,(i//cols)*h))
    o.save(OUT,quality=85);print('saved',OUT,o.size);await b.close()
asyncio.run(main())
