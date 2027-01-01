(function(){
  try{
    var CARD_SVG_BLUE = '<svg viewBox="0 0 64 76" aria-hidden="true" focusable="false"><defs><linearGradient id="tA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0fbfd"/><stop offset=".48" stop-color="#a9dcea"/><stop offset="1" stop-color="#74bdd4"/></linearGradient><linearGradient id="cA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3f2f7"/><stop offset="1" stop-color="#bcdae5"/></linearGradient></defs><rect x="21" y="6" width="22" height="8" rx="3" fill="url(#cA)"/><path d="M18 15h28a6 6 0 0 1 6 6v46a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6V21a6 6 0 0 1 6-6z" fill="url(#tA)"/><rect x="16" y="27" width="32" height="30" rx="3" fill="#fff" opacity=".92"/><text x="32" y="40" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="6.4" letter-spacing="1.4" fill="#2f7c90">NICAI</text><path d="M21 45h22" stroke="#cfe7ee" stroke-width="1.4" stroke-linecap="round"/><path d="M24 50h16" stroke="#dcecf1" stroke-width="1.4" stroke-linecap="round"/></svg>';

    var CARD_SVG_GREEN = '<svg viewBox="0 0 64 76" aria-hidden="true" focusable="false"><defs><linearGradient id="bB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4fbe9"/><stop offset=".5" stop-color="#c7dd9a"/><stop offset="1" stop-color="#9dbf68"/></linearGradient><linearGradient id="btB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef8e2"/><stop offset="1" stop-color="#b3d27f"/></linearGradient></defs><rect x="8" y="24" width="34" height="44" rx="4" fill="url(#bB)"/><rect x="8" y="24" width="34" height="9" rx="4" fill="#fff" opacity=".55"/><text x="25" y="45" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="6" letter-spacing="1.2" fill="#5c7f38">NICAI</text><path d="M14 51h22" stroke="#dcecc2" stroke-width="1.4" stroke-linecap="round"/><rect x="38" y="14" width="7" height="6" rx="2" fill="#cfe3ae"/><path d="M36 20h11a4 4 0 0 1 4 4v36a4 4 0 0 1-4 4H36a4 4 0 0 1-4-4V24a4 4 0 0 1 4-4z" fill="url(#btB)"/><rect x="35" y="31" width="14" height="20" rx="2.5" fill="#fff" opacity=".9"/><text x="42" y="42" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="4.4" letter-spacing=".8" fill="#63873c">NICAI</text></svg>';
    var PROD_IMG = {
      1:'data:image/jpeg;base64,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',
      2:'data:image/jpeg;base64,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',
      3:'data:image/jpeg;base64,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',
      4:'data:image/jpeg;base64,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',
      5:'data:image/jpeg;base64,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',
      6:'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCADIAMgDASIAAhEBAxEB/8QAHQABAAIDAQEBAQAAAAAAAAAAAAEGAgMEBwUICf/EAEUQAAIBAwEEBgcCCgkFAAAAAAABAgMEEQUGEiExBzJBUXGREyJSYXKBsRTCFSMkMzRCc5Kh0RY2U1RiY6Kys4KDk8HD/8QAGQEBAAMBAQAAAAAAAAAAAAAAAAECAwQF/8QAJREBAAIBAwQBBQEAAAAAAAAAAAECAxESIQQxQVEiE2FxweHw/9oADAMBAAIRAxEAPwD+qYAAAAAAQBIBEpRinKTSS5tgSDneoWMete0F41I/zM6d1bVXilcUpt+zNMDaCMgCQAABAyu8CQQMoCQAAAAAAAAAAAAAAADXKpCGXKSRsKdtNY7UXWoQtdGt4yotOUq1Wpuwjl8sc2VtbbHENcOOuS2lp0Wa8vJUbKvXtownVp05SgpyxFyxwzjikVvTdkIanL8JbS6tW1W4b6iqONvTfdCmuCXjl97Z82/2U1qz0utqOra+6sqMMuhQp4g+OMNvi+fcZ2ezVlb7PV61jVuqVSNZTX458W3FdhXdeOdG30sMzti/Mz6deo6VolhOSp2kYR9lUo/VlL1faPZywrOlLTpZzjMIKL80btsNO2l0ikq+la7dbsqe9KnVl6SOfdvZwecaVdattHrllp2pyox+03cbedSNFZWc8cZXcYWzXidNHpY+gxTj36xMR+XquyO019T1ahGyvrm70uvWhbV7a6e9O2nNZhOnPm454OL8VjHH1Jpnmdpszb7N3NlGjc1K8rm8tZTnKKiuEklhLl5npnidNZmY5eNk27vh2E8jBHFPsJLM0PiyCcNjAE80RyJb7gnkCMkp5I5LkEBkAAAAAAAAAAAAAAEAfJ2seNnb79mv9yOWwpr8CVYd84/VHTtd/V29+GP+5GFpTjLRrqEo5TjP6ET2WpOlol8fbKgpWe7u5l6Plg8g0G2dLanTXKDTWqU+zxPTtq9nNM/AVJQtVGW6/WTefM886PdPo2+2VpCUd/Eqzjv+thpcHx7Uc1td0Pbx2rXBbSffj+vVtbilX0uXdcUP+RFw7So69wnp0scrih/yItvazph4cpBIJQjHvZHbxMjHxAkcCG+JAGQIXIkCQAAAAAAAAAAAAAAAfH2ty9nrtLtUF/riRp8oz0yvTjLLmpJL3tG/X7ehe6dKxuHUVOvOMW4S3ZcHvcH8jKwt6VvQfopVEl3tPJDStPjul8naChO50uFCnHMkmmspHm+h6RfaJtTaahfW7haxnU36qknuqSwm1nJftbvLWlKcp0py78VMHl21m0mlUIzUtPqz7vyiSMLzzq9fBjtak09/729J1fU9Lvo2kLLUbevUp16DcITW8l6WPZzLuj8mT2vjb/Z9Vt7Tdla1oTS332ST58+w/V9vVVehTrrgqkFPHismmO255/VdNPTzH3bQQSaOQMeZP0HyAYGESQASJIJAAAAAAAAAAAAAAAAA4dUTaoJf2n/pmdvHFCSJvaE7lQp06zpTi95S3VLh3YZjG0u4x3ft7/8AFEr5bReNkVU/aSm26mGeLbaUJetnKw2e/wCraN6feVTU6sX2uNCm/qecbTbI6fUU3X1W9l4W1ErMTPh24+qpXy8YrW8lodZ4fBJ5+Z+xtGe9pFjN/rW1J/6EfmHVNChQoToUb2vUovClGdvTTa8Vy7j9KbJajbats1pt9ZxcaU7eCUW8uO6t1pvtw0KRMT2Y9VnrmiNJ17/p9dAkhmjiBxGCQIHMdoQEgAAAAAAAAAAAAAAAAADXTak5T9+PIzbws9xptepLPtS+psq8aUvAD4+pVorLb5lF1+tTe96xbNVT3WnzPP8AaKPCT9wHxY0qN9KpS4NuLXz7GX7oZvpS0q/0ib4WdwqkF3Rmsteafmed6TB+nb5cy79Di/L9aa7qK/jIgepAAkAABAXAkAAAAAAAAAAAAAAAAAAABptcbkvjl9TOr+bl4GFt1ZfE/qbKizTkvcBW9UWVn3cCgbRQ63HB6Dqa9QoW0EU975gVzS44qvj3l16Hli91rP8Ak/WRTdLilWePeXbohileaz/2vvFYHpYALAAAAAAAAAAAAAAAAAAAAAAAADTbdWXxP6myp1JeBrturL439TZU6j8AK7qj9VoouurO8vcy9amlh8MlI1tLjwEiuacsVW/ey69ES/KtZf7L7xTrCOKsvEuPRH+k6x40vvFYS9JABZAAAAAAAAAAAAAAAAAAAAAAAADVbr1ZfE/qZ1OpLwMaCxGXxMyqdSXgBXtS4xfcUnW1xlxLtqXL5FJ11PLfYRI+DZr8Y/Flx6JYqNxq+O10vvFPtE/SS8WXPopjivq773S+8RA9DABYAAAAAAAAAAAAAAAAAAAAAAAx3kuYCCwn72RU6jMo8iKnUYFe1BerxKZrPFtF21NZiym6vHGeJEiv0YYqcFgunRbDdlqTa4ycH9SnQ/OcEXTo4bjUv/CH1ZEC9g1+k5E+k7kWGYMVNNZI3wMwa3VS54Ri7hIDcDQq67WZKtFySTXEDaAAAAAAAAAAAAAGpwbb8TaQASwkiJ9VnHeVtXozc7K0t7mlheq6zpzz800/NHFU1jXIxe9svdP4K1GX30RqmKyx1BZTyin6xHrdyPsahq+tyTUdkdWl8NOm/wD6FS1W92nq7yp7BbQVc+xSoR/jKsiN0J2y495KbSLR0fahb291qKr1YwShTabeO1nnl6+k/Eo6P0S6hVm+Ur3V7K3ivHFSb/gcmgdHvTVrdSvcbQ6XoOmym16Olb6nKqox7pNRWXntxgrFueE7Pb36pr2lU1l3dP8AeRx1drtGpvDvKf7yPL6XQttnU/SNZsKffuznL+R10+gzUXh3e0Oe/ch/Nl9ZV0X2W2ukfq3cP3jTPbbTk/VuYv5lXo9ClrSadTU688f4sH0qPRXptJYdWpL5scofTe2VjLlWT+Zj/Sq3n1ZI10ej7TqPGLkzrhsjZUnwXIkRT1+FTk+fcd1nqSq16cFn1ppfxMKWgWtLlE7bbTqNKrCUUsqSYH1wAAAAAAAAAAAAA5qlTEmsvng6TFwi+cV5AYU5erxZlUfAySS5JDC7kB86tU9Z8sHDXqLOcJn3nTpvnCPkYuhQfOjB/wDSgKzKqlnjg7dLqNZeeZ9j7Nbf3el+4jKNGjDq0oLwigOZVGw5vHPkdW5D2F5Dcj7K8gOSVQj0nvOzch7EfIbkPYj5Ace/w58DFzy2so7tyHsLyG5D2I+QHEnnhwNlPrxw+3J07kPYj5EqMVySAkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf//Z'
    };

    var ICON_SHARE = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="17.5" cy="6" r="2.6"/><circle cx="6.5" cy="12" r="2.6"/><circle cx="17.5" cy="18" r="2.6"/><path d="M8.8 10.7l6.4-3.4M8.8 13.3l6.4 3.4"/></svg>';
    var ICON_CLOCK = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.4V12l3.2 1.9"/></svg>';
    var ICON_NAV = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s6.5-5.8 6.5-10.5A6.5 6.5 0 0 0 5.5 10.5C5.5 15.2 12 21 12 21z"/><circle cx="12" cy="10.3" r="2.3"/></svg>';
    var ICON_CHEV = '<svg class="chev" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

    var INITIAL = [
      {
        id:1, name:'水循环手霜', origin:38, tone:'blue', state:'audited',
        campaign:'妮采十周年感恩回馈抽奖活动',
        code:'NC2611170001', points:2, claimTimes:1, commission:'2.00', quota:6,
        orderTime:'2026-11-17 16:54:11', claimStart:'2026-11-18', claimEnd:'2026-11-30',
        desc:'水循环系列护理单品，60g 便携装，主打补水锁水。',
        store:'妮采专柜 · 万象城店', addr:'杭州市江干区富春路 701 号 万象城 2F', contact:'王莉 · 店长', phone:'0571-8888 8888',
        auditor:'李静 · 审核专员', server:'王莉 · 店长',
        auditTime:'2026-11-17 17:08:32', claimedAt:'2026-11-20 15:22', auditDue:'2026-11-19 23:59'
      },
      {
        id:2, name:'水循环修复套', origin:158, tone:'green', state:'review',
        campaign:'妮采十周年感恩回馈抽奖活动',
        code:'NC2611170002', points:2, claimTimes:0, commission:'8.00', quota:6,
        orderTime:'2026-11-17 16:51:46', claimStart:'2026-12-05', claimEnd:'2026-12-08',
        desc:'水循环系列护理套装，内含两款日常护理产品。',
        store:'妮采专柜 · 万象城店', addr:'杭州市江干区富春路 701 号 万象城 2F', contact:'王莉 · 店长', phone:'0571-8888 8888',
        auditor:'', server:'王莉 · 店长',
        auditTime:'', claimedAt:'', auditDue:'2026-12-02 23:59'
      },
      {
        id:3, name:'水循环精华水', origin:129, tone:'blue', state:'audited',
        campaign:'双十一会员日专场抽奖',
        code:'NC2611110003', points:2, claimTimes:1, commission:'6.50', quota:20,
        orderTime:'2026-11-11 20:18:03', claimStart:'2026-11-12', claimEnd:'2026-11-18',
        desc:'水循环系列爽肤水，150ml，适合日常湿敷补水。',
        store:'妮采专柜 · 万象城店', addr:'杭州市江干区富春路 701 号 万象城 2F', contact:'王莉 · 店长', phone:'0571-8888 8888',
        auditor:'李静 · 审核专员', server:'王莉 · 店长',
        auditTime:'2026-11-11 21:02:17', claimedAt:'2026-11-12 14:06', auditDue:'2026-11-13 23:59'
      },
      {
        id:4, name:'氨基酸洁面乳', origin:68, tone:'green', state:'audited',
        campaign:'门店焕新开业抽奖',
        code:'NC2611250004', points:2, claimTimes:1, commission:'3.40', quota:30,
        orderTime:'2026-11-25 10:32:58', claimStart:'2026-11-26', claimEnd:'2026-11-30',
        desc:'氨基酸表活温和洁面，100g，泡沫细腻不紧绷。',
        store:'妮采专柜 · 湖滨银泰店', addr:'杭州市上城区延安路 98 号 湖滨银泰 in77 C 区 3F', contact:'陈静 · 店长', phone:'0571-8666 6666',
        auditor:'周敏 · 审核专员', server:'陈静 · 店长',
        auditTime:'2026-11-25 11:20:41', claimedAt:'2026-11-27 10:35', auditDue:'2026-11-27 23:59'
      },
      {
        id:5, name:'水循环面霜体验装', origin:29, tone:'blue', state:'dead',
        campaign:'新品体验官招募',
        code:'NC2611050005', points:2, claimTimes:0, commission:'1.50', quota:50,
        orderTime:'2026-11-05 09:12:37', claimStart:'2026-11-06', claimEnd:'2026-11-08',
        desc:'水循环面霜试用装，10ml 便携小样，出差旅行可用。',
        store:'妮采专柜 · 万象城店', addr:'杭州市江干区富春路 701 号 万象城 2F', contact:'王莉 · 店长', phone:'0571-8888 8888',
        auditor:'李静 · 审核专员', server:'王莉 · 店长',
        auditTime:'2026-11-05 10:15:09', claimedAt:'',
        reason:'超期未领取', failAt:'2026-11-08 23:59', auditDue:'2026-11-07 23:59'
      },
      {
        id:6, name:'水循环洁面慕斯', origin:89, tone:'green', state:'rejected',
        campaign:'新品体验官招募',
        code:'NC2611080006', points:2, claimTimes:0, commission:'2.60', quota:40,
        orderTime:'2026-11-08 14:20:36', claimStart:'2026-11-09', claimEnd:'2026-11-13',
        desc:'水循环系列洁面慕斯，150ml，绵密泡沫温和清洁。',
        store:'妮采专柜 · 湖滨银泰店', addr:'杭州市上城区延安路 98 号 湖滨银泰 in77 C 区 3F', contact:'陈静 · 店长', phone:'0571-8666 6666',
        auditor:'周敏 · 审核专员', server:'陈静 · 店长',
        auditTime:'2026-11-08 15:02:11', claimedAt:'',
        reason:'审核未通过', failAt:'2026-11-08 15:02:11', auditDue:'2026-11-10 23:59'
      }
    ];

    var records = INITIAL.map(function(r){ return Object.assign({}, r); });

    var list = document.getElementById('list');
    var empty = document.getElementById('empty');
    var input = document.getElementById('q');
    var clearBtn = document.getElementById('clearBtn');
    var toastEl = document.getElementById('toast');
    var activeFilter = 'all';
    var filterDate = '';
    var filterMode = 'day';
    var datePick = document.getElementById('datePick');
    var dateDlg = document.getElementById('dateDlg');
    var pkYear = document.getElementById('pkYear');
    var pkMonth = document.getElementById('pkMonth');
    var pkDay = document.getElementById('pkDay');
    var pkOk = document.getElementById('pkOk');
    var dateText = document.getElementById('dateText');
    var dateClear = document.getElementById('dateClear');
    var orderCount = document.getElementById('orderCount');
    var toastTimer = null;

    function showToast(msg){
      if(!toastEl) return;
      toastEl.textContent = msg;
      toastEl.setAttribute('data-show','1');
      if(toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function(){ toastEl.removeAttribute('data-show'); }, 2100);
    }

    var ICON_CHEV_RIGHT = '<svg class="chev" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

    var ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M15 9V6.5A2.5 2.5 0 0 0 12.5 4H6.5A2.5 2.5 0 0 0 4 6.5v6A2.5 2.5 0 0 0 6.5 15H9"/></svg>';

    var CHIP_SVG = {
      review:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.3"/><path d="M12 7.8V12l2.9 1.8"/></svg>',
      audited: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.3"/><path d="M8.5 12.3l2.4 2.3 4.6-5"/></svg>',
      dead:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.3"/><path d="M9.2 9.2l5.6 5.6"/></svg>',
      rejected:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.3"/><path d="M8.8 12h6.4"/></svg>'
    };

    function chipOf(state){
      var map = {
        review:  ['review', '待核销'],
        audited: ['audited', '已审核'],
        dead:    ['dead', '已失效'],
        rejected:['rejected', '已拒绝']
      };
      var m = map[state] || map.dead;
      return '<span class="chip ' + m[0] + '">' + (CHIP_SVG[m[0]] || '') + m[1] + '</span>';
    }

    function dayOf(t){
      if(!t) return '';
      return String(t).split(' ')[0];
    }

    function claimTimeOf(r){
      if(r.state === 'audited'){
        if(r.claimedAt) return r.claimedAt + '<span class="tag-done">已领取</span>';
        return '<span class="muted">待领取</span>';
      }
      if(r.state === 'review'){
        if(r.claimStart && r.claimEnd) return r.claimStart + '<span class="to">至</span>' + r.claimEnd;
        return '<span class="muted">审核通过后领取</span>';
      }
      return '<span class="muted">' + (r.reason || (r.state === 'rejected' ? '审核未通过' : '超期未领取')) + '</span>';
    }

    function actionsOf(r){
      return '<div class="actions"><div class="act-row">' +
        '<button class="btn btn-share" type="button" data-action="share" data-id="' + r.id + '">' + ICON_SHARE + '分享好友</button>' +
        '<button class="btn btn-nav" type="button" data-action="nav" data-id="' + r.id + '">' + ICON_NAV + '导航到店</button>' +
      '</div></div>';
    }

    function dueLeftOf(r){
      if(!r.auditDue){ return ''; }
      var t = new Date(String(r.auditDue).replace(/-/g, '/')).getTime();
      if(!t){ return ''; }
      var d = Math.ceil((t - Date.now()) / 86400000);
      if(d < 0){ return ''; }
      return d === 0 ? '今日截止' : '还剩 ' + d + ' 天';
    }

    function dueTipOf(r){
      if(r.state !== 'review' || !r.auditDue){ return ''; }
      var left = dueLeftOf(r);
      return '<p class="due-tip">' + ICON_CLOCK + '<span>审核截止 ' + r.auditDue + '</span>' +
        (left ? '<span class="left">' + left + '</span>' : '') + '</p>';
    }

    function cardTpl(r){
      var cls = 'card';
      var thumb = PROD_IMG[r.id]
        ? '<div class="thumb thumb-img" style="background-image:url(&quot;' + PROD_IMG[r.id] + '&quot;)" aria-hidden="true"></div>'
        : (r.tone === 'green'
            ? '<div class="thumb green" aria-hidden="true">' + CARD_SVG_GREEN + '</div>'
            : '<div class="thumb" aria-hidden="true">' + CARD_SVG_BLUE + '</div>');

      return '<article class="' + cls + '" data-state="' + r.state + '" data-id="' + r.id + '">' +
        '<div class="card-head">' +
          '<button class="head-code" type="button" data-copy="' + r.code + '"><span class="k">编码</span><span class="v">' + r.code + '</span>' + ICON_COPY + '</button>' +
          chipOf(r.state) +
        '</div>' +
        '<div class="c-block c-prod">' +
          '<div class="product">' + thumb +
            '<div class="pinfo">' +
              '<h3 class="pname">' + r.name + '</h3>' +
              '<p class="prices"><span class="origin">¥' + r.origin.toFixed(2) + '</span><span class="free">¥0.00</span></p>' +
            '</div>' +
            '<button class="prod-more" type="button" data-action="detail" data-id="' + r.id + '">更多详情' + ICON_CHEV + '</button>' +
          '</div>' +
          '<p class="pdesc">' + r.desc + '</p>' +
        '</div>' +
        dueTipOf(r) +
        '<dl class="data-row">' +
          '<div class="data-item"><dt>本次积分</dt><dd>' + r.points + '</dd></div>' +
          '<div class="data-item"><dt>领取次数</dt><dd>' + r.claimTimes + '</dd></div>' +
        '</dl>' +
        '<div class="info-list">' +
          '<p class="info-line"><span class="k">活动名称</span><span class="v">' + r.campaign + '</span></p>' +
          '<p class="info-line"><span class="k">下单时间</span><span class="v">' + r.orderTime + '</span></p>' +
          '<p class="info-line"><span class="k">领取时间</span><span class="v">' + claimTimeOf(r) + '</span></p>' +
        '</div>' +
        actionsOf(r) +
      '</article>';
    }

    function timelineOf(r){
      var n2 = 'now';
      var p2 = '未审核';
      var t2 = '预计 24 小时内出结果';

      if(r.state === 'audited'){
        n2 = 'done';
        p2 = '审核通过';
        t2 = r.auditTime || '—';
      }else if(r.state === 'dead' || r.state === 'rejected'){
        n2 = 'fail';
        p2 = (r.state === 'rejected') ? '已拒绝' : '已失效';
        t2 = r.failAt ? (r.failAt + (r.reason ? ' · ' + r.reason : '')) : (r.reason || '流程终止');
      }

      return '<div class="audit">' +
        '<p class="audit-title">审核进度</p>' +
        '<ol class="audit-track">' +
          '<li class="audit-node done"><p>提交申请</p><time>' + r.orderTime + '</time></li>' +
          '<li class="audit-node ' + n2 + '"><p>' + p2 + '</p><time>' + t2 + '</time></li>' +
        '</ol>' +
      '</div>';
    }

    function detailTpl(r){
      var thumb = PROD_IMG[r.id]
        ? '<div class="thumb thumb-img" style="background-image:url(&quot;' + PROD_IMG[r.id] + '&quot;)" aria-hidden="true"></div>'
        : (r.tone === 'green'
            ? '<div class="thumb green" aria-hidden="true">' + CARD_SVG_GREEN + '</div>'
            : '<div class="thumb" aria-hidden="true">' + CARD_SVG_BLUE + '</div>');

      return '<section class="d-sec d-hero">' +
          '<div class="d-head">' +
            '<button class="head-code" type="button" data-copy="' + r.code + '"><span class="k">编码</span><span class="v">' + r.code + '</span>' + ICON_COPY + '</button>' +
            chipOf(r.state) +
          '</div>' +
          '<div class="c-block c-prod">' +
            '<div class="product">' + thumb +
              '<div class="pinfo">' +
                '<h3 class="pname">' + r.name + '</h3>' +
                '<p class="prices"><span class="origin">¥' + r.origin.toFixed(2) + '</span><span class="free">¥0.00</span></p>' +
              '</div>' +
            '</div>' +
            '<p class="pdesc">' + r.desc + '</p>' +
          '</div>' +
          dueTipOf(r) +
          '<dl class="data-row">' +
            '<div class="data-item"><dt>本次积分</dt><dd>' + r.points + '</dd></div>' +
            '<div class="data-item"><dt>领取次数</dt><dd>' + r.claimTimes + '</dd></div>' +
          '</dl>' +
        '</section>' +
        '<section class="d-sec d-sec-oi">' +
          '<h3 class="sec-t">订单信息</h3>' +

          '<div class="oi-card">' +
            '<p class="oi-line"><span class="k">审核人</span><span class="v' + (r.auditor ? '' : ' wait') + '">' + (r.auditor || (r.state === 'review' ? '待分配' : '—')) + '</span></p>' +
            '<p class="oi-line"><span class="k">服务人员</span><span class="v">' + (r.server || r.contact || '—') + '</span></p>' +
          '</div>' +

          '<div class="oi-card">' +
            '<p class="oi-line"><span class="k">活动名称</span><span class="v">' + r.campaign + '</span></p>' +
            '<p class="oi-line"><span class="k">下单时间</span><span class="v">' + r.orderTime + '</span></p>' +
            '<p class="oi-line"><span class="k">领取时间</span><span class="v">' + claimTimeOf(r) + '</span></p>' +
          '</div>' +

          '<div class="oi-card">' +
            '<p class="oi-line"><span class="k">领奖门店</span><span class="v">' + r.store + '</span></p>' +
            '<p class="oi-line"><span class="k">店铺地址</span><span class="v">' + (r.addr || '—') + '</span></p>' +
            '<p class="oi-line"><span class="k">联系人</span><span class="v">' + (r.contact || '—') + '</span></p>' +
            '<p class="oi-line"><span class="k">联系电话</span><span class="v">' + (r.phone || '—') + '</span></p>' +
          '</div>' +
        '</section>' +
        '<section class="d-sec d-sec-act">' +
          actionsOf(r) +
        '</section>' +
        '<p class="d-note">奖品须在系统提示的领取日当天到店领取，逾期视为弃奖；领取人须为 18–55 周岁女性。到店后向店员出示编码即可核销。</p>';
    }

    function openDetail(rec){
      var page = document.getElementById('detailPage');
      var body = document.getElementById('detailBody');
      if(!page || !body || !rec) return;
      body.innerHTML = detailTpl(rec);
      body.scrollTop = 0;
      page.setAttribute('data-show','1');
      page.setAttribute('aria-hidden','false');
      document.body.style.overflow = 'hidden';
    }

    function closeDetail(){
      var page = document.getElementById('detailPage');
      if(!page) return;
      page.removeAttribute('data-show');
      page.setAttribute('aria-hidden','true');
      document.body.style.overflow = '';
    }

    function counts(){
      var c = { all:records.length, review:0, audited:0, dead:0 };
      records.forEach(function(r){ c[r.state] = (c[r.state] || 0) + 1; });
      return c;
    }

    function render(){
      var kw = (input && input.value ? input.value : '').trim().toLowerCase();
      var groups = [];
      var index = {};
      var shown = 0;

      records.forEach(function(r){
        var stateOk = activeFilter === 'all' || r.state === activeFilter;
        var kwOk = !kw || (r.name + ' ' + r.campaign + ' ' + r.code).toLowerCase().indexOf(kw) !== -1;
        var dateOk = true;
        if(filterDate){
          var od = String(r.orderTime || '').split(' ')[0];
          if(filterMode === 'year'){ dateOk = od.slice(0, 4) === filterDate; }
          else if(filterMode === 'month'){ dateOk = od.slice(0, 7) === filterDate; }
          else{ dateOk = od === filterDate; }
        }
        if(!stateOk || !kwOk || !dateOk) return;
        var g = index[r.campaign];
        if(!g){
          g = { name:r.campaign, items:[] };
          index[r.campaign] = g;
          groups.push(g);
        }
        g.items.push(r);
        shown++;
      });

      groups.forEach(function(g){
        g.items.sort(function(a,b){ return a.orderTime < b.orderTime ? 1 : (a.orderTime > b.orderTime ? -1 : 0); });
      });
      groups.sort(function(a,b){ return a.items[0].orderTime < b.items[0].orderTime ? 1 : -1; });

      var html = '';
      groups.forEach(function(g){
        html += '<section class="group">' +
          '<div class="group-cards">' + g.items.map(cardTpl).join('') + '</div>' +
        '</section>';
      });

      if(list){
        list.innerHTML = html;
        if(shown === 0){ list.setAttribute('data-empty','1'); }
        else{ list.removeAttribute('data-empty'); }
      }
      if(empty){
        if(shown === 0){ empty.setAttribute('data-show','1'); }
        else{ empty.removeAttribute('data-show'); }
      }

      if(clearBtn){
        if(kw){ clearBtn.setAttribute('data-show','1'); }
        else{ clearBtn.removeAttribute('data-show'); }
      }

      if(orderCount){ orderCount.textContent = shown; }
    }

    function find(id){
      for(var i=0;i<records.length;i++){
        if(String(records[i].id) === String(id)) return records[i];
      }
      return null;
    }

    /* ---------- 事件委托 ---------- */
    document.addEventListener('keydown', function(ev){
      if(ev.key === 'Escape'){ closeDetail(); }
    });

    document.addEventListener('click', function(ev){
      var tab = ev.target.closest('.tab');
      if(tab){
        activeFilter = tab.getAttribute('data-filter');
        Array.prototype.slice.call(document.querySelectorAll('.tab')).forEach(function(t){
          t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
        });
        render();
        return;
      }

      var copyBtn = ev.target.closest('[data-copy]');
      if(copyBtn){
        var code = copyBtn.getAttribute('data-copy');
        copyCode(code, copyBtn);
        return;
      }

      /* 整卡点击进入详情：按钮、复制编码等交互元素除外 */
      var cardEl = ev.target.closest('.card');
      if(cardEl && !ev.target.closest('button, [data-action], [data-copy]')){
        var recC = find(cardEl.getAttribute('data-id'));
        if(recC){ openDetail(recC); }
        return;
      }

      var btn = ev.target.closest('[data-action]');
      if(!btn) return;
      var action = btn.getAttribute('data-action');
      var rec = find(btn.getAttribute('data-id'));

      if(action === 'nav'){
        openStore(rec);
      }else if(action === 'share'){
        doShare(rec);
      }else if(action === 'detail'){
        openDetail(rec);
      }else if(action === 'closeDetail'){
        closeDetail();
      }else if(action === 'back'){
        if(typeof window.closeLottery === 'function'){
          window.closeLottery();
          return;
        }
        location.href = 'index.html';
      }else if(action === 'rule'){
        if(rulesDlg && rulesDlg.showModal){ rulesDlg.showModal(); }
      }
    });

    function copyCode(code, btn){
      var done = function(){
        showToast('编码已复制');
      };
      try{
        if(navigator.clipboard && navigator.clipboard.writeText){
          navigator.clipboard.writeText(code).then(done).catch(function(){ fallbackCopy(code, done); });
          return;
        }
      }catch(e){}
      fallbackCopy(code, done);
    }

    function fallbackCopy(code, done){
      try{
        var ta = document.createElement('textarea');
        ta.value = code;
        ta.setAttribute('readonly','');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        done();
      }catch(e){
        showToast('编码：' + code);
      }
    }

    /* ---------- 弹层 ---------- */
    var storeDlg = document.getElementById('storeDlg');
    var demoDlg = document.getElementById('demoDlg');
    var rulesDlg = document.getElementById('rulesDlg');
    var currentRec = null;

    function openStore(rec){
      currentRec = rec;
      var nm = document.getElementById('storeName');
      if(nm && rec) nm.textContent = rec.store;
      var ad = document.getElementById('storeAddr');
      if(ad && rec) ad.textContent = rec.addr || '—';
      var ct = document.getElementById('storeContact');
      if(ct && rec) ct.textContent = rec.contact || '—';
      var ph = document.getElementById('storePhone');
      if(ph && rec) ph.textContent = rec.phone || '—';

      var tip = document.getElementById('storeTip');
      if(tip){
        if(rec && rec.state === 'dead'){
          tip.textContent = '该记录已失效，再过去也不能领取了';
          tip.setAttribute('data-tone','danger');
          tip.setAttribute('data-show','1');
        }else if(rec && rec.state === 'rejected'){
          tip.textContent = '该记录审核未通过，无法领取奖品';
          tip.setAttribute('data-tone','danger');
          tip.setAttribute('data-show','1');
        }else if(rec && rec.state === 'review'){
          tip.textContent = '记录还在审核中，审核通过后才能到店领取';
          tip.removeAttribute('data-tone');
          tip.setAttribute('data-show','1');
        }else{
          tip.textContent = '';
          tip.removeAttribute('data-tone');
          tip.removeAttribute('data-show');
        }
      }

      if(storeDlg && storeDlg.showModal) storeDlg.showModal();
    }

    function doShare(rec){
      var text = '我在妮采「' + (rec ? rec.campaign : '抽奖活动') + '」中抽中了「' + (rec ? rec.name : '奖品') + '」，编码 ' + (rec ? rec.code : '') + '。';
      if(navigator.share){
        navigator.share({ title:'妮采抽奖记录', text:text }).catch(function(){});
        return;
      }
      try{
        if(navigator.clipboard && navigator.clipboard.writeText){
          navigator.clipboard.writeText(text).then(function(){
            showToast('分享文案已复制，去粘贴给好友吧');
          }).catch(function(){ showToast('分享文案：' + text); });
          return;
        }
      }catch(e){}
      showToast('分享文案：' + text);
    }

    Array.prototype.slice.call(document.querySelectorAll('[data-close]')).forEach(function(b){
      b.addEventListener('click', function(){
        var d = b.closest('dialog');
        if(d) d.close();
      });
    });

    Array.prototype.slice.call(document.querySelectorAll('dialog')).forEach(function(d){
      d.addEventListener('click', function(ev){
        if(ev.target === d) d.close();
      });
    });

    var goMap = document.getElementById('goMap');
    if(goMap){
      goMap.addEventListener('click', function(){
        if(storeDlg) storeDlg.close();
        showToast('正在唤起地图，导航至 ' + (currentRec ? currentRec.store : '就近门店'));
      });
    }

    /* ---------- 演示控制 ---------- */
    var fab = document.getElementById('demoFab');
    if(fab){
      fab.addEventListener('click', function(){
        if(demoDlg && demoDlg.showModal) demoDlg.showModal();
      });
    }

    Array.prototype.slice.call(document.querySelectorAll('[data-demo]')).forEach(function(b){
      b.addEventListener('click', function(){
        var op = b.getAttribute('data-demo');
        if(demoDlg) demoDlg.close();

        if(op === 'reset'){
          records = INITIAL.map(function(r){ return Object.assign({}, r); });
          activeFilter = 'all';
          Array.prototype.slice.call(document.querySelectorAll('.tab')).forEach(function(t){
            t.setAttribute('aria-selected', t.getAttribute('data-filter') === 'all' ? 'true' : 'false');
          });
          if(input) input.value = '';
          render();
          showToast('已重置为初始状态');
          return;
        }

        var target = find(2);
        if(op === 'approve' && target){
          target.state = 'audited';
          target.auditTime = '2026-11-17 17:08:32';
          target.claimStart = '2026-12-05';
          target.claimEnd = '2026-12-08';
          target.claimedAt = '';
          render();
          showToast('审核通过：记录已流转为「已审核」');
          return;
        }
        if(op === 'reject' && target){
          target.state = 'rejected';
          target.reason = '审核未通过';
          target.failAt = '2026-11-29 18:40';
          render();
          showToast('审核不通过：记录已流转为「已拒绝」');
          return;
        }
        if(op === 'expire'){
          var c2 = find(1);
          if(c2 && c2.state === 'audited'){
            c2.state = 'dead';
            c2.reason = '超期未领取';
            c2.failAt = '2026-11-30 23:59';
            render();
            showToast('超期未领：记录已流转为「已失效」');
          }else{
            showToast('手霜已不在「已审核」，先重置演示');
          }
          return;
        }
      });
    });

    /* ---------- 搜索 ---------- */
    if(input){
      input.addEventListener('input', render);
      input.addEventListener('search', render);
    }
    if(clearBtn){
      clearBtn.addEventListener('click', function(){
        if(input){ input.value = ''; input.focus(); }
        render();
      });
    }

    function syncDateUI(){
      var label = '';
      if(filterDate){
        if(filterMode === 'year'){
          label = filterDate + '年';
        }else if(filterMode === 'month'){
          var p = filterDate.split('-');
          label = p[0] + '年' + parseInt(p[1], 10) + '月';
        }else{
          label = filterDate;
        }
      }
      if(dateText) dateText.textContent = label || '请选择年、月、日';
      if(datePick){
        if(filterDate){ datePick.setAttribute('data-set','1'); }
        else{ datePick.removeAttribute('data-set'); }
      }
      if(dateClear){
        if(filterDate){ dateClear.setAttribute('data-show','1'); }
        else{ dateClear.removeAttribute('data-show'); }
      }
    }

    /* ---------- 日期滚轮 ---------- */
    var PK_H = 44;
    var PK_YEARS = [2024, 2025, 2026, 2027];
    var pkSel = { y: 2026, m: 11, d: 17 };
    var pkMode = 'day';
    var pickerBody = document.getElementById('pickerBody');
    var pkSelText = document.getElementById('pkSelText');
    var pkClear = document.getElementById('pkClear');

    function pkDaysIn(y, m){ return new Date(y, m, 0).getDate(); }

    function pkFill(col, list, cur, unit){
      if(!col) return;
      var u = unit ? '<span class="u">' + unit + '</span>' : '';
      col.innerHTML = list.map(function(v){
        return '<li data-v="' + v + '"' + (v === cur ? ' class="on"' : '') + '>' +
          '<span class="n">' + v + '</span>' + u + '</li>';
      }).join('');
    }

    function pkUpdateSel(){
      if(!pkSelText) return;
      var t = pkSel.y + '年';
      if(pkMode !== 'year'){ t += pkSel.m + '月'; }
      if(pkMode === 'day'){ t += pkSel.d + '日'; }
      pkSelText.textContent = t;
    }

    function pkRebuildDay(){
      var n = pkDaysIn(pkSel.y, pkSel.m);
      if(pkSel.d > n){ pkSel.d = n; }
      var arr = [];
      for(var d = 1; d <= n; d++){ arr.push(d); }
      pkFill(pkDay, arr, pkSel.d, '日');
      if(pkDay){ pkDay.scrollTop = (pkSel.d - 1) * PK_H; }
      pkUpdateSel();
    }

    function pkRender(){
      pkFill(pkYear, PK_YEARS, pkSel.y, '年');
      var ms = [];
      for(var m = 1; m <= 12; m++){ ms.push(m); }
      pkFill(pkMonth, ms, pkSel.m, '月');
      pkRebuildDay();
    }

    function pkScrollToSel(){
      if(pkYear){ pkYear.scrollTop = Math.max(0, PK_YEARS.indexOf(pkSel.y)) * PK_H; }
      if(pkMonth){ pkMonth.scrollTop = (pkSel.m - 1) * PK_H; }
      if(pkDay){ pkDay.scrollTop = (pkSel.d - 1) * PK_H; }
    }

    function pkMark(col, idx){
      if(!col) return;
      var items = col.querySelectorAll('li');
      for(var i = 0; i < items.length; i++){
        if(i === idx){ items[i].classList.add('on'); }
        else{ items[i].classList.remove('on'); }
      }
    }

    function pkBind(col, key, after){
      if(!col) return;
      var timer = null;
      col.addEventListener('scroll', function(){
        if(timer) clearTimeout(timer);
        timer = setTimeout(function(){
          var items = col.querySelectorAll('li');
          if(!items.length) return;
          var idx = Math.round(col.scrollTop / PK_H);
          if(idx < 0) idx = 0;
          if(idx > items.length - 1) idx = items.length - 1;
          var v = parseInt(items[idx].getAttribute('data-v'), 10);
          pkMark(col, idx);
          if(v && v !== pkSel[key]){
            pkSel[key] = v;
            if(after) after();
          }
        }, 140);
      });
    }

    pkBind(pkYear, 'y', pkRebuildDay);
    pkBind(pkMonth, 'm', pkRebuildDay);
    pkBind(pkDay, 'd', pkUpdateSel);

    function pkSetMode(mode){
      pkMode = (mode === 'year' || mode === 'month') ? mode : 'day';
      if(pickerBody){ pickerBody.setAttribute('data-mode', pkMode); }
      Array.prototype.slice.call(document.querySelectorAll('.pk-mode button')).forEach(function(b){
        b.setAttribute('aria-selected', b.getAttribute('data-mode') === pkMode ? 'true' : 'false');
      });
      pkUpdateSel();
      pkScrollToSel();
    }

    Array.prototype.slice.call(document.querySelectorAll('.pk-mode button')).forEach(function(b){
      b.addEventListener('click', function(){
        pkSetMode(b.getAttribute('data-mode'));
      });
    });

    if(pkClear){
      pkClear.addEventListener('click', function(){
        filterDate = '';
        filterMode = 'day';
        syncDateUI();
        render();
        if(dateDlg){ dateDlg.close(); }
      });
    }

    if(datePick && dateDlg){
      datePick.addEventListener('click', function(){
        var parts = filterDate ? filterDate.split('-') : [];
        var now = new Date();
        pkSel.y = parts[0] ? parseInt(parts[0], 10) : now.getFullYear();
        pkSel.m = parts[1] ? parseInt(parts[1], 10) : now.getMonth() + 1;
        pkSel.d = parts[2] ? parseInt(parts[2], 10) : now.getDate();
        if(PK_YEARS.indexOf(pkSel.y) === -1){ pkSel.y = 2026; }
        if(pkSel.m < 1 || pkSel.m > 12){ pkSel.m = 1; }
        if(dateDlg.showModal){ dateDlg.showModal(); }
        pkRender();
        pkSetMode(filterDate ? filterMode : 'day');
        requestAnimationFrame(function(){ pkScrollToSel(); });
      });
    }

    if(pkOk){
      pkOk.addEventListener('click', function(){
        var mm = pkSel.m < 10 ? '0' + pkSel.m : String(pkSel.m);
        if(pkMode === 'year'){
          filterDate = String(pkSel.y);
        }else if(pkMode === 'month'){
          filterDate = pkSel.y + '-' + mm;
        }else{
          var dd = pkSel.d < 10 ? '0' + pkSel.d : String(pkSel.d);
          filterDate = pkSel.y + '-' + mm + '-' + dd;
        }
        filterMode = pkMode;
        syncDateUI();
        render();
        if(dateDlg){ dateDlg.close(); }
      });
    }

    if(dateClear){
      dateClear.addEventListener('click', function(){
        filterDate = '';
        syncDateUI();
        render();
      });
    }

    syncDateUI();
    render();
  }catch(e){
    if(window.console && console.error){ console.error('[demo]', e); }
  }
})();
