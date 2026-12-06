
/* ---------- 試合で使う捕手の操作（makeCatcher の中）。コマの時刻 tk で姿勢を作る（捕球＝K[ic].t） ---------- */
const ic=kIdx(CATCH),ir=kIdx(REACH),iSet=kIdx('捕球の構え');
function planCatch(pc,vc){ROOT.updateMatrixWorld(true);model.updateMatrixWorld(true);MD=K.map(()=>({}));BH=null;
 const bc=toL(pc),vl=toL(pc.clone().add(vc)).sub(bc).normalize(),dirt=pc.y<GY+.16;CT={pc,vc,bc,dirt};
 if(dirt)blockMD(bc,ic,ir);else catchMD(bc,vl,ic,ir);
 if(ST.rh&&!dirt)for(let k=1;k<=ic;k++){const w=k===1?.5:1,lh=K[k].lh,ml=MD[k].lh||{},r=K[k].rh,mx=lh.x+(ml.x||0),my=lh.y+(ml.y||0),mz=lh.z+(ml.z||0);
  addD(MD[k],{rh:{x:(mx-3-r.x)*w,y:(my-4-r.y)*w,z:(mz-12-r.z)*w,az:(0-r.az)*w,el:(5-r.el)*w,tt:(0-r.tt)*w,g:(92-r.g)*w}},1)}}
function clearCatch(){MD=K.map(()=>({}));CT=null;BH=null}
function cpose(tk,look){if(look)LOOK.copy(toL(look));applyPose(sample(tk));setMittClose(mittCloseAt(tk));if(DQ)DQ.update()}
API={get ready(){return ready},ROOT,B,get model(){return model},planCatch,clearCatch,pose:cpose,tCatch:K[ic].t,tReach:K[ir].t,tSet:K[iSet].t,zc:CZ+MZ,
 mittW:()=>{const g=B.LeftHand;return g?g.getWorldPosition(new V3()):null}};
