/* 分享面板：发给好友 / 分享到朋友圈（生成海报）/ 保存二维码 —— 抽奖页右上「分享」、中奖详情「分享好友」共用
   MemberShare.open({ title, desc, img, qrTip?, qrTitle?, qrDesc? })   卡片与海报内容；qr* 不传时用抽奖文案
   MemberShare.QR                           示意二维码 SVG（店铺小程序码共用）
   MemberShare.toast(text)                  轻提示（复制、保存等共用）
   MemberShare.copy(text, tip)              复制到剪贴板并提示（旧版微信内置浏览器回退 execCommand） */
(function (root) {
  'use strict';

  const TAG = '[SHARE]';
  const QR = '<svg viewBox="0 0 21 21" shape-rendering="crispEdges"><path fill="#1F2430" d="M0 0h7v7H0zM14 0h7v7h-7zM0 14h7v7H0z"/><path fill="#fff" d="M1 1h5v5H1zM15 1h5v5h-5zM1 15h5v5H1z"/><path fill="#1F2430" d="M2 2h3v3H2zM16 2h3v3h-3zM2 16h3v3H2zM8 1h1v2H8zM10 2h2v1h-2zM9 4h3v1H9zM8 8h2v2H8zM11 8h3v1h-3zM15 9h2v2h-2zM18 8h2v1h-2zM8 11h1v3H8zM10 12h3v2h-3zM14 12h1v1h-1zM16 13h3v1h-3zM9 15h2v1H9zM12 15h1v3h-1zM14 16h2v2h-2zM17 16h1v1h-1zM19 17h1v3h-1zM9 18h2v2H9zM15 19h3v1h-3zM1 8h2v1H1zM4 9h2v2H4zM1 11h2v1H1z"/></svg>';
  const CHATS = [['文件传输助手', '#07C160'], ['妮采会员福利群', '#8B6FE0'], ['王莉', '#F2994A'], ['陈宇', '#56CCF2'], ['陈静', '#EB5757']];
  const ICON = {
    friend: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9.2 4C5.2 4 2 6.7 2 10c0 1.9 1 3.6 2.7 4.7L4 17l2.6-1.3c.8.2 1.7.4 2.6.4h.5a5.6 5.6 0 0 1-.2-1.5c0-3.3 3.1-6 7-6h.4C16.2 6 13 4 9.2 4zm7.3 6.1c-3.3 0-6 2.2-6 5s2.7 5 6 5c.7 0 1.4-.1 2-.3L20.6 21l-.6-2c1.3-.9 2.1-2.3 2.1-3.9 0-2.8-2.6-5-5.6-5z"/></svg>',
    moments: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3v6M21 12h-6M12 21v-6M3 12h6M5.6 5.6l4.3 4.3M18.4 5.6l-4.3 4.3M18.4 18.4l-4.3-4.3M5.6 18.4l4.3-4.3"/></svg>',
    qr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>'
  };

  function esc(text) { const d = document.createElement('div'); d.textContent = text == null ? '' : text; return d.innerHTML; }

  function toast(text) {
    const el = document.createElement('div');
    el.className = 'sh-toast';
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 1600);
  }

  function copy(text, tip) {
    const done = function () { toast(tip || '已复制'); console.log(TAG + ' ✓ copy:', text); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text); done(); });
    } else { legacyCopy(text); done(); }
  }

  function legacyCopy(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:-100px;opacity:0';
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    area.remove();
  }

  /* 弹层：点遮罩或 [data-close] 关闭 */
  function layer(cls, html) {
    const box = document.createElement('div');
    box.className = 'sh-mask ' + cls;
    box.innerHTML = html;
    box.addEventListener('click', function (event) { if (event.target === box || event.target.closest('[data-close]')) box.remove(); });
    document.body.appendChild(box);
    return box;
  }

  function cardHtml(c) {
    return '<div class="sh-card"><b>' + esc(c.title) + '</b><div><span>' + esc(c.desc) + '</span><img src="' + c.img + '" alt=""></div><small>妮采会员中心</small></div>';
  }

  function open(content) {
    console.log(TAG + ' ▶ open:', content.title);
    const box = layer('sh-bottom', '<div class="sh-panel"><h3>分享到</h3><div class="sh-opts">' +
      '<button type="button" data-k="friend"><i class="g">' + ICON.friend + '</i>微信好友</button>' +
      '<button type="button" data-k="moments"><i class="m">' + ICON.moments + '</i>朋友圈</button>' +
      '<button type="button" data-k="qr"><i class="q">' + ICON.qr + '</i>保存二维码</button>' +
      '</div><button type="button" class="sh-cancel" data-close>取消</button></div>');
    box.querySelectorAll('[data-k]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const k = btn.getAttribute('data-k');
        console.log(TAG + ' ⚙ pick:', k);
        box.remove();
        ({ friend: pickChat, moments: poster, qr: qrCard })[k](content);
      });
    });
  }

  /* 微信好友：选聊天 → 确认发送（仿微信转发） */
  function pickChat(content) {
    const box = layer('sh-bottom', '<div class="sh-panel sh-chats"><h3>选择一个聊天</h3>' +
      CHATS.map(function (c, i) { return '<button type="button" data-i="' + i + '"><i style="background:' + c[1] + '">' + c[0][0] + '</i>' + c[0] + '</button>'; }).join('') +
      '<button type="button" class="sh-cancel" data-close>取消</button></div>');
    box.querySelectorAll('[data-i]').forEach(function (btn) {
      btn.addEventListener('click', function () { box.remove(); confirmSend(CHATS[+btn.getAttribute('data-i')][0], content); });
    });
  }

  function confirmSend(name, content) {
    const box = layer('sh-center', '<div class="sh-dialog"><h4>发送给：' + esc(name) + '</h4>' + cardHtml(content) +
      '<input placeholder="给朋友留言"><div class="sh-btns"><button type="button" data-close>取消</button><button type="button" data-send>发送</button></div></div>');
    box.querySelector('[data-send]').addEventListener('click', function () {
      console.log(TAG + ' ✓ sent:', name);
      box.remove();
      toast('已发送');
    });
  }

  /* 朋友圈：生成海报，保存后去朋友圈发布 */
  function poster(content) {
    const box = layer('sh-center', '<div class="sh-poster-wrap"><div class="sh-poster"><p>妮采会员中心</p><h3>' + esc(content.title) + '</h3><span>' + esc(content.desc) + '</span>' +
      '<img src="' + content.img + '" alt=""><div class="sh-poster-qr"><div>' +
      (content.activity === 'lottery' ? '<img src="assets/activity-qr/lottery.png" alt="幸运抽奖活动二维码">' : QR) + '</div><small>' + (content.qrTip || '长按识别二维码<br>一起来抽奖') + '</small></div></div>' +
      '<button type="button" class="sh-main" data-save>保存海报</button><button type="button" class="sh-ghost" data-close>关闭</button></div>');
    box.querySelector('[data-save]').addEventListener('click', function () {
      console.log(TAG + ' ✓ poster saved');
      box.remove();
      toast('海报已保存，去朋友圈发布吧');
    });
  }

  function qrCard(content) {
    if (content.activity && root.ActivityLink) return root.ActivityLink.open(content.activity);
    const box = layer('sh-center', '<div class="sh-dialog sh-qr"><h4>' + esc(content.qrTitle || '活动二维码') + '</h4><p>' + esc(content.qrDesc || '好友扫码即可参与抽奖') + '</p><div class="sh-qr-img">' + QR + '</div>' +
      '<button type="button" class="sh-main" data-save>保存到相册</button><button type="button" class="sh-ghost" data-close>关闭</button></div>');
    box.querySelector('[data-save]').addEventListener('click', function () {
      console.log(TAG + ' ✓ qr saved');
      box.remove();
      toast('二维码已保存到相册');
    });
  }

  root.MemberShare = { open: open, toast: toast, copy: copy, QR: QR };
})(window);
