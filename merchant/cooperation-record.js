(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MerchantCooperationRecord=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const copy=value=>JSON.parse(JSON.stringify(value));
  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  const text=(value,max=500,empty=false)=>typeof value==='string'&&value.length<=max&&(empty||value.trim().length>0)&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value);
  const time=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
  const stamp=value=>time(value)?new Date(value).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}):'待确认';
  const money=value=>'¥'+(value/100).toFixed(2);
  const actorValid=(actor,record)=>actor&&text(actor.accountId,200)&&text(actor.name,200)&&(actor.kind==='merchant'?actor.organizationId===record.storeId:actor.kind==='provider'&&actor.organizationId===record.partyId);
  const empty=record=>({schemaVersion:1,storeId:record.storeId,partyId:record.partyId,agreementId:record.id,mode:record.mode,revision:0,events:[]});
  const cancelled=state=>state?.events.some(event=>event.action==='cancel')||false;
  const signed=(record,state,payment)=>record.status==='confirmed'&&(state?.events.some(event=>event.action==='provider-confirm')||payment?.status==='confirmed');
  function valid(state,record,fileValid){
    if(!state||state.schemaVersion!==1||['storeId','partyId','mode'].some(key=>state[key]!==record[key])||state.agreementId!==record.id||!Number.isSafeInteger(state.revision)||state.revision<0||!Array.isArray(state.events)||state.events.length>300||state.revision!==state.events.length)return false;
    const ids=new Set();let cancelledAt=false,confirmed=false,last=0;
    for(const event of state.events){
      if(!event||!text(event.id,128)||ids.has(event.id)||!actorValid(event.actor,record)||!time(event.at)||Date.parse(event.at)<last||!['comment','cancel','provider-confirm','contract'].includes(event.action))return false;
      if(event.action==='comment'&&!text(event.note))return false;
      if(event.action==='cancel'&&(event.actor.kind!=='merchant'||cancelledAt||confirmed||!text(event.note,500,true)))return false;
      if(event.action==='provider-confirm'&&(event.actor.kind!=='provider'||cancelledAt||confirmed||record.status!=='confirmed'))return false;
      if(event.action==='contract'&&(cancelledAt||!text(event.title,128)||!text(event.note,500,true)||!Array.isArray(event.files)||event.files.length<1||event.files.length>3||new Set(event.files.map(file=>file?.id)).size!==event.files.length||event.files.some(file=>!fileValid(file,record.mode))))return false;
      if(event.action==='cancel')cancelledAt=true;if(event.action==='provider-confirm')confirmed=true;ids.add(event.id);last=Date.parse(event.at);
    }
    return true;
  }
  function update(before,next,record,fileValid){
    if(!valid(before,record,fileValid)||!valid(next,record,fileValid)||next.revision<before.revision||next.revision>before.revision+1||before.events.some((event,index)=>JSON.stringify(event)!==JSON.stringify(next.events[index])))throw Error('合作详情已更新，原备注和合同记录不能覆盖');
  }
  function action(state,record,payment,kind,value,actor,at,fileValid){
    if(!valid(state,record,fileValid)||!actorValid(actor,record)||!time(at))throw Error('合作详情或当前身份待核对');
    if(kind==='cancel'&&(cancelled(state)||signed(record,state,payment)||payment?.status==='confirmed'))throw Error('双方已确认或付款已完成的合作不能取消');
    if(kind==='contract'&&actor.kind==='merchant'&&value.title!==contractName(record))throw Error('合同名称由合作方提供，店家只能填写补充意见并补交文件');
    if(kind==='provider-confirm'&&cancelled(state))throw Error('此方案已取消，请核对店家重新选择的方案');
    const next=copy(state);next.events.push({id:value.id,action:kind,at,actor:copy(actor),...(kind==='comment'||kind==='cancel'?{note:value.note||''}:{}),...(kind==='contract'?{title:value.title,note:value.note||'',files:copy(value.files)}:{})});next.revision++;update(state,next,record,fileValid);return next;
  }
  function status(record,state,payment){
    if(cancelled(state))return '已取消';
    if(record.status!=='confirmed')return '补充意见待处理';
    if(signed(record,state,payment))return payment?.status==='confirmed'?'合作中':'双方已同意，待付款';
    return '店家已同意，待对方确认';
  }
  const methodLabel=record=>record.terms?.method==='cash'?'年费合作':'货物核销';
  function schemeLabel(record){
    if(record.terms?.method==='cash')return record.terms.title||'年度方案';
    const name=record.renewalOffer?.name||'';return name.replace(/^货物(?:核销|合作)\s*[·：:]\s*/,'')||record.terms.title||'合作方案';
  }
  const providerLabel=record=>record.partyId==='headquarters'?'总部':'代理商';
  const contractName=record=>record.terms.contractTitle||record.terms.title||methodLabel(record)+' · '+schemeLabel(record);
  const packageTitle=name=>String(name).replace(/[（(]货物核销[）)]$/,'').replace(/套餐$/,'');
  const headingMarkup=record=>`<span class="cr-plan-heading"><strong>合作方式：${esc(methodLabel(record))}</strong><span>${esc(schemeLabel(record))}</span>${record.terms.method==='goods'&&record.terms.title&&packageTitle(record.terms.title)!==packageTitle(schemeLabel(record))?`<small>${esc(record.terms.title)}</small>`:''}</span>`;
  const planFiles=terms=>[...(terms.screenshots||[]),...(terms.documents||[])].filter(file=>file.purpose!=='contract');
  const contentSource=terms=>terms.inputSource==='upload'||terms.inputSource!=='online'&&terms.inputSource!=='template'&&!terms.lineItems?.length&&!terms.categories?.length&&planFiles(terms).length?'upload':'online';
  const sourceLabel=terms=>contentSource(terms)==='upload'?'上传文档方案':'在线填写方案';
  const fileEntries=files=>files.map(file=>`<div class="cr-file"><button type="button" data-cr-preview="${esc(file.id)}"><b>${esc(file.label||file.name)}</b><small>${esc(file.name)}</small><span>${file.mime?.startsWith('image/')?'预览图片':'预览文档'} →</span></button>${file.remark?`<p>${esc(file.remark)}</p>`:''}</div>`).join('');
  function partiesMarkup(record,state=null,payment=null,confirmations=false){
    const providerEvent=state?.events?.find(event=>event.action==='provider-confirm'),providerAt=providerEvent?.at||(payment?.status==='confirmed'?payment.receivedAt:null),merchantAt=record.status==='confirmed'?record.confirmation?.at:null;
    const providerSigner=providerAt?(providerEvent?.actor.name||payment?.confirmedBy?.name||(payment?.confirmedBy?.accountId?'账号 '+payment.confirmedBy.accountId:'')):'',merchantSigner=merchantAt?record.confirmation?.name:'';
    const party=(kind,name,contact,phone,signer,at)=>`<article class="cr-party" data-cr-party="${kind}"><small>${kind==='provider'?'方案提供方 · '+providerLabel(record):'合作商户'}</small><strong>${kind==='provider'?'甲方':'乙方'}：${esc(name||'主体资料待补充')}</strong>${contact?`<span>联系人：${esc(contact)}</span>`:''}${phone?`<span>联系电话：${esc(phone)}</span>`:''}${confirmations?`<span>确认人：${esc(signer||'尚未确认')}</span><span>确认时间：${esc(at?stamp(at):'尚未确认')}</span>`:''}</article>`;
    return `<div class="cr-parties">${party('provider',record.partyName,record.issuedBy?.name,record.issuedBy?.phone,providerSigner,providerAt)}${party('merchant',record.storeName,record.merchant?.name,record.merchant?.phone,merchantSigner,merchantAt)}</div>`;
  }
  function termsMarkup(record,options={}){
    const terms=record.terms,offer=record.renewalOffer||{},source=offer.sourceAt||record.createdAt,uploaded=contentSource(terms)==='upload';
    const contents=uploaded?`<h3>方案文档</h3><p class="mss-admin-note">本方案由合作方上传，点击下方文档查看完整内容。</p>${fileEntries(planFiles(terms))||'<p role="alert">方案文档暂不可用，请联系合作方核对。</p>'}${terms.description?`<h3>文档说明</h3><p class="cr-description">${esc(terms.description)}</p>`:''}`:`${terms.lineItems?.length?`<h3>具体货物清单</h3><div class="cr-goods">${terms.lineItems.map(item=>`<div><span>${esc(item.content)}</span><b>${money(item.amountCents)}</b></div>`).join('')}</div><p class="cr-total">项目合计 <b>${money(terms.itemsTotalCents||terms.lineItems.reduce((sum,item)=>sum+item.amountCents,0))}</b></p>`:''}<h3>${providerLabel(record)}补充说明</h3><p class="cr-description">${esc(terms.description||'暂无补充说明')}</p>`;
    return `<section class="mss-admin-card cr-plan"><header>${headingMarkup(record)}<b>${money(terms.amountCents)}/年</b></header>${options.compact?'':partiesMarkup(record)}<dl class="cr-facts"><div><dt>合作开始时间</dt><dd>${esc(terms.startDate||'开通或续费后确定')}</dd></div><div><dt>合作到期时间</dt><dd>${esc(terms.endDate||'开通或续费后确定')}</dd></div><div><dt>方案提供时间</dt><dd>${esc(stamp(source))}</dd></div><div><dt>方案提供方</dt><dd>${esc(record.partyName)}</dd></div></dl><p class="cr-source" data-cr-source="${uploaded?'upload':'online'}">方案提供方式：${sourceLabel(terms)}</p>${options.compact?'<button type="button" class="mss-admin-soft-button" data-cr-plan>'+(uploaded?'查看方案文档 / 详情':'查看方案详情')+'</button>':contents+(terms.remark?`<h3>方案备注</h3><p class="cr-description">${esc(terms.remark)}</p>`:'')}</section>`;
  }
  function filesMarkup(files,title='方案资料与合同'){
    return files?.length?`<section class="mss-admin-card cr-files"><h3>${esc(title)}</h3>${fileEntries(files)}</section>`:'';
  }
  const attachmentsMarkup=terms=>filesMarkup([...(terms.screenshots||[]),...(terms.documents||[])].filter(file=>contentSource(terms)!=='upload'||file.purpose==='contract'),'合作方提供的资料');
  function overviewHeader(label,renewal){
    if(!renewal)return `<header><strong>合作详情</strong><b data-cr-status>${esc(label)}</b></header>`;
    const {key,endDate}=renewal;
    const expiry=key==='unknown'?'':endDate.replace(/^(\d{4})-0?(\d+)-0?(\d+)$/,'$1年$2月$3日到期');
    const action=key==='expired'?'立即续费':key==='unknown'?'续费办理':'提前续费';
    return `<header class="cr-renewal">
      <div><b data-cr-status="${esc(key)}">${esc(renewal.label)}</b>${expiry?`<time datetime="${esc(endDate)}">${esc(expiry)}</time>`:''}</div>
      <button type="button" data-cr-renew>${action}</button>
    </header>${label==='合作中'?'':`<p class="mss-admin-note">本期方案：${esc(label)}</p>`}`;
  }
  function create(ui){
    let generation=0;
    async function open(record,options={}){
      const context=ui.context(record),token=++generation;if(!context?.allowed)return ui.toast('请使用本店或所属单位账号查看');
      const identity=context.identity,still=()=>ui.context(record)?.allowed&&ui.context(record).identity===identity&&token===generation;
      let loaded;try{loaded=await ui.load(record,context,still);}catch(error){if(still())ui.toast(error.message);return;}if(!still()||!loaded)return;
      record=loaded.record;const state=loaded.state,payment=loaded.payment,isCancelled=cancelled(state),both=signed(record,state,payment),merchant=context.actor.kind==='merchant',canCancel=!context.readOnly&&merchant&&!isCancelled&&!both&&payment?.status!=='confirmed',contractEvents=state.events.filter(event=>event.action==='contract'),sourceFiles=[...(record.terms.screenshots||[]),...(record.terms.documents||[])],files=[...sourceFiles,...contractEvents.flatMap(event=>event.files.map(file=>({...file,label:event.title+' · '+file.name,remark:event.note})))],comments=[...(record.renewalOffer?.requestNote?[{actor:{kind:'merchant',name:record.renewalOffer.requestedBy?.name||record.confirmation?.name||record.merchant?.name||'店家'},at:record.createdAt,note:record.renewalOffer.requestNote}]:[]),...state.events.filter(event=>event.action==='comment')];
      const page=['plan','contracts','comments'].includes(options.page)?options.page:'overview',go=next=>open(record,{...options,page:next}),title={overview:'合作详情',plan:'方案详情',contracts:'合同资料与补交',comments:'补充意见'}[page];
      const renewal=merchant&&!isCancelled&&record.status==='confirmed'?options.renewal:null;
      let body='';
      if(page==='overview')body=`<section class="mss-admin-card">${overviewHeader(context.readOnly?'合作中':status(record,state,payment),renewal)}${partiesMarkup(record,state,payment,true)}<p class="cr-record-number">合作编号：${esc(record.id)}</p>${payment&&!context.readOnly?`<p>付款状态：${esc(ui.paymentLabel(payment))}</p>`:''}</section>${termsMarkup(record,{compact:true})}<section class="mss-admin-card cr-shortcuts"><button type="button" data-cr-contracts><b>合同资料${context.readOnly?'':'与补交'}</b><small>${sourceFiles.filter(file=>file.purpose==='contract').length+contractEvents.reduce((sum,event)=>sum+event.files.length,0)} 份已上传附件</small></button><button type="button" data-cr-comments><b>补充意见</b><small>${comments.length} 条意见 · ${context.readOnly?'查看意见':'查看与补充'}</small></button></section>
        ${!context.readOnly&&!isCancelled&&!merchant&&!both&&record.status==='confirmed'?'<section class="mss-admin-card"><label class="cr-consent"><input type="checkbox" data-cr-provider-read>我已阅读并同意本次合作方案</label><button type="button" class="mss-admin-primary" data-cr-confirm>同意合作方案</button></section>':''}
        ${!context.readOnly&&!isCancelled&&merchant&&record.status==='pending'?'<button type="button" class="mss-admin-primary" data-cr-merchant-confirm>我已阅读，同意此方案</button>':''}
        ${!context.readOnly&&!isCancelled&&merchant&&record.status==='confirmed'&&options.pay?`<button type="button" class="mss-admin-primary" data-cr-pay>${payment?.status==='confirmed'?'查看付款详情':payment?.status==='proof-submitted'?'查看付款进度':'前往付款'}</button>`:''}
        ${canCancel?'<button type="button" class="mss-admin-soft-button" data-cr-cancel>取消本次方案，重新选择</button>':''}`;
      if(page==='plan')body=(record.demoArchive&&context.readOnly&&ui.demoSource?`<nav class="cr-demo-source" aria-label="演示方案提供方式">${[['online','在线填写方案'],['upload','上传文档方案']].map(([id,label])=>`<button type="button" data-cr-demo-source="${id}" aria-pressed="${contentSource(record.terms)===id}">${label}</button>`).join('')}</nav>`:'')+termsMarkup(record)+attachmentsMarkup(record.terms);
      if(page==='comments')body=`<section class="mss-admin-card"><h3>补充意见</h3>${comments.map(event=>`<article class="cr-comment"><b>${esc(event.actor.name)} · ${event.actor.kind==='merchant'?'店家':providerLabel(record)}</b><small>${esc(stamp(event.at))}</small><p>${esc(event.note)}</p></article>`).join('')||'<p class="mss-admin-note">暂无补充意见</p>'}${!context.readOnly?`<p class="mss-admin-note">补充意见保留双方沟通；方案内容调整后，请合作方另发新版本供确认。</p><label>填写补充意见<textarea rows="3" maxlength="500" data-cr-note placeholder="例如：希望将粉底液更换为同价位面霜"></textarea></label><button type="button" class="mss-admin-soft-button" data-cr-comment>保存补充意见</button>`:''}</section>`;
      if(page==='contracts')body=`<section class="mss-admin-card"><h3>合同名称</h3><p data-cr-contract-name>${esc(contractName(record))}</p><p class="mss-admin-note">由${providerLabel(record)}提供${record.terms.contractTitle?'':'，未单独命名时沿用方案名称'}。</p></section>${filesMarkup(sourceFiles.filter(file=>file.purpose==='contract'),'合作方提供的合同')}${contractEvents.map(event=>`<section class="mss-admin-card"><header><strong>${esc(event.title)}</strong><small>${esc(stamp(event.at))}</small></header><p class="cr-description">补充意见：${esc(event.note||'未填写')}</p><p class="mss-admin-note">上传人：${esc(event.actor.name)}</p></section>${filesMarkup(event.files.map(file=>({...file,label:event.title+' · '+file.name,remark:event.note})),'合同附件')}`).join('')||''}${!isCancelled&&!context.readOnly?`<section class="mss-admin-card"><h3>合同上传与补交（选填）</h3><p class="mss-admin-note">付款前后均可补交，按本次方案单独留档。</p>${merchant?'':`<label>合同名称<input maxlength="128" data-cr-file-title value="${esc(contractName(record))}"></label>`}<label>补充意见<textarea rows="2" maxlength="500" data-cr-file-note placeholder="填写本次补交说明或补充意见"></textarea></label><label class="mss-admin-soft-button">选择图片或文档<input type="file" multiple accept="image/png,image/jpeg,image/webp,.pdf,.docx,.txt" data-cr-upload></label><p data-cr-selected></p><button type="button" class="mss-admin-primary" data-cr-save-files disabled>保存合同</button></section>`:''}`;
      const frame=ui.mount(record,`<div class="cr" data-cr-record="${esc(record.id)}" data-cr-page="${page}">${body}<p data-cr-error role="alert"></p></div>`,page==='overview'?options.back:()=>go('overview'),context,title),active=()=>still()&&(!frame.classList?.contains||frame.classList.contains('is-app-active'));let busy=false,selected=[];
      const attempt=async task=>{if(!active()||busy)return;busy=true;try{await task();}catch(error){if(active())frame.querySelector('[data-cr-error]').textContent=error.message;}finally{busy=false;}};
      const save=async(kind,value)=>{await ui.save(record,context,state,payment,kind,value,active);if(active())return open(record,{...options,page});};
      for(const [selector,next]of [['[data-cr-plan]','plan'],['[data-cr-contracts]','contracts'],['[data-cr-comments]','comments']])frame.querySelector(selector)?.addEventListener('click',()=>{if(active())return go(next);});
      frame.querySelectorAll('[data-cr-demo-source]').forEach(node=>{const source=node.dataset.crDemoSource;node.addEventListener('click',()=>attempt(async()=>{if(node.dataset.crDemoSource!==source||!record.demoArchive||!context.readOnly||record.mode!=='demo'||!['online','upload'].includes(source))return;const next=await ui.demoSource(record,source);if(active()&&next)return open(next,{...options,page:'plan'});}));});
      frame.querySelector('[data-cr-comment]')?.addEventListener('click',()=>attempt(()=>save('comment',{note:frame.querySelector('[data-cr-note]').value.trim()})));
      frame.querySelector('[data-cr-confirm]')?.addEventListener('click',()=>attempt(()=>{if(!frame.querySelector('[data-cr-provider-read]').checked)throw Error('请先阅读并勾选同意合作方案');return save('provider-confirm',{});}));
      frame.querySelector('[data-cr-merchant-confirm]')?.addEventListener('click',()=>attempt(async()=>{const next=await ui.confirmMerchant(record,context,active);if(active()&&next)open(next,{...options,page});}));
      frame.querySelector('[data-cr-cancel]')?.addEventListener('click',()=>attempt(async()=>{await ui.save(record,context,state,payment,'cancel',{note:'店家取消本次选择，重新考虑合作方案'},active);if(active())options.back();}));
      if(renewal)frame.querySelector('[data-cr-renew]')?.addEventListener('click',()=>attempt(renewal.open));
      frame.querySelector('[data-cr-pay]')?.addEventListener('click',()=>attempt(()=>options.pay(record,()=>open(record,{...options,page}),active)));
      frame.querySelector('[data-cr-upload]')?.addEventListener('change',()=>attempt(async()=>{const input=frame.querySelector('[data-cr-upload]');selected=await ui.files(record,context,[...(input.files||[])],active);if(active()){frame.querySelector('[data-cr-selected]').textContent=selected.map(file=>file.name).join('、');frame.querySelector('[data-cr-save-files]').disabled=!selected.length;}}));
      frame.querySelector('[data-cr-save-files]')?.addEventListener('click',()=>attempt(()=>save('contract',{title:merchant?contractName(record):frame.querySelector('[data-cr-file-title]').value.trim(),note:frame.querySelector('[data-cr-file-note]').value.trim(),files:selected})));
      frame.querySelectorAll('[data-cr-preview]').forEach(node=>{const id=node.dataset.crPreview;node.addEventListener('click',()=>attempt(()=>{if(node.dataset.crPreview===id)return ui.preview(files.find(file=>file.id===id),()=>open(record,{...options,page}),active);}));});
      return frame;
    }
    return {open,close(){generation++;}};
  }
  return {empty,valid,update,action,cancelled,signed,status,methodLabel,schemeLabel,headingMarkup,contractName,contentSource,sourceLabel,partiesMarkup,termsMarkup,filesMarkup,attachmentsMarkup,create};
});
