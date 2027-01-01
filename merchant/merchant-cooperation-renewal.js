(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./cooperation-defaults.js'):root.MerchantCooperationDefaults);if(typeof module==='object'&&module.exports)module.exports=api;else root.MerchantCooperationFlow=api;})(typeof window==='object'?window:globalThis,function(defaults){
  'use strict';
  const copy=value=>JSON.parse(JSON.stringify(value));
  const text=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  const day=value=>new Date(value).toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'});
  const validDay=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
  const money=value=>'¥'+(value/100).toFixed(2);
  const timestamp=value=>new Date(value).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false});
  function goodsName(scheme){
    const name=String(scheme.terms.title||'').trim().replace(/^货物核销\s*[·：:]\s*/,'').replace(/[（(]货物核销[）)]$/,'').trim()||scheme.name;
    return name.replace(/套餐$/,'')+'套餐（货物核销）';
  }
  function goodsMaterials(terms){
    const items=terms.lineItems||[],files=[...(terms.documents||[]),...(terms.screenshots||[])].filter(file=>file.purpose!=='contract');
    const lines=items.map(item=>'<div><span>'+text(item.content)+'</span><b>'+money(item.amountCents)+'</b></div>').join('');
    const list=items.length?'<details><summary>货物清单 · '+items.length+' 项</summary>'+lines+
      '<div><span>货物合计</span><b>'+money(items.reduce((sum,item)=>sum+item.amountCents,0))+'</b></div></details>':
      terms.categories?.length?'<details><summary>货物清单</summary><p>'+text(terms.categories.join('、'))+'</p></details>':
      '<small>'+(files.length?'货物清单见方案资料':'暂未提供货物清单')+'</small>';
    const docs=files.map(file=>'<button type="button" data-cr-preview="'+text(file.id)+'">'+
      (file.mime?.startsWith('image/')?'查看图片':'查看文档')+' · '+text(file.name)+' ›</button>').join('');
    return '<div class="mcr-materials">'+list+(docs||'<small>暂无方案文档</small>')+'</div>';
  }
  function offers(config,category,termsValid,now){
    if(!defaults.valid(config,config?.partyId,config?.mode,termsValid))throw Error('合作方案资料待核对');
    const rows=defaults.goodsSchemes(config).map(scheme=>({id:scheme.id,name:goodsName(scheme),plan:defaults.schemePlan(config,scheme.id,'merchant-'+scheme.id+'-r'+config.revision,termsValid)}));
    if(config.conditions.cash){
      try{const plan=defaults.resolveRetailPlan(defaults.freeze({...config,selectedMethod:'cash'},'merchant-cash-r'+config.revision,termsValid),category,termsValid);rows.unshift({id:'cash',name:'年费合作',plan});}catch(error){if(!config.cashPricing)throw error;}
    }
    return rows.filter(row=>row.plan.terms.periodSchemaVersion===2||row.plan.terms.endDate>=day(now)).map(row=>({...row,revision:config.revision,sourceAt:(row.id==='cash'?config.conditions.cash:defaults.goodsSchemes(config).find(item=>item.id===row.id)).updatedAt,terms:copy(row.plan.terms),amountCents:row.plan.terms.amountCents}));
  }
  function nextPeriod(endDate,now){
    const today=day(now);if(!validDay(endDate))throw Error('合作到期日期待核对');
    const tomorrow=new Date(Date.parse(endDate+'T00:00:00Z')+86400000).toISOString().slice(0,10),startDate=tomorrow>today?tomorrow:today;
    const [year,month,date]=startDate.split('-').map(Number),anniversary=Date.UTC(year+1,month-1,Math.min(date,new Date(Date.UTC(year+1,month,0)).getUTCDate()));
    return {previousEndDate:endDate,startDate,endDate:new Date(anniversary-86400000).toISOString().slice(0,10)};
  }
  function cooperationStatus(endDate,now){
    if(!validDay(endDate))return {key:'unknown',label:'待合作'};
    const remaining=Math.round((Date.parse(endDate+'T00:00:00Z')-Date.parse(day(now)+'T00:00:00Z'))/86400000);
    return remaining<0?{key:'expired',label:'系统已欠费'}:remaining<=30?{key:'expiring',label:'即将系统欠费'}:{key:'active',label:'合作中'};
  }
  function groupOffers(rows,selection){
    const byMethod=method=>rows.filter(row=>row.terms.method===method);
    const method=byMethod(selection.method).length?selection.method:byMethod('cash').length?'cash':'goods';
    const options=byMethod(method);
    const full=options.filter(row=>row.id==='renewal-package-4'||/全功能/.test(row.name));
    const independent=options.filter(row=>!full.includes(row));
    const split=method==='cash'&&!!(full.length&&independent.length);
    const partial=selection.age==='old'&&selection.partial&&split;
    return {method,split,partial,visible:selection.age==='new' ? (full.length ? full.slice(0,1) : method==='cash'&&options.length===1&&options[0].id==='cash'?options:[]) : split?(partial?independent:full):options};
  }
  function create(ui){
    let selection={};
    let identity='',generation=0,back=()=>{},direct=false;
    const now=()=>ui.now?.()||new Date().toISOString();
    const permitted=()=>ui.context()?.allowed&&ui.context().identity===identity;
    const mount=(title,body,onBack=home)=>{const token=++generation,frame=ui.mount(title,`<div class="mcr" data-mcr-page>${body}<p data-mcr-error role="alert"></p></div>`,()=>{if(permitted())return onBack();});return {frame,active:()=>permitted()&&generation===token&&(!frame.classList?.contains||frame.classList.contains('is-app-active'))};};
    const attempt=async(frame,active,task)=>{if(!active())return;try{await task();}catch(error){if(active())frame.querySelector('[data-mcr-error]').textContent=error.message||'合作资料读取失败，请刷新重试';}};
    const heading=record=>ui.headingMarkup(record);
    const recordMarkup=item=>`<button type="button" class="mcr-record" data-mcr-record="${text(item.record.id)}"><span>${heading(item.record)}<small>${text(timestamp(item.payment?.receivedAt||item.payment?.createdAt||item.record.createdAt))}</small><small>${text(item.record.terms.startDate)} 至 ${text(item.record.terms.endDate)}</small></span><span><b>${money(item.record.terms.amountCents)}</b><small>${text(item.cancelled?'已取消':item.signingLabel)}</small>${item.payment?`<small>${text(ui.paymentLabel(item.payment))}</small>`:''}</span></button>`;
    const home=()=>screen(direct),renewal=()=>screen(true);
    async function screen(handling){
      if(!permitted())return;const token=++generation,context=ui.context();let data,error='';
      try{data=await ui.load(context,()=>permitted()&&token===generation);}catch(failure){error=failure.message;}
      if(!permitted()||token!==generation)return;
      const state=cooperationStatus(data?.endDate,now()),rows=data?.offers||[],records=data?.records||[],paid=records.filter(item=>item.payment?.status==='confirmed'),working=records.find(item=>!item.cancelled&&(!item.payment||['unpaid','proof-submitted','failed'].includes(item.payment.status))),current=data?.current;
      const busy=records.find(item=>!item.cancelled&&(item.bothSigned&&item.payment?.status!=='confirmed'||item.payment&&['unpaid','proof-submitted'].includes(item.payment.status)));
      const workingCard=working?`<section class="mss-admin-card mcr-working">${heading(working.record)}<p>${text(working.signingLabel)}${working.payment?' · '+text(ui.paymentLabel(working.payment)):''}</p><button type="button" class="mss-admin-primary" data-mcr-continue>继续办理 / 查看详情</button></section>`:'';
      const {method,split,partial,visible}=groupOffers(rows,selection);
      const toggle=(key,value,label,selected,disabled=false)=>'<button type="button" data-mcr-filter="'+key+'" value="'+value+'" aria-pressed="'+selected+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
      const picker='<nav class="mcr-tabs">'+['cash','goods'].map(id=>toggle('method',id,id==='cash'?'年费续费方式':'货物续费方式',method===id,!rows.some(r=>r.terms.method===id))).join('')+'</nav>'+
        '<nav class="mcr-tabs">'+toggle('age','new','新店',selection.age==='new')+toggle('age','old','老店',selection.age==='old')+'</nav>'+
        (selection.age==='old'&&split?'<nav class="mcr-tabs">'+toggle('package','full','全功能套餐',!partial)+toggle('package','partial','独立功能套餐',partial)+'</nav>':'');
      const list='<section class="mss-admin-card"><header><div><strong>选择续费套餐</strong><small>'+(data?.example?'代理商示例方案':'由本店所属代理商提供')+'</small></div></header>'+picker+
        '<div class="mcr-options">'+visible.map(row=>{
          const goods=row.terms.method==='goods',title=goods?row.name:row.name.replace(/套餐$/,'')+'套餐';
          return '<article><div><b>'+text(title)+'</b><small>'+text(ui.sourceLabel(row.terms))+'</small><p>'+text(row.terms.description||'查看方案内容及合作条款')+'</p><strong>'+money(row.amountCents)+' / 年</strong></div><button type="button" data-mcr-offer="'+text(row.id)+'">续费</button>'+(goods?goodsMaterials(row.terms):'')+'</article>';
        }).join('')+(visible.length?'':'<p class="mss-admin-note">'+(selection.age==='new'?'尚未配置新店全功能套餐，请联系方案提供方。':'合作方暂未提供适用于本店的方案，请联系设置。')+'</p>')+'</div></section>';
      const summary=`<section class="mss-admin-card mcr-status"><div><small>${text(context.storeName)} · ${text(context.partyName)}</small><strong data-mcr-cooperation-status="${state.key}">${state.label}</strong>${data?.endDate?`<span>合作到期：${text(data.endDate)}</span>`:''}${current?'<button type="button" class="mss-admin-soft-button" data-mcr-current>查看已签署方案 / 合作详情</button>':'<small>原签署方案尚未留档，请联系合作方补充。</small>'}</div>${state.key==='expiring'?'<b>请及时选择续费方案</b>':''}</section>`;
      const renewalEntry=`<section class="mss-admin-card mcr-working">${working?heading(working.record):'<strong>续费办理</strong>'}<p class="mss-admin-note">${working?text(working.signingLabel):'选择年费合作或货物核销方案，办理下一期合作。'}</p><button type="button" class="mss-admin-primary" data-mcr-renewal-open>续费办理</button></section>`;
      const demos=context.mode==='demo'?'<section class="mss-admin-card mcr-demo-scenes"><strong>续费演示场景</strong><div><button type="button" data-mcr-age="new">新店 · 全功能</button><button type="button" data-mcr-age="old">老店 · 自选套餐</button></div><div><button type="button" data-mcr-demo="cash">年费合作演示</button><button type="button" data-mcr-demo="goods">货物核销演示</button></div></section>':'';
      const history=`<section class="mss-admin-card"><header><strong>付款记录</strong><small>${paid.length} 笔成功付款</small></header>${paid.map(recordMarkup).join('')||'<p class="mss-admin-note">付款成功后，记录会显示在这里。</p>'}</section>${records.some(item=>item.payment?.status!=='confirmed')?`<details class="mss-admin-card"><summary>办理中的订单与历史记录</summary>${records.filter(item=>item.payment?.status!=='confirmed').map(recordMarkup).join('')}</details>`:''}`;
      const {frame,active}=mount(handling?'合作续费':'续费合作',`${error?`<section class="mss-admin-card" role="alert">${text(error)}</section>`:''}${handling?workingCard+list:summary+renewalEntry}${!handling||direct?demos+history:''}${context.mode==='demo'?'<p class="mcr-demo">原型演示 · 不会真实付款或发送消息</p>':''}<button type="button" class="mss-admin-soft-button" data-mcr-refresh>刷新合作与付款记录</button>`,handling&&!direct?home:back);
      frame.querySelectorAll('.mcr-options article').forEach((article,i)=>{
        const row=visible[i];
        if(row?.terms.method==='goods')ui.bindPreviews?.(article,row.terms,renewal,active);
      });
      frame.querySelectorAll('[data-mcr-filter]').forEach(b=>b.onclick=()=>{
        if(!active()||b.disabled)return;
        const key=b.dataset.mcrFilter;
        if(key==='package')selection.partial=b.value==='partial';
        else {selection[key]=b.value;selection.partial=false;}
        return renewal();
      });
      frame.querySelector('[data-mcr-renewal-open]')?.addEventListener('click',()=>{if(active())return renewal();});
      frame.querySelectorAll('[data-mcr-age]').forEach(node=>node.onclick=()=>{
        if(!active()||context.mode!=='demo')return;
        selection={method,age:node.dataset.mcrAge,partial:node.dataset.mcrAge==='old'};
        return renewal();
      });
      frame.querySelectorAll('[data-mcr-demo]').forEach(node=>{const method=node.dataset.mcrDemo;node.addEventListener('click',()=>attempt(frame,active,()=>{if(node.dataset.mcrDemo===method&&['cash','goods'].includes(method)&&context.mode==='demo')return ui.demo(method,home);}));});
      frame.querySelectorAll('[data-mcr-offer]').forEach(node=>{const id=node.dataset.mcrOffer;node.addEventListener('click',()=>attempt(frame,active,()=>{if(node.dataset.mcrOffer!==id)return;if(busy)throw Error('本期已有待付款或待确认订单，请先继续办理原订单。');const selected=visible.find(row=>row.id===id);if(selected)detail(selected,data);}));});
      frame.querySelector('[data-mcr-continue]')?.addEventListener('click',()=>attempt(frame,active,()=>recordView(working.record,renewal)));
      frame.querySelector('[data-mcr-current]')?.addEventListener('click',()=>attempt(frame,active,()=>recordView(current,home,'overview',{endDate:data.endDate,open:renewal})));
      frame.querySelectorAll('[data-mcr-record]').forEach(node=>{const id=node.dataset.mcrRecord;node.addEventListener('click',()=>attempt(frame,active,()=>{if(node.dataset.mcrRecord===id){const item=records.find(item=>item.record.id===id);if(item)return recordView(item.record,home);}}));});
      frame.querySelector('[data-mcr-refresh]').addEventListener('click',()=>{if(active())return screen(handling);});
    }
    function detail(offer,snapshot){
      if(!permitted()||!offer)return;const context=ui.context(),period=nextPeriod(snapshot.endDate,now()),frozen={storeName:context.storeName,partyId:context.partyId,partyName:context.partyName,createdAt:offer.sourceAt,renewalOffer:{name:offer.name,sourceAt:offer.sourceAt},terms:{...offer.terms,...period}};
      const {frame,active}=mount('方案详情',`<nav class="mcr-steps">查看方案 → 同意合作 → 合同（选填） → 付款</nav><div class="cr">${ui.termsMarkup(frozen)}${ui.attachments(offer.terms)}</div><section class="mss-admin-card"><label>补充意见（选填）<textarea rows="3" maxlength="500" data-mcr-note placeholder="例如：希望将粉底液更换为同价位面霜"></textarea></label><button type="button" class="mss-admin-soft-button" data-mcr-request>提交补充意见，暂不同意</button><label class="mcr-consent"><input type="checkbox" data-mcr-agreed><span>我已阅读并认同上述合作内容</span></label><button type="button" class="mss-admin-primary" data-mcr-agree>同意，继续</button></section>`,renewal);
      ui.bindPreviews?.(frame,offer.terms,()=>detail(offer,snapshot),active);
      let busy=false;const accept=async decision=>{if(busy)return;if(decision==='agree'&&!frame.querySelector('[data-mcr-agreed]').checked)throw Error('请先阅读并勾选同意合作内容');const note=frame.querySelector('[data-mcr-note]').value.trim();if(decision==='request'&&!note)throw Error('请填写具体补充意见');busy=true;try{const record=await ui.accept(context,offer,snapshot,period,active,{decision,note});if(active()&&record){if(decision==='request')return recordView(record,renewal,'comments');contract(record);}}finally{busy=false;}};
      frame.querySelector('[data-mcr-agree]').addEventListener('click',()=>attempt(frame,active,()=>accept('agree')));frame.querySelector('[data-mcr-request]').addEventListener('click',()=>attempt(frame,active,()=>accept('request')));
    }
    function contract(record){
      if(!permitted())return;const {frame,active}=mount('合同补交（选填）',`<nav class="mcr-steps">已同意合作 → 合同（选填） → 付款</nav><section class="mss-admin-card">${heading(record)}<p>你已同意本次合作内容。可上传双方签署的合同留档，也可以跳过。</p><p class="mss-admin-note">收款方：${text(record.partyName)} · ${money(record.terms.amountCents)}</p><button type="button" class="mss-admin-soft-button" data-mcr-contract>上传合同</button><button type="button" class="mss-admin-primary" data-mcr-skip>跳过，前往付款</button></section>`,renewal);
      frame.querySelector('[data-mcr-skip]').addEventListener('click',()=>attempt(frame,active,()=>pay(record)));
      frame.querySelector('[data-mcr-contract]').addEventListener('click',()=>attempt(frame,active,()=>recordView(record,renewal,'contracts')));
    }
    function recordView(record,returnView=home,page='overview',action=null){if(!permitted())return;generation++;return ui.record(record,returnView,(record,back,active)=>ui.pay(ui.context(),record,back,active),page,action);}
    async function pay(record){if(!permitted())return;const context=ui.context(),token=generation;await ui.pay(context,record,renewal,()=>permitted()&&generation===token);}
    return {open(onBack,fromDetails=false){const context=ui.context();if(!context?.allowed){ui.toast('请使用本店负责人或管理员账号办理续费合作');return;}selection={age:'new',method:'cash',partial:false};identity=context.identity;back=onBack;direct=fromDetails;return home();},close(){generation++;identity='';}};
  }
  return {offers,groupOffers,nextPeriod,cooperationStatus,create};
});
