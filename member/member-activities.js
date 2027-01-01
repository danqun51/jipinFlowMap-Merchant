/* 底部导航「火热活动」：本店所有活动的总入口，沿用活动链接和门店时区（member-campaigns.js）
   12-07 第二版（客户：九宫格图太大、太挤，照「我的查询记录」的样子做）：
   顶部汇总卡（几个进行中、限时几个、一周内截止几个）+ 两张白卡「限时活动」「会员福利」，每张三列宫格
   每格：浅色圆角方块里放活动主图 → 活动名 → 一枚小标签（限时活动写剩几天，≤3 天变红；福利活动写一句话）
   积分兑换角上挂一个「热」（客户重点推积分兑换）；未开始的写开始日期，已结束的变灰
   12-08 客户：图标简约一点 —— 不放产品图，改成和查询记录同一套线条图标 + 同一套浅色底 */
(function (root) {
  'use strict';
  const UI = root.MemberUI;
  const campaigns = root.MemberCampaigns;
  const demoEnded = new URLSearchParams(location.search).get('campaignDemo') === 'ended';
  const DAY = 86400000;
  /* 图标 + 色系（和「我的查询记录」同一套：线条 1.9、浅色渐变底） */
  const I = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  const ICON = {
    lottery: [I('<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M9.17 3.5v17M14.83 3.5v17M3.5 9.17h17M3.5 14.83h17"/>'), 'purple'],
    points: [I('<path d="M3.5 8a2 2 0 012-2h13a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2h-13a2 2 0 01-2-2v-2a2 2 0 000-4z"/><path d="M12 8.8l1 2.1 2.2.3-1.6 1.5.4 2.2-2-1.1-2 1.1.4-2.2-1.6-1.5 2.2-.3z"/>'), 'gold'],
    presale: [I('<path d="M5 8h14l-1.1 10.4a2 2 0 01-2 1.8H8.1a2 2 0 01-2-1.8L5 8z"/><path d="M9 10.5V7a3 3 0 016 0v3.5"/>'), 'blue'],
    special: [I('<path d="M3.8 12.4V5.6a1.8 1.8 0 011.8-1.8h6.8l7.9 7.9a1.8 1.8 0 010 2.5l-6.3 6.3a1.8 1.8 0 01-2.5 0z"/><circle cx="8.4" cy="8.4" r="1.5"/>'), 'rose'],
    gift: [I('<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M4 13h16M12 9v11"/><path d="M12 9c-1.8-3.4-5.5-3.2-5.5-1.2 0 1 1.3 1.2 5.5 1.2zM12 9c1.8-3.4 5.5-3.2 5.5-1.2 0 1-1.3 1.2-5.5 1.2z"/>'), 'coral'],
    sign: [I('<rect x="3.5" y="5" width="17" height="16" rx="3"/><path d="M8 3v4m8-4v4M4 10h16M9 15l2 2 4-4"/>'), 'coral'],
    beauty: [I('<path d="M12 3.5l1.9 4.6 4.6 1.9-4.6 1.9L12 16.5l-1.9-4.6L5.5 10l4.6-1.9z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>'), 'sky']
  };
  /* 福利活动标签上的一句话 */
  const HINT = { special: '天天有特价', gift: '每月免费领', beautyLong: '长期有效', sign: '签到有礼', lottery: '每天抽一次', points: '积分换好礼', presale: '先订后领' };
  const BADGE = { points: '热' };
  const FIRE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21c-3.9 0-6.5-2.7-6.5-6.2 0-3.9 3.3-5.7 3.9-9.8 2.6 1.6 4.4 4 4.4 6.6.9-.7 1.4-1.7 1.6-3 1.9 1.6 3.1 3.7 3.1 6.2 0 3.5-2.6 6.2-6.5 6.2z"/><path d="M12 21c-1.6 0-2.7-1.1-2.7-2.6 0-1.7 1.4-2.4 2.7-4.1 1.3 1.7 2.7 2.4 2.7 4.1 0 1.5-1.1 2.6-2.7 2.6z"/></svg>';
  let boundary;

  function rows(now) {
    return campaigns.catalog.map(function (id) {
      const state = demoEnded && id === 'points' ? 'ended' : campaigns.state(id, now);
      const end = campaigns.endAt(id);
      const left = Number.isFinite(end) ? Math.max(0, Math.ceil((end - now) / DAY)) : Infinity;
      return { id: id, state: state, end: end, left: left, limited: campaigns.isLimited(id) && Number.isFinite(end) };   // 没设结束日期的按长期活动
    }).filter(function (row) { return row.state !== 'ended' || demoEnded; })
      /* 进行中在前；限时的按剩余天数从少到多 */
      .sort(function (a, b) {
        const rank = function (r) { return r.state === 'live' ? 0 : r.state === 'upcoming' ? 1 : 2; };
        const left = function (r) { return r.limited ? r.left : 9999; };   // 长期活动排后面，保持原有先后
        return rank(a) - rank(b) || left(a) - left(b);
      });
  }

  function hero(list) {
    const live = list.filter(function (r) { return r.state === 'live'; });
    const limited = live.filter(function (r) { return r.limited; }).length;
    const soon = live.filter(function (r) { return r.limited && r.left <= 7; }).length;
    return '<section class="ha-hero"><i class="ha-glow"></i><i class="ha-flame">' + FIRE + '</i>' +
      '<div class="ha-head"><span>本店火热活动</span><em>会员专享</em></div>' +
      '<b class="ha-total">' + live.length + '<small>个进行中</small></b>' +
      '<div class="ha-cells"><p><span>限时活动</span><b>' + limited + '</b></p><p><span>会员福利</span><b>' + (live.length - limited) + '</b></p>' +
        '<p class="' + (soon ? 'is-hot' : '') + '"><span>一周内截止</span><b>' + soon + '</b></p></div></section>';
  }

  function tile(row) {
    const id = row.id, state = row.state;
    const a = campaigns.info(id);
    const ico = id === 'beautyLong' ? ICON.beauty : ICON[id] || ICON.gift;
    let label = HINT[id] || '', cls = '';
    if (state === 'ended') label = '已结束';
    else if (state === 'upcoming') label = campaigns.dateText(id, 'start').slice(5) + ' 开始';
    else if (row.limited) { label = row.left <= 1 ? '今天截止' : '剩 ' + row.left + ' 天'; cls = row.left <= 3 ? 'is-bad' : 'is-todo'; }
    const canOpen = state !== 'ended' || (demoEnded && id === 'points');
    let href = a.path;
    if (id === 'sign') href += '?intro=1';
    if (id === 'points' && state === 'ended') href += '?demo=ended';
    if (id === 'beauty') href += '?period=limited';
    const inner = '<span class="ha-ico t-' + ico[1] + '">' + ico[0] +
        (BADGE[id] && state === 'live' ? '<i class="ha-badge">' + BADGE[id] + '</i>' : '') + '</span>' +
      '<b>' + UI.esc(id === 'lottery' ? '限时抽奖' : a.name) + '</b><small class="' + cls + '">' + label + '</small>';
    const attrs = ' data-campaign="' + id + '" class="ha-tile' + (state === 'ended' ? ' is-ended' : '') + '"';
    return canOpen ? '<a' + attrs + ' href="' + href + '">' + inner + '</a>' : '<div' + attrs + '>' + inner + '</div>';
  }

  function card(title, sub, list) {
    return list.length ? '<section class="ha-card"><h5 class="ha-title">' + title + (sub ? '<small>' + sub + '</small>' : '') + '</h5>' +
      '<div class="ha-grid' + (list.length === 4 ? ' ha-four' : '') + '">' + list.map(tile).join('') + '</div></section>' : '';
  }

  function render(body) {
    clearTimeout(boundary);
    const now = Date.now();
    const list = rows(now);
    const limited = list.filter(function (r) { return r.limited; });
    const welfare = list.filter(function (r) { return !r.limited; });
    body.innerHTML = list.length ? hero(list) +
      card('限时活动', '按截止时间排', limited) + card('会员福利', '长期有效', welfare) +
      '<p class="mu-note ha-note">点任意活动进入；限时活动到期后自动下架。</p>' :
      '<p class="ha-empty">本店暂无进行中的活动。</p>';
    const cutoff = Math.min.apply(null, list.map(function (row) { return row.end; }).filter(function (time) { return time > now; }));
    if (Number.isFinite(cutoff)) boundary = setTimeout(function () { UI.refresh('activities'); }, Math.min(cutoff - now, 2147483647));
  }

  UI.ready(function () {
    UI.mount('activities', { title: '火热活动', tab: 3, render: render });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && document.documentElement.dataset.page === 'pageActivities') UI.refresh('activities');
    });
  });
})(window);
