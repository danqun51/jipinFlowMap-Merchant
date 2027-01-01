// 总部小程序：此文件独立维护本端的登录身份、文案与入口配置。
(function (root) {
  const config = Object.freeze({
  "id": "headquarters",
  "title": "总部小程序",
  "subtitle": "总部负责人、管理员、业务员及内勤员工独立登录",
  "hero": "总部工作台登录",
  "heroNote": "店铺审核 · 代理商授权 · 合伙人与资金管理",
  "icon": "shield-check",
  "defaultRole": "总部",
  "roles": {
    "总部": "总部登录",
    "总管": "职业经理人登录",
    "业务": "业务员登录",
    "员工": "内勤员工登录"
  },
  "defaultAccount": "13900001028",
  "businessAccount": "13900001035",
  "managerAccount": "13900001041",
  "workbenchTitle": "总部工作台"
});
  if (typeof module === 'object' && module.exports) module.exports = config;
  if (root) root.MerchantHeadquartersMiniProgram = config;
})(typeof window === 'object' ? window : null);
