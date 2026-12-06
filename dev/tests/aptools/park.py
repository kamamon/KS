# 球場4種を、打席と登板の見え方で撮る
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
    sb={'n':['県立東川','白鷺学園'],'ls':[[0,2,0],[1,0]],'me':0}
    for mode in ['bat','pit']:
      for park in ['school','local','pref','koshien']:
        sc={'mode':mode,'inn':3,'top':mode=='pit','outs':1,'bases':[1,0,0],'score':[2,1],'lv':50,'label':'夏の甲子園 準決勝' if park=='koshien' else '練習試合','ab':{'con':50,'pow':50,'spd':50,'vel':50,'ctl':50,'brk':50},'ord':4,'bat':3,'np0':20,'pleft':60,'pmax':90,'ko':9,'lim':99,'park':park,'sb':sb,'pn':'御影','duel':'御影' if park=='koshien' else None,'bn':['佐藤','鈴木','高橋','九条','伊藤','渡辺','山本','中村','小林'],'rv':{'slot':3,'name':'九条'} if park in('koshien','pref') else None}
        if mode=='pit': sb2=dict(sb);sc['top']=False;sc['sb']={'n':['白鷺学園','県立東川'],'ls':[[1,0,2],[0,2]],'me':1}
        await pg.evaluate("(c)=>__cs.start(c)",sc);await pg.wait_for_timeout(2600)
        f='/tmp/aptools/park_%s_%s.png'%(mode,park);await pg.screenshot(path=f);ims.append(Image.open(f))
        print(mode,park,await pg.evaluate("document.getElementById('who').textContent"),flush=True)
    o=Image.new('RGB',(390*4,780*2))
    for i,im in enumerate(ims):o.paste(im,((i%4)*390,(i//4)*780))
    o.save('/tmp/aptools/park_sheet.jpg',quality=84);print('errors',errs[:4]);await b.close()
asyncio.run(main())
