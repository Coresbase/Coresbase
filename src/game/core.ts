/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
'use strict';
import { buildRoute, DEFAULT_MAP_ID, getMap, MAPS, positionAt } from './maps'
import { PATCHES, PATCH_BY_ID, type PatchDefinition } from './patches'
import {
  DEFAULT_INCIDENT_ID,
  DEFAULT_LOADOUT_ID,
  INCIDENT_BY_ID,
  LOADOUT_BY_ID,
} from './runOptions'
import { CERTIFICATION_UNLOCK_BY_ID } from './certification'
/*
 * Perimeter: game logic only. No DOM, no canvas, no timers.
 * The renderer reads state from a Game instance; tests drive it headless.
 * Units: positions are in grid cells (a cell is 1x1), time is in seconds.
 */
export const PerimeterCore = (function () {
  const COLS = 16;
  const ROWS = 10;

  const DEFAULT_MAP = getMap(DEFAULT_MAP_ID);
  const WAYPOINTS = DEFAULT_MAP.routes[0].waypoints;
  const CORE_CELL = DEFAULT_MAP.coreCell;
  const START_MONEY = 200;
  const START_INTEGRITY = 20;
  const SELL_RATIO = 0.6;
  const MAX_LEVEL = 3;
  const PROJECTILE_SPEED = 13;
  const DIFFICULTIES = {
    analyst: { name: 'Analyst', health: 0.82, budget: 260, waves: 10, rewards: 1.1 },
    engineer: { name: 'Engineer', health: 1, budget: START_MONEY, waves: 12, rewards: 1 },
    architect: { name: 'Architect', health: 1.28, budget: 160, waves: 15, rewards: 0.9 }
  };
  const MODES = { campaign: 'Campaign', endless: 'Endless' };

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
      blurb: 'Pulls a nearby threat off its route toward the decoy, then it retraces back.',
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
      range: 5.2, damage: 14, rate: 1.2, stealthHit: true,
      blurb: 'A long-range analyst who detects and hits stealth threats without an IDS.',
      fact: 'Threat hunting proactively searches for signs of intrusion instead of waiting for an alert.'
    },
    forensics: {
      key: 'forensics', name: 'Forensics Beacon', hotkey: '0', cost: 85,
      range: 3.4, reveal: true, unlockId: 'forensics-beacon',
      blurb: 'A low-cost sensor that reveals stealth threats in a shorter radius.',
      fact: 'Digital forensics preserves and examines evidence from computers and networks.'
    },
  };
  const DEF_ORDER = ['firewall', 'antivirus', 'sandbox', 'ratelimiter', 'ids', 'honeypot', 'patchserver', 'vault', 'hunter', 'forensics'];

  const BRANCHES = {
    firewall: { alpha: 'Breach Breaker', beta: 'Packet Stabilizer' },
    antivirus: { alpha: 'Deep Scan', beta: 'Rapid Signatures' },
    sandbox: { alpha: 'Blast Radius', beta: 'Detonation Speed' },
    ratelimiter: { alpha: 'Hard Throttle', beta: 'Wide Coverage' },
    ids: { alpha: 'Vulnerability Mark', beta: 'Deep Reveal' },
    honeypot: { alpha: 'Sticky Decoy', beta: 'Wide Decoy' },
    patchserver: { alpha: 'Emergency Repair', beta: 'Redundant Patches' },
    vault: { alpha: 'Wide Shield', beta: 'Signal Hardened' },
    hunter: { alpha: 'Critical Trace', beta: 'Rapid Hunt' },
    forensics: { alpha: 'Wide Spectrum', beta: 'Forensic Mark' }
  };

  const ENEMIES = {
    phish:      { key: 'phish',      name: 'Phishing',    hp: 30,   speed: 2.1,  reward: 5,   leak: 1, armor: 0, tags: [],          note: 'Fast and fragile.', fact: 'Phishing tricks people into revealing data or approving actions through deceptive messages.' },
    botnet:     { key: 'botnet',     name: 'Botnet node', hp: 12,   speed: 1.7,  reward: 4,   leak: 1, armor: 0, tags: [],          note: 'Arrives in large swarms.', fact: 'A botnet is a network of compromised devices controlled to act in coordination.' },
    malware:    { key: 'malware',    name: 'Malware',     hp: 130,  speed: 1.05, reward: 12,  leak: 2, armor: 3, tags: ['malware'], note: 'Armored. Shrugs off weak shots.', fact: 'Malware is software designed to harm, observe or control a computer system.' },
    zeroday:    { key: 'zeroday',    name: 'Zero-day',    hp: 75,   speed: 1.5,  reward: 16,  leak: 2, armor: 0, tags: [],          note: 'Stealth. Only an IDS Sensor reveals it.', fact: 'A zero-day exploits a vulnerability before the vendor or defenders have a fix.', stealth: true },
    ransomware: { key: 'ransomware', name: 'Ransomware',  hp: 1000, speed: 0.65, reward: 100, leak: 8, armor: 5, tags: ['malware'], note: 'Boss. Slow, huge, devastating if it lands.', fact: 'Ransomware encrypts or locks data and demands payment for restoration.', boss: true },
    worm: { key: 'worm', name: 'Worm', hp: 48, speed: 1.45, reward: 7, leak: 2, armor: 0, tags: [], note: 'Splits into two wormlings when defeated.', fact: 'Worms spread between systems automatically, often using vulnerabilities or exposed services.' },
    wormling: { key: 'wormling', name: 'Wormling', hp: 18, speed: 1.7, reward: 2, leak: 1, armor: 0, tags: [], note: 'A small piece of a defeated worm.', fact: 'A worm is a type of malware that spreads across systems without needing a host file.' },
    ddos: { key: 'ddos', name: 'DDoS swarm', hp: 8, speed: 1.25, reward: 1, leak: 1, armor: 0, tags: [], note: 'Huge swarms with almost no health.', fact: 'Distributed denial-of-service attacks overwhelm a service with traffic from many sources.' },
    insider: { key: 'insider', name: 'Insider', hp: 90, speed: 1.2, reward: 14, leak: 3, armor: 1, tags: [], note: 'Spawns mid-lane, past outer defenses.', fact: 'Insider threats misuse legitimate access that has already been granted by an organization.' },
    rootkit: { key: 'rootkit', name: 'Rootkit', hp: 180, speed: 0.85, reward: 22, leak: 3, armor: 2, tags: ['malware'], note: 'Heals nearby threats as it advances.', fact: 'Rootkits hide malicious code at a deep system level and can make it hard to detect.' },
    phishingkit: { key: 'phishingkit', name: 'Phishing kit', hp: 55, speed: 1.35, reward: 10, leak: 2, armor: 0, tags: [], note: 'Temporarily disables one nearby defense.', fact: 'Phishing kits package ready-made fake pages and messages for credential theft campaigns.' },
    herder: { key: 'herder', name: 'Botnet Herder', hp: 520, speed: 0.72, reward: 70, leak: 6, armor: 3, tags: ['malware'], note: 'Boss. Releases botnet nodes in repeated swarms.', fact: 'Botnet operators coordinate compromised devices through command-and-control infrastructure.', boss: true },
    apt: { key: 'apt', name: 'APT', hp: 700, speed: 0.78, reward: 90, leak: 7, armor: 2, tags: ['malware'], note: 'Boss. Stealthy and adapts to the defense that damages it most.', fact: 'Advanced persistent threats use stealth and adapt their tactics to stay inside a target network.', boss: true, stealth: true }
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
    [['zeroday', 10, 0.9, 0], ['phish', 12, 0.6, 5], ['herder', 1, 1, 12]],
    [['malware', 10, 1.2, 0], ['botnet', 25, 0.22, 6], ['zeroday', 6, 1, 9], ['rootkit', 4, 2.1, 13]],
    [['phish', 25, 0.35, 0], ['malware', 8, 1.2, 4], ['zeroday', 8, 0.9, 8]],
    [['ransomware', 2, 6, 0], ['malware', 8, 1.1, 2], ['zeroday', 8, 0.9, 6], ['botnet', 30, 0.2, 10], ['apt', 1, 1, 14]]
  ];

  function groupsForWave(wave, mode) {
    const sourceIndex = mode === 'endless'
      ? (wave - 1) % WAVES.length
      : Math.min(wave, WAVES.length) - 1;
    const cycle = mode === 'endless' ? Math.floor((wave - 1) / WAVES.length) : Math.max(0, wave - WAVES.length);
    const countScale = 1 + cycle * 0.18;
    return WAVES[sourceIndex].map(function (group) {
      return [
        group[0],
        Math.max(1, Math.ceil(group[1] * countScale)),
        group[2],
        group[3]
      ];
    });
  }

  function waveCount(config) {
    return config.mode === 'endless' ? Infinity : DIFFICULTIES[config.difficulty].waves;
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const PATH = buildRoute(WAYPOINTS);

  function hpScale(n) { return 1 + 0.28 * (n - 1); }
  function earlyWaveBonus(n) { return 10 + n * 5; }

  function posAt(d) { return positionAt(WAYPOINTS, PATH, d); }

  function isPathCell(c, r) { return PATH.cells.has(c + ',' + r); }

  function towerStats(type, level, branch) {
    const d = DEFS[type];
    const l = level - 1;
    const repair = d.repair ? d.repair + (l > 0 ? l : 0) : 0;
    return {
      range: d.range + 0.3 * l +
        (branch === 'beta' && ['ratelimiter', 'ids', 'honeypot', 'vault', 'forensics'].includes(type) ? 0.8 : 0) +
        (branch === 'alpha' && type === 'forensics' ? 0.8 : 0),
      damage: d.damage ? d.damage * (1 + 0.7 * l) *
        (branch === 'alpha' && ['firewall', 'antivirus', 'hunter'].includes(type) ? 1.35 : 1) : 0,
      rate: d.rate ? d.rate * Math.pow(0.92, l) *
        (branch === 'beta' && ['antivirus', 'sandbox', 'hunter'].includes(type) ? 0.72 : 1) : 0,
      splash: (d.splash || 0) + (branch === 'alpha' && type === 'sandbox' ? 0.5 : 0),
      slow: d.slow ? Math.min(0.7, d.slow + 0.1 * l + (branch === 'alpha' && type === 'ratelimiter' ? 0.15 : 0)) : 0,
      vuln: d.vuln ? d.vuln + 0.07 * l + (branch === 'alpha' && type === 'ids' ? 0.1 : 0)
        : branch === 'beta' && type === 'forensics' ? 0.12 : 0,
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

  function waveSummary(n, mode) {
    if (!Number.isInteger(n) || n < 1) return [];
    const w = groupsForWave(n, mode || 'campaign');
    const tally = {};
    const order = [];
    w.forEach(function (g) {
      if (!tally[g[0]]) { tally[g[0]] = 0; order.push(g[0]); }
      tally[g[0]] += g[1];
    });
    return order.map(function (t) { return { type: t, count: tally[t] }; });
  }

  function Game(seed, config) {
    this.seed = seed || 1;
    this.config = {
      mapId: config && config.mapId || DEFAULT_MAP_ID,
      difficulty: config && config.difficulty || 'engineer',
      mode: config && config.mode || 'campaign',
      loadout: config && config.loadout || DEFAULT_LOADOUT_ID,
      incident: config && config.incident || DEFAULT_INCIDENT_ID,
      unlockedContentIds: config && config.unlockedContentIds || [],
    };
    this.runId = config && config.runId ||
      'run-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
    if (!DIFFICULTIES[this.config.difficulty]) throw new Error('Unknown difficulty: ' + this.config.difficulty);
    if (!MODES[this.config.mode]) throw new Error('Unknown game mode: ' + this.config.mode);
    if (!LOADOUT_BY_ID.has(this.config.loadout)) throw new Error('Unknown loadout: ' + this.config.loadout);
    if (!INCIDENT_BY_ID.has(this.config.incident)) throw new Error('Unknown incident: ' + this.config.incident);
    if (
      !Array.isArray(this.config.unlockedContentIds) ||
      this.config.unlockedContentIds.some((id) => !CERTIFICATION_UNLOCK_BY_ID.has(id)) ||
      (LOADOUT_BY_ID.get(this.config.loadout).unlockId &&
        !this.config.unlockedContentIds.includes(LOADOUT_BY_ID.get(this.config.loadout).unlockId))
    ) throw new Error('Unknown or locked run content.');
    getMap(this.config.mapId);
    this.recordEvents = false;
    this.reset();
  }

  Game.prototype.reset = function () {
    this.map = getMap(this.config.mapId);
    this.routePaths = {};
    for (let i = 0; i < this.map.routes.length; i++) {
      const route = this.map.routes[i];
      this.routePaths[route.id] = { definition: route, path: buildRoute(route.waypoints) };
    }
    this.waveLimit = waveCount(this.config);
    this.rng = mulberry32(this.seed);
    const incident = INCIDENT_BY_ID.get(this.config.incident);
    this.money = Math.floor(DIFFICULTIES[this.config.difficulty].budget * incident.startingBudgetMultiplier);
    this.integrity = START_INTEGRITY;
    this.wave = 0;
    this.state = 'build'; // build | wave | patch | won | lost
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
    this.patchIds = [];
    this.patchOffer = [];
    this.hotStandbyUsed = false;
  };

  Game.prototype.routeFor = function (routeId) {
    const route = this.routePaths[routeId] || this.routePaths[this.map.routes[0].id];
    if (!route) throw new Error('Map "' + this.map.id + '" has no usable route.');
    return route;
  };

  Game.prototype.pathPosition = function (routeId, distance) {
    const route = this.routeFor(routeId);
    return positionAt(route.definition.waypoints, route.path, distance);
  };

  Game.prototype.pathCell = function (c, r) {
    return this.map.routes.some((route) => this.routePaths[route.id].path.cells.has(c + ',' + r));
  };

  Game.prototype.regionAt = function (c, r) {
    for (let i = 0; i < this.map.blockedRegions.length; i++) {
      const region = this.map.blockedRegions[i];
      const stillLocked = this.wave < region.opensAfterWave ||
        (this.state === 'wave' && this.wave === region.opensAfterWave);
      if (stillLocked && region.cells.some((cell) => cell[0] === c && cell[1] === r)) {
        return region;
      }
    }
    return null;
  };

  Game.prototype.emit = function (ev) {
    if (this.recordEvents) this.events.push(ev);
  };

  Game.prototype.patchEffects = function () {
    return this.patchIds.flatMap((id) => PATCH_BY_ID.get(id)?.effects || []);
  };

  Game.prototype.costMultiplier = function (type, category) {
    const incident = INCIDENT_BY_ID.get(this.config.incident);
    const loadout = LOADOUT_BY_ID.get(this.config.loadout);
    const patchMultiplier = this.patchEffects().reduce((multiplier, effect) => {
      if (effect.hook !== 'cost' || (effect.defense && effect.defense !== type)) return multiplier;
      return effect.category === 'all' || effect.category === category
        ? multiplier * effect.multiplier
        : multiplier;
    }, 1);
    const incidentMultiplier = category === 'build'
      ? incident.buildCostMultiplier
      : incident.upgradeCostMultiplier;
    const loadoutMultiplier = category === 'upgrade' ? loadout.upgradeCostMultiplier || 1 : 1;
    return patchMultiplier * incidentMultiplier * loadoutMultiplier;
  };

  Game.prototype.getTowerStats = function (type, level, branch) {
    const stats = towerStats(type, level, branch);
    for (const effect of this.patchEffects()) {
      if (effect.hook === 'stat' && (!effect.defense || effect.defense === type)) {
        stats[effect.stat] = effect.operation === 'add'
          ? stats[effect.stat] + effect.value
          : stats[effect.stat] * effect.value;
      } else if (effect.hook === 'flat-damage' && effect.defense === type) {
        stats.damage = effect.value;
        stats.rate = effect.rate;
      }
    }
    return stats;
  };

  Game.prototype.drawPatchOffer = function () {
    const available = PATCHES.filter((patch) =>
      !this.patchIds.includes(patch.id) &&
      (!patch.unlockId || this.config.unlockedContentIds.includes(patch.unlockId)),
    );
    const offered = [];
    while (offered.length < 3 && available.length) {
      const weights = available.map((patch) => patch.rarity === 'epic' ? 1 : patch.rarity === 'rare' ? 2 : 4);
      const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
      let choice = this.rng() * totalWeight;
      let index = 0;
      while (index < weights.length - 1 && choice >= weights[index]) {
        choice -= weights[index];
        index++;
      }
      offered.push(available.splice(index, 1)[0].id);
    }
    return offered;
  };

  Game.prototype.choosePatch = function (id) {
    if (this.state !== 'patch' || !this.patchOffer.includes(id)) return { ok: false, reason: 'invalid' };
    const patch = PATCH_BY_ID.get(id);
    if (!patch) return { ok: false, reason: 'invalid' };
    this.patchIds.push(id);
    this.patchOffer = [];
    for (const effect of patch.effects) {
      if (effect.hook === 'starting-money') this.money += effect.amount;
    }
    this.state = 'build';
    this.emit({ type: 'patch-selected', id: patch.id, name: patch.name });
    return { ok: true, patch };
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
    if (DEFS[type].unlockId && !this.config.unlockedContentIds.includes(DEFS[type].unlockId)) {
      return { ok: false, reason: 'locked' };
    }
    if (this.state === 'won' || this.state === 'lost') return { ok: false, reason: 'over' };
    if (this.state === 'patch') return { ok: false, reason: 'patch' };
    if (c < 0 || r < 0 || c >= this.map.cols || r >= this.map.rows) return { ok: false, reason: 'bounds' };
    if (this.pathCell(c, r)) return { ok: false, reason: 'lane' };
    if (this.regionAt(c, r)) return { ok: false, reason: 'blocked' };
    if (this.towerAt(c, r)) return { ok: false, reason: 'occupied' };
    if (this.money < Math.ceil(DEFS[type].cost * this.costMultiplier(type, 'build'))) {
      return { ok: false, reason: 'money' };
    }
    return { ok: true };
  };

  Game.prototype.place = function (type, c, r) {
    const chk = this.checkPlace(type, c, r);
    if (!chk.ok) return chk;
    const cost = Math.ceil(DEFS[type].cost * this.costMultiplier(type, 'build'));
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
    if (this.state === 'patch') return { ok: false, reason: 'patch' };
    const t = this.getTower(id);
    if (!t) return { ok: false, reason: 'missing' };
    const cost = this.getUpgradeCost(t.type, t.level);
    if (cost === null) return { ok: false, reason: 'max' };
    if (this.money < cost) return { ok: false, reason: 'money' };
    this.money -= cost;
    t.invested += cost;
    t.level++;
    this.emit({ type: 'upgrade', x: t.x, y: t.y });
    return { ok: true, tower: t };
  };

  Game.prototype.chooseBranch = function (id, branch) {
    if (this.state === 'patch') return { ok: false, reason: 'patch' };
    const t = this.getTower(id);
    if (!t || t.level !== MAX_LEVEL || t.branch) return { ok: false, reason: 'invalid' };
    if (branch !== 'alpha' && branch !== 'beta') return { ok: false, reason: 'invalid' };
    t.branch = branch;
    this.emit({ type: 'branch', x: t.x, y: t.y, branch: branch });
    return { ok: true, tower: t };
  };

  Game.prototype.getUpgradeCost = function (type, level) {
    const cost = upgradeCost(type, level);
    return cost === null ? null : Math.ceil(cost * this.costMultiplier(type, 'upgrade'));
  };

  Game.prototype.sellValue = function (t) {
    const saleEffects = this.patchEffects().filter((effect) => effect.hook === 'sale-refund');
    const loadoutRefund = LOADOUT_BY_ID.get(this.config.loadout).sellRefundFraction;
    let refund = Math.max(SELL_RATIO, loadoutRefund || SELL_RATIO, ...saleEffects
      .filter((effect) => effect.limit === 'unlimited')
      .map((effect) => effect.fraction));
    if (!this.hotStandbyUsed) {
      refund = Math.max(refund, ...saleEffects
        .filter((effect) => effect.limit === 'once-per-wave')
        .map((effect) => effect.fraction));
    }
    return Math.floor(t.invested * refund);
  };

  Game.prototype.sell = function (id) {
    if (this.state === 'patch') return { ok: false, reason: 'patch' };
    const t = this.getTower(id);
    if (!t) return { ok: false, reason: 'missing' };
    const refund = this.sellValue(t);
    if (!this.hotStandbyUsed && this.patchEffects().some(
      (effect) => effect.hook === 'sale-refund' && effect.limit === 'once-per-wave',
    )) this.hotStandbyUsed = true;
    this.money += refund;
    this.towers = this.towers.filter(function (o) { return o.id !== id; });
    this.emit({ type: 'sell', x: t.x, y: t.y });
    return { ok: true };
  };

  Game.prototype.queueWave = function (wave, startAt) {
    const q = this.queue;
    groupsForWave(wave, this.config.mode).forEach((g, index) => {
      const routes = this.map.routes;
      const routeId = routes[(wave + index - 1) % routes.length].id;
      for (let i = 0; i < g[1]; i++) {
        q.push({ t: startAt + g[3] + i * g[2], type: g[0], wave: wave, routeId: routeId });
      }
    });
    const extraZeroDays = INCIDENT_BY_ID.get(this.config.incident).extraZeroDaysPerWave;
    for (let i = 0; i < extraZeroDays; i++) {
      const routes = this.map.routes;
      const routeId = routes[(wave + i - 1) % routes.length].id;
      q.push({ t: startAt + 2 + i * 1.4, type: 'zeroday', wave: wave, routeId: routeId });
    }
    q.sort(function (a, b) { return a.t - b.t; });
  };

  Game.prototype.startWave = function () {
    if (this.state !== 'build') return false;
    if (this.wave >= this.waveLimit) return false;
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
    if (this.wave >= this.waveLimit) return { ok: false, reason: 'final-wave' };
    const wave = this.wave + 1;
    const bonus = earlyWaveBonus(wave);
    this.queueWave(wave, this.waveTime + 1);
    this.wave = wave;
    this.pendingClears.push(wave);
    this.money += bonus;
    this.emit({ type: 'early-wave', wave: wave, bonus: bonus });
    return { ok: true, wave: wave, bonus: bonus };
  };

  Game.prototype.spawn = function (type, wave, routeId) {
    const d = ENEMIES[type];
    const route = this.routeFor(routeId || this.map.routes[0].id);
    const scale = hpScale(wave) * DIFFICULTIES[this.config.difficulty].health;
    const p = this.pathPosition(route.definition.id, 0);
    const difficultyRewards = DIFFICULTIES[this.config.difficulty].rewards;
    const enemy = {
      id: this.nextId++, type: type,
      wave: wave,
      hp: d.hp * scale, maxHp: d.hp * scale,
      speed: d.speed, armor: d.armor, tags: d.tags,
      reward: Math.max(1, Math.round(d.reward * difficultyRewards)), leak: d.leak, stealth: !!d.stealth,
      routeId: route.definition.id, dist: 0, x: p[0], y: p[1],
      slow: 1, vuln: 1, revealed: !d.stealth, dead: false, hitFlash: 0,
      healthScale: scale
    };
    enemy.luredBy = [];
    enemy.detour = null;
    enemy.summonTimer = 0;
    enemy.adaptDamage = {};
    enemy.adaptedType = null;
    if (type === 'insider') {
      enemy.dist = route.path.total * 0.45;
      const mid = this.pathPosition(route.definition.id, enemy.dist);
      enemy.x = mid[0];
      enemy.y = mid[1];
    }
    this.enemies.push(enemy);
    return enemy;
  };

  Game.prototype.spawnSplit = function (parent) {
    const d = ENEMIES.wormling;
    for (let i = 0; i < 2; i++) {
      this.enemies.push({
        id: this.nextId++, type: 'wormling', wave: parent.wave,
        hp: d.hp * parent.healthScale, maxHp: d.hp * parent.healthScale,
        speed: d.speed, armor: d.armor, tags: d.tags,
        reward: Math.max(1, Math.round(d.reward * DIFFICULTIES[this.config.difficulty].rewards)),
        leak: d.leak, stealth: false, routeId: parent.routeId,
        dist: parent.dist + (i === 0 ? -0.25 : 0.25), x: parent.x, y: parent.y,
        slow: 1, vuln: 1, revealed: true, dead: false, hitFlash: 0,
        luredBy: [], detour: null, summonTimer: 0, adaptDamage: {}, adaptedType: null,
        healthScale: parent.healthScale
      });
    }
  };

  Game.prototype.damage = function (e, base, bonus, sourceType) {
    if (e.dead) return;
    let mult = 1;
    if (bonus && e.tags.indexOf(bonus.tag) !== -1) mult = bonus.mult;
    const sourceEffects = this.patchEffects().filter((effect) =>
      effect.hook === 'ignore-armor' && effect.defense === sourceType,
    );
    let amount = Math.max(1, base * mult * e.vuln - (sourceEffects.length ? 0 : e.armor));
    for (const effect of this.patchEffects()) {
      if (
        effect.hook === 'damage-vs-tag' &&
        (!effect.defense || effect.defense === sourceType) &&
        (e.type === effect.tag || e.tags.includes(effect.tag))
      ) amount *= effect.multiplier;
    }
    if (e.type === 'apt' && sourceType) {
      if (e.adaptedType === sourceType) amount *= 0.55;
      e.adaptDamage[sourceType] = (e.adaptDamage[sourceType] || 0) + amount;
      const previousType = e.adaptedType;
      const mostDamagingType = Object.keys(e.adaptDamage).sort(function (a, b) {
        return e.adaptDamage[b] - e.adaptDamage[a];
      })[0];
      e.adaptedType = mostDamagingType && e.adaptDamage[mostDamagingType] >= 60
        ? mostDamagingType
        : null;
      if (previousType !== e.adaptedType && e.adaptedType) {
        this.emit({ type: 'adapt', kind: e.adaptedType, x: e.x, y: e.y });
      }
    }
    e.hp -= amount;
    e.hitFlash = 0.08;
    if (e.hp <= 0) {
      e.dead = true;
      const rewardMultiplier = this.patchEffects().reduce(
        (multiplier, effect) => effect.hook === 'kill-reward' ? multiplier * effect.multiplier : multiplier,
        INCIDENT_BY_ID.get(this.config.incident).killRewardMultiplier,
      );
      const reward = Math.round(e.reward * rewardMultiplier);
      this.money += reward;
      this.stats.kills++;
      this.emit({ type: 'kill', x: e.x, y: e.y, reward: reward, kind: e.type });
      if (e.type === 'worm') this.spawnSplit(e);
    }
  };

  Game.prototype.leak = function (e) {
    e.dead = true;
    this.integrity -= e.leak;
    this.stats.leaks++;
    const route = this.routeFor(e.routeId);
    const position = this.pathPosition(e.routeId, route.path.total);
    e.x = position[0];
    e.y = position[1];
    this.leaks.push({ kind: e.type, x: e.x, y: e.y, wave: e.wave });
    this.emit({ type: 'leak', amount: e.leak, kind: e.type, x: e.x, y: e.y, wave: e.wave });
    if (this.integrity <= 0) {
      this.integrity = 0;
      this.state = 'lost';
      this.emit({ type: 'lost' });
    }
  };

  Game.prototype.setTargetMode = function (id, mode) {
    if (this.state === 'patch') return false;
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
        this.spawn(next.type, next.wave, next.routeId);
      }
    }

    // Support auras: slow, reveal, vulnerability
    for (i = 0; i < this.enemies.length; i++) {
      e = this.enemies[i];
      e.slow = 1;
      e.vuln = 1;
      e.revealed = !e.stealth;
    }
    const detectionFraction = LOADOUT_BY_ID.get(this.config.loadout).stealthDetectionFraction;
    if (detectionFraction) {
      for (i = 0; i < this.enemies.length; i++) {
        e = this.enemies[i];
        if (!e.stealth) continue;
        for (j = 0; j < this.towers.length; j++) {
          t = this.towers[j];
          s = this.getTowerStats(t.type, t.level, t.branch);
          if (s.range <= 0) continue;
          dx = e.x - t.x;
          dy = e.y - t.y;
          const detectionRange = s.range * detectionFraction;
          if (dx * dx + dy * dy <= detectionRange * detectionRange) {
            e.revealed = true;
            break;
          }
        }
      }
    }
    for (i = 0; i < this.towers.length; i++) {
      t = this.towers[i];
      if (t.disabled > 0) t.disabled = Math.max(0, t.disabled - dt);
      s = this.getTowerStats(t.type, t.level, t.branch);
      if (!s.slow && !s.reveal && !s.vuln && !s.shield) continue;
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

    // A decoy diverts each threat once, then it retraces to the exact lane point.
    for (i = 0; i < this.enemies.length; i++) {
      e = this.enemies[i];
      if (e.dead || e.detour) continue;
      for (j = 0; j < this.towers.length; j++) {
        t = this.towers[j];
        if (t.type !== 'honeypot' || e.luredBy.indexOf(t.id) !== -1) continue;
        s = this.getTowerStats(t.type, t.level, t.branch);
        dx = e.x - t.x;
        dy = e.y - t.y;
        if (dx * dx + dy * dy > s.range * s.range) continue;
        e.luredBy.push(t.id);
        e.detour = {
          phase: 'to-decoy',
          x: t.x,
          y: t.y,
          returnX: e.x,
          returnY: e.y,
          returnDist: e.dist,
          towerId: t.id,
          slow: Math.max(0.55, 1 - s.lure)
        };
        this.emit({ type: 'divert', x: e.x, y: e.y, towerX: t.x, towerY: t.y });
        break;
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
      const step = e.speed * Math.min(e.slow, e.detour ? e.detour.slow : 1) * dt;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.detour) {
        const diversion = e.detour;
        const targetX = diversion.phase === 'to-decoy' ? diversion.x : diversion.returnX;
        const targetY = diversion.phase === 'to-decoy' ? diversion.y : diversion.returnY;
        dx = targetX - e.x;
        dy = targetY - e.y;
        const remaining = Math.hypot(dx, dy);
        if (remaining <= step) {
          e.x = targetX;
          e.y = targetY;
          if (diversion.phase === 'to-decoy') {
            diversion.phase = 'return';
          } else {
            e.dist = diversion.returnDist;
            e.detour = null;
          }
        } else {
          e.x += dx / remaining * step;
          e.y += dy / remaining * step;
        }
        continue;
      }
      e.dist += step;
      const route = this.routeFor(e.routeId);
      if (e.dist >= route.path.total) {
        this.leak(e);
        if (this.state === 'lost') return;
        continue;
      }
      const p = this.pathPosition(e.routeId, e.dist);
      e.x = p[0];
      e.y = p[1];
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
            return vx * vx + vy * vy <= this.getTowerStats('vault', other.level, other.branch).range ** 2;
          });
          if (!vaultProtected) nearest.disabled = 4;
          e.kitUsed = true;
          this.emit({ type: 'disable', x: nearest.x, y: nearest.y });
        }
      }
    }

    // The Herder releases a local swarm while it remains alive.
    for (i = 0; i < this.enemies.length; i++) {
      e = this.enemies[i];
      if (e.dead || e.type !== 'herder') continue;
      e.summonTimer += dt;
      if (e.summonTimer < 3.2) continue;
      e.summonTimer -= 3.2;
      for (j = 0; j < 3; j++) {
        const minion = this.spawn('botnet', e.wave, e.routeId);
        minion.dist = Math.max(0, e.dist - 0.18 + j * 0.18);
        const position = this.pathPosition(minion.routeId, minion.dist);
        minion.x = position[0];
        minion.y = position[1];
      }
      this.emit({ type: 'summon', x: e.x, y: e.y });
    }

    // Towers fire
    for (i = 0; i < this.towers.length; i++) {
      t = this.towers[i];
      if (t.disabled > 0) continue;
      if (t.flash > 0) t.flash -= dt;
      if (t.recoil > 0) t.recoil = Math.max(0, t.recoil - dt * 1.8);
      s = this.getTowerStats(t.type, t.level, t.branch);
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
            if (Math.hypot(e.x - pr.tx, e.y - pr.ty) <= pr.splash) {
              this.damage(e, pr.damage, pr.bonus, pr.kind);
            }
          }
        } else if (!pr.target.dead) {
          this.emit({ type: 'hit', x: pr.tx, y: pr.ty, kind: pr.kind });
          this.damage(pr.target, pr.damage, pr.bonus, pr.kind);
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
        for (let regionIndex = 0; regionIndex < this.map.blockedRegions.length; regionIndex++) {
          const region = this.map.blockedRegions[regionIndex];
          if (region.opensAfterWave === wave) {
            this.emit({ type: 'unlocked', label: region.label });
          }
        }
      }
      let repair = 0;
      for (let i = 0; i < this.towers.length; i++) {
        if (this.towers[i].type === 'patchserver') {
          repair += this.getTowerStats('patchserver', this.towers[i].level, this.towers[i].branch).repair;
        }
      }
      if (repair > 0) {
        this.integrity = Math.min(START_INTEGRITY, this.integrity + repair);
        this.emit({ type: 'repair', amount: repair });
      }
      this.pendingClears = [];
      this.hotStandbyUsed = false;
      if (this.wave >= this.waveLimit) {
        this.state = 'won';
        this.emit({ type: 'won' });
      } else {
        this.patchOffer = this.drawPatchOffer();
        if (this.patchOffer.length) {
          this.state = 'patch';
          this.emit({ type: 'patch-offer', patchIds: this.patchOffer.slice() });
        } else {
          this.state = 'build';
        }
      }
    }
  };

  return {
    COLS: COLS, ROWS: ROWS, WAYPOINTS: WAYPOINTS, CORE_CELL: CORE_CELL,
    PATH: PATH, DEFS: DEFS, DEF_ORDER: DEF_ORDER, ENEMIES: ENEMIES, WAVES: WAVES,
    MAX_LEVEL: MAX_LEVEL, START_INTEGRITY: START_INTEGRITY, BRANCHES: BRANCHES,
    PATCHES: PATCHES,
    MAPS: MAPS, DIFFICULTIES: DIFFICULTIES, MODES: MODES, DEFAULT_MAP_ID: DEFAULT_MAP_ID,
    earlyWaveBonus: earlyWaveBonus, waveCount: waveCount, groupsForWave: groupsForWave,
    Game: Game, posAt: posAt, isPathCell: isPathCell,
    towerStats: towerStats, upgradeCost: upgradeCost, waveSummary: waveSummary, hpScale: hpScale
  };
})();

export type CoreTower = {
  id: number
  type: string
  c: number
  r: number
  x: number
  y: number
  level: number
  branch: 'alpha' | 'beta' | null
  targetMode: 'first' | 'last' | 'strongest' | 'weakest'
  invested: number
}

export type CoreEnemy = {
  id: number
  type: string
  wave: number
  routeId: string
  dist: number
  x: number
  y: number
  hp: number
  maxHp: number
  reward: number
  dead: boolean
  revealed: boolean
  luredBy: number[]
  detour: {
    phase: 'to-decoy' | 'return'
    x: number
    y: number
    returnX: number
    returnY: number
    returnDist: number
    towerId: number
    slow: number
  } | null
  healthScale: number
  adaptedType: string | null
  adaptDamage: Record<string, number>
  summonTimer: number
}

export type CoreGame = {
  recordEvents: boolean
  runId: string
  config: RunConfig
  map: ReturnType<typeof getMap>
  waveLimit: number
  money: number
  integrity: number
  wave: number
  state: 'build' | 'wave' | 'patch' | 'won' | 'lost'
  pendingClears: number[]
  patchIds: string[]
  patchOffer: string[]
  towers: CoreTower[]
  enemies: CoreEnemy[]
  events: { type: string; [key: string]: unknown }[]
  stats: { kills: number; leaks: number; built: number }
  checkPlace(type: string, c: number, r: number): { ok: boolean; reason?: string }
  drawPatchOffer(): string[]
  startWave(): boolean
  spawn(type: string, wave: number, routeId?: string): CoreEnemy
  update(dt: number): void
  damage(enemy: CoreEnemy, base: number, bonus?: unknown, sourceType?: string): void
  place(type: string, c: number, r: number):
    | { ok: true; tower: CoreTower }
    | { ok: false; reason: string }
  sell(id: number): { ok: boolean; reason?: string }
  upgrade(id: number): { ok: boolean }
  chooseBranch(id: number, branch: 'alpha' | 'beta'): { ok: boolean }
  setTargetMode(id: number, mode: 'first' | 'last' | 'strongest' | 'weakest'): boolean
  choosePatch(id: string): { ok: boolean; patch?: PatchDefinition; reason?: string }
  getTowerStats(type: string, level: number, branch?: string | null): ReturnType<typeof towerStats>
  costMultiplier(type: string, category: 'build' | 'upgrade'): number
  getUpgradeCost(type: string, level: number): number | null
  emit(event: { type: string; [key: string]: unknown }): void
}

export interface RunConfig {
  mapId: string
  difficulty: 'analyst' | 'engineer' | 'architect'
  mode: 'campaign' | 'endless'
  loadout: import('./runOptions').LoadoutId
  incident: import('./runOptions').IncidentId
  unlockedContentIds: import('./certification').CertificationUnlockId[]
}

export function createGame(seed = 1, config?: Partial<RunConfig>): CoreGame {
  return new PerimeterCore.Game(seed, config) as CoreGame
}

