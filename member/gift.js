/* =========================================================
   会员免费领取 · 单独直链 gift.html（12-11）
   开场三幕：① 礼盒顺着光柱从天而降，落地冲击波、法阵亮起，标题逐字浮现
            ② 点礼盒 / 「立即拆开」：光环蓄力、礼盒越抖越凶、盒缝透光、光点往里吸
            ③ 爆开：全屏白闪、盒盖冲天、丝带四散、光芒炸开、金箔与光线四射 + 拆礼音效
   之后同一全屏里礼遇卡翻转登场（镭射光泽、跟手倾斜），左右滑 / 上一个 · 下一个挑选，
   拆礼前检查定位、手机号、会员资料与公众号提示。
   确认礼品后跳转 claim.html?gift=<id> 选择店员，共用 nicai_claim_v3。
   ========================================================= */
(function () {
  'use strict';

  /* 礼品池（演示数据，接入后换成本期真实礼品；id 与 claim-pick.js 一致） */
  const GIFTS = [
    { id: 'cleanser', name: '氨基酸净透洁面乳', size: '100g', feat: '温和洁净不紧绷', price: 68, img: 'assets/gift/cleanser.jpg' },
    { id: 'mist', name: '玻尿酸保湿喷雾', size: '150ml', feat: '随时补水定妆', price: 88, img: 'assets/gift/mist.jpg' },
    { id: 'cream', name: '修护保湿面霜', size: '50g', feat: '舒缓修护屏障', price: 98, img: 'assets/gift/cream.jpg' },
    { id: 'mask', name: '紫光焕亮面膜', size: '5 片装', feat: '提亮透润', price: 79, img: 'assets/draw/real/mask.png' },
    { id: 'serum', name: '臻颜紧致精华液', size: '30ml', feat: '淡纹紧致', price: 128, img: 'assets/draw/real/serum.png' }
  ];
  const KEY = 'nicai_claim_v3', MUTE_KEY = 'nicai_gift_mute';
  const $ = function (id) { return document.getElementById(id); };
  const pad = function (n) { return (n < 10 ? '0' : '') + n; };
  const wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const html = document.documentElement;

  function readState() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function find(id) { for (let i = 0; i < GIFTS.length; i++) if (GIFTS[i].id === id) return i; return -1; }
  function pickable(s) { return !s.claimed && ['login', 'logout', 'none'].indexOf(s.cond || 'login') >= 0; }
  function worth() { const p = GIFTS.map(function (g) { return g.price; }); return '¥' + Math.min.apply(null, p) + '–' + Math.max.apply(null, p); }
  function toast(msg) {
    const t = $('gfToast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 1800);
  }
  function A(el, frames, opt) {
    if (!el || !el.animate || reduce) return { finished: Promise.resolve(), cancel: function () {} };
    return el.animate(frames, opt);
  }

  /* =========================================================
     音效：预制开盒声与 Web Audio 交互音共用左上角的静音开关
     ========================================================= */
  // 在用户手势后启用音效，总开关也能立即截断尚未播放完的余响。
  let ac, output, noise, muted = localStorage.getItem(MUTE_KEY) === '1';
  function audio() {
    if (muted || document.hidden) return null;
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        output = ac.createGain();
        output.connect(ac.destination);
        noise = ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
        const samples = noise.getChannelData(0);
        for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
      }
      if (ac.state==='suspended' || ac.state==='interrupted') ac.resume().catch(()=>{});
      if (!decoding) {
        decoding = true;
        fetch(effectUrl).then(r=>r.arrayBuffer()).then(bytes=>{
          ac.decodeAudioData(bytes, buffer=>{ effectBuffer=buffer; }, ()=>{});
        }).catch(()=>{});
      }
      return ac;
    } catch (_) { return null; }
  }
  function volume() {
    const quiet = muted || document.hidden || ov.hidden;
    if (output) output.gain.value = quiet ? 0 : 1;
    if (quiet) stopEffect();
    ov.querySelector('.go-snd').setAttribute('aria-pressed',String(!muted));
  }
  document.addEventListener('visibilitychange',volume);
  function puff(delay,duration,frequency,level,attack=.002) {
    const a=audio();
    if (!a) return;
    const source=a.createBufferSource(), filter=a.createBiquadFilter(), gain=a.createGain();
    const start=a.currentTime+delay;
    source.buffer=noise;
    filter.type='lowpass'; filter.frequency.value=frequency;
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(level,start+attack);
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
    source.connect(filter); filter.connect(gain); gain.connect(output);
    source.start(start,Math.random()*(1-duration),duration);
  }
  const sfx = {
    tick() { puff(0,.09,2600,.14); },
    flip() { puff(0,.24,2400,.095,.045); }
  };


  // 开场和拆礼共用风铃，盒盖弹起时不再额外发声。
  const effectUrl = 'assets/gift/chime.wav';
  const LID_MS = 1800;
  const openAudio = new Audio(effectUrl);
  openAudio.preload = 'auto';
  let effectBuffer, decoding = false, activeEffect, playId = 0;
  function stopEffect() {
    playId++;
    openAudio.pause();
    if (activeEffect) {
      activeEffect.stop();
      activeEffect = null;
    }
  }
  function playOpenSound(level) {
    stopEffect();
    if (muted || document.hidden || ov.hidden || reduce) return;
    if (effectBuffer && ac.state === 'running') {
      const source = ac.createBufferSource(), gain = ac.createGain();
      source.buffer = effectBuffer;
      gain.gain.value = level;
      source.connect(gain); gain.connect(output);
      activeEffect = source;
      source.onended = () => { if (activeEffect === source) activeEffect = null; };
      source.start();
      return;
    }
    // 自动播放受限时静默跳过，不补播过期音效。
    const id = playId, requested = performance.now();
    function play() {
      if (id !== playId || performance.now()-requested>200) return;
      openAudio.volume = level;
      openAudio.currentTime = 0;
      const p = openAudio.play();
      if (p) p.catch(()=>{});
    }
    try {
      if (window.WeixinJSBridge && WeixinJSBridge.invoke) WeixinJSBridge.invoke('getNetworkType', {}, play);
      else play();
    } catch (_) { play(); }
  }

  /* =========================================================
     粒子（全屏 canvas）：金箔彩带、星光、光线、吸入光点、飘浮金粉
     ========================================================= */
  const cv = $('gfFx'), ctx = cv.getContext && cv.getContext('2d');
  let parts = [], raf = 0, dust = false;
  function fit() {
    if (!ctx) return;
    /* 12-15 卡顿修复：礼花层是发光线条，1 倍分辨率看不出差别；前景金箔最多 1.5 倍 */
    const d = Math.min(window.devicePixelRatio || 1, 1.5);
    fitSky(1);
    cv.width = innerWidth * d; cv.height = innerHeight * d; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  addEventListener('resize', fit);
  const COLORS = ['#ffe3a3', '#f3c86e', '#fff5df', '#ffb3cc', '#f06b9b', '#ffffff', '#c9b8ff'];
  function kick() { if (!raf && ctx) raf = requestAnimationFrame(loop); }
  function confetti(x, y, n, power, spread) {
    if (!ctx || reduce) return;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * (spread || 1.4), v = (power || 1) * (6 + Math.random() * 10), k = Math.random();
      parts.push({ t: k < .55 ? 'rib' : (k < .8 ? 'dot' : 'star'), x: x + (Math.random() - .5) * 30, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2,
        g: .22 + Math.random() * .12, drag: .984, life: 0, max: 90 + Math.random() * 70, r: k < .55 ? 3.5 + Math.random() * 4 : 2 + Math.random() * 2.5,
        rot: Math.random() * 6.28, vr: (Math.random() - .5) * .35, flip: Math.random() * 6.28, c: COLORS[(Math.random() * COLORS.length) | 0] });
    }
    kick();
  }
  function streaks(x, y, n) {
    if (!ctx || reduce) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 14 + Math.random() * 16;
      parts.push({ t: 'streak', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0, drag: .9, life: 0, max: 26 + Math.random() * 14,
        c: Math.random() < .5 ? '#fff6e0' : '#ffd38a' });
    }
    kick();
  }
  function suck(x, y, n) {
    if (!ctx || reduce) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = 130 + Math.random() * 90;
      parts.push({ t: 'suck', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, tx: x, ty: y, life: 0, max: 40 + Math.random() * 20, r: 1.4 + Math.random() * 1.8,
        c: Math.random() < .6 ? '#ffe3a3' : '#ffffff' });
    }
    kick();
  }
  function addDust() {
    parts.push({ t: 'dust', x: Math.random() * innerWidth, y: innerHeight + 10, vx: (Math.random() - .5) * .3, vy: -(.35 + Math.random() * .6), g: 0, drag: 1,
      life: 0, max: 400 + Math.random() * 300, r: .8 + Math.random() * 1.6, c: Math.random() < .7 ? '#ffe3a3' : '#ffffff', ph: Math.random() * 6.28 });
  }
  function star(x, y, r) {
    ctx.beginPath();
    for (let k = 0; k < 8; k++) { const rr = k % 2 ? r * .36 : r, a = k * Math.PI / 4; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
  }
  // 大礼花在礼盒后方绘制，前景金箔仍由 gfFx 负责。时间以毫秒计算，避免低帧率拖慢爆点。
  const sky = $('gfSkyFx'), skyCtx = sky.getContext('2d');
  let shells = [], nextSalvo = 0, salvoIndex = 0;
  function fitSky(d) {
    if (!skyCtx || reduce) return;
    if (fountainCenter && !ov.hidden) fountainCenter = center(ov.querySelector('.go-stage'));
    sky.width = innerWidth*d; sky.height = innerHeight*d;
    skyCtx.setTransform(d,0,0,d,0,0);
    skyCtx.globalCompositeOperation = 'lighter';
    skyCtx.lineCap = 'round';
  }
  function shell(x, y, radius, delay, rose, count) {
    if (reduce || !skyCtx) return;
    const rays = [];
    for (let i=0; i<count; i++) {
      const a = (i+Math.random()*.7)*2*Math.PI/count;
      const r = radius*(i%3===0 ? .38+Math.random()*.35 : .78+Math.random()*.26);
      rays.push({dx:r*Math.cos(a),dy:r*Math.sin(a),fall:radius*(.38+Math.random()*.28),
        time:1100+Math.random()*650, width:.8+Math.random()*1.15, seed:Math.random()*6.28});
    }
    shells.push({x,y,start:performance.now()+delay,radius,rays,rose});
    kick();
  }
  function salvo(finale) {
    if (reduce || !skyCtx) return;
    const c = center(actor()), w = Math.min(innerWidth,480), h = Math.min(w,innerHeight*.46);
    const sign = salvoIndex++ % 2 ? -1 : 1;
    const y = c.y-h*.23;
    if (finale) {
      shells = [];
      shell(c.x,c.y,w*.95,0,false,76);
      shell(c.x-w*.34,y,w*.48,170,true,40);
      shell(c.x+w*.34,y,w*.48,250,false,40);
      shell(c.x-w*.37,c.y+h*.27,w*.4,420,false,30);
      shell(c.x+w*.37,c.y+h*.27,w*.4,480,true,30);
    } else {
      shell(c.x-sign*w*.30,y-h*.04,w*.43,0,false,66);
      shell(c.x+sign*w*.30,y-h*.04,w*.43,85,true,66);
      shell(c.x,c.y,w*.69,340,false,104);
      nextSalvo = performance.now()+2500;
    }
  }
  /* 等待拆礼时的氛围：左右上方交替轻轻开一朵小礼花，节奏慢、不抢礼盒 */
  function ambientShell(now) {
    const c = center(actor()), w = Math.min(innerWidth, 480);
    const side = salvoIndex++ % 2 ? -1 : 1;
    shell(c.x + side * w * (.26 + Math.random() * .1), c.y - w * (.32 + Math.random() * .08), w * (.2 + Math.random() * .06), 0, Math.random() < .5, 44);
    nextSalvo = now + 4300 + Math.random() * 1200;
  }
  // 两道金色喷泉自礼盒底座向外展开。只在开场渲染，不遮挡授权和选礼。
  const sparks = Array.from({length:120}, (_,i)=>({
    side:i%2 ? 1 : -1, start:Math.random(), reach:.09+Math.random()*.33,
    height:.23+Math.random()*.76, life:980+Math.random()*890,
    size:.68+Math.random()*1.32, bright:i%9===0
  }));
  let fountainStart=0, fountainCenter=null;
  function drawFountains(g, now) {
    const w=Math.min(innerWidth,480), h=Math.min(w,innerHeight*.43);
    const cx=fountainCenter.x, cy=fountainCenter.y;
    const time=now-fountainStart;
    const surge=.5+.5*Math.cos((time-650)*Math.PI/1250);
    const fade=Math.min(1,Math.max(0,(time-240)/300))*Math.min(1,Math.max(0,(4200-time)/1400));
    const base=Math.min(innerWidth*.26,105,innerHeight*.16);
    const y0=cy+base*.88;
    for (const side of [-1,1]) {
      const x=cx+side*base*.9;
      const bloom=g.createRadialGradient(x,y0,0,x,y0,w*.28);
      bloom.addColorStop(0,'#fff4bc'); bloom.addColorStop(.19,'#ffba43');
      bloom.addColorStop(.5,'#fa632642'); bloom.addColorStop(1,'transparent');
      g.fillStyle=bloom; g.globalAlpha=fade*(.52+.48*surge);
      g.fillRect(x-w*.28,y0-w*.28,w*.56,w*.56);
    }
    /* 12-15 卡顿修复：喷泉火花也合成路径一次描边（原来每颗火花单独 stroke + fillRect） */
    const hot = new Path2D(), warmP = new Path2D(), heads = new Path2D();
    let aSum = 0, wSum = 0, n = 0;
    for (const p of sparks) {
      const t=(time/p.life+p.start)%1;
      const high=h*p.height*(.57+.18*surge);
      const x=cx+p.side*(base*.9+w*p.reach*t);
      const y=y0-high*t*(4-4*t);
      const length=Math.min(t/.069,(1-t)**2);
      const path = p.bright ? hot : warmP;
      path.moveTo(x,y);
      path.lineTo(x-p.side*w*p.reach*.069*length,y+high*.25*(1-2*t)*length);
      heads.rect(x-1,y-1,p.size,p.size);
      if(p.bright){ const r=p.size*(2+surge); heads.rect(x-.55,y-r,1.1,2*r); heads.rect(x-r,y-.55,2*r,1.1); }
      aSum += (1-t*t); wSum += p.size*(1-t*.55); n++;
    }
    g.globalAlpha = fade*aSum/n*.86;
    g.lineWidth = wSum/n;
    g.strokeStyle = '#ffb149'; g.stroke(warmP);
    g.strokeStyle = '#fffae0'; g.stroke(hot);
    g.fillStyle = '#fff9d6'; g.fill(heads);
  }
  function drawSky(now) {
    if (reduce || !skyCtx) return;
    if (phase==='ready' && now>=nextSalvo) ambientShell(now);
    /* 两侧喷泉只在开场爆点那几秒喷，之后收掉，避免一直高强度 */
    const fountains = fountainCenter && (phase==='intro' || phase==='ready') && now - fountainStart < 4200;
    if (!shells.length && !fountains) return;
    const g = skyCtx;
    g.clearRect(0,0,innerWidth,innerHeight);
    if (fountains) drawFountains(g,now);
    shells = shells.filter(s=>now-s.start<1800);
    for (const s of shells) {
      const age = now-s.start;
      if (age<0) continue;
      const color = s.rose ? '#ff819b' : '#ffae44';
      if (false) {   // 12-15：礼花不再画圆形光晕（客户觉得开场圆圈多余）
        const r = s.radius*(.34+age/710);
        const halo = g.createRadialGradient(s.x,s.y,0,s.x,s.y,r);
        halo.addColorStop(0,'#fff9c9'); halo.addColorStop(.24,color); halo.addColorStop(1,'transparent');
        g.globalAlpha = (1-age/780)**2;
        g.fillStyle = halo; g.fillRect(s.x-r,s.y-r,r*2,r*2);
      }
      /* 12-15 卡顿修复：同一朵礼花的光线合成一条路径、两种颜色各描一次，亮点也合成一次填充
         （原来每条光线单独 stroke + 4 个 fillRect，一朵 100 条就是 500 次绘制） */
      const warm = new Path2D(), main = new Path2D(), dots = new Path2D();
      let aSum = 0, wSum = 0, live = 0;
      for (const p of s.rays) {
        const t = age/p.time;
        if (t>=1) continue;
        const d = 1-(1-t)**4, tail = Math.max(0,t-.21*(1-t));
        const dist = 1-(1-tail)**4;
        const x=s.x+p.dx*d, y=s.y+p.dy*d+p.fall*t*t;
        const path = p.seed>3 ? warm : main;
        path.moveTo(s.x+p.dx*dist,s.y+p.dy*dist+p.fall*tail*tail);
        path.lineTo(x,y);
        dots.rect(x-1,y-1,2,2);
        if(p.seed>5.2){ const r=5*(1-t*t); dots.rect(x-r,y-.6,2*r,1.2); dots.rect(x-.6,y-r,1.2,2*r); }
        aSum += (1-t*t); wSum += p.width*(1.4-t); live++;
      }
      if (!live) continue;
      g.globalAlpha = Math.min(1, aSum/live*.92*(.9+.1*Math.cos(age*.022)));
      g.lineWidth = wSum/live;
      g.strokeStyle = '#ffe5a8'; g.stroke(warm);
      g.strokeStyle = color; g.stroke(main);
      g.fillStyle = '#fff6d6'; g.fill(dots);
    }
  }

  function loop(now) {
    if (dust) drawSky(now);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (dust && !reduce && parts.filter(function (p) { return p.t === 'dust'; }).length < 42 && Math.random() < .35) addDust();
    parts = parts.filter(function (p) { return p.life < p.max && p.y < innerHeight + 40 && p.y > -60; });
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]; p.life++;
      let alpha = p.life > p.max * .7 ? 1 - (p.life - p.max * .7) / (p.max * .3) : 1;
      ctx.save();
      if (p.t === 'suck') {
        const k = p.life / p.max; p.x += (p.tx - p.x) * (.04 + k * .12); p.y += (p.ty - p.y) * (.04 + k * .12);
        ctx.globalAlpha = Math.min(1, k * 3) * (1 - k * .5); ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
      } else if (p.t === 'streak') {
        p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx; p.y += p.vy;
        ctx.globalAlpha = alpha * .85; ctx.strokeStyle = p.c; ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 4, p.y - p.vy * 4); ctx.stroke();
      } else if (p.t === 'dust') {
        p.ph += .03; p.x += p.vx + Math.sin(p.ph) * .25; p.y += p.vy;
        alpha = Math.min(1, p.life / 40) * (.45 + Math.sin(p.ph * 2) * .35);
        ctx.globalAlpha = Math.max(0, alpha); ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
      } else {
        p.vx *= p.drag; p.vy = p.vy * p.drag + p.g; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.flip += .17;
        ctx.globalAlpha = Math.max(0, alpha); ctx.fillStyle = p.c; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        if (p.t === 'rib') { ctx.scale(1, Math.abs(Math.cos(p.flip)) + .12); ctx.fillRect(-p.r, -p.r * .42, p.r * 2, p.r * .84); }
        else if (p.t === 'dot') { ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 6.29); ctx.fill(); }
        else { star(0, 0, p.r * 2.3); }
      }
      ctx.restore();
    }
    raf = (parts.length || dust) ? requestAnimationFrame(loop) : 0;
    if (!raf) ctx.clearRect(0, 0, innerWidth, innerHeight);
  }

  /* =========================================================
     礼遇卡
     ========================================================= */
  function miniHTML(g, i, tag) {
    return '<' + tag + ' class="mini"' + (tag === 'button' ? ' type="button" data-gf="card" data-i="' + i + '" aria-label="挑选' + g.name + '"' : '') + '>' +
      '<span class="mc"><span class="mw"><img src="' + g.img + '" alt="" loading="lazy"></span>' +
      '<span class="mn">' + g.name + '</span><span class="mp">VALUE ¥' + g.price + '</span></span></' + tag + '>';
  }
  function cardHTML(g, i) {
    return '<div class="gc" data-i="' + i + '"><div class="gc-in">' +
      '<div class="gc-top"><span class="gc-no">NO.' + pad(i + 1) + '</span><span class="gc-tag">MEMBER GIFT</span></div>' +
      '<div class="gc-win"><img src="' + g.img + '" alt="' + g.name + '"></div>' +
      '<p class="gc-name">' + g.name + '</p><p class="gc-spec">' + g.size + ' · ' + g.feat + '</p>' +
      '<div class="gc-foot"><span class="gc-val">价值<b>¥' + g.price + '</b></span><i class="gc-free">0元领</i></div>' +
      '<i class="gc-holo"></i><i class="gc-glare"></i></div></div>';
  }

  /* =========================================================
     活动首页
     ========================================================= */
  function renderPage() {
    const s = readState();
    $('gfCount').textContent = GIFTS.length;
    $('gfWorth').textContent = worth();
    $('gfFan').innerHTML = [GIFTS[0], GIFTS[4], GIFTS[2]].map(function (g, i) { return miniHTML(g, i, 'div'); }).join('');
    $('gfRail').innerHTML = GIFTS.map(function (g, i) { return miniHTML(g, i, 'button'); }).join('');
    const mine = find(s.gift);
    $('gfRail').querySelectorAll('.mini').forEach(function (m, i) { m.classList.toggle('on', i === mine); });
    const cta = $('gfCta'), c = s.cond || 'login';
    cta.disabled = false;
    if (s.claimed || c === 'ok') { cta.dataset.mode = 'detail'; cta.innerHTML = '<span>已领取 · 查看领取详情</span>'; }
    else if (c === 'drawn') { cta.dataset.mode = 'detail'; cta.innerHTML = '<span>已备好 · 去门店领取</span>'; }
    else if (c === 'soldout') { cta.dataset.mode = 'none'; cta.disabled = true; cta.innerHTML = '<span>本期已领完 · 下期再来</span>'; }
    else if (c === 'lost') { cta.dataset.mode = 'none'; cta.disabled = true; cta.innerHTML = '<span>本期未获得 · 下期再来</span>'; }
    else if (mine >= 0) { cta.dataset.mode = 'go'; cta.innerHTML = '<span>继续领取<small>已选：' + GIFTS[mine].name + '</small></span>'; }
    else { cta.dataset.mode = 'open'; cta.innerHTML = '<span>拆礼物 · 免费领</span>'; }
  }
  function goClaim(id) { location.href = 'claim.html?gift=' + encodeURIComponent(id); }

  /* =========================================================
     开场
     ========================================================= */
  const ov = $('gfOpen'), box = ov.querySelector('.go-box'), env = ov.querySelector('.go-env');
  let idx = 0, busy = false, phase = '';
  const STYLE_KEY = 'nicai_gift_style';
  let style = localStorage.getItem(STYLE_KEY) === 'env' ? 'env' : 'box';
  function actor() { return style === 'env' ? env : box; }
  function applyStyle() {
    ov.classList.toggle('style-env', style === 'env');
    $('goTitle').dataset.text = style === 'env' ? '您有一封会员礼邀请函' : '有一份惊喜礼物待拆开';
    $('goSub').textContent = style === 'env' ? '展开邀请函，' + GIFTS.length + ' 款好礼任选 1' : GIFTS.length + ' 款好礼，拆开挑一份带走';
    $('goHint').textContent = style === 'env' ? '点信封或下方按钮，展开邀请函' : '点礼盒或下方按钮，打开你的惊喜';
    splitWords();
  }
  /* 标题逐字 */
  function splitWords() {
    const w = ov.querySelector('.go-words');
    w.innerHTML = Array.from(w.dataset.text || w.textContent).map(function (ch, i) { return '<span class="ch" style="animation-delay:' + (i * 55) + 'ms">' + (ch === ' ' ? '&nbsp;' : ch) + '</span>'; }).join('');
  }

  function center(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function clearAnims(root) { root.querySelectorAll('*').forEach(function (el) { if (el.getAnimations) el.getAnimations().forEach(function (a) { if (!a.animationName && !a.transitionProperty) a.cancel(); }); }); }

  function show() {
    ov.hidden = false;
    volume();
    html.classList.add('gf-on');
    document.body.style.overflow = 'hidden';
    fit(); dust = !reduce; kick();
  }
  function hide() {
    ov.hidden = true;
    shells = []; fountainCenter = null; volume();
    html.classList.remove('gf-on', 'gf-pre');
    document.body.style.overflow = '';
    dust = false; parts = [];
    renderPage();
  }

  /* 第一幕（12-15 重做）：打开链接的第一秒就爆 —— 参考每日签到成功的节奏
     0s     中心聚一团光，光点往里吸
     .36s   礼盒从放大 3 倍旋转着砸下来（简约粉金礼盒，大小不变）
     .7s    砸稳瞬间：全屏白闪 + 三圈冲击波 + 屏幕一震 + 身后 5 朵礼花 + 金箔彩带四射 + 两侧鞭炮一串噼啪 + 音效
     .9s–2.6s 两侧金色喷泉、两波金币雨，标题逐字弹出
     之后  只留慢转光芒、礼盒呼吸摇摆、金粉飘浮，每 5 秒左右一侧开一朵小礼花，不一直高强度 */
  async function intro() {
    phase = 'intro'; busy = true;
    clearAnims(ov);
    ov.classList.remove('is-pick', 'landed');
    box.className = 'go-box';
    env.className = 'go-env';
    applyStyle();
    const act = actor();
    shells = []; fountainCenter = null;
    ov.querySelector('.go-words').classList.remove('on');
    $('goTip1').textContent = '价值 ' + worth() + ' · 到店 0 元领 · 截止 2026.12.31';
    const head = ov.querySelector('.go-s1 .go-head'), foot = ov.querySelector('.go-s1 .go-foot');
    head.style.opacity = '0'; foot.style.opacity = '0'; act.style.opacity = '0';
    $('goRain').innerHTML = '';
    if (reduce) { act.style.opacity = ''; head.style.opacity = ''; foot.style.opacity = ''; landed(act); return; }

    /* ① 聚光 */
    await wait(120);
    const c0 = center(act);
    /* 12-15 客户：开场的「圆圈」不要 —— 不再放中心聚光圆，只留光点往里吸 */
    suck(c0.x, c0.y, 16); setTimeout(function () { suck(c0.x, c0.y, 14); }, 120);
    await wait(340);

    /* ② 砸下 */
    act.style.opacity = '';
    const slam = A(act, [
      { opacity: 0, transform: 'scale(3.1) rotate(-26deg)' },
      { opacity: 1, transform: 'scale(.86) rotate(4deg)', offset: .52 },
      { opacity: 1, transform: 'scale(1.08) rotate(-2deg)', offset: .76 },
      { opacity: 1, transform: 'none' }
    ], { duration: 660, easing: 'cubic-bezier(.3,.85,.35,1)' });
    await wait(330);

    /* ③ 爆点 */
    impact(act);
    A(head, [{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 120, easing: 'ease-out', fill: 'forwards' });
    setTimeout(function () { ov.querySelector('.go-words').classList.add('on'); }, 160);
    await slam.finished;
    landed(act);
    A(foot, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 380, easing: 'ease-out', fill: 'forwards' });
    setTimeout(function () { head.style.opacity = ''; foot.style.opacity = ''; }, 900);
  }
  function landed(act) {
    ov.classList.add('landed');
    act.classList.add('ready');
    busy = false; phase = 'ready';
  }
  function impact(act) {
    const c = center(act), w = Math.min(innerWidth, 480);
    playOpenSound(.53);
    if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) try { navigator.vibrate([24, 40, 18]); } catch (e) {}
    fountainCenter = c; fountainStart = performance.now() + 600;
    A(ov.querySelector('.go-flash'), [{ opacity: 0 }, { opacity: .75, offset: .12 }, { opacity: 0 }], { duration: 800, easing: 'ease-out' });
    A(ov.querySelector('.go-rays'), [{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: .3 }], { duration: 2000, easing: 'ease-out', fill: 'forwards' });
    A(ov.querySelector('.go-s1'), [{ transform: 'none' }, { transform: 'translate(-7px,4px)' }, { transform: 'translate(6px,-5px)' }, { transform: 'translate(-5px,3px)' },
      { transform: 'translate(4px,-2px)' }, { transform: 'translate(-2px,1px)' }, { transform: 'none' }], { duration: 440 });
    salvo(true);
    nextSalvo = performance.now() + 3400;
    confetti(c.x, c.y - 10, 80, 1.3, 2.3);
    setTimeout(function () { confetti(c.x, c.y - 10, 36, 1, 1.6); }, 200);
    streaks(c.x, c.y, 30);
    crackers(c, w);
    coinRain(520); coinRain(1350);
  }
  /* 鞭炮齐鸣：两侧从下往上一串小礼花接连炸开，夹着红色纸屑 */
  const RED = ['#ff4d5e', '#ff7a59', '#ffd36a', '#ff3355', '#ffe9a8'];
  function crackers(c, w) {
    const top = c.y - w * .55, bottom = c.y + w * .5;
    for (let i = 0; i < 10; i++) {
      const side = i % 2 ? -1 : 1, k = Math.floor(i / 2) / 4;
      const x = c.x + side * w * (.36 + Math.random() * .1), y = bottom - (bottom - top) * k;
      const delay = 120 + i * 120 + Math.random() * 40;
      shell(x, y, w * (.07 + Math.random() * .05), delay, i % 3 === 0, 12);
      setTimeout(function () { redBits(x, y, 7); }, delay);
    }
  }
  function redBits(x, y, n) {
    if (!ctx || reduce) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 5;
      parts.push({ t: 'rib', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, g: .18, drag: .97, life: 0, max: 70 + Math.random() * 50,
        r: 2.5 + Math.random() * 2.5, rot: Math.random() * 6.28, vr: (Math.random() - .5) * .5, flip: Math.random() * 6.28, c: RED[(Math.random() * RED.length) | 0] });
    }
    kick();
  }
  /* 金币雨：参考每日签到成功，两波从顶上斜着落下 */
  const COIN = '<svg viewBox="0 0 40 40" aria-hidden="true"><defs><radialGradient id="goCoinG" cx="38%" cy="32%" r="72%"><stop offset="0" stop-color="#fff6cf"/><stop offset=".5" stop-color="#ffd36a"/><stop offset="1" stop-color="#d08a22"/></radialGradient></defs>' +
    '<circle cx="20" cy="20" r="17" fill="url(#goCoinG)"/><circle cx="20" cy="20" r="12.5" fill="none" stroke="rgba(255,248,220,.85)" stroke-width="1.6"/>' +
    '<path d="M15 13l5 7 5-7M20 20v8.5M15.8 21.6h8.4M15.8 25.4h8.4" fill="none" stroke="#b06d17" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function coinRain(delay) {
    if (reduce) return;
    setTimeout(function () {
      const rain = $('goRain');
      if (!rain || ov.hidden || phase === 'pick') return;
      for (let i = 0; i < 10; i++) {
        const el = document.createElement('i'), sz = 20 + Math.random() * 16;
        el.className = 'go-coin'; el.innerHTML = COIN;
        el.style.width = el.style.height = sz + 'px';
        el.style.left = (2 + Math.random() * 90) + '%';
        rain.appendChild(el);
        const an = el.animate([
          { transform: 'translate(0,-60px) rotate(' + (Math.random() * 80 - 40) + 'deg)', opacity: 0 },
          { opacity: 1, offset: .1 },
          { transform: 'translate(' + (Math.random() * 80 - 40) + 'px,' + (innerHeight * (.8 + Math.random() * .3)) + 'px) rotate(' + (Math.random() * 600 - 300) + 'deg)', opacity: .9 }
        ], { duration: 1700 + Math.random() * 900, delay: Math.random() * 500, easing: 'cubic-bezier(.45,0,.75,.6)', fill: 'both' });
        an.onfinish = function () { el.remove(); };
      }
    }, delay);
  }

  /* 点「拆」：回弹反馈 → 定位 → 手机号 → 会员资料 → 公众号提示 → 拆开；连点只触发一次，取消授权留在开场可再点 */
  function tapOpen() {
    if (phase !== 'ready') return;
    phase = 'gate';
    audio();
    const act = actor();
    act.classList.remove('ready');
    const c = center(act);
    shell(c.x,c.y,Math.min(innerWidth,480)*.73,0,false,90);
    streaks(c.x,c.y,20);
    sfx.tick();
    A(act, [{ transform: 'scale(1)' }, { transform: 'scale(.9,.86)' }, { transform: 'scale(1.06,1.08)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
    A(ov.querySelector('.go-cta'), [{ transform: 'scale(1)' }, { transform: 'scale(.82)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
    setTimeout(function () {
      gate(function () { style === 'env' ? unboxEnv() : unbox(); },
        function () { phase = 'ready'; act.classList.add('ready'); });
    }, reduce ? 0 : 300);
  }

  /* 登录 + 公众号（12-12：放在拆礼之前；已登录跳过登录，已处理过公众号提示不重复） */
  // 定位只在本次打开活动时有效，确认领取页沿用本次授权。
  let located = false, locCb = null, authCb = null;
  function gate(then, cancel) {
    const s = readState();
    if (!located || !s.loc) {
      locCb = function (ok) {
        if (!ok) { toast('允许定位后才能匹配领取门店'); if (cancel) cancel(); return; }
        const latest = readState();
        latest.loc = located = true;
        writeState(latest);
        gate(then, cancel);
      };
      $('gfLocation').hidden = false;
      return;
    }
    if (!s.login || !s.phone) { authCb = function (ok) { ok ? gate(then, cancel) : (cancel && cancel()); }; $('gfAuth').hidden = false; return; }
    /* 12-12 第三轮：手机号之后补回头像昵称；已有资料带入，缺哪项补哪项（头像不强制） */
    if (!s.name || !s.realName || !s.gender || (!s.avatar && !s.avatarAsked)) { profCb = function (ok) { ok ? gate(then, cancel) : (cancel && cancel()); }; profOpen(s); return; }
    if (!s.followed && window.FollowMP) {
      FollowMP.ask(function () { const s2 = readState(); s2.followed = true; writeState(s2); then(); });
      return;
    }
    then();
  }
  /* 头像昵称 */
  let profCb = null, profAv = '';
  const AV_SVG = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="gfAvG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7b2c6"/><stop offset="1" stop-color="#c0466f"/></linearGradient></defs>' +
    '<rect width="64" height="64" fill="url(#gfAvG)"/><circle cx="32" cy="25" r="11" fill="#fff" opacity=".92"/><path d="M12 58c2-12 10-18 20-18s18 6 20 18z" fill="#fff" opacity=".92"/></svg>';
  function avRender() {
    $('gfpAv').innerHTML = profAv ? AV_SVG : '';
    $('gfpAv').classList.toggle('has', !!profAv);
    $('gfpAvTip').textContent = profAv ? '已选择微信头像 · 点击更换' : '点击选择头像';
  }
  $('gfProf').addEventListener('input', () => { $('gfpError').textContent = ''; });
  function profOpen(s) {
    $('gfpError').textContent = '';
    profAv = s.avatar || '';
    $('gfpNick').value = s.name || '';
    $('gfpName').value = s.realName || '';
    document.querySelectorAll('[name="giftSex"]').forEach(el => { el.checked = el.value === s.gender; });
    avRender();
    $('gfProf').hidden = false;
  }
  function profDone(ok) {
    if (ok) {
      const nick = ($('gfpNick').value || '').trim();
      if (!nick) { $('gfpError').textContent = '请填写昵称'; $('gfpNick').focus(); return; }
      const realName = $('gfpName').value.trim();
      if (!realName) { $('gfpError').textContent = '请填写姓名'; $('gfpName').focus(); return; }
      const sex = document.querySelector('[name="giftSex"]:checked');
      if (!sex) { $('gfpError').textContent = '请选择性别'; return; }
      const s = readState(); s.realName = realName; s.gender = sex.value; s.name = nick; if (profAv) s.avatar = profAv; s.avatarAsked = true; writeState(s);
    }
    $('gfProf').hidden = true;
    const cb = profCb; profCb = null;
    if (!ok) toast('完善会员资料后即可拆礼');
    if (cb) setTimeout(function () { cb(ok); }, ok ? 200 : 0);
  }

  function authDone(ok) {
    $('gfAuth').hidden = true;
    const cb = authCb; authCb = null;
    if (ok) {
      const s = readState();
      s.login = true; s.phone = s.phone || '13900001001';
      if (s.cond === 'logout' || !s.cond) s.cond = 'none';
      writeState(s);
    } else toast('授权手机号后才能拆礼物哦');
    if (cb) setTimeout(function () { cb(ok); }, ok ? 280 : 0);
  }

  /* B 方案：邀请函 —— 封印碎开、封口翻开、请柬升起、白光 → 选礼 */
  async function unboxEnv() {
    busy = true; phase = 'charge';
    const seal = env.querySelector('.ge-seal'), flap = env.querySelector('.ge-flap'), card = env.querySelector('.ge-card');
    playOpenSound(.84);
    A(env.querySelector('.go-glow'), [{ opacity: .5, transform: 'scale(1)' }, { opacity: 1, transform: 'scale(1.3)' }], { duration: LID_MS, fill: 'forwards' });
    const c0 = center(seal);
    for (let k = 0; k < 4; k++) setTimeout(function () { suck(c0.x, c0.y, 10); }, k * LID_MS/4);
    await A(seal, [
      { transform: 'scale(1) rotate(0)', opacity: 1 }, { transform: 'scale(1.12) rotate(-8deg)', opacity: 1 }, { transform: 'scale(1.22) rotate(9deg)', opacity: 1 },
      { transform: 'scale(1.4) rotate(0)', opacity: 1, offset: .75 }, { transform: 'scale(.1) rotate(60deg)', opacity: 0 }
    ], { duration: LID_MS, easing: 'ease-in', fill: 'forwards' }).finished;
    phase = 'burst';
    salvo(true);
    const c = center(env);
    confetti(c0.x, c0.y, 80, 1, 1.8); streaks(c0.x, c0.y, 30);
    A(ov.querySelector('.go-flash'), [{ opacity: 0 }, { opacity: .7, offset: .2 }, { opacity: 0 }], { duration: 700 });
    A(ov.querySelector('.go-rays'), [{ opacity: .4, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.1)', offset: .35 }, { opacity: .55, transform: 'scale(1)' }], { duration: 1400, fill: 'forwards' });
    await A(flap, [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(178deg)' }], { duration: 520, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' }).finished;
    flap.style.zIndex = '0';    // 封口翻上去以后压到请柬后面，请柬从信封里升起时不被挡住
    await A(card, [{ opacity: 1, transform: 'translateY(0) scale(1)' }, { opacity: 1, transform: 'translateY(-78%) scale(1.06)' }], { duration: 560, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' }).finished;
    A(env, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.18)' }], { duration: 420, fill: 'forwards' });
    A(ov.querySelector('.go-flash'), [{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: 0 }], { duration: 800 });
    confetti(c.x, c.y - 40, 130, 1.2, 1.5);
    setTimeout(function () { confetti(c.x, c.y - 40, 60, .9, 2); }, 180);
    await wait(reduce ? 0 : 320);
    flap.style.zIndex = '';
    showPick(idx, true);
  }

  /* 第二幕：蓄力 → 第三幕：爆开 */
  async function unbox() {
    if (busy || phase !== 'gate') return;
    busy = true; phase = 'charge';
    box.classList.remove('ready');
    box.classList.add('charging');
    A(ov.querySelector('.go-s1 .go-head'),[{opacity:1},{opacity:0}],{duration:380,fill:'forwards'});
    const c = center(box), DUR = LID_MS;
    playOpenSound(.84);
    const ring = ov.querySelector('.go-charge'), circle = ring.querySelector('circle');
    A(ring, [{ opacity: 0, transform: 'rotate(-90deg) scale(.9)' }, { opacity: 1, transform: 'rotate(-90deg) scale(1)' }], { duration: 200, fill: 'forwards' });
    A(circle, [{ strokeDashoffset: 352 }, { strokeDashoffset: 0 }], { duration: DUR, easing: 'ease-in', fill: 'forwards' });
    A(ov.querySelector('.go-glow'), [{ opacity: .5, transform: 'scale(1)' }, { opacity: 1, transform: 'scale(1.35)' }], { duration: DUR, fill: 'forwards' });
    A(ov.querySelector('.go-foot'), [{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
    for (let k = 0; k < 6; k++) setTimeout(function () { suck(c.x, c.y, 10); }, k * DUR/6);
    await A(box, [
      { transform: 'rotate(0) scale(1)' }, { transform: 'rotate(-2deg) scale(1.01)' }, { transform: 'rotate(2deg) scale(1.02)' },
      { transform: 'rotate(-4deg) scale(1.03)' }, { transform: 'rotate(5deg) scale(1.05)' }, { transform: 'rotate(-7deg) scale(1.07)' },
      { transform: 'rotate(8deg) scale(1.09)' }, { transform: 'rotate(-9deg) scale(1.1)' }, { transform: 'rotate(0) scale(1.16,.86)' }
    ], { duration: DUR, easing: 'ease-in', fill: 'forwards' }).finished;

    /* 爆开 */
    phase = 'burst';
    salvo(true);
    if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) try { navigator.vibrate(30); } catch (e) {}
    A(ov.querySelector('.go-flash'), [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' });
    A(ov.querySelector('.go-rays'), [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1.1)', offset: .3 }, { opacity: .55, transform: 'scale(1)' }],
      { duration: 1400, easing: 'ease-out', fill: 'forwards' });
    A(ring, [{ opacity: 1, transform: 'rotate(-90deg) scale(1)' }, { opacity: 0, transform: 'rotate(-90deg) scale(1.8)' }], { duration: 500, fill: 'forwards' });
    box.classList.remove('charging');
    A(ov.querySelector('.go-lid'), [
      { transform: 'none', opacity: 1 }, { transform: 'translate(-30px,-50vh) rotate(-55deg)', opacity: 1, offset: .7 }, { transform: 'translate(-50px,-65vh) rotate(-90deg)', opacity: 0 }
    ], { duration: 640, easing: 'cubic-bezier(.15,.75,.3,1)', fill: 'forwards' });
    ov.querySelectorAll('.go-rib').forEach(function (r, i) {
      const a = [-150, -35, 215, 35][i], d = 180;
      A(r, [{ opacity: 1, transform: 'rotate(' + a + 'deg) translateY(0) scale(1)' }, { opacity: 0, transform: 'rotate(' + a + 'deg) translateY(-' + d + 'px) scale(.6,1.4)' }],
        { duration: 800, easing: 'cubic-bezier(.15,.7,.3,1)' });
    });
    A(ov.querySelector('.go-body'), [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.3,.2) translateY(40px)' }], { duration: 420, easing: 'ease-in', fill: 'forwards' });
    A(ov.querySelector('.go-glow'), [{ opacity: 1, transform: 'scale(1.35)' }, { opacity: 0, transform: 'scale(2.4)' }], { duration: 700, fill: 'forwards' });
    ov.querySelectorAll('.go-shock').forEach(function (s, i) {
      A(s, [{ opacity: 1, transform: 'rotateX(0deg) scale(.2)' }, { opacity: 0, transform: 'rotateX(0deg) scale(' + (5 + i * 2) + ')' }], { duration: 800 + i * 200, easing: 'cubic-bezier(.1,.6,.3,1)' });
    });
    A(ov, [{ transform: 'none' }, { transform: 'translate(3px,-4px)' }, { transform: 'translate(-4px,3px)' }, { transform: 'translate(2px,2px)' }, { transform: 'none' }], { duration: 320 });
    confetti(c.x, c.y - 20, 150, 1.25, 1.5);
    setTimeout(function () { confetti(c.x, c.y - 20, 70, .9, 2); }, 180);
    streaks(c.x, c.y, 46);
    await wait(reduce ? 0 : 380);
    showPick(idx, true);
  }

  /* 选礼（12-11 客户：维持上一版思路）——发光圆盘里的大礼品图 + 名称 / 规格 / 价值 / 0元领，
     下方「上一个 · 序号 · 下一个」，再下一行通栏「就选它，免费领」；左右滑也能换 */
  const orb = ov.querySelector('.go-orb'), orbImg = $('goImg');
  let seq = 0;
  function countUp(to, dur) {
    const el = $('goVal'), t0 = performance.now(), my = ++seq;
    dur = reduce ? 0 : dur;
    (function tick(now) {
      if (my !== seq) return;
      const p = dur ? Math.min(1, Math.max(0, (now - t0) / dur)) : 1;
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }
  function fill() {
    const g = GIFTS[idx];
    orbImg.src = g.img; orbImg.alt = g.name;
    $('goName').textContent = g.name;
    $('goSpec').textContent = g.size + ' · ' + g.feat;
    $('goNo').innerHTML = '<b>' + pad(idx + 1) + '</b> / ' + pad(GIFTS.length);
    ov.querySelector('.go-prev').disabled = idx <= 0;
    ov.querySelector('.go-next').disabled = idx >= GIFTS.length - 1;
  }
  function revealInfo(delay, full) {
    const info = ov.querySelector('.go-info');
    [info.querySelector('h3'), info.querySelector('.go-spec'), info.querySelector('.go-price')].forEach(function (el, i) {
      A(el, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: full ? 420 : 260, delay: delay + i * (full ? 80 : 40), easing: 'ease-out', fill: 'backwards' });
    });
    $('goVal').textContent = '0';
    setTimeout(function () { countUp(GIFTS[idx].price, full ? 650 : 360); }, reduce ? 0 : delay + 120);
    A(ov.querySelector('.go-stamp'), [
      { opacity: 0, transform: 'scale(2.6) rotate(-24deg)' }, { opacity: 1, transform: 'scale(.9) rotate(-10deg)', offset: .7 }, { opacity: 1, transform: 'scale(1) rotate(-10deg)' }
    ], { duration: full ? 440 : 300, delay: delay + (full ? 620 : 220), easing: 'cubic-bezier(.5,0,.6,1.4)', fill: 'backwards' });
  }
  function showPick(at, grand) {
    idx = Math.max(0, Math.min(GIFTS.length - 1, at || 0));
    fill();
    ov.classList.add('is-pick');
    phase = 'pick';
    A(orb, [
      { opacity: 0, transform: 'translateY(90px) scale(.15) rotate(-20deg)' },
      { opacity: 1, transform: 'translateY(-16px) scale(1.1) rotate(4deg)', offset: .62 },
      { opacity: 1, transform: 'none' }
    ], { duration: grand ? 900 : 620, easing: 'cubic-bezier(.2,.9,.3,1)' });
    if (!grand) sfx.flip();
    const s2 = ov.querySelector('.go-s2');
    A(s2.querySelector('.go-head'), [{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: grand ? 300 : 80, fill: 'backwards' });
    revealInfo(grand ? 380 : 120, true);
    [s2.querySelector('.go-nav'), s2.querySelector('.go-foot')].forEach(function (el, i) {
      A(el, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: (grand ? 620 : 250) + i * 120, easing: 'ease-out', fill: 'backwards' });
    });
    setTimeout(function () { busy = false; }, reduce ? 0 : (grand ? 800 : 400));
  }
  async function flip(dir) {
    const to = idx + dir;
    if (phase !== 'pick' || busy || to < 0 || to >= GIFTS.length) return;
    busy = true; sfx.tick();
    await A(orb, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(' + (-dir * 120) + 'px) scale(.72) rotate(' + (-dir * 12) + 'deg)' }],
      { duration: 220, easing: 'ease-in', fill: 'forwards' }).finished;
    idx = to; fill();
    A(orb, [{ opacity: 0, transform: 'translateX(' + (dir * 120) + 'px) scale(.72) rotate(' + (dir * 12) + 'deg)' },
      { opacity: 1, transform: 'translateX(' + (-dir * 6) + 'px) scale(1.04)', offset: .7 }, { opacity: 1, transform: 'none' }],
      { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' });
    A(ov.querySelector('.go-flash'), [{ opacity: 0 }, { opacity: .35, offset: .3 }, { opacity: 0 }], { duration: 380 });
    const c = center(orb); confetti(c.x, c.y + 30, 14, .5, 2);
    revealInfo(40, false);
    await wait(reduce ? 0 : 300);
    busy = false;
  }
  /* 左右滑换礼品 */
  let sx = 0, sy = 0, down = false;
  const stage2 = ov.querySelector('.go-orbwrap');
  stage2.addEventListener('pointerdown', function (e) { down = true; sx = e.clientX; sy = e.clientY; });
  stage2.addEventListener('pointerup', function (e) {
    if (!down) return; down = false;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) flip(dx < 0 ? 1 : -1);
  });
  stage2.addEventListener('pointercancel', function () { down = false; });

  function open(scene, at) {
    show();
    if (scene === 'pick') { busy = true; showPick(at, false); }
    else intro();
  }

  /* ---------- 场景演示：写的是 claim.html 同一份本机数据（nicai_claim_v3），逻辑跟那边的演示抽屉一致 ---------- */
  const DEMO_TXT = { logout: '未登录', login: '已登录 · 未领取', drawn: '已抽中 · 待领取', ok: '已领取', soldout: '已领完', lost: '未中奖' };
  function writeState(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function renderDemo() {
    const s = readState(), c = s.cond || 'login';
    const m = s.zombie ? 'zombie' : ((s.memberYears || 0) >= 3 ? 'senior' : 'new');
    document.querySelectorAll('#gfDemoCond button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === c); });
    document.querySelectorAll('#gfDemoMember button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === m); });
    document.querySelectorAll('#gfDemoStyle button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === style); });
  }
  function loggedIn(s) {
    s.loc = true; s.login = true; s.phone = s.phone || '13900001003'; s.name = s.name || '啦啦啦'; s.realName = s.realName || '陈宇';
    s.gender = s.gender || 'female'; s.avatar = s.avatar || 'wx'; s.profile = true;
    s.company = s.company || '广州妮采生物科技有限公司'; s.region = s.region || '广东省 广州市 白云区';
    s.address = s.address || '广东省广州市白云区 谢家庄和邱七巷 12 号';
  }
  function setCond(dc) {
    located = false;
    let s = readState();
    if (dc === 'logout') s = { cond: 'logout' };
    else { loggedIn(s); s.cond = dc; }
    if (dc === 'drawn') { s.staff = s.staff || '王莉 · 店长'; s.code = s.code || 'NCAI 8823 6641'; s.verify = 'pending'; s.claimed = false; s.drawnAt = s.drawnAt || '2026.12.01 13:39'; s.gift = s.gift || GIFTS[0].id; }
    if (dc === 'ok') { s.claimed = true; s.verify = 'done'; s.staff = s.staff || '王莉 · 店长'; s.server = s.server || '陈静 · 美容顾问'; s.code = s.code || 'NCAI 8823 6641'; s.claimedAt = s.claimedAt || '2026.12.02 15:32'; s.gift = s.gift || GIFTS[0].id; }
    if (dc === 'soldout' || dc === 'lost') { s.claimed = false; s.verify = 'pending'; }
    if (dc === 'login') { s.claimed = false; s.verify = 'pending'; s.staff = ''; s.server = ''; s.code = ''; s.gift = ''; s.followed = false; s.avatarAsked = false; }
    writeState(s); renderDemo(); renderPage();
    toast('演示条件：' + DEMO_TXT[dc]);
  }
  function setMember(mv) {
    const s = readState();
    if (mv === 'new') { s.memberYears = 0; s.zombie = false; s.profile = false; }
    else { loggedIn(s); s.memberYears = 3; s.zombie = mv === 'zombie'; s.company = s.company || '妮采会员中心'; }
    writeState(s); renderDemo(); renderPage();
    toast(mv === 'new' ? '已切换为新客' : mv === 'zombie' ? '已切换为僵尸账户（3 年未活跃）' : '已切换为老客户');
  }

  /* ---------- 点击 ---------- */
  document.addEventListener('click', function (e) {
    const t = e.target.closest('[data-gf]');
    if (!t || t.disabled) return;
    const k = t.dataset.gf;
    if (k === 'open') { tapOpen(); return; }
    if (k === 'locYes' || k === 'locNo') {
      $('gfLocation').hidden = true;
      const next = locCb; locCb = null;
      if (next) next(k === 'locYes');
      return;
    }
    if (k === 'authOk') { authDone(true); return; }
    if (k === 'profOk') { profDone(true); return; }
    if (k === 'profNo') { profDone(false); return; }
    if (k === 'avPick') { $('gfAvs').hidden = false; return; }
    if (k === 'avNo') { $('gfAvs').hidden = true; return; }
    if (k === 'avWx') { profAv = 'wx'; avRender(); $('gfAvs').hidden = true; return; }
    if (k === 'avAlbum') { profAv = 'wx'; avRender(); $('gfAvs').hidden = true; toast('演示环境：已使用微信头像'); return; }
    if (k === 'wxNick') { $('gfpNick').value = '小满'; return; }
    if (k === 'authNo') { authDone(false); return; }
    if (k === 'demoStyle') {
      style = t.dataset.v === 'env' ? 'env' : 'box'; localStorage.setItem(STYLE_KEY, style);
      renderDemo(); applyStyle(); toast(style === 'env' ? '开场样式：B · 精致邀请函' : '开场样式：A · 立体礼盒'); return;
    }
    if (k === 'prev') { flip(-1); return; }
    if (k === 'next') { flip(1); return; }
    if (k === 'ok') { if (phase === 'pick') goClaim(GIFTS[idx].id); return; }      // 选定直接走，不放动画
    if (k === 'home') { hide(); return; }                                         // 只收起开场，留在活动首页
    if (k === 'sound') {
      muted = !muted; localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
      volume(); t.classList.toggle('off', muted); toast(muted ? '音效已关闭' : '音效已打开'); if (!muted) sfx.tick(); return;
    }
    if (k === 'cta') {
      const m = t.dataset.mode, s = readState();
      if (m === 'open') open('intro');
      else if (m === 'go') gate(() => goClaim(s.gift));
      else if (m === 'detail') location.href = 'claim.html?view=detail';
      return;
    }
    if (k === 'card') {
      const s = readState();
      if (!pickable(s)) { toast(s.claimed || s.cond === 'ok' ? '本期礼品已经领取过啦' : '本期暂不可领取'); return; }
      /* 活动首页直接点礼品卡：同样先登录 / 公众号，完成后展示刚才点的那件 */
      const at = Number(t.dataset.i) || 0;
      gate(function () { open('pick', at); });
      return;
    }
    if (k === 'demo') { renderDemo(); $('gfDemo').hidden = false; return; }
    if (k === 'demoClose') { $('gfDemo').hidden = true; return; }
    if (k === 'demoCond') { setCond(t.dataset.v); return; }
    if (k === 'demoMember') { setMember(t.dataset.v); return; }
    if (k === 'demoReplay') {
      located = false;
      const s = readState(); s.gift = ''; s.claimed = false; s.verify = 'pending'; s.followed = false;
      if (!pickable(s)) s.cond = 'login';
      writeState(s); $('gfDemo').hidden = true; renderPage(); open('intro'); return;
    }
    if (k === 'demoReset') { localStorage.removeItem(KEY); $('gfDemo').hidden = true; toast('已清除本机登录与资料'); setTimeout(function () { location.reload(); }, 500); return; }
    if (k === 'rules') { $('gfRules').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (k === 'call') { toast('正在拨打 133 1040 2862'); return; }
    if (k === 'nav') { window.GiftMap.open(); return; }
  });

  // 手机使用本标签页的一次性指令，普通分享链接不能通过参数重置会员资料。
  {
    const framed = window.frameElement?.id === 'mfFrame';
    let command = {};
    if (framed) command = Object.fromEntries(new URLSearchParams(location.search));
    else if (window === window.top) {
      try {
        command = JSON.parse(sessionStorage.getItem('gift-demo-command') || '{}');
        sessionStorage.removeItem('gift-demo-command');
      } catch {}
    }
    const {scene, value} = command;
    if (scene) {
      if (framed) history.replaceState(null,'','gift.html?frame=0');
      if (scene === 'signedNew') { setCond('logout'); writeState({login:true, phone:'13900001001', cond:'login'}); }
      if (scene === 'reset') localStorage.removeItem(KEY);
      if (scene === 'cond' && Object.hasOwn(DEMO_TXT,value)) setCond(value);
      if (scene === 'member' && ['new','senior','zombie'].includes(value)) {
        setCond('logout');
        if (value !== 'new') { setCond('login'); setMember(value); }
      }
      if (scene === 'style' && ['env','box'].includes(value)) { style=value; localStorage.setItem(STYLE_KEY,value); }
      if (scene === 'replay' || scene === 'style') {
        const s=readState();
        Object.assign(s,{gift:'',claimed:false,staff:'',verify:'pending',followed:false,cond:s.login?'login':'logout'});
        writeState(s);
      }
    }
  }
  /* ---------- 启动 ---------- */
  volume();
  ov.querySelector('.go-snd').classList.toggle('off', muted);
  applyStyle();
  GIFTS.forEach(function (g) { const im = new Image(); im.src = g.img; });
  renderPage();
  const s0 = readState();
  if (!s0.gift && pickable(s0)) open('intro');
  else html.classList.remove('gf-pre');
})();
