(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MemberPointsData = api;
})(typeof window === 'object' ? window : globalThis, function () {
    'use strict';

    /**
     * 积分：明细（收入 / 支出）+ 积分转换（积分 → 钱包余额，门店审核后到账）。
     * 转换申请：{ no, at, points, cash, state: 'pending'|'passed'|'rejected', reason? }；申请时积分先扣除，未通过退回。
     */

    const RATE = 100;          // 100 积分 = ¥1
    const STEP = 100;          // 按整百转换
    const STATES = [['all', '全部'], ['pending', '审核中'], ['passed', '已到账'], ['rejected', '未通过']];
    const STORAGE_KEY = 'nicai_points_wallet_v1';
    const RULES_KEY = 'nicai_points_redemption_rules_v1';
    const DEMO_MODE_KEY = 'nicai_points_redemption_demo_v1';
    const DEMO_CASH = 1;
    const DEMO_MODES = [
        ['points', '纯积分兑换', '只扣积分，兑换成功后到店核销。'],
        ['cash', '积分＋必付金额', '全部礼品统一另付 ¥' + DEMO_CASH + '，付款后到店核销。'],
        ['bonus', '积分＋可选好礼', '可直接用积分兑换，也可勾选一份预设好礼。']
    ];
    /* 积分礼品（12-08 客户：按积分分档 300+ / 500+ / 800+ / 1000+，主推积分直接换的）
       cash：加价换购要另付的钱（元），0 = 积分直接换；was：不加钱时要多少积分（划线价）；worth：门店零售价值 / 项目收费价格；img：实拍图（默认同 id）
       12-08 分「商品 / 项目」（同特价活动）：kind 默认 goods；service 服务项目（times 次数、minutes 单次分钟、interval 间隔天数、valid 有效天数），
       tech 技术项目（minutes 单次操作分钟）；项目没有实拍图，draw 是活动页里的项目插画 */
    let GIFTS = [
        { id: 'mask', name: '水光补水面膜', spec: '双片装 · 晚间补水护理', cost: 300, cash: 0, worth: 59, stock: 12, limit: 3, tone: 'rose' },
        { id: 'mask2', img: 'mask', badge: '×2', name: '水光补水面膜 2 盒', spec: '双片装 × 2 盒', cost: 300, cash: 1, worth: 118, stock: 10, limit: 1, tone: 'rose' },
        { id: 'travel-cream', img: 'cream', name: '润养面霜随身装', spec: '5 g · 便携体验装', cost: 300, worth: 39, stock: 8, limit: 2, tone: 'oat' },
        { id: 'cream', replacement: 'mask', name: '润养修护面霜', spec: '15 g · 日夜保湿护理', cost: 300, cash: 2, was: 680, worth: 168, stock: 2, limit: 1, tone: 'oat' },
        { id: 'cleanser', name: '温和净润洁面', spec: '30 g · 轻柔泡沫洁面', cost: 300, cash: 0, worth: 69, stock: 0, limit: 1, tone: 'oat' },
        { id: 'toner', name: '柔润精华水', spec: '30 mL · 轻便旅行装', cost: 500, cash: 0, worth: 89, stock: 5, limit: 2, tone: 'sage' },
        { id: 'sunscreen', name: '清透隔离防晒乳', spec: '30 mL · SPF50+ PA++++', cost: 600, cash: 0, worth: 129, stock: 8, limit: 1, tone: 'sage' },
        { id: 'serum', name: '焕亮修护精华', spec: '30 mL · 清润精华液', cost: 800, cash: 0, worth: 298, stock: 6, limit: 1, tone: 'iris' },
        { id: 'giftbox', name: '水润护理礼盒', spec: '精华水、面霜及洁面', cost: 1200, cash: 0, worth: 468, stock: 4, limit: 1, tone: 'iris' },
        { id: 'neck', kind: 'tech', draw: 'towel', name: '肩颈舒缓护理', spec: '技术项目 · 单次 45 分钟',
            description: '到店后先沟通肩颈感受与力度偏好，再进行温敷和肩颈按摩。到店刷脸核销一次即完成一次完整护理。',
            cost: 500, cash: 0, worth: 168, minutes: 45, stock: 10, limit: 1, tone: 'sage' },
        { id: 'facial', kind: 'service', draw: 'bowl', name: '焕亮净肤管理', spec: '服务项目 · 3 次 · 60 分钟/次',
            description: '每次护理包含肤况沟通、面部清洁和补水敷护。共 3 次，可按门店安排分次预约。',
            cost: 800, cash: 0, worth: 480, times: 3, minutes: 60, interval: 7, valid: 90, stock: 8, limit: 1, tone: 'rose' },
        { id: 'lifting', kind: 'tech', draw: 'device', name: '面部紧致护理', spec: '技术项目 · 单次 90 分钟',
            description: '店员先沟通肤况与护理需求，再安排清洁、仪器护理和后续保湿。到店前请与门店确认适宜的护理安排。',
            cost: 1200, cash: 0, worth: 398, minutes: 90, stock: 5, limit: 1, tone: 'iris' }
    ];
    // 保留旧链接与订单使用的礼品 ID。可配置的兑换方式按每款礼品独立保存。
    try {
        const catalog = JSON.parse(localStorage.getItem('store.demo.catalog.v2'));
        if (Array.isArray(catalog) && catalog.length) GIFTS = catalog;
    } catch {}
    const CATALOG = GIFTS.filter(function (gift) { return !gift.replacement; });
    const ADDONS = [
        { id: 'extra-mask', giftId: 'mask', cash: 1, worth: 59, img: 'mask', name: '水光补水面膜加领装', brand: '妮采 NICAI',
            spec: '双片装 · 额外 1 盒', description: '加购好礼到店刷脸单独核销，领取一盒双片装面膜。' },
        { id: 'extra-cream', giftId: 'mask', cash: 2, worth: 168, img: 'cream', name: '润养修护面霜', brand: '妮采 NICAI',
            spec: '15 g · 额外 1 罐', description: '独立包装的保湿面霜，可与积分礼品同次到店领取，也可在领取期内分开核销。' },
        { id: 'extra-nails', giftId: 'mask', cash: 3, worth: 68, kind: 'tech', draw: 'polish', name: '单色美甲体验', minutes: 45, advance: 1,
            spec: '单色甲油 · 到店 1 次', description: '包含基础修形与单色上色。选色以到店色卡为准，到店前请与门店确认预约时间。' },
        { id: 'extra-neck', giftId: 'facial', cash: 50, worth: 168, kind: 'tech', draw: 'towel', name: '肩颈舒缓护理', minutes: 45, advance: 1,
            spec: '45 分钟 · 到店 1 次', description: '包含肩颈温敷与按摩。可单独预约，到店刷脸核销。' },
        { id: 'extra-lifting', giftId: 'facial', cash: 100, worth: 398, kind: 'tech', draw: 'device', name: '面部紧致护理', minutes: 90, advance: 1,
            spec: '90 分钟 · 到店 1 次', description: '到店后由店员根据肤况沟通护理安排。可单独预约，到店刷脸核销。' }
    ];

    const INITIAL = {
        balance: 1286,
        records: [
            { at: '2026-12-03 09:05', title: '每日签到', points: 2 },
            { at: '2026-12-02 19:30', title: '参与抽奖', points: 5 },
            { at: '2026-12-02 15:22', title: '晒图奖励', points: 10 },
            { at: '2026-12-01 16:40', title: '到店消费 ¥266', points: 26.6 },
            { at: '2026-11-28 14:10', title: '积分转换申请', points: -300 },
            { at: '2026-11-26 21:18', title: '小程序商城 ¥256', points: 25.6 },
            { at: '2026-11-25 09:10', title: '连续签到 7 天', points: 10 },
            { at: '2026-11-20 10:02', title: '转换未通过，积分退回', points: 200 },
            { at: '2026-11-18 11:00', title: '预售下单', points: 29.9 },
            { at: '2026-11-15 16:20', title: '积分转换申请', points: -200 }
        ],
        redemptions: [],
        conversions: [
            { no: 'ZH-20261128-0006', at: '2026-11-28 14:10', points: 300, cash: 3, state: 'pending' },
            { no: 'ZH-20261115-0004', at: '2026-11-15 16:20', points: 200, cash: 2, state: 'rejected', reason: '本月转换次数已用完，积分已退回' },
            { no: 'ZH-20261020-0002', at: '2026-10-20 10:45', points: 500, cash: 5, state: 'passed' }
        ]
    };

    function clone(x) { return JSON.parse(JSON.stringify(x)); }
    function pad(n, len) { return String(n).padStart(len || 2, '0'); }
    function stamp(now) {
        return now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes());
    }
    function orderNo(prefix, at, seq) {
        return prefix + '-' + at.slice(0, 10).replace(/-/g, '') + '-' + pad(seq, 4);
    }

    function readBook(storage) {
        const raw = storage.getItem(STORAGE_KEY);
        try {
            const saved = JSON.parse(raw);
            if (saved && Number.isFinite(saved.balance) && saved.balance >= 0 &&
                Array.isArray(saved.records) && Array.isArray(saved.conversions) && Array.isArray(saved.redemptions)) return saved;
        } catch (err) { /* 无历史数据时使用原型初始账本 */ }
        return clone(INITIAL);
    }

    function read(storage) {
        const p = readBook(storage);
        let reviews;
        try { reviews = globalThis.TeamScore?.read().reviews || JSON.parse(storage.getItem('jixiao.demo.store.performance.v1') || '{}').reviews || {}; }
        catch { return p; }
        for (const [id, item] of Object.entries(reviews)) {
            const value = item.reward?.points;
            if (!value || p.records.some(row => row.reviewId === id)) continue;
            p.records.unshift({reviewId:id, at:stamp(new Date(item.time)), title:'服务评价奖励', points:value});
            p.balance += value;
        }
        return p;
    }

    function write(storage, p) {
        storage.setItem(STORAGE_KEY, JSON.stringify(p));
    }

    function cashOf(points) { return Math.round(points / RATE * 100) / 100; }
    /** 当前最多可转换的积分（整百） */
    function maxConvert(p) { return Math.floor(p.balance / STEP) * STEP; }

    function check(p, text) {
        const s = String(text || '').trim();
        if (!/^\d+$/.test(s)) return '请输入整数积分';
        const n = Number(s);
        if (n < STEP || n % STEP) return '按 ' + STEP + ' 的整数倍转换';
        if (n > p.balance) return '积分不足';
        return '';
    }

    /** 提交转换：扣积分、记一条支出明细和一条审核中的申请 */
    function convert(p, points, now, seq) {
        const n = Number(points);
        const at = stamp(now);
        const apply = { no: orderNo('ZH', at, seq), at: at, points: n, cash: cashOf(n), state: 'pending' };
        p.balance = Math.round((p.balance - n) * 10) / 10;
        p.conversions.unshift(apply);
        p.records.unshift({ at: at, title: '积分转换申请', points: -n });
        return apply;
    }

    function giftStatus(p, gift, loggedIn) {
        const used = p.redemptions.filter(function (r) { return r.giftId === gift.id; }).length;
        const stock = gift.kind==='service'||gift.kind==='tech'?Number.MAX_SAFE_INTEGER:Math.max(0, gift.stock - used);
        let reason = '';
        if (!stock) reason = '已兑完';
        else if (!loggedIn || loggedIn === '游客') reason = '会员登录后可兑换';
        else if (used >= gift.limit) reason = '已达兑换上限';
        else if (p.balance < gift.cost) reason = '积分不足';
        return { stock: stock, reason: reason };
    }

    function addonOf(id) {
        return ADDONS.find(function (addon) { return addon.id === id; }) || null;
    }

    function validAmount(n, min) {
        return typeof n === 'number' && n >= min && n <= 999999.99 && Number(n.toFixed(2)) === n;
    }

    function ruleError(rule) {
        if (rule?.mode === 'points') return '';
        if (rule?.mode === 'cash') {
            if (!validAmount(rule.cash, .01)) return '请输入有效的必付金额，最多两位小数';
            if (rule.bonuses === undefined) return '';
        } else if (rule?.mode !== 'bonus') return '请选择兑换方式';
        if (!Array.isArray(rule.bonuses) || !rule.bonuses.length) return '请至少配置一份额外好礼';
        const ids = new Set();
        for (const bonus of rule.bonuses) {
            if (!bonus || !addonOf(bonus.id) || ids.has(bonus.id)) return '请选择有效且不重复的额外好礼';
            if (!validAmount(bonus.cash, .01) || !validAmount(bonus.worth, .01)) return '请填写所选好礼的加购金额和价值，最多两位小数';
            ids.add(bonus.id);
        }
        return '';
    }

    function ruleConfig(rule) {
        const config = { mode:rule.mode };
        if (rule.mode === 'cash') config.cash = rule.cash;
        if (rule.mode !== 'points' && rule.bonuses) {
            config.bonuses = rule.bonuses.map(({ id, cash, worth }) => ({ id, cash, worth })).sort((a, b) => a.cash - b.cash);
        }
        return config;
    }

    function readRules(storage) {
        try {
            const rules = JSON.parse(storage.getItem(RULES_KEY));
            return Object.fromEntries(CATALOG.filter(gift => !ruleError(rules?.[gift.id])).map(gift => [gift.id, ruleConfig(rules[gift.id])]));
        } catch (err) { return {}; }
    }

    function setRule(storage, giftId, rule) {
        if (!CATALOG.some(gift => gift.id === giftId)) return '这款礼品暂不可配置';
        const error = ruleError(rule);
        if (error) return error;
        storage.setItem(RULES_KEY, JSON.stringify({ ...readRules(storage), [giftId]:ruleConfig(rule) }));
        return '';
    }

    function resetRule(storage, giftId) {
        const rules = readRules(storage);
        delete rules[giftId];
        storage.setItem(RULES_KEY, JSON.stringify(rules));
    }

    function readDemoMode(storage) {
        const mode = storage.getItem(DEMO_MODE_KEY);
        return DEMO_MODES.some(([id]) => id === mode) ? mode : 'points';
    }

    function demoRules(mode) {
        return Object.fromEntries(GIFTS.map(gift => {
            if (mode === 'cash') return [gift.id, { mode:'cash', cash:DEMO_CASH }];
            if (mode !== 'bonus') return [gift.id, { mode:'points' }];
            const ownBonuses = ADDONS.filter(bonus => bonus.giftId === gift.id);
            const defaults = gift.kind ? ['extra-neck', 'extra-lifting'] : ['extra-mask', 'extra-cream'];
            return [gift.id, ruleConfig({ mode:'bonus', bonuses:ownBonuses.length ? ownBonuses : defaults.map(addonOf) })];
        }));
    }

    function readDemoRules(storage) {
        return demoRules(readDemoMode(storage));
    }

    function redemptionRule(giftId, rules) {
        const override = rules?.[giftId];
        if (override) {
            const bonuses = (override.bonuses || []).map(bonus => ({ ...addonOf(bonus.id), cash:bonus.cash, worth:bonus.worth, giftId }));
            return { mode:override.mode, cash:override.mode === 'cash' ? override.cash : 0, bonuses };
        }
        const cash = GIFTS.find(gift => gift.id === giftId)?.cash || 0;
        const bonuses = ADDONS.filter(addon => addon.giftId === giftId);
        return { mode:cash ? 'cash' : bonuses.length ? 'bonus' : 'points', cash, bonuses };
    }

    function addonsFor(giftId, rules) {
        return redemptionRule(giftId, rules).bonuses;
    }

    function redemptionCash(rule, addon) {
        return (Math.round(rule.cash * 100) + Math.round((addon?.cash || 0) * 100)) / 100;
    }

    function findVoucher(p, no) {
        if (!no) return null;
        const record = p.redemptions.find(function (item) { return item.no === no || item.addon?.no === no; });
        return record ? { record: record, voucher: record.no === no ? record : record.addon } : null;
    }

    function hasPendingVoucher(record) {
        return record.state === 'pending' || record.addon?.state === 'pending';
    }

    /** 已支付的加购会随积分订单一起落账，并生成可单独核销的子凭证。 */
    function redeem(p, id, member, now, rules) {
        const gift = GIFTS.find(function (item) { return item.id === id; });
        if (!gift) return { error: '该礼品已下架' };
        const status = giftStatus(p, gift, member.loggedIn ?? member.level);
        if (status.reason) return { error: status.reason };
        if (!member.store) return { error: '请先绑定领取门店' };
        const rule = redemptionRule(id, rules);
        const addon = rule.bonuses.find(bonus => bonus.id === member.addonId);
        if (member.addonId && !addon) return { error: '这款加购好礼无法与当前礼品搭配' };
        const cash = redemptionCash(rule, addon);
        if (member.quote && (member.quote.cash !== cash || member.quote.worth !== (addon?.worth || 0) ||
                (member.quote.baseCash !== undefined && member.quote.baseCash !== rule.cash))) {
            return { error: '兑换条件已更新，请返回礼品详情重新确认' };
        }
        if (cash && !member.paid) return { error: '请先支付加价 ¥' + cash };
        const at = stamp(now);
        const record = {
            no: orderNo('DH', at, p.redemptions.length + 1),
            giftId: gift.id, img: gift.img || gift.id, name: gift.name, store: member.store, at: at,
            points: gift.cost, cash: cash, state: 'pending'
        };
        if (addon) {
            const unique = globalThis.crypto?.randomUUID?.().replaceAll('-', '').slice(0, 12)
                || Math.random().toString(36).slice(2, 12);
            record.addon = Object.assign({}, addon, { no: record.no + '-A-' + unique.toUpperCase(), state: 'pending' });
        }
        if (gift.kind === 'service') {
            Object.assign(record, { times: gift.times, used: 0 });
        }
        p.balance = Math.round((p.balance - gift.cost) * 10) / 10;
        p.redemptions.unshift(record);
        p.records.unshift({ at: at, title: (cash ? '加价换购 · ' : '兑换礼品 · ') + gift.name, points: -gift.cost });
        return { record: record };
    }

    function claim(p, no, store, now) {
        const entry = findVoucher(p, no);
        if (!entry || entry.record.store !== store) return { error: '未找到此门店的领取凭证' };
        const { record, voucher } = entry;
        if (voucher.state !== 'pending') return { error: '该凭证已经核销' };
        const at = stamp(now);
        if (voucher === record.addon) {
            voucher.state = 'claimed';
            voucher.claimedAt = at;
            return entry;
        }
        const service = GIFTS.find(function (gift) { return gift.id === record.giftId && gift.kind === 'service'; });
        // 旧记录未存总次数，按对应服务项目补齐。
        const times = record.times || (service && service.times);
        if (times > 1) {
            record.times = times;
            record.used = Math.min(times, (record.used || 0) + 1);
            record.usedAt = at;
            if (record.used < times) return { record: record };
        }
        record.state = 'claimed';
        record.claimedAt = at;
        return { record: record };
    }

    function summary(p) {
        let earned = 0, used = 0;
        p.records.forEach(function (r) { if (r.points > 0) earned += r.points; else used -= r.points; });
        return { earned: Math.round(earned * 10) / 10, used: used, pending: p.conversions.filter(function (c) { return c.state === 'pending'; }).length };
    }

    function query(p, state) { return p.conversions.filter(function (c) { return state === 'all' || c.state === state; }); }

    return {
        RATE: RATE, STEP: STEP, STATES: STATES, STORAGE_KEY: STORAGE_KEY, RULES_KEY: RULES_KEY, GIFTS: GIFTS, CATALOG: CATALOG, INITIAL: INITIAL,
        DEMO_MODE_KEY, DEMO_MODES, demoRules, readDemoMode, readDemoRules,
        clone: clone, read: read, write: write, cashOf: cashOf, maxConvert: maxConvert,
        check: check, convert: convert, giftStatus: giftStatus, redeem: redeem, claim: claim, summary: summary, query: query,
        addonOf: addonOf, addonsFor: addonsFor, bonusTemplates: () => ADDONS.slice(), redemptionRule, redemptionCash, readRules, setRule, resetRule,
        findVoucher: findVoucher, hasPendingVoucher: hasPendingVoucher
    };
});
