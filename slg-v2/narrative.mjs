import {C,scenarios,settings as B} from './config.mjs';
import {definition} from './engine.mjs';
const stories=[
['POL01',1,'艾琳','处理记录',['G06'],'问责说明公布后，我核对了责任处理记录。会议的支持变化随后被写进公报；我在报道里仍然保留了此前的质疑与处理的时间。','E01'],
['POL02',1,'艾琳','记者会之后',['G02'],'我保存了政策说明和问题清单。可以核对的材料先写进稿子，尚未得到答复的问题也留在原处。'],
['POL03',1,'艾琳','同一份提纲',['M02','G04'],'这次收到的材料从同一个角度解释争议。我把其他需要核对的意见记进笔记，等待能够充实报道的资料。'],
['POL04',1,'艾琳','等候席',[],'旁听席开放了。我坐在最后一排，准备记录协定如何被讨论，还有哪些问题需要回答。'],
['ECO01',2,'李安','维护清单',['P05'],'审计说明公布后，我把访问记录和系统限制逐项补进清单。它方便了维护，但是否采用新的服务方案，仍要另看会议决定。'],
['ECO02',2,'李安','每天的页面',['P03','P04'],'同类消息在推荐页面反复出现。工作之外，我会试着从其他公开渠道查看，免得只看到一类说法。'],
['ECO03',2,'马丁','另一份链接',['P06'],'同一份材料出现在几个不同的页面，署名和内容却没有变。我准备找一找独立报道，再来理解服务更新会改变什么。'],
['ECO04',2,'李安','还在维护',[],'服务中心今天照常开放。新的方案还在讨论，我先把手头这份维护清单做完。'],
['SEC01',3,'艾琳','核验记录',['M06','M03'],'我们把调查来源和能够证实的范围列进记录，尚未得到材料的问题另行标注。会议的决定不能替代这份记录。'],
['SEC02',3,'艾琳','旧稿',['M05'],'我翻出了以前保存的报道和档案。这次引用了其中可以核对的材料，也留下了它们公开时的日期。'],
['SEC03',3,'马丁','晚间消息',['G01','M04'],'今天的通报和报道已经到了店里，有些内容仍需要完整资料。我把它们连同原来的记录放在一起，等后续说明。'],
['SEC04',3,'马丁','打烊',[],'店里的收音机还在播会议消息。我照常清点订单，准备明天开门。还有些问题没有答案。']
];
const portraits={'艾琳':'reporter','李安':'student','马丁':'resident'};
export function roundStories(s){const logs=s.log.filter(x=>x.round===s.round&&x.actor==='player'&&x.op==='play'),eventIds=Object.values(s.events).map(u=>definition(u).id);const candidates=stories.filter(([,r])=>r===s.round).map(([id,round,person,title,ids,body,event])=>({id,round,person,title,body,related:logs.filter(x=>ids.includes(definition(x.uid).id)),neutral:!ids.length,art:'assets/slg/stories/'+portraits[person]+'.jpg',event})).filter(st=>st.neutral||st.related.length&&(!st.event||eventIds.includes(st.event)));return candidates.some(st=>!st.neutral)?candidates.filter(st=>!st.neutral):candidates.filter(st=>st.neutral);}
export const dimensions=[
['信息透明度','更多资料、出处和判断限制可供查阅。','公开记录总体延续，个别材料仍待核对。','部分来源、依据或处理过程难以充分查阅。'],
['认知自主性','查证不同材料与接触多元观点的条件有所改善。','公众独立判断所需条件整体维持，仍存在争议。','信息选择与独立核对条件受到较大限制。'],
['社会信任','参与公共事务与核对公开记录的信任条件有所改善。','公众的信任条件总体维持。','对公共信息来源和治理过程的信任出现风险。'],
['舆论极化','对立程度有所降低，更多讨论空间得以保留。','公共讨论仍存在分歧，整体变化有限。','阵营对立和观点排斥的风险有所增加。']];
const outcomes=[
['开放发展',['合作与共存','仍可对话','独立的声音'],'档案显示，至少一项公共信息条件有所改善，其他条件没有出现明显风险。公众仍拥有查阅、讨论和判断的空间。'],
['受损发展',['胜利的代价','尚未解决的危机','双重失序'],'至少一项公共信息条件出现明显风险，尚未观察到其他维度的明显改善。这些问题需要在后续公共事务中继续关注。'],
['混合发展',['繁荣与疑问','两种风景','代价尚存'],'某些公共信息条件得到了改善，另一些条件则面临风险。每项结果须结合各自的行动记录阅读。'],
['延续现状',['报告上的胜利','未完的竞争','另一种判断'],'四项公共信息条件总体处于相对稳定区间。已有问题与个别变化继续保留在档案中。']];
const epilogues={'艾琳':'艾琳把公开报道和相关资料按日期整理好。后来有人问起这些会议，她可以先让对方看一看留下的材料。','李安':'李安把维护记录和可以查阅的文件交给同事。无论下一项方案如何安排，这些记录仍然有用。','马丁':'马丁关店后将几张近期报纸夹在账本里。明天他还要照常开门。会议结果已经公布，生活仍在继续。'};
export function report(s){const p=s.sides.player.points,o=s.sides.opponent.points,result=p>o?0:p===o?1:2;const tiers=s.social.map((n,i)=>{const v=i===3?100-n:n;return v>=B.improve?0:v<=B.risk?2:1;});const high=tiers.includes(0),low=tiers.includes(2),type=high&&low?2:high?0:low?1:3;const [label,titles,body]=outcomes[type];const recent=s.stories.filter(x=>!x.neutral).at(-1);return {title:titles[result],result:['战略胜利','战略平局','战略失败'][result],label,body,strategy:[`三场公共事务已完成决策程序，本国累计${p}胜点，阿维兰累计${o}胜点。本次战略竞争取得总体优势。`,'双方累计胜点相同。三项决议记录已归档，尚有继续讨论的空间。','本国未取得总体战略优势。双方胜点及各项实际决议见附表，已作出的政策决定不因最终评分而消失。'][result],dimensions:dimensions.map(([name,...texts],i)=>({name,tier:['明显改善','相对稳定','出现明显风险'][tiers[i]],text:texts[tiers[i]],related:[...new Set(s.log.filter(x=>x.actor==='player'&&x.op==='play'&&x.social[i]).map(x=>definition(x.uid).name))]})),epilogue:epilogues[recent?.person]||'最后一份会议纪要已经归档。公共资料和人物记录仍可查阅。'};}
export const sources=[
['援助与信息传播','美国国家档案馆 · 1998 · Publicizing the Marshall Plan','https://www.archives.gov/publications/record/1998/09/marshall-plan.html','讨论政策收益与信息传播之间的关系。'],
['机构资助与编辑独立','美国政府问责局 · 2021 · GAO-22-104017','https://www.gao.gov/products/gao-22-104017','国际广播网络编辑独立制度及监督缺口。'],
['平台数据与信息环境','美国联邦贸易委员会 · 2024','https://www.ftc.gov/reports/look-behind-screens-examining-data-practices-social-media-video-streaming-services','大型平台数据收集、自动化分发及保护机制。'],
['战前判断与后续核查','美国参议院情报委员会 · 2006','https://www.intelligence.senate.gov/2006/09/09/publications-report-postwar-findings-about-iraqs-wmd-programs-and-links-terrorism-and-how-they/','对照战后发现与战前评估，讨论政策决策与可核实依据的区别。']];

