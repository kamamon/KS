# 育成モードの3Dの打席を、人の打ち方のずれで測る。usage: bat3d.py '[{"lv":50,"con":50,"pow":50,"hum":"avg","ak":"norm"},...]' N
import asyncio,os,mimetypes,json,sys,time
from playwright.async_api import async_playwright
ROOT='/home/claude/game';N=int(sys.argv[2]) if len(sys.argv)>2 else 300
HUM={'nov':{'sa':.10,'st':.050,'se':.07},'avg':{'sa':.065,'st':.032,'se':.05},'pro':{'sa':.04,'st':.020,'se':.035}}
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
    for c in json.loads(sys.argv[1]):
      t0=time.time();tot=None;hum=HUM[c.get('hum','avg')];ak=c.get('ak','norm')
      await pg.evaluate("(ak)=>{try{localStorage.setItem('game_set',JSON.stringify({ak}))}catch(e){};if(__g.setAK)__g.setAK(ak)}",ak)
      sc={'mode':'bat','inn':1,'top':True,'outs':0,'bases':[0,0,0],'score':[0,0],'lv':c['lv'],'label':'t','ab':{'con':c['con'],'pow':c['pow'],'spd':c.get('spd',50)},'ord':3}
      await pg.evaluate("(c)=>__cs.start(c)",sc);await pg.wait_for_timeout(300)
      for j in range(max(1,N//100)):
        r=await pg.evaluate("(h)=>__g.simUserCS(100,h)",hum)
        if tot is None:tot=dict(r)
        else:
          for k in tot:tot[k]+=r[k]
      h=tot['1B']+tot['2B']+tot['3B']+tot['HR'];pa=tot['pa'];ab=pa-tot['BB']
      print('%-58s| AVG %.3f K%% %.3f BB%% %.3f HR%% %.3f XBH%% %.3f | P/PA %.2f zone %.2f sw %.2f chase/sw %.2f miss/sw %.2f foul/sw %.2f | GO %d FO %d | %.0fs'%(json.dumps(c),h/ab,tot['K']/pa,tot['BB']/pa,tot['HR']/pa,(tot['2B']+tot['3B'])/pa,tot['np']/pa,tot['zone']/tot['np'],tot['sw']/tot['np'],tot['chase']/max(1,tot['sw']),tot['miss']/max(1,tot['sw']),tot['foul']/max(1,tot['sw']),tot['GO'],tot['FO'],time.time()-t0),flush=True)
    await b.close()
asyncio.run(main())
