export type DefenseType =
  | 'firewall'
  | 'antivirus'
  | 'sandbox'
  | 'ratelimiter'
  | 'ids'
  | 'honeypot'
  | 'patchserver'
  | 'vault'
  | 'hunter'

export type PatchEffect =
  | { hook: 'stat'; stat: 'range' | 'damage' | 'rate' | 'slow' | 'splash' | 'vuln' | 'lure' | 'repair'; operation: 'add' | 'multiply'; value: number; defense?: DefenseType }
  | { hook: 'cost'; category: 'build' | 'upgrade' | 'all'; multiplier: number; defense?: DefenseType }
  | { hook: 'ignore-armor'; defense: 'antivirus' }
  | { hook: 'sale-refund'; fraction: number; limit: 'once-per-wave' | 'unlimited' }
  | { hook: 'flat-damage'; defense: 'ratelimiter'; value: number; rate: number }
  | { hook: 'damage-vs-tag'; tag: string; multiplier: number; defense?: DefenseType }
  | { hook: 'starting-money'; amount: number }
  | { hook: 'kill-reward'; multiplier: number }

export interface PatchDefinition {
  id: string
  name: string
  rarity: 'common' | 'rare' | 'epic'
  description: string
  decision: string
  effects: PatchEffect[]
  unlockId?: string
}

export const PATCHES: PatchDefinition[] = [
  {
    id: 'zero-trust',
    name: 'Zero Trust',
    rarity: 'rare',
    description: 'All defenses gain 20% range and cost 15% more to build or upgrade.',
    decision: 'Cover more lane with fewer positions, at a higher price.',
    effects: [
      { hook: 'stat', stat: 'range', operation: 'multiply', value: 1.2 },
      { hook: 'cost', category: 'all', multiplier: 1.15 },
    ],
  },
  {
    id: 'signature-update',
    name: 'Signature Update',
    rarity: 'epic',
    description: 'Antivirus attacks ignore enemy armor.',
    decision: 'Invest in Antivirus to counter armored threats.',
    effects: [{ hook: 'ignore-armor', defense: 'antivirus' }],
  },
  {
    id: 'hot-standby',
    name: 'Hot Standby',
    rarity: 'rare',
    description: 'The first defense you sell between waves refunds its full cost.',
    decision: 'Reposition one defense freely each wave.',
    effects: [{ hook: 'sale-refund', fraction: 1, limit: 'once-per-wave' }],
  },
  {
    id: 'honeynet',
    name: 'Honeynet',
    rarity: 'epic',
    description: 'Rate Limiters deal 4 damage every 0.9 seconds.',
    decision: 'Turn traffic control into a modest source of damage.',
    effects: [{ hook: 'flat-damage', defense: 'ratelimiter', value: 4, rate: 0.9 }],
  },
  {
    id: 'watchful-eye',
    name: 'Watchful Eye',
    rarity: 'rare',
    description: 'IDS Sensors gain 25% range but cost 10% more to build.',
    decision: 'Extend reveal coverage, spending more on detection.',
    effects: [
      { hook: 'stat', stat: 'range', operation: 'multiply', value: 1.25, defense: 'ids' },
      { hook: 'cost', category: 'build', multiplier: 1.1, defense: 'ids' },
    ],
  },
  {
    id: 'hunter-killer',
    name: 'Hunter-Killer',
    rarity: 'rare',
    description: 'Threat Hunters deal 25% more damage but fire 15% slower.',
    decision: 'Concentrate on fewer, heavier strikes against stealth.',
    effects: [
      { hook: 'stat', stat: 'damage', operation: 'multiply', value: 1.25, defense: 'hunter' },
      { hook: 'stat', stat: 'rate', operation: 'multiply', value: 1.15, defense: 'hunter' },
    ],
  },
  {
    id: 'defense-in-depth',
    name: 'Defense in Depth',
    rarity: 'common',
    description: 'Encryption Vaults gain 20% range and cost 15% more to build.',
    decision: 'Protect a wider cluster, but pay for the coverage.',
    effects: [
      { hook: 'stat', stat: 'range', operation: 'multiply', value: 1.2, defense: 'vault' },
      { hook: 'cost', category: 'build', multiplier: 1.15, defense: 'vault' },
    ],
  },
  {
    id: 'rapid-response',
    name: 'Rapid Response',
    rarity: 'common',
    description: 'Upgrades cost 15% less, while all defenses lose 5% range.',
    decision: 'Favor improving existing positions over expanding coverage.',
    effects: [
      { hook: 'cost', category: 'upgrade', multiplier: 0.85 },
      { hook: 'stat', stat: 'range', operation: 'multiply', value: 0.95 },
    ],
  },
  {
    id: 'field-maintenance',
    name: 'Field Maintenance',
    rarity: 'common',
    description: 'Patch Servers repair 2 extra integrity after each wave.',
    decision: 'Build recovery into your economy instead of buying only damage.',
    effects: [{ hook: 'stat', stat: 'repair', operation: 'add', value: 2, defense: 'patchserver' }],
  },
  {
    id: 'sticky-decoy',
    name: 'Sticky Decoy',
    rarity: 'common',
    description: 'Honeypots slow diverted threats more, but have 10% less range.',
    decision: 'Trade reliable lure coverage for stronger control once hooked.',
    effects: [
      { hook: 'stat', stat: 'lure', operation: 'add', value: 0.12, defense: 'honeypot' },
      { hook: 'stat', stat: 'range', operation: 'multiply', value: 0.9, defense: 'honeypot' },
    ],
  },
  {
    id: 'packet-priority',
    name: 'Packet Priority',
    rarity: 'common',
    description: 'Firewalls deal 20% more damage but fire 10% slower.',
    decision: 'Trade rapid filtering for stronger hits.',
    effects: [
      { hook: 'stat', stat: 'damage', operation: 'multiply', value: 1.2, defense: 'firewall' },
      { hook: 'stat', stat: 'rate', operation: 'multiply', value: 1.1, defense: 'firewall' },
    ],
  },
  {
    id: 'signature-library',
    name: 'Signature Library',
    rarity: 'common',
    description: 'Antivirus deals 15% more damage, but costs 15% more to build.',
    decision: 'Commit extra budget to a stronger malware counter.',
    effects: [
      { hook: 'stat', stat: 'damage', operation: 'multiply', value: 1.15, defense: 'antivirus' },
      { hook: 'cost', category: 'build', multiplier: 1.15, defense: 'antivirus' },
    ],
  },
  {
    id: 'blast-containment',
    name: 'Blast Containment',
    rarity: 'rare',
    description: 'Sandboxes gain splash radius but fire 10% slower.',
    decision: 'Improve swarm coverage at the cost of attack tempo.',
    effects: [
      { hook: 'stat', stat: 'splash', operation: 'add', value: 0.45, defense: 'sandbox' },
      { hook: 'stat', stat: 'rate', operation: 'multiply', value: 1.1, defense: 'sandbox' },
    ],
  },
  {
    id: 'crowd-control',
    name: 'Crowd Control',
    rarity: 'common',
    description: 'Rate Limiters slow more, but lose 10% range.',
    decision: 'Focus traffic control on a smaller, harder-to-cross zone.',
    effects: [
      { hook: 'stat', stat: 'slow', operation: 'add', value: 0.1, defense: 'ratelimiter' },
      { hook: 'stat', stat: 'range', operation: 'multiply', value: 0.9, defense: 'ratelimiter' },
    ],
  },
  {
    id: 'open-source-intel',
    name: 'Open-Source Intel',
    rarity: 'rare',
    description: 'IDS Sensors expose vulnerabilities more effectively.',
    decision: 'Amplify nearby attacks by investing in information.',
    effects: [{ hook: 'stat', stat: 'vuln', operation: 'add', value: 0.15, defense: 'ids' }],
  },
  {
    id: 'salvage-rights',
    name: 'Salvage Rights',
    rarity: 'rare',
    description: 'All defense sales return 70% of invested cost instead of 60%.',
    decision: 'Keep more budget liquid for rebuilding and upgrades.',
    effects: [{ hook: 'sale-refund', fraction: 0.7, limit: 'unlimited' }],
  },
  {
    id: 'emergency-grant',
    name: 'Emergency Grant',
    rarity: 'common',
    description: 'Receive $45 immediately when this Patch is selected.',
    decision: 'Take a short-term budget boost for your next build.',
    effects: [{ hook: 'starting-money', amount: 45 }],
  },
  {
    id: 'anti-botnet',
    name: 'Anti-Botnet Rules',
    rarity: 'rare',
    description: 'Firewall attacks deal 30% more damage to Botnet nodes.',
    decision: 'Prepare for swarms without changing your entire build.',
    effects: [{ hook: 'damage-vs-tag', tag: 'botnet', multiplier: 1.3, defense: 'firewall' }],
  },
  {
    id: 'threat-bounties',
    name: 'Threat Bounties',
    rarity: 'rare',
    description: 'Earn 15% more budget from every kill.',
    decision: 'Favor builds that can reliably finish threats.',
    effects: [{ hook: 'kill-reward', multiplier: 1.15 }],
  },
  {
    id: 'honeypot-network',
    name: 'Honeypot Network',
    rarity: 'common',
    description: 'Honeypots gain 15% range but their lure is 20% weaker.',
    decision: 'Catch threats from farther away, with a less forceful pull.',
    effects: [
      { hook: 'stat', stat: 'range', operation: 'multiply', value: 1.15, defense: 'honeypot' },
      { hook: 'stat', stat: 'lure', operation: 'multiply', value: 0.8, defense: 'honeypot' },
    ],
  },
  {
    id: 'signal-correlation',
    name: 'Signal Correlation',
    rarity: 'rare',
    description: 'IDS Sensors gain 20% range but cost 15% more to build.',
    decision: 'Pay more for earlier warning across a wider area.',
    effects: [
      { hook: 'stat', stat: 'range', operation: 'multiply', value: 1.2, defense: 'ids' },
      { hook: 'cost', category: 'build', multiplier: 1.15, defense: 'ids' },
    ],
    unlockId: 'signal-correlation',
  },
]

export const PATCH_BY_ID = new Map(PATCHES.map((patch) => [patch.id, patch]))
