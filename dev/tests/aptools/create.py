# 選手づくり：ポイントの割り振り・変化球・フォーム（3D）を画面の操作で通す
import asyncio,os,mimetypes,json,sys,time
from playwright.async_api import async_playwright
ROOT='/tmp/ctest';POS=sys.argv[1] if len(sys.argv)>1 else 'P'
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0].split('#')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':390,'height':780})
    await pg.route('http://app.local/**',handle);await pg.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    errs=[];pg.on('pageerror',lambda e:(errs.append(str(e)[:300]),print('PAGEERROR',str(e)[:300],flush=True)))
    await pg.goto('http://app.local/index.html');await pg.click('[data-a="new"]');await pg.fill('#nm','一ノ瀬 翔')
    await pg.click('[data-a="set"][data-k="pos"][data-v="%s"]'%POS);await pg.click('[data-a="set"][data-k="jh"][data-v="ken"]')
    async def tap(sel,n=1):
      for i in range(n):
        e=await pg.query_selector(sel)
        if not e or await e.is_disabled():return i
        await e.click()
      return n
    if POS=='P':
      await tap('[data-a="pt"][data-k="vel"][data-v="5"]',7);await tap('[data-a="pt"][data-k="ctl"][data-v="5"]',5);await tap('[data-a="pt"][data-k="sta"][data-v="5"]',4)
      print('sl lv+',await tap('[data-a="ars"][data-k="sl"][data-v="lv+"]',4),'sl k+',await tap('[data-a="ars"][data-k="sl"][data-v="k+"]',2),'cv lv+',await tap('[data-a="ars"][data-k="cv"][data-v="lv+"]',2),'st k+',await tap('[data-a="ars"][data-k="st"][data-v="k+"]',1),'fk lv+',await tap('[data-a="ars"][data-k="fk"][data-v="lv+"]',9))
    else:
      await tap('[data-a="pt"][data-k="con"][data-v="5"]',8);await tap('[data-a="pt"][data-k="pow"][data-v="5"]',6);await tap('[data-a="pt"][data-k="spd"][data-v="5"]',4);await tap('[data-a="pt"][data-k="fld"][data-v="5"]',20)
    print('C',await pg.evaluate("JSON.stringify({ab:__c.C.ab,pot:__c.C.pot,ars:__c.C.ars,left:document.querySelector('.ptbar b').textContent})"),flush=True)
    await pg.evaluate("scrollTo(0,document.querySelector('.ptbar').getBoundingClientRect().top+scrollY-330)");await pg.wait_for_timeout(150);await pg.screenshot(path='/tmp/aptools/cr_%s_1.jpg'%POS,type='jpeg',quality=80);await pg.evaluate("scrollTo(0,0)");await pg.wait_for_timeout(100);await pg.screenshot(path='/tmp/aptools/cr_%s_0.jpg'%POS,type='jpeg',quality=80)
    if POS=='P':
      await pg.evaluate("[...document.querySelectorAll('.card h4')].find(h=>h.textContent.startsWith('変化球')).scrollIntoView()");await pg.wait_for_timeout(150);await pg.screenshot(path='/tmp/aptools/cr_%s_2.jpg'%POS,type='jpeg',quality=80)
    kind='pit' if POS=='P' else 'bat'
    await pg.click('[data-a="form"]');t0=time.time();fr=None
    for i in range(400):
      fr=next((f for f in pg.frames if 'match.html' in f.url),None)
      if fr:
        try:
          if await fr.evaluate('!!(window.__cs&&__cs.FE)'):break
        except Exception:pass
      await pg.wait_for_timeout(250)
    print('form editor open after %.1fs'%(time.time()-t0),flush=True);await pg.wait_for_timeout(700)
    if kind=='pit':
      await fr.click('#feP .seg[data-k="slot"] button[data-v="-60"]');await fr.evaluate("(()=>{const e=document.querySelector('#feP input[data-k=\"twist\"]');e.value=60;e.dispatchEvent(new Event('input',{bubbles:true}))})()")
      await fr.evaluate("__cs.hold(1.7)")
    else:
      await fr.click('#feP .seg[data-k="lift"] button[data-v="2"]');await fr.evaluate("(()=>{const e=document.querySelector('#feP input[data-k=\"st.op\"]');e.value=70;e.dispatchEvent(new Event('input',{bubbles:true}))})()")
      await fr.evaluate("__cs.hold(0.82)")
    await pg.wait_for_timeout(600);await pg.screenshot(path='/tmp/aptools/cr_%s_3.jpg'%POS,type='jpeg',quality=80)
    await fr.click('#feP [data-f="ok"]');await pg.wait_for_timeout(500)
    print('form',await pg.evaluate("JSON.stringify(__c.C.form)"),'m3d',await pg.evaluate("document.getElementById('m3d').className"),flush=True)
    await pg.click('[data-a="toSchool"]');await pg.click('[data-a="pickSch"][data-v="chuken"]');await pg.wait_for_timeout(200)
    print('S',await pg.evaluate("JSON.stringify({role:__c.S.role,ev:__c.S.eval,jh:__c.S.jh,ars:__c.S.ars,form:__c.S.form,brk:__c.S.ab.brk,ovr:+__c.ovr().toFixed(1)})"),flush=True)
    await pg.click('nav [data-v="status"]');await pg.wait_for_timeout(200)
    await pg.evaluate("(()=>{const h=[...document.querySelectorAll('.card h4')].find(h=>h.textContent.startsWith('変化球')||h.textContent.startsWith('フォーム'));if(h)h.scrollIntoView()})()");await pg.wait_for_timeout(150);await pg.screenshot(path='/tmp/aptools/cr_%s_4.jpg'%POS,type='jpeg',quality=80)
    print('errors',errs[:5]);await b.close()
asyncio.run(main())
