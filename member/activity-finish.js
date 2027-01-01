(function(root){
  const pages={sign:'sign.html?invite=friend',gift:'gift.html',draw:'index.html?frame=0&activity=lottery#draw',presale:'presale.html',special:'special.html',beauty:'beauty.html',redeem:'redeem.html'};
  let timer;
  function sheet(title,copy){
    const d=document.createElement('dialog');
    d.className='reward-invite';
    d.innerHTML='<button type="button" data-dismiss aria-label="关闭">×</button><div class="ri-banner"><img src="assets/draw/giftbox.png" alt=""></div><h2></h2><p></p><button type="button" class="ri-primary"></button>';
    d.querySelector('h2').textContent=title;
    d.querySelector('p').textContent=copy;
    document.body.append(d);
    d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-dismiss]'))d.close()});
    d.onclose=()=>d.remove();
    return d;
  }
  function finish(kind,amount,order,link){
    clearTimeout(timer);
    const start=location.href;
    const cancel=()=>clearTimeout(timer);
    document.addEventListener('pointerdown',cancel,{once:true,capture:true});
    timer=setTimeout(()=>{
      document.removeEventListener('pointerdown',cancel,true);
      if(start!==location.href||document.querySelector('dialog[open]')||document.hidden)return;
      const copy=amount>0?'好友通过分享完成有效参与后，预计可得 ¥'+Number(amount).toFixed(2)+' 佣金。':'把活动分享给好友，一起参与。';
      const d=sheet('分享给好友',copy);
      const url=new URL(link||pages[kind],location.href).href;
      const btn=d.querySelector('.ri-primary');
      btn.textContent='转发给好友';
      const nav=document.createElement('nav');
      nav.innerHTML='<a href="index.html#home">返回主页</a><button type="button">查看活动订单</button>';
      nav.querySelector('button').onclick=()=>{d.close();if(order)order();else location.href='index.html#records'};
      d.append(nav);
      btn.onclick=async()=>{
        try{
          if(navigator.share){await navigator.share({title:'妮采会员活动',url});btn.textContent='已完成分享'}
          else{await navigator.clipboard.writeText(url);btn.textContent='已复制链接，去微信分享'}
        }catch(e){
          if(e.name==='AbortError')return;
          if(!d.querySelector('input')){
            const input=document.createElement('input');input.readOnly=true;input.value=url;btn.before(input);input.select();btn.textContent='长按复制活动链接';
          }
        }
      };
      d.showModal();
    },1450);
  }
  function presale(title,amount){
    if(document.querySelector('dialog[open]'))return;
    const d=sheet(title,'预售好礼已备好'+(amount?' · 转发奖励 ¥'+amount:''));
    d.classList.add('presale-ticket');
    d.querySelector('.ri-banner').innerHTML='<span>门店专享 · 限时预售</span><img alt="预售礼盒" src="assets/draw/real/giftbox.png">';
    const b=d.querySelector('.ri-primary');
    b.textContent='查看预售活动';b.onclick=()=>d.close();
    d.showModal();
  }
  root.ActivityFinish={finish,presale};
})(window);