/* 签到答题方案体验（sign-lab.html）
   6 种做法：A 浏览得奖（淘宝浏览任务）/ B 看完领现金（短视频激励）/ C 答案藏在海报（学习强国提示）/ D 小课堂（蚂蚁庄园）/ E 即时反馈（多邻国）/ F 拼多多综合
   题目由店家自定义：宣传标题、正文（几段都行）、图片（可不放）、题目、2~4 个选项、解析 —— 顶部「题目」可切换短 / 中 / 长三种内容看排版
   读题时间按宣传字数算（3~12 秒，正式版可由店家设定）；所有方案答错都能反悔重选；答对统一拆红包
   地址带 #F 之类可直接打开某个方案 */
(function () {
  'use strict';

  const TAG = '[SIGN_LAB]';
  const REWARD = { point: 30, cash: 0.19, tomorrow: 0.22 };
  const IMG = { serum: 'assets/draw/real/serum.png', cream: 'assets/draw/real/cream.png', toner: 'assets/draw/real/toner.png', gift: 'assets/draw/real/giftbox.png', mask: 'assets/draw/real/mask.png', sun: 'assets/draw/real/sunscreen.png' };

  /* ---------- 店家自定义的题目（三种长度） ---------- */
  const BANK = [
    { id: 'short', label: '短题 · 2 选项', tag: '会员福利', title: '会员礼盒免费领', text: '本月会员礼盒已上架，到店刷脸核销就能免费领取。', img: '',
      q: '会员礼盒要花钱吗？', opts: ['免费领取', '要花钱买'], a: 0, explain: '会员礼盒每月上新，到店刷脸核销就能免费领取，不用花钱。' },
    { id: 'mid', label: '中等 · 带图 3 选项', tag: '限时活动', title: '冬日焕新季 · 会员护理 2.5 折', img: IMG.serum,
      text: '活动时间：12 月 1 日 — 12 月 31 日。\n会员到店做护理，体验价低至 2.5 折，每人每天限 1 次，名额有限。',
      q: '冬日焕新季活动到哪天截止？', opts: ['12 月 15 日', '12 月 31 日', '1 月 15 日'], a: 1, explain: '冬日焕新季 12 月 1 日开始，12 月 31 日截止，会员到店护理低至 2.5 折。' },
    { id: 'long', label: '长文 · 4 个长选项', tag: '门店公告', title: '妮采专柜万象城店 · 到店指南与停车优惠', img: IMG.cream,
      text: '门店地址：广州市天河区万象城 L2 层 216 号，地铁 1 号线体育中心站 C 口出来步行 3 分钟。\n营业时间：每天 10:00 — 22:00，节假日照常营业。\n停车优惠：会员到店消费满 199 元免费停 2 小时，凭小票到服务台登记车牌即可。\n新品到店：冬季修护精华、氨基酸洁面已到货，到店可免费试用。',
      q: '会员到店消费满多少，可以免费停车 2 小时？', opts: ['满 99 元免费停 2 小时', '满 199 元免费停 2 小时', '满 299 元免费停 2 小时', '门店不提供停车优惠'], a: 1,
      explain: '会员到店消费满 199 元免费停 2 小时，凭小票到服务台登记车牌就行。' }
  ];

  const SCHEMES = [
    { id: 'A', name: '浏览得奖', ref: '淘宝「浏览 15 秒得奖励」', desc: '点签到先进店家活动页（整屏），右下角圆环计时，计满变「去答题」；中途离开会挽留', run: runBrowse },
    { id: 'B', name: '看完领现金', ref: '抖音 / 快手「看广告领奖励」', desc: '宣传像短视频一样自动翻页播放，右上角倒数「x 秒后可领取」，播完从下面升起题目；中途关掉会提醒放弃奖励', run: runVideo },
    { id: 'C', name: '答案藏在海报', ref: '学习强国「查看提示」', desc: '不计时，直接出题；不会就点「查看提示」，展开店家宣传，答案那句标红', run: runHint },
    { id: 'D', name: '小课堂', ref: '支付宝蚂蚁庄园「庄园小课堂」', desc: '一张卡一道题，答完翻出「知识解析」（就是店家宣传），再领奖励', run: runClass },
    { id: 'E', name: '即时反馈', ref: '多邻国（Duolingo）', desc: '分两屏：先看「今日门店消息」，再答题；选好点「检查」，底部弹绿 / 红反馈条和解析', run: runCheck },
    { id: 'F', name: '拼多多综合', ref: '拼多多「答题领现金」', desc: '红包弹窗：上面是店家宣传，下面是题目，限时倒计时 + 已领人数，答对直接拆红包', run: runPdd, rec: true }
  ];

  let scheme = SCHEMES[5];
  let varIdx = 1;
  let signed = false;
  let timers = [];

  /* ---------- 小工具 ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function log(step, data) { console.log(TAG + ' ' + step, data === undefined ? '' : data); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function later(fn, ms) { const t = setTimeout(fn, ms); timers.push(t); return t; }
  function every(fn, ms) { const t = setInterval(fn, ms); timers.push(t); return t; }
  function clearTimers() { timers.forEach(function (t) { clearTimeout(t); clearInterval(t); }); timers = []; }
  function item() { return BANK[varIdx]; }
  /** 读题时间按宣传字数：3~12 秒（正式版可由店家设定） */
  function readSec(it) { const n = (it.title + it.text).length; return Math.max(3, Math.min(12, Math.round(n / 14))); }
  function money(n) { return Number(n).toFixed(2); }

  function toast(t) {
    const el = $('#labToast');
    el.textContent = t;
    el.classList.add('on');
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { el.classList.remove('on'); }, 1800);
  }

  function ov(cls, html) {
    const el = document.createElement('div');
    el.className = 'ov ' + cls;
    el.innerHTML = html;
    $('#ovRoot').appendChild(el);
    requestAnimationFrame(function () { el.classList.add('on'); });
    return el;
  }
  function closeOv(el) {
    if (!el || !el.parentNode) return;
    el.classList.remove('on');
    el.classList.add('off');
    setTimeout(function () { el.remove(); }, 260);
  }
  function closeAll() { clearTimers(); $('#ovRoot').innerHTML = ''; }

  /** 拼多多式挽留框 → Promise<是否点了主按钮> */
  function confirmBox(title, text, ok, cancel) {
    return new Promise(function (resolve) {
      const el = ov('ov-cf', '<div class="ov-dim"></div><div class="cf"><h4>' + title + '</h4><p>' + text + '</p>' +
        '<button type="button" class="btn-red" data-ok>' + ok + '</button><button type="button" class="btn-text" data-no>' + cancel + '</button></div>');
      el.addEventListener('click', function (e) {
        if (e.target.closest('[data-ok]')) { closeOv(el); resolve(true); }
        else if (e.target.closest('[data-no]')) { closeOv(el); resolve(false); }
      });
    });
  }

  /* ---------- 宣传内容：答案那句可标红（对的选项原文出现在宣传里就自动找出来） ---------- */
  function textHtml(it, mark) {
    const key = it.opts[it.a];
    return it.text.split('\n').map(function (p) {
      let h = esc(p);
      if (mark && key && p.indexOf(key) >= 0) h = h.replace(esc(key), '<mark>' + esc(key) + '</mark>');
      else if (mark) {
        /* 选项原文不在宣传里：退一步找选项里的数字或关键词 */
        const core = (key.match(/[\d.]+\s*[元天日号层月]?/) || [])[0];
        if (core && p.indexOf(core.trim()) >= 0) h = h.replace(esc(core.trim()), '<mark>' + esc(core.trim()) + '</mark>');
      }
      return '<p>' + h + '</p>';
    }).join('');
  }
  function posterHtml(it, o) {
    o = o || {};
    return '<div class="po' + (o.big ? ' big' : '') + '">' + (it.img && !o.noImg ? '<i class="po-img" style="background-image:url(' + it.img + ')"></i>' : '') +
      '<div class="po-main"><span class="po-tag">' + esc(it.tag) + '</span><h5>' + esc(it.title) + '</h5><div class="po-text">' + textHtml(it, o.mark) + '</div></div></div>';
  }
  function markAnswer(root) { $$('mark', root).forEach(function (m) { m.classList.add('on'); }); }

  /* ---------- 题目组件：选项 2~4 个；答错显示「反悔，重新选」，可以一直反悔 ---------- */
  function quizHtml(it, o) {
    o = o || {};
    let opts = it.opts.map(function (t, i) { return [t, i]; });
    if (o.two && opts.length > 2) opts = [opts[it.a], opts[(it.a + 1) % opts.length]].sort(function (x, y) { return x[1] - y[1]; });
    return '<div class="qz">' + (o.noQ ? '' : '<p class="qz-q">' + esc(it.q) + '</p>') +
      '<div class="qz-opts' + (opts.length === 2 && o.two ? ' two' : '') + '">' + opts.map(function (p, k) {
        return '<button type="button" class="qz-o" data-i="' + p[1] + '"><em>' + 'ABCD'[k] + '</em><span>' + esc(p[0]) + '</span></button>';
      }).join('') + '</div><div class="qz-fb" hidden></div></div>';
  }
  /**
   * o.mode: 'instant'（点了就判）| 'pick'（只选中，外面调 judge）
   * o.onRight()；o.onWrong(api) 返回 true 表示自己处理了提示；o.look: 「再看一眼」按钮文案 + 回调
   */
  function bindQuiz(box, it, o) {
    let picked = -1;
    let locked = false;
    const fb = $('.qz-fb', box);
    const btns = function () { return $$('.qz-o', box); };
    box.addEventListener('click', function (e) {
      const b = e.target.closest('.qz-o');
      if (b && !locked) {
        picked = Number(b.getAttribute('data-i'));
        btns().forEach(function (x) { x.classList.toggle('sel', x === b); });
        if (o.mode === 'instant') judge(); else if (o.onPick) o.onPick(picked);
        return;
      }
      if (e.target.closest('.qz-regret')) return regret();
      if (e.target.closest('.qz-look') && o.look) o.look[1]();
    });
    function judge() {
      if (picked < 0) return;
      locked = true;
      const b = btns().find(function (x) { return Number(x.getAttribute('data-i')) === picked; });
      const right = picked === it.a;
      b.classList.remove('sel');
      b.classList.add(right ? 'right' : 'wrong');
      log('⚙ judge', { scheme: scheme.id, picked: picked, right: right });
      if (right) { fb.hidden = true; later(o.onRight, 650); return; }
      b.classList.add('shake');
      if (o.onWrong && o.onWrong(api)) return;
      fb.innerHTML = '<p>' + (o.wrongText || '选错啦～没关系，答案就在店家宣传里，看一眼再选') + '</p><div class="qz-acts">' +
        (o.look ? '<button type="button" class="qz-look">' + o.look[0] + '</button>' : '') + '<button type="button" class="qz-regret">反悔，重新选</button></div>';
      fb.hidden = false;
    }
    function regret() {
      locked = false;
      btns().forEach(function (x) {
        if (x.classList.contains('wrong')) x.classList.add('tried');
        x.classList.remove('sel', 'wrong', 'shake');
      });
      picked = -1;
      fb.hidden = true;
      if (o.onRegret) o.onRegret();
    }
    const api = { judge: judge, regret: regret, picked: function () { return picked; } };
    return api;
  }

  /* ---------- 模拟签到页（拼多多式） ---------- */
  const COIN = '<svg viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="lbG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2b8"/><stop offset=".5" stop-color="#ffcd4d"/><stop offset="1" stop-color="#e08a12"/></linearGradient></defs>' +
    '<circle cx="20" cy="20" r="18" fill="url(#lbG)"/><circle cx="20" cy="20" r="13" fill="none" stroke="rgba(255,250,220,.85)" stroke-width="1.6"/>' +
    '<path d="M15 13l5 7 5-7M20 20v8.5M15.8 21.6h8.4M15.8 25.4h8.4" fill="none" stroke="#a85d0a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const HAND = '<svg class="hand" viewBox="0 0 48 48" aria-hidden="true"><path d="M19 30V12a3 3 0 016 0v10l8.2 1.6a4 4 0 013.2 4.6l-1.6 9A5 5 0 0130 41H22a5 5 0 01-4-2l-6-8a3 3 0 014.6-3.8z" fill="#fff" stroke="#3a1a10" stroke-width="2.4" stroke-linejoin="round"/></svg>';

  function renderPage() {
    const week = [1, 2, 3, 4, 5, 6, 7].map(function (d) {
      const cls = d <= 2 || (d === 3 && signed) ? 'done' : d === 3 ? 'today' : d === 7 ? 'big' : '';
      const txt = d === 7 ? '大红包' : d === 3 && !signed ? money(REWARD.cash) : d <= 3 ? '已领' : money(d < 7 ? REWARD.cash : 1.88);
      return '<li class="' + cls + '"><span class="rpk">' + (cls === 'done' ? '' : txt) + '</span><em>' + (d === 3 ? '今天' : '第' + d + '天') + '</em></li>';
    }).join('');
    $('#pg').innerHTML =
      '<section class="pg-hero"><div class="pg-nav"><a href="index.html">‹ 首页</a><b>每日签到</b><span>规则</span></div>' +
        '<p class="pg-k">已连续签到 <b>' + (signed ? 3 : 2) + '</b> 天</p>' +
        '<h1 class="pg-h">今日签到领<em>' + money(REWARD.cash) + '</em>元</h1>' +
        '<p class="pg-s">+' + REWARD.point + ' 积分一起到账 · 答对 1 道门店小题就能领</p>' +
        '<div class="pg-coins"><span class="c1">' + COIN + '</span></div></section>' +
      '<section class="pg-card"><h3>连签 7 天<small>第 7 天开 <b>大红包</b></small></h3><ol class="pg-week">' + week + '</ol>' +
        (signed ? '<button type="button" class="pg-go signed" data-again>今日已签到 · 再体验一次</button>'
          : '<button type="button" class="pg-go" data-go>立即签到<small>领 ' + money(REWARD.cash) + ' 元</small>' + HAND + '</button>') + '</section>' +
      '<section class="pg-note">正在体验：<b>' + scheme.id + ' ' + scheme.name + '</b>（参考' + esc(scheme.ref) + '）<ol>' +
        '<li>点「立即签到」开始，答错都可以<b>反悔重选</b></li><li>顶部可以换方案，也可以换题目长短（店家自己编的题，长短不固定）</li>' +
        '<li>这一页只是体验，不影响正式签到</li></ol></section>';
    /* 金币堆 */
    $('.pg-coins').innerHTML = '<span class="c1">' + COIN + '</span><span class="c2">' + COIN + '</span><span class="c3">' + COIN + '</span>';
    $$('.pg-coins span').forEach(function (s) { const svg = s.firstChild; svg.setAttribute('class', s.className); s.replaceWith(svg); });
  }

  function renderBar() {
    $('#labTabs').innerHTML = SCHEMES.map(function (s) {
      return '<button type="button" class="lab-tab' + (s === scheme ? ' on' : '') + (s.rec ? ' rec' : '') + '" data-s="' + s.id + '"><i>' + s.id + '</i>' + s.name + '</button>';
    }).join('');
    $('#labRef').innerHTML = '<b>参考：' + esc(scheme.ref) + '</b>　' + esc(scheme.desc);
    let vars = $('#labVars');
    if (!vars) {
      vars = document.createElement('div');
      vars.id = 'labVars';
      vars.className = 'lab-vars';
      $('#labRef').before(vars);
    }
    vars.innerHTML = '<span>题目：</span>' + BANK.map(function (b, i) {
      return '<button type="button" class="lab-var' + (i === varIdx ? ' on' : '') + '" data-v="' + i + '">' + b.label + '</button>';
    }).join('');
    const on = $('.lab-tab.on');
    if (on) on.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }

  function setScheme(id) {
    scheme = SCHEMES.find(function (s) { return s.id === id; }) || scheme;
    closeAll();
    signed = false;
    history.replaceState(null, '', '#' + scheme.id);
    renderBar();
    renderPage();
    log('▶ scheme', scheme.id);
  }

  /* ========== A 浏览得奖（淘宝浏览任务） ========== */
  function runBrowse() {
    const it = item();
    const sec = readSec(it) + 3;   // 整页内容多，多给 3 秒
    let left = sec;
    let done = false;
    const el = ov('ov-page',
      '<header class="bp-bar"><button type="button" data-x aria-label="返回">‹</button><b>店家活动</b><span>浏览得签到奖励</span></header>' +
      '<div class="bp-scroll">' +
        '<div class="bp-hero"><span class="po-tag">' + esc(it.tag) + '</span><h2>' + esc(it.title) + '</h2>' + (it.img ? '<img src="' + it.img + '" alt="">' : '') + '</div>' +
        '<section class="bp-sec"><h4>活动详情</h4><div class="po-text">' + textHtml(it, false) + '</div></section>' +
        '<section class="bp-sec"><h4>本店热卖</h4><div class="bp-grid">' +
          [[IMG.toner, '玻尿酸保湿水', '89'], [IMG.mask, '修护面膜 10 片', '59'], [IMG.sun, '清透防晒乳', '79'], [IMG.cream, '冬日修护霜', '129']].map(function (g) {
            return '<div class="bp-goods"><img src="' + g[0] + '" alt=""><b>' + g[1] + '</b><em><small>¥</small>' + g[2] + '</em></div>';
          }).join('') + '</div></section>' +
        '<section class="bp-sec"><h4>门店信息</h4><div class="po-text"><p>妮采专柜 · 万象城店　10:00 — 22:00</p><p>广州市天河区万象城 L2 层 216 号</p></div></section>' +
      '</div>' +
      '<p class="bp-tip">浏览 <b>' + sec + '</b> 秒，就能答题领 ' + money(REWARD.cash) + ' 元</p>' +
      '<button type="button" class="bp-cap" data-cap><svg viewBox="0 0 82 82"><circle class="rb" cx="41" cy="41" r="39"/><circle class="rf" cx="41" cy="41" r="39"/></svg><b>' + sec + '</b><span>秒后答题</span></button>');
    const cap = $('.bp-cap', el);
    const ring = $('.rf', el);
    function tick() {
      left--;
      ring.style.strokeDashoffset = String(245 * left / sec);
      if (left > 0) { $('b', cap).textContent = left; return; }
      done = true;
      cap.classList.add('done');
      $('b', cap).textContent = '去答题';
      $('span', cap).textContent = '答对领 ' + money(REWARD.cash) + ' 元';
      const tip = $('.bp-tip', el);
      if (tip) tip.innerHTML = '浏览完成！点右边<b>「去答题」</b>，题目就考刚才这页';
    }
    requestAnimationFrame(function () { ring.style.strokeDashoffset = '245'; });
    every(function () { if (!done) tick(); }, 1000);
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-cap]')) {
        if (!done) { toast('再看 ' + left + ' 秒就能答题啦'); return; }
        return openQuizSheet(it, function () { closeOv(sheet); }, '回去再看看');
      }
      if (e.target.closest('[data-x]')) {
        if (done) { closeAll(); return; }
        confirmBox('还差 ' + left + ' 秒就能答题', '浏览满 ' + sec + ' 秒答对题目，<b>' + money(REWARD.cash) + ' 元</b>就到手了，确定离开吗？', '继续浏览', '残忍离开')
          .then(function (stay) { if (!stay) closeAll(); });
      }
    });
    let sheet = null;
    function openQuizSheet(q, back, backText) {
      sheet = ov('ov-sheet', '<div class="ov-dim" data-back></div><div class="sh"><i class="sh-grip"></i><div class="sh-hd"><b>答对领奖励</b><span class="sh-rw">+' + money(REWARD.cash) + ' 元 +' + REWARD.point + ' 积分</span></div>' +
        quizHtml(q) + '<p class="sh-note">点上面空白处可以回去再看看活动页</p></div>');
      bindQuiz($('.qz', sheet), q, { mode: 'instant', onRight: celebrate, look: [backText, back] });
      sheet.addEventListener('click', function (e) { if (e.target.closest('[data-back]')) back(); });
    }
  }

  /* ========== B 看完领现金（短视频激励） ========== */
  function runVideo() {
    const it = item();
    const sec = readSec(it) + 2;
    const paras = it.text.split('\n');
    /* 宣传拆成 3 页：标题 + 图 / 正文前半 / 正文后半 */
    const half = Math.ceil(paras.length / 2);
    const slides = [
      { h: it.title, p: '', img: it.img, bg: 'linear-gradient(160deg,#ff6a3d,#b5100f)' },
      { h: '活动详情', p: paras.slice(0, half).join('<br>'), img: '', bg: 'linear-gradient(160deg,#ff9d1c,#e8281f)' },
      { h: '到店就能享', p: (paras.slice(half).join('<br>') || paras.join('<br>')), img: it.img ? IMG.gift : '', bg: 'linear-gradient(160deg,#c8140f,#5a0a0a)' }
    ];
    const per = Math.round(sec * 1000 / slides.length);
    let left = sec;
    let done = false;
    let idx = -1;
    const el = ov('ov-video',
      '<div class="vd-bars">' + slides.map(function () { return '<i><b></b></i>'; }).join('') + '</div>' +
      '<div class="vd-top"><span class="vd-shop"><i></i>妮采专柜</span><button type="button" class="vd-cd" data-cd><b>' + sec + '</b> 秒后可领取奖励</button><button type="button" class="vd-x" data-x aria-label="关闭">✕</button></div>' +
      '<div class="vd-slides">' + slides.map(function (s) {
        return '<div class="vd-s" style="--bg:' + s.bg + '">' + (s.img ? '<img src="' + s.img + '" alt="">' : '') + '<h3>' + esc(s.h) + '</h3>' + (s.p ? '<p>' + s.p.split('<br>').map(esc).join('<br>') + '</p>' : '') + '</div>';
      }).join('') + '</div>' +
      '<p class="vd-sub">看完就能答题领 ' + money(REWARD.cash) + ' 元</p>' +
      '<div class="vd-q"><div class="sh-hd"><b>答对 1 题，领取奖励</b><span class="sh-rw">+' + money(REWARD.cash) + ' 元</span></div>' + quizHtml(it) + '</div>');
    function show(i) {
      idx = i;
      $$('.vd-s', el).forEach(function (s, k) { s.classList.toggle('on', k === i); });
      $$('.vd-bars b', el).forEach(function (b, k) {
        b.classList.remove('run', 'full');
        b.style.setProperty('--d', per + 'ms');
        if (k < i) b.classList.add('full');
        else if (k === i) { void b.offsetWidth; b.classList.add('run'); }
      });
    }
    function play() {
      show(0);
      for (let k = 1; k < slides.length; k++) later(function () { show(k); }, per * k);
    }
    play();
    every(function () {
      if (done) return;
      left--;
      if (left > 0) { $('.vd-cd b', el).textContent = left; return; }
      done = true;
      const cd = $('.vd-cd', el);
      cd.classList.add('done');
      cd.textContent = '✓ 已获得答题资格';
      $('.vd-q', el).classList.add('on');
    }, 1000);
    bindQuiz($('.vd-q .qz', el), it, { mode: 'instant', onRight: celebrate, look: ['重看一遍', function () { $('.vd-q', el).classList.remove('on'); play(); later(function () { $('.vd-q', el).classList.add('on'); }, per * slides.length); }] });
    el.addEventListener('click', function (e) {
      if (!e.target.closest('[data-x]')) return;
      if (done) { closeAll(); return; }
      confirmBox('现在退出将失去奖励', '再看 <b>' + left + '</b> 秒，答对 1 题就能领 <b>' + money(REWARD.cash) + ' 元</b>', '继续观看', '放弃奖励')
        .then(function (stay) { if (!stay) closeAll(); });
    });
    void idx;
  }

  /* ========== C 答案藏在海报（学习强国「查看提示」） ========== */
  function runHint() {
    const it = item();
    const el = ov('ov-sheet', '<div class="ov-dim" data-x></div><div class="sh"><i class="sh-grip"></i>' +
      '<div class="sh-hd"><b>答题领奖励</b><span class="sh-rw">+' + money(REWARD.cash) + ' 元 +' + REWARD.point + ' 积分</span></div>' +
      quizHtml(it) +
      '<button type="button" class="hs-hint" data-hint>📖 查看提示</button>' +
      '<div class="hs-po" hidden><p>提示：答案就在店家这条宣传里</p>' + posterHtml(it, { mark: true }) + '</div></div>');
    function hint() {
      const po = $('.hs-po', el);
      const btn = $('.hs-hint', el);
      po.hidden = false;
      btn.classList.add('on');
      btn.textContent = '提示已展开，答案标红了';
      later(function () { markAnswer(po); po.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 120);
    }
    bindQuiz($('.qz', el), it, { mode: 'instant', onRight: celebrate, wrongText: '选错啦～点「查看提示」，答案就在宣传里标红了', look: ['查看提示', hint] });
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-hint]')) hint();
      else if (e.target.closest('[data-x]')) closeAll();
    });
  }

  /* ========== D 小课堂（蚂蚁庄园） ========== */
  const BULB = '<svg viewBox="0 0 70 70" aria-hidden="true"><circle cx="35" cy="30" r="20" fill="#ffe28a"/><circle cx="35" cy="30" r="20" fill="none" stroke="#fff" stroke-width="3" opacity=".6"/>' +
    '<rect x="27" y="48" width="16" height="10" rx="3" fill="#fff"/><path d="M29 30l4 4 8-9" fill="none" stroke="#e8281f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function runClass() {
    const it = item();
    const el = ov('ov-class', '<div class="ov-dim" data-x></div><div class="cl"><button type="button" class="cl-x" data-x aria-label="关闭">✕</button>' +
      '<div class="cl-head"><b>妮采小课堂</b><span>今日 1 题 · 答对领 ' + money(REWARD.cash) + ' 元 + ' + REWARD.point + ' 积分</span>' + BULB + '</div>' +
      '<div class="cl-body">' + quizHtml(it, { two: true }) + '</div>' +
      '<div class="cl-ans" hidden></div></div>');
    const ans = $('.cl-ans', el);
    const q = bindQuiz($('.qz', el), it, {
      mode: 'instant',
      onRight: function () {
        ans.innerHTML = '<p class="cl-st ok">✓ 答对啦！</p><div class="cl-ex"><h6>知识解析</h6><p>' + esc(it.explain) + '</p></div>' +
          '<button type="button" class="btn-gold" data-claim>领取 ' + money(REWARD.cash) + ' 元 + ' + REWARD.point + ' 积分</button>';
        ans.hidden = false;
      },
      /* 答错：翻出解析（让顾客把宣传看一遍），再给「反悔，重新选」 */
      onWrong: function (api) {
        ans.innerHTML = '<p class="cl-st bad">✗ 再想想～</p><div class="cl-ex po"><div class="po-main"><h6>先看看店家怎么说，答案帮你标出来了</h6><div class="po-text">' + textHtml(it, true) + '</div></div></div>' +
          '<button type="button" class="btn-red" data-regret>反悔，重新选</button>';
        ans.hidden = false;
        later(function () { markAnswer(ans); }, 150);
        ans.querySelector('[data-regret]').addEventListener('click', function () { ans.hidden = true; api.regret(); });
        return true;
      }
    });
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-claim]')) celebrate();
      else if (e.target.closest('[data-x]')) closeAll();
    });
    void q;
  }

  /* ========== E 即时反馈（多邻国） ========== */
  function runCheck() {
    const it = item();
    const sec = readSec(it);
    const el = ov('ov-lesson',
      '<header class="lv-top"><button type="button" data-x aria-label="关闭">✕</button><div class="lv-prog"><i style="width:8%"></i></div><span class="lv-rw">+' + money(REWARD.cash) + ' 元</span></header>' +
      '<div class="lv-stage"></div><div class="lv-ft"><button type="button" class="lv-btn" data-next disabled></button></div><div class="lv-fb"></div>');
    const stage = $('.lv-stage', el);
    const btn = $('[data-next]', el);
    const fb = $('.lv-fb', el);
    let step = 1;
    let q = null;
    function step1() {
      step = 1;
      $('.lv-prog i', el).style.width = '45%';
      stage.innerHTML = '<h2 class="lv-h">今日门店消息</h2>' + posterHtml(it, { big: true }) + '<div class="lv-dots">' + new Array(sec + 1).join('<i></i>') + '</div>';
      let n = 0;
      btn.disabled = true;
      btn.textContent = '先看一看 · ' + sec;
      const t = every(function () {
        n++;
        $$('.lv-dots i', stage).forEach(function (d, k) { d.classList.toggle('on', k < n); });
        if (n < sec) { btn.textContent = '先看一看 · ' + (sec - n); return; }
        clearInterval(t);
        btn.disabled = false;
        btn.textContent = '我看完了';
      }, 1000);
    }
    function step2() {
      step = 2;
      $('.lv-prog i', el).style.width = '80%';
      stage.innerHTML = '<h2 class="lv-h">选出正确答案</h2>' + quizHtml(it);
      btn.disabled = true;
      btn.textContent = '检查';
      q = bindQuiz($('.qz', stage), it, {
        mode: 'pick',
        onPick: function () { btn.disabled = false; },
        onRight: function () {},
        onWrong: function () { return true; },
        onRegret: function () { btn.disabled = true; }
      });
    }
    function check() {
      const right = q.picked() === it.a;
      q.judge();
      fb.className = 'lv-fb on ' + (right ? 'ok' : 'bad');
      fb.innerHTML = right
        ? '<h4>✓ 太棒了！</h4><p>' + esc(it.explain) + '</p><button type="button" class="lv-btn" data-claim>领取奖励</button>'
        : '<h4>✗ 差一点！</h4><p>答案就在刚才的「今日门店消息」里，答案那句给你标出来了：</p>' + posterHtml(it, { mark: true, noImg: true }) +
          '<button type="button" class="lv-btn" data-regret>反悔，再选一次</button>';
      if (!right) later(function () { markAnswer(fb); }, 200);
      if (right) $('.lv-prog i', el).style.width = '100%';
    }
    step1();
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-next]')) { if (step === 1) step2(); else check(); return; }
      if (e.target.closest('[data-claim]')) { celebrate(); return; }
      if (e.target.closest('[data-regret]')) { fb.className = 'lv-fb'; q.regret(); return; }
      if (e.target.closest('[data-x]')) {
        confirmBox('确定退出吗？', '答对 1 题就能领 <b>' + money(REWARD.cash) + ' 元</b>，现在退出这次不算', '继续答题', '退出').then(function (stay) { if (!stay) closeAll(); });
      }
    });
  }

  /* ========== F 拼多多综合 ========== */
  function runPdd() {
    const it = item();
    let left = 5 * 60;
    const el = ov('ov-pdd', '<div class="ov-dim"></div><div class="pd"><div class="pd-ribbon">答题领现金</div><button type="button" class="pd-x" data-x aria-label="关闭">✕</button>' +
      '<div class="pd-in">' +
        '<p class="pd-timer">限时 <b data-mm>05</b>:<b data-ss>00</b> 后失效，答对立得 <b>' + money(REWARD.cash) + '</b> 元</p>' +
        '<div class="pd-box">' + posterHtml(it, { mark: true }) +
          '<div class="pd-q">' + quizHtml(it) + '</div></div>' +
        '<p class="pd-social"><i><b></b><b></b><b></b></i>已有 <em>1,286</em> 人答对领取</p>' +
      '</div></div>');
    every(function () {
      left = Math.max(0, left - 1);
      $('[data-mm]', el).textContent = String(Math.floor(left / 60)).padStart(2, '0');
      $('[data-ss]', el).textContent = String(left % 60).padStart(2, '0');
    }, 1000);
    bindQuiz($('.qz', el), it, {
      mode: 'instant',
      onRight: celebrate,
      wrongText: '差一点！答案就在上面的活动里，已经帮你标出来了～',
      onWrong: function () { later(function () { markAnswer(el); }, 150); return false; },
      look: ['看活动', function () { markAnswer(el); $('.po', el).scrollIntoView({ behavior: 'smooth', block: 'center' }); }]
    });
    el.addEventListener('click', function (e) {
      if (!e.target.closest('[data-x]')) return;
      confirmBox('红包还没领，确定放弃吗？', '答对 1 题就能拆 <b>' + money(REWARD.cash) + ' 元</b>红包，明天还能领 <b>' + money(REWARD.tomorrow) + ' 元</b>', '继续答题', '放弃红包')
        .then(function (stay) { if (!stay) closeAll(); });
    });
  }

  /* ---------- 答对：拆红包（所有方案共用） ---------- */
  const BURST = ['#ffd25e', '#ff9d1c', '#ffffff', '#ff5a3c', '#ffe9a8'];
  function celebrate() {
    closeAll();
    const el = ov('ov-rp', '<div class="ov-dim"></div><div class="rp">' +
      '<div class="rp-env"><div class="rp-top"><p class="rp-from">妮采专柜 给你发了一个签到红包</p><p class="rp-sub">答对啦，红包拿好</p></div>' +
        '<button type="button" class="rp-open" data-open>开</button><p class="rp-hint">点「开」拆红包</p></div>' +
      '<div class="rp-res"><p class="rp-k">恭喜获得</p><p class="rp-money"><b>0.00</b>元</p><p class="rp-pts">+' + REWARD.point + ' 积分 · 已存入钱包，可提现</p>' +
        '<p class="rp-tmr">明天继续签到可领 <b>' + money(REWARD.tomorrow) + ' 元</b></p>' +
        '<button type="button" class="btn-red" data-home>收下，回首页</button><button type="button" class="btn-text" data-stay>留在签到页</button></div>' +
      '<div class="rp-burst"></div></div>');
    el.addEventListener('click', function (e) {
      const open = e.target.closest('[data-open]');
      if (open && !open.classList.contains('spin')) {
        open.classList.add('spin');
        later(function () {
          $('.rp', el).classList.add('opened');
          burst($('.rp-burst', el));
          countMoney($('.rp-money b', el));
          if (navigator.vibrate) { try { navigator.vibrate([20, 40, 30]); } catch (err) { /* 不支持 */ } }
        }, 750);
        return;
      }
      if (e.target.closest('[data-home]')) { location.href = 'index.html'; return; }
      if (e.target.closest('[data-stay]')) { signed = true; closeAll(); renderPage(); toast('今日已签到，' + money(REWARD.cash) + ' 元已到账'); }
    });
    log('✓ celebrate', scheme.id);
  }
  function burst(box) {
    if (!box.animate) return;
    for (let i = 0; i < 40; i++) {
      const p = document.createElement('i');
      p.className = 'rp-p';
      const coin = i % 4 === 0;
      p.style.width = p.style.height = (coin ? 18 : 7) + 'px';
      p.style.borderRadius = coin ? '50%' : '2px';
      p.style.background = coin ? 'radial-gradient(circle at 35% 30%,#fff2b8,#ffcd4d 55%,#e08a12)' : BURST[i % BURST.length];
      box.appendChild(p);
      const a = Math.random() * Math.PI * 2;
      const d = 90 + Math.random() * 150;
      const x = Math.cos(a) * d, y = Math.sin(a) * d * .8 - 30;
      p.animate([
        { transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 },
        { transform: 'translate(-50%,-50%) translate(' + x + 'px,' + y + 'px) rotate(' + (Math.random() * 360) + 'deg)', opacity: 1, offset: .4 },
        { transform: 'translate(-50%,-50%) translate(' + x * 1.1 + 'px,' + (y + 260) + 'px) rotate(' + (Math.random() * 720) + 'deg)', opacity: 0 }
      ], { duration: 1500 + Math.random() * 800, easing: 'cubic-bezier(.15,.7,.35,1)', fill: 'forwards' });
    }
  }
  function countMoney(b) {
    const end = REWARD.cash;
    let t0 = 0;
    later(function () {
      requestAnimationFrame(function step(ts) {
        if (!t0) t0 = ts;
        const k = Math.min(1, (ts - t0) / 700);
        b.textContent = money(end * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      });
    }, 350);
  }

  /* ---------- 启动 ---------- */
  function boot() {
    const h = (location.hash || '').replace('#', '').toUpperCase();
    if (SCHEMES.some(function (s) { return s.id === h; })) scheme = SCHEMES.find(function (s) { return s.id === h; });
    renderBar();
    renderPage();
    document.addEventListener('click', function (e) {
      const t = e.target.closest('[data-s]');
      if (t) { setScheme(t.getAttribute('data-s')); return; }
      const v = e.target.closest('[data-v]');
      if (v) { varIdx = Number(v.getAttribute('data-v')); closeAll(); signed = false; renderBar(); renderPage(); toast('已换成「' + item().label + '」'); return; }
      if (e.target.closest('[data-go]')) { scheme.run(); return; }
      if (e.target.closest('[data-again]')) { signed = false; renderPage(); scheme.run(); }
    });
    log('▶ boot', scheme.id);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
