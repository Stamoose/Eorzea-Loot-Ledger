import { getTitleCharacterProfileKey } from '../services/titleService';
import { getApiUrl } from '../services/apiConfig';

/**
 * Modular data & persistence layer for Limited Jobs Codex:
 * - Blue Mage Spellbook (Spells 1–124+, Patches 4.5–6.45+, extensible for Dawntrail updates)
 * - Beastmaster Master's Bestiary (50+ tameable beasts, Patch 7.56+, extensible for future patches)
 *
 * To add future spells or beasts as Dawntrail patches expand:
 * simply append entries to `BLUE_MAGE_SPELLS` or `BEASTMASTER_BEASTS` following the schemas below.
 */

export type BlueMageSpellAspect =
  | 'Fire'
  | 'Ice'
  | 'Wind'
  | 'Earth'
  | 'Lightning'
  | 'Water'
  | 'Unaspected'
  | 'Blunt'
  | 'Slashing'
  | 'Piercing'
  | 'Utility';

export type BlueMageSpellType = 'Magic' | 'Physical' | 'Heal' | 'Support';

export type BlueMageAcquisitionType =
  | 'default'
  | 'overworld'
  | 'fate'
  | 'dungeon'
  | 'trial'
  | 'raid'
  | 'totem'
  | 'carnivale';

export interface BlueMageSpellDef {
  number: number;
  name: string;
  /** Official FFXIV action icon ID (e.g. 72203 for Water Cannon) */
  iconId?: number;
  /** Resolved icon URL via /api/icon proxy */
  iconUrl?: string;
  rank: 1 | 2 | 3 | 4 | 5;
  aspect: BlueMageSpellAspect;
  spellType: BlueMageSpellType;
  patch: string;
  soloable: boolean;
  partyRequired: boolean;
  /** Masked Carnivale stage count or stage requirement when relevant to unlocking this spell */
  carnivaleStage?: number;
  acquisitionType: BlueMageAcquisitionType;
  /** Concise primary acquisition line (boss + duty + level, zone/coords + mob, or totem requirement) */
  sourceLabel: string;
  dutyLevel?: number;
  zone?: string;
  coords?: string;
  mobOrBoss?: string;
  totemRequirement?: string;
  notes?: string;
}

export type BeastSourceType = 'quest' | 'overworld' | 'duty' | 'fate' | 'gourd';

export interface BeastmasterBeastDef {
  id: string;
  number: number;
  name: string;
  /** Official FFXIV familiar/minion/mount icon ID (e.g. 4450 for Cu Sith) */
  iconId?: number;
  /** Resolved icon URL via /api/icon proxy */
  iconUrl?: string;
  family: string;
  minLevel: number;
  patch: string;
  zone: string;
  coords?: string;
  sourceType: BeastSourceType;
  weatherCondition: string;
  timeCondition: string;
  damageElement: string;
  companionAbility: string;
  kinshipTrait: string;
  unlockNote?: string;
}

export interface LimitedJobsProgressState {
  learnedSpellNumbers: number[];
  caughtBeastIds: string[];
  unlockedBeastAbilityIds: string[];
  updatedAt: string;
}

export const LIMITED_JOBS_STORAGE_PREFIX = 'eorzea_limited_jobs_v1';

export const EMPTY_LIMITED_JOBS_PROGRESS: LimitedJobsProgressState = {
  learnedSpellNumbers: [1],
  caughtBeastIds: [],
  unlockedBeastAbilityIds: [],
  updatedAt: '',
};

export function getLimitedJobsStorageKey(character?: {
  id?: string;
  name?: string;
  server?: string;
} | null): string {
  return `${LIMITED_JOBS_STORAGE_PREFIX}:${getTitleCharacterProfileKey(character || undefined)}`;
}

export function loadLimitedJobsProgress(character?: {
  id?: string;
  name?: string;
  server?: string;
} | null): LimitedJobsProgressState {
  try {
    const raw = localStorage.getItem(getLimitedJobsStorageKey(character));
    if (!raw) return { ...EMPTY_LIMITED_JOBS_PROGRESS, learnedSpellNumbers: [1] };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ...EMPTY_LIMITED_JOBS_PROGRESS, learnedSpellNumbers: [1] };
    }
    const learnedSpellNumbers: number[] = Array.isArray(parsed.learnedSpellNumbers)
      ? Array.from(
          new Set<number>(
            parsed.learnedSpellNumbers
              .map((n: unknown) => Number(n))
              .filter((n: number) => Number.isFinite(n) && n >= 1)
          )
        ).sort((a, b) => a - b)
      : [1];
    const caughtBeastIds: string[] = Array.isArray(parsed.caughtBeastIds)
      ? Array.from(
          new Set<string>(
            parsed.caughtBeastIds.filter(
              (s: unknown): s is string => typeof s === 'string' && s.trim().length > 0
            )
          )
        )
      : [];
    const unlockedBeastAbilityIds: string[] = Array.isArray(parsed.unlockedBeastAbilityIds)
      ? Array.from(
          new Set<string>(
            parsed.unlockedBeastAbilityIds.filter(
              (s: unknown): s is string => typeof s === 'string' && s.trim().length > 0
            )
          )
        )
      : [];
    return {
      learnedSpellNumbers,
      caughtBeastIds,
      unlockedBeastAbilityIds,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return { ...EMPTY_LIMITED_JOBS_PROGRESS, learnedSpellNumbers: [1] };
  }
}

export function saveLimitedJobsProgress(
  character: { id?: string; name?: string; server?: string } | null | undefined,
  state: LimitedJobsProgressState
): void {
  try {
    const payload: LimitedJobsProgressState = {
      learnedSpellNumbers: Array.from(new Set(state.learnedSpellNumbers)).sort((a, b) => a - b),
      caughtBeastIds: Array.from(new Set(state.caughtBeastIds)),
      unlockedBeastAbilityIds: Array.from(new Set(state.unlockedBeastAbilityIds)),
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(getLimitedJobsStorageKey(character), JSON.stringify(payload));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

/**
 * Blue Mage Job Metadata
 */
export const BLUE_MAGE_META = {
  unlockQuest: 'Out of the Blue',
  npcLocation: "Limsa Lominsa Lower Decks (X: 12.5, Y: 12.9) · Zealous Yellowjacket",
  totemNpc: "Wayward Gaheel Ja · Ul'dah - Steps of Thal (X: 12.5, Y: 12.9)",
  carnivaleNpc: "Celestin · Ul'dah - Steps of Thal (X: 11.5, Y: 13.2)",
  levelCap: 80,
};

/**
 * Official FFXIV Blue Mage action icon IDs (Spells 1–124).
 * Served via the app's `/api/icon?id=<iconId>` proxy with XIVAPI asset fallback.
 */
export const BLUE_MAGE_SPELL_ICON_IDS: Record<number, number> = {
  1: 72203, 2: 72220, 3: 72208, 4: 72207, 5: 72216, 6: 72205, 7: 72219, 8: 72225,
  9: 72204, 10: 72222, 11: 72209, 12: 72211, 13: 72224, 14: 72232, 15: 72218, 16: 72236,
  17: 72213, 18: 72210, 19: 72214, 20: 72229, 21: 72226, 22: 72227, 23: 72221, 24: 72241,
  25: 72201, 26: 72202, 27: 72217, 28: 72206, 29: 72242, 30: 72235, 31: 72230, 32: 72228,
  33: 72237, 34: 72238, 35: 72223, 36: 72215, 37: 72240, 38: 72243, 39: 72233, 40: 72231,
  41: 72212, 42: 72234, 43: 72239, 44: 72244, 45: 72245, 46: 72246, 47: 72247, 48: 72248,
  49: 72249, 50: 72251, 51: 72252, 52: 72253, 53: 72254, 54: 72255, 55: 72256, 56: 72257,
  57: 72258, 58: 72259, 59: 72260, 60: 72261, 61: 72262, 62: 72263, 63: 72264, 64: 72265,
  65: 72266, 66: 72267, 67: 72268, 68: 72269, 69: 72270, 70: 72271, 71: 72272, 72: 72273,
  73: 72274, 74: 72275, 75: 72276, 76: 72277, 77: 72278, 78: 72279, 79: 72280, 80: 72281,
  81: 72282, 82: 72283, 83: 72284, 84: 72285, 85: 72286, 86: 72287, 87: 72288, 88: 72289,
  89: 72290, 90: 72291, 91: 72292, 92: 72293, 93: 72294, 94: 72295, 95: 72296, 96: 72297,
  97: 72298, 98: 72299, 99: 72300, 100: 72301, 101: 72302, 102: 72303, 103: 72304, 104: 72305,
  105: 72306, 106: 72307, 107: 72308, 108: 72309, 109: 72310, 110: 72311, 111: 72312, 112: 72313,
  113: 72314, 114: 72315, 115: 72316, 116: 72317, 117: 72318, 118: 72319, 119: 72320, 120: 72321,
  121: 72322, 122: 72323, 123: 72324, 124: 72325,
};

export function getBlueMageSpellIconUrl(iconId?: number): string {
  if (!iconId || iconId <= 0) return '';
  return getApiUrl(`/api/icon?id=${iconId}`);
}

export function getBlueMageSpellFallbackIconUrl(iconId?: number): string {
  if (!iconId || iconId <= 0) return '';
  const folder = String(Math.floor(iconId / 1000) * 1000).padStart(6, '0');
  const padded = String(iconId).padStart(6, '0');
  return `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(`ui/icon/${folder}/${padded}_hr1.tex`)}&format=png`;
}

/**
 * Complete Blue Mage Spellbook (Spells 1–124, Patches 4.5–6.45).
 * Append Patch 7.x+ entries here as new Blue Mage updates release.
 */
const RAW_BLUE_MAGE_SPELLS: BlueMageSpellDef[] = [
  // --- A Realm Reborn (Patch 4.5 · Spells 1–49) ---
  { number: 1, name: 'Water Cannon', rank: 1, aspect: 'Water', spellType: 'Magic', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'default', sourceLabel: 'Learned by default on unlocking Blue Mage', notes: 'Starting spell from quest "Out of the Blue".' },
  { number: 2, name: 'Flame Thrower', rank: 3, aspect: 'Fire', spellType: 'Magic', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: "Brayflox's Longstop (Hard) (Lv. 50) · Gobmachine G-VI", dutyLevel: 50, mobOrBoss: 'Gobmachine G-VI', notes: 'Also learned from Magitek Gunship in The Keeper of the Lake (Lv. 50).' },
  { number: 3, name: 'Aqua Breath', rank: 2, aspect: 'Water', spellType: 'Magic', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'trial', sourceLabel: "The Dragon's Neck (Lv. 50) · Ultros", dutyLevel: 50, mobOrBoss: 'Ultros', notes: 'Also cast by Leviathan in The Whorleater (Hard) (Lv. 50).' },
  { number: 4, name: 'Flying Frenzy', rank: 2, aspect: 'Blunt', spellType: 'Physical', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'Pharos Sirius (Lv. 50) · Zu', dutyLevel: 50, mobOrBoss: 'Zu', notes: 'Also cast by Zu in The Great Hunt or Masked Carnivale.' },
  { number: 5, name: 'Drill Cannons', rank: 2, aspect: 'Piercing', spellType: 'Physical', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Northern Thanalan (X: 16.0, Y: 15.0) · Magitek Vanguard H-1', zone: 'Northern Thanalan', coords: 'X: 16.0, Y: 15.0', mobOrBoss: 'Magitek Vanguard H-1' },
  { number: 6, name: 'High Voltage', rank: 3, aspect: 'Lightning', spellType: 'Magic', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'raid', sourceLabel: 'The Binding Coil of Bahamut - Turn 1 (Lv. 50) · ADS', dutyLevel: 50, mobOrBoss: 'ADS', notes: 'Also learned in Turn 2 from ADS.' },
  { number: 7, name: 'Loom', rank: 1, aspect: 'Utility', spellType: 'Support', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Northern Thanalan (X: 22.0, Y: 29.0) · Flame Sergeant Dalvag', zone: 'Northern Thanalan', coords: 'X: 22.0, Y: 29.0', mobOrBoss: 'Flame Sergeant Dalvag', notes: 'Also from Dantalion in The Tam-Tara Deepcroft (Hard) (Lv. 50).' },
  { number: 8, name: 'Final Sting', rank: 2, aspect: 'Piercing', spellType: 'Physical', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Middle La Noscea (X: 15.0, Y: 15.0) · Killer Wespe', zone: 'Middle La Noscea', coords: 'X: 15.0, Y: 15.0', mobOrBoss: 'Killer Wespe' },
  { number: 9, name: 'Song of Torment', rank: 3, aspect: 'Unaspected', spellType: 'Magic', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'Pharos Sirius (Lv. 50) · Siren', dutyLevel: 50, mobOrBoss: 'Siren' },
  { number: 10, name: 'Glower', rank: 2, aspect: 'Lightning', spellType: 'Magic', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'The Aurum Vale (Lv. 47) · Coincounter', dutyLevel: 47, mobOrBoss: 'Coincounter' },
  { number: 11, name: 'Plaincracker', rank: 1, aspect: 'Earth', spellType: 'Magic', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Outer La Noscea (X: 17.0, Y: 15.0) · Clay Golem', zone: 'Outer La Noscea', coords: 'X: 17.0, Y: 15.0', mobOrBoss: 'Clay Golem' },
  { number: 12, name: 'Bristle', rank: 1, aspect: 'Utility', spellType: 'Support', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'East Shroud (X: 18.0, Y: 24.0) · Wild Boar', zone: 'East Shroud', coords: 'X: 18.0, Y: 24.0', mobOrBoss: 'Wild Boar' },
  { number: 13, name: 'White Wind', rank: 2, aspect: 'Utility', spellType: 'Heal', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'totem', sourceLabel: 'Whalaqee Totem · Learn 10 spells (The More You Know II)', totemRequirement: 'The More You Know II — Learn 10 Blue Mage spells' },
  { number: 14, name: 'Level 5 Petrify', rank: 2, aspect: 'Utility', spellType: 'Support', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'Haukke Manor (Hard) (Lv. 50) · Manor Sentry', dutyLevel: 50, mobOrBoss: 'Manor Sentry' },
  { number: 15, name: 'Sharpened Knife', rank: 2, aspect: 'Slashing', spellType: 'Physical', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: "The Wanderer's Palace (Lv. 50) · Tonberry King", dutyLevel: 50, mobOrBoss: 'Tonberry King' },
  { number: 16, name: 'Ice Spikes', rank: 1, aspect: 'Ice', spellType: 'Support', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Central Shroud (X: 25.0, Y: 20.0) · Trickster Imp', zone: 'Central Shroud', coords: 'X: 25.0, Y: 20.0', mobOrBoss: 'Trickster Imp' },
  { number: 17, name: 'Blood Drain', rank: 1, aspect: 'Unaspected', spellType: 'Magic', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Lower La Noscea (X: 27.0, Y: 16.0) · Cave Bat', zone: 'Lower La Noscea', coords: 'X: 27.0, Y: 16.0', mobOrBoss: 'Cave Bat' },
  { number: 18, name: 'Acorn Bomb', rank: 1, aspect: 'Blunt', spellType: 'Physical', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'North Shroud (X: 26.0, Y: 22.0) · Treant Sapling', zone: 'North Shroud', coords: 'X: 26.0, Y: 22.0', mobOrBoss: 'Treant Sapling' },
  { number: 19, name: 'Bomb Toss', rank: 1, aspect: 'Fire', spellType: 'Magic', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Middle La Noscea (X: 23.0, Y: 21.0) · Goblin Fisher', zone: 'Middle La Noscea', coords: 'X: 23.0, Y: 21.0', mobOrBoss: 'Goblin Fisher' },
  { number: 20, name: 'Off-guard', rank: 2, aspect: 'Utility', spellType: 'Support', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'totem', sourceLabel: 'Whalaqee Totem · Learn 5 spells (The More You Know I)', totemRequirement: 'The More You Know I — Learn 5 Blue Mage spells' },
  { number: 21, name: 'Self-destruct', rank: 1, aspect: 'Fire', spellType: 'Magic', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Western Thanalan (X: 27.0, Y: 17.0) · Glide Bomb', zone: 'Western Thanalan', coords: 'X: 27.0, Y: 17.0', mobOrBoss: 'Glide Bomb' },
  { number: 22, name: 'Transfusion', rank: 2, aspect: 'Utility', spellType: 'Heal', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'totem', sourceLabel: 'Whalaqee Totem · Learn 20 spells (The More You Know III)', totemRequirement: 'The More You Know III — Learn 20 Blue Mage spells' },
  { number: 23, name: 'Faze', rank: 1, aspect: 'Blunt', spellType: 'Physical', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Central Thanalan (X: 20.0, Y: 21.0) · Qiqirn Shellsweeper', zone: 'Central Thanalan', coords: 'X: 20.0, Y: 21.0', mobOrBoss: 'Qiqirn Shellsweeper' },
  { number: 24, name: 'Flying Sardine', rank: 1, aspect: 'Piercing', spellType: 'Physical', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Eastern La Noscea (X: 27.0, Y: 35.0) · Apkallu', zone: 'Eastern La Noscea', coords: 'X: 27.0, Y: 35.0', mobOrBoss: 'Apkallu' },
  { number: 25, name: 'Snort', rank: 2, aspect: 'Wind', spellType: 'Magic', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'trial', sourceLabel: "The Dragon's Neck (Lv. 50) · Typhon", dutyLevel: 50, mobOrBoss: 'Typhon' },
  { number: 26, name: '4-tonze Weight', rank: 2, aspect: 'Blunt', spellType: 'Physical', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'trial', sourceLabel: "The Dragon's Neck (Lv. 50) · Ultros", dutyLevel: 50, mobOrBoss: 'Ultros' },
  { number: 27, name: 'The Look', rank: 2, aspect: 'Unaspected', spellType: 'Magic', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'Amdapor Keep (Lv. 50) · Anantaboga', dutyLevel: 50, mobOrBoss: 'Anantaboga' },
  { number: 28, name: 'Bad Breath', rank: 1, aspect: 'Utility', spellType: 'Support', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Central Shroud (X: 16.0, Y: 19.0) · Stroper', zone: 'Central Shroud', coords: 'X: 16.0, Y: 19.0', mobOrBoss: 'Stroper' },
  { number: 29, name: 'Diamondback', rank: 3, aspect: 'Utility', spellType: 'Support', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'The Steps of Faith (Lv. 50) / Stone Vigil (Hard) (Lv. 50) · Cuca Fera', dutyLevel: 50, mobOrBoss: 'Cuca Fera', notes: 'Easy solo inside The Stone Vigil (Hard) second boss.' },
  { number: 30, name: 'Mighty Guard', rank: 2, aspect: 'Utility', spellType: 'Support', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'totem', sourceLabel: 'Whalaqee Totem · Learn 10 spells (The More You Know II)', totemRequirement: 'The More You Know II — Learn 10 Blue Mage spells' },
  { number: 31, name: 'Sticky Tongue', rank: 1, aspect: 'Utility', spellType: 'Support', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Central Thanalan (X: 27.0, Y: 18.0) · Toxic Toad', zone: 'Central Thanalan', coords: 'X: 27.0, Y: 18.0', mobOrBoss: 'Toxic Toad' },
  { number: 32, name: 'Toad Oil', rank: 1, aspect: 'Utility', spellType: 'Support', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Western Thanalan (X: 15.0, Y: 7.0) · Giggling Gigantoad', zone: 'Western Thanalan', coords: 'X: 15.0, Y: 7.0', mobOrBoss: 'Giggling Gigantoad' },
  { number: 33, name: "The Ram's Voice", rank: 2, aspect: 'Ice', spellType: 'Magic', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: "Cutter's Cry (Lv. 38) · Chimera", dutyLevel: 38, mobOrBoss: 'Chimera' },
  { number: 34, name: "The Dragon's Voice", rank: 2, aspect: 'Lightning', spellType: 'Magic', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: "Cutter's Cry (Lv. 38) · Chimera", dutyLevel: 38, mobOrBoss: 'Chimera' },
  { number: 35, name: 'Missile', rank: 3, aspect: 'Unaspected', spellType: 'Magic', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'trial', sourceLabel: 'Battle in the Big Keep (Lv. 50) · Enkidu', dutyLevel: 50, mobOrBoss: 'Enkidu' },
  { number: 36, name: '1000 Needles', rank: 1, aspect: 'Piercing', spellType: 'Physical', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Southern Thanalan (X: 15.0, Y: 15.0) · Sabotender Bailarin', zone: 'Southern Thanalan', coords: 'X: 15.0, Y: 15.0', mobOrBoss: 'Sabotender Bailarin' },
  { number: 37, name: 'Ink Jet', rank: 3, aspect: 'Unaspected', spellType: 'Magic', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'Sastasha (Hard) (Lv. 50) · Kraken', dutyLevel: 50, mobOrBoss: 'Kraken' },
  { number: 38, name: 'Fire Angon', rank: 2, aspect: 'Piercing', spellType: 'Physical', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'The Wanderer\'s Palace (Hard) (Lv. 50) · Frumious Koqjord', dutyLevel: 50, mobOrBoss: 'Frumious Koqjord' },
  { number: 39, name: 'Moon Flute', rank: 3, aspect: 'Utility', spellType: 'Support', patch: '4.5', soloable: true, partyRequired: false, carnivaleStage: 10, acquisitionType: 'carnivale', sourceLabel: "Whalaqee Totem · Clear 10 Masked Carnivale stages (Smokin' III)", totemRequirement: "Smokin' III — Clear 10 unique Masked Carnivale stages" },
  { number: 40, name: 'Tail Screw', rank: 3, aspect: 'Unaspected', spellType: 'Magic', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'Sastasha (Hard) (Lv. 50) · Karlabos', dutyLevel: 50, mobOrBoss: 'Karlabos' },
  { number: 41, name: 'Mind Blast', rank: 2, aspect: 'Unaspected', spellType: 'Magic', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'The Tam-Tara Deepcroft (Lv. 16) · Galvanth the Dominator', dutyLevel: 16, mobOrBoss: 'Galvanth the Dominator' },
  { number: 42, name: 'Doom', rank: 4, aspect: 'Utility', spellType: 'Support', patch: '4.5', soloable: true, partyRequired: false, carnivaleStage: 20, acquisitionType: 'carnivale', sourceLabel: "Whalaqee Totem · Clear 20 Masked Carnivale stages (Smokin' V)", totemRequirement: "Smokin' V — Clear 20 unique Masked Carnivale stages" },
  { number: 43, name: 'Peculiar Light', rank: 2, aspect: 'Utility', spellType: 'Support', patch: '4.5', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: "Mor Dhona (X: 12.0, Y: 10.0) · Lentic Mudpuppy", zone: 'Mor Dhona', coords: 'X: 12.0, Y: 10.0', mobOrBoss: 'Lentic Mudpuppy' },
  { number: 44, name: 'Feather Rain', rank: 5, aspect: 'Wind', spellType: 'Magic', patch: '4.5', soloable: false, partyRequired: true, acquisitionType: 'trial', sourceLabel: 'The Howling Eye (Extreme) (Lv. 50) · Garuda', dutyLevel: 50, mobOrBoss: 'Garuda', notes: 'Guaranteed drop when synced with a full Blue Mage party.' },
  { number: 45, name: 'Eruption', rank: 5, aspect: 'Fire', spellType: 'Magic', patch: '4.5', soloable: false, partyRequired: true, acquisitionType: 'trial', sourceLabel: 'The Bowl of Embers (Hard/Extreme) (Lv. 50) · Ifrit', dutyLevel: 50, mobOrBoss: 'Ifrit', notes: 'Also learnable from Hard mode.' },
  { number: 46, name: 'Mountain Buster', rank: 5, aspect: 'Earth', spellType: 'Magic', patch: '4.5', soloable: false, partyRequired: true, acquisitionType: 'trial', sourceLabel: 'The Navel (Hard/Extreme) (Lv. 50) · Titan', dutyLevel: 50, mobOrBoss: 'Titan' },
  { number: 47, name: 'Shock Strike', rank: 5, aspect: 'Lightning', spellType: 'Magic', patch: '4.5', soloable: false, partyRequired: true, acquisitionType: 'trial', sourceLabel: 'The Striking Tree (Hard/Extreme) (Lv. 50) · Ramuh', dutyLevel: 50, mobOrBoss: 'Ramuh' },
  { number: 48, name: 'Glass Dance', rank: 5, aspect: 'Ice', spellType: 'Magic', patch: '4.5', soloable: false, partyRequired: true, acquisitionType: 'trial', sourceLabel: 'Akh Afah Amphitheatre (Extreme) (Lv. 50) · Shiva', dutyLevel: 50, mobOrBoss: 'Shiva' },
  { number: 49, name: 'Veil of the Whorl', rank: 5, aspect: 'Water', spellType: 'Support', patch: '4.5', soloable: false, partyRequired: true, acquisitionType: 'trial', sourceLabel: 'The Whorleater (Extreme) (Lv. 50) · Leviathan', dutyLevel: 50, mobOrBoss: 'Leviathan' },

  // --- Heavensward (Patch 5.15 · Spells 50–80) ---
  { number: 50, name: 'Alpine Draft', rank: 1, aspect: 'Wind', spellType: 'Magic', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'The Sea of Clouds (X: 28.0, Y: 36.0) · Griffin', zone: 'The Sea of Clouds', coords: 'X: 28.0, Y: 36.0', mobOrBoss: 'Griffin' },
  { number: 51, name: 'Protean Wave', rank: 3, aspect: 'Water', spellType: 'Magic', patch: '5.15', soloable: false, partyRequired: true, acquisitionType: 'raid', sourceLabel: 'Alexander - The Arm of the Father (A3) (Lv. 60) · Living Liquid', dutyLevel: 60, mobOrBoss: 'Living Liquid' },
  { number: 52, name: 'Northerlies', rank: 1, aspect: 'Ice', spellType: 'Magic', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Coerthas Western Highlands (X: 24.0, Y: 28.0) · Slate Yeti', zone: 'Coerthas Western Highlands', coords: 'X: 24.0, Y: 28.0', mobOrBoss: 'Slate Yeti' },
  { number: 53, name: 'Electrogenesis', rank: 2, aspect: 'Lightning', spellType: 'Magic', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'The Sea of Clouds (X: 22.0, Y: 34.0) · Conodont', zone: 'The Sea of Clouds', coords: 'X: 22.0, Y: 34.0', mobOrBoss: 'Conodont' },
  { number: 54, name: 'Kaltstrahl', rank: 3, aspect: 'Slashing', spellType: 'Physical', patch: '5.15', soloable: false, partyRequired: true, acquisitionType: 'raid', sourceLabel: 'Alexander - The Fist of the Father (A1) (Lv. 60) · Faust', dutyLevel: 60, mobOrBoss: 'Faust / Oppressor' },
  { number: 55, name: 'Abyssal Transfixion', rank: 2, aspect: 'Piercing', spellType: 'Physical', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'The Dusk Vigil (Lv. 51) · Towerwarden', dutyLevel: 51, mobOrBoss: 'Towerwarden' },
  { number: 56, name: 'Chirp', rank: 1, aspect: 'Utility', spellType: 'Support', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'The Sea of Clouds (X: 24.0, Y: 34.0) · Paissa', zone: 'The Sea of Clouds', coords: 'X: 24.0, Y: 34.0', mobOrBoss: 'Paissa' },
  { number: 57, name: 'Eerie Soundwave', rank: 1, aspect: 'Utility', spellType: 'Support', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Azys Lla (X: 29.0, Y: 10.0) · Empuse', zone: 'Azys Lla', coords: 'X: 29.0, Y: 10.0', mobOrBoss: 'Empuse' },
  { number: 58, name: 'Pom Cure', rank: 3, aspect: 'Utility', spellType: 'Heal', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'trial', sourceLabel: 'Thornmarch (Hard) (Lv. 50) · Furryfoot Kupli Kipp', dutyLevel: 50, mobOrBoss: 'Furryfoot Kupli Kipp' },
  { number: 59, name: 'Gobskin', rank: 3, aspect: 'Utility', spellType: 'Support', patch: '5.15', soloable: false, partyRequired: true, acquisitionType: 'raid', sourceLabel: 'Alexander - The Cuff of the Father (A2) (Lv. 60) · Illuminati Gobwalker', dutyLevel: 60, mobOrBoss: 'Illuminati Soldiers' },
  { number: 60, name: 'Magic Hammer', rank: 4, aspect: 'Blunt', spellType: 'Magic', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'The Great Gubal Library (Hard) (Lv. 60) · Apanda', dutyLevel: 60, mobOrBoss: 'Apanda' },
  { number: 61, name: 'Avail', rank: 3, aspect: 'Utility', spellType: 'Support', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: "Saint Mocianne's Arboretum (Lv. 60) · Belladonna", dutyLevel: 60, mobOrBoss: 'Belladonna' },
  { number: 62, name: 'Frog Legs', rank: 2, aspect: 'Utility', spellType: 'Support', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'The Dravanian Hinterlands (X: 12.0, Y: 35.0) · Poroggo', zone: 'The Dravanian Hinterlands', coords: 'X: 12.0, Y: 35.0', mobOrBoss: 'Poroggo' },
  { number: 63, name: 'Sonic Boom', rank: 1, aspect: 'Wind', spellType: 'Magic', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'The Sea of Clouds (X: 35.0, Y: 10.0) · Anzu', zone: 'The Sea of Clouds', coords: 'X: 35.0, Y: 10.0', mobOrBoss: 'Anzu' },
  { number: 64, name: 'Whistle', rank: 1, aspect: 'Utility', spellType: 'Support', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'The Sea of Clouds (X: 18.0, Y: 29.0) · Dhalmel', zone: 'The Sea of Clouds', coords: 'X: 18.0, Y: 29.0', mobOrBoss: 'Dhalmel' },
  { number: 65, name: "White Knight's Tour", rank: 2, aspect: 'Unaspected', spellType: 'Magic', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'The Vault (Lv. 57) · Vault Deacons', dutyLevel: 57, mobOrBoss: 'Vault Knights' },
  { number: 66, name: "Black Knight's Tour", rank: 2, aspect: 'Unaspected', spellType: 'Magic', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'The Vault (Lv. 57) · Vault Ostiary', dutyLevel: 57, mobOrBoss: 'Vault Knights' },
  { number: 67, name: 'Level 5 Death', rank: 4, aspect: 'Utility', spellType: 'Support', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'The Great Gubal Library (Lv. 59) · Page 64', dutyLevel: 59, mobOrBoss: 'Page 64' },
  { number: 68, name: 'Launcher', rank: 3, aspect: 'Unaspected', spellType: 'Magic', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'Baelsar\'s Wall (Lv. 60) · Armored Weapon', dutyLevel: 60, mobOrBoss: 'Armored Weapon' },
  { number: 69, name: 'Perpetual Ray', rank: 4, aspect: 'Unaspected', spellType: 'Magic', patch: '5.15', soloable: false, partyRequired: true, acquisitionType: 'raid', sourceLabel: 'Alexander - The Burden of the Father (A4) (Lv. 60) · The Manipulator', dutyLevel: 60, mobOrBoss: 'The Manipulator' },
  { number: 70, name: 'Cactguard', rank: 2, aspect: 'Utility', spellType: 'Support', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'The Sunken Temple of Qarn (Hard) (Lv. 50) · Sabotender Guardia', dutyLevel: 50, mobOrBoss: 'Sabotender Guardia' },
  { number: 71, name: 'Revenge Blast', rank: 2, aspect: 'Blunt', spellType: 'Physical', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'totem', sourceLabel: 'Whalaqee Totem · Learn 50 spells (The More You Know VI)', totemRequirement: 'The More You Know VI — Learn 50 Blue Mage spells' },
  { number: 72, name: 'Angel Whisper', rank: 5, aspect: 'Utility', spellType: 'Heal', patch: '5.15', soloable: true, partyRequired: false, carnivaleStage: 30, acquisitionType: 'carnivale', sourceLabel: "Whalaqee Totem · Clear 30 Masked Carnivale stages (Smokin' VII)", totemRequirement: "Smokin' VII — Clear 30 unique Masked Carnivale stages" },
  { number: 73, name: 'Exuviation', rank: 2, aspect: 'Utility', spellType: 'Heal', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'The Sea of Clouds (X: 11.0, Y: 16.0) · Wamoura', zone: 'The Sea of Clouds', coords: 'X: 11.0, Y: 16.0', mobOrBoss: 'Wamoura' },
  { number: 74, name: 'Reflux', rank: 2, aspect: 'Lightning', spellType: 'Magic', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'The Dravanian Forelands (X: 29.0, Y: 16.0) · Cloud Wyvern', zone: 'The Dravanian Forelands', coords: 'X: 29.0, Y: 16.0', mobOrBoss: 'Cloud Wyvern' },
  { number: 75, name: 'Devour', rank: 4, aspect: 'Unaspected', spellType: 'Magic', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'raid', sourceLabel: 'The Binding Coil of Bahamut - Turn 1 (Lv. 50) · Caduceus', dutyLevel: 50, mobOrBoss: 'Caduceus' },
  { number: 76, name: 'Condensed Libra', rank: 3, aspect: 'Utility', spellType: 'Support', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'The Great Gubal Library (Lv. 59) · Mechanoscribe', dutyLevel: 59, mobOrBoss: 'Mechanoscribe' },
  { number: 77, name: 'Aetheric Mimicry', rank: 3, aspect: 'Utility', spellType: 'Support', patch: '5.15', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'Pharos Sirius (Hard) (Lv. 60) · Corrupt Sprite', dutyLevel: 60, mobOrBoss: 'Corrupt Sprite' },
  { number: 78, name: 'Surpanakha', rank: 5, aspect: 'Earth', spellType: 'Magic', patch: '5.15', soloable: false, partyRequired: true, acquisitionType: 'trial', sourceLabel: 'Thok ast Thok (Hard/Extreme) (Lv. 60) · Ravana', dutyLevel: 60, mobOrBoss: 'Ravana' },
  { number: 79, name: 'Quasar', rank: 5, aspect: 'Unaspected', spellType: 'Magic', patch: '5.15', soloable: false, partyRequired: true, acquisitionType: 'trial', sourceLabel: 'Containment Bay P1T6 (Lv. 60) · Sophia', dutyLevel: 60, mobOrBoss: 'Sophia' },
  { number: 80, name: 'J Kick', rank: 5, aspect: 'Blunt', spellType: 'Physical', patch: '5.15', soloable: false, partyRequired: true, acquisitionType: 'raid', sourceLabel: 'Alexander - The Burden of the Son (A8) (Lv. 60) · Brute Justice', dutyLevel: 60, mobOrBoss: 'Brute Justice' },

  // --- Stormblood (Patch 5.45 · Spells 81–104) ---
  { number: 81, name: 'Triple Trident', rank: 4, aspect: 'Piercing', spellType: 'Physical', patch: '5.45', soloable: false, partyRequired: true, acquisitionType: 'trial', sourceLabel: 'The Jade Stoa (Lv. 70) · Byakko', dutyLevel: 70, mobOrBoss: 'Byakko' },
  { number: 82, name: 'Tingle', rank: 2, aspect: 'Lightning', spellType: 'Magic', patch: '5.45', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Yanxia (X: 29.0, Y: 10.0) · Namazu', zone: 'Yanxia', coords: 'X: 29.0, Y: 10.0', mobOrBoss: 'Namazu' },
  { number: 83, name: 'Tatami-gaeshi', rank: 3, aspect: 'Blunt', spellType: 'Magic', patch: '5.45', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: 'Kugane Castle (Lv. 70) · Dojun-maru', dutyLevel: 70, mobOrBoss: 'Dojun-maru' },
  { number: 84, name: 'Cold Fog', rank: 4, aspect: 'Ice', spellType: 'Magic', patch: '5.45', soloable: false, partyRequired: true, acquisitionType: 'dungeon', sourceLabel: 'The Burn (Lv. 70) · Mist Dragon', dutyLevel: 70, mobOrBoss: 'Mist Dragon' },
  { number: 85, name: 'Stotram', rank: 4, aspect: 'Unaspected', spellType: 'Magic', patch: '5.45', soloable: false, partyRequired: true, acquisitionType: 'trial', sourceLabel: 'Emanation (Lv. 70) · Lakshmi', dutyLevel: 70, mobOrBoss: 'Lakshmi' },
  { number: 86, name: 'Saintly Beam', rank: 3, aspect: 'Unaspected', spellType: 'Magic', patch: '5.45', soloable: false, partyRequired: true, acquisitionType: 'raid', sourceLabel: 'Deltascape V1.0 (O1) (Lv. 70) · Alte Roite', dutyLevel: 70, mobOrBoss: 'Alte Roite' },
  { number: 87, name: 'Feculent Flood', rank: 2, aspect: 'Earth', spellType: 'Magic', patch: '5.45', soloable: true, partyRequired: false, acquisitionType: 'dungeon', sourceLabel: "Saint Mocianne's Arboretum (Hard) (Lv. 70) · Tokkapchi", dutyLevel: 70, mobOrBoss: 'Tokkapchi' },
  { number: 88, name: "Angel's Snack", rank: 4, aspect: 'Utility', spellType: 'Heal', patch: '5.45', soloable: true, partyRequired: false, acquisitionType: 'totem', sourceLabel: 'Whalaqee Totem · Reach Blue Mage Lv. 70 (Da Ba Dee VII)', totemRequirement: 'Da Ba Dee VII — Achieve Blue Mage level 70' },
  { number: 89, name: 'Chelonian Gate', rank: 3, aspect: 'Utility', spellType: 'Support', patch: '5.45', soloable: false, partyRequired: true, acquisitionType: 'trial', sourceLabel: "Hells' Kier (Lv. 70) · Suzaku", dutyLevel: 70, mobOrBoss: 'Suzaku' },
  { number: 90, name: 'The Rose of Destruction', rank: 4, aspect: 'Unaspected', spellType: 'Magic', patch: '5.45', soloable: false, partyRequired: true, acquisitionType: 'dungeon', sourceLabel: "The Temple of the Fist (Lv. 70) · Arbuda / Ivon Coeurlfist", dutyLevel: 70, mobOrBoss: 'Ivon Coeurlfist' },
  { number: 91, name: 'Basic Instinct', rank: 2, aspect: 'Utility', spellType: 'Support', patch: '5.45', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'The Peaks (X: 28.0, Y: 14.0) · Master Coeurl', zone: 'The Peaks', coords: 'X: 28.0, Y: 14.0', mobOrBoss: 'Master Coeurl' },
  { number: 92, name: 'Ultravibration', rank: 2, aspect: 'Utility', spellType: 'Support', patch: '5.45', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'The Peaks (X: 11.0, Y: 25.0) · Kongamato', zone: 'The Peaks', coords: 'X: 11.0, Y: 25.0', mobOrBoss: 'Kongamato' },
  { number: 93, name: 'Blaze', rank: 2, aspect: 'Fire', spellType: 'Magic', patch: '5.45', soloable: false, partyRequired: true, acquisitionType: 'raid', sourceLabel: 'Deltascape V1.0 (O1) (Lv. 70) · Alte Roite', dutyLevel: 70, mobOrBoss: 'Alte Roite' },
  { number: 94, name: 'Mustard Bomb', rank: 4, aspect: 'Fire', spellType: 'Magic', patch: '5.45', soloable: false, partyRequired: true, acquisitionType: 'raid', sourceLabel: 'Alphascape V3.0 (O11) (Lv. 70) · Omega', dutyLevel: 70, mobOrBoss: 'Omega' },
  { number: 95, name: 'Dragon Force', rank: 5, aspect: 'Utility', spellType: 'Support', patch: '5.45', soloable: true, partyRequired: false, acquisitionType: 'totem', sourceLabel: 'Whalaqee Totem · Learn 100 spells (The More You Know VIII)', totemRequirement: 'The More You Know VIII — Learn 100 Blue Mage spells (also listed with IX milestone)' },
  { number: 96, name: 'Aetherial Spark', rank: 1, aspect: 'Lightning', spellType: 'Magic', patch: '5.45', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'The Lochs (X: 22.0, Y: 22.0) · Dolichorhynchops', zone: 'The Lochs', coords: 'X: 22.0, Y: 22.0', mobOrBoss: 'Dolichorhynchops' },
  { number: 97, name: 'Hydro Pull', rank: 3, aspect: 'Water', spellType: 'Magic', patch: '5.45', soloable: false, partyRequired: true, acquisitionType: 'dungeon', sourceLabel: "The Drowned City of Skalla (Lv. 70) · Kelpie", dutyLevel: 70, mobOrBoss: 'Kelpie' },
  { number: 98, name: 'Malediction of Water', rank: 1, aspect: 'Water', spellType: 'Magic', patch: '5.45', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'The Ruby Sea (X: 23.0, Y: 20.0) · Sai Taisui', zone: 'The Ruby Sea', coords: 'X: 23.0, Y: 20.0', mobOrBoss: 'Sai Taisui' },
  { number: 99, name: 'Choco Meteor', rank: 1, aspect: 'Unaspected', spellType: 'Magic', patch: '5.45', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'The Dravanian Forelands (X: 35.0, Y: 28.0) · Courser Chocobo', zone: 'The Dravanian Forelands', coords: 'X: 35.0, Y: 28.0', mobOrBoss: 'Courser Chocobo' },
  { number: 100, name: 'Matra Magic', rank: 5, aspect: 'Unaspected', spellType: 'Magic', patch: '5.45', soloable: true, partyRequired: false, acquisitionType: 'totem', sourceLabel: 'Whalaqee Totem · Learn 100 spells (The More You Know VIII)', totemRequirement: 'The More You Know VIII — Learn 100 Blue Mage spells' },
  { number: 101, name: 'Peripheral Synthesis', rank: 4, aspect: 'Blunt', spellType: 'Physical', patch: '5.45', soloable: false, partyRequired: true, acquisitionType: 'raid', sourceLabel: 'Alphascape V3.0 (O11) (Lv. 70) · Omega', dutyLevel: 70, mobOrBoss: 'Omega' },
  { number: 102, name: 'Both Ends', rank: 5, aspect: 'Unaspected', spellType: 'Magic', patch: '5.45', soloable: false, partyRequired: true, acquisitionType: 'dungeon', sourceLabel: 'The Ghimlyt Dark (Lv. 70) · Annia & Julia quo Soranus', dutyLevel: 70, mobOrBoss: 'Annia & Julia quo Soranus' },
  { number: 103, name: 'Phantom Flurry', rank: 5, aspect: 'Blunt', spellType: 'Magic', patch: '5.45', soloable: false, partyRequired: true, acquisitionType: 'trial', sourceLabel: "Hells' Kier (Lv. 70) · Suzaku", dutyLevel: 70, mobOrBoss: 'Suzaku' },
  { number: 104, name: 'Nightbloom', rank: 5, aspect: 'Unaspected', spellType: 'Magic', patch: '5.45', soloable: false, partyRequired: true, acquisitionType: 'trial', sourceLabel: 'Castrum Fluminis (Lv. 70) · Tsukuyomi', dutyLevel: 70, mobOrBoss: 'Tsukuyomi' },

  // --- Shadowbringers (Patch 6.45 · Spells 105–124) ---
  { number: 105, name: 'Goblin Punch', rank: 1, aspect: 'Blunt', spellType: 'Physical', patch: '6.45', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Kholusia (X: 33.0, Y: 33.0) · Hobgoblin', zone: 'Kholusia', coords: 'X: 33.0, Y: 33.0', mobOrBoss: 'Hobgoblin' },
  { number: 106, name: 'Right Round', rank: 3, aspect: 'Blunt', spellType: 'Physical', patch: '6.45', soloable: false, partyRequired: true, acquisitionType: 'dungeon', sourceLabel: "Malikah's Well (Lv. 77) · Greater Armadillo", dutyLevel: 77, mobOrBoss: 'Greater Armadillo' },
  { number: 107, name: 'Schiltron', rank: 1, aspect: 'Utility', spellType: 'Support', patch: '6.45', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Amh Araeng (X: 17.0, Y: 30.0) · Long-tailed Armadillo', zone: 'Amh Araeng', coords: 'X: 17.0, Y: 30.0', mobOrBoss: 'Long-tailed Armadillo' },
  { number: 108, name: 'Rehydration', rank: 1, aspect: 'Utility', spellType: 'Heal', patch: '6.45', soloable: true, partyRequired: false, acquisitionType: 'overworld', sourceLabel: 'Amh Araeng (X: 32.0, Y: 9.0) · Slippery Armadillo', zone: 'Amh Araeng', coords: 'X: 32.0, Y: 9.0', mobOrBoss: 'Slippery Armadillo' },
  { number: 109, name: 'Breath of Magic', rank: 5, aspect: 'Unaspected', spellType: 'Magic', patch: '6.45', soloable: true, partyRequired: false, acquisitionType: 'totem', sourceLabel: 'Whalaqee Totem · Reach Blue Mage Lv. 80 (Da Ba Dee VIII)', totemRequirement: 'Da Ba Dee VIII — Achieve Blue Mage level 80' },
  { number: 110, name: 'Wild Rage', rank: 4, aspect: 'Blunt', spellType: 'Physical', patch: '6.45', soloable: false, partyRequired: true, acquisitionType: 'dungeon', sourceLabel: "The Heroes' Gauntlet (Lv. 80) · Spectral Berserker", dutyLevel: 80, mobOrBoss: 'Spectral Berserker' },
  { number: 111, name: 'Peat Pelt', rank: 3, aspect: 'Earth', spellType: 'Magic', patch: '6.45', soloable: false, partyRequired: true, acquisitionType: 'dungeon', sourceLabel: "Matoya's Relict (Lv. 80) · Mudman", dutyLevel: 80, mobOrBoss: 'Mudman' },
  { number: 112, name: 'Deep Clean', rank: 3, aspect: 'Unaspected', spellType: 'Physical', patch: '6.45', soloable: false, partyRequired: true, acquisitionType: 'dungeon', sourceLabel: 'The Grand Cosmos (Lv. 80) · Seeker of Solitude', dutyLevel: 80, mobOrBoss: 'Seeker of Solitude' },
  { number: 113, name: 'Ruby Dynamics', rank: 4, aspect: 'Slashing', spellType: 'Physical', patch: '6.45', soloable: false, partyRequired: true, acquisitionType: 'trial', sourceLabel: 'Cinder Drift (Lv. 80) · The Ruby Weapon', dutyLevel: 80, mobOrBoss: 'The Ruby Weapon' },
  { number: 114, name: 'Divination Rune', rank: 4, aspect: 'Unaspected', spellType: 'Magic', patch: '6.45', soloable: false, partyRequired: true, acquisitionType: 'trial', sourceLabel: 'The Dancing Plague (Lv. 73) · Titania', dutyLevel: 73, mobOrBoss: 'Titania' },
  { number: 115, name: 'Dimensional Shift', rank: 4, aspect: 'Unaspected', spellType: 'Magic', patch: '6.45', soloable: false, partyRequired: true, acquisitionType: 'raid', sourceLabel: "Eden's Gate: Resurrection (E1) (Lv. 80) · Eden Prime", dutyLevel: 80, mobOrBoss: 'Eden Prime' },
  { number: 116, name: 'Conviction Marcato', rank: 4, aspect: 'Unaspected', spellType: 'Magic', patch: '6.45', soloable: false, partyRequired: true, acquisitionType: 'dungeon', sourceLabel: 'Mt. Gulg (Lv. 79) · Forgiven Obscenity', dutyLevel: 79, mobOrBoss: 'Forgiven Obscenity' },
  { number: 117, name: 'Force Field', rank: 5, aspect: 'Utility', spellType: 'Support', patch: '6.45', soloable: true, partyRequired: false, acquisitionType: 'totem', sourceLabel: 'Whalaqee Totem · Learn 120 spells (The More You Know IX)', totemRequirement: 'The More You Know IX — Learn 120 Blue Mage spells' },
  { number: 118, name: 'Winged Reprobation', rank: 4, aspect: 'Piercing', spellType: 'Physical', patch: '6.45', soloable: false, partyRequired: true, acquisitionType: 'trial', sourceLabel: 'The Crown of the Immaculate (Lv. 79) · Innocence', dutyLevel: 79, mobOrBoss: 'Innocence' },
  { number: 119, name: 'Laser Eye', rank: 4, aspect: 'Unaspected', spellType: 'Magic', patch: '6.45', soloable: false, partyRequired: true, acquisitionType: 'raid', sourceLabel: "Eden's Promise: Eternity (E12) (Lv. 80) · Eden's Promise", dutyLevel: 80, mobOrBoss: "Eden's Promise" },
  { number: 120, name: 'Candy Cane', rank: 3, aspect: 'Unaspected', spellType: 'Magic', patch: '6.45', soloable: false, partyRequired: true, acquisitionType: 'dungeon', sourceLabel: 'Dohn Mheg (Lv. 73) · Aenc Thon, Lord of the Lingering Gaze', dutyLevel: 73, mobOrBoss: 'Aenc Thon, Lord of the Lingering Gaze' },
  { number: 121, name: 'Mortal Flame', rank: 4, aspect: 'Fire', spellType: 'Magic', patch: '6.45', soloable: false, partyRequired: true, acquisitionType: 'dungeon', sourceLabel: 'The Grand Cosmos (Lv. 80) · Lugus', dutyLevel: 80, mobOrBoss: 'Lugus' },
  { number: 122, name: 'Sea Shanty', rank: 5, aspect: 'Water', spellType: 'Magic', patch: '6.45', soloable: false, partyRequired: true, acquisitionType: 'dungeon', sourceLabel: "Matoya's Relict (Lv. 80) · Nixie", dutyLevel: 80, mobOrBoss: 'Nixie' },
  { number: 123, name: 'Apokalypsis', rank: 5, aspect: 'Unaspected', spellType: 'Magic', patch: '6.45', soloable: false, partyRequired: true, acquisitionType: 'dungeon', sourceLabel: 'Amaurot (Lv. 80) · Therion', dutyLevel: 80, mobOrBoss: 'Therion' },
  { number: 124, name: 'Being Mortal', rank: 5, aspect: 'Unaspected', spellType: 'Magic', patch: '6.45', soloable: false, partyRequired: true, acquisitionType: 'trial', sourceLabel: "Eden's Verse: Refulgence (E8) / The Dancing Plague (Lv. 80) · Shadowkeeper", dutyLevel: 80, mobOrBoss: 'Shadowkeeper' },
];

export const BLUE_MAGE_SPELLS: BlueMageSpellDef[] = RAW_BLUE_MAGE_SPELLS.map((spell) => {
  const iconId = spell.iconId ?? BLUE_MAGE_SPELL_ICON_IDS[spell.number];
  return {
    ...spell,
    iconId,
    iconUrl: spell.iconUrl ?? getBlueMageSpellIconUrl(iconId),
  };
});

/**
 * Beastmaster Job Metadata (Dawntrail Patch 7.56 Limited Job)
 */
export const BEASTMASTER_META = {
  unlockQuest: 'Strangers in the Wood',
  npcLocation: 'New Gridania (X: 11.8, Y: 13.6) · Excited Adventurer',
  releasePatch: '7.56',
  levelCap: 50,
  arenaName: 'Crucible of the Unbroken',
  shortcutItem: 'Kornago Gourds (Remnants of Resilience)',
  battlehornsSlots: 3,
};

/**
 * Official FFXIV icon IDs for Beastmaster familiars (1–50).
 * Served via the app's `/api/icon?id=<iconId>` proxy with XIVAPI asset fallback.
 */
export const BEASTMASTER_BEAST_ICON_IDS: Record<number, number> = {
  1: 4450,  // Cu Sith -> Wolf Pup
  2: 4487,  // Ground Squirrel -> Nutkin
  3: 4441,  // Lost Lamb -> Tender Lamb
  4: 4645,  // Pugil -> Bombfish
  5: 4470,  // Opo-opo -> Baby Opo-opo
  6: 4432,  // Wild Dodo -> Fledgling Dodo
  7: 4422,  // Cave Bat -> Baby Bat
  8: 4433,  // Coblyn -> Coblyn Larva
  9: 4579,  // Damselfly -> Morpho
  10: 4231, // Diremite -> Vinegaroon
  11: 4202, // Mandragora -> Island Mandragora
  12: 4832, // Megalocrab -> Crabe de la Crabe
  13: 4566, // Gesunpest -> Korpokkur Kid
  14: 4955, // Wespe -> Vigorwasp
  15: 4562, // Desert Vulture -> Hunting Hawk
  16: 4427, // Puk -> Pudgy Puk
  17: 4425, // Dullahan -> Wind-up Dullahan
  18: 4832, // Island Crab -> Crabe de la Crabe
  19: 4361, // Killer Mantis -> Magitek Scorpion
  20: 4451, // Mud Slime -> Slime Puddle
  21: 4768, // Flying Trap -> Little Leafman
  22: 4050, // Ziz -> Wyvern
  23: 4429, // Sabotender -> Cactuar Cutting
  24: 4419, // Stone Golem -> Gravel Golem
  25: 4435, // Apkallu -> Fledgling Apkallu
  26: 4034, // Adamantoise -> Adamantoise
  27: 4430, // Uragnite -> Smallshell
  28: 4712, // Sandworm -> Mudpie
  29: 4424, // Spriggan -> Dust Bunny
  30: 4436, // Goobbue -> Goobbue Sproutling
  31: 4751, // Gigantoad -> Ironfrog Ambler
  32: 4416, // Colibri -> Bluebird
  33: 4005, // Coeurl -> Coeurl
  34: 4421, // Raptor -> Baby Raptor
  35: 4009, // Drake -> Cavalry Drake
  36: 4428, // Buffalo -> Buffalo Calf
  37: 4310, // Treant -> Branchbearer
  38: 4809, // Antling -> Anteater
  39: 4412, // Morbol -> Morbol Seedling
  40: 4937, // Ghost -> Wisp of Darkness
  41: 4673, // Salamander -> Axolotl Eft
  42: 4410, // Cobra -> Serpent Hatchling
  43: 4010, // Rotting Goobbue -> Laurel Goobbue
  44: 4052, // Zu -> Zu
  45: 4719, // Ice Golem -> Yukinko Snowflake
  46: 4190, // Karlabos -> Big Shell
  47: 4655, // Chimera -> Wind-up Chimera
  48: 4351, // Hydra -> Hydra
  49: 4158, // Rafflesia -> Morbol
  50: 4008, // Behemoth -> Behemoth
};

export function getBeastmasterBeastIconUrl(iconId?: number): string {
  if (!iconId || iconId <= 0) return '';
  return getApiUrl(`/api/icon?id=${iconId}`);
}

export function getBeastmasterBeastFallbackIconUrl(iconId?: number): string {
  if (!iconId || iconId <= 0) return '';
  const folder = String(Math.floor(iconId / 1000) * 1000).padStart(6, '0');
  const padded = String(iconId).padStart(6, '0');
  return `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(`ui/icon/${folder}/${padded}_hr1.tex`)}&format=png`;
}

/**
 * Dawntrail Beastmaster Master's Bestiary (50 tameable beasts, Patch 7.56).
 * Modular schema: append new patch 7.6+/8.x beasts directly to this array.
 */
const RAW_BEASTMASTER_BEASTS: BeastmasterBeastDef[] = [
  { id: 'bst-01', number: 1, name: 'Cu Sith', family: 'Cu Sith', minLevel: 1, patch: '7.56', zone: 'New Gridania', coords: 'X: 11.8, Y: 13.6', sourceType: 'quest', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Slashing', companionAbility: 'Howling Fang', kinshipTrait: 'Pack Instinct', unlockNote: 'Starter familiar granted during "Strangers in the Wood".' },
  { id: 'bst-02', number: 2, name: 'Ground Squirrel', family: 'Squirrel', minLevel: 1, patch: '7.56', zone: 'Central Shroud', coords: 'X: 22.7, Y: 16.4', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Blunt', companionAbility: 'Nut Barrage', kinshipTrait: 'Nimble Scavenger' },
  { id: 'bst-03', number: 3, name: 'Lost Lamb', family: 'Lamb', minLevel: 3, patch: '7.56', zone: 'Middle La Noscea', coords: 'X: 22.4, Y: 25.3', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Blunt', companionAbility: 'Fleece Cushion', kinshipTrait: 'Pastoral Guard' },
  { id: 'bst-04', number: 4, name: 'Pugil', family: 'Pugil', minLevel: 4, patch: '7.56', zone: 'Middle La Noscea', coords: 'X: 20.5, Y: 17.8', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Water', companionAbility: 'Screwdriver', kinshipTrait: 'Tidal Shell' },
  { id: 'bst-05', number: 5, name: 'Opo-opo', family: 'Opo-opo', minLevel: 5, patch: '7.56', zone: 'North Shroud', coords: 'X: 28.5, Y: 24.9', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Blunt', companionAbility: 'Rotten Seed', kinshipTrait: 'Primate Ferocity' },
  { id: 'bst-06', number: 6, name: 'Wild Dodo', family: 'Dodo', minLevel: 6, patch: '7.56', zone: 'Lower La Noscea', coords: 'X: 27.0, Y: 21.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Blunt', companionAbility: 'Beak Flurry', kinshipTrait: 'Plumed Stride' },
  { id: 'bst-07', number: 7, name: 'Cave Bat', family: 'Bat', minLevel: 7, patch: '7.56', zone: 'Middle La Noscea', coords: 'X: 16.0, Y: 13.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Piercing', companionAbility: 'Blood Drain', kinshipTrait: 'Nocturnal Leech' },
  { id: 'bst-08', number: 8, name: 'Coblyn', family: 'Coblyn', minLevel: 8, patch: '7.56', zone: 'Western Thanalan', coords: 'X: 15.0, Y: 29.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Earth', companionAbility: 'Mineral Shard', kinshipTrait: 'Stoneplate Carapace' },
  { id: 'bst-09', number: 9, name: 'Damselfly', family: 'Damselfly', minLevel: 9, patch: '7.56', zone: 'Central Shroud', coords: 'X: 23.0, Y: 21.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Wind', companionAbility: 'Wing Gust', kinshipTrait: 'Aerial Evasion' },
  { id: 'bst-10', number: 10, name: 'Diremite', family: 'Diremite', minLevel: 10, patch: '7.56', zone: 'Central Shroud', coords: 'X: 16.0, Y: 22.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Piercing', companionAbility: 'Silk Web', kinshipTrait: 'Chitinous Grip' },
  { id: 'bst-11', number: 11, name: 'Mandragora', family: 'Mandragora', minLevel: 11, patch: '7.56', zone: 'Central Shroud', coords: 'X: 20.0, Y: 21.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Blunt', companionAbility: 'Dream Flower', kinshipTrait: 'Rooted Vigor' },
  { id: 'bst-12', number: 12, name: 'Megalocrab', family: 'Megalocrab', minLevel: 12, patch: '7.56', zone: 'Eastern La Noscea', coords: 'X: 28.0, Y: 34.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Slashing', companionAbility: 'Big Scissors', kinshipTrait: 'Iron Pincer' },
  { id: 'bst-13', number: 13, name: 'Gesunpest', family: 'Funguar', minLevel: 13, patch: '7.56', zone: 'Central Shroud', coords: 'X: 18.0, Y: 24.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Earth', companionAbility: 'Spore Cloud', kinshipTrait: 'Mycelial Mend' },
  { id: 'bst-14', number: 14, name: 'Wespe', family: 'Wespe', minLevel: 14, patch: '7.56', zone: 'Western Thanalan', coords: 'X: 22.0, Y: 23.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Piercing', companionAbility: 'Sharp Sting', kinshipTrait: 'Venomous Focus' },
  { id: 'bst-15', number: 15, name: 'Desert Vulture', family: 'Vulture', minLevel: 15, patch: '7.56', zone: 'Western Thanalan', coords: 'X: 20.0, Y: 21.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Slashing', companionAbility: 'Wing Cutter', kinshipTrait: 'Carrion Sight' },
  { id: 'bst-16', number: 16, name: 'Puk', family: 'Puk', minLevel: 16, patch: '7.56', zone: 'Eastern La Noscea', coords: 'X: 32.0, Y: 30.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Wind', companionAbility: 'Zephyr Breath', kinshipTrait: 'Gale Resonance' },
  { id: 'bst-17', number: 17, name: 'Dullahan', family: 'Dullahan', minLevel: 16, patch: '7.56', zone: 'The Tam-Tara Deepcroft (Duty)', sourceType: 'duty', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Slashing', companionAbility: 'Villainous Rebuke', kinshipTrait: 'Iron Sentinel', unlockNote: 'Tame inside dungeon or unlock via Kornago Gourd.' },
  { id: 'bst-18', number: 18, name: 'Island Crab', family: 'Crab', minLevel: 17, patch: '7.56', zone: 'Lower La Noscea', coords: 'X: 32.0, Y: 15.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Water', companionAbility: 'Bubble Shower', kinshipTrait: 'Hardened Shell' },
  { id: 'bst-19', number: 19, name: 'Killer Mantis', family: 'Mantis', minLevel: 18, patch: '7.56', zone: 'Western La Noscea', coords: 'X: 21.9, Y: 23.4', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Slashing', companionAbility: 'Rending Scythe', kinshipTrait: 'Razor Reflexes' },
  { id: 'bst-20', number: 20, name: 'Mud Slime', family: 'Slime', minLevel: 19, patch: '7.56', zone: 'Western Thanalan', coords: 'X: 26.0, Y: 24.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Water', companionAbility: 'Corrosive Gel', kinshipTrait: 'Amorphous Bulk' },
  { id: 'bst-21', number: 21, name: 'Flying Trap', family: 'Flying Trap', minLevel: 20, patch: '7.56', zone: 'Central Shroud', coords: 'X: 29.0, Y: 19.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Piercing', companionAbility: 'Snapper Vine', kinshipTrait: 'Siphon Bloom' },
  { id: 'bst-22', number: 22, name: 'Ziz', family: 'Ziz', minLevel: 21, patch: '7.56', zone: 'Eastern Shroud', coords: 'X: 20.0, Y: 25.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Lightning', companionAbility: 'Thunderclap', kinshipTrait: 'Storm Feather' },
  { id: 'bst-23', number: 23, name: 'Sabotender', family: 'Sabotender', minLevel: 22, patch: '7.56', zone: 'Western Thanalan', coords: 'X: 19.0, Y: 20.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Piercing', companionAbility: 'Needle Burst', kinshipTrait: 'Desert Quill' },
  { id: 'bst-24', number: 24, name: 'Stone Golem', family: 'Golem', minLevel: 23, patch: '7.56', zone: 'Central Thanalan', coords: 'X: 22.0, Y: 20.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Earth', companionAbility: 'Boulder Clap', kinshipTrait: 'Bastion Core' },
  { id: 'bst-25', number: 25, name: 'Apkallu', family: 'Apkallu', minLevel: 24, patch: '7.56', zone: 'Eastern La Noscea', coords: 'X: 35.0, Y: 25.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Water', companionAbility: 'Fish Toss', kinshipTrait: 'Coastal Grace' },
  { id: 'bst-26', number: 26, name: 'Adamantoise', family: 'Adamantoise', minLevel: 25, patch: '7.56', zone: 'Eastern La Noscea', coords: 'X: 25.0, Y: 35.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Earth', companionAbility: 'Tortoise Stomp', kinshipTrait: 'Bulwark Shell' },
  { id: 'bst-27', number: 27, name: 'Uragnite', family: 'Uragnite', minLevel: 26, patch: '7.56', zone: 'Eastern La Noscea', coords: 'X: 30.0, Y: 32.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Water', companionAbility: 'Gas Shell', kinshipTrait: 'Retracted Guard' },
  { id: 'bst-28', number: 28, name: 'Sandworm', family: 'Worm', minLevel: 27, patch: '7.56', zone: 'Western Thanalan', coords: 'X: 24.0, Y: 38.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Earth', companionAbility: 'Sand Breath', kinshipTrait: 'Dune Burrower' },
  { id: 'bst-29', number: 29, name: 'Spriggan', family: 'Spriggan', minLevel: 28, patch: '7.56', zone: 'Outer La Noscea', coords: 'X: 23.0, Y: 10.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Earth', companionAbility: 'Hurl Stone', kinshipTrait: 'Gemstone Ward' },
  { id: 'bst-30', number: 30, name: 'Goobbue', family: 'Goobbue', minLevel: 29, patch: '7.56', zone: 'Central Shroud', coords: 'X: 26.0, Y: 18.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Blunt', companionAbility: 'Moldy Sneeze', kinshipTrait: 'Mossy Fortitude' },
  { id: 'bst-31', number: 31, name: 'Gigantoad', family: 'Gigantoad', minLevel: 30, patch: '7.56', zone: 'Eastern Shroud', coords: 'X: 25.0, Y: 22.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Water', companionAbility: 'Labored Leap', kinshipTrait: 'Marsh Elasticity' },
  { id: 'bst-32', number: 32, name: 'Colibri', family: 'Colibri', minLevel: 31, patch: '7.56', zone: 'Southern Thanalan', coords: 'X: 20.0, Y: 35.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Wind', companionAbility: 'Peck Flurry', kinshipTrait: 'Feather Tempo' },
  { id: 'bst-33', number: 33, name: 'Coeurl', family: 'Coeurl', minLevel: 32, patch: '7.56', zone: 'Eastern La Noscea', coords: 'X: 28.0, Y: 28.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Lightning', companionAbility: 'Blaster', kinshipTrait: 'Predator Grace' },
  { id: 'bst-34', number: 34, name: 'Raptor', family: 'Raptor', minLevel: 33, patch: '7.56', zone: 'Upper La Noscea', coords: 'X: 30.0, Y: 23.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Slashing', companionAbility: 'Foul Breath', kinshipTrait: 'Pack Hunter' },
  { id: 'bst-35', number: 35, name: 'Drake', family: 'Drake', minLevel: 34, patch: '7.56', zone: 'Southern Thanalan', coords: 'X: 23.0, Y: 38.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Fire', companionAbility: 'Burning Breath', kinshipTrait: 'Scale Heat' },
  { id: 'bst-36', number: 36, name: 'Buffalo', family: 'Buffalo', minLevel: 35, patch: '7.56', zone: 'Coerthas Central Highlands', coords: 'X: 28.0, Y: 18.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Blunt', companionAbility: 'Big Horn', kinshipTrait: 'Tundra Charge' },
  { id: 'bst-37', number: 37, name: 'Treant', family: 'Treant', minLevel: 36, patch: '7.56', zone: 'North Shroud', coords: 'X: 20.0, Y: 28.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Earth', companionAbility: 'Arboreal Storm', kinshipTrait: 'Ancient Bark' },
  { id: 'bst-38', number: 38, name: 'Antling', family: 'Antling', minLevel: 37, patch: '7.56', zone: 'Southern Thanalan', coords: 'X: 20.0, Y: 30.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Piercing', companionAbility: 'Antling Charge', kinshipTrait: 'Colony Resolve' },
  { id: 'bst-39', number: 39, name: 'Morbol', family: 'Morbol', minLevel: 38, patch: '7.56', zone: 'Central Shroud', coords: 'X: 14.0, Y: 24.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Unaspected', companionAbility: 'Noxious Breath', kinshipTrait: 'Blight Aura' },
  { id: 'bst-40', number: 40, name: 'Ghost', family: 'Ghost', minLevel: 39, patch: '7.56', zone: 'Outer La Noscea', coords: 'X: 20.0, Y: 15.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Night recommended', damageElement: 'Ice', companionAbility: 'Frightful Roar', kinshipTrait: 'Spectral Veil' },
  { id: 'bst-41', number: 41, name: 'Salamander', family: 'Salamander', minLevel: 40, patch: '7.56', zone: 'Southern Thanalan', coords: 'X: 25.0, Y: 14.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Fire', companionAbility: 'Flame Breath', kinshipTrait: 'Ember Hide' },
  { id: 'bst-42', number: 42, name: 'Cobra', family: 'Cobra', minLevel: 41, patch: '7.56', zone: 'Southern Thanalan', coords: 'X: 21.0, Y: 37.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Piercing', companionAbility: 'Coiled Strike', kinshipTrait: 'Venom Fang' },
  { id: 'bst-43', number: 43, name: 'Rotting Goobbue', family: 'Goobbue', minLevel: 42, patch: '7.56', zone: 'North Shroud', coords: 'X: 18.0, Y: 20.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Earth', companionAbility: 'Putrid Pulse', kinshipTrait: 'Decay Bulwark' },
  { id: 'bst-44', number: 44, name: 'Zu', family: 'Zu', minLevel: 43, patch: '7.56', zone: 'Pharos Sirius (Duty) / North Shroud', sourceType: 'duty', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Wind', companionAbility: 'Sonic Dive', kinshipTrait: 'Raptor Wing', unlockNote: 'Available via duty encounter or Kornago Gourd.' },
  { id: 'bst-45', number: 45, name: 'Ice Golem', family: 'Golem', minLevel: 44, patch: '7.56', zone: 'Coerthas Central Highlands', coords: 'X: 15.0, Y: 22.0', sourceType: 'overworld', weatherCondition: 'Snow / Blizzard', timeCondition: 'Anytime', damageElement: 'Ice', companionAbility: 'Glacial Slam', kinshipTrait: 'Frost Core' },
  { id: 'bst-46', number: 46, name: 'Karlabos', family: 'Karlabos', minLevel: 45, patch: '7.56', zone: 'Western La Noscea', coords: 'X: 18.0, Y: 22.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Water', companionAbility: 'Aqua Tail', kinshipTrait: 'Abyssal Carapace' },
  { id: 'bst-47', number: 47, name: 'Chimera', family: 'Chimera', minLevel: 48, patch: '7.56', zone: 'Northern Thanalan', coords: 'X: 20.0, Y: 22.0', sourceType: 'overworld', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Lightning', companionAbility: 'Tri-Elemental Roar', kinshipTrait: 'Twin-Head Mastery' },
  { id: 'bst-48', number: 48, name: 'Hydra', family: 'Hydra', minLevel: 50, patch: '7.56', zone: 'Halatali (Hard) / Crucible Gourd', sourceType: 'gourd', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Fire', companionAbility: 'Triumvirate Fang', kinshipTrait: 'Regenerative Heads', unlockNote: 'Rare familiar — exchange Remnants of Resilience for a Kornago Gourd if preferred.' },
  { id: 'bst-49', number: 49, name: 'Rafflesia', family: 'Morbol', minLevel: 50, patch: '7.56', zone: 'Second Coil - Turn 1 / Crucible Gourd', sourceType: 'gourd', weatherCondition: 'Any', timeCondition: 'Anytime', damageElement: 'Earth', companionAbility: 'Floral Devour', kinshipTrait: 'Sovereign Bloom', unlockNote: 'Available via duty encounter or Kornago Gourd.' },
  { id: 'bst-50', number: 50, name: 'Behemoth', family: 'Behemoth', minLevel: 50, patch: '7.56', zone: 'Coerthas Central Highlands (FATE)', coords: 'X: 7.0, Y: 14.0', sourceType: 'fate', weatherCondition: 'Any (FATE spawn)', timeCondition: 'FATE: "He Taketh It with His Eyes"', damageElement: 'Lightning', companionAbility: 'Ecliptic Meteor', kinshipTrait: 'Apex Monarch', unlockNote: 'Boss FATE capture or Crucible of the Unbroken Kornago Gourd shortcut.' },
];

export const BEASTMASTER_BEASTS: BeastmasterBeastDef[] = RAW_BEASTMASTER_BEASTS.map((beast) => {
  const iconId = beast.iconId ?? BEASTMASTER_BEAST_ICON_IDS[beast.number];
  return {
    ...beast,
    iconId,
    iconUrl: beast.iconUrl ?? getBeastmasterBeastIconUrl(iconId),
  };
});
