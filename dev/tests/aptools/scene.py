# 試合のページを #career で直接開き、場面を送って結果のメッセージを見る（交代・サヨナラ・打席の結果）
import asyncio,os,mimetypes,json,sys,time
from playwright.async_api import async_playwright
ROOT='/home/claude/game'
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0].split('#')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
DRV="""(()=>{__g.setTS(4);window.__msgs=[];window.addEventListener('message',e=>{if(e.data&&/^cs-/.test(e.data.type||''))window.__msgs.push(e.data)});window.__n=0;setInterval(()=>{try{const G=__g,P=G.PIT;if(!__cs.CS)return;
 if(__cs.CS.mode==='pit'){if(G.MODE==='ready'&&document.getElementById('ctlPit').classList.contains('on')){const ps=__cs.psel();G.setSel(ps[Math.random()*ps.length|0],1+(Math.random()*3|0),1+(Math.random()*3|0));G.startPitch();window.__n++}}
 else if(G.MODE==='pitch'&&P&&!P._a){P._a=1;const n=++window.__n;if(n%6===0)return;G.autoBat((Math.random()-.5)*.06,(Math.random()-.5)*.02)}
 }catch(e){console.log('DRV ERR '+e)}},15);return 1})()"""
SC=[('sta',{'mode':'pit','inn':3,'top':True,'outs':0,'bases':[0,0,0],'score':[1,2],'lv':50,'label':'テスト','ab':{'vel':50,'ctl':50,'brk':50},'bat':3,'np0':40,'pleft':4,'pmax':80,'ko':9,'lim':99}),
    ('ko',{'mode':'pit','inn':5,'top':False,'outs':0,'bases':[1,1,1],'score':[3,2],'lv':85,'label':'テスト','ab':{'vel':20,'ctl':20,'brk':20},'bat':2,'np0':60,'pleft':60,'pmax':90,'ko':2,'lim':99}),
    ('sayonara',{'mode':'pit','inn':9,'top':False,'outs':1,'bases':[0,1,1],'score':[2,2],'lv':85,'label':'テスト','ab':{'vel':20,'ctl':20,'brk':20},'bat':2,'np0':60,'pleft':60,'pmax':90,'ko':9,'lim':1}),
    ('bat1',{'mode':'bat','inn':7,'top':False,'outs':2,'bases':[0,1,0],'score':[3,4],'lv':45,'label':'テスト','ab':{'con':60,'pow':60,'spd':60},'ord':4}),
    ('bat2',{'mode':'bat','inn':1,'top':True,'outs':0,'bases':[1,0,1],'score':[0,0],'lv':45,'label':'テスト','ab':{'con':60,'pow':60,'spd':60},'ord':3}),
    ('bat3',{'mode':'bat','inn':4,'top':True,'outs':1,'bases':[1,1,1],'score':[1,0],'lv':45,'label':'テスト','ab':{'con':60,'pow':60,'spd':60},'ord':5})]
if len(sys.argv)>1:SC=[tuple(x) for x in json.load(open(sys.argv[1]))]
SHOT=set(os.environ.get('SHOT','sta,bat3').split(','))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':390,'height':780})
    await pg.route('http://app.local/**',handle);await pg.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    pg.on('pageerror',lambda e:print('PAGEERROR',str(e)[:300],flush=True));pg.on('console',lambda m:print('CON',m.text[:200],flush=True) if 'ERR' in m.text else None)
    await pg.goto('http://app.local/test.html#career')
    for i in range(400):
      if await pg.evaluate('!!(window.__g&&__g.GREADY)'):break
      await pg.wait_for_timeout(250)
    await pg.evaluate(DRV)
    for name,sc in SC:
      await pg.evaluate("(c)=>{window.__msgs=[];__cs.start(c)}",sc);t0=time.time();shot=False
      while time.time()-t0<150:
        await pg.wait_for_timeout(400)
        m=await pg.evaluate("window.__msgs")
        if not shot and time.time()-t0>float(os.environ.get('SHOTT','2.5')):
          shot=True
          if name in SHOT:await pg.screenshot(path='/tmp/aptools/scene_%s.jpg'%name,type='jpeg',quality=80)
        if m:break
      hud=await pg.evaluate("JSON.stringify({inn:document.getElementById('sbInn').textContent,who:document.getElementById('who').textContent,msg:document.getElementById('msgB').innerText})")
      if name=='sta':await pg.screenshot(path='/tmp/aptools/scene_sta_end.jpg',type='jpeg',quality=80)
      print(name,json.dumps(m,ensure_ascii=False),'|',hud,'| %.0fs'%(time.time()-t0),flush=True);await pg.wait_for_timeout(1200)
    await b.close()
asyncio.run(main())
