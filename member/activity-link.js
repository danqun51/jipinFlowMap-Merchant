/* 活动外链与签到链接共用扫码、原生分享及复制。 */
(function (root) {
  'use strict';

  const base = new URL('.', document.currentScript.src);
  let dialog;

  function open(id, opener, plan) {
    const activity = root.MemberCampaigns?.info(id);
    if (!activity || dialog?.open) return;
    const target = new URL(id==='sign'?'sign.html?invite=friend':activity.path, base);
    if(id==='presale'&&plan)target.searchParams.set('plan',plan);
    const url=target.href;
    const box = document.createElement('dialog');
    dialog = box;
    box.className = 'aq-pop';
    box.setAttribute('aria-labelledby', 'aqTitle');
    /* 12-07 重做成一张「活动海报」：上面活动主图 + 名称，中间二维码，下面两个大按钮；链接输入框藏起来只做复制兜底 */
    box.innerHTML = '<button type="button" class="aq-x" data-action="close" aria-label="关闭"></button>' +
      '<div class="aq-poster"><div class="aq-top"><span class="aq-art"><img class="aq-art-img" alt=""></span>' +
        '<div class="aq-head"><em>妮采会员中心 · ' + (id === 'sign' ? '邀请你签到' : '邀请你参加') + '</em><h2 id="aqTitle"></h2><small class="aq-cap"></small></div></div>' +
        '<div class="aq-qrbox"><img class="aq-qr" width="168" height="168" decoding="async" alt=""><p>长按识别二维码，或用微信扫一扫</p></div></div>' +
      '<label class="aq-link"><span>活动链接</span><input readonly></label>' +
      '<p class="aq-status" role="status"></p><div class="aq-buttons">' +
      (navigator.share ? '<button type="button" class="is-main" data-action="share">发送给好友</button>' : '') +
      '<button type="button"' + (navigator.share ? '' : ' class="is-main"') + ' data-action="copy">复制活动链接</button></div>';
    box.querySelector('h2').textContent = activity.name;
    box.querySelector('.aq-cap').textContent = activity.caption || '会员专享福利';
    box.querySelector('.aq-art-img').src = new URL('assets/draw/real/' + (activity.art || 'giftbox') + '.png', base).href;
    const qr = box.querySelector('.aq-qr');
    const matrix=root.qrcodegen.QrCode.encodeText(url,root.qrcodegen.QrCode.Ecc.MEDIUM);
    const canvas=document.createElement('canvas'),step=8;
    canvas.width=canvas.height=(matrix.size+8)*step;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#101820';
    for(let y=0;y<matrix.size;y++)for(let x=0;x<matrix.size;x++){
      if(matrix.getModule(x,y))ctx.fillRect((x+4)*step,(y+4)*step,step,step);
    }
    qr.src=canvas.toDataURL('image/png');
    qr.alt = activity.name + '活动二维码';
    const input = box.querySelector('input');
    input.value = url;
    box.addEventListener('click', async function (event) {
      if (event.target === box) { box.close(); return; }
      const action = event.target.closest('[data-action]')?.dataset.action;
      const status = box.querySelector('.aq-status');
      if (action === 'close') box.close();
      if (action === 'copy') {
        try {
          await navigator.clipboard.writeText(url);
          status.textContent = '链接已复制，可以粘贴发给好友。';
        } catch (err) {
          input.select();
          status.textContent = '请长按已选中的链接复制。';
        }
      }
      if (action === 'share') {
        try { await navigator.share({ title: activity.name, url: url }); }
        catch (err) { if (err.name !== 'AbortError') status.textContent = '可以复制链接发给好友。'; }
      }
    });
    box.addEventListener('close', function () {
      box.remove();
      opener?.focus({ preventScroll:true });
    }, { once:true });
    document.body.appendChild(box);
    box.showModal();
  }

  document.addEventListener('click', function (event) {
    const button = event.target.closest('[data-activity-code]');
    if (!button) return;
    event.preventDefault();
    open(button.dataset.activityCode, button);
  });
  root.ActivityLink = { open };
})(window);
