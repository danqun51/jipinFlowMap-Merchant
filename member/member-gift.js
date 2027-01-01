/** 领取礼品记录：只放本页文案与规则，交互由 member-record-page.js 统一处理 */
window.MemberRecordPage.boot({
    rootId: 'pageGift',
    tag: '[GIFT_RECORD]',
    data: window.MemberGiftData,
    view: window.MemberGiftView,
    nameOf: function (record) { return record.giftName; },
    storeTips: {
        pending: '到店刷脸核销，门店核销后即可领取',
        rejected: '该记录核销失败，无法领取礼品'
    },
    shareText: function (record) {
        return '我在妮采会员中心免费领到了「' + record.giftName + '」，会员到店即可领取，快来看看！';
    },
    shell: {
        title: '领取礼品记录',
        searchPlaceholder: '搜索礼品、编号、审核人或服务人员',
        tabs: [['all', '全部'], ['pending', '待核销'], ['passed', '已核销'], ['rejected', '核销失败']],
        summary: [['orders', '领取订单数量'], ['verified', '已核销']],
        emptyTitle: '这里还没有领取记录',
        emptyText: '换个状态看看，或去首页免费领取礼品',
        detailTitle: '礼品详情',
        storeTitle: '领取门店',
        rulesTitle: '领取须知',
        rulesSub: '妮采会员中心 · 领取礼品记录说明',
        rules: [
            '本月可领取的礼品以页面展示为准。礼品分大、中、小三档，数量有限，领完即止。',
            '领取后请在领取时间内到店刷脸核销，状态分为「待核销」「已核销」「核销失败」；失败会显示原因。',
            '审核人：门店处理本次核销的人员；服务人员：引导你扫码、为你服务的店员。审核人核销后记为「已核销」，积分奖励同步到账。',
            '每位会员可领取次数以门店活动设置为准；查询或投诉时请提供编号。'
        ]
    }
});
