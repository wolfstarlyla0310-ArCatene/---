import {C} from './config.mjs';
const lessons=[['C101','government','player'],['C104','media','player'],['C107','platform','player'],['C108','platform','opponent'],['C109','common','player'],['C110','common','player']];
export function lessonState(game){return game.lesson??=( {intro:0,reviewed:0,refillRead:0} );}
export function lessonStep(game,selected,modal){
 if(!game?.training)return null;
 const p=lessonState(game),last=game.log.at(-1),make=(type,target,title,text,action,extra={})=>({type,target,title,text,action,chapter:game.round,total:3,...extra});
 if(game.phase==='brief')return make('action','[data-action="start"]','进入训练','按当前阶段开始，观察新闻生产的三条战线。','start');
 if(game.phase==='roundResult'&&game.history.at(-1).candidates.length>1&&!game.history.at(-1).main)return make('action','[data-action="mainDraft"]','选择主稿','选择并列最高分的一篇作为主稿。','mainDraft');
 if(game.phase==='roundResult')return make('action','[data-action="story"]','查看小结算','比分与公众认知反馈独立。','story');
 if(game.phase==='story')return make('action','[data-action="nextRound"]','继续阶段','查看阶段牌包及下一轮报道。','nextRound');
 if(game.phase==='refill')return make('action','[data-action="finishRefill"]','补牌','上一局手牌保留，本阶段取得4张新牌。','finishRefill');
 if(game.phase==='ending'&&modal?.type==='new')return make('action','[data-action="confirmNew"]','确认正式新局','已有正式存档；确认后将替换正式进度，独立教学存档保留。','confirmNew');
 if(game.phase==='ending')return make('action','[data-action="new"]','正式游戏','教学结束，可独立开启正式游戏。','new');
 if(game.phase!=='action')return null;
 if(game.round===1&&p.intro<2)return make('read',p.intro===0?'.v42-table':'.v42-hand-head','认识牌桌',p.intro===0?'上下双方各三排，场上分值实时计算。':'每次出一张或停牌，后续阶段保留手牌。','lessonNext');
 if(last&&last.seq>p.reviewed)return make('feedback','.v42-divider','观察行动',last.op==='pass'?'一方已停牌。':('此次行动结算：'+(last.uid?C[last.uid.split(':')[1]].effect:'')+'；实际抽牌 '+(last.drawn||0)+' 张。'),'lessonNext',{log:last});
 if(game.active==='opponent')return make('wait','.v42-score.opponent','观察对方行动','对方正在按相同规则行动。',null);
 if(game.round>1){if(game.round===2&&game.sides.player.hand.includes('player:C206')&&game.sides.player.discard.some(x=>C[x.split(':')[1]]?.row==='government'&&!game.reused.includes(x))){
  if(modal?.type==='target')return modal.chosen?make('action','[data-action="commit"]','确认复核','复用已选信源。','commit'):make('action','[data-action="chooseTarget"]','选择信源','点击弃牌堆中的普通信源。','chooseTarget');
  return selected?make('action','[data-action="clarify"]','发动档案复核','选择中央特殊行动。','clarify'):make('action','[data-action="select"][data-uid="player:C206"]','档案复核','选择档案复核牌。','select',{uid:'player:C206'});
 }return null;}
 const n=game.log.filter(x=>x.round===1&&x.actor==='player'&&x.op==='play').length;
 if(n>=lessons.length)return modal?.type==='stop'?make('action','[data-action="confirmStop"]','确认停牌','本局不可恢复出牌。','confirmStop'):make('action','[data-action="stop"]','主动停牌','点击停止本局出牌。','stop');
 const [id,row,side]=lessons[n],c=C[id];
 return selected?make('action',row==='common'?'[data-action="clarify"]':'[data-lane="'+side+'-'+row+'"]','部署 '+c.name,c.effect,row==='common'?'clarify':'lane',{side,row}):make('action','[data-action="select"][data-uid="player:'+id+'"]','选择 '+c.name,c.effect,'select',{uid:'player:'+id});
}
export function lessonAllows(step,action,data={}){if(!step||action==='skipTraining')return true;if(step.action!==action)return false;if(action==='select')return data.uid===step.uid;if(action==='lane')return data.side===step.side&&data.row===step.row;return true;}
export function advanceLesson(game){const p=lessonState(game);if(game.round===1&&p.intro<2)p.intro++;else p.reviewed=game.log.at(-1)?.seq||0;}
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
