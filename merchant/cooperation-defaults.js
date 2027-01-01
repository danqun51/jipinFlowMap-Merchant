(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MerchantCooperationDefaults=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
  const copy=value=>value===undefined?undefined:JSON.parse(JSON.stringify(value)),same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b)),method=value=>['goods','cash'].includes(value),id=value=>typeof value==='string'&&/^[A-Za-z0-9:_-]{1,128}$/.test(value),at=value=>typeof value==='string'&&Number.isFinite(Date.parse(value)),keys=(value,list)=>value&&Object.keys(value).sort().join(',')===[...list].sort().join(',');
  const cashTier=(categoryId,prices)=>({ordinary:'single',large:prices&&!Object.hasOwn(prices,'large')?'single':'large','chain-head':'chain','chain-branch':'branch'})[categoryId]||null;
  const cashTierNames={single:'普通单店',large:'大型单店',chain:'连锁店',branch:'分店'};
  const cashPricingTierKeys=prices=>Object.hasOwn(prices||{},'large')?['single','large','chain','branch']:['single','chain','branch'];
  const cashTierLabel=(prices,key)=>key==='single'&&!Object.hasOwn(prices||{},'large')?'单店（含普通、大型单店）':cashTierNames[key];
  const cashPricingValid=prices=>keys(prices,cashPricingTierKeys(prices))&&Object.values(prices).every(value=>value===null||Number.isSafeInteger(value)&&value>0&&value<=100000000)&&Object.values(prices).some(value=>value!==null);
  const cashBaseAmount=prices=>prices?.single??prices?.large??prices?.chain??prices?.branch??null;
  const retailQuoteValid=(quote,prices)=>keys(quote,['categoryId','tierId','amountCents'])&&cashTier(quote.categoryId,prices)===quote.tierId&&quote.amountCents===prices[quote.tierId]&&Number.isSafeInteger(quote.amountCents)&&quote.amountCents>0;
  const actorValid=(actor,partyId)=>keys(actor,['accountId','organizationId','name','role'])&&actor.role==='代理商'&&actor.organizationId===partyId&&id(actor.accountId)&&typeof actor.name==='string'&&!!actor.name.trim()&&actor.name.length<=60;
  const empty=(partyId,mode)=>({schemaVersion:1,partyId,mode,revision:0,selectedMethod:null,conditions:{goods:null,cash:null}});
  const schemeNumber=value=>typeof value==='string'&&/^goods-scheme-(?:[1-9]|[1-4]\d|50)$/.test(value)?Number(value.slice('goods-scheme-'.length)):0;
  const schemeName=value=>{const number=schemeNumber(value),digits=['','一','二','三','四','五','六','七','八','九'];return number?'方案'+(number<10?digits[number]:number<20?'十'+digits[number%10]:digits[Math.floor(number/10)]+'十'+digits[number%10]):'';};
  const schemeCondition=scheme=>({version:scheme.version,terms:copy(scheme.terms),updatedAt:scheme.updatedAt,updatedBy:copy(scheme.updatedBy)});
  const goodsSchemes=config=>Array.isArray(config?.goodsSchemes)?copy(config.goodsSchemes):config?.conditions?.goods?[{id:'goods-scheme-1',name:'方案一',...copy(config.conditions.goods)}]:[];
  const selectedGoodsSchemeId=config=>config?.selectedGoodsSchemeId||goodsSchemes(config)[0]?.id||null;
  const nextGoodsSchemeId=config=>{const number=Math.max(0,...goodsSchemes(config).map(item=>schemeNumber(item.id)))+1;if(number>50)throw Error('最多可保存50个货物核销方案');return 'goods-scheme-'+number;};
  function valid(config,partyId,mode,termsValid){
    const extended=config&&(Object.hasOwn(config,'goodsSchemes')||Object.hasOwn(config,'selectedGoodsSchemeId'));
    if(!keys(config,['schemaVersion','partyId','mode','revision','selectedMethod','conditions',...(extended?['goodsSchemes','selectedGoodsSchemeId']:[]),...(config&&Object.hasOwn(config,'cashPricing')?['cashPricing']:[])])||!id(partyId)||partyId==='headquarters'||!['demo','live'].includes(mode)||config.schemaVersion!==1||config.partyId!==partyId||config.mode!==mode||!Number.isSafeInteger(config.revision)||config.revision<0||!keys(config.conditions,['goods','cash'])||!(config.selectedMethod===null||method(config.selectedMethod)))return false;
    const conditionValid=(item,key)=>item===null||keys(item,['version','terms','updatedAt','updatedBy'])&&Number.isSafeInteger(item.version)&&item.version>0&&item.version<=config.revision&&item.terms?.method===key&&termsValid(item.terms,mode)&&at(item.updatedAt)&&actorValid(item.updatedBy,partyId);
    if(!['goods','cash'].every(key=>conditionValid(config.conditions[key],key)))return false;
    if(extended){const rows=config.goodsSchemes;if(!Array.isArray(rows)||rows.length>50||new Set(rows.map(item=>item?.id)).size!==rows.length||new Set(rows.map(item=>item?.name)).size!==rows.length||rows.some(item=>!keys(item,['id','name','version','terms','updatedAt','updatedBy'])||!schemeNumber(item.id)||item.name!==schemeName(item.id)||!conditionValid(schemeCondition(item),'goods')))return false;const selected=rows.find(item=>item.id===config.selectedGoodsSchemeId);if(rows.length?!selected||!same(config.conditions.goods,schemeCondition(selected)):config.selectedGoodsSchemeId!==null||config.conditions.goods!==null)return false;}
    if(Object.hasOwn(config,'cashPricing')&&(!cashPricingValid(config.cashPricing)||!config.conditions.cash||config.conditions.cash.terms.amountCents!==cashBaseAmount(config.cashPricing)))return false;
    if(config.revision===0)return config.selectedMethod===null&&config.conditions.goods===null&&config.conditions.cash===null;
    return method(config.selectedMethod)&&!!config.conditions[config.selectedMethod];
  }
  function assertUpdate(before,next,partyId,mode,termsValid){
    if(!valid(before,partyId,mode,termsValid)||!valid(next,partyId,mode,termsValid)||next.revision<before.revision||next.revision===before.revision&&!same(before,next))throw Error('默认合作条件版本或归属不一致，原方案保留');
    if(before.cashPricing&&!next.cashPricing)throw Error('原店铺类型现金价格不能丢失');
    if(Object.hasOwn(before.cashPricing||{},'large')&&!Object.hasOwn(next.cashPricing||{},'large'))throw Error('普通单店与大型单店金额不能重新合并');
    const oldCash=before.conditions.cash,newCash=next.conditions.cash;if(oldCash&&(!newCash||newCash.version<oldCash.version||newCash.version===oldCash.version&&(!same(oldCash,newCash)||!same(before.cashPricing,next.cashPricing))))throw Error('现金合作条件或分类金额不能无版本改写');
    const nextRows=goodsSchemes(next);for(const old of goodsSchemes(before)){const row=nextRows.find(item=>item.id===old.id);if(!row||row.version<old.version||row.version===old.version&&!same(row,old))throw Error('原货物核销方案不能删除或无版本改写');}
  }
  function saveGoodsScheme(config,schemeId,terms,actor,now,termsValid,setDefault=false){
    if(!valid(config,config?.partyId,config?.mode,termsValid)||!actorValid(actor,config.partyId)||!schemeNumber(schemeId)||terms?.method!=='goods'||!termsValid(terms,config.mode)||!at(now))throw Error('货物核销方案资料不完整或无权保存');
    const rows=goodsSchemes(config),old=rows.find(item=>item.id===schemeId);if(!old&&schemeId!==nextGoodsSchemeId(config))throw Error('请按顺序新增货物核销方案');
    const unchanged=old&&same(old.terms,terms),alreadyDefault=config.selectedMethod==='goods'&&selectedGoodsSchemeId(config)===schemeId;if(unchanged&&(!setDefault||alreadyDefault))return copy(config);
    const next=copy(config);next.revision++;next.goodsSchemes=rows;const saved=unchanged?old:{id:schemeId,name:schemeName(schemeId),version:(old?.version||0)+1,terms:copy(terms),updatedAt:now,updatedBy:copy(actor)},index=rows.findIndex(item=>item.id===schemeId);if(index>=0)rows[index]=saved;else rows.push(saved);
    next.selectedGoodsSchemeId=setDefault?schemeId:selectedGoodsSchemeId(config)||schemeId;next.conditions.goods=schemeCondition(rows.find(item=>item.id===next.selectedGoodsSchemeId));if(setDefault||next.selectedMethod===null)next.selectedMethod='goods';if(!valid(next,next.partyId,next.mode,termsValid))throw Error('货物核销方案未完整保存');return next;
  }
  function saveCashPricing(config,prices,terms,actor,now,termsValid){
    if(!valid(config,config?.partyId,config?.mode,termsValid)||!actorValid(actor,config.partyId)||!cashPricingValid(prices)||terms?.method!=='cash'||terms.amountCents!==cashBaseAmount(prices)||!termsValid(terms,config.mode)||!at(now))throw Error('请按店铺类型填写现金收款金额和完整合作条件');
    if(Object.hasOwn(config.cashPricing||{},'large')&&!Object.hasOwn(prices,'large'))throw Error('普通单店与大型单店金额不能重新合并');
    if(config.selectedMethod==='cash'&&same(config.cashPricing,prices)&&same(config.conditions.cash?.terms,terms))return copy(config);const next=copy(config);next.revision++;next.selectedMethod='cash';next.cashPricing=copy(prices);next.conditions.cash={version:(config.conditions.cash?.version||0)+1,terms:copy(terms),updatedAt:now,updatedBy:copy(actor)};return next;
  }
  function save(config,selected,terms,actor,now,termsValid){
    if(!valid(config,config?.partyId,config?.mode,termsValid)||!actorValid(actor,config.partyId)||!method(selected)||terms?.method!==selected||!termsValid(terms,config.mode)||!at(now))throw Error('默认合作方案资料不完整或无权保存');
    if(selected==='cash'&&config.cashPricing)throw Error('请按店铺类型保存现金收款价格');
    if(selected==='goods'&&Object.hasOwn(config,'goodsSchemes'))return saveGoodsScheme(config,selectedGoodsSchemeId(config)||nextGoodsSchemeId(config),terms,actor,now,termsValid,true);
    if(config.selectedMethod===selected&&same(config.conditions[selected]?.terms,terms))return copy(config);const next=copy(config);next.revision++;next.selectedMethod=selected;next.conditions[selected]={version:(next.conditions[selected]?.version||0)+1,terms:copy(terms),updatedAt:now,updatedBy:copy(actor)};return next;
  }
  function planValid(plan,partyId,mode,termsValid){
    const hasScheme=plan&&Object.hasOwn(plan,'scheme');return keys(plan,['schemaVersion','id','partyId','mode','source','defaultRevision','method','terms',...(hasScheme?['scheme']:[]),...(plan&&Object.hasOwn(plan,'cashPricing')?['cashPricing']:[]),...(plan&&Object.hasOwn(plan,'retailQuote')?['retailQuote']:[])])&&plan.schemaVersion===1&&id(plan.id)&&plan.partyId===partyId&&id(partyId)&&partyId!=='headquarters'&&plan.mode===mode&&['demo','live'].includes(mode)&&['default','custom','scheme'].includes(plan.source)&&Number.isSafeInteger(plan.defaultRevision)&&plan.defaultRevision>=(plan.source==='custom'?0:1)&&method(plan.method)&&plan.terms?.method===plan.method&&termsValid(plan.terms,mode)&&(plan.source!=='scheme'||hasScheme)&&(!hasScheme||plan.method==='goods'&&plan.source!=='custom'&&keys(plan.scheme,['id','name','version'])&&!!schemeNumber(plan.scheme.id)&&plan.scheme.name===schemeName(plan.scheme.id)&&Number.isSafeInteger(plan.scheme.version)&&plan.scheme.version>0&&plan.scheme.version<=plan.defaultRevision)&&(!Object.hasOwn(plan,'cashPricing')||plan.method==='cash'&&cashPricingValid(plan.cashPricing)&&(plan.retailQuote?retailQuoteValid(plan.retailQuote,plan.cashPricing)&&plan.terms.amountCents===plan.retailQuote.amountCents:plan.terms.amountCents===cashBaseAmount(plan.cashPricing)))&&(!Object.hasOwn(plan,'retailQuote')||!!plan.cashPricing&&retailQuoteValid(plan.retailQuote,plan.cashPricing));
  }
  const schemeReference=scheme=>({id:scheme.id,name:scheme.name,version:scheme.version});
  function freeze(config,planId,termsValid){
    if(!valid(config,config?.partyId,config?.mode,termsValid)||!method(config.selectedMethod)||!id(planId))throw Error('请先在首页设置默认合作方案');
    const scheme=config.selectedMethod==='goods'&&config.goodsSchemes?.find(item=>item.id===config.selectedGoodsSchemeId);return {schemaVersion:1,id:planId,partyId:config.partyId,mode:config.mode,source:'default',defaultRevision:config.revision,method:config.selectedMethod,terms:copy(config.conditions[config.selectedMethod].terms),...(scheme?{scheme:schemeReference(scheme)}:{}),...(config.selectedMethod==='cash'&&config.cashPricing?{cashPricing:copy(config.cashPricing)}:{})};
  }
  function schemePlan(config,schemeId,planId,termsValid){
    if(!valid(config,config?.partyId,config?.mode,termsValid)||!id(planId))throw Error('货物核销方案资料待核对');const scheme=goodsSchemes(config).find(item=>item.id===schemeId);if(!scheme)throw Error('请选择已保存的货物核销方案');return {schemaVersion:1,id:planId,partyId:config.partyId,mode:config.mode,source:'scheme',defaultRevision:config.revision,method:'goods',terms:copy(scheme.terms),scheme:schemeReference(scheme)};
  }
  function custom(partyId,mode,defaultRevision,terms,planId,termsValid,cashPricing){
    const plan={schemaVersion:1,id:planId,partyId,mode,source:'custom',defaultRevision,method:terms?.method,terms:copy(terms),...(cashPricing?{cashPricing:copy(cashPricing)}:{})};if(!planValid(plan,partyId,mode,termsValid))throw Error('本次合作方案不完整');return plan;
  }
  function resolveRetailPlan(plan,categoryId,termsValid){
    if(!planValid(plan,plan?.partyId,plan?.mode,termsValid))throw Error('邀请合作方案待核对');if(!plan.cashPricing)return copy(plan);const tierId=cashTier(categoryId,plan.cashPricing);if(!tierId)throw Error('请先选择店铺类型');const amountCents=plan.cashPricing[tierId];if(!Number.isSafeInteger(amountCents)||amountCents<=0)throw Error((cashTierNames[tierId]||'该类店铺')+'现金合作金额尚未设置，请联系代理商');const next=copy(plan);next.terms.amountCents=amountCents;next.retailQuote={categoryId,tierId,amountCents};if(!planValid(next,next.partyId,next.mode,termsValid))throw Error('店铺类型与现金合作金额不匹配');return next;
  }
  return {cashTier,cashTierNames,cashPricingTierKeys,cashTierLabel,cashPricingValid,cashBaseAmount,saveCashPricing,resolveRetailPlan,copy,same,actorValid,empty,valid,assertUpdate,save,saveGoodsScheme,goodsSchemes,selectedGoodsSchemeId,nextGoodsSchemeId,schemeName,planValid,freeze,schemePlan,custom};
});
