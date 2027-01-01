/* 电脑上打开时显示手机预览框：页面放进 390×844 的手机外壳（iframe），手机 / 微信里打开照常全屏
   右侧「首页排版」面板演示商户后台设置：一张列表拖动排序、设为主推、开关显示（MemberSortList，调用 iframe 里的 MemberLayout）
   （主题配色是会员自己设置的，在会员端个人中心抽屉里，见 member-drawer.js）
   必须是 <head> 里第一个脚本：电脑上在这里停掉本页解析，只留预览框，避免同一页跑两遍
   ?frame=0 强制不套壳（iframe 里加载的就是这个地址） */
(function () {
  'use strict';
  const q = location.search;
  /* 在手机外壳里：隐藏电脑滚动条（整页和抽屉、弹层等内部滚动区域），看起来和手机一样 */
  if (window.top !== window) {
    const st = document.createElement('style');
    st.textContent = '*{scrollbar-width:none}*::-webkit-scrollbar{display:none;width:0;height:0}';
    document.head.appendChild(st);
    return;
  }
  const isGiftLink = /\/(gift|claim)\.html$/.test(location.pathname);
  if (new URLSearchParams(q).has('themePreview')) return;
  if (/[?&]frame=0\b/.test(q)) return;
  if (!window.matchMedia || !matchMedia('(min-width: 760px) and (hover: hover) and (pointer: fine)').matches) return;

  window.stop();
  const inner = new URL(location.href);
  inner.searchParams.set('frame','0');
  const src = inner.href.replaceAll('&','&amp;').replaceAll('"','&quot;');
  const css =
    '*{box-sizing:border-box}html,body{margin:0;height:100%}' +
    'body{display:flex;align-items:center;justify-content:center;gap:48px;padding:24px;overflow:hidden;' +
      'font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;color:#3a2a30;' +
      'background:radial-gradient(1200px 600px at 15% 10%,#fbeef1 0%,transparent 60%),radial-gradient(900px 600px at 90% 90%,#efeaf3 0%,transparent 60%),#f3f1f4}' +
    'button{font-family:inherit;cursor:pointer}' +
    '.mf-side{width:230px}' +
    '.mf-side small{display:block;font-size:11px;letter-spacing:.32em;color:#c07a8c}' +
    '.mf-side h1{margin:10px 0 0;font-size:26px;letter-spacing:.06em;font-weight:700}' +
    '.mf-side p{margin:12px 0 0;font-size:13px;line-height:1.9;color:#7d6a71}' +
    '.mf-side ul{margin:18px 0 0;padding:0;list-style:none;font-size:12.5px;line-height:2.1;color:#6b5960}' +
    '.mf-side li::before{content:"";display:inline-block;width:6px;height:6px;margin:0 9px 1px 0;border-radius:50%;background:linear-gradient(135deg,#e2708a,#b03f56)}' +
    '.mf-side a{display:inline-flex;align-items:center;gap:6px;margin-top:20px;padding:8px 14px;border-radius:18px;font-size:12.5px;color:#b03f56;text-decoration:none;background:#fff;box-shadow:0 4px 14px -8px rgba(120,40,60,.5)}' +
    '.mf-phone{position:relative;flex:none;width:414px;height:868px;padding:12px;border-radius:56px;background:#141216;' +
      'box-shadow:0 0 0 2px #2c282e,0 40px 80px -30px rgba(60,20,35,.45),inset 0 0 0 2px #3a353c;transform-origin:center}' +
    '.mf-phone iframe{display:block;width:390px;height:844px;border:0;border-radius:44px;background:#fce4ea}' +
    /* 页面装修面板 */
    '.mf-panel{display:flex;flex-direction:column;width:350px;max-height:calc(100vh - 48px);padding:16px 16px 14px;border-radius:24px;background:rgba(255,255,255,.9);' +
      'box-shadow:0 24px 60px -32px rgba(90,30,50,.5),inset 0 0 0 1px rgba(255,255,255,.95);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}' +
    '.mf-head{display:flex;align-items:center;gap:8px}.mf-head small{margin-left:auto}' +
    '.mf-head b{font-size:17px;font-weight:800;letter-spacing:.04em}' +
    '.mf-head small{font-size:11px;letter-spacing:.2em;color:#c07a8c}' +
    '.mf-body{flex:1;min-height:0;margin-top:12px;overflow-y:auto;scrollbar-width:none}.mf-body::-webkit-scrollbar{display:none}' +
    '.mf-pane[hidden]{display:none}' +
    '.mf-pane.off{opacity:.45;pointer-events:none}' +
    '.mf-h{display:flex;align-items:baseline;justify-content:space-between;margin:14px 0 8px;font-size:13px;font-weight:700;color:#3a2a30}' +
    '.mf-h:first-child{margin-top:2px}' +
    '.mf-h small{font-size:11px;font-weight:500;color:#a5939a}' +
    '.mf-h button{padding:0;border:0;background:none;font-size:11.5px;font-weight:600;color:#b03f56}' +
    '.mf-off{margin:0 0 8px;padding:8px 10px;border-radius:10px;font-size:11.5px;color:#9a6a77;background:#fbf2f5}' +
    '.mf-panel .sl-row{gap:8px;padding-left:9px}.mf-panel .sl-ico{width:30px;height:30px;border-radius:10px}.mf-panel .sl-top{padding:0 8px}' +
    '.mf-tip{margin:12px 0 0;font-size:11.5px;line-height:1.7;color:#9a868d}' +
    '.mf-sign{display:flex;align-items:center;gap:10px;margin-top:12px;padding:12px;border-radius:14px;background:#fdf3f5;box-shadow:inset 0 0 0 1px #fbe6eb}' +
    '.mf-sign span{flex:1;min-width:0}.mf-sign b{display:block;font-size:13px}.mf-sign small{display:block;margin-top:2px;font-size:11px;line-height:1.5;color:#a5939a}' +
    '.mf-sign button{flex:none;height:32px;padding:0 14px;border-radius:16px;font-size:12.5px;font-weight:800;color:#fff;background:linear-gradient(135deg,#d9566f,#b03f56);box-shadow:0 6px 12px -6px #b03f56}' +
    '@media (max-width:1240px){.mf-side{display:none}}' +
    '@media (max-width:820px){.mf-panel{display:none}}';
  document.documentElement.innerHTML =
    '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>妮采会员中心 · 手机预览</title><style>' + css + '</style></head>' +
    '<body><aside class="mf-side"><small>MEMBER CENTER</small><h1>妮采会员中心</h1>' +
      '<p>会员端首页手机预览。手机微信里打开同一个链接即为全屏页面。</p>' +
      '<ul><li>进首页弹出每日签到</li><li>左上角头像：个人中心</li><li>店名：门店详情，旁边切换门店</li><li>底部卡：消息通知 / 查询记录</li><li>右侧面板：拖动调整首页模块</li></ul>' +
      '<a href="' + src + '" target="_blank" rel="noopener">在新窗口全屏打开 ↗</a></aside>' +
    '<div class="mf-phone" id="mfPhone"><iframe id="mfFrame" src="' + src + '" title="妮采会员中心"></iframe></div>' +
    '<aside class="mf-panel" id="mfPanel"><div class="mf-head"><b>首页排版</b><small>商户设置演示</small></div>' +
      '<div class="mf-body">' +
        '<section class="mf-pane" id="mfLayout">' +
          '<h3 class="mf-h">模块顺序与显示<button type="button" id="mfReset">恢复默认</button></h3><div id="mfList"></div>' +
          '<p class="mf-tip">活动到期后，首页会自动补入可参与的活动。双子星固定两项，点「更换」可挑选，移出时由系统补位。</p>' +
        '</section>' +
        '<div class="mf-sign"><span><b>签到演示</b><small>清掉今天的签到状态，回首页重新弹出签到</small></span><button type="button" id="mfResign">重新体验签到</button></div>' +

      '</div></aside></body>';

  /* 屏幕不够高时整体缩小手机，保持完整可见 */
  function fit() {
    const phone = document.getElementById('mfPhone');
    if (!phone) return;
    const k = Math.min(1, (window.innerHeight - 40) / 868);
    phone.style.transform = k < 1 ? 'scale(' + k.toFixed(3) + ')' : '';
    phone.style.margin = k < 1 ? ((868 * (k - 1)) / 2).toFixed(0) + 'px ' + ((414 * (k - 1)) / 2).toFixed(0) + 'px' : '';
  }
  fit();
  window.addEventListener('resize', fit);

  const frame = document.getElementById('mfFrame');
  const $ = function (id) { return document.getElementById(id); };
  function win() { try { return frame.contentWindow; } catch (err) { return null; } }

  /* ---------- 首页排版：拖动列表（member-sortlist.js 也加载到外壳页面，样式自带） ---------- */
  const ver = (document.currentScript && /[?&]v=([^&]+)/.exec(document.currentScript.src) || [])[1];
  let list = null;
  const side = document.querySelector('.mf-side');
  const homeInfo = side.innerHTML;
  const panel = $('mfPanel');
  const beautyPanel=document.createElement('aside');
  beautyPanel.id='mfBeauty';
  beautyPanel.hidden=true;
  panel.after(beautyPanel);
  const beautyCss=document.createElement('link');
  beautyCss.rel='stylesheet';
  beautyCss.href='beauty-sim.css?v=1221map';
  document.head.appendChild(beautyCss);
  const wide=matchMedia('(min-width: 855px)');
  wide.addEventListener('change',renderLayout);
  const giftPanel = document.createElement('aside');
  giftPanel.className = 'mf-panel gift-tools';
  giftPanel.hidden = true;
  panel.after(giftPanel);
  const groups = [
    ['领取场景','cond',[['logout','未登录'],['login','已登录未领取'],['drawn','已抽中待领取'],['ok','已领取'],['soldout','已领完'],['lost','未中奖']]],
    ['会员身份','member',[['new','新客'],['senior','老客户'],['zombie','长期未活跃']]],
    ['开场样式','style',[['box','立体礼盒'],['env','精致邀请函']]]
  ];
  const skin = document.createElement('style');
  skin.textContent = [
    '.mf-panel[hidden]{display:none}.gift-tools{padding:22px}.gift-tools h3{margin:20px 0 10px}',
    '.gift-tools section{display:grid;grid-template-columns:1fr 1fr;gap:8px}.gift-tools .member{grid-template-columns:repeat(3,1fr)}',
    '.gift-tools button{border:1px solid #eee0e6;background:white;color:#59404e;border-radius:12px;min-height:44px;font-size:13px}',
    '.gift-tools button:hover{border-color:#bb617c}.gift-tools [aria-pressed=true]{background:#fceef3;border-color:#d67291;color:#a12854;font-weight:700}',
    '.gift-tools footer{display:flex;flex-direction:column;gap:8px;margin-top:20px}.gift-tools .again{color:white;background:#982f59;border:none;font-weight:700}',
    '.mf-phone.gift iframe{background:#260e28}@media(max-width:820px){.mf-panel.gift-tools{display:flex;width:300px}body:has(.mf-phone.gift){gap:14px;padding:12px}}'
  ].join('');
  document.head.appendChild(skin);
  giftPanel.innerHTML = '<div class="mf-head"><b>会员礼演示</b><small>场景切换</small></div><div class="mf-body">' +
    groups.map(([title,key,items]) => '<h3 class="mf-h">'+title+'</h3><section class="'+key+'">'+items.map(([id,name]) =>
      '<button data-key="'+key+'" data-value="'+id+'">'+name+'</button>').join('')+'</section>').join('')+
    '<footer><button class="again" data-key="replay">重看拆礼开场</button><button data-key="loc">模拟允许定位</button><button data-key="reset">重置会员礼体验</button></footer><p class="mf-tip">定位弹窗出现时，可以在此模拟授权。重置仅清除本机会员礼的演示资料。</p></div>';
  giftPanel.onclick = function(e){
    const b=e.target.closest('button[data-key]');
    if (!b) return;
    if (b.dataset.key==='loc') {
      b.textContent=win()?.previewLocation?.()?'已模拟允许':'请先打开定位弹窗';
      setTimeout(()=>{b.textContent='模拟允许定位';},1700);
      return;
    }
    const url=new URL('gift.html',location.href);
    url.searchParams.set('frame','0');
    url.searchParams.set('scene',b.dataset.key);
    url.searchParams.set('value',b.dataset.value || '');
    frame.src=url.href;
  };
  function displayGift(active){
    panel.hidden=active;
    giftPanel.hidden=!active;
    $('mfPhone').classList.toggle('gift',active);
    if (!active) { document.title='妮采会员中心 · 手机预览'; side.innerHTML=homeInfo; return; }
    document.title='每月会员礼 · 手机预览';
    side.innerHTML='<small>MEMBER GIFT</small><h1>每月免费领取</h1><p>在手机里体验拆礼与领取，右侧可随时更换演示场景。</p><ul><li>点击礼盒，完成授权</li><li>左右切换，选一份礼品</li><li>选择接待店员，确认领取</li></ul><a href="gift.html?frame=0" target="_blank" rel="noopener">在新窗口全屏打开 ↗</a>';
    let s={};
    try { s=JSON.parse(localStorage.getItem('nicai_claim_v3') || '{}'); } catch {}
    const current={cond:s.claimed?'ok':!s.login?'logout':s.cond==='none'?'login':s.cond || 'login',member:s.zombie?'zombie':s.memberYears>=3?'senior':'new',style:localStorage.getItem('nicai_gift_style') || 'box'};
    giftPanel.querySelectorAll('[data-value]').forEach(b=>b.setAttribute('aria-pressed',String(current[b.dataset.key]===b.dataset.value)));
  }
  displayGift(isGiftLink);
  function renderLayout() {
    const w = win();
    try {
      const beauty=/\/beauty\.html$/.test(w.location.pathname) && w.beautyExperience;
      beautyPanel.hidden=!beauty||!wide.matches;
      if(beauty){
        panel.hidden=giftPanel.hidden=true;
        $('mfPhone').classList.remove('gift');
        document.title='最惠变美项目 · 会员体验';
        side.innerHTML='<small>妮采会员中心</small><h1>最惠变美项目</h1><p>选择主推项目和体验场景，播放开场或直接查看项目详情。</p><a href="index.html">返回会员首页</a>';
        beauty.mount(wide.matches?beautyPanel:null);
        return;
      }
      beautyPanel.replaceChildren();
      const active = /\/(gift|claim)\.html$/.test(w.location.pathname);
      displayGift(active);
      if (active) return;
    } catch { return; }
    let opts;
    try {
      if (w && w.MemberLayout && w.MemberLayoutDemo) {
        opts = w.MemberLayoutDemo.listOptions(w.MemberLayout, function () { w.scrollTo({ top: 0, behavior: 'smooth' }); });
      }
    } catch (err) { /* 手机预览跳到站外时停用排版 */ }
    $('mfLayout').classList.toggle('off', !opts);
    if (!opts || !window.MemberSortList) return;
    /* iframe 每次重新加载 MemberLayout 都是新的：换一个新容器重新挂 */
    const old = $('mfList');
    const box = old.cloneNode(false);
    old.replaceWith(box);
    list = window.MemberSortList.mount(box, opts);
  }

  $('mfReset').addEventListener('click', function () {
    if (!list || $('mfLayout').classList.contains('off')) return;
    const lay = win().MemberLayout;
    const d = lay.reset();
    list.set(d.order, d.slots, lay.back());
  });

  const lib = document.createElement('script');
  lib.src = 'member-sortlist.js' + (ver ? '?v=' + ver : '');
  lib.onload = renderLayout;
  document.head.appendChild(lib);


  /* 重新体验签到：清掉手机里今天的签到状态；在首页就直接重弹签到，在别的页面（如签到页）就回首页 */
  document.getElementById('mfResign').addEventListener('click', function () {
    const w = win();
    if (!w) return;
    try { ['nicai_signed_today', 'nicai_sign_toast', 'nicai_sign_pop_went'].forEach(function (k) { w.sessionStorage.removeItem(k); }); } catch (err) { /* 无痕模式 */ }
    if (w.MemberSignPop && w.MemberSignPop.reset) w.MemberSignPop.reset();
    else frame.src = 'index.html?frame=0';
  });

  /* 手机里换页（进签到、特价等）后：排版面板只在首页可用 */
  frame.addEventListener('load', renderLayout);
})();
