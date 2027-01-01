/* 活动审核的只读历史。汇总和示例明细分开，避免把抽样列表计作全部参与人数。 */
(function () {
  'use strict';
  const audits = {
    'free-gift':['每月礼品审核','免费领取','gift'],
    points:['积分审核','商品兑换','coins'],
    lottery:['抽奖礼品审核','限时抽奖','party-popper'],
    presale:['预售审核','预售活动','calendar-days'],
    special:['特价审核','限时特价','badge-percent'],
    project:['项目订单审核','项目活动','clipboard-check']
  };
  const pad=n=>String(n).padStart(2,'0');
  const fmt=n=>Number(n).toLocaleString('zh-CN');
  const monthOf=(y,m)=>y+'-'+pad(m);
  function period(month) {
    const [y,m]=month.split('-').map(Number);
    return month+'-01 至 '+month+'-'+new Date(y,m,0).getDate();
  }
  function created(month) {
    const [y,m]=month.split('-').map(Number);
    return monthOf(m===1?y-1:y,m===1?12:m-1)+'-25 09:30';
  }
  function gifts() {
    const {records,claimHistory}=window.FreeGiftQueries;
    const profiles=new Map(records.map(r=>[r.memberId,r]));
    const groups=new Map();
    for(const item of claimHistory){
      if(!item.receivedAt||item.status!=='已领取')continue;
      const month=item.receivedAt.slice(0,7);
      if(!groups.has(month))groups.set(month,[]);
      const m=profiles.get(item.memberId)||{};
      groups.get(month).push({
        no:item.applicationId,claimNo:item.id,member:item.memberId,name:m.name||'会员',phone:m.phone,level:m.level,
        source:m.type,home:m.memberStore?.name,phoneStatus:m.phoneStatus,followed:m.followed,area:m.locality||(m.isNonLocal?'外地会员':'本地会员'),
        gift:item.gift,store:item.store,at:item.receivedAt,status:'已通过',claimed:true
      });
    }
    return [...groups].map(([month,rows])=>({
      id:'FG-'+month,name:month.replace('-','年')+'月 · 免费领取',period:period(month),created:created(month),
      badges:['参与 '+new Set(rows.map(r=>r.member)).size+' 人','领取 '+rows.length+' 笔','礼品 '+new Set(rows.map(r=>r.gift)).size+' 款'],rows
    }));
  }
  function lottery() {
    const {lotteryActivityHistory,lotteryHistoryPreviewRecords}=window.MerchantActivityAudits;
    return lotteryActivityHistory.map(item=>{
      const data=lotteryHistoryPreviewRecords(item);
      return {id:item.id,name:item.title,period:item.period,created:created(item.period.slice(0,7)),
        badges:['参与 '+fmt(item.participants)+' 人','中奖 '+fmt(item.winners)+' 人','领取 '+fmt(item.claimed)+' 人'],
        rows:data.winners.map(r=>({no:r.id,name:r.actor,phone:r.phone,level:r.level,source:r.memberType,
          gift:r.prize,tier:r.tier,store:r.store,at:r.recordedAt,claimed:r.claimed,status:'已通过'}))};
    });
  }
  function samples(kind) {
    const points=kind==='points';
    const templates=points?[
      ['2026-11','2026年11月积分回馈',328,96,86400],
      ['2026-10','2026年10月会员积分礼',301,88,75600],
      ['2026-09','2026年9月到店兑礼',286,81,70200],
      ['2026-08','2026年8月暑期积分礼',250,75,64800],
      ['2026-07','2026年7月夏日回馈',238,72,60900],
      ['2026-06','2026年6月年中兑礼',216,68,55200]
    ]:[['2025-12','国庆十周年感恩活动',3,2,288],['2025-08','夏日会员答谢活动',3,2,180]];
    const gifts=points?['香氛护理礼盒','水润修护体验装','氨基酸净透洁面乳']:
      ({presale:['冬季修护套装','补水预售套餐','面部护理卡'],special:['清润保湿面膜','洁面体验装','精华护理套装'],project:['肩颈放松护理','肌肤检测','补水护理']}[kind]);
    return templates.map(([month,name,people,done,value],i)=>{
      const code={points:'PA',presale:'PS',special:'SP',project:'PO'}[kind];
      const id=code+'-'+month;
      const rows=(points?['周女士','林女士','陈女士']:['王女士','李女士','赵先生']).map((person,n)=>{
        const date=month+'-'+[23,20,13][n];
        const paid=points||n!==0?0:value;
        return {
          no:(points?'PT':code)+date.replaceAll('-','')+['0052','0031','0014'][n],
          name:person,phone:['139****8216','138****6620','136****5062'][n],
          level:['普通会员','一级会员','二级会员'][n],area:n===2?'外地会员':'本地会员',
          source:['微信会员','小程序会员','收银会员'][n],gift:gifts[(i+n)%3],
          home:n===2?'中心店':'白云旗舰店',phoneStatus:n===1?'空号':'正常',followed:n!==1,
          price:points?[159,99,128][(i+n)%3]:null,deposit:points?(n===2?20:0):null,
          points:points?[1200,600,800][(i+n)%3]:0,
          store:n===2?'河西店':'白云旗舰店',at:date+' '+['11:52','15:20','10:18'][n],
          claimed:n!==2,status:n!==2?'已通过':'未通过',paid,order:paid?'SK-'+date.replaceAll('-','')+'-01':''
        };
      });
      return {id,name,rows,period:period(month),created:created(month),
        badges:['参与 '+fmt(people)+' 人',(points?'兑换 ':'成功 ')+fmt(done)+' 人',points?'消耗积分 '+fmt(value)+' 分':'收银购买 1 人']};
    });
  }
  function campaigns(kind) {
    const data=kind==='free-gift'?gifts():kind==='lottery'?lottery():samples(kind);
    return data.sort((a,b)=>b.created.localeCompare(a.created));
  }

  function open(kind, origin, ctx) {
    const {runtimeFrame,showFrame,icon,refreshIcons,dialog,esc}=ctx;
    const [label,type,symbol]=audits[kind];
    const data=campaigns(kind);
    const format=t=>String(t||'').replace(/\s+/g,'').toLowerCase();
    const search=hint=>`<label class="ah-search">${icon('search')}<input type="search" placeholder="${hint}" aria-label="${hint}"></label>`;
    const heading=(title,hint,action)=>`<div class="ah-header"><button class="ah-back" type="button" data-archive-back>${icon('chevron-left')}返回</button><div>${hint?`<small>${hint}</small>`:''}<b>${title}</b></div>${action}</div>`;
    const pairs=rows=>`<dl>${rows.filter(r=>r&&r[1]!=null&&r[1]!=='').map(([a,b])=>`<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`;
    function screen(key,body,back){
      const frame=runtimeFrame('audit','runtime-audit-history-'+key,`<section class="mss-phone ah-screen">${body}</section>`);
      const phone=frame.querySelector('.ah-screen');
      phone.querySelector('[data-archive-back]').onclick=back;
      phone.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();back()}});
      showFrame(frame);
      return phone;
    }
    const home=screen('list',`<header>${heading('历史记录',label+' · '+type,`<button type="button" data-sort aria-label="排序方式">${icon('ellipsis')}</button>`)}</header>
      <main>${search('搜索活动名称、编号或类型')}
      <div class="ah-line"><b aria-live="polite"></b><span></span></div><div class="ah-list"></div></main>`,()=>showFrame(origin));
    const input=home.querySelector('input');
    const list=home.querySelector('.ah-list');
    let newest=true;
    function render(){
      const matches=data.filter(c=>format([c.id,c.name,type,c.period].join(' ')).includes(format(input.value)));
      if(!newest)matches.reverse();
      home.querySelector('.ah-line b').textContent=`共 ${matches.length} 个活动`;
      home.querySelector('.ah-line span').textContent=newest?'创建时间从新到旧':'创建时间从旧到新';
      list.innerHTML=matches.map(c=>`<button type="button" class="ah-item" data-campaign="${esc(c.id)}">
        <span class="ah-title"><i>${icon('archive')}</i><span><b>${esc(c.name)}</b><small>${esc(c.id)}</small></span><em>已结束</em></span>
        ${pairs([['活动类型',type],['创建时间',c.created],['活动周期',c.period]])}
        <span class="ah-badges">${c.badges.map(t=>`<span>${esc(t)}</span>`).join('')}</span></button>`).join('')||'<p class="ah-empty">没有匹配的历史活动</p>';
      refreshIcons();
    }
    home.querySelector('[data-sort]').onclick=()=>{
      const d=dialog('排序方式',['从新到旧','从旧到新'].map((s,i)=>`<button type="button" class="ops-row" data-order="${i}">创建时间${s} ${newest===(i===0)?'✓':''}</button>`).join(''));
      d.querySelectorAll('[data-order]').forEach(b=>b.onclick=()=>{
        newest=b.dataset.order==='0';d.close();render();home.querySelector('main').scrollTop=0;
      });
    };
    input.oninput=render;
    list.onclick=e=>{
      const b=e.target.closest('[data-campaign]');
      if(!b)return;
      const saved=home.querySelector('main').scrollTop;
      const campaign=data.find(c=>c.id===b.dataset.campaign);
      if(campaign)review(campaign,()=>{
        showFrame(home.closest('[data-flow-kind]'));
        home.querySelector('main').scrollTop=saved;
        b.focus({preventScroll:true});
      });
    };
    render();
    function review(c,back){
      const rows=[...c.rows].sort((a,b)=>b.at.localeCompare(a.at));
      const tabs=['全部','待审核','已通过','未通过'];
      const phone=screen('records',`<header>
        ${heading(label,'',`<button type="button" data-menu aria-label="记录菜单">${icon('menu')}</button>`)}
        <div class="ah-intro"><i>${icon(symbol)}</i><div><b>${esc(c.name)}</b><small>已结束 · ${kind==='free-gift'?'领取记录':'示例申请'}</small></div>
          <button type="button" data-stock>${icon('package-search')}库存查询</button></div>
        </header>
        <main>${search('搜索礼品、会员、门店或申请编号')}
        <nav>${tabs.map(s=>`<button type="button" data-status="${s}" aria-pressed="${s==='全部'}">${s}</button>`).join('')}</nav>
        <div class="ah-totals"></div>
        <div class="ah-line"><b>${kind==='points'?'积分兑换申请':type+'记录'} <small aria-live="polite"></small></b><button type="button" data-filter>${icon('list-filter')}筛选</button></div>
        <div class="ah-list"></div></main>`,back);
      const results=phone.querySelector('.ah-list'),keyword=phone.querySelector('input');
      let status='全部',store='',received='';
      function facts(r){
        return pairs([['申请编号',r.no],['活动类型',type],['活动周期',c.period],['会员',r.name],['联系电话',r.phone],['会员等级',r.level],
          ['会员门店',r.home],['审核状态',r.status],['礼品或项目',r.gift],r.points&&['消耗积分',fmt(r.points)+' 分'],['领取门店',r.store],r.deposit!=null&&['定金状态',r.deposit?'¥'+r.deposit.toFixed(2):'无定金'],
          ['领取编号',r.claimNo],['核销状态',r.claimed?'已核销':'未核销'],[kind==='free-gift'?'领取时间':'登记时间',r.at],
          ['活动收银订单',r.paid?'已参与':r.paid===0?'未参与':'未记录'],['订单号',r.order],
          r.paid&&['收银实付','¥'+r.paid.toFixed(2)],r.paid&&['佣金',window.ActivityTools.reminder(kind,r.paid)||'未计佣金']]);
      }
      function paint(){
        const visible=rows.filter(r=>(status==='全部'||r.status===status)&&(!store||r.store===store)&&
          (!received||String(r.claimed)===received)&&format([r.no,r.claimNo,r.gift,r.store,r.name,r.phone,r.source].join(' ')).includes(format(keyword.value)));
        const paid=visible.filter(r=>r.paid>0).length;
        const verified=visible.filter(r=>r.claimed).length;
        const metrics=kind==='free-gift'||kind==='lottery'?[['全部单数',visible.length],['已核销',verified],['未核销',visible.length-verified]]:
          [['全部单数',visible.length],['成交单数',paid],['未成交单数',visible.length-paid]];
        phone.querySelector('.ah-totals').innerHTML=metrics.map(([key,n])=>`<div><small>${key}</small><b>${n}</b> 单</div>`).join('');
        phone.querySelector('.ah-line small').textContent='共 '+visible.length+' 条';
        phone.querySelector('[data-filter]').classList.toggle('ah-active',!!(store||received));
        results.innerHTML=visible.map(r=>`<article class="ah-item" data-record="${esc(r.no)}">
          <div class="ah-line jp-red-head"><span class="ops-type">${esc(r.source==='手机号会员'?'微信会员':r.source||'会员')}</span><button type="button" data-facts aria-label="查看申请详情">${icon('ellipsis')}</button></div>
          <div class="ah-line"><div><em class="${r.status==='已通过'?'ok':'no'}">${esc(r.status)}</em> ${type}申请</div>
          </div>
          ${pairs([['申请编号',r.no],['活动类型',type]])}
          <div class="ah-gift"><i>${icon('gift')}</i><div><b>${esc(r.gift)}</b><small>${esc(c.name)}${r.price?' · 零售价 ¥'+r.price:''}</small></div>
          <strong>${r.points?'消耗 '+fmt(r.points)+' 积分':r.tier?esc(r.tier):r.claimed?'已核销':'未核销'}</strong></div>

          <div class="ah-person"><i>${esc(r.name.slice(0,1))}</i><div><b>${esc(r.name)}</b><em>${esc(r.level||'等级未记录')}</em><small>${esc(r.phone)} ${r.phone&&rows[0]===r?`<button data-phone-list="${esc(r.phone)}|139****3056">多号 2</button>`:''}</small></div>
            ${r.phone?`<button type="button" data-contact="${esc(r.phone)}">联系</button>`:''}</div>
          ${r.area?`<div class="ah-badges"><span class="ah-local">${esc(r.area==='外地会员'?'正常会员':r.area)}</span><span class="audit-map">地图 · ${esc(r.mapArea||'未记录')}</span></div><div class="ah-badges">${r.phoneStatus?`<span class="${r.phoneStatus==='正常'?'ah-local':'ah-alert'}">电话${esc(r.phoneStatus)}</span>`:''}</div>`:''}
          ${pairs([typeof r.followed==='boolean'&&['公众号关注',r.followed?'已关注':'未关注'],['会员门店',r.home],['领取门店',r.store]])}
          <div class="ah-result"><b>${kind==='points'?'本次兑换':'领取信息'}</b>${pairs([r.deposit!=null&&['定金状态',r.deposit?'¥'+r.deposit.toFixed(2):'无定金'],['核销状态',r.claimed?'已核销':'未核销'],['领取期',c.period],[kind==='free-gift'?'领取时间':'登记时间',r.at]])}</div>
          <button class="ah-open" type="button" data-facts>查看详情 ${icon('chevron-right')}</button>
        </article>`).join('')||'<p class="ah-empty">没有符合条件的记录</p>';
        window.StoreOps?.contacts(results);
        refreshIcons();
      }
      function stock(){
        const goods=new Map();
        for(const r of rows)goods.set(r.gift,(goods.get(r.gift)||0)+Number(r.claimed));
        dialog('库存查询',`<p>${esc(c.name)} · 仅统计已记录的核销数量</p>`+[...goods].map(([g,n])=>`<div class="ops-row"><b>${esc(g)}</b><span>已核销 ${n} 件</span></div>`).join('')+'<p>未保存期末库存，无法显示当时的剩余数量。</p>');
      }
      phone.querySelector('[data-stock]').onclick=stock;
      phone.querySelector('[data-menu]').onclick=()=>{
        const d=dialog('记录菜单','<button class="ops-row" data-history>返回历史记录</button><button class="ops-row" data-inventory>库存查询</button>');
        d.querySelector('[data-history]').onclick=()=>{d.close();back()};
        d.querySelector('[data-inventory]').onclick=()=>{d.close();stock()};
      };
      phone.querySelector('[data-filter]').onclick=()=>{
        const shops=[...new Set(rows.map(r=>r.store))];
        const d=dialog('筛选申请',`<label class="ah-select">领取门店<select><option value="">全部门店</option>${shops.map(t=>`<option>${esc(t)}</option>`).join('')}</select></label>
          <label class="ah-select">核销状态<select><option value="">全部状态</option><option value="true">已核销</option><option value="false">未核销</option></select></label>
          <div class="ah-submit"><button data-reset>重置</button><button class="ops-primary" data-apply>确认筛选</button></div>`);
        const [shop,state]=d.querySelectorAll('select');shop.value=store;state.value=received;
        d.querySelector('[data-reset]').onclick=()=>{shop.value='';state.value=''};
        d.querySelector('[data-apply]').onclick=()=>{store=shop.value;received=state.value;d.close();paint()};
      };
      results.onclick=e=>{
        const item=e.target.closest('[data-record]');
        if(!item)return;
        const r=rows.find(row=>row.no===item.dataset.record);
        if(e.target.closest('[data-contact]')){
          dialog('联系会员',`<div class="ops-row"><b>${esc(r.phone)}</b><button data-copy-num="${esc(r.phone)}">复制</button></div><p>演示号码已脱敏，仅可复制可见内容。</p>`);return;
        }
        if(e.target.closest('[data-facts]'))dialog('申请详情','<div class="ah-facts">'+facts(r)+'</div>');
      };
      keyword.oninput=paint;
      const filters=phone.querySelectorAll('[data-status]');
      filters.forEach(b=>b.onclick=()=>{status=b.dataset.status;filters.forEach(x=>x.setAttribute('aria-pressed',x===b));paint()});
      paint();
    }
  }
  window.AuditHistory={open};
})();
