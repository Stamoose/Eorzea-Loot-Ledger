import { InventorySlot, LodestoneCharacter } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import { SyncedCurrencyBalances } from '../utils/currencyTracker';

export type LifestyleSubTab = 'sanctuary' | 'cosmic';

export interface SanctuaryRankMilestone {
  rank: number;
  phase: 'Foundation' | 'Expansion' | 'Advanced' | 'Mastery';
  headline: string;
  unlocks: string[];
}

export interface SanctuaryFacilityDef {
  id: string;
  name: string;
  group: 'workshop' | 'granary' | 'core' | 'landmark';
  maxTier: number;
  rankReqs: number[]; // rank required per tier (length = maxTier)
  note: string;
}

export type SanctuaryAnimalSize = 'Small' | 'Medium' | 'Large';
export type SanctuaryAnimalCategory = 'time' | 'weather' | 'both';

export interface SanctuaryRareAnimalDef {
  id: string;
  name: string;
  iconId: number;
  size: SanctuaryAnimalSize;
  restraint: 'Makeshift Net' | 'Makeshift Restraint' | 'Makeshift Soporific';
  coords: string;
  weather: string;
  etWindow: string;
  startHour: number | null; // 0..23 inclusive, null = any time
  endHour: number | null; // 0..23 exclusive, null = any time
  category: SanctuaryAnimalCategory;
  rankReq: number;
  notes?: string;
}

export type SanctuaryCollectibleCategory =
  | 'Mount'
  | 'Minion'
  | 'Orchestrion'
  | 'Hairstyle'
  | 'Barding'
  | 'Accessory'
  | 'Glamour';

export interface SanctuaryCollectibleDef {
  id: string;
  name: string;
  iconId: number;
  matchNames?: string[];
  category: SanctuaryCollectibleCategory;
  cost: number;
  currency: "Seafarer's Cowries" | 'Felicitous Tokens';
  rankReq: number;
  vendor: string;
  notes?: string;
}

export interface CosmicZoneStageDef {
  stage: number;
  title: string;
  detail: string;
}

export interface CosmicZoneDef {
  id: 'sinus_ardorum' | 'phaenna' | 'oizys';
  name: string;
  patch: string;
  creditName: string;
  creditKeyAliases: string[];
  hub: string;
  npc: string;
  summary: string;
  stages: CosmicZoneStageDef[];
}

export type CosmicCollectibleCategory =
  | 'Mount'
  | 'Minion'
  | 'Orchestrion'
  | 'Glamour'
  | 'Accessory'
  | 'Furnishing';

export interface CosmicCollectibleDef {
  id: string;
  name: string;
  iconId: number;
  matchNames?: string[];
  category: CosmicCollectibleCategory;
  source: 'Lunar Credits' | 'Cosmocredits' | 'Phaenna Credits' | 'Oizys Credits' | 'Cosmic Score';
  costLabel: string;
  zone: 'Sinus Ardorum' | 'Phaenna' | 'Oizys' | 'All Zones';
  vendor: string;
  notes?: string;
}

export interface LifestyleProgressState {
  sanctuaryRank: number; // 1..20
  sanctuaryFacilityTiers: Record<string, number>;
  caughtAnimalIds: string[];
  manualOwnedSanctuaryIds: string[];
  cowrieBalanceManual: number | null;
  cosmicZoneStages: Record<string, number>; // 0..6 per zone
  manualOwnedCosmicIds: string[];
  lunarCreditBalanceManual: number | null;
}

export const LIFESTYLE_STORAGE_PREFIX = 'eorzea_lifestyle_v1';

export const SANCTUARY_MAX_RANK = 20;

export function getLifestyleStorageKey(character?: LodestoneCharacter | null): string {
  const charId = character?.id?.trim();
  const charName = character?.name?.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
  const world = character?.server?.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
  const suffix = charId || [charName, world].filter(Boolean).join('_') || 'default';
  return `${LIFESTYLE_STORAGE_PREFIX}_${suffix}`;
}

export const DEFAULT_LIFESTYLE_PROGRESS: LifestyleProgressState = {
  sanctuaryRank: 1,
  sanctuaryFacilityTiers: {
    cozy_cabin: 1,
    cropland: 0,
    pasture: 0,
    workshop_1: 0,
    workshop_2: 0,
    workshop_3: 0,
    workshop_4: 0,
    granary_1: 0,
    granary_2: 0,
    landmark_1: 0,
    landmark_2: 0,
    landmark_3: 0,
    landmark_4: 0,
    landmark_5: 0,
  },
  caughtAnimalIds: [],
  manualOwnedSanctuaryIds: [],
  cowrieBalanceManual: null,
  cosmicZoneStages: {
    sinus_ardorum: 0,
    phaenna: 0,
    oizys: 0,
  },
  manualOwnedCosmicIds: [],
  lunarCreditBalanceManual: null,
};

export function loadLifestyleProgress(character?: LodestoneCharacter | null): LifestyleProgressState {
  try {
    const raw = window.localStorage.getItem(getLifestyleStorageKey(character));
    if (!raw) return { ...DEFAULT_LIFESTYLE_PROGRESS };
    const parsed = JSON.parse(raw);
    const rankNum = Number(parsed?.sanctuaryRank);
    return {
      sanctuaryRank: Number.isFinite(rankNum)
        ? Math.min(SANCTUARY_MAX_RANK, Math.max(1, Math.floor(rankNum)))
        : 1,
      sanctuaryFacilityTiers: {
        ...DEFAULT_LIFESTYLE_PROGRESS.sanctuaryFacilityTiers,
        ...(parsed?.sanctuaryFacilityTiers && typeof parsed.sanctuaryFacilityTiers === 'object'
          ? parsed.sanctuaryFacilityTiers
          : {}),
      },
      caughtAnimalIds: Array.isArray(parsed?.caughtAnimalIds)
        ? parsed.caughtAnimalIds.filter((id: unknown): id is string => typeof id === 'string')
        : [],
      manualOwnedSanctuaryIds: Array.isArray(parsed?.manualOwnedSanctuaryIds)
        ? parsed.manualOwnedSanctuaryIds.filter((id: unknown): id is string => typeof id === 'string')
        : [],
      cowrieBalanceManual:
        typeof parsed?.cowrieBalanceManual === 'number' && Number.isFinite(parsed.cowrieBalanceManual)
          ? Math.max(0, Math.floor(parsed.cowrieBalanceManual))
          : null,
      cosmicZoneStages: {
        ...DEFAULT_LIFESTYLE_PROGRESS.cosmicZoneStages,
        ...(parsed?.cosmicZoneStages && typeof parsed.cosmicZoneStages === 'object'
          ? parsed.cosmicZoneStages
          : {}),
      },
      manualOwnedCosmicIds: Array.isArray(parsed?.manualOwnedCosmicIds)
        ? parsed.manualOwnedCosmicIds.filter((id: unknown): id is string => typeof id === 'string')
        : [],
      lunarCreditBalanceManual:
        typeof parsed?.lunarCreditBalanceManual === 'number' &&
        Number.isFinite(parsed.lunarCreditBalanceManual)
          ? Math.max(0, Math.floor(parsed.lunarCreditBalanceManual))
          : null,
    };
  } catch {
    return { ...DEFAULT_LIFESTYLE_PROGRESS };
  }
}

export function saveLifestyleProgress(
  character: LodestoneCharacter | null | undefined,
  state: LifestyleProgressState
): void {
  try {
    window.localStorage.setItem(getLifestyleStorageKey(character), JSON.stringify(state));
  } catch {
    // Ignore storage write errors
  }
}

// ============================================================================
// LIVE EORZEAN TIME HELPERS
// ============================================================================

const EORZEA_TIME_MULTIPLIER = 3600 / 175;

export interface EorzeanTimeSnapshot {
  hours: number;
  minutes: number;
  formatted: string;
  formatted12h: string;
}

export function getCurrentEorzeanTime(now: Date = new Date()): EorzeanTimeSnapshot {
  const eorzeaMs = now.getTime() * EORZEA_TIME_MULTIPLIER;
  const totalMinutes = Math.floor(eorzeaMs / 60000);
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  const formatted = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  const period = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  const formatted12h = `${h12}:${String(minutes).padStart(2, '0')} ${period}`;
  return { hours, minutes, formatted, formatted12h };
}

export function isAnimalTimeWindowActive(
  animal: SanctuaryRareAnimalDef,
  currentEtHour: number
): boolean {
  if (animal.startHour === null || animal.endHour === null) return true;
  if (animal.startHour < animal.endHour) {
    return currentEtHour >= animal.startHour && currentEtHour < animal.endHour;
  }
  return currentEtHour >= animal.startHour || currentEtHour < animal.endHour;
}

// ============================================================================
// LIVE UNLOCK / INVENTORY / CURRENCY MATCHING HELPERS
// ============================================================================

function normalizeCollectibleName(raw?: string): string {
  if (!raw) return '';
  return raw
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s*\(mount\)\s*$/i, '')
    .replace(/\s*\(minion\)\s*$/i, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

export function buildUnlockedAndOwnedNameSets(
  inventory: InventorySlot[],
  syncedUnlocks?: SyncedCharacterUnlocks | null
): {
  unlockedNames: Set<string>;
  unlockedIds: Set<number>;
  bagOwnedNames: Set<string>;
} {
  const unlockedNames = new Set<string>();
  const unlockedIds = new Set<number>();
  const bagOwnedNames = new Set<string>();

  if (Array.isArray(syncedUnlocks?.unlockedItemIds)) {
    for (const rawId of syncedUnlocks.unlockedItemIds) {
      const id = Number(rawId);
      if (Number.isFinite(id) && id > 0) unlockedIds.add(id);
    }
  }

  if (Array.isArray(syncedUnlocks?.unlockedItemNames)) {
    for (const raw of syncedUnlocks.unlockedItemNames) {
      const k = normalizeCollectibleName(raw);
      if (!k) continue;
      unlockedNames.add(k);
      if (k.endsWith(' orchestrion roll')) {
        unlockedNames.add(k.slice(0, -' orchestrion roll'.length).trim());
      } else {
        unlockedNames.add(`${k} orchestrion roll`);
      }
      if (k.startsWith('modern aesthetics - ')) {
        unlockedNames.add(k.slice('modern aesthetics - '.length).trim());
      }
    }
  }

  for (const slot of inventory) {
    if (!slot?.item?.name) continue;
    const k = normalizeCollectibleName(slot.item.name);
    if (!k) continue;
    bagOwnedNames.add(k);
    if (k.endsWith(' orchestrion roll')) {
      bagOwnedNames.add(k.slice(0, -' orchestrion roll'.length).trim());
    }
  }

  return { unlockedNames, unlockedIds, bagOwnedNames };
}

export function resolveCollectibleOwnership(
  entry: { id: string; name: string; itemId?: number; matchItemIds?: number[]; matchNames?: string[] },
  unlockedNames: Set<string>,
  bagOwnedNames: Set<string>,
  manualOwnedSet?: Set<string>,
  unlockedIds?: Set<number>
): 'unlocked' | 'in_bag' | 'manual' | 'pending' {
  if (unlockedIds && unlockedIds.size > 0) {
    if (entry.itemId && unlockedIds.has(entry.itemId)) return 'unlocked';
    if (Array.isArray(entry.matchItemIds) && entry.matchItemIds.some((id) => unlockedIds.has(id))) {
      return 'unlocked';
    }
  }

  const candidates = [entry.name, ...(entry.matchNames || [])]
    .map(normalizeCollectibleName)
    .filter(Boolean);

  for (const c of candidates) {
    if (unlockedNames.has(c)) return 'unlocked';
    if (c.endsWith(' orchestrion roll') && unlockedNames.has(c.slice(0, -' orchestrion roll'.length).trim())) {
      return 'unlocked';
    }
    if (c.includes(' horn') && unlockedNames.has(c.replace(/\s+horn$/i, '').trim())) {
      return 'unlocked';
    }
  }
  for (const c of candidates) {
    if (bagOwnedNames.has(c)) return 'in_bag';
  }
  if (manualOwnedSet && manualOwnedSet.has(entry.id)) return 'manual';
  return 'pending';
}

export function resolveSyncedCurrencyBalance(
  syncedCurrencies: SyncedCurrencyBalances | undefined,
  inventory: InventorySlot[],
  aliases: string[]
): { amount: number | null; source: 'synced' | 'inventory' | 'none' } {
  const normAliases = aliases.map((a) => a.toLowerCase().replace(/[^a-z0-9]/g, ''));
  if (syncedCurrencies && typeof syncedCurrencies === 'object') {
    for (const [rawKey, rawVal] of Object.entries(syncedCurrencies)) {
      const val = Number(rawVal);
      if (!Number.isFinite(val) || val < 0) continue;
      const keyNorm = rawKey.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (normAliases.some((a) => keyNorm === a || keyNorm.includes(a))) {
        return { amount: Math.floor(val), source: 'synced' };
      }
    }
  }

  let invTotal = 0;
  for (const slot of inventory) {
    if (!slot?.item?.name) continue;
    const itemNorm = slot.item.name.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (normAliases.some((a) => itemNorm.includes(a))) {
      invTotal += Math.max(0, Number(slot.quantity) || 0);
    }
  }
  if (invTotal > 0) {
    return { amount: invTotal, source: 'inventory' };
  }

  return { amount: null, source: 'none' };
}

// ============================================================================
// ISLAND SANCTUARY DATA
// ============================================================================

export const SANCTUARY_RANK_MILESTONES: SanctuaryRankMilestone[] = [
  {
    rank: 1,
    phase: 'Foundation',
    headline: 'Cozy Cabin & Basic Gathering',
    unlocks: ['Cozy Cabin I', 'Islekeep Index', 'Basic Seed Planting'],
  },
  {
    rank: 2,
    phase: 'Foundation',
    headline: 'Cropland & Pasture Opened',
    unlocks: ['Cropland I (5 plots)', 'Pasture I (5 animals)', 'Makeshift Net'],
  },
  {
    rank: 3,
    phase: 'Foundation',
    headline: 'First Workshop & Landmarks',
    unlocks: ['Workshop I', 'Stone Hammer', 'Windmill & Tree Fort plots'],
  },
  {
    rank: 4,
    phase: 'Foundation',
    headline: 'Capacity Expansion II',
    unlocks: ['Cozy Cabin II', 'Cropland II & Pasture II (10 capacity)'],
  },
  {
    rank: 5,
    phase: 'Foundation',
    headline: 'Granary Expeditions',
    unlocks: ['Granary I', 'Shovel Tool', 'Bathhouse Landmark'],
  },
  {
    rank: 6,
    phase: 'Expansion',
    headline: 'Facility Tier II & Restraints',
    unlocks: ['Workshop II', 'Granary II', 'Makeshift Restraint (Medium)'],
  },
  {
    rank: 7,
    phase: 'Expansion',
    headline: 'Automation & Tier III Plots',
    unlocks: ['Cozy Cabin III', 'Cropland & Pasture III (20 capacity)', 'Mammet Automation'],
  },
  {
    rank: 8,
    phase: 'Expansion',
    headline: 'Large Wildlife & Tier III',
    unlocks: ['Workshop III', 'Granary III', 'Makeshift Soporific (Large)'],
  },
  {
    rank: 9,
    phase: 'Expansion',
    headline: 'Fourth Landmark Plot',
    unlocks: ['Iron Hatchet', '4th Landmark Plot'],
  },
  {
    rank: 10,
    phase: 'Expansion',
    headline: 'Sanctuary Flight Unlocked',
    unlocks: ['Island Flight', 'Garlond GL-II mount available'],
  },
  {
    rank: 12,
    phase: 'Advanced',
    headline: 'Mountain Hollow',
    unlocks: ['Mountain Hollow cave region', 'Island Alligator mount available'],
  },
  {
    rank: 13,
    phase: 'Advanced',
    headline: 'Cabin IV & Granary IV',
    unlocks: ['Cozy Cabin IV', 'Granary IV', 'Steel Hammer'],
  },
  {
    rank: 14,
    phase: 'Advanced',
    headline: 'Workshop IV Upgrade',
    unlocks: ['Workshop IV', 'Final premium crop seeds'],
  },
  {
    rank: 15,
    phase: 'Advanced',
    headline: 'Mother Lode & Final Plots',
    unlocks: ['4th Workshop slot', '5th Landmark plot', '50 roaming minions'],
  },
  {
    rank: 16,
    phase: 'Mastery',
    headline: 'Baronial Rewards',
    unlocks: ['Island Buffalo mount available', 'Subterranean Sanctuary roll'],
  },
  {
    rank: 17,
    phase: 'Mastery',
    headline: 'Cozy Cabin V',
    unlocks: ['Cozy Cabin V (Max)', 'Mythril Pickaxe & Chisel'],
  },
  {
    rank: 18,
    phase: 'Mastery',
    headline: 'Granary V (Max)',
    unlocks: ['Granary V (Max)'],
  },
  {
    rank: 19,
    phase: 'Mastery',
    headline: 'Felicitous Favors & Workshop V',
    unlocks: ['Workshop V (Max)', 'Felicitous Favors requests'],
  },
  {
    rank: 20,
    phase: 'Mastery',
    headline: 'Maximum Sanctuary Mastery',
    unlocks: ['Garlond GL-IIT mount available', 'Flawless capture tools'],
  },
];

export const SANCTUARY_FACILITIES: SanctuaryFacilityDef[] = [
  { id: 'cozy_cabin', name: 'Cozy Cabin', group: 'core', maxTier: 5, rankReqs: [1, 4, 7, 13, 17], note: 'Unlocks higher sanctuary tiers and minion capacity' },
  { id: 'cropland', name: 'Cropland', group: 'core', maxTier: 3, rankReqs: [2, 4, 7], note: 'Max 20 crop plots at Tier III' },
  { id: 'pasture', name: 'Pasture', group: 'core', maxTier: 3, rankReqs: [2, 4, 7], note: 'Max 20 animal slots at Tier III' },
  { id: 'workshop_1', name: 'Workshop I', group: 'workshop', maxTier: 5, rankReqs: [3, 6, 8, 14, 19], note: 'Primary handicraft production line' },
  { id: 'workshop_2', name: 'Workshop II', group: 'workshop', maxTier: 5, rankReqs: [4, 6, 8, 14, 19], note: 'Second handicraft production line' },
  { id: 'workshop_3', name: 'Workshop III', group: 'workshop', maxTier: 5, rankReqs: [6, 6, 8, 14, 19], note: 'Third handicraft production line' },
  { id: 'workshop_4', name: 'Workshop IV', group: 'workshop', maxTier: 5, rankReqs: [15, 15, 15, 15, 19], note: 'Fourth workshop unlocked at Rank 15' },
  { id: 'granary_1', name: 'Granary I', group: 'granary', maxTier: 5, rankReqs: [5, 6, 8, 13, 18], note: 'Foraging expedition outpost' },
  { id: 'granary_2', name: 'Granary II', group: 'granary', maxTier: 5, rankReqs: [5, 6, 8, 13, 18], note: 'Second expedition outpost' },
  { id: 'landmark_1', name: 'Landmark Plot 1', group: 'landmark', maxTier: 1, rankReqs: [3], note: 'Windmill / Tree Fort / Custom' },
  { id: 'landmark_2', name: 'Landmark Plot 2', group: 'landmark', maxTier: 1, rankReqs: [4], note: 'Tree Fort / Bathhouse / Custom' },
  { id: 'landmark_3', name: 'Landmark Plot 3', group: 'landmark', maxTier: 1, rankReqs: [5], note: 'Bathhouse / Lighthouse / Custom' },
  { id: 'landmark_4', name: 'Landmark Plot 4', group: 'landmark', maxTier: 1, rankReqs: [9], note: 'Unlocks after Cabin/Cropland/Pasture III' },
  { id: 'landmark_5', name: 'Landmark Plot 5', group: 'landmark', maxTier: 1, rankReqs: [15], note: 'Final landmark plot (Clock Tower, etc.)' },
];

export const SANCTUARY_RARE_ANIMALS: SanctuaryRareAnimalDef[] = [
  // Time-Only Rares
  { id: 'glyptodon', name: 'Glyptodon', iconId: 70138, size: 'Medium', restraint: 'Makeshift Restraint', coords: 'X: 31.0, Y: 11.0', weather: 'Any', etWindow: '12:00 AM – 3:00 AM ET', startHour: 0, endHour: 3, category: 'time', rankReq: 6 },
  { id: 'island_billy', name: 'Island Billy', iconId: 70142, size: 'Large', restraint: 'Makeshift Soporific', coords: 'X: 26.0, Y: 22.0', weather: 'Any', etWindow: '3:00 AM – 6:00 AM ET', startHour: 3, endHour: 6, category: 'time', rankReq: 8 },
  { id: 'lemur', name: 'Lemur', iconId: 70124, size: 'Small', restraint: 'Makeshift Net', coords: 'X: 20.0, Y: 26.0', weather: 'Any', etWindow: '6:00 AM – 9:00 AM ET', startHour: 6, endHour: 9, category: 'time', rankReq: 2 },
  { id: 'star_marmot', name: 'Star Marmot', iconId: 70128, size: 'Small', restraint: 'Makeshift Net', coords: 'X: 15.0, Y: 19.0', weather: 'Any', etWindow: '9:00 AM – 12:00 PM ET', startHour: 9, endHour: 12, category: 'time', rankReq: 2 },
  { id: 'apkallu_of_paradise', name: 'Apkallu of Paradise', iconId: 70126, size: 'Small', restraint: 'Makeshift Net', coords: 'X: 19.0, Y: 11.0', weather: 'Any', etWindow: '12:00 PM – 3:00 PM ET', startHour: 12, endHour: 15, category: 'time', rankReq: 2 },
  { id: 'dodo_of_paradise', name: 'Dodo of Paradise', iconId: 70132, size: 'Medium', restraint: 'Makeshift Restraint', coords: 'X: 16.0, Y: 12.0', weather: 'Any', etWindow: '3:00 PM – 6:00 PM ET', startHour: 15, endHour: 18, category: 'time', rankReq: 6 },
  { id: 'island_stag', name: 'Island Stag', iconId: 70134, size: 'Medium', restraint: 'Makeshift Restraint', coords: 'X: 20.0, Y: 19.0', weather: 'Any', etWindow: '6:00 PM – 9:00 PM ET', startHour: 18, endHour: 21, category: 'time', rankReq: 6 },

  // Weather-Only Rares
  { id: 'ornery_karakul', name: 'Ornery Karakul', iconId: 70122, size: 'Small', restraint: 'Makeshift Net', coords: 'X: 20.0, Y: 23.0', weather: 'Fair Skies', etWindow: 'Any Time', startHour: null, endHour: null, category: 'weather', rankReq: 2 },
  { id: 'black_chocobo', name: 'Black Chocobo', iconId: 70136, size: 'Medium', restraint: 'Makeshift Restraint', coords: 'X: 13.0, Y: 11.0', weather: 'Clear Skies', etWindow: 'Any Time', startHour: null, endHour: null, category: 'weather', rankReq: 6 },
  { id: 'gold_back', name: 'Gold Back', iconId: 70144, size: 'Large', restraint: 'Makeshift Soporific', coords: 'X: 31.0, Y: 28.0', weather: 'Rain', etWindow: 'Any Time', startHour: null, endHour: null, category: 'weather', rankReq: 8 },
  { id: 'grand_buffalo', name: 'Grand Buffalo', iconId: 70140, size: 'Large', restraint: 'Makeshift Soporific', coords: 'X: 12.0, Y: 17.0', weather: 'Clouds', etWindow: 'Any Time', startHour: null, endHour: null, category: 'weather', rankReq: 8 },
  { id: 'yellow_coblyn', name: 'Yellow Coblyn', iconId: 70130, size: 'Small', restraint: 'Makeshift Net', coords: 'X: 27.0, Y: 19.0', weather: 'Fog', etWindow: 'Any Time', startHour: null, endHour: null, category: 'weather', rankReq: 2 },

  // Weather + Time Rares
  { id: 'beachcomb', name: 'Beachcomb', iconId: 70146, size: 'Small', restraint: 'Makeshift Net', coords: 'X: 18.0, Y: 13.0', weather: 'Rain', etWindow: '12:00 AM – 3:00 AM ET', startHour: 0, endHour: 3, category: 'both', rankReq: 2 },
  { id: 'alligator', name: 'Alligator', iconId: 70148, size: 'Large', restraint: 'Makeshift Soporific', coords: 'X: 17.0, Y: 24.0', weather: 'Showers', etWindow: '6:00 AM – 9:00 AM ET', startHour: 6, endHour: 9, category: 'both', rankReq: 8 },
  { id: 'goobbue', name: 'Goobbue', iconId: 70149, size: 'Large', restraint: 'Makeshift Soporific', coords: 'X: 32.0, Y: 16.0', weather: 'Clouds', etWindow: '9:00 AM – 12:00 PM ET', startHour: 9, endHour: 12, category: 'both', rankReq: 8 },
  { id: 'paissa', name: 'Paissa', iconId: 70147, size: 'Medium', restraint: 'Makeshift Restraint', coords: 'X: 25.0, Y: 28.0', weather: 'Fair Skies', etWindow: '12:00 PM – 3:00 PM ET', startHour: 12, endHour: 15, category: 'both', rankReq: 10, notes: 'Requires Island Flight (Rank 10)' },
  { id: 'twinklefleece', name: 'Twinklefleece', iconId: 70145, size: 'Small', restraint: 'Makeshift Net', coords: 'X: 22.0, Y: 20.0', weather: 'Fog', etWindow: '6:00 PM – 9:00 PM ET', startHour: 18, endHour: 21, category: 'both', rankReq: 2 },

  // Expansion / Rank Update Rares
  { id: 'morbol_seedling', name: 'Morbol Seedling', iconId: 70152, size: 'Small', restraint: 'Makeshift Net', coords: 'X: 19.0, Y: 19.0', weather: 'Clouds', etWindow: '3:00 AM – 6:00 AM ET', startHour: 3, endHour: 6, category: 'both', rankReq: 12 },
  { id: 'tiger_of_paradise', name: 'Tiger of Paradise', iconId: 70151, size: 'Medium', restraint: 'Makeshift Restraint', coords: 'X: 15.0, Y: 14.0', weather: 'Fair Skies', etWindow: '6:00 AM – 9:00 AM ET', startHour: 6, endHour: 9, category: 'both', rankReq: 12 },
  { id: 'griffin', name: 'Griffin', iconId: 70150, size: 'Large', restraint: 'Makeshift Soporific', coords: 'X: 15.0, Y: 22.0', weather: 'Clear Skies', etWindow: '3:00 PM – 6:00 PM ET', startHour: 15, endHour: 18, category: 'both', rankReq: 12 },
];

export const SANCTUARY_COWRIE_COLLECTIBLES: SanctuaryCollectibleDef[] = [
  // Mounts (Mount sheet portrait icons)
  { id: 'mount_island_mandragora', name: 'Island Mandragora', iconId: 4202, matchNames: ['Mandragora Seeds'], category: 'Mount', cost: 12000, currency: "Seafarer's Cowries", rankReq: 3, vendor: 'Horrendous Hoarder (X: 12.6, Y: 28.3)' },
  { id: 'mount_island_onion_prince', name: 'Island Onion Prince', iconId: 4203, matchNames: ['Onion Prince Seeds'], category: 'Mount', cost: 12000, currency: "Seafarer's Cowries", rankReq: 3, vendor: 'Horrendous Hoarder (X: 12.6, Y: 28.3)' },
  { id: 'mount_island_eggplant_knight', name: 'Island Eggplant Knight', iconId: 4204, matchNames: ['Eggplant Knight Seeds'], category: 'Mount', cost: 12000, currency: "Seafarer's Cowries", rankReq: 3, vendor: 'Horrendous Hoarder (X: 12.6, Y: 28.3)' },
  { id: 'mount_island_garlic_jester', name: 'Island Garlic Jester', iconId: 4205, matchNames: ['Garlic Jester Seeds'], category: 'Mount', cost: 18000, currency: "Seafarer's Cowries", rankReq: 3, vendor: 'Horrendous Hoarder (X: 12.6, Y: 28.3)' },
  { id: 'mount_island_tomato_king', name: 'Island Tomato King', iconId: 4206, matchNames: ['Tomato King Seeds'], category: 'Mount', cost: 18000, currency: "Seafarer's Cowries", rankReq: 3, vendor: 'Horrendous Hoarder (X: 12.6, Y: 28.3)' },
  { id: 'mount_island_mandragora_queen', name: 'Island Mandragora Queen', iconId: 4207, matchNames: ['Mandragora Queen Seeds'], category: 'Mount', cost: 18000, currency: "Seafarer's Cowries", rankReq: 3, vendor: 'Horrendous Hoarder (X: 12.6, Y: 28.3)' },
  { id: 'mount_garlond_gl2', name: 'Garlond GL-II', iconId: 4235, matchNames: ['Garlond GL-II Identification Key'], category: 'Mount', cost: 24000, currency: "Seafarer's Cowries", rankReq: 10, vendor: 'Horrendous Hoarder (X: 12.6, Y: 28.3)' },
  { id: 'mount_island_alligator', name: 'Island Alligator', iconId: 4255, matchNames: ['Alligator Horn'], category: 'Mount', cost: 35000, currency: "Seafarer's Cowries", rankReq: 12, vendor: 'Horrendous Hoarder (X: 12.6, Y: 28.3)' },
  { id: 'mount_island_buffalo', name: 'Island Buffalo', iconId: 4265, matchNames: ['Buffalo Horn'], category: 'Mount', cost: 50000, currency: "Seafarer's Cowries", rankReq: 16, vendor: 'Horrendous Hoarder (X: 12.6, Y: 28.3)' },
  { id: 'mount_garlond_gl2t', name: 'Garlond GL-IIT', iconId: 4275, matchNames: ['Garlond GL-IIT Identification Key'], category: 'Mount', cost: 100000, currency: "Seafarer's Cowries", rankReq: 20, vendor: 'Horrendous Hoarder (X: 12.6, Y: 28.3)' },

  // Minions (Companion sheet portrait icons)
  { id: 'minion_felicitous_fuzzball', name: 'Felicitous Fuzzball', iconId: 4856, category: 'Minion', cost: 4000, currency: "Seafarer's Cowries", rankReq: 10, vendor: 'Horrendous Hoarder' },
  { id: 'minion_sky_blue_back', name: 'Sky Blue Back', iconId: 4868, category: 'Minion', cost: 4000, currency: "Seafarer's Cowries", rankReq: 12, vendor: 'Horrendous Hoarder' },
  { id: 'minion_posher_otter', name: 'Posher Otter', iconId: 4881, category: 'Minion', cost: 4000, currency: "Seafarer's Cowries", rankReq: 14, vendor: 'Horrendous Hoarder' },
  { id: 'minion_vicarious_vacationer', name: 'Vicarious Vacationer', iconId: 4896, category: 'Minion', cost: 4000, currency: "Seafarer's Cowries", rankReq: 16, vendor: 'Horrendous Hoarder' },

  // Orchestrion Rolls
  { id: 'roll_quiet_moment', name: 'A Quiet Moment Orchestrion Roll', iconId: 25945, matchNames: ['A Quiet Moment'], category: 'Orchestrion', cost: 4000, currency: "Seafarer's Cowries", rankReq: 6, vendor: 'Horrendous Hoarder' },
  { id: 'roll_island_paradise', name: 'Island Paradise Orchestrion Roll', iconId: 25945, matchNames: ['Island Paradise'], category: 'Orchestrion', cost: 4000, currency: "Seafarer's Cowries", rankReq: 10, vendor: 'Horrendous Hoarder' },
  { id: 'roll_subterranean_sanctuary', name: 'Subterranean Sanctuary Orchestrion Roll', iconId: 25945, matchNames: ['Subterranean Sanctuary'], category: 'Orchestrion', cost: 4000, currency: "Seafarer's Cowries", rankReq: 16, vendor: 'Horrendous Hoarder' },

  // Hairstyles & Bardings
  { id: 'hair_tall_tails', name: 'Modern Aesthetics - Tall Tails', iconId: 26178, matchNames: ['Tall Tails'], category: 'Hairstyle', cost: 6000, currency: "Seafarer's Cowries", rankReq: 10, vendor: 'Horrendous Hoarder' },
  { id: 'hair_practical_ponytails', name: 'Modern Aesthetics - Practical Ponytails', iconId: 26178, matchNames: ['Practical Ponytails'], category: 'Hairstyle', cost: 6000, currency: "Seafarer's Cowries", rankReq: 12, vendor: 'Horrendous Hoarder' },
  { id: 'barding_isle_pioneer', name: "Isle Pioneer's Barding", iconId: 58767, category: 'Barding', cost: 4000, currency: "Seafarer's Cowries", rankReq: 8, vendor: 'Horrendous Hoarder' },
  { id: 'barding_felicitous', name: 'Felicitous Barding', iconId: 58782, category: 'Barding', cost: 4000, currency: "Seafarer's Cowries", rankReq: 16, vendor: 'Horrendous Hoarder' },

  // Fashion Accessories
  { id: 'acc_felicitous_umbrella', name: 'Felicitous Furball Umbrella', iconId: 58029, category: 'Accessory', cost: 6000, currency: "Seafarer's Cowries", rankReq: 10, vendor: 'Horrendous Hoarder' },
  { id: 'acc_tactful_umbrella', name: 'Tactful Taskmaster Umbrella', iconId: 58032, category: 'Accessory', cost: 6000, currency: "Seafarer's Cowries", rankReq: 12, vendor: 'Horrendous Hoarder' },
  { id: 'acc_colorful_carrotsol', name: 'Colorful Carrotsol', iconId: 58036, category: 'Accessory', cost: 6000, currency: "Seafarer's Cowries", rankReq: 14, vendor: 'Horrendous Hoarder' },
  { id: 'acc_bluepowder_wings', name: 'Bluepowder Pixie Wings', iconId: 58028, category: 'Accessory', cost: 6000, currency: "Seafarer's Cowries", rankReq: 16, vendor: 'Horrendous Hoarder' },

  // Notable Glamour Sets (representative body piece icons)
  { id: 'glam_isle_explorer', name: "Isle Explorer's Attire Set", iconId: 42866, matchNames: ["Isle Explorer's Tunic", "Isle Explorer's Shirt"], category: 'Glamour', cost: 11000, currency: "Seafarer's Cowries", rankReq: 6, vendor: 'Horrendous Hoarder', notes: '2,000–3,000 Cowries per piece' },
  { id: 'glam_isle_vacationer', name: "Isle Vacationer's Attire Set", iconId: 42907, matchNames: ["Isle Vacationer's Shirt", "Isle Vacationer's Visor"], category: 'Glamour', cost: 12000, currency: "Seafarer's Cowries", rankReq: 12, vendor: 'Horrendous Hoarder', notes: '2,000–3,000 Cowries per piece' },
  { id: 'glam_baronial', name: 'Baronial Attire Set', iconId: 42950, matchNames: ['Baronial Jacket', 'Baronial Culottes'], category: 'Glamour', cost: 12000, currency: "Seafarer's Cowries", rankReq: 16, vendor: 'Horrendous Hoarder', notes: '2,000–3,000 Cowries per piece' },
];

// ============================================================================
// DAWNTRAIL COSMIC EXPLORATION DATA
// ============================================================================

export const COSMIC_ZONES: CosmicZoneDef[] = [
  {
    id: 'sinus_ardorum',
    name: 'Sinus Ardorum',
    patch: '7.21',
    creditName: 'Lunar Credits',
    creditKeyAliases: ['lunar_credits', 'lunar_credit', 'lunarcredit', 'lunarcredits'],
    hub: 'Moongate Hub (X: 21.8, Y: 21.8)',
    npc: 'Researchingway / Orbitingway',
    summary: "The Source's Moon — initial Cosmic Exploration frontier and home of the Lunar Cosmic Fortune wheel.",
    stages: [
      { stage: 1, title: 'Base Camp Outpost', detail: 'Initial Exotablet terminal & Cosmocredit booth' },
      { stage: 2, title: 'Landing Zone Expansion', detail: 'Expanded rover bay and Mech Ops staging pad' },
      { stage: 3, title: 'Fabrication Bay', detail: 'Crafter mission terminals & bulk synth stations' },
      { stage: 4, title: 'Habitat Dome', detail: 'Living quarters & ambient lunar flora enclosure' },
      { stage: 5, title: 'Stellar Relay Array', detail: 'Red Alert & high-tier Class A Stellar Missions' },
      { stage: 6, title: 'Research Spire Complete', detail: 'Full Sinus Ardorum infrastructure & Cosmic Tool v1.0' },
    ],
  },
  {
    id: 'phaenna',
    name: 'Phaenna',
    patch: '7.31',
    creditName: 'Phaenna Credits',
    creditKeyAliases: ['phaenna_credits', 'phaenna_credit', 'phaennacredit', 'phaennacredits'],
    hub: 'Glass Star Base',
    npc: 'Researchingway',
    summary: 'Crystalline glass planet introducing Stellar Tool upgrades and Phaenna Cosmic Fortunes.',
    stages: [
      { stage: 1, title: 'Survey Beacon', detail: 'Planetary landing site & Exotablet uplink' },
      { stage: 2, title: 'Crystal Quarry Rig', detail: 'Gatherer excavation sectors & fissure routes' },
      { stage: 3, title: 'Glassworks Foundry', detail: 'High-heat synthesis bay for Phaenna materials' },
      { stage: 4, title: 'Atrium Conservatory', detail: 'Central dome shielding research personnel' },
      { stage: 5, title: 'Harmonic Transmitter', detail: 'Unlocks top-tier Phaenna Stellar Missions' },
      { stage: 6, title: 'Star Forge Complete', detail: 'Full Phaenna infrastructure & Stellar Tool tier' },
    ],
  },
  {
    id: 'oizys',
    name: 'Oizys',
    patch: '7.41',
    creditName: 'Oizys Credits',
    creditKeyAliases: ['oizys_credits', 'oizys_credit', 'oizyscredit', 'oizyscredits'],
    hub: 'Outer Horizon Hub',
    npc: 'Researchingway',
    summary: 'Outer-sector exploration world driving final Stellar Tool v1.1 / v1.2 calibrations.',
    stages: [
      { stage: 1, title: 'Orbital Anchor', detail: 'Initial forward camp and supply drops' },
      { stage: 2, title: 'Surveyor Depot', detail: 'Field logistics & vehicle maintenance platform' },
      { stage: 3, title: 'Refinery Module', detail: 'Processing hub for outer-world achondrites' },
      { stage: 4, title: 'Command Habitat', detail: 'Pressurized research wing & crew quarters' },
      { stage: 5, title: 'Deep-Space Comm Array', detail: 'Peak Stellar Mission board & Red Alerts' },
      { stage: 6, title: 'Frontier Complete', detail: 'Full Oizys development & final Stellar v1.2 tier' },
    ],
  },
];

export const COSMIC_COLLECTIBLES: CosmicCollectibleDef[] = [
  // Mounts & Licenses (Mount sheet portrait icons)
  { id: 'cosmic_mount_vacuum_suit', name: 'Vacuum Suit', iconId: 4302, matchNames: ['Vacuum Suit Identification Key', 'Pilot License: Vacuum Suit'], category: 'Mount', source: 'Lunar Credits', costLabel: '1,000 Credits / Fortune', zone: 'Sinus Ardorum', vendor: 'Orbitingway / Alerot (X: 21.8, Y: 21.1)', notes: 'Via Mech Ops pilot license or Lunar Cosmic Fortunes' },
  { id: 'cosmic_mount_hm_vacuum_suit', name: 'High Mobility Vacuum Suit', iconId: 4316, matchNames: ['High Mobility Vacuum Suit Key'], category: 'Mount', source: 'Cosmic Score', costLabel: '500k Score (All DoH/DoL)', zone: 'All Zones', vendor: 'Achievement Certificate', notes: 'Mastery reward for reaching 500,000 points across all 11 classes' },
  // Minions (Companion sheet portrait icon)
  { id: 'cosmic_minion_micro_rover', name: 'Micro Rover', iconId: 4948, category: 'Minion', source: 'Lunar Credits', costLabel: '1,000 Credits / Fortune', zone: 'Sinus Ardorum', vendor: 'Orbitingway (X: 21.8, Y: 21.1)', notes: 'Rare prize from Lunar Cosmic Fortune roulette' },
  // Orchestrion Rolls
  { id: 'cosmic_roll_stargazers', name: 'Stargazers Orchestrion Roll', iconId: 25945, matchNames: ['Stargazers'], category: 'Orchestrion', source: 'Lunar Credits', costLabel: '1,000 Credits / Fortune', zone: 'Sinus Ardorum', vendor: 'Orbitingway (X: 21.8, Y: 21.1)' },
  { id: 'cosmic_roll_echoes_distance', name: 'Echoes in the Distance Orchestrion Roll', iconId: 25945, matchNames: ['Echoes in the Distance'], category: 'Orchestrion', source: 'Lunar Credits', costLabel: '1,000 Credits / Fortune', zone: 'Sinus Ardorum', vendor: 'Orbitingway (X: 21.8, Y: 21.1)' },
  { id: 'cosmic_roll_close_distance_inst', name: 'Close in the Distance (Instrumental) Orchestrion Roll', iconId: 25945, matchNames: ['Close in the Distance (Instrumental)'], category: 'Orchestrion', source: 'Lunar Credits', costLabel: '1,000 Credits / Fortune', zone: 'Sinus Ardorum', vendor: 'Orbitingway (X: 21.8, Y: 21.1)' },
  // Glamour & Cosmetics (representative piece icons)
  { id: 'cosmic_glam_star_crew', name: 'Star Crew Attire Set', iconId: 57224, matchNames: ['Star Crew Jacket', 'Star Crew Trousers', 'Star Crew Boots'], category: 'Glamour', source: 'Cosmocredits', costLabel: 'Cosmocredit Exchange', zone: 'All Zones', vendor: 'Mesouaidonque (X: 21.8, Y: 21.8)', notes: 'Direct exchange with universal Cosmocredits' },
  { id: 'cosmic_glam_lunar_explorer', name: 'Cosmic Explorer Facewear & Visor', iconId: 56958, matchNames: ['Cosmic Explorer Visor', 'Spacefarer Visor'], category: 'Accessory', source: 'Cosmocredits', costLabel: 'Cosmocredit Exchange', zone: 'All Zones', vendor: 'Mesouaidonque (X: 21.8, Y: 21.8)' },
  // Furnishings & Dyes (representative Portable Exoterminal & Neon Pink Dye icons)
  { id: 'cosmic_furn_stellar_console', name: 'Stellar Command Furnishings', iconId: 52860, matchNames: ['Cosmo-console', 'Lunar Research Terminal'], category: 'Furnishing', source: 'Cosmocredits', costLabel: 'Cosmocredit Exchange', zone: 'Sinus Ardorum', vendor: 'Mesouaidonque (X: 21.8, Y: 21.8)' },
  { id: 'cosmic_dye_collection', name: 'Cosmic Metallic & Neon Dyes', iconId: 22805, matchNames: ['Carmine Red Dye', 'Neon Pink Dye', 'Neon Green Dye'], category: 'Accessory', source: 'Cosmocredits', costLabel: 'Cosmocredit Exchange', zone: 'All Zones', vendor: 'Mesouaidonque (X: 21.8, Y: 21.8)' },
];
