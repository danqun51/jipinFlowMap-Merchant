(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MerchantPersonalCommissionQuery=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const groups=Object.freeze({all:'全部',writeoff:'核销',commission:'佣金'});
  const kinds=Object.freeze({development:'开发店铺佣金',renewal:'续费店铺佣金'});
  const parties=Object.freeze({company:'公司核销',customer:'客户核销'});
  const statuses=Object.freeze({unsettled:'未核销',settled:'已核销'});
  const canonical=value=>JSON.stringify(value,(_key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item);
  const text=(value,max=160)=>typeof value==='string'&&value.trim()===value&&!!value&&value.length<=max&&!/[\u0000-\u001f\u007f]/.test(value);
  const date=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
  const money=value=>Number.isSafeInteger(value)&&value>0&&value<=99999999999;
  const sameOwner=(row,owner)=>!!owner&&['accountId','organizationId','mode'].every(key=>row?.[key]===owner[key]);
  function proofValid(proof,mode){
    if(!proof||!text(proof.id,128)||!text(proof.name,128)||!['image/png','image/jpeg','image/webp'].includes(proof.mime)||!Number.isSafeInteger(proof.bytes)||proof.bytes<=0||proof.bytes>5242880||typeof proof.url!=='string')return false;
    if(mode==='demo')return proof.url.length<=7100000&&new RegExp('^data:'+proof.mime+';base64,[A-Za-z0-9+/]+={0,2}$').test(proof.url);
    try{const url=new URL(proof.url);return proof.url.length<=4096&&url.protocol==='https:'&&!url.username&&!url.password;}catch(_){return false;}
  }
  function recordValid(row,owner){
    if(!row||row.demoOnly===true||row.schemaVersion!==1||!sameOwner(row,owner)||!['demo','live'].includes(row.mode)||!text(row.id)||!text(row.targetId)||!text(row.targetName,100)||!text(row.description,300)||!Object.hasOwn(kinds,row.kind)||!Object.hasOwn(parties,row.party)||!money(row.amountCents)||!date(row.occurredAt)||!Object.hasOwn(statuses,row.status)||!Number.isSafeInteger(row.version)||row.version<0)return false;
    if(row.status==='unsettled')return row.settlement===null;
    const receipt=row.settlement;
    return !!receipt&&text(receipt.id)&&date(receipt.at)&&Date.parse(receipt.at)>=Date.parse(row.occurredAt)&&text(receipt.actor?.accountId,128)&&text(receipt.actor?.name,60)&&receipt.party===row.party&&receipt.amountCents===row.amountCents&&typeof receipt.reference==='string'&&receipt.reference.length<=128&&!/[\u0000-\u001f\u007f]/.test(receipt.reference)&&proofValid(receipt.screenshot,row.mode);
  }
  function merge(previous,incoming,owner){
    if(!Array.isArray(previous)||!Array.isArray(incoming)||incoming.length>20000)throw Error('本人佣金记录读取失败');
    const rows=new Map(),seen=new Set();
    for(const row of previous){if(!recordValid(row,owner)||rows.has(row.id))throw Error('本人佣金记录读取失败');rows.set(row.id,row);}
    const frozen=row=>({...row,status:null,settlement:null,version:0});
    for(const row of incoming){
      if(!recordValid(row,owner)||seen.has(row.id))throw Error('佣金回执与当前登录人、核销方或金额不匹配');seen.add(row.id);
      const old=rows.get(row.id);
      if(old&&(canonical(frozen(old))!==canonical(frozen(row))||row.version<old.version||row.version===old.version&&canonical(old)!==canonical(row)||old.status==='settled'&&canonical(old)!==canonical(row)))throw Error('原始佣金及已核销凭据不能改写');
      rows.set(row.id,row);
    }
    return JSON.parse(JSON.stringify([...rows.values()]));
  }
  function select(rows,{group='writeoff',type=group==='all'?'all':'development',status='all'}={}){
    if(!Object.hasOwn(groups,group)||type!=='all'&&!Object.hasOwn(group==='commission'?parties:kinds,type)||!['all','unsettled','settled'].includes(status))return [];
    return rows.filter(row=>(type==='all'||(group==='commission'?row.party:row.kind)===type)&&(status==='all'||(row.status==='settled'?'settled':'unsettled')===status));
  }
  // Display-only examples: no record schema or ledger writes; never accepted by merge().
  function demoRows(owner){
    if(owner?.mode!=='demo'||!text(owner.accountId,128)||!text(owner.organizationId,128))return [];
    return [
      {id:'development-company',targetName:'张三美妆店',description:'开发张三美妆店 · 普通单店',kind:'development',party:'company',amountCents:300000,occurredAt:'2026-10-30T02:00:00Z',paidAt:'2026-10-31T02:30:00Z',actor:'公司财务（演示）'},
      {id:'development-customer',targetName:'李四美妆店',description:'开发李四美妆店 · 待所属代理商核销',kind:'development',party:'company',amountCents:80000,occurredAt:'2026-10-29T03:00:00Z'},
      {id:'renewal-company',targetName:'王二莽美妆',description:'王二莽美妆系统续费 · 第 2 年续费提成',kind:'renewal',party:'company',amountCents:60000,occurredAt:'2026-10-28T06:00:00Z'},
      {id:'renewal-customer',targetName:'赵六美妆店',description:'赵六美妆店系统续费 · 所属代理商已核销',kind:'renewal',party:'company',amountCents:120000,occurredAt:'2026-10-27T01:00:00Z',paidAt:'2026-10-28T01:30:00Z',actor:'周经理（代理商 · 演示）'}
    ].map((sample,index)=>{
      const id='own-commission-demo-'+sample.id;
      const end=new Date(sample.occurredAt);end.setUTCFullYear(end.getUTCFullYear()+1);end.setUTCDate(end.getUTCDate()-1);
      return {demoOnly:true,accountId:owner.accountId,organizationId:owner.organizationId,mode:'demo',kind:sample.kind,party:sample.party,amountCents:sample.amountCents,status:sample.paidAt?'settled':'unsettled',
        source:{sourceId:id,targetId:'demo-store-'+sample.id,targetName:sample.targetName,description:sample.description,occurredAt:sample.occurredAt,amountCents:sample.amountCents},
        example:{businessNumber:'DEMO-'+(sample.kind==='development'?'OPEN':'RENEW')+'-'+sample.occurredAt.slice(0,10).replace(/-/g,'')+'-'+String(index+1).padStart(4,'0'),storeType:'普通单店',sourceLabel:sample.kind==='development'?'新店开通审核通过后计提':'第2年续费审核通过后计提',commissionRule:'每店固定金额 '+(sample.amountCents/100).toFixed(2)+' 元（演示）',cooperationPeriod:sample.occurredAt.slice(0,10)+' 至 '+end.toISOString().slice(0,10),paymentMethod:sample.party==='company'?'银行转账（演示）':'微信转账（演示）',payer:sample.party==='company'?'公司出纳王会计（演示）':'周经理（代理商 · 演示）'},
        receipt:sample.paidAt?{paidAt:sample.paidAt,settledAt:new Date(Date.parse(sample.paidAt)+300000).toISOString(),actor:{name:sample.actor},reference:'DEMO-'+sample.id.toUpperCase(),institution:sample.party==='company'?'公司':sample.targetName}:null};
    });
  }
  function total(rows){return rows.some(row=>!money(row.amountCents)||row.status==='checking')?null:rows.reduce((sum,row)=>Number.isSafeInteger(sum+row.amountCents)?sum+row.amountCents:NaN,0);}
  return Object.freeze({groups,kinds,parties,statuses,canonical,sameOwner,proofValid,recordValid,merge,select,total,demoRows});
});
