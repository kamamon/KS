# ライバル校との対戦・先輩の卒業・古いセーブの引き継ぎ
import asyncio,os,mimetypes,json,sys
from playwright.async_api import async_playwright
ROOT='/home/claude/career'
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
DRIVE="""async([days,setup])=>{const wait=ms=>new Promise(r=>setTimeout(r,ms)),q=s=>document.querySelector(s);const hits=[];let idle=0,gml=[];eval(setup);
 while(__c.S.scr==='main'&&__c.S.day<days&&idle<400){const o=q('#ovl');const bs=o?[...o.querySelectorAll('button[data-i]')]:[];
  if(bs.length){const t=o.innerText;if(/勝負に勝った|にやられた|ベンチから目に/.test(t))hits.push(t.replace(/\\n+/g,' / ').slice(0,260));bs[0].click();idle=0;await wait(3);continue}
  const gm=q('#gm');if(gm&&gm.offsetParent){const m=gm.innerText.match(/相手には、[^\\n]*/);if(m&&!gml.includes(m[0]))gml.push(m[0]);const b=[...gm.querySelectorAll('button')].find(x=>/all|おまかせ|最後まで/.test(x.dataset.v||x.innerText));if(b){b.click();idle=0;await wait(3);continue}}
  const b=q('[data-a=prac][data-v="0"]')||q('[data-a=game][data-v=auto]')||q('[data-a=skip]')||q('[data-a=free][data-v=sleep]')||q('[data-a=next]');if(b){b.click();idle=0}else idle++;await wait(3)}
 const S=__c.S,P=__c.PEOPLE;return {day:S.day,idle,hits:hits.slice(0,4),nh:hits.length,gml:gml.slice(0,3),ngm:gml.length,rv:P.filter(p=>p.cat==='rival'&&S.rel[p.i]).map(p=>[p.call,Math.round(S.rel[p.i].b),S.rel[p.i].d]).slice(0,6),grad:P.filter(p=>S.rel[p.i]&&S.rel[p.i].g).map(p=>p.call),log:S.log.filter(l=>/卒業|絆|険悪|関係が悪/.test(l)).slice(0,6),msgs:S.msgs.filter(m=>/勝負|やられた|ベンチから/.test(m[0])).length}}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');pg=await b.new_page(viewport={'width':390,'height':844})
    await pg.route('http://app.local/**',handle);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:400]))
    await pg.goto('http://app.local/index.html')
    r=await pg.evaluate(DRIVE,[200,"__c.quick({pos:'SS',sch:'chuken',type:'bal'});for(const p of __c.PEOPLE)if(p.cat==='rival')__c.S.rel[p.i]={b:30,n:2,d:-9};__c.S.eval=85;__c.S.role='レギュラー'"]);print('RIVAL',json.dumps(r,ensure_ascii=False))
    r=await pg.evaluate(DRIVE,[380,"__c.quick({pos:'P',sch:'meimon',type:'bal'});for(const p of __c.PEOPLE)if(p.cond.includes('s2')||p.cond.includes('s1'))__c.S.rel[p.i]={b:p.cond.includes('s2')?75:30,n:5,d:300}"]);print('GRAD',json.dumps(r,ensure_ascii=False))
    r=await pg.evaluate("""()=>{const S=__c.S,P=__c.PEOPLE,s2=P.filter(p=>p.cond.includes('s2')).length,s1=P.filter(p=>p.cond.includes('s1')).length;return {s2,s1,k1:P.filter(p=>p.cond.includes('k1')).length,k2:P.filter(p=>p.cond.includes('k2')).length}}""");print(r)
    # 古いセーブ（rel なし）
    await pg.evaluate("()=>{const o=JSON.parse(JSON.stringify(__c.S));delete o.rel;delete o.pcat;localStorage.setItem('hsb_career_v1',JSON.stringify(o))}")
    await pg.reload();await pg.click('[data-a=cont]');await pg.wait_for_timeout(200)
    await pg.click('nav [data-v=people]');await pg.wait_for_timeout(200)
    t=await pg.evaluate("document.querySelector('section.pad').innerText.slice(0,160)");print('MIG',json.dumps(t,ensure_ascii=False))
    r=await pg.evaluate("""async()=>{const ci=setInterval(()=>{const b=document.querySelector('#ovl button[data-i]');if(b)b.click()},2);for(let i=0;i<30;i++){await __c.randomEvent(['mate','town','prac','sleep','jog'][i%5]);__c.S.day+=3}clearInterval(ci);return [Object.keys(__c.S.rel).length,typeof __c.S.rel]}""");print('MIG ev',r)
    await pg.click('nav [data-v=main]');await pg.wait_for_timeout(100);await pg.click('nav [data-v=people]');await pg.wait_for_timeout(200);await pg.screenshot(path='pp_mig.jpg',type='jpeg',quality=70)
    print('errors',errs);await b.close()
asyncio.run(main())
