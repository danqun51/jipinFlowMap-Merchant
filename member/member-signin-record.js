/* 签到记录（我的查询记录 →「签到记录」）：和签到页（sign.html）同一套数据和规则 —— 每天答对 1 题得 +30 积分 + ¥0.19
   · 顶部：连签天数、本月签到天数 / 积分 / 佣金；按钮不在这里直接签到，而是「去签到」跳到签到页答题
   · 日历（可切 11 / 12 月）：已签玫瑰色、失败灰色带叉，点某一天看当天详情
   · 记录列表：每条显示当天的题目和所得，点开看详情（题目、选项、你选了哪个、正确答案、获得多少）
   演示数据和签到页一致（11 月四段 + 12 月 1、2 日，11-16 / 11-24 答错）；在签到页签过今天会一并显示 */
(function (root) {
  'use strict';

  const TAG = '[SIGNIN]';
  const UI = root.MemberUI;
  const campaigns = root.MemberCampaigns;
  const TODAY = '2026-12-03';
  const REWARD = { point: 30, cash: 0.19 };
  const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
  const MONTHS = [[2026, 11], [2026, 12]];
  /* 和签到页同一个题库（顺序一致，演示记录按序号取题） */
  const QUIZ = [
    {"go":"store","cat":"店铺地址","q":"妮采会员礼品到哪家门店领取？","opts":["集逍美妆","妮采官方旗舰店","线上邮寄到家"],"a":0},
    {"go":"store","cat":"店铺地址","q":"集逍美妆门店在哪个城市？","opts":["广州","深圳","上海"],"a":0},
    {"go":"store","cat":"店铺地址","q":"门店营业时间是 10:00 - 22:00，对吗？","opts":["是","否"],"a":0},
    {"go":"sign","cat":"活动宣传","q":"本期签到活动截止到哪一天？","opts":["12 月 15 日","12 月 31 日","长期有效"],"a":1},
    {"go":"sign","cat":"活动宣传","q":"签到活动每天可以签到几次？","opts":["1 次","2 次","3 次"],"a":0},
    {"go":"draw","cat":"活动宣传","q":"中奖后必须本人到店领取，对吗？","opts":["是","否"],"a":0},
    {"go":"cleanser","cat":"产品知识","q":"妮采氨基酸净透洁面乳的净含量是多少？","opts":["50g","100g","150g"],"a":1},
    {"go":"gift","cat":"产品知识","q":"会员礼品需要花钱购买吗？","opts":["免费领取","9.9 元","68 元"],"a":0},
    {"go":"serum","cat":"图库产品","img":"assets/draw/real/serum.png","q":"图中这瓶「冬日修护精华」的容量是多少？","opts":["15ml","30ml","50ml"],"a":1},
    {"go":"cleanser","cat":"图库产品","img":"assets/draw/real/cleanser.png","q":"图中这款洁面乳主打什么？","opts":["美白","温和清洁","祛痘"],"a":1},
    {"go":"gift","cat":"图库产品","img":"assets/draw/real/giftbox.png","q":"图中这个礼盒，会员每月可以免费领取，对吗？","opts":["是","否"],"a":0},
    {"go":"gift","cat":"产品知识","q":"到店领取礼品时要核对手机号，对吗？","opts":["是","否"],"a":0},
    {"cat":"活动链接","link":{"act":"special","item":"facial"},"q":"「焕亮净肤管理」特价一套包含几次护理？","opts":["3 次","5 次","10 次"],"a":1},
    {"cat":"活动链接","link":{"act":"special","item":"lifting"},"q":"「面部紧致护理」今日特价多少钱？","opts":["¥238","¥398","¥520"],"a":0},
    {"cat":"活动链接","link":{"act":"special","item":"serum"},"q":"「玻尿酸修护精华」是多少毫升的？","opts":["15ml","30ml","50ml"],"a":1},
    {"cat":"活动链接","link":{"act":"presale","item":"products"},"q":"「日常好物双享礼」预售价是多少？","opts":["¥1.88","¥19.9","¥198"],"a":0},
    {"cat":"活动链接","link":{"act":"presale","item":"projects"},"q":"「焕亮紧致护理组合」包含哪两项护理？","opts":["焕亮净肤 + 面部紧致","补水 + 美白","祛痘 + 修复"],"a":0},
    {"cat":"活动链接","link":{"act":"presale","item":"goods"},"q":"「日常好物两件套」预售价是多少？","opts":["¥99","¥199","¥299"],"a":1},
    {"cat":"活动链接","link":{"act":"beauty","item":"hydra"},"q":"「水光焕颜护理」会员到店体验价低至几折？","opts":["2.5 折","5 折","8 折"],"a":0}
  ];
  /* 活动链接题挂的单品（和签到页 LINK_ACTS 一致）：详情里显示图片、名称、价格，点「去看看」打开对应活动 */
  const LINK = {
    special: { name: '今日特价', page: 'special.html', items: {
      facial: { name: '焕亮净肤管理', price: '520', img: 'assets/draw/real/mask.png' },
      lifting: { name: '面部紧致护理', price: '238', img: 'assets/draw/real/toner.png' },
      serum: { name: '玻尿酸修护精华 30ml', price: '99', img: 'assets/draw/real/serum.png' } } },
    presale: { name: '预售', page: 'presale.html', items: {
      products: { name: '日常好物双享礼', price: '1.88', img: 'assets/draw/real/giftbox.png' },
      projects: { name: '焕亮紧致护理组合', price: '520', img: 'assets/draw/real/cream.png' },
      goods: { name: '日常好物两件套', price: '199', img: 'assets/draw/real/cleanser.png' } } },
    beauty: { name: '最惠变美项目', page: '', items: {
      hydra: { name: '水光焕颜护理', price: '168', img: 'assets/draw/real/serum.png' } } }
  };
  /* 其他题目对应的入口（店家出题时关联的门店 / 活动 / 产品 / 礼品）：详情里一样有主图、名称和「去看看」
     to：page:xxx 是会员中心里的页面，其他是独立页面地址 */
  const GO = {
    store: { tag: '门店', name: '集逍美妆 · 广州白云店', sub: '白云区谢家庄和邱七巷 8 号 · 10:00-22:00', ico: 'store', btn: '看门店', to: 'page:stores' },
    sign: { tag: '活动', name: '签到领现金 · 12 月活动', sub: '12.1 — 12.31 · 每天答对 1 题领奖励', img: 'assets/draw/coin.png', btn: '去签到', to: 'sign.html' },
    draw: { tag: '活动', name: '幸运抽奖', sub: '每天 1 次 · 护理礼盒、精华、面膜', img: 'assets/draw/real/giftbox.png', btn: '去抽奖', to: 'page:draw' },
    cleanser: { tag: '产品', name: '氨基酸净透洁面乳 100g', sub: '妮采 · 温和清洁', img: 'assets/draw/real/cleanser.png', btn: '产品详情', to: 'product-cleanser.html' },
    serum: { tag: '产品', name: '冬日修护精华 30ml', price: '99', sub: '今日特价同款 · 到店可免费试用', img: 'assets/draw/real/serum.png', btn: '去看看', to: 'special.html?item=goods' },
    gift: { tag: '会员礼品', name: '每月免费领取 · 会员礼盒', price: '0', sub: '会员免费领 · 到店核销', img: 'assets/draw/real/giftbox.png', btn: '去领取', to: 'claim.html' }
  };
  const STORE_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5L5.6 4.8A1.2 1.2 0 016.7 4h10.6a1.2 1.2 0 011.1.8L20 9.5"/><path d="M4 9.5c0 1.4 1.1 2.5 2.7 2.5S9.3 10.9 9.3 9.5c0 1.4 1.2 2.5 2.7 2.5s2.7-1.1 2.7-2.5c0 1.4 1.1 2.5 2.6 2.5S20 10.9 20 9.5"/><path d="M5.5 12v7.2h13V12M10 19.2v-4.2h4v4.2"/></svg>';
  /** 某条记录的入口卡数据：活动链接题 → 挂的单品；其他 → GO 里关联的入口 */
  function entryOf(r) {
    const lk = linkOf(r.link);
    if (lk) return { tag: lk.a.name, name: lk.it.name, price: lk.it.price, sub: '签到题目关联', img: lk.it.img, btn: lk.act === 'presale' ? '查看预售方案' : '查看详情',
      to: campaigns.itemUrl(lk.act, lk.id), ended: campaigns.isEnded(lk.act), soon: lk.a.name + '页面筹备中' };
    if (r.link) {
      const act = r.link.act;
      const extras = {
        lottery: { ...GO.draw, btn: '查看抽奖活动' },
        points: { tag: '活动', name: '积分兑换', sub: '用积分兑换礼品', img: 'assets/draw/real/giftbox.png', btn: '查看积分礼品' },
        gift: GO.gift
      };
      if (extras[act]) {
        const localPage = { lottery: 'page:draw', points: 'page:redeem' }[act];
        return { ...extras[act], to: localPage || campaigns.itemUrl(act, r.link.item), ended: campaigns.isEnded(act) };
      }
    }
    const entry = GO[r.go];
    const activity = { sign: 'sign', draw: 'lottery', gift: 'gift' }[r.go];
    return entry ? { ...entry, ended: !!activity && campaigns.isEnded(activity) } : null;
  }
  function linkOf(l) {
    const a = l && LINK[l.act];
    const it = a && a.items[l.item];
    return it ? { act: l.act, id: l.item, a: a, it: it } : null;
  }
  const SEGS = [['2026-11-01', '2026-11-05'], ['2026-11-08', '2026-11-14'], ['2026-11-17', '2026-11-23'], ['2026-11-25', '2026-11-29'], ['2026-12-01', '2026-12-02']];
  let month = 1;          // 正在看第几个月（MONTHS 下标）
  let showAll = false;
  const log = function (step, data) { console.log(TAG + ' ' + step, data === undefined ? '' : data); };

  function pad(n) { return String(n).padStart(2, '0'); }
  function fmt(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function money(n) { return Number(n).toFixed(2); }
  function dayLabel(k) { const d = new Date(k.replace(/-/g, '/')); return (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日 · 星期' + WEEK[d.getDay()]; }

  /** 全部记录：{ 'yyyy-mm-dd': { ok, point, cash, cat, q, opts, a, pick, reason } } */
  function data() {
    const o = {};
    let n = 0;
    SEGS.forEach(function (s) {
      const a = new Date(s[0].replace(/-/g, '/'));
      const b = new Date(s[1].replace(/-/g, '/'));
      while (a <= b) {
        const it = QUIZ[n++ % QUIZ.length];
        o[fmt(a)] = { ok: true, point: REWARD.point, cash: REWARD.cash, cat: it.cat, q: it.q, opts: it.opts, a: it.a, pick: it.a, img: it.img, link: it.link, go: it.go };
        a.setDate(a.getDate() + 1);
      }
    });
    const f1 = QUIZ[6], f2 = QUIZ[3];
    o['2026-11-16'] = { ok: false, reason: '严格模式：答错即判定失败，本次不发奖励', cat: f1.cat, q: f1.q, opts: f1.opts, a: f1.a, pick: 2, go: f1.go };
    o['2026-11-24'] = { ok: false, reason: '答错后重答机会已用完，当日未获得奖励', cat: f2.cat, q: f2.q, opts: f2.opts, a: f2.a, pick: 0, go: f2.go };
    /* 纯问答题（店家自己出的题，不关联产品 / 活动）：卡片上直接显示题目和答案 */
    o['2026-11-28'] = { ok: true, point: REWARD.point, cash: REWARD.cash, cat: '店铺地址', q: '集逍美妆门店节假日正常营业吗？', opts: ['正常营业', '节假日休息'], a: 0, pick: 0 };
    o['2026-11-21'] = { ok: true, point: REWARD.point, cash: REWARD.cash, cat: '活动宣传', q: '会员积分可以在门店兑换什么？', opts: ['门店礼品和护理项目', '现金', '话费充值'], a: 0, pick: 0 };
    /* 今天在签到页签过（同一会话）：带上当时答的题（图库图片、挂的单品也一起） */
    try {
      const t = JSON.parse(sessionStorage.getItem('nicai_signed_today') || 'null');
      const same = t && QUIZ.filter(function (x) { return x.q === t.q; })[0];
      if (t) o[TODAY] = { ok: true, point: t.point || 0, cash: t.cash || 0, cat: t.cat || '每日签到', q: t.q || '', opts: t.opts || [], a: t.a, pick: t.pick, img: t.img, link: t.link || (same && same.link), go: t.go || (same && same.go) };
    } catch (err) { /* 无痕模式 */ }
    return o;
  }

  function streak(all) {
    const d = new Date(TODAY.replace(/-/g, '/'));
    if (!(all[TODAY] && all[TODAY].ok)) d.setDate(d.getDate() - 1);
    let n = 0;
    while (all[fmt(d)] && all[fmt(d)].ok) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  function heroHtml(all) {
    const m = MONTHS[1];
    const prefix = m[0] + '-' + pad(m[1]);
    const mine = Object.keys(all).filter(function (k) { return k.indexOf(prefix) === 0 && all[k].ok; });
    const pts = mine.reduce(function (s, k) { return s + all[k].point; }, 0);
    const cash = mine.reduce(function (s, k) { return s + all[k].cash; }, 0);
    const done = all[TODAY] && all[TODAY].ok;
    return '<section class="mu-hero sr-hero"><span>已连续签到</span><b>' + streak(all) + '<small> 天</small></b>' +
      '<div class="mu-hero-row"><p>本月签到<b>' + mine.length + ' 天</b></p><p>本月积分<b>+' + pts + '</b></p><p>本月佣金<b>¥' + money(cash) + '</b></p></div>' +
      '<div class="mu-hero-btns"><button type="button" data-sr="go">' + (done ? '今日已签到 · 去签到页看看' : '去签到 · 答对 1 题领 +' + REWARD.point + ' 积分') + '</button></div></section>';
  }

  function calendarHtml(all) {
    const y = MONTHS[month][0], m = MONTHS[month][1];
    const first = new Date(y, m - 1, 1).getDay();
    const days = new Date(y, m, 0).getDate();
    let cells = '';
    for (let i = 0; i < first; i++) cells += '<span></span>';
    for (let d = 1; d <= days; d++) {
      const k = y + '-' + pad(m) + '-' + pad(d);
      const r = all[k];
      const cls = r ? (r.ok ? 'is-on' : 'is-fail') : k === TODAY ? 'is-today' : k < TODAY ? 'is-miss' : '';
      cells += r ? '<button type="button" class="' + cls + '" data-day="' + k + '">' + d + '</button>' : '<span class="' + cls + '">' + d + '</span>';
    }
    return '<section class="mu-card sr-cal-card"><h5><button type="button" class="sr-nav" data-month="-1"' + (month === 0 ? ' disabled' : '') + ' aria-label="上个月">‹</button>' +
      '<span>' + y + ' 年 ' + m + ' 月</span><button type="button" class="sr-nav" data-month="1"' + (month === MONTHS.length - 1 ? ' disabled' : '') + ' aria-label="下个月">›</button></h5>' +
      '<div class="sg-cal sr-cal">' + WEEK.map(function (w) { return '<b>' + w + '</b>'; }).join('') + cells + '</div>' +
      '<p class="sr-legend"><i class="on"></i>已签到<i class="fail"></i>答错未领<i class="miss"></i>没签　点日期看当天题目</p></section>';
  }

  /** 选项前的字母；是 / 否题不加 */
  function optLabel(r, i) {
    const yn = r.opts.length === 2 && /^[是否]$/.test(r.opts[0]);
    return (yn ? '' : 'ABCD'[i] + '. ') + r.opts[i];
  }
  /** 答案行：答对一行绿色；答错两行（你选的红、正确答案绿） */
  function ansHtml(r) {
    if (!r.opts || !r.opts.length || r.a == null) return '';
    if (r.pick === r.a) return '<span class="sc-ans ok"><i>答案</i><span>' + UI.esc(optLabel(r, r.a)) + '</span><em>✓ 答对</em></span>';
    return (r.pick != null && r.pick >= 0 ? '<span class="sc-ans bad"><i>你选</i><span>' + UI.esc(optLabel(r, r.pick)) + '</span><em>✕ 答错</em></span>' : '') +
      '<span class="sc-ans ok"><i>正确</i><span>' + UI.esc(optLabel(r, r.a)) + '</span></span>';
  }

  /** 顶部汇总：替掉重复的「签到记录」标题（12-06 客户：顶部太简单、和下面不搭）—— 累计签到 / 积分 / 佣金 + 连签天数 */
  function sumHtml(all, keys) {
    const ok = keys.filter(function (k) { return all[k].ok; });
    const pts = ok.reduce(function (n, k) { return n + all[k].point; }, 0);
    const cash = ok.reduce(function (n, k) { return n + all[k].cash; }, 0);
    return '<section class="sr-sum"><div class="ss-top"><b>我的签到</b><em>已连续签到 <i>' + streak(all) + '</i> 天</em></div>' +
      '<div class="ss-cells"><p><b>' + ok.length + '<small>次</small></b><span>累计签到</span></p>' +
      '<p><b>+' + pts + '</b><span>累计积分</span></p>' +
      '<p><b><small>¥</small>' + money(cash) + '</b><span>累计佣金</span></p></div></section>';
  }

  function recordsHtml(all) {
    const keys = Object.keys(all).sort().reverse();
    const shown = showAll ? keys : keys.slice(0, 6);
    /* 每条一张卡片，每张都以「题目 + 答案」为主（12-06 客户）：
       头：日期块（日 / 月）+ 星期 · 题型 + 签到成功 / 失败；中：题目、答案；
       有关联产品 / 活动的，下面再挂一条小产品条（小图、类型、名称、价格）；底：所得 +「具体详情」 */
    return sumHtml(all, keys) + '<p class="sr-cards-h">签到明细<small>点卡片看具体详情</small></p><div class="sr-cards">' + shown.map(function (k) {
      const r = all[k];
      const en = entryOf(r);
      const d = new Date(k.replace(/-/g, '/'));
      return '<button type="button" class="sr-card' + (r.ok ? '' : ' is-bad') + '" data-day="' + k + '">' +
        '<span class="sc-top"><span class="sc-day"><b>' + d.getDate() + '</b><small>' + (d.getMonth() + 1) + ' 月</small></span>' +
          '<span class="sc-wk">星期' + WEEK[d.getDay()] + '<small>' + UI.esc(campaigns.questionLabel(r.cat, r.link && r.link.act) || '每日签到') + '</small></span>' +
          '<em class="sr-st ' + (r.ok ? 'ok' : 'bad') + '">' + (r.ok ? '✓ 签到成功' : '✕ 签到失败') + '</em></span>' +
        (r.q ? '<span class="sc-ask"><i>题</i><span>' + UI.esc(r.q) + '</span></span>' + ansHtml(r) : '') +
        (en ? '<span class="sc-prod"><span class="sc-pic">' + (en.ico === 'store' ? '<i class="sc-ico">' + STORE_ICO + '</i>' : '<img src="' + en.img + '" alt="">') + '</span>' +
            '<span class="sc-info"><span><em class="sc-tag">' + UI.esc(en.tag) + '</em>' + UI.esc(en.name) + '</span>' +
            '<small>' + (en.price ? '<i>¥' + en.price + '</i>' : '') + UI.esc(en.ended ? '活动已结束' : en.sub) + '</small></span><i class="sc-arr">›</i></span>' : '') +
        '<span class="sc-foot">' + (r.ok ? '<b>+' + r.point + ' 积分</b><small>佣金 ¥' + money(r.cash) + '</small>' : '<b class="is-none">当天未得奖励</b>') +
          '<i class="sc-more">具体详情 ›</i></span></button>';
    }).join('') + '</div>' +
      (keys.length > 6 ? '<button type="button" class="sr-more" data-sr="more">' + (showAll ? '收起' : '查看全部 ' + keys.length + ' 次') + '</button>' : '');
  }

  /** 某天详情：题目、选项（你选的 / 正确答案）、获得多少 */
  function openDay(k) {
    const r = data()[k];
    if (!r) return;
    const opts = (r.opts || []).map(function (t, i) {
      const right = i === r.a, mine = i === r.pick;
      const cls = right ? 'right' : mine ? 'wrong' : '';
      const tag = right && mine ? '你选的 · 正确' : right ? '正确答案' : mine ? '你选的' : '';
      return '<li class="' + cls + '"><em>' + (r.opts.length === 2 && /^[是否]$/.test(r.opts[0]) ? '' : 'ABCD'[i]) + '</em><span>' + UI.esc(t) + '</span>' + (tag ? '<i>' + tag + '</i>' : '') + '</li>';
    }).join('');
    /* 有关联产品 / 活动：像平时详情页里的商品块 —— 白底、左图右文（类型、名称、价格 / 说明），下面一个「去看看详情」按钮；
       12-06 客户：不要签到成功弹窗那种大反差、大图 */
    const en = entryOf(r);
    const head = '<header class="sr-summary ' + (r.ok ? 'ok' : 'bad') + '"><span class="sr-summary-mark" aria-hidden="true">' + (r.ok ? '✓' : '×') +
      '</span><div><h3>' + (r.ok ? '签到成功' : '签到失败') + '</h3><p>' + dayLabel(k) + '</p></div></header>' +
      (en ? '<div class="sr-prod"><div class="sd-row"><span class="sd-pic">' + (en.ico === 'store' ? '<i class="sd-ico">' + STORE_ICO + '</i>' : '<img src="' + en.img + '" alt="">') + '</span>' +
          '<span class="sd-info"><em class="sc-tag">' + UI.esc(en.tag) + '</em><b>' + UI.esc(en.name) + '</b>' +
          (en.price ? '<span class="sd-price"><i>¥</i>' + en.price + '</span>' : '') + '<small>' + UI.esc(en.sub) + '</small></span></div>' +
          (en.ended ? '<p class="sd-ended">活动已结束</p>' :
            '<button type="button" class="sd-go" data-sr-link="1">' + (en.btn === '去看看' ? '去看看详情' : en.btn) + ' ›</button>') + '</div>' : '');
    /* 没有关联卡时，图库产品题还要把题目里的图放出来 */
    const media = !en && r.img && r.cat === '图库产品' ? '<div class="sr-media"><img src="' + UI.esc(r.img) + '" alt=""><span>商品图库</span></div>' : '';
    const box = UI.sheet(head +
      '<div class="sr-gain ' + (r.ok ? 'ok' : 'bad') + '">' + (r.ok
        ? '<p><span>积分</span><b>+' + r.point + '</b></p><i></i><p><span>佣金</span><b>¥' + money(r.cash) + '</b></p>'
        : '<p class="sr-why">' + UI.esc(r.reason || '本次答题未答对，当日未获得奖励') + '</p>') + '</div>' +
      (r.q ? '<div class="sr-q"><p class="sr-q-k">当天的题目<span class="mu-tag is-brand">' + UI.esc(campaigns.questionLabel(r.cat, r.link && r.link.act)) + '</span></p><h4>' + UI.esc(r.q) + '</h4>' + media + '<ol class="sr-opts">' + opts + '</ol></div>' : '') +
      root.ServiceReview.card('signin-'+k)+
      '<button type="button" class="mu-btn ghost" data-close>知道了</button>');
    if (en) box.addEventListener('click', function (e) { if (e.target.closest('[data-sr-link]')) { box.remove(); goEntry(en); } });
    log('▶ day', k);
  }

  /** 打开入口：会员中心里的页面（门店、抽奖）直接切过去，返回回到签到记录；其他跳独立页面；没页面的先提示 */
  function goEntry(en) {
    log('▶ entry', en.to || en.name);
    if (en.ended) return UI.toast('活动已结束');
    if (!en.to) return UI.toast(en.soon || '页面筹备中');
    if (en.to.indexOf('page:') === 0) return UI.open(en.to.slice(5), 'signin');
    location.href = en.to;
  }

  function render(body) {
    const all = data();
    body.innerHTML = recordsHtml(all) +   /* 12-06 客户：顶部连签卡和日历都去掉，只留记录列表（签到入口在「我的查询记录」顶部签到条） */
      '<p class="mu-note">每天在签到页答对 1 题得 +' + REWARD.point + ' 积分和 ¥' + money(REWARD.cash) + ' 佣金，连签 7 天开惊喜礼盒；断签后重新计算。</p>';
  }

  /* 给「我的查询记录」顶部签到条用：今天签没签、连签几天、每次奖励 */
  root.MemberSigninState = function () {
    const all = data();
    return { done: !!(all[TODAY] && all[TODAY].ok), failed: !!(all[TODAY] && !all[TODAY].ok), streak: streak(all), point: REWARD.point, cash: REWARD.cash };
  };

  UI.ready(function () {
    if (!UI) return;
    UI.mount('signin', {
      title: '签到记录',
      render: function (body) {
        render(body);
        body.addEventListener('click', function (e) {
          const d = e.target.closest('[data-day]');
          if (d) return openDay(d.getAttribute('data-day'));
          const m = e.target.closest('[data-month]');
          if (m && !m.disabled) { month = Math.max(0, Math.min(MONTHS.length - 1, month + Number(m.getAttribute('data-month')))); return render(body); }
          const a = e.target.closest('[data-sr]');
          if (!a) return;
          if (a.getAttribute('data-sr') === 'go') { const t = data()[TODAY]; location.href = t && t.ok ? 'sign.html' : 'sign.html?go=1'; }
          else if (a.getAttribute('data-sr') === 'more') { showAll = !showAll; render(body); }
        });
      }
    });
    log('▶ boot');
  });
})(window);
