(() => {
  'use strict';

  const CLAIM_ENTRY_METHODS = ['进店扫码', '自动刷脸', '通过链接'];
  const MEMBER_LEVELS = ['初级会员', '普通会员', '一级会员', '二级会员', '三级会员', '四级会员', '五级会员'];
  const MEMBER_LEVEL_TONES = {
    '初级会员': 'is-level-initial',
    '普通会员': 'is-level-regular',
    '一级会员': 'is-level-active',
    '二级会员': 'is-level-active',
    '三级会员': 'is-level-active',
    '四级会员': 'is-level-active',
    '五级会员': 'is-level-active'
  };
  const memberLevelTone = level => MEMBER_LEVEL_TONES[level] || 'is-level-regular';
  const memberLevelMeaning = level => level === '初级会员' ? '无效会员' : level === '普通会员' ? '陌生会员' : MEMBER_LEVELS.includes(level) ? '有效会员' : '会员等级';
  const PHONE_STATUSES = ['正常', '停机', '空号'];
  const MEMBER_LOCALITIES = ['正常会员', '本地会员', '外地会员', '周边会员', '外出会员'];
  // 每月礼品审核原型数据：保留会员与审核信息，活跃状态使用明确标记。
  const records = [
    { id: 'fg-01', memberId: 'member-01', name: '王女士', phone: '152****1101', type: '手机号会员', level: '普通会员', activity: '正常活跃', store: '河西店', gift: '魔力鲜颜面膜', status: '待审核', orderedAt: '2026-08-21 12:42:00', claim: '2026-08-21 至 2026-09-20', claimEntry: '进店扫码', reviewer: '待审核', reviewedAt: '待审核', followed: false, originalPrice: '333.00', discountPrice: '0.00' },
    { id: 'fg-02', memberId: 'member-02', name: '李女士', phone: '181****9725', type: '小程序会员', level: '一级会员', activity: '轻度僵尸粉', store: '中心店', gift: '水润修护体验装', status: '已通过', orderedAt: '2026-08-18 10:32:00', claim: '2026-08-18 至 2026-09-18', claimEntry: '自动刷脸', reviewer: '李木子', reviewedAt: '2026-08-18 10:48:00', followed: true, originalPrice: '', discountPrice: '0.00' },
    { id: 'fg-03', memberId: 'member-03', name: '张女士', phone: '139****6208', type: '小程序会员', level: '五级会员', activity: '重度僵尸粉', store: '河西店', gift: '魔力鲜颜面膜', status: '待审核', orderedAt: '2026-08-30 15:15:28', claim: '2026-08-30 至 2026-09-29', claimEntry: '通过链接', reviewer: '待审核', reviewedAt: '待审核', followed: true, originalPrice: '333.00', discountPrice: '0.00' },
    { id: 'fg-04', memberId: 'member-04', name: '赵先生', phone: '136****5062', type: '手机号会员', level: '五级会员', activity: '深度僵尸粉', store: '河西店', gift: '木依棉洗面巾1包', status: '未通过', orderedAt: '2026-08-29 11:20:00', claim: '2026-08-29 至 2026-09-28', claimEntry: '进店扫码', reviewer: '李木子', reviewedAt: '2026-08-29 11:35:00', followed: false, hasPushHistory: false, originalPrice: '12.90', discountPrice: '0.00' },
    { id: 'fg-05', memberId: 'member-05', name: '陈女士', phone: '138****4309', type: '小程序会员', level: '四级会员', activity: '正常活跃', store: '河西店', gift: '水润修护体验装', status: '已通过', orderedAt: '2026-08-25 09:16:00', claim: '2026-08-25 至 2026-09-24', claimEntry: '自动刷脸', reviewer: '陈宇', reviewedAt: '2026-08-25 09:28:00', followed: false, originalPrice: '', discountPrice: '0.00' },
    { id: 'fg-06', memberId: 'member-06', name: '刘先生', phone: '150****8712', type: '小程序会员', level: '五级会员', activity: '深度僵尸粉', store: '中心店', gift: '魔力鲜颜面膜', status: '已通过', orderedAt: '2026-08-24 14:09:00', claim: '2026-08-24 至 2026-09-23', claimEntry: '通过链接', reviewer: '陈宇', reviewedAt: '2026-08-24 14:20:00', followed: false, originalPrice: '333.00', discountPrice: '0.00' },
    { id: 'fg-07', memberId: 'member-07', name: '周女士', phone: '137****2086', type: '收银会员', level: '二级会员', activity: '正常活跃', store: '南城店', gift: '木依棉洗面巾1包', status: '待审核', orderedAt: '2026-08-23 16:25:00', claim: '2026-08-23 至 2026-09-22', claimEntry: '进店扫码', reviewer: '待审核', reviewedAt: '待审核', followed: true, originalPrice: '12.90', discountPrice: '0.00' },
    { id: 'fg-08', memberId: 'member-08', name: '孙先生', phone: '135****7390', type: '收银会员', level: '三级会员', activity: '轻度僵尸粉', store: '南城店', gift: '魔力鲜颜面膜', status: '已通过', orderedAt: '2026-08-22 10:18:00', claim: '2026-08-22 至 2026-09-21', claimEntry: '自动刷脸', reviewer: '李木子', reviewedAt: '2026-08-22 10:30:00', followed: true, originalPrice: '333.00', discountPrice: '0.00' }
  ];
  records.push({ ...records[0], id: 'fg-09', memberId: 'member-09', queryCategory: '陌生领取', queryLabel: '扫码领取' });
  // 本地审核分支示例：首次看历史审核标记，号码状态不从脱敏号码推断。
  const auditExamples = {
    'fg-01': { firstReview: true, phoneStatus: '正常', locality: '正常会员' },
    'fg-03': { firstReview: false, phoneStatus: '停机' },
    'fg-07': { firstReview: false, phoneStatus: '空号', followed: false },
    'fg-09': { firstReview: true, phoneStatus: '正常' }
  };
  records.forEach(record => Object.assign(record, { firstReview: false, phoneStatus: '正常' }, auditExamples[record.id]));
  // 独立原型示例：服务人员记录本次引导扫码的人，不由审核人或其他会员属性推断。
  const servicePeople = ['陈宇', '李木子', '高宇', '王强'];
  const serviceExamples = {
    'fg-01': '李木子', 'fg-02': '陈宇', 'fg-03': '高宇', 'fg-04': '陈宇', 'fg-09': '李木子',
    'fg-05': '李木子', 'fg-06': '高宇', 'fg-07': '陈宇', 'fg-08': '李木子'
  };
  records.forEach(record => {
    record.servicePerson = serviceExamples[record.id] || '';
    record.servicePersonHistory = record.id === 'fg-04' ? [{ from: '王强', to: '陈宇', operator: '周店长', changedAt: '2026-08-29 11:28', reason: '人工更正服务人员' }] : [];
  });
  // 门店与通话均为独立原型示例：会员归属、申请领取门店和申请前归属快照不从领取历史推断。
  const branchExamples = {
    '河西店': { id: 'branch-west', name: '河西店', chainId: 'example-chain' },
    '中心店': { id: 'branch-center', name: '中心店', chainId: 'example-chain' },
    '南城店': { id: 'branch-south', name: '南城店', chainId: 'example-chain' }
  };
  const memberBranchExamples = { 'fg-01': '中心店', 'fg-02': '中心店', 'fg-03': '南城店', 'fg-04': '河西店', 'fg-05': '河西店', 'fg-06': '中心店', 'fg-07': '南城店', 'fg-08': '南城店', 'fg-09': '中心店' };
  const callExamples = {
    'fg-01': { channel: '', result: '', dialedAt: '', connectedAt: '', duration: '', attempts: 0 },
    'fg-09': { channel: '', result: '', dialedAt: '', connectedAt: '', duration: '', attempts: 0 },
    'fg-02': { channel: '人工坐席', result: '已接通', dialedAt: '2026-08-18 09:45:00', connectedAt: '2026-08-18 09:45:08', duration: '1分26秒', attempts: 2 },
    'fg-03': { channel: '智能呼叫', result: '停机', dialedAt: '2026-08-30 14:56:00', connectedAt: '2026-08-12 10:08:00', duration: '', attempts: 3 },
    'fg-07': { channel: '智能呼叫', result: '空号', dialedAt: '2026-08-23 15:20:00', connectedAt: '', duration: '', attempts: 1 }
  };
  records.forEach(record => {
    record.memberStore = { ...branchExamples[memberBranchExamples[record.id]] };
    record.claimStore = { ...branchExamples[record.store] };
    record.beforeApplicationStore = { ...record.memberStore };
    record.isNonLocal = record.id === 'fg-09';
    record.lastCall = callExamples[record.id] || null;
  });
  const zombieLevels = ['轻度僵尸粉', '深度僵尸粉', '重度僵尸粉'];
  const recentOrderMonths = (items, total = 8) => {
    const latest = items.map(item => item.orderedAt?.slice(0, 7)).filter(Boolean).sort().at(-1) || '2026-08';
    const [year, month] = latest.split('-').map(Number);
    return Array.from({ length: total }, (_, index) => {
      const date = new Date(Date.UTC(year, month - 1 - index, 1));
      return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
    });
  };
  const fields = {
    type: { label: '会员类型', values: ['小程序会员', '收银会员', '手机号会员'] },
    level: { label: '会员等级', values: ['初级会员', '普通会员', '一级会员', '二级会员', '三级会员', '四级会员', '五级会员'] },
    reviewer: { label: '审核人', values: [], allLabel: '全部审核人', hint: '处理本次申请审核的人员；待审核申请还没有审核人。' },
    servicePerson: { label: '服务人员', values: [], allLabel: '全部服务人员', hint: '引导会员扫码的人，与审核人分别记录。' },
    activity: { label: '活跃状态', values: ['全部僵尸粉', ...zombieLevels] },
    orderMonth: { label: '下单月份', values: recentOrderMonths(records) }
  };
  const modes = {
    advanced: { title: '高级组合查询', icon: 'sliders-horizontal', base: {}, primary: 'type', hint: '会员类型、会员等级、审核人、服务人员和下单月份可多选组合。' },
    reviewer: { title: '按审核人查询', icon: 'clipboard-check', base: {}, primary: 'reviewer', hint: '按处理本次申请的审核人查询，可继续叠加会员和日期条件。' },
    service: { title: '按服务人员查询', icon: 'scan-line', base: {}, primary: 'servicePerson', hint: '选择服务人员，可继续叠加多个会员等级。' },
    level: { title: '按会员等级查询', icon: 'badge-check', base: {}, primary: 'level', hint: '会员等级可多选，查看所选等级的申请明细。' },
    zombie: { title: '僵尸粉查询', icon: 'users-round', base: { zombieOnly: true }, primary: 'activity', hint: '选择僵尸粉类型，可继续叠加多个会员等级。' },
    mini: { title: '小程序会员查询', nav: '小程序会员', icon: 'smartphone', base: { type: '小程序会员' }, primary: 'level', hint: '已限定小程序会员，会员等级可多选。' },
    cash: { title: '收银会员查询', nav: '收银会员', icon: 'wallet-cards', base: { type: '收银会员' }, primary: 'level', hint: '已限定收银会员，会员等级可多选。' },
    phone: { title: '手机号会员查询', nav: '手机号会员', icon: 'contact-round', base: { type: '手机号会员' }, primary: 'level', hint: '已限定手机号会员，会员等级可多选。' },
    time: { title: '按时间查询', icon: 'calendar-days', base: {}, primary: 'date', hint: '按下单日期（年月日）查询，可继续叠加多个会员等级。' }
  };
  const extraLevelModes = new Set(['service', 'zombie', 'time']);
  const isZombie = record => zombieLevels.includes(record.activity);
  const isPersonField = key => key === 'reviewer' || key === 'servicePerson';
  const selectedValues = value => [...new Set((Array.isArray(value) ? value : [value]).filter(item => typeof item === 'string' && item))];
  const hasFilterValue = value => Array.isArray(value) ? selectedValues(value).length > 0 : Boolean(value);
  function filterRecords(items, filters = {}, keyword = '') {
    const term = keyword.trim().toLowerCase();
    return items.filter(record => {
      if (filters.zombieOnly && !isZombie(record)) return false;
      for (const key of Object.keys(fields)) {
        const values = selectedValues(filters[key]);
        if (!values.length) continue;
        if (key === 'activity' && values.includes('全部僵尸粉')) { if (!isZombie(record)) return false; }
        else if (key === 'orderMonth') { if (!values.includes(record.orderedAt.slice(0, 7))) return false; }
        else if (!values.includes(record[key])) return false;
      }
      if (filters.date && record.orderedAt.slice(0, 10) !== filters.date) return false;
      if (filters.status && record.status !== filters.status) return false;
      return !term || [record.name, record.phone, record.gift, record.memberStore?.name, record.claimStore?.name, record.reviewer, record.servicePerson].join(' ').toLowerCase().includes(term);
    });
  }
  // 已完成领取的独立原型示例；不计入本次申请总数，不用“已通过”推断领取。
  const claimHistory = [
    { id: 'claim-201', memberId: 'member-02', applicationId: 'past-201', gift: '水润修护体验装', store: '中心店', receivedAt: '2026-05-16 10:30:00', status: '已领取' },
    { id: 'claim-202', memberId: 'member-02', applicationId: 'past-202', gift: '木依棉洗面巾1包', store: '中心店', receivedAt: '2025-12-08 15:20:00', status: '已领取' },
    { id: 'claim-203', memberId: 'member-02', applicationId: 'past-203', gift: '魔力鲜颜面膜', store: '中心店', receivedAt: '2024-07-20 11:10:00', status: '已领取' },
    { id: 'claim-301', memberId: 'member-03', applicationId: 'past-301', gift: '魔力鲜颜面膜', store: '河西店', receivedAt: '2026-08-12 14:15:00', status: '已领取' },
    { id: 'claim-302', memberId: 'member-03', applicationId: 'past-302', gift: '水润修护体验装', store: '河西店', receivedAt: '2026-02-10 09:40:00', status: '已领取' },
    { id: 'claim-303', memberId: 'member-03', applicationId: 'past-303', gift: '木依棉洗面巾1包', store: '河西店', receivedAt: '2025-04-09 16:00:00', status: '已领取' },
    { id: 'claim-701', memberId: 'member-07', applicationId: 'past-701', gift: '木依棉洗面巾1包', store: '南城店', receivedAt: '2026-08-20 10:50:00', status: '已领取' }
  ];
  // 已提交资料按会员保存于当前原型会话，离开列表再进入不会随卡片重建丢失；草稿不进入这里。
  const savedMemberProfiles = new Map();
  function parseClaimDate(value) {
    const match = typeof value === 'string' && value.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/);
    if (!match) return null;
    const parts = match.slice(1).map(part => Number(part || 0));
    const [year, month, day, hour, minute, second] = parts;
    const date = new Date(year, month - 1, day, hour, minute, second);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day &&
      date.getHours() === hour && date.getMinutes() === minute && date.getSeconds() === second ? date : null;
  }
  function claimHistoryRange(year = '', now = new Date()) {
    if (!Number.isFinite(now.getTime())) return null;
    if (year !== '') {
      if (!/^\d{4}$/.test(String(year)) || Number(year) < 1900 || Number(year) > now.getFullYear()) return null;
      return { start: new Date(Number(year), 0, 1), end: new Date(Number(year) + 1, 0, 1) };
    }
    const previousYear = now.getFullYear() - 1, month = now.getMonth();
    const day = Math.min(now.getDate(), new Date(previousYear, month + 1, 0).getDate());
    return { start: new Date(previousYear, month, day), end: new Date(now.getFullYear(), month, now.getDate() + 1) };
  }
  function filterClaimHistory(items, { memberId, excludeApplicationId, year = '' }, now = new Date()) {
    const range = claimHistoryRange(year, now);
    if (!memberId || !excludeApplicationId || !range) return [];
    return items.filter(item => {
      const received = parseClaimDate(item.receivedAt);
      return item.memberId === memberId && item.applicationId && item.applicationId !== excludeApplicationId &&
        item.status === '已领取' && received && received >= range.start && received < range.end && received <= now;
    }).sort((a, b) => parseClaimDate(b.receivedAt) - parseClaimDate(a.receivedAt));
  }
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const claimAuditFacts = record => {
    const claimEntry = String(record?.claimEntry || '').trim();
    const applicationId = String(record?.id || '').trim();
    return { claimEntry, applicationId, hasClaimEntry: CLAIM_ENTRY_METHODS.includes(claimEntry), hasApplicationId: Boolean(applicationId) };
  };
  const formatPrice = value => value !== '' && value !== undefined && Number.isFinite(Number(value)) ? `¥${Number(value).toFixed(2)}` : '未设置';

  function memberProfileBasics(record = {}) {
    const store = typeof record.memberStore === 'string' ? record.memberStore : record.memberStore?.name;
    const saved = record.memberId ? savedMemberProfiles.get(record.memberId) : null;
    return {
      name: String(record.name || record.member || record.actor || '').trim(),
      phone: String(record.phone || '').trim(),
      memberType: String(record.type || record.memberType || '小程序会员').trim(),
      level: String(record.level || '普通会员').trim(),
      memberStore: String(store || record.store || '中心店').trim(),
      unit: String(record.unit || saved?.unit || '').trim(),
      phoneStatus: PHONE_STATUSES.includes(record.phoneStatus) ? record.phoneStatus : '正常',
      locality: record.locality || (record.isNonLocal === true ? '外地会员' : '本地会员'),
      region: String(record.region || saved?.region || '').trim(),
      address: String(record.address || saved?.address || '').trim()
    };
  }
  function pushLabelFor(contextLabel = '审核申请') {
    const label = String(contextLabel || '审核申请');
    if (/抽奖|中奖/.test(label)) return '抽奖推送';
    if (/预售/.test(label)) return '预售推送';
    if (/生日/.test(label)) return '生日推送';
    if (/特价/.test(label)) return '特价推送';
    if (/免费/.test(label)) return '免费礼品推送';
    if (/积分/.test(label)) return '会员积分推送';
    if (/分销/.test(label)) return '分销推广推送';
    const business = label.replace(/(?:礼品|订单|活动)?(?:申请|审核)$/g, '').trim();
    return `${business || '审核'}推送`;
  }
  function pushHistoryFor(record = {}, contextLabel = '审核申请') {
    if (record.hasPushHistory === false) return [];
    const member = record.memberProfile || record;
    const memberType = String(member.type || member.memberType || (member.tags || []).find(tag => ['小程序会员', '手机号会员', '收银会员'].includes(tag)) || '').trim();
    const phoneStatus = String(member.phoneStatus || record.phoneStatus || '正常').trim();
    const followed = typeof member.followed === 'boolean' ? member.followed : record.followed;
    const base = [record.reviewedAt, record.orderedAt, record.lastCall?.dialedAt]
      .map(value => String(value || '').trim())
      .find(value => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(value)) || '2026-09-09 09:00';
    const minute = base.slice(0, 16);
    const applicationId = String(record.id || record.applicationId || '未关联申请单号').trim();
    const failedPhone = ['空号', '停机'].includes(phoneStatus);
    const pushLabel = pushLabelFor(contextLabel);
    return [
      { id: `${applicationId}-sms`, channel: '短信推送', icon: 'message-square', sentAt: `${minute}:08`, status: failedPhone ? '失败' : '成功', result: failedPhone ? `号码状态为${phoneStatus}，短信未送达` : '运营商已接收', content: pushLabel },
      { id: `${applicationId}-wechat`, channel: '公众号推送', icon: 'messages-square', sentAt: `${minute}:14`, status: followed === false ? '失败' : '成功', result: followed === false ? '会员未关注公众号，服务通知未送达' : '公众号服务通知已送达', content: pushLabel },
      { id: `${applicationId}-mini`, channel: '微信推送', icon: 'bell', sentAt: `${minute}:21`, status: memberType === '小程序会员' ? '成功' : '失败', result: memberType === '小程序会员' ? '微信消息已送达' : '会员未授权微信消息', content: pushLabel }
    ];
  }
  function updateBasicMemberProfile(record, values = {}) {
    if (!record) return false;
    const profile = Object.fromEntries(['name', 'phone', 'unit', 'memberStore', 'region', 'address'].map(key => [key, String(values[key] || '').trim()]));
    profile.level = String(values.level || memberProfileBasics(record).level || '').trim();
    if (['name', 'phone', 'level', 'memberStore'].some(key => !profile[key]) || !MEMBER_LEVELS.includes(profile.level)) return false;
    globalThis.StoreOps?.logProfile(record,memberProfileBasics(record),profile);
    if ('name' in record || (!('member' in record) && !('actor' in record))) record.name = profile.name;
    if ('member' in record) record.member = profile.name;
    if ('actor' in record) record.actor = profile.name;
    record.phone = profile.phone;
    record.level = profile.level;
    record.unit = profile.unit;
    const branch = branchExamples[profile.memberStore];
    record.memberStore = branch ? { ...branch } : { ...(typeof record.memberStore === 'object' ? record.memberStore : {}), name: profile.memberStore };
    record.region = profile.region;
    record.address = profile.address;
    if (record.memberId) savedMemberProfiles.set(record.memberId, { ...(savedMemberProfiles.get(record.memberId) || {}), unit: profile.unit, region: profile.region, address: profile.address });
    return true;
  }
  function updateMemberStatus(record, field, value) {
    const member = record?.memberProfile || record;
    if (!member) return false;
    if (field === 'phoneStatus' && PHONE_STATUSES.includes(value)) {
      member.phoneStatus = value;
      return true;
    }
    if (field === 'locality' && MEMBER_LOCALITIES.includes(value)) {
      member.locality = value;
      member.isNonLocal = value === '外地会员';
      return true;
    }
    return false;
  }
  function updateMemberLevel(record, value) {
    const member = record?.memberProfile || record;
    if (!member || !MEMBER_LEVELS.includes(value)) return false;
    member.level = value;
    return true;
  }

  function memberCardFacts(record) {
    const memberStore = record.memberStore || {}, claimStore = record.claimStore || {}, priorStore = record.beforeApplicationStore || {};
    const isOtherBranch = store => Boolean(store.id && claimStore.id && store.chainId && store.chainId === claimStore.chainId && store.id !== claimStore.id);
    const tags = [{ label: record.type || '会员类型未记录', tone: 'type' }];
    if (['空号', '停机'].includes(record.phoneStatus)) tags.push({ label: record.phoneStatus, tone: 'danger' });
    if (record.locality) tags.push({label:record.locality,tone:'region'});
    else if (record.isNonLocal === true) tags.push({ label: '外地会员', tone: 'region' });
    else if (record.isNonLocal === false) tags.push({ label: '本地会员', tone: 'local' });
    if (zombieLevels.includes(record.activity)) tags.push({ label: record.activity, tone: 'zombie' });
    return { memberStore, claimStore, priorStore, tags, crossBranch: isOtherBranch(memberStore) || isOtherBranch(priorStore) };
  }
  function renderMemberLevel(record) {
    const level = MEMBER_LEVELS.includes(record.level) ? record.level : '普通会员';
    return `<button type="button" class="is-level ${memberLevelTone(level)}" data-member-level-edit aria-label="${escapeHTML(level)}，${escapeHTML(memberLevelMeaning(level))}，点击修改会员等级" title="${escapeHTML(memberLevelMeaning(level))} · 点击修改">${escapeHTML(level)}</button>`;
  }
  function renderMemberName(record) {
    return `<b>${escapeHTML(record.name)}</b>${renderMemberLevel(record)}`;
  }
  function renderMemberContext(record) {
    const facts = memberCardFacts(record);
    const locality=memberProfileBasics(record).locality;
    const area=`<button type="button" data-edit-area="${escapeHTML(locality)}">${escapeHTML(locality)}</button>`;
    const warning=['停机','空号'].includes(record.phoneStatus)
      ? `<button type="button" class="is-danger" data-edit-phone>${escapeHTML(record.phoneStatus)}</button>` : '';
    return `<div class="mss-freegift-member-tags" aria-label="会员类型、等级、活跃度与状态">${facts.tags.filter(tag=>!['local','region','danger'].includes(tag.tone)).map(tag => `<span class="is-${tag.tone}">${escapeHTML(tag.label)}</span>`).join('')}${globalThis.ActivityTools?.auditLocation(record,area) || area}${warning}</div><div class="mss-freegift-member-store"><span>会员门店：<b>${escapeHTML(facts.memberStore.name || '未记录')}</b></span><span>本次领取：<b>${escapeHTML(facts.claimStore.name || '未记录')}</b></span></div>${facts.crossBranch ? `<details class="mss-freegift-branch-notice"><summary>跨店领取 · 查看本次之前的分店</summary><p>本次申请前会员门店：<b>${escapeHTML(facts.priorStore.name || '未记录')}</b></p></details>` : ''}`;
  }
  function renderCallSummary(record) {
    const call = record.lastCall || {};
    const hasCall = Boolean(call.result || call.dialedAt);
    if (!hasCall) return '<div class="mss-freegift-call-empty"><dt>最后通话状态</dt><dd>暂无通话记录</dd></div>';
    const channel = ['智能呼叫', '人工坐席'].includes(call.channel) ? call.channel : '未记录';
    const attempts = Number.isInteger(call.attempts) && call.attempts >= 0 ? `${call.attempts}次` : '未记录';
    const missedAttempts = channel === '人工坐席' ? `<dt class="mss-freegift-call-missed-label">未接通次数</dt><dd class="mss-freegift-call-missed">${escapeHTML(attempts)}</dd>` : '';
    const duration = call.result === '已接通' ? `<dt class="mss-freegift-call-duration-label">通话时长</dt><dd class="mss-freegift-call-duration">${escapeHTML(call.duration || '未记录')}</dd>` : '';
    return `<div class="mss-freegift-call-channel mss-freegift-call-seat"><dt>呼叫类型</dt><dd>${escapeHTML(channel)}</dd>${missedAttempts}</div><div class="mss-freegift-call-outcome"><dt>最后通话状态</dt><dd>${escapeHTML(call.result || '未记录')}</dd>${duration}</div><div><dt>最后通话时间</dt><dd>${escapeHTML(call.dialedAt || '未记录')}</dd></div>`;
  }
  function renderCallDetails(record) {
    const call = record.lastCall || {};
    const channel = ['智能呼叫', '人工坐席'].includes(call.channel) ? call.channel : '未记录';
    const attempts = Number.isInteger(call.attempts) && call.attempts >= 0 ? `${call.attempts}次` : '未记录';
    const missedAttempts = channel === '人工坐席' ? `<div><dt>未接通次数</dt><dd>${escapeHTML(attempts)}</dd></div>` : '';
    const source = typeof call.recordingUrl === 'string' ? call.recordingUrl.trim() : '';
    const scheme = source.match(/^([a-z][a-z\d+.-]*):/i);
    const hasRecording = Boolean(source && !/[\u0000-\u001f\u007f]/.test(source) && (!scheme || /^https?$/i.test(scheme[1])));
    const recording = `<div class="mss-freegift-recording"><div class="mss-freegift-recording-head"><b>通话录音</b><small data-recording-status role="status">${hasRecording ? '' : '暂无录音'}</small>${hasRecording ? '' : '<button type="button" class="mss-freegift-recording-unavailable" disabled aria-label="播放录音，暂无录音"><span aria-hidden="true">▶</span>播放录音</button>'}</div>${hasRecording ? `<audio data-call-recording controls preload="none" aria-label="${escapeHTML(record.name || '会员')}的通话录音" src="${escapeHTML(source)}"></audio>` : ''}</div>`;
    return `<h4>通话明细</h4><dl class="mss-freegift-call-details"><div><dt>呼叫类型</dt><dd>${escapeHTML(channel)}</dd></div>${missedAttempts}<div><dt>最后接通时间</dt><dd>${escapeHTML(call.connectedAt || '暂无记录')}</dd></div></dl>${recording}`;
  }
  function bindCallRecordings(frame) {
    const recordings = [...frame.querySelectorAll('[data-call-recording]')];
    recordings.forEach(audio => {
      const fold = audio.closest('.mss-freegift-fold');
      const status = audio.closest('.mss-freegift-recording')?.querySelector('[data-recording-status]');
      audio.addEventListener('play', () => { recordings.forEach(other => { if (other !== audio) other.pause(); }); });
      audio.addEventListener('playing', () => { if (status) status.textContent = ''; });
      audio.addEventListener('error', () => { if (status) status.textContent = '录音暂时无法播放，请稍后重试'; });
      fold?.addEventListener('toggle', () => { if (!fold.open) audio.pause(); });
    });
  }

  const birthdayPad = value => String(value).padStart(2, '0');
  const lunarMonthNames = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
  const lunarDayNames = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
  const lunarDayName = day => lunarDayNames[day - 1] || '';
  const chineseDateDigits = Object.freeze({ '0': '〇', '1': '一', '2': '二', '3': '三', '4': '四', '5': '五', '6': '六', '7': '七', '8': '八', '9': '九' });
  const lunarYearName = year => String(year).replace(/\d/g, digit => chineseDateDigits[digit]);
  const lunarYears = new Map();
  function lunarBirthdayMonths(year) {
    if (!Number.isInteger(year) || year < 1900 || year > new Date().getFullYear()) return [];
    if (lunarYears.has(year)) return lunarYears.get(year);
    try {
      const formatter = new Intl.DateTimeFormat('en-u-ca-chinese-nu-latn', { calendar: 'chinese', year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'Asia/Shanghai' });
      if (formatter.resolvedOptions().calendar !== 'chinese') return null;
      const months = [];
      // Shanghai noon avoids timezone-boundary changes; relatedYear is the lunar year's numeric label.
      for (let time = Date.UTC(year, 0, 1, 4); time < Date.UTC(year + 1, 2, 1, 4); time += 86400000) {
        const date = new Date(time);
        const parts = Object.fromEntries(formatter.formatToParts(date).map(part => [part.type, part.value]));
        if (!parts.relatedYear) return null;
        if (Number(parts.relatedYear) !== year) continue;
        const match = /^(\d{1,2})(bis)?$/.exec(parts.month);
        if (!match || Number(match[1]) < 1 || Number(match[1]) > 12) return null;
        const month = Number(match[1]), leap = Boolean(match[2]), key = birthdayPad(month) + (leap ? '-leap' : '');
        let entry = months.find(item => item.value === key);
        if (!entry) { entry = { value: key, month, leap, label: (leap ? '闰' : '') + lunarMonthNames[month - 1], days: [] }; months.push(entry); }
        entry.days.push({ value: birthdayPad(Number(parts.day)), label: lunarDayName(Number(parts.day)), solarDate: date.toISOString().slice(0, 10) });
      }
      if (!months.length) return null;
      lunarYears.set(year, months);
      return months;
    } catch { return null; }
  }
  function memberBirthday(profile = {}) {
    return {
      birthday: String(profile.birthday || '').trim(),
      birthdayCalendar: profile.birthdayCalendar === 'lunar' ? 'lunar' : 'solar',
      birthdayIsLeapMonth: profile.birthdayCalendar === 'lunar' && profile.birthdayIsLeapMonth === true
    };
  }
  function formatBirthday(profile) {
    const value = memberBirthday(profile);
    if (!value.birthday) return '';
    if (value.birthdayCalendar === 'solar') return '阳历 ' + value.birthday;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.birthday);
    if (!match) return '阴历 日期格式异常';
    const [, year, monthText, dayText] = match;
    const month = Number(monthText), day = Number(dayText);
    if (!lunarMonthNames[month - 1] || day < 1 || day > 30) return '阴历 日期格式异常';
    return `阴历 ${lunarYearName(year)}年${value.birthdayIsLeapMonth ? '闰' : ''}${lunarMonthNames[month - 1]}${lunarDayName(day)}`;
  }
  function createBirthdayEditor(form) {
    const solar = form.querySelector('[data-profile-field="birthday"]');
    const calendars = [...form.querySelectorAll('[data-birthday-calendar]')];
    const solarPanel = form.querySelector('[data-birthday-solar]');
    const lunarPanel = form.querySelector('[data-birthday-lunar]');
    const year = form.querySelector('[data-lunar-year]'), month = form.querySelector('[data-lunar-month]'), day = form.querySelector('[data-lunar-day]');
    const hint = form.querySelector('[data-birthday-hint]');
    const lunarFields = [year, month, day];
    let months = [];
    const isLunar = () => calendars.some(field => field.checked && field.value === 'lunar');
    const today = () => { const date = new Date(); return `${date.getFullYear()}-${birthdayPad(date.getMonth() + 1)}-${birthdayPad(date.getDate())}`; };
    const yearChoices = () => {
      const currentYear = new Date().getFullYear();
      return Array.from({ length: currentYear - 1899 }, (_, index) => {
        const value = String(currentYear - index);
        return { value, label: `${lunarYearName(value)}年` };
      });
    };
    const options = (field, values, placeholder) => {
      const previous = field.value;
      field.innerHTML = `<option value="">${placeholder}</option>` + values.map(item => `<option value="${escapeHTML(item.value)}">${escapeHTML(item.label)}</option>`).join('');
      field.value = values.some(item => item.value === previous) ? previous : '';
    };
    const sync = () => {
      const lunar = isLunar();
      solarPanel.hidden = lunar; lunarPanel.hidden = !lunar;
      solar.disabled = lunar; solar.required = !lunar; solar.max = today();
      options(year, yearChoices(), '出生年份');
      months = year.value ? lunarBirthdayMonths(Number(year.value)) : [];
      options(month, months || [], '月份');
      const selected = months?.find(item => item.value === month.value);
      options(day, selected?.days.filter(item => item.solarDate <= today()) || [], '日期');
      year.disabled = !lunar;
      month.disabled = !lunar || !months?.length;
      day.disabled = !lunar || !selected;
      [solar, ...lunarFields].forEach(field => { field.required = !field.disabled; field.setCustomValidity(''); });
      hint.textContent = lunar && months === null ? '当前浏览器暂不支持阴历，请更换浏览器填写；不会自动改为阳历。' : '只需填写一种生日，切换历法不会自动换算。';
    };
    const set = (profile = {}) => {
      const saved = memberBirthday(profile), birthdayDraft = profile._birthdayDraft;
      calendars.forEach(field => { field.checked = field.value === saved.birthdayCalendar; });
      const [savedYear, savedMonth, savedDay] = saved.birthday.split('-');
      solar.value = birthdayDraft ? birthdayDraft.solar : saved.birthdayCalendar === 'solar' ? saved.birthday : '';
      options(year, yearChoices(), '出生年份');
      year.value = birthdayDraft ? birthdayDraft.year : saved.birthdayCalendar === 'lunar' ? savedYear || '' : '';
      month.value = ''; day.value = '';
      sync();
      month.value = birthdayDraft ? birthdayDraft.month : saved.birthdayCalendar === 'lunar' && savedMonth ? savedMonth + (saved.birthdayIsLeapMonth ? '-leap' : '') : '';
      sync();
      day.value = birthdayDraft ? birthdayDraft.day : saved.birthdayCalendar === 'lunar' ? savedDay || '' : '';
      sync();
    };
    const read = () => {
      const lunar = isLunar();
      return {
        birthdayCalendar: lunar ? 'lunar' : 'solar',
        birthday: lunar ? year.value && month.value && day.value ? `${Number(year.value)}-${month.value.slice(0, 2)}-${day.value}` : '' : solar.value,
        birthdayIsLeapMonth: lunar && month.value.endsWith('-leap'),
        // Unsubmitted values remain only in this card's draft, never in its saved profile.
        _birthdayDraft: { solar: solar.value, year: year.value, month: month.value, day: day.value }
      };
    };
    const validate = () => {
      if (!isLunar()) return;
      months = lunarBirthdayMonths(Number(year.value));
      const selected = months?.find(item => item.value === month.value);
      const selectedDay = selected?.days.find(item => item.value === day.value && item.solarDate <= today());
      year.setCustomValidity(months === null ? '当前浏览器不支持阴历，请更换浏览器填写' : !months.length ? '请填写有效的阴历出生年份' : '');
      month.setCustomValidity(!month.disabled && !selected ? '请选择阴历月份' : '');
      day.setCustomValidity(!day.disabled && !selectedDay ? '请选择有效的阴历日期，生日不能晚于今天' : '');
    };
    calendars.forEach(field => field.addEventListener('change', sync));
    year.addEventListener('change', sync);
    month.addEventListener('change', sync);
    day.addEventListener('change', () => day.setCustomValidity(''));
    set();
    return { set, read, validate };
  }

  const regionGenericCities = new Set(['市辖区', '县', '省直辖县级行政区划', '自治区直辖县级行政区划']);
  function createRegionEditor(form, host) {
    const field = form.querySelector('[data-profile-field="region"]');
    const trigger = form.querySelector('[data-region-trigger]');
    const display = form.querySelector('[data-region-display]');
    const error = form.querySelector('[data-region-error]');
    const picker = host.querySelector('[data-region-picker]');
    const pickerDialog = picker.querySelector('[data-region-picker-dialog]');
    const pickerTitle = picker.querySelector('[data-region-title]');
    const options = picker.querySelector('[data-region-options]');
    const status = picker.querySelector('[data-region-status]');
    const confirmButton = picker.querySelector('[data-region-confirm]');
    const stepButtons = [...picker.querySelectorAll('[data-region-step]')];
    const reviewDialog = host.querySelector('.mss-freegift-review-dialog');
    const data = Array.isArray(window.MerchantRegionData) ? window.MerchantRegionData : [];
    const emptySelection = () => ({ province: '', city: '', district: '' });
    let committed = { ...emptySelection(), text: '' };
    let draft = emptySelection();
    let step = 'province';
    let previousDialogInert = false;

    const provinceFor = value => data.find(item => item.code === value);
    const cityFor = (provinceCode, value) => provinceFor(provinceCode)?.children?.find(item => item.code === value);
    const districtFor = (provinceCode, cityCode, value) => cityFor(provinceCode, cityCode)?.children?.find(item => item.code === value);
    const selectedNodes = (selection = draft) => {
      const province = provinceFor(selection.province);
      const city = cityFor(selection.province, selection.city);
      const district = districtFor(selection.province, selection.city, selection.district);
      return { province, city, district };
    };
    const isComplete = (selection = draft) => {
      const { province, city, district } = selectedNodes(selection);
      return Boolean(province && city && (city.children?.length ? district : true));
    };
    const formatSelection = selection => {
      const { province, city, district } = selectedNodes(selection);
      return [province?.name, city && !regionGenericCities.has(city.name) ? city.name : '', district?.name].filter(Boolean).join(' / ');
    };
    const matchSaved = value => {
      const raw = String(value || '').trim();
      if (!raw) return null;
      const normalized = raw.replace(/\s*\/\s*/g, '/').replace(/\s+/g, '');
      for (const province of data) for (const city of province.children || []) for (const district of city.children || []) {
        const full = `${province.name}/${city.name}/${district.name}`.replace(/\s+/g, '');
        const compact = `${province.name}${city.name}${district.name}`.replace(/\s+/g, '');
        const short = `${province.name}/${district.name}`.replace(/\s+/g, '');
        const shortCompact = `${province.name}${district.name}`.replace(/\s+/g, '');
        if (normalized === full || normalized === compact || (regionGenericCities.has(city.name) && (normalized === short || normalized === shortCompact))) {
          return { province: province.code, city: city.code, district: district.code };
        }
      }
      return null;
    };
    const renderTrigger = () => {
      display.textContent = committed.text || '省 / 市 / 区';
      display.classList.toggle('is-placeholder', !committed.text);
    };
    const stepName = key => ({ province: '省份', city: '城市', district: '区县' })[key];
    const itemsForStep = () => {
      if (step === 'province') return data;
      if (step === 'city') return provinceFor(draft.province)?.children || [];
      return cityFor(draft.province, draft.city)?.children || [];
    };
    const render = () => {
      const nodes = selectedNodes();
      const cityStepLabel = nodes.city && regionGenericCities.has(nodes.city.name) ? (nodes.city.name === '市辖区' || nodes.city.name === '县' ? '直辖市' : '省直辖') : nodes.city?.name;
      const values = { province: nodes.province?.name, city: cityStepLabel, district: nodes.district?.name };
      stepButtons.forEach(button => {
        const key = button.dataset.regionStep;
        button.textContent = values[key] || stepName(key);
        button.title = values[key] || stepName(key);
        button.disabled = key === 'city' ? !nodes.province : key === 'district' ? !nodes.city : false;
        button.classList.toggle('is-current', step === key);
        if (step === key) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current');
      });
      const items = itemsForStep();
      const selectedCode = draft[step];
      options.setAttribute('aria-label', `请选择${stepName(step)}`);
      options.innerHTML = items.length ? items.map(item => `<button type="button" data-region-code="${escapeHTML(item.code)}" role="radio" aria-checked="${item.code === selectedCode}" title="${escapeHTML(item.name)}"><span>${escapeHTML(item.name)}</span><i aria-hidden="true">✓</i></button>`).join('') : '<p class="mss-region-picker-empty">当前层级暂无可选地区</p>';
      const prompt = step === 'province' ? '请选择省份' : step === 'city' ? `已选择 ${nodes.province?.name || ''}，请选择城市` : isComplete() ? `已选择 ${formatSelection(draft)}` : `已选择 ${formatSelection(draft)}，请选择区县`;
      status.textContent = prompt;
      confirmButton.disabled = !isComplete();
    };
    const go = nextStep => {
      if (!['province', 'city', 'district'].includes(nextStep)) return false;
      if (nextStep === 'city' && !draft.province || nextStep === 'district' && !draft.city) return false;
      step = nextStep;
      render();
      return true;
    };
    const select = code => {
      const selected = itemsForStep().find(item => item.code === String(code));
      if (!selected) return false;
      if (step === 'province') {
        draft = { province: selected.code, city: '', district: '' };
        const cities = selected.children || [];
        if (cities.length === 1 && regionGenericCities.has(cities[0].name)) {
          draft.city = cities[0].code;
          step = cities[0].children?.length ? 'district' : 'city';
        } else step = 'city';
      } else if (step === 'city') {
        draft.city = selected.code;
        draft.district = '';
        step = selected.children?.length ? 'district' : 'city';
      } else draft.district = selected.code;
      render();
      const nextOption = options.querySelector(`[data-region-code="${selected.code}"]`) || options.querySelector('[data-region-code]');
      nextOption?.focus({ preventScroll: true });
      return true;
    };
    const close = (save = false, restoreFocus = true) => {
      if (picker.hidden) return false;
      if (save) {
        if (!isComplete()) return false;
        committed = { ...draft, text: formatSelection(draft) };
        field.value = committed.text;
        trigger.setAttribute('aria-invalid', 'false');
        error.textContent = '';
        error.hidden = true;
        renderTrigger();
      }
      picker.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      reviewDialog.inert = previousDialogInert;
      if (restoreFocus) trigger.focus({ preventScroll: true });
      return true;
    };
    const open = () => {
      if (!picker.hidden) return false;
      draft = committed.province ? { province: committed.province, city: committed.city, district: committed.district } : emptySelection();
      step = draft.city ? 'district' : draft.province ? 'city' : 'province';
      previousDialogInert = reviewDialog.inert;
      reviewDialog.inert = true;
      picker.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      render();
      pickerTitle.focus({ preventScroll: true });
      return true;
    };
    const set = (profile = {}) => {
      if (!picker.hidden) close(false, false);
      const raw = String(profile.region || '').trim();
      const matched = matchSaved(raw);
      committed = matched ? { ...matched, text: formatSelection(matched) } : { ...emptySelection(), text: raw };
      field.value = committed.text;
      trigger.setAttribute('aria-invalid', 'false');
      error.textContent = '';
      error.hidden = true;
      renderTrigger();
    };
    const read = () => ({ region: field.value.trim() });
    const validate = () => {
      const valid = Boolean(field.value.trim());
      trigger.setAttribute('aria-invalid', String(!valid));
      error.textContent = valid ? '' : data.length ? '请选择省、市、区' : '地区数据未加载，请刷新后重试';
      error.hidden = valid;
      return valid;
    };
    trigger.addEventListener('click', open);
    options.addEventListener('click', event => {
      const option = event.target.closest?.('[data-region-code]');
      if (option) select(option.dataset.regionCode);
    });
    stepButtons.forEach(button => button.addEventListener('click', () => go(button.dataset.regionStep)));
    picker.querySelectorAll('[data-region-cancel]').forEach(button => button.addEventListener('click', () => close(false)));
    confirmButton.addEventListener('click', () => close(true));
    picker.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(false); return; }
      if (event.key !== 'Tab') return;
      const focusable = [...picker.querySelectorAll('button')].filter(element => !element.disabled && !element.hidden && element.tabIndex !== -1);
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    });
    set();
    return { set, read, validate, open, cancel: () => close(false), confirm: () => close(true), select, go, state: () => ({ ...draft, step, open: !picker.hidden, complete: isComplete() }) };
  }
  function create({ root, byKind, runtimeFrame, showFrame, refreshIcons, icon, openAudit, showToast, openSetting, canReviewCommission = true }) {
    const states = new Map();
    const stateFor = mode => {
      if (!states.has(mode)) states.set(mode, { filters: {}, keyword: '' });
      return states.get(mode);
    };
    const criteriaFor = (mode, filters) => ({ ...filters, ...modes[mode].base });
    const cloneFilters = filters => Object.fromEntries(Object.entries(filters).map(([key, value]) => [key, Array.isArray(value) ? [...value] : value]));
    const choiceValues = (mode, key) => {
      if (key === undefined) { key = mode; mode = 'advanced'; }
      const values = isPersonField(key)
        ? [...new Set(getRecords().map(record => record[key]).filter(value => value && !['待审核', '未记录'].includes(value)))]
        : fields[key].values;
      if (key === 'activity' && modes[mode].base.zombieOnly) return ['', ...zombieLevels];
      return ['', ...values];
    };
    const choiceLabel = (mode, key, value) => {
      if (!value) return key === 'activity' && modes[mode].base.zombieOnly ? '全部僵尸粉' : '不限';
      if (key === 'orderMonth') return value.replace(/^(\d{4})-(\d{2})$/, '$1年$2月');
      return value;
    };
    const choiceSelected = (mode, filters, key, value) => {
      const selected = selectedValues(filters[key]);
      return value ? selected.includes(value) : selected.length === 0;
    };
    function selectChoice(mode, filters, key, value) {
      const current = selectedValues(filters[key]);
      if (!value) { delete filters[key]; return; }
      // “全部僵尸粉”是汇总范围，与具体僵尸粉等级互斥；专属页用“不选具体等级”表示全部。
      if (key === 'activity' && value === '全部僵尸粉') {
        if (current.includes(value)) delete filters[key]; else filters[key] = [value];
        return;
      }
      const available = key === 'activity' ? current.filter(item => item !== '全部僵尸粉') : current;
      const next = available.includes(value) ? available.filter(item => item !== value) : [...available, value];
      if (next.length) filters[key] = next; else delete filters[key];
    }
    const cardForRecord = record => [...(byKind('runtime-audit-free-gift')?.querySelectorAll('.mss-freegift-card') || [])]
      .find(card => card.dataset.recordId === record.id);
    function getRecords() {
      return records.map(record => {
        const card = cardForRecord(record);
        if (!card) return record;
        return {
          ...record,
          status: card.querySelector('.mss-freegift-state')?.textContent || record.status,
          reviewer: card.querySelector('[data-reviewer]')?.textContent || record.reviewer,
          reviewedAt: card.querySelector('[data-reviewed-at]')?.textContent || record.reviewedAt,
          rejectionReason: card.dataset.rejectionReason || record.rejectionReason,
          description: card.querySelector('.mss-freegift-description')?.textContent?.replace(/^商品描述[：:]\s*/, '') || record.description,
          giftStats: [...(card.querySelectorAll?.('.mss-freegift-fold-stats > div') || [])].map(item => ({ label: item.querySelector('span')?.textContent, value: item.querySelector('b')?.textContent })).filter(item => item.label && item.value)
        };
      });
    }
    const resultsFor = (mode, filters = stateFor(mode).filters, keyword = stateFor(mode).keyword) => filterRecords(getRecords(), criteriaFor(mode, filters), keyword);
    const statusClass = status => status === '已通过' ? 'is-approved' : status === '未通过' ? 'is-rejected' : '';
    const reviewBadge = record => `<em class="mss-fq-review ${statusClass(record.status)}">${escapeHTML(record.status)}</em>`;
    function returnToAudit() {
      const frame = byKind('runtime-audit-free-gift');
      if (frame) showFrame(frame); else openAudit();
      byKind('runtime-audit-free-gift')?.querySelector('.mss-freegift-pro-open')?.focus({ preventScroll: true });
    }

    function showPanel(frame, trigger, title, subtitle, content, footer = '', isFilters = false) {
      const phone = frame.querySelector('.mss-phone');
      const layer = document.createElement('div');
      layer.className = 'mss-fq-layer';
      layer.innerHTML = `<button type="button" class="mss-fq-shade" tabindex="-1" aria-label="关闭${escapeHTML(title)}"></button><aside class="mss-fq-panel${isFilters ? ' is-filters' : ''}" role="dialog" aria-modal="true" aria-label="${escapeHTML(title)}"><header class="mss-fq-panel-head"><div><h3>${escapeHTML(title)}</h3><p>${escapeHTML(subtitle)}</p></div><button type="button" class="mss-fq-icon-button" data-panel-close aria-label="关闭${escapeHTML(title)}">${icon('x')}</button></header><div class="mss-fq-panel-body">${content}</div>${footer ? `<footer class="mss-fq-panel-foot">${footer}</footer>` : ''}</aside>`;
      const background = [...phone.children].map(item => [item, item.inert]);
      background.forEach(([item]) => { item.inert = true; });
      phone.appendChild(layer);
      trigger?.setAttribute('aria-expanded', 'true');
      let closed = false;
      const close = (restoreFocus = true) => {
        if (closed) return;
        closed = true;
        layer.remove();
        background.forEach(([item, inert]) => { item.inert = inert; });
        trigger?.setAttribute('aria-expanded', 'false');
        if (restoreFocus && trigger?.isConnected) trigger.focus({ preventScroll: true });
      };
      layer.querySelector('[data-panel-close]').addEventListener('click', () => close());
      layer.querySelector('.mss-fq-shade').addEventListener('click', () => close());
      layer.addEventListener('keydown', event => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
        if (event.key === 'Tab') {
          const focusable = [...layer.querySelectorAll('aside button, aside input, aside select')].filter(item => !item.disabled && item.getClientRects().length);
          const first = focusable[0], last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        }
      });
      refreshIcons();
      layer.querySelector('[data-panel-close]').focus({ preventScroll: true });
      return { layer, close };
    }

    function openOtherPush(target, trigger, sourceFrame, contextLabel = '审核申请') {
      const record = typeof target === 'string' ? getRecords().find(item => item.id === target) : target;
      const frame = sourceFrame || byKind('runtime-audit-free-gift');
      if (!record || !frame) return false;
      const name = record.name || record.actor || '会员';
      const phone = record.phone || '手机号未记录';
      const pushLabel = pushLabelFor(contextLabel);
      const history = pushHistoryFor(record, contextLabel);
      const recordsHTML = history.map(item => `<article class="mss-other-push-record" data-other-push-record role="listitem"><header><span>${icon(item.icon)}</span><div><b>${escapeHTML(item.channel)}</b><small>${escapeHTML(item.content)}</small></div></header><dl><div><dt>发送时间</dt><dd>${escapeHTML(item.sentAt)}</dd></div><div><dt>状态</dt><dd><strong class="is-${item.status === '成功' ? 'success' : 'failed'}">${escapeHTML(item.status)}</strong></dd></div><div><dt>发送结果</dt><dd>${escapeHTML(item.result)}</dd></div></dl></article>`).join('');
      const historyHTML = history.length ? `<div class="mss-other-push-records" role="list">${recordsHTML}</div>` : `<div class="mss-other-push-empty" role="status">${icon('inbox')}<b>暂无推送记录</b><span>本次审核周期内没有${escapeHTML(pushLabel)}记录</span></div>`;
      const content = `<section class="mss-other-push" aria-label="其他推送记录查询"><p class="mss-other-push-scope">${icon('info')}<span>此处仅显示本次审核周期内的${escapeHTML(pushLabel)}记录。</span></p><dl class="mss-other-push-target"><div><dt>接收会员</dt><dd>${escapeHTML(name)}</dd></div><div><dt>登记号码</dt><dd>${escapeHTML(phone)}</dd></div><div><dt>申请编号</dt><dd>${escapeHTML(record.id || '未关联申请单号')}</dd></div></dl><div class="mss-other-push-list-head"><b>${escapeHTML(pushLabel)}记录</b><span>${history.length ? `共 ${history.length} 条` : '本周期内'}</span></div>${historyHTML}</section>`;
      const { layer, close } = showPanel(frame, trigger, '其他推送记录', `${name} · ${pushLabel}`, content, '<button type="button" class="is-primary" data-other-push-close>关闭</button>');
      layer.classList.add('is-other-push');
      layer.querySelector('[data-other-push-close]').addEventListener('click', () => close());
      return true;
    }

    function syncVisibleMemberProfile(frame, record) {
      if (!frame || !record?.id) return;
      const profile = memberProfileBasics(record);
      const cards = [...frame.querySelectorAll('.mss-freegift-card')].filter(card => (card.dataset.recordId || card.dataset.activityRecordId) === record.id);
      cards.forEach(card => {
        card.dataset.member = profile.name;
        const avatar = card.querySelector('.mss-freegift-avatar, .mss-fq-avatar');
        if (avatar) avatar.textContent = profile.name[0] || '会';
        const mainName = card.querySelector('.mss-freegift-member-name b');
        const mainLevel = card.querySelector('[data-member-level-edit]');
        const mainPhone = card.querySelector('.mss-freegift-member > div > small');
        const queryName = card.querySelector('.mss-fq-result-name b');
        const queryPhone = card.querySelector('.mss-fq-result-name small');
        if (mainName) mainName.textContent = profile.name;
        if (mainLevel) {
          mainLevel.textContent = profile.level;
          mainLevel.className = `is-level ${memberLevelTone(profile.level)}`;
          mainLevel.setAttribute('aria-label', `${profile.level}，${memberLevelMeaning(profile.level)}，点击修改会员等级`);
          mainLevel.title = `${memberLevelMeaning(profile.level)} · 点击修改`;
        }
        if (mainPhone) { if(mainPhone.firstChild?.nodeType===3)mainPhone.firstChild.nodeValue=profile.phone+' ';else mainPhone.textContent=profile.phone;mainPhone.querySelectorAll('[data-phone-list]').forEach(b=>b.dataset.phoneList=[profile.phone,...b.dataset.phoneList.split('|').slice(1)].join('|')); }
        if (queryName) queryName.textContent = profile.name;
        if (queryPhone) queryPhone.textContent = profile.phone;
        const typeTag = card.querySelector('.mss-freegift-member-tags .is-type, .mss-fq-result-tags span:first-child');
        const levelTag = card.querySelector('.mss-fq-result-tags .is-level');
        const store = card.querySelector('.mss-freegift-member-store span:first-child b');
        if (typeTag) typeTag.textContent = profile.memberType;
        if (levelTag) levelTag.textContent = profile.level;
        if (store) store.textContent = profile.memberStore;
        card.dataset.phoneStatus = profile.phoneStatus;
        const memberContext = card.querySelector('[data-member-context]');
        if (memberContext) memberContext.innerHTML = renderMemberContext(record);
        card.querySelector('.mss-freegift-more')?.setAttribute('aria-label', `打开${profile.name}的详情与操作抽屉`);
      });
    }

    const profileChoiceFieldHTML = (name, label, values, selected) => {
      const choices = [...new Set([...values, selected].filter(Boolean))];
      return `<div class="mss-freegift-review-field mss-profile-choice-field"><span><i class="mss-freegift-review-required">*</i>${escapeHTML(label)}</span><div class="mss-profile-choice" data-profile-choice><input type="hidden" name="${escapeHTML(name)}" value="${escapeHTML(selected)}"><button type="button" class="mss-profile-choice-trigger" data-profile-choice-trigger aria-haspopup="listbox" aria-expanded="false" aria-label="${escapeHTML(label)}：${escapeHTML(selected)}"><span data-profile-choice-current>${escapeHTML(selected)}</span>${icon('chevron-down')}</button><div class="mss-profile-choice-menu" data-profile-choice-menu role="listbox" aria-label="选择${escapeHTML(label)}" hidden>${choices.map(value => `<button type="button" data-profile-choice-option data-value="${escapeHTML(value)}" role="option" aria-selected="${String(value === selected)}" class="${value === selected ? 'is-selected' : ''}"><span>${escapeHTML(value)}</span><i aria-hidden="true">✓</i></button>`).join('')}</div></div></div>`;
    };
    const profileStatusFieldHTML = profile => {
      const options = (name, values, selected) => values.map(value => `<label><input type="radio" name="${escapeHTML(name)}" value="${escapeHTML(value)}"${value === selected ? ' checked' : ''}><span>${escapeHTML(value)}</span></label>`).join('');
      return `<section class="mss-profile-status-editor" aria-labelledby="member-status-title"><div class="mss-profile-status-title"><b id="member-status-title">会员状态</b><small>审核人员可根据核实结果手动修改</small></div><div class="mss-profile-status-group"><span>号码状态</span><div class="mss-profile-status-options is-phone" role="radiogroup" aria-label="号码状态">${options('phoneStatus', PHONE_STATUSES, profile.phoneStatus)}</div></div><div class="mss-profile-status-group"><span>会员归属</span><div class="mss-profile-status-options is-locality" role="radiogroup" aria-label="会员归属">${options('locality', MEMBER_LOCALITIES, profile.locality)}</div></div></section>`;
    };
    const bindProfileChoices = form => {
      const choices = [...form.querySelectorAll('[data-profile-choice]')];
      const closeAll = except => choices.forEach(choice => {
        if (choice === except) return;
        choice.querySelector('[data-profile-choice-menu]').hidden = true;
        choice.querySelector('[data-profile-choice-trigger]').setAttribute('aria-expanded', 'false');
      });
      const sync = () => choices.forEach(choice => {
        const input = choice.querySelector('input[type="hidden"]');
        const trigger = choice.querySelector('[data-profile-choice-trigger]');
        choice.querySelector('[data-profile-choice-current]').textContent = input.value;
        trigger.setAttribute('aria-label', `${choice.parentElement.firstElementChild.textContent.replace('*', '').trim()}：${input.value}`);
        choice.querySelectorAll('[data-profile-choice-option]').forEach(option => {
          const selected = option.dataset.value === input.value;
          option.classList.toggle('is-selected', selected);
          option.setAttribute('aria-selected', String(selected));
        });
      });
      choices.forEach(choice => {
        const input = choice.querySelector('input[type="hidden"]');
        const trigger = choice.querySelector('[data-profile-choice-trigger]');
        const menu = choice.querySelector('[data-profile-choice-menu]');
        trigger.addEventListener('click', () => {
          const opening = menu.hidden;
          closeAll(choice);
          menu.hidden = !opening;
          trigger.setAttribute('aria-expanded', String(opening));
          if (opening) menu.querySelector('.is-selected, [data-profile-choice-option]')?.focus({ preventScroll: true });
        });
        menu.querySelectorAll('[data-profile-choice-option]').forEach(option => option.addEventListener('click', () => {
          input.value = option.dataset.value;
          sync();
          menu.hidden = true;
          trigger.setAttribute('aria-expanded', 'false');
          trigger.focus({ preventScroll: true });
        }));
        menu.addEventListener('keydown', event => {
          const options = [...menu.querySelectorAll('[data-profile-choice-option]')];
          const index = options.indexOf(document.activeElement);
          if (event.key === 'Escape') { event.preventDefault(); menu.hidden = true; trigger.setAttribute('aria-expanded', 'false'); trigger.focus({ preventScroll: true }); }
          else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); options[(index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length]?.focus({ preventScroll: true }); }
        });
      });
      form.addEventListener('click', event => { if (!event.target.closest('[data-profile-choice]')) closeAll(); });
      sync();
      return { sync, closeAll };
    };

    const profileRegionFieldHTML = (region = '', address = '') => `<div class="mss-freegift-review-field mss-profile-region-field"><span>所在地区</span><div class="mss-profile-region" data-profile-region><input type="hidden" name="region" value="${escapeHTML(region)}"><button type="button" class="mss-profile-choice-trigger mss-profile-region-trigger" data-profile-region-trigger aria-haspopup="listbox" aria-expanded="false"><span class="${region ? '' : 'is-placeholder'}" data-profile-region-current>${escapeHTML(region || '省 / 市 / 区县')}</span>${icon('chevron-down')}</button><div class="mss-profile-region-menu" data-profile-region-menu hidden><div class="mss-profile-region-steps" aria-label="地区层级"><button type="button" class="is-current" data-profile-region-step="province">省份</button><button type="button" data-profile-region-step="city" disabled>城市</button><button type="button" data-profile-region-step="district" disabled>区县</button></div><div class="mss-profile-region-options" data-profile-region-options role="listbox" aria-label="选择省份"></div><p class="mss-profile-region-hint" data-profile-region-hint>请选择省份</p></div></div></div><label class="mss-freegift-review-field"><span>详细地址</span><input name="address" value="${escapeHTML(address)}" maxlength="80" placeholder="街道、门牌号等"></label>`;
    const bindProfileRegion = form => {
      const root = form.querySelector('[data-profile-region]');
      if (!root) return { sync() {}, close() {} };
      const input = root.querySelector('input[name="region"]');
      const trigger = root.querySelector('[data-profile-region-trigger]');
      const current = root.querySelector('[data-profile-region-current]');
      const menu = root.querySelector('[data-profile-region-menu]');
      const options = root.querySelector('[data-profile-region-options]');
      const hint = root.querySelector('[data-profile-region-hint]');
      const steps = [...root.querySelectorAll('[data-profile-region-step]')];
      const data = Array.isArray(window.MerchantRegionData) ? window.MerchantRegionData : [];
      const genericCities = new Set(['市辖区', '县', '省直辖县级行政区划', '自治区直辖县级行政区划']);
      const empty = () => ({ province: '', city: '', district: '' });
      const provinceFor = code => data.find(item => item.code === code);
      const cityFor = (province, code) => provinceFor(province)?.children?.find(item => item.code === code);
      const nodesFor = selection => {
        const province = provinceFor(selection.province);
        const city = cityFor(selection.province, selection.city);
        const district = city?.children?.find(item => item.code === selection.district);
        return { province, city, district };
      };
      const format = selection => {
        const { province, city, district } = nodesFor(selection);
        return [province?.name, city && !genericCities.has(city.name) ? city.name : '', district?.name].filter(Boolean).join(' / ');
      };
      const matchSaved = value => {
        const normalized = String(value || '').replace(/\s*\/\s*/g, '/').replace(/\s+/g, '');
        if (!normalized) return null;
        for (const province of data) for (const city of province.children || []) for (const district of city.children || []) {
          const names = [`${province.name}/${city.name}/${district.name}`, `${province.name}${city.name}${district.name}`];
          if (genericCities.has(city.name)) names.push(`${province.name}/${district.name}`, `${province.name}${district.name}`);
          if (names.some(name => name.replace(/\s+/g, '') === normalized)) return { province: province.code, city: city.code, district: district.code };
        }
        return null;
      };
      let selection = matchSaved(input.value) || empty();
      let step = selection.city ? 'district' : selection.province ? 'city' : 'province';
      const stepLabel = key => ({ province: '省份', city: '城市', district: '区县' })[key];
      const itemsForStep = () => step === 'province' ? data : step === 'city' ? provinceFor(selection.province)?.children || [] : cityFor(selection.province, selection.city)?.children || [];
      const close = () => { menu.hidden = true; trigger.setAttribute('aria-expanded', 'false'); };
      const renderCurrent = () => {
        current.textContent = input.value || '省 / 市 / 区县';
        current.classList.toggle('is-placeholder', !input.value);
        trigger.setAttribute('aria-label', `所在地区：${input.value || '未填写'}`);
      };
      const commit = () => {
        input.value = format(selection);
        renderCurrent();
        close();
        trigger.focus({ preventScroll: true });
      };
      const render = () => {
        const nodes = nodesFor(selection);
        const values = { province: nodes.province?.name, city: nodes.city && genericCities.has(nodes.city.name) ? '直辖市' : nodes.city?.name, district: nodes.district?.name };
        steps.forEach(button => {
          const key = button.dataset.profileRegionStep;
          button.textContent = values[key] || stepLabel(key);
          button.disabled = key === 'city' ? !nodes.province : key === 'district' ? !nodes.city : false;
          button.classList.toggle('is-current', step === key);
        });
        const selectedCode = selection[step];
        const items = itemsForStep();
        options.setAttribute('aria-label', `选择${stepLabel(step)}`);
        options.innerHTML = items.length ? items.map(item => `<button type="button" data-profile-region-code="${escapeHTML(item.code)}" role="option" aria-selected="${String(item.code === selectedCode)}" class="${item.code === selectedCode ? 'is-selected' : ''}"><span>${escapeHTML(item.name)}</span><i aria-hidden="true">✓</i></button>`).join('') : '<span class="mss-profile-region-empty">暂无地区数据</span>';
        hint.textContent = step === 'province' ? '请选择省份' : step === 'city' ? `已选 ${nodes.province?.name || ''}，请选择城市` : `已选 ${[nodes.province?.name, nodes.city && !genericCities.has(nodes.city.name) ? nodes.city.name : ''].filter(Boolean).join(' / ')}，请选择区县`;
      };
      const sync = () => {
        selection = matchSaved(input.value) || empty();
        step = selection.city ? 'district' : selection.province ? 'city' : 'province';
        renderCurrent();
      };
      trigger.addEventListener('click', () => {
        const opening = menu.hidden;
        if (!opening) { close(); return; }
        sync();
        menu.hidden = false;
        trigger.setAttribute('aria-expanded', 'true');
        render();
        options.querySelector('.is-selected, [data-profile-region-code]')?.focus({ preventScroll: true });
      });
      steps.forEach(button => button.addEventListener('click', () => { if (!button.disabled) { step = button.dataset.profileRegionStep; render(); } }));
      options.addEventListener('click', event => {
        const option = event.target.closest?.('[data-profile-region-code]');
        if (!option) return;
        event.stopPropagation();
        const selected = itemsForStep().find(item => item.code === option.dataset.profileRegionCode);
        if (!selected) return;
        if (step === 'province') {
          selection = { province: selected.code, city: '', district: '' };
          const cities = selected.children || [];
          if (cities.length === 1 && genericCities.has(cities[0].name)) { selection.city = cities[0].code; step = cities[0].children?.length ? 'district' : 'city'; }
          else step = 'city';
        } else if (step === 'city') {
          selection.city = selected.code;
          selection.district = '';
          if (selected.children?.length) step = 'district'; else commit();
        } else { selection.district = selected.code; commit(); }
        if (!menu.hidden) render();
      });
      menu.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); close(); trigger.focus({ preventScroll: true }); } });
      form.addEventListener('click', event => { if (!event.target.closest('[data-profile-region]')) close(); });
      sync();
      return { sync, close };
    };

    // getRecords() 合并卡片信息时会创建副本，资料编辑需要更新原始记录。
    function openMemberProfileEditor(target, trigger, sourceFrame, contextLabel = '审核申请', onSave) {
      const record = typeof target === 'string' ? records.find(item => item.id === target) : target;
      const frame = sourceFrame || byKind('runtime-audit-free-gift');
      if (!record || !frame) return false;
      const profile = memberProfileBasics(record);
      const stores = ['中心店', '河西店', '南城店', '渠道店'];
      const content = `<form class="mss-activity-profile-form" data-member-profile-edit-form novalidate><label class="mss-freegift-review-field"><span><i class="mss-freegift-review-required">*</i>会员姓名</span><input name="name" value="${escapeHTML(profile.name)}" maxlength="20" required></label><label class="mss-freegift-review-field"><span><i class="mss-freegift-review-required">*</i>手机号</span><input name="phone" type="tel" value="${escapeHTML(profile.phone)}" maxlength="20" required></label><label class="mss-freegift-review-field"><span>详细单位</span><input name="unit" value="${escapeHTML(profile.unit)}" maxlength="80" placeholder="公司、门店或所在单位"></label>${profileChoiceFieldHTML('memberStore', '会员门店', stores, profile.memberStore)}${profileRegionFieldHTML(profile.region, profile.address)}<p class="mss-activity-profile-error" data-member-profile-edit-error hidden>请完整填写会员资料</p></form>`;
      const { layer, close } = showPanel(frame, trigger, '修改会员资料', `${profile.name} · ${contextLabel}`, content, '<button type="button" data-member-profile-edit-cancel>取消</button><button type="button" class="is-primary" data-member-profile-edit-save>保存资料</button>');
      layer.classList.add('mss-activity-profile-layer');
      const form = layer.querySelector('[data-member-profile-edit-form]');
      bindProfileChoices(form);
      bindProfileRegion(form);
      const error = layer.querySelector('[data-member-profile-edit-error]');
      layer.querySelector('[data-member-profile-edit-cancel]').addEventListener('click', () => close());
      layer.querySelector('[data-member-profile-edit-save]').addEventListener('click', () => form.requestSubmit());
      form.addEventListener('submit', event => {
        event.preventDefault();
        const values = Object.fromEntries([...form.elements].filter(field => field.name && (field.type !== 'radio' || field.checked)).map(field => [field.name, field.value]));
        if (!form.reportValidity() || !updateBasicMemberProfile(record, values)) { error.hidden = false; return; }
        syncVisibleMemberProfile(frame, record);
        close(false);
        onSave?.(record);
        showToast?.('会员资料已更新');
      });
      form.elements.name.focus({ preventScroll: true });
      return true;
    }

    function openMemberLevelEditor(target, trigger, sourceFrame, contextLabel = '审核申请', onSave) {
      const record = typeof target === 'string' ? records.find(item => item.id === target) : target;
      const frame = sourceFrame || byKind('runtime-audit-free-gift');
      if (!record || !frame) return false;
      const profile = memberProfileBasics(record);
      const selected = MEMBER_LEVELS.includes(profile.level) ? profile.level : '普通会员';
      const options = MEMBER_LEVELS.map(level => `<label class="${memberLevelTone(level)}"><input type="radio" name="level" value="${escapeHTML(level)}"${level === selected ? ' checked' : ''}><span><b>${escapeHTML(level)}</b><small>${escapeHTML(memberLevelMeaning(level))}</small></span></label>`).join('');
      const content = `<form class="mss-member-level-form" data-member-level-form><p>点击选择新的会员等级，颜色用于快速识别会员类型。</p><div class="mss-member-level-options" role="radiogroup" aria-label="选择会员等级">${options}</div></form>`;
      const { layer, close } = showPanel(frame, trigger, '修改会员等级', `${profile.name} · 当前${selected}`, content, '<button type="button" data-member-level-cancel>取消</button><button type="button" class="is-primary" data-member-level-save>确认修改</button>');
      const form = layer.querySelector('[data-member-level-form]');
      layer.querySelector('[data-member-level-cancel]').addEventListener('click', () => close());
      layer.querySelector('[data-member-level-save]').addEventListener('click', () => form.requestSubmit());
      form.addEventListener('submit', event => {
        event.preventDefault();
        const level = form.elements.level?.value;
        if (!updateMemberLevel(record, level)) return;
        globalThis.StoreOps?.logChange(record,'会员等级',selected,level);
        syncVisibleMemberProfile(frame, record);
        close(false);
        onSave?.(record);
        showToast?.(`会员等级已修改为${level}`);
        if(['普通会员','初级会员'].includes(selected)&&/^[一二三四五]级会员$/.test(level))openMemberProfileEditor(record,trigger,frame,contextLabel,onSave);
      });
      form.querySelector('input:checked')?.focus({ preventScroll: true });
      return true;
    }

    function openMemberStatusEditor(target, trigger, sourceFrame, contextLabel = '审核申请', onSave) {
      const record = typeof target === 'string' ? records.find(item => item.id === target) : target;
      const frame = sourceFrame || byKind('runtime-audit-free-gift');
      if (!record || !frame) return false;
      const profile = memberProfileBasics(record);
      const content = `<form class="mss-activity-profile-form" data-member-status-edit-form>${profileStatusFieldHTML(profile)}</form>`;
      const { layer, close } = showPanel(frame, trigger, '会员状态转换', `${profile.name} · ${contextLabel}`, content, '<button type="button" data-member-status-edit-cancel>取消</button><button type="button" class="is-primary" data-member-status-edit-save>保存状态</button>');
      const form = layer.querySelector('[data-member-status-edit-form]');
      layer.querySelector('[data-member-status-edit-cancel]').addEventListener('click', () => close());
      layer.querySelector('[data-member-status-edit-save]').addEventListener('click', () => form.requestSubmit());
      form.addEventListener('submit', event => {
        event.preventDefault();
        const phoneStatus = form.elements.phoneStatus?.value;
        const locality = form.elements.locality?.value;
        if (!PHONE_STATUSES.includes(phoneStatus) || !MEMBER_LOCALITIES.includes(locality)) return;
        globalThis.StoreOps?.logProfile(record,record,{phoneStatus,locality});
        updateMemberStatus(record, 'phoneStatus', phoneStatus);
        updateMemberStatus(record, 'locality', locality);
        syncVisibleMemberProfile(frame, record);
        close(false);
        onSave?.(record);
        showToast?.('会员状态已更新');
      });
      form.querySelector('input:checked')?.focus({ preventScroll: true });
      return true;
    }

    const queryDateText = value => parseClaimDate(value) ? value.slice(0, 10).replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$1年$2月$3日') : '请选择年 / 月 / 日';
    const renderQueryDate = (scope, value, label) => `<button type="button" class="mss-fq-date mss-fq-date-trigger" data-${scope}-date aria-label="${label}" aria-haspopup="dialog" aria-expanded="false"><span>${escapeHTML(queryDateText(value))}</span>${icon('chevron-down')}</button>`;
    function openDatePicker(frame, trigger, value, onConfirm) {
      const initial = parseClaimDate(value) || new Date();
      const pad = part => String(part).padStart(2, '0');
      const currentYear = new Date().getFullYear();
      const firstYear = Math.min(1900, initial.getFullYear());
      const lastYear = Math.max(currentYear + 10, initial.getFullYear());
      const numbers = (first, last) => Array.from({ length: last - first + 1 }, (_, index) => first + index);
      const selectOptions = (values, selected, suffix) => values.map(number => `<option value="${number}"${number === selected ? ' selected' : ''}>${number}${suffix}</option>`).join('');
      const content = `<div class="mss-fq-date-columns"><label><span>年</span><select class="mss-fq-date" data-date-year aria-label="下单年份">${selectOptions(numbers(firstYear, lastYear).reverse(), initial.getFullYear(), '年')}</select></label><label><span>月</span><select class="mss-fq-date" data-date-month aria-label="下单月份">${selectOptions(numbers(1, 12), initial.getMonth() + 1, '月')}</select></label><label><span>日</span><select class="mss-fq-date" data-date-day aria-label="下单日"></select></label></div><p class="mss-fq-date-hint" data-date-hint role="status">选择年月日后点击确定</p>`;
      const { layer, close } = showPanel(frame, trigger, '选择下单日期', '直接选择年、月、日', content, '<button type="button" data-date-clear>清除</button><button type="button" data-date-cancel>取消</button><button type="button" class="is-primary" data-date-confirm>确定</button>');
      layer.classList.toggle('is-date-picker', true);
      const year = layer.querySelector('[data-date-year]'), month = layer.querySelector('[data-date-month]'), day = layer.querySelector('[data-date-day]');
      const confirm = layer.querySelector('[data-date-confirm]');
      year.value = String(initial.getFullYear()); month.value = String(initial.getMonth() + 1);
      const read = () => {
        if (!/^\d{4}$/.test(year.value) || !/^\d{1,2}$/.test(month.value) || !/^\d{1,2}$/.test(day.value)) return '';
        const date = `${year.value}-${pad(month.value)}-${pad(day.value)}`;
        return parseClaimDate(date) ? date : '';
      };
      const sync = () => {
        const selected = read();
        confirm.disabled = !selected;
        layer.querySelector('[data-date-hint]').textContent = selected ? `已选：${queryDateText(selected)}` : '请重新选择有效日期';
      };
      const refreshDays = selected => {
        const days = numbers(1, new Date(Number(year.value), Number(month.value), 0).getDate());
        day.innerHTML = '<option value="">选择日</option>' + selectOptions(days, Number(selected), '日');
        day.value = days.includes(Number(selected)) ? String(Number(selected)) : '';
        sync();
      };
      year.addEventListener('change', () => refreshDays(day.value));
      month.addEventListener('change', () => refreshDays(day.value));
      day.addEventListener('change', sync);
      let confirmed = false;
      const finish = date => {
        if (confirmed || !layer.isConnected) return;
        confirmed = true;
        close();
        onConfirm(date);
      };
      confirm.addEventListener('click', () => { const date = read(); if (date) finish(date); else sync(); });
      layer.querySelector('[data-date-clear]').addEventListener('click', () => finish(''));
      layer.querySelector('[data-date-cancel]').addEventListener('click', () => close());
      refreshDays(initial.getDate());
    }

    function openNavigation(frame, trigger) {
      const tiles = Object.entries(modes).filter(([key]) => key !== 'advanced').map(([key, config]) => {
        const count = filterRecords(getRecords(), config.base).length;
        const subtitle = key === 'reviewer' ? '处理申请审核的人' : key === 'service' ? '引导会员扫码的人' : key === 'level' ? '各等级申请明细' : key === 'time' ? '按下单日期定位' : `${count} 条示例申请`;
        return `<button type="button" data-query-mode="${key}"><span>${icon(config.icon)}</span><div><b>${config.nav || config.title}</b><small>${subtitle}</small></div></button>`;
      }).join('');
      const settingSection = canReviewCommission ? `<section class="mss-seat-nav-complete mss-seat-nav-settings"><header><strong>设置</strong><small>所有修改与条件设置统一放在导航最底部</small></header><div class="mss-seat-nav-grid"><button type="button" data-freegift-setting><span>${icon('gift')}</span><div><b>免费礼品设置</b><small>修改礼品、适用门店与领取规则</small></div></button></div></section>` : '';
      const { layer, close } = showPanel(frame, trigger, '专业查询', '免费礼品申请 · 按维度快速进入', `<button type="button" class="mss-fq-nav-feature" data-query-mode="advanced"><span>${icon('sliders-horizontal')}</span><div><b>高级组合查询</b><small>会员条件＋审核人＋服务人员，自由组合</small></div>${icon('chevron-right')}</button><h4 class="mss-fq-nav-heading">专属查询页面</h4><div class="mss-fq-nav-grid">${tiles}</div><p class="mss-fq-nav-note">各入口进入独立查询页，可继续增加条件缩小范围。</p>${settingSection}`);
      layer.querySelectorAll('[data-query-mode]').forEach(button => button.addEventListener('click', () => { close(false); openPage(button.dataset.queryMode, button.dataset.queryMode === 'advanced'); }));
      layer.querySelector('[data-freegift-setting]')?.addEventListener('click', () => {
        close(false);
        openSetting?.('免费礼品设置', true, 'runtime-audit-free-gift');
      });
    }

    function renderChoice(mode, key, value, selected, count, extra = '') {
      const label = choiceLabel(mode, key, value);
      return `<button type="button" data-field="${key}" data-value="${escapeHTML(value)}" data-multi-choice ${!value ? 'data-clear-choice ' : ''}class="${selected ? 'is-active' : ''}" aria-pressed="${selected}" aria-label="${escapeHTML(label)}${count === undefined ? '' : `，${count} 条`}" ${extra}><span class="mss-fq-choice-copy"><span class="mss-fq-choice-label">${escapeHTML(label)}</span>${count === undefined ? '' : `<small>${count} 条</small>`}</span><span class="mss-fq-choice-check" aria-hidden="true">✓</span></button>`;
    }
    function renderPrimaryLevelChoices(mode, extra = false) {
      const state = stateFor(mode), key = 'level', values = choiceValues(mode, key);
      const buttons = values.map(value => renderChoice(mode, key, value, choiceSelected(mode, state.filters, key, value), resultsFor(mode, { ...state.filters, [key]: value ? [value] : [] }).length)).join('');
      const content = `<h3>${extra ? '会员等级（可多选）' : '选择会员等级'}</h3><p>${extra ? '同组匹配任意等级，数量随当前条件变化。' : '可多选，同组匹配任意一项；数量为每项申请数。'}</p><div class="mss-fq-choices mss-fq-multi-grid mss-fq-level-choices">${buttons}</div>`;
      return extra ? `<section class="mss-fq-extra-level" aria-label="会员等级查询条件">${content}</section>` : content;
    }
    function primaryChoices(mode) {
      const config = modes[mode], state = stateFor(mode), key = config.primary;
      if (key === 'level') return renderPrimaryLevelChoices(mode);
      let content = '';
      if (key === 'date') content = `<h3>选择下单日期</h3>${renderQueryDate('primary', state.filters.date, '下单日期（年月日）')}`;
      else {
        const values = choiceValues(mode, key);
        const renderPrimaryChoice = value => renderChoice(mode, key, value, choiceSelected(mode, state.filters, key, value), resultsFor(mode, { ...state.filters, [key]: value ? [value] : [] }).length);
        if (key === 'type') content = `<h3>选择会员类型</h3><p>可多选，同组匹配任意一项；数量为每项申请数。</p><div class="mss-fq-choices mss-fq-multi-grid mss-fq-type-choices">${values.map(renderPrimaryChoice).join('')}</div>`;
        else if (mode === 'zombie') content = `<h3>${fields.activity.label}</h3><p>可多选具体等级，同组匹配任意一项；未关注公众号不等于僵尸粉。</p><div class="mss-fq-choices mss-fq-multi-grid mss-fq-zombie-choices">${values.map(value => renderChoice(mode, key, value, choiceSelected(mode, state.filters, key, value))).join('')}</div>`;
        else {
          const description = `<p>${fields[key].hint ? escapeHTML(fields[key].hint) + ' ' : ''}可多选，同组匹配任意${isPersonField(key) ? '一人' : '一项'}；数量为每项申请数。</p>`;
          content = `<h3>选择${fields[key].label}</h3>${description}<div class="mss-fq-choices mss-fq-multi-grid${isPersonField(key) ? ' mss-fq-person-choices' : ''}">${values.map(renderPrimaryChoice).join('')}</div>`;
        }
      }
      return content + (extraLevelModes.has(mode) ? renderPrimaryLevelChoices(mode, true) : '');
    }
    function renderZombieStats() {
      const state = stateFor('zombie');
      return `<span>统计</span><dl>${fields.activity.values.map(value => `<div data-zombie-stat="${escapeHTML(value)}"><dt>${escapeHTML(value.replace('僵尸粉', ''))}</dt><dd><b>${resultsFor('zombie', { ...state.filters, activity: value }).length}</b><small>条</small></dd></div>`).join('')}</dl>`;
    }
    function renderCriteria(mode) {
      const config = modes[mode], state = stateFor(mode);
      const fixed = Object.entries(config.base).map(([key, value]) => `<span class="mss-fq-tag">${icon('lock-keyhole')}${key === 'zombieOnly' ? '仅僵尸粉' : escapeHTML(value)}</span>`);
      const selected = Object.entries(state.filters).filter(([key, value]) => hasFilterValue(value) && key !== 'status' && !(key in config.base)).flatMap(([key, value]) => {
        const multiple = key in fields;
        return (multiple ? selectedValues(value) : [value]).map(item => {
          const label = multiple ? `${fields[key].label}：${choiceLabel(mode, key, item)}` : `下单日期：${queryDateText(item)}`;
          return `<button type="button" class="mss-fq-tag" data-remove-field="${key}" ${multiple ? `data-remove-value="${escapeHTML(item)}" ` : ''}aria-label="移除${escapeHTML(label)}条件">${escapeHTML(label)}${icon('x')}</button>`;
        });
      });
      return fixed.concat(selected).join('') || '<span>未限制条件 · 可组合缩小范围</span>';
    }
    function renderRecord(record) {
      const reviewed = ['已通过', '未通过'].includes(record.status);
      const row = (label, value) => `<div><dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value || '未记录')}</dd></div>`;
      const claimDates = record.claim.split(' 至 ');
      const followText = record.followed === true ? '已关注' : record.followed === false ? '未关注' : '未记录';
      // 与审核首页共用卡片样式；查询只读，不复制或绕过首页的审核流程。
      return `<article class="mss-fq-result-card mss-freegift-card ${statusClass(record.status)}${reviewed ? ' is-reviewed' : ''}" data-record-id="${escapeHTML(record.id)}" aria-label="${escapeHTML(record.name)}的礼品申请">
        <div class="mss-freegift-card-main">
          <header class="mss-freegift-card-head"><em class="mss-freegift-state">${escapeHTML(record.status)}</em><small>会员礼品申请</small><button type="button" class="mss-freegift-more" data-query-more="${escapeHTML(record.id)}" aria-label="查看${escapeHTML(record.name)}的更多信息" aria-haspopup="dialog" aria-expanded="false">${icon('ellipsis')}</button></header>
          <p class="mss-audit-application-id">申请编号：<b>${escapeHTML(record.id.toUpperCase())}</b></p>
          <div class="mss-freegift-product"><span>${icon(record.gift === '水润修护体验装' ? 'sparkles' : 'package-open')}</span><div><b>${escapeHTML(record.gift)}</b><small>本次领取门店 · ${escapeHTML(record.claimStore?.name || record.store || '未记录')}</small></div></div>
          <div class="mss-freegift-member"><span class="mss-freegift-avatar">${escapeHTML(record.name[0])}</span><div><span class="mss-freegift-member-name">${renderMemberName(record)}</span><small>${escapeHTML(record.phone)}</small></div><button type="button" class="mss-freegift-contact" data-query-contact="${escapeHTML(record.id)}" aria-label="联系${escapeHTML(record.name)}" aria-haspopup="dialog" aria-expanded="false">${icon('phone')}<span>联系</span></button></div>
          ${renderMemberContext(record)}
          <dl class="mss-freegift-follow-info"><dt>公众号关注</dt><dd><b class="mss-freegift-follow-status${record.followed === true ? ' is-followed' : ''}" data-card-follow>${followText}</b></dd></dl>
          <dl class="mss-activity-decision mss-freegift-claim-audit" aria-label="领取申请核验"><div><dt>领取入口</dt><dd class="is-emphasis">${escapeHTML(record.claimEntry || '未记录')}</dd></div></dl>
          <dl class="mss-freegift-audit-meta" aria-label="订单与审核信息">${reviewed ? row('审核人', record.reviewer) + row('服务人员', record.servicePerson) : ''}<div><dt>下单时间</dt><dd><time datetime="${escapeHTML(record.orderedAt.replace(' ', 'T'))}">${escapeHTML(record.orderedAt)}</time></dd></div>${reviewed ? row('审核时间', record.reviewedAt) : ''}${record.status === '未通过' && record.rejectionReason ? row('拒绝理由', record.rejectionReason) : ''}</dl>
          <dl class="mss-freegift-call-summary" aria-label="通话摘要">${renderCallSummary(record)}</dl>
        </div>
        <details class="mss-freegift-fold"><summary><span>${icon('info')}礼品与通话详情</span>${icon('chevron-down')}</summary><div class="mss-freegift-fold-content">
          <dl class="mss-freegift-audit-meta mss-freegift-fold-meta" aria-label="领取信息"><div><dt>领取时间</dt><dd class="mss-freegift-claim-range">${claimDates.map(date => `<time datetime="${escapeHTML(date)}">${escapeHTML(date)}</time>`).join('<span>至</span>')}</dd></div></dl>
          <dl class="mss-freegift-price-info"><div><dt>原价</dt><dd data-fold-original-price>${formatPrice(record.originalPrice)}</dd></div><div><dt>折扣价</dt><dd data-fold-discount-price>${formatPrice(record.discountPrice)}</dd></div></dl>
          ${record.giftStats?.length ? `<div class="mss-freegift-fold-stats">${record.giftStats.map(item => `<div><span>${escapeHTML(item.label)}</span><b>${escapeHTML(item.value)}</b></div>`).join('')}</div>` : ''}
          <p class="mss-freegift-description"><b>商品描述：</b>${escapeHTML(record.description || '暂无商品描述')}</p>
          <section class="mss-freegift-call-fold" aria-label="通话明细">${renderCallDetails(record)}</section>
          <button type="button" class="mss-fq-detail-open" data-query-detail="${escapeHTML(record.id)}" aria-label="查看${escapeHTML(record.name)}的申请详情">查看完整申请详情 ${icon('chevron-right')}</button>
        </div></details>
      </article>`;
    }

    function openRecordMenu(frame, trigger, id) {
      const record = getRecords().find(item => item.id === id);
      if (!record) return;
      const content = `<nav class="mss-freegift-action-nav" aria-label="会员申请操作"><button type="button" data-query-member-profile><span class="c-blue">${icon('contact-round')}</span><div><b>修改会员资料</b><small>修改姓名、手机号、详细单位、会员门店和地址</small></div>${icon('chevron-right')}</button><button type="button" data-query-member-status><span class="c-blue">${icon('user-round-cog')}</span><div><b>会员状态转换</b><small>修改号码状态及会员归属</small></div>${icon('chevron-right')}</button><button type="button" data-query-member-history><span class="c-blue">${icon('history')}</span><div><b>历史领取记录</b><small>近一年已领取记录，不含本次，可按年份查询</small></div>${icon('chevron-right')}</button><button type="button" data-query-member-push><span class="c-blue">${icon('send')}</span><div><b>其他推送</b><small>查询短信、公众号和微信推送记录</small></div>${icon('chevron-right')}</button></nav>`;
      const { layer, close } = showPanel(frame, trigger, `${record.name} · ${record.status}`, `${record.phone} · 免费礼品申请`, content);
      layer.classList.toggle('is-member-menu', true);
      const back = () => { showFrame(frame); if (trigger.isConnected) trigger.focus({ preventScroll: true }); };
      layer.querySelector('[data-query-member-history]').addEventListener('click', () => { close(false); openMemberHistory(id, trigger, new Date(), back); });
      layer.querySelector('[data-query-member-profile]').addEventListener('click', () => { close(false); openMemberProfileEditor(id, trigger, frame, '免费礼品申请'); });
      layer.querySelector('[data-query-member-status]').addEventListener('click', () => { close(false); openMemberStatusEditor(id, trigger, frame, '免费礼品申请'); });
      layer.querySelector('[data-query-member-push]').addEventListener('click', () => { close(false); openOtherPush(record, trigger, frame, '免费礼品申请'); });
    }

    function openRecordContact(frame, trigger, id) {
      const record = getRecords().find(item => item.id === id);
      if (!record) return;
      const { layer } = showPanel(frame, trigger, '联系会员', record.name, `<section class="mss-fq-detail"><dl><div><dt>登记号码</dt><dd>${escapeHTML(record.phone || '未记录')}</dd></div></dl><p class="mss-fq-date-hint">当前仅展示登记号码，请在会员系统中联系会员。</p></section>`);
      layer.classList.toggle('is-member-menu', true);
    }

    function openPage(mode, openFiltersInitially = false) {
      if (!modes[mode]) mode = 'advanced';
      const config = modes[mode], state = stateFor(mode);
      const frame = runtimeFrame('audit', `runtime-gift-query-${mode}`, `<section class="mss-phone mss-fq-phone" aria-label="${config.title}"><header class="mss-fq-header mss-fq-query-header"><button type="button" class="mss-fq-icon-button mss-fq-query-back" data-query-back aria-label="返回每月礼品审核">${icon('chevron-left')}<span>返回</span></button><div><small>每月礼品审核 · 专业查询</small><h2>${config.title}</h2></div><button type="button" class="mss-fq-icon-button" data-query-nav aria-label="打开专业查询导航" aria-haspopup="dialog" aria-expanded="false">${icon('menu')}</button></header><main class="mss-fq-body"><div class="mss-fq-intro"><span>${config.hint}</span><em>原型示例数据</em></div><div class="mss-fq-search-row"><label>${icon('search')}<input type="search" data-query-search value="${escapeHTML(state.keyword)}" placeholder="会员、手机号、礼品或人员" aria-label="搜索会员、手机号、礼品、门店、审核人或服务人员"></label><button type="button" class="mss-fq-filter-button" data-query-filter aria-haspopup="dialog" aria-expanded="false">${icon('sliders-horizontal')}筛选 <b data-filter-count>0</b></button></div><section class="mss-fq-primary" data-primary></section><div class="mss-fq-criteria" data-criteria></div><section class="mss-fq-zombie-stats" data-query-stats aria-label="当前其他查询条件下的僵尸粉申请统计" hidden></section><nav class="mss-fq-status" aria-label="申请审核状态">${['', '待审核', '已通过', '未通过'].map(value => `<button type="button" data-query-status="${value}" aria-pressed="false">${value || '全部'}</button>`).join('')}</nav><div class="mss-fq-result-count"><b data-result-count role="status" aria-live="polite"></b><span>条件之间取交集</span></div><section class="mss-fq-results" aria-label="查询结果" data-results></section></main></section>`);
      if (mode === 'advanced') {
        frame.querySelector('.mss-fq-status').insertAdjacentHTML('afterend', '<dl class="mss-freegift-totals mss-fq-totals" data-query-totals aria-label="当前高级查询结果的免费礼品领取与订单统计" aria-live="polite"><div><dt>成功领取人数</dt><dd><b data-successful-claimants data-query-successful-claimants>0</b><span>人</span></dd></div><div><dt>会员免费礼品订单数量</dt><dd><b data-query-total-orders>0</b><span>单</span></dd></div></dl>');
      }
      const update = () => {
        const active = document.activeElement;
        const primary = frame.querySelector('[data-primary]');
        const restoreChoice = primary.contains(active) && active.hasAttribute('data-field') ? { field: active.dataset.field, value: active.dataset.value } : null;
        const restoreDate = primary.contains(active) && active.hasAttribute('data-primary-date');
        const restoreCriteria = frame.querySelector('[data-criteria]').contains(active);
        const results = resultsFor(mode);
        const totals = mode === 'advanced' ? frame.querySelector('[data-query-totals]') : null;
        if (totals) {
          // 审核通过不等同于实际领取，仅统计明确标记为已领取的会员。
          const successfulClaimants = new Set(results.filter(record => record.claimed === true).map(record => record.memberId || record.id)).size;
          totals.querySelector('[data-query-successful-claimants]').textContent = String(successfulClaimants);
          totals.querySelector('[data-query-total-orders]').textContent = String(results.length);
        }
        frame.querySelectorAll('[data-call-recording]').forEach(audio => audio.pause());
        primary.innerHTML = primaryChoices(mode);
        const statistics = frame.querySelector('[data-query-stats]');
        statistics.hidden = mode !== 'zombie';
        statistics.innerHTML = mode === 'zombie' ? renderZombieStats() : '';
        frame.querySelector('[data-criteria]').innerHTML = renderCriteria(mode);
        frame.querySelector('[data-filter-count]').textContent = String(Object.values(state.filters).filter(hasFilterValue).length);
        frame.querySelector('[data-result-count]').textContent = `查询结果 · ${results.length} 条申请`;
        frame.querySelector('[data-results]').innerHTML = results.length ? results.map(renderRecord).join('') : '<div class="mss-fq-empty"><b>没有符合条件的申请</b><p>试试移除部分条件，或清空关键词。<br>固定查询范围会保留。</p><button type="button" data-query-reset>重置查询条件</button></div>';
        bindCallRecordings(frame);
        frame.querySelectorAll('[data-query-status]').forEach(button => {
          const active = button.dataset.queryStatus === (state.filters.status || '');
          button.classList.toggle('is-active', active); button.setAttribute('aria-pressed', String(active));
        });
        refreshIcons();
        if (restoreChoice) [...primary.querySelectorAll('[data-field]')].find(button => button.dataset.field === restoreChoice.field && button.dataset.value === restoreChoice.value)?.focus({ preventScroll: true });
        else if (restoreDate) primary.querySelector('[data-primary-date]')?.focus({ preventScroll: true });
        else if (restoreCriteria) frame.querySelector('[data-query-filter]').focus({ preventScroll: true });
      };
      frame.querySelector('[data-query-back]').addEventListener('click', returnToAudit);
      const nav = frame.querySelector('[data-query-nav]');
      nav.addEventListener('click', () => openNavigation(frame, nav));
      const filter = frame.querySelector('[data-query-filter]');
      filter.addEventListener('click', () => openFilterPanel(frame, filter, mode, update));
      frame.querySelector('[data-query-search]').addEventListener('input', event => { state.keyword = event.target.value; update(); });
      frame.querySelector('.mss-fq-body').addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button) return;
        if (button.hasAttribute('data-field')) { selectChoice(mode, state.filters, button.dataset.field, button.dataset.value); update(); }
        if (button.hasAttribute('data-remove-field')) {
          const key = button.dataset.removeField;
          if (button.hasAttribute('data-remove-value')) {
            const remaining = selectedValues(state.filters[key]).filter(value => value !== button.dataset.removeValue);
            if (remaining.length) state.filters[key] = remaining; else delete state.filters[key];
          } else delete state.filters[key];
          update();
        }
        if (button.hasAttribute('data-query-status')) { state.filters.status = button.dataset.queryStatus; update(); }
        if (button.hasAttribute('data-query-reset')) { state.filters = {}; state.keyword = ''; frame.querySelector('[data-query-search]').value = ''; update(); }
        if (button.hasAttribute('data-primary-date')) openDatePicker(frame, button, state.filters.date, date => { state.filters.date = date; update(); });
        if (button.dataset.queryMore) openRecordMenu(frame, button, button.dataset.queryMore);
        if (button.dataset.queryContact) openRecordContact(frame, button, button.dataset.queryContact);
        if (button.dataset.queryDetail) openDetail(mode, button.dataset.queryDetail);
        if (button.hasAttribute('data-member-level-edit')) {
          const card = button.closest('[data-record-id]');
          openMemberLevelEditor(card?.dataset.recordId, button, frame, '免费礼品申请', update);
        }
      });
      frame.onkeydown = event => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); returnToAudit(); }
      };
      update();
      showFrame(frame);
      frame.querySelector('[data-query-back]').focus({ preventScroll: true });
      if (openFiltersInitially) openFilterPanel(frame, filter, mode, update);
    }

    function openFilterPanel(frame, trigger, mode, update) {
      const config = modes[mode], state = stateFor(mode);
      let draft = cloneFilters(state.filters);
      const content = `<p class="mss-fq-filter-rule">每个条件都可多选：同组匹配任意一项，不同条件同时满足。选择“不限”会清空当前组。</p>${Object.entries(fields).filter(([key]) => !(key in config.base)).map(([key, field]) => {
        const values = choiceValues(mode, key);
        const note = key === 'servicePerson' ? '引导扫码的人 · 可多选' : '可多选';
        return `<fieldset class="mss-fq-filter-group"><legend>${field.label}<small>${note}</small></legend><div class="mss-fq-choices mss-fq-multi-grid">${values.map(value => renderChoice(mode, key, value, choiceSelected(mode, draft, key, value))).join('')}</div></fieldset>`;
      }).join('')}`;
      const { layer, close } = showPanel(frame, trigger, '组合筛选', `${config.title} · 每个条件均可跳过`, content, '<button type="button" data-clear-draft>清空条件</button><button type="button" class="is-primary" data-apply-draft></button>', true);
      const sync = () => {
        layer.querySelectorAll('[data-field]').forEach(button => {
          const selected = choiceSelected(mode, draft, button.dataset.field, button.dataset.value);
          button.classList.toggle('is-active', selected); button.setAttribute('aria-pressed', String(selected));
        });
        layer.querySelector('[data-apply-draft]').textContent = `确认筛选 · ${resultsFor(mode, draft).length} 条`;
      };
      layer.querySelectorAll('[data-field]').forEach(button => button.addEventListener('click', () => { selectChoice(mode, draft, button.dataset.field, button.dataset.value); sync(); }));
      layer.querySelector('[data-clear-draft]').addEventListener('click', () => { draft = {}; sync(); });
      layer.querySelector('[data-apply-draft]').addEventListener('click', () => { state.filters = cloneFilters(draft); close(); update(); });
      sync();
    }

    function openDetail(mode, id) {
      const record = getRecords().find(item => item.id === id);
      if (!record) return;
      const row = (label, value) => `<div><dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value)}</dd></div>`;
      const frame = runtimeFrame('audit', `runtime-gift-query-detail-${id}`, `<section class="mss-phone mss-fq-phone" aria-label="${escapeHTML(record.name)}的申请详情"><header class="mss-fq-header"><button type="button" class="mss-fq-icon-button" data-detail-back aria-label="返回${modes[mode].title}">${icon('chevron-left')}</button><div><small>${modes[mode].title} · 申请详情</small><h2>${escapeHTML(record.name)}的礼品申请</h2></div><span></span></header><main class="mss-fq-body"><div class="mss-fq-intro"><span>申请编号 ${id.toUpperCase()}</span><em>原型示例数据</em></div><section class="mss-fq-detail"><div class="mss-fq-result-head"><span class="mss-fq-avatar">${escapeHTML(record.name[0])}</span><div class="mss-fq-result-name"><b>${escapeHTML(record.name)}</b><small>${escapeHTML(record.phone)}</small></div>${reviewBadge(record)}</div><div class="mss-fq-result-tags"><span>${escapeHTML(record.type)}</span><span class="is-level">${escapeHTML(record.level)}</span></div></section><section class="mss-fq-detail"><h3>会员信息</h3><dl>${row('会员门店', record.memberStore?.name || '未记录')}${row('本次领取门店', record.claimStore?.name || '未记录')}${row('会员等级', record.level)}${row('活跃状态', record.activity)}${row('公众号关注', record.followed ? '已关注' : '未关注')}</dl></section><section class="mss-fq-detail"><h3>礼品与审核信息</h3><dl>${row('申请礼品', record.gift)}${row('领取入口', record.claimEntry || '未记录')}${row('原价', formatPrice(record.originalPrice))}${row('折扣价', formatPrice(record.discountPrice))}${row('下单时间', record.orderedAt)}${row('领取时间', record.claim)}${row('服务人员', record.servicePerson || '未记录')}${row('审核人', record.reviewer)}${row('审核时间', record.reviewedAt)}</dl></section></main></section>`);
      const back = () => {
        const previous = byKind(`runtime-gift-query-${mode}`);
        if (previous) {
          showFrame(previous);
          previous.querySelector(`[data-query-detail="${id}"]`)?.focus({ preventScroll: true });
        } else openPage(mode);
      };
      frame.querySelector('[data-detail-back]').addEventListener('click', back);
      frame.onkeydown = event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); back(); } };
      showFrame(frame);
      frame.querySelector('[data-detail-back]').focus({ preventScroll: true });
    }

    function memberPage(record, title, suffix, content, trigger, returnToSource) {
      const frame = runtimeFrame('audit', `runtime-gift-member-${suffix}-${record.id}`, `<section class="mss-phone mss-fq-phone" aria-label="${escapeHTML(title)}"><header class="mss-fq-header mss-fq-member-header"><button type="button" class="mss-fq-icon-button mss-fq-member-back" data-member-back aria-label="${returnToSource ? '返回查询结果' : '返回每月礼品审核'}">${icon('chevron-left')}<span>返回</span></button><div><small>${escapeHTML(record.name)} · ${escapeHTML(record.phone)}</small><h2>${escapeHTML(title)}</h2></div><span aria-hidden="true"></span></header><main class="mss-fq-body">${content}</main></section>`);
      const back = () => {
        if (returnToSource) { returnToSource(); return; }
        const audit = byKind('runtime-audit-free-gift');
        if (!audit) { openAudit(); return; }
        showFrame(audit);
        const target = trigger?.isConnected ? trigger : cardForRecord(record)?.querySelector('.mss-freegift-more');
        target?.focus({ preventScroll: true });
      };
      frame.querySelector('[data-member-back]').addEventListener('click', back);
      frame.onkeydown = event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); back(); } };
      showFrame(frame);
      frame.querySelector('[data-member-back]').focus({ preventScroll: true });
      return frame;
    }
    function openMemberHistory(id, trigger, now = new Date(), returnToSource) {
      const record = getRecords().find(item => item.id === id);
      if (!record) return;
      const currentYear = now.getFullYear();
      const pastYears = claimHistory.filter(item => item.memberId === record.memberId && item.status === '已领取' && item.applicationId !== record.id)
        .map(item => parseClaimDate(item.receivedAt)).filter(date => date && date <= now).map(date => date.getFullYear());
      const firstYear = Math.min(currentYear - 9, ...pastYears);
      const years = Array.from({ length: currentYear - firstYear + 1 }, (_, index) => currentYear - index);
      const frame = memberPage(record, '历史领取记录', 'history', `<div class="mss-fq-intro"><span>仅查看该会员实际已领取的记录，不含本次申请。</span><em>原型示例数据</em></div><section class="mss-fq-detail mss-fq-history-filter"><label for="mss-history-year-${record.id}">查询时间</label><button type="button" id="mss-history-year-${record.id}" class="mss-fq-date mss-fq-date-trigger" data-history-year aria-label="选择领取记录查询时间" aria-haspopup="dialog" aria-expanded="false"><span data-history-year-label>近一年</span>${icon('chevron-down')}</button></section><div class="mss-fq-history-count" role="status" aria-live="polite"><b data-history-count></b><small data-history-range></small></div><section class="mss-fq-results" data-history-results aria-label="历史领取记录列表"></section>`, trigger, returnToSource);
      let selectedYear = '';
      const yearTrigger = frame.querySelector('[data-history-year]');
      const yearLabel = year => year ? `${year}年` : '近一年';
      const dateLabel = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      const update = () => {
        const year = selectedYear;
        yearTrigger.querySelector('[data-history-year-label]').textContent = yearLabel(year);
        const matches = filterClaimHistory(claimHistory, { memberId: record.memberId, excludeApplicationId: record.id, year }, now);
        const range = claimHistoryRange(year, now);
        frame.querySelector('[data-history-count]').textContent = `${year ? year + '年' : '近一年'} · ${matches.length}条领取记录`;
        frame.querySelector('[data-history-range]').textContent = range ? `${dateLabel(range.start)} 至 ${dateLabel(new Date(Math.min(range.end.getTime() - 1, now.getTime())))} · 不含本次申请` : '请选择有效年份';
        frame.querySelector('[data-history-results]').innerHTML = matches.length ? matches.map(item => `<article class="mss-fq-detail"><div class="mss-fq-history-head"><h3>${escapeHTML(item.gift)}</h3><em class="mss-fq-review is-approved">已领取</em></div><dl><div><dt>领取时间</dt><dd>${escapeHTML(item.receivedAt)}</dd></div><div><dt>领取门店</dt><dd>${escapeHTML(item.store)}</dd></div></dl></article>`).join('') : '<div class="mss-fq-empty"><b>所选时间内暂无领取记录</b><p>仅展示该会员已领取的记录，不含本次申请。<br>可切换年份继续查询。</p></div>';
      };
      yearTrigger.addEventListener('click', () => {
        let draft = selectedYear;
        const options = ['', ...years.map(String)];
        const content = `<div class="mss-fq-history-years" role="group" aria-label="领取记录查询年份">${options.map(year => `<button type="button" data-history-year-choice="${year}" aria-pressed="${year === draft}"><span>${yearLabel(year)}</span><i aria-hidden="true">✓</i></button>`).join('')}</div>`;
        const { layer, close } = showPanel(frame, yearTrigger, '选择查询时间', '选好年份后，点击确认查询', content, '<button type="button" data-history-year-cancel>取消</button><button type="button" class="is-primary" data-history-year-confirm>确认查询</button>');
        layer.classList.toggle('is-history-year', true);
        const choices = [...layer.querySelectorAll('[data-history-year-choice]')];
        const sync = () => choices.forEach(button => {
          const selected = button.dataset.historyYearChoice === draft;
          button.classList.toggle('is-active', selected);
          button.setAttribute('aria-pressed', String(selected));
        });
        choices.forEach(button => button.addEventListener('click', () => {
          if (!options.includes(button.dataset.historyYearChoice)) return;
          draft = button.dataset.historyYearChoice;
          sync();
        }));
        layer.querySelector('[data-history-year-cancel]').addEventListener('click', () => close());
        let confirmed = false;
        layer.querySelector('[data-history-year-confirm]').addEventListener('click', () => {
          if (confirmed || !layer.isConnected || !options.includes(draft)) return;
          confirmed = true;
          selectedYear = draft;
          close();
          update();
        });
        sync();
      });
      update();
    }
    const servicePersonHistoryHTML = record => {
      const history = record.servicePersonHistory || [];
      return history.length ? history.map(item => `<article class="mss-service-person-history-item"><div><b>${escapeHTML(item.from)}</b><span aria-hidden="true">→</span><b>${escapeHTML(item.to)}</b></div><small>${escapeHTML(item.changedAt)} · 操作人：${escapeHTML(item.operator)}</small><small>更改原因：${escapeHTML(item.reason)}</small></article>`).join('') : '<p class="mss-service-person-history-empty">暂无服务人员更改记录</p>';
    };
    function openServicePersonHistory(id, trigger) {
      const record = typeof id==='object'?id:getRecords().find(item => item.id === id);
      if (!record) return false;
      const content = `<section class="mss-service-person-history"><header><b>历史服务关系</b><small>按更改时间倒序</small></header><div>${servicePersonHistoryHTML(record)}</div></section>`;
      const { layer, close } = showPanel(trigger.closest('.mss-frame-block'), trigger, '服务人员更改记录', `${record.name} · 当前：${record.servicePerson || '未指定'}`, content, '<button type="button" class="is-primary" data-service-person-history-close>关闭</button>');
      layer.querySelector('[data-service-person-history-close]').addEventListener('click', () => close());
      return true;
    }
    function openServicePersonEditor(id, trigger, onSave) {
      const record = typeof id==='object'?id:getRecords().find(item => item.id === id);
      if (!record) return false;
      let selected = record.servicePerson || '';
      const options = servicePeople.map(person => `<button type="button" data-service-person-choice="${escapeHTML(person)}" class="${person === selected ? 'is-active' : ''}" aria-pressed="${String(person === selected)}"><span>${escapeHTML(person.slice(0, 1))}</span><b>${escapeHTML(person)}</b><i aria-hidden="true">✓</i></button>`).join('');
      const content = `<p class="mss-service-person-notice">服务人员用于确认本次到店服务和佣金归属，更改后会保留原人员及操作记录。</p><div class="mss-service-person-current"><span>当前服务人员</span><b>${escapeHTML(record.servicePerson || '未指定')}</b></div><div class="mss-service-person-options" role="radiogroup" aria-label="选择服务人员">${options}</div><section class="mss-service-person-history"><header><b>最近更改记录</b><small>保存后自动留痕</small></header><div>${servicePersonHistoryHTML(record)}</div></section>`;
      const { layer, close } = showPanel(trigger.closest('.mss-frame-block'), trigger, '更改服务人员', `${record.name} · ${record.id.toUpperCase()}`, content, '<button type="button" data-service-person-cancel>取消</button><button type="button" class="is-primary" data-service-person-save disabled>确认更改</button>');
      const save = layer.querySelector('[data-service-person-save]');
      layer.querySelectorAll('[data-service-person-choice]').forEach(button => button.addEventListener('click', () => {
        selected = button.dataset.servicePersonChoice;
        layer.querySelectorAll('[data-service-person-choice]').forEach(item => { const active = item === button; item.classList.toggle('is-active', active); item.setAttribute('aria-pressed', String(active)); });
        save.disabled = selected === (record.servicePerson || '');
      }));
      layer.querySelector('[data-service-person-cancel]').addEventListener('click', () => close());
      save.addEventListener('click', () => {
        if (!selected || selected === (record.servicePerson || '')) return;
        const now = new Date();
        const pad = value => String(value).padStart(2, '0');
        const changedAt = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
        record.servicePersonHistory = record.servicePersonHistory || [];
        record.servicePersonHistory.unshift({ from: record.servicePerson || '未指定', to: selected, operator: '周店长', changedAt, reason: '人工更正服务人员' });
        globalThis.StoreOps?.logChange(record,'服务人员',record.servicePerson,selected,'review');
        record.servicePerson = selected;
        close(false);
        onSave?.(record);
        showToast(`服务人员已更改为${selected}`);
      });
      return true;
    }
    function saveMemberProfile(id, values) {
      const record = records.find(item => item.id === id);
      if (!record?.memberId || !values) return null;
      const saved = Object.fromEntries(['unit', 'region', 'address', 'birthday'].map(key => [key, String(values[key] || '').trim()]));
      Object.assign(saved, memberBirthday(values));
      savedMemberProfiles.set(record.memberId, saved);
      return { name: record.name, phone: record.phone, ...saved };
    }
    function readMemberProfile(id) {
      const record = getRecords().find(item => item.id === id);
      if (!record) return null;
      const saved = savedMemberProfiles.get(record.memberId) || cardForRecord(record)?.freeGiftReviewProfile || {};
      return { record, profile: {
        name: record.name, phone: record.phone, unit: saved.unit || '', region: saved.region || '',
        address: saved.address || '', ...memberBirthday(saved)
      } };
    }
    function openMemberProfile(id, trigger, returnToSource) {
      const result = readMemberProfile(id);
      if (!result) return;
      const { record, profile } = result;
      const row = (label, value) => `<div><dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value || '未填写')}</dd></div>`;
      memberPage(record, '会员资料查看', 'profile', `<div class="mss-fq-intro"><span>只读查看已保存的会员资料，未填写的信息不会自动补充。</span></div><section class="mss-fq-detail"><h3>基本资料</h3><dl>${row('姓名', profile.name)}${row('电话', profile.phone)}${row('会员类型', record.type)}${row('会员等级', record.level)}${row('详细单位', profile.unit)}${row('地址', profile.region)}${row('详细地址', profile.address)}${row('生日', formatBirthday(profile))}</dl></section>`, trigger, returnToSource);
    }

    return { saveMemberProfile, readMemberProfile, openMemberHistory, openMemberProfile, openMemberProfileEditor, openMemberLevelEditor, openMemberStatusEditor, openOtherPush, openNavigation, openPage, updateMemberStatus, updateMemberLevel, memberLevelTone, memberLevelMeaning, pendingCount: () => getRecords().filter(record => record.status === '待审核').length, openServicePersonEditor, openServicePersonHistory };
  }
  window.FreeGiftQueries = { create, records, modes, MEMBER_LEVELS, memberLevelTone, memberLevelMeaning, filterRecords, claimHistory, filterClaimHistory, claimHistoryRange, claimAuditFacts, memberCardFacts, memberProfileBasics, updateBasicMemberProfile, updateMemberStatus, updateMemberLevel, pushLabelFor, pushHistoryFor, renderMemberName, renderMemberContext, renderCallSummary, renderCallDetails, bindCallRecordings, createBirthdayEditor, createRegionEditor, lunarBirthdayMonths, formatBirthday };
})();
