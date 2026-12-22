import {names,settings as B} from './config.mjs';
import {definition} from './engine.mjs';
import {abilityArt} from './ability-icons.mjs';

export function refillMarkup(game){
 const report=game.history.at(-1),player=report.refill.find(r=>r.side==='player');
 const column=r=>{
  const cards=r.drawn.map((u,i)=>{
   const c=definition(u);
   const face=r.side==='player'?'<small class="v42-refill-new">新获得</small>'+abilityArt(c,{score:true})+'<strong>'+c.name+'</strong>':'<div class="v42-card-back"><span>众声之城</span><b>✦</b><small>公共认知</small></div>';
   return '<div class="v42-refill-card" style="--draw-index:'+i+'">'+face+'</div>';
  }).join('');
  const remaining=r.deckRemaining??game.sides[r.side].deck.length;
  const warning=r.drawn.length<B.roundRefill?'<p class="v42-refill-shortfall">牌库不足，实际补充 '+r.drawn.length+' / '+B.roundRefill+' 张。</p>':'';
  return '<article class="v42-refill-panel '+r.side+'"><h2>'+names[r.side]+'</h2><div class="v42-refill-metrics"><div><span>上一局剩余</span><b>'+r.inherited+'</b></div><i>+</i><div><span>实际补牌</span><b>'+r.drawn.length+'</b></div><i>=</i><div class="v42-refill-total"><span>当前手牌总数</span><b>'+r.total+'</b></div></div><p class="v42-refill-deck">剩余牌库：<b>'+remaining+' 张</b></p>'+warning+'<div class="v42-refill-cards">'+(cards||'<p class="v42-refill-empty">本次没有新获得的卡牌。</p>')+'</div></article>';
 };
 return '<div class="v42-page-heading"><div><h1>新一轮战略部署</h1><p>上一小局未使用的手牌将继续保留。系统已从剩余牌库中为你补充 '+player.drawn.length+' 张新卡牌。</p></div></div><div class="v42-refill-layout">'+report.refill.map(column).join('')+'</div><div class="v42-refill-footer"><p>'+(game.training?'这是第二局开始前的独立教学演示，不影响正式游戏。':'补牌已完成。普通回合不会自动抽牌。')+'</p><button class="v42-button primary" data-action="finishRefill">'+(game.training?'完成教学':'开始本局')+'</button></div>';
}
