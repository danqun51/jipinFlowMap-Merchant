/* 抽奖链接 · 中奖详情页（领取成功「查看详情」/ 点中奖记录进入）
   抽奖编号可复制：会员把编号发给上线，上线在商户端按编号直接查到这条记录，不用再问姓名电话
   底部「分享好友」（member-share.js）/「导航到店」（member-map-nav.js） */
(function (root) {
  'use strict';

  const TAG = '[DRAW_DETAIL]';
  const SHOP = { name: '集逍美妆', addr: '广东省广州市白云区谢家庄和邱七巷', lat: 23.305193, lng: 113.368965 };
  const PHONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>';
  const ACT = '幸运大抽奖 · ' + root.MemberCampaigns.drawPeriod();
  const COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';

  function pad(n) { return n < 10 ? '0' + n : String(n); }

  /** 领取成功时生成记录：编号 CJ + 年月日 + 4 位流水，便于口头 / 文字核对
      opts = { prize, staff, deadline, member: { name, phone } } */
  function createRecord(opts) {
    const d = new Date();
    const no = 'CJ' + String(d.getFullYear()).slice(2) + pad(d.getMonth() + 1) + pad(d.getDate()) + String(Math.floor(1000 + Math.random() * 9000));
    const at = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    const record = Object.assign({ no: no }, opts, { at: opts.at || at });
    console.log(TAG + ' ✓ createRecord:', { no: no, prize: opts.prize.name, staff: opts.staff.name });
    return record;
  }

  /** 编号 + 复制按钮（详情页、中奖记录行共用） */
  function noHtml(no) {
    return '<span class="dt-no"><b>' + no + '</b><button type="button" data-copy="' + no + '" aria-label="复制编号">' + COPY + '复制</button></span>';
  }

  function bindCopy(scope) {
    scope.querySelectorAll('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function (event) { event.stopPropagation(); root.MemberShare.copy(btn.getAttribute('data-copy'), '编号已复制'); });
    });
  }

  function esc(text) { const d = document.createElement('div'); d.textContent = text == null ? '' : text; return d.innerHTML; }

  function row(label, value) { return '<p><span>' + label + '</span><b>' + value + '</b></p>'; }

  function open(record, onBack) {
    console.log(TAG + ' ▶ open:', record.no);
    const p = record.prize;
    const s = record.staff;
    root.MemberDrawFlow.page('中奖详情',
      '<section class="dt-hero"><img src="' + root.MemberUI.esc(p.upload||'assets/draw/'+p.img) + '" alt=""><div><b>' + root.MemberUI.esc(p.name) + '</b>' +
        (p.price ? '<span class="dt-price">¥<strong>0</strong><s>原价 ¥' + p.price + '</s></span>' : '') +
        '<small>请于 ' + record.deadline + ' 前到店领取</small></div><em>待核销</em></section>' +
      '<section class="df-card dt-card"><h4>抽奖编号</h4>' + noHtml(record.no) + '</section>' +
      '<section class="df-card dt-card">' +
        row('活动', ACT) + row('中奖时间', record.at) + row('领取截止', record.deadline) +
        (record.member.name ? row('领取人', esc(record.member.name)) + row('领取人电话', esc(record.member.phone)) : '') +
      '</section>' +
      '<section class="df-card dt-card"><h4>领取门店</h4>' +
        '<p class="dt-shop"><b>' + SHOP.name + '</b><small>' + SHOP.addr + '</small></p>' +
        '<div class="dt-contact"><span class="dt-ava">' + s.name[0] + '</span><p><b>联系人：' + s.name + ' · ' + s.role + '</b><small>' + s.tel + '</small></p>' +
        '<a href="tel:' + s.tel.replace(/\s/g, '') + '" aria-label="拨打电话">' + PHONE + '拨打</a></div>' +
      '</section>' +
      '<div class="df-foot dt-foot"><button type="button" class="df-btn ghost" data-share>分享好友</button><button type="button" class="df-btn" data-nav>导航到店</button></div>' +
      '<button type="button" class="dt-activity" data-activity>返回活动首页</button>',
      function (page) {
        bindCopy(page);
        page.querySelector('[data-share]').addEventListener('click', function () {
          root.MemberShare.open({ title: '我在幸运大抽奖抽中了' + p.name, desc: '每天都能抽，你也来试试手气', img: 'assets/draw/' + p.img });
        });
        page.querySelector('[data-activity]').addEventListener('click', root.MemberDrawFlow.activity);
        page.querySelector('[data-nav]').addEventListener('click', function () { root.MemberMapNav.open(SHOP, s); });
      }, onBack, { homeText: true });
  }

  root.MemberDrawDetail = { createRecord: createRecord, open: open, noHtml: noHtml, bindCopy: bindCopy };
})(window);
