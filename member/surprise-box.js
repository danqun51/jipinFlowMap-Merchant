/* 每日签到和积分兑换共用的拆礼盒开场。整只礼盒只有一个操作焦点。 */
(function (root) {
'use strict';
/* 礼盒：主题浅底色的盒子 + --acc2 色丝带（颜色跟活动页主题走） */
const BOX_SVG = `<svg viewBox="0 0 160 160" aria-hidden="true"><defs>
  <linearGradient id="spB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--surf)"/><stop offset="1" style="stop-color:var(--surf2)"/></linearGradient>
  <linearGradient id="spL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--surf)"/><stop offset="1" style="stop-color:var(--surf2)"/></linearGradient>
  <linearGradient id="spG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--acc2)"/><stop offset=".5" style="stop-color:color-mix(in srgb,var(--acc2) 55%,#fff)"/><stop offset="1" style="stop-color:var(--acc2)"/></linearGradient></defs>
  <ellipse cx="80" cy="151" rx="54" ry="6" fill="#000" opacity=".35"/>
  <g><rect x="26" y="70" width="108" height="76" rx="6" fill="url(#spB)"/><rect class="sb-shade" x="110" y="70" width="24" height="76" opacity=".06"/><rect x="72" y="70" width="16" height="76" fill="url(#spG)"/><rect class="sb-shade" x="26" y="70" width="108" height="8" opacity=".12"/></g>
  <g class="sp-lid"><rect x="18" y="50" width="124" height="24" rx="5" fill="url(#spL)"/><rect class="sb-shade" x="18" y="68" width="124" height="6" opacity=".05"/><rect x="72" y="50" width="16" height="24" fill="url(#spG)"/>
    <path d="M80 51c-7-17-32-25-36-12-3 10 15 14 36 12z" fill="url(#spG)"/><path d="M80 51c7-17 32-25 36-12 3 10-15 14-36 12z" fill="url(#spG)"/><circle cx="80" cy="50" r="6.5" style="fill:var(--acc2)"/></g>
</svg>`;
function box(title) {
  return `<i class="sp-rays" aria-hidden="true"></i>
    <div class="sp-closed">
      <p class="sp-hi" id="spT" tabindex="-1" autofocus>${title}</p>
      <button type="button" class="sp-trigger" data-cl="spOpen" aria-label="拆开惊喜">
        <span class="sp-box">${BOX_SVG}</span>
        <span class="sp-btn">拆</span>
      </button>
    </div>`;
}
root.MemberSurprise = { box };
})(window);
