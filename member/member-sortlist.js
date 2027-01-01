/* 「模块顺序与显示」通用列表：按住右侧 ⋮⋮ 上下拖动排序，开关控制显示
   橱窗模式（首页排版，传 slots）：最上面一块是 topSlots 的格子（顶部橱窗）；其余格子挂在列表的「橱窗行」里（rowSlots：腰部 1 格、底部 1 格、双子星 2 格并排），
   整行一起移动、各格独立 ＋ / 移出（12-07 客户：双子星要捆在一起，不然一拖就分家）；accept 限定每格能放的模块，slotNames 是每格的名字
   topMarker：order 里代表顶部橱窗位置的记号；排在它前面的行画在顶部橱窗上面，只有 aboveTop 里的（店家公告这种很矮的）能挪过去（12-07 客户）
   arrows: true 时不用拖动，每行右边是 ↑ ↓ 两个箭头调顺序（12-07 客户：上下箭头更好懂；首页排版用，我的查询记录还是拖动 + 演示）——每个位置单独「移出」，空着的位置点「＋ 添加主推」
   从候选模块（candidates）里选一个填进去；下面「其他模块」只拖动排序和开关，挨在一起的两个活动（pair）合成一张「并排」卡
   普通模式（我的查询记录）：只有拖动和开关；传 guideKey 时第一次打开自动播放演示，之后点右上角 ⓘ（helpHtml）再播
   MemberSortList.mount(box, { items: { id: { name, desc, icon, cls } }, all: [可排序的 id], order: [显示中的 id], slots: [id|null, id|null],
     candidates: [能当主推的 id], pair: [可并排的 id], how, guideKey, onChange(order, slots) → { order, slots } | order })
   → { set(order, slots), get(), guide() }；样式自带（注入到 box 所在的文档），电脑预览外壳里也能用；颜色优先取主题变量 --brand-* */
(function (root) {
  'use strict';

  const TAG = '[SORTLIST]';
  const GRIP = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';
  const CROWN = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3.5 8.2l4.3 3.4L12 5l4.2 6.6 4.3-3.4-1.8 10.3H5.3z"/></svg>';
  const HELP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M9.4 9.3a2.7 2.7 0 015.2 1c0 1.8-2.6 2.4-2.6 3.9"/><circle cx="12" cy="17.2" r=".6" fill="currentColor"/></svg>';
  const CSS = [
    '.sl,.sl-help{--sl-50:var(--brand-50,#fdf3f5);--sl-100:var(--brand-100,#fbe6eb);--sl-200:var(--brand-200,#f5cbd5);--sl-500:var(--brand-500,#d9566f);--sl-600:var(--brand-600,#c74d66);--sl-700:var(--brand-700,#b03f56);',
    '  --sl-ink:var(--ink,#2a1d22);--sl-ink3:var(--ink-3,#6f5f65);--sl-ink4:var(--ink-4,#a5939a);--sl-line:var(--line,#f1e3e8)}',
    '.sl{position:relative}',
    '.sl-how{display:flex;flex-wrap:wrap;gap:6px 10px;margin:0 0 10px;padding:9px 11px;border-radius:12px;font-size:11.5px;line-height:1.5;color:var(--sl-ink3);background:var(--sl-50)}',
    '.sl-how span{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}',
    '.sl-how i{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:5px;color:var(--sl-600);background:#fff}',
    '.sl-how i svg{width:13px;height:13px}',
    '.sl-list{position:relative;margin:0;padding:0;list-style:none}',
    '.sl-row{position:relative;z-index:1;display:flex;align-items:center;gap:10px;min-height:54px;margin-top:8px;padding:7px 4px 7px 11px;border-radius:15px;background:#fff;',
    '  box-shadow:inset 0 0 0 1px var(--sl-line),0 1px 2px rgba(80,30,45,.04);transition:transform .2s cubic-bezier(.22,.61,.36,1),box-shadow .2s,opacity .2s,margin .2s,border-radius .2s,background .2s;-webkit-tap-highlight-color:transparent}',
    '.sl-list > .sl-row:first-child{margin-top:0}',
    '.sl-ico{flex:none;display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:11px;color:var(--sl-600);background:var(--sl-100)}',
    '.sl-ico svg{width:19px;height:19px}',
    '.sl-main{flex:1;min-width:0}',
    '.sl-main b{display:flex;align-items:center;gap:6px;overflow:hidden;white-space:nowrap;font-size:14px;font-weight:700;color:var(--sl-ink)}',
    '.sl-main small{display:block;margin-top:2px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:11px;color:var(--sl-ink4)}',
    '.sl-act{flex:none;height:28px;padding:0 12px;border:0;border-radius:14px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;color:var(--sl-ink3);background:#fff;box-shadow:inset 0 0 0 1px var(--sl-line)}',
    '.sl-act:active{transform:scale(.95)}',
    '.sl-sw{position:relative;flex:none;width:38px;height:22px;padding:0;border:0;border-radius:11px;background:#e5d9dd;cursor:pointer;transition:background .2s}',
    '.sl-sw::after{content:"";position:absolute;left:2px;top:2px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.22);transition:transform .2s cubic-bezier(.34,1.4,.64,1)}',
    '.sl-sw.on{background:var(--sl-600)}.sl-sw.on::after{transform:translateX(16px)}',
    '.sl-grip{flex:none;display:flex;align-items:center;justify-content:center;width:34px;height:40px;margin-left:-4px;border-radius:10px;color:#c9b6bd;cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none}',
    '.sl-grip svg{width:18px;height:18px}',
    '.sl-grip:active{color:var(--sl-600);background:var(--sl-50)}',
    /* 主推栏：固定两个位置 */
    /* 橱窗行：和顶部橱窗同一种样子（浅底一块 + 标题行 + 格子），标题行右边是开关和拖动把手，整块一起拖 */
    '.sl-row.sl-wrow{display:block;min-height:0;padding:12px 10px 10px;border-radius:18px;background:linear-gradient(160deg,var(--sl-50),#fff 75%);box-shadow:inset 0 0 0 1.5px var(--sl-200)}',
    '.sl-wrow > .sl-sh{display:flex;align-items:center;gap:8px;padding:0 0 0 4px}',
    '.sl-wrow > .sl-sh .sl-shd{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
    '.sl-wrow > .sl-sh .sl-sw{margin-left:auto}',
    '.sl-wrow > .sl-sh .sl-grip{flex:none;width:30px;height:32px;margin:-4px -4px -4px -2px;font-size:0;color:#c9b6bd}',
    '.sl-wrow .sl-pick{margin-top:8px}',
    /* ↑ ↓ 调顺序 */
    '.sl-mv{flex:none;display:flex;flex-direction:column;gap:3px;margin-right:2px}',
    '.sl-mv button{display:flex;align-items:center;justify-content:center;width:30px;height:21px;padding:0;border:0;border-radius:7px;cursor:pointer;color:var(--sl-600);background:var(--sl-50);box-shadow:inset 0 0 0 1px var(--sl-200);-webkit-tap-highlight-color:transparent}',
    '.sl-mv button svg{width:15px;height:15px}',
    '.sl-mv button.dn svg{transform:rotate(180deg)}',
    '.sl-mv button:active{background:var(--sl-100);transform:scale(.92)}',
    '.sl-mv button:disabled{cursor:default;color:#d8cbd0;background:#faf6f7;box-shadow:inset 0 0 0 1px #f1e8eb}',
    '.sl-row:not(.sl-wrow) .sl-mv{margin-right:6px}',
    '.sl-wrow > .sl-sh .sl-mv{margin:-6px -2px -6px 0}',
    '.sl-above{margin-bottom:10px}',
    '.sl-slots{margin:0 -2px;padding:12px 10px 10px;border-radius:18px;background:linear-gradient(160deg,var(--sl-50),#fff 75%);box-shadow:inset 0 0 0 1.5px var(--sl-200)}',
    '.sl-sh{display:flex;align-items:baseline;gap:8px;padding:0 4px}',
    '.sl-sh b{display:inline-flex;align-items:center;gap:4px;flex:none;font-size:14px;font-weight:800;color:var(--sl-700)}',
    '.sl-sh b svg{width:15px;height:15px;align-self:center}',
    '.sl-sh span{min-width:0;font-size:11.5px;color:var(--sl-ink4)}',
    '.sl-slot{position:relative;display:flex;align-items:center;gap:10px;width:100%;min-height:58px;margin-top:8px;padding:8px 10px 8px 11px;border:0;border-radius:15px;font:inherit;text-align:left;-webkit-tap-highlight-color:transparent}',
    '.sl-slot.is-on{background:#fff;box-shadow:inset 0 0 0 1.5px var(--sl-200),0 8px 18px -12px var(--sl-600)}',
    '.sl-slot.is-on .sl-ico{color:#fff;background:linear-gradient(135deg,var(--sl-500),var(--sl-700))}',
    '.sl-slot-actions{display:flex;flex:none;gap:4px}.sl-slot-actions .sl-act{min-height:32px;padding:0 8px}',
    '.sl-slot-actions .sl-act[aria-expanded="true"]{color:var(--sl-700);background:var(--sl-50)}',
    '.sl-off .sl-pinned-pair{flex-wrap:wrap}.sl-off .sl-pair-note{flex:0 0 100%}',
    '.sl-pair-note{display:block;margin:0;padding:0 5px;font-size:12px;line-height:1.5;color:var(--sl-700)}',
    '.sl-pair-note:not(:empty){margin-top:8px;padding:7px 9px;border-radius:9px;background:var(--sl-50)}',
    '.sl-no{flex:none;padding:0 6px;border-radius:7px;font-style:normal;font-size:10.5px;font-weight:800;line-height:18px;color:#fff;background:linear-gradient(135deg,var(--sl-500),var(--sl-700))}',
    '.sl-slot.is-empty{cursor:pointer;background:rgba(255,255,255,.7);box-shadow:none;outline:1.5px dashed var(--sl-200);outline-offset:-1.5px}',
    '.sl-slot.is-empty:active{background:var(--sl-50)}',
    '.sl-slot.is-empty.is-open{outline-color:var(--sl-500);background:#fff}',
    '.sl-plus{flex:none;position:relative;width:34px;height:34px;border-radius:11px;background:#fff;box-shadow:inset 0 0 0 1.5px var(--sl-200)}',
    '.sl-plus::before,.sl-plus::after{content:"";position:absolute;left:50%;top:50%;width:14px;height:2.2px;margin:-1.1px 0 0 -7px;border-radius:2px;background:var(--sl-600)}',
    '.sl-plus::after{transform:rotate(90deg)}',
    '.sl-slot.is-empty b{color:var(--sl-700)}',
    '.sl-slot.is-empty small{color:var(--sl-500)}',
    /* 选模块：展开在空位下面 */
    '.sl-pick{margin-top:8px;padding:10px;border-radius:15px;background:#fff;box-shadow:0 10px 24px -14px rgba(90,30,50,.45),inset 0 0 0 1px var(--sl-line);animation:sl-drop .22s ease both}',
    '@keyframes sl-drop{from{opacity:0;transform:translateY(-6px)}}',
    '.sl-pick p{display:flex;justify-content:space-between;margin:0 2px 8px;font-size:12px;font-weight:700;color:var(--sl-ink3)}',
    '.sl-pick p button{padding:0;border:0;background:none;font:inherit;font-size:12px;color:var(--sl-ink4);cursor:pointer}',
    '.sl-opts{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
    '.sl-opt{display:flex;align-items:center;gap:8px;min-width:0;padding:8px;border:0;border-radius:12px;font:inherit;text-align:left;cursor:pointer;background:var(--sl-50);box-shadow:inset 0 0 0 1px var(--sl-100)}',
    '.sl-opt:active{transform:scale(.97);background:var(--sl-100)}',
    '.sl-opt .sl-ico{width:30px;height:30px;border-radius:10px;background:#fff}',
    '.sl-opt span{min-width:0}',
    '.sl-opt b{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:13px;font-weight:700;color:var(--sl-ink)}',
    '.sl-opt small{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:10.5px;color:var(--sl-ink4)}',
    '.sl-none{grid-column:1/-1;margin:4px 0;text-align:center;font-size:12px;color:var(--sl-ink4)}',
    '.sl-sub2{display:flex;align-items:baseline;gap:8px;margin:18px 2px 10px;font-size:14px;font-weight:800;color:var(--sl-ink)}',
    '.sl-sub2 span{font-size:11.5px;font-weight:500;color:var(--sl-ink4)}',
    /* 并排：两张挨着的活动小卡合成一个标签，接缝上有「并排」小章 */
    '.sl-row.is-pa{border-radius:15px 15px 4px 4px;background:linear-gradient(180deg,#fff,#fffaf6)}',
    '.sl-row.is-pb{margin-top:2px;border-radius:4px 4px 15px 15px;background:linear-gradient(0deg,#fff,#fffaf6)}',
    '.sl-row.is-pa,.sl-row.is-pb{box-shadow:inset 0 0 0 1.5px #f3dcc4}',
    '.sl-row.is-pb::before{content:"并排";position:absolute;left:50%;top:-10px;z-index:2;padding:0 8px;border-radius:9px;transform:translateX(-50%);font-size:10px;font-weight:800;line-height:17px;color:#fff;',
    '  background:linear-gradient(135deg,#e9a44f,#c9792c);box-shadow:0 2px 6px -2px rgba(150,90,30,.6)}',
    '.sl-row.is-new,.sl-slot.is-new{animation:sl-pop .5s cubic-bezier(.34,1.4,.64,1)}',
    '@keyframes sl-pop{0%{transform:scale(.96)}60%{transform:scale(1.015)}100%{transform:none}}',
    /* 拖动中 */
    '.sl-row.is-drag{z-index:5;transition:box-shadow .2s;box-shadow:inset 0 0 0 1.5px var(--sl-500),0 16px 30px -12px rgba(90,30,50,.45)!important;cursor:grabbing}',
    '.sl-row.is-drag::before{display:none}',
    '.sl-list.is-dragging,.sl-list.is-dragging *{-webkit-user-select:none;user-select:none}',
    /* 未显示 */
    '.sl-sub{display:flex;align-items:center;gap:8px;margin:18px 2px 0;font-size:12px;font-weight:700;color:var(--sl-ink4)}',
    '.sl-sub::after{content:"";flex:1;height:1px;background:var(--sl-line)}',
    '.sl-off .sl-row{background:#fcfafb;box-shadow:inset 0 0 0 1px var(--sl-line);padding-right:10px}',
    '.sl-off .sl-main b{color:var(--sl-ink4)}',
    '.sl-off .sl-ico{color:var(--sl-ink4);background:#f3eef0}',
    '.sl-empty{margin:6px 0 0;padding:14px;border-radius:14px;text-align:center;font-size:12px;color:var(--sl-ink4);background:#fcfafb;border:1px dashed var(--sl-line)}',
    /* 右上角 ⓘ（我的查询记录）：没看过演示时一圈圈发光 */
    '.sl-help{position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;padding:0;border:0;border-radius:50%;cursor:pointer;',
    '  color:var(--sl-700);background:var(--sl-100);-webkit-tap-highlight-color:transparent}',
    '.sl-help svg{width:20px;height:20px}',
    '.sl-help:active{transform:scale(.92)}',
    '.sl-help.is-new::after{content:"";position:absolute;inset:-3px;border-radius:50%;box-shadow:0 0 0 2px var(--sl-500);animation:sl-ring 1.4s ease-out infinite}',
    '@keyframes sl-ring{0%{opacity:.9;transform:scale(.9)}100%{opacity:0;transform:scale(1.5)}}',
    /* 演示动画 */
    '.sl-guide{position:absolute;inset:-8px;z-index:30;border-radius:16px;background:rgba(255,255,255,.72);-webkit-backdrop-filter:blur(1.5px);backdrop-filter:blur(1.5px);cursor:pointer;animation:sl-in .25s ease both}',
    '@keyframes sl-in{from{opacity:0}}',
    '.sl-ghost{position:absolute;z-index:2;margin:0!important;pointer-events:none;box-shadow:inset 0 0 0 1.5px var(--sl-500),0 0 0 4px color-mix(in srgb,var(--sl-500) 22%,transparent),0 14px 28px -12px rgba(90,30,50,.5)!important}',
    '.sl-finger{position:absolute;z-index:4;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;pointer-events:none;background:radial-gradient(circle,rgba(255,255,255,.95) 0 38%,color-mix(in srgb,var(--sl-500) 55%,transparent) 40% 100%);',
    '  box-shadow:0 0 0 2px #fff,0 6px 16px -4px rgba(90,30,50,.55)}',
    '.sl-tap{position:absolute;z-index:3;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;pointer-events:none;box-shadow:0 0 0 3px var(--sl-500)}',
    '.sl-tip{position:absolute;left:14px;right:14px;z-index:5;display:flex;align-items:flex-start;gap:8px;padding:10px 12px;border-radius:14px;color:#fff;font-size:12.5px;line-height:1.55;',
    '  background:linear-gradient(135deg,#3a1f2a,#5c2c3d);box-shadow:0 12px 26px -12px rgba(40,10,20,.7)}',
    '.sl-tip em{flex:none;min-width:20px;height:20px;border-radius:10px;font-style:normal;font-size:11px;font-weight:800;line-height:20px;text-align:center;color:#5c2c3d;background:#ffd9a8}',
    '.sl-tip u{margin-left:auto;flex:none;align-self:center;text-decoration:none;font-size:11px;opacity:.6}',
    '@media (prefers-reduced-motion:reduce){.sl-row,.sl-sw::after{transition:none}.sl-row.is-new,.sl-slot.is-new,.sl-help.is-new::after,.sl-pick{animation:none}}'
  ].join('\n');

  function log(step, data) { console.log(TAG + ' ' + step, data === undefined ? '' : data); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function seen(key) { try { return !!localStorage.getItem(key); } catch (err) { return true; } }
  function markSeen(key) { try { localStorage.setItem(key, '1'); } catch (err) { /* 无痕模式 */ } }

  function ensureCss(doc) {
    if (doc.getElementById('slCss')) return;
    const st = doc.createElement('style');
    st.id = 'slCss';
    st.textContent = CSS;
    doc.head.appendChild(st);
  }

  /** 离 el 最近的可滚动祖先（拖到边缘时自动滚） */
  function scroller(el) {
    const win = el.ownerDocument.defaultView;
    for (let p = el.parentElement; p; p = p.parentElement) {
      const oy = win.getComputedStyle(p).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) return p;
    }
    return null;
  }

  /** 按当前 DOM 标记并排：挨在一起的两个可并排模块合成一张 */
  function decorate(list, pairIds) {
    let prev = null;
    Array.from(list.children).forEach(function (x) {
      x.classList.remove('is-pa', 'is-pb');
      if (pairIds.indexOf(x.getAttribute('data-id')) < 0) { prev = null; return; }
      if (prev) { prev.classList.add('is-pa'); x.classList.add('is-pb'); prev = null; } else prev = x;
    });
  }

  /** 按住把手拖动一行：其它行用 FLIP 平滑让位，松手回调 */
  function drag(list, row, e, pairIds, done) {
    const doc = list.ownerDocument;
    const grip = e.target.closest('.sl-grip');
    const box = scroller(list);
    const h = row.offsetHeight;
    const grab = e.clientY - row.getBoundingClientRect().top;
    const ids = function () { return Array.from(list.children).map(function (x) { return x.getAttribute('data-id'); }); };
    const before = ids().join();
    let y = e.clientY;
    let timer = 0;

    row.classList.add('is-drag');
    list.classList.add('is-dragging');
    try { grip.setPointerCapture(e.pointerId); } catch (err) { /* 老内核 */ }
    if (navigator.vibrate) { try { navigator.vibrate(8); } catch (err) { /* 不支持 */ } }

    function place() {
      row.style.transform = '';
      const natural = row.getBoundingClientRect().top;
      row.style.transform = 'translateY(' + (y - grab - natural) + 'px)';
    }
    function reorder() {
      const listTop = list.getBoundingClientRect().top;
      const center = y - grab + h / 2 - listTop;
      const all = Array.from(list.children);
      const rest = all.filter(function (x) { return x !== row; });
      let idx = 0;
      rest.forEach(function (s) { if (s.offsetTop + s.offsetHeight / 2 < center) idx++; });
      const cur = all.indexOf(row);
      if (cur === idx) return;
      const old = rest.map(function (s) { return s.offsetTop; });
      /* 挪的是别的行，被拖的这一行一直不离开文档（离开会丢掉指针捕获，松手收不到） */
      if (idx < cur) { for (let k = cur - 1; k >= idx; k--) list.insertBefore(rest[k], row.nextSibling); }
      else { for (let k = cur; k < idx; k++) list.insertBefore(rest[k], row); }
      decorate(list, pairIds);
      rest.forEach(function (s, i) {
        const d = old[i] - s.offsetTop;
        if (!d) return;
        s.style.transition = 'none';
        s.style.transform = 'translateY(' + d + 'px)';
      });
      void list.offsetHeight;
      rest.forEach(function (s) { s.style.transition = ''; s.style.transform = ''; });
    }
    function autoScroll() {
      if (!box) return;
      const r = box.getBoundingClientRect();
      const step = y < r.top + 44 ? -7 : y > r.bottom - 44 ? 7 : 0;
      if (!step) { timer = 0; return; }
      box.scrollTop += step;
      reorder();
      place();
      timer = requestAnimationFrame(autoScroll);
    }
    function move(ev) {
      y = ev.clientY;
      reorder();
      place();
      if (!timer) timer = requestAnimationFrame(autoScroll);
    }
    function end(ev) {
      if (ev && ev.type === 'pointerup' && typeof ev.clientY === 'number') { y = ev.clientY; reorder(); }
      doc.removeEventListener('pointermove', move);
      doc.removeEventListener('pointerup', end);
      doc.removeEventListener('pointercancel', end);
      if (timer) cancelAnimationFrame(timer);
      row.style.transform = '';
      row.classList.remove('is-drag');
      list.classList.remove('is-dragging');
      const now = ids();
      if (now.join() !== before) done(now);
    }
    doc.addEventListener('pointermove', move);
    doc.addEventListener('pointerup', end);
    doc.addEventListener('pointercancel', end);
  }

  /* ---------- 演示动画（我的查询记录） ---------- */
  function run(el, frames, ms, easing) {
    if (!el.animate) { Object.assign(el.style, frames[frames.length - 1]); return wait(ms); }
    el.animate(frames, { duration: ms, easing: easing || 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    return wait(ms);
  }
  function rel(el, box) {
    const r = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height, cx: r.left - b.left + r.width / 2, cy: r.top - b.top + r.height / 2 };
  }

  function mount(box, o) {
    const doc = box.ownerDocument;
    ensureCss(doc);
    box.classList.add('sl');
    const pairIds = o.pair || [];
    const hasSlots = Array.isArray(o.slots);
    let order = (o.order || []).slice();
    const nSlots = hasSlots ? Math.max(2, o.slots.length) : 0;   // 0、1 = 顶部橱窗；其余挂在列表的橱窗行里（o.rowSlots）
    let slots = hasSlots ? o.slots.slice(0, nSlots).map(function (x) { return x || null; }) : null;
    while (slots && slots.length < nSlots) slots.push(null);
    let picking = -1;
    /* back：模块从别的格子挪过来时记下原来的格子号，移出时如果那格还空着就放回去；普通列表模块按默认顺序（o.home）找原来的邻居 */
    let back = o.back || {};
    function homeIndex(id, list) {
      if (typeof back[id] === 'string' && back[id].indexOf('list:') === 0) return Math.min(Number(back[id].slice(5)), list.length);
      const home = o.home || [];
      const h = home.indexOf(id);
      if (h < 0) return list.length;
      for (let k = 0; k < list.length; k++) { const hk = home.indexOf(list[k]); if (hk > h) return k; }
      return list.length;
    }
    let fresh = '';
    let playing = null;

    function it(id) { return o.items[id] || { name: id }; }

    const rowSlots = o.rowSlots || {};
    const twinSlots = o.completeTwin ? rowSlots.twin : null;
    function accepts(i, id) { return ((o.accept && o.accept[i]) || o.candidates || []).indexOf(id) >= 0; }
    function slotName(i) { return (o.slotNames && o.slotNames[i]) || ('第 ' + (i + 1) + ' 位'); }
    function isTwin(i) { return twinSlots && twinSlots.includes(i); }
    function twinNote(message, reveal) {
      const note = box.querySelector('[data-sl-pair-note]');
      if (!note) return;
      note.textContent = message;
      if (reveal) note.scrollIntoView({ block: 'nearest' });
    }

    /** 一个橱窗格子（顶部那块、橱窗行里都用这一种）：放了是图标 + 名称 + 小标（顶部 / 腰部 / 左…）+ 一句说明 + 移出；空着是虚线 ＋ */
    function slotHtml(i) {
      const id = slots[i];
      const badge = (o.slotBadge && o.slotBadge[i]) || ('第 ' + (i + 1) + ' 位');
      const sub = (o.slotSub && o.slotSub[i]) || '';
      if (id) {
        const m = it(id);
        const remove = '<button type="button" class="sl-act" data-sl-out="' + i + '">移出</button>';
        const actions = isTwin(i)
          ? '<span class="sl-slot-actions"><button type="button" class="sl-act" data-sl-add="' + i + '" aria-expanded="' + (picking === i) + '">更换</button>' + remove + '</span>'
          : remove;
        return '<div class="sl-slot is-on' + (id === fresh ? ' is-new' : '') + '"><i class="sl-ico">' + (m.icon || '') + '</i>' +
          '<span class="sl-main"><b>' + esc(m.name) + '<em class="sl-no">' + esc(badge) + '</em></b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' +
          actions + '</div>' + (picking === i ? pickHtml(i) : '');
      }
      let html = '<button type="button" class="sl-slot is-empty' + (picking === i ? ' is-open' : '') + '" data-sl-add="' + i + '"><i class="sl-plus"></i>' +
        '<span class="sl-main"><b>放进' + esc(slotName(i)) + '</b><small>' + (sub ? esc(sub) + '，' : '') + '点这里选一个模块</small></span></button>';
      if (picking === i) html += pickHtml(i);
      return html;
    }

    /** 列表里的行；橱窗行（rowSlots）做成和顶部橱窗同一种样子：一块浅底，上面一行标题（+ 开关、拖动把手），下面是格子 */
    const UP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 14l6-6 6 6"/></svg>';
    /** 行右边的调顺序控件：arrows 模式是 ↑ ↓，否则是拖动把手 */
    function mover(id, label) {
      if (!o.arrows) return '<span class="sl-grip" aria-label="' + label + '">' + GRIP + '</span>';
      const k = order.indexOf(id);
      const cross = function (j) { return order[j] === o.topMarker && (o.aboveTop || []).indexOf(id) < 0; };   // 不能越过顶部橱窗的
      const noUp = k <= 0 || cross(k - 1);
      const noDown = k < 0 || k >= order.length - 1 || cross(k + 1);
      return '<span class="sl-mv"><button type="button" data-sl-up="' + id + '"' + (noUp ? ' disabled' : '') + ' aria-label="上移">' + UP + '</button>' +
        '<button type="button" class="dn" data-sl-down="' + id + '"' + (noDown ? ' disabled' : '') + ' aria-label="下移">' + UP + '</button></span>';
    }

    function row(id, on) {
      const m = it(id);
      const inSlots = on && slots && rowSlots[id];
      const pairNote = id === 'twin' && twinSlots ? '<p class="sl-pair-note" data-sl-pair-note role="status"></p>' : '';
      if (inSlots) {
        return '<li class="sl-row sl-wrow' + (id === fresh ? ' is-new' : '') + '" data-id="' + id + '">' +
          '<div class="sl-sh"><b>' + esc(m.name) + '</b>' + (m.desc ? '<span class="sl-shd">' + esc(m.desc) + '</span>' : '') +
            '<button type="button" class="sl-sw on" data-sl-sw="' + id + '" role="switch" aria-checked="true" aria-label="显示' + esc(m.name) + '"></button>' +
            mover(id, '按住拖动排序（整个橱窗一起走）') + '</div>' +
          inSlots.map(slotHtml).join('') + pairNote + '</li>';
      }
      return '<li class="sl-row' + (pairNote ? ' sl-pinned-pair' : '') + (id === fresh ? ' is-new' : '') + '" data-id="' + id + '">' +
        (m.icon ? '<i class="sl-ico' + (m.cls ? ' ' + m.cls : '') + '">' + m.icon + '</i>' : '') +
        '<span class="sl-main"><b>' + esc(m.name) + '</b>' + (m.desc ? '<small>' + esc(m.desc) + '</small>' : '') + '</span>' +
        '<button type="button" class="sl-sw' + (on ? ' on' : '') + '" data-sl-sw="' + id + '" role="switch" aria-checked="' + on + '" aria-label="显示' + esc(m.name) + '"></button>' +
        (on ? mover(id, '按住拖动排序') : '') + pairNote + '</li>';
    }

    const topSlots = o.topSlots || [0, 1];

    /** 各橱窗共用候选模块，已经占用的从候选区隐藏。 */
    function pickHtml(i) {
      const opts = (o.candidates || []).filter(function (id) { return accepts(i, id) && !slots.includes(id); });
      return '<div class="sl-pick"><p>选一个模块放进' + esc(slotName(i)) + '<button type="button" data-sl-cancel>取消</button></p><div class="sl-opts">' +
        (opts.length ? opts.map(function (id) {
          const m = it(id);
          return '<button type="button" class="sl-opt" data-sl-pick="' + id + '"><i class="sl-ico">' + (m.icon || '') + '</i><span><b>' +
            esc(m.name) + '</b><small>' + esc(m.desc || '') + '</small></span></button>';
        }).join('') : '<p class="sl-none">暂无可添加的模块，请先从其他橱窗移出一个。</p>') + '</div></div>';
    }

    function render() {
      const all = o.all || Object.keys(o.items);
      const off = all.filter(function (id) { return order.indexOf(id) < 0 && (!slots || slots.indexOf(id) < 0); });
      let html = '';
      if (o.how) html += '<p class="sl-how"><span><i>' + GRIP + '</i>按住拖动排序</span><span>开关管显示</span></p>';
      /* 排在顶部橱窗前面的（店家公告）画在顶部橱窗上面 */
      const mk = o.topMarker ? order.indexOf(o.topMarker) : -1;
      const above = mk > 0 ? order.slice(0, mk) : [];
      const below = order.filter(function (id) { return id !== o.topMarker && above.indexOf(id) < 0; });
      if (above.length) html += '<ol class="sl-list sl-above">' + above.map(function (id) { return row(id, true); }).join('') + '</ol>';
      if (slots) {
        html += '<section class="sl-slots"><div class="sl-sh"><b>' + CROWN + '顶部橱窗</b><span>' + (topSlots.length === 1 ? '首页最上面，1 格' : '首页最上面，固定 2 个位置') + '</span></div>' + topSlots.map(slotHtml).join('') + '</section>';
        html += '<h4 class="sl-sub2">其他模块<span>' + (o.arrows ? '点右边 ↑ ↓ 调上下顺序，开关管显示' : '按住 ⋮⋮ 拖动排序，开关管显示') + '</span></h4>';
      }
      html += below.length ? '<ol class="sl-list" data-sl-on>' + below.map(function (id) { return row(id, true); }).join('') + '</ol>' : '<p class="sl-empty">全部关掉了，打开下面的开关就会显示</p>';
      if (off.length) html += '<h4 class="sl-sub">未显示 · ' + off.length + '</h4><ul class="sl-list sl-off">' + off.map(function (id) { return row(id, false); }).join('') + '</ul>';
      box.innerHTML = html;
      const list = box.querySelector('[data-sl-on]');
      if (list) decorate(list, pairIds);
      fresh = '';
    }

    function commit(next, nextSlots, flash) {
      const got = o.onChange ? o.onChange(next.slice(), nextSlots ? nextSlots.slice() : null) : null;
      if (got && Array.isArray(got.order)) { order = got.order.slice(); if (got.slots) slots = got.slots.slice(); }
      else { order = Array.isArray(got) ? got.slice() : next.slice(); if (nextSlots) slots = nextSlots.slice(); }
      picking = -1;
      fresh = flash || '';
      render();
    }

    function updateSlots(nextOrder, changed, removed, allowDonor) {
      if (!twinSlots || !nextOrder.includes('twin')) return changed;
      const filled = o.completeTwin(changed, removed, allowDonor);
      if (!filled) twinNote('双子星固定显示两项。暂无其他可用活动补位，请在有新活动后再试。', true);
      return filled;
    }

    box.addEventListener('pointerdown', function (e) {
      if (e.button || playing) return;
      const g = e.target.closest('.sl-grip');
      if (!g || !box.contains(g)) return;
      e.preventDefault();
      const r = g.closest('.sl-row');
      drag(r.parentNode, r, e, pairIds, function (ids) { log('⚙ drag:', ids.join(' > ')); commit(ids, slots, ''); });
    });
    box.addEventListener('click', function (e) {
      if (playing) return;
      const t = e.target.closest('[data-sl-sw],[data-sl-add],[data-sl-out],[data-sl-pick],[data-sl-cancel],[data-sl-up],[data-sl-down]');
      if (!t || !box.contains(t)) return;
      const next = order.slice();
      if (t.hasAttribute('data-sl-up') || t.hasAttribute('data-sl-down')) {
        /* ↑ ↓：和上一行 / 下一行换位置，换完这一行闪一下 */
        const up = t.hasAttribute('data-sl-up');
        const mid = t.getAttribute(up ? 'data-sl-up' : 'data-sl-down');
        const k = next.indexOf(mid);
        const j = up ? k - 1 : k + 1;
        if (k < 0 || j < 0 || j >= next.length) return;
        next[k] = next[j];
        next[j] = mid;
        log('⚙ move:', mid + (up ? ' ↑' : ' ↓'));
        return commit(next, slots, mid);
      }
      if (t.hasAttribute('data-sl-add')) {
        const i = Number(t.getAttribute('data-sl-add'));
        picking = picking === i ? -1 : i;
        render();
        return;
      }
      if (t.hasAttribute('data-sl-cancel')) { picking = -1; render(); return; }
      if (t.hasAttribute('data-sl-pick')) {
        /* 填进空位；原来在下面列表里的就从列表拿走 */
        const id = t.getAttribute('data-sl-pick');
        if (picking < 0 || !accepts(picking, id) || slots.includes(id)) return;
        const s = slots.slice();
        const outgoing = s[picking];
        s[picking] = id;
        const orderWithout = next.filter(function (x) { return x !== id; });
        const filled = updateSlots(orderWithout, s, outgoing);
        if (!filled) return;
        if (outgoing) delete back[outgoing];
        if (next.includes(id)) back[id] = 'list:' + next.indexOf(id);
        if (o.onBack) o.onBack(back);
        log('⚙ slot ' + picking + ':', id);
        return commit(orderWithout, filled, id);
      }
      if (t.hasAttribute('data-sl-out')) {
        /* 移出：这个位置空出来；模块回到腰部橱窗里原来的位置（12-07 客户：不要跑到最上面）；只在顶部用的模块直接收起 */
        const i = Number(t.getAttribute('data-sl-out'));
        const id = slots[i];
        const s = slots.slice();
        s[i] = null;
        const b = back[id];
        if (typeof b === 'number' && b !== i && !s[b] && accepts(b, id)) s[b] = id;   // 回到原来的格子
        else if ((o.all || []).indexOf(id) >= 0) next.splice(homeIndex(id, next), 0, id);
        const filled = updateSlots(next, s, id, isTwin(i));
        if (!filled) return;
        delete back[id];
        const donor = isTwin(i) ? s.indexOf(filled[i]) : -1;
        if (donor >= 0) {
          if (filled[donor]) delete back[filled[i]];
          else back[filled[i]] = donor;
        }
        if (o.onBack) o.onBack(back);
        log('⚙ out ' + i + ':', id);
        commit(next, filled, isTwin(i) ? filled[i] : id);
        if (isTwin(i) && filled[i]) {
          const source = donor >= 0 ? '由' + slotName(donor) + '的「' : '已自动补入「';
          twinNote(source + it(filled[i]).name + (donor >= 0 ? '」补位。' : '」。'));
        }
        return;
      }
      const id = t.getAttribute('data-sl-sw');
      const k = next.indexOf(id);
      if (k >= 0) next.splice(k, 1); else next.push(id);
      const nextSlots = id === 'twin' && k < 0 ? updateSlots(next, slots) : slots;
      if (slots && !nextSlots) return;
      log('⚙ switch:', id + (k >= 0 ? ' off' : ' on'));
      commit(next, nextSlots, k >= 0 ? '' : id);
    });

    /* ---------- 演示：手指上下拖一行换位置 → 点开关 ---------- */
    function guide() {
      if (playing) return playing;
      const list = box.querySelector('[data-sl-on]');
      if (!list) return Promise.resolve();
      if (o.guideKey) markSeen(o.guideKey);
      if (o.onGuide) o.onGuide();
      let stop = false;
      const layer = doc.createElement('div');
      layer.className = 'sl-guide';
      layer.title = '点一下跳过';
      box.appendChild(layer);
      layer.addEventListener('click', function () { stop = true; });
      const rows = function () { return Array.from(list.querySelectorAll('.sl-row')); };
      function ghost(r) {
        const p = rel(r, layer);
        const g = r.cloneNode(true);
        g.classList.add('sl-ghost');
        g.classList.remove('is-new', 'is-drag', 'is-pa', 'is-pb');
        g.style.cssText = 'left:' + p.x + 'px;top:' + p.y + 'px;width:' + p.w + 'px;';
        layer.appendChild(g);
        return g;
      }
      function tip(n, total, text, y) {
        const t = doc.createElement('div');
        t.className = 'sl-tip';
        t.innerHTML = '<em>' + n + '/' + total + '</em><span>' + text + '</span><u>点击跳过</u>';
        layer.appendChild(t);
        t.style.top = Math.max(8, Math.min(layer.clientHeight - t.offsetHeight - 8, y)) + 'px';
        run(t, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], 260);
      }
      function finger(x, y) {
        const f = doc.createElement('i');
        f.className = 'sl-finger';
        f.style.left = x + 'px';
        f.style.top = y + 'px';
        layer.appendChild(f);
        return run(f, [{ opacity: 0, transform: 'scale(1.6)' }, { opacity: 1, transform: 'scale(1)' }], 320).then(function () { return f; });
      }
      function tap(x, y) {
        const t = doc.createElement('i');
        t.className = 'sl-tap';
        t.style.left = x + 'px';
        t.style.top = y + 'px';
        layer.appendChild(t);
        return run(t, [{ opacity: 1, transform: 'scale(.6)' }, { opacity: 0, transform: 'scale(2)' }], 520);
      }
      const steps = [
        async function (n, total) {
          const all = rows();
          const src = all[Math.min(2, all.length - 1)];
          const dst = all[0];
          if (!src || src === dst) return;
          const p = rel(src, layer);
          const dy = rel(dst, layer).y - p.y;
          tip(n, total, '按住右边 ⋮⋮ 上下拖，松手就换好位置，宫格里马上跟着变', p.y + p.h + 14);
          src.style.opacity = '.25';
          const g = ghost(src);
          const grip = rel(src.querySelector('.sl-grip'), layer);
          const f = await finger(grip.cx, grip.cy);
          await Promise.all([run(f, [{ transform: 'scale(1)' }, { transform: 'scale(.82)' }], 200), run(g, [{ transform: 'none' }, { transform: 'scale(1.03)' }], 200)]);
          await Promise.all([
            run(f, [{ transform: 'scale(.82)' }, { transform: 'translateY(' + dy + 'px) scale(.82)' }], 1000, 'cubic-bezier(.45,0,.25,1)'),
            run(g, [{ transform: 'scale(1.03)' }, { transform: 'translateY(' + dy + 'px) scale(1.03)' }], 1000, 'cubic-bezier(.45,0,.25,1)')
          ]);
          await run(f, [{ transform: 'translateY(' + dy + 'px) scale(.82)' }, { transform: 'translateY(' + dy + 'px)', opacity: 0 }], 300);
          await wait(1200);
          src.style.opacity = '';
        },
        async function (n, total) {
          const src = rows()[1] || rows()[0];
          if (!src) return;
          const p = rel(src, layer);
          const g = ghost(src);
          tip(n, total, '开关控制显示：关掉的不显示，排到最下面「未显示」，想要时再打开', p.y + p.h + 14);
          const s = rel(src.querySelector('.sl-sw'), layer);
          const f = await finger(s.cx + 26, s.cy + 36);
          await run(f, [{ transform: 'none' }, { transform: 'translate(-26px,-36px)' }], 450);
          await tap(s.cx, s.cy);
          g.querySelector('.sl-sw').classList.remove('on');
          await run(g, [{ opacity: 1 }, { opacity: .55 }], 300);
          await wait(700);
          await tap(s.cx, s.cy);
          g.querySelector('.sl-sw').classList.add('on');
          await run(g, [{ opacity: .55 }, { opacity: 1 }], 300);
          await wait(1000);
        }
      ];
      playing = (async function () {
        for (let i = 0; i < steps.length && !stop; i++) {
          layer.innerHTML = '';
          rows().forEach(function (r) { r.style.opacity = ''; });
          await Promise.race([steps[i](i + 1, steps.length), new Promise(function (r) { const t = setInterval(function () { if (stop) { clearInterval(t); r(); } }, 80); })]);
          await wait(120);
        }
        rows().forEach(function (r) { r.style.opacity = ''; });
        await run(layer, [{ opacity: 1 }, { opacity: 0 }], 220);
        layer.remove();
        playing = null;
      })();
      return playing;
    }

    render();
    if (o.guideKey && !seen(o.guideKey)) setTimeout(function () { if (box.isConnected) guide(); }, o.guideDelay || 650);
    return {
      set: function (next, nextSlots, nextBack) { order = (next || []).slice(); if (nextSlots) slots = nextSlots.slice(); if (nextBack) back = nextBack; picking = -1; render(); },
      get: function () { return { order: order.slice(), slots: slots ? slots.slice() : null }; },
      guide: guide
    };
  }

  /** 右上角「圈着问号」的演示按钮；没看过演示时外圈发光 */
  function helpHtml(guideKey, attr) {
    return '<button type="button" class="sl-help' + (guideKey && !seen(guideKey) ? ' is-new' : '') + '" ' + (attr || '') + ' aria-label="怎么用（播放演示）" title="怎么用">' + HELP + '</button>';
  }

  root.MemberSortList = { mount: mount, helpHtml: helpHtml, css: ensureCss };
})(window);
