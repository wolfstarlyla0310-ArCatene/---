import {settings as B} from './config.mjs';

// Display-only skill descriptions and original, single-colour vector symbols.
// Each skill maps to a list so a card can display several ability badges.
export const abilityIcons={
 normal:[],
 synergy:[{name:'政策协同',rule:`同一战线中的每张政策协同卡，每有另一张同类卡就获得 +1，至多 +${B.synergyCap}。`,shape:'<circle cx="8" cy="7" r="3" fill="currentColor" stroke="none"/><circle cx="17" cy="8" r="2.7" fill="currentColor" stroke="none"/><path d="M2 19v-2c0-4 3-6 6-6s6 2 6 6v2zM15 19v-2c0-2-.6-3.5-1.5-4.5C19 10 22 14 22 17v2z" fill="currentColor" stroke="none"/>'}],
 coordination:[{name:'行政协调',rule:`行政协调在本方政府行时，该行其他非行政协调行动卡各获得 +${B.coordination}，实时计算。`,shape:'<path d="M12 7v5M5 12h14M5 12v5m7-5v5m7-5v5"/><path d="M8 2h8v5H8zM2 17h6v5H2zM9 17h6v5H9zM16 17h6v5h-6z" fill="currentColor" stroke="none"/>'}],
 accountability:[{name:'公开问责',rule:`官员腐败事件生效时获得 +${B.accountability}，仍受到公共事件减 ${B.eventPenalty} 的影响，实际支持最低为 0。`,shape:'<path d="M12 3v17M6 21h12M4 7h16M6 7l-4 7h8zM18 7l-4 7h8z"/><circle cx="12" cy="3" r="1.5" fill="currentColor" stroke="none"/>'}],
 summon:[{name:'连锁部署',rule:'部署连续报道时，若专题报道 M02 仍在己方牌库，则立即将其召集至本方媒体行；不在牌库时仅结算本卡。',shape:'<path d="M9 15l6-6M7 17l-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0M17 7l1-1a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0" transform="translate(1 0) scale(.9)" stroke-width="2.7"/>'}],
 recover:[{name:'档案复核',rule:'选择己方弃牌堆中的新闻报道 M01、专题报道 M02 或独立调查 M03，重新部署至本方媒体行；没有合法目标时仅结算本卡。',shape:'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="currentColor" stroke="none"/>'}],
 exchange:[{name:'信息获取',rule:`将卡牌部署至对方平台行，为对方提供有效支持；从原所属方牌库抽 ${B.exchangeDraw} 张，牌库不足时按实际数量抽取。`,shape:'<path d="M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7z"/><circle cx="12" cy="12" r="3.5" fill="currentColor" stroke="none"/>'}],
 filter:[{name:'手牌筛选',rule:'从己方牌库抽取 1 张，随后弃掉一张手牌（可弃刚抽到的牌）；牌库为空时跳过抽弃结算。',shape:'<path d="M3 3h18v4l-7 7v6l-4 2v-8L3 7z" fill="currentColor" stroke="none"/>'}],
 recommend:[{name:'推荐增益',rule:`选择本方平台行中已有的一张卡牌，使其有效支持增加 ${B.recommend} 点；没有其他合法目标时仅结算本卡。`,shape:'<path d="M3 20h18M5 16v-3h3v3m3 0v-6h3v6m3 0V6h3v10M4 9l6-5 4 2 6-4"/><path d="M15 2h5v5"/>'}],
 multi:[{name:'多战线部署',rule:'多渠道分发可选择部署至本方媒体行或互联网平台行中的一条战线，结算原有支持值。',shape:'<path d="M4 12h6m0 0l6-6h5m-11 6l6 6h5M17 2l4 4-4 4m0 4l4 4-4 4" stroke-width="2.5"/>'}],
 event:[{name:'公共事件',rule:`激活后，对应机构双方战线中的所有行动卡有效支持减 ${B.eventPenalty}，最低为 0；同类事件同局只允许一个生效，直到解除或小局结束。`,shape:'<path d="M5 15a4 4 0 1 1 1-8 6 6 0 0 1 11-1 4.8 4.8 0 0 1 2 9h-4l1-4-7 7 1-3z" fill="currentColor" stroke="none"/><path d="M12 13l-5 6h4l-1 5 7-8h-5z" fill="currentColor" stroke="none"/>'}],
 clarify:[{name:'事实澄清',rule:'消耗一次正常出牌机会，不占战线、不提供支持。解除双方全部生效公共事件，事件归原所属方弃牌堆，本卡进入己方弃牌堆，立即重新计算支持；无事件可使用，不产生免疫。',shape:'<circle cx="12" cy="12" r="4.3" fill="currentColor" stroke="none"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2" stroke-width="2.2"/>'}]
};

export const abilitiesFor=card=>abilityIcons[card.skill]||[];
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

function badge(ability){
 const name=escape(ability.name),rule=escape(ability.rule);
 return `<span class="v42-ability-icon" role="img" aria-label="${name}：${rule}" data-ability-name="${name}" data-ability-rule="${rule}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${ability.shape}</svg></span>`;
}

export function abilityBadges(card){
 const list=abilitiesFor(card);
 return list.length?`<span class="v42-ability-stack">${list.map(badge).join('')}</span>`:'';
}

export function abilityDetails(card){
 const list=abilitiesFor(card);
 return list.length?`<div class="v42-ability-details">${list.map(a=>`<div class="v42-ability-detail">${badge(a)}<div><strong>${escape(a.name)}</strong><p>${escape(a.rule)}</p></div></div>`).join('')}</div>`:`<p>${escape(card.effect)}</p>`;
}

// A score chip is optional for views whose artwork has no existing score box.
export function abilityArt(card,{score=false,cls=''}={}){
 const power=card.skill==='event'?'−'+B.eventPenalty:card.base;
 return `<span class="v42-card-art ${cls} ${score?'with-art-power':''}"><img src="${escape(card.art)}" alt="${escape(card.name)}" draggable="false">${score?`<b class="v42-art-power">${power}</b>`:''}${abilityBadges(card)}</span>`;
}

export function installAbilityTooltips(root){
 function clear(){root.querySelector('.v42-ability-tooltip')?.remove()}
 root.addEventListener('pointerover',event=>{
  const icon=event.target.closest('.v42-ability-icon');
  if(!icon||icon.contains(event.relatedTarget))return;
  const shell=icon.closest('.v42-shell');if(!shell)return;
  clear();
  const tooltip=document.createElement('aside');tooltip.className='v42-ability-tooltip';tooltip.setAttribute('role','tooltip');
  const name=document.createElement('strong'),rule=document.createElement('p');name.textContent=icon.dataset.abilityName;rule.textContent=icon.dataset.abilityRule;tooltip.append(name,rule);shell.append(tooltip);
  const bounds=shell.getBoundingClientRect(),anchor=icon.getBoundingClientRect(),gap=bounds.width*.006;
  const x=Math.max(gap,Math.min(anchor.right-bounds.left+gap,bounds.width-tooltip.offsetWidth-gap));
  const y=Math.max(gap,Math.min(anchor.top-bounds.top,bounds.height-tooltip.offsetHeight-gap));
  tooltip.style.left=x+'px';tooltip.style.top=y+'px';
 });
 root.addEventListener('pointerout',event=>{const icon=event.target.closest('.v42-ability-icon');if(icon&&!icon.contains(event.relatedTarget))clear()});
 window.addEventListener('resize',clear);
}
