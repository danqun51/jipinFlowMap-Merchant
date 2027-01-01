(function (root, factory) {
    const api = factory(root.MemberLotteryAssets || {});
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MemberRecordKit = api;
})(typeof window === 'object' ? window : globalThis, function (assets) {
    'use strict';

    /**
     * 记录类页面（领取礼品记录、特价记录……）共用的视图积木与页面骨架。
     * 样式复用 member-presale.css（作用域 .rec-page）+ member-record.css。
     */

    const ICON = {
        copy: assets.ICON_COPY || '',
        share: assets.ICON_SHARE || '',
        nav: assets.ICON_NAV || '',
        chev: assets.ICON_CHEV || '',
        qr: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2"/></svg>',
        chevDown: '<svg class="pdesc-toggle__chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
        back: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>'
    };
    const CHIP_SVG = assets.CHIP_SVG || {};
    const NOTE_CARD_CHARS = 25;

    function money(value) {
        const number = Number(value);
        return isFinite(number) ? number.toFixed(2) : '0.00';
    }

    function clipNote(text) {
        const raw = String(text == null ? '' : text);
        return raw.length <= NOTE_CARD_CHARS ? raw : raw.slice(0, NOTE_CARD_CHARS) + '…';
    }

    /** chip 样式类：review 黄 / audited 红 / dead 灰 / rejected 紫 */
    function chip(cls, label) {
        return '<span class="chip ' + cls + '">' + (CHIP_SVG[cls] || '') + label + '</span>';
    }

    function line(label, value, strong) {
        return '<p class="info-line' + (strong ? ' strong' : '') + '"><span class="k">' + label + '</span><span class="v">' + value + '</span></p>';
    }

    function muted(text) {
        return '<span class="muted">' + text + '</span>';
    }

    function codeButton(code) {
        return '<button class="head-code" type="button" data-copy="' + code + '"><span class="k">编号</span><span class="v">' + code + '</span>' + ICON.copy + '</button>';
    }

    /** 卡片 / 详情头部：左侧编号，右侧状态标签（对齐预售 card-head__right 结构） */
    function head(cls, record, rightHTML) {
        return '<div class="' + cls + '">' + codeButton(record.code) + '<div class="card-head__right">' + rightHTML + '</div></div>';
    }

    /** 缩略图；tag = [类型 key, 文案] 时在图片底部加一条类型色带 */
    function thumb(record, tag) {
        const green = record.tone === 'green';
        const svg = green ? assets.CARD_SVG_GREEN : assets.CARD_SVG_BLUE;
        const band = tag ? '<span class="rec-thumb-tag is-' + tag[0] + '">' + tag[1] + '</span>' : '';
        return '<div class="thumb' + (green ? ' green' : '') + '">' + (svg || '') + band + '</div>';
    }

    /** 商品块：缩略图 + 名称 + 价格行；withMore 时右侧带「更多详情」；tag 见 thumb */
    /** showQr：价格行右侧放「二维码」小链接（核销码低频使用，不占主按钮与头部） */
    function product(record, name, pricesHTML, withMore, tag, showQr) {
        const qr = '';   // 12-09 客户：门店后台是刷脸核销，不需要核销二维码 → 记录里不再放「二维码」入口（showQr 参数保留不用）
        return '<div class="product">' + thumb(record, tag) +
            '<div class="pinfo"><h3 class="pname">' + name + '</h3><p class="prices">' + pricesHTML + qr + '</p></div>' +
            (withMore ? '<button class="prod-more" type="button" data-action="detail" data-id="' + record.id + '">更多详情' + ICON.chev + '</button>' : '') +
            '</div>';
    }

    /** 2×2 数据格：items = [[标签, 值], ...] */
    function stats(items) {
        return '<dl class="data-row rec-stats' + (items.length === 3 ? ' rec-stats--3' : '') + '">' + items.map(function (item) {
            return '<div class="data-item"><dt>' + item[0] + '</dt><dd>' + item[1] + '</dd></div>';
        }).join('') + '</dl>';
    }

    /** 详情说明：默认一行，溢出时由控制器显示「更多」 */
    function noteDetail(note) {
        return '<div class="pdesc-box" data-open="0">' +
            '<p class="pdesc">' + String(note == null ? '' : note) + '</p>' +
            '<button class="pdesc-toggle" type="button" data-action="toggleNote" hidden>' +
            '<span class="pdesc-toggle__label">更多</span>' + ICON.chevDown + '</button>' +
            '</div>';
    }

    /** 底部按钮固定「分享好友」+「导航到店」；核销二维码很少用，收在头部编号旁的小链接（见 head） */
    function actions(record) {
        return '<div class="actions"><div class="act-row">' +
            '<button class="btn btn-share" type="button" data-action="share" data-id="' + record.id + '">' + ICON.share + '分享好友</button>' +
            '<button class="btn btn-nav" type="button" data-action="nav" data-id="' + record.id + '">' + ICON.nav + '导航到店</button>' +
            '</div></div>';
    }

    /** 详情页门店区：门店 / 地址 / 联系人 / 电话；导航统一走底部「导航到店」 */
    function storeSection(record, title) {
        return '<section class="d-sec">' +
            '<h3 class="sec-t">' + (title || '领取门店') + '</h3>' +
            '<div class="info-list">' +
            line('门店', record.store) +
            line('地址', record.addr || '—') +
            line('联系人', record.contact || '—') +
            line('电话', record.phone || '—') +
            '</div></section>';
    }

    /** 演示用核销码：按编号生成固定点阵，非真实二维码 */
    function qrSvg(code) {
        const size = 21;
        let seed = 0;
        for (let i = 0; i < code.length; i++) seed = (seed * 31 + code.charCodeAt(i)) >>> 0;
        function inFinder(x, y) {
            return (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);
        }
        function finderOn(x, y) {
            const fx = x >= size - 7 ? x - (size - 7) : x;
            const fy = y >= size - 7 ? y - (size - 7) : y;
            return fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4);
        }
        let rects = '';
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                let on;
                if (inFinder(x, y)) on = finderOn(x, y);
                else {
                    seed = (seed * 1103515245 + 12345) >>> 0;
                    on = (seed >>> 16) % 2 === 0;
                }
                if (on) rects += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
            }
        }
        return '<svg viewBox="-1 -1 23 23" shape-rendering="crispEdges" aria-hidden="true"><rect x="-1" y="-1" width="23" height="23" fill="#fff"/><g fill="#241a1e">' + rects + '</g></svg>';
    }

    return {
        ICON: ICON,
        NOTE_CARD_CHARS: NOTE_CARD_CHARS,
        money: money,
        clipNote: clipNote,
        chip: chip,
        line: line,
        muted: muted,
        codeButton: codeButton,
        head: head,
        thumb: thumb,
        product: product,
        stats: stats,
        noteDetail: noteDetail,
        actions: actions,
        storeSection: storeSection,
        qrSvg: qrSvg
    };
});
