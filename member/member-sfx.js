/* 原型音效：window.ncSfx(name) 播放 assets/sfx/<name>.mp3，并广播 nc-sfx 事件（录演示视频时按事件时间混音）
   12-05：普通按钮不再响，只有重点活动按钮（签到、免费领取、主推、抽奖、提现确认等，见 KEY）播「tap」；抽奖、弹窗动画自己的音效不变
   浏览器要求先有一次用户点击才能出声，开屏动画在此之前静音属正常 */
(function (root) {
  'use strict';

  const NAMES = ['tap', 'tick', 'whoosh', 'win', 'coin', 'soft'];
  const pool = {};

  NAMES.forEach(function (name) {
    const audio = new Audio('assets/sfx/' + name + '.mp3');
    audio.preload = 'auto';
    pool[name] = audio;
  });

  root.ncSfx = function (name) {
    root.dispatchEvent(new CustomEvent('nc-sfx', { detail: name }));
    const base = pool[name];
    if (!base) return;
    const audio = base.cloneNode();
    audio.volume = name === 'tick' ? 0.5 : 0.9;
    const playing = audio.play();
    if (playing && playing.catch) playing.catch(function () { /* 未授权自动播放时静默 */ });
  };

  /* 重点活动按钮：签到弹窗与入口、免费领取、主推卡按钮、特价 / 预售入口、幸运抽奖入口、确认提现，或带 data-sfx 的元素 */
  const KEY = '[data-sfx], .sp-go, .sp-fab, .gm-btn, .bt-go, .duo, a[data-act="draw"], .wd-submit';
  document.addEventListener('click', function (event) {
    if (event.target.closest && event.target.closest(KEY)) root.ncSfx('tap');
  }, true);
})(window);
