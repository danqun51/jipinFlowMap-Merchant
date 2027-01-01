/* 我的钱包：余额 → 提现（整页 #pageWithdraw：到账账户 / 金额 / 确认 / 提交成功）→ 提现记录（处理中 / 已到账 / 已退回，含提现后余额）
   收支明细跳「我的钱包」（原我的账单）；本页标题「提现」；数据 member-wallet-data.js，骨架 member-ui.js */
(function (root) {
  'use strict';

  const TAG = '[WALLET]';
  const D = root.MemberWalletData;
  const UI = root.MemberUI;
  const STATE_TAG = { pending: ['处理中', 'is-wait'], paid: ['已到账', 'is-ok'], returned: ['已退款', 'is-bad'] };
  /* 12-05：筛选按提现方式和退款分；列表里不再重复标「已到账」，处理中、已退款照常标出 */
  const FILTERS = [['all', '全部'], ['auto', '自动提现'], ['manual', '手动提现'], ['returned', '已退款']];
  function pick(list) { return list.filter(function (x) { return filter === 'all' || (filter === 'returned' ? x.state === 'returned' : x.mode === filter); }); }
  const TODAY = '2026-12-03';
  let w = null;
  let seq = 19;
  let filter = 'all';

  function log(step, data) { console.log(TAG + ' ' + step, data === undefined ? '' : data); }

  function rowHtml(x) {
    const t = STATE_TAG[x.state];
    return '<button type="button" class="mu-row" data-tx="' + x.no + '"><i class="mu-ico round">' + (x.mode === 'auto' ? '自' : '提') + '</i>' +
      '<span class="mu-main"><b>提现到微信零钱' + (x.state === 'paid' ? '' : ' <em class="mu-tag ' + t[1] + '">' + t[0] + '</em>') + '</b><small>' + x.at + ' · 提现后余额 ' + UI.money(x.after) + '</small></span>' +
      '<span class="mu-end"><b>-' + UI.money(x.amount) + '</b>' + (x.mode === 'auto' ? '自动' : '手动') + '</span></button>';
  }

  function render(body) {
    const s = D.summary(w, TODAY);
    const list = pick(D.query(w, 'all'));
    body.innerHTML =
      '<section class="mu-hero"><button type="button" class="wd-hero-rule" data-do="rules">提现规则</button><span>可提现余额</span><b><small>¥</small>' + w.balance.toFixed(2) + '</b>' +
        '<div class="mu-hero-row"><p>处理中<b>' + UI.money(s.pending) + '</b></p><p>累计提现<b>' + UI.money(s.paid) + '</b></p></div>' +
        '<div class="mu-hero-btns"><button type="button" data-do="withdraw">立即提现</button><button type="button" class="ghost" data-do="bill">收支明细</button></div></section>' +
      '<section class="mu-list"><div class="mu-row"><span class="mu-main"><b>自动提现</b><small>余额满 ' + UI.money(w.auto.threshold) + ' 自动提到微信零钱</small></span>' +
        '<button type="button" class="mu-switch' + (w.auto.on ? ' on' : '') + '" data-do="auto" aria-label="自动提现"></button></div></section>' +
      '<div class="mu-chips">' + FILTERS.map(function (x) { return '<button type="button" data-filter="' + x[0] + '" class="' + (x[0] === filter ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      (list.length ? '<section class="mu-list">' + list.map(rowHtml).join('') + '</section>' : '<p class="mu-empty">没有这类提现记录</p>') +
      '<p class="mu-note">佣金、分红、推广奖励和积分转换都会进入余额。单笔最少 ¥' + D.MIN + '，每天最多 ¥' + D.DAILY_MAX + '，一般 2 小时内到账。</p>';
  }

  /** 通知「我的钱包」页头和首页钱包条刷新余额 */
  function changed() { document.dispatchEvent(new CustomEvent('member:wallet')); }

  /* ---------- 提现页（整页，不用弹层）：到账账户 → 金额 → 确认 → 提交成功 ---------- */
  const WX = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9.2 4.5C5.2 4.5 2 7.2 2 10.5c0 1.9 1 3.6 2.7 4.7l-.7 2.1 2.5-1.3c.8.2 1.7.4 2.7.4h.4a5.6 5.6 0 01-.2-1.5c0-3.4 3.3-6.1 7.3-6.1h.4C16.4 6.2 13.1 4.5 9.2 4.5zM6.8 8.3a1 1 0 110 2 1 1 0 010-2zm4.9 0a1 1 0 110 2 1 1 0 010-2z"/><path d="M22 14.8c0-2.8-2.7-5-6-5s-6 2.2-6 5 2.7 5 6 5c.7 0 1.4-.1 2-.3l2 1-.5-1.7c1.5-.9 2.5-2.3 2.5-4zm-8-.9a.9.9 0 110-1.8.9.9 0 010 1.8zm4 0a.9.9 0 110-1.8.9.9 0 010 1.8z"/></svg>';
  const QUICK = [10, 50, 100];
  let wd = { amount: '', done: null };

  function wdError(v) { return v === '' ? '' : D.check(w, v, TODAY); }

  function showRules() {
    UI.sheet('<h3>提现规则</h3>' +
      '<section class="mu-card"><dl class="mu-dl">' +
      '<dt>单笔最少</dt><dd>¥' + D.MIN + '</dd><dt>每日上限</dt><dd>¥' + D.DAILY_MAX + '</dd>' +
      '<dt>到账账户</dt><dd>微信零钱</dd><dt>预计到账</dt><dd>2 小时内</dd></dl></section>' +
      '<p class="mu-note">申请金额不能超过可提现余额和当天剩余额度。提交后由门店审核打款，可在「提现记录」查看进度和退回原因。</p>' +
      '<button type="button" class="mu-btn" data-close>我知道了</button>');
  }

  function withdrawHtml() {
    if (wd.done) {
      const r = wd.done;
      return '<section class="wd-ok"><i class="wd-ok-ico"></i><h2>提现申请已提交</h2><b class="wd-ok-amt"><small>¥</small>' + r.amount.toFixed(2) + '</b>' +
        '<p>到账账户：微信零钱 · 预计 2 小时内到账</p>' +
        '<ol class="wd-steps"><li class="on"><i></i><b>提交申请</b><span>' + r.at.slice(5) + '</span></li><li class="cur"><i></i><b>处理中</b><span>门店审核打款</span></li><li><i></i><b>到账微信零钱</b><span>预计 2 小时内</span></li></ol>' +
        '<div class="wd-ok-row"><span>提现编号</span><b>' + r.no + '</b></div><div class="wd-ok-row"><span>提现后余额</span><b>' + UI.money(r.after) + '</b></div></section>' +
        '<div class="wd-btns"><button type="button" class="ghost" data-wd="records">查看提现记录</button><button type="button" data-wd="finish">完成</button></div>';
    }
    const s = D.summary(w, TODAY);
    const err = wdError(wd.amount);
    const ok = wd.amount !== '' && !err;
    return '<button type="button" class="wd-link wd-rule-entry" data-wd="rules"><span>提现规则</span><small>查看额度及到账说明</small><i class="mu-arrow"></i></button>' +
      '<section class="wd-card wd-to"><i class="wd-wx">' + WX + '</i><div><span>到账账户</span><b>微信零钱</b><small>王妮 · 已实名认证</small></div><em>2 小时内到账</em></section>' +
      '<section class="wd-card">' +
        '<p class="wd-label">提现金额</p>' +
        '<label class="wd-input' + (err ? ' is-err' : '') + '"><small>¥</small><input type="text" inputmode="decimal" data-wd-amt placeholder="0.00" value="' + UI.esc(wd.amount) + '" aria-label="提现金额"></label>' +
        '<p class="wd-meta">' + (err ? '<span class="wd-err">' + err + '</span>' : '<span>可提现余额 <b>' + UI.money(w.balance) + '</b></span>') + '<button type="button" data-wd="all">全部提现</button></p>' +
        '<div class="wd-quick">' + QUICK.map(function (n) {
          return '<button type="button" data-wd-quick="' + n + '"' + (n > w.balance ? ' disabled' : '') + (Number(wd.amount) === n ? ' class="on"' : '') + '>¥' + n + '</button>';
        }).join('') + '<button type="button" data-wd="all"' + (wd.amount !== '' && Number(wd.amount) === w.balance ? ' class="on"' : '') + '>全部</button></div>' +
      '</section>' +
      '<button type="button" class="wd-submit" data-wd="submit"' + (ok ? '' : ' disabled') + '>确认提现' + (ok ? ' ¥' + Number(wd.amount).toFixed(2) : '') + '</button>' +
      '<section class="wd-card wd-rules"><div><span>单笔最少</span><b>¥' + D.MIN + '</b></div><div><span>每天最多</span><b>¥' + D.DAILY_MAX + '</b></div><div><span>今日已提</span><b>' + UI.money(s.todayOut) + '</b></div></section>' +
      '<button type="button" class="wd-link" data-wd="records"><span>提现记录</span><small>处理中 ' + UI.money(s.pending) + '</small><i class="mu-arrow"></i></button>' +
      '<p class="mu-note">佣金、分红、推广奖励和积分转换都会进入余额，提现到账后可在微信「零钱明细」里查看。</p>';
  }

  function syncWithdraw(body) {
    const err = wdError(wd.amount);
    const ok = wd.amount !== '' && !err;
    body.querySelector('.wd-input').classList.toggle('is-err', !!err);
    body.querySelector('.wd-meta').innerHTML = (err ? '<span class="wd-err">' + err + '</span>' : '<span>可提现余额 <b>' + UI.money(w.balance) + '</b></span>') + '<button type="button" data-wd="all">全部提现</button>';
    const btn = body.querySelector('.wd-submit');
    btn.disabled = !ok;
    btn.textContent = '确认提现' + (ok ? ' ¥' + Number(wd.amount).toFixed(2) : '');
    body.querySelectorAll('[data-wd-quick]').forEach(function (q) { q.classList.toggle('on', wd.amount !== '' && Number(wd.amount) === Number(q.getAttribute('data-wd-quick'))); });
  }

  function bindWithdraw(body) {
    const rules = body.querySelector('[data-wd="rules"]');
    if (rules) rules.addEventListener('click', showRules);
    const input = body.querySelector('[data-wd-amt]');
    /* 输入时只更新提示、按钮和快捷金额，不重画整页（重画会让手机键盘收起） */
    if (input) input.addEventListener('input', function () {
      let v = input.value.replace(/[^\d.]/g, '');
      const dot = v.indexOf('.');
      if (dot >= 0) v = v.slice(0, dot + 1) + v.slice(dot + 1).replace(/\./g, '').slice(0, 2);
      if (v !== input.value) input.value = v;
      wd.amount = v;
      syncWithdraw(body);
    });
    UI.on(body, {
      'wd-quick': function (v) { wd.amount = String(v); UI.refresh('withdraw'); },
      wd: function (v) {
        if (v === 'all') { wd.amount = w.balance.toFixed(2); UI.refresh('withdraw'); return; }
        if (v === 'records') { UI.open('wallet', 'withdraw'); return; }
        if (v === 'finish') { wd = { amount: '', done: null }; UI.back('withdraw'); return; }
        if (v === 'submit') {
          const msg = D.check(w, wd.amount, TODAY);
          if (msg) { log('✗ withdraw:', msg); UI.refresh('withdraw'); return; }
          const now = new Date();
          const r = D.withdraw(w, wd.amount, now, seq++, 'manual');
          root.DemoWalletSession.append('member', Math.round(r.amount * 100), now.getTime());
          log('✓ withdraw done:', { no: r.no, amount: r.amount, after: r.after });
          wd = { amount: '', done: r };
          UI.refresh('withdraw');
          UI.refresh('wallet');
          changed();
          window.scrollTo(0, 0);
        }
      }
    });
  }

  /** 打开提现页；from = 返回时回到哪一页（默认首页） */
  function openWithdraw(from) {
    log('▶ openWithdraw - balance:', w.balance);
    wd = { amount: '', done: null };
    UI.open('withdraw', typeof from === 'string' ? from : '');
  }

  function openDetail(no) {
    const x = w.withdrawals.find(function (r) { return r.no === no; });
    const t = STATE_TAG[x.state];
    UI.sheet('<h3>提现详情</h3><p class="mu-sub"><em class="mu-tag ' + t[1] + '">' + t[0] + '</em></p>' +
      '<section class="mu-card"><dl class="mu-dl">' +
      '<dt>金额</dt><dd>' + UI.money(x.amount) + '</dd><dt>到账</dt><dd>微信零钱</dd><dt>方式</dt><dd>' + (x.mode === 'auto' ? '自动提现' : '手动提现') + '</dd>' +
      '<dt>时间</dt><dd>' + x.at + '</dd><dt>提现后余额</dt><dd>' + UI.money(x.after) + '</dd>' +
      '<dt>编号</dt><dd>' + x.no + ' <button type="button" class="mu-tag is-brand" data-copy="' + x.no + '">复制</button></dd></dl></section>' +
      (x.reason ? '<p class="mu-note">' + UI.esc(x.reason) + '</p>' : '') +
      '<button type="button" class="mu-btn ghost" data-close>知道了</button>')
      .addEventListener('click', function (e) { const c = e.target.closest('[data-copy]'); if (c) UI.copy(c.getAttribute('data-copy'), '编号已复制'); });
  }

  UI.ready(function () {
    if (!D || !UI) return;
    ({w, seq} = root.DemoWalletSession.memberWallet());
    root.MemberWallet = {
      credit: function (n) { D.credit(w, n); changed(); },
      balance: function () { return w.balance; },
      summary: function () { return D.summary(w, TODAY); },
      showRules: showRules,
      withdraw: openWithdraw
    };
    UI.mount('withdraw', { title: '提现', render: function (body) { body.innerHTML = withdrawHtml(); bindWithdraw(body); } });
    UI.mount('wallet', {
      title: '我的钱包',
      render: function (body) {
        render(body);
        UI.on(body, {
          do: function (v) {
            if (v === 'rules') return showRules();
            if (v === 'withdraw') return openWithdraw('wallet');
            if (v === 'bill') return root.openPage && root.openPage('bill');
            if (v === 'auto') { w.auto.on = !w.auto.on; log('⚙ auto:', w.auto.on); UI.toast(w.auto.on ? '已开启自动提现' : '已关闭自动提现'); UI.refresh('wallet'); }
          },
          filter: function (v) { filter = v; UI.refresh('wallet'); },
          tx: openDetail
        });
      }
    });
    log('▶ boot - balance:', w.balance);
    changed();
  });
})(window);
