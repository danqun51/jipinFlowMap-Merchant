(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MerchantProjectFollowup = api;
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';
  const DAY = 86400000;
  const clone = value => JSON.parse(JSON.stringify(value));
  const date = value => new Date(value + 'T00:00:00+08:00').getTime();
  const day = (value = new Date()) => new Date(value).toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
  const addDays = (value, count) => day(date(value) + count * DAY);
  const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') && Number.isFinite(date(value)) && day(date(value)) === value;
  const money = value => '¥' + (Number(value) / 100).toFixed(2);
  const channels = { phone: '电话跟进', sms: '短信跟进' };
  const statusNames = { pending: '待审核', approved: '人工审核通过', rejected: '已驳回', delivery: '等待发送回执', failed: '发送失败', attempted: '未接通', uncalled: '未拨打', 'no-content': '无完整通话凭据', sent: '已发送', ineligible: '未达审核条件' };
  const reviewKinds = { activity: '活动坐席审核', project: '项目坐席审核' };
  const activities = { birthday: '生日', monthly: '每月领取', lottery: '抽奖', presale: '预售' };
  const recipientRoles = ['店主', '管理员', '店长', '店员'];
  const reminderItems = { due: '到期提醒', overdue: '跟进不到位处罚报警', results: '跟进结果与申诉待审提醒' };
  const textLength = value => [...String(value || '').replace(/\s/gu, '')].length;
  const intentLabels = { interested: '有意向', uninterested: '无意向', unknown: '未标注', other: '其他标签' };
  const qualityLabels = { A: '有明确意向', B: '可能有意向', C: '明确拒绝', D: '用户忙', E: '拨打失败', F: '无效客户', G: '服务投诉', H: '产品或服务不满意', I: '人在外地', J: '来店消费', K: '潜在顾客', L: '女性顾客' };
  const qualityOptions = ['A', 'B', 'G', 'H', 'J', 'K'].map(key => [key, qualityLabels[key]]);
  function memberIntent(record) {
    // Read the staff-selected structured tag; free-form remarks and call results
    // never determine the member's intent. Keep all other grades distinct.
    const value = [record.intent, record.quality].find(value => typeof value === 'string' && (Object.hasOwn(qualityLabels, value) || ['interested', 'uninterested', '有意向', '无意向'].includes(value))) || '';
    const group = ['A', 'interested', '有意向'].includes(value) ? 'interested' : ['C', 'uninterested', '无意向'].includes(value) ? 'uninterested' : value ? 'other' : 'unknown';
    return { value, group, label: Object.hasOwn(qualityLabels, value) ? value + '级 · ' + qualityLabels[value] : intentLabels[group] };
  }
  const matchesIntent = (record, filter) => !filter || filter === 'all' || record.channel === 'phone' && (filter.startsWith('tag:') ? memberIntent(record).value === filter.slice(4) : memberIntent(record).group === filter);
  const recordSearchText = record => `${record.name} ${record.phone} ${record.actor} ${record.project} ${record.content || ''} ${record.remark || ''} ${record.nativeCallId || record.id} ${record.channel === 'phone' ? memberIntent(record).label + ' ' + intentLabels[memberIntent(record).group] : ''}`.toLowerCase();
  const smsMinimum = (state, kind) => state.smsRules?.[kind]?.minCharacters ?? 20;
  const activityPolicy = p => ({ ...p, timing: p.activity === 'monthly' ? 'delay' : 'advance', advanceDays: p.advanceDays ?? 7, delayDays: p.delayDays ?? 3 });
  function reminderItem(rule, item) {
    return rule.items?.[item] || { enabled: !!rule[item], recipients: [...(rule.recipients || [])] };
  }
  function migrateState(state) {
    let changed = migrateReviewPolicy(state);
    const upgraded = state.enrollments.filter(e => e.policy.kind === 'activity' && !e.policy.timing);
    for (const p of [...state.policies, ...state.enrollments.map(e => e.policy)]) {
      if (p.kind === 'activity' && !p.timing) { Object.assign(p, activityPolicy(p)); changed = true; }
    }
    for (const [activity, label] of Object.entries(activities)) {
      if (!state.policies.some(p => p.kind === 'activity' && p.activity === activity)) {
        state.policies.push(activityPolicy({ id: 'activity-' + activity, kind: 'activity', activity, name: label + '跟进', note: '', channels: ['phone', 'sms'], graceDays: 0 })); changed = true;
      }
    }
    for (const enrollment of upgraded) {
      const slot = schedule(enrollment)[0];
      state.records.filter(r => r.enrollmentId === enrollment.id && !r.nativeCallId).forEach(r => { r.taskId = slot.id; });
    }
    for (const record of state.records) {
      if (record.channel === 'phone' && !record.callAt) {
        const at = record.submittedAt || record.createdAt;
        if (Number.isFinite(timestamp(at))) { record.callAt = at; changed = true; }
      }
      if (record.channel === 'sms') {
        if (record.smsMinCharacters === undefined) { record.smsMinCharacters = smsMinimum(state, record.kind); changed = true; }
        if (record.status === 'sent' && record.deliveryAt && record.evidence) {
          record.status = 'pending'; record.deliveryStatus = 'success'; record.sentAt ||= record.deliveryAt; changed = true;
          if (!hasSmsContent(state, record)) record.status = 'ineligible';
        }
      }
    }
    return changed;
  }
  const timestamp = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') ? date(value) : Date.parse(value);
  const timeText = value => Number.isFinite(timestamp(value)) ? new Date(timestamp(value)).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false }) : String(value || '未记录');
  function reviewPolicy(state, kind) {
    if (kind && !reviewKinds[kind]) throw Error('请选择活动坐席审核或项目坐席审核');
    let saved = state.reviewPolicy;
    if (!Object.hasOwn(state, 'reviewPolicy')) {
      const legacy = Object.keys(reviewKinds).map(key => state.reviewPolicies?.[key]);
      const valid = legacy.filter(p => Number.isInteger(p?.days) && p.days >= 1 && p.days <= 365);
      // Do not enable a previously manual business when combining old rules.
      saved = { enabled: valid.length === 2 && legacy.every(p => p.enabled === true), days: valid.length ? Math.max(...valid.map(p => p.days)) : 7 };
    }
    const validDays = Number.isInteger(saved?.days) && saved.days >= 1 && saved.days <= 365;
    return { enabled: saved?.enabled === true && validDays, days: validDays ? saved.days : 7 };
  }
  function migrateReviewPolicy(state) {
    if (Object.hasOwn(state, 'reviewPolicy')) return false;
    state.reviewPolicy = reviewPolicy(state); return true;
  }
  function hasCallContent(record) {
    return record?.channel === 'phone' && record.result === 'connected' && Number.isFinite(record.durationSeconds) && record.durationSeconds > 0 && !!record.content?.trim() && !!(record.recordingUrl || record.evidence)?.trim();
  }
  function hasSmsContent(state, record) {
    if (record?.channel !== 'sms') return false;
    const minimum = record.smsMinCharacters ?? smsMinimum(state, record.kind);
    const delivered = record.deliveryStatus === 'success' || !record.deliveryStatus && record.deliveryAt && ['sent','pending','approved','rejected'].includes(record.status);
    return !!delivered && !!record.evidence?.trim() && Number.isFinite(timestamp(record.sentAt || record.deliveryAt)) && Number.isInteger(minimum) && minimum >= 1 && minimum <= 1000 && textLength(record.content) >= minimum;
  }
  function reviewableRecord(state, record, rules = {}) {
    return record.channel === 'sms' ? hasSmsContent(state, record) : hasCallContent(record) && record.durationSeconds >= (rules.validitySeconds || 60);
  }
  function auditRows(state, kind, filters = {}) {
    const query = String(filters.query || '').trim().toLowerCase();
    return state.records.filter(r => r.kind === kind && r.channel === (filters.channel || 'phone') && reviewableRecord(state, r, filters) && ['pending', 'approved', 'rejected'].includes(r.status)
      && (!filters.status || filters.status === 'all' || (filters.status === 'automatic' ? r.status === 'approved' && r.review?.mode === 'automatic' : filters.status === 'manual' ? r.status === 'approved' && r.review?.mode !== 'automatic' : r.status === filters.status))
      && (!filters.actor || r.actor === filters.actor)
      && matchesIntent(r, filters.channel === 'sms' ? 'all' : filters.intent)
      && recordSearchText(r).includes(query));
  }
  function automaticDeadline(state, record) {
    const policy = reviewPolicy(state), at = timestamp(record.channel === 'sms' ? record.sentAt || record.deliveryAt : record.callAt || record.submittedAt || record.createdAt);
    return policy.enabled && Number.isFinite(at) ? at + policy.days * DAY : null;
  }
  function applyAutomaticReviews(state, now = new Date().toISOString(), rules = {}) {
    const current = timestamp(now), changes = [];
    if (!Number.isFinite(current)) throw Error('审核时间无效');
    for (const record of state.records) {
      if (!reviewKinds[record.kind] || record.status !== 'pending' || !reviewableRecord(state, record, rules)) continue;
      const deadline = automaticDeadline(state, record);
      if (deadline === null || current < deadline || state.records.some(r => r.id !== record.id && r.taskId === record.taskId && (r.status === 'approved' || r.appeal?.status === 'approved'))) continue;
      approve(state, record.id, true, '超过设定天数未审核，自动审核通过', '系统', day(current), rules);
      record.review = { ...record.review, mode: 'automatic', at: new Date(deadline).toISOString(), processedAt: new Date(current).toISOString(), waitDays: reviewPolicy(state, record.kind).days };
      changes.push(record.id);
    }
    return changes;
  }
  function importActivityCalls(state, calls, rules = {}) {
    let changed = false;
    for (const call of calls || []) {
      const seconds = typeof call.durationSeconds === 'number' ? call.durationSeconds : String(call.duration || '').split(':').reduce((sum, part) => sum * 60 + Number(part), 0);
      const connected = call.connected === true || call.dialStatus === '已接通' || call.uploaded === true && seconds > 0 || call.called === true && !call.dialStatus && call.connected !== false && seconds > 0;
      const clock = String(call.time || '').match(/(?:^|\s)((?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?)$/)?.[1];
      const submittedAt = call.submittedAt || (validDate(call.auditDate) && clock ? call.auditDate + 'T' + clock + (clock.length === 5 ? ':00' : '') + '+08:00' : call.auditDate || '');
      const callAt = call.callAt || call.startedAt || (validDate(call.auditDate) && clock ? call.auditDate + 'T' + clock + (clock.length === 5 ? ':00' : '') + '+08:00' : call.auditDate || submittedAt);
      const record = { id: 'activity-call-' + call.id, nativeCallId: call.id, source: 'activity-call', taskId: 'activity-call-' + call.id, enrollmentId: '', kind: 'activity', channel: 'phone', name: call.name, phone: call.searchPhone || call.phone, actor: call.clerk, project: call.scene || call.commissionModule || '活动跟进', content: call.result || '', evidence: call.id, recordingUrl: call.recordingUrl || '', result: connected ? 'connected' : 'missed', durationSeconds: seconds, createdAt: call.auditDate || '', submittedAt, status: 'pending', due: call.auditDate || '' };
      if (!call.id) continue;
      const reviewable = !!record.recordingUrl && hasCallContent(record) && Number.isFinite(timestamp(callAt));
      const existing = state.records.find(r => r.id === record.id);
      record.callAt = callAt;
      record.remark = typeof call.remark === 'string' ? call.remark : '';
      record.intent = memberIntent(call).value;
      if (existing && existing.intent !== record.intent) { existing.intent = record.intent; changed = true; }
      if (existing && existing.remark !== record.remark) { existing.remark = record.remark; changed = true; }
      if (existing && existing.callAt !== callAt) { existing.callAt = callAt; changed = true; }
      const status = reviewable ? call.commissionReviewStatus === '已通过' ? 'approved' : call.commissionReviewStatus === '未通过' ? 'rejected' : 'pending' : connected ? 'no-content' : call.called === false || call.dialStatus === '未拨打' ? 'uncalled' : 'attempted';
      const target = existing || record;
      if (!existing || existing.status === 'pending' && status !== 'pending') {
        target.status = status;
        if (['approved', 'rejected'].includes(status)) { target.review = { mode: 'manual', actor: '坐席审核', at: record.createdAt, note: '沿用原人工审核结果' }; if (status === 'approved') target.rewardCents = Math.round(Number(rules.reward || 0) * 100); }
        if (!existing) state.records.push(record);
        changed = true;
      }
      const appeal = call.seatAuditAppeal;
      if (appeal && target.nativeAppealReviewedAt !== appeal.at) {
        target.reviewHistory = [...(target.reviewHistory || []), ...(target.review ? [target.review] : [])];
        target.status = appeal.approved ? 'approved' : 'rejected';
        target.review = { mode: 'manual', actor: appeal.actor, at: appeal.at, note: appeal.note };
        target.rewardCents = appeal.approved ? Math.round(Number(rules.reward || 0) * 100) : 0;
        if (appeal.approved) { target.penaltyCents = 0; target.penaltyReason = ''; }
        target.nativeAppealReviewedAt = appeal.at; changed = true;
        target.nativeAppealDecision = { ...appeal };
      }
    }
    return changed;
  }
  function rejectionPenalties(state, rules = {}) {
    const amount = Number(rules.penalty || 0);
    if (!Number.isFinite(amount) || amount < 0) throw Error('处罚金额无效，请核对奖励与处罚设置');
    let changed = false;
    for (const r of state.records) {
      if (r.status !== 'rejected' || !(hasCallContent(r) || hasSmsContent(state, r)) || Object.hasOwn(r, 'penaltyCents')) continue;
      r.penaltyCents = Math.round(amount * 100); r.penaltyReason = r.review?.note || '审核不达标，已驳回';
      r.penaltyMode = rules.penaltyMode || 'offline'; changed = true;
    }
    return changed;
  }
  function validatePolicy(p) {
    if (!p || !p.name?.trim()) throw Error('请填写项目或活动名称');
    const fields = p.kind === 'activity' && p.timing ? [[p.activity === 'monthly' ? 'delayDays' : 'advanceDays', 0, 365]] : [['firstDays', 1, 365], ['firstCount', 1, 3], ['laterDays', 1, 365], ['graceDays', 0, 30]];
    for (const [key, min, max] of fields) {
      if (!Number.isInteger(p[key]) || p[key] < min || p[key] > max) throw Error('跟进间隔为1–365天，初期次数为1–3次，宽限期为0–30天');
    }
    if (!Array.isArray(p.channels) || !p.channels.length || p.channels.some(c => !channels[c])) throw Error('至少选择短信或电话一种跟进方式');
    return p;
  }
  function schedule(enrollment) {
    const p = validatePolicy(enrollment.policy);
    if (!validDate(enrollment.start) || !validDate(enrollment.end) || enrollment.end < enrollment.start || date(enrollment.end) - date(enrollment.start) > 3650 * DAY) throw Error('请填写有效服务起止日期，服务期不超过10年');
    if (p.kind === 'activity' && p.timing) {
      const anchor = (p.activity === 'monthly' ? enrollment.pushDate : enrollment.eventDate) || enrollment.start;
      if (!validDate(anchor)) throw Error('请填写有效的活动 / 拨号器推送日期');
      const due = p.timing === 'advance' ? addDays(anchor, -p.advanceDays) : anchor;
      const validUntil = p.timing === 'delay' ? addDays(anchor, p.delayDays) : anchor;
      return [{ id: enrollment.id + ':' + due, enrollmentId: enrollment.id, due, validUntil, number: 1, phase: '活动有效期' }];
    }
    const result = [];
    for (let n = 0; n < 1000; n++) {
      const offset = n < p.firstCount ? (n + 1) * p.firstDays : p.firstCount * p.firstDays + (n - p.firstCount + 1) * p.laterDays;
      const due = addDays(enrollment.start, offset);
      if (due > enrollment.end) break;
      result.push({ id: enrollment.id + ':' + due, enrollmentId: enrollment.id, due, number: n + 1, phase: n < p.firstCount ? '初期跟进' : '持续跟进' });
    }
    if (result.length === 1000) throw Error('跟进期次过多，请缩短服务期或增加间隔');
    return result;
  }
  function tasks(state, now = day()) {
    return state.enrollments.flatMap(enrollment => schedule(enrollment).map(slot => {
      const records = state.records.filter(r => r.taskId === slot.id);
      const approved = records.some(r => r.status === 'approved' || r.appeal?.status === 'approved');
      const pending = records.some(r => ['pending', 'delivery', 'sent'].includes(r.status) || r.appeal?.status === 'pending');
      const ended = enrollment.closedAt || now > (slot.validUntil || enrollment.end);
      const status = approved ? 'done' : pending ? 'review' : ended ? 'ended' : now > addDays(slot.due, enrollment.policy.graceDays) ? 'overdue' : now >= slot.due ? 'due' : 'future';
      return { ...slot, enrollment, records, status, executable: !ended && now >= slot.due && !approved && !pending };
    })).sort((a, b) => a.due.localeCompare(b.due));
  }
  function createRecord(state, taskId, fields, now = day()) {
    const task = tasks(state, now).find(t => t.id === taskId);
    if (!task?.executable) throw Error('本次跟进尚未到期、已提交，或项目已经结束，请刷新任务');
    if (!task.enrollment.policy.channels.includes(fields.channel)) throw Error('当前项目未启用此跟进方式');
    if (!fields.content?.trim()) throw Error('请由店员填写本次跟进内容');
    if (fields.channel === 'sms' && textLength(fields.content) < smsMinimum(state, task.enrollment.policy.kind)) throw Error('短信内容至少填写 ' + smsMinimum(state, task.enrollment.policy.kind) + ' 字，空白不计入字数');
    if (!fields.id || state.records.some(r => r.id === fields.id) || !fields.actor?.trim()) throw Error('跟进记录编号重复或缺少经办人');
    if (fields.channel === 'phone' && (!fields.evidence?.trim() || !['connected', 'missed'].includes(fields.result))) throw Error('请填写通话结果和关联话单号或录音凭据');
    if (fields.channel === 'phone' && fields.intent && !memberIntent(fields).value) throw Error('请选择有效的会员意向标签');
    if (fields.channel === 'phone' && (!Number.isInteger(Number(fields.durationSeconds)) || Number(fields.durationSeconds) < 0 || Number(fields.durationSeconds) > 86400)) throw Error('请填写有效通话时长');
    const rawCallAt = fields.callAt || fields.submittedAt || new Date(date(now)).toISOString();
    const callAt = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(rawCallAt) ? rawCallAt + ':00+08:00' : rawCallAt;
    if (fields.channel === 'phone' && (!Number.isFinite(timestamp(callAt)) || !validDate(callAt.slice(0, 10)))) throw Error('请填写有效通话时间');
    return { id: fields.id, taskId, enrollmentId: task.enrollment.id, kind: task.enrollment.policy.kind, activity: task.enrollment.policy.activity || '', memberId: task.enrollment.memberId, name: task.enrollment.name, phone: task.enrollment.phone, project: task.enrollment.policy.name, channel: fields.channel, content: fields.content.trim().slice(0, 1000), evidence: fields.evidence?.trim().slice(0, 200) || '', result: fields.result || '', durationSeconds: Number(fields.durationSeconds || 0), actor: fields.actor, createdAt: now, submittedAt: fields.submittedAt || new Date(date(now)).toISOString(), ...(fields.channel === 'phone' ? { callAt, remark: fields.content.trim().slice(0,1000), intent: memberIntent(fields).value } : { smsMinCharacters: smsMinimum(state, task.enrollment.policy.kind) }), status: fields.channel === 'sms' ? 'delivery' : fields.result === 'missed' ? 'attempted' : Number(fields.durationSeconds || 0) === 0 ? 'no-content' : 'pending', late: now > addDays(task.due, task.enrollment.policy.graceDays), due: task.due };
  }
  function approve(state, recordId, approved, note, actor, now = day(), rules = {}) {
    const record = state.records.find(r => r.id === recordId);
    if (!record || record.status !== 'pending') throw Error('记录已经处理或尚未取得发送回执');
    if (!approved && !note?.trim()) throw Error('驳回时请填写原因');
    if (approved && record.channel === 'phone' && (record.result !== 'connected' || !Number.isFinite(record.durationSeconds) || record.durationSeconds < (rules.validitySeconds || 60))) throw Error('通话未达到人工拨号有效标准，请补充维护或提交申诉');
    if (approved && record.channel === 'sms' && !hasSmsContent(state, record)) throw Error('短信尚未发送成功或输入字数不达标，不能审核通过');
    if (approved && state.records.some(r => r.id !== recordId && r.taskId === record.taskId && (r.status === 'approved' || r.appeal?.status === 'approved'))) throw Error('本次跟进已通过，不能重复计奖');
    if (approved && (!Number.isFinite(Number(rules.reward || 0)) || Number(rules.reward || 0) < 0)) throw Error('奖励标准无效，请先核对人工拨号奖励规则');
    if (!approved && (!Number.isFinite(Number(rules.penalty || 0)) || Number(rules.penalty || 0) < 0)) throw Error('处罚金额无效，请核对奖励与处罚设置');
    record.status = approved ? 'approved' : 'rejected';
    record.review = { mode: 'manual', actor, at: now, note: note?.trim() || '' };
    if (approved) record.rewardCents = Math.round(Number(rules.reward || 0) * 100);
    else { record.rewardCents = 0; rejectionPenalties(state, rules); }
    return record;
  }
  function applySmsReceipt(state, recordId, success, evidence, at = new Date().toISOString()) {
    const record = state.records.find(r => r.id === recordId);
    if (!record || record.channel !== 'sms' || record.status !== 'delivery') throw Error('该短信发送任务已处理');
    if (typeof success !== 'boolean' || !Number.isFinite(timestamp(at)) || success && !evidence?.trim()) throw Error('短信回执时间或凭据无效');
    record.deliveryAt = at; record.deliveryStatus = success ? 'success' : 'failed'; record.status = success ? 'pending' : 'failed';
    if (success) { record.sentAt = at; record.evidence = evidence.trim(); }
    if (success && !hasSmsContent(state, record)) record.status = 'ineligible';
    return record;
  }
  function seed(now = day()) {
    const base = { firstDays: 7, firstCount: 3, laterDays: 15, graceDays: 1, channels: ['phone', 'sms'] };
    const policies = [
      { ...clone(base), id: 'project-care', kind: 'project', name: '面部护理疗程', note: '记录护理进度、顾客反馈与下次到店安排。' },
      activityPolicy({ ...clone(base), id: 'activity-birthday', kind: 'activity', activity: 'birthday', name: '生日跟进', note: '在生日当天及设置的提前天数内维护，生日过后无效。' }),
      activityPolicy({ ...clone(base), id: 'activity-monthly', kind: 'activity', activity: 'monthly', name: '每月领取跟进', note: '以拨号器具体推送时间为判断条件。' }),
      ...['lottery', 'presale'].map(activity => activityPolicy({ ...clone(base), id: 'activity-' + activity, kind: 'activity', activity, name: activities[activity] + '跟进', note: '在活动日期前设置的天数内维护。' }))
    ];
    const members = [{ id: 'B01', name: '张女士', phone: '13900001009', type: '小程序会员' }, { id: 'B02', name: '周女士', phone: '13900001015', type: '手机号会员' }, { id: 'M01', name: '赵女士', phone: '13900001021', type: '手机号会员' }];
    const enrollment = (id, member, policy, ago, duration, clerk = '林小满') => ({ id, memberId: member.id, name: member.name, phone: member.phone, type: member.type, policy: clone(policy), start: addDays(now, -ago), end: addDays(now, duration), clerk, note: policy.note });
    return { schemaVersion: 1, policies, members, enrollments: [enrollment('project-01', members[0], policies[0], 9, 80), enrollment('project-02', members[1], policies[0], 7, 60), { ...enrollment('birthday-01', members[1], policies[1], 1, 10), eventDate: addDays(now, 3) }, enrollment('monthly-01', members[2], policies[2], 3, 20)], records: [], alerts: { enabled: true, due: true, overdue: true, results: true, recipients: [...recipientRoles] }, alertRules: {}, drafts: {} };
  }
  function create(ui) {
    const { root, runtimeFrame, showFrame, showToast, icon, refreshIcons } = ui;
    const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const id = prefix => prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    let state, key, broken = false, source = 'merchant', returnView = () => showFrame('audit-main'), selectedKind = 'project', selectedActivity = 'all', channel = 'phone', filters = { query: '', status: 'active' };
    let alertKindScope = '', recordKindScope = '';
    let auditChannel = 'phone', recordIntent = 'all';
    let auditContext = false, auditTimer = null, auditReturnView = () => showFrame('audit-main'), recordsBack = () => list(), auditFilters = { status: 'pending', query: '', intent: 'all' };
    const context = () => ui.context?.(source) || { storeId: 'admin-store-01', storeName: '河西店', actor: '陈宇', manager: true, mode: 'demo' };
    const actor = () => context().actor;
    const manager = () => !!context().manager;
    function load() {
      const ctx = context(), nextKey = 'merchant-project-followup-v1:' + ctx.mode + ':' + ctx.storeId;
      let migrated = false;
      if (nextKey !== key || !state) {
        key = nextKey; broken = false;
        try {
          const raw = window.localStorage.getItem(key);
          state = raw ? JSON.parse(raw) : seed();
          if (state.schemaVersion !== 1 || !['policies', 'members', 'enrollments', 'records'].every(k => Array.isArray(state[k]))) throw Error();
          migrated = migrateState(state);
          state.policies.forEach(validatePolicy); state.enrollments.forEach(schedule);
        } catch (_) { state = seed(); broken = true; }
      }
      if (!broken && ctx.mode === 'demo') {
        try {
          const next = clone(state), rules = ui.rewardRules?.() || {};
          const imported = importActivityCalls(next, ui.activityCalls?.() || [], rules);
          const penalized = rejectionPenalties(next, rules);
          const updated = applyAutomaticReviews(next, new Date().toISOString(), rules);
          if (migrated || imported || penalized || updated.length) { window.localStorage.setItem(key, JSON.stringify(next)); state = next; }
          ui.syncActivityReviews?.(state.records.filter(r => r.nativeCallId && hasCallContent(r) && ['pending', 'approved', 'rejected'].includes(r.status)));
        } catch (_) { broken = true; }
      }
    }
    function mutate(fn) {
      load();
      if (broken) throw Error('本店跟进资料读取失败，请先核对原资料，暂不能保存');
      if (context().mode !== 'demo') throw Error('正式项目跟进服务尚未接通，暂不能保存');
      const next = clone(state); fn(next);
      try { window.localStorage.setItem(key, JSON.stringify(next)); } catch (_) { throw Error('保存失败，请检查浏览器存储后重试'); }
      state = next;
      refreshReminders();
    }
    const attempt = fn => { try { fn(); } catch (e) { showToast(e.message); const error = root.querySelector('.is-app-active [data-pf-error]'); if (error) error.textContent = e.message; } };
    const requireManager = () => { if (!manager()) throw Error('仅店主或管理者可以执行此操作'); };
    const field = (label, name, value = '', type = 'text', attrs = '') => `<label>${label}<input type="${type}" name="${name}" value="${escape(value)}" ${attrs}></label>`;
    const intentTag = record => {
      const intent = memberIntent(record);
      return `<p class="pf-call-intent" data-pf-call-intent>会员意向：<span class="pf-intent-tag is-${intent.group}">${escape(intent.label)}</span></p>`;
    };
    const intentSelect = (value, attr = '') => `<label class="pf-intent-filter">会员意向<select name="intent" ${attr} aria-label="会员意向标签"><option value="all" ${!value || value === 'all' ? 'selected' : ''}>全部意向标签</option>${qualityOptions.map(([key,label]) => `<option value="tag:${key}" ${value === 'tag:' + key ? 'selected' : ''}>${key}级 · ${label}</option>`).join('')}</select></label>`;
    const tabs = (items, value, attr) => `<nav class="pf-tabs">${items.map(([v, name]) => `<button type="button" ${attr}="${v}" class="${v === value ? 'is-active' : ''}" aria-pressed="${v === value}">${name}</button>`).join('')}</nav>`;
    const button = (text, attrs = '', primary = false) => `<button type="button" class="pf-button ${primary ? 'is-primary' : ''}" ${attrs}>${text}</button>`;
    const notice = () => `<p class="pf-note">${escape(context().storeName)} · 本机演示${broken ? ' · 原资料读取失败，保存已停用' : ''}</p>`;
    const ruleText = p => p.kind === 'activity' && p.timing ? p.activity === 'monthly' ? '允许延迟维护最多 ' + p.delayDays + ' 天' : '提前 ' + p.advanceDays + ' 天至' + (p.activity === 'birthday' ? '生日' : '活动') + '当天有效' : `前 ${p.firstCount} 次每 ${p.firstDays} 天跟进，之后每 ${p.laterDays} 天一次，至服务期满。`;
    function page(title, body, back = returnView, menu = true, actions = '', menuAction) {
      load();
      if (auditTimer !== null) { window.clearTimeout?.(auditTimer); auditTimer = null; }
      const frame = runtimeFrame('audit', 'runtime-project-followup', `<section class="mss-phone pf-phone"><header class="mss-detail-head"><button type="button" class="mss-icon-button pf-back" data-pf-back aria-label="返回">${icon('chevron-left')}<span>返回</span></button><div class="pf-heading"><small>${auditContext ? '坐席审核' : '人工跟进'}</small><strong>${title}</strong></div>${menu ? `<div class="pf-head-actions">${actions}<button type="button" class="mss-icon-button" data-pf-menu aria-label="打开跟进导航">${icon('menu')}</button></div>` : '<span></span>'}</header><main class="pf-body">${notice()}${body}<p data-pf-error role="status" class="pf-error"></p></main></section>`);
      frame.querySelector('[data-pf-back]').onclick = () => back();
      frame.querySelector('[data-pf-menu]')?.addEventListener('click', () => menuAction ? menuAction() : auditContext ? auditNavigation() : navigation());
      // runtimeFrame retains the frame, so replace rather than stack its handler.
      frame.onclick = event => handle(event, frame);
      showFrame(frame); return frame;
    }
    const scoped = t => t.enrollment.policy.kind === selectedKind && (selectedKind === 'project' || selectedActivity === 'all' || t.enrollment.policy.activity === selectedActivity) && (manager() || t.enrollment.clerk === actor());
    function open(options = {}) {
      auditContext = false;
      source = options.source || 'merchant'; load(); selectedKind = options.kind || 'project'; selectedActivity = options.activity || 'all'; channel = options.channel || 'phone';
      recordKindScope = selectedKind; recordsBack = list;
      returnView = options.back || (() => showFrame('audit-main')); filters = { query: '', status: 'active' }; list();
    }
    function openSeatAudit(options = {}) {
      source = 'merchant'; auditContext = true; load();
      auditReturnView = options.back || (() => showFrame('audit-main')); returnView = auditReturnView;
      auditHub();
    }
    function auditHub() {
      auditContext = true; load(); const rules = ui.rewardRules?.() || {};
      const cards = Object.entries(reviewKinds).map(([kind, label]) => {
        const counts = Object.keys(channels).map(channel => auditRows(state, kind, { channel, actor: manager() ? '' : actor(), validitySeconds: rules.validitySeconds, status: 'pending' }).length);
        return `<section class="pf-card pf-compact"><h3>${label}</h3><p>电话 ${counts[0]} 条待审核 · 短信 ${counts[1]} 条待审核</p>${button('进入' + label, `data-pf-seat-kind="${kind}"`, true)}</section>`;
      }).join('');
      page('坐席审核', `<p class="pf-note">电话按有效通话时长审核，短信按发送成功和输入字数审核。全部记录仍在推送数据中查询。</p>${cards}`, returnView, true, '', auditHubNavigation);
    }
    function auditHubNavigation() {
      auditContext = true;
      page('坐席审核导航', `${manager() ? '<section class="pf-card pf-compact"><h3>通用审核设置</h3><p>活动、项目共用，按需调整。</p><div class="pf-menu">' + button('延迟自动审核通过条件设置', 'data-pf-review-settings') + '</div></section>' : '<p class="pf-note">仅店主或管理者可以修改审核设置。</p>'}`, auditHub, false);
    }
    function auditNavigation() {
      const label = reviewKinds[selectedKind];
      page(label + '导航', `<section class="pf-card pf-compact"><div class="pf-menu">${button('返回坐席审核', 'data-pf-seat-home')}</div></section>${manager() ? `<section class="pf-card pf-compact"><h3>设置</h3><div class="pf-menu">${button(selectedKind === 'project' ? '项目设置与跟进时间' : '活动跟进设置', `data-pf-route="${selectedKind === 'project' ? 'policies' : 'activity-settings'}"`)}${button('短信输入文字数量设置', 'data-pf-sms-settings')}${button('跟进提醒设置', 'data-pf-route="alerts"')}${button('跟进奖励与处罚设置', 'data-pf-route="reward-rules"')}</div></section>` : ''}`, auditList, false);
    }
    function appealPendingCount() {
      const pending = ui.appealSummary?.().pending;
      return Number.isInteger(pending) && pending > 0 ? pending : 0;
    }
    function appealBannerContent(pending) {
      return `<span class="pf-appeal-icon">${icon('message-square-warning')}</span><div><b>通话复议审核${pending ? '<span class="pf-warning-dot" aria-hidden="true"></span>' : ''}</b><small aria-live="polite">${pending ? pending + ' 笔复议待处理，请及时审核' : '查看店员复议理由、录音与处理结果'}</small></div><button type="button" class="pf-button" data-pf-native-appeals>进入审核${pending ? '<em class="pf-warning-count">' + pending + '</em>' : ''}</button>`;
    }
    function appealBanner() {
      if (!manager()) return '';
      const pending = appealPendingCount();
      return `<section class="mss-push-human-review pf-appeal-banner ${pending ? 'has-pending' : ''}" data-pf-appeal-banner data-pending-count="${pending}">${appealBannerContent(pending)}</section>`;
    }
    function refreshAppeals() {
      const banner = root.querySelector('.is-app-active [data-pf-appeal-banner]');
      if (!banner) return;
      const pending = appealPendingCount();
      if (banner.dataset.pendingCount === String(pending)) return;
      banner.dataset.pendingCount = String(pending); banner.classList.toggle('has-pending', pending > 0);
      banner.innerHTML = appealBannerContent(pending); refreshIcons();
    }
    function auditList() {
      auditContext = true; load();
      const rules = ui.rewardRules?.() || {}, scope = { channel: auditChannel, actor: manager() ? '' : actor(), validitySeconds: rules.validitySeconds };
      const all = auditRows(state, selectedKind, scope), policy = reviewPolicy(state);
      const items = auditRows(state, selectedKind, { ...auditFilters, ...scope });
      const count = status => auditRows(state, selectedKind, { ...scope, status }).length;
      const headerAction = manager() && selectedKind === 'project' ? `<button type="button" class="mss-icon-button pf-add-project" data-pf-new-project aria-label="新增项目" title="新增项目">${icon('file-plus-2')}<span>新增项目</span></button>` : '';
      const frame = page(reviewKinds[selectedKind], `<div class="pf-audit-channels">${tabs([['phone','电话'],['sms','短信']], auditChannel, 'data-pf-audit-channel')}</div><section class="pf-summary">${[['pending','待审核'],['manual','人工通过'],['automatic','自动通过']].map(([status,label]) => `<button type="button" data-pf-audit-status="${status}"><b>${count(status)}</b><small>${label}</small></button>`).join('')}</section><div class="pf-audit-policy"><p class="pf-note">${policy.enabled ? '未审核满 ' + policy.days + ' 天后自动通过' : '未开启自动审核 · 人工通过后才计佣'}</p></div>${auditChannel === 'phone' ? appealBanner() : ''}${tabs([['all', '全部状态'], ['pending', '待审核'], ['manual', '人工通过'], ['automatic', '自动通过'], ['rejected', '已驳回']], auditFilters.status, 'data-pf-audit-status')}<form class="pf-audit-query" data-pf-audit-search>${auditChannel === 'phone' ? intentSelect(auditFilters.intent, 'data-pf-audit-intent') : ''}<div class="pf-search"><input name="query" value="${escape(auditFilters.query)}" aria-label="查询审核记录" placeholder="姓名 / 手机号 / 店员 / 备注 / 标签"><button>查询</button><button type="button" data-pf-audit-reset>重置</button></div></form><p class="pf-note">${items.length} 条${auditChannel === 'sms' ? '发送成功且字数达标的短信' : '符合有效通话标准的电话'}审核记录</p>${items.map(r => {
        const automatic = r.review?.mode === 'automatic', deadline = automaticDeadline(state, r), sms = r.channel === 'sms';
        const facts = sms ? `<p>发送时间：${escape(timeText(r.sentAt || r.deliveryAt))} · 发送成功</p><p data-pf-sms-body>短信内容：${escape(r.content)}</p><p>文字数量：${textLength(r.content)} 字 · 本条要求至少 ${r.smsMinCharacters ?? smsMinimum(state, r.kind)} 字</p><p>发送回执：${escape(r.evidence)}</p>` : `<p>通话 ${r.durationSeconds} 秒 · 通话时间 ${escape(timeText(r.callAt || r.submittedAt || r.createdAt))}</p>${intentTag(r)}<p data-pf-call-remark>备注内容：${escape(typeof r.remark === 'string' && r.remark.trim() ? r.remark : '未填写')}</p><p>话单 / 凭据：${escape(r.evidence)}</p>${r.recordingUrl ? `<audio controls preload="none" data-call-recording src="${escape(r.recordingUrl)}"></audio>` : ''}`;
        const profile=state.members.find(x=>x.id===r.memberId)||ui.activityCalls?.().find(x=>x.id===r.nativeCallId);
        const source=r.memberType||profile?.memberType||profile?.type||'来源未记录';
        const displayPhone=String(r.phone||'').replace(/(1[0-9]{2})[0-9]{4}([0-9]{4})/,'$1****$2');
        return `<article class="pf-card" data-pf-audit-record="${escape(r.id)}"><div class="ops-type">${escape(source.replace('手机号会员','微信会员'))}</div><header><b>${escape(r.name)} · ${escape(r.project)}</b><span class="pf-badge ${r.status === 'rejected' ? 'is-danger' : ''}">${automatic ? '自动审核通过' : statusNames[r.status]}</span></header><p>${escape(displayPhone)} ${items[0]===r&&r.phone?`<button type="button" data-phone-list="${escape(displayPhone)}|139****3056" class="ops-phone">多号 2</button>`:''} · 维护店员 ${escape(r.actor)}</p>
          ${globalThis.ActivityTools?.auditLocation(r,'<span class="ops-local">'+escape(r.locality||'归属未记录')+'</span>')||''}
          <p class="pf-note">${escape(r.phoneStatus||'号码状态未记录')}</p>${facts}${r.review ? `<p>审核方式：${automatic ? '超时自动审核' : '人工审核'} · ${escape(r.review.actor)}<br>处理时间：${escape(timeText(r.review.at))}${automatic ? '<br>自动条件：未审核满 ' + r.review.waitDays + ' 天' : ''}<br>${escape(r.review.note || '')}</p>` : `<p>${deadline === null ? '等待人工审核，无自动通过期限。' : '自动通过时间：' + escape(timeText(new Date(deadline).toISOString()))}</p>`}<p>${r.status === 'approved' ? '已通过审核 · 可计佣 ' + money(r.rewardCents || 0) : r.status === 'rejected' ? '已驳回 · 不计佣 · 罚款 ' + money(r.penaltyCents || 0) : '尚未审核通过 · 暂不计佣'}</p><footer>${manager() && r.status === 'pending' ? button('审核通过', `data-pf-review="${r.id}:approve"`, true) + button('驳回并罚款', `data-pf-review="${r.id}:reject"`) : ''}</footer></article>`;
      }).join('') || '<div class="pf-empty">暂无符合条件的' + (auditChannel === 'sms' ? '短信' : '电话') + '审核记录</div>'}`, auditHub, true, headerAction);
      const search = frame.querySelector('form');
      const searchAudit = () => {
        const data = new FormData(search);
        auditFilters.query = String(data.get('query') || '').trim();
        auditFilters.intent = auditChannel === 'phone' ? String(data.get('intent') || 'all') : 'all';
        auditList();
      };
      search.onsubmit = event => { event.preventDefault(); searchAudit(); };
      if (auditChannel === 'phone') frame.querySelector('[data-pf-audit-intent]').onchange = searchAudit;
      if (policy.enabled && typeof window.setTimeout === 'function') {
        const deadlines = all.filter(r => r.status === 'pending').map(r => automaticDeadline(state, r)).filter(t => t !== null && t > Date.now());
        if (deadlines.length) auditTimer = window.setTimeout(() => { if (frame.classList?.contains('is-app-active')) auditList(); }, Math.min(2147483647, Math.max(100, Math.min(...deadlines) - Date.now() + 20)));
      }
    }
    function reviewConditions() {
      requireManager(); load(); const policy = reviewPolicy(state);
      const frame = page('延迟自动审核通过条件设置', `<form class="pf-card pf-form" data-pf-review-policy><h3>活动与项目共用 · 延迟自动通过</h3><label class="pf-check"><input type="checkbox" name="enabled" ${policy.enabled ? 'checked' : ''}>开启超时自动审核通过</label>${field('超过多少天未审核自动通过', 'days', policy.days, 'number', 'min="1" max="365" step="1" required' + (policy.enabled ? '' : ' disabled'))}<p class="pf-note">电话从通话时间、短信从发送成功时间开始计算，活动审核与项目审核共用本设置，支持 1–365 天。只处理通话时长达标的电话和发送成功且字数达标的短信，已人工处理的记录不再更改。保存后也会应用于现有待审核记录。</p><p>${policy.enabled ? '开启后，超过设定时间未审核的记录会标记“自动审核通过”。' : '未勾选时一直等待人工审核，通过前不能得到佣金。'}</p><button class="pf-button is-primary">保存延迟自动审核条件</button></form>`, auditHubNavigation, false);
      const form = frame.querySelector('form');
      form.querySelector('[name=enabled]').onchange = event => { form.querySelector('[name=days]').disabled = !event.target.checked; };
      form.onsubmit = event => { event.preventDefault(); attempt(() => { requireManager(); const data = new FormData(form), enabled = data.has('enabled'), days = enabled ? Number(data.get('days')) : policy.days; if (!Number.isInteger(days) || days < 1 || days > 365) throw Error('请填写1–365之间的整数天数'); mutate(s => { s.reviewPolicy = { enabled, days, updatedBy: actor(), updatedAt: new Date().toISOString() }; }); showToast('审核条件已保存'); reviewConditions(); }); };
    }
    function list() {
      load(); const all = tasks(state).filter(scoped).filter(t => t.enrollment.policy.channels.includes(channel));
      const earliest = new Map(); all.forEach(t => { if (!['done', 'ended'].includes(t.status) && !earliest.has(t.enrollmentId)) earliest.set(t.enrollmentId, t.id); });
      const query = filters.query.toLowerCase();
      const rows = all.filter(t => (filters.status === 'active' ? earliest.get(t.enrollmentId) === t.id : filters.status === 'all' || t.status === filters.status) && `${t.enrollment.name} ${t.enrollment.phone} ${t.enrollment.policy.name} ${t.enrollment.clerk}`.toLowerCase().includes(query));
      const labels = { due: '待跟进', overdue: '逾期待跟进', future: '未到时间', review: '待审核 / 回执', done: '已完成', ended: '项目已结束' };
      const frame = page(selectedKind === 'project' ? (source === 'outbound' ? '项目跟进' : '项目审核') : '活动跟进', `${source === 'outbound' ? tabs([['activity', '活动跟进'], ['project', '项目跟进']], selectedKind, 'data-pf-work-kind') : ''}<section class="pf-summary"><div><b>${all.filter(t => ['due', 'overdue'].includes(t.status)).length}</b><small>待跟进</small></div><div><b>${all.filter(t => t.status === 'review').length}</b><small>待审核</small></div><div><b>${all.filter(t => t.status === 'overdue').length}</b><small>逾期报警</small></div></section>${selectedKind === 'activity' ? tabs([['all', '全部活动'], ...Object.entries(activities)], selectedActivity, 'data-pf-activity') : ''}${tabs([['phone', '电话跟进'], ['sms', '短信跟进']], channel, 'data-pf-channel')}<div class="pf-toolbar"><form data-pf-search><input name="query" placeholder="姓名 / 手机号 / 项目 / 店员" value="${escape(filters.query)}"><button>查询</button></form>${manager() ? button('+ 添加维护顾客', 'data-pf-add', true) : ''}</div>${tabs([['active', '当前任务'], ['overdue', '逾期'], ['review', '待审核'], ['done', '已完成'], ['ended', '已结束'], ['all', '全部期次']], filters.status, 'data-pf-status')}<p class="pf-note">共 ${rows.length} 项 · 触发时间来自${selectedKind === 'project' ? '项目' : '活动'}设置</p><div class="pf-list">${rows.length ? rows.map(t => `<article class="pf-card"><header><div><b>${escape(t.enrollment.name)}</b><small>${escape(t.enrollment.phone)}</small></div><span class="pf-badge ${t.status === 'overdue' ? 'is-danger' : ''}">${labels[t.status]}</span></header><h3>${escape(t.enrollment.policy.name)}</h3><p>第 ${t.number} 次 · ${t.phase} · 应跟进 ${t.due}</p><p>服务期：${t.enrollment.start} 至 ${t.enrollment.end}</p><p>维护店员：${escape(t.enrollment.clerk)}</p><footer>${button('查看进度', `data-pf-detail="${t.enrollmentId}"`)}${t.executable && t.enrollment.policy.channels.includes(channel) ? button(channel === 'sms' ? '编辑短信' : '电话跟进', `data-pf-compose="${escape(t.id)}"`, true) : ''}${t.status === 'review' ? button('查看跟进记录', `data-pf-records="${t.enrollmentId}"`) : ''}${t.status === 'overdue' ? button('到店 / 微信申诉', `data-pf-appeal="${escape(t.id)}"`) : ''}</footer></article>`).join('') : '<div class="pf-empty">当前条件下暂无跟进任务</div>'}</div>`);
      frame.querySelector('[data-pf-search]').onsubmit = e => { e.preventDefault(); filters.query = new FormData(e.target).get('query').trim(); list(); };
    }
    function activeNavigation() { return auditContext ? auditNavigation() : navigation(); }
    function navigation(back = list) {
      const project = selectedKind === 'project', label = project ? '项目' : '活动';
      page(project ? '项目审核导航' : '活动跟进导航', `<section class="pf-card"><h3>查询与审核</h3><div class="pf-menu">${button(label + '跟进任务', `data-pf-route="${selectedKind}"`)}${button(label + '跟进记录查询', 'data-pf-route="records"')}${button(label + '奖励与处罚查询', 'data-pf-route="ledger"')}${manager() ? button(label + '跟进审核与申诉', 'data-pf-route="review"') : ''}</div></section>${manager() ? `<section class="pf-card"><h3>设置</h3><div class="pf-menu">${button(project ? '项目设置与跟进时间' : '活动跟进设置', `data-pf-route="${project ? 'policies' : 'activity-settings'}"`)}${button(label + '跟进提醒', 'data-pf-route="alerts"')}${button(label + '跟进奖励规则', 'data-pf-route="reward-rules"')}</div></section>` : ''}`, back, false);
    }
    function detail(enrollmentId) {
      load(); const e = state.enrollments.find(x => x.id === enrollmentId); if (!e || !manager() && e.clerk !== actor()) return;
      const slots = tasks(state).filter(t => t.enrollmentId === e.id);
      page('项目进度', `<section class="pf-card"><h3>${escape(e.policy.name)} · ${escape(e.name)}</h3><p>${escape(e.phone)} · 维护店员 ${escape(e.clerk)}</p><p>${escape(e.note)}</p><p>${e.start} 至 ${e.end}${e.closedAt ? ' · 已手动结束' : ''}</p><p>${ruleText(e.policy)}</p><p>已完成 ${slots.filter(t => t.status === 'done').length} / ${slots.length} 次</p>${manager() && !e.closedAt && day() <= e.end ? button('结束本次项目', `data-pf-end="${e.id}"`) : ''}${button('查看全部记录', `data-pf-records="${e.id}"`)}</section><section class="pf-card"><h3>跟进时间表</h3>${slots.map(t => `<div class="pf-timeline"><b>${t.due}</b><span>第${t.number}次 · ${{ done: '已完成', review: '待审核', future: '待开始', overdue: '逾期', due: '待跟进', ended: '已结束' }[t.status]}</span></div>`).join('') || '<p>服务期内没有待执行的跟进时间</p>'}</section>`, list);
    }
    function chooseMember(query = '') {
      requireManager(); load();
      const members = state.members.filter(m => `${m.name} ${m.phone}`.includes(query));
      const frame = page('添加维护顾客', `<section class="pf-card"><h3>先查找会员</h3><form data-pf-member-search class="pf-form">${field('姓名或手机号', 'query', query, 'search', 'required')}<button class="pf-button is-primary">查找会员</button></form></section><section class="pf-card"><h3>会员列表</h3>${members.map(m => `<button class="pf-member" type="button" data-pf-member="${m.id}"><span><b>${escape(m.name)}</b><small>${escape(m.phone)} · ${escape(m.type)}</small></span>${icon('chevron-right')}</button>`).join('') || '<p>查无此人，可在此新增会员。</p>'}${button('+ 新增会员', 'data-pf-new-member', true)}</section>`, list);
      frame.querySelector('[data-pf-member-search]').onsubmit = ev => { ev.preventDefault(); chooseMember(new FormData(ev.target).get('query').trim()); };
    }
    function newMember() {
      requireManager();
      const frame = page('新增会员', `<form class="pf-form pf-card" data-pf-member-form>${field('姓名', 'name', '', 'text', 'required maxlength="30"')}${field('手机号', 'phone', '', 'tel', 'required pattern="1[0-9]{10}" maxlength="11"')}<label>性别<select name="gender"><option>未知</option><option>女</option><option>男</option></select></label>${field('生日（选填）', 'birthday', '', 'date')}${field('微信号（选填）', 'wechat', '', 'text', 'maxlength="60"')}<button class="pf-button is-primary">保存并选择此会员</button></form>`, chooseMember);
      frame.querySelector('form').onsubmit = ev => { ev.preventDefault(); attempt(() => { const data = Object.fromEntries(new FormData(ev.target)); if (!data.name.trim() || !/^1\d{10}$/.test(data.phone)) throw Error('请填写姓名和11位手机号'); const existing = state.members.find(m => m.phone === data.phone); if (existing) { showToast('该手机号已存在，请直接选择会员'); return chooseMember(data.phone); } const member = { ...data, id: id('member'), type: '手机号会员', name: data.name.trim() }; mutate(s => s.members.push(member)); enroll(member.id); }); };
    }
    function enroll(memberId) {
      requireManager(); load(); const member = state.members.find(m => m.id === memberId), policies = state.policies.filter(p => p.kind === selectedKind);
      const frame = page('登记项目与服务期', `<form class="pf-card pf-form" data-pf-enroll><h3>${escape(member.name)} · ${escape(member.phone)}</h3><label>选择${selectedKind === 'project' ? '项目' : '活动'}<select name="policyId">${policies.map(p => `<option value="${p.id}">${escape(p.name)}</option>`).join('')}</select></label>${field('项目开始 / 活动触发日期', 'start', day(), 'date', 'required')}${field('服务截止 / 活动结束日期', 'end', addDays(day(), 90), 'date', 'required')}${field('维护店员', 'clerk', '林小满', 'text', 'required maxlength="30"')}<label>项目内容 / 备注<textarea name="note" maxlength="1000" required placeholder="填写顾客本次项目、进度和需要关注的内容"></textarea></label><p class="pf-note">时间读取所选项目 / 活动设置；登记后保留本次约定。</p><button class="pf-button is-primary">保存并生成跟进计划</button></form>`, chooseMember);
      frame.querySelector('form').onsubmit = ev => { ev.preventDefault(); attempt(() => { const data = Object.fromEntries(new FormData(ev.target)), p = state.policies.find(p => p.id === data.policyId); if (!p || !data.clerk.trim() || !data.note.trim()) throw Error('请填写完整的项目资料'); const e = { ...data, ...member, memberId: member.id, id: id('enroll'), policy: clone(p), clerk: data.clerk.trim(), note: data.note.trim() }; if (!schedule(e).length) throw Error('服务截止日期需覆盖至少一次跟进'); mutate(s => s.enrollments.push(e)); showToast('维护顾客已加入，跟进计划已生成'); list(); }); };
    }
    function compose(taskId) {
      load(); const task = tasks(state).find(t => t.id === taskId); if (!task?.executable || !scoped(task)) return list();
      const minimum = smsMinimum(state, task.enrollment.policy.kind);
      const savedDraft = state.drafts?.[taskId + ':' + channel]; const draft = typeof savedDraft === 'string' ? { content: savedDraft } : savedDraft || {};
      const frame = page(channel === 'sms' ? '编辑跟进短信' : '电话跟进记录', `<section class="pf-card"><h3>${escape(task.enrollment.name)} · ${escape(task.enrollment.policy.name)}</h3><p>${escape(task.enrollment.phone)} · 第 ${task.number} 次 · ${task.due}</p><p>${escape(task.enrollment.note)}</p></section><form class="pf-form pf-card" data-pf-compose-form><label>${channel === 'sms' ? '本次短信内容' : '备注内容（店员填写）'}<textarea name="content" required maxlength="1000" placeholder="${channel === 'sms' ? '请手动编辑短信正文，达到要求字数后提交' : '填写本次沟通备注，例如：周末到店'}">${escape(draft.content || '')}</textarea></label>${channel === 'phone' ? `<label>会员意向<select name="intent"><option value="">未标注</option>${qualityOptions.map(([value,label]) => `<option value="${value}" ${draft.intent === value ? 'selected' : ''}>${value}级 · ${label}</option>`).join('')}</select></label><label>通话结果<select name="result"><option value="connected">已接通</option><option value="missed">未接通</option></select></label>${field('通话时间', 'callAt', draft.callAt || new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' }).slice(0,16).replace(' ', 'T'), 'datetime-local', 'required')}${field('通话时长（秒）', 'durationSeconds', draft.durationSeconds || '', 'number', 'required min="0" max="86400"')}${field('关联话单号 / 录音凭据', 'evidence', draft.evidence || '', 'text', 'required maxlength="200"')}${button('打开人工拨号器', `data-pf-dial="${task.enrollmentId}"`)}` : '<p class="pf-note" data-pf-sms-count>短信内容至少 ' + minimum + ' 字，空白不计入字数。</p><p class="pf-note">短信成功发送后进入待审核，审核通过后才计佣。</p>'}<div class="pf-actions">${button('保存草稿', 'data-pf-draft')}<button class="pf-button is-primary">${channel === 'sms' ? '提交短信（演示）' : '提交跟进记录'}</button></div></form>`, list);
      frame.dataset.projectTaskId = taskId;
      if (channel === 'sms') { const text = frame.querySelector('[name=content]'), count = frame.querySelector('[data-pf-sms-count]'); const syncCount = () => { count.textContent = '已输入 ' + textLength(text.value) + ' 字，至少需要 ' + minimum + ' 字（空白不计入）。'; }; text.oninput = syncCount; syncCount(); }
      if (draft.result && frame.querySelector('[name=result]')) frame.querySelector('[name=result]').value = draft.result;
      frame.querySelector('[data-pf-draft]').onclick = () => attempt(() => { mutate(s => { s.drafts ||= {}; s.drafts[taskId + ':' + channel] = Object.fromEntries(new FormData(frame.querySelector('form'))); }); showToast('草稿已保存'); });
      frame.querySelector('form').onsubmit = ev => { ev.preventDefault(); attempt(() => { const fields = Object.fromEntries(new FormData(ev.target)); let record; mutate(s => { record = createRecord(s, taskId, { ...fields, channel, actor: actor(), id: id('follow'), submittedAt: new Date().toISOString() }); s.records.push(record); delete s.drafts[taskId + ':' + channel]; }); showToast(channel === 'sms' ? '已创建演示发送任务，等待回执' : '记录已提交审核'); records(task.enrollmentId); }); };
    }
    function records(enrollmentId = '', reviewOnly = false) {
      load(); const query = filters.query.toLowerCase(); const items = state.records.filter(r => (!enrollmentId || r.enrollmentId === enrollmentId) && (manager() || r.actor === actor()) && r.kind === selectedKind && (!reviewOnly || r.status === 'pending' || r.appeal?.status === 'pending') && matchesIntent(r, recordIntent) && recordSearchText(r).includes(query));
      const frame = page(reviewOnly ? '跟进与申诉审核' : '跟进记录查询', `${recordKindScope ? '' : tabs([['activity', '活动跟进'], ['project', '项目跟进']], selectedKind, 'data-pf-record-kind')}<form class="pf-audit-query" data-pf-record-search>${intentSelect(recordIntent, 'data-pf-record-intent')}<div class="pf-search"><input name="query" value="${escape(filters.query)}" aria-label="查询跟进记录" placeholder="姓名 / 手机号 / 备注 / 标签"><button>查询</button><button type="button" data-pf-record-reset>重置</button></div></form><p class="pf-note">${items.length} 条 · ${selectedKind === 'project' ? '项目跟进' : '活动跟进'}</p>${items.map(r => `<article class="pf-card"><header><b>${escape(r.name)} · ${escape(r.project)}</b><span class="pf-badge">${r.review?.mode === 'automatic' ? '自动审核通过' : statusNames[r.status]}</span></header><p>${channels[r.channel] || '到店申诉'} · ${escape(r.actor)} · ${r.createdAt}</p>${r.channel === 'phone' ? intentTag(r) + `<p data-pf-call-remark>备注内容：${escape(typeof r.remark === 'string' && r.remark.trim() ? r.remark : '未填写')}</p>` : ''}<p>应跟进 ${r.due}${r.channel === 'phone' ? '' : ' · ' + escape(r.content)}</p>${r.evidence ? `<p>凭据：${escape(r.evidence)}</p>` : ''}${r.review ? `<p>审核：${escape(r.review.actor)} · ${escape(r.review.note || '通过')} · ${escape(timeText(r.review.at))}</p>` : ''}${r.appeal ? `<div class="pf-callout"><b>申诉：${{ pending: '待审核', approved: '已通过，免除处罚', rejected: '已驳回' }[r.appeal.status]}</b><p>${escape(r.appeal.reason)}</p><p>凭据：${escape(r.appeal.evidence)}</p>${r.appeal.reviewNote ? `<p>审核意见：${escape(r.appeal.reviewNote)}</p>` : ''}</div>` : ''}<footer>${r.status === 'delivery' ? button('模拟成功回执', `data-pf-receipt="${r.id}:success"`, true) + button('模拟失败回执', `data-pf-receipt="${r.id}:failed"`) : ''}${manager() && r.status === 'pending' && reviewableRecord(state, r, ui.rewardRules?.() || {}) ? button('进入坐席审核', `data-pf-open-audit="${r.kind}" data-pf-open-audit-channel="${r.channel}"`, true) : ''}${manager() && r.appeal?.status === 'pending' ? button('审核申诉', `data-pf-appeal-review="${r.id}"`, true) : ''}</footer></article>`).join('') || '<div class="pf-empty">暂无符合条件的记录</div>'}`, recordsBack);
      const searchRecords = () => { const data = new FormData(frame.querySelector('form')); filters.query = String(data.get('query') || '').trim(); recordIntent = String(data.get('intent') || 'all'); records(enrollmentId, reviewOnly); };
      frame.querySelector('form').onsubmit = ev => { ev.preventDefault(); searchRecords(); };
      frame.querySelector('[data-pf-record-intent]').onchange = searchRecords;
      frame.querySelector('[data-pf-record-reset]').onclick = () => { filters.query = ''; recordIntent = 'all'; records(enrollmentId, reviewOnly); };
    }
    function review(recordId, approved) {
      requireManager(); const r = state.records.find(r => r.id === recordId);
      const frame = page(approved ? '确认跟进审核' : '驳回并登记罚款', `<form class="pf-card pf-form"><h3>${escape(r.name)} · ${escape(r.project)}</h3><p>${r.channel === "sms" ? "短信内容" : "备注内容"}：${escape(r.channel === "phone" ? r.remark ?? r.content : r.content)}</p>${approved ? "" : `<p class="pf-callout">驳回后不计佣，并登记罚款 ${money((ui.rewardRules?.().penalty || 0) * 100)}。请填写不达标原因。</p>`}<label>审核意见${approved ? '（选填）' : '（必填）'}<textarea name="note" maxlength="500" ${approved ? '' : 'required'}></textarea></label><button class="pf-button is-primary">确认${approved ? '通过' : '驳回并罚款'}</button></form>`, () => auditContext ? auditList() : records());
      frame.querySelector('form').onsubmit = ev => { ev.preventDefault(); attempt(() => { requireManager(); mutate(s => approve(s, recordId, approved, new FormData(ev.target).get('note'), actor(), new Date().toISOString(), ui.rewardRules?.())); showToast('审核结果已保存'); if (auditContext) auditList(); else records(); }); };
    }
    function appeal(taskId) {
      load(); const t = tasks(state).find(t => t.id === taskId); if (!t || !scoped(t) || t.status === 'done' || t.records.some(r => r.appeal?.status === 'pending')) return;
      const frame = page('跟进申诉', `<form class="pf-form pf-card"><h3>${escape(t.enrollment.name)} · ${escape(t.enrollment.policy.name)}</h3><p>应跟进 ${t.due}；顾客已到店或已通过微信维护，可提交凭据，由管理者核对。</p><label>申诉原因<textarea name="reason" required maxlength="500"></textarea></label>${field('到店单号 / 微信维护记录凭据', 'evidence', '', 'text', 'required maxlength="200"')}<button class="pf-button is-primary">提交申诉，等待审核</button></form>`, list);
      frame.querySelector('form').onsubmit = ev => { ev.preventDefault(); attempt(() => { const fields = Object.fromEntries(new FormData(ev.target)); if (!fields.reason.trim() || !fields.evidence.trim()) throw Error('请填写申诉原因和凭据'); mutate(s => { const fresh = tasks(s).find(x => x.id === taskId); if (!fresh || fresh.status === 'done' || fresh.records.some(r => r.appeal?.status === 'pending')) throw Error('本次跟进已处理'); s.records.push({ id: id('appeal'), taskId, enrollmentId: t.enrollmentId, kind: t.enrollment.policy.kind, channel: '', name: t.enrollment.name, phone: t.enrollment.phone, project: t.enrollment.policy.name, actor: actor(), createdAt: day(), due: t.due, content: fields.reason.trim(), status: 'rejected', appeal: { status: 'pending', reason: fields.reason.trim(), evidence: fields.evidence.trim() } }); }); showToast('申诉已提交，暂缓处罚'); records(t.enrollmentId); }); };
    }
    function reviewAppeal(recordId) {
      requireManager(); const r = state.records.find(r => r.id === recordId);
      const frame = page('审核跟进申诉', `<form class="pf-card pf-form"><h3>${escape(r.name)} · ${escape(r.project)}</h3><p>${escape(r.appeal.reason)}</p><p>凭据：${escape(r.appeal.evidence)}</p><label>审核结果<select name="result"><option value="approved">通过申诉，免除本次处罚</option><option value="rejected">驳回申诉</option></select></label><label>核实说明<textarea name="note" required maxlength="500"></textarea></label><button class="pf-button is-primary">保存审核结果</button></form>`, () => records());
      frame.querySelector('form').onsubmit = ev => { ev.preventDefault(); attempt(() => { requireManager(); const data = Object.fromEntries(new FormData(ev.target)); if (!data.note.trim()) throw Error('请填写核实说明'); mutate(s => { const record = s.records.find(x => x.id === recordId); if (record?.appeal?.status !== 'pending') throw Error('申诉已被处理'); record.appeal = { ...record.appeal, status: data.result, reviewNote: data.note.trim(), reviewer: actor(), reviewedAt: day() }; }); records(); }); };
    }
    function policies(kind = selectedKind) {
      requireManager(); load();
      page(kind === 'project' ? '项目与跟进设置' : '活动跟进设置', `<p class="pf-note">${kind === 'project' ? '设置项目维护间隔；新增项目请点项目审核顶部图标。' : '按活动分别设置维护有效时间。'}</p><div class="pf-settings-list">${state.policies.filter(p => p.kind === kind).map(p => `<button type="button" class="pf-setting-row" data-pf-policy="${p.id}"><span><b>${escape(p.name)}</b><small>${ruleText(p)}</small><small>${p.channels.map(c => channels[c]).join('、')}</small></span>${icon('chevron-right')}</button>`).join('')}</div>`, activeNavigation);
    }
    function editPolicy(policyId, onReturn) {
      requireManager(); load(); const p = state.policies.find(p => p.id === policyId) || { id: id('policy'), kind: 'project', name: '', note: '', firstDays: 7, firstCount: 3, laterDays: 15, graceDays: 1, channels: ['phone', 'sms'] };
      const back = onReturn || (() => policies(p.kind)), activity = p.kind === 'activity';
      const timing = activity ? field(p.activity === 'monthly' ? '允许延迟维护的最多天数为（天）' : activities[p.activity] + '提前多少天维护有效', p.activity === 'monthly' ? 'delayDays' : 'advanceDays', p.activity === 'monthly' ? p.delayDays : p.advanceDays, 'number', 'required min="0" max="365" step="1"') : `<div class="pf-form-grid">${field('初期每隔（天）', 'firstDays', p.firstDays, 'number', 'required min="1" max="365"')}${field('初期连续次数', 'firstCount', p.firstCount, 'number', 'required min="1" max="3"')}${field('后续每隔（天）', 'laterDays', p.laterDays, 'number', 'required min="1" max="365"')}${field('逾期宽限（天）', 'graceDays', p.graceDays, 'number', 'required min="0" max="30"')}</div>`;
      const note = activity ? p.activity === 'monthly' ? '以拨号器具体推送时间为判断条件' : p.activity === 'birthday' ? '从生日前设置的天数起至生日当天为有效期，生日过后再维护无效。' : '从活动日期前设置的天数起至活动当天为有效期。' : '按项目进度持续跟进，服务期满停止；已有项目保留登记时的约定。';
      const frame = page(activity ? p.name + '设置' : policyId === 'new' ? '新增项目' : '项目跟进设置', `<form class="pf-card pf-form pf-compact" data-pf-policy-form>${activity ? '' : field('项目名称', 'name', p.name, 'text', 'required maxlength="60"') + '<label>项目内容 / 备注<textarea name="note" rows="2" maxlength="1000">' + escape(p.note) + '</textarea></label>'}${timing}<p class="pf-note">${note}</p><fieldset class="pf-inline-options"><legend>人工跟进方式</legend>${Object.entries(channels).map(([key, text]) => `<label class="pf-check"><input type="checkbox" name="channels" value="${key}" ${p.channels.includes(key) ? 'checked' : ''}>${text}</label>`).join('')}</fieldset><p class="pf-note">短信内容至少 ${smsMinimum(state, p.kind)} 字；可在“短信输入文字数量设置”中修改。</p><button class="pf-button is-primary">保存跟进设置</button></form>`, back);
      frame.querySelector('form').onsubmit = ev => { ev.preventDefault(); attempt(() => {
        requireManager(); const data = new FormData(ev.target), next = { ...p, channels: data.getAll('channels') };
        if (activity) { const k = p.activity === 'monthly' ? 'delayDays' : 'advanceDays'; next[k] = Number(data.get(k)); }
        else { next.name = data.get('name').trim(); next.note = data.get('note').trim(); ['firstDays','firstCount','laterDays','graceDays'].forEach(k => { next[k] = Number(data.get(k)); }); }
        validatePolicy(next); mutate(s => { const i = s.policies.findIndex(v => v.id === p.id); if (i < 0) s.policies.push(next); else s.policies[i] = next; }); showToast('跟进设置已保存'); back();
      }); };
    }
    function smsConditions() {
      requireManager(); load();
      const frame = page('短信输入文字数量设置', `<form class="pf-card pf-form pf-compact"><h3>${reviewKinds[selectedKind]} · 短信内容要求</h3>${field('短信内容最少字数', 'minCharacters', smsMinimum(state, selectedKind), 'number', 'required min="1" max="1000" step="1"')}<p class="pf-note">由店员逐条编辑，至少达到设置字数才能提交；空格与换行不计入字数。</p><button class="pf-button is-primary">保存短信输入文字数量</button></form>`, activeNavigation, false);
      frame.querySelector('form').onsubmit = e => { e.preventDefault(); attempt(() => { requireManager(); const minCharacters = Number(new FormData(e.target).get('minCharacters')); if (!Number.isInteger(minCharacters) || minCharacters < 1 || minCharacters > 1000) throw Error('请输入 1–1000 的整数'); mutate(s => { s.smsRules ||= {}; s.smsRules[selectedKind] = { minCharacters }; }); showToast('短信输入文字数量已保存'); smsConditions(); }); };
    }
    function alerts(back = activeNavigation) {
      requireManager(); load(); if (selectedKind === 'activity' && selectedActivity === 'all') selectedActivity = 'birthday';
      const alertKey = selectedKind + (selectedKind === 'activity' ? ':' + selectedActivity : '') + ':' + channel, a = state.alertRules?.[alertKey] || state.alerts;
      const frame = page(alertKindScope === 'project' ? '项目跟进提醒设置' : '人工跟进提醒设置', `${alertKindScope ? '' : tabs([['activity', '活动跟进'], ['project', '项目跟进']], selectedKind, 'data-pf-alert-kind')}${selectedKind === 'activity' ? tabs(Object.entries(activities), selectedActivity, 'data-pf-alert-activity') : ''}${tabs([['phone', '电话跟进'], ['sms', '短信跟进']], channel, 'data-pf-alert-channel')}<form class="pf-form pf-reminder-form"><label class="pf-check"><input type="checkbox" name="enabled" ${a.enabled ? 'checked' : ''}>开启人工跟进提醒</label><p class="pf-note">每项提醒单独选择接收角色，互不影响；未选角色的内容不发送。</p>${Object.entries(reminderItems).map(([k,label]) => { const item = reminderItem(a,k); return `<fieldset class="pf-reminder-item" data-pf-reminder-item="${k}"><legend><label class="pf-check"><input type="checkbox" name="${k}" ${item.enabled ? 'checked' : ''}>${label}</label></legend><div class="pf-role-options">${recipientRoles.map(role => `<label class="pf-check"><input type="checkbox" name="${k}-recipients" value="${role}" ${item.recipients.includes(role) ? 'checked' : ''}>${role}</label>`).join('')}</div></fieldset>`; }).join('')}<button class="pf-button is-primary">保存商户跟进提醒</button></form>`, back);
      frame.querySelector('form').onsubmit = e => { e.preventDefault(); attempt(() => { requireManager(); const data = new FormData(e.target); mutate(s => { s.alertRules ||= {}; s.alertRules[alertKey] = { enabled: data.has('enabled'), items: Object.fromEntries(Object.keys(reminderItems).map(k => [k, { enabled: data.has(k), recipients: data.getAll(k + '-recipients').filter(r => recipientRoles.includes(r)) }])) }; }); showToast('商户跟进提醒已保存'); alerts(back); }); };
    }
    function ledger() {
      load(); const all = tasks(state).filter(scoped), rules = ui.rewardRules?.() || { reward: 6, penalty: 2 };
      const earned = state.records.filter(r => r.kind === selectedKind && r.status === 'approved' && (manager() || r.actor === actor()));
      const rejected = state.records.filter(r => r.kind === selectedKind && r.status === 'rejected' && r.penaltyCents > 0 && (manager() || r.actor === actor()));
      const overdue = all.filter(t => t.status === 'overdue' || t.status === 'ended' && (!t.enrollment.closedAt || t.due <= t.enrollment.closedAt) && day() > addDays(t.due, t.enrollment.policy.graceDays));
      page('人工跟进奖励与处罚', `<section class="pf-card"><h3>电话与短信维护奖励</h3><p>电话和短信审核通过后才计佣并待核发；逾期先报警，由管理者核实处罚。到店或微信维护凭据可申诉。</p>${button('查看跟进奖励与处罚规则', 'data-pf-route="reward-rules"')}</section><section class="pf-summary"><div><b>${money(earned.reduce((sum, r) => sum + (r.rewardCents || 0), 0))}</b><small>审核通过待核发</small></div><div><b>${overdue.length}</b><small>逾期待核实</small></div><div><b>${money(rules.penalty * 100)}</b><small>每次处罚标准</small></div></section>${earned.map(r => `<article class="pf-card"><header><b>${escape(r.name)} · ${escape(r.project)}</b><span>${money(r.rewardCents || 0)}</span></header><p>${channels[r.channel]} · ${escape(r.actor)} · ${escape(timeText(r.review.at))}</p><p>已通过 · 待核发</p></article>`).join('')}${rejected.map(r => `<article class="pf-card"><header><b>${escape(r.name)} · ${escape(r.project)}</b><span class="pf-badge is-danger">已驳回 · 罚款 ${money(r.penaltyCents)}</span></header><p>${escape(r.actor)} · ${escape(r.penaltyReason)}</p><p>不计佣 · ${r.penaltyMode === "online" ? "线上结算" : "待线下结算"}</p></article>`).join('')}${overdue.map(t => `<article class="pf-card"><header><b>${escape(t.enrollment.name)} · 第${t.number}次</b><span class="pf-badge is-danger">跟进不到位报警</span></header><p>${escape(t.enrollment.policy.name)} · 应跟进 ${t.due}</p><p>待核实处罚 ${money(rules.penalty * 100)}</p>${button('提交到店 / 微信申诉', `data-pf-appeal="${escape(t.id)}"`)}</article>`).join('')}`, activeNavigation);
    }
    function endProject(enrollmentId) {
      requireManager(); const frame = page('结束本次项目', `<form class="pf-form pf-card"><p>结束后停止后续人工跟进任务，历史记录与审核记录保留。</p><label>结束原因<textarea name="reason" maxlength="300" required></textarea></label><button class="pf-button is-primary">确认结束本次项目</button></form>`, () => detail(enrollmentId));
      frame.querySelector('form').onsubmit = ev => { ev.preventDefault(); attempt(() => { requireManager(); const reason = new FormData(ev.target).get('reason').trim(); if (!reason) throw Error('请填写结束原因'); mutate(s => { const e = s.enrollments.find(x => x.id === enrollmentId); e.closedAt = day(); e.closedReason = reason; }); showToast('项目已结束，后续提醒已停止'); detail(enrollmentId); }); };
    }
    function handle(event, frame) {
      const b = event.target.closest('button'); if (!b || !frame.contains(b)) return;
      attempt(() => {
        if (b.dataset.pfSeatKind || b.dataset.pfOpenAudit) { auditContext = true; selectedKind = b.dataset.pfSeatKind || b.dataset.pfOpenAudit; auditChannel = b.dataset.pfOpenAuditChannel || 'phone'; auditFilters = { status: 'pending', query: '', intent: 'all' }; auditList(); }
        if (b.dataset.pfAuditChannel && channels[b.dataset.pfAuditChannel]) { auditChannel = b.dataset.pfAuditChannel; auditList(); }
        if (b.hasAttribute('data-pf-audit-reset')) { auditFilters.query = ''; auditFilters.intent = 'all'; auditList(); }
        if (b.dataset.pfAuditStatus) { auditFilters.status = b.dataset.pfAuditStatus; auditList(); }
        if (b.hasAttribute('data-pf-seat-list')) auditList();
        if (b.hasAttribute('data-pf-new-project')) editPolicy('new', auditList);
        if (b.hasAttribute('data-pf-sms-settings')) smsConditions();
        if (b.hasAttribute('data-pf-native-appeals')) { requireManager(); ui.appeals?.(auditList); }
        if (b.hasAttribute('data-pf-seat-home')) auditHub();
        if (b.hasAttribute('data-pf-review-settings')) reviewConditions();
        if (b.hasAttribute('data-pf-add')) chooseMember();
        if (b.hasAttribute('data-pf-new-member')) newMember();
        if (b.dataset.pfMember) enroll(b.dataset.pfMember);
        if (b.dataset.pfDetail) detail(b.dataset.pfDetail);
        if (b.dataset.pfCompose) compose(b.dataset.pfCompose);
        if (b.hasAttribute('data-pf-records')) { filters.query = ''; records(b.dataset.pfRecords); }
        if (b.dataset.pfWorkKind) { selectedKind = b.dataset.pfWorkKind; selectedActivity = 'all'; list(); }
        if (b.dataset.pfActivity) { selectedActivity = b.dataset.pfActivity; list(); }
        if (b.dataset.pfChannel) { channel = b.dataset.pfChannel; list(); }
        if (b.dataset.pfRecordKind) { selectedKind = b.dataset.pfRecordKind; filters.query = ''; records(); }
        if (b.dataset.pfStatus) { filters.status = b.dataset.pfStatus; list(); }
        if (b.dataset.pfPolicy) editPolicy(b.dataset.pfPolicy);
        if (b.dataset.pfAppeal) appeal(b.dataset.pfAppeal);
        if (b.dataset.pfAppealReview) reviewAppeal(b.dataset.pfAppealReview);
        if (b.dataset.pfReview) { const [rid, result] = b.dataset.pfReview.split(':'); review(rid, result === 'approve'); }
        if (b.dataset.pfEnd) endProject(b.dataset.pfEnd);
        if (b.dataset.pfReceipt) { const [rid, result] = b.dataset.pfReceipt.split(':'); mutate(s => { const r = s.records.find(r => r.id === rid); if (r?.status !== 'delivery' || !manager() && r.actor !== actor()) throw Error('该发送任务已处理'); applySmsReceipt(s, r.id, result === 'success', 'DEMO-SMS-' + r.id); }); records(); }
        if (b.dataset.pfAlertActivity) { selectedActivity = b.dataset.pfAlertActivity; alerts(); }
        if (b.dataset.pfAlertChannel) { channel = b.dataset.pfAlertChannel; alerts(); }
        if (b.dataset.pfAlertKind) { selectedKind = b.dataset.pfAlertKind; alerts(); }
        if (b.dataset.pfDial) { const e = state.enrollments.find(e => e.id === b.dataset.pfDial), taskId = frame.dataset.projectTaskId; mutate(s => { s.drafts ||= {}; s.drafts[taskId + ':' + channel] = Object.fromEntries(new FormData(frame.querySelector('form'))); }); ui.dial?.(e.name, e.phone, () => compose(taskId)); }
        if (b.dataset.pfRoute) {
          const route = b.dataset.pfRoute;
          if (['project', 'activity'].includes(route)) { selectedKind = route; filters = { query: '', status: 'active' }; list(); }
          if (route === 'records') { recordKindScope = selectedKind; filters.query = ''; records(); }
          if (route === 'review') { requireManager(); recordKindScope = selectedKind; filters.query = ''; records('', true); }
          if (route === 'policies') policies('project');
          if (route === 'activity-settings') policies('activity');
          if (route === 'alerts') { alertKindScope = selectedKind; alerts(); }
          if (route === 'ledger') ledger();
          if (route === 'reward-rules') { requireManager(); ui.rewards?.(root.querySelector('.is-app-active'));  }
        }
      });
    }
    function refreshReminders() {
      load(); const list = root.querySelector('[data-flow-kind="home-main"] .mss-reminder-list');
      if (!list) return;
      list.querySelectorAll('[data-pf-home-reminder]').forEach(e => e.remove());
      if (broken || context().mode !== 'demo') return;
      for (const kind of ['project', 'activity']) {
        const relevant = tasks(state).filter(t => t.enrollment.policy.kind === kind && (manager() || t.enrollment.clerk === actor()));
        const visible = relevant.filter(t => t.enrollment.policy.channels.some(c => { const a = state.alertRules?.[kind + (kind === 'activity' ? ':' + t.enrollment.policy.activity : '') + ':' + c] || state.alerts, item = reminderItem(a, t.status === 'due' ? 'due' : t.status === 'overdue' ? 'overdue' : 'results'); return a.enabled && ['due','overdue','review'].includes(t.status) && item.enabled && item.recipients.includes(context().role || (manager() ? '店主' : '店员')); }));
        if (!visible.length) continue;
        const item = document.createElement('button'); item.type = 'button'; item.className = 'mss-reminder-item'; item.dataset.pfHomeReminder = kind;
        item.innerHTML = '<span class="c-green">' + icon('clipboard-list') + '</span><span><b>' + (kind === 'project' ? '项目跟进' : '活动跟进') + ' · ' + visible.length + ' 项待处理</b><small>按项目活动设置触发 · 查看跟进与逾期提醒</small></span><em class="is-blue">去处理</em>';
        item.onclick = e => { e.stopPropagation(); openSeatAudit(); selectedKind = kind; auditFilters = { status: 'pending', query: '', intent: 'all' }; auditList(); }; list.prepend(item);
      }
      refreshIcons();
    }
    function mountOutbound(workbench) {
      if (!workbench) return;
      const panel = workbench.querySelector('[data-outbound-panel="tasks"]');
      const nav = document.createElement('div'); nav.className = 'pf-outbound-nav';
      nav.innerHTML = tabs([['activity', '活动跟进'], ['project', '项目跟进']], 'activity', 'data-pf-outbound-kind') + `<div class="pf-outbound-tools">${button('生日', 'data-pf-outbound-activity="birthday"')}${button('每月领取', 'data-pf-outbound-activity="monthly"')}${button('短信跟进', 'data-pf-outbound-sms', true)}</div>`;
      panel.querySelector('.mss-outbound-filter.is-member-status').before(nav);
      nav.onclick = event => {
        const b = event.target.closest('button'); if (!b) return;
        source = 'outbound';
        const back = () => { showFrame('outbound-main'); ui.outboundTasksView?.(); };
        if (b.dataset.pfOutboundKind === 'activity') open({ kind: 'activity', channel: 'phone', back, source: 'outbound' });
        if (b.dataset.pfOutboundKind === 'project') open({ kind: 'project', channel: 'phone', back, source: 'outbound' });
        if (b.dataset.pfOutboundActivity) open({ kind: 'activity', activity: b.dataset.pfOutboundActivity, channel: 'phone', back, source: 'outbound' });
        if (b.hasAttribute('data-pf-outbound-sms')) smsChooser(back);
      };
      const profile = workbench.querySelector('[data-outbound-panel="profile"]');
      if (profile) { const entry = document.createElement('div'); entry.className = 'pf-outbound-extra'; entry.innerHTML = button('短信跟进 · 活动 / 项目', 'data-pf-sms-entry'); entry.onclick = () => smsChooser(() => { showFrame('outbound-main'); ui.outboundTasksView?.(); }); profile.appendChild(entry); }
    }
    function smsChooser(back) {
      source = 'outbound';
      returnView = back; page('短信跟进', `<section class="pf-card"><h3>选择跟进业务</h3><p>由店员逐条编写短信，跟进时间读取项目活动设置。</p><div class="pf-menu">${button('项目跟进', 'data-pf-sms-kind="project"', true)}${button('活动跟进 · 生日 / 每月领取 / 抽奖 / 预售', 'data-pf-sms-kind="activity"')}</div></section>`, back, false).querySelectorAll('[data-pf-sms-kind]').forEach(b => { b.onclick = () => open({ kind: b.dataset.pfSmsKind, channel: 'sms', back, source: 'outbound' }); });
    }
    return { open, openSeatAudit, refreshAppeals, syncAudit: load, refreshReminders, openLedger: () => { load(); ledger(); }, alerts: options => { auditContext = false; alertKindScope = ''; source = 'merchant'; load(); returnView = options?.back || returnView; selectedKind = options?.kind || 'project'; alerts(options?.back); }, mountOutbound, openRecords: options => { auditContext = false; recordsBack = options?.back || list; recordKindScope = ''; source = 'merchant'; load(); selectedKind = options?.kind || 'project'; returnView = options?.back || returnView; filters.query = ''; recordIntent = 'all'; records(); }, navigation: back => { source = 'merchant'; navigation(back); }, snapshot: () => { load(); return clone(state); } };
  }
  return { create, schedule, tasks, createRecord, approve, seed, validatePolicy, addDays, day, hasCallContent, auditRows, reviewPolicy, automaticDeadline, applyAutomaticReviews, importActivityCalls, migrateState, migrateReviewPolicy, reminderItem, rejectionPenalties, smsMinimum, textLength, hasSmsContent, reviewableRecord, applySmsReceipt, memberIntent };
});
