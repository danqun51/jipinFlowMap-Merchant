(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MemberLotteryData = api;
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';

    var INITIAL = [
      {
        id:1, name:'水循环手霜', origin:38, tone:'blue', state:'audited',
        campaign:'妮采十周年感恩回馈抽奖活动',
        code:'NC2611170001', points:2, claimTimes:1, commission:'2.00', quota:6,
        orderTime:'2026-11-17 16:54:11', claimStart:'2026-11-18', claimEnd:'2026-11-30',
        desc:'水循环系列护理单品，60g 便携装，主打补水锁水。',
        store:'妮采专柜 · 万象城店', addr:'杭州市江干区富春路 701 号 万象城 2F', contact:'王莉 · 店长', phone:'0571-8888 8888',
        auditTime:'2026-11-17 17:08:32', claimedAt:'2026-11-20 15:22', auditDue:'2026-11-19 23:59'
      },
      {
        id:2, name:'水循环修复套', origin:158, tone:'green', state:'review',
        campaign:'妮采十周年感恩回馈抽奖活动',
        code:'NC2611170002', points:2, claimTimes:0, commission:'8.00', quota:6,
        orderTime:'2026-11-17 16:51:46', claimStart:'2026-12-05', claimEnd:'2026-12-08',
        desc:'水循环系列护理套装，内含两款日常护理产品。',
        store:'妮采专柜 · 万象城店', addr:'杭州市江干区富春路 701 号 万象城 2F', contact:'王莉 · 店长', phone:'0571-8888 8888',
        auditTime:'', claimedAt:'', auditDue:'2026-12-02 23:59'
      },
      {
        id:3, name:'水循环精华水', origin:129, tone:'blue', state:'audited',
        campaign:'双十一会员日专场抽奖',
        code:'NC2611110003', points:2, claimTimes:1, commission:'6.50', quota:20,
        orderTime:'2026-11-11 20:18:03', claimStart:'2026-11-12', claimEnd:'2026-11-18',
        desc:'水循环系列爽肤水，150ml，适合日常湿敷补水。',
        store:'妮采专柜 · 万象城店', addr:'杭州市江干区富春路 701 号 万象城 2F', contact:'王莉 · 店长', phone:'0571-8888 8888',
        auditTime:'2026-11-11 21:02:17', claimedAt:'2026-11-12 14:06', auditDue:'2026-11-13 23:59'
      },
      {
        id:4, name:'氨基酸洁面乳', origin:68, tone:'green', state:'audited',
        campaign:'门店焕新开业抽奖',
        code:'NC2611250004', points:2, claimTimes:1, commission:'3.40', quota:30,
        orderTime:'2026-11-25 10:32:58', claimStart:'2026-11-26', claimEnd:'2026-11-30',
        desc:'氨基酸表活温和洁面，100g，泡沫细腻不紧绷。',
        store:'妮采专柜 · 湖滨银泰店', addr:'杭州市上城区延安路 98 号 湖滨银泰 in77 C 区 3F', contact:'陈静 · 店长', phone:'0571-8666 6666',
        auditTime:'2026-11-25 11:20:41', claimedAt:'2026-11-27 10:35', auditDue:'2026-11-27 23:59'
      },
      {
        id:5, name:'水循环面霜体验装', origin:29, tone:'blue', state:'dead',
        campaign:'新品体验官招募',
        code:'NC2611050005', points:2, claimTimes:0, commission:'1.50', quota:50,
        orderTime:'2026-11-05 09:12:37', claimStart:'2026-11-06', claimEnd:'2026-11-08',
        desc:'水循环面霜试用装，10ml 便携小样，出差旅行可用。',
        store:'妮采专柜 · 万象城店', addr:'杭州市江干区富春路 701 号 万象城 2F', contact:'王莉 · 店长', phone:'0571-8888 8888',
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
        auditTime:'2026-11-08 15:02:11', claimedAt:'',
        reason:'审核未通过', failAt:'2026-11-08 15:02:11', auditDue:'2026-11-10 23:59'
      }
    ];

  function clone(records) {
    return records.map(function (record) { return Object.assign({}, record); });
  }

  function dayOf(time) {
    return time ? String(time).split(' ')[0] : '';
  }

  function matches(record, filters) {
    const state = filters.state || 'all';
    const keyword = (filters.keyword || '').trim().toLowerCase();
    const date = filters.date || '';
    const mode = filters.mode || 'day';
    if (state !== 'all' && record.state !== state) return false;
    if (keyword && (record.name + ' ' + record.campaign + ' ' + record.code).toLowerCase().indexOf(keyword) === -1) return false;
    if (!date) return true;
    const orderDay = dayOf(record.orderTime);
    if (mode === 'year') return orderDay.slice(0, 4) === date;
    if (mode === 'month') return orderDay.slice(0, 7) === date;
    return orderDay === date;
  }

  function group(records) {
    const groups = [];
    const index = {};
    records.forEach(function (record) {
      let item = index[record.campaign];
      if (!item) {
        item = { name: record.campaign, items: [] };
        index[record.campaign] = item;
        groups.push(item);
      }
      item.items.push(record);
    });
    groups.forEach(function (item) {
      item.items.sort(function (a, b) { return a.orderTime < b.orderTime ? 1 : (a.orderTime > b.orderTime ? -1 : 0); });
    });
    groups.sort(function (a, b) { return a.items[0].orderTime < b.items[0].orderTime ? 1 : -1; });
    return groups;
  }

  function query(records, filters) {
    return group(records.filter(function (record) { return matches(record, filters || {}); }));
  }

  function dueLeftText(record, now) {
    if (!record.auditDue) return '';
    const due = new Date(String(record.auditDue).replace(/-/g, '/')).getTime();
    if (!due) return '';
    const days = Math.ceil((due - (now || Date.now())) / 86400000);
    if (days < 0) return '';
    return days === 0 ? '今日截止' : '还剩 ' + days + ' 天';
  }

  return { INITIAL, clone, matches, group, query, dueLeftText };
});
