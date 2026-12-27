import {settings as B} from './config.mjs';

// Display-only skill descriptions and original, single-colour vector symbols.
// Each skill maps to a list so a card can display several ability badges.
export const abilityIcons={
 normal:[],
 material:[{name:'资料联动',rule:'新闻采编牌与己方新闻信源主题匹配时获得 +1，最多 +1，实时计算。',shape:'<path d="M9 15l6-6M7 17l-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0M17 7l1-1a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0" transform="translate(1 0) scale(.9)"/>'}],
 report:[{name:'报道联动',rule:'社会舆论牌与己方新闻采编主题匹配时获得 +1，最多 +1，通用标签匹配任意采编主题。',shape:'<path d="M3 3h14v12H3zM6 6h8M6 9h8M6 12h4M10 17h5l4 4v-4h3V9h-4"/>'}],
 exchange:[{name:'信息交换',rule:'部署至对方社会舆论区域，计入对方分数；己方从已解锁牌库抽2张，牌库不足按实际抽取，不获得报道联动。',shape:'<path d="M2 8q10-10 20 0-10 10-20 0zM3 17h18m-4-4 4 4-4 4M7 13l-4 4 4 4"/><circle cx="12" cy="8" r="2.5" fill="currentColor"/>'}],
 recover:[{name:'档案复核',rule:'选择己方弃牌堆中一张未复用的普通新闻信源牌重新部署，目标每张限一次。无合法目标不可使用。',shape:'<path d="M3 4h14v14H3zM6 8h8M6 11h5M17 12a5 5 0 1 1-4 8m0 0v-4m0 4h4"/>'}],
 event:[{name:'信息过载',rule:'双方社会舆论区域所有行动牌减2，最低0，同类效果不叠加。',shape:'<path d="M5 15a4 4 0 1 1 1-8 6 6 0 0 1 11-1 4.8 4.8 0 0 1 2 9h-4l1-4-7 7 1-3zM12 15l-4 5h4l-1 3 7-8h-5z" fill="currentColor" stroke="none"/>'}],
 clarify:[{name:'更正公告',rule:'解除信息过载并重新计算分数，不产生免疫；记录更正，不改变已经确认的事实。',shape:'<circle cx="12" cy="12" r="4.3" fill="currentColor"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>'}]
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
export function abilityArt(card,{score=false,cls='',power=card.base}={}){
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
