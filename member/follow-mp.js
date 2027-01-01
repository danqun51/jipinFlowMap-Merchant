/* 关注公众号（12-09 客户：所有活动流程一样，在「设置头像昵称」之后、「选择店员」之前弹出关注公众号）
   用在：特价 special.js、预售 presale.js、积分兑换 redeem.js、每月免费领取 claim.js、幸运抽奖 member-draw-flow.js
   用法：FollowMP.ask(next) —— 弹出关注卡，点「我已关注」或「暂不关注」后都继续 next()，不卡住流程
   微信网页里不能一键关注公众号，正式上线是「长按识别二维码关注」（或换成公众号的关注组件）；这里的二维码是演示图案
   12-09 客户：二维码要大，文字只是配角 —— 二维码做主角（第二版：收到约 144px；第三版：扫码框、底板、中间头像、公众号标签和主按钮都跟页面主题色走，点按钮直接进下一步不放动画，加扫码框四角和中间小头像，更精致），名称缩成顶上一行，说明只留一句
   自带样式（fmp-*），不依赖各活动页的样式表；按钮用微信绿，和位置 / 手机号授权弹窗同一种微信原生感 */
(function (root) {
  'use strict';
  const NAME = '妮采会员中心';
  let box = null;

  function css() {
    if (document.getElementById('fmpStyle')) return;
    const st = document.createElement('style');
    st.id = 'fmpStyle';
    st.textContent = [
      '.fmp{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:24px;font-family:"Noto Sans SC","PingFang SC",system-ui,sans-serif;-webkit-text-size-adjust:100%}',
      '.fmp-mask{position:absolute;inset:0;background:rgba(0,0,0,.55);animation:fmpFade .2s ease-out}',
      '.fmp-card{position:relative;width:min(320px,100%);box-sizing:border-box;padding:20px 20px 14px;border-radius:18px;background:#fff;color:#1f1f1f;text-align:center;box-shadow:0 24px 60px -20px rgba(0,0,0,.45);animation:fmpPop .32s cubic-bezier(.34,1.3,.64,1)}',
      '.fmp-x{position:absolute;right:10px;top:10px;width:30px;height:30px;padding:0;border:0;border-radius:50%;background:#f3f3f3;color:#888;font-size:18px;line-height:30px;cursor:pointer}',
      '.fmp-head{display:flex;align-items:center;justify-content:center;gap:8px;margin:0}',
      '.fmp-logo{flex:none;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--fmp-acc);color:#fff;font-size:14px;font-weight:700}',
      '.fmp-name{font-size:15px;font-weight:700}',
      '.fmp-name i{margin-left:6px;padding:0 6px;border-radius:4px;font-style:normal;font-size:10.5px;font-weight:500;line-height:18px;color:var(--fmp-acc);background:var(--fmp-soft);vertical-align:1px}',
      '.fmp-qr{position:relative;width:min(144px,44vw);aspect-ratio:1/1;margin:20px auto 0;padding:10px;box-sizing:border-box;border-radius:12px;background:#fff;box-shadow:0 0 0 7px var(--fmp-soft),0 0 0 8px var(--fmp-line)}',
      'button.fmp-qr{display:block;border:0;cursor:zoom-in;touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
      '.fmp.is-zoom{padding:12px;box-sizing:border-box}',
      '.fmp.is-zoom .fmp-card{width:min(416px,100%);padding:22px 16px 18px}',
      '.fmp.is-zoom .fmp-qr{cursor:zoom-out;width:min(100% - 12px,360px,100vh - 204px);padding:6%;margin:26px auto 22px}',
      '.fmp.is-zoom .fmp-qr b{width:18%;height:18%;margin:0;transform:translate(-50%,-50%);font-size:clamp(16px,5vw,22px)}',
      '.fmp.is-zoom .fmp-go,.fmp.is-zoom .fmp-skip,.fmp.is-zoom .fmp-tip small{display:none}',
      '.fmp.is-zoom .fmp-mask{cursor:zoom-out}',
      '.fmp-qr svg{display:block;width:100%;height:100%}',
      /* 扫码框四个角：微信绿细线 */
      '.fmp-qr::before,.fmp-qr::after,.fmp-qr i::before,.fmp-qr i::after{content:"";position:absolute;width:18px;height:18px;border:2.5px solid var(--fmp-acc)}',
      '.fmp-qr::before{left:-13px;top:-13px;border-right:0;border-bottom:0;border-top-left-radius:8px}',
      '.fmp-qr::after{right:-13px;top:-13px;border-left:0;border-bottom:0;border-top-right-radius:8px}',
      '.fmp-qr i::before{left:-13px;bottom:-13px;border-right:0;border-top:0;border-bottom-left-radius:8px}',
      '.fmp-qr i::after{right:-13px;bottom:-13px;border-left:0;border-top:0;border-bottom-right-radius:8px}',
      '.fmp-qr i{position:absolute;inset:0;pointer-events:none}',
      /* 中间小头像 */
      '.fmp-qr b{position:absolute;left:50%;top:50%;display:grid;place-items:center;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:7px;background:var(--fmp-acc);color:#fff;font-size:13px;font-weight:700;box-shadow:0 0 0 3px #fff}',
      '.fmp-tip{margin:16px 0 0;font-size:13px;color:#555}',
      '.fmp-tip small{display:block;margin-top:2px;font-size:11.5px;color:#aaa}',
      '.fmp-go{display:block;width:100%;height:46px;margin-top:14px;border:0;border-radius:10px;background:var(--fmp-acc);color:#fff;font:inherit;font-size:16px;font-weight:600;cursor:pointer}',
      '.fmp-go:active{filter:brightness(.9)}',
      '.fmp-skip{display:block;width:100%;margin-top:4px;padding:10px 0 2px;border:0;background:none;font:inherit;font-size:13px;color:#999;cursor:pointer}',
      '.fmp-done{padding:20px 0 12px}',
      '.fmp-done i{display:grid;place-items:center;width:52px;height:52px;margin:0 auto 10px;border-radius:50%;background:#07c160;color:#fff;font-style:normal;font-size:26px;animation:fmpPop .3s ease-out}',
      '.fmp-done b{font-size:16px}',
      '@keyframes fmpFade{from{opacity:0}}',
      '@keyframes fmpPop{from{opacity:0;transform:translateY(12px) scale(.96)}}',
      '@media (min-width:880px){#device > .fmp{position:absolute}}',
      '@media (prefers-reduced-motion:reduce){.fmp-mask,.fmp-card,.fmp-done i{animation:none}}'
    ].join('');
    document.head.appendChild(st);
  }

  /* 演示二维码图案（固定点阵，不是真实二维码） */
  function qr() {
    let seed = 20261209, cells = '';
    const rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const N = 29;
    const finder = function (x, y) { return '<rect x="' + x + '" y="' + y + '" width="7" height="7"/><rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" fill="#fff"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3"/>'; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const inF = (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
      const inLogo = x > 10 && x < 18 && y > 10 && y < 18;
      if (!inF && !inLogo && rnd() > .5) cells += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
    }
    return '<svg viewBox="0 0 ' + N + ' ' + N + '" shape-rendering="crispEdges" aria-hidden="true"><g fill="#111">' + cells + finder(0, 0) + finder(N - 7, 0) + finder(0, N - 7) + '</g></svg>';
  }

  function themeColor() {
    function v(el, name) { return el ? getComputedStyle(el).getPropertyValue(name).trim() : ''; }
    if (document.body.classList.contains('night')) return '#d9a75c';   // 会员礼莓紫夜主题：香槟金
    return v(document.querySelector('.sk-mist'), '--acc') || v(document.body, '--t-accent') ||
      v(document.body, '--brand-600') || '#b03f56';
  }

  function close() { if (box) { box.remove(); box = null; } }

  function ask(next) {
    const go = typeof next === 'function' ? next : function () {};
    if (box) close();
    css();
    box = document.createElement('div');
    box.className = 'fmp';
    const acc = themeColor();
    box.style.setProperty('--fmp-acc', acc);
    box.style.setProperty('--fmp-soft', 'color-mix(in srgb, ' + acc + ' 9%, #fff)');
    box.style.setProperty('--fmp-line', 'color-mix(in srgb, ' + acc + ' 22%, #fff)');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'fmpName');
    box.innerHTML = '<div class="fmp-mask"></div><div class="fmp-card">' +
      '<button type="button" class="fmp-x" data-fmp="skip" aria-label="关闭">×</button>' +
      '<p class="fmp-head"><span class="fmp-logo" aria-hidden="true">妮</span><span class="fmp-name" id="fmpName">' + NAME + '<i>公众号</i></span></p>' +
      '<button type="button" class="fmp-qr" data-fmp="zoom" aria-expanded="false" aria-label="放大公众号二维码">' + qr() + '<b aria-hidden="true">妮</b><i aria-hidden="true"></i></button>' +
      '<p class="fmp-tip"><span>点击放大 · 长按识别</span><small>活动、核销、到账第一时间提醒你</small></p>' +
      '<button type="button" class="fmp-go" data-fmp="ok">我已关注，继续</button>' +
      '<button type="button" class="fmp-skip" data-fmp="skip">暂不关注，继续下一步</button>' +
      '</div>';
    const qrButton = box.querySelector('.fmp-qr');
    const closeButton = box.querySelector('.fmp-x');
    function zoom(on) {
      box.classList.toggle('is-zoom',on);
      qrButton.setAttribute('aria-expanded',String(on));
      qrButton.setAttribute('aria-label',on?'缩小公众号二维码':'放大公众号二维码');
      closeButton.setAttribute('aria-label',on?'返回关注提示':'关闭');
      box.querySelector('.fmp-tip span').textContent=on?'再次点击缩小':'点击放大 · 长按识别';
      qrButton.focus({preventScroll:true});
    }
    box.addEventListener('keydown', function(e) {
      if (e.key==='Escape' && box.classList.contains('is-zoom')) {
        e.stopPropagation(); zoom(false);
      }
    });
    box.addEventListener('click', function (e) {
      if (box.classList.contains('is-zoom')) { e.stopPropagation(); zoom(false); return; }
      const t = e.target.closest('[data-fmp]');
      if (!t) return;
      e.stopPropagation();
      if (t.getAttribute('data-fmp') === 'zoom') { zoom(true); return; }
      if (t.getAttribute('data-fmp') === 'skip') { close(); go(); return; }
      /* 已关注：直接进下一步，不放「关注成功」动画（12-09 客户） */
      close(); go();
    });
    (document.getElementById('device') || document.body).appendChild(box);
    const first = box.querySelector('.fmp-go');
    if (first) setTimeout(function () { if (first.isConnected && !box.classList.contains("is-zoom")) first.focus({ preventScroll: true }); }, 60);
  }

  root.FollowMP = { ask: ask, close: close };
})(window);
