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
    ims=[]
    for mode,park in [('bat','koshien'),('pit','koshien'),('bat','school'),('pit','local')]:
      sb={'n':['県立東川','白鷺学園'],'ls':[[0,2,0],[1,0]],'me':0}
      sc={'mode':mode,'inn':3,'top':mode=='pit','outs':1,'bases':[0,0,0],'score':[2,1],'lv':50,'label':'夏の甲子園 準決勝' if park=='koshien' else '練習試合','ab':{'con':50,'pow':50,'spd':50,'vel':50,'ctl':50,'brk':50},'ord':4,'bat':3,'np0':20,'pleft':60,'pmax':90,'ko':9,'lim':99,'park':park,'sb':sb,'pn':'御影','intro':1,'bn':['佐藤','鈴木','高橋','九条','伊藤','渡辺','山本','中村','小林']}
      if mode=='pit': sc['top']=False;sc['sb']={'n':['白鷺学園','県立東川'],'ls':[[1,0,2],[0,2]],'me':1}
      await pg.evaluate("(c)=>__cs.start(c)",sc)
      for w in [450,1500,1700]:
        await pg.wait_for_timeout(w);f='/tmp/aptools/_in.png';await pg.screenshot(path=f);ims.append(Image.open(f).copy())
      print(mode,park,await pg.evaluate("__g.MODE"),flush=True)
    o=Image.new('RGB',(390*6,780*2))
    for i,im in enumerate(ims):o.paste(im,((i%6)*390,(i//6)*780))
    o=o.resize((int(390*6*.62),int(780*2*.62)));o.save('/tmp/aptools/intro_sheet.jpg',quality=84);print('errors',errs[:4]);await b.close()
asyncio.run(main())
