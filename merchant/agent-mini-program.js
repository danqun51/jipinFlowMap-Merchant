// 代理商小程序：此文件独立维护本端的登录身份、文案与入口配置。
(function (root) {
  const config = Object.freeze({
  "id": "agent",
  "title": "代理商小程序",
  "subtitle": "代理商、管理员（职业经理人）、业务员及内勤员工独立登录",
  "hero": "代理商工作台登录",
  "heroNote": "名下店铺 · 合伙人管理 · 代店打款 · 账户充值",
  "icon": "building-2",
  "defaultRole": "代理商",
  "roles": {
    "代理商": "代理商登录",
    "总管": "管理员（职业经理人）登录",
    "业务": "代理商业务登录",
    "员工": "内勤员工登录"
  },
  "defaultAccount": "13900001005",
  "businessAccount": "13900001006",
  "workbenchTitle": "代理商工作台"
});
  if (typeof module === 'object' && module.exports) module.exports = config;
  if (root) root.MerchantAgentMiniProgram = config;
})(typeof window === 'object' ? window : null);
