/* 水光序幕。所有计时以可见播放时间为准，日历按门店实际开场日期。 */
(() => {
'use strict';
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
function pose(node,opacity,scale=1,dy=0){
  node.style.opacity=clamp(opacity);
  node.style.transform='translate3d(0,'+dy+'%,0) scale('+scale+')';
}
// 只展示真实报价。活动价与当前方案同价时合并揭晓，不插入虚构降价。
const firstHold=2800,priceBeat=2700;
function makeSteps(original,activityPrice,sale,copy){
  const fen=n=>Math.round(n*100);
  if(!(fen(original)>fen(activityPrice) && fen(activityPrice)>fen(sale)))return [];
  return [{at:firstHold,value:activityPrice,caption:copy.cut2}];
}
const {copyOf}=window.BeautyCopy;
function show({modes,name,slots,intro,photo,original,activityPrice,sale,extra=0,freeStart=false,introCopy,remaining,daysToStart,review,gift,artwork,giftHint,giftValue,startShot,
               onBuy,onDetail,onBrowse,round,offers=[],onGift,format,sound,reduced,startAtGrab=false}){
  if(document.querySelector('.price-drop[open]'))return;
  const copy=copyOf(introCopy);
  const dialog=document.createElement('dialog');
  dialog.className='price-drop';
  // 只在开场中转换金额单位，结算和计价仍用原来的格式与精度。
  const amount=n=>format(n).replace(/^¥/,'');
  const asYuan=n=>amount(n)+'元';
  dialog.setAttribute('aria-label',name+' · 项目优惠');
  const canSound=!reduced && original>sale && !!sound?.play && !!(window.AudioContext||window.webkitAudioContext);
  if(canSound)sound.prepare?.();
  const saved=Math.round((original-sale)*100)/100;
  // 只在当前为线上全额付款且确有额外优惠时显示再省金额。
  const savingHint=extra>0?'全额付款再省'+asYuan(extra):'比原价省 '+asYuan(saved);
  dialog.innerHTML=`
    <div class="film-bg" aria-hidden="true">${photo}</div>
    <div class="film-veil"></div>
    <div class="film-stage">
      <canvas aria-hidden="true" class="film-light" width="800" height="1230"></canvas>
      <div class="film-action">
        <div data-shot="title" aria-hidden="true">
          <b></b><small></small>
        </div>
        <div data-shot="price" aria-hidden="true">
          <span class="original-title"></span><small>原价</small><strong><span class="amount"></span><em>元</em></strong>
          <span class="film-call"></span><span class="film-hint"></span>
        </div>
        ${gift?`<div data-shot="gift">
            <div class="gift-hook"><b></b><span></span></div>
            <button type="button" class="gift-scene">
              <span class="gift-kicker">再送</span><span class="film-art">${artwork}</span>
              <span class="gift-name"></span><span class="gift-note"></span>
            </button>
          </div>`:`<div data-shot="more"><b></b><span class="more-names"></span><small></small></div>`}
        <div data-shot="count" aria-hidden="true"><b></b></div>
        <div data-shot="time"><small></small><div class="time-value"></div></div>
      </div>
    </div>
    <div class="grab-start" hidden>距离活动开始还有 <b></b> 天</div>
    <section class="film-final" hidden>
      <h2 class="grab-invite"></h2>
      <div class="grab-expired" role="status" hidden>抢单失败<span>已超时</span></div>
      <div class="film-more">
        <div class="offer-strip" role="group" aria-label="选择抢单项目"></div>
        <button type="button" class="offer-detail" disabled>
          <span class="offer-price" aria-live="polite"></span><small class="offer-slots"></small><span>查看详情 ›</span>
        </button>
      </div>
      <button type="button" class="take" disabled aria-describedby="grab-seconds">开始抢单<span class="grab-clock" id="grab-seconds" role="timer">剩 <b></b> 秒</span></button>
      <button type="button" class="retry-grab" hidden>再抢一次</button>
    </section>
    <div class="film-black" aria-hidden="true"></div>
    <div class="film-top">
      <span class="film-title"></span>
      ${canSound?'<button type="button" class="fx-toggle" aria-pressed="true" aria-label="关闭音效"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.7" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path class="fx-on" d="M16 8q4 4 0 8m3-11q7 7 0 14"/><path class="fx-off" d="m16 10 5 5m0-5-5 5"/></svg><span>音效</span></button>':''}
      ${canSound?'<button class="sound-replay" hidden aria-label="重播" title="重播">↻</button>':''}
      <button class="drop-x" autofocus aria-label="跳过开场，查看全部项目">跳过</button>
    </div>`;
  const el=s=>dialog.querySelector(s);
  const heading=el('.film-title'),bg=el('.film-bg'),dark=el('.film-black');
  const result=el('.film-final'),invite=el('.grab-invite'),take=el('.take'),replay=el('.sound-replay');
  const number=el('[data-shot=price] strong'),caption=el('[data-shot=price] small'),priceNote=el('.film-hint');
  const digits=el('.amount'),detail=el('.offer-detail'),toggle=el('.fx-toggle');
  const dial=el('[data-shot=count] b'),picture=el('.film-art');
  // 仅切换片尾当前选项，不重建片头、不重开本轮计时。
  const primary={name,photo,sale,slots,open:onDetail,buy:onBuy};
  let selected=primary;
  const tiles=(offers.length?[primary,...offers]:[]).map(offer=>{
    const button=document.createElement('button');
    button.type='button';
    button.className='film-offer';
    button.disabled=true;
    button.innerHTML='<span class="offer-thumb" aria-hidden="true">'+offer.photo+'</span><span></span>';
    button.lastElementChild.textContent=offer.name;
    button.onclick=()=>{
      if(paused||closed||leaving||selected===offer)return;
      selectOffer(offer);
    };
    el('.offer-strip').append(button);
    return {button,offer};
  });
  const actions=[take,detail,...tiles.map(t=>t.button)];
  const destination=tiles.length?'查看全部项目':'查看项目详情';
  function selectOffer(offer){
    if(selected!==offer){
      bg.innerHTML=offer.photo;
      if(!reduced)bg.firstElementChild?.animate?.([{opacity:.45},{opacity:1}],{duration:320,easing:'ease-out'});
    }
    selected=offer;
    for(const tile of tiles)tile.button.setAttribute('aria-pressed',String(tile.offer===offer));
    heading.textContent=offer.name;
    dialog.setAttribute('aria-label',offer.name+' · 项目优惠');
    detail.setAttribute('aria-label','查看'+offer.name+'详情');
    el('.offer-price').textContent='抢单价 '+asYuan(offer.sale);
    el('.offer-slots').textContent=offer.slots||'';
    showAction();
  }
  el('.original-title').textContent=name;
  invite.classList.toggle('two-lines',!!copy.readyLine);
  invite.textContent=copy.readyLine;
  const highlight=document.createElement('em');
  highlight.textContent=copy.readyAction;
  invite.append(highlight);
  // 标题和简介来自正在展示的项目，与详情及分享落地保持一致。
  const projectTitle=el('[data-shot=title] b');
  projectTitle.textContent=name;
  projectTitle.style.setProperty('--length',Math.min(12,Math.max(1,[...name].length)));
  el('[data-shot=title] small').textContent=intro;
  el('.film-call').textContent=freeStart?copy.freeInvite:copy.invite;
  // 文案加长时按可用宽度缩小字号，保留原来的动画与行距。
  const fitLine=(node,text)=>node.style.setProperty('--copy-length',Math.max(1,[...text].length));
  fitLine(invite,copy.readyLine);
  fitLine(el('.film-call'),el('.film-call').textContent);
  if(gift){
    el('.gift-hook b').textContent=copy.encore;
    fitLine(el('.gift-hook b'),copy.encore);
    el('.gift-hook span').textContent=copy.giftLine;
  }else{
    el('[data-shot=more] b').textContent=copy.more;
    fitLine(el('[data-shot=more] b'),copy.more);
    el('[data-shot=more] small').textContent=copy.moreLine;
    for(const offer of offers){
      const span=document.createElement('span');
      span.textContent=offer.name;
      el('.more-names').append(span);
    }
  }
  // 期限决定活动哪天开放，两种活动在按钮真正可用时都开始抢单计时。
  const grabMs=round.ms,expiry=el('.grab-expired'),retry=el('.retry-grab');
  const seconds=el('.grab-clock b');
  let deadline=0,timeout,pausedAt=0;
  function showAction(){
    const label=daysToStart()?'开始抢单，预告体验':'开始抢单';
    take.setAttribute('aria-label',label+'，'+selected.name+'，'+asYuan(selected.sale));
  }
  function clearRound(){
    clearTimeout(timeout);deadline=0;pausedAt=0;
    expiry.hidden=retry.hidden=true;
    invite.hidden=take.hidden=false;
    take.classList.remove('urgent');
  }
  function updateRound(){
    clearTimeout(timeout);
    if(!deadline||paused||closed||leaving)return;
    const ms=deadline-performance.now();
    if(ms<=0){
      deadline=0;
      const hadFocus=document.activeElement===take;
      invite.hidden=take.hidden=true;
      expiry.hidden=retry.hidden=false;
      if(hadFocus)retry.focus({preventScroll:true});
      return;
    }
    const left=Math.ceil(ms/1000);
    seconds.textContent=String(left);
    take.classList.toggle('urgent',left<=3);
    take.style.setProperty('--left',String(left*1000/grabMs));
    timeout=setTimeout(updateRound,Math.ceil(ms-(left-1)*1000));
  }
  function beginRound(){
    clearRound();
    take.disabled=false;
    round.until=deadline=performance.now()+grabMs;
    updateRound();
  }
  retry.onclick=()=>{
    if(paused||leaving||closed||!updateTime())return;
    beginRound();
    take.focus({preventScroll:true});
  };
  const priceWidth=Math.max(3,amount(original).length,amount(activityPrice).length,amount(sale).length);
  number.style.setProperty('--chars',priceWidth);
  if(gift){
    el('.gift-name').textContent=gift;
    el('.gift-note').textContent=(giftValue>0?'价值 '+asYuan(Math.round(giftValue*100)/100)+' · ':'')+giftHint+' ›';
    el('.gift-scene').setAttribute('aria-label',gift+'，'+giftHint+'，查看赠品详情');
    el('.gift-scene').onclick=()=>finish(onGift);
  }
  // 价格镜头与击打音效都从相同的价位序列计算。
  const drops=makeSteps(original,activityPrice,sale,copy);
  const landing=firstHold+drops.length*priceBeat,beat=1400;
  const finalLabel=amount(sale);
  dialog.style.setProperty('--digits',Math.max(3,finalLabel.length));
  const titleDuration=3300;
  const shots=[['title',titleDuration],['price',landing+4100],['beam',1520]];
  if(gift)shots.push(['gift',5100]);
  else shots.push(['more',4900]);
  const previewDays=daysToStart()>0;
  shots.push(['count',3*beat]);
  if(previewDays)shots.push(['time',3700]);
  shots.push(['rise',1800]);
  const total=shots.reduce((sum,[,ms])=>sum+ms,0);
  const rate=review?2/3:1;
  const dissolveMs=1000;
  // 先挥动，约 260 毫秒后击中。每档约 760 毫秒时放大到位。
  const strikeDelay=500;
  const cues=[];
  let offset=0;
  for(const [shot,ms] of shots){
    if(shot==='title'||shot==='beam')cues.push({kind:'wind',at:offset});
    if(shot==='price'){
      // 只为实际显示的降价档位发声，最后一击已合入揭价音效。
      drops.forEach(drop=>cues.push({kind:'jab',at:offset+drop.at+strikeDelay,hit:true}));
      cues.push({kind:'impact',at:offset+landing+strikeDelay,hit:true});
    }
    if(shot==='rise')cues.push({kind:'bell',at:offset+720});
    if(shot==='count'){
      for(let i=0;i<3;i++)cues.push({kind:'tick',at:offset+i*beat+80});
    }
    if(shot==='time'||(shot==='rise'&&!previewDays))cues.push({kind:'signal',at:offset+80},{kind:'burst',at:offset+520});
    offset+=ms;
  }

  const views=Object.fromEntries([...dialog.querySelectorAll('[data-shot]')].map(v=>[v.dataset.shot,v]));
  const paint=window.BeautyTide?.make(el('.film-light'),finalLabel);
  let frame,elapsed,last,current,ctx,ticker,dayChanged,closed=false;
  // 音效随开场时钟走。自动播放受限时不阻塞画面。
  let enabled=canSound,paused=false;
  const played=new Set();
  function syncSound(){
    if(paused || !enabled || ctx?.state!=='running' || document.hidden || closed || leaving)return;
    for(const cue of cues){
      // 只补偿击打音效的设备输出延迟，保留一段风声供浏览器调度。
      const lead=cue.hit?Math.min(.15,ctx.outputLatency||0)*rate:0;
      const delay=(elapsed-cue.at)/1000+lead;
      if(delay<0 || played.has(cue))continue;
      played.add(cue);
      if(delay<sound.lengths[cue.kind])sound.play(ctx,cue.kind,delay,rate);
    }
  }
  function showSound(){
    if(!toggle||toggle.disabled)return;
    const waiting=enabled && ctx?.state!=='running';
    toggle.classList.toggle('waiting',waiting);
    toggle.setAttribute('aria-pressed',String(enabled));
    toggle.setAttribute('aria-label',waiting?'轻触播放音效':enabled?'关闭音效':'开启音效');
    toggle.querySelector('span').textContent=waiting?'点按有声':'音效';
  }
  function silence(){
    enabled=false;
    if(ctx){
      ctx.onstatechange=null;
      ctx.close().catch(()=>{});
      ctx=null;
    }
    played.clear();
    showSound();
  }
  function resumeSound(){
    if(paused || !enabled || closed || leaving || document.hidden)return;
    if(!ctx){
      try{ctx=new (window.AudioContext||window.webkitAudioContext)();}
      catch{
        silence();toggle.disabled=true;toggle.textContent='音效不可用';
        toggle.setAttribute('aria-label','音效不可用');
        return;
      }
      const active=ctx;
      ctx.onstatechange=()=>{
        if(closed || ctx!==active)return;
        showSound();
        syncSound();
      };
    }
    showSound();
    if(ctx.state==='running')syncSound();
    else ctx.resume().catch(showSound);
  }
  function unlock(event){
    if(!enabled || ctx?.state==='running' || event.target.closest?.('button'))return;
    resumeSound();
  }
  function cleanup(){
    if(closed)return;
    closed=true;
    cancelAnimationFrame(frame);
    clearInterval(ticker);clearTimeout(timeout);
    document.removeEventListener('visibilitychange',visibility);
    document.documentElement.classList.remove('showing-film');
    silence();
    modes.detach();
    dialog.remove();
  }
  let leaving=false;
  function finish(action){
    if(closed)return;
    if(dialog.close)dialog.close();
    cleanup();
    action();
  }
  // 收尾时将整层沿竖向错开裁去，跳过、键盘退出和弱动效仍立即响应。
  function dismiss(action){
    if(leaving||closed)return;
    if(reduced||!dialog.animate||!dialog.classList.contains('ready'))return finish(action);
    leaving=true;
    const frames=Array.from({length:13},(_,index)=>{
      const u=index/12,edge=[];
      for(let i=0;i<36;i++){
        const delay=.15+.15*Math.sin(i*5.3);
        const y=(100*ease(delay,.65+delay,u)).toFixed(2)+'%';
        edge.push((i*100/36)+'% '+y,((i+1)*100/36)+'% '+y);
      }
      return {clipPath:'polygon('+edge.join(',')+',100% 100%,0 100%)',
        opacity:1-u*u,filter:'blur('+(u*5)+'px)'};
    });
    const complete=()=>finish(action);
    try{
      const animation=dialog.animate(frames,{duration:review?570:380,fill:'forwards'});
      animation.onfinish=animation.oncancel=complete;
    }catch{complete();}
  }
  function updateTime(){
    if(remaining()<=0){finish(onBrowse);return false;}
    const days=daysToStart();
    const label=views.time.querySelector('small'),value=el('.time-value');
    if(value.dataset.days!==String(days)){
      if(current==='time' && value.dataset.days!=null)dayChanged=elapsed;
      showAction();
      label.textContent=days?'距离活动开始':'活动已开始';
      views.time.classList.toggle('started',!days);
      value.innerHTML=days?`还有<b>${days}</b>天`:'';
      value.dataset.days=days;
      value.hidden=!days;
      const start=el('.grab-start');
      start.querySelector('b').textContent=days?String(days):'';
      start.hidden=!days;
    }
    return true;
  }
  function visibility(){
    last=null;
    cancelAnimationFrame(frame);
    if(document.hidden || paused){
      if(ctx?.state==='running')ctx.suspend().catch(showSound);
    }else resumeSound();
    if(!document.hidden&&!paused&&updateTime()){
      updateRound();
      if(current!=='ready')frame=requestAnimationFrame(step);
    }
  }
  function step(now){
    if(closed)return;
    if(last!=null)elapsed+=Math.max(0,now-last)*rate;
    syncSound();
    last=now;
    let t=elapsed;
    const atEnd=elapsed>=total;
    const [scene,duration]=atEnd?['ready',1]:shots.find(([,ms])=>{if(t<ms)return true;t-=ms;return false;});
    if(current!==scene){
      current=scene;dialog.dataset.frame=scene;
      if(!updateTime())return;
      if((scene==='time'||scene==='rise'||atEnd)&&result.hidden){
        result.hidden=false;
        el('.drop-x').textContent=tiles.length?'全部项目':'关闭';
        el('.drop-x').setAttribute('aria-label','关闭开场，'+destination);
        actions.forEach(button=>button.disabled=false);
        beginRound();
      }
      if(atEnd){
        dialog.classList.add('ready');
        if(replay)replay.hidden=false;
      }
    }
    const view=views[scene],left=duration-t;
    const sweeping=scene==='beam'?Math.min(ease(0,310,t),ease(0,310,left)):0;
    const transition=scene==='gift'?ease(340,0,left):
      scene==='count'?Math.max(ease(330,0,left),ease(330,0,t)):scene==='time'?ease(340,0,t):0;
    const outro=atEnd?1:scene==='rise'?clamp(t/duration):0;
    const focus=scene==='time'?ease(0,460,t):scene==='rise'?1-ease(0,830,t):0;
    const price=scene==='price',title=scene==='title';
    const nextDrop=price?drops.find(d=>d.at>t):null;
    const passed=price?drops.filter(d=>d.at<=t):[];
    const cleared=price?passed.reduce((v,d)=>v+ease(0,490,t-d.at),0)/Math.max(1,drops.length):0;
    const age=t-landing;
    const reveal=price?ease(205,805,age)*ease(0,490,left):0;
    const light=price ? .62+.055*cleared+.035*reveal : title ? .54-.14*ease(1600,duration,t):.62;
    dark.style.opacity=1-ease(80,940,elapsed);
    const originalShot=price && !passed.length && age<0;
    heading.style.opacity=originalShot?0:ease(titleDuration-300,titleDuration+400,elapsed)*(1-sweeping);
    const clear=ease(.06,.94,outro);
    bg.style.opacity=clamp(light-.03*focus-.29*sweeping-.08*transition+.38*clear);
    dialog.style.setProperty('--surface',String(1-.91*clear));
    dialog.style.setProperty('--tint',String(1-.74*clear));
    bg.style.filter='blur('+((price?2.8-.9*cleared-1.4*reveal:title?3.1-.3*ease(1600,duration,t):3.4)-2.8*ease(0,.96,outro))+'px)';
    bg.style.transform='scale('+(1.16-.16*clamp(elapsed/total)+.025*transition)+')';
    // 每次换价、倒数和切镜只计算一次退场进度，外框与所有文字共用。
    const until=price && age<0 ? (nextDrop?.at??landing)-t : scene==='count' ? beat-(t%beat) : left;
    const release=view?clamp(1-until/dissolveMs):0;
    const hold=1-ease(.08,.72,release);
    if(title || scene==='more'){
      const start=title?170:0,arrival=ease(start,start+(scene==='more'?1300:920),t);
      const headline=view.querySelector('b'),line=view.querySelector('small');
      pose(view,1,.94+.06*arrival,9*(1-arrival)-1.2*ease(950,2180,t));
      pose(headline,arrival*hold,1);
      if(scene==='more'){
        const list=el('.more-names');
        pose(list,hold);
        [...list.children].forEach((item,i)=>{
          const u=ease(780+i*320,1640+i*320,t);
          pose(item,u,1,22*(1-u));
        });
      }
      headline.style.letterSpacing=(.045+.14*(1-arrival))+'em';
      pose(line,(scene==='more'?ease(1940,2780,t):ease(start+410,start+1060,t))*hold,1,34*(1-arrival));
    }else if(price){
      const tick=passed[passed.length-1];
      const arrived=age>=0;
      view.classList.toggle('original',originalShot);
      const label=arrived?finalLabel:amount(tick?tick.value:original);
      if(digits.textContent!==label)digits.textContent=label;
      const nextCaption=arrived?(drops.length?copy.last:copy.samePrice):tick?tick.caption:'原价';
      if(caption.textContent!==nextCaption){caption.textContent=nextCaption;fitLine(caption,nextCaption)}
      const since=arrived?age:tick?t-tick.at:t;
      const emphasis=ease(0,arrived?570:320,since);
      digits.style.setProperty('--sheen',(130-160*ease(100,arrived?1400:870,since))+'%');
      caption.style.letterSpacing=(.044+.085*(1-emphasis))+'em';
      caption.style.setProperty('--lit',String(Math.sin(Math.PI*ease(0,arrived?1300:840,since))));
      caption.style.setProperty('--travel',(-60+220*ease(0,arrived?1300:840,since))+'%');
      const hint=arrived?savingHint:tick?'已降 '+asYuan(Math.round((original-tick.value)*100)/100):'';
      if(priceNote.textContent!==hint)priceNote.textContent=hint;
      // 各档读价采用同一个从水面升起的动作。原价安静停住，降价时才发力。
      const lift=ease(110,820,since),settle=Math.max(0,since-760);
      const hit=(tick||arrived)?Math.exp(-(((since-760)/91)**2)):0;
      const swing=Math.sin(settle*.023)*Math.exp(-settle/225);
      pose(view,ease(80,430,since)*hold,.18+.82*lift,31.375*(1-lift));
      pose(caption,ease(0,215,since),.94+.06*emphasis,12*(1-emphasis));
      if(arrived){
        if(!dialog.classList.contains('landed'))dialog.classList.add('landed');
        number.style.transform='translateX('+(swing*5)+'%) rotate('+(swing*-3.8)+'deg) scale('+(1+.135*hit)+')';
        pose(el('.film-call'),ease(715,1170,age),1,20*(1-ease(715,1170,age)));
        pose(priceNote,ease(965,1420,age),1,10*(1-ease(965,1420,age)));
      }else{
        pose(number,1,1+.105*hit,tick?2.8*swing:0);
        pose(priceNote,tick?ease(715,1120,since):0);
      }
    }else if(scene==='gift'){
      const revealTime=t-780,grow=ease(0,1120,revealTime);
      pose(view,hold,1);
      const hook=el('.gift-hook'),lift=ease(160,910,t);
      pose(hook,ease(0,530,t),1.06-.06*lift,125*(1-lift));
      pose(hook.querySelector('span'),ease(380,1020,t),1,17*(1-lift));
      const banner=el('.gift-kicker');
      const pop=ease(0,710,revealTime);
      pose(banner,ease(0,390,revealTime),.65+.35*pop+.05*Math.exp(-(((revealTime-690)/168)**2)),22*(1-pop));
      // 两侧字影从主字外侧展开，收回时也不穿过主字。
      const echo=ease(475,1040,revealTime)*(1-ease(1800,2470,revealTime));
      banner.style.setProperty('--echo',echo);
      banner.style.setProperty('--flare',(130-170*ease(390,1920,revealTime))+'%');
      pose(picture,ease(115,880,revealTime),.59+.41*grow,22*(1-grow)-Math.sin(t*.003)*1.8);
      pose(el('.gift-name'),ease(440,970,revealTime),.94+.06*grow,18*(1-grow));
      pose(el('.gift-note'),ease(730,1160,revealTime));
      el('.gift-scene').disabled=revealTime<330||release>.48;
    }else if(scene==='count'){
      const n=3-Math.floor(t/beat),u=(t%beat)/beat;
      if(dial.textContent!==String(n))dial.textContent=n;
      pose(dial,ease(0,.16,u)*hold,.38+.62*ease(0,.29,u)+.07*ease(.72,1,u));
    }else if(scene==='time'){
      const grow=ease(0,900,t);
      // 倒数结束即可换项目、查详情或抢单，三条路径共用剩余时间。
      pose(view,ease(0,380,t)*hold,.42+.58*grow+.045*Math.exp(-(((t-904)/130)**2)),-26);
      result.style.setProperty('--finish',1);
      take.style.transform='none';
      pose(invite,1);
      // 首次定格和跨日时给数字一次轻晃，不快进真实日历。
      const dayAge=dayChanged==null?t-870:elapsed-dayChanged;
      const pulse=dayAge>0&&dayAge<625?Math.sin(dayAge*.036)*Math.exp(-dayAge/172):0;
      const value=el('.time-value');
      value.style.transform='translateX('+pulse*5+'px) rotate('+pulse*5+'deg) scale('+(1+Math.abs(pulse)*.13)+')';
      value.style.setProperty('--sheen',(130-160*ease(845,1920,t))+'%');
    }else if(scene==='rise'||atEnd){
      const rise=previewDays?1:ease(0,.38,outro);
      result.style.setProperty('--finish',.82+.18*rise);
      pose(invite,1,.98+.02*rise,0);
      // 提示词和可点击的按钮同帧入场，只让周边水纹、背景和更多项目继续过渡。
      take.style.transform='translateY('+(1-rise)*9+'px)';
    }
    paint?.({celebrate:!previewDays,view,release,hold,clock:Math.min(elapsed,total),titleDuration,time:t,scene,landing,duration,transition,outro,focus,drops,reveal});
    if(!atEnd)frame=requestAnimationFrame(step);
  }
  function play(skipIntro=false,shot){
    clearRound();
    selectOffer(primary);
    cancelAnimationFrame(frame);
    dialog.classList.remove('ready','landed');
    el('.drop-x').textContent='跳过';
    el('.drop-x').setAttribute('aria-label','跳过开场，'+destination);
    actions.forEach(button=>button.disabled=true);
    result.hidden=true;
    if(replay)replay.hidden=true;
    current='';last=null;dayChanged=null;elapsed=reduced||saved<=0||skipIntro?total:0;
    if(shot&&!reduced&&!skipIntro&&saved>0){
      const index=shots.findIndex(([id])=>id===shot);
      if(index>=0)elapsed=shots.slice(0,index).reduce((sum,[,ms])=>sum+ms,0)+(shot==='price'?landing:0);
    }
    played.clear();
    for(const cue of cues)if(skipIntro||cue.at<elapsed)played.add(cue);
    resumeSound();
    step(performance.now());
  }
  el('.drop-x').onclick=()=>dismiss(onBrowse);
  detail.onclick=()=>dismiss(selected.open);
  take.onclick=()=>{
    if(paused||closed||leaving||take.hidden||take.disabled)return;
    // 微信后台的定时器可能被延迟。以实际点击时刻判定，过期绝不进成功页。
    if(performance.now()>=deadline){updateRound();return}
    clearTimeout(timeout);deadline=0;
    finish(remaining()>0?selected.buy:onBrowse);
  };
  dialog.oncancel=e=>{e.preventDefault();finish(onBrowse)};
  dialog.onclose=cleanup;
  if(toggle){
    // 对自动播放受限的设备，首次轻触只接续当前声音，不重放已经过去的提示。
    for(const type of ['pointerup','touchend','keydown','click'])dialog.addEventListener(type,unlock,{passive:true});
    toggle.onclick=()=>{
      if(closed||leaving)return;
      if(enabled && ctx?.state==='running'){silence();return;}
      enabled=true;
      resumeSound();
    };
    replay.onclick=()=>{
      if(closed||leaving)return;
      el('.drop-x').focus({preventScroll:true});
      play();
    };
  }
  modes.attach(dialog,{
    pause(value){
      if(paused===value)return;
      if(deadline){
        if(value){pausedAt=performance.now();clearTimeout(timeout)}
        else round.until=deadline+=performance.now()-pausedAt;
      }
      paused=value;visibility();
    },
    stop(){finish(()=>{})}
  });
  document.body.append(dialog);
  document.documentElement.classList.add('showing-film');
  if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
  document.addEventListener('visibilitychange',visibility);
  ticker=setInterval(updateTime,1000);
  play(startAtGrab,startShot);
  if(startShot==='timeout'){
    round.until=deadline=performance.now()-1;
    updateRound();
  }
}
// 这里只播放抢单反馈，订单仍由后续确认流程创建。
function grab(name,next,reduced,label,preview){
  if(document.querySelector('.grab-won'))return;
  const modal=document.createElement('dialog');
  modal.className='grab-won';
  modal.setAttribute('aria-labelledby','grab-title');
  modal.innerHTML=`<canvas width="740" height="880" aria-hidden="true"></canvas>
    <section><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30"/>
      <path d="m18 32 10 10 19-21"/></svg>
      <h2 id="grab-title" tabindex="-1" autofocus>恭喜你抢单成功</h2><p></p>
      <div class="hold-time" hidden></div>
      <button type="button" class="grab-pay"></button>
      <button type="button" class="grab-back">查看项目详情</button>
      <small></small></section>`;
  modal.querySelector('.grab-pay').textContent=label;
  modal.querySelector('small').textContent=preview?'预告体验 · 活动开始后可付款':'仅模拟抢单，尚未提交订单';
  modal.querySelector('p').textContent=name;
  document.body.append(modal);
  if(modal.showModal)modal.showModal();else modal.open=true;
  let frame;
  const finish=advance=>{
    if(!modal.isConnected)return;
    cancelAnimationFrame(frame);
    modal.close?.();
    modal.remove();
    if(advance)next();
  };
  modal.oncancel=e=>{e.preventDefault();finish(false)};
  modal.querySelector('.grab-pay').onclick=()=>finish(true);
  modal.querySelector('.grab-back').onclick=()=>finish(false);
  if(reduced)return;
  const ctx=modal.querySelector('canvas').getContext('2d');
  if(!ctx)return;
  const gold=BeautyTide.ingot(),start=performance.now();
  const pieces=Array.from({length:39},(_,i)=>({
    x:20+i*271%700,phase:i*2.39,size:24+(i*47%55),delay:31*i
  }));
  function rain(now){
    ctx.clearRect(0,0,740,880);
    for(const p of pieces){
      const u=(now-start-p.delay)/1190;
      if(u<0||u>=1)continue;
      const x=p.x+40*Math.sin(u*5+p.phase),y=-40+1000*u*u;
      const w=p.size;
      ctx.save();ctx.translate(x,y);ctx.rotate(.7*Math.sin(p.phase+u*6));
      ctx.scale(.72+.28*Math.cos(u*12+p.phase),1);
      ctx.globalAlpha=ease(0,95,y)*ease(880,805,y)*(1-.97*ease(364,267,Math.abs(x-370))*ease(347,168,Math.abs(y-440)));
      ctx.drawImage(gold,-w/2,-w*.375,w,w*.75);
      ctx.restore();
    }
    if(now-start<2450)frame=requestAnimationFrame(rain);
  }
  frame=requestAnimationFrame(rain);
}
window.BeautyIntro={show,grab};
})();
