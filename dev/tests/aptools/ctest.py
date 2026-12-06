# 育成モードを自動で3年間回す。usage: ctest.py  （学校4種×投手/野手×タイプ）
import asyncio,os,mimetypes,json,sys
from playwright.async_api import async_playwright
ROOT='/home/claude/career';N=int(sys.argv[1]) if len(sys.argv)>1 else 1
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');pg=await b.new_page(viewport={'width':390,'height':844})
    await pg.route('http://app.local/**',handle);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
    await pg.goto('http://app.local/index.html')
    for sch in ['meimon','kyogo','chuken','jaku']:
      for pos,typ in [('SS','bal'),('P','bal'),('OF','sozai')]:
        for it in range(N):
          r=await pg.evaluate("""async(cfg)=>{if(!window.__ci)window.__ci=setInterval(()=>{const b=document.querySelector("#ovl button[data-i]");if(b)b.click()},2);__c.quick(cfg);const roles={};let wk=0,first=null;while(__c.S.scr==='main'&&wk<400){await __c.autoRun('week');wk++;const S=__c.S;roles[S.role]=(roles[S.role]||0)+1;if(!first&&S.role==='レギュラー')first=S.day}
            const S=__c.S,P=S.pos==='P',o=S.st.o;return {days:S.day,ovr0:null,ovr:+__c.ovr().toFixed(1),ev:Math.round(S.eval),fame:+S.fame.toFixed(1),inj:S.nInj,first,roles,res:S.end&&S.end.res,sc:S.end&&+S.end.sc.toFixed(1),hist:S.hist.length,st:P?[o.g,o.ip,+(o.ip?o.er*9/o.ip:0).toFixed(2),o.w]:[o.g,+(o.ab?o.h/o.ab:0).toFixed(3),o.hr,o.rbi],ab:Object.fromEntries(Object.entries(S.ab).map(([k,v])=>[k,Math.round(v)]))}}""",{'sch':sch,'pos':pos,'type':typ})
          print(sch,pos,typ,json.dumps(r,ensure_ascii=False))
    print('errors',errs[:5]);await b.close()
asyncio.run(main())
