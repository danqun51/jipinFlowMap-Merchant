(function (root) {
  'use strict';

  const theme = root.MemberTheme;
  const UI = root.MemberUI;
  const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m15 18-6-6 6-6"/></svg>';
  const PREVIEW_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2.8 12s3.5-5 9.2-5 9.2 5 9.2 5-3.5 5-9.2 5-9.2-5-9.2-5Z"/><circle cx="12" cy="12" r="2.2"/></svg>';
  const HELP_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 0 1 4.9.5c0 1.5-2.5 2.1-2.5 3.5m0 2.8h.01"/></svg>';
  const RESET_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 10a7.7 7.7 0 1 1 1.3 7.3M4.5 4.8V10h5.2"/></svg>';
  const COLORS = [['p','按钮与主色'], ['surface','卡片颜色'], ['l','渐变浅色'], ['d','深色'], ['bg','页面背景色'], ['a','强调色'], ['ink','文字颜色']];
  const BACKGROUNDS = [['#ffffff','纯白'], ['#fce4ea','柔粉'], ['#f3f1ee','暖灰'], ['#171419','墨色'], ['#000000','纯黑']];
  let page;
  let screen = 'menu';
  let path = 'home';
  let pending = null;
  let draftApplied = false;
  let unifiedColorsOpen = false;
  let editOrigin = { screen:'scope', path:'all' };
  let message = '';
  let undo = null;
  let previewArea = 'home';
  const PREVIEW_AREAS = [['home', '主页'], ['records', '记录与设置'], ['share', '外链页面']];

  function nameOf(value) {
    return value.preset === 'custom' ? '自定义' : theme.preset(value.preset).name;
  }

  function paletteColor(id, colors) {
    return id === 'mist' ? 'linear-gradient(145deg,#fff 12%,' + colors.bg + ' 58%,' + theme.mix(colors.bg, colors.ink, .12) + ')' : colors.p;
  }

  function swatch(color, cls = '') {
    return '<i class="mt-swatch ' + cls + '" style="--swatch:' + UI.esc(color) + '" aria-hidden="true"></i>';
  }

  function row(title, help, action, color) {
    return '<button type="button" class="mt-row" data-mt="' + action + '">' + (color ? swatch(color) : '') +
      '<span><strong>' + title + '</strong><small>' + help + '</small></span><i class="mt-chev" aria-hidden="true"></i></button>';
  }

  function button(label, action, kind = '') {
    return '<button type="button" class="mt-btn ' + kind + '" data-mt="' + action + '">' + label + '</button>';
  }

  function currentBackground(color) {
    return (BACKGROUNDS.find(function (choice) { return choice[0] === color; }) || [color, '自定义'])[1] + ' · ' + color.toUpperCase();
  }

  function backgroundSample(color, tokens) {
    return '<div class="mt-bg-sample" style="--bg-sample:' + UI.esc(color) + ';--bg-accent:' + UI.esc(tokens.p) +
      '"><div>主页背景色</div><span>主页卡片</span></div>';
  }

  function colorInput(key, label, value) {
    const name = value.toUpperCase();
    return '<label class="mt-color">' + swatch(value) + '<span><b>' + label + '</b><code>' + name +
      '</code></span><input type="color" value="' + value + '" data-mt-color="' + key + '" aria-label="' + label + '"></label>';
  }

  function colorFields(fields, colors) {
    return fields.map(function (field) {
      return colorInput(field[0], field[1], colors[field[0]] || '#ffffff');
    }).join('');
  }

  function updateColorInput(input) {
    input.parentElement.querySelector('code').textContent = input.value.toUpperCase();
    input.parentElement.querySelector('.mt-swatch').style.setProperty('--swatch', input.value);
  }

  function grid(selected) {
    return '<div class="mt-presets mt-palette-grid">' + theme.PRESETS.map(function (preset) {
      const on = preset.id === selected;
      return '<button type="button" class="mt-choice" data-mt-preset="' + preset.id + '" aria-pressed="' + on + '">' +
        swatch(paletteColor(preset.id, preset)) + '<span>' + preset.name + '</span></button>';
    }).join('') + '</div>';
  }

  function feedback() {
    return message ? '<div class="mt-feedback"><p role="status">' + UI.esc(message) + '</p>' +
      (undo ? button('撤销', 'undo', 'ghost') : '') + '</div>' : '';
  }

  function previewIcon(node, cls = 'mt-ext-peek') {
    return '<button type="button" class="' + cls + '" data-mt-peek="' + node.path + '" aria-label="预览' + UI.esc(node.name) +
      '" title="预览">' + PREVIEW_ICON + '</button>';
  }

  function previewRow(node, showTheme = false) {
    const value = theme.effective(node.path);
    const group = (node.children || []).length || (node.links || []).length;
    const caption = showTheme ? nameOf(value) : node.desc || (group ? '可分别设置下级' : nameOf(value));
    return '<div class="mt-ext-row"><button type="button" class="mt-ext-name" data-mt-item="' + node.path + '">' +
      swatch(paletteColor(value.preset, value.colors)) + '<span><strong>' + UI.esc(node.name) + '</strong><small>' + UI.esc(caption) + '</small></span></button>' +
      '<button type="button" class="mt-ext-edit" data-mt-edit="' + node.path + '" aria-label="更改' + UI.esc(node.name) +
      '主题">更改主题</button>' + previewIcon(node) + '</div>';
  }

  function previewList(title, nodes) {
    return '<div class="mt-external-list"><h3>' + title + '</h3>' +
      nodes.map(function (node) { return previewRow(node, true); }).join('') + '</div>';
  }

  function homeCardNodes() {
    return [theme.node('home/showcase'), ...theme.node('share/homecards').links.map(theme.node)];
  }

  function previewLink(node) {
    const go = node.go || 'home';
    if (go.startsWith('url:')) return go.slice(4);
    if (go.startsWith('page:')) return 'index.html?frame=0&themeView=' + encodeURIComponent(go.slice(5));
    if (go === 'withdraw') return 'index.html?frame=0&themeView=withdraw';
    if (go === 'sign') return 'index.html?frame=0&themeLayer=sign';
    const part = node.path.startsWith('home/') ? node.path.split('/')[1] : '';
    if (go.startsWith('home:') && part) return 'index.html?frame=0&themePart=' + encodeURIComponent(part);
    const layer = { drawer:'drawer', sheet:'sheet', popup:'popup' }[go];
    return 'index.html?frame=0' + (layer ? '&themeLayer=' + layer : '');
  }

  function highlightPreview(frame, node) {
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    if (!doc || !win || doc.location.origin !== root.location.origin) return;
    const part = node.path.split('/');
    const layout = win.MemberLayout;
    if (layout && node.path === 'home/showcase' && !doc.querySelector(node.sel)) {
      const next = layout.get();
      const id = next.slots.find(Boolean) || 'beauty';
      next.slots = next.slots.map(function (card) { return card === id ? null : card; });
      next.slots[0] = id;
      layout.apply(next, false);
    } else if (layout && part[0] === 'home' && part[2]) {
      const next = layout.get();
      const slot = part[1] === 'gift' ? 2 : part[2] === 'items' ? 3 : part[1] === 'beauty' ? 0 : -1;
      if (slot >= 0) {
        next.slots = next.slots.map(function (id) { return id === part[1] ? null : id; });
        next.slots[slot] = part[1];
        const section = slot === 2 ? 'foot' : slot === 3 ? 'twin' : 'top';
        if (!next.order.includes(section)) next.order.push(section);
        layout.apply(next, false);
      }
    } else if (layout && ['home/wallet','home/notice','home/board'].includes(node.path)) {
      const next = layout.get();
      if (!next.order.includes(part[1])) { next.order.push(part[1]); layout.apply(next, false); }
    }
    if (node.path === 'records/bill/bdetail') doc.querySelector('#pageBill .bl-list [data-no]')?.click();
    if (node.path === 'home/sign' && win.MemberSignPop) win.MemberSignPop.open();

    if (!node.sel || node.depth < 2) return;
    const selector = node.path === 'home/gift/claim' ? '#pageHome [data-block="gift"] .gm-btn' : node.sel;
    const target = Array.from(doc.querySelectorAll(selector)).find(function (el) {
      return el.getClientRects().length && win.getComputedStyle(el).visibility === 'visible';
    });
    if (target) {
      target.classList.add('mt-focused-part');
      target.scrollIntoView({ block:'center' });
    }
  }

  function openDetailPreview(target) {
    if (document.querySelector('.mt-preview-modal')) return;
    const node = theme.node(target === 'home-background' ? 'home' : target) || theme.node('home');
    const url = new URL(previewLink(node), location.href);
    url.searchParams.set('themePreview', '1');
    const title = target === 'home-background' ? '主页背景色' : node.name;
    const draft = screen === 'unified' && !draftApplied ? pending : null;
    const opener = document.activeElement;
    const drawer = document.createElement('dialog');
    drawer.className = 'mt-preview-modal';
    drawer.setAttribute('aria-labelledby', 'mtPreviewTitle');
    drawer.innerHTML = '<header class="mt-preview-bar"><button type="button" class="mt-preview-close" data-mt-preview-close aria-label="关闭预览">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6.5 6.5 11 11m0-11-11 11"/></svg>' +
      '</button><h2 id="mtPreviewTitle">' + UI.esc(draft ? title + ' · ' + nameOf(draft) + '试配' : title) + '</h2></header>' +
      '<div class="mt-preview-window" aria-busy="true"><span class="mt-preview-loading" role="status">正在加载预览</span>' +
      '<iframe title="' + UI.esc(title) + '的全屏预览"></iframe></div>';
    const frame = drawer.querySelector('iframe');
    const pane = drawer.querySelector('.mt-preview-window');
    frame.addEventListener('load', function () {
      const doc = frame.contentDocument;
      if (!doc || doc.location.href === 'about:blank') return;
      const style = doc.createElement('style');
      style.textContent = '.ld-tab,.sp-fab,#demoFab,#demo,.dm-fab,.demo-fab,.demo-wrap' + (node.path === 'home/sign' ? '' : ',.sp-mask') +
        '{display:none!important}.mt-focused-part{outline:2px solid #a46179!important;outline-offset:-2px!important;scroll-margin:12px}';
      doc.head.appendChild(style);
      if (draft) frame.contentWindow.MemberTheme?.previewUnified(draft);
      highlightPreview(frame, node);
      const stop = function (event) { event.preventDefault(); event.stopImmediatePropagation(); };
      doc.addEventListener('click', stop, true);
      doc.addEventListener('submit', stop, true);
      doc.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') { event.preventDefault(); drawer.close(); }
      });
      pane.removeAttribute('aria-busy');
      pane.querySelector('.mt-preview-loading')?.remove();
    });
    frame.src = url.href;
    drawer.querySelector('[data-mt-preview-close]').addEventListener('click', function () { drawer.close(); });
    drawer.addEventListener('close', function () {
      drawer.remove();
      if (opener && opener.isConnected) opener.focus({ preventScroll:true });
    });
    document.body.appendChild(drawer);
    drawer.showModal();
  }

  function recordShortcuts() {
    const links = ['records/withdraw/wallet','records/withdraw/cash','records/detail/gift','records/detail/presale',
      'records/detail/special','records/detail/lottery','records/detail/signin','records/detail/show'];
    return previewList('钱包与记录', links.map(theme.node));
  }

  function currentPreview() {
    const isHome = previewArea === 'home';
    const isRecords = previewArea === 'records';
    const previewPath = isHome ? 'home' : isRecords ? 'records/bill' : 'share/external/special';
    const headerPath = isHome ? 'home/top' : previewPath;
    const cardPath = isHome ? 'home/wallet' : isRecords ? 'records/bill/bhero' : previewPath;
    const header = theme.effective(headerPath).colors;
    const card = theme.effective(cardPath).colors;
    const featured = document.querySelector('#pageHome .hm-blocks > .is-top:not(.is-top2)');
    const featuredId = featured ? featured.dataset.block : 'beauty';
    const showcase = isHome ? theme.effective('home/showcase') : null;
    const hero = showcase ? showcase.colors : card;
    const base = isHome ? theme.getHomeBackground() : theme.effective(previewPath).colors.bg;
    const content = isHome ? ['妮采专柜', '会员专享', theme.node('home/' + featuredId).name, '我的钱包', '立即提现'] :
      isRecords ? ['我的佣金记录', '我的钱包', '可提现余额', '分享佣金', '查看记录'] :
      ['今日特价', '会员专享', '门店精选好物', '活动详情', '查看特价'];
    const sampleStyle = showcase && theme.usesLightShowcase(showcase) ? ' is-mist-hero' : !isRecords && !isHome ? ' is-share' : '';
    const styles = [
      '--sample-bg:' + base, '--sample-title:' + header.ink, '--sample-pale:' + theme.tokens(header)['--brand-50'],
      '--sample-primary:' + hero.d, '--sample-accent:' + hero.a, '--sample-light:' + hero.l,
      '--sample-action:' + card.d, '--sample-hero-bg:' + hero.bg, '--sample-hero-ink:' + hero.ink
    ].map(UI.esc).join(';');

    return '<section class="mt-card mt-current" aria-labelledby="mtCurrentTitle"><h2 id="mtCurrentTitle">当前配色预览</h2>' +
      '<div class="mt-current-tabs" role="group" aria-label="选择要预览的页面">' +
      PREVIEW_AREAS.map(function (entry) {
        return '<button type="button" data-mt-preview="' + entry[0] + '" aria-pressed="' + (entry[0] === previewArea) + '">' + entry[1] + '</button>';
      }).join('') + '</div><div class="mt-sample' + sampleStyle + '" style="' + styles + '">' +
      '<div class="mt-sample-head">' + content[0] + '</div>' +
      '<div class="mt-sample-hero"><span>' + content[1] + '</span><b>' + content[2] + '</b></div>' +
      '<div class="mt-sample-row"><span>' + content[3] + '</span><b>' + content[4] + '</b></div></div>' +
      button('打开详细预览 ›', 'open-preview', 'ghost mt-open-preview') +
      (isHome ? previewList('主页卡片', homeCardNodes()) : isRecords ? recordShortcuts() :
        previewList('五个外链页面', theme.node('share/external').children)) + '</section>';
  }

  function uniformPalette() {
    const values = theme.SCOPES.map(function (scope) { return theme.effective(scope.id); });
    const first = values[0];
    const uniform = !theme.countBelow('all') && theme.getHomeBackground() === first.colors.bg &&
      values.every(function (value) { return value.preset === first.preset && JSON.stringify(value.colors) === JSON.stringify(first.colors); });
    return uniform ? first : null;
  }

  function menu() {
    const uniform = uniformPalette();
    return feedback() + '<div class="mt-intro"><h2>把会员中心换成喜欢的颜色</h2><p>选一套一起换，或者只改你想改的地方。</p></div>' +
      '<div class="mt-stack">' +
      row('统一配色', uniform ? nameOf(uniform) + ' · 所有页面' : '给主页、记录和分享链接用同一套颜色', 'unified', uniform ? paletteColor(uniform.preset, uniform.colors) : 'linear-gradient(135deg,#c74d66 47%,#8365c7 53%)') +
      row('主页背景色', currentBackground(theme.getHomeBackground()), 'background', theme.getHomeBackground()) +
      row('分别配色', '可单独设置页面、卡片或按钮', 'scope', '') + '</div>' + currentPreview();
  }

  function background() {
    const selected = theme.getHomeBackground();
    return '<section class="mt-card"><h2>主页背景色</h2><p>更换卡片背后的底色，立即应用到主页。</p>' + feedback() + backgroundSample(selected, theme.effective('home').colors) +
      '<div class="mt-presets mt-backgrounds">' + BACKGROUNDS.map(function (choice) {
        return '<button type="button" class="mt-choice" data-mt-bg="' + choice[0] + '" aria-pressed="' + (choice[0] === selected) + '">' +
          swatch(choice[0]) + '<span>' + choice[1] + '</span></button>';
      }).join('') + '</div>' + colorInput('home-background', '自选主页背景色', selected) +
      '<div class="mt-actions">' + button('跟随主页主题', 'clear-bg', 'ghost') + button('去主页看看', 'look-home') + '</div></section>';
  }

  function unifiedPreview() {
    const targets = [['home','看主页'],['records/bill','看记录'],['share/external/special','看活动页']];
    return '<section class="mt-draft"><div class="mt-draft-head"><h3>试配预览</h3><span>' +
      (pending ? nameOf(pending) + (draftApplied ? ' · 已应用' : ' · 待应用') : '选预设或自定义配色') + '</span></div>' +
      (pending ? '<div class="mt-draft-palette">' + [['bg','背景'],['p','按钮'],['a','强调色']].map(function (value) {
        return '<div>' + swatch(pending.colors[value[0]]) + '<span>' + value[1] + '</span></div>';
      }).join('') + '</div>' : '') +
      '<div class="mt-draft-links">' + targets.map(function (entry) {
        return '<button type="button" data-mt-peek="' + entry[0] + '"' + (pending ? '' : ' disabled') + '>' +
          PREVIEW_ICON + '<span>' + entry[1] + '</span></button>';
      }).join('') + '</div></section>';
  }

  function unified() {
    const base = (pending || theme.effective('home')).colors;
    const fields = [['bg','页面背景色'], ['p','按钮与主色'], ['ink','文字颜色'], ['surface','活动卡片底色'],
      ['a','强调色'], ['l','渐变浅色'], ['d','渐变深色']];
    const custom = '<div class="mt-unified-custom"><button type="button" class="mt-row mt-unified-toggle" data-mt="unified-colors" ' +
      'aria-expanded="' + unifiedColorsOpen + '" aria-controls="mtUnifiedColors"><span><strong>自定义配色</strong>' +
      '<small>点色块调整背景、按钮、文字等颜色</small></span><i class="mt-chev" aria-hidden="true"></i></button>' +
      '<div id="mtUnifiedColors" class="mt-unified-fields"' + (unifiedColorsOpen ? '' : ' hidden') + '><div class="mt-colors">' +
      colorFields(fields, base) + '</div></div></div>';
    return '<section class="mt-card"><h2>统一配色</h2><p>选预设或自己调色，预览满意后再应用到全部。</p>' +
      grid(pending?.preset) + custom + unifiedPreview() + feedback() +
      '<div class="mt-actions">' + button('恢复全部默认', 'reset-all', 'ghost') +
      '<button type="button" class="mt-btn" data-mt="apply-all"' + (pending && !draftApplied ? '' : ' disabled') + '>应用到全部</button></div></section>';
  }

  const SCOPE_FEATURES = {
    home: { title:'主页', text:'顶栏、钱包、活动卡片', tone:'rose',
      icon:'<path d="m3.5 10 8.5-6.5 8.5 6.5M6 9v11h4v-5h4v5h4V9"/>' },
    records: { title:'记录与设置', text:'领取记录、佣金、个人资料', tone:'oat',
      icon:'<rect x="5" y="4" width="14" height="16" rx="2.4"/><path d="M9 8h6m-6 4h6m-6 4h3"/>' },
    share: { title:'活动与分享', text:'外链页面、主页卡片', tone:'plum',
      icon:'<path d="M12 6h7v7m0-7-9 9m6-3v6a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1h6"/>' }
  };
  function scopeCover() {
    return '<section class="mt-atelier" aria-labelledby="mtAtelierTitle"><div class="mt-atelier-head"><h2 id="mtAtelierTitle">分别配色</h2>' +
      '<p>想换整个分类，就点「更改主题」。想只改其中一处，就点「细分设置」。</p></div>' +
      PREVIEW_AREAS.map(function (area) {
        const key = area[0];
        const item = SCOPE_FEATURES[key];
        const value = theme.effective(key);
        const colors = value.colors;
        return '<article class="mt-feature is-' + item.tone + '"><div class="mt-feature-summary"><i class="mt-feature-icon" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' + item.icon + '</svg></i>' +
          '<div class="mt-feature-copy"><strong>' + item.title + '</strong><small>' + item.text + '</small></div>' +
          '<span class="mt-feature-swatches" aria-label="当前配色">' + swatch(paletteColor(value.preset, colors)) + swatch(colors.bg) + swatch(colors.a) + '</span></div>' +
          '<div class="mt-feature-actions"><button type="button" class="mt-change" data-mt-edit="' + key + '">更改主题</button>' +
          '<button type="button" class="mt-feature-children" data-mt-item="' + key + '">细分设置</button>' +
          '<button type="button" class="mt-feature-preview" data-mt-peek="' + key + '" aria-label="预览' + item.title +
          '">' + PREVIEW_ICON + '<span>预览</span></button></div></article>';
      }).join('') + '<button type="button" class="mt-atelier-help" data-mt="help">' + HELP_ICON + '使用帮助</button></section>';
  }

  function scope() {
    if (path === 'all') return scopeCover();
    const current = theme.node(path);
    const list = path === 'share/homecards' ? homeCardNodes() :
      [...(current.children || []), ...(current.links || []).map(theme.node)];
    const trail = [];
    for (let n = current; n && n.path !== 'all'; n = n.parent) trail.unshift(n);
    const crumbs = '<nav class="mt-trail" aria-label="当前位置"><button type="button" data-mt-path="all">全部位置</button>' +
      trail.map(function (node) { return '<button type="button" data-mt-path="' + node.path + '">' + node.name + '</button>'; }).join('') + '</nav>';
    const secondary = path === 'share' ? list.find(function (node) { return node.id === 'sheet'; }) : null;
    const description = path === 'share/external' ? '让五个活动页面一起换色。' : '让这个分类下的项目一起换色。';
    return '<section class="mt-card"><h2>' + current.name + '</h2>' + crumbs +
      '<div class="mt-group-theme"><div><strong>整个分类的主题</strong><small>' + description + '</small></div>' +
      '<button type="button" class="mt-change" data-mt-edit="' + path + '">更改主题</button>' + previewIcon(current) + '</div>' +
      '<h3 class="mt-subheading">细分设置</h3><p class="mt-group-guide">想只改一处，就选下面对应的项目。</p>' +
      '<div class="mt-activity-groups">' + list.filter(function (node) { return node !== secondary; }).map(function (node) { return previewRow(node); }).join('') + '</div>' +
      (secondary ? '<div class="mt-secondary">' + previewRow(secondary) + '</div>' : '') + '</section>';
  }

  const SAMPLE_COPY = {
    special:['产品 · 项目','去抢购'], presale:['先订后领 · 名额有限','去预订'], gift:['本月会员礼品','免费领取'],
    beauty:['门店护理体验','立即参与'], lottery:['每日抽奖机会','去抽奖'], claim:['领取资格与剩余名额','免费领取'],
    head:['本月会员礼品','12月'], acts:['到店领取','礼品详情'], tabbar:['首页 · 我的佣金记录','我的查询记录'],
    top:['妮采专柜 · 营业中','切换门店'], shop:['营业中 · 门店详情','切换门店'], me:['个人中心','我的资料'],
    notice:['门店营业与活动通知','查看'], wallet:['可提现余额','立即提现'], bhero:['可提现余额','提现'],
    bfilter:['按类型与日期筛选','近30天'], blist:['分享佣金到账明细','查看详情'], bdetail:['佣金入账','返回记录'],
    rhero:['待核销 / 审核中','查看'], rgrid:['活动和消费记录','查看记录'], sign:['答对一题领签到奖励','立即签到'],
    points:['用积分兑换礼品','查看礼品'], sheet:['微信好友 · 朋友圈','活动二维码'],
    showcase:['首页上方的第一张大图','立即参与']
  };
  function inlinePreview(node) {
    const colors = theme.effective(node.path).colors;
    const id = node.path.split('/').pop();
    const base = node.path === 'home' ? theme.getHomeBackground() : colors.bg;
    const styles = ['--inline-bg:' + base, '--inline-surface:' + (colors.surface || '#fff'),
      '--inline-dark:' + colors.d, '--inline-main:' + colors.p, '--inline-ink:' + colors.ink].map(UI.esc).join(';');
    const copy = node.path.startsWith('records/detail/') ? ['活动与领取记录','查看详情'] :
      SAMPLE_COPY[id] || ['当前配色示意','查看效果'];
    const picture = { special:'serum', presale:'cream', gift:'cleanser', beauty:'serum', lottery:'giftbox', points:'mask' }[id];
    return '<section class="mt-card mt-inline-card" aria-label="' + UI.esc(node.name) + '的配色示意"><div class="mt-inline-title"><h2>当前效果</h2>' +
      '<button type="button" class="mt-ext-peek" data-mt-peek="' + node.path + '">放大预览</button></div>' +
      '<div class="mt-inline-stage" style="' + styles + '"><div class="mt-inline-sample">' +
      (picture && !node.path.startsWith('records/') ? '<img src="assets/draw/real/' + picture + '.png" alt="">' : '') +
      '<div><strong>' + UI.esc(node.name) + '</strong><small>' + UI.esc(copy[0]) + '</small></div><span>' + UI.esc(copy[1]) + '</span></div></div></section>';
  }

  function detail() {
    const current = theme.node(path);
    const chosen = theme.effective(path);
    const custom = screen === 'custom';
    const fields = path === 'share/external' || path.startsWith('share/external/') ?
      COLORS : COLORS.filter(function (field) { return field[0] !== 'surface'; });
    const chosenName = nameOf(chosen);
    const under = theme.countBelow(path);
    const group = current.children || path === 'share/homecards';
    const note = group ? '选一套配色，整个分类和已单独设色的下级都会一起换色。' : current.desc;
    return '<section class="mt-card"><h2>' + current.name + '</h2><p>' +
      (theme.own(path) ? '当前配色 · ' + chosenName : '当前生效 · ' + chosenName) + '</p>' +
      (note ? '<p class="mt-branch-note">' + UI.esc(note) + '</p>' : '') + feedback() +
      (custom ? '<div class="mt-colors">' + colorFields(fields, chosen.colors) + '</div><div class="mt-reset">' + button(current.depth === 1 ? '恢复默认' : '跟随上一级', 'clear', 'ghost') +
      (under ? button('下级 ' + under + ' 处改回跟随', 'clear-below', 'ghost') : '') + '</div>' :
      grid(chosen.preset) + row('自定义与恢复', '调整每个颜色，或恢复默认配色', 'custom', '')) +
      '<div class="mt-actions">' + button(custom ? '返回配色' : '换位置', custom ? 'choose' : 'scope-current', 'ghost') + button('预览当前效果', 'look') +
      '</div></section>' + inlinePreview(current);
  }

  function render() {
    const content = { menu, background, unified, scope, detail, custom: detail };
    const resets = { menu:'reset-all', background:'clear-bg', detail:'clear', custom:'clear' };
    const reset = resets[screen];
    const tools = screen === 'scope' || screen === 'unified' ? '' : '<nav class="mt-tools" aria-label="配色工具">' +
      '<button type="button" data-mt="preview">' + PREVIEW_ICON + '预览</button>' +
      '<button type="button" data-mt="help">' + HELP_ICON + '使用帮助</button>' +
      (reset ? '<button type="button" class="mt-reset-tool" data-mt="' + reset + '">' + RESET_ICON + '恢复默认</button>' : '') + '</nav>';
    page.innerHTML = '<header class="mt-head"><button type="button" class="mt-back" data-mt="back" aria-label="返回">' + BACK +
      '</button><h1>主题配色</h1></header><main class="mt-body">' + tools + content[screen]() + '</main>';
  }

  function remember(key) {
    if (key === 'home-background') {
      const previous = theme.get().homeBackground;
      undo = function () { theme.setHomeBackground(previous); };
    } else {
      const previous = theme.get();
      undo = function () { theme.restore(previous); };
    }
  }

  function transition(next) {
    screen = next;
    undo = null;
    message = '';
    render();
    root.scrollTo(0, 0);
    page.querySelector('h1').setAttribute('tabindex', '-1');
    page.querySelector('h1').focus({ preventScroll: true });
  }

  function flash(target) {
    if (!target || target.hidden || !target.getClientRects().length) return;
    const reduce = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    if (!reduce) {
      target.classList.add('th-flash');
      setTimeout(function () { target.classList.remove('th-flash'); }, 2200);
    }
  }

  function look(node) {
    const go = node ? node.go : 'home';
    root.goHome(true);
    if (go === 'home') return;
    if (go.startsWith('home:')) return flash(document.querySelector('#pageHome ' + go.slice(5)));
    if (go.startsWith('url:')) return location.assign(go.slice(4));
    if (go.startsWith('page:')) {
      const key = go.slice(5);
      if (key === 'showList' && root.MemberShow) return root.MemberShow.openRecords();
      if (key === 'records' || key === 'points') return UI.open(key);
      return root.openPage(key);
    }
    if (go === 'drawer' && root.MemberDrawer) {
      root.MemberDrawer.open();
      flash(document.querySelector(node.sel));
    } else if (go === 'sign' && root.MemberSignPop) root.MemberSignPop.open();
    else if (go === 'withdraw' && root.MemberWallet) root.MemberWallet.withdraw();
    else if (go === 'popup' && root.MemberMine) root.MemberMine.act('kefu');
    else if (go === 'sheet' && root.MemberShare) root.MemberShare.open({ title:'妮采会员礼盒', desc:'会员每月免费领取', img:'assets/draw/real/giftbox.png' });
  }

  function help() {
    UI.dialog('<h3>怎么换颜色？</h3><p class="mu-sub">「统一配色」可先试看三个页面。用「分别配色」时，点「更改主题」换整个分类，点「细分设置」只找想改的页面、卡片或按钮。</p><button type="button" class="mu-btn" data-close>知道了</button>');
  }

  function confirmChange(label, text, next) {
    const dialog = UI.dialog('<h3>' + label + '</h3><p class="mu-sub">' + text +
      '</p><div class="mu-btns"><button type="button" class="mu-btn ghost" data-close>取消</button><button type="button" class="mu-btn" data-mt-confirm>确认</button></div>');
    dialog.querySelector('[data-mt-confirm]').addEventListener('click', function () { dialog.remove(); next(); });
  }

  function startEditing(next, trigger) {
    const attribute = trigger.hasAttribute('data-mt-edit') ? 'data-mt-edit' : 'data-mt-item';
    editOrigin = { screen:screen, path:path, scroll:root.scrollY, selector:'[' + attribute + '="' + CSS.escape(next) + '"]' };
    path = next;
    transition('detail');
  }

  function leaveEditor() {
    path = editOrigin.path;
    transition(editOrigin.screen);
    root.scrollTo(0, editOrigin.scroll);
    page.querySelector(editOrigin.selector)?.focus({ preventScroll:true });
  }

  function act(value) {
    if (value === 'help') return help();
    if (value === 'preview' || value === 'open-preview') {
      if (screen === 'background') return openDetailPreview('home-background');
      if (screen === 'detail' || screen === 'custom' || (screen === 'scope' && path !== 'all')) return openDetailPreview(path);
      return openDetailPreview(screen === 'unified' || previewArea === 'home' ? 'home' :
        previewArea === 'records' ? 'records/bill' : 'share/external/special');
    }
    if (value === 'undo' && undo) {
      undo();
      undo = null;
      if (screen === 'unified') draftApplied = false;
      message = '已撤销刚才的修改';
      return render();
    }
    if (value === 'back') {
      if (screen === 'menu') {
        root.goHome(true);
        root.MemberDrawer.open();
        const entry = document.querySelector('[data-dw="theme"]');
        if (entry) {
          entry.scrollIntoView({ block:'nearest' });
          entry.focus({ preventScroll:true });
        }
        return;
      }
      if (screen === 'custom') return transition('detail');
      if (screen === 'detail') return leaveEditor();
      if (screen === 'scope' && path !== 'all') { path = theme.node(path).parent.path; return transition('scope'); }
      return transition('menu');
    }
    if (value === 'look') return openDetailPreview(path);
    if (value === 'look-home') return look(null);
    if (value === 'scope') { path = 'all'; return transition('scope'); }
    if (value === 'scope-current') return leaveEditor();
    if (value === 'choose') return transition('detail');
    if (value === 'unified') {
      const current = uniformPalette();
      pending = current?.preset === 'custom' ? current : null;
      draftApplied = !!pending;
      unifiedColorsOpen = false;
      return transition('unified');
    }
    if (value === 'unified-colors') {
      unifiedColorsOpen = !unifiedColorsOpen;
      page.querySelector('#mtUnifiedColors').hidden = !unifiedColorsOpen;
      page.querySelector('[data-mt="unified-colors"]').setAttribute('aria-expanded', String(unifiedColorsOpen));
      return;
    }
    if (value === 'apply-all') return confirmChange('应用统一配色', '将覆盖三处主题、自定义主页背景和已单独设置的颜色。', function () {
      remember('node');
      theme.applyUnified(pending);
      draftApplied = true;
      message = '已应用到全部 · ' + nameOf(pending);
      render();
    });
    if (value === 'reset-all') return confirmChange('恢复全部默认', '清除全部自定义配色和主页背景色。', function () {
      remember('node');
      theme.resetAll(); pending = null; draftApplied = false; message = '已恢复默认配色'; render();
    });
    if (value === 'clear-bg') { remember('home-background'); theme.setHomeBackground(''); message = '主页背景色已跟随主题'; return render(); }
    if (value === 'clear') { remember('node'); theme.clearNode(path); message = '已恢复此项默认配色'; return render(); }
    if (value === 'clear-below') return confirmChange('恢复下级配色', '这一处下面单独设置过的颜色会改回跟随上一级。', function () {
      remember('node'); theme.clearBelow(path); message = '下级已恢复跟随'; render();
    });
    transition(value);
  }

  function open() {
    previewArea = 'home';
    transition('menu');
    root.openPage('theme');
    page.querySelector('h1').focus({ preventScroll: true });
  }

  UI.ready(function () {
    page = document.getElementById('pageTheme');
    if (!page) return;
    page.addEventListener('click', function (event) {
      const target = event.target.closest('[data-mt],[data-mt-path],[data-mt-item],[data-mt-preset],[data-mt-bg],[data-mt-preview],[data-mt-peek],[data-mt-edit]');
      if (!target) return;
      if (target.dataset.mt) return act(target.dataset.mt);
      if (target.dataset.mtEdit) return startEditing(target.dataset.mtEdit, target);
      if (target.dataset.mtPeek) return openDetailPreview(target.dataset.mtPeek);
      if (target.dataset.mtPreview) {
        previewArea = target.dataset.mtPreview;
        page.querySelector('.mt-current').outerHTML = currentPreview();
        page.querySelector('[data-mt-preview="' + previewArea + '"]').focus({ preventScroll:true });
        return;
      }
      if (target.dataset.mtPath) {
        path = target.dataset.mtPath;
        return transition('scope');
      }
      if (target.dataset.mtItem) {
        const node = theme.node(target.dataset.mtItem);
        if (!(node.children && node.children.length || node.links && node.links.length)) return startEditing(node.path, target);
        path = node.path;
        return transition('scope');
      }
      if (target.dataset.mtBg) { remember('home-background'); theme.setHomeBackground(target.dataset.mtBg); message = '主页背景色已更新'; return render(); }
      const id = target.dataset.mtPreset;
      if (screen === 'unified') {
        pending = { preset:id, colors:theme.preset(id) };
        draftApplied = false;
        message = '';
      }
      else {
        remember('node');
        theme.setBranch(path, { preset:id, colors:theme.preset(id) });
        const node = theme.node(path);
        message = (node.children || path === 'share/homecards' ? '此分类和下级已换为' : '已应用') + '「' + theme.preset(id).name + '」';
      }
      render();
    });
    page.addEventListener('input', function (event) {
      const input = event.target;
      const key = input.dataset.mtColor;
      if (!key) return;
      if (screen === 'unified') {
        const base = pending || theme.effective('home');
        pending = { preset:'custom', colors:{ ...base.colors, [key]:input.value } };
        draftApplied = false;
        updateColorInput(input);
        page.querySelector('.mt-draft').outerHTML = unifiedPreview();
        page.querySelector('[data-mt="apply-all"]').disabled = false;
        page.querySelector('[data-mt-preset][aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
        return;
      }
      if (!input.dataset.mtEdited) {
        remember(key);
        input.dataset.mtEdited = '1';
      }
      if (key === 'home-background') {
        theme.setHomeBackground(input.value);
        page.querySelector('.mt-bg-sample').style.setProperty('--bg-sample', input.value);
      } else {
        const value = theme.effective(path);
        value.colors[key] = input.value;
        value.preset = 'custom';
        theme.setBranch(path, value);
      }
      updateColorInput(input);
      const sample = page.querySelector('.mt-inline-card');
      if (sample) sample.outerHTML = inlinePreview(theme.node(path));
    });
    page.addEventListener('change', function (event) {
      if (screen === 'unified' || !event.target.dataset.mtColor) return;
      message = '自定义颜色已应用';
      render();
    });
    root.MemberThemeSettings = { open:open };
  });
})(window);
