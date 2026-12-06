# 打順の名前・ライバルとの対決・支え・調子・特殊能力・新聞・アルバム・進路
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
    await pg.route('http://app.local/**',handle);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:500]))
    await pg.goto('http://app.local/index.html')
    # 1) 打順と対決：ライバル全員と当たるまで試合を作る
    r=await pg.evaluate("""async()=>{const out={};for(const pos of ['SS','P']){__c.quick({pos,sch:'chuken',type:'bal'});const S=__c.S,P=__c.PEOPLE;S.role='レギュラー';S.eval=85;S.hp=95;for(const p of P)if(p.cat==='rival'||p.cat==='sup'||p.cat==='mate'||p.cat==='staff'||p.cat==='fam')S.rel[p.i]={b:60,n:3,d:-9};
        const I={k:'tour',label:'夏の地方大会 決勝',t:{id:'summer',name:'夏の地方大会',days:['7/12','7/15','7/18'],opp:[50,55,60]},r:2};const seen={},lines=[];let n=0,err=0;
        while(n<160&&Object.keys(seen).length<16){n++;const G=__c.mkGame(I);await __c.runGame(G,null);if(G.rv!=null){const p=P[G.rv];if(!seen[p.n]){const t=__c.rivalAfter?0:0;seen[p.n]=[G.rvP?'P':'',G.rvS,JSON.stringify(G.duel),G.oph]}}
          if(n===1){out[pos+'_sup']=G.sup.list;out[pos+'_ln']=G.ln.map(l=>l.map(x=>x.n+(x.me?'*':'')+(x.rv?'!':'')).join(' '));out[pos+'_log']=G.log.slice(0,14).map(x=>x[0].replace(/<[^>]+>/g,''))}
          for(const l of G.log)if(/undefined|NaN|null/.test(l[0]))err++}
        out[pos+'_seen']=seen;out[pos+'_n']=n;out[pos+'_err']=err}return out}""")
    for k,v in r.items(): print(k,json.dumps(v,ensure_ascii=False)[:900])
    print('errors',errs[:5]);await b.close()
asyncio.run(main())
