/* 首页底部双页签卡（12-06 改版）：消息通知 / 查询记录（原来单独的「消息通知」块和「我的佣金记录」页签不要了，佣金走底部导航）
   · 消息通知：最近 3 条，标题旁显示月日，未读的带「未读」；点一条看详情，底部「查看全部消息」进消息页
   · 查询记录：列出有待办的记录（待核销…），胶囊按钮直达对应记录页，顺序跟「我的查询记录」里的排序一致
   数据：消息 MemberMine.msgs()，查询提示 MemberRecords.groups()；回到首页时重算 */
(function (root) {
  'use strict';

  const TAG = '[HOME_BOARD]';
  const SHOW_MSG = 3;
  const I = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  /* act → [图标, 色系, 说明] */
  const META = {
    presale: [I('<path d="M5 8h14l-1.1 10.4a2 2 0 01-2 1.8H8.1a2 2 0 01-2-1.8L5 8z"/><path d="M9 10.5V7a3 3 0 016 0v3.5"/>'), 'blue', '预售订单到店核销后即可领取'],
    special: [I('<path d="M3.8 12.4V5.6a1.8 1.8 0 011.8-1.8h6.8l7.9 7.9a1.8 1.8 0 010 2.5l-6.3 6.3a1.8 1.8 0 01-2.5 0z"/><circle cx="8.4" cy="8.4" r="1.5"/>'), 'rose', '已购特价请在有效期内到店使用'],
    lottery: [I('<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M9.17 3.5v17M14.83 3.5v17M3.5 9.17h17M3.5 14.83h17"/>'), 'purple', '中奖记录门店审核后可到店领奖'],
    gift: [I('<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M4 13h16M12 9v11"/><path d="M12 9c-1.8-3.4-5.5-3.2-5.5-1.2 0 1 1.3 1.2 5.5 1.2zM12 9c1.8-3.4 5.5-3.2 5.5-1.2 0 1-1.3 1.2-5.5 1.2z"/>'), 'coral', '每月会员礼品到店刷脸核销领取'],
    signin: [I('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.8h17M8.2 3.5v3M15.8 3.5v3M8.8 14.6l2.2 2.2 4.4-4.4"/>'), 'purple', '每日签到得积分与现金'],
    showList: [I('<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 15.5l-5-5L6 19"/>'), 'blue', '朋友圈晒图审核通过得奖励'],
    points: [I('<circle cx="12" cy="12" r="8.5"/><path d="M9 9.5h4.2a2 2 0 010 4H9V9.5zM9 13.5V16"/>'), 'gold', '签到、晒图得积分，可申请兑换为现金'],
    cash: [I('<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/>'), 'gold', '到店消费明细'],
    redeem: [I('<path d="M3.5 8a2 2 0 012-2h13a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2h-13a2 2 0 01-2-2v-2a2 2 0 000-4z"/><path d="M12 8.8l1 2.1 2.2.3-1.6 1.5.4 2.2-2-1.1-2 1.1.4-2.2-1.6-1.5 2.2-.3z"/>'), 'gold', '积分兑换的礼品到店刷脸核销领取']
  };
  /* 消息类型 → [名称, 色系, 图标] */
  const MSG = {
    pay: ['到账', 'green', I('<circle cx="12" cy="12" r="8.5"/><path d="M9 8.5l3 3.5 3-3.5M12 12v5.5M9.2 13.2h5.6M9.2 15.6h5.6"/>')],
    audit: ['审核', 'blue', I('<path d="M12 3.5l7 2.8v5.2c0 4.3-2.9 7.6-7 9-4.1-1.4-7-4.7-7-9V6.3z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/>')],
    act: ['活动', 'purple', I('<path d="M12 3.5l2.4 5 5.4.6-4 3.7 1.1 5.3L12 15.4 7.1 18.1l1.1-5.3-4-3.7 5.4-.6z"/>')]
  };
  let board = null;
  let seg = 0;

  function log(step, data) { console.log(TAG + ' ' + step, data === undefined ? '' : data); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /** '2026-12-03 08:40' → '12月3日' */
  function md(at) { return Number(at.slice(5, 7)) + '月' + Number(at.slice(8, 10)) + '日'; }
  function msgs() { return root.MemberMine && root.MemberMine.msgs ? root.MemberMine.msgs() : []; }

  /* ---------- 消息通知页签 ---------- */
  function msgRow(m, i) {
    const t = MSG[m.type] || MSG.act;
    return '<button type="button" class="hb-row hb-msg' + (m.read ? ' is-read' : '') + '" data-msg="' + i + '">' +
      '<i class="hb-ico t-' + t[1] + '">' + t[2] + '</i>' +
      '<span class="hb-main"><b>' + esc(m.title) + '<em class="is-date">' + md(m.at) + '</em></b><small>' + esc(m.text) + '</small></span>' +
      (m.read ? '<span class="hb-time">' + m.at.slice(11, 16) + '</span>' : '<span class="hb-go t-rose">未读</span>') + '</button>';
  }

  /* ---------- 查询记录页签 ---------- */
  function queryRows() {
    const groups = root.MemberRecords ? root.MemberRecords.groups() : [];
    return groups.reduce(function (a, g) { return a.concat(g[1]); }, []).filter(function (r) { return r[2]; }).map(function (r) {
      return { key: r[0], name: r[1], hint: r[2][0], bad: r[2][1] };
    });
  }
  function goLabel(r) {
    if (r.bad) return '去处理';
    if (/核销/.test(r.hint)) return '去核销';
    if (/未到店/.test(r.hint)) return '去到店';
    return '去查看';
  }
  function queryRow(r) {
    const m = META[r.key] || META.points;
    return '<a class="hb-row" href="javascript:;" data-act="' + r.key + '"><i class="hb-ico t-' + m[1] + '">' + m[0] + '</i>' +
      '<span class="hb-main"><b>' + r.name + '<em class="' + (r.bad ? 'is-bad' : '') + '">' + r.hint + '</em></b><small>' + m[2] + '</small></span>' +
      '<span class="hb-go t-' + (r.bad ? 'bad' : m[1]) + '">' + goLabel(r) + '</span></a>';
  }

  function render() {
    if (!board) return;
    const all = msgs();
    const unread = all.filter(function (m) { return !m.read; }).length;
    const query = queryRows();
    const tabs = [['消息通知', unread], ['查询记录', query.length]];
    let list;
    let foot;
    if (seg === 0) {
      list = all.length ? all.slice(0, SHOW_MSG).map(msgRow).join('') : '<p class="hb-empty">暂无消息</p>';
      foot = '<button type="button" class="hb-all" data-all-msg>查看全部消息' + (all.length > SHOW_MSG ? '（' + all.length + '）' : '') + '<i></i></button>';
    } else {
      list = query.length ? query.map(queryRow).join('') : '<p class="hb-empty">暂无待处理的记录</p>';
      foot = '<a class="hb-all" href="javascript:;" data-act="records">查看全部查询记录<i></i></a>';
    }
    board.setAttribute('data-seg', seg);
    board.innerHTML = '<div class="hb-seg" role="tablist">' + tabs.map(function (t, i) {
      return '<button type="button" role="tab" aria-selected="' + (i === seg) + '" data-seg="' + i + '">' + t[0] + (t[1] ? '<i>' + t[1] + '</i>' : '') + '</button>';
    }).join('') + '</div><div class="hb-list">' + list + '</div>' + foot;
    log('⚙ render', { seg: seg, unread: unread, query: query.length });
  }

  function boot() {
    board = document.getElementById('hmBoard');
    if (!board) return;
    board.addEventListener('click', function (e) {
      const b = e.target.closest('button[data-seg]');
      if (b) { seg = Number(b.getAttribute('data-seg')); render(); return; }
      const m = e.target.closest('[data-msg]');
      if (m && root.MemberMine && root.MemberMine.openMsg) { root.MemberMine.openMsg(m.getAttribute('data-msg')); render(); return; }
      if (e.target.closest('[data-all-msg]') && root.MemberUI) root.MemberUI.open('msg');
    });
    /* 回到首页时重算（各记录页、消息页里状态可能变了） */
    document.addEventListener('member:page', function (e) { if (!e.detail) render(); });
    render();
  }

  root.MemberHomeBoard = { render: function () { render(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
  else setTimeout(boot, 0);
})(window);
