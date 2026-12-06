async()=>{const out=[];for(const vel of [45,60,80]){__cs.start({mode:'pit',inn:1,top:true,outs:0,bases:[0,0,0],score:[0,0],lv:55,label:'t',ab:{vel,ctl:50,brk:40},ars:[{i:0,lv:0,k:1}],bat:0,pleft:200,pmax:100});
 out.push('vel '+vel+' t: '+__g.tolTest(0,[-.04,-.03,-.02,-.012,-.006,0,.006,.012,.02,.03,.04],0));
 out.push('vel '+vel+' dy+3cm: '+__g.tolTest(0,[-.02,0,.02],.03)+' | dy-3cm: '+__g.tolTest(0,[-.02,0,.02],-.03)+' | dy+6: '+__g.tolTest(0,[0],.06)+' dy-6: '+__g.tolTest(0,[0],-.06))}
 return out.join('\n')}
