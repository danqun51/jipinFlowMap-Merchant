/* 生日选择（会员中心「修改资料」用）：苹果式滚轮，阳历 / 阴历（含闰月、大小月），下面实时显示对应农历 / 阳历和生肖
   农历换算和滚轮照搬今日特价页（special.js）的同一套，保证各处选出来的一样；12-07 客户：生日选择参考那个样式
   MemberBirth.open({ birth:'1990-01-01', cal:'solar'|'lunar', leap:false, onOk:function(v){ v = { birth, cal, leap, text } } }) */
(function (root) {
'use strict';
const RM = root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const pad = n => (n < 10 ? '0' : '') + n;

/* ================= 农历 1900–2049（和 special.js 一致） ================= */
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

let box = null, onOk = null;

/* ================= 滚轮 ================= */
const IH = 44;
let WY = null, WM = null, WD = null;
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
  box.querySelector('.bd-hint').textContent = s;
}
function bindAll(){
  bindWheel(WY, v => { sel.y = +v; buildMonths(); buildDays(); birthHint(); });
  bindWheel(WM, v => { sel.leap = String(v).startsWith('L'); sel.m = +String(v).replace('L', ''); buildDays(); birthHint(); });
  bindWheel(WD, v => { sel.d = +v; birthHint(); });
}

function syncCal(){ box.querySelectorAll('.bd-cal [role="radio"]').forEach(b => b.setAttribute('aria-checked', (b.dataset.bd === 'lunar') === (cal === 'lunar'))); }
function setCal(mode){
  if (cal === mode) return;
  if (mode === 'lunar'){ const r = solarToLunar(sel.y, sel.m, sel.d); sel = { y:r[0], m:r[1], d:r[2], leap:r[3] }; }
  else { const r = lunarToSolar(sel.y, sel.m, sel.d, sel.leap); sel = { y:r[0], m:r[1], d:r[2], leap:false }; }
  cal = mode; syncCal(); buildAll();
}
/** 显示用文字：阳历「1990年1月1日」/ 阴历「农历 1990年腊月初五」 */
function fmt(birth, c, leap){
  if (!birth) return '';
  const q = birth.split('-').map(Number);
  return c === 'lunar' ? `农历 ${q[0]}年${leap ? '闰' : ''}${LM[q[1] - 1]}月${LD(q[2])}` : `${q[0]}年${q[1]}月${q[2]}日`;
}

function close(){
  if (!box) return;
  const b = box; box = null;
  b.classList.remove('on');
  setTimeout(() => b.remove(), 260);
}
function open(o){
  if (box) return;
  o = o || {};
  onOk = o.onOk || null;
  cal = o.cal === 'lunar' ? 'lunar' : 'solar';
  if (o.birth){ const q = o.birth.split('-').map(Number); sel = { y:q[0], m:q[1], d:q[2], leap: cal === 'lunar' && !!o.leap }; }
  else sel = { y:1990, m:1, d:1, leap:false };
  box = document.createElement('div');
  box.className = 'bd';
  box.innerHTML = '<div class="bd-sh" role="dialog" aria-modal="true" aria-label="选择生日"><p class="bd-t">选择生日</p>' +
    '<div class="bd-cal" role="radiogroup" aria-label="历法"><button type="button" role="radio" data-bd="solar">阳历</button><button type="button" role="radio" data-bd="lunar">阴历</button></div>' +
    '<div class="bd-wheels"><div class="bd-band"></div><div class="wh" tabindex="0" aria-label="年，上下滑动选择"></div><div class="wh" tabindex="0" aria-label="月，上下滑动选择"></div><div class="wh" tabindex="0" aria-label="日，上下滑动选择"></div></div>' +
    '<p class="bd-hint"></p>' +
    '<div class="bd-duo"><button type="button" class="bd-no" data-bd="no">取消</button><button type="button" class="bd-ok" data-bd="ok">确定</button></div></div>';
  document.body.appendChild(box);
  const whs = box.querySelectorAll('.wh'); WY = whs[0]; WM = whs[1]; WD = whs[2];
  bindAll();
  box.addEventListener('click', e => {
    if (e.target === box) return close();
    const b = e.target.closest('[data-bd]'); if (!b) return;
    const k = b.dataset.bd;
    if (k === 'solar' || k === 'lunar') return setCal(k);
    if (k === 'no') return close();
    if (k === 'ok'){
      const v = { birth: sel.y + '-' + pad(sel.m) + '-' + pad(sel.d), cal: cal, leap: cal === 'lunar' && sel.leap };
      v.text = fmt(v.birth, v.cal, v.leap);
      const cb = onOk; close(); if (cb) cb(v);
    }
  });
  syncCal();
  void box.offsetWidth;
  box.classList.add('on');
  buildAll();
}

root.MemberBirth = { open: open, close: close, fmt: fmt };
})(window);
