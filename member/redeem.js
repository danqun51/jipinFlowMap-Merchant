/* 集逍会员 · 积分兑换：照「特价活动」（special.js）的流程派生，步骤一步不改 ——
   活动首页 → 礼品详情 → 选择店员 → 填写资料 → 确认兑换（扣积分；加价换购的再走微信支付）→ 兑换成功 → 兑换详情（到店刷脸核销，店员确认）
   少数商品是积分加价换购，开场推荐使用纯积分好礼。
   12-08 客户：按积分分档（300+ / 500+ / 800+ / 1000+），礼品一款一行；开场弹窗只讲积分、主推积分直接换的；
   礼品分「商品 / 项目」（同特价）：项目详情有「项目信息」卡（次数、时长、间隔、有效期、项目收费价格），服务项目按次核销；详情头图同特价项目一样矮
   一进页面先弹「开场惊喜」：礼盒摇一摇，点「拆」亮出本期最值的一款
   积分和兑换记录写进会员中心同一本账（member-points-data.js），会员中心「我的查询记录 › 积分兑换」里也能看到兑换记录；门店核销是刷脸，不用二维码 */
window.STYLE_ID="mist";;

(() => {
'use strict';
/* ================= 配置 ================= */
const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const STORE_KEY = 'nicai_redeem_flow_v1';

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
function nowStr(){ const d = new Date(); return d.getFullYear()+'.'+pad(d.getMonth()+1)+'.'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes()); }
let seed = 1; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;


/* ================= 门店 / 店员 ================= */
/* 导航到店上线：wx.openLocation({ latitude, longitude, name, address, scale:18 })，经纬度由门店资料下发 */
const SHOP = { name:'集逍美妆', branch:'白云旗舰店', contact:'陈宇', phone:'13900001002', phoneShow:'133 1040 2862',
  region:'广东省广州市白云区', street:'谢家庄和邱七巷', full:'广东省广州市白云区谢家庄和邱七巷 8 号', short:'白云区谢家庄和邱七巷 8 号', traffic:'地铁 3 号线同和站 B 口 步行 600m', hours:'每日 10:00 – 22:00' };
const STAFF = [ { name:'王莉 · 店长', no:'A1032' }, { name:'陈静 · 店长', no:'A1067' }, { name:'李娜 · 店员', no:'B2108' } ];
const notesOf = a => [`活动时间：${a.period}，礼品数量有限，兑完即止`, '项目类礼品兑换后请联系门店预约，服务项目按次核销，技术项目请提前一天预约', '如选了加购好礼，确认时支付加购金额。加购好礼到店刷脸单独核销',
  '兑换按页面标示扣除积分，标有必付金额的礼品需同时支付差价。每位会员的限兑份数以页面为准', '兑换成功后到店刷脸核销，无需出示二维码；进度在「兑换详情」里查看码，到店由接待店员核销领取',
  `请在 ${a.deadline} 前到店领取，礼品仅限门店自提`, '积分兑换的礼品不折现、不找零，同一手机号视为同一会员',
  '本活动不与门店其他优惠同享，最终解释权归妮采所有'];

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

/* ---------- 门店图标 / 成功勾 / 二维码 ---------- */
function shopIco(S){
  return `<svg viewBox="0 0 56 56" aria-hidden="true"><path d="M8 22h40v26H8z" fill="#fff" stroke="${S.solid}" stroke-width="1.6"/><path d="M7 11h42l4 11H3z" fill="${S.solid}"/><path d="M3 22a6.25 6 0 0 0 12.5 0a6.25 6 0 0 0 12.5 0a6.25 6 0 0 0 12.5 0a6.25 6 0 0 0 12.5 0z" fill="${S.soft}" stroke="${S.solid}" stroke-width="1.2"/><rect x="14" y="33" width="11" height="15" rx="2" fill="${S.soft}"/><rect x="30" y="32" width="13" height="10" rx="2" fill="${S.soft}" stroke="${S.solid}" stroke-width="1.2"/></svg>`;
}
function checkSvg(S){
  return `<svg viewBox="0 0 92 92" aria-hidden="true"><g class="ck-g"><circle cx="46" cy="46" r="44" fill="${S.soft}"/></g><circle class="ck-c" cx="46" cy="46" r="36" fill="none" stroke="${S.solid}" stroke-width="4" stroke-linecap="round" transform="rotate(-90 46 46)"/><path class="ck-p" d="M31 47l10 10 21-23" fill="none" stroke="${S.solid}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function qrSvg(){
  seed = 97; const N = 25; let r = '';
  const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){ const inF = (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9); if (!inF && rnd() > .52) r += `<rect x="${x}" y="${y}" width="1" height="1"/>`; }
  return `<svg viewBox="0 0 ${N} ${N}" shape-rendering="crispEdges" aria-hidden="true"><g fill="#111">${r}${finder(0, 0)}${finder(N - 7, 0)}${finder(0, N - 7)}</g></svg>`;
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
    hero: S => `<div class="hv mist"><div class="mist-line"></div><p class="mist-word" aria-hidden="true">${esc(S.word)}</p><div class="mist-disc"></div><div class="hv-prod"><div class="sway">${prodOf(S)}</div></div><div class="mist-meta"><span>${esc(S.metaL)}</span><span>${esc(S.metaR)}</span></div>${S.galleryCount ? `<span class="pg" style="bottom:36px">1 / ${S.galleryCount}</span>` : ''}</div>`,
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
/* 12-09 客户：特价 / 预售 / 积分兑换原来都是「雾白」，三个页面分不清 → 积分兑换换「青瓷」色调（activity-tones.css · body.tone-jade），版式不变；
   这里把「雾白」的插画配色（瓶子、礼盒、门店小图、成功勾）跟着换掉 */
Object.assign(STYLES.mist, { top:'#f1f5f2', solid:'#1f5c4d', soft:'#e2eee8' });
Object.assign(STYLES.mist.P, {a1:'#e8f3ed',a2:'#c8e1d4',a3:'#9cc6b3',glass:'#f3f8f5',r1:'#3d7a69',r2:'#1f5c4d',m1:'#f6efe1',m2:'#cfae76',m3:'#8f6c35',lab:'#ffffff',ink:'#1f5c4d',sh:'rgba(23,60,50,.18)',shade:'#bcd8ca',box:['#edf5f1','#d5e6dd','#f8fbf9']});
/* 积分礼品用实拍图（透明底），其余插画照旧 */
const photo = (id, cls) => `<img class="gimg${cls ? ' ' + cls : ''}" src="${String(id).startsWith('data:image/')?esc(id):'assets/draw/real/'+id+'.png'}" alt="" draggable="false">`;
const prodOf = S => S.img ? photo(S.img) : DRAW[S.draw](S.P);

/* 兑换成功：华丽风格撒彩纸，极简风格只做勾选动画 */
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

/* ================= 特价类型：产品特价 / 服务项目特价 / 技术项目特价（对齐商户端「特价管理」） ================= */
/* 商户端字段：商品 = 零售价、特价、库存；服务项目 = 服务次数、单次服务时长、服务间隔、服务有效时长；技术项目 = 操作时长 */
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
function polish(P){
  const id = nid('polish'), tint = '#b16d7b';
  return `<svg viewBox="0 0 120 200" aria-hidden="true"><defs>
    ${LG(id + 'glass', [[0, '#f7cdd5'], [.44, tint], [1, '#8e4c5e']])}
    ${LG(id + 'cap', [[0, '#dcd6cf'], [.4, '#fffdfa'], [1, '#8e8884']])}</defs>
    ${ground(P, 42)}
    <rect x="46" y="26" width="28" height="58" rx="6" fill="url(#${id}cap)"/>
    <rect x="25" y="76" width="70" height="105" rx="16" fill="url(#${id}glass)"/>
    <path d="M36 93v68" stroke="#fff" stroke-width="3" opacity=".55" stroke-linecap="round"/>
    <rect x="43" y="108" width="34" height="39" rx="3" fill="#fff9f6" opacity=".93"/>
    ${brand(60, 125, 6, '#51413c', .95)}<path d="M52 134h16" stroke="#bb7787" stroke-linecap="round"/>
  </svg>`;
}
DRAW.bowl = bowl; DRAW.device = beautyDevice; DRAW.towel = towel; DRAW.polish = polish;

/* ================= 积分礼品：名称、积分、库存、限兑都取自会员中心积分账本（member-points-data.js） ================= */
const D = window.MemberPointsData;
let demoMode = D.readDemoMode(localStorage);
let redemptionRules = D.demoRules(demoMode);
const bonusDemoRules = D.demoRules('bonus');
const STORE_NAME = SHOP.name + ' · ' + SHOP.branch;
/* 每款礼品：详情头图的英文大字和两侧小字、总份数（进度条）、质地色、包装盒字样；礼盒的图片换成盒里的单品 */
const GIFT_META = {
  mask:     { word:'MASK',    metaL:'2 SHEETS', metaR:'HYDRATING', total:30, shade:'#f2c4cf', line:'HYDRATING MASK' },
  cream:    { word:'CREAM',   metaL:'15 G',     metaR:'REPAIR',    total:10, shade:'#eadcc4', line:'REPAIR CREAM' },
  'travel-cream': { word:'CREAM', metaL:'5 G', metaR:'TRAVEL SIZE', total:12, shade:'#eadcc4', line:'REPAIR CREAM' },
  toner:    { word:'TONER',   metaL:'30 ML',    metaR:'ESSENCE',   total:20, shade:'#cfe2ea', line:'SOFT ESSENCE' },
  serum:    { word:'SERUM',   metaL:'30 ML',    metaR:'BRIGHTEN',  total:20, shade:'#ded2f0', line:'BRIGHT SERUM' },
  giftbox:  { word:'GIFT',    metaL:'3 PIECES', metaR:'GIFT SET',  total:10, shade:'#ecd3da', line:'CARE GIFT SET', set:['toner', 'cream'] },
  cleanser: { word:'CLEANSE', metaL:'30 G',     metaR:'GENTLE',    total:20, shade:'#ece6da', line:'GENTLE CLEANSER' },
  mask2:    { word:'MASK×2',  metaL:'2 BOXES',  metaR:'PLUS ONE',  total:20, shade:'#f2c4cf', line:'HYDRATING MASK', set:['mask'] },
  sunscreen:{ word:'SUN',     metaL:'30 ML',    metaR:'SPF50+',    total:20, shade:'#f3e4c6', line:'UV PROTECT' },
  neck:     { word:'RELAX',   metaL:'45 MIN',   metaR:'ONE SESSION' },
  facial:   { word:'FACIAL',  metaL:'3 TIMES',  metaR:'60 MIN' },
  lifting:  { word:'LIFTING', metaL:'90 MIN',   metaR:'ONE SESSION' }
};
const giftOf = id => D.GIFTS.find(g => g.id === id) || D.GIFTS[0];
function giftItem(id, addon = null){
  const base = STYLES[window.STYLE_ID] || STYLES.mist, g = giftOf(id), m = GIFT_META[g.id] || {}, K = g.kind || 'goods', proj = K !== 'goods';
  const rule = D.redemptionRule(g.id, redemptionRules);
  return Object.assign({}, base, {
    kind:K, kindLabel:proj ? KIND_TXT[K] + '兑换' : '商品兑换', gift:g.id, rule,
    img:g.image||(g.draw ? '' : g.img || g.id), draw:g.draw || base.draw, item:g.name, spec:proj ? g.spec : g.spec + ' · 门店自提',
    cost:g.cost, cash:D.redemptionCash(rule, addon), addon, worth:g.worth || 0, badge:g.badge || '', limit:g.limit, total:Math.max(m.total || 20, g.stock),
    times:g.times || 1, minutes:g.minutes || 0, interval:g.interval || 0, valid:g.valid || 0, origin:g.worth || 0,
    word:m.word || 'GIFT', metaL:m.metaL || '', metaR:m.metaR || '',
    description:g.description || '', galleryCount:m.set ? 1 + m.set.length : 3,
    chips:proj ? [] : g.spec.split(' · ').concat(['每人限兑 ' + g.limit + ' 份']),
    secPic:proj ? '项目图片' : '礼品图片', secStore:proj ? '服务门店' : '到店领取',
    tagPending:K === 'service' ? '待使用' : K === 'tech' ? '待服务' : '待核销', tagDone:K === 'service' ? '已用完' : K === 'tech' ? '已完成' : '已核销',
    period:ACTIVITY.period, deadline:ACTIVITY.end, campaign:ACTIVITY.name,
    gallery: S => g.image?[g.image,...(g.details||[])].map(i=>photo(i)):proj ? [DRAW[S.draw](S.P), towel(S.P), swatchSvg(S.P, S.P.a2 || S.P.shade)]
      : m.set ? [photo(S.img)].concat(m.set.map(x => photo(x))) : [photo(S.img), boxSvg(S.P, m.line || 'NICAI GIFT'), swatchSvg(S.P, m.shade)]
  });
}
function ledger(){ try { return D.read(localStorage); } catch (e) { return D.clone(D.INITIAL); } }
/* 演示「积分不足」流程：本页把可用积分按 120 算，不改账本 */
function book(){ const p = ledger(); if (state.short) p.balance = Math.min(p.balance, 120); return p; }
const campaign = window.MemberCampaigns;
const demoEnded = new URLSearchParams(location.search).get('demo') === 'ended';
function actReason(){
  const s = demoEnded ? 'ended' : campaign ? campaign.state('points') : 'live';
  return s === 'ended' ? '活动已结束' : s === 'upcoming' ? '活动未开始' : '';
}
function statusOf(id, p){ const st = D.giftStatus(p || book(), giftOf(id), true); return { stock:st.stock, reason:actReason() || st.reason }; }
const SHORT_LABEL = { '已兑完':'已兑完', '已达兑换上限':'已兑满', '积分不足':'积分不足', '活动已结束':'已结束', '活动未开始':'未开始' };
const btnLabel = r => SHORT_LABEL[r] || r;
const myRecords = () => ledger().redemptions;
const curRec = () => myRecords().find(r => r.no === state.orderNo) || null;
const ptsHTML = (n, cls) => `<b class="money pts${cls ? ' ' + cls : ''}">${n}<small>积分</small></b>`;
/* 要付钱的价格：积分后面跟中文「加 1 元」，数字比积分更大更醒目（12-08 客户：要和不用付钱的拉开差别、全部写中文） */
const jiaHTML = n => `加<b>${String(n).replace(/\.00$/, '')}</b>元`;
const plusHTML = n => n ? `<i class="money rd-cash">${jiaHTML(n)}</i>` : '';
/* 已选标签（12-08 客户第五版：方勾选框贴在大数字旁边不好看 → 改成带对勾的圆角标签）
   lock = 必付金额，一直是选中样式、不能取消；want = 加购好礼，点一下选中 / 取消，和列表卡片同一个状态 */
const CK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.4l2.7 2.7L12.2 5.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const lockBox = n => `<span class="rd-chip is-lock" role="note" aria-label="需另加 ${n} 元"><i class="rd-chip-ck">${CK}</i><span>${jiaHTML(n)}</span><em class="rd-chip-tag is-must">必选</em></span>`;
const wantBox = (id, text) => `<label class="rd-chip"><input type="checkbox" class="rd-chip-in" data-want="${id}"${(state.bonusOff || {})[id] ? '' : ' checked'}><i class="rd-chip-ck">${CK}</i><span>${text}</span><em class="rd-chip-tag">可选</em></label>`;
const priceHTML = S => ptsHTML(S.cost) + plusHTML(S.cash);
/* 商品 / 项目（同特价）：项目没有实拍图，用活动页的项目插画 */
const KIND_TXT = { goods:'商品', service:'服务项目', tech:'技术项目' };
const isProj = g => !!g && (g.kind === 'service' || g.kind === 'tech');
const giftPic = g => g.image?photo(g.image):g.draw ? DRAW[g.draw]((STYLES[window.STYLE_ID] || STYLES.mist).P) : photo(g.img || g.id);
const extraLink = (id, giftId) => 'redeem.html?extra=' + encodeURIComponent(id) +
  (giftId === D.addonOf(id)?.giftId ? '' : '&gift=' + encodeURIComponent(giftId));
const voucherLink = no => 'redeem.html?bonus=' + encodeURIComponent(no);
const projParams = g => g.kind === 'service' ? `${g.times} 次 · ${g.minutes} 分钟/次 · ${g.interval > 0 ? '至少间隔 ' + g.interval + ' 天' : '无需间隔'} · 有效 ${g.valid} 天`
  : `单次操作 ${g.minutes} 分钟 · 需提前预约`;
/* 每款按所需积分归到最高可达的档位。 */
const TIERS = [300, 500, 800, 1000];
const tierOf = g => TIERS.reduce((hit, min) => g.cost >= min ? min : hit, TIERS[0]);
const FEATURED_GIFT = 'mask';
const CATALOG_TYPES = { all:'全部', project:'项目', goods:'商品' };
let catalogType = 'all';
const addDaysStr = (base, n) => { const d = base ? new Date(base.replace(/\./g, '/')) : new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()); };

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
function storeCard(S, title, shareAction = 'openShare'){
  return `<section class="card store rise"><h3 class="sec-h">${title}</h3>
      <div class="st-main"><span class="st-pic">${shopScene(S)}</span><div class="st-info"><b>${SHOP.name}<em class="open">营业中</em></b>
        <p>${IC.phone}<span>${SHOP.contact} · ${SHOP.phone}</span></p><p>${IC.pin}<span>${SHOP.region}<br>${SHOP.street}</span></p></div></div>
      <div class="st-acts"><button type="button" class="sa sa-share" data-cl="${shareAction}">${IC.share}分享好友</button><button type="button" class="sa sa-nav" data-cl="navShop">${IC.nav}导航到店</button></div></section>`;
}

/* ================= 积分兑换活动（活动时间和会员中心「火热活动」是同一份：member-campaigns.js） ================= */
const ACTIVITY = { tag:'积分兑换', name:'积分好礼兑换', desc:'攒下的积分换护理好礼，到店核销领取',
  start:(campaign && campaign.dateText('points', 'start')) || '2026.12.01', end:(campaign && campaign.dateText('points', 'end')) || '2026.12.31',
  get period(){ return this.start + ' - ' + this.end; }, shareTitle:'积分好礼兑换' };
const SHARE_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5l6 6-6 6"/><path d="M20 11h-8.5C7.4 11 4.5 13.9 4.5 18v1"/></svg>';
/* 活动首页「我的兑换」：最近 3 笔，点开看兑换详情 */
function recRow(r){
  const done = !D.hasPendingVoucher(r);
  return `<button type="button" class="rd-rec" data-cl="openRec" data-no="${esc(r.no)}"><span class="pic">${giftPic(giftOf(r.giftId))}</span>
    <span class="rd-rec-t"><b>${esc(r.name)}</b><small>${esc(r.at)} · 扣 ${r.points} 积分${r.cash ? ' + ¥' + r.cash : ''}</small></span><span class="tag${done ? ' done' : ''}">${done ? '已核销' : '待核销'}</span></button>`;
}
/* 卡片左下角「加购好礼」入口：两张小图 + 款数，点开就是加购好礼弹层（12-08 客户：从卡片中间挪下来，做成入口） */
/* 卡片左下角（12-08 客户第四版）：
   要付钱的：一直选中、不能取消的「✓ 加 1 元」标签，不放详情；
   能加购的：「☑ 加购好礼 N 款」默认勾上，可取消 —— 勾着的话购买时先进加购界面；（12-08 第六版：去掉旁边的「详情」） */
function cornerEntry(g, rule){
  if (rule.cash) return `<div class="rd-corner">${lockBox(rule.cash)}</div>`;
  return `<div class="rd-corner">${wantBox(g.id, `加购好礼 <b>${rule.bonuses.length}</b> 款`)}</div>`;
}
/* 与特价共用一栏式商品卡。积分主推放在它所属的分档内。 */
function giftRow({ g, stock, reason }){
  const proj = isProj(g);
  const rule = D.redemptionRule(g.id, redemptionRules);
  const kind = proj ? KIND_TXT[g.kind] : g.id === FEATURED_GIFT && !reason ? '本期主推' : '商品';
  const reference = proj ? '项目价' : '价值';
  return `<article class="item-card rise${stock ? '' : ' is-out'}" data-group="${reason ? 'no' : 'ok'}" data-kind="${proj ? 'project' : 'goods'}">
    <button type="button" class="ic-main" data-cl="openItem" data-gift="${g.id}">
      <span class="ic-pic">${giftPic(g)}${g.badge ? `<i class="rd-x2">${g.badge}</i>` : ''}</span>
      <span class="ic-txt"><em class="ic-tag">${kind} · ${reference} ¥${g.worth}</em><b>${esc(g.name)}</b><small>${esc(proj ? projParams(g) : g.spec)}</small>
        <span class="ic-price">${ptsHTML(g.cost)}<i>限兑 ${g.limit} 份</i></span>
        ${proj && stock ? '' : `<span class="ic-stock">${stock ? '剩余 ' + stock + ' 份' + (stock <= 3 ? '<i>快兑完了</i>' : '') : '已兑完'}</span>`}</span>
    </button>
    <div class="ic-acts">${(rule.cash || rule.bonuses.length) && !reason ? cornerEntry(g, rule) : ''}<button type="button" class="ic-share" data-cl="shareItem" data-gift="${g.id}" aria-label="转发${esc(g.name)}">${SHARE_ICO}<span>转发</span></button><button type="button" class="ic-buy${reason ? ' sold' : rule.cash ? ' is-pay' : ''}" data-cl="openItem" data-gift="${g.id}">${reason ? btnLabel(reason) : rule.cash ? '去购买 ›' : '去兑换 ›'}</button></div>
  </article>`;
}
function activityHTML(S){
  const p = book(), recs = ledger().redemptions, ended = actReason();
  const rows = D.CATALOG.map(g => Object.assign({ g }, statusOf(g.id, p)));
  const low = rows.length ? Math.min(...rows.map(r => r.g.cost)) : 0;
  const nProj = D.CATALOG.filter(isProj).length, nGoods = rows.length - nProj;
  const pend = recs.filter(D.hasPendingVoucher), pending = pend.length;
  const totals = { all:rows.length, project:nProj, goods:nGoods };
  const tiers = TIERS.map(min => ({ min, rows:rows.filter(r => tierOf(r.g) === min) })).filter(t => t.rows.length);
  return `
  <section class="scr" data-step="0">
    <div class="act-hero rise">${S.show(S)}
      <div class="act-top"><span class="act-tag">${ACTIVITY.tag}</span><span class="act-live${ended ? ' off' : ''}" id="actLive">${ended || '活动进行中'}</span><button type="button" class="rule-link" data-cl="openRules">规则说明 ›</button></div>
      <h2 class="act-name">${ACTIVITY.name}</h2>
      <p class="act-desc">${ACTIVITY.desc}</p>
      <div class="rd-wallet"><span>我的积分 <b class="money">${p.balance}</b></span>${low ? `<small><strong class="money">${low}</strong> 积分起</small>` : ''}</div>
      ${pending ? `<button type="button" class="rd-pend" data-cl="openRec" data-no="${esc(pend[0].no)}"><i>${pending}</i><span><b>笔待到店核销</b><small>${esc(pend[0].name)}${pending > 1 ? ' 等' : ''}</small></span><em>查看详情 ›</em></button>` : ''}
      <p class="act-time">活动时间 ${ACTIVITY.period}</p>
    </div>
    <div class="rd-filters">
      <div class="act-tabs" role="group" aria-label="按兑换类型筛选">
        ${Object.entries(CATALOG_TYPES).map(([id, label]) => `<button type="button" aria-pressed="${id === catalogType}" data-cl="actTab" data-tab="${id}">${label} ${totals[id]}</button>`).join('')}
      </div>
      <nav class="rd-tier-nav" aria-labelledby="rdTierLabel">
        <span class="rd-tier-label" id="rdTierLabel">按积分查看</span>
        <div class="rd-ladder" style="--tiers:${tiers.length}">${tiers.map(t => `<button type="button" class="money" data-cl="tierGo" data-tier="${t.min}" aria-controls="tier${t.min}" aria-label="${t.min} 积分起，${t.rows.length} 款">${t.min}+</button>`).join('')}</div>
      </nav>
    </div>
    ${tiers.map(t => `<section class="rd-tier" id="tier${t.min}" data-tier="${t.min}">
      <h3 class="rd-tier-h">${t.min}+ <small>积分</small></h3>
      <div class="act-list">${t.rows.map(giftRow).join('')}</div></section>`).join('')}
    <div class="card rd-empty" role="status" hidden>当前没有可查看的<span></span></div>
    ${recs.length ? `<section class="card rd-mine rise"><div class="rd-mine-h"><h3 class="sec-h">我的兑换</h3><span>${pending ? pending + ' 笔待到店核销' : '全部已核销'}</span></div>${recs.slice(0, 3).map(recRow).join('')}</section>` : ''}
    ${storeCard(S, '到店领取')}
    <p class="tip">兑换成功后到店刷脸核销，由接待店员确认领取</p>
  </section>`;
}
/* 分享卡片：分享标题 + 礼品图 + 所需积分（积分兑换没有转发佣金） */
function renderShare(item){
  const it = item || act;
  $('shareCard').innerHTML = `<span class="sc-pic">${prodOf(it)}</span><span class="sc-txt"><b>${ACTIVITY.shareTitle}</b><small>${esc(it.item)}</small><em class="money">${it.cost} 积分${it.rule.cash ? ' + ' + money(it.rule.cash) : ''} · ${it.kind === 'goods' ? '到店领取' : '到店使用'}</em></span>`;
  $('shareReward').hidden = true;
}

/* ================= 屏幕：礼品详情 → 选择店员 → 填写资料 → 确认兑换 → 兑换成功 → 兑换详情 ================= */
const ICON = {
  share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5.5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.5" r="2.6"/><path d="M8.3 10.8l7.4-4.1M8.3 13.2l7.4 4.1"/></svg>',
  nav:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21.5s-7-6.4-7-12a7 7 0 0 1 14 0c0 5.6-7 12-7 12z"/><circle cx="12" cy="9.5" r="2.6"/></svg>',
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 11L12 4l8.5 7"/><path d="M6 9.5V20h4.5v-5.5h3V20H18V9.5"/></svg>'
};
const stepper = on => `<ol class="steps rise">${['选择店员', '填写资料', '确认兑换'].map((t, k) => `<li class="${k + 1 < on ? 'done' : k + 1 === on ? 'on' : ''}">${t}</li>`).join('')}</ol>`;
/* 项目信息卡（特价 / 预售共用）：数字条突出次数、时长、间隔、有效期；下方为收费价格、截止日期和使用说明，字段与商户端「项目编辑」一致 */
const TERMS_INFO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/></svg>';
function termsCard(o){
  const stats = o.stats || [], rows = o.rows || [];
  return `<section class="card terms${o.cls ? ' ' + o.cls : ''}" aria-labelledby="${o.id}">
    ${o.head || `<div class="terms-h"><h3 id="${o.id}">${o.title}</h3>${o.type ? `<em>${o.type}</em>` : ''}</div>`}
    ${stats.length ? `<div class="terms-stats" style="--n:${stats.length}">${stats.map(([n, u, l]) => `<div><b>${n}${u ? `<small>${u}</small>` : ''}</b><span>${l}</span></div>`).join('')}</div>` : ''}
    ${rows.length ? `<dl class="terms-rows">${rows.map(([l, v, hi]) => `<div><dt>${l}</dt><dd${hi ? ' class="hi"' : ''}>${v}</dd></div>`).join('')}</dl>` : ''}
    ${o.description ? `<div class="rd-project-intro"><h4>${o.descriptionLabel || '项目介绍'}</h4><p>${esc(o.description)}</p></div>` : ''}
    ${o.note ? `<p class="terms-note">${TERMS_INFO}<span>${o.note}</span></p>` : ''}
  </section>`;
}
function projectTerms(S){
  const service = S.kind === 'service';
  const interval = S.interval ? [S.interval, '天', '至少间隔'] : ['不限', '', '服务间隔'];
  return termsCard({
    id:'projectTermsTitle', title:'项目信息', type:KIND_TXT[S.kind],
    stats: service
      ? [[S.times, '次', '服务次数'], [S.minutes, '分钟', '单次时长'], interval, [S.valid, '天', '有效时长']]
      : [[S.minutes, '分钟', '单次时长'], [1, '次', '服务次数'], [1, '天', '提前预约']],
    rows:[['项目收费价格', money(S.origin) + (service ? ' / 套' : ' / 次')], ['兑换活动截止', ACTIVITY.end, 1]],
    description:S.description,
    note: service
      ? '兑换后请联系门店预约，每次到店刷脸核销。有效期从兑换之日起算，最晚至活动截止日。'
      : '请至少提前一天联系门店预约，到店刷脸核销。'
  });
}

function galleryCard(S){
  const enlarge = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="5"/><path d="m14 14 4 4m-8-11v6m-3-3h6"/></svg>';
  return `<section class="card rise">
    <div class="gallery-heading"><h3 class="sec-h">${S.secPic}</h3><span>点图放大</span></div>
    <div class="gal">${S.gallery(S).map((picture, index) => `<button type="button" class="gallery-thumb" data-cl="openGallery" data-image="${index}" aria-haspopup="dialog" aria-label="放大第 ${index + 1} 张图片">
      <span class="gallery-art" aria-hidden="true">${picture}</span><span class="gallery-magnify" aria-hidden="true">${enlarge}</span>
    </button>`).join('')}</div>
  </section>`;
}

/* 订单状态图标：审核中（沙漏）/ 已完成（对勾）/ 已退款（回退箭头） */
const DT_ICON = {
  wait:'<svg class="rd-hourglass" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 3.5h11m-11 17h11M8 3.5v2c0 2.8 4 4.8 4 6.5s-4 3.7-4 6.5v2M16 3.5v2c0 2.8-4 4.8-4 6.5s4 3.7 4 6.5v2"/><path d="M9.6 18.9h4.8L12 16.4zM9.8 7.1h4.4L12 9.7z" fill="currentColor" stroke="none" opacity=".85"/><path class="rd-sand-fall" d="M12 11.5v3.4" stroke-width="1.15"/></svg>',
  done:'<svg class="ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2L18.5 7.8"/></svg>',
  back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6.5L4.5 11 9 15.5"/><path d="M5 11h9.5a4.75 4.75 0 0 1 0 9.5H11"/></svg>'
};
function addonOptions(S, selected){
  return `<div class="rd-addon-list" role="group" aria-label="勾选一份额外好礼">
      ${S.rule.bonuses.map(addon => `<div class="rd-addon-row">
        <label class="rd-addon-choice">
          <input type="checkbox" name="rdAddon" id="rd-${addon.id}" value="${addon.id}" ${selected === addon.id ? 'checked' : ''}>
          <span class="rd-addon-pic">${giftPic(addon)}</span>
          <span class="rd-addon-title"><b>${esc(addon.name)}</b>
            <small>${esc(addon.spec)}</small>
            <span class="rd-addon-meta"><span class="rd-addon-price money">${jiaHTML(addon.cash)}</span><s>价值 ${money(addon.worth).replace(/\.00$/, '')}</s></span>
          </span>
        </label>
        <a class="rd-addon-more" href="${esc(extraLink(addon.id, S.gift))}" data-cl="addonPreview" data-addon="${addon.id}" aria-label="查看${esc(addon.name)}详情">查看详情 ›</a>
      </div>`).join('')}
    </div>`;
}
/* 礼品详情：积分、库存、我的积分 / 兑换后剩余每次进来都按账本重画 */
function detailHTML(S){
  const p = book(), st = statusOf(S.gift, p), left = Math.round((p.balance - S.cost) * 10) / 10;
  const project = S.kind !== 'goods';
  const addonDialog = !st.reason && S.rule.bonuses.length ? ' aria-haspopup="dialog" aria-controls="addonSheet"' : '';
  const reference = project ? '项目价 ' + money(S.origin) + (S.kind === 'service' ? ' / 套' : ' / 次') : '零售价 ' + money(S.worth);
  return `
  <section class="scr rd-detail" data-step="1" data-kind="${S.kind}">
    <div class="e-hero">${S.hero(S)}
      <button type="button" class="rd-hero-action" data-cl="openGallery" data-image="0" aria-haspopup="dialog" aria-label="查看${project ? '项目' : '商品'}大图"></button>
    </div>
    <div class="e-info rise">
      <div class="e-kindrow"><p class="e-kind">${S.kindLabel}</p><button type="button" class="rule-link" data-cl="openRules">规则说明 ›</button></div>
      <h2 class="e-name">${esc(S.item)}</h2>
      ${project ? '' : `<div class="e-chips">${S.chips.map(c => `<span>${esc(c)}</span>`).join('')}</div>`}
      <div class="e-price"><span class="e-now"><small>兑换所需</small>${ptsHTML(S.cost)}${plusHTML(S.rule.cash)}</span><span class="rd-reference">${reference}</span></div>
      <div class="rd-availability">
        ${S.rule.cash ? '<span class="rd-mode-desc">积分和差价需一起支付</span>' : ''}
        <span>${project ? `每人限兑 ${S.limit} ${S.kind === 'service' ? '套' : '份'}` : `剩余 <b>${st.stock}</b> 份`}</span>
      </div>
      ${project ? projectTerms(S) : `<div class="e-bar"><i style="width:${(st.stock / S.total * 100).toFixed(1)}%"></i></div>`}
      <div class="rd-bal${left < 0 ? ' short' : ''}"><span>我的积分<b class="money">${p.balance}</b></span><span>${left < 0 ? '还差' : '兑换后剩'}<b class="money">${Math.abs(left)}</b></span></div>
    </div>
    ${galleryCard(S)}
    ${storeCard(S, S.secStore)}
    <div class="dock"><div class="dk-price" id="rdDockPrice"><small>${S.rule.cash ? '积分 + 付款' : '兑换所需'}</small><span class="rd-dock-line">${ptsHTML(S.cost)}${plusHTML(S.rule.cash)}${addonDialog ? wantBox(S.gift, `加购<b>${S.rule.bonuses.length}</b>款`) : ''}</span></div><button type="button" class="dk-btn${st.reason ? ' sold' : S.rule.cash ? ' is-pay' : ''}" id="mainBtn" data-cl="start"${addonDialog}>${st.reason ? btnLabel(st.reason) : S.rule.cash ? '立即购买' : '立即兑换'}</button></div>
  </section>`;
}
function screensHTML(S){
  const P = () => prodOf(S);
  const mini = tag => `<div class="prow"><div class="pic">${P()}</div><div style="min-width:0"><b>${esc(S.item)}</b><small>${esc(S.spec)}</small></div>${tag}</div>`;
  const K = S.kind, proj = K !== 'goods';
  /* 到店刷脸核销（12-09 客户：门店后台是刷脸核销，不用扫码 → 去掉核销二维码）：兑换成功页和兑换详情页各一张，核销后收起 */
  const voucher = pre => faceCard(pre, K === 'service' ? '每次到店服务刷脸核销 1 次' : '到店报手机号，对着门店的人脸识别设备看一下就能核销', `请在 ${ACTIVITY.end} 前到店${proj ? '使用' : '领取'}`);
  const kindRow = K === 'service' ? `<p><span>服务次数</span><b>${S.times} 次 · ${S.minutes} 分钟/次 · ${S.valid} 天有效</b></p>`
    : K === 'tech' ? `<p><span>操作时长</span><b>单次 ${S.minutes} 分钟 · 需提前预约</b></p>` : `<p><span>领取时间</span><b>${ACTIVITY.period}</b></p>`;
  const progress = K === 'service' ? `<div class="card prog rise"><div class="prog-h"><span>已使用</span><b><i id="useN">0</i> / ${S.times} 次</b></div><div class="dots" id="useDots">${Array.from({ length:S.times }, () => '<i></i>').join('')}</div><p class="prog-last" id="useLast">还未使用，到店报手机号即可开始第 1 次服务</p></div>` : '';
  return activityHTML(S) + detailHTML(S) + `
  <section class="scr" data-step="2">
    ${stepper(1)}
    <div class="card rise" style="padding-bottom:16px"><div class="s2-show">${S.show(S)}<div class="p"><div class="float">${P()}</div></div></div>
      <p class="s2-name">${esc(S.item)}</p><p class="s2-price">${S.cash ? '换购价' : '兑换所需'}${priceHTML(S)}</p></div>
    <button type="button" class="card staff-row rise" data-cl="openStaff"><span class="ava empty" id="cdAva">?</span><span><small>接待店员</small><b id="cdStaff" class="ph">未选择</b></span><em id="cdAct">去选择 ›</em></button>
    <p class="tip rise">请选择为你服务的店员，到店后由TA为你核销</p>
    <div class="dock"><button type="button" class="dk-btn wide" data-cl="openStaff">选择店员</button></div>
  </section>

  <section class="scr" data-step="6">
    ${stepper(2)}
    <div class="pf-head rise"><b id="pfHeroT">填写资料</b><span id="pfHeroS">用于兑换登记与门店核销</span></div>
    <div class="card pf rise">
      <div class="pf-row"><label for="pfName">昵称<i>*</i></label><input id="pfName" maxlength="12" placeholder="请输入昵称" autocomplete="nickname"><span></span></div>
      <div class="pf-row"><label id="pfGdL">性别<i>*</i></label><div class="lg-gd pf-gd" role="radiogroup" aria-labelledby="pfGdL"><button type="button" role="radio" aria-checked="false" data-cl="gender" data-g="女"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="9" r="5"/><path d="M12 14v7M9 18h6"/></svg>女</button><button type="button" role="radio" aria-checked="false" data-cl="gender" data-g="男"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="14" r="5"/><path d="M13.6 10.4L19 5M14.6 5H19v4.4"/></svg>男</button></div><span></span></div>
      <div class="pf-row"><label for="pfPhone">电话<i>*</i></label><input id="pfPhone" type="tel" maxlength="13" placeholder="请输入手机号" autocomplete="tel"><span></span></div>
      <div class="pf-row"><label for="pfCompany">单位<i>*</i></label><input id="pfCompany" maxlength="24" placeholder="请输入单位或学校"><span class="chk" id="pfChkCompany" hidden>请更新</span></div>
      <div class="pf-row"><label id="bdL">生日</label><button type="button" class="pick" id="clBirthVal" data-cl="openBirth" aria-labelledby="bdL clBirthVal"><em style="font-style:normal">请选择生日</em></button><span></span></div>
      <div class="pf-row pf-arow"><label for="pfAddrTxt">住址</label><div class="pa"><textarea class="pf-addr" id="pfAddrTxt" rows="2" placeholder="请输入省市区和详细地址"></textarea><button type="button" class="pa-link" data-cl="openScan"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>手工输入</button></div><span class="chk" id="pfChkAddr" hidden>请更新</span></div>
    </div>
    <div class="card msum rise"><div class="pic">${P()}</div><div style="min-width:0"><b>${esc(S.item)}</b><small>接待店员 <span id="pfStaff">—</span></small></div><span class="off"><small>兑换后剩</small><b class="money" id="pfLeft">—</b></span></div>
    <div class="dock"><div class="dk-price"><small>${S.cash ? '扣积分 + 微信支付' : '扣除积分'}</small>${priceHTML(S)}</div><button type="button" class="dk-btn" data-cl="profDone">${S.cash ? '提交并支付' : '提交并兑换'}</button></div>
  </section>

  <section class="scr" data-step="4">
    ${stepper(4)}
    <div class="ok rise"><div class="ok-mark">${checkSvg(S)}</div><h2 class="ok-title">兑换成功</h2><p class="ok-amt">消耗 <b class="money">${S.cost}</b> 积分${S.cash ? ` + 支付 <b class="money">${money(S.cash)}</b>` : ''} · 剩余 <b class="money" id="okLeft">—</b> 积分</p><p class="ok-no" id="okOrder"></p></div>
    <div id="okAddon" hidden></div>
    ${voucher('ok')}
    <div class="card rise">${mini('<span class="tag" id="okTag">待核销</span>')}
      <div class="rows compact" style="margin-top:6px"><p><span>接待店员</span><b id="okStaff">—</b></p>${kindRow}<p><span>${proj ? '服务门店' : '领取门店'}</span><b>${STORE_NAME}</b></p><p class="r-act"><span>门店电话</span><button type="button" class="rv" data-cl="callShop" aria-label="拨打门店电话 ${SHOP.phoneShow}"><b>${SHOP.phoneShow}</b><i class="rv-ic">${IC.phone}</i></button></p><p class="r-act"><span>门店地址</span><button type="button" class="rv" data-cl="navShop" aria-label="导航到门店"><b>${SHOP.short}</b><i class="rv-ic">${IC.pin}</i></button></p></div></div>
    <button type="button" class="link-home rise" data-cl="home">${ICON.home}<span>返回首页</span></button>
    <div class="confetti" id="confetti" aria-hidden="true"></div>
    <div class="dock"><button type="button" class="dk-btn ghost-dk" data-cl="openShare">分享好友</button><button type="button" class="dk-btn wide" data-cl="go5">查看兑换详情</button></div>
  </section>

  <section class="scr" data-step="5">
    <div class="dt-st rise" id="dtStatus"><i class="dt-ico" id="dtsIco" aria-hidden="true">${DT_ICON.wait}</i><div><b id="dtsTitle">待到店核销</b><span id="dtsDesc">—</span></div></div>
    <div id="dtAddon" hidden></div>
    ${voucher('dt')}
    ${progress}
    <div class="card rise">${mini(`<span class="rd-negw"><b class="money rd-neg">−${S.cost}<small>积分</small></b>${S.cash ? `<i class="rd-paid">已付 ${money(S.cash)}</i>` : ''}</span>`)}</div>
    <div id="dtStore"></div>
    <div class="card rows compact rise" style="padding-block:2px"><p><span>兑换编号</span><b id="dtOrder">—</b></p><p><span>兑换时间</span><b id="dtPaid">—</b></p><p><span>扣除积分</span><b>${S.cost} 积分</b></p>${S.cash ? `<p><span>加价支付</span><b>${money(S.cash)} · 微信支付</b></p>` : ''}<p><span>接待店员</span><b id="dtStaff">—</b></p><p><span>${proj ? '服务人' : '领取人'}</span><b id="dtName">—</b></p><p><span>手机号</span><b id="dtPhone">—</b></p>${kindRow}${proj ? `<p><span>使用时间</span><b>${ACTIVITY.period}</b></p>` : ''}<p id="dtClaimRow" hidden><span>${proj ? '完成时间' : '核销时间'}</span><b id="dtClaimed">—</b></p></div>
    <div class="dock"><button type="button" class="dk-btn wide" id="btnVerify" data-cl="verify">模拟店员核销</button></div>
  </section>

  <section class="scr" data-step="9"></section>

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
const TITLES = { 0:'积分兑换', 2:'选择店员', 4:'兑换成功', 5:'兑换详情', 6:'填写资料', 7:'收货地址', 8:'新增收货地址', 9:'加购详情' };
const BACK = { 1:0, 2:1, 4:0, 5:0, 6:2, 7:6, 8:7 };
const DEFAULT = { flow:'new', loc:false, login:false, phone:'', avatar:'', name:'', staff:'', server:'', profile:false,
  birth:'', birthCal:'solar', birthLeap:false, company:'', address:'', addrName:'', addrTel:'', memberYears:0, zombie:false,
  wxAddrs:null, gift:'mask', addonId:'', bonusOff:{}, orderNo:'', short:false, realName:'', gender:'' };
const WX_SEED = [
  { id:'a1', name:'啦啦啦', tel:'138****6620', region:'广东省广州市白云区', detail:'谢家庄和邱七巷 12 号', def:true },
  { id:'a2', name:'啦啦啦', tel:'138****6620', region:'广东省广州市天河区', detail:'体育西路 103 号 维多利广场 A 座 2801', def:false },
  { id:'a3', name:'陈宇', tel:'133****2862', region:'广东省广州市海珠区', detail:'新港中路 397 号 TIT 创意园 B 栋 501', def:false }
];
const RECOMMEND_STAFF = '王莉 · 店长';
const KEY = 'nicai_redeem_flow_v1';
let state = Object.assign({}, DEFAULT);
try { const raw = localStorage.getItem(KEY); if (raw){ const o = JSON.parse(raw); for (const k in state) if (o[k] !== undefined) state[k] = o[k]; } } catch (e) {}
// 上次访问的定位不代表本次位置。登录资料保留，参与活动时重新确认定位。
state.loc = false;
function save(){ try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

let cur = 1, act = STYLES.sakura;
const device = $('device'), phone = $('phone'), screens = $('screens');
const addonSheet = $('addonSheet'), addonChoices = $('rdAddonChoices');
let catalogReturn = null;
let addonView = null;
let addonReturn = null;
function open(el){ if (!el) return; el.hidden = false; const f = el.querySelector('input:not([readonly]),.btn,button'); if (f && f.focus) setTimeout(() => f.focus({ preventScroll:true }), 60); }
function close(el){ if (el) el.hidden = true; }
let toastT = 0;
function toast(msg){ const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 1800); }

function renderNav(n){
  const toHome = n !== 0 && BACK[n] === 0, canBack = n !== 0 || history.length > 1;
  $('navCap').hidden = !canBack;
  $('homeBtn').hidden = $('ncSep').hidden = n === 0 || n === 9 || toHome;
  $('backTxt').textContent = toHome ? '返回首页' : '返回';
  $('backBtn').setAttribute('aria-label', toHome ? '返回活动首页' : '返回上一步');
  $('homeBtn').setAttribute('aria-label', '回到活动首页');
}
/* 活动首页、礼品详情每次进入按账本重画（积分、库存、是否可兑会变） */
function swapStep(n, html){
  const old = screens.querySelector(`.scr[data-step="${n}"]`); if (!old) return;
  const t = document.createElement('template'); t.innerHTML = html.trim(); old.replaceWith(t.content.firstElementChild);
}
function go(n){
  if (n !== 1 && addonSheet.open) addonSheet.close();
  cur = n;
  if (n === 0) swapStep(0, activityHTML(act));
  if (n === 1) {
    act = giftItem(state.gift);
    swapStep(1, detailHTML(act));
  }
  if (n === 9) swapStep(9, addonScreenHTML());
  screens.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', +s.dataset.step === n));
  $('clTitle').textContent = n === 1 ? (act.kind === 'goods' ? '商品详情' : '项目详情') : n === 9 && addonView?.no ? '加购核销' : TITLES[n];
  document.body.classList.toggle('on-wx', n === 7 || n === 8);
  document.body.classList.toggle('on-rd-browse', n === 0 || n === 1 || n === 9);
  renderNav(n);
  syncDemo();
  if (n === 2) renderCode();
  if (n === 4){ renderOk(); celebrate(); }
  if (n === 4) window.ActivityFinish.finish('redeem',0,()=>go(5),'redeem.html');
  if (n === 5) renderDetail();
  if (n === 6){ renderBirth(); renderAddr(); $('pfStaff').textContent = state.staff || '—'; $('pfLeft').textContent = Math.max(0, book().balance - act.cost); }
  phone.scrollTop = 0; if (window.innerWidth < 880) window.scrollTo(0, 0);
  if (n === 0) applyCatalogFilter(catalogType);
}

/* ---------- 提示：活动结束 / 已兑完 / 等级不够 / 已兑满 / 积分不足 ---------- */
let tipAction = null;
function showTip(kind){
  const p = book(), g = giftOf(state.gift), last = p.redemptions.find(r => r.giftId === g.id), why = actReason();
  const c = {
    ended:{ ico:'止', title:why || '活动已结束', desc:why === '活动未开始' ? `活动 ${ACTIVITY.start} 开始，到时再来兑换。` : '本期积分兑换已经结束，积分不会被扣除，下期活动开始前会提醒你。', ok:'我知道了' },
    soldout:{ ico:'空', title:'这款礼品已兑完', desc:'本期份数已经被兑完，积分不会被扣除，看看其他礼品吧。', ok:'我知道了', detail:'看看其他礼品', act:() => go(0) },
    bought:{ ico:'✓', title:'这款礼品你已兑满', desc:`每位会员限兑 ${g.limit} 份，可以在兑换详情里查看兑换记录。`, rows:last ? [['兑换编号', last.no], ['兑换时间', last.at]] : null,
      ok:'我知道了', detail:last ? '查看兑换详情' : '', act:() => { if (last) openRec(last.no); } },
    short:{ ico:'分', title:'积分还差一点', desc:`兑换需要 ${g.cost} 积分，你现有 ${p.balance} 积分，还差 ${g.cost - p.balance} 积分。每日签到、到店消费、晒图都能攒积分。`,
      ok:'我知道了', detail:'去签到攒积分', act:() => { location.href = 'sign.html'; } }
  }[kind];
  tipAction = c.act || null;
  $('tpIco').textContent = c.ico; $('tpTitle').textContent = c.title; $('tpDesc').textContent = c.desc;
  $('tpNext').hidden = true;
  const inf = $('tpInfo');
  if (c.rows){ inf.innerHTML = c.rows.map(r => `<p><span>${r[0]}</span><b>${esc(r[1])}</b></p>`).join(''); inf.hidden = false; } else { inf.innerHTML = ''; inf.hidden = true; }
  $('tpOkBtn').textContent = c.ok; $('tpDetail').hidden = !c.detail; if (c.detail) $('tpDetail').textContent = c.detail;
  $('tpActs').className = 'tp-acts' + (c.detail ? '' : ' single');
  open($('tipSheet'));
}

/* ---------- 立即兑换：活动 / 库存 → 定位 → 手机号 → 头像昵称 → 已兑满 / 积分不足 → 选择店员 ---------- */
function startFlow(){
  const st = D.giftStatus(book(), giftOf(state.gift), true);
  if (actReason()){ showTip('ended'); return; }
  if (!st.stock){ showTip('soldout'); return; }
  if (!state.loc){ open($('locSheet')); return; }
  if (!state.login || !state.phone){ openLogin(); return; }
  if (!profReady()){ openProfile(); return; }
  if (st.reason === '已达兑换上限'){ showTip('bought'); return; }
  if (st.reason === '积分不足'){ showTip('short'); return; }
  useAct(act.id, 2);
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
  if (canSkipProf()){ toast('老会员资料已完善，直接确认兑换'); setTimeout(cfmStart, 700); return; }
  openProf();
}

/* ---------- 填写资料（僵尸粉逐项核对） ---------- */
const ASK_LIST = [ { key:'phone', name:'手机号', title:'是否更改手机号', el:'pfPhone' }, { key:'company', name:'单位', title:'是否更改单位', el:'pfCompany' }, { key:'address', name:'详细住址', title:'是否更改地址', el:'pfAddrTxt' } ];
let askIdx = -1;
const profOrig = { company:'', address:'' };
function askStart(){ askIdx = -1; askNext(); }
function askNext(){
  askIdx++;
  if (askIdx >= ASK_LIST.length){ close($('askSheet')); toast('核对完成，确认无误可提交兑换'); return; }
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
  $('pfHeroS').textContent = state.zombie ? '资料已带出，请逐项确认' : '用于兑换登记与门店核销';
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
  state.profile = true; save(); cfmStart();
}

/* ---------- 确认兑换（没有付款：确认后从会员积分账本扣积分，到店刷脸核销） ---------- */
function cfmStart(){
  const p = book();
  $('cfPic').innerHTML = prodOf(act); $('cfName').textContent = act.item; $('cfSpec').textContent = act.spec;
  $('cfBal').textContent = p.balance; $('cfCost').textContent = '−' + act.cost; $('cfLeft').textContent = p.balance - act.cost;
  $('cfStore').textContent = STORE_NAME; $('cfStaff').textContent = state.staff || '—';
  const combined = Boolean(act.rule.cash && act.addon);
  $('cfAddon').hidden = !act.addon;
  if (act.addon){
    $('cfAddon').innerHTML = `<div class="rd-confirm-addon"><span>额外好礼</span><b>${esc(act.addon.name)}</b><small>${combined ? money(act.addon.cash) + ' · ' : '到店'}单独核销</small></div>`;
  }
  $('cfBaseCashRow').hidden = !combined;
  $('cfBaseCash').textContent = money(act.rule.cash);
  $('cfCashLabel').textContent = combined ? '应付金额' : '加价支付';
  $('cfCashRow').hidden = !act.cash; $('cfCash').textContent = money(act.cash);
  $('cfSub').textContent = act.cash ? '确认后扣除积分并微信支付加价，到店刷脸核销领取'
    : act.kind === 'goods' ? '确认后扣除积分，到店刷脸核销领取' : '确认后扣除积分，到店刷脸核销使用';
  $('cfGo').textContent = act.cash ? '确认并支付' : '确认兑换';
  $('cfForm').hidden = false; $('cfBusy').hidden = true; $('cfDone').hidden = true;
  open($('cfmSheet'));
}
function updateBook(apply){
  function commit(){
    const p = D.read(localStorage), result = apply(p);
    if (!result.error) D.write(localStorage, p);
    return result;
  }
  return navigator.locks ? navigator.locks.request(D.STORAGE_KEY, commit) : commit();
}
async function redeemNow(draft, isCurrent){
  try {
    return await updateBook(p => {
      if (!isCurrent()) return { error:'本次兑换已取消' };
      const why = actReason() || (draft.short && draft.gift.cost > 120 ? '积分不足' : '');
      if (why) return { error:why };
      const result = D.redeem(p, draft.gift.id, draft.member, new Date(), D.readDemoRules(localStorage));
      if (!result.error) Object.assign(result.record, draft.person);
      return result;
    });
  } catch (e) { return { error:'本机记录暂时无法保存，请稍后再试' }; }
}
let checkoutAttempt = 0;
function submitExchange(paid){
  const sheet = $(paid ? 'paySheet' : 'cfmSheet');
  const prefix = paid ? 'wp' : 'cf';
  const form = $(prefix + 'Form'), busy = $(prefix + 'Busy'), done = $(prefix + 'Done');
  if (sheet.hidden || form.hidden) return;
  const attempt = ++checkoutAttempt, screen = cur;
  const draft = {
    gift:giftOf(act.gift), short:state.short,
    member:{ loggedIn:state.login, store:STORE_NAME, paid, addonId:act.addon?.id, quote:{ cash:act.cash, baseCash:act.rule.cash, worth:act.addon?.worth || 0 } },
    person:{ staff:state.staff || '', receiver:state.realName || state.name || '', phone:state.phone || '' }
  };
  const isCurrent = () => attempt === checkoutAttempt && cur === screen && !sheet.hidden;
  form.hidden = true; busy.hidden = false;
  setTimeout(async () => {
    if (!isCurrent()) return;
    const res = await redeemNow(draft, isCurrent);
    if (!isCurrent()) return;
    if (res.error){ close(sheet); toast(res.error); return; }
    state.orderNo = res.record.no; save();
    busy.hidden = true; done.hidden = false;
    setTimeout(() => { if (isCurrent()){ close(sheet); go(4); } }, 760);
  }, paid ? 900 : 820);
}
function cfmDo(){
  if ($('cfmSheet').hidden || $('cfForm').hidden) return;
  if (act.cash){
    const why = statusOf(act.gift).reason;
    close($('cfmSheet'));
    if (why){ toast(why); return; }
    payStart(); return;
  }
  submitExchange(false);
}
function cfmCancel(){
  if (!$('cfBusy').hidden || !$('cfDone').hidden) return;
  close($('cfmSheet')); toast(cur === 6 ? '已取消兑换，资料已保存' : '已取消兑换，积分未扣除');
}
/* 微信支付加价（演示）：付款成功才扣积分，到店刷脸核销 */
function payStart(){
  $('wpAmt').textContent = act.cash.toFixed(2);
  $('wpAddon').hidden = !act.addon;
  $('wpAddon').textContent = act.addon
    ? (act.rule.cash ? '兑换另付 ' + money(act.rule.cash) + ' · 加购 ' + money(act.addon.cash) : '加购 ' + act.addon.name) : '';
  $('wpForm').hidden = false; $('wpBusy').hidden = true; $('wpDone').hidden = true;
  open($('paySheet'));
}
function payDo(){
  submitExchange(true);
}
function payCancel(){
  if (!$('wpBusy').hidden || !$('wpDone').hidden) return;
  close($('paySheet')); toast('已取消支付，积分未扣除');
}

/* ---------- 到店刷脸核销卡：人脸识别图标 + 三步说明 + 兑换编号（不再出二维码） ---------- */
const FACE_SVG = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 20V12a6 6 0 0 1 6-6h8M44 6h8a6 6 0 0 1 6 6v8M58 44v8a6 6 0 0 1-6 6h-8M20 58h-8a6 6 0 0 1-6-6v-8"/><path d="M32 17c-7.2 0-12 5.3-12 12.6 0 4.7 1.7 9 4.6 12 2 2.1 4.6 3.4 7.4 3.4s5.4-1.3 7.4-3.4c2.9-3 4.6-7.3 4.6-12C44 22.3 39.2 17 32 17z"/><path d="M27 29.5v1.6M37 29.5v1.6M28.5 37.5c2 1.6 5 1.6 7 0"/><path d="M12 32h4M48 32h4" opacity=".45"/></svg>';
function faceCard(pre, sub, tip){
  return `<div class="card vc vc-face rise" id="${pre}Voucher"><span class="vc-face-ico">${FACE_SVG}</span>
    <div class="vc-h"><b>到店刷脸核销</b><span>${sub}</span></div>
    <ol class="vc-steps"><li><i>1</i>到店报手机号</li><li><i>2</i>人脸识别</li><li><i>3</i>店员确认</li></ol>
    <p class="vc-no">兑换编号 <b id="${pre}Code">—</b></p><p class="vc-tip">${tip}，无需出示二维码</p></div>`;
}
function fillVoucher(pre, r){
  const box = $(pre + 'Voucher'); if (!box) return;
  box.hidden = !r || r.state === 'claimed';
  if (!r) return;
  $(pre + 'Code').textContent = r.no;
}

function addonInfo(){
  const entry = addonView?.no ? D.findVoucher(ledger(), addonView.no) : null;
  const paidAddon = entry?.record.addon;
  const source = addonView?.no ? (paidAddon?.no === addonView.no ? paidAddon : null)
    : D.addonsFor(act.gift, bonusDemoRules).find(bonus => bonus.id === addonView?.id);
  const bonus = source ? { ...D.addonOf(source.id), ...source } : null;
  return { bonus, record:entry?.record };
}
function addonMedia(bonus){
  const project = isProj(bonus);
  const meta = GIFT_META[bonus.img] || (bonus.draw === 'towel' ? GIFT_META.neck : bonus.draw === 'device' ? GIFT_META.lifting : null);
  return {
    ...act, img:bonus.img || '', draw:bonus.draw, word:meta?.word || 'NAILS',
    metaL:project ? 'ONE SESSION' : meta?.metaL || '',
    metaR:project ? bonus.minutes + ' MIN' : meta?.metaR || '',
    item:bonus.name, spec:bonus.spec, secPic:project ? '项目图片' : '产品图片', galleryCount:3,
    gallery: S => {
      if (!project) return [photo(S.img), boxSvg(S.P, meta?.line || 'NICAI'), swatchSvg(S.P, meta?.shade || S.P.shade)];
      const accent = bonus.draw === 'polish' ? '#b16d7b' : S.P.a2 || S.P.shade;
      return [prodOf(S), swatchSvg(S.P, accent), bonus.draw === 'polish' ? swatchSvg(S.P, '#ead2c8') : towel(S.P)];
    }
  };
}
function addonTerms(bonus, project){
  const pair = esc(giftOf(bonus.giftId).name);
  const method = project ? '联系门店预约' : '到店自提';
  return termsCard({
    id:'addonTermsTitle', title:project ? '项目信息' : '产品信息', type:project ? '技术项目' : '加购商品',
    stats:project ? [[bonus.minutes, '分钟', '单次时长'], [1, '次', '服务次数'], [bonus.advance, '天', '提前预约']] : [],
    rows:[
      ...(project ? [] : [['品牌', esc(bonus.brand)], ['规格', esc(bonus.spec)]]),
      ['搭配兑换', pair], [project ? '预约方式' : '领取方式', method], ['到店截止日期', ACTIVITY.end, 1]
    ],
    description:bonus.description,
    descriptionLabel:project ? '项目介绍' : '产品介绍',
    note:`加购好礼到店刷脸单独核销。${project ? '请提前与门店确认预约时间。' : '基础礼品和加购商品可分开领取。'}`
  });
}
function receiptStore(S, title, name, shareAction){
  if (!name || name === STORE_NAME) return storeCard(S, title, shareAction);
  return `<section class="card"><h3 class="sec-h">${title}</h3><p class="rd-addon-spec">${esc(name)}</p><p class="tip">请联系订单所列门店确认到店安排。</p></section>`;
}
function addonScreenHTML(){
  const { bonus, record } = addonInfo();
  if (!bonus) return `<section class="scr" data-step="9"><div class="card rd-empty">${addonView?.no ? '本机暂无这份加购记录' : '这份加购好礼暂不可查看'}</div><div class="dock"><button type="button" class="dk-btn wide" data-cl="home">返回兑换首页</button></div></section>`;
  const project = isProj(bonus);
  const started = Boolean(record), done = started && bonus.state === 'claimed';
  const cover = addonMedia(bonus);
  return `<section class="scr rd-detail rd-addon-screen" data-step="9">
    <div class="e-hero">${cover.hero(cover)}
      <button type="button" class="rd-hero-action" data-cl="openGallery" data-image="0" aria-label="查看${project ? '项目' : '商品'}大图" aria-haspopup="dialog"></button>
    </div>
    <div class="e-info">
      <div class="e-kindrow"><p class="e-kind">${project ? '加购项目' : '加购商品'}</p><button type="button" class="rule-link" data-cl="openRules">规则说明 ›</button></div>
      <h2 class="e-name">${esc(bonus.name)}</h2>
      ${project ? '' : `<div class="e-chips"><span>${esc(bonus.spec)}</span><span>到店自提</span></div>`}
      <div class="e-price"><span class="e-now"><small>${started ? '加购已付' : '加购价'}</small><b class="money">${money(bonus.cash)}</b></span>${bonus.worth ? `<span class="rd-reference">礼品价值 ${money(bonus.worth)}</span>` : ''}</div>
      ${started ? (done ? `<section class="card vc"><div class="vc-h"><b>加购好礼已核销</b><span>${esc(bonus.claimedAt || '')}</span></div><p class="vc-no">编号 <b>${esc(bonus.no)}</b></p></section>`
        : faceCard('addon', '加购好礼单独核销：到店报手机号，刷脸确认即可', '请在 ' + ACTIVITY.end + ' 前到店').replace('—', esc(bonus.no))) : ''}
      ${addonTerms(bonus, project)}
    </div>
    ${galleryCard(cover)}
    ${receiptStore(cover, project ? '服务门店' : '领取门店', record?.store, 'shareAddon')}
    <div class="dock">${started && !done ? '<button type="button" class="dk-btn wide" id="bonusVerify" data-cl="addonVerify">模拟店员核销加购</button>' : `<button type="button" class="dk-btn ghost-dk wide" data-cl="addonBack">${started ? '返回兑换详情' : '返回兑换礼品'}</button>`}</div>
  </section>`;
}
function fillAddonSlot(slot, bonus){
  const el = $(slot);
  el.hidden = !bonus;
  if (!bonus){ el.replaceChildren(); return; }
  const status = bonus.state === 'claimed' ? '已核销' : '待到店核销';
  el.innerHTML = `<a class="card rd-addon-voucher" href="${voucherLink(bonus.no)}" data-cl="addonVoucher" data-no="${esc(bonus.no)}">
    <span class="rd-addon-pic">${giftPic(bonus)}</span>
    <span class="rd-addon-title"><small>额外好礼 · ${status}</small><b>${esc(bonus.name)}</b></span>
    <span class="rd-voucher-link">核销详情 ›</span>
  </a>`;
}
function showAddon(view, trigger){
  addonReturn = { step:cur, scroll:catalogScroller().scrollTop, href:trigger.getAttribute('href') };
  if (addonSheet.contains(trigger)){
    addonReturn.sheet = { selected:selectedAddon(), scroll:addonChoices.scrollTop, href:addonReturn.href };
  }
  addonView = view;
  go(9);
}
function backFromAddon(){
  const previous = addonReturn, view = addonView;
  addonReturn = addonView = null;
  if (previous){
    go(previous.step);
    catalogScroller().scrollTop = previous.scroll;
    if (previous.sheet) openAddonSheet(previous.sheet);
    else {
      const link = [...screens.querySelectorAll('.scr.on a')].find(a => a.getAttribute('href') === previous.href);
      link?.focus({ preventScroll:true });
    }
    return;
  }
  if (view?.no){
    const entry = D.findVoucher(ledger(), view.no);
    if (entry?.record.addon?.no === view.no){ openRec(entry.record.no); return; }
  } else if (D.addonOf(view?.id)){
    go(1); return;
  }
  go(0);
}
function sizeAddonSheet(){
  const { left, top, width, height } = device.getBoundingClientRect();
  addonSheet.style.setProperty('--rd-sheet-frame', `${top}px auto auto ${left}px`);
  addonSheet.style.setProperty('--rd-sheet-width', `${width}px`);
  addonSheet.style.setProperty('--rd-sheet-height', `${height}px`);
}
function addonPeek(id){
  const bonus = act.rule.bonuses.find(b => b.id === id); if (!bonus) return;
  const project = isProj(bonus), picked = selectedAddon() === id, box = $('rdAddonPeek');
  box.innerHTML = `<header class="rd-peek-head"><button type="button" class="rd-peek-back" data-cl="peekBack">‹ 返回</button><b>好礼详情</b><span></span></header>
    <div class="rd-peek-body">
      <div class="rd-peek-pic">${prodOf(addonMedia(bonus))}</div>
      <h3>${esc(bonus.name)}</h3><p class="rd-peek-spec">${esc(bonus.spec)}</p>
      <p class="rd-peek-price"><span class="money">${jiaHTML(bonus.cash)}</span><s>价值 ${money(bonus.worth).replace(/\.00$/, '')}</s></p>
      ${addonTerms(bonus, project)}
    </div>
    <footer class="rd-peek-foot"><button type="button" class="btn${picked ? ' ghost' : ''}" data-cl="peekPick" data-addon="${id}">${picked ? '不要这份了' : '选这份好礼'}</button></footer>`;
  box.hidden = false; box.querySelector('.rd-peek-body').scrollTop = 0;
  box.querySelector('.rd-peek-back').focus({ preventScroll:true });
}
function selectedAddon(){ return addonChoices.querySelector('input:checked')?.value || ''; }
function syncAddonTotal(){
  const addon = act.rule.bonuses.find(option => option.id === selectedAddon());
  const cash = D.redemptionCash(act.rule, addon);
  $('rdAddonTotal').innerHTML = `<span>本次兑换</span><b class="money">${act.cost}<small>积分</small></b>${cash ? `<em class="money">${jiaHTML(cash)}</em>` : ''}`;
  $('rdAddonContinue').textContent = cash ? '购买 · ' + money(cash) : '只用积分兑换';
  $('rdAddonContinue').classList.toggle('is-pay', !!cash);
}
addonChoices.addEventListener('change', e => {
  if (e.target.name !== 'rdAddon') return;
  if (e.target.checked) {
    addonChoices.querySelectorAll('input:checked').forEach(input => { if (input !== e.target) input.checked = false; });
  }
  syncAddonTotal();
});
function openAddonSheet({ selected = state.addonId, scroll = 0, href } = {}){
  $('rdAddonPeek').hidden = true;
  addonChoices.innerHTML = addonOptions(act, selected);
  $('rdAddonHint').textContent = act.rule.cash
    ? `兑换「${act.item}」需另付 ${money(act.rule.cash)}，可再勾选一份好礼。`
    : `兑换「${act.item}」时可加购一份，不选也能只用积分兑换。`;
  syncAddonTotal();
  sizeAddonSheet();
  addonSheet.showModal();
  const link = [...addonChoices.querySelectorAll('a')].find(a => a.getAttribute('href') === href);
  link?.focus({ preventScroll:true });
  addonChoices.scrollTop = scroll;
}
addonSheet.addEventListener('close', () => {
  if (cur === 1 && !addonSheet.open && !document.querySelector('.ovl:not([hidden])')) $('mainBtn')?.focus({ preventScroll:true });
});
window.addEventListener('resize', () => { if (addonSheet.open) sizeAddonSheet(); });
async function shareAddon(){
  const { bonus } = addonInfo();
  if (!bonus) return;
  const url = new URL(extraLink(bonus.id, bonus.giftId), location.href).href;
  if (navigator.share){
    try { await navigator.share({ title:bonus.name, url }); return; }
    catch (err) { if (err.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast('好礼链接已复制');
  } catch (err) { toast('可以在「详情」链接上长按复制'); }
}
async function verifyAddon(button){
  const no = addonView?.no, entry = D.findVoucher(ledger(), no);
  if (!entry || entry.record.addon?.no !== no || entry.voucher.state !== 'pending' || button.disabled) return;
  button.disabled = true;
  try {
    const result = await updateBook(p => D.claim(p, no, entry.record.store, new Date()));
    toast(result.error || '加购好礼已核销');
  } catch (e) { toast('本机记录暂时无法保存'); }
  finally {
    if (cur === 9 && addonView?.no === no){
      const top = catalogScroller().scrollTop;
      go(9);
      catalogScroller().scrollTop = top;
    }
  }
}

/* ---------- 兑换成功 / 兑换详情 ---------- */
function setTxt(id, v){ const el = $(id); if (el) el.textContent = v; }
function renderOk(){
  const r = curRec(), done = !!r && r.state === 'claimed', tg = $('okTag');
  setTxt('okOrder', r ? '兑换编号 ' + r.no + ' · ' + r.at : '');
  setTxt('okLeft', ledger().balance);
  setTxt('okStaff', (r && r.staff) || state.staff || '—');
  tg.textContent = done ? act.tagDone : act.kind === 'service' ? act.tagPending + ' ' + ((r && r.used) || 0) + '/' + act.times : act.tagPending; tg.className = 'tag' + (done ? ' done' : '');
  fillVoucher('ok', r);
  fillAddonSlot('okAddon', r?.addon);
}
function renderDetail(){
  const r = curRec(), done = !!r && r.state === 'claimed';
  $('dtStatus').className = 'dt-st' + (done ? ' done' : '');
  $('dtsIco').innerHTML = DT_ICON[done ? 'done' : 'wait'];
  const K = act.kind, used = (r && r.used) || 0;
  setTxt('dtsTitle', !r ? '没有找到这笔兑换' : done ? (K === 'goods' ? '已核销 · 礼品已领取' : K === 'service' ? '已用完 · 全部 ' + act.times + ' 次服务已完成' : '已完成 · 项目服务已完成')
    : K === 'service' ? '待使用 · 已用 ' + used + ' / ' + act.times + ' 次' : K === 'tech' ? '待到店服务' : '待到店核销');
  setTxt('dtsDesc', !r ? '这台手机上没有这笔兑换记录' : done ? r.claimedAt + ' 由店员核销'
    : K === 'service' ? '到店报手机号刷脸核销，每次服务核销 1 次' : K === 'tech' ? '请提前一天预约，到店刷脸核销' : '请在 ' + ACTIVITY.end + ' 前到店刷脸核销领取');
  if (K === 'service'){
    setTxt('useN', used);
    document.querySelectorAll('#useDots i').forEach((d, k) => d.classList.toggle('on', k < used));
    setTxt('useLast', !used ? '还未使用，到店报手机号即可开始第 1 次服务' : '最近一次 ' + (r.usedAt || '—') + (done ? '，全部次数已用完' : '，还剩 ' + (act.times - used) + ' 次'));
  }
  fillVoucher('dt', r);
  fillAddonSlot('dtAddon', r?.addon);
  $('dtStore').innerHTML = receiptStore(act, K === 'goods' ? '领取门店' : '服务门店', r?.store);
  setTxt('dtOrder', r ? r.no : '—'); setTxt('dtPaid', r ? r.at : '—');
  setTxt('dtStaff', (r && r.staff) || state.staff || '—');
  setTxt('dtName', (r && r.receiver) || state.realName || state.name || '—');
  setTxt('dtPhone', (r && r.phone) || state.phone || '—');
  $('dtClaimRow').hidden = !done; setTxt('dtClaimed', done ? r.claimedAt : '—');
  const b = $('btnVerify'); b.textContent = done ? (K === 'goods' ? '已核销完成' : '服务已完成') : K === 'service' ? '模拟店员核销 1 次' : '模拟店员核销'; b.disabled = !r || done;
}
/* 两个入口共用同一个凭证状态，服务次数用完才结束。 */
async function doVerify(){
  const r = curRec(); if (!r || r.state !== 'pending') return;
  const button = $('btnVerify');
  if (button.disabled) return;
  button.disabled = true;
  const kind = act.kind;
  try {
    const res = await updateBook(p => D.claim(p, r.no, r.store, new Date()));
    if (res.error){ toast(res.error); return; }
    const rec = res.record;
    if (kind === 'service'){
      toast(rec.state === 'claimed' ? `全部 ${rec.times} 次服务已核销` : `已核销第 ${rec.used} 次服务，还剩 ${rec.times - rec.used} 次`);
    } else toast(kind === 'tech' ? '项目已核销' : '核销成功，礼品已领取');
  } catch (e) { toast('本机记录暂时无法保存'); }
  finally { if (cur === 5 && state.orderNo === r.no) renderDetail(); }
}
/* 打开某一笔兑换的详情（活动首页「我的兑换」、已兑满提示） */
function openRec(no){
  const r = myRecords().find(x => x.no === no); if (!r) return;
  state.orderNo = no; state.gift = r.giftId; state.addonId = ''; save();
  document.querySelectorAll('.ovl:not([hidden])').forEach(o => { o.hidden = true; });
  useAct(act.id, 5);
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
  const activeAddon = cur === 9 ? addonInfo().bonus : null;
  const item = activeAddon ? addonMedia(activeAddon) : act;
  const src = { frames:item.gallery(item), title:item.item, sub:(activeAddon || item.kind === 'goods') ? item.spec : item.kindLabel };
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
  const source = trigger.classList.contains('rd-hero-action') ? trigger.parentElement.querySelector('.hv-prod') : trigger;
  if (f) ivFly(f, (source || trigger).getBoundingClientRect(), false);
  galleryViewer.classList.add('show');
}
function closeGallery(){
  if (!galleryViewer.open || ivClosing) return;
  ivClosing = true; clearTimeout(ivTapTimer); ivLastTap = null;
  const f = ivFrame();
  const thumb = ivTrigger?.isConnected && Number(ivTrigger.dataset.image) === ivIndex
    ? (ivTrigger.classList.contains('rd-hero-action') ? ivTrigger.parentElement.querySelector('.hv-prod') : ivTrigger)
    : document.querySelector(`.scr.on .gallery-thumb[data-image="${ivIndex}"]`);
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

/* ================= 事件委托 ================= */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-cl]'); if (!t) return;
  const a = t.dataset.cl;
  if (/^go\d+$/.test(a)){ if (!t.disabled) go(+a.slice(2)); return; }
  switch (a){
    case 'back':
      if (cur === 0){ if (history.length > 1) history.back(); else toast('已经是活动首页'); }
      else if (cur === 9) backFromAddon();
      else if (cur === 1) backToCatalog();
      else go(BACK[cur] ?? 0);
      break;
    case 'openItem':
      catalogReturn = { gift:t.dataset.gift, top:catalogScroller().scrollTop, primary:t.classList.contains('ic-main') };
      state.gift = t.dataset.gift; state.addonId = ''; state.staff = ''; save(); useAct(act.id, 1);
      break;
    case 'shareItem': renderShare(giftItem(t.dataset.gift)); open($('shareSheet')); break;
    case 'bonusPeek':
      catalogReturn = { gift:t.dataset.gift, top:catalogScroller().scrollTop, primary:false };
      state.gift = t.dataset.gift; state.addonId = ''; state.staff = ''; save();
      act = giftItem(state.gift);
      openAddonSheet();
      break;
    case 'addonConfirm':
      state.addonId = selectedAddon();
      addonSheet.close();
      startFlow();
      break;
    case 'addonCancel': addonSheet.close(); break;
    case 'peekBack': $('rdAddonPeek').hidden = true; break;
    case 'peekPick': {
      const input = addonChoices.querySelector(`input[value="${t.dataset.addon}"]`), on = !input.checked;
      addonChoices.querySelectorAll('input').forEach(x => { x.checked = false; });
      input.checked = on; syncAddonTotal(); $('rdAddonPeek').hidden = true; break; }
    case 'addonPreview':
      if (addonSheet.contains(t) && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)){ e.preventDefault(); addonPeek(t.dataset.addon); break; }
    case 'addonVoucher':
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) break;
      e.preventDefault();
      showAddon(a === 'addonPreview' ? { id:t.dataset.addon } : { no:t.dataset.no }, t);
      break;
    case 'addonBack': backFromAddon(); break;
    case 'addonVerify': verifyAddon(t); break;
    case 'openRec': openRec(t.dataset.no); break;
    case 'actTab': {
      if (catalogType === t.dataset.tab) break;
      const filters = t.closest('.rd-filters');
      const pinned = filters.getBoundingClientRect().top <= topBar.getBoundingClientRect().bottom + 1;
      applyCatalogFilter(t.dataset.tab);
      if (pinned){
        const first = filters.parentNode.querySelector('.rd-tier:not([hidden]), .rd-empty:not([hidden])');
        if (first) scrollCatalog(first, filters.offsetHeight + 8);
      }
      requestAnimationFrame(spy);
      break;
    }
    case 'start': state.loc = false;
      /* 列表上勾了「加购好礼」的，购买时先进加购界面；没勾就直接兑换 */
      if (!statusOf(act.gift).reason && act.rule.bonuses.length && !(state.bonusOff || {})[act.gift]) openAddonSheet();
      else { state.addonId = ''; save(); startFlow(); }
      break;
    case 'tierGo': goToTier(t); break;
    case 'payDo': payDo(); break;
    case 'payCancel': payCancel(); break;
    case 'spOpen': splashOpen(); break;
    case 'spClose': close($('splash')); break;
    case 'spAll': {
      close($('splash'));
      applyCatalogFilter('all');
      const first = screens.querySelector('.scr.on .rd-ladder button:not([hidden])');
      if (first) goToTier(first);
      break;
    }
    case 'spPick': close($('splash')); catalogReturn = null; state.gift = t.dataset.gift; state.addonId = ''; state.staff = ''; save(); useAct(act.id, 1); break;
    case 'openGallery': openGallery(t); break;
    case 'galleryClose': closeGallery(); break;
    case 'galleryGo': galleryGo(Number(t.dataset.i)); break;
    case 'locDeny': close($('locSheet')); toast('需授权位置才能匹配领取门店'); break;
    case 'locAllow': state.loc = true; save(); close($('locSheet')); setTimeout(startFlow, 240); break;
    case 'loginClose': close($('loginSheet')); break;
    case 'profClose': close($('profileSheet')); break;
    case 'getPhone': open($('wxAuth')); break;
    case 'authAllow': doAuthAllow(); break;
    case 'authDeny': close($('wxAuth')); setTimeout(() => toast('需授权手机号才能兑换'), 160); break;
    case 'chooseAvatar': open($('avSheet')); break;
    case 'avClose': close($('avSheet')); break;
    case 'avWx': state.avatar = 'wx'; save(); renderAv(); close($('avSheet')); break;
    case 'avAlbum': case 'avCamera': close($('avSheet')); toast('演示环境请使用微信头像'); break;
    case 'loginNext': if (!t.disabled) doLoginNext(); break;
    case 'profileDone': doProfileNext(); break;
    case 'tipClose': close($('tipSheet')); break;
    case 'tipDetail': close($('tipSheet')); if (tipAction) setTimeout(tipAction, 200); break;
    case 'askSkip': askNext(); break;
    case 'askEdit': askEditMode(); break;
    case 'askCancel': askCancelEdit(); break;
    case 'askSave': askSaveVal(); break;
    case 'callShop': toast('正在拨打 ' + SHOP.phoneShow); break;
    case 'openStaff': renderStaff(); open($('staffSheet')); break;
    case 'staffClose': close($('staffSheet')); break;
    case 'staffDone': if (!state.staff){ toast('请先选择为你服务的店员'); break; } save(); close($('staffSheet')); renderCode(); setTimeout(afterStaff, 200); break;
    case 'gender': state.gender = t.dataset.g; save(); renderGender(); updateLoginBtn(); break;
    case 'home':
      document.querySelectorAll('.ovl:not([hidden])').forEach(o => { o.hidden = true; });
      catalogReturn = addonView = addonReturn = null; go(0); break;
    case 'profDone': doProf(); break;
    case 'cfmDo': cfmDo(); break;
    case 'cfmCancel': cfmCancel(); break;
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
    case 'verify': doVerify(); break;
    case 'navShop': open($('storeSheet')); break;
    case 'storeClose': close($('storeSheet')); break;
    case 'openMap': close($('storeSheet')); setTimeout(() => toast('已打开地图导航'), 200); break;
    case 'openRules': {
      const bonus = cur === 9 ? addonInfo().bonus : null;
      const rules = bonus ? [
        '在积分礼品详情选择加购后，加购金额将在确认与支付页单独列出。',
        '支付成功后，基础礼品和加购好礼分别到店刷脸核销。',
        `请在 ${ACTIVITY.end} 前到店，${isProj(bonus) ? '服务项目请提前联系门店预约。' : '商品到店自提。'}`
      ] : notesOf(act);
      $('ruList').innerHTML = rules.map(note => '<li>' + esc(note) + '</li>').join('');
      open($('rulesSheet'));
      break;
    }
    case 'rulesClose': close($('rulesSheet')); break;
    case 'openShare': renderShare(act); open($('shareSheet')); break;
    case 'shareAddon': shareAddon(); break;
    case 'shareClose': close($('shareSheet')); break;
    case 'shareWx': close($('shareSheet')); setTimeout(() => toast('活动链接已复制，去微信粘贴给好友'), 260); break;
    case 'shareMoments': close($('shareSheet')); setTimeout(() => toast('已生成朋友圈分享卡片'), 260); break;
    case 'shareQr': close($('shareSheet')); setTimeout(() => {
      if (window.ActivityLink) window.ActivityLink.open('points');
      else { $('qrBox').innerHTML = qrSvg(); open($('qrSheet')); }
    }, 280); break;
    case 'qrClose': close($('qrSheet')); break;
    case 'saveQr': close($('qrSheet')); setTimeout(() => toast('二维码已保存到相册'), 260); break;
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches && e.target.matches('.wxa')) { e.target.click(); return; }
  if (e.key !== 'Escape' || addonSheet.open) return;
  const top = [...document.querySelectorAll('.ovl:not([hidden])')].pop();
  if (top){ const m = top.querySelector('.mask[data-cl]'); if (m) m.click(); }
});
/* 列表上「加购好礼」勾选：记在本机 */
screens.addEventListener('change', e => {
  const id = e.target.dataset && e.target.dataset.want; if (!id) return;
  state.bonusOff = Object.assign({}, state.bonusOff, { [id]:!e.target.checked }); save();
});
$('staffList').addEventListener('click', e => { const it = e.target.closest('.st-it'); if (!it) return; state.staff = it.dataset.staff; save(); renderCode(); });
$('lgName').addEventListener('input', function(){ state.name = this.value.trim(); updateLoginBtn(); });
$('lgReal').addEventListener('input', function(){ state.realName = this.value.trim(); updateLoginBtn(); });
screens.addEventListener('input', e => {
  if (e.target.id === 'pfCompany') setChk('pfChkCompany', e.target.value.trim() === profOrig.company);
  if (e.target.id === 'pfAddrTxt'){ state.address = e.target.value.trim(); setChk('pfChkAddr', state.address === profOrig.address); }
});
screens.addEventListener('click', e => { const tx = e.target.closest('#pfAddrTxt'); if (tx && tx.hasAttribute('readonly')) openAddr(); });

/* ================= 演示面板：四个体验流程 + 直接打开某个礼品 + 恢复演示积分 ================= */
const OLD = { loc:false, login:true, phone:'138****6620', name:'啦啦啦', realName:'林小满', gender:'女', avatar:'wx', profile:true, memberYears:3, company:'妮采会员中心',
  address:'广东省广州市白云区谢家庄和邱七巷 12 号', birth:'1992-05-20', birthCal:'solar' };
const FLOWS = [
  ['new', '新客体验流程', '未登录：定位授权 → 手机号授权 → 头像昵称 → 选择店员 → 填写资料 → 确认兑换', {}],
  ['senior', '老客体验流程', '资料齐全：选择店员后直接确认兑换', OLD],
  ['zombie', '僵尸粉体验流程', '3 年未活跃：填写资料时逐项核对手机号、单位、地址', Object.assign({}, OLD, { zombie:true, phone:'139****2048', company:'白云区第三小学', address:'广东省广州市白云区 机场路 1288 号 3 栋 602' })],
  ['short', '积分不足体验流程', '可用积分按 120 算：点「立即兑换」提示还差多少积分', Object.assign({}, OLD, { short:true })]
];
const demoModes = $('dmRedeemModes');
demoModes.innerHTML = D.DEMO_MODES.map(([id, title, desc]) => `<button type="button" class="dm-act" data-redeem-mode="${id}"><span><b>${title}</b><small>${desc}</small></span></button>`).join('');
demoModes.addEventListener('click', e => {
  const button = e.target.closest('[data-redeem-mode]');
  if (!button) return;
  const mode = button.dataset.redeemMode;
  try { localStorage.setItem(D.DEMO_MODE_KEY, mode); }
  catch (err) { toast('无法保存体验流程，请检查浏览器存储'); return; }
  demoMode = mode;
  redemptionRules = D.demoRules(mode);
  checkoutAttempt++;
  document.querySelectorAll('.ovl:not([hidden])').forEach(overlay => { overlay.hidden = true; });
  catalogReturn = addonView = addonReturn = null;
  state.addonId = '';
  closeDemo();
  useAct(act.id, 0);
  toast('全场已切换：' + button.querySelector('b').textContent);
});
$('dmFlows').innerHTML = FLOWS.map(f => `<button type="button" class="dm-act dm-flow" data-flow="${f[0]}"><span><b>${f[1]}</b><small>${f[2]}</small></span></button>`).join('');
$('dmKinds').innerHTML = D.CATALOG.map(g => `<button type="button" data-gift="${g.id}">${esc(g.name)}</button>`).join('');
function syncDemo(){
  demoModes.querySelectorAll('[data-redeem-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.redeemMode === demoMode));
  document.querySelectorAll('.dm-flow').forEach(b => b.setAttribute('aria-pressed', b.dataset.flow === state.flow));
  document.querySelectorAll('#dmKinds [data-gift]').forEach(b => b.setAttribute('aria-pressed', b.dataset.gift === state.gift));
}
function startDemoFlow(id, msg, step){
  const f = FLOWS.find(x => x[0] === id) || FLOWS[0];
  const keep = { wxAddrs:state.wxAddrs, gift:state.gift || 'mask' };
  document.querySelectorAll('.ovl:not([hidden])').forEach(o => { o.hidden = true; });
  checkoutAttempt++;
  catalogReturn = addonView = addonReturn = null;
  state = Object.assign({}, DEFAULT, f[3], { flow:f[0] }, keep);
  save(); closeDemo(); useAct(act.id, step || 0);
  toast(msg || '已切换：' + f[1]);
}
$('dmKinds').addEventListener('click', e => { const b = e.target.closest('[data-gift]'); if (!b) return; state.gift = b.dataset.gift; startDemoFlow(state.flow, '已打开：' + giftOf(state.gift).name, 1); });
$('dmLedger').addEventListener('click', e => {
  if (!e.target.closest('[data-ledger]')) return;
  checkoutAttempt++;
  document.querySelectorAll('.ovl:not([hidden])').forEach(o => { o.hidden = true; });
  try { D.write(localStorage, D.clone(D.INITIAL)); } catch (_) {}
  state.orderNo = ''; save(); closeDemo(); useAct(act.id, 0); toast('积分和兑换记录已恢复初始');
});
$('dmFlows').addEventListener('click', e => { const b = e.target.closest('[data-flow]'); if (b) startDemoFlow(b.dataset.flow); });
$('dmSplash').addEventListener('click', () => { closeDemo(); if (cur !== 0) go(0); setTimeout(openSplash, 260); });
function openDemo(){ $('demo').classList.add('open'); $('dmScrim').hidden = false; $('dmFab').setAttribute('aria-expanded', 'true'); }
function closeDemo(){ $('demo').classList.remove('open'); $('dmScrim').hidden = true; $('dmFab').setAttribute('aria-expanded', 'false'); }
$('dmFab').onclick = openDemo; $('dmClose').onclick = closeDemo; $('dmScrim').onclick = closeDemo;

/* ================= 门店弹窗内容 ================= */
$('sdName').textContent = SHOP.name + ' · ' + SHOP.branch;
$('sdRows').innerHTML = [['地址', SHOP.full], ['联系人', SHOP.contact + ' · 店长'], ['营业时间', SHOP.hours], ['电话', SHOP.phoneShow], ['交通', SHOP.traffic]].map(r => '<p><span>' + r[0] + '</span><b>' + r[1] + '</b></p>').join('');

/* ================= 首页分档导航：滚到哪一档就点亮哪一档 ================= */
let spyLock = 0;
const topBar = phone.querySelector('.top');
const catalogScroller = () => window.innerWidth >= 880 ? phone : document.scrollingElement;
function backToCatalog(){
  const previous = catalogReturn;
  catalogReturn = null;
  go(0);
  if (!previous) return;
  catalogScroller().scrollTop = previous.top;
  const buttonClass = previous.primary ? 'ic-main' : 'ic-buy';
  screens.querySelector(`.scr.on .${buttonClass}[data-gift="${CSS.escape(previous.gift)}"]`)?.focus({ preventScroll:true });
  requestAnimationFrame(spy);
}
function markTier(nav, on){
  nav.querySelectorAll('button').forEach(b => b.setAttribute('aria-current', String(b.dataset.tier === on)));
}
function applyCatalogFilter(tab){
  const home = screens.querySelector('.scr.on[data-step="0"]');
  if (!home) return;
  catalogType = tab;
  home.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tab === tab)));
  const nav = home.querySelector('.rd-ladder');
  let shown = 0;
  home.querySelectorAll('.rd-tier').forEach(section => {
    let count = 0;
    section.querySelectorAll('.item-card').forEach(card => {
      card.hidden = tab !== 'all' && tab !== card.dataset.kind;
      if (!card.hidden) count++;
    });
    const tierButton = nav.querySelector(`[data-tier="${section.dataset.tier}"]`);
    section.hidden = tierButton.hidden = count === 0;
    tierButton.setAttribute('aria-label', section.dataset.tier + ' 积分起，' + count + ' 款');
    if (count) shown++;
  });
  nav.parentElement.hidden = shown === 0;
  nav.style.setProperty('--tiers', shown);
  const empty = home.querySelector('.rd-empty');
  empty.hidden = shown !== 0;
  empty.querySelector('span').textContent = tab === 'all' ? '兑换内容' : CATALOG_TYPES[tab];
  markTier(nav, nav.querySelector('button:not([hidden])')?.dataset.tier);
  spyLock = 0;
}
function scrollCatalog(target, topGap = 0, behavior = 'instant'){
  const sc = catalogScroller();
  const y = sc.scrollTop + target.getBoundingClientRect().top - topBar.getBoundingClientRect().bottom - topGap;
  sc.scrollTo({ top:Math.max(0, y), behavior });
}
function goToTier(button){
  const section = $('tier' + button.dataset.tier);
  if (!section || section.hidden) return;
  markTier(button.parentNode, button.dataset.tier);
  button.focus({ preventScroll:true });
  spyLock = Date.now() + 900;
  scrollCatalog(section, button.closest('.rd-filters').offsetHeight + 8, RM ? 'instant' : 'smooth');
}
function spy(){
  if (cur !== 0 || Date.now() < spyLock) return;
  const nav = screens.querySelector('.scr.on .rd-tier-nav:not([hidden]) .rd-ladder'); if (!nav) return;
  const line = nav.getBoundingClientRect().bottom + 28;
  const secs = [...screens.querySelectorAll('.scr.on .rd-tier:not([hidden])')];
  let on = null;
  secs.forEach(sec => { if (sec.getBoundingClientRect().top <= line) on = sec.dataset.tier; });
  /* 滚到底了：最后几档顶不到导航下面，就亮屏幕里能看到的最后一档 */
  const sc = catalogScroller();
  if (sc && sc.scrollTop > 0 && sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 4){
    const visibleBottom = sc === phone ? phone.getBoundingClientRect().bottom : innerHeight;
    secs.forEach(sec => { if (sec.getBoundingClientRect().top < visibleBottom - 120) on = sec.dataset.tier; });
  }
  if (on == null && secs[0]) on = secs[0].dataset.tier;
  markTier(nav, on);
}
let spyRaf = 0;
const onScroll = () => { if (!spyRaf) spyRaf = requestAnimationFrame(() => { spyRaf = 0; spy(); }); };
window.addEventListener('scroll', onScroll, { passive:true });
phone.addEventListener('scroll', onScroll, { passive:true });

/* ================= 开场惊喜（客户：一进来就要有个弹窗，有惊喜感、仪式感）
   礼盒摇一摇 → 点「拆」→ 盖子飞走、彩纸炸开 → 亮出本期最划算的加价换购（「再加 ¥2 拿走价值 ¥298 的精华」），下面一排四档阶梯 ================= */
/** 本期主推：还有库存的积分礼品，优先展示当前能兑、零售价较高的商品。 */
function bestDeal(p){
  if (actReason()) return null;
  const rows = D.CATALOG.filter(g => !isProj(g)).map(g => Object.assign({ g }, statusOf(g.id, p))).filter(r => r.stock > 0);
  const rank = r => r.reason === '已达兑换上限' ? 2 : r.reason === '积分不足' ? 1 : 0;
  return rows.sort((a, b) => rank(a) - rank(b) || b.g.worth - a.g.worth).map(r => r.g)[0] || null;
}
function splashHTML(){
  const p = book(), deal = bestDeal(p); if (!deal) return '';
  /* 下面一排四档：每档放一款，主推那一档放主推款。 */
  const reps = TIERS.map(min => {
    const list = D.CATALOG.filter(g => tierOf(g) === min);
    return [min, list.includes(deal) ? deal : list.find(g => !isProj(g)) || list[0]];
  }).filter(x => x[1]);
  const gap = deal.cost - p.balance, more = D.CATALOG.length;
  const cash = D.redemptionRule(deal.id, redemptionRules).cash;
  return `<div class="mask sp-mask" data-cl="spClose"></div>
  <div class="sp-stage" role="dialog" aria-modal="true" aria-labelledby="spT">
    ${MemberSurprise.box('你有一份积分惊喜')}
    <div class="sp-card">
      <span class="sp-prod"><i></i>${photo(deal.img || deal.id)}</span>
      <span class="sp-ribbon">本期惊喜 · 积分好礼</span>
      <p class="sp-l1">${cash ? '兑换需' : '只要'}<b class="money">${deal.cost}</b>积分</p>
      <p class="sp-l2">拿走价值 <em>¥${deal.worth}</em> 的${esc(deal.name)}</p>
      <p class="sp-l3">${cash ? '另付 ¥' + cash + ' · ' : ''}${gap > 0 ? `你有 ${p.balance} 积分，再攒 ${gap} 积分就能换` : `你有 ${p.balance} 积分，现在就能换`}</p>
      <div class="sp-ladder">${reps.map(([min, g]) => `<button type="button" class="${g.id === deal.id ? 'on' : ''}" data-cl="spPick" data-gift="${g.id}">${giftPic(g)}<b>${min}+<i>积分</i></b><small>值¥${g.worth}</small></button>`).join('')}</div>
      <button type="button" class="sp-go" data-cl="spPick" data-gift="${deal.id}">马上去换 ›</button>
      <button type="button" class="sp-all" data-cl="spAll"><span class="sp-all-pics">${D.CATALOG.filter(g => g !== deal && !isProj(g)).slice(0, 3).map(g => photo(g.img || g.id)).join('')}</span><span class="sp-all-t">逛逛全部 <b>${more}</b> 款积分好礼</span><i aria-hidden="true">›</i></button>
    </div>
    <div class="sp-confetti" aria-hidden="true"></div>
  </div>
  <button type="button" class="sp-x" data-cl="spClose" aria-label="关闭">×</button>`;
}
function openSplash(){
  const box = $('splash'), h = splashHTML(); if (!box || !h) return;
  box.innerHTML = h; box.classList.remove('is-open');
  box.hidden = false;
  box.querySelector('.sp-hi').focus({ preventScroll:true });
}
function splashOpen(){
  const box = $('splash'); if (!box || box.classList.contains('is-open')) return;
  box.classList.add('is-open');
  box.querySelector('.sp-trigger').disabled = true;
  if (RM) return;
  seed = Date.now() % 9973 + 1; let h = '';
  const C = ['var(--acc2)', '#ffffff', 'var(--surf2)', 'color-mix(in srgb,var(--acc2) 50%,#fff)'];   // 彩纸也用主题色
  for (let k = 0; k < 44; k++){
    const w = 5 + rnd() * 6, dx = (rnd() * 340 - 170).toFixed(0), dy = (-80 - rnd() * 200).toFixed(0), r = (rnd() * 900 - 450).toFixed(0);
    h += `<i style="width:${w.toFixed(0)}px;height:${(w * (k % 3 ? 1.5 : 1)).toFixed(0)}px;background:${C[k % C.length]};--dx:${dx}px;--dy:${dy}px;--r:${r}deg;animation-delay:${(.25 + rnd() * .2).toFixed(2)}s;border-radius:${k % 3 ? 2 : 50}px"></i>`;
  }
  box.querySelector('.sp-confetti').innerHTML = h;
}

/* ================= 打开方式：redeem.html 是活动首页；?gift=礼品 直接打开礼品详情；?demo=ended 演示活动已结束 ================= */
function useAct(id, step){
  const record = step === 5 ? curRec() : null;
  const addon = D.addonsFor(state.gift, redemptionRules).find(bonus => bonus.id === state.addonId);
  act = giftItem(state.gift, record ? record.addon : addon);
  if (record) act.cash = record.cash || 0;
  device.className = 'sk-' + act.id;
  document.body.style.setProperty('--skin-bg', act.top);
  document.body.style.setProperty('--skin-top', act.top);
  screens.innerHTML = screensHTML(act);
  $('ruList').innerHTML = notesOf(act).map(n => '<li>' + n + '</li>').join('');
  go(step || 0);
}
/* 会员中心另一个标签页里兑换 / 核销后，这里的积分和记录跟着更新 */
window.addEventListener('storage', e => {
  const rulesChanged = e.key === D.DEMO_MODE_KEY || e.key === null;
  if (rulesChanged){
    demoMode = D.readDemoMode(localStorage);
    redemptionRules = D.demoRules(demoMode);
    syncDemo();
    if (addonSheet.open) addonSheet.close();
  }
  if ((rulesChanged || e.key === D.STORAGE_KEY) && [0, 1, 5, 9].includes(cur)) go(cur);
});
const urlParams = new URLSearchParams(location.search);
const linkedGift = D.GIFTS.find(g => g.id === urlParams.get('gift'));
const linkedAddon = D.addonOf(urlParams.get('extra'));
const linkedVoucher = urlParams.get('bonus');
state.addonId = '';
if (linkedGift){ state.gift = linkedGift.replacement || linkedGift.id; state.staff = ''; }
if (linkedAddon && !linkedGift) state.gift = linkedAddon.giftId;
if (linkedVoucher || urlParams.has('extra')) addonView = { id:urlParams.get('extra'), no:linkedVoucher };
useAct(window.STYLE_ID || 'mist', addonView ? 9 : linkedGift ? 1 : 0);
if (!addonView && !linkedGift && !actReason()) setTimeout(openSplash, 380);
})();
