/* 会员礼门店位置。沿用活动的演示门店，不调用位置接口。 */
(function () {
  'use strict';
  const branch = '白云旗舰店';
  const region = '广东省广州市白云区';
  const street = '谢家庄和邱七巷 8 号';
  const address = region + street;
  const pin = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 23C9.8 20 3 14 3 10a9 9 0 1 1 18 0c0 4-6.8 10-9 13Z"/><circle cx="12" cy="10" r="3.4" fill="#632442"/></svg>';
  const dialog = document.createElement('dialog');
  dialog.className = 'gift-map';
  dialog.setAttribute('aria-labelledby','gmTitle');
  dialog.innerHTML = `
    <header><h2 id="gmTitle"><i>${pin}</i>门店地址</h2>
      <button class="gm-close" type="button" aria-label="关闭地图">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>
    </header>
    <div class="gm-plan">
      <svg class="gm-drawing" viewBox="0 0 340 148" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="340" height="148" fill="#573451"/>
        <path d="M-8 119C80 85 129 151 235 113S303 95 353 97" fill="none" stroke="#977185" stroke-width="16"/>
        <g fill="#66405d">
          <rect x="12" y="9" width="53" height="22" rx="4"/><rect x="85" y="8" width="27" height="24" rx="4"/>
          <rect x="263" y="50" width="56" height="18" rx="4"/><rect x="92" y="54" width="15" height="16" rx="3"/>
          <rect x="129" y="85" width="33" height="19" rx="4"/><rect x="182" y="89" width="34" height="18" rx="4"/>
        </g>
        <g fill="#765366"><rect x="245" y="7" width="83" height="26" rx="7"/><rect x="7" y="52" width="53" height="44" rx="8"/></g>
        <g stroke="#c9a3ac" stroke-opacity=".54" fill="none">
          <path stroke-width="9" d="M0 42H340M0 78H340M76 0V150M170 0V150M245 0V150"/>
          <path stroke-width="5" d="M127 -5L104 157M219 -8L236 158M-5 131H76"/>
        </g>
      </svg>
      <span class="gm-marker"><b>${branch}</b>${pin}</span><small>位置示意</small>
    </div>
    <div class="gm-address"><small>广东省 · 广州市 · 白云区</small><strong>${street}</strong>
      <p><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="5" y="3" width="14" height="15" rx="4"/><path d="M5 11h14M9 18l-3 3m9-3 3 3M9 14.5h.1m5.9 0h.1"/></svg>地铁 3 号线同和站 B 口，步行 600 米</p>
    </div>
    <div class="gm-actions">
      <button type="button" class="gm-copy" aria-live="polite">复制地址</button>
      <button type="button" class="gm-nav"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="m3 10 18-7-7 18-3-8Z"/></svg>导航到店</button>
    </div>
    <div class="gm-feedback" role="status" hidden></div>`;
  document.body.appendChild(dialog);
  const copy = dialog.querySelector('.gm-copy');
  const feedback = dialog.querySelector('.gm-feedback');
  const manual = document.createElement('input');
  manual.readOnly = true;
  manual.value = address;
  manual.setAttribute('aria-label','完整地址');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let timer, motion, drag;
  function slide(from, to, duration, done) {
    if (motion) { motion.cancel(); motion = null; }
    dialog.style.transform = '';
    if (!duration || reduced.matches || !dialog.animate) {
      if (done) done();
      return;
    }
    motion = dialog.animate([{transform:'translateY('+from+'px)'},{transform:'translateY('+to+'px)'}],
      {duration, easing:to ? 'cubic-bezier(.32,0,.7,.4)' : 'cubic-bezier(.18,.8,.22,1)'});
    motion.onfinish = () => { motion = null; if (done) done(); };
  }
  function open() {
    if (dialog.open) return;
    feedback.hidden = true;
    copy.textContent = '复制地址';
    dialog.showModal();
    dialog.scrollTop = 0;
    slide(dialog.offsetHeight,0,310);
  }
  function close() {
    if (!dialog.open || dialog.classList.contains('gm-closing')) return;
    drag = null;
    const transform = getComputedStyle(dialog).transform;
    const offset = transform==='none' ? 0 : new DOMMatrixReadOnly(transform).m42;
    const height = dialog.offsetHeight;
    dialog.classList.add('gm-closing');
    slide(offset,height,185,()=>{
      dialog.close();
      dialog.classList.remove('gm-closing');
    });
  }
  dialog.addEventListener('cancel', e=>{e.preventDefault();close();});
  // 从顶部把手、标题或地图下拉。短距离松手时回弹，保留抽屉中的状态。
  dialog.addEventListener('pointerdown', e=>{
    if (!e.isPrimary || e.button!==0 || drag || dialog.classList.contains('gm-closing')) return;
    if (e.target.closest('button') || !e.target.closest('header,.gm-plan')) return;
    if (motion) { motion.cancel(); motion = null; }
    drag = {id:e.pointerId, y:e.clientY, start:e.timeStamp, distance:0};
    dialog.setPointerCapture(e.pointerId);
  });
  // 消费抽屉拖动手势，避免快速下滑被浏览器当作页面惯性滚动。
  dialog.addEventListener('touchmove', e=>{
    if (drag && e.cancelable && e.touches.length===1) e.preventDefault();
  }, {passive:false});
  dialog.addEventListener('pointermove', e=>{
    if (!drag || drag.id!==e.pointerId) return;
    drag.distance = Math.max(0,e.clientY-drag.y);
    dialog.style.transform = 'translateY('+drag.distance+'px)';
  });
  function release(e) {
    if (!drag || drag.id!==e.pointerId) return;
    const {distance,start} = drag;
    drag = null;
    const fling = distance>34 && distance/Math.max(1,e.timeStamp-start)>.55;
    if (e.type==='pointerup' && (distance>dialog.offsetHeight*.23 || fling)) close();
    else slide(distance,0,200);
  }
  dialog.addEventListener('pointerup',release);
  dialog.addEventListener('pointercancel',release);
  dialog.addEventListener('lostpointercapture',release);
  dialog.querySelector('.gm-close').onclick = close;
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) close();
  });
  copy.onclick = async () => {
    let ok = false;
    feedback.hidden = true;
    try {
      await navigator.clipboard.writeText(address);
      ok = true;
    } catch (_) {
      if (!dialog.open) return;
      feedback.hidden = false;
      feedback.textContent = '请长按复制完整地址';
      feedback.appendChild(manual);
      manual.select();
      try { ok = document.execCommand('copy'); } catch (_) {}
    }
    if (ok) {
      feedback.hidden = true;
      copy.textContent = '已复制';
      copy.focus({preventScroll:true});
      clearTimeout(timer);
      timer = setTimeout(()=>{copy.textContent='复制地址';},1800);
    }
  };
  dialog.querySelector('.gm-nav').onclick = () => {
    feedback.hidden = false;
    feedback.textContent = '模拟导航已开启 · 目的地为' + branch;
  };
  window.GiftMap = {open};
})();
