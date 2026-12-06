# 試合の画面 → 自分の出番を3D → 試合の画面 …… を通しで確かめる。
# usage: link2.py POS ROLE EV MODE(3d|mix|quit|auto1) [K=rw|pg] [TS=3] [ab json]
import asyncio,os,mimetypes,json,sys,time
from playwright.async_api import async_playwright
ROOT='/tmp/ctest';POS=sys.argv[1];ROLE=sys.argv[2];EV=float(sys.argv[3]);MODE=sys.argv[4];K=sys.argv[5] if len(sys.argv)>5 else 'rw';TS=sys.argv[6] if len(sys.argv)>6 else '3'
AB=json.loads(sys.argv[7]) if len(sys.argv)>7 else {};OUT='/tmp/aptools/l2_%s_%s'%(POS,MODE)
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0].split('#')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
DRV="""(()=>{__g.setTS(%s);window.__n=0;window.__d=setInterval(()=>{try{const G=__g,P=G.PIT;if(!__cs.CS)return;
 if(__cs.CS.mode==='pit'){if(G.MODE==='ready'&&document.getElementById('ctlPit').classList.contains('on')){const ps=__cs.psel();G.setSel(ps[Math.random()*ps.length|0],1+(Math.random()*3|0),1+(Math.random()*3|0));G.startPitch();window.__n++}else if(G.MODE==='pitch'&&P&&P.rel&&P.rel.q==null&&G.gt>=P.rel.T+(P._e==null?(P._e=(Math.random()-.5)*.12):P._e))G.relTap()}
 else if(G.MODE==='pitch'&&P&&!P._a){P._a=1;const n=++window.__n;if(n%%6===0)return;if(n%%7===0){setTimeout(()=>G.userSwing(),120);return}G.autoBat((Math.random()-.5)*.07,(Math.random()-.5)*.024)}
 }catch(e){console.log('DRV ERR '+e)}},15);return 1})()"""%TS
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':390,'height':780})
    await pg.route('http://app.local/**',handle);await pg.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    errs=[];pg.on('pageerror',lambda e:(errs.append(str(e)[:300]),print('PAGEERROR',str(e)[:300],flush=True)))
    pg.on('console',lambda m:print('CON',m.text[:200],flush=True) if ('ERR' in m.text or (m.type=='error' and 'Failed to load' not in m.text)) else None)
    await pg.goto('http://app.local/index.html')
    await pg.evaluate("(c)=>{window.__ci=setInterval(()=>{if(window.__noauto)return;const b=document.querySelector('#ovl button[data-i]');if(b)b.click()},30);__c.quick({sch:'chuken',pos:c.pos,type:'bal'})}",{'pos':POS})
    for i in range(60):
      st=await pg.evaluate("(()=>{const I=__c.dayInfo(__c.today()),S=__c.S;return {k:I.k,step:S.step,inj:!!S.inj}})()")
      if st['k']==K and st['step']==0 and not st['inj']:break
      await pg.evaluate("__c.autoRun('day')");await pg.wait_for_timeout(100)
    await pg.evaluate("(c)=>{window.__noauto=1;const S=__c.S;S.role=c.role;S.eval=c.ev;S.hp=90;S.load=10;if(c.ab._ars){S.ars=c.ab._ars;delete c.ab._ars}if(c.ab._form){S.form=c.ab._form;delete c.ab._form}if(c.ab._hand){S.hand=c.ab._hand;delete c.ab._hand}Object.assign(S.ab,c.ab)}",{'role':ROLE,'ev':EV,'ab':AB});await pg.wait_for_timeout(200)
    t=await pg.query_selector('nav [data-v="main"]')
    if t:await t.click()
    st=await pg.evaluate("(()=>{const I=__c.dayInfo(__c.today()),S=__c.S;return {k:I.k,label:I.label,role:S.role,ev:S.eval}})()");print('DAY',json.dumps(st,ensure_ascii=False),flush=True)
    await pg.screenshot(path=OUT+'_0main.jpg',type='jpeg',quality=80)
    await pg.click('[data-a="game"][data-v="3d"]');await pg.wait_for_timeout(300)
    if MODE!='slow':await pg.click('#gmA [data-g="fast"]')
    fr=None;drv=False;turns=0;shots=set();t0=time.time();t3=0;stuck=0;last=''
    while time.time()-t0<560:
      s=await pg.evaluate("(()=>({m3d:document.getElementById('m3d').className,turn:!!document.querySelector('#gmA [data-g=\"3d\"]'),end:!!document.querySelector('#gmA [data-g=\"end\"]'),dlg:!!document.querySelector('#ovl .dlg'),tt:(document.querySelector('#gmA .gmt')||{}).innerText||''}))()")
      if s['dlg']:break
      if s['m3d']=='on':
        fr=fr or next((f for f in pg.frames if 'match.html' in f.url),None)
        if fr and not drv:
          try:
            if await fr.evaluate('!!(window.__g&&__g.GREADY&&window.__cs)'):await fr.evaluate(DRV);drv=True;print('3D ready after %.1fs'%(time.time()-t3),flush=True)
          except Exception as e:pass
        if drv:
          c=await fr.evaluate("JSON.stringify(__cs.CS?{mode:__cs.CS.mode,np:__cs.CS.np0+__cs.CS.np,pleft:__cs.CS.pleft-__cs.CS.np,runs:__cs.CS.runs,ko:__cs.CS.ko,outs:__g.GAME.outs,inn:__g.GAME.inn,top:__g.GAME.top,sc:__g.GAME.score,M:__g.MODE}:null)")
          if c!=last:last=c;stuck=time.time()
          if 'p3' not in shots and c!='null' and '"M":"pitch"' in c and turns>=2:shots.add('p3');await pg.screenshot(path=OUT+'_2play.jpg',type='jpeg',quality=80)
          if MODE=='quit' and c!='null' and time.time()-t3>12 and 'q' not in shots:
            shots.add('q');print('QUIT at',c,flush=True);await fr.click('#menuB');await pg.wait_for_timeout(300);await fr.click('#quitB')
      elif s['end']:
        await pg.screenshot(path=OUT+'_3end.jpg',type='jpeg',quality=80);await pg.click('#gmA [data-g="end"]')
      elif s['turn']:
        turns+=1;print('TURN',turns,s['tt'].replace('\n',' | '),flush=True)
        if 'p1' not in shots:shots.add('p1');await pg.screenshot(path=OUT+'_1turn.jpg',type='jpeg',quality=80)
        pick='3d' if MODE in('3d','quit','slow') else ('3d' if turns%2==1 else 'auto') if MODE=='mix' else ('3d' if turns==1 else 'all')
        t3=time.time();await pg.click('#gmA [data-g="%s"]'%pick)
      await pg.wait_for_timeout(350)
    d=await pg.query_selector('#ovl .dlg');print('RESULT:',(await d.inner_text()).replace('\n',' / ').replace('\t',' ') if d else None,flush=True)
    await pg.screenshot(path=OUT+'_4result.jpg',type='jpeg',quality=80)
    print('LOG me-lines:',json.dumps(await pg.evaluate("__c.S&&1")),flush=True)
    await pg.click('#ovl button[data-i]');await pg.wait_for_timeout(300)
    print('AFTER',await pg.evaluate("(()=>{const S=__c.S;return JSON.stringify({step:S.step,msg:S.msgs.slice(-2).map(m=>m[0]),st:S.st.p,pw:S.pw,hp:Math.round(S.hp),gm:document.getElementById('gm').className})})()"),flush=True)
    if fr:print('3D idle:',await fr.evaluate("JSON.stringify({idle:__cs.idle,mode:__g.MODE,glog:window.__glog.slice(-5)})"),flush=True)
    print('errors',errs[:5],'elapsed %.0fs'%(time.time()-t0));await b.close()
asyncio.run(main())
