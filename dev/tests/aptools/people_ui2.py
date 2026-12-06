import asyncio,os,mimetypes,json,sys
from playwright.async_api import async_playwright
ROOT='/tmp/ctest'
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');pg=await b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    await pg.route('http://app.local/**',handle);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:400]))
    await pg.goto('http://app.local/index.html')
    await pg.evaluate("""()=>{__c.quick({pos:'SS',sch:'chuken',type:'bal'});const S=__c.S,P=__c.PEOPLE;S.day=40;let k=0;for(const p of P.filter(p=>p.cat==='fam'||p.cat==='play'||p.risk==='hard').slice(0,14)){S.rel[p.i]={b:[55,30,8,-18,76][k%5],n:3+k,d:10};k++}}""")
    await pg.click('nav [data-v=people]');await pg.wait_for_timeout(200);await pg.screenshot(path='pq_tab.jpg',type='jpeg',quality=80)
    i=await pg.evaluate("(()=>{const p=__c.PEOPLE.find(p=>p.risk==='tempt'&&p.cat==='play');__c.S.rel[p.i]={b:55,n:6,d:10};return p.i})()")
    await pg.click('nav [data-v=main]');await pg.click('nav [data-v=people]');await pg.wait_for_timeout(200)
    await pg.evaluate("(i)=>{document.querySelector('.pp[data-v=\"'+i+'\"]').click()}",i);await pg.wait_for_timeout(250);await pg.screenshot(path='pq_detail.jpg',type='jpeg',quality=80)
    await pg.click('#ovl button[data-i]');await pg.wait_for_timeout(150)
    # 誘惑のイベントが出るまで
    for n in range(60):
      await pg.evaluate("(i)=>{const r=__c.relOf(i);r.d=-99;window.__pe=__c.personEvent(__c.PEOPLE[i],false)}",i);await pg.wait_for_timeout(120)
      t=await pg.evaluate("document.querySelector('#ovl')?.innerText||''")
      if '遊びに誘われた' in t: await pg.screenshot(path='pq_tempt.jpg',type='jpeg',quality=80);await pg.click('#ovl button[data-i="0"]');await pg.wait_for_timeout(200);break
      await pg.click('#ovl button[data-i="1"]');await pg.wait_for_timeout(60)
    await pg.click('nav [data-v=main]');await pg.wait_for_timeout(200);await pg.screenshot(path='pq_main.jpg',type='jpeg',quality=80)
    print(await pg.evaluate("JSON.stringify(__c.S.msgs.slice(-2))"),n)
    print('errors',errs);await b.close()
asyncio.run(main())
