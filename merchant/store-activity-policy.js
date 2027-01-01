(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MerchantStoreActivityPolicy = api;
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';
  const text = (value, max = 200) => typeof value === 'string' && value.trim().length > 0 && value.length <= max && !/[\u0000-\u001f\u007f]/.test(value);
  const time = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
  const rate = value => Number.isInteger(value) && value >= 0 && value <= 10000;
  const canonical = value => JSON.stringify(value, function (_key, item) { return item && typeof item === 'object' && !Array.isArray(item) ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item; });
  const equal = (a, b) => canonical(a) === canonical(b);
  const actorValid = actor => actor && text(actor.accountId, 128) && text(actor.name, 60) && text(actor.role, 30);
  const empty = (mode = 'demo', storeId = '') => ({ schemaVersion: 1, mode, storeId, history: [] });
  const parse = value => typeof value === 'string' && /^(?:0|[1-9]\d{0,2})(?:\.\d{1,2})?$/.test(value.trim()) && Number(value) <= 100 ? Math.round(Number(value) * 100) : null;
  const format = value => (value / 100).toFixed(2).replace(/\.?0+$/, '');
  const fieldsValid = item => text(item.metric) && Number.isInteger(item.periodDays) && item.periodDays >= 1 && item.periodDays <= 365 && rate(item.minBps) && rate(item.maxBps) && rate(item.defaultBps) && item.minBps <= item.defaultBps && item.defaultBps <= item.maxBps;
  function valid(state, mode, storeId = '') {
    if (!state || state.schemaVersion !== 1 || !['demo', 'live'].includes(mode) || state.mode !== mode || state.storeId !== storeId || !Array.isArray(state.history)) return false;
    const ids = new Set();
    return state.history.every((item, index) => {
      if (!item || !text(item.id, 128) || ids.has(item.id) || item.version !== index + 1 || !time(item.at) || (index && Date.parse(item.at) < Date.parse(state.history[index - 1].at)) || !actorValid(item.actor) || !text(item.note)) return false;
      ids.add(item.id);
      return storeId ? item.actor.storeId === storeId && ['老板', '店主', '管理者', '管理员'].includes(item.actor.role) && Number.isInteger(item.policyVersion) && item.policyVersion > 0 && ['custom', 'default'].includes(item.kind) && (item.kind === 'default' ? item.valueBps === null : rate(item.valueBps)) : fieldsValid(item) && item.actor.role === '总部' && item.actor.organizationId === 'headquarters';
    });
  }
  function merge(before, next, mode, storeId = '') {
    if (!valid(before, mode, storeId) || !valid(next, mode, storeId) || next.history.length < before.history.length || before.history.some((item, i) => !equal(item, next.history[i]))) throw Error('活跃度设置已变化或历史记录不匹配，请重新同步');
    return JSON.parse(JSON.stringify(next));
  }
  function savePolicy(state, fields, actor, id, at) {
    if (!valid(state, state.mode) || actor?.role !== '总部' || actor?.organizationId !== 'headquarters') throw Error('仅总部负责人可设置活跃度区间');
    const item = { id, version: state.history.length + 1, metric: fields.metric?.trim(), periodDays: Number(fields.periodDays), minBps: parse(fields.min), maxBps: parse(fields.max), defaultBps: parse(fields.default), note: fields.note?.trim(), actor: { ...actor }, at };
    const next = { ...state, history: [...state.history, item] };
    if (!valid(next, state.mode)) throw Error('请填写统计口径、1–365天统计周期及0–100%的区间；默认值须在上下限之间，并填写调整说明');
    return next;
  }
  function saveStore(state, policyState, fields, actor, id, at) {
    const policy = policyState?.history.at(-1);
    if (!valid(state, state.mode, state.storeId) || !state.storeId || !valid(policyState, state.mode) || !policy) throw Error('请先由总部设置统计口径和调整区间');
    if (actor?.storeId !== state.storeId || !['老板', '店主', '管理者', '管理员'].includes(actor.role)) throw Error('仅本店管理者可调整本店活跃度条件');
    const valueBps = fields.kind === 'default' ? null : parse(fields.value);
    if (fields.kind !== 'default' && (valueBps === null || valueBps < policy.minBps || valueBps > policy.maxBps)) throw Error('本店比例必须在总部限定的 ' + format(policy.minBps) + '%–' + format(policy.maxBps) + '% 内');
    const item = { id, version: state.history.length + 1, policyVersion: policy.version, kind: fields.kind, valueBps, note: fields.note?.trim(), actor: { ...actor }, at };
    const next = { ...state, history: [...state.history, item] };
    if (!settingValid(policyState, next)) throw Error('请填写本店调整说明，并核对总部条件版本和生效时间');
    return next;
  }
  function settingValid(policyState, storeState) {
    return valid(policyState, policyState?.mode) && !!storeState?.storeId && valid(storeState, policyState.mode, storeState.storeId) && storeState.history.every(item => {
      const policy = policyState.history.find(record => record.version === item.policyVersion);
      return policy && Date.parse(item.at) >= Date.parse(policy.at) && (item.kind === 'default' || item.valueBps >= policy.minBps && item.valueBps <= policy.maxBps);
    });
  }
  function effective(policyState, storeState) {
    const policy = policyState?.history.at(-1), setting = storeState?.history.at(-1);
    if (!policy) return { valueBps: null, source: 'unconfigured' };
    if (!setting || setting.kind === 'default') return { valueBps: policy.defaultBps, source: 'default' };
    const prior = policyState.history.find(item => item.version === setting.policyVersion);
    if (!prior || prior.metric !== policy.metric || prior.periodDays !== policy.periodDays) return { valueBps: policy.defaultBps, source: 'metric-changed' };
    const valueBps = Math.min(policy.maxBps, Math.max(policy.minBps, setting.valueBps));
    return { valueBps, source: valueBps === setting.valueBps ? 'custom' : 'bounded', originalBps: setting.valueBps };
  }
  return { empty, valid, settingValid, merge, parse, format, savePolicy, saveStore, effective };
});
