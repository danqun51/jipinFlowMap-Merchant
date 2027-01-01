/* 主题配色：按「位置树」层层设置 —— 全部 → 主页 / 记录与设置 / 分享链接 → 各模块 → 模块里的按钮、标题……
   没单独设置的位置跟随上一级；比如只改「主页 › 每月免费领取」，别的地方不变
   每套主题只有 6 个基础色：渐变浅色、主色、深色、页面底色、强调色、文字色；其余深浅色由这 6 个算出来
   会员在独立「主题配色」页设置（member-theme-settings.js），存在本机；放在 <head> 样式之后，先于页面渲染，避免闪色
   MemberTheme.TREE / node(path) / effective(path) / own(path) / setBranch(path, theme) / clearNode(path) / clearBelow(path) / countBelow(path) / resetAll() */
(function (root) {
  'use strict';

  const KEY = 'nicai_theme_v2';
  const ENABLED = true;
  /* 基础色：l 渐变浅色 / p 主色 / d 深色 / bg 页面底色 / a 强调色 / ink 文字色 */
  const PRESETS = [
    { id: 'rose', name: '玫瑰粉', l: '#e2708a', p: '#c74d66', d: '#b03f56', bg: '#fce4ea', a: '#f2c27e', ink: '#241a1e' },
    { id: 'sakura', name: '樱花粉', l: '#f6a0b9', p: '#e8739a', d: '#cc5580', bg: '#fdeef3', a: '#f6c98a', ink: '#2a1a21' },
    { id: 'coral', name: '珊瑚橘', l: '#ff9a7c', p: '#ef6c4f', d: '#cc4d36', bg: '#fdede6', a: '#ffd27a', ink: '#2b1c17' },
    { id: 'amber', name: '琥珀金', l: '#e3b067', p: '#c48a35', d: '#9b6724', bg: '#f8f0e3', a: '#e9a1a1', ink: '#2a2016' },
    { id: 'mint', name: '薄荷绿', l: '#62c9a4', p: '#2fa27f', d: '#1f7c60', bg: '#e5f4ee', a: '#f4c97a', ink: '#17261f' },
    { id: 'ocean', name: '湖水蓝', l: '#6ea9f0', p: '#3f80d6', d: '#2b60ad', bg: '#e8f0fb', a: '#f6cf86', ink: '#1a2230' },
    { id: 'violet', name: '星空紫', l: '#ab8ef0', p: '#7f61d6', d: '#5d43ae', bg: '#efebfb', a: '#f2c27e', ink: '#211c30' },
    { id: 'mist', name: '雾白极简', l: '#5a5652', p: '#2b2926', d: '#1e1d1b', bg: '#f3f1ee', a: '#c9a27a', ink: '#1e1d1b' },
    { id: 'sauce', name: '酱棕色', l: '#bb7b67', p: '#8f4b40', d: '#66322b', bg: '#f6ebe6', a: '#e9b681', ink: '#34201d' },
    { id: 'rouge', name: '深粉色', l: '#d16892', p: '#ad366c', d: '#81234e', bg: '#f9eaf1', a: '#f5c492', ink: '#331b2a' },
    { id: 'apricot', name: '蜜杏色', l: '#e6b091', p: '#b97a5e', d: '#92573e', bg: '#fbf0e9', a: '#f2d097', ink: '#32231e' },
    { id: 'latte', name: '奶茶棕', l: '#c5a78e', p: '#9a7357', d: '#704d37', bg: '#f5ede4', a: '#deac85', ink: '#30251e' },
    { id: 'blush', name: '裸粉玫瑰', l: '#dba9ad', p: '#b56c79', d: '#894e5a', bg: '#f8edf0', a: '#e9bfa5', ink: '#33252a' },
    { id: 'ash', name: '浅雾灰', l: '#acb1ba', p: '#6c727c', d: '#50565f', bg: '#eff0f2', a: '#ceaf88', ink: '#2a2d33' },
    { id: 'obsidian', name: '曜石黑', l: '#60616a', p: '#202127', d: '#16171c', bg: '#efedf0', a: '#cbb08a', ink: '#232229' },
    { id: 'red', name: '绯红色', l: '#e47a83', p: '#c33f4f', d: '#922636', bg: '#fbeaed', a: '#f5ca91', ink: '#371e25' }
  ];

  /* 位置树：sel = 作用的元素（CSS 变量往下继承，越深的设置越优先）；go = 「去看看」跳到哪里（member-drawer.js 解释） */
  const H = '#pageHome ';
  const SHOWCASE = H + '.hm-blocks > .is-top:not(.is-top2) > .bt-hero';
  const TREE = { id: 'all', name: '全部页面', desc: '三处一起换', children: [
    { id: 'home', name: '主页', desc: '首页、签到弹窗、悬浮入口', def: 'rose', sel: ':root, #pageHome, .sp-mask, .sp-fab, .sp-done', go: 'home', links: ['records/detail/lottery', 'records/detail/show'], children: [
      { id: 'top', name: '顶栏', sel: H + '> .hm-top', go: 'home:.hm-top', children: [
        { id: 'shop', name: '门店名片', sel: H + '.hm-shop', go: 'home:.hm-shop' },
        { id: 'me', name: '头像', sel: H + '.hm-me', go: 'home:.hm-me' }
      ] },
      { id: 'showcase', name: '首页主推大图', desc: '顶部橱窗的第一张大图，活动换上去也用这个颜色', sel: SHOWCASE, go: 'home:.hm-blocks > .is-top:not(.is-top2) > .bt-hero' },
      { id: 'beauty', name: '最惠变美项目', sel: H + '[data-block="beauty"]', go: 'home:[data-block="beauty"]', children: [
        { id: 'hero', name: '主推大图', sel: H + '[data-block="beauty"] .bt-hero', go: 'home:[data-block="beauty"]' },
        { id: 'items', name: '小卡', sel: H + '[data-block="beauty"] .hm-mini', go: 'home:[data-block="beauty"]' }
      ] },
      { id: 'lottery', name: '幸运抽奖卡片', sel: H + '[data-block="lottery"]', go: 'home:[data-block="lottery"]' },
      { id: 'wallet', name: '我的钱包', sel: H + '[data-block="wallet"]', go: 'home:[data-block="wallet"]' },
      { id: 'notice', name: '店家公告', sel: H + '[data-block="notice"]', go: 'home:[data-block="notice"]' },
      { id: 'gift', name: '每月免费领取', sel: H + '[data-block="gift"]', go: 'home:[data-block="gift"]', children: [
        { id: 'head', name: '标题与月份', sel: H + '[data-block="gift"] .sec-head', go: 'home:[data-block="gift"]' },
        { id: 'claim', name: '免费领取按钮', sel: H + '[data-block="gift"] .gm-right', go: 'home:[data-block="gift"]' },
        { id: 'acts', name: '分享 / 详情按钮', sel: H + '[data-block="gift"] .gift-acts', go: 'home:[data-block="gift"] .gift-acts' }
      ] },
      { id: 'presale', name: '预售领取', sel: H + '[data-block="presale"]', go: 'home:[data-block="presale"]' },
      { id: 'special', name: '今日特价', sel: H + '[data-block="special"]', go: 'home:[data-block="special"]' },
      { id: 'board', name: '消息 / 查询记录卡', sel: H + '[data-block="board"]', go: 'home:[data-block="board"]' },
      { id: 'tabbar', name: '底部导航', sel: '#pageHome > .tabbar, #pageActivities > .tabbar', go: 'home:> .tabbar' },
      { id: 'sign', name: '签到弹窗与入口', sel: '.sp-mask, .sp-fab, .sp-done', go: 'sign' }
    ] },
    { id: 'records', name: '记录与设置', desc: '佣金 / 查询记录、提现、店铺资料、个人中心等', def: 'rose',
      sel: '.dw, .mu-page, .mu-mask, #pageBill, #pageRecords, #pageWallet, #pageWithdraw, #pageStore, #pageStores, #pageMsg, #pagePoints, #pageDividend, #pagePromote, #pageSignin, ' +
        '#pageGift, #pageSpecial, #pagePresale, #pageLottery, #pageShow, .bl-layer, .bl-mask, .rec-page', go: 'page:records', children: [
      { id: 'drawer', name: '个人中心', sel: '.dw', go: 'drawer', children: [
        { id: 'dhead', name: '头部与钱包', sel: '.dw-head', go: 'drawer' },
        { id: 'dlist', name: '入口列表', sel: '.dw-list', go: 'drawer' },
        { id: 'dtheme', name: '主题配色卡', sel: '.dw-theme-link', go: 'drawer' }
      ] },
      { id: 'bill', name: '我的佣金记录', sel: '#pageBill', go: 'page:bill', children: [
        { id: 'bhero', name: '余额头卡', sel: '#pageBill .bk-hero', go: 'page:bill' },
        { id: 'bfilter', name: '页签与筛选', sel: '#pageBill .bk-panel', go: 'page:bill' },
        { id: 'blist', name: '记录列表', sel: '#pageBill .bl-list', go: 'page:bill' },
        { id: 'bdetail', name: '记录详情', sel: '.bl-layer', go: 'page:bill' }
      ] },
      { id: 'records', name: '我的查询记录', sel: '#pageRecords', go: 'page:records', children: [
        { id: 'rhero', name: '待处理汇总', sel: '#pageRecords .rg-hero', go: 'page:records' },
        { id: 'rgrid', name: '记录宫格', sel: '#pageRecords .rg-card', go: 'page:records' }
      ] },
      { id: 'withdraw', name: '钱包与提现', sel: '#pageWallet, #pageWithdraw', go: 'withdraw', children: [
        { id: 'wallet', name: '我的钱包', sel: '#pageBill', go: 'page:bill' },
        { id: 'cash', name: '提现记录', sel: '#pageCash', go: 'page:cash' }
      ] },
      { id: 'store', name: '店铺资料与门店', sel: '#pageStore, #pageStores', go: 'page:store' },
      { id: 'info', name: '积分 / 分红 / 推广 / 消息', sel: '#pagePoints, #pageDividend, #pagePromote, #pageMsg, #pageSignin', go: 'page:points' },
      { id: 'detail', name: '活动与领取记录', sel: '#pageGift, #pageSpecial, #pagePresale, #pageLottery, #pageShow, .rec-page', go: 'page:gift', children: [
        { id: 'gift', name: '每月礼品领取记录', sel: '#pageGift', go: 'page:gift' },
        { id: 'special', name: '特价记录', sel: '#pageSpecial', go: 'page:special' },
        { id: 'presale', name: '预售记录', sel: '#pagePresale', go: 'page:presale' },
        { id: 'signin', name: '签到记录', sel: '#pageSignin', go: 'page:signin' },
        { id: 'lottery', name: '抽奖记录', sel: '#pageLottery', go: 'page:lottery' },
        { id: 'show', name: '晒图记录', sel: '#pageShow', go: 'page:showList' }
      ] },
      { id: 'popup', name: '弹窗', sel: '.mu-mask, .bl-mask', go: 'popup' }
    ] },
    { id: 'share', name: '活动与分享', desc: '外链页面、主页卡片与分享弹层', def: 'mist', sel: '.sh-mask, .mn-mask', go: 'url:special.html', children: [
      { id: 'external', name: '外链页面', desc: '五个独立活动页面', go: 'url:special.html', children: [
        { id: 'special', name: '今日特价', go: 'url:special.html?item=goods' },
        { id: 'presale', name: '预售活动', go: 'url:presale.html?plan=products' },
        { id: 'gift', name: '每月免费领取', go: 'url:claim.html' },
        { id: 'beauty', name: '最惠变美项目', go: 'url:beauty.html' },
        { id: 'points', name: '积分兑换', go: 'url:redeem.html' }
      ] },
      { id: 'homecards', name: '主页卡片', desc: '顾客在会员主页看到的活动卡片', go: 'home',
        sel: ':where(#pageHome [data-block="special"], #pageHome [data-block="presale"], #pageHome [data-block="gift"], #pageHome [data-block="lottery"], #pageHome [data-block="beauty"])', links: ['home/special', 'home/presale', 'home/gift', 'home/lottery', 'home/beauty'] },
      { id: 'sheet', name: '分享弹层', sel: '.sh-mask, #shareSheet', go: 'sheet' }
    ] }
  ] };
  const SCOPES = TREE.children;
  const HOME_CARDS = 'share/homecards';

  /* 路径：'home/gift/claim'；建索引 */
  const INDEX = {};
  (function walk(n, path, parent, depth) {
    n.path = path;
    n.parent = parent;
    n.depth = depth;
    INDEX[path] = n;
    (n.children || []).forEach(function (c) { walk(c, path === 'all' ? c.id : path + '/' + c.id, n, depth + 1); });
  })(TREE, 'all', null, 0);

  function preset(id) { return PRESETS.find(function (p) { return p.id === id; }) || PRESETS[0]; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function scopeOf(path) { return path.split('/')[0]; }

  /* ---------- 颜色计算 ---------- */
  function rgb(hex) {
    let h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    const n = parseInt(h, 16);
    return isNaN(n) ? [0, 0, 0] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function hex(c) { return '#' + c.map(function (v) { return Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0'); }).join(''); }
  /** a 往 b 走 t（0~1） */
  function mix(a, b, t) { const x = rgb(a), y = rgb(b); return hex([0, 1, 2].map(function (i) { return x[i] + (y[i] - x[i]) * t; })); }

  /** 6 个基础色 → 页面用到的全部变量（名字沿用 member.css 的 --brand-* / --bg-page / --ink*） */
  function tokens(c) {
    return {
      '--brand-400': c.l, '--brand-500': mix(c.l, c.p, 0.5), '--brand-600': c.p, '--brand-700': c.d,
      '--brand-800': mix(c.d, '#000000', 0.25), '--brand-900': mix(c.d, '#000000', 0.55),
      '--brand-300': mix(c.p, '#ffffff', 0.6), '--brand-200': mix(c.p, '#ffffff', 0.8), '--brand-100': mix(c.p, '#ffffff', 0.9), '--brand-50': mix(c.p, '#ffffff', 0.95),
      '--brand-ink': mix(c.d, '#707070', 0.35),
      '--card-surface': c.surface || '#ffffff', '--bg-page': c.bg, '--bg-page-soft': mix(c.bg, '#ffffff', 0.5),
      '--ink': c.ink, '--ink-2': mix(c.ink, '#ffffff', 0.22), '--ink-3': mix(c.ink, '#ffffff', 0.38), '--ink-4': mix(c.ink, '#ffffff', 0.55),
      '--line': mix(c.p, '#ffffff', 0.92), '--line-soft': mix(c.p, '#ffffff', 0.96), '--pink-line': mix(c.p, '#ffffff', 0.84), '--pink-ink': mix(c.d, '#707070', 0.35),
      '--accent': c.a, '--accent-soft': mix(c.a, '#ffffff', 0.55), '--accent-deep': mix(c.a, '#000000', 0.22)
    };
  }

  /* ---------- 读写 ---------- */
  function defaults() {
    const out = { parts: {} };
    SCOPES.forEach(function (s) { out[s.id] = { preset: s.def, colors: clone(preset(s.def)) }; });
    return out;
  }
  function load() {
    const out = defaults();
    if (!ENABLED) return out;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (err) { saved = null; }
    if (!saved) return out;
    SCOPES.forEach(function (s) { if (saved[s.id] && saved[s.id].colors) out[s.id] = saved[s.id]; });
    if (/^#[0-9a-f]{6}$/i.test(saved.homeBackground || '')) out.homeBackground = saved.homeBackground;
    if (saved.parts) {
      const migrations = { 'share/special':'share/external/special', 'share/presale':'share/external/presale', 'share/gift':'share/external/gift' };
      Object.keys(saved.parts).forEach(function (p) {
        const target = migrations[p] || p;
        if (INDEX[target] && (target === p || !saved.parts[target])) out.parts[target] = saved.parts[p];
      });
    }
    return out;
  }
  let state = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (err) { /* 无痕模式 */ } }

  /** 这个位置自己的设置（主页 / 记录 / 分享 三处总有；更细的位置没单独设置时为 null） */
  function own(path) {
    if (path === 'all') return null;
    if (INDEX[path] && INDEX[path].depth === 1) return state[path];
    return state.parts[path] || null;
  }
  /** 实际生效的配色：自己设置的，或最近一级上级的 */
  function effective(path) {
    let p = path === 'all' || (path === HOME_CARDS && !own(path)) ? 'home' : path;
    if (p === 'home/showcase' && !own(p)) {
      const card = document.querySelector(SHOWCASE)?.parentElement.dataset.block;
      if (card) p = card === 'beauty' ? 'home/beauty/hero' : 'home/' + card;
    }
    while (p) {
      const t = own(p);
      if (t) return t;
      if (INDEX[HOME_CARDS].links.includes(p) && own(HOME_CARDS)) return own(HOME_CARDS);
      p = INDEX[p].parent && INDEX[p].parent.path !== 'all' ? INDEX[p].parent.path : '';
    }
    return state.home;
  }

  function css(selector, colors) {
    const t = tokens(colors);
    return selector + '{' + Object.keys(t).map(function (k) { return k + ':' + t[k]; }).join(';') + '}';
  }

  /** 特价 / 预售活动页（雾白皮肤 .sk-mist）：只换按钮、价格、底色几项；用「雾白极简」时不改动 */
  function shareCss(th) {
    if (th.preset === 'mist' && !th.colors.surface) return '';
    const c = th.colors;
    return '.sk-mist{--acc:' + c.p + ' !important;--acc2:' + c.d + ' !important;--acc-ink:#fff !important;--surf:' + (c.surface || '#ffffff') + ' !important;--ink:' + c.ink + ' !important;--bg:' + c.bg + ' !important;--surf2:' + mix(c.bg, '#ffffff', 0.35) + ' !important;' +
      '--line:' + mix(c.p, '#ffffff', 0.86) + ' !important;--hero-bg:linear-gradient(180deg,' + mix(c.p, '#ffffff', 0.86) + ',' + mix(c.bg, '#ffffff', 0.4) + ') !important}.sk-mist .act-hero{background:var(--surf)}';
  }

  function usesLightShowcase(value) {
    return value.preset === 'mist' || (value.preset === 'custom' && value.colors.id === 'mist');
  }

  function homeCardCss() {
    let out = '';
    const group = own(HOME_CARDS);
    const allCards = group || state.home.applyToCards || state.home.preset !== INDEX.home.def;
    INDEX[HOME_CARDS].links.forEach(function (path) {
      if (!allCards && !own(path)) return;
      const card = INDEX[path].sel;
      out += card + '{--t2:var(--brand-700);--t2-bg:var(--brand-100)}' +
        card + ' > .hm-mini{background:linear-gradient(150deg,#fff 30%,var(--brand-100))}' +
        card + ' .duo-tag{background:var(--brand-700)}' +
        card + ' :is(.duo em,.duo-ico){color:var(--brand-700)}' +
        card + '.is-waist > .wc-card{background:linear-gradient(140deg,var(--brand-50),var(--brand-100));border-color:var(--brand-200)}' +
        card + ' .wc-card :is(.gm-btn,.hm-month,.g-act-detail){background:linear-gradient(135deg,var(--brand-600),var(--brand-700));color:#fff}';
    });
    if (allCards || own('home/lottery')) {
      const card = INDEX['home/lottery'].sel;
      out += card + '.is-waist > .lottery-window{background:linear-gradient(125deg,var(--brand-50),var(--brand-100));color:var(--ink);box-shadow:inset 0 0 0 1px var(--brand-200)}' +
        card + ' .lw-go{background:linear-gradient(135deg,var(--brand-600),var(--brand-700))}' +
        card + ' :is(.lw-link,.lw-copy strong,.lw-action b){color:var(--brand-700)}' +
        card + ' .lw-head h2::before{background:var(--brand-600)}';
    }
    const heroes = INDEX[HOME_CARDS].links.filter(function (path) {
      return allCards || own(path);
    }).map(function (path) { return [path, INDEX[path].sel + ' > .bt-hero']; });
    if (own('home/beauty/hero')) heroes.push(['home/beauty/hero', INDEX['home/beauty/hero'].sel]);
    if (own('home/showcase')) {
      out += css(SHOWCASE, own('home/showcase').colors);
      heroes.push(['home/showcase', SHOWCASE]);
    }
    heroes.forEach(function ([path, hero]) {
      const mist = usesLightShowcase(effective(path));
      const gradient = mist ? '#fff 0%,var(--bg-page) 61%,var(--brand-200)' : 'var(--brand-900),var(--brand-800) 48%,var(--brand-700)';
      const title = mist ? 'var(--ink),var(--ink-2)' : '#fff 30%,var(--accent-soft)';
      const action = mist ? 'var(--brand-700),var(--brand-800)' : 'var(--accent-soft),var(--accent)';
      out += hero + '{background:linear-gradient(125deg,' + gradient + ')}' +
        hero + ' .bt-copy h2{background-image:linear-gradient(180deg,' + title + ')}' +
        hero + ' .bt-copy p{color:' + (mist ? 'var(--ink-2)' : 'rgba(255,236,240,.82)') + '}' +
        hero + ' .bt-copy p b{color:' + (mist ? 'var(--brand-900)' : 'var(--accent-soft)') + '}' +
        hero + ' .bt-go{background:linear-gradient(135deg,' + action + ');color:' + (mist ? '#fff' : 'var(--brand-900)') + '}' +
        hero + ' .bt-tag{color:' + (mist ? 'var(--brand-800)' : 'var(--accent-soft)') + '}';
    });
    return out;
  }

  function shareSheetCss() {
    return css('.sh-mask, #shareSheet', effective('share/sheet').colors) +
      ':is(.sh-panel,.sh-dialog,#shareSheet .sh,#shareSheet .sh-share){background:linear-gradient(180deg,var(--bg-page),var(--bg-page-soft));color:var(--ink)}' +
      ':is(.sh-panel h3,.sh-dialog h4,#shareSheet .sh-t,#shareSheet .sh-title){color:var(--brand-800)}' +
      ':is(.sh-opts button,.sh-qr p,#shareSheet .share-it,#shareSheet .sh-s,#shareSheet .sh-sub){color:var(--ink-2)}' +
      ':is(.sh-opts i,.sh-cancel,.sh-chats > button,.sh-card,#shareSheet .share-card,#shareSheet [data-cl="shareClose"]:is(button)){background:var(--card-surface);border:1px solid var(--brand-200)}' +
      ':is(.sh-cancel,.sh-ghost,#shareSheet button[data-cl="shareClose"]){color:var(--brand-800)}' +
      ':is(.sh-main,.sh-poster){background:linear-gradient(145deg,var(--brand-600),var(--brand-800))}' +
      '.sh-poster-wrap .sh-ghost{color:#fff}';
  }

  function apply() {
    let el = document.getElementById('nicaiTheme');
    if (!el) {
      el = document.createElement('style');
      el.id = 'nicaiTheme';
      (document.head || document.documentElement).appendChild(el);
    }
    let out = SCOPES.map(function (s) { return css(s.sel, state[s.id].colors); }).join('');
    /* 单独设置的位置：按层级从浅到深输出，越深越优先 */
    Object.keys(state.parts).map(function (p) { return INDEX[p]; }).filter(function (n) { return n && n.sel; })
      .sort(function (a, b) { return a.depth - b.depth; })
      .forEach(function (n) { out += css(n.sel, state.parts[n.path].colors); });
    /* 当前是特价 / 预售活动页：按「分享链接 › 该页」实际生效的配色 */
    const background = state.homeBackground || state.home.colors.bg;
    const channels = rgb(background).map(function (n) {
      const v = n / 255;
      return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
    });
    const lightness = channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
    out += '#pageHome{--bg-page:' + background + ';--home-bg-ink:' + (lightness > .38 ? '#63515a' : '#fff0f5') + '}';
    out += homeCardCss() + shareSheetCss();
    const ownGift = own('home/gift') || own(HOME_CARDS) || state.home.applyToCards || state.home.preset !== INDEX.home.def;
    const gift = '#pageHome .hm-blocks [data-block="gift"]';
    if (ownGift) out += gift + '.is-waist{background:linear-gradient(140deg,var(--brand-50),var(--brand-100));border-color:var(--brand-200)}';
    if (ownGift || own('home/gift/acts')) {
      out += gift + ' .gift-acts .g-act-share{background:var(--brand-50);border-color:var(--brand-200);color:var(--brand-800)}';
    }
    ['head','claim','acts'].forEach(function (id) {
      if (!ownGift && !own('home/gift/' + id)) return;
      const selector = {head:'.sec-head .hm-month',claim:'.gm-right .gm-btn',acts:'.gift-acts .g-act-detail'}[id];
      out += gift + ' ' + selector + '{background:linear-gradient(135deg,var(--brand-600),var(--brand-700));color:#fff}';
    });
    const file = location.pathname.split('/').pop();
    const external = { 'claim.html':'gift', 'special.html':'special', 'presale.html':'presale', 'beauty.html':'beauty', 'redeem.html':'points' }[file];
    const activity = new URLSearchParams(location.search).get('activity');
    if (external === 'special' || external === 'presale' || external === 'points') out += shareCss(effective('share/external/' + external));
    if (external === 'gift' || external === 'beauty') out += css(':root', effective('share/external/' + external).colors);
    if (activity === 'points') out += css('#pageRedeem', effective('share/external/points').colors) +
      '#pageRedeem{background:var(--bg-page)}#pageRedeem :is(.pr-gift,.pr-order,.pr-wallet){background:var(--card-surface)}';
    el.textContent = out;
    root.dispatchEvent(new Event('member:theme'));
  }

  function setBranch(path, theme) {
    below(path).forEach(function (child) { delete state.parts[child]; });
    if (path === 'home' || path === 'all') delete state.homeBackground;
    if (path === 'all') {
      SCOPES.forEach(function (scope) { state[scope.id] = clone(theme); });
      state.home.applyToCards = true;
    } else if (INDEX[path].depth === 1) {
      state[path] = clone(theme);
      if (path === 'home') state.home.applyToCards = true;
      if (path === 'share') state.parts[HOME_CARDS] = clone(theme);
    } else state.parts[path] = clone(theme);
    save(); apply();
  }
  /** 不再单独设置，跟随上一级（主页 / 记录 / 分享三处则恢复默认） */
  function clearNode(path) {
    const n = INDEX[path];
    if (path === 'all') SCOPES.forEach(function (s) { state[s.id] = { preset: s.def, colors: clone(preset(s.def)) }; });
    else if (n.depth === 1) state[path] = { preset: n.def, colors: clone(preset(n.def)) };
    else delete state.parts[path];
    save(); apply();
  }
  function below(path) {
    const prefixes = path === 'share' || path === HOME_CARDS ? INDEX[HOME_CARDS].links : [];
    return Object.keys(state.parts).filter(function (part) {
      return path === 'all' || part.startsWith(path + '/') ||
        (path === 'home' && part === HOME_CARDS) ||
        (prefixes.length && (part === 'home/showcase' || prefixes.some(function (card) {
          return part === card || part.startsWith(card + '/');
        })));
    });
  }
  function clearBelow(path) { below(path).forEach(function (p) { delete state.parts[p]; }); save(); apply(); }

  root.MemberTheme = {
    getHomeBackground: function () { return state.homeBackground || state.home.colors.bg; },
    setHomeBackground: function (value) {
      if (value && !/^#[0-9a-f]{6}$/i.test(value)) return;
      if (value) state.homeBackground = value.toLowerCase();
      else delete state.homeBackground;
      save(); apply();
    },
    previewUnified: function (theme) {
      if (root.top === root || new URLSearchParams(location.search).get('themePreview') !== '1') return;
      SCOPES.forEach(function (scope) { state[scope.id] = clone(theme); });
      state.parts = {};
      state.home.applyToCards = true;
      delete state.homeBackground;
      apply();
    },
    applyUnified: function (theme) { setBranch('all', theme); },
    usesLightShowcase: usesLightShowcase,
    PRESETS: PRESETS, SCOPES: SCOPES, TREE: TREE, tokens: tokens, mix: mix, preset: preset,
    node: function (path) { return INDEX[path] || null; },
    own: function (path) { const t = own(path); return t ? clone(t) : null; },
    effective: function (path) { return clone(effective(path)); },
    setBranch: setBranch, clearNode: clearNode, clearBelow: clearBelow,
    restore: function (snapshot) { state = clone(snapshot); save(); apply(); },
    countBelow: function (path) { return below(path).length; },
    resetAll: function () { state = defaults(); save(); apply(); },
    get: function () { return clone(state); }
  };
  root.addEventListener('storage', function (event) {
    if (event.key === KEY || event.key === null) { state = load(); apply(); }
  });
  apply();
  /* 在电脑预览的手机外壳里（iframe）：隐藏电脑滚动条，看起来和手机一样（特价 / 预售 / 签到页也带这个脚本） */
  if (root.top !== root) {
    const st = document.createElement('style');
    st.textContent = '*{scrollbar-width:none}*::-webkit-scrollbar{display:none;width:0;height:0}';
    (document.head || document.documentElement).appendChild(st);
  }
})(window);
