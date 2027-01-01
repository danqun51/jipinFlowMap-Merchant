(function(){
  try{
    var track = document.getElementById('bnTrack');
    var dots = document.getElementById('bnDots');
    var count = document.getElementById('bnCount');
    if(!track || !dots) return;
    var total = 3;
    var idx = 0;
    var timer = null;

    function paint(){
      track.style.transform = 'translateX(' + (-idx * 100) + '%)';
      var ds = dots.getElementsByTagName('i');
      for(var i = 0; i < ds.length; i++){
        ds[i].className = (i === idx ? 'on' : '');
      }
      if(count) count.textContent = (idx + 1) + ' / ' + total;
    }

    function go(n){
      idx = (n + total) % total;
      paint();
    }

    function start(){
      stop();
      timer = setInterval(function(){ go(idx + 1); }, 4200);
    }
    function stop(){
      if(timer){ clearInterval(timer); timer = null; }
    }

    var sx = 0, moved = false;
    track.addEventListener('touchstart', function(e){
      stop();
      sx = e.touches[0].clientX;
      moved = false;
    }, { passive:true });
    track.addEventListener('touchmove', function(e){
      if(Math.abs(e.touches[0].clientX - sx) > 8) moved = true;
    }, { passive:true });
    track.addEventListener('touchend', function(e){
      var dx = e.changedTouches[0].clientX - sx;
      if(dx < -36) go(idx + 1);
      else if(dx > 36) go(idx - 1);
      start();
    }, { passive:true });

    paint();
    start();

    var toastEl = document.getElementById('toast');
  var toastTimer = null;
  function showToast(msg){
    if(!toastEl) return;
    toastEl.textContent = msg;
    toastEl.className = 'toast on';
    if(toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toastEl.className = 'toast'; }, 1600);
  }

  document.addEventListener('click', function(e){
    var el = e.target;
    while(el && el !== document){
      if(el.tagName === 'A'){
        if(el.getAttribute('data-act') === 'lottery'){ return; }
        if(el.getAttribute('data-claim')){ return; }
        if(el.getAttribute('href') === 'javascript:;'){
          e.preventDefault();
          showToast('该页面尚未制作');
          return;
        }
      }
      el = el.parentNode;
    }
  });

  var moreBtn = document.getElementById('moreBtn');
    var moreMask = document.getElementById('moreMask');
    var moreClose = document.getElementById('moreClose');
    if(moreBtn && moreMask){
      moreBtn.addEventListener('click', function(){ moreMask.className = 'more-mask on'; });
    }
    if(moreClose && moreMask){
      moreClose.addEventListener('click', function(){ moreMask.className = 'more-mask'; });
    }
    if(moreMask){
      moreMask.addEventListener('click', function(e){
        if(e.target === moreMask) moreMask.className = 'more-mask';
      });
    }
  }catch(err){
    console.error('[home]', err);
  }
})();
