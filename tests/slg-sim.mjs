import * as E from '../slg/engine.mjs';
import {cardById as C, regionOrder} from '../slg/config.mjs';

const strategies={
  '政府专业化':{upgrade:['government'],focus:['government'],kind:null},
  '双区域协同':{upgrade:['media','platform'],focus:['media','platform'],kind:null},
  '均衡发展':{upgrade:regionOrder,focus:regionOrder,kind:null},
  '即时收益':{upgrade:[],focus:regionOrder,kind:'instant'},
  '持续项目':{upgrade:['government','platform'],focus:regionOrder,kind:'project'},
  '公开信息与调查':{upgrade:['media','platform'],focus:regionOrder,kind:'social'}
};
const average=(sum,count)=>+(sum/count).toFixed(2);
function value(s,id,policy){const c=C[id],remaining=7-s.round;const scores=c.kind==='project'?c.stages.slice(0,remaining).reduce((a,b)=>a+b,0):c.immediate.score||0;const synergy=c.synergy&&remaining>=Math.max(1,c.duration)?c.synergy.score*.4:0;const extra=(c.immediate.draw||0)*.8+(c.immediate.discount?.amount||0)*1.2+(c.completion.refund||0)*.9+(c.completion.accelerate?1.5:0);let v=(scores+extra+synergy)/Math.max(.7,E.actualCost(s,id));if(c.region!=='common'&&policy.focus.includes(c.region))v+=.35;if(policy.kind===c.kind)v+=.8;if(policy.kind==='social')v+=c.social.reduce((a,b)=>a+b,0)*.25;if(c.kind==='project'&&remaining<c.duration)v-=2;return v;}
function play(seed,policy){const s=E.createGame(seed);let actionCount=0,noActionRounds=0;for(let round=1;round<=6;round++){
    E.openBrief(s);let played=0;
    for(const region of policy.upgrade){const r=s.regions[region];if(round<5&&r.level<3&&!E.upgradeReason(s,region)&&s.budget>=(r.level===1?6:8)&&(!r.slots.every(Boolean)||round<=2)){
      E.upgrade(s,region);const choice=[...s.pending.candidates].sort((a,b)=>value(s,b,policy)-value(s,a,policy))[0];E.chooseReward(s,choice);played++;if(policy.upgrade.length>1)break;
    }}
    for(let i=0;i<24;i++){
      const candidates=s.hand.flatMap(id=>E.legalSlots(s,id).map(slot=>({id,...slot,v:value(s,id,policy)}))).sort((a,b)=>b.v-a.v||a.id.localeCompare(b.id));
      if(!candidates.length)break;
      const a=candidates[0];const target=C[a.id].completion.accelerate?E.projects(s).sort((a,b)=>(b.slot.duration-b.slot.progress)-(a.slot.duration-a.slot.progress))[0]?.slot.projectId||null:null;
      E.deploy(s,a.id,a.region,a.index,target);played++;if(s.pending?.type==='recover')E.recover(s,s.pending.candidates[0]);
      E.assertState(s);
    }
    if(!played)noActionRounds++;actionCount+=played;E.requestEnd(s);E.settle(s);E.advanceResult(s);while(s.phase==='story')E.advanceStory(s);if(s.phase==='keep'){const keep=[...s.hand].sort((a,b)=>value(s,b,policy)-value(s,a,policy)).slice(0,2);E.keepCards(s,keep);}E.assertState(s);
  }return {s,actionCount,noActionRounds};}
const trials=Number(process.argv[2]||200);const rows=[];
for(const [name,policy] of Object.entries(strategies)){let player=0,opponent=0,actions=0,empty=0,wins=0,draws=0;const types={open:0,damaged:0,mixed:0,stable:0},combos={};let highest=0;for(let seed=1;seed<=trials;seed++){const {s,actionCount,noActionRounds}=play(seed,policy);player+=s.playerScore;opponent+=s.opponentScore;actions+=actionCount;empty+=noActionRounds;highest=Math.max(highest,s.playerScore);wins+=s.ending.result==='win';draws+=s.ending.result==='draw';types[s.ending.type]++;combos[s.ending.title]=(combos[s.ending.title]||0)+1;}
  rows.push({strategy:name,trials,averagePlayer:average(player,trials),averageOpponent:average(opponent,trials),winRate:average(wins*100,trials),drawRate:average(draws*100,trials),averageActions:average(actions,trials),emptyRoundRate:average(empty*100,trials*6),highest,types,combos});}
console.log(JSON.stringify(rows,null,2));
