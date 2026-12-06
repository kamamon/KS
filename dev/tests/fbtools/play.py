# 試合で打球を指定して1プレーを撮る。usage: play.py tag "[ev,la,spray]" "t1,t2,..." [pre-js]  env: CAM="px,py,pz;lx,ly,lz;fov"（なければ試合のカメラ）, UF=1（自分が打つ側）, COLS
import asyncio,os,mimetypes,json,sys
from playwright.async_api import async_playwright
from PIL import Image
ROOT='/home/claude/game'
tag=sys.argv[1];hit=sys.argv[2];times=[float(x) for x in sys.argv[3].split(',')];pre=sys.argv[4] if len(sys.argv)>4 else ''
W=int(os.environ.get('VW','390'));H=int(os.environ.get('VH','844'));CAM=os.environ.get('CAM');COLS=int(os.environ.get('COLS','6'));SC=float(os.environ.get('SC','.42'))
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0]
  fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':W,'height':H})
    await pg.route('http://app.local/**',handle);await pg.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://app.local/test.html')
    for i in range(400):
      if await pg.evaluate('!!(window.__g&&__g.GREADY)'):break
      await pg.wait_for_timeout(250)
    await pg.evaluate("__g.setUF(0);document.getElementById('goB').click();1");await pg.wait_for_timeout(2300)
    if pre: print('pre ->',await pg.evaluate(pre));await pg.wait_for_timeout(400)
    await pg.evaluate(f"__g.forceHit({hit});__g.startPitch();__g.autoBat(0,0);1")
    r=await pg.evaluate("new Promise(r=>{const f=()=>{const P=__g.PIT;if(P&&P.contact!=null){__g.setTS(0);r(JSON.stringify({o:P.o&&{k:P.o.k,f:P.o.f&&P.o.f.n,tfd:P.o.tfd,tOut:P.o.tOut,how:P.o.how,tc:P.o.tc},ev:P.HIT.ev,la:P.HIT.la,slide:__g.PLAY&&__g.PLAY.slide,fb:__g.FB.catch,dt:__g.gt-P.contact}))}else setTimeout(f,3)};f()})")
    print('play ->',r)
    if CAM:
      a,l,f=CAM.split(';');await pg.evaluate(f"__g.camO([{a}],[{l}],{f})")
      await pg.add_style_tag(content='#g{display:none!important}')
    CAMJS=os.environ.get('CAMJS')
    if CAMJS: await pg.add_style_tag(content='#g{display:none!important}');await pg.evaluate('window.__R=__g.PLAY&&__g.PLAY.batter&&__g.PLAY.batter.R')
    ims=[]
    for t in times:
      await pg.evaluate(f"(()=>{{const P=__g.PIT;if(P)__g.adv(P.contact+{t}-__g.gt)}})()");await pg.wait_for_timeout(int(os.environ.get('WAIT','260')))
      if CAMJS: await pg.evaluate(CAMJS);await pg.wait_for_timeout(200)
      fn=f'/tmp/rs/{tag}_f.png';await pg.screenshot(path=fn);ims.append(Image.open(fn).convert('RGB'))
    w,h=int(W*SC),int(H*SC);n=len(ims);rows=(n+COLS-1)//COLS
    S=Image.new('RGB',(w*min(n,COLS),h*rows),(255,255,255))
    for i,im in enumerate(ims):S.paste(im.resize((w,h)),((i%COLS)*w,(i//COLS)*h))
    S.save(f'/tmp/rs/{tag}.jpg',quality=85);print('lean',await pg.evaluate("(window.__lean||[]).join(' ')"));print(S.size,'log',await pg.evaluate("(window.__glog||[]).slice(-3).join(' | ')"),'errors:',errs[:6]);await b.close()
asyncio.run(main())
