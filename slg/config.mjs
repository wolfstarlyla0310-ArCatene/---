// V1.0 first-round playtest parameters. All events and outcomes are fictional.
export const balance = {
  rounds: 6, income: 8, draw: 5, keep: 2, upgrade: {2: 4, 3: 6},
  maxLevel: 3, fixedReward: 2, optionalReward: 1, initialSociety: 50,
  societyMin: 0, societyMax: 100, improve: 60, risk: 44, opponentGap: 5,
  opponentLimit: 2, eventDiscount: 1, trustEventReward: 2
};

export const regions = {
  government: {name: '政府', icon: '政', color: '#A64F3D', role: '外交合作 / 公共政策', art: 'government'},
  media: {name: '媒体', icon: '媒', color: '#607E91', role: '新闻生产 / 公共讨论', art: 'media'},
  platform: {name: '互联网平台', icon: '网', color: '#55776C', role: '信息服务 / 数字治理', art: 'platform'},
  common: {name: '通用', icon: '通', color: '#857455', role: '跨区域协调', art: 'common'}
};
export const regionOrder = ['government', 'media', 'platform'];

// Each card has exactly one physical copy. Stage scores are indexed by advancement.
function card(id, name, cost, duration, score, social, description, extra = {}) {
  const region = {G:'government', M:'media', P:'platform', C:'common'}[id[0]];
  const level = Number(id[1]) || 1;
  return {id,name,region,level,cost,duration,kind:duration?'project':'instant',
    immediate:duration?{}:{score}, stages:duration?(Array.isArray(score)?score:Array(duration).fill(0).map((_,i)=>i===duration-1?score:0)):[],
    completion:{},social,description,consumedOnComplete:false,tags:[],artwork:`assets/slg/cards/card_${id}.jpg`,...extra};
}
const synergy = (condition, score, text, cross = false) => ({condition,score,text,cross});
export const cards = [
  card('G01','外交会谈',2,0,4,[0,0,0,1],'在虚构国际会谈中讨论共同关切，建立后续协商的沟通渠道。',{tags:['dialogue','cooperation']}),
  card('G02','政策研究',1,0,2,[1,0,0,0],'汇总公开政策资料与不同机构的研究意见，形成工作参考。',{tags:['research']}),
  card('G03','国际援助',3,2,7,[0,0,0,3],'与当地公共服务机构合作，为一项虚构民生需求提供援助。',{tags:['governmentCoop','publicService']}),
  card('G04','公共外交',2,0,3,[0,-2,0,0],'在公开交流中介绍本国政策议程，讨论聚焦于单一官方视角。',{tags:['narrow','dialogue']}),
  card('M01','新闻发布',1,0,2,[1,0,0,0],'向公众发布本期国际事件的可公开信息与正式新闻消息。',{tags:['publication']}),
  card('M02','专题报道',2,0,4,[0,-2,-1,0],'将编辑资源集中于一个国际议题，其他报道空间有所减少。',{tags:['narrow','mediaRisk']}),
  card('M03','独立调查',2,2,4,[3,2,3,1],'为记者保留调查时间，查阅资料并核对不同来源的说法。',{tags:['investigation','trustAction','transparency']}),
  card('M04','国际新闻合作',3,2,[3,3],[1,1,1,1],'与虚构海外编辑部交换采访材料，并共同保留来源说明。',{tags:['cooperation','mediaOpen']}),
  card('P01','数字信息服务',2,0,4,[0,1,0,1],'为公众开通便捷的数字资料查询服务，提供基础信息入口。',{tags:['publicInfo','publicService']}),
  card('P02','平台建设',3,3,[2,2,2],[0,-3,0,-1],'建设统一信息平台，服务覆盖扩大，部分用户逐渐依赖单一入口。',{tags:['infrastructure','platformRisk']}),
  card('P03','平台审计',1,0,1,[3,1,0,1],'对平台的信息处理记录开展公开审查，并发布可查阅的摘要。',{tags:['transparency']}),
  card('P04','公共信息数据库',2,2,4,[3,3,1,1],'建立公共资料库，方便居民检索来源、比较记录并提出疑问。',{tags:['transparency','publicInfo','mediaOpen']}),
  card('C01','项目调查',1,0,0,[1,0,0,0],'汇集各部门现有档案，调查能够开展的新项目和可用资源。',{immediate:{draw:2},tags:['research']}),
  card('C02','资源协调',1,0,0,[0,0,0,0],'重新核对各区域本期编列的预算，协调一次后续项目支出。',{immediate:{discount:{scope:'any',amount:2}},tags:['coordination']}),
  card('C03','公开说明',1,0,1,[3,1,0,2],'向公众说明一项政策的来源、过程及尚待解决的问题。',{tags:['transparency','trustAction','publicInfo']}),
  card('G21','国际合作协议',4,2,9,[1,1,0,3],'通过连续磋商形成一份公开的虚构国际合作协议。',{tags:['governmentCoop','cooperation']}),
  card('G22','国际政策声明',3,0,6,[-2,-2,0,-1],'发布立场鲜明的政策声明，部分事实背景尚未得到充分说明。',{tags:['narrow','trustRisk']}),
  card('G23','多边协调会议',2,0,2,[0,0,0,1],'召开跨部门协调会议，明确持续合作项目的资源安排。',{immediate:{score:2,discount:{scope:'project',amount:2}},tags:['coordination','cooperation']}),
  card('M21','国际新闻频道',4,3,[3,3,3],[0,-3,-3,-1],'开设持续播出的国际新闻频道，编辑部门逐渐依赖统一栏目。',{tags:['mediaRisk','narrow']}),
  card('M22','国际新闻专题',3,0,4,[0,-2,-2,0],'围绕一个热点事件集中编辑新闻专题，并收集补充报道资料。',{immediate:{score:4,draw:2},tags:['narrow','mediaRisk']}),
  card('M23','调查成果发布',2,0,3,[3,2,2,2],'将经过核实的调查成果连同来源说明向公众开放发布。',{synergy:synergy({completed:'M03'},2,'此前已完成独立调查'),tags:['investigation','transparency','trustAction']}),
  card('P21','数字基础设施建设',4,3,[2,3,5],[-2,-3,0,1],'建设跨区域数字服务设施，覆盖不断增加，信息入口也趋于集中。',{tags:['infrastructure','platformRisk']}),
  card('P22','跨境信息服务',3,0,6,[0,2,0,1],'提供跨境公开资料查询服务，使公众能够接触更多信息。',{tags:['publicInfo','publicService']}),
  card('P23','开放数据接口',2,2,4,[3,2,1,1],'开放标准化资料接口，使新闻机构和公众便于核验数据。',{completion:{draw:1},synergy:synergy({level:['media',2]},2,'媒体达到 Lv.2',true),tags:['transparency','publicInfo']}),
  card('G31','多边合作框架',5,2,11,[2,2,0,4],'多个虚构国家协商共同遵循的合作框架，同享后续合作成果。',{consumedOnComplete:true,completion:{opponentNext:1},tags:['governmentCoop','cooperation','publicService']}),
  card('G32','国际公共事务论坛',4,0,7,[2,2,1,2],'举办公开事务论坛，请不同领域人员讨论议题并记录意见。',{synergy:synergy({level:['media',2]},2,'媒体达到 Lv.2',true),tags:['dialogue','transparency']}),
  card('G33','国际发展计划',4,2,[4,4],[1,1,0,3],'共同实施虚构公共发展计划，结项时归还部分未用项目经费。',{consumedOnComplete:true,completion:{refund:2},synergy:synergy({level:['platform',2]},2,'互联网平台达到 Lv.2',true),tags:['governmentCoop','publicService']}),
  card('M31','国际联合调查',4,2,8,[4,3,4,2],'联合不同编辑机构开展调查，公开资料来源及核实过程。',{synergy:synergy({completedTag:'governmentCoop'},2,'此前已完成政府合作项目',true),tags:['investigation','trustAction','transparency','mediaOpen']}),
  card('M32','全球新闻专题',4,0,6,[-2,-3,-2,-1],'安排集中播出的国际新闻专题，同时复用本社既有新闻材料。',{immediate:{score:6,recoverMedia:true},tags:['narrow','mediaRisk','trustRisk']}),
  card('M33','公共事实核查网络',3,2,[3,3],[4,3,3,3],'与公共资料机构合作构建核查网络，保留证据和更正记录。',{consumedOnComplete:true,synergy:synergy({level:['platform',2]},2,'互联网平台达到 Lv.2',true),tags:['investigation','trustAction','transparency','mediaOpen']}),
  card('P31','全球数字服务网络',5,3,[3,4,6],[-3,-4,-1,-1],'构建大范围数字服务网络，公共服务更加便利，渠道集中风险增加。',{consumedOnComplete:true,tags:['infrastructure','platformRisk']}),
  card('P32','数字传播服务',4,0,7,[-1,-3,-2,-1],'提供整合的信息分发服务，既有传播渠道逐渐成为主要入口。',{synergy:synergy({level:['media',2]},2,'媒体达到 Lv.2',true),tags:['narrow','platformRisk','mediaRisk']}),
  card('P33','公共信息治理体系',4,2,[3,3],[3,2,2,2],'建立公共信息治理与项目协调制度，为一项关联项目提供支持。',{consumedOnComplete:true,completion:{accelerate:true},tags:['transparency','publicService']})
];
export const cardById = Object.fromEntries(cards.map(c => [c.id,c]));

export const events = [
  {round:1,title:'国际经济合作倡议',body:'虚构国际经济论坛公布新的合作倡议。各方正探索贸易、公共服务与发展合作的具体安排。本国首先需要建立自己的工作方向。',rule:'本回合无临时规则。',modifier:null,fixed:'governmentDeploy',base:5,opponent:'参加国际合作协商'},
  {round:2,title:'国际新闻争议',body:'一份关于虚构国际协议的报道引起争论。编辑机构开始核对不同来源，公众也在寻找可以查阅的背景信息。',rule:'本回合无临时规则。',modifier:null,fixed:'mediaDeploy',base:6,opponent:'组织公共新闻讨论'},
  {round:3,title:'地区安全危机',body:'虚构边境地区的局势出现变化，多个国际机构公布通报并呼吁加强公共政策协调。外交事务进入紧急议程。',rule:'首次政府专属卡部署费用 −1。',modifier:'governmentDiscount',fixed:'governmentCoop',base:8,opponent:'组织公共政策协调'},
  {round:4,title:'数字平台扩张',body:'跨境数字服务迅速增长，新的信息设施将更多居民接入网络。各国同时面临平台建设及公共信息治理的选择。',rule:'互联网平台临时增加 1 格，仅可部署即时卡。',modifier:'platformSlot',fixed:'infrastructure',base:10,opponent:'建立公共数字服务'},
  {round:5,title:'公众信任危机',body:'相互矛盾的消息成为公共讨论焦点，虚构社区要求获得更完整的报告、来源和更正记录。',rule:'首次完成事实核查、公开说明或独立调查类行动额外 +2 积分。',modifier:'trustBonus',fixed:'publicInfo',base:12,opponent:'公开社会信息报告'},
  {round:6,title:'国际传播年度评估',body:'六期国际事务即将结束，各部门整理项目成果和公共记录。最终评估将比较战略表现，并独立呈现社会信息环境。',rule:'禁止启动无法在第六回合结束前完成的项目。',modifier:'finalDeadline',fixed:'twoRegions',base:14,opponent:'开展年度合作评估'}
].map(e=>({...e,artwork:`assets/slg/events/event_${e.round}.jpg`}));

export const tasks = {
  governmentDeploy:{title:'部署一张政府卡',kind:'deployRegion',region:'government'},
  mediaDeploy:{title:'部署一张媒体卡',kind:'deployRegion',region:'media'},
  governmentCoop:{title:'完成一项政府合作项目',kind:'completeTag',tag:'governmentCoop'},
  infrastructure:{title:'完成一项平台建设或信息基础设施项目',kind:'completeTag',tag:'infrastructure'},
  publicInfo:{title:'完成一项公共信息服务行动',kind:'resolveTag',tag:'publicInfo'},
  twoRegions:{title:'部署卡牌至至少两个不同区域',kind:'regions',count:2},
  investigation:{title:'完成一项独立调查项目',kind:'completeTag',tag:'investigation'},
  disclosure:{title:'执行公开说明、调查成果发布或平台审计',kind:'resolveIds',ids:['C03','M23','P03']},
  synergy:{title:'触发一次跨区域协同奖励',kind:'crossSynergy'},
  complete:{title:'完成至少一个持续项目',kind:'complete'},
  publicService:{title:'完成一项公共信息服务行动',kind:'resolveTag',tag:'publicInfo'}
};
export const taskPool=['investigation','disclosure','synergy','complete','publicService'];

export const dimensions = {
  T:{name:'信息透明度',low:'公开资料的来源与过程较难追溯，部分讨论缺少足够信息。',mid:'公开资料的可查阅程度总体延续原状，仍有可以补充的环节。',high:'更多资料、来源与过程能够被公众查阅和核对。'},
  A:{name:'认知自主性',low:'信息来源趋于集中，独立比较与判断的条件有所受限。',mid:'公众接触多元信息的条件总体相对稳定，部分群体的体验存在差异。',high:'公众接触不同来源、比较观点并独立判断的条件得到改善。'},
  I:{name:'新闻独立性',low:'记者独立选题、长期调查或核查不同来源的空间出现风险。',mid:'新闻机构的独立工作条件总体相对稳定，编辑资源仍需协调。',high:'独立选题、调查、证据公开与更正的条件得到改善。'},
  S:{name:'社会信任',low:'部分公共说法受到质疑，社会成员对信息与机构的信任出现风险。',mid:'社会信任总体相对稳定，各项公共服务及信息体验存在差异。',high:'公开记录、合作及具体公共服务有助于形成更稳定的社会信任。'}
};
export const endings={
  open:{name:'开放发展',title:{win:'合作与共存',draw:'仍在对话',loss:'独立的声音'},body:{
    win:'本国的战略工作取得领先成果。公开、合作或自主判断的部分条件同时改善，且未出现明显风险。两份报告共同记录这次评估。',
    draw:'两个国家的战略积分最终持平。社会记录显示部分公开、合作或独立判断条件得到改善，仍有继续对话和共同观察的空间。',
    loss:'本国未在战略竞争中取得领先。社会记录同时呈现部分信息或公共信任条件的改善。这些具体变化也将留在年度档案里。'}},
  damaged:{name:'受损发展',title:{win:'胜利的代价',draw:'悬而未决的信任',loss:'双重失序'},body:{
    win:'战略报告确认本国领先，社会档案则记录了部分信息环境或公共信任的明显风险。两份报告均是本年度实际工作的结果。',
    draw:'双方战略结果持平，部分社会条件却出现明显风险。居民提出的问题需要进一步说明，年度竞争成绩无法直接回答这些问题。',
    loss:'本国战略成绩低于对方，同时部分信息环境或公共信任出现明显风险。后续年度需要分别面对两份报告中的问题。'}},
  mixed:{name:'混合发展',title:{win:'繁荣与疑问',draw:'两种风景',loss:'代价尚存'},body:{
    win:'本国战略积分领先。一些居民感受到更便捷的服务或更开放的信息，其他社会条件却出现风险。年度报告呈现这两种同时存在的变化。',
    draw:'双方战略积分持平。社会记录呈现改善与风险并存的两种体验，各项指标需要分别理解。',
    loss:'战略竞争结果落后，社会记录中的改善与风险依然同时存在。已经完成的公共工作与尚未解决的问题分别进入年度档案。'}},
  stable:{name:'延续现状',title:{win:'报告上的胜利',draw:'未完的竞争',loss:'另一种判断'},body:{
    win:'本国战略积分领先，四项社会条件整体处于相对稳定或轻度变化区间。年度报告尚不足以判断这些变化是否会长期持续。',
    draw:'双方战略竞争暂告平局，社会条件总体保持相对稳定。现有记录可作为下一期公开讨论的参考。',
    loss:'本国战略结果落后，社会条件整体相对稳定。除了竞争成绩，年度报告还保留居民及机构对公共信息环境的具体体验。'}}
};

// Conditions require actual resolved actions; stories never modify numerical state.
const person=(id,title,body,ids,metric,sign,priority=10,artwork='student')=>({id,kind:'person',rounds:[3,4,5,6],title,body,ids,metric,sign,priority,artwork:`assets/slg/stories/${artwork}.jpg`});
export const stories=[
  person('P01','同一张屏幕','学生在更方便的统一平台查看国际讯息，也发现不同同学看到的来源越来越相似。他开始在课后寻找其他资料。',['P02','P21','P31'],'A',-1,20),
  person('P02','一份可以查阅的报告','社区居民需要弄清一项公共事务。公开资料提供了来源与过程，居民在讨论会上终于能引用同一份可核对的记录。',['P04','P23','C03','P03'],'T',1,20,'resident'),
  person('P03','编辑部的早晨','记者发现长期调查的版面有所减少。不少稿件开始依赖统一栏目，编辑部仍在争取独立采访的时间。',['M21','M02','M22','M32'],'I',-1,20,'reporter'),
  person('P04','报道之后','记者将实际查阅的证据与更正记录附在报道后。读者可以回看资料，也可以指出仍未解答的问题。',['M03','M23','M31','M33'],'I',1,20,'reporter'),
  person('P05','新的公共服务窗口','居民在社区窗口查询到一项合作服务的进度。工作人员解释办理流程，并把可以查阅的资料交给他。',['G03','G21','G31','G33','P01','P22'],'S',1,20,'resident'),
  person('P06','谁的说法可信','居民读到几份表述不同的公开说法，因缺乏完整背景而困惑。他暂时保留判断，等待更多可核查信息。',['G22','M32','P32'],'S',-1,19,'resident'),
  person('P07','课后的第二份资料','一名学生从数字信息服务中取得更多来源，把两份资料并排阅读，讨论它们各自采用的证据。',['P01','P22','P04'],'A',1,16),
  person('P08','论坛散场','公共事务论坛结束后，一位听众带走公开的会议记录。他准备回到社区继续讨论其中尚有争议的问题。',['G32'],'T',1,18,'resident'),
  person('P09','跨国记者的笔记','合作新闻机构共享采访材料，记者把来源差异和待核对的事实标注在自己的笔记上。',['M04','M31'],'I',1,18,'reporter'),
  person('P10','新闻稿的另一页','一名读者读完聚焦单一议题的新闻稿，想找到事件的其他背景，但本期版面留下的线索有限。',['G04','M02','M22','P32'],'A',-1,15),
  person('P11','柜台旁的说明书','公共服务工作人员将流程、资料入口和可联系部门写在一张说明上。居民可以按记录再次查询。',['P33','G33','C03'],'S',1,16,'resident'),
  person('P12','便利与选择','居民在新的数字服务中节省了时间，但也开始留意自己还保留了多少独立的信息来源。',['P02','P21','P31'],'A',-1,15,'resident'),
  {...person('N01','公共记录开放查阅','本期公开资料及调查记录已经发布。不同机构仍可根据这些记录进行核验，部分居民开始在公共讨论中援引原始资料。',['C03','P03','P04','P23','M33'],'T',1,25,'reporter'),kind:'news',rounds:[5]},
  {...person('N02','数字服务覆盖扩大','本期完成的数字设施项目扩大了服务覆盖，同时有关信息来源集中度的讨论继续出现。',['P02','P21','P31'],'A',-1,24),kind:'news',rounds:[5]},
  {...person('N03','联合项目完成阶段评估','政府合作或公共服务项目完成既定阶段，一些居民开始使用新服务，后续评估仍需保留具体反馈。',['G03','G21','G31','G33'],'S',1,23,'resident'),kind:'news',rounds:[5]},
  {...person('N04','编辑资源调整引发讨论','本期部分新闻资源集中于专项栏目，新闻独立性相关的讨论正在编辑机构内部展开。',['M21','M02','M32'],'I',-1,22,'reporter'),kind:'news',rounds:[5]},
  ...[
    ['B01','街角的报亭','报亭每天更换新的刊物，居民在不同媒体之间选择阅读内容。国际事件的长期影响仍待观察。','person',3],
    ['B02','放学之后','学生在图书馆查找国际事务的背景资料，一份新的年度报告尚未完成。','person',4],
    ['B03','本期公共信息简报','公共机构整理本期虚构事件的通报，新的项目和社会讨论仍在推进。','news',5],
    ['B04','社区的一次讨论','居民围绕近期国际事件交换不同看法，许多人仍在等待可以核实的公开资料。','person',5],
    ['B05','回访记录','年度评估结束后，记者回到社区记录居民的意见。各地体验不同，仍需要持续观察。','person',6]
  ].map(([id,title,body,kind,round])=>({id,title,body,kind,rounds:[round],priority:0,neutral:true,artwork:'assets/slg/stories/resident.jpg'}))
];
