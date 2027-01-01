/* 个人中心抽屉（首页左上角头像打开，取代原底部「个人中心」）；最下面是会员自己的主题配色（MemberTheme）
   头部：头像、昵称、「我的资料」（12-06 客户：不显示会员等级；12-07 先看资料再修改）、手机号；钱包余额 + 立即提现；下面是各入口（店铺资料、积分、分红、推广、消息、地址、门店、客服、公众号）
   点入口：先收起抽屉，再打开对应页面，页面返回键回到首页 */
(function (root) {
  'use strict';

  const TAG = '[DRAWER]';
  const I = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  const ICON = {
    store: I('<path d="M4 9.5l1.4-4h13.2L20 9.5"/><path d="M4 9.5h16v9.6a1 1 0 01-1 1H5a1 1 0 01-1-1V9.5z"/><path d="M9.5 20v-5.6h5V20"/>'),
    points: I('<circle cx="12" cy="12" r="8.5"/><path d="M9 9.5h4.2a2 2 0 010 4H9V9.5zM9 13.5V16"/>'),
    redeem: I('<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M4 13h16M12 9v11M12 9c-4.5 0-6-2-4.9-3.7 1.1-1.5 3.8-.4 4.9 3.7 1.1-4.1 3.8-5.2 4.9-3.7C18 7 16.5 9 12 9Z"/>'),
    dividend: I('<path d="M4 19V11M10 19V6M16 19v-6M21 19H3"/>'),
    promote: I('<circle cx="9" cy="8" r="3.4"/><path d="M3.5 19.5c0-3.1 2.5-5.5 5.5-5.5s5.5 2.4 5.5 5.5M18 8v6M15 11h6"/>'),
    msg: I('<path d="M6 15.5V10a6 6 0 0112 0v5.5l1.5 2H4.5z"/><path d="M10 20.5a2.2 2.2 0 004 0"/>'),
    address: I('<path d="M12 21s7-5.6 7-11a7 7 0 10-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>'),
    stores: I('<path d="M4 7h13l-3-3M20 17H7l3 3"/>'),
    kefu: I('<path d="M5 13v-1a7 7 0 0114 0v1"/><rect x="3.5" y="12.5" width="4" height="6" rx="1.6"/><rect x="16.5" y="12.5" width="4" height="6" rx="1.6"/><path d="M18.5 18.5c0 1.4-1.6 2.2-4.5 2.2"/>'),
    mp: I('<rect x="3.5" y="4.5" width="17" height="13" rx="2.5"/><path d="M8 21h8M12 17.5V21M8.5 10.5l2.5 2.5 4.5-4.5"/>'),
    wallet: I('<path d="M4 7.5A2.5 2.5 0 016.5 5H17v3"/><rect x="4" y="7.5" width="16" height="12" rx="2.5"/><path d="M15.5 13.5h2"/>'),
    cash: I('<path d="M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5"/><path d="M4.5 16.5v1.5a2 2 0 002 2h11a2 2 0 002-2v-1.5"/>'),
    ok: I('<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.2l2.4 2.4 4.6-4.8"/>')
  };
  /* [key, 文字, 图标底色类, 说明] */
  const ROWS = [
    ['store', '店铺资料', 'd-rose', '门店信息 · 联系方式 · 地址'],
    ['points', '我的积分', 'd-gold', ''],
    ['redeem', '积分兑换', 'd-rose', '用积分换礼品'],
    ['msg', '消息通知', 'd-purple', ''],
    ['address', '收货地址', 'd-blue', ''],
    ['kefu', '商家客服微信', 'd-green', '在店铺资料里扫码添加'],
    ['mp', '关注公众号', 'd-gold', '']
  ];
  const PROFILE_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M14.5 10h3.5M14.5 13.5h3.5"/></svg>';
  let el = null;

  function log(step, data) { console.log(TAG + ' ' + step, data === undefined ? '' : data); }
  function mine() { return root.MemberMine || {}; }
  function money(n) { return Number(n || 0).toFixed(2); }

  const PALETTE = I('<path d="M12 3.5a8.5 8.5 0 100 17c1.2 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2a1.6 1.6 0 011.2-2.7h1.8a4 4 0 004-4c0-4.1-3.8-7.4-8.3-7.4z"/><circle cx="7.6" cy="11.5" r="1.2"/><circle cx="10.2" cy="7.6" r="1.2"/><circle cx="14.6" cy="7.6" r="1.2"/>');

  function html() {
    const me = mine().ME || { name: '会员', phone: '', since: '' };
    const store = mine().store ? mine().store() : null;
    const bal = root.MemberWallet ? root.MemberWallet.balance() : 0;
    const unread = mine().unread ? mine().unread() : 0;
    const esc = root.MemberUI.esc;
    return '<div class="dw-mask" data-dw-close></div>' +
      '<aside class="dw-panel" role="dialog" aria-label="个人中心">' +
        '<section class="dw-head"><i class="dw-glow"></i>' +
          '<div class="dw-me"><span class="dw-ava">' + esc((me.name || '会员')[0]) + '</span><div><h2>' + esc(me.name) + '<button type="button" class="dw-edit" data-dw-profile>' + PROFILE_ICO + '我的资料</button></h2>' +
          '<p>' + esc(me.phone) + (me.since ? ' · 会员自 ' + esc(me.since) : '') + '</p></div></div>' +
          '<p class="dw-bind">' + ICON.ok + '已绑定门店' + (store ? '<span>' + store.name + '</span>' : '') + '</p>' +
          '<div class="dw-wallet-heading"><b>我的钱包</b><button type="button" data-dw-rules>提现规则<i></i></button></div>' +
          '<div class="dw-cards">' +
            '<button type="button" class="dw-card" data-dw="bill">' + ICON.wallet + '<span>钱包余额</span><b><small>¥</small>' + money(bal) + '</b></button>' +
            '<button type="button" class="dw-card is-cash" data-dw="withdraw">' + ICON.cash + '<span>可提现 ¥' + money(bal) + '</span><b>立即提现</b></button>' +
          '</div>' +
        '</section>' +
        '<nav class="dw-list">' + ROWS.map(function (r) {
          const dot = r[0] === 'msg' && unread ? '<em class="dw-badge">' + unread + '</em>' : '';
          return '<button type="button" class="dw-row" data-dw="' + r[0] + '"><i class="dw-ico ' + r[2] + '">' + ICON[r[0]] + '</i>' +
            '<span class="dw-txt"><b>' + r[1] + '</b>' + (r[3] ? '<small>' + r[3] + '</small>' : '') + '</span>' + dot + '<i class="dw-arrow"></i></button>';
        }).join('') + '</nav>' +
        '<nav class="dw-list dw-theme-link"><button type="button" class="dw-row" data-dw="theme"><i class="dw-ico d-purple">' + PALETTE +
          '</i><span class="dw-txt"><b>主题配色</b><small>统一配色、主页背景色</small></span><i class="dw-arrow"></i></button></nav>' +
      '</aside>';
  }

  function open() {
    el.innerHTML = html();
    el.hidden = false;
    void el.offsetWidth;
    el.classList.add('on');
    document.documentElement.classList.add('dw-lock');
    log('▶ open');
  }

  function close(then) {
    if (!el.classList.contains('on')) { if (then) then(); return; }
    el.classList.remove('on');
    document.documentElement.classList.remove('dw-lock');
    setTimeout(function () { el.hidden = true; if (then) then(); }, 280);
  }

  function go(key) {
    log('⚙ go:', key);
    const UI = root.MemberUI;
    if (key === 'theme') return root.MemberThemeSettings && root.MemberThemeSettings.open();
    if (key === 'withdraw') return root.MemberWallet && root.MemberWallet.withdraw();
    if (key === 'bill' || key === 'store') return root.openPage && root.openPage(key);
    /* 客服二维码在店铺资料里（跟着当前门店走）：打开店铺资料并定位到客服卡片 */
    if (key === 'kefu') {
      if (root.openPage) root.openPage('store');
      setTimeout(function () { const k = document.getElementById('soKefu'); if (k) { k.scrollIntoView({ behavior: 'smooth', block: 'center' }); k.classList.add('th-flash'); setTimeout(function () { k.classList.remove('th-flash'); }, 2200); } }, 120);
      return;
    }
    if (key === 'address' || key === 'mp') return mine().act && mine().act(key);
    /* 积分兑换和特价一样是独立活动页（redeem.html）：活动首页 → 礼品详情 → 选择店员 → 填写资料 → 确认兑换 → 到店核销 */
    if (key === 'redeem') { location.href = 'redeem.html'; return; }
    if (UI) UI.open(key);
  }

  /* 左滑收起 */
  function swipe() {
    let x0 = 0, dx = 0, panel = null;
    el.addEventListener('touchstart', function (e) { panel = el.querySelector('.dw-panel'); x0 = e.touches[0].clientX; dx = 0; }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      dx = Math.min(0, e.touches[0].clientX - x0);
      if (panel && dx < -6) { panel.style.transition = 'none'; panel.style.transform = 'translateX(' + dx + 'px)'; }
    }, { passive: true });
    el.addEventListener('touchend', function () {
      if (!panel) return;
      panel.style.transition = '';
      panel.style.transform = '';
      if (dx < -70) close();
    }, { passive: true });
  }

  function boot() {
    el = document.createElement('div');
    el.className = 'dw';
    el.hidden = true;
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-dw-close]')) return close();
      if (e.target.closest('[data-dw-profile]')) { if (root.MemberProfile) root.MemberProfile.open(); return; }
      if (e.target.closest('[data-dw-rules]')) return root.MemberWallet.showRules();
      const b = e.target.closest('[data-dw]');
      if (!b) return;
      const key = b.getAttribute('data-dw');
      close(function () { go(key); });
    });
    document.addEventListener('click', function (e) { if (e.target.closest('[data-drawer]')) open(); });
    swipe();
    /* 头像字与未读红点 */
    const me = mine().ME;
    const ava = document.getElementById('hmAva');
    if (me && ava) ava.textContent = me.name[0];
    const dot = document.getElementById('hmMeDot');
    if (dot && mine().unread) dot.hidden = !mine().unread();
    log('▶ boot');
  }

  /** 资料改了以后重画抽屉头部和首页头像（MemberProfile 保存时调用） */
  function refresh() {
    const me = mine().ME;
    const ava = document.getElementById('hmAva');
    if (me && ava) ava.textContent = me.name[0];
    if (el && el.classList.contains('on')) { const st = el.querySelector('.dw-panel').scrollTop; el.innerHTML = html(); el.classList.add('on'); el.querySelector('.dw-panel').scrollTop = st; }
  }

  root.MemberDrawer = { open: function () { open(); }, close: close, refresh: refresh };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
  else setTimeout(boot, 0);
})(window);
