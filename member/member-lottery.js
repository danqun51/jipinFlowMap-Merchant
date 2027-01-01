(function () {
  'use strict';

  function boot() {
    try {
      const data = window.MemberLotteryData;
      const view = window.MemberLotteryView;
      const list = document.getElementById('list');
      if (!data || !view || !list) return;

      const empty = document.getElementById('empty');
      const input = document.getElementById('q');
      const clearBtn = document.getElementById('clearBtn');
      const toastEl = document.getElementById('lotToast') || document.getElementById('toast');
      const datePick = document.getElementById('datePick');
      const dateDlg = document.getElementById('dateDlg');
      const pkYear = document.getElementById('pkYear');
      const pkMonth = document.getElementById('pkMonth');
      const pkDay = document.getElementById('pkDay');
      const pkOk = document.getElementById('pkOk');
      const dateText = document.getElementById('dateText');
      const dateClear = document.getElementById('dateClear');
      const orderCount = document.getElementById('orderCount');
      const storeDlg = document.getElementById('storeDlg');
      const demoDlg = document.getElementById('demoDlg');
      const rulesDlg = document.getElementById('rulesDlg');
      const pickerBody = document.getElementById('pickerBody');
      const pkSelText = document.getElementById('pkSelText');
      const pkClear = document.getElementById('pkClear');

      let records = data.clone(data.INITIAL);
      let activeFilter = 'all';
      let filterDate = '';
      let filterMode = 'day';
      let toastTimer = null;
      let currentRec = null;

      const PK_H = 44;
      const PK_YEARS = [2024, 2025, 2026, 2027];
      const pkSel = { y: 2026, m: 11, d: 17 };
      let pkMode = 'day';

      function showToast(msg) {
        if (!toastEl) return;
        toastEl.textContent = msg;
        toastEl.setAttribute('data-show', '1');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toastEl.removeAttribute('data-show'); }, 2100);
      }

      function openDetail(record) {
        const page = document.getElementById('detailPage');
        const body = document.getElementById('detailBody');
        if (!page || !body || !record) return;
        body.innerHTML = view.detail(record);
        body.scrollTop = 0;
        page.setAttribute('data-show', '1');
        page.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
      }

      function closeDetail() {
        const page = document.getElementById('detailPage');
        if (!page) return;
        page.removeAttribute('data-show');
        page.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
      }

      function render() {
        const keyword = (input && input.value ? input.value : '').trim().toLowerCase();
        const groups = data.query(records, { state: activeFilter, keyword: keyword, date: filterDate, mode: filterMode });
        let shown = 0;
        let html = '';

        groups.forEach(function (group) {
          shown += group.items.length;
          html += '<section class="group">' +
            '<div class="group-cards">' + group.items.map(view.card).join('') + '</div>' +
          '</section>';
        });

        list.innerHTML = html;
        if (shown === 0) list.setAttribute('data-empty', '1');
        else list.removeAttribute('data-empty');

        if (empty) {
          if (shown === 0) empty.setAttribute('data-show', '1');
          else empty.removeAttribute('data-show');
        }

        if (clearBtn) {
          if (keyword) clearBtn.setAttribute('data-show', '1');
          else clearBtn.removeAttribute('data-show');
        }

        if (orderCount) orderCount.textContent = shown;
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
          textarea.setAttribute('readonly', '');
          textarea.style.position = 'fixed';
          textarea.style.left = '-9999px';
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
        const name = document.getElementById('storeName');
        if (name && record) name.textContent = record.store;
        const addr = document.getElementById('storeAddr');
        if (addr && record) addr.textContent = record.addr || '—';
        const contact = document.getElementById('storeContact');
        if (contact && record) contact.textContent = record.contact || '—';
        const phone = document.getElementById('storePhone');
        if (phone && record) phone.textContent = record.phone || '—';

        const tip = document.getElementById('storeTip');
        if (tip) {
          if (record && record.state === 'dead') {
            tip.textContent = '该记录已失效，再过去也不能领取了';
            tip.setAttribute('data-tone', 'danger');
            tip.setAttribute('data-show', '1');
          } else if (record && record.state === 'rejected') {
            tip.textContent = '该记录审核未通过，无法领取奖品';
            tip.setAttribute('data-tone', 'danger');
            tip.setAttribute('data-show', '1');
          } else if (record && record.state === 'review') {
            tip.textContent = '记录还在审核中，审核通过后才能到店领取';
            tip.removeAttribute('data-tone');
            tip.setAttribute('data-show', '1');
          } else {
            tip.textContent = '';
            tip.removeAttribute('data-tone');
            tip.removeAttribute('data-show');
          }
        }

        if (storeDlg && storeDlg.showModal) storeDlg.showModal();
      }

      function doShare(record) {
        const text = '我在妮采「' + (record ? record.campaign : '抽奖活动') + '」中抽中了「' + (record ? record.name : '奖品') + '」，编码 ' + (record ? record.code : '') + '。';
        if (navigator.share) {
          navigator.share({ title: '妮采抽奖记录', text: text }).catch(function () {});
          return;
        }
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(function () {
              showToast('分享文案已复制，去粘贴给好友吧');
            }).catch(function () { showToast('分享文案：' + text); });
            return;
          }
        } catch (error) {}
        showToast('分享文案：' + text);
      }

      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') closeDetail();
      });

      document.addEventListener('click', function (event) {
        const tab = event.target.closest('.tab');
        if (tab) {
          activeFilter = tab.getAttribute('data-filter');
          Array.prototype.slice.call(document.querySelectorAll('.tab')).forEach(function (item) {
            item.setAttribute('aria-selected', item === tab ? 'true' : 'false');
          });
          render();
          return;
        }

        const copyBtn = event.target.closest('[data-copy]');
        if (copyBtn) {
          copyCode(copyBtn.getAttribute('data-copy'));
          return;
        }

        /* 整卡点击进入详情：按钮、复制编码等交互元素除外 */
        const cardEl = event.target.closest('.card');
        if (cardEl && !event.target.closest('button, [data-action], [data-copy]')) {
          const record = find(cardEl.getAttribute('data-id'));
          if (record) openDetail(record);
          return;
        }

        const button = event.target.closest('[data-action]');
        if (!button) return;
        const action = button.getAttribute('data-action');
        const record = find(button.getAttribute('data-id'));

        if (action === 'nav') {
          openStore(record);
        } else if (action === 'share') {
          doShare(record);
        } else if (action === 'detail') {
          openDetail(record);
        } else if (action === 'closeDetail') {
          closeDetail();
        } else if (action === 'back') {
          if (typeof window.closeLottery === 'function') {
            window.closeLottery();
            return;
          }
          location.href = 'index.html';
        } else if (action === 'rule') {
          if (rulesDlg && rulesDlg.showModal) rulesDlg.showModal();
        }
      });

      Array.prototype.slice.call(document.querySelectorAll('[data-close]')).forEach(function (button) {
        button.addEventListener('click', function () {
          const dialog = button.closest('dialog');
          if (dialog) dialog.close();
        });
      });

      Array.prototype.slice.call(document.querySelectorAll('dialog')).forEach(function (dialog) {
        dialog.addEventListener('click', function (event) {
          if (event.target === dialog) dialog.close();
        });
      });

      const goMap = document.getElementById('goMap');
      if (goMap) {
        goMap.addEventListener('click', function () {
          if (storeDlg) storeDlg.close();
          showToast('正在唤起地图，导航至 ' + (currentRec ? currentRec.store : '就近门店'));
        });
      }

      const fab = document.getElementById('demoFab');
      if (fab) {
        fab.addEventListener('click', function () {
          if (demoDlg && demoDlg.showModal) demoDlg.showModal();
        });
      }

      Array.prototype.slice.call(document.querySelectorAll('[data-demo]')).forEach(function (button) {
        button.addEventListener('click', function () {
          const operation = button.getAttribute('data-demo');
          if (demoDlg) demoDlg.close();

          if (operation === 'reset') {
            records = data.clone(data.INITIAL);
            activeFilter = 'all';
            Array.prototype.slice.call(document.querySelectorAll('.tab')).forEach(function (tab) {
              tab.setAttribute('aria-selected', tab.getAttribute('data-filter') === 'all' ? 'true' : 'false');
            });
            if (input) input.value = '';
            render();
            showToast('已重置为初始状态');
            return;
          }

          const target = find(2);
          if (operation === 'approve' && target) {
            target.state = 'audited';
            target.auditTime = '2026-11-17 17:08:32';
            target.claimStart = '2026-12-05';
            target.claimEnd = '2026-12-08';
            target.claimedAt = '';
            render();
            showToast('审核通过：记录已流转为「已审核」');
            return;
          }
          if (operation === 'reject' && target) {
            target.state = 'rejected';
            target.reason = '审核未通过';
            target.failAt = '2026-11-29 18:40';
            render();
            showToast('审核不通过：记录已流转为「已拒绝」');
            return;
          }
          if (operation === 'expire') {
            const record = find(1);
            if (record && record.state === 'audited') {
              record.state = 'dead';
              record.reason = '超期未领取';
              record.failAt = '2026-11-30 23:59';
              render();
              showToast('超期未领：记录已流转为「已失效」');
            } else {
              showToast('手霜已不在「已审核」，先重置演示');
            }
          }
        });
      });

      if (input) {
        input.addEventListener('input', render);
        input.addEventListener('search', render);
      }
      if (clearBtn) {
        clearBtn.addEventListener('click', function () {
          if (input) {
            input.value = '';
            input.focus();
          }
          render();
        });
      }

      function daysIn(year, month) {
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
        const total = daysIn(pkSel.y, pkSel.m);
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
        Array.prototype.slice.call(document.querySelectorAll('.pk-mode button')).forEach(function (button) {
          button.setAttribute('aria-selected', button.getAttribute('data-mode') === pkMode ? 'true' : 'false');
        });
        updateSelection();
        scrollToSelection();
      }

      Array.prototype.slice.call(document.querySelectorAll('.pk-mode button')).forEach(function (button) {
        button.addEventListener('click', function () {
          setMode(button.getAttribute('data-mode'));
        });
      });

      function syncDateUI() {
        let label = '';
        if (filterDate) {
          if (filterMode === 'year') {
            label = filterDate + '年';
          } else if (filterMode === 'month') {
            const parts = filterDate.split('-');
            label = parts[0] + '年' + parseInt(parts[1], 10) + '月';
          } else {
            label = filterDate;
          }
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

      if (pkClear) {
        pkClear.addEventListener('click', function () {
          filterDate = '';
          filterMode = 'day';
          syncDateUI();
          render();
          if (dateDlg) dateDlg.close();
        });
      }

      if (datePick && dateDlg) {
        datePick.addEventListener('click', function () {
          const parts = filterDate ? filterDate.split('-') : [];
          const now = new Date();
          pkSel.y = parts[0] ? parseInt(parts[0], 10) : now.getFullYear();
          pkSel.m = parts[1] ? parseInt(parts[1], 10) : now.getMonth() + 1;
          pkSel.d = parts[2] ? parseInt(parts[2], 10) : now.getDate();
          if (PK_YEARS.indexOf(pkSel.y) === -1) pkSel.y = 2026;
          if (pkSel.m < 1 || pkSel.m > 12) pkSel.m = 1;
          if (dateDlg.showModal) dateDlg.showModal();
          renderPicker();
          setMode(filterDate ? filterMode : 'day');
          requestAnimationFrame(function () { scrollToSelection(); });
        });
      }

      if (pkOk) {
        pkOk.addEventListener('click', function () {
          const month = pkSel.m < 10 ? '0' + pkSel.m : String(pkSel.m);
          if (pkMode === 'year') {
            filterDate = String(pkSel.y);
          } else if (pkMode === 'month') {
            filterDate = pkSel.y + '-' + month;
          } else {
            const day = pkSel.d < 10 ? '0' + pkSel.d : String(pkSel.d);
            filterDate = pkSel.y + '-' + month + '-' + day;
          }
          filterMode = pkMode;
          syncDateUI();
          render();
          if (dateDlg) dateDlg.close();
        });
      }

      if (dateClear) {
        dateClear.addEventListener('click', function () {
          filterDate = '';
          syncDateUI();
          render();
        });
      }

      syncDateUI();
      render();
    } catch (error) {
      if (window.console && console.error) console.error('[demo]', error);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
