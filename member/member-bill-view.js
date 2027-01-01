(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MemberBillView = api;
})(typeof window === 'object' ? window : globalThis, function () {
    'use strict';

    /** 我的账单：纯模板（记录行、按天分组、好友卡、详情），不碰 DOM 事件 */

    const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
    const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>';

    function esc(text) {
        return String(text == null ? '' : text).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
    }
    function money(n) { return '¥' + Number(n || 0).toFixed(2); }
    function pts(n) { return String(Math.round((n || 0) * 10) / 10); }
    function time(at) { return at.slice(5, 16); }
    /** 详情用完整时间：年月日 时分秒 + 星期（秒由编号末位推出，原型演示用） */
    function fullTime(r) {
        const sec = String(Number(r.no.slice(-2)) % 60).padStart(2, '0');
        return r.at + ':' + sec + ' ' + WEEK[new Date(r.at.slice(0, 10) + 'T00:00:00').getDay()];
    }
    function dayLabel(d) {
        const date = new Date(d + 'T00:00:00');
        return (date.getMonth() + 1) + '月' + date.getDate() + '日 · ' + WEEK[date.getDay()];
    }

    /** 分类图标字（签 / 晒 / 抽 …），取自 TABS 配置 */
    function glyph(tabs, record) {
        const tab = tabs.find(function (t) { return t.key === record.kind; });
        const subs = tab && tab.subs && record.sub ? tab.subs[record.cat] : null;
        const list = subs || (tab && tab.cats) || [];
        const cat = list.find(function (c) { return c[0] === (subs ? record.sub : record.cat); });
        return cat ? cat[2] : '';
    }

    /** 行右侧金额：佣金为主、积分为辅；付款记负、退款记正 */
    /** 交易状态（消费记录 / 付款退款）：拒绝、退款另带原因 */
    const TRADE = { wait: ['等待交易', 'is-wait'], done: ['交易成功', 'is-ok'], reject: ['交易拒绝', 'is-bad'], refund: ['已退款', 'is-refund'] };
    function tradeTag(r) {
        const t = TRADE[r.trade];
        return t ? '<em class="bl-trade ' + t[1] + '">' + t[0] + '</em>' : '';
    }
    function reasonLabel(r) { return r.trade === 'reject' ? '拒绝原因' : '退款原因'; }

    function amountHtml(r) {
        if (r.kind === 'pay') return r.cat === 'refund' ? '<b class="is-in">+' + money(r.amount) + '</b><small>' + esc(r.method) + '</small>' : '<b>-' + money(r.amount) + '</b><small>' + esc(r.method) + '</small>';
        if (r.kind === 'cash') return '<b>' + money(r.amount) + '</b>' + (r.points ? '<small>+' + pts(r.points) + ' 积分</small>' : '');
        const lines = [];
        if (r.commission != null) {
            if (r.trade === 'wait' && r.commission > 0) lines.push('<b class="is-wait">+' + money(r.commission) + '</b><small>待到账</small>');
            else if ((r.trade === 'refund' || r.trade === 'reject') && r.commission > 0) lines.push('<b class="is-zero"><s>+' + money(r.commission) + '</s></b><small>佣金已取消</small>');
            else lines.push(r.commission > 0 ? '<b class="is-in">+' + money(r.commission) + '</b>' : '<b class="is-zero">无佣金</b>');
        }
        if (r.points) lines.push(lines.length ? '<small>+' + pts(r.points) + ' 积分</small>' : '<b class="is-pt">+' + pts(r.points) + ' 积分</b>');
        return lines.join('');
    }

    /** 消费记录行：副标题直接列商品，搜到的商品排前面并高亮 */
    function goodsText(r, hit) {
        const names = r.goods.map(function (g) { return g[0]; });
        const ordered = hit.concat(names.filter(function (n) { return hit.indexOf(n) < 0; }));
        return ordered.map(function (n) { return hit.indexOf(n) >= 0 ? '<mark>' + esc(n) + '</mark>' : esc(n); }).join('、');
    }

    /** 好友头像：正式版用微信头像，原型用姓氏 + 按名字固定配色 */
    const AVA = [['#FDE7EC', '#C2456A'], ['#E6F0FD', '#2F6FC0'], ['#E7F6EE', '#1F8A55'], ['#FFF1DF', '#B8691A'], ['#EFEAFD', '#6A4FC9'], ['#E3F6F7', '#1C8790']];
    function avatar(name, badge) {
        const c = AVA[Array.from(name).reduce(function (s, ch) { return s + ch.charCodeAt(0); }, 0) % AVA.length];
        return '<i class="bl-ava" style="background:' + c[0] + ';color:' + c[1] + '">' + esc(name[0]) + (badge ? '<em>' + badge + '</em>' : '') + '</i>';
    }

    /** 分享佣金行：头像 + 好友电话 + 活动 + 编号（客户：增加快速辨识度，写不下的点进详情看） */
    function shareRowHtml(tabs, r) {
        const tab = tabs.find(function (t) { return t.key === r.kind; });
        const title = !tab ? '' : r.sub === 'buy' && tab.buyTitles ? tab.buyTitles[r.cat] : tab.titles ? tab.titles[r.cat] : '';
        return '<button type="button" class="bl-row is-share" data-no="' + esc(r.no) + '">' + avatar(r.friend.name, glyph(tabs, r)) +
            '<span class="bl-main">' + (title ? '<strong class="bl-row-title">' + esc(title) + tradeTag(r) + '</strong>' : '') + '<b>' + esc(r.friend.name) + (r.friend.isNew ? '<em class="is-new">新客</em>' : '<em>老会员</em>') + '<span class="bl-ph">' + esc(r.friend.phone) + '</span></b>' +
            '<small>' + esc(r.activity) + '</small>' + (r.reason ? '<small class="bl-reason">' + reasonLabel(r) + '：' + esc(r.reason) + '</small>' : '') +
            '<small class="bl-no-line">编号 ' + esc(r.no) + '</small></span>' +
            '<span class="bl-amt">' + amountHtml(r) + '<time>' + time(r.at) + '</time></span></button>';
    }

    function rowHtml(tabs, r, noFriend, hit) {
        if (r.friend && !noFriend) return shareRowHtml(tabs, r);
        const sub = r.goods ? goodsText(r, hit || []) : (r.friend && !noFriend ? esc(r.friend.name) + ' · ' : '') + esc(r.activity);
        return '<button type="button" class="bl-row" data-no="' + esc(r.no) + '">' +
            '<i class="bl-ico is-' + (r.sub || r.cat) + '">' + glyph(tabs, r) + '</i>' +
            '<span class="bl-main"><b>' + esc(r.title) + tradeTag(r) + '</b><small>' + sub + '</small>' +
            (r.reason ? '<small class="bl-reason">' + reasonLabel(r) + '：' + esc(r.reason) + '</small>' : '') + '</span>' +
            '<span class="bl-amt">' + amountHtml(r) + '<time>' + time(r.at) + '</time></span></button>';
    }

    /** 按天分组 */
    /** hitOf(record) → 命中的商品名（可选） */
    function listHtml(tabs, list, hitOf) {
        let html = '';
        let current = '';
        list.forEach(function (r) {
            const d = r.at.slice(0, 10);
            if (d !== current) {
                if (current) html += '</div>';
                current = d;
                html += '<h4 class="bl-day">' + dayLabel(d) + '</h4><div class="bl-group">';
            }
            html += rowHtml(tabs, r, false, hitOf ? hitOf(r) : null);
        });
        return html ? html + '</div>' : '';
    }

    function friendsHtml(items) {
        return '<div class="bl-group">' + items.map(function (item) {
            const fr = item.friend;
            return '<button type="button" class="bl-friend" data-friend="' + esc(fr.name) + '">' +
                avatar(fr.name) +
                '<span class="bl-main"><b>' + esc(fr.name) + (fr.isNew ? '' : '<em>老会员</em>') + '</b><small>' + esc(fr.phone) + ' · ' + item.count + ' 次</small></span>' +
                '<span class="bl-amt">' + (item.commission > 0 ? '<b class="is-in">+' + money(item.commission) + '</b>' : '<b class="is-zero">无佣金</b>') + '<small>' + time(item.last.at) + '</small></span>' +
                '<i class="bl-arrow">' + ARROW + '</i></button>';
        }).join('') + '</div>';
    }

    function noHtml(no) {
        return '<span class="bl-no"><b>' + esc(no) + '</b><button type="button" data-copy="' + esc(no) + '">' + COPY + '复制</button></span>';
    }

    function dl(rows) {
        return '<dl class="bl-dl">' + rows.filter(Boolean).map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl>';
    }

    function card(title, body) { return '<section class="bl-card">' + (title ? '<h5>' + title + '</h5>' : '') + body + '</section>'; }

    /** 活动 / 消费所在门店：店名、负责人、电话、地址 */
    function storeHtml(st) {
        if (!st) return '';
        const c = st.contact || {};
        return card('门店信息', dl([
            ['店名', esc(st.name)],
            ['负责人', esc(c.name) + (c.role ? ' · ' + esc(c.role) : '')],
            ['电话', '<a class="bl-tel" href="tel:' + esc(String(c.tel).replace(/\s/g, '')) + '">' + esc(c.tel) + '</a>'],
            ['地址', esc(st.addr)]
        ]));
    }

    /** 到店消费：字段对齐收银系统「订单详情」（基本信息 / 商品信息 / 订单小计 / 收款信息） */
    function cashierHtml(r, referred = false) {
        const qty = r.goods.reduce(function (n, g) { return n + g[3]; }, 0);
        const origin = r.goods.reduce(function (n, g) { return n + g[2] * g[3]; }, 0);
        const goods = r.goods.map(function (g) {
            return '<div class="bl-sku"><img src="' + esc(g[5] || r.img) + '" alt=""><div><b>' + esc(g[0]) + '</b><small>规格：' + esc(g[1]) + (g[4] ? '　条码：' + esc(g[4]) : '') + '</small>' +
                '<p><span>单价 ' + money(g[2]) + ' × ' + g[3] + '</span><em>' + money(g[2] * g[3]) + '</em></p></div></div>';
        }).join('');
        if (referred) {
            return card('商品明细', goods) +
                card('订单小计', dl([['商品原价', money(origin)], ['优惠', money(r.discount || 0)], ['应收金额', money(r.amount)], ['实收金额', '<b>'+money(r.amount)+'</b>']])) +
                card('订单信息', dl([['订单编号', noHtml(r.order)], ['来源活动', esc(r.activity)], ['门店', esc(r.store)], ['交易类型', '销售']]));
        }
        return card('基本信息', dl([['订单编号', esc(r.order)], ['交易类型', '销售'], ['收银员', esc(r.staff)], ['顾客', '会员本人'], ['备注', esc(r.remark || '无')]])) +
            card('商品信息', goods) +
            card('订单小计', dl([['数量', qty + ' 件'], ['原价', money(origin)], ['优惠', money(r.discount || 0)], ['应收', money(r.amount)], ['实收', money(r.amount)]])) +
            card('收款信息', dl([[esc(r.method), money(r.amount)], ['支付状态', '支付成功'], ['收款时间', fullTime(r)]]));
    }

    /** 详情：顶部大数字 + 编号 + 信息行 + 门店 + 说明；opts: { store, oldNote, newNote } */
    function orderButton(order, compact) {
        const line=compact ? '最近一笔收银订单' : esc(order.order);
        const goods=compact ? '' : '<span class="bl-ref-items">'+order.goods.map(g=>esc(g[0])).join('、')+'</span>';
        return '<button type="button" class="bl-ref-row" data-receipt="'+esc(order.order)+'">'+
            '<span><b>'+line+'</b><small>'+esc(order.at)+(compact?'':' · '+esc(order.store))+'</small>'+goods+'</span>'+
            '<strong>'+money(order.amount)+' '+ARROW+'</strong></button>';
    }
    function referralSummary(r, orders) {
        const sum=field=>orders.reduce((total,item)=>total+Math.round(100*item[field]),0)/100;
        const action='<button type="button" data-find-receipts>收银订单查询 '+ARROW+'</button>';
        return '<section class="bl-card bl-ref-card">'+
            '<header><b>收银数据</b>'+action+'</header>'+
            '<p>'+esc(r.friend.name)+' · 本次活动 · 近 12 个月</p>'+
            '<dl class="bl-ref-totals"><div><dt>订单数量</dt><dd>'+orders.length+'<small> 笔</small></dd></div>'+
            '<div><dt>订单金额</dt><dd>'+money(sum('amount'))+'</dd></div></dl>'+
            '<div class="ref-linked"><div class="bl-ref-commission">好友购买佣金<b>'+money(sum('buyReward'))+'</b></div>'+
            (orders.length ? orderButton(orders[0],true) : '<p class="bl-ref-none">暂无关联收银订单</p>')+'</div>'+
            '</section>';
    }
    function receiptList(orders, term) {
        const q=term.trim().toLowerCase();
        const list=orders.filter(o=>[o.order,o.at,o.store,...o.goods.map(g=>g[0])].join(' ').toLowerCase().includes(q));
        return '<p class="bl-ref-count">共 '+list.length+' 笔</p>'+
          (list.map(o=>orderButton(o,false)).join('') || '<p class="bl-empty">'+(q?'没有匹配的收银订单':'暂无关联收银订单')+'</p>');
    }
    function receiptDetail(o) {
        return '<section class="bl-card bl-ref-paid"><b>实收金额</b><span>支付成功</span>'+
            '<strong>'+money(o.amount)+'</strong><div>'+esc(o.method)+'<time>'+esc(o.at)+'</time></div></section>'+
            '<dl class="bl-card bl-rewards" aria-label="佣金与积分">'+
            '<div><dt>分享佣金</dt><dd>'+money(o.shareReward)+'</dd></div>'+
            '<div><dt>好友购买佣金</dt><dd>'+money(o.buyReward)+'</dd></div>'+
            '<div class="bl-earned-points"><dt>获得积分</dt><dd>'+pts(o.rewardPoints)+'<small> 分</small></dd></div></dl>'+
            cashierHtml(o,true);
    }

    function detailHtml(tabs, r, opts) {
        const o = opts || {};
        const share = r.kind === 'share';
        let big;
        let label = esc(r.title);
        if (share) {
            const lost = (r.trade === 'refund' || r.trade === 'reject') && r.commission > 0;
            big = lost ? '<s>+' + money(r.commission) + '</s><small>好友退款，佣金已取消</small>' : r.commission > 0 ? '+' + money(r.commission) : '无佣金';
            const kind = r.sub === 'buy' ? '购买佣金（新客）' : '分享佣金（新客）';
            label = !r.friend.isNew ? '老会员 · 不产生佣金' : r.trade === 'wait' ? kind + '· 交易成功后到账' : kind;
        } else if (r.kind === 'sharep') {
            big = '+' + pts(r.points) + '<small>积分</small>';
            const product = r.product;
            label = product ? esc(product.name) : esc(r.title);
            if (product && product.price != null) label += '<small class="bl-product-price">' + money(product.price) + '</small>';
        } else if (r.kind === 'selfc') {
            label = '参与佣金';
            big = amountHtml(r);
        } else if (r.kind === 'self') {
            label = '参与积分';
            big = '+' + pts(r.points) + '<small>积分</small>';
        } else if (r.kind === 'cash') big = money(r.amount) + (r.points ? '<small>+' + pts(r.points) + ' 积分</small>' : '');
        else big = (r.cat === 'refund' ? '+' : '-') + money(r.amount);
        const pic = r.img ? '<img class="bl-hero-img" src="' + esc(r.img) + '" alt="">' : '<i class="bl-ico is-' + (r.sub || r.cat) + '">' + glyph(tabs, r) + '</i>';
        const storeOrder = r.kind === 'cash' && r.cat === 'store';
        const hero = '<section class="bl-card bl-hero-sm bl-summary">' + (storeOrder ? '' : pic) +
            '<p>' + label + '</p><h3>' + big + '</h3></section>' +
            '<section class="bl-card bl-number"><span>编号</span>' + noHtml(r.no) + '</section>';
        if (storeOrder) return hero + cashierHtml(r) + storeHtml(o.store);
        const back = (r.trade === 'refund' || r.trade === 'reject') && r.cat !== 'refund' && !share;
        const trade = r.trade ? [['交易状态', tradeTag(r)], r.reason ? [reasonLabel(r), esc(r.reason)] : null, back ? ['退款方式', '退款原路返回'] : null] : [];
        const goods = r.goods ? card(share ? '好友购买的产品' : '商品', r.goods.map(function (g) {
            return '<p class="bl-good"><span><b>' + esc(g[0]) + '</b><small>' + esc(g[1]) + ' × ' + g[3] + '</small></span><em>' + money(g[2] * g[3]) + '</em></p>';
        }).join('')) : '';
        const note = share ? (!r.friend.isNew ? o.oldNote : r.trade === 'wait' ? o.waitNote : r.sub === 'buy' ? o.buyNote : o.newNote) : r.note;
        return hero + (o.receipts ? referralSummary(r,o.receipts) : '') + card('', dl([
                [r.sub === 'buy' ? '来源活动' : '活动', esc(r.activity)],
                ['时间', fullTime(r)],
                r.friend ? ['好友', esc(r.friend.name) + (r.friend.isNew ? '<em class="bl-new">新客</em>' : '<em class="bl-old">老会员</em>')] : (['self', 'selfc'].includes(r.kind) ? ['参与人', '本人'] : null),
                r.friend ? ['好友电话', esc(r.friend.phone)] : null,
                r.orderAmount ? ['好友订单', money(r.orderAmount)] : null,
                r.method ? [r.cat === 'refund' ? '退款方式' : '支付方式', esc(r.method)] : null,
                r.order ? ['订单号', esc(r.order)] : null,
                r.state ? [r.trade ? '支付 / 核销' : '状态', esc(r.state)] : null
            ].concat(trade))) + goods + storeHtml(o.store) +
            (note ? '<p class="bl-note">' + esc(note) + '</p>' : '');
    }

    function friendDetailHtml(tabs, item, oldNote) {
        const fr = item.friend;
        return '<section class="bl-card bl-hero-sm lg-ava">' + avatar(fr.name) + '<p>' + esc(fr.name) + ' · ' + esc(fr.phone) + '</p>' +
            '<h3>' + (item.commission > 0 ? '+' + money(item.commission) : '无佣金') + '<small>' + item.count + ' 次分享</small></h3></section>' +
            (fr.isNew ? '' : '<p class="bl-note">' + esc(oldNote || '') + '</p>') +
            '<div class="bl-group">' + item.records.map(function (r) { return rowHtml(tabs, r, true); }).join('') + '</div>';
    }

    function statHtml(count, items, friends) {
        return '<span>共 <b>' + count + '</b> 笔</span>' + items.map(function (it) {
            return '<span>' + it[0] + ' <b>' + (it[2] === 'money' ? money(it[1]) : pts(it[1])) + '</b></span>';
        }).join('') + (friends != null ? '<button type="button" class="bl-stat-link" data-act="friends">分享好友 ' + friends + ' 人 ›</button>' : '');
    }

    /** 钱包头部：可提现余额 + 提现 */
    function walletHtml(balance, pending, paid) {
        return '<span class="bl-w-label">可提现余额</span><div class="bl-w-row"><b class="bl-w-bal"><small>¥</small>' + Number(balance).toFixed(2) + '</b>' +
            '<button type="button" data-act="withdraw">提现</button></div>' +
            '<p class="bl-w-sub">处理中 ' + money(pending) + '　·　累计到账 ' + money(paid) + '</p>';
    }

    /** 钱从哪来：三格（分享佣金 / 分享积分 / 参与积分），点哪格切到哪个页签 */
    function sourceHtml(label, inc, tab) {
        const cell = function (key, name, value) {
            return '<button type="button" data-tab="' + key + '"' + (key === tab ? ' class="on"' : '') + '><span>' + name + '</span><b>' + value + '</b></button>';
        };
        return '<div class="bl-src-head"><b>钱从哪来</b><span>' + label + '进账 <b>+' + money(inc.total) + '</b></span></div>' +
            '<div class="bl-src-cells">' + cell('share', '分享佣金', money(inc.share)) + cell('selfc', '参与佣金', money(inc.self)) + cell('sharep', '分享积分', pts(inc.sharePts)) +
            cell('self', '参与积分', pts(inc.selfPts)) + '</div>';
    }

    return { receiptList, receiptDetail, statHtml: statHtml, walletHtml: walletHtml, sourceHtml: sourceHtml, money: money, pts: pts, listHtml: listHtml, friendsHtml: friendsHtml, detailHtml: detailHtml, friendDetailHtml: friendDetailHtml };
});
