(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MemberPresaleData = api;
})(typeof window === 'object' ? window : globalThis, function () {
    'use strict';

    /**
     * 预售活动记录假数据（跟商户已发布方案）。
     * 状态：unredeemed 未核销 / redeemed 已核销 / refunded 已退款
     * 同源：../jipinFlowMap-Merchant/presale-activity-settings.html
     */
    var SHOP_INTRO = '本店是一家经营多年的化妆品店，本着顾客至上的原则给佳人们带来更好的服务和体验';

    /** 店庆 demo：服务项目 + 产品（混合预售） */
    var DIANQING_PRODUCTS = [
        {
            presaleType: 'project',
            projectKind: 'service',
            name: '面部护理',
            price: 98,
            serviceCount: 5,
            serviceDuration: 60,
            serviceIntervalDays: 3,
            validDays: 90,
            art: 'mask',
            detailImages: [{ art: 'mask' }, { art: 'lipstick' }]
        },
        {
            presaleType: 'product',
            name: '依琳娜胭脂',
            price: 553,
            art: 'lipstick',
            detailImages: [{ art: 'lipstick' }, { art: 'mask' }]
        }
    ];

    var INITIAL = [
        {
            id: 1,
            state: 'unredeemed',
            code: 'YS2611190001',
            campaign: '店庆十周年店庆活动预售',
            templateName: '9.9元预售套餐',
            templatePrice: 651,
            points: 20,
            origin: 651,
            deal: 9.9,
            paidAmount: 9.9,
            paymentStatus: 'paid',
            orderTime: '2026-11-19 16:42:00',
            claimDate: '2026-11-19',
            note: SHOP_INTRO,
            reviewer: '',
            servicePerson: '李木子',
            store: '妮采专柜 · 杨家镇店',
            addr: '重庆市綦江区杨家镇商业街 18 号',
            contact: '李敏 · 店长',
            phone: '023-8888 1001',
            tone: 'blue',
            products: DIANQING_PRODUCTS
        },
        {
            id: 2,
            state: 'redeemed',
            code: 'YS2611190003',
            campaign: '店庆十周年店庆活动预售',
            templateName: '9.9元预售套餐',
            templatePrice: 651,
            points: 20,
            origin: 651,
            deal: 9.9,
            paidAmount: 9.9,
            paymentStatus: 'paid',
            orderTime: '2026-11-19 11:32:00',
            claimDate: '2026-11-19',
            note: '购买9.9元护理卡可享受价值98元面部护理，预售结束后到店核销',
            reviewer: '李木子',
            servicePerson: '陈宇',
            store: '妮采专柜 · 杨家镇店',
            addr: '重庆市綦江区杨家镇商业街 18 号',
            contact: '李敏 · 店长',
            phone: '023-8888 1001',
            tone: 'green',
            products: DIANQING_PRODUCTS
        },
        {
            id: 3,
            state: 'refunded',
            code: 'YS2609070018',
            campaign: '清洁护理套装预售',
            templateName: '259元预售套餐',
            templatePrice: 259,
            points: 0,
            origin: 259,
            deal: 259,
            paidAmount: 59,
            paymentStatus: 'refunded',
            orderTime: '2026-09-07 13:42:00',
            claimDate: '2026-09-16',
            note: '已退款：顾客到店申请退款，已原路退回微信零钱',
            reviewer: '陈宇',
            servicePerson: '',
            store: '妮采专柜 · 渠道店',
            addr: '杭州市上城区延安路 98 号 湖滨银泰 in77 C 区 3F',
            contact: '陈静 · 店长',
            phone: '0571-8666 6666',
            tone: 'blue',
            products: [
                {
                    presaleType: 'product',
                    name: '清洁护理套装',
                    price: 259,
                    art: 'mask',
                    detailImages: [{ art: 'mask' }]
                }
            ]
        },
        {
            id: 4,
            state: 'unredeemed',
            code: 'YS2609090031',
            campaign: '焕肤护理预售',
            templateName: '399元预售套餐',
            templatePrice: 399,
            points: 20,
            origin: 399,
            deal: 399,
            paidAmount: 99,
            paymentStatus: 'paid',
            orderTime: '2026-09-09 09:36:00',
            claimDate: '2026-09-15',
            note: SHOP_INTRO,
            reviewer: '',
            servicePerson: '高宇',
            store: '妮采专柜 · 河西店',
            addr: '杭州市江干区富春路 701 号 万象城 2F',
            contact: '王莉 · 店长',
            phone: '0571-8888 8888',
            tone: 'blue',
            products: [
                {
                    presaleType: 'project',
                    projectKind: 'service',
                    name: '焕肤护理',
                    price: 399,
                    serviceCount: 3,
                    serviceDuration: 45,
                    serviceIntervalDays: 7,
                    validDays: 60,
                    art: 'mask',
                    detailImages: [{ art: 'mask' }, { art: 'lipstick' }]
                }
            ]
        },
        {
            id: 5,
            state: 'redeemed',
            code: 'YS2611240021',
            campaign: '冬季护理套装预售',
            templateName: '99元预售套餐',
            templatePrice: 698,
            points: 20,
            origin: 698,
            deal: 99,
            paidAmount: 99,
            paymentStatus: 'paid',
            orderTime: '2026-11-24 10:05:00',
            claimDate: '2026-11-24',
            note: '预售订单到店核销；凭编码向店员出示即可完成领取。',
            reviewer: '周店长',
            servicePerson: '王强',
            store: '妮采专柜 · 河西店',
            addr: '杭州市江干区富春路 701 号 万象城 2F',
            contact: '王莉 · 店长',
            phone: '0571-8888 8888',
            tone: 'green',
            products: [
                {
                    presaleType: 'project',
                    projectKind: 'technical',
                    name: '半永久纹眉',
                    price: 698,
                    operationDuration: 90,
                    art: 'lipstick',
                    detailImages: [{ art: 'lipstick' }, { art: 'mask' }]
                }
            ]
        }
    ];

    var TYPE_FILTER_LABELS = {
        all: '全部',
        product: '产品预售',
        service: '服务项目',
        technical: '技术项目'
    };

    /**
     * @param {object} product
     * @returns {'product'|'service'|'technical'}
     */
    function itemKind(product) {
        if (!product || product.presaleType !== 'project') return 'product';
        return product.projectKind === 'technical' ? 'technical' : 'service';
    }

    /**
     * @param {object} record
     * @returns {'product'|'project'|'mixed'}
     */
    function planPresaleKind(record) {
        const list = record && Array.isArray(record.products) ? record.products : [];
        let hasProduct = false;
        let hasProject = false;
        for (let i = 0; i < list.length; i++) {
            if (list[i].presaleType === 'project') hasProject = true;
            else hasProduct = true;
        }
        if (hasProduct && hasProject) return 'mixed';
        if (hasProject) return 'project';
        return 'product';
    }

    /**
     * @param {object} record
     * @returns {string}
     */
    function planTypeLabel(record) {
        const kind = planPresaleKind(record);
        if (kind === 'mixed') return '混合预售';
        if (kind === 'project') return '项目预售';
        return '产品预售';
    }

    /**
     * @param {object[]} records
     * @returns {Array<'all'|'product'|'service'|'technical'>}
     */
    function typeFilterOptions(records) {
        const seen = { product: false, service: false, technical: false };
        (records || []).forEach(function (record) {
            (record.products || []).forEach(function (product) {
                seen[itemKind(product)] = true;
            });
        });
        const options = ['all'];
        if (seen.product) options.push('product');
        if (seen.service) options.push('service');
        if (seen.technical) options.push('technical');
        return options;
    }

    function clone(records) {
        return JSON.parse(JSON.stringify(records));
    }

    function dayOf(time) {
        return time ? String(time).split(' ')[0] : '';
    }

    function matchesType(record, typeFilter) {
        const filter = typeFilter || 'all';
        if (filter === 'all') return true;
        const list = record.products || [];
        for (let i = 0; i < list.length; i++) {
            if (itemKind(list[i]) === filter) return true;
        }
        return false;
    }

    function matches(record, filters) {
        const state = filters.state || 'all';
        const keyword = (filters.keyword || '').trim().toLowerCase();
        const date = filters.date || '';
        const mode = filters.mode || 'day';
        if (state !== 'all' && record.state !== state) return false;
        if (!matchesType(record, filters.typeFilter)) return false;
        if (keyword) {
            const productNames = (record.products || []).map(function (p) { return p.name; }).join(' ');
            const hay = [
                record.campaign,
                record.templateName,
                record.code,
                record.note,
                record.store,
                record.reviewer,
                record.servicePerson,
                productNames
            ].join(' ').toLowerCase();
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

    return {
        INITIAL: INITIAL,
        TYPE_FILTER_LABELS: TYPE_FILTER_LABELS,
        clone: clone,
        matches: matches,
        query: query,
        itemKind: itemKind,
        planPresaleKind: planPresaleKind,
        planTypeLabel: planTypeLabel,
        typeFilterOptions: typeFilterOptions
    };
});
