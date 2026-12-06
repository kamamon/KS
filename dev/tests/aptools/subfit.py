# アンダースローの腕のコマを、手の位置の目標に合わせて探す。usage: subfit.py '<SUB の上書き json>' '[[コマ名,時刻,[x,y,z] 手の目標,[ひじの目標 or null]],...]' 反復数
import asyncio,os,mimetypes,json,sys
from playwright.async_api import async_playwright
ROOT='/home/claude/game';OVR=json.loads(sys.argv[1]);TG=json.loads(sys.argv[2]);N=int(sys.argv[3]) if len(sys.argv)>3 else 300
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0].split('#')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
JS="""(a)=>{const [ovr,tg,N]=a,S=__cs.subGet();for(const k in ovr){S[k]=S[k]||{};for(const p in ovr[k])S[k][p]=Object.assign({},S[k][p]||{},ovr[k][p])}
 __cs.form('pit',{slot:-100});const out={};
 for(const [key,t,ht,et] of tg){S[key]=S[key]||{};let cur=Object.assign({az:0,el:0,f:0,rot:0},S[key].ra||{}),best=1e9,bp=null;
  const cost=d=>{S[key].ra=d;__cs.sub(S);const p=__cs.poseAt(t);let c=0;for(let i=0;i<3;i++)c+=(p.hand[i]-ht[i])**2;if(et)for(let i=0;i<3;i++)c+=.5*(p.elbow[i]-et[i])**2;return[c,p]};
  let r=cost(cur);best=r[0];bp=r[1];let step=30;
  for(let i=0;i<N;i++){const d=Object.assign({},cur),ks=['az','el','f','rot'],k=ks[Math.random()*4|0];d[k]+= (Math.random()*2-1)*step;if(k==='f')d[k]=Math.max(-18,Math.min(90,d[k]));r=cost(d);if(r[0]<best){best=r[0];bp=r[1];cur=d}if(i%60===59)step*=.6}
  S[key].ra=cur;__cs.sub(S);out[key]={ra:Object.fromEntries(Object.entries(cur).map(([k,v])=>[k,Math.round(v)])),err:Math.round(Math.sqrt(best)),hand:bp.hand,elbow:bp.elbow,sh:bp.sh,head:bp.head,hip:bp.hip}}
 return {out,S:__cs.subGet()}}"""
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
    r=await pg.evaluate(JS,[OVR,TG,N])
    for k,v in r['out'].items():print(k,json.dumps(v))
    print('SUB=',json.dumps(r['S'],ensure_ascii=False));await b.close()
asyncio.run(main())
