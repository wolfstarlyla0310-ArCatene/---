import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import * as E from '../slg-v2/engine.mjs';
import {C} from '../slg-v2/config.mjs';
import {abilitiesFor} from '../slg-v2/ability-icons.mjs';

const root=path.resolve('dist');
const tutorialOnly=process.argv.includes('--tutorial-only');
const resourcesOnly=process.argv.includes('--resources');
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff':'font/woff'};
const server=http.createServer((req,res)=>{let rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/,''),file=path.resolve(root,rel||'index.html');if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return}if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');if(!fs.existsSync(file)){res.writeHead(404);res.end();return}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res)});
await new Promise(r=>server.listen(5191,'127.0.0.1',r));
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'city-v42-browser-'));
const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=9392','--disable-gpu','--no-first-run','--disable-extensions','--user-data-dir='+profile,'http://127.0.0.1:5191/slg-v2.html'],{stdio:'ignore',windowsHide:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ws;
try{
 let tabs;for(let i=0;i<70;i++){try{tabs=await(await fetch('http://127.0.0.1:9392/json/list')).json();if(tabs.some(x=>x.type==='page'))break}catch{}await sleep(100)}
 const tab=tabs.find(x=>x.type==='page');assert(tab);ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 let seq=0,dragData=null;const pending=new Map(),errors=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result)}else if(m.method==='Input.dragIntercepted')dragData=m.params.data;else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)};
 const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
 const evaljs=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 const waitFor=async selector=>{for(let i=0;i<50;i++){if(await evaljs('!!document.querySelector('+JSON.stringify(selector)+')'))return;await sleep(60)}throw Error('Missing '+selector)};
 const click=async selector=>{await waitFor(selector);const pos=await evaljs('(()=>{const e=document.querySelector('+JSON.stringify(selector)+');const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()');for(const type of ['mouseMoved','mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,x:pos[0],y:pos[1],button:type==='mouseMoved'?'none':'left',clickCount:1});await sleep(110)};
 const dragCard=async (source,destination)=>{const locate=async sel=>evaljs('(()=>{const r=document.querySelector('+JSON.stringify(sel)+').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()');const [x,y]=await locate(source),[tx,ty]=await locate(destination);dragData=null;await call('Input.setInterceptDrags',{enabled:true});await call('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:x+15,y:y-15,button:'left',buttons:1});await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:tx,y:ty,button:'left',buttons:1});for(let i=0;i<20&&!dragData;i++)await sleep(50);assert(dragData,'Chrome native drag did not start');for(const type of ['dragEnter','dragOver','drop'])await call('Input.dispatchDragEvent',{type,x:tx,y:ty,data:dragData});await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:tx,y:ty,button:'left',clickCount:1});await call('Input.setInterceptDrags',{enabled:false});await sleep(100)};
 const check=async label=>{await sleep(100);const result=await evaljs(`(()=>{const shell=document.querySelector('.v42-shell,.city-menu'),r=shell.getBoundingClientRect();const bad=[...shell.querySelectorAll('button, article.v42-card, .v42-modal-content, .v42-document,.v42-lane,.v42-intel,.v42-card p,.v42-tutorial,.v42-unit,.v42-prose,.v42-refill-panel,.v42-refill-card,.v42-refill-metrics,.v42-refill-footer,.v42-redraw-result-card,.v42-redraw-grid,.v42-redraw-stats,.v42-redraw-footer')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&b.height&&(b.left<r.left-2||b.right>r.right+2||b.top<r.top-2||b.bottom>r.bottom+2||e.scrollHeight>e.clientHeight+3||e.scrollWidth>e.clientWidth+3)}).map(e=>[e.className,e.textContent.slice(0,60),e.scrollHeight,e.clientHeight]);const missing=[...shell.querySelectorAll('img')].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src);return {bad,missing,outer:document.documentElement.scrollHeight>innerHeight+1||document.documentElement.scrollWidth>innerWidth+1}})()`);assert.equal(result.outer,false,label);assert.deepEqual(result.missing,[],label);assert.deepEqual(result.bad,[],label);console.log('PASS',label)};
 await call('Page.enable');await call('Runtime.enable');await waitFor('.city-menu');
 if(process.argv.includes('--abilities-only')){
  const checkSizes=async label=>{for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[1440,900]]){await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await check(width+'x'+height+' '+label)}};
  const hover=async selector=>{
   await waitFor(selector);const data=await evaljs('(()=>{const e=document.querySelector('+JSON.stringify(selector)+'),r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,name:e.dataset.abilityName,rule:e.dataset.abilityRule}})()');
   await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:data.x,y:data.y,button:'none'});await waitFor('.v42-ability-tooltip');
   assert.equal(await evaljs('document.querySelector(".v42-ability-tooltip strong").textContent'),data.name);
   assert.equal(await evaljs('document.querySelector(".v42-ability-tooltip p").textContent'),data.rule);
   assert(await evaljs('(()=>{const a=document.querySelector(".v42-ability-tooltip").getBoundingClientRect(),b=document.querySelector(".v42-shell").getBoundingClientRect();return a.left>=b.left&&a.top>=b.top&&a.right<=b.right+1&&a.bottom<=b.bottom+1})()'));
   await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:2,y:2,button:'none'});
  };
  const validateCards=async selector=>{
   const entries=await evaljs('([...document.querySelectorAll('+JSON.stringify(selector)+')].map(c=>({uid:c.dataset.uid,icons:[...c.querySelectorAll(".v42-ability-icon")].map(x=>x.dataset.abilityName),alignment:(()=>{const a=c.querySelector(".v42-card-art"),b=c.querySelector(".v42-ability-stack"),p=c.querySelector(".v42-card-head b");if(!b)return true;const r=a.getBoundingClientRect(),q=b.getBoundingClientRect();return Math.abs(r.left-q.left)<2&&q.top>=r.top-1&&q.bottom<=r.bottom+1&&(!p||Math.abs(q.left-p.getBoundingClientRect().left)<2)})()})))');
   for(const e of entries){assert.deepEqual(e.icons,abilitiesFor(C[e.uid.split(':')[1]]).map(a=>a.name),e.uid);assert(e.alignment,e.uid);}
  };
  await click('[data-action=catalog]');const seen=new Set(),verified=new Set();
  for(let i=0;i<5;i++){
   await validateCards('.v42-card');await checkSizes('ability catalog '+(i+1));
   const ids=await evaljs('[...document.querySelectorAll(".v42-card")].map(e=>e.dataset.uid.split(":")[1])');
   for(const id of ids){seen.add(id);const abilities=abilitiesFor(C[id]);if(!abilities.length||verified.has(C[id].skill))continue;verified.add(C[id].skill);
    await hover('[data-uid="catalog:'+id+'"] .v42-ability-icon');await click('[data-action="detail"][data-card="'+id+'"] .v42-ability-icon');
    await waitFor('.v42-ability-details');assert.equal(await evaljs('document.querySelector(".v42-ability-detail strong").textContent'),abilities[0].name);assert.equal(await evaljs('document.querySelector(".v42-ability-detail p").textContent'),abilities[0].rule);await check('detail '+id);await click('[data-action=close]');
   }
   if(i<4)await click('[data-action=paginate][data-delta="1"]');
  }
  assert.equal(seen.size,25);assert.equal(verified.size,11);
  const load=async fixture=>{
   E.assertState(fixture);await evaljs('localStorage.setItem("city-settings",JSON.stringify({volume:70,motion:true,fast:false,redrawGuideSeen:true}));localStorage.setItem("city-slg-v42-save",'+JSON.stringify(JSON.stringify(fixture))+')');
   await call('Page.reload',{ignoreCache:true});await waitFor('.city-menu');await click('.city-tools a:nth-child(1)');await waitFor('.v42-shell');
  };
  const init=E.createGame(42),p=init.sides.player,all=[...p.hand,...p.deck],wanted=['player:G02','player:P01','player:C01'],top=['player:M04','player:M05'];p.hand=[...wanted,...all.filter(u=>!wanted.includes(u)&&!top.includes(u)).slice(0,9)];p.deck=[...top,...all.filter(u=>!p.hand.includes(u)&&!top.includes(u))];
  await load(init);await validateCards('.v42-redraw-grid .v42-card');await checkSizes('initial hand abilities');await hover('[data-uid="player:G02"] .v42-ability-icon');
  await click('[data-uid="player:G02"]');await click('[data-uid="player:P01"]');await click('[data-action=confirmRedraw]');await sleep(900);await checkSizes('replacement abilities');assert.equal(await evaljs('document.querySelectorAll(".v42-redraw-result-card .v42-ability-icon").length'),4);
  let battle;for(let seed=0;seed<100;seed++){const s=E.createGame(seed);E.redraw(s,[]);if(s.active==='player'){battle=s;break}}assert(battle);E.start(battle);
  const grant=(side,id,zone='hand')=>{const f=battle.sides[side],u=side+':'+id;for(const z of ['hand','deck','discard']){const i=f[z].indexOf(u);if(i>=0)f[z].splice(i,1)}f[zone].push(u);return u};
  const play=(side,id)=>{const u=grant(side,id);const a=E.legalActions(battle,side).find(x=>x.uid===u);assert(a);E.execute(battle,side,a)};
  play('player','G02');play('opponent','P01');play('player','E01');play('opponent','G03');grant('player','M05','discard');grant('player','M01','discard');
  await load(battle);await validateCards('.hand-grid .v42-card');await validateCards('.v42-unit');await checkSizes('deployed abilities');
  assert.equal(await evaljs('document.querySelectorAll(".v42-lane .event-label .v42-ability-icon").length'),2);await hover('[data-uid="player:G02"] .v42-ability-icon');await click('[data-action=unit][data-uid="player:G02"]');await check('deployed detail');await click('[data-action=close]');
  await click('[data-action=deck]');assert.equal(await evaljs('document.querySelectorAll(".v42-targets .v42-ability-icon").length'),1);await hover('[data-card=M05] .v42-ability-icon');await click('[data-action=deckZone][data-zone=deck]');await checkSizes('deck composition abilities');
  const displayed=await evaljs('[...document.querySelectorAll(".v42-targets [data-card]")].map(e=>e.dataset.card)');assert.deepEqual(displayed,battle.sides.player.deck.map(u=>E.definition(u).id).sort().slice(0,12));await click('[data-action=close]');
  while(battle.phase==='action')E.pass(battle,battle.active);battle.phase='story';E.clearRound(battle);await load(battle);await sleep(1100);await checkSizes('refill abilities');
  const drawn=battle.history.at(-1).refill[0].drawn;assert.equal(await evaljs('document.querySelectorAll(".v42-refill-panel.player .v42-ability-icon").length'),drawn.reduce((n,u)=>n+abilitiesFor(E.definition(u)).length,0));assert.equal(await evaljs('document.querySelectorAll(".v42-refill-panel.opponent .v42-ability-icon").length'),0);
  assert.deepEqual(errors,[]);console.log('All 11 abilities and 25 cards verified across every visible card context.');
 }else if(process.argv.includes('--redraw-only')){
  const state=()=>evaljs('JSON.parse(localStorage.getItem("city-slg-v42-save"))');
  const load=async fixture=>{
   await evaljs('localStorage.setItem("city-slg-v42-save",'+JSON.stringify(JSON.stringify(fixture))+')');
   await call('Page.reload',{ignoreCache:true});await waitFor('.city-menu');await click('.city-tools a:nth-child(1)');
  };
  const checkSizes=async label=>{
   for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[1440,900]]){await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await check(width+'x'+height+' '+label)}
  };
  const first=E.createGame(1);await load(first);await waitFor('.lesson-layer');
  for(let i=1;i<=3;i++){
   assert(await evaljs('document.querySelector(".lesson-kicker").textContent.includes("'+i+' / 3")'));
   assert(await evaljs('document.querySelectorAll("[data-lesson-target]").length===1'));
   await click('[data-action=redrawGuideNext]');
  }
  assert.equal(await evaljs('!!document.querySelector(".lesson-layer")'),false);
  assert.equal(await evaljs('document.querySelectorAll(".v42-redraw-grid .v42-card").length'),12);
  assert(await evaljs('document.querySelector("[data-action=confirmRedraw]").disabled'));
  await checkSizes('all 12 initial cards');
  const selector=u=>'[data-action="redraw"][data-uid="'+u+'"]';
  for(const count of [0,1,2]){
   const s=E.createGame(10+count);await load(s);assert.equal(await evaljs('!!document.querySelector(".lesson-layer")'),false);
   const hand=s.sides.player.hand,deck=s.sides.player.deck;
   await click(selector(hand[0])+' [data-action=detail]');await waitFor('.v42-modal');await click('[data-action=close]');
   assert.equal(await evaljs('document.querySelectorAll(".v42-redraw-grid .chosen").length'),0);
   await click(selector(hand[0]));assert.equal(await evaljs('document.querySelectorAll(".v42-redraw-badge").length'),1);await click(selector(hand[0]));
   assert(await evaljs('document.querySelector("[data-action=confirmRedraw]").disabled'));
   if(!count){await click('[data-action=skipRedraw]');assert.deepEqual((await state()).sides.player.hand,hand);await waitFor('[data-action=start]');continue;}
   for(const u of hand.slice(0,count))await click(selector(u));
   if(count===2){await click(selector(hand[2]));assert(await evaljs('document.querySelector(".v42-redraw-message").textContent.includes("最多替换2张")'));await checkSizes('two selected');}
   assert.equal(await evaljs('document.querySelectorAll(".v42-redraw-badge").length'),count);
   await click('[data-action=confirmRedraw]');await waitFor('.v42-redraw-results');
   const saved=await state();assert.deepEqual(saved.redrawReceipt.drawn,deck.slice(0,count));assert.deepEqual(saved.sides.player.hand,[...hand.slice(count),...deck.slice(0,count)]);
   assert(await evaljs('document.querySelector(".v42-redraw-result-card.gained").getAnimations().length>0'));
   await sleep(900);await checkSizes('replacement result '+count);
   await call('Page.reload',{ignoreCache:true});await waitFor('.city-menu');await click('.city-tools a:nth-child(1)');await waitFor('.v42-redraw-results');assert.deepEqual(await state(),saved);
   assert.equal(await evaljs('!!document.querySelector("[data-action=confirmRedraw]")'),false);await click('[data-action=finishRedraw]');await waitFor('[data-action=start]');assert.equal((await state()).phase,'brief');
  }
  for(const shortfall of [false,true]){
   let fixture=E.createGame(shortfall?21:22);E.redraw(fixture,[]);
   if(shortfall){const p=fixture.sides.player,o=fixture.sides.opponent;p.discard.push(...p.deck.splice(1));o.discard.push(...o.deck.splice(0));}
   for(let round=1;round<=2;round++){
    E.start(fixture);while(fixture.phase==='action')E.pass(fixture,fixture.active);
    const before=fixture.sides.player.hand.slice(),expected=fixture.sides.player.deck.slice(0,3);
    await load(fixture);await click('[data-action=story]');await click('[data-action=nextRound]');await waitFor('.v42-refill-layout');
    const actual=await state();assert.equal(actual.round,round+1);assert.deepEqual(actual.sides.player.hand,[...before,...expected]);assert.equal(await evaljs('document.querySelectorAll(".v42-refill-panel.player .v42-refill-card").length'),expected.length);
    if(shortfall)assert(await evaljs('document.querySelector(".v42-refill-panel.player .v42-refill-shortfall").textContent.includes("牌库不足")'));
    await sleep(1050);await checkSizes('round '+(round+1)+' refill '+(shortfall?'shortfall':'normal'));
    await click('[data-action=finishRefill]');fixture=await state();assert.equal(fixture.phase,'brief');
   }
  }
  assert.deepEqual(errors,[]);console.log('Initial hand and refill browser verification complete.');
 }else if(process.argv.includes('--draw-only')){
  let fixture;
  for(let seed=1;seed<100;seed++){const candidate=E.createGame(seed);E.redraw(candidate,[]);E.start(candidate);if(candidate.active==='player'&&candidate.sides.player.hand.includes('player:P01')){fixture=candidate;break}}
  assert(fixture);
  await evaljs('localStorage.setItem("city-slg-v42-save",'+JSON.stringify(JSON.stringify(fixture))+')');
  await call('Page.reload',{ignoreCache:true});await waitFor('.city-menu');await click('.city-tools a:nth-child(1)');
  await waitFor('.hand-grid');
  if(fixture.sides.player.hand.indexOf('player:P01')>=6)await click('[data-action="paginate"][data-key="hand"][data-delta="1"]');
  await click('[data-action="select"][data-uid="player:P01"]');await click('[data-lane="opponent-platform"] .v42-lane-label strong');
  const saved=await evaljs('JSON.parse(localStorage.getItem("city-slg-v42-save"))');
  const actual=saved.log.find(x=>x.uid==='player:P01');
  assert.deepEqual(actual.drawnCards,fixture.sides.player.deck.slice(0,2));
  assert.equal(saved.sides.player.hand.length,fixture.sides.player.hand.length+1);
  assert(await evaljs('document.querySelector(".v42-draw-receipt").textContent.includes("抽 2 张")'));
  assert(await evaljs('document.querySelector(".hand-grid .newly-drawn").getAnimations().length>0'));
  await sleep(1100);await evaljs('Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))');
  for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[1440,900]]){await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await check(width+'x'+height+' drawn card feedback');}
  assert(await evaljs('document.querySelector(".hand-grid .v42-new-badge").textContent==="新抽"'));
  assert.deepEqual(errors,[]);console.log('Formal draw feedback verified.');
 }else {if(!tutorialOnly&&!resourcesOnly)for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[1440,900]]){await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await check(width+'x'+height+' menu');await click('[data-action="catalog"]');await check(width+'x'+height+' catalog');for(let i=0;i<3;i++){await click('[data-action="paginate"][data-delta="1"]');await check(width+'x'+height+' catalog page '+(i+2))}await click('[data-action="detail"][data-card="E06"]');await check(width+'x'+height+' card detail');await click('[data-action="close"]');await click('[data-action="home"]');await click('[data-action="settings"]');await check(width+'x'+height+' settings');await click('[data-action="home"]')}
 const checkAll=async label=>{for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[1440,900]]){await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await check(width+'x'+height+' '+label)}};
 if(!tutorialOnly&&!resourcesOnly){await click('.city-tools a:nth-child(2)');for(let i=0;i<4;i++){await checkAll('rules page '+(i+1));if(i<3)await click('[data-action="paginate"][data-delta="1"]')}await click('[data-action="home"]');await click('.city-tools a:nth-child(3)');await checkAll('sources page 1');await click('[data-action="paginate"][data-delta="1"]');await checkAll('sources page 2');await click('[data-action="home"]');await click('[data-action="chapters"]');for(let i=0;i<3;i++){await checkAll('scenario '+(i+1));if(i<2)await click('[data-action="paginate"][data-delta="1"]')}await click('[data-action="home"]');}await click('[data-action="start"]');await checkAll('intro');await click('[data-action="training"]');
 const state=()=>evaljs('JSON.parse(localStorage.getItem("city-slg-v42-tutorial"))');
 const checkLesson=async(label,type)=>{await waitFor('.lesson-layer[data-type="'+type+'"]');for(const [width,height] of type==='wait'?[[1440,900]]:[[1920,1080],[1366,768],[1280,720],[1440,900]]){await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await sleep(120);const data=await evaljs(`(()=>{const shell=document.querySelector('.v42-shell'),r=shell.getBoundingClientRect(),targets=[...document.querySelectorAll('[data-lesson-target]')],target=targets[0],t=target?.getBoundingClientRect(),n=document.querySelector('.lesson-note').getBoundingClientRect(),spot=document.querySelector('.lesson-spot').getBoundingClientRect(),hit=t&&document.elementFromPoint(t.x+t.width/2,t.y+t.height/2),overlap=t&&Math.min(t.right,n.right)>Math.max(t.left,n.left)&&Math.min(t.bottom,n.bottom)>Math.max(t.top,n.top);return {count:targets.length,target:target?.dataset.action||target?.className,valid:!!t&&!overlap&&n.left>=r.left-2&&n.right<=r.right+2&&n.top>=r.top-2&&n.bottom<=r.bottom+2&&spot.left<=t.left+1&&spot.right>=t.right-1&&spot.top<=t.top+1&&spot.bottom>=t.bottom-1,hit:!!hit&&target.contains(hit),scroll:document.documentElement.scrollHeight>innerHeight+1||document.documentElement.scrollWidth>innerWidth+1}})()`);assert.equal(data.count,1,label);assert(data.valid,JSON.stringify({label,data}));assert(data.hit,JSON.stringify({label,data}));assert(!data.scroll,label);await check(width+'x'+height+' '+label)}};
 const next=()=>click('.lesson-note [data-action="lessonNext"]');
 await checkLesson('tutorial brief','action');await click('[data-lesson-target]');
 await checkLesson('intro score','read');await next();await checkLesson('intro hand','read');await next();
 const scores=[[4,0],[10,5],[4,7],[9,8],[11,10],[18,16]],opScores=[[4,5],[10,10],[4,8],[11,8],[9,8],[18,22]];
 for(const [i,id] of ['G02','G03','E01','G06','P01','C01'].entries()){
  await checkLesson('choose '+id,'action');assert.equal(await evaljs('document.querySelector("[data-lesson-target]").dataset.uid'),'player:'+id);
  if(i===0){const before=await state();await click('[data-action="stop"]');await click('[data-action="select"][data-uid="player:M01"]');await evaljs('document.querySelector(\"[data-action=stop]\").click()');assert.deepEqual(await state(),before);assert.equal(await evaljs('document.querySelector("[data-lesson-target]").dataset.uid'),'player:'+id);const shot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync('docs/v42-tutorial-spotlight.png',Buffer.from(shot.data,'base64'));}
  await click('[data-lesson-target]');await checkLesson('deploy '+id,'action');assert.equal(await evaljs('document.querySelectorAll(".v42-lane.legal").length'),id==='C01'?0:1);const old=await state();await click('[data-lane="opponent-media"]');assert.deepEqual(await state(),old);await click(id==='C01'?'[data-lesson-target]':'[data-lesson-target] .v42-lane-label strong');assert(await evaljs('!!document.querySelector(".lesson-flight")&&[...document.querySelectorAll(".v42-score-big")].some(e=>e.getAnimations().length>0)'),id+' animation missing');
  await checkLesson('player feedback '+id,'feedback');await sleep(500);assert.deepEqual((await state()).log.at(-1).after,scores[i]);if(id==='P01'){const drawn=(await state()).log.at(-1).drawnCards;assert.equal(drawn.length,2);assert(await evaljs('document.querySelector(".v42-draw-receipt").textContent.includes("抽 2 张")'));assert(drawn.every(u=>u.startsWith('player:')))}await next();await checkLesson('AI waiting '+id,'wait');await waitFor('.lesson-layer[data-type="feedback"]');await checkLesson('AI feedback '+id,'feedback');assert.deepEqual((await state()).log.at(-1).after,opScores[i]);await next();
  if(i===1){const before=await state();await call('Page.reload',{ignoreCache:true});await waitFor('.city-menu');await click('[data-action="start"]');await click('[data-action="resumeTraining"]');assert.deepEqual(await state(),before);await checkLesson('tutorial restore','action')}
 }
 await checkLesson('stop','action');await click('[data-lesson-target]');await checkLesson('confirm stop','action');await click('[data-lesson-target]');await checkLesson('stop feedback','feedback');await next();await checkLesson('AI waiting after pass','wait');await waitFor('.lesson-layer[data-type="feedback"]');await checkLesson('last AI deployment','feedback');await next();await checkLesson('AI final stop','wait');await waitFor('.v42-result-score');await checkLesson('tutorial result','action');assert.deepEqual((await state()).history[0].scores,[18,26]);assert.deepEqual((await state()).history[0].hands,[8,7]);await click('[data-lesson-target]');await checkLesson('tutorial story','action');await click('[data-lesson-target]');assert(await evaljs('document.querySelectorAll(".v42-refill-card").length===6&&[...document.querySelectorAll(".v42-refill-card")].some(e=>e.getAnimations().length>0)'));await checkLesson('tutorial refill player','read');assert.deepEqual((await state()).history[0].refill.map(r=>[r.inherited,r.drawn.length,r.total]),[[8,3,11],[7,3,10]]);await next();await checkLesson('tutorial refill opponent','read');await next();await checkLesson('tutorial refill confirm','action');await click('[data-lesson-target]');await checkLesson('tutorial completion','action');assert.equal(await evaljs('localStorage.getItem("city-slg-v42-save")'),null);await click('[data-lesson-target]');
 if(await evaljs('!!document.querySelector("[data-action=redrawGuideSkip]")'))await click('[data-action=redrawGuideSkip]');await checkAll('redraw twelve cards');assert.equal(await evaljs('document.querySelectorAll(".v42-redraw-grid .v42-card").length'),12);await click('[data-action="skipRedraw"]');
 // A full formal game is driven through actual controls, never by invoking engine functions.
 if(!tutorialOnly){for(let round=1;round<=3;round++){await checkAll('formal brief '+round);await click('[data-action="start"]');await checkAll('formal board '+round);for(let t=0;t<30;t++){if(await evaljs('!!document.querySelector(".v42-result-score")'))break;await sleep(220);const active=await evaljs('document.querySelector(".v42-divider strong")?.textContent');if(active==='轮到你行动'){const opts=await evaljs('[...document.querySelectorAll(".hand-grid .v42-card")].map(e=>e.dataset.uid)');let played=false;for(const u of opts){await click('[data-action="select"][data-uid="'+u+'"]');if(await evaljs('!!document.querySelector(".v42-lane.legal")')){await click('.v42-lane.legal .v42-lane-label strong');if(await evaljs('!!document.querySelector(".v42-modal .v42-targets")')){if(await evaljs('!!document.querySelector("[data-action=chooseTarget]")'))await click('[data-action="chooseTarget"]');await click('[data-action="commit"]')}played=true;break}}if(!played||t>=5){if(await evaljs('document.querySelector(".v42-divider strong")?.textContent')==='轮到你行动'){await click('[data-action="stop"]');await click('[data-action="confirmStop"]')}}await sleep(925)}}await waitFor('.v42-result-score');await checkAll('formal result '+round);await click('[data-action="log"]');await checkAll('formal log '+round);await click('[data-action="close"]');await click('[data-action="story"]');await checkAll('formal story '+round);await click('[data-action="nextRound"]');if(round<3){await waitFor('.v42-refill-layout');assert(await evaljs('document.querySelectorAll(".v42-refill-card").length===6&&[...document.querySelectorAll(".v42-refill-card")].some(e=>e.getAnimations().length>0)'));const snapshot=await evaljs('JSON.parse(localStorage.getItem("city-slg-v42-save"))');assert(snapshot.history.at(-1).refill.every(r=>r.drawn.length===3&&r.total===r.inherited+3));await checkAll('round '+round+' refill');if(round===1){const shot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync('docs/v42-refill-browser.png',Buffer.from(shot.data,'base64'));await call('Page.reload',{ignoreCache:true});await waitFor('.city-menu');await click('.city-tools a:nth-child(1)');await waitFor('.v42-refill-layout');assert.deepEqual(await evaljs('JSON.parse(localStorage.getItem("city-slg-v42-save"))'),snapshot);await checkAll('refill restored without duplicate draw')}await click('[data-action=finishRefill]')}}
 await checkAll('formal final report');for(let i=0;i<5;i++){if(await evaljs('document.querySelectorAll(".v42-pagination button")[1].disabled'))break;await click('[data-action="paginate"][data-key="report"][data-delta="1"]');await checkAll('final report page '+(i+2))}}const formal=await evaljs('localStorage.getItem("city-slg-v42-save")');await click('[data-action=home]');await click('[data-action=settings]');await click('[data-action=training]');await checkLesson('replay tutorial','action');await click('[data-lesson-target]');await next();await next();await dragCard('[data-lesson-target] img','[data-lane=player-government]');await checkLesson('guided drag feedback','feedback');assert.deepEqual((await state()).log.at(-1).after,[4,0]);await click('[data-action=skipTraining]');assert.equal(await evaljs('localStorage.getItem("city-slg-v42-save")'),formal);await checkAll('skip returns to intro');assert.deepEqual(errors,[]);console.log('Browser validation complete; all rendered pages checked.');}
}finally{ws?.close();chrome.kill();server.close();}
