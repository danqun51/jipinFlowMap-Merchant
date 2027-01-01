(function () {
  'use strict';

  function boot() {
    try {
      const toastEl = document.getElementById('toast');
      let toastTimer = null;
      function showToast(message) {
        if (!toastEl) return;
        toastEl.textContent = message;
        toastEl.className = 'toast on';
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toastEl.className = 'toast'; }, 1600);
      }

      /** 首页入口 data-act → 子页面 id；新增功能只需在这里加一行 */
      const PAGES = { lottery: 'pageLottery', presale: 'pagePresale', gift: 'pageGift', special: 'pageSpecial', draw: 'pageDraw', bill: 'pageBill', show: 'pageShow', showList: 'pageShow', store: 'pageStore',
        wallet: 'pageWallet', points: 'pagePoints', redeem: 'pageRedeem', activities: 'pageActivities', theme: 'pageTheme', dividend: 'pageDividend', promote: 'pagePromote', signin: 'pageSignin', mine: 'pageMine', stores: 'pageStores', msg: 'pageMsg',
        service: 'pageService', records: 'pageRecords', withdraw: 'pageWithdraw', cash: 'pageCash' };
      /* 从「我的记录」点进去的页面，返回时回到「我的记录」而不是首页 */
      let backTo = '';

      function showPage(id) {
        Object.keys(PAGES).forEach(function (key) {
          const page = document.getElementById(PAGES[key]);
          if (page) page.style.display = PAGES[key] === id ? 'block' : 'none';
        });
        const home = document.getElementById('pageHome');
        if (home) home.style.display = id ? 'none' : '';
        document.documentElement.setAttribute('data-page', id || 'pageHome');   // 弹层按当前页面取配色
        document.dispatchEvent(new CustomEvent('member:page', { detail: id || '' }));   // 首页底部记录卡回到首页时重算
        window.scrollTo(0, 0);
      }

      /** toHome=true：底部导航「首页」、抽奖「回到会员中心」，一律回首页 */
      function goHome(toHome) {
        closePresaleDetailIfAny();
        const target = toHome === true ? '' : backTo;
        backTo = '';
        showPage(target ? PAGES[target] : '');
      }

      window.closeLottery = goHome;
      window.closePresale = goHome;
      window.goHome = goHome;
      /** 其它页面（如店铺资料的底部导航）按 data-act 打开页面 */
      window.openPage = function (act) { if (PAGES[act]) { backTo = ''; showPage(PAGES[act]); } };

      /* 主题预览在自己的窗口中直达记录或卡片位置。 */
      window.addEventListener('load', function () {
        const view = location.hash === '#bill' ? 'bill' : new URLSearchParams(location.search).get('themeView');
        if (view === 'showList' && window.MemberShow) window.MemberShow.openRecords();
        else if (view && Object.hasOwn(PAGES, view)) window.openPage(view);

        const part = new URLSearchParams(location.search).get('themePart');
        if (part) {
          const card = document.querySelector('#pageHome [data-block="' + CSS.escape(part) + '"]');
          if (card && card.hidden && window.MemberLayout && window.MemberLayout.CANDIDATES.includes(part)) {
            const layout = window.MemberLayout.get();
            layout.slots = layout.slots.map(function (id) { return id === part ? null : id; });
            layout.slots[0] = part;
            window.MemberLayout.apply(layout, false);
          }
          if (card && !card.hidden) card.scrollIntoView({ block:'start' });
        }
        const layer = new URLSearchParams(location.search).get('themeLayer');
        if (layer === 'drawer' && window.MemberDrawer) window.MemberDrawer.open();
        if (layer === 'sheet' && window.MemberShare) window.MemberShare.open({ title:'妮采会员礼盒', desc:'每月免费领取', img:'assets/draw/real/giftbox.png' });
        if (layer === 'popup' && window.MemberMine) window.MemberMine.act('kefu');
      });

      function closePresaleDetailIfAny() {
        const page = document.getElementById('psDetailPage');
        if (!page) return;
        page.removeAttribute('data-show');
        page.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
      }

      /* 底部导航：首页 / 我的佣金记录（钱包账单）/ 我的查询记录（我的记录）；后两个是一级页，不显示返回键 */
      const TABS = ['', 'service', 'records', 'activities'];
      document.addEventListener('click', function (event) {
        const item = event.target.closest('.tabbar .tab-item');
        if (!item) return;
        const i = Number(item.getAttribute('data-nav'));   // 不用 data-tab：佣金记录页自己的页签也叫 data-tab
        backTo = '';
        if (i === 0) goHome(true);
        else if ((i === 1 || i === 2 || i === 3) && window.MemberUI) window.MemberUI.open(TABS[i]);
        else if (TABS[i]) showPage(PAGES[TABS[i]]);
      });

      // 首页排版会移动橱窗，从点击的卡片取当前活动，分享链接不带预览参数。
      document.getElementById('pageHome').addEventListener('click', function (event) {
        const button = event.target.closest('.g-act-share[data-share-url]');
        if (!button) return;
        const block = button.closest('[data-block]');
        const campaign = MemberCampaigns.info(block.dataset.block);
        const card = button.closest('.gift-card');
        MemberCard.open({
          id: 'homeShare',
          link: new URL(button.dataset.shareUrl, location.href).href,
          heading: campaign.name + ' · ' + card.querySelector('.gm-info h3').textContent.trim(),
          headline: card.querySelector('.gm-btn').textContent.trim(),
          caption: campaign.caption.replace(' · ', '\n'),
          art: block.querySelector('.bt-disc img')
        });
      });

      /* 顶栏：门店详情 / 切换门店（走 MemberUI.open，返回键回首页） */
      document.addEventListener('click', function (event) {
        const b = event.target.closest('#pageHome [data-open]');
        if (!b || !window.MemberUI) return;
        backTo = '';
        window.MemberUI.open(b.getAttribute('data-open'));
      });

      /* 店名太长：先缩字号（最小 12.5px），还放不下再换行，不出现省略号；换门店、回首页、转屏时重算 */
      const shopName = document.getElementById('hmStoreName');
      function fitShopName() {
        if (!shopName || !shopName.offsetWidth) return;
        shopName.classList.remove('wrap');
        let size = 17;
        shopName.style.fontSize = '';
        while (shopName.scrollWidth > shopName.clientWidth + 1 && size > 12.5) {
          size -= 0.5;
          shopName.style.fontSize = size + 'px';
        }
        if (shopName.scrollWidth > shopName.clientWidth + 1) shopName.classList.add('wrap');
      }
      if (shopName) {
        fitShopName();
        new MutationObserver(fitShopName).observe(shopName, { childList: true, characterData: true, subtree: true });
        window.addEventListener('resize', fitShopName);
        document.addEventListener('member:page', function (e) { if (!e.detail) fitShopName(); });
      }

      document.addEventListener('click', function (event) {
        let element = event.target;
        while (element && element !== document) {
          if (element.tagName === 'A') {
            const act = element.getAttribute('data-act');
            if (act && PAGES[act] && document.getElementById(PAGES[act])) {
              event.preventDefault();
              backTo = element.closest('#pageRecords') ? 'records' : '';
              if(act==='service'){window.MemberUI.open('service',backTo);return}
              showPage(PAGES[act]);
              return;
            }
            if (element.getAttribute('href') === 'javascript:;') {
              event.preventDefault();
              showToast('该页面尚未制作');
              return;
            }
          }
          element = element.parentNode;
        }
      });
    } catch (error) {
      if (window.console && window.console.error) window.console.error('[home]', error);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
