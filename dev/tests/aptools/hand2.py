import asyncio,os,mimetypes,json,sys
from playwright.async_api import async_playwright
ROOT='/home/claude/career'
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');pg=await b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    await pg.route('http://app.local/**',handle);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:400]))
    await pg.goto('http://app.local/index.html');await pg.click('[data-a=new]');await pg.wait_for_timeout(300)
    await pg.click('[data-a=set][data-k=hand][data-v="右投両打"]');await pg.wait_for_timeout(200);await pg.screenshot(path='hand_create.jpg',type='jpeg',quality=80)
    print('C.hand',await pg.evaluate("__c.C&&__c.C.hand"),flush=True)
    for n in range(3):
      await pg.evaluate("""async()=>{__c.quick({pos:'SS',sch:'jaku',type:'bal',hand:'右投両打'});window.__ci=window.__ci||setInterval(()=>{const b=document.querySelector("#ovl button[data-i]");if(b&&!window.__hold)b.click()},5);for(let i=0;i<40;i++){if(document.querySelector('[data-a=game]'))break;await __c.autoRun('day')}__c.S.role='レギュラー';__c.S.eval=92;__c.S.hp=90}""")
      await pg.wait_for_timeout(150);await pg.evaluate("window.__hold=1")
      if not await pg.query_selector('[data-a=game][data-v="3d"]'): print('no game btn',flush=True);continue
      await pg.click('[data-a=game][data-v="3d"]')
      try: await pg.wait_for_selector('#gm .gmt',timeout=30000)
      except Exception as e: print('no turn',flush=True);await pg.evaluate("window.__hold=0");continue
      t=await pg.evaluate("document.querySelector('#gm .gmt').innerText.replace(/\\n/g,' / ')");print('TURN',t,flush=True)
      if n==0: await pg.screenshot(path='hand_turn.jpg',type='jpeg',quality=80)
      await pg.click('#gm [data-g=all]');await pg.wait_for_timeout(1500)
      lg=await pg.evaluate("[...document.querySelectorAll('#gm p')].map(p=>p.innerText).filter(t=>/相手の先発は|相手の投手交代/.test(t))");print('LOG',lg,flush=True)
      await pg.evaluate("(()=>{const b=[...document.querySelectorAll('#gm button')][0];if(b)b.click();window.__hold=0})()");await pg.wait_for_timeout(400)
    print('errors',errs[:5],flush=True);await b.close()
asyncio.run(main())
