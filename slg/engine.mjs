import {balance as B, cards, cardById as C, events, regionOrder, tasks, taskPool, dimensions, endings, stories} from './config.mjs';

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const zeros=()=>[0,0,0,0];
const keys=Object.keys(dimensions);
const has=(a,id)=>a.includes(id);
const demand=(condition,message)=>{if(!condition)throw Error(message);};
export const eventFor=s=>events[s.round-1];
export const slots=s=>regionOrder.flatMap(region=>s.regions[region].slots.map((slot,index)=>({region,index,slot})));
export const projects=s=>slots(s).filter(x=>x.slot?.kind==='project');
export const roundLog=s=>s.actionLog.filter(a=>a.round===s.round);
export const cardName=id=>C[id]?.name||id;

function random(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296;}
function shuffle(s,list){for(let i=list.length-1;i>0;i--){const j=Math.floor(random(s)*(i+1));[list[i],list[j]]=[list[j],list[i]];}return list;}
function record(s,type,fields={}){
  const a={seq:s.actionLog.length+1,round:s.round,type,cardId:null,region:null,payment:0,stage:null,score:0,social:zeros(),synergy:false,cross:false,tags:[],...fields};
  s.actionLog.push(a);s.playerScore+=a.score;
  for(let i=0;i<4;i++)s.roundSocialDelta[keys[i]]+=a.social[i];
  return a;
}
export function drawCards(s,count){
  const drawn=[];
  while(drawn.length<count){
    if(!s.drawPile.length){if(!s.discardPile.length)break;s.drawPile=shuffle(s,s.discardPile.splice(0));}
    const id=s.drawPile.pop();s.hand.push(id);drawn.push(id);
  }
  return drawn;
}

function opponentForecast(s){
  const base=eventFor(s).base;
  const gap=s.playerScore-s.opponentScore;
  const state=s.round<3?0:gap>=B.opponentGap?1:gap<=-B.opponentGap?-1:0;
  const cooperation=s.round<3?0:s.nextOpponentModifiers;
  const modifier=clamp(state+cooperation,-B.opponentLimit,B.opponentLimit);
  s.nextOpponentModifiers=0;
  return {base,state,cooperation,modifier,total:base+modifier,action:eventFor(s).opponent};
}
function prepareRound(s){
  s.phase='brief';s.budget+=B.income;s.pending=null;s.discounts=[];s.eventUsed=false;s.roundSocialDelta=Object.fromEntries(keys.map(k=>[k,0]));
  s.roundStartScore=s.playerScore;s.roundStartOpponent=s.opponentScore;s.roundStartBudget=s.budget;s.roundReport=null;s.storyQueue=[];s.storyIndex=0;
  for(const region of regionOrder){const r=s.regions[region];r.upgraded=false;r.slots.length=r.level;while(r.slots.length<r.level)r.slots.push(null);}
  if(eventFor(s).modifier==='platformSlot')s.regions.platform.slots.push(null);
  const drawn=drawCards(s,B.draw);s.forecast=opponentForecast(s);s.fixedTask=eventFor(s).fixed;
  s.optionalTask=selectTask(s);s.taskStatus={fixed:false,optional:false};
  record(s,'roundStart',{drawn,income:B.income});
}
export function createGame(seed=Date.now()){
  const s={version:1,seed:seed>>>0,rng:seed>>>0,round:1,phase:'brief',budget:0,playerScore:0,opponentScore:0,
    regions:Object.fromEntries(regionOrder.map(region=>[region,{level:1,upgraded:false,slots:[null]}])),
    drawPile:[],hand:[],discardPile:[],spentPile:[],owned:cards.filter(c=>c.level===1).map(c=>c.id),serial:0,
    society:Object.fromEntries(keys.map(k=>[k,B.initialSociety])),roundSocialDelta:Object.fromEntries(keys.map(k=>[k,0])),
    actionLog:[],shownStoryIds:[],storyHistory:[],roundHistory:[],nextOpponentModifiers:0,ending:null};
  s.drawPile=shuffle(s,[...s.owned]);prepareRound(s);return s;
}
export function openBrief(s){demand(s.phase==='brief','当前不是事件简报阶段');s.phase='operate';}
function operational(s){return s.phase==='operate'&&!s.pending;}
export function upgradeReason(s,region){
  const r=s.regions[region];
  if(!operational(s))return '请先完成当前操作';
  if(!r)return '区域不存在';
  if(r.level>=B.maxLevel)return '已达到最高等级';
  if(r.upgraded)return '本回合已升级';
  if(s.budget<B.upgrade[r.level+1])return `经费不足，需要 ${B.upgrade[r.level+1]}`;
  return '';
}
export function upgrade(s,region){
  demand(!upgradeReason(s,region),upgradeReason(s,region));const r=s.regions[region];const cost=B.upgrade[r.level+1];s.budget-=cost;r.level++;r.upgraded=true;
  // Insert the new permanent slot before any temporary platform slot.
  r.slots.splice(r.level-1,0,null);
  record(s,'upgrade',{region,payment:cost,level:r.level});
  s.pending={type:'reward',region,level:r.level,candidates:cards.filter(c=>c.region===region&&c.level===r.level).map(c=>c.id)};
}
export function chooseReward(s,id){
  demand(s.phase==='operate'&&s.pending?.type==='reward'&&s.pending.candidates.includes(id),'该卡不是本次升级奖励');
  demand(!s.owned.includes(id),'卡牌已经加入牌库');s.hand.push(id);s.owned.push(id);record(s,'reward',{cardId:id,region:C[id].region});s.pending=null;
}

function applicableDiscounts(s,card){
  const offers=s.discounts.filter(d=>d.scope==='any'||(d.scope==='project'&&card.kind==='project'));
  if(eventFor(s).modifier==='governmentDiscount'&&!s.eventUsed&&card.region==='government')offers.push({scope:'event',amount:B.eventDiscount});
  return offers;
}
export function actualCost(s,id){const c=C[id];if(!c)return 0;return Math.max(0,c.cost-Math.max(0,...applicableDiscounts(s,c).map(d=>d.amount)));}
export function deployReason(s,id,region,index,{ignorePhase=false}={}){
  if(!ignorePhase&&!operational(s))return '当前阶段不可部署';
  const c=C[id],r=s.regions[region];
  if(!c||!s.hand.includes(id))return '卡牌不在手牌中';
  if(!r||!Number.isInteger(index)||index<0||index>=r.slots.length)return '卡槽不存在';
  if(r.slots[index])return '卡槽已占用';
  if(c.region!=='common'&&c.region!==region)return `只能部署至${regionName(c.region)}`;
  if(c.level>r.level)return `区域需达到 Lv.${c.level}`;
  if(index>=r.level&&c.kind==='project')return '临时卡槽只接受即时卡';
  if(c.kind==='project'&&s.round===B.rounds&&c.duration>1)return '此项目无法在本局结束前完成';
  if(actualCost(s,id)>s.budget)return `经费不足，需要 ${actualCost(s,id)}`;
  return '';
}
function regionName(r){return {government:'政府',media:'媒体',platform:'互联网平台',common:'通用'}[r]||r;}
export function legalSlots(s,id,ignorePhase=false){return slots(s).filter(({region,index})=>!deployReason(s,id,region,index,{ignorePhase}));}
export function hasAction(s){return s.hand.some(id=>legalSlots(s,id).length)||regionOrder.some(r=>!upgradeReason(s,r));}
function consumeDiscounts(s,c){
  s.discounts=s.discounts.filter(d=>!(d.scope==='any'||(d.scope==='project'&&c.kind==='project')));
  if(eventFor(s).modifier==='governmentDiscount'&&c.region==='government')s.eventUsed=true;
}
function addDiscount(s,d){const existing=s.discounts.find(x=>x.scope===d.scope);if(existing)existing.amount=Math.max(existing.amount,d.amount);else s.discounts.push({...d});}
function synergyReady(s,c){
  const cond=c.synergy?.condition;if(!cond)return false;
  if(cond.level)return s.regions[cond.level[0]].level>=cond.level[1];
  if(cond.completed)return s.actionLog.some(a=>a.type==='complete'&&a.cardId===cond.completed);
  if(cond.completedTag)return s.actionLog.some(a=>a.type==='complete'&&a.tags.includes(cond.completedTag));
  return false;
}
function applyEffects(s,effects){
  if(effects.draw)drawCards(s,effects.draw);
  if(effects.discount)addDiscount(s,effects.discount);
  if(effects.refund)s.budget+=effects.refund;
  if(effects.opponentNext&&s.round<B.rounds)s.nextOpponentModifiers+=effects.opponentNext;
}
function trustBonus(s,c){
  if(eventFor(s).modifier==='trustBonus'&&!s.eventUsed&&c.tags.includes('trustAction')){s.eventUsed=true;record(s,'eventReward',{cardId:c.id,score:B.trustEventReward,tags:c.tags});}
}
export function deploy(s,id,region,index,targetId=null){
  const error=deployReason(s,id,region,index);demand(!error,error);
  const c=C[id];
  if(c.completion.accelerate){
    const targets=projects(s).map(p=>p.slot.projectId);
    demand(targetId===null?targets.length===0:targets.includes(targetId),'请选择一个现有的持续项目作为推进目标');
  }
  const payment=actualCost(s,id);s.budget-=payment;consumeDiscounts(s,c);s.hand.splice(s.hand.indexOf(id),1);
  const slot={cardId:id,kind:c.kind,region,progress:0,duration:c.duration,earned:0,startRound:s.round,projectId:`${id}-${++s.serial}`,targetId};
  s.regions[region].slots[index]=slot;
  if(c.kind==='project'){record(s,'deploy',{cardId:id,region,payment,tags:c.tags,targetId,projectId:slot.projectId});return;}
  const active=synergyReady(s,c);const score=(c.immediate.score||0)+(active?c.synergy.score:0);slot.earned=score;
  record(s,'deploy',{cardId:id,region,payment,score,social:[...c.social],synergy:active,cross:active&&c.synergy.cross,tags:c.tags});
  applyEffects(s,c.immediate);trustBonus(s,c);
  if(c.immediate.recoverMedia){
    const candidates=s.discardPile.filter(id=>C[id].region==='media'&&C[id].level===1);
    if(candidates.length)s.pending={type:'recover',candidates};
  }
}
export function recover(s,id=null){
  demand(s.phase==='operate'&&s.pending?.type==='recover','当前没有回收选择');
  if(id!==null){demand(s.pending.candidates.includes(id)&&s.discardPile.includes(id),'该卡不可回收');s.discardPile.splice(s.discardPile.indexOf(id),1);s.hand.push(id);record(s,'recover',{cardId:id,region:C[id].region});}
  s.pending=null;
}
export function cancelProject(s,region,index){
  demand(operational(s),'当前阶段不可撤销项目');const slot=s.regions[region]?.slots[index];demand(slot?.kind==='project','该卡槽没有持续项目');
  s.discardPile.push(slot.cardId);s.regions[region].slots[index]=null;record(s,'cancel',{cardId:slot.cardId,region,stage:slot.progress,projectId:slot.projectId,tags:C[slot.cardId].tags});
}
export function requestEnd(s){demand(operational(s),'当前阶段不可结束回合');s.phase='confirm';}
export function cancelEnd(s){demand(s.phase==='confirm','当前没有结算确认');s.phase='operate';}

function advanceProject(s,region,index,accelerations,extra=false){
  const p=s.regions[region].slots[index];if(p?.kind!=='project')return;
  const c=C[p.cardId];if(p.progress>=p.duration)return;
  p.progress++;
  const stageScore=c.stages[p.progress-1]||0;
  const done=p.progress===c.duration;
  const active=done&&synergyReady(s,c);
  const completionScore=done?(c.completion.score||0)+(active?c.synergy.score:0):0;
  p.earned+=stageScore+completionScore;
  record(s,done?'complete':'stage',{cardId:c.id,region,projectId:p.projectId,stage:p.progress,duration:c.duration,score:stageScore+completionScore,social:done?[...c.social]:zeros(),synergy:active,cross:active&&c.synergy.cross,tags:c.tags,extra,refund:done?(c.completion.refund||0):0});
  if(!done)return;
  // The completed card remains in its slot until completion effects finish.
  applyEffects(s,c.completion);trustBonus(s,c);
  if(c.completion.accelerate&&!extra&&p.targetId)accelerations.push(p.targetId);
  (c.consumedOnComplete?s.spentPile:s.discardPile).push(c.id);s.regions[region].slots[index]=null;
}
function resolved(a){return a.type==='complete'||(a.type==='deploy'&&C[a.cardId]?.kind==='instant');}
export function taskMet(s,id){
  const t=tasks[id];if(!t)return false;const log=roundLog(s);
  switch(t.kind){
    case 'deployRegion':return log.some(a=>a.type==='deploy'&&C[a.cardId].region===t.region);
    case 'completeTag':return log.some(a=>a.type==='complete'&&a.tags.includes(t.tag));
    case 'resolveTag':return log.some(a=>resolved(a)&&a.tags.includes(t.tag));
    case 'resolveIds':return log.some(a=>resolved(a)&&t.ids.includes(a.cardId));
    case 'crossSynergy':return log.some(a=>a.synergy&&a.cross);
    case 'complete':return log.some(a=>a.type==='complete');
    case 'regions':return new Set(log.filter(a=>a.type==='deploy').map(a=>a.region)).size>=t.count;
  }
  return false;
}
function selectTask(s){
  if(s.round<=2)return null;
  const candidates=s.hand.filter(id=>legalSlots(s,id,true).length).map(id=>C[id]);
  const finishing=projects(s).filter(p=>p.slot.progress+1===p.slot.duration).map(p=>C[p.slot.cardId]);
  const immediate=candidates.filter(c=>c.kind==='instant');const resolvable=[...finishing,...immediate];
  const feasible={investigation:finishing.some(c=>c.tags.includes('investigation')),disclosure:immediate.some(c=>tasks.disclosure.ids.includes(c.id)),
    synergy:resolvable.some(c=>c.synergy?.cross&&synergyReady(s,c)),complete:finishing.length>0,publicService:resolvable.some(c=>c.tags.includes('publicInfo'))};
  const pool=taskPool.filter(id=>feasible[id]);return pool.length?pool[Math.floor(random(s)*pool.length)]:null;
}

function storyEvidence(s,story){
  if(story.neutral)return null;
  return s.actionLog.filter(a=>resolved(a)&&story.ids.includes(a.cardId)&&a.social[keys.indexOf(story.metric)]*story.sign>0)
    .sort((a,b)=>b.round-a.round||b.seq-a.seq)[0]||null;
}
function selectStory(s,kind){
  const candidates=stories.filter(st=>st.kind===kind&&st.rounds.includes(s.round)&&!has(s.shownStoryIds,st.id)).map(story=>({story,evidence:storyEvidence(s,story)}))
    .filter(({story,evidence})=>story.neutral||evidence&&(story.sign>0?s.society[story.metric]>B.initialSociety:s.society[story.metric]<B.initialSociety));
  candidates.sort((a,b)=>(b.evidence?.round===s.round?2:b.evidence?1:0)-(a.evidence?.round===s.round?2:a.evidence?1:0)||b.story.priority-a.story.priority||a.story.id.localeCompare(b.story.id));
  const item=candidates[0];if(!item)return null;
  const {story,evidence}=item;s.shownStoryIds.push(story.id);
  const body=evidence&&evidence.round<s.round?story.body.replaceAll('本期',`第 ${evidence.round} 回合`):story.body;
  const entry={id:story.id,round:s.round,kind,title:story.title,body,artwork:story.artwork,related:evidence?{seq:evidence.seq,cardId:evidence.cardId,round:evidence.round}:null};s.storyHistory.push(entry);return entry;
}
function selectStories(s){const kinds=s.round===5?['news','person']:s.round>=3&&s.round<=4?['person']:[];return kinds.map(k=>selectStory(s,k)).filter(Boolean);}

export function settle(s){
  demand(s.phase==='confirm','回合已经结算或未确认');s.phase='settling';
  const queue=[];
  for(const region of regionOrder)for(let i=0;i<s.regions[region].slots.length;i++)advanceProject(s,region,i,queue);
  const advanced=new Set();
  for(const projectId of queue){if(advanced.has(projectId))continue;const target=projects(s).find(p=>p.slot.projectId===projectId);if(target){advanced.add(projectId);advanceProject(s,target.region,target.index,[],true);}}
  const fixed=taskMet(s,s.fixedTask),optional=taskMet(s,s.optionalTask);s.taskStatus={fixed,optional};
  if(s.round>2&&fixed)record(s,'taskReward',{task:s.fixedTask,score:B.fixedReward});
  if(optional)record(s,'taskReward',{task:s.optionalTask,score:B.optionalReward});
  s.opponentScore+=s.forecast.total;record(s,'opponent',{opponentScore:s.forecast.total});
  for(const k of keys)s.society[k]=clamp(s.society[k]+s.roundSocialDelta[k],B.societyMin,B.societyMax);
  s.storyQueue=selectStories(s);s.storyIndex=0;
  s.roundReport={round:s.round,playerGain:s.playerScore-s.roundStartScore,opponentGain:s.forecast.total,playerScore:s.playerScore,opponentScore:s.opponentScore,
    fixed,optional,entries:roundLog(s).filter(a=>a.type!=='roundStart'&&a.type!=='opponent').map(a=>({...a,social:[...a.social],tags:[...a.tags]})),
    projects:projects(s).map(p=>({cardId:p.slot.cardId,progress:p.slot.progress,duration:p.slot.duration,earned:p.slot.earned})),budget:s.budget};
  s.roundHistory.push(s.roundReport);s.phase='result';return s.roundReport;
}
function releaseInstant(s){
  for(const region of regionOrder){const r=s.regions[region];for(let i=0;i<r.slots.length;i++)if(r.slots[i]?.kind==='instant'){s.discardPile.push(r.slots[i].cardId);r.slots[i]=null;}r.slots.length=r.level;}
  s.discounts=[];
}
function afterFeedback(s){
  releaseInstant(s);
  if(s.round===B.rounds){s.discardPile.push(...s.hand.splice(0));s.ending=buildEnding(s);s.phase='ending';}else s.phase='keep';
}
export function advanceResult(s){demand(s.phase==='result','当前不是回合结算');if(s.storyQueue.length)s.phase='story';else afterFeedback(s);}
export function advanceStory(s){demand(s.phase==='story','当前没有社会反馈');s.storyIndex++;if(s.storyIndex>=s.storyQueue.length)afterFeedback(s);}
export function keepCards(s,ids){
  demand(s.phase==='keep','当前不是手牌整理阶段');demand(Array.isArray(ids)&&new Set(ids).size===ids.length&&ids.length<=B.keep&&ids.every(id=>s.hand.includes(id)),`最多保留 ${B.keep} 张当前手牌`);
  s.discardPile.push(...s.hand.filter(id=>!ids.includes(id)));s.hand=s.hand.filter(id=>ids.includes(id));s.round++;prepareRound(s);
}
export function buildEnding(s){
  const report=keys.map(k=>{const v=s.society[k];const tier=v>=B.improve?'high':v<=B.risk?'low':'mid';return {key:k,name:dimensions[k].name,tier,label:{high:'改善明显',mid:'相对稳定或轻度变化',low:'出现明显风险'}[tier],text:dimensions[k][tier],related:s.actionLog.filter(a=>resolved(a)&&a.social[keys.indexOf(k)]!==0).map(a=>({round:a.round,cardId:a.cardId,seq:a.seq})).slice(-4)};});
  const high=report.some(x=>x.tier==='high'),low=report.some(x=>x.tier==='low');const type=high&&low?'mixed':high?'open':low?'damaged':'stable';
  const result=s.playerScore>s.opponentScore?'win':s.playerScore<s.opponentScore?'loss':'draw';const e=endings[type];
  return {result,resultLabel:{win:'战略胜利',draw:'战略平局',loss:'战略失败'}[result],type,typeName:e.name,title:e.title[result],body:e.body[result],report,person:selectStory(s,'person'),unfinished:projects(s).map(p=>({cardId:p.slot.cardId,progress:p.slot.progress,duration:p.slot.duration,earned:p.slot.earned}))};
}

export function cardEffect(id){
  const c=C[id],parts=[];
  if(c.kind==='instant'){if(c.immediate.score)parts.push(`+${c.immediate.score} 积分`);if(c.immediate.draw)parts.push(`抽 ${c.immediate.draw} 张卡`);if(c.immediate.discount)parts.push(`下一张${c.immediate.discount.scope==='project'?'持续项目':'卡'}费用 −${c.immediate.discount.amount}`);if(c.immediate.recoverMedia)parts.push('可回收 1 张基础媒体卡');}
  else {if(c.stages.every(x=>x===c.stages[0]))parts.push(`每回合 +${c.stages[0]} 积分`);else if(c.stages.slice(0,-1).every(x=>x===0))parts.push(`完成 +${c.stages.at(-1)} 积分`);else parts.push(`各阶段 +${c.stages.join(' / +')} 积分`);if(c.completion.draw)parts.push(`完成抽 ${c.completion.draw} 张卡`);if(c.completion.refund)parts.push(`完成返还 ${c.completion.refund} 经费`);if(c.completion.opponentNext)parts.push(`对方下回合合作修正 +${c.completion.opponentNext}`);if(c.completion.accelerate)parts.push('完成时指定项目额外推进 1 次');}
  if(c.synergy)parts.push(`${c.synergy.text}：额外 +${c.synergy.score} 积分`);return parts.join('；');
}
export function assertState(s){
  const physical=[...s.drawPile,...s.hand,...s.discardPile,...s.spentPile,...slots(s).map(p=>p.slot?.cardId).filter(Boolean)];
  demand(physical.length===s.owned.length&&new Set(physical).size===physical.length&&s.owned.every(id=>physical.includes(id)),'牌库生命周期异常');
  demand(Number.isInteger(s.budget)&&s.budget>=0,'经费异常');demand(s.round>=1&&s.round<=B.rounds,'回合异常');
  return true;
}
