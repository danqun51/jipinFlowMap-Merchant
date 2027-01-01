/* 我的资料（个人中心抽屉头部「我的资料」打开，12-06 客户：那里不显示会员等级）
   12-07 客户：先看自己的资料，右上角「修改」再进编辑，更直观；昵称和姓名分开 ——
   · 查看：头像、昵称（微信网名）、姓名（真实姓名或备注）、性别、生日、手机号、会员自、绑定门店，没填的显示「未填写」
   · 修改：昵称（可一键同步微信网名）、姓名、性别、生日（滚轮选，阳历 / 阴历，member-birth.js）、手机号（短信验证，见下）；点「保存」才生效，「取消」回到查看
   · 手机号是登录账号，单独一步「更换手机号」，必须短信验证新号码：
     客户说以前随便改号经常出怪 bug（号码重叠、提示已被占用、弹窗关不掉、退也退不出），所以这里定死几条规矩：
     1. 验证成功前原号码一直有效，任何一步都能「取消，保留原号码」或左上角返回，不改任何东西
     2. 先查新号码：格式不对、和现在相同、已被别的会员绑定，都在输入框下面直接说清楚，不发短信、不弹窗
     3. 验证码只对「发送时的那个号码」有效；发送后改了号码，验证码作废、要重新获取
     4. 验证码输错 5 次作废，要重新获取；60 秒后才能重发
     5. 全部通过才一次性换号；正式版由后端在同一个事务里「查占用 + 换绑」，前端只负责把每种情况说清楚
   演示：验证码 123456；138 0013 8000 演示「已被其他会员绑定」 */
(function (root) {
  'use strict';

  const TAG = '[PROFILE]';
  const KEY = 'nicai_profile_v1';
  const DEMO_CODE = '123456';
  const TAKEN = ['13900001001'];
  const WX = { name: '王妮 Nini' };
  const MAX_TRY = 5;
  let box = null;
  let view = 'main';
  let draft = null;
  const sms = { to: '', left: 0, timer: null, tries: 0 };

  function log(step, data) { console.log(TAG + ' ' + step, data === undefined ? '' : data); }
  function me() { return (root.MemberMine && root.MemberMine.ME) || null; }
  function toast(t) { if (root.MemberUI) root.MemberUI.toast(t); }
  function esc(t) { return root.MemberUI ? root.MemberUI.esc(t) : String(t); }
  function mask(p) { return p.slice(0, 3) + '****' + p.slice(7); }
  function $(id) { return document.getElementById(id); }

  /** 读本机保存的资料，盖到会员资料上（正式版来自会员接口） */
  function load() {
    const m = me();
    if (!m) return;
    try { const p = JSON.parse(localStorage.getItem(KEY) || 'null'); if (p) Object.assign(m, p); } catch (err) { /* 坏数据当没有 */ }
  }
  function save(fields) {
    const m = me();
    Object.assign(m, fields);
    try { localStorage.setItem(KEY, JSON.stringify({ name: m.name, realName: m.realName || '', gender: m.gender || '', birth: m.birth || '', birthCal: m.birthCal || 'solar', birthLeap: !!m.birthLeap, phone: m.phone })); } catch (err) { /* 无痕模式 */ }
    if (root.MemberDrawer && root.MemberDrawer.refresh) root.MemberDrawer.refresh();
  }

  /* ---------- 资料 ---------- */
  function birthText() {
    if (!draft.birth) return '请选择生日';
    return root.MemberBirth ? root.MemberBirth.fmt(draft.birth, draft.birthCal, draft.birthLeap) : draft.birth;
  }
  /** 查看：只读，右上角「修改」 */
  function viewHtml() {
    const m = me();
    const store = root.MemberMine && root.MemberMine.store ? root.MemberMine.store() : null;
    const row = function (k, v, sub) {
      return '<div class="pf-field pf-ro"><span>' + k + '</span><b class="' + (v ? '' : 'none') + '">' + (v ? esc(v) : '未填写') + (sub ? '<small>' + sub + '</small>' : '') + '</b></div>';
    };
    const bt = m.birth && root.MemberBirth ? root.MemberBirth.fmt(m.birth, m.birthCal, m.birthLeap) : (m.birth || '');
    return '<header class="pf-bar"><button type="button" class="pf-back" data-pf="close" aria-label="返回个人中心"></button><b>我的资料</b>' +
        '<button type="button" class="pf-edit" data-pf="edit">修改</button></header>' +
      '<div class="pf-body">' +
        '<div class="pf-ava"><span>' + esc((m.name || '会')[0]) + '</span><p class="pf-nick">' + esc(m.name) + '</p><p class="pf-nick-k">微信昵称</p></div>' +
        '<div class="pf-group">' + row('昵称', m.name, '微信网名') + row('姓名', m.realName) + row('性别', m.gender) + row('生日', bt) + '</div>' +
        '<div class="pf-group">' + row('手机号', m.phone, '登录账号') + row('会员自', m.since) + row('门店', store ? store.name : '') + '</div>' +
      '</div>';
  }

  /** 修改：点「保存」才生效，「取消」回到查看 */
  function mainHtml() {
    const g = draft.gender;
    return '<header class="pf-bar"><button type="button" class="pf-txt" data-pf="cancelEdit">取消</button><b>修改资料</b><i></i></header>' +
      '<div class="pf-body">' +
        '<div class="pf-ava"><span>' + esc((draft.name || '会')[0]) + '</span><button type="button" data-pf="ava">更换头像</button></div>' +
        '<div class="pf-group">' +
          '<label class="pf-field"><span>昵称</span><input id="pfName" maxlength="16" value="' + esc(draft.name) + '" placeholder="微信网名">' +
            '<button type="button" class="pf-mini" data-pf="wxName">同步微信</button></label>' +
          '<label class="pf-field"><span>姓名</span><input id="pfReal" maxlength="12" value="' + esc(draft.realName) + '" placeholder="真实姓名或备注，门店核对用"></label>' +
          '<div class="pf-field"><span>性别</span><div class="pf-seg">' + ['女', '男', '保密'].map(function (t) {
            return '<button type="button" data-pf-g="' + t + '" class="' + (g === t ? 'on' : '') + '">' + t + '</button>';
          }).join('') + '</div></div>' +
          '<div class="pf-field"><span>生日</span><button type="button" class="pf-pick' + (draft.birth ? '' : ' empty') + '" data-pf="birth" id="pfBirth">' + esc(birthText()) + '</button></div>' +
        '</div>' +
        '<div class="pf-group">' +
          '<div class="pf-field pf-phone"><span>手机号</span><b>' + esc(me().phone) + '</b><button type="button" class="pf-mini" data-pf="phone">更换</button></div>' +
        '</div>' +
        '<p class="pf-tip">昵称默认是你的微信网名；姓名填真实姓名或备注，方便门店核对。手机号是登录账号，更换要短信验证新号码，验证成功前原号码一直有效。</p>' +
        '<p class="pf-err" id="pfMainErr"></p>' +
      '</div>' +
      '<div class="pf-foot"><button type="button" class="pf-btn" data-pf="save">保存</button></div>';
  }

  /* ---------- 更换手机号 ---------- */
  function phoneHtml() {
    return '<header class="pf-bar"><button type="button" class="pf-back" data-pf="back" aria-label="返回"></button><b>更换手机号</b><i></i></header>' +
      '<div class="pf-body">' +
        '<ol class="pf-steps"><li class="on"><i>1</i>输入新号码</li><li id="pfSt2"><i>2</i>短信验证</li><li><i>3</i>完成</li></ol>' +
        '<p class="pf-safe"><b>放心改</b>验证成功前，原号码 ' + esc(me().phone) + ' 一直有效，随时可以取消，不影响登录。</p>' +
        '<div class="pf-group">' +
          '<label class="pf-field"><span>新号码</span><input id="pfNew" inputmode="numeric" maxlength="11" placeholder="输入新的手机号" autocomplete="off"></label>' +
          '<div class="pf-field"><span>验证码</span><input id="pfCode" inputmode="numeric" maxlength="6" placeholder="6 位短信验证码" autocomplete="one-time-code">' +
            '<button type="button" class="pf-mini" data-pf="send" id="pfSend">获取验证码</button></div>' +
        '</div>' +
        '<p class="pf-err" id="pfErr"></p>' +
        '<p class="pf-demo">演示：验证码填 ' + DEMO_CODE + '；输入 138 0013 8000 可以看「号码已被其他会员绑定」的提示</p>' +
      '</div>' +
      '<div class="pf-foot"><button type="button" class="pf-btn" data-pf="confirm" id="pfOk" disabled>确认更换</button>' +
        '<button type="button" class="pf-cancel" data-pf="back">取消，保留原号码</button></div>';
  }

  function doneHtml(p) {
    return '<header class="pf-bar"><i></i><b>更换手机号</b><i></i></header>' +
      '<div class="pf-body pf-done"><span class="pf-ok"></span><h4>手机号已更换</h4><p>新号码 <b>' + esc(mask(p)) + '</b></p><p>下次请用新号码登录，原号码已解除绑定。</p></div>' +
      '<div class="pf-foot"><button type="button" class="pf-btn" data-pf="toView">完成</button></div>';
  }

  function render(html) {
    box.querySelector('.pf-panel').innerHTML = html;
    box.querySelector('.pf-body').scrollTop = 0;
  }

  /** 新号码检查：返回错误文案，没问题返回空 */
  function checkPhone(p) {
    if (!p) return '请输入新的手机号';
    if (!/^1[3-9]\d{9}$/.test(p)) return '手机号格式不对，请输入 11 位手机号';
    if (mask(p) === me().phone) return '这就是你现在绑定的号码，不用更换';
    if (TAKEN.indexOf(p) >= 0) return '这个号码已绑定其他会员账号，不能重复绑定。请换一个号码；如果是你本人的旧账号，请联系门店核实合并';
    return '';
  }

  function err(text) {
    const e = $('pfErr');
    if (e) { e.textContent = text || ''; e.classList.toggle('on', !!text); }
  }

  function stopTimer() { if (sms.timer) { clearInterval(sms.timer); sms.timer = null; } sms.left = 0; }
  function resetSms() { stopTimer(); sms.to = ''; sms.tries = 0; }

  function sync() {
    const p = ($('pfNew') || {}).value || '';
    const c = ($('pfCode') || {}).value || '';
    const send = $('pfSend');
    if (send) {
      send.disabled = sms.left > 0;
      send.textContent = sms.left > 0 ? sms.left + ' 秒后重发' : sms.to ? '重新获取' : '获取验证码';
    }
    const st2 = $('pfSt2');
    if (st2) st2.classList.toggle('on', !!sms.to);
    const ok = $('pfOk');
    if (ok) ok.disabled = !(sms.to && sms.to === p && /^\d{6}$/.test(c));
  }

  function send() {
    const p = $('pfNew').value.trim();
    const bad = checkPhone(p);
    if (bad) { err(bad); $('pfNew').focus(); return; }
    err('');
    sms.to = p;
    sms.tries = 0;
    $('pfCode').value = '';
    stopTimer();
    sms.left = 60;
    sms.timer = setInterval(function () {
      sms.left -= 1;
      if (sms.left <= 0) stopTimer();
      sync();
    }, 1000);
    sync();
    $('pfCode').focus();
    toast('验证码已发送至 ' + mask(p));
    log('▶ sms', mask(p));
  }

  function confirmPhone() {
    const p = $('pfNew').value.trim();
    const c = $('pfCode').value.trim();
    if (sms.to !== p) { err('号码改过了，请重新获取验证码'); return; }
    if (c !== DEMO_CODE) {
      sms.tries += 1;
      if (sms.tries >= MAX_TRY) { resetSms(); $('pfCode').value = ''; sync(); err('验证码错误次数过多，已作废，请重新获取'); return; }
      err('验证码不对，还可以再试 ' + (MAX_TRY - sms.tries) + ' 次');
      return;
    }
    resetSms();
    save({ phone: mask(p) });
    view = 'done';
    render(doneHtml(p));
    log('▶ phone changed', mask(p));
  }

  function onInput(e) {
    if (e.target.id === 'pfNew') {
      e.target.value = e.target.value.replace(/\D/g, '');
      /* 发过验证码后改了号码：旧验证码作废，倒计时也清掉，新号码可以马上获取（频率限制由后端按号码控制） */
      if (sms.to && e.target.value !== sms.to) { resetSms(); $('pfCode').value = ''; err('号码改了，请重新获取验证码'); }
      else if ($('pfErr') && !sms.to) err('');
      sync();
    } else if (e.target.id === 'pfCode') {
      e.target.value = e.target.value.replace(/\D/g, '');
      sync();
    } else if (e.target.id === 'pfName') {
      draft.name = e.target.value;
    } else if (e.target.id === 'pfReal') {
      draft.realName = e.target.value;
    }
  }

  function onClick(e) {
    if (e.target === box) return close();
    const g = e.target.closest('[data-pf-g]');
    if (g) {
      draft.gender = g.getAttribute('data-pf-g');
      box.querySelectorAll('[data-pf-g]').forEach(function (b) { b.classList.toggle('on', b === g); });
      return;
    }
    const b = e.target.closest('[data-pf]');
    if (!b) return;
    const act = b.getAttribute('data-pf');
    if (act === 'close') return close();
    if (act === 'edit') { draft = fresh(); view = 'main'; render(mainHtml()); return; }
    if (act === 'cancelEdit' || act === 'toView') { resetSms(); view = 'view'; render(viewHtml()); return; }
    if (act === 'birth') {
      /* 生日：和今日特价页同款滚轮（阳历 / 阴历），选好回填 */
      if (!root.MemberBirth) return;
      return root.MemberBirth.open({ birth: draft.birth, cal: draft.birthCal, leap: draft.birthLeap, onOk: function (v) {
        draft.birth = v.birth; draft.birthCal = v.cal; draft.birthLeap = v.leap;
        const el = $('pfBirth'); if (el) { el.textContent = birthText(); el.classList.remove('empty'); }
      } });
    }
    if (act === 'ava') return toast('演示：正式版点这里用微信头像或从相册选');
    if (act === 'wxName') { draft.name = WX.name; $('pfName').value = WX.name; box.querySelector('.pf-ava span').textContent = WX.name[0]; return; }
    if (act === 'phone') { view = 'phone'; resetSms(); render(phoneHtml()); sync(); return; }
    if (act === 'back') { resetSms(); view = 'main'; render(mainHtml()); return; }
    if (act === 'send') return send();
    if (act === 'confirm') return confirmPhone();
    if (act === 'save') {
      const name = (draft.name || '').trim();
      const me0 = $('pfMainErr');
      if (name.length < 1) { me0.textContent = '昵称不能为空，可以点「同步微信」'; me0.classList.add('on'); $('pfName').focus(); return; }
      save({ name: name, realName: (draft.realName || '').trim(), gender: draft.gender || '', birth: draft.birth || '', birthCal: draft.birthCal || 'solar', birthLeap: !!draft.birthLeap });
      toast('资料已保存');
      view = 'view';
      return render(viewHtml());
    }
  }

  function fresh() {
    const m = me();
    return { name: m.name, realName: m.realName || '', gender: m.gender || '', birth: m.birth || '', birthCal: m.birthCal || 'solar', birthLeap: !!m.birthLeap };
  }

  function open() {
    if (box || !me()) return;
    draft = fresh();
    view = 'view';
    box = document.createElement('div');
    box.className = 'pf';
    box.innerHTML = '<div class="pf-panel" role="dialog" aria-modal="true" aria-label="我的资料"></div>';
    document.body.appendChild(box);
    render(viewHtml());
    box.addEventListener('click', onClick);
    box.addEventListener('input', onInput);
    box.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') close();
    });
    void box.offsetWidth;
    box.classList.add('on');
    box.querySelector('.pf-back').focus({ preventScroll: true });
    log('▶ open');
  }

  /** 任何时候关掉都不改动（除了已经保存 / 已经验证成功的） */
  function close() {
    if (!box) return;
    resetSms();
    const b = box;
    box = null;
    b.classList.remove('on');
    setTimeout(function () { b.remove(); }, 260);
  }

  root.MemberProfile = { open: open, close: close };
  function boot() { load(); if (root.MemberDrawer && root.MemberDrawer.refresh) root.MemberDrawer.refresh(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
  else setTimeout(boot, 0);
})(window);
