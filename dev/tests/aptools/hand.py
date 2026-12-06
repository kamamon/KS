# 投打6通り：打席に入る側・相性・打席の結果・3年通し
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
    r=await pg.evaluate("""()=>{const out={};for(const h of ['右投右打','右投左打','右投両打','左投左打','左投右打','左投両打']){__c.quick({pos:'SS',sch:'chuken',type:'bal',hand:h});const S=__c.S,H=__c.handOf(h),row={ph:H.ph,bat:H.bat};
        for(const oph of [1,-1]){const G={oph,lv:50,q:.5};row['side'+oph]=__c.batSide(G);row['plat'+oph]=__c.platoon(G);let hit=0,ab=0,N=40000;for(let i=0;i<N;i++){const o=__c.simPA(50-__c.platoon(G),.5);if(o!=='BB'){ab++;if(o!=='K'&&o!=='OUT')hit++}}row['avg'+oph]=+(hit/ab).toFixed(3)}
        row.avg=+(row.avg1*.75+row['avg-1']*.25).toFixed(3);out[h]=row}return out}""")
    for k,v in r.items(): print(k,json.dumps(v))
    # 選手づくりの画面
    await pg.evaluate("localStorage.clear()");await pg.reload();await pg.click('[data-a=new]');await pg.wait_for_timeout(300)
    await pg.click('[data-a=hand][data-v="右投両打"]') if await pg.query_selector('[data-a=hand][data-v="右投両打"]') else print('no chip', await pg.evaluate("[...document.querySelectorAll('.chips button')].slice(0,12).map(b=>b.dataset.a+':'+b.dataset.v+':'+b.dataset.k).join(' ')"))
    await pg.wait_for_timeout(200);await pg.screenshot(path='hand_create.jpg',type='jpeg',quality=80)
    print('C.hand',await pg.evaluate("__c.C&&__c.C.hand"))
    # 3年通し（おまかせ）
    await pg.evaluate("""()=>{window.__ci=setInterval(()=>{const b=document.querySelector("#ovl button[data-i]");if(b)b.click()},2)}""")
    for h,pos in [('右投両打','SS'),('左投右打','P'),('左投両打','OF'),('左投右打','SS')]:
      r=await pg.evaluate("""async(cfg)=>{__c.quick(cfg);let wk=0;while(__c.S.scr==='main'&&wk<400){await __c.autoRun('week');wk++}const S=__c.S,o=S.st.o;return {hand:S.hand,pos:S.pos,days:S.day,scr:S.scr,ovr:+__c.ovr().toFixed(1),g:o.g,avg:+(o.ab?o.h/o.ab:0).toFixed(3),ab:o.ab,ip:o.ip}}""",{'sch':'chuken','pos':pos,'type':'bal','hand':h})
      print(json.dumps(r,ensure_ascii=False))
    print('errors',errs[:5]);await b.close()
asyncio.run(main())
