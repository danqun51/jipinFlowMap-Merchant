/* 同一浏览器的活动预览，分享链接仍走原有演示，不外发门店草稿。 */
(function(){
  const block=document.querySelector('[data-block="beauty"]');
  if(!block)return;
  const selector='.bt-hero,.bt-win,.hm-mini,.gm-btn,.more,.g-act-detail';
  const text=(el,value)=>{el.textContent=value};
  const find=s=>block.querySelector(s);
  const hero=find('.bt-hero');
  const photo=hero.querySelector('.bt-disc img');
  const defaultPhoto=photo.src;
  photo.addEventListener('error',()=>{if(photo.src!==defaultPhoto)photo.src=defaultPhoto});
  const original=new Map();
  const replace=(s,value)=>{
    const el=find(s);
    if(!el)return;
    if(!original.has(el))original.set(el,el.innerHTML);
    text(el,value);
  };
  const {priceOf,memberOrder,quotaText}=BeautyStore;
  function refresh(){
    for(const [el,html] of original)el.innerHTML=html;
    const c=BeautyStore.active();
    photo.src=c?.item.cover || defaultPhoto;
    const availability=quotaText(c,memberOrder(c));
    const short=availability.replace('剩余名额 ','剩余 ').replace(' / ','/');
    if(availability)replace('.gm-quota',availability);
    if(!c){
      replace('.bt-tag','会员专享 · '+short);
      return;
    }
    const {label,prefix,price,from}=priceOf(c);
    if(!label)return;
    const today=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
    const tag=c.end?(today<c.start?'限时活动 · 预售中':'限时活动'):'长期活动';
    const status=tag.endsWith('预售中')?'预售中':tag;
    replace('.bt-tag',availability?status+' · '+short:'会员专享 · '+tag);
    replace('.bt-copy p',String(c.name).slice(0,12));
    const desc=find('.bt-copy p');
    desc.append(document.createElement('br'),prefix);
    const amount=document.createElement('b');text(amount,price);desc.append(amount);
    replace('.duo-tag',tag);
    replace('.hm-mini small',availability?label+' · '+short:label);
    replace('.bw-tag',availability?status+' · '+short:tag);
    replace('.bw-tease',c.name+' · '+price+(from?' 起':''));
    replace('.gm-info h3',c.name);
    replace('.gm-line s','¥'+(Number(c.item.price)*(c.item.priceIsTotal||c.item.kind==='technical'?1:c.item.count)).toFixed(2));
    replace('.gm-line b',price+(from?' 起':''));
    if(!availability)replace('.gm-quota',tag);
    replace('.gift-tip',c.activity);
  }
  refresh();
  window.addEventListener('pageshow',refresh);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  function refreshAtMidnight(){
    const day=86400000;
    setTimeout(()=>{refresh();refreshAtMidnight()},day-(Date.now()+8*3600000)%day+100);
  }
  refreshAtMidnight();
  window.addEventListener('storage',e=>{if(!e.key||e.key===BeautyStore.storageKey)refresh()});
  block.addEventListener('click',event=>{
    if(event.target===block && hero.offsetWidth){
      hero.click();
      return;
    }
    if(!event.target.closest(selector))return;
    const project=BeautyStore.active();
    if(!project)return;
    event.preventDefault();
    event.stopPropagation();
    BeautyStore.openHomeProject(project);
  },true);
})();
