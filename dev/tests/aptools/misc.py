# カスタムの選手づくり（変化球の能力を下げたときの切りつめ）、前の版の記録の読み込み、を確かめる
import asyncio,os,mimetypes,json,sys
from playwright.async_api import async_playwright
ROOT='/home/claude/career'
async def handle(route):
  path=route.request.url.split('http://app.local/')[1].split('?')[0].split('#')[0];fp=os.path.join(ROOT,path)
  if os.path.isfile(fp): await route.fulfill(path=fp,content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
  else: await route.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');pg=await b.new_page(viewport={'width':390,'height':780})
    await pg.route('http://app.local/**',handle);errs=[];pg.on('pageerror',lambda e:(errs.append(str(e)[:300]),print('PAGEERROR',str(e)[:200])))
    await pg.goto('http://app.local/index.html');await pg.click('[data-a="new"]');await pg.click('[data-a="set"][data-k="pos"][data-v="P"]');await pg.click('[data-a="set"][data-k="mode"][data-v="custom"]')
    async def setr(c,v):await pg.evaluate("(a)=>{const e=document.querySelector('input[data-c=\"'+a[0]+'\"]');e.value=a[1];e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}",[c,v])
    await setr('ab.brk',60);
    for i in range(5):await pg.click('[data-a="ars"][data-k="sl"][data-v="lv+"]')
    for i in range(4):await pg.click('[data-a="ars"][data-k="fk"][data-v="lv+"]')
    print('custom brk60',await pg.evaluate("JSON.stringify({ars:__c.C.ars,bp:__c.bpOf(__c.C.ab.brk),used:__c.arsBP(__c.C.ars)})"))
    await setr('ab.brk',25);print('custom brk25',await pg.evaluate("JSON.stringify({ars:__c.C.ars,bp:__c.bpOf(__c.C.ab.brk),used:__c.arsBP(__c.C.ars)})"))
    await pg.evaluate("scrollTo(0,document.querySelector('.abe').getBoundingClientRect().top+scrollY-80)");await pg.screenshot(path='/tmp/aptools/misc_custom.jpg',type='jpeg',quality=80)
    await pg.click('[data-a="toSchool"]');await pg.click('[data-a="pickSch"][data-v="kyogo"]');print('custom S',await pg.evaluate("JSON.stringify({ars:__c.S.ars,jh:__c.S.jh,brk:__c.S.ab.brk})"))
    # 前の版の記録（変化球・フォームなし）
    await pg.evaluate("(()=>{__c.quick({sch:'chuken',pos:'P',type:'bal'});const S=__c.S;S.ab.brk=46;delete S.ars;delete S.form;delete S.jh;localStorage.setItem('hsb_career_v1',JSON.stringify(S))})()")
    await pg.reload();await pg.click('[data-a="cont"]');print('old save →',await pg.evaluate("JSON.stringify({ars:__c.S.ars,form:__c.S.form,bp:__c.bpOf(__c.S.ab.brk),used:__c.arsBP(__c.S.ars)})"))
    # 入学後：変化球が伸びたらポイントが余る → 能力の画面で割り振る
    await pg.evaluate("__c.S.ab.brk=56");await pg.click('nav [data-v="main"]');tip=await pg.query_selector('button.tip');print('tip:',await tip.inner_text() if tip else None)
    await tip.click();await pg.click('[data-a="ars"][data-k="ch"][data-v="lv+"]');print('after grow',await pg.evaluate("JSON.stringify({ch:__c.S.ars.ch,left:__c.bpOf(__c.S.ab.brk)-__c.arsBP(__c.S.ars)})"))
    print('errors',errs[:5]);await b.close()
asyncio.run(main())
