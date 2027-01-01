/* 签到页「连签 7 天」进度条（12-06 换皮）：和首页签到弹窗同一套规则——连签第 1~6 天每天得积分，第 7 天开惊喜礼盒
   只读页面上已有的数据（#heroStreak 连签天数、日历里今天那格是否已签、#quizPoint 今日积分），不改 sign.js 的流程；
   签到成功后连签天数一变，这里跟着重画（已签的格子变成玫瑰色打勾，弹一下） */
(function () {
  'use strict';

  const TAG = '[SIGN_SKIN]';
  const COIN = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="url(#sgGold)"/><circle cx="20" cy="20" r="12.5" fill="none" stroke="rgba(255,248,220,.85)" stroke-width="1.6"/>' +
    '<path d="M15 13l5 7 5-7M20 20v8.5M15.8 21.6h8.4M15.8 25.4h8.4" fill="none" stroke="#b06d17" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2L18.5 8" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const GIFT = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2" fill="url(#sgRose)"/><rect x="3.5" y="7.5" width="17" height="4.2" rx="1.6" fill="url(#sgRose)"/>' +
    '<rect x="10.8" y="7.5" width="2.4" height="13" fill="url(#sgGold)"/>' +
    '<path d="M12 7.6c-1.2-2.6-4.6-3.4-4.9-1.6-.2 1.4 2.1 1.7 4.9 1.6zM12 7.6c1.2-2.6 4.6-3.4 4.9-1.6.2 1.4-2.1 1.7-4.9 1.6z" fill="url(#sgGold)" stroke="#c9822a" stroke-width=".6"/></svg>';
  let signedToday = false;
  let lastKey = '';

  function $(id) { return document.getElementById(id); }
  function log(step, data) { console.log(TAG + ' ' + step, data === undefined ? '' : data); }

  function render() {
    const strip = $('wkStrip');
    if (!strip) return;
    const streak = parseInt(($('heroStreak') || {}).textContent, 10) || 0;
    const today = document.querySelector('#calGrid .cell.today');
    if (today) signedToday = today.classList.contains('done');   // 翻到别的月时看不到今天：沿用上次的
    const pt = (String(($('quizPoint') || {}).textContent || '').match(/\d+/) || ['30'])[0];
    let n = streak % 7;
    if (streak > 0 && n === 0 && signedToday) n = 7;
    const key = n + '|' + signedToday + '|' + pt;
    if (key === lastKey) return;
    const grew = lastKey && n > Number(lastKey.split('|')[0]);
    lastKey = key;
    let html = '';
    for (let i = 0; i < 7; i++) {
      const gift = i === 6;
      const done = i < n;
      const now = i === n && !signedToday;
      const cls = 'wk-d' + (done ? ' is-done' : now ? ' is-today' : '') + (gift ? ' is-gift' : '') + (grew && i === n - 1 ? ' is-new' : '');
      const ico = done ? CHECK : gift ? GIFT : COIN;
      const val = gift ? '惊喜礼' : '+' + pt;
      html += '<li class="' + cls + '"><span class="wk-box"><i class="wk-ico">' + ico + '</i><b>' + val + '</b></span><em>' + (now ? '今天' : '第' + (i + 1) + '天') + '</em></li>';
    }
    strip.innerHTML = html;
    strip.style.setProperty('--p', Math.min(n, 6) / 6);
    const left = $('wkLeft');
    if (left) left.innerHTML = n >= 7 ? '惊喜礼盒已解锁' : '再签 <b>' + (7 - n) + '</b> 天开礼盒';
    log('⚙ week', { streak: streak, n: n, signedToday: signedToday });
  }

  function boot() {
    render();
    const watch = new MutationObserver(render);
    ['heroStreak', 'calGrid'].forEach(function (id) { const el = $(id); if (el) watch.observe(el, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] }); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
