/* 切换门店 + 消息通知 + 商家客服微信 / 公众号弹窗
   个人中心改成首页左上角抽屉（member-drawer.js），这里导出会员资料和动作给抽屉用 */
(function (root) {
  'use strict';

  const TAG = '[MINE]';
  const UI = root.MemberUI;
  const ME = { name: '王妮', phone: '177****1159', since: '2025-06-18', staff: '王莉 · 店长' };
  const STORES = [
    { name: '妮采专柜 · 万象城店', addr: '广州市天河区万象城 L2-216', km: 0.8 },
    { name: '集逍美妆 · 白云店', addr: '广州市白云区谢家庄和邱七巷', km: 3.2 },
    { name: '妮采专柜 · 天河店', addr: '广州市天河区体育西路 109 号', km: 5.6 },
    { name: '妮采专柜 · 番禺店', addr: '广州市番禺区市桥大北路 32 号', km: 14.3 }
  ];
  const MSGS = [
    { type: 'pay', title: '佣金到账', text: '好友 赵宁 参与幸运大抽奖，分享佣金 ¥0.50 已到账。', at: '2026-12-02 20:11', read: false },
    { type: 'audit', title: '晒图审核通过', text: '你在 12-02 提交的「冬日修护系列」朋友圈晒图已通过，奖励 10 积分 + ¥1.00 已到账。', at: '2026-12-02 16:03', read: false },
    { type: 'act', title: '幸运大抽奖开始啦', text: '每天 1 次抽奖机会，护理礼盒、精华、面膜等你来抽，活动至 12 月 25 日。', at: '2026-12-01 10:00', read: false },
    { type: 'audit', title: '积分转换审核中', text: '你申请将 300 积分转换为 ¥3.00，门店审核后进入钱包。', at: '2026-11-28 14:10', read: true },
    { type: 'pay', title: '提现已到账', text: '自动提现 ¥50.00 已到账微信零钱。', at: '2026-11-25 09:02', read: true },
    { type: 'act', title: '12 月会员礼品可领取', text: '本月会员礼品已上架，到店刷脸核销即可领取。', at: '2026-11-25 08:00', read: true }
  ];
  const MSG_TYPES = [['all', '全部'], ['act', '活动'], ['audit', '审核'], ['pay', '到账']];
  const MSG_ICON = { act: '活', audit: '审', pay: '¥' };
  const STORE_KEY = 'nicai_member_store_v1';
  let current = 0;
  try {
    const index = Number(localStorage.getItem(STORE_KEY));
    if (Number.isInteger(index) && STORES[index]) current = index;
  } catch (err) { /* 默认门店 */ }
  let msgFilter = 'all';
  const log = function (step, data) { console.log(TAG + ' ' + step, data === undefined ? '' : data); };

  function unread() { return MSGS.filter(function (m) { return !m.read; }).length; }
  /* ---------- 切换门店 ---------- */
  function syncStore() {
    const chip = document.getElementById('hmStoreName');
    if (chip) chip.textContent = STORES[current].name.split(' · ')[0];
    if (root.MemberStore) root.MemberStore.use(current);
  }

  function storesHtml() {
    /* 12-07 客户：每家门店一张描边卡片，当前门店玫瑰色描边 */
    return '<section class="st-list">' + STORES.map(function (s, i) {
      return '<button type="button" class="mu-row st-card' + (i === current ? ' is-cur' : '') + '" data-store="' + i + '"><i class="mu-ico">' + s.name[0] + '</i><span class="mu-main"><b>' + UI.esc(s.name) +
        (i === current ? ' <em class="mu-tag is-brand">当前</em>' : '') + '</b><small>' + UI.esc(s.addr) + '</small></span><span class="mu-end">' + s.km + ' km</span></button>';
    }).join('') + '</section><p class="mu-note">切换后，首页活动、礼品和积分规则按新门店显示；账单和钱包不受影响。</p>';
  }

  function switchStore(i) {
    i = Number(i);
    if (i === current) return;
    const box = UI.dialog('<h3>切换到「' + UI.esc(STORES[i].name) + '」？</h3><p class="mu-sub">首页活动和礼品按新门店显示</p>' +
      '<div class="mu-btns"><button type="button" class="mu-btn ghost" data-close>取消</button><button type="button" class="mu-btn" data-ok>切换</button></div>');
    box.querySelector('[data-ok]').addEventListener('click', function () {
      current = i;
      log('✓ switchStore:', STORES[i].name);
      try { localStorage.setItem(STORE_KEY, String(current)); } catch (err) { /* 会话内仍可切换 */ }
      box.remove();
      syncStore();
      UI.toast('门店已切换');
      UI.refresh('stores');
      /* 从店铺资料点进来的：切换后回到店铺资料，看新门店的信息 */
      UI.back('stores');
    });
  }

  /* ---------- 消息 ---------- */
  function msgHtml() {
    const list = MSGS.filter(function (m) { return msgFilter === 'all' || m.type === msgFilter; });
    return '<div class="mu-chips">' + MSG_TYPES.map(function (t) { return '<button type="button" data-mtype="' + t[0] + '" class="' + (t[0] === msgFilter ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') +
      (unread() ? '<button type="button" data-readall>全部已读</button>' : '') + '</div>' +
      '<section class="mu-list">' + list.map(function (m) {
        return '<button type="button" class="mu-row" data-msg="' + MSGS.indexOf(m) + '"><i class="mu-ico">' + MSG_ICON[m.type] + '</i><span class="mu-main"><b>' + UI.esc(m.title) + (m.read ? '' : '<i class="mu-dot"></i>') +
          '</b><small>' + UI.esc(m.text) + '</small></span><span class="mu-end">' + m.at.slice(5, 16) + '</span></button>';
      }).join('') + '</section>';
  }

  function openMsg(i) {
    const m = MSGS[Number(i)];
    m.read = true;
    UI.sheet('<h3>' + UI.esc(m.title) + '</h3><p class="mu-sub">' + m.at + '</p><p class="mi-msg">' + UI.esc(m.text) + '</p><button type="button" class="mu-btn ghost" data-close>知道了</button>');
    UI.refresh('msg');
  }

  /* ---------- 弹窗：客服微信 / 公众号 ---------- */
  function qrDialog(title, sub, wx) {
    const box = UI.dialog('<h3>' + title + '</h3><p class="mu-sub">' + sub + '</p><div class="mu-qr">' + (root.MemberShare ? root.MemberShare.QR : '') + '</div>' +
      (wx ? '<p class="mu-sub">微信号 ' + wx + '</p>' : '') +
      '<div class="mu-btns"><button type="button" class="mu-btn ghost" data-save>保存二维码</button>' + (wx ? '<button type="button" class="mu-btn" data-copy>复制微信号</button>' : '<button type="button" class="mu-btn" data-close>好的</button>') + '</div>');
    box.querySelector('[data-save]').addEventListener('click', function () { box.remove(); UI.toast('二维码已保存到相册'); });
    if (wx) box.querySelector('[data-copy]').addEventListener('click', function () { UI.copy(wx, '微信号已复制'); });
  }
  function kefu() { log('▶ kefu'); qrDialog('商家客服微信', '王莉 · 店长，扫码或复制微信号添加', 'wangli1032'); }
  function mp() { log('▶ mp'); qrDialog('关注公众号', '活动开始、佣金到账第一时间提醒你'); }

  function onMine(v) {
    if (v === 'address') return root.MemberWxAddress ? root.MemberWxAddress.choose({ onPick: function () { UI.toast('已设为常用地址'); } }) : null;
    if (v === 'kefu') return kefu();
    if (v === 'mp') return mp();
  }

  UI.ready(function () {
    if (!UI) return;
    if (current !== 0) syncStore();
    UI.mount('stores', { title: '我的门店', render: function (body) { body.innerHTML = storesHtml(); UI.on(body, { store: switchStore }); } });
    UI.mount('msg', {
      title: '消息通知',
      render: function (body) {
        body.innerHTML = msgHtml();
        UI.on(body, {
          mtype: function (v) { msgFilter = v; UI.refresh('msg'); },
          readall: function () { MSGS.forEach(function (m) { m.read = true; }); log('⚙ readAll'); UI.refresh('msg'); },
          msg: openMsg
        });
      }
    });
    /* 首页的客服 / 公众号入口是弹窗、会员免费领取滚到首页礼品卡，不是页面：捕获阶段拦下，避免首页提示「尚未制作」 */
    document.addEventListener('click', function (e) {
      const a = e.target.closest('a[data-act="kefu"],a[data-act="mp"],a[data-act="freegift"]');
      if (!a) return;
      e.preventDefault();
      e.stopPropagation();
      const act = a.getAttribute('data-act');
      if (act === 'kefu') kefu();
      else if (act === 'mp') mp();
      else { const card = document.querySelector('#pageHome .gift-card'); if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    }, true);
    root.MemberMine = {
      ME: ME,
      store: function () { return STORES[current]; },
      unread: unread,
      msgs: function () { return MSGS; },   // 首页「消息通知」块用
      openMsg: openMsg,
      act: onMine
    };
    log('▶ boot - unread:', unread());
  });
})(window);
