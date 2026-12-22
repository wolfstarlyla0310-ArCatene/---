import {C,aiWeights as W,settings as B,tutorial} from './config.mjs';
import {other,definition,owner,score,legalActions,execute,pass,aiRandom} from './engine.mjs';
export function evaluate(s,side,a){
 const c=definition(a.uid),p=s.sides[side],op=other(side),view={events:{...s.events},sides:Object.fromEntries([side,op].map(k=>[k,{rows:structuredClone(s.sides[k].rows)}]))};
 if(c.skill==='clarify')view.events={};
 else if(c.skill==='event')view.events[c.row]=a.uid;
 else {view.sides[a.side].rows[a.row].push({uid:a.uid,buff:0});
 if(c.skill==='summon'&&p.deck.includes(side+':M02'))view.sides[side].rows.media.push({uid:side+':M02',buff:0});
 if(c.skill==='recover'&&a.target)view.sides[side].rows.media.push({uid:a.target,buff:0});
 if(c.skill==='recommend'&&a.target)view.sides[side].rows.platform.find(u=>u.uid===a.target).buff+=B.recommend;}
 const delta=score(view,side)-score(view,op)-(score(s,side)-score(s,op));
 let value=delta;
 if(c.skill==='exchange')value+=Math.min(p.deck.length,2)*(s.round<3?W.earlyDraw:W.lastDraw);
 if(c.skill==='filter'&&p.deck.length)value+=W.filter;
 if(c.skill==='synergy')value+=p.hand.filter(u=>u!==a.uid&&definition(u).skill==='synergy').length*W.synergy;
 if(c.skill==='coordination')value+=p.hand.filter(u=>u!==a.uid&&definition(u).row==='government'&&definition(u).skill!=='event').length*W.coordination;
 if(s.round<3&&['G06','M06','P05'].includes(c.id))value-=W.strongReserve;
 if(c.skill==='recover'&&a.target)value+=W.recover;
 if(c.skill==='event'&&delta<=0)value-=W.negativeEvent;
 // Discard weaker existing cards first; the unseen draw is a neutral estimate.
 if(c.skill==='filter'&&a.target&&a.target!=='drawn')value-=definition(a.target).base*.15;
 return {a,delta,value};
}
export function chooseAI(s,side='opponent'){
 const p=s.sides[side],o=s.sides[other(side)],lead=score(s,side)-score(s,other(side));
 const ranked=legalActions(s,side).map(a=>({...evaluate(s,side,a),tie:aiRandom(s)})).filter(x=>definition(x.a.uid).skill!=='clarify'||x.delta>0).sort((a,b)=>b.value-a.value||a.tie-b.tie);
 if(!ranked.length||o.passed&&lead>0)return null;
 
 // Split current and guaranteed future hand resources between remaining rounds.
 // Earlier rounds reserve cards; the first actor receives room to respond.
 const future=B.rounds-s.round;
 const acquired=Math.max(0,p.hand.length+p.played-p.roundHand);
 const limit=Math.max(1,Math.min(p.hand.length+p.played,Math.floor((p.roundHand+acquired*.5+future*B.roundRefill)/(future+1))-(future>0?1:0)+(future>0&&s.first===side?1:0)+(s.round===2&&p.points<o.points?1:0)));
 if(o.passed){const wins=ranked.filter(x=>lead+x.delta>0).sort((a,b)=>b.value-a.value||b.delta-a.delta);if(wins.length)return wins[0].a;if(future&&p.played>=limit+1)return null;return ranked[0].value>0?ranked[0].a:null;}
 if(future>0){
  const best=ranked[0];
  if(p.played>=limit-1&&lead>=5)return null;
  if(p.played>=limit+1&&(lead>=0||lead+best.delta<=0))return null;
  if(p.played>=limit+2||lead<=-8&&best.value<=1)return null;
 }
 return ranked[0].value>0?ranked[0].a:null;
}
export function aiStep(s,side='opponent'){
 let a;
 if(s.training){const plays=s.log.filter(x=>x.actor===side&&x.op==='play').length,id=(s.legacyTutorial?['M01','G01','G02','P01','E05','P05','pass']:tutorial.opponentActions)[plays];a=id==='pass'?null:legalActions(s,side).find(x=>definition(x.uid).id===id);}
 else a=chooseAI(s,side);
 if(a)execute(s,side,a);else pass(s,side);
}
