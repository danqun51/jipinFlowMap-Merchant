(() => {
  if (window !== top || new URLSearchParams(location.search).has('themePreview')) return;
  if (!matchMedia('(max-width:759px), (pointer:coarse)').matches) return;
  const host = document.createElement('div');
  host.style.visibility = 'visible';
  document.body.appendChild(host);
  const root = host.attachShadow({mode:'open'});
  const groups = [
    ['会员身份','member',[['guest','游客'],['new','新客'],['senior','老客户'],['zombie','长期未活跃']]],
    ['领取状态','cond',[['login','未领取'],['drawn','待领取'],['ok','已领取'],['soldout','已领完'],['lost','未中奖']]],
    ['拆礼样式','style',[['box','立体礼盒'],['env','精致邀请函']]]
  ];
  root.innerHTML = `<style>
    :host{font:14px system-ui,sans-serif}
    button{font:inherit;cursor:pointer;color:inherit;border:0;background:none;min-height:43px;border-radius:12px}
    button:active{opacity:.78}
    #tab{position:fixed;z-index:335;right:0;top:37%;padding:10px 7px;writing-mode:vertical-rl;letter-spacing:2px;font-size:12px;color:#fff1ce;background:#421834ee;box-shadow:0 2px 12px #290c252b;border:1px solid #efd49c6b;border-right:0;border-radius:13px 0 0 13px}
    #tab:before{content:'⇄';writing-mode:horizontal-tb;display:inline-block;font-size:15px;letter-spacing:0;margin-bottom:5px}
    dialog{position:fixed;inset:auto 0 0;box-sizing:border-box;margin:0 auto;width:100%;max-width:480px;max-height:90vh;max-height:90dvh;overflow:auto;overscroll-behavior:contain;border:0;padding:12px 18px calc(18px + env(safe-area-inset-bottom));background:#fffafd;color:#402839;border-radius:24px 24px 0 0}
    dialog::backdrop{background:#1b081fb3}
    header{display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:19px}
    header button{width:43px;font-size:22px}
    h3{margin:12px 0 8px;font-size:14px}
    section{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
    section.cond{grid-template-columns:repeat(3,1fr)}
    section button{background:white;border:1px solid #ecdfe7}
    button[aria-pressed=true]{background:#fbeaf1;border-color:#bf6689;color:#952b58;font-weight:600}
    footer{display:flex;gap:10px;margin-top:20px}
    footer button{background:#f5ebf1;flex:1}
    footer button:last-child{background:#8f2b54;color:white;flex:1.4}
    p{margin:0;color:#846876;font-size:12px}
  </style>
  <button id="tab" aria-label="切换体验" aria-haspopup="dialog">切换体验</button>
  <dialog aria-label="切换体验"><header>切换体验<button aria-label="关闭">×</button></header>
  <p>切换身份将重新开始本次会员礼体验</p>
  ${groups.map(([title,key,items])=>'<h3>'+title+'</h3><section class="'+key+'">'+items.map(([v,label])=>'<button data-key="'+key+'" data-value="'+v+'">'+label+'</button>').join('')+'</section>').join('')}
  <footer><button data-key="reset">重置体验</button><button data-key="replay">重看拆礼开场</button></footer></dialog>`;
  const panel=root.querySelector('dialog');
  root.querySelector('#tab').onclick=()=>{
    const s=JSON.parse(localStorage.getItem('nicai_claim_v3')||'{}')||{};
    const current={member:!s.login?'guest':s.zombie?'zombie':s.memberYears>=3?'senior':'new',
      cond:s.claimed?'ok':s.cond==='none'?'login':s.cond||'login',style:localStorage.getItem('nicai_gift_style')||'box'};
    panel.querySelectorAll('[data-value]').forEach(b=>b.setAttribute('aria-pressed',String(current[b.dataset.key]===b.dataset.value)));
    panel.showModal();
  };
  panel.onclick=e=>{
    if(e.target===panel && e.clientY<panel.getBoundingClientRect().top) panel.close();
    const b=e.target.closest('button');
    if(!b)return;
    let {key:scene,value}=b.dataset;
    if(!scene){panel.close();return;}
    if(value==='guest'){scene='cond';value='logout';}
    if(value==='new'){scene='signedNew';}
    sessionStorage.setItem('gift-demo-command',JSON.stringify({scene,value}));
    location.replace('gift.html?v=m1215switch');
  };
})();
