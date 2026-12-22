import {C} from './config.mjs';

const lessons = [
  {id:'G02',name:'政策发布会',row:'政府战线',side:'player',lane:'government',select:'点击下方「政策发布会」牌。它的基础支持为 4。',place:'点击本国政府战线，把政策发布会放进去。本国将获得 4 点支持。'},
  {id:'G03',name:'外交回应',row:'政府战线',side:'player',lane:'government',select:'点击「外交回应」牌。这是第二张具有政策协同的政府牌。',place:'点击本国政府战线。两张协同牌各增加 1 点，本国总支持将由 4 变为 10。'},
  {id:'E01',name:'官员腐败',row:'政府战线',side:'player',lane:'government',select:'点击砖红色的「官员腐败」事件牌。',place:'点击本国政府战线以激活事件。双方政府行的所有行动卡都减 3，最低为 0。'},
  {id:'G06',name:'公开问责',row:'政府战线',side:'player',lane:'government',select:'选择「公开问责」。官员腐败事件已生效，这张牌会获得额外 2 点支持。',place:'点击本国政府战线。公开问责的实际支持为 6 + 2 − 3 = 5，仍受到事件减益。'},
  {id:'P01',name:'舆情监测',row:'对方平台战线',side:'opponent',lane:'platform',select:'点击「舆情监测」。注意：这张牌要交给对方，但你可以抽两张牌。',place:'点击上方阿维兰的平台战线。对方获得 2 点支持，你从自己的牌库抽 2 张。'},
  {id:'C01',name:'事实澄清',side:'player',lane:'common',select:'选择通用功能卡「事实澄清」。目前官员腐败与高管贪污均在生效。',place:'点击中央的「发动事实澄清」。两个事件同时解除，双方支持立即重新计算。'}
];
const actorName={player:'本国',opponent:'阿维兰'};
export function lessonState(game){
  if(!game.lesson)game.lesson={intro:game.log.length?2:0,reviewed:game.log.at(-1)?.seq||0};
  return game.lesson;
}
export function lessonStep(game, selected, modal){
  if(!game?.training)return null;
  const progress=lessonState(game),last=game.log.at(-1);
  const played=game.log.filter(x=>x.actor==='player'&&x.op==='play').length;
  const total=game.legacyTutorial?6:7,chapter=Math.min(total,played+1);
  const make=(type,target,title,text,action,extra={})=>({type,target,title,text,action,chapter,total,...extra});
  if(game.phase==='brief')return make('action','[data-action="start"]','进入训练','点击「进入牌桌」。接下来你将按顺序完成指定出牌，并学习如何主动停牌。','start',{chapter:0});
  if(game.phase==='story')return make('action','[data-action="nextRound"]','完成社会记录','比分已经锁定，社会记录独立于战略输赢。点击「查看补牌演示」，了解下一场如何获得新手牌。','nextRound',{chapter:total});
  if(game.phase==='refill'){
    const r=game.history.at(-1).refill,read=progress.refillRead||0;
    if(read<2){const x=r[read];return make('read','.v42-refill-panel.'+x.side,'小局之间的补牌',actorName[x.side]+'保留 '+x.inherited+' 张并抽 '+x.drawn.length+' 张，下一局共 '+x.total+' 张。普通行动不自动抽牌。','lessonNext',{chapter:total});}
    return make('action','[data-action="finishRefill"]','完成补牌演示','双方补牌已经完成。点击「完成教学」，进入正式游戏准备界面。','finishRefill',{chapter:total});
  }
  if(game.phase==='ending'&&modal?.type==='new')return make('action','[data-action="confirmNew"]','确认正式新局','已有正式游戏存档。点击确认开始将创建正式新局，你的教学仍保存于独立存档。','confirmNew',{chapter:total});
  if(game.phase==='ending')return make('action','[data-action="new"]','正式游戏准备','点击「开始正式游戏」，进入独立存档和随机牌序的正式对局。','new',{chapter:total});
  if(game.phase==='roundResult')return make('action','[data-action="story"]','本场结束','最终比分为 '+game.history.at(-1).scores.join(' : ')+'。点击「阅读社会记录」，查看战略行动之外的社会反馈。','story',{chapter:total});
  if(game.phase!=='action')return null;
  if(progress.intro===0)return make('read','.v42-score.player','认识你的支持点','左侧本国支持点是你目前的总分。你需要利用手牌让自己获得更多支持。阅读后点击「下一步」。','lessonNext',{chapter:0});
  if(progress.intro===1)return make('read','.v42-hand-head h2','认识你的手牌','底栏显示本国剩余手牌数量。行动会消耗手牌；未使用的手牌可以留给下一场，第二、第三场开始前还会各补 3 张。点击「下一步」。','lessonNext',{chapter:0});
  if(last&&last.seq>progress.reviewed){
    const event=last.op==='play'&&last.uid.split(':')[1].startsWith('E');
    const id=last.uid?.split(':')[1];
    const target=last.skill==='clarify'?'.v42-divider':last.op==='pass'?'.v42-score.'+last.actor+' .v42-turn-state':event?'[data-lane="'+last.actor+'-'+last.row+'"]':'[data-action="unit"][data-uid="'+last.uid+'"]';
    let text=last.op==='pass'?actorName[last.actor]+'已经停牌。对方仍可以继续出牌。':'本次行动已经结算。';
    if(id==='G03')text+='两张协同牌各 +1。';
    if(id==='E01')text+='双方政府行受到 −3 减益。';
    if(id==='C01')text+='公共事件已解除，原归属方收回至弃牌堆。所有事件减益立即消失，其他加成保持有效。';
    if(id==='G06')text+='公开问责基础 6，问责 +2，事件 −3，实际 5。';
    if(last.drawn){text+=actorName[last.actor]+'已抽取 '+last.drawn+' 张牌。';if(last.actor==='player'&&last.drawnCards?.length)text+='底部手牌栏显示新牌，翻页即可查看。';}
    if(game.sides.player.passed&&last.actor==='opponent'&&last.op==='play')text+='你已停牌，不能再出牌。';
    return make('feedback',target,last.op==='pass'?'停牌效果':'观察结算',text+' 点击「下一步」继续。','lessonNext',{log:last,chapter:last.actor==='player'?Math.max(1,played):chapter});
  }
  if(game.active==='opponent'){
    const op=game.log.filter(x=>x.actor==='opponent'&&x.op==='play').length;
    const targets=['opponent-media','opponent-government','opponent-government','player-platform','opponent-platform','opponent-platform',...(game.legacyTutorial?[]:['opponent-media'])];
    const target=targets[op]?'[data-lane="'+targets[op]+'"]':'.v42-score.opponent';
    const actions=['新闻报道','官方声明','政策发布会','舆情监测','高管贪污','平台审计',...(game.legacyTutorial?[]:['专题报道'])];
    return make('wait',target,'观察阿维兰的行动',actions[op]?'对方将打出「'+actions[op]+'」。请观察实际分数变化。':'阿维兰即将停牌，双方都停止后结算本场。',null);
  }
  if(played>=(game.legacyTutorial?5:lessons.length)){
    return modal?.type==='stop'?make('action','[data-action="confirmStop"]','确认停牌','点击「确认停止」。这会结束你本场的行动，对方仍能继续出牌。','confirmStop'):make('action','[data-action="stop"]','主动停牌','你已经完成指定教学出牌。现在点击右下角「停止本局出牌」。','stop');
  }
  const lesson=lessons[played];
  if(selected&&lesson.lane==='common')return make('action','[data-action="clarify"]','发动事实澄清',lesson.place,'clarify');
  if(selected)return make('action','[data-lane="'+lesson.side+'-'+lesson.lane+'"]','部署 '+lesson.name,lesson.place,'lane',{side:lesson.side,row:lesson.lane});
  return make('action','[data-action="select"][data-uid="player:'+lesson.id+'"]','选择 '+lesson.name,lesson.select,'select',{uid:'player:'+lesson.id});
}
export function lessonAllows(step,action,data={}){
  if(!step)return true;
  if(action==='skipTraining')return true;
  if(step.action!==action)return false;
  if(action==='select')return data.uid===step.uid;
  if(action==='lane')return data.side===step.side&&data.row===step.row;
  return true;
}
export function advanceLesson(game){
  const lesson=lessonState(game);
  if(game.phase==='refill')lesson.refillRead=Math.min(2,(lesson.refillRead||0)+1);
  else if(lesson.intro<2)lesson.intro++;
  else lesson.reviewed=game.log.at(-1)?.seq||0;
}
export function paintLesson(shell,step){
  if(!step)return;
  const target=shell.querySelector(step.target);
  if(!target)return;
  const layer=document.createElement('div');layer.className='lesson-layer';layer.dataset.type=step.type;
  layer.innerHTML='<div class="lesson-shade top"></div><div class="lesson-shade left"></div><div class="lesson-shade right"></div><div class="lesson-shade bottom"></div><div class="lesson-spot"></div><aside class="lesson-note" role="status"><span class="lesson-kicker"></span><h2></h2><p></p><div class="lesson-actions"><button type="button" data-action="skipTraining">跳过教学</button></div></aside>';
  const note=layer.querySelector('.lesson-note');note.querySelector('.lesson-kicker').textContent=step.kicker||(step.chapter?'第 '+step.chapter+' / '+step.total+' 课 · '+({read:'规则介绍',action:'实际操作',feedback:'结算反馈',wait:'对手行动'}[step.type]):'入门准备 · 规则与界面');
  const skip=note.querySelector('[data-action=skipTraining]');if(step.skipAction){skip.dataset.action=step.skipAction;skip.textContent=step.skipLabel;}
  note.querySelector('h2').textContent=step.title;note.querySelector('p').textContent=step.text;
  if(step.log?.op==='play'){const score=document.createElement('div');score.className='lesson-score-change';score.textContent=step.log.before.join(' : ')+' → '+step.log.after.join(' : ');note.insertBefore(score,note.querySelector('p'));}
  if(step.type==='read'||step.type==='feedback'){const next=document.createElement('button');next.type='button';next.dataset.action=step.nextAction||'lessonNext';next.textContent=step.nextLabel||'下一步 →';next.className='lesson-next';note.querySelector('.lesson-actions').append(next);}
  shell.append(layer);target.dataset.lessonTarget='true';
  shell.querySelectorAll('.v42-lane.legal').forEach(lane=>{if(lane!==target)lane.classList.remove('legal')});
  for(const control of shell.querySelectorAll('button,a,input,[tabindex]')){if(!layer.contains(control)&&control!==target&&!target.contains(control))control.tabIndex=-1;}
  if(step.action==='lane'){target.tabIndex=0;target.setAttribute('role','button');target.setAttribute('aria-label',step.title)}
  note.id='lesson-instruction';target.setAttribute('aria-describedby',note.id);
  function position(){
    const r=shell.getBoundingClientRect(),t=target.getBoundingClientRect(),pad=Math.max(3,r.width*.003);
    const x=Math.max(0,t.left-r.left-pad),y=Math.max(0,t.top-r.top-pad),w=Math.min(r.width-x,t.width+pad*2),h=Math.min(r.height-y,t.height+pad*2);
    layer.style.setProperty('--x',x+'px');layer.style.setProperty('--y',y+'px');layer.style.setProperty('--w',w+'px');layer.style.setProperty('--h',h+'px');
    note.classList.toggle('lesson-compact',shell.classList.contains('board-shell')&&x<r.width*.24&&w<r.width*.23);
    const gap=r.width*.009,nw=note.offsetWidth,nh=note.offsetHeight,margin=r.width*.004;
    const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
    const cx=x+w/2,cy=y+h/2;
    const options=[{side:'above',left:clamp(cx-nw/2,margin,r.width-nw-margin),top:y-nh-gap},{side:'below',left:clamp(cx-nw/2,margin,r.width-nw-margin),top:y+h+gap},{side:'right',left:x+w+gap,top:clamp(cy-nh/2,margin,r.height-nh-margin)},{side:'left',left:x-nw-gap,top:clamp(cy-nh/2,margin,r.height-nh-margin)}];
    const intel=shell.querySelector('.v42-intel');if(intel){const b=intel.getBoundingClientRect();options.push({side:'right',left:b.left-r.left+(b.width-nw)/2,top:clamp(cy-nh/2,b.top-r.top+margin,b.bottom-r.top-nh-margin)})}
    const rail=shell.querySelector('.v42-scores');if(rail&&note.classList.contains('lesson-compact')){const b=rail.getBoundingClientRect();const left=b.left-r.left+(b.width-nw)/2,top=clamp(cy-nh/2,b.top-r.top+margin,b.bottom-r.top-nh-margin);options.push({side:top+nh<=y?'above':'left',left,top})}
    const valid=options.filter(o=>o.left>=margin-1&&o.top>=margin-1&&o.left+nw<=r.width-margin+1&&o.top+nh<=r.height-margin+1&&(o.left+nw<=x||o.left>=x+w||o.top+nh<=y||o.top>=y+h));
    const reserved=[...shell.querySelectorAll('.v42-card,.v42-lane')].map(e=>{const b=e.getBoundingClientRect();return {left:b.left-r.left,top:b.top-r.top,right:b.right-r.left,bottom:b.bottom-r.top}});
    const overlap=o=>reserved.reduce((sum,b)=>sum+Math.max(0,Math.min(o.left+nw,b.right)-Math.max(o.left,b.left))*Math.max(0,Math.min(o.top+nh,b.bottom)-Math.max(o.top,b.top)),0);
    const chosen=valid.sort((a,b)=>overlap(a)-overlap(b)||Math.hypot(a.left+nw/2-cx,a.top+nh/2-cy)-Math.hypot(b.left+nw/2-cx,b.top+nh/2-cy))[0]||{side:'above',left:margin,top:margin};
    note.style.left=chosen.left+'px';note.style.top=chosen.top+'px';note.dataset.side=chosen.side;
    const arrow=layer.querySelector('.lesson-spot');arrow.dataset.from=chosen.side;
  }
  position();
  const observer=new ResizeObserver(()=>{if(!layer.isConnected){observer.disconnect();return}position()});observer.observe(shell);observer.observe(note);
}
export function animateLesson(shell,log,from){
  if(!log||log.op!=='play'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const unit=shell.querySelector('[data-action="unit"][data-uid="'+log.uid+'"]')||shell.querySelector('[data-lane="'+log.actor+'-'+log.row+'"]')||(log.skill==='clarify'?shell.querySelector('.v42-divider'):null);
  if(unit&&from){const end=unit.getBoundingClientRect(),r=shell.getBoundingClientRect();const ghost=document.createElement('div');ghost.className='lesson-flight';const cardId=log.uid.split(':')[1],definition=C[cardId];const art=document.createElement('img');art.src=definition.art;art.alt='';ghost.append(art);const title=document.createElement('span');title.textContent=definition.name;ghost.append(title);Object.assign(ghost.style,{left:from.left-r.left+'px',top:from.top-r.top+'px',width:Math.min(from.width,r.width*.09)+'px',height:Math.min(from.height,r.width*.05)+'px'});shell.append(ghost);ghost.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:'translate('+(end.left-from.left)+'px,'+(end.top-from.top)+'px) scale(.52)',opacity:.25}],{duration:500,easing:'cubic-bezier(.2,.75,.25,1)'}).finished.then(()=>ghost.remove(),()=>ghost.remove());}
  for(const [index,side] of ['player','opponent'].entries()){const el=shell.querySelector('.v42-score.'+side+' .v42-score-big');const fromValue=log.before[index],toValue=log.after[index];if(!el||fromValue===toValue)continue;el.animate([{transform:'scale(1)',color:'#fff4d2'},{transform:'scale(1.18)',color:'#f5cc83'},{transform:'scale(1)',color:'#fff4d2'}],{duration:550});const start=performance.now();function tick(now){if(!el.isConnected)return;const t=Math.min(1,(now-start)/430);el.textContent=Math.round(fromValue+(toValue-fromValue)*t);if(t<1)requestAnimationFrame(tick)}requestAnimationFrame(tick);}
}
