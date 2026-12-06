# 2回目の押しの測り方の確かめ：小さい画面（コマ数が多い）で、ねらったずれと測ったずれをくらべる
import asyncio,os,mimetypes,json,sys,time
from playwright.async_api import async_playwright
ROOT='/home/claude/game'
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0].split('#')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':120,'height':240})
    await pg.route('http://app.local/**',handle);await pg.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    pg.on('pageerror',lambda e:print('PAGEERROR',str(e)[:300],flush=True))
    await pg.goto('http://app.local/test.html#career')
    for i in range(400):
      if await pg.evaluate('!!(window.__g&&__g.GREADY)'):break
      await pg.wait_for_timeout(250)
    await pg.evaluate("()=>{__cs.start({mode:'bp',theme:'vel',n:12,label:'投げ込み',ab:{vel:60,ctl:50,brk:40},ars:[{i:0,lv:0,k:1}],hand:{ph:1},park:'school'})}")
    await pg.evaluate("""()=>{window.__es=[];window.__d=setInterval(()=>{const G=__g,P=G.PIT,b=document.getElementById('throwB'),tap=()=>b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}));if(!__cs.CS||!__cs.CS.bp)return;
      if(G.MODE==='ready'&&!b.disabled){window.__e=(Math.random()-.5)*.2;tap()}else if(G.MODE==='pitch'&&P&&P.rel&&P.rel.q==null&&G.gtNow()>=P.rel.T+window.__e){tap();window.__es.push([Math.round(window.__e*1000),Math.round(P.rel.e*1000),+P.rel.q.toFixed(2)])}},1)}""")
    for i in range(240):
      if await pg.evaluate("!!document.getElementById('bpOk')"):break
      await pg.wait_for_timeout(500)
    print('fps',await pg.evaluate('(()=>{const t0=performance.now();let n=0;return new Promise(r=>{const f=()=>{n++;if(performance.now()-t0>1000)r(n);else requestAnimationFrame(f)};f()})})()'))
    print('[ねらい, 測り, q]',await pg.evaluate('window.__es'))
    await b.close()
asyncio.run(main())
