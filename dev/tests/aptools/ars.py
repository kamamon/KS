# 球種の変化量・キレで球がどう変わるかを見る（軌道のふくらみ cm）と、制球の出方を数える
import asyncio,os,mimetypes,json,sys
from playwright.async_api import async_playwright
ROOT='/home/claude/game'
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
    base={'mode':'pit','inn':1,'top':True,'outs':0,'bases':[0,0,0],'score':[0,0],'lv':50,'label':'t','ab':{'vel':64.5,'ctl':50,'brk':50},'bat':0,'np0':0,'pleft':99,'pmax':99,'ko':9,'lim':99}
    for nm,ars,form in [('もとの球（球種の指定なし）',None,None),('変化量1',[{'i':i,'lv':1,'k':0} for i in range(1,7)],None),('変化量4',[{'i':i,'lv':4,'k':0} for i in range(1,7)],None),('変化量7',[{'i':i,'lv':7,'k':0} for i in range(1,7)],None),('変化量7・キレ5',[{'i':0,'k':5}]+[{'i':i,'lv':7,'k':5} for i in range(1,7)],None),('変化量4・サイド',[{'i':i,'lv':4,'k':0} for i in range(1,7)],{'pit':{'slot':-60}}),('変化量4・アンダー',[{'i':i,'lv':4,'k':0} for i in range(1,7)],{'pit':{'slot':-100}})]:
      c=dict(base);
      if ars is not None:c['ars']=ars
      if form:c['form']=form
      r=await pg.evaluate("(c)=>{__cs.start(c);return __cs.brk()}",c);print(nm,'|',' / '.join(r),flush=True)
    # 制球：狙い（外角低め）から実際にどこへ行くか
    for ctl in [20,50,80,100]:
      r=await pg.evaluate("""(ctl)=>{const n=4000,T={甘く入った:0,すっぽ抜け:0,引っかけた:0},tx=-0.169,ty=0.325;let d=0,in1=0,z=0;for(let i=0;i<n;i++){const A=__g.ctlAim(tx,ty,ctl,0);if(A.miss)T[A.miss]++;else{const e=Math.hypot(A.x-tx,A.y-ty);d+=e;if(e<.073)in1++}}
        const ok=n-T.甘く入った-T.すっぽ抜け-T.引っかけた;return 'ctl '+ctl+'：ふつうのずれ 平均 '+(d/ok/.073).toFixed(1)+'個ぶん／ボール1個以内 '+Math.round(in1/n*100)+'%／失投 '+((n-ok)/n*100).toFixed(1)+'%（'+JSON.stringify(T)+'）'}""",ctl);print(r,flush=True)
    await b.close()
asyncio.run(main())
