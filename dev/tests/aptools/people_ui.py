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
    await pg.goto('http://app.local/index.html')
    await pg.evaluate("""()=>{__c.quick({pos:'P',sch:'chuken',type:'bal'});const S=__c.S,P=__c.PEOPLE;S.day=40;const pickc=(c,n)=>P.filter(p=>p.cat===c).slice(0,n);
      let k=0;for(const [c,n] of [['mate',4],['sen',2],['staff',2],['rival',2],['fam',2],['town',2],['play',2],['med',1],['pro',1]])for(const p of pickc(c,n)){S.rel[p.i]={b:[96,74,52,30,8,-18,63,12,40][k%9],n:3+k,d:20-(k%4)*8};k++}
      S.rel[P.find(p=>p.cat==='mate').i].s=1;const m=P.find(p=>p.n==='真柴 大地');S.rel[m.i].b=50;S.rel[m.i].c=1;S.rel[m.i].cd=5;const kj=P.find(p=>p.n==='九条 煌');S.rel[kj.i].b=50;S.rel[kj.i].c=1}""")
    await pg.click('nav [data-v=people]');await pg.wait_for_timeout(200);await pg.screenshot(path='pp_tab.jpg',type='jpeg',quality=80,full_page=True)
    await pg.click('.pp:has-text("桐生")');await pg.wait_for_timeout(250);await pg.screenshot(path='pp_detail.jpg',type='jpeg',quality=80)
    await pg.click('#ovl button[data-i]');await pg.wait_for_timeout(150)
    await pg.click('.chips button >> nth=2');await pg.wait_for_timeout(150);await pg.screenshot(path='pp_cat.jpg',type='jpeg',quality=80)
    await pg.click('nav [data-v=main]');await pg.wait_for_timeout(150)
    await pg.click('[data-a=prac][data-v="0"]');await pg.wait_for_timeout(300)
    for _ in range(4):
      if await pg.query_selector('#ovl button[data-i]') and not await pg.query_selector('[data-a=free]'): await pg.click('#ovl button[data-i]');await pg.wait_for_timeout(200)
    await pg.screenshot(path='pp_free.jpg',type='jpeg',quality=80,full_page=True)
    await pg.click('[data-a=free][data-v=meet]');await pg.wait_for_timeout(300);await pg.screenshot(path='pp_pick.jpg',type='jpeg',quality=80)
    await pg.click('#ovl button[data-i="0"]');await pg.wait_for_timeout(300);await pg.screenshot(path='pp_event.jpg',type='jpeg',quality=80)
    t=await pg.evaluate("document.querySelector('#ovl')?.innerText");print(t)
    await pg.click('#ovl button[data-i="0"]');await pg.wait_for_timeout(300);await pg.screenshot(path='pp_after.jpg',type='jpeg',quality=80)
    print(await pg.evaluate("JSON.stringify(__c.S.msgs.slice(-3))"))
    print('errors',errs);await b.close()
asyncio.run(main())
