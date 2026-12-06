# 3Dの試合で自分が投げたときの相手打者の強さを、打席の単位で測る。usage: simpit.py '[{"ce":1,...},...]' N
import asyncio,os,mimetypes,json,sys,time
from playwright.async_api import async_playwright
ROOT='/home/claude/game';N=int(sys.argv[2]) if len(sys.argv)>2 else 300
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
    for c in json.loads(sys.argv[1]):
      t0=time.time();tot=None
      for j in range(max(1,N//100)):
        r=await pg.evaluate("(c)=>__g.simPit(100,c)",c)
        if tot is None:tot={k:v for k,v in r.items() if isinstance(v,int)}
        else:
          for k in tot:tot[k]+=r[k]
      h=tot['1B']+tot['2B']+tot['3B']+tot['HR'];pa=tot['pa'];ab=pa-tot['BB']
      print(json.dumps(c),'| K%% %.3f BB%% %.3f AVG %.3f OBP %.3f HR%% %.3f XBH %d | P/PA %.2f swing%% %.2f miss/sw %.2f foul/sw %.2f | GO %d FO %d | R/9 %.2f P/inn %.1f | %.0fs'%(tot['K']/pa,tot['BB']/pa,h/ab,(h+tot['BB'])/pa,tot['HR']/pa,tot['2B']+tot['3B'],tot['np']/pa,tot['sw']/tot['np'],tot['miss']/max(1,tot['sw']),tot['foul']/max(1,tot['sw']),tot['GO'],tot['FO'],tot['runs']*27/max(1,tot['outs']),tot['np']*3/max(1,tot['outs']),time.time()-t0),flush=True)
    await b.close()
asyncio.run(main())
