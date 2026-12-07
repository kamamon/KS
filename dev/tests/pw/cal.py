# 新しい仕組みでの登板の成績。usage: cal.py N 'JSON list of cases' ; case={lv,vel,ctl,brk,sig,q,mix,mid,none}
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
      sc={'mode':'pit','inn':1,'top':True,'outs':0,'bases':[0,0,0],'score':[0,0],'lv':c['lv'],'label':'t','ab':{'vel':c['vel'],'ctl':c.get('ctl',50),'brk':c.get('brk',40)},'ars':c.get('ars',[{'i':0,'lv':0,'k':1},{'i':3,'lv':3,'k':1},{'i':5,'lv':2,'k':0}]),'bat':0,'pleft':9999,'pmax':100}
      if 'cnd' in c:sc['cnd']=c['cnd']
      await pg.evaluate("(c)=>{try{localStorage.setItem('rel_n','9')}catch(e){};__cs.start(c)}",sc);await pg.wait_for_timeout(150)
      cs=await pg.evaluate("()=>({ce:__cs.CS.ce,cpf:__cs.CS.cpf,pr:__cs.CS.pr})")
      o={k:c[k] for k in('sig','q','mix','mid','none','bias','fa','full') if k in c};t0=time.time();tot=None
      for j in range(max(1,N//100)):
        r=await pg.evaluate("(o)=>__g.simPitCS(100,o)",o)
        if tot is None:tot=dict(r)
        else:
          for k in tot:tot[k]+=r[k]
      pa=tot['pa'];h=tot['1B']+tot['2B']+tot['3B']+tot['HR'];ab=pa-tot['BB'];ip=tot['outs']/3
      tag=' '.join('%s=%s'%(k,v) for k,v in c.items() if k not in('lv','vel','ars','cnd'))
      print('lv %2d vel %2d(%3dkm/h) %-22s ce %.2f cpf %.3f q̄ %+.2f | AVG %.3f K%% %4.1f BB%% %4.1f HR%% %4.2f HR/9 %.2f R/9 %4.1f miss/sw %.2f 失投 %.1f%% 最高 %.1f%% | %.0fs'%(c['lv'],c['vel'],tot['kmh']/max(1,tot['nf']),tag,cs['ce'],cs['cpf'],tot['q']/tot['np'],h/ab,100*tot['K']/pa,100*tot['BB']/pa,100*tot['HR']/pa,tot['HR']/max(1,ip)*9,tot['runs']/max(1,ip)*9,tot['miss']/max(1,tot['sw']),100*tot['mis']/tot['np'],100*tot.get('max',0)/tot['np'],time.time()-t0),flush=True)
    await b.close()
asyncio.run(main())
