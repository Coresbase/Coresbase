/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
'use strict';
/*
 * Perimeter: game logic only. No DOM, no canvas, no timers.
 * The renderer reads state from a Game instance; tests drive it headless.
 * Units: positions are in grid cells (a cell is 1x1), time is in seconds.
 */
export const PerimeterCore = (function () {
  const COLS = 16;
  const ROWS = 10;

  // The lane every threat follows, in cell-centre coordinates.
  const WAYPOINTS = [
    [-0.5, 1.5], [13.5, 1.5], [13.5, 4.5], [2.5, 4.5], [2.5, 7.5], [15.5, 7.5]
  ];
  const CORE_CELL = [15, 7];
  const START_MONEY = 200;
  const START_INTEGRITY = 20;
  const SELL_RATIO = 0.6;
  const MAX_LEVEL = 3;
  const PROJECTILE_SPEED = 13;

  const DEFS = {  
    firewall: {
      key: 'firewall', name: 'Firewall', hotkey: '1', cost: 50,
      range: 2.6, damage: 9, rate: 0.45,
      blurb: 'Fast, cheap packet filter. Struggles against armored malware.'
    },
    antivirus: {
      key: 'antivirus', name: 'Antivirus', hotkey: '2', cost: 90,
      range: 3.6, damage: 34, rate: 1.3,
      bonus: { tag: 'malware', mult: 2 },
      blurb: 'Slow, heavy signature hits. Double damage to malware.'
    },
    sandbox: {
      key: 'sandbox', name: 'Sandbox', hotkey: '3', cost: 110,
      range: 2.5, damage: 16, rate: 1.2, splash: 1.1,
      blurb: 'Detonates code in an area. Best against swarms.'
    },
    ratelimiter: {
      key: 'ratelimiter', name: 'Rate Limiter', hotkey: '4', cost: 60,
      range: 2.3, slow: 0.4,
      blurb: 'Throttles all traffic in range. Deals no damage.'
    },
    ids: {
      key: 'ids', name: 'IDS Sensor', hotkey: '5', cost: 70,
      range: 3.0, vuln: 0.2, reveal: true,
      blurb: 'Exposes stealth threats and marks targets for extra damage.'
    }
  };
  const DEF_ORDER = ['firewall', 'antivirus', 'sandbox', 'ratelimiter', 'ids'];

  const ENEMIES = {
    phish:      { key: 'phish',      name: 'Phishing',    hp: 30,   speed: 2.1,  reward: 5,   leak: 1, armor: 0, tags: [],          note: 'Fast and fragile.' },
    botnet:     { key: 'botnet',     name: 'Botnet node', hp: 12,   speed: 1.7,  reward: 2,   leak: 1, armor: 0, tags: [],          note: 'Arrives in large swarms.' },
    malware:    { key: 'malware',    name: 'Malware',     hp: 130,  speed: 1.05, reward: 12,  leak: 2, armor: 3, tags: ['malware'], note: 'Armored. Shrugs off weak shots.' },
    zeroday:    { key: 'zeroday',    name: 'Zero-day',    hp: 75,   speed: 1.5,  reward: 16,  leak: 2, armor: 0, tags: [],          note: 'Stealth. Only an IDS Sensor reveals it.', stealth: true },
    ransomware: { key: 'ransomware', name: 'Ransomware',  hp: 1000, speed: 0.65, reward: 100, leak: 8, armor: 5, tags: ['malware'], note: 'Boss. Slow, huge, devastating if it lands.', boss: true }
  };

  // [type, count, seconds between spawns, seconds before the group starts]
  const WAVES = [
    [['phish', 8, 0.9, 0]],
    [['phish', 8, 0.8, 0], ['botnet', 10, 0.35, 8]],
    [['botnet', 20, 0.3, 0], ['phish', 6, 0.8, 7]],
    [['malware', 4, 1.8, 0], ['phish', 8, 0.7, 4]],
    [['zeroday', 6, 1.2, 0], ['botnet', 12, 0.3, 8]],
    [['malware', 6, 1.5, 0], ['zeroday', 4, 1.4, 6]],
    [['botnet', 30, 0.2, 0], ['phish', 10, 0.6, 6]],
    [['ransomware', 1, 1, 0], ['malware', 6, 1.6, 3]],
    [['zeroday', 10, 0.9, 0], ['phish', 12, 0.6, 5]],
    [['malware', 10, 1.2, 0], ['botnet', 25, 0.22, 6], ['zeroday', 6, 1, 9]],
    [['phish', 25, 0.35, 0], ['malware', 8, 1.2, 4], ['zeroday', 8, 0.9, 8]],
    [['ransomware', 2, 6, 0], ['malware', 8, 1.1, 2], ['zeroday', 8, 0.9, 6], ['botnet', 30, 0.2, 10]]
  ];

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Precompute lane geometry once.
  const PATH = (function () {
    const cum = [0];
    let total = 0;
    const cells = {};
    let i, a, b, len, steps, s, x, y, c, r;
    for (i = 1; i < WAYPOINTS.length; i++) {
      a = WAYPOINTS[i - 1];
      b = WAYPOINTS[i];
      len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      total += len;
      cum.push(total);
      steps = Math.ceil(len / 0.25);
      for (s = 0; s <= steps; s++) {
        x = a[0] + (b[0] - a[0]) * (s / steps);
        y = a[1] + (b[1] - a[1]) * (s / steps);
        c = Math.floor(x);
        r = Math.floor(y);
        if (c >= 0 && c < COLS && r >= 0 && r < ROWS) cells[c + ',' + r] = true;
      }
    }
    return { cum: cum, total: total, cells: cells };
  })();

  function hpScale(n) { return 1 + 0.28 * (n - 1); }
  function earlyWaveBonus(n) { return 10 + n * 5; }

  function posAt(d) {
    if (d <= 0) return { x: WAYPOINTS[0][0], y: WAYPOINTS[0][1] };
    if (d >= PATH.total) {
      const last = WAYPOINTS[WAYPOINTS.length - 1];
      return { x: last[0], y: last[1] };
    }
    let i = 1;
    while (i < PATH.cum.length - 1 && PATH.cum[i] < d) i++;
    const a = WAYPOINTS[i - 1];
    const b = WAYPOINTS[i];
    const t = (d - PATH.cum[i - 1]) / (PATH.cum[i] - PATH.cum[i - 1]);
    return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t };
  }

  function isPathCell(c, r) { return !!PATH.cells[c + ',' + r]; }

  function towerStats(type, level) {
    const d = DEFS[type];
    const l = level - 1;
    return {
      range: d.range + 0.3 * l,
      damage: d.damage ? d.damage * (1 + 0.7 * l) : 0,
      rate: d.rate ? d.rate * Math.pow(0.92, l) : 0,
      splash: d.splash || 0,
      slow: d.slow ? Math.min(0.7, d.slow + 0.1 * l) : 0,
      vuln: d.vuln ? d.vuln + 0.07 * l : 0,
      bonus: d.bonus || null,
      reveal: !!d.reveal
    };
  }

  function upgradeCost(type, level) {
    if (level >= MAX_LEVEL) return null;
    return Math.round(DEFS[type].cost * (level === 1 ? 0.8 : 1.2));
  }

  function waveSummary(n) {
    // n is 1-based. Returns [{type, count}] for the preview panel.
    const w = WAVES[n - 1];
    if (!w) return [];
    const tally = {};
    const order = [];
    w.forEach(function (g) {
      if (!tally[g[0]]) { tally[g[0]] = 0; order.push(g[0]); }
      tally[g[0]] += g[1];
    });
    return order.map(function (t) { return { type: t, count: tally[t] }; });
  }

  function Game(seed) {
    this.seed = seed || 1;
    this.recordEvents = false;
    this.reset();
  }

  Game.prototype.reset = function () {
    this.rng = mulberry32(this.seed);
    this.money = START_MONEY;
    this.integrity = START_INTEGRITY;
    this.wave = 0;
    this.state = 'build'; // build | wave | won | lost
    this.towers = [];
    this.enemies = [];
    this.projectiles = [];
    this.events = [];
    this.time = 0;
    this.nextId = 1;
    this.queue = [];
    this.waveTime = 0;
    this.stats = { kills: 0, leaks: 0, built: 0 };
    this.leaks = [];
    this.pendingClears = [];
  };

  Game.prototype.emit = function (ev) {
    if (this.recordEvents) this.events.push(ev);
  };

  Game.prototype.towerAt = function (c, r) {
    for (let i = 0; i < this.towers.length; i++) {
      if (this.towers[i].c === c && this.towers[i].r === r) return this.towers[i];
    }
    return null;
  };

  Game.prototype.getTower = function (id) {
    for (let i = 0; i < this.towers.length; i++) {
      if (this.towers[i].id === id) return this.towers[i];
    }
    return null;
  };

  Game.prototype.checkPlace = function (type, c, r) {
    if (!DEFS[type]) return { ok: false, reason: 'unknown' };
    if (this.state === 'won' || this.state === 'lost') return { ok: false, reason: 'over' };
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return { ok: false, reason: 'bounds' };
    if (isPathCell(c, r)) return { ok: false, reason: 'lane' };
    if (this.towerAt(c, r)) return { ok: false, reason: 'occupied' };
    if (this.money < DEFS[type].cost) return { ok: false, reason: 'money' };
    return { ok: true };
  };

  Game.prototype.place = function (type, c, r) {
    const chk = this.checkPlace(type, c, r);
    if (!chk.ok) return chk;
    const cost = DEFS[type].cost;
    this.money -= cost;
    const t = {
      id: this.nextId++, type: type, c: c, r: r,
      x: c + 0.5, y: r + 0.5, level: 1, cd: 0.2,
      invested: cost, angle: 0, flash: 0, recoil: 0, targetMode: 'first'
    };
    this.towers.push(t);
    this.stats.built++;
    this.emit({ type: 'place', x: t.x, y: t.y });
    return { ok: true, tower: t };
  };

  Game.prototype.upgrade = function (id) {
    const t = this.getTower(id);
    if (!t) return { ok: false, reason: 'missing' };
    const cost = upgradeCost(t.type, t.level);
    if (cost === null) return { ok: false, reason: 'max' };
    if (this.money < cost) return { ok: false, reason: 'money' };
    this.money -= cost;
    t.invested += cost;
    t.level++;
    this.emit({ type: 'upgrade', x: t.x, y: t.y });
    return { ok: true, tower: t };
  };

  Game.prototype.sellValue = function (t) {
    return Math.floor(t.invested * SELL_RATIO);
  };

  Game.prototype.sell = function (id) {
    const t = this.getTower(id);
    if (!t) return { ok: false, reason: 'missing' };
    this.money += this.sellValue(t);
    this.towers = this.towers.filter(function (o) { return o.id !== id; });
    this.emit({ type: 'sell', x: t.x, y: t.y });
    return { ok: true };
  };

  Game.prototype.queueWave = function (wave, startAt) {
    const q = this.queue;
    WAVES[wave - 1].forEach(function (g) {
      for (let i = 0; i < g[1]; i++) {
        q.push({ t: startAt + g[3] + i * g[2], type: g[0], wave: wave });
      }
    });
    q.sort(function (a, b) { return a.t - b.t; });
  };

  Game.prototype.startWave = function () {
    if (this.state !== 'build') return false;
    if (this.wave >= WAVES.length) return false;
    this.wave++;
    this.state = 'wave';
    this.waveTime = 0;
    this.queue = [];
    this.pendingClears = [this.wave];
    this.queueWave(this.wave, 0);
    this.emit({ type: 'wave', wave: this.wave });
    return true;
  };

  Game.prototype.callNextWaveEarly = function () {
    if (this.state !== 'wave') return { ok: false, reason: 'not-wave' };
    if (this.wave >= WAVES.length) return { ok: false, reason: 'final-wave' };
    const wave = this.wave + 1;
    const bonus = earlyWaveBonus(wave);
    this.queueWave(wave, this.waveTime + 1);
    this.wave = wave;
    this.pendingClears.push(wave);
    this.money += bonus;
    this.emit({ type: 'early-wave', wave: wave, bonus: bonus });
    return { ok: true, wave: wave, bonus: bonus };
  };

  Game.prototype.spawn = function (type, wave) {
    const d = ENEMIES[type];
    const scale = hpScale(wave);
    const p = posAt(0);
    this.enemies.push({
      id: this.nextId++, type: type,
      wave: wave,
      hp: d.hp * scale, maxHp: d.hp * scale,
      speed: d.speed, armor: d.armor, tags: d.tags,
      reward: d.reward, leak: d.leak, stealth: !!d.stealth,
      dist: 0, x: p.x, y: p.y,
      slow: 1, vuln: 1, revealed: !d.stealth, dead: false, hitFlash: 0
    });
  };

  Game.prototype.damage = function (e, base, bonus) {
    if (e.dead) return;
    let mult = 1;
    if (bonus && e.tags.indexOf(bonus.tag) !== -1) mult = bonus.mult;
    const amount = Math.max(1, base * mult * e.vuln - e.armor);
    e.hp -= amount;
    e.hitFlash = 0.08;
    if (e.hp <= 0) {
      e.dead = true;
      this.money += e.reward;
      this.stats.kills++;
      this.emit({ type: 'kill', x: e.x, y: e.y, reward: e.reward, kind: e.type });
    }
  };

  Game.prototype.leak = function (e) {
    e.dead = true;
    this.integrity -= e.leak;
    this.stats.leaks++;
    const position = posAt(PATH.total);
    e.x = position.x;
    e.y = position.y;
    this.leaks.push({ kind: e.type, x: e.x, y: e.y, wave: e.wave });
    this.emit({ type: 'leak', amount: e.leak, kind: e.type, x: e.x, y: e.y, wave: e.wave });
    if (this.integrity <= 0) {
      this.integrity = 0;
      this.state = 'lost';
      this.emit({ type: 'lost' });
    }
  };

  Game.prototype.setTargetMode = function (id, mode) {
    const t = this.getTower(id);
    if (!t || ['first', 'last', 'strongest', 'weakest'].indexOf(mode) === -1) return false;
    t.targetMode = mode;
    return true;
  };

  Game.prototype.pickTarget = function (t, range) {
    let best = null;
    let bestPriority = -Infinity;
    const r2 = range * range;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.dead || !e.revealed) continue;
      const dx = e.x - t.x;
      const dy = e.y - t.y;
      if (dx * dx + dy * dy > r2) continue;
      const priority = t.targetMode === 'last' ? -e.dist
        : t.targetMode === 'strongest' ? e.hp
          : t.targetMode === 'weakest' ? -e.hp
            : e.dist;
      if (priority > bestPriority) {
        best = e;
        bestPriority = priority;
      }
    }
    return best;
  };

  Game.prototype.update = function (dt) {
    if (this.state === 'won' || this.state === 'lost') return;
    let i, j, e, t, s, dx, dy;
    this.time += dt;

    // Spawn
    if (this.state === 'wave') {
      this.waveTime += dt;
      while (this.queue.length && this.queue[0].t <= this.waveTime) {
        const next = this.queue.shift();
        this.spawn(next.type, next.wave);
      }
    }

    // Support auras: slow, reveal, vulnerability
    for (i = 0; i < this.enemies.length; i++) {
      e = this.enemies[i];
      e.slow = 1;
      e.vuln = 1;
      e.revealed = !e.stealth;
    }
    for (i = 0; i < this.towers.length; i++) {
      t = this.towers[i];
      s = towerStats(t.type, t.level);
      if (!s.slow && !s.reveal && !s.vuln) continue;
      const r2 = s.range * s.range;
      for (j = 0; j < this.enemies.length; j++) {
        e = this.enemies[j];
        dx = e.x - t.x;
        dy = e.y - t.y;
        if (dx * dx + dy * dy > r2) continue;
        if (s.slow) e.slow = Math.min(e.slow, 1 - s.slow);
        if (s.reveal) e.revealed = true;
        if (s.vuln) e.vuln = Math.max(e.vuln, 1 + s.vuln);
      }
    }

    // Move
    for (i = 0; i < this.enemies.length; i++) {
      e = this.enemies[i];
      if (e.dead) continue;
      e.dist += e.speed * e.slow * dt;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.dist >= PATH.total) {
        this.leak(e);
        if (this.state === 'lost') return;
        continue;
      }
      const p = posAt(e.dist);
      e.x = p.x;
      e.y = p.y;
    }

    // Towers fire
    for (i = 0; i < this.towers.length; i++) {
      t = this.towers[i];
      if (t.flash > 0) t.flash -= dt;
      if (t.recoil > 0) t.recoil = Math.max(0, t.recoil - dt * 1.8);
      s = towerStats(t.type, t.level);
      if (!s.damage) continue;
      t.cd -= dt;
      if (t.cd > 0) continue;
      const target = this.pickTarget(t, s.range);
      if (!target) { t.cd = 0; continue; }
      t.cd = s.rate;
      t.flash = 0.08;
      t.recoil = 0.12;
      t.angle = Math.atan2(target.y - t.y, target.x - t.x);
      this.projectiles.push({
        x: t.x, y: t.y, target: target, tx: target.x, ty: target.y,
        damage: s.damage, splash: s.splash, bonus: s.bonus, kind: t.type
      });
    }

    // Projectiles
    for (i = 0; i < this.projectiles.length; i++) {
      const pr = this.projectiles[i];
      if (!pr.target.dead) { pr.tx = pr.target.x; pr.ty = pr.target.y; }
      dx = pr.tx - pr.x;
      dy = pr.ty - pr.y;
      const dist = Math.hypot(dx, dy);
      const step = PROJECTILE_SPEED * dt;
      if (dist <= step) {
        pr.done = true;
        if (pr.splash) {
          this.emit({ type: 'blast', x: pr.tx, y: pr.ty, radius: pr.splash });
          for (j = 0; j < this.enemies.length; j++) {
            e = this.enemies[j];
            if (e.dead) continue;
            if (Math.hypot(e.x - pr.tx, e.y - pr.ty) <= pr.splash) this.damage(e, pr.damage, pr.bonus);
          }
        } else if (!pr.target.dead) {
          this.emit({ type: 'hit', x: pr.tx, y: pr.ty, kind: pr.kind });
          this.damage(pr.target, pr.damage, pr.bonus);
        }
      } else {
        pr.x += (dx / dist) * step;
        pr.y += (dy / dist) * step;
      }
    }

    // Cleanup
    this.projectiles = this.projectiles.filter(function (q) { return !q.done; });
    this.enemies = this.enemies.filter(function (q) { return !q.dead; });

    // Wave end
    if (this.state === 'wave' && this.queue.length === 0 && this.enemies.length === 0) {
      for (let i = 0; i < this.pendingClears.length; i++) {
        const wave = this.pendingClears[i];
        const bonus = 15 + wave * 4;
        this.money += bonus;
        this.emit({ type: 'clear', wave: wave, bonus: bonus });
      }
      this.pendingClears = [];
      if (this.wave >= WAVES.length) {
        this.state = 'won';
        this.emit({ type: 'won' });
      } else {
        this.state = 'build';
      }
    }
  };

  return {
    COLS: COLS, ROWS: ROWS, WAYPOINTS: WAYPOINTS, CORE_CELL: CORE_CELL,
    PATH: PATH, DEFS: DEFS, DEF_ORDER: DEF_ORDER, ENEMIES: ENEMIES, WAVES: WAVES,
    MAX_LEVEL: MAX_LEVEL, START_INTEGRITY: START_INTEGRITY, earlyWaveBonus: earlyWaveBonus,
    Game: Game, posAt: posAt, isPathCell: isPathCell,
    towerStats: towerStats, upgradeCost: upgradeCost, waveSummary: waveSummary, hpScale: hpScale
  };
})();

