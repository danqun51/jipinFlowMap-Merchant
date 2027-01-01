(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MerchantProjectOrders = api;
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';
  // 项目订单审核：新单首审、服务跟进（客户确认后商户服务确认）、分期/清款收款与退款。
  // 原型以本机模拟数据演示。各轮「待确认」口径在本文件中按下列规则落地，便于后续统一修改：
  //   · 标准服务时间：每次服务从排期开始日起，到下一次服务开始前一天结束；以客户确认时间判断是否超时。
  //   · 套餐有效期：最后一次服务的结束日；过期后未完成的服务显示「已过期」并失效。
  //   · 欠费期数：只计已到付款时间（待付款、逾期未付）的未付款期次，未到期的不计。
  //   · 分期金额：只改未付款期的本期应收，订单总额不变，差额由其他未付款期次平均分摊；已付款期不可改。
  //   · 分期时间：只改未付款期的到期日，其后期次整体顺延相同天数；已付款期不可改。
  const clone = value => JSON.parse(JSON.stringify(value));
  const yuan = cents => (Number(cents || 0) / 100).toFixed(2);
  const money = cents => '¥' + yuan(cents);
  const day = (value = new Date()) => new Date(value).toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
  const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') && new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value;
  function addMonths(value, count) {
    const [y, m, d] = value.split('-').map(Number);
    const first = new Date(Date.UTC(y, m - 1 + count, 1));
    const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    first.setUTCDate(Math.min(d, last));
    return first.toISOString().slice(0, 10);
  }
  const addDays = (value, count) => new Date(Date.parse(value + 'T00:00:00Z') + count * 86400000).toISOString().slice(0, 10);
  const daysBetween = (from, to) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);
  function addDateDuration(start, amount, unit) {
    if (!validDate(start) || !Number.isSafeInteger(Number(amount)) || Number(amount) < 0 || Number(amount) > 9999) return '';
    const count = Number(amount);
    const result = unit === 'day' ? addDays(start, count) : unit === 'month' ? addMonths(start, count) : unit === 'year' ? addMonths(start, count * 12) : '';
    return validDate(result) ? result : '';
  }
  function dateDurationBetween(start, end) {
    if (!validDate(start) || !validDate(end) || end < start) return { amount: 0, unit: 'day' };
    const [startYear, startMonth] = start.split('-').map(Number), [endYear, endMonth] = end.split('-').map(Number);
    const months = (endYear - startYear) * 12 + endMonth - startMonth;
    if (months >= 12 && months % 12 === 0 && addDateDuration(start, months / 12, 'year') === end) return { amount: months / 12, unit: 'year' };
    if (months > 0 && addDateDuration(start, months, 'month') === end) return { amount: months, unit: 'month' };
    return { amount: daysBetween(start, end), unit: 'day' };
  }
  const dateRangeWheelDuration = (start, end) => ({ duration: validDate(start) && validDate(end) && end >= start ? daysBetween(start, end) : 0, unit: 'day' });
  const DEFAULT_SERVICE_DURATION_DAYS = 7, DEFAULT_SERVICE_CYCLE_DAYS = 30;
  const DEFAULT_SERVICE_GAP_DAYS = DEFAULT_SERVICE_CYCLE_DAYS - DEFAULT_SERVICE_DURATION_DAYS;
  function serviceWindowBounds(order, no) {
    const service = order?.services?.find(item => Number(item.no) === Number(no));
    if (!service) return { minStart: '', maxEnd: '', previousEnd: '', nextStart: '' };
    const previous = order.services.filter(item => item.no < service.no && validDate(item.windowEnd)).sort((a, b) => b.no - a.no)[0];
    return { minStart: previous ? addDays(previous.windowEnd, 1) : '', maxEnd: '', previousEnd: previous?.windowEnd || '', nextStart: '' };
  }
  const lastServiceStart = order => (order?.services || []).filter(service => validDate(service.windowStart)).sort((a, b) => Number(b.no) - Number(a.no))[0]?.windowStart || '';
  function serviceGapWarnings(services, serviceNo, maxGapDays = DEFAULT_SERVICE_GAP_DAYS) {
    const scheduled = (services || []).filter(service => validDate(service.windowStart) && validDate(service.windowEnd) && service.windowEnd >= service.windowStart).slice().sort((a, b) => Number(a.no) - Number(b.no));
    const warnings = [];
    for (let index = 0; index < scheduled.length - 1; index++) {
      const previous = scheduled[index], next = scheduled[index + 1], gapDays = daysBetween(previous.windowEnd, next.windowStart);
      if (gapDays > maxGapDays && (serviceNo == null || Number(previous.no) === Number(serviceNo) || Number(next.no) === Number(serviceNo)))
        warnings.push({ fromNo: previous.no, toNo: next.no, days: gapDays, thresholdDays: maxGapDays });
    }
    return warnings;
  }
  const timeText = at => Number.isFinite(Date.parse(at)) ? new Date(at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '未记录';

  const STAFF = ['林小满', '陈思雨', '王晓晴'];
  const DOWN_PAYMENT = { nonzero: '非零首付', zero: '零首付' };
  const PLAN = { once: '一次性付款', installment: '分期付款' };
  const REVIEW = { pending: '待审核', approved: '已通过', rejected: '未通过' };
  const INSTALLMENT = { paid: '已付款', 'online-pending': '线上已付 · 待确认', overdue: '逾期未付', due: '待付款', future: '未到期' };
  const SERVICE = { 'awaiting-customer': '待客户确认', 'awaiting-merchant': '待服务确认', verified: '已确认', invalid: '服务失效' };
  const TIMING = { normal: '正常', 'due-soon': '即将到期', overtime: '已超时', expired: '已过期', upcoming: '未开始' };
  const CONFIRM_CHANNELS = ['用户端', '刷脸机'];
  const MEMBER_STORES = ['中心店', '河西店', '渠道店'];
  const PHONE_STATUSES = ['正常', '停机', '空号'];
  const LOCALITIES = ['正常会员', '本地会员', '外地会员', '周边会员', '外出会员'];
  const PUSH_CHANNELS = [
    { key: 'seat', label: '坐席', icon: 'headset' },
    { key: 'sms', label: '短信', icon: 'message-square' },
    { key: 'wechat', label: '微信', icon: 'bell' },
    { key: 'official', label: '公众号推送', icon: 'messages-square' }
  ];
  const pushChannelKey = channel => {
    const value = String(channel || '');
    if (/坐席|人工呼叫/.test(value)) return 'seat';
    if (/短信/.test(value)) return 'sms';
    if (/公众号/.test(value)) return 'official';
    if (/微信|小程序/.test(value)) return 'wechat';
    return '';
  };
  const pushRecordTime = item => String(item.sentAt || item.dialedAt || item.at || '');
  const DUE_SOON_DAYS = 3;
  const PAYMENT_PROOF_MAX_BYTES = 5 * 1024 * 1024;
  const PAYMENT_PROOF_DATA_MAX_LENGTH = 2500000;
  const PAYMENT_PROOF_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const paymentProofValid = proof => Boolean(proof
    && typeof proof.name === 'string' && proof.name.trim() && proof.name.length <= 128
    && PAYMENT_PROOF_TYPES.includes(proof.mime)
    && Number.isSafeInteger(proof.size) && proof.size > 0 && proof.size <= PAYMENT_PROOF_MAX_BYTES
    && typeof proof.dataUrl === 'string' && proof.dataUrl.length <= PAYMENT_PROOF_DATA_MAX_LENGTH
    && new RegExp(`^data:${proof.mime.replace('/', '\\/')};base64,[A-Za-z0-9+/=]+$`).test(proof.dataUrl));
  const paymentDescriptionValid = value => typeof value === 'string' && value.trim().length >= 5 && value.trim().length <= 200;
  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      if (typeof FileReader !== 'function') { reject(Error('当前环境无法读取图片，请更换浏览器后重试')); return; }
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(Error('付款截图读取失败，请重新选择'));
      reader.onerror = () => reject(Error('付款截图读取失败，请重新选择'));
      reader.readAsDataURL(file);
    });
  }
  async function preparePaymentProof(file) {
    if (!file || !PAYMENT_PROOF_TYPES.includes(file.type)) throw Error('请上传 JPG、PNG 或 WebP 格式的付款截图');
    if (!Number.isSafeInteger(file.size) || file.size <= 0 || file.size > PAYMENT_PROOF_MAX_BYTES) throw Error('付款截图不能为空，且不能超过 5 MB');
    let dataUrl = await readFileAsDataUrl(file), mime = file.type;
    if (typeof Image === 'function' && typeof document === 'object' && document.createElement) {
      const image = await new Promise((resolve, reject) => {
        const element = new Image();
        element.onload = () => resolve(element);
        element.onerror = () => reject(Error('图片无法打开，请换一张付款截图'));
        element.src = dataUrl;
      });
      const scale = Math.min(1, 1280 / image.width, 1280 / image.height);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext('2d');
      if (!context) throw Error('付款截图压缩失败，请换一张图片');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      dataUrl = canvas.toDataURL('image/jpeg', 0.78);
      mime = 'image/jpeg';
    }
    const proof = { name: String(file.name || '付款截图'), mime, size: file.size, dataUrl };
    if (!paymentProofValid(proof)) throw Error('付款截图处理失败，请重新上传');
    return proof;
  }
  const memberLevel = customer => customer.level || '未记录';
  const channelName = channel => channel === 'online' ? '线上付款' : channel === 'offline' ? '线下付款' : '未付款';

  function paymentSchedule({ plan, totalCents, count = 1, intervalMonths = 1, downPayment = 'nonzero', depositCents = 0, start }) {
    if (!validDate(start)) throw Error('请填写有效的下单日期');
    if (!Number.isInteger(totalCents) || totalCents <= 0) throw Error('订单金额无效');
    if (!DOWN_PAYMENT[downPayment]) throw Error('请选择零首付或非零首付');
    if (!Number.isInteger(depositCents) || depositCents < 0 || depositCents > totalCents) throw Error('定金金额无效');
    if (depositCents && (plan !== 'installment' || downPayment !== 'zero')) throw Error('定金仅适用于零首付分期订单');
    if (plan === 'once') return [{ no: 1, start, end: start, dueCents: totalCents }];
    if (plan !== 'installment') throw Error('请选择一次性付款或分期付款');
    if (!Number.isInteger(count) || count < 2 || count > 36) throw Error('分期期数为 2—36 期');
    if (!Number.isInteger(intervalMonths) || intervalMonths < 1 || intervalMonths > 12) throw Error('每期间隔为 1—12 个月');
    // 零首付定金单独计收，后续分期只均分订单总额扣除定金后的余额。
    const installmentTotalCents = totalCents - depositCents;
    const base = Math.floor(installmentTotalCents / count);
    return Array.from({ length: count }, (_, i) => {
      const offset = (downPayment === 'zero' ? i + 1 : i) * intervalMonths;
      return { no: i + 1, start: addMonths(start, offset), end: addDays(addMonths(start, offset + intervalMonths), -1), dueCents: i === count - 1 ? installmentTotalCents - base * (count - 1) : base };
    });
  }
  // 标准服务时间：连续排期，每次结束日 = 下一次开始前一天。
  function serviceWindows(start, count, days) {
    return Array.from({ length: count }, (_, i) => ({ windowStart: addDays(start, i * days), windowEnd: addDays(start, (i + 1) * days - 1) }));
  }
  function installmentState(item, today) {
    if (item.status === 'paid') return 'paid';
    if (item.status === 'online-pending') return 'online-pending';
    if (today > item.end) return 'overdue';
    return today >= item.start ? 'due' : 'future';
  }
  const paidCents = order => order.installments.reduce((sum, item) => sum + (item.status === 'paid' ? item.paidCents : 0), 0);
  const depositPaidCents = order => Number.isInteger(order.deposit?.paidCents) ? order.deposit.paidCents : 0;
  const giftPaidCents = order => (order.gifts || []).reduce((sum, gift) => sum + (Number.isInteger(gift.paidCents) ? gift.paidCents : 0), 0);
  const giftDueCents = order => (order.gifts || []).reduce((sum, gift) => sum + (Number.isInteger(gift.amountCents) ? gift.amountCents : 0), 0);
  const projectReceivedCents = order => paidCents(order) + depositPaidCents(order);
  const collectedCents = order => projectReceivedCents(order) + giftPaidCents(order);
  const refundCategory = refund => refund.category || 'order';
  const refundedCents = (order, category) => (order.refunds || []).filter(item => category ? refundCategory(item) === category : true).reduce((sum, item) => sum + item.cents, 0);
  const refundableCents = (order, category = 'order') => {
    if (category === 'deposit') return Math.max(0, depositPaidCents(order) - refundedCents(order, 'deposit'));
    if (category === 'gift') return Math.max(0, giftPaidCents(order) - refundedCents(order, 'gift'));
    return Math.max(0, paidCents(order) - refundedCents(order, 'order'));
  };
  const depositRefundableCents = order => refundableCents(order, 'deposit');
  const giftRefundableCents = (order, giftId) => {
    const gift = (order.gifts || []).find(item => String(item.id) === String(giftId));
    if (!gift) return 0;
    const alreadyRefunded = (order.refunds || []).filter(item => refundCategory(item) === 'gift' && String(item.giftId) === String(giftId)).reduce((sum, item) => sum + item.cents, 0);
    return Math.max(0, (Number.isInteger(gift.paidCents) ? gift.paidCents : 0) - alreadyRefunded);
  };
  const isSettled = order => order.installments.every(item => item.status === 'paid');
  const paymentBucket = order => order.plan === 'once' || isSettled(order) ? 'full' : 'installment';
  const nextUnpaid = order => order.installments.find(item => item.status !== 'paid');
  const currentPeriod = order => nextUnpaid(order) || order.installments.at(-1);
  const owedPeriods = (order, today) => order.installments.filter(item => ['due', 'overdue'].includes(installmentState(item, today)));
  const serviceValidUntil = order => order.services.reduce((max, s) => s.windowEnd && s.windowEnd > max ? s.windowEnd : max, '');
  function serviceTiming(order, service, today) {
    if (!service.windowEnd) return 'normal';
    if (service.status !== 'awaiting-customer') return day(service.customerConfirmedAt) > service.windowEnd ? 'overtime' : 'normal';
    const until = serviceValidUntil(order);
    if (until && today > until) return 'expired';
    if (today > service.windowEnd) return 'overtime';
    if (today < service.windowStart) return 'upcoming';
    return daysBetween(today, service.windowEnd) < DUE_SOON_DAYS ? 'due-soon' : 'normal';
  }
  function serviceRemainingDays(service, today = day()) {
    if (!service || !['awaiting-customer', 'awaiting-merchant'].includes(service.status) || !service.windowEnd) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(service.windowEnd) || !Number.isFinite(Date.parse(service.windowEnd + 'T00:00:00Z'))) return null;
    if (service.windowStart && today < service.windowStart) return null;
    const remaining = daysBetween(today, service.windowEnd);
    return Number.isFinite(remaining) && remaining >= 0 ? remaining : null;
  }
  function paymentCountdown(item, today = day()) {
    if (!item || item.status === 'paid' || !validDate(item.end) || !validDate(today)) return null;
    const days = daysBetween(today, item.end);
    if (days < 0) return { tone: 'is-overdue', prefix: '已逾期', value: `${Math.abs(days)}天` };
    if (days === 0) return { tone: 'is-today', prefix: '付款截止', value: '今天' };
    return { tone: days <= DUE_SOON_DAYS ? 'is-soon' : 'is-remaining', prefix: '剩余付款时间', value: `${days}天` };
  }
  function serviceNotPerformed(order, service, today = day()) {
    return service.status === 'invalid' || (service.status !== 'verified' && ['expired', 'overtime'].includes(serviceTiming(order, service, today)));
  }
  function progress(order, today) {
    const states = order.installments.map(item => installmentState(item, today));
    const next = order.installments.find((item, i) => !['paid', 'online-pending'].includes(states[i]));
    return {
      paidCents: paidCents(order), refundedCents: refundedCents(order), paidPeriods: states.filter(s => s === 'paid').length, periods: order.installments.length,
      verified: order.services.filter(s => s.status === 'verified').length, services: order.services.length,
      overdue: states.filter(s => s === 'overdue').length, due: states.filter(s => s === 'due').length, onlinePending: states.filter(s => s === 'online-pending').length,
      awaitingMerchant: order.services.filter(s => s.status === 'awaiting-merchant' && !serviceNotPerformed(order, s, today)).length, nextDue: next ? next.end : ''
    };
  }
  function todos(order, today) {
    if (order.review.status === 'pending') return ['待审核'];
    if (order.review.status === 'rejected') return [];
    const p = progress(order, today);
    return [p.overdue && '有逾期', p.onlinePending && '待确认收款', p.awaitingMerchant && '服务待确认'].filter(Boolean);
  }

  function log(order, actor, now, kind, text, extra = {}) {
    order.logs = order.logs || [];
    order.logs.push({ at: now, actor, kind, text, ...extra });
  }
  const find = (list, no, label) => { const item = list.find(x => x.no === Number(no)); if (!item) throw Error('未找到' + label); return item; };
  const requireApproved = order => { if (order.review.status !== 'approved') throw Error('请先完成订单首审'); };
  const requireActor = actor => { if (!String(actor || '').trim()) throw Error('缺少操作人'); };
  const periodName = (order, item) => order.plan === 'once' ? '全款' : `第 ${item.no} 期`;

  function approveOrder(order, actor, now = new Date().toISOString()) {
    requireActor(actor);
    if (order.review.status !== 'pending') throw Error('该订单已审核');
    order.review = { status: 'approved', actor, at: now };
    log(order, actor, now, 'review', '首审通过：已核对客户、项目与接单店员');
    return order;
  }
  function rejectOrder(order, reason, actor, now = new Date().toISOString()) {
    requireActor(actor);
    if (order.review.status !== 'pending') throw Error('该订单已审核');
    const text = String(reason || '').trim();
    if (text.length < 2 || text.length > 30) throw Error('请填写 2—30 个字的未通过原因');
    order.review = { status: 'rejected', actor, at: now, reason: text };
    log(order, actor, now, 'review', '首审未通过：' + text);
    return order;
  }
  // 小程序支付结果：成功直接记「已付款 · 线上付款」并计入实收；失败保持待付，只留记录。
  function recordOnlinePayment(order, no, success, now = new Date().toISOString()) {
    const item = find(order.installments, no, '该期付款');
    if (item.status === 'paid') throw Error('该期已付款');
    if (success) {
      Object.assign(item, { status: 'paid', channel: 'online', paidCents: item.dueCents, paidAt: now, confirmedBy: '小程序支付', confirmedAt: now });
      log(order, '客户 ' + order.customer.name, now, 'payment', `${periodName(order, item)}小程序支付成功`, { amountCents: item.dueCents, period: item.no, channel: 'online' });
    } else {
      item.lastOnlineFailureAt = now;
      log(order, '客户 ' + order.customer.name, now, 'payment', `${periodName(order, item)}小程序支付失败，仍待付款`, { period: item.no, channel: 'online' });
    }
    return item;
  }
  function confirmOnlinePayment(order, no, actor, now = new Date().toISOString()) {
    requireActor(actor); requireApproved(order);
    const item = find(order.installments, no, '该期付款');
    if (item.status !== 'online-pending') throw Error('该期没有待确认的线上付款');
    Object.assign(item, { status: 'paid', channel: 'online', paidCents: item.onlinePaidCents ?? item.dueCents, confirmedBy: actor, confirmedAt: now });
    log(order, actor, now, 'payment', `${periodName(order, item)}线上付款确认`, { amountCents: item.paidCents, period: item.no, channel: 'online' });
    return item;
  }
  function selectOfflinePayment(order, no) {
    requireApproved(order);
    const item = find(order.installments, no, '该期付款');
    if (item.status !== 'unpaid') throw Error('该期已付款');
    item.channel = 'offline';
    return item;
  }
  function confirmOfflinePayment(order, no, actor, proof, description, now = new Date().toISOString()) {
    requireActor(actor); requireApproved(order);
    const item = find(order.installments, no, '该期付款');
    if (item.status !== 'unpaid') throw Error('该期已付款');
    if (!paymentProofValid(proof)) throw Error('请上传有效的付款截图（JPG、PNG 或 WebP，最多 5 MB）');
    if (!paymentDescriptionValid(description)) throw Error('请填写 5—200 字的线下收款说明');
    const note = description.trim();
    const paymentProof = { ...proof, description: note, uploadedBy: actor, uploadedAt: now };
    Object.assign(item, { status: 'paid', channel: 'offline', paidCents: item.dueCents, paidAt: now, confirmedBy: actor, confirmedAt: now, paymentProof });
    log(order, actor, now, 'payment', `${periodName(order, item)}线下结算已确认：${note}`, {
      amountCents: item.paidCents, period: item.no, channel: 'offline', offlineSettlement: true, proofName: proof.name, proofDescription: note
    });
    return item;
  }
  function recordOverdueSupplement(order, no, channel, actor, proof = null, description = '', now = new Date().toISOString()) {
    requireActor(actor); requireApproved(order);
    const item = find(order.installments, no, '该期付款');
    if (!['online', 'offline'].includes(channel)) throw Error('请选择线上付款或线下付款');
    if (installmentState(item, day(now)) !== 'overdue') throw Error('只有逾期未付期次可以登记补交');
    let paymentProof = null, note = '';
    if (channel === 'offline') {
      if (!paymentProofValid(proof)) throw Error('请上传有效的付款截图（JPG、PNG 或 WebP，最多 5 MB）');
      if (!paymentDescriptionValid(description)) throw Error('请填写 5—200 字的线下收款说明');
      note = description.trim();
      paymentProof = { ...proof, description: note, uploadedBy: actor, uploadedAt: now };
    }
    Object.assign(item, {
      status: 'paid', channel, paidCents: item.dueCents, paidAt: now,
      confirmedBy: actor, confirmedAt: now, supplementedAt: now,
      supplementedBy: actor, supplementChannel: channel,
      ...(paymentProof ? { paymentProof } : {})
    });
    log(order, actor, now, 'payment', `${periodName(order, item)}逾期款已补交 · ${channelName(channel)} · 补交时间 ${timeText(now)}${note ? ` · 收款说明：${note}` : ''}`, {
      amountCents: item.paidCents, period: item.no, channel, supplement: true,
      ...(paymentProof ? { offlineSettlement: true, proofName: paymentProof.name, proofDescription: note } : {})
    });
    return item;
  }
  // 修改未付款期应收：订单总额不变，其他未付款期次按剩余金额均分（余数计入最后一期）。
  function previewInstallmentAmount(order, no, newCents) {
    const item = find(order.installments, no, '该期付款');
    if (item.status === 'paid') throw Error('已付款期次不能修改金额，如需调整请办理退款');
    if (!Number.isInteger(newCents) || newCents <= 0) throw Error('请填写大于 0 的金额');
    const unpaid = order.installments.filter(i => i.status !== 'paid');
    const otherUnpaid = unpaid.filter(i => i.no !== item.no);
    if (!otherUnpaid.length) throw Error('这是最后一期未付款，订单总额不变时不能单独修改');
    const pool = unpaid.reduce((sum, i) => sum + i.dueCents, 0) - newCents;
    if (pool < otherUnpaid.length) throw Error('金额过大：其他未付款期次至少各留 ¥0.01，最多可填 ' + money(newCents + pool - otherUnpaid.length));
    const base = Math.floor(pool / otherUnpaid.length);
    return { item, changes: otherUnpaid.map((i, idx) => ({ no: i.no, from: i.dueCents, to: idx === otherUnpaid.length - 1 ? pool - base * (otherUnpaid.length - 1) : base })) };
  }
  function adjustInstallmentAmount(order, no, newCents, actor, now = new Date().toISOString()) {
    requireActor(actor);
    const { item, changes } = previewInstallmentAmount(order, no, newCents);
    if (newCents === item.dueCents) throw Error('新金额与原应收相同');
    const from = item.dueCents;
    item.dueCents = newCents;
    changes.forEach(c => { order.installments.find(i => i.no === c.no).dueCents = c.to; });
    log(order, actor, now, 'adjust', `第 ${item.no} 期应收 ${money(from)} → ${money(newCents)}；${changes.map(c => `第 ${c.no} 期 ${money(c.from)} → ${money(c.to)}`).join('，')}；订单总额不变`, { period: item.no });
    return { item, changes };
  }
  // 分期尾款以最后一次到店日为准，已付款期次保留原记录。
  function unpaidTail(order) {
    const periods=order.installments||[];
    if(periods.length<2)return null;
    const tail=periods.reduce((a,b)=>Number(a.no)>Number(b.no)?a:b);
    return tail.status==='paid'?null:tail;
  }
  function tailNotice(order) {
    const deadline=lastServiceStart(order);
    return unpaidTail(order)&&deadline ? '最后一次到店日为 '+deadline+'，改期时未付尾款将同步到最后一次到店日。' : '';
  }
  function planInstallmentDateChange(order, no, newEnd) {
    const item = find(order.installments, no, '该期付款');
    if (item.status === 'paid') throw Error('已付款期次不能调整时间');
    if (!validDate(newEnd)) throw Error('请选择有效日期');
    if (newEnd < item.start) throw Error('到期日不能早于本期开始日 ' + item.start);
    const shift = daysBetween(item.end, newEnd);
    if (!shift) throw Error('新到期日与原到期日相同');
    const later = order.installments.filter(period => period.no > item.no && period.status !== 'paid').sort((a, b) => a.no - b.no);
    const paidLater = order.installments.filter(period => period.no > item.no && period.status === 'paid');
    if (paidLater.some(paid => item.start <= paid.end && newEnd >= paid.start)) throw Error('顺延后的未付款期次不能与已付款期次时间重叠');
    const deadline = lastServiceStart(order);
    if (deadline && newEnd > deadline) throw Error(`最后一期付款日期不能晚于最后一次服务开始日 ${deadline}`);
    let shifted, availableDays = null;
    if (deadline && item===unpaidTail(order) && newEnd<deadline) throw Error('尾款日期不能早于最后一次服务开始日 '+deadline+'，请先调整服务时间');
    if (deadline && later.length && (shift>0 || unpaidTail(order))) {
      availableDays = daysBetween(newEnd, deadline);
      if (availableDays < later.length) throw Error('距离服务结束时间过于临近，请将时间适当迁移。');
      let previousEnd = newEnd;
      shifted = later.map((period, index) => {
        const end = addDays(newEnd, Math.round(availableDays * (index + 1) / later.length));
        const start = addDays(previousEnd, 1), shiftDays = daysBetween(period.start, start);
        previousEnd = end;
        return { item: period, start, end, shiftDays };
      });
    } else {
      shifted = later.map(period => ({ item: period, start: addDays(period.start, shift), end: addDays(period.end, shift), shiftDays: shift }));
    }
    const proposedUnpaid = [{ start: item.start, end: newEnd }, ...shifted];
    if (paidLater.some(paid => proposedUnpaid.some(next => next.start <= paid.end && next.end >= paid.start))) throw Error('顺延后的未付款期次不能与已付款期次时间重叠');
    if (deadline && shifted.some(period => period.end > deadline)) throw Error('距离服务结束时间过于临近，请将时间适当迁移。');
    return { item, later, shifted, shift, deadline, availableDays };
  }
  function adjustInstallmentDate(order, no, newEnd, actor, now = new Date().toISOString()) {
    requireActor(actor);
    const plan = planInstallmentDateChange(order, no, newEnd), { item, later, shifted, shift, deadline } = plan;
    const from = item.end;
    item.end = newEnd;
    shifted.forEach(next => { next.item.start = next.start; next.item.end = next.end; });
    const spreadNote = plan.availableDays != null && later.length
      ? `，其后 ${later.length} 期未付款期次按剩余时间均匀排至最后一次服务开始日 ${deadline}`
      : shifted.length ? `，其后 ${shifted.length} 期未付款期次${shift > 0 ? '顺延' : '提前'} ${Math.abs(shift)} 天` : '';
    log(order, actor, now, 'adjust', `第 ${item.no} 期到期日 ${from} → ${newEnd}${spreadNote}`, { period: item.no, shiftedPeriods: later.map(period => period.no), ...(deadline ? { serviceDeadline: deadline } : {}), ...(shift > 0 && deadline && later.length ? { scheduleMode: 'evenly-distributed' } : {}) });
    return { item, shift, changed: later, reflowed: shifted, deadline };
  }

  function customerConfirmService(order, no, channel, staff, now = new Date().toISOString(), roster = STAFF) {
    requireApproved(order);
    const service = find(order.services, no, '该次服务');
    if (service.status !== 'awaiting-customer') throw Error('该次服务已由客户确认');
    if (serviceTiming(order, service, day(now)) === 'expired') throw Error('套餐已过期，剩余服务已失效');
    if (order.services.some(s => s.no < service.no && s.status === 'awaiting-customer' && serviceTiming(order, s, day(now)) !== 'expired')) throw Error('请按服务次序确认');
    if (!CONFIRM_CHANNELS.includes(channel)) throw Error('请选择用户端或刷脸机');
    if (!roster.includes(staff)) throw Error('请从服务人员名单中选择');
    Object.assign(service, { status: 'awaiting-merchant', customerConfirmedAt: now, confirmChannel: channel, staff, customerStaff: staff });
    log(order, '客户 ' + order.customer.name, now, 'service', `第 ${service.no} 次服务客户已在${channel}确认，选择服务人员 ${staff}`, { service: service.no });
    return service;
  }
  function changeServiceStaff(order, no, staff, actor, now = new Date().toISOString(), roster = STAFF) {
    requireActor(actor); requireApproved(order);
    const service = find(order.services, no, '该次服务');
    if (service.status !== 'awaiting-merchant') throw Error('只有待服务确认的服务可以更改服务人员');
    if (!roster.includes(staff)) throw Error('请从服务人员名单中选择');
    if (staff === service.staff) throw Error('新服务人员与当前人员相同');
    service.staffHistory = [...(service.staffHistory || []), { from: service.staff, to: staff, actor, at: now }];
    globalThis.StoreOps?.logChange(order,'服务人员',service.staff,staff,'review');
    service.staff = staff;
    log(order, actor, now, 'service', `第 ${service.no} 次服务人员由 ${service.staffHistory.at(-1).from} 更正为 ${staff}`, { service: service.no });
    return service;
  }
  function verifyService(order, no, actor, now = new Date().toISOString()) {
    requireActor(actor); requireApproved(order);
    const service = find(order.services, no, '该次服务');
    if (service.status !== 'awaiting-merchant') throw Error(service.status === 'verified' ? '该次服务已确认' : '客户尚未确认该次服务');
    Object.assign(service, { status: 'verified', verifiedBy: actor, verifiedAt: now, commissionStaff: service.staff, commissionCents: order.commissionPerServiceCents || 0 });
    log(order, actor, now, 'service', `第 ${service.no} 次服务确认 · 服务人员 ${service.staff} · 计提成 ${money(service.commissionCents)}`, { service: service.no });
    return service;
  }
  function resetInvalidServiceForReschedule(service) {
    if (service.status !== 'invalid') return null;
    const reason = service.rejectionReason || '';
    service.status = 'awaiting-customer';
    delete service.rejectionReason;
    delete service.customerConfirmedAt;
    delete service.confirmChannel;
    delete service.staff;
    delete service.customerStaff;
    return { from: 'invalid', to: 'awaiting-customer', reason };
  }
  function planFollowingServiceSchedule(order, serviceNo, newStart, newEnd, cycleDays = null) {
    const current = order.services.find(item => Number(item.no) === Number(serviceNo));
    const later = order.services.filter(item => Number(item.no) > Number(serviceNo)).sort((a, b) => Number(a.no) - Number(b.no));
    const scheduledLater = later.filter(item => validDate(item.windowStart) && validDate(item.windowEnd) && item.windowEnd >= item.windowStart);
    const firstLater = scheduledLater[0];
    const currentCycleDays = firstLater && current?.windowEnd ? daysBetween(current.windowEnd, firstLater.windowStart) : null;
    const defaultCycleDays = firstLater ? Math.max(DEFAULT_SERVICE_CYCLE_DAYS - daysBetween(newStart, newEnd), 1) : null;
    const firstCycleDays = firstLater ? (cycleDays == null ? defaultCycleDays : Number(cycleDays)) : null;
    if (firstLater && (!Number.isSafeInteger(firstCycleDays) || firstCycleDays < 1)) throw Error('服务周期间隔至少为 1 天');
    const shifts = [];
    let previousEnd = newEnd, previousOriginalEnd = current?.windowEnd || newEnd;
    scheduledLater.forEach((item, index) => {
      const originalGap = daysBetween(previousOriginalEnd, item.windowStart);
      const intervalDays = index === 0 ? firstCycleDays : Math.max(originalGap, 1);
      const start = addDays(previousEnd, intervalDays), durationDays = daysBetween(item.windowStart, item.windowEnd);
      const end = addDays(start, durationDays), shiftDays = daysBetween(item.windowStart, start);
      if (!validDate(start) || !validDate(end)) throw Error('后续服务顺排后超出可用日期范围');
      if (shiftDays) shifts.push({ item, start, end, shiftDays });
      previousEnd = end; previousOriginalEnd = item.windowEnd;
    });
    return { shifts, defaultCycleDays, currentCycleDays, cycleDays: firstCycleDays };
  }
  function previewServiceSchedule(order, no, newStart, newEnd, cycleDays = null) {
    const services = order.services.map(item => ({ ...item })), previewOrder = { ...order, services };
    const service = services.find(item => Number(item.no) === Number(no));
    if (!service) throw Error('未找到该次服务');
    const plan = planFollowingServiceSchedule(previewOrder, service.no, newStart, newEnd, cycleDays);
    const rangeChanged = newStart !== service.windowStart || newEnd !== service.windowEnd;
    Object.assign(service, { windowStart: newStart, windowEnd: newEnd });
    if (rangeChanged) resetInvalidServiceForReschedule(service);
    plan.shifts.forEach(({ item, start, end }) => {
      Object.assign(item, { windowStart: start, windowEnd: end });
      resetInvalidServiceForReschedule(item);
    });
    return services;
  }
  function planUnpaidPaymentAdvance(order, advanceDays, serviceDeadline) {
    const unpaid = (order.installments || []).filter(item => item.status !== 'paid').sort((a, b) => Number(a.no) - Number(b.no));
    if (!unpaid.length || advanceDays <= 0) return { changed: [], totalAdvanceDays: 0, extraDays: 0 };
    const latestUnpaid = unpaid.at(-1);
    const projectedLatestEnd = addDays(latestUnpaid.end, -advanceDays);
    const extraDays = serviceDeadline && projectedLatestEnd > serviceDeadline ? daysBetween(serviceDeadline, projectedLatestEnd) : 0;
    const totalAdvanceDays = advanceDays + extraDays;
    const changed = unpaid.map(item => ({ item, start: addDays(item.start, -totalAdvanceDays), end: addDays(item.end, -totalAdvanceDays) }));
    const paid = (order.installments || []).filter(item => item.status === 'paid');
    if (paid.some(item => changed.some(next => next.start <= item.end && next.end >= item.start))) throw Error('服务时间提前后会导致未付款期次与已付款期次重叠，请先检查付款记录');
    if (serviceDeadline && changed.some(item => item.end > serviceDeadline)) throw Error('服务提前后仍有付款日期晚于最后一次服务开始日，请调整付款时间');
    return { changed, totalAdvanceDays, extraDays };
  }
  function adjustServiceWindow(order, no, newStart, newEnd, actor, now = new Date().toISOString(), cycleDays = null) {
    requireActor(actor); requireApproved(order);
    const service = find(order.services, no, '该次服务');
    if (!validDate(service.windowStart) || !validDate(service.windowEnd)) throw Error('该次服务没有可修改的服务时间');
    if (!validDate(newStart) || !validDate(newEnd)) throw Error('请选择有效的服务开始和结束日期');
    if (newEnd < newStart) throw Error('结束日期不能早于开始日期');
    const bounds = serviceWindowBounds(order, service.no);
    if (bounds.previousEnd && newStart <= bounds.previousEnd) throw Error(`开始日期不能早于上一次服务结束日 ${bounds.previousEnd} 之后`);
    const plan = planFollowingServiceSchedule(order, service.no, newStart, newEnd, cycleDays);
    const from = `${service.windowStart} 至 ${service.windowEnd}`;
    const rangeChanged = newStart !== service.windowStart || newEnd !== service.windowEnd;
    const cycleChanged = plan.currentCycleDays !== null && plan.cycleDays !== plan.currentCycleDays;
    if (!rangeChanged && !cycleChanged) throw Error('新服务时间与原时间相同');
    const previousServiceDeadline = lastServiceStart(order);
    const finalService = (order.services || []).filter(item => validDate(item.windowStart)).sort((a, b) => Number(b.no) - Number(a.no))[0];
    const finalServiceShift = finalService && Number(finalService.no) === Number(service.no) ? null : plan.shifts.find(shift => Number(shift.item.no) === Number(finalService?.no));
    const nextServiceDeadline = !finalService ? '' : Number(finalService.no) === Number(service.no) ? newStart : finalServiceShift?.start || finalService.windowStart;
    const serviceAdvanceDays = previousServiceDeadline && nextServiceDeadline && nextServiceDeadline < previousServiceDeadline ? daysBetween(nextServiceDeadline, previousServiceDeadline) : 0;
    const tail=unpaidTail(order);
    const syncTail=tail&&nextServiceDeadline&&nextServiceDeadline!==previousServiceDeadline;
    // 历史排期可能已越过到店日。只前移仍欠付的期次，保留已收款时间。
    const advance=syncTail&&tail.end>nextServiceDeadline ? daysBetween(nextServiceDeadline,tail.end) : serviceAdvanceDays;
    const paymentAdvance = advance ? planUnpaidPaymentAdvance(order, advance, nextServiceDeadline) : null;
    if(syncTail){
      const proposed=paymentAdvance?.changed.find(next=>next.item===tail);
      if((proposed?.start||tail.start)>nextServiceDeadline)throw Error('尾款开始日已超过最后一次到店日，请先调整前期付款日期');
      if(proposed)proposed.end=nextServiceDeadline;
    }
    Object.assign(service, { windowStart: newStart, windowEnd: newEnd });
    const statusReset = rangeChanged && resetInvalidServiceForReschedule(service);
    const cycleNote = cycleChanged ? ` · 服务周期间隔（本次结束至下一次开始） ${plan.currentCycleDays} 天 → ${plan.cycleDays} 天` : '';
    const statusNote = statusReset ? ` · 服务状态由服务失效恢复为待客户确认${statusReset.reason ? `（原失效原因：${statusReset.reason}）` : ''}` : '';
    log(order, actor, now, 'service', `第 ${service.no} 次服务时间 ${from} → ${newStart} 至 ${newEnd}${cycleNote}${statusNote}`, { service: service.no, changeType: 'schedule', ...(plan.cycleDays !== null ? { cycleIntervalDays: plan.cycleDays } : {}), ...(statusReset ? { statusFrom: statusReset.from, statusTo: statusReset.to, ...(statusReset.reason ? { priorRejectionReason: statusReset.reason } : {}) } : {}) });
    plan.shifts.forEach(({ item, start, end, shiftDays }) => {
      const priorWindow = `${item.windowStart} 至 ${item.windowEnd}`;
      Object.assign(item, { windowStart: start, windowEnd: end });
      const shiftedStatusReset = resetInvalidServiceForReschedule(item);
      const move = shiftDays > 0 ? '顺延' : '提前';
      const shiftedStatusNote = shiftedStatusReset ? ` · 服务状态由服务失效恢复为待客户确认${shiftedStatusReset.reason ? `（原失效原因：${shiftedStatusReset.reason}）` : ''}` : '';
      log(order, actor, now, 'service', `第 ${item.no} 次服务时间因第 ${service.no} 次服务调整${move} ${Math.abs(shiftDays)} 天：${priorWindow} → ${start} 至 ${end}${shiftedStatusNote}`, { service: item.no, changeType: 'schedule', shiftedBy: service.no, shiftDays, ...(shiftedStatusReset ? { statusFrom: shiftedStatusReset.from, statusTo: shiftedStatusReset.to, ...(shiftedStatusReset.reason ? { priorRejectionReason: shiftedStatusReset.reason } : {}) } : {}) });
    });
    if (paymentAdvance?.changed.length) paymentAdvance.changed.forEach(({ item, start, end }) => {
      const priorWindow = `${item.start} 至 ${item.end}`;
      Object.assign(item, { start, end });
      log(order, actor, now, 'adjust', `第 ${item.no} 期到期日 ${priorWindow} → ${start} 至 ${end}；按最后到店日 ${nextServiceDeadline} 调整，付款时间提前 ${paymentAdvance.totalAdvanceDays} 天${paymentAdvance.extraDays ? `（为不晚于 ${nextServiceDeadline} 再提前 ${paymentAdvance.extraDays} 天）` : ''}`, { period: item.no, serviceScheduleAdvanceDays: serviceAdvanceDays, totalAdvanceDays: paymentAdvance.totalAdvanceDays, serviceDeadline: nextServiceDeadline, scheduleMode: 'service-advance' });
    });
    if(syncTail&&tail.end!==nextServiceDeadline){
      const from=tail.end;
      tail.end=nextServiceDeadline;
      log(order,actor,now,'adjust','最后一次服务改期，未付尾款从 '+from+' 调至 '+tail.end,{period:tail.no,scheduleMode:'service-tail'});
    }
    return service;
  }
  function refundOrder(order, cents, reason, actor, now = new Date().toISOString()) {
    requireActor(actor);
    const available = refundableCents(order, 'order');
    if (!paidCents(order)) throw Error('该订单没有实际付款（分期或全款），不能办理退款');
    if (!available) throw Error('该订单款已全额退款');
    if (!Number.isInteger(cents) || cents <= 0) throw Error('请填写有效的退款金额');
    if (cents > available) throw Error('退款金额不能超过可退金额 ' + money(available));
    const text = String(reason || '').trim();
    if (text.length < 2 || text.length > 30) throw Error('请填写 2—30 个字的退款原因');
    const refund = { category: 'order', at: now, cents, reason: text, actor };
    order.refunds = [...(order.refunds || []), refund];
    log(order, actor, now, 'refund', '办理项目款退款：' + text, { amountCents: cents, category: 'order' });
    return refund;
  }
  function refundDeposit(order, cents, reason, actor, now = new Date().toISOString()) {
    requireActor(actor);
    const available = depositRefundableCents(order);
    if (!depositPaidCents(order)) throw Error('该订单没有实际定金付款，不能办理退款');
    if (!available) throw Error('定金已全额退款');
    if (!Number.isInteger(cents) || cents <= 0) throw Error('请填写有效的退款金额');
    if (cents > available) throw Error('定金退款金额不能超过可退金额 ' + money(available));
    const text = String(reason || '').trim();
    if (text.length < 2 || text.length > 30) throw Error('请填写 2—30 个字的退款原因');
    const refund = { category: 'deposit', at: now, cents, reason: text, actor };
    order.refunds = [...(order.refunds || []), refund];
    log(order, actor, now, 'refund', '办理定金退款：' + text, { amountCents: cents, category: 'deposit' });
    return refund;
  }
  function refundGift(order, giftId, cents, reason, actor, now = new Date().toISOString()) {
    requireActor(actor);
    const gift = (order.gifts || []).find(item => String(item.id) === String(giftId));
    if (!gift) throw Error('未找到该赠品付款记录');
    const available = giftRefundableCents(order, giftId);
    if (!(Number.isInteger(gift.paidCents) && gift.paidCents > 0)) throw Error('该赠品没有实际付款，不能办理退款');
    if (!available) throw Error('该赠品金额已全额退款');
    if (!Number.isInteger(cents) || cents <= 0) throw Error('请填写有效的退款金额');
    if (cents > available) throw Error('赠品退款金额不能超过可退金额 ' + money(available));
    const text = String(reason || '').trim();
    if (text.length < 2 || text.length > 30) throw Error('请填写 2—30 个字的退款原因');
    const refund = { category: 'gift', giftId: gift.id, at: now, cents, reason: text, actor };
    order.refunds = [...(order.refunds || []), refund];
    log(order, actor, now, 'refund', `办理赠品退款（${gift.name}）：${text}`, { amountCents: cents, category: 'gift', giftId: gift.id });
    return refund;
  }
  function updateMemberProfile(orders, phone, fields, actor, now = new Date().toISOString()) {
    requireActor(actor);
    const name = String(fields.name || '').trim(), nextPhone = String(fields.phone || '').trim(), store = fields.store;
    if (!name || name.length > 12) throw Error('请填写 1—12 个字的姓名');
    if (!/^1\d{10}$/.test(nextPhone)) throw Error('请填写 11 位手机号');
    if (!MEMBER_STORES.includes(store)) throw Error('请选择会员门店');
    const owned = orders.filter(o => o.customer.phone === phone);
    if (!owned.length) throw Error('未找到该会员');
    globalThis.StoreOps?.logProfile(owned[0],owned[0].customer,{name,phone:nextPhone,store});
    owned.forEach(o => { Object.assign(o.customer, { name, phone: nextPhone, store }); log(o, actor, now, 'member', `修改会员资料：${name} · ${nextPhone.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2')} · ${store}`); });
    return owned.length;
  }
  function updateMemberStatus(orders, phone, fields, actor, now = new Date().toISOString()) {
    requireActor(actor);
    if (!PHONE_STATUSES.includes(fields.phoneStatus) || !LOCALITIES.includes(fields.locality)) throw Error('请选择号码状态和会员归属');
    const owned = orders.filter(o => o.customer.phone === phone);
    if (!owned.length) throw Error('未找到该会员');
    owned.forEach(o => { Object.assign(o.customer, { phoneStatus: fields.phoneStatus, locality: fields.locality }); log(o, actor, now, 'member', `会员状态转换：号码${fields.phoneStatus} · ${fields.locality}`); });
    return owned.length;
  }

  const STATUS_TABS = [['', '全部'], ['pending', '待审核'], ['approved', '已通过'], ['rejected', '未通过']];
  const SCOPE_TABS = [['all', '全部订单'], ['new', '新单审核'], ['service', '服务跟进'], ['payment', '分期/清款']];
  const QUERY_MODES = {
    advanced: { title: '高级组合查询', icon: 'sliders-horizontal', primary: ['reviewer', 'service', 'level', 'activity', 'date'], hint: '审核人、服务人员、会员等级、活跃状态与下单日期可自由组合。' },
    reviewer: { title: '按审核人查询', icon: 'clipboard-check', primary: ['reviewer'], hint: '按处理项目订单审核的人查询，可继续叠加会员等级与日期条件。' },
    service: { title: '按服务人员查询', icon: 'scan-line', primary: ['service'], hint: '按项目订单中的服务人员查询，可继续增加会员与日期条件。' },
    level: { title: '按会员等级查询', icon: 'badge-check', primary: ['level'], hint: '选择会员等级，查看对应项目订单明细。' },
    zombie: { title: '僵尸粉查询', icon: 'users-round', primary: ['activity'], hint: '只查询示例中标记为僵尸粉的会员，可继续叠加其他条件。' },
    time: { title: '按时间查询', icon: 'calendar-days', primary: ['date'], hint: '按项目订单下单日期定位，可继续叠加会员与人员条件。' }
  };
  const QUERY_FIELDS = ['reviewer', 'service', 'level', 'activity', 'date'];
  const QUERY_FIELD_LABELS = { reviewer: '审核人', service: '服务人员', level: '会员等级', activity: '活跃状态', date: '下单日期' };
  const ZOMBIE_ACTIVITIES = ['轻度僵尸粉', '深度僵尸粉', '重度僵尸粉'];
  const ACTIVITY_VALUES = ['正常活跃', ...ZOMBIE_ACTIVITIES];
  const matchesQuery = (order, query) => `${order.customer.name} ${order.customer.phone} ${order.id} ${order.project}`.toLowerCase().includes(String(query || '').trim().toLowerCase());
  function filterQueryOrders(orders, filters = {}, mode = 'advanced') {
    const values = key => [...new Set((Array.isArray(filters[key]) ? filters[key] : filters[key] ? [filters[key]] : []).filter(Boolean))];
    const reviewerValues = values('reviewer'), serviceValues = values('service'), levelValues = values('level'), activityValues = values('activity');
    return orders.filter(order => {
      const activity = order.customer.activity || '正常活跃';
      if (mode === 'reviewer' && !order.review.actor) return false;
      if (mode === 'service' && !order.services.some(service => service.staff)) return false;
      if (mode === 'zombie' && !ZOMBIE_ACTIVITIES.includes(activity)) return false;
      if (filters.status && order.review.status !== filters.status) return false;
      if (filters.date && order.start !== filters.date) return false;
      if (reviewerValues.length && !reviewerValues.includes(order.review.actor || '')) return false;
      if (serviceValues.length && !order.services.some(service => serviceValues.includes(service.staff))) return false;
      if (levelValues.length && !levelValues.includes(memberLevel(order.customer))) return false;
      if (activityValues.length && !activityValues.includes(activity)) return false;
      return matchesQuery(order, filters.query);
    });
  }
  function filterOrders(orders, filters = {}, today = day()) {
    return orders.filter(order => (!filters.status || order.review.status === filters.status)
      && (filters.scope !== 'new' || order.review.status === 'pending')
      && (filters.scope !== 'service' || progress(order, today).awaitingMerchant > 0)
      && matchesQuery(order, filters.query));
  }
  function serviceQueue(orders, filters = {}, today = day()) {
    return orders.filter(order => order.review.status === 'approved' && matchesQuery(order, filters.query))
      .flatMap(order => order.services.filter(service => service.status === 'awaiting-merchant' || service.status === 'invalid').map(service => ({ order, service })))
      .sort((a, b) => Date.parse(a.service.customerConfirmedAt || `${a.service.windowEnd}T23:59`) - Date.parse(b.service.customerConfirmedAt || `${b.service.windowEnd}T23:59`));
  }
  // 到期自动提醒：客户尚未确认、标准服务时间即将结束或已超时（未过期）的服务。
  function serviceReminders(orders, today = day()) {
    return orders.filter(o => o.review.status === 'approved')
      .flatMap(order => order.services.filter(s => s.status === 'awaiting-customer').map(service => ({ order, service, timing: serviceTiming(order, service, today) })))
      .filter(r => r.timing === 'due-soon' || r.timing === 'overtime');
  }
  const PAYMENT_RANK = { overdue: 0, 'online-pending': 1, due: 2, future: 3, paid: 4 };
  function paymentQueue(orders, filters = {}, today = day()) {
    const bucket = filters.bucket || 'installment';
    return orders.filter(order => order.review.status === 'approved' && paymentBucket(order) === bucket && matchesQuery(order, filters.query))
      .map(order => { const item = currentPeriod(order); return { order, item, state: installmentState(item, today) }; })
      .sort((a, b) => PAYMENT_RANK[a.state] - PAYMENT_RANK[b.state] || a.item.end.localeCompare(b.item.end));
  }
  function installmentQueue(orders, filters = {}, today = day()) {
    return orders.filter(order => order.review.status === 'approved' && matchesQuery(order, filters.query))
      .flatMap(order => order.installments.map(item => ({ order, item, state: installmentState(item, today) })))
      .filter(row => ['overdue', 'online-pending', 'due'].includes(row.state))
      .sort((a, b) => PAYMENT_RANK[a.state] - PAYMENT_RANK[b.state] || a.item.end.localeCompare(b.item.end));
  }
  function paymentAlertCustomers(orders, today = day()) {
    return new Set(orders.filter(o => o.review.status === 'approved' && o.plan === 'installment' && owedPeriods(o, today).length).map(o => o.customer.phone)).size;
  }
  const installmentAlert = (orders, today = day()) => paymentAlertCustomers(orders, today) > 0;
  function badgeCounts(orders, today = day()) {
    const activeServices = serviceQueue(orders, {}, today).filter(({ order, service }) => !serviceNotPerformed(order, service, today));
    return { new: orders.filter(o => o.review.status === 'pending').length, service: activeServices.length, payment: paymentAlertCustomers(orders, today) };
  }
  function currentTask(order, today = day()) {
    if (order.review.status === 'pending') return { kind: 'review' };
    if (order.review.status !== 'approved') return null;
    const overdue = order.installments.find(i => ['online-pending', 'overdue'].includes(installmentState(i, today)));
    if (overdue) return { kind: 'payment', no: overdue.no, state: installmentState(overdue, today) };
    const service = order.services.find(s => s.status === 'awaiting-merchant' && !serviceNotPerformed(order, s, today));
    if (service) return { kind: 'service', no: service.no };
    const invalidService = order.services.find(s => serviceNotPerformed(order, s, today));
    if (invalidService) return { kind: 'service', no: invalidService.no, state: 'invalid' };
    const due = order.installments.find(i => installmentState(i, today) === 'due');
    return due ? { kind: 'payment', no: due.no, state: 'due' } : null;
  }
  function hasActionableTask(order, today = day()) {
    const task = currentTask(order, today);
    return Boolean(task && task.state !== 'invalid');
  }
  function taskTitle(order, task) {
    if (!task) return order.review.status === 'rejected' ? '首审未通过' : '暂无待处理';
    if (task.kind === 'review') return '待审核';
    if (task.kind === 'payment') return `${order.plan === 'once' ? '全款' : `第 ${task.no} 期款`} · ${{ 'online-pending': '线上已付待确认', overdue: '逾期未付', due: '待付款', future: '未到期', paid: '已付款' }[task.state]}`;
    return task.state === 'invalid' ? '服务失效' : `第 ${task.no} 次服务 · 待服务确认`;
  }
  function summary(orders) {
    return {
      approved: orders.filter(o => o.review.status === 'approved').length, total: orders.length,
      paidCents: orders.reduce((sum, o) => sum + collectedCents(o), 0), refundedCents: orders.reduce((sum, o) => sum + refundedCents(o), 0)
    };
  }

  function seed(today = day()) {
    const at = (date, hm) => date + 'T' + hm + ':00+08:00';
    const make = def => {
      const installments = paymentSchedule({ ...def, depositCents: def.deposit?.amountCents || 0 }).map(slot => ({ ...slot, paidCents: 0, channel: null, status: 'unpaid' }));
      const windows = serviceWindows(def.start, def.serviceCount, def.serviceDays || 30);
      const services = windows.map((w, i) => ({ no: i + 1, status: 'awaiting-customer', ...w }));
      const order = { id: def.id, demoLocationKey:'PROJECT-'+def.id.split('-').pop(), customer: { memberType: '小程序会员', level: '普通会员', phoneStatus: '正常', locality: '本地会员', store: '河西店', ...def.customer, activity: def.customer.activity || '正常活跃' }, newCustomer: !!def.newCustomer, project: def.project, projectType: def.projectType, clerk: def.clerk, downPayment: def.downPayment, plan: def.plan, totalCents: def.totalCents, intervalMonths: def.intervalMonths || 1, start: def.start, commissionPerServiceCents: def.commission, installments, deposit: def.deposit ? clone(def.deposit) : null, gifts: Array.isArray(def.gifts) ? clone(def.gifts) : [], services, refunds: [], note: '', review: { status: 'pending' }, logs: [] };
      log(order, '客户 ' + order.customer.name, at(def.start, '10:12'), 'order', `下单：${PLAN[def.plan]} · ${DOWN_PAYMENT[def.downPayment]} · 接单店员 ${def.clerk}`);
      if (order.deposit?.paidCents) log(order, order.deposit.channel === 'online' ? '客户 ' + order.customer.name : order.deposit.paidBy || '陈宇', order.deposit.paidAt || at(def.start, '10:15'), 'payment', `定金支付成功 · ${channelName(order.deposit.channel)}`, { amountCents: order.deposit.paidCents, channel: order.deposit.channel, category: 'deposit' });
      order.gifts.forEach(gift => {
        if (gift.paidCents) log(order, gift.channel === 'online' ? '客户 ' + order.customer.name : gift.paidBy || '陈宇', gift.paidAt || at(def.start, '10:18'), 'payment', `${gift.name}付款成功 · ${channelName(gift.channel)}`, { amountCents: gift.paidCents, channel: gift.channel, category: 'gift', giftId: gift.id });
      });
      return order;
    };
    const approve = (order, date) => { order.review = { status: 'approved', actor: '陈宇', at: at(date, '11:20') }; log(order, '陈宇', at(date, '11:20'), 'review', '首审通过：已核对客户、项目与接单店员'); };
    const pay = (order, no, channel, date) => {
      const item = order.installments[no - 1], when = at(date, channel === 'online' ? '09:41' : '15:30');
      Object.assign(item, { status: 'paid', channel, paidCents: item.dueCents, paidAt: when, confirmedBy: channel === 'online' ? '小程序支付' : '陈宇', confirmedAt: when });
      log(order, channel === 'online' ? '客户 ' + order.customer.name : '陈宇', when, 'payment', `${periodName(order, item)}${channel === 'online' ? '小程序支付成功' : '线下付款，商户确认已收款'}`, { amountCents: item.dueCents, period: no, channel });
    };
    const served = (order, no, channel, staff, date, verified) => {
      const service = order.services[no - 1];
      Object.assign(service, { status: 'awaiting-merchant', customerConfirmedAt: at(date, '16:05'), confirmChannel: channel, staff, customerStaff: staff });
      log(order, '客户 ' + order.customer.name, at(date, '16:05'), 'service', `第 ${no} 次服务客户已在${channel}确认，选择服务人员 ${staff}`, { service: no });
      if (verified) { Object.assign(service, { status: 'verified', verifiedBy: '陈宇', verifiedAt: at(date, '18:10'), commissionStaff: staff, commissionCents: order.commissionPerServiceCents }); log(order, '陈宇', at(date, '18:10'), 'service', `第 ${no} 次服务确认 · 服务人员 ${staff} · 计提成 ${money(order.commissionPerServiceCents)}`, { service: no }); }
    };
    const id = (date, n) => 'PO-' + date.replace(/-/g, '') + '-' + n;

    const a = make({ id: id(today, '001'), customer: { name: '张女士', phone: '13900001009', memberType: '小程序会员', level: '', activity: '轻度僵尸粉' }, newCustomer: true, project: '面部护理疗程', projectType: '服务项目', clerk: '林小满', downPayment: 'nonzero', plan: 'installment', count: 3, totalCents: 360000, start: addDays(today, -1), serviceCount: 6, serviceDays: 15, commission: 2000 });
    pay(a, 1, 'online', addDays(today, -1));

    // 逾期欠费提醒演示：第 1 期已逾期，第 2 次服务仍在标准时间内等待商户确认。
    const bStart = addDays(addMonths(today, -1), -6);
    const b = make({ id: id(bStart, '002'), customer: { name: '周女士', phone: '13900001015', memberType: '手机号会员', level: '二级会员', locality: '外地会员', store: '中心店', activity: '深度僵尸粉' }, project: '肩颈理疗套餐', projectType: '技术项目', clerk: '陈思雨', downPayment: 'zero', plan: 'installment', count: 3, totalCents: 260000, deposit: { amountCents: 20000, paidCents: 20000, channel: 'online', paidAt: at(bStart, '10:15') }, gifts: [{ id: 'gift-002-01', name: '肩颈护理精华', quantity: 1, amountCents: 18000, paidCents: 18000, channel: 'offline', paidAt: at(bStart, '10:18'), paidBy: '陈宇' }], start: bStart, serviceCount: 4, serviceDays: 30, commission: 3000 });
    b.installments[0].end = addDays(today, -1); // 演示：第 1 期逾期，且第 2 次服务仍待商户确认。
    approve(b, bStart);
    served(b, 1, '用户端', '陈思雨', addDays(bStart, 8), true);
    served(b, 2, '刷脸机', '王晓晴', addDays(today, -1), false);

    // 超时场景：第 2 次服务客户未在标准时间内到店，服务失效且不生成服务确认记录；第 3 次今天到期。
    const cStart = addDays(today, -20);
    const c = make({ id: id(cStart, '003'), customer: { name: '赵女士', phone: '13900001021', memberType: '收银会员', level: '二级会员', activity: '重度僵尸粉' }, project: '美甲护理', projectType: '服务项目', clerk: '王晓晴', downPayment: 'nonzero', plan: 'once', totalCents: 68000, start: cStart, serviceCount: 3, serviceDays: 7, commission: 1500 });
    approve(c, cStart); pay(c, 1, 'offline', cStart);
    served(c, 1, '刷脸机', '王晓晴', addDays(cStart, 3), true);
    Object.assign(c.services[1], { status: 'invalid', rejectionReason: '规定时间未到店，服务已失效' });

    // 欠费 2 期：第 3 期逾期、第 4 期待付款；第 3 次服务已超出标准服务时间仍未完成。
    const dStart = addMonths(today, -3);
    const d = make({ id: id(dStart, '004'), customer: { name: '李女士', phone: '13900001050', memberType: '手机号会员', level: '三级会员', phoneStatus: '空号', activity: '深度僵尸粉' }, project: '头皮养护疗程', projectType: '技术项目', clerk: '林小满', downPayment: 'nonzero', plan: 'installment', count: 4, totalCents: 400000, start: dStart, serviceCount: 4, serviceDays: 30, commission: 2500 });
    approve(d, dStart); pay(d, 1, 'online', dStart); pay(d, 2, 'offline', addMonths(dStart, 1));
    served(d, 1, '用户端', '林小满', addDays(dStart, 10), true);
    served(d, 2, '用户端', '林小满', addDays(dStart, 40), true);

    const e = make({ id: id(today, '005'), customer: { name: '钱先生', phone: '13900001051', level: '普通会员' }, project: '肩颈理疗套餐', projectType: '技术项目', clerk: '陈思雨', downPayment: 'zero', plan: 'installment', count: 3, totalCents: 240000, start: today, serviceCount: 4, commission: 3000 });
    e.review = { status: 'rejected', actor: '陈宇', at: at(today, '11:02'), reason: '客户资料与预约记录不符' };
    log(e, '陈宇', at(today, '11:02'), 'review', '首审未通过：客户资料与预约记录不符');

    const f = make({ id: id(today, '006'), customer: { name: '孙女士', phone: '13900001052', memberType: '小程序会员', level: '四级会员', activity: '轻度僵尸粉' }, project: '头皮养护疗程', projectType: '技术项目', clerk: '王晓晴', downPayment: 'nonzero', plan: 'installment', count: 2, totalCents: 160000, gifts: [{ id: 'gift-006-01', name: '头皮护理精华', quantity: 1, amountCents: 18000, paidCents: 0 }], start: today, serviceCount: 2, commission: 2500 });

    // 过期场景：已结清的分期订单，套餐有效期已过，剩余 2 次服务失效。
    const gStart = addMonths(today, -2);
    const g = make({ id: id(gStart, '007'), customer: { name: '吴女士', phone: '13900001053', memberType: '小程序会员', level: '一级会员', store: '中心店', activity: '重度僵尸粉' }, project: '美甲护理季卡', projectType: '服务项目', clerk: '林小满', downPayment: 'nonzero', plan: 'installment', count: 2, totalCents: 120000, start: gStart, serviceCount: 3, serviceDays: 20, commission: 1500 });
    approve(g, gStart); pay(g, 1, 'online', gStart); pay(g, 2, 'online', addMonths(gStart, 1));
    served(g, 1, '用户端', '林小满', addDays(gStart, 5), true);

    return { schemaVersion: 6, staff: [...STAFF], orders: [a, b, c, d, e, f, g] };
  }

  function giftPreviewTarget(activities, gift = {}) {
    const list = Array.isArray(activities) ? activities.filter(activity => activity && activity.id != null) : [];
    const normalizeId = value => String(value ?? '').trim().toLocaleLowerCase();
    const normalizeName = value => String(value ?? '').normalize('NFKC').trim().replace(/\s+/g, '').toLocaleLowerCase();
    const idsFor = value => [value?.id, value?.sourceId, value?.giftId, value?.activityGiftId, value?.productId, value?.skuId, value?.catalogId]
      .filter(item => item != null && String(item).trim()).map(normalizeId);
    const plansFor = activity => {
      const plans = Array.isArray(activity.plans) ? activity.plans : [{ items: Array.isArray(activity.items) ? activity.items : [] }];
      return plans.map((plan, index) => {
        const id = String(plan?.id || `${activity.id}-scheme-${index + 1}`);
        const items = Array.isArray(plan?.items) ? plan.items : [];
        return { plan, id, items, firstItem: items[0] || null };
      });
    };
    const hasPreviewableItem = activity => plansFor(activity).some(entry => entry.items.length > 0);
    const makeTarget = (activity, entry = null, item = null) => {
      if (!activity?.id) return null;
      const target = { activity: String(activity.id) };
      if (entry && entry.items.length) {
        target.plan = entry.id;
        const selectedItem = item && entry.items.find(candidate => String(candidate?.id || '') === String(item)) || entry.firstItem;
        if (selectedItem) target.item = String(selectedItem.id || `${entry.id}-item-1`);
      }
      return target;
    };
    const activityRef = gift.activityId || (typeof gift.activity === 'string' ? gift.activity : gift.activity?.id);
    const planRef = gift.planId || (typeof gift.plan === 'string' ? gift.plan : gift.plan?.id);
    const itemRef = gift.itemId || (typeof gift.item === 'string' ? gift.item : gift.item?.id);
    if (activityRef) {
      const activity = list.find(candidate => String(candidate.id) === String(activityRef));
      if (activity && hasPreviewableItem(activity)) {
        const plans = plansFor(activity);
        const entry = planRef && plans.find(candidate => candidate.id === String(planRef) || candidate.plan?.legacyPlanId === String(planRef));
        if (entry?.items.length) return makeTarget(activity, entry, itemRef);
        return makeTarget(activity);
      }
    }

    const giftIds = new Set(idsFor(gift));
    const idMatches = [];
    if (giftIds.size) list.forEach(activity => plansFor(activity).forEach(entry => {
      if (!entry.items.length) return;
      (Array.isArray(entry.plan?.gifts) ? entry.plan.gifts : []).forEach(savedGift => {
        if (idsFor(savedGift).some(id => giftIds.has(id))) idMatches.push({ activity, entry });
      });
    }));
    const matchesByTarget = matches => [...new Map(matches.map(match => [JSON.stringify(makeTarget(match.activity, match.entry)), match])).values()];
    const uniqueIdMatches = matchesByTarget(idMatches);
    if (uniqueIdMatches.length === 1) return makeTarget(uniqueIdMatches[0].activity, uniqueIdMatches[0].entry);
    if (uniqueIdMatches.length > 1) {
      const matchedActivities = [...new Set(uniqueIdMatches.map(match => match.activity))];
      if (matchedActivities.length === 1) return makeTarget(matchedActivities[0]);
    }

    const giftName = normalizeName(gift.name);
    if (giftName) {
      const nameMatches = [];
      list.forEach(activity => plansFor(activity).forEach(entry => {
        if (!entry.items.length) return;
        (Array.isArray(entry.plan?.gifts) ? entry.plan.gifts : []).forEach(savedGift => {
          if (normalizeName(savedGift?.name) === giftName) nameMatches.push({ activity, entry });
        });
      }));
      const uniqueNameMatches = matchesByTarget(nameMatches);
      if (uniqueNameMatches.length === 1) return makeTarget(uniqueNameMatches[0].activity, uniqueNameMatches[0].entry);
      if (uniqueNameMatches.length > 1) {
        const matchedActivities = [...new Set(uniqueNameMatches.map(match => match.activity))];
        if (matchedActivities.length === 1) return makeTarget(matchedActivities[0]);
      }
    }

    const fallback = list.find(activity => activity.enabled === true && hasPreviewableItem(activity))
      || list.find(hasPreviewableItem)
      || list.find(activity => activity.enabled === true)
      || list[0];
    return fallback ? makeTarget(fallback) : { activity: 'gift-1' };
  }

  function create(ui) {
    const { runtimeFrame, showFrame, showToast, icon, refreshIcons, pushHistoryFor, pushLabelFor, openGiftPreview } = ui;
    const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const context = () => ui.context?.() || { storeId: 'admin-store-01', actor: '陈宇' };
    const actor = () => context().actor || '陈宇';
    const today = () => ui.today?.() || day();
    const nowISO = () => new Date().toISOString();
    let state, key, back = () => showFrame('audit-main'), view = { name: 'list' }, filters = { query: '', status: '', scope: 'all', bucket: 'installment' }, queryStates = {}, activeQuery = null, sheet = null, frame, listScroll = 0, dateWheel = null, dateWheelTimer = 0, serviceScheduleDraft = null, paymentProofDraft = null, paymentDescriptionDraft = '';
    const queryStateFor = mode => queryStates[mode] || (queryStates[mode] = { filters: {}, query: '', status: '' });
    function applyQueryToList(mode, nextFilters, query = '') {
      activeQuery = { mode, filters: clone(nextFilters || {}), query: String(query || '').trim() };
      filters = { query: '', status: '', scope: 'all', bucket: filters.bucket || 'installment' };
      sheet = null; view = { name: 'list' }; listScroll = 0; render();
    }
    function listSourceOrders() {
      if (!activeQuery) return state.orders;
      const query = [activeQuery.query, filters.query].filter(Boolean).join(' ');
      return filterQueryOrders(state.orders, { ...activeQuery.filters, query }, activeQuery.mode);
    }

    function load() {
      const nextKey = 'merchant-project-orders-v1:' + (context().storeId || 'admin-store-01');
      if (state && nextKey === key) return;
      key = nextKey;
      try {
        const raw = window.localStorage.getItem(key);
        state = raw ? JSON.parse(raw) : seed(today());
        if (!Array.isArray(state.orders)) throw Error();
        const sampleOrders = seed(today()).orders;
        const sampleBySuffix = Object.fromEntries(sampleOrders.map(order => [order.id.slice(-3), order]));
        let migratedDemoProfile = false, migratedPaymentModel = false, migratedDemoGift = false;
        if (state.schemaVersion === 4) {
          state.orders.forEach(order => {
            const suffix = String(order.id).slice(-3), sample = sampleBySuffix[suffix];
            order.deposit = null;
            order.gifts = [];
            order.refunds = order.refunds || [];
            if (suffix === '002' && sample && order.customer?.name === sample.customer.name) {
              order.totalCents = sample.totalCents;
              order.deposit = clone(sample.deposit);
              order.gifts = clone(sample.gifts);
              const paymentLogs = sample.logs.filter(entry => ['deposit', 'gift'].includes(entry.category));
              order.logs = order.logs || [];
              paymentLogs.forEach(entry => { if (!order.logs.some(existing => existing.category === entry.category && existing.giftId === entry.giftId)) order.logs.push(clone(entry)); });
            }
          });
          state.schemaVersion = 5;
          migratedPaymentModel = true;
        }
        if (state.schemaVersion === 5) {
          state.orders.forEach(order => {
            const sample = sampleBySuffix[String(order.id).slice(-3)];
            if (String(order.id).endsWith('-006') && order.review?.status === 'pending' && order.customer?.name === sample?.customer.name && (!Array.isArray(order.gifts) || !order.gifts.length) && sample?.gifts?.length) {
              order.gifts = clone(sample.gifts);
              migratedDemoGift = true;
            }
          });
          state.schemaVersion = 6;
          migratedDemoGift = true;
        }
        if (state.schemaVersion !== 6) throw Error();
        state.orders.forEach(order => {
          order.deposit = order.deposit || null;
          order.gifts = Array.isArray(order.gifts) ? order.gifts : [];
          order.refunds = order.refunds || [];
          if (!order.customer) return;
          const suffix = String(order.id).slice(-3), sample = sampleBySuffix[suffix];
          if (suffix === '002' && sample && order.customer.name === sample.customer.name && order.customer.level === '一级会员' && (!order.customer.activity || order.customer.activity === '正常活跃')) {
            order.customer.level = sample.customer.level;
            order.customer.activity = sample.customer.activity;
            migratedDemoProfile = true;
          } else if (!order.customer.activity) {
            order.customer.activity = sample?.customer.activity || '正常活跃';
            migratedDemoProfile = true;
          }
        });
        if (migratedDemoProfile || migratedPaymentModel || migratedDemoGift) save();
      } catch (_) { state = seed(today()); }
    }
    function save() { try { window.localStorage.setItem(key, JSON.stringify(state)); } catch (_) { showToast('本机存储不可用，刷新后演示数据将还原'); } }
    const targetId = () => sheet?.orderId || view.id;
    const orderById = (source, id) => source.orders.find(o => o.id === id);
    const target = source => orderById(source || state, targetId());
    function mutate(fn, done, nextSheet = null) {
      const next = clone(state);
      try { fn(next); } catch (e) { showError(e.message); return false; }
      state = next; save(); sheet = nextSheet ? clone(nextSheet) : null; if (done) showToast(done); render(true); return true;
    }

    // —— 统一的蓝色审核卡片元素 ——
    const tag = (text, tone = '') => `<span class="po-tag ${tone}">${esc(text)}</span>`;
    const maskPhone = phone => String(phone).replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2');
    const levelTone = level => level === '未记录' ? 'is-missing' : level === '普通会员' ? 'is-level-regular' : 'is-level-active';
    const taskTone = task => !task ? 'is-muted' : task.kind === 'review' ? 'is-warn' : task.state === 'invalid' || task.state === 'overdue' ? 'is-danger' : task.kind === 'service' || task.state === 'due' ? 'is-warn' : task.state === 'paid' ? 'is-ok' : 'is-info';
    const timingTone = timing => ({ overtime: 'is-danger', expired: 'is-muted', 'due-soon': 'is-warn', normal: 'is-ok', upcoming: 'is-muted' }[timing]);
    const facts = rows => `<dl class="po-facts">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
    const windowText = service => service.windowStart ? `${esc(service.windowStart)} 至 ${esc(service.windowEnd)}` : '未排期';
    const serviceIntervalText = service => validDate(service.windowStart) && validDate(service.windowEnd) && service.windowEnd >= service.windowStart ? `间隔 ${daysBetween(service.windowStart, service.windowEnd)} 天` : '间隔未设置';
    const nextServiceStart = (order, no) => order.services.filter(item => Number(item.no) > Number(no) && validDate(item.windowStart)).sort((a, b) => Number(a.no) - Number(b.no))[0]?.windowStart || '';
    const timingTag = (order, service) => {
      const timing = serviceTiming(order, service, today()), invalid = serviceNotPerformed(order, service, today());
      const label = invalid ? '已过期' : timing === 'overtime' ? (service.status === 'verified' ? '已超时' : '已过期') : timing === 'due-soon' ? `${TIMING[timing]}（剩 ${daysBetween(today(), service.windowEnd)} 天）`.replace('剩 0 天', '今天到期') : TIMING[timing];
      return tag(label, invalid ? 'is-danger' : timingTone(timing));
    };
    const serviceNotPerformed = (order, service) => service.status !== 'verified' && ['expired', 'overtime'].includes(serviceTiming(order, service, today()));
    const servicePersonLabel = (order, service) => serviceNotPerformed(order, service) ? '无' : service.staff || '待客户选择';
    const serviceRejection = (order, service) => {
      const noShow = service.status === 'invalid' || (serviceTiming(order, service, today()) === 'overtime' && service.status !== 'verified');
      const reason = service.rejectionReason || (noShow ? '规定时间未到店，服务已失效' : '');
      return reason ? `<p class="po-service-rejection">拒绝原因：${esc(reason)}</p>` : '';
    };
    const serviceSummary = (order, service) => {
      const timing = serviceTiming(order, service, today()), remaining = serviceRemainingDays(service, today());
      const timingStatus = timing === 'due-soon' ? tag('即将到期', timingTone(timing)) : timingTag(order, service);
      const rows = [['标准服务时间', `${windowText(service)} ${timingStatus}`], ['本次服务人员', `<b>${esc(servicePersonLabel(order, service))}</b>`]];
      if (remaining !== null) rows.push(['本次服务剩余时间', `<b class="po-service-countdown ${remaining === 0 ? 'is-today' : remaining <= 3 ? 'is-soon' : ''}">${remaining === 0 ? '今天到期' : `${remaining}天`}</b>`]);
      return facts(rows) + serviceRejection(order, service);
    };
    const serviceOutcomeLabel = (order, service) => {
      if (!service) return '未记录';
      if (service.status === 'verified') return '服务已完成';
      if (serviceNotPerformed(order, service)) return '未到店服务失效';
      return service.status === 'awaiting-merchant' ? '待确认' : SERVICE[service.status] || '未记录';
    };
    const serviceStatusSummaryHTML = (order, service) => `<section class="po-review-summary" aria-label="本次服务状态"><header><b>本次服务</b></header>${facts([['本次服务状态', serviceOutcomeLabel(order, service)]])}</section>`;
    function paidBadge(order) {
      const p = progress(order, today());
      if (!p.paidPeriods) return '';
      return `<span class="po-paid-badge">${p.paidPeriods === p.periods ? '已付款' : `已付 ${p.paidPeriods}/${p.periods} 期`}</span>`;
    }
    function remainingServiceBadge(order) {
      if (order.plan !== 'installment') return '';
      const p = progress(order, today());
      if (!p.paidPeriods) return '';
      return `<span class="po-remaining-service-badge">剩余服务次数：${Math.max(0, p.periods - p.paidPeriods)}期</span>`;
    }
    function reviewSummaryHTML(order) {
      const rows = [['首审状态', REVIEW[order.review.status] || '未记录']];
      if (order.review.actor) rows.push(['审核人', esc(order.review.actor)]);
      if (order.review.at) rows.push(['审核时间', esc(timeText(order.review.at))]);
      if (order.review.reason) rows.push(['未通过原因', esc(order.review.reason)]);
      return `<section class="po-review-summary" aria-label="接单审核"><header><b>接单审核</b></header>${facts(rows)}</section>`;
    }
    function pushRecordsHTML(order) {
      const customer = order.customer || {}, contextLabel = '项目订单';
      const source = {
        id: order.id,
        name: customer.name || '会员',
        phone: maskPhone(customer.phone || ''),
        memberType: customer.memberType,
        phoneStatus: customer.phoneStatus,
        followed: customer.followed,
        hasPushHistory: order.hasPushHistory ?? customer.hasPushHistory,
        lastCall: order.lastCall || customer.lastCall,
        reviewedAt: order.review?.at ? timeText(order.review.at) : '',
        orderedAt: `${order.start || ''} 10:12`
      };
      const pushLabel = typeof pushLabelFor === 'function' ? pushLabelFor(contextLabel) : '项目订单推送';
      const history = typeof pushHistoryFor === 'function' ? pushHistoryFor(source, contextLabel) : [];
      const records = Array.isArray(history) ? [...history] : [];
      const call = source.lastCall;
      if (call?.result === '已接通' && /坐席/.test(String(call.channel || '人工坐席')) && call.dialedAt) {
        records.push({ channel: '坐席', icon: 'headset', sentAt: call.dialedAt, status: '成功', result: call.duration ? `人工坐席已接通，通话时长 ${call.duration}` : '人工坐席已接通', content: '坐席联系' });
      }
      const channelRows = PUSH_CHANNELS.map(channel => ({
        ...channel,
        records: records
          .filter(item => pushChannelKey(item.channel) === channel.key)
          .filter(item => item.status === '成功' || item.status === '已成功' || (channel.key === 'seat' && !item.status && item.result === '已接通'))
          .sort((a, b) => pushRecordTime(b).localeCompare(pushRecordTime(a)))
      }));
      const latest = channelRows.flatMap(channel => channel.records.map(record => ({ channel, record })))
        .sort((a, b) => pushRecordTime(b.record).localeCompare(pushRecordTime(a.record)))[0];
      const selected = latest?.channel.key || PUSH_CHANNELS[0].key;
      const tabs = channelRows.map(channel => {
        const hasRecord = channel.records.length > 0, active = channel.key === selected;
        return `<button type="button" class="po-push-tab${active ? ' is-active' : ''}" role="tab" aria-selected="${active}" aria-label="${channel.label}${hasRecord ? '，有成功记录' : '，无成功记录'}" data-po-push-channel="${channel.key}">${channel.label}${hasRecord ? '<i class="po-push-dot" aria-hidden="true"></i>' : ''}</button>`;
      }).join('');
      const panels = channelRows.map(channel => {
        const item = channel.records[0], active = channel.key === selected;
        const content = item
          ? `<div class="mss-other-push-records" role="list"><article class="mss-other-push-record" data-other-push-record role="listitem"><header><span>${icon(item.icon || channel.icon)}</span><div><b>${channel.label}</b><small>${esc(item.content || pushLabel)}</small></div></header><dl><div><dt>成功时间</dt><dd>${esc(pushRecordTime(item) || '未记录')}</dd></div><div><dt>状态</dt><dd><strong class="is-success">成功</strong></dd></div><div><dt>发送结果</dt><dd>${esc(item.result || '通知已送达')}</dd></div></dl></article></div>`
          : `<div class="mss-other-push-empty" role="status">${icon('inbox')}<b>暂无成功记录</b><span>该渠道没有成功通知。</span></div>`;
        return `<div class="po-push-panel" role="tabpanel" aria-label="${channel.label}最近一次成功记录" data-po-push-panel="${channel.key}"${active ? '' : ' hidden'}>${content}</div>`;
      }).join('');
      return `<section class="mss-other-push" aria-label="最后一次推送成功记录"><p class="mss-other-push-scope">${icon('info')}<span>只显示各渠道最近一次成功通知；推送失败不展示，便于判断是否需要人工跟进。</span></p><div class="po-push-tabs" role="tablist" aria-label="通知渠道">${tabs}</div><div class="po-push-panels">${panels}</div></section>`;
    }
    const memberTags = order => {
      const customer = order.customer;
      const area = `<button type="button" data-po-sheet="status" data-edit-area="${esc(customer.locality||'本地会员')}">${esc(customer.locality||'本地会员')}</button>`;
      return `<div class="po-member-tags" aria-label="会员类型、等级与状态"><span class="is-type">${esc(customer.memberType || '会员类型未记录')}</span>${globalThis.ActivityTools?.auditLocation(order,area) || area}${['停机','空号'].includes(customer.phoneStatus)?`<button type="button" class="is-danger" data-po-sheet="status" data-edit-phone>${esc(customer.phoneStatus)}</button>`:''}</div>`;
    };
    const customerBlock = order => `<section class="po-customer" aria-label="客户资料"><span class="po-initial" aria-hidden="true">${esc([...order.customer.name][0] || '客')}</span><div><span class="mss-freegift-member-name"><b>${esc(order.customer.name)}</b><button class="is-level ${levelTone(memberLevel(order.customer))}" data-po-sheet="level">${esc(memberLevel(order.customer))} ›</button></span><small>${esc(maskPhone(order.customer.phone))}</small></div><button type="button" class="po-contact" data-po-contact="${esc(order.id)}" aria-label="联系${esc(order.customer.name)}">${icon('phone')}<span>联系</span></button></section>${memberTags(order)}<p class="po-member-store"><span>会员门店：<b>${esc(order.customer.store || '未记录')}</b></span><span>接单店员：<b>${esc(order.clerk)}</b></span></p>`;
    const projectSub = order => `${DOWN_PAYMENT[order.downPayment]} · ${order.plan === 'once' ? '一次性付款' : `分期 ${order.installments.length} 期`} · ${money(order.totalCents)}`;
    const giftSummaryHTML = order => {
      if (!order.gifts?.length) return '';
      return `<button type="button" class="po-gift-summary" data-po-open-target="payment:${esc(order.id)}" aria-label="查看${esc(order.customer.name)}赠品付款明细">${icon('gift')}<div><b>赠品付款金额 ${money(giftDueCents(order))}</b><small>点击查看赠品明细</small></div>${icon('chevron-right')}</button>`;
    };
    const serviceCountdownHTML = order => {
      const upcoming = order.services.map(service => ({ service, remaining: serviceRemainingDays(service, today()) }))
        .filter(item => item.remaining !== null)
        .sort((a, b) => a.remaining - b.remaining || a.service.no - b.service.no)[0];
      if (!upcoming) return '';
      const tone = upcoming.remaining === 0 ? 'is-today' : upcoming.remaining <= DUE_SOON_DAYS ? 'is-soon' : '';
      const label = upcoming.remaining === 0 ? '今天到期' : `${upcoming.remaining}天`;
      return `<p class="po-service-countdown-note ${tone}">${icon('clock-3')}<span>本次服务剩余时间</span><b>${label}</b></p>`;
    };
    const projectIcon = order => icon(order.projectType === '技术项目' ? 'hand-heart' : 'sparkles');
    const moreButton = (attrs, label) => `<button type="button" class="mss-freegift-more po-more" ${attrs} aria-label="${esc(label)}" aria-haspopup="dialog">${icon('ellipsis')}</button>`;
    const paymentButtonsHTML = (order, periodNo, canPay) => {
      const canRefund = refundableCents(order) > 0;
      const hasOtherRefundable = depositRefundableCents(order) > 0 || (order.gifts || []).some(gift => giftRefundableCents(order, gift.id) > 0);
      const refundAction = canRefund
        ? `<button type="button" data-po-refund="${esc(order.id)}">确认退款</button>`
        : hasOtherRefundable
          ? `<button type="button" data-po-open-target="payment:${esc(order.id)}">查看定金/赠品退款</button>`
          : '<button type="button" disabled aria-disabled="true">确认退款</button>';
      return `<div class="po-payment-actions" aria-label="付款操作">${refundAction}<button type="button" class="is-primary" ${canPay ? `data-po-pay="${esc(order.id)}" data-po-period="${periodNo}"` : 'disabled aria-disabled="true"'}>确认付款</button></div>`;
    };
    // 卡片类型决定单击主体后进入哪个详情：服务卡进本次服务，付款卡进当前期付款，其余进订单详情。
    function cardHTML(order, mode = 'all', serviceNo = 0) {
      let task = currentTask(order, today()), chip, extraTag = '', reviewActions = '', serviceActions = '', paymentActions = '', body = '', more, open;
      if (mode === 'service') {
        const service = order.services.find(s => s.no === serviceNo), invalid = serviceNotPerformed(order, service, today());
        task = { kind: 'service', no: serviceNo, state: invalid ? 'invalid' : 'awaiting-merchant' };
        chip = service?.status === 'verified' ? '已确认' : invalid ? '本次服务失效' : '待确认';
        extraTag = `<small>第 ${serviceNo} 次服务 · 项目订单</small>`;
        serviceActions = invalid ? '' : `<div class="po-service-actions"><button type="button" class="po-button is-primary" data-po-confirm-service="${esc(order.id)}" data-po-no="${serviceNo}">服务确认</button></div>`;
        body = serviceSummary(order, service);
        more = moreButton(`data-po-service-more="${esc(order.id)}" data-po-no="${serviceNo}"`, `打开第 ${serviceNo} 次服务的更多操作`);
        open = `service:${order.id}:${serviceNo}`;
      } else if (mode === 'payment') {
        const item = currentPeriod(order), s = installmentState(item, today());
        const unsettled = order.installments.filter(period => period.status !== 'paid');
        const unsettledCents = unsettled.reduce((sum, period) => sum + period.dueCents, 0);
        const settlementStatus = { 'online-pending': '线上待确认', overdue: '逾期', due: '待付款', future: '未到期', paid: '已结清' }[s] || INSTALLMENT[s];
        const currentRange = order.plan === 'once' ? `下单日 ${esc(item.start)}` : `${esc(item.start)} 至 ${esc(item.end)}`;
        task = { kind: 'payment', no: item.no, state: s };
        chip = `本期结算状态（${periodName(order, item)}）：${settlementStatus}`;
        paymentActions = paymentButtonsHTML(order, item.no, s !== 'paid');
        body = `<div class="po-payment-task-summary"><p class="po-payment-period-range">本期结算区间：<b>${currentRange}</b></p><p class="po-owed po-unsettled-summary is-${s}"><b>剩余未结算期数：${unsettled.length}期</b><span>合计 ${money(unsettledCents)}</span></p></div>`;
        more = moreButton(`data-po-more="${esc(order.id)}"`, `打开${order.customer.name}订单的更多操作`);
        open = `payment:${order.id}`;
      } else {
        chip = taskTitle(order, task);
        if (task?.kind === 'review') {
          extraTag = order.newCustomer ? tag('新客单', 'is-info') : tag('新单', 'is-info');
          reviewActions = `<div class="po-review-actions" aria-label="接单审核操作"><button type="button" data-po-review-reject="${esc(order.id)}" aria-haspopup="dialog">拒绝</button><button type="button" class="is-primary" data-po-review-approve="${esc(order.id)}" aria-haspopup="dialog">接单审核</button></div>`;
        }
        else if (task?.kind === 'service') {
          const service = order.services.find(s => s.no === task.no), invalid = task.state === 'invalid' || serviceNotPerformed(order, service, today());
          chip = service?.status === 'verified' ? '已确认' : invalid ? '本次服务失效' : '待确认';
          extraTag = `<small>第 ${task.no} 次服务 · 项目订单</small>`;
          serviceActions = invalid ? '' : `<div class="po-service-actions"><button type="button" class="po-button is-primary" data-po-confirm-service="${esc(order.id)}" data-po-no="${task.no}">服务确认</button></div>`;
          body = serviceSummary(order, service);
        }
        else if (task?.kind === 'payment') { paymentActions = paymentButtonsHTML(order, task.no, task.state !== 'paid'); }
        more = moreButton(`data-po-more="${esc(order.id)}"`, `打开${order.customer.name}订单的更多操作`);
        open = task?.kind === 'service' ? `service:${order.id}:${task.no}` : task?.kind === 'payment' ? `payment:${order.id}` : `order:${order.id}`;
      }
      const statusService = mode === 'service' ? order.services.find(service => service.no === serviceNo)
        : mode === 'all' && task?.kind === 'service' ? order.services.find(service => service.no === task.no) : null;
      const reviewSummary = statusService ? serviceStatusSummaryHTML(order, statusService) : reviewSummaryHTML(order);
      const giftSummary = mode === 'new' ? giftSummaryHTML(order) : '';
      const serviceCountdown = mode === 'all' && task?.kind !== 'service' ? serviceCountdownHTML(order) : '';
      return `<article class="po-card" data-po-card="${esc(order.id)}" data-po-open="${open}" tabindex="0" aria-label="${esc(order.customer.name)}的${esc(order.project)}，点击查看详情">
        <div class="po-card-main">
          <header class="po-card-top"><em class="po-state ${taskTone(task)}">${esc(chip)}</em>${extraTag || '<small>项目订单</small>'}${mode === 'service' || mode === 'payment' || ((mode === 'all' || mode === 'new') && order.plan === 'installment') ? '' : paidBadge(order)}${more}</header>
          <p class="po-order-no">订单编号：<b>${esc(order.id)}</b></p>
          <section class="po-project-block"><span class="po-project-icon" aria-hidden="true">${projectIcon(order)}</span><div><b class="po-project">${esc(order.project)}</b><small>${esc(projectSub(order))}</small></div></section>
          ${customerBlock(order)}
          ${reviewSummary}
          ${body}
          ${serviceCountdown}
          ${giftSummary}
          ${order.review.status === 'rejected' ? `<p class="po-card-note">未通过原因：${esc(order.review.reason)}</p>` : ''}
          ${reviewActions}${serviceActions}${paymentActions}
        </div>
        ${projectOrderFoldHTML(order)}
      </article>`;
    }
    function listRows() {
      const orders = listSourceOrders();
      if (filters.scope === 'service') return serviceQueue(orders, activeQuery ? {} : filters, today()).map(({ order, service }) => ({ order, mode: 'service', no: service.no }));
      if (filters.scope === 'payment') return paymentQueue(orders, activeQuery ? { ...filters, query: '' } : filters, today()).map(({ order }) => ({ order, mode: 'payment' }));
      if (filters.scope === 'new') return filterOrders(orders, filters, today()).map(order => ({ order, mode: 'new' }));
      return filterOrders(orders, filters, today()).map(order => ({ order, mode: 'all' }));
    }
    function listHTML() {
      const rows = listRows();
      const empty = { new: '暂无待首审的新单', service: '暂无待服务确认的服务', payment: filters.bucket === 'full' ? '暂无全款订单' : '暂无分期订单' }[filters.scope] || '暂无符合条件的项目订单';
      return rows.length ? rows.map(r => cardHTML(r.order, r.mode, r.no)).join('') : `<div class="mss-freegift-filter-empty"><b>${empty}</b><p>可调整搜索条件后重试。</p></div>`;
    }
    function queryValues(field) {
      const values = field === 'reviewer' ? state.orders.map(order => order.review.actor).filter(Boolean)
        : field === 'service' ? state.orders.flatMap(order => order.services.map(service => service.staff)).filter(Boolean)
        : field === 'level' ? state.orders.map(order => memberLevel(order.customer))
        : field === 'activity' ? state.orders.map(order => order.customer.activity || '正常活跃')
        : state.orders.map(order => order.start);
      return [...new Set(values)].sort((a, b) => field === 'date' ? b.localeCompare(a) : a.localeCompare(b, 'zh-CN'));
    }
    const dateWheelPad = value => String(value).padStart(2, '0');
    const dateWheelParts = value => {
      const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (match) return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
      const [year, month, date] = today().split('-').map(Number);
      return { year, month, day: date };
    };
    const dateWheelISO = date => `${date.year}-${dateWheelPad(date.month)}-${dateWheelPad(date.day)}`;
    const dateWheelDisplay = value => String(value || '').replace(/-/g, '/');
    const dateWheelDurationLabels = { day: '天', month: '个月', year: '年' };
    const dateWheelRangeEnd = picker => /^\d+$/.test(String(picker.duration ?? '').trim()) ? addDateDuration(picker.start, Number(picker.duration), picker.unit) : '';
    const dateWheelRangeValid = picker => {
      const end = dateWheelRangeEnd(picker);
      return Boolean(end) && (!picker.minStart || picker.start >= picker.minStart) && (!picker.maxEnd || end <= picker.maxEnd);
    };
    function syncDateWheelRangeSummary() {
      if (!dateWheel || dateWheel.kind !== 'range') return;
      dateWheel.end = dateWheelRangeEnd(dateWheel);
      const dialog = frame?.querySelector?.('[data-po-date-wheel-dialog]');
      if (!dialog) return;
      const durationDays = Number(dateWheel.duration), cycleDays = Number(dateWheel.cycleDuration);
      const durationValid = Number.isSafeInteger(durationDays) && durationDays >= 0 && durationDays <= 9999;
      const rangeValid = dateWheelRangeValid(dateWheel) && durationValid;
      const cycleValid = !dateWheel.hasNextService || (Number.isSafeInteger(cycleDays) && cycleDays >= 1 && cycleDays <= 9999);
      const valid = rangeValid && cycleValid;
      const endLabel = dialog.querySelector('[data-po-date-range-end-preview]');
      if (endLabel) endLabel.textContent = dateWheel.end ? dateWheelDisplay(dateWheel.end) : '请输入有效间隔';
      const startLabel = dialog.querySelector('[data-po-date-range-start-preview]');
      if (startLabel) startLabel.textContent = dateWheelDisplay(dateWheel.start);
      const endCard = dialog.querySelector('.po-date-range-date-card.is-computed');
      if (endCard) endCard.classList.toggle('is-invalid', Boolean(dateWheel.end) && !rangeValid);
      const durationSummary = dialog.querySelector('[data-po-date-range-duration-preview]');
      if (durationSummary) durationSummary.textContent = rangeValid ? `${durationDays} 天` : '—';
      const cycleSummary = dialog.querySelector('[data-po-date-range-cycle-preview]');
      if (cycleSummary) {
        if (!dateWheel.hasNextService) cycleSummary.textContent = '无下一次服务';
        else if (!Number.isSafeInteger(cycleDays) || cycleDays < 1) cycleSummary.textContent = '请输入有效周期间隔';
        else cycleSummary.textContent = `${cycleDays} 天`;
      }
      const cycleCard = dialog.querySelector('.po-date-range-interval-card.is-cycle');
      if (cycleCard) cycleCard.classList.toggle('is-invalid', !cycleValid);
      const durationInput = dialog.querySelector('[data-po-date-range-duration]');
      if (durationInput) durationInput.max = '9999';
      const cycleInput = dialog.querySelector('[data-po-date-range-cycle]');
      if (cycleInput) cycleInput.min = '1';
      const constraint = dialog.querySelector('[data-po-date-range-constraint]');
      if (constraint) {
        const messages = [
          dateWheel.previousEnd ? `开始日期需晚于上一次服务结束日 ${dateWheelDisplay(dateWheel.previousEnd)}` : '',
          dateWheel.nextStart ? `结束日期需早于下一次服务开始日 ${dateWheelDisplay(dateWheel.nextStart)}` : '',
          !cycleValid ? '服务周期间隔至少为 1 天，确保下一次服务晚于本次结束日' : ''
        ].filter(Boolean);
        constraint.textContent = messages.join('；');
        constraint.hidden = !messages.length;
        constraint.classList.toggle('is-invalid', Boolean(dateWheel.end) && !valid);
      }
      const selected = dialog.querySelector('[data-po-date-wheel-selected]');
      if (selected) selected.textContent = dateWheel.end
        ? `开始 ${dateWheelDisplay(dateWheel.start)} · 间隔 ${durationDays}${dateWheelDurationLabels[dateWheel.unit]}${dateWheel.hasNextService && cycleValid ? ` · 周期 ${cycleDays} 天` : ''}`
        : `开始 ${dateWheelDisplay(dateWheel.start)} · 请填写有效间隔时间`;
      const apply = dialog.querySelector('[data-po-date-wheel-action="set"]');
      if (apply) apply.disabled = !valid;
    }
    function syncDateWheelSingleConstraint() {
      if (!dateWheel || dateWheel.kind !== 'single' || !frame) return;
      const dialog = frame.querySelector?.('[data-po-date-wheel-dialog]'), warning = dialog?.querySelector?.('[data-po-date-single-warning]');
      const apply = dialog?.querySelector?.('[data-po-date-wheel-action="set"]');
      const isPaymentDate = sheet?.type === 'schedule' && dateWheel.input?.dataset?.poField === 'newDate';
      if (!warning || !apply) return;
      warning.hidden = true;
      warning.classList.remove('is-invalid');
      apply.disabled = false;
      if (!isPaymentDate) return;
      const order = orderById(state, sheet.orderId), serviceDeadline = lastServiceStart(order), item = order?.installments.find(period => Number(period.no) === Number(sheet.pick || sheet.no));
      if (!order || !item || !serviceDeadline) return;
      if (dateWheel.value === item.end) {
        if (item===unpaidTail(order)&&dateWheel.value<serviceDeadline) {
          warning.textContent = '尾款日期不能早于最后一次服务开始日 '+serviceDeadline+'，请先调整服务时间';
          warning.classList.add('is-invalid');
          apply.disabled=true;
        } else if (dateWheel.value > serviceDeadline) {
          warning.textContent = `付款日期已超过最后一次服务开始日 ${serviceDeadline}，请向前调整。`;
          warning.classList.add('is-invalid');
          apply.disabled = true;
        } else warning.textContent = `未付尾款与最后一次到店日同步，当前为 ${serviceDeadline}；其后未付款期次会均匀分布至该日。`;
        warning.hidden = false;
        return;
      }
      try {
        const plan = planInstallmentDateChange(order, item.no, dateWheel.value);
        warning.textContent = plan.availableDays != null && plan.later.length
          ? `其后 ${plan.later.length} 期未付款期次会在剩余 ${plan.availableDays} 天内均匀分布，尾款同步至 ${serviceDeadline}。`
          : `未付尾款与最后一次到店日同步，当前为 ${serviceDeadline}。`;
        warning.hidden = false;
      } catch (error) {
        warning.textContent = error.message;
        warning.hidden = false;
        warning.classList.add('is-invalid');
        apply.disabled = true;
      }
    }
    const dateWheelInput = (label, value, attrs = '') => {
      const canonical = String(value || '').slice(0, 10);
      return `<span class="po-date-wheel-control"><input class="po-date-wheel-trigger" type="text" readonly inputmode="none" role="button" aria-haspopup="dialog" data-po-date-wheel-trigger data-po-date-label="${esc(label)}" data-po-date-value="${esc(canonical)}" value="${esc(dateWheelDisplay(canonical))}" ${attrs}><span class="po-date-wheel-icon" aria-hidden="true">${icon('calendar-days')}</span></span>`;
    };
    const dateRangeWheelControl = (label, start, end, startField, endField, bounds = {}, cycleStart = '') => {
      const startValue = String(start || '').slice(0, 10), endValue = String(end || '').slice(0, 10);
      const cycleDays = cycleStart && validDate(cycleStart) ? DEFAULT_SERVICE_GAP_DAYS : '';
      return `<div class="po-date-range-control"><button type="button" class="po-date-range-trigger" data-po-date-range-trigger data-po-date-label="${esc(label)}" data-po-date-start="${esc(startValue)}" data-po-date-end="${esc(endValue)}" data-po-date-start-field="${esc(startField)}" data-po-date-end-field="${esc(endField)}" data-po-date-start-min="${esc(bounds.minStart || '')}" data-po-date-end-max="${esc(bounds.maxEnd || '')}" data-po-date-previous-end="${esc(bounds.previousEnd || '')}" data-po-date-next-start="${esc(bounds.nextStart || '')}" data-po-date-cycle-start="${esc(cycleStart)}" data-po-date-has-next="${Boolean(cycleStart)}" aria-haspopup="dialog" aria-label="选择${esc(label)}"><span data-po-date-range-label>${esc(dateWheelDisplay(startValue))} 至 ${esc(dateWheelDisplay(endValue))}</span>${icon('calendar-days')}</button><input type="hidden" data-po-field="${esc(startField)}" value="${esc(startValue)}"><input type="hidden" data-po-field="${esc(endField)}" value="${esc(endValue)}">${cycleStart ? `<input type="hidden" data-po-field="serviceCycle" value="${cycleDays}">` : ''}</div>`;
    };
    function dateWheelDialogHTML() {
      return `<dialog class="po-date-wheel-dialog" data-po-date-wheel-dialog aria-labelledby="po-date-wheel-title"><div class="po-date-wheel-panel"><header class="po-date-wheel-header"><b id="po-date-wheel-title">选择日期</b><button type="button" class="po-date-wheel-close" data-po-date-wheel-action="cancel" aria-label="关闭">×</button></header><p class="po-date-wheel-hint" data-po-date-wheel-hint></p><div class="po-date-wheel-columns" data-po-date-wheel-columns></div><div class="po-date-range-duration" data-po-date-range-duration-box hidden><div class="po-date-range-pair"><div class="po-date-range-date-card"><span>开始日期</span><b data-po-date-range-start-preview></b></div><div class="po-date-range-date-card is-computed"><span>结束日期</span><b data-po-date-range-end-preview></b></div></div><div class="po-date-range-interval"><div class="po-date-range-interval-head"><b>服务间隔</b><button type="button" data-po-date-range-adjust aria-expanded="false">调整</button></div><div class="po-date-range-interval-pair"><div class="po-date-range-interval-card"><span>服务时间间隔</span><b data-po-date-range-duration-preview></b></div><div class="po-date-range-interval-card is-cycle"><span>服务周期间隔</span><b data-po-date-range-cycle-preview></b></div></div><div class="po-date-range-input-pair" data-po-date-range-input-pair hidden><div class="po-date-range-duration-field"><label for="po-date-range-duration">服务时间间隔</label><span class="po-date-range-duration-inputs"><input id="po-date-range-duration" type="number" min="0" max="9999" step="1" inputmode="numeric" data-po-date-range-duration aria-label="服务时间间隔"><span class="po-date-range-duration-unit">天</span></span></div><div class="po-date-range-duration-field" data-po-date-range-cycle-field><label for="po-date-range-cycle">服务周期间隔</label><span class="po-date-range-duration-inputs"><input id="po-date-range-cycle" type="number" min="1" max="9999" step="1" inputmode="numeric" data-po-date-range-cycle aria-label="服务周期间隔"><span class="po-date-range-duration-unit">天</span></span></div></div></div></div><p class="po-date-range-constraint" data-po-date-range-constraint hidden></p><p class="po-date-range-constraint" data-po-date-single-warning hidden></p><div class="po-date-wheel-selected" data-po-date-wheel-selected></div><footer class="po-date-wheel-actions"><button type="button" data-po-date-wheel-action="clear">清除</button><button type="button" data-po-date-wheel-action="cancel">取消</button><button type="button" class="is-primary" data-po-date-wheel-action="set">设置</button></footer></div></dialog>`;
    }
    function renderDateWheelDialog() {
      if (!dateWheel || !frame) return;
      const dialog = frame.querySelector('[data-po-date-wheel-dialog]');
      if (!dialog) return;
      const current = dateWheelParts(dateWheel.kind === 'range' ? dateWheel.start : dateWheel.value);
      const thisYear = Number(today().slice(0, 4)), years = Array.from({ length: 8 }, (_, index) => thisYear - 1 + index);
      if (!years.includes(current.year)) years.push(current.year);
      years.sort((a, b) => a - b);
      const daysInMonth = new Date(Date.UTC(current.year, current.month, 0)).getUTCDate();
      current.day = Math.min(current.day, daysInMonth);
      const wheel = (unit, label, values, selected, formatter) => `<div class="po-date-wheel-unit"><span>${label}</span><div class="po-date-wheel-shell"><div class="po-date-wheel-column" data-po-date-wheel-unit="${unit}" role="listbox" aria-label="${label}">${values.map(value => `<button type="button" role="option" class="po-date-wheel-option" aria-selected="${value === selected}" data-po-date-wheel-value="${value}">${formatter(value)}</button>`).join('')}</div></div></div>`;
      dialog.querySelector('[data-po-date-wheel-columns]').innerHTML = wheel('year', '年', years, current.year, value => `${value}年`)
        + wheel('month', '月', Array.from({ length: 12 }, (_, index) => index + 1), current.month, value => `${value}月`)
        + wheel('day', '日', Array.from({ length: daysInMonth }, (_, index) => index + 1), current.day, value => `${value}日`);
      const range = dateWheel.kind === 'range';
      dialog.classList.toggle('is-range', range);
      dialog.querySelector('[data-po-date-range-duration-box]').hidden = !range;
      dialog.querySelector('#po-date-wheel-title').textContent = range ? `设置${dateWheel.label}` : dateWheel.label || '选择日期';
      const schedulePaymentDate = !range && sheet?.type === 'schedule' && dateWheel.input?.dataset?.poField === 'newDate';
      const paymentDeadline = schedulePaymentDate ? lastServiceStart(orderById(state, sheet.orderId)) : '';
      dialog.querySelector('[data-po-date-wheel-hint]').textContent = range
        ? '选择开始日期；周期间隔为本次结束至下一次开始，默认值可直接保存，也可点击“调整”修改。'
        : schedulePaymentDate && paymentDeadline ? `最后一期付款日期不得晚于最后一次服务开始日 ${paymentDeadline}。` : '滚动选择日期后点击设置';
      const selectedSummary = dialog.querySelector('[data-po-date-wheel-selected]');
      selectedSummary.hidden = range;
      if (range) {
        dialog.querySelector('[data-po-date-range-duration]').value = dateWheel.duration;
        const cycleInput = dialog.querySelector('[data-po-date-range-cycle]');
        if (cycleInput) cycleInput.value = dateWheel.hasNextService ? dateWheel.cycleDuration : '';
        const inputPair = dialog.querySelector('[data-po-date-range-input-pair]');
        inputPair.hidden = !dateWheel.adjustingIntervals;
        inputPair.classList.toggle('is-single', !dateWheel.hasNextService);
        const cycleField = dialog.querySelector('[data-po-date-range-cycle-field]');
        if (cycleField) cycleField.hidden = !dateWheel.hasNextService;
        const adjustButton = dialog.querySelector('[data-po-date-range-adjust]');
        adjustButton.textContent = dateWheel.adjustingIntervals ? '完成' : '调整';
        adjustButton.setAttribute('aria-expanded', String(Boolean(dateWheel.adjustingIntervals)));
      } else {
        selectedSummary.textContent = `已选：${dateWheelDisplay(dateWheel.value)}`;
        syncDateWheelSingleConstraint();
      }
      const clear = dialog.querySelector('[data-po-date-wheel-action="clear"]');
      if (clear) clear.hidden = range;
      dialog.querySelectorAll('[data-po-date-wheel-unit]').forEach(column => {
        const options = [...column.querySelectorAll('[data-po-date-wheel-value]')];
        const selectedIndex = options.findIndex(option => Number(option.dataset.poDateWheelValue) === Number(current[column.dataset.poDateWheelUnit]));
        column.scrollTop = Math.max(0, selectedIndex) * 42;
        column.onscroll = () => {
          clearTimeout(dateWheelTimer);
          dateWheelTimer = setTimeout(() => {
            if (!dateWheel) return;
            const values = [...column.querySelectorAll('[data-po-date-wheel-value]')], index = Math.max(0, Math.min(values.length - 1, Math.round(column.scrollTop / 42)));
            if (values[index]) chooseDateWheelValue(column.dataset.poDateWheelUnit, values[index].dataset.poDateWheelValue);
          }, 100);
        };
      });
      if (range) syncDateWheelRangeSummary();
    }
    function openDateWheel(input) {
      dateWheel = { kind: 'single', input, label: input.dataset.poDateLabel || '选择日期', value: input.dataset.poDateValue || '' };
      const dialog = frame?.querySelector?.('[data-po-date-wheel-dialog]');
      if (!dialog) return;
      if (!dialog.open) dialog.showModal();
      renderDateWheelDialog();
      dialog.querySelector('.po-date-wheel-close')?.focus({ preventScroll: true });
    }
    function openDateRangeWheel(input) {
      let start = input.dataset.poDateStart || '', end = input.dataset.poDateEnd || '';
      const minStart = input.dataset.poDateStartMin || '', maxEnd = input.dataset.poDateEndMax || '';
      const previousEnd = input.dataset.poDatePreviousEnd || '', nextStart = input.dataset.poDateNextStart || '';
      const cycleStart = input.dataset.poDateCycleStart || '', hasNextService = input.dataset.poDateHasNext === 'true';
      if (!start) start = today();
      if (!end) end = start;
      if (minStart && start < minStart) start = minStart;
      if (maxEnd && start > maxEnd) start = maxEnd;
      if (minStart && end < minStart) end = minStart;
      if (maxEnd && end > maxEnd) end = maxEnd;
      if (start > end) end = start;
      const interval = { duration: DEFAULT_SERVICE_DURATION_DAYS, unit: 'day' };
      const originalCycleTotal = hasNextService ? DEFAULT_SERVICE_CYCLE_DAYS : null;
      const cycleDuration = hasNextService ? DEFAULT_SERVICE_GAP_DAYS : '';
      dateWheel = { kind: 'range', input, label: input.dataset.poDateLabel || '日期范围', start, end, ...interval, originalDuration: interval.duration, originalCycleTotal, originalCycleDuration: cycleDuration, cycleDuration, cycleAdjusted: false, minStart, maxEnd, previousEnd, nextStart, cycleStart, hasNextService, rangeChanged: false, adjustingIntervals: false, startField: input.dataset.poDateStartField, endField: input.dataset.poDateEndField };
      const dialog = frame?.querySelector?.('[data-po-date-wheel-dialog]');
      if (!dialog) return;
      if (!dialog.open) dialog.showModal();
      renderDateWheelDialog();
      dialog.querySelector('[data-po-date-wheel-unit="year"] [aria-selected="true"]')?.focus({ preventScroll: true });
    }
    function chooseDateWheelValue(unit, value) {
      if (!dateWheel) return;
      const current = dateWheelParts(dateWheel.kind === 'range' ? dateWheel.start : dateWheel.value);
      current[unit] = Number(value);
      current.day = Math.min(current.day, new Date(Date.UTC(current.year, current.month, 0)).getUTCDate());
      let next = dateWheelISO(current);
      if (dateWheel.kind === 'single') dateWheel.value = next;
      else {
        if (dateWheel.minStart && next < dateWheel.minStart) next = dateWheel.minStart;
        if (dateWheel.maxEnd && next > dateWheel.maxEnd) next = dateWheel.maxEnd;
        dateWheel.start = next;
        dateWheel.end = dateWheelRangeEnd(dateWheel);
        dateWheel.rangeChanged = true;
      }
      renderDateWheelDialog();
    }
    function closeDateWheel() {
      const input = dateWheel?.input;
      dateWheel = null;
      const dialog = frame?.querySelector?.('[data-po-date-wheel-dialog]');
      if (dialog?.open) dialog.close();
      if (input?.isConnected) input.focus?.({ preventScroll: true });
    }
    function applyDateWheel(clear = false, confirmedLongGap = false) {
      if (!dateWheel) return;
      const picker = dateWheel, input = picker.input;
      const previewRange = picker.kind === 'range' && sheet?.type === 'service-schedule' && picker.startField === 'serviceStart' && picker.endField === 'serviceEnd';
      let nextScheduleDraft = null;
      if (previewRange && !clear) {
        const order = orderById(state, sheet.orderId);
        const currentDraft = serviceScheduleDraft?.orderId === sheet.orderId ? serviceScheduleDraft : null;
        const baseServices = (currentDraft?.services || order.services).map(item => ({ ...item }));
        try {
          const cycleDays = picker.hasNextService ? Number(picker.cycleDuration) : null;
          if (!dateWheelRangeValid(picker) || (picker.hasNextService && (!Number.isSafeInteger(cycleDays) || cycleDays < 1))) { syncDateWheelRangeSummary(); return; }
          const previewServices = previewServiceSchedule({ ...order, services: baseServices }, sheet.no, picker.start, picker.end, cycleDays);
          const edits = { ...(currentDraft?.edits || {}), [Number(sheet.no)]: { start: picker.start, end: picker.end, ...(cycleDays !== null ? { cycleDays } : {}) } };
          previewServices.forEach((item, index) => {
            const prior = baseServices[index];
            if (Number(item.no) > Number(sheet.no) && (item.windowStart !== prior.windowStart || item.windowEnd !== prior.windowEnd)) edits[item.no] = { ...(edits[item.no] || {}), start: item.windowStart, end: item.windowEnd };
          });
          nextScheduleDraft = { orderId: sheet.orderId, services: previewServices, edits };
        } catch (error) { showError(error.message); return; }
      }
      if (previewRange && !clear && !confirmedLongGap && nextScheduleDraft) {
        const warnings = serviceGapWarnings(nextScheduleDraft.services, sheet.no);
        if (warnings.length) {
          const gapDialog = frame?.querySelector?.('[data-po-service-gap-confirm-dialog]');
          const message = gapDialog?.querySelector?.('[data-po-service-gap-confirm-message]');
          if (!gapDialog || typeof gapDialog.showModal !== 'function' || !message) { showError('当前服务间隔较长，请重新打开日期设置并确认后再继续'); return; }
          message.textContent = warnings.map(warning => `第 ${warning.toNo} 次服务距离第 ${warning.fromNo} 次服务结束已间隔 ${warning.days} 天，超过默认的 ${warning.thresholdDays} 天。`).join(' ');
          gapDialog.oncancel = event => { event.preventDefault(); gapDialog.close(); frame?.querySelector?.('[data-po-date-wheel-action="set"]')?.focus?.({ preventScroll: true }); };
          if (!gapDialog.open) gapDialog.showModal();
          gapDialog.querySelector('[data-po-service-gap-confirm-cancel]')?.focus?.({ preventScroll: true });
          return;
        }
      }
      if (confirmedLongGap) {
        const gapDialog = frame?.querySelector?.('[data-po-service-gap-confirm-dialog]');
        if (gapDialog?.open) gapDialog.close();
      }
      if (picker.kind === 'single') {
        input.dataset.poDateValue = clear ? '' : picker.value;
        input.value = dateWheelDisplay(input.dataset.poDateValue);
      } else {
        if (clear) { picker.start = ''; picker.end = ''; }
        else { picker.end = dateWheelRangeEnd(picker); if (!dateWheelRangeValid(picker)) return; }
        input.dataset.poDateStart = picker.start;
        input.dataset.poDateEnd = picker.end;
        const display = input.querySelector('[data-po-date-range-label]');
        if (display) display.textContent = `${dateWheelDisplay(picker.start)} 至 ${dateWheelDisplay(picker.end)}`;
        input.dataset.poDateCycleStart = picker.hasNextService ? addDays(picker.end, Number(picker.cycleDuration)) : '';
        input.dataset.poDateHasNext = String(Boolean(picker.hasNextService));
        const startField = frame?.querySelector?.(`[data-po-field="${picker.startField}"]`), endField = frame?.querySelector?.(`[data-po-field="${picker.endField}"]`), cycleField = frame?.querySelector?.('[data-po-field="serviceCycle"]');
        if (startField) startField.value = picker.start;
        if (endField) endField.value = picker.end;
        if (cycleField) cycleField.value = picker.hasNextService ? String(Number(picker.cycleDuration)) : '';
      }
      const dialog = frame?.querySelector?.('[data-po-date-wheel-dialog]');
      dateWheel = null;
      if (dialog?.open) dialog.close();
      input.dispatchEvent?.(new Event('input', { bubbles: true }));
      input.dispatchEvent?.(new Event('change', { bubbles: true }));
      if (previewRange) {
        serviceScheduleDraft = clear ? null : nextScheduleDraft;
        render(true);
        return;
      }
      if (input.isConnected) input.focus?.({ preventScroll: true });
    }
    function handleDateWheelClick(target) {
      const action = target.dataset.poDateWheelAction;
      if (action === 'set') { applyDateWheel(false); return true; }
      if (action === 'clear') { applyDateWheel(true); return true; }
      if (action === 'cancel') { closeDateWheel(); return true; }
      if (target.dataset.poDateWheelValue !== undefined) {
        const column = target.closest?.('[data-po-date-wheel-unit]');
        if (column) chooseDateWheelValue(column.dataset.poDateWheelUnit, target.dataset.poDateWheelValue);
        return true;
      }
      return false;
    }

    function queryGroupHTML(mode, field, selectedFilters, inSheet = false) {
      const config = QUERY_MODES[mode], label = QUERY_FIELD_LABELS[field];
      if (field === 'date') return `<section class="po-query-group${config.primary.includes(field) ? ' is-primary' : ''}"><h3>${label}</h3><label class="po-query-date"><span>选择下单日期</span>${dateWheelInput('选择项目订单下单日期', selectedFilters.date || '', inSheet ? 'data-po-query-filter-date' : 'data-po-query-date')}</label></section>`;
      const chosen = Array.isArray(selectedFilters[field]) ? selectedFilters[field] : selectedFilters[field] ? [selectedFilters[field]] : [];
      const values = field === 'activity' && mode === 'zombie' ? ZOMBIE_ACTIVITIES : queryValues(field);
      const allLabel = field === 'activity' && mode === 'zombie' ? '全部僵尸粉' : '不限';
      const renderChoice = value => {
        const active = value ? chosen.includes(value) : !chosen.length;
        const attr = inSheet ? `data-po-query-filter-choice="${field}"` : `data-po-query-choice="${field}"`;
        return `<button type="button" ${attr} data-po-query-value="${esc(value)}" class="${active ? 'is-active' : ''}" aria-pressed="${active}">${esc(value || allLabel)}</button>`;
      };
      return `<section class="po-query-group${config.primary.includes(field) ? ' is-primary' : ''}"><h3>${label}<small>可多选</small></h3><div class="po-query-choice-list">${[renderChoice(''), ...values.map(renderChoice)].join('')}</div></section>`;
    }
    function queryFilterCount(mode, filtersForMode) {
      const primary = QUERY_MODES[mode].primary;
      return QUERY_FIELDS.filter(field => !primary.includes(field) && (field === 'date' ? Boolean(filtersForMode.date) : (filtersForMode[field] || []).length)).length;
    }
    function queryCriteriaHTML(filtersForMode) {
      return QUERY_FIELDS.flatMap(field => field === 'date'
        ? filtersForMode.date ? [`<button type="button" class="po-query-criterion" data-po-query-remove="date">下单日期：${esc(filtersForMode.date)}${icon('x')}</button>`] : []
        : (filtersForMode[field] || []).map(value => `<button type="button" class="po-query-criterion" data-po-query-remove="${field}" data-po-query-value="${esc(value)}">${QUERY_FIELD_LABELS[field]}：${esc(value)}${icon('x')}</button>`)).join('') || '<span>未限制条件 · 可组合缩小范围</span>';
    }
    function queryPage() {
      const mode = QUERY_MODES[view.queryMode] ? view.queryMode : 'advanced', config = QUERY_MODES[mode], queryState = queryStateFor(mode);
      const fields = config.primary.map(field => queryGroupHTML(mode, field, queryState.filters)).join('');
      const extraCount = queryFilterCount(mode, queryState.filters);
      return `<section class="mss-phone mss-freegift-phone mss-fq-phone po-phone po-query-phone" aria-label="${config.title}">
        <header class="mss-freegift-hero po-query-hero"><div class="mss-freegift-topbar"><button type="button" class="mss-icon-button mss-runtime-back" data-po-query-back aria-label="返回项目订单审核">${icon('chevron-left')}<span>返回</span></button><div><small>项目订单审核 · 专业查询</small><strong>${config.title}</strong></div><button type="button" class="mss-icon-button" data-po-sheet="menu" aria-label="打开专业查询导航">${icon('menu')}</button></div></header>
        <main class="mss-freegift-body po-query-body"><div class="po-query-intro"><span>${config.hint}</span><em>原型示例数据</em></div>
          <div class="po-query-toolbar"><label class="mss-freegift-search">${icon('search')}<input type="search" data-po-query-search value="${esc(queryState.query)}" placeholder="搜索客户、手机号或订单号" aria-label="搜索客户、手机号或订单号"></label>${mode !== 'advanced' ? `<button type="button" class="po-query-filter-button" data-po-query-filter aria-haspopup="dialog">${icon('sliders-horizontal')}筛选 <b data-po-query-filter-count>${extraCount}</b></button>` : ''}</div>
          <section class="po-query-primary" data-po-query-primary aria-label="${config.title}条件">${fields}</section>
          <div class="po-query-criteria" data-po-query-criteria>${queryCriteriaHTML(queryState.filters)}</div>
          <p class="po-query-form-note">设置好查询条件后，点击下方按钮返回项目订单列表查看结果。</p>
        </main>
        <footer class="po-query-footer"><button type="button" class="po-button" data-po-query-reset>重置</button><button type="button" class="po-button is-primary" data-po-query-apply>确认并返回列表</button></footer>
        ${sheetHTML()}</section>`;
    }
    const listTitle = () => filters.scope === 'payment' ? (filters.bucket === 'full' ? '全款订单' : '分期订单') : { all: '项目订单', new: '新单审核', service: '服务跟进' }[filters.scope];
    const scopeNote = { new: '只显示未首审的新成交订单，审核后移出本列表。', service: '客户确认服务后由商户「服务确认」；更换服务人员从服务右侧「···」进入。', payment: '小程序支付成功直接记「已付款 · 线上付款」；线下收款由商户确认。欠费只计已到付款时间的未付期次。' };
    const badge = (count, label) => count ? `<em class="po-badge" aria-label="${esc(label)} ${count}">${count > 99 ? '99+' : count}</em>` : '';
    function appliedQuerySummaryHTML() {
      if (!activeQuery) return '';
      const config = QUERY_MODES[activeQuery.mode] || QUERY_MODES.advanced;
      const tags = [];
      QUERY_FIELDS.forEach(field => {
        if (field === 'date') {
          if (activeQuery.filters.date) tags.push(`${QUERY_FIELD_LABELS[field]}：${activeQuery.filters.date}`);
          return;
        }
        const raw = activeQuery.filters[field], selected = Array.isArray(raw) ? raw : raw ? [raw] : [];
        if (selected.length) tags.push(`${QUERY_FIELD_LABELS[field]}：${selected.join('、')}`);
      });
      if (activeQuery.query) tags.push(`关键词：${activeQuery.query}`);
      if (!tags.length) tags.push(activeQuery.mode === 'zombie' ? '活跃状态：全部僵尸粉' : '未设置额外条件');
      return `<section class="po-query-applied" aria-label="已应用筛选条件"><div class="po-query-applied-head"><b>已应用筛选条件</b><small>${esc(config.title)}</small></div><div class="po-query-applied-tags">${tags.map(label => `<span>${esc(label)}</span>`).join('')}</div></section>`;
    }
    function listPage() {
      const s = summary(state.orders), counts = badgeCounts(state.orders, today()), rows = listRows();
      const pending = state.orders.filter(order => hasActionableTask(order, today())).length;
      const bucketCount = b => paymentQueue(state.orders, { bucket: b }, today()).length;
      return `<section class="mss-phone mss-freegift-phone mss-activity-audit-phone po-phone" aria-label="项目订单审核">
        <header class="mss-freegift-hero">
          <div class="mss-freegift-topbar"><button type="button" class="mss-icon-button mss-runtime-back" data-po-back aria-label="返回活动审核">${icon('chevron-left')}<span>返回</span></button><div><strong>项目订单审核</strong></div><button type="button" class="mss-icon-button" data-po-sheet="menu" aria-label="打开项目订单菜单">${icon('menu')}</button></div>
          <div class="mss-freegift-summary"><span>${icon('receipt-text')}</span><div><b>项目订单首审与履约</b><small>新单审核、服务跟进、分期与全款收款</small></div><em>${pending} 单待处理</em></div>
          <nav class="mss-freegift-period po-scope-tabs" aria-label="订单范围">${SCOPE_TABS.map(([v, label]) => `<button type="button" data-po-scope="${v}" class="${filters.scope === v ? 'is-active' : ''}" aria-pressed="${filters.scope === v}">${label}${v === 'all' ? '' : badge(counts[v], { new: '待首审单数', service: '待服务确认数', payment: '欠费客户数' }[v])}</button>`).join('')}</nav>
        </header>
        <main class="mss-freegift-body">
          <label class="mss-freegift-search">${icon('search')}<input type="search" data-po-search value="${esc(filters.query)}" placeholder="搜索客户、手机号或订单号" aria-label="搜索客户、手机号或订单号"></label>
          ${filters.scope === 'all' ? `<nav class="mss-freegift-status" aria-label="审核状态">${STATUS_TABS.map(([v, label]) => `<button type="button" data-po-status="${v}" class="${filters.status === v ? 'is-active' : ''}" aria-pressed="${filters.status === v}">${label}</button>`).join('')}</nav>
          <dl class="mss-freegift-totals is-four" aria-label="项目订单统计">
            <div><dt>审核通过项目订单</dt><dd><b>${s.approved}</b><span>单</span></dd></div>
            <div><dt>项目订单总数</dt><dd><b>${s.total}</b><span>单</span></dd></div>
            <div><dt>订单实收总计</dt><dd><b>${yuan(s.paidCents)}</b><span>元</span></dd></div>
            <div><dt>订单退款总计</dt><dd><b>${yuan(s.refundedCents)}</b><span>元</span></dd></div>
          </dl>` : `${filters.scope === 'payment' ? `<nav class="mss-freegift-status po-bucket-tabs" aria-label="付款方式">${[['installment', '分期'], ['full', '全款']].map(([v, label]) => `<button type="button" data-po-bucket="${v}" class="${filters.bucket === v ? 'is-active' : ''}" aria-pressed="${filters.bucket === v}">${label} <small>${bucketCount(v)}</small></button>`).join('')}</nav>` : ''}<p class="po-scope-note">${scopeNote[filters.scope]}</p>`}
          ${appliedQuerySummaryHTML()}
          <div class="mss-freegift-list-head"><div><b>${listTitle()}</b><small data-po-count aria-live="polite">共 ${rows.length} 条</small></div></div>
          <section class="po-list" data-po-list aria-label="${listTitle()}列表">${listHTML()}</section>
        </main>
        ${sheetHTML()}
      </section>`;
    }

    // —— 详情页 ——
    const staffChanges = service => (service.staffHistory || []).map(h => `<li>${esc(h.from)} → ${esc(h.to)}<small class="po-audit-meta">更改人：${esc(h.actor || '未记录')} · 时间：${timeText(h.at)}</small></li>`).join('');
    const logList = (logs, actorLabel = '记录人') => logs.length ? `<ul class="po-logs">${logs.slice().reverse().map(l => `<li><span class="po-log-kind is-${l.kind}">${{ order: '下单', review: '审核', payment: '付款', refund: '退款', service: '服务', member: '会员', adjust: '调整' }[l.kind] || '记录'}</span><div><b>${esc(l.text)}</b><small>${actorLabel}：${esc(l.actor || '未记录')} · 时间：${timeText(l.at)}${l.channel ? ` · ${channelName(l.channel)}` : ''}</small></div>${l.amountCents !== undefined ? `<strong class="${l.kind === 'refund' ? 'is-refund' : ''}">${l.kind === 'refund' ? '-' : ''}${money(l.amountCents)}</strong>` : ''}</li>`).join('')}</ul>` : '<p class="po-note">暂无记录。</p>';
    const detailShell = (title, order, body, moreAttrs) => `<section class="mss-phone mss-freegift-phone po-phone" aria-label="${esc(title)}">
        <header class="mss-freegift-hero po-detail-hero">
          <div class="mss-freegift-topbar"><button type="button" class="mss-icon-button mss-runtime-back" data-po-list-back aria-label="返回列表">${icon('chevron-left')}<span>返回</span></button><div><small>项目订单审核</small><strong>${esc(title)}</strong></div>${moreAttrs ? `<button type="button" class="mss-icon-button po-more" ${moreAttrs} aria-label="打开${esc(title)}的更多操作" aria-haspopup="dialog">${icon('ellipsis')}</button>` : '<span></span>'}</div>
        </header>
        <main class="mss-freegift-body po-detail">
          <section class="po-card po-detail-card">
            <p class="po-order-no">订单编号：<b>${esc(order.id)}</b> · 下单 ${esc(order.start)}</p>
            <section class="po-project-block"><span class="po-project-icon" aria-hidden="true">${projectIcon(order)}</span><div><b class="po-project">${esc(order.project)}</b><small>${esc(order.projectType)} · ${esc(projectSub(order))}</small>${remainingServiceBadge(order)}</div></section>
            ${customerBlock(order)}
          </section>
          ${giftPaymentPanel(order)}
          ${body}
        </main>
        ${sheetHTML()}
      </section>`;
    // 服务跟进详情：只展示本次服务及其记录，以前的服务从「历史记录」打开。
    function servicePage() {
      const order = orderById(state, view.id), service = order?.services.find(s => s.no === view.no);
      if (!service) { view = { name: 'list' }; return listPage(); }
      const timing = serviceTiming(order, service, today()), invalid = serviceNotPerformed(order, service, today());
      const action = service.status === 'awaiting-merchant' && !invalid ? `<button type="button" class="po-button is-primary" data-po-confirm-service="${esc(order.id)}" data-po-no="${service.no}">服务确认</button>` : '';
      const serviceState = serviceOutcomeLabel(order, service);
      const operationLogs = invalid ? order.logs.filter(log => !(log.kind === 'service' && Number(log.service) === service.no && log.changeType !== 'schedule')) : order.logs;
      const serviceRows = order.services.map(s => {
        const statusTag = serviceNotPerformed(order, s, today()) ? tag('服务失效', 'is-danger') : tag(SERVICE[s.status], s.status === 'verified' ? 'is-ok' : s.status === 'awaiting-merchant' ? 'is-warn' : 'is-muted');
        return `<li class="po-service"><div class="po-service-schedule-row"><div class="po-service-schedule-main"><div class="po-service-schedule-head"><button type="button" class="po-service-link" data-po-open-target="service:${esc(order.id)}:${s.no}"><b>第 ${s.no} 次服务</b></button>${statusTag}</div><small class="po-service-schedule-date">${windowText(s)}</small></div></div></li>`;
      }).join('');
      const body = `<section class="po-panel po-service-panel"><h4>第 ${service.no} 次服务<small>共 ${order.services.length} 次 · 已确认 ${progress(order, today()).verified} 次</small></h4>
          <div class="po-row"><div>${facts([['标准服务时间', `${windowText(service)} ${timingTag(order, service)}`], ['服务状态', esc(serviceState)], ['本次服务人员', `<b>${esc(servicePersonLabel(order, service))}</b>`]])}</div>${action ? `<div class="po-row-action">${action}</div>` : ''}</div>
          ${staffChanges(service) ? `<b class="po-label">服务人员更改记录</b><ul class="po-history">${staffChanges(service)}</ul>` : ''}
          ${serviceRejection(order, service)}
          ${timing === 'expired' ? '<p class="po-warning">套餐有效期已结束，本次服务失效。</p>' : ''}
          ${service.status === 'awaiting-customer' && timing !== 'expired' && !invalid && order.services.find(s => s.status === 'awaiting-customer' && serviceTiming(order, s, today()) !== 'expired' && !serviceNotPerformed(order, s, today())) === service ? `<button type="button" class="po-link" data-po-sheet="simulate" data-po-no="${service.no}">模拟客户确认（演示）</button>` : ''}
        </section>
        <section class="po-panel"><h4>服务安排<small>已确认 ${progress(order, today()).verified}/${order.services.length} 次</small></h4>
          <ul class="po-services">${serviceRows}</ul>
          <button type="button" class="po-button is-block po-service-time-unified" data-po-sheet="service-schedule" data-po-no="${service.no}" data-po-unified-service-time aria-label="统一调整服务记录时间">${icon('calendar-clock')}<span>调整服务记录</span></button></section>
        <section class="po-panel"><h4>操作记录<small>审核、付款、服务与会员资料</small></h4>${logList(operationLogs)}</section>
        <button type="button" class="po-button is-block po-history-entry" data-po-sheet="service-history" data-po-no="${service.no}">${icon('history')}历史记录<small>第 1—${Math.max(1, service.no - 1)} 次服务</small></button>`;
      return detailShell('服务跟进详情', order, body, `data-po-service-more="${esc(order.id)}" data-po-no="${service.no}"`);
    }
    const periodRow = (order, item, withAction = true) => {
      const s = installmentState(item, today()), supplemented = Boolean(item.supplementedAt), inHistory = !withAction;
      const status = supplemented ? '已补交' : INSTALLMENT[s];
      const editingTime = inHistory && sheet?.type === 'payment-history' && Number(sheet.editingPaymentPeriod) === item.no;
      const statusPill = `<span class="po-status-pill is-${supplemented ? 'supplemented' : s}">${esc(status)}</span>`;
      const timeAdjust = !editingTime && s !== 'paid' && inHistory && !['payment-change-history', 'payment-history', 'staff-history'].includes(sheet?.type)
        ? `<button type="button" class="po-installment-time-adjust" data-po-payment-time-edit="${item.no}" aria-label="调整第 ${item.no} 期付款时间">调整时间</button>` : '';
      const supplementButton = !editingTime && s === 'overdue' && inHistory && sheet?.type !== 'staff-history' && order.review.status === 'approved'
        ? `<button type="button" class="po-supplement-button" data-po-supplement="${esc(order.id)}" data-po-no="${item.no}" aria-label="修改第 ${item.no} 期逾期补交记录">修改</button>` : '';
      const canProcessOffline = inHistory && ['payment-change-history', 'payment-history'].includes(sheet?.type) && item.status === 'unpaid' && order.review.status === 'approved';
      const processButton = !editingTime && canProcessOffline
        ? `<button type="button" class="po-offline-process-button" data-po-offline-settlement="${esc(order.id)}" data-po-no="${item.no}" aria-label="处理第 ${item.no} 期线下结算">处理</button>` : '';
      const right = s !== 'paid' && withAction && order.review.status === 'approved'
        ? `<button type="button" class="po-button is-primary" data-po-pay="${esc(order.id)}" data-po-period="${item.no}">处理付款</button>`
        : inHistory && s !== 'paid'
          ? `<div class="po-period-history-actions">${processButton}${statusPill}${supplementButton}${timeAdjust}</div>`
          : statusPill;
      const paymentRecord = item.status === 'paid'
        ? supplemented
          ? `<small class="po-channel">${channelName(item.supplementChannel || item.channel)}补交 · 补交时间 ${timeText(item.supplementedAt)} · 经办人 ${esc(item.supplementedBy || item.confirmedBy || '未记录')}</small>`
          : `<small class="po-channel">${channelName(item.channel)} · ${timeText(item.paidAt || item.confirmedAt)}</small>`
        : s !== 'paid' && withAction ? `<small class="po-channel is-${s}">${esc(INSTALLMENT[s])}${item.lastOnlineFailureAt ? ' · 小程序支付失败' : ''}</small>` : '';
      const proofRecord = item.paymentProof ? `<div class="po-period-proof"><small>收款说明：${esc(item.paymentProof.description || '')}</small><button type="button" data-po-proof-view="${item.no}" aria-label="查看第 ${item.no} 期付款截图">查看付款截图</button></div>` : '';
      const inlineEditor = editingTime
        ? `<div class="po-installment-time-inline-editor"><label class="po-field"><span>调整为新到期日</span>${dateWheelInput('调整为新到期日', item.end, `data-po-field="newDate" min="${esc(item.start)}"`)}</label><div class="po-installment-date-actions"><button type="button" class="po-button" data-po-inline-date-cancel>取消</button><button type="button" class="po-button is-primary" data-po-inline-date-save>保存</button></div></div>`
        : '';
      const countdown = withAction && order.plan === 'installment' ? paymentCountdown(item, today()) : null;
      const countdownHTML = countdown ? `<small class="po-payment-countdown ${countdown.tone}" aria-label="${esc(countdown.prefix)} ${esc(countdown.value)}"><span>${esc(countdown.prefix)}</span><b>${esc(countdown.value)}</b></small>` : '';
      return `<li class="po-period is-${s}"><div class="po-period-main"><b>${periodName(order, item)}</b><small>${order.plan === 'once' ? `下单日 ${item.start}` : `${item.start} 至 ${item.end}`}</small>${countdownHTML}<p>应收 <strong>${money(item.dueCents)}</strong> · 实收 <strong>${money(item.status === 'paid' ? item.paidCents : 0)}</strong></p>${paymentRecord}${proofRecord}</div><div class="po-period-action">${right}</div>${inlineEditor}</li>`;
    };
    function projectOrderFoldHTML(order) {
      return `<details class="mss-freegift-fold po-order-fold"><summary><span>${icon('info')}最后一次推送成功记录</span>${icon('chevron-down')}</summary><div class="mss-freegift-fold-content">${pushRecordsHTML(order)}</div></details>`;
    }
    function depositPaymentPanel(order) {
      const deposit = order.deposit;
      if (!deposit || !Number.isInteger(deposit.amountCents) || deposit.amountCents <= 0) return '';
      const paid = depositPaidCents(order), refunded = refundedCents(order, 'deposit'), available = depositRefundableCents(order);
      const status = paid >= deposit.amountCents ? '已付款' : paid > 0 ? '部分付款' : '未付款';
      const channel = deposit.channel ? channelName(deposit.channel) : '未付款';
      const records = order.logs.filter(record => record.category === 'deposit');
      return `<section class="po-panel po-payment-panel po-extra-payment-panel"><h4>定金付款金额<small>${status} · 可退 ${money(available)}</small></h4>
        <ul class="po-periods"><li class="po-period"><div class="po-period-main"><b>零首付定金</b><small>付款方式：${esc(channel)} · 付款时间：${esc(timeText(deposit.paidAt || deposit.confirmedAt))}</small><p>定金金额 <strong>${money(deposit.amountCents)}</strong> · 实收 <strong>${money(paid)}</strong></p><small>已退 ${money(refunded)} · 可退 ${money(available)}</small></div><div class="po-period-action">${available ? '<button type="button" class="po-button is-danger" data-po-sheet="deposit-refund">退定金</button>' : ''}</div></li></ul>
        <p class="po-note">定金计入项目订单金额，后续分期应收已扣除定金。</p>${records.length ? logList(records) : ''}</section>`;
    }
    function giftPaymentPanel(order) {
      if (!order.gifts?.length) return '';
      const giftAvailable = order.gifts.reduce((sum, gift) => sum + giftRefundableCents(order, gift.id), 0);
      const rows = order.gifts.map(gift => {
        const amount = Number.isInteger(gift.amountCents) ? gift.amountCents : 0;
        const paid = Number.isInteger(gift.paidCents) ? gift.paidCents : 0;
        const refunded = (order.refunds || []).filter(item => refundCategory(item) === 'gift' && String(item.giftId) === String(gift.id)).reduce((sum, item) => sum + item.cents, 0);
        const available = giftRefundableCents(order, gift.id);
        const status = paid >= amount && amount > 0 ? '已付款' : paid > 0 ? '部分付款' : '未付款';
        const statusClass = paid >= amount && amount > 0 ? 'is-paid' : paid > 0 ? 'is-partial' : 'is-unpaid';
        const channel = gift.channel ? channelName(gift.channel) : '未付款';
        return `<li class="po-gift-payment-item"><div class="po-gift-payment-head"><span class="po-gift-mark" aria-hidden="true">${icon('gift')}</span><div class="po-gift-payment-title"><b>${esc(gift.name)} × ${Number(gift.quantity) || 1}</b><small><em class="po-gift-status ${statusClass}">${status}</em>${esc(channel)} · ${esc(timeText(gift.paidAt || gift.confirmedAt))}</small></div><button type="button" class="po-gift-preview" data-po-gift-preview="${esc(gift.id)}" aria-label="预览赠品：${esc(gift.name)}">详情预览</button></div><div class="po-gift-payment-values"><div><small>应收</small><strong>${money(amount)}</strong></div><div><small>实收</small><strong>${money(paid)}</strong></div></div><div class="po-gift-payment-bottom"><small>已退 ${money(refunded)} <span>·</span> 可退 ${money(available)}</small>${available ? `<button type="button" class="po-gift-refund" data-po-gift-refund="${esc(gift.id)}">退赠品款</button>` : ''}</div></li>`;
      }).join('');
      const records = order.logs.filter(record => record.category === 'gift');
      const recordSection = records.length ? `<div class="po-gift-payment-records"><b class="po-label">收退款记录</b>${logList(records)}</div>` : '';
      return `<section class="po-panel po-payment-panel po-extra-payment-panel po-gift-payment-panel"><h4>赠品付款金额<small>实收 ${money(giftPaidCents(order))} · 可退 ${money(giftAvailable)}</small></h4><ul class="po-gift-payment-list">${rows}</ul><p class="po-gift-note">按赠品实际收款记录展示；商品参考零售价不作为退款金额。</p>${recordSection}</section>`;
    }
    function paymentDetailsHTML(order) {
      const item = currentPeriod(order), owed = owedPeriods(order, today());
      const orderRefunded = refundedCents(order, 'order'), orderRefundable = refundableCents(order, 'order');
      return `<section class="po-panel po-payment-panel"><h4>${order.plan === 'once' ? '全款' : '本期付款'}<small>${owed.length ? `欠费 ${owed.length} 期 · 合计 ${money(owed.reduce((s, i) => s + i.dueCents, 0))}` : isSettled(order) ? '已付清' : '暂无欠费'}</small></h4>
          <ul class="po-periods">${periodRow(order, item)}</ul>
          <b class="po-label">本期记录</b>${logList(order.logs.filter(l => l.period === item.no))}</section>
        ${depositPaymentPanel(order)}
        ${order.installments.length > 1 ? `<button type="button" class="po-button is-block po-history-entry po-payment-history-entry" data-po-sheet="payment-history">${icon('history')}历史记录<small>全部 ${order.installments.length} 期付款与渠道</small></button>` : ''}
        <section class="po-panel po-payment-panel po-refund-panel"><h4>项目款收退款<small>已收 ${money(paidCents(order))} · 已退 ${money(orderRefunded)} · 可退 ${money(orderRefundable)}</small></h4>
          ${logList(order.logs.filter(l => l.kind === 'refund' && refundCategory(l) === 'order'))}
          ${orderRefundable ? '<button type="button" class="po-button is-block" data-po-sheet="refund">办理退款</button>' : `<p class="po-note">${paidCents(order) ? '项目款已全额退款。' : '项目分期或全款没有实际付款，不能办理退款。'}</p>`}</section>`;
    }
    // 付款详情既可独立查看，也直接展示在订单详情中。
    function paymentPage() {
      const order = orderById(state, view.id);
      if (!order) { view = { name: 'list' }; return listPage(); }
      return detailShell('付款详情', order, paymentDetailsHTML(order), `data-po-detail-more="${esc(order.id)}"`);
    }
    // 订单详情：订单摘要、当前事项与完整付款记录；服务安排统一在服务跟进详情。
    function orderPage() {
      const order = orderById(state, view.id);
      if (!order) { view = { name: 'list' }; return listPage(); }
      const owed = owedPeriods(order, today()), task = currentTask(order, today());
      const notePanel = order.note?.trim() ? `<section class="po-panel po-order-note-panel" aria-label="订单备注"><h4>备注</h4><p class="po-order-note-content">${esc(order.note)}</p></section>` : '';
      const body = `${notePanel}<section class="po-panel"><h4>当前事项<small>${esc(REVIEW[order.review.status])}</small></h4>
          <p class="po-current">${tag(taskTitle(order, task), taskTone(task))}${order.newCustomer ? tag('新客单', 'is-info') : ''}</p>
          ${order.review.status === 'pending' ? `<button type="button" class="po-button is-primary is-block" data-po-review="${esc(order.id)}">审核订单</button>` : ''}
          ${order.review.status === 'rejected' ? `<p class="po-warning">未通过原因：${esc(order.review.reason)}</p>` : ''}</section>
        ${paymentDetailsHTML(order)}`;
      return detailShell('订单详情', order, body, `data-po-detail-more="${esc(order.id)}"`);
    }

    // —— 弹窗 ——
    const radios = (name, field, items, checked) => `<div class="po-choices" role="radiogroup">${items.map(([value, label]) => `<label><input type="radio" name="${name}" data-po-field="${field}" value="${esc(value)}" ${String(value) === String(checked) ? 'checked' : ''}><span>${esc(label)}</span></label>`).join('')}</div>`;
    const reviewChecks = order => `<section class="po-checks"><b>本次审核要点</b><p>${icon('circle-check')}客户：${esc(order.customer.name)} ${esc(maskPhone(order.customer.phone))} · ${esc(memberLevel(order.customer))}${order.newCustomer ? ' · 新客单' : ''}</p><p>${icon('circle-check')}项目：${esc(order.project)}（${esc(order.projectType)}）</p><p>${icon('circle-check')}接单店员：${esc(order.clerk)}</p><p>${icon('circle-check')}${DOWN_PAYMENT[order.downPayment]}${order.deposit?.amountCents ? ` · 定金 ${money(order.deposit.amountCents)}` : ''} · ${PLAN[order.plan]}${order.plan === 'installment' ? ` ${order.installments.length} 期` : ''} · 订单金额 ${money(order.totalCents)}</p>${order.gifts?.length ? `<p>${icon('circle-check')}赠品付款金额：${order.gifts.map(gift => `${esc(gift.name)} ${money(gift.amountCents || 0)}`).join('、')}</p>` : ''}</section>`;
    const reviewReasonField = '<label class="po-field"><span>未通过原因<small>不通过时必填，2—30 个字</small></span><textarea data-po-field="reason" maxlength="30" rows="2" placeholder="请填写具体原因"></textarea></label>';
    const reviewBody = order => reviewChecks(order) + reviewReasonField;
    const cancel = '<button type="button" class="po-button" data-po-sheet-close>取消</button>';
    const closeOnly = '<button type="button" class="po-button is-block" data-po-sheet-close>关闭</button>';
    const navItem = (attr, iconName, name, hint) => `<button type="button" ${attr}><span class="c-blue">${icon(iconName)}</span><div><b>${name}</b><small>${hint}</small></div>${icon('chevron-right')}</button>`;
    const memberMenu = order => navItem('data-po-sheet="profile"', 'contact-round', '修改会员资料', '修改姓名、手机号和会员门店') + navItem('data-po-sheet="status"', 'user-round-cog', '会员状态转换', '修改号码状态及会员归属');
    function sheetHTML() {
      const wheelDialog = dateWheelDialogHTML() + '<dialog class="po-service-gap-confirm-dialog" data-po-service-gap-confirm-dialog aria-labelledby="po-service-gap-confirm-title"><section class="po-dialog-card is-warning"><h3 id="po-service-gap-confirm-title">服务间隔较长</h3><p data-po-service-gap-confirm-message></p><p>取消后可继续修改日期；确认后才会应用当前设置。</p><footer><button type="button" class="po-button" data-po-service-gap-confirm-cancel>取消</button><button type="button" class="po-button is-primary" data-po-service-gap-confirm-accept>确认</button></footer></section></dialog>';
      if (!sheet) return wheelDialog;
      const order = sheet.orderId ? orderById(state, sheet.orderId) : orderById(state, view.id);
      let title = '', subtitle = order ? `${order.customer.name} · ${order.project}` : '', body = '', submit = '', kind = 'sheet', popup = '';
      if (sheet.type === 'menu') {
        kind = 'query-menu'; title = '专业查询'; subtitle = '项目订单审核 · 按维度快速进入';
        const descriptions = { reviewer: '处理项目订单审核的人', service: '本次项目服务人员', level: '各等级项目订单', zombie: `${filterQueryOrders(state.orders, {}, 'zombie').length} 条示例订单`, time: '按下单日期定位' };
        const tiles = ['reviewer', 'service', 'level', 'zombie', 'time'].map(mode => `<button type="button" data-po-query-mode="${mode}"><span>${icon(QUERY_MODES[mode].icon)}</span><div><b>${QUERY_MODES[mode].title}</b><small>${descriptions[mode]}</small></div></button>`).join('');
        body = `<button type="button" class="mss-fq-nav-feature" data-po-query-mode="advanced"><span>${icon(QUERY_MODES.advanced.icon)}</span><div><b>高级组合查询</b><small>会员条件＋审核人＋服务人员，自由组合</small></div>${icon('chevron-right')}</button><h4 class="mss-fq-nav-heading">专属查询页面</h4><div class="mss-fq-nav-grid">${tiles}</div><p class="mss-fq-nav-note">各入口进入独立查询页，可继续增加条件缩小范围。</p>`;
      }
      if (sheet.type === 'query-filter') {
        kind = 'query-filter';
        const mode = QUERY_MODES[sheet.mode] ? sheet.mode : 'advanced', config = QUERY_MODES[mode];
        const extras = QUERY_FIELDS.filter(field => !config.primary.includes(field));
        title = '组合筛选'; subtitle = `${config.title} · 每个条件均可跳过`;
        body = `<p class="mss-fq-filter-rule">每个条件均可多选：同组匹配任意一项，不同条件同时满足。</p>${extras.map(field => queryGroupHTML(mode, field, sheet.draftFilters, true)).join('') || '<p class="po-note">本页主要查询条件均已显示在页面中。</p>'}<button type="button" class="po-link" data-po-query-filter-clear>清空其他条件</button>`;
        submit = cancel + '<button type="button" class="po-button is-primary" data-po-query-filter-apply>确认并返回列表</button>';
      }
      if (sheet.type === 'review' && order) {
        const intent = ['approve', 'reject'].includes(sheet.intent) ? sheet.intent : 'both';
        title = intent === 'reject' ? '拒绝项目订单' : '审核项目订单';
        body = intent === 'approve' ? reviewChecks(order) : reviewBody(order);
        const first=order.installments[0];
        if(intent==='approve' && first?.status==='paid' && !refundedCents(order,'order')){
          const hint=globalThis.ActivityTools?.reminder('project',first.paidCents/100,order.staffReferral);
          if(hint)body=`<p data-purchase-note>${esc(hint)}</p>`+body;
        }
        if (intent === 'reject') submit = cancel + '<button type="button" class="po-button is-danger" data-po-reject>确认未通过</button>';
        else if (intent === 'approve') submit = cancel + '<button type="button" class="po-button is-primary" data-po-approve>确认通过</button>';
        else submit = '<button type="button" class="po-button" data-po-reject>不通过</button><button type="button" class="po-button is-primary" data-po-approve>审核通过</button>';
      }
      if (sheet.type === 'confirm-service' && order) {
        const service = order.services.find(s => s.no === sheet.no);
        const overdue = order.installments.filter(item => installmentState(item, today()) === 'overdue');
        const overdueTotal = overdue.reduce((sum, item) => sum + item.dueCents, 0);
        const overdueNotice = overdue.length
          ? `<div class="po-warning po-service-overdue-warning" role="alert"><b>会员存在逾期欠费，请确认是否仍要通过本次服务</b><p>${overdue.map(item => `第 ${item.no} 期 ${money(item.dueCents)}`).join('、')} · 合计 ${money(overdueTotal)}</p><button type="button" class="po-service-payment-history-link" data-po-sheet="payment-history">${order.plan === 'installment' ? '查看分期付款记录' : '查看付款记录'}</button></div>`
          : '';
        title = `第 ${sheet.no} 次服务 · 服务确认`;
        body = `${facts([['标准服务时间', `${windowText(service)} ${timingTag(order, service)}`], ['本次服务人员', `<b>${esc(service.staff)}</b>`]])}${overdueNotice}<p class="po-note">确认后本次服务记为已完成并计算提成。服务人员有误请先从服务右侧「···」更换。</p>`;
        submit = cancel + `<button type="button" class="po-button is-primary" data-po-verify="${sheet.no}">${overdue.length ? '仍要服务确认' : '服务确认'}</button>`;
      }
      if (sheet.type === 'pay' && order) {
        const item = order.installments.find(i => i.no === sheet.period) || currentPeriod(order);
        title = `${periodName(order, item)}款 · 处理付款`;
        body = facts([[order.plan === 'once' ? '付款' : '期次', order.plan === 'once' ? `全款 · 下单日 ${esc(item.start)}` : `第 ${item.no} 期 · ${esc(item.start)} 至 ${esc(item.end)}`], ['应收', money(item.dueCents)], ['实收', money(item.status === 'paid' ? item.paidCents : 0)], ['付款状态', item.status === 'paid' ? `已付款 · ${channelName(item.channel)}` : INSTALLMENT[installmentState(item, today())]]]);
        if (item.status === 'paid') { body += '<p class="po-note">该期已付款，已计入实收。</p>'; submit = closeOnly; }
        else {
          body += `<p class="po-note">线下付款需上传付款截图，并填写收款说明。确认后按本期应收全额记为已付款。</p>${radios('po-pay-channel', 'channel', [['offline', '线下付款']], item.channel === 'offline' ? 'offline' : '')}<p class="po-demo">演示：<button type="button" class="po-link" data-po-online-ok="${item.no}">模拟小程序支付成功</button><button type="button" class="po-link" data-po-online-fail="${item.no}">模拟支付失败</button></p>`;
          submit = cancel + `<button type="button" class="po-button is-primary" data-po-offline-confirm="${item.no}">填写线下付款凭证</button>`;
        }
      }
      if (sheet.type === 'offline-settlement' && order) {
        const item = order.installments.find(i => i.no === sheet.period);
        if (!item) return '';
        const preview = paymentProofDraft
          ? `<div class="po-proof-preview"><img src="${esc(paymentProofDraft.dataUrl)}" alt="付款截图预览"><div><b>${esc(paymentProofDraft.name)}</b><small>截图已压缩保存在本机演示数据中</small></div></div>`
          : '<p class="po-proof-empty">尚未添加付款截图。请上传清晰的付款凭证。</p>';
        if (sheet.confirming) {
          popup = `<div class="po-dialog-layer" data-po-popup="offline-receipt"><button type="button" class="po-dialog-shade" data-po-offline-settlement-back aria-label="返回修改付款信息"></button><section class="po-dialog-card" role="alertdialog" aria-modal="true" aria-labelledby="po-offline-confirm-title"><h3 id="po-offline-confirm-title">${sheet.supplement ? '请确认补交款' : '请确认收款'}</h3><p class="po-dialog-amount">请确认已收到 <strong>${money(item.dueCents)}</strong></p><p>确认后，第 ${item.no} 期将${sheet.supplement ? '按逾期线下补交' : '按线下已付款'}记录。若尚未实际收到这笔款项，请返回核对。</p><footer><button type="button" class="po-button" data-po-offline-settlement-back>返回修改</button><button type="button" class="po-button is-primary" data-po-offline-settlement-finalize>${sheet.supplement ? '确认补交' : '确认收款'} ${money(item.dueCents)}</button></footer></section></div>`;
        }
        title = sheet.supplement ? `第 ${item.no} 期 · 逾期线下补交确认` : `第 ${item.no} 期 · 线下结算已付款确认`;
        body = `${facts([['期次', periodName(order, item)], ['本期应收', money(item.dueCents)], ['经办人', esc(actor())]])}<p class="po-settlement-reminder">请确认款项已经实际收到。提交后，本期将按 <b>${money(item.dueCents)}</b> 记为线下已付款。</p><label class="po-proof-picker"><span><b>付款截图</b><small>必填 · JPG、PNG 或 WebP，最多 5 MB</small></span><strong>选择图片<input type="file" accept="image/jpeg,image/png,image/webp" data-po-payment-proof-upload aria-label="上传付款截图"></strong></label>${preview}<label class="po-field"><span>线下收款说明<small>必填 · 5—200 字</small></span><textarea data-po-field="paymentDescription" maxlength="200" rows="3" placeholder="例如：客户以现金付款，我已收取并交付给店家。">${esc(paymentDescriptionDraft)}</textarea></label>`;
        submit = sheet.confirming ? '' : cancel + `<button type="button" class="po-button is-primary" data-po-offline-settlement-save>${sheet.supplement ? '确认已补交' : '确认已收款'}</button>`;
      }
      if (sheet.type === 'payment-proof-preview' && order) {
        const item = order.installments.find(i => Number(i.no) === Number(sheet.period)), proof = item?.paymentProof;
        if (!item || !proof) return '';
        title = '付款截图与收款说明';
        body = `${facts([['期次', periodName(order, item)], ['付款方式', '线下付款'], ['实收金额', money(item.paidCents)], ['经办人', esc(item.confirmedBy || '未记录')]])}<p class="po-proof-description">${esc(proof.description || '未填写收款说明')}</p><img class="po-proof-large" src="${esc(proof.dataUrl)}" alt="${esc(proof.name || '付款截图')}"><small class="po-proof-filename">${esc(proof.name || '付款截图')} · ${timeText(proof.uploadedAt || item.paidAt)}</small>`;
        submit = closeOnly;
      }
      if (sheet.type === 'supplement-confirm' && order) {
        const item = order.installments.find(i => i.no === sheet.period);
        title = `第 ${sheet.period} 期 · 登记补交`;
        body = `${facts([['期次', periodName(order, item)], ['逾期应收', money(item.dueCents)], ['当前状态', '逾期未付']])}<p class="po-note">是否确认本期已补交？登记后将计入实收，并记录付款方式、补交时间和当前经办人。</p>`;
        submit = cancel + '<button type="button" class="po-button is-primary" data-po-supplement-start>更改</button>';
      }
      if (sheet.type === 'supplement' && order) {
        const item = order.installments.find(i => i.no === sheet.period);
        title = `第 ${sheet.period} 期 · 补交方式`;
        body = `${facts([['补交金额', money(item.dueCents)], ['经办人', esc(actor())]])}<b class="po-label">选择付款方式</b>${radios('po-supplement-channel', 'supplementChannel', [['online', '线上付款'], ['offline', '线下付款']], 'offline')}<p class="po-note">一般为线下补交，默认选中线下付款；如实际为线上补交，可切换方式。</p>`;
        submit = cancel + '<button type="button" class="po-button is-primary" data-po-supplement-save>保存补交</button>';
      }
      if (sheet.type === 'payment-change-history' && order) {
        const changes = order.logs.filter(record => record.supplement || record.offlineSettlement || (record.kind === 'adjust' && /期(?:应收|到期日)/.test(record.text || '')));
        const unpaid = order.installments.filter(item => item.status !== 'paid');
        const canAdjustAmount = unpaid.length > 1;
        const toolbar = order.plan === 'installment' && unpaid.length
          ? `<div class="po-change-toolbar" aria-label="付款修改入口">${canAdjustAmount ? `<button type="button" class="po-button" data-po-sheet="amount">${icon('badge-japanese-yen')}<span>修改分期金额</span></button>` : ''}<button type="button" class="po-button" data-po-sheet="schedule">${icon('calendar-clock')}<span>调整付款时间</span></button></div>`
          : '';
        const periods = order.plan === 'installment'
          ? `<b class="po-label">付款期次<small>逾期期次可点击「修改」登记补交；到期日统一在上方调整</small></b><ul class="po-periods po-change-periods">${order.installments.map(item => periodRow(order, item, false)).join('')}</ul>`
          : '';
        title = '付款更改记录'; subtitle = `${order.customer.name} · ${order.project}`;
        body = `${toolbar}${periods}<b class="po-label">更改记录</b>${changes.length ? logList(changes, '更改人') : '<p class="po-note">暂无线下结算、逾期补交或分期调整记录。</p>'}`;
        submit = closeOnly;
      }
      if (sheet.type === 'payment-history' && order) {
        const unpaid = order.installments.filter(item => item.status !== 'paid');
        const toolbar = order.plan === 'installment' && unpaid.length
          ? `<div class="po-change-toolbar" aria-label="付款历史调整入口">${unpaid.length > 1 ? `<button type="button" class="po-button" data-po-sheet="amount">${icon('badge-japanese-yen')}<span>修改分期金额</span></button>` : ''}<button type="button" class="po-button" data-po-sheet="schedule">${icon('calendar-clock')}<span>调整付款时间</span></button></div>`
          : '';
        title = '付款历史记录'; subtitle = `${order.customer.name} · ${order.project} · 共 ${order.installments.length} 期`;
        body = `${toolbar}<ul class="po-periods">${order.installments.map(i => periodRow(order, i, false)).join('')}</ul>`; submit = closeOnly;
      }
      if (sheet.type === 'service-time-history' && order) {
        const service = order.services.find(item => Number(item.no) === Number(sheet.no));
        if (!service) return '';
        const changes = order.logs.filter(record => record.kind === 'service' && Number(record.service) === Number(service.no) && record.changeType === 'schedule');
        const toolbar = order.review.status === 'approved'
          ? `<div class="po-change-toolbar" aria-label="服务时间修改入口"><button type="button" class="po-button" data-po-sheet="service-schedule" data-po-no="${service.no}">${icon('calendar-clock')}<span>调整服务时间</span></button></div>`
          : '';
        const scheduleRows = order.services.map(item => {
          const invalid = serviceNotPerformed(order, item, today());
          const status = invalid ? '服务失效' : SERVICE[item.status] || '未记录';
          const statusTone = invalid ? 'is-danger' : item.status === 'verified' ? 'is-ok' : item.status === 'awaiting-merchant' ? 'is-warn' : 'is-muted';
          const staff = item.staff || servicePersonLabel(order, item);
          return `<li class="po-service po-history-schedule-item${Number(item.no) === Number(service.no) ? ' is-current' : ''}"><header><b>第 ${item.no} 次服务</b>${tag(status, statusTone)}</header><p class="po-history-schedule-date"><span>服务时间</span><strong>${windowText(item)}</strong></p><p class="po-history-schedule-staff"><span>服务人员</span><strong>${esc(staff)}</strong></p></li>`;
        }).join('');
        const schedule = `<b class="po-label po-history-schedule-title">服务安排<small>${order.services.length} 次</small></b><ul class="po-services po-history-schedule-list" aria-label="服务安排，共 ${order.services.length} 次">${scheduleRows}</ul>`;
        title = '服务时间更改记录'; subtitle = `第 ${service.no} 次服务 · ${order.project}`;
        body = `${toolbar}${schedule}<b class="po-label">更改记录</b>${changes.length ? logList(changes, '更改人') : '<p class="po-note">本次服务暂无时间更改记录。</p>'}`;
        submit = closeOnly;
      }
      if (sheet.type === 'service-history' && order) {
        const earlier = order.services.filter(s => s.no < sheet.no);
        title = '服务历史记录';
        const earlierRows = earlier.map(s => {
          const timing = serviceTiming(order, s, today());
          const statusTag = serviceNotPerformed(order, s, today()) ? tag('服务失效', 'is-danger') : timing === 'expired' ? tag('已过期', 'is-muted') : tag(SERVICE[s.status], s.status === 'verified' ? 'is-ok' : 'is-muted');
          const scheduleChanges = order.logs.filter(record => record.kind === 'service' && Number(record.service) === Number(s.no) && record.changeType === 'schedule');
          const scheduleHistory = scheduleChanges.length ? `<ul class="po-service-audit-list">${scheduleChanges.slice().reverse().map(record => `<li><b>${esc(record.text)}</b><small>更改人：${esc(record.actor || '未记录')} · 时间：${timeText(record.at)}</small></li>`).join('')}</ul>` : '';
          return `<li class="po-service"><header><b>第 ${s.no} 次服务</b>${statusTag}</header><p><b>服务时间：</b>${windowText(s)}${s.staff ? ` · 服务人员 ${esc(s.staff)}` : ''}${s.customerConfirmedAt ? ` · ${esc(s.confirmChannel)}确认 ${timeText(s.customerConfirmedAt)}` : ''}${s.verifiedAt ? ` · ${esc(s.verifiedBy)} 服务确认` : ''}</p>${timing === 'overtime' ? tag('已超时', 'is-danger') : ''}${scheduleHistory}<div class="po-service-history-actions"><button type="button" class="po-service-time-edit" data-po-service-time-edit="${esc(order.id)}" data-po-no="${s.no}" aria-label="调整第 ${s.no} 次服务时间">${icon('calendar-clock')}<span>调整时间</span></button></div></li>`;
        }).join('');
        body = earlier.length ? `<ul class="po-services">${earlierRows}</ul>` : '<p class="po-note">这是第 1 次服务，暂无以前的服务记录。</p>';
        submit = closeOnly;
      }
      if (sheet.type === 'service-more' && order) {
        kind = 'drawer';
        const service = order.services.find(s => s.no === sheet.no), invalid = serviceNotPerformed(order, service, today());
        title = `第 ${sheet.no} 次服务 · ${invalid ? '服务失效' : service.staff || '待客户选择'}`; subtitle = `${order.customer.name} · ${order.project}`;
        body = `<nav class="mss-freegift-action-nav po-more-nav" aria-label="服务更多操作">${navItem(!invalid && service.status === 'awaiting-merchant' ? `data-po-sheet="staff" data-po-no="${sheet.no}"` : `data-po-sheet="staff-none" data-po-no="${sheet.no}"`, 'user-round-check', '更换服务人员', invalid ? '该服务已失效，不能更换服务人员' : service.status === 'awaiting-merchant' ? `更正第 ${sheet.no} 次服务人员并保留原人员` : '客户确认后、服务确认前可更换')}${navItem(`data-po-sheet="staff-history" data-po-no="${sheet.no}"`, 'history', '服务人员更改记录', '查看更改前人员、操作人和时间')}${navItem(`data-po-sheet="service-time-history" data-po-no="${sheet.no}"`, 'calendar-clock', '服务时间更改记录', '查看并调整本次服务时间')}${navItem(`data-po-sheet="service-history" data-po-no="${sheet.no}"`, 'archive', '服务历史记录', '查看本次之前的服务')}${memberMenu(order)}</nav>`;
      }
      if (sheet.type === 'more' && order) {
        kind = 'drawer';
        const task = currentTask(order, today()), awaiting = order.services.find(s => s.status === 'awaiting-merchant' && !serviceNotPerformed(order, s, today()));
        title = `${order.customer.name} · ${taskTitle(order, task)}`; subtitle = `${maskPhone(order.customer.phone)} · ${order.project}`;
        body = `<nav class="mss-freegift-action-nav po-more-nav" aria-label="订单更多操作">${memberMenu(order)}${navItem(awaiting ? `data-po-sheet="staff" data-po-no="${awaiting.no}"` : 'data-po-sheet="staff-none"', 'user-round-check', '更改服务人员', awaiting ? `更正第 ${awaiting.no} 次服务人员并保留原人员` : '当前没有待服务确认的服务')}${navItem('data-po-sheet="staff-history"', 'history', '服务人员更改记录', '查看更改前人员、操作人和时间')}${navItem('data-po-sheet="payment-change-history"', 'clipboard-clock', '付款更改记录', '查看并修改逾期补交、分期金额与时间')}${navItem('data-po-sheet="note"', 'pencil', '备注', order.note?.trim() ? '已填写，点击查看或修改' : '填写订单补充说明')}</nav>`;
      }
      if (sheet.type === 'detail-more' && order) {
        kind = 'drawer';
        title = `${order.customer.name} · 付款`; subtitle = `${order.project} · ${order.plan === 'once' ? '一次性付款' : `分期 ${order.installments.length} 期`}`;
        body = `<nav class="mss-freegift-action-nav po-more-nav" aria-label="付款更多操作">${order.plan === 'installment' ? navItem('data-po-sheet="amount"', 'badge-japanese-yen', '修改分期金额', '只改未付款期，订单总额不变') + navItem('data-po-sheet="schedule"', 'calendar-clock', '调整分期时间', '只改未付款期，其后期次顺延') : ''}${refundableCents(order) ? navItem('data-po-sheet="refund"', 'undo-2', '办理退款', `可退 ${money(refundableCents(order))}`) : ''}</nav>${order.plan === 'once' ? '<p class="po-note">一次性付款订单没有分期调整。</p>' : ''}`;
      }
      if ((sheet.type === 'amount' || sheet.type === 'schedule') && order) {
        const amount = sheet.type === 'amount', pick = sheet.pick || sheet.no || nextUnpaid(order)?.no || 1, item = order.installments.find(i => i.no === pick), paid = item.status === 'paid';
        title = amount ? '修改分期金额' : '调整分期时间'; subtitle = `${order.customer.name} · ${order.project} · 共 ${order.installments.length} 期`;
        const otherUnpaid = order.installments.filter(i => i.no !== item.no && i.status !== 'paid');
        const laterUnpaid = order.installments.filter(i => i.no > item.no && i.status !== 'paid');
        const serviceDeadline = lastServiceStart(order);
        const dateAdjustmentNote = serviceDeadline
          ? laterUnpaid.length ? `最后一次服务开始日为 ${serviceDeadline}；调整后其余 ${laterUnpaid.length} 期未付款期次会按剩余时间均匀分布至该日。时间过近无法安排时会提示迁移。` : `未付尾款应与最后一次服务开始日保持一致，当前为 ${serviceDeadline}。`
          : laterUnpaid.length ? `其后 ${laterUnpaid.length} 期未付款期次按剩余时间均匀分布。` : '没有其后未付款期次需要顺延。';
        const editor = paid ? `<p class="po-note">第 ${item.no} 期已付款（${channelName(item.channel)}），不能修改${amount ? '金额，如需调整请办理退款' : '时间'}。</p>`
          : amount ? `<label class="po-field po-edit-field"><span>第 ${item.no} 期新应收（元）<small>原 ${money(item.dueCents)}</small></span><input type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" data-po-field="newAmount" data-po-amount-input="${item.no}" value="${yuan(item.dueCents)}" aria-label="第 ${item.no} 期新应收金额"></label><p class="po-preview" data-po-amount-preview>${otherUnpaid.length ? `订单总额不变；修改后，其余未付款期次（${otherUnpaid.map(i => `第 ${i.no} 期`).join('、')}）将自动平均分摊。` : '这是最后一期未付款，订单总额不变时不能单独修改。'}</p>`
          : `<label class="po-field po-edit-field"><span>第 ${item.no} 期新到期日<small>原 ${item.end}</small></span>${dateWheelInput(`第 ${item.no} 期新到期日`, item.end, `data-po-field="newDate" min="${item.start}"`)}</label><p class="po-preview">${dateAdjustmentNote}</p>`;
        body = `<b class="po-label">选择期次</b><div class="po-period-pick" role="radiogroup">${order.installments.map(i => {
          const state = installmentState(i, today());
          const range = order.plan === 'once' ? `下单日 ${esc(i.start)}` : `${esc(i.start)} 至 ${esc(i.end)}`;
          return `<label><input type="radio" name="po-pick" data-po-pick="${i.no}" ${i.no === pick ? 'checked' : ''}><span class="po-period-option"><span class="po-period-option-main"><b>第 ${i.no} 期</b><small>${range}</small></span><span class="po-period-option-meta"><strong data-po-period-amount="${i.no}">${money(i.dueCents)}</strong><em class="is-${state}">${esc(INSTALLMENT[state])}</em></span></span></label>`;
        }).join('')}</div>${editor}`;
        submit = cancel + `<button type="button" class="po-button is-primary" ${paid || (amount && !otherUnpaid.length) ? 'disabled aria-disabled="true"' : ''} data-po-${amount ? 'amount' : 'date'}-save="${item.no}">保存修改</button>`;
      }
      if (sheet.type === 'service-time' && order) {
        const service = order.services.find(item => item.no === sheet.no);
        title = `第 ${sheet.no} 次服务 · 修改服务时间`;
        const historyNote = service.status === 'invalid'
          ? '修改服务日期后，本次服务会恢复为待客户确认；后续服务按各自周期和时长联动调整。'
          : service.status === 'verified'
            ? '仅调整服务安排，不会改写已完成的服务确认记录；后续服务按各自周期和时长联动调整。'
            : '后续服务按各自周期和时长联动调整，可能提前或顺延。';
        body = `${facts([['当前服务时间', windowText(service)], ['服务状态', esc(SERVICE[service.status] || '未记录')]])}<label class="po-field"><span>服务时间范围</span>${dateRangeWheelControl('服务时间范围', service.windowStart, service.windowEnd, 'serviceStart', 'serviceEnd', serviceWindowBounds(order, service.no), nextServiceStart(order, service.no))}</label><p class="po-note">${historyNote}${tailNotice(order)}</p>`;
        submit = cancel + '<button type="button" class="po-button is-primary" data-po-service-time-save>保存修改</button>';
      }
      if (sheet.type === 'service-schedule' && order) {
        const pick = Number(sheet.no) || order.services[0]?.no || 1;
        const schedulePreview = serviceScheduleDraft?.orderId === order.id ? serviceScheduleDraft : null;
        const displayServices = schedulePreview?.services || order.services;
        const displayOrder = schedulePreview ? { ...order, services: displayServices } : order;
        const service = displayServices.find(item => item.no === pick) || displayServices[0];
        if (!service) return '';
        title = '调整服务记录';
        const historyNote = service.status === 'invalid'
          ? '修改服务日期后，失效服务会恢复为待客户确认；保存前先预览排期，后续服务按各自周期和时长重排。'
          : service.status === 'verified'
            ? '仅调整服务安排，不会改写已完成的服务确认记录；后续服务按各自周期和时长重排，点击保存后生效。'
            : '日期变更会即时预览；后续服务按各自周期和时长联动调整，点击保存修改后生效。';
        body = `<b class="po-label">选择服务</b><div class="po-period-pick po-service-pick" role="radiogroup">${displayServices.map(item => `<label><input type="radio" name="po-service-pick" data-po-pick-service="${item.no}" ${item.no === service.no ? 'checked' : ''}><span class="po-service-pick-content"><span class="po-service-pick-heading"><b>第 ${item.no} 次服务</b><em class="po-service-pick-interval">${serviceIntervalText(item)}</em></span><small class="po-service-pick-meta">${windowText(item)} · ${esc(serviceNotPerformed(displayOrder, item, today()) ? '服务失效' : SERVICE[item.status])}</small></span></label>`).join('')}</div>${facts([['当前服务时间', windowText(service)], ['服务状态', esc(SERVICE[service.status] || '未记录')]])}<label class="po-field"><span>服务时间范围</span>${dateRangeWheelControl('服务时间范围', service.windowStart, service.windowEnd, 'serviceStart', 'serviceEnd', serviceWindowBounds(displayOrder, service.no), nextServiceStart(displayOrder, service.no))}</label><p class="po-note">${historyNote}${tailNotice(displayOrder)}</p>`;
        submit = cancel + `<button type="button" class="po-button is-primary" data-po-service-time-save="${service.no}">保存修改</button>`;
      }
      if (sheet.type === 'staff' && order) {
        const service = order.services.find(s => s.no === sheet.no);
        title = `更换第 ${sheet.no} 次服务人员`;
        body = `<p class="po-note">客户所选：${esc(service?.customerStaff || '')}　当前：${esc(service?.staff || '')}。更换后保留原人员和操作记录。</p>${radios('po-staff', 'staff', state.staff.map(n => [n, n]), service?.staff)}`;
        submit = cancel + '<button type="button" class="po-button is-primary" data-po-staff-save>确认更换</button>';
      }
      if (sheet.type === 'staff-none' && order) {
        const service = sheet.no ? order.services.find(item => item.no === sheet.no) : null;
        title = '更换服务人员';
        body = service && serviceNotPerformed(order, service, today()) ? '<p class="po-note">该服务已失效，无法更换服务人员。</p>' : '<p class="po-note">客户确认服务后、商户服务确认前，才能更换本次服务人员。</p>';
        submit = closeOnly;
      }
      if (sheet.type === 'staff-history' && order) {
        const staffRows = order.services.filter(s => !sheet.no || s.no === sheet.no).flatMap(s => (s.staffHistory || []).map(h => `<li><span class="po-log-kind is-service">人员</span><div><b>第 ${s.no} 次服务人员由 ${esc(h.from)} 更正为 ${esc(h.to)}</b><small>更改人：${esc(h.actor || '未记录')} · 时间：${timeText(h.at)}</small></div></li>`));
        const unpaid = order.plan === 'installment' ? order.installments.filter(item => item.status !== 'paid') : [];
        const paymentRows = unpaid.map(item => periodRow(order, item, false)).join('');
        const canAdjustAmount = unpaid.length > 1;
        const paymentActions = unpaid.length
          ? `<div class="po-change-toolbar" aria-label="付款调整入口">${canAdjustAmount ? `<button type="button" class="po-button" data-po-sheet="amount">${icon('badge-japanese-yen')}<span>修改分期金额</span></button>` : ''}<button type="button" class="po-button" data-po-sheet="schedule">${icon('calendar-clock')}<span>调整付款时间</span></button></div>`
          : '';
        const paymentPanel = order.plan === 'installment'
          ? `${paymentActions}<b class="po-label">剩余付款时间<small>剩余 ${unpaid.length} 期</small></b>${unpaid.length ? `<ul class="po-periods po-change-periods">${paymentRows}</ul><p class="po-note">修改金额不改变订单总额；调整一期付款时间后，其后未付款期次会自动顺延。</p>` : '<p class="po-note">暂无剩余未付款期次。</p>'}`
          : '<b class="po-label">付款时间</b><p class="po-note">一次性付款订单没有剩余分期期次。</p>';
        title = '服务人员更改记录';
        body = `<b class="po-label">人员更改记录</b>${staffRows.length ? `<ul class="po-logs po-staff-change-records">${staffRows.join('')}</ul>` : '<p class="po-note">暂无服务人员更改记录。</p>'}${paymentPanel}`;
        submit = closeOnly;
      }
      if (sheet.type === 'note' && order) {
        title = '订单备注'; subtitle = `${order.customer.name} · ${order.project}`;
        body = `<label class="po-field"><span>备注内容<small>最多 300 字</small></span><textarea data-po-field="note" maxlength="300" rows="4" aria-label="订单备注内容" placeholder="填写本单的补充说明">${esc(order.note || '')}</textarea></label>`;
        submit = cancel + '<button type="button" class="po-button is-primary" data-po-note-save>保存备注</button>';
      }
      if(sheet.type==='level'&&order){
        title='修改会员等级';
        body=radios('order-level','level',['普通会员','初级会员','一级会员','二级会员','三级会员','四级会员','五级会员'].map(x=>[x,x]),order.customer.level||'普通会员');
        submit=cancel+'<button type="button" class="po-button is-primary" data-po-level-save>确认修改</button>';
      }
      if (sheet.type === 'profile' && order) {
        title = '修改会员资料';
        body = `<label class="po-field"><span>姓名</span><input type="text" maxlength="12" data-po-field="name" value="${esc(order.customer.name)}"></label><label class="po-field"><span>手机号</span><input type="tel" maxlength="11" inputmode="numeric" data-po-field="phone" value="${esc(order.customer.phone)}"></label><b class="po-label">会员门店</b>${radios('po-store', 'store', MEMBER_STORES.map(s => [s, s]), order.customer.store)}<p class="po-note">会员等级：${esc(memberLevel(order.customer))}（按会员系统真实等级显示）。</p>`;
        submit = cancel + '<button type="button" class="po-button is-primary" data-po-profile-save>保存资料</button>';
      }
      if (sheet.type === 'status' && order) {
        title = '会员状态转换';
        body = `<b class="po-label">号码状态</b>${radios('po-phone-status', 'phoneStatus', PHONE_STATUSES.map(s => [s, s]), order.customer.phoneStatus || '正常')}<b class="po-label">会员归属</b>${radios('po-locality', 'locality', LOCALITIES.map(s => [s, s]), order.customer.locality || '本地会员')}`;
        submit = cancel + '<button type="button" class="po-button is-primary" data-po-status-save>保存状态</button>';
      }
      if (sheet.type === 'simulate' && order) {
        title = `模拟客户确认第 ${sheet.no} 次服务`;
        body = `<p class="po-note">演示客户在自己的用户端或刷脸机确认服务，并从名单中选择服务人员。确认渠道记入本次服务记录。</p><b class="po-label">确认渠道</b>${radios('po-channel', 'confirmChannel', CONFIRM_CHANNELS.map(c => [c, c]), CONFIRM_CHANNELS[0])}<b class="po-label">本次服务人员</b>${radios('po-sim-staff', 'simStaff', state.staff.map(n => [n, n]), state.staff[0])}`;
        submit = cancel + '<button type="button" class="po-button is-primary" data-po-simulate-save>客户确认</button>';
      }
      if (sheet.type === 'refund' && order) {
        const available = refundableCents(order, 'order');
        title = '办理退款';
        body = `<p class="po-note">项目分期或全款已收 ${money(paidCents(order))}，已退 ${money(refundedCents(order, 'order'))}，最多可退 ${money(available)}。可部分退款；退款不自动取消剩余服务和已计提成。</p><label class="po-field"><span>退款金额（元）</span><input type="text" inputmode="decimal" data-po-field="amount" value="${yuan(available)}"></label><label class="po-field"><span>退款原因<small>2—30 个字</small></span><textarea data-po-field="reason" maxlength="30" rows="2" placeholder="请填写退款原因"></textarea></label>`;
        submit = cancel + '<button type="button" class="po-button is-danger" data-po-refund-save>确认退款</button>';
      }
      if (sheet.type === 'deposit-refund' && order) {
        const available = depositRefundableCents(order);
        title = '退还零首付定金';
        body = `${facts([['定金金额', money(order.deposit?.amountCents || 0)], ['实际已收', money(depositPaidCents(order))], ['已退金额', money(refundedCents(order, 'deposit'))], ['本次最多可退', money(available)]])}<label class="po-field"><span>退款金额（元）</span><input type="text" inputmode="decimal" data-po-field="amount" value="${yuan(available)}"></label><label class="po-field"><span>退款原因<small>2—30 个字</small></span><textarea data-po-field="reason" maxlength="30" rows="2" placeholder="请填写退款原因"></textarea></label>`;
        submit = cancel + '<button type="button" class="po-button is-danger" data-po-deposit-refund-save>确认退定金</button>';
      }
      if (sheet.type === 'gift-refund' && order) {
        const gift = (order.gifts || []).find(item => String(item.id) === String(sheet.giftId));
        if (!gift) return '';
        const available = giftRefundableCents(order, gift.id);
        const refunded = (order.refunds || []).filter(item => refundCategory(item) === 'gift' && String(item.giftId) === String(gift.id)).reduce((sum, item) => sum + item.cents, 0);
        title = '退还赠品金额';
        body = `${facts([['赠品', `${esc(gift.name)} × ${Number(gift.quantity) || 1}`], ['实收金额', money(gift.paidCents || 0)], ['已退金额', money(refunded)], ['本次最多可退', money(available)]])}<label class="po-field"><span>退款金额（元）</span><input type="text" inputmode="decimal" data-po-field="amount" value="${yuan(available)}"></label><label class="po-field"><span>退款原因<small>2—30 个字</small></span><textarea data-po-field="reason" maxlength="30" rows="2" placeholder="请填写退款原因"></textarea></label>`;
        submit = cancel + `<button type="button" class="po-button is-danger" data-po-gift-refund-save="${esc(gift.id)}">确认退赠品款</button>`;
      }
      return `<div class="po-sheet-layer is-${kind}" data-po-sheet-type="${esc(sheet.type)}"><button type="button" class="po-sheet-shade" data-po-sheet-close aria-label="关闭"></button><section class="po-sheet" role="dialog" aria-modal="${popup ? 'false' : 'true'}" aria-label="${esc(title)}"><header><div><b>${esc(title)}</b>${subtitle ? `<small>${esc(subtitle)}</small>` : ''}</div><button type="button" class="po-sheet-x" data-po-sheet-close aria-label="关闭">${icon('x')}</button></header><div class="po-sheet-body">${body}<p class="po-error" data-po-error role="status"></p></div>${submit ? `<footer>${submit}</footer>` : ''}</section></div>${popup}${wheelDialog}`;
    }

    const field = name => {
      const nodes = [...(frame.querySelectorAll?.(`[data-po-field="${name}"]`) || [])];
      const node = nodes.find(n => n.type !== 'radio' || n.checked);
      return node ? (node.dataset?.poDateValue !== undefined ? node.dataset.poDateValue : node.value) : '';
    };
    const parseCents = value => /^\d+(\.\d{1,2})?$/.test(String(value).trim()) ? Math.round(Number(value) * 100) : NaN;
    function previewAmount(input) {
      if (sheet?.type !== 'amount') return;
      const order = orderById(state, sheet.orderId), periodNo = Number(sheet.pick || input?.dataset?.poAmountInput || 0);
      if (!order || !periodNo) return;
      const preview = frame?.querySelector?.('[data-po-amount-preview]');
      const amountNodes = [...(frame?.querySelectorAll?.('[data-po-period-amount]') || [])];
      const nextCents = parseCents(input?.value);
      let nextAmounts = new Map(order.installments.map(item => [item.no, item.dueCents]));
      let message = '', canSave = false;
      if (!Number.isFinite(nextCents)) {
        message = '请填写有效金额，最多两位小数。';
      } else {
        try {
          const result = previewInstallmentAmount(order, periodNo, nextCents);
          nextAmounts.set(periodNo, nextCents);
          result.changes.forEach(change => nextAmounts.set(change.no, change.to));
          canSave = nextCents !== result.item.dueCents;
          message = canSave
            ? `订单总额不变，其余未付款期次自动平均分摊：${result.changes.map(change => `第 ${change.no} 期 ${money(change.to)}`).join('；')}。`
            : '新金额与原应收相同，其他期次金额不变。';
        } catch (error) {
          message = error.message;
        }
      }
      amountNodes.forEach(node => {
        const value = nextAmounts.get(Number(node.dataset.poPeriodAmount));
        if (value !== undefined) node.textContent = money(value);
      });
      if (preview) {
        preview.textContent = message;
        const originalCents = order.installments.find(item => item.no === periodNo)?.dueCents;
        const unchanged = Number.isFinite(nextCents) && nextCents === originalCents;
        preview.classList?.toggle('is-error', !canSave && !unchanged);
      }
      const saveButton = frame?.querySelector?.('[data-po-amount-save]');
      if (saveButton) { saveButton.disabled = !canSave; saveButton.setAttribute?.('aria-disabled', String(!canSave)); }
    }
    function showError(message) { const error = frame?.querySelector?.('[data-po-error]'); if (error) error.textContent = message; showToast(message); }
    function openTarget(spec) {
      const [type, id, no] = String(spec).split(':');
      if (view.name === 'list') listScroll = frame?.querySelector?.('.mss-freegift-body')?.scrollTop || 0;
      view = type === 'service' ? { name: 'service', id, no: Number(no) } : type === 'payment' ? { name: 'payment', id } : { name: 'order', id };
      sheet = null; render();
    }
    function backToList() {
      view = { name: 'list' }; sheet = null; render();
      const body = frame.querySelector?.('.mss-freegift-body');
      if (body && listScroll) body.scrollTop = listScroll;
    }
    const controlSelector = 'button, input, label, a, textarea, select, summary';
    function handle(event) {
      const t = event.target?.closest?.(controlSelector);
      if (!t) {
        if (event.target?.closest?.('details.po-order-fold')) return;
        // 单击卡片主体（标题、客户信息、空白处）进入对应详情。
        const card = event.target?.closest?.('[data-po-open]');
        if (card) openTarget(card.dataset.poOpen);
        return;
      }
      if (t.disabled || !t.dataset) return;
      const d = t.dataset, has = name => t.hasAttribute?.(name), no = Number(d.poNo || d.poOfflineConfirm || d.poVerify || d.poOnlineOk || d.poOnlineFail || d.poAmountSave || d.poDateSave || 0);
      if (has('data-po-service-gap-confirm-cancel')) {
        const dialog = frame?.querySelector?.('[data-po-service-gap-confirm-dialog]');
        if (dialog?.open) dialog.close();
        frame?.querySelector?.('[data-po-date-wheel-action="set"]')?.focus?.({ preventScroll: true });
        return;
      }
      if (has('data-po-service-gap-confirm-accept')) { applyDateWheel(false, true); return; }
      if (has('data-po-service-gap-confirm-cancel')) {
        const dialog = frame?.querySelector?.('[data-po-service-gap-confirm-dialog]');
        if (dialog?.open) dialog.close();
        frame?.querySelector?.('[data-po-date-wheel-action="set"]')?.focus?.({ preventScroll: true });
        return;
      }
      if (has('data-po-service-gap-confirm-accept')) { applyDateWheel(false, true); return; }
      if (has('data-po-date-wheel-trigger')) { openDateWheel(t); return; }
      if (has('data-po-date-range-trigger')) { openDateRangeWheel(t); return; }
      if (has('data-po-date-range-adjust') && dateWheel?.kind === 'range') {
        dateWheel.adjustingIntervals = !dateWheel.adjustingIntervals;
        renderDateWheelDialog();
        if (dateWheel.adjustingIntervals) frame.querySelector('[data-po-date-range-duration]')?.focus({ preventScroll: true });
        return;
      }
      if (d.poDateWheelAction || d.poDateWheelSide || d.poDateWheelValue !== undefined) { handleDateWheelClick(t); return; }
      if (d.poPick) { sheet = { ...sheet, pick: Number(d.poPick) }; render(true); return; }
      if (d.poPickService) { sheet = { ...sheet, no: Number(d.poPickService) }; render(true); return; }
      if (d.poPushChannel !== undefined) {
        const card = t.closest?.('[data-po-card]');
        if (!card) return;
        [...(card.querySelectorAll?.('[data-po-push-channel]') || [])].forEach(tab => {
          const active = tab.dataset.poPushChannel === d.poPushChannel;
          tab.classList?.toggle('is-active', active);
          tab.setAttribute?.('aria-selected', String(active));
        });
        [...(card.querySelectorAll?.('[data-po-push-panel]') || [])].forEach(panel => { panel.hidden = panel.dataset.poPushPanel !== d.poPushChannel; });
        return;
      }
      if (has('data-po-back')) { back(); return; }
      if (has('data-po-list-back')) { backToList(); return; }
      if (d.poOpenTarget) { openTarget(d.poOpenTarget); return; }
      if (d.poContact) { const o = orderById(state, d.poContact); showToast(`演示：拨打 ${maskPhone(o?.customer.phone || '')}`); return; }
      if (d.poScope !== undefined) { filters.scope = d.poScope; if (d.poScope !== 'all') filters.status = ''; render(); return; }
      if (d.poBucket) { filters.bucket = d.poBucket; render(); return; }
      if (d.poStatus !== undefined) { filters.status = d.poStatus; render(); return; }
      if (d.poQueryMode) { if (!QUERY_MODES[d.poQueryMode]) return; view = { name: 'query', queryMode: d.poQueryMode }; sheet = null; render(); return; }
      if (has('data-po-query-back')) { view = { name: 'list' }; sheet = null; render(); return; }
      if (d.poQueryChoice !== undefined) {
        const queryState = queryStateFor(view.queryMode), selected = Array.isArray(queryState.filters[d.poQueryChoice]) ? queryState.filters[d.poQueryChoice] : [];
        if (!d.poQueryValue) delete queryState.filters[d.poQueryChoice];
        else { const next = selected.includes(d.poQueryValue) ? selected.filter(value => value !== d.poQueryValue) : [...selected, d.poQueryValue]; if (next.length) queryState.filters[d.poQueryChoice] = next; else delete queryState.filters[d.poQueryChoice]; }
        render(true); return;
      }
      if (d.poQueryFilterChoice !== undefined) {
        const selected = Array.isArray(sheet?.draftFilters?.[d.poQueryFilterChoice]) ? sheet.draftFilters[d.poQueryFilterChoice] : [];
        if (!d.poQueryValue) delete sheet.draftFilters[d.poQueryFilterChoice];
        else { const next = selected.includes(d.poQueryValue) ? selected.filter(value => value !== d.poQueryValue) : [...selected, d.poQueryValue]; if (next.length) sheet.draftFilters[d.poQueryFilterChoice] = next; else delete sheet.draftFilters[d.poQueryFilterChoice]; }
        render(true); return;
      }
      if (d.poQueryStatus !== undefined) { queryStateFor(view.queryMode).status = d.poQueryStatus; render(true); return; }
      if (has('data-po-query-filter')) { const mode = view.queryMode; sheet = { type: 'query-filter', mode, draftFilters: clone(queryStateFor(mode).filters) }; render(true); return; }
      if (has('data-po-query-filter-clear') && sheet?.type === 'query-filter') {
        const primary = QUERY_MODES[sheet.mode].primary;
        QUERY_FIELDS.filter(name => !primary.includes(name)).forEach(name => delete sheet.draftFilters[name]);
        render(true); return;
      }
      if (has('data-po-query-filter-apply') && sheet?.type === 'query-filter') { const mode = sheet.mode, nextFilters = clone(sheet.draftFilters), query = queryStateFor(mode).query; applyQueryToList(mode, nextFilters, query); return; }
      if (has('data-po-query-apply') && view.name === 'query') { const queryState = queryStateFor(view.queryMode); applyQueryToList(view.queryMode, queryState.filters, queryState.query); return; }
      if (d.poQueryRemove !== undefined) {
        const queryState = queryStateFor(view.queryMode), current = queryState.filters[d.poQueryRemove];
        if (d.poQueryRemove === 'date') delete queryState.filters.date;
        else { const next = (Array.isArray(current) ? current : []).filter(value => value !== d.poQueryValue); if (next.length) queryState.filters[d.poQueryRemove] = next; else delete queryState.filters[d.poQueryRemove]; }
        render(true); return;
      }
      if (has('data-po-query-reset')) { const queryState = queryStateFor(view.queryMode); queryState.filters = {}; queryState.query = ''; queryState.status = ''; render(true); return; }
      if (d.poReviewReject) { sheet = { type: 'review', orderId: d.poReviewReject, intent: 'reject' }; render(true); return; }
      if (d.poReviewApprove) { sheet = { type: 'review', orderId: d.poReviewApprove, intent: 'approve' }; render(true); return; }
      if (d.poReview) { sheet = { type: 'review', orderId: d.poReview }; render(true); return; }
      if (d.poConfirmService) { sheet = { type: 'confirm-service', orderId: d.poConfirmService, no }; render(true); return; }
      if (d.poOfflineSettlement) {
        const returnSheet = ['payment-change-history', 'payment-history'].includes(sheet?.type) ? { type: sheet.type, orderId: sheet.orderId, no: sheet.no } : null;
        paymentProofDraft = null; paymentDescriptionDraft = '';
        sheet = { type: 'offline-settlement', orderId: d.poOfflineSettlement, period: no, returnSheet };
        render(true); return;
      }
      if (d.poProofView) {
        const orderId = targetId(), returnSheet = ['payment-change-history', 'payment-history'].includes(sheet?.type) ? { type: sheet.type, orderId: sheet.orderId, no: sheet.no } : null;
        sheet = { type: 'payment-proof-preview', orderId, period: Number(d.poProofView), returnSheet };
        render(true); return;
      }
      if (d.poSupplement) {
        const returnSheet = ['payment-change-history', 'payment-history'].includes(sheet?.type) ? { type: sheet.type, orderId: sheet.orderId, no: sheet.no } : null;
        sheet = { type: 'supplement-confirm', orderId: d.poSupplement, period: no, ...(returnSheet ? { returnSheet } : {}) };
        render(true); return;
      }
      if (d.poServiceTimeEdit) {
        const returnSheet = sheet?.type === 'service-history' ? { type: 'service-history', orderId: sheet.orderId, no: sheet.no } : null;
        sheet = { type: 'service-time', orderId: d.poServiceTimeEdit, no, returnSheet };
        render(true); return;
      }
      if (has('data-po-supplement-start')) { sheet = { type: 'supplement', orderId: sheet.orderId, period: sheet.period, ...(sheet.returnSheet ? { returnSheet: sheet.returnSheet } : {}) }; render(true); return; }
      if (d.poPay) { sheet = { type: 'pay', orderId: d.poPay, period: Number(d.poPeriod || 0) }; render(true); return; }
      if (d.poRefund) { sheet = { type: 'refund', orderId: d.poRefund }; render(true); return; }
      if (d.poGiftPreview) {
        const order = orderById(state, targetId()), gift = order?.gifts?.find(item => String(item.id) === String(d.poGiftPreview));
        if (!gift) { showToast('未找到赠品信息'); return; }
        if (typeof openGiftPreview === 'function') openGiftPreview(order, gift);
        else showToast('项目活动预览暂不可用');
        return;
      }
      if (d.poGiftRefund) { sheet = { type: 'gift-refund', orderId: targetId(), giftId: d.poGiftRefund }; render(true); return; }
      if (d.poMore) { sheet = { type: 'more', orderId: d.poMore }; render(true); return; }
      if (d.poServiceMore) { sheet = { type: 'service-more', orderId: d.poServiceMore, no }; render(true); return; }
      if (d.poDetailMore) { sheet = { type: 'detail-more', orderId: d.poDetailMore }; render(true); return; }
      if (d.poPaymentTimeEdit) { sheet = { ...sheet, editingPaymentPeriod: Number(d.poPaymentTimeEdit) }; render(true); return; }
      if (has('data-po-inline-date-cancel')) { const next = { ...sheet }; delete next.editingPaymentPeriod; sheet = next; render(true); return; }
      if (has('data-po-inline-date-save')) {
        const orderId = sheet?.orderId, period = sheet?.editingPaymentPeriod;
        const returnSheet = { type: sheet?.type === 'payment-history' ? 'payment-history' : 'staff-history', orderId: sheet?.orderId, no: sheet?.no };
        mutate(s => adjustInstallmentDate(orderById(s, orderId), period, field('newDate'), actor(), nowISO()), '付款时间已调整', returnSheet); return;
      }
      if (d.poSheet) {
        if (d.poSheet === 'service-schedule') serviceScheduleDraft = null;
        const orderId = t.closest?.('[data-po-card]')?.dataset.poCard || targetId(), returnSheet = d.poSheet === 'schedule' && sheet?.type === 'staff-history' ? { type: 'staff-history', orderId: sheet.orderId, no: sheet.no }
          : (d.poSheet === 'amount' || d.poSheet === 'schedule') && sheet?.type === 'payment-change-history' ? { type: 'payment-change-history', orderId: sheet.orderId }
          : (d.poSheet === 'amount' || d.poSheet === 'schedule') && sheet?.type === 'payment-history' ? { type: 'payment-history', orderId: sheet.orderId }
          : (d.poSheet === 'amount' || d.poSheet === 'schedule') && sheet?.type === 'staff-history' ? { type: 'staff-history', orderId: sheet.orderId, no: sheet.no }
          : d.poSheet === 'service-schedule' && sheet?.type === 'service-time-history' ? { type: 'service-time-history', orderId: sheet.orderId, no: sheet.no }
          : d.poSheet === 'payment-history' && sheet?.type === 'confirm-service' ? { type: 'confirm-service', orderId: sheet.orderId, no: sheet.no }
          : null;
        const selectedPeriod = d.poSheet === 'schedule' ? (no || nextUnpaid(orderById(state, orderId))?.no || 0) : 0;
        const sheetNo = no || (d.poSheet === 'service-schedule' ? sheet?.no || view.no || 1 : (d.poSheet.startsWith('staff') || d.poSheet === 'service-history' || d.poSheet === 'service-time-history' ? sheet?.no || view.no || 0 : 0));
        sheet = { type: d.poSheet, orderId, no: sheetNo, ...(selectedPeriod ? { pick: selectedPeriod } : {}), ...(returnSheet ? { returnSheet } : {}) };
        render(true); return;
      }
      if (has('data-po-sheet-close')) { const returnSheet = sheet?.returnSheet || null; if (sheet?.type === 'service-schedule') serviceScheduleDraft = null; if (sheet?.type === 'offline-settlement') { paymentProofDraft = null; paymentDescriptionDraft = ''; } sheet = returnSheet ? clone(returnSheet) : null; render(true); return; }
      if (has('data-po-reset')) { state = seed(today()); save(); sheet = null; view = { name: 'list' }; showToast('演示数据已重置'); render(); return; }
      if (has('data-po-approve')) { const ref=targetId();if(mutate(s => approveOrder(target(s), actor(), nowISO()), '订单首审已通过'))globalThis.StoreOps?.credit(ref); return; }
      if (has('data-po-reject')) { const reason = field('reason'); mutate(s => rejectOrder(target(s), reason, actor(), nowISO()), '已标记为未通过'); return; }
      if (d.poOnlineOk) { mutate(s => recordOnlinePayment(target(s), no, true, nowISO()), '小程序支付成功，已记为已付款'); return; }
      if (d.poOnlineFail) { mutate(s => recordOnlinePayment(target(s), no, false, nowISO()), '小程序支付失败，仍待付款'); return; }
      if (d.poOfflineConfirm) {
        if (field('channel') !== 'offline') { showError('请先选择「线下付款」'); return; }
        paymentProofDraft = null; paymentDescriptionDraft = '';
        sheet = { type: 'offline-settlement', orderId: sheet.orderId, period: no, returnSheet: sheet.returnSheet || null };
        render(true); return;
      }
      if (has('data-po-supplement-save')) {
        const channel = field('supplementChannel'), orderId = sheet?.orderId, period = sheet?.period, returnSheet = sheet?.returnSheet || null;
        if (channel === 'offline') {
          paymentProofDraft = null; paymentDescriptionDraft = '';
          sheet = { type: 'offline-settlement', orderId, period, supplement: true, returnSheet };
          render(true); return;
        }
        mutate(s => recordOverdueSupplement(orderById(s, orderId), period, channel, actor(), null, '', nowISO()), '补交记录已保存', returnSheet); return;
      }
      if (has('data-po-offline-settlement-back')) { sheet = { ...sheet, confirming: false }; render(true); return; }
      if (has('data-po-offline-settlement-save')) {
        const proof = paymentProofDraft, description = field('paymentDescription');
        if (!proof) { showError('请先上传付款截图'); return; }
        if (!paymentDescriptionValid(description)) { showError('请填写 5—200 字的线下收款说明'); return; }
        sheet = { ...sheet, confirming: true };
        render(true); return;
      }
      if (has('data-po-offline-settlement-finalize')) {
        if (!sheet?.confirming) return;
        const orderId = sheet.orderId, period = sheet.period, returnSheet = sheet.returnSheet || null, proof = paymentProofDraft, description = field('paymentDescription');
        if (!proof) { showError('请先上传付款截图'); sheet = { ...sheet, confirming: false }; render(true); return; }
        if (!paymentDescriptionValid(description)) { showError('请填写 5—200 字的线下收款说明'); sheet = { ...sheet, confirming: false }; render(true); return; }
        const supplement = Boolean(sheet.supplement), amountCents = orderById(state, orderId)?.installments.find(item => Number(item.no) === Number(period))?.dueCents || 0;
        const saved = mutate(s => {
          const order = orderById(s, orderId);
          if (supplement) recordOverdueSupplement(order, period, 'offline', actor(), proof, description, nowISO());
          else confirmOfflinePayment(order, period, actor(), proof, description, nowISO());
        }, supplement ? `已确认补交 ${money(amountCents)}` : `已确认收款 ${money(amountCents)}`, returnSheet);
        if (saved) { paymentProofDraft = null; paymentDescriptionDraft = ''; }
        return;
      }
      if (d.poVerify) { const ref=targetId()+'-'+no;if(mutate(s => verifyService(target(s), no, actor(), nowISO()), `第 ${no} 次服务已确认`))globalThis.StoreOps?.credit(ref,'verify'); return; }
      if (has('data-po-service-time-save')) {
        const orderId = sheet?.orderId, serviceNo = sheet?.no, start = field('serviceStart'), end = field('serviceEnd'), cycleValue = field('serviceCycle'), returnSheet = sheet?.returnSheet || null;
        const draft = serviceScheduleDraft?.orderId === orderId ? serviceScheduleDraft : null;
        const saved = mutate(s => {
          const order = orderById(s, orderId), fallbackRange = { start, end, ...(cycleValue ? { cycleDays: Number(cycleValue) } : {}) }, entries = draft?.edits ? Object.entries(draft.edits).sort((a, b) => Number(a[0]) - Number(b[0])) : [[serviceNo, fallbackRange]];
          entries.forEach(([noToSave, range]) => {
            const service = order.services.find(item => Number(item.no) === Number(noToSave));
            if (!service) return;
            const next = order.services.filter(item => Number(item.no) > Number(noToSave) && validDate(item.windowStart)).sort((a, b) => Number(a.no) - Number(b.no))[0];
            const currentCycleDays = next ? daysBetween(service.windowEnd, next.windowStart) : null;
            const rangeChanged = service.windowStart !== range.start || service.windowEnd !== range.end;
            const cycleChanged = range.cycleDays != null && Number(range.cycleDays) !== currentCycleDays;
            if (rangeChanged || cycleChanged) adjustServiceWindow(order, noToSave, range.start, range.end, actor(), nowISO(), range.cycleDays ?? null);
          });
        }, '服务时间已修改', returnSheet);
        if (saved) serviceScheduleDraft = null;
        return;
      }
      if (d.poAmountSave) { const cents = parseCents(field('newAmount')); if (!Number.isFinite(cents)) { showError('请填写有效金额，最多两位小数'); return; } const returnSheet = sheet?.returnSheet || null; mutate(s => adjustInstallmentAmount(target(s), no, cents, actor(), nowISO()), '分期金额已保存', returnSheet); return; }
      if (d.poDateSave) { const value = field('newDate'), returnSheet = sheet?.returnSheet || null; mutate(s => adjustInstallmentDate(target(s), no, value, actor(), nowISO()), '分期时间已保存', returnSheet); return; }
      if (has('data-po-staff-save')) { const staff = field('staff'), n = sheet.no; mutate(s => changeServiceStaff(target(s), n, staff, actor(), nowISO(), s.staff), '服务人员已更换'); return; }
      if (has('data-po-simulate-save')) { const channel = field('confirmChannel'), staff = field('simStaff'), n = sheet.no; mutate(s => customerConfirmService(target(s), n, channel, staff, nowISO(), s.staff), `第 ${n} 次服务已进入服务跟进`); return; }
      if(has('data-po-level-save')){
        const level=field('level'),order=target(),previous=order.customer.level||'普通会员';
        if(!level)return;
        const upgrade=['普通会员','初级会员'].includes(previous)&&/^[一二三四五]级会员$/.test(level);
        if(mutate(next=>{next.orders.filter(x=>x.customer.phone===order.customer.phone).forEach(o=>o.customer.level=level)},'等级已更新',upgrade?{type:'profile',orderId:order.id}:null))
          globalThis.StoreOps?.logChange(order,'会员等级',previous,level);
        return;
      }
      if (has('data-po-profile-save')) { const fields = { name: field('name'), phone: field('phone'), store: field('store') }; mutate(s => updateMemberProfile(s.orders, target(s).customer.phone, fields, actor(), nowISO()), '会员资料已保存'); return; }
      if (has('data-po-status-save')) { const fields = { phoneStatus: field('phoneStatus'), locality: field('locality') }; mutate(s => updateMemberStatus(s.orders, target(s).customer.phone, fields, actor(), nowISO()), '会员状态已保存'); return; }
      if (has('data-po-note-save')) { const note = field('note').trim(); if (note.length > 300) { showError('备注最多填写 300 字'); return; } mutate(s => { target(s).note = note; }, note ? '备注已保存' : '备注已清空'); return; }
      if (has('data-po-refund-save')) { const cents = parseCents(field('amount')), reason = field('reason'); mutate(s => refundOrder(target(s), cents, reason, actor(), nowISO()), '项目款退款已办理'); return; }
      if (has('data-po-deposit-refund-save')) { const cents = parseCents(field('amount')), reason = field('reason'), orderId = sheet?.orderId; mutate(s => refundDeposit(orderById(s, orderId), cents, reason, actor(), nowISO()), '定金退款已办理'); return; }
      if (has('data-po-gift-refund-save')) { const cents = parseCents(field('amount')), reason = field('reason'), orderId = sheet?.orderId, giftId = d.poGiftRefundSave || sheet?.giftId; mutate(s => refundGift(orderById(s, orderId), giftId, cents, reason, actor(), nowISO()), '赠品退款已办理'); }
    }
    function updateQueryDisplay() {
      if (view.name !== 'query' || !frame) return;
      const mode = view.queryMode, queryState = queryStateFor(mode);
      const results = filterQueryOrders(state.orders, { ...queryState.filters, query: queryState.query, status: queryState.status }, mode);
      const resultList = frame.querySelector('[data-po-query-results]');
      const count = frame.querySelector('[data-po-query-count]');
      if (count) count.textContent = `查询结果 · ${results.length} 单`;
      if (resultList) resultList.innerHTML = results.length ? results.map(order => cardHTML(order, 'all')).join('') : '<div class="mss-freegift-filter-empty"><b>没有符合条件的项目订单</b><p>试试移除部分条件，或清空关键词。</p><button type="button" class="po-button" data-po-query-reset>重置查询条件</button></div>';
      const criteria = frame.querySelector('[data-po-query-criteria]');
      if (criteria) criteria.innerHTML = queryCriteriaHTML(queryState.filters);
      const filterCount = frame.querySelector('[data-po-query-filter-count]');
      if (filterCount) filterCount.textContent = String(queryFilterCount(mode, queryState.filters));
      refreshIcons?.();
    }
    function render(keepScroll = false) {
      load();
      const scrollTop = keepScroll ? frame?.querySelector?.('.mss-freegift-body')?.scrollTop || 0 : 0;
      const html = { service: servicePage, payment: paymentPage, order: orderPage, query: queryPage }[view.name]?.() || listPage();
      frame = runtimeFrame('audit', 'runtime-project-orders', html);
      frame.onclick = handle;
      frame.ondblclick = null;
      const dateDialog = frame.querySelector?.('[data-po-date-wheel-dialog]');
      if (dateDialog) dateDialog.oncancel = event => { event.preventDefault(); closeDateWheel(); };
      const gapConfirmDialog = frame.querySelector?.('[data-po-service-gap-confirm-dialog]');
      if (gapConfirmDialog) gapConfirmDialog.oncancel = event => { event.preventDefault(); gapConfirmDialog.close(); frame.querySelector?.('[data-po-date-wheel-action="set"]')?.focus?.({ preventScroll: true }); };
      frame.oninput = event => {
        if (event.target?.dataset?.poAmountInput !== undefined) previewAmount(event.target);
        if (event.target?.hasAttribute?.('data-po-date-range-duration') && dateWheel?.kind === 'range') {
          dateWheel.duration = event.target.value;
          dateWheel.rangeChanged = true;
          if (dateWheel.hasNextService && !dateWheel.cycleAdjusted && /^\d+$/.test(String(dateWheel.duration))) {
            const durationDays = Number(dateWheel.duration);
            dateWheel.cycleDuration = durationDays === dateWheel.originalDuration ? dateWheel.originalCycleDuration : Math.max(1, Number(dateWheel.originalCycleTotal ?? 30) - durationDays);
          }
          syncDateWheelRangeSummary();
        }
        if (event.target?.hasAttribute?.('data-po-date-range-cycle') && dateWheel?.kind === 'range') {
          dateWheel.cycleDuration = event.target.value;
          dateWheel.cycleAdjusted = true;
          syncDateWheelRangeSummary();
        }
        const data = event.target?.dataset || {};
        if (sheet?.type === 'offline-settlement' && data.poField === 'paymentDescription') paymentDescriptionDraft = event.target.value;
        if (data.poQuerySearch !== undefined) { queryStateFor(view.queryMode).query = event.target.value; updateQueryDisplay(); }
        const dateValue = data.poDateValue !== undefined ? data.poDateValue : event.target?.value || '';
        if (data.poQueryDate !== undefined) { const queryState = queryStateFor(view.queryMode); queryState.filters.date = dateValue; if (!dateValue) delete queryState.filters.date; updateQueryDisplay(); }
        if (data.poQueryFilterDate !== undefined && sheet?.type === 'query-filter') { if (dateValue) sheet.draftFilters.date = dateValue; else delete sheet.draftFilters.date; }
      };
      frame.onchange = async event => {
        const input = event.target, data = input?.dataset || {};
        if (data.poPaymentProofUpload === undefined) return;
        const file = input.files?.[0];
        if (!file) return;
        try { paymentProofDraft = await preparePaymentProof(file); render(true); }
        catch (error) { showError(error.message || '付款截图上传失败，请重试'); }
      };
      frame.onkeydown = event => {
        if (event.target?.hasAttribute?.('data-po-date-wheel-trigger') && ['Enter', ' '].includes(event.key)) { event.preventDefault(); openDateWheel(event.target); return; }
        if (event.target?.hasAttribute?.('data-po-date-range-trigger') && ['Enter', ' '].includes(event.key)) { event.preventDefault(); openDateRangeWheel(event.target); return; }
        if (event.target?.dataset?.poPushChannel !== undefined && ['ArrowRight', 'ArrowLeft'].includes(event.key)) {
          const tabs = [...(event.target.closest?.('[data-po-card]')?.querySelectorAll?.('[data-po-push-channel]') || [])];
          const index = tabs.indexOf(event.target);
          if (index >= 0 && tabs.length) {
            event.preventDefault();
            const next = tabs[(index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
            next.focus?.({ preventScroll: true });
            next.click?.();
          }
          return;
        }
        if (event.key === 'Escape') {
          const gapConfirmDialog = frame?.querySelector?.('[data-po-service-gap-confirm-dialog]');
          if (gapConfirmDialog?.open) { event.preventDefault(); gapConfirmDialog.close(); frame?.querySelector?.('[data-po-date-wheel-action="set"]')?.focus?.({ preventScroll: true }); return; }
        }
        if (event.key === 'Escape' && dateWheel) { event.preventDefault(); closeDateWheel(); return; }
        if (event.key === 'Escape' && sheet?.type === 'offline-settlement' && sheet.confirming) { event.preventDefault(); sheet = { ...sheet, confirming: false }; render(true); return; }
        if (event.key === 'Escape' && sheet) { event.stopPropagation?.(); if (sheet?.type === 'service-schedule') serviceScheduleDraft = null; sheet = null; render(true); return; }
        if (event.key === 'Enter' && event.target?.dataset?.poOpen) { event.preventDefault(); openTarget(event.target.dataset.poOpen); }
      };
      const search = frame.querySelector?.('[data-po-search]');
      if (search) search.oninput = () => {
        filters.query = search.value;
        const list = frame.querySelector('[data-po-list]'), count = frame.querySelector('[data-po-count]');
        if (list) list.innerHTML = listHTML();
        if (count) count.textContent = `共 ${listRows().length} 条`;
        refreshIcons?.();
      };
      showFrame(frame); refreshIcons?.();
      const body = scrollTop && frame.querySelector?.('.mss-freegift-body');
      if (body) body.scrollTop = scrollTop;
      return frame;
    }
    function open(options = {}) {
      back = options.back || (() => showFrame('audit-main'));
      view = options.orderId ? { name: 'order', id: options.orderId } : { name: 'list' };
      sheet = null; serviceScheduleDraft = null; paymentProofDraft = null; paymentDescriptionDraft = ''; listScroll = 0; activeQuery = null; filters = { query: '', status: '', scope: options.scope || 'all', bucket: options.bucket || 'installment' };
      load(); return render();
    }
    function pendingCount() { load(); return state.orders.filter(order => hasActionableTask(order, today())).length; }
    return { open, pendingCount, state: () => { load(); return state; } };
  }

  return { create, seed, giftPreviewTarget, paymentSchedule, serviceWindows, serviceTiming, serviceReminders, serviceValidUntil, installmentState, progress, todos, filterOrders, filterQueryOrders, serviceQueue, paymentQueue, installmentQueue, paymentAlertCustomers, installmentAlert, badgeCounts, paymentBucket, isSettled, owedPeriods, currentPeriod, currentTask, taskTitle, summary, paidCents, depositPaidCents, giftPaidCents, giftDueCents, projectReceivedCents, collectedCents, refundedCents, refundableCents, depositRefundableCents, giftRefundableCents, approveOrder, rejectOrder, recordOnlinePayment, confirmOnlinePayment, selectOfflinePayment, confirmOfflinePayment, recordOverdueSupplement, previewInstallmentAmount, adjustInstallmentAmount, adjustInstallmentDate, customerConfirmService, changeServiceStaff, verifyService, previewServiceSchedule, adjustServiceWindow, refundOrder, refundDeposit, refundGift, updateMemberProfile, updateMemberStatus, addMonths, addDateDuration, dateDurationBetween, dateRangeWheelDuration, serviceWindowBounds, serviceGapWarnings, labels: { DOWN_PAYMENT, PLAN, REVIEW, INSTALLMENT, SERVICE, TIMING } };
});
