/* 首页排版（对应商户后台「首页排版」设置）—— 活动类模块（最惠变美 / 预售 / 今日特价 / 幸运抽奖 / 每月免费领取）都放在「橱窗」里，slots 共 5 格：
   · 顶部橱窗 1 格（slots[0]）：深色大图，固定在首页最上面
   · 腰部橱窗 1 格（slots[1]）：浅色副橱窗（12-07 客户：顶部原来的 2 格拆出一个做腰部）
   · 底部橱窗 1 格（slots[2]）：「每月免费领取」那种卡片样式（原来的腰部改叫底部）
   · 双子星橱窗 2 格（slots[3]、[4]）：两张不同的小卡一起显示、排序和隐藏
   腰部、底部、双子星在首页的位置由「其他模块」列表里的 'mid'、'foot'、'twin' 三行决定（整行一起拖、可以关）；列表里其余是钱包、公告等普通模块
   移出格子时，如果是从别的格子挪过来的，回到原来的格子（back，存 localStorage）
   数据：接入后由接口返回 { slots, order }；演示时存 localStorage，也可用链接参数 ?top=presale 临时放进顶部橱窗
   MemberLayout.get() → { slots, order } / apply(layout) / reset() / ITEMS / ALL / CANDIDATES / HEROES / SLOT_NAMES / ACCEPT / ROW_SLOTS / TOP_SLOTS（排版面板：手机端 member-layout-demo.js、电脑预览 member-frame.js） */
(function (root) {
  'use strict';

  const TAG = '[LAYOUT]';
  const KEY = 'nicai_home_layout_v8';   // 12-07 顶部 / 腰部 / 底部 / 双子星（slots 共 5 格），v5 / v6 的设置自动迁移
  const OLD_KEY = 'nicai_home_layout_v6';
  const OLD_KEY5 = 'nicai_home_layout_v5';
  const I = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  /* 模块 id → 名称、一句说明、图标 */
  const ITEMS = {
    beauty: { name: '最惠变美项目', desc: '门店护理体验价', icon: I('<path d="M12 3.5l1.9 4.6 4.6 1.9-4.6 1.9L12 16.5l-1.9-4.6L5.5 10l4.6-1.9z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>') },
    presale: { name: '预售领取', desc: '提前锁价，到店领取', icon: I('<path d="M5 8h14l-1.1 10.4a2 2 0 01-2 1.8H8.1a2 2 0 01-2-1.8L5 8z"/><path d="M9 10.5V7a3 3 0 016 0v3.5"/>') },
    special: { name: '今日特价', desc: '限时限量抢购', icon: I('<path d="M3.8 12.4V5.6a1.8 1.8 0 011.8-1.8h6.8l7.9 7.9a1.8 1.8 0 010 2.5l-6.3 6.3a1.8 1.8 0 01-2.5 0z"/><circle cx="8.4" cy="8.4" r="1.5"/>') },
    lottery: { name: '幸运抽奖', desc: '每天 1 次抽奖机会', icon: I('<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M9.17 3.5v17M14.83 3.5v17M3.5 9.17h17M3.5 14.83h17"/>') },
    gift: { name: '每月免费领取', desc: '会员每月礼品', icon: I('<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M4 13h16M12 9v11"/><path d="M12 9c-1.8-3.4-5.5-3.2-5.5-1.2 0 1 1.3 1.2 5.5 1.2zM12 9c1.8-3.4 5.5-3.2 5.5-1.2 0 1-1.3 1.2-5.5 1.2z"/>') },
    wallet: { name: '我的钱包', desc: '余额与提现', icon: I('<rect x="3.5" y="6" width="17" height="13" rx="2.5"/><path d="M3.5 10h17M15.5 14.5h2"/>') },
    notice: { name: '店家公告', desc: '滚动显示门店通知', icon: I('<path d="M4 9v6h3l7 4V5L7 9H4z"/><path d="M18 9.5a3.5 3.5 0 010 5"/>') },
    more: { name: '抽奖与晒图', desc: '幸运抽奖 · 我要晒图', icon: I('<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 15.5l-5-5L6 19"/>') },
    board: { name: '消息 / 查询记录', desc: '最新消息 · 待办记录', icon: I('<path d="M6 15.5V10a6 6 0 0112 0v5.5l1.5 2H4.5z"/><path d="M10 20.5a2.2 2.2 0 004 0"/>') },
    /* 列表里的「橱窗行」：行里直接放模块（各自 ＋ / 移出），拖这一行整块一起走 */
    mid: { name: '腰部橱窗', desc: '首页中间，1 格', icon: I('<rect x="3.5" y="7" width="17" height="10" rx="2.5"/><rect x="6" y="9.5" width="5" height="5" rx="1.2"/><path d="M13.5 11h4M13.5 13.5h3"/>') },
    foot: { name: '底部橱窗', desc: '首页靠下，1 格', icon: I('<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 9h17"/><rect x="6" y="11.5" width="4.5" height="4.5" rx="1"/><path d="M13 12.5h5M13 15h3"/>') },
    twin: { name: '双子星橱窗', desc: '固定 2 项，整组移动', icon: I('<rect x="3.5" y="6" width="7.5" height="12" rx="2"/><rect x="13" y="6" width="7.5" height="12" rx="2"/>') }
  };
  const BLOCKS = {};
  Object.keys(ITEMS).forEach(function (id) { BLOCKS[id] = ITEMS[id].name; });
  /** 每项活动在各个橱窗都有展示样式 */
  const CANDIDATES = ['beauty', 'presale', 'special', 'lottery', 'gift'];
  const HEROES = CANDIDATES;
  const LEGACY_HEROES = ['beauty', 'presale', 'special'];
  /** slots 的 5 个格子：0 顶部橱窗；1 腰部橱窗；2 底部橱窗；3、4 双子星左右 */
  const SLOT_NAMES = ['顶部橱窗', '腰部橱窗', '底部橱窗', '双子星左边', '双子星右边'];
  /** 面板里每个格子的小标和一句说明 */
  const SLOT_BADGE = ['顶部', '腰部', '底部', '左边', '右边'];
  const SLOT_SUB = ['首页最上面 · 深色大图', '浅色副橱窗 · 带「立即参与」', '独立活动卡片', '首页并排显示 · 左边', '首页并排显示 · 右边'];
  /** 每个格子能放哪些（没写的 = CANDIDATES） */
  const ACCEPT = { 3: HEROES, 4: HEROES };
  /** 列表里哪一行带哪些格子 */
  const ROW_SLOTS = { mid: [1], foot: [2], twin: [3, 4] };
  const TWIN_DONORS = [2, 1, 0]; // 底部、腰部、顶部
  /** 面板最上面单独一块的格子（顶部橱窗） */
  const TOP_SLOTS = [0];
  /** 「其他模块」列表：活动类都在橱窗里，列表里只有这些（含两个橱窗行） */
  /* 「抽奖与晒图」两张小卡不再上首页（12-07 客户：和橱窗里的抽奖重复，去我的查询记录里看） */
  const ALL = ['mid', 'wallet', 'notice', 'twin', 'foot', 'board'];
  /** order 里的 'top' 是顶部橱窗的位置；只有很矮的店家公告能排在它前面（12-07 客户：公告占地小，可以放最上面） */
  const ABOVE_TOP = ['notice'];
  const DEFAULT = { slots: ['beauty', null, 'gift', 'special', 'presale'], order: ['top', 'mid', 'wallet', 'notice', 'foot', 'twin', 'board'] };
  const HOME = ALL.slice();
  /* 移出时放回原来的格子：{ 模块: 原来的格子号 } */
  const BACK_KEY = 'nicai_home_back_v2';
  function back() { try { return JSON.parse(localStorage.getItem(BACK_KEY)) || {}; } catch (err) { return {}; } }
  function saveBack(b) { try { localStorage.setItem(BACK_KEY, JSON.stringify(b || {})); } catch (err) { /* 无痕模式 */ } }
  function accepts(i, id) { return (ACCEPT[i] || CANDIDATES).indexOf(id) >= 0; }
  let box = null;
  let previewTop = null;
  let configured = null;
  let rendered = '';
  let expiryTimer = null;

  function log(step, data) { console.log(TAG + ' ' + step, data === undefined ? '' : data); }

  function fillTwin(slots, candidates) {
    const filled = slots.slice();
    for (const i of ROW_SLOTS.twin) {
      if (filled[i]) continue;
      const id = candidates.find(function (id) { return !filled.includes(id); });
      if (!id) return null;
      filled[i] = id;
    }
    return filled;
  }

  function campaignState(id, now) {
    return root.MemberCampaigns ? root.MemberCampaigns.state(id, now) : 'live';
  }

  function liveCandidates(now) {
    return CANDIDATES.filter(function (id) { return campaignState(id, now) === 'live'; });
  }

  /** 手动移出时先用空闲活动，排满时从其他橱窗补位。 */
  function completeTwin(slots, removedId, allowDonor) {
    const now = Date.now();
    const candidates = liveCandidates(now).concat(CANDIDATES.filter(function (id) {
      return campaignState(id, now) === 'upcoming';
    }));
    const replacements = candidates.filter(function (id) { return id !== removedId; });
    const filled = fillTwin(slots, replacements);
    if (filled || !allowDonor) return filled;

    const vacancy = ROW_SLOTS.twin.find(function (i) { return !slots[i]; });
    const donor = TWIN_DONORS.find(function (i) { return replacements.includes(slots[i]); });
    if (vacancy === undefined || donor === undefined) return null;
    const swapped = slots.slice();
    swapped[vacancy] = slots[donor];
    swapped[donor] = candidates.includes(removedId) && !slots.includes(removedId) ? removedId : null;
    return ROW_SLOTS.twin.every(function (i) { return swapped[i]; }) ? swapped : null;
  }

  /** 整理成 { slots:[顶部, 腰部, 底部, 双子左, 双子右], order:[...] }：格子只收能放的、不重复；列表只留 ALL 里的 */
  function norm(lay) {
    lay = lay || DEFAULT;
    const s = Array.isArray(lay.slots) ? lay.slots.slice(0, 5) : [];
    const used = new Set();
    const slots = [0, 1, 2, 3, 4].map(function (i) {
      const id = s[i];
      if (!accepts(i, id) || used.has(id)) return null;
      used.add(id);
      return id;
    });
    let order = (Array.isArray(lay.order) ? lay.order : DEFAULT.order).filter(function (id, i, a) { return (ALL.indexOf(id) >= 0 || id === 'top') && a.indexOf(id) === i; });
    if (order.indexOf('top') < 0) order.unshift('top');
    /* 顶部橱窗前面只能是 ABOVE_TOP 里的，其它挪到它后面 */
    const t = order.indexOf('top');
    const bad = order.slice(0, t).filter(function (id) { return ABOVE_TOP.indexOf(id) < 0; });
    if (bad.length) order = order.filter(function (id) { return bad.indexOf(id) < 0; }), order.splice(order.indexOf('top') + 1, 0, ...bad);
    const twinEnabled = order.includes('twin');
    const twin = twinEnabled ? (completeTwin(slots) || fillTwin(slots, CANDIDATES)) : slots;
    return { slots: twin, order: order };
  }

  /** 旧设置迁移：v5（2 个顶部）→ v6（2 个顶部 + 1 个卡片橱窗）→ v8：顶部第 2 个变腰部（紧跟顶部）、卡片橱窗变底部、列表里挨着的活动小卡放进双子星，位置都不变 */
  function fromV5(v5) {
    if (!v5 || !Array.isArray(v5.order)) return null;
    const order = v5.order.slice();
    const g = order.indexOf('gift');
    const inTop = (v5.slots || []).indexOf('gift') >= 0;
    if (g >= 0) order.splice(g, 1, 'waist');
    else order.splice(Math.min(2, order.length), 0, 'waist');
    return { slots: [(v5.slots || [])[0] || null, (v5.slots || [])[1] || null, g >= 0 && !inTop ? 'gift' : null], order: order };
  }
  function fromV6(v6) {
    if (!v6 || !Array.isArray(v6.order)) return null;
    const heroes = v6.order.filter(function (id) { return LEGACY_HEROES.includes(id); });
    const at = heroes.length ? v6.order.indexOf(heroes[0]) : -1;
    const order = v6.order.filter(function (id) { return !CANDIDATES.includes(id); }).map(function (id) { return id === 'waist' ? 'foot' : id; });
    if (at >= 0) order.splice(Math.min(at, order.length), 0, 'twin');
    else { const w = order.indexOf('foot'); order.splice(w >= 0 ? w + 1 : order.length, 0, 'twin'); }
    order.unshift('mid');
    const s = (v6.slots || []).slice(0, 3);
    return { slots: [s[0] || null, s[1] || null, s[2] || null, heroes[0] || null, heroes[1] || null], order: order };
  }

  function get() {
    const read = function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (err) { return null; } };
    const saved = read(KEY) || fromV6(read(OLD_KEY)) || fromV6(fromV5(read(OLD_KEY5)));
    return norm(saved || DEFAULT);
  }

  /** 仅替换当前展示内容。活动恢复可用时可重新按保存设置展示。 */
  function displayLayout(lay, now) {
    const slotRows = ['top', 'mid', 'foot', 'twin', 'twin'];
    const selected = lay.slots.map(function (id, i) { return lay.order.includes(slotRows[i]) ? id : null; });
    const ended = selected.map(function (id) { return id && campaignState(id, now) === 'ended'; });
    let slots = selected.map(function (id, i) { return ended[i] ? null : id; });
    const live = liveCandidates(now);
    const spare = function () { return live.find(function (id) { return !slots.includes(id); }) || null; };

    if (ended[0]) slots[0] = spare();
    if (lay.order.includes('twin')) {
      slots = fillTwin(slots, live) || [slots[0], slots[1], slots[2], null, null];
    }
    if (ended[0] && !slots[0]) {
      slots[0] = spare();
      if (!slots[0]) {
        // 优先保住顶部。没有备用活动时从靠下的橱窗补位。
        const donor = [2, 1, 4, 3].find(function (i) { return live.includes(slots[i]); });
        if (donor !== undefined) {
          slots[0] = slots[donor];
          slots[donor] = null;
          if (ROW_SLOTS.twin.includes(donor)) slots[3] = slots[4] = null;
        }
      }
    }
    [1, 2].forEach(function (i) { if (ended[i]) slots[i] = spare(); });
    return { slots: slots, order: lay.order };
  }

  /** 摆放首页。双子星始终作为一个整行。 */
  function render(lay) {
    const top = lay.slots[0];
    const mid = lay.slots[1];
    const waist = lay.slots[2];   // 底部橱窗（卡片样式，样式类名沿用 is-waist）
    const twin = lay.slots.slice(3, 5).filter(Boolean);
    const order = [];
    lay.order.forEach(function (id) {
      if (id === 'top') { if (top) order.push(top); }
      else if (id === 'mid') { if (mid) order.push(mid); }
      else if (id === 'foot') { if (waist) order.push(waist); }
      else if (id === 'twin') twin.forEach(function (t) { order.push(t); });
      else order.push(id);
    });
    box.querySelectorAll('.jp-swipe-hint').forEach(el=>el.remove());
    box.querySelectorAll('.hm-pair').forEach(function (p) { p.querySelectorAll('.jp-past').forEach(el=>el.remove());while (p.firstChild) box.insertBefore(p.firstChild, p); p.remove(); });
    const nodes = {};
    box.querySelectorAll('[data-block]').forEach(function (el) { nodes[el.getAttribute('data-block')] = el; el.classList.remove('is-first', 'is-top', 'is-top2', 'is-waist', 'is-twin'); });
    Object.keys(nodes).forEach(function (id) { nodes[id].hidden = order.indexOf(id) < 0; });
    order.forEach(function (id) { if (nodes[id]) box.appendChild(nodes[id]); });
    /* 顶部橱窗深色大图（is-top）；腰部橱窗浅色副橱窗（is-top + is-top2，.bt-win）；底部橱窗卡片（is-waist） */
    if (top && nodes[top]) nodes[top].classList.add('is-top');
    if (mid && nodes[mid]) nodes[mid].classList.add('is-top', 'is-top2');
    if (waist && nodes[waist]) nodes[waist].classList.add('is-waist');
    twin.forEach(function (id) { if (nodes[id]) nodes[id].classList.add('is-twin'); });
    /* 双子星由两张小卡组成一行 */
    if (twin.length === 2 && nodes[twin[0]] && nodes[twin[1]]) {
      const pair = document.createElement('div');
      pair.className = 'hm-pair';
      box.insertBefore(pair, nodes[twin[0]]);
      pair.appendChild(nodes[twin[0]]);
      pair.appendChild(nodes[twin[1]]);
      CANDIDATES.filter(id=>nodes[id]?.hidden && campaignState(id,Date.now())==='live').forEach(id=>{
        nodes[id].hidden=false;nodes[id].classList.add('is-twin');pair.appendChild(nodes[id]);
      });
      // 已结束的活动仍可从橱窗找到历史记录，不开放过期活动。
      CANDIDATES.filter(id=>nodes[id]?.hidden&&campaignState(id,Date.now())!=='live').forEach(id=>{
        const target=document.createElement('a');
        target.className='jp-past';
        target.href='javascript:;';
        target.dataset.act=({beauty:'beautyRec'})[id]||id;
        target.textContent=(root.MemberCampaigns.info(id)?.name||ITEMS[id].name)+' · 查看记录 ›';
        pair.append(target);
      });
      if(pair.children.length>2){
        pair.classList.add('has-pages');pair.setAttribute('aria-label','左右滑动查看其他活动');
        pair.tabIndex=0;
        const hint=document.createElement('small');hint.className='jp-swipe-hint';hint.textContent='左右滑动查看更多活动 ›';
        pair.after(hint);
      }
    }
    let first = order.length ? nodes[order[0]] : null;
    if (first && first.parentNode !== box) first = first.parentNode;   // 第一个在并排卡里：整张并排卡压顶栏
    if (first) { void first.offsetWidth; first.classList.add('is-first'); }
    log('⚙ apply:', '顶部 ' + (top || '无') + ' | 腰部 ' + (mid || '无') + ' | 底部 ' + (waist || '无') + ' | 双子星 ' + (twin.join(' + ') || '无') + ' | ' + lay.order.join(' > '));
  }

  const noticeKey = 'nicai_shop_announcement_v1';
  let defaultNotice;
  function refresh() {
    if (!box || !configured) return;
    const now = Date.now();
    const display = displayLayout(configured, now);
    const notice = box.querySelector('[data-block="notice"] .notice-track span');
    if (notice) {
      if (defaultNotice === undefined) defaultNotice = notice.textContent;
      let saved;
      try { saved = JSON.parse(localStorage.getItem(noticeKey)); } catch {}
      if (saved?.enabled === false) display.order = display.order.filter(id => id !== 'notice');
      const message = saved?.text || defaultNotice;
      if (notice.textContent !== message) notice.textContent = message;
    }
    const signature = JSON.stringify(display);
    if (signature !== rendered) {
      render(display);
      rendered = signature;
    }
    clearTimeout(expiryTimer);
    const campaigns = root.MemberCampaigns;
    if (!campaigns) return;
    const expiry = Math.min(...CANDIDATES.map(function (id) { return campaigns.endAt(id); }).filter(function (end) { return end > now; }));
    const upcoming = CANDIDATES.some(function (id) { return campaignState(id, now) === 'upcoming'; });
    const next = Math.min(expiry, upcoming ? now + 60000 : Infinity);
    if (Number.isFinite(next)) expiryTimer = setTimeout(refresh, Math.min(next - now, 2147483647));
  }

  function apply(lay, keep) {
    lay = norm(lay);
    if (keep !== false) {
      previewTop = null;
      try { localStorage.setItem(KEY, JSON.stringify(lay)); } catch (err) { /* 无痕模式 */ }
    }
    configured = lay;
    refresh();
    return lay;
  }

  function reset() {
    previewTop = null;
    try { [KEY, 'nicai_home_layout_v7', OLD_KEY, OLD_KEY5, BACK_KEY].forEach(function (k) { localStorage.removeItem(k); }); } catch (err) { /* 无痕模式 */ }
    return apply(DEFAULT, false);
  }

  function loadLayout() {
    const lay = get();
    if (CANDIDATES.includes(previewTop) && !lay.slots.includes(previewTop)) lay.slots[0] = previewTop;
    apply(lay, false);
  }

  function boot() {
    box = document.getElementById('hmBlocks');
    if (!box) return;
    /* ?top=presale：临时放进顶部第 1 位（不改保存的设置） */
    previewTop = new URLSearchParams(location.search).get('top');
    loadLayout();
    root.addEventListener('storage', e => { if (!e.key || e.key === noticeKey) refresh(); });
    root.addEventListener('focus', refresh);
    root.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
    document.addEventListener('member:page', function (e) { if (!e.detail) refresh(); });
    root.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) loadLayout(); });
  }

  root.MemberLayout = { ITEMS: ITEMS, BLOCKS: BLOCKS, ALL: ALL, CANDIDATES: CANDIDATES, HEROES: HEROES, DEFAULT: DEFAULT, SLOT_NAMES: SLOT_NAMES, ACCEPT: ACCEPT, ROW_SLOTS: ROW_SLOTS, TOP_SLOTS: TOP_SLOTS, ABOVE_TOP: ABOVE_TOP, SLOT_BADGE: SLOT_BADGE, SLOT_SUB: SLOT_SUB,
    get: get, apply: apply, reset: reset, completeTwin: completeTwin, HOME: HOME, back: back, saveBack: saveBack };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
