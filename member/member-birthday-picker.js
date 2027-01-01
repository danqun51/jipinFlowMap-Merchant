/* 生日选择：阳历 / 农历切换，年 / 月 / 日滚轮（基于 MemberWheel）
   MemberBirthdayPicker.open({ value, onOk }) — 值形如 { cal: 'solar' | 'lunar', y, m, d }
   农历按「正月…腊月 / 初一…三十」展示，原型不处理闰月与大小月 */
(function (root) {
  'use strict';

  const LUNAR_M = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
  const LUNAR_D_TEN = ['初', '十', '廿', '三'];
  const LUNAR_D_ONE = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  const YEAR_FROM = 1950;
  const YEAR_TO = new Date().getFullYear();

  function lunarDay(d) {
    if (d === 10) return '初十';
    if (d === 20) return '二十';
    if (d === 30) return '三十';
    return LUNAR_D_TEN[Math.floor(d / 10)] + LUNAR_D_ONE[(d - 1) % 10];
  }

  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function range(from, to) { const out = []; for (let i = from; i <= to; i++) out.push(i); return out; }

  /** 展示文案：阳历 1995-01-01；农历 农历 1995年正月初一 */
  function label(v) {
    if (!v) return '';
    return v.cal === 'lunar' ? '农历 ' + v.y + '年' + LUNAR_M[v.m - 1] + lunarDay(v.d) : v.y + '-' + pad(v.m) + '-' + pad(v.d);
  }

  /** 'yyyy-MM-dd' → 阳历值 */
  function parse(text) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text || '');
    return m ? { cal: 'solar', y: +m[1], m: +m[2], d: +m[3] } : null;
  }

  function items(k, v) {
    const lunar = v.cal === 'lunar';
    if (k === 'y') return range(YEAR_FROM, YEAR_TO).map(function (y) { return [y, y + '年']; });
    if (k === 'm') return range(1, 12).map(function (m) { return [m, lunar ? LUNAR_M[m - 1] : m + '月']; });
    const days = lunar ? 30 : new Date(v.y, v.m, 0).getDate();
    return range(1, days).map(function (d) { return [d, lunar ? lunarDay(d) : d + '日']; });
  }

  function open(opts) {
    root.MemberWheel.open({
      value: opts.value || { cal: 'solar', y: 1995, m: 1, d: 1 },
      keys: ['y', 'm', 'd'],
      items: items,
      label: label,
      seg: { key: 'cal', options: [['solar', '阳历'], ['lunar', '农历']] },
      onOk: function (v) { console.log('[DRAW_FLOW] ✓ birthday:', label(v)); opts.onOk(v); }
    });
  }

  root.MemberBirthdayPicker = { open: open, label: label, parse: parse };
})(window);
