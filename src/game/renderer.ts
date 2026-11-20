import { PerimeterCore } from './core';

'use strict';
/* Perimeter: renderer, input and DOM panels. Reads state from PerimeterCore.Game; never changes rules. */
export function mountGame() {
  var P = PerimeterCore;
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('board');
  var ctx = cv.getContext('2d');
  var cssv = getComputedStyle(document.documentElement);
  function cvar(n) { return cssv.getPropertyValue(n).trim(); }
  var C = {
    bg: cvar('--bg'), grid: cvar('--grid'), lane: cvar('--lane'), line: cvar('--line'),
    text: cvar('--text'), muted: cvar('--muted'), def: cvar('--defense'), threat: cvar('--threat'),
    money: cvar('--money'), core: cvar('--core')
  };
  var ENEMY_COLOR = { phish: C.threat, botnet: '#ff9f5c', malware: '#ff4d88', zeroday: '#c58bff', ransomware: '#ff3b3b' };
  var SHOT_COLOR = { firewall: C.def, antivirus: '#9ad0ff', sandbox: C.money };
  var MONO = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';

  var g = newGame();
  var ui = { sel: null, selTower: null, hover: null, paused: false, speed: 1, started: false, muted: false, shake: 0, coreFlash: 0 };
  var particles = [];
  var cs = 40;
  var dpr = 1;

  function newGame() {
    var game = new P.Game((Math.random() * 1e9) | 0);
    game.recordEvents = true;
    return game;
  }

  /* ---------- audio (starts only after a click or key press) ---------- */
  var actx = null;
  var lastBeep = 0;
  function ensureAudio() {
    if (actx || ui.muted) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) actx = new AC();
    } catch (e) { actx = null; }
  }
  function beep(f, d, type, vol, slideTo) {
    if (!actx || ui.muted) return;
    try {
      var now = actx.currentTime;
      var o = actx.createOscillator();
      var gn = actx.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(f, now);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, now + d);
      gn.gain.setValueAtTime(vol || 0.05, now);
      gn.gain.exponentialRampToValueAtTime(0.0001, now + d);
      o.connect(gn);
      gn.connect(actx.destination);
      o.start(now);
      o.stop(now + d + 0.02);
    } catch (e) { /* audio is optional */ }
  }

  /* ---------- toast ---------- */
  var toastTimer = 0;
  function toast(msg, ms) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, ms || 1700);
  }

  /* ---------- sizing ---------- */
  function resize() {
    var w = $('boardwrap').clientWidth;
    if (!w) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.style.height = (w * P.ROWS / P.COLS) + 'px';
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(w * dpr * P.ROWS / P.COLS);
    cs = cv.width / P.COLS;
  }

  /* ---------- drawing helpers (cell units) ---------- */
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function label(c, str, x, y, size, color, align) {
    c.save();
    c.translate(x, y);
    c.scale(1 / 64, 1 / 64);
    c.font = '600 ' + Math.round(size * 64) + 'px ' + MONO;
    c.textAlign = align || 'left';
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(str, 0, 0);
    c.restore();
  }

  function drawTower(c, type, x, y, level, angle, flash) {
    c.save();
    c.translate(x, y);
    c.fillStyle = '#10223a';
    c.strokeStyle = C.def;
    c.lineWidth = 0.05;
    rr(c, -0.4, -0.4, 0.8, 0.8, 0.12);
    c.fill();
    c.stroke();
    var ink = flash > 0 ? '#ffffff' : C.def;
    c.strokeStyle = ink;
    c.fillStyle = ink;
    c.lineWidth = 0.06;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    if (type === 'firewall') {
      c.beginPath();
      c.moveTo(-0.24, -0.14); c.lineTo(0.24, -0.14);
      c.moveTo(-0.24, 0.1); c.lineTo(0.24, 0.1);
      c.moveTo(-0.06, -0.14); c.lineTo(-0.06, 0.1);
      c.moveTo(0.1, -0.38); c.lineTo(0.1, -0.14);
      c.stroke();
    } else if (type === 'antivirus') {
      c.beginPath();
      c.moveTo(-0.2, -0.22); c.lineTo(0.2, -0.22); c.lineTo(0.2, 0.05);
      c.quadraticCurveTo(0.2, 0.22, 0, 0.3);
      c.quadraticCurveTo(-0.2, 0.22, -0.2, 0.05);
      c.closePath();
      c.stroke();
    } else if (type === 'sandbox') {
      c.setLineDash([0.08, 0.06]);
      c.strokeRect(-0.22, -0.22, 0.44, 0.44);
      c.setLineDash([]);
      c.fillRect(-0.07, -0.07, 0.14, 0.14);
    } else if (type === 'ratelimiter') {
      c.beginPath(); c.arc(0, 0, 0.22, 0.4, Math.PI * 2 - 0.4); c.stroke();
      c.beginPath(); c.arc(0, 0, 0.1, 0, Math.PI * 2); c.stroke();
    } else if (type === 'ids') {
      c.beginPath();
      c.moveTo(-0.28, 0);
      c.quadraticCurveTo(0, -0.3, 0.28, 0);
      c.quadraticCurveTo(0, 0.3, -0.28, 0);
      c.stroke();
      c.beginPath(); c.arc(0, 0, 0.08, 0, Math.PI * 2); c.fill();
    }
    if (type === 'firewall' || type === 'antivirus' || type === 'sandbox') {
      c.save();
      c.rotate(angle || 0);
      c.fillRect(0.2, -0.04, 0.2, 0.08);
      c.restore();
    }
    if (level > 0) {
      c.fillStyle = C.money;
      for (var i = 0; i < level; i++) {
        c.beginPath();
        c.arc(-0.16 + i * 0.16, 0.33, 0.035, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  }

  function drawEnemy(c, e) {
    var col = ENEMY_COLOR[e.type];
    var ghost = e.stealth && !e.revealed;
    c.save();
    c.translate(e.x, e.y);
    c.globalAlpha = ghost ? 0.13 : 1;
    c.fillStyle = e.hitFlash > 0 ? '#ffffff' : col;
    c.strokeStyle = col;
    c.lineWidth = 0.05;
    c.lineJoin = 'round';
    if (e.type === 'phish') {
      c.beginPath(); c.moveTo(0, -0.22); c.lineTo(0.2, 0.16); c.lineTo(-0.2, 0.16); c.closePath(); c.fill();
    } else if (e.type === 'botnet') {
      c.beginPath(); c.arc(0, 0, 0.13, 0, Math.PI * 2); c.fill();
    } else if (e.type === 'malware') {
      c.beginPath();
      for (var i = 0; i < 6; i++) {
        var a = Math.PI / 3 * i + Math.PI / 6;
        c.lineTo(Math.cos(a) * 0.25, Math.sin(a) * 0.25);
      }
      c.closePath(); c.fill();
      c.fillStyle = C.bg;
      c.beginPath(); c.arc(0, 0, 0.07, 0, Math.PI * 2); c.fill();
    } else if (e.type === 'zeroday') {
      c.beginPath(); c.moveTo(0, -0.24); c.lineTo(0.2, 0); c.lineTo(0, 0.24); c.lineTo(-0.2, 0); c.closePath();
      if (e.revealed) {
        c.fill();
        c.strokeStyle = '#ffffff'; c.setLineDash([0.06, 0.05]); c.stroke(); c.setLineDash([]);
      } else {
        c.fill();
      }
    } else if (e.type === 'ransomware') {
      rr(c, -0.3, -0.3, 0.6, 0.6, 0.08); c.fill();
      c.strokeStyle = C.bg; c.lineWidth = 0.06;
      c.beginPath(); c.arc(0, -0.04, 0.1, Math.PI, 0); c.stroke();
      c.fillStyle = C.bg; c.fillRect(-0.13, -0.04, 0.26, 0.18);
    }
    c.restore();
    if (!ghost && e.hp < e.maxHp) {
      var w = e.type === 'ransomware' ? 0.7 : 0.46;
      var top = e.type === 'ransomware' ? -0.42 : -0.34;
      c.fillStyle = '#000000';
      c.globalAlpha = 0.55;
      c.fillRect(e.x - w / 2, e.y + top, w, 0.07);
      c.globalAlpha = 1;
      c.fillStyle = col;
      c.fillRect(e.x - w / 2, e.y + top, w * Math.max(0, e.hp / e.maxHp), 0.07);
    }
  }

  /* ---------- particles ---------- */
  function burst(x, y, col, n, speed) {
    for (var i = 0; i < n && particles.length < 420; i++) {
      var a = Math.random() * Math.PI * 2;
      var s = speed * (0.4 + Math.random() * 0.8);
      particles.push({ k: 'dot', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.45, max: 0.45, col: col, sz: 0.04 + Math.random() * 0.03 });
    }
  }
  function ring(x, y, r, col) { particles.push({ k: 'ring', x: x, y: y, r: r, life: 0.35, max: 0.35, col: col }); }
  function floater(x, y, text, col) { particles.push({ k: 'txt', x: x, y: y, life: 0.8, max: 0.8, text: text, col: col }); }
  function tickParticles(dt) {
    var out = [];
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      p.life -= dt;
      if (p.life <= 0) continue;
      if (p.k === 'dot') { p.x += p.vx * dt; p.y += p.vy * dt; }
      if (p.k === 'txt') p.y -= 0.6 * dt;
      out.push(p);
    }
    particles = out;
    ui.shake = Math.max(0, ui.shake - dt);
    ui.coreFlash = Math.max(0, ui.coreFlash - dt);
  }

  /* ---------- board render ---------- */
  function render(t) {
    var c = ctx;
    var i, j, e, tw;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = C.bg;
    c.fillRect(0, 0, cv.width, cv.height);
    var sx = ui.shake > 0 ? (Math.random() - 0.5) * 0.14 * (ui.shake / 0.3) : 0;
    var sy = ui.shake > 0 ? (Math.random() - 0.5) * 0.14 * (ui.shake / 0.3) : 0;
    c.setTransform(cs, 0, 0, cs, sx * cs, sy * cs);

    c.strokeStyle = C.grid;
    c.lineWidth = 0.02;
    c.beginPath();
    for (i = 0; i <= P.COLS; i++) { c.moveTo(i, 0); c.lineTo(i, P.ROWS); }
    for (j = 0; j <= P.ROWS; j++) { c.moveTo(0, j); c.lineTo(P.COLS, j); }
    c.stroke();

    // lane
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = C.lane;
    c.lineWidth = 0.92;
    c.beginPath();
    for (i = 0; i < P.WAYPOINTS.length; i++) {
      if (i === 0) c.moveTo(P.WAYPOINTS[i][0], P.WAYPOINTS[i][1]); else c.lineTo(P.WAYPOINTS[i][0], P.WAYPOINTS[i][1]);
    }
    c.stroke();
    c.strokeStyle = C.line;
    c.lineWidth = 0.03;
    c.setLineDash([0.16, 0.34]);
    c.lineDashOffset = -(t || 0) * 0.0006;
    c.stroke();
    c.setLineDash([]);
    c.lineCap = 'butt';
    label(c, 'INTERNET', 0.12, 1.5, 0.2, C.muted);

    // core
    var cc = P.CORE_CELL;
    var flash = ui.coreFlash > 0;
    c.fillStyle = flash ? '#3a1620' : '#171436';
    c.strokeStyle = flash ? C.threat : C.core;
    c.lineWidth = 0.06;
    rr(c, cc[0] + 0.07, cc[1] + 0.07, 0.86, 0.86, 0.12);
    c.fill();
    c.stroke();
    label(c, 'CORE', cc[0] + 0.5, cc[1] + 0.5, 0.2, flash ? C.threat : C.core, 'center');

    // placement preview and range rings
    var hv = ui.hover;
    if (hv && ui.sel) {
      var chk = g.checkPlace(ui.sel, hv.c, hv.r);
      c.globalAlpha = 0.22;
      c.fillStyle = chk.ok ? C.def : C.threat;
      c.fillRect(hv.c, hv.r, 1, 1);
      c.globalAlpha = 1;
      ring2(c, hv.c + 0.5, hv.r + 0.5, P.towerStats(ui.sel, 1).range, chk.ok ? C.def : C.threat);
    } else if (hv && !ui.selTower) {
      var hover = g.towerAt(hv.c, hv.r);
      if (hover) ring2(c, hover.x, hover.y, P.towerStats(hover.type, hover.level).range, C.muted);
    }
    var sel = ui.selTower ? g.getTower(ui.selTower) : null;
    if (sel) {
      ring2(c, sel.x, sel.y, P.towerStats(sel.type, sel.level).range, C.money);
      c.strokeStyle = C.money;
      c.lineWidth = 0.05;
      rr(c, sel.c + 0.02, sel.r + 0.02, 0.96, 0.96, 0.14);
      c.stroke();
    }

    for (i = 0; i < g.towers.length; i++) {
      tw = g.towers[i];
      drawTower(c, tw.type, tw.x, tw.y, tw.level, tw.angle, tw.flash);
    }
    for (i = 0; i < g.enemies.length; i++) {
      e = g.enemies[i];
      if (!(e.stealth && !e.revealed)) continue;
      drawEnemy(c, e);
    }
    for (i = 0; i < g.enemies.length; i++) {
      e = g.enemies[i];
      if (e.stealth && !e.revealed) continue;
      drawEnemy(c, e);
    }
    for (i = 0; i < g.projectiles.length; i++) {
      var pr = g.projectiles[i];
      c.fillStyle = SHOT_COLOR[pr.kind] || '#ffffff';
      c.beginPath();
      c.arc(pr.x, pr.y, pr.splash ? 0.09 : 0.06, 0, Math.PI * 2);
      c.fill();
    }
    for (i = 0; i < particles.length; i++) {
      var p = particles[i];
      c.globalAlpha = Math.max(0, p.life / p.max);
      if (p.k === 'dot') {
        c.fillStyle = p.col;
        c.fillRect(p.x - p.sz / 2, p.y - p.sz / 2, p.sz, p.sz);
      } else if (p.k === 'ring') {
        var grow = 1 - p.life / p.max;
        c.strokeStyle = p.col;
        c.lineWidth = 0.04;
        c.beginPath();
        c.arc(p.x, p.y, p.r * (0.3 + grow * 0.7), 0, Math.PI * 2);
        c.stroke();
      } else {
        label(c, p.text, p.x, p.y, 0.22, p.col, 'center');
      }
    }
    c.globalAlpha = 1;

    if (ui.paused && ui.started) {
      c.fillStyle = C.bg;
      c.globalAlpha = 0.6;
      c.fillRect(0, 0, P.COLS, P.ROWS);
      c.globalAlpha = 1;
      label(c, 'PAUSED', P.COLS / 2, P.ROWS / 2, 0.7, C.text, 'center');
    }
  }
  function ring2(c, x, y, r, col) {
    c.save();
    c.globalAlpha = 0.07;
    c.fillStyle = col;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 0.55;
    c.strokeStyle = col;
    c.lineWidth = 0.025;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
    c.restore();
  }

  /* ---------- panel icons ---------- */
  function paintIcons(root) {
    var list = root.querySelectorAll('canvas.gl');
    for (var i = 0; i < list.length; i++) {
      var cn = list[i];
      var s = +cn.getAttribute('data-s') || 40;
      var d = Math.min(window.devicePixelRatio || 1, 2);
      cn.width = s * d;
      cn.height = s * d;
      cn.style.width = s + 'px';
      cn.style.height = s + 'px';
      var c = cn.getContext('2d');
      c.setTransform(s * d, 0, 0, s * d, 0, 0);
      var kind = cn.getAttribute('data-kind').split(':');
      if (kind[0] === 'def') drawTower(c, kind[1], 0.5, 0.5, 0, 0, 0);
      else drawEnemy(c, { type: kind[1], x: 0.5, y: 0.5, hp: 1, maxHp: 1, hitFlash: 0, stealth: false, revealed: true });
    }
  }

  /* ---------- shop ---------- */
  function buildShop() {
    var html = '';
    P.DEF_ORDER.forEach(function (k) {
      var d = P.DEFS[k];
      html += '<button type="button" class="def" data-def="' + k + '" title="' + d.name + ' (key ' + d.hotkey + ')">' +
        '<canvas class="gl" data-kind="def:' + k + '" data-s="40"></canvas>' +
        '<span>' + d.name + '</span><kbd>' + d.hotkey + '</kbd><span class="cost">$' + d.cost + '</span></button>';
    });
    $('shop').innerHTML = html;
    paintIcons($('shop'));
  }

  /* ---------- inspector ---------- */
  function statsRows(type, lvl, showNext) {
    var s = P.towerStats(type, lvl);
    var n = showNext && lvl < P.MAX_LEVEL ? P.towerStats(type, lvl + 1) : null;
    var rows = [];
    function add(lab, val, nv) { rows.push('<dt>' + lab + '</dt><dd>' + val + (nv ? ' <i>→ ' + nv + '</i>' : '') + '</dd>'); }
    add('Range', s.range.toFixed(1) + ' cells', n && n.range.toFixed(1));
    if (s.damage) {
      add('Damage', Math.round(s.damage), n && Math.round(n.damage));
      add('Fire rate', (1 / s.rate).toFixed(2) + '/s', n && (1 / n.rate).toFixed(2) + '/s');
    }
    if (s.splash) add('Blast radius', s.splash.toFixed(1));
    if (s.bonus) add('Vs ' + s.bonus.tag, '×' + s.bonus.mult);
    if (s.slow) add('Slows by', Math.round(s.slow * 100) + '%', n && Math.round(n.slow * 100) + '%');
    if (s.vuln) add('Extra damage taken', '+' + Math.round(s.vuln * 100) + '%', n && '+' + Math.round(n.vuln * 100) + '%');
    if (s.reveal) add('Reveals', 'stealth threats');
    return '<dl class="kv">' + rows.join('') + '</dl>';
  }

  var inspSig = '';
  function syncInspector() {
    var tw = ui.selTower ? g.getTower(ui.selTower) : null;
    if (ui.selTower && !tw) ui.selTower = null;
    var upCost = tw ? P.upgradeCost(tw.type, tw.level) : null;
    var sig = [ui.sel, ui.selTower, tw && tw.level, tw && upCost !== null && g.money >= upCost, g.state].join('|');
    if (sig === inspSig) return;
    inspSig = sig;
    var el = $('inspector');
    var html;
    if (tw) {
      var d = P.DEFS[tw.type];
      var canUp = upCost !== null && g.money >= upCost && g.state !== 'won' && g.state !== 'lost';
      html = '<h2>Selected</h2><div class="insp-name"><span>' + d.name + '</span><span class="lv">LEVEL ' + tw.level + '/' + P.MAX_LEVEL + '</span></div>' +
        '<p class="insp-blurb">' + d.blurb + '</p>' + statsRows(tw.type, tw.level, true) +
        '<div class="row2"><button type="button" class="btn" data-act="upgrade"' + (canUp ? '' : ' disabled') + '>' + (upCost === null ? 'Max level' : 'Upgrade $' + upCost) + '</button>' +
        '<button type="button" class="btn danger" data-act="sell">Sell $' + g.sellValue(tw) + '</button></div>';
    } else if (ui.sel) {
      var def = P.DEFS[ui.sel];
      html = '<h2>Building</h2><div class="insp-name"><span>' + def.name + '</span><span class="lv">$' + def.cost + '</span></div>' +
        '<p class="insp-blurb">' + def.blurb + '</p>' + statsRows(ui.sel, 1, false) +
        '<p class="hint">Click a free cell beside the lane. Esc to cancel.</p>';
    } else {
      html = '<h2>Inspector</h2><p class="hint">Pick a defense, then click a cell beside the lane. Click a built defense to upgrade or sell it. Selling returns 60% of what you spent.</p>';
    }
    el.innerHTML = html;
  }

  /* ---------- next-wave panel ---------- */
  var foeSig = '';
  function syncFoes() {
    var n = g.state === 'wave' ? g.wave : g.wave + 1;
    var sig = n + '|' + g.state;
    if (sig === foeSig) return;
    foeSig = sig;
    $('foe-title').textContent = g.state === 'wave' ? 'Wave ' + g.wave + ' of ' + P.WAVES.length : 'Next: wave ' + n + ' of ' + P.WAVES.length;
    var list = P.waveSummary(n);
    var html = '';
    list.forEach(function (it) {
      var d = P.ENEMIES[it.type];
      html += '<div class="foe"><canvas class="gl" data-kind="foe:' + it.type + '" data-s="34"></canvas><div><b>' + d.name +
        '<span>×' + it.count + '</span>' + (d.stealth ? '<span class="tag">stealth</span>' : '') + (d.boss ? '<span class="tag">boss</span>' : '') +
        '</b><small>' + d.note + '</small></div></div>';
    });
    $('foes').innerHTML = html || '<p class="hint">No more waves.</p>';
    paintIcons($('foes'));
  }

  /* ---------- HUD ---------- */
  var hudSig = '';
  function syncHud() {
    var sig = [g.integrity, g.money, g.wave, g.state, ui.sel, ui.paused, ui.speed, ui.muted, ui.started].join('|');
    if (sig === hudSig) return;
    hudSig = sig;
    $('hud-int').textContent = g.integrity + '/' + P.START_INTEGRITY;
    var pct = Math.max(0, g.integrity / P.START_INTEGRITY);
    $('hud-bar').style.width = (pct * 100) + '%';
    $('hud-meter').classList.toggle('low', pct <= 0.3);
    $('hud-money').textContent = '$' + g.money;
    $('hud-wave').textContent = g.wave + '/' + P.WAVES.length;
    var b = $('btn-wave');
    if (g.state === 'build') {
      b.disabled = !ui.started;
      b.textContent = g.wave + 1 >= P.WAVES.length ? 'Start final wave' : 'Start wave ' + (g.wave + 1);
    } else {
      b.disabled = true;
      b.textContent = g.state === 'wave' ? 'Wave ' + g.wave + ' running' : 'Shift over';
    }
    $('btn-speed').textContent = ui.speed + '×';
    $('btn-pause').textContent = ui.paused ? 'Resume' : 'Pause';
    $('btn-mute').textContent = ui.muted ? 'Sound off' : 'Sound on';
    var defs = document.querySelectorAll('.def');
    for (var i = 0; i < defs.length; i++) {
      var k = defs[i].getAttribute('data-def');
      defs[i].classList.toggle('sel', ui.sel === k);
      defs[i].classList.toggle('poor', g.money < P.DEFS[k].cost);
    }
  }

  /* ---------- events from the game ---------- */
  var BEST_KEY = 'perimeter.best';
  function readBest() {
    try { return JSON.parse(localStorage.getItem(BEST_KEY)) || { cleared: 0, wins: 0 }; } catch (e) { return { cleared: 0, wins: 0 }; }
  }
  function writeBest(b) { try { localStorage.setItem(BEST_KEY, JSON.stringify(b)); } catch (e) { /* storage is optional */ } }

  function showOutro(won) {
    var cleared = won ? P.WAVES.length : Math.max(0, g.wave - 1);
    var best = readBest();
    best.cleared = Math.max(best.cleared, cleared);
    if (won) best.wins = (best.wins || 0) + 1;
    writeBest(best);
    var title = $('outro-title');
    title.textContent = won ? 'Shift complete' : 'Core breached';
    title.className = won ? 'win' : 'loss';
    $('outro-lede').textContent = won ? 'All 12 waves held. The network is still yours.' : 'The core ran out of integrity. Review what got through and try again.';
    $('outro-stats').innerHTML =
      '<dt>Waves cleared</dt><dd>' + cleared + ' / ' + P.WAVES.length + '</dd>' +
      '<dt>Threats blocked</dt><dd>' + g.stats.kills + '</dd>' +
      '<dt>Threats leaked</dt><dd>' + g.stats.leaks + '</dd>' +
      '<dt>Defenses built</dt><dd>' + g.stats.built + '</dd>' +
      '<dt>Core integrity left</dt><dd>' + g.integrity + ' / ' + P.START_INTEGRITY + '</dd>' +
      '<dt>Best run</dt><dd>' + best.cleared + ' / ' + P.WAVES.length + ' waves</dd>';
    $('outro').hidden = false;
    $('btn-again').focus();
  }

  function processEvents() {
    var evs = g.events;
    if (!evs.length) return;
    g.events = [];
    var now = performance.now();
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i];
      switch (e.type) {
        case 'kill':
          burst(e.x, e.y, ENEMY_COLOR[e.kind], e.kind === 'ransomware' ? 30 : 8, 2.6);
          floater(e.x, e.y - 0.2, '+$' + e.reward, C.money);
          if (now - lastBeep > 40) { beep(520 + Math.random() * 120, 0.07, 'square', 0.03, 260); lastBeep = now; }
          break;
        case 'hit': burst(e.x, e.y, '#ffffff', 2, 1.6); break;
        case 'blast': ring(e.x, e.y, e.radius, C.money); beep(150, 0.18, 'sawtooth', 0.04, 60); break;
        case 'leak':
          ui.shake = 0.3; ui.coreFlash = 0.5;
          toast(P.ENEMIES[e.kind].name + ' reached the core (−' + e.amount + ')');
          beep(110, 0.3, 'sawtooth', 0.08, 50);
          break;
        case 'place': ring(e.x, e.y, 0.6, C.def); beep(440, 0.08, 'triangle', 0.05, 660); break;
        case 'upgrade': ring(e.x, e.y, 0.7, C.money); burst(e.x, e.y, C.money, 10, 2); beep(660, 0.12, 'triangle', 0.05, 990); break;
        case 'sell': beep(300, 0.1, 'triangle', 0.04, 200); break;
        case 'wave': toast('Wave ' + e.wave + ' incoming'); beep(220, 0.25, 'sawtooth', 0.05, 330); break;
        case 'clear': toast('Wave ' + e.wave + ' cleared · +$' + e.bonus, 2200); beep(523, 0.14, 'triangle', 0.05, 784); break;
        case 'won': showOutro(true); break;
        case 'lost': showOutro(false); break;
      }
    }
  }

  /* ---------- actions ---------- */
  var REASONS = { lane: 'Threats walk here. Build beside the lane.', occupied: 'That cell already has a defense.', money: 'Not enough budget.', bounds: 'Outside the grid.', over: 'The shift is over.' };

  function selectDef(k) {
    ensureAudio();
    ui.sel = ui.sel === k ? null : k;
    ui.selTower = null;
  }
  function cancel() { ui.sel = null; ui.selTower = null; }
  function startWave() { ensureAudio(); if (ui.started && g.startWave()) ui.sel = ui.sel; }
  function upgradeSel() {
    if (!ui.selTower) return;
    var r = g.upgrade(ui.selTower);
    if (!r.ok && r.reason === 'money') toast(REASONS.money);
  }
  function sellSel() {
    if (!ui.selTower) return;
    g.sell(ui.selTower);
    ui.selTower = null;
  }
  function togglePause() { if (ui.started && g.state !== 'won' && g.state !== 'lost') ui.paused = !ui.paused; }
  function cycleSpeed() { ui.speed = ui.speed === 1 ? 2 : ui.speed === 2 ? 3 : 1; }
  function toggleMute() { ui.muted = !ui.muted; if (!ui.muted) ensureAudio(); }
  function restart() {
    g = newGame();
    particles = [];
    ui.sel = null; ui.selTower = null; ui.paused = false; ui.shake = 0; ui.coreFlash = 0;
    inspSig = ''; foeSig = ''; hudSig = '';
    $('outro').hidden = true;
  }

  function cellFromEvent(ev) {
    var r = cv.getBoundingClientRect();
    var c = Math.floor((ev.clientX - r.left) / r.width * P.COLS);
    var rw = Math.floor((ev.clientY - r.top) / r.height * P.ROWS);
    if (c < 0 || rw < 0 || c >= P.COLS || rw >= P.ROWS) return null;
    return { c: c, r: rw };
  }

  cv.addEventListener('pointermove', function (ev) { ui.hover = cellFromEvent(ev); });
  cv.addEventListener('pointerleave', function () { ui.hover = null; });
  cv.addEventListener('contextmenu', function (ev) { ev.preventDefault(); cancel(); });
  cv.addEventListener('pointerdown', function (ev) {
    if (!ui.started || ev.button === 2) return;
    ensureAudio();
    var cell = cellFromEvent(ev);
    ui.hover = cell;
    if (!cell) return;
    if (ui.sel) {
      var res = g.place(ui.sel, cell.c, cell.r);
      if (!res.ok) toast(REASONS[res.reason] || 'Cannot build here.');
    } else {
      var tw = g.towerAt(cell.c, cell.r);
      ui.selTower = tw ? tw.id : null;
    }
  });

  $('shop').addEventListener('click', function (ev) {
    var b = ev.target.closest('.def');
    if (b && ui.started) selectDef(b.getAttribute('data-def'));
  });
  $('inspector').addEventListener('click', function (ev) {
    var b = ev.target.closest('button[data-act]');
    if (!b) return;
    if (b.getAttribute('data-act') === 'upgrade') upgradeSel(); else sellSel();
  });
  $('btn-wave').addEventListener('click', startWave);
  $('btn-speed').addEventListener('click', cycleSpeed);
  $('btn-pause').addEventListener('click', togglePause);
  $('btn-mute').addEventListener('click', toggleMute);
  $('btn-again').addEventListener('click', restart);
  $('btn-begin').addEventListener('click', function () {
    ui.started = true;
    $('intro').hidden = true;
    ensureAudio();
    beep(330, 0.15, 'triangle', 0.05, 660);
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (!ui.started) return;
    var k = ev.key;
    var idx = '12345'.indexOf(k);
    if (k.length === 1 && idx !== -1) { selectDef(P.DEF_ORDER[idx]); return; }
    switch (k) {
      case 'Escape': cancel(); break;
      case ' ': ev.preventDefault(); startWave(); break;
      case 'u': case 'U': upgradeSel(); break;
      case 's': case 'S': sellSel(); break;
      case 'p': case 'P': togglePause(); break;
      case 'f': case 'F': cycleSpeed(); break;
      case 'm': case 'M': toggleMute(); break;
    }
  });

  /* ---------- main loop ---------- */
  var last = 0;
  function frame(ts) {
    var dt = Math.min(0.05, (ts - last) / 1000 || 0);
    last = ts;
    var live = ui.started && !ui.paused && g.state !== 'won' && g.state !== 'lost';
    if (live) {
      var rem = dt * ui.speed;
      while (rem > 0) {
        var step = Math.min(rem, 1 / 60);
        g.update(step);
        rem -= step;
        if (g.state === 'won' || g.state === 'lost') break;
      }
      tickParticles(dt);
    }
    processEvents();
    render(ts);
    syncHud();
    syncInspector();
    syncFoes();
    requestAnimationFrame(frame);
  }

  buildShop();
  resize();
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe($('boardwrap'));
  requestAnimationFrame(frame);
}
