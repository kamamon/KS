import asyncio,os,mimetypes,json,sys,time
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
    ims=[];sb={'n':['県立東川','白鷺学園'],'ls':[[0,2,0],[1,0]],'me':0}
    hb=await pg.evaluate("__g.HB?[__g.HB.x,__g.HB.z]:null");print('HB',hb,flush=True)
    for park in ['school','local','pref','koshien']:
      sc={'mode':'bat','inn':3,'top':False,'outs':1,'bases':[1,0,0],'score':[2,1],'lv':50,'label':'t','ab':{'con':50,'pow':50,'spd':50},'ord':4,'park':park,'sb':sb}
      await pg.evaluate("(c)=>__cs.start(c)",sc);await pg.wait_for_timeout(700)
      for cam in [[[0,3,-10],[0,14,60],50],[[0,2.2,22],[0,6,-10],55],[[-30,9,30],[40,6,10],60]]:
        await pg.evaluate("(c)=>{__g.camO(c[0],c[1],c[2]);document.getElementById('g').style.visibility='hidden'}",cam);await pg.wait_for_timeout(500)
        f='/tmp/aptools/_pk.png';await pg.screenshot(path=f,clip={'x':0,'y':0,'width':390,'height':520});ims.append(Image.open(f).copy())
      await pg.evaluate("__g.camO(null);document.getElementById('g').style.visibility=''")
    o=Image.new('RGB',(390*3,520*4))
    for i,im in enumerate(ims):o.paste(im,((i%3)*390,(i//3)*520))
    o=o.resize((int(390*3*.8),int(520*4*.8)));o.save('/tmp/aptools/park_sheet2.jpg',quality=84);print('errors',errs[:4]);await b.close()
asyncio.run(main())
