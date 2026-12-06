import asyncio,os,mimetypes,json,sys,time
from playwright.async_api import async_playwright
ROOT='/home/claude/game';DUR=float(sys.argv[1]) if len(sys.argv)>1 else 60;TS=sys.argv[2] if len(sys.argv)>2 else '3'
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0]
  fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':420,'height':860})
    await pg.route('http://app.local/**',handle);await pg.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    last=[]
    def oncon(m):
      if m.text.startswith('SMK'):last.append(m.text);last[:]=last[-9:]
    pg.on('console',oncon);pg.on('pageerror',lambda e:print('PAGEERROR',str(e)[:300],flush=True));pg.on('crash',lambda *_:print('CRASH',flush=True))
    await pg.goto('http://app.local/test.html')
    for i in range(400):
      if await pg.evaluate('!!(window.__g&&__g.GREADY)'):break
      await pg.wait_for_timeout(250)
    await pg.evaluate("__g.setUF(0);document.getElementById('goB').click();1");await pg.wait_for_timeout(2300)
    await pg.evaluate("""(()=>{__g.setTS(%s);window.__n=0;setInterval(()=>{try{const G=__g;if(window.__m!==G.MODE+G.GAME.balls+G.GAME.strikes+G.GAME.outs){window.__m=G.MODE+G.GAME.balls+G.GAME.strikes+G.GAME.outs;console.log('SMK mode '+window.__m+' gt='+G.gt.toFixed(2)+' top='+G.GAME.top+' bases='+G.GAME.bases.map(b=>b?1:0).join(''))}if(G.GAME.over){const b=document.getElementById('goB');b&&b.click();return}
      if(G.MODE==='ready'&&document.getElementById('ctlPit').classList.contains('on')){G.setSel([0,1,3,4,5,6][Math.random()*6|0],1+(Math.random()*3|0),1+(Math.random()*3|0));G.startPitch();window.__n++}
      const P=G.PIT;if(G.MODE==='pitch'&&P&&!P._a){P._a=1;if(document.getElementById('ctlBat').classList.contains('on')&&Math.random()<.75)G.autoBat((Math.random()-.5)*.1,(Math.random()-.5)*.04)}
      if(P&&P.HIT&&!P._h){P._h=1;const v=P.HIT.vo;console.log('SMK hit ev='+P.HIT.ev.toFixed(0)+' la='+P.HIT.la.toFixed(1)+' sp='+(Math.atan2(v.x,v.z)*57.3).toFixed(1)+' bases='+G.GAME.bases.map(b=>b?1:0).join('')+' outs='+G.GAME.outs+' gt='+G.gt.toFixed(2))}
      if(P&&P.o&&!P._o){P._o=1;console.log('SMK play '+JSON.stringify({k:P.o.k,f:P.o.f&&P.o.f.n,tfd:P.o.tfd,tOut:P.o.tOut,how:P.o.how,tc:P.o.tc,slide:G.PLAY&&G.PLAY.slide,c:G.FB.catch&&G.FB.catch.name}))}
      }catch(e){console.log('SMK ERR '+e)}},15);return 1})()"""%TS)
    t0=time.time()
    while time.time()-t0<DUR:
      try:
        r=await asyncio.wait_for(pg.evaluate("JSON.stringify({n:window.__n,gt:+__g.gt.toFixed(1),mode:__g.MODE,inn:__g.GAME.inn,sc:__g.GAME.score})"),timeout=12)
      except Exception as e:
        print('HANG/timeout',type(e).__name__,'last:',*last,sep='\n  ',flush=True);await b.close();return
      await asyncio.sleep(4)
    print('OK',r,'| log tail:',await pg.evaluate("(window.__glog||[]).length"),flush=True);await b.close()
asyncio.run(main())
