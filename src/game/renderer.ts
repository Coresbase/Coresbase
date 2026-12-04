/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
import { PerimeterCore } from './core'
import { getMap } from './maps'
import { exportSave, loadSave, type SaveData } from './save'
import { readLocalLeaderboard, recordEndlessScore } from './scoreboard'
import { INCIDENT_BY_ID, LOADOUT_BY_ID } from './runOptions'
import {
  CORE_SPRITE_URL,
  ICON_PLUS_URL,
  ICON_STAR_URL,
  getEnemySpriteUrl,
  getLoadedSprite,
  getTowerSpriteUrl,
  onSpriteAssetLoaded,
  preloadGameSprites,
} from './uiAssets'
import {
  drawAnimatedProjectile,
  drawCoreSpriteAnimated,
  drawCyberBattlefieldGrid,
  drawCyberPathway,
  drawDetailedEnemy,
  drawSpriteBurst,
  drawTowerSpriteAnimated,
} from './spriteAnimations'
import type { CompletedRun, CertificationUnlockId } from './certification'

/* Perimeter: renderer, input and DOM panels. Reads state from PerimeterCore.Game; never changes rules. */
export function mountGame(
  initialSave: SaveData | null = null,
  onSave?: (save: SaveData) => void,
  onResetSave?: () => void,
  onRunComplete?: (run: CompletedRun) => number,
  onRunStarted?: () => void,
  unlockedContentIds: CertificationUnlockId[] = [],
) {
  preloadGameSprites();
  const lifecycle = new AbortController();
  const P = PerimeterCore;
  const $ = function (id) {
    const element = document.getElementById(id);
    if (!element) throw new Error('Missing game element #' + id);
    return element;
  };
  const cv = $('board');
  const ctx = cv.getContext('2d');
  if (!ctx) throw new Error('Unable to create the game canvas context.');
  const cssv = getComputedStyle(document.documentElement);
  function cvar(n) { return cssv.getPropertyValue(n).trim(); }
  const C = {
    bg: cvar('--bg'), grid: cvar('--grid'), lane: cvar('--lane'), line: cvar('--line'),
    text: cvar('--text'), muted: cvar('--muted'), def: cvar('--defense'), threat: cvar('--threat'),
    money: cvar('--money'), core: cvar('--core')
  };
  const ENEMY_COLOR = {
    phish: C.threat, botnet: '#ff9f5c', malware: '#ff4d88', zeroday: '#c58bff', ransomware: '#ff3b3b',
    worm: '#8ee05b', wormling: '#b5f08d', ddos: '#ffb65c', insider: '#ff85c8',
    rootkit: '#44b6ff', phishingkit: '#ffd166', herder: '#ff5d52', apt: '#d3a6ff'
  };
  const SHOT_COLOR = { firewall: C.def, antivirus: '#9ad0ff', sandbox: C.money, hunter: '#ff5d5d' };
  const MONO = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';

  let config = initialSave
    ? {
        mapId: initialSave.mapId,
        difficulty: initialSave.difficulty,
        mode: initialSave.mode,
        loadout: initialSave.loadout,
        incident: initialSave.incident,
        unlockedContentIds: initialSave.unlockedContentIds,
      }
    : {
        mapId: P.DEFAULT_MAP_ID,
        difficulty: 'engineer',
        mode: 'campaign',
        loadout: 'blue-team-lead',
        incident: 'none',
        unlockedContentIds,
      };
  let g = initialSave ? loadSave(initialSave) : newGame(config);
  const ui = { sel: null, selTower: null, hover: null, paused: false, speed: 1, started: Boolean(initialSave), muted: false, shake: 0, coreFlash: 0 };
  const reduceMotionQuery = typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  let animTime = 0;
  let particles = [];
  let leakMarks = [];
  const upgradeFlashes = new Map();
  let cs = 40;
  let dpr = 1;

  function newGame(runConfig) {
    const game = new P.Game((Math.random() * 1e9) | 0, runConfig || config);
    game.recordEvents = true;
    return game;
  }
  function sparkBurst(x, y, col, n, speed) {
    for (let i = 0; i < n && particles.length < 420; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.5 + Math.random());
      particles.push({
        k: 'spark', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: 0.2, max: 0.2, col: col
      });
    }
  }

  /* ---------- audio (starts only after a click or key press) ---------- */
  let actx = null;
  let lastBeep = 0;
  function ensureAudio() {
    if (actx || ui.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) actx = new AC();
    } catch { actx = null; }
  }

  function showWaveBanner(message) {
    const banner = $('wave-banner');
    banner.textContent = message;
    banner.classList.remove('show');
    void banner.offsetWidth;
    banner.classList.add('show');
  }
  function beep(f, d, type, vol, slideTo) {
    if (!actx || ui.muted) return;
    try {
      const now = actx.currentTime;
      const o = actx.createOscillator();
      const gn = actx.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(f, now);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, now + d);
      gn.gain.setValueAtTime(vol || 0.05, now);
      gn.gain.exponentialRampToValueAtTime(0.0001, now + d);
      o.connect(gn);
      gn.connect(actx.destination);
      o.start(now);
      o.stop(now + d + 0.02);
    } catch { /* audio is optional */ }  
  }

  /* ---------- toast ---------- */
  let toastTimer = 0;
  const TOAST_LEVEL_LABEL = {
    success: 'Success',
    warning: 'Warning',
    error: 'Error',
    info: 'Notice',
  };
  function toast(msg, ms, level) {
    const el = $('toast');
    const resolvedLevel = level && TOAST_LEVEL_LABEL[level] ? level : 'info';
    el.dataset.level = resolvedLevel;
    const levelEl = document.getElementById('toast-level');
    const msgEl = document.getElementById('toast-msg');
    if (levelEl) levelEl.textContent = TOAST_LEVEL_LABEL[resolvedLevel];
    if (msgEl) msgEl.textContent = msg;
    else el.textContent = msg;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, ms || 2100);
  }

  /* ---------- sizing ---------- */
  function resize() {
    if (lifecycle.signal.aborted) return;
    const w = $('boardwrap').clientWidth;
    if (!w) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.style.height = (w * g.map.rows / g.map.cols) + 'px';
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(w * dpr * g.map.rows / g.map.cols);
    cs = cv.width / g.map.cols;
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

  function drawContainedSprite(c, img, cx, cy, boxSize) {
    const nw = img.naturalWidth || 1;
    const nh = img.naturalHeight || 1;
    const scale = Math.min(boxSize / nw, boxSize / nh);
    const w = nw * scale;
    const h = nh * scale;
    c.drawImage(img, cx - w / 2, cy - h / 2, w, h);
  }

  function drawTower(c, type, x, y, level, angle, flash, recoil, opts) {
    const o = opts || {};
    const renderedSprite = drawTowerSpriteAnimated(c, {
      type: type,
      x: x,
      y: y,
      level: level || 1,
      angle: angle || 0,
      flash: flash || 0,
      recoil: recoil || 0,
      disabled: o.disabled || 0,
      branch: o.branch || null,
      selected: Boolean(o.selected),
      upgradeFlash: o.upgradeFlash || 0,
      timeSec: o.timeSec || 0,
      colors: { def: C.def, money: C.money, core: C.core, threat: C.threat },
    });
    if (renderedSprite) return;

    c.save();
    c.translate(x, y);

    c.fillStyle = '#10223a';
    c.strokeStyle = C.def;
    c.lineWidth = 0.05;
    rr(c, -0.4, -0.4, 0.8, 0.8, 0.12);
    c.fill();
    c.stroke();
    const ink = flash > 0 ? '#ffffff' : C.def;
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
    } else if (type === 'honeypot') {
      c.beginPath();
      c.arc(0, 0, 0.22, 0, Math.PI * 2);
      c.moveTo(-0.12, -0.12); c.lineTo(0.12, 0.12);
      c.moveTo(0.12, -0.12); c.lineTo(-0.12, 0.12);
      c.stroke();
    } else if (type === 'patchserver') {
      c.strokeRect(-0.24, -0.24, 0.48, 0.48);
      c.beginPath(); c.moveTo(-0.12, 0); c.lineTo(0.12, 0); c.moveTo(0, -0.12); c.lineTo(0, 0.12); c.stroke();
    } else if (type === 'vault') {
      c.strokeRect(-0.24, -0.24, 0.48, 0.48);
      c.beginPath(); c.arc(0, 0, 0.12, 0, Math.PI * 2); c.stroke();
    } else if (type === 'hunter') {
      c.beginPath();
      c.moveTo(-0.26, 0.18); c.lineTo(-0.26, -0.18); c.lineTo(0.18, 0); c.closePath();
      c.moveTo(0.18, 0); c.lineTo(0.34, 0);
      c.stroke();
    } else if (type === 'forensics') {
      c.beginPath(); c.arc(-0.04, -0.04, 0.19, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(0.1, 0.1); c.lineTo(0.28, 0.28); c.stroke();
    }
    if (type === 'firewall' || type === 'antivirus' || type === 'sandbox' || type === 'hunter') {
      c.save();
      c.rotate(angle || 0);
      c.translate(-(recoil || 0), 0);
      c.fillRect(0.2, -0.04, 0.2, 0.08);
      if (flash > 0) {
        c.fillStyle = C.money;
        c.beginPath();
        c.arc(0.43, 0, 0.1 + flash * 0.45, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
    if (level > 0) {
      c.fillStyle = C.money;
      for (let i = 0; i < level; i++) {
        c.beginPath();
        c.arc(-0.16 + i * 0.16, 0.33, 0.035, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  }

  function drawEnemy(c, e, timeSec) {
    const col = ENEMY_COLOR[e.type];
    let dirX = 1;
    let dirY = 0;
    if (e.detour) {
      const tx = e.detour.phase === 'to-decoy' ? e.detour.x : e.detour.returnX;
      const ty = e.detour.phase === 'to-decoy' ? e.detour.y : e.detour.returnY;
      dirX = tx - e.x;
      dirY = ty - e.y;
    } else if (typeof e.routeId === 'string' && typeof e.dist === 'number') {
      const p0 = g.pathPosition(e.routeId, Math.max(0, e.dist - 0.14));
      const p1 = g.pathPosition(e.routeId, e.dist + 0.14);
      dirX = p1.x - p0.x;
      dirY = p1.y - p0.y;
    }
    drawDetailedEnemy(c, { ...e, dirX: dirX, dirY: dirY }, timeSec || 0, col, C.bg);
  }

  /* ---------- particles ---------- */
  function burst(x, y, col, n, speed) {
    for (let i = 0; i < n && particles.length < 420; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      particles.push({ k: 'dot', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.45, max: 0.45, col: col, sz: 0.04 + Math.random() * 0.03 });
    }
  }
  function burstSprite(x, y, fxKind, size, life, rot) {
    if (particles.length >= 420) return;
    particles.push({
      k: 'spriteBurst',
      x: x,
      y: y,
      fxKind: fxKind,
      size: size || 0.72,
      life: life || 0.34,
      max: life || 0.34,
      rot: rot || 0,
    });
  }
  function ring(x, y, r, col) { particles.push({ k: 'ring', x: x, y: y, r: r, life: 0.35, max: 0.35, col: col }); }
  function beam(x, y, col) { particles.push({ k: 'beam', x: x, y: y, life: 0.55, max: 0.55, col: col }); }
  function floater(x, y, text, col) { particles.push({ k: 'txt', x: x, y: y, life: 0.8, max: 0.8, text: text, col: col }); }
  function tickParticles(dt) {
    const out = [];
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) continue;
      if (p.k === 'dot' || p.k === 'spark') { p.x += p.vx * dt; p.y += p.vy * dt; }
      if (p.k === 'txt') p.y -= 0.6 * dt;
      out.push(p);
    }
    particles = out;
    if (upgradeFlashes.size) {
      upgradeFlashes.forEach(function (rem, id) {
        const next = rem - dt;
        if (next <= 0) upgradeFlashes.delete(id);
        else upgradeFlashes.set(id, next);
      });
    }
    ui.shake = Math.max(0, ui.shake - dt);
    ui.coreFlash = Math.max(0, ui.coreFlash - dt);
  }

  /* ---------- board render ---------- */
  function render() {
    const c = ctx;
    let i, e, tw;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = C.bg;
    c.fillRect(0, 0, cv.width, cv.height);
    const sx = ui.shake > 0 ? (Math.random() - 0.5) * 0.14 * (ui.shake / 0.3) : 0;
    const sy = ui.shake > 0 ? (Math.random() - 0.5) * 0.14 * (ui.shake / 0.3) : 0;
    c.setTransform(cs, 0, 0, cs, sx * cs, sy * cs);

    const activeTime = reduceMotionQuery && reduceMotionQuery.matches ? 0 : animTime;

    drawCyberBattlefieldGrid(c, {
      cols: g.map.cols,
      rows: g.map.rows,
      coreCell: g.map.coreCell,
      timeSec: activeTime,
      bgColor: C.bg,
      gridColor: C.grid,
      defColor: C.def,
      coreColor: C.core,
    });

    // cyber pathway
    drawCyberPathway(c, {
      routes: g.map.routes,
      timeSec: activeTime,
      activeEnemies: g.enemies.length,
      cols: g.map.cols,
      rows: g.map.rows,
      laneColor: C.lane,
      lineColor: C.line,
      defColor: C.def,
      threatColor: C.threat,
      coreColor: C.core,
    });
    for (let routeIndex = 0; routeIndex < g.map.routes.length; routeIndex++) {
      const waypoints = g.map.routes[routeIndex].waypoints;
      label(c, routeIndex === 0 && g.map.routes.length === 1 ? 'INTERNET' : g.map.routes[routeIndex].id.toUpperCase() + ' ENTRY',
        0.12, waypoints[0][1] - 0.38, 0.145, C.muted);
    }

    for (i = 0; i < g.enemies.length; i++) {
      e = g.enemies[i];
      if (!e.detour) continue;
      const targetX = e.detour.phase === 'to-decoy' ? e.detour.x : e.detour.returnX;
      const targetY = e.detour.phase === 'to-decoy' ? e.detour.y : e.detour.returnY;
      c.save();
      c.strokeStyle = C.def;
      c.lineWidth = 0.045;
      c.setLineDash([0.12, 0.1]);
      c.beginPath();
      c.moveTo(e.x, e.y);
      c.lineTo(targetX, targetY);
      c.stroke();
      c.setLineDash([]);
      c.beginPath();
      c.arc(targetX, targetY, 0.12, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    for (let regionIndex = 0; regionIndex < g.map.blockedRegions.length; regionIndex++) {
      const region = g.map.blockedRegions[regionIndex];
      if (g.wave >= region.opensAfterWave) continue;
      c.fillStyle = 'rgba(126, 145, 167, .26)';
      c.strokeStyle = 'rgba(190, 204, 221, .45)';
      c.lineWidth = 0.035;
      for (const [col, row] of region.cells) {
        c.fillRect(col, row, 1, 1);
        c.strokeRect(col + 0.08, row + 0.08, 0.84, 0.84);
      }
      label(c, 'LOCKED', region.cells[0][0] + 0.5, region.cells[0][1] + 0.5, 0.12, C.text, 'center');
    }

    // core
    const cc = g.map.coreCell;
    const flash = ui.coreFlash > 0;
    const coreImg = getLoadedSprite(CORE_SPRITE_URL);
    if (coreImg) {
      drawCoreSpriteAnimated(c, {
        img: coreImg,
        cx: cc[0] + 0.5,
        cy: cc[1] + 0.5,
        timeSec: activeTime,
        coreFlash: ui.coreFlash,
        integrityRatio: g.integrity / P.START_INTEGRITY,
        colors: { core: C.core, def: C.def, threat: C.threat, money: C.money },
      });
      label(c, 'CORE', cc[0] + 0.5, cc[1] + 0.92, 0.13, flash ? C.threat : C.core, 'center');
    } else {
      c.fillStyle = flash ? 'rgba(84, 20, 32, 0.85)' : 'rgba(18, 20, 48, 0.78)';
      c.strokeStyle = flash ? C.threat : C.core;
      c.lineWidth = 0.05;
      rr(c, cc[0] + 0.05, cc[1] + 0.05, 0.9, 0.9, 0.14);
      c.fill();
      c.stroke();
      label(c, 'CORE', cc[0] + 0.5, cc[1] + 0.5, 0.2, flash ? C.threat : C.core, 'center');
    }
    for (let i = 0; i < leakMarks.length; i++) {
      const mark = leakMarks[i];
      c.save();
      c.strokeStyle = C.threat;
      c.fillStyle = C.threat;
      c.lineWidth = 0.06;
      c.beginPath();
      c.arc(mark.x, mark.y, 0.28 + Math.min(i, 3) * 0.06, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.moveTo(mark.x - 0.14, mark.y - 0.14);
      c.lineTo(mark.x + 0.14, mark.y + 0.14);
      c.moveTo(mark.x + 0.14, mark.y - 0.14);
      c.lineTo(mark.x - 0.14, mark.y + 0.14);
      c.stroke();
      c.restore();
    }

    // placement preview and range rings
    const hv = ui.hover;
    if (hv && ui.sel) {
      const chk = g.checkPlace(ui.sel, hv.c, hv.r);
      c.globalAlpha = 0.22;
      c.fillStyle = chk.ok ? C.def : C.threat;
      c.fillRect(hv.c, hv.r, 1, 1);
      c.globalAlpha = chk.ok ? 0.68 : 0.34;
      const previewImg = getLoadedSprite(getTowerSpriteUrl(ui.sel, 1));
      if (previewImg) {
        drawContainedSprite(c, previewImg, hv.c + 0.5, hv.r + 0.5, 0.82);
      }
      c.globalAlpha = 1;
      ring2(c, hv.c + 0.5, hv.r + 0.5, g.getTowerStats(ui.sel, 1).range, chk.ok ? C.def : C.threat);
    } else if (hv && !ui.selTower) {
      const hover = g.towerAt(hv.c, hv.r);
      if (hover) ring2(c, hover.x, hover.y, g.getTowerStats(hover.type, hover.level, hover.branch).range, C.muted);
    }
    const sel = ui.selTower ? g.getTower(ui.selTower) : null;
    if (sel) {
      ring2(c, sel.x, sel.y, g.getTowerStats(sel.type, sel.level, sel.branch).range, C.money);
      c.strokeStyle = C.money;
      c.lineWidth = 0.05;
      rr(c, sel.c + 0.02, sel.r + 0.02, 0.96, 0.96, 0.14);
      c.stroke();
    }

    for (i = 0; i < g.towers.length; i++) {
      tw = g.towers[i];
      drawTower(c, tw.type, tw.x, tw.y, tw.level, tw.angle, tw.flash, tw.recoil, {
        disabled: tw.disabled,
        branch: tw.branch,
        selected: ui.selTower === tw.id,
        upgradeFlash: upgradeFlashes.get(tw.id) || 0,
        timeSec: activeTime,
      });
    }
    for (i = 0; i < g.enemies.length; i++) {
      e = g.enemies[i];
      if (!(e.stealth && !e.revealed)) continue;
      drawEnemy(c, e, activeTime);
    }
    for (i = 0; i < g.enemies.length; i++) {
      e = g.enemies[i];
      if (e.stealth && !e.revealed) continue;
      drawEnemy(c, e, activeTime);
    }
    for (i = 0; i < g.projectiles.length; i++) {
      const pr = g.projectiles[i];
      const baseDmg = P.DEFS[pr.kind] && P.DEFS[pr.kind].damage;
      const powerScale = baseDmg ? pr.damage / baseDmg : 1;
      drawAnimatedProjectile(c, { ...pr, powerScale: powerScale }, activeTime, SHOT_COLOR[pr.kind] || '#ffffff');
    }
    for (i = 0; i < particles.length; i++) {
      const p = particles[i];
      c.globalAlpha = Math.max(0, p.life / p.max);
      if (p.k === 'dot') {
        c.fillStyle = p.col;
        c.fillRect(p.x - p.sz / 2, p.y - p.sz / 2, p.sz, p.sz);
      } else if (p.k === 'ring') {
        const grow = 1 - p.life / p.max;
        c.strokeStyle = p.col;
        c.lineWidth = 0.04;
        c.beginPath();
        c.arc(p.x, p.y, p.r * (0.3 + grow * 0.7), 0, Math.PI * 2);
        c.stroke();
      } else if (p.k === 'beam') {
        const grow = 1 - p.life / p.max;
        c.save();
        c.globalCompositeOperation = 'lighter';
        const grad = c.createLinearGradient(p.x, p.y + 0.35, p.x, p.y - 0.85 - grow * 0.55);
        grad.addColorStop(0, p.col);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = grad;
        const bw = 0.42 * (1 - grow * 0.65);
        c.fillRect(p.x - bw / 2, p.y - 0.85 - grow * 0.55, bw, 1.2 + grow * 0.55);
        c.restore();
      } else if (p.k === 'spark') {
        c.strokeStyle = p.col;
        c.lineWidth = 0.035;
        c.beginPath();
        c.moveTo(p.x, p.y);
        c.lineTo(p.x - p.vx * p.life * 0.35, p.y - p.vy * p.life * 0.35);
        c.stroke();
      } else if (p.k === 'spriteBurst') {
        drawSpriteBurst(c, p);
      } else {
        label(c, p.text, p.x, p.y, 0.22, p.col, 'center');
      }
    }
    c.globalAlpha = 1;

    if (ui.paused && ui.started) {
      c.fillStyle = C.bg;
      c.globalAlpha = 0.52;
      c.fillRect(0, 0, g.map.cols, g.map.rows);
      c.globalAlpha = 1;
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
    const list = root.querySelectorAll('canvas.gl');
    for (let i = 0; i < list.length; i++) {
      const cn = list[i];
      const s = +cn.getAttribute('data-s') || 40;
      const d = Math.min(window.devicePixelRatio || 1, 2);
      cn.width = s * d;
      cn.height = s * d;
      cn.style.width = s + 'px';
      cn.style.height = s + 'px';
      const c = cn.getContext('2d');
      c.setTransform(s * d, 0, 0, s * d, 0, 0);
      const kind = cn.getAttribute('data-kind').split(':');
      if (kind[0] === 'def') drawTower(c, kind[1], 0.5, 0.5, 0, 0, 0);
      else drawEnemy(c, { type: kind[1], x: 0.5, y: 0.5, hp: 1, maxHp: 1, hitFlash: 0, stealth: false, revealed: true }, 0);
    }
  }

  function emitPanelSync(tab) {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent('coresbase:panel-state', {
      detail: {
        tab: tab,
        selectedTower: Boolean(ui.selTower),
        buildingDef: Boolean(ui.sel),
        patchCount: g.patchIds.length,
        waveNum: g.state === 'wave' ? g.wave : g.wave + 1,
      }
    }));
  }

  /* ---------- shop ---------- */
  function buildShop() {
    let html = '';
    P.DEF_ORDER.forEach(function (k) {
      const d = P.DEFS[k];
      const spriteUrl = getTowerSpriteUrl(k, 1);
      if (d.unlockId && !unlockedContentIds.includes(d.unlockId)) return;
      html += '<button type="button" class="def" data-def="' + k + '" title="' + d.name + ' (key ' + d.hotkey + ')">' +
        (spriteUrl
          ? '<img class="def-sprite" src="' + spriteUrl + '" alt="" decoding="async" />'
          : '<canvas class="gl" data-kind="def:' + k + '" data-s="28"></canvas>') +
        '<div class="def-info">' +
        '<span class="def-name">' + d.name + '</span>' +
        '<div class="def-sub">' +
        '<span class="cost" data-cost-for="' + k + '">$' + d.cost + '</span>' +
        '<kbd>' + d.hotkey + '</kbd>' +
        '</div></div></button>';
    });
    $('shop').innerHTML = html;
    paintIcons($('shop'));
  }

  function buildGlossary() {
    let html = '<h2>Defenses</h2>';
    P.DEF_ORDER.forEach(function (key) {
      const item = P.DEFS[key];
      const spriteUrl = getTowerSpriteUrl(key, 1);
      html += '<article class="glossary-entry">' +
        (spriteUrl
          ? '<img class="glossary-sprite" src="' + spriteUrl + '" alt="" loading="lazy" decoding="async" />'
          : '<canvas class="gl" data-kind="def:' + key + '" data-s="34"></canvas>') +
        '<div><b>' + item.name + '</b><p>' + (item.fact || item.blurb) + '</p></div></article>';
    });
    html += '<h2>Threats</h2>';
    Object.keys(P.ENEMIES).forEach(function (key) {
      const item = P.ENEMIES[key];
      const enemySpriteUrl = getEnemySpriteUrl(key);
      html += '<article class="glossary-entry">' +
        (enemySpriteUrl
          ? '<img class="glossary-sprite" src="' + enemySpriteUrl + '" alt="" loading="lazy" decoding="async" />'
          : '<canvas class="gl" data-kind="foe:' + key + '" data-s="34"></canvas>') +
        '<div><b>' + item.name + '</b><p>' + (item.fact || item.note) + '</p></div></article>';
    });
    $('glossary').innerHTML = html;
    paintIcons($('glossary'));
  }

  /* ---------- inspector ---------- */
  function statsRows(type, lvl, showNext, branch) {
    const s = g.getTowerStats(type, lvl, branch);
    const n = showNext && lvl < P.MAX_LEVEL ? g.getTowerStats(type, lvl + 1, branch) : null;
    const rows = [];
    function add(lab, val, nv) { rows.push('<dt>' + lab + '</dt><dd>' + val + (nv ? ' <i>→ ' + nv + '</i>' : '') + '</dd>'); }
    add('Range', s.range.toFixed(1) + ' cells', n && n.range.toFixed(1));
    if (s.damage) {
      add('Damage', Math.round(s.damage), n && Math.round(n.damage));
      add('Fire rate', (1 / s.rate).toFixed(2) + '/s', n && (1 / n.rate).toFixed(2) + '/s');
    }
    if (s.splash) add('Blast radius', s.splash.toFixed(1));
    if (s.lure) add('Diversion', 'decoy and return');
    if (s.bonus) add('Vs ' + s.bonus.tag, '×' + s.bonus.mult);
    if (s.slow) add('Slows by', Math.round(s.slow * 100) + '%', n && Math.round(n.slow * 100) + '%');
    if (s.vuln) add('Extra damage taken', '+' + Math.round(s.vuln * 100) + '%', n && '+' + Math.round(n.vuln * 100) + '%');
    if (s.reveal) add('Reveals', 'stealth threats');
    return '<dl class="kv">' + rows.join('') + '</dl>';
  }

  function targetModeControl(tower) {
    const modes = [
      ['first', 'First (furthest along)'],
      ['last', 'Last (nearest entrance)'],
      ['strongest', 'Strongest (most health)'],
      ['weakest', 'Weakest (least health)']
    ];
    return '<label class="target-mode">Targeting<select id="tower-target" aria-label="Targeting mode">' +
      modes.map(function (mode) {
        return '<option value="' + mode[0] + '"' + (tower.targetMode === mode[0] ? ' selected' : '') + '>' + mode[1] + '</option>';
      }).join('') + '</select></label>';
  }

  function branchControl(tower) {
    const branches = P.BRANCHES[tower.type];
    if (!branches || tower.level < P.MAX_LEVEL) return '';
    if (tower.branch) {
      return '<p class="branch-choice"><img class="hud-img-icon-sm" src="' + ICON_STAR_URL + '" alt="" aria-hidden="true" decoding="async" /> Specialty: ' + branches[tower.branch] + '</p>';
    }
    return '<div class="branch-choice">' +
      '<button type="button" class="btn" data-branch="alpha">α ' + branches.alpha + '</button>' +
      '<button type="button" class="btn" data-branch="beta">β ' + branches.beta + '</button>' +
      '</div>';
  }

  let inspSig = '';
  function syncInspector() {
    const tw = ui.selTower ? g.getTower(ui.selTower) : null;
    if (ui.selTower && !tw) ui.selTower = null;
    const upCost = tw ? g.getUpgradeCost(tw.type, tw.level) : null;
    const sig = [ui.sel, ui.selTower, tw && tw.level, tw && tw.targetMode, tw && tw.branch, tw && upCost !== null && g.money >= upCost, g.state].join('|');
    if (sig === inspSig) return;
    inspSig = sig;
    const el = $('inspector');
    let html;
    if (tw) {
      const d = P.DEFS[tw.type];
      const canUp = upCost !== null && g.money >= upCost && g.state !== 'won' && g.state !== 'lost';
      const spriteUrl = getTowerSpriteUrl(tw.type, tw.level);
      const branchCls = tw.branch ? ' branch-' + tw.branch : '';
      const upIcon = upCost === null ? ICON_STAR_URL : ICON_PLUS_URL;
      html = '<div class="box-header"><h2>Selected</h2><span class="lv lv-tier-' + tw.level + branchCls + '">Level ' + tw.level + '/' + P.MAX_LEVEL + (tw.branch ? ' · ' + (tw.branch === 'alpha' ? 'α' : 'β') : '') + '</span></div>' +
        '<div class="insp-name">' +
        (spriteUrl ? '<span class="insp-sprite-frame tier-' + tw.level + branchCls + '"><img class="insp-sprite" src="' + spriteUrl + '" alt="" decoding="async" /></span>' : '') +
        '<span>' + d.name + '</span></div>' +
        '<p class="insp-blurb">' + d.blurb + '</p>' + statsRows(tw.type, tw.level, true, tw.branch) +
        (g.getTowerStats(tw.type, tw.level, tw.branch).damage ? targetModeControl(tw) : '') +
        branchControl(tw) +
        '<div class="row2"><button type="button" class="btn upgrade btn-with-icon" data-act="upgrade"' + (canUp ? '' : ' disabled') + '><img class="hud-img-icon-sm" src="' + upIcon + '" alt="" aria-hidden="true" decoding="async" /><span class="btn-label">' + (upCost === null ? 'Max level' : 'Upgrade $' + upCost) + '</span></button>' +
        '<button type="button" class="btn danger" data-act="sell">Sell $' + g.sellValue(tw) + '</button></div>';
    } else if (ui.sel) {
      const def = P.DEFS[ui.sel];
      const spriteUrl = getTowerSpriteUrl(ui.sel, 1);
      html = '<div class="box-header"><h2>Building</h2><span class="lv">$' + def.cost + '</span></div>' +
        '<div class="insp-name">' +
        (spriteUrl ? '<img class="insp-sprite" src="' + spriteUrl + '" alt="" decoding="async" />' : '') +
        '<span>' + def.name + '</span></div>' +
        '<p class="insp-blurb">' + def.blurb + '</p>' + statsRows(ui.sel, 1, false) +
        '<p class="hint">Click an open cell beside the lane. Esc to cancel.</p>';
    } else {
      html = '<div class="box-header"><h2>Inspector</h2></div><p class="hint">Pick a defense in the Defenses tab, then click a cell beside the lane. Click a placed defense to upgrade or sell (60% refund).</p>';
    }
    el.innerHTML = html;
    emitPanelSync();
  }

  /* ---------- next-wave panel ---------- */
  let foeSig = '';
  function syncFoes() {
    const n = g.state === 'wave' ? g.wave : g.wave + 1;
    const sig = n + '|' + g.state + '|' + g.config.mode;
    if (sig === foeSig) return;
    foeSig = sig;
    const countLabel = g.config.mode === 'endless' ? '∞' : g.waveLimit;
    $('foe-title').textContent = g.state === 'wave' ? 'Wave ' + g.wave + ' of ' + countLabel : 'Next: wave ' + n + ' of ' + countLabel;
    const list = P.waveSummary(n, g.config.mode);
    const extraZeroDays = INCIDENT_BY_ID.get(g.config.incident).extraZeroDaysPerWave;
    if (extraZeroDays) {
      const zeroDays = list.find((item) => item.type === 'zeroday');
      if (zeroDays) zeroDays.count += extraZeroDays;
      else list.push({ type: 'zeroday', count: extraZeroDays });
    }
    let html = '';
    list.forEach(function (it) {
      const d = P.ENEMIES[it.type];
      const enemySpriteUrl = getEnemySpriteUrl(it.type);
      const note = d.stealth && g.config.loadout === 'soc-analyst'
        ? 'SOC Analyst reveals it within half of any defense’s range.'
        : d.note;
      html += '<div class="foe">' +
        (enemySpriteUrl
          ? '<img class="foe-sprite" src="' + enemySpriteUrl + '" alt="" decoding="async" />'
          : '<canvas class="gl" data-kind="foe:' + it.type + '" data-s="30"></canvas>') +
        '<div class="foe-info"><div class="foe-head"><b>' + d.name +
        '</b><span class="foe-count">×' + it.count + '</span>' + (d.stealth ? '<span class="tag">· Stealth</span>' : '') + (d.boss ? '<span class="tag boss">· Boss</span>' : '') +
        '</div><small>' + note + '</small></div></div>';
    });
    $('foes').innerHTML = html || '<p class="hint">No more waves.</p>';
    paintIcons($('foes'));
    emitPanelSync();
  }

  /* ---------- HUD ---------- */
  function setBtnText(id, text) {
    const el = $(id);
    const labelEl = el.querySelector('.btn-label');
    if (labelEl) labelEl.textContent = text;
    else el.textContent = text;
  }

  let hudSig = '';
  function syncHud() {
    const sig = [g.integrity, g.money, g.wave, g.state, g.config.mapId, g.config.difficulty, g.config.mode, g.patchIds.join(','), ui.sel, ui.paused, ui.speed, ui.muted, ui.started].join('|');
    if (sig === hudSig) return;
    hudSig = sig;
    const mapName = g.map.name;
    const difficultyName = P.DIFFICULTIES[g.config.difficulty].name;
    const loadoutName = LOADOUT_BY_ID.get(g.config.loadout).name;
    const incidentName = INCIDENT_BY_ID.get(g.config.incident).name;
    $('hud-run').textContent = mapName + ' · ' + difficultyName + ' · ' + P.MODES[g.config.mode] +
      ' · ' + loadoutName + (g.config.incident === 'none' ? '' : ' · ' + incidentName);
    $('hud-int').textContent = g.integrity + '/' + P.START_INTEGRITY;
    const pct = Math.max(0, g.integrity / P.START_INTEGRITY);
    $('hud-bar').style.width = (pct * 100) + '%';
    $('hud-meter').classList.toggle('low', pct <= 0.3);
    $('hud-money').textContent = '$' + g.money;
    const waveCountLabel = g.config.mode === 'endless' ? '∞' : g.waveLimit;
    $('hud-wave').textContent = g.wave + '/' + waveCountLabel;
    const callEarly = $('btn-call-early');
    callEarly.hidden = g.state !== 'wave' || g.wave >= g.waveLimit;
    if (!callEarly.hidden) {
      const nextWave = g.wave + 1;
      setBtnText('btn-call-early', 'Call wave ' + nextWave + ' (+$' + P.earlyWaveBonus(nextWave) + ')');
    }
    const b = $('btn-wave');
    if (g.state === 'build') {
      b.disabled = !ui.started;
      setBtnText('btn-wave', g.config.mode === 'campaign' && g.wave + 1 >= g.waveLimit
        ? 'Start final wave'
        : 'Start wave ' + (g.wave + 1));
    } else {
      b.disabled = true;
      setBtnText('btn-wave', g.state === 'wave'
        ? 'Wave ' + g.wave + ' running'
        : g.state === 'patch' ? 'Choose a Patch' : 'Shift over');
    }
    setBtnText('btn-speed', ui.speed + '×');
    const pauseBtn = $('btn-pause');
    pauseBtn.dataset.paused = ui.paused ? 'true' : 'false';
    setBtnText('btn-pause', ui.paused ? 'Resume' : 'Pause');
    const muteBtn = $('btn-mute');
    muteBtn.dataset.muted = ui.muted ? 'true' : 'false';
    setBtnText('btn-mute', ui.muted ? 'Sound off' : 'Sound on');

    const pauseOpen = ui.paused && ui.started && g.state !== 'won' && g.state !== 'lost';
    $('pause-overlay').hidden = !pauseOpen;
    if (pauseOpen) {
      $('pause-meta').textContent = $('hud-run').textContent;
      $('pause-stat-wave').textContent = g.wave + '/' + waveCountLabel;
      $('pause-stat-int').textContent = g.integrity + '/' + P.START_INTEGRITY;
      $('pause-stat-money').textContent = '$' + g.money;
      $('pause-stat-kills').textContent = String(g.stats.kills);
    }
    setBtnText('btn-pause-speed', 'Speed: ' + ui.speed + '×');
    const pauseMuteBtn = $('btn-pause-mute');
    pauseMuteBtn.dataset.muted = ui.muted ? 'true' : 'false';
    setBtnText('btn-pause-mute', ui.muted ? 'Sound: Off' : 'Sound: On');

    const defs = document.querySelectorAll('.def');
    for (let i = 0; i < defs.length; i++) {
      const k = defs[i].getAttribute('data-def');
      const cost = Math.ceil(P.DEFS[k].cost * g.costMultiplier(k, 'build'));
      defs[i].querySelector('.cost').textContent = '$' + cost;
      defs[i].classList.toggle('sel', ui.sel === k);
      defs[i].classList.toggle('poor', g.money < cost);
    }
  }

  let patchSig = '';
  function syncActivePatches() {
    const sig = g.patchIds.join('|');
    if (sig === patchSig) return;
    patchSig = sig;
    const container = $('active-patches');
    container.innerHTML = g.patchIds.length
      ? g.patchIds.map(function (id) {
        const patch = P.PATCHES.find((item) => item.id === id);
        return patch
          ? '<div class="active-patch rarity-' + patch.rarity + '">' +
              '<div class="active-patch-head"><b>' + patch.name + '</b><span class="active-patch-tier">' + patch.rarity + '</span></div>' +
              '<span>' + patch.decision + '</span>' +
            '</div>'
          : '';
      }).join('')
      : '<p class="hint">No Patches selected yet.</p>';
    emitPanelSync();
  }

  function showPatchOffer() {
    const choices = $('patch-choices');
    choices.innerHTML = g.patchOffer.map(function (id) {
      const patch = P.PATCHES.find((item) => item.id === id);
      if (!patch) return '';
      const rarityLabel = patch.rarity === 'epic'
        ? 'Epic Patch'
        : patch.rarity === 'rare'
          ? 'Rare Patch'
          : 'Common Patch';
      return '<button type="button" class="patch-choice rarity-' + patch.rarity + '" data-patch="' + patch.id + '">' +
        '<div class="patch-choice-inner">' +
          '<div class="patch-choice-head">' +
            '<span class="patch-rarity">' + rarityLabel + '</span>' +
            '<strong class="patch-name">' + patch.name + '</strong>' +
          '</div>' +
          '<p class="patch-desc">' + patch.description + '</p>' +
          '<p class="patch-decision">' + patch.decision + '</p>' +
        '</div>' +
        '</button>';
    }).join('');
    $('patch-overlay').hidden = g.patchOffer.length === 0;
  }

  /* ---------- events from the game ---------- */
  const BEST_KEY = 'perimeter.best';
  let runResultRecorded = false;
  function readBest() {
    try { return JSON.parse(localStorage.getItem(BEST_KEY)) || { cleared: 0, wins: 0 }; } catch { return { cleared: 0, wins: 0 }; }
  }
  function writeBest(b) { try { localStorage.setItem(BEST_KEY, JSON.stringify(b)); } catch { /* storage is optional */ } }

  function showOutro(won) {
    const cleared = won ? g.waveLimit : Math.max(0, g.wave - 1);
    const best = readBest();
    best.cleared = Math.max(best.cleared, cleared);
    if (won) best.wins = (best.wins || 0) + 1;
    writeBest(best);
    const title = $('outro-title');
    title.textContent = g.config.mode === 'endless'
      ? 'Endless run over'
      : won ? 'Shift complete' : 'Core breached';
    title.className = won ? 'win' : 'loss';
    let extraStats = '';
    if (!runResultRecorded) {
      runResultRecorded = true;
      try {
        const pointsAwarded = onRunComplete?.({
          runId: g.runId,
          won,
          mode: g.config.mode,
          difficulty: g.config.difficulty,
          incident: g.config.incident,
          wavesCleared: cleared,
          kills: g.stats.kills,
        }) ?? 0;
        extraStats += '<dt>Certification points</dt><dd>+' + pointsAwarded + '</dd>';
      } catch {
        toast('Certification points could not be saved in this browser.');
      }
    }
    if (g.config.mode === 'endless') {
      try {
        const score = recordEndlessScore(g.config, {
          wave: g.wave,
          kills: g.stats.kills,
          integrity: g.integrity,
        });
        extraStats = '<dt>Run score</dt><dd>' + (g.wave * 100 + g.stats.kills * 10 + g.integrity * 25) +
          '</dd><dt>Local best</dt><dd>' + score.score + ' · wave ' + score.wave + '</dd>';
      } catch {
        toast('Endless score could not be saved locally.', 2200, 'error');
      }
    }
    $('outro-lede').textContent = g.config.mode === 'endless'
      ? 'Your local score is based on waves reached, threats stopped, and core integrity.'
      : won
        ? 'All ' + g.waveLimit + ' waves held. You saved the Network.'
        : 'The core ran out of integrity. Review what got through and try again.';
    $('outro-stats').innerHTML =
      '<dt>Waves cleared</dt><dd>' + cleared + ' / ' + (g.config.mode === 'endless' ? '∞' : g.waveLimit) + '</dd>' +
      '<dt>Threats blocked</dt><dd>' + g.stats.kills + '</dd>' +
      '<dt>Threats leaked</dt><dd>' + g.stats.leaks + '</dd>' +
      '<dt>Defenses built</dt><dd>' + g.stats.built + '</dd>' +
      '<dt>Core integrity left</dt><dd>' + g.integrity + ' / ' + P.START_INTEGRITY + '</dd>' +
      extraStats +
      (g.config.mode === 'campaign'
        ? '<dt>Best run</dt><dd>' + best.cleared + ' / ' + g.waveLimit + ' waves</dd>'
        : '');
    $('leak-log').hidden = leakMarks.length === 0;
    $('leak-log').innerHTML = leakMarks.map(function (mark) {
      return '<div><span class="leak-marker">BREACH</span> Wave ' + mark.wave + ': ' +
        P.ENEMIES[mark.kind].name + ' reached the Core (' + mark.x.toFixed(1) + ', ' + mark.y.toFixed(1) + ')</div>';
    }).join('');
    $('outro').hidden = false;
    $('btn-again').focus();
  }

  function processEvents() {
    const evs = g.events;
    if (!evs.length) return;
    g.events = [];
    const now = performance.now();
    let waveCleared = false;
    for (let i = 0; i < evs.length; i++) {
      const e = evs[i];
      switch (e.type) {
        case 'kill': {
          const isBossKill = e.kind === 'ransomware' || e.kind === 'herder' || e.kind === 'apt';
          ring(e.x, e.y, isBossKill ? 0.9 : 0.44, ENEMY_COLOR[e.kind]);
          burst(e.x, e.y, ENEMY_COLOR[e.kind], isBossKill ? 28 : 12, 2.6);
          if (isBossKill) {
            burstSprite(e.x, e.y, e.kind === 'apt' ? 'arcaneMagenta' : 'fireA', 1.25, 0.44, Math.random() * Math.PI * 2);
            burstSprite(e.x, e.y, 'fireB', 0.9, 0.32, Math.random() * Math.PI * 2);
          } else if (e.kind === 'malware' || e.kind === 'rootkit') {
            burstSprite(e.x, e.y, 'frostLarge', 0.92, 0.36, Math.random() * Math.PI * 2);
          } else if (e.kind === 'zeroday' || e.kind === 'phishingkit') {
            burstSprite(e.x, e.y, 'arcaneMagenta', 0.85, 0.35, Math.random() * Math.PI * 2);
          } else {
            burstSprite(e.x, e.y, 'fireSmall', 0.66, 0.28, Math.random() * Math.PI * 2);
          }
          floater(e.x, e.y - 0.2, '+$' + e.reward, C.money);
          if (now - lastBeep > 40) { beep(520 + Math.random() * 120, 0.07, 'square', 0.03, 260); lastBeep = now; }
          break;
        }
        case 'hit':
          if (e.kind === 'firewall') burstSprite(e.x, e.y, 'fireSmall', 0.38, 0.18, Math.random() * Math.PI * 2);
          else if (e.kind === 'antivirus') burstSprite(e.x, e.y, 'frostA', 0.42, 0.2, Math.random() * Math.PI * 2);
          else if (e.kind === 'hunter') burstSprite(e.x, e.y, 'fireB', 0.48, 0.22, Math.random() * Math.PI * 2);
          sparkBurst(e.x, e.y, '#ffffff', 6, 2.1);
          break;
        case 'blast':
          burstSprite(e.x, e.y, 'arcaneMagenta', Math.max(0.95, e.radius * 1.15), 0.36, Math.random() * Math.PI * 2);
          ring(e.x, e.y, e.radius, C.money);
          beep(150, 0.18, 'sawtooth', 0.04, 60);
          break;
        case 'leak':
          leakMarks.push({ kind: e.kind, wave: e.wave, x: e.x, y: e.y });
          ui.shake = 0.3; ui.coreFlash = 0.5;
          toast(P.ENEMIES[e.kind].name + ' reached the core (−' + e.amount + ')', 2200, 'error');
          beep(110, 0.3, 'sawtooth', 0.08, 50);
          break;
        case 'place': ring(e.x, e.y, 0.6, C.def); beep(440, 0.08, 'triangle', 0.05, 660); break;
        case 'upgrade': {
          const upTower = g.towerAt(Math.floor(e.x), Math.floor(e.y));
          if (upTower) upgradeFlashes.set(upTower.id, 0.85);
          const tierColor = upTower && upTower.level >= 3 ? C.money : C.def;
          beam(e.x, e.y, tierColor);
          ring(e.x, e.y, 0.95, C.money);
          ring(e.x, e.y, 0.55, C.def);
          burst(e.x, e.y, C.money, 14, 2.4);
          sparkBurst(e.x, e.y, '#ffffff', 10, 2.8);
          floater(e.x, e.y - 0.32, upTower ? 'LVL ' + upTower.level : 'UPGRADE', C.money);
          beep(660, 0.14, 'triangle', 0.06, 990);
          break;
        }
        case 'branch': {
          const brTower = g.towerAt(Math.floor(e.x), Math.floor(e.y));
          if (brTower) upgradeFlashes.set(brTower.id, 0.95);
          const brCol = e.branch === 'alpha' ? C.def : C.core;
          beam(e.x, e.y, brCol);
          ring(e.x, e.y, 1.1, brCol);
          burst(e.x, e.y, brCol, 18, 2.6);
          sparkBurst(e.x, e.y, C.money, 12, 3.0);
          floater(e.x, e.y - 0.34, e.branch === 'alpha' ? 'α SPEC' : 'β SPEC', brCol);
          beep(784, 0.18, 'triangle', 0.06, 1175);
          break;
        }
        case 'sell': beep(300, 0.1, 'triangle', 0.04, 200); break;
        case 'wave':
          toast('Wave ' + e.wave + ' incoming', 1800, 'warning');
          showWaveBanner('Wave ' + e.wave + ' incoming');
          beep(220, 0.25, 'sawtooth', 0.05, 330);
          break;
        case 'early-wave':
          toast('Wave ' + e.wave + ' called early · +$' + e.bonus, 2000, 'warning');
          showWaveBanner('Wave ' + e.wave + ' called early');
          beep(260, 0.3, 'sawtooth', 0.06, 440);
          break;
        case 'clear':
          waveCleared = true;
          toast('Wave ' + e.wave + ' cleared · +$' + e.bonus, 2200, 'success');
          beep(523, 0.14, 'triangle', 0.05, 784);
          break;
        case 'patch-offer':
          showPatchOffer();
          break;
        case 'patch-selected':
          toast(e.name + ' Patch selected', 2000, 'success');
          break;
        case 'disable':
          burstSprite(e.x, e.y, 'arcaneMagenta', 0.8, 0.34, 0);
          ring(e.x, e.y, 0.7, C.threat);
          break;
        case 'divert':
          toast('Threat diverted toward a Honeypot', 1800, 'warning');
          break;
        case 'summon':
          burstSprite(e.x, e.y, 'fireA', 0.85, 0.34, 0);
          ring(e.x, e.y, 0.8, ENEMY_COLOR.herder);
          toast('Botnet Herder released a swarm', 1900, 'warning');
          break;
        case 'adapt':
          burstSprite(e.x, e.y, 'arcaneMagenta', 0.78, 0.32, 0);
          ring(e.x, e.y, 0.75, ENEMY_COLOR.apt);
          toast('APT adapted to ' + P.DEFS[e.kind].name, 2100, 'warning');
          break;
        case 'unlocked':
          toast(e.label + ' opened after wave ' + g.wave, 2300, 'success');
          break;
        case 'won': showOutro(true); break;
        case 'lost': showOutro(false); break;
      }
    }
    if (waveCleared && onSave) {
      try {
        onSave(exportSave(g));
      } catch {
        toast('Progress could not be saved in this browser.', 2200, 'error');
      }
    }
  }

  /* ---------- actions ---------- */
  const REASONS = {
    lane: 'Threats walk here. Build beside the lane.',
    occupied: 'That cell already has a defense.',
    money: 'Not enough budget.',
    bounds: 'Outside the grid.',
    over: 'The shift is over.',
    patch: 'Choose a Patch before changing your defenses.',
    locked: 'Unlock this option in the Certification Lab before using it.',
  };

  function readSelectedConfig() {
    return {
      mapId: $('map-select').value,
      difficulty: $('difficulty-select').value,
      mode: $('mode-select').value,
      loadout: $('loadout-select').value,
      incident: $('incident-select').value,
      unlockedContentIds,
    };
  }

  function syncRunSelection() {
    const map = getMap(config.mapId);
    $('map-description').textContent = map.description;
    $('loadout-description').textContent = LOADOUT_BY_ID.get(config.loadout).description;
    $('incident-description').textContent = INCIDENT_BY_ID.get(config.incident).description;
    $('run-settings-note').textContent = config.mode === 'endless'
      ? 'Endless keeps scaling after the campaign waves. Your best score is stored only in this browser.'
      : 'Campaign length and starting budget depend on difficulty.';
    const scoreNode = $('endless-best');
    if (config.mode !== 'endless') {
      scoreNode.textContent = '';
      return;
    }
    try {
      const score = readLocalLeaderboard()[config.mapId + ':' + config.difficulty];
      scoreNode.textContent = score
        ? 'Local best: ' + score.score + ' points · wave ' + score.wave
        : 'No local Endless score yet.';
    } catch (error) {
      scoreNode.textContent = error instanceof Error ? error.message : 'Local score is unavailable.'
    }
  }

  function updateRunConfig() {
    if (initialSave || ui.started) return;
    config = readSelectedConfig();
    g = newGame(config);
    runResultRecorded = false;
    particles = [];
    leakMarks = [];
    upgradeFlashes.clear();
    inspSig = '';
    foeSig = '';
    hudSig = '';
    syncRunSelection();
    resize();
  }

  function selectDef(k) {
    ensureAudio();
    if (P.DEFS[k].unlockId && !unlockedContentIds.includes(P.DEFS[k].unlockId)) {
      toast(REASONS.locked);
      return;
    }
    ui.sel = ui.sel === k ? null : k;
    ui.selTower = null;
  }
  function cancel() { ui.sel = null; ui.selTower = null; }
  function startWave() { ensureAudio(); if (ui.started) g.startWave(); }
  function callWaveEarly() {
    ensureAudio();
    const result = g.callNextWaveEarly();
    if (!result.ok) return;
  }
  function upgradeSel() {
    if (!ui.selTower) return;
    const r = g.upgrade(ui.selTower);
    if (!r.ok && r.reason === 'money') toast(REASONS.money, 1800, 'error');
  }
  function sellSel() {
    if (!ui.selTower) return;
    g.sell(ui.selTower);
    ui.selTower = null;
    emitPanelSync('defenses');
  }
  function togglePause() { if (ui.started && g.state !== 'won' && g.state !== 'lost') ui.paused = !ui.paused; }
  function cycleSpeed() { ui.speed = ui.speed === 1 ? 2 : ui.speed === 2 ? 3 : 1; }
  function toggleMute() { ui.muted = !ui.muted; if (!ui.muted) ensureAudio(); }
  function restart() {
    if (onResetSave) {
      try {
        onResetSave();
      } catch {
        toast('The previous save could not be cleared.', 2200, 'error');
      }
    }
    g = newGame(config);
    particles = [];
    leakMarks = [];
    upgradeFlashes.clear();
    ui.sel = null; ui.selTower = null; ui.paused = false; ui.shake = 0; ui.coreFlash = 0;
    inspSig = ''; foeSig = ''; hudSig = '';
    $('outro').hidden = true;
  }

  function cellFromEvent(ev) {
    const r = cv.getBoundingClientRect();
    const c = Math.floor((ev.clientX - r.left) / r.width * g.map.cols);
    const rw = Math.floor((ev.clientY - r.top) / r.height * g.map.rows);
    if (c < 0 || rw < 0 || c >= g.map.cols || rw >= g.map.rows) return null;
    return { c: c, r: rw };
  }

  cv.addEventListener('pointermove', function (ev) { ui.hover = cellFromEvent(ev); }, { signal: lifecycle.signal });
  cv.addEventListener('pointerleave', function () { ui.hover = null; }, { signal: lifecycle.signal });
  cv.addEventListener('contextmenu', function (ev) { ev.preventDefault(); cancel(); }, { signal: lifecycle.signal });
  cv.addEventListener('pointerdown', function (ev) {
    if (!ui.started || ev.button === 2) return;
    ensureAudio();
    const cell = cellFromEvent(ev);
    ui.hover = cell;
    if (!cell) return;
    if (ui.sel) {
      const existing = g.towerAt(cell.c, cell.r);
      if (existing) {
        ui.sel = null;
        ui.selTower = existing.id;
        emitPanelSync('inspector');
      } else {
        const res = g.place(ui.sel, cell.c, cell.r);
        if (!res.ok) toast(REASONS[res.reason] || 'Cannot build here.', 1800, 'error');
      }
    } else {
      const tw = g.towerAt(cell.c, cell.r);
      ui.selTower = tw ? tw.id : null;
      if (tw) emitPanelSync('inspector');
    }
  }, { signal: lifecycle.signal });

  $('shop').addEventListener('click', function (ev) {
    const b = ev.target.closest('.def');
    if (b && ui.started) selectDef(b.getAttribute('data-def'));
  }, { signal: lifecycle.signal });
  $('patch-choices').addEventListener('click', function (ev) {
    const button = ev.target.closest('button[data-patch]');
    if (!button) return;
    const result = g.choosePatch(button.getAttribute('data-patch'));
    if (!result.ok) {
      toast('That Patch is no longer available.', 1900, 'error');
      return;
    }
    $('patch-overlay').hidden = true;
    syncActivePatches();
    inspSig = '';
    hudSig = '';
    if (onSave) {
      try {
        onSave(exportSave(g));
      } catch {
        toast('Progress could not be saved in this browser.', 2200, 'error');
      }
    }
  }, { signal: lifecycle.signal });
  $('inspector').addEventListener('click', function (ev) {
    const branch = ev.target.closest('button[data-branch]');
    if (branch && ui.selTower) {
      g.chooseBranch(ui.selTower, branch.getAttribute('data-branch'));
      inspSig = '';
      return;
    }
    const b = ev.target.closest('button[data-act]');
    if (!b) return;
    if (b.getAttribute('data-act') === 'upgrade') upgradeSel(); else sellSel();
  }, { signal: lifecycle.signal });
  $('inspector').addEventListener('change', function (ev) {
    if (ev.target.id !== 'tower-target' || !ui.selTower) return;
    if (g.setTargetMode(ui.selTower, ev.target.value)) inspSig = '';
  }, { signal: lifecycle.signal });
  $('btn-wave').addEventListener('click', startWave, { signal: lifecycle.signal });
  $('btn-call-early').addEventListener('click', callWaveEarly, { signal: lifecycle.signal });
  $('btn-speed').addEventListener('click', cycleSpeed, { signal: lifecycle.signal });
  $('btn-pause').addEventListener('click', togglePause, { signal: lifecycle.signal });
  $('btn-pause-resume').addEventListener('click', function () {
    if (ui.paused) togglePause();
  }, { signal: lifecycle.signal });
  $('btn-pause-close').addEventListener('click', function () {
    if (ui.paused) togglePause();
  }, { signal: lifecycle.signal });
  $('btn-pause-speed').addEventListener('click', cycleSpeed, { signal: lifecycle.signal });
  $('btn-pause-mute').addEventListener('click', toggleMute, { signal: lifecycle.signal });
  $('btn-pause-glossary').addEventListener('click', function () {
    $('glossary-overlay').hidden = false;
  }, { signal: lifecycle.signal });
  $('btn-pause-restart').addEventListener('click', restart, { signal: lifecycle.signal });
  $('btn-mute').addEventListener('click', toggleMute, { signal: lifecycle.signal });
  $('btn-again').addEventListener('click', restart, { signal: lifecycle.signal });
  $('btn-glossary').addEventListener('click', function () {
    $('glossary-overlay').hidden = false;
  }, { signal: lifecycle.signal });
  $('btn-glossary-close').addEventListener('click', function () {
    $('glossary-overlay').hidden = true;
  }, { signal: lifecycle.signal });
  $('btn-begin').addEventListener('click', function () {
    if (!initialSave) {
      config = readSelectedConfig();
      g = newGame(config);
      particles = [];
      leakMarks = [];
      inspSig = '';
      foeSig = '';
      hudSig = '';
      resize();
    }
    ui.started = true;
    onRunStarted?.();
    $('intro').hidden = true;
    syncRunSelection();
    ensureAudio();
    beep(330, 0.15, 'triangle', 0.05, 660);
  }, { signal: lifecycle.signal });

  document.addEventListener('keydown', function (ev) {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (!ui.started) return;
    const k = ev.key;
    const idx = '1234567890'.indexOf(k);
    if (k.length === 1 && idx !== -1 && idx < P.DEF_ORDER.length) {
      selectDef(P.DEF_ORDER[idx]);
      emitPanelSync('defenses');
      return;
    }
    switch (k) {
      case 'Escape':
        if (!$('glossary-overlay').hidden) {
          $('glossary-overlay').hidden = true;
        } else if (ui.sel || ui.selTower) {
          cancel();
        } else if (ui.paused) {
          togglePause();
        }
        break;
      case ' ': ev.preventDefault(); startWave(); break;
      case 'u': case 'U': upgradeSel(); break;
      case 's': case 'S': sellSel(); break;
      case 'p': case 'P': togglePause(); break;
      case 'f': case 'F': cycleSpeed(); break;
      case 'm': case 'M': toggleMute(); break;
    }
  }, { signal: lifecycle.signal });

  /* ---------- main loop ---------- */
  let last = 0;
  let animationFrame = 0;
  function frame(ts) {
    if (lifecycle.signal.aborted) return;
    const dt = Math.min(0.05, (ts - last) / 1000 || 0);
    last = ts;
    const live = ui.started && !ui.paused && g.state !== 'won' && g.state !== 'lost';
    if (!ui.paused) {
      animTime += dt * (g.state === 'wave' ? ui.speed : 1);
    }
    if (live) {
      let rem = dt * ui.speed;
      while (rem > 0) {
        const step = Math.min(rem, 1 / 60);
        g.update(step);
        rem -= step;
        if (g.state === 'won' || g.state === 'lost') break;
      }
      tickParticles(dt);
    }
    processEvents();
    render(animTime * 1000);
    syncHud();
    syncInspector();
    syncFoes();
    animationFrame = requestAnimationFrame(frame);
  }

  buildShop();
  buildGlossary();
  $('map-select').value = config.mapId;
  $('difficulty-select').value = config.difficulty;
  $('mode-select').value = config.mode;
  $('loadout-select').value = config.loadout;
  $('incident-select').value = config.incident;
  if (initialSave) {
    $('map-select').disabled = true;
    $('difficulty-select').disabled = true;
    $('mode-select').disabled = true;
    $('loadout-select').disabled = true;
    $('incident-select').disabled = true;
  }
  $('map-select').addEventListener('change', updateRunConfig, { signal: lifecycle.signal });
  $('difficulty-select').addEventListener('change', updateRunConfig, { signal: lifecycle.signal });
  $('mode-select').addEventListener('change', updateRunConfig, { signal: lifecycle.signal });
  $('loadout-select').addEventListener('change', updateRunConfig, { signal: lifecycle.signal });
  $('incident-select').addEventListener('change', updateRunConfig, { signal: lifecycle.signal });
  syncRunSelection();
  if (initialSave) $('intro').hidden = true;
  if (g.patchOffer.length) showPatchOffer();
  syncActivePatches();
  resize();
  window.addEventListener('resize', resize, { signal: lifecycle.signal });
  const resizeObserver = window.ResizeObserver ? new ResizeObserver(resize) : null;
  if (resizeObserver) resizeObserver.observe($('boardwrap'));
  const unsubscribeSpriteLoad = onSpriteAssetLoaded(function () {
    paintIcons($('foes'));
    paintIcons($('glossary'));
  });
  animationFrame = requestAnimationFrame(frame);

  return function () {
    lifecycle.abort();
    unsubscribeSpriteLoad();
    cancelAnimationFrame(animationFrame);
    clearTimeout(toastTimer);
    if (resizeObserver) resizeObserver.disconnect();
    if (actx) void actx.close();
  };
}
