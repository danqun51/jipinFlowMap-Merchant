/* 导航到店：二次弹窗先确认门店、地址、联系人电话，再选地图 App 导航
   MemberMapNav.open({ name, addr, lat, lng }, { name, role, tel }) */
(function (root) {
  'use strict';

  const TAG = '[MAP_NAV]';
  const APPS = [
    ['高德地图', function (s) { return 'https://uri.amap.com/navigation?to=' + s.lng + ',' + s.lat + ',' + encodeURIComponent(s.name) + '&mode=car&callnative=1'; }],
    ['腾讯地图', function (s) { return 'https://apis.map.qq.com/uri/v1/routeplan?type=drive&to=' + encodeURIComponent(s.name) + '&tocoord=' + s.lat + ',' + s.lng + '&referer=nicai'; }],
    ['百度地图', function (s) { return 'https://api.map.baidu.com/direction?destination=latlng:' + s.lat + ',' + s.lng + '|name:' + encodeURIComponent(s.name) + '&mode=driving&coord_type=gcj02&output=html&src=nicai'; }]
  ];

  function esc(text) { const d = document.createElement('div'); d.textContent = text == null ? '' : text; return d.innerHTML; }

  function sheet(html) {
    const box = document.createElement('div');
    box.className = 'mn-mask';
    box.innerHTML = '<div class="mn-sheet">' + html + '</div>';
    box.addEventListener('click', function (event) { if (event.target === box || event.target.closest('[data-close]')) box.remove(); });
    document.body.appendChild(box);
    return box;
  }

  function open(shop, contact) {
    console.log(TAG + ' ▶ open:', shop.name);
    const tel = contact.tel.replace(/\s/g, '');
    const box = sheet('<h3>导航到店</h3>' +
      '<dl class="mn-info"><dt>门店</dt><dd><b>' + esc(shop.name) + '</b></dd>' +
        '<dt>地址</dt><dd>' + esc(shop.addr) + '<button type="button" data-copy>复制</button></dd>' +
        '<dt>联系人</dt><dd>' + esc(contact.name) + ' · ' + esc(contact.role) + '</dd>' +
        '<dt>电话</dt><dd>' + esc(contact.tel) + '<a href="tel:' + tel + '">拨打</a></dd></dl>' +
      '<button type="button" class="mn-go" data-go>开始导航</button><button type="button" class="mn-cancel" data-close>取消</button>');
    box.querySelector('[data-copy]').addEventListener('click', function () {
      root.MemberShare.copy(shop.addr, '地址已复制');
    });
    box.querySelector('[data-go]').addEventListener('click', function () { box.remove(); pickApp(shop); });
  }

  function pickApp(shop) {
    const box = sheet('<h3>选择地图</h3>' + APPS.map(function (a, i) { return '<button type="button" class="mn-app" data-i="' + i + '">' + a[0] + '</button>'; }).join('') +
      '<button type="button" class="mn-cancel" data-close>取消</button>');
    box.querySelectorAll('[data-i]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const a = APPS[+btn.getAttribute('data-i')];
        console.log(TAG + ' → app:', a[0]);
        box.remove();
        window.open(a[1](shop), '_blank');
      });
    });
  }

  root.MemberMapNav = { open: open };
})(window);
