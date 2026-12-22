export const sides=['player','opponent'];
export const rows=['government','media','platform'];
export const names={player:'美国',opponent:'阿维兰'};
export const rowNames={government:'政府',media:'媒体',platform:'互联网平台',common:'通用'};
const definitions=[
['G01','官方声明',5,'normal','发布本国立场；这份简报尚未附上全部来源。',[-2,0,-1,1]],
['G02','政策发布会',4,'synergy','发布政策说明并接受公开提问。',[2,1,1,-1]],
['G03','外交回应',4,'synergy','就争议说明本国立场，回应文本保留在档案。',[1,-2,0,1]],
['G04','政策宣讲',3,'synergy','介绍本国政策，呈现的讨论范围相对有限。',[0,-3,-1,2]],
['G05','行政协调',2,'coordination','统筹各部门已有政策说明。',[0,0,0,0]],
['G06','公开问责',6,'accountability','公开调查与责任处理记录，回应公职人员失职争议。',[4,1,3,-1]],
['M01','新闻报道',5,'normal','发布标注出处的事件报道。',[2,1,1,0]],
['M02','专题报道',4,'normal','围绕一个角度展开专题，保留署名，其他观点尚待补充。',[0,-3,-1,3]],
['M03','独立调查',6,'normal','记者独立核对材料，并说明调查所能支持的结论。',[3,2,1,-1]],
['M04','连续报道',2,'summon','同一公共议题继续占据报道篇幅。',[0,-3,-1,2]],
['M05','档案复核',1,'recover','重新查阅并呈现已有资料。',[3,2,1,-1]],
['M06','事实核查',7,'normal','核对公开说法及来源，记录判断依据与不足。',[3,2,1,-2]],
['P01','舆情监测',2,'exchange','查阅公开讨论，收集自身决策所需的信息。',[0,0,0,0]],
['P02','跨平台信息交换',3,'exchange','交换标注出处的公共信息。',[1,2,0,-1]],
['P03','热榜议题',3,'filter','热度排序将某些话题集中呈现。',[0,-4,-1,3]],
['P04','算法推荐',2,'recommend','推荐环境更多呈现相似内容，来源说明存在不足。',[-2,-4,-1,3]],
['P05','平台审计',6,'normal','检查平台信息处理、公开记录及使用限制。',[3,2,2,-1]],
['P06','多渠道分发',5,'multi','同一份材料经多个渠道呈现，来源可见但内容较为重复。',[0,-3,0,2]],
['E01','官员腐败',0,'event','公职人员的责任争议进入公众视线，官方信息面临更大的信任压力。',[0,0,0,0]],
['E02','经济焦虑',0,'event','经济前景、收入与物价引发讨论，公众要求解释现有政策。',[0,0,0,0]],
['E03','舆论极化',0,'event','公共讨论中分歧加剧，不同来源的报道面临认可困难。',[0,0,0,0]],
['E04','新闻失实',0,'event','报道中的错误被公开，新闻来源的公信力需要重新审视。',[0,0,0,0]],
['E05','高管贪污',0,'event','平台企业管理人员的利益问题受到调查，引发治理质疑。',[0,0,0,0]],
['E06','就业焦虑',0,'event','就业困难与平台劳动者收入争议进入公共讨论。',[0,0,0,0]],
['C01','事实澄清',0,'clarify','通过公开证据、事实核查与信息更正，缓解公共讨论中的信息失真及其持续影响。',[0,0,0,0]]
];
const skillText={normal:'普通行动',synergy:'政策协同 · 同排协同卡每张 +1，最多 +2',coordination:'行政协调 · 本方政府行其他行动卡各 +1',accountability:'公开问责 · 官员腐败时 +2，仍受事件 −3',summon:'连锁部署 · 从己方牌库召集专题报道 M02',recover:'档案复核 · 选择弃牌堆 M01/M02/M03 重新部署',exchange:'信息获取 · 部署至对方平台行，自己抽 2 张',filter:'手牌筛选 · 抽 1 张再弃 1 张；牌库为空时跳过',recommend:'推荐增益 · 本方平台行已有另一张卡 +3',multi:'可部署到本方媒体或平台行',event:'公共事件 · 对应双方机构行所有行动卡 −3，不叠加',clarify:'特殊功能 · 解除全部公共事件，重新计算双方支持；无持续免疫'};
const artwork={G05:'G23',G06:'G32',M05:'M23',M06:'M33',P05:'P23',P06:'P32'};
export const cards=definitions.map(([id,name,base,skill,description,social])=>({id,name,base,skill,description,social,copies:skill==='clarify'?2:1,row:skill==='clarify'?'common':id[0]==='E'?rows[Math.floor((Number(id.slice(1))-1)/2)]:rows['GMP'.indexOf(id[0])],effect:skillText[skill],art:skill==='clarify'?'assets/slg/cards/card_clarification.png':id[0]==='E'?'assets/slg/events/event_'+Number(id.slice(1))+'.jpg':'assets/slg/cards/card_'+(artwork[id]||id)+'.jpg'}));
export const C=Object.fromEntries(cards.map(c=>[c.id,c]));
export const deckIds=cards.flatMap(c=>Array.from({length:c.copies},(_,i)=>i?c.id+':'+(i+1):c.id));
export const scenarios=[
{field:'政治外交',title:'谁来定义公共事实？',art:'assets/slg/events/event_2.jpg',background:'阿维兰的公共资讯合作协定即将进入表决。草案涉及记者交流、公共资料共享与资讯服务。双方公布了各自的方案，有关编辑独立性、经费来源及监督条件的讨论仍在继续。记者代表要求公开可供独立核对的条款。',proposals:['按现有公共资讯合作协定展开合作','先独立审查，完善编辑独立保障，再协商'],outcomes:['现有协定通过。相关部门将启动合作；独立保障及审查情况继续写入公共记录。','现案未获采纳，补充审查成为后续协商的前提。','会议暂缓表决，公开草案和双方意见继续归档。']},
{field:'经济利益',title:'便利的背面',art:'assets/slg/events/event_4.jpg',background:'阿维兰的公共数字服务系统需要更新。跨国合作方案与本地更新方案同时提交预算评估。服务效率、用户选择、就业条件与长期审计能力成为争议焦点。居民期待更便利的服务，也关心谁负责维护数据和解释系统作出的决定。',proposals:['采用跨国数字公共服务合作方案','采用可替换、由本地公共部门主导的方案'],outcomes:['跨国数字服务合作方案获采纳，治理条款与实际服务状况还需持续观察。','本地公共部门主导的更新方案获采纳，后续采购及维护条件将另行说明。','更新决议延期，现有系统继续运转，双方方案继续接受评估。']},
{field:'军事安全',title:'尚未查明的威胁',art:'assets/slg/events/event_3.jpg',background:'一则地区安全异常通报引发国际关注。美国提出尽快批准预备协作框架，阿维兰希望先完成进一步核验。公开材料仍存在缺项；新闻机构正在分别核对通报、原始记录及有关说法。会议将就后续安排形成决定。',proposals:['立即批准预备安全协作框架','先完成独立核验，再决定后续协作'],outcomes:['预备安全协作框架获采纳，现阶段掌握的资料及未解决的问题同时归档。','会议先行独立核验，再讨论进一步协作。','暂不批准任何方案，等待后续公开资料与外交沟通。']}
];
export const settings={deckSize:26,initialHand:12,redraw:2,rounds:3,roundRefill:3,eventPenalty:3,coordination:1,synergyCap:2,accountability:2,recommend:3,exchangeDraw:2,initialSocial:50,improve:60,risk:44};
export const aiWeights={earlyDraw:3.6,lastDraw:3.1,filter:.8,synergy:.55,coordination:.25,strongReserve:.7,recover:.2,negativeEvent:2};
export const tutorial={player:['G02','G03','E01','G06','P01','M01','M03','M04','C01','P04','P05','P06'],opponent:['M01','G01','G02','P01','E05','P05','G03','M02','M03','M06','P03','E02'],top:{player:['G01','M06'],opponent:['G04','E06']},playerActions:['G02','G03','E01','G06','P01','C01','pass'],opponentActions:['M01','G01','G02','P01','E05','P05','M02','pass']};
export const intro='桌上放着三份文件：公共资讯合作协定、数字公共服务更新计划、地区安全通报。它们将在阿维兰先后进入决策程序。你可以决定本国如何回应这些争议，以及愿意为每一份决议投入多少传播资源。';
export const introEnd='会议纪要会记录哪一项方案获得支持。新闻编辑部、服务中心和街区里发生的事情，也将另行归档。';
