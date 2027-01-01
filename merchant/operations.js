(() => {
  const T=window.TeamScore;
  const roles={admin:['管理员','苏棠','su','经营数据、店务和活动管理'],manager:['店长','贺宁','he','店员、审核和门店经营'],clerk:['店员','叶青','ye','会员服务与活动核销'],desk:['内勤','林小满','desk','坐席、审核和跟进']};
  const params=new URLSearchParams(location.search);
  const mode=params.get('demoRole')||(params.get('expiredDemo')==='1'?'expired':'');
  const expired=mode==='expired'&&!window.MerchantSessionRole&&window.MerchantSessionMode!=='live';
  const role=()=>Object.hasOwn(roles,mode)?{title:roles[mode][0],name:roles[mode][1],id:roles[mode][2]}:null;
  const esc=x=>String(x??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  let app;
  function dialog(title,body,back){
    const d=document.createElement('dialog');
    d.className='ops-window';
    d.innerHTML='<header>'+(back?'<button data-back aria-label="返回">‹</button>':'')+'<b>'+esc(title)+'</b><button data-close aria-label="关闭">×</button></header><main>'+body+'</main>';
    document.body.append(d);d.showModal();d.onclose=()=>d.remove();
    d.onclick=e=>{
      if(e.target===d||e.target.closest('[data-close]'))d.close();
      if(e.target.closest('[data-back]')){d.close();back()}
      const copy=e.target.closest('[data-copy-num]');
      if(copy){
        const value=copy.dataset.copyNum;
        const manual=()=>{const range=document.createRange();range.selectNodeContents(copy.previousElementSibling);const selection=getSelection();selection.removeAllRanges();selection.addRange(range);copy.textContent='长按复制'};
        if(navigator.clipboard?.writeText)navigator.clipboard.writeText(value).then(()=>copy.textContent='已复制',manual);else manual();
      }
    };
    return d;
  }
  function switchRole(value){
    const url=new URL(location.href);
    url.searchParams.set('screen','home-main');
    url.searchParams.delete('role');
    url.searchParams.delete('expiredDemo');
    if(value)url.searchParams.set('demoRole',value);
    else url.searchParams.delete('demoRole');
    location.assign(url);
  }
  function rolePicker(){
    const items=Object.entries(roles).map(([id,[title,name,person,desc]])=>
      '<button class="ops-row" data-role="'+id+'"><span><b>'+title+' · '+name+'</b><small>'+desc+'</small></span>'+T.badge(person)+' ›</button>'
    ).join('');
    const d=dialog('员工角色演示','<p>点击角色进入对应工作台，可在左上角切回店主。</p>'+items+
      '<button class="ops-row" data-role="expired"><span><b>未续费商户</b><small>以店主身份进入完整首页</small></span>›</button>'+
      '<button class="ops-primary" data-role="">返回店主视角</button>');
    d.querySelectorAll('[data-role]').forEach(b=>b.onclick=()=>switchRole(b.dataset.role));
  }
  const activities={lottery:'限时抽奖',presale:'预售',special:'特价',project:'项目',birthday:'生日礼品','free-gift':'每月礼品'};
  const orders={
    lottery:['冬日会员幸运抽奖','赵先生',288,'SK-20260904-026'],
    presale:['冬季修护套装预售','王女士',180,'SK-20260909-031'],
    project:['到店护理体验活动','张女士',1200,'PO-首期-001'],
    special:['河西店护理特价','周女士',99,'SK-20260904-033']
  };
  function detail(kind,row){
    const has=Number(row[2])>0;
    return '<div class="ops-order"><b>'+esc(row[1])+'</b><small>'+esc(row[0])+'</small><p>活动收银订单　'+(has?'已参与':'未参与')+'</p>'+(has?'<p>订单号　'+esc(row[3])+'</p><p>'+(kind==='project'?'首期实付':'收银实付')+'　¥'+Number(row[2]).toFixed(2)+'</p><small>'+esc(window.ActivityTools.reminder(kind,row[2])||'本单未计推荐佣金')+'</small>':'')+'</div>';
  }
  function openHistory(type,frame){
    window.AuditHistory.open(type,frame,{...app,dialog,esc});
  }
  function inventory(kind){
    const keys={presale:'merchant.presale.activities.v1',lottery:'lottery-management-campaigns-v2-preview-sign',special:'special-price-activities',project:'free-gift-audit-prototype-v1'};
    const examples={presale:['面部护理套装','依然亮丽脸膜'],project:['项目赠品护理套装'],special:['自然堂洗面奶','修护精华'],lottery:['面部护理礼盒','眼周护理套装']};
    const rows=[];
    function gather(o,parent={}){
      if(!o||typeof o!=='object'||rows.length>=80)return;
      if(!Array.isArray(o)&&o.stock!=null&&o.name&&!['project','service','tech','technical'].includes(o.kind)&&o.type!=='project'&&o.presaleType!=='project'){
        const total=Number(o.stock),used=Number(o.redeemed??o.soldCount??o.joined??parent.soldCount??0);
        if(Number.isFinite(total)&&Number.isFinite(used))rows.push({name:o.name,total,used,alert:Number(o.warningThreshold??o.threshold??o.warningStock??Math.floor(total/2))});
      }
      for(const [k,v] of Object.entries(o))if(v&&typeof v==='object'&&!['history','records','logs'].includes(k))gather(v,Array.isArray(o)?parent:o);
    }
    try{
      const saved=JSON.parse(localStorage.getItem(keys[kind]));
      if(kind==='lottery')gather(saved?.find(o=>o.enabled)?.config?.galleryProducts);
      else gather(saved);
    }catch{}
    const cached=rows.length>0;
    if(!cached)examples[kind]?.forEach((name,i)=>rows.push({name,total:300,used:i?232:2,alert:150}));
    const sheet=dialog(activities[kind]+' · 库存管理','<p>'+(cached?'本机已保存的活动库存':'库存示例')+' · 黄色表示已达到预警线</p>'+rows.map(row=>{
      const rest=Math.max(0,row.total-row.used);
      return '<div class="ops-order"><b>'+esc(row.name)+'</b><p>总库存 '+row.total+'　已出货 '+row.used+'</p><small>预警库存 '+row.alert+'　剩余 <b class="'+(rest<=row.alert?'ops-low':'')+'">'+rest+'</b></small></div>';
    }).join(''));
        const control=document.createElement('button');control.className='ops-primary';control.textContent='进入活动设置管理库存';
    control.onclick=()=>{
      sheet.close();
      if(kind==='lottery')app.openLotteryManagement('runtime-audit-lottery');
      else app.openSetting(({special:'特价管理设置',presale:'预售活动设置',project:'项目活动设置'})[kind],true,app.current());
    };
    sheet.querySelector('main').append(control);
  }

  function logChange(record,label,before,after,kind='member'){
    const mask=x=>String(x||'未设置').replace(/(1\d{2})\d{4}(\d{4})/g,'$1****$2');
    if(!after||String(before)===String(after))return;
    const profile=record.memberProfile||record.customer||record;
    const item={name:(profile.name||profile.member||profile.actor||'会员')+' · '+label,phone:mask(record.applicationId||record.id||profile.phone),type:kind,from:mask(before),to:mask(after),operator:role()?.name||'店主',time:new Date().toLocaleString('zh-CN')};
    try{
      const k='jp.audit.edits.v1',list=JSON.parse(localStorage.getItem(k)||'[]');
      localStorage.setItem(k,JSON.stringify([item,...list].slice(0,500)));
    }catch{app?.showToast('更改记录未能保存')}
  }
  function logProfile(record,previous,after){
    for(const [key,label] of Object.entries({phone:'手机号',memberStore:'会员分店',level:'会员等级',locality:'会员归属',phoneStatus:'号码状态',name:'会员姓名',actor:'会员姓名',store:'会员分店'})){
      logChange(record,label,previous[key]?.name||previous[key],after[key]?.name||after[key]);
    }
  }
  function gender(name){
    return `<span class="jp-gender">性别 · ${/女士|小姐/.test(name)?'女':/先生/.test(name)?'男':'未登记'}</span>`;
  }
  function contacts(frame){
    for(const who of frame.querySelectorAll('.mss-freegift-member-name,.ah-person>div')){
      if(who.closest('.mss-activity-store-subject')||who.querySelector('.jp-gender'))continue;
      const info=who.matches('.ah-person>div')?who:who.parentElement;
      const small=info.querySelector('small');
      const number=small?.textContent.match(/1\d{2}[\d*]{4}\d{4}/)?.[0];
      if(!number)continue;
      const name=who.querySelector('b')?.textContent||'';
      const anchor=who===info?small:who;
      anchor.insertAdjacentHTML(who===info?'beforebegin':'beforeend',gender(name));
      const copy=small.querySelector('[data-phone-list]:not([data-phone-list*="|"])');
      if(!copy)small.insertAdjacentHTML('beforeend',`<button class="ops-phone" type="button" data-phone-list="${number}">复制</button>`);
      small.classList.add('jp-contact');
      const dial=info.parentNode.querySelector('.mss-freegift-contact,.po-contact,[data-contact]');
      if(dial){dial.classList.add('jp-dial');small.append(dial)}
      else small.insertAdjacentHTML('beforeend',`<button type="button" class="jp-dial" data-demo-dial="${number}">拨打</button>`);
    }
  }
  function redActions(record,trigger,frame,queries,refresh,records){
    const actions=['修改会员资料','会员状态转换','更改服务人员','服务人员更改记录','历史领取记录','其他推送记录'];
    const box=dialog(record.name+' · 已领取',`<p>${esc(record.phone)}　${esc(record.id)}</p>`+actions.map((v,i)=>`<button class="ops-row" data-red-step="${i}"><b>${v}</b>›</button>`).join(''));
    box.classList.add('jp-bottom');
    box.addEventListener('click',e=>{
      const a=e.target.closest('[data-red-step]');if(!a)return;box.close();
      const k=+a.dataset.redStep;
      record.memberStore??={name:'中心店'};
      if(k===0)return queries.openMemberProfileEditor(record,trigger,frame,'红包领取',refresh);
      if(k===1)return queries.openMemberStatusEditor(record,trigger,frame,'红包领取',refresh);
      if(k===2)return queries.openServicePersonEditor(record,trigger,refresh);
      if(k===3)return queries.openServicePersonHistory(record,trigger);
      if(k===4)return dialog('历史领取记录',records.filter(x=>x.phone===record.phone).map(x=>`<div class="ops-row"><span>${esc(x.id)}<small>${esc(x.claimedAt)}</small></span><b>¥${x.amount.toFixed(2)}</b></div>`).join('')).classList.add('jp-bottom');
      queries.openOtherPush(record,trigger,frame,'红包领取');
    });
  }
  function phones(el){
    const number=el.dataset.phoneList;
    dialog('会员手机号',number.split('|').map(n=>'<div class="ops-row"><b>'+esc(n)+'</b><button data-copy-num="'+esc(n)+'">复制</button></div>').join('')+'<p>仅复制当前可见号码，隐藏部分保持脱敏。</p>');
  }
  function redProfile(r){
    const i=Number(r.id.slice(-1))-1;
    const local=['本地会员','正常会员','周边会员','外出会员'][i];
    return '<div class="ops-rp">'+ActivityTools.auditLocation({id:['FG-01','FG-02','LT-20260904-026','SP-20260904-033'][i]},'<span class="ops-local">'+local+'</span>')+(i%2?'':'<span class="ops-low">轻度僵尸粉</span><span class="ops-low">未完善资料</span>')+'</div>';
  }
  function visit(frame){
    if(!app)return;
    const kind=frame.dataset.flowKind;
    if(kind==='store-drawer'){
      const profile=frame.querySelector('.mss-cao-profile');
      if(profile&&role()&&!profile.querySelector('.team-badge'))profile.querySelector('div').insertAdjacentHTML('beforeend',T.badge(role().id));
    }
    if(kind==='store-drawer'&&expired)frame.querySelector('[data-merchant-cooperation-status]').textContent='未续费';
    if(kind.startsWith('runtime-audit-')||kind==='runtime-project-orders'){
      const decorate=()=>{
        for(const card of frame.querySelectorAll('.mss-freegift-card,.po-card,.mss-lottery-card')){
          const region=card.querySelector('.audit-regions [data-edit-area]');
          if(region?.textContent.trim()==='外地会员')region.textContent='正常会员';
          const tags=card.querySelector('.mss-freegift-member-tags,.po-member-tags');
          if(!tags)continue;
          const source=tags.querySelector(':scope > .is-type');
          if(source&&!card.querySelector('.mss-freegift-card-head,.po-card-top')){
            source.classList.add('ops-type');source.textContent=source.textContent.replace('手机号会员','微信会员');
            card.prepend(source);
          }
          const phone=card.querySelector('.mss-freegift-member:not(.mss-activity-store-subject) .mss-freegift-member-name,.po-customer .mss-freegift-member-name,.mss-lottery-member .mss-freegift-member-name')?.parentElement.querySelector('small');
          if(!phone||phone.querySelector('[data-phone-list]'))continue;
          const number=phone.textContent.match(/1[0-9]{2}[0-9*]{4}[0-9]{4}/)?.[0];
          if(!number)continue;
          const multi=['fg-01','LT-20260904-026','PS-20260909-031','BD-20260904-018','ST-20260906-015','SP-20260904-033','PO-20261231-001'].includes(card.dataset.recordId||card.dataset.activityRecordId||card.dataset.poCard)||kind.includes('积分');
          phone.insertAdjacentHTML('beforeend',' <button type="button" class="ops-phone" data-phone-list="'+number+(multi?'|139****3056|158****0521':'')+'">'+(multi?'多号 3':'复制')+'</button>');
        }
        contacts(frame);
      };
      decorate();
      if(!frame.decorate){frame.decorate=new MutationObserver(decorate);frame.decorate.observe(frame,{childList:true,subtree:true})}
    }
    if(kind==='runtime-audit-兑换积分审核'){
      const body=frame.querySelector('.mss-lottery-body');
      if(body&&!body.querySelector('[data-ops-history]')){
        const panel=document.createElement('div');
        panel.className='ah-launch';
        panel.innerHTML='<b>积分活动</b><button type="button" data-stock>'+app.icon('package-search')+'库存查询</button><button type="button" data-ops-history>'+app.icon('history')+'历史记录</button>';
        panel.querySelector('[data-ops-history]').onclick=()=>openHistory('points',frame);
        panel.querySelector('[data-stock]').onclick=async()=>{
          if(!window.MemberPointsData){
            const script=document.createElement('script');
            script.src='../member/member-points-data.js';
            try{await new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=reject;document.head.append(script)})}
            catch{app.showToast('暂时无法加载兑换库存');return}
          }
          if(!frame.classList.contains('is-app-active'))return;
          const points=window.MemberPointsData,book=points.read(localStorage);
          dialog('积分礼品库存','<p>当前演示礼品目录</p>'+points.GIFTS.filter(g=>!['service','tech'].includes(g.kind)).map(g=>'<div class="ops-row"><b>'+esc(g.name)+'</b><span>'+esc(points.giftStatus(book,g,true).stock)+' 件</span></div>').join(''));
        };
        body.prepend(panel);
      }
      return;
    }
    if(!/audit|project-order/.test(kind)||kind.includes('inventory')||kind.includes('history'))return;
    const type=Object.keys(activities).find(k=>kind.includes(k));
    if(!type&&!kind.includes('photo'))return;
    const summary=frame.querySelector('.mss-freegift-summary');
    if(type&&summary&&!summary.querySelector('[data-ops-inventory]')){
      const row=document.createElement('div');row.className='ops-tools';
      const hasHistory=type==='free-gift'||Boolean(orders[type]);
      row.innerHTML='<button data-ops-inventory>库存管理</button>'+(hasHistory?'<button data-ops-history>历史记录</button>':'');
      const em=summary.querySelector('em');
      if(em&&hasHistory)em.style.display='none';
      if(type==='free-gift'||type==='birthday'){
        const trigger=summary.querySelector('.mss-freegift-stock-trigger');
        if(trigger){
          trigger.querySelector('span').textContent='库存管理';
          row.querySelector('[data-ops-inventory]').hidden=true;
        }
      }
      summary.append(row);
      if(type==='project')row.querySelector('[data-ops-inventory]').hidden=true;
      row.querySelector('[data-ops-inventory]').onclick=()=>inventory(type);
      if(row.childElementCount===1&&row.firstElementChild.hidden)row.style.display='none';
      if(hasHistory)row.querySelector('[data-ops-history]').onclick=()=>openHistory(type,frame);
    }
    function enhance(){
      const scores=T.read();
      for(const el of frame.querySelectorAll('[data-service-person],[data-reviewer],.mss-freegift-audit-meta dd,.mss-activity-decision dd,.po-member-store b,.po-order-meta dd')){
        if(el.querySelector('.team-badge')||el.closest('button')||el.childElementCount)continue;
        const person=T.people.find(p=>p.name===el.textContent.trim());
        if(person)el.insertAdjacentHTML('beforeend',T.badge(person.id,person.role,scores));
      }
      for(const card of frame.querySelectorAll('.mss-freegift-card,.po-card')){
        const tags=card.querySelector('.mss-freegift-member-tags,.po-member-tags');
        const head=card.querySelector('.mss-freegift-card-head,.po-card-top');
        if(!tags||!head)continue;
        const source=tags.querySelector(':scope > .is-type');
        if(source){
          let slot=head.querySelector('.ops-type');
          if(!slot){slot=document.createElement('span');slot.className='ops-type';head.prepend(slot)}
          slot.textContent=source.textContent.replace('手机号会员','微信会员');source.remove();
          const more=head.querySelector('.mss-freegift-more,[data-po-more]');
          if(more)slot.after(more);
          head.classList.add('ops-head');
        }
        if(orders[type]&&!card.querySelector('.ops-order-btn')){
          const btn=document.createElement('button');btn.type='button';btn.className='ops-order-btn';btn.textContent='活动详情　›';
          const row=orders[type].slice();
          const name=card.querySelector('.mss-freegift-member-name b')?.textContent;
          const id=card.dataset.recordId||card.dataset.activityRecordId||card.dataset.poCard||'';
          if(name)row[1]=name;
          if(!['LT-20260904-026','PS-20260909-031'].includes(id)&&!/PO-\d+-001$/.test(id))row[2]=0;
          if(type==='project')row[3]=id;
          btn.onclick=()=>dialog('活动详情',detail(type,row));tags.after(btn);
        }
      }
    }
    enhance();
    if(!frame.opsObserver){
      frame.opsObserver=new MutationObserver(()=>{if(frame.classList.contains('is-app-active'))enhance()});
      frame.opsObserver.observe(frame,{childList:true,subtree:true});
    }
  }
  function init(ctx){
    app=ctx;
    const drawer=ctx.byKind('store-drawer'),home=ctx.byKind('home-main');
    if(!drawer||!home)return;
    const nav=drawer.querySelector('.mss-drawer-menu');
    if(!window.MerchantSessionRole && window.MerchantSessionMode!=='live'&&mode==='desk'){
      const first=home.querySelector('.mss-icon-grid');
      first.setAttribute('aria-label','内勤工作台');
    }
    if(!window.MerchantSessionRole&&window.MerchantSessionMode!=='live'){
      nav.insertAdjacentHTML('afterbegin','<button type="button" data-ops="roles"><span class="c-blue">'+ctx.icon('users')+'</span><b>员工角色演示</b>'+ctx.icon('chevron-right')+'</button>');
      nav.querySelector('[data-ops=roles]').onclick=rolePicker;
    }
    const current=window.MerchantSessionRole||window.MerchantSessionMode==='live'?null:role();
    if(current||expired){
        const banner=document.createElement('button');
        banner.className='ops-demo';
        banner.textContent=(expired?'未续费商户':current.title)+' ›';banner.setAttribute('aria-label','切换角色');
        banner.onclick=rolePicker;
        home.querySelector('.mss-shop-avatar').after(banner);
    }
    if(current){
        if(mode==='manager'||mode==='admin'){
          drawer.querySelector('.mss-cao-profile div').insertAdjacentHTML('beforeend',T.badge(current.id));
        }
        drawer.querySelector('.mss-cao-profile strong').textContent=current.name+' · '+current.title;
        if(mode==='desk'||mode==='clerk'){
          const avatar=home.querySelector('.mss-shop-avatar');avatar.hidden=false;avatar.removeAttribute('data-role-guard');
          for(const b of nav.querySelectorAll('button'))if(!b.dataset.ops&&!/活动审核|消息触达/.test(b.innerText||b.textContent))b.hidden=true;
          drawer.querySelector('.mss-cao-wallet').hidden=true;
          if(mode==='desk')home.querySelector('.mss-icon-grid').prepend(...['坐席审核','项目订单审核'].map(name=>{const b=document.createElement('button');b.innerHTML='<span class="c-blue">'+ctx.icon('clipboard-check')+'</span><b>'+name+'</b>';b.onclick=()=>ctx.openAudit(name);return b}));
        }
        if(mode==='manager')home.classList.add('mss-work-manager');
        if(mode==='manager')home.querySelectorAll('.mss-metrics div').forEach(x=>{if(/支出|收入/.test(x.textContent))x.hidden=true});
    }
    document.addEventListener('click',e=>{
      const dial=e.target.closest('[data-demo-dial]');
      if(dial){e.stopImmediatePropagation();e.preventDefault();app.showToast('演示拨打 '+dial.dataset.demoDial);return}
      const b=e.target.closest('[data-phone-list]');if(!b)return;
      e.stopImmediatePropagation();e.preventDefault();
      if(b.dataset.phoneList.includes('|'))phones(b);
      else if(navigator.clipboard?.writeText)navigator.clipboard.writeText(b.dataset.phoneList).then(()=>app.showToast('手机号已复制'),()=>phones(b));else phones(b);
    },true);
    ctx.refreshIcons();
  }
  function credit(ref,action='audit'){
    const id=role()?.id||'cao';
    if(!T.record(id,action,action+':'+ref,'业务记录 '+ref))return;
    if(action==='audit'){
      const item=window.FreeGiftQueries?.records.find(x=>x.id===ref);
      if(item?.lastCall?.channel==='人工坐席'){
        const sent=item.lastCall.smsSent===true;
        if(sent||item.lastCall.smsSent===false)T.record(id,sent?'sms':'missSms','sms:'+ref,'审核后核对短信维护');
      }
    }
  }
  window.StoreOps={init,visit,logChange,logProfile,redActions,contacts,gender,role,credit,redProfile,expired};
})();