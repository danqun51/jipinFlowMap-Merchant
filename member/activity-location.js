// 交互原型仅模拟授权。各活动的允许和拒绝按钮由原有流程处理。
// 桌面预览面板复用当前弹窗的允许按钮，不读取设备信息。
(function () {
  if (window.frameElement?.id !== 'mfFrame') return;
  window.previewLocation = function () {
    const allow = document.querySelector(
      '#gfLocation:not([hidden]) [data-gf="locYes"], #locSheet:not([hidden]) [data-cl="locAllow"]'
    );
    if (!allow) return false;
    allow.click();
    return true;
  };
})();
