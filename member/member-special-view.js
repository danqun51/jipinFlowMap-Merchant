(function (root, factory) {
    const node = typeof module === 'object' && module.exports;
    const api = factory(
        node ? require('./member-special-data.js') : root.MemberSpecialData,
        node ? require('./member-record-kit.js') : root.MemberRecordKit
    );
    if (node) module.exports = api;
    else root.MemberSpecialView = api;
})(typeof window === 'object' ? window : globalThis, function (data, kit) {
    'use strict';

    /** 左侧标签：门店审核进度（待核销 / 已通过）；已退款为终态不显示（用户端没有「拒绝」说法，只看右上角「已退款」） */
    function chipKey(record) {
        if (record.payStatus === 'refunded') return null;
        if (record.state === 'pending') return ['review', '待核销'];
        if (record.state === 'passed') return ['audited', '已通过'];
        return null;
    }

    /**
     * 右上角：到店进度（客户口径 未到店 / 已过期 / 交易成功）。
     * 已退款优先（客户主动 / 门店发起 / 过期后 / 系统自动均可能退款）；服务项目用了一部分显示「已服务 3/6」。
     */
    function progressKey(record) {
        const status = data.statusOf(record);
        if (status === 'refund') return ['refund', '已退款'];
        if (status === 'done') return ['done', '交易成功'];
        if (status === 'expired') return ['expired', '已过期'];
        if (record.kind === 'service' && (record.used || []).length) return ['using', '已服务 ' + record.used.length + '/' + record.times];
        return ['wait', '未到店'];
    }

    function chipOf(record) {
        const item = chipKey(record);
        return item ? kit.chip(item[0], item[1]) : '';
    }

    /** 通过、未退款、未用完、未过期 → 编号旁显示「二维码」 */
    function canVerify(record) {
        return record.state === 'passed' && record.payStatus !== 'refunded' && !data.isDone(record) && !data.isExpired(record);
    }

    function progressTag(record) {
        const item = progressKey(record);
        return '<span class="rec-progress is-' + item[0] + '">' + item[1] + '</span>';
    }

    function productOf(record, withMore) {
        const prices = '<span class="origin">¥' + kit.money(record.origin) + '</span><span class="free">¥' + kit.money(record.special) + '</span>';
        return kit.product(record, record.itemName, prices, withMore, [record.kind, data.KIND_LABEL[record.kind]], canVerify(record));
    }

    /** 数据格只放各类特价都通用的积分、折扣；次数 / 时长等因项目而异，放在「项目信息」 */
    function statsOf(record) {
        return kit.stats([['积分', record.points], ['折扣', data.discountOf(record)]]);
    }

    /** 已退款：领取时间作废，原区间划掉 + 「已失效」，比写「无」好看且看得出原来有过 */
    function effectOf(record) {
        const range = record.effectFrom + ' 至 ' + record.effectTo;
        if (record.payStatus !== 'refunded') return range;
        return '<s class="rec-void">' + range + '</s><span class="rec-void-tag">已失效</span>';
    }

    function auditorOf(record) {
        if (record.systemRejected) return '系统自动处理';
        return record.auditor || kit.muted('待门店审核');
    }

    /** 退款说明 / 退款时间：仅已退款显示（谁发起 + 具体原因，不无故退款）；说明归说明类，时间归时间类 */
    function refundReasonLine(record) {
        return record.payStatus === 'refunded' ? kit.line('退款说明', record.refundReason || '—') : '';
    }

    function refundTimeLine(record) {
        return record.payStatus === 'refunded' ? kit.line('退款时间', record.refundTime || '—', true) : '';
    }

    /** 列表卡片只留关键信息；审核人、服务人员、用量放详情页 */
    function card(record) {
        return '<article class="card" data-state="' + record.state + '" data-id="' + record.id + '">' +
            kit.head('card-head', record, chipOf(record) + progressTag(record)) +
            '<div class="c-block c-prod">' + productOf(record, true) + '<p class="pdesc">' + kit.clipNote(record.note) + '</p></div>' +
            statsOf(record) +
            '<div class="info-list">' +
            refundReasonLine(record) +
            kit.line('下单时间', record.orderTime, true) +
            kit.line('领取时间', effectOf(record), true) +
            '</div>' +
            kit.actions(record) +
            '</article>';
    }

    /** 项目信息：服务项目给出次数规则与逐次服务记录；技术项目给出操作时长 */
    /** 服务项目次数：进度条 + 已用/共几次；服务记录只露最近一次，全部放底部弹层（次数再多也只占两行） */
    function usageSummary(record) {
        const used = record.used || [];
        const pct = Math.round(used.length / record.times * 100);
        const bar = '<span class="rec-usage"><span class="rec-usage-bar"><i style="width:' + pct + '%"></i></span>' +
            '<span class="rec-usage-text">已服务 <b>' + used.length + '</b> / 共 ' + record.times + ' 次</span></span>';
        const last = used[used.length - 1];
        const recent = last
            ? '<span class="rec-recent">' + last.time + ' · ' + last.person +
              '<button class="rec-more" type="button" data-action="list" data-id="' + record.id + '">全部 ' + used.length + ' 次 ›</button></span>'
            : kit.muted('暂无');
        return kit.line('服务次数', bar) + kit.line('最近服务', recent, true);
    }

    /** 全部服务记录弹层：倒序，一行一条 */
    function listSheet(record) {
        const used = (record.used || []).slice();
        const rows = used.map(function (use, i) {
            return '<p class="rec-list-row"><span class="n">第 ' + (i + 1) + ' 次</span><span class="t">' + use.time + '</span><span class="p">' + use.person + '</span></p>';
        }).reverse().join('');
        return {
            title: '服务记录',
            sub: record.itemName + ' · 已服务 ' + used.length + ' / 共 ' + record.times + ' 次',
            html: rows || '<p class="rec-list-empty">暂无服务记录</p>'
        };
    }

    /** 已退款的单子项目已不存在，不再展示时长 / 次数 / 完成时间 */
    function projectSection(record) {
        if (record.kind === 'goods' || record.payStatus === 'refunded') return '';
        let rows = kit.line('项目类型', data.KIND_LABEL[record.kind]);
        if (record.kind === 'tech') {
            rows += kit.line('操作时长', record.minutes + ' 分钟') +
                kit.line('完成时间', record.doneTime || kit.muted('待到店操作'), true);
        } else {
            rows += usageSummary(record) +
                kit.line('单次时长', record.minutes + ' 分钟') +
                kit.line('服务间隔', record.intervalDays ? record.intervalDays + ' 天' : '不限') +
                kit.line('有效时长', record.validDays + ' 天 · 截止 ' + record.effectTo, true);
        }
        return '<section class="d-sec"><h3 class="sec-t">项目信息</h3><div class="info-list">' + rows + '</div></section>';
    }

    function detail(record) {
        return '<section class="d-sec d-hero">' +
            kit.head('d-head', record, chipOf(record) + progressTag(record)) +
            '<div class="c-block c-prod">' + productOf(record, false) + kit.noteDetail(record.note) + '</div>' +
            statsOf(record) +
            '</section>' +
            '<section class="d-sec"><h3 class="sec-t">活动信息</h3><div class="info-list">' +
            '<p class="info-line"><span class="k">所属订单</span><span class="v">'+(record.code||record.id)+'</span></p>'+
            '<p class="info-line"><span class="k">活动收银订单</span><span class="v">'+(record.checkoutNo||'未参与')+'</span></p>'+
            kit.line('特价类型', data.TYPE_LABEL[record.kind]) +
            kit.line('活动名称', record.campaign) +
            kit.line('领取入口', record.entry) +
            kit.line('付款金额', record.payStatus === 'refunded' ? '¥' + kit.money(record.special) + '（已原路退回）' : '¥' + kit.money(record.special)) +
            kit.line('审核人', auditorOf(record)) +
            kit.line('服务人员', record.servicePerson || '—') +
            refundReasonLine(record) +
            kit.line('下单时间', record.orderTime, true) +
            kit.line('审核时间', record.auditTime || kit.muted('待门店审核'), true) +
            kit.line('领取时间', effectOf(record), true) +
            (record.kind === 'goods' && record.payStatus !== 'refunded' ? kit.line('核销时间', record.doneTime || kit.muted(record.state === 'passed' ? '待到店领取' : '—'), true) : '') +
            refundTimeLine(record) +
            '</div></section>' +
            projectSection(record) +
            kit.storeSection(record, '使用门店') +
            (globalThis.ServiceReview?.card(record.code || record.id,record.servicePerson)||'') +
            '<section class="d-sec d-sec-act">' + kit.actions(record) + '</section>';
    }

    return { chipKey: chipKey, progressKey: progressKey, canVerify: canVerify, listSheet: listSheet, card: card, detail: detail };
});
