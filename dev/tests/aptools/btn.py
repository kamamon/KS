# 試合の日の「ミニゲームですませる」「おまかせ（結果だけ）」を押して、結果の画面まで行けるかを見る
import asyncio,os,mimetypes,json,sys
from playwright.async_api import async_playwright
ROOT='/home/claude/career'
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0].split('#')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');pg=await b.new_page(viewport={'width':390,'height':780})
    await pg.route('http://app.local/**',handle);errs=[];pg.on('pageerror',lambda e:(errs.append(str(e)[:300]),print('PAGEERROR',str(e)[:200])))
    await pg.goto('http://app.local/index.html')
    for pos,how in [('P','mini'),('SS','mini')]:
      await pg.evaluate("(c)=>{window.__noauto=0;if(!window.__ci)window.__ci=setInterval(()=>{if(window.__noauto)return;const b=document.querySelector('#ovl button[data-i]');if(b)b.click()},30);__c.quick({sch:'chuken',pos:c,type:'bal'})}",pos)
      for i in range(30):
        st=await pg.evaluate("(()=>{const I=__c.dayInfo(__c.today()),S=__c.S;return {k:I.k,step:S.step}})()")
        if st['k']=='rw' and st['step']==0:break
        await pg.evaluate("__c.autoRun('day')");await pg.wait_for_timeout(80)
      await pg.evaluate("window.__noauto=1");await pg.wait_for_timeout(150)
      await pg.click('[data-a="game"][data-v="%s"]'%how)
      if how=='mini':
        for i in range(120):
          if await pg.query_selector('#ovl .dlg'):break
          t=await pg.query_selector('#ovl .mg');
          if t:
            try:await pg.click('#mgtap',timeout=500)
            except Exception:pass
          await pg.wait_for_timeout(200)
      await pg.wait_for_timeout(400)
      d=await pg.query_selector('#ovl .dlg');print(pos,how,'→',(await d.inner_text()).replace('\n',' / ').replace('\t',' ')[:230] if d else None,flush=True)
      if pos=='P' and how=='auto':await pg.screenshot(path='/tmp/aptools/btn_auto.jpg',type='jpeg',quality=80)
      await pg.click('#ovl button[data-i]');await pg.wait_for_timeout(200)
      print('  step',await pg.evaluate("__c.S.step"),flush=True)
    # 記録の画面（投球回の表示）
    await pg.click('nav [data-v="rec"]');await pg.wait_for_timeout(200);print('REC:',(await pg.inner_text('table'))[:120].replace('\n',' / ').replace('\t',' '))
    print('errors',errs[:5]);await b.close()
asyncio.run(main())
