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
      blurb: 'Fast, cheap packet filter. Struggles against armored malware.',
      fact: 'Firewalls filter traffic using rules based on addresses, ports and network protocols.'
    },
    antivirus: {
      key: 'antivirus', name: 'Antivirus', hotkey: '2', cost: 90,
      range: 3.6, damage: 34, rate: 1.3,
      bonus: { tag: 'malware', mult: 2 },
      blurb: 'Slow, heavy signature hits. Double damage to malware.',
      fact: 'Antivirus compares files and processes with known malware signatures and suspicious behaviour.'
    },
    sandbox: {
      key: 'sandbox', name: 'Sandbox', hotkey: '3', cost: 110,
      range: 2.5, damage: 16, rate: 1.2, splash: 1.1,
      blurb: 'Detonates code in an area. Best against swarms.',
      fact: 'Sandboxes run suspicious code in isolation so analysts can observe it safely.'
    },
    ratelimiter: {
      key: 'ratelimiter', name: 'Rate Limiter', hotkey: '4', cost: 60,
      range: 2.3, slow: 0.4,
      blurb: 'Throttles all traffic in range. Deals no damage.',
      fact: 'Rate limiting controls how often a service accepts requests to prevent overload.'
    },
    ids: {
      key: 'ids', name: 'IDS Sensor', hotkey: '5', cost: 70,
      range: 3.0, vuln: 0.2, reveal: true,
      blurb: 'Exposes stealth threats and marks targets for extra damage.',
      fact: 'Intrusion detection systems monitor activity and raise alerts when patterns suggest an attack.'
    },
    honeypot: {
      key: 'honeypot', name: 'Honeypot', hotkey: '6', cost: 95,
      range: 2.8, lure: 0.18,
      blurb: 'Creates a tempting target zone that slows nearby threats.',
      fact: 'Honeypots attract attackers to decoy systems while defenders observe their behaviour.'
    },
    patchserver: {
      key: 'patchserver', name: 'Patch Server', hotkey: '7', cost: 120,
      range: 0, repair: 2,
      blurb: 'Repairs core integrity at the end of each wave.',
      fact: 'Patch management reduces risk by applying fixes before attackers can exploit known flaws.'
    },
    vault: {
      key: 'vault', name: 'Encryption Vault', hotkey: '8', cost: 125,
      range: 3.2, shield: 0,
      blurb: 'Protects nearby defenses from disable effects.',
      fact: 'Encryption protects sensitive data even when systems or storage devices are compromised.'
    },
    hunter: {
      key: 'hunter', name: 'Threat Hunter', hotkey: '9', cost: 130,
      range: 5.2, damage: 22, rate: 1.05, stealthHit: true,
      blurb: 'A long-range analyst who detects and hits stealth threats without an IDS.',
      fact: 'Threat hunting proactively searches for signs of intrusion instead of waiting for an alert.'
    }
  };
  const DEF_ORDER = ['firewall', 'antivirus', 'sandbox', 'ratelimiter', 'ids', 'honeypot', 'patchserver', 'vault', 'hunter'];

  const BRANCHES = {
    firewall: { alpha: 'Breach Breaker', beta: 'Packet Stabilizer' },
    antivirus: { alpha: 'Deep Scan', beta: 'Rapid Signatures' },
    sandbox: { alpha: 'Blast Radius', beta: 'Detonation Speed' },
    ratelimiter: { alpha: 'Hard Throttle', beta: 'Wide Coverage' },
    ids: { alpha: 'Vulnerability Mark', beta: 'Deep Reveal' },
    honeypot: { alpha: 'Sticky Decoy', beta: 'Wide Decoy' },
    patchserver: { alpha: 'Emergency Repair', beta: 'Redundant Patches' },
    vault: { alpha: 'Wide Shield', beta: 'Signal Hardened' },
    hunter: { alpha: 'Critical Trace', beta: 'Rapid Hunt' }
  };

  const ENEMIES = {
    phish:      { key: 'phish',      name: 'Phishing',    hp: 30,   speed: 2.1,  reward: 5,   leak: 1, armor: 0, tags: [],          note: 'Fast and fragile.', fact: 'Phishing tricks people into revealing data or approving actions through deceptive messages.' },
    botnet:     { key: 'botnet',     name: 'Botnet node', hp: 12,   speed: 1.7,  reward: 2,   leak: 1, armor: 0, tags: [],          note: 'Arrives in large swarms.', fact: 'A botnet is a network of compromised devices controlled to act in coordination.' },
    malware:    { key: 'malware',    name: 'Malware',     hp: 130,  speed: 1.05, reward: 12,  leak: 2, armor: 3, tags: ['malware'], note: 'Armored. Shrugs off weak shots.', fact: 'Malware is software designed to harm, observe or control a computer system.' },
    zeroday:    { key: 'zeroday',    name: 'Zero-day',    hp: 75,   speed: 1.5,  reward: 16,  leak: 2, armor: 0, tags: [],          note: 'Stealth. Only an IDS Sensor reveals it.', fact: 'A zero-day exploits a vulnerability before the vendor or defenders have a fix.', stealth: true },
    ransomware: { key: 'ransomware', name: 'Ransomware',  hp: 1000, speed: 0.65, reward: 100, leak: 8, armor: 5, tags: ['malware'], note: 'Boss. Slow, huge, devastating if it lands.', fact: 'Ransomware encrypts or locks data and demands payment for restoration.', boss: true },
    worm: { key: 'worm', name: 'Worm', hp: 48, speed: 1.45, reward: 7, leak: 2, armor: 0, tags: [], note: 'Splits into two wormlings when defeated.', fact: 'Worms spread between systems automatically, often using vulnerabilities or exposed services.' },
    wormling: { key: 'wormling', name: 'Wormling', hp: 18, speed: 1.7, reward: 2, leak: 1, armor: 0, tags: [], note: 'A small piece of a defeated worm.', fact: 'A worm is a type of malware that spreads across systems without needing a host file.' },
    ddos: { key: 'ddos', name: 'DDoS swarm', hp: 8, speed: 1.25, reward: 1, leak: 1, armor: 0, tags: [], note: 'Huge swarms with almost no health.', fact: 'Distributed denial-of-service attacks overwhelm a service with traffic from many sources.' },
    insider: { key: 'insider', name: 'Insider', hp: 90, speed: 1.2, reward: 14, leak: 3, armor: 1, tags: [], note: 'Spawns mid-lane, past outer defenses.', fact: 'Insider threats misuse legitimate access that has already been granted by an organization.' },
    rootkit: { key: 'rootkit', name: 'Rootkit', hp: 180, speed: 0.85, reward: 22, leak: 3, armor: 2, tags: ['malware'], note: 'Heals nearby threats as it advances.', fact: 'Rootkits hide malicious code at a deep system level and can make it hard to detect.' },
    phishingkit: { key: 'phishingkit', name: 'Phishing kit', hp: 55, speed: 1.35, reward: 10, leak: 2, armor: 0, tags: [], note: 'Temporarily disables one nearby defense.', fact: 'Phishing kits package ready-made fake pages and messages for credential theft campaigns.' }
  };

  // [type, count, seconds between spawns, seconds before the group starts]
  const WAVES = [
    [['phish', 8, 0.9, 0]],
    [['phish', 8, 0.8, 0], ['botnet', 10, 0.35, 8], ['ddos', 25, 0.12, 12]],
    [['botnet', 20, 0.3, 0], ['phish', 6, 0.8, 7]],
    [['malware', 4, 1.8, 0], ['phish', 8, 0.7, 4], ['worm', 4, 1.4, 12]],
    [['zeroday', 6, 1.2, 0], ['botnet', 12, 0.3, 8], ['insider', 3, 2.2, 12]],
    [['malware', 6, 1.5, 0], ['zeroday', 4, 1.4, 6], ['rootkit', 3, 2.5, 10]],
    [['botnet', 30, 0.2, 0], ['phish', 10, 0.6, 6]],
    [['ransomware', 1, 1, 0], ['malware', 6, 1.6, 3], ['phishingkit', 4, 2.0, 8]],
    [['zeroday', 10, 0.9, 0], ['phish', 12, 0.6, 5]],
    [['malware', 10, 1.2, 0], ['botnet', 25, 0.22, 6], ['zeroday', 6, 1, 9], ['rootkit', 4, 2.1, 13]],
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

  function towerStats(type, level, branch) {
    const d = DEFS[type];
    const l = level - 1;
    const repair = d.repair ? d.repair + (l > 0 ? l : 0) : 0;
    return {
      range: d.range + 0.3 * l +
        (branch === 'beta' && ['ratelimiter', 'ids', 'honeypot', 'vault'].includes(type) ? 0.8 : 0),
      damage: d.damage ? d.damage * (1 + 0.7 * l) *
        (branch === 'alpha' && ['firewall', 'antivirus', 'hunter'].includes(type) ? 1.35 : 1) : 0,
      rate: d.rate ? d.rate * Math.pow(0.92, l) *
        (branch === 'beta' && ['antivirus', 'sandbox', 'hunter'].includes(type) ? 0.72 : 1) : 0,
      splash: (d.splash || 0) + (branch === 'alpha' && type === 'sandbox' ? 0.5 : 0),
      slow: d.slow ? Math.min(0.7, d.slow + 0.1 * l + (branch === 'alpha' && type === 'ratelimiter' ? 0.15 : 0)) : 0,
      vuln: d.vuln ? d.vuln + 0.07 * l + (branch === 'alpha' && type === 'ids' ? 0.1 : 0) : 0,
      lure: d.lure ? d.lure + 0.05 * l + (branch === 'alpha' && type === 'honeypot' ? 0.12 : 0) : 0,
      repair: repair + (branch === 'alpha' && type === 'patchserver' ? 3 : branch === 'beta' && type === 'patchserver' ? 1 : 0),
      shield: d.shield !== undefined ? d.shield : 0,
      reveal: d.reveal || d.stealthHit || false,
      stealthHit: !!d.stealthHit,
      bonus: d.bonus || null,
      branch: branch || null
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
      invested: cost, angle: 0, flash: 0, recoil: 0, targetMode: 'first',
      branch: null, disabled: 0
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

  Game.prototype.chooseBranch = function (id, branch) {
    const t = this.getTower(id);
    if (!t || t.level !== MAX_LEVEL || t.branch) return { ok: false, reason: 'invalid' };
    if (branch !== 'alpha' && branch !== 'beta') return { ok: false, reason: 'invalid' };
    t.branch = branch;
    this.emit({ type: 'branch', x: t.x, y: t.y, branch: branch });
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
    const enemy = {
      id: this.nextId++, type: type,
      wave: wave,
      hp: d.hp * scale, maxHp: d.hp * scale,
      speed: d.speed, armor: d.armor, tags: d.tags,
      reward: d.reward, leak: d.leak, stealth: !!d.stealth,
      dist: 0, x: p.x, y: p.y,
      slow: 1, vuln: 1, revealed: !d.stealth, dead: false, hitFlash: 0
    };
    if (type === 'insider') {
      enemy.dist = PATH.total * 0.45;
      const mid = posAt(enemy.dist);
      enemy.x = mid.x;
      enemy.y = mid.y;
    }
    this.enemies.push(enemy);
  };

  Game.prototype.spawnSplit = function (parent) {
    const d = ENEMIES.wormling;
    for (let i = 0; i < 2; i++) {
      this.enemies.push({
        id: this.nextId++, type: 'wormling', wave: parent.wave,
        hp: d.hp * hpScale(parent.wave), maxHp: d.hp * hpScale(parent.wave),
        speed: d.speed, armor: d.armor, tags: d.tags,
        reward: d.reward, leak: d.leak, stealth: false,
        dist: parent.dist + (i === 0 ? -0.25 : 0.25), x: parent.x, y: parent.y,
        slow: 1, vuln: 1, revealed: true, dead: false, hitFlash: 0
      });
    }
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
      if (e.type === 'worm') this.spawnSplit(e);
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
      if (t.disabled > 0) t.disabled = Math.max(0, t.disabled - dt);
      s = towerStats(t.type, t.level, t.branch);
      if (!s.slow && !s.reveal && !s.vuln && !s.lure && !s.shield) continue;
      const r2 = s.range * s.range;
      for (j = 0; j < this.enemies.length; j++) {
        e = this.enemies[j];
        dx = e.x - t.x;
        dy = e.y - t.y;
        if (dx * dx + dy * dy > r2) continue;
        if (s.slow) e.slow = Math.min(e.slow, 1 - s.slow);
        if (s.lure) e.slow = Math.min(e.slow, 1 - s.lure);
        if (s.reveal) e.revealed = true;
        if (s.vuln) e.vuln = Math.max(e.vuln, 1 + s.vuln);
      }
      if (s.shield !== undefined && s.range > 0) {
        for (j = 0; j < this.towers.length; j++) {
          const nearby = this.towers[j];
          if (nearby.id === t.id) continue;
          const sx = nearby.x - t.x;
          const sy = nearby.y - t.y;
          if (sx * sx + sy * sy <= s.range * s.range) nearby.disabled = 0;
        }
      }
    }

    // Rootkits heal threats close to them.
    for (i = 0; i < this.enemies.length; i++) {
      e = this.enemies[i];
      if (e.dead || e.type !== 'rootkit') continue;
      for (j = 0; j < this.enemies.length; j++) {
        const other = this.enemies[j];
        if (other.dead || other.id === e.id) continue;
        dx = other.x - e.x;
        dy = other.y - e.y;
        if (dx * dx + dy * dy <= 2.25 && other.hp < other.maxHp) {
          other.hp = Math.min(other.maxHp, other.hp + 6 * dt);
        }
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
      if (e.type === 'phishingkit' && !e.kitUsed) {
        let nearest = null;
        let nearestDist = Infinity;
        for (j = 0; j < this.towers.length; j++) {
          t = this.towers[j];
          dx = t.x - e.x;
          dy = t.y - e.y;
          const distance = dx * dx + dy * dy;
          if (distance < nearestDist && t.type !== 'vault') {
            nearest = t;
            nearestDist = distance;
          }
        }
        if (nearest && nearestDist <= 9) {
          const vaultProtected = this.towers.some(function (other) {
            if (other.type !== 'vault') return false;
            const vx = nearest.x - other.x;
            const vy = nearest.y - other.y;
            return vx * vx + vy * vy <= towerStats('vault', other.level, other.branch).range ** 2;
          });
          if (!vaultProtected) nearest.disabled = 4;
          e.kitUsed = true;
          this.emit({ type: 'disable', x: nearest.x, y: nearest.y });
        }
      }
    }

    // Towers fire
    for (i = 0; i < this.towers.length; i++) {
      t = this.towers[i];
      if (t.disabled > 0) continue;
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
      let repair = 0;
      for (let i = 0; i < this.towers.length; i++) {
        if (this.towers[i].type === 'patchserver') {
          repair += towerStats('patchserver', this.towers[i].level, this.towers[i].branch).repair;
        }
      }
      if (repair > 0) {
        this.integrity = Math.min(START_INTEGRITY, this.integrity + repair);
        this.emit({ type: 'repair', amount: repair });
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
    MAX_LEVEL: MAX_LEVEL, START_INTEGRITY: START_INTEGRITY, BRANCHES: BRANCHES, earlyWaveBonus: earlyWaveBonus,
    Game: Game, posAt: posAt, isPathCell: isPathCell,
    towerStats: towerStats, upgradeCost: upgradeCost, waveSummary: waveSummary, hpScale: hpScale
  };
})();

export type CoreTower = {
  id: number
  type: string
  c: number
  r: number
  level: number
  branch: 'alpha' | 'beta' | null
  targetMode: 'first' | 'last' | 'strongest' | 'weakest'
}

export type CoreGame = {
  recordEvents: boolean
  money: number
  integrity: number
  wave: number
  state: 'build' | 'wave' | 'won' | 'lost'
  towers: CoreTower[]
  events: { type: string; [key: string]: unknown }[]
  place(type: string, c: number, r: number):
    | { ok: true; tower: CoreTower }
    | { ok: false; reason: string }
  upgrade(id: number): { ok: boolean }
  chooseBranch(id: number, branch: 'alpha' | 'beta'): { ok: boolean }
  setTargetMode(id: number, mode: 'first' | 'last' | 'strongest' | 'weakest'): boolean
  emit(event: { type: string; [key: string]: unknown }): void
}

export function createGame(seed = 1): CoreGame {
  return new PerimeterCore.Game(seed) as CoreGame
}

