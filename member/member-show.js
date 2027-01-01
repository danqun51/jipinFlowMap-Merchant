/* 晒图（会员端）：「去晒图」朋友圈 / 群组 → 选品牌 → 配文 → 上传截图 → 提交审核；「我的晒图」看审核结果，未通过可重新晒
   首页入口：精选推荐「我要参与晒图」→ 去晒图；「我的晒图奖励」→ 我的晒图。通过后的积分佣金进「我的账单 · 晒图」
   数据 member-show-data.js；提示走 MemberShare.toast / copy */
(function (root) {
  'use strict';

  const TAG = '[SHOW]';
  const D = root.MemberShowData;
  const ICON = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9A1.5 1.5 0 0 1 18.5 19h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.3"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>'
  };
  const BADGE = { pending: '待审核', passed: '已通过', rejected: '未通过' };

  let page = null;
  let records = [];
  let seq = 52;
  const state = { view: 'form', filter: 'all' };
  const form = { channel: 'moments', brand: '', caption: '', imgs: [] };

  function log(step, data) { console.log(TAG + ' ' + step, data === undefined ? '' : data); }
  function $(sel) { return page.querySelector(sel); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(text) { if (root.MemberShare) root.MemberShare.toast(text); }
  function reward(ch) { return ch.points + ' 积分 + ¥' + ch.commission.toFixed(2); }

  function shell() {
    return '<header class="st-nav"><button type="button" class="st-back" data-act="back" aria-label="返回">' + ICON.back + '</button><h1>晒图</h1><span></span></header>' +
      '<nav class="st-views"><button type="button" data-view="form">去晒图</button><button type="button" data-view="list">我的晒图</button></nav>' +
      '<main class="st-body"></main>' +
      '<input type="file" accept="image/*" multiple hidden data-file>';
  }

  /* ---------- 去晒图 ---------- */
  const settingsKey = 'nicai_photo_settings_v1';
  function currentSettings() {
    try { return D.settings(JSON.parse(localStorage.getItem(settingsKey))||{douyin:{enabled:true,points:0,commission:0}}); }
    catch { return D.settings(); }
  }
  document.addEventListener('input',e=>{
    if(!e.target.matches('[data-brand-search]'))return;
    const key=e.target.value.trim().toLowerCase();
    page.querySelectorAll('[data-brand]').forEach(b=>b.hidden=!b.dataset.brand.toLowerCase().includes(key));
  });
  let displayed;
  function formHtml() {
    displayed = currentSettings();
    const { channels, guide } = displayed;
    if (!channels.length) return '<p class="st-empty">晒图活动已暂停，可在「我的晒图」查看记录。</p>';
    const ch = channels.find(c => c.key === form.channel) || channels[0];
    form.channel = ch.key;
    const thumbs = form.imgs.map(function (src, i) {
      return '<span class="st-thumb"><img src="' + esc(src) + '" alt="截图 ' + (i + 1) + '" data-preview="' + i + '"><button type="button" data-del="' + i + '" aria-label="删除">×</button></span>';
    }).join('');
    const add = form.imgs.length < D.MAX_IMGS ? '<button type="button" class="st-add" data-act="pick">' + ICON.cam + '<small>' + form.imgs.length + '/' + D.MAX_IMGS + '</small></button>' : '';
    return '<section class="st-card"><div class="st-seg">' + channels.map(function (c) {
      return '<button type="button" data-channel="' + c.key + '" class="' + (c.key === form.channel ? 'on' : '') + '">' + c.label + '</button>';
    }).join('') + '</div><p class="st-reward">审核通过得 <b>' + reward(ch) + '</b></p></section>' +
      (guide ? '<section class="st-card"><h5>审核要求</h5><div style="white-space:pre-wrap;overflow-wrap:anywhere">' + esc(guide) + '</div></section>' : '') +
      '<section class="st-card"><h5>商品品牌</h5><input type="search" data-brand-search placeholder="搜索商品品牌" aria-label="搜索商品品牌"><div class="st-chips">' + D.BRANDS.map(function (b) {
        return '<button type="button" data-brand="' + esc(b) + '" class="' + (b === form.brand ? 'on' : '') + '">' + esc(b) + '</button>';
      }).join('') + '</div></section>' +
      '<section class="st-card"><h5>配文</h5><textarea data-caption maxlength="200" placeholder="说说你的使用感受">' + esc(form.caption) + '</textarea>' +
      '<p class="st-count">' + form.caption.length + '/200</p></section>' +
      '<section class="st-card"><h5>' + ch.label + '截图</h5><div class="st-grid">' + thumbs + add + '</div></section>' +
      '<button type="button" class="st-submit" data-act="submit">提交晒图</button>';
  }

  /* ---------- 我的晒图 ---------- */
  function cardHtml(r) {
    const ch = { ...D.channel(r.channel), ...r.reward };
    let foot;
    if (r.state === 'passed') foot = '<p class="st-foot is-ok">已到账 ' + reward(ch) + ' · 审核人 ' + esc(r.auditor) + '</p>';
    else if (r.state === 'rejected') foot = '<p class="st-foot is-bad">' + esc(r.reason) + '</p><button type="button" class="st-redo" data-redo="' + esc(r.no) + '">重新晒图</button>';
    else foot = '<p class="st-foot">门店审核中，通过后得 ' + reward(ch) + '</p>';
    return '<article class="st-rec">' +
      '<header><span class="st-tag">' + ch.label + '</span><b>' + esc(r.brand) + '</b><em class="st-badge is-' + r.state + '">' + BADGE[r.state] + '</em></header>' +
      (r.caption ? '<p class="st-cap">' + esc(r.caption) + '</p>' : '') +
      '<div class="st-pics">' + r.imgs.map(function (src, i) { return '<img src="' + esc(src) + '" alt="" data-pic="' + esc(r.no) + '" data-i="' + i + '">'; }).join('') + '</div>' +
      '<p class="st-meta"><span>' + esc(r.at) + '</span><button type="button" data-copy="' + esc(r.no) + '">' + esc(r.no) + ICON.copy + '</button></p>' + foot + root.ServiceReview.card(r.no) + '</article>';
  }

  function listHtml() {
    const sum = D.summary(records);
    const list = D.query(records, state.filter);
    return '<section class="st-sum"><p><span>已得积分</span><b>' + sum.points + '</b></p><p><span>已得佣金</span><b><small>¥</small>' + sum.commission.toFixed(2) + '</b></p></section>' +
      '<div class="st-chips st-filter">' + D.STATES.map(function (s) {
        return '<button type="button" data-filter="' + s[0] + '" class="' + (s[0] === state.filter ? 'on' : '') + '">' + s[1] + '<small>' + sum.counts[s[0]] + '</small></button>';
      }).join('') + '</div>' +
      (list.length ? list.map(cardHtml).join('') : '<p class="st-empty">还没有' + (state.filter === 'all' ? '晒图' : BADGE[state.filter] + '的晒图') + '</p>');
  }

  function render() {
    page.querySelectorAll('[data-view]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-view') === state.view); });
    $('.st-body').innerHTML = state.view === 'form' ? formHtml() : listHtml();
  }

  function go(view) { state.view = view; render(); window.scrollTo(0, 0); }

  /* ---------- 动作 ---------- */
  function addFiles(files) {
    const room = D.MAX_IMGS - form.imgs.length;
    const picked = Array.prototype.slice.call(files || [], 0, room);
    if (files && files.length > room) toast('最多上传 ' + D.MAX_IMGS + ' 张');
    picked.forEach(function (file) { form.imgs.push(URL.createObjectURL(file)); });
    log('⚙ addFiles:', { added: picked.length, total: form.imgs.length });
    render();
  }

  function submit() {
    log('▶ submit - form:', { channel: form.channel, brand: form.brand, captionLen: form.caption.length, imgs: form.imgs.length });
    const err = D.validate(form);
    if (err) { toast(err); log('✗ submit:', err); return; }
    const current = currentSettings();
    if (JSON.stringify(current) !== JSON.stringify(displayed)) {
      render();
      toast('晒图设置已更新，请核对后再提交');
      return;
    }
    const offer = current.channels.find(c => c.key === form.channel);
    if (!offer) { render(); return; }
    const record = D.create(form, new Date(), seq++, offer);
    records.unshift(record);
    Object.assign(form, { brand: '', caption: '', imgs: [] });
    state.filter = 'all';
    log('✓ submit done:', record.no);
    toast('已提交，等门店审核');
    go('list');
  }

  function redo(no) {
    const r = records.find(function (x) { return x.no === no; });
    Object.assign(form, { channel: r.channel, brand: r.brand, caption: r.caption, imgs: [] });
    log('▶ redo:', no);
    go('form');
  }

  function preview(srcs, index) {
    const mask = document.createElement('div');
    mask.className = 'st-preview';
    mask.innerHTML = '<img src="' + esc(srcs[index]) + '" alt=""><p>' + (index + 1) + ' / ' + srcs.length + '</p>';
    mask.addEventListener('click', function () { mask.remove(); });
    page.appendChild(mask);
  }

  function bind() {
    page.addEventListener('click', function (event) {
      const el = event.target.closest('[data-act],[data-view],[data-channel],[data-brand],[data-del],[data-preview],[data-filter],[data-redo],[data-copy],[data-pic]');
      if (!el) return;
      const a = function (k) { return el.getAttribute('data-' + k); };
      if (el.hasAttribute('data-view')) return go(a('view'));
      if (el.hasAttribute('data-channel')) { form.channel = a('channel'); return render(); }
      if (el.hasAttribute('data-brand')) { form.brand = a('brand'); return render(); }
      if (el.hasAttribute('data-del')) { form.imgs.splice(Number(a('del')), 1); return render(); }
      if (el.hasAttribute('data-preview')) return preview(form.imgs, Number(a('preview')));
      if (el.hasAttribute('data-filter')) { state.filter = a('filter'); return render(); }
      if (el.hasAttribute('data-redo')) return redo(a('redo'));
      if (el.hasAttribute('data-copy')) return root.MemberShare && root.MemberShare.copy(a('copy'), '编号已复制');
      if (el.hasAttribute('data-pic')) return preview(records.find(function (r) { return r.no === a('pic'); }).imgs, Number(a('i')));
      const act = a('act');
      if (act === 'pick') return $('[data-file]').click();
      if (act === 'submit') return submit();
      if (act === 'back' && root.goHome) root.goHome();
    });
    page.addEventListener('input', function (event) {
      if (!event.target.hasAttribute('data-caption')) return;
      form.caption = event.target.value;
      $('.st-count').textContent = form.caption.length + '/200';
    });
    $('[data-file]').addEventListener('change', function (event) { addFiles(event.target.files); event.target.value = ''; });
    /* 首页两个入口进不同页签（首页控制器负责显示页面） */
    document.addEventListener('click', function (event) {
      const entry = event.target.closest('a[data-act="show"],a[data-act="showList"]');
      if (entry) { state.view = entry.getAttribute('data-act') === 'show' ? 'form' : 'list'; render(); }
    });
  }

  function boot() {
    page = document.getElementById('pageShow');
    if (!page || !D) return;
    records = D.clone(D.INITIAL);
    root.addEventListener('storage', function (event) {
      if (state.view === 'form' && (event.key === settingsKey || event.key === null)) render();
    });
    log('▶ boot - records:', records.length);
    page.innerHTML = shell();
    bind();
    render();
  }

  root.MemberShow = {
    openRecords: function () {
      if (!page || !root.openPage) return;
      state.view = 'list';
      render();
      root.openPage('showList');
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
