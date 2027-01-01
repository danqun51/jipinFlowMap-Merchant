/* 抽奖链接 · 完整领取流程（客户 10 步）
   1 奖品页（九宫格，member-draw.js） → 2 授权定位 / 手机号 → 3 头像昵称 → 抽奖
   → 中奖全屏「立即领取」 → 4 领取页（领取状态步骤条） → 5 弹窗预选店员 → 7 完善个人资料
   → 8 领取结果（成功 / 失败 / 没名额） → 9 成功提示「查看详情」 → 10 中奖详情页（member-draw-detail.js）
   用户类型（新客 / 老客 / 僵尸粉）、抽奖结果、领取结果由右侧「演示切换」选择体验流程（member-draw-demo.js） */
(function (root) {
  'use strict';

  const TAG = '[DRAW_FLOW]';
  const PHONES = ['177****1159', '133****9081', '181****9725'];
  const HOME = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/></svg>';
  const STAFF = [
    { id: 'a1032', name: '王莉', role: '店长', no: 'A1032', tel: '138 2601 1032', tip: '分享给你的店员' },
    { id: 'a1067', name: '陈宇', role: '店员', no: 'A1067', tel: '139 2601 1067' },
    { id: 'b2108', name: '陈静', role: '店员', no: 'B2108', tel: '137 2601 2108' }
  ];
  const STEPS = ['抽中礼品', '选择店员', '完善资料', '到店领取'];
  const STEPS_OLD = ['抽中礼品', '选择店员', '到店领取'];   // 老客资料齐全，没有「完善资料」这一步
  const DEADLINE = '2026-12-31';
  const WX_NICK = '妮妮🌸';
  /* 演示用「微信头像」：紫色渐变底 + 花朵 */
  const WX_AVATAR = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6C3D3"/><stop offset="1" stop-color="#A58BF0"/></linearGradient></defs><rect width="96" height="96" fill="url(#g)"/><g fill="#fff" opacity=".92" transform="translate(48 46)"><circle r="9" cy="-14"/><circle r="9" cy="14"/><circle r="9" cx="-14"/><circle r="9" cx="14"/><circle r="7" fill="#FFD36E"/></g></svg>');
  const AVATAR = '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="24" fill="currentColor" opacity=".16"/><circle cx="24" cy="19" r="8" fill="currentColor" opacity=".7"/><path d="M9 40c3-8 9-11 15-11s12 3 15 11" fill="currentColor" opacity=".7"/></svg>';
  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>';
  const CROSS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M7 7l10 10M17 7 7 17"/></svg>';

  /* 用户类型（体验模式）：决定进入抽奖前要走哪些授权、资料表单预填什么
     新客：首次进入，定位 → 手机号 → 头像昵称全套授权
     老客：资料齐全，直接抽奖，选好店员即领取成功，不再填资料
     僵尸粉：3 年未活跃的老会员，直接抽奖，填写资料时逐项核对手机号、单位、地址 */
  const USERS = {
    new: { authed: false, phone: '', nick: '', name: '', avatar: '', profile: {} },
    old: { authed: true, phone: PHONES[0], nick: WX_NICK, name: '王妮', avatar: WX_AVATAR, profile: { org: '广州妮采美容', birthday: '1993-06-18' },
      address: { name: '王妮', phone: PHONES[0], region: ['广东省', '广州市', '白云区'], detail: '谢家庄和郎七巷 12 号' } },
    zombie: { authed: true, phone: '139****6620', nick: WX_NICK, name: '王妮', avatar: WX_AVATAR, profile: { org: '青县国际美妆', birthday: '1990-03-08' },
      address: { name: '王妮', phone: '139****6620', region: ['河北省', '沧州市', '青县'], detail: '盘古镇建设路 8 号' } }
  };
  const state = { authed: false, phone: '', nick: '', name: '', avatar: '', gender: 'f', staff: STAFF[0].id, prize: null, onClaimed: null, profile: {}, birthday: null, address: null, user: 'new' };
  const demo = { user: 'new', draw: 'win', claim: 'ok', nickFail: false };

  /* 切换体验流程：重置授权状态与资料，从头开始 */
  function setScenario(next) {
    Object.assign(demo, { nickFail: false, today: null }, next);
    const u = USERS[demo.user] || USERS.new;
    Object.assign(state, { authed: u.authed, phone: u.phone, nick: u.nick, name: u.name, avatar: u.avatar, profile: Object.assign({}, u.profile), birthday: BP.parse(u.profile.birthday), address: u.address || null, user: demo.user, staff: STAFF[0].id });
    hide();
    log('⚙ scenario:', Object.assign({}, demo));
  }
  let layer = null;
  const BP = root.MemberBirthdayPicker;
  const WA = root.MemberWxAddress;

  function log(step, data) { console.log(TAG + ' ' + step, data === undefined ? '' : data); }
  function staffOf(id) { return STAFF.filter(function (s) { return s.id === id; })[0]; }
  function esc(text) { const d = document.createElement('div'); d.textContent = text; return d.innerHTML; }

  /* ---------- 容器：底部弹层 sheet / 整页 page 共用一个 layer ---------- */
  function mount() {
    if (layer) return layer;
    layer = document.createElement('div');
    layer.className = 'df';
    layer.hidden = true;
    document.body.appendChild(layer);
    return layer;
  }

  function showSheet(html, bind) {
    mount();
    layer.innerHTML = '<div class="df-mask"><div class="df-sheet">' + html + '</div></div>';
    layer.hidden = false;
    bind(layer.querySelector('.df-sheet'));
  }

  /** opts.homeText：首页按钮带「返回首页」字样（客户 12-03：领取成功后的最后两页，带汉字更稳妥） */
  function showPage(title, html, bind, onBack, opts) {
    mount();
    /* 小程序常规：左上「‹ | ⌂ 返回首页」，右上是微信自己的胶囊（页面不画）；活动首页放最后两页底部 */
    const homeText = opts && opts.homeText;
    layer.innerHTML = '<div class="df-page"><header class="df-head"><span class="df-cap"><button type="button" class="df-back" aria-label="返回">‹</button>' +
      '<button type="button" class="df-home' + (homeText ? ' has-text' : '') + '" aria-label="返回首页">' + HOME + (homeText ? '返回首页' : '') + '</button></span><h2>' + title + '</h2></header>' +
      '<div class="df-body">' + html + '</div></div>';
    layer.hidden = false;
    layer.querySelector('.df-back').addEventListener('click', onBack || hide);
    layer.querySelector('.df-home').addEventListener('click', goHome);
    layer.querySelector('.df-body').scrollTop = 0;
    bind(layer.querySelector('.df-page'));
  }

  function hide() { if (layer) { layer.hidden = true; layer.innerHTML = ''; } }

  /** 回到会员中心首页。正式版：抽奖链接是 H5，用微信开放标签 wx-open-launch-weapp 拉起小程序首页；小程序内则 wx.reLaunch */
  function goHome() {
    log('▶ goHome');
    hide();
    if (root.goHome) root.goHome(true);
  }

  /** 回到抽奖活动首页（九宫格奖品页）：客户 12-03「领取最后两页要能回首页、回活动首页」 */
  function goActivity() {
    log('▶ goActivity');
    hide();
    if (root.openPage) root.openPage('draw');
  }

  function on(scope, selector, fn) {
    scope.querySelectorAll(selector).forEach(function (el) { el.addEventListener('click', function () { fn(el); }); });
  }

  /* ---------- 2. 授权：定位 → 手机号 ---------- */
  function askLocation(next) {
    log('▶ askLocation');
    showSheet(
      '<div class="df-wx"><b class="df-logo">集</b>集逍会员 申请</div>' +
      '<h3>获取你的位置信息</h3><p class="df-sub">将获取你的具体位置信息，用于为你推荐最近的门店</p>' +
      '<div class="df-row2"><button type="button" class="df-btn ghost" data-no>拒绝</button><button type="button" class="df-btn wx" data-ok>允许</button></div>',
      function (sheet) {
        on(sheet, '[data-ok]', function () { log('⚙ location: allow'); askPhone(next); });
        on(sheet, '[data-no]', function () { log('⚙ location: deny'); askPhone(next); });
      });
  }

  function askPhone(next) {
    log('▶ askPhone');
    showSheet(
      '<div class="df-wx"><b class="df-logo">集</b>集逍会员 申请</div>' +
      '<h3>获取你在平台绑定的手机号</h3><p class="df-sub">用于核对中奖身份、到店核销礼品</p>' +
      '<div class="df-list">' + PHONES.map(function (p, i) {
        return '<button type="button" data-phone="' + p + '">' + p + (i === 0 ? '<small>微信绑定号码</small>' : '') + '</button>';
      }).join('') + '</div>' +
      '<button type="button" class="df-link" data-no>不允许</button>',
      function (sheet) {
        on(sheet, '[data-phone]', function (el) {
          state.phone = el.getAttribute('data-phone');
          log('⚙ phone:', state.phone);
          askProfile(next);
        });
        on(sheet, '[data-no]', function () {
          log('✗ phone denied');
          hide();
          root.MemberPopup.notice({ title: '需要手机号才能参与', desc: '手机号用于核对中奖身份，不会对外展示', button: '知道了' });
        });
      });
  }

  /* ---------- 3. 头像 + 昵称（微信自动获取）+ 真实姓名 ---------- */
  function avatarHtml() {
    return state.avatar ? '<img src="' + state.avatar + '" alt="">' : AVATAR;
  }

  function askProfile(next) {
    log('▶ askProfile');
    if (!state.nick && !demo.nickFail) state.nick = WX_NICK;   // 昵称一般由微信自动获取；获取失败时留空让用户手动补填
    showSheet(
      '<h3>完善个人信息</h3><p class="df-sub">设置头像并填写真实姓名，便于门店核对身份</p>' +
      '<button type="button" class="df-avatar' + (state.avatar ? ' on' : '') + '" data-avatar>' + avatarHtml() + '<span>' + (state.avatar ? '点击更换头像' : '点击设置头像') + '</span></button>' +
      '<label class="df-field"><span>昵称</span><input data-nick maxlength="12" placeholder="' + (state.nick ? '请输入昵称' : '获取失败，请手动填写') + '" value="' + esc(state.nick) + '">' + (state.nick ? '<em class="df-auto">微信自动获取</em>' : '') + '</label>' +
      '<label class="df-field"><span>姓名<i>*</i></span><input data-name maxlength="8" placeholder="请输入真实姓名" value="' + esc(state.name) + '"></label>' +
      '<div class="df-field"><span>性别</span><div class="df-radio">' +
        [['m', '男'], ['f', '女']].map(function (g) { return '<button type="button" data-gender="' + g[0] + '"' + (state.gender === g[0] ? ' class="on"' : '') + '>' + g[1] + '</button>'; }).join('') +
      '</div></div>' +
      '<p class="df-err" hidden></p>' +
      '<button type="button" class="df-btn" data-save>保存并抽奖</button>',
      function (sheet) {
        const nick = sheet.querySelector('[data-nick]');
        const name = sheet.querySelector('[data-name]');
        const err = sheet.querySelector('.df-err');
        [nick, name].forEach(function (input) { input.addEventListener('input', function () { err.hidden = true; }); });
        on(sheet, '[data-avatar]', function (el) {
          chooseAvatar(function (url) {
            state.avatar = url;
            el.classList.add('on');
            el.innerHTML = avatarHtml() + '<span>点击更换头像</span>';
          });
        });
        on(sheet, '[data-gender]', function (el) {
          state.gender = el.getAttribute('data-gender');
          sheet.querySelectorAll('[data-gender]').forEach(function (b) { b.classList.toggle('on', b === el); });
        });
        on(sheet, '[data-save]', function () {
          const fail = !state.avatar ? '请先设置头像' : !nick.value.trim() ? '请填写昵称'
            : !name.value.trim() ? '请填写真实姓名' : !/^[\u4e00-\u9fa5·]{2,8}$/.test(name.value.trim()) ? '姓名请输入 2–8 个汉字' : '';
          if (fail) { err.textContent = fail; shake(err); return; }
          state.nick = nick.value.trim();
          state.name = name.value.trim();
          state.authed = true;
          log('✓ authed:', { phone: state.phone, nick: state.nick, name: state.name, gender: state.gender });
          hide();
          /* 头像昵称设好后先弹「关注公众号」，再继续（12-09 客户） */
          if (root.FollowMP) root.FollowMP.ask(next); else next();
        });
      });
  }

  /* 微信 chooseAvatar：底部菜单「用微信头像 / 从相册选择 / 拍照 / 取消」；相册和拍照调起手机真实的相册 / 相机 */
  function chooseAvatar(done) {
    log('▶ chooseAvatar');
    const sheet = document.createElement('div');
    sheet.className = 'df-mask df-over';
    sheet.innerHTML = '<div class="df-actions"><div class="df-actions-group">' +
      '<button type="button" data-wx><img src="' + WX_AVATAR + '" alt="">用微信头像</button>' +
      '<label>从相册选择<input type="file" accept="image/*" hidden></label>' +
      '<label>拍照<input type="file" accept="image/*" capture="user" hidden></label>' +
      '</div><button type="button" class="df-actions-cancel" data-cancel>取消</button></div>';
    layer.appendChild(sheet);
    const close = function () { sheet.remove(); };
    on(sheet, '[data-wx]', function () { log('⚙ avatar: wechat'); close(); done(WX_AVATAR); });
    on(sheet, '[data-cancel]', close);
    sheet.querySelectorAll('input[type=file]').forEach(function (input) {
      input.addEventListener('change', function () {
        const file = input.files && input.files[0];
        if (!file) return;
        log('⚙ avatar: file', { type: file.type, size: file.size });
        close();
        done(URL.createObjectURL(file));
      });
    });
    sheet.addEventListener('click', function (event) { if (event.target === sheet) close(); });
  }

  function shake(err) {
    err.hidden = false;
    err.classList.remove('shake');
    void err.offsetWidth;
    err.classList.add('shake');
  }

  /* 抽奖前确保已授权；已授权直接开抽 */
  function ensureAuth(next) {
    log('▶ ensureAuth - authed:', state.authed);
    if (state.authed) next();
    else askLocation(next);
  }

  /* ---------- 4 / 6. 领取页：状态步骤条 + 礼品 + 接待店员 ---------- */
  /* 步骤条：传当前步骤名；老客少一步 */
  function stepsHtml(name) {
    const steps = state.user === 'old' ? STEPS_OLD : STEPS;
    const current = steps.indexOf(name);
    return '<ol class="df-steps">' + steps.map(function (s, i) {
      return '<li class="' + (i < current ? 'done' : i === current ? 'now' : '') + '"><i>' + (i < current ? CHECK : i + 1) + '</i>' + s + '</li>';
    }).join('') + '</ol>';
  }

  function prizeHtml(tag) {
    const p = state.prize;
    return '<div class="df-prize"><img src="assets/draw/' + p.img + '" alt=""><div><b>' + p.name + '</b>' +
      // 领取成功前不提「到店领取」，避免会员以为不用填资料直接去店里
      '<small>' + (tag === '待核销' ? '请于 ' + DEADLINE + ' 前到店领取' : '完成领取，奖品才会为你保留') + '</small></div>' + (tag ? '<em>' + tag + '</em>' : '') + '</div>';
  }

  function claim(prize, onClaimed) {
    state.prize = prize;
    state.onClaimed = onClaimed;
    log('▶ claim:', prize.name);
    openClaimPage(true);
  }

  function openClaimPage(autoPick) {
    const staff = staffOf(state.staff);
    const quick = state.user === 'old';   // 老客资料齐全：选好店员直接领取
    showPage('领取礼品',
      stepsHtml('选择店员') + prizeHtml('待领取') +
      '<section class="df-card"><h4>接待店员</h4>' +
        '<button type="button" class="df-staff-row" data-pick><span class="df-ava">' + staff.name[0] + '</span><span><b>' + staff.name + ' · ' + staff.role + '</b><small>工号 ' + staff.no + '</small></span><em>更换 ›</em></button>' +
        '<p class="df-tip">到店时由该店员为你核销礼品</p></section>' +
      '<div class="df-foot"><button type="button" class="df-btn" data-next>' + (quick ? '确认领取' : '下一步：完善资料') + '</button></div>',
      function (page) {
        on(page, '[data-pick]', pickStaff);
        on(page, '[data-next]', function (btn) {
          if (!quick) return state.user === 'zombie' ? openVerify(0) : openForm();
          btn.disabled = true;
          btn.textContent = '领取中…';
          setTimeout(function () { openResult(demo.claim); }, 600);
        });
      });
    if (autoPick) setTimeout(pickStaff, 350);
  }

  /* ---------- 5. 弹窗预选店员：默认选中分享链接的店员 ---------- */
  function pickStaff() {
    log('▶ pickStaff - preselected:', state.staff);
    const sheet = document.createElement('div');
    sheet.className = 'df-mask df-over';
    sheet.innerHTML = '<div class="df-sheet"><h3>选择接待店员</h3><p class="df-sub">已为你预选分享链接的店员，可更换</p>' +
      '<div class="df-staff">' + STAFF.map(function (s) {
        return '<button type="button" data-staff="' + s.id + '"' + (s.id === state.staff ? ' class="on"' : '') + '><span class="df-ava">' + s.name[0] + '</span>' +
          '<span><b>' + s.name + ' · ' + s.role + '</b><small>工号 ' + s.no + (s.tip ? ' · ' + s.tip : '') + '</small></span><i>' + CHECK + '</i></button>';
      }).join('') + '</div><button type="button" class="df-btn" data-ok>确定</button></div>';
    layer.appendChild(sheet);
    let chosen = state.staff;
    on(sheet, '[data-staff]', function (el) {
      chosen = el.getAttribute('data-staff');
      sheet.querySelectorAll('[data-staff]').forEach(function (b) { b.classList.toggle('on', b === el); });
    });
    on(sheet, '[data-ok]', function () {
      state.staff = chosen;
      log('✓ staff:', staffOf(chosen).name);
      sheet.remove();
      openClaimPage(false);
    });
    sheet.addEventListener('click', function (event) { if (event.target === sheet) sheet.remove(); });
  }

  /* ---------- 7. 完善个人资料（僵尸粉先逐项核对旧资料） ---------- */
  const VERIFY = [
    { key: 'phone', label: '手机号', ask: '这个手机号还在用吗？', keep: '还在用', change: '已更换' },
    { key: 'org', label: '工作单位', ask: '还在这家单位吗？', keep: '还在', change: '已换单位' },
    { key: 'addr', label: '住址', ask: '还住在这里吗？', keep: '还住这', change: '已搬家' }
  ];

  function openVerify(index) {
    if (index >= VERIFY.length) { log('✓ verified:', state.profile); return openForm(); }
    const item = VERIFY[index];
    const value = item.key === 'phone' ? state.phone : item.key === 'addr' ? WA.full(state.address) : state.profile[item.key];
    log('▶ verify:', item.key);
    showPage('核对资料',
      stepsHtml('完善资料') +
      '<section class="df-card df-verify"><small>好久不见，资料可能有变化 · ' + (index + 1) + ' / ' + VERIFY.length + '</small>' +
        '<h4>' + item.label + '</h4><p class="df-old">' + esc(value) + '</p><p class="df-ask">' + item.ask + '</p>' +
        '<div class="df-edit" hidden><input data-v placeholder="请输入新的' + item.label + '"><p class="df-err" hidden>请填写新的' + item.label + '</p></div>' +
        '<div class="df-row2"><button type="button" class="df-btn ghost" data-change>' + item.change + '</button><button type="button" class="df-btn" data-keep>' + item.keep + '</button></div>' +
      '</section>',
      function (page) {
        const edit = page.querySelector('.df-edit');
        on(page, '[data-change]', function (btn) {
          if (item.key === 'addr') { state.address = null; return openVerify(index + 1); }   // 搬家：到资料页重新选微信收货地址或手工输入
          edit.hidden = false;
          edit.querySelector('input').focus();
          btn.hidden = true;
          page.querySelector('[data-keep]').textContent = '确认修改';
        });
        on(page, '[data-keep]', function () {
          if (!edit.hidden) {
            const v = edit.querySelector('input').value.trim();
            if (!v) { shake(edit.querySelector('.df-err')); return; }
            if (item.key === 'phone') state.phone = v; else state.profile[item.key] = v;
          }
          openVerify(index + 1);
        });
      }, index ? function () { openVerify(index - 1); } : function () { openClaimPage(false); });
  }

  /* 住址框：选了显示「姓名 电话 / 地址」，没选显示占位 */
  function addressHtml() {
    const a = state.address;
    return a ? '<b>' + esc(a.name) + '<small>' + esc(a.phone) + '</small></b><span>' + esc(WA.full(a)) + '</span>' : '<em>选择微信收货地址</em>';
  }

  function openForm() {
    log('▶ openForm');
    showPage('完善个人资料',
      stepsHtml('完善资料') +
      '<section class="df-card df-form">' +
        '<label><span>姓名<i>*</i></span><input data-f="name" value="' + esc(state.name) + '" placeholder="请输入真实姓名"></label>' +
        '<label><span>电话<i>*</i></span><input data-f="phone" value="' + esc(state.phone) + '" placeholder="请输入手机号"></label>' +
        '<label><span>单位</span><input data-f="org" value="' + esc(state.profile.org || '') + '" placeholder="选填"></label>' +
        '<label><span>生日</span><button type="button" class="df-pick' + (state.birthday ? '' : ' empty') + '" data-birthday>' + (state.birthday ? BP.label(state.birthday) : '请选择生日（可选农历）') + '</button></label>' +
      '</section>' +
      '<section class="df-addr"><p><span>详细住址</span><button type="button" data-manual>手工输入</button></p><button type="button" class="df-addr-box" data-wxaddr>' + addressHtml() + '</button></section>' +
      '<p class="df-err" hidden>请填写姓名和电话</p>' +
      '<div class="df-foot"><button type="button" class="df-btn" data-submit>提交并领取</button></div>',
      function (page) {
        on(page, '[data-birthday]', function (btn) {
          BP.open({ value: state.birthday, onOk: function (v) { state.birthday = v; btn.textContent = BP.label(v); btn.classList.remove('empty'); } });
        });
        const box = page.querySelector('[data-wxaddr]');
        const setAddress = function (a) { state.address = a; box.innerHTML = addressHtml(); };
        on(page, '[data-wxaddr]', function () { WA.choose({ onPick: setAddress }); });
        on(page, '[data-manual]', function () { WA.recognize({ onFill: setAddress }); });
        on(page, '[data-submit]', function (btn) {
          const val = function (k) { return page.querySelector('[data-f="' + k + '"]').value.trim(); };
          if (!val('name') || !val('phone')) { shake(page.querySelector('.df-err')); return; }
          state.name = val('name');
          state.phone = val('phone');
          log('→ submit:', { name: val('name'), org: val('org'), birthday: BP.label(state.birthday), address: WA.full(state.address), staff: staffOf(state.staff).name });
          btn.disabled = true;
          btn.textContent = '提交中…';
          setTimeout(function () { log('← submit:', demo.claim); openResult(demo.claim); }, 700);
        });
      }, function () { openClaimPage(false); });
  }

  /* 领取成功后的中奖记录（带编号）；at 不传为当前时间 */
  function makeRecord(prize, at) {
    return root.MemberDrawDetail.createRecord({ prize: prize, staff: staffOf(state.staff), deadline: DEADLINE, member: { name: state.name, phone: state.phone }, at: at });
  }

  /* ---------- 8 / 9. 领取结果：成功 / 失败 / 没名额 ---------- */
  function openResult(kind) {
    const staff = staffOf(state.staff);
    const views = {
      ok: { icon: CHECK, title: '领取成功', desc: '礼品已为你保留，请于 ' + DEADLINE + ' 前到店，由 ' + staff.name + ' 为你核销', main: '查看详情', tag: '待核销' },
      fail: { icon: CROSS, title: '领取失败', desc: '网络开小差了，奖品已为你保留，稍后在中奖记录里重新领取', main: '返回活动首页', tag: '已保留' }
    };
    const v = views[kind];
    const record = kind === 'ok' ? makeRecord(state.prize) : null;
    showPage('领取结果',
      (kind === 'ok' ? stepsHtml('到店领取') : '') +
      '<div class="df-result is-' + kind + '"><i>' + v.icon + '</i><h3>' + v.title + '</h3><p>' + v.desc + '</p></div>' +
      prizeHtml(v.tag) +
      '<div class="df-foot"><button type="button" class="df-btn" data-main>' + v.main + '</button>' +
        (kind === 'ok' ? '<button type="button" class="df-btn ghost" data-activity>返回活动首页</button>' : '') + '</div>',
      function (page) {
        on(page, '[data-activity]', goActivity);
        on(page, '[data-main]', function () {
          if (kind === 'ok') return root.MemberDrawDetail.open(record, hide);
          goActivity();
        });
      }, hide, { homeText: true });
    if (record && state.onClaimed) state.onClaimed(record);
    if(record)root.ActivityFinish.finish('draw',0.5,()=>root.MemberDrawDetail.open(record,hide));
    log('✓ result:', kind);
  }

  root.MemberDrawFlow = {
    ensureAuth: ensureAuth,
    claim: claim,
    outcome: function () { return demo.draw; },
    scenario: function () { return Object.assign({}, demo); },
    setScenario: setScenario,
    today: function () { return demo.today; },   // 今日已抽过：'claimed' 已领取 / 'unclaimed' 抽中未领取
    makeRecord: makeRecord,
    page: showPage,     // 供中奖详情页（member-draw-detail.js）复用同一个弹层
    activity: goActivity,
    close: hide
  };
})(window);
