/* 首页钱包条（签到卡下）：可提现余额 + 近30天进账 + 滚动「新进账」；「立即提现」在首页直接弹提现，点其它地方进「我的佣金记录」
   目的（客户 12-03）：让会员一眼知道「这里有钱」和「钱是分享来的」。余额来自 MemberWallet，进账来自 MemberBillData */
(function (root) {
  'use strict';

  const TAG = '[WALLET_HOME]';
  const D = root.MemberBillData;
  const COIN = 'assets/reward/coin.png';
  let el = null;
  let timer = null;

  function log(step, data) { console.log(TAG + ' ' + step, data === undefined ? '' : data); }
  function money(n) { return '¥' + Number(n || 0).toFixed(2); }

  function render() {
    const W = root.MemberWallet;
    if (!el || !W || !D) return;
    const inc = D.income(D.INITIAL, '30d');
    const feed = D.feed(D.INITIAL, 3);
    el.innerHTML = '<div class="ws-top"><img src="' + COIN + '" alt="">' +
      '<div class="ws-main"><span>我的钱包 · 可提现</span><b><small>¥</small>' + W.balance().toFixed(2) + '</b></div>' +
      '<div class="ws-side"><span>近30天 +' + money(inc.total) + '</span><button type="button" class="ws-cash">立即提现</button></div></div>' +
      (feed.length ? '<p class="ws-feed"><i>新进账</i><span class="ws-line"></span></p>' : '');
    log('⚙ render:', { balance: W.balance(), income30: inc.total, feed: feed.length });
    rotate(feed);
  }

  /** 新进账逐条滚动 */
  function rotate(feed) {
    if (timer) clearInterval(timer);
    const line = el.querySelector('.ws-line');
    if (!line) return;
    let i = 0;
    const show = function () {
      const f = feed[i % feed.length];
      line.classList.remove('in');
      void line.offsetWidth;
      line.innerHTML = f.text + '，你得 <b>+' + money(f.amount) + '</b>';
      line.classList.add('in');
      i += 1;
    };
    show();
    if (feed.length > 1) timer = setInterval(show, 3500);
  }

  function boot() {
    el = document.getElementById('walletStrip');
    if (!el) return;
    document.addEventListener('member:wallet', render);
    /* 捕获阶段拦下「立即提现」，不让首页路由把它当成钱包条点击 */
    el.addEventListener('click', function (e) {
      if (!e.target.closest('.ws-cash')) return;
      e.preventDefault();
      e.stopPropagation();
      log('▶ withdraw from home');
      if (root.MemberWallet) root.MemberWallet.withdraw();
    }, true);
    render();
    log('▶ boot');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
