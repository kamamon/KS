# 打席：自分のミート・パワーと相手投手の球速ごとの成績（人の入力のずれを sa,st で模したもの）。usage: calb.py N 'JSON cases' ; case={kmh,con,pow,ctl,brk,sa,st,ak}
import asyncio,os,mimetypes,json,sys,time
from playwright.async_api import async_playwright
ROOT='/home/claude/game';N=int(sys.argv[1]);CASES=json.loads(sys.argv[2])
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0].split('#')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':390,'height':780})
    await pg.route('http://app.local/**',handle);await pg.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    pg.on('pageerror',lambda e:print('PAGEERROR',str(e)[:300],flush=True))
    await pg.goto('http://app.local/test.html#career')
    for i in range(400):
      if await pg.evaluate('!!(window.__g&&__g.GREADY)'):break
      await pg.wait_for_timeout(250)
    for c in CASES:
      sc={'mode':'bat','inn':1,'top':True,'outs':0,'bases':[0,0,0],'score':[0,0],'lv':c.get('lv',50),'label':'t','ab':{'con':c['con'],'pow':c.get('pow',50),'spd':c.get('spd',50)},'ord':3,'hand':{'bat':1,'ph':1},
          'op':{'kmh':c['kmh'],'ctl':c.get('ctl',50),'brk':c.get('brk',50)}}
      if c.get('old'):sc.pop('op')
      await pg.evaluate("(a)=>{__g.setAK(a[1]);__cs.start(a[0])}",[sc,c.get('ak','norm')]);await pg.wait_for_timeout(150)
      o={k:c[k] for k in('sa','st','se','far0') if k in c};t0=time.time();tot=None
      for j in range(max(1,N//100)):
        r=await pg.evaluate("(o)=>__g.simUserCS(100,o)",o)
        if tot is None:tot=dict(r)
        else:
          for k in tot:
            if k!='far0':tot[k]+=r[k]
      pa=tot['pa'];h=tot['1B']+tot['2B']+tot['3B']+tot['HR'];ab=pa-tot['BB'];sw=max(1,tot['sw']);ct=sw-tot['miss'];fair=max(1,ct-tot['foul'])
      print('相手%3dkm/h ミート%2d パワー%2d %-14s| 当てやすさ平均 %.3f 入力が合った %.3f 当たった %.3f | K%% %4.1f BB%% %4.1f AVG %.3f OBP %.3f HR%% %4.2f | フェア中: 安打 %.2f 長打 %.2f HR %.3f %dm超 %.2f 平均打球 %3.0fkm/h ファウル率 %.2f | P/PA %.1f %.0fs'%(
        c['kmh'],c['con'],c.get('pow',50),' '.join('%s=%s'%(k,v) for k,v in c.items() if k in('sa','st','ak','old')),tot['ez']/sw,tot['phys']/sw,ct/sw,100*tot['K']/pa,100*tot['BB']/pa,h/max(1,ab),(h+tot['BB'])/pa,100*tot['HR']/pa,
        h/fair,(tot['2B']+tot['3B']+tot['HR'])/fair,tot['HR']/fair,tot['far0'],tot['far']/fair,tot['ev']/fair,tot['foul']/max(1,ct),tot['np']/pa,time.time()-t0),flush=True)
    await b.close()
asyncio.run(main())
