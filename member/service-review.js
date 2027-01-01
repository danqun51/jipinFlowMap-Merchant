(function ServiceHub(root){
  const T=root.TeamScore,UI=root.MemberUI,esc=UI.esc;
  const settings=()=>T.policy();
  let tab='activity',term='',filters={};
  const date=t=>new Date(t).toLocaleDateString('zh-CN');
  const cash=n=>'¥'+Number(n).toFixed(2);
  const staff=()=>T.people.filter(p=>p.role!=='admin'&&!['xu','song','tang'].includes(p.id)&&!T.read().excluded.includes(p.id));
  const phone=p=>({cao:'138****2096',wang:'139****6701',li:'136****8126',gao:'158****6033',lily:'189****1038',chen:'136****8134',he:'138****1208',ye:'138****1048',zhou:'137****4602',lin:'139****2571'})[p?.id]||'未登记';
  const avatar=p=>`<img class="rv-face" alt="" src="../merchant/member-management/avatars/portrait-${T.people.indexOf(p)%2?'lan':'yun'}.svg">`;
  const day=x=>String(x||'').slice(0,10);
  function entries(){
    const list=[];
    // 旧样例缺少店员编号时，按订单号稳定补齐演示人员。真实项目订单不推测店员。
    function add(r,type,paid,approved,done,seed=true){
      const ref=String(r.code||r.order||r.no||r.id);
      if(list.some(x=>x.ref===ref))return;
      const index=Array.from(ref).reduce((n,c)=>n+c.charCodeAt(0),0);
      const clerk=r.servicePerson||r.staff;
      const person=T.people.find(p=>p.id===clerk||p.name===clerk)||(seed?T.member(clerk==='周店长'?'lin':['cao','li','gao','wang','chen'][index%5]):null);
      const reviewer=approved?(r.reviewer||r.auditor||(seed?['贺宁','林晓','李木子'][index%3]:'未记录')):'未审核';
      const title=r.campaign||r.activity||r.brand||r.name||type;
      const at=r.auditTime||r.claimDate||r.claimedAt||r.orderTime||r.at;
      list.push({ref,type,title,person,reviewer,paid,at,approved,done,content:r.templateName||r.giftName||r.itemName||r.name||r.goods?.map(x=>x[0]).join('、')||r.caption||title,store:r.store||'妮采专柜',note:r.note||r.desc,phone:r.phone||'',status:!approved?'未审核':done?'已核销':'已审核'});
    }
    for(const type of ['Presale','Special','Gift','Lottery','Show']){
      for(const r of root['Member'+type+'Data']?.INITIAL||[]){
        if(['rejected','dead','refunded'].includes(r.state))continue;
        const approved=['passed','redeemed','audited'].includes(r.state);
        const paid=type==='Presale'?r.paidAmount:type==='Special'&&r.payStatus==='paid'?r.special:0;
        add(r,({Presale:'预售活动',Special:'特价活动',Gift:'每月礼品',Lottery:'抽奖活动',Show:'晒图活动'})[type],paid,approved,approved&&Boolean(r.claimedAt||r.doneTime||r.state==='redeemed'||type==='Gift'));
      }
    }
    for(const r of root.MemberBillData.INITIAL)if(r.kind==='cash'&&r.trade==='done')add(r,r.cat==='store'?'收银消费':r.title,r.amount,true,true);
    for(const r of root.MemberPointsData.read(localStorage).redemptions)if(r.state!=='pending')add(r,'积分兑换',r.cash,true,true);
    try{for(const r of JSON.parse(localStorage.getItem('store.preview.beauty.orders')||'[]'))add(r,'项目活动',r.bill?.paid||r.paidAmount,!!(r.audited||r.auditTime),!!r.claimedAt,false)}catch{}
    return list.sort((a,b)=>Number(b.approved)-Number(a.approved)||String(b.at).localeCompare(String(a.at)));
  }
  function card(ref){
    const r=T.read().reviews[ref];
    return `<div data-eval="${esc(ref)}">${r?`<p class="svc-result">服务评价　${r.mood==='good'?'好评':'差评'}</p>`:''}</div>`;
  }
  function fields(x){
    return {服务人员:x.person?.name||'未记录',审核人员:x.reviewer,活动类型:x.type,审核状态:x.approved?'已审核':'未审核'};
  }
  function eligibility(id){
    const last=Math.max(0,...Object.entries(T.read().reviews).filter(([key,r])=>key.startsWith('general.')&&(!settings().perStaff||r.id===id)).map(([,x])=>x.time));
    return last?last+settings().days*86400000:0;
  }
  function dialog(title,html){
    const d=document.createElement('dialog');d.className='svc-popup';
    d.innerHTML=`<button data-close aria-label="关闭">×</button><h3>${esc(title)}</h3>${html}`;
    document.body.append(d);d.onclose=()=>d.remove();
    d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))d.close()});
    d.showModal();return d;
  }
  function rewards(){
    const s=settings();
    const earned=Object.values(T.read().reviews).filter(r=>r.reward).reverse();
    const d=dialog('全部奖励产品',`<p>${s.type==='gift'?'礼品奖励':'积分奖励 · '+s.points+' 积分'}　评价成功后可查看所得奖励</p>`+
      s.gifts.filter(g=>g.enabled!==false).map(g=>`<article class="rv-award"><img src="${esc(g.image)}" alt=""><div><b>${esc(g.name)}</b><small>${esc(g.spec)} · ${s.delay} 个月后可领</small><small>${g.stock>0?'剩余 '+g.stock+' 件':'已发完'}</small></div></article>`).join('')+
      '<h4>我的评价奖励</h4>'+(earned.map(r=>{
        const a=r.reward;
        return `<article class="rv-award"><div><b>${esc(a.gift||'+'+a.points+' 积分')}</b><small>${date(r.time)} · ${esc(T.member(r.id)?.name)}</small></div>${a.gift?(a.claimed?'已领取':a.until>Date.now()?date(a.until)+' 起可领':`<button data-claim="${r.time}">领取</button>`):'已到账'}</article>`;
      }).join('')||'<p>暂未获得奖励</p>'));
    d.addEventListener('click',e=>{
      const key=e.target.dataset.claim;if(!key)return;
      const v=T.read(),a=Object.values(v.reviews).find(r=>r.time===+key)?.reward;
      if(a&&!a.claimed&&a.until<=Date.now()){a.claimed=Date.now();if(T.save(v)){d.close();rewards()}}
    });
  }
  function open(item,p=item?.person){
    if(!p||item&&!item.approved||!item&&eligibility(p.id)>Date.now())return;
    let ref=item?.ref;
    const d=dialog(item?.title||'店员服务评价',`
      <div class="rv-person">${avatar(p)}<div><b>${esc(p.name)}</b><em>${T.grade(p.id,p.role).label}</em><small>${phone(p)} · ${esc(item?.type||'日常服务')}</small></div></div>
      <p>${item?esc(day(item.at))+' · '+esc(item.ref):'本店每 '+settings().days+' 天可评价一次'}</p>
      <p>请放心评价，差评仅供管理层查看。点赞评价后即可查看获得的礼品或积分。</p>
      <nav><button data-mood="good">好评</button><button data-mood="bad">差评</button></nav>
      <small role="status">点选即提交，评论可选填</small>
      <textarea maxlength="200" placeholder="说说本次服务体验（选填）"></textarea><button data-comment hidden>追加评论</button>`);
    const msg=d.querySelector('small[role]'),input=d.querySelector('textarea');
    d.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      const comment=input.value.trim();
      if(b.dataset.mood){
        if(!item&&eligibility(p.id)>Date.now()){d.close();return}
        if(!item)ref='general.'+Date.now();
        if(!T.review(ref,p.id,b.dataset.mood,comment,undefined,item?.title||'店员服务评价')){msg.textContent='已评价或保存失败，请刷新后查看';return}
        const reward=T.read().reviews[ref].reward;
        d.querySelectorAll('[data-mood]').forEach(x=>{x.disabled=true;x.classList.toggle('chosen',x===b)});
        msg.textContent='评价成功 · '+(reward.points?'已获 '+reward.points+' 积分':reward.gift+' · '+date(reward.until)+' 起可领取');
        d.querySelector('[data-comment]').hidden=!!comment;input.disabled=!!comment;
        document.querySelectorAll('[data-eval]').forEach(x=>{if(x.dataset.eval===ref)x.outerHTML=card(ref)});
        UI.refresh('service');
      }else if(b.hasAttribute('data-comment')&&comment){
        const v=T.read(),r=v.reviews[ref];if(!r||r.comment)return;
        r.comment=comment;T.post(v,r.id,'staff',r.mood==='good'?'praise':'critique','顾客评论');
        if(T.save(v))d.close();else msg.textContent='未能保存评论';
      }
    });
  }
  function render(body){
    const s=settings(),v=T.read(),items=entries();
    const clean=str=>String(str||'').replace(/[\s*-]/g,'').toLowerCase();
    const match=values=>values.some(x=>clean(x).includes(clean(term)));
    const paid=x=>x.paid>0?'有 · '+cash(x.paid):'无';
    const rate=x=>v.reviews[x.ref]?card(x.ref):x.approved&&x.person?`<button data-rate="${esc(x.ref)}">好评 / 差评</button>`:'<small>暂不可评价</small>';
    function results(){
      if(tab==='clerk')return staff().filter(p=>match([p.name,phone(p),T.grade(p.id,p.role).label])).map(p=>{
        const until=eligibility(p.id);
        return `<article class="rv-person">${avatar(p)}<div><b>${p.name}</b><em>${T.grade(p.id,p.role).label}</em><small>${phone(p)}</small></div>${until>Date.now()?`<small>${date(until)}<br>可再评价</small>`:`<button data-clerk="${p.id}">点评</button>`}</article>`;
      }).join('');
      return items.filter(x=>match([x.title,x.ref,x.phone,x.content,phone(x.person),phone(T.people.find(p=>p.name===x.reviewer)),...Object.values(fields(x))])&&Object.entries(filters).every(([k,l])=>!l||fields(x)[k]===l)).map(x=>`
      <article class="rv-item">
        <button class="rv-top" data-info="${esc(x.ref)}"><span>${esc(x.title)}</span><em>${x.status} ›</em></button>
        <small>${esc(x.type)}　${esc(day(x.at))}</small>
        <div class="rv-facts"><div>服务人员 <b>${esc(x.person?.name||'未记录')}</b></div><div>审核人员 <b>${esc(x.reviewer)}</b></div></div>
        <footer><small>活动购买　${paid(x)}</small>${rate(x)}</footer>
      </article>`).join('');
    }
    body.innerHTML=`<section class="svc-list"><nav class="svc-nav">${['活动服务评价','店员服务评价'].map((l,i)=>`<button data-kind="${i?'clerk':'activity'}" aria-pressed="${tab===(i?'clerk':'activity')}">${l}</button>`).join('')}</nav>
      <button class="rv-awards" data-awards>全部奖励产品　›</button>
      <p>${tab==='clerk'?'无需参加活动，'+(s.perStaff?'每位店员':'本店')+'每 '+s.days+' 天可评价一次。<br>':''}请放心评价，差评仅管理层可见。<br>评价成功后，即可查看获得的礼品或积分。</p>
      <div class="rv-find"><input type="search" placeholder="搜索姓名、电话或活动编号" value="${esc(term)}">${tab==='activity'?`<button data-filter>筛选${Object.values(filters).filter(Boolean).length||''}</button>`:''}</div><div data-results></div></section>`;
    const paint=()=>body.querySelector('[data-results]').innerHTML=results()||'<p>没有符合条件的记录，可切换到店员服务评价。</p>';
    paint();body.querySelector('input').oninput=e=>{term=e.target.value;paint()};
    body.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      const a=b.dataset;
      if(a.kind){tab=a.kind;term='';render(body)}
      if('awards'in a)rewards();
      if(a.clerk)open(null,T.member(a.clerk));
      if(a.rate)open(items.find(x=>x.ref===a.rate));
      if('filter'in a){
        const d=dialog('组合筛选',Object.keys(fields(items[0]||{})).map(k=>`<label>${k}<select name="${k}"><option value="">全部</option>${[...new Set(items.map(x=>fields(x)[k]))].map(l=>`<option ${filters[k]===l?'selected':''}>${esc(l)}</option>`).join('')}</select></label>`).join('')+'<nav><button data-reset>重置</button><button class="chosen" data-do>查看记录</button></nav>');
        d.querySelector('[data-reset]').onclick=()=>d.querySelectorAll('select').forEach(x=>x.value='');
        d.querySelector('[data-do]').onclick=()=>{filters=Object.fromEntries([...d.querySelectorAll('select')].map(x=>[x.name,x.value]));d.close();render(body)};
      }
      if(a.info){
        const x=items.find(y=>y.ref===a.info);
        const d=dialog('服务详情',Object.entries({编号:x.ref,活动名称:x.title,活动内容:x.content,门店:x.store,...fields(x),服务等级:x.person?T.grade(x.person.id,x.person.role).label:'未记录',订单状态:x.status,活动购买:paid(x),时间:x.at,说明:x.note}).filter(([,v])=>v).map(([k,v])=>`<label>${k}<b>${esc(v)}</b></label>`).join('')+rate(x));
        const btn=d.querySelector('[data-rate]');if(btn)btn.onclick=()=>{d.close();open(x)};
      }
    };
  }
  UI.ready(()=>UI.mount('service',{title:'评价服务',tab:1,render}));
  document.addEventListener('click',e=>{if(e.target.closest('[data-service]'))UI.open('service')});
  function info(id,activity,order){
    return '<div class="eval-activity"><b>活动信息</b><p>'+esc(activity)+'</p><p>所属订单　'+esc(id)+'</p><p>活动收银订单　'+(order?'已参与 · '+esc(order):'未参与')+'</p></div>';
  }
  // 进入记录列表时提示一次，只邀请已完成且还未评价的服务。
  const asked=new Set();
  document.addEventListener('member:page',()=>document.querySelectorAll('.svc-popup[open]').forEach(d=>d.close()));
  document.addEventListener('member:page',event=>{
    const name=event.detail,model={pagePresale:'MemberPresaleData',pageGift:'MemberGiftData',pageSpecial:'MemberSpecialData',pageLottery:'MemberLotteryData',pageCash:'MemberBillData'}[name];
    if(!model||asked.has(name))return;
    const refs=new Set(root[model].INITIAL.map(r=>r.order||r.code||r.no));
    const reviews=T.read().reviews;
    const cat=name==='pageCash'?document.querySelector('#pageCash .bk-chips .on')?.dataset.cat:null;
    const pending=entries().find(r=>r.approved&&r.person&&refs.has(r.ref)&&!reviews[r.ref]&&(!cat||cat==='all'||root.MemberBillData.INITIAL.some(x=>(x.order||x.no)===r.ref&&x.cat===cat)));
    if(!pending)return;
    setTimeout(()=>{
      if(!document.getElementById(name)?.offsetWidth||document.querySelector('dialog[open]')||T.read().reviews[pending.ref])return;
      asked.add(name);open(pending);
    },250);
  });
  root.ServiceReview={card,open,entries,info};
})(window);
