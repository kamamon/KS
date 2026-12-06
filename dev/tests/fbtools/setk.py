# usage: setk.py 'NAME part.field=value ...' ...   （fielder_keys.js のコマの数値を書き換える）
import sys,re
p='/home/claude/game/src/fielder_keys.js';s=open(p,encoding='utf-8').read()
F={'hip':['x','y','z','yaw','pitch','roll'],'sp':['p','y','r'],'hd':['y','p'],'lh':['x','y','z','pr','wf','wd','g'],'rh':['x','y','z','pr','wf','wd','g'],'eb':['l','r'],'ll':['x','y','z','k','ke','fp','fy','fr'],'rl':['x','y','z','k','ke','fp','fy','fr']}
O=list(F.keys())
for a in sys.argv[1:]:
    t=a.split();name=t[0]
    m=re.search(r'const '+name+r'=P\((.*?)\);',s);assert m,name
    arrs=[[float(x) for x in g.split(',')] for g in re.findall(r'\[([^\]]*)\]',m.group(1))];assert len(arrs)==8
    for e in t[1:]:
        k,v=e.split('=');pt,f=k.split('.');arrs[O.index(pt)][F[pt].index(f)]=float(v)
    fmt=lambda x:str(int(x)) if x==int(x) else str(x)
    new='const '+name+'=P('+','.join('['+','.join(fmt(x) for x in a2)+']' for a2 in arrs)+');'
    s=s[:m.start()]+new+s[m.end():]
open(p,'w',encoding='utf-8').write(s)
