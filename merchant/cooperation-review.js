// 合同确认与收款确认分开。每次打开新单据都要重新查阅。
(function(w){
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  function overview(a,attachments){
    const plan=a.cooperationSelection?.plan, terms=plan?.terms;
    const goods=(terms?.method||a.cooperationSelection?.method)==='goods';
    const amount=terms?.amountCents??a.feeCents;
    return '<section class="mss-admin-card" data-contract-overview><h3>开通合同与方案</h3><b>'+esc(a.name)+'</b><p>'+
      esc(plan?.title||terms?.title||(a.demo?'全功能套餐':'套餐待核对'))+' · '+(goods?'货物核销':'年费合作')+'</p><p>'+
      esc(terms?.description||(a.demo?'包含收银、会员管理、营销活动和经营报表。开通后服务期一年。':'未附方案说明，请联系签约方核实。'))+
      '</p><p>合同金额　'+(amount?'¥'+(amount/100).toFixed(2):'待核定')+'</p>'+
      (terms?attachments({...terms,screenshots:terms.screenshots||[]}):'')+'</section>';
  }
  function read(host,content,done,register=false){
    const d=document.createElement('dialog');
    d.style.cssText='border:0;padding:0;width:100%;max-width:640px;height:100dvh;max-height:100dvh;margin:auto;background:#eff5f9;color:#244458';
    d.setAttribute('aria-label','合同与付款详情');
    d.innerHTML='<div style="display:flex;flex-direction:column;height:100%"><header class="pd-heading" style="padding:16px;background:white"><b>合同与付款详情</b><button type="button" data-cancel>取消审核</button></header><main style="padding:14px;flex:1;overflow:auto;overscroll-behavior:contain">'+content+'</main><button class="mss-admin-primary" style="margin:12px 16px max(16px,env(safe-area-inset-bottom))" type="button" data-read disabled>请滑到底部核对</button></div>';
    if(register){
      d.setAttribute('aria-label','阅读开通合同与方案');
      d.querySelector('header b').textContent='阅读开通合同与方案';
      d.querySelector('[data-cancel]').textContent='返回修改';
      d.querySelector('[data-read]').setAttribute('data-agree','');
    }
    host.appendChild(d);d.showModal();
    const box=d.querySelector('main'),button=d.querySelector('[data-read]');
    let start=0;
    const tick=()=>{
      if(!d.open||!d.isConnected){clearInterval(timer);document.removeEventListener('visibilitychange',tick);return;}
      if(!register){button.disabled=false;button.textContent='已查阅，返回确认';return;}
      const end=box.scrollTop+box.clientHeight>=box.scrollHeight-3;
      if(!end||document.hidden){start=0;button.disabled=true;button.textContent='请滑到底部核对';return;}
      if(!start)start=Date.now();
      const left=Math.ceil((3000-Date.now()+start)/1000);
      button.disabled=left>0;
      button.textContent=left>0?'请核对资料（'+left+' 秒）':'确认合同与方案，继续登记';
    };
    const timer=register?setInterval(tick,160):null;
    if(register){box.addEventListener('scroll',tick);document.addEventListener('visibilitychange',tick);}
    tick();
    d.onclose=()=>{clearInterval(timer);document.removeEventListener('visibilitychange',tick);d.remove();};
    d.querySelector('[data-cancel]').onclick=()=>d.close();
    button.onclick=()=>{tick();if(!button.disabled){d.close();done();}};
  }
  function gate(host,selector,content,active=()=>true){
    const b=host.querySelector(selector);
    if(!b)return;
    const view=document.createElement('button');
    view.className='mss-admin-primary';view.type='button';view.textContent='查看合同、方案及付款截图';
    b.before(view);b.hidden=true;
    let seen=false;
    b.addEventListener('click',e=>{if(!seen||!active()){e.preventDefault();e.stopImmediatePropagation();if(active())view.click();}},true);
    view.onclick=()=>{
      if(!active()||b.isConnected===false)return;
      read(host,content(),()=>{
        if(!active()||b.isConnected===false)return;
        seen=true;b.hidden=false;view.textContent='再看详情';
      });
    };
  }
  w.ContractReview={overview,read,gate};
})(window);
