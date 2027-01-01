/* 集逍会员 · 预售活动：由 nicai-activities 构建后拆分，请勿手工逐行合并大段修改 */
(() => {
'use strict';
/* ================= 配置 ================= */
const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const STORE_KEY = 'nicai_special_flow_v1';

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
const specialNotesOf = a => [`活动时间：${a.period}，名额有限，售完即止`, '每位会员限购 1 份，同一手机号视为同一会员', '付款后由门店审核，审核结果同步至「我的特价记录」',
  '审核未通过将原路全额退款', '审核通过后到店报手机号，由接待店员核销领取', '本活动不与门店其他优惠同享，最终解释权归妮采所有'];

/* ================= 绘图工具 ================= */
let gid = 0;
const nid = p => p + (++gid);
function tone(hex, amt){
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255];
  return '#' + c.map(v => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)))).map(v => v.toString(16).padStart(2, '0')).join('');
}
const LG = (id, stops, x2, y2) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2 == null ? 1 : x2}" y2="${y2 == null ? 0 : y2}">${stops.map(s => `<stop offset="${s[0]}" stop-color="${s[1]}"${s[2] != null ? ` stop-opacity="${s[2]}"` : ''}/>`).join('')}</linearGradient>`;
const SHEEN = id => LG(id, [[0, '#fff', 0], [.5, '#fff', .75], [1, '#fff', 0]]);
// 雾白组合保留 SVG 内部静态材质反光，移除横穿产品的动画扫光层。
const sheenRect = () => '';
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
const prodOf = S => DRAW[S.draw](S.P);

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
DRAW.bowl = bowl; DRAW.device = beautyDevice;

const KINDS = {
  goods:   { label:'产品特价', tagPending:'待核销', tagDone:'已核销', secPic:'产品图片', secStore:'到店领取',
             tip:'到店报手机号，由接待店员核销领取' },
  service: { label:'服务项目特价', tagPending:'待使用', tagDone:'已用完', secPic:'项目图片', secStore:'服务门店',
             tip:'到店报手机号，由接待店员为你服务并按次核销',
             draw:'bowl', item:'焕亮净肤管理', spec:'服务项目 · 5 次 · 60 分钟/次', desc:'深层清洁 + 焕亮导入，改善暗沉粗糙',
             origin:680, special:520, left:12, total:30, times:5, minutes:60, interval:3, valid:90,
             chips:['5 次', '60 分钟/次', '间隔 3 天', '90 天有效'], word:'FACIAL', metaL:'5 TIMES', metaR:'60 MIN',
             gallery: S => [bowl(S.P), towel(S.P), swatchSvg(S.P, S.P.a2 || S.P.shade)] },
  tech:    { label:'技术项目特价', tagPending:'待服务', tagDone:'已完成', secPic:'项目图片', secStore:'服务门店',
             tip:'技术项目请提前一天预约，到店由接待店员为你服务',
             draw:'device', item:'面部紧致护理', spec:'技术项目 · 单次操作 90 分钟', desc:'射频紧致提拉，请提前一天预约',
             origin:398, special:238, left:8, total:20, minutes:90,
             chips:['单次 90 分钟', '需提前预约', '限购 1 份'], word:'LIFTING', metaL:'90 MIN', metaR:'ONE SESSION',
             gallery: S => [beautyDevice(S.P), towel(S.P), swatchSvg(S.P, S.P.a2 || S.P.shade)] }
};
function withKind(S, kind){
  const k = KINDS[kind] ? kind : 'goods', K = KINDS[k];
  const o = Object.assign({}, S, K, { kind:k, kindLabel:K.label });
  if (k === 'goods'){ o.chips = S.chips || S.spec.split(' · '); o.gallery = S.gallery; o.draw = S.draw; o.left = ACTIVITY.stock.left; o.total = ACTIVITY.stock.total; }
  o.period = ACTIVITY.period; o.campaign = ACTIVITY.name;
  return o;
}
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
function storeCard(S, title){
  return `<section class="card store rise"><h3 class="sec-h">${title}</h3>
      <div class="st-main"><span class="st-pic">${shopScene(S)}</span><div class="st-info"><b>${SHOP.name}<em class="open">营业中</em></b>
        <p>${IC.phone}<span>${SHOP.contact} · ${SHOP.phone}</span></p><p>${IC.pin}<span>${SHOP.region}<br>${SHOP.street}</span></p></div></div>
      <div class="st-acts"><button type="button" class="sa sa-share" data-cl="openShare">${IC.share}分享好友</button><button type="button" class="sa sa-nav" data-cl="navShop">${IC.nav}导航到店</button></div></section>`;
}
/* 价格规则对齐商户端：每项独立零售价，方案总预售价是本次实际付款金额。 */
const CAMPAIGN = { name:'十周年 · 美好预售', shareTitle:'集逍美妆十周年预售', intro:'把日常护理，留给更从容的自己。', start:'2026-12-04', pickup:'2026-12-04', end:'2027-01-03', reward:2 };
const ITEMS = {
  care:{id:'care',name:'面部护理套组',brand:'自然堂',logo:'CHANDO',brandNote:'正品保障',size:'30ml 精华 + 体验装',effect:'日常补水 · 舒缓修护',kind:'goods',draw:'dropper',retail:98,qty:1,stock:298,spec:'日常补水 · 30ml + 体验装'},
  blush:{id:'blush',name:'依琳娜胭脂',brand:'依琳娜',logo:'ELINA',brandNote:'正品保障',size:'单色 4.5g',effect:'细腻柔雾 · 自然提气色',kind:'goods',draw:'cushion',retail:553,qty:1,stock:298,spec:'细腻柔雾 · 自然提气色'},
  facial:{id:'facial',name:'焕亮净肤管理',kind:'service',draw:'bowl',retail:680,qty:1,times:5,minutes:60,interval:3,valid:90,spec:'5 次 · 60 分钟/次 · 间隔 3 天'},
  lifting:{id:'lifting',name:'面部紧致护理',kind:'tech',draw:'device',retail:398,qty:1,minutes:90,spec:'技术项目 · 单次操作 90 分钟'}
};
const PLANS = {
  products:{id:'products',label:'产品 + 服务预售',name:'日常好物双享礼',word:'日常仪式感',desc:'两件日常好物，搭配到店净肤护理。',items:['care','blush','facial'],price:1.88,remaining:298,sold:200},
  projects:{id:'projects',label:'项目组合预售',name:'焕亮紧致护理组合',word:'焕亮紧致',desc:'从净透到紧致，预约属于你的护理时光。',items:['facial','lifting'],price:520,remaining:30,sold:18},
  mixed:{id:'mixed',label:'产品 + 项目预售',name:'全效焕新四重礼',word:'全效焕新',desc:'两件日常好物，搭配两项到店护理。',items:['care','blush','facial','lifting'],price:598,remaining:28,sold:36},
  service:{id:'service',label:'服务预售',name:ITEMS.facial.name+' · '+ITEMS.facial.times+' 次卡',word:'净肤时光',desc:'提前预订，到店按次护理。',items:['facial'],price:399,remaining:18,sold:8},
  goods:{id:'goods',label:'产品预售',name:'日常好物两件套',word:'日常好物',desc:'两件日常好物，预付后到店自提。',items:['care','blush'],price:199,remaining:60,sold:42},
  tech:{id:'tech',label:'技术项目预售',name:ITEMS.lifting.name+' · 单次',word:'紧致提升',desc:'技术项目单次体验，请提前一天预约。',items:['lifting'],price:198,remaining:20,sold:12}
};
const dateText=s=>s.replace(/-/g,'.');
const typeName=i=>({goods:'产品',service:'服务项目',tech:'技术项目'})[i.kind];
function getPlan(id){
 const p=PLANS[id]||PLANS.mixed, orders=state.orders||{},active=Object.values(orders).filter(o=>o.paid&&o.audit!=='refunded'),snap=orders[p.id]&&orders[p.id].snapshot;
 const INFO=['brand','logo','brandNote','size','effect'],withInfo=c=>{const b=ITEMS[c.id]||{};INFO.forEach(k=>{if(b[k]!=null)c[k]=b[k];});return c;};
 const contents=snap?JSON.parse(JSON.stringify(snap.contents)).map(withInfo):p.items.map(id=>({...ITEMS[id]}));
 const occupied=i=>active.reduce((n,o)=>n+((o.snapshot&&o.snapshot.contents)||[]).filter(x=>x.id===i.id).reduce((m,x)=>m+x.qty,0),0);
 const used=orders[p.id]&&orders[p.id].audit!=='refunded'?1:0;
 return {...STYLES.mist,...p, id:'mist', planId:p.id, item:snap?snap.name:p.name, contents, origin:snap?snap.origin:contents.reduce((n,i)=>n+i.retail*i.qty,0), special:snap?snap.price:p.price, kind:'bundle', rich:false,
   left:Math.max(0,Math.min(p.remaining-used,...contents.filter(i=>i.kind==='goods').map(i=>Math.floor((ITEMS[i.id].stock-occupied(i))/i.qty)))), total:p.remaining+p.sold,sold:p.sold+used,
   count:contents.reduce((n,i)=>n+i.qty,0),spec:planSummary(contents),deadline:dateText(CAMPAIGN.end),period:dateText(CAMPAIGN.start)+' — '+dateText(CAMPAIGN.end), campaign:CAMPAIGN.name};
}
function planSummary(items){const goods=items.filter(i=>i.kind==='goods').reduce((n,i)=>n+i.qty,0),projects=items.filter(i=>i.kind!=='goods').reduce((n,i)=>n+i.qty,0);return [goods?goods+' 件产品':'',projects?projects+' 项护理':''].filter(Boolean).join(' + ');}
const storeImage=src=>`<img style="width:100%;height:100%;object-fit:cover" src="${src}" alt="">`;
function itemArt(i,S){return i.images?.length?storeImage(i.images[0]):DRAW[i.draw](S.P);}
function bundleArt(S){return `<div class="bundle-art" data-count="${S.contents.length}" aria-hidden="true"><div class="bundle-orbit"></div><div class="bundle-stage"></div>${S.contents.map((i,k)=>`<span class="bundle-object o${k}" style="--i:${k};--n:${S.contents.length}">${itemArt(i,S)}</span>`).join('')}<span class="bundle-seal">NICAI<br><small>MEMBER EXCLUSIVE</small></span></div>`;}
function contentsRows(S){
 return S.contents.map(i=>`
   <button type="button" class="bundle-line bundle-detail-link" data-cl="openPlanDetails" data-item="${i.id}" data-group="${i.kind==='goods'?'goods':'project'}" aria-label="查看${esc(i.name)}详情">
     <span class="bl-pic" aria-hidden="true">${itemArt(i,S)}</span>
     <span class="bl-copy"><span class="bl-kind">${typeName(i)}${i.brand?' · '+esc(i.brand):''}</span><strong>${esc(i.name)}</strong><span class="bl-desc">${esc(i.spec)}${i.kind==='service'?' · '+i.valid+' 天有效':''}</span></span>
     <span class="bl-price"><b class="money">${money(i.retail)}</b><small>零售价 × ${i.qty}</small><em class="bl-more">详情<i aria-hidden="true"></i></em></span>
   </button>`).join('');
}
function dayTime(s){return new Date(s.replace(/\./g,'/')+' 00:00:00').getTime();}
function phase(){
 if(state.phase&&state.phase!=='auto')return state.phase;
 const now=Date.now(),start=dayTime(CAMPAIGN.start),pickup=dayTime(CAMPAIGN.pickup),end=dayTime(CAMPAIGN.end)+86400000;
 if(!(start<=pickup&&pickup<end))throw new Error('预售时间配置顺序不正确');
 return now>=end?'ended':now<pickup?'waiting':'live';
}
function saleCondition(){if(phase()==='upcoming')return 'upcoming';if(phase()==='ended')return 'ended';if(state.soldout||act.left<=0)return 'soldout';return 'live';}
function orderEndDate(){return state.paid&&state.snapshot?state.snapshot.end:CAMPAIGN.end;}
function pickupDate(){if(state.phase!=='waiting')return state.paid&&state.snapshot?state.snapshot.pickup:CAMPAIGN.pickup;const d=new Date(dayTime(orderEndDate())-7*86400000);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function orderExpired(){return state.phase==='ended'||(state.phase!=='live'&&Date.now()>=dayTime(orderEndDate())+86400000);}
function allowPickup(){if(['waiting','upcoming','ended'].includes(state.phase))return false;return state.phase==='live'||(Date.now()>=dayTime(pickupDate())&&Date.now()<dayTime(orderEndDate())+86400000);}
const notesOf=S=>[
 `预售开始：${dateText(CAMPAIGN.start)}；领取开始：${dateText(pickupDate())}；活动结束：${dateText(CAMPAIGN.end)}。`,
 `本方案包含${planSummary(S.contents)}，零售价总计 ${money(S.origin)}，组合总预付价 ${money(S.special)}。`,
 '组合统一下单付款，各项零售价仅用于展示组合内容价值，不单独收款。预售价格为会员本次实际付款金额。',
 '同一会员每个方案限购 1 份。所选接待店员由会员本人选择，不默认分配。',
 '付款后由门店审核，审核未通过将按实付金额原路退款。领取开始且审核通过后，凭订单到店领取或预约服务。',
 '商品按件核销，服务项目按次数、时长、间隔及有效期执行，技术项目按次核销。请在截止日期前使用。'
];
function profileHTML(S){const shine='';const P=()=>DRAW.dropper(S.P);return `  <section class="scr" data-step="6">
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
    <div class="card msum rise"><div class="pic">${P()}</div><div style="min-width:0"><b>${esc(S.item)}</b><small>接待店员 <span id="pfStaff">—</span></small></div><span class="off"><small>已省</small><b class="money">${money(S.origin - S.special)}</b></span></div>
    <div class="dock"><div class="dk-price"><small>应付</small><b class="money">${money(S.special)}</b></div><button type="button" class="dk-btn${shine}" data-cl="profDone">提交并付款</button></div>
  </section>

`;}
function addressHTML(){return `  <section class="scr" data-step="7"><div class="wxp wx" id="wxAddrPage">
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
  </div></section>`;}
const ICON={home:IC.home||'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 11l9-8 9 8M6 9v11h12V9"/></svg>'};
const stepper=on=>`<ol class="steps">${['选择店员','填写资料','付款'].map((t,k)=>`<li class="${k+1<on?'done':k+1===on?'on':''}">${t}</li>`).join('')}</ol>`;
function bundleMini(S,extra=''){return `<div class="bundle-mini"><div class="bm-art">${bundleArt(S)}</div><div><h3>${esc(S.item)}</h3><p>${S.spec}</p></div>${extra}</div>`;}
function timeline(S){return `<div class="presale-timeline"><div><i></i><small>预售开始</small><b>${dateText(CAMPAIGN.start)}</b></div><div><i></i><small>领取开始</small><b>${dateText(pickupDate())}</b></div><div><i></i><small>活动结束</small><b>${dateText(CAMPAIGN.end)}</b></div></div>`;}
/* 项目信息卡（特价 / 预售共用）：数字条突出次数、时长、间隔、有效期；下方为收费价格、截止日期和使用说明，字段与商户端「项目编辑」一致 */
const TERMS_INFO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/></svg>';
function termsCard(o){
  const stats = o.stats || [], rows = o.rows || [];
  return `<section class="card terms${o.cls ? ' ' + o.cls : ''}" aria-labelledby="${o.id}">
    ${o.head || `<div class="terms-h"><h3 id="${o.id}">${o.title}</h3>${o.type ? `<em>${o.type}</em>` : ''}</div>`}
    ${stats.length ? `<div class="terms-stats" style="--n:${stats.length}">${stats.map(([n, u, l]) => `<div><b>${n}${u ? `<small>${u}</small>` : ''}</b><span>${l}</span></div>`).join('')}</div>` : ''}
    ${rows.length ? `<dl class="terms-rows">${rows.map(([l, v, hi]) => `<div><dt>${l}</dt><dd${hi ? ' class="hi"' : ''}>${v}</dd></div>`).join('')}</dl>` : ''}
    ${o.note ? `<p class="terms-note">${TERMS_INFO}<span>${o.note}</span></p>` : ''}
  </section>`;
}
function itemDetails(item, plan){
  const id = 'itm_' + item.id;
  const head = `<div class="plan-item-heading"><span class="bl-pic" aria-hidden="true">${itemArt(item, plan)}</span><div><span class="bl-kind">${typeName(item)}${item.brand ? ' · ' + esc(item.brand) : ''}</span><h3 id="${id}">${esc(item.name)}</h3></div></div>`;
  let o;
  if (item.kind === 'service') o = {
    stats:[[item.times * item.qty, '次', '服务次数'], [item.minutes, '分钟', '单次时长'], item.interval ? [item.interval, '天', '至少间隔'] : ['不限', '', '服务间隔'], [item.valid, '天', '有效时长']],
    rows:[['项目收费价格', money(item.retail) + ' / 套']],
    note:'有效期自付款日起算，与活动截止日期以较早者为准。'
  };
  else if (item.kind === 'tech') o = {
    stats:[[item.qty, '次', '包含次数'], [item.minutes, '分钟', '单次操作'], [1, '天', '提前预约']],
    rows:[['项目收费价格', money(item.retail) + ' / 次']],
    note:'请至少提前一天预约，到店由接待店员为你服务。'
  };
  else o = { rows:[['品牌', esc(item.brand || '—')], ['单品零售价', money(item.retail)], ['商品信息', esc(item.spec)], ['包含数量', item.qty + ' 件']] };
  return termsCard(Object.assign({ id, head, cls:'plan-item-detail' }, o));
}

function planDetailsHTML(plan, items){
  const needsBooking = items.some(item => item.kind !== 'goods');
  return `<div class="card plan-detail-intro">
    <span class="bl-kind">${esc(plan.label)}</span><h2 id="planDetailsTitle" tabindex="-1">${esc(plan.item)}</h2>
    <div><span>方案零售价</span><b class="money">${money(plan.origin)}</b><span>方案总预付价</span><strong class="money">${money(plan.special)}</strong></div>
  </div>
  ${items.map(item => itemDetails(item, plan)).join('')}
  <section class="card schedule-card"><h3 class="sec-h">预售与领取时间</h3>${timeline(plan)}
    <p class="schedule-note">领取开始且门店审核通过后，${needsBooking ? '请提前预约到店，并在截止日期前完成服务。' : '请在截止日期前到店领取。'}</p>
  </section>`;
}
const planGroup = p => { const ks = p.items.map(id => ITEMS[id].kind); return ks.every(k => k === 'goods') ? 'goods' : ks.every(k => k !== 'goods') ? 'project' : 'combo'; };
function campaignHTML(S){
  const plans = Object.values(PLANS), low = Math.min.apply(null, plans.map(p => p.price));
  const ORDER = ['tech', 'service', 'goods'], NAME = { tech:'技术项目', service:'服务项目', goods:'预售产品' };
  const kindsOf = p => ORDER.filter(k => p.items.some(id => ITEMS[id].kind === k));
  const cnt = k => plans.filter(p => kindsOf(p).includes(k)).length;
  return `<section class="scr" data-step="0">
  <div class="act-hero rise">
    <div class="act-top"><span class="act-tag">多类型预售</span><span class="act-live" id="actLive">预售进行中</span><button type="button" class="rule-link" data-cl="openRules">预售须知 ›</button></div>
    <h2 class="act-name">十周年 · 美好预售</h2>
    <p class="act-desc">${CAMPAIGN.intro}</p>
    <div class="cd" role="timer" aria-live="off">
      <div class="cd-bg" aria-hidden="true">${bundleArt(getPlan('mixed'))}</div>
      <div class="cd-in">
        <p class="cd-k"><span class="cd-label">距活动结束</span></p>
        <div class="cd-row"><span class="cd-u"><b data-u="d">00</b><small>天</small></span><span class="cd-u"><b data-u="h">00</b><small>时</small></span><i>:</i><span class="cd-u"><b data-u="m">00</b><small>分</small></span><i>:</i><span class="cd-u"><b data-u="s">00</b><small>秒</small></span></div>
        <p class="cd-end"></p>
      </div>
    </div>
    <div class="act-meta"><span><b>${plans.length}</b> 款预售卡</span><span>低至 <b class="money">${money(low)}</b></span></div>
    <p class="act-time">预售时间 ${dateText(CAMPAIGN.start)} - ${dateText(CAMPAIGN.end)}</p>
  </div>
  <div class="act-tabs ac-tabs rise" role="group" aria-label="按类型筛选，可多选">
    <button type="button" class="ac" role="checkbox" aria-checked="true" data-cl="actCheck" data-group="all">全部 ${plans.length}</button>
    ${[['tech', '技术项目'], ['service', '服务项目'], ['goods', '预售产品']].map(([g, l]) => `<button type="button" class="ac" role="checkbox" aria-checked="false" data-cl="actCheck" data-group="${g}" data-name="${l}"><i class="ac-ic" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path class="p" d="M8 3.5v9M3.5 8h9"/><path class="c" d="M3.6 8.4l2.9 2.8 5.9-6.1"/></svg></i>${l}</button>`).join('')}
  </div>
  <div class="act-list">${plans.map(p => { const x = getPlan(p.id); return `
    <article class="item-card rise" data-group="${planGroup(p)}" data-kinds="${kindsOf(p).join(' ')}">
      <button type="button" class="ic-main" data-cl="openPlan" data-plan="${p.id}" aria-label="查看${p.name}">
        <span class="ic-pic">${bundleArt(x)}</span>
        <span class="ic-txt"><em class="ic-tag">${kindsOf(p).map(k => NAME[k]).join(' + ')}</em><b>${p.name}</b><small>${x.spec}</small>
          <span class="ic-price"><b class="money">${money(p.price)}</b><s class="money">${money(x.origin)}</s></span>
          <span class="ic-stock">已售 ${p.sold} 份 · 剩余 ${p.remaining} 份</span></span>
      </button>
      <div class="ic-acts"><button type="button" class="ic-share" data-cl="sharePlan" data-plan="${p.id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5l6 6-6 6"/><path d="M20 11h-8.5C7.4 11 4.5 13.9 4.5 18v1"/></svg><span>转发</span><em class="ic-earn">赚<b>¥${CAMPAIGN.reward}</b></em></button><button type="button" class="ic-buy" data-cl="openPlan" data-plan="${p.id}">去预订 ›</button></div>
    </article>`; }).join('')}
  </div>
  <div class="ac-empty" id="acEmpty" hidden><span class="ae-ic" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="13" width="30" height="24" rx="3"/><path d="M9 20h30M18 13v-3h12v3"/><circle cx="33" cy="33" r="6.5" fill="var(--surf)"/><path d="M37.6 37.6l4 4"/></svg></span><b>暂无符合的预售卡</b><p id="acEmptyTxt"></p><button type="button" class="ae-btn" data-cl="actCheck" data-group="all">查看全部预售卡</button></div>
  ${storeCard(S, '到店领取')}
  <p class="tip">预售开始后可购买，领取开始后按约到店使用</p>
  </section>`;
}
/* 组合内容分类：全部 / 项目 / 商品；只有一项时不显示，数量为 0 的分类置灰 */
function contentTabs(S){
  if (S.contents.length < 2) return '';
  const n = g => S.contents.filter(i => (i.kind === 'goods' ? 'goods' : 'project') === g).length;
  const tab = (k, label, c) => `<button type="button" role="tab" aria-selected="${k === 'all'}" data-cl="ctTab" data-tab="${k}"${c ? '' : ' disabled'}>${label} ${c}</button>`;
  return `<div class="act-tabs ct-tabs" role="tablist" aria-label="组合内容分类">${tab('all', '全部', S.contents.length)}${tab('project', '项目', n('project'))}${tab('goods', '商品', n('goods'))}</div>`;
}
/* 组合内单品详情（与特价「今日特价详情」同一套版式）：大图、名称、标签、零售价、项目条件、图片可放大、门店 */
const ITEM_HERO = i => ({
  care:{ word:'SERUM', l:'30 ML', r:'HYALURONIC' },
  blush:{ word:'BLUSH', l:'SOFT MATTE', r:'ROUGE' },
  facial:{ word:'FACIAL', l:i.times + ' TIMES', r:i.minutes + ' MIN' },
  lifting:{ word:'LIFTING', l:i.minutes + ' MIN', r:'TECH CARE' }
})[i.id] || { word:'NICAI', l:'', r:'' };
function itemGallery(i, P){
  if(i.images?.length)return i.images.map(storeImage);
  const g = { care:() => [dropper(P), boxSvg(P, 'HYALURONIC SERUM'), swatchSvg(P, '#e3cfae')],
    blush:() => [cushion(P), boxSvg(P, 'CREAMY CUSHION'), swatchSvg(P, '#e3b494')],
    facial:() => [bowl(P), towel(P), swatchSvg(P, P.a2 || P.shade)],
    lifting:() => [beautyDevice(P), towel(P), swatchSvg(P, P.a2 || P.shade)] }[i.id];
  return g ? g() : [itemArt(i, { P })];
}
/* 预售产品信息卡：只放品牌和产品本身的信息；领取相关单独放在「领取说明」 */
const PI_SHIELD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5.5c0 4.4-3 8.1-7 9.5-4-1.4-7-5.1-7-9.5V6z"/><path d="M9 12l2.2 2.2L15.5 10"/></svg>';
function productInfo(i, S){
  const head = `<div class="terms-h"><h3 id="itemTerms">产品信息</h3><em>预售产品</em></div>
    <div class="pi-brand"><span class="pi-logo" aria-hidden="true">${esc(i.logo || '')}</span><div class="pi-bt"><small>品牌</small><b>${esc(i.brand || '—')}</b></div><span class="pi-auth">${PI_SHIELD}${esc(i.brandNote || '正品保障')}</span></div>`;
  return termsCard({ id:'itemTerms', head, cls:'pinfo',
    rows:[['规格', esc(i.size || '—')], ['功效', esc(i.effect || '—')], ['单品零售价', money(i.retail)], ['组合内数量', i.qty + ' 件']] });
}
/* 领取说明：怎么领、什么时候领，放在门店卡片前面（先说怎么领，再说去哪领） */
function pickupInfo(i, S){
  const from = pickupDate(), to = orderEndDate();
  const days = Math.max(1, Math.round((dayTime(to) - dayTime(from)) / 86400000) + 1);
  return termsCard({ id:'pickTerms', title:'领取说明', type:'到店自提', cls:'pickup',
    rows:[['领取时间', dateText(from) + ' - ' + dateText(to), 1], ['可领天数', '共 ' + days + ' 天'], ['领取凭证', '预留手机号']],
    note:'预售产品由门店统一备货，门店审核通过且领取开始后即可到店自提。' });
}
function itemPageHTML(i, S){
  const H = ITEM_HERO(i), goods = i.kind === 'goods';
  const enlarge = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="5"/><path d="m14 14 4 4m-8-11v6m-3-3h6"/></svg>';
  const terms = goods ? productInfo(i, S) : termsCard(i.kind === 'service' ? {
    id:'itemTerms', title:'项目信息', type:'服务项目',
    stats:[[i.times * i.qty, '次', '服务次数'], [i.minutes, '分钟', '单次时长'], i.interval ? [i.interval, '天', '至少间隔'] : ['不限', '', '服务间隔'], [i.valid, '天', '有效时长']],
    rows:[['项目收费价格', money(i.retail) + ' / 套'], ['活动截止', dateText(CAMPAIGN.end), 1]],
    note:'有效期自付款日起算，与活动截止日期以较早者为准；门店审核通过后即可预约。'
  } : {
    id:'itemTerms', title:'项目信息', type:'技术项目',
    stats:[[i.minutes, '分钟', '单次操作'], [i.qty, '次', '服务次数'], [1, '天', '提前预约']],
    rows:[['项目收费价格', money(i.retail) + ' / 次'], ['活动截止', dateText(CAMPAIGN.end), 1]],
    note:'请至少提前一天预约，到店由接待店员为你服务。'
  });
  return `<div class="e-hero"><div class="hv mist"><div class="mist-line"></div><p class="mist-word" aria-hidden="true">${H.word}</p><div class="mist-disc"></div><div class="hv-prod"><div class="sway">${itemArt(i, S)}</div></div><div class="mist-meta"><span>${H.l}</span><span>${H.r}</span></div></div></div>
  <div class="e-info rise">
    <div class="e-kindrow"><p class="e-kind">${i.brand ? esc(i.brand) + " · " : ""}组合内${typeName(i)}</p><button type="button" class="rule-link" data-cl="openRules">预售须知 ›</button></div>
    <h2 class="e-name" id="itemTitle" tabindex="-1">${esc(i.name)}</h2>
    <div class="e-chips">${String(i.spec).split(' · ').map(c => `<span>${esc(c)}</span>`).join('')}</div>
    <div class="e-price"><span class="e-now"><small>零售价</small><b class="money">${money(i.retail)}</b></span><span class="e-quota">组合内 × ${i.qty}</span></div>
    <p class="e-note">已包含在「${esc(S.item)}」里，组合预付 ${money(S.special)}，这一项无需单独付款。</p>
  </div>
  ${terms}
  <section class="card rise">
    <div class="gallery-heading"><h3 class="sec-h">${goods ? '产品图片' : '项目图片'}</h3><span>点图放大</span></div>
    <div class="gal">${itemGallery(i, S.P).map((picture, k) => `<button type="button" class="gallery-thumb" data-cl="openGallery" data-image="${k}" aria-haspopup="dialog" aria-label="放大第 ${k + 1} 张图片"><span class="gallery-art" aria-hidden="true">${picture}</span><span class="gallery-magnify" aria-hidden="true">${enlarge}</span></button>`).join('')}</div>
  </section>
  ${goods ? pickupInfo(i, S) : ''}
  ${storeCard(S, goods ? '到店领取' : '服务门店')}`;
}
/* 订单状态图标：审核中（沙漏）/ 已完成（对勾）/ 已退款（回退箭头） */
const DT_ICON = {
  wait:'<svg class="hg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 3.5h11M6.5 20.5h11"/><path d="M8 3.5c0 4.3 4 5.2 4 8.5s-4 4.2-4 8.5M16 3.5c0 4.3-4 5.2-4 8.5s4 4.2 4 8.5"/><path d="M9.6 19.2h4.8L12 16.6z" fill="currentColor" stroke="none"/><path d="M10.2 7.4h3.6" opacity=".7"/></svg>',
  done:'<svg class="ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2L18.5 7.8"/></svg>',
  back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6.5L4.5 11 9 15.5"/><path d="M5 11h9.5a4.75 4.75 0 0 1 0 9.5H11"/></svg>'
};
function screensHTML(S){const serviceOnly = S.contents.length === 1, one = S.contents[0], oneTxt = one.kind === 'service' ? '包含 ' + one.times * one.qty + ' 次到店护理。' : one.kind === 'tech' ? '包含 ' + one.qty + ' 次技术项目操作，请提前预约。' : '预付后到店自提。';return campaignHTML(S)+`
 <section class="scr" data-step="1">
  <div class="presale-detail-scroll" tabindex="0" role="region" aria-label="预售方案正文">
  <div class="cd cd-hero" role="timer" aria-live="off">
    <div class="cd-bg" aria-hidden="true">${bundleArt(S)}</div>
    <div class="cd-in">
      <div class="cd-top"><span>集逍美妆 · 十周年预售</span><span class="sale-label" id="detailStatus">组合预售</span></div>
      <p class="cd-word" aria-hidden="true">${S.word}</p>
      <p class="cd-k"><span class="cd-label">距活动结束</span></p>
      <div class="cd-row"><span class="cd-u"><b data-u="d">00</b><small>天</small></span><span class="cd-u"><b data-u="h">00</b><small>时</small></span><i>:</i><span class="cd-u"><b data-u="m">00</b><small>分</small></span><i>:</i><span class="cd-u"><b data-u="s">00</b><small>秒</small></span></div>
      <p class="cd-end"></p>
    </div>
  </div>
  <div class="e-info rise">
    <div class="e-kindrow"><p class="e-kind">${S.label}</p><button type="button" class="rule-link" data-cl="openRules">预售须知 ›</button></div>
    <h2 class="e-name">${esc(S.item)}</h2>
    <div class="e-chips"><span>${S.spec}</span><span>${serviceOnly ? (one.kind === 'goods' ? '预付后到店自提' : '预付后预约到店') : '组合统一预付'}</span></div>
    <div class="e-price"><span class="e-now"><small>${serviceOnly ? (one.kind === 'goods' ? '产品预付价' : '项目预付价') : '组合预付价'}</small><b class="money">${money(S.special)}</b></span><s class="money">零售价 ${money(S.origin)}</s></div>
    <p class="e-note">已售 ${S.sold} 份 · 立省 ${money(S.origin - S.special)}。本次实付 ${money(S.special)}，${serviceOnly ? oneTxt : '组合内各项无需单独付款。'}</p>
  </div>
  <section class="card schedule-card rise"><h3 class="sec-h">预售与领取时间</h3>${timeline(S)}<p id="timeHint" class="schedule-note">按领取时间到店，审核通过后使用。</p></section>
  <section class="card content-card rise">
    <div class="list-heading contents-heading">
      <h3 class="sec-h">${serviceOnly ? '预售内容' : '组合内容'}</h3>
    </div>
    ${contentTabs(S)}
    ${contentsRows(S)}
    <div class="retail-total"><span>零售价总计</span><b class="money">${money(S.origin)}</b></div>
  </section>
  ${storeCard(S,'到店领取')}
  </div>
  <div class="dock"><div class="dk-price"><small>总预付价</small><b class="money">${money(S.special)}</b></div><button class="dk-btn" id="mainBtn" data-cl="start">立即预订</button></div>
 </section>
 <section class="scr" data-step="9">
  <div class="presale-detail-scroll plan-detail-scroll" id="planDetails" tabindex="0" role="region" aria-labelledby="planDetailsTitle"></div>
 </section>
 <section class="scr" data-step="10">
  <div class="presale-detail-scroll" id="itemPage" tabindex="0" role="region" aria-labelledby="itemTitle"></div>
  <div class="dock"><div class="dk-price"><small>组合预付价</small><b class="money">${money(S.special)}</b></div><button type="button" class="dk-btn" data-cl="start">立即预订</button></div>
 </section>
 <section class="scr" data-step="2">${stepper(1)}<div class="card rise" style="padding-bottom:16px"><div class="s2-show"><div class="p"><div class="float">${bundleArt(S)}</div></div></div><p class="s2-name">${esc(S.item)}</p><p class="s2-price">预付价<b class="money">${money(S.special)}</b><s class="money">${money(S.origin)}</s></p></div>
  <button class="card staff-row rise" data-cl="openStaff"><span class="ava empty" id="cdAva">?</span><span><small>接待店员</small><b id="cdStaff" class="ph">未选择</b></span><em id="cdAct">去选择 ›</em></button><p class="tip">请选择为你服务的店员，到店后由TA为你核销</p><div class="dock"><button class="dk-btn wide" data-cl="openStaff">选择店员</button></div></section>
 ${profileHTML(S)}
 <section class="scr" data-step="4">${stepper(4)}<div class="ok rise"><div class="ok-mark">${checkSvg(S)}</div><h2 class="ok-title">付款成功</h2><p class="ok-amt">实付 <b class="money">${money(S.special)}</b> · 微信支付</p><p class="ok-no" id="okOrder"></p></div>
 <div class="card paid-card rise">${bundleMini(S,'<span class="tag" id="okTag">待核销</span>')}<button class="inline-more" data-cl="openContents">查看组合明细与零售价</button><div class="rows compact"><p><span>接待店员</span><b id="okStaff">—</b></p><p><span>领取时间</span><b>${dateText(pickupDate())} — ${dateText(orderEndDate())}</b></p><p><span>领取门店</span><b>${SHOP.name} · ${SHOP.branch}</b></p><p><span>门店电话</span><button class="rv" data-cl="callShop"><b>${SHOP.phoneShow}</b>${IC.phone}</button></p><p><span>门店地址</span><button class="rv" data-cl="navShop"><b>${SHOP.short}</b>${IC.pin}</button></p></div></div>
 <p class="tip" id="paidHint">门店审核通过且领取开始后，即可到店使用。</p><button class="link-home" data-cl="home">${ICON.home}返回预售首页</button><div class="dock"><button class="dk-btn ghost-dk" data-cl="openShare">分享好友</button><button class="dk-btn wide" data-cl="go5">查看订单详情</button></div></section>
 <section class="scr" data-step="5"><div class="dt-st rise" id="dtStatus"><i class="dt-ico" id="dtsIco" aria-hidden="true">${DT_ICON.wait}</i><div><b id="dtsTitle">待核销</b><span id="dtsDesc">门店审核中</span></div></div>
 <div class="card order-summary">${bundleMini(S,`<b class="money">${money(S.special)}</b>`)}<div class="order-progress"><span id="progressText">组合待使用</span><button data-cl="openContents">查看明细 / 使用进度</button></div><div class="rows compact"><p><span>订单编号</span><b id="dtOrder">—</b></p><p><span>接待店员</span><b id="dtStaff">—</b></p><p><span>领取开始</span><b>${dateText(pickupDate())}</b></p><p><span>截止日期</span><b>${dateText(orderEndDate())}</b></p></div></div>
 ${storeCard(S,'到店领取')}
 <div class="dock"><button class="dk-btn ghost-dk" id="btnReject" data-cl="auditReject">模拟审核不通过</button><button class="dk-btn wide" id="btnPass" data-cl="auditPass">模拟审核通过</button><button class="dk-btn wide" id="btnVerify" data-cl="openContents" hidden>查看组合使用进度</button></div></section>
 ${addressHTML()}`;}

/* ================= 状态 ================= */
const TITLES = { 0:'预售活动', 1:'预售方案详情', 2:'选择店员', 4:'付款成功', 5:'订单详情', 6:'填写资料', 7:'收货地址', 8:'新增收货地址', 9:'方案内容详情', 10:'产品详情' };
const BACK = { 1:0, 2:1, 4:0, 5:0, 6:2, 7:6, 8:7, 9:1, 10:1 };
const DEFAULT = { flow:'new', soldout:false, loc:false, login:false, phone:'', avatar:'', name:'', staff:'', server:'', profile:false,
  birth:'', birthCal:'solar', birthLeap:false, company:'', address:'', addrName:'', addrTel:'', verify:'pending', memberYears:0, zombie:false,
  wxAddrs:null, paid:false, paidAt:'', orderNo:'', kind:'mixed', orders:{}, usage:{}, phase:'auto', snapshot:null, used:[], audit:'pending', commission:true, realName:'', gender:'' };
const WX_SEED = [
  { id:'a1', name:'啦啦啦', tel:'138****6620', region:'广东省广州市白云区', detail:'谢家庄和邱七巷 12 号', def:true },
  { id:'a2', name:'啦啦啦', tel:'138****6620', region:'广东省广州市天河区', detail:'体育西路 103 号 维多利广场 A 座 2801', def:false },
  { id:'a3', name:'陈宇', tel:'133****2862', region:'广东省广州市海珠区', detail:'新港中路 397 号 TIT 创意园 B 栋 501', def:false }
];
const RECOMMEND_STAFF = '王莉 · 店长';
let KEY='nicai_presale_v1';
if(new URLSearchParams(location.search).get('plan')==='store'){
  try{KEY='nicai_presale_store_preview.'+JSON.parse(sessionStorage.getItem('merchant.presale.preview')).ref}catch{}
}
let state = Object.assign({}, DEFAULT);
try { const raw = localStorage.getItem(KEY); if (raw){ const o = JSON.parse(raw); for (const k in state) if (o[k] !== undefined) state[k] = o[k]; } } catch (e) {}
// 上次访问的定位不代表本次位置。登录资料保留，参与活动时重新确认定位。
state.loc = false;
function save(){ try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

let cur = 1, act = getPlan(state.kind);
const device = $('device'), phone = $('phone'), screens = $('screens');
function open(el){ if (!el) return; el.hidden = false; const f = el.querySelector('input:not([readonly]),.btn,button'); if (f && f.focus) setTimeout(() => f.focus({ preventScroll:true }), 60); }
function close(el){ if (el) el.hidden = true; }
let toastT = 0;
function toast(msg){ const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 1800); }

function renderNav(step){
  const toHome = BACK[step] === 0;
  const split = step !== 0 && !toHome;
  $('navCap').hidden = step === 0 && history.length <= 1;
  $('homeBtn').hidden = $('ncSep').hidden = !split;
  $('backTxt').textContent = toHome ? '返回首页' : '返回';
  $('backBtn').setAttribute('aria-label', toHome ? '返回预售活动首页' : '返回上一步');
  phone.classList.toggle('nav-split', split);
}

function go(n){
  const returningToPlan = (cur === 9 || cur === 10) && n === 1;
  cur = n;
  phone.classList.toggle('presale-detail-open', n === 1 || n === 9 || n === 10);
  screens.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', +s.dataset.step === n));
  $('clTitle').textContent = TITLES[n] || '预售方案详情';
  document.body.classList.toggle('on-wx', n === 7 || n === 8);
  renderNav(n);
  if (n === 0) renderActivity();
  if (n === 1){
    renderEntry();
    screens.querySelector('[data-step="1"] .presale-detail-scroll').scrollTop = returningToPlan ? planDetailsScroll : 0;
    if (returningToPlan && planDetailsTrigger?.isConnected) planDetailsTrigger.focus({preventScroll:true});
  }
  if (n === 2) renderCode();
  if (n === 4){ renderPaid();  }
  if (n === 4) window.ActivityFinish.finish('presale',state.commission?CAMPAIGN.reward:0,()=>go(5),'presale.html?plan='+encodeURIComponent(act.planId));
  if (n === 5) renderDetail();
  if (n === 6){ renderBirth(); renderAddr(); $('pfStaff').textContent = state.staff || '—'; }
  phone.scrollTop = 0; if (window.innerWidth < 880) window.scrollTo(0, 0);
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
  if (canSkipProf()){ toast('老会员资料已完善，直接付款'); setTimeout(payStart, 700); return; }
  openProf();
}

/* ---------- 填写资料（僵尸粉逐项核对） ---------- */
const ASK_LIST = [ { key:'phone', name:'手机号', title:'是否更改手机号', el:'pfPhone' }, { key:'company', name:'单位', title:'是否更改单位', el:'pfCompany' }, { key:'address', name:'详细住址', title:'是否更改地址', el:'pfAddrTxt' } ];
let askIdx = -1;
const profOrig = { company:'' };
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
function payStart(){
  if (!state.staff){ toast('请先选择接待店员'); go(2); return; }
  const status = saleCondition(); if (status !== 'live'){ showTip(status); return; }
  $('wpAmt').textContent = Number(act.special).toFixed(2);
  $('wpForm').hidden = false; $('wpBusy').hidden = true; $('wpDone').hidden = true;
  open($('paySheet'));
}
function payCancel(){
  if (!$('wpBusy').hidden || !$('wpDone').hidden) return;
  close($('paySheet')); toast(cur === 6 ? '已取消付款，资料已保存' : '已取消付款');
}

function renderActivity(){
 renderCountdown();
 const p=phase(),sold=!!state.soldout,live=!sold&&p!=='upcoming'&&p!=='ended';
 $('actLive').textContent=sold?'名额已售罄':p==='upcoming'?'预售尚未开始':p==='ended'?'活动已结束':cdTarget().label==='距活动开始'?'可预订 · 活动未开始':'活动进行中';
 $('actLive').classList.toggle('off',!live);
 screens.querySelectorAll('.item-card .ic-buy').forEach(b=>{b.textContent=sold?'已售罄':p==='upcoming'?'即将开始':p==='ended'?'已结束':'去预订 ›';b.classList.toggle('sold',!live);});
}
function renderEntry(){
 renderCountdown();
 const status=saleCondition(),btn=$('mainBtn');btn.textContent=({live:'立即预订',upcoming:'尚未开始',soldout:'已售罄',ended:'活动已结束'})[status];btn.classList.toggle('sold',status!=='live');
 if($('quota'))$('quota').textContent=state.soldout?0:act.left;
 $('detailStatus').textContent=({live:act.contents.length===1?act.label:'组合预售',upcoming:'即将开启',soldout:'名额已售罄',ended:'活动已结束'})[status];
 $('timeHint').textContent=phase()==='waiting'?'领取将于 '+dateText(pickupDate())+' 开始，预付后请按时到店。':phase()==='ended'?'本期活动已结束，无法新购或继续核销。':'请在领取区间内到店，项目服务请提前预约。';
}
let planDetailsScroll = 0;
let planDetailsTrigger = null;
function openPlanDetails(trigger){
  const id = trigger.dataset.item;
  if (id && cur === 1){ openItemPage(id, trigger); return; }
  const items = id ? act.contents.filter(item => item.id === id) : act.contents;
  if (!items.length) return;
  planDetailsScroll = screens.querySelector('[data-step="1"] .presale-detail-scroll').scrollTop;
  planDetailsTrigger = trigger;
  const detail = $('planDetails');
  detail.innerHTML = planDetailsHTML(act, items);
  go(9);
  $('clTitle').textContent = id ? (items[0].kind === 'goods' ? '产品详情' : '项目详情') : (act.contents.length === 1 ? (act.contents[0].kind === 'goods' ? '产品详情' : '项目详情') : '组合详情');
  detail.scrollTop = 0;
  $('planDetailsTitle').focus({preventScroll:true});
}
function showTip(kind){
 const data={soldout:['空','本方案名额已售罄','暂时无法预订，可以回到预售首页查看其他组合。'],upcoming:['◷','预售尚未开始','预售将于 '+dateText(CAMPAIGN.start)+' 开始，请届时再来。'],ended:['止','本期预售已结束','活动截止日期为 '+dateText(CAMPAIGN.end)+'，请关注后续活动。'],bought:['✓','你已预订过这款预售','每位会员每个方案限购 1 份，可查看当前订单。']}[kind];
 $('tpIco').textContent=data[0];$('tpTitle').textContent=data[1];$('tpDesc').textContent=data[2];$('tpInfo').hidden=true;$('tpNext').hidden=true;$('tpDetail').hidden=kind!=='bought';$('tpDetail').textContent='查看订单详情';$('tpOkBtn').textContent='我知道了';$('tpActs').className='tp-acts'+(kind==='bought'?'':' single');open($('tipSheet'));
}
function startFlow(){
 if(state.paid){showTip('bought');return;}
 const status=saleCondition();if(status!=='live'){showTip(status);return;}
 if(!state.loc){open($('locSheet'));return;}if(!state.login||!state.phone){openLogin();return;}if(!profReady()){openProfile();return;}go(2);
}
const ORDER_KEYS=['paid','paidAt','orderNo','audit','staff','usage','refundAt','snapshot'];
function rememberOrder(){if(!state.paid)return;const order={};ORDER_KEYS.forEach(k=>order[k]=state[k]);state.orders[act.planId]=order;save();}
function selectPlan(id,step=1){
 if(payBusy){toast('支付处理中，请稍候');return;}
 rememberOrder(); const old=state.kind; state.kind=PLANS[id]?id:'mixed';act=getPlan(state.kind);
 if(old!==state.kind){state.staff='';state.paid=false;state.paidAt='';state.orderNo='';state.audit='pending';state.usage={};state.refundAt='';state.snapshot=null;Object.assign(state,state.orders[state.kind]||{});}
 save();drawScreens(step);
}
function drawScreens(step=0){
 screens.innerHTML=screensHTML(act);device.className='sk-mist';document.body.style.setProperty('--skin-bg',act.top);$('ruList').innerHTML=notesOf(act).map(n=>'<li>'+esc(n)+'</li>').join('');go(step);
 const u=new URL(location.href);u.searchParams.set('plan',act.planId);history.replaceState(null,'',u);
}
function payDo(){
 if(payBusy)return;
 if(!state.staff){close($('paySheet'));toast('请先选择接待店员');go(2);return;}
 if(state.paid){close($('paySheet'));showTip('bought');return;}
 const status=saleCondition();if(status!=='live'){close($('paySheet'));showTip(status);return;}
 payBusy=true;$('wpForm').hidden=true;$('wpBusy').hidden=false;
 setTimeout(()=>{$('wpBusy').hidden=true;$('wpDone').hidden=false;setTimeout(()=>{
  close($('paySheet'));state.paid=true;state.paidAt=nowStr();state.audit='pending';state.usage={};state.orderNo='YS-'+Date.now().toString().slice(-10);state.snapshot={name:act.item,price:act.special,origin:act.origin,contents:JSON.parse(JSON.stringify(act.contents)),pickup:CAMPAIGN.pickup,end:CAMPAIGN.end};rememberOrder();act=getPlan(act.planId);payBusy=false;go(4);
 },650);},800);
}
let payBusy=false;
function renderPaid(){
 $('okOrder').textContent=state.orderNo+' · '+state.paidAt;
 $('okStaff').textContent=state.staff||'未选择';$('okTag').textContent=state.audit==='pending'?'待核销':state.audit==='refunded'?'已退款':allowPickup()?'待领取':'待领取开始';
 $('paidHint').textContent=state.audit==='refunded'?'门店审核未通过，实付金额已原路退款。':'请在领取时间内到店；项目服务请提前预约。';
}
function auditPass(){state.audit='passed';rememberOrder();renderDetail();toast('模拟审核通过');}
function auditReject(){state.audit='refunded';state.refundAt=nowStr();rememberOrder();act=getPlan(act.planId);renderDetail();toast('模拟原路退款 '+money(act.special));}
function usedCount(i){return (state.usage[i.id]||[]).length;}
function itemLimit(i){return i.kind==='service'?i.times*i.qty:i.qty;}
function nextAllowed(i){const logs=state.usage[i.id]||[];return i.kind==='service'&&logs.length?addDaysStr(logs[logs.length-1].slice(0,10),i.interval):null;}
function itemDeadline(i){const end=state.snapshot?state.snapshot.end:CAMPAIGN.end;if(!i.valid||!state.paidAt)return dayTime(end)+86400000;return Math.min(dayTime(end)+86400000,dayTime(addDaysStr(state.paidAt.slice(0,10),i.valid))+86400000);}
function wholeDone(){return act.contents.every(i=>usedCount(i)>=itemLimit(i));}
function renderDetail(){
 const pending=state.audit==='pending',refunded=state.audit==='refunded',finished=wholeDone();
 $('dtOrder').textContent=state.orderNo;$('dtStaff').textContent=state.staff||'未选择';
 $('dtsTitle').textContent=refunded?'已退款':pending?'待核销':finished?'组合已全部使用':orderExpired()?'已到期':!allowPickup()?'待领取开始':'待领取 / 待服务';
 $('dtsDesc').textContent=refunded?money(act.special)+' 已原路退回':pending?'审核通过后，在领取时间内到店使用':finished?'谢谢你的信任，期待再次见面':orderExpired()?'已超过截止日期，请联系门店处理':!allowPickup()?'领取从 '+dateText(pickupDate())+' 开始':'各组成项独立核销，请按约到店。';
 $('dtsIco').innerHTML=DT_ICON[refunded?'back':finished?'done':'wait'];$('dtStatus').className='dt-st'+(refunded||finished?' done':'');
 const done=act.contents.filter(i=>usedCount(i)>=itemLimit(i)).length;
 $('progressText').textContent='已完成 '+done+' / '+act.contents.length+' 项';
 $('btnPass').hidden=$('btnReject').hidden=!pending;$('btnVerify').hidden=pending;
 $('btnVerify').textContent=refunded?'查看退款明细':'查看组合使用进度';
}
function renderContents(){
 $('contentsTitle').textContent=state.paid?'组合明细与使用进度':'组合内容明细';
 $('contentsBody').innerHTML=act.contents.map(i=>{const used=usedCount(i),limit=itemLimit(i),next=nextAllowed(i),done=used>=limit;
 const line=state.paid?(state.audit==='refunded'?'已退款':state.audit==='pending'?'待门店审核':done?'已完成':!allowPickup()?'未到领取时间':i.kind==='goods'?'待领取':i.kind==='tech'?'待预约服务':'已使用 '+used+' / '+limit+' 次'):'包含 '+i.qty+' 份';
 const logs=state.usage[i.id]||[];
 return `<article class="usage-item"><div class="usage-head"><span class="bl-pic">${itemArt(i,act)}</span><div><span class="bl-kind">${typeName(i)}</span><h4>${esc(i.name)}</h4><p>零售价 ${money(i.retail)} × ${i.qty}</p></div><span class="usage-state">${line}</span></div><p class="usage-spec">${esc(i.spec)}${i.valid?' · '+i.valid+' 天有效':''}</p>${i.kind==='service'&&state.paid?`<div class="usage-dots">${Array.from({length:limit},(_,n)=>`<i class="${n<used?'done':''}"></i>`).join('')}</div>${next&&!done?`<p class="usage-next">${dayTime(next)>=itemDeadline(i)?'下次服务时间已超出截止日期，请联系门店':'下次可约：'+next+' 起'}</p>`:''}`:''}${logs.length?`<p class="usage-next">最近核销：${logs[logs.length-1]}</p>`:''}${state.paid&&state.audit==='passed'&&!done?`<button class="usage-btn" data-cl="verifyItem" data-item="${i.id}" ${!allowPickup()?'disabled':''}>模拟${i.kind==='goods'?'商品领取':'第 '+(used+1)+' 次服务核销'}</button>`:''}</article>`;
 }).join('')+`<div class="contents-total"><span>零售价总计 <b>${money(act.origin)}</b></span><strong>${state.paid?'组合实付':'组合总预付价'} ${money(act.special)}</strong></div>${state.paid?`<p class="tip">${state.audit==='refunded'?'实付 '+money(act.special)+' 已原路退款。':'截止日期 '+dateText(orderEndDate())+' · 各组成项仅在有效期内使用'}</p>`:''}`;
 open($('contentsSheet'));
}
function verifyItem(id){
 const i=act.contents.find(x=>x.id===id);if(!i)return;
 if(state.audit!=='passed'){toast('请先等待门店审核通过');return;}if(!allowPickup()){toast('当前不在领取区间内');return;}
 if(Date.now()>=itemDeadline(i)){toast('该项已超过截止日期，请联系门店');return;}
 if(usedCount(i)>=itemLimit(i)){toast('该项已全部核销');return;}
 const next=nextAllowed(i),today=new Date().setHours(0,0,0,0);
 if(next&&today<new Date(next.replace(/\./g,'/')).getTime()){toast('两次服务需间隔 '+i.interval+' 天，下次 '+next+' 起可用');return;}
 if(!state.usage[i.id])state.usage[i.id]=[];state.usage[i.id].push(nowStr());rememberOrder();renderDetail();renderContents();toast('模拟核销成功');
}
function renderShare(item){
 const S=item||act;$('shareCard').innerHTML=`<span class="sc-pic">${bundleArt(S)}</span><span class="sc-txt"><b>${CAMPAIGN.shareTitle}</b><small>${esc(S.item)} · ${S.spec}</small><em>总预付价 ${money(S.special)} <s>${money(S.origin)}</s></em></span>`;
 $('shareReward').hidden=!state.commission;$('shareReward').textContent='好友通过链接完成有效购买，可获得 ¥'+CAMPAIGN.reward+' 转发奖励';
 $('shareSheet').dataset.plan=S.planId;
}


/* 组合内容里点某一项 → 单品详情页（第 10 步），返回时回到方案详情原来的位置 */
let itemPageItem = null;
function openItemPage(id, trigger){
  const i = act.contents.find(x => x.id === id); if (!i) return;
  planDetailsScroll = screens.querySelector('[data-step="1"] .presale-detail-scroll').scrollTop;
  planDetailsTrigger = trigger; itemPageItem = i;
  $('itemPage').innerHTML = itemPageHTML(i, act);
  go(10);
  $('clTitle').textContent = i.kind === 'goods' ? '产品详情' : '项目详情';
  $('itemPage').scrollTop = 0;
}
/* 大图查看用当前单品的图片 */
function gallerySource(){
  const i = cur === 10 && itemPageItem;
  return i ? { frames:itemGallery(i, act.P), title:i.name, sub:typeName(i) + ' · ' + i.spec } : null;
}

/* 首页多选：默认「全部」；选任意类型后「全部」自动取消，类型全部取消又回到「全部」。
   卡片先淡出、再让留下的卡片平滑移到新位置，新出现的卡片依次淡入。 */
let planFilterTimer = 0;
function filterPlans(t){
  const box = screens.querySelector('.scr.on .ac-tabs'), all = box.querySelector('[data-group="all"]');
  if (t.dataset.group === 'all') box.querySelectorAll('.ac').forEach(b => b.setAttribute('aria-checked', String(b === all)));
  else {
    const turnOn = t.getAttribute('aria-checked') !== 'true';
    t.setAttribute('aria-checked', String(turnOn));
    try { if (turnOn && !sessionStorage.getItem('nicai_multi_hint')){ sessionStorage.setItem('nicai_multi_hint', '1'); toast('可多选：选中的类型会组合在一起筛选'); } } catch (_) {}
    all.setAttribute('aria-checked', String(!box.querySelector('.ac:not([data-group="all"])[aria-checked="true"]')));
  }
  const sel = [...box.querySelectorAll('.ac:not([data-group="all"])[aria-checked="true"]')].map(b => b.dataset.group);
  const match = c => { if (!sel.length) return true; const ks = (c.dataset.kinds || '').split(' ').filter(Boolean); return sel.every(k => ks.includes(k)); };
  const names = [...box.querySelectorAll('.ac:not([data-group="all"])[aria-checked="true"]')].map(b => b.dataset.name).join(' + ');
  const cards = [...screens.querySelectorAll('.scr.on .item-card')];
  clearTimeout(planFilterTimer);
  const leaving = cards.filter(c => !c.hidden && !match(c));
  const entering = cards.filter(c => (c.hidden || c.classList.contains('out')) && match(c));
  cards.forEach(c => c.classList.remove('in'));
  entering.forEach(c => c.classList.remove('out'));
  leaving.forEach(c => c.classList.add('out'));
  planFilterTimer = setTimeout(() => {
    const stay = cards.filter(c => !c.hidden && match(c) && !entering.includes(c));
    const before = new Map(stay.map(c => [c, c.getBoundingClientRect().top]));
    leaving.forEach(c => { c.hidden = true; c.classList.remove('out'); });
    entering.forEach((c, k) => { c.hidden = false; c.style.animationDelay = (k * 50) + 'ms'; c.classList.add('in'); });
    const none = !cards.some(c => match(c)), emp = $('acEmpty');
    if (emp){ $('acEmptyTxt').textContent = '没有同时包含「' + names + '」的预售卡，换个组合试试'; if (none && emp.hidden){ emp.hidden = false; emp.classList.remove('in'); void emp.offsetWidth; emp.classList.add('in'); } else if (!none) emp.hidden = true; }
    stay.forEach(c => { const dy = before.get(c) - c.getBoundingClientRect().top; if (dy && c.animate) c.animate([{ transform:'translateY(' + dy + 'px)' }, { transform:'none' }], { duration:340, easing:'cubic-bezier(.22,.9,.24,1)' }); });
  }, leaving.length ? 170 : 0);
}

/* 首页倒计时：距预售结束（未开始时显示距开始），每秒刷新，秒数翻动 */
/* 首页倒计时（按商户端「活动设置」）：
   领取开始之前 → 倒计时到「领取开始时间」；领取开始以后 → 倒计时到「活动结束时间」；结束后显示已结束。
   侧边栏「体验时间状态」可强制切换：预售未开始 / 领取未开始 → 开始倒计时；预售进行中 → 结束倒计时。 */
function cdTarget(){
  const forced = state.phase && state.phase !== 'auto' ? state.phase : '', now = Date.now(), DAY = 86400000;
  const endT = dayTime(CAMPAIGN.end) + DAY - 1000;
  const pickStr = forced === 'waiting' ? (d => d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0'))(new Date(endT - 7 * DAY)) : dateText(CAMPAIGN.pickup);
  const pickT = dayTime(pickStr);
  const fmt = t => (d => d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0'))(new Date(t));
  const day0 = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  /* 演示强制「未开始」但设置日期已过时，用 3 天后作为演示的开始时间，底部日期跟着一致 */
  const sT = pickT > now ? pickT : day0(now + 3 * DAY);
  const toStart = { label:'距活动开始', end:'活动开始时间 ' + fmt(sT) + ' 00:00 · 现在即可预订', t:sT };
  const toEnd = { label:'距活动结束', end:'活动结束时间 ' + dateText(CAMPAIGN.end) + ' 23:59', t:endT > now ? endT : now + 15 * DAY };
  if (forced === 'ended' || (!forced && now > endT)) return { label:'活动已结束', end:'活动结束时间 ' + dateText(CAMPAIGN.end) + ' 23:59', t:0 };
  if (forced === 'upcoming' || forced === 'waiting') return toStart;
  if (forced === 'live') return toEnd;
  return now < pickT ? toStart : toEnd;
}
function renderCountdown(){
  const boxes = screens.querySelectorAll('.scr.on .cd'); if (!boxes.length) return;
  const c = cdTarget(), left = Math.max(0, c.t - Date.now()), sec = Math.floor(left / 1000);
  const parts = { d:Math.floor(sec / 86400), h:Math.floor(sec % 86400 / 3600), m:Math.floor(sec % 3600 / 60), s:sec % 60 };
  boxes.forEach(box => {
    box.querySelector('.cd-label').textContent = c.label; box.querySelector('.cd-end').textContent = c.end;
    box.classList.toggle('over', !left);
    Object.keys(parts).forEach(k => {
      const el = box.querySelector('[data-u="' + k + '"]'), v = String(parts[k]).padStart(2, '0');
      if (el && el.textContent !== v){ el.textContent = v; el.classList.remove('tk'); void el.offsetWidth; el.classList.add('tk'); }
    });
  });
}
setInterval(() => { if (cur === 0 || cur === 1) renderCountdown(); }, 1000);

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
  const src = (typeof gallerySource === 'function' && gallerySource(trigger)) || { frames:act.gallery(act), title:act.item, sub:act.kind === 'goods' ? (act.spec || '') : (act.kindLabel || '') };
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
/* ================= 事件委托 ================= */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-cl]'); if (!t) return;
  const a = t.dataset.cl;
  if (/^go\d+$/.test(a)){ if (!t.disabled) go(+a.slice(2)); return; }
  switch (a){
    case 'back': if (cur === 0){ if (history.length > 1) history.back(); else toast('已经是活动首页'); } else go(BACK[cur] != null ? BACK[cur] : 0); break;
    case 'actTab': { const tab = t.dataset.tab; t.parentNode.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b === t)); screens.querySelectorAll('.item-card').forEach(c => { c.hidden = tab !== 'all' && c.dataset.group !== tab; }); break; }
    case 'actCheck': filterPlans(t); break;
    case 'openGallery': openGallery(t); break;
    case 'galleryClose': closeGallery(); break;
    case 'galleryGo': galleryGo(Number(t.dataset.i)); break;
    case 'ctTab': { const tab = t.dataset.tab, card = t.closest('.content-card'); t.parentNode.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b === t)); card.querySelectorAll('.bundle-line').forEach(r => { r.hidden = tab !== 'all' && r.dataset.group !== tab; }); break; }
    case 'openPlan': selectPlan(t.dataset.plan); break;
    case 'openPlanDetails': openPlanDetails(t); break;
    case 'sharePlan': renderShare(getPlan(t.dataset.plan)); open($('shareSheet')); break;
    case 'openContents': renderContents(); break;
    case 'closeContents': close($('contentsSheet')); break;
    case 'verifyItem': verifyItem(t.dataset.item); break;
    case 'auditPass': auditPass(); break;
    case 'auditReject': auditReject(); break;
    case 'start': state.loc = false; startFlow(); break;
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
    case 'verify': renderContents(); break;
    case 'navShop': open($('storeSheet')); break;
    case 'storeClose': close($('storeSheet')); break;
    case 'openMap': close($('storeSheet')); setTimeout(() => toast('已打开地图导航'), 200); break;
    case 'openRules': open($('rulesSheet')); break;
    case 'rulesClose': close($('rulesSheet')); break;
    case 'openShare': renderShare(act); open($('shareSheet')); break;
    case 'shareClose': close($('shareSheet')); break;
    case 'shareWx': { const u = new URL(location.href);u.searchParams.set('plan',$('shareSheet').dataset.plan || act.planId); close($('shareSheet')); if(navigator.clipboard) navigator.clipboard.writeText(u.href).then(()=>toast('预售链接已复制')).catch(()=>toast('请使用浏览器菜单分享此页'));else toast('请使用浏览器菜单分享此页'); break; }
    case 'shareMoments': close($('shareSheet')); setTimeout(() => toast('已生成朋友圈分享卡片'), 260); break;
    case 'shareQr': close($('shareSheet')); setTimeout(() => {
      if (window.ActivityLink) window.ActivityLink.open('presale',null,$('shareSheet').dataset.plan || act.planId);
      else { $('qrBox').innerHTML = qrSvg(); open($('qrSheet')); }
    }, 280); break;
    case 'qrClose': close($('qrSheet')); break;
    case 'saveQr': close($('qrSheet')); setTimeout(() => toast('二维码已保存到相册'), 260); break;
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
  if (e.target.id === 'pfAddrTxt') state.address = e.target.value.trim();
});
screens.addEventListener('click', e => { const tx = e.target.closest('#pfAddrTxt'); if (tx && tx.hasAttribute('readonly')) openAddr(); });

/* 体验切换仅作用于本地演示数据，预售方案与特价数据各自保存。 */
const OLD = { loc:false,login:true,phone:'138****6620',name:'小满',realName:'林小满',gender:'女',avatar:'wx',profile:true,memberYears:3,company:'妮采会员中心',address:'广东省广州市白云区谢家庄和邱七巷 12 号',birth:'1992-05-20',birthCal:'solar'};
const FLOWS=[['new','新客体验流程','位置 → 手机号 → 完善个人信息 → 选择店员 → 填资料 → 预付',{}],['senior','老客体验流程','资料齐全，选完店员直接预付',OLD],['zombie','僵尸粉体验流程','选完店员核对手机号、单位、地址，再预付',{...OLD,zombie:true,phone:'139****2048',company:'白云区第三小学',address:'广东省广州市白云区机场路 1288 号'}],['soldout','名额售罄体验流程','方案已售罄，不能继续购买',{...OLD,soldout:true}]];
$('dmFlows').innerHTML=FLOWS.map(f=>`<button class="dm-act dm-flow" data-flow="${f[0]}"><span><b>${f[1]}</b><small>${f[2]}</small></span></button>`).join('');
if($('dmKinds'))$('dmKinds').innerHTML=Object.values(PLANS).map(p=>`<button data-plan-demo="${p.id}">${p.label}</button>`).join('');
$('dmPhases').innerHTML=[['waiting','活动未开始'],['live','活动进行中'],['ended','活动已结束']].map(p=>`<button data-phase="${p[0]}">${p[1]}</button>`).join('');
function syncDemo(){document.body.classList.toggle('no-comm',!state.commission);document.querySelectorAll('[data-flow]').forEach(b=>b.setAttribute('aria-pressed',state.flow===b.dataset.flow));document.querySelectorAll('[data-plan-demo]').forEach(b=>b.setAttribute('aria-pressed',state.kind===b.dataset.planDemo));document.querySelectorAll('[data-phase]').forEach(b=>b.setAttribute('aria-pressed',(state.phase&&state.phase!=='auto'?state.phase:'live')===b.dataset.phase));document.querySelectorAll('[data-comm]').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.comm==='1')===state.commission));}
function startDemoFlow(id){
 if(payBusy){toast('支付处理中，请稍候');return;}
 const f=FLOWS.find(x=>x[0]===id)||FLOWS[0],keep={kind:state.kind,commission:state.commission,phase:state.phase};
 document.querySelectorAll('.ovl:not([hidden])').forEach(o=>o.hidden=true);
 state={...DEFAULT,...f[3],...keep,orders:{},usage:{},flow:f[0]};save();act=getPlan(state.kind);closeDemo();drawScreens(0);syncDemo();toast('已切换：'+f[1]);
}
function openDemo(){syncDemo();$('demo').classList.add('open');$('dmScrim').hidden=false;$('dmFab').setAttribute('aria-expanded','true');}
function closeDemo(){$('demo').classList.remove('open');$('dmScrim').hidden=true;$('dmFab').setAttribute('aria-expanded','false');}
$('dmFab').onclick=openDemo;$('dmClose').onclick=closeDemo;$('dmScrim').onclick=closeDemo;
$('dmFlows').onclick=e=>{const b=e.target.closest('[data-flow]');if(b)startDemoFlow(b.dataset.flow);};
if($('dmKinds'))$('dmKinds').onclick=e=>{const b=e.target.closest('[data-plan-demo]');if(b){selectPlan(b.dataset.planDemo);closeDemo();syncDemo();}};
$('dmPhases').onclick=e=>{const b=e.target.closest('[data-phase]');if(b){if(payBusy){toast('支付处理中，请稍候');return;}state.phase=b.dataset.phase;save();closeDemo();drawScreens(0);syncDemo();toast('已切换：'+b.textContent.replace(/（演示）/,''));}};
$('dmComm').onclick=e=>{const b=e.target.closest('[data-comm]');if(b){state.commission=b.dataset.comm==='1';save();syncDemo();toast('转发奖励已'+(state.commission?'开启':'关闭'));}};
$('sdName').textContent=SHOP.name+' · '+SHOP.branch;
state.phase='auto';
if (state.flow === 'soldout') state.soldout=false;
$('sdRows').innerHTML=[['地址',SHOP.full],['联系人',SHOP.contact],['营业时间',SHOP.hours],['电话',SHOP.phoneShow]].map(r=>`<p><span>${r[0]}</span><b>${r[1]}</b></p>`).join('');
const entryParams = new URLSearchParams(location.search);
const urlPlan = entryParams.get('plan');
if(urlPlan==='store'){
  try {
    const data=JSON.parse(sessionStorage.getItem('merchant.presale.preview'));
    const safe=value=>String(value||'').replace(/[<>&"']/g,'').slice(0,200);
    const valid=src=>typeof src==='string' && /^data:image\/(?:jpeg|webp|png);base64,[a-z0-9+/=]+$/i.test(src);
    if(data?.items?.length){
      const ids=data.items.map((item,index)=>{
        const id='store'+index;
        const base=item.kind==='service'?ITEMS.facial:item.kind==='tech'?ITEMS.lifting:ITEMS.care;
        ITEMS[id]={...base,id,name:safe(item.name),brand:'',logo:'',brandNote:'',size:'',effect:'',spec:typeName(base),retail:Number(item.price)||0,
          times:Number(item.times)||1,minutes:Number(item.minutes)||60,stock:Number(item.stock)||0,
          images:[item.image,...(item.details||[])].filter(valid)};
        return id;
      });
      PLANS.store={id:'store',label:'门店预售',name:safe(data.name),word:'会员预售',desc:safe(data.desc),price:Number(data.price)||0,items:ids,remaining:Math.min(999,...ids.filter(id=>ITEMS[id].kind==='goods').map(id=>ITEMS[id].stock)),sold:0};
      CAMPAIGN.name=PLANS.store.name;

    }
  }catch{}
}
if(urlPlan&&PLANS[urlPlan]){state.kind=urlPlan;Object.assign(state,state.orders[urlPlan]||{paid:false,staff:'',usage:{},orderNo:'',paidAt:'',audit:'pending'});}
act=getPlan(state.kind);drawScreens(Object.hasOwn(PLANS, urlPlan) ? 1 : 0);
if (Object.hasOwn(PLANS, urlPlan) && entryParams.has('item')) openItemPage(entryParams.get('item'));
syncDemo();
if(!entryParams.has('item')&&entryParams.get('intro')!=='0'&&!state.paid)ActivityFinish.presale(CAMPAIGN.name,state.commission?CAMPAIGN.reward:0);
})();
