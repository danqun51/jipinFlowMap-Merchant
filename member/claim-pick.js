/* =========================================================
   每月免费领取 · 会员礼开场（12-11 对接清单）
   活动直链进来、有开场资格（claim.js 的 autoPick）→ 全屏不透明开场，活动页全程看不到：
   第 1 屏：中间莓粉礼盒，底部只突出「立即拆开」→ 暖金开盒动效（抖动、盖子炸飞、光柱、冲击波、金箔）；
   第 2 屏（同一全屏）：大礼品图 + 名称 / 规格 / 价值 / 0 元领；下方一行「上一个 · 序号 · 下一个」（首尾不循环），
   再下一行通栏「就选它，免费领」→ 保存当前礼品，直接进原领取步骤（定位 / 登录 / 关注 / 选店员）。
   右上角低调的「活动首页」只收起开场层，留在活动首屏；点背景不关。
   本文件还负责：入口页头图（未选 = 5 选 1，已选 = 你拆到的礼物）、礼品回填到后面各页。
   用法：ClaimPick.open(当前礼品 id, onPick)  ClaimPick.renderEntry(id)  ClaimPick.apply(id)
   ========================================================= */
(function (root) {
  'use strict';

  /* 礼品池（演示数据，接入后换成本期真实礼品）：前三款用页面里的大图（#pvTrack），后两款用透明底产品图 */
  const GIFTS = [
    { id: 'cleanser', name: '氨基酸净透洁面乳', size: '100g', feat: '温和洁净不紧绷', price: 68,
      desc: '氨基酸表活温和洁净，洗后不紧绷，敏感肌也能日常用' },
    { id: 'mist', name: '玻尿酸保湿喷雾', size: '150ml', feat: '随时补水定妆', price: 88,
      desc: '细腻喷雾一按即润，办公室、空调房随手补水' },
    { id: 'cream', name: '修护保湿面霜', size: '50g', feat: '舒缓修护屏障', price: 98,
      desc: '神经酰胺 + 积雪草，换季泛红干痒时的稳定剂' },
    { id: 'mask', name: '紫光焕亮面膜', size: '5 片装', feat: '提亮透润', price: 79,
      img: 'assets/draw/real/mask.png', desc: '烟酰胺精华液浸润，15 分钟敷出透亮好气色' },
    { id: 'serum', name: '臻颜紧致精华液', size: '30ml', feat: '淡纹紧致', price: 128,
      img: 'assets/draw/real/serum.png', desc: '多肽 + 玻色因，早晚 3 滴，轮廓更紧致' }
  ];
  if (new URLSearchParams(location.search).get('gift')==='monthly') {
    try {
      const data=JSON.parse(sessionStorage.getItem('merchant.monthly.preview'));
      const safe=value=>String(value||'').replace(/[<>&"']/g,'').slice(0,80);
      const valid=src=>typeof src==='string' && /^data:image\/(?:jpeg|webp|png);base64,[a-z0-9+/=]+$/i.test(src);
      if(data?.name){
        const gift={id:'monthly',name:safe(data.name),price:Number(data.price)||0,feat:safe(data.title),size:safe(data.tier),desc:safe(data.title),img:valid(data.image)?data.image:'assets/gift/cleanser.jpg'};
        GIFTS.push(gift);
        const pictures=[gift.img,...(data.details||[]).filter(valid).slice(0,3)];
        document.querySelectorAll('#pvTrack .pv-item img').forEach((el,i)=>{el.src=pictures[i+1]||gift.img;el.alt=gift.name});
      }
    }catch{}
  }
  const DEADLINE = '2026.12.31';
  const $ = function (id) { return document.getElementById(id); };
  const pad = function (n) { return (n < 10 ? '0' : '') + n; };
  const wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  const reduce = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- 图片：取页面大图；大图查看器补上后两款 ---------- */
  (function wireImages() {
    const pv = document.querySelectorAll('#pvTrack .pv-item img');
    GIFTS.forEach(function (g, i) { if (!g.img && pv[i]) g.img = pv[i].getAttribute('src'); });
    const track = $('pvTrack');
    if (!track) return;
    for (let i = pv.length; i < GIFTS.length; i++) {
      const it = document.createElement('div');
      it.className = 'pv-item';
      it.setAttribute('data-cl', 'pvClose');
      it.innerHTML = '<img src="' + GIFTS[i].img + '" alt="' + GIFTS[i].name + '" style="background:#f7f7f9">';
      track.appendChild(it);
    }
    const idx = $('pvIdx');
    if (idx) idx.textContent = '1 / ' + GIFTS.length;
  })();

  function find(id) { for (let i = 0; i < GIFTS.length; i++) if (GIFTS[i].id === id) return i; return -1; }
  function gift(id) { const i = find(id); return i < 0 ? null : GIFTS[i]; }
  function worth() {
    const ps = GIFTS.map(function (g) { return g.price; });
    return '¥' + Math.min.apply(null, ps) + '–' + Math.max.apply(null, ps);
  }

  /* ---------- 入口页：未选 = 5 选 1；已选 = 你拆到的礼物 + 再拆一个 ---------- */
  function renderEntry(id) {
    const g = gift(id);
    const hero = document.querySelector('.gx-hero');
    const copy = document.querySelector('.gx-copy');
    const fan = $('gxFan');
    if (hero) hero.classList.toggle('is-picked', !!g);
    if (copy) {
      copy.innerHTML = g
        ? '<p class="gx-kick">YOUR GIFT · 你拆到的礼物</p><h2 class="gx-title gx-name">' + g.name + '</h2>' +
          '<p class="gx-desc">' + g.size + ' · ' + g.feat + '<br>价值 ¥' + g.price + '，到店 <b>0 元领</b></p>' +
          '<button type="button" class="gx-re" data-cl="openPick"><i aria-hidden="true">↻</i>换一款看看</button>'
        : '<p class="gx-kick">NICAI · MEMBER GIFT</p><h2 class="gx-title">本月会员礼<em>' + GIFTS.length + ' 选 1</em></h2>' +
          '<p class="gx-desc">拆开礼盒看看是什么，不喜欢可以<b>换一个</b></p>';
    }
    if (fan) {
      fan.innerHTML = '<i class="gx-arch"></i>' + (g
        ? '<span class="gx-one"><img src="' + g.img + '" alt=""></span>'
        : [GIFTS[0], GIFTS[4], GIFTS[2]].map(function (x, i) { return '<span class="gx-f' + i + '"><img src="' + x.img + '" alt=""></span>'; }).join(''));
    }
    const w = $('gxWorth'); if (w) w.textContent = g ? '¥' + g.price : worth();
    const strip = $('gxStrip');
    if (strip) {
      strip.innerHTML = GIFTS.map(function (x, i) {
        const mine = g && g.id === x.id;
        return '<button type="button" class="gx-card' + (mine ? ' on' : '') + '" data-cl="pvOpen" data-idx="' + i + '" aria-label="查看' + x.name + '大图">' +
          '<span class="gx-pic"><img src="' + x.img + '" alt="" loading="lazy"></span>' +
          '<i class="gx-no">' + pad(i + 1) + '</i>' + (mine ? '<i class="gx-mine">已选</i>' : '') +
          '<b>' + x.name + '</b><em>' + x.size + ' · 价值 ¥' + x.price + '</em></button>';
      }).join('');
    }
    const cnt = document.querySelector('.gx-sec small'); if (cnt) cnt.textContent = GIFTS.length + ' 款 · 拆到哪款领哪款';
  }

  /* ---------- 选定礼品回填：选店员 / 中奖页 / 领取成功 / 领取详情 ---------- */
  function setImg(sel, src) { document.querySelectorAll(sel).forEach(function (el) { el.setAttribute('src', src); }); }
  function setTxt(sel, txt) { document.querySelectorAll(sel).forEach(function (el) { el.textContent = txt; }); }
  function apply(id) {
    let i = find(id); if (i < 0) i = 0;
    const g = GIFTS[i];
    setImg('#winRose .wc-pic img, .wg-pic img, #wsPic, .dp-pic img', g.img);
    setTxt('.wc-name, .ws-name, .op-txt b, .dp-txt b', g.name);
    setTxt('.ws-spec, .op-txt:not(.ok2-txt) span, .dp-txt span', g.size + ' · 门店自提');
    /* 选择店员页（12-12）：大图 + 品名 + 原价 */
    setImg('#csPic', g.img);
    setTxt('#csName', g.name);
    setTxt('#csOld', '¥' + g.price + '.00');
    setTxt('.wc-price b, .ws-price b', '¥' + g.price + '.00');
    setTxt('.wg-pn', g.price + '.00');
    setTxt('.op-price s, .dpp-l s', '¥' + g.price + '.00');
    setTxt('.dp-desc', g.desc);
    document.querySelectorAll('.op-pic').forEach(function (el) { el.style.backgroundImage = 'url("' + g.img + '")'; });
    document.querySelectorAll('.ok-prod, .op-pic, .dp-main, .dp-pic').forEach(function (el) { el.setAttribute('data-idx', i); });
    /* 选店员页：礼品已经拆出来了，不再写「马上为你揭晓」 */
    const ct = document.querySelector('.cd-cheer-t'); if (ct) ct.innerHTML = '你的礼物已备好<span>就差一步啦</span>';
    const cs = document.querySelector('.cd-cheer-s'); if (cs) cs.textContent = '「' + g.name + '」· 选好接待店员即可锁定';
    /* 选店员页的配图换成你挑中的那张礼遇卡（跟拆礼开场同一套卡面） */
    const art = document.querySelector('.cd-cheer-art');
    if (art) art.innerHTML = '<div class="cn-gift"><span class="cn-no">NO.' + pad(i + 1) + ' · MEMBER GIFT</span><span class="cn-win"><img src="' + g.img + '" alt="' + g.name + '"></span>' +
      '<b>' + g.name + '</b><em>' + g.size + ' · 价值 ¥' + g.price + '</em><i>0元领</i></div>';
    return g;
  }

  /* =========================================================
     拆礼物弹窗
     ========================================================= */
  const GOLD = 'url(#gbGold)';
  const BOX_BODY = '<svg viewBox="0 0 200 190" aria-hidden="true"><defs>' +
      '<linearGradient id="gbBody" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8375a"/><stop offset=".42" stop-color="#f28aa6"/><stop offset=".62" stop-color="#e46d8d"/><stop offset="1" stop-color="#a92f51"/></linearGradient>' +
      '<linearGradient id="gbGold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b07d36"/><stop offset=".48" stop-color="#ffe7ad"/><stop offset="1" stop-color="#bd8a43"/></linearGradient>' +
      '<linearGradient id="gbLid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb6c8"/><stop offset="1" stop-color="#e0617f"/></linearGradient>' +
      '<linearGradient id="gbIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a1430"/><stop offset="1" stop-color="#8e2a4b"/></linearGradient>' +
    '</defs>' +
    '<ellipse cx="100" cy="182" rx="74" ry="7" fill="rgba(0,0,0,.35)"/>' +
    '<rect x="40" y="88" width="120" height="14" rx="3" fill="url(#gbIn)"/>' +
    '<rect x="40" y="94" width="120" height="86" rx="6" fill="url(#gbBody)"/>' +
    '<rect x="40" y="94" width="120" height="12" fill="rgba(80,8,30,.28)"/>' +
    '<rect x="89" y="94" width="22" height="86" fill="' + GOLD + '"/>' +
    '<rect x="44" y="110" width="5" height="62" rx="2.5" fill="rgba(255,255,255,.32)"/>' +
    '</svg>';
  const BOX_LID = '<svg viewBox="0 0 200 190" aria-hidden="true">' +
    '<path d="M100 72C86 44 56 40 58 60c1.5 13 26 14 42 12z" fill="' + GOLD + '" stroke="#a8742f" stroke-width="1.2"/>' +
    '<path d="M100 72c14-28 44-32 42-12-1.5 13-26 14-42 12z" fill="' + GOLD + '" stroke="#a8742f" stroke-width="1.2"/>' +
    '<path d="M70 58c6 2 18 8 26 13M130 58c-6 2-18 8-26 13" stroke="rgba(150,95,30,.45)" stroke-width="1.6" fill="none"/>' +
    '<rect x="30" y="70" width="140" height="28" rx="6" fill="url(#gbLid)"/>' +
    '<rect x="88" y="70" width="24" height="28" fill="' + GOLD + '"/>' +
    '<rect x="36" y="74" width="46" height="5" rx="2.5" fill="rgba(255,255,255,.55)"/>' +
    '<circle cx="100" cy="71" r="8" fill="#f0c77a" stroke="#a8742f" stroke-width="1.2"/>' +
    '</svg>';
  const ARROW_L = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  const ARROW_R = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

  let box = null, cv = null, ctx = null, parts = [], raf = 0;
  let idx = 0, busy = false, onPick = null, seq = 0;
  const q = function (s) { return box.querySelector(s); };

  /* 全屏开场：不透明底，整页盖住活动页；第 1 屏拆礼盒，第 2 屏选礼品（同一层内切换） */
  function build() {
    box = document.createElement('div');
    box.className = 'gb';
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'gbTitle');
    box.innerHTML =
      '<div class="gb-bg" aria-hidden="true"><i class="gb-rays"></i><i class="gb-halo"></i>' +
        '<span class="gb-tw"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><i class="gb-flash"></i></div>' +
      '<header class="gb-top"><span class="gb-brand">NICAI · 会员礼</span>' +
        '<button type="button" class="gb-home" data-gb="home">活动首页<span aria-hidden="true">›</span></button></header>' +
      '<section class="gb-scene">' +
        '<div class="gb-head"><p class="gb-kick" id="gbKick"></p><h2 id="gbTitle"></h2><p class="gb-sub" id="gbSub"></p></div>' +
        '<div class="gb-stage">' +
          '<i class="gb-beam"></i><i class="gb-ring"></i>' +
          '<div class="gb-box" data-gb="open"><div class="gb-body">' + BOX_BODY + '</div><div class="gb-lid">' + BOX_LID + '</div></div>' +
          '<div class="gb-orb"><img id="gbImg" alt=""></div>' +
        '</div>' +
        '<div class="gb-info" aria-live="polite">' +
          '<h3 id="gbName"></h3><p class="gb-spec" id="gbSpec"></p>' +
          '<p class="gb-price"><span>价值 <b>¥<em id="gbVal">0</em></b></span><i class="gb-stamp">0元领</i></p>' +
        '</div>' +
        '<div class="gb-nav">' +
          '<button type="button" class="gb-prev" data-gb="prev">' + ARROW_L + '上一个</button>' +
          '<span class="gb-no" id="gbNo"></span>' +
          '<button type="button" class="gb-next" data-gb="next">下一个' + ARROW_R + '</button>' +
        '</div>' +
        '<div class="gb-cta">' +
          '<button type="button" class="gb-open" data-gb="open"><span>立即拆开</span></button>' +
          '<button type="button" class="gb-ok" data-gb="ok">就选它，免费领</button>' +
          '<p class="gb-tip" id="gbTip"></p>' +
        '</div>' +
      '</section>' +
      '<canvas class="gb-fx" aria-hidden="true"></canvas>';
    box.addEventListener('click', function (e) {
      const t = e.target.closest('[data-gb]');
      if (!t || t.disabled) return;          // 点空白 / 背景：留在开场
      const k = t.getAttribute('data-gb');
      if (k === 'home') { close(); return; }
      if (k === 'ok') { confirm(); return; }  // 选定不等动画，点了就走
      if (busy) return;
      if (k === 'open' && box.classList.contains('is-closed')) unbox();
      else if (k === 'next') flip(1);
      else if (k === 'prev') flip(-1);
    });
    document.body.appendChild(box);
    cv = q('.gb-fx');
    ctx = cv.getContext && cv.getContext('2d');
    GIFTS.forEach(function (g) { const im = new Image(); im.src = g.img; });
  }

  /* ---------- 小工具 ---------- */
  function A(el, frames, opt) {
    if (!el || !el.animate || reduce) return { finished: Promise.resolve(), cancel: function () {} };
    return el.animate(frames, opt);
  }
  function clear(el) { if (el && el.getAnimations) el.getAnimations().forEach(function (a) { a.cancel(); }); }
  function setPhase(p) {
    box.classList.toggle('is-closed', p === 'closed');
    box.classList.toggle('is-open', p === 'open');
  }
  function current() { return GIFTS[idx]; }

  function textClosed() {
    $('gbKick').textContent = 'NICAI · 12 月会员礼';
    $('gbTitle').textContent = '有一份惊喜礼物待拆开';
    $('gbSub').textContent = GIFTS.length + ' 款好礼，拆开挑一份带走';
    $('gbTip').textContent = '价值 ' + worth() + ' · 到店 0 元领 · 截止 ' + DEADLINE;
  }
  /* 礼品图先放进盒子里（看不见），文字等礼品升起来再揭晓，不剧透 */
  function prepImg() {
    const g = current();
    $('gbImg').setAttribute('src', g.img);
    $('gbImg').setAttribute('alt', g.name);
  }
  /* 第 2 屏：只刷新当前礼品和序号 */
  function textOpen() {
    const g = current();
    prepImg();
    $('gbKick').textContent = '✦ 恭喜拆到 ✦';
    $('gbTitle').textContent = '本月会员礼 · 挑一份带走';
    $('gbSub').textContent = '';
    $('gbName').textContent = g.name;
    $('gbSpec').textContent = g.size + ' · ' + g.feat;
    $('gbNo').innerHTML = '<b>' + pad(idx + 1) + '</b> / ' + pad(GIFTS.length);
    $('gbTip').textContent = '仅限本人到店领取 · 截止 ' + DEADLINE;
    /* 首尾不循环：第一件禁用「上一个」，最后一件禁用「下一个」 */
    q('.gb-prev').disabled = idx <= 0;
    q('.gb-next').disabled = idx >= GIFTS.length - 1;
  }
  /* 价值数字从 0 滚到实价 */
  function countUp(to, dur) {
    const el = $('gbVal'), t0 = performance.now(), my = ++seq;
    dur = reduce ? 0 : (dur == null ? 650 : dur);
    (function tick(now) {
      if (my !== seq) return;
      const p = dur ? Math.min(1, Math.max(0, (now - t0) / dur)) : 1;
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }

  /* ---------- 粒子：金箔彩带 + 星光（canvas，全屏） ---------- */
  function fitCanvas() {
    const d = Math.min(root.devicePixelRatio || 1, 2);
    cv.width = innerWidth * d; cv.height = innerHeight * d;
    cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  const COLORS = ['#ffd98a', '#f6c25b', '#fff3d6', '#ff9bb5', '#e9577c', '#ffffff', '#ffc9d8'];
  function spray(x, y, n, power, spread) {
    if (!ctx || reduce) return;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * (spread || 1.25);
      const v = (power || 1) * (5 + Math.random() * 9);
      const kind = Math.random();
      parts.push({
        x: x + (Math.random() - .5) * 40, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2,
        g: .24 + Math.random() * .12, drag: .985, life: 0, max: 70 + Math.random() * 60,
        r: kind < .5 ? 3 + Math.random() * 4 : 2 + Math.random() * 2.5,
        shape: kind < .5 ? 'rib' : (kind < .8 ? 'dot' : 'star'),
        rot: Math.random() * 6.28, vr: (Math.random() - .5) * .4, flip: Math.random() * 6.28,
        c: COLORS[(Math.random() * COLORS.length) | 0]
      });
    }
    if (!raf) raf = requestAnimationFrame(loop);
  }
  function star(x, y, r) {
    ctx.beginPath();
    for (let k = 0; k < 8; k++) { const rr = k % 2 ? r * .38 : r; const a = k * Math.PI / 4; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
  }
  function loop() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(function (p) { return p.life < p.max && p.y < innerHeight + 30; });
    parts.forEach(function (p) {
      p.life++; p.vx *= p.drag; p.vy = p.vy * p.drag + p.g; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.flip += .18;
      const fade = p.life > p.max * .7 ? 1 - (p.life - p.max * .7) / (p.max * .3) : 1;
      ctx.globalAlpha = Math.max(0, fade);
      ctx.fillStyle = p.c;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.shape === 'rib') { ctx.scale(1, Math.abs(Math.cos(p.flip)) + .15); ctx.fillRect(-p.r, -p.r * .45, p.r * 2, p.r * .9); }
      else if (p.shape === 'dot') { ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 6.29); ctx.fill(); }
      else { ctx.shadowColor = '#ffe3a1'; ctx.shadowBlur = 8; star(0, 0, p.r * 2.2); }
      ctx.restore();
    });
    ctx.globalAlpha = 1;
    raf = parts.length ? requestAnimationFrame(loop) : 0;
  }
  function mouth() {
    const r = q('.gb-box').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height * .5 };
  }

  /* ---------- 第 1 屏 → 第 2 屏：抖 → 盖子炸飞 → 白光 + 光柱 + 冲击波 + 金箔 → 礼品升起 → 价值滚动 + 盖章 ---------- */
  async function unbox() {
    busy = true;
    const bx = q('.gb-box'), lid = q('.gb-lid'), body = q('.gb-body'), orb = q('.gb-orb');
    bx.classList.remove('idle');
    prepImg();
    A(q('.gb-halo'), [{ opacity: .6, transform: 'scale(1)' }, { opacity: 1, transform: 'scale(1.3)' }], { duration: 560, fill: 'forwards', easing: 'ease-in' });
    A(q('.gb-cta'), [{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' });
    await A(bx, [
      { transform: 'rotate(0) scale(1)' }, { transform: 'rotate(-4deg) scale(1.02)' }, { transform: 'rotate(4deg) scale(1.03)' },
      { transform: 'rotate(-6deg) scale(1.05)' }, { transform: 'rotate(7deg) scale(1.06)' }, { transform: 'rotate(-8deg) scale(1.08,1.04)' },
      { transform: 'rotate(0) scale(1.14,.9)' }
    ], { duration: 560, easing: 'ease-in', fill: 'forwards' }).finished;

    /* 炸开 */
    const m = mouth();
    spray(m.x, m.y - 10, 110, 1.25);
    setTimeout(function () { spray(m.x, m.y - 10, 50, .9); }, 160);
    A(lid, [
      { transform: 'translate(0,0) rotate(0)', opacity: 1 },
      { transform: 'translate(-40px,-190px) rotate(-38deg)', opacity: 1, offset: .55 },
      { transform: 'translate(-80px,-150px) rotate(-70deg)', opacity: 0 }
    ], { duration: 900, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
    A(bx, [{ transform: 'scale(1.14,.9)' }, { transform: 'scale(.94,1.08)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out', fill: 'forwards' });
    A(q('.gb-flash'), [{ opacity: 0 }, { opacity: .95, offset: .18 }, { opacity: 0 }], { duration: 700, easing: 'ease-out' });
    A(q('.gb-ring'), [{ opacity: .9, transform: 'scale(.2)' }, { opacity: 0, transform: 'scale(3)' }], { duration: 800, easing: 'cubic-bezier(.1,.6,.3,1)' });
    A(q('.gb-beam'), [{ opacity: 0, transform: 'scaleY(.1)' }, { opacity: 1, transform: 'scaleY(1)', offset: .3 }, { opacity: 0, transform: 'scaleY(1.1)' }], { duration: 1100, easing: 'ease-out' });
    A(q('.gb-rays'), [{ opacity: .4, transform: 'rotate(0) scale(1)' }, { opacity: 1, transform: 'rotate(40deg) scale(1.3)', offset: .35 }, { opacity: .6, transform: 'rotate(90deg) scale(1.12)' }],
      { duration: 1600, easing: 'ease-out', fill: 'forwards' });
    A(q('.gb-scene'), [{ transform: 'translateY(0)' }, { transform: 'translateY(5px)' }, { transform: 'translateY(-2px)' }, { transform: 'translateY(0)' }], { duration: 260 });

    /* 礼品升起，盒子沉下去，同一全屏里换成选礼画面 */
    await wait(reduce ? 0 : 160);
    textOpen();
    setPhase('open');
    clear(orb);
    clear(q('.gb-cta'));
    A(orb, [
      { opacity: 0, transform: 'translateY(90px) scale(.15) rotate(-20deg)' },
      { opacity: 1, transform: 'translateY(-16px) scale(1.1) rotate(4deg)', offset: .62 },
      { opacity: 1, transform: 'translateY(0) scale(1) rotate(0)' }
    ], { duration: 820, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' });
    A(body, [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(60px) scale(.9)' }], { duration: 520, delay: 180, easing: 'ease-in', fill: 'forwards' });
    reveal(320, true);
    await wait(reduce ? 0 : 760);
    busy = false;
  }
  function reveal(delay, full) {
    const items = full ? [q('.gb-head'), q('#gbName'), q('#gbSpec'), q('.gb-price'), q('.gb-nav'), q('.gb-cta')] : [q('#gbName'), q('#gbSpec'), q('.gb-price')];
    items.forEach(function (el, i) {
      A(el, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: full ? 380 : 260, delay: delay + i * (full ? 70 : 40), easing: 'ease-out', fill: 'backwards' });
    });
    $('gbVal').textContent = '0';
    setTimeout(function () { countUp(current().price, full ? 650 : 360); }, reduce ? 0 : delay + (full ? 140 : 40));
    A(q('.gb-stamp'), [
      { opacity: 0, transform: 'scale(2.6) rotate(-24deg)' }, { opacity: 1, transform: 'scale(.9) rotate(-10deg)', offset: .7 }, { opacity: 1, transform: 'scale(1) rotate(-10deg)' }
    ], { duration: full ? 420 : 300, delay: delay + (full ? 620 : 200), easing: 'cubic-bezier(.5,0,.6,1.4)', fill: 'backwards' });
  }

  /* ---------- 上一个 / 下一个：只刷新当前礼品和序号（礼品左右滑换，带一点闪光） ---------- */
  async function flip(dir) {
    const to = idx + dir;
    if (to < 0 || to >= GIFTS.length) return;
    busy = true;
    const orb = q('.gb-orb');
    await A(orb, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(' + (-dir * 120) + 'px) scale(.72) rotate(' + (-dir * 12) + 'deg)' }],
      { duration: 220, easing: 'ease-in', fill: 'forwards' }).finished;
    idx = to;
    textOpen();
    A(orb, [{ opacity: 0, transform: 'translateX(' + (dir * 120) + 'px) scale(.72) rotate(' + (dir * 12) + 'deg)' },
      { opacity: 1, transform: 'translateX(' + (-dir * 6) + 'px) scale(1.04)', offset: .7 }, { opacity: 1, transform: 'none' }],
      { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' });
    A(q('.gb-flash'), [{ opacity: 0 }, { opacity: .35, offset: .3 }, { opacity: 0 }], { duration: 380 });
    const r = orb.getBoundingClientRect();
    spray(r.left + r.width / 2, r.top + r.height * .55, 16, .55, 1.6);
    reveal(40, false);
    await wait(reduce ? 0 : 300);
    busy = false;
  }

  /* ---------- 打开 / 收起 / 选定 ---------- */
  function open(id, cb) {
    if (!box) build();
    onPick = typeof cb === 'function' ? cb : null;
    const start = find(id);
    idx = start >= 0 ? start : 0;      // 没选过：拆出第 1 件；已选过：直接停在选中的那件
    busy = false;
    ['.gb-box', '.gb-lid', '.gb-body', '.gb-orb', '.gb-halo', '.gb-rays', '.gb-scene', '.gb-cta', '.gb-head'].forEach(function (s) { clear(q(s)); });
    box.hidden = false;
    document.documentElement.classList.add('gb-on');
    document.body.style.overflow = 'hidden';
    if (ctx) fitCanvas();
    q('.gb-box').classList.toggle('gone', start >= 0);
    if (start >= 0) { setPhase('open'); textOpen(); countUp(current().price, 0); }
    else { setPhase('closed'); textClosed(); q('.gb-box').classList.add('idle'); }
    if (start < 0) {
      A(q('.gb-box'), [{ transform: 'translateY(-80px) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, delay: 120, easing: 'cubic-bezier(.2,1.5,.4,1)', fill: 'backwards' });
      A(q('.gb-head'), [{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 260, fill: 'backwards' });
      A(q('.gb-cta'), [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 420, fill: 'backwards' });
    }
    setTimeout(function () { const b = q(start >= 0 ? '.gb-ok' : '.gb-open'); if (b) b.focus({ preventScroll: true }); }, 100);
  }

  /* 「活动首页」：只收起开场层，留在 claim.html 活动首屏 */
  function close() {
    document.documentElement.classList.remove('gb-on', 'gb-pre');
    if (!box) return;
    box.hidden = true;
    document.body.style.overflow = '';
    parts = [];
    if (ctx) ctx.clearRect(0, 0, cv.width, cv.height);
  }

  /* 就选它：保存当前礼品，直接进原领取步骤（不放动画） */
  function confirm() {
    if (!box.classList.contains('is-open')) return;
    const g = current();
    close();
    apply(g.id);
    if (onPick) onPick(g);
  }

  renderEntry('');
  root.ClaimPick = {
    GIFTS: GIFTS, open: open, close: close, apply: apply, renderEntry: renderEntry,
    find: function (id) { return Math.max(0, find(id)); },
    isOpen: function () { return !!box && !box.hidden; }
  };
})(window);
