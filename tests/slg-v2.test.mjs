import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../slg-v2/engine.mjs';
import {cards,C,tutorial,deckIds,settings as B} from '../slg-v2/config.mjs';
import {abilityIcons,abilitiesFor,abilityArt,abilityDetails} from '../slg-v2/ability-icons.mjs';
import {aiStep,chooseAI,evaluate} from '../slg-v2/ai.mjs';
import {roundStories,report} from '../slg-v2/narrative.mjs';
const P='player',O='opponent';
function game(){const s=E.createGame(1,true);E.start(s);return s}
function grant(s,side,id,zone='hand'){const p=s.sides[side],u=side+':'+id;for(const z of ['hand','deck','discard']){const i=p[z].indexOf(u);if(i>=0)p[z].splice(i,1)}p[zone].push(u);return u}
function play(s,side,id,target=null,row=null){grant(s,side,id);s.active=side;const action=E.legalActions(s,side).find(a=>E.definition(a.uid).id===id&&(row===null||a.row===row)&&(target===null||a.target===target));assert(action,id);E.execute(s,side,action);return action}
test('QA01/20 initial 26 unique, redraw 0–2, reproducible order and state',()=>{const a=E.createGame(42),b=E.createGame(42);assert.deepEqual(a,b);for(const side of [P,O]){const all=[...a.sides[side].hand,...a.sides[side].deck];assert.equal(new Set(all).size,26);assert.equal(all.filter(u=>E.definition(u).id==='C01').length,2)}assert.equal(deckIds.length,26);assert.notDeepEqual(a.sides.player.hand.map(E.definition),a.sides.opponent.hand.map(E.definition));const chosen=a.sides.player.hand.slice(0,2);E.redraw(a,chosen);assert.equal(a.sides.player.hand.length,12);assert(chosen.every(u=>!a.sides.player.hand.includes(u)));assert(E.assertState(JSON.parse(JSON.stringify(a))));assert.throws(()=>E.redraw(a,[]));assert.notDeepEqual(E.createGame(43).sides.player.hand,E.createGame(42).sides.player.hand)});
test('QA02/03/04 legal six rows, synergy 4 10 17, administration',()=>{const s=game();play(s,P,'G02');assert.equal(E.score(s,P),4);play(s,P,'G03');assert.equal(E.score(s,P),10);play(s,P,'G04');assert.equal(E.score(s,P),17);play(s,P,'G05');assert.equal(E.score(s,P),22);assert.equal(E.score(s,P),22);const u=grant(s,P,'P06');assert.deepEqual(E.destinations(s,P,u),[{side:P,row:'media'},{side:P,row:'platform'}]);const g=grant(s,P,'G01');assert.deepEqual(E.destinations(s,P,g),[{side:P,row:'government'}]);});
test('QA05/06 events affect both sides, not stack, accountability 6/5/3',()=>{for(const [id,value] of [[null,6],['E01',5],['E02',3]]){const s=game();play(s,P,'G06');if(id)play(s,O,id);assert.equal(E.score(s,P),value);if(id){const next=grant(s,P,id==='E01'?'E02':'E01');assert.equal(E.destinations(s,P,next).length,0);play(s,P,'G04');assert.equal(E.points(s,P,'government',s.sides.player.rows.government.at(-1)),0)}}});
test('QA07/12 information exchange and ownership, partial draw',()=>{for(const count of [0,1,2]){const s=game(),p=s.sides.player;while(p.deck.length>count)p.discard.push(p.deck.pop());let before=p.hand.length;const expected=p.deck.slice(0,count);play(s,P,'P01');assert.deepEqual(s.log.findLast(x=>x.uid===P+':P01').drawnCards,expected);assert(expected.every(u=>p.hand.includes(u)));assert.equal(E.score(s,O),2);assert.equal(p.hand.length,before-1+count);assert.equal(E.owner(s.sides.opponent.rows.platform[0].uid),P);E.assertState(s)}});
test('QA08/09 summons only deck, legal historical recovery',()=>{const s=game();grant(s,P,'M02','deck');play(s,P,'M04');assert.equal(s.sides.player.rows.media.length,2);grant(s,P,'M03','discard');play(s,P,'M05',P+':M03');assert.equal(s.sides.player.rows.media.length,4);assert(!s.sides.player.discard.includes(P+':M03'));});
test('QA10/11 filter draw discard atomically and recommendation foreign target',()=>{const s=game();const u=grant(s,P,'P03'),top=s.sides.player.deck[0],before=s.sides.player.hand.length;play(s,P,'P03','drawn');assert.equal(s.sides.player.hand.length,before-1);assert(s.sides.player.discard.includes(top));play(s,O,'P01');play(s,P,'P04',O+':P01');assert.equal(s.sides.player.rows.platform.find(x=>x.uid===O+':P01').buff,3);});
test('QA13/14/15/16/18/19 fixed tutorial actual scores and hands, event and AI social unchanged',()=>{const s=game();for(const id of tutorial.playerActions.slice(0,-1)){play(s,P,id);aiStep(s)}E.pass(s,P);aiStep(s);aiStep(s);assert.deepEqual(s.log.filter(l=>l.op==='play').map(l=>l.after),[[4,0],[4,5],[10,5],[10,10],[4,7],[4,8],[9,8],[11,8],[11,10],[9,8],[18,16],[18,22],[18,26]]);assert.deepEqual(s.history[0].hands,[8,7]);assert.deepEqual(s.social,[57,50,54,49]);assert.throws(()=>E.pass(s,P));s.stories.push(...roundStories(s));assert.equal(s.stories[0].id,'POL02');s.phase='story';E.clearRound(s);assert.equal(s.phase,'refill');assert.deepEqual(s.history[0].refill.map(r=>[r.inherited,r.drawn.length,r.total]),[[8,3,11],[7,3,10]]);E.finishRefill(s);assert.equal(s.phase,'ending');E.assertState(s);});
test('QA15/17 100 formal matches, all three rounds, 12 report combinations',()=>{for(let seed=1;seed<=100;seed++){const s=E.createGame(seed);E.redraw(s,[]);for(let i=0;i<150&&s.phase!=='ending';i++){if(s.phase==='brief')E.start(s);else if(s.phase==='action')aiStep(s,s.active);else if(s.phase==='roundResult'){s.stories.push(...roundStories(s));s.phase='story'}else if(s.phase==='refill')E.finishRefill(s);else E.clearRound(s)}assert.equal(s.phase,'ending');assert.equal(s.history.length,3);assert.equal(s.sides.player.points+s.sides.opponent.points,6);E.assertState(s)}const titles=new Set();for(const points of [0,3,6])for(const social of [[60,50,50,50],[40,50,50,50],[60,40,50,50],[50,50,50,50]]){const s=E.createGame(1);s.sides.player.points=points;s.sides.opponent.points=6-points;s.social=social;const r=report(s);titles.add(r.title);assert(r.body&&r.strategy&&r.epilogue&&r.dimensions.length===4)}assert.equal(titles.size,12)});
test('QA22 invalid and duplicate action do not change state',()=>{const s=game(),u=P+':G02',before=JSON.stringify(s);assert.throws(()=>E.execute(s,P,{uid:u,side:O,row:'government',target:null}));assert.equal(JSON.stringify(s),before);play(s,P,'G02');const after=JSON.stringify(s);assert.throws(()=>E.execute(s,P,{uid:u,side:P,row:'government',target:null}));assert.equal(JSON.stringify(s),after);});
test('QA12 AI decision invariant to unseen human hand/deck and own deck order',()=>{const s=E.createGame(44);E.redraw(s,[]);E.start(s);const t=structuredClone(s);t.sides.player.hand.reverse();t.sides.player.deck.reverse();t.sides.opponent.deck.reverse();assert.deepEqual(chooseAI(s,O),chooseAI(t,O))});
test('QA14 exact retained hand, fixed three-card refill, no ordinary draw',()=>{const s=E.createGame(11);E.redraw(s,[]);E.start(s);const hand=s.sides.player.hand.slice(),deck=s.sides.player.deck.slice();E.pass(s,s.active);if(s.phase==='action')E.pass(s,s.active);assert.equal(s.phase,'roundResult');s.phase='story';E.clearRound(s);assert.equal(s.round,2);assert.deepEqual(s.sides.player.hand,[...hand,...deck.slice(0,3)]);assert.deepEqual(s.sides.player.deck,deck.slice(3));assert.equal(s.phase,'refill');E.finishRefill(s);assert.equal(s.phase,'brief');assert.throws(()=>E.finishRefill(s));assert.equal(E.score(s,P),0);assert.equal(E.score(s,O),0)});
test('QA08/09/10/11 absent special targets, empty deck and no duplicated card',()=>{const s=game();grant(s,P,'M02','hand');play(s,P,'M04');assert.equal(s.sides.player.rows.media.length,1);play(s,P,'M05');assert.equal(s.sides.player.rows.media.length,2);play(s,P,'P04');assert.equal(E.score(s,P),5);const p=s.sides.player;p.discard.push(...p.deck.splice(0));grant(s,P,'P03');const hand=p.hand.length;play(s,P,'P03');assert.equal(p.hand.length,hand-1);E.assertState(s)});
test('Resource maximum: all special deck consumption plus two three-card refills fits 26 unique cards',()=>{
 const s=E.createGame(123);
 for(const side of [P,O]){
  const p=s.sides[side],needed=['P01','P02','P03','M04'].map(id=>side+':'+id),summon=side+':M02';
  for(const u of needed){if(p.deck.includes(u)){const swap=p.hand.find(x=>!needed.includes(x)&&x!==summon);p.hand[p.hand.indexOf(swap)]=u;p.deck[p.deck.indexOf(u)]=swap;}}
  if(p.hand.includes(summon)){const swap=p.deck.find(x=>!needed.includes(x));p.deck[p.deck.indexOf(swap)]=summon;p.hand[p.hand.indexOf(summon)]=swap;}
  p.deck=p.deck.filter(x=>x!==summon);p.deck.push(summon);
 }
 // Bypass opening replacements only to exercise this exact legal worst-case deck layout.
 s.phase='brief';s.redrawn=true;E.start(s);
 for(const id of ['P01','P02','P03','M04'])for(let i=0;i<2;i++){const side=s.active,a=E.legalActions(s,side).find(a=>E.definition(a.uid).id===id&&(id!=='P03'||a.target==='drawn'));assert(a);E.execute(s,side,a);}
 assert.equal(s.sides.player.deck.length,8);assert.equal(s.sides.opponent.deck.length,8);
 for(let round=1;round<=2;round++){
  E.pass(s,s.active);if(s.phase==='action')E.pass(s,s.active);
  assert.equal(s.phase,'roundResult');const before=sidesHand(s);
  s.phase='story';E.clearRound(s);const snapshot=JSON.stringify(s);
  for(const [i,side] of [P,O].entries()){const r=s.history.at(-1).refill[i];assert.equal(r.drawn.length,3);assert.deepEqual(s.sides[side].hand,[...before[i],...r.drawn]);}
  assert.equal(s.sides.player.deck.length,8-round*3);assert.equal(s.sides.opponent.deck.length,8-round*3);
  assert.throws(()=>E.clearRound(s));assert.equal(JSON.stringify(s),snapshot);
  const restored=JSON.parse(snapshot);E.finishRefill(restored);E.assertState(restored);assert.throws(()=>E.finishRefill(restored));
  E.finishRefill(s);E.start(s);
 }
 E.assertState(s);
});
function sidesHand(s){return [P,O].map(side=>s.sides[side].hand.slice())}
test('Previous V4.2 save at a second-round briefing migrates once, without replaying draws',()=>{
 const s=E.createGame(9);delete s.refillRevision;s.phase='brief';s.round=2;s.history=[{round:1,hands:[12,12]}];
 const p=s.sides.player,deck=p.deck.slice(),hand=p.hand.slice();E.upgradeResourceState(s);
 assert.equal(s.phase,'refill');assert.deepEqual(p.hand,[...hand,...deck.slice(0,3)]);const first=JSON.stringify(s);E.upgradeResourceState(s);assert.equal(JSON.stringify(s),first);E.finishRefill(s);assert.equal(s.phase,'brief');E.assertState(s);
});
test('Clarification removes one event, restores score, consumes exactly one action and goes to original discard',()=>{
 const s=game();play(s,P,'G06');play(s,O,'E01');assert.equal(E.score(s,P),5);
 const before=s.action;const hand=s.sides.player.hand.length;play(s,P,'C01');
 assert.equal(s.action,before+1);assert.equal(s.sides.player.hand.length,hand-1);
 assert.equal(E.score(s,P),6);assert.deepEqual(s.events,{});assert(s.sides.opponent.discard.includes(O+':E01'));assert(s.sides.player.discard.includes(P+':C01'));assert.equal(s.sides.player.rows.government.length,1);
 assert.deepEqual(s.log.at(-1).cleared,[O+':E01']);assert.equal(s.active,O);
 play(s,O,'E02');assert.equal(E.score(s,P),3);assert(s.events.government===O+':E02');E.assertState(s);
});
test('Clarification clears all three events and preserves synergy, coordination, recommendation and completed draws',()=>{
 const s=game();
 play(s,P,'G02');play(s,P,'G03');play(s,P,'G05');play(s,P,'G06');play(s,O,'P05');play(s,O,'P04',O+':P05');
 play(s,P,'P01');play(s,P,'M04');
 play(s,P,'E01');play(s,O,'E03');play(s,P,'E05');
 const playerDeck=s.sides.player.deck.slice(),opponentDeck=s.sides.opponent.deck.slice(),playerBefore=E.score(s,P),opponentBefore=E.score(s,O);
 const rowsBefore=structuredClone([s.sides.player.rows,s.sides.opponent.rows]);const handBefore=s.sides.player.hand.length;
 play(s,P,'C01');
 assert.deepEqual(s.events,{});assert.deepEqual([s.sides.player.rows,s.sides.opponent.rows],rowsBefore);
 assert.deepEqual(s.sides.player.deck,playerDeck);assert.deepEqual(s.sides.opponent.deck,opponentDeck);
 assert.equal(s.sides.player.hand.length,handBefore-1);
 assert(s.sides.player.discard.includes(P+':E01'));assert(s.sides.player.discard.includes(P+':E05'));assert(s.sides.opponent.discard.includes(O+':E03'));
 assert.deepEqual(s.log.at(-1).cleared.sort(),[P+':E01',O+':E03',P+':E05'].sort());
 const g=s.sides.player.rows.government.find(x=>E.definition(x.uid).id==='G02');assert.deepEqual(E.breakdown(s,P,'government',g),{base:4,synergy:1,coordination:1,condition:0,buff:0,penalty:0});
 const buff=s.sides.opponent.rows.platform.find(x=>x.uid===O+':P05');assert.equal(E.breakdown(s,O,'platform',buff).buff,3);
 assert(E.score(s,P)>playerBefore);assert(E.score(s,O)>opponentBefore);E.assertState(s);
});
test('Clarification without events is legal and gives zero support, including both separate copies',()=>{
 const s=game();const a=grant(s,P,'C01'),b=grant(s,P,'C01:2');assert.notEqual(a,b);s.active=P;
 const before=E.score(s,P);E.execute(s,P,{uid:a,side:P,row:'common',target:null});assert.equal(E.score(s,P),before);assert.deepEqual(s.log.at(-1).cleared,[]);
 s.active=P;E.execute(s,P,{uid:b,side:P,row:'common',target:null});assert.equal(E.score(s,P),before);assert(s.sides.player.discard.includes(a)&&s.sides.player.discard.includes(b));E.assertState(s);
});
test('AI values real score difference and avoids clarification with no benefit',()=>{
 const s=game();play(s,O,'M01');play(s,O,'M03');play(s,O,'M06');play(s,P,'E03');
 grant(s,O,'C01');s.active=O;const a=E.legalActions(s,O).find(x=>x.uid===O+':C01');assert.equal(evaluate(s,O,a).delta,9);
 assert.equal(chooseAI(s,O).uid,O+':C01');s.training=false;aiStep(s,O);assert.deepEqual(s.events,{});
 grant(s,O,'C01:2');s.active=O;const b=E.legalActions(s,O).find(x=>x.uid===O+':C01:2');assert.equal(evaluate(s,O,b).delta,0);assert.notEqual(chooseAI(s,O)?.uid,b.uid);E.assertState(s);
});
test('Old V4.2 deck migrates two clarification copies per side once',()=>{
 const s=E.createGame(9);delete s.deckRevision;
 for(const side of [P,O])for(const zone of ['hand','deck'])s.sides[side][zone]=s.sides[side][zone].filter(u=>E.definition(u).id!=='C01');
 E.upgradeDeckState(s);E.assertState(s);const snapshot=JSON.stringify(s);E.upgradeDeckState(s);assert.equal(JSON.stringify(s),snapshot);
});

test('Initial replacement receipt is exact, unique, persistent and cannot be repeated',()=>{
 for(let count=0;count<=B.redraw;count++){
  const s=E.createGame(4242),p=s.sides.player,hand=p.hand.slice(),deck=p.deck.slice(),chosen=hand.slice(0,count);
  E.redraw(s,chosen);
  assert.deepEqual(s.redrawReceipt,{replaced:chosen,drawn:deck.slice(0,count),total:B.initialHand});
  assert.deepEqual(p.hand,[...hand.slice(count),...deck.slice(0,count)]);
  assert(chosen.every(u=>p.deck.includes(u)&&!p.hand.includes(u)));
  assert.equal(p.deck.length,deck.length);
  const saved=JSON.parse(JSON.stringify(s)),before=JSON.stringify(saved);
  assert.throws(()=>E.redraw(saved,chosen));assert.equal(JSON.stringify(saved),before);
  if(count){assert.equal(saved.phase,'redrawResult');assert.throws(()=>E.start(saved));E.finishRedraw(saved);assert.throws(()=>E.finishRedraw(saved));}
  assert.equal(saved.phase,'brief');E.assertState(saved);
 }
 const s=E.createGame(123),before=JSON.stringify(s);
 assert.throws(()=>E.redraw(s,s.sides.player.hand.slice(0,B.redraw+1)));assert.equal(JSON.stringify(s),before);
});
test('Partial and empty deck refills in rounds two and three preserve ownership and exact counts',()=>{
 const s=E.createGame(22);E.redraw(s,[]);const p=s.sides.player,o=s.sides.opponent;
 p.discard.push(...p.deck.splice(1));o.discard.push(...o.deck.splice(0));
 for(let round=1;round<=2;round++){
  E.start(s);while(s.phase==='action')E.pass(s,s.active);
  const inherited=p.hand.slice(),left=p.deck.slice();s.phase='story';
  E.clearRound(s);assert.equal(s.round,round+1);assert.equal(s.phase,'refill');
  const refill=s.history.at(-1).refill;
  assert.deepEqual(refill[0],{side:P,inherited:inherited.length,drawn:left,total:inherited.length+left.length,deckRemaining:0});
  assert.equal(refill[1].drawn.length,0);assert.equal(refill[1].deckRemaining,0);
  assert.deepEqual(p.hand,[...inherited,...left]);assert.throws(()=>E.clearRound(s));
  E.finishRefill(s);assert.throws(()=>E.finishRefill(s));E.assertState(s);
 }
});

test('Every configured ability has a distinct vector badge and complete description; normal cards have none',()=>{
 const skills=new Set(cards.map(c=>c.skill));
 assert.deepEqual(new Set(Object.keys(abilityIcons)),skills);
 assert.equal(abilityIcons.normal.length,0);
 const shapes=new Set();
 for(const skill of skills){
  const c=cards.find(c=>c.skill===skill),entries=abilitiesFor(c);
  if(skill==='normal'){assert(!abilityArt(c).includes('v42-ability-icon'));continue;}
  assert(entries.length>0);
  for(const ability of entries){assert(ability.name&&ability.rule.length>15&&ability.shape.startsWith('<'));assert(!shapes.has(ability.shape));shapes.add(ability.shape);}
  assert(abilityArt(c).includes('<svg'));assert(abilityDetails(c).includes(entries[0].name));
 }
});
