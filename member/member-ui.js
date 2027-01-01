/* 会员端二级页公共骨架（个人中心 / 钱包 / 积分 / 分红 / 推广 / 签到 / 门店 / 消息 共用）
   MemberUI.mount(act, { title, tab?, render(root, ui) })   注册页面：容器 #page<Act>，首页 PAGES 已登记
   MemberUI.open(act, fromAct?)   打开页面，返回键回到 fromAct（默认回首页）
   MemberUI.sheet(html) / dialog(html)   底部弹层 / 居中弹窗，[data-close] 关闭，返回弹层节点
   MemberUI.esc / money / toast / copy   转义、金额、轻提示、复制 */
(function (root) {
  'use strict';

  const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>';
  const pages = {};
  const from = {};

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return '¥' + Number(n || 0).toFixed(2); }
  function toast(t) { if (root.MemberShare) root.MemberShare.toast(t); }
  function copy(t, tip) { if (root.MemberShare) root.MemberShare.copy(t, tip); }
  function el(act) { return document.getElementById('page' + act[0].toUpperCase() + act.slice(1)); }

  /** 重新渲染某页（数据变了时调用） */
  function refresh(act) {
    const p = pages[act];
    if (!p || !p.node) return;
    /* 换新节点再渲染：页面在 render 里用 UI.on 绑事件，旧节点连同监听一起丢掉，避免重复绑定 */
    const old = p.node.querySelector('.mu-body');
    const body = old.cloneNode(false);
    old.replaceWith(body);
    p.render(body, api);
  }

  function open(act, fromAct) {
    from[act] = fromAct || '';
    refresh(act);
    if (root.openPage) root.openPage(act);
  }

  function back(act) {
    const target = from[act];
    if (target) open(target, from[target]);
    else if (root.goHome) root.goHome();
  }

  function mount(act, opts) {
    const node = el(act);
    if (!node) return;
    node.classList.add('mu-page');
    node.innerHTML = '<header class="mu-nav">' + (opts.tab&&act!=='records'&&act!=='service' ? '<span></span>' : '<button type="button" class="mu-back" data-mu-back aria-label="返回">' + BACK + '</button>') +
      '<h1>' + esc(opts.title) + '</h1><span class="mu-nav-r"></span></header><main class="mu-body"></main>';
    pages[act] = { node: node, render: opts.render };
    node.querySelector('.mu-nav').addEventListener('click', function (e) { if (e.target.closest('[data-mu-back]')) back(act); });
    refresh(act);
    if (opts.tab) {
      const src = document.querySelector('#pageHome .tabbar');
      if (src) {
        const bar = src.cloneNode(true);
        bar.querySelectorAll('.tab-item').forEach(function (b, i) { b.classList.toggle('on', i === opts.tab); });
        node.appendChild(bar);
      }
    }
  }

  function layer(cls, html) {
    const box = document.createElement('div');
    box.className = 'mu-mask ' + cls;
    box.innerHTML = '<div class="mu-panel">' + html + '</div>';
    box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('[data-close]')) box.remove(); });
    document.body.appendChild(box);
    return box;
  }
  function sheet(html) { return layer('is-sheet', html); }
  function dialog(html) { return layer('is-dialog', html); }

  /** 在 scope 内按 data-* 分发点击：handlers = { attr: fn(value, el) } */
  function on(scope, handlers) {
    scope.addEventListener('click', function (e) {
      const keys = Object.keys(handlers);
      for (let i = 0; i < keys.length; i++) {
        const hit = e.target.closest('[data-' + keys[i] + ']');
        if (hit && scope.contains(hit)) { handlers[keys[i]](hit.getAttribute('data-' + keys[i]), hit); return; }
      }
    });
  }

  function ready(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }

  /* 链接直达：index.html#stores 之类直接打开会员中心里的页面（签到页答题时点「看门店」用） */
  function openLinkedPage() {
    const route = location.hash.slice(1);
    if (Object.hasOwn(pages, route)) setTimeout(function () { open(route); }, 0);
  }
  root.addEventListener('load', openLinkedPage);
  root.addEventListener('hashchange', openLinkedPage);

  const api = { mount: mount, open: open, back: back, refresh: refresh, sheet: sheet, dialog: dialog, on: on, ready: ready, esc: esc, money: money, toast: toast, copy: copy };
  root.MemberUI = api;
})(window);
