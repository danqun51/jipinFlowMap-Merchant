// 灵动拨号器暂由商户仓库托管，使用独立页面和本端入口。
(function (root) {
  const application = Object.freeze({ id: 'outbound', title: '灵动拨号器交互图', portalEntry: 'outbound' });
  if (typeof module === 'object' && module.exports) module.exports = application;
  if (root) root.MerchantPrototypeApplication = application;
})(typeof window === 'object' ? window : null);
