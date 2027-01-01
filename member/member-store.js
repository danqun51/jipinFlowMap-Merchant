/* 店铺资料（首页左上角门店名 / 「我的」抽屉 →「店铺资料」）：和商户端「编辑店铺资料」同样的内容，会员这里只看不改，页内可切换门店
   基本信息（Logo / 店铺名称 / 联系人 / 电话 / 营业时间）→ 店员联系方式（拨打 / 复制微信）→ 客服微信二维码 → 门店地址（所在区域 / 详细地址 / 导航）
   二级页：左上角返回首页；导航走 MemberMapNav。门店数据由商户后台「店铺资料」维护，这里是演示数据 */
(function (root) {
  'use strict';

  const TAG = '[STORE]';
  /* 各门店资料（商户后台「店铺资料」维护，这里是演示数据）；顺序和切换门店列表一致 */
  const STORES = [
    {
      name: '妮采专柜 · 万象城店', addr: '广东省广州市天河区天河路 218 号万象城 L2-216', lat: 23.13401, lng: 113.32446,
      region: '广东省 · 广州市 · 天河区', detail: '天河路 218 号 万象城 L2-216',
      desc: '商场里的妮采品牌专柜，主打补水修护与抗初老护理。会员到店可免费皮肤检测，每月有会员礼品领取。',
      hours: '每天 10:00 – 22:00',
      contact: { name: '王莉', role: '店长', tel: '138 2601 1032', wx: 'wangli1032' },
      staff: [
        { name: '王莉', role: '店长', tel: '138 2601 1032', wx: 'wangli1032' },
        { name: '陈晓雯', role: '美容顾问', tel: '139 2215 6408', wx: 'xiaowen_beauty' },
        { name: '林悦', role: '皮肤管理师', tel: '137 1068 2271', wx: 'linyue0627' }
      ]
    },
    {
      name: '集逍美妆 · 白云店', addr: '广东省广州市白云区谢家庄和邱七巷 8 号', lat: 23.305193, lng: 113.368965,
      region: '广东省 · 广州市 · 白云区', detail: '谢家庄和邱七巷 8 号',
      desc: '社区里的护肤小店，主营补水修护、面部护理和到店体验。会员到店可免费皮肤检测，每月有会员礼品领取。',
      hours: '每天 10:00 – 22:00',
      contact: { name: '林小满', role: '店长', tel: '152 8640 3820', wx: 'niejm_jx' },
      staff: [
        { name: '林小满', role: '店长', tel: '152 8640 3820', wx: 'niejm_jx' },
        { name: '周小满', role: '美容顾问', tel: '135 3317 2096', wx: 'xiaoman_zh' }
      ]
    },
    {
      name: '妮采专柜 · 天河店', addr: '广东省广州市天河区体育西路 109 号', lat: 23.13662, lng: 113.32198,
      region: '广东省 · 广州市 · 天河区', detail: '体育西路 109 号 高盛大厦 1F',
      desc: '地铁体育西路站 B 口步行 3 分钟，护理间 6 间，周末建议提前预约。',
      hours: '每天 10:00 – 21:30',
      contact: { name: '黄嘉怡', role: '店长', tel: '136 0021 5530', wx: 'jiayi_tianhe' },
      staff: [
        { name: '黄嘉怡', role: '店长', tel: '136 0021 5530', wx: 'jiayi_tianhe' },
        { name: '苏晴', role: '皮肤管理师', tel: '188 2034 7712', wx: 'suqing_skin' }
      ]
    },
    {
      name: '妮采专柜 · 番禺店', addr: '广东省广州市番禺区市桥大北路 32 号', lat: 22.94786, lng: 113.36483,
      region: '广东省 · 广州市 · 番禺区', detail: '市桥大北路 32 号',
      desc: '番禺老城区门店，停车方便，提供肩颈舒缓与面部深层清洁护理。',
      hours: '每天 09:30 – 21:00',
      contact: { name: '梁静', role: '店长', tel: '139 2899 6018', wx: 'liangjing_py' },
      staff: [
        { name: '梁静', role: '店长', tel: '139 2899 6018', wx: 'liangjing_py' }
      ]
    }
  ];
  /* 当前门店：对象本身不换，只换内容，别的模块（账单详情、导航）拿到的引用一直有效 */
  const STORE = Object.assign({}, STORES[0]);
  const ICON = {
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5c0-1 .8-1.8 1.8-1.8h2.3c.8 0 1.5.5 1.7 1.3l.8 2.6c.2.7-.1 1.4-.7 1.8l-1.2.8a12 12 0 0 0 5.1 5.1l.8-1.2c.4-.6 1.1-.9 1.8-.7l2.6.8c.8.2 1.3.9 1.3 1.7v2.3c0 1-.8 1.8-1.8 1.8C10.3 21 3 13.7 3 7.3z"/></svg>',
    nav: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11 21 3l-8 18-2-8z"/></svg>',
    pin: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 22s7-6.2 7-11.5A7 7 0 0 0 5 10.5C5 15.8 12 22 12 22z"/><circle cx="12" cy="10.3" r="2.6" fill="#fff"/></svg>'
  };
  /* 示意地图：街道 + 河道，只表达「门店在哪」，不是真实地图 */
  const MAP = '<svg class="so-map-bg" viewBox="0 0 320 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
    '<rect width="320" height="140" fill="#EEF0EC"/><path d="M-10 108C60 96 110 124 180 110S290 86 330 96" stroke="#CFE3F2" stroke-width="14" fill="none"/>' +
    '<g stroke="#fff" stroke-linecap="round" fill="none"><path d="M0 42H320M0 76H320M70 0V140M168 0V140M250 0V140" stroke-width="9"/><path d="M118 0 96 140M212 0l18 140" stroke-width="5"/></g>' +
    '<g fill="#E2E6DE"><rect x="80" y="50" width="30" height="18" rx="3"/><rect x="180" y="50" width="56" height="18" rx="3"/><rect x="10" y="8" width="50" height="26" rx="3"/><rect x="262" y="8" width="50" height="26" rx="3"/><rect x="180" y="8" width="24" height="26" rx="3"/></g></svg>';

  const SWITCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/></svg>';
  const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>';
  const SEC = {
    base: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V8l8-4 8 4v12"/><path d="M9 20v-6h6v6M3 20h18"/></svg>',
    staff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.4"/><path d="M3.5 19.5c0-3.1 2.5-5.5 5.5-5.5s5.5 2.4 5.5 5.5"/><path d="M16 5.2a3.3 3.3 0 010 6.1M18 14.5c1.6.8 2.5 2.6 2.5 5"/></svg>',
    addr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-5.6 7-11a7 7 0 10-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    wx: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/></svg>'
  };

  let page = null;

  function log(step, data) { console.log(TAG + ' ' + step, data === undefined ? '' : data); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function share() { return root.MemberShare; }
  function tel(t) { return 'tel:' + String(t).replace(/\s/g, ''); }
  function row(label, value, end) {
    return '<div class="so-row"><span>' + label + '</span><b>' + value + '</b>' + (end || '') + '</div>';
  }
  function head(icon, title, sub) { return '<h5 class="so-h"><i>' + icon + '</i>' + title + (sub ? '<em>' + sub + '</em>' : '') + '</h5>'; }

  function html() {
    const s = STORE;
    const c = s.contact;
    const parts = String(s.name).split(' · ');
    return '<div class="so-app"><header class="so-nav"><button type="button" class="so-back" data-act="back" aria-label="返回">' + BACK + '</button><h1>店铺资料</h1><span></span></header><main class="so-body">' +
      /* 门店名片：Logo + 品牌 / 分店 + 营业状态，下面三个快捷操作 */
      '<section class="so-hero"><i class="so-hero-glow"></i><i class="so-hero-ring"></i>' +
        '<div class="so-hero-top"><span class="so-logo"><img src="assets/draw/real/giftbox.png" alt=""></span>' +
          '<div class="so-hero-main"><h2>' + esc(parts[0]) + (parts[1] ? '<small>' + esc(parts[1]) + '</small>' : '') + '</h2>' +
          '<p><em class="so-open"><i></i>营业中</em>' + esc(s.hours) + '</p></div></div>' +
        '<p class="so-hero-addr">' + SEC.addr + '<span>' + esc(s.detail) + '</span></p>' +
        '<div class="so-quick">' +
          '<a class="so-q" href="' + tel(c.tel) + '"><i>' + ICON.phone + '</i><span>拨打电话</span></a>' +
          '<button type="button" class="so-q" data-act="nav"><i>' + ICON.nav + '</i><span>导航到店</span></button>' +
          '<button type="button" class="so-q" data-act="switch"><i>' + SWITCH + '</i><span>切换门店</span></button>' +
        '</div>' +
      '</section>' +
      /* 基本信息 */
      '<section class="so-card">' + head(SEC.base, '基本信息') +
        '<div class="so-rows">' +
          row('店铺名称', esc(s.name)) +
          row('店铺联系人', esc(c.name) + '<em class="so-role">' + esc(c.role) + '</em>') +
          row('联系电话', esc(c.tel), '<a class="so-mini" href="' + tel(c.tel) + '" aria-label="拨打">' + ICON.phone + '</a>') +
          row('营业时间', esc(s.hours)) +
        '</div>' +
        '<p class="so-intro"><span>门店介绍</span>' + esc(s.desc) + '</p>' +
      '</section>' +
      /* 店员联系方式 */
      '<section class="so-card">' + head(SEC.staff, '店员联系方式', s.staff.length + ' 位') +
        '<div class="so-staff">' + s.staff.map(function (m, i) {
          return '<div class="so-mate"><i class="so-ava a' + (i % 3) + '">' + esc(m.name[0]) + '</i>' +
            '<div class="so-mate-main"><b>' + esc(m.name) + '<em>' + esc(m.role) + '</em></b><small>' + esc(m.tel) + '</small></div>' +
            '<button type="button" class="so-chip" data-act="copyWx" data-wx="' + esc(m.wx) + '">' + SEC.wx + '微信</button>' +
            '<a class="so-chip is-solid" href="' + tel(m.tel) + '">' + ICON.phone + '拨打</a></div>';
        }).join('') + '</div>' +
      '</section>' +
      /* 客服微信（12-05：客服二维码从首页挪到这里，跟着当前门店走） */
      '<section class="so-card so-kefu" id="soKefu">' + head(SEC.wx, '客服微信', '扫码添加') +
        '<div class="so-qr-box"><div class="so-qr">' + (share() ? share().QR : '') + '<i>' + esc(parts[0][0]) + '</i></div>' +
        '<div class="so-qr-info"><b>' + esc(c.name) + '<em>' + esc(c.role) + '</em></b><small>微信号 ' + esc(c.wx) + '</small><p>添加后可咨询活动、预约到店，到账和核销问题也能直接问</p></div></div>' +
        '<div class="so-btns"><button type="button" class="ghost" data-act="saveQr">保存二维码</button><button type="button" data-act="copyWx" data-wx="' + esc(c.wx) + '">复制微信号</button></div>' +
      '</section>' +
      /* 门店地址 */
      '<section class="so-card">' + head(SEC.addr, '门店地址') +
        '<button type="button" class="so-map" data-act="nav" aria-label="导航到店">' + MAP + '<span class="so-pin">' + ICON.pin + '<b>' + esc(parts[1] || s.name) + '</b></span></button>' +
        '<div class="so-addr"><small>' + esc(s.region) + '</small><b>' + esc(s.detail) + '</b></div>' +
        '<div class="so-btns"><button type="button" class="ghost" data-act="copyAddr">复制地址</button><button type="button" data-act="nav">' + ICON.nav + '导航到店</button></div>' +
      '</section>' +
      '</main></div>';
  }

  function onClick(event) {
    const el = event.target.closest('[data-act]');
    if (!el) return;
    const act = el.getAttribute('data-act');
    log('▶ ' + act);
    if (act === 'back') { if (root.goHome) root.goHome(true); }
    else if (act === 'switch') { if (root.MemberUI) root.MemberUI.open('stores', 'store'); }
    else if (act === 'copyWx') share().copy(el.getAttribute('data-wx'), '微信号已复制');
    else if (act === 'saveQr') share().toast('二维码已保存到相册');
    else if (act === 'copyAddr') share().copy(STORE.addr, '地址已复制');
    else if (act === 'nav') root.MemberMapNav.open(STORE, STORE.contact);
  }

  function boot() {
    page = document.getElementById('pageStore');
    if (!page) return;
    page.innerHTML = html();
    page.addEventListener('click', onClick);
    log('▶ boot:', STORE.name);
  }

  /** 切换门店（member-mine.js 切换确认后调用）：换当前门店资料并重画本页 */
  function use(i) {
    const next = STORES[Number(i)];
    if (!next) return;
    Object.keys(STORE).forEach(function (k) { delete STORE[k]; });
    Object.assign(STORE, next);
    if (page) page.innerHTML = html();
    log('⚙ use:', STORE.name);
  }

  root.MemberStore = { STORE: STORE, use: use };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
