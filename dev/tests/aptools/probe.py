import asyncio,os,mimetypes,json,sys
from playwright.async_api import async_playwright
ROOT='/home/claude/career'
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');pg=await b.new_page(viewport={'width':390,'height':844})
    await pg.route('http://app.local/**',handle);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:400]))
    await pg.goto('http://app.local/index.html')
    r=await pg.evaluate("""async()=>{__c.quick({pos:'SS',sch:'chuken',type:'bal'});const out=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));
      for(let k=0;k<9;k++){const bs=[...document.querySelectorAll('main [data-a],#app [data-a]')].filter(b=>!b.closest('nav')).map(b=>b.dataset.a+':'+(b.dataset.v||''));out.push([__c.S.day,__c.S.step,[...new Set(bs)].join(' ')]);
        const o=document.querySelector('#ovl button[data-i]');if(o){o.click();await wait(30);continue}
        const b=document.querySelector('[data-a=prac][data-v="0"]')||document.querySelector('[data-a=free][data-v=sleep]')||document.querySelector('[data-a=next]')||document.querySelector('[data-a=game]');if(b){b.click();await wait(60)}}
      return out}""")
    for x in r: print(x)
    print(errs);await b.close()
asyncio.run(main())
