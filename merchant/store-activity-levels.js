(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MerchantStoreActivityLevels = api;
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';
  const bands = ['super', 'very', 'general', 'light', 'heavy'];
  const text = (v, max = 200) => typeof v === 'string' && !!v.trim() && v.length <= max && !/[\u0000-\u001f\u007f]/.test(v);
  const time = v => typeof v === 'string' && Number.isFinite(Date.parse(v));
  const bps = v => Number.isInteger(v) && v >= 0 && v <= 10000;
  const parse = v => typeof v === 'string' && /^(?:0|[1-9]\d{0,2})(?:\.\d{1,2})?$/.test(v.trim()) && Number(v) <= 100 ? Math.round(Number(v) * 100) : null;
  const format = v => (v / 100).toFixed(2).replace(/\.?0+$/, '');
  const canonical = v => JSON.stringify(v, (_k, item) => item && typeof item === 'object' && !Array.isArray(item) ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item);
  const scopeValid = scope => typeof scope === 'string' && /^[A-Za-z0-9:_-]{1,128}$/.test(scope);
  const owner = (actor, scope = 'headquarters') => scopeValid(scope) && actor?.organizationId === scope && (scope === 'headquarters' ? actor.role === '总部' : actor.role === '代理商') && text(actor.accountId, 128) && text(actor.name, 60);
  const empty = (mode = 'demo', organizationId = 'headquarters') => ({ schemaVersion: 1, mode, ...(organizationId === 'headquarters' ? {} : {organizationId}), history: [] });
  function valid(state, mode, scope = state?.organizationId || 'headquarters') {
    if (!scopeValid(scope) || (state?.organizationId || 'headquarters') !== scope || !state || state.schemaVersion !== 1 || !['demo', 'live'].includes(mode) || state.mode !== mode || !Array.isArray(state.history)) return false;
    const ids = new Set();
    return state.history.every((item, i) => {
      if (!item || !text(item.id, 128) || ids.has(item.id) || item.version !== i + 1 || !owner(item.actor, scope) || !time(item.at) || i && Date.parse(item.at) < Date.parse(state.history[i - 1].at) || !text(item.note) || !text(item.metric) || !Number.isInteger(item.periodDays) || item.periodDays < 1 || item.periodDays > 365) return false;
      ids.add(item.id);
      return bands.every((key, index) => bps(item.thresholds?.[key]) && item.thresholds[key] > 0 && (!index || item.thresholds[bands[index - 1]] > item.thresholds[key]));
    });
  }
  function merge(before, next, mode) {
    if (!valid(before, mode) || !valid(next, mode, before.organizationId || 'headquarters') || next.history.length < before.history.length || before.history.some((v, i) => canonical(v) !== canonical(next.history[i]))) throw Error('活跃等级规则已变化或历史不匹配，请同步后重试');
    return JSON.parse(JSON.stringify(next));
  }
  function save(state, fields, actor, id, at) {
    if (!valid(state, state.mode) || !owner(actor, state.organizationId || 'headquarters')) throw Error('只能修改所属机构的活跃等级规则，总部默认规则由总部维护');
    const item = { id, version: state.history.length + 1, metric: fields.metric?.trim(), periodDays: Number(fields.periodDays), thresholds: Object.fromEntries(bands.map(key => [key, parse(fields.thresholds?.[key])])), note: fields.note?.trim(), actor: { ...actor }, at };
    const next = { ...state, history: [...state.history, item] };
    if (!valid(next, state.mode)) throw Error('请填写统计口径、1–365天周期及调整说明；各级下限须在0–100%内，并按超级、非常、一般、轻度、重度严格递减且大于0');
    return next;
  }
  function classify(state, valueBps, version) {
    if (!valid(state, state?.mode) || !bps(valueBps)) return 'unknown';
    const policy = state.history.at(-1);
    if (!policy || version !== policy.version) return 'unknown';
    if (valueBps === 0) return 'zero';
    return bands.find(key => valueBps >= policy.thresholds[key]) || 'dormant';
  }
  return { bands, empty, valid, merge, save, classify, parse, format };
});
