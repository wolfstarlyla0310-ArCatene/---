import {byId} from './sources.mjs';
export const sides=['player','opponent'];
// Retain existing lane IDs for rendering, drag/drop and CSS compatibility.
export const rows=['government','media','platform'];
export const factions={R:'共和党',D:'民主党'};
export const names={player:factions.R,opponent:factions.D};
export function setNames(faction){names.player=factions[faction];names.opponent=factions[faction==='R'?'D':'R'];}
export const rowNames={government:'新闻信源',media:'新闻采编',platform:'社会舆论',common:'特殊牌'};
export const skillText={normal:'普通行动',material:'资料联动：主题匹配信源时 +1，上限1',report:'报道联动：主题匹配采编时 +1，上限1',exchange:'信息交换：对方社会舆论部署，己方抽2张',recover:'档案复核：复用一张普通信源，每张限一次',event:'信息过载：双方社会舆论 −2，不叠加',clarify:'更正公告：解除信息过载，重新计算'};
const definitions=[
['C101','警方公开资料',1,'government',4,'normal','案情','S01','G01'],
['C102','检方通报',1,'government',4,'normal','司法','S01','G02'],
['C103','家属采访',1,'government',3,'normal','人物','M01,N01','M01'],
['C104','案情快讯',1,'media',4,'material','案情','','M02'],
['C105','人物报道',1,'media',4,'material','人物','','M03'],
['C106','司法进展',1,'media',4,'material','司法','','M04'],
['C107','新闻转载',1,'platform',3,'report','通用','','P01'],
['C108','公开信息交换',1,'platform',2,'exchange','通用','','P02'],
['C109','信息过载',1,'common',0,'event','通用','','P03'],
['C110','更正公告',1,'common',0,'clarify','通用','','clarification'],
['R111','治安部门回应',1,'government',4,'normal','公共安全','S01','G21'],
['R112','通勤者陈述',1,'government',3,'normal','公共安全','','G22'],
['R113','公共交通安全报道',1,'media',5,'material','公共安全','','M21'],
['R114','办案进展追踪',1,'media',4,'material','司法','','M22'],
['R115','通勤安全讨论',1,'platform',3,'report','公共安全','','P21'],
['R116','本地新闻再刊',1,'platform',3,'report','通用','','P22'],
['D111','市政公开回应',1,'government',4,'normal','公共安全','N01','G21'],
['D112','社区需求采访',1,'government',3,'normal','社区服务','M01,N01','G22'],
['D113','通勤安全与公共服务报道',1,'media',5,'material','公共安全','','M21'],
['D114','社区服务信息',1,'media',4,'material','社区服务','','M22'],
['D115','社区议题讨论',1,'platform',3,'report','社区服务','','P21'],
['D116','公共新闻再刊',1,'platform',3,'report','通用','','P22'],
['C201','司法程序核实',2,'government',4,'normal','司法','M09,M16,M22','G23'],
['R202','公共安全资料',2,'government',4,'normal','归因','A01,A02','G31'],
['D202','社会服务资料',2,'government',4,'normal','归因','J01,S03,M21','G31'],
['R203','司法责任分析',2,'media',5,'material','归因','','M31'],
['D203','暴力预防分析',2,'media',5,'material','归因','','M31'],
['R204','地铁安全争议',2,'media',4,'material','归因','','M32'],
['D204','多方成因讨论',2,'media',4,'material','归因','','M32'],
['C205','专家与公众问答',2,'platform',3,'report','归因','','P31'],
['C206','档案复核',2,'common',0,'recover','通用','','M23'],
['C301','签证合作记录',3,'government',4,'normal','公共议题','S02','G32'],
['R302','联邦治安公开表态',3,'government',5,'normal','政策','S06,M24','G33'],
['D302','地方及国会议程声明',3,'government',5,'normal','政策','M23,S04','G33'],
['R303','司法与治安政策报道',3,'media',6,'material','政策','','M33'],
['D303','公共安全与预防政策报道',3,'media',6,'material','政策','','M33'],
['R304','联邦地方权责讨论',3,'media',4,'material','政策','','M32'],
['D304','公共治理资源讨论',3,'media',4,'material','政策','','M32'],
['R305','政策公共讨论',3,'platform',3,'report','政策','','P33'],
['D305','政策公共讨论',3,'platform',3,'report','政策','','P33'],
['C306','信息边界说明',3,'common',0,'clarify','通用','','clarification']
];
export const cards=definitions.map(([id,name,phase,row,base,skill,topic,refs,art])=>({id,name,displayName:name,faction:id[0],phase,row,base,baseScore:base,skill,topicTags:[topic],sourceRefs:refs?refs.split(','):[],sourceType:refs?'公开材料':'游戏模拟',availabilityDate:['2026-12-04','2026-12-16','2026-12-26'][phase-1],evidenceStatus:refs&&refs.split(',').every(id=>byId[id])?'来源页面已阅览':'模拟或待核实',claimKind:row==='media'?'模拟报道':refs?'资料索引':'模拟行动',reportTemplateId:id,contextRefs:[],description:'主题：'+topic+'；'+(refs?'资料索引 '+refs:'游戏模拟，不代表已核实事实。'),effect:skillText[skill],art:'assets/slg/cards/card_'+art+(art==='clarification'?'.png':'.jpg')}));
export const C=Object.fromEntries(cards.map(c=>[c.id,c]));
export const deckFor=f=>cards.filter(c=>c.faction==='C'||c.faction===f);
export const deckIds=deckFor('R').map(c=>c.id);
export const settings={deckSize:28,initialHand:12,redraw:2,rounds:3,roundRefill:4,eventPenalty:2,exchangeDraw:2};
export const aiWeights={earlyDraw:3.6,lastDraw:3.1,negativeEvent:2};
export const tutorial={playerActions:['C101','C104','C107','C108','C109','C110','pass'],opponentActions:['C102','C106','C103','C105','C107','pass']};
export const scenarios=['事件','归因','政治化传播'].map((field,i)=>({field,title:['发生了什么','为什么发生','应该怎样处理'][i],art:'assets/slg/events/event_'+[1,4,3][i]+'.jpg',background:['2026年11月25日至12月4日：案件初报与公开资料。','12月5日至16日：司法争议及不同解释。','12月17日至26日：政治表态、政策讨论与信息分发。'][i],proposals:['治安、司法责任及地方与联邦资源','公共交通安全、社区服务与暴力预防']}));
export const intro='纽约，2026年11月。梁杰财是一名在纽约工作的华人厨师。他在公共交通中遭到严重伤害，案件引发警方调查和媒体关注。这起事件的后续发展牵动其家属、社区居民与众多陌生人。';
export const introEnd='你即将体验同一案件在不同政治新闻视角下的生产与传播。以下编辑会议、牌局结果和公众反应为模拟。';
