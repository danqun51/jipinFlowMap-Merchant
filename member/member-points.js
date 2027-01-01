/* 我的积分与积分兑换共用本地账本，现金转换和礼品核销各有自己的记录。 */
(function (root) {
  'use strict';

  const D = root.MemberPointsData;
  const UI = root.MemberUI;
  const STATE_TAG = { pending: ['待核销', 'is-wait'], passed: ['已核销', 'is-ok'], rejected: ['核销拒绝', 'is-bad'] };
  const view = { tab: 'records', filter: 'all' };
  let giftTab = 'catalog';
  let justRedeemed = false;
  let recordsOnly = false;
  let expiry;
  const demo = new URLSearchParams(location.search).get('demo');
  const campaign = root.MemberCampaigns;

  function activityReason() {
    const state = demo === 'ended' ? 'ended' : campaign?.state('points');
    return state === 'ended' ? '活动已结束' : state === 'upcoming' ? '活动未开始' : '';
  }

  function pts(n) { return (n > 0 ? '+' : '') + (Math.round(n * 10) / 10); }
  function read() {
    try { return D.read(root.localStorage); }
    catch (err) { return D.clone(D.INITIAL); }
  }

  function member() {
    const mine = root.MemberMine;
    const store = mine && mine.store();
    return { loggedIn: Boolean(mine?.ME?.phone), store: store && store.name };
  }

  /* 支持 Web Locks 时，同一浏览器里的两个标签页也按顺序读取、校验并写入。 */
  async function update(apply) {
    function commit() {
      const state = D.read(root.localStorage);
      const result = apply(state);
      if (!result.error) D.write(root.localStorage, state);
      return result;
    }
    try {
      return navigator.locks ? await navigator.locks.request(D.STORAGE_KEY, commit) : commit();
    } catch (err) {
      return { error: '本地记录暂时无法保存，请稍后再试' };
    }
  }

  function recordsHtml(p) {
    return '<section class="mu-list">' + p.records.filter(r => r.points > 0).map(function (r) {
      return '<div class="mu-row"><span class="mu-main"><b>' + UI.esc(r.title) + '</b><small>' + UI.esc(r.at) + '</small></span>' +
        '<span class="mu-end"><b class="' + (r.points > 0 ? 'is-in' : '') + '">' + pts(r.points) + '</b></span></div>';
    }).join('') + '</section>';
  }

  function conversionsHtml(p) {
    const list = D.query(p, view.filter).concat(p.redemptions.map(function (r) {
      return { ...r, state: r.state === 'claimed' ? 'passed' : r.state };
    }).filter(r => view.filter === 'all' || r.state === view.filter)).sort((a,b) => b.at.localeCompare(a.at));
    return '<div class="mu-chips">' + D.STATES.map(function (s) { return '<button type="button" data-filter="' + s[0] + '" class="' + (s[0] === view.filter ? 'on' : '') + '">' + (STATE_TAG[s[0]]?.[0] || s[1]) + '</button>'; }).join('') + '</div>' +
      (list.length ? '<section class="mu-list">' + list.map(function (c) {
        const t = STATE_TAG[c.state];
        return '<div class="mu-row"><i class="mu-ico">换</i><span class="mu-main"><b>' + c.points + ' 积分 → ' + (c.giftId ? UI.esc(c.name) : UI.money(c.cash)) + ' <em class="mu-tag ' + t[1] + '">' + t[0] + '</em></b>' +
          '<small>' + UI.esc(c.at) + ' · ' + UI.esc(c.no) + '</small>' + (c.reason ? '<small class="mu-bad-text">' + UI.esc(c.reason) + '</small>' : '') + '</span></div>';
      }).join('') + '</section>' : '<p class="mu-empty">没有这类消费积分记录</p>');
  }

  function render(body) {
    const p = read();
    const pending = D.summary(p).pending + p.redemptions.filter(r => r.state === 'pending').length;
    body.innerHTML = '<section class="mu-hero"><span>当前积分</span><b>' + p.balance + '</b>' +
      '<div class="mu-hero-row"><p>待核销<b>' + pending + ' 笔</b></p><p>最多可换<b>' + UI.money(D.cashOf(D.maxConvert(p))) + '</b></p></div>' +
      '<div class="mu-hero-btns"><button type="button" data-do="convert">积分转换</button><button type="button" class="ghost" data-gifts>积分兑换</button></div></section>' +
      '<div class="mu-chips mu-seg"><button type="button" data-tab="records" class="' + (view.tab === 'records' ? 'on' : '') + '">获取积分记录</button>' +
      '<button type="button" data-tab="conv" class="' + (view.tab === 'conv' ? 'on' : '') + '">消费积分记录' + (pending ? '<small>' + pending + '</small>' : '') + '</button></div>' +
      (view.tab === 'records' ? recordsHtml(p) : conversionsHtml(p)) +
      '<p class="mu-note">' + D.RATE + ' 积分可转换 ¥1，按 ' + D.STEP + ' 的整数倍申请；门店审核通过后进入钱包，未通过的积分原路退回。</p>';
  }

  function openConvert() {
    const p = read();
    const max = D.maxConvert(p);
    const box = UI.sheet('<h3>积分转换</h3><p class="mu-sub">当前 ' + p.balance + ' 积分，最多可转 ' + max + ' 积分</p>' +
      '<label class="mu-field"><input type="text" inputmode="numeric" data-pts placeholder="输入转换积分（整百）"><button type="button" class="mu-tag is-brand" data-all>全部</button></label>' +
      '<p class="mu-sub" data-cash>可得 ¥0.00</p><p class="mu-err" role="alert" hidden></p><button type="button" class="mu-btn" data-ok>提交审核</button>');
    const input = box.querySelector('[data-pts]');
    const err = box.querySelector('.mu-err');
    const sync = function () { box.querySelector('[data-cash]').textContent = '可得 ' + UI.money(D.cashOf(Number(input.value) || 0)); err.hidden = true; };
    input.addEventListener('input', sync);
    box.querySelector('[data-all]').addEventListener('click', function () { input.value = max; sync(); });
    const submit = box.querySelector('[data-ok]');
    submit.addEventListener('click', async function () {
      const value = input.value;
      submit.disabled = true;
      const result = await update(function (state) {
        const error = D.check(state, value);
        if (error) return { error: error };
        return { record: D.convert(state, value, new Date(), state.conversions.length + 4) };
      });
      if (result.error) {
        submit.disabled = false;
        err.textContent = result.error;
        err.hidden = false;
        return;
      }
      box.remove();
      view.tab = 'conv';
      view.filter = 'all';
      UI.toast('已提交审核');
      UI.refresh('points');
      UI.refresh('redeem');
    });
  }

  function giftCard(p, gift, m, rules) {
    const status = D.giftStatus(p, gift, m.loggedIn);
    const rule = D.redemptionRule(gift.id, rules);
    const reason = activityReason() || status.reason || (!m.store ? '请先绑定领取门店' : '');
    const art = gift.draw
      ? '<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M3 12h18M4 12a8 8 0 0 0 16 0M9 20h6M14 12l5-9"/></svg>'
      : '<img src="'+UI.esc(gift.image||'assets/draw/real/'+(gift.img||gift.id)+'.png')+'" alt="">';
    return '<article class="pr-gift">' +
      '<div class="pr-gift-art tone-' + gift.tone + '">' + art +
        '<span>' + (gift.kind==='service'||gift.kind==='tech'?'预约服务':status.stock ? '剩 ' + status.stock + ' 份' : '已兑完') + '</span></div>' +
      '<div class="pr-gift-body"><h3>' + UI.esc(gift.name) + '</h3><p>' + UI.esc(gift.spec) + '</p>' +
        '<p>每人限兑 ' + gift.limit + ' 份</p><strong>' + gift.cost + ' <small>积分</small>' + (rule.cash ? ' <small>+ ' + UI.money(rule.cash) + '</small>' : '') + '</strong>' +
        (rule.bonuses.length ? '<p>可加购额外好礼</p>' : '') +
        '<button type="button" class="pr-cta" data-redeem-gift="' + gift.id + '"' + (reason ? ' disabled' : '') + '>' +
          (reason || '立即兑换') + '</button></div></article>';
  }

  function giftRecords(p) {
    if (!p.redemptions.length) return '<section class="pr-empty"><h2>还没有兑换记录</h2>' +
      '<p>成功兑换后，可在这里查看到店领取凭证。</p>' +
      (recordsOnly ? '<a class="pr-catalog-link" href="redeem.html">去挑礼品</a>' : '<button type="button" data-gift-tab="catalog">去挑礼品</button>') + '</section>';
    const status = justRedeemed ? '<p class="pr-success" role="status"><b>领取成功</b> 到店报手机号、刷脸核销即可领取。</p>' : '';
    return status + '<section class="pr-orders" aria-label="兑换记录">' + p.redemptions.map(function (r) {
      const times = r.times || D.GIFTS.find(function (gift) { return gift.id === r.giftId; })?.times;
      const used = r.state === 'claimed' ? times : r.used || 0;
      return '<article class="pr-order"><header><h3>' + UI.esc(r.name) + '</h3><span>' +
        (D.hasPendingVoucher(r) ? '待到店核销' : '已核销') + '</span></header><p>' + UI.esc(r.at) + ' <b>−' + r.points + ' 积分' + (r.cash ? ' + ¥' + Number(r.cash).toFixed(2) : '') + '</b></p>' +
        '<dl class="pr-code"><dt>领取门店</dt><dd>' + UI.esc(r.store) + '</dd></dl>' +
        (times > 1 ? '<p>服务进度 · 已使用 ' + used + ' / ' + times + ' 次</p>' : '') +
        (r.state === 'claimed' ? '<p>核销时间 ' + UI.esc(r.claimedAt || '—') + '</p>' :
          '<button type="button" class="pr-cta pr-voucher" data-voucher="' + UI.esc(r.no) + '">到店刷脸核销</button>') +
        (r.addon ? '<dl class="pr-code"><dt>额外好礼</dt><dd>' + UI.esc(r.addon.name) + '</dd></dl>' +
          '<a class="pr-voucher" href="redeem.html?bonus=' + encodeURIComponent(r.addon.no) + '">' +
          (r.addon.state === 'claimed' ? '查看加购核销记录 ›' : '加购好礼刷脸核销 ›') + '</a>' : '') +
        root.ServiceReview.card(r.no)+
        '</article>';
    }).join('') + '</section>';
  }

  function openVoucher(no) {
    const record = read().redemptions.find(function (r) { return r.no === no; });
    if (!record || record.state !== 'pending') { UI.refresh('redeem'); return; }
    /* 门店后台刷脸核销（12-09 客户）：不出二维码 / 凭证码，只说明到店怎么核销，编号留给店员查单 */
    const box = UI.dialog('<h3>到店刷脸核销</h3><p class="mu-sub">到 ' + UI.esc(record.store) + ' 报手机号，看一下门店的人脸识别设备，店员确认后即可领取，无需出示二维码。</p>' +
      '<p class="mu-sub">' + UI.esc(record.name) + ' · 兑换编号 ' + UI.esc(record.no) + '</p>' +
      (demo === 'redeem' ? '<button type="button" class="mu-btn ghost" data-demo-claim>模拟店员核销</button>' : '') +
      '<button type="button" class="mu-btn" data-close>关闭</button>');
    const preview = box.querySelector('[data-demo-claim]');
    if (!preview) return;
    preview.addEventListener('click', async function () {
      preview.disabled = true;
      const result = await update(function (state) { return D.claim(state, no, record.store, new Date()); });
      if (result.error) { UI.toast(result.error); preview.disabled = false; return; }
      box.remove();
      justRedeemed = false;
      UI.refresh('redeem');
    });
  }

  function renderGifts(body) {
    const p = read();
    const m = member();
    clearTimeout(expiry);
    if (recordsOnly) {
      body.innerHTML = '<div class="pr-record-tools"><h2>领取记录</h2><a class="pr-catalog-link" href="redeem.html">查看兑换活动 ›</a></div>' + giftRecords(p);
      UI.on(body, { voucher: openVoucher });
      return;
    }
    const left = campaign?.endAt('points') - Date.now();
    if (Number.isFinite(left) && left > 0) expiry = setTimeout(function () { UI.refresh('redeem'); }, Math.min(left, 2147483647));
    const catalog = giftTab === 'catalog';
    const rules = catalog ? D.readDemoRules(localStorage) : null;
    const end = campaign?.dateText('points', 'end');
    const status = activityReason();
    body.innerHTML = '<section class="pr-balance"><div><span>可用积分</span><strong>' + p.balance +
      '</strong></div><img src="assets/draw/real/giftbox.png" alt=""></section>' +
      '<div class="pr-period"><span class="' + (status ? 'is-inactive' : '') + '">' + (status || '限时活动') + '</span>' +
      (end ? '<small>活动截止 ' + UI.esc(end) + '</small>' : '') +
      '</div>' +
      '<div class="pr-tabs" aria-label="积分兑换内容">' +
        '<button type="button" data-gift-tab="catalog" aria-pressed="' + catalog + '">礼品目录</button>' +
        '<button type="button" data-gift-tab="orders" aria-pressed="' + !catalog + '">领取记录' +
        (p.redemptions.length ? ' <span>' + p.redemptions.length + '</span>' : '') + '</button></div>' +
      (catalog ? '<p class="pr-store">' + (m.store ? '到店领取 · ' + UI.esc(m.store) : '绑定门店后即可兑换') + '</p>' +
        '<section class="pr-grid" aria-label="礼品目录">' + D.CATALOG.map(function (gift) { return giftCard(p, gift, m, rules); }).join('') + '</section>' :
        giftRecords(p));
    UI.on(body, {
      'gift-tab': function (tab) { giftTab = tab; justRedeemed = false; UI.refresh('redeem'); },
      'redeem-gift': openGiftConfirmation,
      voucher: openVoucher
    });
  }

  function openGiftConfirmation(id) {
    const gift = D.GIFTS.find(function (item) { return item.id === id; });
    if (!gift) return;
    if (gift.draw || D.readDemoMode(localStorage) !== 'points') { location.href = 'redeem.html?gift=' + encodeURIComponent(id); return; }
    const m = member();
    const reason = activityReason() || D.giftStatus(read(), gift, m.loggedIn).reason;
    if (reason || !m.store) { UI.toast(reason || '请先绑定领取门店'); UI.refresh('redeem'); return; }

    const box = UI.dialog('<h3 id="prConfirmTitle">确认兑换</h3>' +
      '<div class="pr-confirm-item"><img src="'+UI.esc(gift.image||'assets/draw/real/'+(gift.img||id)+'.png')+'" alt=""><div><b>' + UI.esc(gift.name) + ' × 1' +
      '</b><p>扣除 ' + gift.cost + ' 积分</p></div></div><p class="pr-confirm-store">领取门店 ' + UI.esc(m.store) + '</p>' +
      '<p class="mu-err" role="alert" hidden></p><div class="mu-btns"><button type="button" class="mu-btn ghost" data-close>取消</button>' +
      '<button type="button" class="mu-btn" data-confirm-gift>确认兑换</button></div>');
    box.classList.add('pr-dialog');
    const panel = box.querySelector('.mu-panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', 'prConfirmTitle');
    const cancel = box.querySelector('[data-close]');
    const submit = box.querySelector('[data-confirm-gift]');
    cancel.focus();
    box.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !cancel.disabled) box.remove();
    });
    box.addEventListener('click', function (event) {
      if (event.target === box && cancel.disabled) event.stopImmediatePropagation();
    }, true);
    submit.addEventListener('click', async function () {
      submit.disabled = true;
      cancel.disabled = true;
      const result = await update(function (state) {
        const blocked = activityReason();
        if (blocked) return { error: blocked };
        const current = member();
        if (current.store !== m.store) return { error: '领取门店已切换，请重新打开兑换' };
        return D.redeem(state, id, { ...current, quote:{ cash:0, worth:0 } }, new Date(), D.readDemoRules(localStorage));
      });
      if (result.error) {
        const err = box.querySelector('.mu-err');
        cancel.disabled = false;
        submit.disabled = false;
        err.textContent = result.error;
        err.hidden = false;
        cancel.focus();
        UI.refresh('redeem');
        return;
      }
      box.remove();
      giftTab = 'orders';
      justRedeemed = true;
      UI.refresh('points');
      UI.refresh('redeem');
      window.scrollTo(0, 0);
    });
  }

  /* 挑礼品去独立活动页 redeem.html（和特价同一套流程）；这里只保留「领取记录」（从我的查询记录进来） */
  function openGifts(from, back) {
    if (from !== 'records') { location.href = 'redeem.html'; return; }
    recordsOnly = from === 'records';
    giftTab = recordsOnly ? 'orders' : 'catalog';
    justRedeemed = false;
    UI.open('redeem', back === undefined ? from : back);
  }

  UI.ready(function () {
    if (!D) return;
    document.addEventListener('click', function (e) {
      const a = e.target.closest('a[data-act="points"]');
      if (a) { view.tab = a.getAttribute('data-tab') || 'records'; view.filter = 'all'; UI.refresh('points'); }
    }, true);
    UI.mount('points', {
      title: '我的积分',
      render: function (body) {
        render(body);
        UI.on(body, {
          do: openConvert,
          gifts: function () { openGifts('points'); },
          tab: function (v) { view.tab = v; UI.refresh('points'); },
          filter: function (v) { view.filter = v; UI.refresh('points'); }
        });
      }
    });
    UI.mount('redeem', { title: '积分兑换', render: renderGifts });
    root.MemberPoints = { openGifts: openGifts };
    document.addEventListener('member:page', function (e) {
      if (e.detail === 'pageRedeem') return;
      recordsOnly = false;
      giftTab = 'catalog';
      justRedeemed = false;
    });
    root.addEventListener('storage', function (e) {
      if (e.key === D.STORAGE_KEY || e.key === D.DEMO_MODE_KEY || e.key === null) {
        UI.refresh('points');
        UI.refresh('redeem');
        UI.refresh('records');
      }
    });
  });
})(window);
