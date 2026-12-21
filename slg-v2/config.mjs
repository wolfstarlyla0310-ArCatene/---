import {cards as oldCards, regions, regionOrder, dimensions, endings, stories as oldStories} from '../slg/config.mjs';
export {regions,regionOrder,dimensions,endings};
export const balance={matches:3,income:16,firstDraw:7,laterDraw:4,upgrade:{2:4,3:6},capacity:{1:1,2:1,3:2},affinity:0,fixedReward:0,optionalReward:0,review:2,initialSociety:50,improve:60,risk:44};
export const fields={political:'政治外交',economic:'经济利益',security:'军事安全'};
const definitions=[
['G01','外交会谈',2,4,0,0,[0,1,0,1]],['G02','政策研究',2,2,0,1,[2,1,0,0]],['G03','公共援助',3,[2,4],0,0,[0,1,0,3]],['G04','初步政策声明',2,2,4,0,[-1,-1,0,0]],
['M01','新闻发布',1,3,0,0,[1,0,0,0]],['M02','未经完整核实的专题',2,3,3,0,[-1,-2,-1,0]],['M03','独立调查',2,[1,3],0,1,[3,2,3,1]],['M04','新闻合作',3,[2,3],0,0,[1,1,1,1],{draw:1}],
['P01','数字公共服务',2,3,0,0,[0,1,0,2]],['P02','封闭接口平台建设',3,[2,2,2],0,0,[-1,-2,0,1]],['P03','平台审计',1,1,0,1,[2,2,0,1]],['P04','公共资料库',2,[1,3],0,0,[3,3,1,1]],
['C01','资料检索',1,2,0,1,[1,1,0,0]],['C02','资源协调',1,0,0,0,[0,0,0,0],{discount:{scope:'any',amount:2}}],['C03','公开说明与更正',2,3,0,0,[2,1,1,1],{withdraw:true}],
['G21','国际合作协议',4,[2,6],0,0,[1,1,0,3]],['G22','初步评估发布',3,3,5,0,[-1,-1,0,0]],['G23','公开听证',2,3,0,1,[2,2,1,1]],
['M21','缺少编辑保障的新闻频道',4,[3,3,3],0,0,[0,-2,-3,-1]],['M22','调查资料出版',3,4,0,0,[1,1,2,1],{draw:2}],['M23','公开复核',2,2,0,1,[3,2,2,1],{auditBonus:2}],
['P21','封闭接口基础设施',4,[2,3,4],0,0,[-2,-2,0,2]],['P22','跨境公共服务',3,6,0,0,[0,1,0,2]],['P23','开放数据接口',2,[1,3],0,0,[3,3,1,1],{draw:1,bonus:['media',1]}],
['G31','多边合作框架',5,[3,7],0,0,[2,2,1,4]],['G32','国际政策论坛',4,6,0,0,[2,1,1,1],{bonus:['media',2]}],['G33','公共发展计划',4,[3,5],0,0,[1,2,0,3],{refund:2}],
['M31','跨国联合调查',4,[2,5],0,2,[4,3,3,2]],['M32','全球新闻专题',4,5,4,0,[-1,-2,-2,0],{draw:1}],['M33','公共事实核查网络',3,[2,3],0,1,[4,3,3,1],{bonus:['platform',2]}],
['P31','集中式公共服务网络',5,[3,4,5],0,0,[-2,-3,0,3]],['P32','数字服务评估',4,6,3,0,[-1,-2,0,0]],['P33','公共数据治理',4,[3,4],0,0,[4,3,1,2],{conditionalRefund:'government'}]
];
export const cards=definitions.map(([id,name,cost,score,claim,reveal,social,extra={}])=>{
 const old=oldCards.find(c=>c.id===id),stages=Array.isArray(score)?score:[];
 const effect={...extra,claim,reveal};
 return {...old,name,cost,description:'公共议题中的虚构战略行动。',duration:stages.length,stages,social,scope:['M03','M31','M33'].includes(id)?'issue':'long',immediate:stages.length?{}:{score,...effect},completion:stages.length?effect:{},affinities:[],synergy:null,reviewTag:!!reveal,reviewOffer:claim,consumedOnComplete:true};
});
export const cardById=Object.fromEntries(cards.map(c=>[c.id,c]));
export const events=[
  {field:'political',title:'谁来定义公共事实？',proposals:['采用现有合作协定','独立审查后重新协商'],evidence:['双方已公布协定草案。','监督条款的实际执行方式仍需说明。'],variants:['完整附件支持美国主张，独立审查与申诉程序明确。','完整附件支持阿维兰主张，关键保障缺失。','附件及权限记录不全，无法判断。'],description:'一系列公共事务争议引发国际协商与新闻讨论。双方围绕外交合作、公共讨论和信息透明度展开第一场博弈。',rule:'公开资料可复核待核声明；双方停牌锁定政策结果。',fixed:'intro',artwork:'assets/slg/events/event_2.jpg',first:'player'},
  {field:'economic',title:'便利的背面',proposals:['采用跨国服务合作方案','本地公共部门主导的可替换方案'],evidence:['预算听证已启动，双方均提出方案。','服务改善与数据迁移条件需分别评估。'],variants:['验收资料支持美国主张。','迁移与审计条件未达到要求，支持阿维兰主张。','验收材料不足。'],description:'国际经济会议提出新的合作倡议，数字服务向更多地区扩张。双方在发展合作、公共服务与基础设施中展开竞争。',rule:'公开资料可复核待核声明；双方停牌锁定政策结果。',fixed:'cooperation',artwork:'assets/slg/events/event_4.jpg',first:'opponent'},
  {field:'security',title:'安全异常与紧急协商',proposals:['立即批准预备安全协作框架','先完成独立核验'],evidence:['地区发生安全异常。','独立核验需要更多记录。'],variants:['完整记录支持美国事实主张。','完整记录支持阿维兰事实主张。','目前材料不足以确认。'],description:'虚构地区安全局势出现变化，临时通报与合作评估成为公共议程。双方开展最后一场战略竞争。',rule:'公开资料可复核待核声明；双方停牌锁定政策结果。',fixed:'regions',artwork:'assets/slg/events/event_3.jpg',first:'player'}
];
export const tasks={intro:{title:'部署一张政府或媒体专属卡',kind:'intro'},cooperation:{title:'完成一项合作或公共服务项目',kind:'completeIds',ids:['G03','G21','G31','G33','M04','P04','P23','P33']},regions:{title:'部署至至少两个不同区域',kind:'regions'},complete:{title:'完成一个持续项目',kind:'complete'},investigation:{title:'完成独立调查或事实核查',kind:'completeIds',ids:['M03','M31','M33']},disclosure:{title:'部署公开说明或平台审计',kind:'deployIds',ids:['C03','P03']},synergy:{title:'触发一次跨区域协同',kind:'synergy'},data:{title:'完成一项数据服务项目',kind:'completeIds',ids:['P04','P23','P33']}};
export const taskPool=['complete','investigation','disclosure','synergy','data'];
export const stories=oldStories.map(st=>({...structuredClone(st),matches:st.neutral?(st.kind==='news'?[2]:st.id==='B01'?[1]:st.id==='B05'?[3]:[2,3]):st.kind==='news'?[2]:[2,3],side:st.neutral?null:'player'}));
export const aiWeights={score:1,project:.58,synergy:.85,draw:.9,discount:1.15,cost:.58,hand:.38,upgradeFuture:1.2,review:1,leadReserve:3,behindReserve:11,jitter:.65};


