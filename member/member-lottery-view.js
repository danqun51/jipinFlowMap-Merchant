(function (root, factory) {
  const api = factory(root.MemberLotteryAssets || {}, root.MemberLotteryData || {});
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MemberLotteryView = api;
})(typeof window === 'object' ? window : globalThis, function (assets, data) {
  'use strict';

  function chipOf(state) {
    const map = {
      review: ['review', '待核销'],
      audited: ['audited', '已审核'],
      dead: ['dead', '已失效'],
      rejected: ['rejected', '已拒绝']
    };
    const item = map[state] || map.dead;
    return '<span class="chip ' + item[0] + '">' + (assets.CHIP_SVG[item[0]] || '') + item[1] + '</span>';
  }

  function claimTimeOf(record) {
    if (record.state === 'audited') {
      if (record.claimedAt) return record.claimedAt + '<span class="tag-done">已领取</span>';
      return '<span class="muted">待领取</span>';
    }
    if (record.state === 'review') {
      if (record.claimStart && record.claimEnd) return record.claimStart + '<span class="to">至</span>' + record.claimEnd;
      return '<span class="muted">审核通过后领取</span>';
    }
    return '<span class="muted">' + (record.reason || (record.state === 'rejected' ? '审核未通过' : '超期未领取')) + '</span>';
  }

  function actionsOf(record) {
    return '<div class="actions"><div class="act-row">' +
      '<button class="btn btn-share" type="button" data-action="share" data-id="' + record.id + '">' + assets.ICON_SHARE + '分享好友</button>' +
      '<button class="btn btn-nav" type="button" data-action="nav" data-id="' + record.id + '">' + assets.ICON_NAV + '导航到店</button>' +
    '</div></div>';
  }

  function dueLeftOf(record) {
    return data.dueLeftText(record);
  }

  function dueTipOf(record) {
    if (record.state !== 'review' || !record.auditDue) return '';
    const left = dueLeftOf(record);
    return '<p class="due-tip">' + assets.ICON_CLOCK + '<span>审核截止 ' + record.auditDue + '</span>' +
      (left ? '<span class="left">' + left + '</span>' : '') + '</p>';
  }

  function thumbOf(record) {
    if (assets.PROD_IMG[record.id]) {
      return '<div class="thumb thumb-img" style="background-image:url(&quot;' + assets.PROD_IMG[record.id] + '&quot;)" aria-hidden="true"></div>';
    }
    return record.tone === 'green'
      ? '<div class="thumb green" aria-hidden="true">' + assets.CARD_SVG_GREEN + '</div>'
      : '<div class="thumb" aria-hidden="true">' + assets.CARD_SVG_BLUE + '</div>';
  }

  function cardTpl(record) {
    return '<article class="card" data-state="' + record.state + '" data-id="' + record.id + '">' +
      '<div class="card-head">' +
        '<button class="head-code" type="button" data-copy="' + record.code + '"><span class="k">编码</span><span class="v">' + record.code + '</span>' + assets.ICON_COPY + '</button>' +
        chipOf(record.state) +
      '</div>' +
      '<div class="c-block c-prod">' +
        '<div class="product">' + thumbOf(record) +
          '<div class="pinfo">' +
            '<h3 class="pname">' + record.name + '</h3>' +
            '<p class="prices"><span class="origin">¥' + record.origin.toFixed(2) + '</span><span class="free">¥0.00</span></p>' +
          '</div>' +
          '<button class="prod-more" type="button" data-action="detail" data-id="' + record.id + '">更多详情' + assets.ICON_CHEV + '</button>' +
        '</div>' +
        '<p class="pdesc">' + record.desc + '</p>' +
      '</div>' +
      dueTipOf(record) +
      '<dl class="data-row">' +
        '<div class="data-item"><dt>本次积分</dt><dd>' + record.points + '</dd></div>' +
        '<div class="data-item"><dt>领取次数</dt><dd>' + record.claimTimes + '</dd></div>' +
      '</dl>' +
      '<div class="info-list">' +
        '<p class="info-line"><span class="k">活动名称</span><span class="v">' + record.campaign + '</span></p>' +
        '<p class="info-line"><span class="k">下单时间</span><span class="v">' + record.orderTime + '</span></p>' +
        '<p class="info-line"><span class="k">领取时间</span><span class="v">' + claimTimeOf(record) + '</span></p>' +
      '</div>' +
      actionsOf(record) +
    '</article>';
  }

  function detailTpl(record) {
    return '<section class="d-sec d-hero">' +
        '<div class="d-head">' +
          '<button class="head-code" type="button" data-copy="' + record.code + '"><span class="k">编码</span><span class="v">' + record.code + '</span>' + assets.ICON_COPY + '</button>' +
          chipOf(record.state) +
        '</div>' +
        '<div class="c-block c-prod">' +
          '<div class="product">' + thumbOf(record) +
            '<div class="pinfo">' +
              '<h3 class="pname">' + record.name + '</h3>' +
              '<p class="prices"><span class="origin">¥' + record.origin.toFixed(2) + '</span><span class="free">¥0.00</span></p>' +
            '</div>' +
          '</div>' +
          '<p class="pdesc">' + record.desc + '</p>' +
        '</div>' +
        dueTipOf(record) +
        '<dl class="data-row">' +
          '<div class="data-item"><dt>本次积分</dt><dd>' + record.points + '</dd></div>' +
          '<div class="data-item"><dt>领取次数</dt><dd>' + record.claimTimes + '</dd></div>' +
        '</dl>' +
      '</section>' +
      '<section class="d-sec">' +
        '<h3 class="sec-t">活动信息</h3>' +
        '<div class="info-list">' +
            '<p class="info-line"><span class="k">所属订单</span><span class="v">'+(record.code||record.id)+'</span></p>'+
            '<p class="info-line"><span class="k">活动收银订单</span><span class="v">'+(record.checkoutNo||'未参与')+'</span></p>'+
          '<p class="info-line"><span class="k">活动名称</span><span class="v">' + record.campaign + '</span></p>' +
          '<p class="info-line strong"><span class="k">下单时间</span><span class="v">' + record.orderTime + '</span></p>' +
          '<p class="info-line strong"><span class="k">领取时间</span><span class="v">' + claimTimeOf(record) + '</span></p>' +
          '<p class="info-line"><span class="k">领奖门店</span><span class="v">' + record.store + '</span></p>' +
          '<p class="info-line"><span class="k">店铺地址</span><span class="v">' + (record.addr || '—') + '</span></p>' +
          '<p class="info-line"><span class="k">联系人</span><span class="v">' + (record.contact || '—') + '</span></p>' +
          '<p class="info-line"><span class="k">联系电话</span><span class="v">' + (record.phone || '—') + '</span></p>' +
        '</div>' +
      '</section>' +
            (globalThis.ServiceReview?.card(record.code || record.id,record.servicePerson)||'') +
      '<section class="d-sec d-sec-act">' +
        actionsOf(record) +
      '</section>' +
      '<p class="d-note">奖品须在系统提示的领取日当天到店领取，逾期视为弃奖；领取人须为 18–55 周岁女性。到店后向店员出示编码即可核销。</p>';
  }

  return { chip: chipOf, claimTime: claimTimeOf, actions: actionsOf, dueLeft: dueLeftOf, dueTip: dueTipOf, thumb: thumbOf, card: cardTpl, detail: detailTpl };
});
