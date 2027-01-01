(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BeautyPay = api;
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';

  /* 最惠变美项目 · 会员端付款计算
     字段对齐商户端「活动设置 → 项目活动 → 付款设置」（free-gift-project-activity.html 的 normalizeProjectPayment）：
       payModes            付款方式：online 线上 / offline 线下（到店），可多选
       payPlans            付款计划：once 一次性付款 / installment 分期付款，可多选
       installmentCount    分期期数 1～50
       serviceValidity     项目有效天数 days 或固定截止日 deadline。旧预览仍可使用间隔字段。
       zeroDownPayment     零首付：从第 2 期开始付，期数不减
       zeroDownPaymentDepositEnabled / zeroDownPaymentDepositAmount
                           固定定金。零首付时单列，普通分期需显式开启 depositInFirst，定金包含在首期内。
     各期金额：应分摊金额（活动价，零首付收定金时为活动价减定金）按分均摊，除不尽的几分钱逐分加到前几期。 */

  const MAX_INSTALLMENTS = 50;
  const MODES = ['online', 'offline'];
  const PLANS = ['once', 'installment'];
  const cents = value => Math.round(Number(value) * 100);
  const pad = n => (n < 10 ? '0' : '') + n;
  const isMoney = raw => /^(?:\d+|\d*\.\d{1,2})$/.test(String(raw == null ? '' : raw).trim()) && Number.isFinite(Number(raw));

  function pick(all, selected, legacy) {
    const values = Array.isArray(selected) ? selected : [legacy || all[0]];
    return all.filter(option => values.includes(option));
  }

  /* 商户端付款设置 → 会员端用的精简结构 */
  function normalize(source, salePrice) {
    const src = source || {};
    let modes = pick(MODES, src.payModes, src.payMode);
    let plans = pick(PLANS, src.payPlans, src.payPlan);
    if (!modes.length) modes = ['online'];
    if (!plans.length) plans = ['once'];
    let count = Number(src.installmentCount);
    count = Number.isSafeInteger(count) ? Math.max(1, Math.min(MAX_INSTALLMENTS, count)) : 3;
    const unit = src.installmentIntervalUnit === 'day' ? 'day' : 'month';
    let every = Number(src.installmentIntervalValue);
    if (!Number.isFinite(every) || every <= 0) every = 1;
    every = unit === 'month' ? Math.max(1, Math.min(36, Math.round(every))) : Math.max(1, Math.round(every));
    const installment = plans.includes('installment');
    const zeroDown = installment && src.zeroDownPayment === true;
    let deposit = 0;
    const technical = !installment && src.technicalDeposit === true;
    if ((technical || installment && (zeroDown || src.depositInFirst === true)) && src.zeroDownPaymentDepositEnabled === true && isMoney(src.zeroDownPaymentDepositAmount)) {
      const d = cents(src.zeroDownPaymentDepositAmount);
      if (d > 0 && (salePrice == null || d <= (technical || zeroDown ? cents(salePrice) : Math.ceil(cents(salePrice) / count)))) deposit = d / 100;
    }
    const pay = { modes, plans, count, every, unit, zeroDown, deposit };
    if (technical) pay.technicalDeposit = true;
    if (installment && src.serviceValidity) pay.serviceValidity = src.serviceValidity;
    return pay;
  }

  function split(total, count) {
    const n = Math.max(1, Number(count) || 1), c = Math.max(0, cents(total)), base = Math.floor(c / n), rem = c % n;
    return Array.from({ length: n }, (_, i) => (base + (i < rem ? 1 : 0)) / 100);
  }

  function parseDate(value) {
    const m = String(value || '').match(/(\d{4})\D(\d{1,2})\D(\d{1,2})/);
    return m ? { y: +m[1], m: +m[2], d: +m[3] } : null;
  }
  const fmt = date => date.getUTCFullYear() + '.' + pad(date.getUTCMonth() + 1) + '.' + pad(date.getUTCDate());

  /* 兼容旧预览的独立间隔 */
  function shift(start, unit, every, cycles) {
    const s = parseDate(start);
    if (!s) return '';
    if (unit === 'month') {
      const target = s.m - 1 + every * cycles, year = s.y + Math.floor(target / 12), month = ((target % 12) + 12) % 12;
      const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
      return fmt(new Date(Date.UTC(year, month, Math.min(s.d, last))));
    }
    return fmt(new Date(Date.UTC(s.y, s.m - 1, s.d) + every * cycles * 864e5));
  }

  // 商户排期和会员账单共用。以自然日等分服务期，从起点逐次计算，避免逐期取整累积误差。
  function serviceDates(start, validity, count, zeroDown) {
    function day(value) {
      const iso = String(value || '').replace(/\./g, '-');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return NaN;
      const ms = Date.parse(iso + 'T00:00:00Z');
      return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === iso ? ms / 864e5 : NaN;
    }
    const first = day(start);
    const fixed = validity?.deadline != null;
    const span = fixed ? day(validity.deadline) - first : Number(validity?.days);
    // 付款与服务共用到期日。首期当天支付，剩余各期均分至最后到店日。
    const gaps = zeroDown ? count : count - 1;
    if (!Number.isInteger(first) || !Number.isInteger(count) || count < 1 || count > MAX_INSTALLMENTS ||
        !Number.isSafeInteger(span) || first + span > day('9999-12-31') ||
        span < gaps || (!fixed && span < 1)) return [];
    return Array.from({ length: count }, (_, i) => {
      const offset = gaps ? Math.floor(span * (i + (zeroDown ? 1 : 0)) / gaps) : 0;
      return fmt(new Date((first + offset) * 864e5));
    });
  }

  /* 仅零首付单列定金。普通分期按全价均摊，首期已含定金，不能再加一条待付账单。 */
  function bill(salePrice, pay, planKey, start) {
    const sale = Math.max(0, cents(salePrice)) / 100;
    if (pay.technicalDeposit && pay.deposit > 0 && pay.deposit <= sale) {
      const rest = (cents(sale) - cents(pay.deposit)) / 100;
      return { plan: 'once', technicalDeposit: true, zeroDown: false, count: 1, sale, rest, today: pay.deposit,
        deposit: { kind: 'deposit', period: 0, date: start, amount: pay.deposit },
        periods: rest ? [{ kind: 'balance', period: 1, date: '到店', amount: rest }] : [] };
    }
    if (planKey !== 'installment' || !pay.plans.includes('installment')) {
      return { plan: 'once', zeroDown: false, deposit: null, periods: [{ kind: 'once', period: 1, date: start, amount: sale }], today: sale, rest: 0, count: 1, sale };
    }
    const off = pay.zeroDown ? 1 : 0, dep = pay.deposit || 0;
    const rest = (cents(sale) - (pay.zeroDown ? cents(dep) : 0)) / 100;
    const dates = pay.serviceValidity && serviceDates(start, pay.serviceValidity, pay.count, pay.zeroDown);
    const periods = split(rest, pay.count).map((amount, i) => ({ kind: 'period', period: i + 1 + off,
      date: dates ? dates[i] || '' : shift(start, pay.unit, pay.every, i + off), amount }));
    return {
      plan: 'installment', zeroDown: pay.zeroDown, count: pay.count, rest, sale,
      deposit: dep ? { kind: 'deposit', period: 0, date: start, amount: dep } : null,
      periods,
      today: pay.zeroDown ? dep : periods[0].amount
    };
  }
  const lines = b => ((b.technicalDeposit || b.zeroDown) && b.deposit ? [b.deposit] : []).concat(b.periods);

  /* ---------- 文案 ---------- */
  const yuan = value => { const c = cents(value); return '¥' + (c % 100 ? (c / 100).toFixed(2) : String(c / 100)); };
  const everyText = pay => pay.serviceValidity ? '按服务有效期分期' :
    (pay.unit === 'day' ? '每 ' + pay.every + ' 天' : pay.every === 1 ? '每月' : '每 ' + pay.every + ' 个月') + '付一期';
  function perText(amounts) {
    if (!amounts.length) return '';
    const a = amounts[0], b = amounts[amounts.length - 1];
    if (cents(a) === cents(b)) return '每期 ' + yuan(a);
    const k = amounts.filter(x => cents(x) === cents(a)).length;
    return '前 ' + k + ' 期各 ' + yuan(a) + '，其余各 ' + yuan(b);
  }
  const rangeText = periods => periods.length > 1 ? '第 ' + periods[0].period + '～' + periods[periods.length - 1].period + ' 期' : '第 ' + periods[0].period + ' 期';

  /* 底栏 / 今日应付的标题 */
  function dueLabel(b, mode) {
    const store = mode === 'offline';
    if (b.technicalDeposit) return '今日定金';
    if (b.plan === 'once') return store ? '到店应付' : '应付';
    if (b.zeroDown && b.deposit) return store ? '到店付定金' : '今日定金';
    if (b.zeroDown) return '今日应付';
    return store ? '到店付首期' : '今日首期';
  }
  /* 一行讲清后续怎么付 */
  function restText(b, pay) {
    if (b.technicalDeposit) return b.rest ? '到店一次付清余款 ' + yuan(b.rest) : '定金已抵全款';
    if (b.plan === 'once') return '一次付清，没有后续账单';
    const amounts = b.periods.map(x => x.amount);
    if (b.deposit && !b.zeroDown) return '首期已含定金 ' + yuan(b.deposit.amount) + '，无需另付';
    if (b.deposit) return '余款 ' + yuan(b.rest) + '，分 ' + b.count + ' 期，' + perText(amounts);
    if (b.zeroDown) return '今天不用付，' + rangeText(b.periods) + perText(amounts).replace('每期', '各') + '，' + everyText(pay);
    if (b.count === 1) return '分 1 期，今天付清';
    const later = b.periods.slice(1);
    return '第 2～' + b.count + ' 期' + perText(later.map(x => x.amount)).replace('每期', '各') + '，' + everyText(pay);
  }
  function lineName(line, b) {
    if (line.kind === 'deposit') return '定金';
    if (line.kind === 'balance') return '余款';
    if (line.kind === 'once') return '一次付清';
    return '第 ' + line.period + ' 期' + (!b.zeroDown && line.period === 1 ? ' · 首期' : '');
  }
  /* 付款计划选项 */
  function planOption(planKey, salePrice, pay, start) {
    const b = bill(salePrice, pay, planKey, start);
    if (b.technicalDeposit) return { title: planLabel(b), desc: restText(b, pay), badge: '' };
    if (b.plan === 'once') return { title: '一次付清', desc: '今天付 ' + yuan(b.sale), badge: '' };
    if (b.zeroDown && b.deposit) return { title: '零首付 · 分 ' + b.count + ' 期', desc: '今天只付定金 ' + yuan(b.deposit.amount) + '，余款从第 2 期起' + everyText(pay), badge: '定金 ' + yuan(b.deposit.amount) };
    if (b.zeroDown) return { title: '零首付 · 分 ' + b.count + ' 期', desc: '今天 ¥0，从第 2 期起' + everyText(pay), badge: '今天 ¥0' };
    return { title: '分 ' + b.count + ' 期付款', desc: '今天付首期 ' + yuan(b.periods[0].amount) + '，之后' + everyText(pay), badge: '首期 ' + yuan(b.periods[0].amount) };
  }
  /* 订单里的一句话付款方式 */
  function planLabel(b) {
    if (b.technicalDeposit) return '定金 ' + yuan(b.deposit.amount) + (b.rest ? ' · 到店付余款' : ' · 已抵全款');
    if (b.plan === 'once') return '一次付清';
    if (b.deposit && !b.zeroDown) return '分 ' + b.count + ' 期 · 首期已含定金 ' + yuan(b.deposit.amount);
    if (b.deposit) return '零首付 · 定金 ' + yuan(b.deposit.amount) + ' · 余款分 ' + b.count + ' 期';
    if (b.zeroDown) return '零首付 · 分 ' + b.count + ' 期';
    return '分 ' + b.count + ' 期 · 首期 ' + yuan(b.periods[0].amount);
  }

  return { MAX_INSTALLMENTS, normalize, split, shift, serviceDates, bill, lines, yuan, perText, everyText, dueLabel, restText, lineName, planOption, planLabel };
});
