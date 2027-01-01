(function () {
    'use strict';

    function boot() {
        try {
            const root = document.getElementById('pagePresale');
            const data = window.MemberPresaleData;
            const view = window.MemberPresaleView;
            if (!root || !data || !view) return;

            const list = root.querySelector('#psList');
            const empty = root.querySelector('#psEmpty');
            const input = root.querySelector('#psQ');
            const clearBtn = root.querySelector('#psClearBtn');
            const toastEl = root.querySelector('#psToast') || document.getElementById('toast');
            const datePick = root.querySelector('#psDatePick');
            const dateDlg = root.querySelector('#psDateDlg');
            const dateText = root.querySelector('#psDateText');
            const dateClear = root.querySelector('#psDateClear');
            const typePick = root.querySelector('#psTypePick');
            const typeDlg = root.querySelector('#psTypeDlg');
            const typeText = root.querySelector('#psTypeText');
            const typeClear = root.querySelector('#psTypeClear');
            const typeMenu = root.querySelector('#psTypeMenu');
            const orderCount = root.querySelector('#psOrderCount');
            const storeDlg = root.querySelector('#psStoreDlg');
            const itemDlg = root.querySelector('#psItemDlg');
            const itemBody = root.querySelector('#psItemBody');
            const detailPage = root.querySelector('#psDetailPage');
            const detailBody = root.querySelector('#psDetailBody');
            const pickerBody = root.querySelector('#psPickerBody');
            const pkYear = root.querySelector('#psPkYear');
            const pkMonth = root.querySelector('#psPkMonth');
            const pkDay = root.querySelector('#psPkDay');
            const pkOk = root.querySelector('#psPkOk');
            const pkClear = root.querySelector('#psPkClear');
            const pkSelText = root.querySelector('#psPkSelText');

            if (!list) return;

            let records = data.clone(data.INITIAL);
            let activeFilter = 'all';
            let filterDate = '';
            let filterMode = 'day';
            let typeFilter = 'all';
            let toastTimer = null;
            let currentRec = null;

            const PK_H = 44;
            const yearNow = new Date().getFullYear();
            const PK_YEARS = [yearNow - 5, yearNow - 4, yearNow - 3, yearNow - 2, yearNow - 1, yearNow];
            const pkSel = { y: 2026, m: 11, d: 29 };
            let pkMode = 'day';

            function showToast(message) {
                if (!toastEl) return;
                toastEl.textContent = message;
                toastEl.setAttribute('data-show', '1');
                toastEl.className = (toastEl.className || '').replace(/\bon\b/g, '').trim() + ' on';
                if (toastTimer) clearTimeout(toastTimer);
                toastTimer = setTimeout(function () {
                    toastEl.removeAttribute('data-show');
                    toastEl.className = (toastEl.className || '').replace(/\bon\b/g, '').trim();
                }, 2100);
            }

            function syncNoteToggle() {
                if (!detailBody) return;
                const box = detailBody.querySelector('.pdesc-box');
                if (!box) return;
                const p = box.querySelector('.pdesc');
                const btn = box.querySelector('.pdesc-toggle');
                if (!p || !btn) return;
                const need = p.scrollHeight > p.clientHeight + 1;
                btn.hidden = !need;
                if (!need) {
                    box.setAttribute('data-open', '0');
                    const label = btn.querySelector('.pdesc-toggle__label');
                    if (label) label.textContent = '更多';
                }
            }

            function lightboxHost() {
                if (itemDlg && itemDlg.open && itemBody) {
                    const itemBox = itemBody.querySelector('#psItemLightbox');
                    if (itemBox) return itemBox;
                }
                return detailBody ? detailBody.querySelector('#psLightbox') : null;
            }

            function closeLightbox() {
                [detailBody, itemBody].forEach(function (host) {
                    if (!host) return;
                    host.querySelectorAll('.ps-lightbox').forEach(function (box) {
                        box.hidden = true;
                        const body = box.querySelector('.ps-lightbox__body');
                        if (body) body.innerHTML = '';
                    });
                });
            }

            function openLightbox(productIndex, shotIndex) {
                if (!currentRec || !view.artMarkup) return;
                const products = currentRec.products || [];
                const product = products[Number(productIndex)];
                if (!product) return;
                const shots = Array.isArray(product.detailImages) ? product.detailImages : [];
                const shot = shots[Number(shotIndex)] || product;
                const box = lightboxHost();
                if (!box) return;
                const body = box.querySelector('.ps-lightbox__body');
                if (body) body.innerHTML = view.artMarkup(shot);
                box.hidden = false;
            }

            function openDetail(record) {
                if (!detailPage || !detailBody || !record) return;
                currentRec = record;
                closeLightbox();
                detailBody.innerHTML = view.detail(record);
                detailBody.scrollTop = 0;
                detailPage.setAttribute('data-show', '1');
                detailPage.setAttribute('aria-hidden', 'false');
                document.body.style.overflow = 'hidden';
                requestAnimationFrame(function () {
                    requestAnimationFrame(syncNoteToggle);
                });
            }

            function closeDetail() {
                if (!detailPage) return;
                closeLightbox();
                currentRec = null;
                detailPage.removeAttribute('data-show');
                detailPage.setAttribute('aria-hidden', 'true');
                document.body.style.overflow = '';
            }

            function syncTypeUI() {
                const labels = data.TYPE_FILTER_LABELS || {};
                if (typeText) typeText.textContent = typeFilter === 'all' ? '预售类型' : (labels[typeFilter] || typeFilter);
                if (typePick) {
                    if (typeFilter !== 'all') typePick.setAttribute('data-set', '1');
                    else typePick.removeAttribute('data-set');
                }
                if (typeClear) {
                    if (typeFilter !== 'all') typeClear.setAttribute('data-show', '1');
                    else typeClear.removeAttribute('data-show');
                }
            }

            function openTypeDlg() {
                if (!typeDlg || !typeMenu || !view.typeFilterMenu) return;
                const options = data.typeFilterOptions(records);
                typeMenu.innerHTML = view.typeFilterMenu(options, typeFilter, data.TYPE_FILTER_LABELS);
                if (typeof typeDlg.showModal === 'function') typeDlg.showModal();
                else typeDlg.setAttribute('open', '');
            }

            function setTypeFilter(next) {
                typeFilter = next || 'all';
                syncTypeUI();
                render();
            }

            function openItemDrawer(productIndex) {
                if (!itemDlg || !itemBody || !currentRec || !view.itemDrawer) return;
                const products = currentRec.products || [];
                const product = products[Number(productIndex)];
                if (!product) return;
                itemBody.innerHTML = view.itemDrawer(product, Number(productIndex));
                if (typeof itemDlg.showModal === 'function') itemDlg.showModal();
                else itemDlg.setAttribute('open', '');
            }

            function render() {
                const keyword = (input && input.value ? input.value : '').trim().toLowerCase();
                const items = data.query(records, {
                    state: activeFilter,
                    keyword: keyword,
                    date: filterDate,
                    mode: filterMode,
                    typeFilter: typeFilter
                });
                list.innerHTML = items.length
                    ? '<section class="group"><div class="group-cards">' + items.map(view.card).join('') + '</div></section>'
                    : '';
                if (items.length === 0) list.setAttribute('data-empty', '1');
                else list.removeAttribute('data-empty');
                if (empty) {
                    if (items.length === 0) empty.setAttribute('data-show', '1');
                    else empty.removeAttribute('data-show');
                }
                if (clearBtn) {
                    if (keyword) clearBtn.setAttribute('data-show', '1');
                    else clearBtn.removeAttribute('data-show');
                }
                if (orderCount) orderCount.textContent = items.length;
            }

            function find(id) {
                for (let i = 0; i < records.length; i++) {
                    if (String(records[i].id) === String(id)) return records[i];
                }
                return null;
            }

            function copyCode(code) {
                const done = function () { showToast('编码已复制'); };
                try {
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(code).then(done).catch(function () { fallbackCopy(code, done); });
                        return;
                    }
                } catch (error) {}
                fallbackCopy(code, done);
            }

            function fallbackCopy(code, done) {
                try {
                    const textarea = document.createElement('textarea');
                    textarea.value = code;
                    document.body.appendChild(textarea);
                    textarea.select();
                    document.execCommand('copy');
                    document.body.removeChild(textarea);
                    done();
                } catch (error) {
                    showToast('编码：' + code);
                }
            }

            function openStore(record) {
                currentRec = record;
                if (!storeDlg || !record) return;
                const name = storeDlg.querySelector('#psStoreName');
                const addr = storeDlg.querySelector('#psStoreAddr');
                const contact = storeDlg.querySelector('#psStoreContact');
                const phone = storeDlg.querySelector('#psStorePhone');
                const tip = storeDlg.querySelector('#psStoreTip');
                if (name) name.textContent = record.store;
                if (addr) addr.textContent = record.addr || '—';
                if (contact) contact.textContent = record.contact || '—';
                if (phone) phone.textContent = record.phone || '—';
                if (tip) {
                    if (record.state === 'unredeemed') {
                        tip.textContent = '到店向店员出示编码即可核销';
                        tip.removeAttribute('hidden');
                    } else if (record.state === 'refunded') {
                        tip.textContent = '该记录已退款，无法核销领取';
                        tip.removeAttribute('hidden');
                    } else if (record.state === 'redeemed') {
                        tip.textContent = '该记录已核销完成';
                        tip.removeAttribute('hidden');
                    } else {
                        tip.textContent = '';
                        tip.setAttribute('hidden', '');
                    }
                }
                if (typeof storeDlg.showModal === 'function') storeDlg.showModal();
                else storeDlg.setAttribute('open', '');
            }

            function closeDialog(dialog) {
                if (!dialog) return;
                if (typeof dialog.close === 'function') dialog.close();
                else dialog.removeAttribute('open');
            }

            function daysInMonth(year, month) {
                return new Date(year, month, 0).getDate();
            }

            function fillColumn(column, items, current, unit) {
                if (!column) return;
                const suffix = unit ? '<span class="u">' + unit + '</span>' : '';
                column.innerHTML = items.map(function (value) {
                    return '<li data-v="' + value + '"' + (value === current ? ' class="on"' : '') + '>' +
                        '<span class="n">' + value + '</span>' + suffix + '</li>';
                }).join('');
            }

            function updateSelection() {
                if (!pkSelText) return;
                let text = pkSel.y + '年';
                if (pkMode !== 'year') text += pkSel.m + '月';
                if (pkMode === 'day') text += pkSel.d + '日';
                pkSelText.textContent = text;
            }

            function rebuildDays() {
                const total = daysInMonth(pkSel.y, pkSel.m);
                if (pkSel.d > total) pkSel.d = total;
                const days = [];
                for (let d = 1; d <= total; d++) days.push(d);
                fillColumn(pkDay, days, pkSel.d, '日');
                if (pkDay) pkDay.scrollTop = (pkSel.d - 1) * PK_H;
                updateSelection();
            }

            function renderPicker() {
                fillColumn(pkYear, PK_YEARS, pkSel.y, '年');
                const months = [];
                for (let m = 1; m <= 12; m++) months.push(m);
                fillColumn(pkMonth, months, pkSel.m, '月');
                rebuildDays();
            }

            function scrollToSelection() {
                if (pkYear) pkYear.scrollTop = Math.max(0, PK_YEARS.indexOf(pkSel.y)) * PK_H;
                if (pkMonth) pkMonth.scrollTop = (pkSel.m - 1) * PK_H;
                if (pkDay) pkDay.scrollTop = (pkSel.d - 1) * PK_H;
            }

            function markColumn(column, index) {
                if (!column) return;
                const items = column.querySelectorAll('li');
                for (let i = 0; i < items.length; i++) {
                    if (i === index) items[i].classList.add('on');
                    else items[i].classList.remove('on');
                }
            }

            function bindColumn(column, key, after) {
                if (!column) return;
                let timer = null;
                column.addEventListener('scroll', function () {
                    if (timer) clearTimeout(timer);
                    timer = setTimeout(function () {
                        const items = column.querySelectorAll('li');
                        if (!items.length) return;
                        let index = Math.round(column.scrollTop / PK_H);
                        if (index < 0) index = 0;
                        if (index > items.length - 1) index = items.length - 1;
                        const value = parseInt(items[index].getAttribute('data-v'), 10);
                        markColumn(column, index);
                        if (value && value !== pkSel[key]) {
                            pkSel[key] = value;
                            if (after) after();
                        }
                    }, 140);
                });
            }

            bindColumn(pkYear, 'y', rebuildDays);
            bindColumn(pkMonth, 'm', rebuildDays);
            bindColumn(pkDay, 'd', updateSelection);

            function setMode(mode) {
                pkMode = (mode === 'year' || mode === 'month') ? mode : 'day';
                if (pickerBody) pickerBody.setAttribute('data-mode', pkMode);
                root.querySelectorAll('.pk-mode [data-mode]').forEach(function (btn) {
                    btn.setAttribute('aria-selected', btn.getAttribute('data-mode') === pkMode ? 'true' : 'false');
                });
                updateSelection();
                scrollToSelection();
            }

            function syncDateUI() {
                let label = '';
                if (filterDate) {
                    if (filterMode === 'year') label = filterDate + '年';
                    else if (filterMode === 'month') {
                        const parts = filterDate.split('-');
                        label = parts[0] + '年' + parseInt(parts[1], 10) + '月';
                    } else label = filterDate;
                }
                if (dateText) dateText.textContent = label || '请选择年、月、日';
                if (datePick) {
                    if (filterDate) datePick.setAttribute('data-set', '1');
                    else datePick.removeAttribute('data-set');
                }
                if (dateClear) {
                    if (filterDate) dateClear.setAttribute('data-show', '1');
                    else dateClear.removeAttribute('data-show');
                }
            }

            function openDateDlg() {
                if (!dateDlg) return;
                const parts = filterDate ? filterDate.split('-') : [];
                const now = new Date();
                pkSel.y = parts[0] ? parseInt(parts[0], 10) : now.getFullYear();
                pkSel.m = parts[1] ? parseInt(parts[1], 10) : (now.getMonth() + 1);
                pkSel.d = parts[2] ? parseInt(parts[2], 10) : now.getDate();
                if (PK_YEARS.indexOf(pkSel.y) === -1) pkSel.y = yearNow;
                if (pkSel.m < 1 || pkSel.m > 12) pkSel.m = 1;
                if (typeof dateDlg.showModal === 'function') dateDlg.showModal();
                else dateDlg.setAttribute('open', '');
                renderPicker();
                setMode(filterDate ? filterMode : 'day');
                requestAnimationFrame(function () { scrollToSelection(); });
            }

            function applyDateFilter() {
                const month = pkSel.m < 10 ? '0' + pkSel.m : String(pkSel.m);
                if (pkMode === 'year') filterDate = String(pkSel.y);
                else if (pkMode === 'month') filterDate = pkSel.y + '-' + month;
                else {
                    const day = pkSel.d < 10 ? '0' + pkSel.d : String(pkSel.d);
                    filterDate = pkSel.y + '-' + month + '-' + day;
                }
                filterMode = pkMode;
                syncDateUI();
                render();
            }

            function clearDateFilter() {
                filterDate = '';
                filterMode = 'day';
                syncDateUI();
                render();
            }

            root.querySelectorAll('.pk-mode [data-mode]').forEach(function (button) {
                button.addEventListener('click', function () {
                    setMode(button.getAttribute('data-mode'));
                });
            });

            root.addEventListener('click', function (event) {
                const target = event.target.closest('[data-action], [data-filter], [data-copy], [data-close], .card, #psGoMap');
                if (!target) return;

                if (target.hasAttribute('data-close')) {
                    closeDialog(target.closest('dialog'));
                    return;
                }

                if (target.getAttribute('data-action') === 'back') {
                    if (window.closePresale) window.closePresale();
                    return;
                }
                if (target.getAttribute('data-action') === 'rule') {
                    const rulesDlg = root.querySelector('#psRulesDlg');
                    if (rulesDlg) {
                        if (typeof rulesDlg.showModal === 'function') rulesDlg.showModal();
                        else rulesDlg.setAttribute('open', '');
                    }
                    return;
                }
                if (target.getAttribute('data-action') === 'closeDetail') {
                    closeDetail();
                    return;
                }
                if (target.getAttribute('data-action') === 'detail') {
                    openDetail(find(target.getAttribute('data-id')));
                    return;
                }
                if (target.getAttribute('data-action') === 'toggleNote') {
                    event.stopPropagation();
                    const box = target.closest('.pdesc-box');
                    if (!box) return;
                    const open = box.getAttribute('data-open') === '1';
                    box.setAttribute('data-open', open ? '0' : '1');
                    const label = target.querySelector('.pdesc-toggle__label');
                    if (label) label.textContent = open ? '更多' : '收起';
                    return;
                }
                if (target.getAttribute('data-action') === 'openItem') {
                    event.stopPropagation();
                    openItemDrawer(target.getAttribute('data-product'));
                    return;
                }
                if (target.getAttribute('data-action') === 'setTypeFilter') {
                    event.stopPropagation();
                    setTypeFilter(target.getAttribute('data-type'));
                    closeDialog(typeDlg);
                    return;
                }
                if (target.getAttribute('data-action') === 'openLightbox') {
                    event.stopPropagation();
                    openLightbox(target.getAttribute('data-product'), target.getAttribute('data-shot'));
                    return;
                }
                if (target.getAttribute('data-action') === 'closeLightbox') {
                    event.stopPropagation();
                    closeLightbox();
                    return;
                }
                if (target.getAttribute('data-action') === 'share') {
                    const record = find(target.getAttribute('data-id'));
                    const text = '我在妮采「' + (record ? record.campaign : '预售活动') + '」下单，编码 ' + (record ? record.code : '') + '。';
                    try {
                        if (navigator.clipboard && navigator.clipboard.writeText) {
                            navigator.clipboard.writeText(text).then(function () { showToast('分享文案已复制'); });
                            return;
                        }
                    } catch (error) {}
                    showToast('分享文案已准备');
                    return;
                }
                if (target.getAttribute('data-action') === 'nav') {
                    openStore(find(target.getAttribute('data-id')));
                    return;
                }
                if (target.hasAttribute('data-copy')) {
                    event.stopPropagation();
                    copyCode(target.getAttribute('data-copy'));
                    return;
                }
                if (target.hasAttribute('data-filter')) {
                    activeFilter = target.getAttribute('data-filter');
                    root.querySelectorAll('.tabs [data-filter]').forEach(function (btn) {
                        btn.setAttribute('aria-selected', btn === target ? 'true' : 'false');
                    });
                    render();
                    return;
                }
                if (target.id === 'psGoMap') {
                    showToast('演示环境：已打开地图导航');
                    closeDialog(storeDlg);
                    return;
                }
                if (target.classList.contains('card') || target.closest('.card')) {
                    if (event.target.closest('button')) return;
                    const card = target.closest('.card');
                    openDetail(find(card.getAttribute('data-id')));
                }
            });

            if (input) input.addEventListener('input', render);
            if (clearBtn) clearBtn.addEventListener('click', function () {
                if (input) input.value = '';
                render();
            });
            if (datePick) datePick.addEventListener('click', openDateDlg);
            if (dateClear) dateClear.addEventListener('click', clearDateFilter);
            if (typePick) typePick.addEventListener('click', openTypeDlg);
            if (typeClear) typeClear.addEventListener('click', function () {
                setTypeFilter('all');
            });
            if (pkOk) pkOk.addEventListener('click', function () {
                applyDateFilter();
                closeDialog(dateDlg);
            });
            if (pkClear) pkClear.addEventListener('click', function () {
                clearDateFilter();
                closeDialog(dateDlg);
            });

            syncDateUI();
            syncTypeUI();
            render();
        } catch (error) {
            if (window.console && window.console.error) window.console.error('[presale]', error);
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
