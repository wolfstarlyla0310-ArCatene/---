import {names,settings as B} from './config.mjs';
import {definition} from './engine.mjs';

export function refillMarkup(game){
 const report=game.history.at(-1),next=report.round+1;
 const column=r=>{
  const cards=r.drawn.map((u,i)=>{
   const c=definition(u);
   const face=r.side==='player'?'<img src="'+c.art+'" alt="'+c.name+'" draggable="false"><strong>'+c.name+'</strong>':'<div class="v42-card-back"><span>众声之城</span><b>✦</b><small>公共认知</small></div>';
   return '<div class="v42-refill-card" style="--draw-index:'+i+'">'+face+'</div>';
  }).join('');
  return '<article class="v42-refill-panel '+r.side+'"><h2>'+names[r.side]+'</h2><div class="v42-refill-metrics"><div><span>继承手牌</span><b>'+r.inherited+'</b></div><i>+</i><div><span>新抽卡牌</span><b>'+r.drawn.length+'</b></div><i>=</i><div class="v42-refill-total"><span>下一局手牌</span><b>'+r.total+'</b></div></div><div class="v42-refill-cards">'+cards+'</div></article>';
 };
 return '<div class="v42-page-heading"><div><p class="v42-kicker">跨局手牌资源</p><h1>手牌继承与补牌</h1><p>双方各从已独立洗牌的牌库抽取 '+B.roundRefill+' 张，上一局剩余手牌全部保留。</p></div></div><div class="v42-refill-layout">'+report.refill.map(column).join('')+'</div><div class="v42-refill-footer"><p>'+(game.training?'这是第二局开始前的独立教学演示，不影响正式游戏。':'补牌已完成，进入下一场议题简报。普通回合不会自动抽牌。')+'</p><button class="v42-button primary" data-action="finishRefill">'+(game.training?'完成教学':'进入第 '+next+' 场')+'</button></div>';
}
