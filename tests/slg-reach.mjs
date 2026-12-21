// Search for legal playthroughs that reach each configured ending combination.
import * as E from '../slg/engine.mjs';
import {cardById as C, regionOrder} from '../slg/config.mjs';
const goals=['open','damaged','mixed','stable'];
const outcomes=['win','draw','loss'];
const found={};
function rng(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
function affinity(c,type){const [T,A,I,S]=c.social;const total=T+A+I+S;switch(type){case'open':return total*.3;case'damaged':return -total*.58;case'mixed':return T*.34-A*.55-I*.05+S*.1;case'stable':return -Math.abs(total)*.22;}}
function weight(s,c,type,random){const n=c.kind==='project'?c.stages.slice(0,7-s.round).reduce((a,b)=>a+b,0):c.immediate.score||0;return (n+(c.synergy?.score||0)*.3+(c.immediate.draw||0)*.5)/Math.max(1,E.actualCost(s,c.id))+affinity(c,type)+random()*4;}
function run(seed,type,result){
  const random=rng(seed*31+91);const s=E.createGame(seed);
  const preference=type==='damaged'||type==='mixed'?['media','platform','government']:regionOrder;
  for(let r=1;r<=6;r++){
    E.openBrief(s);
    if(r<5&&random()<(result==='loss'?.35:.7)){
      const choices=preference.filter(k=>!E.upgradeReason(s,k)&&s.budget>=(s.regions[k].level===1?6:8));
      const region=choices.length?choices[Math.floor(random()*choices.length)]:null;
      if(region){E.upgrade(s,region);const id=s.pending.candidates.map(id=>({id,v:weight(s,C[id],type,random)})).sort((a,b)=>b.v-a.v)[0].id;E.chooseReward(s,id);}
    }
    const cap=result==='loss'?1+Math.floor(random()*3):result==='draw'?2+Math.floor(random()*4):9;
    for(let i=0;i<cap;i++){
      const choices=s.hand.flatMap(id=>E.legalSlots(s,id).map(slot=>({id,...slot,v:weight(s,C[id],type,random)}))).sort((a,b)=>b.v-a.v);
      if(!choices.length)break;
      if(r===6&&result==='draw'){
        const finish=structuredClone(s);E.requestEnd(finish);E.settle(finish);if(finish.playerScore===finish.opponentScore)break;
      }
      const choice=choices[0];const target=C[choice.id].completion.accelerate?E.projects(s)[0]?.slot.projectId||null:null;
      E.deploy(s,choice.id,choice.region,choice.index,target);if(s.pending?.type==='recover')E.recover(s,random()<.8?s.pending.candidates[0]:null);
    }
    E.requestEnd(s);E.settle(s);E.advanceResult(s);while(s.phase==='story')E.advanceStory(s);
    if(s.phase==='keep'){const keep=s.hand.map(id=>({id,v:weight(s,C[id],type,random)})).sort((a,b)=>b.v-a.v).slice(0,2).map(x=>x.id);E.keepCards(s,keep);}E.assertState(s);
  }
  return s;
}
const max=Number(process.argv[2]||2000);
for(const type of goals)for(const outcome of outcomes){const key=`${type}/${outcome}`;if(found[key])continue;for(let seed=1;seed<=max;seed++){
  const s=run(seed,type,outcome);const combination=`${s.ending.type}/${s.ending.result}`;
  if(!found[combination])found[combination]={seed,policy:`${type}/${outcome}`,title:s.ending.title,score:[s.playerScore,s.opponentScore],society:s.society};
  if(found[key])break;
}}
console.log(JSON.stringify({found,missing:goals.flatMap(type=>outcomes.map(outcome=>`${type}/${outcome}`)).filter(id=>!found[id])},null,2));
