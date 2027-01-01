// 本项目独立入口，与总部、代理商、合伙人项目分别配置。
(function (root) {
  const application = Object.freeze({
    id: 'merchant',
    title: '商户端可点击交互稿',
    portalEntry: 'store',
    portalEntries: Object.freeze(['partner', 'store'])
  });
  if (typeof module === 'object' && module.exports) module.exports = application;
  if (root) root.MerchantPrototypeApplication = application;
})(typeof window === 'object' ? window : null);
