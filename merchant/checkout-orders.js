// 商户首页和收银订单共用同一组演示订单，按订单编号保存已读状态。
window.CheckoutOrders = (() => {
  'use strict';
  const localDateString = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const today = localDateString(new Date());
  const dateOffset = days => { const date = new Date(`${today}T12:00:00`); date.setDate(date.getDate() + days); return localDateString(date); };
  const checkoutRecords = [
    { memberId: 'MB-015', customer: '周女士', phone: '137****2298', membership: { type: '小程序会员', locality: '本地会员', level: '普通会员' }, buyerStatus: '新客', cashier: '管理员', note: '无', discountAmount: 0, orderNo: `SK-${dateOffset(-1).replaceAll('-', '')}-0048`, date: dateOffset(-1), time: '19:46', amount: 180, activityType: '预售活动', activityName: '冬日修护套装预售', products: [{ name: '冬日修护精华', specification: '30ml', barcode: '待补充', imageVariant: 'bottle', unitPrice: 120, quantity: 1, amount: 120 }, { name: '冬季修护面膜', specification: '5片装', barcode: '待补充', imageVariant: 'jar', unitPrice: 60, quantity: 1, amount: 60 }], sharePerson: '曹红梅', sharePersonMemberId: 'MB-006', sharePersonPhone: '158****5438', sharePersonMembership: { level: '一级会员' }, status: '支付成功' },
    { memberId: 'MB-007', customer: '梁小会', phone: '180****7649', membership: { type: '小程序会员', locality: '本地会员', level: '二级会员' }, buyerStatus: '老客', cashier: '管理员', note: '无', discountAmount: 0, orderNo: `SK-${dateOffset(-2).replaceAll('-', '')}-0192`, date: dateOffset(-2), time: '16:24', amount: 100, activityType: '抽奖活动', activityName: '冬日会员幸运抽奖', products: [{ name: '冬季面部护理体验卡', specification: '单次护理', barcode: '待补充', imageVariant: 'bottle', unitPrice: 100, quantity: 1, amount: 100 }], sharePerson: '贾立娇', sharePersonMemberId: 'MB-014', sharePersonPhone: '135****6214', sharePersonMembership: { level: '普通会员' }, status: '支付成功' },
    { memberId: 'MB-008', customer: '赵芝淑', phone: '137****7664', membership: { type: '收银会员', locality: '本地会员', level: '普通会员' }, cashier: '管理员', note: '无', discountAmount: 0, orderNo: `SK-${dateOffset(-3).replaceAll('-', '')}-0108`, date: dateOffset(-3), time: '12:10', amount: 99, activityType: '普通收银', activityName: '门店到店购买', products: [{ name: '舒缓洁面乳', specification: '100ml', barcode: '待补充', imageVariant: 'bottle', unitPrice: 99, quantity: 1, amount: 99 }], sharePerson: '', status: '支付成功' }
  ];

  const key = 'merchant.checkout.seen';
  const seen = new Set();
  function sync(){
    try{
      const stored = JSON.parse(localStorage.getItem(key));
      if(Array.isArray(stored)) stored.forEach(id => seen.add(id));
    }catch{}
  }
  sync();
  const from = new Date(today+'T12:00:00');
  from.setFullYear(from.getFullYear()-1);
  const start = localDateString(from);
  const recent = checkoutRecords.filter(o => o.date>=start && o.date<=today);
  function isNew(order){ return !seen.has(order.orderNo); }
  function read(order){
    sync();
    seen.add(order.orderNo);
    try{ localStorage.setItem(key, JSON.stringify([...seen].slice(-500))); }catch{}
  }
  return {records:checkoutRecords, recent, isNew, read, sync, key};
})();
