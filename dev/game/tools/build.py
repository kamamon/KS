# 試合の画面を作る：打撃フォーム工房を土台に、走者・捕手のリグ（関数の中に閉じた選手）、投手、試合の進行をつなぐ
import re,sys
H='/home/claude/'
bat=open(H+'bat/index.html',encoding='utf-8').read()
def rd(p):return open(H+p,encoding='utf-8').read()
def rep(s,a,b,n=1):
    c=s.count(a)
    assert c==n,(a[:70],c)
    return s.replace(a,b)
def between(s,a,b):
    i=s.index(a);j=s.index(b,i);return s[i:j]

# ---------- 打撃フォーム工房（土台） ----------
i0=bat.index('<script>\n');head=bat[:i0];rest=bat[i0+len('<script>\n'):]
j0=rest.rindex('</script>');bscript=rest[:j0];tail=rest[j0:]
assert bscript.rstrip().endswith('}');bscript=bscript.rstrip()[:-1]   # 打撃の台本は { } の中。閉じかっこの前に試合のコードを入れる
bscript=rep(bscript,'\nrequestAnimationFrame(frame);\n','\n')
bscript=rep(bscript,'window.__b={','window.__bat={')
# 球場の切りかえ（src/park.js）のために、空の光・外野席・照明塔に名前をつける
bscript=rep(bscript,"S.add(new THREE.HemisphereLight(0xcfe0ff,0x2a3a22,.75));","const hemi=new THREE.HemisphereLight(0xcfe0ff,0x2a3a22,.75),PARK0={lights:[]};S.add(hemi);")
bscript=rep(bscript,"S.add(new THREE.Mesh(sg,new THREE.MeshStandardMaterial({map:tx,roughness:1,side:THREE.DoubleSide,emissive:lin(0x1a2233),emissiveMap:tx,emissiveIntensity:.6})));","PARK0.stands=new THREE.Mesh(sg,new THREE.MeshStandardMaterial({map:tx,roughness:1,side:THREE.DoubleSide,emissive:lin(0x1a2233),emissiveMap:tx,emissiveIntensity:.6}));S.add(PARK0.stands);")
bscript=rep(bscript,"sp.scale.set(22,22,1);S.add(sp);const pole=new THREE.Mesh(new THREE.CylinderGeometry(.5,.7,40,6),M(0x2a3245));pole.position.set(sp.position.x,GY+22,sp.position.z);S.add(pole)}","sp.scale.set(22,22,1);S.add(sp);const pole=new THREE.Mesh(new THREE.CylinderGeometry(.5,.7,40,6),M(0x2a3245));pole.position.set(sp.position.x,GY+22,sp.position.z);S.add(pole);PARK0.lights.push(sp,pole)}")
bscript=rep(bscript,"$('msg').remove();ready=true;dirty=true;\n};","$('msg').remove();ready=true;dirty=true;if(window.gameOnBatter)gameOnBatter();\n};")
dqs=between(bat,'/* ---------- 腕を大きく上げたときの脇の下のへこみを防ぐ','/* ---------- 姿勢を作る')
ui=rd('game/src/game_ui.html')
head=rep(head,'</head>',ui+'\n</head>')

# ---------- 走者のリグ（走塁フォーム工房）：makeRig() の中に閉じる ----------
rk=rd('runner/src/b_keys.js')
keys=between(rk,'const P=(hip,sp,hd,lh,rh,eb,ll,rl)','const G_=')
gdef=between(rk,'const GDEF=','\n')+'\n'
cm=rd('runner/src/c_model.js')
cm=rep(cm,"setupDQS();$('msg').remove();ready=true;dirty=true;loadPitcher();","setupDQS();ready=true;dirty=true;if(opt.onReady)opt.onReady(API);")
cm=re.sub(r"\{const sc=document\.createElement\('script'\);sc\.src='player\.js';.*?\n","if(opt.fielder&&window.__FSRC)setTimeout(()=>{try{onLoad({scene:cloneRig(window.__FSRC)})}catch(e){console.error(e)}},0);else try{ld.parse(glbBuf(),'',opt.fielder?g=>{window.__FSRC=g.scene;onLoad({scene:cloneRig(g.scene)})}:onLoad,onErr)}catch(e){console.error(e)}\n",cm,count=1,flags=re.S)
assert "sc.src='player.js'" not in cm
cm=rep(cm,"function paintGloves(){if(!SKIN)return;const mat=SKIN.material,img=mat.map&&mat.map.image;if(!img)return;","function paintGloves(){if(!SKIN)return;const mat=SKIN.material,img=mat.map&&mat.map.image;if(!img)return;if(window.__RMAP){mat.map=window.__RMAP;mat.needsUpdate=true;return}")
cm=rep(cm,"t.anisotropy=4;mat.map=t;mat.needsUpdate=true}","t.anisotropy=4;mat.map=t;mat.needsUpdate=true;window.__RMAP=t}")
ep=rd('runner/src/e_pose.js');hg=rd('runner/src/h_gait.js');fp=rd('runner/src/f_play.js')
fw=between(fp,'function footW(','function compute(')
offr=between(fp,'function offR(','function poseAt(')
cm=rep(cm,"flattenBrim();buildHelmet();try{paintGloves()}catch(e){console.warn(e)}","if(opt.fielder){try{opt.fielder===1?buildMitt1B():buildGloveF();paintMittHand()}catch(e){console.warn(e)}}else{flattenBrim();buildHelmet();try{paintGloves()}catch(e){console.warn(e)}}")
hg=rep(hg,"Td=Math.min(1,T*.3);","Td=spec.Td||Math.min(1,T*.3);")
hg=rep(hg,"return{spec,steps,back,sAt,vAt,vm,PA,N,t0,t1,tE,cadAt,VMAX,geo,brk}}","return{spec,steps,back,sAt,vAt,vm,PA,N,Nn,t0,t1,tE,cadAt,VMAX,geo,brk}}")
rig=('function makeRig(opt){opt=opt||{};let API=null;\n'+keys+rd('game/src/fielder_keys.js')+gdef+'const G=Object.assign({},GDEF);\n'+cm+'\n'+rd('game/src/mitt1b.js')+'\n'+dqs+'\n'+ep+'\n'+hg+'\n'+fw+offr+
 rd('game/src/rig_api.js')+'\nreturn API}\n')

# ---------- 捕手（捕手フォーム工房）：makeCatcher() の中に閉じる ----------
ck=rd('catcher/src/b_keys.js')
ck=re.sub(r"let ST=\{.*?\n",'let ST={thr:0,rh:1,frm:1,ph:1,pt:0,c:[2,2],tv:130,follow:0,mc:0};\n',ck,count=1,flags=re.S)
ck=re.sub(r"try\{Object\.assign\(ST,JSON\.parse\(localStorage\.getItem\('cform_set'\)\)\|\|\{\}\)\}catch\(e\)\{\}\n",'',ck)
ck=re.sub(r"let K;try\{const v=JSON\.parse\(localStorage\.getItem\('cform_v3'\)\);K=okKeys\(v\)\?v:clone\(DEF\)\}catch\(e\)\{K=clone\(DEF\)\}",'let K=clone(DEF);',ck)
assert 'cform_v3' in ck   # save() のみ残る（呼ばない）
cc=rd('catcher/src/c_model.js')
cc=rep(cc,"setupDQS();$('msg').remove();ready=true;dirty=true;loadPitcher();","setupDQS();ready=true;dirty=true;if(opt.onReady)opt.onReady(API);")
cc=re.sub(r"\{const sc=document\.createElement\('script'\);sc\.src='player\.js';.*?\n","try{ld.parse(glbBuf(),'',onLoad,onErr)}catch(e){console.error(e)}\n",cc,count=1,flags=re.S)
cg=rd('catcher/src/d_gear.js');ce=rd('catcher/src/e_pose.js');cf=rd('catcher/src/f_play.js')
cparts=between(cf,'function addD(','function frameShift(')+between(cf,'const sm01=','function lookAt(')
cat=('function makeCatcher(opt){opt=opt||{};let API=null,CT=null;\n'+ck+'\n'+cc+'\n'+cg+'\n'+dqs+'\n'+ce+'\n'+cparts+
 rd('game/src/catcher_api.js')+'\nreturn API}\n')

# ---------- 投手（グローブ付き） ----------
pit=rd('runner/src/d2_glovedata.js')+rd('runner/src/d_glove.js')+rd('runner/src/g_pitcher.js')
pit=rep(pit,"const PREL=PKEYS.find(k=>k.n==='リリース').t,PPARTS=","let PREL=PKEYS.find(k=>k.n==='リリース').t;const PPARTS=")   # 投球フォームを変えるとリリースの時刻も変わる
mitt=rd('catcher/src/d2_mittdata.js')

# 打撃の計算（compute）を、試合用に「狙い・投球・振り出しの時刻」を受け取る形にした写し
comp=between(bscript,'function compute(){','function sprayName(')
comp=rep(comp,'function compute(){','function gCompute(G){')
comp=rep(comp,'stanceMD();swingMD(ip);','stanceMD();stanceMD2();swingMD(ip);')   # 育成モードで足した構えの調整（career_link.js）
comp=rep(comp,'PT=aimPitch(ST.pt,tx,ty);','PT=G.pitch;')
comp=rep(comp,'const atPlate=atT(pts,DT,tAtZ(pts,DT,PF)),cP=ballChar(atPlate);','const atPlate=G.aim.clone(),cP=ballChar(atPlate);')
comp=rep(comp,'const adapt=ST.adapt&&1,','const adapt=1,')
comp=rep(comp,'tHit=tAtZ(pts,DT,BZ+xc),ballC=atT(pts,DT,tHit);','tHit=tAtZ(pts,DT,BZ+xc),ballC=new V3(G.aim.x,G.aim.y,BZ+xc);')
comp=re.sub(r"let lag=0;if\(ST\.wait&&ST\.pt!==0\)\{[^}]*\}",'let lag=0;',comp,count=1)
comp=rep(comp,'PT.tRel=tc-tHit-ST.tm/1000+lag;','PT.tRel=G.tRel;')
comp=rep(comp,'applyPose(sample(T));showStats();setBall();lastCalc=performance.now()}','return HIT}')
comp=rep(comp,'Object.assign(HIT,{vb,vi,vo,fl,','Object.assign(HIT,{w2,vb,vi,vo,fl,')
game=comp+'\n'+rd('game/src/game.js')+'\n'+rd('game/src/fielder.js')+'\n'+rd('game/src/career_link.js')+'\n'+rd('game/src/drill.js')+'\n'+rd('game/src/park.js')
out=head+'<script>\n'+bscript+'\n'+mitt+'\n'+pit+'\n'+rig+'\n'+cat+'\n'+game+'\n}\n'+tail
out=rep(out,'<title>打撃フォーム工房</title>','<title>超リアル野球 試合</title>')
open(H+'game/index.html','w',encoding='utf-8').write(out)
m=re.search(r'<script>\n(.*)</script>',out,re.S);open('/tmp/gtools/gcheck.js','w',encoding='utf-8').write(m.group(1))
print('built',len(out))
