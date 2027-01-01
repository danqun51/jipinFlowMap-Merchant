// 测试站的扫码授权与商户钱包示例。接入服务的会话不填入演示资料。
(() => {
  // 演示头像只在本地绘制，不读取设备资料。
  function demoAvatar(){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=96;
    const ctx=canvas.getContext('2d');
    const oval=(x,y,w,h,color)=>{
      ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();
    };
    ctx.fillStyle='#c9ebe9';ctx.fillRect(0,0,96,96);
    oval(48,49,30,36,'#243952');oval(48,95,36,24,'#398f9d');
    oval(48,69,9,11,'#f1ba96');oval(48,44,22,26,'#ffdbba');
    oval(39,46,2,2.5,'#243952');oval(57,46,2,2.5,'#243952');
    ctx.strokeStyle='#a65950';ctx.lineWidth=2;ctx.beginPath();ctx.arc(48,53,6,0.4,2.74);ctx.stroke();
    ctx.translate(48,21);ctx.rotate(-.4);oval(-10,0,22,11,'#243952');
    return canvas.toDataURL();
  }
  function authorize(frame) {
    const form=frame.querySelector('[data-store-registration-form]');
    if(!form?.ownerDocument || !form.isConnected || form.querySelector('.store-consent'))return;
    const phone=form.querySelector('[data-store-registration-field="phone"]');
    const manager=form.querySelector('[data-store-registration-field="manager"]');
    const row=document.createElement('div');
    row.className='store-consent';
    row.innerHTML='<span class="ledger-face">头像</span><b>微信资料</b><button type="button">授权填写</button>';
    form.prepend(row);
    const fields=manager.closest('.mss-admin-form');
    if(fields)fields.prepend(manager.closest('label'),phone.closest('label'));
    const dialog=document.createElement('dialog');
    dialog.className='store-auth';
    dialog.setAttribute('aria-labelledby','store-auth-title');
    form.after(dialog);
    const avatar=demoAvatar();
    function ask(step){
      if(!form.isConnected||dialog.open)return;
      const mobile=step==='phone';
      dialog.innerHTML=`<form method="dialog">
        <small>店铺登记 · 模拟微信授权　${mobile?'1':'2'}/2</small>
        <h3 id="store-auth-title">${mobile?'允许使用微信手机号？':'允许使用微信头像和昵称？'}</h3>
        <div class="store-auth-preview">${mobile?'138****0628':'<img alt="演示头像" src="'+avatar+'">林女士'}</div>
        <p>${mobile?'用于填写联系电话。跳过后可手动填写。':'头像将显示在登记资料中，昵称可修改为联系人姓名。'}</p>
        <footer><button value="skip">跳过</button><button value="yes">${mobile?'允许并填入':'允许使用'}</button></footer>
      </form>`;
      dialog.returnValue='';
      dialog.onclose=()=>{
        if(!form.isConnected || !dialog.returnValue)return;
        if(dialog.returnValue==='yes'){
          if(mobile)phone.value='13900001054';
          else{
            if(!manager.value.trim())manager.value='林女士';
            row.querySelector('span').innerHTML='<img data-contact-avatar alt="微信头像" src="'+avatar+'">';
            row.querySelector('b').textContent='林女士';
          }
        }
        if(mobile)ask('avatar');
        else row.scrollIntoView({block:'center'});
      };
      dialog.showModal();
    }
    row.querySelector('button').onclick=()=>ask('phone');
    requestAnimationFrame(()=>{if(row.getClientRects().length)ask('phone');});
  }

  const deductions = {scan:'扫码红包',mobile:'手机组件抓取'};
  const commissionRoles = {employee:'员工佣金',member:'用户佣金'};
  const sources = {checkin:'签到提现',lottery:'分享抽奖提现',presale:'分享预售活动提现'};
  const roles = {employee:'员工提现',owner:'商户提现',member:'用户提现'};
  const examples = [
    { type:'withdraw', role:'owner', cents:8000, at:'12-02 11:30', id:'TX120230', payer:'系统', note:'商户提现', channel:'已到账', name:'陈宇', phone:'181****9725' },
    { type:'withdraw', cents:18000, at:'12-03 16:08', id:'TX120308', payer:'系统', role:'employee', note:'员工提现', channel:'已到账', name:'陈店长', phone:'136****1826' },
    { type:'scan', cents:200, at:'12-03 13:26', id:'XC120302', payer:'小林', payerPhone:'139****5036', note:'签到奖励' },
    { type:'scan', cents:500, at:'12-03 15:20', id:'HB120301', payer:'小陈', payerPhone:'136****1826', note:'到店活动' },
    { type:'mobile', cents:10, at:'12-02 10:15', id:'SJ120201', payer:'系统', note:'手机号组件授权' },
    { type:'commission', payee:'member', source:'checkin', cents:19, at:'12-03 09:10', id:'TX120309', payer:'小林', payerPhone:'139****5036', note:'签到佣金', channel:'微信红包', name:'王妮', phone:'177****1159' },
    { type:'commission', payee:'member', source:'presale', cents:500, at:'12-02 09:32', id:'TX120202', payer:'小陈', payerPhone:'136****1826', note:'预售推荐购买佣金', channel:'微信红包', name:'王女士', phone:'138****0628' },
    { type:'commission', payee:'employee', source:'lottery', cents:300, at:'12-01 15:20', id:'TX120103', payer:'小林', payerPhone:'139****5036', note:'抽奖推荐购买佣金', channel:'小程序红包', name:'陈先生', phone:'158****0521' }
  ];
  function maskedPhone(value) {
    const digits=String(value||'').replace(/[^0-9*]/g,'');
    return /^1[0-9]{2}[0-9*]{4}[0-9]{4}$/.test(digits)
      ? ' <span class="ledger-phone">'+digits.slice(0,3)+'****'+digits.slice(-4)+'</span>' : '';
  }
  // 与会员余额分开，同一标签页可返回查看演示申请。
  const demoWallets=new Map();
  function addOwnerWithdrawal(wallet,cents,time){
    const now=new Date(time),two=n=>String(n).padStart(2,'0');
    const at=two(now.getMonth()+1)+'-'+two(now.getDate())+' '+two(now.getHours())+':'+two(now.getMinutes());
    wallet.cents-=cents;
    wallet.records.unshift({type:'withdraw',role:'owner',cents,at,id:'TX'+time,payer:'系统',name:'陈宇',phone:'181****9725',channel:'处理中',note:roles.owner});
  }
  function demoWallet(identity){
    if(!demoWallets.has(identity)){
      const wallet={cents:268050,records:[]};
      for(const item of window.DemoWalletSession?.read('owner')||[]){
        if(item.cents<=wallet.cents)addOwnerWithdrawal(wallet,item.cents,item.time);
      }
      demoWallets.set(identity,wallet);
    }
    return demoWallets.get(identity);
  }
  function memberWithdrawals(){
    const records=window.DemoWalletSession?.memberWallet().w.withdrawals||[];
    return records.map(item=>({
      type:'withdraw',role:'member',name:'王妮',phone:'177****1159',id:item.no,payer:'系统',
      note:roles.member,cents:Math.round(item.amount*100),at:item.at.slice(5),
      returned:item.state==='returned',channel:{pending:'处理中',paid:'已到账',returned:'已退回'}[item.state]
    }));
  }
  const yuan=cents=>'¥'+(cents/100).toFixed(2);
  function withdraw(frame, wallet, active, changed) {
    if(!frame.isConnected || frame.querySelector('.wallet-withdraw-dialog'))return;
    const dialog=document.createElement('dialog');
    dialog.className='wallet-withdraw-dialog';
    dialog.setAttribute('aria-labelledby','wallet-withdraw-title');
    const available=wallet?.cents||0;
    dialog.innerHTML=`<form novalidate>
      <header><strong id="wallet-withdraw-title">商户提现</strong><button type="button" data-dismiss aria-label="关闭">×</button></header>
      <div class="wallet-withdraw-form">
        <label for="withdraw-value">提现金额</label>
        <div class="wallet-amount"><span>¥</span><input id="withdraw-value" type="text" inputmode="decimal" placeholder="0.00" maxlength="12" autocomplete="off" aria-describedby="withdraw-msg"><button type="button" data-fill>全部提现</button></div>
        <div class="wallet-available">可提现余额 <b>${wallet?yuan(available):'待同步'}</b></div>
        <p id="withdraw-msg" role="status"></p>
      </div>
      <footer><button type="button" data-dismiss>取消</button><button type="submit" disabled>确认提现</button></footer>
    </form>`;
    frame.appendChild(dialog);
    const input=dialog.querySelector('input'),confirm=dialog.querySelector('[type=submit]');
    const msg=dialog.querySelector('[role=status]'),fill=dialog.querySelector('[data-fill]');
    input.disabled=fill.disabled=!available;
    function check(){
      const raw=input.value.trim();
      const valid=/^\d+(?:\.\d{1,2})?$/.test(raw);
      const amount=valid?Math.round(Number(raw)*100):0;
      const error=!wallet?'余额待同步，请稍后再试。':!available?'暂无可提现余额。':
        !raw?'':!valid?'请输入有效金额，最多两位小数。':amount<=0?'提现金额需大于零。':
        amount>available?'超过可提现余额，请重新输入。':'';
      msg.textContent=error||'本次仅演示提现，不会实际转账。';
      msg.classList.toggle('has-error',Boolean(error));
      confirm.disabled=!!error||!amount;
      return confirm.disabled?0:amount;
    }
    input.oninput=check;
    fill.onclick=()=>{input.value=(available/100).toFixed(2);check();};
    dialog.onclick=e=>{if(e.target===dialog||e.target.closest('[data-dismiss]'))dialog.close();};
    dialog.onclose=()=>dialog.remove();
    dialog.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      if(!dialog.open||!active())return;
      const cents=check();
      if(!cents||!wallet||wallet.cents!==available)return;
      confirm.disabled=true;
      const time=Date.now();
      addOwnerWithdrawal(wallet,cents,time);
      window.DemoWalletSession?.append('owner',cents,time);
      dialog.close();
      changed(cents);
    };
    check();
    dialog.showModal();
    if(available)input.focus({preventScroll:true});
  }
  function ledger(frame, demo, wallet) {
    const host = frame.querySelector('[data-wallet-ledger]');
    if (!host?.ownerDocument) return;
    const rows = demo ? [...(wallet?.records||[]), ...examples, ...memberWithdrawals()].sort((a,b)=>b.at.localeCompare(a.at)) : [];
    let section='fees',category='all';
    const tabs={fees:'扣费记录',commission:'佣金记录',withdraw:'提现记录'};
    const filters={fees:deductions,commission:commissionRoles,withdraw:roles};
    function render() {
      const shown=rows.filter(r=>{
        const kind=section==='fees'?r.type:section==='commission'?r.payee:r.role;
        return Object.hasOwn(filters[section],kind)&&(category==='all'||kind===category);
      });
      const total=shown.reduce((sum,r) => sum+(r.returned?0:r.cents),0);
      const buttons=(items,current)=>Object.entries(items).map(([key,label])=>
        `<button type="button" data-kind="${key}" aria-pressed="${key===current}">${label}</button>`).join('');
      host.innerHTML = `<header><strong>账户明细</strong><small>${demo?'演示数据':'待同步'}</small></header>
        <div class="ledger-tabs">${buttons(tabs,section)}</div>
        <div class="ledger-types ledger-${section}">${buttons(section==='commission'?commissionRoles:{all:'全部',...filters[section]},category)}</div>
        <div class="ledger-sum">交易结构 · ${shown.length} 笔 <b>${section==='withdraw'?'有效金额':'合计'} ¥${(total/100).toFixed(2)}</b></div>
        ${shown.map(r=>`<article><div><span class="ledger-face">${(r.name||r.payer)[0]}</span><b>${r.source?r.name+maskedPhone(r.phone):r.note}</b><strong>${r.returned?'':'−'}¥${(r.cents/100).toFixed(2)}</strong></div>
          <p>${r.source?r.at:(r.channel||deductions[r.type])+' · '+r.at}</p>${r.payer==='系统'?'':`<p>支付人　${r.payer}${maskedPhone(r.payerPhone)}</p>`}
          ${r.name&&!r.source?`<p>提现人　${r.name}${maskedPhone(r.phone)}</p>`:''}
          ${r.source?`<details class="ledger-detail"><summary>佣金详情</summary><p>佣金项目　${r.note}</p><p>佣金来源　${sources[r.source]}</p><p>发放方式　${r.channel}</p><p>提现编号　${r.id}</p></details>`:`<p>${r.name?'提现':'扣费'}编号 ${r.id}</p>`}</article>`).join('')||'<p>暂无记录</p>'}`;
    }
    host.onclick = event => {
      const tab = event.target.closest('[data-kind]');
      if(!tab)return;
      if(tab.closest('.ledger-tabs')){ section=tab.dataset.kind;category=section==='commission'?'employee':'all'; }
      else category=tab.dataset.kind;
      render();
    };
    render();
  }
  function shortcuts(page,home,toast,done,open){
    const grid=home?.querySelector('.mss-icon-grid'),selected=page?.querySelector('.mss-selected-grid');
    if(!grid||!selected)return;
    const name=b=>b.querySelector('b').textContent;
    const choices=new Map(), homeButtons=new Map([...grid.children].map(b=>[name(b),b]));
    const available=page.querySelector('.mss-option-group div');
    for(const button of [...selected.children,...page.querySelectorAll('.mss-option-list button')]){
      const label=name(button), origin=button.parentElement===selected?available:button.parentElement;
      if(!homeButtons.has(label)){
        const entry=button.cloneNode(true);
        entry.querySelector('em').remove();
        entry.onclick=()=>open(label);
        homeButtons.set(label,entry);
      }
      choices.set(label,{button,origin});
      button.onclick=()=>{
        if(button.parentElement===selected)origin.append(button);
        else if(selected.children.length<7)selected.append(button);
        else return toast('最多 7 个，请先移除一项');
        update();
      };
    }
    function update(){
      for(const {button} of choices.values()){
        const on=button.parentElement===selected;
        button.querySelector('em').textContent=on?'−':'＋';
        const grip=button.querySelector(':scope > svg,:scope > i');
        if(on&&!grip)button.insertAdjacentHTML('afterbegin','<i aria-hidden="true">⠿</i>');
        else if(!on)grip?.remove();
      }
      page.querySelector('.mss-custom-title > span').textContent=selected.children.length+'/7';
    }
    function reset(){
      for(const {button,origin} of choices.values())origin.append(button);
      for(const entry of grid.children)choices.get(name(entry))?.button && selected.append(choices.get(name(entry)).button);
      update();
    }
    function setChoices(labels){
      const buttons=labels.map(x=>homeButtons.get(x));
      buttons.splice(6,0,homeButtons.get('用户数据'));
      grid.replaceChildren(...buttons);
    }
    const key='merchant.home.shortcuts.v2';
    try{
      const saved=JSON.parse(localStorage.getItem(key));
      if(Array.isArray(saved)&&saved.length)setChoices(saved.filter(x=>choices.has(x)).slice(0,7));
    }catch{}
    home.querySelector('.mss-customize-icon').addEventListener('click',reset);
    page.querySelector('.mss-save-bar button').onclick=()=>{
      const labels=[...selected.children].map(name);
      if(!labels.length)return toast('请至少选择一项');
      setChoices(labels);
      try{localStorage.setItem(key,JSON.stringify(labels))}catch{return toast('未能保存快捷入口')}
      done();toast('快捷入口已保存');
    };
    reset();
  }
  window.StoreExperience = { authorize, ledger, shortcuts, demoWallet, withdraw, yuan };
})();
