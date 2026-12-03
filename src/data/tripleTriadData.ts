import { safeGetItem, safeSetItem } from '../services/storageService';

export type TripleTriadCardType = 'Normal' | 'Primal' | 'Scion' | 'Beastman' | 'Garlean';

export type TripleTriadSourceCategory =
  | 'NPC Duel'
  | 'Duty / Raid Drop'
  | 'MGP / Card Pack'
  | 'Achievement / Quest';

export interface TripleTriadNpcSource {
  npcName: string;
  zone: string;
  coords: string;
  rules: string[];
  unlockQuest?: string;
}

export interface TripleTriadPackSource {
  packName: string;
  mgpCost: number;
  vendorLocation: string;
}

export interface TripleTriadCardDef {
  id: number;
  cardNumber: number;
  name: string;
  stars: 1 | 2 | 3 | 4 | 5;
  cardType: TripleTriadCardType;
  stats: {
    top: number; // 1..10 (10 displayed as 'A')
    right: number;
    bottom: number;
    left: number;
  };
  patch?: string;
  description?: string;
  icon?: string;
  image?: string;
  itemName: string;
  itemId?: number;
  sourceCategories: TripleTriadSourceCategory[];
  npcs: TripleTriadNpcSource[];
  duties: string[];
  mgpCost?: number;
  packs: TripleTriadPackSource[];
  achievementsOrQuests: string[];
}

export interface CachedTripleTriadCatalog {
  updatedAt: number;
  cards: TripleTriadCardDef[];
}

export interface GoldSaucerWeeklyActivity {
  id: string;
  title: string;
  resetSchedule: string;
  rewardSummary: string;
  details: string;
}

export interface GoldSaucerAchievementDef {
  id: string;
  category: 'Fashion Report' | 'Cactpot' | 'GATEs' | 'Lord of Verminion' | 'Mahjong' | 'Triple Triad';
  name: string;
  requirement: string;
  rewardTitle?: string;
  rewardItem?: string;
  achievementPatterns: string[];
  titlePatterns?: string[];
  questIds?: number[];
}

export interface GoldSaucerPrizeDef {
  id: string;
  name: string;
  itemName: string;
  category: 'Mount' | 'Minion' | 'Hairstyle' | 'Glamour' | 'Fashion Accessory';
  mgpCost: number | null; // null for crafted/market items like Cactuar Pajamas
  costNote?: string;
  vendor: string;
  coords: string;
  unlockNote?: string;
  itemId?: number;
  mountId?: number;
  icon?: string;
}

export interface ChocoboMilestoneDef {
  id: string;
  name: string;
  category: string;
  requirement: string;
  rewardTitle?: string;
  rewardItem?: string;
  achievementPatterns: string[];
  titlePatterns?: string[];
  itemPatterns?: string[];
}

export interface ChocoboRatingClassRow {
  ratingClass: string;
  ratingRange: string;
  recommendedPedigree: string;
  mgpAndExpNote: string;
  breedingNote: string;
}

export interface ChocoboRacingSupplyDef {
  id: string;
  name: string;
  category: 'Covering Permit' | 'Grade 3 Feed' | 'Grade 2 Feed' | 'Grade 1 Feed' | 'Field Supply';
  itemId?: number;
  matchNames: string[];
  purpose: string;
}

const xivapiIcon = (folder: string, file: string) =>
  `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(`ui/icon/${folder}/${file}_hr1.tex`)}&format=png`;

export const TRIPLE_TRIAD_TOTAL_REFERENCE = 434;
export const CARDIAN_MOUNT_THRESHOLD = 312;

export function formatTriadStatValue(val: number): string {
  if (val >= 10) return 'A';
  if (val <= 1) return '1';
  return String(Math.floor(val));
}

export function formatCardNumber(num: number): string {
  return `#${String(Math.max(1, num)).padStart(3, '0')}`;
}

export function normalizeTriadItemKey(raw: string): string {
  return raw
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function parseTriadStat(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.max(1, Math.min(10, Math.floor(raw)));
  }
  const s = String(raw || '').trim().toUpperCase();
  if (s === 'A' || s === '10') return 10;
  const n = Number(s);
  return Number.isFinite(n) ? Math.max(1, Math.min(10, Math.floor(n))) : 1;
}

function normalizeCardType(raw: unknown): TripleTriadCardType {
  const s = String(typeof raw === 'object' && raw !== null ? (raw as any).name || '' : raw || '')
    .trim()
    .toLowerCase();
  if (s.includes('primal')) return 'Primal';
  if (s.includes('scion')) return 'Scion';
  if (s.includes('beast')) return 'Beastman';
  if (s.includes('garlean')) return 'Garlean';
  return 'Normal';
}

// Curated core Triple Triad cards (guarantees instant rendering & detailed guides even offline)
export const CURATED_TRIPLE_TRIAD_CARDS: TripleTriadCardDef[] = [
  {
    id: 1,
    cardNumber: 1,
    name: 'Dodo',
    stars: 1,
    cardType: 'Normal',
    stats: { top: 4, right: 2, bottom: 3, left: 4 },
    patch: '2.51',
    description: 'Plump and flightless bird native to La Noscea.',
    itemName: 'Dodo Card',
    itemId: 9772,
    icon: xivapiIcon('027000', '027601'),
    sourceCategories: ['NPC Duel', 'MGP / Card Pack'],
    npcs: [
      { npcName: 'Triple Triad Master', zone: 'The Gold Saucer', coords: 'X:4.2, Y:7.4', rules: ['All Open'] },
      { npcName: 'Jonas of the Three Spades', zone: 'The Gold Saucer', coords: 'X:4.8, Y:7.4', rules: ['All Open'] },
    ],
    duties: [],
    mgpCost: 400,
    packs: [{ packName: 'Bronze Triad Card', mgpCost: 400, vendorLocation: 'Triple Triad Trader · The Gold Saucer (X:4.1, Y:7.4)' }],
    achievementsOrQuests: ['Quest: Triple Triad Trial'],
  },
  {
    id: 2,
    cardNumber: 2,
    name: 'Tonberry',
    stars: 1,
    cardType: 'Normal',
    stats: { top: 2, right: 2, bottom: 7, left: 3 },
    patch: '2.51',
    description: 'Lantern-bearing resident of the Wanderer’s Palace.',
    itemName: 'Tonberry Card',
    itemId: 9773,
    icon: xivapiIcon('027000', '027601'),
    sourceCategories: ['NPC Duel', 'Duty / Raid Drop', 'MGP / Card Pack'],
    npcs: [
      { npcName: 'Triple Triad Master', zone: 'The Gold Saucer', coords: 'X:4.2, Y:7.4', rules: ['All Open'] },
      { npcName: 'Piralnaut', zone: 'Upper La Noscea', coords: 'X:13.9, Y:24.3', rules: ['Order', 'Same'] },
    ],
    duties: ["The Wanderer's Palace", "The Wanderer's Palace (Hard)"],
    packs: [{ packName: 'Bronze Triad Card', mgpCost: 400, vendorLocation: 'Triple Triad Trader · The Gold Saucer (X:4.1, Y:7.4)' }],
    achievementsOrQuests: [],
  },
  {
    id: 3,
    cardNumber: 3,
    name: 'Sabotender',
    stars: 1,
    cardType: 'Normal',
    stats: { top: 4, right: 3, bottom: 3, left: 3 },
    patch: '2.51',
    description: 'Iconic spiked desert dweller of Thanalan.',
    itemName: 'Sabotender Card',
    itemId: 9774,
    icon: xivapiIcon('027000', '027601'),
    sourceCategories: ['NPC Duel', 'MGP / Card Pack'],
    npcs: [
      { npcName: 'Guhtwint of the Three Diamonds', zone: 'The Gold Saucer', coords: 'X:4.9, Y:7.3', rules: ['All Open'] },
      { npcName: 'F’hobhas', zone: 'Southern Thanalan', coords: 'X:21.7, Y:40.7', rules: ['Three Open', 'Fallen Ace'] },
    ],
    duties: [],
    packs: [{ packName: 'Bronze Triad Card', mgpCost: 400, vendorLocation: 'Triple Triad Trader · The Gold Saucer (X:4.1, Y:7.4)' }],
    achievementsOrQuests: [],
  },
  {
    id: 4,
    cardNumber: 4,
    name: 'Spriggan',
    stars: 1,
    cardType: 'Normal',
    stats: { top: 2, right: 3, bottom: 4, left: 4 },
    patch: '2.51',
    description: 'Subterranean mineral hoarder found near Copperbell Mines.',
    itemName: 'Spriggan Card',
    itemId: 9775,
    icon: xivapiIcon('027000', '027601'),
    sourceCategories: ['NPC Duel', 'MGP / Card Pack'],
    npcs: [
      { npcName: 'Wawalago', zone: "Limsa Lominsa Lower Decks", coords: 'X:7.9, Y:14.5', rules: ['All Open'] },
      { npcName: 'Wymond', zone: "Ul'dah - Steps of Nald", coords: 'X:9.4, Y:9.4', rules: ['All Open'] },
    ],
    duties: [],
    mgpCost: 400,
    packs: [{ packName: 'Bronze Triad Card', mgpCost: 400, vendorLocation: 'Triple Triad Trader · The Gold Saucer (X:4.1, Y:7.4)' }],
    achievementsOrQuests: [],
  },
  {
    id: 5,
    cardNumber: 5,
    name: 'Pudding',
    stars: 1,
    cardType: 'Normal',
    stats: { top: 2, right: 4, bottom: 3, left: 5 },
    patch: '2.51',
    description: 'Gelatinous voidsent slime susceptible to elemental magicks.',
    itemName: 'Pudding Card',
    itemId: 9776,
    icon: xivapiIcon('027000', '027601'),
    sourceCategories: ['NPC Duel', 'MGP / Card Pack'],
    npcs: [
      { npcName: 'Helmhart', zone: 'Eastern Thanalan', coords: 'X:20.4, Y:21.7', rules: ['Plus', 'Same'] },
    ],
    duties: ['Tam-Tara Deepcroft (Hard)'],
    packs: [{ packName: 'Bronze Triad Card', mgpCost: 400, vendorLocation: 'Triple Triad Trader · The Gold Saucer (X:4.1, Y:7.4)' }],
    achievementsOrQuests: [],
  },
  {
    id: 8,
    cardNumber: 8,
    name: 'Bomb',
    stars: 1,
    cardType: 'Normal',
    stats: { top: 3, right: 4, bottom: 3, left: 3 },
    patch: '2.51',
    description: 'Fiery floating voidsent prone to Self-destruct.',
    itemName: 'Bomb Card',
    itemId: 9779,
    icon: xivapiIcon('027000', '027601'),
    sourceCategories: ['NPC Duel', 'MGP / Card Pack'],
    npcs: [{ npcName: 'Triple Triad Master', zone: 'The Gold Saucer', coords: 'X:4.2, Y:7.4', rules: ['All Open'] }],
    duties: [],
    mgpCost: 400,
    packs: [{ packName: 'Bronze Triad Card', mgpCost: 400, vendorLocation: 'Triple Triad Trader · The Gold Saucer (X:4.1, Y:7.4)' }],
    achievementsOrQuests: ['Starter Deck'],
  },
  {
    id: 14,
    cardNumber: 14,
    name: 'Morbol',
    stars: 1,
    cardType: 'Normal',
    stats: { top: 5, right: 2, bottom: 5, left: 2 },
    patch: '2.51',
    description: 'Tentacled flora notorious for Bad Breath.',
    itemName: 'Morbol Card',
    itemId: 9785,
    icon: xivapiIcon('027000', '027601'),
    sourceCategories: ['NPC Duel', 'Duty / Raid Drop'],
    npcs: [{ npcName: 'Buscarron', zone: 'South Shroud', coords: 'X:18.2, Y:19.7', rules: ['Roulette', 'All Open'] }],
    duties: ['The Aurum Vale'],
    packs: [],
    achievementsOrQuests: [],
  },
  {
    id: 15,
    cardNumber: 15,
    name: 'Chocobo',
    stars: 1,
    cardType: 'Normal',
    stats: { top: 3, right: 7, bottom: 2, left: 1 },
    patch: '2.51',
    description: 'Beloved feathered mount across the three great continents.',
    itemName: 'Chocobo Card',
    itemId: 9786,
    icon: xivapiIcon('027000', '027601'),
    sourceCategories: ['NPC Duel', 'MGP / Card Pack'],
    npcs: [{ npcName: 'Maisenta', zone: 'New Gridania', coords: 'X:11.5, Y:11.2', rules: ['All Open'] }],
    duties: [],
    mgpCost: 600,
    packs: [],
    achievementsOrQuests: ['Triple Triad Trader Direct Purchase (600 MGP)'],
  },
  {
    id: 21,
    cardNumber: 21,
    name: 'Blue Dragon',
    stars: 2,
    cardType: 'Normal',
    stats: { top: 7, right: 5, bottom: 2, left: 5 },
    patch: '2.51',
    description: 'Scalekin of Dravania guarding ancient ruins.',
    itemName: 'Blue Dragon Card',
    itemId: 9792,
    icon: xivapiIcon('027000', '027602'),
    sourceCategories: ['NPC Duel', 'MGP / Card Pack'],
    npcs: [{ npcName: 'Landenel', zone: 'South Shroud', coords: 'X:16.9, Y:22.4', rules: ['Roulette', 'Chaos'] }],
    duties: ['The Stone Vigil'],
    packs: [{ packName: 'Silver Triad Card', mgpCost: 1200, vendorLocation: 'Triple Triad Trader · The Gold Saucer (X:4.1, Y:7.4)' }],
    achievementsOrQuests: [],
  },
  {
    id: 34,
    cardNumber: 34,
    name: 'Ifrit',
    stars: 3,
    cardType: 'Primal',
    stats: { top: 7, right: 1, bottom: 6, left: 7 },
    patch: '2.51',
    description: 'Lord of the Inferno worshipped by the Amalj’aa.',
    itemName: 'Ifrit Card',
    itemId: 9805,
    icon: xivapiIcon('027000', '027603'),
    sourceCategories: ['Duty / Raid Drop', 'MGP / Card Pack'],
    npcs: [{ npcName: 'Swift', zone: "Ul'dah - Steps of Nald", coords: 'X:8.4, Y:8.9', rules: ['Roulette', 'Random'] }],
    duties: ['The Bowl of Embers (Hard)', 'The Bowl of Embers (Extreme)'],
    packs: [{ packName: 'Mythril Triad Card', mgpCost: 1920, vendorLocation: 'Triple Triad Trader · The Gold Saucer (X:4.1, Y:7.4)' }],
    achievementsOrQuests: [],
  },
  {
    id: 35,
    cardNumber: 35,
    name: 'Titan',
    stars: 3,
    cardType: 'Primal',
    stats: { top: 1, right: 7, bottom: 7, left: 6 },
    patch: '2.51',
    description: 'Lord of Crags summoned by the Kobolds of O’Ghomoro.',
    itemName: 'Titan Card',
    itemId: 9806,
    icon: xivapiIcon('027000', '027603'),
    sourceCategories: ['Duty / Raid Drop', 'MGP / Card Pack'],
    npcs: [{ npcName: 'Trachtoum', zone: 'Lower La Noscea', coords: 'X:35.6, Y:15.8', rules: ['Swap', 'Same'] }],
    duties: ['The Navel (Hard)', 'The Navel (Extreme)'],
    packs: [{ packName: 'Mythril Triad Card', mgpCost: 1920, vendorLocation: 'Triple Triad Trader · The Gold Saucer (X:4.1, Y:7.4)' }],
    achievementsOrQuests: [],
  },
  {
    id: 36,
    cardNumber: 36,
    name: 'Garuda',
    stars: 3,
    cardType: 'Primal',
    stats: { top: 7, right: 6, bottom: 1, left: 7 },
    patch: '2.51',
    description: 'Lady of the Vortex revered by the Ixal.',
    itemName: 'Garuda Card',
    itemId: 9807,
    icon: xivapiIcon('027000', '027603'),
    sourceCategories: ['Duty / Raid Drop', 'MGP / Card Pack'],
    npcs: [{ npcName: 'R’ashaht Rhiki', zone: 'Limsa Lominsa Upper Decks', coords: 'X:13.2, Y:12.8', rules: ['Plus', 'All Open'] }],
    duties: ['The Howling Eye (Hard)', 'The Howling Eye (Extreme)'],
    packs: [{ packName: 'Mythril Triad Card', mgpCost: 1920, vendorLocation: 'Triple Triad Trader · The Gold Saucer (X:4.1, Y:7.4)' }],
    achievementsOrQuests: [],
  },
  {
    id: 41,
    cardNumber: 41,
    name: 'Ultima Weapon',
    stars: 4,
    cardType: 'Garlean',
    stats: { top: 7, right: 8, bottom: 2, left: 9 },
    patch: '2.51',
    description: 'Ancient Allagan relic weapon unearthed by Gaius van Baelsar.',
    itemName: 'Ultima Weapon Card',
    itemId: 9812,
    icon: xivapiIcon('027000', '027604'),
    sourceCategories: ['Duty / Raid Drop', 'MGP / Card Pack'],
    npcs: [{ npcName: 'Imperial Deserter', zone: 'Mor Dhona', coords: 'X:21.9, Y:7.8', rules: ['Chaos', 'Reverse'] }],
    duties: ['The Praetorium', "The Minstrel's Ballad: Ultima's Bane"],
    packs: [{ packName: 'Gold Triad Card', mgpCost: 2160, vendorLocation: 'Triple Triad Trader · The Gold Saucer (X:4.1, Y:7.4)' }],
    achievementsOrQuests: [],
  },
  {
    id: 42,
    cardNumber: 42,
    name: 'Odin',
    stars: 4,
    cardType: 'Primal',
    stats: { top: 8, right: 8, bottom: 3, left: 7 },
    patch: '2.51',
    description: 'The Dark Divinity wandering the Black Shroud.',
    itemName: 'Odin Card',
    itemId: 9813,
    icon: xivapiIcon('027000', '027604'),
    sourceCategories: ['NPC Duel', 'Duty / Raid Drop'],
    npcs: [{ npcName: 'Rowena', zone: 'Mor Dhona', coords: 'X:21.9, Y:6.7', rules: ['Plus', 'Same'] }],
    duties: ["Urth's Fount"],
    packs: [],
    achievementsOrQuests: [],
  },
  {
    id: 45,
    cardNumber: 45,
    name: 'Gaius van Baelsar',
    stars: 5,
    cardType: 'Garlean',
    stats: { top: 4, right: 9, bottom: 9, left: 9 },
    patch: '2.51',
    description: 'Legatus of the XIVth Imperial Legion.',
    itemName: 'Gaius van Baelsar Card',
    itemId: 9816,
    icon: xivapiIcon('027000', '027605'),
    sourceCategories: ['NPC Duel', 'Duty / Raid Drop'],
    npcs: [
      { npcName: 'Imperial Deserter', zone: 'Mor Dhona', coords: 'X:21.9, Y:7.8', rules: ['Chaos', 'Reverse'] },
      { npcName: 'Swift', zone: "Ul'dah - Steps of Nald", coords: 'X:8.4, Y:8.9', rules: ['Roulette', 'Random'] },
    ],
    duties: ['The Praetorium'],
    packs: [],
    achievementsOrQuests: [],
  },
  {
    id: 58,
    cardNumber: 58,
    name: 'Shiva',
    stars: 4,
    cardType: 'Primal',
    stats: { top: 1, right: 8, bottom: 8, left: 8 },
    patch: '2.51',
    description: 'Lady of Frost invoked by Lady Iceheart.',
    itemName: 'Shiva Card',
    itemId: 10075,
    icon: xivapiIcon('027000', '027604'),
    sourceCategories: ['NPC Duel', 'Duty / Raid Drop'],
    npcs: [{ npcName: 'Tataru', zone: 'Mor Dhona', coords: 'X:22.1, Y:6.7', rules: ['Roulette', 'Same'] }],
    duties: ['Akh Afah Amphitheatre (Hard)', 'Akh Afah Amphitheatre (Extreme)'],
    packs: [],
    achievementsOrQuests: [],
  },
  {
    id: 62,
    cardNumber: 62,
    name: "Y'shtola",
    stars: 3,
    cardType: 'Scion',
    stats: { top: 7, right: 8, bottom: 4, left: 4 },
    patch: '2.51',
    description: 'Archon scholar of the Scions of the Seventh Dawn.',
    itemName: "Y'shtola Card",
    itemId: 10079,
    icon: xivapiIcon('027000', '027603'),
    sourceCategories: ['NPC Duel', 'MGP / Card Pack'],
    npcs: [
      { npcName: 'Baderon', zone: 'Limsa Lominsa Upper Decks', coords: 'X:11.6, Y:11.1', rules: ['All Open'] },
      { npcName: 'Lewena', zone: 'The Gold Saucer', coords: 'X:4.8, Y:6.1', rules: ['Order', 'Fallen Ace'] },
    ],
    duties: [],
    mgpCost: 20000,
    packs: [{ packName: 'Bronze Triad Card', mgpCost: 400, vendorLocation: 'Triple Triad Trader · The Gold Saucer (X:4.1, Y:7.4)' }],
    achievementsOrQuests: ['Triple Triad Trader (20,000 MGP)'],
  },
  {
    id: 69,
    cardNumber: 69,
    name: 'Bahamut',
    stars: 5,
    cardType: 'Primal',
    stats: { top: 9, right: 5, bottom: 9, left: 9 },
    patch: '2.51',
    description: 'Elder Primal imprisoned within Dalamud.',
    itemName: 'Bahamut Card',
    itemId: 10086,
    icon: xivapiIcon('027000', '027605'),
    sourceCategories: ['NPC Duel', 'Duty / Raid Drop'],
    npcs: [{ npcName: 'King Elmer III', zone: 'The Gold Saucer', coords: 'X:4.7, Y:7.2', rules: ['All Open', 'Plus'] }],
    duties: ['The Final Coil of Bahamut - Turn 4'],
    packs: [],
    achievementsOrQuests: [],
  },
  {
    id: 71,
    cardNumber: 71,
    name: 'Warrior of Light',
    stars: 5,
    cardType: 'Normal',
    stats: { top: 10, right: 6, bottom: 5, left: 9 },
    patch: '2.51',
    description: 'Crystal-chosen champion of light.',
    itemName: 'Warrior of Light Card',
    itemId: 10088,
    icon: xivapiIcon('027000', '027605'),
    sourceCategories: ['MGP / Card Pack'],
    npcs: [],
    duties: [],
    packs: [{ packName: 'Gold Triad Card', mgpCost: 2160, vendorLocation: 'Triple Triad Trader · The Gold Saucer (X:4.1, Y:7.4)' }],
    achievementsOrQuests: [],
  },
  {
    id: 77,
    cardNumber: 77,
    name: 'Cloud Strife',
    stars: 5,
    cardType: 'Normal',
    stats: { top: 9, right: 8, bottom: 3, left: 9 },
    patch: '2.51',
    description: 'Mercenary wielding the iconic Buster Sword.',
    itemName: 'Cloud Strife Card',
    itemId: 10094,
    icon: xivapiIcon('027000', '027605'),
    sourceCategories: ['MGP / Card Pack'],
    npcs: [],
    duties: [],
    mgpCost: 1000000,
    packs: [],
    achievementsOrQuests: ['Triple Triad Trader (1,000,000 MGP)'],
  },
  {
    id: 79,
    cardNumber: 79,
    name: 'Terra Branford',
    stars: 5,
    cardType: 'Normal',
    stats: { top: 10, right: 9, bottom: 2, left: 6 },
    patch: '2.51',
    description: 'Magitek-gifted heroine born of esper lineage.',
    itemName: 'Terra Branford Card',
    itemId: 10096,
    icon: xivapiIcon('027000', '027605'),
    sourceCategories: ['NPC Duel', 'Duty / Raid Drop'],
    npcs: [{ npcName: 'Lewena', zone: 'The Gold Saucer', coords: 'X:4.8, Y:6.1', rules: ['Order', 'Fallen Ace'] }],
    duties: ['The Dragon’s Neck'],
    packs: [],
    achievementsOrQuests: [],
  },
  {
    id: 80,
    cardNumber: 80,
    name: 'Squall Leonhart',
    stars: 5,
    cardType: 'Normal',
    stats: { top: 6, right: 10, bottom: 9, left: 2 },
    patch: '2.51',
    description: 'SeeD gunblade specialist.',
    itemName: 'Squall Leonhart Card',
    itemId: 10097,
    icon: xivapiIcon('027000', '027605'),
    sourceCategories: ['Achievement / Quest'],
    npcs: [],
    duties: [],
    packs: [],
    achievementsOrQuests: ['Achievement: Triple Triad Teamster (Win 300 Roulette matches)'],
  },
  {
    id: 81,
    cardNumber: 81,
    name: 'Zidane Tribal',
    stars: 5,
    cardType: 'Normal',
    stats: { top: 5, right: 8, bottom: 9, left: 9 },
    patch: '2.51',
    description: 'Dashing thief of the Tantalus Theater Troupe.',
    itemName: 'Zidane Tribal Card',
    itemId: 10098,
    icon: xivapiIcon('027000', '027605'),
    sourceCategories: ['MGP / Card Pack'],
    npcs: [],
    duties: [],
    packs: [{ packName: 'Gold Triad Card', mgpCost: 2160, vendorLocation: 'Triple Triad Trader · The Gold Saucer (X:4.1, Y:7.4)' }],
    achievementsOrQuests: [],
  },
  {
    id: 82,
    cardNumber: 82,
    name: 'Tidus',
    stars: 5,
    cardType: 'Normal',
    stats: { top: 9, right: 6, bottom: 8, left: 8 },
    patch: '2.51',
    description: 'Star player of the Zanarkand Abes.',
    itemName: 'Tidus Card',
    itemId: 10099,
    icon: xivapiIcon('027000', '027605'),
    sourceCategories: ['MGP / Card Pack'],
    npcs: [],
    duties: [],
    packs: [{ packName: 'Platinum Triad Card (Tournament Reward)', mgpCost: 0, vendorLocation: 'Triple Triad Tournament Prize' }],
    achievementsOrQuests: [],
  },
  {
    id: 104,
    cardNumber: 104,
    name: 'Estinien',
    stars: 4,
    cardType: 'Scion',
    stats: { top: 9, right: 4, bottom: 8, left: 6 },
    patch: '3.0',
    description: 'Azure Dragoon of Ishgard.',
    itemName: 'Estinien Card',
    itemId: 12193,
    icon: xivapiIcon('027000', '027604'),
    sourceCategories: ['NPC Duel'],
    npcs: [{ npcName: 'Gibrillont', zone: 'Foundation', coords: 'X:13.0, Y:11.8', rules: ['Reverse', 'Fallen Ace'] }],
    duties: ['The Aery'],
    packs: [],
    achievementsOrQuests: [],
  },
  {
    id: 125,
    cardNumber: 125,
    name: 'Thordan VII',
    stars: 5,
    cardType: 'Primal',
    stats: { top: 9, right: 9, bottom: 6, left: 7 },
    patch: '3.1',
    description: 'Archbishop transformed into the primal King Thordan.',
    itemName: 'Thordan VII Card',
    itemId: 13697,
    icon: xivapiIcon('027000', '027605'),
    sourceCategories: ['Duty / Raid Drop', 'MGP / Card Pack'],
    npcs: [{ npcName: 'Wandering Minstrel', zone: 'Mor Dhona', coords: 'X:21.7, Y:8.7', rules: ['Roulette', 'Chaos'] }],
    duties: ["The Singularity Reactor", "The Minstrel's Ballad: Thordan's Reign"],
    packs: [{ packName: 'Dream Triad Card', mgpCost: 2400, vendorLocation: 'Triple Triad Trader · The Gold Saucer (X:4.1, Y:7.4)' }],
    achievementsOrQuests: [],
  },
  {
    id: 165,
    cardNumber: 165,
    name: 'Hien',
    stars: 5,
    cardType: 'Normal',
    stats: { top: 9, right: 9, bottom: 7, left: 6 },
    patch: '4.0',
    description: 'Lord of Doma and liberator of Yanxia.',
    itemName: 'Hien Card',
    itemId: 19956,
    icon: xivapiIcon('027000', '027605'),
    sourceCategories: ['NPC Duel', 'MGP / Card Pack'],
    npcs: [
      { npcName: 'Kienkan Attendant', zone: 'The Doman Enclave', coords: 'X:5.4, Y:5.6', rules: ['Plus', 'Ascension'] },
    ],
    duties: [],
    packs: [{ packName: 'Imperial Triad Card', mgpCost: 2880, vendorLocation: 'Triple Triad Trader · The Gold Saucer (X:4.1, Y:7.4)' }],
    achievementsOrQuests: [],
  },
  {
    id: 221,
    cardNumber: 221,
    name: 'Noctis Lucis Caelum',
    stars: 5,
    cardType: 'Normal',
    stats: { top: 9, right: 9, bottom: 8, left: 4 },
    patch: '4.57',
    description: 'Crown Prince of the Kingdom of Lucis.',
    itemName: 'Noctis Lucis Caelum Card',
    itemId: 24886,
    icon: xivapiIcon('027000', '027605'),
    sourceCategories: ['MGP / Card Pack'],
    npcs: [],
    duties: [],
    mgpCost: 10000,
    packs: [],
    achievementsOrQuests: ['Event / Gold Saucer Trader (10,000 MGP during A Nocturne for Heroes)'],
  },
  {
    id: 263,
    cardNumber: 263,
    name: 'Emet-Selch',
    stars: 5,
    cardType: 'Normal',
    stats: { top: 9, right: 4, bottom: 9, left: 9 },
    patch: '5.0',
    description: 'Architect of the Garlean Empire and Unsundered Ascian.',
    itemName: 'Emet-Selch Card',
    itemId: 27770,
    icon: xivapiIcon('027000', '027605'),
    sourceCategories: ['Duty / Raid Drop', 'NPC Duel'],
    npcs: [{ npcName: 'Chai-Nuzz', zone: 'Eulmore', coords: 'X:11.6, Y:11.9', rules: ['Roulette', 'Same'] }],
    duties: ['The Dying Gasp', 'The Minstrel’s Ballad: Hades’s Elegy'],
    packs: [],
    achievementsOrQuests: [],
  },
  {
    id: 283,
    cardNumber: 283,
    name: "G'raha Tia",
    stars: 5,
    cardType: 'Scion',
    stats: { top: 9, right: 9, bottom: 8, left: 5 },
    patch: '5.3',
    description: 'Crystal Exarch and Scion scholar of the Crystal Tower.',
    itemName: "G'raha Tia Card",
    itemId: 31131,
    icon: xivapiIcon('027000', '027605'),
    sourceCategories: ['NPC Duel'],
    npcs: [{ npcName: 'Vath Storyteller', zone: 'The Crystarium', coords: 'X:10.3, Y:13.2', rules: ['All Open', 'Fallen Ace'] }],
    duties: ['The Heroes’ Gauntlet'],
    packs: [],
    achievementsOrQuests: [],
  },
  {
    id: 312,
    cardNumber: 312,
    name: 'Shadowbringers Milestone (312 Cards)',
    stars: 5,
    cardType: 'Normal',
    stats: { top: 9, right: 9, bottom: 9, left: 5 },
    patch: '5.5',
    description: 'Keystone 312 milestone required for the Magicked Card / Cardian mount achievement.',
    itemName: 'Phlegethon Card',
    icon: xivapiIcon('027000', '027605'),
    sourceCategories: ['Duty / Raid Drop', 'Achievement / Quest'],
    npcs: [],
    duties: ['Labyrinth of the Ancients'],
    packs: [],
    achievementsOrQuests: ['Mount Milestone #312: A Card in the Hand'],
  },
  {
    id: 344,
    cardNumber: 344,
    name: 'Meteion',
    stars: 5,
    cardType: 'Normal',
    stats: { top: 10, right: 4, bottom: 9, left: 8 },
    patch: '6.0',
    description: 'Entelechy messenger sent to the stars by Hermes.',
    itemName: 'Meteion Card',
    itemId: 35867,
    icon: xivapiIcon('027000', '027605'),
    sourceCategories: ['Duty / Raid Drop', 'NPC Duel'],
    npcs: [{ npcName: 'Kril', zone: 'Elpis', coords: 'X:24.3, Y:23.0', rules: ['Roulette', 'Chaos'] }],
    duties: ['The Final Day', "The Minstrel's Ballad: Endsinger's Aria"],
    packs: [],
    achievementsOrQuests: [],
  },
  {
    id: 401,
    cardNumber: 401,
    name: 'Wuk Lamat',
    stars: 5,
    cardType: 'Normal',
    stats: { top: 9, right: 9, bottom: 8, left: 6 },
    patch: '7.0',
    description: 'Vow of Resolve of Tuliyollal.',
    itemName: 'Wuk Lamat Card',
    icon: xivapiIcon('027000', '027605'),
    sourceCategories: ['NPC Duel', 'Achievement / Quest'],
    npcs: [{ npcName: 'Rral Wuruq', zone: 'Tuliyollal', coords: 'X:13.6, Y:12.4', rules: ['All Open', 'Plus'] }],
    duties: [],
    packs: [],
    achievementsOrQuests: ['Dawntrail Main Scenario Progression'],
  },
  {
    id: 412,
    cardNumber: 412,
    name: 'Valigarmanda',
    stars: 5,
    cardType: 'Primal',
    stats: { top: 9, right: 8, bottom: 9, left: 6 },
    patch: '7.0',
    description: 'Tural Vidraal sealed atop Worqor Lar Dor.',
    itemName: 'Valigarmanda Card',
    icon: xivapiIcon('027000', '027605'),
    sourceCategories: ['Duty / Raid Drop'],
    npcs: [],
    duties: ['Worqor Lar Dor', 'Worqor Lar Dor (Extreme)'],
    packs: [],
    achievementsOrQuests: [],
  },
  {
    id: 422,
    cardNumber: 422,
    name: 'Queen Eternal',
    stars: 5,
    cardType: 'Primal',
    stats: { top: 9, right: 9, bottom: 5, left: 9 },
    patch: '7.0',
    description: 'Manifested sovereign memory of Alexandria.',
    itemName: 'Queen Eternal Card',
    icon: xivapiIcon('027000', '027605'),
    sourceCategories: ['Duty / Raid Drop'],
    npcs: [],
    duties: ['The Interphos', "The Minstrel's Ballad: Sphene's Burden"],
    packs: [],
    achievementsOrQuests: [],
  },
];

const TRIAD_CATALOG_STORAGE_KEY = 'ffxiv_triple_triad_catalog_v1';
const TRIAD_CATALOG_TTL_MS = 24 * 60 * 60 * 1000;
let memoryTriadCatalog: CachedTripleTriadCatalog | null = null;

function inferSourcesFromFfxivCollect(raw: any): {
  sourceCategories: TripleTriadSourceCategory[];
  npcs: TripleTriadNpcSource[];
  duties: string[];
  mgpCost?: number;
  packs: TripleTriadPackSource[];
  achievementsOrQuests: string[];
} {
  const categories = new Set<TripleTriadSourceCategory>();
  const npcs: TripleTriadNpcSource[] = [];
  const duties: string[] = [];
  const packs: TripleTriadPackSource[] = [];
  const achievementsOrQuests: string[] = [];
  let mgpCost: number | undefined;

  const rawSources = raw?.sources;

  if (Array.isArray(rawSources)) {
    for (const src of rawSources) {
      if (!src) continue;
      const typeLower = String(src.type || '').toLowerCase();
      const text = String(src.text || '').trim();

      if (typeLower === 'npc' || src.npc) {
        categories.add('NPC Duel');
        const n = src.npc || {};
        const npcName = String(n.name || text || 'Triple Triad NPC').trim();
        const zone = String(n.location?.name || n.location || n.region || 'Eorzea').trim();
        const coords = String(n.coordinates || (n.x && n.y ? `X:${n.x}, Y:${n.y}` : 'See Map')).trim();
        const rules = Array.isArray(n.rules)
          ? n.rules.map((r: any) => (typeof r === 'string' ? r : String(r?.name || ''))).filter(Boolean)
          : [];
        npcs.push({
          npcName,
          zone,
          coords,
          rules: rules.length > 0 ? rules : ['Regional Rules'],
          unlockQuest: n.quest?.name || undefined,
        });
      } else if (typeLower === 'pack' || typeLower === 'packet' || src.pack) {
        categories.add('MGP / Card Pack');
        const p = src.pack || {};
        const costMatch = text.match(/([\d,]+)\s*MGP/i);
        const cost = Number(p.cost) || (costMatch ? Number(costMatch[1].replace(/,/g, '')) : 0);
        packs.push({
          packName: String(p.name || text || 'Triad Card Pack').trim(),
          mgpCost: cost,
          vendorLocation: 'Triple Triad Trader · The Gold Saucer (X:4.1, Y:7.4)',
        });
      } else if (typeLower === 'purchase' || typeLower === 'mgp' || /\bmgp\b/i.test(text)) {
        categories.add('MGP / Card Pack');
        const costMatch = text.match(/([\d,]+)\s*MGP/i);
        if (costMatch) {
          mgpCost = Number(costMatch[1].replace(/,/g, ''));
        }
        if (text) achievementsOrQuests.push(text);
      } else if (typeLower === 'achievement' || typeLower === 'achievements' || typeLower === 'quest') {
        categories.add('Achievement / Quest');
        if (text) achievementsOrQuests.push(text);
      } else {
        categories.add('Duty / Raid Drop');
        if (text) duties.push(text);
      }
    }
  } else if (rawSources && typeof rawSources === 'object') {
    if (Array.isArray(rawSources.npcs)) {
      for (const n of rawSources.npcs) {
        categories.add('NPC Duel');
        const rules = Array.isArray(n?.rules)
          ? n.rules.map((r: any) => (typeof r === 'string' ? r : String(r?.name || ''))).filter(Boolean)
          : [];
        npcs.push({
          npcName: String(n?.name || 'Triple Triad NPC'),
          zone: String(n?.location?.name || n?.location || 'Eorzea'),
          coords: n?.x && n?.y ? `X:${n.x}, Y:${n.y}` : String(n?.coordinates || 'See Map'),
          rules: rules.length > 0 ? rules : ['Regional Rules'],
          unlockQuest: n?.quest?.name || undefined,
        });
      }
    }
    if (Array.isArray(rawSources.drops)) {
      for (const d of rawSources.drops) {
        categories.add('Duty / Raid Drop');
        const label = typeof d === 'string' ? d : String(d?.name || d?.text || '').trim();
        if (label) duties.push(label);
      }
    }
    if (Array.isArray(rawSources.packs)) {
      for (const p of rawSources.packs) {
        categories.add('MGP / Card Pack');
        packs.push({
          packName: String(p?.name || 'Triad Card Pack'),
          mgpCost: Number(p?.cost) || 0,
          vendorLocation: 'Triple Triad Trader · The Gold Saucer (X:4.1, Y:7.4)',
        });
      }
    }
    if (rawSources.purchase) {
      categories.add('MGP / Card Pack');
      const val = Number(rawSources.purchase);
      if (Number.isFinite(val) && val > 0) mgpCost = val;
    }
    if (Array.isArray(rawSources.achievements)) {
      for (const a of rawSources.achievements) {
        categories.add('Achievement / Quest');
        const label = typeof a === 'string' ? a : String(a?.name || a?.text || '').trim();
        if (label) achievementsOrQuests.push(label);
      }
    }
  }

  if (categories.size === 0) {
    categories.add('NPC Duel');
  }

  return {
    sourceCategories: Array.from(categories),
    npcs,
    duties,
    mgpCost,
    packs,
    achievementsOrQuests,
  };
}

export function normalizeFfxivCollectCard(raw: any): TripleTriadCardDef | null {
  if (!raw || typeof raw !== 'object') return null;
  const id = Number(raw.id);
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!Number.isFinite(id) || id <= 0 || !name) return null;

  const cardNumber = Number(raw.no ?? raw.number ?? raw.order ?? id) || id;
  const starsRaw = Number(raw.stars ?? 1);
  const stars = (starsRaw >= 1 && starsRaw <= 5 ? Math.floor(starsRaw) : 1) as 1 | 2 | 3 | 4 | 5;

  const statsSource = raw.stats?.numeric || raw.stats?.formatted || raw.stats || {};
  const stats = {
    top: parseTriadStat(statsSource.top),
    right: parseTriadStat(statsSource.right),
    bottom: parseTriadStat(statsSource.bottom),
    left: parseTriadStat(statsSource.left),
  };

  const itemName =
    typeof raw.item === 'string' && raw.item.trim()
      ? raw.item.trim()
      : typeof raw.item?.name === 'string' && raw.item.name.trim()
      ? raw.item.name.trim()
      : `${name} Card`;

  const parsedSources = inferSourcesFromFfxivCollect(raw);

  return {
    id,
    cardNumber,
    name,
    stars,
    cardType: normalizeCardType(raw.type),
    stats,
    patch: typeof raw.patch === 'string' ? raw.patch : undefined,
    description: typeof raw.description === 'string' ? raw.description : undefined,
    icon: typeof raw.icon === 'string' ? raw.icon : xivapiIcon('027000', `02760${stars}`),
    image: typeof raw.image === 'string' ? raw.image : undefined,
    itemName,
    itemId: typeof raw.item?.id === 'number' ? raw.item.id : undefined,
    ...parsedSources,
  };
}

export function loadCachedTripleTriadCatalog(): CachedTripleTriadCatalog | null {
  if (memoryTriadCatalog) return memoryTriadCatalog;
  try {
    const raw = safeGetItem(TRIAD_CATALOG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.cards)) return null;
    memoryTriadCatalog = {
      updatedAt: Number(parsed.updatedAt) || 0,
      cards: parsed.cards,
    };
    return memoryTriadCatalog;
  } catch {
    return null;
  }
}

export async function fetchMasterTripleTriadCatalog(): Promise<{
  cards: TripleTriadCardDef[];
  updatedAt: number;
  fromCache: boolean;
}> {
  const cached = loadCachedTripleTriadCatalog();
  if (
    cached &&
    cached.cards.length >= 200 &&
    Date.now() - cached.updatedAt < TRIAD_CATALOG_TTL_MS
  ) {
    return { cards: cached.cards, updatedAt: cached.updatedAt, fromCache: true };
  }

  try {
    const res = await fetch('https://ffxivcollect.com/api/triad/cards', {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`FFXIV Collect returned HTTP ${res.status}`);
    }
    const json = await res.json();
    const rawList = Array.isArray(json?.results) ? json.results : Array.isArray(json) ? json : [];
    const mergedByNum = new Map<number, TripleTriadCardDef>();
    for (const curated of CURATED_TRIPLE_TRIAD_CARDS) {
      mergedByNum.set(curated.cardNumber, curated);
    }
    for (const row of rawList) {
      const normalized = normalizeFfxivCollectCard(row);
      if (normalized) {
        const existing = mergedByNum.get(normalized.cardNumber);
        if (existing) {
          mergedByNum.set(normalized.cardNumber, {
            ...existing,
            ...normalized,
            icon: normalized.icon || existing.icon,
            image: normalized.image || existing.image,
            itemId: normalized.itemId || existing.itemId,
            npcs: normalized.npcs.length > 0 ? normalized.npcs : existing.npcs,
            duties: normalized.duties.length > 0 ? normalized.duties : existing.duties,
            packs: normalized.packs.length > 0 ? normalized.packs : existing.packs,
            achievementsOrQuests:
              normalized.achievementsOrQuests.length > 0
                ? normalized.achievementsOrQuests
                : existing.achievementsOrQuests,
          });
        } else {
          mergedByNum.set(normalized.cardNumber, normalized);
        }
      }
    }
    const cards = Array.from(mergedByNum.values()).sort(
      (a, b) => a.cardNumber - b.cardNumber || a.id - b.id
    );
    if (cards.length > 0) {
      const updatedAt = Date.now();
      memoryTriadCatalog = { updatedAt, cards };
      try {
        safeSetItem(TRIAD_CATALOG_STORAGE_KEY, JSON.stringify(memoryTriadCatalog));
      } catch {
        // ignore storage quota errors
      }
      return { cards, updatedAt, fromCache: false };
    }
  } catch {
    if (cached && cached.cards.length > 0) {
      return { cards: cached.cards, updatedAt: cached.updatedAt, fromCache: true };
    }
  }

  return {
    cards: CURATED_TRIPLE_TRIAD_CARDS,
    updatedAt: Date.now(),
    fromCache: true,
  };
}

// ---------------------------------------------------------------------------
// Section 2: MGP & Gold Saucer Weekly Reset, Achievements & Prize Catalog
// ---------------------------------------------------------------------------

export const GOLD_SAUCER_WEEKLY_ACTIVITIES: GoldSaucerWeeklyActivity[] = [
  {
    id: 'fashion_report',
    title: 'Fashion Report',
    resetSchedule: 'Fri 1:00 AM PDT – Tue Weekly Reset',
    rewardSummary: '10,000 MGP (Participate) + 50,000 MGP (80+ Score)',
    details: 'Present themed glamour to Masked Rose at Wonder Square (X:7.2, Y:7.4). Scoring 80+ grants 60,000 MGP total (69,000 MGP with VIP Card / FC buff); scoring 100 unlocks the Fashion Leader title.',
  },
  {
    id: 'jumbo_cactpot',
    title: 'Jumbo Cactpot',
    resetSchedule: 'Weekly Draw · Saturdays 8:00 PM ST',
    rewardSummary: 'Up to 1,000,000+ MGP Jackpot + Early Bird Bonus',
    details: 'Purchase up to 3 four-digit tickets at the Cactpot Board (X:8.5, Y:5.9). Claiming within 1 hour of the weekly drawing grants the Early Bird MGP bonus.',
  },
  {
    id: 'mini_cactpot',
    title: 'Mini Cactpot',
    resetSchedule: 'Daily Reset · 3 Tickets / Day',
    rewardSummary: 'Up to 10,000 MGP per Line (1-2-3 Sum = 6)',
    details: 'Speak with the Mini Cactpot Broker (X:5.0, Y:6.4) for 3 daily scratch-off boards. Prioritize completing the 1-2-3 row/column/diagonal for 10,000 MGP.',
  },
  {
    id: 'challenge_log',
    title: 'Gold Saucer Challenge Log',
    resetSchedule: 'Weekly Tuesday Reset',
    rewardSummary: '75,000+ Guaranteed Weekly MGP',
    details: 'Complete 5 GATEs, 10 Triple Triad matches, 3/20 Chocobo Races, 5 Lord of Verminion matches (stage 2/4 CPU counts!), and 3 Mini Cactpots + 2 Doman Mahjong games.',
  },
];

export const GOLD_SAUCER_ACHIEVEMENTS: GoldSaucerAchievementDef[] = [
  {
    id: 'ach_fashion_leader',
    category: 'Fashion Report',
    name: 'Fashionable',
    requirement: 'Achieve a perfect score of 100 points in Masked Rose’s weekly Fashion Report.',
    rewardTitle: 'Fashion Leader',
    achievementPatterns: ['fashionable', 'perfect 100'],
    titlePatterns: ['fashion leader'],
  },
  {
    id: 'ach_jumbo_cactpot',
    category: 'Cactpot',
    name: 'Work Smarter, Not Harder',
    requirement: 'Earn a cumulative total of 1,000,000 MGP from the Jumbo Cactpot.',
    rewardTitle: 'Moneybags',
    achievementPatterns: ['work smarter, not harder'],
    titlePatterns: ['moneybags'],
  },
  {
    id: 'ach_gates_high_roller',
    category: 'GATEs',
    name: 'How I Learned to Stop Worrying and Love the Saucer',
    requirement: 'Complete the Gold Saucer meta-achievement spanning GATEs, Cactpot, and attractions.',
    rewardTitle: 'High Roller',
    achievementPatterns: ['stop worrying and love the saucer'],
    titlePatterns: ['high roller'],
  },
  {
    id: 'ach_verminion',
    category: 'Lord of Verminion',
    name: 'A Load of Verminion IV',
    requirement: 'Achieve 300 player battle victories in Lord of Verminion.',
    rewardTitle: 'Lord of Verminion / Lady of Verminion',
    achievementPatterns: ['load of verminion iv'],
    titlePatterns: ['lord of verminion', 'lady of verminion'],
  },
  {
    id: 'ach_mahjong',
    category: 'Mahjong',
    name: 'Tile and Error III',
    requirement: 'Reach a Doman Mahjong rank rating of 2,000 or higher.',
    rewardTitle: 'Mahjong Master',
    achievementPatterns: ['tile and error iii'],
    titlePatterns: ['mahjong master'],
  },
  {
    id: 'ach_cardian_mount',
    category: 'Triple Triad',
    name: 'A Card in the Hand',
    requirement: 'Obtain Triple Triad cards #001 through #312 (312 unique cards) for the Cardian / Magicked Card mount.',
    rewardItem: 'Magicked Card (Cardian Mount)',
    achievementPatterns: ['a card in the hand'],
    questIds: [69693],
  },
];

export const GOLD_SAUCER_PRIZE_CATALOG: GoldSaucerPrizeDef[] = [
  {
    id: 'prize_blackjack',
    name: 'Blackjack',
    itemName: 'Blackjack Identification Key',
    category: 'Mount',
    mgpCost: 4000000,
    vendor: 'Gold Saucer Attendant (Prize Claim)',
    coords: 'The Gold Saucer (X:5.1, Y:6.6)',
    itemId: 38922,
    icon: xivapiIcon('068000', '068482'),
  },
  {
    id: 'prize_sabotender',
    name: 'Sabotender Emperador',
    itemName: 'Sabotender Emperador Horn',
    category: 'Mount',
    mgpCost: 2000000,
    vendor: 'Gold Saucer Attendant (Prize Claim)',
    coords: 'The Gold Saucer (X:5.1, Y:6.6)',
    itemId: 24831,
    icon: xivapiIcon('068000', '068381'),
  },
  {
    id: 'prize_fenrir',
    name: 'Fenrir',
    itemName: 'Fenrir Horn',
    category: 'Mount',
    mgpCost: 1000000,
    vendor: 'Gold Saucer Attendant (Prize Claim)',
    coords: 'The Gold Saucer (X:5.1, Y:6.6)',
    itemId: 10114,
    icon: xivapiIcon('068000', '068159'),
  },
  {
    id: 'prize_archon_throne',
    name: 'Archon Throne',
    itemName: 'Archon Throne',
    category: 'Mount',
    mgpCost: 750000,
    vendor: 'Gold Saucer Attendant (Prize Claim)',
    coords: 'The Gold Saucer (X:5.1, Y:6.6)',
    itemId: 20591,
    icon: xivapiIcon('068000', '068341'),
  },
  {
    id: 'prize_korpokkur',
    name: 'Korpokkur Kolossus',
    itemName: 'Korpokkur Kolossus Horn',
    category: 'Mount',
    mgpCost: 750000,
    vendor: 'Gold Saucer Attendant (Prize Claim)',
    coords: 'The Gold Saucer (X:5.1, Y:6.6)',
    itemId: 22364,
    icon: xivapiIcon('068000', '068356'),
  },
  {
    id: 'prize_typhon',
    name: 'Typhon',
    itemName: 'Typhon Horn',
    category: 'Mount',
    mgpCost: 750000,
    vendor: 'Gold Saucer Attendant (Prize Claim)',
    coords: 'The Gold Saucer (X:5.1, Y:6.6)',
    itemId: 16918,
    icon: xivapiIcon('068000', '068304'),
  },
  {
    id: 'prize_adamantoise',
    name: 'Adamantoise',
    itemName: 'Adamantoise Whistle',
    category: 'Mount',
    mgpCost: 200000,
    vendor: 'Gold Saucer Attendant (Prize Claim)',
    coords: 'The Gold Saucer (X:5.1, Y:6.6)',
    itemId: 10113,
    icon: xivapiIcon('068000', '068160'),
  },
  {
    id: 'prize_angel_wings',
    name: 'Angel Wings',
    itemName: 'Angel Wings',
    category: 'Fashion Accessory',
    mgpCost: 500000,
    vendor: 'Gold Saucer Attendant (Prize Claim)',
    coords: 'The Gold Saucer (X:5.1, Y:6.6)',
    itemId: 33669,
    icon: xivapiIcon('059000', '059202'),
  },
  {
    id: 'prize_gambler_set',
    name: "Gambler's Attire (Set)",
    itemName: "Gambler's Trenchcoat",
    category: 'Glamour',
    mgpCost: 200000,
    costNote: '100k Coat · 30k Gloves · 40k Trousers · 30k Boots',
    vendor: 'Gold Saucer Attendant (Prize Claim)',
    coords: 'The Gold Saucer (X:5.1, Y:6.6)',
    itemId: 10035,
    icon: xivapiIcon('042000', '042514'),
  },
  {
    id: 'prize_cactuar_pajamas',
    name: 'Cactuar Pajamas',
    itemName: 'Cactuar Pajama Shirt',
    category: 'Glamour',
    mgpCost: null,
    costNote: 'Crafted (WVR) / Market Board · Popular Fashion Report Staple',
    vendor: 'Weaver Master Craft / Treasure Map Cloth',
    coords: 'Gold Saucer / Market Board',
    unlockNote: 'Checks inventory, Glamour Dresser, and Armoire for Cactuar Pajama Shirt / Bottoms.',
    icon: xivapiIcon('042000', '042964'),
  },
  {
    id: 'prize_lexen_tails',
    name: 'Modern Aesthetics - Lexen-tails',
    itemName: 'Modern Aesthetics - Lexen-tails',
    category: 'Hairstyle',
    mgpCost: 50000,
    vendor: 'Gold Saucer Attendant (Prize Claim)',
    coords: 'The Gold Saucer (X:5.1, Y:6.6)',
    unlockNote: 'Requires Return to Ivalice quest "The City of Lost Angels".',
    itemId: 24234,
    icon: xivapiIcon('026000', '026048'),
  },
  {
    id: 'prize_great_lengths',
    name: 'Modern Aesthetics - Great Lengths',
    itemName: 'Modern Aesthetics - Great Lengths',
    category: 'Hairstyle',
    mgpCost: 30000,
    vendor: 'Gold Saucer Attendant (Prize Claim)',
    coords: 'The Gold Saucer (X:5.1, Y:6.6)',
    itemId: 19986,
    icon: xivapiIcon('026000', '026048'),
  },
  {
    id: 'prize_curls',
    name: 'Modern Aesthetics - Curls',
    itemName: 'Modern Aesthetics - Curls',
    category: 'Hairstyle',
    mgpCost: 9600,
    vendor: 'Gold Saucer Attendant (Prize Claim)',
    coords: 'The Gold Saucer (X:5.1, Y:6.6)',
    itemId: 10052,
    icon: xivapiIcon('026000', '026048'),
  },
  {
    id: 'prize_ponytails',
    name: 'Modern Aesthetics - Ponytails',
    itemName: 'Modern Aesthetics - Ponytails',
    category: 'Hairstyle',
    mgpCost: 8000,
    vendor: 'Gold Saucer Attendant (Prize Claim)',
    coords: 'The Gold Saucer (X:5.1, Y:6.6)',
    itemId: 10053,
    icon: xivapiIcon('026000', '026048'),
  },
  {
    id: 'prize_rainmaker',
    name: 'Modern Aesthetics - Rainmaker',
    itemName: 'Modern Aesthetics - Rainmaker',
    category: 'Hairstyle',
    mgpCost: 5000,
    vendor: 'Modern Aesthetics Saleswoman',
    coords: 'The Gold Saucer (X:5.4, Y:6.5)',
    itemId: 15810,
    icon: xivapiIcon('026000', '026048'),
  },
  {
    id: 'prize_black_coeurl',
    name: 'Black Coeurl',
    itemName: 'Black Coeurl',
    category: 'Minion',
    mgpCost: 20000,
    vendor: 'Minion Trader / Prize Claim',
    coords: 'Minion Square (X:7.7, Y:6.9)',
    itemId: 10099,
    icon: xivapiIcon('059000', '059499'),
  },
  {
    id: 'prize_water_imp',
    name: 'Water Imp',
    itemName: 'Water Imp',
    category: 'Minion',
    mgpCost: 10000,
    vendor: 'Minion Trader / Prize Claim',
    coords: 'Minion Square (X:7.7, Y:6.9)',
    itemId: 10100,
    icon: xivapiIcon('059000', '059498'),
  },
  {
    id: 'prize_heavy_hatchling',
    name: 'Heavy Hatchling',
    itemName: 'Heavy Hatchling',
    category: 'Minion',
    mgpCost: 20000,
    vendor: 'Minion Trader / Prize Claim',
    coords: 'Minion Square (X:7.7, Y:6.9)',
    itemId: 10101,
    icon: xivapiIcon('059000', '059500'),
  },
];

// ---------------------------------------------------------------------------
// Section 3: Chocobo Racing Milestones, Pedigree 1-9 & Rating Class Reference
// ---------------------------------------------------------------------------

export const CHOCOBO_RACING_MILESTONES: ChocoboMilestoneDef[] = [
  {
    id: 'choco_pedigree_9',
    name: 'Pedigree Champ',
    category: 'Lineage & Breeding',
    requirement: 'Breed and register a racing chocobo of Pedigree 9.',
    rewardItem: 'Racing Chocobo Mask',
    achievementPatterns: ['pedigree champ'],
    itemPatterns: ['racing chocobo mask'],
  },
  {
    id: 'choco_trainer',
    name: 'Training Day',
    category: 'Peak Rating',
    requirement: 'Train a racing chocobo to a Rating of 285 or higher.',
    rewardTitle: 'Chocobo Trainer',
    achievementPatterns: ['training day'],
    titlePatterns: ['chocobo trainer'],
  },
  {
    id: 'choco_300_wins',
    name: 'Off to the Races III / Choco-champion',
    category: 'Sanctioned Races',
    requirement: 'Complete 300 sanctioned Chocobo Races (Senior Jockey) or 500 Wins.',
    rewardTitle: 'Senior Jockey / Jockey',
    achievementPatterns: ['off to the races iii', 'choco-champion'],
    titlePatterns: ['senior jockey', 'veteran jockey', 'jockey'],
  },
  {
    id: 'choco_challenges',
    name: 'Ride to the Challenge',
    category: 'Chocobo Challenges',
    requirement: 'Clear all 15 Chocobo Racing Challenge courses in Chocobo Square.',
    rewardItem: 'Race Barding / Sovereign Barding',
    achievementPatterns: ['ride to the challenge'],
    itemPatterns: ['race barding', 'sovereign barding'],
  },
  {
    id: 'choco_sovereign_barding',
    name: 'Sovereign Barding',
    category: 'Gold Saucer Barding',
    requirement: 'Acquire Sovereign Barding in inventory or companion barding unlocks.',
    rewardItem: 'Sovereign Barding',
    achievementPatterns: ['sovereign barding'],
    itemPatterns: ['sovereign barding'],
  },
];

export const CHOCOBO_RATING_CLASSES: ChocoboRatingClassRow[] = [
  { ratingClass: 'Maiden', ratingRange: '1 – 20', recommendedPedigree: 'Pedigree 1 (Starter)', mgpAndExpNote: 'Entry bracket · Fast rank-ups to Rank 40', breedingNote: 'Starter chocobo begins here; retire at Rank 40+ to unlock Covering.' },
  { ratingClass: 'R-40', ratingRange: '21 – 40', recommendedPedigree: 'Pedigree 1–2', mgpAndExpNote: 'Low MGP & EXP · Tranqil Path / Sagolii', breedingNote: 'Purchase Grade 1–2 Covering Permits if mate has strong 3★–4★ stars.' },
  { ratingClass: 'R-60', ratingRange: '41 – 60', recommendedPedigree: 'Pedigree 2–3', mgpAndExpNote: 'Costa del Sol tracks unlock', breedingNote: 'Retire at Rank 40 min; save Grade 2–3 feeds until Pedigree 7–9.' },
  { ratingClass: 'R-80', ratingRange: '61 – 80', recommendedPedigree: 'Pedigree 3–4', mgpAndExpNote: 'Steady EXP curve for breeding runs', breedingNote: 'Breed two retired Rank 40 birds via Fledgling registration at Bentbranch.' },
  { ratingClass: 'R-100', ratingRange: '81 – 100', recommendedPedigree: 'Pedigree 4–5', mgpAndExpNote: 'Mid-tier MGP · Challenge 1–3 viable', breedingNote: 'Inherited parent star ratings average randomly across 50/50 lineage.' },
  { ratingClass: 'R-120', ratingRange: '101 – 120', recommendedPedigree: 'Pedigree 5–6', mgpAndExpNote: 'Higher frenzy/weather hazard density', breedingNote: 'Target Super Sprint or Choco Cure III hereditary abilities.' },
  { ratingClass: 'R-140', ratingRange: '121 – 140', recommendedPedigree: 'Pedigree 6–7', mgpAndExpNote: 'Strong EXP per race', breedingNote: 'Retire immediately at Rank 40 if aiming strictly for Pedigree 9.' },
  { ratingClass: 'R-160', ratingRange: '141 – 160', recommendedPedigree: 'Pedigree 7', mgpAndExpNote: 'Challenge 6–8 bracket', breedingNote: 'Keep retired high-star parents on standby (up to 10 coverings each).' },
  { ratingClass: 'R-180', ratingRange: '161 – 180', recommendedPedigree: 'Pedigree 7–8', mgpAndExpNote: 'High MGP payout on 1st place', breedingNote: 'Combine 4★ Stamina + 4★ Max Speed lines to push Pedigree 8.' },
  { ratingClass: 'R-200', ratingRange: '181 – 200', recommendedPedigree: 'Pedigree 8–9', mgpAndExpNote: 'Pre-endgame Sagolii sprints', breedingNote: 'Pedigree 9 fledgling unlocks the Pedigree Champ achievement.' },
  { ratingClass: 'R-220', ratingRange: '201 – 220', recommendedPedigree: 'Pedigree 9', mgpAndExpNote: 'R-220 Challenge readiness', breedingNote: 'Start investing Grade 3 Feeds (Max Speed / Endurance / Stamina).' },
  { ratingClass: 'R-240', ratingRange: '221 – 240', recommendedPedigree: 'Pedigree 9 (Mid Rank)', mgpAndExpNote: 'Challenge 11–13 clearable', breedingNote: 'Train every rank-up (up to 50 training sessions total by Rank 50).' },
  { ratingClass: 'R-260', ratingRange: '241 – 260', recommendedPedigree: 'Pedigree 9 (High Stars)', mgpAndExpNote: 'High-stakes Sagolii Road farming', breedingNote: 'Balance Stamina (450+) with Max Speed & Endurance for Sagolii.' },
  { ratingClass: 'R-280', ratingRange: '261 – 280', recommendedPedigree: 'Pedigree 9 (18–20★)', mgpAndExpNote: 'Approaching 285 Rating milestone', breedingNote: 'Push past Rank 46–50 to cross Rating 285 for Chocobo Trainer.' },
  { ratingClass: 'R-300', ratingRange: '281 – 300', recommendedPedigree: 'Pedigree 9 (All 4★)', mgpAndExpNote: 'Maximum class · 1,000+ MGP / win', breedingNote: 'Requires Pedigree 9 + Rank 50 + near-perfect 4★ stats across all 5 attributes.' },
];

export const CHOCOBO_RACING_SUPPLIES: ChocoboRacingSupplyDef[] = [
  {
    id: 'supply_covering_permit',
    name: 'Racing Chocobo Covering Permit',
    category: 'Covering Permit',
    matchNames: [
      'covering permit',
      'grade 1 covering permit',
      'grade 2 covering permit',
      'grade 3 covering permit',
      'grade 4 covering permit',
      'grade 5 covering permit',
      'grade 6 covering permit',
      'grade 7 covering permit',
      'grade 8 covering permit',
      'grade 9 covering permit',
      'racing chocobo covering permit',
    ],
    purpose: 'Purchased with MGP from Race Chocobo Trainer at Chocobo Square (X:6.1, Y:4.7) for breeding.',
  },
  {
    id: 'supply_registration',
    name: 'Racing Chocobo Registration',
    category: 'Covering Permit',
    matchNames: ['racing chocobo registration', 'retired chocobo registration', 'fledgling chocobo registration'],
    purpose: 'Registration certificate held in bags for maiden, fledgling, or retired breeding stock.',
  },
  {
    id: 'supply_g3_feed',
    name: 'Grade 3 Chocobo Feed (Speed / Stamina / Endurance)',
    category: 'Grade 3 Feed',
    matchNames: [
      'grade 3 sylkis feed',
      'grade 3 mimett feed',
      'grade 3 tantalplant feed',
      'grade 3 pahsana feed',
      'grade 3 curiel feed',
      'grade 3 chocobo feed',
    ],
    purpose: 'Save for Pedigree 9 birds (+15 stat points per training session; up to 50 sessions).',
  },
  {
    id: 'supply_g2_feed',
    name: 'Grade 2 Chocobo Feed',
    category: 'Grade 2 Feed',
    matchNames: [
      'grade 2 sylkis feed',
      'grade 2 mimett feed',
      'grade 2 tantalplant feed',
      'grade 2 pahsana feed',
      'grade 2 curiel feed',
      'grade 2 chocobo feed',
    ],
    purpose: 'Mid-tier training feed (+10 stat points per session) sold for 1,250 MGP or crafted.',
  },
  {
    id: 'supply_g1_feed',
    name: 'Grade 1 Chocobo Feed',
    category: 'Grade 1 Feed',
    matchNames: [
      'grade 1 sylkis feed',
      'grade 1 mimett feed',
      'grade 1 tantalplant feed',
      'grade 1 pahsana feed',
      'grade 1 curiel feed',
      'grade 1 chocobo feed',
    ],
    purpose: 'Starter training feed (+5 stat points per session) sold for 400 MGP.',
  },
  {
    id: 'supply_gysahl',
    name: 'Gysahl Greens',
    category: 'Field Supply',
    itemId: 4868,
    matchNames: ['gysahl greens'],
    purpose: 'Standard chocobo summon & companion/breeding staple sold by Maisenta & vendors.',
  },
];
