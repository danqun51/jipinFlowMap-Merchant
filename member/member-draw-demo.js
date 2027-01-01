/* 抽奖链接 · 演示切换（只为客户体验各种情况，正式版不存在）
   右侧竖排「演示切换」→ 底部弹层列出体验流程，点哪个就从头开始走哪个 */
(function (root) {
  'use strict';

  const SCENARIOS = [
    { key: 'new', title: '新客体验流程', desc: '没填过资料的都算新客：定位授权 → 手机号授权 → 头像昵称 → 抽奖 → 选择店员 → 填写资料 → 领取成功', set: { user: 'new', draw: 'win', claim: 'ok' } },
    { key: 'nickfail', title: '昵称抓取失败', desc: '新客授权时微信昵称没取到：昵称留空，手动补填后再填真实姓名', set: { user: 'new', draw: 'win', claim: 'ok', nickFail: true } },
    { key: 'old', title: '老客体验流程', desc: '填过资料：直接抽奖，选择店员后直接领取成功，不用再填资料', set: { user: 'old', draw: 'win', claim: 'ok' } },
    { key: 'zombie', title: '僵尸粉体验流程', desc: '3 年未活跃：抽中后逐项核对手机号、单位、地址，再领取', set: { user: 'zombie', draw: 'win', claim: 'ok' } },
    { key: 'thanks', title: '没抽中（谢谢惠顾）', desc: '商户只传 7 个奖品时，空位自动补「谢谢惠顾」：抽到提示差一点，今天次数用完', set: { user: 'old', draw: 'thanks', claim: 'ok' } },
    { key: 'soldout', title: '名额售罄体验流程', desc: '抽中的礼品已被抽完：弹出「名额已经没有了」', set: { user: 'old', draw: 'soldout', claim: 'ok' } },
    { key: 'done', title: '今日已抽过 · 已领取', desc: '今天抽中并领取了：剩余 0 次，中奖记录里有今天的奖品；点抽奖提示明天再来，可直接查看奖品', set: { user: 'old', draw: 'done', claim: 'ok', today: 'claimed' } },
    { key: 'pending', title: '今日已抽过 · 未领取', desc: '今天抽中但中途退出没领：再进来提示奖品还没领，一键继续领取', set: { user: 'old', draw: 'done', claim: 'ok', today: 'unclaimed' } },
    { key: 'fail', title: '领取失败', desc: '提交时网络异常：提示失败就结束，奖品保留在中奖记录里，下次点「去领取」重新来', set: { user: 'new', draw: 'win', claim: 'fail' } }
  ];
  let current = 'new';

  function sheetHtml() {
    return '<div class="dd-mask" hidden><div class="dd-sheet">' +
      '<header><h3>幸运抽奖 · 演示</h3><button type="button" data-fold>收起</button></header>' +
      '<p class="dd-intro">抽奖链接流程：抽奖 → 立即领取 → 选择店员 → 填写资料 → 领取成功 → 查看详情。不同用户进入时登录流程不同。</p>' +
      '<h4>体验流程（点击后从头开始）</h4>' +
      '<div class="dd-list">' + SCENARIOS.map(function (s) {
        return '<button type="button" data-scene="' + s.key + '"' + (s.key === current ? ' class="on"' : '') + '><b>' + s.title + '</b><small>' + s.desc + '</small></button>';
      }).join('') + '</div></div></div>';
  }

  /* 抽奖页每次渲染后调用：把演示入口挂进页面（随抽奖页一起显示 / 隐藏） */
  function mount(page, restart) {
    const box = document.createElement('div');
    box.innerHTML = '<button type="button" class="dd-fab">演示切换</button>' + sheetHtml();
    page.appendChild(box);
    const mask = box.querySelector('.dd-mask');
    box.querySelector('.dd-fab').addEventListener('click', function () { mask.hidden = false; });
    mask.addEventListener('click', function (event) {
      if (event.target === mask || event.target.closest('[data-fold]')) { mask.hidden = true; return; }
      const btn = event.target.closest('[data-scene]');
      if (!btn) return;
      current = btn.getAttribute('data-scene');
      const scene = SCENARIOS.filter(function (s) { return s.key === current; })[0];
      console.log('[DRAW_DEMO] ⚙ scenario:', current);
      root.MemberDrawFlow.setScenario(scene.set);
      restart();
    });
  }

  root.MemberDrawDemo = { mount: mount };
})(window);
