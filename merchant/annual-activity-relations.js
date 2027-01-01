(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./annual-activity-grade.js'):root.MerchantAnnualActivityGrade);if(typeof module==='object'&&module.exports)module.exports=api;else root.MerchantAnnualActivityRelations=api;})(typeof window==='object'?window:globalThis,function(a){
  'use strict';const namespace='partner-portal',key='flowmap:partner:operations-demo:v1',copy=v=>JSON.parse(JSON.stringify(v));
  function partnerNodes(s,at=new Date().toISOString()){
    if(s?.mode!=='demo'||!Array.isArray(s.partners)||!Array.isArray(s.applications)||!Array.isArray(s.commissions))throw Error('合伙人店铺资料待核对');
    const nodes=s.partners.map(p=>({id:p.id,parentId:p.parentId||'',name:p.name,storeName:p.storeName,active:p.active===true,kind:'partner',context:{storeId:'partner-account:'+p.id,partnerId:p.id,partnerName:p.name,storeName:p.storeName,baseTier:p.grade==='ordinary'?null:p.grade,startedOn:p.maintenanceStartedOn||'2026-12-18',source:'partner-portal',mode:'demo'}}));
    for(const app of s.applications.filter(r=>r.status==='approved')){const p=s.cooperationProfiles?.find(r=>r.id===app.id);nodes.push({id:'store-app:'+app.id,parentId:s.maintenanceStoreParents?.[app.id]??app.referrerId,name:app.store.manager,storeName:app.store.name,kind:'store',active:!p?.stoppedAt&&(!p?.endsAt||Date.parse(p.endsAt)>Date.parse(at))});}
    if(!a.graphValid(nodes))throw Error('合伙人上下线关系待核对');return nodes;
  }
  function applyPartner(s,annual){const rows=annual.transfers.filter(r=>r.namespace===namespace);if(!rows.length&&!(s.appliedMaintenanceTransfers||[]).length)return s;const result=a.applyTransfers(annual,partnerNodes(s),namespace,s.appliedMaintenanceTransfers||[]),next=copy(s);next.partners.forEach(p=>p.parentId=result.nodes.find(n=>n.id===p.id).parentId);next.maintenanceStoreParents=Object.fromEntries(result.nodes.filter(n=>n.kind==='store').map(n=>[n.id.slice(10),n.parentId]));next.appliedMaintenanceTransfers=result.applied;return next;}
  return{namespace,key,partnerNodes,applyPartner};
});
