/* 集逍会员 · 最惠变美项目（会员中心 › 火热活动 › 会员福利）：版式照「今日特价」special.js，数据对齐商户端「活动设置 › 项目活动」 */

(() => {
'use strict';
/* ================= 配置 ================= */
const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const STORE_KEY = 'nicai_beauty_flow_v1';

/* ================= 农历 1900–2049（1930–2026 春节、中秋已逐年核对） ================= */
const INFO=[0x04bd8,0x04ae0,0x0a570,0x054d5,0x0d260,0x0d950,0x16554,0x056a0,0x09ad0,0x055d2,0x04ae0,0x0a5b6,0x0a4d0,0x0d250,0x1d255,0x0b540,0x0d6a0,0x0ada2,0x095b0,0x14977,
0x04970,0x0a4b0,0x0b4b5,0x06a50,0x06d40,0x1ab54,0x02b60,0x09570,0x052f2,0x04970,0x06566,0x0d4a0,0x0ea50,0x16a95,0x05ad0,0x02b60,0x186e3,0x092e0,0x1c8d7,0x0c950,
0x0d4a0,0x1d8a6,0x0b550,0x056a0,0x1a5b4,0x025d0,0x092d0,0x0d2b2,0x0a950,0x0b557,0x06ca0,0x0b550,0x15355,0x04da0,0x0a5b0,0x14573,0x052b0,0x0a9a8,0x0e950,0x06aa0,
0x0aea6,0x0ab50,0x04b60,0x0aae4,0x0a570,0x05260,0x0f263,0x0d950,0x05b57,0x056a0,0x096d0,0x04dd5,0x04ad0,0x0a4d0,0x0d4d4,0x0d250,0x0d558,0x0b540,0x0b6a0,0x195a6,
0x095b0,0x049b0,0x0a974,0x0a4b0,0x0b27a,0x06a50,0x06d40,0x0af46,0x0ab60,0x09570,0x04af5,0x04970,0x064b0,0x074a3,0x0ea50,0x06b58,0x05ac0,0x0ab60,0x096d5,0x092e0,
0x0c960,0x0d954,0x0d4a0,0x0da50,0x07552,0x056a0,0x0abb7,0x025d0,0x092d0,0x0cab5,0x0a950,0x0b4a0,0x0baa4,0x0ad50,0x055d9,0x04ba0,0x0a5b0,0x15176,0x052b0,0x0a930,
0x07954,0x06aa0,0x0ad50,0x05b52,0x04b60,0x0a6e6,0x0a4e0,0x0d260,0x0ea65,0x0d530,0x05aa0,0x076a3,0x096d0,0x04afb,0x04ad0,0x0a4d0,0x1d0b6,0x0d250,0x0d520,0x0dd45,
0x0b5a0,0x056d0,0x055b2,0x049b0,0x0a577,0x0a4b0,0x0aa50,0x1b255,0x06d20,0x0ada0];
const BASE = Date.UTC(1900,0,31), DAY = 864e5;
const inf = y => INFO[y-1900];
const leapMonth = y => inf(y) & 0xf;
const leapDays = y => leapMonth(y) ? ((inf(y) & 0x10000) ? 30 : 29) : 0;
const monthDays = (y,m) => (inf(y) & (0x10000 >> m)) ? 30 : 29;
const yearDays = y => { let s = 348; for (let i = 0x8000; i > 0x8; i >>= 1) s += (inf(y) & i) ? 1 : 0; return s + leapDays(y); };
function lunarToSolar(y,m,d,isLeap){
  let off = 0; for (let i = 1900; i < y; i++) off += yearDays(i);
  const lm = leapMonth(y);
  for (let i = 1; i < m; i++){ off += monthDays(y,i); if (i === lm) off += leapDays(y); }
  if (isLeap) off += monthDays(y,m);
  off += d - 1;
  const t = new Date(BASE + off*DAY); return [t.getUTCFullYear(), t.getUTCMonth()+1, t.getUTCDate()];
}
function solarToLunar(Y,M,D){
  let off = Math.round((Date.UTC(Y,M-1,D) - BASE)/DAY), y = 1900, t = 0;
  for (; y < 2050 && off > 0; y++){ t = yearDays(y); off -= t; }
  if (off < 0){ off += t; y--; }
  const lm = leapMonth(y); let isLeap = false, m;
  for (m = 1; m < 13 && off > 0; m++){
    if (lm > 0 && m === lm+1 && !isLeap){ --m; isLeap = true; t = leapDays(y); } else t = monthDays(y,m);
    if (isLeap && m === lm+1) isLeap = false;
    off -= t;
  }
  if (off === 0 && lm > 0 && m === lm+1){ if (isLeap) isLeap = false; else { isLeap = true; --m; } }
  if (off < 0){ off += t; --m; }
  return [y, m, off+1, isLeap];
}
const gz = y => '甲乙丙丁戊己庚辛壬癸'[(y-4)%10] + '子丑寅卯辰巳午未申酉戌亥'[(y-4)%12];
const zod = y => '鼠牛虎兔龙蛇马羊猴鸡狗猪'[(y-4)%12];
const LM = ['正','二','三','四','五','六','七','八','九','十','冬','腊'];
const CN = '一二三四五六七八九十';
const LD = d => d<=10 ? '初'+CN[d-1] : d<20 ? '十'+CN[d-11] : d===20 ? '二十' : d<30 ? '廿'+CN[d-21] : '三十';
const WEEK = '日一二三四五六';

/* ================= 小工具 ================= */
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => (n < 10 ? '0' : '') + n;
const money = n => '¥' + Number(n).toFixed(2);
// 门店使用北京时间，订单时间和到店期限在不同时区也要能直接对照。
function storeStamp(ms){
  return new Date(ms+8*3600000).toISOString().slice(0,19).replaceAll('-','.').replace('T',' ');
}
const nowStr=()=>storeStamp(Date.now()).slice(0,16);
let seed = 1; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;


/* ================= 门店 / 店员 ================= */
/* 导航到店上线：wx.openLocation({ latitude, longitude, name, address, scale:18 })，经纬度由门店资料下发 */
const SHOP = { name:'集逍美妆', branch:'白云旗舰店', contact:'陈宇', phone:'13900001002', phoneShow:'133 1040 2862',
  region:'广东省广州市白云区', street:'谢家庄和邱七巷', full:'广东省广州市白云区谢家庄和邱七巷 8 号', short:'白云区谢家庄和邱七巷 8 号', traffic:'地铁 3 号线同和站 B 口 步行 600m', hours:'每日 10:00 – 22:00' };
const STAFF = [ { name:'王莉 · 店长', no:'A1032' }, { name:'陈静 · 店长', no:'A1067' }, { name:'李娜 · 店员', no:'B2108' } ];
const hasVisitLimit = a => !!demoProject || a.pay.zeroDown || !!a.pay.deposit || ACTIVITY.end==='长期有效';
const visitRule = a => a.pay.technicalDeposit
  ? '付定金后 '+a.reserveDays+' 天内到店结清余款，逾期未成交且无参与记录视为自动放弃。'
  : (a.pay.deposit || a.offer?.tiers.length)
  ? '成交期限 '+a.reserveDays+' 天，付定金起算。已付首期或全款不受此限，逾期未付首期且无参与记录视为自动放弃。'+(a.deadline?'最晚至 '+a.deadline+'。':'')
  : (demoProject?'成交期限 ':'到店有效期 ')+a.reserveDays+' 天，下单起算，未付款且逾期未到店视为自动放弃。已付首期或全款不受此限。';
const notesOf = a => [`活动时间：${ACTIVITY.period}，名额有限，约满即止`,
  ...(a.kind === 'service' ? [itemParams(a) + (a.deadline?'':'，服务周期从首次到店确认当天起算')+'，门店审核通过后可预约。'] : [`单次操作 ${a.minutes} 分钟，项目收费 ${money(a.price)}，请至少提前一天预约。`]),
  '项目总价按单次价 × 次数汇总（技术项目按一次计），会员实付以所选方案的成交总价为准，附赠价值不计入',
  ...(hasVisitLimit(a)?[visitRule(a)]:[]),
  ...(a.offer?.tiers.length?[a.offer.refundable
    ? a.offer.limited?'参与前可申请退还定金，参与活动后定金不可退。':'定金可申请退还。'
    :'定金不可退。']:[]),
  ...(a.pay.deposit&&!a.offer&&typeof a.payment.depositRefundable==='boolean'
    ?[a.payment.depositRefundable?'参与前可申请退还定金，参与活动后定金不可退。':'定金不可退。']:[]),
  ...(a.memberLimit?['本活动每位会员最多可选 '+a.memberLimit+' 个不同项目。']:[]),
  ...(a.quota?['本项目共 '+a.quota+' 份，售完即止。']:[]),
  '每位会员每个项目限购 1 份，同一手机号视为同一会员',
  ...(a.kind==='technical'?[a.pay.technicalDeposit?'下单付定金，定金抵扣成交价，到店一次付清余款。':'本项目一次付清。']:[
  '可选付款方式和渠道以门店设置为准：一次付清；分期付款（下单付首期，如有定金已含在首期内）；零首付（从第 2 期开始付，期数不减；定金抵扣成交总价，单独列示、不占期数，档位与退还条件见所选方案）',
  '各期金额按应分摊金额均分到分，除不尽的几分钱加在前几期；分期请按每期结算日付款，逾期未付门店会暂停后续服务']),
  '到店付款的订单，以门店确认收款为准更新「已收款」',
  ...(a.gifts.length?[giftRule(a)+'。'+(a.giftDeposit?'':'附赠不另收费。')+'每份只能领一次，到店刷脸核销。']:[]),
  '审核未通过将原路全额退款', '本活动不与门店其他优惠同享，最终解释权归妮采所有'];

/* ================= 绘图工具 ================= */
let gid = 0;
const nid = p => p + (++gid);
function tone(hex, amt){
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255];
  return '#' + c.map(v => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)))).map(v => v.toString(16).padStart(2, '0')).join('');
}
const LG = (id, stops, x2, y2) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2 == null ? 1 : x2}" y2="${y2 == null ? 0 : y2}">${stops.map(s => `<stop offset="${s[0]}" stop-color="${s[1]}"${s[2] != null ? ` stop-opacity="${s[2]}"` : ''}/>`).join('')}</linearGradient>`;
const SHEEN = id => LG(id, [[0, '#fff', 0], [.5, '#fff', .75], [1, '#fff', 0]]);
const sheenRect = (id, clip) => `<g clip-path="url(#${clip})"><rect class="sheen" x="0" y="-10" width="24" height="220" fill="url(#${id})"/></g>`;
const ground = (P, rx) => `<ellipse cx="60" cy="193" rx="${rx || 32}" ry="4.5" fill="${P.sh}"/>`;
const brand = (x, y, size, fill, op) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="${size}" font-weight="600" letter-spacing="${size / 5}" fill="${fill}" opacity="${op == null ? .8 : op}">NICAI</text>`;

/* ---------- 六种化妆品 ---------- */
function lipstick(P, shade){
  const i = nid('ls'), s = shade || P.shade;
  return `<svg viewBox="0 0 120 200" aria-hidden="true"><defs>${LG(i + 'm', [[0, P.m3], [.22, P.m1], [.5, P.m2], [.78, P.m1], [1, P.m3]])}${LG(i + 'b', [[0, tone(s, .35)], [.5, s], [1, tone(s, -.35)]])}${SHEEN(i + 's')}
    <clipPath id="${i}c"><path d="M42 78V40C42 30 50 22 78 14V78Z"/><rect x="36" y="100" width="48" height="90" rx="5"/></clipPath></defs>${ground(P, 30)}
    <rect x="40" y="72" width="40" height="34" rx="3" fill="url(#${i}m)"/>
    <path d="M42 78V40C42 30 50 22 78 14V78Z" fill="url(#${i}b)"/><path d="M46 76V44c0-6 3-10 9-13v45z" fill="#fff" opacity=".28"/>
    <rect x="34" y="100" width="52" height="10" rx="3" fill="url(#${i}m)"/><rect x="36" y="108" width="48" height="82" rx="5" fill="url(#${i}m)"/>
    <rect x="34" y="106" width="52" height="2" fill="#000" opacity=".12"/><rect x="41" y="114" width="4" height="70" rx="2" fill="#fff" opacity=".6"/>
    ${brand(60, 156, 10, P.ink, .7)}${sheenRect(i + 's', i + 'c')}</svg>`;
}
function perfume(P){
  const i = nid('pf');
  return `<svg viewBox="0 0 120 200" aria-hidden="true"><defs>${LG(i + 'm', [[0, P.m3], [.3, P.m1], [.55, P.m2], [1, P.m3]])}${LG(i + 'g', [[0, '#fff', .5], [.45, '#fff', .12], [1, '#fff', .35]])}${LG(i + 'q', [[0, P.a1], [.55, P.a2], [1, P.a3]], 0, 1)}${SHEEN(i + 's')}
    <clipPath id="${i}c"><rect x="18" y="54" width="84" height="132" rx="14"/><rect x="42" y="8" width="36" height="34" rx="5"/></clipPath></defs>${ground(P, 42)}
    <rect x="18" y="54" width="84" height="132" rx="14" fill="url(#${i}q)"/><rect x="18" y="54" width="84" height="132" rx="14" fill="url(#${i}g)"/>
    <path d="M18 70L32 54H88L102 70Z" fill="#fff" opacity=".3"/><rect x="18" y="70" width="8" height="104" fill="#fff" opacity=".16"/><rect x="94" y="70" width="8" height="104" fill="#000" opacity=".1"/>
    <rect x="28" y="74" width="5" height="96" rx="2.5" fill="#fff" opacity=".55"/>
    <rect x="36" y="112" width="48" height="36" rx="2" fill="${P.lab}" opacity=".92"/><rect x="38.5" y="114.5" width="43" height="31" rx="1" fill="none" stroke="${P.ink}" stroke-width=".6" opacity=".8"/>
    ${brand(60, 129, 11, P.ink, 1)}<text x="60" y="139" text-anchor="middle" font-family="Jost, Arial, sans-serif" font-size="4.6" letter-spacing="1.4" fill="${P.ink}" opacity=".85">EAU DE PARFUM</text>
    <rect x="50" y="40" width="20" height="16" rx="2" fill="url(#${i}m)"/><rect x="42" y="8" width="36" height="34" rx="5" fill="url(#${i}m)"/><rect x="47" y="12" width="5" height="26" rx="2.5" fill="#fff" opacity=".6"/>
    ${sheenRect(i + 's', i + 'c')}</svg>`;
}
function gloss(P, shade){
  const i = nid('gl'), s = shade || P.shade;
  return `<svg viewBox="0 0 120 200" aria-hidden="true"><defs>${LG(i + 'm', [[0, P.m3], [.35, P.m1], [.65, P.m2], [1, P.m3]])}${LG(i + 'q', [[0, tone(s, .45)], [1, tone(s, -.2)]], 0, 1)}${LG(i + 'g', [[0, '#fff', .55], [.5, '#fff', .1], [1, '#fff', .4]])}${SHEEN(i + 's')}
    <clipPath id="${i}c"><rect x="40" y="86" width="40" height="102" rx="12"/><rect x="44" y="8" width="32" height="72" rx="16"/></clipPath></defs>${ground(P, 26)}
    <rect x="40" y="86" width="40" height="102" rx="12" fill="url(#${i}q)"/><rect x="40" y="86" width="40" height="102" rx="12" fill="url(#${i}g)"/>
    <rect x="57" y="90" width="6" height="88" rx="3" fill="#fff" opacity=".28"/><rect x="45" y="96" width="5" height="80" rx="2.5" fill="#fff" opacity=".65"/>
    <text transform="translate(71 150) rotate(-90)" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="9" font-weight="600" letter-spacing="2" fill="#fff" opacity=".95">NICAI</text>
    <rect x="46" y="78" width="28" height="10" fill="${P.m2}"/><rect x="44" y="8" width="32" height="72" rx="16" fill="url(#${i}m)"/><rect x="49" y="14" width="5" height="60" rx="2.5" fill="#fff" opacity=".75"/>
    ${sheenRect(i + 's', i + 'c')}</svg>`;
}
function dropper(P){
  const i = nid('dp');
  return `<svg viewBox="0 0 120 200" aria-hidden="true"><defs>${LG(i + 'r', [[0, P.r2], [.4, P.r1], [1, P.r2]])}${LG(i + 'm', [[0, P.m3], [.35, P.m1], [.65, P.m2], [1, P.m3]])}${LG(i + 'g', [[0, '#fff', .7], [.45, '#fff', .2], [1, '#fff', .5]])}${LG(i + 'q', [[0, P.a1], [1, P.a3]], 0, 1)}${SHEEN(i + 's')}
    <clipPath id="${i}c"><path d="M30 58H90a12 12 0 0 1 12 12V176a12 12 0 0 1-12 12H30a12 12 0 0 1-12-12V70a12 12 0 0 1 12-12z"/></clipPath></defs>${ground(P, 40)}
    <path d="M30 58H90a12 12 0 0 1 12 12V176a12 12 0 0 1-12 12H30a12 12 0 0 1-12-12V70a12 12 0 0 1 12-12z" fill="${P.glass}"/>
    <g clip-path="url(#${i}c)"><rect x="18" y="104" width="84" height="86" fill="url(#${i}q)"/><rect x="18" y="104" width="84" height="2" fill="#fff" opacity=".6"/></g>
    <path d="M30 58H90a12 12 0 0 1 12 12V176a12 12 0 0 1-12 12H30a12 12 0 0 1-12-12V70a12 12 0 0 1 12-12z" fill="url(#${i}g)"/>
    <rect x="57" y="58" width="6" height="100" rx="3" fill="#fff" opacity=".5"/>
    <rect x="32" y="120" width="56" height="40" rx="2" fill="${P.lab}" opacity=".94"/>${brand(60, 137, 10.5, P.ink, 1)}<text x="60" y="149" text-anchor="middle" font-family="Jost, Arial, sans-serif" font-size="5" letter-spacing="1.6" fill="${P.ink}" opacity=".7">SERUM · 30 ML</text>
    <rect x="24" y="72" width="5" height="100" rx="2.5" fill="#fff" opacity=".7"/>
    <rect x="40" y="42" width="40" height="18" rx="3" fill="url(#${i}m)"/><path d="M44 46v10M50 46v10M56 46v10M62 46v10M68 46v10M74 46v10" stroke="#000" stroke-opacity=".12"/>
    <path d="M46 44V18C46 5 74 5 74 18V44Z" fill="url(#${i}r)"/><rect x="51" y="12" width="4" height="28" rx="2" fill="#fff" opacity=".25"/>
    ${sheenRect(i + 's', i + 'c')}</svg>`;
}
function cushion(P){
  const i = nid('cu');
  return `<svg viewBox="0 0 120 200" aria-hidden="true"><defs>${LG(i + 'm', [[0, P.m3], [.3, P.m1], [.62, P.m2], [1, P.m3]])}${LG(i + 'mi', [[0, '#ffffff'], [.42, '#e7edf2'], [.52, '#ffffff'], [1, '#d6dee5']], 1, 1)}${LG(i + 'f', [[0, P.a1], [1, P.a3]], 1, 1)}${SHEEN(i + 's')}
    <clipPath id="${i}c"><ellipse cx="60" cy="84" rx="44" ry="38"/></clipPath></defs>${ground(P, 52)}
    <ellipse cx="60" cy="84" rx="52" ry="46" fill="url(#${i}m)"/><ellipse cx="60" cy="84" rx="44" ry="38" fill="url(#${i}mi)"/>
    ${brand(60, 88, 9, P.ink, .35)}<rect x="52" y="124" width="16" height="9" rx="2" fill="${P.m2}"/>
    <path d="M8 140V156A52 18 0 0 0 112 156V140Z" fill="url(#${i}m)"/><ellipse cx="60" cy="140" rx="52" ry="18" fill="${P.m1}"/>
    <ellipse cx="60" cy="140" rx="45" ry="14.5" fill="${P.m2}" opacity=".5"/><ellipse cx="60" cy="140" rx="39" ry="12" fill="url(#${i}f)"/>
    <ellipse cx="68" cy="138" rx="25" ry="8.5" fill="#fff" opacity=".96"/><ellipse cx="68" cy="136.5" rx="19" ry="5.5" fill="#fff"/><rect x="62" y="133" width="12" height="3" rx="1.5" fill="${P.m2}" opacity=".7"/>
    ${sheenRect(i + 's', i + 'c')}</svg>`;
}
function toner(P){
  const i = nid('tn');
  return `<svg viewBox="0 0 120 200" aria-hidden="true"><defs>${LG(i + 'cp', [[0, '#ffffff', .96], [1, P.m2]], 0, 1)}${LG(i + 'g', [[0, '#fff', .75], [.45, '#fff', .15], [1, '#fff', .55]])}${LG(i + 'q', [[0, P.a1], [.55, P.a2], [1, P.a3]], 0, 1)}${SHEEN(i + 's')}
    <clipPath id="${i}c"><rect x="30" y="54" width="60" height="134" rx="13"/></clipPath></defs>${ground(P, 34)}
    <rect x="30" y="54" width="60" height="134" rx="13" fill="${P.glass}"/>
    <g clip-path="url(#${i}c)"><rect x="30" y="86" width="60" height="104" fill="url(#${i}q)"/><rect x="30" y="86" width="60" height="2" fill="#fff" opacity=".7"/></g>
    <rect x="30" y="54" width="60" height="134" rx="13" fill="url(#${i}g)"/>
    <rect x="40" y="110" width="40" height="54" rx="2" fill="${P.lab}" opacity=".62"/>${brand(60, 128, 10, P.ink, 1)}
    <text x="60" y="139" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="4.8" letter-spacing="1.5" fill="${P.ink}" opacity=".8">ESSENCE</text><text x="60" y="155" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="6" fill="${P.ink}" opacity=".7">150 ml</text>
    <rect x="36" y="64" width="5" height="114" rx="2.5" fill="#fff" opacity=".7"/>
    <rect x="48" y="42" width="24" height="14" fill="${P.m2}"/><rect x="42" y="6" width="36" height="40" rx="8" fill="url(#${i}cp)"/><rect x="46" y="10" width="5" height="32" rx="2.5" fill="#fff" opacity=".9"/>
    ${sheenRect(i + 's', i + 'c')}</svg>`;
}
const DRAW = { lipstick, perfume, gloss, dropper, cushion, toner };
function boxSvg(P, line){
  const [f, s, t] = P.box;
  return `<svg viewBox="0 0 120 200" aria-hidden="true">${ground(P, 44)}<path d="M24 60L40 48H104L88 60Z" fill="${t}"/><path d="M88 60L104 48V176L88 188Z" fill="${s}"/><rect x="24" y="60" width="64" height="128" fill="${f}"/>
    <rect x="30" y="66" width="52" height="116" fill="none" stroke="${P.ink}" stroke-width=".6" opacity=".45"/>${brand(56, 112, 12, P.ink, .95)}
    <text x="56" y="124" text-anchor="middle" font-family="Jost, Arial, sans-serif" font-size="5" letter-spacing="1.4" fill="${P.ink}" opacity=".75">${line}</text><rect x="46" y="150" width="20" height="1" fill="${P.ink}" opacity=".4"/></svg>`;
}
function swatchSvg(P, c){
  const i = nid('sw'), col = c || P.shade || P.a2;
  return `<svg viewBox="0 0 120 200" aria-hidden="true"><defs>${LG(i, [[0, tone(col, .35)], [1, tone(col, -.15)]], 1, 1)}</defs>
    <path d="M14 104C18 78 58 70 86 80c22 8 26 32 12 46-16 16-58 18-76 8-10-6-10-18-8-30z" fill="url(#${i})"/>
    <path d="M30 92c10-8 30-10 44-6" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".55"/>
    <circle cx="98" cy="62" r="6" fill="${col}" opacity=".85"/><circle cx="24" cy="146" r="4" fill="${col}" opacity=".7"/><circle cx="86" cy="150" r="2.6" fill="${col}" opacity=".6"/></svg>`;
}

/* ---------- 门店图标 / 成功勾 ---------- */
function shopIco(S){
  return `<svg viewBox="0 0 56 56" aria-hidden="true"><path d="M8 22h40v26H8z" fill="#fff" stroke="${S.solid}" stroke-width="1.6"/><path d="M7 11h42l4 11H3z" fill="${S.solid}"/><path d="M3 22a6.25 6 0 0 0 12.5 0a6.25 6 0 0 0 12.5 0a6.25 6 0 0 0 12.5 0a6.25 6 0 0 0 12.5 0z" fill="${S.soft}" stroke="${S.solid}" stroke-width="1.2"/><rect x="14" y="33" width="11" height="15" rx="2" fill="${S.soft}"/><rect x="30" y="32" width="13" height="10" rx="2" fill="${S.soft}" stroke="${S.solid}" stroke-width="1.2"/></svg>`;
}
function checkSvg(S){
  return `<svg viewBox="0 0 92 92" aria-hidden="true"><g class="ck-g"><circle cx="46" cy="46" r="44" fill="${S.soft}"/></g><circle class="ck-c" cx="46" cy="46" r="36" fill="none" stroke="${S.solid}" stroke-width="4" stroke-linecap="round" transform="rotate(-90 46 46)"/><path class="ck-p" d="M31 47l10 10 21-23" fill="none" stroke="${S.solid}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
/* ---------- 粒子 ---------- */
function fx(type, n, h, s0, color){
  seed = s0 || 7; let out = '';
  for (let k = 0; k < n; k++){
    const x = (rnd() * 100).toFixed(1), y = (rnd() * h).toFixed(0), d = (rnd() * 4).toFixed(2);
    if (type === 'petal'){ const w = (10 + rnd() * 9).toFixed(0), dur = (7 + rnd() * 6).toFixed(2); out += `<i style="left:${x}%;top:-20px;width:${w}px;height:${Math.round(w * .66)}px;animation-duration:${dur}s;animation-delay:-${(rnd() * dur).toFixed(2)}s"></i>`; }
    else if (type === 'bubble'){ const z = (7 + rnd() * 16).toFixed(0), dur = (5 + rnd() * 5).toFixed(2); out += `<i style="left:${x}%;bottom:-26px;width:${z}px;height:${z}px;animation-duration:${dur}s;animation-delay:-${(rnd() * dur).toFixed(2)}s"></i>`; }
    else if (type === 'mote'){ const z = (4 + rnd() * 8).toFixed(0), dur = (4 + rnd() * 4).toFixed(2); out += `<i style="left:${x}%;top:${y}px;width:${z}px;height:${z}px;background:${color || '#fff'};animation-duration:${dur}s;animation-delay:-${d}s"></i>`; }
    else { const z = (type === 'dust' ? 3 + rnd() * 7 : 6 + rnd() * 8).toFixed(0); out += `<i style="left:${x}%;top:${y}px;width:${z}px;height:${z}px;animation-delay:-${d}s"></i>`; }
  }
  return `<div class="fx ${type}" aria-hidden="true">${out}</div>`;
}
function blossom(x, y, r){
  return `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="${-r * .56}" rx="${r * .44}" ry="${r * .58}" transform="rotate(${a})" fill="#ffd6e1" stroke="#f8b3c6" stroke-width=".6"/>`).join('')}<circle r="${r * .22}" fill="#f0809c"/></g>`;
}

/* ================= 六套风格（每套一个特价链接） ================= */
const STYLES = {
  sakura: { id:'sakura', kind:'华丽', name:'樱花絮语', blurb:'粉色渐变、樱枝与飘落花瓣，金管唇膏扫光', top:'#fff6f8', rich:true, fxType:'petal',
    solid:'#e0436b', soft:'#ffe3ea', confetti:['#ff8fab', '#ffd1dc', '#e0436b', '#f6e3c8', '#ffffff'],
    draw:'lipstick', campaign:'樱花季限时特价', item:'丝绒柔雾唇膏 #樱桃红', spec:'3.5g · 丝绒雾面 · 门店自提', desc:'柔雾丝绒质地，一抹显色不拔干',
    origin:189, special:99, left:186, total:200, period:'2026.12.01 - 2026.12.31', deadline:'2026.12.31', next:'2027.3.1 – 3.31',
    P:{ shade:'#d9264a', m1:'#fbefdc', m2:'#d8ae6e', m3:'#9c6d32', ink:'#7a4f1f', lab:'#fff', sh:'rgba(184,31,61,.2)', a2:'#d9264a', box:['#fde3ea', '#f3c0cd', '#fff2f5'] },
    gallery: S => [lipstick(S.P, '#d9264a'), lipstick(S.P, '#ef6f8c'), lipstick(S.P, '#a3173a')],
    hero: S => `<div class="hv sak"><div class="sak-moon"></div>${fx('petal', 14, 300, 3)}
      <svg class="sak-branch" viewBox="0 0 230 140" aria-hidden="true"><path d="M230 20C190 26 160 22 130 40S70 70 20 66" stroke="#8a5a5a" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M140 34c-8-14-22-20-38-22M96 56c4 14 0 26-10 34" stroke="#8a5a5a" stroke-width="2" fill="none" stroke-linecap="round"/>${blossom(186, 24, 13)}${blossom(150, 40, 11)}${blossom(104, 14, 10)}${blossom(116, 50, 12)}${blossom(72, 62, 10)}${blossom(88, 86, 9)}${blossom(36, 64, 8)}${blossom(210, 40, 9)}</svg>
      <div class="sak-ped"></div><div class="hv-prod"><div class="float">${prodOf(S)}</div></div><p class="hv-script">Sakura Kiss</p><span class="hv-badge">限时特价</span><span class="pg">1 / 3</span></div>`,
    show: S => fx('petal', 8, 210, 5) },
  gold: { id:'gold', kind:'华丽', name:'鎏金夜宴', blurb:'深梅色与香槟金，旋转光芒与金粉，香水瓶扫光', top:'#1a0f17', rich:true, fxType:'dust',
    solid:'#cf9d45', soft:'#3a2530', confetti:['#f6dc98', '#cf9d45', '#fff3cf', '#a8762c', '#e8a0b4'],
    draw:'perfume', campaign:'夜场臻享特价', item:'鎏金玫瑰香水 50ml', spec:'50ml · 玫瑰木质调 · 门店自提', desc:'前调荔枝玫瑰，后调琥珀檀香',
    origin:468, special:199, left:64, total:100, period:'2026.11.12 - 2027.02.10', deadline:'2027.02.10', next:'2027.3.1 – 3.31',
    P:{ a1:'#ffd7c9', a2:'#ee9a86', a3:'#b85a55', m1:'#fff1c2', m2:'#d6a246', m3:'#8a5f1e', lab:'#2a1020', ink:'#ebc77f', sh:'rgba(0,0,0,.5)', shade:'#ee9a86', box:['#2c1422', '#1d0d17', '#3a1d2e'] },
    gallery: S => [perfume(S.P), boxSvg(S.P, 'EAU DE PARFUM'), swatchSvg(S.P, '#ee9a86')],
    hero: S => `<div class="hv gold"><div class="gold-rays"></div><div class="gold-arch"></div>${fx('dust', 26, 300, 9)}<div class="gold-ped"></div><div class="hv-prod"><div class="float">${prodOf(S)}</div></div><p class="hv-script">Golden Night</p><span class="hv-badge">夜场特价</span><span class="pg">1 / 3</span></div>`,
    show: S => fx('dust', 14, 210, 11) },
  candy: { id:'candy', kind:'华丽', name:'糖果气泡', blurb:'马卡龙渐变团块、气泡与星光，唇釉弹跳', top:'#fff7fb', rich:true, fxType:'bubble',
    solid:'#ee5c99', soft:'#ffe6f1', confetti:['#ff9ec4', '#b48cff', '#9fe3d3', '#ffd36e', '#ffffff'],
    draw:'gloss', campaign:'门店焕新开业特价', item:'水光镜面唇釉 #蜜桃', spec:'4ml · 镜面水光 · 门店自提', desc:'玻璃唇效果，水润不黏腻',
    origin:129, special:59, left:23, total:50, period:'2026.11.25 - 2026.12.25', deadline:'2026.12.25', next:'2027.1.1 – 1.31',
    P:{ shade:'#ff7aa2', m1:'#ffffff', m2:'#efe2ff', m3:'#cdb6f3', sh:'rgba(238,92,153,.22)', box:['#ffe1ee', '#e7d6ff', '#fff3f8'], ink:'#ee5c99' },
    gallery: S => [gloss(S.P, '#ff7aa2'), gloss(S.P, '#ffa26b'), gloss(S.P, '#b98bff')],
    hero: S => `<div class="hv candy"><div class="cb c1"></div><div class="cb c2"></div><div class="cb c3"></div>${fx('bubble', 14, 300, 13)}${fx('star', 7, 200, 17)}<div class="hv-prod"><div class="bounce">${prodOf(S)}</div></div><div class="candy-badge"><b>-${Math.round((1 - 59 / 129) * 100)}%</b><span>开业特价</span></div><p class="hv-script">So Juicy!</p><span class="pg">1 / 3</span></div>`,
    show: S => fx('bubble', 9, 210, 19) },
  mist: { id:'mist', kind:'极简', name:'雾白极简', blurb:'米白留白、超大细线字，滴管精华', top:'#f6f5f2', rich:false, fxType:'',
    solid:'#1e1d1b', soft:'#efede8', confetti:[],
    draw:'dropper', campaign:'新品体验特价', item:'玻尿酸修护精华 30ml', spec:'30ml · 补水修护 · 门店自提', desc:'多分子玻尿酸，敏感肌可用',
    origin:268, special:99, left:120, total:200, period:'2026.12.01 - 2026.12.31', deadline:'2026.12.31', next:'2027.2.1 – 2.28',
    P:{ a1:'#f6eee2', a2:'#ead9c0', a3:'#d9bf9c', glass:'#f3f2ef', r1:'#4a4744', r2:'#1e1d1b', m1:'#f4f4f4', m2:'#bdbab4', m3:'#7d7a74', lab:'#ffffff', ink:'#1e1d1b', sh:'rgba(0,0,0,.14)', shade:'#e3cfae', box:['#f4f2ee', '#e2dfd8', '#fbfaf8'] },
    gallery: S => [dropper(S.P), boxSvg(S.P, 'HYALURONIC SERUM'), swatchSvg(S.P, '#e3cfae')],
    hero: S => `<div class="hv mist"><div class="mist-line"></div><p class="mist-word" aria-hidden="true">${S.word || 'SERUM'}</p><div class="mist-disc"></div><div class="hv-prod"><div class="sway">${prodOf(S)}</div></div><div class="mist-meta"><span>${S.metaL || '30 ML'}</span><span>${S.metaR || 'HYALURONIC'}</span></div><span class="pg" style="bottom:36px">1 / 3</span></div>`,
    show: S => '' },
  latte: { id:'latte', kind:'极简', name:'奶茶温柔', blurb:'灰米色、拱形窗、衬线小字，奶油气垫', top:'#f3ede6', rich:false, fxType:'mote',
    solid:'#8c6f57', soft:'#efe6dc', confetti:[],
    draw:'cushion', campaign:'会员日特价', item:'奶油肌气垫 15g', spec:'15g · 自然色 · 门店自提', desc:'奶油般细腻妆感，轻薄不卡粉',
    origin:228, special:119, left:58, total:100, period:'2026.12.05 - 2027.01.05', deadline:'2027.01.05', next:'2027.2.5 – 3.5',
    P:{ a1:'#f6dccb', a2:'#e9c3a6', a3:'#d9a684', m1:'#f7efe6', m2:'#cdb197', m3:'#9e8166', ink:'#6b5240', sh:'rgba(107,82,64,.2)', shade:'#e3b494', lab:'#fff', box:['#f3eae0', '#e0d0bf', '#faf5ef'] },
    gallery: S => [cushion(S.P), boxSvg(S.P, 'CREAMY CUSHION'), swatchSvg(S.P, '#e3b494')],
    hero: S => `<div class="hv latte"><div class="lt-arch"></div>${fx('mote', 8, 260, 21, 'rgba(255,255,255,.9)')}<div class="hv-prod" style="bottom:30px"><div class="float">${prodOf(S)}</div></div><p class="lt-cap">CUSHION<b>奶油肌气垫</b></p><p class="lt-no">No.02</p><span class="pg">1 / 3</span></div>`,
    show: S => fx('mote', 5, 200, 23, 'rgba(255,255,255,.9)') },
  glacier: { id:'glacier', kind:'极简', name:'冰川清透', blurb:'冰蓝白、磨砂玻璃与细线圆环，精华水', top:'#f2f7fb', rich:false, fxType:'mote',
    solid:'#3a7fc4', soft:'#e4f0fa', confetti:[],
    draw:'toner', campaign:'冬日焕新特价', item:'冰川水光精华水 150ml', spec:'150ml · 清透保湿 · 门店自提', desc:'湿敷 5 分钟，水光透亮',
    origin:198, special:89, left:30, total:30, period:'2026.12.01 - 2026.12.15', deadline:'2026.12.15', next:'2027.1.5 – 1.20',
    P:{ a1:'#eaf6ff', a2:'#bfe2fa', a3:'#86c3ee', glass:'#f6fbfe', m2:'#cfe5f5', lab:'#ffffff', ink:'#2f6f99', sh:'rgba(47,111,153,.18)', shade:'#9fd0f3', box:['#eef6fc', '#d7e8f5', '#f8fcff'] },
    gallery: S => [toner(S.P), boxSvg(S.P, 'GLACIER ESSENCE'), swatchSvg(S.P, '#9fd0f3')],
    hero: S => `<div class="hv glacier"><div class="gl-ring r1"></div><div class="gl-ring r2"></div><div class="gl-ring r3"></div><div class="gl-frost"></div>${fx('mote', 10, 280, 29, 'rgba(255,255,255,.95)')}<div class="hv-prod"><div class="float">${prodOf(S)}</div></div><p class="gl-meta">ESSENCE · 150 ML<b>冰川精华水</b></p><span class="pg">1 / 3</span></div>`,
    show: S => fx('mote', 6, 200, 31, 'rgba(255,255,255,.95)') }
};
/* 最惠变美项目用「黑金星光」（beauty-star.css · body.tone-star）：墨黑 + 香槟金 + 朱红，和特价的酒红、积分兑换的青瓷、预售的雾白分开 */
Object.assign(STYLES.mist, { top:'#f5f0e8', solid:'#1f1a15', soft:'#f4ede2' });
STYLES.mist.gallery = S => [prodOf(S), towel(S.P), swatchSvg(S.P, S.P.shade)];
Object.assign(STYLES.mist.P, {a1:'#fbf1e0',a2:'#f0d9ad',a3:'#d9b46a',glass:'#fffaf1',r1:'#d63c2b',r2:'#8a1f16',m1:'#f7efe2',m2:'#d9b46a',m3:'#9a7a3e',lab:'#ffffff',ink:'#6b1c14',sh:'rgba(60,35,10,.2)',shade:'#ecd39f',box:['#fbf4e8','#f0e2c8','#fffaf2']});
const prodOf = S => S.planId && S.cover ? '<img class="care-cover" alt="" src="'+S.cover+'">' : S.planId && !S.type ? '<span class="care-photo care-'+S.planId+'" aria-hidden="true"></span>' : DRAW[S.draw](S.P);

/* 付款成功：华丽风格撒彩纸，极简风格只做勾选动画 */
function celebrate(){
  const box = $('confetti'); if (!box) return;
  if (!act.rich || RM){ box.innerHTML = ''; return; }
  seed = Date.now() % 9973 + 1; let h = '';
  for (let k = 0; k < 42; k++){
    const c = act.confetti[k % act.confetti.length], w = 6 + rnd() * 6, dx = (rnd() * 160 - 80).toFixed(0), r = (rnd() * 720 - 360).toFixed(0);
    h += `<i style="left:${(rnd() * 100).toFixed(1)}%;width:${w.toFixed(0)}px;height:${(w * 1.4).toFixed(0)}px;background:${c};--dx:${dx}px;--r:${r}deg;animation-delay:${(rnd() * .35).toFixed(2)}s;border-radius:${k % 3 ? 2 : 50}px"></i>`;
  }
  box.innerHTML = h;
}

/* ================= 项目插画：护理碗 / 美容仪 / 毛巾 ================= */
function bowl(P){
  const i = nid('bw'), cream = P.a2 || P.shade || '#e9d9c0', m1 = P.m1 || '#f4f4f4', m2 = P.m2 || '#cfcfcf', m3 = P.m3 || '#8a8a8a';
  return `<svg viewBox="0 0 120 200" aria-hidden="true"><defs>${LG(i + 'b', [[0, '#ffffff'], [.55, m1], [1, m2]], 1, 1)}${LG(i + 'c', [[0, tone(cream, .45)], [1, cream]], 0, 1)}${LG(i + 'h', [[0, m3], [.5, m1], [1, m3]])}${SHEEN(i + 's')}
    <clipPath id="${i}c"><path d="M14 122h92c0 30-21 52-46 52S14 152 14 122z"/></clipPath></defs>${ground(P, 46)}
    <g transform="rotate(26 86 96)"><rect x="82" y="26" width="8" height="88" rx="4" fill="url(#${i}h)"/><rect x="80" y="110" width="12" height="9" rx="2" fill="${m2}"/><path d="M80 119h12l4 20c-7 4-13 4-20 0z" fill="${tone(cream, .25)}"/></g>
    <ellipse cx="60" cy="122" rx="46" ry="12.5" fill="${m1}"/><ellipse cx="60" cy="123" rx="40" ry="9.5" fill="url(#${i}c)"/>
    <path d="M36 123c8-5 20-5 26 0s18 4 24-1" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>
    <path d="M14 122h92c0 30-21 52-46 52S14 152 14 122z" fill="url(#${i}b)"/><path d="M22 132c2 14 10 26 22 32" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>
    <rect x="46" y="172" width="28" height="8" rx="3" fill="${m2}"/>${brand(60, 152, 9, P.ink || '#333', .55)}
    ${sheenRect(i + 's', i + 'c')}</svg>`;
}
function beautyDevice(P){
  const i = nid('dv'), m1 = P.m1 || '#f4f4f4', m2 = P.m2 || '#cfcfcf', m3 = P.m3 || '#8a8a8a', acc = P.a3 || P.shade || '#c9a87c';
  return `<svg viewBox="0 0 120 200" aria-hidden="true"><defs>${LG(i + 'b', [[0, m2], [.3, '#ffffff'], [.7, m1], [1, m2]])}${LG(i + 'h', [[0, m3], [.35, m1], [.65, m2], [1, m3]])}${SHEEN(i + 's')}
    <clipPath id="${i}c"><rect x="44" y="72" width="32" height="112" rx="16" transform="rotate(-12 60 120)"/><circle cx="56" cy="46" r="30"/></clipPath></defs>${ground(P, 34)}
    <g transform="rotate(-12 60 120)"><rect x="44" y="72" width="32" height="112" rx="16" fill="url(#${i}b)"/><rect x="50" y="84" width="4" height="88" rx="2" fill="#fff" opacity=".8"/>
      <circle cx="60" cy="112" r="6.5" fill="${acc}"/><circle cx="60" cy="112" r="2.4" fill="#fff" opacity=".8"/>
      <circle cx="54" cy="130" r="1.6" fill="${P.ink || '#333'}" opacity=".35"/><circle cx="60" cy="130" r="1.6" fill="${P.ink || '#333'}" opacity=".35"/><circle cx="66" cy="130" r="1.6" fill="${P.ink || '#333'}" opacity=".35"/>
      <text transform="translate(66 166) rotate(-90)" font-family="Cormorant Garamond, Georgia, serif" font-size="8" font-weight="600" letter-spacing="2" fill="${P.ink || '#333'}" opacity=".55">NICAI</text>
      <path d="M48 76c0-10 24-10 24 0z" fill="${m2}"/></g>
    <circle cx="56" cy="46" r="30" fill="url(#${i}h)"/><circle cx="56" cy="46" r="22" fill="${m1}"/><circle cx="48" cy="46" r="4.2" fill="${m3}"/><circle cx="64" cy="46" r="4.2" fill="${m3}"/>
    <path d="M38 34a22 22 0 0 1 14-9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>
    ${sheenRect(i + 's', i + 'c')}</svg>`;
}
function towel(P){
  const m2 = P.m2 || '#d6d2cb', band = P.a2 || P.shade || '#e6d6bd';
  const roll = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="0" y="0" width="92" height="44" rx="22" fill="#fff" stroke="${m2}" stroke-width="1.2"/><rect x="58" y="0" width="9" height="44" fill="${band}" opacity=".55"/>
    <circle cx="22" cy="22" r="21" fill="#fbfaf8" stroke="${m2}" stroke-width="1.2"/><path d="M22 22m-4 0a4 4 0 1 1 8 0a8 8 0 1 1-16 0a12 12 0 1 1 24 0a16 16 0 1 1-32 0" fill="none" stroke="${m2}" stroke-width="1.1"/></g>`;
  return `<svg viewBox="0 0 120 200" aria-hidden="true">${ground(P, 48)}${roll(14, 134, 1)}${roll(22, 92, .86)}${roll(30, 56, .72)}</svg>`;
}
DRAW.bowl = bowl; DRAW.device = beautyDevice;

/* ================= 到店领取卡片：门店信息 + 「分享好友 / 导航到店」两个大按钮（小程序右上角留给胶囊按钮） ================= */
const IC = {
  phone:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 4h3.6l1.8 4.6-2.3 1.4a11 11 0 0 0 5.4 5.4l1.4-2.3 4.6 1.8v3.6a2 2 0 0 1-2 2A16.5 16.5 0 0 1 3.5 6a2 2 0 0 1 2-2z"/></svg>',
  pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21.5s-7-6.4-7-12a7 7 0 0 1 14 0c0 5.6-7 12-7 12z"/><circle cx="12" cy="9.5" r="2.6"/></svg>',
  share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5.5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.5" r="2.6"/><path d="M8.3 10.8l7.4-4.1M8.3 13.2l7.4 4.1"/></svg>',
  nav:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21.5s-7-6.4-7-12a7 7 0 0 1 14 0c0 5.6-7 12-7 12z"/><circle cx="12" cy="9.5" r="2.6"/></svg>'
};
/* 门店内景小插画（货架 + 瓶罐 + 收银台），按风格配色 */
function shopScene(S){
  const a = S.solid, b = S.soft;
  let bottles = '';
  [14, 22, 30, 40, 50, 58, 66].forEach((x, k) => {
    bottles += `<rect x="${x}" y="${k % 2 ? 19 : 16}" width="5" height="${k % 2 ? 9 : 12}" rx="1.6" fill="${a}" opacity="${k % 3 ? .35 : .7}"/>`;
    bottles += `<rect x="${x + 1}" y="${k % 2 ? 37 : 35}" width="4" height="${k % 2 ? 9 : 11}" rx="1.4" fill="${a}" opacity="${k % 3 ? .55 : .25}"/>`;
  });
  return `<svg viewBox="0 0 84 84" aria-hidden="true"><rect width="84" height="84" fill="${b}"/><rect x="7" y="9" width="70" height="52" rx="3" fill="#fff" opacity=".75"/>
    <path d="M9 29H75M9 47H75" stroke="${a}" stroke-opacity=".35" stroke-width="1.2"/>${bottles}
    <rect x="18" y="62" width="48" height="14" rx="3" fill="#fff" stroke="${a}" stroke-opacity=".3"/><rect x="18" y="62" width="48" height="3" rx="1.5" fill="${a}" opacity=".3"/>
    <path d="M0 78H84" stroke="${a}" stroke-opacity=".2"/></svg>`;
}
function storeCard(S, title){
  return `<section class="card store rise"><h3 class="sec-h">${title}</h3>
      <div class="st-main"><span class="st-pic">${shopScene(S)}</span><div class="st-info"><b>${SHOP.name}<em class="open">营业中</em></b>
        <p>${IC.phone}<span>${SHOP.contact} · ${SHOP.phone}</span></p><p>${IC.pin}<span>${SHOP.region}<br>${SHOP.street}</span></p></div></div>
      <div class="st-acts"><button type="button" class="sa sa-share" data-cl="openShare">${IC.share}分享好友</button><button type="button" class="sa sa-nav" data-cl="navShop">${IC.nav}导航到店</button></div></section>`;
}


/* 订单状态图标：审核中（沙漏）/ 已完成（对勾）/ 已退款（回退箭头） */
const DT_ICON = {
  wait:'<svg class="hg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 3.5h11M6.5 20.5h11"/><path d="M8 3.5c0 4.3 4 5.2 4 8.5s-4 4.2-4 8.5M16 3.5c0 4.3-4 5.2-4 8.5s4 4.2 4 8.5"/><path d="M9.6 19.2h4.8L12 16.6z" fill="currentColor" stroke="none"/><path d="M10.2 7.4h3.6" opacity=".7"/></svg>',
  done:'<svg class="ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2L18.5 7.8"/></svg>',
  back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6.5L4.5 11 9 15.5"/><path d="M5 11h9.5a4.75 4.75 0 0 1 0 9.5H11"/></svg>'
};
DRAW.towel = towel;
const addDaysStr = (base, n) => { const d = base ? new Date(base.replace(/\./g, '/')) : new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()); };
const addMonthsStr = (base, n) => {
  const d = base ? new Date(base.replace(/\./g, '/')) : new Date(), day = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
};
const todayStr = () => nowStr().slice(0,10);

/* ================= 最惠变美项目（对齐商户端「活动设置 → 项目活动」 free-gift-project-activity.html） ================= */
/* 商户端字段：
     活动 —— 活动名称、活动说明、活动开始 / 截止时间（或长期）、分享标题、转发佣金开关、店员是否参与转发佣金
     项目活动（每条只配一个项目）—— 活动名称、活动说明、项目（服务项目：服务次数、单次时长、服务间隔、服务有效期、单次服务价；
       技术项目：操作时长、项目收费）、活动价格（会员付款）
     付款设置 —— 付款方式 payModes（线上 / 线下，可多选）、付款方式 payPlans（一次性 / 分期，可多选）、
       分期期数 installmentCount（1～50）、商户预览按 serviceValidity 排期，旧示例兼容天或月间隔、
       零首付 zeroDownPayment（从第 2 期开始付）、零首付定金 zeroDownPaymentDepositEnabled / zeroDownPaymentDepositAmount
       （分期可选定金，零首付时单列，普通分期定金抵首期）；付款计算统一放在 member-beauty-pay.js（BeautyPay）
     附赠内容 gifts —— 产品（名称、规格、零售价、赠送数量）或项目（服务 / 技术项目、参考价），不计入活动价；
       giftsRequirePayment「付款生效」开启时，会员付款前附赠置灰、不能领取 */
const BP = window.BeautyPay;
const ACTIVITY = { name:'冬日焕颜季', featuredPlanId:'hydra', desc:'门店热门护理 · 到店体验价', start:'2026.12.01', end:'2027.02.28',
  get period(){ return this.end==='长期有效'?this.end:this.start + ' - ' + this.end; },
  shareTitle:'最惠变美项目 · 冬日焕颜季', reward:2 };
const limitedEnd=ACTIVITY.end;
const PAY_MODE = { online:'线上付款', offline:'到店付款' };
const MONTHLY = { installmentIntervalValue:1, installmentIntervalUnit:'month' };
const PLANS = [
  { id:'hydra', name:'水光焕颜护理', desc:'深层补水 + 舒缓修护，换季干燥、暗沉都适合', kind:'service', draw:'toner',
    times:4, minutes:60, interval:7, valid:90, price:170, salePrice:168, ...BeautyStore.sampleProject,
    word:'HYDRA', metaL:'4 TIMES', metaR:'60 MIN',
    payment:Object.assign({ payModes:['online', 'offline'], payPlans:['once', 'installment'], installmentCount:4, zeroDownPayment:false }, MONTHLY),
    giftsRequirePayment:true,
    gifts:[ { type:'product', name:'玻尿酸面膜 5片装', spec:'面膜 · 5 片装', price:89, qty:1, draw:'dropper', img:'mask', about:'护理后当天敷一片，帮水光效果维持更久' } ] },
  { id:'care', name:'肩颈舒缓调理', desc:'肩颈舒缓护理，适合久坐人群', kind:'service', draw:'bowl',
    times:10, minutes:45, interval:3, valid:180, price:168, salePrice:1280, quota:50, joined:12,
    word:'RELAX', metaL:'10 TIMES', metaR:'45 MIN',
    payment:Object.assign({ payModes:['online', 'offline'], payPlans:['installment'], installmentCount:3, zeroDownPayment:false }, MONTHLY),
    giftsRequirePayment:true,
    gifts:[ { type:'product', name:'修护精华露 30ml', spec:'精华护理 · 30 ml', price:168, qty:1, draw:'dropper', img:'serum', about:'肩颈护理后涂抹，舒缓干燥紧绷' },
            { type:'project', kind:'tech', name:'肌肤检测', spec:'技术项目 · 单次操作 30 分钟', price:240, qty:1, draw:'device', about:'到店用仪器检测水油和敏感度，出一份护理建议' } ] },
  { id:'lift', name:'面部紧致提拉', desc:'射频紧致提拉，单次见效，请提前一天预约', kind:'tech', draw:'device',
    minutes:90, price:980, salePrice:398, quota:50, joined:8,
    word:'LIFTING', metaL:'90 MIN', metaR:'ONE SESSION',
    payment:{ payModes:['online'], payPlans:['once', 'installment'], installmentCount:2, installmentIntervalValue:15, installmentIntervalUnit:'day', zeroDownPayment:false },
    giftsRequirePayment:true,
    gifts:[ { type:'project', kind:'service', name:'眼周舒缓', spec:'服务项目 · 1 次 · 30 分钟', price:128, qty:1, draw:'bowl', about:'提拉护理当天加做，缓解眼周疲劳' } ] },
  { id:'body', name:'全身按摩焕活', desc:'全身舒缓按摩，付款安排见下方明细', kind:'service', draw:'bowl',
    times:6, minutes:60, interval:7, valid:120, price:260, salePrice:960, quota:50, joined:5,
    word:'BODY', metaL:'6 TIMES', metaR:'60 MIN',
    payment:Object.assign({ payModes:['online'], payPlans:['installment'], installmentCount:4, zeroDownPayment:true, zeroDownPaymentDepositEnabled:true, zeroDownPaymentDepositAmount:'100' }, MONTHLY),
    giftsRequirePayment:false,
    gifts:[ { type:'product', name:'定制保温杯', spec:'随行杯 · 500 ml', price:59, qty:1, draw:'toner', about:'门店定制随行杯，到店领取' } ] }
];
const planById = id => PLANS.find(p => p.id === id) || PLANS[0];
// 会员端演示只切换本地快照。每个项目只展示一种付款方式，线上或到店属于付款渠道。
const PLAN_BASE = JSON.parse(JSON.stringify(PLANS));
// 以下金额只用于没有商户数据的体验样例。正式预览读取 payment.offer.tiers。
const demoDeposits={none:[],single:[20],multi:[10,20,30]};
// 保留旧体验链接的场景编号，面板通过组合配置生成方案。
const SCENES = ['base','once','inst4','zero','zeroDeposit','both','tier','required'].map((id,no)=>({id,no}));
const sceneOf = v => SCENES.find(s => s.id === v || String(s.no) === String(v)) || null;
const planLabels={once:'全额付款',installment:'分期付款',zero:'零首付分期'};
function defaults(scene){
  const plans=[{inst4:'installment',zero:'zero',zeroDeposit:'zero',required:'zero'}[scene]||'once'];
  return {plans,deposit:['zeroDeposit','required'].includes(scene)?'single':'none',refund:'yes',limit:'yes',gift:scene==='once'?'no':'yes',days:90};
}
function projectFor(i,cfg){
    const method=cfg.plans[0];
    const b=JSON.parse(JSON.stringify(PLAN_BASE[i]));
    if(demoProject && !i)Object.assign(b,demoProject);
    else{
      const zero=method==='zero';
      const base=i?b.salePrice:128;
      const tiers=(method==='once'?[]:demoDeposits[cfg.deposit]||[])
        .map(amount=>({amount,total:zero?base+70-amount:base+20}));
      b.payment={...b.payment,payModes:['online'],payPlans:[method==='once'?'once':'installment'],zeroDownPayment:zero,zeroDownPaymentDepositEnabled:false};
      b.salePrice=base+60;
      b.offer={online:base,regular:base+20,ordinary:method==='installment',required:true,tiers,
        refundable:cfg.refund==='yes',limited:cfg.refund==='yes'};
      if(cfg.gift==='no')b.gifts=[];
      // 模拟方案由当日应付决定领取时机，门店预览沿用门店配置。
      b.giftsRequirePayment=!zero || tiers.length>0;
    }
    if(!demoProject&&b.valid)b.payment.serviceValidity={days:b.valid};
    const days=Number(demoProject?b.payment.reserveDays||b.valid:cfg.days);
    b.reserveDays=Number.isInteger(days)&&days>0&&days<=36500?days:90;
    if(b.offer)b.offer={...b.offer,required:true};
    b.pay=BP.normalize(b.payment,b.salePrice);
    if((b.pay.deposit||b.offer?.tiers.length)&&b.pay.modes.includes('online'))b.pay.modes=['online'];
    // 兼容旧预览的多种付款方式。已配置零首付的项目保留其定金规则。
    if(b.pay.plans.length>1)b.pay.plans=[b.pay.zeroDown?'installment':b.pay.plans[0]];
    return b;
}
function applyCases(scene){
  const cfg=state.setup||defaults(scene);
  PLANS.forEach((p,i)=>{
    const b=projectFor(i,cfg);
    Object.keys(p).forEach(k=>delete p[k]);Object.assign(p,b);
  });
}
const planTotal = p => p.kind === 'service' && !p.priceIsTotal ? p.times * p.price : p.price;
const disc = a => (Math.round(a.special / a.origin * 100) / 10).toFixed(1).replace(/\.0$/, '') + '折';
const kindLabel = k => k === 'service' ? '服务项目' : '技术项目';
const serviceInterval = a => a.interval > 0 ? `至少间隔 ${a.interval} 天` : '无需间隔';
const itemParams = a => a.kind === 'service' ? `${a.times} 次 · ${a.minutes} 分钟/次 · ${serviceInterval(a)} · ${a.deadline?'有效至 '+a.deadline:'有效 '+a.valid+' 天'}` : `单次操作 ${a.minutes} 分钟 · 项目收费 ${money(a.price)}`;
const bestOff = items => (Math.round(Math.min(...items.map(i => i.special / i.origin)) * 100) / 10).toFixed(1).replace(/\.0$/, '');
const priceParts = n => Number(n).toFixed(2).split('.');
const priceType = (n, cls) => { const [i, d] = priceParts(n); return `<span class="sx-price${cls ? ' ' + cls : ''}"><small>¥</small><b>${i}</b><small>.${d}</small></span>`; };

/* 付款：账单统一由 BeautyPay.bill 算（普通分期第 1 期含定金、零首付定金单列、零首付从第 2 期开始、按分均摊余数加前几期） */
const billOf = (p, choice, start) => BP.bill(p.salePrice, p.pay, choice.plan==='zero'?'installment':choice.plan, start || todayStr());
function defaultChoice(p){ return { plan:p.pay.plans.includes('once') ? 'once' : 'installment', mode:p.pay.modes[0] }; }
const yuan = BP.yuan;
function payChips(p){
  if(p.offer)return [p.offer.tiers.length?'定金方案':'付款方案','查看详情'];

  const pay = p.pay, out = [];
  if (pay.plans.includes('installment')){
    const b = BP.bill(p.salePrice, pay, 'installment', todayStr());
    out.push(b.zeroDown && b.deposit ? `零首付 · 定金 ${yuan(b.deposit.amount)}` : b.zeroDown ? `零首付 · 分 ${b.count} 期` : `分 ${b.count} 期 · 首期 ${yuan(b.periods[0].amount)}`);
  }
  if (pay.plans.includes('once')) out.push('一次付清');
  out.push(pay.modes.length > 1 ? '线上 / 到店付款' : pay.modes[0] === 'offline' ? '到店付款' : '线上付款');
  return out;
}
const giftKind = g => g.type === 'product' ? '赠送产品' : g.kind === 'tech' ? '赠送项目' : '赠送服务';
const giftUnit = g => g.type === 'product' ? '件' : demoProject ? '份' : '次';

/* 当前项目（act）= 雾白插画配色 + 这条项目活动的字段 */
const detailArt=src=>`<img src="${src}" style="display:block;width:100%;height:100%;object-fit:contain" alt="">`;
function withPlan(S, p){
  return Object.assign({}, S, p, { planId:p.id, deadline:p.deadline||'', item:p.name, kindLabel:kindLabel(p.kind), origin:planTotal(p), special:p.salePrice,
    spec:kindLabel(p.kind) + ' · ' + (p.kind === 'service' ? `${p.times} 次 · ${p.minutes} 分钟/次` : `单次操作 ${p.minutes} 分钟`),
    secPic:'项目图片', secStore:'服务门店', tagPending:p.kind === 'service' ? '待使用' : '待服务', tagDone:p.kind === 'service' ? '已用完' : '已完成',
    gallery: X => X.details?.length ? X.details.map(detailArt) : [prodOf(X), towel(X.P), swatchSvg(X.P, X.P.shade)] });
}
const giftArt = (g, S) => g.cover ? `<img class="bx-gimg" alt="" src="${g.cover}">` : g.img ? `<img class="bx-gimg" src="assets/draw/real/${g.img}.png" alt="">` : DRAW[g.draw](S.P);
const unlockLabel=()=>state.unlock==='all'?'付清后可领':state.unlock==='first'?'首期到账后可领':'付款后可领';
const giftDepositNote = p => '赠品定金 '+yuan(p.giftDeposit)+'，与项目定金分开。'+(p.giftRefundable?'参与前可申请退还，参与后不可退。':'支付后不可退。')+'预览仅展示领取条件。';
const giftRule = p => p.giftDeposit?'付赠品定金 '+yuan(p.giftDeposit)+' 后可领'+(p.giftRefundable?'，参与后不可退':'，定金不可退'):!p.giftsRequirePayment ? '下单后可领'
  : p.pay.zeroDown && (p.pay.deposit||p.offer?.tiers.length)?'付定金后可领':unlockLabel();
const LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>';
const GIFT_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="8.5" width="17" height="12" rx="1.5"/><path d="M2.5 8.5h19M12 8.5v12M12 8.5c-2.5 0-5-1.2-5-3.2 0-1.4 1.2-2.3 2.5-2.3 1.8 0 2.5 2.4 2.5 5.5zM12 8.5c2.5 0 5-1.2 5-3.2 0-1.4-1.2-2.3-2.5-2.3-1.8 0-2.5 2.4-2.5 5.5z"/></svg>';

/* 微信卡片预览只做演示，复制的链接可以实际打开对应网页。 */
let shareIt = null;
// 分享只传公开配置和项目编号。价格、期款及赠品始终由当前项目重算。
function syncSetupUrl(url,cfg){
  const q=url.searchParams;
  for(const key of ['method','deposit','paid','plan','setup'])q.delete(key);
  q.set('scene','6');
  if(cfg?.plans?.length){
    const parts=[cfg.plans.join(','),cfg.deposit,cfg.refund,cfg.limit,cfg.gift];
    if(cfg.days&&cfg.days!==90)parts.push('d'+cfg.days);
    q.set('setup',parts.join('.'));
  }
}
function readSetup(value){
  const m=/^([a-z,]{1,32})\.(none|single|multi)\.(yes|no)\.(yes|no)\.(yes|no)(?:\.(yes|no)\.(payment|order|deposit))?(?:\.d([1-9]\d{0,4}))?$/.exec(value||'');
  if(!m)return null;
  const requested=m[1].split(','),plans=Object.keys(planLabels).filter(k=>requested.includes(k));
  if(!plans.length||plans.length!==requested.length)return null;
  // 旧多选分享优先保留分享者选中的那一档。
  const linked=qs.get('method');
  const choice=plans.includes(linked)?linked:plans[0];
  const deposit=choice!=='once'?m[2]:'none';
  // 接受旧链接的定金、赠礼开关，按当前方案重算，避免旧参数绕过付款。
  return {plans:[choice],deposit,refund:m[3],limit:m[3],gift:m[5],days:Math.min(Number(m[8])||90,36500)};
}
function shareLink(it){
  const u=new URL(location.href);
  u.search='';u.hash='';
  const q=u.searchParams;
  if(IS_EXP)q.set('exp',EXP);
  if(launchDate)q.set('launch',launchDate);
  if(qs.get('pace')==='review')q.set('pace','review');
  if(state.setup)syncSetupUrl(u,state.setup);
  else q.set('scene',(sceneOf(state.scene)||SCENES[0]).no);
  if(ACTIVITY.end==='长期有效')q.set('period','long');
  q.set('plan',it.id);
  q.set('intro','1');
  if(it.selection){
    q.set('method',it.selection.plan);
    if(it.selection.deposit)q.set('deposit',it.selection.deposit);
  }
  return u.href;
}
const MP_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9.2 8.6a3.4 3.4 0 1 0 0 6.8c1.9 0 2.8-1.5 2.8-3.4s.9-3.4 2.8-3.4a3.4 3.4 0 1 1 0 6.8"/></svg>';
function mpCard(it){
  return `<div class="mp-card"><p class="mp-src"><i class="mp-logo" aria-hidden="true">N</i>妮采会员中心</p>
    <b class="mp-title">${esc(ACTIVITY.shareTitle)}${IS_EXP ? ' · 推广体验' : ''}</b>
    <span class="mp-img">${prodOf(it)}<em class="mp-tag"><small>${esc(it.item)}</small><b>${esc(priceCondition(it))} ${yuan(it.special)}</b></em></span>
    <p class="mp-foot">${MP_IC}小程序</p></div>`;
}
function renderShare(item){
  if(demoProject){toast('商户本机预览不支持外发');return;}
  const it = item || act; shareIt = it;
  $('shareCard').innerHTML = mpCard(it);
  MemberCard.prepare($('shareSheet'), shareLink(it));
  const r = $('shareReward');
  r.hidden = !allowCommission || !state.commission;
  r.textContent = `好友通过你分享的卡片完成购买，你可得 ¥${ACTIVITY.reward} 转发奖励`;
}
function shareSent(moments=false){
  const it = shareIt || act;
  const sheet=$('sentSheet');
  sheet.classList.toggle('is-moments', moments);
  $('snT').textContent=moments ? '朋友圈预览' : '好友收到的卡片示例';
  sheet.querySelector('.sh-s').textContent=moments ? '仅预览动态效果，不会实际发布' : '仅预览微信聊天效果，不会实际发送';
  sheet.querySelector('.chat-time').textContent=moments ? '我 · 刚刚' : '刚刚';
  $('sentCard').innerHTML = mpCard(it);
  $('sentTip').textContent = '好友点开后可查看「' + it.item + '」和所选付款方案。';
  open($('sentSheet'));
}
// 活动入口按主推项目展示。只有推广体验可模拟切换主推，单独分享仍以链接项目为准。
function featuredItem(items){
  const id=IS_EXP&&!demoProject?qs.get('featured'):null;
  return items.find(it=>it.id===id) || items.find(it=>it.id===ACTIVITY.featuredPlanId) || items[0];
}
const payHead = it => {
  const pay = it.pay, also = pay.plans.includes('once') ? ' · 也可全款' : '';
  if(it.offer)return ['付款方式',it.pay.plans.includes('once')?'全额付款':it.pay.zeroDown?'零首付分期':'分期付款'];
  if (!pay.plans.includes('installment')) return ['全款', '一次付清 ' + money(it.special)];
  const b = BP.bill(it.special, pay, 'installment', todayStr()), per = b.periods[b.periods.length - 1].amount;
  if (b.zeroDown && b.deposit) return ['零首付', `今日定金 ${yuan(b.deposit.amount)} · 余款分 ${b.count} 期${also}`];
  if (b.zeroDown) return ['零首付', `今天 ¥0 · 第 2 期起每期 ${yuan(per)}${also}`];
  return ['分期', `首期 ${yuan(b.periods[0].amount)} · 共 ${b.count} 期${also}`]; };
function giftRibbon(it, cls){
  if (!it.gifts.length) return '';
  const g = it.gifts[0], more = it.gifts.length > 1 ? ` 等 ${it.gifts.length} 件` : '', worth = it.gifts.reduce((n, x) => n + x.price * x.qty, 0);
  return `<button type="button" class="${cls}" data-cl="giftOpen" data-plan="${it.id}" data-i="0"><span class="gr-pic">${giftArt(g, it)}</span><span class="gr-copy"><b>加送 ${esc(g.name)}${more}</b><small>价值 ${money(worth)} · ${giftRule(it)}</small></span><em>看赠品 ›</em></button>`;
}
const cdHTML = () => '<b data-cd="d">--</b>天<b data-cd="h">--</b>:<b data-cd="m">--</b>:<b data-cd="s">--</b>';
// 活动以门店所在地的自然日结束，避免跨时区预览出现不同的倒计时。
function storeDay(value){
  const parts=/^(\d{4})[.-](\d{1,2})[.-](\d{1,2})$/.exec(value);
  return parts?Date.UTC(+parts[1],+parts[2]-1,+parts[3])-8*3600000:NaN;
}
function remaining(){
  return ACTIVITY.end==='长期有效'?Infinity:Math.max(0,(storeDay(ACTIVITY.end)+86400000-Date.now())||0);
}
function daysToStart(){
  return Math.max(0,Math.ceil((storeDay(ACTIVITY.start)-Date.now())/86400000)||0);
}
// 普通体验没有门店排期，预设五天后的开场用于展示倒数，模拟订单仍可走完。
// 有明确日期的链接和门店预览严格遵守项目日期，到点不重新计算五天。
const sampleLaunch=new Date(Date.now()+8*3600000+5*86400000).toISOString().slice(0,10);
function openingDays(){
  return ACTIVITY.end==='长期有效'?daysToStart():limitedDays();
}
function limitedDays(){
  if(demoProject)return daysToStart();
  if(configuredLaunch)return Math.max(0,Math.ceil((storeDay(configuredLaunch)-Date.now())/86400000));
  const start=Math.min(storeDay(sampleLaunch),storeDay(limitedEnd));
  return Math.max(0,Math.ceil((start-Date.now())/86400000));
}
// 正式日期用于到店和开场倒数。预售期间沿用项目付款规则。
function inPresale(){
  return !!demoProject && daysToStart()>0 && storeDay(ACTIVITY.presaleStart)<=Date.now();
}
function beforeSale(){
  return daysToStart()>0&&!inPresale();
}
function unavailable(){
  if(!demoProject && qs.get('status')==='paused')return '活动已暂停';
  if((!demoProject && qs.get('status')==='ended')||!remaining())return '活动已结束';
  if(demoProject && act?.deadline && act.deadline<todayStr())return '服务有效期已过';
  if(demoProject && act?.pay?.serviceValidity && act.pay.plans.includes('installment') &&
    !BP.serviceDates(todayStr(),act.pay.serviceValidity,act.pay.count,act.pay.zeroDown).length)return '服务有效期不足，暂无法分期';
  if(beforeSale())return '活动未开始';
  if(demoProject&&!orderOf()){
    if(slotsLeft(act,orderOf())===0)return '名额已满';
    if(limitReached())return '已达本次活动限选数';
  }
  return '';
}
function previewBlock(){
  const reason=unavailable();
  return (IS_EXP||demoProject) && reason==='活动未开始'?'':reason;
}
// 同一轮从抢单按钮可用时起算。项目列表、主推项目和其他项目共享截止点。
const round={ms:20000,until:0};
let roundTick;
function canRush(){
  return !previewBlock();
}
function renderRound(){
  clearTimeout(roundTick);
  if(!act || document.querySelector('.price-drop') || cur>1)return;
  const timed=canRush();
  if(timed && !round.until)round.until=performance.now()+round.ms;
  const ms=round.until-performance.now();
  const left=Math.max(0,Math.ceil(ms/1000));
  const render=(el,id)=>{
    const available=timed && !state.orders[id] && !holdFor(id) && !grabResults.has(id);
    const button=el.closest('button');
    if(!available){
      if(el.hasAttribute('data-clock')){
        delete el.dataset.clock;delete el.dataset.urgent;button.removeAttribute('aria-label');
      }
      return;
    }
    const label=left?grabLabel(id):'再抢一次';
    if(el.textContent!==label)el.textContent=label;
    el.dataset.clock=left?left+'秒':'已超时';
    el.toggleAttribute('data-urgent',left<=3);
    button.setAttribute('aria-label',planById(id).name+'，'+(left?label+'，剩余'+left+'秒':'抢单超时，再抢一次'));
  };
  if(cur===1)render($('mainBtn'),act.id);
  else screens.querySelectorAll('.pick-offer [data-buy]').forEach(el=>render(el,el.dataset.plan));
  if(timed && ms>0)roundTick=setTimeout(renderRound,Math.ceil(ms-(left-1)*1000));
}
function tryRound(){
  if(!canRush() || holdFor(act.id) || grabResults.has(act.id))return true;
  if(!round.until || performance.now()<round.until)return true;
  const retry=$('mainBtn').dataset.clock==='已超时';
  if(retry)round.until=performance.now()+round.ms;
  renderRound();
  toast(retry?'新一轮已开始，请点击抢单':'本轮已超时，请再抢一次');
  return false;
}
// 成功后按项目记录绝对截止时间，查看详情、刷新和改档都不续期。
const holdDuration=20*60*60*1000;
const grabResults=new Map();
function holdFor(id){
  if(beforeSale()||state.orders[id])return null;
  return state.holds[id]||null;
}
function grabLabel(id){
  const hold=holdFor(id);
  if(hold)return hold.until<=Date.now()?'重新抢单':hold.label;
  return grabResults.get(id)||(beforeSale()?'预演抢单':'立即抢单');
}
function rejectExpired(){
  const hold=holdFor(act.id);
  if(!hold || hold.until>Date.now())return false;
  if(payTarget && !payTarget.order)closePay();
  document.querySelector('.grab-won .grab-back')?.click();
  closeOverlays();
  go(1);
  toast('已过期，请重新抢单');
  return true;
}
function updateHold(){
  const hold=holdFor(act.id);
  const seconds=hold?Math.max(0,Math.ceil((hold.until-Date.now())/1000)):0;
  const expired=hold&&!seconds;
  if(expired && !hold.notified){
    hold.notified=true;
    save();
    if(document.querySelector('.grab-won') || !$('planSheet').hidden || payTarget || [2,6,7,8].includes(cur)){
      rejectExpired();
      return;
    }
  }
  if(expired && !$('mainBtn').disabled && $('mainBtn').textContent!=='重新抢单')$('mainBtn').textContent='重新抢单';
  const time=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(pad).join(':');
  document.querySelectorAll('.hold-time').forEach(box=>{
    box.hidden=!hold;
    if(!hold)return;
    if(expired){
      if(box.dataset.type!=='expired'){
        box.dataset.type='expired';
        box.textContent='名额已过期，请重新抢单';
      }
      return;
    }
    const type=hold.label==='确认订单'?'下单':'付款';
    if(box.dataset.type!==type || !box.querySelector('b')){
      box.dataset.type=type;
      box.innerHTML=type+'剩余 <b role="timer"></b> 逾期作废';
    }
    const clock=box.querySelector('b');
    if(clock.textContent!==time)clock.textContent=time;
  });
}
let awaitingLaunch=false;
function updatePlanLaunch(){
  const note=$('planLaunch'), days=openingDays();
  const preview=days>0 && !previewBlock();
  note.hidden=!preview;
  const text=inPresale()?'预售中 · '+ACTIVITY.start+' 起到店服务':preview?'距离活动开始还有 '+days+' 天':'';
  if(note.textContent!==text)note.textContent=text;
}
function tickCountdown(){
  updateHold();
  if(!$('planSheet').hidden)updatePlanLaunch();
  const blocked=unavailable(), left=remaining();
  if(blocked && (blocked!=='活动未开始'||!(IS_EXP||demoProject)))renderRound();
  const upcoming=blocked==='活动未开始';
  if(!blocked || upcoming){
    screens.querySelectorAll('.pick-offer [data-buy]').forEach(el=>{
      if(state.orders[el.dataset.plan])return;
      const label=el.dataset.clock==='已超时'?'再抢一次':grabLabel(el.dataset.plan);
      if(el.textContent!==label)el.textContent=label;
    });
  }
  if(awaitingLaunch && !blocked){
    awaitingLaunch=false;
    grabResults.clear();
    if(cur===1)renderEntry();
    screens.querySelectorAll('[data-launch-blocked]').forEach(b=>{
      b.disabled=false;delete b.dataset.launchBlocked;
      const label=b.querySelector('[data-buy]')||b;
      label.textContent=label.dataset.label||'立即抢单';
    });
    screens.querySelectorAll('.send').forEach(b=>{b.hidden=false;});
  }
  awaitingLaunch=upcoming;
  const badge=screens.querySelector('.period span');
  const status=inPresale()?'预售中 · 距活动开始 '+openingDays()+' 天':(upcoming||(!blocked&&openingDays()>0))?'距活动开始 '+openingDays()+' 天':blocked||(ACTIVITY.end==='长期有效'?'长期活动':'进行中');
  if(badge && badge.textContent!==status)badge.textContent=status;
  const timer=screens.querySelector('.st-cd');
  if(timer){
    timer.hidden=!!blocked || openingDays()>0;
    if(!timer.hidden){
      const values={d:Math.floor(left/864e5),h:Math.floor(left/36e5)%24,m:Math.floor(left/6e4)%60,s:Math.floor(left/1e3)%60};
      timer.querySelectorAll('[data-cd]').forEach(el=>{const k=el.dataset.cd;el.textContent=k==='d'?values.d:pad(values[k]);});
    }
  }
  if(blocked && !(upcoming && (IS_EXP||demoProject))){
    document.querySelector('.grab-won .grab-back')?.click();
    const unavailableButton=b=>{
      if(!b || !b.isConnected)return;
      b.disabled=true;
      if(upcoming)b.dataset.launchBlocked='true';
      const label=b.querySelector('[data-buy]')||b;
      if(label.textContent!==blocked)label.textContent=blocked;
    };
    screens.querySelectorAll('.pick-offer').forEach(b=>{if(!state.orders[b.dataset.plan])unavailableButton(b)});
    screens.querySelectorAll('.send').forEach(b=>{b.hidden=true;});
    if(!orderOf()){
      unavailableButton($('mainBtn'));
      if(!$('planSheet').hidden)close($('planSheet'));
    }
  }
}
setInterval(()=>{
  tickCountdown();
  if((cur===4||cur===5) && reservationExpired(orderOf()) && (cur===4 || $('dtsTitle').textContent!==expiredStatus(orderOf()))){
    if(payTarget?.order===orderOf())closePay();
    if(cur===4)go(5);else renderDetail();
  }
},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){tickCountdown();renderRound()}});
const RAYS = '<svg class="st-rays" viewBox="0 0 400 400" aria-hidden="true">' + Array.from({ length:18 }, (_, k) => `<path d="M200 200L${200 + 260 * Math.cos((k * 20 - 4) * Math.PI / 180)} ${200 + 260 * Math.sin((k * 20 - 4) * Math.PI / 180)}L${200 + 260 * Math.cos((k * 20 + 4) * Math.PI / 180)} ${200 + 260 * Math.sin((k * 20 + 4) * Math.PI / 180)}Z"/>`).join('') + '</svg>';
const ICON_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5.5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.5" r="2.6"/><path d="M8.3 10.8l7.4-4.1M8.3 13.2l7.4 4.1"/></svg>';
const SPARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z"/></svg>';
let featuredOffer,filterKind='all';
function updateCatalog(){
  screens.querySelectorAll('[data-cl="catalog"]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v===filterKind)));
  const active=screens.querySelector('.project-tabs [aria-pressed=true]');
  if(active) active.parentElement.querySelector('i').style.transform='translateX('+(active.offsetLeft+active.offsetWidth/2-14)+'px)';
  screens.querySelectorAll('.project-list article').forEach(x=>x.hidden=filterKind!=='all' && x.dataset.kind!==filterKind);
}
const careEase='cubic-bezier(.22,1,.36,1)';
function revealCards(){
  if(RM)return;
  screens.querySelectorAll('.project-list article:not([hidden])').forEach((card,i)=>{
    card.animate([{opacity:.2,transform:'translateY(16px)'},{opacity:1,transform:'none'}],
      {duration:350,delay:Math.min(i,4)*60,fill:'backwards',easing:careEase});
  });
}
window.addEventListener('resize',()=>{if(cur===0)updateCatalog()});
function switchKind(kind){
  filterKind=kind;
  updateCatalog();
  const tabs=screens.querySelector('.project-tabs');
  if(tabs.getBoundingClientRect().top<=phone.querySelector('.top').getBoundingClientRect().bottom+1){
    const y=screens.querySelector('.event').offsetHeight;
    if(innerWidth<880)window.scrollTo(0,y);else phone.scrollTop=y;
  }
  revealCards();
}
function quotedProject(p){
  const item=withPlan(STYLES.mist,p);
  configureOffer(item,state.choices[p.id],false);
  return item;
}
function priceCondition(it){
  const c=it.selection;
  if(!c)return it.pay.deposit?'含定金总价':'活动价';
  if(it.pay.technicalDeposit)return '含定金总价';
  if(c.plan==='once')return c.mode==='online'?'线上全额付款':'到店全额付款';
  if(c.plan==='installment')return c.deposit?'首期含定金 '+yuan(c.deposit)+' · 总价':'分期付款总价';
  return c.deposit?'定金 '+yuan(c.deposit)+' 档总价':'零首付分期总价';
}
function slotText(project,compact=false){
  const left=slotsLeft(project,state.orders[project.planId||project.id]);
  if(left===null)return '';
  if(left===0)return '名额已满';
  return compact?'剩 '+left+' 个名额':'剩余名额 '+left+' / '+project.quota;
}
function slotLabel(project){
  return project.quota?`<span class="project-slots" data-slots="${project.planId}">${slotText(project)}</span>`:'';
}
function refreshSlots(){
  screens.querySelectorAll('[data-slots]').forEach(node=>{
    const project=planById(node.dataset.slots);
    const label=slotText(project);
    if(node.textContent!==label)node.textContent=label;
  });
}
// 首页直达主推项目，其他项目沿用详情页的「更多优惠项目」入口。
function relatedCard(project,index){
  const order=BeautyStore.memberOrder(project);
  const availability=BeautyStore.quotaText(project,order);
  const action='data-cl="relatedProject" data-index="'+index+'"';
  return `<article data-kind="${project.kind}">
    <button class="read-item" ${action}>
      <strong>${esc(project.name)} <i>›</i></strong>
      <small>${project.kind==='tech'?'技术项目':'服务项目'} · ${esc(BeautyStore.priceOf(project).label)}</small>
      <span class="project-slots">${esc(availability)}</span>
    </button>
    <button class="pick-offer" ${action}><strong>${order?'查看订单':'查看项目'}</strong></button>
  </article>`;
}
function activityHTML(){
  const items=(demoProject?PLANS.slice(0,1):PLANS).map(quotedProject);
  featuredOffer=featuredItem(items);
  if(items[0]!==featuredOffer)items.unshift(items.splice(items.indexOf(featuredOffer),1)[0]);
  const catalog=items.concat(relatedProjects);
  const types=[['all','全部'],['service','服务项目'],['tech','技术项目']].map(([v,n])=>[v,n,catalog.filter(it=>v==='all'||it.kind===v).length]).filter(x=>x[2]);
  if(!types.some(x=>x[0]===filterKind))filterKind='all';
  return `
  <section class="scr sx-home st-home project-home" data-step="0">
    <header class="event">
      <svg class="cream" aria-hidden="true" viewBox="0 0 190 95">
<defs><path id="swatch" d="M14 39C44 17 112 5 176 8Q183 8 177 11C113 18 76 30 35 58C8 76 -5 53 14 39Z"/>
<g id="smear"><use href="#swatch" fill="currentColor" stroke="#86553a" stroke-opacity=".25"/>
<path d="M12 49Q56 14 165 9M17 56Q69 21 151 14" fill="none" stroke="#fffaf2" stroke-width="1.4" opacity=".84"/>
<path d="M8 55Q17 70 40 53Q92 18 174 11" stroke="#9c5836" stroke-opacity=".3" stroke-width="1.6" fill="none"/>
<circle cx="22" cy="47" r="2.4" fill="white"/></g></defs>
<g><use href="#smear" color="#f1dfcb" transform="translate(0 10) rotate(-10 80 30) scale(.98 .94)"/>
<path d="M36 50h1m16 -9h1m14 -10h1m18 -6h1m12 -7h1" stroke="white" stroke-linecap="round" stroke-width="2"/></g>
<g><use href="#smear" color="#efb59a" transform="translate(22 52) rotate(-19 45 30) scale(.95 .59)"/></g>
<g><use href="#smear" color="#aa6c50" transform="translate(57 84) rotate(-22) scale(.85 .21)"/></g></svg>
      <h2>${esc(ACTIVITY.name)}</h2>
      <div class="period">${ACTIVITY.end==='长期有效'?'<span>长期活动</span>':'<span>进行中</span><p class="st-cd">距结束 '+cdHTML()+'</p>'}</div>
      <button data-cl="openRules">规则 ›</button>
    </header>
    <nav class="project-tabs" aria-label="项目分类">${types.map(([v,n,c])=>`<button data-cl="catalog" data-v="${v}">${n}<sup>${c}</sup></button>`).join('')}<i aria-hidden="true"></i></nav>
    ${relatedProjects.length?`<p class="tip">${demoProject.memberLimit?'每人限选 '+demoProject.memberLimit+' 个项目 · ':''}同一项目仅可参与一次</p>`:''}
    <div class="project-list">${items.map(it=>{
      const tags=it.kind==='service'?it.times+'次 · 每次'+it.minutes+'分钟': '单次'+it.minutes+'分钟';
      const save=Math.round((it.origin-it.special)*100)/100;
      const condition=priceCondition(it).replace('一次性付款','全款').replace('档总价','档').replace('总价','');
      return `<article data-kind="${it.kind}">
        <div class="photo"><button class="open-photo" data-cl="openItem" data-plan="${it.id}" aria-label="查看${esc(it.item)}">${prodOf(it)}</button>
        <button class="send" data-cl="shareItem" data-plan="${it.id}" aria-label="转发${esc(it.item)}">${ICON_SHARE}</button></div>
        <button class="read-item" data-cl="openItem" data-plan="${it.id}">
          <strong>${esc(it.item)} <i>›</i></strong>
          <small>${tags}</small>${slotLabel(it)}
          <span class="prices"><span>原价 <s>${yuan(it.origin)}</s></span>
          <span>${condition}${save>0?`<em>立省${yuan(save)}</em>`:''}</span></span>
        </button>
        <button data-cl="openItem" class="pick-offer" data-plan="${it.id}">
          <span>活动价 <b>${yuan(it.special)}</b></span><strong data-buy="1" data-plan="${it.id}" data-label="立即抢单">立即抢单</strong>
        </button>
        ${it.gifts.length?`<button class="bonus" data-cl="giftOpen" data-plan="${it.id}"><b>加送</b><strong>${esc(it.gifts[0].name)}${it.gifts.length>1?'等'+it.gifts.length+'件':''}</strong><span> · ${giftRule(it)} ›</span></button>`:''}
      </article>`}).join('')}
      ${relatedProjects.map(relatedCard).join('')}
    </div>
    <div class="sx-end">${storeCard(STYLES.mist, '服务门店')}</div>
    <p class="tip">付款并经门店审核通过后，到店刷脸核销使用</p>
  </section>`;
}

/* ================= 屏幕：项目详情 → 选择店员 → 填写资料 → 付款 → 付款成功 → 订单详情 ================= */
const ICON = {
  share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5.5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.5" r="2.6"/><path d="M8.3 10.8l7.4-4.1M8.3 13.2l7.4 4.1"/></svg>',
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 11L12 4l8.5 7"/><path d="M6 9.5V20h4.5v-5.5h3V20H18V9.5"/></svg>'
};
const stepper = on => `<ol class="steps rise">${['选择店员', '填写资料', act.pay.zeroDown&&!act.pay.deposit?'下单':'付款'].map((t, k) => `<li class="${k + 1 < on ? 'done' : k + 1 === on ? 'on' : ''}">${t}</li>`).join('')}</ol>`;
const TERMS_INFO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/></svg>';
function termsCard(o){
  const stats = o.stats || [], rows = o.rows || [];
  return `<section class="card terms${o.cls ? ' ' + o.cls : ''}" aria-labelledby="${o.id}">
    <div class="terms-h"><h3 id="${o.id}">${o.title}</h3>${o.type ? `<em>${o.type}</em>` : ''}</div>
    ${stats.length ? `<div class="terms-stats" style="--n:${stats.length}">${stats.map(([n, u, l]) => `<div><b>${n}${u ? `<small>${u}</small>` : ''}</b><span>${l}</span></div>`).join('')}</div>` : ''}
    ${rows.length ? `<dl class="terms-rows">${rows.map(([l, v, hi]) => `<div><dt>${l}</dt><dd${hi ? ' class="hi"' : ''}>${v}</dd></div>`).join('')}</dl>` : ''}
    ${o.note ? `<p class="terms-note">${TERMS_INFO}<span>${o.note}</span></p>` : ''}
  </section>`;
}
function projectTerms(S){
  return termsCard(S.kind === 'service' ? {
    id:'projectTermsTitle', title:'项目信息', type:'服务项目',
    stats:[[S.times, '次', '服务次数'], [S.minutes, '分钟', '单次时长'], S.interval > 0 ? [S.interval, '天', '至少间隔'] : ['不限', '', '服务间隔'], ...(S.deadline?[]:[[S.valid, '天', '有效时长']])],
    rows:[...(S.deadline?[['服务截止',S.deadline,1]]:[]),['项目总价', money(S.origin)], ['活动截止', ACTIVITY.end, 1]],
    note:S.deadline?'付款和服务均须在截止日（含当天）前完成。':'服务周期从首次到店确认当天起算。提前付款不影响起算日。'
  } : {
    id:'projectTermsTitle', title:'项目信息', type:'技术项目',
    stats:[[S.minutes, '分钟', '单次操作'], [1, '次', '服务次数'], [1, '天', '提前预约']],
    rows:[['项目收费', money(S.price) + ' / 次'], ['活动截止', ACTIVITY.end, 1]],
    note:'请至少提前一天预约，到店由接待店员为你服务。'
  });
}
/* 付款：门店开了几种就给会员几种 —— 只开一种直接展示、不让选；开了多种才给选择。
   顺序：付款方式 → 付款渠道 → 今日应付 → 付款明细（分期才有）→ 付款说明；切换计划时这几块和底栏一起刷新，不残留上一个计划的金额 */
const modeName = m => m === 'online' ? '线上微信支付' : '到店付款';
function configureOffer(p, choice, remember=true){
  if(!p.offer)return;
  const rule=p.offer;
  const plan=p.pay.zeroDown?'zero':p.pay.plans[0];
  const mode=p.pay.modes.includes(choice?.mode)?choice.mode:(p.pay.modes.includes('online')?'online':p.pay.modes[0]);
  const q=BeautyOffer.quote(rule,plan==="installment" && rule.regular || p.salePrice,p.pay.technicalDeposit?'zero':plan,mode,choice?.deposit);
  p.selection={plan,mode,deposit:q.deposit};
  if(remember)state.choices[p.planId]=p.selection;
  p.options=[plan]; p.quote=q;
  p.special=p.salePrice=q.sale;
  p.pay={...p.pay,zeroDown:plan==='zero',deposit:q.deposit};
  if(!q.gift)p.gifts=[];
  if(rule.giftOnly)p.giftsRequirePayment=true;
}
/* 付款方式、渠道与定金共用同一组选项。只有一种方式时，标题直接显示固定结果。 */
function payCard(S,c,b,pendingDeposit){
  const rule=S.offer, pay=S.pay;
  const plans=S.options || pay.plans;
  const names={once:planLabels.once,installment:!rule && pay.zeroDown?'零首付分期':'分期付款',zero:'零首付分期'};
  const option=(action,value,label,selected)=>`<button type="button" data-cl="${action}" data-v="${value}" aria-pressed="${selected}">${label}</button>`;
  const choices=!pendingDeposit && rule && (pay.technicalDeposit||c.plan!=='once') && rule.tiers.length
    ? rule.tiers.map(t=>Number(t.amount))
    : [];
  const fixedNotice=typeof S.payment.depositRefundable==='boolean'?(S.payment.depositRefundable?'参与活动后定金不可退':'定金不可退')+' · ':'';
  const notice=b.deposit ? (S.quote?.notice || fixedNotice+'定金已含在最终优惠价内')
    +(b.technicalDeposit?'，'+BP.restText(b,pay):b.zeroDown?'，不占分期期数':'，抵扣首期，无需另付') : '';
  const about=pendingDeposit&&rule.tiers.length>1
    ? '定金档位 '+rule.tiers.map(t=>yuan(t.amount)).join(' / ')+'，确认后选档。定金已含在最终优惠价内。'
    :pendingDeposit?'':b.zeroDown&&!b.deposit?'无定金，免费下单，从第 2 期开始付':notice;
  return `<section class="bx-pay" aria-label="选择付款方式">
    ${plans.length>1?`<div class="tier"><div role="group" aria-label="付款方式">${plans.map(k=>option('pickPlan',k,names[k],c.plan===k)).join('')}</div></div>`:''}
    ${pay.modes.length>1?`<div class="tier">付款渠道<div role="group" aria-label="付款渠道">${pay.modes.map(m=>option('pickMode',m,modeName(m),c.mode===m)).join('')}</div></div>`:''}
    ${choices.length?`<div class="tier deposit-options">${choices.length===1?'单档定金':'选择定金'}${rule.giftOnly && planById(S.id).gifts.length?' · 付定金送礼':''}
      <div role="group" aria-label="定金">${choices.map(amount=>option('pickDeposit',amount,yuan(amount),c.deposit===amount)).join('')}</div>
    </div>`:''}
    ${hasVisitLimit(S)?'<p class="payment-rule">'+visitRule(S)+'</p>':''}
    ${about?`<p class="payment-rule">${esc(about)}</p>`:''}
  </section>`;
}
/* 付款明细：定金单独一行（不占期数），各期按商户设定的间隔排结算日 */
function schedRows(b, list, order){
  const firstDue = order ? list.findIndex(x => !x.paid) : -1, store = order && order.mode === 'offline';
  return list.map((r, i) => {
    const today = r.date === todayStr();
    const st = order?.audit === 'refunded' ? `<em>${r.paid ? '已退款' : '已取消'}</em>`
      : !r.paid && reservationExpired(order) ? '<em>已失效</em>'
      : order ? (r.paid ? `<em class="ok">${store ? '已收款' : '已付'}</em>` : i === firstDue ? `<em class="due">${store ? '到店应付' : '待付款'}</em>` : '<em>未到期</em>')
      : today ? '<em class="due">今天付</em>' : '<em>到期付</em>';
    return `<li class="${r.paid ? 'is-paid' : ''}${r.kind === 'deposit' ? ' is-dep' : ''}"><span class="bx-pn">${BP.lineName(r, b)}${r.kind === 'deposit' && !b.technicalDeposit ? '<i>不占期数</i>' : ''}</span><span class="bx-pd">${today ? '今天' : r.date}</span><b class="money">${money(r.amount)}</b>${st}</li>`;
  }).join('');
}
function billHTML(b){
  return `<p class="bx-bill-h"><b>付款计划</b><span>${b.zeroDown && b.deposit ? '定金 + ' : ''}分 ${b.count} 期 · ${BP.everyText(act.pay)}</span></p><ol class="bx-sched">${schedRows(b, BP.lines(b), null)}</ol>`;
}
function paymentDetails(b,c,planName,inSheet){
  const installment=b.plan==='installment';
  const later=Math.max(0, Math.round((b.sale-b.today)*100)/100);
  const detail=BP.restText(b,act.pay);
  const title=inSheet?'付款明细':planName+' · '+modeName(c.mode);
  const label=BP.dueLabel(b,c.mode);
  return `<summary>
    <strong>${title}</strong>
    <span><span class="bill-closed">${inSheet?'展开':'查看付款明细'}</span><span class="bill-open">收起</span></span>
  </summary>
  <div ${inSheet?'id="payDue"':''} class="bill-total">
    <p>成交总价 <b>${yuan(b.sale)}</b></p>
    ${installment||b.technicalDeposit?`<p>${label} <b>${yuan(b.today)}</b></p><p>剩余 <b>${yuan(later)}</b></p>`:''}
    <div>${esc(detail)}</div>
  </div>
  ${installment?`<div ${inSheet?'id="payBill"':''} class="bx-bill">${billHTML(b)}</div>`:''}
  ${c.mode==='offline'?'<p class="payment-rule">到店付款，门店确认后更新收款状态</p>':''}`;
}
/* 附赠未解锁时可看详情，仅领取按钮受限。 */
function giftReady(o){
  if(!o || o.audit==='refunded')return false;
  if(state.unlock==='all')return o.lines.every(x=>x.paid);
  if(state.unlock==='first')return !!o.lines.find(x=>x.kind!=='deposit')?.paid;
  return effective(o);
}
const effective = o => !!(o && o.lines.some(x => x.paid && x.amount > 0));
function giftCard(S, order){
  if (!S.gifts.length) return '';
  const locked = !!S.giftDeposit || reservationExpired(order) || order?.audit==='refunded' || (S.giftsRequirePayment && !giftReady(order));
  let note = giftRule(S);
  if (order?.audit==='refunded') note='订单已取消';
  else if (reservationExpired(order)) note=expiredStatus(order);
  else if (order && !locked){
    if (order.gifts.every(g=>g.done)) note='已全部核销';
    else if (order.gifts.every(g=>g.claimed)) note='已全部领取';
    else if (S.giftsRequirePayment) note='已生效，可领取';
  }
  const titleId=order?'orderGiftTitle':'giftTitle';
  return `<section class="card bx-gifts rise${locked ? ' is-locked' : ''}" aria-labelledby="${titleId}">
    <div class="terms-h"><h3 id="${titleId}">附赠内容</h3><em class="bx-gnote">${locked ? LOCK : ''}${note}</em></div>
    <ul class="bx-glist">${S.gifts.map((g, i) => {
      const st = order && order.gifts[i], claimed = st && st.claimed, done = st && st.done;
      const btn = !order ? '' : locked ? `<button type="button" class="bx-gbtn" disabled>${LOCK}${S.giftDeposit?'未解锁':note}</button>`
        : done ? '<span class="bx-gst">已核销</span>' : claimed ? '<span class="bx-gst due">已领取 · 待核销</span>' : `<button type="button" class="bx-gbtn" data-cl="claimGift" data-i="${i}">立即领取</button>`;
      return `<li><button type="button" class="bx-gopen" data-cl="giftOpen" data-plan="${S.planId}" data-i="${i}" aria-label="看赠品详情：${esc(g.name)}"><span class="bx-gart">${giftArt(g, S)}</span><span class="bx-gcopy"><b>${esc(g.name)}<small>${giftKind(g)}</small></b><span>${esc(g.spec)} · ${g.qty} ${giftUnit(g)}</span><em>参考价值 ${money(g.price * g.qty)} · 看详情 ›</em></span></button>${btn}</li>`;
    }).join('')}</ul>
    ${S.giftDeposit?`<p class="bx-gfoot">${giftDepositNote(S)}</p>`:!order ? `<p class="bx-gfoot">附赠不另收费、不计入活动价${S.giftsRequirePayment ? '，付款生效后在订单里领取' : '，下单后在订单里领取'}，每份只能领一次</p>` : ''}
  </section>`;
}

function screensHTML(S){
  const P = () => prodOf(S), K = S.kind;
  const mini = tag => `<div class="prow"><div class="pic">${P()}</div><div style="min-width:0"><b>${esc(S.item)}</b><small>${esc(S.spec)}</small></div>${tag}</div>`;
  const progress = K === 'service' ? `<div class="card prog rise" id="useCard"><div class="prog-h"><span>已使用</span><b><i id="useN">0</i> / ${S.times} 次</b></div><div class="dots" id="useDots">${Array.from({ length:S.times }, () => '<i></i>').join('')}</div><p class="prog-last" id="useLast">还未使用</p></div>` : '';
  return activityHTML() + `
  <section class="scr sx-detail" data-step="1" data-kind="${K}">
    <div class="sx-stage">
      <p class="sx-word" aria-hidden="true">${S.word}</p>
      <button type="button" class="sx-stage-pic" data-cl="openGallery" data-image="0" aria-haspopup="dialog" aria-label="查看大图"><i class="sx-glow"></i><span class="float">${P()}</span></button>
      <em class="sx-stamp is-big">${disc(S).replace('折', '')}<small>折</small></em>
      <p class="sx-stage-cap"><span>${S.metaL}</span><span>${S.metaR}</span></p>
    </div>
    <div class="sx-body">
      <p class="sx-kindrow"><em>项目活动 · ${S.kindLabel}</em><button type="button" class="sx-rule-link" data-cl="openRules">规则说明 ›</button></p>
      <div class="project-heading"><h2 class="sx-dname">${esc(S.item)}</h2><b id="planBadge"></b></div>
      <p class="sx-dspec">${esc(S.desc)}</p>
      <div class="sx-dprice">${priceType(S.special, 'is-big')}<span class="sx-dorig"><s class="money">原价 ${money(S.origin)}</s><b>立省 ${yuan(S.origin - S.special)}</b></span></div>
      <p class="sx-low is-soft project-limits">${slotLabel(S)}<span>${S.memberLimit?'本活动每人限选 '+S.memberLimit+' 个项目':'每位会员限购 1 份'}</span></p>
      ${hasVisitLimit(S)?'<p class="visit-terms">'+visitRule(S)+'</p>':''}
      <details class="bill-view" id="projectBill"></details>
      ${giftCard(S, null)}
      ${projectTerms(S)}
    </div>
    <section class="sx-gallery"><p class="sx-gal-h"><b>${S.secPic}</b><span>左右滑动 · 点图放大</span></p>
      <div class="sx-strip">${S.gallery(S).map((picture, index) => `<button type="button" class="gallery-thumb sx-thumb" data-cl="openGallery" data-image="${index}" aria-haspopup="dialog" aria-label="放大第 ${index + 1} 张图片"><span class="gallery-art" aria-hidden="true">${picture}</span></button>`).join('')}</div>
    </section>
    <div class="sx-end">${storeCard(S, S.secStore)}</div>
    <div class="dock plan-dock"><div class="hold-time" hidden></div><div class="dk-price"><small id="dkLabel">应付</small><b class="money" id="dkAmt">${money(S.special)}</b></div><button type="button" class="dk-btn" id="mainBtn" data-cl="start" aria-haspopup="dialog">选择付款方式</button></div>
  </section>

  <section class="scr" data-step="2">
    ${stepper(1)}
    <div class="card rise" style="padding-bottom:16px"><div class="step-cover">${P()}</div>
      <p class="s2-name">${esc(S.item)}</p><p class="s2-price">活动价<b class="money">${money(S.special)}</b><s class="money">${money(S.origin)}</s></p><p class="bx-s2pay" id="s2Pay"></p></div>
    ${giftRibbon(S,"st-gift")}
    <button type="button" class="card staff-row rise" data-cl="openStaff"><span class="ava empty" id="cdAva">?</span><span><small>接待店员</small><b id="cdStaff" class="ph">未选择</b></span><em id="cdAct">去选择 ›</em></button>
    <p class="tip rise">请选择为你服务的店员，到店后由TA为你核销</p>
    <div class="dock"><button type="button" class="dk-btn wide" data-cl="openStaff">选择店员</button></div>
  </section>

  <section class="scr" data-step="6">
    ${stepper(2)}
    <div class="pf-head rise"><b id="pfHeroT">填写资料</b><span id="pfHeroS">用于下单登记与门店核销</span></div>
    <div class="card pf rise">
      <div class="pf-row"><label for="pfName">昵称<i>*</i></label><input id="pfName" maxlength="12" placeholder="请输入昵称" autocomplete="nickname"><span></span></div>
      <div class="pf-row"><label id="pfGdL">性别<i>*</i></label><div class="lg-gd pf-gd" role="radiogroup" aria-labelledby="pfGdL"><button type="button" role="radio" aria-checked="false" data-cl="gender" data-g="女"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="9" r="5"/><path d="M12 14v7M9 18h6"/></svg>女</button><button type="button" role="radio" aria-checked="false" data-cl="gender" data-g="男"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="14" r="5"/><path d="M13.6 10.4L19 5M14.6 5H19v4.4"/></svg>男</button></div><span></span></div>
      <div class="pf-row"><label for="pfPhone">电话<i>*</i></label><input id="pfPhone" type="tel" maxlength="13" placeholder="请输入手机号" autocomplete="tel"><span></span></div>
      <div class="pf-row"><label for="pfCompany">单位<i>*</i></label><input id="pfCompany" maxlength="24" placeholder="请输入单位或学校"><span class="chk" id="pfChkCompany" hidden>请更新</span></div>
      <div class="pf-row"><label id="bdL">生日</label><button type="button" class="pick" id="clBirthVal" data-cl="openBirth" aria-labelledby="bdL clBirthVal"><em style="font-style:normal">请选择生日</em></button><span></span></div>
      <div class="pf-row pf-arow"><label for="pfAddrTxt">住址</label><div class="pa"><textarea class="pf-addr" id="pfAddrTxt" rows="2" placeholder="请输入省市区和详细地址"></textarea><button type="button" class="pa-link" data-cl="openScan"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>手工输入</button></div><span class="chk" id="pfChkAddr" hidden>请更新</span></div>
    </div>
    <div class="card msum rise"><div class="pic">${P()}</div><div style="min-width:0"><b>${esc(S.item)}</b><small>接待店员 <span id="pfStaff">—</span></small><small id="pfPay"></small></div><span class="off"><small>已省</small><b class="money">${money(S.origin - S.special)}</b></span></div>
    <div class="dock"><div class="dk-price"><small id="pfDueL">应付</small><b class="money" id="pfDue">${money(S.special)}</b></div><button type="button" class="dk-btn" id="pfBtn" data-cl="profDone">提交并付款</button></div>
  </section>

  <section class="scr" data-step="4">
    ${stepper(4)}
    <div class="ok rise"><div class="ok-mark">${checkSvg(S)}</div><h2 class="ok-title" id="okTitle">付款成功</h2><p class="ok-amt" id="okAmt"></p><p class="ok-no" id="okOrder"></p>${slotLabel(S)}</div>
    <div class="card rise">${mini('<span class="tag" id="okTag">待核销</span>')}
      <div class="rows compact" style="margin-top:6px"><p><span>接待店员</span><b id="okStaff">—</b></p><p><span>付款方式</span><b id="okPlan">—</b></p><p><span>下次付款</span><b id="okNext">—</b></p><p><span>服务门店</span><b>${SHOP.name} · ${SHOP.branch}</b></p><p class="r-act"><span>门店电话</span><button type="button" class="rv" data-cl="callShop" aria-label="拨打门店电话 ${SHOP.phoneShow}"><b>${SHOP.phoneShow}</b><i class="rv-ic">${IC.phone}</i></button></p><p class="r-act"><span>门店地址</span><button type="button" class="rv" data-cl="navShop" aria-label="导航到门店"><b>${SHOP.short}</b><i class="rv-ic">${IC.pin}</i></button></p></div></div>
    <div class="visit-notice rise" id="okVisit" hidden></div>
    <p class="tip rise" id="okTip">门店审核通过后即可预约，到店刷脸核销；未通过将原路全额退款</p>
    <button type="button" class="link-home rise" data-cl="home">${ICON.home}<span>返回首页</span></button>
    <div class="confetti" id="confetti" aria-hidden="true"></div>
    <div class="dock"><button type="button" class="dk-btn ghost-dk" data-cl="openShare">分享好友</button><button type="button" class="dk-btn wide" data-cl="go5">查看订单详情</button></div>
  </section>

  <section class="scr" data-step="5">
    <div class="dt-st rise" id="dtStatus"><i class="dt-ico" id="dtsIco" aria-hidden="true">${DT_ICON.wait}</i><div><b id="dtsTitle">${S.tagPending}</b><span id="dtsDesc">—</span></div></div>
    <div class="card rise">${mini(`<b class="money" style="color:var(--acc2);font-size:16px">${money(S.special)}</b>`)}</div>
    <div class="visit-notice rise" id="dtVisit" hidden></div>
    <section class="card bx-pay rise" aria-labelledby="dtPayTitle"><div class="terms-h"><h3 id="dtPayTitle">付款方式</h3><em id="dtPayType">—</em></div>
      <div class="bx-paid" id="dtPaidBox"></div>
      <ol class="bx-sched" id="dtSched"></ol>
      <button type="button" class="btn bx-paybtn" id="dtPayBtn" data-cl="payNext" hidden>支付第 2 期</button>
      <p class="bx-sub" id="dtPayTip" hidden></p></section>
    <button type="button" id="btnArrive" class="btn bx-paybtn rise" data-cl="confirmVisit" hidden>模拟确认首次到店</button>
    <div id="dtGifts"></div>
    ${progress}
    ${storeCard(S, S.secStore)}
    <div class="card rows compact rise" style="padding-block:2px"><p id="reserveRow" hidden><span>到店截止</span><b id="reserveEnd"></b></p><p><span>订单编号</span><b id="dtOrder">—</b></p><p><span>下单时间</span><b id="dtPaid">—</b></p><p><span>接待店员</span><b id="dtStaff">—</b></p><p><span>手机号</span><b id="dtPhone">—</b></p><p><span>${K === 'service'||S.valid ? '服务截止' : '活动截止'}</span><b id="dtValid">—</b></p>${K === 'service' ? '<p><span>下次可约</span><b id="dtNext">—</b></p>' : ''}</div>
    <div class="dock"><button type="button" class="dk-btn ghost-dk" id="btnReject" data-cl="auditReject">模拟审核不通过</button><button type="button" class="dk-btn wide" id="btnPass" data-cl="auditPass">模拟门店审核通过</button><button type="button" class="dk-btn wide" id="btnVerify" data-cl="verify" hidden>模拟店员核销</button></div>
  </section>
  <section class="scr" data-step="7"><div class="wxp wx" id="wxAddrPage">
    <div class="wxp-nav"><button type="button" class="back" data-cl="wxClose" aria-label="返回"></button><h2>收货地址</h2><button type="button" class="act" id="wxManageBtn" data-cl="wxManage">管理</button></div>
    <div class="wxp-list" id="wxAddrList"></div><p class="wxp-empty" id="wxAddrEmpty" hidden>还没有收货地址</p>
    <div class="wxp-foot"><button type="button" class="wxp-green" data-cl="wxAdd">新增收货地址</button></div></div></section>

  <section class="scr" data-step="8"><div class="wxp wx">
    <div class="wxp-nav"><button type="button" class="back" data-cl="wxEditBack" aria-label="返回"></button><h2 id="wxEditTitle">新增收货地址</h2><button type="button" class="act" data-cl="wxSave">保存</button></div>
    <div class="wxf">
      <div class="wxf-row"><label for="wxName">收货人</label><input id="wxName" maxlength="12" placeholder="请填写收货人姓名"></div>
      <div class="wxf-row"><label for="wxTel">手机号码</label><input id="wxTel" type="tel" maxlength="13" placeholder="请填写收货人手机号"></div>
      <div class="wxf-row"><label for="wxRegion">所在地区</label><input id="wxRegion" maxlength="30" placeholder="省 / 市 / 区"></div>
      <div class="wxf-row area"><label for="wxDetail" style="padding-top:14px">详细地址</label><textarea id="wxDetail" maxlength="60" rows="2" placeholder="街道、门牌号、楼层等"></textarea></div>
    </div>
    <div class="wxf"><div class="wxf-row"><label id="wxDefL">设为默认地址</label><button type="button" class="wxsw" id="wxDefSw" role="switch" aria-checked="false" aria-labelledby="wxDefL" data-cl="wxDefToggle"></button></div></div>
  </div></section>`;
}
/* ================= 状态 ================= */
const TITLES = { 0:'最惠变美项目', 1:'项目详情', 2:'选择店员', 4:'下单成功', 5:'订单详情', 6:'填写资料', 7:'收货地址', 8:'新增收货地址' };
const BACK = { 1:0, 2:1, 4:0, 5:0, 6:2, 7:6, 8:7 };
const DEFAULT = { flow:'new', loc:false, login:false, phone:'', avatar:'', name:'', staff:'', server:'', profile:false,
  birth:'', birthCal:'solar', birthLeap:false, company:'', address:'', addrName:'', addrTel:'', memberYears:0, zombie:false,
  wxAddrs:null, planId:'hydra', choices:{}, orders:{}, holds:{}, commission:true, realName:'', gender:'', setup:null, scene:'base', channel:'base',unlock:'payment',participation:'service' };
const WX_SEED = [
  { id:'a1', name:'啦啦啦', tel:'138****6620', region:'广东省广州市白云区', detail:'谢家庄和邱七巷 12 号', def:true },
  { id:'a2', name:'啦啦啦', tel:'138****6620', region:'广东省广州市天河区', detail:'体育西路 103 号 维多利广场 A 座 2801', def:false },
  { id:'a3', name:'陈宇', tel:'133****2862', region:'广东省广州市海珠区', detail:'新港中路 397 号 TIT 创意园 B 栋 501', def:false }
];
/* 合伙人「推广体验」：?exp=公开体验标识&scene=场景编号。分享链接仅携带公开的项目与演示配置，用独立的模拟数据（存 sessionStorage、和会员自己的演示订单分开），
   不真实扣款、发礼或核销 */
const qs = new URLSearchParams(location.search);
let EXP = (qs.get('exp') || '').trim(), IS_EXP = /^[a-z0-9-]{1,24}$/i.test(EXP);
const previewKey=qs.get('preview');
// 仅交互图内嵌的客户端可从指定节点起步。所有订单、名额和资料都留在这一个预览窗口。
const mapStep=IS_EXP&&!previewKey&&window.frameElement?.hasAttribute('data-member-flow')?qs.get('step'):'';
let mapCopy;
if(mapStep){
  try{mapCopy=BeautyCopy.copyOf({...JSON.parse(qs.get('copy')||'{}'),version:2})}catch{}
}
const allowCommission=!IS_EXP&&!previewKey;
// 仅推广演示可指定开场样例，商户预览仍读取门店日期。
const normalStart=ACTIVITY.start;
const launchParam=qs.get('launch');
let launchDate=IS_EXP&&!previewKey&&/^\d{4}-\d{2}-\d{2}$/.test(launchParam)
  &&Number.isFinite(Date.parse(launchParam))&&(qs.get('period')==='long'||storeDay(launchParam)<=storeDay(limitedEnd))
  &&new Date(launchParam).toISOString().slice(0,10)===launchParam?launchParam:'';
const configuredLaunch=launchDate;
if(launchDate)ACTIVITY.start=launchDate;
let demoProject=null;
if(/^beauty-preview-[a-f0-9-]{36}$/.test(previewKey)){
  try{
    const config=JSON.parse(sessionStorage.getItem(previewKey));
    ACTIVITY.name=String(config.activity||'项目活动').replace(/[<>&"']/g,'').slice(0,50);
    ACTIVITY.desc='商户本机演示';
    ACTIVITY.presaleStart=config.presaleStart;
    ACTIVITY.start=String(config.start||'').replace(/[^0-9.\-]/g,'');
    ACTIVITY.end=String(config.end||'').replace(/[^0-9.\-]/g,'')||'长期有效';
    const i=config.item, tech=i.kind==='technical', total=Number(config.salePrice);
    if(!Number.isFinite(total)||total<=0||BeautyOffer.validate(config.payment.offer,total))throw Error();
    const clean=v=>String(v||'').replace(/[<>&"']/g,'').slice(0,80);
    const localCover=value=>/^data:image\/(?:png|webp|jpeg|jpg);base64,[a-z0-9+/=]+$/i.test(value)?value:'';
    const localDetails=list=>Array.isArray(list)?list.slice(0,9).map(localCover).filter(Boolean):[];
    demoProject={cover:localCover(i.cover),details:localDetails(i.details),name:clean(config.name),kind:tech?'tech':'service',price:Number(i.price),priceIsTotal:!!i.priceIsTotal,times:tech?1:Number(i.count)||1,
      minutes:Number(i.duration)||0,interval:Number(i.interval)||0,valid:Number(i.valid)||0,deadline:/^\d{4}-\d{2}-\d{2}$/.test(i.deadline)?i.deadline.replace(/-/g,'.'):'',
      desc:clean(config.description)||clean(config.activity)||'到店体验',metaL:'',metaR:'',salePrice:total,
      activityId:config.activityId,projectId:config.projectId,
      memberLimit:Number.isSafeInteger(config.memberLimit)&&config.memberLimit>0?config.memberLimit:0,
      quota:Number.isSafeInteger(i.quota)&&i.quota>0?i.quota:0,joined:Number.isSafeInteger(i.claimed)?i.claimed:0,
      displayPrice:Number(i.displayPrice)||0,payment:config.payment, offer:config.payment.offer,
      giftRefundable:config.giftRefundable!==false,giftDeposit:Number.isFinite(Number(config.giftDeposit))&&Number(config.giftDeposit)>0?Number(config.giftDeposit):0,
      giftsRequirePayment:!!config.giftsRequirePayment,
      gifts:config.gifts.map(g=>({name:clean(g.name),price:Number(g.price)||0,qty:Number(g.qty)||1,
        type:g.type==='product'?'product':'project',kind:g.kind==='technical'?'tech':'service',
        cover:localCover(g.cover),details:localDetails(g.details),spec:clean(g.spec)||'到店领取',draw:'bowl',about:clean(g.about)||'商户附赠'}))};
  }catch(_){ document.body.textContent='预览已失效，请从商户端重新打开。'; return; }
}
function storage(){
  if(mapStep)return null;
  try{return IS_EXP||demoProject?sessionStorage:localStorage}catch{return null}
}
if(!demoProject && qs.get('period')==='long'){
  ACTIVITY.start=launchDate;
  ACTIVITY.end='长期有效';
}
function storageKey(){
  if(limitedSession)return limitedSession+encodeURIComponent(demoProject.projectId);
  if(demoProject)return previewKey+'-order';
  const key=IS_EXP?'nicai_beauty_exp_v3'+(launchDate?'_'+launchDate:''):'nicai_beauty_pay_v3';
  return ACTIVITY.end==='长期有效'?key+'_long':key;
}
// 同一标签页模拟一位会员。会员入口和开启限制的活动按项目保留订单，临时模板预览独立。
const limitedSession=demoProject?.activityId && demoProject.projectId &&
  (demoProject.memberLimit||demoProject.quota||sessionStorage.getItem('beauty-home-preview')===previewKey) && !qs.has('templatePreview')
  ? 'beauty-participation:'+encodeURIComponent(demoProject.activityId)+':' : '';
const relatedProjects=limitedSession && sessionStorage.getItem('beauty-home-preview')===previewKey
  ? BeautyStore.activeProjects().filter(p=>p.activityId===demoProject.activityId && p.projectId!==demoProject.projectId)
    .map(p=>({...p,kind:p.item.kind==='technical'?'tech':'service'}))
  : [];
let KEY=storageKey(),STORE=storage();
function limitReached(){
  if(!limitedSession||!demoProject.memberLimit||!STORE)return false;
  let count=0;
  for(const key of Object.keys(STORE)){
    if(!key.startsWith(limitedSession)||key===KEY)continue;
    try{
      const order=JSON.parse(STORE.getItem(key))?.orders?.hydra;
      if(usesSlot(order))count++;
    }catch{continue}
  }
  return count>=demoProject.memberLimit;
}
let state = Object.assign({}, DEFAULT);
try { const raw = STORE && STORE.getItem(KEY); if (raw){ const o = JSON.parse(raw); for (const k in state) if (o[k] !== undefined) state[k] = o[k]; } } catch (e) {}
state.loc = false;
// 商户本机预览固定为指定的项目，不混入默认演示项目。
if(demoProject){
  state.planId='hydra'; state.scene='base';state.channel='base';

}
function save(){ try { if (STORE) STORE.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

let cur = 1, act = null;
const device = $('device'), phone = $('phone'), screens = $('screens');
function open(el){ if (!el) return; el.hidden = false; const f = el.querySelector('input:not([readonly]),.btn,button'); if (f && f.focus) setTimeout(() => f.focus({ preventScroll:true }), 60); }
function close(el){ if (el) el.hidden = true; }
let toastT = 0;
function toast(msg){ const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 1800); }
const {pendingVisit,usesSlot,slotsLeft}=BeautyStore;
function expiredStatus(o){
  if(!o||o.audit==='refunded')return '';
  if(pendingVisit(o)&&Date.now()>=o.reserveUntil)return o.bill.deposit?'已自动放弃':'预约已失效';
  if(o.endsAt&&(firstVisit(o)||act?.deadline)&&Date.now()>=o.endsAt&&(o.verify!=='done'||o.lines.some(x=>!x.paid)))return '服务已截止';
  return '';
}
const reservationExpired=o=>!!expiredStatus(o);
const firstVisit=o=>o.firstVisitAt||o.used[0]?.time;
function serviceUntil(o){
  if(act.deadline)return act.deadline;
  const first=firstVisit(o);
  return first?addDaysStr(first.slice(0,10),act.valid):'首次到店确认后起算';
}
const reserveTime=o=>storeStamp(o.reserveUntil===o.endsAt?o.endsAt-1:o.reserveUntil);
function renderVisit(el,o){
  el.hidden=!pendingVisit(o);
  if(el.hidden)return;
  const days=o.reserveDays||act.reserveDays;
  el.innerHTML=o.bill.deposit
    ?'<strong>成交期限 '+Number(days)+' 天</strong><span>成交截止 '+reserveTime(o)+'</span><small>已付首期或全款不受此限，逾期未付首期且无参与记录自动放弃</small>'
    :'<strong>'+(demoProject?'成交期限 ':'到店有效期 ')+Number(days)+' 天</strong><span>到店截止 '+reserveTime(o)+'</span><small>已付首期或全款不受此限，逾期未参与视为放弃</small>';
}
const orderOf = () => act && state.orders[act.planId];
const choiceOf = () => { const p = act; if (!p) return null; const c = state.choices[p.planId]; return c && (p.options||p.pay.plans).includes(c.plan) && p.pay.modes.includes(c.mode) ? c : defaultChoice(p); };
const nextDue = o => o.lines.find(x => !x.paid);
const paidSum = o => Math.round(o.lines.filter(x => x.paid).reduce((s, x) => s + x.amount * 100, 0)) / 100;
const modeLabel = m => m === 'online' ? '线上微信支付' : '到店付款';

function renderNav(n){
  const toHome = n !== 0 && BACK[n] === 0, canBack = n !== 0 || history.length > 1 || !demoProject;
  $('navCap').hidden = !canBack;
  $('homeBtn').hidden = $('ncSep').hidden = n === 0 || toHome;
  $('backTxt').textContent = n===0&&!demoProject?'会员首页': n===1 ? '更多优惠项目' : toHome ? '返回首页' : '返回';
  $('backBtn').setAttribute('aria-label', n===0&&!demoProject?'会员首页': n===1 ? '更多优惠项目' : toHome ? '返回活动首页' : '返回上一步');
  $('homeBtn').setAttribute('aria-label', '回到活动首页');
}
function go(n){
  cur = n;
  screens.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', +s.dataset.step === n));
  $('clTitle').textContent = TITLES[n] || '项目详情';
  document.body.classList.toggle('on-wx', n === 7 || n === 8);
  renderNav(n);
  modes.refresh();
  if(n===0){
    // 从分享详情或模式预览返回列表后，刷新仍停留在列表。
    if(!demoProject && qs.has('plan')){
      const url=new URL(location.href);
      for(const key of ['plan','method','deposit','paid']){
        url.searchParams.delete(key);qs.delete(key);
      }
      url.searchParams.set('intro','0');qs.set('intro','0');
      history.replaceState(null,'',url);
    }
    renderActivity();
  }
  if(n===0||n===1)refreshSlots();
  if (n === 1 || n === 2 || n === 6) renderEntry();
  if (n === 2) renderCode();
  if (n === 4){ renderPaid(); celebrate(); }
  if (n === 4) window.ActivityFinish.finish('beauty',!allowCommission||state.commission===false?0:ACTIVITY.reward,()=>go(5),'beauty.html');
  if (n === 5) renderDetail();
  if (n === 6){ renderBirth(); renderAddr(); $('pfStaff').textContent = state.staff || '—'; }
  if(n===1)tickCountdown();
  queueMicrotask(renderRound);
  phone.scrollTop = 0; if (window.innerWidth < 880) window.scrollTo(0, 0);
}

/* ---------- 项目详情：会员只看到门店勾选的付款方式；分期时先看清每期结算日和金额 ---------- */
// 确认分期方案后再展开多档定金。是否展开只属于这一次弹窗，不写进项目或分享参数。
let depositOpen=false;
function needsDepositStep(c){
  return !depositOpen && c.plan!=='once' && act.offer?.tiers?.length>1;
}
function onlineSaving(id,selection,price){
  if(selection?.deposit||selection?.plan!=='once'||selection.mode!=='online')return 0;
  return Math.max(0,Math.round(planById(id).salePrice*100)-Math.round(price*100))/100;
}
// 先比较项目原价和含定金总价，再说明定金档带来的额外优惠。定金本身不重复扣减。
function depositSummary(b){
  if(!b.deposit)return '';
  const before=planById(act.planId).salePrice;
  const saving=Math.round((act.origin-b.sale)*100)/100;
  const extra=Math.round((before-b.sale)*100)/100;
  return `<div class="tier-total" aria-live="polite" aria-atomic="true">
    <div>${saving>0?`<span>原价 <s>${yuan(act.origin)}</s></span>`:''}
    <strong>${saving>0?'优惠至':'成交总价'} <b>${yuan(b.sale)}</b></strong>
    ${saving>0?`<em>立省 ${yuan(saving)}</em>`:''}</div>
    ${extra>0?`<small>原活动价 ${yuan(before)}，本档再省 ${yuan(extra)}</small>`:''}
  </div>`;
}
function renderEntry(){
  const c = choiceOf(), o = orderOf(), b = billOf(act, c), label = BP.dueLabel(b, c.mode);
  const review=$('planReview'), focused=document.activeElement;
  const pending=needsDepositStep(c);
  const planName=b.technicalDeposit?'定金下单':b.plan==='once'?planLabels.once:b.zeroDown?planLabels.zero:planLabels.installment;
  const keepOpen=!$('planSheet').hidden && $('planBreakdown')?.open;
  const extra=onlineSaving(act.planId,c,b.sale);
  review.innerHTML=`<p class="pay-project project-limits">${esc(act.item)}${slotLabel(act)}</p>
    ${extra?`<p class="payment-rule">线上全额付款，比活动价再省 ${yuan(extra)}</p>`:''}
    ${depositSummary(b)}
    ${payCard(act,c,b,pending)}
    <details class="bill-view" id="planBreakdown"${keepOpen?' open':''}>${paymentDetails(b,c,planName,true)}</details>`;
  if(focused && focused.dataset?.cl && !focused.isConnected){
    const replacement=Array.from(review.querySelectorAll('button')).find(el=>el.dataset.cl===focused.dataset.cl && el.dataset.v===focused.dataset.v);
    replacement?.focus({preventScroll:true});
  }
  const projectBill=$('projectBill');
  projectBill.hidden=!!o;
  if(!o)projectBill.innerHTML=paymentDetails(b,c,planName,false);
  const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
  set('pfDueL', label); set('pfDue', money(b.today));
  const depositInfo=b.deposit?(b.technicalDeposit||b.zeroDown?'定金 '+yuan(b.deposit.amount)+' · 剩余 '+yuan(b.rest):'首期含定金 '+yuan(b.deposit.amount))+' · ':'';
  const line = planName+' · '+depositInfo + (act.quote?.notice ? act.quote.notice + ' · ' : '') + (b.plan==='once'?'':b.count+' 期 · ') + modeLabel(c.mode);
  set('s2Pay', line); set('pfPay', line);
  const pb = $('pfBtn'); if (pb) pb.textContent = c.mode === 'offline' || !b.today ? '提交订单' : '提交并付款';
  const hold=holdFor(act.id),action=b.today?'去付款':'确认订单';
  if(grabResults.has(act.id) && !beforeSale())grabResults.set(act.id,action);
  if(hold && hold.until>Date.now() && hold.label!==action){
    hold.label=action;
    save();updateHold();
  }
  const headline=b.technicalDeposit?'定金下单':b.plan==='once'?planLabels.once:b.zeroDown?'零首付参与活动':planLabels.installment;
  set('planBadge',headline);
  set('planTitle',headline);
  updatePlanLaunch();
  set('dkLabel',planName+' · 总价'); set('dkAmt',money(act.special));
  set('planDueLabel',pending?'预计今日应付':label);set('planDueAmt',money(b.today));
  const accept=$('planSheet').querySelector('[data-cl=planAccept]');
  accept.disabled=!pending && beforeSale();
  accept.textContent=accept.disabled?'活动未开始':pending?'确认并选定金'
    :b.technicalDeposit||b.zeroDown&&b.deposit?'确认定金并继续':b.zeroDown?'免费下单':b.plan==='once'?'确认全款并继续':'确认分期并继续';
  const mb = $('mainBtn'); if (mb) mb.textContent = o ? '已购买 · 查看订单' : grabLabel(act.id);
}
function renderActivity(){
  updateCatalog();
  screens.querySelectorAll('[data-buy]').forEach(b => { b.textContent = state.orders[b.dataset.plan] ? '已购买 · 查看' : grabLabel(b.dataset.plan); });
  tickCountdown();
}

/* ---------- 赠品详情：送的是什么、值多少、什么时候能领 ---------- */
function openGift(p, i){
  const it = withPlan(STYLES.mist, p), g = it.gifts[i]; if (!g) return;
  $('gsPic').innerHTML = giftArt(g, it);
  $('gsKind').textContent = giftKind(g);
  $('gsT').textContent = g.name;
  $('gsSpec').textContent = g.spec + ' · ' + g.qty + ' ' + giftUnit(g);
  $('gsRows').innerHTML = [['参考价值', money(g.price * g.qty)], ['数量', g.qty + ' ' + giftUnit(g)], [g.type === 'product' ? '规格' : '服务内容', g.spec], ['随哪个项目送', it.item],
    ['什么时候能领', giftRule(p)+'，以门店返回的可领取状态为准'], ['要不要另付钱', p.giftDeposit?giftDepositNote(p):'不用，附赠不另收费、不计入活动价'], ['怎么领', '订单里点领取，到店刷脸核销；每份只能领一次'], ['说明', g.about || '—']]
    .map(r => '<p><span>' + r[0] + '</span><b>' + esc(r[1]) + '</b></p>').join('');
  if(g.details?.length){
    $('gsRows').insertAdjacentHTML('beforeend',`<div class="sx-strip">${g.details.map((src,index)=>`<button type="button" class="gallery-thumb sx-thumb" data-cl="openGallery" data-gift-image="${i}" data-image="${index}" aria-label="放大赠品详情图 ${index+1}">${detailArt(src)}</button>`).join('')}</div>`);
  }
  const others = it.gifts.length > 1 ? it.gifts.map((x, k) => `<button type="button" class="gs-o${k === i ? ' on' : ''}" data-cl="giftOpen" data-plan="${p.id}" data-i="${k}">${esc(x.name)}</button>`).join('') : '';
  $('gsOthers').innerHTML = others; $('gsOthers').hidden = !others;
  $('gsGo').dataset.plan = p.id; $('gsGo').hidden = cur !== 0;
  open($('giftSheet'));
}

/* ---------- 提示：已购买（每个项目限购 1 份） ---------- */
function showTip(){
  const o = orderOf();
  $('tpIco').textContent = '✓'; $('tpTitle').textContent = '你已购买过这个项目'; $('tpDesc').textContent = '每位会员每个项目限购 1 份，可以在订单详情里查看付款方式和使用进度。';
  $('tpNext').hidden = true;
  const inf = $('tpInfo');
  inf.innerHTML = [['订单编号', o.orderNo], ['下单时间', o.createdAt]].map(r => `<p><span>${r[0]}</span><b>${esc(r[1])}</b></p>`).join(''); inf.hidden = false;
  $('tpOkBtn').textContent = '我知道了'; $('tpDetail').hidden = false; $('tpDetail').textContent = '查看订单详情';
  $('tpActs').className = 'tp-acts';
  open($('tipSheet'));
}

/* ---------- 立即购买：定位 → 手机号 → 头像昵称 → 是否已买 → 选择店员 ---------- */
function startFlow(){
  if(rejectExpired())return;
  if (!state.loc){ open($('locSheet')); return; }
  if (!state.login || !state.phone){ openLogin(); return; }
  if (!profReady()){ openProfile(); return; }
  if (orderOf()){ showTip(); return; }
  go(2);
}
const WX_AVATAR = '<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="24" fill="#e6e8ea"/><circle cx="24" cy="19.4" r="7.2" fill="#fff"/><path d="M24 28.8c-7 0-12.1 3.8-13.1 9.2h26.2c-1-5.4-6.1-9.2-13.1-9.2z" fill="#fff"/></svg>';
const AV_PH = '<svg class="ph" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="18.5" r="7.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 40c1.8-7.4 7.6-11.2 14-11.2S36.2 32.6 38 40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
function renderAv(){ const b = $('lgAvatar'), has = state.avatar === 'wx'; b.className = 'lg-av' + (has ? ' has' : ''); b.innerHTML = has ? WX_AVATAR : AV_PH; const t = $('lgAvTxt'); if (t) t.textContent = has ? '点击更换头像' : '点击设置头像'; }
function profReady(){ return !!(state.name && state.realName && state.gender); }
function updateLoginBtn(){ const b = $('lgSubmit'), ok = profReady(); b.classList.toggle('dim', !ok); b.setAttribute('aria-disabled', String(!ok)); }
function renderLogin(){
  $('lgPhoneTxt').textContent = state.phone || '手机号快捷填写';
  $('lgPhoneBtn').className = 'wxphone' + (state.phone ? ' ok' : '');
  $('lgPhoneTip').textContent = state.phone ? '已获取微信绑定手机号' : '使用微信绑定的手机号，用于接收订单通知';
  $('lgNext').disabled = !state.phone;
}
function renderProfile(){ const n = $('lgName'), r = $('lgReal'); if (document.activeElement !== n) n.value = state.name || ''; if (document.activeElement !== r) r.value = state.realName || ''; renderAv(); renderGender(); updateLoginBtn(); }
function openLogin(){ renderLogin(); open($('loginSheet')); }
function openProfile(){ renderProfile(); open($('profileSheet')); }
function doAuthAllow(){
  close($('wxAuth'));
  state.phone = '138****6620'; state.login = true; save(); renderLogin();
  setTimeout(() => { toast('已获取微信手机号'); setTimeout(() => { close($('loginSheet')); setTimeout(() => { if (profReady()) startFlow(); else openProfile(); }, 240); }, 520); }, 220);
}
function doLoginNext(){
  if (!state.phone){ toast('请先获取微信手机号'); return; }
  close($('loginSheet')); setTimeout(() => { if (profReady()) startFlow(); else openProfile(); }, 240);
}
function doProfileNext(){
  state.name = ($('lgName').value || '').trim(); state.realName = ($('lgReal').value || '').trim();
  if (!state.phone){ toast('请先获取微信手机号'); return; }
  if (!state.name){ toast('请填写昵称'); return; }
  if (!state.realName){ toast('请填写姓名'); return; }
  if (!state.gender){ toast('请选择性别'); return; }
  state.login = true; save(); close($('profileSheet'));
  /* 头像昵称设好后先弹「关注公众号」，再进选择店员（12-09 客户） */
  setTimeout(() => window.FollowMP ? FollowMP.ask(startFlow) : startFlow(), 280);
}

/* ---------- 选择店员 ---------- */
function renderStaff(){
  $('staffList').innerHTML = STAFF.map(s => `<button type="button" class="st-it" role="radio" aria-checked="${s.name === state.staff}" data-staff="${s.name}"><span class="st-av">${s.name[0]}</span><span style="min-width:0"><b>${s.name}</b><small>工号 ${s.no} · ${SHOP.name}</small></span>${s.rec ? '<span class="st-rec">推荐</span>' : '<span></span>'}<span class="st-ck"></span></button>`).join('');
}
/* 未选择前店员为空，不预选、不推荐，避免店员占单 */
function renderCode(){
  renderStaff();
  const has = !!state.staff;
  const n = $('cdStaff'); if (n){ n.textContent = has ? state.staff : '未选择'; n.className = has ? '' : 'ph'; }
  const av = $('cdAva'); if (av){ av.textContent = has ? state.staff[0] : '?'; av.className = 'ava' + (has ? '' : ' empty'); }
  const ac = $('cdAct'); if (ac) ac.textContent = has ? '更换 ›' : '去选择 ›';
}
function afterStaff(){
  if (cur !== 2 || !state.staff || orderOf()) return;
  if (canSkipProf()){
    const project = act;
    toast(billOf(act,choiceOf()).today?'老会员资料已完善，直接付款':'资料已完善，正在免费下单');
    setTimeout(() => { if (cur === 2 && project === act && $('staffSheet').hidden) payStart(); }, 700);
    return;
  }
  openProf();
}

/* ---------- 填写资料（僵尸粉逐项核对） ---------- */
const ASK_LIST = [ { key:'phone', name:'手机号', title:'是否更改手机号', el:'pfPhone' }, { key:'company', name:'单位', title:'是否更改单位', el:'pfCompany' }, { key:'address', name:'详细住址', title:'是否更改地址', el:'pfAddrTxt' } ];
let askIdx = -1;
const profOrig = { company:'', address:'' };
function askStart(){ askIdx = -1; askNext(); }
function askNext(){
  askIdx++;
  if (askIdx >= ASK_LIST.length){ close($('askSheet')); toast('核对完成，确认无误可提交付款'); return; }
  const it = ASK_LIST[askIdx];
  $('askKicker').textContent = '第 ' + (askIdx + 1) + ' 项 / 共 ' + ASK_LIST.length + ' 项';
  $('askTitle').textContent = it.title; $('askVal').textContent = state[it.key] || '—'; $('askInput').value = state[it.key] || '';
  $('askViewAsk').hidden = false; $('askViewEdit').hidden = true; $('askVal').hidden = false;
  open($('askSheet'));
}
function askEditMode(){ $('askViewAsk').hidden = true; $('askViewEdit').hidden = false; $('askVal').hidden = true; setTimeout(() => $('askInput').focus(), 80); }
function askCancelEdit(){ $('askViewAsk').hidden = false; $('askViewEdit').hidden = true; $('askVal').hidden = false; }
function askSaveVal(){
  const it = ASK_LIST[askIdx]; if (!it) return;
  const v = ($('askInput').value || '').trim(); if (!v){ toast('请填写' + it.name); return; }
  state[it.key] = v; save(); $(it.el).value = v;
  if (it.key === 'company') setChk('pfChkCompany', v === profOrig.company);
  if (it.key === 'address') setChk('pfChkAddr', v === profOrig.address);
  toast(it.name + '已更新'); askNext();
}
function setChk(id, same){ const el = $(id); if (!el) return; el.className = 'chk' + (same ? '' : ' dirty'); el.textContent = same ? '请更新' : '已修改'; }
function canSkipProf(){ return state.profile && !state.zombie && (state.memberYears || 0) >= 3 && state.name && state.gender && state.phone && state.company; }
function renderGender(){ document.querySelectorAll('[data-cl="gender"]').forEach(b => b.setAttribute('aria-checked', b.dataset.g === state.gender)); }
function openProf(){
  profOrig.company = state.company || ''; profOrig.address = state.address || '';
  const hasProf = !!(state.company || state.address);
  $('pfChkCompany').hidden = $('pfChkAddr').hidden = !(state.zombie && hasProf);
  setChk('pfChkCompany', true); setChk('pfChkAddr', true);
  $('pfHeroT').textContent = state.zombie ? '请核对你的资料' : '填写资料';
  $('pfHeroS').textContent = state.zombie ? '资料已带出，请逐项确认' : '用于下单登记与门店核销';
  $('pfName').value = state.name || ''; $('pfPhone').value = state.phone || ''; $('pfCompany').value = state.company || '';
  renderGender();
  go(6);
  if (state.zombie) setTimeout(askStart, 500);
}
function doProf(){
  state.name = $('pfName').value.trim(); state.phone = $('pfPhone').value.trim(); state.company = $('pfCompany').value.trim(); state.address = $('pfAddrTxt').value.trim();
  if (!state.name){ toast('请填写昵称'); $('pfName').focus(); return; }
  if (!state.gender){ toast('请选择性别'); return; }
  if (!state.phone){ toast('请填写电话'); $('pfPhone').focus(); return; }
  if (!state.company){ toast('请填写单位'); $('pfCompany').focus(); return; }
  state.profile = true; save(); payStart();
}

/* ---------- 付款（上线：后端下单返回支付参数 → wx.requestPayment；成功后以后端订单状态为准） ---------- */

/* ---------- 下单与付款（上线：后端按门店的付款方式生成各期账单；线上期次走 wx.requestPayment，到店期次由门店在审核端确认收款） ---------- */
let payTarget = null;
/* 订单账单：lines = 定金（有的话）+ 各期，逐行记已付 / 已收款；bill 留着生成文案（第几期、首期、零首付） */
function newOrder(){
  const c = choiceOf(), now = Date.now(), createdAt=storeStamp(now).slice(0,16), b = billOf(act,c,createdAt.slice(0,10));
  const endsAt=demoProject&&act.deadline?storeDay(act.deadline)+86400000:null;
  const o = { endsAt, orderNo:'BP-' + createdAt.slice(0,10).replaceAll('.','') + '-' + String(100 + Math.floor(Math.random() * 900)),
    reserveDays:hasVisitLimit(act)?act.reserveDays:0,
    reserveUntil:hasVisitLimit(act)?Math.min(now+act.reserveDays*86400000,endsAt||Infinity):null,
    createdAt, staff:state.staff, plan:c.plan, mode:c.mode, audit:'pending', used:[], verify:'pending', refundAt:'',
    bill:{ plan:b.plan, technicalDeposit:b.technicalDeposit, zeroDown:b.zeroDown, count:b.count, rest:b.rest, sale:b.sale, deposit:b.deposit, periods:b.periods },
    lines:BP.lines(b).map(r => Object.assign({ paid:false, paidAt:'', via:'' }, r)),
    gifts:act.gifts.map(() => ({ claimed:false, done:false })) };
  delete state.holds[act.planId];
  grabResults.delete(act.planId);
  state.orders[act.planId] = o; save(); refreshSlots(); updateHold(); return o;
}
const lineName = (o, r) => BP.lineName(r, o.bill);
function payStart(){
  if (payTarget || orderOf() || (cur !== 2 && cur !== 6)) return;
  // 老会员选完店员会延时直达这里，零元单也必须在建单前核对活动期限。
  if (rejectExpired()) return;
  const blocked = unavailable();
  if (blocked){ go(1); tickCountdown(); toast(blocked); return; }
  const c = choiceOf(), b = billOf(act, c);
  if (c.mode === 'offline' || !b.today){ newOrder(); go(4); return; }
  openPay(b.today);
}
function openPay(amount, order){
  // 固定本次交易的项目、订单和期次，模拟支付期间禁止切到别的项目。
  modes.lock(true);
  const background = [phone, $('dmFab')].filter(el => !el.inert);
  payTarget = { project:act, step:cur, order, line:order && nextDue(order), background, busy:false };
  background.forEach(el => { el.inert = true; });
  $('wpAmt').textContent = Number(amount).toFixed(2);
  $('wpForm').hidden = false; $('wpBusy').hidden = true; $('wpDone').hidden = true;
  open($('paySheet'));
}
function closePay(){
  close($('paySheet'));
  modes.lock(false);
  payTarget.background.forEach(el => { el.inert = false; });
  payTarget = null;
}
function markPaid(o,via){
  const p=nextDue(o);
  if(!p)return;
  p.paid=true;p.paidAt=nowStr();p.via=via;
}
// 首次确认只记一次。服务起算与下单、收款、审核互相独立，已付期次保留原记录。
function confirmFirstVisit(o){
  if(!o||o.audit!=='passed'||firstVisit(o)||reservationExpired(o))return;
  o.firstVisitAt=nowStr();
  if(act.deadline||!act.valid)return;
  o.endsAt=storeDay(serviceUntil(o))+86400000;
  if(o.bill.plan!=='installment')return;
  const periods=o.lines.filter(line=>line.kind==='period');
  const dates=BP.serviceDates(o.firstVisitAt.slice(0,10),{days:act.valid},periods.length,o.bill.zeroDown);
  dates.forEach((date,i)=>{
    if(periods[i].paid)return;
    periods[i].date=date;
    o.bill.periods[i].date=date;
  });
}
function payDo(){
  const target = payTarget;
  if (!target || target.busy || $('paySheet').hidden) return;
  target.busy = true;
  $('wpForm').hidden = true; $('wpBusy').hidden = false;
  setTimeout(() => {
    if (target !== payTarget) return;
    if (act !== target.project || cur !== target.step || orderOf() !== target.order ||
        (target.order && (reservationExpired(target.order) || target.order.audit === 'refunded' || nextDue(target.order) !== target.line))){
      closePay(); toast('订单已变化，请重新核对'); return;
    }
    if(!target.order && rejectExpired())return;
    if(!target.order && unavailable()){closePay();go(1);toast(unavailable());return;}
    const order = target.order || newOrder();
    markPaid(order, '线上微信'); save();
    $('wpBusy').hidden = true; $('wpDone').hidden = false;
    setTimeout(() => {
      if (target !== payTarget) return;
      closePay();
      if (cur !== target.step || orderOf() !== order) return;
      if (!target.order) go(4);
      else { renderDetail(); toast(nextDue(order) ? '本期已付款' : '全部期次已付清'); }
    }, 800);
  }, 900);
}
function payCancel(){
  if (!payTarget || payTarget.busy) return;
  closePay(); toast(cur === 6 ? '已取消付款，资料已保存' : '已取消付款');
}
function payNext(){
  const o = orderOf(), p = o && nextDue(o); if (!p || payTarget || cur !== 5 || o.audit === 'refunded') return;
  if (p.kind==='balance'&&o.audit!=='passed'){toast('请先模拟审核通过，再到店结清余款');return;}
  if (o.mode === 'offline'||p.kind==='balance'){ markPaid(o, '到店付款'); save(); renderDetail(); toast(`门店已确认收款：${lineName(o, p)} ${money(p.amount)}`); return; }
  openPay(p.amount, o);
}

/* ---------- 下单成功 / 订单详情 ---------- */
function renderPaid(){
  const o = orderOf(); if (!o) return;
  const paid = effective(o), due = nextDue(o), first = o.lines[0];
  $('okTitle').textContent = paid ? '付款成功' : '下单成功';
  $('okAmt').textContent = paid ? `已付${first.kind === 'deposit' ? '定金' : first.kind === 'period' ? '首期' : ''} ${money(paidSum(o))}` : o.mode === 'offline' ? `到店应付 ${money(due.amount)}（${lineName(o, due)}）` : `今天 ¥0 · ${lineName(o, due)} ${due.date} 付 ${money(due.amount)}`;
  $('okOrder').textContent = '订单编号 ' + o.orderNo + ' · ' + o.createdAt;
  $('okStaff').textContent = o.staff || '—';
  $('okPlan').textContent = BP.planLabel(o.bill) + ' · ' + modeLabel(o.mode);
  $('okNext').textContent = due ? `${lineName(o, due)} ${due.date === todayStr() ? '今天' : due.date} · ${money(due.amount)}` : '已全部付清';
  renderVisit($('okVisit'),o);
  $('okTag').textContent = '待审核'; $('okTag').className = 'tag';
  $('okTip').textContent = !paid && o.bill.zeroDown && !o.bill.deposit
    ? '今天无需付款，审核通过后即可预约。请按分期计划付款。'
    : o.mode === 'offline' && !paid ? '请到店付款，门店确认收款并审核通过后即可预约，到店刷脸核销' : '门店审核通过后即可预约，到店刷脸核销；未通过将原路全额退款';
}
/* 门店审核（演示）：通过后才能到店使用；不通过原路退回已付金额 */
function auditPass(){ const o = orderOf(); o.audit = 'passed'; save(); renderDetail(); toast('门店审核已通过，可到店使用'); }
function auditReject(){ const o = orderOf(); o.audit = 'refunded'; o.refundAt = nowStr(); save(); refreshSlots(); renderDetail(); toast(paidSum(o) ? '审核未通过，已原路全额退款' : '审核未通过，订单已取消'); }
function claimGift(i){
  const o = orderOf(); if (!o || !o.gifts[i]) return;
  if(act.giftDeposit||reservationExpired(o)||o.audit==='refunded'||o.gifts[i].claimed||(act.giftsRequirePayment && !giftReady(o)))return;
  o.gifts[i].claimed = true; save(); renderDetail(); toast('已领取，到店刷脸核销即可拿到');
}
/* 模拟店员核销：先核销已领取的附赠，再按次核销服务项目；技术项目一次完成 */
function doVerify(){
  const o = orderOf(); if (!o || o.audit !== 'passed') return;
  const gs = o.gifts.filter(g => g.claimed && !g.done);
  if (gs.length){ gs.forEach(g => { g.done = true; }); save(); renderDetail(); toast(`已刷脸核销 ${gs.length} 份附赠`); return; }
  if(o.verify==='done')return;
  confirmFirstVisit(o);
  if (act.kind === 'service'){
    o.used.push({ time:nowStr(), staff:o.staff || '—' });
    if (o.used.length >= act.times) o.verify = 'done';
    save(); renderDetail();
    toast(o.verify === 'done' ? `第 ${o.used.length} 次服务已核销，全部 ${act.times} 次已用完` : `第 ${o.used.length} 次服务已核销，还剩 ${act.times - o.used.length} 次`);
    return;
  }
  o.verify = 'done'; save(); renderDetail(); toast('项目服务已完成核销');
}
function renderDetail(){
  const o = orderOf(); if (!o) return;
  const done = o.verify === 'done', k = act.kind, used = o.used, au = o.audit, due = nextDue(o), sum = paidSum(o);
  const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
  $('btnPass').hidden = $('btnReject').hidden = au !== 'pending';
  $('btnVerify').hidden = au !== 'passed';
  $('btnArrive').hidden = au!=='passed'||!!firstVisit(o)||done||!act.valid||!!act.deadline||reservationExpired(o);
  $('dtStatus').className = 'dt-st' + (done || au === 'refunded' ? ' done' : '');
  $('dtsIco').innerHTML = DT_ICON[done ? 'done' : au === 'refunded' ? 'back' : 'wait'];
  try{
    const key='store.preview.beauty.orders',rows=JSON.parse(localStorage.getItem(key)||'[]');
    if(o.orderNo)localStorage.setItem(key,JSON.stringify([{id:o.orderNo,name:act.name||'最惠变美项目',staff:o.staff},...rows.filter(row=>row.id!==o.orderNo)].slice(0,40)));
  }catch{}
  set('dtOrder', o.orderNo); set('dtPaid', o.createdAt); set('dtStaff', o.staff || '—'); set('dtPhone', state.phone || '—');
  /* 付款方式 */
  set('dtPayType', o.bill.technicalDeposit?'线上定金 · 到店结清':modeLabel(o.mode));
  /* 到店付款分开显示「到店应付」和「已收款」（以门店确认为准）；线上付款显示已付进度 */
  $('dtPaidBox').innerHTML = `<p class="bx-plan">${BP.planLabel(o.bill)}</p>` + (au === 'refunded'
    ? `<div class="bx-paidline"><span>${sum ? '已退还 <b class="money">' + money(sum) + '</b>' : '未收款'} · 订单已关闭</span></div>`
    : o.mode === 'offline' && !reservationExpired(o)
    ? `<div class="bx-paid2"><p><small>到店应付</small><b class="money">${money(due && au !== 'refunded' ? due.amount : 0)}</b><span>${due && au !== 'refunded' ? lineName(o, due) + (due.date === todayStr() ? ' · 今天' : ' · ' + due.date) : au === 'refunded' ? '订单已关闭' : '已全部收齐'}</span></p><p><small>已收款</small><b class="money">${money(sum)}</b><span>以门店确认为准</span></p></div>`
    : `<div class="bx-paidline"><span>已付 <b class="money">${money(sum)}</b> / ${money(o.bill.sale)}</span><i class="sx-bar"><i style="width:${(o.bill.sale ? sum / o.bill.sale * 100 : 0).toFixed(1)}%"></i></i></div>`);
  $('dtSched').innerHTML = schedRows(o.bill, o.lines, o);
  $('dtPayTitle').textContent = o.bill.plan==='installment'&&act.valid&&!act.deadline&&!firstVisit(o)&&due?'付款方式 · 到店前为预计排期':'付款方式';
  const pb = $('dtPayBtn'), tip = $('dtPayTip');
  pb.hidden = !due || au === 'refunded';
  if (due) pb.textContent = due.kind==='balance'||o.mode === 'offline' ? `模拟门店确认收款 · ${lineName(o, due)} ${money(due.amount)}` : `支付${lineName(o, due).replace(' · 首期', '')} · ${money(due.amount)}`;
  tip.hidden = !due || au === 'refunded';
  if (due) tip.textContent = due.kind==='balance'&&au!=='passed'?'审核通过后可模拟到店结清余款。':due.kind==='balance'?'到店后一次付清余款，由门店确认收款。':o.mode === 'offline' ? '请到店付款，门店确认收款后「已收款」会更新' : due.date === todayStr() ? '本期今天到期' : `本期结算日 ${due.date}，按期付款不影响后续服务`;
  let refundInfo='';
  if(o.bill.deposit){
    const participated=state.participation==='payment'?effective(o):state.participation==='gift'?o.gifts.some(g=>g.claimed):o.used.length>0||o.verify==='done';
    const refundable=act.offer
      ?act.offer.refundable&&(!act.offer.limited||!participated)
      :act.payment.depositRefundable!==false&&!participated;
    const status=o.audit==='refunded'?'已取消':reservationExpired(o)?expiredStatus(o)+'，请联系门店'
      :!o.lines[0].paid?'未收取':refundable?'可申请退还':'不可退';
    refundInfo=`<p class="card" style="padding:14px">${o.bill.technicalDeposit||o.bill.zeroDown?'定金':'首期含定金'} ${money(o.bill.deposit.amount)} · ${status}（演示）</p>`;
  }
  $('dtGifts').innerHTML = refundInfo+giftCard(act, o);
  renderVisit($('dtVisit'),o);
  $('reserveRow').hidden=!pendingVisit(o);
  $('reserveRow').querySelector('span').textContent=o.bill.deposit?'成交截止':'到店截止';
  if(o.reserveUntil)set('reserveEnd',reserveTime(o));
  if(reservationExpired(o)){
    const status=expiredStatus(o);
    set('dtsTitle',status);
    set('dtsDesc',status==='服务已截止'?'服务周期已结束，请联系门店':o.bill.deposit?'成交期限内未付首期且无参与记录':'逾期未到店，视为自动放弃');
    set('dtNext','不可预约');set('useLast',status);set('dtValid',status==='服务已截止'?serviceUntil(o):'—');
    $('btnPass').hidden=$('btnReject').hidden=$('btnVerify').hidden=pb.hidden=tip.hidden=true;
    $('dtGifts').querySelectorAll('button').forEach(b=>b.disabled=true);
    return;
  }
  if(inPresale()&&due&&(o.mode==='offline'||due.kind==='balance')){
    pb.hidden=true;tip.textContent=ACTIVITY.start+' 起可到店结清';
  }
  if (au === 'pending'){
    set('dtsTitle', '待审核'); set('dtsDesc', sum ? '门店审核中，通过后即可到店使用' : o.mode === 'offline' ? '请到店付款，门店确认收款并审核通过后可用' : '门店审核中，首期到期后按期付款');
    if (k === 'service'){ set('useN', 0); set('useLast', '审核通过后即可预约第 1 次服务'); set('dtValid', serviceUntil(o)); set('dtNext', '审核通过后可约'); }
    else set('dtValid', act.valid?serviceUntil(o):ACTIVITY.end);
    return;
  }
  if (au === 'refunded'){
    set('dtsTitle', sum ? '已退款' : '已取消'); set('dtsDesc', sum ? `门店审核未通过，已付 ${money(sum)} 原路全额退款` : '门店审核未通过，订单已取消');
    if (k === 'service'){ set('useLast', '订单已关闭'); set('dtValid', '—'); set('dtNext', '—'); }
    return;
  }
  if (k === 'service'){
    set('dtsTitle', done ? '已用完 · 交易成功' : used.length ? `使用中 · ${used.length}/${act.times}` : act.tagPending);
    set('dtsDesc', done ? `${act.times} 次服务已全部完成` : `每次 ${act.minutes} 分钟，${serviceInterval(act)}`);
    set('useN', used.length);
    document.querySelectorAll('#useDots i').forEach((d, i) => d.classList.toggle('on', i < used.length));
    set('useLast', used.length ? `最近一次：${used[used.length - 1].time} · ${used[used.length - 1].staff}` : '还未使用，到店刷脸即可开始第 1 次服务');
    set('dtValid', serviceUntil(o));
    set('dtNext', done ? '—' : used.length ? addDaysStr(used[used.length - 1].time.slice(0, 10), act.interval) + ' 起' : '随时可约');
  } else {
    set('dtsTitle', done ? act.tagDone : act.tagPending);
    set('dtsDesc', done ? '项目服务已完成' : '请提前一天预约，到店刷脸核销');
    set('dtValid', act.valid?serviceUntil(o):ACTIVITY.end);
  }
  const b = $('btnVerify'), gPend = o.gifts.some(g => g.claimed && !g.done);
  b.textContent = gPend ? '模拟到店核销附赠' : done ? (k === 'service' ? '服务已全部完成' : '项目已完成') : (k === 'service' ? `模拟店员核销第 ${used.length + 1} 次` : '模拟店员核销');
  b.disabled = done && !gPend;
  if(inPresale()){
    set('dtsDesc','预售订单，'+ACTIVITY.start+' 起可到店服务');
    if(k==='service')set('dtNext',ACTIVITY.start+' 起');
    $('btnArrive').hidden=true;
    b.textContent='活动开始后可核销';
  }
}
/* ---------- 详细住址：默认取微信收货地址，没有就手动填写 ---------- */
const getAddrs = () => { if (!state.wxAddrs) state.wxAddrs = WX_SEED.map(a => Object.assign({}, a)); return state.wxAddrs; };
const findAddr = id => getAddrs().find(a => a.id === id) || null;
const addrFull = a => a.region + ' ' + a.detail;
function ensureDef(){ const l = getAddrs(); if (l.length && !l.some(a => a.def)) l[0].def = true; }
function renderAddr(){
  const tx = $('pfAddrTxt'); if (!tx) return;
  if (tx.value !== (state.address || '')) tx.value = state.address || '';
  if (getAddrs().length){ tx.setAttribute('readonly', ''); tx.placeholder = '点击选择微信收货地址'; }
  else { tx.removeAttribute('readonly'); tx.placeholder = '微信暂无地址，可直接填写详细住址'; }
}
let wxManageMode = false, wxEditId = null, wxFormDef = false, wxSeq = 0;
function renderWxAddr(){
  const l = getAddrs();
  $('wxAddrList').innerHTML = l.map(a => `<div class="wxa${addrFull(a) === state.address ? ' on' : ''}" role="button" tabindex="0" data-cl="wxPick" data-id="${a.id}"><span class="wxa-top"><b>${esc(a.name)}</b><span>${esc(a.tel)}</span>${a.def ? '<em class="wxa-def">默认</em>' : ''}</span><span class="wxa-txt">${esc(addrFull(a))}</span><button type="button" class="wxa-del" data-cl="wxDel" data-id="${a.id}">删除</button></div>`).join('');
  $('wxAddrEmpty').hidden = !!l.length;
  $('wxManageBtn').textContent = wxManageMode ? '完成' : '管理';
  $('wxAddrPage').className = 'wxp wx' + (wxManageMode ? ' manage' : '');
}
function openAddr(){ wxManageMode = false; renderWxAddr(); go(7); }
function wxPick(id){
  if (wxManageMode){ wxEditOpen(id); return; }
  const a = findAddr(id); if (!a) return;
  state.address = addrFull(a); state.addrName = a.name; state.addrTel = a.tel; save();
  go(6); toast('已选择收货地址');
}
function wxDel(id){
  const l = getAddrs(), i = l.findIndex(a => a.id === id);
  if (i >= 0){ if (state.address === addrFull(l[i])) state.address = ''; l.splice(i, 1); }
  ensureDef(); save(); renderWxAddr(); toast('已删除');
}
function wxSw(){ $('wxDefSw').setAttribute('aria-checked', wxFormDef); }
function wxAdd(){ wxEditId = null; wxFormDef = getAddrs().length === 0; $('wxEditTitle').textContent = '新增收货地址'; ['wxName','wxTel','wxRegion','wxDetail'].forEach(i => $(i).value = ''); wxSw(); go(8); }
function wxEditOpen(id){
  const a = findAddr(id); if (!a) return;
  wxEditId = id; wxFormDef = !!a.def; $('wxEditTitle').textContent = '编辑收货地址';
  $('wxName').value = a.name; $('wxTel').value = a.tel; $('wxRegion').value = a.region; $('wxDetail').value = a.detail; wxSw(); go(8);
}
function wxSave(){
  const nm = $('wxName').value.trim(), tl = $('wxTel').value.trim(), rg = $('wxRegion').value.trim(), dt = $('wxDetail').value.trim();
  if (!nm){ toast('请填写收货人'); return; }
  if (tl.length < 7){ toast('请填写手机号码'); return; }
  if (!rg){ toast('请填写所在地区'); return; }
  if (!dt){ toast('请填写详细地址'); return; }
  const l = getAddrs();
  if (wxFormDef) l.forEach(a => a.def = false);
  if (wxEditId){ const a = findAddr(wxEditId); if (a){ const was = addrFull(a); Object.assign(a, { name:nm, tel:tl, region:rg, detail:dt, def:wxFormDef }); if (state.address === was) state.address = addrFull(a); } }
  else { wxSeq++; l.push({ id:'n' + wxSeq + '_' + (Date.now() % 100000), name:nm, tel:tl, region:rg, detail:dt, def:wxFormDef }); }
  ensureDef(); save(); renderWxAddr(); go(7); toast('已保存');
}
/* 智能识别（手工输入） */
const PROV_LIST = '北京|上海|天津|重庆|河北|山西|辽宁|吉林|黑龙江|江苏|浙江|安徽|福建|江西|山东|河南|湖北|湖南|广东|海南|四川|贵州|云南|陕西|甘肃|青海|台湾|内蒙古|广西|西藏|宁夏|新疆|香港|澳门';
function parseAddrText(raw){
  const res = { name:'', tel:'', region:'', detail:'' };
  let t = String(raw || '').replace(/[\r\n\t]+/g, ' ').replace(/[，,、;；|]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t) return res;
  const tm = t.match(/1[3-9]\d{9}/); if (tm){ res.tel = tm[0]; t = t.replace(tm[0], ' '); }
  t = t.replace(/(收货人|收件人|联系人|姓名|收货地址|详细地址|地址|电话|手机号码|手机号|手机|联系方式|邮编|邮政编码)\s*[:：]?/g, ' ').replace(/\b\d{6}\b/g, ' ').replace(/\s+/g, ' ').trim();
  const pm = t.match(new RegExp('((?:' + PROV_LIST + ')(?:省|市|自治区|壮族自治区|回族自治区|维吾尔自治区|特别行政区)?)'));
  if (pm){
    let rest = t.slice(pm.index + pm[0].length);
    const city = rest.match(/^[一-龥]{2,10}?(?:市|自治州|地区|盟)/); if (city) rest = rest.slice(city[0].length);
    const dist = rest.match(/^[一-龥]{2,10}?(?:区|县|市|旗)/); if (dist) rest = rest.slice(dist[0].length);
    res.region = pm[0] + (city ? city[0] : '') + (dist ? dist[0] : '');
    t = (t.slice(0, pm.index) + ' ' + rest).replace(/\s+/g, ' ').trim();
  }
  const kw = /[路街道巷号栋楼座单元室区县镇乡村园苑广场大厦中心层期组队]/, parts = t.split(' ').filter(Boolean), addr = [];
  parts.forEach(p => { if (!res.name && /^[一-龥]{2,4}$/.test(p) && !kw.test(p)) res.name = p; else addr.push(p); });
  res.detail = addr.join('') || t;
  return res;
}
function doScan(){
  const r = parseAddrText($('scanInput').value);
  if (!r.detail || r.detail.length < 4){ $('scanErr').hidden = false; return; }
  $('scanErr').hidden = true;
  state.address = (r.region ? r.region + ' ' : '') + r.detail;
  if (r.name) state.addrName = r.name; if (r.tel) state.addrTel = r.tel;
  const filled = [];
  if (r.name && !$('pfName').value.trim()){ $('pfName').value = r.name; state.name = r.name; filled.push(r.name); }
  if (r.tel && !$('pfPhone').value.trim()){ $('pfPhone').value = r.tel; state.phone = r.tel; filled.push(r.tel); }
  save(); $('pfAddrTxt').value = state.address; close($('scanSheet'));
  toast(filled.length ? '已识别：' + filled.join(' ') : '地址已识别');
}

/* ================= 生日：苹果式滚轮（阳历 / 阴历，含闰月与大小月） ================= */
const IH = 44, WY = $('wY'), WM = $('wM'), WD = $('wD');
let cal = 'solar', sel = { y:1990, m:1, leap:false, d:1 };
const yearsList = () => { const cy = new Date().getFullYear(), a = []; for (let y = cy; y >= 1940; y--) a.push({ v:y, l: cal === 'lunar' ? y + ' ' + gz(y) : y + '年' }); return a.reverse(); };
function monthsList(){
  if (cal === 'solar') return Array.from({ length:12 }, (_, i) => ({ v:String(i + 1), l:(i + 1) + '月' }));
  const lm = leapMonth(sel.y), a = [];
  for (let m = 1; m <= 12; m++){ a.push({ v:String(m), l:LM[m - 1] + '月' }); if (m === lm) a.push({ v:'L' + m, l:'闰' + LM[m - 1] + '月' }); }
  return a;
}
const dayMax = () => cal === 'solar' ? new Date(sel.y, sel.m, 0).getDate() : (sel.leap ? leapDays(sel.y) : monthDays(sel.y, sel.m));
const daysList = () => Array.from({ length:dayMax() }, (_, i) => ({ v:i + 1, l: cal === 'solar' ? (i + 1) + '日' : LD(i + 1) }));
function paint(el){
  const st = el.scrollTop, kids = el.children;
  for (let i = 0; i < kids.length; i++){
    const d = (i * IH - st) / IH, ad = Math.abs(d);
    if (ad > 4){ kids[i].style.opacity = '0'; kids[i].classList.remove('sel'); continue; }
    kids[i].style.transform = `rotateX(${(-d * 21).toFixed(1)}deg)`;
    kids[i].style.opacity = Math.max(.12, 1 - ad * .27).toFixed(2);
    kids[i].classList.toggle('sel', ad < .5);
  }
}
function setItems(el, items, v){
  el._items = items; el._lock = true; clearTimeout(el._lt);
  el.innerHTML = items.map((it, i) => `<div class="wi" data-i="${i}">${it.l}</div>`).join('');
  let idx = items.findIndex(it => String(it.v) === String(v)); if (idx < 0) idx = 0;
  el._idx = idx; el.scrollTop = idx * IH; paint(el);
  el._lt = setTimeout(() => { if (Math.abs(el.scrollTop - idx * IH) > 1) el.scrollTop = idx * IH; paint(el); el._lock = false; }, 180);
  return items[idx].v;
}
function bindWheel(el, onPick){
  let t = 0, raf = 0, drag = null;
  el.addEventListener('scroll', () => {
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; paint(el); });
    clearTimeout(t);
    t = setTimeout(() => {
      paint(el);
      if (el._lock || !el._items) return;
      const idx = Math.max(0, Math.min(el._items.length - 1, Math.round(el.scrollTop / IH)));
      if (idx !== el._idx){ el._idx = idx; onPick(el._items[idx].v); }
    }, 110);
  }, { passive:true });
  el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; drag = { y:e.clientY, top:el.scrollTop, moved:false }; el.classList.add('drag'); try { el.setPointerCapture(e.pointerId); } catch (_) {} });
  el.addEventListener('pointermove', e => { if (!drag) return; const dy = e.clientY - drag.y; if (Math.abs(dy) > 3) drag.moved = true; el.scrollTop = drag.top - dy; });
  const end = () => { if (!drag) return; el._moved = drag.moved; drag = null; el.classList.remove('drag'); el.scrollTo({ top:Math.round(el.scrollTop / IH) * IH, behavior:'smooth' }); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('click', e => { if (el._moved){ el._moved = false; return; } const it = e.target.closest('.wi'); if (it) el.scrollTo({ top:+it.dataset.i * IH, behavior: RM ? 'auto' : 'smooth' }); });
  el.addEventListener('keydown', e => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const idx = Math.max(0, Math.min(el._items.length - 1, el._idx + (e.key === 'ArrowDown' ? 1 : -1)));
    el.scrollTo({ top:idx * IH, behavior: RM ? 'auto' : 'smooth' });
  });
}
function buildMonths(){ if (cal === 'lunar' && sel.leap && leapMonth(sel.y) !== sel.m) sel.leap = false; const v = setItems(WM, monthsList(), (sel.leap ? 'L' : '') + sel.m); sel.leap = String(v).startsWith('L'); sel.m = +String(v).replace('L', ''); }
function buildDays(){ const mx = dayMax(); if (sel.d > mx) sel.d = mx; sel.d = setItems(WD, daysList(), sel.d); }
function buildAll(){ sel.y = setItems(WY, yearsList(), sel.y); buildMonths(); buildDays(); birthHint(); }
function birthHint(){
  let s;
  if (cal === 'solar'){ const r = solarToLunar(sel.y, sel.m, sel.d); s = `对应农历 ${gz(r[0])}年 ${r[3] ? '闰' : ''}${LM[r[1] - 1]}月${LD(r[2])} · 属${zod(r[0])}`; }
  else { const r = lunarToSolar(sel.y, sel.m, sel.d, sel.leap); s = `对应阳历 ${r[0]}年${r[1]}月${r[2]}日 · 星期${WEEK[new Date(r[0], r[1] - 1, r[2]).getDay()]}`; }
  $('whHint').textContent = s;
}
bindWheel(WY, v => { sel.y = +v; buildMonths(); buildDays(); birthHint(); });
bindWheel(WM, v => { sel.leap = String(v).startsWith('L'); sel.m = +String(v).replace('L', ''); buildDays(); birthHint(); });
bindWheel(WD, v => { sel.d = +v; birthHint(); });
function syncCal(){ document.querySelectorAll('.cal [role="radio"]').forEach(b => b.setAttribute('aria-checked', (b.dataset.cl === 'calLunar') === (cal === 'lunar'))); }
function setCal(mode){
  if (cal === mode) return;
  if (mode === 'lunar'){ const r = solarToLunar(sel.y, sel.m, sel.d); sel = { y:r[0], m:r[1], d:r[2], leap:r[3] }; }
  else { const r = lunarToSolar(sel.y, sel.m, sel.d, sel.leap); sel = { y:r[0], m:r[1], d:r[2], leap:false }; }
  cal = mode; syncCal(); buildAll();
}
function fmtBirth(){
  if (!state.birth) return '';
  const q = state.birth.split('-').map(Number);
  return state.birthCal === 'lunar' ? `农历 ${q[0]}年${state.birthLeap ? '闰' : ''}${LM[q[1] - 1]}月${LD(q[2])}` : `${q[0]}年${q[1]}月${q[2]}日`;
}
function renderBirth(){ const b = $('clBirthVal'); if (!b) return; b.className = 'pick' + (state.birth ? ' has' : ''); b.firstElementChild.textContent = state.birth ? fmtBirth() : '请选择生日'; }
function openBirth(){
  cal = state.birthCal === 'lunar' ? 'lunar' : 'solar';
  if (state.birth){ const q = state.birth.split('-').map(Number); sel = { y:q[0], m:q[1], d:q[2], leap: cal === 'lunar' && !!state.birthLeap }; }
  else sel = { y:1990, m:1, d:1, leap:false };
  syncCal(); open($('birthSheet')); buildAll();
}
function okBirth(){
  state.birth = sel.y + '-' + pad(sel.m) + '-' + pad(sel.d); state.birthCal = cal; state.birthLeap = cal === 'lunar' && sel.leap;
  save(); renderBirth(); close($('birthSheet'));
}

/* ---------- 商品与项目大图（仿微信看图）：点一下进入、再点一下退出；双击平滑放大 / 还原，放大后可拖动；左右滑动切换 ---------- */
const galleryViewer = $('galleryViewer'), galleryTrack = $('galleryTrack');
const IV_ZOOM = 2.4, IV_TAP = 280;
let ivFrames = [], ivIndex = 0, ivTrigger = null, ivPtr = null, ivLastTap = null, ivTapTimer = 0, ivClosing = false, ivCloseTimer = 0;
let ivZ = { s:1, x:0, y:0 };

function ivFrame(i){ const s = galleryTrack.children[i == null ? ivIndex : i]; return s ? s.firstElementChild : null; }
function ivApply(f, anim){
  if (!f) return;
  f.classList.toggle('anim', !!anim);
  f.style.transform = ivZ.s === 1 && !ivZ.x && !ivZ.y ? '' : `translate(${ivZ.x}px,${ivZ.y}px) scale(${ivZ.s})`;
}
function ivClamp(f){
  const mx = Math.max(0, (f.offsetWidth * ivZ.s - galleryTrack.clientWidth) / 2);
  const my = Math.max(0, (f.offsetHeight * ivZ.s - galleryTrack.clientHeight) / 2);
  ivZ.x = Math.min(mx, Math.max(-mx, ivZ.x)); ivZ.y = Math.min(my, Math.max(-my, ivZ.y));
}
function ivReset(anim){ const f = ivFrame(); ivZ = { s:1, x:0, y:0 }; ivApply(f, anim); galleryViewer.classList.remove('zoomed'); }
function ivZoomAt(px, py){
  const f = ivFrame(); if (!f) return;
  if (ivZ.s > 1){ ivReset(true); return; }
  const r = f.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  ivZ = { s:IV_ZOOM, x:(1 - IV_ZOOM) * (px - cx), y:(1 - IV_ZOOM) * (py - cy) };
  ivClamp(f); ivApply(f, true); galleryViewer.classList.add('zoomed');
}
/* 从缩略图位置「飞」到大图（FLIP），关闭时飞回去 */
function ivFly(f, rect, toRect){
  const cur = f.style.transform;
  f.classList.remove('anim'); f.style.transform = '';
  const r = f.getBoundingClientRect();
  const k = rect.width / r.width, dx = rect.left + rect.width / 2 - (r.left + r.width / 2), dy = rect.top + rect.height / 2 - (r.top + r.height / 2);
  const there = `translate(${dx}px,${dy}px) scale(${k})`;
  f.style.transform = toRect ? cur : there;
  void f.offsetWidth;
  f.classList.add('anim');
  f.style.transform = toRect ? there : '';
}
function ivSync(){
  $('galleryCount').textContent = (ivIndex + 1) + ' / ' + ivFrames.length;
  document.querySelectorAll('#galleryThumbs .iv-th').forEach((b, k) => b.setAttribute('aria-selected', String(k === ivIndex)));
}
function openGallery(trigger){
  clearTimeout(ivCloseTimer); clearTimeout(ivTapTimer);
  const gift=act?.gifts?.[trigger.dataset.giftImage];
  const src = gift?.details?.length?{frames:gift.details.map(detailArt),title:gift.name,sub:giftKind(gift)}:(typeof gallerySource === 'function' && gallerySource(trigger)) || { frames:act.gallery(act), title:act.item, sub:act.kind === 'goods' ? (act.spec || '') : (act.kindLabel || '') };
  ivFrames = src.frames; ivTrigger = trigger; ivClosing = false; ivLastTap = null; ivPtr = null;
  ivIndex = Number(trigger.dataset.image) || 0; ivZ = { s:1, x:0, y:0 };
  $('galleryTitle').textContent = src.title;
  $('gallerySub').textContent = src.sub;
  galleryTrack.innerHTML = ivFrames.map((svg, i) => `<div class="iv-slide"><div class="iv-frame"><div class="iv-art" role="img" aria-label="${esc(src.title)}，第 ${i + 1} 张">${svg}</div></div></div>`).join('');
  $('galleryThumbs').innerHTML = ivFrames.map((svg, i) => `<button type="button" class="iv-th" role="tab" data-cl="galleryGo" data-i="${i}" aria-label="第 ${i + 1} 张">${svg}</button>`).join('');
  galleryViewer.classList.remove('show', 'zoomed');
  galleryViewer.showModal();
  galleryTrack.scrollLeft = ivIndex * galleryTrack.clientWidth;
  ivSync();
  const f = ivFrame();
  if (f) ivFly(f, trigger.getBoundingClientRect(), false);
  galleryViewer.classList.add('show');
}
function closeGallery(){
  if (!galleryViewer.open || ivClosing) return;
  ivClosing = true; clearTimeout(ivTapTimer); ivLastTap = null;
  const f = ivFrame(), thumb = document.querySelector(`.scr.on .gallery-thumb[data-image="${ivIndex}"]`);
  galleryViewer.classList.remove('show', 'zoomed');
  if (f){
    const tr = thumb && thumb.getBoundingClientRect();
    if (tr && tr.bottom > 0 && tr.top < innerHeight) ivFly(f, tr, true);
    else { f.classList.add('anim'); f.style.transform = 'scale(.92)'; }
  }
  ivCloseTimer = setTimeout(() => galleryViewer.close(), 300);
}
function galleryGo(i){
  if (i === ivIndex) return;
  ivReset(false);
  ivIndex = (i + ivFrames.length) % ivFrames.length;
  galleryTrack.scrollTo({ left:ivIndex * galleryTrack.clientWidth, behavior:'smooth' });
  ivSync();
}
galleryTrack.addEventListener('scroll', () => {
  if (ivZ.s > 1 || ivClosing || !galleryTrack.clientWidth) return;
  const i = Math.round(galleryTrack.scrollLeft / galleryTrack.clientWidth);
  if (i !== ivIndex && i >= 0 && i < ivFrames.length){ ivIndex = i; ivSync(); }
}, { passive:true });

/* 轻点 = 退出（等 280ms 确认不是双击）；双击 = 放大 / 还原；放大后拖动看细节 */
galleryViewer.addEventListener('pointerdown', e => {
  if (ivClosing || e.target.closest('button')) return;
  ivPtr = { id:e.pointerId, x:e.clientX, y:e.clientY, bx:ivZ.x, by:ivZ.y, moved:false };
  if (ivZ.s > 1){ const f = ivFrame(); if (f) f.classList.remove('anim'); try { galleryViewer.setPointerCapture(e.pointerId); } catch (_) {} }
});
galleryViewer.addEventListener('pointermove', e => {
  const p = ivPtr; if (!p || p.id !== e.pointerId) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  if (!p.moved && Math.hypot(dx, dy) > 8) p.moved = true;
  if (p.moved && ivZ.s > 1){ const f = ivFrame(); ivZ.x = p.bx + dx; ivZ.y = p.by + dy; ivClamp(f); ivApply(f, false); }
});
galleryViewer.addEventListener('pointerup', e => {
  const p = ivPtr; ivPtr = null;
  if (!p || p.id !== e.pointerId || p.moved || ivClosing) return;
  const now = Date.now(), last = ivLastTap;
  if (last && now - last.t < IV_TAP + 40 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 36){
    clearTimeout(ivTapTimer); ivLastTap = null; ivZoomAt(e.clientX, e.clientY);
  } else {
    ivLastTap = { t:now, x:e.clientX, y:e.clientY };
    clearTimeout(ivTapTimer); ivTapTimer = setTimeout(() => { ivLastTap = null; closeGallery(); }, IV_TAP);
  }
});
galleryViewer.addEventListener('pointercancel', () => { ivPtr = null; });
galleryViewer.addEventListener('cancel', e => { e.preventDefault(); closeGallery(); });
galleryViewer.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight'){ e.preventDefault(); galleryGo(ivIndex + (e.key === 'ArrowLeft' ? -1 : 1)); }
});
galleryViewer.addEventListener('close', () => {
  clearTimeout(ivTapTimer); clearTimeout(ivCloseTimer);
  galleryViewer.classList.remove('show', 'zoomed');
  ivClosing = false; ivZ = { s:1, x:0, y:0 };
  if (ivTrigger && ivTrigger.isConnected) ivTrigger.focus({ preventScroll:true });
  ivTrigger = null;
});

document.addEventListener('click', e => {
  const t = e.target.closest('[data-cl]'); if (!t) return;
  const a = t.dataset.cl;
  if(inPresale()&&(['verify','confirmVisit'].includes(a)||a==='payNext'&&orderOf()&&(orderOf().mode==='offline'||nextDue(orderOf())?.kind==='balance'))){
    toast(ACTIVITY.start+' 起可到店办理');return;
  }
  if(['payNext','payDo','claimGift','auditPass','auditReject','confirmVisit','verify'].includes(a)&&reservationExpired(orderOf())){
    if(payTarget)closePay();
    renderDetail();toast(expiredStatus(orderOf()));return;
  }
  if(['planAccept','payStart','profDone','payDo'].includes(a) && rejectExpired())return;
  const canReview=(IS_EXP||!!demoProject) && unavailable()==='活动未开始' && (a==='start'||(a==='planAccept'&&needsDepositStep(choiceOf())));
  if(!canReview && ['start','planAccept','payStart','profDone','payDo'].includes(a) && !orderOf() && unavailable()){
    if(a==='payDo')payCancel();
    close($('planSheet'));tickCountdown();toast(unavailable());return;
  }
  if (/^go\d+$/.test(a)){ if (!t.disabled) go(+a.slice(2)); return; }
  if(act.offer && ['pickPlan','pickMode','pickDeposit'].includes(a)){
    if(orderOf()){go(5);return;}
    const c={...choiceOf()};
    if(a==='pickPlan' && c.plan!==t.dataset.v){c.plan=t.dataset.v;c.deposit=0;depositOpen=false;}
    if(a==='pickMode')c.mode=t.dataset.v;
    if(a==='pickDeposit')c.deposit=Number(t.dataset.v);
    const y=phone.scrollTop, wy=window.scrollY;
    state.choices[act.id]=c;
    useAct(act.id,1);save();
    screens.querySelectorAll('.scr.on .rise').forEach(el=>el.style.animation='none');
    phone.scrollTop=y;window.scrollTo(0,wy);
    return;
  }
  switch (a){
    case 'back':
      if(cur!==0)go(BACK[cur]??0);
      else if(!demoProject)location.href='index.html';
      else if(history.length>1)history.back();
      break;
    case 'catalog': switchKind(t.dataset.v); break;
    case 'relatedProject': BeautyStore.openHomeProject(relatedProjects[t.dataset.index],true); break;
    case 'openItem': {
      const choose=t.classList.contains('pick-offer');
      if(choose && t.querySelector('[data-clock="已超时"]') && canRush()){
        round.until=performance.now()+round.ms;
        renderRound();toast('新一轮已开始，请点击抢单');break;
      }
      state.planId=t.dataset.plan; save(); useAct(state.planId,1);
      if(choose) $('mainBtn').click();
      break;
    }
    case 'shareItem': if(previewBlock()){toast(previewBlock());break;} if(demoProject){toast('仅供本机预览');break;} renderShare(quotedProject(planById(t.dataset.plan))); open($('shareSheet')); break;
    case 'pickPlan': state.choices[act.planId] = Object.assign({}, choiceOf(), { plan:t.dataset.v }); save(); renderEntry(); break;
    case 'pickMode': state.choices[act.planId] = Object.assign({}, choiceOf(), { mode:t.dataset.v }); save(); renderEntry(); break;
    case 'payNext': payNext(); break;
    case 'claimGift': claimGift(+t.dataset.i); break;
    case 'giftOpen': openGift(t.dataset.plan===act.id ? act : planById(t.dataset.plan), +t.dataset.i || 0); break;
    case 'giftClose': close($('giftSheet')); break;
    case 'giftGo': close($('giftSheet')); state.planId = t.dataset.plan; save(); useAct(state.planId, 1); break;
    case 'actTab': {
      const tab = t.dataset.tab;
      t.parentNode.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b === t));
      screens.querySelectorAll('.sx-item').forEach(c => { c.hidden = tab !== 'all' && c.dataset.group !== tab; });
      break; }
    case 'auditPass': auditPass(); break;
    case 'auditReject': auditReject(); break;
    case 'start': if(orderOf())go(5);else {
      if(!tryRound())break;
      const project=act.id;
      const checkout=()=>{
        if(cur!==1 || act.id!==project || orderOf())return;
        if(rejectExpired())return;
        if(previewBlock()){tickCountdown();return;}
        depositOpen=false;renderEntry();$('planReview').scrollTop=0;open($('planSheet'));
      };
      if(grabResults.has(project)||holdFor(project)?.until>Date.now()){checkout();break;}
      const preview=beforeSale();
      const label=preview?'查看付款方式':billOf(act,choiceOf()).today?'去付款':'确认订单';
      if(!preview){
        state.holds[project]={label,until:Date.now()+Math.min(holdDuration,remaining())};
        save();
      }else grabResults.set(project,label);
      $('mainBtn').textContent=label;
      renderRound();
      BeautyIntro.grab(act.item,checkout,RM,label,preview);
      updateHold();
    } break;
    case 'planCancel': close($('planSheet'));$('planBreakdown').open=false;break;
    case 'planAccept': {
      if($('planSheet').hidden)return;
      if(needsDepositStep(choiceOf())){
        depositOpen=true;
        $('planBreakdown').open=false;
        renderEntry();
        const options=$('planReview').querySelector('.deposit-options');
        options.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
        options.scrollIntoView({block:'nearest'});
        if(!RM && options.animate)options.animate([{opacity:0,transform:'translateY(15px)'},{opacity:1,transform:'none'}],{duration:240,easing:'ease-out'});
        return;
      }
      close($('planSheet'));state.loc=false;startFlow();break;
    }
    case 'openGallery': openGallery(t); break;
    case 'galleryClose': closeGallery(); break;
    case 'galleryGo': galleryGo(Number(t.dataset.i)); break;
    case 'locDeny': close($('locSheet')); toast('需授权位置才能匹配领取门店'); break;
    case 'locAllow': state.loc = true; save(); close($('locSheet')); setTimeout(startFlow, 240); break;
    case 'loginClose': close($('loginSheet')); break;
    case 'profClose': close($('profileSheet')); break;
    case 'getPhone': open($('wxAuth')); break;
    case 'authAllow': doAuthAllow(); break;
    case 'authDeny': close($('wxAuth')); setTimeout(() => toast('需授权手机号才能购买'), 160); break;
    case 'chooseAvatar': open($('avSheet')); break;
    case 'avClose': close($('avSheet')); break;
    case 'avWx': state.avatar = 'wx'; save(); renderAv(); close($('avSheet')); break;
    case 'avAlbum': case 'avCamera': close($('avSheet')); toast('演示环境请使用微信头像'); break;
    case 'loginNext': if (!t.disabled) doLoginNext(); break;
    case 'profileDone': doProfileNext(); break;
    case 'tipClose': close($('tipSheet')); break;
    case 'tipDetail': close($('tipSheet')); go(5); break;
    case 'askSkip': askNext(); break;
    case 'askEdit': askEditMode(); break;
    case 'askCancel': askCancelEdit(); break;
    case 'askSave': askSaveVal(); break;
    case 'callShop': toast('正在拨打 ' + SHOP.phoneShow); break;
    case 'openStaff': renderStaff(); open($('staffSheet')); break;
    case 'staffClose': close($('staffSheet')); break;
    case 'staffDone': if (!state.staff){ toast('请先选择为你服务的店员'); break; } save(); close($('staffSheet')); renderCode(); setTimeout(afterStaff, 200); break;
    case 'gender': state.gender = t.dataset.g; save(); renderGender(); updateLoginBtn(); break;
    case 'home': document.querySelectorAll('.ovl:not([hidden])').forEach(o => { o.hidden = true; }); go(0); break;
    case 'profDone': doProf(); break;
    case 'payStart': payStart(); break;
    case 'payDo': payDo(); break;
    case 'payCancel': payCancel(); break;
    case 'calSolar': setCal('solar'); break;
    case 'calLunar': setCal('lunar'); break;
    case 'openBirth': openBirth(); break;
    case 'closeBirth': close($('birthSheet')); break;
    case 'okBirth': okBirth(); break;
    case 'openScan': $('scanInput').value = ''; $('scanErr').hidden = true; open($('scanSheet')); break;
    case 'closeScan': close($('scanSheet')); break;
    case 'doScan': doScan(); break;
    case 'wxClose': wxManageMode = false; go(6); break;
    case 'wxManage': wxManageMode = !wxManageMode; renderWxAddr(); break;
    case 'wxPick': if (!e.target.closest('.wxa-del')) wxPick(t.dataset.id); break;
    case 'wxDel': e.stopPropagation(); wxDel(t.dataset.id); break;
    case 'wxAdd': wxAdd(); break;
    case 'wxEditBack': go(7); break;
    case 'wxDefToggle': wxFormDef = !wxFormDef; wxSw(); break;
    case 'wxSave': wxSave(); break;
    case 'confirmVisit':
      confirmFirstVisit(orderOf());save();renderDetail();toast('已确认首次到店，服务周期已开始');break;
    case 'verify': doVerify(); break;
    case 'navShop': open($('storeSheet')); break;
    case 'storeClose': close($('storeSheet')); break;
    case 'openMap': close($('storeSheet')); setTimeout(() => toast('已打开地图导航'), 200); break;
    case 'openRules': open($('rulesSheet')); break;
    case 'rulesClose': close($('rulesSheet')); break;
    case 'openShare': if(previewBlock()){toast(previewBlock());break;} if(demoProject){toast('仅供本机预览');break;} renderShare(act); open($('shareSheet')); break;
    case 'shareClose': close($('shareSheet')); break;
    case 'shareWx':
    case 'shareMoments': {
      const moments=t.dataset.cl==='shareMoments';
      close($('shareSheet'));setTimeout(()=>shareSent(moments),220);break;
    }
    case 'sentClose': close($('sentSheet')); break;
    case 'sentOpen': close($('sentSheet')); location.assign(shareLink(shareIt || act)); break;
    case 'shareCopy': MemberCard.copy($('shareSheet'));break;
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches && e.target.matches('.wxa')) { e.target.click(); return; }
  if (e.key !== 'Escape') return;
  const top = [...document.querySelectorAll('.ovl:not([hidden])')].pop();
  if (top){ const m = top.querySelector('.mask[data-cl]'); if (m) m.click(); }
});
$('staffList').addEventListener('click', e => { const it = e.target.closest('.st-it'); if (!it) return; state.staff = it.dataset.staff; save(); renderCode(); });
$('lgName').addEventListener('input', function(){ state.name = this.value.trim(); updateLoginBtn(); });
$('lgReal').addEventListener('input', function(){ state.realName = this.value.trim(); updateLoginBtn(); });
screens.addEventListener('input', e => {
  if (e.target.id === 'pfCompany') setChk('pfChkCompany', e.target.value.trim() === profOrig.company);
  if (e.target.id === 'pfAddrTxt'){ state.address = e.target.value.trim(); setChk('pfChkAddr', state.address === profOrig.address); }
});
screens.addEventListener('click', e => { const tx = e.target.closest('#pfAddrTxt'); if (tx && tx.hasAttribute('readonly')) openAddr(); });

/* ================= 演示面板：体验流程 + 切换项目 ================= */
const OLD = { loc:false, login:true, phone:'138****6620', name:'啦啦啦', realName:'林小满', gender:'女', avatar:'wx', profile:true, memberYears:3, company:'妮采会员中心',
  address:'广东省广州市白云区谢家庄和邱七巷 12 号', birth:'1992-05-20', birthCal:'solar' };
const FLOWS = [
  ['new','新客','体验首次登录、选择店员和填写资料。',{}],
  ['senior','老客','资料已齐，选好店员即可下单。',OLD],
  ['zombie','长期未到店','模拟 3 年未到店，逐项核对个人资料。',Object.assign({},OLD,{zombie:true,phone:'139****2048',company:'白云区第三小学',address:'广东省广州市白云区 机场路 1288 号 3 栋 602'})]
];
const closeOverlays = () => document.querySelectorAll('.ovl:not([hidden])').forEach(o => {o.hidden=true});
function experienceState(){
  const cfg=state.setup||defaults(state.scene);
  const period=ACTIVITY.end==='长期有效'?'long':'limited';
  return {plan:state.planId,flow:state.flow,period,name:act.item,method:cfg.plans[0],
    deposit:cfg.plans[0]!=='once'?cfg.deposit:'none',refund:cfg.refund,
    days:cfg.days||90,gift:cfg.gift,
    commission:state.commission,allowCommission};
}
function setupFor(d){
  return {plans:[d.method],deposit:d.deposit,refund:d.refund,limit:d.refund,gift:d.gift,
    days:d.method==='zero'||d.deposit!=='none'||d.period==='long'?d.days:90};
}
// 草稿和付款弹窗走同一套项目报价与账单计算，不覆盖正在查看的项目。
function modeSummary(d){
  const project=projectFor(PLAN_BASE.findIndex(p=>p.id===d.plan),setupFor(d));
  const it=withPlan(STYLES.mist,project);
  configureOffer(it,null,false);
  const bill=billOf(it,it.selection);
  const cash=amount=>Number(amount.toFixed(2))+'元';
  if(it.offer.tiers.length>1){
    const sums=it.offer.tiers.map(t=>t.total);
    if(!bill.zeroDown)return '首期 '+cash(bill.today)+' · 定金选一档，已含在首期内';
    return '总价 '+Math.min(...sums)+'–'+cash(Math.max(...sums))+' · 定金选一档';
  }
  if(bill.plan==='once')return '全额付款 '+cash(bill.today)+' · 比活动价再省 '+cash(project.salePrice-bill.sale);
  return '总价 '+cash(bill.sale)+' · '+(bill.zeroDown&&bill.deposit?'今日定金 ':bill.zeroDown?'今日应付 ':'首期 ')+cash(bill.today);
}
function modeLink(d,play=true){
  const url=new URL(location.href);
  const q=url.searchParams;
  url.hash='';
  for(const key of [...q.keys()])if(!['v','pace'].includes(key))q.delete(key);
  q.set('exp',EXP||'beauty');
  syncSetupUrl(url,setupFor(d));
  q.set('featured',d.plan);
  q.set('flow',d.flow);
  q.set('intro',play?'1':'0');
  if(!play)q.set('plan',d.plan);
  if(d.period==='long')q.set('period','long');
  if(configuredLaunch && (d.period==='long'||storeDay(configuredLaunch)<=storeDay(limitedEnd)))q.set('launch',configuredLaunch);
  return url;
}
function profile(id){
  const flow=FLOWS.find(f=>f[0]===id)||FLOWS[0];
  return {...DEFAULT,...flow[3],flow:flow[0],orders:{},choices:{},holds:{}};
}
function applyMode(d,play){
  round.until=0;
  grabResults.clear();
  closeOverlays();
  filterKind='all';
  if(demoProject){
    state=profile(d.flow);
  }else{
    const url=modeLink(d,play);
    EXP=url.searchParams.get('exp');IS_EXP=true;
    launchDate=url.searchParams.get('launch')||'';
    ACTIVITY.start=launchDate||(d.period==='long'?'':normalStart);
    ACTIVITY.end=d.period==='long'?'长期有效':limitedEnd;
    KEY=storageKey(); STORE=storage();
    state={...profile(d.flow),scene:'tier',setup:setupFor(d),planId:d.plan,commission:d.commission};
    // 用当前体验替换历史记录，不让逐次切换占满微信返回栈。
    for(const k of [...qs.keys()])qs.delete(k);
    url.searchParams.forEach((v,k)=>qs.set(k,v));
    if(window.frameElement?.id==='mfFrame'||new URL(location.href).searchParams.get('frame')==='0')url.searchParams.set('frame','0');
    history.replaceState(null,'',url);
    document.body.classList.add('is-exp');
  }
  applyCases(state.scene);
  useAct(state.planId,1);
  save();
  if(play)presentOffer(act);
}
const modes=BeautyModes.create({projects:PLANS,flows:FLOWS,read:experienceState,
  apply:applyMode,buildLink:modeLink,locked:!!demoProject,limitedDays,summary:modeSummary});
window.beautyExperience=modes;
if(mapStep||(demoProject&&qs.get('templatePreview')==='1'))$('dmFab').hidden=true;
/* 付款状态：「已付款 · 生效」= 模拟门店返回生效状态（定金 / 首期 / 全款 / 下一期已收到），附赠随之解锁；「未付款」清掉当前项目的演示订单 */
function setPaid(v, quiet){
  closeOverlays();
  if (['paid','first','all'].includes(v)){
    let o = orderOf();
    if (!o) o = newOrder();
    const target=v==='all'?o.lines.length:v==='first'?o.lines.findIndex(x=>x.kind!=='deposit')+1:1;
    if(reservationExpired(o)||o.audit==='refunded'||o.gifts.some(g=>g.claimed)||firstVisit(o)||o.verify==='done'){toast('请先恢复未付款再模拟');return;}
    o.lines.forEach((line,i)=>{line.paid=i<target;line.paidAt=line.paid?nowStr():'';line.via=line.paid?modeLabel(o.mode):'';});
    save(); go(5);
    if(!quiet)toast('已更新模拟收款状态');
  } else {
    delete state.orders[act.planId]; save(); useAct(act.planId, 1);
    if (!quiet) toast('已恢复为未付款（当前项目的演示订单已清空）');
  }
}
/* ================= 门店弹窗内容 ================= */
$('sdName').textContent = SHOP.name + ' · ' + SHOP.branch;
$('sdRows').innerHTML = [['地址', SHOP.full], ['联系人', SHOP.contact + ' · 店长'], ['营业时间', SHOP.hours], ['电话', SHOP.phoneShow], ['交通', SHOP.traffic]].map(r => '<p><span>' + r[0] + '</span><b>' + r[1] + '</b></p>').join('');

/* ================= 当前项目（?plan=hydra 可直接打开某个项目详情） ================= */
function useAct(id, step){
  act = withPlan(STYLES.mist, planById(id));
  state.planId = act.planId;
  configureOffer(act,state.choices[act.planId]);
  device.className = 'sk-mist';
  document.body.style.setProperty('--skin-bg', act.top);
  document.body.style.setProperty('--skin-top', act.top);
  screens.innerHTML = screensHTML(act);
  tickCountdown();
  $('ruList').innerHTML = notesOf(act).map(n => '<li>' + n + '</li>').join('');
  go(step || 0);
}
/* 链接参数：?scene=0～7（或场景名）&paid=1&plan=项目；推广体验再加 ?exp=公开体验标识 */
if(IS_EXP && !demoProject && qs.has('flow') && qs.get('flow')!==state.flow){
  state=profile(qs.get('flow'));
}
const qScene=!demoProject && sceneOf(qs.get('scene'));
if(qScene){
  const cfg=qScene.id==='tier'?readSetup(qs.get('setup')):null;
  if(qScene.id!==state.scene||JSON.stringify(cfg)!==JSON.stringify(state.setup)){
    state.orders={};state.choices={};state.holds={};
  }
  state.setup=cfg;state.scene=qScene.id;
}
applyCases(state.scene);
if(IS_EXP)document.body.classList.add('is-exp');
function presentOffer(it,startAtGrab=false,startShot){
  if(!it||state.orders[it.id]||!Number.isFinite(+it.special))return;
  if(previewBlock())return;
  const item=it.gifts[0], id=it.id;
  const offerFor=project=>{
    const open=()=>{useAct(project.id,1);save();};
    return {name:project.item,photo:prodOf(project),sale:+project.special,slots:slotText(project,true),
      open,buy(){open();$('mainBtn').click();}};
  };
  const primary=offerFor(it);
  const browse=()=>{if(cur!==0&&!demoProject)go(0);else renderRound();};
  BeautyIntro.show({
    modes,round,startAtGrab,slots:primary.slots,name:primary.name,intro:it.desc,photo:primary.photo,original:+it.origin,sale:primary.sale,
    remaining,daysToStart:openingDays,review:qs.get('pace')==='review',
    format:yuan,sound:window.BeautyImpact,reduced:RM,
    introCopy:mapCopy?{version:2,...mapCopy}:it.payment?.introCopy,startShot,
    activityPrice:it.displayPrice||planById(id).salePrice,extra:it.displayPrice?0:onlineSaving(id,it.selection,it.special),
    freeStart:it.pay.zeroDown&&!it.pay.deposit,
    gift:item?item.name+(it.gifts.length>1?'等'+it.gifts.length+'件':''):'',
    artwork:item?giftArt(item,it):'',giftHint:giftRule(it),
    giftValue:it.gifts.reduce((sum,g)=>sum+g.price*g.qty,0),
    onGift(){useAct(id,1);openGift(act,0);},
    onBrowse:browse,
    // 仅展示当前活动的其他项目。单项目预览不能混入内置体验数据。
    offers:demoProject?[]:PLANS.filter(p=>p.id!==id).slice(0,3).map(p=>offerFor(quotedProject(p))),
    onDetail:primary.open,onBuy:primary.buy
  });
}
function replayOffer(id){
  const error=previewBlock();
  if(error){toast(error);return;}
  if(state.orders[id]){useAct(id,5);return;}
  presentOffer(quotedProject(planById(id)));
}
const linkedPlan=qs.get('plan');
const hasLinked=!demoProject && PLANS.some(p=>p.id===linkedPlan);
if(hasLinked && !state.orders[linkedPlan] && ['once','installment','zero'].includes(qs.get('method'))){
  state.choices[linkedPlan]={plan:qs.get('method'),mode:'online',deposit:Number(qs.get('deposit'))||0};
}
const sceneOpen=demoProject || !IS_EXP && qScene && qScene.id!=='base';
const startId=hasLinked?linkedPlan:demoProject?'hydra':featuredItem(PLANS).id;
const direct=hasLinked||sceneOpen;
useAct(startId,direct||mapStep?1:0);
if(mapStep){openMapStep(mapStep);return}
if(qs.get('paid')==='1')setPaid('paid',true);
// 带首图的门店预览与推广链接使用同一个开场，仍可指明 intro=0 直达详情。
if(qs.get('intro')!=='0' && (cur===0 || (cur===1 && (qs.get('intro')==='1'||demoProject?.cover)))){
  presentOffer(direct?act:featuredOffer,IS_EXP && !demoProject && qs.get('rush')==='1');
}

save();

// 各入口复用原页面和交互。跳过的上游操作只在预览中用示例数据补齐。
function openMapStep(step){
  state.wxAddrs=[
    {id:'sample1',name:'体验会员',tel:'138****6620',region:'示例城区',detail:'春日路 1 号体验店',def:true},
    {id:'sample2',name:'体验会员',tel:'138****6620',region:'示例新区',detail:'花园路 2 号体验中心'}
  ];
  if(state.profile)Object.assign(state,{name:'体验会员',realName:'林小满',company:'体验门店',address:'示例城区 春日路 1 号体验店'});
  if(['intro','price','gift','more','count','time','rush','timeout'].includes(step)){
    presentOffer(act,step==='rush'||step==='timeout',step);
    return;
  }
  if(step==='list'){go(0);return}
  if(step==='detail')return;
  if(step==='rules'){open($('rulesSheet'));return}
  if(step==='giftDetail'){if(act.gifts.length)openGift(act,0);return}
  if(step==='won'){$('mainBtn').click();return}
  if(unavailable())return;
  const bill=billOf(act,choiceOf());
  state.holds[act.id]={label:bill.today?'去付款':'确认订单',until:Date.now()+Math.min(holdDuration,remaining())};
  renderRound();
  if(step==='plan'||step==='deposit'){
    $('mainBtn').click();
    if(step==='deposit'&&needsDepositStep(choiceOf()))document.querySelector('[data-cl=planAccept]').click();
    return;
  }
  if(step==='location'){startFlow();return}
  state.loc=true;
  if(step==='login'){openLogin();return}
  if(step==='auth'){openLogin();open($('wxAuth'));return}
  state.login=true;state.phone='138****6620';
  if(step==='register'){openProfile();return}
  Object.assign(state,{name:'体验会员',realName:'林小满',avatar:'wx',gender:'女'});
  if(step==='staff'){go(2);renderStaff();open($('staffSheet'));return}
  state.staff=STAFF[0].name;
  if(step==='form'||step==='address'){
    openProf();
    if(step==='address')openAddr();
    return;
  }
  state.profile=true;
  if(step==='pay'&&bill.today){
    state.zombie=false;state.company='体验门店';openProf();payStart();return;
  }
  if(!['success','pay','order','approved','used','done','rejected'].includes(step))return;
  const order=newOrder();
  if(bill.today)markPaid(order,'线上微信');
  if(step==='success'||step==='pay'){go(4);return}
  if(step==='rejected'){order.audit='refunded';order.refundAt=nowStr()}
  if(['approved','used','done'].includes(step))order.audit='passed';
  if(step==='used'||step==='done'){
    confirmFirstVisit(order);
    const count=step==='done'?(act.times||1):1;
    order.used=Array.from({length:count},()=>({time:nowStr(),staff:state.staff}));
    if(step==='done'||act.kind==='tech')order.verify='done';
  }
  go(5);
}
})();
