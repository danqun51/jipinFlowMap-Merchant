(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MemberSpecialData = api;
})(typeof window === 'object' ? window : globalThis, function () {
    'use strict';

    /**
     * 我的特价记录假数据，字段对齐商户端「特价管理」与「特价审核」。
     * state：pending 待核销 / passed 已通过 / rejected 未通过（systemRejected = 超过领取时间门店仍未处理，系统自动退款）
     * kind：goods 产品 / service 服务项目（按次核销）/ tech 技术项目（按操作时长）
     * 会员先付特价款；退款独立于审核结果（payStatus = refunded + refundReason / refundTime），来源：
     *   客户主动申请 / 门店发起 / 过期后退款 / 系统自动。用户端不出现「拒绝」说法，统一叫「已退款」并写明退款说明。
     * 用户端状态（statusOf）：wait 未到店 / expired 已过期 / done 交易成功 / refund 已退款。
     * 进度：goods / tech 以 doneTime 为准；service 以 used.length 达到 times 为准。
     */
    var INITIAL = [
        {
            id: 1, state: 'pending', code: 'SP-20261201-033', kind: 'goods',
            campaign: '门店周年庆特价活动', itemName: '修护精华露 30ml',
            origin: 168, special: 99, points: 10, payStatus: 'paid', entry: '通过链接',
            orderTime: '2026-12-01 09:06:00', effectFrom: '2026-12-01', effectTo: '2026-12-15',
            auditor: '', auditTime: '', servicePerson: '陈宇', doneTime: '',
            note: '精选护理与日常好物，审核通过后到店领取，限本人使用。',
            store: '妮采专柜 · 万象城店', addr: '杭州市江干区富春路 701 号 万象城 2F', contact: '王莉 · 店长', phone: '0571-8888 8888', tone: 'blue'
        },
        {
            id: 2, state: 'passed', code: 'SP-20261112-021', kind: 'service',
            campaign: '冬日焕新特价', itemName: '焕亮净肤管理',
            origin: 299, special: 199, points: 20, payStatus: 'paid', entry: '进店扫码',
            orderTime: '2026-11-12 15:20:00', effectFrom: '2026-11-12', effectTo: '2027-02-10',
            auditor: '李木子', auditTime: '2026-11-12 15:48:00', servicePerson: '陈宇',
            times: 6, minutes: 60, intervalDays: 7, validDays: 90,
            used: [
                { time: '2026-11-13 14:00', person: '陈宇' },
                { time: '2026-11-20 15:30', person: '高宇' },
                { time: '2026-11-28 10:10', person: '陈宇' }
            ],
            note: '每次 60 分钟，两次服务间隔 7 天，90 天内用完。',
            store: '妮采专柜 · 万象城店', addr: '杭州市江干区富春路 701 号 万象城 2F', contact: '王莉 · 店长', phone: '0571-8888 8888', tone: 'green'
        },
        {
            id: 3, state: 'passed', code: 'SP-20261118-015', kind: 'tech',
            campaign: '冬日焕新特价', itemName: '面部紧致护理',
            origin: 398, special: 238, points: 25, payStatus: 'paid', entry: '自动刷脸',
            orderTime: '2026-11-18 10:12:00', effectFrom: '2026-11-18', effectTo: '2026-12-18',
            auditor: '周店长', auditTime: '2026-11-18 10:30:00', servicePerson: '王强',
            minutes: 90, doneTime: '2026-11-20 16:40:00',
            note: '单次操作 90 分钟，请提前一天预约。',
            store: '妮采专柜 · 湖滨银泰店', addr: '杭州市上城区延安路 98 号 湖滨银泰 in77 C 区 3F', contact: '陈静 · 店长', phone: '0571-8666 6666', tone: 'blue'
        },
        {
            id: 4, state: 'passed', code: 'SP-20261109-009', kind: 'goods',
            campaign: '门店周年庆特价活动', itemName: '洁颜慕斯 150ml',
            origin: 129, special: 59, points: 5, payStatus: 'paid', entry: '进店扫码',
            orderTime: '2026-11-09 19:47:53', effectFrom: '2026-11-09', effectTo: '2026-11-23',
            auditor: '李木子', auditTime: '2026-11-09 20:05:00', servicePerson: '高宇', doneTime: '2026-11-10 11:20:00',
            note: '到店刷脸核销领取，核销后不可退改。',
            store: '妮采专柜 · 杨家镇店', addr: '重庆市綦江区杨家镇商业街 18 号', contact: '李敏 · 店长', phone: '023-8888 1001', tone: 'green'
        },
        {
            id: 5, state: 'rejected', code: 'SP-20261103-006', kind: 'goods',
            campaign: '门店周年庆特价活动', itemName: '玻尿酸面膜 5片装',
            origin: 198, special: 79, points: 10, payStatus: 'refunded', entry: '进店扫码',
            refundReason: '门店发起：本期特价名额已满，无法提供，全额退款', refundTime: '2026-11-03 14:15:00',
            orderTime: '2026-11-03 13:42:00', effectFrom: '2026-11-03', effectTo: '2026-11-17',
            auditor: '李木子', auditTime: '2026-11-03 14:12:00', servicePerson: '王强', doneTime: '',
            note: '本期特价限量供应，售完即止。',
            store: '妮采专柜 · 杨家镇店', addr: '重庆市綦江区杨家镇商业街 18 号', contact: '李敏 · 店长', phone: '023-8888 1001', tone: 'blue'
        },
        {
            id: 7, state: 'passed', code: 'SP-20261105-007', kind: 'goods',
            campaign: '门店周年庆特价活动', itemName: '防晒乳 SPF50 40ml',
            origin: 139, special: 69, points: 5, payStatus: 'paid', entry: '通过链接',
            orderTime: '2026-11-05 18:20:00', effectFrom: '2026-11-05', effectTo: '2026-11-19',
            auditor: '周店长', auditTime: '2026-11-05 18:42:00', servicePerson: '王强', doneTime: '',
            note: '请在领取时间内到店领取，逾期视为放弃。',
            store: '妮采专柜 · 湖滨银泰店', addr: '杭州市上城区延安路 98 号 湖滨银泰 in77 C 区 3F', contact: '陈静 · 店长', phone: '0571-8666 6666', tone: 'green'
        },
        {
            id: 8, state: 'passed', code: 'SP-20261120-012', kind: 'tech',
            campaign: '冬日焕新特价', itemName: '水润焕肤护理',
            origin: 368, special: 218, points: 20, payStatus: 'refunded', entry: '进店扫码',
            refundReason: '客户主动申请：近期出差无法到店，申请退款', refundTime: '2026-11-22 10:30:00',
            orderTime: '2026-11-20 13:05:00', effectFrom: '2026-11-20', effectTo: '2026-12-20',
            auditor: '李木子', auditTime: '2026-11-20 13:30:00', servicePerson: '陈宇',
            minutes: 75, doneTime: '',
            note: '单次操作 75 分钟，请提前一天预约。',
            store: '妮采专柜 · 万象城店', addr: '杭州市江干区富春路 701 号 万象城 2F', contact: '王莉 · 店长', phone: '0571-8888 8888', tone: 'blue'
        },
        {
            id: 9, state: 'passed', code: 'SP-20261028-004', kind: 'goods',
            campaign: '精选护理特价', itemName: '夜间修护油 20ml',
            origin: 158, special: 88, points: 8, payStatus: 'refunded', entry: '通过链接',
            refundReason: '已过期：领取时间内未到店，按规则全额退款', refundTime: '2026-11-12 09:00:00',
            orderTime: '2026-10-28 20:40:00', effectFrom: '2026-10-28', effectTo: '2026-11-11',
            auditor: '周店长', auditTime: '2026-10-28 21:00:00', servicePerson: '高宇', doneTime: '',
            note: '请在领取时间内到店领取，逾期按规则退款。',
            store: '妮采专柜 · 杨家镇店', addr: '重庆市綦江区杨家镇商业街 18 号', contact: '李敏 · 店长', phone: '023-8888 1001', tone: 'green'
        },
        {
            id: 6, state: 'rejected', systemRejected: true, code: 'SP-20261030-002', kind: 'service',
            campaign: '精选护理特价', itemName: '肩颈舒压护理',
            origin: 268, special: 168, points: 15, payStatus: 'refunded', entry: '自动刷脸',
            refundReason: '系统自动：领取时间已过门店仍未处理，全额退款', refundTime: '2026-10-31 23:59:00',
            orderTime: '2026-10-30 16:30:00', effectFrom: '2026-10-30', effectTo: '2026-10-31',
            auditor: '', auditTime: '2026-10-31 23:59:00', servicePerson: '陈宇',
            times: 3, minutes: 45, intervalDays: 3, validDays: 30, used: [],
            note: '每次 45 分钟，两次服务间隔 3 天，30 天内用完。',
            store: '妮采专柜 · 万象城店', addr: '杭州市江干区富春路 701 号 万象城 2F', contact: '王莉 · 店长', phone: '0571-8888 8888', tone: 'green'
        }
    ];

    /** 生成按周到店的核销记录（示例数据用） */
    function weekly(start, count, people) {
        const out = [];
        const d = new Date(start + 'T00:00:00');
        const pad = function (n) { return n < 10 ? '0' + n : String(n); };
        for (let i = 0; i < count; i++) {
            const day = new Date(d.getTime() + i * 7 * 86400000);
            out.push({
                time: day.getFullYear() + '-' + pad(day.getMonth() + 1) + '-' + pad(day.getDate()) + ' ' + (i % 2 ? '15:30' : '10:00'),
                person: people[i % people.length]
            });
        }
        return out;
    }
    INITIAL.push({
        id: 10, state: 'passed', code: 'SP-20260815-018', kind: 'service',
        campaign: '会员年卡特价', itemName: '肩颈舒压护理 · 20 次卡',
        origin: 2680, special: 1680, points: 80, payStatus: 'paid', entry: '进店扫码',
        orderTime: '2026-08-15 11:20:00', effectFrom: '2026-08-15', effectTo: '2027-08-14',
        auditor: '李木子', auditTime: '2026-08-15 11:40:00', servicePerson: '陈宇',
        times: 20, minutes: 45, intervalDays: 3, validDays: 365,
        used: weekly('2026-08-20', 14, ['陈宇', '高宇', '王强']),
        note: '每次 45 分钟，两次服务间隔 3 天，一年内用完。',
        store: '妮采专柜 · 万象城店', addr: '杭州市江干区富春路 701 号 万象城 2F', contact: '王莉 · 店长', phone: '0571-8888 8888', tone: 'blue'
    });

    /** 完整类型名（详情「特价类型」、类型下拉），均为六个字 */
    var TYPE_LABEL = { goods: '特价优惠产品', service: '特价服务项目', tech: '特价技术项目' };

    var KIND_LABEL = { goods: '特价产品', service: '服务项目', tech: '技术项目' };

    function clone(records) {
        return records.map(function (record) {
            return Object.assign({}, record, record.used ? { used: record.used.slice() } : {});
        });
    }

    /** 折扣：99/168 → "5.9折" */
    function discountOf(record) {
        return (Math.round(record.special / record.origin * 100) / 10).toFixed(1) + '折';
    }

    /** 今天（yyyy-mm-dd），过期判断用；测试可传入固定日期 */
    function todayStr() {
        const d = new Date();
        const pad = function (n) { return n < 10 ? '0' + n : String(n); };
        return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    }

    /** 已全部使用：服务项目按次数，商品/技术项目按完成时间 */
    function isDone(record) {
        if (record.state !== 'passed') return false;
        if (record.kind === 'service') return (record.used || []).length >= record.times;
        return !!record.doneTime;
    }

    /** 已过期：审核通过、未用完，且已过领取时间 */
    function isExpired(record, today) {
        return record.state === 'passed' && !isDone(record) && record.effectTo < (today || todayStr());
    }

    /** 用户端状态：已退款优先，其次交易成功、已过期，其余都算未到店（含待核销、服务项目未用完） */
    function statusOf(record, today) {
        if (record.payStatus === 'refunded') return 'refund';
        if (isDone(record)) return 'done';
        if (isExpired(record, today)) return 'expired';
        return 'wait';
    }

    function matches(record, filters) {
        const state = filters.state || 'all';
        const keyword = (filters.keyword || '').trim().toLowerCase();
        const date = filters.date || '';
        const mode = filters.mode || 'day';
        if (state !== 'all' && statusOf(record) !== state) return false;
        if (filters.kind && filters.kind !== 'all' && record.kind !== filters.kind) return false;
        if (keyword) {
            const hay = [record.itemName, record.campaign, record.code, record.auditor, record.servicePerson, KIND_LABEL[record.kind]]
                .join(' ').toLowerCase();
            if (hay.indexOf(keyword) === -1) return false;
        }
        if (!date) return true;
        const day = String(record.orderTime).split(' ')[0];
        if (mode === 'year') return day.slice(0, 4) === date;
        if (mode === 'month') return day.slice(0, 7) === date;
        return day === date;
    }

    function query(records, filters) {
        return records
            .filter(function (record) { return matches(record, filters || {}); })
            .sort(function (a, b) { return a.orderTime < b.orderTime ? 1 : (a.orderTime > b.orderTime ? -1 : 0); });
    }

    /** 旧版统计：特价消费总计（不含已退款）+ 特价订单数量 */
    function summary(records) {
        const spent = records.reduce(function (sum, record) {
            return record.payStatus === 'paid' ? sum + record.special : sum;
        }, 0);
        return { spent: '¥' + spent.toFixed(2), orders: records.length };
    }

    return {
        INITIAL: INITIAL,
        KIND_LABEL: KIND_LABEL,
        TYPE_LABEL: TYPE_LABEL,
        clone: clone,
        discountOf: discountOf,
        isDone: isDone,
        isExpired: isExpired,
        statusOf: statusOf,
        matches: matches,
        query: query,
        summary: summary
    };
});
