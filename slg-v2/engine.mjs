import {deckFor,C,sides,rows,settings as B,tutorial} from './config.mjs';
export const other=side=>side==='player'?'opponent':'player';
const uid=(side,id)=>side+':'+id;
export const definition=u=>C[u?.split(':')[1]];
export const owner=u=>u.split(':')[0];
const demand=(v,text)=>{if(!v)throw Error(text)};
function random(s,key){s.rng[key]=(Math.imul(s.rng[key],1664525)+1013904223)>>>0;return s.rng[key]/4294967296;}
function shuffle(s,key,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(random(s,key)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export const aiRandom=s=>random(s,'ai');
const newRows=()=>Object.fromEntries(rows.map(r=>[r,[]]));
const scoreArray=s=>sides.map(side=>score(s,side));
function guaranteed(s,side,pack,n,min){const pool=shuffle(s,side,pack.slice()),out=[];for(const row of rows)for(let i=0;i<min;i++){const j=pool.findIndex(u=>definition(u).row===row);demand(j>=0,'阶段牌包不足');out.push(...pool.splice(j,1));}out.push(...pool.splice(0,n-out.length));return [shuffle(s,side,out),pool];}
export function createGame(seed=crypto.getRandomValues(new Uint32Array(1))[0],training=false,faction='R'){
 const rng=Object.fromEntries(['player','opponent','first','ai','playerRedraw','opponentRedraw'].map((k,i)=>[k,(Math.imul(seed^0x9e3779b9,2*i+1)+i*0x85ebca6b)>>>0]));
 const s={version:50,seed,rng,training,faction,phase:'brief',round:1,first:'player',active:'player',sides:{},events:{},history:[],log:[],stories:[],action:0,redrawn:training,reused:[]};
 for(const side of sides){const f=side==='player'?faction:faction==='R'?'D':'R',all=deckFor(f),packs=[1,2,3].map(p=>all.filter(c=>c.phase===p).map(c=>uid(side,c.id)));let [hand,deck]=guaranteed(s,side,packs[0],12,2);if(training){const required=(side==='player'?tutorial.playerActions:tutorial.opponentActions).filter(x=>x!=='pass').map(id=>uid(side,id));hand=[...required,...packs[0].filter(x=>!required.includes(x))].slice(0,12);deck=packs[0].filter(x=>!hand.includes(x));}s.sides[side]={faction:f,hand,deck,future:{2:packs[1],3:packs[2]},discard:[],rows:newRows(),passed:false,points:0,roundHand:12,played:0};}
 s.first=s.active=training?'player':random(s,'first')<.5?'player':'opponent';s.initialFirst=s.first;assertState(s);return s;
}
export function redraw(s,selected=[]){
 demand(s.phase==='redraw'&&!s.redrawn,'换牌已结束');const p=s.sides.player;
 demand(selected.length<=B.redraw&&new Set(selected).size===selected.length&&selected.every(u=>p.hand.includes(u)),'最多选择2张手牌');
 for(const side of sides){const f=s.sides[side];const chosen=side==='player'?selected:[];const drawn=f.deck.splice(0,chosen.length);f.hand=f.hand.filter(u=>!chosen.includes(u));f.hand.push(...drawn);f.deck=shuffle(s,side+'Redraw',[...f.deck,...chosen]);if(side==='player')s.redrawReceipt={replaced:[...chosen],drawn,total:f.hand.length};}
 s.redrawn=true;s.phase=selected.length?'redrawResult':'action';if(s.phase==='action')autoPass(s);assertState(s);
}
export function finishRedraw(s){demand(s.phase==='redrawResult','当前没有待确认的换牌结果');s.phase='action';autoPass(s);}
export const matches=(a,b)=>a.topicTags.includes('通用')||b.topicTags.includes('通用')||a.topicTags.some(t=>b.topicTags.includes(t));
export function breakdown(s,side,row,unit){const c=definition(unit.uid),p=s.sides[side];return {base:c.base,synergy:c.skill==='material'&&p.rows.government.some(x=>matches(c,definition(x.uid)))||c.skill==='report'&&p.rows.media.some(x=>matches(c,definition(x.uid)))?1:0,penalty:s.events.platform&&row==='platform'?-B.eventPenalty:0};}
export function points(s,side,row,unit){return Math.max(0,Object.values(breakdown(s,side,row,unit)).reduce((a,b)=>a+b,0));}
export function rowScore(s,side,row){return s.sides[side].rows[row].reduce((a,u)=>a+points(s,side,row,u),0);}
export function score(s,side){return rows.reduce((a,row)=>a+rowScore(s,side,row),0);}
export function destinations(s,side,u){const c=definition(u);if(!c||!s.sides[side].hand.includes(u))return [];if(c.skill==='event'&&s.events.platform)return [];if(c.skill==='recover'&&!targets(s,side,u).length)return [];return [{side:c.skill==='exchange'?other(side):side,row:c.row}];}
export function targets(s,side,u){const c=definition(u),p=s.sides[side];return c?.skill==='recover'?p.discard.filter(x=>definition(x).row==='government'&&definition(x).skill==='normal'&&!s.reused.includes(x)):[];}
export function legalActions(s,side){return s.sides[side].hand.flatMap(uid=>destinations(s,side,uid).flatMap(d=>{const list=targets(s,side,uid);return (list.length?list:[null]).map(target=>({uid,...d,target}));}));}
export function start(s){demand(s.phase==='brief','当前不是议题简报');if(s.round===1&&!s.redrawn){s.phase='redraw';return}if(s.round>1&&!s.history.at(-1).refill){refillRound(s,s.history.at(-1));return}s.phase='action';for(const side of sides){s.sides[side].roundHand=s.sides[side].hand.length;s.sides[side].played=0;}autoPass(s);}
function move(s,side,zone,u,dest,row){const source=s.sides[side][zone],i=source.indexOf(u);demand(i>=0,'卡牌不在指定区域');source.splice(i,1);s.sides[dest].rows[row].push({uid:u});}
function draw(s,side,n){const p=s.sides[side],out=p.deck.splice(0,n);p.hand.push(...out);return out;}
function ready(s,side){return s.phase==='action'&&s.active===side&&!s.sides[side].passed;}
export function execute(s,side,a){demand(ready(s,side),'当前不是本方行动');const p=s.sides[side],c=definition(a.uid);demand(destinations(s,side,a.uid).some(d=>d.side===a.side&&d.row===a.row),'卡牌不能部署至该战线');const ts=targets(s,side,a.uid);demand(ts.length?ts.includes(a.target):a.target==null,'请选择合法技能目标');const before=scoreArray(s),affected=[],drawn=[],cleared=[];
 if(c.row==='common'){p.hand.splice(p.hand.indexOf(a.uid),1);
 if(c.skill==='event')s.events.platform=a.uid;
 else {p.discard.push(a.uid);if(c.skill==='clarify'){for(const event of Object.values(s.events)){s.sides[owner(event)].discard.push(event);cleared.push(event);}s.events={};}
 if(c.skill==='recover'){move(s,side,'discard',a.target,side,'government');s.reused.push(a.target);affected.push(a.target);}}}
 else{move(s,side,'hand',a.uid,a.side,a.row);if(c.skill==='exchange')drawn.push(...draw(s,side,B.exchangeDraw));}
 p.played++;s.log.push({seq:++s.action,round:s.round,actor:side,uid:a.uid,op:'play',placedSide:a.side,row:a.row,skill:c.skill,affected,cleared,drawn:drawn.length,drawnCards:drawn,before,after:scoreArray(s)});advance(s,side);assertState(s);
}
function advance(s,side){s.active=s.sides[other(side)].passed?side:other(side);autoPass(s);}
function settle(s){const scores=scoreArray(s),win=scores[0]===scores[1]?'draw':scores[0]>scores[1]?'player':'opponent',pts=win==='draw'?[1,1]:win==='player'?[2,0]:[0,2];sides.forEach((side,i)=>s.sides[side].points+=pts[i]);const board=Object.fromEntries(sides.map(side=>[side,Object.fromEntries(rows.map(row=>[row,s.sides[side].rows[row].map(u=>({uid:u.uid,points:points(s,side,row,u)}))]))]));const top=side=>{const ms=board[side].media;return ms.filter(u=>u.points===Math.max(...ms.map(x=>x.points))).map(x=>x.uid)};const candidates=top('player'),o=top('opponent');s.history.push({round:s.round,scores,points:pts,win,first:s.first,hands:sides.map(side=>s.sides[side].hand.length),events:{...s.events},board,candidates,main:candidates.length===1?candidates[0]:null,opponentMain:o.length?o[Math.floor(aiRandom(s)*o.length)]:null});s.phase='roundResult';}
function stop(s,side,forced){s.sides[side].passed=true;s.log.push({seq:++s.action,round:s.round,actor:side,op:'pass',forced,before:scoreArray(s),after:scoreArray(s)});if(s.sides[other(side)].passed)settle(s);else s.active=other(side);}
export function pass(s,side){demand(ready(s,side),'当前不能停牌');stop(s,side,false);autoPass(s);assertState(s);}
function autoPass(s){while(s.phase==='action'&&!legalActions(s,s.active).length)stop(s,s.active,true);}
function refillRound(s,report){demand(!report.refill,'本场补牌已完成');report.refill=sides.map(side=>{const p=s.sides[side],inherited=p.hand.length,[drawn,rest]=guaranteed(s,side,p.future[s.round],4,1);if(s.training&&s.round===2&&side==="player"){const u=uid(side,"C206");if(!drawn.includes(u)){const i=drawn.findIndex(x=>drawn.filter(y=>definition(y).row===definition(x).row).length>1);if(i>=0){rest.splice(rest.indexOf(u),1,drawn[i]);drawn[i]=u;}}}delete p.future[s.round];if(s.training)p.hand.unshift(...drawn);else p.hand.push(...drawn);p.deck=shuffle(s,side,[...p.deck,...rest]);return {side,inherited,drawn,total:p.hand.length,deckRemaining:p.deck.length};});s.phase='refill';assertState(s);}
export function clearRound(s){demand(s.phase==='story','当前不能进入下一局');for(const side of sides)for(const row of rows){for(const u of s.sides[side].rows[row])s.sides[owner(u.uid)].discard.push(u.uid);s.sides[side].rows[row]=[];}for(const u of Object.values(s.events))s.sides[owner(u)].discard.push(u);s.events={};if(s.round===3)s.phase='ending';else{s.round++;s.first=s.active=s.round===2?other(s.initialFirst):s.sides.player.points===s.sides.opponent.points?s.initialFirst:s.sides.player.points<s.sides.opponent.points?'player':'opponent';sides.forEach(side=>s.sides[side].passed=false);s.phase='brief';}assertState(s);}
export function finishRefill(s){demand(s.phase==='refill','当前没有待确认的补牌');s.phase='action';for(const side of sides){s.sides[side].roundHand=s.sides[side].hand.length;s.sides[side].played=0;}autoPass(s);assertState(s);}
export function assertState(s){const all=[];for(const side of sides){const p=s.sides[side];all.push(...p.hand,...p.deck,...Object.values(p.future).flat(),...p.discard,...rows.flatMap(row=>p.rows[row].map(u=>u.uid)));}all.push(...Object.values(s.events));const expected=sides.flatMap(side=>deckFor(s.sides[side].faction).map(c=>uid(side,c.id)));demand(all.length===expected.length&&new Set(all).size===expected.length&&expected.every(u=>all.includes(u)),'卡牌生命周期不守恒');return true;}
