# 振りかぶったコマ（両手を頭の上で合わせる）の腕の角度を探す
import asyncio,os,mimetypes,json,sys
from playwright.async_api import async_playwright
ROOT='/home/claude/game'
W1={"hip":{"x":-20,"y":-3,"z":-4,"yaw":76,"pitch":0,"roll":0},"sp":{"p":-5,"y":0,"r":0},"hd":{"y":8,"p":6},"ra":{"az":22,"el":58,"f":98,"rot":-30,"pr":10},"rh":{"p":10,"y":0},"la":{"az":-22,"el":58,"f":98,"rot":-30,"pr":10},"lh":{"p":10,"y":0},"ll":{"x":-50,"y":0,"z":-20,"k":-70,"fp":0,"fy":70,"fr":0},"rl":{"x":-4,"y":0,"z":0,"k":-70,"fp":0,"fy":72,"fr":0}}
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0].split('#')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
JS="""(W1)=>{__cs.form('pit',{start:'wind'});let cur={az:22,el:58,f:98,rot:-30},best=1e9,bp=null,step=30;
 const cost=d=>{const w=JSON.parse(JSON.stringify(W1));Object.assign(w.ra,d);Object.assign(w.la,d,{az:-d.az});__cs.wind({w1:w});const p=__cs.poseAt(.75),T=[p.head[0],p.head[1]+14,p.head[2]-16];let c=0;for(let i=0;i<3;i++)c+=(p.hand[i]-T[i]-(i===0?5:0))**2+(p.gl[i]-T[i]+(i===0?5:0))**2;return[c,p]};
 let r=cost(cur);best=r[0];bp=r[1];
 for(let i=0;i<500;i++){const d=Object.assign({},cur),ks=['az','el','f','rot'],k=ks[Math.random()*4|0];d[k]+=(Math.random()*2-1)*step;d.f=Math.max(20,Math.min(140,d.f));d.az=Math.max(10,Math.min(40,d.az));d.el=Math.min(80,d.el);r=cost(d);if(r[0]<best){best=r[0];bp=r[1];cur=d}if(i%80===79)step*=.6}
 cost(cur);return {cur:Object.fromEntries(Object.entries(cur).map(([k,v])=>[k,Math.round(v)])),err:Math.round(Math.sqrt(best)),hand:bp.hand,gl:bp.gl,head:bp.head,elbow:bp.elbow,sh:bp.sh}}"""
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
    print(json.dumps(await pg.evaluate(JS,W1)));await b.close()
asyncio.run(main())
