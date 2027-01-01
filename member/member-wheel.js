/* 通用滚轮选择弹层：多列上下滑动（手机习惯），列之间级联；生日、所在地区共用
   MemberWheel.open({
     value: { ... },                        // 当前值，按列 key 取值
     keys: ['y', 'm', 'd'],                 // 列 key，从左到右；左边变化时右边各列重算
     items: function (key, value) {},       // 返回该列选项 [[值, 文案], ...]
     label: function (value) {},            // 顶部预览文案
     seg: { key, options: [[值, 文案]] },   // 可选：顶部分段切换（如 阳历 / 农历）
     resetBelow: true,                      // 可选：左列变化时右侧各列回到第一项（省市区）；不设则尽量保持位置（生日）
     onOk: function (value) {}
   }) */
(function (root) {
  'use strict';

  const ITEM = 40;

  function open(opts) {
    const v = Object.assign({}, opts.value);
    const index = {};
    const box = document.createElement('div');
    box.className = 'bp-mask';
    box.innerHTML = '<div class="bp-sheet"><header><button type="button" data-cancel>取消</button>' +
      (opts.seg ? '<div class="bp-seg">' + opts.seg.options.map(function (o) { return '<button type="button" data-seg="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>' : '<b class="bp-title">' + (opts.title || '') + '</b>') +
      '<button type="button" class="bp-ok" data-ok>确定</button></header>' +
      '<div class="bp-preview"></div>' +
      '<div class="bp-wheels"><div class="bp-band"></div>' + opts.keys.map(function (k) { return '<div class="bp-col" data-k="' + k + '"></div>'; }).join('') + '</div></div>';
    document.body.appendChild(box);
    const preview = box.querySelector('.bp-preview');
    const col = function (k) { return box.querySelector('.bp-col[data-k="' + k + '"]'); };

    /* 当前值不在新选项里（如 31 日切到 2 月、换了省份）时，沿用原位置并夹在范围内 */
    function paint(k) {
      const list = opts.items(k, v);
      let i = list.findIndex(function (it) { return it[0] === v[k]; });
      if (i < 0) i = Math.min(index[k] || 0, list.length - 1);
      index[k] = i;
      v[k] = list[i][0];
      col(k).innerHTML = '<i></i><i></i>' + list.map(function (it) { return '<span>' + it[1] + '</span>'; }).join('') + '<i></i><i></i>';
      col(k).scrollTop = i * ITEM;
    }

    function paintFrom(start) {
      opts.keys.slice(start).forEach(paint);
      preview.textContent = opts.label(v);
    }

    function paintSeg() {
      if (!opts.seg) return;
      box.querySelectorAll('[data-seg]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-seg') === String(v[opts.seg.key])); });
    }

    opts.keys.forEach(function (k, n) {
      let timer = null;
      col(k).addEventListener('scroll', function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          const list = opts.items(k, v);
          const i = Math.max(0, Math.min(list.length - 1, Math.round(col(k).scrollTop / ITEM)));
          if (v[k] === list[i][0]) return;
          index[k] = i;
          v[k] = list[i][0];
          if (opts.resetBelow) opts.keys.slice(n + 1).forEach(function (key) { index[key] = 0; v[key] = null; });
          paintFrom(n + 1);
        }, 90);
      });
    });

    box.addEventListener('click', function (event) {
      const seg = event.target.closest('[data-seg]');
      if (seg) { v[opts.seg.key] = seg.getAttribute('data-seg'); paintSeg(); paintFrom(0); return; }
      if (event.target.closest('[data-ok]')) { opts.onOk(Object.assign({}, v)); box.remove(); return; }
      if (event.target === box || event.target.closest('[data-cancel]')) box.remove();
    });
    paintSeg();
    paintFrom(0);
  }

  root.MemberWheel = { open: open };
})(window);
