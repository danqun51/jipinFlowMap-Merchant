/* 幸运抽奖页（抽奖链接）：配色跟随主题色（紫 / 蓝 / 粉），结构沿用旧版九宫格
   - 会员只看到自己能抽的礼品，不展示会员等级（等级由店家在会员列表内定，会员无感知）
   - 低频功能收到右上角：活动规则弹窗；分享面板（微信好友 / 朋友圈海报 / 保存二维码，member-share.js）
   - 结果三态全屏：中奖 show('win') / 没名额 show('soldout') / 已抽过 show('done')；中奖「立即领取」进入领取流程（member-draw-flow.js）
   - 链接直达：index.html#draw */
(function (root) {
  'use strict';

  const IMG = 'assets/draw/';
  /* 商户端「九宫格商品」第 1–8 档；left = 剩余名额（99 = 不限，不显示角标）
     img 用写实产品照（real/），模拟商户后台上传的实拍图；商户没传满 8 个时，空位自动补「谢谢惠顾」（thanks: true）：抽到算用掉次数，不中奖 */
  const PRIZES = [
    { slot: 1, name: '面部护理礼盒', price: 298, img: 'real/giftbox.png', left: 3 },
    { slot: 2, name: '补水面膜', price: 128, img: 'real/mask.png', left: 12 },
    { slot: 3, name: '保湿精华', price: 168, img: 'real/serum.png', left: 8 },
    { slot: 4, name: '爽肤水', price: 138, img: 'real/toner.png', left: 50 },
    { slot: 5, name: '眼周护理套装', price: 228, img: 'real/cream.png', left: 0 },
    { slot: 6, name: '洁面乳', price: 68, img: 'real/cleanser.png', left: 20 },
    { slot: 7, name: '谢谢惠顾', img: 'thanks.png', left: 99, thanks: true },
    { slot: 8, name: '防晒霜', price: 158, img: 'real/sunscreen.png', left: 30 }
  ];
  // 同一浏览器中的商户转发，按活动和奖品档位预览，保留普通抽奖入口。
  function merchantPreview() {
    const params=new URLSearchParams(location.search);
    const id=params.get('lotteryPreview');
    if(!id || location.hash!=='#draw')return null;
    try {
      const key='lottery-management-campaigns-v2';
      const rows=JSON.parse(localStorage.getItem(key+'-preview-sign')||localStorage.getItem(key)||'[]');
      const row=rows.find(a=>a.id===id&&(!a.type||a.type==='limited'));
      const config=row?.config;
      const items=config?.galleryProducts;
      const slot=Number(params.get('prizeSlot'));
      if(!Number.isInteger(slot)||slot<1||slot>8)return null;
      if(!Array.isArray(items)||!items.some(p=>Number(p.slotNumber)===slot))return null;
      const photos=['giftbox','cream','toner','mask','giftbox','serum','giftbox','sunscreen'];
      const prizes=photos.map((photo,i)=>{
        const item=items.find(p=>Number(p.slotNumber)===i+1);
        if(!item)return {slot:i+1,name:'谢谢惠顾',img:'thanks.png',thanks:true,left:99};
        const upload=typeof item.imageData==='string' && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(item.imageData)?item.imageData:'';
        return {slot:i+1,name:String(item.name||'抽奖好礼'),price:Number(item.price)||0,
          img:'real/'+photo+'.png',upload,left:Math.max(0,Number(item.stock||0)-Number(item.redeemed||0))};
      });
      const period=[config.drawStart,config.activityEnd].filter(Boolean).join(' 至 ');
      return {slot,prizes,period,title:String(row.title||'限时抽奖'),intro:String(config.introduction||''),count:Number(config.drawCount)||1};
    }catch(_){return null;}
  }
  const preview=merchantPreview();
  if(preview) PRIZES.splice(0,8,...preview.prizes);
  const imageOf=prize=>prize.upload||IMG+prize.img;
  function htmlText(value){
    const text=document.createElement('span');
    text.textContent=value;
    return text.innerHTML;
  }
  const RING = [0, 1, 2, 5, 8, 7, 6, 3];  // 3x3 网格顺时针位置，4 为中间按钮
  const STARS = 18;                        // 边框上闪烁的星星点数量
  const WINNERS = ['****9725 抽中面部护理礼盒', '****2210 抽中补水面膜', '****8834 抽中保湿精华', '****0071 抽中防晒霜'];
  const RULES = [
    preview ? htmlText((preview.period||'活动时间待设置')+'，每人 '+preview.count+' 次。') : '抽奖时间：' + root.MemberCampaigns.drawPeriod(true) + '，每人每天 1 次，签到可再得 1 次。',
    '中奖后请在领取时间内到店刷脸核销领取，礼品数量有限，抽完即止。',
    '同一手机号、同一微信视为同一会员；多个微信号重复参与的，门店有权不予核销。',
    '如对结果有疑问，请联系门店，以门店后台记录为准。'
  ];
  const ICON = {
    horn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10v4h4l6 4V6L7 10z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    rule: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 8h6M8 12h5"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>'
  };

  let page = null;
  let spinning = false;

  function sfx(name) { if (root.ncSfx) root.ncSfx(name); }

  function cellHtml(prize) {
    const tag = prize.left === 0 ? '<i class="out">已抽完</i>' : prize.left < 99 ? '<i>剩' + prize.left + '份</i>' : '';
    return '<div class="dz-cell' + (prize.left === 0 ? ' is-out' : '') + (prize.thanks ? ' is-thanks' : '') + '">' + tag + '<img src="' + imageOf(prize) + '" alt=""><b>' + htmlText(prize.name) + '</b></div>';
  }

  /* 星星点沿边框一圈均匀分布，时长 / 延迟错开，看起来是随机隐隐闪烁 */
  function starsHtml() {
    const stars = [];
    for (let i = 0; i < STARS; i++) {
      const t = i / STARS;
      const k = (t * 4) % 1 * 100;
      const pos = [[k, 0], [100, k], [100 - k, 100], [0, 100 - k]][Math.floor(t * 4)];
      const size = i % 3 === 0 ? 16 : 11;
      stars.push('<i style="left:' + pos[0] + '%;top:' + pos[1] + '%;width:' + size + 'px;height:' + size + 'px;' +
        'animation-duration:' + (1.6 + (i * 7 % 10) / 10) + 's;animation-delay:-' + ((i * 13 % 17) / 10) + 's"></i>');
    }
    return stars.join('');
  }

  function render() {
    page.innerHTML =
      '<header class="dz-bar">' +
        '<button class="dz-back" type="button" aria-label="返回">‹</button>' +
        '<div class="dz-tools"><button type="button" data-open="rule">' + ICON.rule + '规则</button>' +
        '<button type="button" data-share>' + ICON.share + '分享</button></div>' +
      '</header>' +
      '<div class="dz-hero"><img class="dz-float a" src="' + IMG + 'giftbox.png" alt=""><img class="dz-float b" src="' + IMG + 'star.png" alt="">' +
        '<h1>幸运大抽奖</h1><p>' + root.MemberCampaigns.drawPeriod() + ' · 每天 1 次</p></div>' +
      '<div class="dz-notice">' + ICON.horn + '<div><ul>' +
        WINNERS.concat(WINNERS[0]).map(function (w) { return '<li>恭喜会员' + w + '</li>'; }).join('') + '</ul></div></div>' +
      '<section class="dz-board"><div class="dz-stars">' + starsHtml() + '</div><div class="dz-grid"></div></section>' +
      '<p class="dz-hint"></p>' +
      '<section class="dz-card"><div class="dz-card-head"><h3>我的中奖记录</h3></div>' +
        '<div data-records><p class="dz-empty">还没有中奖记录，快去试试手气</p></div></section>' +
      sheetHtml();
    if(preview){
      page.classList.add('has-merchant-prize');
      page.querySelector('.dz-hero h1').textContent=preview.title;
      page.querySelector('.dz-hero p').textContent=(preview.period||'活动时间待设置')+' · 每人 '+preview.count+' 次';
      page.querySelector('.dz-notice div').textContent='本次推荐 · '+PRIZES[preview.slot-1].name;
    }
    page.querySelector('.dz-back').addEventListener('click', function () {
      if(preview && document.referrer && new URL(document.referrer).origin===location.origin && history.length>1){history.back();return;}
      if (root.goHome) root.goHome();
    });
    page.querySelector('[data-share]').addEventListener('click', function () { root.MemberShare.open(SHARE); });
    page.querySelectorAll('[data-open]').forEach(function (button) {
      button.addEventListener('click', function () { openSheet(button.getAttribute('data-open')); });
    });
    const sheet = page.querySelector('.dz-sheet');
    sheet.addEventListener('click', function (event) {
      if (event.target === sheet || event.target.closest('[data-close]')) closeSheet();
    });
    root.MemberDrawDemo.mount(page, restart);
    seedToday();
    paintGrid();
  }

  /* 今日已抽过：中奖记录先放上今天抽中的奖品（已领取带编号 / 未领取可继续领取） */
  let today = null;
  function seedToday() {
    const status = root.MemberDrawFlow.outcome() === 'done' ? root.MemberDrawFlow.today() : null;
    today = status ? { prize: PRIZES[1], record: null } : null;
    if (!today) return;
    if (status === 'claimed') {
      today.record = root.MemberDrawFlow.makeRecord(today.prize, '2026-12-03 09:12');
      addRecord(today.record);
    } else addPending();
    console.log('[DRAW] ⚙ seedToday:', status);
  }

  function addPending() {
    const box = page.querySelector('[data-records]');
    if (box.querySelector('.dz-empty')) box.innerHTML = '';
    const row = document.createElement('div');
    row.className = 'dz-record is-pending';
    row.innerHTML = '<img src="' + imageOf(today.prize) + '" alt=""><div><strong></strong>今天抽中，还没领取</div><span>去领取</span>';
    row.querySelector('strong').textContent = today.prize.name;
    row.addEventListener('click', claimToday);
    box.prepend(row);
  }

  function claimToday() {
    root.MemberDrawFlow.claim(today.prize, function (record) {
      today.record = record;
      const pending = page.querySelector('.dz-record.is-pending');
      if (pending) pending.remove();
      addRecord(record);
    });
  }

  /* 演示切换体验流程后从头开始：重画页面（清空中奖记录）并回到顶部 */
  function restart() {
    spinning = false;
    page.classList.remove('spinning');
    render();
    window.scrollTo(0, 0);
  }

  /* 活动规则弹窗 */
  function sheetHtml() {
    return '<div class="dz-sheet" hidden><div class="dz-sheet-card">' +
      '<div data-view="rule"><h3>活动规则</h3><ol>' + RULES.map(function (r) { return '<li>' + r + '</li>'; }).join('') + '</ol>' +
        '<button type="button" data-close>知道了</button></div>' +
      '</div></div>';
  }

  /* 分享内容：转发卡片 / 海报都用这一份 */
  const SHARE = preview ? {title:preview.title, desc:preview.intro||PRIZES[preview.slot-1].name, img:imageOf(PRIZES[preview.slot-1])} : { title: '幸运大抽奖 · 每天 1 次', desc: '护理礼盒、精华、面膜等你来抽，到店领取', img: IMG + 'giftbox.png' };

  function openSheet(view) {
    console.log('[DRAW] ▶ openSheet:', view);
    const sheet = page.querySelector('.dz-sheet');
    sheet.setAttribute('data-show', view);
    sheet.hidden = false;
  }

  function closeSheet() { page.querySelector('.dz-sheet').hidden = true; }

  function paintGrid() {
    page.querySelector('.dz-hint').innerHTML = preview ? '活动预览 · 每人 <b>'+preview.count+'</b> 次' : '今日剩余 <b>' + (today ? 0 : 1) + '</b> 次 · 签到可再得 1 次';
    const cells = [];
    for (let pos = 0; pos < 9; pos++) {
      cells.push(pos === 4
        ? '<button class="dz-cell dz-go' + (today ? ' is-done' : '') + '" type="button"' + (spinning ? ' disabled' : '') + '>' + (today ? '明天<br>再来' : '点击<br>抽奖') + '</button>'
        : cellHtml(PRIZES[RING.indexOf(pos)]));
    }
    const grid = page.querySelector('.dz-grid');
    grid.innerHTML = cells.join('');
    if(preview)grid.children[RING[preview.slot-1]].classList.add('is-recommended');
    grid.querySelector('.dz-go').addEventListener('click', start);
  }

  function ringCells() {
    const cells = page.querySelectorAll('.dz-grid > .dz-cell');
    return RING.map(function (pos) { return cells[pos]; });
  }

  /* 演示：中奖落在排最前、还有名额的礼品；没名额落在已抽完的格子；没抽中落在「谢谢惠顾」 */
  function pickTarget(outcome) {
    const hit = {
      win: function (p) { return p.left > 0 && !p.thanks; },
      soldout: function (p) { return p.left === 0; },
      thanks: function (p) { return p.thanks; }
    }[outcome];
    return Math.max(0, PRIZES.findIndex(hit));
  }

  /* 先授权（定位 / 手机号 / 头像昵称），再按演示结果开抽；已抽过不转盘直接提示 */
  function start() {
    if (spinning) return;
    root.MemberDrawFlow.ensureAuth(spin);
  }

  /* 已抽过：已领取 → 查看奖品详情；抽中未领取 → 继续领取 */
  function showDone() {
    const p = today.prize;
    if (!p) {
      root.MemberPopup.show('done', { kicker: '你今天已经抽过啦', big: '明天再来', extra: '每人每天 1 次，签到可再得 1 次', button: '好的' });
      return;
    }
    const claimed = !!today.record;
    console.log('[DRAW] ▶ showDone - claimed:', claimed);
    root.MemberPopup.show('done', {
      kicker: '你今天已经抽过啦', img: imageOf(p),
      big: claimed ? '明天再来' : '奖品还没领取',
      extra: '今天抽中「' + p.name + '」',
      button: claimed ? '查看我的奖品' : '继续领取',
      onClose: function () { if (claimed) root.MemberDrawDetail.open(today.record, root.MemberDrawFlow.close); else claimToday(); }
    });
  }

  function spin() {
    const outcome = root.MemberDrawFlow.outcome();
    console.log('[DRAW] ▶ spin - outcome:', outcome);
    if (today) {
      showDone();
      return;
    }
    spinning = true;
    page.classList.add('spinning');
    paintGrid();
    const cells = ringCells();
    const target = pickTarget(outcome);
    const total = 8 * 4 + target;
    let step = 0;
    (function tick() {
      cells[(step + 7) % 8].classList.remove('on');
      cells[step % 8].classList.add('on');
      sfx('tick');
      if (step === total) return land(cells[step % 8], PRIZES[target]);
      step += 1;
      const remain = total - step;
      setTimeout(tick, step < 6 ? 140 - step * 18 : remain < 10 ? 60 + (10 - remain) * 40 : 52);
    })();
  }

  function land(cell, prize) {
    cell.classList.add('hit');
    console.log('[DRAW] ✓ land:', prize.name);
    setTimeout(function () {
      spinning = false;
      page.classList.remove('spinning');
      if (prize.thanks) today = { prize: null, record: null };        // 谢谢惠顾：次数用完，没有奖品
      else if (prize.left !== 0) today = { prize: prize, record: null };   // 抽中即保留，今天次数用完
      paintGrid();
      if (prize.thanks) {
        root.MemberPopup.show('done', { kicker: '谢谢惠顾', img: imageOf(prize), big: '差一点就中了', extra: '明天再来试试手气', button: '好的' });
        return;
      }
      if (prize.left === 0) {
        root.MemberPopup.show('soldout', { kicker: '来晚了一步', big: '名额已经没有了', extra: prize.name + ' 已被抽完，换个时间再来试试', button: '知道了' });
        return;
      }
      root.MemberPopup.show('win', {
        kicker: '恭喜中奖', unit: '', amount: '', big: prize.name, img: imageOf(prize), extra: '点击领取，奖品才会为你保留', button: '立即领取',
        onClose: function () { addPending(); claimToday(); }   // 中途退出 / 领取失败，记录里仍可「去领取」
      });
    }, 900);
  }

  /* 领取成功后插入中奖记录：带抽奖编号（可复制），点整行进中奖详情 */
  function addRecord(record) {
    const box = page.querySelector('[data-records]');
    if (box.querySelector('.dz-empty')) box.innerHTML = '';
    const row = document.createElement('div');
    row.className = 'dz-record';
    row.innerHTML = '<img src="' + imageOf(record.prize) + '" alt=""><div><strong></strong>' + root.MemberDrawDetail.noHtml(record.no) + '</div><span>待核销</span>';
    row.querySelector('strong').textContent = record.prize.name;
    root.MemberDrawDetail.bindCopy(row);
    row.addEventListener('click', function () { root.MemberDrawDetail.open(record, root.MemberDrawFlow.close); });
    box.prepend(row);
  }

  function boot() {
    page = document.getElementById('pageDraw');
    if (!page) return;
    render();
    /* 链接直达：index.html#draw 直接打开抽奖页 */
    if (location.hash === '#draw') {
      const entry = document.querySelector('a[data-act="draw"]');
      if (entry) setTimeout(function () { entry.click(); }, 0);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
