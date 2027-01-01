/* 我的佣金记录和消费记录共用筛选、搜索与明细，佣金和积分各按分享、参与分组。
   搜索 + 时间一行，分类 4 列网格一眼看全，二级分类分段按钮；
   分享佣金汇总卡点「分享好友」看好友排行，点记录看详情
   取代首页「我的预售推广 / 我的账单查询 / 分享签到记录 / 免费领取分享记录」；提现放到「钱包」，这里不做
   数据 member-bill-data.js，模板 member-bill-view.js，复制走 MemberShare.copy */
(function (root) {
  'use strict';

  const TAG = '[BILL]';
  const D = root.MemberBillData;
  const V = root.MemberBillView;
  const RULES = [
    ['分享佣金', ['把活动分享给好友，好友签到、抽奖、领取礼品、下单后，你获得分享佣金。', '好友是新客并到店购买，按订单金额获得购买奖励。', '分享给老会员不产生分享佣金。', '佣金进入钱包，可在钱包里提现。']],
    ['参与佣金', ['本人参与可获佣金的活动，按活动规则获得奖励。晒图审核通过后，佣金和积分分别记入对应列表。']],
    ['分享积分', ['把活动分享给好友，好友签到、抽奖、领取礼品、预售下单后，你获得分享积分。']],
    ['参与积分', ['签到、参与抽奖、预售下单、晒图审核通过，积分直接到账；晒图还有佣金。', '到店消费、小程序商城下单按实付金额累计积分（每 10 元 1 积分）。']],
    ['查询', ['可查看近五年的账单；有疑问时把记录编号发给门店，门店按编号快速查到这条记录。']]
  ];
  const ICON = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>'
  };

  /** 一页一个实例：MODE = 'bill'（我的佣金记录）| 'cash'（消费记录） */
  function create(PAGE_ID, MODE) {
    let page = null;
    let records = [];
    const state = { tab: MODE === 'cash' ? 'cash' : 'share', cat: 'all', sub: 'all', period: '30d', range: null, keyword: '' };
    const groups = [
      { label: '我的佣金', tabs: ['share', 'selfc'] },
      { label: '我的积分', tabs: ['sharep', 'self'] }
    ];
    const SHOW = 1;   // 默认只显示最近一条（12-05）
    let expanded = false;
    let lastKey = '';
    const TABS = D.TABS.filter(function (t) { return MODE === 'cash' ? t.key === 'cash' || t.key === 'pay' : groups.some(group => group.tabs.includes(t.key)); })
      .map(function (t) { return t.key === 'pay' ? Object.assign({}, t, { label: '付款退款' }) : t; });

    function log(step, data) { console.log(TAG + ' ' + step, data === undefined ? '' : data); }
    function $(sel) { return page.querySelector(sel); }

    function shell() {
      return '<header class="bl-nav"><button type="button" class="bl-back" data-act="back" aria-label="返回">' + ICON.back + '</button>' +
        (MODE === 'cash' ? '<h1>消费记录</h1><span class="bl-rule"></span></header>' : '<h1>我的佣金记录</h1><button type="button" class="bl-rule" data-act="rules">规则</button></header>') +
        '<section class="bk-hero"></section>' +
        '<section class="bk-panel">' +
          '<nav class="bk-tabs" role="tablist" aria-label="记录类型"></nav>' +
          (MODE === 'bill' ? '<nav class="bk-sources" role="tablist" aria-label="奖励来源"></nav>' : '') +
          '<div class="bk-find"><label class="bk-search">' + ICON.search + '<input type="search" data-q placeholder="搜编号、活动、商品或好友"></label>' +
            '<button type="button" class="bk-when" data-act="when"></button></div>' +
          '<div class="bk-chips"></div><div class="bk-subs" hidden></div>' +
        '</section>' +
        '<div class="bl-stat bk-stat"></div>' +
        '<main class="bl-list"></main>' +
        '<p class="bl-empty" hidden>这个时间段还没有记录</p>';
    }

    /** 某页签在当前时间范围内的笔数（分段卡上的小字） */
    function countOf(key) {
      return D.query(records, { tab: key, cat: 'all', sub: 'all', period: state.period, range: state.range, keyword: '' }).length;
    }

    function tab() { return TABS.find(function (t) { return t.key === state.tab; }) || TABS[0]; }

    /* ---------- 钱包头部：余额 + 提现（数据来自 MemberWallet），钱从哪来（按所选时间） ---------- */
    function periodLabel() {
      if (state.period !== 'custom') return D.PERIODS.find(function (p) { return p[0] === state.period; })[1];
      const win = D.window(state.period, state.range);
      return win[0].slice(5).replace('-', '.') + '–' + win[1].slice(5).replace('-', '.');
    }

    /** 头卡：可提现余额 + 提现；三格 = 所选时间进账 / 获得积分 / 提现处理中（余额来自 MemberWallet） */
    function renderWallet() {
      const box = $('.bk-hero');
      if (MODE === 'cash') return renderCashHero(box);
      const W = root.MemberWallet;
      if (!W || !box) return;
      const sum = W.summary();
      const inc = D.income(records, state.period, state.range);
      box.innerHTML = '<i class="bk-glow"></i>' +
        '<div class="bk-top"><span>可提现余额</span><button type="button" data-act="wdRules">提现规则<i></i></button><button type="button" data-act="wdrec">提现记录<i></i></button></div>' +
        '<div class="bk-mid"><b class="bk-bal"><small>¥</small>' + W.balance().toFixed(2) + '</b><button type="button" class="bk-cash" data-act="withdraw">提现</button></div>' +
        '<div class="bk-cells"><p><span>' + periodLabel() + '进账</span><b>+' + V.money(inc.total) + '</b></p>' +
          '<p><span>获得积分</span><b>+' + V.pts(inc.points) + '</b></p>' +
          '<p><span>提现处理中</span><b>' + V.money(sum.pending) + '</b></p></div>';
      log('⚙ wallet:', { balance: W.balance(), pending: sum.pending });
    }

    /** 消费记录头卡：所选时间的消费金额、笔数、获得积分、到店 / 活动笔数（拒绝、退款不计） */
    function renderCashHero(box) {
      if (!box) return;
      const all = D.query(records, { tab: 'cash', cat: 'all', sub: 'all', period: state.period, range: state.range, keyword: '' });
      const st = D.stats('cash', all);
      const store = all.filter(function (r) { return r.cat === 'store'; }).length;
      box.innerHTML = '<i class="bk-glow"></i>' +
        '<div class="bk-top"><span>' + periodLabel() + '消费</span><button type="button" data-act="when">' + periodLabel() + '<i></i></button></div>' +
        '<div class="bk-mid"><b class="bk-bal"><small>¥</small>' + Number(st[0][1] || 0).toFixed(2) + '</b></div>' +
        '<div class="bk-cells"><p><span>消费笔数</span><b>' + all.length + '</b></p><p><span>获得积分</span><b>+' + V.pts(st[1][1] || 0) + '</b></p>' +
          '<p><span>到店 / 活动</span><b>' + store + ' / ' + (all.length - store) + '</b></p></div>';
    }

    function openWhen() {
      const mask = sheet('<h3>时间</h3><div class="bl-more-list">' + D.PERIODS.map(function (p) {
        return '<button type="button" data-pick="' + p[0] + '"' + (p[0] === state.period ? ' class="on"' : '') + '>' + p[1] + '</button>';
      }).join('') + '</div><button type="button" class="bl-btn ghost" data-close>取消</button>');
      mask.addEventListener('click', function (event) {
        const b = event.target.closest('[data-pick]');
        if (!b) return;
        const p = b.getAttribute('data-pick');
        mask.remove();
        if (p === 'custom') return openRange();
        state.period = p;
        state.range = null;
        log('⚙ period:', p);
        render();
      });
    }

    function render() {
      const t = tab();
      renderWallet();
      const inc = D.income(records, state.period, state.range);

      const tabs = $('.bk-tabs');
      tabs.style.setProperty('--n', 2);
      const button = (key, label, value, selected) =>
        '<button type="button" role="tab" aria-selected="' + selected + '" data-tab="' + key + '"><b>' + label + '</b><small>' + value + '</small></button>';
      if (MODE === 'bill') {
        const active = groups.findIndex(g => g.tabs.includes(state.tab));
        const totals = [V.money(inc.total), '+' + V.pts(inc.points) + ' 积分'];
        const values = { share: V.money(inc.share), selfc: V.money(inc.self), sharep: '+' + V.pts(inc.sharePts), self: '+' + V.pts(inc.selfPts) };
        tabs.style.setProperty('--i', active);
        tabs.innerHTML = groups.map((g, i) => button(i === active ? state.tab : g.tabs[0], g.label, totals[i], i === active)).join('');
        $('.bk-sources').innerHTML = groups[active].tabs.map(key =>
          button(key, TABS.find(t => t.key === key).label, values[key], state.tab === key)).join('');
      } else {
        tabs.style.setProperty('--i', TABS.findIndex(x => x.key === state.tab));
        tabs.innerHTML = TABS.map(x => button(x.key, x.label, countOf(x.key) + ' 笔', x.key === state.tab)).join('');
      }
      tabs.insertAdjacentHTML('beforeend', '<i class="bk-ink"></i>');

      $('.bk-when').innerHTML = periodLabel() + ICON.down;

      /* 分类：自动换行的胶囊，全部可见，点一下就选 */
      const chips = $('.bk-chips');
      chips.classList.toggle('bk-share-chips', state.tab === 'share');
      if (t.cats) {
        const counts = D.catCounts(records, state);
        chips.innerHTML = t.cats.map(function (c) {
          const n = counts[c[0]] || 0;
          return '<button type="button" data-cat="' + c[0] + '" class="' + (c[0] === state.cat ? 'on' : '') + (n ? '' : ' is-zero') + '">' + c[1] + '<small class="'+(n&&c[0]!=='all'?'eval-count':'')+'">' + n + '</small></button>';
        }).join('');
      } else chips.innerHTML = '';
      chips.hidden = !t.cats;

      /* 二级分类：分段按钮 */
      const subList = MODE==='bill'?null:t.subs && t.subs[state.cat];
      const subs = $('.bk-subs');
      if (subList) {
        const sc = D.subCounts(records, state);
        subs.innerHTML = subList.map(function (c) {
          return '<button type="button" data-sub="' + c[0] + '" class="' + (c[0] === state.sub ? 'on' : '') + '">' + c[1] + '<small>' + (sc[c[0]] || 0) + '</small></button>';
        }).join('');
      }
      subs.hidden = !subList;

      const list = D.query(records, state);
      /* 佣金页默认只列最近 3 条，太多一眼看不过来；搜索时显示全部命中；换了筛选条件重新收起 */
      const key = [state.tab, state.cat, state.sub, state.period, JSON.stringify(state.range)].join('|');
      if (key !== lastKey) { expanded = false; lastKey = key; }
      const fold = MODE === 'bill' && !state.keyword && list.length > SHOW;
      const shown = fold && !expanded ? list.slice(0, SHOW) : list;
      const html = V.listHtml(D.TABS, shown, function (r) { return D.matchedGoods(r, state.keyword); });
      $('[data-q]').placeholder = t.ph;
      $('.bl-list').innerHTML = html + (fold ? '<button type="button" class="bk-more' + (expanded ? ' on' : '') + '" data-act="fold">' +
        (expanded ? '收起，只看最近一条' : '查看全部 ' + list.length + ' 笔') + '<i></i></button>' : '');
      $('.bl-stat').innerHTML = V.statHtml(list.length, D.stats(state.tab, list), state.tab === 'share' ? D.friends(list).length : null);
      $('.bl-stat').hidden = !list.length;
      $('.bl-empty').hidden = !!html;
      log('⚙ render:', { tab: state.tab, cat: state.cat, period: state.period, keyword: state.keyword, count: list.length });
    }

    /* ---------- 详情（整页浮层） ---------- */
    function openLayer(title, html) {
      const layer = document.createElement('div');
      layer.className = 'bl-layer';
      layer.innerHTML = '<header class="bl-nav"><button type="button" class="bl-back" data-close aria-label="返回">' + ICON.back + '</button><h1>' + title + '</h1><span></span></header>' +
        '<div class="bl-layer-body">' + html + '</div>';
      layer.addEventListener('click', function (event) {
        if (event.target.closest('[data-close]')) { layer.remove(); return; }
        const copy = event.target.closest('[data-copy]');
        if (copy) { root.MemberShare.copy(copy.getAttribute('data-copy'), '编号已复制'); return; }
        const row = event.target.closest('[data-no]');
        if (row) return openRecord(row.getAttribute('data-no'));
        const fr = event.target.closest('[data-friend]');
        if (fr) openFriend(fr.getAttribute('data-friend'));
      });
      page.appendChild(layer);
      return layer;
    }

    function openRecord(no) {
      const source = records.find(x => x.no === no);
      if (!source) return;
      const r = D.rewardRecord(source, state.tab) || source;
      log('▶ openRecord:', no);
      const title = r.kind === 'share' ? (r.sub === 'buy' ? '产品购买明细' : D.SHARE_TITLE[r.cat] || '分享佣金明细') : r.kind === 'sharep' ? '分享积分明细' : r.kind === 'self' ? '参与积分明细' : r.kind === 'selfc' ? '参与佣金明细'
        : r.kind === 'cash' ? (r.cat === 'store' ? '收银系统订单详情' : '消费详情') : '订单明细';
      const receipts = ['share','sharep'].includes(r.kind) ? D.referralOrders(records, source) : null;
      let detail = V.detailHtml(D.TABS, r, { receipts, store: root.MemberStore && root.MemberStore.STORE, oldNote: D.OLD_MEMBER, newNote: D.NEW_MEMBER, waitNote: D.WAIT_TRADE, buyNote: D.BUY_NOTE });
      if(r.kind==='cash')detail+=root.ServiceReview.card(r.order||r.no,r.staff);
      const layer = openLayer(title,detail);
      if (receipts) bindReceipts(layer, receipts);
    }

    function bindReceipts(layer, receipts) {
      layer.addEventListener('click', event => {
        const row=event.target.closest('[data-receipt]');
        if (row) {
          const order=receipts.find(o=>o.order===row.dataset.receipt);
          if (order) openLayer('收银订单详情', V.receiptDetail(order));
          return;
        }
        if (!event.target.closest('[data-find-receipts]')) return;
        const directory=openLayer('收银订单查询',
          '<section class="bl-card bl-ref-search"><label class="bk-search">'+ICON.search+
          '<input type="search" aria-label="搜索收银订单" placeholder="订单号、商品、门店或日期"></label>'+
          '<p>仅展示该好友近 12 个月在本次活动的收银订单</p></section>'+
          '<section class="bl-card bl-ref-list" aria-live="polite"></section>');
        const input=directory.querySelector('input');
        const matches=directory.querySelector('.bl-ref-list');
        const paint=()=>{matches.innerHTML=V.receiptList(receipts,input.value)};
        input.addEventListener('input',paint);
        paint();
        bindReceipts(directory, receipts);
      });
    }

    /** 分享好友排行（客户看不懂「好友」页签，改成从分享佣金汇总卡点进来） */
    function openFriends() {
      const items = D.friends(D.friendRecords(records, state));
      log('▶ openFriends:', items.length);
      openLayer('我分享的好友', items.length ? V.friendsHtml(items) : '<p class="bl-empty">这个时间段还没有好友带来佣金</p>');
    }

    /** 更多：低频页签 + 提现记录（钱包） */
    function openMore() {
      const mask = sheet('<h3>更多</h3><div class="bl-more-list">' + D.TABS.filter(function (t) { return t.more; }).map(function (t) {
        return '<button type="button" data-pick="' + t.key + '">' + t.label + '</button>';
      }).join('') + '<button type="button" data-pick="wallet">提现记录</button></div>' +
        '<button type="button" class="bl-btn ghost" data-close>取消</button>');
      mask.addEventListener('click', function (event) {
        const b = event.target.closest('[data-pick]');
        if (!b) return;
        const key = b.getAttribute('data-pick');
        mask.remove();
        if (key === 'wallet') return root.MemberUI ? root.MemberUI.open('wallet', 'bill') : null;
        state.tab = key;
        state.cat = 'all';
        state.sub = 'all';
        render();
      });
    }

    function openFriend(name) {
      const item = D.friends(D.friendRecords(records, state)).find(function (x) { return x.friend.name === name; });
      log('▶ openFriend:', { name: name, commission: item.commission });
      openLayer('好友带来的佣金', V.friendDetailHtml(D.TABS, item, D.OLD_MEMBER));
    }

    /* ---------- 底部弹层：规则 / 自定义时间 ---------- */
    function sheet(html) {
      const mask = document.createElement('div');
      mask.className = 'bl-mask';
      mask.innerHTML = '<div class="bl-sheet">' + html + '</div>';
      mask.addEventListener('click', function (event) { if (event.target === mask || event.target.closest('[data-close]')) mask.remove(); });
      page.appendChild(mask);
      return mask;
    }

    function openRules() {
      sheet('<h3>账单规则</h3>' + RULES.map(function (g) {
        return '<h5>' + g[0] + '</h5><ul>' + g[1].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>';
      }).join('') + '<button type="button" class="bl-btn" data-close>知道了</button>');
    }

    /** 年月日滚轮弹窗：复用 member-date-picker.js 与预售 / 特价页同一套样式（.rec-page 作用域），只按日选 */
    let pickerApi = null;
    let pickerDone = null;
    function datePicker(value, done) {
      pickerDone = done;
      if (!pickerApi) {
        const host = document.createElement('div');
        host.className = 'rec-page bl-pk-host';
        host.innerHTML = '<dialog aria-label="选择日期"><div class="picker">' +
          '<div class="picker-bar"><h3 class="pk-title">选择日期</h3><button class="pk-x" type="button" data-close aria-label="关闭">×</button></div>' +
          '<div class="picker-body" data-mode="day"><ul class="pk-col" aria-label="年"></ul><ul class="pk-col" aria-label="月"></ul><ul class="pk-col" aria-label="日"></ul><div class="pk-mask" aria-hidden="true"></div></div>' +
          '<p class="pk-sel">已选：<b>—</b></p>' +
          '<div class="pk-actions"><button class="pk-btn" type="button" data-close>取消</button><button class="pk-btn primary" type="button" data-pk="ok">确定</button></div></div></dialog>';
        document.body.appendChild(host);
        const dlg = host.querySelector('dialog');
        dlg.addEventListener('click', function (e) { if (e.target.closest('[data-close]') || e.target === dlg) dlg.close(); });
        pickerApi = root.MemberDatePicker.create({ dialog: dlg, onApply: function (v) { if (pickerDone) pickerDone(v); }, onClear: function () {} });
      }
      pickerApi.open(value, 'day');
    }

    function openRange() {
      const win = D.window(state.period, state.range);
      const min = (Number(D.NOW.slice(0, 4)) - 5) + D.NOW.slice(4, 10);
      const max = D.NOW.slice(0, 10);
      const mask = sheet('<h3>自定义时间</h3><p class="bl-sub">可查询近五年的账单</p>' +
        '<div class="bl-quick">' + D.quickRanges().map(function (q) {
          return '<button type="button" data-from="' + q[1] + '" data-to="' + q[2] + '"' + (q[1] === win[0] && q[2] === win[1] ? ' class="on"' : '') + '>' + q[0] + '</button>';
        }).join('') + '</div>' +
        '<div class="bl-dates"><label><span>开始</span><button type="button" class="bl-date" data-from data-v="' + win[0] + '">' + win[0] + '</button></label>' +
        '<label><span>结束</span><button type="button" class="bl-date" data-to data-v="' + win[1] + '">' + win[1] + '</button></label></div>' +
        '<p class="bl-err" hidden>开始日期不能晚于结束日期</p>' +
        '<div class="bl-btns"><button type="button" class="bl-btn ghost" data-close>取消</button><button type="button" class="bl-btn" data-ok>确定</button></div>');
      const fromInput = mask.querySelector('[data-from].bl-date');
      const toInput = mask.querySelector('[data-to].bl-date');
      const setVal = function (btn, v) { btn.setAttribute('data-v', v); btn.textContent = v; };
      mask.querySelector('.bl-quick').addEventListener('click', function (event) {
        const b = event.target.closest('button');
        if (!b) return;
        setVal(fromInput, b.getAttribute('data-from'));
        setVal(toInput, b.getAttribute('data-to'));
        mask.querySelectorAll('.bl-quick button').forEach(function (x) { x.classList.toggle('on', x === b); });
        mask.querySelector('.bl-err').hidden = true;
      });
      /* 日期用系统里的年月日滚轮（MemberDatePicker），不用原生日期框 */
      [fromInput, toInput].forEach(function (btn) {
        btn.addEventListener('click', function () {
          datePicker(btn.getAttribute('data-v'), function (v) {
            setVal(btn, v < min ? min : v > max ? max : v);
            mask.querySelectorAll('.bl-quick button').forEach(function (x) { x.classList.remove('on'); });
            mask.querySelector('.bl-err').hidden = true;
          });
        });
      });
      mask.querySelector('[data-ok]').addEventListener('click', function () {
        const from = fromInput.getAttribute('data-v');
        const to = toInput.getAttribute('data-v');
        if (!from || !to || from > to) { mask.querySelector('.bl-err').hidden = false; return; }
        state.period = 'custom';
        state.range = { from: from, to: to };
        log('⚙ range:', state.range);
        mask.remove();
        render();
      });
    }

    function bind() {
      page.addEventListener('click', function (event) {
        const el = event.target.closest('[data-act],[data-tab],[data-cat],[data-sub],[data-period],[data-no],[data-friend],[data-copy]');
        if (!el || el.closest('.bl-layer,.bl-mask')) return;
        if (el.hasAttribute('data-tab')) {
          if (state.tab === el.dataset.tab) return;
          state.tab = el.dataset.tab;
          state.cat = state.sub = 'all';
          state.keyword = $('[data-q]').value = '';
          render();
          return;
        }
        if (el.hasAttribute('data-cat')) { state.cat = el.getAttribute('data-cat'); state.sub = 'all'; return render(); }
        if (el.hasAttribute('data-sub')) { state.sub = el.getAttribute('data-sub'); return render(); }
        if (el.hasAttribute('data-period')) {
          const p = el.getAttribute('data-period');
          if (p === 'custom') return openRange();
          state.period = p;
          state.range = null;
          return render();
        }
        if (el.hasAttribute('data-no')) return openRecord(el.getAttribute('data-no'));
        if (el.hasAttribute('data-friend')) return openFriend(el.getAttribute('data-friend'));
        const act = el.getAttribute('data-act');
        if (act === 'rules') return openRules();
        if (act === 'more') return openMore();
        if (act === 'friends') return openFriends();
        if (act === 'when') return openWhen();
        if (act === 'fold') { expanded = !expanded; render(); if (!expanded) $('.bk-stat').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
        if (act === 'withdraw') return root.MemberWallet && root.MemberWallet.withdraw('bill');
        if (act === 'wdRules') return root.MemberWallet.showRules();
        if (act === 'wdrec') return root.MemberUI && root.MemberUI.open('wallet', 'bill');
        if (act === 'back' && root.goHome) root.goHome();
      });
      $('[data-q]').addEventListener('input', function (event) { state.keyword = event.target.value.trim(); render(); });
    }

    function boot() {
      page = document.getElementById(PAGE_ID);
      if (!page || !D || !V) return;
      records = D.clone(D.INITIAL);
      log('▶ boot - records:', records.length);
      page.innerHTML = shell();
      /* 底部导航「我的佣金记录」就是本页：挂一份首页的底部导航，选中第 2 个 */
      const bar = document.querySelector('#pageHome .tabbar');
      if (bar) {
        const copy = bar.cloneNode(true);
        copy.querySelectorAll('.tab-item').forEach(function (b, i) { b.classList.toggle('on', i === 2); });
        page.appendChild(copy);
      }
      bind();
      render();
      document.addEventListener('member:wallet', renderWallet);   // 钱包就绪 / 提现后刷新余额
      /* 首页入口可指定落点：data-bill-tab / data-bill-cat（如「我的抽奖推广」→ 分享佣金 · 抽奖），不指定回到默认 */
      if (MODE === 'cash') document.addEventListener('click', event => {
        const a=event.target.closest('a[data-act="cash"]');
        if(!a)return;
        Object.assign(state,{tab:'cash',cat:a.dataset.cashView||'all',sub:'all',keyword:''});
        render();
      },true);
      if (MODE === 'bill') document.addEventListener('click', function (event) {
        const a = event.target.closest('a[data-act="bill"]');
        if (!a) return;
        state.tab = TABS.some(t => t.key === a.dataset.billTab) ? a.dataset.billTab : 'share';
        state.cat = a.getAttribute('data-bill-cat') || 'all';
        state.sub = 'all';
        render();
      }, true);
    }

    return boot;
  }

  const boots = [create('pageBill', 'bill'), create('pageCash', 'cash')];
  function bootAll() { boots.forEach(function (fn) { fn(); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();
})(window);
