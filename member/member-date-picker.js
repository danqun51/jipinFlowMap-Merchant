(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MemberDatePicker = api;
})(typeof window === 'object' ? window : globalThis, function () {
    'use strict';

    const ITEM_H = 44;

    /** 选择结果 → 过滤值：year "2026" / month "2026-11" / day "2026-11-29" */
    function toValue(sel, mode) {
        const pad = function (n) { return n < 10 ? '0' + n : String(n); };
        if (mode === 'year') return String(sel.y);
        if (mode === 'month') return sel.y + '-' + pad(sel.m);
        return sel.y + '-' + pad(sel.m) + '-' + pad(sel.d);
    }

    /** 过滤值 → 按钮文案 */
    function toLabel(value, mode) {
        if (!value) return '';
        const parts = value.split('-');
        if (mode === 'year') return parts[0] + '年';
        if (mode === 'month') return parts[0] + '年' + parseInt(parts[1], 10) + '月';
        return value;
    }

    /**
     * 年 / 月 / 日滚轮选择器，DOM 结构与预售页 #psDateDlg 一致（样式共用）。
     * @param {{dialog: HTMLDialogElement, onApply: function(string, string), onClear: function()}} opts
     */
    function create(opts) {
        const dlg = opts.dialog;
        const body = dlg.querySelector('.picker-body');
        const cols = dlg.querySelectorAll('.pk-col');
        const colY = cols[0];
        const colM = cols[1];
        const colD = cols[2];
        const selText = dlg.querySelector('.pk-sel b');
        const yearNow = new Date().getFullYear();
        const years = [];
        for (let y = yearNow - 5; y <= yearNow; y++) years.push(y);
        const sel = { y: yearNow, m: 1, d: 1 };
        let mode = 'day';

        function fill(col, items, unit, current) {
            col.innerHTML = items.map(function (v) {
                return '<li data-v="' + v + '"' + (v === current ? ' class="on"' : '') + '><span class="n">' + v + '</span><span class="u">' + unit + '</span></li>';
            }).join('');
        }

        function range(from, to) {
            const out = [];
            for (let i = from; i <= to; i++) out.push(i);
            return out;
        }

        function syncText() {
            let text = sel.y + '年';
            if (mode !== 'year') text += sel.m + '月';
            if (mode === 'day') text += sel.d + '日';
            if (selText) selText.textContent = text;
        }

        function rebuildDays() {
            const total = new Date(sel.y, sel.m, 0).getDate();
            if (sel.d > total) sel.d = total;
            fill(colD, range(1, total), '日', sel.d);
            colD.scrollTop = (sel.d - 1) * ITEM_H;
            syncText();
        }

        function scrollAll() {
            colY.scrollTop = Math.max(0, years.indexOf(sel.y)) * ITEM_H;
            colM.scrollTop = (sel.m - 1) * ITEM_H;
            colD.scrollTop = (sel.d - 1) * ITEM_H;
        }

        function bind(col, key, after) {
            let timer = null;
            col.addEventListener('scroll', function () {
                if (timer) clearTimeout(timer);
                timer = setTimeout(function () {
                    const items = col.querySelectorAll('li');
                    if (!items.length) return;
                    const index = Math.min(items.length - 1, Math.max(0, Math.round(col.scrollTop / ITEM_H)));
                    items.forEach(function (li, i) { li.classList.toggle('on', i === index); });
                    const value = parseInt(items[index].getAttribute('data-v'), 10);
                    if (value && value !== sel[key]) {
                        sel[key] = value;
                        after();
                    }
                }, 140);
            });
        }

        function setMode(next) {
            mode = (next === 'year' || next === 'month') ? next : 'day';
            body.setAttribute('data-mode', mode);
            dlg.querySelectorAll('.pk-mode [data-mode]').forEach(function (btn) {
                btn.setAttribute('aria-selected', btn.getAttribute('data-mode') === mode ? 'true' : 'false');
            });
            syncText();
            scrollAll();
        }

        function close() {
            if (typeof dlg.close === 'function') dlg.close();
            else dlg.removeAttribute('open');
        }

        bind(colY, 'y', rebuildDays);
        bind(colM, 'm', rebuildDays);
        bind(colD, 'd', syncText);
        dlg.querySelectorAll('.pk-mode [data-mode]').forEach(function (btn) {
            btn.addEventListener('click', function () { setMode(btn.getAttribute('data-mode')); });
        });
        dlg.addEventListener('click', function (event) {
            const target = event.target.closest('[data-pk]');
            if (!target) return;
            const act = target.getAttribute('data-pk');
            if (act === 'ok') opts.onApply(toValue(sel, mode), mode);
            if (act === 'clear') opts.onClear();
            close();
        });

        function open(value, valueMode) {
            const parts = value ? value.split('-') : [];
            const now = new Date();
            sel.y = parts[0] ? parseInt(parts[0], 10) : now.getFullYear();
            sel.m = parts[1] ? parseInt(parts[1], 10) : now.getMonth() + 1;
            sel.d = parts[2] ? parseInt(parts[2], 10) : now.getDate();
            if (years.indexOf(sel.y) === -1) sel.y = yearNow;
            if (typeof dlg.showModal === 'function') dlg.showModal();
            else dlg.setAttribute('open', '');
            fill(colY, years, '年', sel.y);
            fill(colM, range(1, 12), '月', sel.m);
            rebuildDays();
            setMode(value ? valueMode : 'day');
            requestAnimationFrame(scrollAll);
        }

        return { open: open };
    }

    return { create: create, toValue: toValue, toLabel: toLabel };
});
