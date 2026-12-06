# 一塁手のコマを4方向から撮り、参考画像の下に並べる。usage: fbsheet.py out.jpg KEY:refprefix[,KEY:refprefix...] [pre-js]
import asyncio,os,mimetypes,json,sys,glob
from playwright.async_api import async_playwright
from PIL import Image
ROOT='/home/claude/game';W=H=460
out=sys.argv[1];items=[x.split(':') for x in sys.argv[2].split(',')];pre=sys.argv[3] if len(sys.argv)>3 else ''
FOV=float(os.environ.get('FOV','22'));DIST=7.0;TY=float(os.environ.get('TY','1.15'))
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0]
  fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':W,'height':H})
    await pg.route('http://app.local/**',handle);await pg.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://app.local/test.html')
    for i in range(400):
      if await pg.evaluate('!!(window.__g&&__g.GREADY)'):break
      await pg.wait_for_timeout(250)
    await pg.add_style_tag(content='#g{display:none!important}')
    await pg.evaluate("""(()=>{const F=__g.FB.rig,S=F.ROOT.parent;S.children.forEach(o=>{if(!o.isLight&&o!==F.ROOT&&o.type!=='Object3D')o.visible=false});S.background=new THREE.Color(0xdde2ea);S.fog=null;__g.setTS(0);F.show(true);
      window.fbShow=(k)=>{const A={p:new THREE.Vector3(0,-.25,0),h:0},key=F.FBK[k]||F.RK[k]||F.KEYS[k];__g.FB.acts=[{t0:-1e9,pose:()=>F.standPose(A,key),look:()=>new THREE.Vector3(0,window.fbLookY||1.3,12)}]}})()""")
    if pre: await pg.evaluate(pre)
    rows=[]
    for key,ref in items:
      await pg.evaluate(f"fbShow('{key}')");await pg.wait_for_timeout(250)
      hp=await pg.evaluate("(()=>{const v=__g.FB.rig.hipsWorld();return [v.x,v.y,v.z]})()")
      cx,cz=hp[0]*.6,hp[2]*.6;ty=-.25+TY;ims=[]
      for (dx,dz) in [(0,DIST),(-DIST,0),(0,-DIST),(DIST,0)]:
        await pg.evaluate(f"__g.camO([{cx+dx},{ty},{cz+dz}],[{cx},{ty},{cz}],{FOV})");await pg.wait_for_timeout(260)
        fn='/tmp/rs/_fb.png';await pg.screenshot(path=fn);ims.append(Image.open(fn).convert('RGB'))
      cw=int(os.environ.get('CW','340'));row=Image.new('RGB',(cw*4,H),(221,226,234))
      for i,im in enumerate(ims):row.paste(im.crop((W//2-cw//2,0,W//2+cw//2,H)),(i*cw,0))
      row=row.resize((1000,int(H*1000/(cw*4))))
      fs=[] if os.environ.get('NOREF') else glob.glob('/tmp/fb_ref_x/'+ref+'*.png')
      if fs:
        rf=Image.open(fs[0]).convert('RGB').resize((1000,500));o=Image.new('RGB',(1000,500+row.size[1]),(255,255,255));o.paste(rf,(0,0));o.paste(row,(0,500));rows.append(o)
      else:rows.append(row)
    Ht=sum(r.size[1] for r in rows);S=Image.new('RGB',(1000,Ht),(255,255,255));y=0
    for r in rows:S.paste(r,(0,y));y+=r.size[1]
    S.save(out,quality=84);print(S.size,'errors:',errs[:6]);await b.close()
asyncio.run(main())
