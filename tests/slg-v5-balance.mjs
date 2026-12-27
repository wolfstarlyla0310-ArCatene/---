import * as E from '../slg-v2/engine.mjs';
import {chooseAI} from '../slg-v2/ai.mjs';
import {sides,rows} from '../slg-v2/config.mjs';
const N=+process.argv[2]||2000,tot={games:0,R:0,D:0,draw:0,stage:[0,1,2].map(()=>({plays:0,empty:0,passes:0,links:0,eligibleLinks:0,draws:0,exchanges:0,recover:0,recoveredBase:0,emptyEnd:0})),slots:{player:0,opponent:0}};
for(let i=0;i<N;i++){
 const s=E.createGame(Math.floor(i/2)+1,false,i%2?'D':'R');for(let n=1;n<=3;n++){E.start(s);if(s.phase==='redraw')E.redraw(s,[]);if(s.phase==='refill')E.finishRefill(s);const stat=tot.stage[n-1];stat.empty+=sides.filter(side=>!s.sides[side].hand.length).length;
 let actions=0;while(s.phase==='action'){if(++actions>100)throw Error('loop');const a=chooseAI(s,s.active);if(a)E.execute(s,s.active,a);else E.pass(s,s.active);}
 const logs=s.log.filter(x=>x.round===n);stat.plays+=logs.filter(x=>x.op==='play').length;stat.passes+=logs.filter(x=>x.op==='pass'&&!x.forced).length;stat.draws+=logs.reduce((a,x)=>a+(x.drawn||0),0);stat.recover+=logs.filter(x=>x.skill==='recover'&&x.affected.length).length;stat.exchanges+=logs.filter(x=>x.skill==="exchange").length;stat.recoveredBase+=logs.filter(x=>x.skill==="recover").flatMap(x=>x.affected).reduce((a,u)=>a+E.definition(u).base,0);stat.emptyEnd+=sides.filter(side=>!s.sides[side].hand.length).length;
 for(const side of sides)for(const row of rows)for(const u of s.sides[side].rows[row]){stat.links+=E.breakdown(s,side,row,u).synergy;stat.eligibleLinks+=["material","report"].includes(E.definition(u.uid).skill)?1:0;}
 s.phase='story';E.clearRound(s);E.assertState(s);}
 const p=s.sides.player.points,o=s.sides.opponent.points;tot.games++;if(p===o)tot.draw++;else {const winner=p>o?'player':'opponent';tot.slots[winner]++;tot[s.sides[winner].faction]++;}
}
console.log(JSON.stringify(tot,null,2));
