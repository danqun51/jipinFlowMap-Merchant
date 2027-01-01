(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MemberShowData = api;
})(typeof window === 'object' ? window : globalThis, function () {
    'use strict';

    /**
     * 晒图（会员端）：发朋友圈 / 群组后上传截图，门店审核通过发积分 + 佣金（进「我的账单 · 晒图」）。
     * 记录：{ no, at, channel, brand, caption, imgs, state: pending|passed|rejected, reason?, auditor? }
     */

    const IMG = 'assets/draw/real/';
    const MAX_IMGS = 9;
    const CHANNELS = [
        { key: 'moments', label: '朋友圈', points: 10, commission: 1 },
        { key: 'group', label: '群组', points: 5, commission: 0.5 },
        { key: 'douyin', label: '抖音', points: 0, commission: 0 }
    ];
    /** 品牌由门店后台配置；没配置时只有「无品牌」 */
    const BRANDS = ['水循环系列', '焕亮修护系列', '冬日修护系列', '无品牌'];
    const STATES = [['all', '全部'], ['pending', '待审核'], ['passed', '已通过'], ['rejected', '未通过']];

    const INITIAL = [
        { no: 'SD-20261203-0051', at: '2026-12-03 10:26', channel: 'group', brand: '水循环系列', caption: '姐妹们，补水面膜这周会员价，敷完第二天上妆超服帖～', imgs: [IMG + 'mask.png', IMG + 'toner.png'], state: 'pending' },
        { no: 'SD-20261202-0044', at: '2026-12-02 15:22', channel: 'moments', brand: '冬日修护系列', caption: '冬天皮肤干到起皮，用了一周修护套装，脸终于不紧绷了。', imgs: [IMG + 'giftbox.png', IMG + 'serum.png', IMG + 'cream.png'], state: 'passed', auditor: '陈宇' },
        { no: 'SD-20261124-0029', at: '2026-11-24 19:03', channel: 'group', brand: '焕亮修护系列', caption: '精华到货啦', imgs: [IMG + 'serum.png'], state: 'rejected', reason: '截图里看不到群聊内容，请截完整的聊天界面' },
        { no: 'SD-20261120-0012', at: '2026-11-20 17:25', channel: 'moments', brand: '无品牌', caption: '今天到店做了面部护理，店员小姐姐手法很专业，推荐！', imgs: [IMG + 'cleanser.png', IMG + 'sunscreen.png'], state: 'passed', auditor: '王莉' }
    ];

    function clone(list) { return JSON.parse(JSON.stringify(list)); }
    function channel(key) { return CHANNELS.find(function (c) { return c.key === key; }) || CHANNELS[0]; }

    // 商户端与会员端在同一浏览器内演示。已提交记录保留当时的奖励。
    function settings(saved) {
        const channels = CHANNELS.filter(c => saved?.[c.key]?.enabled ?? (c.key !== 'douyin')).map(c => {
            const rule = saved?.[c.key];
            if (!rule) return c;
            return { ...c,
                points: Number.isSafeInteger(rule.points) && rule.points >= 0 ? rule.points : c.points,
                commission: Number.isFinite(rule.commission) && rule.commission >= 0 ? rule.commission : c.commission
            };
        });
        return { channels, guide: typeof saved?.guide === 'string' ? saved.guide : '' };
    }

    /** 提交前校验：返回第一条缺项提示，通过返回空串 */
    function validate(form) {
        if (!form.brand) return '请选择商品品牌';
        if (!form.imgs || !form.imgs.length) return '请上传截图';
        if (form.imgs.length > MAX_IMGS) return '最多上传 ' + MAX_IMGS + ' 张';
        return '';
    }

    function pad(n, len) { return String(n).padStart(len || 2, '0'); }

    /** 生成一条待审核记录；now 为 Date */
    function create(form, now, seq, offer = channel(form.channel)) {
        const d = now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate());
        return {
            no: 'SD-' + d + '-' + pad(seq, 4),
            at: now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()),
            reward: { points: offer.points, commission: offer.commission },
            channel: form.channel, brand: form.brand, caption: (form.caption || '').trim(), imgs: form.imgs.slice(), state: 'pending'
        };
    }

    function query(records, state) {
        return records.filter(function (r) { return state === 'all' || r.state === state; });
    }

    /** 已到账的奖励合计 + 各状态条数 */
    function summary(records) {
        const out = { points: 0, commission: 0, counts: { all: records.length, pending: 0, passed: 0, rejected: 0 } };
        records.forEach(function (r) {
            out.counts[r.state] += 1;
            if (r.state !== 'passed') return;
            const reward = r.reward || channel(r.channel);
            out.points += reward.points;
            out.commission = Math.round((out.commission + reward.commission) * 100) / 100;
        });
        return out;
    }

    return { MAX_IMGS: MAX_IMGS, CHANNELS: CHANNELS, BRANDS: BRANDS, STATES: STATES, INITIAL: INITIAL, clone: clone, channel: channel, settings: settings, validate: validate, create: create, query: query, summary: summary };
});
