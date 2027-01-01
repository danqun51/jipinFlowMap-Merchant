(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MemberWalletData = api;
})(typeof window === 'object' ? window : globalThis, function () {
    'use strict';

    /**
     * 钱包：佣金 / 分红 / 推广奖励 / 积分转换都进余额，余额提现到微信零钱。
     * 提现记录：{ no, at, amount, mode: 'manual'|'auto', state: 'pending'|'paid'|'returned', after, reason? }
     */

    const MIN = 1;
    const DAILY_MAX = 500;
    const STATES = [['all', '全部'], ['pending', '处理中'], ['paid', '已到账'], ['returned', '已退回']];

    const INITIAL = {
        balance: 128.6,
        auto: { on: false, threshold: 50 },
        withdrawals: [
            { no: 'TX-20261201-0018', at: '2026-12-01 20:15', amount: 50, mode: 'manual', state: 'pending', after: 128.6 },
            { no: 'TX-20261125-0011', at: '2026-11-25 09:00', amount: 50, mode: 'auto', state: 'paid', after: 3.2 },
            { no: 'TX-20261118-0007', at: '2026-11-18 21:40', amount: 30, mode: 'manual', state: 'returned', after: 41.5, reason: '微信未实名认证，款项已退回余额' },
            { no: 'TX-20261102-0003', at: '2026-11-02 12:30', amount: 66.8, mode: 'manual', state: 'paid', after: 0 }
        ]
    };

    function clone(x) { return JSON.parse(JSON.stringify(x)); }
    function round(n) { return Math.round(n * 100) / 100; }
    function pad(n, len) { return String(n).padStart(len || 2, '0'); }

    /** 汇总：处理中金额、累计已到账、今天已提 */
    function summary(w, today) {
        const out = { pending: 0, paid: 0, todayOut: 0 };
        w.withdrawals.forEach(function (x) {
            if (x.state === 'pending') out.pending = round(out.pending + x.amount);
            if (x.state === 'paid') out.paid = round(out.paid + x.amount);
            if (x.state !== 'returned' && x.at.slice(0, 10) === today) out.todayOut = round(out.todayOut + x.amount);
        });
        return out;
    }

    /** 校验提现金额：返回错误文案，通过返回空串 */
    function check(w, text, today) {
        const s = String(text || '').trim();
        if (!/^\d+(\.\d{1,2})?$/.test(s)) return '请输入正确的金额';
        const n = Number(s);
        if (n < MIN) return '单笔最少提现 ¥' + MIN;
        if (n > w.balance) return '超出可提现余额';
        if (summary(w, today).todayOut + n > DAILY_MAX) return '每天最多提现 ¥' + DAILY_MAX;
        return '';
    }

    /** 提现：扣余额，生成处理中记录（放最前） */
    function withdraw(w, amount, now, seq, mode) {
        const n = round(Number(amount));
        w.balance = round(w.balance - n);
        const d = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
        const record = { no: 'TX-' + d.replace(/-/g, '') + '-' + pad(seq, 4), at: d + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()),
            amount: n, mode: mode || 'manual', state: 'pending', after: w.balance };
        w.withdrawals.unshift(record);
        return record;
    }

    /** 入账（积分转换通过、佣金到账等） */
    function credit(w, amount) { w.balance = round(w.balance + amount); return w.balance; }

    function query(w, state) { return w.withdrawals.filter(function (x) { return state === 'all' || x.state === state; }); }

    return { MIN: MIN, DAILY_MAX: DAILY_MAX, STATES: STATES, INITIAL: INITIAL, clone: clone, summary: summary, check: check, withdraw: withdraw, credit: credit, query: query };
});
