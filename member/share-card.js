/* 首页、每日签到与最惠变美共用操作栏。微信和朋友圈仅演示，链接可实际复制。 */
(function (root) {
  'use strict';
  const actions = `<button type="button" class="share-it" data-cl="shareWx"><i class="si si-wx" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M13.2 6.5C7.9 6.5 3.6 10 3.6 14.4c0 2.5 1.4 4.7 3.6 6.2l-.8 3 3.4-1.8c1.1.3 2.2.5 3.4.5h.5a7.3 7.3 0 0 1-.3-2.1c0-4.6 4.3-8.3 9.6-8.3h.4c-.9-3.1-4.6-5.4-9-5.4z" fill="#fff"/><circle cx="10" cy="12.6" r="1.2" fill="#07c160"/><circle cx="16.3" cy="12.6" r="1.2" fill="#07c160"/><path d="M22.8 13.2c-4.4 0-8 3-8 6.7s3.6 6.7 8 6.7c.9 0 1.7-.1 2.5-.4l2.8 1.5-.7-2.5c1.9-1.2 3.2-3.1 3.2-5.3 0-3.7-3.5-6.7-7.8-6.7z" fill="#fff"/><circle cx="20.1" cy="18.6" r="1" fill="#07c160"/><circle cx="25.4" cy="18.6" r="1" fill="#07c160"/></svg></i>微信好友</button>
    <button type="button" class="share-it" data-cl="shareMoments"><i class="si si-mo" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="16" r="9.5"/><path d="M16 6.5l5.2 9M25.2 13.4l-10.4.1M21.2 24.7l-5.2-9M10.8 24.6l5.2-9M6.8 18.6l10.4-.1M10.8 7.3l5.2 9.1"/></svg></i>朋友圈</button>
    <button type="button" class="share-it" data-cl="shareCopy"><i class="si si-link" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18a5 5 0 0 0 7.1 0l3.5-3.5a5 5 0 0 0-7.1-7.1l-1.2 1.2"/><path d="M18 14a5 5 0 0 0-7.1 0l-3.5 3.5a5 5 0 0 0 7.1 7.1l1.2-1.2"/></svg></i>复制链接</button>`;
  // 共用大图卡片。每次打开按当前活动生成，离开后清理弹层。
  const sheetBody = `<section class="ss-body">
    <h2 tabindex="-1">分享给好友</h2>
    <p class="ss-help">分享卡片预览</p>
    <a class="ss-card">
      <div class="ss-source"><i>N</i>妮采会员中心</div>
      <strong></strong>
      <div class="ss-cover"><b></b><small></small></div>
      <div class="ss-foot"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9.2 8.6a3.4 3.4 0 1 0 0 6.8c1.9 0 2.8-1.5 2.8-3.4s.9-3.4 2.8-3.4a3.4 3.4 0 1 1 0 6.8"/></svg>小程序</div>
    </a>
    <div class="ss-actions">
      <p class="ss-reward"></p>
      <div class="share-row"></div>
      <input class="share-url" type="text" readonly hidden aria-label="分享链接">
      <p class="share-status" role="status"></p>
      <button type="button" class="ss-back" data-cl="shareClose">取消</button>
    </div>
    <div class="ss-preview">
      <button type="button" class="ss-back" data-cl="shareMenu">返回分享</button>
      <a class="ss-cta">模拟好友点开</a>
    </div>
  </section>`;

  root.MemberCard = {
    open({id, link, heading, headline, caption, art, reward, openCard = false}) {
      if (document.getElementById(id)) return;
      const sheet = document.createElement('dialog');
      sheet.id = id;
      sheet.className = 'ss-sheet';
      sheet.innerHTML = sheetBody;
      const title = sheet.querySelector('h2');
      title.id = id + 'Title';
      sheet.setAttribute('aria-labelledby', title.id);
      sheet.querySelector('.ss-card strong').textContent = heading;
      sheet.querySelector('.ss-cover b').textContent = headline;
      sheet.querySelector('.ss-cover small').textContent = caption;
      sheet.querySelector('.ss-cover').append(art.cloneNode(true));
      const hint = sheet.querySelector('.ss-reward');
      hint.hidden = !reward;
      hint.textContent = reward || '';
      sheet.querySelector('.ss-cta').href = link;
      if (openCard) {
        const card = sheet.querySelector('.ss-card');
        card.href = link;
        card.setAttribute('aria-label', '模拟好友点开' + heading);
      }
      this.prepare(sheet, link);

      function show(view) {
        const menu = view === 'shareMenu', moments = view === 'shareMoments';
        sheet.dataset.view = view;
        title.textContent = menu ? '分享给好友' : moments ? '朋友圈预览' : '好友收到的卡片示例';
        sheet.querySelector('.ss-help').textContent = menu ? (openCard ? '点击卡片，体验好友收到的邀请' : '分享卡片预览') :
          moments ? '仅预览动态效果，不会实际发布' : '仅预览微信聊天效果，不会实际发送';
        sheet.scrollTop = 0;
        if (sheet.open) title.focus({preventScroll:true});
      }
      sheet.addEventListener('click', event => {
        const act = event.target.closest('[data-cl]')?.dataset.cl;
        if (act === 'shareClose' || event.target === sheet) sheet.close();
        if (act === 'shareCopy') this.copy(sheet);
        if (['shareWx','shareMoments','shareMenu'].includes(act)) show(act);
      });
      sheet.addEventListener('cancel', event => {
        if (sheet.dataset.view !== 'shareMenu') { event.preventDefault(); show('shareMenu'); }
      });
      sheet.addEventListener('close', () => sheet.remove(), {once:true});
      show('shareMenu');
      document.body.append(sheet);
      sheet.showModal();
    },

    prepare(sheet, link) {
      const row = sheet.querySelector('.share-row');
      if (!row.childElementCount) row.innerHTML = actions;
      const field = sheet.querySelector('.share-url');
      field.value = link;
      field.hidden = true;
      sheet.querySelector('.share-status').textContent = '';
    },
    async copy(sheet) {
      const field = sheet.querySelector('.share-url'), status = sheet.querySelector('.share-status');
      try {
        await navigator.clipboard.writeText(field.value);
        field.hidden = true;
        status.textContent = '链接已复制';
      } catch {
        field.hidden = false;
        field.focus();
        field.select();
        field.setSelectionRange(0, field.value.length);
        status.textContent = '请长按选中的链接复制';
      }
      status.scrollIntoView({block:'nearest'});
    }
  };
})(window);
