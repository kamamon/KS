import asyncio,os,mimetypes,json,sys
from playwright.async_api import async_playwright
from PIL import Image
ROOT='/home/claude/career'
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');pg=await b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    await pg.route('http://app.local/**',handle);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:500]))
    await pg.goto('http://app.local/index.html')
    # 3年分をおまかせで進めてから、画面を見る（進路の前で止める）
    r=await pg.evaluate("""async()=>{window.__ci=setInterval(()=>{const b=document.querySelector("#ovl button[data-i]");if(b&&!window.__hold)b.click()},2);__c.quick({pos:'SS',sch:'chuken',type:'bal',hand:'右投両打'});const S=__c.S,P=__c.PEOPLE;
      for(const n of ['真柴 大地','水野 花','権藤 厳','五十嵐 隼','森下 琴音','丹羽 智','堀内 義男','九条 煌','父','母']){const p=P.find(x=>x.n===n);S.rel[p.i]={b:80,n:9,d:-9}}
      let wk=0;while(__c.S.scr==='main'&&wk<60){await __c.autoRun('week');wk++}__c.gainTrait('ch');__c.gainTrait('cx');__c.S.cond=1;return {day:S.day,tr:Object.keys(S.tr),news:S.news.length,album:S.album.length,cond:S.cond}}""")
    print(json.dumps(r,ensure_ascii=False))
    await pg.evaluate("window.__hold=1");shots=[]
    async def shot(name,full=False):
      f='/tmp/aptools/lf_%s.png'%name;await pg.screenshot(path=f,full_page=full);shots.append(f)
    await pg.click('nav [data-v=main]');await pg.wait_for_timeout(200);await shot('main')
    await pg.click('nav [data-v=status]');await pg.wait_for_timeout(200);await pg.evaluate("document.querySelector('.cnd').scrollIntoView({block:'center'})");await shot('status')
    await pg.click('nav [data-v=rec]');await pg.wait_for_timeout(200);await pg.evaluate("document.querySelector('.nws')&&document.querySelector('.nws').scrollIntoView({block:'start'});scrollBy(0,-80)");await shot('rec')
    if await pg.query_selector('.nws'):
      await pg.click('.nws');await pg.wait_for_timeout(250);await shot('news');await pg.click('#ovl button[data-i]');await pg.wait_for_timeout(150)
    await pg.evaluate("document.querySelector('.alb')&&document.querySelector('.alb').scrollIntoView({block:'start'});scrollBy(0,-80)");await shot('album')
    # 結末
    await pg.evaluate("window.__hold=0");r=await pg.evaluate("""async()=>{let wk=0;while(__c.S.scr==='main'&&wk<300){await __c.autoRun('week');wk++}return {scr:__c.S.scr,res:__c.S.end&&__c.S.end.res,sc:__c.S.end&&+__c.S.end.sc.toFixed(1),tr:Object.keys(__c.S.tr),album:__c.S.album.length,news:__c.S.news.length}}""");print(json.dumps(r,ensure_ascii=False))
    await pg.evaluate("window.__hold=1;scrollTo(0,0)");await pg.wait_for_timeout(200);await shot('end1')
    print('paths',await pg.evaluate("[...document.querySelectorAll('[data-a=path]')].map(b=>b.textContent)"))
    await pg.click('[data-a=path][data-v=univ1]');await pg.wait_for_timeout(250);await shot('end2');await pg.evaluate("scrollTo(0,700)");await pg.wait_for_timeout(100);await shot('end3')
    ims=[Image.open(f) for f in shots];W=sum(i.width for i in ims[:4]);o=Image.new('RGB',(780*4,1688*2),'white')
    for i,im in enumerate(ims[:8]):o.paste(im.crop((0,0,780,1688)),((i%4)*780,(i//4)*1688))
    o=o.resize((780*2,1688));o.save('/tmp/aptools/lf_sheet.jpg',quality=82);print('errors',errs[:5]);await b.close()
asyncio.run(main())
