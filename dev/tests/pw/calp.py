# 登板：打者のミート・パワーと自分の球速ごとの成績。usage: calp.py N 'JSON cases' ; case={kmh,con,pow,ctl,brk,sig,lv,q,mix,mid,full}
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
      kmh=c['kmh'];vel=(kmh-108)/.62
      sc={'mode':'pit','inn':1,'top':True,'outs':0,'bases':[0,0,0],'score':[0,0],'lv':c.get('lv',50),'label':'t','vmax':kmh,'ab':{'vel':vel,'ctl':c.get('ctl',50),'brk':c.get('brk',40)},'ars':c.get('ars',[{'i':0,'lv':0,'k':1},{'i':3,'lv':3,'k':1},{'i':5,'lv':2,'k':0}]),'bat':0,'pleft':9999,'pmax':100,
          'ob':[{'n':'x','con':c['con'],'pow':c.get('pow',50),'spd':50}]*9}
      await pg.evaluate("(c)=>{try{localStorage.setItem('rel_n','9')}catch(e){};__cs.start(c)}",sc);await pg.wait_for_timeout(150)
      o={k:c[k] for k in('sig','q','mix','mid','none','bias','fa','full','far0') if k in c};t0=time.time();tot=None
      for j in range(max(1,N//100)):
        r=await pg.evaluate("(o)=>__g.simPitCS(100,o)",o)
        r.pop('lostL',None)
        if tot is None:tot=dict(r)
        else:
          for k in tot:
            if k not in('far0','lostL'):tot[k]+=r.get(k,0)
      pa=tot['pa'];h=tot['1B']+tot['2B']+tot['3B']+tot['HR'];ab=pa-tot['BB'];ip=tot['outs']/3;sw=max(1,tot['sw']);ct=sw-tot['miss'];fair=max(1,ct-tot['foul'])
      print('%3dkm/h(実%5.1f) ミート%2d パワー%2d %-10s| 当てやすさ平均 %.3f 当たった %.3f (lost %d) | K%% %4.1f BB%% %4.1f AVG %.3f HR%% %4.2f R/9 %4.1f | フェア中: 安打 %.2f 長打 %.2f HR %.3f %dm超 %.2f 平均打球 %3.0fkm/h ファウル率 %.2f | P/PA %.1f %.0fs'%(
        kmh,tot['kmh']/max(1,tot['nf']),c['con'],c.get('pow',50),' '.join('%s=%s'%(k,v) for k,v in c.items() if k in('sig','q','mid','full','mix')),tot['ez']/sw,ct/sw,tot['lost'],100*tot['K']/pa,100*tot['BB']/pa,h/max(1,ab),100*tot['HR']/pa,tot['runs']/max(1,ip)*9,
        h/fair,(tot['2B']+tot['3B']+tot['HR'])/fair,tot['HR']/fair,tot['far0'],tot['far']/fair,tot['ev']/fair,tot['foul']/max(1,ct),tot['np']/pa,time.time()-t0),flush=True)
    await b.close()
asyncio.run(main())
