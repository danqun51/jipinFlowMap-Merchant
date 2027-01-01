(function (root, factory) {
    const api = factory(
        typeof require === 'function'
            ? (function () {
                try { return require('./member-presale-data.js'); } catch (e) { return null; }
            })()
            : null
    );
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MemberPresaleView = api;
})(typeof window === 'object' ? window : globalThis, function (dataApi) {
    'use strict';

    const assets = (typeof window === 'object' && window.MemberLotteryAssets) ? window.MemberLotteryAssets : {};
    const data = dataApi || (typeof window === 'object' ? window.MemberPresaleData : null) || {};
    const ICON_COPY = assets.ICON_COPY || '';
    const ICON_SHARE = assets.ICON_SHARE || '';
    const ICON_NAV = assets.ICON_NAV || '';
    const ICON_CHEV = assets.ICON_CHEV || '';
    const CHIP_SVG = assets.CHIP_SVG || {};

    const STATE_MAP = {
        unredeemed: ['review', '未核销'],
        redeemed: ['audited', '已核销'],
        refunded: ['rejected', '已退款']
    };

    const NOTE_CARD_CHARS = 25;
    const ICON_CHEV_DOWN = '<svg class="pdesc-toggle__chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    const ICON_CHEV_RIGHT = '<svg class="ps-item__chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

    const ART_LIPSTICK = '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="psGold" x2="1" y2="1"><stop stop-color="#ffe69a"/><stop offset=".45" stop-color="#b87721"/><stop offset=".75" stop-color="#f6c65e"/><stop offset="1" stop-color="#8a5118"/></linearGradient><linearGradient id="psRed" x2="0" y2="1"><stop stop-color="#fb564c"/><stop offset="1" stop-color="#c50e20"/></linearGradient></defs><rect width="100" height="100" fill="#21161a"/><path d="M0 10h100v8H0zm0 73h100v9H0z" fill="#5e3137"/><rect x="22" y="49" width="53" height="22" rx="4" transform="rotate(-39 22 49)" fill="url(#psGold)"/><path d="M46 34 61 22q5-4 8 0l12 15-21 18z" fill="url(#psRed)"/><path d="m48 72 28-22 11 12-28 22z" fill="url(#psGold)"/><circle cx="16" cy="20" r="5" fill="#c4914c"/></svg>';
    const ART_MASK = '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="psSkin" x2="1" y2="1"><stop stop-color="#f4d8d1"/><stop offset="1" stop-color="#cda49c"/></linearGradient></defs><rect width="100" height="100" fill="#eadfdc"/><circle cx="50" cy="49" r="38" fill="#faf5f1"/><path d="M31 65c4-20 7-34 19-34s15 14 19 34c-4 11-13 17-19 17S35 76 31 65z" fill="url(#psSkin)"/><path d="M38 53q4-3 8 0m8 0q4-3 8 0M43 68q7 5 14 0" fill="none" stroke="#9a6968" stroke-width="2" stroke-linecap="round"/><path d="M25 49q25-32 50 0" fill="none" stroke="#fff" stroke-width="4" opacity=".8"/></svg>';

    function money(value) {
        const number = Number(value);
        if (!isFinite(number)) return '0.00';
        return number.toFixed(2);
    }

    function chipOf(state) {
        const item = STATE_MAP[state] || STATE_MAP.unredeemed;
        return '<span class="chip ' + item[0] + '">' + (CHIP_SVG[item[0]] || '') + item[1] + '</span>';
    }

    function dash(value) {
        const text = String(value == null ? '' : value).trim();
        return text || '—';
    }

    /**
     * 主图 / 详情图：有 imageData 用图，否则 art 占位。
     * @param {{ imageData?: string, art?: string }} item
     * @returns {string}
     */
    function artMarkup(item) {
        if (item && item.imageData) {
            return '<img src="' + item.imageData + '" alt="">';
        }
        if (item && item.art === 'lipstick') return ART_LIPSTICK;
        return ART_MASK;
    }

    /**
     * @param {object} product
     * @returns {'product'|'service'|'technical'}
     */
    function itemKind(product) {
        if (data.itemKind) return data.itemKind(product);
        if (!product || product.presaleType !== 'project') return 'product';
        return product.projectKind === 'technical' ? 'technical' : 'service';
    }

    /**
     * @param {object} product
     * @returns {string}
     */
    function itemTypeLabel(product) {
        const kind = itemKind(product);
        if (kind === 'technical') return '技术项目';
        if (kind === 'service') return '服务项目';
        return '产品预售';
    }

    /**
     * @param {string} presaleType
     * @returns {string}
     */
    function typeLabel(presaleType) {
        return presaleType === 'project' ? '项目预售' : '产品预售';
    }

    /**
     * @param {object} record
     * @returns {string}
     */
    function planTypeLabel(record) {
        if (data.planTypeLabel) return data.planTypeLabel(record);
        return typeLabel('product');
    }

    /**
     * @param {object} record
     * @returns {string}
     */
    function planTypeBadge(record) {
        /* 客户要求：直接写具体项目类型（产品预售 / 服务项目 / 技术项目），套餐含几类就显示几个 */
        const seen = {};
        const badges = (record.products || []).filter(function (p) {
            const k = itemKind(p);
            if (seen[k]) return false;
            seen[k] = true;
            return true;
        }).map(itemTypeBadge).join('');
        return '<span class="ps-kinds">' + (badges || '<span class="ps-type-badge ps-type-badge--product">' + planTypeLabel(record) + '</span>') + '</span>';
    }

    /**
     * @param {object} product
     * @returns {string}
     */
    function itemTypeBadge(product) {
        const kind = itemKind(product);
        return '<span class="ps-type-badge ps-type-badge--' + kind + '">' + itemTypeLabel(product) + '</span>';
    }

    function leadProduct(record) {
        const list = record && Array.isArray(record.products) ? record.products : [];
        return list[0] || null;
    }

    function thumbOf(record) {
        const lead = leadProduct(record);
        if (lead) {
            return '<div class="thumb thumb--art" aria-hidden="true">' + artMarkup(lead) + '</div>';
        }
        if (record.tone === 'green' && assets.CARD_SVG_GREEN) {
            return '<div class="thumb green" aria-hidden="true">' + assets.CARD_SVG_GREEN + '</div>';
        }
        if (assets.CARD_SVG_BLUE) {
            return '<div class="thumb" aria-hidden="true">' + assets.CARD_SVG_BLUE + '</div>';
        }
        return '<div class="thumb" aria-hidden="true"></div>';
    }

    function actionsOf(record) {
        return '<div class="actions"><div class="act-row">' +
            '<button class="btn btn-share" type="button" data-action="share" data-id="' + record.id + '">' + ICON_SHARE + '分享好友</button>' +
            '<button class="btn btn-nav" type="button" data-action="nav" data-id="' + record.id + '">' + ICON_NAV + '导航到店</button>' +
            '</div></div>';
    }

    function claimTimeOf(record) {
        if (record.state === 'refunded') {
            return '<span class="muted">已退款</span>';
        }
        if (record.state === 'redeemed' && record.claimDate) {
            return record.claimDate + '<span class="tag-done">已核销</span>';
        }
        return record.claimDate || '<span class="muted">—</span>';
    }

    function staffLines(record) {
        return '<p class="info-line"><span class="k">审核人员</span><span class="v">' + dash(record.reviewer) + '</span></p>' +
            '<p class="info-line"><span class="k">服务人员</span><span class="v">' + dash(record.servicePerson) + '</span></p>';
    }

    /**
     * @param {object} record
     * @returns {string}
     */
    function paymentStatusLabel(record) {
        if (record.paymentStatus === 'refunded' || record.state === 'refunded') return '已退款';
        return '已付款';
    }

    /**
     * @param {object} record
     * @returns {number}
     */
    function paidAmountOf(record) {
        if (record.paidAmount != null && record.paidAmount !== '') return Number(record.paidAmount);
        return Number(record.deal);
    }

    /**
     * 详情订单信息：付款状态 + 付款金额。
     * @param {object} record
     * @returns {string}
     */
    function paymentLines(record) {
        const status = paymentStatusLabel(record);
        const paidClass = status === '已付款' ? 'ps-pay-ok' : 'ps-pay-back';
        return '<p class="info-line strong"><span class="k">付款状态</span><span class="v"><span class="ps-pay-tag ' + paidClass + '">' + status + '</span></span></p>' +
            '<p class="info-line strong"><span class="k">付款金额</span><span class="v">¥' + money(paidAmountOf(record)) + '</span></p>';
    }

    /**
     * @param {string} text
     * @param {number} [max]
     * @returns {string}
     */
    function clipNote(text, max) {
        const limit = typeof max === 'number' ? max : NOTE_CARD_CHARS;
        const raw = String(text == null ? '' : text);
        if (raw.length <= limit) return raw;
        return raw.slice(0, limit) + '…';
    }

    function noteDetail(note) {
        const raw = String(note == null ? '' : note);
        return '<div class="pdesc-box" data-open="0">' +
            '<p class="pdesc">' + raw + '</p>' +
            '<button class="pdesc-toggle" type="button" data-action="toggleNote" hidden>' +
            '<span class="pdesc-toggle__label">更多</span>' + ICON_CHEV_DOWN +
            '</button>' +
            '</div>';
    }

    /**
     * 服务/技术字段（商户设置同构文案）。
     * @param {object} product
     * @returns {string}
     */
    function serviceFields(product) {
        const kind = itemKind(product);
        if (kind === 'service') {
            return '<dl class="ps-item-fields">' +
                '<div class="ps-item-fields__row"><dt>服务次数</dt><dd>' + dash(product.serviceCount) + ' 次</dd></div>' +
                '<div class="ps-item-fields__row"><dt>单次时长</dt><dd>' + dash(product.serviceDuration) + ' 分钟/次</dd></div>' +
                '<div class="ps-item-fields__row"><dt>服务间隔</dt><dd>' + dash(product.serviceIntervalDays) + ' 天</dd></div>' +
                '<div class="ps-item-fields__row"><dt>有效天数</dt><dd>' + dash(product.validDays) + ' 天</dd></div>' +
                '</dl>';
        }
        if (kind === 'technical') {
            return '<dl class="ps-item-fields">' +
                '<div class="ps-item-fields__row"><dt>操作时长</dt><dd>' + dash(product.operationDuration) + ' 分钟</dd></div>' +
                '</dl>';
        }
        return '';
    }

    /**
     * 单品详情抽屉内容。
     * @param {object} product
     * @param {number} index
     * @returns {string}
     */
    function itemDrawer(product, index) {
        const details = Array.isArray(product.detailImages) ? product.detailImages : [];
        const gallery = details.length
            ? '<div class="ps-item-drawer__shots"><span class="ps-item-drawer__label">详情图</span>' +
                '<div class="ps-detail-gallery" role="list">' + details.map(function (shot, shotIndex) {
                    return '<button class="ps-detail-shot" type="button" role="listitem" data-action="openLightbox" data-product="' + index + '" data-shot="' + shotIndex + '">' +
                        artMarkup(shot) +
                        '</button>';
                }).join('') + '</div></div>'
            : '';
        const fields = serviceFields(product);
        return '<div class="ps-item-drawer__hero">' +
            '<div class="ps-item-drawer__thumb" aria-hidden="true">' + artMarkup(product) + '</div>' +
            '<div class="ps-item-drawer__copy">' +
            itemTypeBadge(product) +
            '<h4 class="ps-item-drawer__name">' + product.name + '</h4>' +
            '<p class="ps-item-drawer__price">零售价 ¥' + money(product.price) + '</p>' +
            '</div></div>' +
            (fields ? '<div class="ps-item-drawer__section"><h5 class="ps-item-drawer__sec-t">项目说明</h5>' + fields + '</div>' : '') +
            gallery +
            '<div class="ps-lightbox" id="psItemLightbox" hidden>' +
            '<button class="ps-lightbox__close" type="button" data-action="closeLightbox" aria-label="关闭">×</button>' +
            '<div class="ps-lightbox__body" data-action="closeLightbox"></div>' +
            '</div>';
    }

    /**
     * 详情「方案内容」单品列表（点开抽屉看字段）。
     * @param {object} record
     * @returns {string}
     */
    function productsBlock(record) {
        const products = Array.isArray(record.products) ? record.products : [];
        if (!products.length) return '';
        const cards = products.map(function (product, index) {
            return '<button class="ps-item ps-item--' + itemKind(product) + '" type="button" data-action="openItem" data-product="' + index + '">' +
                '<div class="ps-item__main">' +
                '<div class="ps-item__thumb" aria-hidden="true">' + artMarkup(product) + '</div>' +
                '<div class="ps-item__meta">' +
                itemTypeBadge(product) +
                '<h4 class="ps-item__name">' + product.name + '</h4>' +
                '<p class="ps-item__price">零售价 ¥' + money(product.price) + '</p>' +
                '</div>' +
                ICON_CHEV_RIGHT +
                '</div>' +
                '</button>';
        }).join('');
        return '<section class="d-sec d-sec-products">' +
            '<h3 class="sec-t">方案内容</h3>' +
            '<div class="ps-items">' + cards + '</div>' +
            '</section>';
    }

    /**
     * @param {Array<string>} options
     * @param {string} active
     * @param {Record<string,string>} labels
     * @returns {string}
     */
    function typeFilterMenu(options, active, labels) {
        const map = labels || data.TYPE_FILTER_LABELS || {};
        return (options || []).map(function (key) {
            const selected = key === active ? ' true' : ' false';
            return '<button class="ps-type-option" type="button" data-action="setTypeFilter" data-type="' + key + '" aria-selected="' + selected.trim() + '">' +
                (map[key] || key) +
                '</button>';
        }).join('');
    }

    /**
     * @param {object} record
     * @param {{ showPlanType?: boolean }} [opts]
     * @returns {string}
     */
    function titleBlock(record, opts) {
        const showPlanType = !!(opts && opts.showPlanType);
        return '<div class="product">' + thumbOf(record) +
            '<div class="pinfo">' +
            '<div class="pname-row">' +
            '<h3 class="pname">' + record.templateName + '</h3>' +
            (showPlanType ? planTypeBadge(record) : '') +
            '</div>' +
            '<p class="prices"><span class="origin">¥' + money(record.origin) + '</span><span class="free">¥' + money(record.deal) + '</span></p>' +
            '</div></div>';
    }

    function card(record) {
        return '<article class="card" data-state="' + record.state + '" data-id="' + record.id + '">' +
            '<div class="card-head">' +
            '<button class="head-code" type="button" data-copy="' + record.code + '"><span class="k">编码</span><span class="v">' + record.code + '</span>' + ICON_COPY + '</button>' +
            '<div class="card-head__right">' +
            chipOf(record.state) +
            '</div></div>' +
            '<div class="c-block c-prod">' +
            titleBlock(record, { showPlanType: true }) +
            '<p class="pdesc">' + clipNote(record.note) + '</p>' +
            '</div>' +
            '<dl class="data-row">' +
            '<div class="data-item"><dt>个人积分</dt><dd>' + record.points + '</dd></div>' +
            '<div class="data-item"><dt>模板总价</dt><dd>¥' + money(record.templatePrice) + '</dd></div>' +
            '</dl>' +
            '<div class="info-list">' +
            '<p class="info-line"><span class="k">活动名称</span><span class="v">' + record.campaign + '</span></p>' +
            '<p class="info-line strong"><span class="k">预售下单时间</span><span class="v">' + record.orderTime + '</span></p>' +
            '<p class="info-line strong"><span class="k">预售领取时间</span><span class="v">' + claimTimeOf(record) + '</span></p>' +
            staffLines(record) +
            '</div>' +
            actionsOf(record) +
            '</article>';
    }

    function detail(record) {
        return '<section class="d-sec d-hero">' +
            '<div class="d-head">' +
            '<button class="head-code" type="button" data-copy="' + record.code + '"><span class="k">编码</span><span class="v">' + record.code + '</span>' + ICON_COPY + '</button>' +
            chipOf(record.state) +
            '</div>' +
            '<div class="c-block c-prod">' +
            titleBlock(record, { showPlanType: true }) +
            noteDetail(record.note) +
            '</div>' +
            '<dl class="data-row">' +
            '<div class="data-item"><dt>个人积分</dt><dd>' + record.points + '</dd></div>' +
            '<div class="data-item"><dt>模板总价</dt><dd>¥' + money(record.templatePrice) + '</dd></div>' +
            '</dl>' +
            '</section>' +
            productsBlock(record) +
            '<section class="d-sec">' +
            '<h3 class="sec-t">活动信息</h3>' +
            '<div class="info-list">' +
            '<p class="info-line"><span class="k">所属订单</span><span class="v">'+(record.code||record.id)+'</span></p>'+
            '<p class="info-line"><span class="k">活动收银订单</span><span class="v">'+(record.checkoutNo||'未参与')+'</span></p>'+
            '<p class="info-line"><span class="k">活动名称</span><span class="v">' + record.campaign + '</span></p>' +
            '<p class="info-line strong"><span class="k">预售下单时间</span><span class="v">' + record.orderTime + '</span></p>' +
            '<p class="info-line strong"><span class="k">预售领取时间</span><span class="v">' + claimTimeOf(record) + '</span></p>' +
            paymentLines(record) +
            staffLines(record) +
            '<p class="info-line"><span class="k">领奖门店</span><span class="v">' + record.store + '</span></p>' +
            '<p class="info-line"><span class="k">店铺地址</span><span class="v">' + (record.addr || '—') + '</span></p>' +
            '<p class="info-line"><span class="k">联系人</span><span class="v">' + (record.contact || '—') + '</span></p>' +
            '<p class="info-line"><span class="k">联系电话</span><span class="v">' + (record.phone || '—') + '</span></p>' +
            '</div></section>' +
            (globalThis.ServiceReview?.card(record.code || record.id,record.servicePerson)||'') +
            '<section class="d-sec d-sec-act">' + actionsOf(record) + '</section>' +
            '<p class="d-note">预售记录凭编码到店核销；状态含未核销、已核销、已退款。投诉或查询时请直接提供编码。</p>' +
            '<div class="ps-lightbox" id="psLightbox" hidden>' +
            '<button class="ps-lightbox__close" type="button" data-action="closeLightbox" aria-label="关闭">×</button>' +
            '<div class="ps-lightbox__body" data-action="closeLightbox"></div>' +
            '</div>';
    }

    return {
        chip: chipOf,
        card: card,
        detail: detail,
        actions: actionsOf,
        clipNote: clipNote,
        NOTE_CARD_CHARS: NOTE_CARD_CHARS,
        artMarkup: artMarkup,
        typeLabel: typeLabel,
        itemTypeLabel: itemTypeLabel,
        itemDrawer: itemDrawer,
        typeFilterMenu: typeFilterMenu,
        planTypeLabel: planTypeLabel,
        serviceFields: serviceFields,
        paymentStatusLabel: paymentStatusLabel,
        paymentLines: paymentLines
    };
});
