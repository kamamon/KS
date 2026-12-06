# 3Dの登板：球速ごとの打たれ方（今の仕組み）。usage: pit0.py N
import asyncio,os,mimetypes,json,sys,time
from playwright.async_api import async_playwright
ROOT='/home/claude/game';N=int(sys.argv[1]) if len(sys.argv)>1 else 300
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
    await pg.goto('http://app.local/test.html#career')
    for i in range(400):
      if await pg.evaluate('!!(window.__g&&__g.GREADY)'):break
      await pg.wait_for_timeout(250)
    for lv in [45,55,65]:
      for vel in [30,45,60,70,80,92]:
        sc={'mode':'pit','inn':1,'top':True,'outs':0,'bases':[0,0,0],'score':[0,0],'lv':lv,'label':'t','ab':{'vel':vel,'ctl':50,'brk':40},'ars':[{'i':0,'lv':0,'k':1},{'i':3,'lv':3,'k':1},{'i':5,'lv':2,'k':0}],'bat':0,'pleft':200,'pmax':100}
        await pg.evaluate("(c)=>__cs.start(c)",sc);await pg.wait_for_timeout(200)
        cs=await pg.evaluate("()=>({ce:__cs.CS.ce,cpf:__cs.CS.cpf,ctl:__cs.CS.ctl,f:__cs.CS.f,pr:__cs.CS.pr})")
        t0=time.time();tot=None
        for j in range(max(1,N//100)):
          r=await pg.evaluate("(o)=>__g.simPit(100,o)",{'ce':cs['ce'],'cpf':cs['cpf'],'ct':.62,'ctl':cs['ctl']})
          if tot is None:tot=dict(r)
          else:
            for k in tot:tot[k]+=r[k]
        pa=tot['pa'];h=tot['1B']+tot['2B']+tot['3B']+tot['HR'];ab=pa-tot['BB'];ip=tot['outs']/3
        print('lv %d vel %d (%dkm/h) pr %.0f ce %.2f cpf %.3f | AVG %.3f K%% %.3f BB%% %.3f HR%% %.3f HR/9 %.2f R/9 %.2f miss/sw %.2f | %.0fs'%(lv,vel,108+vel*.62,cs['pr'],cs['ce'],cs['cpf'],h/ab,tot['K']/pa,tot['BB']/pa,tot['HR']/pa,tot['HR']/max(1,ip)*9,tot['runs']/max(1,ip)*9,tot['miss']/max(1,tot['sw']),time.time()-t0),flush=True)
    await b.close()
asyncio.run(main())
