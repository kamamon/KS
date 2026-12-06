# 参考画像（正面・横）と試合の一塁手（正面・横）を並べる。usage: cmp2.py out.jpg "KEY:ref:fov:ty:label,..."
import asyncio,os,mimetypes,sys,glob
from playwright.async_api import async_playwright
from PIL import Image,ImageDraw,ImageFont
ROOT='/home/claude/game';W=500;H=1000;import math;out=sys.argv[1];items=[x.split(':') for x in sys.argv[2].split(',')];DIST=7.0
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
    await pg.goto('http://app.local/test.html')
    for i in range(400):
      if await pg.evaluate('!!(window.__g&&__g.GREADY)'):break
      await pg.wait_for_timeout(250)
    await pg.add_style_tag(content='#g{display:none!important}')
    await pg.evaluate("""(()=>{const F=__g.FB.rig,S=F.ROOT.parent;S.children.forEach(o=>{if(!o.isLight&&o!==F.ROOT&&o.type!=='Object3D')o.visible=false});S.background=new THREE.Color(0xdde2ea);S.fog=null;__g.setTS(0);F.show(true);
      window.fbShow=(k)=>{const A={p:new THREE.Vector3(0,-.25,0),h:0};__g.FB.acts=[{t0:-1e9,pose:()=>F.standPose(A,F.FBK[k]),look:()=>new THREE.Vector3(0,1.3,12)}]}})()""")
    F1=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',26,index=0);F2=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',19,index=0)
    rows=[]
    for key,ref,fov,ty,lab in items:
      await pg.evaluate(f"fbShow('{key}')");await pg.wait_for_timeout(250)
      hp=await pg.evaluate("(()=>{const v=__g.FB.rig.hipsWorld();return [v.x,v.y,v.z]})()");cx,cz=hp[0],hp[2];y=-.25+2*DIST*math.tan(math.radians(float(fov)/2))*.42;ims=[]
      for (dx,dz) in [(0,DIST),(-DIST,0)]:
        oz=.22 if dx else 0
        await pg.evaluate(f"__g.camO([{cx+dx},{y},{cz+dz+oz}],[{cx},{y},{cz+oz}],{fov})");await pg.wait_for_timeout(260)
        await pg.screenshot(path='/tmp/rs/_c.png');ims.append(Image.open('/tmp/rs/_c.png').convert('RGB').resize((250,500)))
      rf=Image.open(glob.glob('/tmp/fb_ref_x/'+ref+'*.png')[0]).convert('RGB');q=rf.size[0]//2;rf=rf.crop((0,0,q,rf.size[1])).resize((500,500))
      hh=500;R=Image.new('RGB',(1000,hh+52),(245,246,248));d=ImageDraw.Draw(R)
      R.paste(rf,(0,52+(hh-rf.size[1])//2));R.paste(ims[0],(500,52));R.paste(ims[1],(750,52))
      d.text((14,8),lab,font=F1,fill=(20,24,32));d.text((986,18),'左：参考画像　右：試合の一塁手',font=F2,fill=(110,118,130),anchor='ra');d.line((500,52,500,hh+52),fill=(200,204,210),width=2);rows.append(R)
    Ht=sum(r.size[1] for r in rows);S=Image.new('RGB',(1000,Ht),(255,255,255));yy=0
    for r in rows:S.paste(r,(0,yy));yy+=r.size[1]
    S.save(out,quality=88);print(S.size);await b.close()
asyncio.run(main())
