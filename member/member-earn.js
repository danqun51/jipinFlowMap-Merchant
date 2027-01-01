/* 分红 / 会员推广：结构相同（汇总卡 + 状态筛选 + 带好友头像的记录），共用本文件的 earnPage
   分红：好友通过你的分享购买，按订单 8% 计分红，每月 5 日结算进钱包（规则同商户端「分红设置」）
   推广：邀请好友成为会员，门店审核通过后奖励 ¥5
   首页入口：我的分红推广 / 我的销售分红(已结算) / 分红审核失败(未通过) / 分红分享好友(打开分享)；我要推广会员(分享) / 我的会员推广 / 会员推广审核(审核中) */
(function (root) {
  'use strict';

  const UI = root.MemberUI;
  const AVA = [['#FDE7EC', '#C2456A'], ['#E6F0FD', '#2F6FC0'], ['#E7F6EE', '#1F8A55'], ['#FFF1DF', '#B8691A'], ['#EFEAFD', '#6A4FC9'], ['#E3F6F7', '#1C8790']];

  function avatar(name) {
    const c = AVA[Array.from(name).reduce(function (s, ch) { return s + ch.charCodeAt(0); }, 0) % AVA.length];
    return '<i class="mu-ico round" style="background:' + c[0] + ';color:' + c[1] + '">' + UI.esc(name[0]) + '</i>';
  }
  function sum(list, key) { return Math.round(list.reduce(function (s, x) { return s + (x[key] || 0); }, 0) * 100) / 100; }

  const PAGES = {
    dividend: {
      tag: '[DIVIDEND]', title: '我的分红',
      states: [['all', '全部'], ['wait', '待结算'], ['ok', '已结算'], ['bad', '审核失败']],
      share: { title: '妮采会员好物推荐', desc: '通过我的分享下单，会员价更优惠', img: 'assets/draw/real/serum.png', qrTitle: '分享二维码', qrDesc: '好友扫码进入门店小程序下单', qrTip: '长按识别二维码<br>会员价下单' },
      hero: function (list) {
        const wait = list.filter(function (x) { return x.state === 'wait'; });
        return ['本月预估分红', sum(wait, 'reward'), [['累计已结算', UI.money(sum(list.filter(function (x) { return x.state === 'ok'; }), 'reward'))], ['待结算订单', wait.length + ' 笔']], '分享赚分红'];
      },
      row: function (x) { return [x.name + ' 购买 ' + x.goods, x.at + ' · 订单 ' + UI.money(x.order), '+' + UI.money(x.reward)]; },
      note: '好友通过你分享的链接或二维码下单，按订单实付金额 8% 计分红；每月 5 日结算上月分红，结算后进入钱包。订单退款或好友是门店员工，分红取消。',
      data: [
        { name: '周沐', at: '2026-12-02 19:40', goods: '冬日修护套装', order: 599, reward: 47.92, state: 'wait' },
        { name: '张静', at: '2026-12-01 13:05', goods: '焕亮修护精华', order: 198, reward: 15.84, state: 'wait' },
        { name: '何女士', at: '2026-11-27 18:22', goods: '补水面膜 ×2', order: 256, reward: 20.48, state: 'ok', extra: '12-05 已结算到钱包' },
        { name: '陈先生', at: '2026-11-20 11:16', goods: '清透防晒霜', order: 158, reward: 12.64, state: 'bad', reason: '订单已退款，分红取消' },
        { name: '李萌萌', at: '2026-11-12 20:30', goods: '面部护理体验卡', order: 99, reward: 7.92, state: 'ok', extra: '12-05 已结算到钱包' },
        { name: '王莉', at: '2026-11-08 09:50', goods: '保湿精华', order: 168, reward: 13.44, state: 'bad', reason: '好友是门店员工，不参与分红' }
      ]
    },
    promote: {
      tag: '[PROMOTE]', title: '会员推广',
      states: [['all', '全部'], ['wait', '审核中'], ['ok', '已通过'], ['bad', '未通过']],
      share: { title: '邀你成为妮采会员', desc: '注册即领会员礼品，到店免费皮肤检测', img: 'assets/draw/real/giftbox.png', qrTitle: '会员邀请码', qrDesc: '好友扫码注册成为会员', qrTip: '长按识别二维码<br>注册领会员礼品' },
      hero: function (list) {
        const ok = list.filter(function (x) { return x.state === 'ok'; });
        return ['推广奖励', sum(ok, 'reward'), [['已推广', list.length + ' 人'], ['审核中', list.filter(function (x) { return x.state === 'wait'; }).length + ' 人']], '邀请好友'];
      },
      row: function (x) { return [x.name + ' ' + x.phone, '邀请于 ' + x.at, x.state === 'ok' ? '+' + UI.money(x.reward) : '']; },
      note: '好友通过你的邀请码注册会员，门店审核通过后奖励 ¥5 进入钱包；已是会员或资料不全的不通过。',
      data: [
        { name: '赵宁', phone: '139****0071', at: '2026-12-03 08:12', reward: 5, state: 'wait' },
        { name: '李萌萌', phone: '186****2714', at: '2026-11-30 21:05', reward: 5, state: 'ok', extra: '审核人 王莉' },
        { name: '周沐', phone: '177****2210', at: '2026-11-22 15:40', reward: 5, state: 'ok', extra: '审核人 陈宇' },
        { name: '林女士', phone: '133****9081', at: '2026-11-18 10:30', reward: 5, state: 'bad', reason: '已是本店会员，不重复计推广' },
        { name: '吴小姐', phone: '150****3367', at: '2026-11-16 19:02', reward: 5, state: 'wait' }
      ]
    }
  };
  const TAGS = { wait: 'is-wait', ok: 'is-ok', bad: 'is-bad' };

  function earnPage(act) {
    const cfg = PAGES[act];
    const view = { filter: 'all' };
    const log = function (step, data) { console.log(cfg.tag + ' ' + step, data === undefined ? '' : data); };

    function render(body) {
      const h = cfg.hero(cfg.data);
      const names = {};
      cfg.states.forEach(function (s) { names[s[0]] = s[1]; });
      const list = cfg.data.filter(function (x) { return view.filter === 'all' || x.state === view.filter; });
      body.innerHTML = '<section class="mu-hero"><span>' + h[0] + '</span><b><small>¥</small>' + h[1].toFixed(2) + '</b>' +
        '<div class="mu-hero-row">' + h[2].map(function (x) { return '<p>' + x[0] + '<b>' + x[1] + '</b></p>'; }).join('') + '</div>' +
        '<div class="mu-hero-btns"><button type="button" data-do="share">' + h[3] + '</button></div></section>' +
        '<div class="mu-chips">' + cfg.states.map(function (s) {
          const n = s[0] === 'all' ? cfg.data.length : cfg.data.filter(function (x) { return x.state === s[0]; }).length;
          return '<button type="button" data-filter="' + s[0] + '" class="' + (s[0] === view.filter ? 'on' : '') + '">' + s[1] + '<small>' + n + '</small></button>';
        }).join('') + '</div>' +
        (list.length ? '<section class="mu-list">' + list.map(function (x) {
          const r = cfg.row(x);
          return '<div class="mu-row">' + avatar(x.name) + '<span class="mu-main"><b>' + UI.esc(r[0]) + '</b><small>' + UI.esc(r[1]) + '</small>' +
            (x.reason ? '<small class="mu-bad-text">' + UI.esc(x.reason) + '</small>' : x.extra ? '<small>' + UI.esc(x.extra) + '</small>' : '') + '</span>' +
            '<span class="mu-end">' + (r[2] ? '<b class="' + (x.state === 'bad' ? 'is-off' : 'is-in') + '">' + r[2] + '</b>' : '') + '<em class="mu-tag ' + TAGS[x.state] + '">' + names[x.state] + '</em></span></div>';
        }).join('') + '</section>' : '<p class="mu-empty">没有这类记录</p>') +
        '<p class="mu-note">' + cfg.note + '</p>';
    }

    function share() { log('▶ share'); if (root.MemberShare) root.MemberShare.open(cfg.share); }

    UI.mount(act, {
      title: cfg.title,
      render: function (body) {
        render(body);
        UI.on(body, { do: share, filter: function (v) { view.filter = v; UI.refresh(act); } });
      }
    });
    /* 首页入口：data-filter 落到对应状态，data-share 直接打开分享 */
    document.addEventListener('click', function (e) {
      const a = e.target.closest('a[data-act="' + act + '"]');
      if (!a) return;
      view.filter = a.getAttribute('data-filter') || 'all';
      UI.refresh(act);
      if (a.hasAttribute('data-share')) setTimeout(share, 300);
    }, true);
    log('▶ boot - records:', cfg.data.length);
  }

  /** 供「我的记录」显示状态提示：某页某状态的条数 */
  root.MemberEarn = { count: function (act, state) { return PAGES[act].data.filter(function (x) { return x.state === state; }).length; } };

  UI.ready(function () { if (UI) Object.keys(PAGES).forEach(earnPage); });
})(window);
