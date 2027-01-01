// 员工开店提成与合伙人分佣分开保存；正式核算、发放以后台回执为准。
(function(root){
  'use strict';
  function forOrganization(organizationId='headquarters'){
    if(typeof organizationId!=='string'||!/^[A-Za-z0-9:_-]{1,128}$/.test(organizationId))throw Error('提成所属单位无效');
    const ownerRole=organizationId==='headquarters'?'总部':'代理商';
  const clone=value=>JSON.parse(JSON.stringify(value));
  const text=(value,max=160)=>typeof value==='string'&&value.trim()===value&&value.length>0&&value.length<=max&&!/[\u0000-\u001f\u007f]/.test(value);
  const date=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
  const canonical=value=>JSON.stringify(value,(_key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item);
  const cents=value=>Number.isSafeInteger(value)&&value>=0&&value<=10000000;
  const categories=Object.freeze({...(organizationId==='headquarters'?{'agent-opening':'开发代理商'}:{}),ordinary:'普通单店',large:'大型单店','chain-head':'连锁店','chain-branch':'分店'});
  const policy=rule=>rule?.accountId==='*';
  const ratesValid=(rates,method)=>rates&&typeof rates==='object'&&!Array.isArray(rates)&&Object.keys(rates).length===Object.keys(categories).length&&Object.keys(categories).every(key=>Object.hasOwn(rates,key)&&Number.isSafeInteger(rates[key])&&rates[key]>=0&&rates[key]<=(method==='percentage'?10000:10000000));
  function decimal(value){
    if(typeof value!=='string'||!/^(?:0|[1-9]\d{0,5})(?:\.\d{1,2})?$/.test(value))throw Error('请填写有效数字，最多两位小数');
    const [whole,fraction='']=value.split('.');return Number(whole)*100+Number(fraction.padEnd(2,'0'));
  }
  function ruleValid(rule,mode){
    return rule&&['demo','live'].includes(mode)&&rule.mode===mode&&text(rule.id)&&rule.organizationId===organizationId&&text(rule.accountId,128)&&text(rule.staffName,60)&&['percentage','fixed'].includes(rule.method)&&(policy(rule)?rule.staffName==='全体员工'&&!Object.hasOwn(rule,'value')&&ratesValid(rule.rates,rule.method):Number.isSafeInteger(rule.value)&&rule.value>=0&&rule.value<=(rule.method==='percentage'?10000:10000000))&&Number.isSafeInteger(rule.version)&&rule.version>0&&date(rule.effectiveAt)&&date(rule.createdAt)&&Date.parse(rule.effectiveAt)>=Date.parse(rule.createdAt)&&rule.actor?.organizationId===organizationId&&rule.actor.role===ownerRole&&text(rule.actor.accountId,128)&&text(rule.actor.name,60)&&text(rule.note,200);
  }
  function amount(rule,basis,category){if(!cents(basis))throw Error('计提基数无效');const value=policy(rule)?rule.rates?.[category]:rule.value;if(!Number.isSafeInteger(value))throw Error('请核对门店类型后计算提成');return rule.method==='fixed'?value:Math.floor((basis*value+5000)/10000);}
  function atRule(rules,accountId,at){return rules.filter(rule=>(rule.accountId===accountId||policy(rule))&&Date.parse(rule.effectiveAt)<=Date.parse(at)).sort((a,b)=>Date.parse(b.effectiveAt)-Date.parse(a.effectiveAt)||b.version-a.version)[0]||null;}
  function recordValid(record,rules,mode){
    if(!record||record.mode!==mode||mode!=='live'||!text(record.id)||record.organizationId!==organizationId||!text(record.accountId,128)||!['opening','agent-opening'].includes(record.kind)||!cents(record.basisCents)||record.basisCents<=0||!cents(record.commissionCents)||!date(record.earnedAt)||!['pending','paid'].includes(record.status))return false;
    if(record.kind==='opening'&&(!text(record.storeId)||!text(record.storeName,100))||record.kind==='agent-opening'&&(!text(record.agentId)||!text(record.agentName,100)))return false;
    const rule=atRule(rules,record.accountId,record.earnedAt),category=record.kind==='agent-opening'?'agent-opening':record.billingCategory;if(!rule||rule.id!==record.ruleId||policy(rule)&&(!Object.hasOwn(categories,category)||record.kind==='opening'&&category==='agent-opening')||record.commissionCents!==amount(rule,record.basisCents,category))return false;
    if(record.paidBy!==undefined&&(!record.paidBy||record.paidBy.organizationId!==organizationId||!text(record.paidBy.accountId,128)||!text(record.paidBy.name,60)||!(organizationId==='headquarters'?['总部','总管']:['代理商']).includes(record.paidBy.role)))return false;
    return record.status==='pending'?record.version===0&&!record.paidAt&&!record.reference&&!record.paidBy:record.version===1&&date(record.paidAt)&&Date.parse(record.paidAt)>=Date.parse(record.earnedAt)&&text(record.reference,128);
  }
  function valid(state,mode){
    if(!state||!['demo','live'].includes(mode)||state.schemaVersion!==1||state.mode!==mode||organizationId!=='headquarters'&&state.organizationId!==organizationId||!Array.isArray(state.rules)||!Array.isArray(state.records)||state.rules.length>10000||state.records.length>10000)return false;
    const ids=new Set(),versions=new Map();
    for(const rule of state.rules){const prior=versions.get(rule.accountId);if(!ruleValid(rule,mode)||ids.has(rule.id)||rule.version!==(prior?.version||0)+1||prior&&Date.parse(rule.effectiveAt)<=Date.parse(prior.effectiveAt))return false;ids.add(rule.id);versions.set(rule.accountId,rule);}
    const records=new Set(),targets=new Set();for(const record of state.records){const target=record.kind==='agent-opening'?'agent:'+record.agentId:'store:'+record.storeId;if(!recordValid(record,state.rules,mode)||records.has(record.id)||targets.has(target))return false;records.add(record.id);targets.add(target);}return true;
  }
  function empty(mode='demo'){return{schemaVersion:1,mode,...(organizationId==='headquarters'?{}:{organizationId}),rules:[],records:[]};}
  function merge(state,rules,records,mode){
    if(!valid(state,mode)||!Array.isArray(rules)||!Array.isArray(records))throw Error('业务员提成数据无效');
    const next=clone(state),seen=new Set();
    for(const rule of rules){if(!ruleValid(rule,mode)||seen.has(rule.id))throw Error('提成标准回执不完整');seen.add(rule.id);const old=next.rules.find(item=>item.id===rule.id);if(old){if(canonical(old)!==canonical(rule))throw Error('不能改写历史提成标准');}else next.rules.push(clone(rule));}
    next.rules.sort((a,b)=>a.accountId.localeCompare(b.accountId)||a.version-b.version);seen.clear();
    for(const record of records){if(seen.has(record?.id))throw Error('提成记录重复');seen.add(record?.id);const old=next.records.find(item=>item.id===record?.id);if(old){const frozen=item=>Object.fromEntries(Object.entries(item).filter(([key])=>!['status','version','paidAt','reference','paidBy'].includes(key)));if(canonical(frozen(old))!==canonical(frozen(record))||record.version<old.version||record.version===old.version&&canonical(old)!==canonical(record)||old.status==='paid'&&canonical(old)!==canonical(record))throw Error('不能改写原始提成或发放记录');Object.assign(old,clone(record));}else next.records.push(clone(record));}
    if(!valid(next,mode))throw Error('提成人员、版本或金额不匹配');return next;
  }
  function save(state,person,input,actor,now){
    if(!valid(state,'demo')||person?.organizationId!==organizationId||person.role!=='业务'||person.status!=='active'||actor?.role!==ownerRole)throw Error('仅本单位负责人可为已开通业务员设置提成');
    const prior=state.rules.filter(rule=>rule.accountId===person.accountId).at(-1),value=decimal(input.value),effectiveAt=new Date(Math.max(Date.parse(now),prior?Date.parse(prior.effectiveAt)+1:0)).toISOString();
    const rule={id:input.id,organizationId:organizationId,mode:'demo',accountId:person.accountId,staffName:person.name,method:input.method,value,version:(prior?.version||0)+1,createdAt:effectiveAt,effectiveAt,actor:clone(actor),note:input.note};return{rule,state:merge(state,[rule],[],'demo')};
  }
  function savePolicy(state,input,actor,now){
    if(!valid(state,'demo')||actor?.role!==ownerRole||actor.organizationId!==organizationId)throw Error('仅本单位负责人可设置开发提成标准');
    if(!input||!['fixed','percentage'].includes(input.method)||!input.values||Object.keys(input.values).length!==Object.keys(categories).length||!date(now))throw Error('请选择金额或百分比，并完整填写本单位全部开发标准');
    const rates=Object.fromEntries(Object.keys(categories).map(key=>[key,decimal(input.values[key])]));if(!ratesValid(rates,input.method))throw Error(input.method==='percentage'?'百分比须在0–100%之间':'金额须在0–100000元之间');
    const prior=state.rules.filter(policy).at(-1),latest=state.rules.reduce((max,rule)=>Math.max(max,Date.parse(rule.effectiveAt)),0),effectiveAt=new Date(Math.max(Date.parse(now),latest+1)).toISOString();
    const rule={id:input.id,organizationId:organizationId,mode:'demo',accountId:'*',staffName:'全体员工',method:input.method,rates,version:(prior?.version||0)+1,createdAt:effectiveAt,effectiveAt,actor:clone(actor),note:input.note};return{rule,state:merge(state,[rule],[],'demo')};
  }
  function preview(state,applications,people){
    if(!valid(state,'demo'))throw Error('提成标准读取失败');
    return applications.filter(item=>item.demo!==false&&item.development?.mode==='demo'&&item.development.kind===(organizationId==='headquarters'?'headquarters-business':'agent-business')&&(organizationId==='headquarters'||item.agentId===organizationId)&&item.development.organizationId===organizationId&&people.some(person=>person.accountId===item.development.accountId)&&item.authorization==='approved'&&item.receipt?.state==='confirmed').map(item=>{
      const rule=atRule(state.rules,item.development.accountId,item.receipt.receivedAt),classified=!policy(rule)||Object.hasOwn(categories,item.billingCategory)&&item.billingCategory!=='agent-opening';return{id:'opening:'+item.id,organizationId:organizationId,accountId:item.development.accountId,storeId:item.storeId,storeName:item.name,kind:'opening',...(item.billingCategory?{billingCategory:item.billingCategory}:{}),basisCents:item.receipt.amountCents,commissionCents:rule&&classified?amount(rule,item.receipt.amountCents,item.billingCategory):null,ruleId:rule?.id||'',earnedAt:item.receipt.receivedAt,status:!rule?'needs-rule':classified?'estimated':'needs-category',mode:'demo'};
    });
  }
  const api=Object.freeze({categories,policy,ratesValid,empty,valid,ruleValid,recordValid,decimal,amount,atRule,merge,save,savePolicy,preview,canonical,forOrganization});return api;
  }
  const api=forOrganization();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.MerchantBusinessCommission=api;
})(typeof window==='object'?window:null);
