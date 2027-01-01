(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MerchantPartnerCommissionQuery = api;
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';
  const kinds = { firstYear: '首年开发分成', renewal: '后续续费分成', secondary: '二次开发分成' };
  const text = (v, max = 160) => typeof v === 'string' && !!v.trim() && v.length <= max && !/[\u0000-\u001f\u007f]/.test(v);
  const date = v => typeof v === 'string' && Number.isFinite(Date.parse(v));
  const cents = v => Number.isSafeInteger(v) && v >= 0;
  const canonical = v => JSON.stringify(v, function (_key, item) { return item && typeof item === 'object' && !Array.isArray(item) ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item; });
  const equal = (a, b) => canonical(a) === canonical(b);
  const yearOf = at => Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Shanghai', year: 'numeric' }).format(new Date(at)));
  function recordValid(record, storeId, asOf) {
    if (!record || !text(record.id) || record.storeId !== storeId || !text(record.businessId) || !Object.hasOwn(kinds, record.kind) || !date(record.earnedAt) || Date.parse(record.earnedAt) > Date.parse(asOf) || !Number.isSafeInteger(record.version) || record.version < 0 || !text(record.beneficiary?.id) || !text(record.beneficiary?.name, 60) || typeof record.beneficiary?.phone !== 'string' || record.beneficiary.phone.length > 30 || !['confirmed', 'unconfirmed'].includes(record.verification) || !(record.amountCents === null || cents(record.amountCents) && record.amountCents > 0) || record.amountCents === null && record.verification !== 'unconfirmed' || !Array.isArray(record.payments)) return false;
    if (record.origin !== undefined && (!record.origin || !text(record.origin.partnerId) || !text(record.origin.name, 100))) return false;
    const allocation = record.funding;
    if (allocation !== null) {
      if (!allocation || !cents(allocation.headquartersCents) || !Array.isArray(allocation.agents)) return false;
      const agents = new Set(); let total = allocation.headquartersCents;
      for (const agent of allocation.agents) {
        if (!text(agent.id) || agent.id === 'headquarters' || !text(agent.name, 100) || !cents(agent.amountCents) || !agent.amountCents || agents.has(agent.id)) return false;
        agents.add(agent.id); total += agent.amountCents;
      }
      if (total !== record.amountCents || !Number.isSafeInteger(total)) return false;
    }
    const ids = new Set(), amounts = new Map(); let paid = 0;
    for (const payment of record.payments) {
      if (!text(payment.id) || ids.has(payment.id) || !text(payment.payerId) || !text(payment.payerName, 100) || !cents(payment.amountCents) || !payment.amountCents || !date(payment.paidAt) || Date.parse(payment.paidAt) < Date.parse(record.earnedAt) || Date.parse(payment.paidAt) > Date.parse(asOf) || !text(payment.reference, 200) || payment.status !== 'confirmed' || record.verification !== 'confirmed') return false;
      ids.add(payment.id); paid += payment.amountCents; amounts.set(payment.payerId, (amounts.get(payment.payerId) || 0) + payment.amountCents);
    }
    if (record.amountCents === null ? paid > 0 : !Number.isSafeInteger(paid) || paid > record.amountCents) return false;
    if (allocation) for (const [payerId, amount] of amounts) if (amount > (payerId === 'headquarters' ? allocation.headquartersCents : allocation.agents.find(agent => agent.id === payerId)?.amountCents || 0)) return false;
    return true;
  }
  function valid(snapshot, mode, storeId) {
    if (!snapshot || snapshot.schemaVersion !== 1 || !['demo', 'live'].includes(mode) || snapshot.mode !== mode || snapshot.storeId !== storeId || !text(storeId) || !date(snapshot.asOf) || typeof snapshot.complete !== 'boolean' || !Array.isArray(snapshot.coveredKinds) || new Set(snapshot.coveredKinds).size !== snapshot.coveredKinds.length || snapshot.coveredKinds.some(kind => !Object.hasOwn(kinds, kind)) || snapshot.complete && snapshot.coveredKinds.length !== 3 || !Array.isArray(snapshot.records) || snapshot.records.length > 10000) return false;
    const ids = new Set(), businesses = new Set(), receipts = new Set();
    return snapshot.records.every(record => {
      const business = record.businessId + ':' + record.kind + ':' + record.beneficiary?.id;
      if (!recordValid(record, storeId, snapshot.asOf) || !snapshot.coveredKinds.includes(record.kind) || ids.has(record.id) || businesses.has(business)) return false;
      ids.add(record.id); businesses.add(business);
      for (const payment of record.payments) { if (receipts.has(payment.id)) return false; receipts.add(payment.id); }
      return true;
    });
  }
  function merge(before, next, mode, storeId) {
    if (!valid(next, mode, storeId) || before && (!valid(before, mode, storeId) || Date.parse(next.asOf) < Date.parse(before.asOf) || before.complete && !next.complete || before.coveredKinds.some(kind => !next.coveredKinds.includes(kind)))) throw Error('佣金台账回执不完整或早于已同步记录');
    for (const old of before?.records || []) {
      const item = next.records.find(record => record.id === old.id);
      if (!item || item.version < old.version || ['storeId', 'businessId', 'kind', 'earnedAt', 'beneficiary'].some(key => !equal(item[key], old[key])) || old.origin !== undefined && !equal(item.origin, old.origin) || old.amountCents !== null && item.amountCents !== old.amountCents || old.funding !== null && !equal(item.funding, old.funding) || old.verification === 'confirmed' && item.verification !== 'confirmed' || old.payments.some(receipt => !item.payments.some(payment => equal(payment, receipt))) || item.version === old.version && !equal(item, old)) throw Error('不能改写合伙人佣金金额、归属或已支付凭据');
    }
    return JSON.parse(JSON.stringify(next));
  }
  function recordAt(record, cutoff) {
    const payments = record.payments.filter(payment => Date.parse(payment.paidAt) < cutoff), paidCents = payments.reduce((sum, payment) => sum + payment.amountCents, 0);
    return { ...record, payments, paidCents, pendingCents: record.amountCents === null || record.verification !== 'confirmed' ? null : record.amountCents - paidCents, status: record.verification !== 'confirmed' ? 'unconfirmed' : record.amountCents === paidCents ? 'paid' : 'pending' };
  }
  function totals(records, year) {
    const agents = new Map(); let paidCents = 0, headquartersCents = 0, pendingCents = 0, unconfirmedCount = 0;
    for (const record of records) {
      if (record.pendingCents === null) unconfirmedCount++; else pendingCents += record.pendingCents;
      for (const payment of record.payments) if (yearOf(payment.paidAt) === year) {
        paidCents += payment.amountCents;
        if (payment.payerId === 'headquarters') headquartersCents += payment.amountCents;
        else { const agent = agents.get(payment.payerId) || { id: payment.payerId, name: payment.payerName, amountCents: 0 }; agent.amountCents += payment.amountCents; agents.set(payment.payerId, agent); }
      }
    }
    for (const amount of [paidCents, headquartersCents, pendingCents, ...[...agents.values()].map(agent => agent.amountCents)]) if (!Number.isSafeInteger(amount)) throw Error('佣金汇总超出可处理范围');
    return { paidCents, headquartersCents, pendingCents, unconfirmedCount, agents: [...agents.values()] };
  }
  // Project original funding allocations; current settings must never rewrite earned commissions.
  function componentRecord(record, component, agentId) {
    if (component === 'all') return record;
    const belongs = payerId => component === 'fixed' ? payerId === 'headquarters' : payerId !== 'headquarters' && (!agentId || payerId === agentId);
    const amountCents = record.funding ? component === 'fixed' ? record.funding.headquartersCents : record.funding.agents.filter(agent => belongs(agent.id)).reduce((sum, agent) => sum + agent.amountCents, 0) : null;
    return { ...record, originalAmountCents: record.amountCents, component, amountCents, verification: amountCents === null ? 'unconfirmed' : amountCents === 0 ? 'confirmed' : record.verification, payments: record.payments.filter(payment => belongs(payment.payerId)) };
  }
  function query(snapshots, filters, storeNames = {}) {
    const year = Number(filters.year), component = filters.component || 'all';
    if (!['all', 'fixed', 'variable'].includes(component)) throw Error('请选择固定佣金或浮动佣金');
    if (!Number.isInteger(year) || year < 2000 || year > 2100 || !['all', 'pending', 'paid', 'unconfirmed'].includes(filters.status)) throw Error('请选择有效年度和支付状态');
    const end = Date.parse((year + 1) + '-01-01T00:00:00+08:00'), records = [], summaries = [], stores = new Set();
    for (const snapshot of snapshots) {
      if (!valid(snapshot, snapshot.mode, snapshot.storeId) || stores.has(snapshot.storeId) || snapshot.mode !== snapshots[0].mode) throw Error('佣金台账读取失败或店铺重复');
      stores.add(snapshot.storeId);
      if (filters.storeId && filters.storeId !== snapshot.storeId) continue;
      const cutoff = Math.min(end, Date.parse(snapshot.asOf) + 1), all = snapshot.records.filter(record => Date.parse(record.earnedAt) < cutoff).map(record => recordAt(componentRecord(record, component, filters.agentId), cutoff)), summary = totals(all, year);
      summaries.push({ ...summary, storeId: snapshot.storeId, storeName: storeNames[snapshot.storeId] || snapshot.storeId, complete: snapshot.complete, asOf: new Date(cutoff - 1).toISOString(), paidComplete: snapshot.complete && all.length > 0 && summary.paidCents > 0 && summary.pendingCents === 0 && summary.unconfirmedCount === 0 });
      for (const record of all) if (record.status !== 'paid' || component !== 'all' && record.amountCents === 0 && yearOf(record.earnedAt) === year || record.payments.some(payment => yearOf(payment.paidAt) === year)) records.push({ ...record, storeName: storeNames[record.storeId] || record.storeId, demo: snapshot.mode === 'demo' });
    }
    const scoped = records.filter(record => (!filters.partnerId || record.beneficiary.id === filters.partnerId) && (!filters.query || [record.beneficiary.name, record.beneficiary.phone, record.businessId, record.id].join(' ').toLowerCase().includes(filters.query.trim().toLowerCase())));
    const matches = (record, status) => status === 'paid' ? record.payments.some(payment => yearOf(payment.paidAt) === year) : status === 'all' || record.status === status;
    const rows = scoped.filter(record => matches(record, filters.status)).sort((a, b) => Date.parse(b.earnedAt) - Date.parse(a.earnedAt));
    return { rows, totals: totals(scoped, year), summaries, counts: Object.fromEntries(['all', 'pending', 'paid', 'unconfirmed'].map(status => [status, scoped.filter(record => matches(record, status)).length])) };
  }
  // Cumulative list amounts come from frozen obligations, never current commission settings.
  // A source partner is the originating shop/developer; it is distinct from the payee.
  function overview(snapshots, filters = {}) {
    const development = filters.development || 'all';
    if (!['all', 'direct', 'secondary'].includes(development)) throw Error('请选择有效的佣金类型');
    const kindsFor = value => value === 'secondary' ? ['secondary'] : value === 'direct' ? ['firstYear', 'renewal'] : Object.keys(kinds);
    const needed = kindsFor(development), stores = new Set(), rows = [];
    const sourcePartners = filters.sourcePartnerIds ? new Set(filters.sourcePartnerIds) : null;
    let complete = snapshots.length > 0;
    for (const snapshot of snapshots) {
      if (!valid(snapshot, snapshot.mode, snapshot.storeId) || stores.has(snapshot.storeId) || snapshot.mode !== snapshots[0].mode) throw Error('佣金台账读取失败或店铺重复');
      stores.add(snapshot.storeId);
      if (filters.storeId && snapshot.storeId !== filters.storeId) continue;
      complete = complete && snapshot.complete && needed.every(kind => snapshot.coveredKinds.includes(kind));
      for (const record of snapshot.records) {
        if (!needed.includes(record.kind) || filters.year && yearOf(record.earnedAt) !== Number(filters.year)) continue;
        if (!record.origin) complete = false;
        const sourcePartnerId = record.origin?.partnerId;
        if (filters.sourcePartnerId && sourcePartnerId !== filters.sourcePartnerId || sourcePartners && !sourcePartners.has(sourcePartnerId) || filters.beneficiaryId && record.beneficiary.id !== filters.beneficiaryId) continue;
        rows.push({ ...recordAt(record, Date.parse(snapshot.asOf) + 1), demo: snapshot.mode === 'demo' });
      }
    }
    const sum = select => { let value = 0; for (const record of rows) { const amount = select(record); if (amount !== null) value += amount; if (!Number.isSafeInteger(value)) throw Error('佣金汇总超出可处理范围'); } return value; };
    const unconfirmedCount = rows.filter(record => record.amountCents === null || record.verification !== 'confirmed').length;
    const fixedUnknown = rows.some(record => !record.funding);
    return { rows: rows.sort((a, b) => Date.parse(b.earnedAt) - Date.parse(a.earnedAt)), complete,
      amountCents: sum(record => record.amountCents), directCents: sum(record => record.kind === 'secondary' ? 0 : record.amountCents), secondaryCents: sum(record => record.kind === 'secondary' ? record.amountCents : 0),
      headquartersCents: fixedUnknown ? null : sum(record => record.funding.headquartersCents),
      variableCents: fixedUnknown ? null : sum(record => record.funding.agents.reduce((total, agent) => total + agent.amountCents, 0)),
      paidCents: sum(record => record.paidCents), pendingCents: sum(record => record.pendingCents), unconfirmedCount,
      status: !rows.length ? complete ? 'empty' : 'unconfirmed' : unconfirmedCount ? 'unconfirmed' : rows.every(record => record.status === 'paid') ? 'paid' : rows.some(record => record.paidCents > 0) ? 'partial' : 'pending'
    };
  }
  return { kinds, valid, merge, query, overview, yearOf, canonical };
});
