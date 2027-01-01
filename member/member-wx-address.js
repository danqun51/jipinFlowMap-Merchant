/* 详细住址：仿微信 chooseAddress「收货地址」+ 手工输入「智能识别地址」
   MemberWxAddress.choose({ onPick })    — 收货地址列表，选一条回填；可「新增收货地址」
   MemberWxAddress.recognize({ onFill }) — 整段粘贴「姓名 电话 地址」，自动拆分后回填
   地址值形如 { name, phone, region: [省, 市, 区], detail } */
(function (root) {
  'use strict';

  const TAG = '[WX_ADDRESS]';
  const MUNICIPALITY = ['北京市', '上海市', '天津市', '重庆市'];
  const list = [
    { name: '王妮', phone: '177****1159', region: ['广东省', '广州市', '白云区'], detail: '谢家庄和郎七巷 12 号', def: true },
    { name: '王妮', phone: '177****1159', region: ['广东省', '广州市', '天河区'], detail: '体育西路 103 号维多利广场 A 座 2801' },
    { name: '陈宇', phone: '133****2862', region: ['广东省', '广州市', '海珠区'], detail: '新港中路 397 号 TIT 创意园 B 栋 501' }
  ];

  function esc(text) { const d = document.createElement('div'); d.textContent = text == null ? '' : text; return d.innerHTML; }
  function full(a) { return a ? a.region.join('') + a.detail : ''; }

  /** 整段文字 → 地址；识别不出省市区或详细地址时返回 null */
  function parse(text) {
    const t = String(text || '').replace(/[\r\n,，;；]+/g, ' ').trim();
    const phone = (t.match(/1\d{10}|1\d{2}\*{4}\d{4}/) || [''])[0];
    const rest = t.replace(phone, ' ');
    const start = rest.search(/[一-龥]{2,7}(?:省|自治区)|北京市|上海市|天津市|重庆市/);
    if (start < 0) return null;
    const m = rest.slice(start).replace(/\s+/g, '').match(/^([一-龥]+?(?:省|自治区))?([一-龥]+?(?:市|自治州|地区|盟))([一-龥]+?(?:区|县|市|旗))(.+)$/);
    if (!m) return null;
    const city = m[2];
    const province = m[1] || (MUNICIPALITY.indexOf(city) >= 0 ? city : '');
    if (!province) return null;
    const name = (rest.slice(0, start).replace(/收货人|姓名|电话|手机号?|地址|[:：]/g, '').match(/[一-龥·]{2,8}/) || [''])[0];
    return { name: name, phone: phone.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2'), region: [province, city, m[3]], detail: m[4] };
  }

  /* 整页浮层（盖在资料页上，返回即关闭） */
  function sheet(title, body, action) {
    const page = document.createElement('div');
    page.className = 'wa-page';
    page.innerHTML = '<header class="df-head"><button type="button" class="df-back" aria-label="返回">‹</button><h2>' + title + '</h2>' + (action ? '<button type="button" class="wa-act" data-act>' + action + '</button>' : '') + '</header><div class="wa-body">' + body + '</div>';
    page.querySelector('.df-back').addEventListener('click', function () { page.remove(); });
    document.body.appendChild(page);
    return page;
  }

  function choose(opts) {
    console.log(TAG + ' ▶ choose - count:', list.length);
    const page = sheet('收货地址',
      '<div class="wa-list">' + list.map(function (a, i) {
        return '<button type="button" data-i="' + i + '"><b>' + esc(a.name) + '<small>' + esc(a.phone) + '</small>' + (a.def ? '<em>默认</em>' : '') + '</b><span>' + esc(a.region.join('') + ' ' + a.detail) + '</span></button>';
      }).join('') + '</div><div class="wa-foot"><button type="button" class="wa-green" data-add>新增收货地址</button></div>');
    page.querySelectorAll('[data-i]').forEach(function (el) {
      el.addEventListener('click', function () {
        const a = list[+el.getAttribute('data-i')];
        console.log(TAG + ' ✓ pick:', full(a));
        page.remove();
        opts.onPick(Object.assign({}, a));
      });
    });
    page.querySelector('[data-add]').addEventListener('click', function () {
      addForm(function (a) { page.remove(); choose(opts); });
    });
  }

  function addForm(done) {
    let region = null;
    let def = false;
    const page = sheet('新增收货地址',
      '<div class="wa-form">' +
        '<label><span>收货人</span><input data-k="name" placeholder="请填写收货人姓名"></label>' +
        '<label><span>手机号码</span><input data-k="phone" type="tel" maxlength="11" placeholder="请填写收货人手机号"></label>' +
        '<label><span>所在地区</span><button type="button" class="wa-region empty" data-region>省 / 市 / 区</button></label>' +
        '<label><span>详细地址</span><input data-k="detail" placeholder="街道、门牌号、楼层等"></label>' +
      '</div><div class="wa-form"><label><span>设为默认地址</span><button type="button" class="wa-switch" data-def><i></i></button></label></div>' +
      '<p class="wa-err" hidden></p>', '保存');
    const val = function (k) { return page.querySelector('[data-k="' + k + '"]').value.trim(); };
    const regionBtn = page.querySelector('[data-region]');
    regionBtn.addEventListener('click', function () {
      root.MemberRegionPicker.open({ value: region, onOk: function (r) { region = r; regionBtn.textContent = r.join(' '); regionBtn.classList.remove('empty'); } });
    });
    page.querySelector('[data-def]').addEventListener('click', function (event) { def = !def; event.currentTarget.classList.toggle('on', def); });
    page.querySelector('[data-act]').addEventListener('click', function () {
      const err = page.querySelector('.wa-err');
      const fail = !val('name') ? '请填写收货人' : !/^1\d{10}$/.test(val('phone')) ? '请填写正确的手机号码' : !region ? '请选择所在地区' : !val('detail') ? '请填写详细地址' : '';
      if (fail) { err.textContent = fail; err.hidden = false; return; }
      const a = { name: val('name'), phone: val('phone').replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2'), region: region, detail: val('detail'), def: def };
      if (def) list.forEach(function (x) { x.def = false; });
      list[def ? 'unshift' : 'push'](a);
      console.log(TAG + ' ✓ add:', full(a));
      page.remove();
      done(a);
    });
  }

  function recognize(opts) {
    console.log(TAG + ' ▶ recognize');
    const box = document.createElement('div');
    box.className = 'wa-mask';
    box.innerHTML = '<div class="wa-dialog"><h3>智能识别地址</h3><p>把整段收货信息粘贴进来，自动拆成姓名、电话和地址</p>' +
      '<textarea rows="4" placeholder="例如：张三 13900001001 广东省深圳市南山区科技园南路 1 号 A 座 1201"></textarea>' +
      '<p class="wa-err" hidden>没识别出有效地址，换个格式再试试</p>' +
      '<div class="wa-btns"><button type="button" data-cancel>取消</button><button type="button" data-ok>识别并填入</button></div></div>';
    document.body.appendChild(box);
    const input = box.querySelector('textarea');
    const err = box.querySelector('.wa-err');
    input.addEventListener('input', function () { err.hidden = true; });
    box.querySelector('[data-cancel]').addEventListener('click', function () { box.remove(); });
    box.querySelector('[data-ok]').addEventListener('click', function () {
      const a = parse(input.value);
      console.log(TAG + ' ⚙ parse:', a);
      if (!a) { err.hidden = false; return; }
      box.remove();
      opts.onFill(a);
    });
    input.focus();
  }

  root.MemberWxAddress = { choose: choose, recognize: recognize, parse: parse, full: full, sample: function () { return Object.assign({}, list[0]); } };
})(window);
