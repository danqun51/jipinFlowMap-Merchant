(() => {
  'use strict';
  function inventory(total, used = 0) {
    const out = Math.max(0, Number(used)||0);
    return `<div class="stock-live" data-out="${out}"><label>已出货（份）<input readonly value="${out}"></label>
      <label>剩余库存（份）<input readonly value="${total==null||total===''?'':Math.max(0,total-out)}"></label></div>`;
  }
  document.addEventListener('input', event => {
    const input=event.target;
    if (!input.matches('[data-product-field="stock"],[data-item-field="stock"],[data-gift-field="stock"],[data-draft="stock"],[data-bind="items.0.quota"]')) return;
    const threshold=document.querySelector('[data-product-field="warningThreshold"],[data-item-field="warningThreshold"],[data-gift-field="warningStock"],[data-draft="warningThreshold"],[data-bind="items.0.warningThreshold"]');
    const summary=document.querySelector('.stock-live');
    if (summary) summary.lastElementChild.lastElementChild.value=input.value?Math.max(0,input.value-summary.dataset.out):'';
    if (threshold && !threshold.dataset.manual) {
      threshold.value=input.value?Math.floor(Math.max(0,input.value)/2):'';
      threshold.dispatchEvent(new Event('input',{bubbles:true}));
    }
  },true);
  document.addEventListener('input',event=>{
    if(event.isTrusted && event.target.matches('input')) event.target.dataset.manual='1';
  });

  function details(draft) {
    const images=draft.detailImages||[];
    return `<section class="gift-details product-detail-panel"><b>礼品详情图</b> <span class="product-detail-count">${images.length} / 3</span>
      <div class="gift-shots">${images.map((src,i)=>`<div><img alt="详情图 ${i+1}" src="${/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(src)?src:''}"><button type="button" data-shot="${i}" aria-label="移除详情图 ${i+1}">×</button></div>`).join('')}
      ${images.length<3?'<label><span aria-hidden="true">＋</span><b>添加详情图</b><input hidden type="file" multiple accept="image/jpeg,image/png,image/webp" data-gift-details></label>':''}</div>
      ${images.length<3?'<button type="button" data-poster="details">AI 生成详情图 · 3 张</button>':''}
      <small role="status">最多 3 张，每张不超过 5 MB</small></section>`;
  }
  function bindDetails(getDraft) {
    document.addEventListener('click',event=>{
      const button=event.target.closest('[data-shot]');
      if(!button)return;
      const draft=getDraft();
      draft.detailImages.splice(Number(button.dataset.shot),1);
      button.closest('.gift-details').outerHTML=details(draft);
    });
    document.addEventListener('change',async event=>{
      const input=event.target;
      if (!input.matches('[data-gift-details]'))return;
      const draft=getDraft(), host=input.closest('.gift-details'), files=Array.from(input.files);
      input.value='';
      const note=message=>host.querySelector('[role=status]').textContent=message;
      if (files.length+(draft.detailImages?.length||0)>3) return note('详情图最多 3 张，请减少选择数量');
      if(files.some(f=>!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size>5242880)) return note('请选择 5 MB 以内的 JPG、PNG 或 WebP');
      try {
        input.disabled=true;
        const images=await Promise.all(files.map(file=>new Promise((resolve,reject)=>{
          const reader=new FileReader();
          reader.onload=()=>resolve(reader.result);
          reader.onerror=reject;
          reader.readAsDataURL(file);
        })));
        if (!host.isConnected||draft!==getDraft())return;
        draft.detailImages=[...(draft.detailImages||[]),...images].slice(0,3);
        host.outerHTML=details(draft);
      } catch { input.disabled=false; note('读取失败，请重试'); }
    },true);
  }
  const staffKey='merchant.staff.share';
  function staffEnabled(){
    try{return localStorage.getItem(staffKey)!=='off'}catch{return true}
  }
  function staffOption(){
    return `<div class="purchase-rule"><label>员工参与分享佣金<input type="checkbox" role="switch" data-staff-share ${staffEnabled()?'checked':''}></label><small>关闭后，员工分享链接不计佣金，会员推荐不受影响。</small></div>`;
  }
  document.addEventListener('click',event=>{
    if(staffEnabled())return;
    const toggle=event.target.closest('[data-action="toggle-staff-forward"],[data-action="toggle-preview-staff"],[aria-label^="店员是否参与转发佣金"]');
    if(!toggle || toggle.getAttribute('aria-checked')==='true')return;
    event.stopPropagation();
    event.preventDefault();
    let notice=toggle.parentElement.querySelector('[data-staff-notice]');
    if(!notice){
      notice=document.createElement('small');
      notice.dataset.staffNotice='';notice.setAttribute('role','status');
      notice.textContent='请先在店务管理开启员工参与分享佣金';
      toggle.before(notice);
    }
  },true);
  function validPercent(rate){
    return Number.isFinite(rate) && rate>=0.01 && rate<=100 && Number(rate.toFixed(2))===rate;
  }
  function readRule(kind){
    try{
      const raw=localStorage.getItem('merchant.purchase.'+kind);
      // 仅在未配置过的演示站预填比例，不覆盖显式关闭、旧金额或线上服务的配置。
      const host=window.location?.hostname;
      const preview=['localhost','127.0.0.1','danqun51.github.io'].includes(host);
      if(raw===null && preview && window.MerchantSessionMode!=='live' && ['lottery','presale','project'].includes(kind)){
        return {enabled:true,percent:5,sample:true};
      }
      return JSON.parse(raw)||{};
    }catch{return {}}
  }
  function rule(kind){
    const value=readRule(kind);
    // 旧版 amount 为固定元数，不能直接当作百分比使用。
    const legacy=Number.isFinite(value.amount) && value.amount>0 && value.percent===undefined;
    const percent=validPercent(value.percent)?value.percent:'';
    const enabled=value.enabled===true && (percent!=='' || legacy);
    const basis=kind==='project'?'活动期间，按首期实付金额计算佣金。':kind==='lottery'?'活动期间，按收银实付金额计算佣金。':'本佣金主要针对活动期间的收银购买行为，按收银实付金额计算。';
    return `<div class="purchase-rule" data-purchase="${kind}">
      <label>${kind==='project'?'参与活动项目首期款下单佣金':'活动推荐收银购买佣金'}<input type="checkbox" role="switch" ${enabled?'checked':''}></label>
      <div class="purchase-settings" ${enabled?'':'hidden'}>
        <small>佣金比例</small>
        <div class="purchase-percent"><input type="number" aria-label="佣金比例（%）" inputmode="decimal" min="0.01" max="100" step="0.01" placeholder="请输入佣金比例" value="${percent}"><span aria-hidden="true">%</span></div>
        <small>${basis}</small>
        <small role="status">${legacy?'原设置为固定金额，请重新填写比例后生效。':value.sample?'演示比例为 5%，修改后同类活动共用。':'同类活动共用此比例，填写后自动保存。'}</small>
      </div>
    </div>`;
  }
  document.addEventListener('input',event=>{
    const el=event.target, box=el.closest('[data-purchase]');
    if(el.matches('[data-staff-share]')){
      try{localStorage.setItem(staffKey,el.checked?'on':'off')}catch{el.checked=!el.checked}
    }
    if(!box)return;
    const enabled=box.querySelector('[type=checkbox]').checked;
    const field=box.querySelector('[type=number]');
    const valid=field.validity.valid && validPercent(field.valueAsNumber);
    const kind=box.dataset.purchase;
    const message=valid?'比例已保存，同类活动共用。':'请输入 0.01 至 100 之间的百分比，最多两位小数。';
    box.querySelector('.purchase-settings').hidden=!enabled;
    try{
      const previous=readRule(kind);
      const saved={enabled:enabled&&valid,percent:valid?field.valueAsNumber:null};
      if(Number.isFinite(previous.amount))saved.amount=previous.amount;
      localStorage.setItem('merchant.purchase.'+kind,JSON.stringify(saved));
      box.querySelector('[role=status]').textContent=message;
    }catch{box.querySelector('[role=status]').textContent='未能保存，请检查浏览器存储'}
  },true);
  function reminder(kind,paid,staff=false){
    const {enabled,percent}=readRule(kind);
    if(enabled!==true || !validPercent(percent) || !Number.isFinite(paid) || paid<=0 || (staff&&!staffEnabled()))return '';
    // 金额按分、比例按万分之一计算，最后四舍五入到分。
    const cents=Math.round(paid*100), units=Math.round(percent*100);
    const commission=Math.round(cents*units/10000);
    if(!Number.isSafeInteger(cents*units) || commission<1)return '';
    const basis=kind==='project'?'项目首期实付':'收银购买实付';
    return `提醒：此会员活动期间${basis}${cents/100}元，按 ${percent}% 计算，推荐人将获得${(commission/100).toFixed(2)}元佣金。`;
  }
  // 只给演示申请附上模拟定位快照。人工修改会员归属不会改变申请当时的地图判定。
  const demoLocations={
    'PROJECT-001':['河西区大沽南路','850 m','本地会员'],
    'PROJECT-002':['和平区南京路','5.4 km','周边会员'],
    'FG-01':['河西区友谊路','1.2 km','本地会员'],
    'FG-02':['和平区南京路','4.6 km','周边会员'],
    'BD-20260904-018':['河西区友谊路','860 m','本地会员'],
    'LT-20260904-026':['河西区大沽南路','670 m','本地会员'],
    'LU-20260905-001':['和平区南京路','4.6 km','周边会员'],
    'PS-20260909-031':['河西区友谊路','2.1 km','本地会员'],
    'SP-20260904-033':['南开区白堤路','8.5 km','周边会员'],
    'PT-20260905-014':['河西区大沽南路','320 m','本地会员'],
    'ST-20260906-015':['河西区友谊路','950 m','本地会员']
  };
  function auditLocation(record,area){
    const location=demoLocations[String(record.demoLocationKey||record.id).toUpperCase()];
    const [place,distance,region]=Array.isArray(location)?location:['未记录','未记录','未定位'];
    return `<div class="audit-position" aria-label="定位地点和距离">
      <span><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>定位 · ${place}</span><span>距店 ${distance}</span>
    </div><div class="audit-regions">${area}<span class="audit-map" data-map-area="${region}">地图 · ${region}</span></div>`;
  }
  window.ActivityTools={auditLocation,inventory,details,bindDetails,rule,staffOption,staffEnabled,reminder};
})();

(function extras(){
  // 首次输入替换预填数值；在同一输入框继续编辑时尊重光标位置。
  let first;
  const number='input[type="number"],input[inputmode="decimal"],input[inputmode="numeric"]';
  document.addEventListener('focusin',e=>{
    const el=e.target;
    if(!el.matches(number)||el.readOnly||el.disabled||!el.value)return;
    first=el;el.select();
  },true);
  document.addEventListener('focusout',()=>{first=null},true);
  document.addEventListener('beforeinput',e=>{
    if(e.target!==first)return;
    first=null;
    if(e.inputType.startsWith('insert')&&e.data&&/^[0-9.]+$/.test(e.data))e.target.value='';
  },true);
  document.addEventListener('click',event=>{
    const img=event.target.closest('.precise-forward-details img,.precise-forward-art img,.product-detail-tile img,.gift-shots img,.product-editor-media-group img,.preview-hub-plan img,.project-detail-gallery img');
    if(img&&img.currentSrc){
      event.preventDefault();event.stopImmediatePropagation();
      const d=document.createElement('dialog');d.className='store-lightbox';document.body.append(d);
      d.innerHTML='<button aria-label="关闭大图">×</button>';d.append(img.cloneNode());d.onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal();
    }
  },true);
  if(typeof location==='undefined')return;
  const path=location.pathname.split('/').pop();
  const menus={
    'birthday-gift-settings.html':'.activity-actions',
    'member-gift-settings.html':'.activity-quick-actions',
    'free-gift-project-activity.html':'.quick-actions',
    'presale-activity-settings.html':'.activity-quick',
    'special-price-management.html':'.activity-quick'
  };
  if(!menus[path])return;
  const query=new URLSearchParams(location.search).get('viewCampaign');
  function buttons(){
    for(const bar of document.querySelectorAll(menus[path])){
      const edit=bar.querySelector('button[data-id]'),card=bar.closest('article');
      if(!edit||!card||bar.querySelector('[data-show-code]'))continue;
      const preview=card.querySelector('[data-action="preview-activity"],[data-action="preview"]')||card;
      const trigger=document.createElement('button');trigger.type='button';trigger.dataset.showCode=edit.dataset.id;
      trigger.textContent='二维码';bar.append(trigger);
      if(!bar.querySelector('[data-action^="delete"]')){
        const del=document.createElement('button');del.type='button';del.textContent='删除';del.dataset.removeCampaign=edit.dataset.id;bar.append(del);
      }
      if(query===edit.dataset.id&&!window.openedCampaign){
        window.openedCampaign=true;setTimeout(()=>preview.click(),50);
      }
    }
  }
  window.addEventListener('load',()=>{
    buttons();new MutationObserver(buttons).observe(document.body,{childList:true,subtree:true});
  });
  document.addEventListener('click',e=>{
    const btn=e.target.closest('[data-show-code],[data-remove-campaign]');if(!btn)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(btn.dataset.removeCampaign){
      if(window.removeProjectCampaign)return window.removeProjectCampaign(btn.dataset.removeCampaign);
      return alert('请先关闭活动，并保留至少一条活动。');
    }
    const url=new URL(location.pathname,location.origin);
    url.searchParams.set('viewCampaign',btn.dataset.showCode);
    const qr=qrcodegen.QrCode.encodeText(url.href,qrcodegen.QrCode.Ecc.MEDIUM);
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    canvas.width=canvas.height=(qr.size+8)*6;
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#0f2534';
    for(let y=0;y<qr.size;y++)for(let x=0;x<qr.size;x++)if(qr.getModule(x,y))ctx.fillRect((x+4)*6,(y+4)*6,6,6);
    const d=document.createElement('dialog');d.className='store-code';
    d.innerHTML='<b>活动二维码</b><img alt="扫码预览活动"><small>自建活动需在保存活动的浏览器内体验</small><a download="活动二维码.png">保存二维码</a><button>关闭</button>';
    d.querySelector('img').src=d.querySelector('a').href=canvas.toDataURL();
    document.body.append(d);d.querySelector('button').onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal();
  },true);
})();
