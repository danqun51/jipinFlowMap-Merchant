(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MemberGiftData = api;
})(typeof window === 'object' ? window : globalThis, function () {
    'use strict';

    /**
     * 领取礼品记录假数据，字段对齐旧版「会员免费领取」页 + 商户端「免费礼品审核」。
     * state：pending 待核销 / passed 已核销 / rejected 核销失败（用户端统一叫「核销」）
     * auditor：审核人，处理本次核销的门店人员（待核销时为空）
 * servicePerson：服务人员，引导会员扫码 / 到店服务的人，决定佣金归属，与审核人分别记录
     * points 积分 / claimCount 领取次数（佣金、名额已按客户要求下架）
     * validFrom~validTo：领取有效期（旧版的「领取时间」区间）
     */
    var INITIAL = [
        {
            id: 1,
            state: 'pending',
            code: 'FG-1201-0001', checkoutNo: 'SY-20261201-0356',
            campaign: '妮采会员专属礼遇 · 冬季场',
            giftName: '会员礼盒 · 专属礼品套装',
            tier: 'big',
            origin: 168,
            deal: 0,
            points: 20,
            claimCount: 1,
            entry: '进店扫码',
            orderTime: '2026-12-01 10:12:36',
            validFrom: '2026-12-01',
            validTo: '2026-12-31',
            auditor: '',
            servicePerson: '陈宇',
            auditTime: '',
            note: '会员到店可领取专属免费礼品，礼品数量有限，兑完即止。',
            store: '妮采专柜 · 万象城店',
            addr: '杭州市江干区富春路 701 号 万象城 2F',
            contact: '王莉 · 店长',
            phone: '0571-8888 8888',
            tone: 'blue'
        },
        {
            id: 2,
            state: 'pending',
            code: 'FG-1129-0002',
            campaign: '妮采会员专属礼遇 · 冬季场',
            giftName: '护肤旅行装 · 轻量护理组合',
            tier: 'mid',
            origin: 89,
            deal: 0,
            points: 10,
            claimCount: 2,
            entry: '通过链接',
            orderTime: '2026-11-29 19:47:53',
            validFrom: '2026-11-29',
            validTo: '2026-12-28',
            auditor: '',
            servicePerson: '王强',
            auditTime: '',
            note: '到店刷脸核销，由门店核销后领取。',
            store: '妮采专柜 · 杨家镇店',
            addr: '重庆市綦江区杨家镇商业街 18 号',
            contact: '李敏 · 店长',
            phone: '023-8888 1001',
            tone: 'green'
        },
        {
            id: 3,
            state: 'passed',
            code: 'FG-1118-0003',
            campaign: '十周年店庆 · 会员免费领',
            giftName: '咖啡体验券 · 到店兑换饮品',
            tier: 'small',
            origin: 28,
            deal: 0,
            points: 5,
            claimCount: 1,
            entry: '自动刷脸',
            orderTime: '2026-11-18 14:05:20',
            validFrom: '2026-11-18',
            validTo: '2026-12-17',
            auditor: '李木子',
            servicePerson: '陈宇',
            auditTime: '2026-11-19 16:32:08',
            note: '到店刷脸核销后兑换任意一杯饮品，核销后不可退改。',
            store: '妮采专柜 · 湖滨银泰店',
            addr: '杭州市上城区延安路 98 号 湖滨银泰 in77 C 区 3F',
            contact: '陈静 · 店长',
            phone: '0571-8666 6666',
            tone: 'green'
        },
        {
            id: 4,
            state: 'rejected',
            code: 'FG-1110-0004',
            campaign: '十周年店庆 · 会员免费领',
            giftName: '节日礼袋 · 节日限定礼遇',
            tier: 'mid',
            origin: 66,
            deal: 0,
            points: 10,
            claimCount: 0,
            entry: '进店扫码',
            orderTime: '2026-11-10 09:40:11',
            validFrom: '2026-11-10',
            validTo: '2026-12-09',
            auditor: '周店长',
            servicePerson: '高宇',
            auditTime: '2026-11-10 11:02:45',
            rejectReason: '本月已领取过同档礼品，每位会员每月限领 1 次。',
            note: '节日限定礼袋，数量有限，兑完即止。',
            store: '妮采专柜 · 万象城店',
            addr: '杭州市江干区富春路 701 号 万象城 2F',
            contact: '王莉 · 店长',
            phone: '0571-8888 8888',
            tone: 'blue'
        },
        {
            id: 5,
            state: 'passed',
            code: 'FG-1005-0005',
            campaign: '国庆会员回馈',
            giftName: '轻食兑换券 · 门店精选小食',
            tier: 'small',
            origin: 35,
            deal: 0,
            points: 5,
            claimCount: 1,
            entry: '通过链接',
            orderTime: '2026-10-05 12:18:44',
            validFrom: '2026-10-05',
            validTo: '2026-11-04',
            auditor: '高宇',
            servicePerson: '周店长',
            auditTime: '2026-10-06 10:05:19',
            note: '到店刷脸核销即可兑换，限本人使用。',
            store: '妮采专柜 · 杨家镇店',
            addr: '重庆市綦江区杨家镇商业街 18 号',
            contact: '李敏 · 店长',
            phone: '023-8888 1001',
            tone: 'green'
        }
    ];

    var TIER_LABEL = { big: '大礼品', mid: '中礼品', small: '小礼品' };
    var STATE_LABEL = { pending: '待核销', passed: '已核销', rejected: '核销失败' };

    function clone(records) {
        return records.map(function (record) { return Object.assign({}, record); });
    }

    function dayOf(time) {
        return time ? String(time).split(' ')[0] : '';
    }

    function matches(record, filters) {
        const state = filters.state || 'all';
        const keyword = (filters.keyword || '').trim().toLowerCase();
        const date = filters.date || '';
        const mode = filters.mode || 'day';
        if (state !== 'all' && record.state !== state) return false;
        if (keyword) {
            const hay = [record.campaign, record.giftName, record.code, record.store, record.auditor, record.servicePerson, TIER_LABEL[record.tier]]
                .join(' ').toLowerCase();
            if (hay.indexOf(keyword) === -1) return false;
        }
        if (!date) return true;
        const orderDay = dayOf(record.orderTime);
        if (mode === 'year') return orderDay.slice(0, 4) === date;
        if (mode === 'month') return orderDay.slice(0, 7) === date;
        return orderDay === date;
    }

    function query(records, filters) {
        return records
            .filter(function (record) { return matches(record, filters || {}); })
            .sort(function (a, b) {
                return a.orderTime < b.orderTime ? 1 : (a.orderTime > b.orderTime ? -1 : 0);
            });
    }

    /** 当前结果统计：领取订单数量 + 已核销数量 */
    function summary(records) {
        return {
            orders: records.length,
            verified: records.filter(function (record) { return record.state === 'passed'; }).length
        };
    }

    return {
        INITIAL: INITIAL,
        TIER_LABEL: TIER_LABEL,
        STATE_LABEL: STATE_LABEL,
        clone: clone,
        matches: matches,
        query: query,
        summary: summary
    };
});
