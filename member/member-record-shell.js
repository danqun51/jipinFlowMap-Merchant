(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MemberRecordShell = api;
})(typeof window === 'object' ? window : globalThis, function () {
    'use strict';

    /**
     * 记录类页面骨架：头部 / 搜索 / 状态标签 / 日期筛选 / 统计 / 列表 / 详情页 / 各弹层。
     * 元素用 data-role 标识，由 member-record-page.js 统一绑定，页面只需提供文案配置。
     */

    const BACK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
    const SEARCH = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>';
    const CAL = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.8h17M8.2 3.2v3.6M15.8 3.2v3.6"/></svg>';
    const CHEV = '<svg class="dp-chev" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    const EMPTY = '<svg width="46" height="46" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 24h44v26a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V24z"/><path d="M8 18h48v6H8zM32 18v36"/></svg>';
    const PIN = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color:#c74d66"><path d="M12 21s6.5-5.8 6.5-10.5A6.5 6.5 0 0 0 5.5 10.5C5.5 15.2 12 21 12 21z"/><circle cx="12" cy="10.3" r="2.3"/></svg>';
    const ROW_ICONS = {
        addr: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
        contact: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c0-3.3 3.1-6 7-6s7 2.7 7 6"/>',
        hours: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
        phone: '<path d="M4 5.5c0-1 .8-1.8 1.8-1.8h2.3c.8 0 1.5.5 1.7 1.3l.8 2.6c.2.7-.1 1.4-.7 1.8l-1.2.8a12 12 0 0 0 5.1 5.1l.8-1.2c.4-.6 1.1-.9 1.8-.7l2.6.8c.8.2 1.3.9 1.3 1.7v2.3c0 1-.8 1.8-1.8 1.8C10.3 21 3 13.7 3 7.3z"/>'
    };

    function storeRow(icon, role, text) {
        return '<div class="store-row"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            ROW_ICONS[icon] + '</svg><span' + (role ? ' data-role="' + role + '"' : '') + '>' + text + '</span></div>';
    }

    function sheet(role, title, body) {
        return '<dialog data-role="' + role + '" aria-label="' + title + '"><div class="sheet">' +
            '<div class="sheet-bar" aria-hidden="true"></div><h3>' + title + '</h3>' + body + '</div></dialog>';
    }

    /** 搜索框左侧的分类下拉：kinds = [[key, 菜单文案, 按钮短名], ...]，第一项为「全部」 */
    function kindFilter(kinds) {
        if (!kinds) return '';
        const options = kinds.map(function (kind, i) {
            return '<button class="rec-kind-opt" type="button" role="menuitemradio" aria-checked="' + (i === 0) + '" data-kind="' + kind[0] + '" data-short="' + kind[2] + '">' +
                '<i class="rec-kind-dot is-' + kind[0] + '" aria-hidden="true"></i>' +
                '<span class="rec-kind-name">' + kind[1] + '</span>' +
                '<b class="rec-kind-count" data-role="kindCount-' + kind[0] + '">0</b>' +
                '<span class="rec-kind-check" aria-hidden="true">' + (i === 0 ? '✓' : '') + '</span></button>';
        }).join('');
        return '<div class="rec-kind-filter">' +
            '<button class="rec-kind-trigger" type="button" data-action="kindMenu" aria-haspopup="menu" aria-expanded="false">' +
            '<span data-role="kindText">' + kinds[0][2] + '</span>' + CHEV + '</button>' +
            '<div class="rec-kind-menu" data-role="kindMenu" role="menu" aria-label="按类型筛选" hidden>' + options + '</div></div>';
    }

    function panel(cfg) {
        const tabs = cfg.tabs.map(function (tab, i) {
            return '<button class="tab" role="tab" type="button" aria-selected="' + (i === 0) + '" data-filter="' + tab[0] + '">' + tab[1] + '</button>';
        }).join('');
        const sums = cfg.summary.map(function (item) {
            return '<p><span>' + item[1] + '：</span><b data-role="sum-' + item[0] + '">0</b></p>';
        }).join('');
        return '<section class="panel" aria-label="搜索与筛选">' +
            '<div class="search' + (cfg.kinds ? ' has-kind' : '') + '">' + kindFilter(cfg.kinds) + SEARCH +
            '<input data-role="q" type="search" placeholder="' + cfg.searchPlaceholder + '" aria-label="' + cfg.searchPlaceholder + '" autocomplete="off">' +
            '<button class="clear" type="button" data-role="clear" aria-label="清空搜索">×</button></div>' +
            '<div class="tabs" role="tablist" aria-label="按状态筛选">' + tabs + '</div>' +
            '<div class="filter-row"><div class="fr-left"><span class="fr-label">时间筛选</span>' +
            '<button class="date-pick" type="button" data-role="datePick" aria-label="按日期筛选">' + CAL + '<span data-role="dateText">请选择年、月、日</span>' + CHEV + '</button>' +
            '<button class="date-clear" type="button" data-role="dateClear" aria-label="清除日期">×</button></div></div>' +
            '<div class="rec-sum">' + sums + '</div>' +
            '</section>';
    }

    function dialogs(cfg) {
        const rules = cfg.rules.map(function (rule) { return '<li>' + rule + '</li>'; }).join('');
        return sheet('qrDlg', '核销二维码',
            '<p class="sub" data-role="qrName">—</p><div class="rec-qr-img" data-role="qrImg"></div>' +
            '<p class="rec-qr-code">编号 <b data-role="qrCode">—</b></p><p class="rec-qr-store" data-role="qrStore">—</p>' +
            '<div class="sheet-actions"><button class="btn-solid" type="button" data-action="saveQr">保存二维码</button>' +
            '<button class="btn-plain" type="button" data-close>关闭</button></div>').replace('<div class="sheet">', '<div class="sheet rec-qr">') +
            sheet('storeDlg', cfg.storeTitle,
                '<p class="sub">到店后报手机号刷脸核销</p><div class="store-card">' +
                '<p class="nm">' + PIN + '<span data-role="storeName">—</span></p>' +
                storeRow('addr', 'storeAddr', '—') + storeRow('contact', 'storeContact', '—') +
                storeRow('hours', '', '每日 10:00 – 22:00') + storeRow('phone', 'storePhone', '—') +
                '</div><p class="store-tip" data-role="storeTip" role="status" hidden></p>' +
                '<div class="sheet-actions"><button class="btn-solid" type="button" data-action="map">打开地图导航</button>' +
                '<button class="btn-plain" type="button" data-close>关闭</button></div>') +
            '<dialog data-role="listDlg" aria-label="记录列表"><div class="sheet">' +
            '<div class="sheet-bar" aria-hidden="true"></div><h3 data-role="listTitle">—</h3><p class="sub" data-role="listSub"></p>' +
            '<div class="rec-list" data-role="listBody"></div>' +
            '<div class="sheet-actions"><button class="btn-solid" type="button" data-close>知道了</button></div></div></dialog>' +
            sheet('rulesDlg', cfg.rulesTitle,
                '<p class="sub">' + cfg.rulesSub + '</p><ol class="rule-list">' + rules + '</ol>' +
                '<div class="sheet-actions"><button class="btn-solid" type="button" data-close>知道了</button></div>') +
            '<dialog data-role="dateDlg" aria-label="设置时间"><div class="picker">' +
            '<div class="picker-bar"><h3 class="pk-title">设置时间</h3><button class="pk-x" type="button" data-close aria-label="关闭">×</button></div>' +
            '<div class="pk-mode" role="tablist" aria-label="筛选方式">' +
            '<button type="button" role="tab" data-mode="year" aria-selected="false">按年</button>' +
            '<button type="button" role="tab" data-mode="month" aria-selected="false">按月</button>' +
            '<button type="button" role="tab" data-mode="day" aria-selected="true">按日</button></div>' +
            '<div class="picker-body" data-mode="day"><ul class="pk-col" aria-label="年"></ul><ul class="pk-col" aria-label="月"></ul><ul class="pk-col" aria-label="日"></ul><div class="pk-mask" aria-hidden="true"></div></div>' +
            '<p class="pk-sel">已选：<b>—</b></p>' +
            '<div class="pk-actions"><button class="pk-btn" type="button" data-pk="clear">清除</button>' +
            '<button class="pk-btn" type="button" data-close>取消</button>' +
            '<button class="pk-btn primary" type="button" data-pk="ok">设置</button></div></div></dialog>';
    }

    /**
     * @param {{title, searchPlaceholder, tabs, summary, emptyTitle, emptyText, detailTitle, storeTitle, rulesTitle, rulesSub, rules}} cfg
     */
    function render(cfg) {
        return '<div class="app">' +
            '<header class="hero"><div class="nav">' +
            '<button class="nav-back" type="button" data-action="back" aria-label="返回">' + BACK + '</button>' +
            '<h1>' + cfg.title + '</h1>' +
            '<button class="nav-rule" type="button" data-action="rule">规则说明</button></div></header>' +
            panel(cfg) +
            '<main class="list" data-role="list"></main>' +
            '<div class="empty" data-role="empty" role="status">' + EMPTY + '<strong>' + cfg.emptyTitle + '</strong><span>' + cfg.emptyText + '</span></div>' +
            '<div class="page" data-role="detailPage" aria-hidden="true" aria-label="' + cfg.detailTitle + '">' +
            '<header class="page-nav"><button class="page-back" type="button" data-action="closeDetail" aria-label="返回">' + BACK + '</button>' +
            '<h2 class="page-title">' + cfg.detailTitle + '</h2></header>' +
            '<div class="page-body" data-role="detailBody"></div></div>' +
            '</div>' +
            '<div class="lot-toast" data-role="toast" role="status" aria-live="polite"></div>' +
            dialogs(cfg);
    }

    return { render: render };
});
