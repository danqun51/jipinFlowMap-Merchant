/* 弹窗两种：
   MemberPopup.success(opts)      小卡片「领取成功」（带对勾）  opts: { title, amount, img, desc, button, skin, onClose }
   MemberPopup.notice(opts)       小卡片普通提示（无对勾），参数同 success，如抽奖次数用完
   MemberPopup.show(state, opts)  抽奖页用：全屏结果 'win' 恭喜中奖 | 'soldout' 名额已抢完 | 'done' 已经抽过
                                  opts: { kicker, amount, unit, big, extra, button, img, skin, onClose }，未传字段用默认文案；skin 可选（默认跟随主题色） */
(function (root) {
  'use strict';

  const IMG = 'assets/reward/';
  const STATES = {
    win: { kicker: '恭喜获得', extra: '已存入钱包', button: '开心收下' },
    soldout: { kicker: '来晚了一步', big: '名额已抢完', extra: '明天 10:00 补充名额，记得早点来', button: '看看其他福利' },
    done: { kicker: '今天已经抽过啦', big: '明天再来', extra: '明天签到再送 1 次抽奖机会', button: '好的' }
  };
  const ICONS = {
    soldout: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M10 24 32 12l22 12v24L32 60 10 48z"/><path d="M10 24l22 12 22-12M32 36v24"/><path d="M22 6l4 6M42 6l-4 6"/></svg>',
    done: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="10" y="14" width="44" height="40" rx="6"/><path d="M10 26h44M22 8v10M42 8v10"/><path d="m23 40 6 6 12-12"/></svg>',
    gift: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="22" width="48" height="12" rx="3"/><path d="M12 34v20h40V34M32 22v32"/><path d="M32 22c-4-8-14-12-16-6s8 6 16 6c8 0 18 0 16-6s-12-2-16 6"/></svg>'
  };

  let full = null;
  let card = null;
  let timers = [];
  let onClose = null;

  function sfx(name) { if (root.ncSfx) root.ncSfx(name); }

  function setText(scope, key, value) {
    scope.querySelector('[data-k="' + key + '"]').textContent = value || '';
  }

  function setPicture(box, src, fallbackSvg) {
    box.innerHTML = fallbackSvg || '';
    if (!src) return;
    box.innerHTML = '';
    const pic = document.createElement('img');
    pic.src = src;
    pic.alt = '';
    box.appendChild(pic);
  }

  function open(layer, done) {
    timers.forEach(clearTimeout);
    timers = [];
    onClose = done || null;
    layer.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function close() {
    timers.forEach(clearTimeout);
    timers = [];
    [full, card].forEach(function (layer) { if (layer) layer.hidden = true; });
    document.body.style.overflow = '';
    const done = onClose;
    onClose = null;
    if (done) done();
  }

  /* ---------- 小卡片：领取成功 ---------- */
  function buildCard() {
    card = document.createElement('div');
    card.className = 'ok-mask';
    card.hidden = true;
    card.innerHTML =
      '<div class="ok-card"><div class="ok-pic"></div>' +
        '<svg class="ok-check" viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-15"/></svg>' +
        '<h3 data-k="title"></h3><p class="ok-amt" data-k="amount"></p><p class="ok-desc" data-k="desc"></p>' +
        '<button type="button"></button></div>';
    document.body.appendChild(card);
    card.querySelector('button').addEventListener('click', close);
    card.addEventListener('click', function (event) { if (event.target === card) close(); });
  }

  function openCard(opts, check) {
    if (!card) buildCard();
    setText(card, 'title', opts.title);
    setText(card, 'amount', opts.amount);
    setText(card, 'desc', opts.desc);
    card.querySelector('button').textContent = opts.button || '好的';
    card.querySelector('.ok-check').style.display = check ? '' : 'none';
    setPicture(card.querySelector('.ok-pic'), opts.img);
    card.classList.toggle('has-pic', !!opts.img);
    if (opts.skin) card.setAttribute('data-skin', opts.skin);
    else card.removeAttribute('data-skin');
    card.hidden = true;
    void card.offsetWidth;  // 重新触发入场动画
    open(card, opts.onClose);
  }

  function success(opts) {
    openCard(Object.assign({ title: '领取成功' }, opts), true);
    sfx('coin');
  }

  function notice(opts) {
    openCard(opts, false);
    sfx('soft');
  }

  /* ---------- 全屏：抽奖结果三态 ---------- */
  function buildFull() {
    let petals = '';
    for (let i = 0; i < 16; i++) {
      petals += '<i style="--x:' + ((i * 37) % 100) + '%;--s:' + (10 + (i * 7) % 12) + 'px;--d:' + (5 + (i * 3) % 5) + 's;--delay:-' + ((i * 1.3) % 6).toFixed(1) + 's"></i>';
    }
    let burst = '';
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2;
      const r = 120 + (i % 3) * 45;
      const style = 'style="--dx:' + Math.round(Math.cos(angle) * r) + 'px;--dy:' + Math.round(Math.sin(angle) * r - 60) + 'px;--delay:' + (i % 4) * 0.05 + 's"';
      burst += i % 3 === 0 ? '<img ' + style + ' src="' + IMG + 'sparkle.png" alt="">' : '<i class="pp-coin" ' + style + '></i>';
    }
    full = document.createElement('div');
    full.hidden = true;
    full.innerHTML =
      '<div class="pp-bg"></div><img class="pp-rays" src="' + IMG + 'shine.png" alt="">' +
      '<div class="pp-petals">' + petals + '</div>' +
      '<div class="pp-result"><div class="pp-icon"></div><p data-k="kicker"></p>' +
        '<div class="pp-amt"><small>¥</small><b data-k="amount"></b></div><h3 class="pp-big" data-k="big"></h3>' +
        '<p class="pp-extra" data-k="extra"></p></div>' +
      '<div class="pp-burst">' + burst + '</div><div class="pp-flash"></div>' +
      '<button class="pp-btn" type="button" data-k="button"></button>';
    document.body.appendChild(full);
    full.querySelector('.pp-btn').addEventListener('click', close);
  }

  function show(state, opts) {
    if (!full) buildFull();
    const text = Object.assign({}, STATES[state], opts);
    ['kicker', 'amount', 'big', 'extra', 'button'].forEach(function (key) { setText(full, key, text[key]); });
    full.querySelector('.pp-amt small').textContent = text.unit === undefined ? '¥' : text.unit;
    const noAmount = state === 'win' && !text.amount;
    const icon = full.querySelector('.pp-icon');
    setPicture(icon, text.img, ICONS[noAmount ? 'gift' : state]);
    icon.classList.toggle('pic', !!text.img);
    full.toggleAttribute('data-noamt', noAmount);
    full.setAttribute('data-state', state);
    if (text.skin) full.setAttribute('data-skin', text.skin);
    else full.removeAttribute('data-skin');
    full.className = 'pp';
    full.hidden = true;
    void full.offsetWidth;  // 重新触发入场动画
    full.className = 'pp result';
    open(full, text.onClose);
    sfx('whoosh');
    if (state === 'win') {
      sfx('win');
      timers.push(setTimeout(function () { sfx('coin'); }, 180));
    } else {
      sfx('soft');
    }
  }

  root.MemberPopup = { success: success, notice: notice, show: show, close: close };
})(window);
