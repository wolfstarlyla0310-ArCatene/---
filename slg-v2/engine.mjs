import {deckIds,C,sides,rows,settings as B,tutorial,scenarios} from './config.mjs';
export const other=side=>side==='player'?'opponent':'player';
const uid=(side,id)=>side+':'+id;
export const definition=u=>C[u.split(':')[1]];
export const owner=u=>u.split(':')[0];
const demand=(v,text)=>{if(!v)throw Error(text)};
function random(s,key){s.rng[key]=(Math.imul(s.rng[key],1664525)+1013904223)>>>0;return s.rng[key]/4294967296;}
function shuffle(s,key,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(random(s,key)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export const aiRandom=s=>random(s,'ai');
const newRows=()=>Object.fromEntries(rows.map(r=>[r,[]]));
const scoreArray=s=>sides.map(side=>score(s,side));
export function createGame(seed=crypto.getRandomValues(new Uint32Array(1))[0],training=false){
 const rng=Object.fromEntries(['player','opponent','first','ai','playerRedraw','opponentRedraw'].map((k,i)=>[k,(Math.imul(seed^0x9e3779b9,2*i+1)+i*0x85ebca6b)>>>0]));
 const s={version:42,deckRevision:1,refillRevision:1,seed,rng,training,phase:training?'brief':'redraw',round:1,first:'player',active:'player',sides:{},events:{},history:[],log:[],social:[50,50,50,50],stories:[],action:0,redrawn:false};
 for(const side of sides){const ids=training?[...tutorial[side],...tutorial.top[side],...deckIds.filter(id=>!tutorial[side].includes(id)&&!tutorial.top[side].includes(id))]:shuffle(s,side,[...deckIds]);s.sides[side]={hand:ids.slice(0,B.initialHand).map(id=>uid(side,id)),deck:ids.slice(B.initialHand).map(id=>uid(side,id)),discard:[],rows:newRows(),passed:false,points:0,roundHand:B.initialHand,played:0};}
 s.first=s.active=training?'player':random(s,'first')<.5?'player':'opponent';assertState(s);return s;
}
export function redraw(s,selected=[]){
 demand(s.phase==='redraw'&&!s.redrawn,'换牌已结束');
 const p=s.sides.player;
 demand(selected.length<=B.redraw&&new Set(selected).size===selected.length&&selected.every(u=>p.hand.includes(u)),'最多选择'+B.redraw+'张手牌');
 demand(p.deck.length>=selected.length,'剩余牌库不足，不能替换这些卡牌');
 for(const side of sides){
  const f=s.sides[side];
  const chosen=side==='player'?selected:f.hand.filter(u=>definition(u).skill==='event').slice(0,Math.min(B.redraw,f.deck.length));
  const drawn=f.deck.splice(0,chosen.length);
  if(chosen.length){
   f.hand=f.hand.filter(u=>!chosen.includes(u));
   f.hand.push(...drawn);
   f.deck=shuffle(s,side+'Redraw',[...f.deck,...chosen]);
  }
  if(side==='player')s.redrawReceipt={replaced:[...chosen],drawn,total:f.hand.length};
 }
 s.redrawn=true;s.phase=selected.length?'redrawResult':'brief';assertState(s);
}
export function finishRedraw(s){
 demand(s.phase==='redrawResult'&&s.redrawn&&s.redrawReceipt,'当前没有待确认的换牌结果');
 s.phase='brief';assertState(s);
}
export function breakdown(s,side,row,unit){const c=definition(unit.uid),line=s.sides[side].rows[row];return {base:c.base,synergy:c.skill==='synergy'?Math.min(B.synergyCap,Math.max(0,line.filter(x=>definition(x.uid).skill==='synergy').length-1)):0,coordination:c.skill!=='coordination'&&row==='government'&&line.some(x=>definition(x.uid).skill==='coordination')?B.coordination:0,condition:c.skill==='accountability'&&definition(s.events.government||'x:')?.id==='E01'?B.accountability:0,buff:unit.buff||0,penalty:s.events[row]?-B.eventPenalty:0};}
export function points(s,side,row,unit){return Math.max(0,Object.values(breakdown(s,side,row,unit)).reduce((a,b)=>a+b,0));}
export function rowScore(s,side,row){return s.sides[side].rows[row].reduce((a,u)=>a+points(s,side,row,u),0);}
export function score(s,side){return rows.reduce((a,row)=>a+rowScore(s,side,row),0);}
export function destinations(s,side,u){const c=definition(u);if(!c||!s.sides[side].hand.includes(u))return [];if(c.skill==='clarify')return [{side,row:'common'}];if(c.skill==='event')return s.events[c.row]?[]:[{side,row:c.row},{side:other(side),row:c.row}];return (c.skill==='multi'?['media','platform']:[c.row]).map(row=>({side:c.skill==='exchange'?other(side):side,row}));}
export function targets(s,side,u){const c=definition(u),p=s.sides[side];if(c.skill==='recover')return p.discard.filter(x=>['M01','M02','M03'].includes(definition(x).id));if(c.skill==='recommend')return p.rows.platform.map(x=>x.uid);if(c.skill==='filter'&&p.deck.length)return [...p.hand.filter(x=>x!==u),'drawn'];return [];}
export function legalActions(s,side){const p=s.sides[side];return p.hand.flatMap(uid=>destinations(s,side,uid).filter(d=>definition(uid).skill!=='event'||d.side===side).flatMap(d=>{const list=targets(s,side,uid);return (list.length?list:[null]).map(target=>({uid,...d,target}));}));}
export function start(s){demand(s.phase==='brief','当前不是议题简报');s.phase='action';for(const side of sides){s.sides[side].roundHand=s.sides[side].hand.length;s.sides[side].played=0;}autoPass(s);}
function move(s,side,zone,u,dest,row){const source=s.sides[side][zone],i=source.indexOf(u);demand(i>=0,'卡牌不在指定区域');source.splice(i,1);s.sides[dest].rows[row].push({uid:u,buff:0});}
function draw(s,side,n){const p=s.sides[side],out=p.deck.splice(0,n);p.hand.push(...out);return out;}
function ready(s,side){return s.phase==='action'&&s.active===side&&!s.sides[side].passed;}
export function execute(s,side,a){demand(ready(s,side),'当前不是本方行动');const p=s.sides[side],c=definition(a.uid);demand(destinations(s,side,a.uid).some(d=>d.side===a.side&&d.row===a.row),'卡牌不能部署至该战线');const ts=targets(s,side,a.uid);demand(ts.length?ts.includes(a.target):a.target==null,'请选择合法技能目标');const before=scoreArray(s),affected=[],drawn=[],cleared=[];let discarded=null;
 if(c.skill==='clarify'){p.hand.splice(p.hand.indexOf(a.uid),1);p.discard.push(a.uid);for(const event of Object.values(s.events)){s.sides[owner(event)].discard.push(event);cleared.push(event);}s.events={};}
 else if(c.skill==='event'){p.hand.splice(p.hand.indexOf(a.uid),1);s.events[c.row]=a.uid;}else{
  move(s,side,'hand',a.uid,a.side,a.row);
  if(c.skill==='exchange')drawn.push(...draw(s,side,B.exchangeDraw));
  if(c.skill==='summon'){const extra=uid(side,'M02');if(p.deck.includes(extra)){move(s,side,'deck',extra,side,'media');affected.push(extra);}}
  if(c.skill==='recover'&&a.target){move(s,side,'discard',a.target,side,'media');affected.push(a.target);}
  if(c.skill==='recommend'&&a.target){p.rows.platform.find(x=>x.uid===a.target).buff+=B.recommend;affected.push(a.target);}
  if(c.skill==='filter'&&p.deck.length){drawn.push(...draw(s,side,1));discarded=a.target==='drawn'?drawn[0]:a.target;p.hand.splice(p.hand.indexOf(discarded),1);p.discard.push(discarded);}
 }
 if(side==='player')s.social=s.social.map((n,i)=>Math.max(0,Math.min(100,n+c.social[i])));
 p.played++;s.log.push({seq:++s.action,round:s.round,actor:side,uid:a.uid,op:'play',placedSide:a.side,row:a.row,skill:c.skill,affected,cleared,drawn:drawn.length,drawnCards:drawn,discarded,before,after:scoreArray(s),social:side==='player'?c.social:[0,0,0,0]});
 advance(s,side);assertState(s);
}
function advance(s,side){s.active=s.sides[other(side)].passed?side:other(side);autoPass(s);}
function settle(s){const scores=scoreArray(s),win=scores[0]===scores[1]?'draw':scores[0]>scores[1]?'player':'opponent';const pts=win==='draw'?[1,1]:win==='player'?[2,0]:[0,2];sides.forEach((side,i)=>s.sides[side].points+=pts[i]);s.history.push({round:s.round,scores,points:pts,win,first:s.first,hands:sides.map(side=>s.sides[side].hand.length),events:{...s.events},outcome:scenarios[s.round-1].outcomes[win==='player'?0:win==='opponent'?1:2]});s.phase='roundResult';}
function stop(s,side,forced){s.sides[side].passed=true;s.log.push({seq:++s.action,round:s.round,actor:side,op:'pass',forced,before:scoreArray(s),after:scoreArray(s)});if(s.sides[other(side)].passed)settle(s);else s.active=other(side);}
export function pass(s,side){demand(ready(s,side),'当前不能停牌');stop(s,side,false);autoPass(s);assertState(s);}
function autoPass(s){while(s.phase==='action'&&!legalActions(s,s.active).length)stop(s,s.active,true);}
function refillRound(s,report){
 demand(!report.refill,'本场补牌已完成');
 report.refill=sides.map(side=>{const p=s.sides[side],inherited=p.hand.length,drawn=draw(s,side,B.roundRefill);return {side,inherited,drawn,total:p.hand.length,deckRemaining:p.deck.length};});
 s.phase='refill';
}
export function clearRound(s){
 demand(s.phase==='story','当前不能进入下一局');
 const report=s.history.at(-1),continuing=s.training||s.round<B.rounds;
 for(const side of sides)for(const row of rows){for(const u of s.sides[side].rows[row])s.sides[owner(u.uid)].discard.push(u.uid);s.sides[side].rows[row]=[];}
 for(const u of Object.values(s.events))s.sides[owner(u)].discard.push(u);
 s.events={};
 if(!continuing)s.phase='ending';
 else{
  if(!s.training){s.round++;s.first=s.active=report.win==='draw'?report.first:report.win;sides.forEach(side=>s.sides[side].passed=false);}
  refillRound(s,report);
 }
 assertState(s);
}
export function finishRefill(s){
 demand(s.phase==='refill'&&s.history.at(-1)?.refill,'当前没有待确认的补牌');
 s.phase=s.training?'ending':'brief';assertState(s);
}
export function upgradeResourceState(s){
 if(s.refillRevision===1)return s;
 if(!s.training&&s.phase==='brief'&&s.round>1&&!s.history.at(-1)?.refill)refillRound(s,s.history.at(-1));
 s.refillRevision=1;assertState(s);return s;
}
export function upgradeDeckState(s){
 if(s.deckRevision===1)return s;
 for(const side of sides){const p=s.sides[side];for(const id of ['C01','C01:2']){const index=Math.floor(random(s,side)*(p.deck.length+1));p.deck.splice(index,0,uid(side,id));}}
 if(s.training)s.legacyTutorial=true;
 s.deckRevision=1;assertState(s);return s;
}
export function assertState(s){const all=[];for(const side of sides){const p=s.sides[side];all.push(...p.hand,...p.deck,...p.discard,...rows.flatMap(row=>p.rows[row].map(u=>u.uid)));}all.push(...Object.values(s.events));const expected=sides.flatMap(side=>deckIds.map(id=>uid(side,id)));demand(all.length===expected.length&&new Set(all).size===expected.length&&expected.every(u=>all.includes(u)),'卡牌生命周期不守恒');for(const side of sides){const p=s.sides[side];demand([...p.hand,...p.deck,...p.discard].every(u=>owner(u)===side),'卡牌归属不一致');}return true;}
