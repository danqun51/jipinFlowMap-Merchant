(function(){
  var steps = [].slice.call(document.querySelectorAll('.cl-step'));
  var titleEl = document.getElementById('clTitle');
  var TITLES = { 1:'会员免费领取', 2:'领取确认', 4:'领取成功', 5:'领取详情', 6:'完善个人资料', 7:'收货地址', 8:'新增收货地址', 9:'抽奖结果' };
  /* 步骤内返回：完善资料返回选择店员，领取成功和详情返回活动首页 */
  var BACK = { 1:0, 2:1, 4:1, 5:1, 6:2, 7:6, 8:7, 9:1 };
  var cur = 1;
  /* 活动首页已换成 gift.html：回到第 1 步就转过去（商家主题预览除外） */
  var ENTRY_TO_GIFT = new URLSearchParams(location.search).get('themePreview') !== '1';

  /* ---------- 本机会员状态 ---------- */
  var STORE_KEY = 'nicai_claim_v3';   /* v3：每次打开都从「待选择」开始，避免读到上次存的店员 */
  var DEFAULT = {
    loc:false, login:false, phone:'', avatar:'', avatarAsked:false, name:'', realName:'',
    code:'', staff:'', server:'', profile:false, gender:'', birth:'', birthCal:'solar', skin:'', mail:'',
    company:'', address:'', region:'',
    claimed:false, claimedAt:'', drawnAt:'', verify:'pending', cond:'login', memberYears:0, zombie:false, gift:'', followed:false, viaGift:false
  };
  var state = {};
  for(var _k in DEFAULT) state[_k] = DEFAULT[_k];

  function loadState(){
    try{
      var raw = localStorage.getItem(STORE_KEY);
      if(raw){ var o = JSON.parse(raw); for(var k in state){ if(o[k] !== undefined) state[k] = o[k]; } }
    }catch(e){}
  }
  function saveState(){
    try{ localStorage.setItem(STORE_KEY, JSON.stringify(state)); }catch(e){}
  }
  loadState();

  /* ---------- 小工具 ---------- */
  function matches(el, sel){
    var fn = el.matches || el.webkitMatchesSelector || el.msMatchesSelector;
    return fn ? fn.call(el, sel) : false;
  }
  function up(el, sel){
    while(el && el.nodeType === 1){
      if(matches(el, sel)) return el;
      el = el.parentNode;
    }
    return null;
  }
  function $(id){ return document.getElementById(id); }
  function hideFab(v){
    var fb = document.querySelector('.demo-fab');
    if(fb) fb.style.display = v ? 'none' : 'flex';
  }
  function openSheet(el){ if(el) el.removeAttribute('hidden'); }
  function closeSheet(el){ if(el) el.setAttribute('hidden',''); }

  var toastEl = null, toastTimer = null;
  function toast(msg){
    if(!toastEl){
      toastEl = document.createElement('div');
      toastEl.className = 'cl-toast';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.className = 'cl-toast on';
    if(toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toastEl.className = 'cl-toast'; }, 1700);
  }

  /* ---------- 弹层引用 ---------- */
  var locSheet   = $('locSheet');
  var loginSheet = $('loginSheet');
  var profileSheet = $('profileSheet');
  var birthSheet = $('birthSheet');
  var regionSheet = $('regionSheet');
  var askSheet   = $('askSheet');
  var tipSheet   = $('tipSheet');
  var scanSheet  = $('scanSheet');
  var avSheet    = $('avSheet');
  var qrSheet    = $('qrSheet');
  var staffSheet = $('staffSheet');
  var shareSheet = $('shareSheet');
  var wxAuth     = $('wxAuth');

  var ICO_CLOCK = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="#8a6212" stroke-width="2.2"/><path d="M12 7.2v5.2l3.4 2" stroke="#8a6212" stroke-width="2.2" stroke-linecap="round"/></svg>';
  var ICO_BOX   = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 8.4h16v11a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 19.4V8.4z" stroke="#c9873a" stroke-width="1.9" stroke-linejoin="round"/><path d="M3 4.6h18v3.8H3z" stroke="#c9873a" stroke-width="1.9" stroke-linejoin="round"/><path d="M12 8.4v12.6" stroke="#c9873a" stroke-width="1.9"/></svg>';
  var ICO_GIFT  = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4.2 9h15.6v10.4a1.6 1.6 0 0 1-1.6 1.6H5.8a1.6 1.6 0 0 1-1.6-1.6V9z" stroke="#c74d66" stroke-width="1.9" stroke-linejoin="round"/><path d="M3 5.2h18V9H3z" stroke="#c74d66" stroke-width="1.9" stroke-linejoin="round"/><path d="M12 5.2v15.8" stroke="#c74d66" stroke-width="1.9"/><path d="M12 5.1c-1.9-2.6-4.9-2.7-5.6-1.2-.7 1.5 1.6 2.4 5.6 1.2zM12 5.1c1.9-2.6 4.9-2.7 5.6-1.2.7 1.5-1.6 2.4-5.6 1.2z" stroke="#c74d66" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  var ICO_CHECK = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.7" stroke="#c74d66" stroke-width="1.9"/><path d="M8.1 12.3l2.8 2.8 5.1-6.1" stroke="#c74d66" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICO_HEART = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 20.1S4.4 15.4 4.4 10.2a4.35 4.35 0 0 1 7.6-2.9 4.35 4.35 0 0 1 7.6 2.9c0 5.2-7.6 9.9-7.6 9.9z" stroke="#d9345c" stroke-width="2.1" stroke-linejoin="round"/></svg>';


  /* ---------- 页面切换 ---------- */
  function go(n){
    if(n === 1 && ENTRY_TO_GIFT){ location.replace('gift.html'); return; }
    cur = n;
    for(var i = 0; i < steps.length; i++){
      steps[i].className = 'cl-step' + (Number(steps[i].getAttribute('data-step')) === n ? ' on' : '');
    }
    if(titleEl) titleEl.textContent = TITLES[n] || '会员免费领取';
    if(n === 1) renderEntry();
    /* 每次进入领取确认页都必须重新弹窗选店员，不允许沿用上次的选择 */
    if(n === 2 && state.staff){ state.staff = ''; saveState(); }
    if(n === 2 || n === 4) renderCode();
    if(n === 4 && !state.claimedAt){ state.claimedAt = nowStr(); saveState(); }
    if (n === 4) window.ActivityFinish.finish('gift',0.3,()=>go(5),'gift.html');
  if(n === 5) renderDetail();
    /* 成功页 / 详情页显示挑中的那件礼品 */
    if((n === 2 || n === 4 || n === 5) && window.ClaimPick) ClaimPick.apply(state.gift);
    if(n === 9){ var nv = $('nwNextVal'); if(nv) nv.textContent = NEXT_RANGE; }
    document.body.classList.toggle('st6', n === 6);
    if(n === 6){ renderBirth(); renderRegion(); renderAddr(); }
    if(document.body && document.body.classList){
      /* step4 领取成功 / step5 领取详情：返回按钮都换成「房子 + 返回首页」 */
      if(n === 4 || n === 5) document.body.classList.add('on-detail');
      else document.body.classList.remove('on-detail');
      if(n === 2) document.body.classList.add('st2');
      else document.body.classList.remove('st2');
      if(n === 1) document.body.classList.add('s1');
      else document.body.classList.remove('s1');
    }
    renderProg(n);
    renderShopOpen();
    window.scrollTo(0, 0);
  }

  /* ---------- 步骤条 ---------- */
  function renderProg(n){
    var c = 0;
    if(n === 2) c = 1;
    else if(n === 6) c = 2;
    else if(n === 4 || n === 5) c = 3;

    var p = document.getElementById('clProg');
    if(p){
      if(c){
        p.hidden = false;
        var its = p.querySelectorAll('.pg-i');
        for(var i = 0; i < its.length; i++){
          var k = i + 1;
          its[i].className = 'pg-i' + (k < c ? ' done' : (k === c ? ' now' : ''));
          var d = its[i].querySelector('.pg-dot');
          d.textContent = k;
        }
      } else {
        p.hidden = true;
      }
    }
  }

  /* ---------- 门店营业状态 ---------- */
  var SHOP_OPEN_H = 10, SHOP_CLOSE_H = 22;
  function isShopOpen(){
    var d = new Date();
    var m = d.getHours() * 60 + d.getMinutes();
    return m >= SHOP_OPEN_H * 60 && m < SHOP_CLOSE_H * 60;
  }
  function renderShopOpen(){
    var on = isShopOpen();
    var els = document.querySelectorAll('.shop-open');
    for(var i = 0; i < els.length; i++){
      els[i].className = 'shop-open' + (on ? '' : ' off');
      els[i].textContent = on ? '营业中' : '已打烊';
    }
  }

  function goHome(){
    if(document.referrer && /index\.html/.test(document.referrer)){ history.back(); return; }
    location.href = 'index.html';
  }

  /* ---------- 入口按钮 ---------- */
  function renderEntry(){
    renderDemo();
    /* 12-11 客户：先拆礼物、选好礼品再走领取流程 —— 没选时主按钮是「拆礼物」 */
    if(window.ClaimPick) ClaimPick.renderEntry(state.gift);
    var mb = $('clMainBtn');
    if(!mb) return;
    var pick = !state.gift && pickable();
    mb.textContent = pick ? '拆礼物 · 免费领' : '免费领取';
    mb.setAttribute('data-cl', pick ? 'openPick' : 'start');
    mb.disabled = false;
  }
  /* 开场资格：没领过、领取条件正常（已领取 / 已抽中待领 / 领完 / 未中奖仍走原来的提示页） */
  function pickable(){
    return !state.claimed && ['login', 'logout', 'none'].indexOf(state.cond || 'login') >= 0;
  }
  /* 一进页面就弹会员礼开场；已选过 / 已领过 / 领完了不弹 */
  function autoPick(){
    var ok = !!window.ClaimPick && !state.gift && pickable() && cur === 1;
    /* 没有开场资格：揭开 <head> 里预盖的开场底色，直接显示活动页 */
    if(!ok){ document.documentElement.classList.remove('gb-pre'); return; }
    if(!ClaimPick.isOpen()) openPick();
  }

  /* ---------- 演示条件切换 ---------- */
  function renderDemo(){
    var curC = state.cond || 'login';
    var as = document.querySelectorAll('#sceneList .sc');
    for(var i = 0; i < as.length; i++){
      as[i].className = (as[i].getAttribute('data-cond') === curC) ? 'sc on' : 'sc';
    }
    var ms = document.querySelectorAll('#mvGrid .lv');
    var curM = state.zombie ? 'zombie' : (((state.memberYears || 0) >= 3) ? 'senior' : 'new');
    for(var j = 0; j < ms.length; j++){
      ms[j].className = (ms[j].getAttribute('data-mv') === curM || ms[j].getAttribute('data-ver') === curM) ? 'lv on' : 'lv';
    }
    var fb = document.querySelector('.demo-fab');
    if(fb) fb.setAttribute('title', '场景演示：' + ((typeof DEMO_TXT !== 'undefined' && DEMO_TXT[curC]) || curC));
  }

  /* ---------- 领取条件提示 ---------- */
  var DEMO_TXT = { logout:'未登录', login:'已登录', drawn:'已抽奖 · 待领取', ok:'已领取', soldout:'已领完', lost:'未中奖' };

  /* 下次领取周期（演示值） */
  var NEXT_RANGE = '2027.5.6 – 6.5';

  var TIP = {
    drawn: {
      title:'已抽中礼品，请到门店领取',
      desc:function(){ var g = window.ClaimPick ? ClaimPick.GIFTS[ClaimPick.find(state.gift)] : null;
        return '恭喜你抽中「' + (g ? g.name : '氨基酸净透洁面乳') + '」，店员已经为你备好放在门店啦，快到店领取吧～'; },
      rows:function(){
        return [
          ['抽中时间', state.drawnAt || '2026.12.01 13:39'],
          ['领取截止时间', '2026.12.31'],
          ['领取门店', '集逍美妆 白云旗舰店']
        ];
      },
      detail:true, detailTxt:'查看详情', okTxt:'我知道了', ico:'gift', tone:'pink'
    },
    ok: {
      title:'本期礼品已经领取过啦',
      desc:'请关注下个周期礼品',
      rows:function(){
        return [
          ['领取时间', state.claimedAt || nowStr()],
          ['领取门店', '集逍美妆 白云旗舰店']
        ];
      },
      next:NEXT_RANGE, nextLabel:'下 期 领 取 周 期',
      detail:true, detailTxt:'查看详情', okTxt:'好，知道啦',
      ico:'check', tone:'pink'
    },
    soldout: {
      title:'这一期被抢空啦',
      desc:'本期会员礼太受欢迎，已经全部领完。别遗憾，下期我们多备了些，一定给你留一份。',
      next:NEXT_RANGE, nextLabel:'下 期 领 取 周 期', detail:false, okTxt:'好，下期见', ico:'box', tone:'warm'
    },
    lost: {
      title:'就差一点点',
      desc:'这次没抽中，但好运气从不会缺席。下期再来试试，说不定下次就是你。',
      next:NEXT_RANGE, nextLabel:'下 期 领 取 周 期', detail:false, okTxt:'下期再战', ico:'heart', tone:'pink'
    }
  };
  var TIP_ICO = { gift:ICO_GIFT, box:ICO_BOX, heart:ICO_HEART, clock:ICO_CLOCK, check:ICO_CHECK };
  function showTip(kind){
    var c = TIP[kind] || TIP.drawn;
    var t = $('tpTitle'); if(t) t.textContent = c.title;
    var d = $('tpDesc');  if(d) d.textContent = (typeof c.desc === 'function') ? c.desc() : c.desc;
    var i = $('tpIco');
    if(i){ i.className = 'tp-ico tone-' + (c.tone || 'pink'); i.innerHTML = (TIP_ICO[c.ico] || ICO_GIFT); }
    var nx = $('tpNext');
    if(nx){
      if(c.next){
        var nv = $('tpNextVal'); if(nv) nv.textContent = c.next;
        var nl = $('tpNextLabel'); if(nl) nl.textContent = c.nextLabel || '下 期 领 取 周 期';
        nx.removeAttribute('hidden');
      }
      else nx.setAttribute('hidden','');
    }
    var inf = $('tpInfo');
    if(inf){
      var rws = (typeof c.rows === 'function') ? c.rows() : (c.rows || null);
      if(rws && rws.length){
        var hh = '';
        for(var ri = 0; ri < rws.length; ri++){
          var _rd = rws[ri][0].indexOf('截止') >= 0;
          hh += '<p><span>' + rws[ri][0] + '</span><b' + (_rd ? ' class="tp-red"' : '') + '>' + rws[ri][1] + '</b></p>';
        }
        inf.innerHTML = hh;
        inf.removeAttribute('hidden');
      } else {
        inf.innerHTML = '';
        inf.setAttribute('hidden','');
      }
    }
    var lt = $('tpDetailTxt'); if(lt) lt.textContent = c.detailTxt || '查看领取详情';
    var okb = $('tpOkBtn'); if(okb) okb.textContent = c.okTxt || '我知道了';
    var l = $('tpDetail');
    if(l){ if(c.detail) l.removeAttribute('hidden'); else l.setAttribute('hidden',''); }
    var acts = $('tpActs'); if(acts) acts.className = 'tp-acts' + (c.detail ? '' : ' single');
    openSheet(tipSheet);
  }

  /* ---------- 前置条件：地址 → 登录 → 头像名称 ---------- */
  function startFlow(){
    if(!state.gift && pickable() && window.ClaimPick){ openPick(); return; }
    if(!state.loc){ openSheet(locSheet); return; }
    if(!state.login || !state.phone){ openLogin(); return; }
    if(!state.name || !state.realName || !state.gender){ openProfile(); return; }
    /* 选择店员的上一步：关注公众号（12-09）。老会员不经过头像昵称这一步，也要在这里弹一次 */
    if(!state.followed && pickable() && window.FollowMP){
      FollowMP.ask(function(){ state.followed = true; saveState(); checkCond(); });
      return;
    }
    checkCond();
  }

  /* ---------- 第一步：领取条件 ---------- */
  function checkCond(){
    if(state.cond === 'soldout'){ showTip('soldout'); return; }
    if(state.cond === 'lost'){ go(2); return; }
    if(state.cond === 'drawn'){ showTip('drawn'); return; }
    if(state.cond === 'ok'){ showTip('ok'); return; }
    go(2);
  }

  /* ---------- 登录弹窗（小程序手机号快捷填写） ---------- */
  var WX_AVATAR_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true">'
    + '<rect width="48" height="48" rx="24" fill="#e6e8ea"/>'
    + '<circle cx="24" cy="19.4" r="7.2" fill="#fff"/>'
    + '<path d="M24 28.8c-7 0-12.1 3.8-13.1 9.2h26.2c-1-5.4-6.1-9.2-13.1-9.2z" fill="#fff"/>'
    + '</svg>';

  function renderAv(){
    var box = $('lgAvatar');
    if(!box) return;
    if(state.avatar === 'wx'){
      box.className = 'lg-avatar has';
      box.innerHTML = WX_AVATAR_SVG;
    } else {
      box.className = 'lg-avatar';
      box.innerHTML = '<span class="lg-av-empty">+</span>';
    }
  }
  function updateLoginBtn(){
    var b = $('lgSubmit');
    if(b) b.disabled = !(state.name && state.realName);
  }
  function renderLogin(){
    var tx = $('lgPhoneTxt');
    if(tx) tx.textContent = state.phone || '手机号快捷填写';
    var pb = $('lgPhoneBtn');
    if(pb) pb.className = 'wx-btn' + (state.phone ? ' ok' : '');
    var pt = $('lgPhoneTip');
    if(pt) pt.textContent = state.phone ? '已获取微信绑定手机号' : '使用微信绑定的手机号，用于接收领取凭证';
    var nx = $('lgNext');
    if(nx) nx.disabled = !state.phone;
  }
  function renderSex(){
    var box = $('lgSex');
    if(!box) return;
    var bs = box.querySelectorAll('.lg-sex-btn');
    for(var i = 0; i < bs.length; i++){
      var on = bs[i].getAttribute('data-sex') === state.gender;
      bs[i].className = 'lg-sex-btn' + (on ? ' on' : '');
    }
  }
  function renderProfile(){
    var ne = $('lgName');
    if(ne && document.activeElement !== ne) ne.value = state.name || '';
    var re = $('lgRealName');
    if(re && document.activeElement !== re) re.value = state.realName || '';
    renderAv();
    renderSex();
    updateLoginBtn();
  }
  function openLogin(){
    renderLogin();
    openSheet(loginSheet);
  }
  function openProfile(){
    renderProfile();
    openSheet(profileSheet);
  }
  function afterLogin(){ startFlow(); }
  function openAuth(){
    var a = $('wxAuth');
    if(a) a.removeAttribute('hidden');
  }
  function closeAuth(){
    var a = $('wxAuth');
    if(a) a.setAttribute('hidden', '');
  }
  function doAuthAllow(){
    closeAuth();
    state.phone = '138****6620';
    state.login = true;
    saveState();
    renderLogin();
    setTimeout(function(){
      toast('已获取微信手机号');
      setTimeout(function(){
        closeSheet(loginSheet);
        setTimeout(function(){
          if(state.name && state.realName) afterLogin();
          else openProfile();
        }, 240);
      }, 520);
    }, 220);
  }
  function doLoginNext(){
    if(!state.phone){ toast('请先获取微信手机号'); return; }
    closeSheet(loginSheet);
    setTimeout(function(){
      if(state.name && state.realName) afterLogin();
      else openProfile();
    }, 240);
  }
  function doAuthDeny(){
    closeAuth();
    setTimeout(function(){ toast('需授权手机号才能领取礼品'); }, 160);
  }
  function doAvWx(){
    state.avatar = 'wx';
    saveState();
    renderAv();
    closeSheet(avSheet);
  }
  function doProfileNext(){
    var ne = $('lgName'), re = $('lgRealName');
    state.name = ne ? (ne.value || '').trim() : '';
    state.realName = re ? (re.value || '').trim() : '';
    if(!state.phone){ toast('请先获取微信手机号'); return; }
    if(!state.name){ toast('请填写昵称'); return; }
    if(!state.realName){ toast('请填写姓名'); return; }
    if(!state.gender){ toast('请选择性别'); return; }
    state.login = true;
    if(state.cond === 'logout') state.cond = 'none';
    saveState();
    closeSheet(profileSheet);
    /* 头像昵称设好后先弹「关注公众号」，再进选择店员（12-09 客户） */
    setTimeout(startFlow, 280);   // startFlow 里会先弹「关注公众号」，再进选择店员
  }

  /* ---------- 第二步：领取码 ---------- */
  /* 弹窗内临时选择：点「确定」才写入 state.staff，未选前卡片保持「待选择」 */
  var pickStaff = '';
  var staffFrom = 'step2';   /* step2=选完直接继续领取；step4=领取成功页改店员，只更新显示 */
  function openStaff(from){
    staffFrom = from || 'step2';
    pickStaff = state.staff || '';
    renderStaffSheet();
    openSheet(staffSheet);
  }
  function renderStaffSheet(){
    staffSheet.querySelector('[data-cl="staffDone"]').disabled = !pickStaff;
    var items = document.querySelectorAll('#staffList .sh-item');
    for(var i = 0; i < items.length; i++){
      items[i].className = 'sh-item' + (items[i].getAttribute('data-staff') === pickStaff ? ' on' : '');
    }
  }
  function renderCode(){
    var has = !!state.staff;
    var nm = $('cdStaff');
    if(nm){
      nm.textContent = has ? state.staff : '未选择';
      nm.className = has ? '' : 'cd-none';
    }
    /* 选择店员页的店员行（12-12）：头像字 + 「去选择 / 更换」 */
    var av = $('csAv'); if(av){ av.textContent = has ? state.staff.charAt(0) : '?'; av.className = 'cs-av' + (has ? ' on' : ''); }
    var go = $('csGo'); if(go) go.innerHTML = (has ? '更换' : '去选择') + '<i aria-hidden="true">›</i>';

    var okS = $('okStaff');
    if(okS){
      okS.textContent = has ? state.staff : '待选择';
      okS.className = has ? '' : 'cd-none';
    }
    var btn = $('staffNextBtn');
    if(btn) btn.textContent = has ? '确认店员，立即领取' : '选择店员';
  }

  /* ---------- 第三步：个人资料独立页 ---------- */
  /* ---------- 微信收货地址（原生页，可增删改） ---------- */
  var WX_SEED = [
    { id:'a1', name:'啦啦啦', tel:'138****6620', region:'广东省广州市白云区', detail:'谢家庄和邱七巷 12 号', def:true },
    { id:'a2', name:'啦啦啦', tel:'138****6620', region:'广东省广州市天河区', detail:'体育西路 103 号 维多利广场 A 座 2801', def:false },
    { id:'a3', name:'陈宇',   tel:'133****2862', region:'广东省广州市海珠区', detail:'新港中路 397 号 TIT 创意园 B 栋 501', def:false }
  ];
  var wxManageMode = false;
  var wxEditId = null;
  var wxFormDef = false;
  var wxSeq = 0;

  /* ---------- 僵尸账户：逐项核对 ---------- */
  var ASK_LIST = [
    { key:'phone',   name:'手机号',   title:'是否更改手机号',  el:'pfPhone'   },
    { key:'company', name:'单位',     title:'是否更改单位',    el:'pfCompany' },
    { key:'address', name:'详细住址', title:'是否更改地址',    el:'pfAddrTxt' }
  ];
  var askIdx = -1;

  function askStart(){ askIdx = -1; askNext(); }

  function askNext(){
    askIdx++;
    if(askIdx >= ASK_LIST.length){ closeSheet(askSheet); return; }
    var it = ASK_LIST[askIdx];
    var kk = $('askKicker'); if(kk) kk.textContent = '第 ' + (askIdx+1) + ' 项 / 共 ' + ASK_LIST.length + ' 项';
    var tt = $('askTitle');  if(tt) tt.textContent = it.title;
    var vv = $('askVal');    if(vv) vv.textContent = state[it.key] || '—';
    var ii = $('askInput');  if(ii) ii.value = state[it.key] || '';
    var va = $('askViewAsk');  if(va) va.removeAttribute('hidden');
    var ve = $('askViewEdit'); if(ve) ve.setAttribute('hidden','');
    var vc = $('askVal');      if(vc) vc.removeAttribute('hidden');
    openSheet(askSheet);
  }

  function askEditMode(){
    var va = $('askViewAsk');  if(va) va.setAttribute('hidden','');
    var ve = $('askViewEdit'); if(ve) ve.removeAttribute('hidden');
    var vc = $('askVal');      if(vc) vc.setAttribute('hidden','');
    setTimeout(function(){ var i = $('askInput'); if(i && i.focus) i.focus(); }, 80);
  }

  function askCancelEdit(){
    var va = $('askViewAsk');  if(va) va.removeAttribute('hidden');
    var ve = $('askViewEdit'); if(ve) ve.setAttribute('hidden','');
    var vc = $('askVal');      if(vc) vc.removeAttribute('hidden');
  }

  function askSaveVal(){
    var it = ASK_LIST[askIdx];
    if(!it) return;
    var el = $('askInput');
    var v = el ? String(el.value || '').trim() : '';
    if(!v){ toast('请填写' + it.name); return; }
    state[it.key] = v;
    saveState();
    var fe = $(it.el);
    if(fe) fe.value = v;
    if(it.key === 'phone') refreshIdentity();
    if(it.key === 'company') setChk('pfChkCompany', v === profOrig.company);
    if(it.key === 'address') setChk('pfChkAddr', v === profOrig.address);
    toast(it.name + '已更新');
    askNext();
  }

  function nowStr(){
    var d = new Date();
    function p(x){ return (x < 10 ? '0' : '') + x; }
    return d.getFullYear() + '.' + p(d.getMonth()+1) + '.' + p(d.getDate())
         + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function addrFull(a){ return a.region + ' ' + a.detail; }

  function getAddrs(){
    if(!state.wxAddrs) state.wxAddrs = WX_SEED.slice();
    return state.wxAddrs;
  }
  function findAddr(id){
    var l = getAddrs();
    for(var i = 0; i < l.length; i++){ if(l[i].id === id) return l[i]; }
    return null;
  }
  function ensureDef(){
    var l = getAddrs(), has = false;
    for(var i = 0; i < l.length; i++){ if(l[i].def) has = true; }
    if(!has && l.length) l[0].def = true;
  }

  /* step6 住址行回填 */
  function renderAddr(){
    var tx = $('pfAddrTxt');
    if(!tx) return;
    if(tx.value !== (state.address || '')) tx.value = state.address || '';
    var l = getAddrs();
    if(l && l.length){
      tx.setAttribute('readonly','');
      tx.setAttribute('placeholder','点击选择微信收货地址');
    } else {
      tx.removeAttribute('readonly');
      tx.setAttribute('placeholder','微信暂无地址，可直接填写详细住址');
    }
  }

  /* step7 地址列表 */
  function renderWxAddr(){
    var box = $('wxAddrList');
    if(!box) return;
    var l = getAddrs(), h = '';
    for(var i = 0; i < l.length; i++){
      var a = l[i];
      h += '<div class="wx-addr' + (addrFull(a) === state.address ? ' on' : '') + '" data-cl="wxPick" data-id="' + a.id + '">' +
             '<span class="wx-addr-top"><b>' + a.name + '</b><span>' + a.tel + '</span>' +
             (a.def ? '<em class="wx-addr-def">默认</em>' : '') + '</span>' +
             '<span class="wx-addr-txt">' + addrFull(a) + '</span>' +
             '<button class="wx-addr-del" type="button" data-cl="wxDel" data-id="' + a.id + '">删除</button>' +
           '</div>';
    }
    box.innerHTML = h;
    var em = $('wxAddrEmpty');
    if(em){ if(l.length) em.setAttribute('hidden',''); else em.removeAttribute('hidden'); }
    var mg = $('wxManageBtn');
    if(mg) mg.textContent = wxManageMode ? '完成' : '管理';
    var pg = $('wxAddrPage');
    if(pg) pg.className = 'wx-page' + (wxManageMode ? ' wx-manage' : '');
  }

  /* ---------- 智能识别地址 ---------- */
  var PROV_LIST = '北京|上海|天津|重庆|河北|山西|辽宁|吉林|黑龙江|江苏|浙江|安徽|福建|江西|山东|河南|湖北|湖南|广东|海南|四川|贵州|云南|陕西|甘肃|青海|台湾|内蒙古|广西|西藏|宁夏|新疆|香港|澳门';

  function parseAddrText(raw){
    var res = { name:'', tel:'', region:'', detail:'' };
    var s0 = String(raw || '').replace(/[\r\n\t]+/g, ' ')
              .replace(/[，,、;；|]+/g, ' ').replace(/\s+/g, ' ').trim();
    if(!s0) return res;

    var t = s0;
    var tm = t.match(/1[3-9]\d{9}/);
    if(tm){ res.tel = tm[0]; t = t.replace(tm[0], ' '); }

    t = t.replace(/(收货人|收件人|联系人|姓名|收货地址|详细地址|地址|电话|手机号码|手机号|手机|联系方式|邮编|邮政编码)\s*[:：]?/g, ' ');
    t = t.replace(/\b\d{6}\b/g, ' ');
    t = t.replace(/\s+/g, ' ').trim();

    var provRe = new RegExp('((?:' + PROV_LIST + ')(?:省|市|自治区|壮族自治区|回族自治区|维吾尔自治区|特别行政区)?)');
    var pm = t.match(provRe);
    if(pm){
      var rest = t.slice(pm.index + pm[0].length);
      var city = rest.match(/^[\u4e00-\u9fa5]{2,10}?(?:市|自治州|地区|盟)/);
      if(city) rest = rest.slice(city[0].length);
      var dist = rest.match(/^[\u4e00-\u9fa5]{2,10}?(?:区|县|市|旗)/);
      if(dist) rest = rest.slice(dist[0].length);
      res.region = pm[0] + (city ? city[0] : '') + (dist ? dist[0] : '');
      t = (t.slice(0, pm.index) + ' ' + rest).replace(/\s+/g, ' ').trim();
    }

    var parts = t.split(' ').filter(function(x){ return x; });
    var addrKw = /[路街道巷号栋楼座单元室区县镇乡村园苑广场大厦中心层期组队]/;
    var addrParts = [];
    for(var i = 0; i < parts.length; i++){
      var p = parts[i];
      if(!res.name && /^[\u4e00-\u9fa5]{2,4}$/.test(p) && !addrKw.test(p)) res.name = p;
      else addrParts.push(p);
    }
    res.detail = addrParts.join('');
    if(!res.detail) res.detail = t;
    return res;
  }

  function openScan(){
    var el = $('scanInput'), err = $('scanErr');
    if(el) el.value = '';
    if(err) err.setAttribute('hidden', '');
    openSheet(scanSheet);
    setTimeout(function(){ if(el) el.focus(); }, 120);
  }

  function closeScan(){ closeSheet(scanSheet); }

  function doScan(){
    var el = $('scanInput'), err = $('scanErr');
    var r = parseAddrText(el ? el.value : '');
    if(!r.detail || r.detail.length < 4){
      if(err) err.removeAttribute('hidden');
      return;
    }
    if(err) err.setAttribute('hidden', '');
    state.address = (r.region ? r.region + ' ' : '') + r.detail;
    if(r.name) state.addrName = r.name;
    if(r.tel)  state.addrTel  = r.tel;

    /* 昵称 / 电话留空时顺带补上 */
    var filled = [];
    var nm = $('pfName'), ph = $('pfPhone');
    if(r.name && nm && !(nm.value || '').replace(/\s/g, '')){ nm.value = r.name; state.name = r.name; filled.push(r.name); }
    if(r.tel && ph && !(ph.value || '').replace(/\s/g, '')){ ph.value = r.tel; state.phone = r.tel; filled.push(r.tel); }

    saveState();
    renderAddr();
    closeScan();
    toast(filled.length ? '已识别：' + filled.join(' ') : '地址已识别');
  }

  function openAddr(){
    wxManageMode = false;
    renderWxAddr();
    go(7);
  }

  function wxManage(){ wxManageMode = !wxManageMode; renderWxAddr(); }

  function wxClose(){
    wxManageMode = false;
    go(6);
  }

  function wxPick(id){
    if(wxManageMode){ wxEditOpen(id); return; }
    var a = findAddr(id);
    if(!a) return;
    state.address = addrFull(a);
    state.addrName = a.name;
    state.addrTel = a.tel;
    saveState();
    renderAddr();
    go(6);
    toast('已选择收货地址');
  }

  function wxDel(id){
    var l = getAddrs();
    for(var i = 0; i < l.length; i++){
      if(l[i].id === id){
        var was = addrFull(l[i]);
        l.splice(i, 1);
        if(state.address === was) state.address = '';
        break;
      }
    }
    ensureDef();
    saveState();
    renderWxAddr();
    renderAddr();
    toast('已删除');
  }

  /* step8 新增 / 编辑 */
  function wxSwRender(){
    var sw = $('wxDefSw');
    if(sw) sw.className = 'wx-switch' + (wxFormDef ? ' on' : '');
  }

  function wxAdd(){
    wxEditId = null;
    wxFormDef = getAddrs().length === 0;
    var t = $('wxEditTitle'); if(t) t.textContent = '新增收货地址';
    var a = $('wxName');   if(a) a.value = '';
    var b = $('wxTel');    if(b) b.value = '';
    var c = $('wxRegion'); if(c) c.value = '';
    var d = $('wxDetail'); if(d) d.value = '';
    wxSwRender();
    go(8);
  }

  function wxEditOpen(id){
    var a = findAddr(id);
    if(!a) return;
    wxEditId = id;
    wxFormDef = !!a.def;
    var t = $('wxEditTitle'); if(t) t.textContent = '编辑收货地址';
    var n1 = $('wxName');   if(n1) n1.value = a.name;
    var n2 = $('wxTel');    if(n2) n2.value = a.tel;
    var n3 = $('wxRegion'); if(n3) n3.value = a.region;
    var n4 = $('wxDetail'); if(n4) n4.value = a.detail;
    wxSwRender();
    go(8);
  }

  function wxDefToggle(){
    wxFormDef = !wxFormDef;
    wxSwRender();
  }

  function wxSave(){
    var nm = ($('wxName')   || {}).value || '';
    var tl = ($('wxTel')    || {}).value || '';
    var rg = ($('wxRegion') || {}).value || '';
    var dt = ($('wxDetail') || {}).value || '';
    nm = nm.trim(); tl = tl.trim(); rg = rg.trim(); dt = dt.trim();
    if(!nm){ toast('请填写收货人'); return; }
    if(tl.length < 7){ toast('请填写手机号码'); return; }
    if(!rg){ toast('请填写所在地区'); return; }
    if(!dt){ toast('请填写详细地址'); return; }

    var l = getAddrs();
    if(wxFormDef){
      for(var i = 0; i < l.length; i++) l[i].def = false;
    }
    if(wxEditId){
      var a = findAddr(wxEditId);
      if(a){
        var was = addrFull(a);
        a.name = nm; a.tel = tl; a.region = rg; a.detail = dt;
        a.def = wxFormDef;
        if(state.address === was) state.address = addrFull(a);
      }
    }else{
      wxSeq++;
      l.push({ id:'n' + wxSeq + '_' + (new Date().getTime() % 100000), name:nm, tel:tl, region:rg, detail:dt, def:wxFormDef });
    }
    ensureDef();
    saveState();
    renderWxAddr();
    renderAddr();
    go(7);
    toast('已保存');
  }

  var profOrig = { company:'', address:'' };
  function setChk(id, same){
    var el = $(id);
    if(!el) return;
    if(same){ el.className = 'pf-chk'; el.textContent = '请更新'; }
    else { el.className = 'pf-chk dirty'; el.textContent = '已修改'; }
  }
  function showChk(ids, on){
    for(var i = 0; i < ids.length; i++){
      var el = $(ids[i]);
      if(!el) continue;
      if(on) el.removeAttribute('hidden');
      else el.setAttribute('hidden','');
    }
  }
  function canSkipProf(){
    if(!state.profile) return false;
    if(state.zombie) return false;
    if((state.memberYears || 0) < 3) return false;
    if(!state.name || !state.phone || !state.company) return false;
    return true;
  }
  function skipProf(){
    state.claimed = true;
    state.verify = 'pending';
    saveState();
    go(4);
    setTimeout(function(){ toast('老会员资料已完善，已直接提交领取'); }, 300);
  }
  /* ---------- 未中奖弹窗 ---------- */
  function openLosePop(){
    var m = $('losePop');
    if(!m) return;
    var pic = $('losePopPic');
    var src = document.querySelector('.nw-fig');
    if(pic && src && !pic.getAttribute('src')){
      pic.setAttribute('src', src.getAttribute('src'));
    }
    m.classList.add('on');
  }
  function closeLosePop(){
    var m = $('losePop');
    if(m) m.classList.remove('on');
  }

  /* ---------- 拆礼物弹窗（12-11 客户：放在最前面，选定礼品后才进定位 / 登录 / 选店员） ---------- */
  function openPick(){
    if(!window.ClaimPick) return;
    ClaimPick.open(state.gift, function(g){
      state.gift = g.id;
      saveState();
      renderEntry();
      startFlow();
    });
  }

  function openProf(){
    if(canSkipProf()){ skipProf(); return; }
    renderBirth();

    profOrig.company = state.company || '';
    profOrig.address = state.address || '';
    var hasProf = !!(state.company || state.address);
    showChk(['pfChkCompany','pfChkAddr'], !!(state.zombie && hasProf));
    setChk('pfChkCompany', true);
    setChk('pfChkAddr', true);

    var co = $('pfCompany');
    if(co && !co.getAttribute('data-bind')){
      co.setAttribute('data-bind','1');
      co.addEventListener('input', function(){
        setChk('pfChkCompany', (co.value || '').trim() === profOrig.company);
      });
    }

    var ad = $('pfAddrTxt');
    if(ad && !ad.getAttribute('data-bind')){
      ad.setAttribute('data-bind', '1');
      ad.addEventListener('input', function(){
        state.address = (ad.value || '').trim();
        setChk('pfChkAddr', state.address === profOrig.address);
      });
      ad.addEventListener('click', function(){
        if(ad.hasAttribute('readonly')) openAddr();
      });
    }
    var nm = $('pfName');    if(nm) nm.value = state.name || '';
    var rn = $('pfRealName'); if(rn) rn.value = state.realName || '';
    var ph = $('pfPhone');   if(ph) ph.value = state.phone || '';
    var co = $('pfCompany'); if(co) co.value = state.company || '';
    renderPfSex();
    renderAddr();
    refreshIdentity();
    showIdentity(!state.realName || !state.gender || !state.phone || !state.name);
    go(6);
    if(state.zombie){ setTimeout(askStart, 500); }
  }
  function maskedPhone(phone){
    return String(phone || '').replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2');
  }
  function refreshIdentity(){
    $('pfWho').textContent = [$('pfRealName').value.trim(), state.gender === 'female' ? '女' : state.gender === 'male' ? '男' : '', maskedPhone($('pfPhone').value.trim())].filter(Boolean).join(' · ');
  }
  function showIdentity(edit){
    $('pfIdentity').hidden = !edit;
    var toggle = document.querySelector('.pf-summary');
    toggle.setAttribute('aria-expanded', String(edit));
    toggle.querySelector('b').textContent = edit ? '收起' : '修改资料';
  }
  function renderPfSex(){
    var box = $('pfSex');
    if(!box) return;
    var bs = box.querySelectorAll('.pf-sex-btn');
    for(var i = 0; i < bs.length; i++){
      var on = bs[i].getAttribute('data-sex') === state.gender;
      bs[i].className = 'pf-sex-btn' + (on ? ' on' : '');
    }
  }
  function doProf(){
    var nm = $('pfName'), rn = $('pfRealName'), ph = $('pfPhone'), co = $('pfCompany');
    if(nm) state.name = (nm.value || '').trim();
    if(rn) state.realName = (rn.value || '').trim();
    if(ph) state.phone = (ph.value || '').trim();
    if(co) state.company = (co.value || '').trim();
    var ad = $('pfAddrTxt'); if(ad) state.address = (ad.value || '').trim();
    if(!state.name){ toast('请填写昵称'); return; }
    if(!state.realName){ toast('请填写姓名'); return; }
    if(!state.gender){ toast('请选择性别'); return; }
    if(!state.phone){ toast('请填写电话'); return; }
    if(!state.company){ toast('请填写单位'); return; }
    if(!state.region){ toast('请选择所在地区'); return; }
    state.profile = true;
    state.claimed = true;
    state.verify = 'pending';
    saveState();
    go(4);
  }

  /* ---------- 第五步：领取详情 / 核销 ---------- */
  function renderDetail(){
    var done = (state.verify === 'done');
    var st = $('dtStatus');
    if(st) st.className = 'dt-status' + (done ? ' done' : '');
    var ico = $('dtsIco');
    if(ico) ico.innerHTML = done
      ? '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12.6l4.4 4.4L19 7.4" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="#fff" stroke-width="2.2"/><path d="M12 7.2v5.2l3.4 2" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>';
    var tt = $('dtsTitle'); if(tt) tt.textContent = done ? '已核销' : '待核销';
    var dd = $('dtsDesc');
    if(dd) dd.textContent = done ? '店员已完成核销，礼品已交付' : '请到店由店员确认后领取礼品';

    var tm = $('dtTime'); if(tm) tm.textContent = state.claimedAt || '—';
    $('dtPhone').textContent = maskedPhone(state.phone) || '—';
    var sf = $('dtStaff'); if(sf) sf.textContent = state.staff || '—';
    var nm = $('dtName');  if(nm) nm.textContent = state.server || (done ? state.staff : '待核销');

    var bv = $('btnVerify');
    if(bv){
      bv.textContent = done ? '已核销完成' : '模拟店员核销';
      bv.disabled = done;
      bv.setAttribute('data-cl', done ? 'noop' : 'verify');
    }
  }
  function doVerify(){
    if(state.verify === 'done') return;
    state.verify = 'done';
    saveState();
    renderDetail();
    toast('核销成功，礼品已交付');
  }

  /* ---------- 重置 ---------- */
  function doReset(){
    try{ localStorage.removeItem(STORE_KEY); }catch(e){}
    for(var k in DEFAULT) state[k] = DEFAULT[k];
    renderDemo();
    renderEntry();
    toast('已清除本机登录与资料');
    setTimeout(function(){ go(1); setTimeout(autoPick, 400); }, 420);
  }

  /* ---------- 生日滚轮 ---------- */
  var ITEM_H = 36;
  var birthVal = $('clBirthVal');
  var wY = $('wY'), wM = $('wM'), wD = $('wD');
  var YEARS = [], MONS = [1,2,3,4,5,6,7,8,9,10,11,12];
  for(var _y = 1950; _y <= 2012; _y++) YEARS.push(_y);
  var LUNAR_M = ['正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','冬月','腊月'];
  var MON_LBL = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
  var YEARS_LBL = [];
  for(var _yl = 0; _yl < YEARS.length; _yl++) YEARS_LBL.push(YEARS[_yl] + '年');
  function solarDayLbl(n){
    var a = [];
    for(var i = 1; i <= n; i++) a.push(i + '日');
    return a;
  }
  var LUNAR_D = ['初一','初二','初三','初四','初五','初六','初七','初八','初九','初十',
                 '十一','十二','十三','十四','十五','十六','十七','十八','十九','二十',
                 '廿一','廿二','廿三','廿四','廿五','廿六','廿七','廿八','廿九','三十'];
  var selY = 1990, selM = 1, selD = 1;
  var calMode = 'solar';

  function pad2(n){ return n < 10 ? '0' + n : '' + n; }
  function daysIn(y, m){ return new Date(y, m, 0).getDate(); }
  function dayList(y, m){ var a = [], n = daysIn(y, m); for(var i = 1; i <= n; i++) a.push(i); return a; }
  function dayList30(){ var a = []; for(var i = 1; i <= 30; i++) a.push(i); return a; }

  function markSel(el){
    var k = el.children;
    for(var i = 0; i < k.length; i++) k[i].className = 'wi' + (i === el._idx ? ' sel' : '');
  }
  function fillWheel(el, list, curV, labels){
    if(!el) return;
    var html = '';
    for(var i = 0; i < list.length; i++) html += '<div class="wi">' + (labels ? labels[i] : list[i]) + '</div>';
    el.innerHTML = html;
    el._list = list;
    el._labels = labels || null;
    var idx = list.indexOf(curV);
    el._idx = idx < 0 ? 0 : idx;
    markSel(el);
    var top = el._idx * ITEM_H;
    el.scrollTop = top;
    requestAnimationFrame(function(){ if(el._list === list) el.scrollTop = top; });
  }
  function bindWheel(el, onChange){
    if(!el) return;
    var timer = null;
    el.addEventListener('scroll', function(){
      clearTimeout(timer);
      timer = setTimeout(function(){
        if(!el._list) return;
        var idx = Math.round(el.scrollTop / ITEM_H);
        if(idx < 0) idx = 0;
        if(idx > el._list.length - 1) idx = el._list.length - 1;
        el._idx = idx;
        markSel(el);
        if(onChange) onChange(el._list[idx]);
      }, 90);
    });
  }
  function refreshDays(){
    if(calMode === 'lunar'){
      if(selD > 30) selD = 30;
      fillWheel(wD, dayList30(), selD, LUNAR_D);
      return;
    }
    var max = daysIn(selY, selM);
    if(selD > max) selD = max;
    var dl = dayList(selY, selM);
    fillWheel(wD, dl, selD, solarDayLbl(dl.length));
  }
  function syncCalTabs(){
    var tabs = document.querySelectorAll('.cal-tabs button');
    for(var i = 0; i < tabs.length; i++){
      var isLunar = (tabs[i].getAttribute('data-cl') === 'calLunar');
      tabs[i].className = ((calMode === 'lunar') === isLunar) ? 'on' : '';
    }
  }
  function setCal(mode){
    if(calMode === mode) return;
    calMode = mode;
    syncCalTabs();
    fillWheel(wM, MONS, selM, mode === 'lunar' ? LUNAR_M : MON_LBL);
    refreshDays();
  }
  function fmtBirth(){
    if(!state.birth) return '';
    var q = state.birth.split('-');
    var y = +q[0], m = +q[1], d = +q[2];
    if(state.birthCal === 'lunar'){
      return '农历 ' + y + '年' + (LUNAR_M[m - 1] || m + '月') + (LUNAR_D[d - 1] || d);
    }
    return y + '年' + m + '月' + d + '日';
  }
  /* ---------- 所在地区 ---------- */
  var regionVal = $('clRegionVal');
  var wP = $('wP'), wC = $('wC'), wA = $('wA');
  var selP = '', selC = '', selA = '';
  var REGION = [
    ['广东省', [
      ['广州市', ['越秀区','荔湾区','海珠区','天河区','白云区','黄埔区','番禺区','花都区','南沙区','增城区','从化区']],
      ['深圳市', ['福田区','罗湖区','南山区','宝安区','龙岗区','龙华区','坪山区','光明区','盐田区','大鹏新区']],
      ['佛山市', ['禅城区','南海区','顺德区','三水区','高明区']],
      ['东莞市', ['莞城街道','南城街道','东城街道','万江街道','虎门镇','长安镇']],
      ['珠海市', ['香洲区','斗门区','金湾区']],
      ['中山市', ['石岐街道','东区街道','西区街道','南区街道','火炬开发区']]
    ]],
    ['北京市', [
      ['北京市', ['东城区','西城区','朝阳区','海淀区','丰台区','石景山区','通州区','昌平区','大兴区','顺义区','房山区']]
    ]],
    ['上海市', [
      ['上海市', ['黄浦区','徐汇区','长宁区','静安区','普陀区','虹口区','杨浦区','浦东新区','闵行区','宝山区','嘉定区']]
    ]],
    ['浙江省', [
      ['杭州市', ['上城区','拱墅区','西湖区','滨江区','萧山区','余杭区','临平区','钱塘区']],
      ['宁波市', ['海曙区','江北区','鄞州区','镇海区','北仑区','奉化区']],
      ['温州市', ['鹿城区','龙湾区','瓯海区','洞头区','瑞安市']]
    ]],
    ['江苏省', [
      ['南京市', ['玄武区','秦淮区','建邺区','鼓楼区','浦口区','栖霞区','雨花台区','江宁区']],
      ['苏州市', ['姑苏区','虎丘区','吴中区','相城区','吴江区','昆山市']],
      ['无锡市', ['梁溪区','锡山区','惠山区','滨湖区','新吴区']]
    ]],
    ['四川省', [
      ['成都市', ['锦江区','青羊区','金牛区','武侯区','成华区','龙泉驿区','双流区','郫都区']],
      ['绵阳市', ['涪城区','游仙区','安州区']]
    ]],
    ['湖北省', [
      ['武汉市', ['江岸区','江汉区','硚口区','汉阳区','武昌区','青山区','洪山区','东西湖区']],
      ['宜昌市', ['西陵区','伍家岗区','点军区','猇亭区']]
    ]],
    ['湖南省', [
      ['长沙市', ['芙蓉区','天心区','岳麓区','开福区','雨花区','望城区']],
      ['株洲市', ['荷塘区','芦淞区','石峰区','天元区']]
    ]],
    ['福建省', [
      ['福州市', ['鼓楼区','台江区','仓山区','马尾区','晋安区']],
      ['厦门市', ['思明区','海沧区','湖里区','集美区','同安区','翔安区']]
    ]],
    ['山东省', [
      ['济南市', ['历下区','市中区','槐荫区','天桥区','历城区']],
      ['青岛市', ['市南区','市北区','黄岛区','崂山区','李沧区','城阳区']]
    ]],
    ['陕西省', [
      ['西安市', ['新城区','碑林区','莲湖区','雁塔区','灞桥区','未央区','长安区']]
    ]],
    ['河南省', [
      ['郑州市', ['中原区','二七区','管城回族区','金水区','惠济区','郑东新区']]
    ]],
    ['重庆市', [
      ['重庆市', ['渝中区','江北区','南岸区','沙坪坝区','九龙坡区','渝北区','巴南区','北碚区']]
    ]],
    ['天津市', [
      ['天津市', ['和平区','河东区','河西区','南开区','河北区','红桥区','滨海新区']]
    ]]
  ];

  function pNames(){
    var a = [];
    for(var i = 0; i < REGION.length; i++) a.push(REGION[i][0]);
    return a;
  }
  function citiesOf(p){
    for(var i = 0; i < REGION.length; i++){ if(REGION[i][0] === p) return REGION[i][1]; }
    return [];
  }
  function cityNames(p){
    var cs = citiesOf(p), a = [];
    for(var i = 0; i < cs.length; i++) a.push(cs[i][0]);
    return a;
  }
  function areasOf(p, c){
    var cs = citiesOf(p);
    for(var i = 0; i < cs.length; i++){ if(cs[i][0] === c) return cs[i][1]; }
    return [];
  }
  function renderRegion(){
    if(!regionVal) return;
    var em = regionVal.querySelector('em');
    if(state.region){
      regionVal.className = 'pf-pick has';
      if(em) em.textContent = state.region;
    } else {
      regionVal.className = 'pf-pick';
      if(em) em.textContent = '请选择省 / 市 / 区';
    }
  }
  function openRegion(){
    var ps = pNames();
    if(ps.indexOf(selP) < 0) selP = ps[0];
    var cn = cityNames(selP);
    if(cn.indexOf(selC) < 0) selC = cn[0];
    var as = areasOf(selP, selC);
    if(as.indexOf(selA) < 0) selA = as[0];
    if(regionSheet) regionSheet.removeAttribute('hidden');
    fillWheel(wP, ps, selP);
    fillWheel(wC, cn, selC);
    fillWheel(wA, as, selA);
  }
  function okRegion(){
    if(!selP || !selC || !selA) return;
    state.region = selP + ' ' + selC + ' ' + selA;
    saveState();
    renderRegion();
    if(regionSheet) regionSheet.setAttribute('hidden', '');
  }

  function renderBirth(){
    if(!birthVal) return;
    var em = birthVal.querySelector('em');
    if(state.birth){ birthVal.className = 'pf-pick has'; if(em) em.textContent = fmtBirth(); }
    else { birthVal.className = 'pf-pick'; if(em) em.textContent = '请选择生日'; }
  }
  function openBirth(){
    calMode = (state.birthCal === 'lunar') ? 'lunar' : 'solar';
    syncCalTabs();
    var b = state.birth;
    if(b && /^\d{4}-\d{2}-\d{2}$/.test(b)){
      var q = b.split('-'); selY = +q[0]; selM = +q[1]; selD = +q[2];
    }
    if(calMode === 'lunar' && selD > 30) selD = 30;
    if(birthSheet) birthSheet.removeAttribute('hidden');
    fillWheel(wY, YEARS, selY, YEARS_LBL);
    fillWheel(wM, MONS, selM, calMode === 'lunar' ? LUNAR_M : MON_LBL);
    if(calMode === 'lunar'){
      fillWheel(wD, dayList30(), selD, LUNAR_D);
    } else {
      var dl0 = dayList(selY, selM);
      fillWheel(wD, dl0, selD, solarDayLbl(dl0.length));
    }
  }
  function okBirth(){
    if(!wY || !wM || !wD || !wY._list || !wM._list || !wD._list) return;
    selY = wY._list[wY._idx]; selM = wM._list[wM._idx]; selD = wD._list[wD._idx];
    state.birth = selY + '-' + pad2(selM) + '-' + pad2(selD);
    state.birthCal = calMode;
    saveState();
    renderBirth();
    if(birthSheet) birthSheet.setAttribute('hidden', '');
  }
  bindWheel(wY, function(v){ selY = v; refreshDays(); });
  bindWheel(wM, function(v){ selM = v; refreshDays(); });
  bindWheel(wD, function(v){ selD = v; });
  bindWheel(wP, function(v){
    selP = v;
    var cn = cityNames(selP);
    selC = cn[0];
    fillWheel(wC, cn, selC);
    var as = areasOf(selP, selC);
    selA = as[0];
    fillWheel(wA, as, selA);
  });
  bindWheel(wC, function(v){
    selC = v;
    var as = areasOf(selP, selC);
    selA = as[0];
    fillWheel(wA, as, selA);
  });
  bindWheel(wA, function(v){ selA = v; });

  /* ---------- 事件委托 ---------- */
  document.addEventListener('click', function(e){
    var t = up(e.target, '[data-cl]');
    if(!t) return;
    var act = t.getAttribute('data-cl');

    if(/^go\d+$/.test(act)){
      if(t.disabled) return;
      go(Number(act.slice(2)));
      return;
    }

    switch(act){
      case 'back':
        /* 入口页 / 领取成功页 / 领取详情页都直接回首页 */
        if(cur === 1 || cur === 4 || cur === 5) goHome();
        else go(BACK[cur] || 1);
        break;

      case 'start':      startFlow(); break;
      case 'openPick':   openPick(); break;

      /* 前置：地址授权 */
      case 'locDeny':
        closeSheet(locSheet);
        toast('需授权位置才能匹配领取门店');
        break;
      case 'locAllow':
        state.loc = true;
        if(!state.address) state.address = '广东省广州市白云区谢家庄和邱七巷 12 号';
        saveState();
        closeSheet(locSheet);
        setTimeout(startFlow, 240);
        break;

      /* 前置：登录 */
      case 'loginClose': closeSheet(loginSheet); break;
      case 'profClose': closeSheet(profileSheet); break;
      case 'getPhone': openAuth(); break;
      case 'authAllow': doAuthAllow(); break;
      case 'authDeny':  doAuthDeny(); break;
      case 'chooseAvatar': openSheet(avSheet); break;
      case 'avClose':  closeSheet(avSheet); break;
      case 'avWx':     doAvWx(); break;
      case 'avAlbum':  closeSheet(avSheet); toast('演示环境请使用微信头像'); break;
      case 'avCamera': closeSheet(avSheet); toast('演示环境请使用微信头像'); break;
      case 'loginNext':
        if(t.disabled) return;
        doLoginNext();
        break;
      case 'profileDone':
        if(t.disabled) return;
        doProfileNext();
        break;
      case 'lgSex':
        state.gender = t.getAttribute('data-sex') || '';
        renderSex();
        break;

      /* 第一步：条件不满足提示 */
      case 'tipClose':  closeSheet(tipSheet); break;
      case 'tipDetail': closeSheet(tipSheet); go(5); break;

      /* 僵尸账户逐项核对 */
      case 'askSkip':   askNext(); break;
      case 'askEdit':   askEditMode(); break;
      case 'askCancel': askCancelEdit(); break;
      case 'askSave':   askSaveVal(); break;

      /* 未中奖页 */
      case 'nwAgain':   go(1); break;

      /* 第二步：选择接待店员 → 中奖页 */
      case 'callShop':   toast('正在拨打 133 1040 2862'); break;
      case 'openStaff':
      case 'staffNext':
        if(!state.loc || !state.login || !state.phone || !state.name || !state.realName || !state.gender){ startFlow(); return; }
        openStaff('step2'); break;
      case 'okChangeStaff': openStaff('step4'); break;
      case 'staffClose': closeSheet(staffSheet); break;
      case 'staffDone':
        if(staffSheet.hidden || !pickStaff) return;
        state.staff = pickStaff;
        saveState();
        closeSheet(staffSheet);
        if(staffFrom === 'step4'){ renderCode(); toast('接待店员已更改'); break; }
        if(state.cond === 'lost') openLosePop();
        else openProf();
        break;

      /* 第三步：个人资料弹窗 */
      case 'editIdentity':
        if(!$('pfIdentity').hidden){
          if(!$('pfName').value.trim() || !$('pfRealName').value.trim() || !$('pfPhone').value.trim() || !state.gender){ toast('请先补全会员资料'); break; }
          refreshIdentity();
        }
        showIdentity($('pfIdentity').hidden);
        break;
      case 'openProf':  openProf(); break;
      case 'losePopGo':  closeLosePop(); go(1); break;
      case 'pfSex':
        state.gender = t.getAttribute('data-sex') || '';
        saveState();
        renderPfSex();
        break;
      case 'profDone':  doProf(); break;

      /* 生日滚轮 */
      case 'calSolar':   setCal('solar'); break;
      case 'calLunar':   setCal('lunar'); break;
      case 'openRegion':  openRegion(); break;
      case 'openRule':  $('ruleSheet').removeAttribute('hidden'); break;
      case 'closeRule': $('ruleSheet').setAttribute('hidden', ''); break;
      case 'closeRegion': closeSheet(regionSheet); break;
      case 'okRegion':    okRegion(); break;
      case 'openBirth':  openBirth(); break;
      case 'closeBirth': closeSheet(birthSheet); break;
      case 'okBirth':    okBirth(); break;

      /* 详细住址：智能识别 / 微信地址选择 */
      case 'openScan':    openScan(); break;
      case 'closeScan':   closeScan(); break;
      case 'doScan':      doScan(); break;
      case 'openAddr':    openAddr(); break;
      case 'wxClose':     wxClose(); break;
      case 'wxManage':    wxManage(); break;
      case 'wxPick':      wxPick(t.getAttribute('data-id')); break;
      case 'wxDel':       wxDel(t.getAttribute('data-id')); break;
      case 'wxAdd':       wxAdd(); break;
      case 'wxEditBack':  go(7); break;
      case 'wxDefToggle': wxDefToggle(); break;
      case 'wxSave':      wxSave(); break;

      /* 第五步：核销 */
      case 'verify': doVerify(); break;
      case 'noop':   break;

      /* 产品大图查看器 */
      case 'pvOpen':  openPv(parseInt(t.getAttribute('data-idx') || '0', 10)); break;
      case 'pvClose': if(pvMoved){ pvMoved = false; return; } closePv(); break;
      case 'pvPrev':  pvGo(-1); break;
      case 'pvNext':  pvGo(1); break;

      case 'home':    goHome(); break;
      case 'navShop': window.GiftMap.open(); break;
      case 'openQr':  openSheet(qrSheet); break;
      case 'openShare':   openSheet(shareSheet); break;
      case 'shareClose':  closeSheet(shareSheet); break;
      case 'shareWx':
        closeSheet(shareSheet);
        setTimeout(function(){ toast('活动链接已复制，去微信粘贴给好友'); }, 260);
        break;
      case 'shareMoments':
        closeSheet(shareSheet);
        setTimeout(function(){ toast('已生成朋友圈分享卡片'); }, 260);
        break;
      case 'shareQr':
        closeSheet(shareSheet);
        setTimeout(function(){ if (window.ActivityLink) window.ActivityLink.open('gift'); else openSheet(qrSheet); }, 280);
        break;
      case 'qrClose': closeSheet(qrSheet); break;
      case 'saveQr':
        closeSheet(qrSheet);
        setTimeout(function(){ toast('二维码已保存到相册'); }, 260);
        break;
      case 'resetState': doReset(); break;
      case 'demoOpen': $('maskDemo').classList.add('on'); hideFab(true); break;
      case 'demoClose': $('maskDemo').classList.remove('on'); hideFab(false); break;

      case 'demoMember':
        var mv = t.getAttribute('data-ver');
        if(mv === 'new'){
          state.memberYears = 0;
          state.zombie = false;
          state.profile = false;
          toast('已切换为新客');
        } else {
          state.memberYears = 3;
          state.zombie = (mv === 'zombie');
          state.profile = true;
          state.loc = true;
          state.login = true;
          state.phone = state.phone || '13900001003';
          state.name = state.name || '啦啦啦';
          state.avatar = state.avatar || 'wx';
          state.company = state.company || '妮采会员中心';
          state.address = state.address || '广东省广州市白云区 谢家庄和邱七巷 12 号';
          toast(mv === 'zombie' ? '已切换为僵尸账户（3 年未活跃）' : '已切换为老客户');
        }
        saveState();
        renderDemo();
        renderEntry();
        break;

      case 'demoCond':
        var dc = t.getAttribute('data-cond') || 'ok';
        state.cond = dc;
        if(dc === 'logout'){
          /* 未登录 = 本机没有任何登录态与资料，整体回到初始值（含姓名/单位/地址/生日等） */
          for(var dk in DEFAULT) state[dk] = DEFAULT[dk];
          state.cond = 'logout';
        }
        if(dc !== 'logout'){
          /* 除未登录外，一律恢复成「已登录 + 资料齐全」的演示态 */
          state.loc = true;
          state.login = true;
          state.phone = state.phone || '13900001003';
          state.name = state.name || '啦啦啦';
          state.realName = state.realName || '陈宇';
          state.gender = state.gender || 'female';
          state.avatar = state.avatar || 'wx';
          state.profile = true;
          state.company = state.company || '广州妮采生物科技有限公司';
          state.region = state.region || '广东省 广州市 白云区';
          state.address = state.address || '广东省广州市白云区 谢家庄和邱七巷 12 号';
        }
        if(dc === 'drawn'){
          state.staff = state.staff || '王莉 · 店长';
          state.code  = state.code  || 'NCAI 8823 6641';
          state.verify = 'pending';
          state.claimed = false;
          state.drawnAt = state.drawnAt || '2026.12.01 13:39';
        }
        if(dc === 'ok'){
          /* 已领取 = 已中奖且已到店核销完成 */
          state.claimed = true;
          state.verify  = 'done';
          state.staff   = state.staff  || '王莉 · 店长';
          state.server  = state.server || '陈静 · 美容顾问';
          state.code    = state.code   || 'NCAI 8823 6641';
          state.claimedAt = state.claimedAt || '2026.12.02 15:32';
        }
        if(dc === 'soldout' || dc === 'lost'){
          state.claimed = false;
          state.verify = 'pending';
        }
        if(dc === 'login'){
          /* 已登录：登录态与资料齐全，尚未领取，点按钮直接进领取确认 */
          state.claimed = false;
          state.verify  = 'pending';
          state.staff   = '';
          state.server  = '';
          state.code    = '';
          state.cond    = 'login';
          state.followed = false;
        }
        saveState();
        renderDemo();
        renderEntry();
        if(dc === 'logout' && cur !== 1) go(1);
        toast(dc === 'logout' ? '已清除本机登录与资料' : '演示条件：' + (DEMO_TXT[dc] || '已登录'));
        if(dc === 'ok') setTimeout(function(){ showTip('ok'); }, 280);
        break;
    }
  });

  /* 点演示抽屉空白处关闭 */
  document.addEventListener('click', function(e){
    if(e.target && e.target.id === 'maskDemo'){
      e.target.classList.remove('on');
      hideFab(false);
    }
  });

  /* 头像选择 */
  document.addEventListener('click', function(e){
    var a = up(e.target, '#lgAvs .lg-av');
    if(!a) return;
    state.avatar = a.getAttribute('data-av') || '';
    saveState();
    renderAv();
  });

  /* 昵称输入 */
  var nameEl = $('lgName');
  if(nameEl){
    nameEl.addEventListener('input', function(){
      state.name = (this.value || '').trim();
      updateLoginBtn();
    });
  }

  /* 姓名输入 */
  var rnEl = $('lgRealName');
  if(rnEl){
    rnEl.addEventListener('input', function(){
      state.realName = (this.value || '').trim();
      updateLoginBtn();
    });
  }

  /* 接待店员选择：只记临时值，点「确定」才生效 */
  document.addEventListener('click', function(e){
    var item = up(e.target, '#staffList .sh-item');
    if(!item) return;
    pickStaff = item.getAttribute('data-staff') || '';
    renderStaffSheet();
  });

  /* ---------- 产品大图查看器 ---------- */
  var pvMask = $('pvMask');
  var pvTrack = $('pvTrack');
  var pvIdxEl = $('pvIdx');
  var pvItems = document.querySelectorAll('#pvTrack .pv-item');
  var PV_COUNT = pvItems.length;
  var pvCur = 0, pvSX = 0, pvSY = 0, pvDX = 0, pvSwiping = false, pvMoved = false;

  function pvWidth(){ return (pvMask && pvMask.offsetWidth) || 480; }
  function pvRender(anim){
    if(!pvTrack) return;
    var tr = 'translateX(' + (-pvCur * 100) + '%)';
    pvTrack.style.webkitTransition = anim ? '-webkit-transform .28s ease' : 'none';
    pvTrack.style.transition = anim ? 'transform .28s ease' : 'none';
    pvTrack.style.webkitTransform = tr;
    pvTrack.style.transform = tr;
    if(pvIdxEl) pvIdxEl.textContent = (pvCur + 1) + ' / ' + PV_COUNT;
    var one = PV_COUNT < 2;
    var pe = $('pvPrev'), ne = $('pvNext');
    if(pe) pe.style.display = one ? 'none' : 'block';
    if(ne) ne.style.display = one ? 'none' : 'block';
  }
  function openPv(idx){
    if(!pvMask) return;
    pvCur = (typeof idx === 'number' && idx >= 0 && idx < PV_COUNT) ? idx : 0;
    pvRender(false);
    pvMask.className = 'pv-mask on';
    document.body.style.overflow = 'hidden';
  }
  function closePv(){
    if(!pvMask) return;
    pvMask.className = 'pv-mask';
    document.body.style.overflow = '';
  }
  function pvGo(d){
    var n = pvCur + d;
    if(n < 0 || n > PV_COUNT - 1) return;
    pvCur = n;
    pvRender(true);
  }
  if(pvMask && pvTrack){
    pvMask.addEventListener('touchstart', function(e){
      var t = e.touches[0];
      pvSX = t.clientX; pvSY = t.clientY; pvDX = 0; pvSwiping = true; pvMoved = false;
    }, false);
    pvMask.addEventListener('touchmove', function(e){
      if(!pvSwiping) return;
      var t = e.touches[0];
      var dx = t.clientX - pvSX, dy = t.clientY - pvSY;
      if(Math.abs(dx) <= Math.abs(dy)) return;
      pvDX = dx;
      if(Math.abs(dx) > 8) pvMoved = true;
      if(e.preventDefault) e.preventDefault();
      var tr = 'translateX(' + (-pvCur * 100 + dx / pvWidth() * 100) + '%)';
      pvTrack.style.webkitTransition = 'none';
      pvTrack.style.transition = 'none';
      pvTrack.style.webkitTransform = tr;
      pvTrack.style.transform = tr;
    }, false);
    pvMask.addEventListener('touchend', function(){
      if(!pvSwiping) return;
      pvSwiping = false;
      var w = pvWidth();
      if(pvDX < -w * 0.16) pvGo(1);
      else if(pvDX > w * 0.16) pvGo(-1);
      else pvRender(true);
      pvDX = 0;
      setTimeout(function(){ pvMoved = false; }, 420);
    }, false);
  }

  /* ---------- 启动 ---------- */
  /* 详情页门店图沿用领取页同一张 */
  var _srcPic = document.querySelector('.shop-pic img');
  var _dstPic = $('dhPic');
  if(_srcPic && _dstPic) _dstPic.src = _srcPic.getAttribute('src');

  /* gift.html（会员礼单独直链）选好礼品后带 ?gift=<id> 过来：记下礼品，直接接着走定位 / 登录 / 选店员 */
  var handoff = new URLSearchParams(location.search).get('gift');
  if(handoff && window.ClaimPick && ClaimPick.GIFTS.some(function(g){ return g.id === handoff; })){
    state.gift = handoff;
    state.viaGift = true;
    saveState();
    try{ history.replaceState(null, '', location.pathname); }catch(e){}
  } else handoff = '';

  var view = new URLSearchParams(location.search).get('view');
  renderDemo();
  document.documentElement.classList.remove('gb-pre');
  if(handoff){
    /* 选好礼品过来：先摆出「你的礼物已备好 · 选接待店员」，定位 / 登录等弹窗叠在上面 */
    go(2);
    document.documentElement.classList.remove('cl-handoff');
    startFlow();
  } else if(view === 'detail'){
    try{ history.replaceState(null, '', location.pathname); }catch(e){}
    go(5);
  } else {
    go(1);
    autoPick();
  }
})();
