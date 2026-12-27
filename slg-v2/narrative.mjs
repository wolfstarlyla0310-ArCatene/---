import {deckFor} from './config.mjs';
import {definition,matches,owner} from "./engine.mjs";
import {byId,availableSources,cutoff,sourceRecords} from "./sources.mjs";
export const briefs={"1R": ["近日，梁杰财案件持续引发社会关注。有关地铁安全、暴力犯罪和司法责任的讨论不断增加。", "对于长期强调法律秩序与公共安全的共和党而言，这起案件与其政治主张有着天然的联系。公众对于安全问题的关注，也为共和党重新参与城市治理议题的讨论提供了机会。", "编辑部已经收到了警方资料、家属陈述以及案件的相关信息。面对有限的报道篇幅，你需要决定哪些内容应当出现在新闻的头版。", "是追踪案件的司法进展，还是关注受害者的遭遇？又或者，将事件放在纽约公共交通安全的背景下进行报道？", "一篇新闻的诞生，始于编辑对信息重要性的判断。"], "1D": ["梁杰财案件引发了越来越广泛的社会讨论。", "纽约公共交通安全再次受到质疑，有关司法程序、社区关系和城市公共服务的争论也逐渐出现。作为参与地方公共治理的政治力量，民主党需要面对公众对现有治理措施的关注，同时回应不同社区的诉求。", "编辑部正在整理现有信息。案件事实尚需进一步核实，司法调查仍在推进，受害者家属与社区居民的声音也有待呈现。", "如何安排这些信息，将决定读者首先认识到这起案件的哪些方面。"], "2R": ["公众已经知道发生了什么，现在，他们想知道为什么这一切会发生。", "为什么无辜的人无法得到安全保障？为什么现有的治理措施没能阻止悲剧？", "执法力度、司法制度、城市治理，这些你们曾经反复提出的问题，如今再次摆在了公众面前。", "一个案件能够引发多少讨论，取决于人们如何理解它背后的社会问题。", "你们要让那些长期被争论的政治主张，重新接受公众的审视。"], "2D": ["敌对党正在借助这起案件质疑你们的治理理念，要求加强执法与犯罪惩戒。", "但加强惩罚就能够解决所有问题吗？犯罪预防、教育资源、社区服务呢？", "你们同样拥有解释这场悲剧的权利。编辑部面前摆放着不同来源的信息，每一项材料都可能赋予报道不同的意义。", "别让敌对党垄断对社会问题的解释权。你们的政治理念，必须在这场争论中得到表达！"], "3R": ["你们并不需要种族叙事就可以让很多人站在你们身后支持，甚至可能说服越来越多华裔选民支持你们的话语。 ", "人心中朴素的正义感让群众很轻易地接受你们的话、对你们的党派产生好感。 ", "借此，你们可以上升政治抨击敌对党有些什么坏做法，比如城市治理和司法改革。 ", "你们距离夺回话语权越来越近了！"], "3D": ["敌对党正在不断扩大这起案件的政治意义，试图让公众将一场社会悲剧与现有治理制度的失败联系起来。", "如果你们失去了对公共议题的解释权，那么接下来受到质疑的，将是你们长期以来所坚持的政治理念。", "社区建设、犯罪预防、司法公平，这些主张需要继续进入公众视野。", "新闻已经发布，但政治竞争远未结束。", "为了维护你们的政治立场，继续这场话语权之争吧！"]};
export const sources=sourceRecords.map(x=>[x.id+' · '+x.media,x.date+' · '+x.type,x.url,x.body]);
const feedback={
'1R':['公共安全',['S01'],'布鲁克林地区检察官宣布将寻求升级相关刑事指控。本轮报道突出受害者的遭遇、犯罪责任与地铁安全问题，使公众可能将对梁杰财个人遭遇的关注转化为对纽约城市治安的担忧，并更加重视法律惩戒与公共安全。'],
'1D':['社区服务',['M01','N01'],'ABC7 对梁杰财家属的采访，以及 News 12 对移民社区安全和语言服务问题的报道，使公众可能更加关注移民群体的生活处境、社区安全及公共服务需求，从不同角度认识这起暴力事件。'],
'2R':['归因',['A01','A02'],'特朗普公开批评现有未成年人司法制度，梁杰财家属也提出加强司法问责的诉求。通过突出这些内容，报道可能使公众将案件与司法惩戒不足、执法力度及治理责任联系起来，进而更加认同加强犯罪惩戒的政策主张。'],
'2D':['归因',['J01','M21'],'美国国会多个族裔议员团体提出加强青少年暴力干预与犯罪预防，《纽约客》则讨论了案件背后复杂的族群关系与政治分歧。通过这一报道框架，公众可能从个人犯罪责任进一步关注社会治理、社区关系与犯罪预防等问题。'],
'3R':['政策',['S06','M24'],'特朗普政府提出司法改革措施，Fox News 等媒体进一步将梁杰财案件与联邦介入纽约治安的讨论联系起来。随着相关政治表态不断传播，公众可能将对具体案件的愤怒转化为对民主党地方治理能力的质疑，并对共和党强调的法律秩序产生更多认同。'],
'3D':['政策',['M23'],'民主党众议员孟昭文与纽约市长曼达尼共同介绍“平安回家”政策议程，强调青少年暴力预防、公共交通安全与社区治理。通过对相关政策主张的报道，公众可能更加认同综合治理与犯罪预防的理念，并将对案件的关注转向公共政策改革。']
};
export const epilogue='在最初的通报上，梁杰财的名字与一个需要调查的案件相连。后来，新闻版面上出现了司法责任、公共安全、社会服务与政策议程等更多字眼。每一篇报道都在决定哪些问题值得首先进入视野，哪些解释需要证据，哪些意见应当被公开讨论。政治主张可能指向真实的公共问题，也可能在竞争中遮蔽其他重要信息。你赢得或输掉的是一场卡牌对局。案件本身、当事人的权益与公众对真实信息的需求，始终不能被比赛结果所定夺。';
export const marx='马克思主义新闻观：坚持新闻真实性与人民立场，重视新闻传播的社会责任，辨析政治立场与公共利益之间的关系。回顾三篇报道中的材料、事实、观点、假设及政策主张，思考编辑选择如何影响受众认识。牌局获胜不能证明政治判断或事实真伪。';
const topicFeedback={案情:'公众可能首先形成对事件经过的认识；尚未明确的司法结论需要继续核实。',司法:'公众可能更多关注司法程序和问责，同时应区分指控与裁决。',人物:'公众可能更多关注受害者及家属的处境；个体经历不能直接证明案件的社会成因。',公共安全:'公众可能将关注转向公共交通安全，但需要更多来源判断治理问题。',社区服务:'公众可能更多关注社区需求与公共服务，材料不足时不能断言其与案件成因的关系。',归因:'这一解释可能使相关社会问题进入公共讨论，但主题匹配不能证明因果。',政策:'政策主张可能扩大讨论范围；宣布或提出的方案不等同于执行结果。'};
export function makeReport(game,h,side='player'){
 const board=h.board[side],main=side==='player'?h.main:h.opponentMain,c=definition(main),material=board.government.map(x=>definition(x.uid)),edits=board.media.map(x=>definition(x.uid)),distribution=game.log.filter(x=>x.round===h.round&&x.actor===side&&x.op==='play'&&x.row==='platform').map(x=>definition(x.uid));
 const matched=c?material.filter(m=>matches(c,m)):material;
 const refs=[...new Set(matched.flatMap(m=>m.sourceRefs))].map(id=>byId[id]).filter(x=>x&&x.date<=cutoff(h.round));
 const universe=c?[...new Set(deckFor(game.sides[side].faction).filter(m=>m.row==='government'&&m.phase<=h.round&&matches(c,m)).flatMap(m=>m.sourceRefs))].filter(id=>byId[id]&&byId[id].date<=cutoff(h.round)):[];
 const template=feedback[h.round+game.sides[side].faction],applicable=c&&template&&c.topicTags.includes(template[0])&&template[1].every(id=>refs.some(x=>x.id===id));
 const titleTemplates={'1R':'华裔厨师遭遇地铁暴力后身亡，纽约公共安全再受关注','1D':'华裔厨师遇袭引发社区关注，移民群体安全问题受到重视','2R':'梁杰财案引发司法争议，特朗普呼吁严惩严重暴力犯罪','2D':'梁杰财案引发多方反思，司法公正与社区安全如何兼顾？','3R':'纽约地铁治安争议升级，特朗普政府提出联邦介入','3D':'孟昭文提出“平安回家”议程，纽约地铁安全推动政策讨论'};const titles=c?(applicable?titleTemplates[h.round+game.sides[side].faction]:'梁杰财案件｜'+c.name):'本轮报道未形成';
 return {round:h.round,side,title:titles,main:main||null,topic:c?.topicTags[0]||'未形成',materials:matched.map(x=>x.name),otherMaterials:material.filter(x=>!matched.includes(x)).map(x=>x.name),supplement:edits.filter(x=>x.id!==c?.id).map(x=>x.name),distribution:distribution.map(x=>x.name),refs,body:c?(refs.length?refs.map(r=>r.media+'：'+r.body).join(' '):'当前牌局材料不足以支持这一解释；以下为模拟选题，并非已经证实的事实。'):'本轮仅收集材料或参与传播，未形成原创报道。',feedback:applicable?template[2]:c?topicFeedback[c.topicTags[0]]:'未形成原创报道，无法推断其报道框架的可能影响。',supported:!!refs.length,coverage:universe.length?{used:refs.filter(x=>universe.includes(x.id)).length,total:universe.length}:null,topics:[...new Set(edits.flatMap(x=>x.topicTags))],missing:availableSources(h.round).filter(x=>!refs.some(r=>r.id===x.id)).map(x=>x.id),corrected:game.log.some(x=>x.round===h.round&&x.actor===side&&x.skill==='clarify')};
}
export function roundStories(game){const h=game.history.at(-1);return [makeReport(game,h),makeReport(game,h,'opponent')];}
