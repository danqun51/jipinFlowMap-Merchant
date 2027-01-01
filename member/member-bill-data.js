(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MemberBillData = api;
})(typeof window === 'object' ? window : globalThis, function () {
    'use strict';

    /**
     * 佣金与积分各分分享、参与。保留原始奖励记录，查询时按当前页签投影，避免重复计入钱包。
     * 逻辑参照商户端账单原型（会员查询 / 账单查询），提现不在这里，放到「钱包」。
     * 记录：{ no, at, kind: 'pc'(载入时拆成 share/self)|'cash'|'pay', cat, title, activity, points?, commission?, amount?, friend?, note?, ... }
     */

    const NOW = '2026-12-03 23:59';
    const PERIODS = [['7d', '近7天', 7], ['30d', '近30天', 30], ['90d', '近3个月', 90], ['custom', '自定义', 0]];

    /* 购买佣金要知道好友是通过哪个活动来店的：挂在 预售 / 抽奖 / 特价 下，用子标签「产品购买」区分（客户 12-03 19:22） */
    /** 页签；cats = [[key, 名称, 图标字]]，第一项为全部。more: 低频，收进「更多」抽屉（客户：付款退款不是高频） */
    const TABS = [
        { key: 'share', label: '分享佣金', ph: '搜好友、活动或编号', cats: [['all', '全部', ''], ['signin', '签到', '签'], ['draw', '抽奖', '抽'], ['gift', '月领', '领'], ['presale', '预售', '预'], ['special', '特价', '特'], ['project','项目','项']],
            /* 预售 / 抽奖 / 特价 下分「活动分享」和「产品购买」：产品购买 = 好友通过该活动到店（如领预售卡）时顺手买了产品 */
            subs: {
                draw: [['all', '全部', ''], ['act', '抽奖分享', '抽'], ['buy', '产品购买', '购']],
                presale: [['all', '全部', ''], ['act', '预售分享', '预'], ['buy', '产品购买', '购']],
                special: [['all', '全部', ''], ['act', '特价分享', '特'], ['buy', '产品购买', '购']]
            } },
        { key: 'selfc', label: '参与佣金', ph: '搜活动或编号', cats: [['all', '全部', ''], ['show', '晒图', '晒']] },
        { key: 'sharep', label: '分享积分', ph: '搜好友、活动或编号', cats: [['all', '全部', ''], ['signin', '签到', '签'], ['draw', '抽奖', '抽'], ['gift', '月领', '领'], ['presale', '预售', '预']] },
        { key: 'self', label: '参与积分', ph: '搜活动或编号', cats: [['all', '全部', ''], ['signin', '签到', '签'], ['draw', '抽奖', '抽'], ['show', '晒图', '晒'], ['presale', '预售', '预']] },
        { key: 'cash', label: '消费记录', ph: '搜商品，如 洗面奶、BB霜', cats: [['all', '全部', ''], ['store', '到店消费', '店'], ['act', '活动消费', '活']],
            subs: { act: [['all', '全部', ''], ['special', '特价活动', '特'], ['presale', '预售活动', '预']] } },
        { key: 'pay', label: '付款退款', more: true, ph: '搜活动或编号', cats: [['all', '全部', ''], ['pay', '付款', '付'], ['refund', '退款', '退']] }
    ];

    const OLD_MEMBER = '这位好友已经是老会员，参加活动一样享受会员优惠；分享佣金只奖励带来新会员的分享，邀请新朋友加入就能获得。';
    const WAIT_TRADE = '好友的订单交易成功后，这笔佣金才会进入你的钱包；如果好友退款，佣金自动取消。';
    const BUY_NOTE = '好友通过你分享的活动到店，顺手买了产品，这笔购买佣金归你；只奖励新会员，交易成功后进入你的钱包。';
    const NEW_MEMBER = '分享佣金只奖励带来新会员的分享：好友第一次加入会员并参与活动，佣金就会进入你的钱包。';
    /** 分享佣金详情页标题（按活动类型） */
    const BUY_TITLE = { draw: '抽奖 · 产品购买', presale: '预售 · 产品购买', special: '特价 · 产品购买' };
    const SHARE_TITLE = { signin: '签到分享', draw: '抽奖活动分享', gift: '月领活动分享', presale: '预售活动分享', special: '特价活动分享' };
    TABS[0].titles = SHARE_TITLE;
    TABS[0].buyTitles = BUY_TITLE;   // 分享行标题 / 详情标题共用
    TABS[1].titles = SHARE_TITLE;    // 分享积分行沿用同样的活动标题
    const SELF = '本人参与活动不产生佣金';

    function f(name, phone, isNew) { return { name: name, phone: phone, isNew: isNew !== false }; }
    const LI = f('李萌萌', '186****2714'), ZHAO = f('赵宁', '139****0071'), CHEN = f('陈先生', '135****8834');
    const ZHOU = f('周沐', '177****2210'), ZHANG = f('张静', '158****5438'), HE = f('何女士', '137****6620');
    const LIN = f('林女士', '133****9081', false);

    /** 活动订单的产品首图（正式版取活动产品首图）；退款 / 拒绝原因 reason = 门店面对面交易时填的备注 */
    const IMG = {
        'YS-20261130-0063': 'cream', 'HD-20261130-0063': 'cream', 'TJ-20261128-0049': 'serum', 'HD-20261128-0049': 'serum',
        'HD-20261126-0122': 'mask', 'YS-20261118-0009': 'mask', 'HD-20261118-0009': 'mask', 'HD-20261116-0018': 'mask',
        'TJ-20261120-0031': 'toner', 'TJ-20261105-0031': 'toner', 'HD-20261120-0031': 'toner'
    };

    const INITIAL = [
        // —— 积分 / 佣金 ——
        { no: 'JF-20261203-0012', at: '2026-12-03 09:05', kind: 'pc', cat: 'signin', title: '每日签到奖励', activity: '每日签到积分奖励', points: 2, note: SELF },
        // —— 分享积分：好友通过你的分享参与活动，你得积分（有好友、没有佣金字段）——
        { no: 'FX-20261203-0021', at: '2026-12-03 10:12', kind: 'pc', cat: 'signin', title: '好友签到', activity: '集逍美妆 12 月每日签到有礼', product: { name: '紫光焕亮面膜', price: 79, image: 'mask' }, points: 2, friend: ZHAO },
        { no: 'FX-20261202-0017', at: '2026-12-02 18:40', kind: 'pc', cat: 'draw', title: '好友抽奖', activity: '集逍美妆十周年特惠幸运大抽奖', product: { name: '保湿精华', price: 168, image: 'serum' }, points: 3, friend: ZHANG },
        { no: 'FX-20261201-0012', at: '2026-12-01 12:05', kind: 'pc', cat: 'gift', title: '好友领取礼品', activity: '12 月会员月领 · 舒缓保湿小样礼盒', product: { name: '舒缓保湿小样礼盒', price: 0, image: 'giftbox' }, points: 5, friend: HE },
        { no: 'FX-20261128-0008', at: '2026-11-28 16:30', kind: 'pc', cat: 'presale', title: '好友预售下单', activity: '冬日修护套装预售（洁面 + 精华 + 面霜）', product: { name: '冬日修护套装', price: 299, image: 'cream' }, points: 10, friend: CHEN },
        { no: 'FX-20261124-0005', at: '2026-11-24 21:35', kind: 'pc', cat: 'signin', title: '好友签到', activity: '连续签到 7 天领好礼', product: { name: '臻颜紧致精华液', price: 128, image: 'serum' }, points: 2, friend: LI },
        { no: 'FX-20261020-0003', at: '2026-10-20 15:08', kind: 'pc', cat: 'draw', title: '好友抽奖', activity: '会员专享抽奖', product: { name: '面部护理礼盒', price: 298, image: 'giftbox' }, points: 3, friend: ZHOU },
        { no: 'YJ-20261203-0031', at: '2026-12-03 08:40', kind: 'pc', cat: 'signin', title: '好友签到', activity: '集逍美妆 12 月每日签到有礼', commission: 0.3, friend: LI },
        { no: 'YJ-20261202-0108', at: '2026-12-02 20:11', kind: 'pc', cat: 'draw', title: '好友抽奖', activity: '集逍美妆十周年特惠幸运大抽奖', commission: 0.5, friend: ZHAO },
        { no: 'JF-20261202-0096', at: '2026-12-02 19:30', kind: 'pc', cat: 'draw', title: '抽奖奖励', activity: '幸运大抽奖', points: 5, note: SELF },
        { no: 'SD-20261202-0044', at: '2026-12-02 15:22', kind: 'pc', cat: 'show', title: '晒图奖励', activity: '冬日修护套装晒图', points: 10, commission: 1, note: '晒图审核通过，积分和佣金同时到账' },
        { no: 'YJ-20261201-0090', at: '2026-12-01 15:36', kind: 'pc', cat: 'draw', sub: 'buy', title: '产品购买', activity: '集逍美妆十周年特惠幸运大抽奖', commission: 6, orderAmount: 299, friend: ZHAO, trade: 'done', goods: [['氨基酸洗面奶', '120g', 56, 1], ['焕亮修护精华', '30ml 体验装', 243, 1]] },
        { no: 'YJ-20261201-0077', at: '2026-12-01 11:20', kind: 'pc', cat: 'gift', title: '好友领取礼品', activity: '12 月会员月领 · 舒缓保湿小样礼盒', commission: 0.3, friend: CHEN },
        { no: 'YJ-20261130-0063', at: '2026-11-30 18:02', kind: 'pc', cat: 'presale', title: '好友预售下单', activity: '冬日修护套装预售（洁面 + 精华 + 面霜）', commission: 5.8, orderAmount: 299, friend: ZHOU, trade: 'done' },
        { no: 'YJ-20261129-0051', at: '2026-11-29 14:36', kind: 'pc', cat: 'presale', title: '好友预售下单', activity: '冬季面部护理预售 · 两次护理', commission: 0, orderAmount: 299, friend: LIN, note: OLD_MEMBER, trade: 'done' },
        { no: 'YJ-20261128-0049', at: '2026-11-28 10:15', kind: 'pc', cat: 'special', title: '好友特价下单', activity: '会员焕肤特价套餐 · 3 次护理卡', commission: 3, orderAmount: 199, friend: ZHANG, trade: 'wait' },
        { no: 'YJ-20261127-0040', at: '2026-11-27 16:48', kind: 'pc', cat: 'presale', sub: 'buy', title: '产品购买', activity: '集逍美妆十周年 · 冬日修护礼盒预售', commission: 12, orderAmount: 599, goods: [['焕亮修护精华', '30ml', 398, 1], ['水润精华霜', '50g', 201, 1]], friend: ZHOU, trade: 'done' },
        { no: 'YJ-20261126-0033', at: '2026-11-26 12:05', kind: 'pc', cat: 'monthly', title: '每月分享', activity: '11 月会员月领 · 补水面膜礼包', commission: 1, friend: HE },
        { no: 'JF-20261125-0021', at: '2026-11-25 09:10', kind: 'pc', cat: 'signin', title: '连续签到奖励', activity: '连续签到 7 天奖励', points: 10, note: SELF },
        { no: 'YJ-20261124-0019', at: '2026-11-24 21:30', kind: 'pc', cat: 'signin', title: '好友签到', activity: '连续签到 7 天领好礼', commission: 0.5, friend: LI },
        { no: 'YJ-20261122-0015', at: '2026-11-22 13:40', kind: 'pc', cat: 'draw', title: '好友抽奖', activity: '周末幸运大抽奖 · 赢焕亮精华正装', commission: 0, friend: LIN, note: OLD_MEMBER },
        { no: 'SD-20261120-0012', at: '2026-11-20 17:25', kind: 'pc', cat: 'show', title: '晒图奖励', activity: '会员护理体验晒图', points: 10, commission: 1, note: '晒图审核通过，积分和佣金同时到账' },
        { no: 'JF-20261118-0009', at: '2026-11-18 11:00', kind: 'pc', cat: 'presale', title: '预售活动奖励', activity: '冬季面部护理预售', points: 29.9, note: SELF },
        { no: 'YJ-20261115-0007', at: '2026-11-15 15:12', kind: 'pc', cat: 'gift', title: '好友领取礼品', activity: '11 月会员月领 · 舒缓洁面小样', commission: 0.3, friend: ZHAO },
        { no: 'YJ-20261110-0004', at: '2026-11-10 19:48', kind: 'pc', cat: 'special', title: '好友特价下单', activity: '秋季修护特价套餐', commission: 2, orderAmount: 159, friend: CHEN, trade: 'refund', reason: '库存不足' },
        { no: 'JF-20261106-0002', at: '2026-11-06 08:55', kind: 'pc', cat: 'signin', title: '每日签到奖励', activity: '每日签到积分奖励', points: 2, note: SELF },
        { no: 'YJ-20261028-0110', at: '2026-10-28 14:20', kind: 'pc', cat: 'special', sub: 'buy', title: '产品购买', activity: '冬季面部护理特价', commission: 8, orderAmount: 399, goods: [['补水保湿面膜', '10 片装', 199, 1], ['清透防晒霜', 'SPF50 50ml', 200, 1]], friend: ZHANG, trade: 'done' },
        { no: 'JF-20261015-0087', at: '2026-10-15 20:02', kind: 'pc', cat: 'draw', title: '抽奖奖励', activity: '会员专享抽奖', points: 5, note: SELF },
        // —— 消费：到店消费字段对齐收银系统「订单详情」（goods: [名称, 规格, 单价, 数量, 条码, 缩略图]）——
        { no: 'SY-20261201-0356', at: '2026-12-01 16:40', kind: 'cash', cat: 'store', title: '到店消费', activity: '中心店 · 收银', amount: 266, points: 26.6, staff: '陈宇', order: '1001400-2612011640356-001', method: '微信支付',
            goods: [['舒缓洁面乳', '100g', 68, 1, '6971383270101'], ['焕亮修护精华', '30ml', 198, 1, '6971383270240']] },
        { no: 'SY-20261129-0331', at: '2026-11-29 15:12', kind: 'cash', cat: 'store', title: '到店消费', activity: '中心店 · 收银', amount: 185, points: 18.5, staff: '王莉', order: '1001400-2611291512331-001', method: '微信支付',
            goods: [['水润遮瑕BB霜', '40ml 自然色', 129, 1, '6971383270318'], ['氨基酸洗面奶', '120g', 56, 1, '6971383270325']] },
        /* 活动消费：小程序里的特价 / 预售活动下单（到店消费来自收银系统）；order 关联「付款退款」里的订单 */
        { no: 'HD-20261130-0063', at: '2026-11-30 17:55', kind: 'cash', cat: 'act', sub: 'presale', title: '预售活动', activity: '冬日修护套装预售', amount: 299, points: 29.9, method: '微信支付',
            order: 'YS-20261130-0063', trade: 'done', state: '已核销', goods: [['冬日修护套装', '洁面 + 精华 + 面霜', 299, 1]] },
        { no: 'HD-20261128-0049', at: '2026-11-28 10:02', kind: 'cash', cat: 'act', sub: 'special', title: '特价活动', activity: '会员焕肤特价套餐', amount: 199, points: 19.9, method: '微信支付',
            order: 'TJ-20261128-0049', trade: 'wait', state: '待核销', goods: [['会员焕肤护理', '3 次护理卡', 199, 1]] },
        { no: 'HD-20261126-0122', at: '2026-11-26 21:18', kind: 'cash', cat: 'act', sub: 'special', title: '特价活动', activity: '冬季修护面膜特价', amount: 256, points: 25.6, method: '微信支付',
            order: 'TJ-20261126-0122', trade: 'done', state: '已核销', goods: [['冬季修护面膜', '5片装', 128, 2]] },
        { no: 'HD-20261118-0009', at: '2026-11-18 10:58', kind: 'cash', cat: 'act', sub: 'presale', title: '预售活动', activity: '冬季面部护理预售', amount: 299, points: 29.9, method: '微信支付',
            order: 'YS-20261118-0009', trade: 'wait', state: '待核销', goods: [['冬季面部护理', '面部护理 2 次', 299, 1]] },
        { no: 'HD-20261120-0031', at: '2026-11-20 09:40', kind: 'cash', cat: 'act', sub: 'special', title: '特价活动', activity: '秋季修护特价套餐', amount: 159, points: 0, method: '微信支付',
            order: 'TJ-20261105-0031', trade: 'refund', reason: '库存不足', goods: [['秋季修护护理', '2 次护理卡', 159, 1]] },
        { no: 'HD-20261116-0018', at: '2026-11-16 20:15', kind: 'cash', cat: 'act', sub: 'presale', title: '预售活动', activity: '双十一面膜囤货预售', amount: 89, points: 0, method: '微信支付',
            order: 'YS-20261116-0018', trade: 'reject', reason: '本期预售名额已满', goods: [['补水面膜', '10 片装', 89, 1]] },
        { no: 'SY-20261112-0298', at: '2026-11-12 14:05', kind: 'cash', cat: 'store', title: '到店消费', activity: '中心店 · 收银', amount: 99, points: 9.9, staff: '王莉', order: '1001400-2611121405298-001', method: '刷脸支付',
            goods: [['面部护理体验卡', '单次护理', 99, 1, '6971383270509']] },
        { no: 'SY-20261108-0274', at: '2026-11-08 11:30', kind: 'cash', cat: 'store', title: '到店消费', activity: '中心店 · 收银', amount: 158, points: 15.8, discount: 10, staff: '陈宇', order: '1001400-2611081130274-001', method: '微信支付',
            goods: [['清透防晒霜', 'SPF50 50ml', 168, 1, '6971383270257']] },
        { no: 'SY-20261030-0211', at: '2026-10-30 18:30', kind: 'cash', cat: 'store', title: '到店消费', activity: '中心店 · 收银', amount: 336, points: 33.6, staff: '陈宇', order: '1001400-2610301830211-001', method: '微信支付',
            goods: [['保湿精华', '30ml', 168, 1, '6971383270264'], ['爽肤水', '150ml', 138, 1, '6971383270271'], ['补水面膜', '单片', 30, 1, '6971383270288']] },
        // —— 付款退款（预售 / 特价订单）——
        { no: 'YS-20261130-0063', at: '2026-11-30 17:55', kind: 'pay', cat: 'pay', title: '预售付款', activity: '冬日修护套装预售', amount: 299, method: '微信支付', trade: 'done', state: '支付成功 · 已核销' },
        { no: 'TJ-20261128-0049', at: '2026-11-28 10:02', kind: 'pay', cat: 'pay', title: '特价付款', activity: '会员焕肤特价套餐', amount: 199, method: '微信支付', trade: 'wait', state: '支付成功 · 待核销' },
        { no: 'TJ-20261120-0031', at: '2026-11-20 09:40', kind: 'pay', cat: 'refund', title: '特价退款', activity: '秋季修护特价套餐', amount: 159, method: '退款原路返回', trade: 'refund', reason: '库存不足', state: '退款成功' },
        { no: 'YS-20261118-0009', at: '2026-11-18 10:58', kind: 'pay', cat: 'pay', title: '预售付款', activity: '冬季面部护理预售', amount: 299, method: '微信支付', trade: 'wait', state: '支付成功 · 待核销' },
        { no: 'TJ-20261105-0031', at: '2026-11-05 19:22', kind: 'pay', cat: 'pay', title: '特价付款', activity: '秋季修护特价套餐', amount: 159, method: '微信支付', trade: 'refund', reason: '库存不足', state: '已退款' }
    ];

    /* 积分佣金按「有没有好友」拆成分享佣金 / 本人参与；每月分享并入领取 */
    /** 没指定首图的记录按商品 / 活动名挑一张护肤品图（演示用，正式版取活动产品首图） */
    const PICK = [[/BB霜/, 'cream'], [/面膜/, 'mask'], [/精华/, 'serum'], [/洁面|洗面|慕斯/, 'cleanser'], [/防晒/, 'sunscreen'], [/爽肤水|水润/, 'toner'], [/霜/, 'cream']];
    const SKIN = ['serum', 'cream', 'toner', 'mask', 'cleanser', 'sunscreen'];
    function pickImg(r) {
        const text = (r.goods ? r.goods.map(function (g) { return g[0]; }).join(' ') + ' ' : '') + r.activity;
        const hit = PICK.find(function (p) { return p[0].test(text); });
        return hit ? hit[1] : SKIN[parseInt(r.no.slice(-4), 10) % SKIN.length];   // 无商品名的活动：轮换护肤品图
    }

    // 样例收银单与参与记录显式关联，不用昵称、脱敏电话或活动标题猜测关联。
    const demoReceipts = {
        'YJ-20261201-0090': { order: 'POS-C-1201-0090', via: 'YJ-20261202-0108', store: '妮采专柜 · 万象城店', method: '微信支付' },
        'YJ-20261127-0040': { order: 'POS-C-1127-0040', store: '妮采专柜 · 万象城店', method: '微信支付' },
        'YJ-20261028-0110': { order: 'POS-C-1028-0110', store: '妮采专柜 · 万象城店', method: '微信支付' }
    };
    INITIAL.forEach(function (r) {
        if (demoReceipts[r.no]) r.receipt = demoReceipts[r.no];
        if (r.kind === 'cash' && !r.trade) r.trade = 'done';   // 到店消费（收银）都是已成交
        r.img = 'assets/draw/real/' + ((r.product && r.product.image) || IMG[r.no] || pickImg(r)) + '.png';
        if ((r.kind === 'cash' && r.cat === 'store') || r.receipt) {
            r.goods.forEach(function (g) {
                const match = PICK.find(function (pattern) { return pattern[0].test(g[0]); });
                g[5] = 'assets/draw/real/' + (match ? match[1] : 'giftbox') + '.png';
            });
        }
        if (r.kind !== 'pc') return;
        r.kind = r.friend ? (r.commission == null ? 'sharep' : 'share') : 'self';
        if (r.kind === 'share' && TABS[0].subs[r.cat] && !r.sub) r.sub = 'act';
        if (r.cat === 'monthly') r.cat = 'gift';
    });

    function clone(list) { return JSON.parse(JSON.stringify(list)); }
    function day(text) { return text.slice(0, 10); }
    function minusDays(text, n) {
        const d = new Date(day(text) + 'T00:00:00');
        d.setDate(d.getDate() - n + 1);
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    /** 时间范围 → [起, 止]（含当天）；custom 用 range = { from, to } */
    function window_(period, range) {
        if (period === 'custom' && range && range.from && range.to) return [range.from, range.to];
        const p = PERIODS.find(function (x) { return x[0] === period; }) || PERIODS[1];
        return [minusDays(NOW, p[2] || 30), day(NOW)];
    }

    function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

    /** 自定义时间里的快捷选项：[名称, 起, 止]（周一为一周开始） */
    function quickRanges() {
        const today = new Date(day(NOW) + 'T00:00:00');
        const y = today.getFullYear(), m = today.getMonth();
        const shift = function (n) { const d = new Date(today); d.setDate(d.getDate() + n); return d; };
        return [
            ['今天', ymd(today), ymd(today)],
            ['昨天', ymd(shift(-1)), ymd(shift(-1))],
            ['本周', ymd(shift(-((today.getDay() + 6) % 7))), ymd(today)],
            ['本月', ymd(new Date(y, m, 1)), ymd(today)],
            ['上月', ymd(new Date(y, m - 1, 1)), ymd(new Date(y, m, 0))],
            ['今年', y + '-01-01', ymd(today)],
            ['去年', (y - 1) + '-01-01', (y - 1) + '-12-31']
        ];
    }

    function inWindow(record, win) { const d = day(record.at); return d >= win[0] && d <= win[1]; }

    /** 商品同义词：会员记的叫法和小票上的名字不一样（客户举例：想找哪天买的洗面奶、BB霜） */
    const SYNONYMS = [['洗面奶', '洁面', '洗脸'], ['bb霜', 'bb', '遮瑕', '隔离'], ['爽肤水', '化妆水', '柔肤水'], ['面霜', '乳霜', '眼霜'],
        ['精华', '精华液', '原液'], ['防晒', '防晒霜', '防晒乳'], ['面膜', '贴片']];

    /** 关键字 → 要匹配的词（含同义词），小写 */
    function variants(keyword) {
        const k = keyword.toLowerCase();
        const out = [k];
        SYNONYMS.forEach(function (group) {
            if (group.some(function (w) { return k.indexOf(w) >= 0 || (w.length > 1 && w.indexOf(k) >= 0); })) {
                group.forEach(function (w) { if (w.length > 1 && out.indexOf(w) < 0) out.push(w); });
            }
        });
        return out;
    }

    function matches(record, keyword) {
        if (!keyword) return true;
        const text = [record.no, record.title, record.activity, record.friend && record.friend.name, record.friend && record.friend.phone,
            (record.goods || []).map(function (g) { return g[0]; }).join(' ')].join(' ').toLowerCase();
        return variants(keyword).some(function (v) { return text.indexOf(v) >= 0; });
    }

    /** 记录里命中关键字的商品名（列表行高亮用） */
    function matchedGoods(record, keyword) {
        if (!record.goods) return [];
        const vs = keyword ? variants(keyword) : [];
        return record.goods.map(function (g) { return g[0]; }).filter(function (name) {
            return vs.some(function (v) { return name.toLowerCase().indexOf(v) >= 0; });
        });
    }

    /** 列表查询：q = { tab, cat, period, range, keyword }，按时间倒序 */
    function rewardRecord(r, tab) {
        if (r.kind === 'cash' || r.kind === 'pay') return r.kind === tab ? r : null;
        const shared = r.kind === 'share' || r.kind === 'sharep';
        if (tab === (shared ? 'share' : 'selfc') && r.commission != null) {
            const { points, ...rest } = r;
            return { ...rest, kind: tab };
        }
        if (tab === (shared ? 'sharep' : 'self') && r.points) {
            const { commission, ...rest } = r;
            return { ...rest, kind: tab };
        }
        return null;
    }

    function query(records, q) {
        const win = window_(q.period, q.range);
        return records.map(r => rewardRecord(r, q.tab)).filter(function (r) {
            return r && (q.cat === 'all' || !q.cat || r.cat === q.cat) && (!q.sub || q.sub === 'all' || r.sub === q.sub) &&
                inWindow(r, win) && matches(r, q.keyword);
        }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    }

    /** 实得佣金：好友下单类分享要等交易成功才算；等待交易 / 退款 / 拒绝都不计 */
    function earned(r) { return !r.trade || r.trade === 'done' ? r.commission || 0 : 0; }
    function sumEarned(list) { return Math.round(list.reduce(function (s, r) { return s + earned(r); }, 0) * 100) / 100; }

    function sum(list, key) { return Math.round(list.reduce(function (s, r) { return s + (r[key] || 0); }, 0) * 100) / 100; }

    /** 顶部汇总：两个数字，随页签变化；第 4 项 'friends' 表示可点开好友排行 */
    function summary(tab, list) {
        if (tab === 'share') return [['分享佣金', sumEarned(list), 'money'], ['分享好友', friends(list).length, 'people', 'friends']];
        if (tab === 'sharep') return [['分享积分', sum(list, 'points'), 'points'], ['分享好友', friends(list).length, 'people']];
        if (tab === 'self') return [['参与积分', sum(list, 'points'), 'points']];
        if (tab === 'selfc') return [['参与佣金', sumEarned(list), 'money']];
        if (tab === 'cash') {
            const ok = list.filter(function (r) { return r.trade === 'done' || r.trade === 'wait'; });   // 拒绝 / 退款不计入
            return [['消费金额', sum(ok, 'amount'), 'money'], ['获得积分', sum(ok, 'points'), 'points']];
        }
        return [['付款', sum(list.filter(function (r) { return r.cat === 'pay'; }), 'amount'), 'money'],
            ['退款', sum(list.filter(function (r) { return r.cat === 'refund'; }), 'amount'), 'money']];
    }

    /** 钱从哪来：所选时间内 分享佣金 / 本人参与佣金 / 分享积分 / 参与积分 / 获得积分合计（只算实得，待到账、已取消不计） */
    function income(records, period, range) {
        const q = { cat: 'all', period: period, range: range, keyword: '' };
        const share = query(records, Object.assign({ tab: 'share' }, q));
        const sharep = query(records, Object.assign({ tab: 'sharep' }, q));
        const self = query(records, Object.assign({ tab: 'self' }, q));
        const selfc = query(records, Object.assign({ tab: 'selfc' }, q));
        const out = { share: sumEarned(share), self: sumEarned(selfc), sharePts: sum(sharep, 'points'), selfPts: sum(self, 'points'), points: sum(share.concat(sharep, self), 'points') };
        out.total = Math.round((out.share + out.self) * 100) / 100;
        return out;
    }

    /** 首页钱包条滚动的「新进账」：最近 n 笔实得佣金 */
    const VERB = { signin: '签到', draw: '参与抽奖', gift: '领取月礼', presale: '参与预售', special: '参与特价',project:'参与项目' };
    function feed(records, n) {
        return records.filter(function (r) { return (r.kind === 'share' || r.kind === 'self') && earned(r) > 0; })
            .sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, n || 3)
            .map(function (r) {
                const what = !r.friend ? r.title : r.friend.name + (r.sub === 'buy' ? '通过你的分享到店购物' : '通过你的分享' + (VERB[r.cat] || '参与活动'));
                return { no: r.no, text: what, amount: earned(r) };
            });
    }

    /** 列表上方统计条：跟着页签 / 分类 / 搜索 / 时间走；消费记录不计拒绝、退款 */
    function stats(tab, list) {
        if (tab === 'pay') {
            return [['付款', sum(list.filter(function (r) { return r.cat === 'pay'; }), 'amount'), 'money'],
                ['退款', sum(list.filter(function (r) { return r.cat === 'refund'; }), 'amount'), 'money']];
        }
        if (tab === 'cash') {
            const ok = list.filter(function (r) { return r.trade === 'done' || r.trade === 'wait'; });
            return [['消费', sum(ok, 'amount'), 'money'], ['积分', sum(ok, 'points'), 'points']];
        }
        if (tab === 'sharep' || tab === 'self') return [['积分', sum(list, 'points'), 'points']];
        return [['佣金', sumEarned(list), 'money']];
    }

    /** 按好友汇总分享佣金（只算时间范围内、带 friend 的积分佣金记录），佣金高的在前 */
    function friends(list) {
        const map = {};
        list.forEach(function (r) {
            if (!r.friend) return;
            const key = r.friend.name;
            if (!map[key]) map[key] = { friend: r.friend, commission: 0, count: 0, last: r, records: [] };
            const item = map[key];
            item.commission = Math.round((item.commission + earned(r)) * 100) / 100;
            item.count += 1;
            item.records.push(r);
            if (r.at > item.last.at) item.last = r;
        });
        return Object.keys(map).map(function (k) { return map[k]; })
            .sort(function (a, b) { return b.commission - a.commission || (a.last.at < b.last.at ? 1 : -1); });
    }

    /** 好友排行的数据源：时间范围内的分享佣金记录 */
    function friendRecords(records, q) {
        return query(records, { tab: 'share', cat: 'all', period: q.period, range: q.range, keyword: q.keyword });
    }

    /** 二级分类条数（如 活动消费 → 特价 / 预售） */
    function subCounts(records, q) {
        const counts = {};
        query(records, { tab: q.tab, cat: q.cat, sub: 'all', period: q.period, range: q.range, keyword: q.keyword })
            .forEach(function (r) { counts[r.sub] = (counts[r.sub] || 0) + 1; counts.all = (counts.all || 0) + 1; });
        return counts;
    }

    /** 每个分类的条数（分类标签上的角标） */
    function referralOrders(records, source, asOf = NOW) {
        const end = day(asOf);
        const start = String(Number(end.slice(0,4))-1) + end.slice(4);
        const ref = source.receipt?.via || source.no;
        const share = records.find(r => r.no === ref && r.sub !== 'buy' && r.friend);
        const seen = new Set();
        const orders = records.filter(r => {
            if (r.sub !== 'buy' || r.trade !== 'done' || !r.receipt?.order || !r.friend) return false;
            if ((r.receipt.via || r.no) !== ref || day(r.at) <= start || day(r.at) > end) return false;
            if (seen.has(r.receipt.order)) return false;
            seen.add(r.receipt.order);
            return true;
        }).sort((a,b) => a.at.localeCompare(b.at));
        // 一次分享可能带来多笔购买，分享奖励只记在第一笔有效订单上。
        return orders.map((r,i) => ({
            ...r, ...r.receipt, amount:r.orderAmount,
            shareReward: i === 0 && share ? earned(share) : 0,
            buyReward: earned(r),
            rewardPoints: Number(r.points || 0) + (i === 0 && share ? Number(share.points || 0) : 0)
        })).reverse();
    }

    function catCounts(records, q) {
        const counts = {};
        query(records, { tab: q.tab, cat: 'all', period: q.period, range: q.range, keyword: q.keyword })
            .forEach(function (r) { counts[r.cat] = (counts[r.cat] || 0) + 1; counts.all = (counts.all || 0) + 1; });
        return counts;
    }

    return { referralOrders: referralOrders, NOW: NOW, PERIODS: PERIODS, TABS: TABS, OLD_MEMBER: OLD_MEMBER, BUY_NOTE: BUY_NOTE, WAIT_TRADE: WAIT_TRADE, earned: earned, NEW_MEMBER: NEW_MEMBER, SHARE_TITLE: SHARE_TITLE, INITIAL: INITIAL, clone: clone, window: window_, query: query, rewardRecord: rewardRecord, summary: summary, stats: stats, income: income, feed: feed, friends: friends, friendRecords: friendRecords, catCounts: catCounts, subCounts: subCounts, matchedGoods: matchedGoods, quickRanges: quickRanges };
});
