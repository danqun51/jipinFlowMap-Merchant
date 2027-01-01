/* 手机端「首页排版」演示面板：和电脑预览右侧面板同样的功能（商户后台「首页排版」设置的演示）
   右侧竖排「首页排版」小标签 → 底部弹层：调整橱窗活动、模块顺序和显示。
   电脑手机预览用右侧面板。
   列表是 MemberSortList（member-sortlist.js），排版是 MemberLayout（member-home-layout.js） */
(function (root) {
  'use strict';

  const TAG = '[LAYOUT_DEMO]';
  const TAB_SEEN = 'nicai_ld_tab_seen';
  let tab = null;
  let mask = null;
  let list = null;

  function log(step, data) { console.log(TAG + ' ' + step, data === undefined ? '' : data); }
  function L() { return root.MemberLayout; }

  /** 排版面板的列表参数（电脑预览面板 member-frame.js 也用同一套） */
  function listOptions(lay, onTop) {
    const now = lay.get();
    return {
      items: lay.ITEMS, all: lay.ALL, order: now.order, slots: now.slots, candidates: lay.CANDIDATES, pair: [], home: lay.HOME, back: lay.back(), onBack: lay.saveBack,
      rowSlots: lay.ROW_SLOTS, accept: lay.ACCEPT, slotNames: lay.SLOT_NAMES, topSlots: lay.TOP_SLOTS, arrows: true, topMarker: 'top', aboveTop: lay.ABOVE_TOP, slotBadge: lay.SLOT_BADGE, slotSub: lay.SLOT_SUB,
      completeTwin: lay.completeTwin,
      onChange: function (order, slots) {
        const prev = lay.get();
        const got = lay.apply({ order: order, slots: slots });
        if (got.slots[0] !== prev.slots[0] && onTop) onTop();   // 换了顶部橱窗才滚回顶上
        return got;
      }
    };
  }

  function onClick(e) {
    if (e.target === mask || e.target.closest('[data-ld-close]')) return close();
    if (e.target.closest('[data-resign]')) { close(); if (root.MemberSignPop) root.MemberSignPop.reset(); return; }
    if (e.target.closest('[data-reset]')) {
      const lay = L().reset();
      list.set(lay.order, lay.slots, L().back());
      root.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function open() {
    if (mask || !L() || !root.MemberSortList) return;
    try { localStorage.setItem(TAB_SEEN, '1'); } catch (err) { /* 无痕模式 */ }
    if (tab) tab.classList.remove('is-new');
    root.MemberSortList.css(document);
    mask = document.createElement('div');
    mask.className = 'ld-mask';
    mask.innerHTML = '<div class="ld-sheet" role="dialog" aria-label="首页排版"><i class="ld-grip"></i>' +
      '<div class="ld-top"><b>首页排版</b><small>商户设置演示</small>' +
        '<button type="button" class="ld-x" data-ld-close aria-label="关闭"></button></div>' +
      '<h3 class="ld-h">模块顺序与显示<button type="button" data-reset>恢复默认</button></h3>' +
      '<div class="ld-body"></div>' +
      '<p class="ld-tip">活动到期后，首页会自动补入可参与的活动。双子星固定两项，点「更换」可挑选，移出时由系统补位。</p>' +
      '<div class="ld-sign"><span><b>签到演示</b><small>清掉今天的签到状态，回首页重新弹出签到</small></span><button type="button" data-resign>重新体验签到</button></div></div>';
    document.body.appendChild(mask);
    mask.addEventListener('click', onClick);
    list = root.MemberSortList.mount(mask.querySelector('.ld-body'), listOptions(L(), function () { root.scrollTo({ top: 0, behavior: 'smooth' }); }));
    void mask.offsetWidth;
    mask.classList.add('on');
    log('▶ open');
  }

  function close() {
    if (!mask) return;
    const m = mask;
    mask = null;
    list = null;
    m.classList.remove('on');
    setTimeout(function () { m.remove(); }, 300);
  }

  function boot() {
    if (root.top !== root) return;   // 电脑预览里用右侧面板
    if (!document.getElementById('hmBlocks')) return;
    let seenTab = true;
    try { seenTab = !!localStorage.getItem(TAB_SEEN); } catch (err) { seenTab = true; }
    tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'ld-tab' + (seenTab ? '' : ' is-new');
    tab.setAttribute('aria-label', '首页排版演示');
    tab.innerHTML = '<i></i><span>首页排版</span>';
    tab.addEventListener('click', open);
    document.body.appendChild(tab);
    log('▶ boot');
  }

  root.MemberLayoutDemo = { open: open, close: close, listOptions: listOptions };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
  else setTimeout(boot, 0);
})(window);
