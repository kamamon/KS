# 試合の仕組みのつりあいを見る：多数の試合を計算だけで回す。usage: gsim.py
import asyncio,os,mimetypes,json,sys
from playwright.async_api import async_playwright
ROOT='/home/claude/career'
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0].split('#')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
JS="""async(c)=>{__c.quick({sch:c.sch||'chuken',pos:c.pos,type:'bal'});const S=__c.S;S.role=c.role;S.eval=c.ev;if(c.ab)Object.assign(S.ab,c.ab);S.hp=c.hp==null?90:c.hp;
 const tp=S.tp+({meimon:78,kyogo:67,chuken:52,jaku:36})[c.sch||'chuken'];const A={n:0,my:0,op:0,win:0,draw:0,inn:0,cold:0,ext:0,sayo:0,pa:0,ab:0,h:0,hr:0,rbi:0,bb:0,k:0,used:0,start:0,outs:0,er:0,ks:0,np:0,cg:0,ex:{},tot:[]};
 for(let i=0;i<c.n;i++){S.pw=[];S.hp=c.hp==null?90:c.hp;const I=c.k==='tour'?{k:'tour',label:'t',t:{id:'spring',opp:[tp+(c.d||0)],days:['a','b','c']},r:0}:{k:c.k,label:c.k};
  const G=__c.mkGame(I);await __c.runGame(G,null);const M=G.my;A.n++;A.my+=G.sc[G.me];A.op+=G.sc[1-G.me];if(G.win>0)A.win++;if(G.win===0)A.draw++;A.inn+=G.inn;if(/コールド/.test(G.note))A.cold++;if(/延長/.test(G.note))A.ext++;if(G.note==='サヨナラ')A.sayo++;
  if(M.used){A.used++;if(M.start)A.start++;A.pa+=M.pa.length;A.ab+=M.ab;A.h+=M.h;A.hr+=M.hr;A.rbi+=M.rbi;A.bb+=M.bb;A.k+=M.k;A.outs+=M.outs;A.er+=M.er;A.ks+=M.ks;A.np+=M.np;if(M.P){const e=M.start&&!M.exit?'完投':M.exit||'最後まで';A.ex[e]=(A.ex[e]||0)+1}}}
 const n=A.n,u=Math.max(1,A.used),r=x=>+x.toFixed(2);
 return {cfg:c.t,runs:[r(A.my/n),r(A.op/n)],win:r(A.win/n),draw:r(A.draw/n),inn:r(A.inn/n),cold:r(A.cold/n),ext:r(A.ext/n),sayo:r(A.sayo/n),used:r(A.used/n),start:r(A.start/n),
  bat:c.pos==='P'?null:{pa:r(A.pa/u),avg:r(A.h/Math.max(1,A.ab)),hr:r(A.hr/u),rbi:r(A.rbi/u),k:r(A.k/Math.max(1,A.pa)),bb:r(A.bb/Math.max(1,A.pa))},
  pit:c.pos!=='P'?null:{ip:r(A.outs/3/u),era:r(A.er*9/Math.max(1,A.outs/3)),k9:r(A.ks*9/Math.max(1,A.outs/3)),np:r(A.np/u),ex:A.ex}}}"""
async def main():
  cfgs=json.loads(sys.argv[1]) if len(sys.argv)>1 else []
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');pg=await b.new_page(viewport={'width':390,'height':844})
    await pg.route('http://app.local/**',handle);pg.on('pageerror',lambda e:print('PAGEERROR',str(e)[:300],flush=True))
    await pg.goto('http://app.local/index.html')
    for c in cfgs:
      r=await pg.evaluate(JS,c);print(json.dumps(r,ensure_ascii=False),flush=True)
    await b.close()
asyncio.run(main())
