import fs from 'node:fs';
import * as E from '../slg-v2/engine.mjs';
import {aiStep,evaluate} from '../slg-v2/ai.mjs';
import {settings as B} from '../slg-v2/config.mjs';
const games=Number(process.argv[2]||2000),label=process.argv[3]||'after';
const baseline=label==='before';
if(baseline)B.roundRefill=0;
function baselineStep(s,side){
 const p=s.sides[side],o=s.sides[E.other(side)],lead=E.score(s,side)-E.score(s,E.other(side));
 const ranked=E.legalActions(s,side).map(a=>({...evaluate(s,side,a),tie:E.aiRandom(s)})).sort((a,b)=>b.value-a.value||a.tie-b.tie);
 let action=null;if(ranked.length&&!(o.passed&&lead>0)){if(o.passed){action=ranked.filter(x=>lead+x.delta>0).sort((a,b)=>b.value-a.value||b.delta-a.delta)[0]?.a||(ranked[0].value>0?ranked[0].a:null);}else{const limit=Math.max(1,Math.round(p.roundHand/(4-s.round)))+(s.round===2&&p.points<o.points?1:0);if(!(s.round<3&&(p.played>=limit||p.played>=limit-1&&lead>=5||lead<=-8&&ranked[0].value<=1))&&ranked[0].value>0)action=ranked[0].a;}}
 if(action)E.execute(s,side,action);else E.pass(s,side);
}
const result={label,games,rounds:Array.from({length:3},(_,i)=>({round:i+1,plays:0,empty:0,voluntary:0,forced:0,firstWins:0,secondWins:0,ties:0,handLeft:0,refillCount:0})),firstMatchWins:0,secondMatchWins:0,matchTies:0,drawCards:{P01:{played:0,drawn:0,scoreDelta:0,netCards:0},P02:{played:0,drawn:0,scoreDelta:0,netCards:0},P03:{played:0,drawn:0,scoreDelta:0,netCards:0}},minDeck:24,refillShortfalls:0};
for(let seed=1;seed<=games;seed++){
 const s=E.createGame(seed);E.redraw(s,s.sides.player.hand.filter(u=>E.definition(u).skill==='event').slice(0,2));
 for(let i=0;i<160&&s.phase!=='ending';i++){
  if(s.phase==='redrawResult')E.finishRedraw(s);
  else if(s.phase==='brief')E.start(s);
  else if(s.phase==='action')(baseline?baselineStep:aiStep)(s,s.active);
  else if(s.phase==='roundResult')s.phase='story';
  else if(s.phase==='story')E.clearRound(s);
  else if(s.phase==='refill')E.finishRefill(s);
  else throw Error('Unexpected '+s.phase);
 }
 if(s.phase!=='ending'||s.history.length!==3)throw Error('Incomplete game '+seed);
 E.assertState(s);
 for(const h of s.history){
  const r=result.rounds[h.round-1],logs=s.log.filter(x=>x.round===h.round),plays=logs.filter(x=>x.op==='play'),pass=logs.filter(x=>x.op==='pass');
  r.plays+=plays.length;r.empty+=h.hands.filter(n=>n===0).length;r.handLeft+=h.hands[0]+h.hands[1];r.voluntary+=pass.filter(x=>!x.forced).length;r.forced+=pass.filter(x=>x.forced).length;
  if(h.win==='draw')r.ties++;else if(h.win===h.first)r.firstWins++;else r.secondWins++;
  const refill=h.refill||[];r.refillCount+=refill.reduce((sum,x)=>sum+x.drawn.length,0);
  if(!baseline&&refill.length)result.refillShortfalls+=refill.filter(x=>x.drawn.length!==B.roundRefill).length;
  for(const l of plays){const id=E.definition(l.uid).id,d=result.drawCards[id];if(!d)continue;const i=l.actor==='player'?0:1,j=1-i;d.played++;d.drawn+=l.drawn||0;d.scoreDelta+=(l.after[i]-l.after[j])-(l.before[i]-l.before[j]);d.netCards+=(l.drawn||0)-1-(l.discarded?1:0);}
 }
 const first=s.history[0].first,other=E.other(first);if(s.sides[first].points>s.sides[other].points)result.firstMatchWins++;else if(s.sides[first].points<s.sides[other].points)result.secondMatchWins++;else result.matchTies++;
 result.minDeck=Math.min(result.minDeck,...Object.values(s.sides).map(p=>p.deck.length));
}
for(const r of result.rounds){r.avgPlaysPerSide=r.plays/(games*2);r.emptyRate=r.empty/(games*2);r.voluntaryRate=r.voluntary/(games*2);r.forcedRate=r.forced/(games*2);r.avgHandLeft=r.handLeft/(games*2);r.firstWinNoTie=r.firstWins/Math.max(1,r.firstWins+r.secondWins);r.tieRate=r.ties/games;r.avgRefillPerSide=r.refillCount/(games*2);}
for(const d of Object.values(result.drawCards)){d.avgDrawn=d.drawn/Math.max(1,d.played);d.avgImmediateScoreDelta=d.scoreDelta/Math.max(1,d.played);d.avgNetHand=d.netCards/Math.max(1,d.played);d.useRate=d.played/(games*2);}
result.firstMatchWinNoTie=result.firstMatchWins/Math.max(1,result.firstMatchWins+result.secondMatchWins);
result.matchTieRate=result.matchTies/games;
fs.writeFileSync('docs/v42-resource-balance-'+label+'.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
