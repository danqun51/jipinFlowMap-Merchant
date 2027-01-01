/* 我的查询记录（底部导航第 3 个）：九宫格排版，顶部汇总待处理事项，每格角标是待办数（客户 12-04）
   活动记录：预售 / 特价 / 抽奖 / 每月礼品 / 积分兑换 / 签到 / 晒图 / 最惠变美；消费与积分：消费记录（原在佣金页）/ 积分记录（12-07）（12-05 改版：入口四个字，分红、会员推广下架）
   每行末尾直接提示待办（待核销、审核失败），不用点进去也知道有没有事
   行是 <a data-act>，沿用首页路由和各页的落点参数；从这里进去的页面返回时回到本页（member-home.js backTo）
   「自定义快捷入口」选满 8 个后保存，剩余入口仍可在其他记录中查找。 */
(function (root) {
  'use strict';

  const TAG = '[RECORDS]';
  const UI = root.MemberUI;
  const log = function (step, data) { console.log(TAG + ' ' + step, data === undefined ? '' : data); };
  /* v2（12-07）：「积分兑换」挪到活动记录，消费与积分里新加「积分记录」（act=points）；旧版 v1 里的 points 是积分兑换，读取时改名 */
  const KEY = 'nicai_records_layout_v2';
  const LIMIT = 8;
  const OLD_KEY = 'nicai_records_layout_v1';
  const SORT_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16M7 20l-3-3M7 4L4 7M17 20V4M17 4l3 3M17 20l3-3"/></svg>';

  /** 会员自己的排序与隐藏：{ order: [act…], off: [act…] } */
  function prefs() {
    function clean(items) { return Array.isArray(items) ? Array.from(new Set(items)) : []; }
    function migrate(items) { return clean(Array.isArray(items) ? items.map(function (id) { return id === 'points' ? 'redeem' : id; }) : []); }
    try {
      const p = JSON.parse(localStorage.getItem(KEY));
      if (p) return { order: clean(p.order), off: clean(p.off), custom: p.custom === true };
      const old = JSON.parse(localStorage.getItem(OLD_KEY));
      if (old) return { order: migrate(old.order), off: migrate(old.off) };
    } catch (err) { /* 坏数据当没有 */ }
    return { order: [], off: [] };
  }
  function savePrefs(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); return true; } catch { return false; } }
  /** 按保存的顺序排；新加的项排在后面，保持原有先后 */
  function arrange(items, p) {
    const pos = function (r) { const k = p.order.indexOf(r[0]); return k < 0 ? 999 + items.indexOf(r) : k; };
    return items.slice().sort(function (a, b) { return pos(a) - pos(b); });
  }

  function count(data, test) { return data ? data.INITIAL.filter(test).length : 0; }
  function earn(act, state) { return root.MemberEarn ? root.MemberEarn.count(act, state) : 0; }
  /** [文案, 是否醒目]；0 条不提示 */
  function hint(n, text, bad) { return n ? [n + ' ' + text, bad] : null; }

  /** 积分账本（member-points-data.js）：兑换待核销、转换审核中 */
  function pointsBook() {
    try { return root.MemberPointsData ? root.MemberPointsData.read(localStorage) : null; } catch (err) { return null; }
  }

  function groups() {
    const special = root.MemberSpecialData;
    const p = prefs();
    const book = pointsBook();
    const redeemWait = book ? book.redemptions.filter(function (r) { return r.state === 'pending' || r.addon?.state === 'pending'; }).length : 0;
    const convWait = book ? book.conversions.filter(function (c) { return c.state === 'pending'; }).length : 0;
    const categories = [
      ['活动记录', [
        ['presale', '预售记录', hint(count(root.MemberPresaleData, function (r) { return r.state === 'unredeemed'; }), '笔待核销')],
        ['special', '特价记录', hint(count(special, function (r) { return special.statusOf(r) === 'wait'; }), '笔未到店')],
        ['lottery', '抽奖记录', hint(count(root.MemberLotteryData, function (r) { return r.state === 'review'; }), '笔待核销')],
        ['gift', '每月礼品', hint(count(root.MemberGiftData, function (r) { return r.state === 'pending'; }), '份待核销')],
        ['redeem', '积分兑换', hint(redeemWait, '份待核销')],
        ['signin', '签到记录', null],
        ['showList', '晒图记录', hint(count(root.MemberShowData, function (r) { return r.state === 'pending'; }), '张待审核')],
        ['beautyRec', '最惠变美', null]
      ]],
      ['消费与积分', [
        ['cash', '消费记录', null],
        ['points', '积分记录', hint(convWait, '笔转换待核销')]
      ]]
    ];
    if (p.custom) {
      const rows = arrange(categories.flatMap(g => g[1]), p);
      return [['常用记录', rows.slice(0, LIMIT)], ['其他记录', rows.slice(LIMIT)]];
    }
    return categories.map(g => [g[0], arrange(g[1], p)]);
  }

  /* 九宫格图标与配色（act → [图标, 色系]） */
  const I = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  const TILE = {
    cash: [I('<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/>'), 'gold'],
    points: [I('<ellipse cx="12" cy="6.5" rx="7" ry="3"/><path d="M5 6.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/><path d="M5 11.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>'), 'purple'],
    beautyRec: [I('<path d="M12 3.5l1.9 4.6 4.6 1.9-4.6 1.9L12 16.5l-1.9-4.6L5.5 10l4.6-1.9z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>'), 'rose'],
    presale: [I('<path d="M5 8h14l-1.1 10.4a2 2 0 01-2 1.8H8.1a2 2 0 01-2-1.8L5 8z"/><path d="M9 10.5V7a3 3 0 016 0v3.5"/>'), 'blue'],
    special: [I('<path d="M3.8 12.4V5.6a1.8 1.8 0 011.8-1.8h6.8l7.9 7.9a1.8 1.8 0 010 2.5l-6.3 6.3a1.8 1.8 0 01-2.5 0z"/><circle cx="8.4" cy="8.4" r="1.5"/>'), 'rose'],
    lottery: [I('<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M9.17 3.5v17M14.83 3.5v17M3.5 9.17h17M3.5 14.83h17"/>'), 'purple'],
    gift: [I('<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M4 13h16M12 9v11"/><path d="M12 9c-1.8-3.4-5.5-3.2-5.5-1.2 0 1 1.3 1.2 5.5 1.2zM12 9c1.8-3.4 5.5-3.2 5.5-1.2 0 1-1.3 1.2-5.5 1.2z"/>'), 'coral'],
    signin: [I('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.8h17M8.2 3.5v3M15.8 3.5v3M8.8 14.6l2.2 2.2 4.4-4.4"/>'), 'green'],
    showList: [I('<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 15.5l-5-5L6 19"/>'), 'sky'],
    dividend: [I('<path d="M4 19V11M10 19V6M16 19v-6M21 19H3"/>'), 'coral'],
    promote: [I('<circle cx="9" cy="8" r="3.4"/><path d="M3.5 19.5c0-3.1 2.5-5.5 5.5-5.5s5.5 2.4 5.5 5.5M18 8v6M15 11h6"/>'), 'green'],
    redeem: [I('<path d="M3.5 8a2 2 0 012-2h13a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2h-13a2 2 0 01-2-2v-2a2 2 0 000-4z"/><path d="M12 8.8l1 2.1 2.2.3-1.6 1.5.4 2.2-2-1.1-2 1.1.4-2.2-1.6-1.5 2.2-.3z"/>'), 'gold']
  };

  /** 每日签到条：放在待处理事项下面、活动记录上面 —— 签到是每天要做的事，不是「记录」，单独一条最显眼
      没签：去签到（直接出题）；已签：显示连签天数，点了看签到页（12-06） */
  function signBar() {
    const st = root.MemberSigninState ? root.MemberSigninState() : null;
    if (!st) return '';
    const done = st.done, fail = st.failed;
    return '<a class="rg-sign' + (done ? ' is-done' : '') + '" href="' + (done || fail ? 'sign.html' : 'sign.html?go=1') + '">' +
      '<span class="rg-sign-ico">' + (done ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12.5l4.2 4.2L18.5 8"/></svg>' : '<img src="assets/draw/coin.png" alt="">') + '</span>' +
      '<span class="rg-sign-txt"><b>' + (done ? '今日已签到' : fail ? '今日签到未成功' : '每日签到') + '</b>' +
        '<small>' + (done ? '已连续签到 ' + st.streak + ' 天，明天记得再来' : fail ? '明天 00:00 后再来' : '答对 1 题领 <em>+' + st.point + ' 积分</em>，连签 7 天开礼盒') + '</small></span>' +
      '<i class="rg-sign-go">' + (done || fail ? '看看' : '去签到') + ' ›</i></a>';
  }

  /** 「2 笔待核销」→ 2 */
  function num(h) { return h ? parseInt(h[0], 10) || 0 : 0; }

  TILE.show=TILE.showList;
  TILE.service=TILE.promote;
  function tileGroup(title,items){
    return '<section class="rg-card"><h5 class="rg-title">'+title+'</h5><div class="rg-grid">'+items.map(([act,label,tag],i)=>{
      const t=TILE[act]||TILE.dividend;
      return '<a class="rg-tile" href="javascript:;" data-act="'+act+'" '+(tag?(act==='bill'?'data-bill-tab':'data-cash-view')+'="'+tag+'"':'')+'><span class="rg-ico t-'+(i===1?'blue':t[1])+'">'+t[0]+'</span><b>'+label+'</b></a>';
    }).join('')+'</div></section>';
  }
  let view=0;
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-record-view]');
    if(!b)return;
    view=Number(b.dataset.recordView);UI.open('records');
  });
  function render(body) {
    const list = groups();
    const rows = list.reduce(function (a, g) { return a.concat(g[1]); }, []);
    const sum = { verify: 0, audit: 0, bad: 0 };
    rows.forEach(function (r) {
      const h = r[2];
      if (!h) return;
      if (h[1]) sum.bad += num(h);
      else if (/核销|未到店/.test(h[0])) sum.verify += num(h);
      else sum.audit += num(h);
    });
    const total = sum.verify + sum.audit + sum.bad;
    const off = prefs().off;
    body.innerHTML =
      '<section class="rg-hero"><i class="rg-glow"></i>' +
        '<div class="rg-top"><span>待处理事项</span><em>' + (total ? '记得按时到店核销' : '全部处理完啦') + '</em></div>' +
        '<b class="rg-total">' + total + '<small>项</small></b>' +
        '<div class="rg-cells"><p><span>待核销 / 到店</span><b>' + sum.verify + '</b></p><p><span>审核中</span><b>' + sum.audit + '</b></p>' +
        '<p class="' + (sum.bad ? 'is-bad' : '') + '"><span>审核失败</span><b>' + sum.bad + '</b></p></div></section>' +
      '<nav class="svc-nav rg-switch">'+['全部','活动记录','消费记录','佣金'].map((l,i)=>'<button aria-pressed="'+(view===i)+'" data-record-view="'+i+'">'+l+'</button>').join('')+'</nav>'+
      (view<2?signBar():'')+
      list.map(function (g, gi) {
        if(view>1)return '';
        const shown = g[1].filter(function (r) { return !['cash','points'].includes(r[0]) && (view===1||off.indexOf(r[0])<0); });
        if(gi===0)shown.push(['show','我要晒图'],['service','评价服务']);
        if (!shown.length) return '';
        return '<section class="rg-card"><h5 class="rg-title">' + (gi===0?'活动记录':g[0]) +
          (gi === 0 ? '<button type="button" class="rg-sort" data-rg-sort>' + SORT_ICO + '自定义快捷入口</button>' : '') + '</h5><div class="rg-grid">' + shown.map(function (r) {
          const h = r[2];
          const t = TILE[r[0]] || TILE.redeem;
          const n = num(h);
          const redeem = r[0] === 'redeem';
          return '<a class="rg-tile" href="' + (redeem ? 'redeem.html' : 'javascript:;') + '" data-act="' + r[0] + '">' +
            '<span class="rg-ico t-' + t[1] + '">' + t[0] + (n ? '<i class="rg-badge' + (h[1] ? ' is-bad' : '') + '">' + n + '</i>' : '') + '</span>' +
            '<b>' + r[1] + '</b>' +
            '<small class="' + (h ? (h[1] ? 'is-bad' : 'is-todo') : '') + '">' + (h ? h[0].replace(/^\d+\s*[笔份张人]?/, '') : redeem ? '领取与核销记录' : r[0] === 'points' ? '获取与消费记录' : '暂无待办') + '</small></a>';
        }).join('') + '</div></section>';
      }).join('') +
      (view===0||view===2?tileGroup('消费记录',[['cash','收银消费','store'],['cash','活动消费','act'],['points','积分记录']]):'')+
      (view===0||view===3?tileGroup('佣金记录',[['bill','分享佣金','share'],['bill','参与佣金','selfc']]):'')+
      (off.length ? '<button type="button" class="rg-hidden" data-rg-sort>已隐藏 ' + off.length + ' 项 · 点这里重新打开</button>' : '') +
      '<p class="mu-note rg-note">点任意一项查看完整记录；有疑问时把记录编号发给门店，门店按编号快速查询。</p>';
    log('⚙ render:', { total: total, verify: sum.verify, audit: sum.audit, bad: sum.bad });
  }

  const SORT_BACK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 6-6 6 6 6"/></svg>';
  function openSort() {
    const list = groups().flatMap(g => g[1]);
    const off = prefs().off;
    const chosen = list.filter(r => !off.includes(r[0])).slice(0,LIMIT);
    const box = UI.sheet('<header><button data-close aria-label="返回查询记录">' + SORT_BACK + '</button><h3>自定义快捷入口</h3></header>' +
      '<main><div class="rs-title"><b>已选择</b><strong aria-live="polite"></strong></div><p>固定 8 个位置，按住左侧拖动排序</p>' +
      '<div class="rs-grid"></div><h4>全部功能</h4><p>点减号移除，再从下方添加</p><div class="rs-options"></div></main>' +
      '<footer><button class="mu-btn" data-save></button></footer>');
    box.classList.add('rs-sheet');
    const grid = box.querySelector('.rs-grid');
    const save = box.querySelector('[data-save]');
    function tile([id, name]) {
      const [svg, tone] = TILE[id];
      return '<span class="rg-ico t-' + tone + '">' + svg + '</span><b>' + name + '</b>';
    }
    function draw() {
      const missing = LIMIT - chosen.length;
      box.querySelector('.rs-title strong').textContent = chosen.length + '/' + LIMIT;
      grid.innerHTML = chosen.map((r,i) =>
        '<div class="rs-slot" data-slot="' + i + '"><button class="rs-grip" aria-label="排序' + r[1] + '" title="拖动或按方向键排序">⠿</button>' +
        tile(r) + '<button data-remove="' + i + '" aria-label="移除' + r[1] + '">−</button></div>'
      ).join('') + '<div class="rs-slot rs-blank">待添加</div>'.repeat(missing);
      box.querySelector('.rs-options').innerHTML = list.filter(r => !chosen.includes(r)).map(r =>
        '<button data-add="' + r[0] + '" aria-label="添加' + r[1] + '"' + (missing ? '' : ' disabled') + '>' + tile(r) + '</button>'
      ).join('');
      save.disabled = !!missing;
      save.textContent = missing ? '还需添加 ' + missing + ' 项' : '保存到查询记录';
    }
    function move(from,to) {
      if (from === to || to < 0 || to >= chosen.length) return;
      chosen.splice(to,0,chosen.splice(from,1)[0]);
      draw();
    }
    grid.addEventListener('keydown',event => {
      const delta = {ArrowUp:-2,ArrowDown:2,ArrowLeft:-1,ArrowRight:1}[event.key];
      if (!delta || !event.target.matches('.rs-grip')) return;
      event.preventDefault();
      const from = Number(event.target.parentElement.dataset.slot);
      move(from,from+delta);
      grid.querySelectorAll('.rs-grip')[from+delta]?.focus();
    });
    grid.addEventListener('pointerdown',event => {
      if (!event.isPrimary || !event.target.matches('.rs-grip')) return;
      const slot = event.target.parentElement;
      const from = Number(slot.dataset.slot);
      const slots = Array.from(grid.querySelectorAll('[data-slot]'));
      const rects = slots.map(el => el.getBoundingClientRect());
      const pointer = event.pointerId;
      slot.setPointerCapture(pointer);
      slot.classList.add('rs-moving');
      let to = from;
      slot.onpointermove = e => {
        if (e.pointerId !== pointer) return;
        slot.style.transform = 'translate(' + (e.clientX-event.clientX) + 'px,' + (e.clientY-event.clientY) + 'px)';
        const x = rects[from].left + rects[from].width/2 + e.clientX-event.clientX;
        const y = rects[from].top + rects[from].height/2 + e.clientY-event.clientY;
        const next = rects.findIndex(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
        if (next >= 0) to = next;
        slots.forEach((el,i) => el.classList.toggle('rs-target',i === to && to !== from));
      };
      slot.onlostpointercapture = slot.onpointercancel = slot.onpointerup = e => {
        if (e.pointerId !== pointer) return;
        slot.onlostpointercapture = slot.onpointercancel = slot.onpointerup = slot.onpointermove = null;
        slots.forEach(el => el.classList.remove('rs-target','rs-moving'));
        slot.style.transform = '';
        if (e.type === 'pointerup') move(from,to);
      };
    });
    box.addEventListener('click',event => {
      const btn = event.target.closest('button');
      if (!btn) return;
      if (btn.hasAttribute('data-remove')) chosen.splice(Number(btn.dataset.remove),1);
      else if (btn.dataset.add && chosen.length < LIMIT) {
        const row = list.find(r => r[0] === btn.dataset.add);
        if (!row || chosen.includes(row)) return;
        chosen.push(row);
      } else if (btn === save && chosen.length === LIMIT) {
        const order = chosen.map(r => r[0]);
        if (!savePrefs({order, off:[], custom:true})) return UI.toast('保存失败，请检查浏览器存储空间');
        box.remove();
        UI.refresh('records');
        root.MemberHomeBoard?.render();
        UI.toast('快捷入口已保存');
        return;
      } else return;
      draw();
    });
    draw();
  }

  UI.ready(function () {
    if (!UI) return;
    UI.mount('records', { title: '我的查询记录', tab: 2, render: render });
    /* 首页底部记录卡用同一份待办提示 */
    root.MemberRecords = { groups: groups };
    /* 首页入口进来时重算提示（各页状态可能变了） */
    document.addEventListener('click', function (e) { if (e.target.closest('a[data-act="records"]')) UI.refresh('records'); }, true);
    document.addEventListener('click', function (e) { if (e.target.closest('#pageRecords [data-rg-sort]')) openSort(); });
    document.addEventListener('click', function (e) {
      /* 积分兑换的领取与核销记录：查询记录页、首页「查询记录」页签都从这里进；从首页进的返回首页 */
      const a = e.target.closest('#pageRecords a[data-act="redeem"], #pageHome a[data-act="redeem"]');
      if (!root.MemberPoints || !a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      e.stopPropagation();
      root.MemberPoints.openGifts('records', a.closest('#pageRecords') ? 'records' : '');
    }, true);
    /* 最惠变美项目展示当前浏览器的订单与服务评价 */
    document.addEventListener('click', function (e) {
      if (!e.target.closest('a[data-act="beautyRec"]')) return;
      e.preventDefault();
      e.stopPropagation();
      let orders=[];
      try{orders=JSON.parse(localStorage.getItem('store.preview.beauty.orders')||'[]')}catch{}
      UI.sheet('<h3>最惠变美项目记录</h3>'+(orders.length?orders.map(o=>root.ServiceReview.info(o.id,o.name)+root.ServiceReview.card(o.id,o.staff)).join(''):'<p class="mu-note">暂无项目订单</p>')+'<a href="beauty.html" class="mu-btn">查看项目活动</a><button class="mu-btn ghost" data-close>关闭</button>');
    }, true);
    log('▶ boot');
  });
})(window);
