import {balance as B, cards, cardById as C, events, regions, regionOrder, tasks} from './config.mjs';
import * as E from './engine.mjs';

const root=document.querySelector('#screen');
const SAVE='city-slg-v1-save';
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{/* The game remains playable without persistent storage. */}};
let game=read(SAVE,null),preferences=read('city-settings',{volume:70,motion:true});
try{if(game){if(game.version!==1||!['brief','operate','confirm','result','story','keep','ending'].includes(game.phase))throw Error();E.assertState(game);}}catch{game=null;}
let page='menu',selected=null,keep=[],message='',modal=null,filter='all',drag=null,handScroll=0,suppressUntil=0;
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const signed=n=>n>0?`+${n}`:String(n);
const cardArt=id=>C[id].artwork;
const fallback={government:'assets/menu/menu-city.png',media:'assets/menu/menu-printing-press.png',platform:'assets/menu/menu-broadcast-tower.png',common:'assets/menu/menu-paper.png'};
const art=(src,alt='',backup='assets/menu/menu-city.png',cls='')=>`<img class="${cls}" src="${esc(src)}" alt="${esc(alt)}" draggable="false" data-fallback="${esc(backup)}">`;
function button(action,text,options={}){const {className='',disabled=false,attrs=''}=options;return `<button type="button" class="slg-button ${className}" data-action="${action}" ${disabled?'disabled':''} ${attrs}>${esc(text)}</button>`;}
function cardOption(id,action,text='选择',extra=''){const c=C[id];return `<article class="slg-card-option" style="--region-color:${regions[c.region].color}">${art(cardArt(id),c.name,fallback[c.region],'slg-option-art')}<div class="slg-card-meta"><span>${regions[c.region].icon} ${regions[c.region].name} · Lv.${c.level}</span><strong>${c.cost} 经费</strong></div><h3>${esc(c.name)}${c.consumedOnComplete?' ★':''}</h3><span class="slg-kind">${c.duration?`持续 ${c.duration} 回合`:'即时行动'}</span><p class="slg-effect">${esc(E.cardEffect(id))}</p><p class="slg-description">${esc(c.description)}</p>${button(action,text,{className:'slg-primary',attrs:`data-id="${id}" ${extra}`})}</article>`;}
function shell(content,classes=''){
  root.innerHTML=`<section class="slg-shell ${classes} ${preferences.motion?'':'slg-no-motion'}" aria-label="众声之城策略经营">${content}</section>`;
  for(const img of root.querySelectorAll('img[data-fallback]'))img.addEventListener('error',()=>{const src=img.dataset.fallback;if(src&&!img.dataset.failed){img.dataset.failed='true';img.src=src;}else img.hidden=true;},{once:false});
}
function top(title,subtitle='国家战略工作档案'){
  return `<div class="slg-mast"><div class="slg-brand">众声之城 <small>／ ${esc(subtitle)}</small></div><h2>${esc(title)}</h2><div class="slg-mast-actions">${button('rules','玩法说明',{className:'slg-small'})}${button('home','返回主菜单',{className:'slg-small'})}</div></div>`;
}
function showMenu(){
  page='menu';modal=null;message='';selected=null;root.className='';
  CityMenu.render(root,{title:'众声之城',genre:['A STRATEGY','TURN-BASED','GAME'],reduceMotion:!preferences.motion,actions:{start:()=>{page='prologue';render();},chapters:()=>{page='chapters';render();},catalog:()=>{page='catalog';filter='all';render();},settings:()=>{page='settings';render();}},footer:[{label:'众声之城 V5.0',action:()=>location.href='slg-v2.html'},{label:'玩法说明',action:()=>{page='rulesPage';render();}},{label:'项目介绍',action:()=>{page='about';render();}}]});
}

function prologue(){
  shell(`${top('序章','国际事务工作档案')}<div class="slg-prologue slg-doc"><div class="slg-prologue-copy"><div class="slg-kicker">国家战略决策室　／　第一期</div><h1>六期公报，<br>两份评估。</h1><div class="slg-rule"></div><p>你是美国的国家战略决策者。接下来的六个虚构国际事件中，你将统筹政府、媒体与互联网平台，运用有限经费争取战略竞争优势。</p><p>国家积分衡量战略结果，社会生活记录将呈现另一份独立评估。从第 3 回合起，你会读到与已发生行动相关的新闻和居民故事。</p><div class="slg-instructions"><div><b>08</b><span>每回合经费</span></div><div><b>05</b><span>每回合抽牌</span></div><div><b>06</b><span>固定回合数</span></div></div><div class="slg-steps"><b>操作方法</b><span>选中手牌或拖拽 → 部署至区域卡槽 → 检查项目进度 → 结束回合</span></div><div class="slg-actions">${button('new','开始新局',{className:'slg-primary'})}${game&&game.phase!=='ending'?button('resume',`继续第 ${game.round} 回合`):''}</div><small class="slg-footnote">本游戏使用虚构事件和抽象规则。卡牌效果及社会结果属于游戏情境。</small></div><div class="slg-prologue-art">${art('assets/slg/events/event_1.jpg','国际合作协商',fallback.government)}<div class="slg-photo-stamp">第一期<br>工作准备</div></div></div>`, 'slg-document-shell');renderModal();
}
function forecast(s){const f=s.forecast;return `<div class="slg-forecast"><strong>${esc(f.action)}</strong><div><span>基础产出</span><b>+${f.base}</b></div><div><span>状态修正</span><b>${signed(f.state)}</b></div><div><span>合作修正</span><b>${signed(f.cooperation)}</b></div><div class="slg-forecast-total"><span>预计增长</span><b>+${f.total}</b></div></div>`;}
function taskLine(s,id,type){if(!id)return `<div class="slg-task none"><span>${type}</span><strong>本回合无可选任务</strong></div>`;const done=E.taskMet(s,id);const reward=type==='阶段目标'?(s.round<=2?'教学':`+${B.fixedReward} 分`):`+${B.optionalReward} 分`;return `<div class="slg-task ${done?'is-done':''}"><div><span>${type}</span><b>${done?'已达成':reward}</b></div><strong>${esc(tasks[id].title)}</strong></div>`;}
function brief(){
  const s=game,e=E.eventFor(s);
  shell(`${top(`第 ${s.round}／6 回合 · 国际事件简报`)}<div class="slg-brief slg-doc"><div class="slg-brief-main"><div class="slg-kicker">国际新闻公报　　第 ${String(s.round).padStart(2,'0')} 期</div><h1>${esc(e.title)}</h1><div class="slg-rule"></div>${art(e.artwork,e.title,fallback.government,'slg-brief-image')}<p class="slg-lead">${esc(e.body)}</p><div class="slg-event-rule"><strong>临时规则</strong><p>${esc(e.rule)}</p></div></div><aside class="slg-brief-sidebar"><div class="slg-resource-paper"><h3>本期准备</h3><div><span>国家经费</span><b>${s.budget} <small>（+${B.income}）</small></b></div><div><span>当前手牌</span><b>${s.hand.length} <small>张</small></b></div><div><span>本国 / 对方</span><b>${s.playerScore} / ${s.opponentScore}</b></div></div><h3>本期工作目标</h3>${taskLine(s,s.fixedTask,'阶段目标')}${taskLine(s,s.optionalTask,'可选任务')}<h3>对方国家 · 行动预告</h3>${forecast(s)}${button('operate','进入国家经营',{className:'slg-primary slg-wide'})}</aside></div>`, 'slg-document-shell');renderModal();
}
function tile(s,id){const c=C[id];const selectedClass=selected===id?'is-selected':'';const legal=E.legalSlots(s,id).length;const cost=E.actualCost(s,id);return `<article class="slg-hand-card ${selectedClass} ${legal?'':'is-unavailable'}" draggable="false" tabindex="0" role="button" aria-label="选择${esc(c.name)}" aria-pressed="${selected===id}" data-action="select" data-card="${id}" style="--region-color:${regions[c.region].color}"><div class="slg-card-top"><span>${regions[c.region].icon} ${regions[c.region].name} Lv.${c.level}</span><b class="slg-cost" title="实际费用">${cost}${cost!==c.cost?`<del>${c.cost}</del>`:''}</b></div>${art(cardArt(id),c.name,fallback[c.region],'slg-hand-art')}<h3>${esc(c.name)}${c.consumedOnComplete?' ★':''}</h3><div class="slg-kind">${c.duration?`持续 ${c.duration} 回合`:'即时行动'}</div><p class="slg-card-effect">${esc(E.cardEffect(id))}</p><div class="slg-card-bottom"><span>${legal?'可部署':'暂无可用卡槽'}</span><button class="slg-detail-link" data-action="detail" data-id="${id}" aria-label="查看${esc(c.name)}详情">详情</button></div></article>`;}
function slotMarkup(s,region,index,slot){
  const r=s.regions[region];const temp=index>=r.level;const attrs=`data-region="${region}" data-index="${index}"`;
  if(slot){const c=C[slot.cardId];return `<button type="button" class="slg-slot occupied ${c.kind==='project'?'project':'instant'}" data-action="project" ${attrs}><span class="slg-slot-caption">${c.kind==='project'?'持续项目':'即时行动'} · 卡槽 ${index+1}</span><div class="slg-slot-main">${art(cardArt(c.id),c.name,fallback[c.region],'slg-slot-art')}<span><strong>${esc(c.name)}</strong><small>${c.kind==='project'?`阶段 ${slot.progress}/${slot.duration}`:'本期已执行'}</small></span></div>${c.kind==='project'?`<div class="slg-progress" aria-label="进度 ${slot.progress}/${slot.duration}">${Array.from({length:slot.duration},(_,i)=>`<i class="${i<slot.progress?'filled':''}"></i>`).join('')}</div><small>已得 +${slot.earned} 分 · 管理项目</small>`:`<small>已得 +${slot.earned} 分 · 回合末释放</small>`}</button>`;}
  const reason=selected?E.deployReason(s,selected,region,index):'';const valid=selected&&!reason;return `<button type="button" class="slg-slot empty ${temp?'temporary':''} ${valid?'is-target':''} ${selected&&reason?'is-blocked':''}" data-action="slot" ${attrs} aria-label="${regions[region].name} 卡槽 ${index+1}${temp?' 临时':''}${reason?' '+esc(reason):''}"><span class="slg-slot-caption">${temp?'临时卡槽':`卡槽 ${String(index+1).padStart(2,'0')}`}</span><b>${valid?'部署＋':'＋'}</b><small class="slg-slot-hint">${esc(valid?`支付 ${E.actualCost(s,selected)} 经费`:reason||'待部署')}</small></button>`;
}
function regionRow(s,region){const r=s.regions[region],meta=regions[region];const error=E.upgradeReason(s,region);const up=r.level>=B.maxLevel?'已满级':r.upgraded?'本期已升级':`升级 Lv.${r.level+1} · ${B.upgrade[r.level+1]} 经费`;return `<section class="slg-region" style="--region-color:${meta.color}"><div class="slg-region-header">${art(`assets/slg/regions/${region}_${r.level}.jpg`,`${meta.name} Lv.${r.level}`,fallback[region],'slg-region-art')}<div><span class="slg-region-mark">${meta.icon}</span><h3>${meta.name}</h3><strong>Lv.${r.level}</strong><small>${meta.role}</small></div>${button('upgrade',up,{className:'slg-upgrade',disabled:!!error,attrs:`data-region="${region}" title="${esc(error||'新增 1 个常规卡槽并三选一奖励卡')}"`})}</div><div class="slg-slots">${r.slots.map((slot,index)=>slotMarkup(s,region,index,slot)).join('')}${Array.from({length:Math.max(0,(region==='platform'&&s.round===4?4:3)-r.slots.length)},(_,i)=>`<div class="slg-locked-slot"><span>未解锁</span><small>Lv.${Math.min(3,r.level+i+1)}</small></div>`).join('')}</div></section>`;}
function side(s){const e=E.eventFor(s);return `<aside class="slg-intelligence"><div class="slg-intel-title"><span>本期简报</span>${button('briefDetail','查阅',{className:'slg-small'})}</div><h2>${esc(e.title)}</h2><div class="slg-rule-text"><span>临时规则</span><p>${esc(e.rule)}</p></div>${taskLine(s,s.fixedTask,'阶段目标')}${taskLine(s,s.optionalTask,'可选任务')}<h3>对方国家行动</h3>${forecast(s)}${s.discounts.length?`<div class="slg-discounts"><span>可用减免</span><p>${esc(s.discounts.map(d=>`${d.scope==='project'?'下一张持续项目':'下一张卡'} −${d.amount}`).join(' / '))}</p></div>`:''}</aside>`;}
function board(){
  const s=game;
  if(selected&&!s.hand.includes(selected))selected=null;
  const info=selected?`${C[selected].name} · 实付 ${E.actualCost(s,selected)} 经费 · 选择高亮卡槽`:'点击手牌，再点击目标卡槽，亦可直接拖拽部署。';
  shell(`<div class="slg-dashboard-top"><div class="slg-dashboard-brand"><strong>众声之城</strong><small>国家战略经营</small></div><div class="slg-dashboard-stat"><span>回合</span><b>${String(s.round).padStart(2,'0')}<small> / 06</small></b></div><div class="slg-dashboard-stat budget"><span>国家经费</span><b>${s.budget}<small> 点</small></b></div><div class="slg-dashboard-stat"><span>本国战略积分</span><b>${s.playerScore}</b></div><div class="slg-dashboard-stat opponent"><span>对方国家积分</span><b>${s.opponentScore}<small> (+${s.forecast.total})</small></b></div><div class="slg-dashboard-tools">${button('rules','玩法说明',{className:'slg-small'})}${button('home','返回首页',{className:'slg-small'})}</div></div><div class="slg-board"><section class="slg-region-stack"><div class="slg-board-heading"><h2>国家经营区域</h2><span>共有 ${E.slots(s).filter(p=>!p.slot).length} 个空闲卡槽</span></div>${regionOrder.map(region=>regionRow(s,region)).join('')}<div class="slg-statusline" role="status"><span class="${message?'alert':''}">${esc(message||info)}</span>${selected?button('clear','取消选择',{className:'slg-small'}):''}</div></section>${side(s)}</div><section class="slg-hand"><div class="slg-hand-top"><h2>手牌 <b>${s.hand.length}</b></h2><span>抽牌堆 ${s.drawPile.length}　弃牌堆 ${s.discardPile.length}　消耗区 ${s.spentPile.length}</span>${button('deck','查看牌库',{className:'slg-small'})}${button('end','结束回合',{className:'slg-primary slg-end-button',disabled:!!s.pending||s.phase!=='operate'})}</div><div class="slg-hand-scroll" aria-label="手牌列表">${s.hand.length?s.hand.map(id=>tile(s,id)).join(''):'<div class="slg-empty-hand">当前没有手牌。可以升级区域取得奖励卡，或结束回合。</div>'}</div></section>`, 'slg-dashboard');
  const tray=root.querySelector('.slg-hand-scroll');tray.scrollLeft=handScroll;tray.addEventListener('scroll',()=>{handScroll=tray.scrollLeft;});renderModal();
}
function entryText(a){const n=a.cardId?E.cardName(a.cardId):'';const region=a.region?regions[a.region]?.name:'';const extra=a.extra?'（额外推进）':'';const score=a.score?`　+${a.score} 分`:'';const synergy=a.synergy?'　协同完成':'';switch(a.type){
    case'upgrade':return `${region}升级至 Lv.${a.level}，支付 ${a.payment} 经费`;
    case'reward':return `获得奖励卡 ${n}`;
    case'deploy':return `${region}部署${n}，支付 ${a.payment} 经费${score}${synergy}`;
    case'stage':return `${n}推进 ${a.stage}/${a.duration}${extra}${score}`;
    case'complete':return `${n}项目完成${extra}${score}${synergy}${a.refund?`　返还 ${a.refund} 经费`:''}`;
    case'cancel':return `撤销${n}，释放卡槽（不返还经费）`;
    case'recover':return `回收${n}至手牌`;
    case'taskReward':return `目标达成：${tasks[a.task].title}${score}`;
    case'eventReward':return `本期公开信息奖励：${n}${score}`;
    default:return a.type;
  }}
function result(){const s=game,r=s.roundReport;return shell(`${top(`第 ${s.round}／6 回合 · 结算报告`)}<div class="slg-result slg-doc"><div class="slg-result-left"><div class="slg-kicker">战略工作总结 · 第 ${s.round} 期</div><h1>本期战略结算</h1><div class="slg-score-pair"><div><span>本国战略积分</span><strong>${r.playerScore}</strong><b>本期 +${r.playerGain}</b></div><div><span>对方战略积分</span><strong>${r.opponentScore}</strong><b>本期 +${r.opponentGain}</b></div></div><div class="slg-score-rule"></div><h3>阶段目标与任务</h3><p>${esc(tasks[s.fixedTask].title)}　<b class="${r.fixed?'slg-good':'slg-muted'}">${r.fixed?'已达成':'未达成'}${r.fixed&&s.round>2?` · +${B.fixedReward} 分`:''}</b></p>${s.optionalTask?`<p>${esc(tasks[s.optionalTask].title)}　<b>${r.optional?`已达成 · +${B.optionalReward} 分`:'未达成'}</b></p>`:''}<h3>在建项目</h3>${r.projects.length?`<div class="slg-project-summary">${r.projects.map(p=>`<div><span>${E.cardName(p.cardId)}</span><b>${p.progress}/${p.duration}</b><small>已得 ${p.earned} 分</small></div>`).join('')}</div>`:'<p class="slg-muted">本期没有跨回合项目。</p>'}<p>剩余经费 <b>${r.budget}</b> 点</p>${button('afterResult',s.round===6?'查看年度评估':s.storyQueue.length?'查看社会反馈':'整理手牌',{className:'slg-primary'})}</div><aside class="slg-result-ledger"><h2>行动记录</h2><div class="slg-ledger-list">${r.entries.length?r.entries.map(a=>`<div><small>${String(a.seq).padStart(2,'0')}</small><span>${esc(entryText(a))}</span></div>`).join(''):'<p>本期未部署任何行动。</p>'}</div><h3>对方行动</h3>${forecast(s)}</aside></div>`,'slg-document-shell');}
function storyView(){const s=game,st=s.storyQueue[s.storyIndex];shell(`${top(`第 ${s.round} 回合 · ${st.kind==='news'?'社会新闻':'人物记录'}`)}<div class="slg-story slg-doc"><div class="slg-story-art">${art(st.artwork,st.title,'assets/slg/events/event_5.jpg')}</div><div class="slg-story-copy"><div class="slg-kicker">${st.kind==='news'?'公共新闻档案':'居民生活记录'}　${s.storyIndex+1}/${s.storyQueue.length}</div><h1>《${esc(st.title)}》</h1><div class="slg-rule"></div><p class="slg-lead">${esc(st.body)}</p>${st.related?`<div class="slg-source"><strong>关联记录</strong><p>第 ${st.related.round} 回合 · ${esc(E.cardName(st.related.cardId))}</p></div>`:'<div class="slg-source">事件背景 · 本期未匹配到对应行动记录。</div>'}${button('nextStory','继续',{className:'slg-primary'})}</div></div>`,'slg-document-shell');}
function keepView(){const s=game;shell(`${top('手牌整理')}<div class="slg-keep slg-doc"><div class="slg-keep-heading"><div><div class="slg-kicker">结束第 ${s.round} 回合</div><h1>保留下一期的工作计划</h1><p>最多保留 ${B.keep} 张未使用手牌，其余进入弃牌堆。也可以不保留。</p></div><div class="slg-keep-counter"><b>${keep.length}/${B.keep}</b><span>已选</span>${button('keepConfirm','确认并开始下一回合',{className:'slg-primary'})}</div></div><div class="slg-keep-message" role="status">${esc(message)}</div><div class="slg-keep-grid">${s.hand.length?s.hand.map(id=>`<div class="slg-keep-item ${keep.includes(id)?'kept':''}">${cardOption(id,'toggleKeep',keep.includes(id)?'✓ 已保留':'保留此卡')}</div>`).join(''):'<p>当前手牌已全部使用，可以直接进入下一期。</p>'}</div></div>`,'slg-document-shell');}
function ending(){const s=game,e=s.ending;const conclusion=e.result==='win'?'本国累计战略积分高于对方。':e.result==='draw'?'双方累计战略积分相同。':'本国累计战略积分低于对方。';shell(`${top('年度评估 · 最终报告')}<div class="slg-ending slg-doc"><div class="slg-ending-head"><div><div class="slg-kicker">六回合工作记录　／　年度公报</div><h1>${esc(e.title)}</h1><p class="slg-lead">${esc(e.body)}</p></div><div class="slg-final-score"><span>${esc(e.resultLabel)}</span><b>${s.playerScore} : ${s.opponentScore}</b><small>${conclusion}</small></div></div><div class="slg-ending-body"><section><h2>社会结局 · ${esc(e.typeName)}</h2><div class="slg-dimensions">${e.report.map(d=>`<article><div><h3>${esc(d.name)}</h3><strong class="${d.tier}">${esc(d.label)}</strong></div><p>${esc(d.text)}</p>${d.related.length?`<small>相关行动 ${esc([...new Set(d.related.map(a=>E.cardName(a.cardId)))].join('、'))}</small>`:'<small>本局没有直接相关的已结算行动。</small>'}</article>`).join('')}</div></section><aside class="slg-ending-record"><h2>人物回访</h2>${e.person?`${art(e.person.artwork,e.person.title,'assets/slg/stories/resident.jpg','slg-ending-art')}<h3>《${esc(e.person.title)}》</h3><p>${esc(e.person.body)}</p>${e.person.related?`<small>关联：第 ${e.person.related.round} 回合 · ${E.cardName(e.person.related.cardId)}</small>`:''}`:'<p>年度档案已整理，后续观察仍在持续。</p>'}<h3>报道档案</h3>${s.storyHistory.filter(x=>x.round<6).map(x=>`<p>第 ${x.round} 期 · ${esc(x.title)}</p>`).join('')}${e.unfinished.length?`<h3>未完成项目</h3>${e.unfinished.map(p=>`<p>${E.cardName(p.cardId)} · ${p.progress}/${p.duration} · 已得 ${p.earned} 分</p>`).join('')}`:''}</aside></div><div class="slg-ending-footer">${button('new','重新开始',{className:'slg-primary'})}${button('home','返回主菜单')}</div></div>`,'slg-document-shell');renderModal();}

const ruleText=`<div class="slg-rules"><h3>经费与回合</h3><p>固定 6 回合，每回合获得 8 点国家经费并额外抽 5 张卡。未使用经费保留。没有行动点。</p><h3>区域与升级</h3><p>政府、媒体和互联网平台初始 Lv.1，各有 1 个常规卡槽。花费 4 点升级 Lv.2，花费 6 点升级 Lv.3。每区域每回合最多升级一级，每次新增卡槽并三选一奖励卡。</p><h3>部署及项目</h3><p>选中手牌并点击符合归属与等级的空槽，或拖拽到卡槽。即时卡立刻结算，回合末释放。持续项目每回合结算推进一次，完成后释放。撤销项目不返还经费，特殊 ★ 项目成功完成后移出牌库。</p><h3>抽牌、弃牌与保留</h3><p>初始 15 种基础卡各一张，升级卡进入手牌并加入循环。抽牌堆不足时洗入弃牌堆。回合 1–5 可保留最多 2 张手牌。</p><h3>事件与目标</h3><p>每回合公开一项事件及对方行动预测。前两回合目标为教学，第 3–6 回合阶段目标奖励 2 分，可选任务奖励 1 分。失败不扣分。</p><h3>两份评估</h3><p>第六回合比较双方累计战略积分，同时呈现信息透明度、认知自主性、新闻独立性、社会信任的定性报告，以及实际行动相关的社会叙事。</p></div>`;
function chapters(){shell(`${top('国际事件档案')}<div class="slg-archive slg-doc"><div class="slg-archive-heading"><div><h1>六期国际公报</h1><p>事件按固定顺序发生。点击查看简报；游戏将在年度评估后结束。</p></div>${game&&game.phase!=='ending'?button('resume',`继续第 ${game.round} 回合`,{className:'slg-primary'}):button('prologue','开始新局',{className:'slg-primary'})}</div><div class="slg-event-grid">${events.map(e=>`<article>${art(e.artwork,e.title,fallback.government)}<div><small>第 ${e.round} 回合</small><h3>${esc(e.title)}</h3><p>${esc(e.rule)}</p>${button('eventDetail','查看简报',{attrs:`data-round="${e.round}"`})}</div></article>`).join('')}</div></div>`,'slg-document-shell');renderModal();}
function catalog(){const shown=cards.filter(c=>filter==='all'||c.region===filter);shell(`${top('资料图鉴')}<div class="slg-archive slg-doc"><div class="slg-archive-heading"><div><h1>卡牌档案 · ${cards.length} 种</h1><p>基础卡、升级候选与协同效果。三选一升级中未选的卡不会进入本局牌库。</p></div><div class="slg-filters">${['all',...regionOrder,'common'].map(r=>button('filter',r==='all'?'全部':regions[r].name,{className:filter===r?'slg-primary':'',attrs:`data-region="${r}"`})).join('')}</div></div><div class="slg-catalog-grid">${shown.map(c=>cardOption(c.id,'detail','查看详情')).join('')}</div></div>`,'slg-document-shell');renderModal();}
function settings(){shell(`${top('游戏设置')}<div class="slg-settings slg-doc"><h1>游戏设置</h1><div class="slg-rule"></div><label>音量 <input type="range" id="slg-volume" min="0" max="100" value="${preferences.volume}"><output id="slg-volume-value">${preferences.volume}%</output></label><label><input type="checkbox" id="slg-motion" ${preferences.motion?'checked':''}> 启用菜单动效</label>${button('home','返回主菜单',{className:'slg-primary'})}</div>`,'slg-document-shell');}
function information(){const rulesPage=page==='rulesPage';shell(`${top(rulesPage?'玩法说明':'项目介绍')}<div class="slg-info-page slg-doc"><div><div class="slg-kicker">众声之城 · SLG V1.0</div><h1>${rulesPage?'经营与卡牌规则':'一份战略记录，两份社会叙事'}</h1><div class="slg-rule"></div>${rulesPage?ruleText:`<p class="slg-lead">《众声之城》是一款六回合国家战略经营与卡牌构筑游戏。通过政府、媒体和互联网平台的资源调配、建设与项目管理，玩家将面对一系列原创的虚构国际事件。</p><h3>战略经营</h3><p>在有限预算中选择发展方向，完成项目、升级区域、构筑牌库并与系统国家进行战略竞争。</p><h3>社会反馈</h3><p>第 3 回合起，报刊与居民记录呈现实际行动和社会环境之间的关系。终局独立比较战略积分并呈现四维社会状态。</p><h3>虚构情境</h3><p>事件、卡牌与数值均属于游戏的抽象规则，旨在呈现信息、新闻独立性与公共责任之间的复杂关系。</p>`}${button('prologue','开始游戏',{className:'slg-primary'})}</div>${art('assets/slg/events/event_6.jpg','年度工作报告',fallback.government,'slg-info-art')}</div>`,'slg-document-shell');if(modal)renderModal();}
function modalHtml(title,content,{wide=false,close=true}={}){return `<div class="slg-modal-backdrop"><section class="slg-modal ${wide?'wide':''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h2>${esc(title)}</h2>${close?button('close','关闭',{className:'slg-small'}):''}</header>${message?`<p class="slg-modal-message" role="status">${esc(message)}</p>`:''}<div class="slg-modal-content">${content}</div></section></div>`;}
function detail(id){const c=C[id];return `<div class="slg-detail">${art(cardArt(id),c.name,fallback[c.region])}<div><div class="slg-kicker">${esc(c.id)} · ${regions[c.region].name} Lv.${c.level}</div><h2>${esc(c.name)}${c.consumedOnComplete?' ★':''}</h2><p><b>费用 ${c.cost} 经费</b>　${c.duration?`持续 ${c.duration} 回合`:'即时行动'}</p><p class="slg-lead">${esc(E.cardEffect(id))}</p><p>${esc(c.description)}</p><p>归属：${c.region==='common'?'任一经营区域':regions[c.region].name}。${c.consumedOnComplete?'成功完成后移出本局牌库。':'通常释放卡槽后进入弃牌堆。'}</p>${c.synergy?`<p>协同条件：${esc(c.synergy.text)}。</p>`:''}</div></div>`;}
function renderModal(){
  let html='';const s=game;
  if(page==='game'&&s?.pending?.type==='reward'){const p=s.pending;html=modalHtml(`${regions[p.region].name} Lv.${p.level} · 奖励三选一`,`<p>升级已支付经费并解锁新卡槽。任选一张加入当前手牌，其余候选本局不可获得。</p><div class="slg-options">${p.candidates.map(id=>cardOption(id,'reward','选择此卡')).join('')}</div>`,{wide:true,close:false});}
  else if(page==='game'&&s?.pending?.type==='recover'){html=modalHtml('全球新闻专题 · 回收新闻材料',`<p>可从弃牌堆选取一张基础媒体卡加入手牌，也可放弃。</p><div class="slg-options">${s.pending.candidates.map(id=>cardOption(id,'recover','回收此卡')).join('')}</div>${button('skipRecover','放弃回收')}`,{wide:true,close:false});}
  else if(page==='game'&&s?.phase==='confirm'){html=modalHtml('结束本回合？',`<p>${s.hand.some(id=>E.legalSlots({...s,phase:'operate'},id).length)?'仍有可部署的手牌。':''}确认后将推进项目、检查任务，并结算双方积分。</p><div class="slg-actions">${button('cancelEnd','继续经营')}${button('settle','确认结算',{className:'slg-primary'})}</div>`,{close:false});}
  else if(modal){switch(modal.type){
    case'rules':html=modalHtml('玩法说明',ruleText);break;
    case'detail':html=modalHtml('卡牌详情',detail(modal.id));break;
    case'event':{const e=events[modal.round-1];html=modalHtml(`第 ${e.round} 回合 · ${e.title}`,`${art(e.artwork,e.title,fallback.government,'slg-modal-event-art')}<p>${esc(e.body)}</p><p><b>临时规则</b>　${esc(e.rule)}</p><p><b>阶段目标</b>　${esc(tasks[e.fixed].title)}</p><p><b>对方基础行动</b>　${esc(e.opponent)} · +${e.base} 分</p>${page==='game'&&s.round===e.round?forecast(s):''}`);break;}
    case'project':{const {region,index}=modal,p=s.regions[region].slots[index],c=p&&C[p.cardId];if(!p||!c){modal=null;break;}html=modalHtml(c.kind==='project'?'持续项目管理':'已部署行动',`${detail(c.id)}<div class="slg-project-detail"><strong>${regions[region].name} · 卡槽 ${index+1}</strong><p>${c.kind==='project'?`进度 ${p.progress}/${p.duration}，已结算 ${p.earned} 积分，预计基础剩余 ${c.stages.slice(p.progress).reduce((a,b)=>a+b,0)} 积分。${p.targetId?` 指定目标 ${E.cardName(p.targetId.split('-')[0])}。`:''}`:`已取得 ${p.earned} 积分，回合结束释放卡槽。`}</p>${c.kind==='project'?button('cancelProject','撤销项目',{className:'slg-danger',attrs:`data-region="${region}" data-index="${index}"`}):''}</div>`);break;}
    case'cancelProject':html=modalHtml('确认撤销持续项目？',`<p>立即释放卡槽，已发生收益保留，已支付经费不退还。</p><div class="slg-actions">${button('close','保留项目')}${button('confirmCancel','确认撤销',{className:'slg-danger',attrs:`data-region="${modal.region}" data-index="${modal.index}"`})}</div>`);break;
    case'target':html=modalHtml('公共信息治理体系 · 指定推进目标',`<p>完成时若目标仍存在并有剩余阶段，将额外推进一次。基础收益不受影响。</p><div class="slg-target-list">${E.projects(s).map(p=>button('target',`${E.cardName(p.slot.cardId)} · ${p.slot.progress}/${p.slot.duration}`,{attrs:`data-project="${p.slot.projectId}"`})).join('')}</div>`);break;
    case'deck':html=modalHtml('当前牌库',`<p>抽牌堆 ${s.drawPile.length}　手牌 ${s.hand.length}　弃牌堆 ${s.discardPile.length}　占用 ${E.slots(s).filter(x=>x.slot).length}　消耗 ${s.spentPile.length}</p><div class="slg-deck-list">${s.owned.map(id=>{const location=s.hand.includes(id)?'手牌':s.drawPile.includes(id)?'抽牌堆':s.discardPile.includes(id)?'弃牌堆':s.spentPile.includes(id)?'消耗区':'已部署';return `<div><span>${esc(E.cardName(id))}</span><b>${location}</b></div>`;}).join('')}</div>`);break;
    case'home':html=modalHtml('返回主菜单？',`<p>当前进度已保存，可以从开始游戏或事件档案继续。</p><div class="slg-actions">${button('close','继续游戏')}${button('confirmHome','返回主菜单',{className:'slg-primary'})}</div>`);break;
    case'new':html=modalHtml('开始新局？',`<p>本局存档将被替换，新的六回合将从初始经费、牌库与区域等级开始。</p><div class="slg-actions">${button('close','取消')}${button('confirmNew','开始新局',{className:'slg-primary'})}</div>`);break;
  }}
  if(html)root.querySelector('.slg-shell').insertAdjacentHTML('beforeend',html);
  for(const img of root.querySelectorAll('.slg-modal img[data-fallback]'))img.onerror=()=>{if(!img.dataset.failed){img.dataset.failed='true';img.src=img.dataset.fallback;}else img.hidden=true;};
}
function render(){if(page==='menu'){showMenu();return;}if(page==='prologue'){prologue();return;}if(page==='chapters'){chapters();return;}if(page==='catalog'){catalog();return;}if(page==='settings'){settings();if(modal)renderModal();return;}if(page==='rulesPage'||page==='about'){information();return;}if(!game){showMenu();return;}
  ({brief,operate:board,confirm:board,result,story:storyView,keep:keepView,ending}[game.phase]||brief)();
  if(game.phase==='ending'){const heading=root.querySelector('.slg-ending-head');if(heading){heading.insertAdjacentHTML('afterbegin',art(`assets/slg/endings/${game.ending.type}.jpg`,game.ending.typeName,'assets/slg/stories/resident.jpg','slg-ending-theme'));}}
  if(!root.querySelector('.slg-modal-backdrop'))renderModal();
}
function save(){if(game){E.assertState(game);write(SAVE,game);}}
function mutate(action){try{action();save();message='';render();}catch(error){message=error.message;render();}}
function newGame(){game=E.createGame();page='game';selected=null;keep=[];handScroll=0;message='';modal=null;save();render();}
function requestDeploy(id,region,index){if(!id){message='请先选择一张手牌。';render();return;}const error=E.deployReason(game,id,region,index);if(error){message=error;render();return;}
  if(C[id].completion.accelerate&&E.projects(game).length){modal={type:'target',id,region,index};message='';render();return;}
  mutate(()=>{E.deploy(game,id,region,index);selected=null;modal=null;});
}
function clickAction(action,data){
  if(action==='home'){if(page==='game'&&game?.phase!=='ending'){modal={type:'home'};message='';render();}else showMenu();return;}
  if(action==='confirmHome'){save();showMenu();return;}
  if(action==='rules'){modal={type:'rules'};message='';render();return;}
  if(action==='close'){modal=null;message='';render();return;}
  if(action==='prologue'){page='prologue';modal=null;render();return;}
  if(action==='new'){if(game&&game.phase!=='ending'){modal={type:'new'};render();}else newGame();return;}
  if(action==='confirmNew'){newGame();return;}
  if(action==='resume'){page='game';modal=null;selected=null;keep=[];message='';render();return;}
  if(action==='filter'){filter=data.region;render();return;}
  if(action==='detail'){modal={type:'detail',id:data.id};message='';render();return;}
  if(action==='eventDetail'||action==='briefDetail'){modal={type:'event',round:Number(data.round||game.round)};message='';render();return;}
  if(!game||page!=='game')return;
  const region=data.region,index=Number(data.index),id=data.id||data.card;
  switch(action){
    case'operate':mutate(()=>E.openBrief(game));break;
    case'select':selected=selected===id?null:id;message='';render();break;
    case'clear':selected=null;message='';render();break;
    case'slot':requestDeploy(selected,region,index);break;
    case'upgrade':mutate(()=>E.upgrade(game,region));break;
    case'reward':mutate(()=>E.chooseReward(game,id));break;
    case'recover':mutate(()=>E.recover(game,id));break;
    case'skipRecover':mutate(()=>E.recover(game));break;
    case'project':modal={type:'project',region,index};message='';render();break;
    case'cancelProject':modal={type:'cancelProject',region,index};render();break;
    case'confirmCancel':mutate(()=>{E.cancelProject(game,region,index);modal=null;});break;
    case'target':{const target=modal;mutate(()=>{E.deploy(game,target.id,target.region,target.index,data.project);selected=null;modal=null;});break;}
    case'deck':modal={type:'deck'};message='';render();break;
    case'end':mutate(()=>E.requestEnd(game));break;
    case'cancelEnd':mutate(()=>E.cancelEnd(game));break;
    case'settle':mutate(()=>{E.settle(game);selected=null;keep=[];modal=null;});break;
    case'afterResult':mutate(()=>E.advanceResult(game));break;
    case'nextStory':mutate(()=>E.advanceStory(game));break;
    case'toggleKeep':if(keep.includes(id)){keep=keep.filter(x=>x!==id);message='';}else if(keep.length<B.keep){keep.push(id);message='';}else message=`最多保留 ${B.keep} 张手牌。请先取消一张。`;render();break;
    case'keepConfirm':mutate(()=>{E.keepCards(game,keep);keep=[];selected=null;handScroll=0;});break;
  }
}
root.addEventListener('click',event=>{
  const el=event.target.closest('[data-action]');if(!el||!root.contains(el)||page==='menu'||el.disabled)return;
  if(el.dataset.action==='select'&&performance.now()<suppressUntil)return;
  const backdrop=root.querySelector('.slg-modal-backdrop');if(backdrop&&!backdrop.contains(el))return;
  clickAction(el.dataset.action,el.dataset);
});
root.addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&event.target.matches('.slg-hand-card')){event.preventDefault();clickAction('select',event.target.dataset);}if(event.key==='Escape'&&modal){modal=null;message='';render();}});
root.addEventListener('input',event=>{if(event.target.id==='slg-volume'){preferences.volume=Number(event.target.value);root.querySelector('#slg-volume-value').value=preferences.volume+'%';write('city-settings',preferences);}if(event.target.id==='slg-motion'){preferences.motion=event.target.checked;write('city-settings',preferences);}});
root.addEventListener('pointerdown',event=>{
  const card=event.target.closest('.slg-hand-card');
  if(!card||event.target.closest('button')||event.button!==0||event.pointerType==='touch'||!game||game.phase!=='operate'||game.pending||modal)return;
  drag={id:card.dataset.card,card,pointer:event.pointerId,x:event.clientX,y:event.clientY,active:false,ghost:null};
});
window.addEventListener('pointermove',event=>{
  if(!drag||drag.pointer!==event.pointerId)return;
  if(!drag.active){
    if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<8)return;
    drag.active=true;selected=drag.id;drag.card.setPointerCapture(event.pointerId);
    drag.card.classList.add('is-selected');
    for(const slot of root.querySelectorAll('.slg-slot.empty')){
      const error=E.deployReason(game,drag.id,slot.dataset.region,Number(slot.dataset.index));
      slot.classList.toggle('is-target',!error);slot.classList.toggle('is-blocked',!!error);slot.querySelector('.slg-slot-hint').textContent=error||`支付 ${E.actualCost(game,drag.id)} 经费`;
    }
    drag.ghost=document.createElement('div');drag.ghost.className='slg-drag-ghost';drag.ghost.textContent=C[drag.id].name;document.body.append(drag.ghost);
  }
  event.preventDefault();drag.ghost.style.left=`${event.clientX}px`;drag.ghost.style.top=`${event.clientY}px`;
  const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('.slg-slot');
  for(const slot of root.querySelectorAll('.slg-slot.drag-hover'))slot.classList.remove('drag-hover');target?.classList.add('drag-hover');
},{passive:false});
function clearDrag(event,commit){
  if(!drag||drag.pointer!==event.pointerId)return;
  const previous=drag;drag=null;if(!previous.active)return;
  const target=commit?document.elementFromPoint(event.clientX,event.clientY)?.closest('.slg-slot'):null;
  previous.ghost?.remove();if(previous.card.hasPointerCapture(event.pointerId))previous.card.releasePointerCapture(event.pointerId);
  suppressUntil=performance.now()+150;
  if(target)requestDeploy(previous.id,target.dataset.region,Number(target.dataset.index));else render();
}
window.addEventListener('pointerup',event=>clearDrag(event,true));
window.addEventListener('pointercancel',event=>clearDrag(event,false));

// Existing main menu is the entry point. Saved games resume via its start screen.
showMenu();
