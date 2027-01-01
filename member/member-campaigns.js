/* 活动时间与签到关联入口。日期按门店当地时间（中国标准时间）计算。 */
(function (root) {
  'use strict';

  // 演示数据。接入后台后，用当前门店的活动配置提供这些日期和单品关联。
  // 演示门店每月一期限时抽奖，按北京时间取当月最后一天。
  const storeDay = new Date(Date.now() + 8 * 3600000);
  const monthEnd = new Date(Date.UTC(storeDay.getUTCFullYear(), storeDay.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
  const dates = {
    presale: { start: '2026-12-04', end: '2027-01-03' },
    lottery: { start: monthEnd.slice(0, 8) + '01', end: monthEnd },
    beauty: { start: '2026-12-01', end: '2027-02-28' },
    beautyLong: {},
    points: { start: '2026-12-01', end: '2026-12-31' },
    special: { start: '2026-11-12', end: '2027-02-10' },
    gift: { start: '2026-12-01', end: '2026-12-31' },
    sign: {}
  };
  // 在独立演示里保存积分设置后，新一期兑换活动按保存当月生效。
  try {
    const period=JSON.parse(localStorage.getItem('jp.points.period'));
    if(period?.start&&period?.end)dates.points=period;
  }catch{}
  const links = {
    presale: { name:'预售领取', path:'presale.html', art:'cream', caption:'先订后领 · 到店体验' },
    special: { name:'今日特价', path:'special.html', art:'serum', caption:'门店精选商品与项目' },
    gift: { name:'每月免费领取', path:'gift.html', art:'cleanser', caption:'会员礼品 · 到店领取' },
    lottery: { name:'幸运抽奖', path:'index.html?frame=0&activity=lottery#draw', art:'giftbox', caption:'护理礼盒等你来抽' },
    beauty: { name:'最惠变美项目', path:'beauty.html', art:'toner', caption:'到店护理与舒缓修护' },
    beautyLong: { name:'最惠变美项目', path:'beauty.html?period=long', art:'toner', caption:'长期护理福利' },
    points: { name:'积分兑换', path:'redeem.html', art:'mask', caption:'用积分领礼品 · 到店核销' },
    sign: { name:'每日签到', path:'sign.html', art:'giftbox' }
  };
  const catalog = Object.keys(links);
  const limited = ['presale', 'lottery', 'beauty', 'points'];
  const offers = {
    facial: 'service',
    lifting: 'tech',
    serum: 'goods'
  };

  function midnight(date) {
    return date ? Date.parse(date + 'T00:00:00+08:00') : NaN;
  }

  function endAt(id) {
    const date = dates[id] && dates[id].end;
    return date ? midnight(date) + 86400000 : Infinity;
  }

  function state(id, now = Date.now()) {
    const date = dates[id];
    if (now >= endAt(id) && date) return 'ended';
    if (date && now < midnight(date.start)) return 'upcoming';
    return 'live';
  }

  function info(id) { return Object.hasOwn(links, id) ? links[id] : null; }

  function dateText(id, key) {
    const date = dates[id] && dates[id][key];
    return date ? date.replaceAll('-', '.') : '';
  }

  function itemUrl(activity, item) {
    if (activity === 'special' && Object.hasOwn(offers, item)) return 'special.html?item=' + offers[item];
    if (activity === 'presale' && item) return 'presale.html?plan=' + encodeURIComponent(item);
    return info(activity)?.path || '';
  }

  function questionLabel(category, activity) {
    if (category === '店铺地址') return '店铺宣传';
    if (category === '活动宣传') return '活动答题';
    if (category === '图库产品') return '产品知识';
    if (category === '活动链接') return limited.includes(activity) ? '限时活动链接' : '不限时活动链接';
    return category;
  }

  function drawPeriod(full = false) {
    const format = key => dateText('lottery', key).slice(full ? 0 : 5).replaceAll('.', '/');
    return format('start') + (full ? ' 至 ' : ' – ') + format('end');
  }

  root.MemberCampaigns = {
    drawPeriod,
    endAt, state, itemUrl, questionLabel, info, dateText, catalog,
    isLimited: function (id) { return limited.includes(id); },
    isEnded: (id, now) => state(id, now) === 'ended'
  };
})(window);
