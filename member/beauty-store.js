/* 商户预览和本机会员首页共用的演示数据。不复制审核、顾客或订单信息。 */
(function(){
  'use strict';
  const storageKey='free-gift-audit-prototype-v1';
  const sampleProject={quota:50,joined:30};
  const visited=o=>!!o.firstVisitAt || o.used.length>0 || o.verify==='done' || o.gifts.some(g=>g.done);
  // 定金订单在审核通过、实际参与或付清后，不再按未成交处理。
  const pendingVisit=o=>!!o?.reserveUntil && o.audit!=='refunded' && !visited(o) &&
    o.audit!=='passed' && !o.lines.some(x=>x.kind!=='deposit' && x.paid && x.amount>0) &&
    !o.lines.every(x=>x.paid||!x.amount) && !(o.bill.deposit && o.gifts.some(g=>g.claimed));
  // 同一会员的有效订单占一个名额，分期续付和重复查看不重复扣减。
  function usesSlot(order){
    return !!order&&order.audit!=='refunded'&&!(pendingVisit(order)&&Date.now()>=order.reserveUntil);
  }
  function slotsLeft(project,order){
    if(!Number.isSafeInteger(project.quota)||project.quota<=0)return null;
    return Math.max(0,project.quota-(project.joined??project.claimed??0)-Number(usesSlot(order)));
  }
  function snapshot(a,p,payment=p.payment){
    const item=p.items[0],technical=item.kind==='technical';
    const days=technical?undefined:Number(item.validityDays??a.validityDays??90);
    const gifts=p.giftEnabled===false?[]:p.gifts||[];
    return {
      activityId:a.id,projectId:p.id,memberLimit:a.memberLimit,
      activity:a.name,presaleStart:a.longTerm?'':a.presaleStart||a.start,start:a.longTerm?'':a.start,end:a.longTerm?'':a.end,
      name:p.name,description:p.description,salePrice:p.salePrice,
      payment:{...payment,serviceValidity:technical?undefined:{days}},
      item:{quota:item.quota,claimed:item.quota?(p.claimRecords?.length||0):0,cover:item.imageData,details:item.detailImages,kind:item.kind,price:item.price,priceIsTotal:item.priceIsTotal===true,displayPrice:item.displayPrice,
        count:item.count,duration:technical?item.operationDuration||item.duration:item.duration,
        interval:!technical&&item.count>1?Math.floor(days/(item.count-1)):0,valid:days},
      giftRefundable:payment.depositRefundable!==false,
      giftDeposit:gifts.length&&p.giftDepositEnabled!==false?Number(p.giftDeposit)||0:0,
      gifts:gifts.map(g=>({
        name:g.name,qty:g.quantity,price:Number(g.referencePrice??g.price)*(g.type==='product'||g.kind==='technical'?1:Number(g.count)||1),
        type:g.type,kind:g.kind,about:g.description,cover:g.imageData,details:g.detailImages,
        spec:g.type==='product'?'规格：'+(g.specification||g.description||'详情以商品信息为准'):g.detailSnapshot||g.description||'到店体验'
      }))
    };
  }
  function current(activities){
    const selected=activities?.find(a=>a.enabled===true);
    if(!selected||selected.longTerm)return selected;
    const today=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
    if(selected.end&&selected.end>=today)return selected;
    return activities.find(a=>a.longTerm&&a.id===selected.resumeActivityId);
  }
  function activeProjects(){
    try{
      const data=JSON.parse(localStorage.getItem(storageKey));
      let a=current(data?.activities);
      const today=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
      if(a&&!a.longTerm&&a.presaleStart>today){
        a=data.activities.find(item=>item.longTerm&&item.id===a.resumeActivityId);
      }
      if(!a)return [];
      return a?.plans?.filter(p=>p.items?.[0]&&p.payment?.payPlans?.length&&Number(p.salePrice)>0)
        .map(p=>snapshot(a,p))||[];
    }catch{ return []; }
  }
  function active(){
    return activeProjects()[0];
  }
  function previewKey(){
    return 'beauty-preview-'+(crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(18)),x=>x.toString(16).padStart(2,'0')).join(''));
  }
  function priceOf(c){
    const plan=c.payment,rule=plan.offer,tiers=plan.technicalDeposit||plan.payPlans.includes('installment')?rule?.tiers:[];
    const base=Number(c.salePrice);
    const prices=tiers?.length?tiers.map(t=>Number(t.total)):[base];
    if(plan.payPlans.includes('once')&&plan.payModes?.includes('online')&&rule?.online&&!rule.tiersOnly){
      prices.push(Number(rule.online));
    }
    const low=Math.min(...prices);
    if(!(low>0))return '';
    const price='¥'+low.toLocaleString('zh-CN',{maximumFractionDigits:2});
    const from=!!tiers?.length,prefix=from?'低至 ':'会员价 ';
    return {price,from,prefix,label:prefix+price};
  }
  function memberOrder(c){
    try{
      const key=c?'beauty-participation:'+encodeURIComponent(c.activityId)+':'+encodeURIComponent(c.projectId):'nicai_beauty_pay_v3';
      return JSON.parse((c?sessionStorage:localStorage).getItem(key))?.orders?.hydra;
    }catch{return null}
  }
  function quotaText(c,order){
    const item=c?c.item:sampleProject;
    const left=slotsLeft(item,order);
    return left===null?'':left?'剩余名额 '+left+' / '+item.quota:'已售罄';
  }
  function openHomeProject(config, switching=false){
    const last='beauty-home-preview';
    try{
      const raw=JSON.stringify(config);
      let key=sessionStorage.getItem(last);
      const known=/^beauty-preview-[a-f0-9-]{36}$/.test(key);
      if(!known||sessionStorage.getItem(key)!==raw){
        const next=previewKey();
        sessionStorage.setItem(next,raw);
        sessionStorage.setItem(last,next);
        if(known){sessionStorage.removeItem(key);sessionStorage.removeItem(key+'-order')}
        key=next;
      }
      if(switching)location.replace('beauty.html?intro=0&preview='+key);
      else location.href='beauty.html?intro=1&preview='+key;
    }catch{
      alert('无法打开门店预览，请检查浏览器存储空间。');
    }
  }
  window.BeautyStore={priceOf,memberOrder,quotaText,openHomeProject,storageKey,snapshot,active,activeProjects,current,previewKey,sampleProject,slotsLeft,pendingVisit,usesSlot};
})();
