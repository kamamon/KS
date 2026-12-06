async()=>{const out=[];for(const th of ['con','pow','eye'])for(const [nm,o] of [['うまい',{sa:.04,st:.02,se:.035}],['ふつう',{}],['不慣れ',{sa:.09,st:.045,se:.07}]]){
 __cs.start({mode:'cage',theme:th,n:10,lv:40,label:'フリー打撃',ab:{con:50,pow:50,spd:50},hand:{bat:1,ph:1},park:'school'});
 const T=__g.simCage(300,o);out.push(th+' '+nm+' 平均 '+(T.sc/T.n).toFixed(1)+' q '+Math.max(0,Math.min(1,(T.sc/T.n-30)/45)).toFixed(2)+' '+JSON.stringify(T.k))}
 return out.join('\n')}
