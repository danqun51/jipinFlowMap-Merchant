(function (root, factory) {
    const node = typeof module === 'object' && module.exports;
    const api = factory(
        node ? require('./member-gift-data.js') : root.MemberGiftData,
        node ? require('./member-record-kit.js') : root.MemberRecordKit
    );
    if (node) module.exports = api;
    else root.MemberGiftView = api;
})(typeof window === 'object' ? window : globalThis, function (data, kit) {
    'use strict';

    /** 状态 → chip 样式类；核销失败沿用旧版「领取失败」的灰色标签 */
    const CHIP_CLASS = { pending: 'review', passed: 'audited', rejected: 'dead' };

    function chipKey(record) {
        return [CHIP_CLASS[record.state] || 'review', data.STATE_LABEL[record.state] || '待核销'];
    }

    function chipOf(record) {
        const item = chipKey(record);
        return kit.chip(item[0], item[1]);
    }

    function validOf(record) {
        return record.validFrom + ' 至 ' + record.validTo;
    }

    function auditorOf(record) {
        return record.auditor || kit.muted('待门店核销');
    }

    function productOf(record, withMore) {
        const prices = '<span class="origin">原价 ¥' + kit.money(record.origin) + '</span><span class="free">领取价 ¥' + kit.money(record.deal) + '</span>';
        return kit.product(record, record.giftName, prices, withMore, null, record.state === 'pending');
    }

    /** 数据格：积分 / 领取次数（佣金、名额客户已下架） */
    function statsOf(record) {
        return kit.stats([['积分', record.points], ['领取次数', record.claimCount]]);
    }

    function failLine(record) {
        return record.state === 'rejected' ? kit.line('失败原因', record.rejectReason || '—') : '';
    }

    /** 列表卡片：审核人、服务人员只在详情显示 */
    function card(record) {
        return '<article class="card" data-state="' + record.state + '" data-id="' + record.id + '">' +
            kit.head('card-head', record, chipOf(record)) +
            '<div class="c-block c-prod">' + productOf(record, true) + '<p class="pdesc">' + kit.clipNote(record.note) + '</p></div>' +
            statsOf(record) +
            '<div class="info-list">' +
            failLine(record) +
            kit.line('下单时间', record.orderTime, true) +
            kit.line('领取时间', validOf(record), true) +
            '</div>' +
            kit.actions(record) +
            '</article>';
    }

    function detail(record) {
        return '<section class="d-sec d-hero">' +
            kit.head('d-head', record, chipOf(record)) +
            '<div class="c-block c-prod">' + productOf(record, false) + kit.noteDetail(record.note) + '</div>' +
            statsOf(record) +
            '</section>' +
            '<section class="d-sec"><h3 class="sec-t">活动信息</h3><div class="info-list">' +
            '<p class="info-line"><span class="k">所属订单</span><span class="v">'+(record.code||record.id)+'</span></p>'+
            '<p class="info-line"><span class="k">活动收银订单</span><span class="v">'+(record.checkoutNo||'未参与')+'</span></p>'+
            kit.line('活动名称', record.campaign) +
            kit.line('礼品档位', data.TIER_LABEL[record.tier] || '—') +
            kit.line('领取入口', record.entry) +
            kit.line('审核人', auditorOf(record)) +
            kit.line('服务人员', record.servicePerson || '—') +
            failLine(record) +
            kit.line('下单时间', record.orderTime, true) +
            kit.line('领取时间', validOf(record), true) +
            kit.line('核销时间', record.auditTime || kit.muted('待门店核销'), true) +
            '</div></section>' +
            kit.storeSection(record, '领取门店') +
            (globalThis.ServiceReview?.card(record.code || record.id,record.servicePerson)||'') +
            '<section class="d-sec d-sec-act">' + kit.actions(record) + '</section>';
    }

    return { chipKey: chipKey, card: card, detail: detail };
});
