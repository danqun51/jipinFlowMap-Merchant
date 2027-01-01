/* ===== 页面跳转：lottery.html / claim.html ===== */
(function(){
  document.addEventListener('click', function(e){
    var el = e.target;
    while(el && el.nodeType === 1){
      if(el.getAttribute){
        if(el.getAttribute('data-claim')){ e.preventDefault(); location.href = 'gift.html'; return; }
        if(el.getAttribute('data-act') === 'lottery'){ e.preventDefault(); location.href = 'lottery.html'; return; }
      if(el.getAttribute('data-act') === 'sign'){ e.preventDefault(); location.href = 'sign.html'; return; }
      }
      el = el.parentNode;
    }
  });
})();
