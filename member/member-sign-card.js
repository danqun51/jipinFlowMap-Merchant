/* 首页与签到邀请共用同一张卡，连签进度和奖励由入口传入。 */
(function (root) {
  'use strict';

  function weekHtml(n, signed, point) {
    let html = '';
    for (let i = 0; i < 7; i++) {
      const today = !signed && i === n;
      if (i < n) html += '<li class="done"><i></i><span>' + (i + 1) + '天</span></li>';
      else if (i === 6) html += '<li class="gift"><i><img src="assets/draw/giftbox.png" alt=""></i><span>惊喜礼</span></li>';
      else html += '<li' + (today ? ' class="today"' : '') + '><i>' + (point ? '+' + point : i + 1) + '</i><span>' + (today ? '今天' : (i + 1) + '天') + '</span></li>';
    }
    return html;
  }

  function html({ streak, point, cash, signed = false, home = false }) {
    const n = signed && streak && streak % 7 === 0 ? 7 : streak % 7;
    const reward = (point > 0 ? '<span><b>+' + Number(point) + '</b>积分</span>' : '') +
      (cash > 0 ? '<span><b>+¥' + Number(cash).toFixed(2) + '</b>现金</span>' : '');
    const action = home
      ? '<a class="sp-go" href="sign.html?go=1" data-sp-go><span>立即签到</span></a>'
      : '<button type="button" class="sp-go" data-sp-go><span>' + (signed ? '查看签到奖励' : '立即签到') + '</span></button>';
    return '<div class="sp-box"' + (home ? ' role="dialog" aria-label="每日签到"' : ' tabindex="-1" autofocus') + '>' +
      '<div class="sp-card">' +
        '<div class="sp-top"><i class="sp-rays"></i><i class="sp-glow"></i>' +
          '<img class="sp-gift" src="assets/draw/giftbox.png" alt="">' +
          '<img class="sp-c c1" src="assets/draw/coin.png" alt=""><img class="sp-c c2" src="assets/draw/coin.png" alt=""><img class="sp-c c3" src="assets/draw/coin.png" alt="">' +
          '<img class="sp-st t1" src="assets/reward/sparkle.png" alt=""><img class="sp-st t2" src="assets/reward/sparkle.png" alt="">' +
        '</div>' +
        '<div class="sp-body">' +
          '<p class="sp-kicker">' + (streak ? '已连续签到 <b>' + streak + '</b> 天' : '从今天开始连续签到') + '</p>' +
          '<h3>' + (signed ? '今日已签到' : '今日签到礼已备好') + '</h3>' +
          (reward ? '<p class="sp-gain">' + reward + '</p>' : '') +
          '<ol class="sg-week" style="--progress:' + Math.min(n, 6) / 6 + '">' + weekHtml(n, signed, point) + '</ol>' +
          '<p class="sp-tip">' + (n === 7 ? '惊喜礼盒已解锁' : '再签 <b>' + (7 - n) + '</b> 天，开启惊喜礼盒') + '</p>' +
          action +
        '</div>' +
      '</div>' +
      '<button type="button" class="sp-x" data-sp-close aria-label="关闭"></button>' +
    '</div>';
  }
  root.MemberSignCard = { html };
})(window);
