import { FFXIVItem, InventorySlot, ItemCategory, ItemRarity } from '../types/ffxiv';
import { FFXIV_DATABASE } from '../data/ffxivDatabase';
import { ExpansionName } from '../data/relicSeriesData';
import { getFieldMaterialMetaByName, getPrimaryFieldMaterialIconUrl } from './fieldActionIcons';

export type FieldOperationZoneId = 'occult_crescent' | 'bozja_zadnor' | 'eureka';

export interface FieldOperationMilestone {
  id: string;
  title: string;
  subtitle: string;
  detail: string;
}

export interface FieldOperationMaterialDef {
  id: string;
  name: string;
  group: 'currency' | 'coffer' | 'relic' | 'fragment' | 'crystal' | 'lockbox' | 'logogram';
  groupLabel: string;
  source: string;
  purpose: string;
  rarity: ItemRarity;
  category: ItemCategory;
  expansion: ExpansionName;
  patchVersion: string;
  isTradable?: boolean;
  iconHint?: string;
}

export interface PhantomJobDef {
  id: string;
  name: string;
  roleTag: string;
  maxLevel: number;
  unlockMethod: string;
  signatureActions: string[];
  masteryBonus: string;
}

export type LostActionCategory =
  | 'Offensive'
  | 'Defensive'
  | 'Restorative'
  | 'Beneficial'
  | 'Tactical'
  | 'Detrimental'
  | 'Item-Related';

export const BOZJA_LOST_ACTION_CATEGORIES: LostActionCategory[] = [
  'Offensive',
  'Defensive',
  'Restorative',
  'Beneficial',
  'Tactical',
  'Detrimental',
  'Item-Related',
];

export interface LostActionDef {
  id: string;
  name: string;
  mycItemId?: number;
  actionId?: number;
  category: LostActionCategory;
  subType: string;
  rankRequired: number;
  uses: number | string;
  weight: number;
  castRecast: string;
  effect: string;
  fragmentName: string;
  fragmentItemId?: number;
  alternateFragments?: Array<{ name: string; itemId: number }>;
  dropSource: string;
}

export type LogosActionCategory =
  | 'Wisdom'
  | 'Offensive'
  | 'Defensive'
  | 'Restorative'
  | 'Tactical';

export interface LogosActionRecipeOption {
  mnemes: string[];
  logogramTypes: string[];
}

export interface LogosActionDef {
  id: string;
  number: number;
  name: string;
  category: LogosActionCategory;
  roles: string;
  uses: number | string;
  castRecast: string;
  effect: string;
  recipes: LogosActionRecipeOption[];
  primaryLogograms: string[];
  dropSource: string;
}

export interface FieldOperationZoneMeta {
  id: FieldOperationZoneId;
  title: string;
  subtitle: string;
  expansion: ExpansionName;
  patchRange: string;
  hubLocation: string;
  relicSeriesId: string;
  relicSeriesTitle: string;
}

export const FIELD_OPERATION_ZONES: FieldOperationZoneMeta[] = [
  {
    id: 'occult_crescent',
    title: 'Occult Crescent',
    subtitle: 'South Horn, Phantom Jobs & The Forked Tower: Blood',
    expansion: 'Dawntrail',
    patchRange: '7.25+',
    hubLocation: 'Phantom Village · South Horn',
    relicSeriesId: 'dt-phantom',
    relicSeriesTitle: 'Phantom Weapons (Lv. 100)',
  },
  {
    id: 'bozja_zadnor',
    title: 'Save the Queen: Bozja & Zadnor',
    subtitle: 'Bozjan Southern Front, Zadnor, Lost Actions & Delubrum Reginae',
    expansion: 'Shadowbringers',
    patchRange: '5.35 – 5.55',
    hubLocation: 'Gangos · Bozjan Southern Front & Zadnor',
    relicSeriesId: 'shb-resistance',
    relicSeriesTitle: 'Resistance Weapons (Lv. 80)',
  },
  {
    id: 'eureka',
    title: 'The Forbidden Land, Eureka',
    subtitle: 'Anemos, Pagos, Pyros, Hydatos, 56 Logos Actions & Baldesion Arsenal',
    expansion: 'Stormblood',
    patchRange: '4.25 – 4.55',
    hubLocation: 'Kugane Pier 1 · Anemos / Pagos / Pyros / Hydatos',
    relicSeriesId: 'sb-eureka',
    relicSeriesTitle: 'Eurekan Weapons & Elemental Armor (Lv. 70)',
  },
];

// ---------------------------------------------------------------------------
// 1. OCCULT CRESCENT (DAWNTRAIL 7.25+)
// ---------------------------------------------------------------------------

export const OCCULT_MAX_KNOWLEDGE_LEVEL = 20;

export const PHANTOM_JOBS: PhantomJobDef[] = [
  {
    id: 'freelancer',
    name: 'Phantom Freelancer',
    roleTag: 'Baseline · Mastery Scaling',
    maxLevel: 12,
    unlockMethod: 'Unlocked automatically upon entering South Horn',
    signatureActions: ['Phantom Resurgence', 'Occult Sprint'],
    masteryBonus: 'Auto-levels as other Phantom Jobs reach Master; grants passive Occult Crescent potency scaling.',
  },
  {
    id: 'knight',
    name: 'Phantom Knight',
    roleTag: 'Tank / Mitigation',
    maxLevel: 6,
    unlockMethod: 'Introductory Phantom Village questline',
    signatureActions: ['Phantom Guard', 'Pray', 'Occult Heal', 'Pledge'],
    masteryBonus: 'Phantom Mastery stack (+damage dealt & healing potency in Occult Crescent)',
  },
  {
    id: 'monk',
    name: 'Phantom Monk',
    roleTag: 'Melee / Strike',
    maxLevel: 6,
    unlockMethod: 'Introductory Phantom Village questline',
    signatureActions: ['Phantom Kick', 'Counterstance', 'Chakra', 'Occult Chakra'],
    masteryBonus: 'Phantom Mastery stack (+damage dealt & healing potency in Occult Crescent)',
  },
  {
    id: 'bard',
    name: 'Phantom Bard',
    roleTag: 'Party Support',
    maxLevel: 6,
    unlockMethod: 'Introductory Phantom Village questline',
    signatureActions: ['Offensive Aria', 'Romeo’s Ballad', 'Mighty March', 'Hero’s Rime'],
    masteryBonus: 'Phantom Mastery stack (+damage dealt & healing potency in Occult Crescent)',
  },
  {
    id: 'time_mage',
    name: 'Phantom Time Mage',
    roleTag: 'Caster / Utility',
    maxLevel: 6,
    unlockMethod: 'Purchase Soul Shard for 1,000 Enlightenment Silver Pieces',
    signatureActions: ['Occult Slowga', 'Occult Dispel', 'Occult Comet', 'Occult Mage Masher'],
    masteryBonus: 'Phantom Mastery stack (+damage dealt & healing potency in Occult Crescent)',
  },
  {
    id: 'cannoneer',
    name: 'Phantom Cannoneer',
    roleTag: 'Ranged Burst',
    maxLevel: 6,
    unlockMethod: 'Purchase Soul Shard for 1,000 Enlightenment Silver Pieces',
    signatureActions: ['Phantom Fire', 'Holy Cannon', 'Dark Cannon', 'Shock Cannon'],
    masteryBonus: 'Phantom Mastery stack (+damage dealt & healing potency in Occult Crescent)',
  },
  {
    id: 'chemist',
    name: 'Phantom Chemist',
    roleTag: 'Healer / Revival',
    maxLevel: 6,
    unlockMethod: 'Purchase Soul Shard for 1,000 Enlightenment Silver Pieces',
    signatureActions: ['Occult Potion', 'Occult Ether', 'Revive', 'Occult Elixir'],
    masteryBonus: 'Phantom Mastery stack (+damage dealt & healing potency in Occult Crescent)',
  },
  {
    id: 'berserker',
    name: 'Phantom Berserker',
    roleTag: 'Heavy Physical Burst',
    maxLevel: 6,
    unlockMethod: 'Critical Encounter drop · The Unbridled (South Horn)',
    signatureActions: ['Rage', 'Deadly Blow'],
    masteryBonus: 'Phantom Mastery stack (+damage dealt & healing potency in Occult Crescent)',
  },
  {
    id: 'ranger',
    name: 'Phantom Ranger',
    roleTag: 'Scouting / Trap Utility',
    maxLevel: 6,
    unlockMethod: 'Critical Encounter drop · The Black Regiment (South Horn)',
    signatureActions: ['Phantom Aim', 'Occult Featherfoot', 'Occult Falcon', 'Occult Unicorn'],
    masteryBonus: 'Phantom Mastery stack (+damage dealt & healing potency in Occult Crescent)',
  },
  {
    id: 'oracle',
    name: 'Phantom Oracle',
    roleTag: 'Prophecy / Mitigation',
    maxLevel: 6,
    unlockMethod: 'Critical Encounter drop · On the Hunt (South Horn)',
    signatureActions: ['Predict', 'Blessing', 'Phantom Judgment', 'Starfall'],
    masteryBonus: 'Phantom Mastery stack (+damage dealt & healing potency in Occult Crescent)',
  },
  {
    id: 'samurai',
    name: 'Phantom Samurai',
    roleTag: 'Burst Melee / Zeninage',
    maxLevel: 6,
    unlockMethod: 'Purchase Soul Shard for 1,600 Enlightenment Gold Pieces',
    signatureActions: ['Mineuchi', 'Shirahadori', 'Iainuki', 'Zeninage'],
    masteryBonus: 'Phantom Mastery stack (+damage dealt & healing potency in Occult Crescent)',
  },
  {
    id: 'geomancer',
    name: 'Phantom Geomancer',
    roleTag: 'Terrain / Bell Support',
    maxLevel: 6,
    unlockMethod: 'Purchase Soul Shard for 1,600 Enlightenment Gold Pieces',
    signatureActions: ['Battle Bell', 'Weather', 'Ringing Respite', 'Suspend'],
    masteryBonus: 'Phantom Mastery stack (+damage dealt & healing potency in Occult Crescent)',
  },
  {
    id: 'thief',
    name: 'Phantom Thief',
    roleTag: 'Loot / Coffer Specialist',
    maxLevel: 6,
    unlockMethod: 'Purchase Soul Shard for 1,600 Enlightenment Gold Pieces',
    signatureActions: ['Steal', 'Occult Sprint', 'Vigilance', 'Trap Detection'],
    masteryBonus: 'Phantom Mastery stack (+damage dealt & healing potency in Occult Crescent)',
  },
];

export const OCCULT_MILESTONES: FieldOperationMilestone[] = [
  {
    id: 'oc_south_horn_unlock',
    title: 'South Horn Survey Unlocked',
    subtitle: 'Phantom Village · Entry Survey',
    detail: 'Unlocked access to The Occult Crescent: South Horn and Phantom Village vendors.',
  },
  {
    id: 'oc_knowledge_20',
    title: 'Knowledge Level 20',
    subtitle: 'South Horn Cap Reached',
    detail: 'Reached maximum South Horn Knowledge Level for full offensive/defensive scaling & Forked Tower entry.',
  },
  {
    id: 'oc_forked_tower_blood',
    title: 'The Forked Tower: Blood Cleared',
    subtitle: '48-Player Field Raid',
    detail: 'Cleared The Forked Tower: Blood in South Horn to earn Sanguinite and achievement honors.',
  },
  {
    id: 'oc_arcanaut_plus2',
    title: "Arcanaut's Armor +2 Set",
    subtitle: 'Field Gear Augmentation',
    detail: "Upgraded Arcanaut's Armor to +2 using Aetherspun Gold and Sanguinite-bought X-Fixatives.",
  },
  {
    id: 'oc_arcane_artistry',
    title: 'Arcane Artistry (18/18 Demiatmas)',
    subtitle: 'Phantom Weapon Unlock Step',
    detail: 'Collected 3 of each of the 6 Demiatmas across South Horn or Dawntrail overworld FATEs.',
  },
];

export const OCCULT_MATERIALS: FieldOperationMaterialDef[] = [
  {
    id: 'oc_silver_piece',
    name: 'Enlightenment Silver Piece',
    group: 'currency',
    groupLabel: 'Occult Currency',
    source: 'South Horn FATEs, Critical Encounters & Treasure Coffers',
    purpose: "Purchases Phantom Job Soul Shards, Arcanaut's Armor base pieces, and Aetherspun Silver.",
    rarity: 'rare',
    category: 'Currency & Scrip',
    expansion: 'Dawntrail',
    patchVersion: '7.25',
    isTradable: false,
  },
  {
    id: 'oc_gold_piece',
    name: 'Enlightenment Gold Piece',
    group: 'currency',
    groupLabel: 'Occult Currency',
    source: 'South Horn high-level enemy chains & Treasure Coffers',
    purpose: 'Purchases Samurai/Geomancer/Thief Soul Shards, Aetherial Fixatives, and collectibles.',
    rarity: 'rare',
    category: 'Currency & Scrip',
    expansion: 'Dawntrail',
    patchVersion: '7.25',
    isTradable: false,
  },
  {
    id: 'oc_sanguinite',
    name: 'Sanguinite',
    group: 'currency',
    groupLabel: 'Forked Tower Currency',
    source: 'Treasure coffers inside The Forked Tower: Blood',
    purpose: "Exchanged for X-Fixatives (+2 Arcanaut's Armor) and exclusive mounts/furnishings.",
    rarity: 'rare',
    category: 'Currency & Scrip',
    expansion: 'Dawntrail',
    patchVersion: '7.25',
    isTradable: false,
  },
  {
    id: 'oc_coffer',
    name: 'Occult Coffer',
    group: 'coffer',
    groupLabel: 'Occult Coffer & Consumable',
    source: 'Expedition Supplier / South Horn Treasure Coffers',
    purpose: 'Consumed when casting Phantom Samurai’s Zeninage inside the Occult Crescent.',
    rarity: 'uncommon',
    category: 'Miscellany & Salvage',
    expansion: 'Dawntrail',
    patchVersion: '7.25',
    isTradable: true,
  },
  {
    id: 'oc_aetherspun_silver',
    name: 'Aetherspun Silver',
    group: 'relic',
    groupLabel: 'Armor Upgrade Material',
    source: 'Expedition Antiquarian (Enlightenment Silver Pieces) & Silver Coffers',
    purpose: "Upgrades Arcanaut's Armor from base (i745) to +1 alongside Aetherial Fixative.",
    rarity: 'rare',
    category: 'Relic Weapon Material',
    expansion: 'Dawntrail',
    patchVersion: '7.25',
    isTradable: true,
  },
  {
    id: 'oc_aetherspun_gold',
    name: 'Aetherspun Gold',
    group: 'relic',
    groupLabel: 'Armor Upgrade Material',
    source: 'South Horn Silver/Gold Treasure Coffers & Forked Tower: Blood',
    purpose: "Upgrades Arcanaut's Armor from +1 to +2 alongside X-Fixative.",
    rarity: 'rare',
    category: 'Relic Weapon Material',
    expansion: 'Dawntrail',
    patchVersion: '7.25',
    isTradable: true,
  },
  {
    id: 'oc_aetherial_fixative',
    name: 'Aetherial Fixative',
    group: 'relic',
    groupLabel: 'Armor Upgrade Catalyst',
    source: 'Expedition Antiquarian (Enlightenment Gold Pieces)',
    purpose: "Catalyst required with Aetherspun Silver for Arcanaut's Armor +1.",
    rarity: 'rare',
    category: 'Relic Weapon Material',
    expansion: 'Dawntrail',
    patchVersion: '7.25',
    isTradable: false,
  },
  {
    id: 'oc_x_fixative',
    name: 'X-Fixative',
    group: 'relic',
    groupLabel: 'Armor Upgrade Catalyst',
    source: 'Expedition Antiquarian (Sanguinite)',
    purpose: "Catalyst required with Aetherspun Gold for Arcanaut's Armor +2.",
    rarity: 'rare',
    category: 'Relic Weapon Material',
    expansion: 'Dawntrail',
    patchVersion: '7.25',
    isTradable: false,
  },
  {
    id: 'oc_demiatma_verdigris',
    name: 'Verdigris Demiatma',
    group: 'relic',
    groupLabel: 'Phantom Relic Demiatma',
    source: 'Southwest South Horn FATEs/CEs or Kozama’uka FATEs',
    purpose: '3 required for Phantom Weapon Step 1 (Arcane Artistry).',
    rarity: 'relic',
    category: 'Relic Weapon Material',
    expansion: 'Dawntrail',
    patchVersion: '7.25',
    isTradable: false,
  },
  {
    id: 'oc_demiatma_azurite',
    name: 'Azurite Demiatma',
    group: 'relic',
    groupLabel: 'Phantom Relic Demiatma',
    source: 'Southeast South Horn FATEs/CEs or Urqopacha FATEs',
    purpose: '3 required for Phantom Weapon Step 1 (Arcane Artistry).',
    rarity: 'relic',
    category: 'Relic Weapon Material',
    expansion: 'Dawntrail',
    patchVersion: '7.25',
    isTradable: false,
  },
  {
    id: 'oc_demiatma_malachite',
    name: 'Malachite Demiatma',
    group: 'relic',
    groupLabel: 'Phantom Relic Demiatma',
    source: "West South Horn FATEs/CEs or Yak T'el FATEs",
    purpose: '3 required for Phantom Weapon Step 1 (Arcane Artistry).',
    rarity: 'relic',
    category: 'Relic Weapon Material',
    expansion: 'Dawntrail',
    patchVersion: '7.25',
    isTradable: false,
  },
  {
    id: 'oc_demiatma_realgar',
    name: 'Realgar Demiatma',
    group: 'relic',
    groupLabel: 'Phantom Relic Demiatma',
    source: 'Northwest South Horn FATEs/CEs or Shaaloani FATEs',
    purpose: '3 required for Phantom Weapon Step 1 (Arcane Artistry).',
    rarity: 'relic',
    category: 'Relic Weapon Material',
    expansion: 'Dawntrail',
    patchVersion: '7.25',
    isTradable: false,
  },
  {
    id: 'oc_demiatma_orpiment',
    name: 'Orpiment Demiatma',
    group: 'relic',
    groupLabel: 'Phantom Relic Demiatma',
    source: 'Central/Northeast South Horn FATEs/CEs or Living Memory FATEs',
    purpose: '3 required for Phantom Weapon Step 1 (Arcane Artistry).',
    rarity: 'relic',
    category: 'Relic Weapon Material',
    expansion: 'Dawntrail',
    patchVersion: '7.25',
    isTradable: false,
  },
  {
    id: 'oc_demiatma_caput',
    name: 'Caput Mortuum Demiatma',
    group: 'relic',
    groupLabel: 'Phantom Relic Demiatma',
    source: 'East South Horn FATEs/CEs or Heritage Found FATEs',
    purpose: '3 required for Phantom Weapon Step 1 (Arcane Artistry).',
    rarity: 'relic',
    category: 'Relic Weapon Material',
    expansion: 'Dawntrail',
    patchVersion: '7.25',
    isTradable: false,
  },
];

// ---------------------------------------------------------------------------
// 2. SAVE THE QUEEN: BOZJA & ZADNOR (SHADOWBRINGERS 5.35–5.55)
// ---------------------------------------------------------------------------

export const BOZJA_MAX_RESISTANCE_RANK = 25;
export const BOZJA_MAX_HONOR_RANK = 10;

export const BOZJA_MILESTONES: FieldOperationMilestone[] = [
  {
    id: 'bz_cll',
    title: 'Castrum Lacus Litore Cleared',
    subtitle: '48-Player Bozjan Southern Front Raid',
    detail: 'Completed the Battle for Castrum Lacus Litore (Resistance Rank 10+).',
  },
  {
    id: 'bz_dr_normal',
    title: 'Delubrum Reginae (Normal) Cleared',
    subtitle: '24-Player Save the Queen Raid',
    detail: 'Cleared Delubrum Reginae for Timeworn Artifacts & Bozjan Gold/Silver Coins.',
  },
  {
    id: 'bz_dr_savage',
    title: 'Delubrum Reginae (Savage) Cleared',
    subtitle: '48-Player High-End Raid',
    detail: 'Cleared Delubrum Reginae (Savage) for Cerberus mount & Augmented Law’s Order gear.',
  },
  {
    id: 'bz_dalriada',
    title: 'The Dalriada Cleared',
    subtitle: '48-Player Zadnor Flagship Finale',
    detail: 'Cleared The Dalriada in Zadnor (Resistance Rank 25) to unlock Resistance Honors.',
  },
];

const la = (
  id: string,
  name: string,
  mycItemId: number,
  actionId: number,
  category: LostActionCategory,
  subType: string,
  rankRequired: number,
  uses: number | string,
  weight: number,
  castRecast: string,
  fragmentName: string,
  fragmentItemId: number,
  dropSource: string,
  effect: string,
  alternateFragments?: Array<{ name: string; itemId: number }>
): LostActionDef => ({
  id,
  name,
  mycItemId,
  actionId,
  category,
  subType,
  rankRequired,
  uses,
  weight,
  castRecast,
  effect,
  fragmentName,
  fragmentItemId,
  ...(alternateFragments && alternateFragments.length > 0 ? { alternateFragments } : {}),
  dropSource,
});

// Complete, verified catalog of ALL 99 official Bozja & Zadnor Lost Actions (MYCTemporaryItem 1–99)
// Ordered strictly by FFXIV's 7 official Lost Finds Cache categories and exact in-game Order sequence
export const BOZJA_LOST_ACTIONS: LostActionDef[] = [
  // 1. Offensive (12 actions)
  la('lost_focus', 'Lost Focus', 14, 20714, 'Offensive', 'Ability', 8, 32, 6, 'Instant · 2.5s', 'Forgotten Fragment of Violence', 30891, 'Bozjan Southern Front Rank III–V mobs & Castrum Lacus Litore', 'Stacks Boost up to 16 (+15% potency per stack on next weaponskill) for 30s.'),
  la('lost_font_magic', 'Lost Font of Magic', 15, 20715, 'Offensive', 'Ability', 12, 10, 25, 'Instant · 120s', 'Forgotten Fragment of Sagacity', 30896, 'Castrum Lacus Litore, Bozjan Zone 3 & Cluster Exchange', 'Increases damage dealt by 70% while draining MP for 30s (Veteran grants Spell Shield: -50% magic damage taken).'),
  la('lost_font_power', 'Lost Font of Power', 17, 20717, 'Offensive', 'Ability', 12, 10, 25, 'Instant · 120s', 'Forgotten Fragment of Sagacity', 30896, 'Castrum Lacus Litore, Bozjan Zone 3 & Cluster Exchange', 'Increases damage dealt by 30% (+40% with Irregular) and critical hit rate by 40% for 30s (Platebearer grants Solid Shield).'),
  la('lost_slash', 'Lost Slash', 18, 20718, 'Offensive', 'Weaponskill', 8, 10, 10, 'Instant · 90s', 'Forgotten Fragment of Violence', 30891, 'Bozjan Southern Front Rank III–V mobs & Castrum Lacus Litore', 'Delivers an 800-potency conal AoE physical attack; triples potency (2,400) when dealing critical damage.'),
  la('lost_death', 'Lost Death', 19, 20719, 'Offensive', 'Spell', 8, 10, 6, '5.0s · 60s', 'Forgotten Fragment of Violence', 30891, 'Bozjan Southern Front Rank III–V mobs & Castrum Lacus Litore', 'Attempts to KO target (higher chance at lower HP; Ordained boosts success rate).'),
  la('banner_noble_ends', 'Banner of Noble Ends', 20, 20720, 'Offensive', 'Banner', 8, 10, 10, 'Instant · 90s', 'Forgotten Fragment of Resolve', 30892, 'Bozjan Southern Front Critical Engagements & Castrum Lacus Litore', 'Increases damage dealt by 50% while reducing own HP recovery via most healing actions by 100% for 15s.'),
  la('banner_honored_sacrifice', 'Banner of Honored Sacrifice', 21, 20721, 'Offensive', 'Banner', 8, 10, 10, 'Instant · 90s', 'Forgotten Fragment of Resolve', 30892, 'Bozjan Southern Front Critical Engagements & Castrum Lacus Litore', 'Increases damage dealt by 55% while gradually draining HP for 15s.'),
  la('banner_honed_acuity', 'Banner of Honed Acuity', 25, 20725, 'Offensive', 'Banner', 8, 10, 6, 'Instant · 180s', 'Forgotten Fragment of Resolve', 30892, 'Bozjan Southern Front Critical Engagements & Castrum Lacus Litore', 'Evade 3 attacks to grant Banner of Transcendent Finesse (+30% crit rate & 20% haste for 180s).'),
  la('lost_fair_trade', 'Lost Fair Trade', 32, 20732, 'Offensive', 'Weaponskill', 15, 99, 2, 'Instant · 4s', 'Forgotten Fragment of Caprice', 30899, 'Castrum Lacus Litore, Bozjan Duels & Cluster Exchange', 'Sacrifices a random stocked lost action to deal 50–1,000 potency damage based on its weight.'),
  la('lost_flare_star', 'Lost Flare Star', 79, 22352, 'Offensive', 'Spell', 15, 'Unlimited', 20, 'Instant · 5s', 'Forgotten Fragment of Clarity', 32165, 'Delubrum Reginae (Normal & Savage) & Cluster Exchange', '9,000 MP. Deals 300 potency AoE damage plus a 350-potency 60s DoT (1 per target).'),
  la('lost_chainspell', 'Lost Chainspell', 90, 23913, 'Offensive', 'Ability', 18, 20, 20, 'Instant · 90s', 'Forgotten Fragment of Artistry', 33773, 'Zadnor Zone 2–3 Skirmishes & The Dalriada', 'Eliminates spell cast time and increases spell damage by 45% (100% & 0 MP penalty with Ordained; 90s with Watcher) for 30s.'),
  la('lost_assassination', 'Lost Assassination', 91, 23914, 'Offensive', 'Weaponskill', 18, 99, 8, 'Instant · 15s', 'Forgotten Fragment of Artistry', 33773, 'Zadnor Zone 2–3 Skirmishes & The Dalriada', 'Deals 350-potency strike with rear KO chance (Beast grants Lost Font of Power for 18s).'),

  // 2. Defensive (6 actions)
  la('lost_manawall', 'Lost Manawall', 3, 20703, 'Defensive', 'Ability', 2, 2, 16, 'Instant · 360s', 'Forgotten Fragment of Caution', 30884, 'Bozjan Southern Front Zone 1 mobs, Skirmishes & Cluster Exchange', 'Temporarily applies Heavy to self, while reducing damage taken by 90% and nullifying most knockback and draw-in effects. Duration: 6s.'),
  la('banner_tireless_conviction', 'Banner of Tireless Conviction', 22, 20722, 'Defensive', 'Banner', 8, 10, 6, 'Instant · 180s', 'Forgotten Fragment of Resolve', 30892, 'Bozjan Southern Front Critical Engagements & Castrum Lacus Litore', 'Gains stacks on damage taken (up to 5) to grant Banner of Unyielding Defense (-30% damage taken for 180s).'),
  la('banner_firm_resolve', 'Banner of Firm Resolve', 23, 20723, 'Defensive', 'Banner', 8, 10, 6, 'Instant · 180s', 'Forgotten Fragment of Resolve', 30892, 'Bozjan Southern Front Critical Engagements & Castrum Lacus Litore', 'Gains stacks on damage taken (up to 5) to grant Banner of Unyielding Defense (-30% damage taken for 180s).'),
  la('lost_incense', 'Lost Incense', 31, 20731, 'Defensive', 'Ability', 2, 'Unlimited', 2, 'Instant · 20s', 'Forgotten Fragment of Caution', 30884, 'Bozjan Southern Front Zone 1 mobs, Skirmishes & Cluster Exchange', "Gesture threateningly, placing yourself at the top of a target's enmity list while increasing enmity generation and reducing damage taken by 20% for 20s."),
  la('lost_excellence', 'Lost Excellence', 96, 23919, 'Defensive', 'Ability', 25, 5, 25, 'Instant · 300s', 'Forgotten Fragment of Heroism', 33777, 'Zadnor Zone 3 Critical Engagements & The Dalriada', 'Cures Weakness, grants 10s invulnerability (+65% dmg), then Memorable (+65% dmg, -10% dmg taken for 50s).'),
  la('lost_blood_rage', 'Lost Blood Rage', 98, 23921, 'Defensive', 'Ability', 25, 10, 25, 'Instant · 180s', 'Forgotten Fragment of Cunning', 33779, 'Zadnor Zone 3 Star Mobs, Duels & The Dalriada', 'Stack 4 gap-closers within 18s to trigger Blood Rush: +60% damage, -75% ability recast, HP/MP regen for 30s.'),

  // 3. Restorative (9 actions)
  la('banner_solemn_clarity', 'Banner of Solemn Clarity', 24, 20724, 'Restorative', 'Banner', 8, 10, 6, 'Instant · 180s', 'Forgotten Fragment of Resolve', 30892, 'Bozjan Southern Front Critical Engagements & Castrum Lacus Litore', 'Stand still to build 4 stacks and grant Banner of Limitless Grace (+50% healing potency & lower MP cost for 120s).'),
  la('lost_cure', 'Lost Cure', 26, 20726, 'Restorative', 'Spell', 2, 'Unlimited', 2, '2.0s · 2.5s', 'Forgotten Fragment of Caution', 30884, 'Bozjan Southern Front Zone 1 mobs, Skirmishes & Cluster Exchange', "Restores target's HP. Cure Potency: 15,000."),
  la('lost_cure_ii', 'Lost Cure II', 27, 20727, 'Restorative', 'Ability', 8, 50, 5, 'Instant · 5s', 'Forgotten Fragment of Compassion', 30893, 'Bozjan Southern Front Rank II–V mobs, Skirmishes & Castrum Lacus Litore', "Restores target's HP (Cure Potency: 21,700; Savior grants 6,000 Regen for 21s)."),
  la('lost_cure_iii', 'Lost Cure III', 28, 20728, 'Restorative', 'Spell', 2, 99, 3, '2.0s · 2.5s', 'Forgotten Fragment of Caution', 30884, 'Bozjan Southern Front Zone 1 mobs, Skirmishes & Cluster Exchange', "Restores own or target party member's HP and all party members nearby target. Cure Potency: 15,000."),
  la('lost_cure_iv', 'Lost Cure IV', 29, 20729, 'Restorative', 'Ability', 8, 25, 5, 'Instant · 5s', 'Forgotten Fragment of Compassion', 30893, 'Bozjan Southern Front Rank II–V mobs, Skirmishes & Castrum Lacus Litore', "Restores target and nearby party members' HP (Cure Potency: 21,700; Savior grants 6,000 Regen for 21s)."),
  la('lost_arise', 'Lost Arise', 30, 20730, 'Restorative', 'Spell', 8, 5, 6, '3.0s · 2.5s', 'Forgotten Fragment of Compassion', 30893, 'Bozjan Southern Front Rank II–V mobs, Skirmishes & Castrum Lacus Litore', "Restores all of a KO'd target's HP and removes Weakness if present."),
  la('lost_sacrifice', 'Lost Sacrifice', 72, 22345, 'Restorative', 'Spell', 14, 1, 19, '3.0s · 2.5s', 'Forgotten Fragment of Loss', 32164, 'Delubrum Reginae (Normal & Savage)', "Restores all of a KO'd target's HP while inflicting Sacrifice on self (KO after 10s)."),
  la('lost_reraise', 'Lost Reraise', 89, 23912, 'Restorative', 'Spell', 18, 2, 12, '2.5s · 2.5s', 'Forgotten Fragment of Hope', 33772, 'Zadnor Critical Engagements & The Dalriada', 'Grants Reraise to self or target player (80% chance of automatic revival upon KO for 180m).'),
  la('lost_full_cure', 'Lost Full Cure', 97, 23920, 'Restorative', 'Ability', 25, 10, 15, 'Instant · 180s', 'Forgotten Fragment of Revelation', 33778, 'Zadnor Zone 3 Critical Engagements & The Dalriada', 'Fully restores party HP & MP and grants Auto-potion & Auto-ether for 600s (Breathtaker reduces consume chance to 10%).'),

  // 4. Beneficial (13 actions)
  la('lost_spellforge', 'Lost Spellforge', 6, 20706, 'Beneficial', 'Spell', 5, 'Unlimited', 3, '2.5s · 2.5s', 'Forgotten Fragment of Ingenuity', 30887, 'Bozjan Southern Front Zone 1–2 Skirmishes & Cluster Exchange', 'All attacks by self or target ally deal magic damage for 300s (cannot stack with Lost Steelsting).'),
  la('lost_steelsting', 'Lost Steelsting', 7, 20707, 'Beneficial', 'Spell', 5, 'Unlimited', 3, '2.5s · 2.5s', 'Forgotten Fragment of Ingenuity', 30887, 'Bozjan Southern Front Zone 1–2 Skirmishes & Cluster Exchange', 'All attacks by self or target ally deal physical damage for 300s (cannot stack with Lost Spellforge).'),
  la('lost_protect', 'Lost Protect', 9, 20709, 'Beneficial', 'Spell', 2, 'Unlimited', 2, '2.5s · 2.5s', 'Forgotten Fragment of Caution', 30884, 'Bozjan Southern Front Zone 1 mobs, Skirmishes & Cluster Exchange', 'Applies a barrier to self or target player reducing physical damage taken by 10%. Duration: 30m.'),
  la('lost_shell', 'Lost Shell', 10, 20710, 'Beneficial', 'Spell', 2, 'Unlimited', 2, '2.5s · 2.5s', 'Forgotten Fragment of Caution', 30884, 'Bozjan Southern Front Zone 1 mobs, Skirmishes & Cluster Exchange', 'Applies a barrier to self or target player reducing magic damage taken by 10%. Duration: 30m.'),
  la('lost_reflect', 'Lost Reflect', 11, 20711, 'Beneficial', 'Spell', 8, 99, 8, 'Instant · 2.5s', 'Forgotten Fragment of Support', 30890, 'Bozjan Southern Front Rank III+ mobs & Sprites', 'Creates a barrier reflecting most magic attacks for 10s (30s with Guardian). Core action for solo Sprite & Cluster farming.'),
  la('lost_stoneskin', 'Lost Stoneskin', 12, 20712, 'Beneficial', 'Spell', 8, 99, 4, '2.0s · 2.5s', 'Forgotten Fragment of Support', 30890, 'Bozjan Southern Front Rank III+ mobs & Sprites', "Applies a barrier to self or target player absorbing damage equal to 15% of target's maximum HP for 60s."),
  la('lost_bravery', 'Lost Bravery', 13, 20713, 'Beneficial', 'Spell', 8, 99, 8, '2.5s · 2.5s', 'Forgotten Fragment of Support', 30890, 'Bozjan Southern Front Rank III+ mobs & Sprites', 'Increases damage dealt by an ally or self by 5% for 600s.'),
  la('lost_aethershield', 'Lost Aethershield', 82, 22355, 'Beneficial', 'Ability', 15, 15, 8, 'Instant · 60s', 'Forgotten Fragment of Fortitude', 32833, 'Delubrum Reginae (Normal & Savage)', 'Reduces damage taken by self and nearby party members by 30% for 15s.'),
  la('lost_dervish', 'Lost Dervish', 83, 22356, 'Beneficial', 'Ability', 15, 15, 8, 'Instant · 90s', 'Forgotten Fragment of Finesse', 32832, 'Delubrum Reginae (Normal & Savage)', 'Increases party crit rate by 10%, damage dealt by 7%, and reduces cast/recast/auto-attack delay by 1% for 60s.'),
  la(
    'lost_stoneskin_ii',
    'Lost Stoneskin II',
    85,
    23908,
    'Beneficial',
    'Spell',
    16,
    99,
    5,
    '3.0s · 2.5s',
    'Forgotten Fragment of Rage',
    33769,
    'Zadnor Zone 1–3 Rank II–V mobs (appraises from Rage or Ferocity)',
    'Creates a barrier around self and nearby party members absorbing damage totaling 10% of maximum HP for 30s.',
    [{ name: 'Forgotten Fragment of Ferocity', itemId: 33770 }]
  ),
  la('lost_protect_ii', 'Lost Protect II', 92, 23915, 'Beneficial', 'Spell', 22, 'Unlimited', 3, '2.5s · 2.5s', 'Forgotten Fragment of Desperation', 33774, 'Zadnor Zone 2–3 & The Dalriada', 'Applies a barrier to self or target reducing physical damage taken by 15% for 30m.'),
  la('lost_shell_ii', 'Lost Shell II', 93, 23916, 'Beneficial', 'Spell', 22, 'Unlimited', 3, '2.5s · 2.5s', 'Forgotten Fragment of Desperation', 33774, 'Zadnor Zone 2–3 & The Dalriada', 'Applies a barrier to self or target reducing magic damage taken by 15% for 30m.'),
  la('lost_bubble', 'Lost Bubble', 94, 23917, 'Beneficial', 'Spell', 22, 99, 5, '2.5s · 2.5s', 'Forgotten Fragment of Tenacity', 33775, 'Zadnor Critical Engagements & The Dalriada', 'Increases maximum HP of self or target player by 30% for 600s.'),

  // 5. Tactical (6 actions)
  la('lost_stealth', 'Lost Stealth', 5, 20705, 'Tactical', 'Ability', 2, 99, 2, 'Instant · 15s', 'Forgotten Fragment of Caution', 30884, 'Bozjan Southern Front Zone 1 mobs, Skirmishes & Cluster Exchange', 'Blend in with your surroundings, making it impossible for most enemies to detect you, but reducing movement speed by 25%. Cannot be executed while in combat.'),
  la('lost_swift', 'Lost Swift', 8, 20708, 'Tactical', 'Ability', 5, 25, 4, 'Instant · 90s', 'Forgotten Fragment of Ingenuity', 30887, 'Bozjan Southern Front Zone 1–2 Skirmishes & Cluster Exchange', 'Greatly increases movement speed for 10s (Breathtaker: +30% evasion for 60s; Watcher: 60% Rapid Recast for 30s).'),
  la('lost_font_skill', 'Lost Font of Skill', 16, 20716, 'Tactical', 'Ability', 12, 5, 20, 'Instant · 300s', 'Forgotten Fragment of Sagacity', 30896, 'Castrum Lacus Litore, Bozjan Zone 3 & Cluster Exchange', 'Resets the recast timer for most actions and role actions.'),
  la('mimic', 'Mimic', 33, 20733, 'Tactical', 'Ability', 15, 1, 12, 'Instant · 5s', 'Forgotten Fragment of Caprice', 30899, 'Castrum Lacus Litore, Bozjan Duels & Cluster Exchange', 'Copies the lost techniques equipped by a targeted ally (cannot be executed while in combat).'),
  la('lost_perception', 'Lost Perception', 71, 22344, 'Tactical', 'Ability', 10, 99, 4, 'Instant · 1.5s', 'Forgotten Fragment of Observation', 32162, 'Delubrum Reginae (Normal & Savage)', 'Detects traps within 15y (alerts within 36y). Usable only in Delubrum Reginae.'),
  la('lost_impetus', 'Lost Impetus', 95, 23918, 'Tactical', 'Ability', 22, 50, 10, 'Instant · 30s', 'Forgotten Fragment of Inspiration', 33776, 'Zadnor Zone 3 mobs & Critical Engagements', 'Dashes 10y forward and grants Lost Swift to party (Breathtaker: +15% evasion; Watcher: 25% Rapid Recast).'),

  // 6. Detrimental (7 actions)
  la('lost_paralyze_iii', 'Lost Paralyze III', 1, 20701, 'Detrimental', 'Spell', 5, 99, 3, '2.5s · 2.5s', 'Forgotten Fragment of Ingenuity', 30887, 'Bozjan Southern Front Zone 1–2 Skirmishes & Cluster Exchange', 'Afflicts target and all nearby enemies with Paralysis for 60s.'),
  la('lost_banish_iii', 'Lost Banish III', 2, 20702, 'Detrimental', 'Spell', 5, 99, 3, '2.5s · 2.5s', 'Forgotten Fragment of Ingenuity', 30887, 'Bozjan Southern Front Zone 1–2 Skirmishes & Cluster Exchange', 'Deals AoE unaspected magic damage (200 potency) and increases damage undead enemies take by 25% for 60s.'),
  la('lost_dispel', 'Lost Dispel', 4, 20704, 'Detrimental', 'Spell', 5, 15, 3, '2.5s · 2.5s', 'Forgotten Fragment of Ingenuity', 30887, 'Bozjan Southern Front Zone 1–2 Skirmishes & Cluster Exchange', 'Removes one beneficial status from target. Cancels auto-attack upon execution.'),
  la('lost_rend_armor', 'Lost Rend Armor', 80, 22353, 'Detrimental', 'Ability', 15, 15, 8, 'Instant · 60s', 'Forgotten Fragment of Contention', 32831, 'Delubrum Reginae (Normal & Savage)', "Delivers a 100-potency jumping attack and increases target's damage taken by 10% for 30s."),
  la('lost_seraph_strike', 'Lost Seraph Strike', 81, 22354, 'Detrimental', 'Ability', 15, 'Unlimited', 8, 'Instant · 60s', 'Forgotten Fragment of Divinity', 32834, 'Delubrum Reginae (Normal & Savage)', "Deals 500-potency AoE damage, cuts target accuracy by 10%, and grants Cleric Stance (+60% dmg, -60% healing) for 15s."),
  la('lost_burst', 'Lost Burst', 86, 23909, 'Detrimental', 'Spell', 16, 99, 5, 'Instant · 2.5s', 'Forgotten Fragment of Rage', 33769, 'Zadnor Zone 1–3 Rank II–V mobs', 'Deals 300-potency AoE lightning damage, interrupts, and increases damage taken by Magical Aversion foes by 10%.'),
  la('lost_rampage', 'Lost Rampage', 87, 23910, 'Detrimental', 'Weaponskill', 16, 99, 5, 'Instant · 2.5s', 'Forgotten Fragment of Ferocity', 33770, 'Zadnor Zone 1–3 Rank II–V mobs', 'Deals 300-potency AoE physical damage, interrupts, and increases damage taken by Physical Aversion foes by 10%.'),

  // 7. Item-Related (46 actions)
  la('dynamis_dice', 'Dynamis Dice', 34, 20734, 'Item-Related', 'Consumable', 15, 'Consumable', 11, 'Item · 180s', 'Forgotten Fragment of Caprice', 30899, 'Castrum Lacus Litore, Bozjan Duels & Cluster Exchange', 'Spins the wheel of fate for a random buff/debuff effect while in combat.'),
  la('resistance_phoenix', 'Resistance Phoenix', 35, 20735, 'Item-Related', 'Consumable', 2, 'Consumable', 4, 'Item · Persistent', 'Forgotten Fragment of Preparation', 30885, 'Bozjan Southern Front Skirmishes & Cluster Exchange', 'Resurrects target to a weakened state.'),
  la('resistance_reraiser', 'Resistance Reraiser', 36, 20736, 'Item-Related', 'Consumable', 5, 'Consumable', 8, 'Item · Persistent', 'Forgotten Fragment of Care', 30888, 'Bozjan Southern Front Skirmishes & Cluster Exchange', 'Grants an 70% chance of automatic revival upon KO for 180m.'),
  la('resistance_potion_kit', 'Resistance Potion Kit', 37, 20737, 'Item-Related', 'Consumable', 5, 'Consumable', 3, 'Item · 30s', 'Forgotten Fragment of Care', 30888, 'Bozjan Southern Front Skirmishes & Cluster Exchange', 'Grants Auto-potion for 600s, automatically restoring HP when falling below 50% (Breathtaker reduces end chance to 10%).'),
  la('resistance_ether_kit', 'Resistance Ether Kit', 38, 20738, 'Item-Related', 'Consumable', 5, 'Consumable', 3, 'Item · 30s', 'Forgotten Fragment of Care', 30888, 'Bozjan Southern Front Skirmishes & Cluster Exchange', 'Grants Auto-ether for 600s, automatically restoring MP when falling below 20% (Breathtaker reduces end chance to 10%).'),
  la('resistance_medikit', 'Resistance Medikit', 39, 20739, 'Item-Related', 'Consumable', 8, 'Consumable', 3, 'Item · 45s', 'Forgotten Fragment of Compassion', 30893, 'Bozjan Southern Front Rank II–V mobs, Skirmishes & Castrum Lacus Litore', 'Cleanses a single detrimental effect or places a 30m protective status-ailment barrier on self.'),
  la('resistance_potion', 'Resistance Potion', 40, 20740, 'Item-Related', 'Consumable', 2, 'Consumable', 1, 'Item · 40s', 'Forgotten Fragment of Preparation', 30885, 'Bozjan Southern Front Skirmishes & Cluster Exchange', 'Gradually restores HP (Cure Potency: 1,600) for 40s. Shares recast with Dynamis Dice and Resistance Elixir.'),
  la('essence_aetherweaver', 'Essence of the Aetherweaver', 41, 20741, 'Item-Related', 'Essence', 2, 'Consumable', 4, 'Item · Persistent', 'Forgotten Fragment of Skill', 30886, 'Bozjan Southern Front Rank I–III mobs & Cluster Exchange', 'Increases damage dealt by 80%. Incompatible with other Essence or Deep Essence actions.'),
  la('essence_martialist', 'Essence of the Martialist', 42, 20742, 'Item-Related', 'Essence', 2, 'Consumable', 4, 'Item · Persistent', 'Forgotten Fragment of Skill', 30886, 'Bozjan Southern Front Rank I–III mobs & Cluster Exchange', 'Increases damage dealt by 60%. Incompatible with other Essence or Deep Essence actions.'),
  la('essence_savior', 'Essence of the Savior', 43, 20743, 'Item-Related', 'Essence', 2, 'Consumable', 4, 'Item · Persistent', 'Forgotten Fragment of Skill', 30886, 'Bozjan Southern Front Rank I–III mobs & Cluster Exchange', 'Increases healing potency by 60%. Incompatible with other Essence or Deep Essence actions.'),
  la('essence_veteran', 'Essence of the Veteran', 44, 20744, 'Item-Related', 'Essence', 2, 'Consumable', 4, 'Item · Persistent', 'Forgotten Fragment of Skill', 30886, 'Bozjan Southern Front Rank I–III mobs & Cluster Exchange', 'Increases physical defense by 150%, magic defense by 45%, and maximum HP by 60%. Incompatible with other Essence actions.'),
  la('essence_platebearer', 'Essence of the Platebearer', 45, 20745, 'Item-Related', 'Essence', 2, 'Consumable', 4, 'Item · Persistent', 'Forgotten Fragment of Skill', 30886, 'Bozjan Southern Front Rank I–III mobs & Cluster Exchange', 'Increases defense by 80% and maximum HP by 45%. Incompatible with other Essence or Deep Essence actions.'),
  la('essence_guardian', 'Essence of the Guardian', 46, 20746, 'Item-Related', 'Essence', 5, 'Consumable', 6, 'Item · Persistent', 'Forgotten Fragment of Awakening', 30889, 'Bozjan Southern Front Rank II–IV mobs & Skirmishes', 'Increases defense by 30% and maximum HP by 10%. Enhances Lost Reflect duration to 30s.'),
  la('essence_ordained', 'Essence of the Ordained', 47, 20747, 'Item-Related', 'Essence', 5, 'Consumable', 6, 'Item · Persistent', 'Forgotten Fragment of Awakening', 30889, 'Bozjan Southern Front Rank II–IV mobs & Skirmishes', 'Increases damage dealt by 20%, healing potency by 25%, and maximum MP by 50%. Enhances Lost Death & Lost Chainspell.'),
  la('essence_skirmisher', 'Essence of the Skirmisher', 48, 20748, 'Item-Related', 'Essence', 5, 'Consumable', 6, 'Item · Persistent', 'Forgotten Fragment of Awakening', 30889, 'Bozjan Southern Front Rank II–IV mobs & Skirmishes', 'Increases damage dealt by 20% and critical hit rate by 15%.'),
  la('essence_watcher', 'Essence of the Watcher', 49, 20749, 'Item-Related', 'Essence', 5, 'Consumable', 6, 'Item · Persistent', 'Forgotten Fragment of Awakening', 30889, 'Bozjan Southern Front Rank II–IV mobs & Skirmishes', 'Reduces maximum HP by 5% while increasing evasion by 40%. Enhances Lost Swift, Lost Impetus & Lost Chainspell.'),
  la('essence_profane', 'Essence of the Profane', 50, 20750, 'Item-Related', 'Essence', 5, 'Consumable', 6, 'Item · Persistent', 'Forgotten Fragment of Awakening', 30889, 'Bozjan Southern Front Rank II–IV mobs & Skirmishes', 'Reduces healing potency by 70% while increasing damage dealt by 100%.'),
  la('essence_irregular', 'Essence of the Irregular', 51, 20751, 'Item-Related', 'Essence', 5, 'Consumable', 6, 'Item · Persistent', 'Forgotten Fragment of Awakening', 30889, 'Bozjan Southern Front Rank II–IV mobs & Skirmishes', 'Increases damage dealt by 90% and damage taken by 200% while reducing max HP by 30%. Enhances Lost Font of Power.'),
  la('essence_breathtaker', 'Essence of the Breathtaker', 52, 20752, 'Item-Related', 'Essence', 5, 'Consumable', 6, 'Item · Persistent', 'Forgotten Fragment of Awakening', 30889, 'Bozjan Southern Front Rank II–IV mobs & Skirmishes', 'Increases poison resistance, movement/mount speed, and evasion by 10%. Enhances Potion/Ether Kits, Full Cure, Swift & Impetus.'),
  la('essence_bloodsucker', 'Essence of the Bloodsucker', 53, 20753, 'Item-Related', 'Essence', 11, 'Consumable', 6, 'Item · Persistent', 'Forgotten Fragment of Superstition', 30894, 'Bozjan Southern Front Zone 3 mobs & Castrum Lacus Litore', 'Increases damage dealt by 40% and absorbs a portion of damage dealt as HP.'),
  la('essence_beast', 'Essence of the Beast', 54, 20754, 'Item-Related', 'Essence', 11, 'Consumable', 6, 'Item · Persistent', 'Forgotten Fragment of Superstition', 30894, 'Bozjan Southern Front Zone 3 mobs & Castrum Lacus Litore', 'Increases defense by 50%, max HP by 45%, and absorbs HP from damage dealt. Enhances Lost Assassination.'),
  la('essence_templar', 'Essence of the Templar', 55, 20755, 'Item-Related', 'Essence', 11, 'Consumable', 6, 'Item · Persistent', 'Forgotten Fragment of Superstition', 30894, 'Bozjan Southern Front Zone 3 mobs & Castrum Lacus Litore', 'Increases defense by 50%, max HP by 45%, and damage dealt by 60%.'),
  la('deep_essence_aetherweaver', 'Deep Essence of the Aetherweaver', 56, 20756, 'Item-Related', 'Deep Essence', 11, 'Consumable', 6, 'Item · Persistent', 'Forgotten Fragment of Mastery', 30895, 'Castrum Lacus Litore, Bozjan Star Mobs & Delubrum Reginae', 'Increases damage dealt by 96%. Incompatible with other Essence actions.'),
  la('deep_essence_martialist', 'Deep Essence of the Martialist', 57, 20757, 'Item-Related', 'Deep Essence', 11, 'Consumable', 6, 'Item · Persistent', 'Forgotten Fragment of Mastery', 30895, 'Castrum Lacus Litore, Bozjan Star Mobs & Delubrum Reginae', 'Increases damage dealt by 72%. Incompatible with other Essence actions.'),
  la('deep_essence_savior', 'Deep Essence of the Savior', 58, 20758, 'Item-Related', 'Deep Essence', 11, 'Consumable', 6, 'Item · Persistent', 'Forgotten Fragment of Mastery', 30895, 'Castrum Lacus Litore, Bozjan Star Mobs & Delubrum Reginae', 'Increases healing potency by 72%. Incompatible with other Essence actions.'),
  la('deep_essence_veteran', 'Deep Essence of the Veteran', 59, 20759, 'Item-Related', 'Deep Essence', 11, 'Consumable', 6, 'Item · Persistent', 'Forgotten Fragment of Mastery', 30895, 'Castrum Lacus Litore, Bozjan Star Mobs & Delubrum Reginae', 'Increases physical defense by 180%, magic defense by 54%, and max HP by 72%.'),
  la('deep_essence_platebearer', 'Deep Essence of the Platebearer', 60, 20760, 'Item-Related', 'Deep Essence', 11, 'Consumable', 6, 'Item · Persistent', 'Forgotten Fragment of Mastery', 30895, 'Castrum Lacus Litore, Bozjan Star Mobs & Delubrum Reginae', 'Increases defense by 96% and maximum HP by 54%.'),
  la('deep_essence_guardian', 'Deep Essence of the Guardian', 61, 20761, 'Item-Related', 'Deep Essence', 13, 'Consumable', 10, 'Item · Persistent', 'Forgotten Fragment of Becoming', 30897, 'Castrum Lacus Litore & Bozjan Southern Front Star Mobs', 'Increases defense by 36% and max HP by 12%. Enhances Lost Reflect duration to 30s.'),
  la('deep_essence_ordained', 'Deep Essence of the Ordained', 62, 20762, 'Item-Related', 'Deep Essence', 13, 'Consumable', 10, 'Item · Persistent', 'Forgotten Fragment of Becoming', 30897, 'Castrum Lacus Litore & Bozjan Southern Front Star Mobs', 'Increases damage dealt by 24%, healing potency by 30%, and max MP by 60%. Enhances Lost Death & Chainspell.'),
  la('deep_essence_skirmisher', 'Deep Essence of the Skirmisher', 63, 20763, 'Item-Related', 'Deep Essence', 13, 'Consumable', 10, 'Item · Persistent', 'Forgotten Fragment of Becoming', 30897, 'Castrum Lacus Litore & Bozjan Southern Front Star Mobs', 'Increases damage dealt by 24% and critical hit rate by 18%.'),
  la('deep_essence_watcher', 'Deep Essence of the Watcher', 64, 20764, 'Item-Related', 'Deep Essence', 13, 'Consumable', 10, 'Item · Persistent', 'Forgotten Fragment of Becoming', 30897, 'Castrum Lacus Litore & Bozjan Southern Front Star Mobs', 'Reduces max HP by 3% while increasing evasion by 48%. Enhances Lost Swift, Impetus & Chainspell.'),
  la('deep_essence_profane', 'Deep Essence of the Profane', 65, 20765, 'Item-Related', 'Deep Essence', 13, 'Consumable', 10, 'Item · Persistent', 'Forgotten Fragment of Becoming', 30897, 'Castrum Lacus Litore & Bozjan Southern Front Star Mobs', 'Reduces healing potency by 70% while increasing damage dealt by 120%.'),
  la('deep_essence_irregular', 'Deep Essence of the Irregular', 66, 20766, 'Item-Related', 'Deep Essence', 13, 'Consumable', 10, 'Item · Persistent', 'Forgotten Fragment of Becoming', 30897, 'Castrum Lacus Litore & Bozjan Southern Front Star Mobs', 'Increases damage dealt by 108% and damage taken by 200% while reducing max HP by 30%. Enhances Lost Font of Power.'),
  la('deep_essence_breathtaker', 'Deep Essence of the Breathtaker', 67, 20767, 'Item-Related', 'Deep Essence', 13, 'Consumable', 10, 'Item · Persistent', 'Forgotten Fragment of Becoming', 30897, 'Castrum Lacus Litore & Bozjan Southern Front Star Mobs', 'Increases poison resistance, movement/mount speed, and evasion by 20%. Enhances Kits, Full Cure, Swift & Impetus.'),
  la('deep_essence_bloodsucker', 'Deep Essence of the Bloodsucker', 68, 20768, 'Item-Related', 'Deep Essence', 14, 'Consumable', 10, 'Item · Persistent', 'Forgotten Fragment of Transcendence', 30898, 'Castrum Lacus Litore, Bozjan Star Mobs & Delubrum Reginae', 'Increases damage dealt by 48% and absorbs a portion of damage dealt as HP.'),
  la('deep_essence_beast', 'Deep Essence of the Beast', 69, 20769, 'Item-Related', 'Deep Essence', 14, 'Consumable', 10, 'Item · Persistent', 'Forgotten Fragment of Transcendence', 30898, 'Castrum Lacus Litore, Bozjan Star Mobs & Delubrum Reginae', 'Increases defense by 60%, max HP by 54%, and absorbs HP from damage dealt. Enhances Lost Assassination.'),
  la('deep_essence_templar', 'Deep Essence of the Templar', 70, 20770, 'Item-Related', 'Deep Essence', 14, 'Consumable', 10, 'Item · Persistent', 'Forgotten Fragment of Transcendence', 30898, 'Castrum Lacus Litore, Bozjan Star Mobs & Delubrum Reginae', 'Increases defense by 60%, max HP by 54%, and damage dealt by 72%.'),
  la('pure_essence_gambler', 'Pure Essence of the Gambler', 73, 22346, 'Item-Related', 'Pure Essence', 13, 'Consumable', 12, 'Item · Persistent', 'Forgotten Fragment of Deception', 32163, 'Delubrum Reginae (Normal & Savage)', 'Delubrum Reginae only. Increases evasion by 11%, critical hit rate by 77%, and direct hit rate by 77%.'),
  la('pure_essence_elder', 'Pure Essence of the Elder', 74, 22347, 'Item-Related', 'Pure Essence', 15, 'Consumable', 12, 'Item · Persistent', 'Forgotten Fragment of Clarity', 32165, 'Delubrum Reginae (Normal & Savage) & Cluster Exchange', 'Delubrum Reginae only. Increases defense by 25%, damage dealt by 50%, and maximum HP by 100%.'),
  la('pure_essence_duelist', 'Pure Essence of the Duelist', 75, 22348, 'Item-Related', 'Pure Essence', 15, 'Consumable', 12, 'Item · Persistent', 'Forgotten Fragment of Contention', 32831, 'Delubrum Reginae (Normal & Savage)', 'Delubrum Reginae only. Increases defense by 60%, damage dealt by 60%, and maximum HP by 81%.'),
  la('pure_essence_fiendhunter', 'Pure Essence of the Fiendhunter', 76, 22349, 'Item-Related', 'Pure Essence', 15, 'Consumable', 12, 'Item · Persistent', 'Forgotten Fragment of Finesse', 32832, 'Delubrum Reginae (Normal & Savage)', 'Delubrum Reginae only. Increases defense by 60%, damage dealt by 50%, and maximum HP by 81%.'),
  la('pure_essence_indomitable', 'Pure Essence of the Indomitable', 77, 22350, 'Item-Related', 'Pure Essence', 15, 'Consumable', 12, 'Item · Persistent', 'Forgotten Fragment of Fortitude', 32833, 'Delubrum Reginae (Normal & Savage)', 'Delubrum Reginae only. Increases defense by 40%, damage dealt by 72%, and maximum HP by 50%.'),
  la('pure_essence_divine', 'Pure Essence of the Divine', 78, 22351, 'Item-Related', 'Pure Essence', 15, 'Consumable', 12, 'Item · Persistent', 'Forgotten Fragment of Divinity', 32834, 'Delubrum Reginae (Normal & Savage)', 'Delubrum Reginae only. Increases defense by 25%, damage dealt by 35%, and maximum HP by 100%.'),
  la('lodestone_bozja', 'Lodestone', 84, 23907, 'Item-Related', 'Consumable', 16, 'Consumable', 1, 'Item · 2.5s', 'Forgotten Fragment of History', 33768, 'Zadnor Zone 1–3 & Cluster Exchange', 'Instantly returns user to the starting Resistance Base of the area (out of combat).'),
  la('light_curtain', 'Light Curtain', 88, 23911, 'Item-Related', 'Consumable', 18, 'Consumable', 1, 'Item · 2.5s', 'Forgotten Fragment of Moonlight', 33771, 'Zadnor Zone 1–3 Skirmishes & Cluster Exchange', 'Grants Lost Reflect (reflects most magic attacks for 10s) to self.'),
  la(
    'resistance_elixir',
    'Resistance Elixir',
    99,
    23922,
    'Item-Related',
    'Consumable',
    25,
    'Consumable',
    4,
    'Item · 90s',
    'Forgotten Fragment of Cunning',
    33779,
    'Zadnor Critical Engagements & The Dalriada (appraises from Heroism, Revelation, or Cunning)',
    'Restores own HP and MP to maximum. Shares recast with Resistance Potion and Dynamis Dice.',
    [
      { name: 'Forgotten Fragment of Heroism', itemId: 33777 },
      { name: 'Forgotten Fragment of Revelation', itemId: 33778 },
    ]
  ),
];

export const BOZJA_MATERIALS: FieldOperationMaterialDef[] = [
  // Currencies
  {
    id: 'bz_cluster',
    name: 'Bozjan Cluster',
    group: 'currency',
    groupLabel: 'Bozjan Currency',
    source: 'Mechanical/Legion mobs & Critical Engagements in Bozja & Zadnor',
    purpose: 'Exchanged with Resistance Quartermaster for Forgotten Fragments, mounts, and emotes.',
    rarity: 'rare',
    category: 'Currency & Scrip',
    expansion: 'Shadowbringers',
    patchVersion: '5.35',
    isTradable: false,
  },
  {
    id: 'bz_silver_coin',
    name: 'Bozjan Silver Coin',
    group: 'currency',
    groupLabel: 'Bozjan Currency',
    source: 'Castrum Lacus Litore & Delubrum Reginae',
    purpose: "Purchases Bozjan Runner armor & upgrades to Bozjan Gold Coins.",
    rarity: 'rare',
    category: 'Currency & Scrip',
    expansion: 'Shadowbringers',
    patchVersion: '5.35',
    isTradable: false,
  },
  {
    id: 'bz_gold_coin',
    name: 'Bozjan Gold Coin',
    group: 'currency',
    groupLabel: 'Bozjan Currency',
    source: 'Delubrum Reginae, Castrum Lacus Litore & Silver Coin exchange',
    purpose: "Purchases Augmented Bozjan gear and Modern Aesthetics - Early to Rise.",
    rarity: 'rare',
    category: 'Currency & Scrip',
    expansion: 'Shadowbringers',
    patchVersion: '5.45',
    isTradable: false,
  },
  {
    id: 'bz_mythril_coin',
    name: 'Bozjan Mythril Coin',
    group: 'currency',
    groupLabel: 'Zadnor Currency',
    source: 'The Dalriada & Zadnor Critical Engagements',
    purpose: "Purchases Blade's gear sets or exchanges upward into Bozjan Platinum Coins.",
    rarity: 'rare',
    category: 'Currency & Scrip',
    expansion: 'Shadowbringers',
    patchVersion: '5.55',
    isTradable: false,
  },
  {
    id: 'bz_platinum_coin',
    name: 'Bozjan Platinum Coin',
    group: 'currency',
    groupLabel: 'Zadnor Currency',
    source: 'The Dalriada & Mythril Coin exchange',
    purpose: "Purchases Augmented Blade's gear and Zadnor rewards.",
    rarity: 'rare',
    category: 'Currency & Scrip',
    expansion: 'Shadowbringers',
    patchVersion: '5.55',
    isTradable: false,
  },

  // Resistance Relic Memories
  {
    id: 'bz_mem_tortured',
    name: 'Tortured Memory of the Dying',
    group: 'relic',
    groupLabel: 'Resistance Relic Memory',
    source: 'Bozja Zone 1 Skirmishes/CEs or Coerthas/Dravanian FATEs',
    purpose: '20 required per job for Recollection Resistance Weapon (i500).',
    rarity: 'relic',
    category: 'Relic Weapon Material',
    expansion: 'Shadowbringers',
    patchVersion: '5.35',
    isTradable: false,
  },
  {
    id: 'bz_mem_sorrowful',
    name: 'Sorrowful Memory of the Dying',
    group: 'relic',
    groupLabel: 'Resistance Relic Memory',
    source: 'Bozja Zone 2 Skirmishes/CEs or Sea of Clouds/Churning Mists FATEs',
    purpose: '20 required per job for Recollection Resistance Weapon (i500).',
    rarity: 'relic',
    category: 'Relic Weapon Material',
    expansion: 'Shadowbringers',
    patchVersion: '5.35',
    isTradable: false,
  },
  {
    id: 'bz_mem_harrowing',
    name: 'Harrowing Memory of the Dying',
    group: 'relic',
    groupLabel: 'Resistance Relic Memory',
    source: 'Bozja Zone 3 Skirmishes/CEs or Azys Lla FATEs',
    purpose: '20 required per job for Recollection Resistance Weapon (i500).',
    rarity: 'relic',
    category: 'Relic Weapon Material',
    expansion: 'Shadowbringers',
    patchVersion: '5.35',
    isTradable: false,
  },
  {
    id: 'bz_mem_bitter',
    name: 'Bitter Memory of the Dying',
    group: 'relic',
    groupLabel: 'Resistance Relic Memory',
    source: 'Bozjan Critical Engagements, Leveling Roulette, or Lv. 60 Dungeons',
    purpose: '6 required per job for Augmented Recollection Resistance Weapon (i500).',
    rarity: 'relic',
    category: 'Relic Weapon Material',
    expansion: 'Shadowbringers',
    patchVersion: '5.35',
    isTradable: false,
  },
  {
    id: 'bz_mem_loathsome',
    name: 'Loathsome Memory of the Dying',
    group: 'relic',
    groupLabel: 'Resistance Relic Memory',
    source: 'Castrum Lacus Litore (5x), The Dalriada, or Crystal Tower Alliance Raids',
    purpose: "15 required per job for Law's Order Resistance Weapon (i510).",
    rarity: 'relic',
    category: 'Relic Weapon Material',
    expansion: 'Shadowbringers',
    patchVersion: '5.45',
    isTradable: false,
  },
  {
    id: 'bz_timeworn_artifact',
    name: 'Timeworn Artifact',
    group: 'relic',
    groupLabel: 'Resistance Relic Material',
    source: 'Delubrum Reginae (3x per run) or Palace of the Dead',
    purpose: "15 required per job for Augmented Law's Order Resistance Weapon (i515).",
    rarity: 'relic',
    category: 'Relic Weapon Material',
    expansion: 'Shadowbringers',
    patchVersion: '5.45',
    isTradable: false,
  },
  {
    id: 'bz_mem_haunting',
    name: 'Haunting Memory of the Dying',
    group: 'relic',
    groupLabel: 'Resistance Relic Memory',
    source: 'Zadnor Zone 1–2 Skirmishes or Void Ark / Weeping City',
    purpose: "One-time 30 required for Blade's Weapon unlock chain.",
    rarity: 'relic',
    category: 'Relic Weapon Material',
    expansion: 'Shadowbringers',
    patchVersion: '5.55',
    isTradable: false,
  },
  {
    id: 'bz_mem_vexatious',
    name: 'Vexatious Memory of the Dying',
    group: 'relic',
    groupLabel: 'Resistance Relic Memory',
    source: 'Zadnor Zone 3 Skirmishes or Dun Scaith / Ivalice Raids',
    purpose: "One-time 30 required for Blade's Weapon unlock chain.",
    rarity: 'relic',
    category: 'Relic Weapon Material',
    expansion: 'Shadowbringers',
    patchVersion: '5.55',
    isTradable: false,
  },
  {
    id: 'bz_raw_emotion',
    name: 'Raw Emotion',
    group: 'relic',
    groupLabel: 'Resistance Relic Material',
    source: 'The Dalriada (3x), Delubrum Reginae (2x), Heaven-on-High, or Lv. 70 Dungeons',
    purpose: "15 required per job for final Blade's Resistance Weapon (i535).",
    rarity: 'relic',
    category: 'Relic Weapon Material',
    expansion: 'Shadowbringers',
    patchVersion: '5.55',
    isTradable: false,
  },

  // Forgotten Fragments (all 36 official fragments)
  ...[
    ['Forgotten Fragment of Caution', 'Lost Protect, Lost Shell, Lost Cure, Lost Cure III, Lost Stealth, Lost Manawall, Lost Incense'],
    ['Forgotten Fragment of Preparation', 'Resistance Phoenix, Resistance Potion'],
    ['Forgotten Fragment of Skill', 'Base Combat & Support Essences (Aetherweaver, Martialist, Savior, Veteran, Platebearer)'],
    ['Forgotten Fragment of Ingenuity', 'Lost Paralyze III, Lost Banish III, Lost Dispel, Lost Spellforge, Lost Steelsting, Lost Swift'],
    ['Forgotten Fragment of Care', 'Resistance Reraiser, Resistance Potion Kit, Resistance Ether Kit'],
    ['Forgotten Fragment of Awakening', 'Special Essences (Guardian, Ordained, Skirmisher, Watcher, Profane, Irregular, Breathtaker)'],
    ['Forgotten Fragment of Support', 'Lost Reflect, Lost Stoneskin, Lost Bravery'],
    ['Forgotten Fragment of Violence', 'Lost Slash, Lost Death, Lost Focus'],
    ['Forgotten Fragment of Resolve', 'All 6 Banners (Noble Ends, Honored Sacrifice, Tireless Conviction, Firm Resolve, Solemn Clarity, Honed Acuity)'],
    ['Forgotten Fragment of Compassion', 'Lost Cure II, Lost Cure IV, Lost Arise, Resistance Medikit'],
    ['Forgotten Fragment of Superstition', 'Essence of the Bloodsucker, Beast, Templar'],
    ['Forgotten Fragment of Mastery', 'Deep Essences (Aetherweaver, Martialist, Savior, Veteran, Platebearer)'],
    ['Forgotten Fragment of Sagacity', 'Lost Font of Magic, Lost Font of Skill, Lost Font of Power'],
    ['Forgotten Fragment of Becoming', 'Deep Essences (Guardian, Ordained, Skirmisher, Watcher, Profane, Irregular, Breathtaker)'],
    ['Forgotten Fragment of Transcendence', 'Deep Essence of the Bloodsucker, Beast, Templar'],
    ['Forgotten Fragment of Caprice', 'Lost Fair Trade, Mimic, Dynamis Dice'],
    ['Forgotten Fragment of Observation', 'Lost Perception'],
    ['Forgotten Fragment of Deception', 'Pure Essence of the Gambler'],
    ['Forgotten Fragment of Loss', 'Lost Sacrifice'],
    ['Forgotten Fragment of Clarity', 'Pure Essence of the Elder & Lost Flare Star'],
    ['Forgotten Fragment of Contention', 'Pure Essence of the Duelist & Lost Rend Armor'],
    ['Forgotten Fragment of Finesse', 'Pure Essence of the Fiendhunter & Lost Dervish'],
    ['Forgotten Fragment of Fortitude', 'Pure Essence of the Indomitable & Lost Aethershield'],
    ['Forgotten Fragment of Divinity', 'Pure Essence of the Divine & Lost Seraph Strike'],
    ['Forgotten Fragment of History', 'Lodestone (Return to Resistance Base)'],
    ['Forgotten Fragment of Rage', 'Lost Stoneskin II & Lost Burst'],
    ['Forgotten Fragment of Ferocity', 'Lost Stoneskin II & Lost Rampage'],
    ['Forgotten Fragment of Moonlight', 'Light Curtain'],
    ['Forgotten Fragment of Hope', 'Lost Reraise'],
    ['Forgotten Fragment of Artistry', 'Lost Chainspell & Lost Assassination'],
    ['Forgotten Fragment of Desperation', 'Lost Protect II & Lost Shell II'],
    ['Forgotten Fragment of Tenacity', 'Lost Bubble'],
    ['Forgotten Fragment of Inspiration', 'Lost Impetus'],
    ['Forgotten Fragment of Heroism', 'Lost Excellence & Resistance Elixir (rare)'],
    ['Forgotten Fragment of Revelation', 'Lost Full Cure & Resistance Elixir (rare)'],
    ['Forgotten Fragment of Cunning', 'Lost Blood Rage & Resistance Elixir'],
  ].map(([name, purpose], idx) => ({
    id: `bz_frag_${idx}`,
    name,
    group: 'fragment' as const,
    groupLabel: 'Forgotten Fragment',
    source: 'Bozja / Zadnor Enemy Drops, Critical Engagements & Cluster Vendor',
    purpose: `Appraises at Resistance Appraiser into: ${purpose}.`,
    rarity: 'uncommon' as ItemRarity,
    category: 'Relic Weapon Material' as ItemCategory,
    expansion: 'Shadowbringers' as ExpansionName,
    patchVersion: '5.35–5.55',
    isTradable: true,
  })),
];

// ---------------------------------------------------------------------------
// 3. THE FORBIDDEN LAND, EUREKA (STORMBLOOD 4.25–4.55)
// ---------------------------------------------------------------------------

export const EUREKA_MAX_ELEMENTAL_LEVEL = 60;
export const EUREKA_MAX_MAGICITE_SLOTS = 7;

export const EUREKA_MILESTONES: FieldOperationMilestone[] = [
  {
    id: 'eu_anemos_pagos',
    title: 'Anemos & Pagos Story Cleared',
    subtitle: 'Elemental Level 35+ · Magicite Board 5/7',
    detail: 'Completed the Anemos & Pagos expeditions and unlocked the Crystal Forge.',
  },
  {
    id: 'eu_logos_manipulator',
    title: 'Logos Manipulator Unlocked (56/56)',
    subtitle: 'Eureka Pyros · Elemental Level 50',
    detail: 'Unlocked all 6 Logos Holster slots and registered all 56 Logos Actions.',
  },
  {
    id: 'eu_baldesion_arsenal',
    title: 'The Baldesion Arsenal Cleared',
    subtitle: '56-Player Hydatos Raid · Demi-Ozma',
    detail: 'Defeated Proto Ozma inside The Baldesion Arsenal in Eureka Hydatos.',
  },
  {
    id: 'eu_elemental_plus2',
    title: 'Elemental Armor +2 Forged',
    subtitle: 'Hydatos Expedition Artisan',
    detail: 'Augmented Elemental Armor to +2 (grants Elemental Bonus inside Eureka).',
  },
];

// Complete, verified catalog of ALL 56 Logos Actions in Eureka Pyros & Hydatos
export const EUREKA_LOGOS_ACTIONS: LogosActionDef[] = [
  {
    id: 'logos_01',
    number: 1,
    name: 'Wisdom of the Aetherweaver',
    category: 'Wisdom',
    roles: 'Healer · Magical DPS',
    uses: 3,
    castRecast: 'Instant · 10s',
    effect: 'Increases magic damage dealt by 60%. Incompatible with other Wisdom actions.',
    recipes: [{ mnemes: ['Wisdom of the Aetherweaver'], logogramTypes: ['Conceptual Logogram'] }],
    primaryLogograms: ['Conceptual Logogram'],
    dropSource: 'Appraised directly from Conceptual Logograms',
  },
  {
    id: 'logos_02',
    number: 2,
    name: 'Wisdom of the Martialist',
    category: 'Wisdom',
    roles: 'Melee · Physical Ranged',
    uses: 3,
    castRecast: 'Instant · 10s',
    effect: 'Increases physical damage dealt by 40%. Incompatible with other Wisdom actions.',
    recipes: [{ mnemes: ['Wisdom of the Martialist'], logogramTypes: ['Conceptual Logogram'] }],
    primaryLogograms: ['Conceptual Logogram'],
    dropSource: 'Appraised directly from Conceptual Logograms',
  },
  {
    id: 'logos_03',
    number: 3,
    name: 'Wisdom of the Platebearer',
    category: 'Wisdom',
    roles: 'All Roles (Enables Tanking)',
    uses: 3,
    castRecast: 'Instant · 10s',
    effect: 'Reduces damage taken by 80% and increases maximum HP by 50% (physical damage dealt -30%).',
    recipes: [{ mnemes: ['Wisdom of the Platebearer'], logogramTypes: ['Conceptual Logogram'] }],
    primaryLogograms: ['Conceptual Logogram'],
    dropSource: 'Appraised directly from Conceptual Logograms',
  },
  {
    id: 'logos_04',
    number: 4,
    name: 'Cure L',
    category: 'Restorative',
    roles: 'All Roles',
    uses: 99,
    castRecast: '2.0s · 2.5s',
    effect: 'Restores target’s HP with a cure potency of 300.',
    recipes: [{ mnemes: ['Cure L'], logogramTypes: ['Conceptual Logogram'] }],
    primaryLogograms: ['Conceptual Logogram'],
    dropSource: 'Appraised directly from Conceptual Logograms',
  },
  {
    id: 'logos_05',
    number: 5,
    name: 'Paralyze L',
    category: 'Tactical',
    roles: 'Healer · Magical DPS',
    uses: 99,
    castRecast: '2.5s · 2.5s',
    effect: 'Afflicts target with Paralysis for 60s.',
    recipes: [{ mnemes: ['Paralyze L'], logogramTypes: ['Conceptual Logogram'] }],
    primaryLogograms: ['Conceptual Logogram'],
    dropSource: 'Appraised directly from Conceptual Logograms',
  },
  {
    id: 'logos_06',
    number: 6,
    name: 'Backstep L',
    category: 'Tactical',
    roles: 'All Roles',
    uses: 99,
    castRecast: 'Instant · 15s',
    effect: 'Quickly jumps 15 yalms backward.',
    recipes: [{ mnemes: ['Backstep L'], logogramTypes: ['Conceptual Logogram'] }],
    primaryLogograms: ['Conceptual Logogram'],
    dropSource: 'Appraised directly from Conceptual Logograms',
  },
  {
    id: 'logos_07',
    number: 7,
    name: 'Incense L',
    category: 'Defensive',
    roles: 'Tank · All Roles',
    uses: 99,
    castRecast: 'Instant · 30s',
    effect: 'Generates heavy enmity toward nearby enemies.',
    recipes: [{ mnemes: ['Incense L'], logogramTypes: ['Conceptual Logogram'] }],
    primaryLogograms: ['Conceptual Logogram'],
    dropSource: 'Appraised directly from Conceptual Logograms',
  },
  {
    id: 'logos_08',
    number: 8,
    name: 'Protect L',
    category: 'Defensive',
    roles: 'All Roles',
    uses: 99,
    castRecast: '2.5s · 2.5s',
    effect: 'Reduces physical damage taken by target and nearby party members by 30% for 30m.',
    recipes: [{ mnemes: ['Protect L'], logogramTypes: ['Fundamental Logogram'] }],
    primaryLogograms: ['Fundamental Logogram'],
    dropSource: 'Appraised directly from Fundamental Logograms',
  },
  {
    id: 'logos_09',
    number: 9,
    name: 'Esuna L',
    category: 'Restorative',
    roles: 'All Roles',
    uses: 99,
    castRecast: '1.0s · 2.5s',
    effect: 'Removes a single detrimental status effect from target.',
    recipes: [{ mnemes: ['Esuna L'], logogramTypes: ['Fundamental Logogram'] }],
    primaryLogograms: ['Fundamental Logogram'],
    dropSource: 'Appraised directly from Fundamental Logograms',
  },
  {
    id: 'logos_10',
    number: 10,
    name: 'Raise L',
    category: 'Restorative',
    roles: 'All Roles',
    uses: 10,
    castRecast: '8.0s · 2.5s',
    effect: 'Resurrects target in a weakened state.',
    recipes: [{ mnemes: ['Raise L'], logogramTypes: ['Fundamental Logogram'] }],
    primaryLogograms: ['Fundamental Logogram'],
    dropSource: 'Appraised directly from Fundamental Logograms',
  },
  {
    id: 'logos_11',
    number: 11,
    name: 'Feint L',
    category: 'Tactical',
    roles: 'Tank · Melee · Phys Ranged',
    uses: 99,
    castRecast: 'Instant · 30s',
    effect: 'Lowers target’s strength and dexterity by 10% for 10s.',
    recipes: [{ mnemes: ['Feint L'], logogramTypes: ['Fundamental Logogram'] }],
    primaryLogograms: ['Fundamental Logogram'],
    dropSource: 'Appraised directly from Fundamental Logograms',
  },
  {
    id: 'logos_12',
    number: 12,
    name: 'Tranquilizer L',
    category: 'Tactical',
    roles: 'Physical Ranged · Tank',
    uses: 99,
    castRecast: 'Instant · 30s',
    effect: 'Stuns target for 3s.',
    recipes: [{ mnemes: ['Tranquilizer L'], logogramTypes: ['Fundamental Logogram'] }],
    primaryLogograms: ['Fundamental Logogram'],
    dropSource: 'Appraised directly from Fundamental Logograms',
  },
  {
    id: 'logos_13',
    number: 13,
    name: 'Wisdom of the Ordained',
    category: 'Wisdom',
    roles: 'Healer · Magical DPS',
    uses: 3,
    castRecast: 'Instant · 10s',
    effect: 'Increases healing magic potency by 35% and maximum MP by 50%.',
    recipes: [{ mnemes: ['Wisdom of the Ordained'], logogramTypes: ['Curative Logogram'] }],
    primaryLogograms: ['Curative Logogram'],
    dropSource: 'Appraised from Curative Logograms (Pyros FATEs & Silver Bunny Coffers)',
  },
  {
    id: 'logos_14',
    number: 14,
    name: 'Cure L II',
    category: 'Restorative',
    roles: 'All Roles',
    uses: 20,
    castRecast: '2.0s · 2.5s',
    effect: 'Restores HP of target and all nearby party members (400 potency).',
    recipes: [
      { mnemes: ['Cure L II'], logogramTypes: ['Curative Logogram'] },
      { mnemes: ['Cure L', 'Cure L', 'Cure L'], logogramTypes: ['Conceptual Logogram'] },
    ],
    primaryLogograms: ['Curative Logogram', 'Conceptual Logogram'],
    dropSource: 'Curative Logograms or 3× Cure L synthesis',
  },
  {
    id: 'logos_15',
    number: 15,
    name: 'Spirit Dart L',
    category: 'Offensive',
    roles: 'All Roles',
    uses: 99,
    castRecast: 'Instant · 15s',
    effect: 'Deals 100 potency damage and applies 8% increased damage taken debuff for 60s.',
    recipes: [{ mnemes: ['Spirit Dart L'], logogramTypes: ['Inimical Logogram'] }],
    primaryLogograms: ['Inimical Logogram'],
    dropSource: 'Appraised from Inimical Logograms (Pyros FATEs & Hydatos)',
  },
  {
    id: 'logos_16',
    number: 16,
    name: 'Dispel L',
    category: 'Tactical',
    roles: 'All Roles',
    uses: 99,
    castRecast: '1.5s · 2.5s',
    effect: 'Removes one beneficial status effect from target enemy.',
    recipes: [
      { mnemes: ['Dispel L'], logogramTypes: ['Inimical Logogram'] },
      { mnemes: ['Esuna L', 'Paralyze L', 'Tranquilizer L'], logogramTypes: ['Fundamental Logogram', 'Conceptual Logogram'] },
    ],
    primaryLogograms: ['Inimical Logogram', 'Fundamental Logogram'],
    dropSource: 'Inimical Logograms or Esuna L + Paralyze L + Tranquilizer L',
  },
  {
    id: 'logos_17',
    number: 17,
    name: 'Shell L',
    category: 'Defensive',
    roles: 'All Roles',
    uses: 99,
    castRecast: '2.5s · 2.5s',
    effect: 'Reduces magic damage taken by target and nearby party members by 30% for 30m.',
    recipes: [
      { mnemes: ['Shell L'], logogramTypes: ['Mitigative Logogram'] },
      { mnemes: ['Protect L', 'Esuna L'], logogramTypes: ['Fundamental Logogram'] },
    ],
    primaryLogograms: ['Mitigative Logogram', 'Fundamental Logogram'],
    dropSource: 'Mitigative Logograms (Fire Sprites) or Protect L + Esuna L',
  },
  {
    id: 'logos_18',
    number: 18,
    name: 'Stoneskin L',
    category: 'Defensive',
    roles: 'All Roles',
    uses: 20,
    castRecast: '2.5s · 2.5s',
    effect: 'Creates a barrier around target absorbing damage equal to 10% of max HP for 30m.',
    recipes: [
      { mnemes: ['Stoneskin L'], logogramTypes: ['Mitigative Logogram'] },
      { mnemes: ['Shell L', 'Protect L'], logogramTypes: ['Mitigative Logogram', 'Fundamental Logogram'] },
    ],
    primaryLogograms: ['Mitigative Logogram', 'Fundamental Logogram'],
    dropSource: 'Mitigative Logograms or Shell L + Protect L',
  },
  {
    id: 'logos_19',
    number: 19,
    name: 'Wisdom of the Guardian',
    category: 'Wisdom',
    roles: 'All Roles',
    uses: 3,
    castRecast: 'Instant · 10s',
    effect: 'Reduces damage taken by 45% and increases maximum HP by 10%.',
    recipes: [
      { mnemes: ['Wisdom of the Guardian'], logogramTypes: ['Protective Logogram'] },
      { mnemes: ['Wisdom of the Platebearer', 'Protect L', 'Shell L'], logogramTypes: ['Conceptual Logogram', 'Fundamental Logogram', 'Mitigative Logogram'] },
    ],
    primaryLogograms: ['Protective Logogram', 'Conceptual Logogram'],
    dropSource: 'Protective Logograms (Pyros FATEs & Gold Bunny Coffers)',
  },
  {
    id: 'logos_20',
    number: 20,
    name: 'Spirit of the Remembered',
    category: 'Restorative',
    roles: 'All Roles (BA Essential)',
    uses: 3,
    castRecast: 'Instant · 10s',
    effect: 'Grants a 70% chance of automatic revival on KO plus +10% max HP & accuracy.',
    recipes: [
      { mnemes: ['Spirit of the Remembered'], logogramTypes: ['Protective Logogram'] },
      { mnemes: ['Raise L', 'Raise L', 'Raise L'], logogramTypes: ['Fundamental Logogram'] },
    ],
    primaryLogograms: ['Protective Logogram', 'Fundamental Logogram'],
    dropSource: 'Protective Logograms or 3× Raise L synthesis',
  },
  {
    id: 'logos_21',
    number: 21,
    name: 'Featherfoot L',
    category: 'Defensive',
    roles: 'All Roles',
    uses: 99,
    castRecast: 'Instant · 60s',
    effect: 'Increases evasion by 30% for 15s.',
    recipes: [{ mnemes: ['Featherfoot L'], logogramTypes: ['Tactical Logogram'] }],
    primaryLogograms: ['Tactical Logogram'],
    dropSource: 'Tactical Logograms (Heat-warped & Moisture-warped Lockboxes)',
  },
  {
    id: 'logos_22',
    number: 22,
    name: 'Stealth L',
    category: 'Tactical',
    roles: 'All Roles',
    uses: 99,
    castRecast: 'Instant · 2.5s',
    effect: 'Hides user from enemies by sight (movement speed reduced; essential for Bunny/NM runs).',
    recipes: [{ mnemes: ['Stealth L'], logogramTypes: ['Tactical Logogram'] }],
    primaryLogograms: ['Tactical Logogram'],
    dropSource: 'Tactical Logograms (Heat-warped & Moisture-warped Lockboxes)',
  },
  {
    id: 'logos_23',
    number: 23,
    name: 'Wisdom of the Skirmisher',
    category: 'Wisdom',
    roles: 'Melee · Physical Ranged',
    uses: 3,
    castRecast: 'Instant · 10s',
    effect: 'Increases physical damage dealt by 20% and critical hit rate by 40%.',
    recipes: [
      { mnemes: ['Wisdom of the Skirmisher'], logogramTypes: ['Offensive Logogram'] },
      { mnemes: ['Wisdom of the Martialist', 'Feint L', 'Tranquilizer L'], logogramTypes: ['Conceptual Logogram', 'Fundamental Logogram'] },
    ],
    primaryLogograms: ['Offensive Logogram', 'Conceptual Logogram'],
    dropSource: 'Offensive Logograms (Gold Bunny Coffers)',
  },
  {
    id: 'logos_24',
    number: 24,
    name: 'Bloodbath L',
    category: 'Restorative',
    roles: 'Tank · Melee · Phys Ranged',
    uses: 20,
    castRecast: 'Instant · 90s',
    effect: 'Converts 50% of physical damage dealt into HP for 20s.',
    recipes: [
      { mnemes: ['Bloodbath L'], logogramTypes: ['Offensive Logogram'] },
      { mnemes: ['Wisdom of the Martialist', 'Cure L'], logogramTypes: ['Conceptual Logogram'] },
    ],
    primaryLogograms: ['Offensive Logogram', 'Conceptual Logogram'],
    dropSource: 'Offensive Logograms or Wisdom of the Martialist + Cure L',
  },
  {
    id: 'logos_25',
    number: 25,
    name: 'Wisdom of the Breathtaker',
    category: 'Wisdom',
    roles: 'All Roles',
    uses: 3,
    castRecast: 'Instant · 10s',
    effect: 'Increases evasion by 30%, movement speed by 10%, and poison resistance.',
    recipes: [
      { mnemes: ['Wisdom of the Breathtaker'], logogramTypes: ['Obscure Logogram'] },
      { mnemes: ['Stealth L', 'Stealth L', 'Stealth L'], logogramTypes: ['Tactical Logogram'] },
    ],
    primaryLogograms: ['Obscure Logogram', 'Tactical Logogram'],
    dropSource: 'Obscure Logograms (Hydatos / Bunny Coffers) or 3× Stealth L',
  },
  {
    id: 'logos_26',
    number: 26,
    name: 'Magic Burst L',
    category: 'Offensive',
    roles: 'Magical Ranged DPS',
    uses: 10,
    castRecast: 'Instant · 90s',
    effect: 'Increases spell damage dealt by 100% for 20s while increasing MP cost by 50%.',
    recipes: [
      { mnemes: ['Magic Burst L'], logogramTypes: ['Obscure Logogram'] },
      { mnemes: ['Spirit of the Remembered', 'Wisdom of the Ordained', 'Stoneskin L'], logogramTypes: ['Protective Logogram', 'Curative Logogram', 'Mitigative Logogram'] },
    ],
    primaryLogograms: ['Obscure Logogram', 'Protective Logogram'],
    dropSource: 'Obscure Logograms or Spirit of the Remembered + Ordained + Stoneskin L',
  },
  {
    id: 'logos_27',
    number: 27,
    name: 'Eagle Eye Shot L',
    category: 'Offensive',
    roles: 'Physical Ranged DPS',
    uses: 10,
    castRecast: 'Instant · 90s',
    effect: 'Critical guaranteed physical attack whose potency scales up as target HP drops.',
    recipes: [
      { mnemes: ['Eagle Eye Shot L'], logogramTypes: ['Obscure Logogram'] },
      { mnemes: ['Spirit of the Remembered', 'Wisdom of the Skirmisher', 'Spirit Dart L'], logogramTypes: ['Protective Logogram', 'Offensive Logogram', 'Inimical Logogram'] },
    ],
    primaryLogograms: ['Obscure Logogram', 'Offensive Logogram'],
    dropSource: 'Obscure Logograms or Remembered + Skirmisher + Spirit Dart L',
  },
  {
    id: 'logos_28',
    number: 28,
    name: 'Double Edge L',
    category: 'Offensive',
    roles: 'Tank · Melee DPS',
    uses: 10,
    castRecast: 'Instant · 90s',
    effect: 'Gradually builds up to +240% physical damage dealt while inflicting self-damage over time.',
    recipes: [
      { mnemes: ['Double Edge L'], logogramTypes: ['Obscure Logogram'] },
      { mnemes: ['Wisdom of the Guardian', 'Bloodbath L', 'Wisdom of the Skirmisher'], logogramTypes: ['Protective Logogram', 'Offensive Logogram'] },
    ],
    primaryLogograms: ['Obscure Logogram', 'Offensive Logogram'],
    dropSource: 'Obscure Logograms or Guardian + Bloodbath L + Skirmisher',
  },
  {
    id: 'logos_29',
    number: 29,
    name: 'Wisdom of the Irregular',
    category: 'Wisdom',
    roles: 'All Roles',
    uses: 3,
    castRecast: 'Instant · 10s',
    effect: 'Increases damage dealt by 50% while lowering physical/magic defense.',
    recipes: [
      { mnemes: ['Wisdom of the Irregular', 'Wisdom of the Irregular'], logogramTypes: ['Conceptual Logogram'] },
      { mnemes: ['Wisdom of the Martialist', 'Wisdom of the Skirmisher', 'Incense L'], logogramTypes: ['Conceptual Logogram', 'Offensive Logogram'] },
    ],
    primaryLogograms: ['Conceptual Logogram', 'Offensive Logogram'],
    dropSource: 'Logos Manipulator synthesis (Martialist + Skirmisher + Incense L)',
  },
  {
    id: 'logos_30',
    number: 30,
    name: 'Wisdom of the Templar',
    category: 'Wisdom',
    roles: 'Healer',
    uses: 3,
    castRecast: 'Instant · 10s',
    effect: 'Increases healing magic potency by 50% and max HP by 30% while reducing damage dealt by 5%.',
    recipes: [
      { mnemes: ['Wisdom of the Platebearer', 'Stoneskin L', 'Cure L'], logogramTypes: ['Conceptual Logogram', 'Mitigative Logogram'] },
    ],
    primaryLogograms: ['Conceptual Logogram', 'Mitigative Logogram'],
    dropSource: 'Logos Manipulator synthesis (Platebearer + Stoneskin L + Cure L)',
  },
  {
    id: 'logos_31',
    number: 31,
    name: 'Wisdom of the Indomitable',
    category: 'Wisdom',
    roles: 'Tank',
    uses: 3,
    castRecast: 'Instant · 10s',
    effect: 'Reduces damage taken by 64% and stacks HP Boost when taking heavy hits.',
    recipes: [
      { mnemes: ['Double Edge L', 'Wisdom of the Platebearer', 'Incense L'], logogramTypes: ['Obscure Logogram', 'Conceptual Logogram'] },
      { mnemes: ['Incense L', 'Wisdom of the Guardian', 'Wisdom of the Irregular'], logogramTypes: ['Conceptual Logogram', 'Protective Logogram'] },
    ],
    primaryLogograms: ['Conceptual Logogram', 'Protective Logogram', 'Obscure Logogram'],
    dropSource: 'Logos Manipulator synthesis (Platebearer + Incense L + Double Edge L)',
  },
  {
    id: 'logos_32',
    number: 32,
    name: 'Wisdom of the Fiendhunter',
    category: 'Wisdom',
    roles: 'Physical Ranged DPS',
    uses: 3,
    castRecast: 'Instant · 10s',
    effect: 'Increases physical damage dealt by 25% and evasion by 25%.',
    recipes: [
      { mnemes: ['Featherfoot L', 'Spirit Dart L', 'Eagle Eye Shot L'], logogramTypes: ['Tactical Logogram', 'Inimical Logogram', 'Obscure Logogram'] },
      { mnemes: ['Feint L', 'Tranquilizer L', 'Eagle Eye Shot L'], logogramTypes: ['Fundamental Logogram', 'Obscure Logogram'] },
    ],
    primaryLogograms: ['Obscure Logogram', 'Fundamental Logogram', 'Tactical Logogram'],
    dropSource: 'Logos Manipulator synthesis (Feint L + Tranquilizer L + Eagle Eye Shot L)',
  },
  {
    id: 'logos_33',
    number: 33,
    name: 'Wisdom of the Duelist',
    category: 'Wisdom',
    roles: 'Melee DPS',
    uses: 3,
    castRecast: 'Instant · 10s',
    effect: 'Increases physical damage dealt by 40% and maximum HP by 15%.',
    recipes: [
      { mnemes: ['Wisdom of the Skirmisher', 'Wisdom of the Skirmisher', 'Double Edge L'], logogramTypes: ['Offensive Logogram', 'Obscure Logogram'] },
      { mnemes: ['Backstep L', 'Bloodbath L', 'Double Edge L'], logogramTypes: ['Conceptual Logogram', 'Offensive Logogram', 'Obscure Logogram'] },
    ],
    primaryLogograms: ['Offensive Logogram', 'Obscure Logogram'],
    dropSource: 'Logos Manipulator synthesis (2× Skirmisher + Double Edge L)',
  },
  {
    id: 'logos_34',
    number: 34,
    name: 'Wisdom of the Elder',
    category: 'Wisdom',
    roles: 'Magical Ranged DPS',
    uses: 3,
    castRecast: 'Instant · 10s',
    effect: 'Increases magic damage dealt by 35%, reduces magic damage taken, and lowers spell MP cost.',
    recipes: [
      { mnemes: ['Wisdom of the Aetherweaver', 'Wisdom of the Ordained', 'Magic Burst L'], logogramTypes: ['Conceptual Logogram', 'Curative Logogram', 'Obscure Logogram'] },
      { mnemes: ['Wisdom of the Guardian', 'Stoneskin L', 'Magic Burst L'], logogramTypes: ['Protective Logogram', 'Mitigative Logogram', 'Obscure Logogram'] },
    ],
    primaryLogograms: ['Conceptual Logogram', 'Curative Logogram', 'Obscure Logogram'],
    dropSource: 'Logos Manipulator synthesis (Aetherweaver + Ordained + Magic Burst L)',
  },
  {
    id: 'logos_35',
    number: 35,
    name: 'Wisdom of the Watcher',
    category: 'Wisdom',
    roles: 'Tank',
    uses: 3,
    castRecast: 'Instant · 10s',
    effect: 'Increases evasion by 25% while reducing damage dealt by 5%.',
    recipes: [
      { mnemes: ['Stealth L', 'Stealth L'], logogramTypes: ['Tactical Logogram'] },
      { mnemes: ['Stealth L', 'Featherfoot L', 'Featherfoot L'], logogramTypes: ['Tactical Logogram'] },
    ],
    primaryLogograms: ['Tactical Logogram'],
    dropSource: 'Logos Manipulator synthesis (2× Stealth L)',
  },
  {
    id: 'logos_36',
    number: 36,
    name: 'Cure L III',
    category: 'Restorative',
    roles: 'Healer',
    uses: 10,
    castRecast: '2.0s · 2.5s',
    effect: 'Restores HP of target and nearby party members around target (550 potency).',
    recipes: [
      { mnemes: ['Wisdom of the Ordained', 'Cure L', 'Cure L'], logogramTypes: ['Curative Logogram', 'Conceptual Logogram'] },
      { mnemes: ['Cure L II', 'Cure L II', 'Cure L II'], logogramTypes: ['Curative Logogram'] },
    ],
    primaryLogograms: ['Curative Logogram', 'Conceptual Logogram'],
    dropSource: 'Logos Manipulator synthesis (Ordained + 2× Cure L)',
  },
  {
    id: 'logos_37',
    number: 37,
    name: 'Regen L',
    category: 'Restorative',
    roles: 'All Roles',
    uses: 20,
    castRecast: 'Instant · 2.5s',
    effect: 'Grants healing over time (200 potency regen) to target for 18s.',
    recipes: [
      { mnemes: ['Cure L II', 'Feint L'], logogramTypes: ['Curative Logogram', 'Fundamental Logogram'] },
      { mnemes: ['Cure L', 'Cure L', 'Feint L'], logogramTypes: ['Conceptual Logogram', 'Fundamental Logogram'] },
    ],
    primaryLogograms: ['Conceptual Logogram', 'Fundamental Logogram'],
    dropSource: 'Logos Manipulator synthesis (2× Cure L + Feint L)',
  },
  {
    id: 'logos_38',
    number: 38,
    name: 'Sacrifice L',
    category: 'Restorative',
    roles: 'Healer (BA Essential)',
    uses: 3,
    castRecast: 'Instant · 15s',
    effect: 'Resurrects KO’d target with full HP while inflicting Sacrifice (KO) on self.',
    recipes: [
      { mnemes: ['Magic Burst L', 'Raise L', 'Esuna L'], logogramTypes: ['Obscure Logogram', 'Fundamental Logogram'] },
    ],
    primaryLogograms: ['Obscure Logogram', 'Fundamental Logogram'],
    dropSource: 'Logos Manipulator synthesis (Magic Burst L + Raise L + Esuna L)',
  },
  {
    id: 'logos_39',
    number: 39,
    name: 'Solid Shield L',
    category: 'Defensive',
    roles: 'Tank',
    uses: 10,
    castRecast: 'Instant · 120s',
    effect: 'Reduces physical damage taken by nearby party members by 50% for 10s.',
    recipes: [
      { mnemes: ['Wisdom of the Guardian', 'Protect L', 'Stoneskin L'], logogramTypes: ['Protective Logogram', 'Fundamental Logogram', 'Mitigative Logogram'] },
    ],
    primaryLogograms: ['Protective Logogram', 'Fundamental Logogram', 'Mitigative Logogram'],
    dropSource: 'Logos Manipulator synthesis (Guardian + Protect L + Stoneskin L)',
  },
  {
    id: 'logos_40',
    number: 40,
    name: 'Spell Shield L',
    category: 'Defensive',
    roles: 'Tank',
    uses: 10,
    castRecast: 'Instant · 120s',
    effect: 'Reduces magic damage taken by nearby party members by 50% for 10s.',
    recipes: [
      { mnemes: ['Wisdom of the Guardian', 'Shell L', 'Stoneskin L'], logogramTypes: ['Protective Logogram', 'Mitigative Logogram'] },
    ],
    primaryLogograms: ['Protective Logogram', 'Mitigative Logogram'],
    dropSource: 'Logos Manipulator synthesis (Guardian + Shell L + Stoneskin L)',
  },
  {
    id: 'logos_41',
    number: 41,
    name: 'Reflect L',
    category: 'Defensive',
    roles: 'All Roles (Pyros/Hydatos Farm)',
    uses: 99,
    castRecast: 'Instant · 2.5s',
    effect: 'Reflects incoming magic attacks back at attackers for 10s (iconic Pyros Sprite farming).',
    recipes: [
      { mnemes: ['Wisdom of the Ordained', 'Protect L', 'Shell L'], logogramTypes: ['Curative Logogram', 'Fundamental Logogram', 'Mitigative Logogram'] },
    ],
    primaryLogograms: ['Curative Logogram', 'Fundamental Logogram', 'Mitigative Logogram'],
    dropSource: 'Logos Manipulator synthesis (Ordained + Protect L + Shell L)',
  },
  {
    id: 'logos_42',
    number: 42,
    name: 'Bravery L',
    category: 'Offensive',
    roles: 'Healer · Support',
    uses: 20,
    castRecast: 'Instant · 15s',
    effect: 'Increases target’s damage dealt by 10% for 5 minutes.',
    recipes: [
      { mnemes: ['Wisdom of the Skirmisher', 'Wisdom of the Guardian', 'Wisdom of the Ordained'], logogramTypes: ['Offensive Logogram', 'Protective Logogram', 'Curative Logogram'] },
    ],
    primaryLogograms: ['Offensive Logogram', 'Protective Logogram', 'Curative Logogram'],
    dropSource: 'Logos Manipulator synthesis (Skirmisher + Guardian + Ordained)',
  },
  {
    id: 'logos_43',
    number: 43,
    name: 'Refresh L',
    category: 'Restorative',
    roles: 'All Roles',
    uses: 10,
    castRecast: 'Instant · 90s',
    effect: 'Gradually restores MP of nearby party members over 30s.',
    recipes: [
      { mnemes: ['Wisdom of the Aetherweaver', 'Wisdom of the Ordained', 'Cure L II'], logogramTypes: ['Conceptual Logogram', 'Curative Logogram'] },
    ],
    primaryLogograms: ['Conceptual Logogram', 'Curative Logogram'],
    dropSource: 'Logos Manipulator synthesis (Aetherweaver + Ordained + Cure L II)',
  },
  {
    id: 'logos_44',
    number: 44,
    name: 'Death L',
    category: 'Offensive',
    roles: 'Healer · Magical DPS',
    uses: 10,
    castRecast: '2.5s · 30s',
    effect: 'Attempts to instantly KO target (higher chance at low HP).',
    recipes: [
      { mnemes: ['Wisdom of the Aetherweaver', 'Raise L', 'Paralyze L'], logogramTypes: ['Conceptual Logogram', 'Fundamental Logogram'] },
    ],
    primaryLogograms: ['Conceptual Logogram', 'Fundamental Logogram'],
    dropSource: 'Logos Manipulator synthesis (Aetherweaver + Raise L + Paralyze L)',
  },
  {
    id: 'logos_45',
    number: 45,
    name: 'Paralyze L III',
    category: 'Tactical',
    roles: 'Healer · Magical DPS',
    uses: 20,
    castRecast: '2.5s · 2.5s',
    effect: 'Afflicts target and all nearby enemies with Paralysis for 60s.',
    recipes: [
      { mnemes: ['Paralyze L', 'Paralyze L', 'Paralyze L'], logogramTypes: ['Conceptual Logogram'] },
      { mnemes: ['Wisdom of the Aetherweaver', 'Paralyze L', 'Paralyze L'], logogramTypes: ['Conceptual Logogram'] },
    ],
    primaryLogograms: ['Conceptual Logogram'],
    dropSource: 'Logos Manipulator synthesis (3× Paralyze L)',
  },
  {
    id: 'logos_46',
    number: 46,
    name: 'Focus L',
    category: 'Offensive',
    roles: 'Melee · Physical Ranged',
    uses: 99,
    castRecast: 'Instant · 60s',
    effect: 'Builds Focus stacks while stationary to amplify next weaponskill.',
    recipes: [
      { mnemes: ['Wisdom of the Skirmisher', 'Bloodbath L'], logogramTypes: ['Offensive Logogram'] },
      { mnemes: ['Bloodbath L', 'Bloodbath L', 'Bloodbath L'], logogramTypes: ['Offensive Logogram'] },
    ],
    primaryLogograms: ['Offensive Logogram'],
    dropSource: 'Logos Manipulator synthesis (Skirmisher + Bloodbath L)',
  },
  {
    id: 'logos_47',
    number: 47,
    name: 'Aetherial Manipulation L',
    category: 'Tactical',
    roles: 'All Roles',
    uses: 99,
    castRecast: 'Instant · 10s',
    effect: 'Rushes swiftly to a targeted party member’s location.',
    recipes: [
      { mnemes: ['Feint L'], logogramTypes: ['Fundamental Logogram'] },
      { mnemes: ['Backstep L', 'Backstep L'], logogramTypes: ['Conceptual Logogram'] },
    ],
    primaryLogograms: ['Fundamental Logogram', 'Conceptual Logogram'],
    dropSource: 'Logos Manipulator synthesis (Feint L or 2× Backstep L)',
  },
  {
    id: 'logos_48',
    number: 48,
    name: 'Smite L',
    category: 'Offensive',
    roles: 'Tank · Melee · Phys Ranged',
    uses: 10,
    castRecast: 'Instant · 90s',
    effect: 'Delivers a 600-potency physical attack (potency climbs to 1,800 on low-HP enemies).',
    recipes: [
      { mnemes: ['Wisdom of the Skirmisher', 'Spirit Dart L', 'Tranquilizer L'], logogramTypes: ['Offensive Logogram', 'Inimical Logogram', 'Fundamental Logogram'] },
    ],
    primaryLogograms: ['Offensive Logogram', 'Inimical Logogram', 'Fundamental Logogram'],
    dropSource: 'Logos Manipulator synthesis (Skirmisher + Spirit Dart L + Tranquilizer L)',
  },
  {
    id: 'logos_49',
    number: 49,
    name: 'Banish L',
    category: 'Offensive',
    roles: 'Healer · Magical DPS',
    uses: 99,
    castRecast: '2.5s · 2.5s',
    effect: '150 potency Holy attack (doubles to 300 against undead & Ashkin).',
    recipes: [
      { mnemes: ['Wisdom of the Aetherweaver', 'Dispel L', 'Dispel L'], logogramTypes: ['Conceptual Logogram', 'Inimical Logogram'] },
    ],
    primaryLogograms: ['Conceptual Logogram', 'Inimical Logogram'],
    dropSource: 'Logos Manipulator synthesis (Aetherweaver + 2× Dispel L)',
  },
  {
    id: 'logos_50',
    number: 50,
    name: 'Banish L III',
    category: 'Offensive',
    roles: 'Healer · Magical DPS',
    uses: 20,
    castRecast: '2.5s · 2.5s',
    effect: 'AoE Holy spell around target (150 potency; 300 vs Ashkin).',
    recipes: [
      { mnemes: ['Wisdom of the Ordained', 'Dispel L', 'Dispel L'], logogramTypes: ['Curative Logogram', 'Inimical Logogram'] },
    ],
    primaryLogograms: ['Curative Logogram', 'Inimical Logogram'],
    dropSource: 'Logos Manipulator synthesis (Ordained + 2× Dispel L)',
  },
  {
    id: 'logos_51',
    number: 51,
    name: 'Catastrophe L',
    category: 'Offensive',
    roles: 'Tank · Melee · Phys Ranged',
    uses: 3,
    castRecast: 'Instant · 300s',
    effect: '4,000 potency point-blank AoE attack that inflicts 999,999 damage to self.',
    recipes: [
      { mnemes: ['Spirit Dart L', 'Spirit Dart L', 'Spirit Dart L'], logogramTypes: ['Inimical Logogram'] },
      { mnemes: ['Bloodbath L', 'Bloodbath L'], logogramTypes: ['Offensive Logogram'] },
    ],
    primaryLogograms: ['Inimical Logogram', 'Offensive Logogram'],
    dropSource: 'Logos Manipulator synthesis (3× Spirit Dart L or 2× Bloodbath L)',
  },
  {
    id: 'logos_52',
    number: 52,
    name: 'Perception L',
    category: 'Tactical',
    roles: 'DPS Roles (BA Essential)',
    uses: 99,
    castRecast: 'Instant · 3.5s',
    effect: 'Reveals all hidden traps within 15 yalms (36 yalms inside Baldesion Arsenal).',
    recipes: [
      { mnemes: ['Wisdom of the Breathtaker', 'Stealth L', 'Dispel L'], logogramTypes: ['Obscure Logogram', 'Tactical Logogram', 'Inimical Logogram'] },
      { mnemes: ['Wisdom of the Breathtaker', 'Wisdom of the Breathtaker'], logogramTypes: ['Obscure Logogram', 'Tactical Logogram'] },
    ],
    primaryLogograms: ['Tactical Logogram', 'Obscure Logogram', 'Inimical Logogram'],
    dropSource: 'Logos Manipulator synthesis (Breathtaker + Stealth L + Dispel L)',
  },
  {
    id: 'logos_53',
    number: 53,
    name: 'Rejuvenate L',
    category: 'Restorative',
    roles: 'All Roles',
    uses: 10,
    castRecast: 'Instant · 120s',
    effect: 'Restores 100% of own HP and MP immediately.',
    recipes: [
      { mnemes: ['Wisdom of the Martialist', 'Wisdom of the Aetherweaver', 'Cure L'], logogramTypes: ['Conceptual Logogram'] },
    ],
    primaryLogograms: ['Conceptual Logogram'],
    dropSource: 'Logos Manipulator synthesis (Martialist + Aetherweaver + Cure L)',
  },
  {
    id: 'logos_54',
    number: 54,
    name: 'Haymaker L',
    category: 'Offensive',
    roles: 'Tank · Melee · Phys Ranged',
    uses: 20,
    castRecast: 'Instant · 3.5s',
    effect: '300 potency attack usable immediately after evading an attack; slows target.',
    recipes: [
      { mnemes: ['Wisdom of the Martialist', 'Incense L', 'Featherfoot L'], logogramTypes: ['Conceptual Logogram', 'Tactical Logogram'] },
      { mnemes: ['Wisdom of the Skirmisher', 'Featherfoot L'], logogramTypes: ['Offensive Logogram', 'Tactical Logogram'] },
    ],
    primaryLogograms: ['Conceptual Logogram', 'Tactical Logogram'],
    dropSource: 'Logos Manipulator synthesis (Martialist + Incense L + Featherfoot L)',
  },
  {
    id: 'logos_55',
    number: 55,
    name: 'Rapid Recast L',
    category: 'Tactical',
    roles: 'Healer · Magical DPS',
    uses: 10,
    castRecast: 'Instant · 90s',
    effect: 'Shortens recast time for next spell or ability used by 50%.',
    recipes: [
      { mnemes: ['Dispel L', 'Esuna L'], logogramTypes: ['Inimical Logogram', 'Fundamental Logogram'] },
      { mnemes: ['Cure L', 'Esuna L', 'Feint L'], logogramTypes: ['Conceptual Logogram', 'Fundamental Logogram'] },
    ],
    primaryLogograms: ['Inimical Logogram', 'Fundamental Logogram'],
    dropSource: 'Logos Manipulator synthesis (Dispel L + Esuna L)',
  },
  {
    id: 'logos_56',
    number: 56,
    name: 'Swift L',
    category: 'Tactical',
    roles: 'All Roles',
    uses: 20,
    castRecast: 'Instant · 60s',
    effect: 'Greatly increases movement speed for 10s.',
    recipes: [
      { mnemes: ['Featherfoot L', 'Featherfoot L'], logogramTypes: ['Tactical Logogram'] },
      { mnemes: ['Backstep L', 'Backstep L', 'Featherfoot L'], logogramTypes: ['Conceptual Logogram', 'Tactical Logogram'] },
    ],
    primaryLogograms: ['Tactical Logogram', 'Conceptual Logogram'],
    dropSource: 'Logos Manipulator synthesis (2× Featherfoot L)',
  },
];

export const EUREKA_MATERIALS: FieldOperationMaterialDef[] = [
  // Crystals & Boss Drops
  ...[
    ['Protean Crystal', 'Anemos mobs & Anemos Crystal trade-in', 'Anemos Relic Step & Gear'],
    ['Anemos Crystal', 'Anemos Notorious Monsters (NMs)', 'Trade for Protean Crystals & Anemos Armor'],
    ['Pagos Crystal', 'Pagos Notorious Monsters (NMs)', 'Pagos Relic Step (Eurekan Kettle)'],
    ['Frosted Protean Crystal', 'Eurekan Kettle Light Farming in Pagos', 'Pagos Elemental Weapon Step'],
    ["Louhi's Ice", 'Eureka Pagos Boss NM · Louhi', '5 required for Final Pagos Relic Weapon'],
    ['Pyros Crystal', 'Pyros Notorious Monsters (NMs)', 'Pyros Weapon & Elemental Armor upgrades'],
    ["Penthesilea's Flame", 'Eureka Pyros Boss NM · Penthesilea', '5 required for Pyros Relic Weapon'],
    ['Hydatos Crystal', 'Hydatos Notorious Monsters (NMs)', 'Hydatos Physeos Weapon & Elemental +1/+2 Armor'],
    ['Crystalline Scale', 'Eureka Hydatos Boss NM · Provenance Watcher', '5 required for Eureka Relic Weapon'],
    ['Eureka Fragment', 'The Baldesion Arsenal Boss Chests', 'Physeos Weapon & Elemental +2 Armor'],
  ].map(([name, source, purpose], idx) => ({
    id: `eu_cry_${idx}`,
    name,
    group: 'crystal' as const,
    groupLabel: 'Crystal & Boss Drop',
    source,
    purpose,
    rarity: name.includes('Scale') || name.includes('Fragment') || name.includes('Ice') || name.includes('Flame') ? ('relic' as ItemRarity) : ('rare' as ItemRarity),
    category: 'Relic Weapon Material' as ItemCategory,
    expansion: 'Stormblood' as ExpansionName,
    patchVersion: '4.25–4.55',
    isTradable: false,
  })),

  // Lockboxes
  ...[
    ['Anemos Lockbox', 'Eureka Anemos NMs', 'Contains mounts, minions, glamour & materia'],
    ['Pagos Lockbox', 'Eureka Pagos NMs', 'Contains minions, barding & materia'],
    ['Cold-warped Lockbox', 'Pagos Mutated Mobs & Happy Bunnies', 'Contains Copycat Bulb, Cassie Earring & rare glamour'],
    ['Pyros Lockbox', 'Eureka Pyros NMs', 'Contains Eldthurs horn, hairstyles & materia'],
    ['Heat-warped Lockbox', 'Pyros Mutated Mobs & Happy Bunnies', 'Contains Speed Belt, Logograms & rare glamour'],
    ['Hydatos Lockbox', 'Eureka Hydatos NMs', 'Contains Eurekan Petrel horn & materia'],
    ['Moisture-warped Lockbox', 'Hydatos Mutated Mobs & Happy Bunnies', 'Contains Tactical/Obscure Logograms & glamour'],
  ].map(([name, source, purpose], idx) => ({
    id: `eu_lock_${idx}`,
    name,
    group: 'lockbox' as const,
    groupLabel: 'Eureka Lockbox',
    source,
    purpose,
    rarity: 'uncommon' as ItemRarity,
    category: 'Miscellany & Salvage' as ItemCategory,
    expansion: 'Stormblood' as ExpansionName,
    patchVersion: '4.25–4.55',
    isTradable: false,
  })),

  // Unidentified Logograms (all 9 exact types)
  ...[
    ['Conceptual Logogram', 'Pyros Sprites, Mutated Mobs & Bronze Bunny Chests', 'Appraises into: Aetherweaver, Martialist, Platebearer, Cure L, Paralyze L, Backstep L, Incense L'],
    ['Fundamental Logogram', 'Pyros Lv.41 Thunderstorm Sprites & Bronze Bunny Chests', 'Appraises into: Protect L, Esuna L, Raise L, Feint L, Tranquilizer L'],
    ['Curative Logogram', 'Pyros NMs & Silver Happy Bunny Chests', 'Appraises into: Wisdom of the Ordained, Cure L II'],
    ['Inimical Logogram', 'Pyros NMs & Hydatos Drops', 'Appraises into: Spirit Dart L, Dispel L'],
    ['Mitigative Logogram', 'Pyros Fire Sprites & Hydatos', 'Appraises into: Shell L, Stoneskin L'],
    ['Protective Logogram', 'Pyros High-Level NMs & Gold Happy Bunny Chests', 'Appraises into: Wisdom of the Guardian, Spirit of the Remembered'],
    ['Tactical Logogram', 'Heat-warped & Moisture-warped Lockboxes / Hydatos', 'Appraises into: Featherfoot L, Stealth L'],
    ['Offensive Logogram', 'Gold Happy Bunny Chests & Hydatos Drops', 'Appraises into: Wisdom of the Skirmisher, Bloodbath L'],
    ['Obscure Logogram', 'Eureka Hydatos NMs, Bunny Chests & Baldesion Arsenal', 'Appraises into: Wisdom of the Breathtaker, Magic Burst L, Eagle Eye Shot L, Double Edge L'],
  ].map(([name, source, purpose], idx) => ({
    id: `eu_logo_${idx}`,
    name,
    group: 'logogram' as const,
    groupLabel: 'Unidentified Logogram',
    source,
    purpose,
    rarity: 'uncommon' as ItemRarity,
    category: 'Relic Weapon Material' as ItemCategory,
    expansion: 'Stormblood' as ExpansionName,
    patchVersion: '4.45–4.55',
    isTradable: true,
  })),
];

// ---------------------------------------------------------------------------
// INVENTORY COUNTING & ITEM INSPECTION HELPERS
// ---------------------------------------------------------------------------

export function buildInventoryCountByName(inventory: InventorySlot[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const slot of inventory) {
    const qty = Number(slot?.quantity) || 0;
    if (!slot || qty <= 0) continue;
    const key = slot.item?.name?.trim().toLowerCase();
    if (!key) continue;
    counts[key] = (counts[key] || 0) + qty;
  }
  return counts;
}

export function buildInventoryCountById(inventory: InventorySlot[]): Record<number, number> {
  const counts: Record<number, number> = {};
  for (const slot of inventory) {
    const qty = Number(slot?.quantity) || 0;
    if (!slot || qty <= 0) continue;
    const id = slot.itemId || slot.item?.id;
    if (!id || id <= 0) continue;
    const baseId = id % 1000000;
    counts[baseId] = (counts[baseId] || 0) + qty;
  }
  return counts;
}

export function getOwnedQuantityByName(
  countsByName: Record<string, number>,
  itemName: string,
  countsById?: Record<number, number>,
  itemId?: number
): number {
  const byName = countsByName[itemName.trim().toLowerCase()] || 0;
  if (byName > 0 || !countsById || !itemId || itemId <= 0) return byName;
  return countsById[itemId % 1000000] || 0;
}

export function isForgottenFragmentItem(name?: string | null): boolean {
  return /^forgotten fragment of\b/i.test((name || '').trim());
}

export function getLostActionsForFragment(
  fragmentName?: string | null,
  fragmentItemId?: number
): LostActionDef[] {
  const nameLower = (fragmentName || '').trim().toLowerCase();
  const baseId =
    fragmentItemId && fragmentItemId > 0 ? fragmentItemId % 1000000 : undefined;
  if (!nameLower && !baseId) return [];

  return BOZJA_LOST_ACTIONS.filter((act) => {
    if (nameLower && act.fragmentName.trim().toLowerCase() === nameLower) {
      return true;
    }
    if (baseId && act.fragmentItemId && act.fragmentItemId === baseId) {
      return true;
    }
    if (
      act.alternateFragments?.some(
        (alt) =>
          (nameLower && alt.name.trim().toLowerCase() === nameLower) ||
          (baseId && alt.itemId === baseId)
      )
    ) {
      return true;
    }
    return false;
  });
}

export function getBozjanClusterWalletCount(
  syncedCurrencies?: Record<string, number> | null
): number {
  if (!syncedCurrencies) return 0;
  const raw =
    syncedCurrencies.bozjan_cluster ??
    syncedCurrencies['31135'] ??
    syncedCurrencies['Bozjan Cluster'] ??
    syncedCurrencies['bozjan cluster'];
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return Math.floor(raw);
  }
  return 0;
}

export function getFieldMaterialOwnedCount(
  itemName: string,
  countsByName: Record<string, number>,
  syncedCurrencies?: Record<string, number> | null,
  countsById?: Record<number, number>,
  itemId?: number
): number {
  const bagQty = getOwnedQuantityByName(countsByName, itemName, countsById, itemId);
  const keyLower = itemName.trim().toLowerCase();
  const baseId = itemId && itemId > 0 ? itemId % 1000000 : undefined;
  if (keyLower === 'bozjan cluster' || baseId === 31135) {
    return Math.max(bagQty, getBozjanClusterWalletCount(syncedCurrencies));
  }
  return bagQty;
}

export function getLostActionSourceFragments(
  action: LostActionDef
): Array<{ name: string; itemId?: number }> {
  const sources: Array<{ name: string; itemId?: number }> = [
    { name: action.fragmentName, itemId: action.fragmentItemId },
  ];
  const seen = new Set<string>([action.fragmentName.trim().toLowerCase()]);
  for (const alt of action.alternateFragments || []) {
    const key = alt.name.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    sources.push({ name: alt.name, itemId: alt.itemId });
  }
  return sources;
}

export function getLostActionFragmentCount(
  action: LostActionDef,
  countsByName: Record<string, number>,
  countsById?: Record<number, number>
): number {
  let total = 0;
  for (const src of getLostActionSourceFragments(action)) {
    total += getOwnedQuantityByName(countsByName, src.name, countsById, src.itemId);
  }
  return total;
}

export function formatLostActionBagTooltip(
  action: LostActionDef,
  totalCount: number,
  countsByName: Record<string, number>,
  countsById?: Record<number, number>
): string {
  const sources = getLostActionSourceFragments(action);
  const unit = totalCount === 1 ? 'fragment' : 'fragments';
  if (sources.length <= 1) {
    return `${totalCount.toLocaleString()} unappraised source ${unit} in storage (${action.fragmentName})`;
  }
  const sourceDetail =
    totalCount > 0
      ? sources
          .map(
            (src) =>
              `${src.name} ×${getOwnedQuantityByName(
                countsByName,
                src.name,
                countsById,
                src.itemId
              ).toLocaleString()}`
          )
          .join(', ')
      : sources.map((src) => src.name).join(' / ');
  return `${totalCount.toLocaleString()} unappraised source ${unit} in storage (${sourceDetail})`;
}

/**
 * Resolves a Field Operations item into an inspectable FFXIVItem + InventorySlot
 * so clicking any currency, coffer, fragment, crystal, lockbox, or logogram
 * immediately populates ItemUtilityModal with live storage breakdowns & XIVAPI/Universalis lookups.
 */
export function buildFieldOpInspectableItem(
  material: FieldOperationMaterialDef,
  inventory: InventorySlot[]
): { item: FFXIVItem; slot: InventorySlot } {
  const nameLower = material.name.trim().toLowerCase();
  const realSlot = inventory.find((s) => s.item?.name?.trim().toLowerCase() === nameLower);
  const dbItem = FFXIV_DATABASE.find((i) => i.name.trim().toLowerCase() === nameLower);
  const materialIconMeta = getFieldMaterialMetaByName(material.name);
  const fallbackMaterialIconUrl = getPrimaryFieldMaterialIconUrl(material.name) || '';

  const item: FFXIVItem = dbItem
    ? {
        ...dbItem,
        description: dbItem.description || `${material.purpose} (${material.source})`,
      }
    : {
        id: realSlot?.itemId || materialIconMeta?.itemId || 0,
        name: material.name,
        icon: realSlot?.item?.icon || fallbackMaterialIconUrl,
        itemLevel: realSlot?.item?.itemLevel || 1,
        rarity: realSlot?.item?.rarity || material.rarity,
        category: realSlot?.item?.category || material.category,
        description: `${material.purpose} Source: ${material.source}.`,
        stackSize: 999,
        canBeHQ: false,
        utility: {
          ...(realSlot?.item?.utility || {}),
          expansion: material.expansion,
          patchVersion: material.patchVersion,
          verdict:
            material.group === 'currency'
              ? 'currency_token'
              : material.group === 'relic' || material.group === 'crystal'
              ? 'relic_essential'
              : 'collectible',
          verdictLabel: material.groupLabel,
          verdictReason: `${material.purpose} Obtained from: ${material.source}.`,
          sourceOrigin: material.source,
          isUntradable: material.isTradable === false,
          marketBoard: realSlot?.item?.utility?.marketBoard || {
            isTradable: material.isTradable !== false,
            marketEstimateGil: 0,
            vendorSellPrice: 0,
          },
        },
      };

  const slot: InventorySlot = realSlot
    ? {
        ...realSlot,
        item,
      }
    : {
        id: `fieldop-${material.id}`,
        itemId: item.id || -1,
        item,
        quantity: 0,
        isHQ: false,
        location: 'inventory_1',
        lastUpdated: new Date().toISOString(),
      };

  return { item, slot };
}

export function buildMaterialLookupByName(): Map<string, FieldOperationMaterialDef> {
  const map = new Map<string, FieldOperationMaterialDef>();
  for (const mat of [...OCCULT_MATERIALS, ...BOZJA_MATERIALS, ...EUREKA_MATERIALS]) {
    map.set(mat.name.trim().toLowerCase(), mat);
  }
  return map;
}
