# 試合の日の「勝負どころだけ3Dで」：3球やって、その出来で試合を計算する所まで。usage: mini_e2e.py POS
import asyncio,os,sys,json,time,re
sys.argv=[sys.argv[0],sys.argv[1],'x']
src=open('/tmp/pw/drill_e2e.py',encoding='utf-8').read()
src=src.replace("""await pg.evaluate("(mn)=>{window.__res=undefined;__c.practice3D(mn).then(r=>{window.__res=r||null}).catch(e=>{window.__res={err:String(e)}})}",mn)""",
 """await pg.evaluate("()=>{const S=__c.S;for(let i=0;i<12;i++){const I=__c.dayInfo(__c.today());if(I.k!=='prac'&&I.k!=='off'&&S.step===0)break;__c.autoRun('day')}}");await pg.wait_for_timeout(1500)
      await pg.evaluate("()=>{const S=__c.S;S.role='レギュラー';S.eval=80;S.hp=90;S.msgs=[];window.__res=undefined;__c.playGame('mini').then(()=>{window.__res={msgs:S.msgs.map(m=>m[0]),step:S.step,day:__c.dayInfo(__c.today()).k}}).catch(e=>{window.__res={err:String(e)}})}")""")
assert "playGame('mini')" in src
exec(compile(src,'mini','exec'))
