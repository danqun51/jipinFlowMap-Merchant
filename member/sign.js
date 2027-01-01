(function(){
  'use strict';

  var LEVELS = [
    {id:1, short:'未登录', point:0,  cash:0},
    {id:2, short:'10 分', point:10, cash:0.10},
    {id:3, short:'20 分', point:20, cash:0.15},
    {id:4, short:'30 分', point:30, cash:0.19},
    {id:5, short:'40 分', point:40, cash:0.25},
    {id:6, short:'50 分', point:50, cash:0.30},
    {id:7, short:'60 分', point:60, cash:0.40},
    {id:8, short:'80 分', point:80, cash:0.50}
  ];

  var SCENES = [
    {id:'signoff', label:'签到关闭 · 提示活动暂未开放'},
    {id:'quizoff', label:'答题关闭 · 直接签到拿奖励'},
    {id:'strict',  label:'严格答题 · 全对才发，错则不补'},
    {id:'loose',   label:'宽松答题 · 答错修正后仍可领'},
    {id:'open',    label:'开卷答题 · 题目带答案提示'},
    {id:'done',    label:'已签到 · 点日期看当日所得'},
    {id:'pointoff',label:'积分关闭 · 只发佣金'},
    {id:'cashoff', label:'现金关闭 · 只发积分'},
    {id:'bothoff', label:'积分现金双关 · 活动暂停'},
    {id:'logout',  label:'未登录 · 需先登录再签到'},
    {id:'share',   label:'分享有奖 · 有效分享得佣金'}
  ];

  /* 每次签到按配置抽一道题。保留原始分类，供历史快照和图库图片识别使用。 */
  var QUIZ = [
    /* —— 店铺地址熟悉题库 —— */
    {go:'store', cat:'店铺地址', pt:'会员礼品到集逍美妆领取', pc:'会员礼品统一到集逍美妆门店领取，不提供线上邮寄。\n门店地址：广州市白云区谢家庄和邱七巷 8 号。', img:'assets/draw/real/giftbox.png', q:'妮采会员礼品到哪家门店领取？', opts:['集逍美妆','妮采官方旗舰店','线上邮寄到家'], a:0, hint:'集逍美妆，广州市白云区谢家庄和邱七巷 8 号。'},
    {go:'store', cat:'店铺地址', pt:'集逍美妆 · 广州白云店', pc:'门店位于广东省广州市白云区谢家庄和邱七巷 8 号，欢迎到店体验新品。', img:'assets/draw/real/cream.png', q:'集逍美妆门店在哪个城市？', opts:['广州','深圳','上海'], a:0, hint:'广东省广州市白云区谢家庄和邱七巷 8 号。'},
    {go:'store', cat:'店铺地址', pt:'门店营业时间', pc:'每天 10:00 - 22:00 营业，节假日照常。\n打烊后无法核销领取，请在营业时间内到店。', q:'门店营业时间是 10:00 - 22:00，对吗？', opts:['是','否'], a:0, yn:true, hint:'10:00 - 22:00，打烊后无法核销领取。'},
    /* —— 活动宣传题库 —— */
    {go:'sign', cat:'活动宣传', pt:'签到领现金 · 12 月活动', pc:'活动时间：2026 年 12 月 1 日 — 12 月 31 日。\n每天 00:00 重置，答对 1 题就能领积分和现金。', img:'assets/draw/real/serum.png', q:'本期签到活动截止到哪一天？', opts:['12 月 15 日','12 月 31 日','长期有效'], a:1, hint:'2026 年 12 月 1 日 — 12 月 31 日，每日 00:00 重置。'},
    {go:'sign', cat:'活动宣传', pt:'每天签到 1 次', pc:'签到每天可以签 1 次，次日 00:00 重置。\n连签 7 天还能开惊喜礼盒。', q:'签到活动每天可以签到几次？', opts:['1 次','2 次','3 次'], a:0, hint:'每天 1 次，次日 00:00 重置。'},
    {go:'draw', cat:'活动宣传', pt:'中奖领取须知', pc:'幸运抽奖中奖后，须本人到店领取，到店时核对本人手机号。', img:'assets/draw/real/giftbox.png', q:'中奖后必须本人到店领取，对吗？', opts:['是','否'], a:0, yn:true, hint:'仅限本人到店领取，需核对本人手机号。'},
    /* —— 产品知识题库 —— */
    {go:'cleanser', cat:'产品知识', pt:'新品 · 氨基酸净透洁面乳', pc:'妮采氨基酸净透洁面乳，规格 100g，温和洁净不紧绷，敏感肌也能用。\n到店可免费试用。', img:'assets/draw/real/cleanser.png', q:'妮采氨基酸净透洁面乳的净含量是多少？', opts:['50g','100g','150g'], a:1, hint:'规格为 100g，温和洁净不紧绷。'},
    {go:'gift', cat:'产品知识', pt:'会员礼品 ¥0 领', pc:'会员礼品免费领取，不用花钱。\n到店刷脸核销，店员核销后就能拿走。', img:'assets/draw/real/giftbox.png', q:'会员礼品需要花钱购买吗？', opts:['免费领取','9.9 元','68 元'], a:0, hint:'会员礼品 ¥0 领取，到店核销即可。'},
    /* —— 图库产品：店家从商品图库选一张产品图出题 —— */
    {go:'serum', cat:'图库产品', img:'assets/draw/real/serum.png', q:'图中这瓶「冬日修护精华」的容量是多少？', opts:['15ml','30ml','50ml'], a:1, hint:'冬日修护精华 30ml，到店可免费试用。'},
    {go:'cleanser', cat:'图库产品', img:'assets/draw/real/cleanser.png', q:'图中这款洁面乳主打什么？', opts:['美白','温和清洁','祛痘'], a:1, hint:'氨基酸净透洁面乳，温和清洁不紧绷。'},
    {go:'gift', cat:'图库产品', img:'assets/draw/real/giftbox.png', q:'图中这个礼盒，会员每月可以免费领取，对吗？', opts:['是','否'], a:0, yn:true, hint:'会员礼盒每月免费领取，到店核销即可。'},
    {go:'gift', cat:'产品知识', pt:'到店领礼品流程', pc:'到店领取礼品时报手机号，店员核对通过后发放。', q:'到店领取礼品时要核对手机号，对吗？', opts:['是','否'], a:0, yn:true, hint:'报手机号，由店员核对后发放。'}
  ];

  var QCATS = [
    { id:'store', label:'店铺宣传', weight:35, color:'#a32e55' },
    { id:'activity', label:'活动答题', weight:21, color:'#6f598c' },
    { id:'product', label:'产品知识', weight:14, color:'#a36c2f' },
    { id:'limited', label:'限时活动链接', weight:20, color:'#4a7266' },
    { id:'unlimited', label:'不限时活动链接', weight:10, color:'#4b6f91' }
  ];
  var LINK_GROUPS = {
    limited: ['presale','lottery','beauty','points'],
    unlimited: ['special','gift']
  };

  /* 活动 → 单品（正式版取商户活动配置）；tq / to / ta 是可修改的参考题。 */
  var LINK_ACTS = {
    special: { name:'今日特价', label:'特价活动', page:'special.html', items:[
      {id:'facial', name:'焕亮净肤管理', price:'520', img:'assets/draw/real/mask.png', tq:'「焕亮净肤管理」特价一套包含几次护理？', to:['3 次','5 次','10 次'], ta:1},
      {id:'lifting', name:'面部紧致护理', price:'238', img:'assets/draw/real/toner.png', tq:'「面部紧致护理」今日特价多少钱？', to:['¥238','¥398','¥520'], ta:0},
      {id:'serum', name:'玻尿酸修护精华 30ml', price:'99', img:'assets/draw/real/serum.png', tq:'「玻尿酸修护精华」是多少毫升的？', to:['15ml','30ml','50ml'], ta:1}
    ]},
    presale: { name:'预售', label:'预售活动', page:'presale.html', items:[
      {id:'products', name:'日常好物双享礼', price:'1.88', img:'assets/draw/real/giftbox.png', tq:'「日常好物双享礼」预售价是多少？', to:['¥1.88','¥19.9','¥198'], ta:0},
      {id:'projects', name:'焕亮紧致护理组合', price:'520', img:'assets/draw/real/cream.png', tq:'「焕亮紧致护理组合」包含哪两项护理？', to:['焕亮净肤 + 面部紧致','补水 + 美白','祛痘 + 修复'], ta:0},
      {id:'goods', name:'日常好物两件套', price:'199', img:'assets/draw/real/cleanser.png', tq:'「日常好物两件套」预售价是多少？', to:['¥99','¥199','¥299'], ta:1}
    ]},
    beauty: { name:'最惠变美项目', label:'项目活动', page:'', items:[
      {id:'hydra', name:'水光焕颜护理', price:'168', img:'assets/draw/real/serum.png', tq:'「水光焕颜护理」会员到店体验价低至几折？', to:['2.5 折','5 折','8 折'], ta:0}
    ]},
    lottery: { name:'抽奖活动', page:'index.html?frame=0#draw', items:[
      {id:'anniversary', name:'妮采十周年感恩回馈抽奖', img:'assets/draw/real/giftbox.png', tq:'参加本期抽奖，中奖后应去哪里领取奖品？', to:['妮采门店','线上商城','任意商场'], ta:0}
    ]},
    gift: { name:'每月领取', page:'gift.html', items:[
      {id:'monthly', name:'会员礼盒', price:'0', img:'assets/draw/real/giftbox.png', tq:'本月免费礼品要怎样领取？', to:['会员到店领取','付邮费后寄送','任意门店购买'], ta:0}
    ]},
    points: { name:'积分兑换', page:'', items:[
      {id:'redeem-gift', name:'会员积分礼品', img:'assets/draw/real/giftbox.png', tq:'在积分兑换活动中，用什么兑换会员礼品？', to:['会员积分','签到佣金','抽奖次数'], ta:0}
    ]}
  };
  /* 其他题目关联的入口（店家出题时选：门店 / 活动 / 产品 / 礼品），答题时显示成同款金色卡，点进去找答案
     to 是在签到页上打开的地址；rule 表示打开本页的签到规则 */
  var GO = {
    store: {tag:'门店', name:'集逍美妆 · 广州白云店', sub:'白云区谢家庄和邱七巷 8 号 · 10:00-22:00', ico:'store', btn:'看门店', to:'index.html?frame=0#stores'},
    sign: {tag:'活动', name:'签到领现金 · 12 月活动', sub:'12.1 — 12.31 · 连签 7 天开惊喜礼盒', img:'assets/draw/coin.png', btn:'看规则', rule:true},
    draw: {tag:'活动', name:'幸运抽奖', sub:'每天 1 次 · 护理礼盒、精华、面膜', img:'assets/draw/real/giftbox.png', btn:'去看看', to:'index.html?frame=0#draw'},
    cleanser: {tag:'产品', name:'氨基酸净透洁面乳 100g', sub:'妮采 · 温和清洁', img:'assets/draw/real/cleanser.png', btn:'产品详情', to:'product-cleanser.html'},
    serum: {tag:'产品', name:'玻尿酸修护精华 30ml', price:'99', sub:'今日特价同款 · 到店可试用', img:'assets/draw/real/serum.png', btn:'产品详情', to:'special.html?item=goods'},
    gift: {tag:'会员礼品', name:'每月免费领取 · 会员礼盒', price:'0', sub:'会员免费领 · 到店核销', img:'assets/draw/real/giftbox.png', btn:'去看看', to:'claim.html'}
  };
  var STORE_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5L5.6 4.8A1.2 1.2 0 016.7 4h10.6a1.2 1.2 0 011.1.8L20 9.5"/><path d="M4 9.5c0 1.4 1.1 2.5 2.7 2.5S9.3 10.9 9.3 9.5c0 1.4 1.2 2.5 2.7 2.5s2.7-1.1 2.7-2.5c0 1.4 1.1 2.5 2.6 2.5S20 10.9 20 9.5"/><path d="M5.5 12v7.2h13V12M10 19.2v-4.2h4v4.2"/></svg>';
  /** 题目的入口卡：活动链接题 → 挂的单品；其他 → GO 里关联的入口 */
  function entryOf(item){
    var campaigns = window.MemberCampaigns;
    var lk = linkOf(item);
    if(lk) return { go:lk.act === 'special' ? 'item' : 'activity', tag:lk.a.name, name:lk.it.name, price:lk.it.price, img:lk.it.img,
      to:campaigns.itemUrl(lk.act, lk.it.id), activity:lk.act, soon:lk.a.name + '页面筹备中', title:lk.it.name };
    var g = item && GO[item.go];
    var activity = { sign:'sign', draw:'lottery', gift:'gift' }[item && item.go];
    return g ? Object.assign({}, g, {go:item.go, activity:activity, title:g.name}) : null;
  }
  function linkOf(item){
    var a = item && item.link && LINK_ACTS[item.link.act];
    if(!a) return null;
    for(var i=0;i<a.items.length;i++) if(a.items[i].id === item.link.item) return { act:item.link.act, a:a, it:a.items[i] };
    return null;
  }
  /* 店家预设的活动链接题：每个单品一题（正式版是店家自己选单品、自己编） */
  (function(){
    var keys = Object.keys(LINK_ACTS);
    for(var k=0;k<keys.length;k++){
      var a = LINK_ACTS[keys[k]];
      for(var i=0;i<a.items.length;i++){
        var it = a.items[i];
        QUIZ.push({cat:'活动链接', link:{act:keys[k], item:it.id}, q:it.tq, opts:it.to.slice(0), a:it.ta, hint:'答案在「' + a.name + ' · ' + it.name + '」里'});
      }
    }
  })();

  var YEAR = 2026, MONTH = 12, TODAY = '2026-12-03';
  var EN_M = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  var V = { y: YEAR, m: MONTH };   /* 日历当前查看的年月 */
  var pickY = YEAR;                /* 月份选择器里的年份 */
  var WEEK = ['日','一','二','三','四','五','六'];

  /* 按序号取一道题做快照（演示数据用，让历史记录点开有内容可看） */
  function seedQuiz(i){
    var it = QUIZ[i % QUIZ.length];
    return {cat:it.cat, q:it.q, opts:it.opts.slice(0), a:it.a, yn:!!it.yn, img:it.img || '', link:it.link || null, go:it.go || ''};
  }

  /* 演示用签到记录：11 月分四段、12 月初两天，断签日故意留空，便于看多种状态 */
  var params = new URLSearchParams(location.search);
  var invited = params.get('invite') === 'friend';
  var signedKey = invited ? 'nicai_invited_signed_today' : 'nicai_signed_today';
  function seedSign(useSession){
    var segs = [
      ['2026-11-01','2026-11-05'],
      ['2026-11-08','2026-11-14'],
      ['2026-11-17','2026-11-23'],
      ['2026-11-25','2026-11-29'],
      ['2026-12-01','2026-12-02']
    ];
    var o = {}, i, a, b, n = 0, qs;
    for(i=0;i<segs.length;i++){
      a = new Date(segs[i][0].replace(/-/g,'/'));
      b = new Date(segs[i][1].replace(/-/g,'/'));
      while(a <= b){
        qs = seedQuiz(n++);
        o[fmt(a)] = Object.assign(qs, {point:30, cash:0.19, pick:qs.a});
        a.setDate(a.getDate()+1);
      }
    }
    if(invited) o = {};
    try {
      var t = useSession && JSON.parse(sessionStorage.getItem(signedKey) || 'null');
      if(t) o[TODAY] = Object.assign(t, {point:t.point || 0, cash:t.cash || 0});
    } catch(e){}
    return o;
  }

  /* 演示用失败记录：11 月两天答错，日历上留「失败」痕迹；
     每条带上当时答错的题、选错的项和失败原因，点开能复盘 */
  function seedFail(){
    if(invited) return {};
    var q1 = seedQuiz(6), q2 = seedQuiz(3);
    return {
      '2026-11-16': {
        reason: '严格模式：答错即判定失败，本次不发奖励',
        cat: q1.cat, q: q1.q, opts: q1.opts, a: q1.a, pick: 2
      },
      '2026-11-24': {
        reason: '答错后重答机会已用完，当日未获得奖励',
        cat: q2.cat, q: q2.q, opts: q2.opts, a: q2.a, pick: 0
      }
    };
  }

  function defaultQuestionSettings(){
    var settings = { enabled:{}, weights:{}, activities:{} };
    QCATS.forEach(function(cat){
      settings.enabled[cat.id] = true;
      settings.weights[cat.id] = cat.weight;
    });
    Object.keys(LINK_ACTS).forEach(function(id){ settings.activities[id] = true; });
    return settings;
  }

  var S = {
    level: 4,
    signOn: true, quizOn: true, mode: 'strict',
    pointOn: true, cashOn: true, shareOn: true, qualOff: false,
    retryOn: true, retryMax: 1, retryUsed: 0, failMsg: '', followed: false,
    questionSettings: defaultQuestionSettings(), customQ: null,
    signed: seedSign(true),
    failed: seedFail(),
    guestTried: false, shareReward: 0,
    logged: true, phone: '', nick: '', avatar: false
  };

  var Q = {list:[], idx:0, picked:-1, locked:false, wrong:0};

  function $(id){ return document.getElementById(id); }
  function escapeText(value){
    return String(value).replace(/[&<>"']/g, function(c){
      return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
    });
  }
  function pad(n){ return n<10 ? '0'+n : ''+n; }
  function money(n){ return n.toFixed(2); }
  function lv(){ return LEVELS[S.level-1]; }
  function isGuest(){ return !S.logged; }
  function todaySigned(){ return !!S.signed[TODAY]; }
  function fmt(d){ return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }

  var tTimer = null;
  function toast(msg){
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('on');
    if(tTimer) clearTimeout(tTimer);
    tTimer = setTimeout(function(){ t.classList.remove('on'); }, 2000);
  }
  /* 走 .scrim 的弹窗（演示抽屉在 body 层，自己带底色，不在此列） */
  var SCRIM_IDS = ['maskQuiz','maskOk','maskDone','maskRule','maskFail','maskMonth'];
  /* 除了 exceptId 之外，还有没有别的弹窗开着？有就继续压着遮罩 */
  function scrimSync(exceptId){
    var any = false, quiz = false;
    for(var i=0;i<SCRIM_IDS.length;i++){
      if(SCRIM_IDS[i] === exceptId) continue;
      if($(SCRIM_IDS[i]).className.indexOf('on') >= 0){
        any = true;
        if(SCRIM_IDS[i] === 'maskQuiz') quiz = true;   /* 答题这一层压得更狠 */
      }
    }
    var sc = $('scrim');
    if(any) sc.classList.add('on'); else sc.classList.remove('on');
    if(quiz) sc.classList.add('deep'); else sc.classList.remove('deep');
  }
  function openMask(id){
    var el = $(id);
    el.classList.remove('out');       /* 上一次退场没走完就又被叫起来 */
    el.classList.add('on');
    if(id === 'maskDemo'){ $('demoFab').style.display = 'none'; return; }
    scrimSync('');
  }
  /* 关弹窗默认走 260ms 退场：内容淡出/下滑，遮罩交给 scrimSync 判断要不要跟着淡出。
     弹窗之间切换时，调用方要**先开新的再关旧的**，遮罩才会一直亮着不闪 */
  function closeMask(id, instant){
    var el = $(id);
    if(!el || el.className.indexOf('on') < 0) return;
    if(instant){
      el.classList.remove('out');
      el.classList.remove('on');
      if(id === 'maskDemo') $('demoFab').style.display = 'flex';
      scrimSync('');
      return;
    }
    el.classList.add('out');
    if(id !== 'maskDemo') scrimSync(id);   /* 没有别的弹窗了就让遮罩同步淡出 */
    setTimeout(function(){
      el.classList.remove('out');
      el.classList.remove('on');
      if(id === 'maskDemo') $('demoFab').style.display = 'flex';
      /* 自己真正退场后再核一次：上一个弹窗可能刚走完，遮罩要跟着收 */
      if(id !== 'maskDemo') scrimSync('');
    }, 260);
  }
  function closeAll(){
    var ids = ['maskQuiz','maskOk','maskDone','maskRule','maskFail','maskMonth','maskRec','maskDemo'];
    for(var i=0;i<ids.length;i++) closeMask(ids[i], true);
  }

  /* ---------- 连续天数 ---------- */
  function calcStreak(){
    var d = new Date(YEAR, MONTH-1, 3);
    if(!S.signed[fmt(d)]) d.setDate(d.getDate()-1);
    var n = 0;
    while(S.signed[fmt(d)]){
      n++;
      d.setDate(d.getDate()-1);
    }
    return n;
  }

  /* ---------- 日历 ---------- */
  function buildCal(){
    var html = '';
    var first = new Date(V.y, V.m-1, 1).getDay();
    var days = new Date(V.y, V.m, 0).getDate();
    var prevDays = new Date(V.y, V.m-1, 0).getDate();

    for(var i=first-1;i>=0;i--){
      html += '<div class="cell out"><span class="d">'+(prevDays-i)+'</span><em class="t"></em></div>';
    }
    for(var d=1;d<=days;d++){
      var key = V.y+'-'+pad(V.m)+'-'+pad(d);
      var cls = 'cell';
      if(S.signed[key]) cls += ' done';
      if(key === TODAY) cls += ' today';
      if(S.failed[key]) cls += ' fail';
      else if(!S.signed[key] && key <= TODAY) cls += ' past';
      var tag = '';
      if(S.signed[key]){
        var rec = S.signed[key];
        var tp = rec.point ? ('+'+rec.point+'分') : '';
        var tc = rec.cash ? ('¥'+money(rec.cash)) : '';
        tag = (tp ? '<b>'+tp+'</b>' : '') + (tc ? '<i>'+tc+'</i>' : '');
        if(!tag) tag = '已签';
      } else if(S.failed[key]) tag = '失败';
      else if(key <= TODAY) tag = '未签';
    html += '<div class="'+cls+'" data-date="'+key+'"><span class="d">'+d+'</span><em class="t">'+tag+'</em></div>';
    }
    var rows = Math.ceil((first + days) / 7);
    var rest = rows * 7 - (first + days);
    for(var k=1;k<=rest;k++){
      html += '<div class="cell out"><span class="d">'+k+'</span><em class="t"></em></div>';
    }
    $('calGrid').innerHTML = html;
  }

  /* ---------- 统计 ---------- */
  function renderStat(){
    var p = 0, c = 0;
    for(var k in S.signed){
      if(!S.signed.hasOwnProperty(k)) continue;
      if(k.indexOf(YEAR+'-'+pad(MONTH)) !== 0) continue;
      p += S.signed[k].point || 0;
      c += S.signed[k].cash || 0;
    }
    c += S.shareReward;
    $('heroStreak').textContent = calcStreak();
    $('heroPoint').textContent = p;
    $('heroCash').textContent = '¥' + money(c);
  }

  function isCurMonth(){ return V.y === YEAR && V.m === MONTH; }

  function renderHead(){
    $('calEn').textContent = EN_M[V.m-1];
    $('calCn').textContent = V.y + ' 年 ' + V.m + ' 月';
    $('calNext').disabled = (V.y === YEAR && V.m >= MONTH);
  }

  function shiftMonth(n){
    var d = new Date(V.y, V.m-1+n, 1);
    V.y = d.getFullYear();
    V.m = d.getMonth()+1;
    renderAll();
  }

  function renderMonthPicker(){
    $('mYear').textContent = pickY + ' 年';
    var h = '';
    for(var i=1;i<=12;i++){
      var on = (pickY === V.y && i === V.m) ? ' on' : '';
      var fu = (pickY > YEAR || (pickY === YEAR && i > MONTH)) ? ' future' : '';
      h += '<button class="m-cell'+on+fu+'" data-m="'+i+'" type="button">'+i+' 月</button>';
    }
    $('mGrid').innerHTML = h;
  }

  function renderBtn(){
    var b = $('signBtn'), tip = $('ctaTip');
    tip.style.display = '';

    /* 非当月：引导回本月 */
    if(!isCurMonth()){
      b.textContent = '回到本月';
      b.className = 'sign-btn back';
      b.setAttribute('data-back','1');
      tip.innerHTML = '正在查看 ' + V.y + ' 年 ' + V.m + ' 月';
      return;
    }
    b.removeAttribute('data-back');

    if(S.failed[TODAY]){
      b.textContent = '今日签到失败';
      b.className = 'sign-btn dead';
      tip.innerHTML = '本次未答对，明天再来';
      return;
    }

    if(!S.signOn){
      b.textContent = '签到已暂停';
      b.className = 'sign-btn dead';
      tip.innerHTML = '活动暂未开放，请留意后续通知';
      return;
    }
    if(!S.pointOn && !S.cashOn){
      b.textContent = '活动已暂停';
      b.className = 'sign-btn dead';
      tip.innerHTML = '积分和现金奖励都已关闭，活动暂停中';
      tip.style.display = '';
      return;
    }
    if(todaySigned()){
      b.textContent = '今日已签到';
      b.className = 'sign-btn dead';
      /* 已领多少不再重复说第三遍：hero 卡里本月积分/佣金写着，
         签到成功的弹窗里也刚说过，按钮上方再来一行就是啰嗦 */
      tip.innerHTML = '';
      tip.style.display = 'none';
      return;
    }
    b.textContent = '立即签到';
    b.className = 'sign-btn';
    /* 「今日可得 30 积分 · ¥0.19 佣金」整条不要了（v228）：
       答题面板的头部徽章已经写着这题值多少，底部再来一遍纯属重复。
       其他状态的提示（失败原因 / 非当月 / 暂停）还留着，只清空这一种 */
    tip.innerHTML = '';
    tip.style.display = 'none';
  }

  function renderAll(){
    buildCal();
    renderHead();
    renderStat();
    renderBtn();
    renderHistNum();
  }

  /* ---------- 签到历史 ---------- */
  var WD = ['周日','周一','周二','周三','周四','周五','周六'];
  /* 已签到 + 失败，合成一条时间线，按日期倒序 */
  function histTimeline(){
    var arr = [], k, r, f;
    for(k in S.signed){
      r = S.signed[k];
      arr.push({d:k, point:r.point, cash:r.cash, st:'ok', cat:r.cat, q:r.q, opts:r.opts, a:r.a, pick:r.pick});
    }
    for(k in S.failed){
      f = S.failed[k];
      if(!f || typeof f !== 'object'){ f = {}; }
      arr.push({d:k, st:'fail', reason:f.reason || '', cat:f.cat, q:f.q, opts:f.opts, a:f.a, pick:f.pick});
    }
    arr.sort(function(a,b){ return a.d < b.d ? 1 : (a.d > b.d ? -1 : 0); });
    return arr;
  }
  function renderHistNum(){
    var n = 0, k;
    for(k in S.signed) n++;
    $('histNum').textContent = n ? '共 ' + n + ' 次' : '暂无记录';
  }
  /* 时间筛选：和「抽奖记录」页同一套
     histDate 存筛选值（'2026' / '2026-12' / '2026-12-03'，空串=不限），histMode 记粒度 */
  var histDate = '', histMode = 'day', histTab = 'all';
  /* 一屏只给一页，滚到底再续下一页——一次性铺完 26 条太长了 */
  var HIST_PAGE = 10, histPage = 1, histLoading = false, histTotal = 0;
  function rowHtml(item){
    var d = new Date(item.d.replace(/-/g,'/'));
    /* 只有失败那行能点开看答错的题；成功行不给入口，也不显示箭头 */
    var openable = (item.st !== 'ok');
    return '<div class="hp-row' + (openable ? ' tap' : '') + '"' +
      (openable ? ' data-k="' + item.d + '"' : '') + '><div class="hp-l">' +
      '<p class="hp-d">' + pad(d.getMonth()+1) + '月' + pad(d.getDate()) + '日<i>' + WD[d.getDay()] + '</i></p>' +
      (item.st === 'ok'
        ? '<p class="hp-r"><b>+' + item.point + '</b>积分<i class="dot"></i><b>&#165;' + money(item.cash) + '</b></p>'
        : '<p class="hp-r">答题未通过，当日未获得奖励</p>') +
      '</div>' +
      (item.st === 'ok' ? '<span class="hp-s ok">已签到</span>' : '<span class="hp-s fail">失败</span>') +
      (openable ? '<i class="hp-chev">&#8250;</i>' : '') +
      '</div>';
  }
  function histMatch(d){
    if(!histDate) return true;
    if(histMode === 'year') return d.slice(0,4) === histDate;
    if(histMode === 'month') return d.slice(0,7) === histDate;
    return d === histDate;
  }
  function renderHist(){
    var all = histTimeline(), scoped = [], arr = [], i, item, d, ym, curM = '', html = '', tp = 0, tc = 0, n = 0;
    for(i=0;i<all.length;i++){
      if(histMatch(all[i].d)) scoped.push(all[i]);
    }
    /* 汇总按「当前时间范围」算，不跟着 tab 走——切到失败签到不该把上面三个数字清零 */
    for(i=0;i<scoped.length;i++){
      if(scoped[i].st === 'ok'){ tp += scoped[i].point || 0; tc += scoped[i].cash || 0; n++; }
    }
    for(i=0;i<scoped.length;i++){
      if(histTab === 'ok' && scoped[i].st !== 'ok') continue;
      if(histTab === 'fail' && scoped[i].st !== 'fail') continue;
      arr.push(scoped[i]);
    }
    histTotal = arr.length;
    if(histPage * HIST_PAGE < arr.length){ arr = arr.slice(0, histPage * HIST_PAGE); }
    /* 筛选条上已经写明看的是哪段时间，汇总不再重复一遍前缀；不限时才叫「累计」 */
    var pre = histDate ? '' : '累计';
    $('histSum').innerHTML =
      '<div><b>' + n + '</b><span>' + pre + '签到</span></div>' +
      '<div><b>' + tp + '</b><span>' + pre + '积分</span></div>' +
      '<div><b>&#165;' + money(tc) + '</b><span>' + pre + '佣金</span></div>';

    /* 不限时间、或按年查：按月分组；按月/按日都落在同一个月，直接一整张卡 */
    if(!histDate || histMode === 'year'){
      for(i=0;i<arr.length;i++){
        item = arr[i];
        d = new Date(item.d.replace(/-/g,'/'));
        ym = d.getFullYear() + ' 年 ' + (d.getMonth()+1) + ' 月';
        if(ym !== curM){
          if(curM) html += '</div>';
          html += '<p class="hp-m">' + ym + '</p><div class="hp-card">';
          curM = ym;
        }
        html += rowHtml(item);
      }
      if(curM) html += '</div>';
    } else {
      for(i=0;i<arr.length;i++) html += rowHtml(arr[i]);
      if(arr.length) html = '<div class="hp-card">' + html + '</div>';
    }
    if(!arr.length){
      if(histTab === 'ok'){
        html = '<p class="hp-empty">' + (histDate ? '这段时间没有成功签到' : '还没有成功签到记录') + '</p>';
      }else if(histTab === 'fail'){
        html = '<p class="hp-empty">' + (histDate ? '这段时间没有失败签到' : '还没有失败签到记录') + '</p>';
      }else{
        html = '<p class="hp-empty">' +
          (histDate
            ? (histMode === 'day' ? '这一天还没有签到记录' : '这个时间段还没有签到记录')
            : '还没有签到记录，明天开始吧') + '</p>';
      }
    }
    /* 底部状态：还有下一页就摆个「上拉加载」，到底了给一句话收尾 */
    if(arr.length && histTotal > HIST_PAGE){
      html += histPage * HIST_PAGE < histTotal
        ? '<div class="hp-more" id="histMore"><i class="hp-spin"></i>上拉加载更多</div>'
        : '<div class="hp-more end">没有更多了</div>';
    }
    $('histList').innerHTML = html;
  }
  /* 触底续一页：数据在本地，这里只是把「翻页」这件事演出来 */
  function loadMoreHist(){
    if(histLoading || histPage * HIST_PAGE >= histTotal) return;
    histLoading = true;
    var m = $('histMore');
    if(m){ m.className = 'hp-more loading'; m.innerHTML = '<i class="hp-spin"></i>加载中'; }
    var sc = document.getElementsByClassName('hp-scroll')[0], keep = sc ? sc.scrollTop : 0;
    setTimeout(function(){
      histPage++;
      renderHist();
      histLoading = false;
      if(sc) sc.scrollTop = keep;
    }, 320);
  }
  function syncDateUI(){
    var label = '', p;
    if(histDate){
      p = histDate.split('-');
      if(histMode === 'year'){ label = p[0] + '年'; }
      else if(histMode === 'month'){ label = p[0] + '年' + (+p[1]) + '月'; }
      else{ label = p[0] + '年' + (+p[1]) + '月' + (+p[2]) + '日'; }
    }
    $('dateText').textContent = label || '请选择年、月、日';
    if(histDate){
      $('datePick').setAttribute('data-set','1');
      $('dateClear').setAttribute('data-show','1');
    }else{
      $('datePick').removeAttribute('data-set');
      $('dateClear').removeAttribute('data-show');
    }
  }
  function refreshHist(){
    histPage = 1;
    renderHist();
    var sc = document.getElementsByClassName('hp-scroll')[0];
    if(sc) sc.scrollTop = 0;
  }

  /* ---------- 时间滚轮（和抽奖记录页同一套：按年 / 按月 / 按日） ---------- */
  var PK_H = 44, PK_YEARS = [];
  var pkSel = { y: 0, m: 1, d: 1 }, pkMode = 'day', pkLock = false;
  function pkInitYears(){
    var arr = histTimeline(), maxY = +TODAY.slice(0,4);
    var minY = arr.length ? +arr[arr.length-1].d.slice(0,4) : maxY;
    /* 只按记录范围给年份，只有一年数据的账号年份列就一项、滑不动，
       用户会直接说「不能选择年」——往前多给四年 */
    minY -= 4;
    if(minY < 2020) minY = 2020;
    PK_YEARS = [];
    for(var y=minY; y<=maxY; y++){ PK_YEARS.push(y); }
  }
  function pkDaysIn(y, m){ return new Date(y, m, 0).getDate(); }
  function pkFill(col, list, cur, unit){
    if(!col) return;
    var u = unit ? '<span class="u">' + unit + '</span>' : '', html = '', i;
    for(i=0;i<list.length;i++){
      html += '<li data-v="' + list[i] + '"' + (list[i] === cur ? ' class="on"' : '') + '>' +
        '<span class="n">' + list[i] + '</span>' + u + '</li>';
    }
    col.innerHTML = html;
  }
  function pkUpdateSel(){
    var t = pkSel.y + '年';
    if(pkMode !== 'year') t += pkSel.m + '月';
    if(pkMode === 'day') t += pkSel.d + '日';
    $('pkSelText').textContent = t;
  }
  function pkRebuildDay(){
    var n = pkDaysIn(pkSel.y, pkSel.m), arr = [], i;
    if(pkSel.d > n) pkSel.d = n;
    for(i=1;i<=n;i++) arr.push(i);
    pkFill($('pkDay'), arr, pkSel.d, '日');
    if($('pkDay')) $('pkDay').scrollTop = (pkSel.d - 1) * PK_H;
    pkUpdateSel();
  }
  function pkRender(){
    var ms = [], i;
    pkFill($('pkYear'), PK_YEARS, pkSel.y, '年');
    for(i=1;i<=12;i++) ms.push(i);
    pkFill($('pkMonth'), ms, pkSel.m, '月');
    pkRebuildDay();
  }
  function pkScrollToSel(){
    /* 重设 scrollTop 会触发 scroll 事件，那一路算出来的值会把 pkSel 冲掉，先上锁 */
    pkLock = true;
    if($('pkYear')) $('pkYear').scrollTop = Math.max(0, PK_YEARS.indexOf(pkSel.y)) * PK_H;
    if($('pkMonth')) $('pkMonth').scrollTop = (pkSel.m - 1) * PK_H;
    if($('pkDay')) $('pkDay').scrollTop = (pkSel.d - 1) * PK_H;
    setTimeout(function(){ pkLock = false; }, 180);
  }
  function pkMark(col, idx){
    if(!col) return;
    var items = col.getElementsByTagName('li'), i;
    for(i=0;i<items.length;i++){ items[i].className = (i === idx ? 'on' : ''); }
  }
  function pkBind(col, key, after){
    if(!col) return;
    var t = null;
    col.addEventListener('scroll', function(){
      if(t) clearTimeout(t);
      t = setTimeout(function(){
        var items = col.getElementsByTagName('li');
        if(!items.length) return;
        var idx = Math.round(col.scrollTop / PK_H);
        if(idx < 0) idx = 0;
        if(idx > items.length - 1) idx = items.length - 1;
        if(pkLock) return;
        var v = parseInt(items[idx].getAttribute('data-v'), 10);
        pkMark(col, idx);
        if(v && v !== pkSel[key]){
          pkSel[key] = v;
          if(after) after();
        }
      }, 140);
    });
  }
  function pkSetMode(mode){
    pkMode = (mode === 'year' || mode === 'month') ? mode : 'day';
    if($('pickerBody')) $('pickerBody').setAttribute('data-mode', pkMode);
    var box = document.getElementsByClassName('pk-mode')[0], bs, i;
    if(box){
      bs = box.getElementsByTagName('button');
      for(i=0;i<bs.length;i++){
        bs[i].setAttribute('aria-selected', bs[i].getAttribute('data-mode') === pkMode ? 'true' : 'false');
      }
    }
    pkUpdateSel();
    pkScrollToSel();
  }
  function openPicker(){
    pkInitYears();
    var p = histDate ? histDate.split('-') : [];
    pkSel.y = p[0] ? +p[0] : +TODAY.slice(0,4);
    pkSel.m = p[1] ? +p[1] : +TODAY.slice(5,7);
    pkSel.d = p[2] ? +p[2] : +TODAY.slice(8,10);
    if(PK_YEARS.indexOf(pkSel.y) === -1) pkSel.y = PK_YEARS[PK_YEARS.length-1];
    if(pkSel.m < 1 || pkSel.m > 12) pkSel.m = 1;
    $('maskDate').classList.add('on');
    pkRender();
    pkSetMode(histDate ? histMode : 'day');
    setTimeout(pkScrollToSel, 30);
  }
  function closePicker(){ $('maskDate').classList.remove('on'); }
  function pkApply(){
    var mm = pkSel.m < 10 ? '0' + pkSel.m : String(pkSel.m), dd;
    if(pkMode === 'year'){ histDate = String(pkSel.y); }
    else if(pkMode === 'month'){ histDate = pkSel.y + '-' + mm; }
    else{
      dd = pkSel.d < 10 ? '0' + pkSel.d : String(pkSel.d);
      histDate = pkSel.y + '-' + mm + '-' + dd;
    }
    histMode = pkMode;
    closePicker();
    syncDateUI();
    refreshHist();
  }
  function pkClearAll(){
    histDate = ''; histMode = 'day';
    closePicker();
    syncDateUI();
    refreshHist();
  }
  function openHist(){
    histDate = ''; histMode = 'day'; histTab = 'all';
    var bs = document.getElementsByClassName('hp-seg-btn'), bi;
    for(bi=0; bi<bs.length; bi++){
      bs[bi].setAttribute('aria-selected', bs[bi].getAttribute('data-st') === 'all' ? 'true' : 'false');
    }
    syncDateUI();
    renderHist();
    var sc = document.getElementsByClassName('hp-scroll')[0];
    if(sc) sc.scrollTop = 0;
    $('histPage').classList.add('on');
  }
  function closeHist(){
    $('histPage').classList.remove('on');
  }

  /* ---------- 签到主流程 ---------- */
  /* 登录：走统一登录模块（与领取页同一套流程） */
  function openLoginFlow(){
    NicaiLogin.open({
      force: true,
      persist: false,
      sub: '登录后可参与每日签到，奖励发放到会员账户',
      tip: '使用微信绑定的手机号，用于接收签到奖励',
      authDesc: '用于会员登录与签到奖励发放',
      denyTip: '需授权手机号才能签到',
      onDone: function(p){
        S.phone = p.phone;
        S.nick = p.name;
        S.avatar = (p.avatar === 'wx');
        S.logged = true;
        S.level = 2;
        renderPanel(); renderAll();
        setTimeout(function(){
          if(S.followed) startSign();
          else openFollow(startSign);
        }, 450);
      }
    });
  }

  /* 点关联卡 / 成功页「感兴趣」：活动页在签到页上整屏打开（不离开签到页）
     顶栏：左「‹ 回去答题 / 返回」关掉；右上角按打开的是哪个活动提示「更多特价 ›」「更多预售 ›」——
     打开时是某一个单品（具体价格），点了切到这个活动的首页看全部；切过去后提示收起（12-06 客户） */
  var MORE_OF = [[/special\.html/, '更多特价'], [/presale\.html/, '更多预售']];
  function openLinkView(url, title, back){
    var more = '', i;
    for(i=0;i<MORE_OF.length;i++) if(MORE_OF[i][0].test(url)){ more = MORE_OF[i][1]; break; }
    var m = document.createElement('div');
    m.className = 'lk-mask';
    m.innerHTML = '<div class="lk-box"><header class="lk-bar"><button type="button" class="lk-back" data-lk="back">' + (back || '回去答题') + '</button>' +
      '<b>' + (title || '活动详情') + '</b>' + (more ? '<button type="button" class="lk-more" data-lk="more">' + more + ' ›</button>' : '<i class="lk-sp"></i>') + '</header>' +
      '<iframe class="lk-frame" src="' + url + '" title="活动详情"></iframe></div>';
    document.getElementsByClassName('phone')[0].appendChild(m);
    void m.offsetWidth;
    m.classList.add('on');
    m.addEventListener('click', function(e){
      var t = e.target.closest ? e.target.closest('[data-lk]') : null;
      if(!t) return;
      if(t.getAttribute('data-lk') === 'more'){
        /* 活动页自己的「回到活动首页」（同源 iframe，直接点它） */
        var d = null;
        try { d = m.getElementsByTagName('iframe')[0].contentDocument; } catch(err){}
        var home = d && d.querySelector('[data-cl="home"]');
        if(home){ home.click(); t.classList.add('gone'); }
        else toast('页面还没加载完，稍等一下');
        return;
      }
      m.classList.remove('on');
      setTimeout(function(){ if(m.parentNode) m.parentNode.removeChild(m); }, 260);
    });
  }

  /* 关注公众号：登录成功后判断，已关注不弹；没关注弹一次（长按识别二维码关注 / 暂不关注），关了接着签到 */
  function qrSvg(){
    var s = '<svg viewBox="0 0 29 29" shape-rendering="crispEdges" aria-hidden="true"><rect width="29" height="29" fill="#fff"/>', x, y, seed = 7;
    function eye(px, py){ s += '<rect x="'+px+'" y="'+py+'" width="7" height="7" fill="#2a1a20"/><rect x="'+(px+1)+'" y="'+(py+1)+'" width="5" height="5" fill="#fff"/><rect x="'+(px+2)+'" y="'+(py+2)+'" width="3" height="3" fill="#2a1a20"/>'; }
    for(y=1;y<28;y++) for(x=1;x<28;x++){
      if((x<9&&y<9)||(x>19&&y<9)||(x<9&&y>19)) continue;
      seed = (seed * 9301 + 49297) % 233280;
      if(seed / 233280 > .55) s += '<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="#2a1a20"/>';
    }
    eye(1,1); eye(21,1); eye(1,21);
    return s + '<rect x="11.5" y="11.5" width="6" height="6" rx="1.4" fill="#fff"/><rect x="12.3" y="12.3" width="4.4" height="4.4" rx="1" fill="#c74d66"/></svg>';
  }
  function openFollow(next){
    var m = document.createElement('div');
    m.className = 'fl-mask';
    m.innerHTML = '<div class="fl-box"><p class="fl-k">登录成功</p><h4>关注「妮采会员」公众号</h4>' +
      '<p class="fl-sub">签到奖励到账、活动开始、礼品可领，第一时间提醒你</p>' +
      '<div class="fl-qr">' + qrSvg() + '</div><p class="fl-hint">长按识别二维码关注</p>' +
      '<button type="button" class="fl-btn" data-fl="ok">我已关注</button><button type="button" class="fl-skip" data-fl="skip">暂不关注，先签到</button></div>';
    document.getElementsByClassName('phone')[0].appendChild(m);
    void m.offsetWidth;
    m.classList.add('on');
    m.addEventListener('click', function(e){
      var t = e.target.closest ? e.target.closest('[data-fl]') : null;
      if(!t) return;
      if(t.getAttribute('data-fl') === 'ok'){ S.followed = true; renderPanel(); toast('已关注，签到提醒会发到公众号'); }
      m.classList.remove('on');
      setTimeout(function(){ if(m.parentNode) m.parentNode.removeChild(m); if(next) next(); }, 260);
    });
  }

  function startSign(){
    if(!S.signOn){ toast('活动暂未开放，请留意后续通知'); return; }
    if(S.failed[TODAY]){ toast('今日签到未成功，明天 00:00 后再来'); return; }
    if(todaySigned()){ showDone(TODAY); return; }
    if(isGuest()){ openLoginFlow(); return; }
    if(S.qualOff && S.level === 3){ toast('活动暂未开放，请留意后续通知'); return; }
    if(!S.pointOn && !S.cashOn){ toast('活动暂时关闭，奖励发放暂停中'); return; }
    if(S.quizOn) startQuiz();
    else finishSign();
  }

  /* ---------- 答题 ---------- */
  function startQuiz(){
    Q.list = pickQuiz();
    if(!Q.list.length){
      toast('暂无可抽取的题目，请在演示设置中开启题库');
      return;
    }
    Q.idx = 0; Q.picked = -1; Q.locked = false; Q.wrong = 0;
    var ft = document.getElementsByClassName('quiz-ft')[0];
    if(ft) ft.style.display = '';
    renderQuiz();
    openMask('maskQuiz');
    startRead();
  }

  /* ---------- 看题倒计时（12-06 v4：放在答题屏） ----------
     为什么要倒计时：题目考的是店家的宣传（店在哪、有什么活动、几号截止），没有倒计时顾客一秒就点完走了，宣传没看到，店家等于白花钱。
     所以题目下面放一排圆点，一秒亮一个，亮满前选项锁住（淡一点），按钮写「认真看题 · N」；点选项只提示还剩几秒。
     秒数按题目 + 选项的字数算（3~8 秒，正式版可由店家设定）。答错反悔重选不再倒数（题已经看过了） */
  var readTimer = null;
  function readSecOf(it){
    var n = it.q.length + it.opts.join('').length;
    return Math.max(3, Math.min(10, Math.round(n / 8) + ((it.cat === '图库产品' && it.img) || it.link ? 2 : 0)));
  }
  function startRead(){
    stopRead();
    var it = Q.list[Q.idx], sec = readSecOf(it), n = 0, i, dots = '';
    Q.reading = true;
    Q.readLeft = sec;
    for(i=0;i<sec;i++) dots += '<i></i>';
    $('qDots').innerHTML = dots;
    $('qDots').className = 'qf-dots';
    $('opts').className = $('opts').className.replace(/\s*(locked|unlock)/g, '') + ' locked';
    var nx = $('quizNext');
    nx.textContent = '认真看题 · ' + sec;
    nx.className = 'btn-main dead reading';
    nx.disabled = true;
    readTimer = setInterval(function(){
      n++;
      Q.readLeft = sec - n;
      var ds = $('qDots').getElementsByTagName('i');
      if(ds[n-1]) ds[n-1].className = 'on';
      if(n < sec){ nx.textContent = '认真看题 · ' + (sec - n); return; }
      stopRead();
      Q.reading = false;
      $('qDots').className = 'qf-dots done';
      $('opts').className = $('opts').className.replace(/\s*locked/, '') + ' unlock';
      nx.textContent = '点上面的选项作答';
      nx.className = 'btn-main dead pick';
    }, 1000);
  }
  /* 圆点没亮满就点选项：圆点抖一下 + 提示还剩几秒 */
  function nudgeRead(){
    var d = $('qDots');
    d.className = 'qf-dots';
    void d.offsetWidth;
    d.className = 'qf-dots nudge';
    toast('先看完题目，' + Math.max(1, Q.readLeft) + ' 秒后就能作答');
  }
  function stopRead(){
    if(readTimer){ clearInterval(readTimer); readTimer = null; }
  }

  function categoryOf(it){
    if(it.link) return LINK_GROUPS.limited.indexOf(it.link.act) >= 0 ? 'limited' : 'unlimited';
    if(it.cat === '店铺地址' || it.cat === '店铺宣传') return 'store';
    if(it.cat === '活动宣传' || it.cat === '活动答题') return 'activity';
    return 'product';
  }

  function activityIsEnded(id){
    return !!(window.MemberCampaigns && window.MemberCampaigns.isEnded(id));
  }

  /* 用最大余数法分配整数比例，确保展示值和抽取权重一致，合计为 100%。 */
  function allocateRatios(rows, total){
    if(!rows.length) return;
    var weightSum = rows.reduce(function(sum, row){ return sum + row.weight; }, 0);
    var used = 0;
    var remainders = rows.map(function(row, index){
      var value = total * (weightSum ? row.weight / weightSum : 1 / rows.length);
      row.ratio = Math.floor(value);
      used += row.ratio;
      return { row:row, remainder:value - row.ratio, index:index };
    });
    remainders.sort(function(a, b){ return b.remainder - a.remainder || a.index - b.index; });
    for(var i=0;i<total-used;i++) remainders[i].row.ratio++;
  }

  function questionMix(){
    var config = S.questionSettings, byId = {};
    var rows = QCATS.map(function(cat){
      return byId[cat.id] = { id:cat.id, enabled:config.enabled[cat.id],
        weight:config.weights[cat.id], ratio:0, items:[] };
    });
    var allowedLinks = Object.keys(LINK_ACTS).filter(function(id){
      return config.activities[id] && !activityIsEnded(id);
    });
    QUIZ.forEach(function(it){
      if(!it.link || allowedLinks.indexOf(it.link.act) >= 0) byId[categoryOf(it)].items.push(it);
    });
    var available = rows.filter(function(row){ return row.enabled && row.items.length; });
    allocateRatios(available, 100);
    return { rows:rows, available:available, byId:byId, allowedLinks:allowedLinks };
  }

  function setQuestionRatio(id, value){
    if(!Number.isFinite(value)) return;
    var mix = questionMix(), row = mix.byId[id];
    if(!row.enabled || !row.items.length || mix.available.length < 2) return;
    var ratio = Math.min(100, Math.max(0, Math.round(value)));
    var others = mix.available.filter(function(other){ return other !== row; });
    allocateRatios(others, 100 - ratio);
    S.questionSettings.weights[id] = ratio;
    others.forEach(function(other){ S.questionSettings.weights[other.id] = other.ratio; });
  }

  /* 先按类别比例抽组，再在组内抽题。临时自编题也要符合当前设置。 */
  function pickQuiz(){
    var mix = questionMix(), custom = S.customQ;
    if(custom){
      S.customQ = null;
      var row = mix.byId[categoryOf(custom)];
      if(row.ratio && row.items.indexOf(custom) >= 0) return [custom];
    }
    var roll = Math.random() * 100;
    for(var i=0;i<mix.available.length;i++){
      var next = mix.available[i];
      if(roll < next.ratio) return [next.items[Math.floor(Math.random() * next.items.length)]];
      roll -= next.ratio;
    }
    return [];
  }

  function renderQuiz(){
    var item = Q.list[Q.idx], total = Q.list.length;
    var rp = S.pointOn ? lv().point : 0;
    var rc = S.cashOn ? lv().cash : 0;
    var pn = $('quizPoint'), cn = $('quizCash');
    if(pn){
      if(rp > 0){ pn.style.display = 'block'; pn.textContent = '+' + rp + '分'; }
      else pn.style.display = 'none';
    }
    if(cn){
      if(rc > 0){ cn.style.display = 'block'; cn.textContent = '¥' + money(rc); }
      else cn.style.display = 'none';
    }
    if(rp <= 0 && rc <= 0 && pn){ pn.style.display = 'block'; pn.textContent = '1 题'; }
    var bar = $('quizBar');
    if(bar) bar.style.width = ((Q.idx+1)/total*100).toFixed(4)+'%';
    $('qText').textContent = item.q;
    renderChance();
    var ex = $('qExtra');
    if(ex){
      /* 答题框只放图，不放任何可点的产品卡（12-06 客户：从简单到复杂慢慢诱导，一上来就贴卡片会吓跑人）：
         产品知识保留原图库题的产品图；活动链接题放挂的单品图（左上角标活动名）；
         单品卡、「去看看」都等答完题在签到成功页再出现 */
      var lk = linkOf(item);
      var img = (item.cat === '图库产品' && item.img) ? item.img : lk ? lk.it.img : '';
      ex.innerHTML = img ? '<div class="q-media"><img src="' + img + '" alt="' +
        (lk ? escapeText(lk.it.name) : '题目配图') + '">' +
        (lk ? '<span>' + lk.a.name + '</span>' : '') + '</div>' : '';
    }
    var qz = $('maskQuiz').getElementsByClassName('quiz')[0];
    if(qz) qz.className = qz.className.replace(/\s*is-right/g, '');
    var win = document.getElementById('qWin');
    if(win) win.parentNode.removeChild(win);

    var op = $('qOpen'), ot = $('qOpenTxt');
    if(S.mode === 'open'){
      if(ot) ot.textContent = item.hint;
      op.hidden = false;
    } else { op.hidden = true; }

    $('opts').className = item.yn ? 'opts yn' : 'opts';
    var html = '';
    for(var i=0;i<item.opts.length;i++){
      html += '<button class="opt" type="button" data-i="'+i+'">'+
                (item.yn ? '' : '<span class="k">'+String.fromCharCode(65+i)+'</span>')+
                '<span>'+escapeText(item.opts[i])+'</span>'+
              '</button>';
    }
    $('opts').innerHTML = html;

    $('qAns').hidden = true;
    $('qAns').className = 'q-ans';
    $('quizNext').textContent = '点上面的选项作答';
    $('quizNext').className = 'btn-main dead pick';
    $('quizNext').removeAttribute('data-finish');
    $('quizNext').removeAttribute('data-retry');
    $('quizNext').disabled = true;
    $('quizQuit').textContent = '稍后签到';
    $('quizQuit').disabled = false;
    if(Q.locked) showAnswerState();
  }

  /* 选中即判：先亮一下选中态，再判对错 */
  var judgeTimer = null;
  /* ---------- 作答机会 ----------
     顾客要一眼知道：一共几次机会、现在是第几次、是不是最后一次。
     还有机会时选了就判（错了能反悔重答）；最后一次（含严格模式只有 1 次）先选中，再点「确认提交」才判，免得手滑直接签到失败 */
  function chanceTotal(){ return S.retryOn ? 1 + S.retryMax : 1; }
  function chanceLeft(){ return Math.max(0, chanceTotal() - S.retryUsed); }   // 含正在答的这一次
  function renderChance(){
    var el = $('qChance');
    if(!el) return;
    var total = chanceTotal(), left = chanceLeft(), nth = total - left + 1;
    if(total === 1){
      el.className = 'q-chance last';
      el.innerHTML = '<i></i><span><b>只有 1 次机会</b>，答错就签不了，看清再选</span>';
    } else if(left <= 1){
      el.className = 'q-chance last';
      el.innerHTML = '<i></i><span><b>第 ' + nth + ' 次 · 最后 1 次机会</b>，答错就签不了</span>';
    } else {
      el.className = 'q-chance';
      el.innerHTML = '<span>共 <b>' + total + '</b> 次机会 · 第 <b>' + nth + '</b> 次，答错可反悔重答</span>';
    }
  }
  function pickOpt(i){
    if(Q.reading){ nudgeRead(); return; }
    if(Q.locked) return;
    Q.picked = i;
    var os = $('opts').getElementsByTagName('button');
    for(var k=0;k<os.length;k++) os[k].className = (k===i) ? 'opt sel' : 'opt';
    if(judgeTimer) clearTimeout(judgeTimer);
    if(chanceLeft() <= 1){
      /* 最后一次：先确认再判 */
      var nx = $('quizNext');
      nx.textContent = '确认提交 · 最后 1 次机会';
      nx.className = 'btn-main confirm';
      nx.disabled = false;
      nx.setAttribute('data-confirm', '1');
      return;
    }
    judgeTimer = setTimeout(judge, 180);
  }

  /* 对：显示正确态 → 签到成功弹窗
     错：扣一次机会 → 还有剩余就弹「还有 N 次重答机会」，没有就弹失败弹窗 */
  function judge(){
    if(Q.locked || Q.picked < 0) return;
    var item = Q.list[Q.idx];
    var right = (Q.picked === item.a);
    Q.locked = true;

    if(right){
      showAnswerState();
      showRight();
      $('quizNext').disabled = true;
      $('quizQuit').disabled = true;
      setTimeout(function(){
        if($('maskQuiz').className.indexOf('on') < 0) return;
        if(Q.idx < Q.list.length-1){
          Q.idx++; Q.picked = -1; Q.locked = false;
          renderQuiz();
          var bd = document.getElementsByClassName('quiz-bd')[0];
          bd.className = 'quiz-bd';
          void bd.offsetWidth;
          bd.className = 'quiz-bd swap';
        } else {
          /* 绿框和「回答正确」亮一下，直接整屏庆祝（12-06 去掉了答对后的 3 2 1 和「就差最后一步」） */
          finishSign();
        }
      }, 1350);
      return;
    }

    /* 答错：先把错误提示亮出来（错选染红 + 正确答案染绿 + 底部答案条），
       等用户点「继续答题」再清空回未作答 */
    Q.wrong++;
    var lbl = ansLabelOf(item);
    showAnswerState();

    if(!S.retryOn || S.retryUsed >= S.retryMax){
      failToday(S.retryOn ? '今天的答题机会已用完，明天再来' : '亲，明天再来，加油');
      setTimeout(function(){
        if($('maskQuiz').className.indexOf('on') < 0) return;
        showFail();              /* 答题面板留在下面，弹窗叠上来 */
      }, 980);
      return;
    }
    /* 不再弹窗：错选红、正确绿、答案条都已经在眼前，再弹一个说同样的话就是啰嗦。
       直接把底部主按钮点亮成「重新作答」，点了就地复位重选 */
    S.retryUsed++;
    var nx = $('quizNext');
    var leftNow = chanceLeft();
    nx.textContent = leftNow === 1 ? '反悔，用最后 1 次机会重答' : '反悔，还有 ' + leftNow + ' 次机会重答';
    nx.className = 'btn-main';
    nx.disabled = false;
    nx.setAttribute('data-retry','1');
  }

  /* 答对的冲击感：外框加 is-right（金光脉冲），卡片中间砸下「答对啦」印章，选中的选项变实心绿 + 撒一把小星星 */
  function showRight(){
    var qz = $('maskQuiz').getElementsByClassName('quiz')[0];
    var card = $('maskQuiz').getElementsByClassName('qf-card')[0];
    if(!qz || !card) return;
    qz.className += ' is-right';
    var w = document.createElement('div');
    w.id = 'qWin';
    w.className = 'q-win';
    w.innerHTML = '<i class="qw-ring"></i><i class="qw-ring r2"></i><span class="qw-stamp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2L18.5 8" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span><b>答对啦！</b><small>奖励马上到账</small>';
    for(var i=0;i<14;i++){
      var s = document.createElement('em');
      s.className = 'qw-star';
      var ang = i / 14 * Math.PI * 2, d = 70 + (i % 3) * 22;
      s.style.setProperty('--x', Math.round(Math.cos(ang) * d) + 'px');
      s.style.setProperty('--y', Math.round(Math.sin(ang) * d) + 'px');
      s.style.animationDelay = (120 + (i % 4) * 40) + 'ms';
      w.appendChild(s);
    }
    card.appendChild(w);
    var nx = document.getElementById('quizNext');
    nx.textContent = '答对啦，奖励马上到账';
    nx.className = 'btn-main';
    if(navigator.vibrate){ try { navigator.vibrate(25); } catch(e){} }
  }

  /* 正确答案的统一写法：判断直接给「是/否」，选择给「B. 100g」 */
  function ansLabelOf(item){
    return item.yn ? item.opts[item.a]
                   : (String.fromCharCode(65+item.a) + '. ' + item.opts[item.a]);
  }
  /* 答错后回到「未作答」原样：不染色、不留答案条 */
  function resetOpts(){
    Q.picked = -1;
    Q.locked = false;
    var os = $('opts').getElementsByTagName('button');
    for(var k=0;k<os.length;k++){ os[k].className = 'opt'; os[k].disabled = false; }
    $('qAns').hidden = true;
    $('qAns').className = 'q-ans';
    $('quizNext').textContent = '点上面的选项作答';
    $('quizNext').className = 'btn-main dead pick';
    $('quizNext').disabled = true;
    $('quizNext').removeAttribute('data-retry');
    $('quizNext').removeAttribute('data-finish');
    $('quizQuit').textContent = '稍后签到';
    $('quizQuit').disabled = false;
  }

  function showAnswerState(){
    var item = Q.list[Q.idx];
    var os = $('opts').getElementsByTagName('button');
    for(var k=0;k<os.length;k++){
      os[k].className = 'opt';
      if(k === item.a) os[k].className = 'opt right';
      if(k === Q.picked && Q.picked !== item.a) os[k].className = 'opt wrong';
      os[k].disabled = true;
    }
    var ans = $('qAns');
    ans.hidden = false;
    var label = item.yn ? ('「' + item.opts[item.a] + '」')
                        : (String.fromCharCode(65+item.a) + '. ' + item.opts[item.a]);
    if(Q.picked === item.a){
      ans.className = 'q-ans ok';
      ans.textContent = '回答正确：' + label;
    } else {
      /* 先说代价、再说答案：让用户知道这次选错损失了什么，而不是只看到一个「错」 */
      var rp = S.pointOn ? lv().point : 0;
      var rc = S.cashOn ? lv().cash : 0;
      var parts = [];
      if(rp > 0) parts.push('<b>+' + rp + ' 积分</b>');
      if(rc > 0) parts.push('<b>&yen;' + money(rc) + ' 佣金</b>');
      var lose = parts.length ? parts.join(' 和 ') : '<b>今天的签到奖励</b>';
      ans.className = 'q-ans';
      void ans.offsetWidth;          /* 连错两次也要重放放大动画 */
      ans.className = 'q-ans bad';
      ans.innerHTML =
        (function(){
          var after = chanceLeft() - 1;
          return after > 0
            ? '<p class="qa-left">答错了！你还有 <b>' + after + '</b> 次作答机会</p>'
            : '<p class="qa-left out">答错了，今天的作答机会已经用完</p>';
        })() +
        (chanceLeft() - 1 > 0 ? '<p class="qa-lose">反悔重答，答对照样拿 ' + lose + '</p>' : '<p class="qa-lose">今天的 ' + lose + ' 拿不到了，明天再来</p>') +
        '<p class="qa-ok">正确答案是 <b>' + escapeText(label) + '</b></p>';
    }
  }

  /* 判题已在 judge() 里做完，这里只处理「再答一次 / 修正后继续」的后续动作 */
  function quizNext(){
    if($('quizNext').getAttribute('data-confirm') === '1'){
      $('quizNext').removeAttribute('data-confirm');
      judge();
      return;
    }
    if($('quizNext').getAttribute('data-finish') === 'fail'){
      showFail();
      return;
    }
    if($('quizNext').getAttribute('data-retry') === '2'){
      /* 再答一次：本题回到初始态，重新作答 */
      Q.picked = -1; Q.locked = false;
      renderQuiz();
      return;
    }
    if($('quizNext').getAttribute('data-retry') === '1'){
      /* 修正答案后继续：解锁同一题，让用户重选 */
      Q.locked = false;
      Q.picked = -1;
      var os = $('opts').getElementsByTagName('button');
      for(var k=0;k<os.length;k++){
        os[k].className = 'opt';
        os[k].disabled = false;
      }
      $('qAns').hidden = true;
      $('quizNext').textContent = '点上面的选项作答';
      $('quizNext').className = 'btn-main dead pick';
      $('quizNext').disabled = true;
      $('quizNext').removeAttribute('data-retry');
      renderChance();
      var ch = $('qChance');
      if(ch){ ch.className += ' pop'; }
      return;
    }
  }

  /* ---------- 完成 ---------- */
  /* 答题快照：把「当时答的哪道题、选了什么」一起存进记录，
     不然签到记录点开只有一行「已签到」，用户想知道自己当时答的是什么就查不到 */
  function quizSnap(){
    var it = Q.list[Q.idx], o = {};
    if(!it) return o;
    o.cat = it.cat;
    o.q = it.q;
    o.opts = it.opts.slice(0);
    o.a = it.a;
    o.pick = Q.picked;
    if(it.cat === '图库产品' && it.img) o.img = it.img;
    if(it.link) o.link = { act:it.link.act, item:it.link.item };
    if(it.go) o.go = it.go;
    return o;
  }

  /* 答题面板复位用：之前的「正在发放」层已删，这里只收标题让位的状态 */
  function hideQuizLoad(){
    var q = $('maskQuiz').getElementsByClassName('quiz')[0];
    if(q) q.className = q.className.replace(/\s*loading/, '');
  }

  function finishSign(){
    var p = S.pointOn ? lv().point : 0;
    var c = S.cashOn ? lv().cash : 0;
    var snap = quizSnap(), kk;
    S.signed[TODAY] = {point:p, cash:c};
    for(kk in snap) S.signed[TODAY][kk] = snap[kk];

    var d = new Date(YEAR, MONTH-1, 3);
    $('okDate').textContent = (MONTH) + ' 月 3 日 · 星期' + WEEK[d.getDay()];

    var html = '';
    if(p > 0){
      html += '<div><span>积分</span><b><i>+</i>'+p+'</b></div>';
    }
    if(c > 0){
      if(html) html += '<i></i>';
      html += '<div><span>佣金</span><b><i>¥</i>'+money(c)+'</b></div>';
    }
    if(!html) html = '<div><span>本次奖励</span><b style="font-size:16px">已暂停发放</b></div>';
    $('okGrid').innerHTML = html;
    /* 告诉首页：今天已签到（首页不再弹签到弹窗，右下角签到入口消失，回到首页时提示奖励） */
    try { sessionStorage.setItem(signedKey, JSON.stringify({ point:p, cash:c, cat:snap.cat, q:snap.q, opts:snap.opts, a:snap.a, pick:snap.pick, img:snap.img || '', link:snap.link || null, go:snap.go || '' })); if(!invited) sessionStorage.setItem('nicai_sign_toast', '1'); } catch(e){}
    /* 不再自动回首页：用户自己点「收下，回首页」或「留在签到页」，有时间看下面的推荐 */

    /* 答题面板立刻收掉，整屏庆祝 */
    stopRead();
    hideQuizLoad();
    openMask('maskOk');
    if(S.shareOn)window.ActivityFinish.finish('sign',0.15,()=>{closeMask('maskOk');closeMask('maskQuiz');openRec(TODAY)});
    closeMask('maskQuiz', true);
    renderAll();
    $('fxStreak').innerHTML = '已连续签到 <b>' + calcStreak() + '</b> 天';
    renderPick();
    playFx();
    $('fx').classList.add('has-pick');   // playFx 会重置 class，放在它后面
  }

  /* ---------- 签到成功页引流 ----------
     刚才答的题挂了单品，就问「你刚才答的这款，感兴趣吗？」；没挂（或关了答题）就推今日特价的第一个单品。
     感兴趣 → 停掉自动回首页，在签到页上打开那个单品；不感兴趣 → 卡片收起（正式版记下来，下次推别的） */
  var fxLink = null;
  /* 推荐跟着刚才答的题走：答的单品 / 产品就推这款，门店题推门店，活动题推活动，礼品题推礼品；关了答题或店家题没关联就推今日特价 */
  var PICK_COPY = {
    item:['你刚才答的这款，感兴趣吗？','感兴趣，去看看'], cleanser:['你刚才答的这款，感兴趣吗？','感兴趣，去看看'], serum:['你刚才答的这款，感兴趣吗？','感兴趣，去看看'],
    store:['你刚才答的门店，有空来逛逛？','看看门店'], sign:['你刚才答的活动，连签还有惊喜礼','看活动规则'], draw:['你刚才答的活动，今天抽了吗？','去抽奖'], gift:['你刚才答的礼品，本月还能免费领','去领取']
  };
  function renderPick(){
    var box = $('fxPick');
    if(!box) return;
    var en = S.quizOn ? entryOf(Q.list[Q.idx]) : null;
    if(!en){ en = entryOf({link:{act:'special', item:'serum'}}); }
    var copy = PICK_COPY[en.go] || ['你刚才答的活动，感兴趣吗？','查看活动'];
    var ended = en.activity && window.MemberCampaigns.isEnded(en.activity);
    var action = ended ? '<span class="fp-status">活动已结束</span>' :
      '<button type="button" class="fp-yes" data-fp="yes">' + copy[1] + ' ›</button>';
    fxLink = en;
    box.className = 'fx-pick';
    box.innerHTML = '<p class="fp-k">' + copy[0] + '</p>' +
      '<div class="fp-card">' + (en.ico === 'store' ? '<i class="fp-ico">' + STORE_ICO + '</i>' : '<img src="' + en.img + '" alt="">') +
        '<span><em>' + en.tag + '</em><b>' + en.name + '</b>' + (en.price ? '<small>¥' + en.price + '</small>' : '<small class="sub">' + (en.sub || '') + '</small>') + '</span></div>' +
      '<div class="fp-acts"><button type="button" class="fp-no" data-fp="no">不感兴趣</button>' + action + '</div>';
  }

  function stopBack(){
    if(backTimer){ clearInterval(backTimer); backTimer = null; }
  }

  /* ---------- 签到成功整屏庆祝 ----------
     时间线：0 奖章砸下 → .38s 冲击波 + 屏幕一震 + 彩纸炸开 → .5s「签到成功」逐字弹出 → .75s 奖励卡升起、数字从 0 滚到实得 → 1s 金币雨 */
  var FX_COLORS = ['#ffd36a','#ffb03a','#ffffff','#ff8fb0','#f4608a','#ffe9a8','#d92b52'];
  var COIN_SVG = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="url(#sgGold)"/><circle cx="20" cy="20" r="12.5" fill="none" stroke="rgba(255,248,220,.85)" stroke-width="1.6"/>' +
    '<path d="M15 13l5 7 5-7M20 20v8.5M15.8 21.6h8.4M15.8 25.4h8.4" fill="none" stroke="#b06d17" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function rnd(a, b){ return a + Math.random() * (b - a); }
  function playFx(){
    var fx = $('fx'), burst = $('fxBurst'), rain = $('fxRain');
    var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    fx.className = 'fx';
    void fx.offsetWidth;
    fx.className = 'fx go';
    burst.innerHTML = '';
    rain.innerHTML = '';
    if(navigator.vibrate){ try { navigator.vibrate([18, 40, 30]); } catch(e){} }
    countUp();
    if(calm || !burst.animate) return;
    /* 彩纸：从奖章中心向四周炸开，再带着旋转往下落 */
    setTimeout(function(){
      for(var i=0;i<54;i++){
        var p = document.createElement('i');
        var round = Math.random() < .35;
        p.className = 'fx-p';
        p.style.background = FX_COLORS[i % FX_COLORS.length];
        p.style.width = (round ? rnd(6,9) : rnd(5,8)) + 'px';
        p.style.height = (round ? p.style.width : rnd(10,16) + 'px');
        if(round) p.style.borderRadius = '50%';
        burst.appendChild(p);
        var ang = rnd(0, Math.PI * 2), dist = rnd(110, 230);
        var x = Math.cos(ang) * dist, y = Math.sin(ang) * dist * .8 - 40;
        var spin = rnd(-720, 720);
        p.animate([
          { transform:'translate(-50%,-50%) translate(0,0) rotate(0) scale(.4)', opacity:1 },
          { transform:'translate(-50%,-50%) translate(' + x + 'px,' + y + 'px) rotate(' + spin / 2 + 'deg) scale(1)', opacity:1, offset:.35 },
          { transform:'translate(-50%,-50%) translate(' + (x * 1.15) + 'px,' + (y + rnd(220, 380)) + 'px) rotate(' + spin + 'deg) scale(.9)', opacity:0 }
        ], { duration: rnd(1500, 2300), easing:'cubic-bezier(.15,.7,.35,1)', fill:'forwards' });
      }
    }, 380);
    /* 金币雨：两波，从顶上斜着掉下来 */
    function wave(delay){
      setTimeout(function(){
        for(var i=0;i<9;i++){
          var c = document.createElement('i');
          c.className = 'fx-coin';
          c.innerHTML = COIN_SVG;
          var sz = rnd(22, 36);
          c.style.width = c.style.height = sz + 'px';
          c.style.left = rnd(2, 92) + '%';
          rain.appendChild(c);
          c.animate([
            { transform:'translate(0,-60px) rotate(' + rnd(-40,40) + 'deg)', opacity:0 },
            { opacity:1, offset:.1 },
            { transform:'translate(' + rnd(-40,40) + 'px,' + rnd(620, 820) + 'px) rotate(' + rnd(-300,300) + 'deg)', opacity:.9 }
          ], { duration: rnd(1700, 2600), delay: rnd(0, 600), easing:'cubic-bezier(.45,0,.75,.6)', fill:'both' });
        }
      }, delay);
    }
    wave(950);
    wave(1900);
  }
  /* 奖励数字从 0 滚到实得 */
  function countUp(){
    var bs = $('okGrid').getElementsByTagName('b');
    for(var i=0;i<bs.length;i++){
      (function(b){
        var t = b.lastChild;
        if(!t || t.nodeType !== 3) return;
        var end = parseFloat(t.nodeValue);
        if(isNaN(end)) return;
        var dec = (t.nodeValue.split('.')[1] || '').length;
        var t0 = 0;
        t.nodeValue = (0).toFixed(dec);
        setTimeout(function(){
          function step(ts){
            if(!t0) t0 = ts;
            var k = Math.min(1, (ts - t0) / 800);
            var e = 1 - Math.pow(1 - k, 3);
            t.nodeValue = (end * e).toFixed(dec);
            if(k < 1) requestAnimationFrame(step);
          }
          requestAnimationFrame(step);
        }, 800);
      })(bs[i]);
    }
  }

  /* ---------- 签到成功后回首页 ---------- */
  var backTimer = null;
  function goHomePage(){
    if(invited){ location.href = 'sign.html'; return; }
    if(backTimer){ clearInterval(backTimer); backTimer = null; }
    var r = document.referrer || '';
    var path = r.indexOf(location.origin) === 0 ? r.slice(location.origin.length) : '';
    /* 从首页进来的：后退回首页（保留首页滚动位置），否则直接打开首页 */
    if(path && /(\/|index\.html)(\?[^#]*)?(#.*)?$/.test(path.split('#')[0]) && !/sign\.html/.test(path)){ history.back(); return; }
    location.href = 'index.html';
  }

  /* ---------- 已签详情 ---------- */
  /* 今日答题失败：统一收口，文案由触发原因决定 */
  function failToday(msg){
    var snap = quizSnap(), rec = {reason: msg || '本次答题未答对，当日未获得奖励'}, kk;
    for(kk in snap) rec[kk] = snap[kk];
    S.failed[TODAY] = rec;
    S.failMsg = msg || '';
    renderAll();
    /* 面板不再关掉了，底部那两个按钮和弹窗里的一模一样，直接收走 */
    var ft = document.getElementsByClassName('quiz-ft')[0];
    if(ft) ft.style.display = 'none';
  }

  function showFailNote(key, ansLabel){
    var isToday = (key === TODAY);
    $('failTitle').textContent = isToday ? '很遗憾，本次未获得奖励' : '当天未获得奖励';
    $('failSub').textContent = isToday ? '本次答题未答对' : '当天答题未全部答对';
    var fa = $('failAns');
    if(ansLabel){
      fa.innerHTML = '正确答案：<b>' + escapeText(ansLabel) + '</b>';
      fa.hidden = false;
    } else {
      fa.hidden = true;
      fa.innerHTML = '';
    }
    $('failNote').textContent = isToday ? '明日再来，加油' : '该日机会已用完';
    $('failOk').textContent = isToday ? '我知道了' : '知道了';
  }

  function showFail(){
    /* failToday 可能已经写过一条，这里只补答题快照，别把失败原因冲掉 */
    var snap = quizSnap(), prev = S.failed[TODAY], rec, kk;
    rec = (prev && typeof prev === 'object') ? prev : {};
    if(!rec.reason) rec.reason = '本次答题未答对，当日未获得奖励';
    for(kk in snap) rec[kk] = snap[kk];
    S.failed[TODAY] = rec;
    renderAll();
    var item = Q.list[Q.idx], lbl = item ? ansLabelOf(item) : '';
    showFailNote(TODAY, lbl);
    hideQuizLoad();
    closeMask('maskQuiz', true);
    openMask('maskFail');
  }

  /* ---------- 签到记录详情 ---------- */
  /* 点列表里任意一行：成功看当时答的题和收益，失败看答错的选项和失败原因 */
  function openRec(key){
    var rec = S.signed[key], fail = S.failed[key];
    var isOk = !!rec;
    var obj = isOk ? rec : (fail && typeof fail === 'object' ? fail : null);
    var d = key.split('-');
    var dd = parseInt(d[2],10);
    var dt = new Date(parseInt(d[0],10), parseInt(d[1],10)-1, dd);

    $('recStrip').className = 'modal-strip' + (isOk ? '' : ' fail');
    $('recK').textContent = isOk ? 'CHECKED IN' : 'NOT PASSED';
    $('recK').style.color = isOk ? '#d92b52' : '#a68f96';
    $('recTitle').textContent = isOk ? '签到成功' : '签到失败';
    $('recDate').textContent = parseInt(d[1],10) + ' 月 ' + dd + ' 日 · 星期' + WEEK[dt.getDay()];

    var why = $('recWhy');
    if(!isOk && obj && obj.reason){
      why.textContent = obj.reason;
      why.hidden = false;
    }else{
      why.textContent = '';
      why.hidden = true;
    }

    var box = $('recQuiz'), html = '', i, cls, tag, mk;
    if(obj && obj.q && obj.opts && obj.opts.length){
      html += '<div class="rec-quiz">';
      if(obj.cat){ html += '<span class="rec-cat">' + escapeText(obj.cat) + '</span>'; }
      html += '<p class="rec-q">' + escapeText(obj.q) + '</p><ul class="rec-opts">';
      for(i=0;i<obj.opts.length;i++){
        cls = ''; tag = ''; mk = 'ABCD'.charAt(i);
        if(i === obj.a){ cls = 'right'; tag = isOk ? '答对' : '正确答案'; }
        else if(!isOk && i === obj.pick){ cls = 'wrong'; tag = '你的选择'; }
        html += '<li' + (cls ? ' class="' + cls + '"' : '') + '>' +
          '<span class="rec-mk">' + mk + '</span>' +
          '<span class="rec-tx">' + escapeText(obj.opts[i]) + '</span>' +
          (tag ? '<em>' + tag + '</em>' : '') + '</li>';
      }
      html += '</ul></div>';
    }else{
      html = '<p class="rec-none">' +
        (isOk ? '当天没有答题，直接签到成功' : '当天没有留下答题详情') + '</p>';
    }
    box.innerHTML = html;

    var gain = $('recGain');
    if(isOk){
      var g = '';
      if(rec.point > 0){ g += '<div><span>积分</span><b><i>+</i>' + rec.point + '</b></div>'; }
      if(rec.cash > 0){
        if(g){ g += '<i></i>'; }
        g += '<div><span>佣金</span><b><i>&#165;</i>' + money(rec.cash) + '</b></div>';
      }
      if(!g){ g = '<div><span>本次奖励</span><b style="font-size:16px">已暂停发放</b></div>'; }
      gain.innerHTML = g;
      gain.hidden = false;
    }else{
      gain.innerHTML = '';
      gain.hidden = true;
    }

    openMask('maskRec');
  }

  function showDone(key){
    var rec = S.signed[key];
    var d = key.split('-');
    var dd = parseInt(d[2],10);
    var dt = new Date(parseInt(d[0],10), parseInt(d[1],10)-1, dd);
    $('doneDate').textContent = parseInt(d[1],10) + ' 月 ' + dd + ' 日 · 星期' + WEEK[dt.getDay()];

    var html = '';
    if(rec.point > 0) html += '<div><span>积分</span><b><i>+</i>'+rec.point+'</b></div>';
    else html += '<div><span>积分</span><b class="none">—</b></div>';
    if(rec.cash > 0) html += '<i></i><div><span>佣金</span><b><i>¥</i>'+money(rec.cash)+'</b></div>';
    else html += '<i></i><div><span>佣金</span><b class="none">—</b></div>';

    $('doneGain').innerHTML = html;
    openMask('maskDone');
  }

  function onCellClick(key){
    if(!key) return;
    if(S.signed[key]){ showDone(key); return; }
    if(S.failed[key]){ showFailNote(key); openMask('maskFail'); return; }
    if(key === TODAY){ startSign(); return; }
    if(key > TODAY){ toast('还没到这一天，先别急'); return; }
    toast('当天未签到，签到不支持补签');
  }

  /* ---------- 面板 ---------- */
  function setSw(id, on){
    var el = $(id);
    if(on) el.classList.add('on'); else el.classList.remove('on');
  }

  function renderQuestionSettings(){
    var list = $('quizSettings'), groups = $('quizActivityGroups'), mix = questionMix();
    if(!list.children.length){
      list.innerHTML = QCATS.map(function(cat){
        return '<div class="question-row" id="quizRow-' + cat.id + '" style="--group-color:' + cat.color + '">' +
          '<b>' + cat.label + '</b><label class="question-ratio">' +
          '<input type="number" inputmode="numeric" min="0" max="100" step="1" aria-label="' +
          cat.label + '比例（百分比）" data-question-ratio="' + cat.id + '"><span aria-hidden="true">%</span></label>' +
          '<label class="question-switch"><input type="checkbox" role="switch" aria-label="' + cat.label +
          '参与抽题" data-question-category="' + cat.id + '"><span aria-hidden="true"></span></label></div>';
      }).join('');
      groups.innerHTML = QCATS.filter(function(cat){ return LINK_GROUPS[cat.id]; }).map(function(cat){
        return '<fieldset class="question-group ' + cat.id + '"><legend>' + cat.label + '</legend><div>' +
          LINK_GROUPS[cat.id].map(function(id){
            var act = LINK_ACTS[id];
            return '<label><input type="checkbox" data-question-activity="' + id + '"><span>' +
              (act.label || act.name) + '<small hidden>已结束</small></span></label>';
          }).join('') + '</div></fieldset>';
      }).join('');
      $('quizMix').innerHTML = QCATS.map(function(cat){
        return '<i id="quizMix-' + cat.id + '" style="--group-color:' + cat.color + '"></i>';
      }).join('');
    }

    QCATS.forEach(function(cat){
      var row = mix.byId[cat.id], el = $('quizRow-' + cat.id);
      var ratio = el.querySelector('[data-question-ratio]');
      ratio.value = row.ratio;
      ratio.disabled = !row.enabled || !row.items.length || mix.available.length === 1;
      el.classList.toggle('is-off', !row.enabled || !row.items.length);
      el.querySelector('[data-question-category]').checked = row.enabled;
      $('quizMix-' + cat.id).style.flexGrow = row.ratio;
    });
    groups.querySelectorAll('[data-question-activity]').forEach(function(box){
      var id = box.getAttribute('data-question-activity'), ended = activityIsEnded(id);
      box.checked = !ended && S.questionSettings.activities[id];
      box.disabled = ended;
      box.closest('label').querySelector('small').hidden = !ended;
    });
    var participating = QCATS.filter(function(cat){ return mix.byId[cat.id].ratio > 0; });
    $('quizMixSummary').textContent = participating.length ?
      participating.length + ' / ' + QCATS.length + ' 类 · 100%' : '暂无可抽题目';
    renderMaker(mix);
  }

  function renderPanel(){
    var html = '';
    for(var i=0;i<LEVELS.length;i++){
      html += '<button class="lv'+(S.level===LEVELS[i].id?' on':'')+'" type="button" data-lv="'+LEVELS[i].id+'">'+LEVELS[i].short+'</button>';
    }
    $('lvGrid').innerHTML = html;

    renderQuestionSettings();

    var sh = '';
    for(var j=0;j<SCENES.length;j++){
      sh += '<button class="sc" type="button" data-sc="'+SCENES[j].id+'"><i>'+pad(j+1)+'</i><span>'+SCENES[j].label+'</span></button>';
    }
    $('sceneList').innerHTML = sh;

    setSw('swSign', S.signOn);
    setSw('swQuiz', S.quizOn);
    setSw('swPoint', S.pointOn);
    setSw('swCash', S.cashOn);
    setSw('swShare', S.shareOn);
    setSw('swQual', S.qualOff);
    setSw('swFollow', S.followed);
    setSw('swRetry', S.retryOn);

    var seg = $('retrySeg').getElementsByTagName('button');
    for(var k=0;k<seg.length;k++){
      seg[k].className = (parseInt(seg[k].getAttribute('data-n'),10) === S.retryMax) ? 'on' : '';
    }
  }

  /* ---------- 店家出题（活动链接）演示 ---------- */
  var MK = { act:'special', item:'facial', q:'', opts:[], a:0 };
  function mkItem(){
    var a = LINK_ACTS[MK.act];
    for(var i=0;i<a.items.length;i++) if(a.items[i].id === MK.item) return a.items[i];
    return a.items[0];
  }
  function mkFill(){
    var it = mkItem();
    MK.item = it.id; MK.q = it.tq; MK.opts = it.to.slice(0); MK.a = it.ta;
  }
  function makerActivities(mix){
    return LINK_GROUPS.limited.concat(LINK_GROUPS.unlimited).filter(function(id){
      var group = categoryOf({link:{act:id}});
      return mix.byId[group].ratio > 0 && mix.allowedLinks.indexOf(id) >= 0;
    });
  }
  function renderMaker(mix){
    var box = $('mkBox');
    var choices = makerActivities(mix || questionMix());
    if(!choices.length){
      box.innerHTML = '<p class="mk-empty">开启一个活动链接题库并勾选活动后，就可以编题。</p>';
      return;
    }
    if(choices.indexOf(MK.act) < 0){
      MK.act = choices[0];
      MK.item = '';
      mkFill();
    } else if(!MK.opts.length){
      mkFill();
    }
    var a = LINK_ACTS[MK.act], i;
    var html = '<p class="mk-k">选择活动</p><div class="mk-acts" role="group" aria-label="选择活动">';
    choices.forEach(function(id){
      var act = LINK_ACTS[id], selected = id === MK.act;
      html += '<button type="button" data-mk-act="' + id + '" aria-pressed="' + selected +
        '" class="' + (selected ? 'on' : '') + '">' + (act.label || act.name) + '</button>';
    });
    html += '</div><p class="mk-k">选择关联内容</p><div class="mk-items">';
    for(i=0;i<a.items.length;i++){
      var it = a.items[i];
      var selected = it.id === MK.item;
      html += '<button type="button" data-mk-item="' + it.id + '" aria-pressed="' + selected + '" class="' +
        (selected ? 'on' : '') + '"><img src="' + it.img + '" alt=""><span><b>' + it.name + '</b>' +
        (it.price === undefined ? '' : '<small>¥' + it.price + '</small>') + '</span></button>';
    }
    html += '</div><label class="mk-k" for="mkQ">题目</label>' +
      '<input class="mk-q" id="mkQ" maxlength="40" value="' + escapeText(MK.q) + '">' + '<div class="mk-opts">';
    for(i=0;i<3;i++){
      var letter = 'ABC'[i], correct = i === MK.a;
      html += '<div class="mk-option' + (correct ? ' on' : '') + '"><button type="button" data-mk-a="' + i +
        '" aria-label="将选项 ' + letter + ' 设为正确答案" aria-pressed="' + correct + '">' + (correct ? '✓' : letter) + '</button>' +
        '<input data-mk-o="' + i + '" maxlength="16" value="' + escapeText(MK.opts[i] || '') +
        '" aria-label="选项 ' + letter + '" placeholder="选项 ' + letter + '"></div>';
    }
    html += '</div><p class="mk-tip">点左边圆圈设正确答案</p><button type="button" class="mk-save" id="mkSave">保存，用这道题体验签到</button>';
    box.innerHTML = html;
  }
  function saveMaker(){
    if(makerActivities(questionMix()).indexOf(MK.act) < 0){
      renderQuestionSettings();
      toast('这个活动已不参与抽题，请重新选择');
      return;
    }
    var q = ($('mkQ').value || '').replace(/^\s+|\s+$/g, ''), opts = [], i, a = 0, ins = $('mkBox').querySelectorAll('[data-mk-o]');
    for(i=0;i<ins.length;i++){
      var v = (ins[i].value || '').replace(/^\s+|\s+$/g, '');
      if(v){ if(i === MK.a) a = opts.length; opts.push(v); }
    }
    if(!q){ toast('请填写题目'); return; }
    if(opts.length < 2){ toast('至少填 2 个选项'); return; }
    if(!(ins[MK.a].value || '').replace(/^\s+|\s+$/g, '')){ toast('正确答案那一项不能空'); return; }
    var nq = {cat:'活动链接', link:{act:MK.act, item:MK.item}, q:q, opts:opts, a:a, hint:'答案在「' + LINK_ACTS[MK.act].name + '」里', custom:true};
    QUIZ.push(nq);
    S.customQ = nq;
    /* 今天已签过就清掉，方便马上体验这道题 */
    delete S.signed[TODAY]; delete S.failed[TODAY]; S.retryUsed = 0;
    try { sessionStorage.removeItem(signedKey); if(!invited) sessionStorage.removeItem('nicai_sign_toast'); } catch(e){}
    closeMask('maskDemo');
    renderAll();
    toast('已保存，点「立即签到」体验这道题');
  }

  function resetState(keepQuestions){
    S.signOn = true; S.quizOn = true; S.pointOn = true; S.cashOn = true;
    S.shareOn = true; S.qualOff = false; S.mode = 'strict'; S.level = 4;
    S.retryOn = true; S.retryMax = 1; S.retryUsed = 0; S.failMsg = '';
    S.followed = false;
    if(!keepQuestions){
      S.questionSettings = defaultQuestionSettings();
      for(var i=QUIZ.length-1;i>=0;i--) if(QUIZ[i].custom) QUIZ.splice(i, 1);
      MK = { act:'special', item:'facial', q:'', opts:[], a:0 };
    }
    S.customQ = null;
    try { sessionStorage.removeItem(signedKey); if(!invited) sessionStorage.removeItem('nicai_sign_toast'); } catch(e){}
    S.signed = seedSign();
    S.failed = seedFail();
    S.guestTried = false; S.shareReward = 0;
    S.logged = true; S.phone = ''; S.nick = ''; S.avatar = false;
  }

  function applyScene(id){
    resetState(true);
    if(id==='signoff') S.signOn = false;
    else if(id==='quizoff') S.quizOn = false;
    else if(id==='strict'){ S.quizOn = true; S.mode = 'strict'; S.retryOn = false; }
    else if(id==='loose'){ S.quizOn = true; S.mode = 'loose'; S.retryOn = true; S.retryMax = 1; }
    else if(id==='open'){ S.quizOn = true; S.mode = 'open'; S.retryOn = true; S.retryMax = 1; }
    else if(id==='done'){
      var sq = seedQuiz(2);
      S.signed[TODAY] = {point:30, cash:0.19, cat:sq.cat, q:sq.q, opts:sq.opts, a:sq.a, pick:sq.a};
    }
    else if(id==='pointoff') S.pointOn = false;
    else if(id==='cashoff') S.cashOn = false;
    else if(id==='bothoff'){ S.pointOn = false; S.cashOn = false; }
    else if(id==='logout'){ S.logged = false; S.level = 1; }
    /* 分享奖励是「好友签到后」才到账的，点分享当下不会发；
       这个场景直接把已到账的分享佣金摆出来，让演示能看到效果 */
    else if(id==='share') S.shareReward = 0.15;

    closeAll();
    renderPanel();
    renderAll();

    var list = $('sceneList').getElementsByTagName('button');
    for(var i=0;i<list.length;i++){
      list[i].className = (list[i].getAttribute('data-sc')===id) ? 'sc on' : 'sc';
    }

    var name = '默认';
    for(var k=0;k<SCENES.length;k++){
      if(SCENES[k].id === id) name = SCENES[k].label.split(' · ')[0];
    }
    $('demoFab').title = '场景演示：' + name;
  }

  /* ---------- 事件 ---------- */
  // 好友邀请与火热活动使用首页同款签到卡，进度取当前签到身份。
  function showSignIntro(){
    if(params.get('go') === '1' || (!invited && params.get('intro') !== '1')) return;
    var dialog = document.createElement('dialog');
    dialog.className = 'sp-mask sign-intro';
    dialog.setAttribute('aria-label', '每日签到');
    var record = S.signed[TODAY];
    dialog.innerHTML = MemberSignCard.html({
      streak: calcStreak(), signed: todaySigned(),
      point: record ? record.point : (S.pointOn ? lv().point : 0),
      cash: record ? record.cash : (S.cashOn ? lv().cash : 0)
    });
    document.querySelector('.phone').appendChild(dialog);
    dialog.addEventListener('close', function(){ dialog.remove(); });
    dialog.addEventListener('click', function(event){
      if(!dialog.open) return;
      if(event.target.closest('[data-sp-go]')){
        dialog.close();
        startSign();
      }else if(event.target === dialog || event.target.closest('[data-sp-close]')) dialog.close();
    });
    dialog.showModal();
  }

  function bindSignShare(){
    if(invited){
      document.querySelector('.hero-streak em').textContent = '好友邀请 · 连续签到';
      $('barBack').setAttribute('aria-label','返回我的签到');
      $('okBtn').textContent = '收下，返回我的签到';
      $('btnShare').textContent = '返回我的签到';
      $('btnShare').addEventListener('click', goHomePage);
      return;
    }
    $('btnShare').addEventListener('click', function(){
      MemberCard.open({
        id: 'signShare',
        link: new URL('sign.html?invite=friend', location.href).href,
        openCard: true,
        heading: '每日签到 · 连签 7 天开惊喜礼盒',
        headline: S.pointOn ? '签到领积分' : S.cashOn ? '签到领佣金' : '每日签到',
        caption: '每天来签到\n好礼等你拿',
        art: document.querySelector('.hero-art'),
        reward: S.shareOn ? '好友通过链接首次签到，你可获得额外佣金' : ''
      });
    });
  }

  function bind(){
    bindSignShare();
    $('signBtn').addEventListener('click', function(){
      if(this.getAttribute('data-back') === '1'){
        V.y = YEAR; V.m = MONTH;
        renderAll();
        return;
      }
      if(!S.signOn){ toast('活动暂未开放，请留意后续通知'); return; }
      if(todaySigned()){ showDone(TODAY); return; }
      startSign();
    });

    /* 月份切换 */
    $('calPrev').addEventListener('click', function(){ shiftMonth(-1); });
    $('calNext').addEventListener('click', function(){ shiftMonth(1); });
    $('calTitle').addEventListener('click', function(){
      pickY = V.y;
      renderMonthPicker();
      openMask('maskMonth');
    });
    /* 签到历史：整屏滑入 / 返回 */
    $('histEntry').addEventListener('click', openHist);
    $('histBack').addEventListener('click', closeHist);
    /* 结果分段：全部 / 成功签到 / 失败签到 */
    var segs = document.getElementsByClassName('hp-seg-btn'), si;
    for(si=0; si<segs.length; si++){
      segs[si].addEventListener('click', function(){
        histTab = this.getAttribute('data-st');
        var bs = document.getElementsByClassName('hp-seg-btn'), bi;
        for(bi=0; bi<bs.length; bi++){
          bs[bi].setAttribute('aria-selected', bs[bi].getAttribute('data-st') === histTab ? 'true' : 'false');
        }
        refreshHist();
      });
    }
    /* 点某一行看当天答了什么 */
    $('histList').addEventListener('click', function(e){
      var b = e.target;
      while(b && b !== this && !b.hasAttribute('data-k')){ b = b.parentNode; }
      if(!b || b === this){ return; }
      openRec(b.getAttribute('data-k'));
    });
    $('recOk').addEventListener('click', function(){ closeMask('maskRec'); });
    /* 滚到离底部 80px 就续下一页 */
    var hpScroll = document.getElementsByClassName('hp-scroll')[0];
    if(hpScroll){
      hpScroll.addEventListener('scroll', function(){
        if(hpScroll.scrollTop + hpScroll.clientHeight >= hpScroll.scrollHeight - 80){ loadMoreHist(); }
      });
    }
    /* 时间筛选：一个日期按钮 + 清除，点开底部面板按年/按月/按日 */
    $('datePick').addEventListener('click', openPicker);
    $('dateClear').addEventListener('click', pkClearAll);
    $('dtMask').addEventListener('click', closePicker);
    $('pkCancel').addEventListener('click', closePicker);
    $('pkX').addEventListener('click', closePicker);
    $('pkClear').addEventListener('click', pkClearAll);
    $('pkOk').addEventListener('click', pkApply);
    var pkModeBox = document.getElementsByClassName('pk-mode')[0];
    if(pkModeBox){
      var pms = pkModeBox.getElementsByTagName('button'), pmi;
      for(pmi=0; pmi<pms.length; pmi++){
        pms[pmi].addEventListener('click', function(){ pkSetMode(this.getAttribute('data-mode')); });
      }
    }
    pkBind($('pkYear'), 'y', pkRebuildDay);
    pkBind($('pkMonth'), 'm', pkRebuildDay);
    pkBind($('pkDay'), 'd', pkUpdateSel);

    $('failOk').addEventListener('click', function(){
      closeMask('maskFail');
      closeMask('maskQuiz');
    });
    $('mClose').addEventListener('click', function(){ closeMask('maskMonth'); });
    $('maskMonth').addEventListener('click', function(e){
      if(e.target === this) closeMask('maskMonth');
    });
    $('mGrid').addEventListener('click', function(e){
      var el = e.target;
      while(el && el !== this && !el.getAttribute('data-m')) el = el.parentNode;
      if(!el || el === this) return;
      if(el.className.indexOf('future') >= 0) return;
      V.y = pickY;
      V.m = parseInt(el.getAttribute('data-m'),10);
      closeMask('maskMonth');
      renderAll();
    });

    $('calGrid').addEventListener('click', function(e){
      var el = e.target;
      while(el && el !== this && !el.getAttribute('data-date')) el = el.parentNode;
      if(el && el !== this) onCellClick(el.getAttribute('data-date'));
    });

    $('opts').addEventListener('click', function(e){
      var el = e.target;
      while(el && el !== this && el.tagName !== 'BUTTON') el = el.parentNode;
      if(el && el.tagName === 'BUTTON') pickOpt(parseInt(el.getAttribute('data-i'),10));
    });

    $('quizNext').addEventListener('click', quizNext);
    $('quizQuit').addEventListener('click', function(){
      stopRead();
      closeMask('maskQuiz');
      toast('已退出，稍后再来签到');
    });


    /* 点「收下」一次性收干净：成功弹窗和下面的答题面板一起退 */
    $('okBtn').addEventListener('click', function(){
      closeMask('maskOk');
      closeMask('maskQuiz');
      goHomePage();
    });
    /* 留在签到页：收起庆祝，回到日历（今天已打勾） */
    $('fxPick').addEventListener('click', function(e){
      var t = e.target.closest ? e.target.closest('[data-fp]') : null;
      if(!t || !fxLink) return;
      stopBack();
      if(t.getAttribute('data-fp') === 'no'){
        $('fxPick').className = 'fx-pick done';
        $('fxPick').innerHTML = '<p class="fp-k">好的，下次给你推荐别的</p>';
        return;
      }
      if(fxLink.activity && window.MemberCampaigns.isEnded(fxLink.activity)){ renderPick(); return; }
      if(fxLink.rule){ openMask('maskRule'); return; }
      if(!fxLink.to){ toast(fxLink.soon || '页面筹备中'); return; }
      openLinkView(fxLink.to, fxLink.title, '返回');
    });
    $('okStay').addEventListener('click', function(){
      if(backTimer){ clearInterval(backTimer); backTimer = null; }
      closeMask('maskOk');
      closeMask('maskQuiz', true);
      toast('今日已签到，奖励已到账');
    });
    $('doneBtn').addEventListener('click', function(){ closeMask('maskDone'); });
    $('ruleBtn').addEventListener('click', function(){ closeMask('maskRule'); });
    $('btnRule').addEventListener('click', function(){ openMask('maskRule'); });


    $('lvGrid').addEventListener('click', function(e){
      var el = e.target;
      while(el && el !== this && !el.getAttribute('data-lv')) el = el.parentNode;
      if(!el || el === this) return;
      S.level = parseInt(el.getAttribute('data-lv'),10);
      S.logged = S.level !== 1;
      S.signed = invited ? {} : {'2026-12-02': {point:30, cash:0.19}};
      S.guestTried = false;
      if(window.NicaiLogin) NicaiLogin.reset();
      closeAll();
      renderPanel(); renderAll();
    });

    function bindSw(id, key){
      $(id).addEventListener('click', function(){
        S[key] = !S[key];
        setSw(id, S[key]);
        closeAll();
        renderAll();
      });
    }
    bindSw('swSign','signOn');
    bindSw('swQuiz','quizOn');
    bindSw('swPoint','pointOn');
    bindSw('swCash','cashOn');
    bindSw('swShare','shareOn');
    bindSw('swQual','qualOff');
    bindSw('swFollow','followed');
    bindSw('swRetry','retryOn');

    $('quizSettings').addEventListener('change', function(e){
      var category = e.target.getAttribute('data-question-category');
      var ratio = e.target.getAttribute('data-question-ratio');
      if(category) S.questionSettings.enabled[category] = e.target.checked;
      if(ratio) setQuestionRatio(ratio, e.target.valueAsNumber);
      renderQuestionSettings();
    });
    $('quizActivityGroups').addEventListener('change', function(e){
      var id = e.target.getAttribute('data-question-activity');
      if(!id) return;
      S.questionSettings.activities[id] = e.target.checked;
      renderQuestionSettings();
    });
    $('mkBox').addEventListener('input', function(e){
      var option = e.target.getAttribute('data-mk-o');
      if(e.target.id === 'mkQ') MK.q = e.target.value;
      if(option !== null) MK.opts[Number(option)] = e.target.value;
    });
    $('mkBox').addEventListener('click', function(e){
      var t = e.target.closest ? e.target.closest('[data-mk-act],[data-mk-item],[data-mk-a],#mkSave') : null;
      if(!t) return;
      if(t.id === 'mkSave'){ saveMaker(); return; }
      var act = t.getAttribute('data-mk-act'), item = t.getAttribute('data-mk-item'), answer = t.getAttribute('data-mk-a');
      if(act && act !== MK.act){ MK.act = act; MK.item = ''; mkFill(); }
      if(item && item !== MK.item){ MK.item = item; mkFill(); }
      if(answer !== null) MK.a = Number(answer);
      renderMaker();
      var selector = act ? '[data-mk-act="' + act + '"]' : item ? '[data-mk-item="' + item + '"]' : '[data-mk-a="' + answer + '"]';
      var next = this.querySelector(selector);
      if(next) next.focus({preventScroll:true});
    });

    $('retrySeg').addEventListener('click', function(e){
      var el = e.target;
      while(el && el !== this && !el.getAttribute('data-n')) el = el.parentNode;
      if(!el || el === this) return;
      S.retryMax = parseInt(el.getAttribute('data-n'),10);
      closeAll();
      renderPanel(); renderAll();
    });

    $('sceneList').addEventListener('click', function(e){
      var el = e.target;
      while(el && el !== this && !el.getAttribute('data-sc')) el = el.parentNode;
      if(!el || el === this) return;
      applyScene(el.getAttribute('data-sc'));
    });

    $('barBack').addEventListener('click', function(){ goHomePage(); });
  $('demoFab').addEventListener('click', function(){ renderPanel(); openMask('maskDemo'); });
  $('demoClose').addEventListener('click', function(){ closeMask('maskDemo'); });
  $('maskDemo').addEventListener('click', function(e){ if(e.target === this) closeMask('maskDemo'); });
  $('resetBtn').addEventListener('click', function(){
      resetState();
      closeAll();
      renderPanel(); renderAll();
      $('demoFab').title = '场景演示：默认';
      var list = $('sceneList').getElementsByTagName('button');
      for(var i=0;i<list.length;i++) list[i].className = 'sc';
      toast('已重置为默认演示状态');
    });
  }

  renderPanel();
  renderAll();
  bind();
  showSignIntro();

  /* 从首页「立即签到」进来（sign.html?go=1）：替用户点一次「立即签到」，直接出题，少点一次；参数用完就去掉，刷新或返回不会再弹 */
  (function(){
    if(!/[?&]go=1(&|$)/.test(location.search)) return;
    try { history.replaceState(null, '', location.pathname + location.search.replace(/([?&])go=1(&|$)/, function(m, p, q){ return q ? p : ''; }) + location.hash); } catch(e){}
    if(todaySigned() || S.failed[TODAY]) return;
    setTimeout(startSign, 350);
  })();

})();

/* ============================================================
   妮采 · 登录模块（各页共用，母版）
   用法：
     NicaiLogin.open({
       sub:      '登录后可领取会员专属礼品',            // 第一步副标
       tip:      '使用微信绑定的手机号，用于接收领取凭证', // 手机号下方说明
       authDesc: '用于会员登录与领取凭证',               // 微信授权弹窗说明
       denyTip:  '需授权手机号才能领取礼品',             // 拒绝授权提示
       force:    false,   // true = 忽略已有登录态，强制走一遍
       persist:  true,    // true = 登录状态写 localStorage
       onDone:   function(p){}  // p = {phone,name,realName,gender,avatar}
     });
     NicaiLogin.profile        当前资料
     NicaiLogin.isLogged()     是否资料齐全
     NicaiLogin.reset()        清空登录态（演示重置用）
   ============================================================ */
(function(){
  if(window.NicaiLogin) return;

  var KEY = 'nicai_login_v1';
  var P = { phone:'', login:false, name:'', realName:'', gender:'', avatar:'' };
  var O = {};
  var persist = false;
  var tTimer = null;

  var WX_AV = '<svg viewBox="0 0 48 48" aria-hidden="true">'
    + '<rect width="48" height="48" rx="24" fill="#e6e8ea"/>'
    + '<circle cx="24" cy="19.4" r="7.2" fill="#fff"/>'
    + '<path d="M24 28.8c-7 0-12.1 3.8-13.1 9.2h26.2c-1-5.4-6.1-9.2-13.1-9.2z" fill="#fff"/>'
    + '</svg>';

  var CSS = [
    '.nl-sheet{position:fixed;top:0;right:0;bottom:0;left:0;z-index:900;display:flex;align-items:flex-end;justify-content:center}',
    '.nl-sheet[hidden]{display:none}',
    '.nl-mask{position:absolute;top:0;right:0;bottom:0;left:0;background:rgba(58,43,48,.44)}',
    '.nl-body{position:relative;width:100%;max-width:480px;background:#fff;border-radius:22px 22px 0 0;padding:20px 16px 16px;animation:nlUp .26s ease}',
    '@keyframes nlUp{from{transform:translateY(44px);opacity:.35}to{transform:none;opacity:1}}',
    '.nl-title{margin:0 0 4px;text-align:center;font-size:15.5px;font-weight:600;color:#3a2b30}',
    '.nl-sub{margin:0;text-align:center;font-size:11.5px;color:#a99a9f}',
    '.nl-wx{display:flex;align-items:center;justify-content:center;width:100%;height:48px;margin:18px 0 0;padding:0;border:none;border-radius:12px;background:#07c160;color:#fff;font-family:inherit;font-size:15px;font-weight:600;letter-spacing:.02em;box-shadow:0 8px 20px -12px rgba(7,193,96,.92);-webkit-appearance:none;cursor:pointer}',
    '.nl-wx:active{background:#06ad56}',
    '.nl-wx.ok{background:#f0faf4;color:#1f9d63;box-shadow:inset 0 0 0 1.4px #bfe6d3}',
    '.nl-wx.ok .nl-wxb{display:none}',
    '.nl-wxb{width:20px;height:20px;flex:none;margin-right:8px}',
    '.nl-tip{margin:10px 0 0;text-align:center;font-size:11px;color:#b39aa2}',
    '.nl-main{width:100%;height:44px;margin:20px 0 0;border:0;border-radius:14px;background:linear-gradient(135deg,#e8607c,#c74d66);color:#fff;font-family:inherit;font-size:15px;font-weight:600;letter-spacing:.02em;cursor:pointer;box-shadow:0 8px 18px -10px rgba(199,77,102,.85);-webkit-appearance:none}',
    '.nl-main:disabled{background:#ebdbe0;color:#a8909a;box-shadow:none;cursor:default}',
    '.nl-top{display:flex;flex-direction:column;align-items:center;margin:8px 0 0}',
    '.nl-avatar{width:72px;height:72px;padding:0;border:none;border-radius:50%;background:#f7f1f3;overflow:hidden;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 1.5px #eee0e5}',
    '.nl-avatar.has{background:#e6e8ea;box-shadow:inset 0 0 0 1.5px #e2e5e7}',
    '.nl-avatar svg{width:100%;height:100%;display:block}',
    '.nl-av-empty{font-size:30px;font-weight:300;color:#cbb9be;line-height:1}',
    '.nl-av-tip{margin:9px 0 0;font-size:11.5px;color:#b39aa2}',
    '.nl-field{margin:18px 0 0}',
    '.nl-gap{margin-top:14px}',
    '.nl-input{display:block;width:100%;height:46px;padding:0 14px;box-sizing:border-box;border:none;border-radius:12px;background:#f9f5f6;font-size:14px;color:#4a3a40;outline:none;box-shadow:inset 0 0 0 1.4px #f1e5e9;-webkit-appearance:none}',
    '.nl-input:focus{background:#fff;box-shadow:inset 0 0 0 1.4px #e8b8c6}',
    '.nl-input::placeholder{color:#c2aab1}',
    '.nl-nick-tip{margin:6px 0 0;font-size:11px;color:#b39aa2}',
    '.nl-nick-wx{display:flex;align-items:center;gap:8px;width:100%;margin:8px 0 0;padding:9px 12px;border-radius:12px;text-align:left;font-size:13px;color:#2a1a20;background:#f2fbf5;box-shadow:inset 0 0 0 1px #c9ecd6}',
    '.nl-nick-wx i{flex:none;width:20px;height:20px;border-radius:6px;background:#07c160 url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3Cpath d=%27M8.9 5.3C5.6 5.3 3 7.5 3 10.2c0 1.5.8 2.8 2.1 3.7l-.5 1.6 1.9-1c.5.2 1 .3 1.5.3h.5a4.3 4.3 0 01-.2-1.4c0-2.4 2.4-4.3 5.3-4.3h.3c-.6-2.1-2.9-3.8-5-3.8z%27 fill=%27%23fff%27/%3E%3Cpath d=%27M21 14.3c0-2.1-2-3.8-4.6-3.8s-4.6 1.7-4.6 3.8 2 3.8 4.6 3.8c.5 0 1-.1 1.5-.2l1.6.8-.4-1.4c1.1-.7 1.9-1.8 1.9-3z%27 fill=%27%23fff%27/%3E%3C/svg%3E") center/16px no-repeat}',
    '.nl-nick-wx span{flex:1;min-width:0}.nl-nick-wx b{color:#07a856}',
    '.nl-nick-wx em{flex:none;padding:0 8px;border-radius:10px;font-style:normal;font-size:11.5px;font-weight:700;line-height:22px;color:#fff;background:#07c160}',
    '.nl-nick-wx.done{background:#fff;box-shadow:inset 0 0 0 1px #eadfe3}.nl-nick-wx.done em{color:#8a7a80;background:#f3eef0}',
    '.nl-sex{display:flex;margin:14px 0 0}',
    '.nl-sex-btn{flex:1;height:46px;padding:0;display:flex;align-items:center;justify-content:center;border:none;border-radius:12px;background:#f9f5f6;color:#8a6f78;font-family:inherit;font-size:14px;font-weight:600;box-shadow:inset 0 0 0 1.4px #f1e5e9;cursor:pointer;-webkit-appearance:none}',
    '.nl-sex-btn svg{display:block;width:17px;height:17px;margin-right:6px;flex:none}',
    '.nl-sex-btn + .nl-sex-btn{margin-left:12px}',
    '.nl-sex-btn.on{background:linear-gradient(135deg,#ff9dba,#e2406a);color:#fff;box-shadow:0 8px 16px -10px rgba(200,60,95,.8)}',
    '.nl-auth{position:fixed;top:0;right:0;bottom:0;left:0;z-index:920;display:flex;align-items:center;justify-content:center;padding:0 44px}',
    '.nl-auth[hidden]{display:none}',
    '.nl-auth-mask{position:absolute;top:0;right:0;bottom:0;left:0;background:rgba(0,0,0,.5)}',
    '.nl-auth-box{position:relative;width:100%;max-width:280px;background:#fff;border-radius:12px;overflow:hidden;animation:nlIn .22s cubic-bezier(.2,1.1,.4,1) both}',
    '@keyframes nlIn{from{transform:scale(.92);opacity:0}to{transform:none;opacity:1}}',
    '.nl-auth-app{margin:0;padding:20px 20px 0;text-align:center;font-size:13px;color:#8d8d8d}',
    '.nl-auth-title{margin:8px 0 0;padding:0 20px;text-align:center;font-size:16.5px;font-weight:600;color:#191919;line-height:1.4}',
    '.nl-auth-desc{margin:9px 0 0;padding:0 20px 20px;text-align:center;font-size:12.5px;color:#9a9a9a}',
    '.nl-auth-acts{display:flex;border-top:1px solid #ededed}',
    '.nl-auth-acts button{flex:1;height:50px;padding:0;border:none;background:transparent;font-family:inherit;font-size:16.5px;color:#191919;letter-spacing:.02em}',
    '.nl-auth-acts button + button{border-left:1px solid #ededed}',
    '.nl-ok{color:#07c160;font-weight:600}',
    '.nl-auth-acts button:active{background:#f5f5f5}',
    '.nl-av-body{padding-bottom:14px}',
    '.nl-av-title{margin:0 0 6px;text-align:center;font-size:12.5px;color:#a8919a}',
    '.nl-av-item{display:block;width:100%;height:52px;padding:0;border:none;background:transparent;font-family:inherit;font-size:16px;color:#2f2f2f}',
    '.nl-av-item:active{background:#f7f3f4}',
    '.nl-av-line{height:1px;margin:6px 0;background:#f2e8ec}',
    '.nl-av-cancel{color:#8a8a8a}',
    '.nl-toast{position:fixed;left:50%;bottom:110px;z-index:950;max-width:78%;padding:9px 16px;border-radius:10px;background:rgba(45,30,36,.9);color:#fff;font-size:12.5px;line-height:1.5;transform:translateX(-50%);opacity:0;transition:opacity .22s;pointer-events:none}',
    '.nl-toast.on{opacity:1}'
  ].join('');

  var HTML = ''
    + '<div class="nl-sheet" id="nlLogin" hidden>'
    +   '<div class="nl-mask" data-nl="closeLogin"></div>'
    +   '<div class="nl-body">'
    +     '<p class="nl-title">登录妮采会员</p>'
    +     '<p class="nl-sub" id="nlSub">登录后可领取会员专属礼品</p>'
    +     '<button class="nl-wx" type="button" id="nlPhoneBtn" data-nl="getPhone">'
    +       '<svg class="nl-wxb" viewBox="0 0 24 24" aria-hidden="true">'
    +         '<path d="M8.9 3.3C4.9 3.3 1.7 6 1.7 9.4c0 1.8 1 3.4 2.6 4.5l-.7 2 2.4-1.1c.6.2 1.2.3 1.8.3h.6c-.2-.5-.3-1.1-.3-1.7 0-2.9 2.9-5.3 6.5-5.3h.4c-.8-2.7-3.6-4.8-6.1-4.8z" fill="#fff"/>'
    +         '<path d="M22.3 13.4c0-2.6-2.5-4.7-5.6-4.7s-5.6 2.1-5.6 4.7 2.5 4.7 5.6 4.7c.6 0 1.2-.1 1.8-.3l2 .9-.5-1.7c1.4-.8 2.3-2.1 2.3-3.6z" fill="#fff"/>'
    +         '<circle cx="6.4" cy="8.2" r=".95" fill="#07c160"/>'
    +         '<circle cx="10.6" cy="8.2" r=".95" fill="#07c160"/>'
    +         '<circle cx="14.9" cy="12.6" r=".85" fill="#07c160"/>'
    +         '<circle cx="18.3" cy="12.6" r=".85" fill="#07c160"/>'
    +       '</svg>'
    +       '<span id="nlPhoneTxt">手机号快捷填写</span>'
    +     '</button>'
    +     '<p class="nl-tip" id="nlPhoneTip">使用微信绑定的手机号，用于接收领取凭证</p>'
    +     '<button class="nl-main" type="button" id="nlNext" data-nl="loginNext" disabled>下一步</button>'
    +   '</div>'
    + '</div>'
    + '<div class="nl-sheet" id="nlProfile" hidden>'
    +   '<div class="nl-mask" data-nl="closeProfile"></div>'
    +   '<div class="nl-body">'
    +     '<p class="nl-title">完善个人信息</p>'
    +     '<p class="nl-sub">设置头像、昵称、姓名和性别，便于门店识别你的身份</p>'
    +     '<div class="nl-top">'
    +       '<button class="nl-avatar" type="button" id="nlAvatar" data-nl="chooseAvatar"><span class="nl-av-empty">+</span></button>'
    +       '<p class="nl-av-tip">点击选择头像</p>'
    +     '</div>'
    +     '<div class="nl-field"><input class="nl-input" id="nlName" type="text" maxlength="12" placeholder="填写昵称"></div>'
    +     '<button class="nl-nick-wx" type="button" id="nlNickWx" data-nl="wxNick"><i></i><span>使用微信昵称「<b>王妮</b>」</span><em>一键填入</em></button>'
    +     '<p class="nl-nick-tip">也可以自己输入昵称</p>'
    +     '<div class="nl-field nl-gap"><input class="nl-input" id="nlRealName" type="text" maxlength="12" placeholder="填写真实姓名"></div>'
    +     '<div class="nl-sex" id="nlSex">'
    +       '<button class="nl-sex-btn" type="button" data-nl="sex" data-sex="female">'
    +         '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="9" r="4.3" stroke="currentColor" stroke-width="1.8"/><path d="M12 13.3V20.6M9.2 17.4h5.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>女'
    +       '</button>'
    +       '<button class="nl-sex-btn" type="button" data-nl="sex" data-sex="male">'
    +         '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.1" cy="13.9" r="4.3" stroke="currentColor" stroke-width="1.8"/><path d="M13.4 10.6 19.6 4.4M15.2 4.4h4.4v4.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>男'
    +       '</button>'
    +     '</div>'
    +     '<button class="nl-main" type="button" id="nlDone" data-nl="profileDone" disabled>完成并继续</button>'
    +   '</div>'
    + '</div>'
    + '<div class="nl-auth" id="nlAuth" hidden>'
    +   '<div class="nl-auth-mask"></div>'
    +   '<div class="nl-auth-box">'
    +     '<p class="nl-auth-app">妮采会员</p>'
    +     '<p class="nl-auth-title">申请获取并验证你的手机号</p>'
    +     '<p class="nl-auth-desc" id="nlAuthDesc">用于会员登录与领取凭证</p>'
    +     '<div class="nl-auth-acts">'
    +       '<button type="button" data-nl="authDeny">拒绝</button>'
    +       '<button class="nl-ok" type="button" data-nl="authAllow">允许</button>'
    +     '</div>'
    +   '</div>'
    + '</div>'
    + '<div class="nl-sheet" id="nlAv" hidden>'
    +   '<div class="nl-mask" data-nl="closeAv"></div>'
    +   '<div class="nl-body nl-av-body">'
    +     '<p class="nl-av-title">选择头像</p>'
    +     '<button class="nl-av-item" type="button" data-nl="avWx">使用微信头像</button>'
    +     '<button class="nl-av-item" type="button" data-nl="avAlbum">从相册选择</button>'
    +     '<button class="nl-av-item" type="button" data-nl="avCamera">拍照</button>'
    +     '<div class="nl-av-line"></div>'
    +     '<button class="nl-av-item nl-av-cancel" type="button" data-nl="closeAv">取消</button>'
    +   '</div>'
    + '</div>'
    + '<div class="nl-toast" id="nlToast"></div>';

  function $(id){ return document.getElementById(id); }

  function mount(){
    if($('nlLogin')) return;
    var st = document.createElement('style');
    st.id = 'nl-style';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
    var box = document.createElement('div');
    box.id = 'nl-root';
    box.innerHTML = HTML;
    document.body.appendChild(box);
  }

  function toast(msg){
    var t = $('nlToast');
    if(!t) return;
    t.textContent = msg;
    t.className = 'nl-toast on';
    if(tTimer) clearTimeout(tTimer);
    tTimer = setTimeout(function(){ t.className = 'nl-toast'; }, 2000);
  }

  function loadStore(){
    if(!persist) return;
    try{
      var raw = localStorage.getItem(KEY);
      if(!raw) return;
      var o = JSON.parse(raw);
      for(var k in o){ if(o.hasOwnProperty(k)) P[k] = o[k]; }
    }catch(e){}
  }
  function saveStore(){
    if(!persist) return;
    try{ localStorage.setItem(KEY, JSON.stringify(P)); }catch(e){}
  }

  function show(id){
    var el = $(id);
    if(el) el.removeAttribute('hidden');
  }
  function hide(id){
    var el = $(id);
    if(el) el.setAttribute('hidden','');
  }
  function hideAll(){
    hide('nlLogin'); hide('nlProfile'); hide('nlAv'); hide('nlAuth');
  }

  function isLogged(){
    return !!(P.login && P.phone && P.name && P.realName);
  }

  function renderAv(){
    var box = $('nlAvatar');
    if(!box) return;
    if(P.avatar === 'wx'){
      box.className = 'nl-avatar has';
      box.innerHTML = WX_AV;
    }else{
      box.className = 'nl-avatar';
      box.innerHTML = '<span class="nl-av-empty">+</span>';
    }
  }
  function renderSex(){
    var box = $('nlSex');
    if(!box) return;
    var bs = box.getElementsByTagName('button');
    for(var i=0;i<bs.length;i++){
      var on = bs[i].getAttribute('data-sex') === P.gender;
      bs[i].className = 'nl-sex-btn' + (on ? ' on' : '');
    }
  }
  function renderDone(){
    var b = $('nlDone');
    if(b) b.disabled = !(P.name && P.realName);
  }
  function renderLogin(){
    var tx = $('nlPhoneTxt');
    if(tx) tx.textContent = P.phone || '手机号快捷填写';
    var pb = $('nlPhoneBtn');
    if(pb) pb.className = 'nl-wx' + (P.phone ? ' ok' : '');
    var pt = $('nlPhoneTip');
    if(pt) pt.textContent = P.phone ? '已获取微信绑定手机号' : (O.tip || '使用微信绑定的手机号，用于接收领取凭证');
    var nx = $('nlNext');
    if(nx) nx.disabled = !P.phone;
  }
  function renderProfile(){
    var ne = $('nlName');
    if(ne && document.activeElement !== ne) ne.value = P.name || '';
    var re = $('nlRealName');
    if(re && document.activeElement !== re) re.value = P.realName || '';
    renderAv(); renderSex(); renderDone();
  }

  function done(){
    var cb = O.onDone;
    if(cb) cb({phone:P.phone, name:P.name, realName:P.realName, gender:P.gender, avatar:P.avatar});
  }
  function openProfile(){
    renderProfile();
    hide('nlLogin');
    show('nlProfile');
  }
  function openLogin(){
    renderLogin();
    hide('nlProfile');
    show('nlLogin');
  }

  function open(o){
    O = o || {};
    persist = !!O.persist;
    if(persist) loadStore();
    mount();

    var sub = $('nlSub');
    if(sub) sub.textContent = O.sub || '登录后可领取会员专属礼品';
    var ad = $('nlAuthDesc');
    if(ad) ad.textContent = O.authDesc || '用于会员登录与领取凭证';

    if(!O.force && isLogged()){ done(); return; }
    if(P.phone){ openProfile(); return; }
    openLogin();
  }

  /* ---- 交互 ---- */
  function hit(e, attr){
    var t = e.target;
    while(t && t !== document){
      if(t.getAttribute && t.getAttribute(attr)) return t;
      t = t.parentNode;
    }
    return null;
  }

  function bind(){
    document.addEventListener('click', function(e){
      var t = hit(e, 'data-nl');
      if(!t) return;
      var a = t.getAttribute('data-nl');
      switch(a){
        case 'closeLogin':   hide('nlLogin'); break;
        case 'closeProfile': hide('nlProfile'); break;
        case 'closeAv':      hide('nlAv'); break;
        case 'getPhone':     show('nlAuth'); break;
        case 'authDeny':
          hide('nlAuth');
          setTimeout(function(){ toast(O.denyTip || '需授权手机号才能继续'); }, 160);
          break;
        case 'authAllow':
          hide('nlAuth');
          P.phone = '138****6620';
          P.login = true;
          saveStore();
          renderLogin();
          setTimeout(function(){
            toast('已获取微信手机号');
            setTimeout(function(){
              hide('nlLogin');
              setTimeout(function(){
                if(P.name && P.realName) done();
                else openProfile();
              }, 240);
            }, 520);
          }, 220);
          break;
        case 'loginNext':
          if(t.disabled) return;
          if(!P.phone){ toast('请先获取微信手机号'); return; }
          hide('nlLogin');
          setTimeout(function(){
            if(P.name && P.realName) done();
            else openProfile();
          }, 240);
          break;
        case 'chooseAvatar': show('nlAv'); break;
        case 'avWx':
          P.avatar = 'wx';
          saveStore();
          renderAv();
          hide('nlAv');
          break;
        case 'avAlbum':
        case 'avCamera':
          hide('nlAv');
          toast('演示环境请使用微信头像');
          break;
        case 'wxNick':
          var nn = $('nlName');
          P.name = '王妮';
          if(nn) nn.value = P.name;
          saveStore();
          renderDone();
          t.className = 'nl-nick-wx done';
          t.innerHTML = '<i></i><span>已使用微信昵称「<b>王妮</b>」</span><em>可修改</em>';
          break;
        case 'sex':
          P.gender = t.getAttribute('data-sex') || '';
          renderSex();
          break;
        case 'profileDone':
          if(t.disabled) return;
          var ne = $('nlName'), re = $('nlRealName');
          P.name = ne ? (ne.value || '').replace(/^\s+|\s+$/g,'') : '';
          P.realName = re ? (re.value || '').replace(/^\s+|\s+$/g,'') : '';
          if(!P.phone){ toast('请先获取微信手机号'); return; }
          if(!P.name){ toast('请填写昵称'); return; }
          if(!P.realName){ toast('请填写姓名'); return; }
          if(!P.gender){ toast('请选择性别'); return; }
          P.login = true;
          saveStore();
          hide('nlProfile');
          setTimeout(done, 280);
          break;
      }
    }, false);

    document.addEventListener('input', function(e){
      var id = e.target && e.target.id;
      if(id !== 'nlName' && id !== 'nlRealName') return;
      var ne = $('nlName'), re = $('nlRealName');
      P.name = ne ? (ne.value || '').replace(/^\s+|\s+$/g,'') : '';
      P.realName = re ? (re.value || '').replace(/^\s+|\s+$/g,'') : '';
      renderDone();
    }, false);
  }

  bind();

  window.NicaiLogin = {
    profile: P,
    isLogged: isLogged,
    open: open,
    reset: function(){
      P.phone = ''; P.login = false; P.name = ''; P.realName = '';
      P.gender = ''; P.avatar = '';
      try{ localStorage.removeItem(KEY); }catch(e){}
      hideAll();
    }
  };
})();
