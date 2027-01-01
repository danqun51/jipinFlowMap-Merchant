/* 首页签到弹窗：一进首页弹出「今日签到礼已备好」，点「立即签到」进签到页（sign.html）
   关掉后弹窗缩小飞进右下角的悬浮「签到」按钮；点悬浮按钮进签到页（带日历），弹窗「立即签到」进签到页直接出题（?go=1）
   本次会话点过「立即签到」或从签到页回来，就不再自动弹；奖励与连签天数为演示数据，接入后取签到接口
   签完右下角入口变成「已签到」（点了去签到页看日历），首页和「我的查询记录」都显示；MemberSignPop.reset() 清掉今天的状态重新体验 */
(function (root) {
  'use strict';

  const TAG = '[SIGN_POP]';
  const KEY = 'nicai_sign_pop_went';
  const DEMO = { streak: 2, point: 30, cash: 0.19 };   // 和签到页演示数据一致（一级会员 30 积分 + ¥0.19）
  let mask = null;
  let fab = null;

  function log(step, data) { console.log(TAG + ' ' + step, data === undefined ? '' : data); }

  function open() {
    const page = document.documentElement.dataset.page;
    if (mask || page === 'pageTheme' || page === 'pageDraw') return;
    mask = document.createElement('div');
    mask.className = 'sp-mask';
    mask.innerHTML = root.MemberSignCard.html({ ...DEMO, home: true });
    document.body.appendChild(mask);
    mask.addEventListener('click', function (e) {
      if (e.target.closest('[data-sp-go]')) { try { sessionStorage.setItem(KEY, '1'); } catch (err) { /* 无痕模式 */ } log('▶ go sign'); return; }
      if (e.target.closest('[data-sp-close]') || e.target === mask) close();
    });
    log('▶ open');
  }

  /** 关闭：卡片缩小飞向悬浮按钮，按钮弹一下，提示「在这里还能打开」 */
  function close() {
    if (!mask) return;
    const box = mask.querySelector('.sp-box');
    const m = mask;
    mask = null;
    m.classList.add('out');
    const a = box.getBoundingClientRect();
    const b = fab ? fab.getBoundingClientRect() : null;
    if (b && box.animate) {
      const dx = (b.left + b.width / 2) - (a.left + a.width / 2);
      const dy = (b.top + b.height / 2) - (a.top + a.height / 2);
      box.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.08)', opacity: .2 }],
        { duration: 460, easing: 'cubic-bezier(.55,0,.75,.35)', fill: 'forwards' });
      setTimeout(function () { fab.classList.remove('hit'); void fab.offsetWidth; fab.classList.add('hit'); }, 420);
    }
    setTimeout(function () { m.remove(); }, 480);
    log('⚙ close');
  }

  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2L18.5 8"/></svg>';
  function makeFab() {
    fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'sp-fab';
    fab.setAttribute('aria-label', '每日签到');
    fab.innerHTML = '<i class="sp-fab-ring"></i><span class="sp-fab-in"><img src="assets/draw/coin.png" alt=""></span><b>签到</b><em>+' + DEMO.point + '</em>';
    fab.addEventListener('click', function () {
      /* 12-06 客户：右下角入口打开的是签到页本身（带日历日期），自己点「立即签到」；弹窗里的「立即签到」才直接出题 */
      location.href = 'sign.html';
    });
    document.body.appendChild(fab);
  }
  /** 已签：入口留着，改成「已签到」 */
  function fabDone() {
    if (!fab) return;
    fab.classList.add('is-done');
    fab.setAttribute('aria-label', '今日已签到，查看签到日历');
    fab.innerHTML = '<span class="sp-fab-in">' + CHECK + '</span><b>已签到</b>';
  }
  /** 重新体验：清掉今天的签到状态，入口恢复成「签到」，回首页弹出签到弹窗 */
  function reset() {
    try { ['nicai_signed_today', 'nicai_sign_toast', KEY].forEach(function (k) { sessionStorage.removeItem(k); }); } catch (err) { /* 无痕模式 */ }
    if (mask) { mask.remove(); mask = null; }
    if (fab) fab.remove();
    makeFab();
    if (root.goHome) root.goHome();
    setTimeout(open, 350);
    log('↺ reset');
  }

  function boot() {
    const home = document.getElementById('pageHome');
    if (!home) return;
    makeFab();
    /* 滑动时悬浮按钮收到屏幕边上，停下再出来，不挡内容 */
    let idle = null;
    window.addEventListener('scroll', function () {
      if (!fab) return;
      fab.classList.add('tuck');
      clearTimeout(idle);
      idle = setTimeout(function () { if (fab) fab.classList.remove('tuck'); }, 650);
    }, { passive: true });
    let went = false;
    try { went = sessionStorage.getItem(KEY) === '1'; } catch (err) { /* 无痕模式 */ }
    const back = /sign\.html/.test(document.referrer);
    if (signed()) { done(); return; }
    const preview = new URLSearchParams(location.search).get('themePreview') === '1';
    /* 链接直达别的页面（火热活动里点「幸运抽奖」→ index.html#draw 等）不弹签到，只有落在首页才弹（12-09 客户：每次打开抽奖都弹签到） */
    const deepLink = location.hash.length > 1 && location.hash !== '#home';
    if (!went && !back && !preview && !deepLink) setTimeout(function(){
      if (document.getElementById('pageHome')?.offsetWidth) open();
    },450);
    document.addEventListener('member:page', function (event) {
      if (event.detail !== 'pageTheme' && event.detail !== 'pageDraw') return;
      if (mask) { mask.remove(); mask = null; }
      if (event.detail === 'pageDraw') {
        document.querySelectorAll('.sp-mask.out').forEach(function (closing) { closing.remove(); });
      }
    });
    /* 从签到页后退回来时浏览器可能直接复用旧页面（不重新执行脚本）：再查一次是否已签 */
    window.addEventListener('pageshow', function () { if (signed()) done(); });
    log('▶ boot', { auto: !went && !back });
  }

  /** 签到页签到成功后写入 sessionStorage（sign.js finishSign） */
  function signed() {
    try { return sessionStorage.getItem('nicai_signed_today'); } catch (err) { return null; }
  }

  /** 今天已签：不弹窗、右下角入口变「已签到」；刚签完回来提示一次奖励 */
  function done() {
    if (mask) { mask.remove(); mask = null; }
    fabDone();
    let gain = null;
    try {
      gain = JSON.parse(signed());
      if (sessionStorage.getItem('nicai_sign_toast') !== '1') gain = null;
      sessionStorage.removeItem('nicai_sign_toast');
    } catch (err) { gain = null; }
    if (gain) {
      const parts = [];
      if (gain.point) parts.push('+' + gain.point + ' 积分');
      if (gain.cash) parts.push('+¥' + Number(gain.cash).toFixed(2));
      const t = document.createElement('div');
      t.className = 'sp-done';
      t.innerHTML = '<i></i><b>今日已签到</b>' + (parts.length ? '<span>' + parts.join('　') + ' 已到账</span>' : '');
      document.body.appendChild(t);
      setTimeout(function () { t.classList.add('out'); }, 2400);
      setTimeout(function () { t.remove(); }, 2900);
    }
    log('✓ signed today, entry hidden');
  }

  root.MemberSignPop = { open: open, close: close, reset: reset };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
