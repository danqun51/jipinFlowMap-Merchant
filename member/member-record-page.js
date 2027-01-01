(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MemberRecordPage = api;
})(typeof window === 'object' ? window : globalThis, function () {
    'use strict';

    /**
     * 记录类页面控制器：渲染骨架、搜索 / 状态 / 日期筛选、统计、详情、核销码、门店弹层、复制与分享。
     * @param {object} opts
     * @param {string} opts.rootId      页面容器 id（容器需带 class="rec-page"）
     * @param {string} opts.tag         日志前缀，如 '[GIFT_RECORD]'
     * @param {object} opts.shell       MemberRecordShell.render 的文案配置
     * @param {object} opts.data        { INITIAL, clone, query, summary }
     * @param {object} opts.view        { card(record), detail(record), listSheet?(record) → {title, sub, html} }
     * @param {function} opts.nameOf    record → 商品/礼品名称（核销码弹层用）
     * @param {object} opts.storeTips   state → 门店弹层提示（无则不显示）
     * @param {function} opts.shareText record → 分享文案
     */
    function mount(opts) {
        const TAG = opts.tag;
        const root = document.getElementById(opts.rootId);
        if (!root || !window.MemberRecordShell || !window.MemberRecordKit || !window.MemberDatePicker) return;
        console.log(TAG + ' ▶ mount - records:', opts.data.INITIAL.length);

        root.innerHTML = window.MemberRecordShell.render(opts.shell);
        const $ = function (role) { return root.querySelector('[data-role="' + role + '"]'); };
        const el = {
            list: $('list'), empty: $('empty'), input: $('q'), clear: $('clear'),
            datePick: $('datePick'), dateText: $('dateText'), dateClear: $('dateClear'),
            detailPage: $('detailPage'), detailBody: $('detailBody'),
            storeDlg: $('storeDlg'), qrDlg: $('qrDlg'), toast: $('toast')
        };
        const records = opts.data.clone(opts.data.INITIAL);
        const filters = { state: 'all', kind: 'all', keyword: '', date: '', mode: 'day' };
        const kindKeys = (opts.shell.kinds || []).map(function (kind) { return kind[0]; });
        let toastTimer = null;

        const picker = window.MemberDatePicker.create({
            dialog: $('dateDlg'),
            onApply: function (value, mode) {
                filters.date = value;
                filters.mode = mode;
                syncDate();
                render();
            },
            onClear: clearDate
        });

        function toggle(node, on) {
            if (on) node.setAttribute('data-show', '1');
            else node.removeAttribute('data-show');
        }

        function toast(message) {
            el.toast.textContent = message;
            toggle(el.toast, true);
            if (toastTimer) clearTimeout(toastTimer);
            toastTimer = setTimeout(function () { toggle(el.toast, false); }, 2100);
        }

        function find(id) {
            return records.find(function (r) { return String(r.id) === String(id); }) || null;
        }

        function render() {
            filters.keyword = el.input.value.trim();
            const items = opts.data.query(records, filters);
            const sum = opts.data.summary(items);
            el.list.innerHTML = items.length
                ? '<section class="group"><div class="group-cards">' + items.map(opts.view.card).join('') + '</div></section>'
                : '';
            toggle(el.empty, items.length === 0);
            toggle(el.clear, !!filters.keyword);
            Object.keys(sum).forEach(function (key) {
                const node = $('sum-' + key);
                if (node) node.textContent = sum[key];
            });
            kindKeys.forEach(function (kind) {
                $('kindCount-' + kind).textContent = opts.data.query(records, Object.assign({}, filters, { kind: kind })).length;
            });
            console.log(TAG + ' ⚙ render:', { filters: Object.assign({}, filters), shown: items.length, summary: sum });
        }

        function toggleKindMenu(open) {
            const menu = $('kindMenu');
            if (!menu) return;
            menu.hidden = !open;
            root.querySelector('[data-action="kindMenu"]').setAttribute('aria-expanded', String(open));
        }

        function selectKind(option) {
            filters.kind = option.getAttribute('data-kind');
            $('kindText').textContent = option.getAttribute('data-short');
            root.querySelectorAll('.rec-kind-opt').forEach(function (btn) {
                const on = btn === option;
                btn.setAttribute('aria-checked', String(on));
                btn.querySelector('.rec-kind-check').textContent = on ? '✓' : '';
            });
            root.querySelector('.rec-kind-trigger').classList.toggle('is-set', filters.kind !== 'all');
            toggleKindMenu(false);
            console.log(TAG + ' ⚙ kind filter:', filters.kind);
            render();
        }

        function syncDate() {
            el.dateText.textContent = window.MemberDatePicker.toLabel(filters.date, filters.mode) || '请选择年、月、日';
            if (filters.date) el.datePick.setAttribute('data-set', '1');
            else el.datePick.removeAttribute('data-set');
            toggle(el.dateClear, !!filters.date);
        }

        function clearDate() {
            filters.date = '';
            filters.mode = 'day';
            syncDate();
            render();
        }

        function showDialog(dlg) {
            if (typeof dlg.showModal === 'function') dlg.showModal();
            else dlg.setAttribute('open', '');
        }

        function closeDialog(dlg) {
            if (!dlg) return;
            if (typeof dlg.close === 'function') dlg.close();
            else dlg.removeAttribute('open');
        }

        function syncNoteToggle() {
            const box = el.detailBody.querySelector('.pdesc-box');
            if (!box) return;
            const p = box.querySelector('.pdesc');
            box.querySelector('.pdesc-toggle').hidden = p.scrollHeight <= p.clientHeight + 1;
        }

        function openDetail(record) {
            if (!record) return;
            console.log(TAG + ' ▶ openDetail:', record.code, record.state);
            el.detailBody.innerHTML = opts.view.detail(record);
            el.detailBody.scrollTop = 0;
            el.detailPage.setAttribute('data-show', '1');
            el.detailPage.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            requestAnimationFrame(function () { requestAnimationFrame(syncNoteToggle); });
        }

        function closeDetail() {
            el.detailPage.removeAttribute('data-show');
            el.detailPage.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
        }

        function openStore(record) {
            if (!record) return;
            $('storeName').textContent = record.store;
            $('storeAddr').textContent = record.addr || '—';
            $('storeContact').textContent = record.contact || '—';
            $('storePhone').textContent = record.phone || '—';
            const tip = (opts.storeTips || {})[record.state] || '';
            $('storeTip').textContent = tip;
            $('storeTip').hidden = !tip;
            showDialog(el.storeDlg);
        }

        function openQr(record) {
            if (!record) return;
            console.log(TAG + ' ▶ openQr:', record.code);
            $('qrName').textContent = opts.nameOf(record);
            $('qrCode').textContent = record.code;
            $('qrImg').innerHTML = window.MemberRecordKit.qrSvg(record.code);
            $('qrStore').textContent = record.store;
            showDialog(el.qrDlg);
        }

        function copy(text, okMessage) {
            const done = function () { toast(okMessage); };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(done).catch(function () { toast(text); });
            } else toast(text);
        }

        const actions = {
            back: function () { closeDetail(); if (window.goHome) window.goHome(); },
            rule: function () { showDialog($('rulesDlg')); },
            list: function (t) {
                const sheetData = opts.view.listSheet(find(t.getAttribute('data-id')));
                $('listTitle').textContent = sheetData.title;
                $('listSub').textContent = sheetData.sub;
                $('listBody').innerHTML = sheetData.html;
                $('listBody').scrollTop = 0;
                showDialog($('listDlg'));
            },
            kindMenu: function () { toggleKindMenu($('kindMenu').hidden); },
            closeDetail: closeDetail,
            detail: function (t) { openDetail(find(t.getAttribute('data-id'))); },
            nav: function (t) { openStore(find(t.getAttribute('data-id'))); },
            qr: function (t) { openQr(find(t.getAttribute('data-id'))); },
            share: function (t) { copy(opts.shareText(find(t.getAttribute('data-id'))), '分享文案已复制'); },
            map: function () { toast('演示环境：已打开地图导航'); closeDialog(el.storeDlg); },
            saveQr: function () { toast('演示环境：二维码已保存到相册'); closeDialog(el.qrDlg); },
            toggleNote: function (t) {
                const box = t.closest('.pdesc-box');
                const open = box.getAttribute('data-open') === '1';
                box.setAttribute('data-open', open ? '0' : '1');
                t.querySelector('.pdesc-toggle__label').textContent = open ? '更多' : '收起';
            }
        };

        root.addEventListener('click', function (event) {
            if (!event.target.closest('.rec-kind-filter')) toggleKindMenu(false);
            const target = event.target.closest('[data-action], [data-kind], [data-filter], [data-copy], [data-close], .card');
            if (!target || !root.contains(target)) return;
            if (target.hasAttribute('data-kind')) return selectKind(target);
            if (target.hasAttribute('data-close')) return closeDialog(target.closest('dialog'));
            const act = target.getAttribute('data-action');
            if (act && actions[act]) {
                event.stopPropagation();
                console.log(TAG + ' ⚙ action:', act, target.getAttribute('data-id') || '');
                return actions[act](target);
            }
            if (target.hasAttribute('data-copy')) {
                event.stopPropagation();
                return copy(target.getAttribute('data-copy'), '编号已复制');
            }
            if (target.hasAttribute('data-filter')) {
                filters.state = target.getAttribute('data-filter');
                root.querySelectorAll('.tabs [data-filter]').forEach(function (btn) {
                    btn.setAttribute('aria-selected', btn === target ? 'true' : 'false');
                });
                return render();
            }
            if (target.classList.contains('card') && !event.target.closest('button')) {
                openDetail(find(target.getAttribute('data-id')));
            }
        });

        el.input.addEventListener('input', render);
        el.clear.addEventListener('click', function () { el.input.value = ''; render(); });
        el.datePick.addEventListener('click', function () { picker.open(filters.date, filters.mode); });
        el.dateClear.addEventListener('click', clearDate);

        syncDate();
        render();
        console.log(TAG + ' ✓ mount done');
    }

    /** DOM 就绪后挂载；异常统一按页面日志前缀输出 */
    function boot(opts) {
        function run() {
            try { mount(opts); } catch (error) { console.error(opts.tag + ' ✗ mount:', error); }
        }
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
        else run();
    }

    return { boot: boot };
});
