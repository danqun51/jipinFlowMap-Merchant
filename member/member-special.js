/** 我的特价记录：只放本页文案与规则，交互由 member-record-page.js 统一处理 */
window.MemberRecordPage.boot({
    rootId: 'pageSpecial',
    tag: '[SPECIAL_RECORD]',
    data: window.MemberSpecialData,
    view: window.MemberSpecialView,
    nameOf: function (record) { return record.itemName; },
    storeTips: {
        pending: '门店审核通过后才能到店使用',
        rejected: '该订单已退款，无需到店'
    },
    shareText: function (record) {
        return '妮采特价：「' + record.itemName + '」原价 ¥' + record.origin + '，特价只要 ¥' + record.special + '，快来看看！';
    },
    shell: {
        title: '我的特价记录',
        searchPlaceholder: '搜索名称、编号或服务人员',
        tabs: [['all', '全部'], ['wait', '未到店'], ['expired', '已过期'], ['done', '交易成功'], ['refund', '已退款']],
        kinds: [['all', '全部特价', '全部'], ['goods', '特价优惠产品', '特价产品'], ['service', '特价服务项目', '服务项目'], ['tech', '特价技术项目', '技术项目']],
        summary: [['spent', '特价消费总计'], ['orders', '特价订单数量']],
        emptyTitle: '这里还没有特价记录',
        emptyText: '换个状态看看，或去首页参与特价',
        detailTitle: '特价详情',
        storeTitle: '使用门店',
        rulesTitle: '特价须知',
        rulesSub: '妮采会员中心 · 特价记录说明',
        rules: [
            '特价分特价产品、服务项目、技术项目三类，可在搜索框左侧切换；下单即按特价付款，门店审核通过后到店刷脸核销使用。',
            '状态分为「未到店」「已过期」「交易成功」「已退款」；门店审核期间显示「待核销」，通过后即可到店使用。',
            '退款会原路退回并写明退款说明，包括：客户主动申请、门店无法提供、过期未到店、超时未处理系统自动退款。',
            '右上角显示到店情况：未到店 / 已过期 / 交易成功；服务项目按次服务，显示已服务次数，全部服务完即「交易成功」，过了领取时间未用完即「已过期」。',
            '审核人：处理本次审核的门店人员；服务人员：为你服务、引导你下单的店员。查询或投诉时请提供编号。'
        ]
    }
});
