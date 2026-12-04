import rawQuestCatalog from './questCatalog.json';
import rawQuestRewardIcons from './questRewardIcons.json';

export interface QuestRewardIconMeta {
  itemId?: number;
  icon: string;
}

export const QUEST_REWARD_ICONS: Record<string, QuestRewardIconMeta> =
  rawQuestRewardIcons as Record<string, QuestRewardIconMeta>;

export type QuestExpansion =
  | 'Dawntrail'
  | 'Endwalker'
  | 'Shadowbringers'
  | 'Stormblood'
  | 'Heavensward'
  | 'A Realm Reborn';

export const QUEST_EXPANSIONS: QuestExpansion[] = [
  'Dawntrail',
  'Endwalker',
  'Shadowbringers',
  'Stormblood',
  'Heavensward',
  'A Realm Reborn',
];

export type QuestCategoryId =
  | 'msq'
  | 'chronicles'
  | 'job_role'
  | 'allied_society'
  | 'side_story'
  | 'zone_side';

export type QuestTypeFilter =
  | 'all'
  | 'msq'
  | 'chronicles'
  | 'feature'
  | 'job_role'
  | 'allied_society'
  | 'side_story'
  | 'zone_side';

export const QUEST_TYPE_OPTIONS: { id: QuestTypeFilter; label: string }[] = [
  { id: 'all', label: 'All Quest Types' },
  { id: 'msq', label: 'Main Scenario (MSQ)' },
  { id: 'chronicles', label: 'Chronicles of a New Era' },
  { id: 'feature', label: 'Blue Quests' },
  { id: 'job_role', label: 'Job & Role Quests' },
  { id: 'allied_society', label: 'Allied Societies' },
  { id: 'side_story', label: 'Hildibrand & Major Side Stories' },
  { id: 'zone_side', label: 'Side Quests' },
];

export const QUEST_CATEGORY_LABELS: Record<QuestCategoryId, string> = {
  msq: 'Main Scenario (MSQ)',
  chronicles: 'Chronicles of a New Era',
  job_role: 'Job & Role Quests',
  allied_society: 'Allied Societies',
  side_story: 'Hildibrand & Major Side Stories',
  zone_side: 'Side Quest',
};

export interface QuestRequiredItem {
  itemId: number;
  name: string;
  quantity: number;
}

export interface QuestCatalogEntry {
  id: number;
  name: string;
  expansion: QuestExpansion;
  category: QuestCategoryId;
  genre: string;
  zone: string;
  startZone?: string;
  npc: string;
  x?: number;
  y?: number;
  level: number;
  isFeatureUnlock: boolean;
  isRepeatable?: boolean;
  isLevelSynced?: boolean;
  rewards?: string[];
  reqItems?: QuestRequiredItem[];
}

const EXPANSION_RANK: Record<QuestExpansion, number> = {
  Dawntrail: 0,
  Endwalker: 1,
  Shadowbringers: 2,
  Stormblood: 3,
  Heavensward: 4,
  'A Realm Reborn': 5,
};

const CATEGORY_RANK: Record<QuestCategoryId, number> = {
  msq: 0,
  chronicles: 1,
  job_role: 2,
  allied_society: 3,
  side_story: 4,
  zone_side: 5,
};

const DEDUPED_QUEST_CATALOG: QuestCatalogEntry[] = (() => {
  const byId = new Map<number, QuestCatalogEntry>();
  for (const q of rawQuestCatalog as QuestCatalogEntry[]) {
    if (!q || typeof q.id !== 'number') continue;
    if (!byId.has(q.id)) {
      byId.set(q.id, q);
    }
  }
  return Array.from(byId.values()).sort((a, b) => {
    const expDiff = (EXPANSION_RANK[a.expansion] ?? 99) - (EXPANSION_RANK[b.expansion] ?? 99);
    if (expDiff !== 0) return expDiff;
    const catDiff = (CATEGORY_RANK[a.category] ?? 99) - (CATEGORY_RANK[b.category] ?? 99);
    if (catDiff !== 0) return catDiff;
    const lvlDiff = (a.level || 1) - (b.level || 1);
    if (lvlDiff !== 0) return lvlDiff;
    return a.id - b.id;
  });
})();

export const QUEST_CATALOG: QuestCatalogEntry[] = DEDUPED_QUEST_CATALOG;

export const QUEST_CATALOG_BY_ID = new Map<number, QuestCatalogEntry>(
  QUEST_CATALOG.map((q) => [q.id, q])
);

const ARR_CLOSE_TO_HOME_IDS = new Set<number>([
  65621, 65659, 65660, // Gridania
  65644, 65645, // Limsa Lominsa
  66104, 66105, 66106, // Ul'dah
]);

const ARR_CITY_BRANCH_IDS: Record<'gridania' | 'limsa' | 'uldah', Set<number>> = {
  gridania: new Set([
    65564, 65621, 65659, 65660, 65665, 65697, 65711, 65712, 65737, 65912, 65913,
    65915, 65916, 65917, 65920, 65923, 65981, 65982, 65983, 65984, 65985, 66043,
    66209, 69390, 69391,
  ]),
  limsa: new Set([
    65644, 65645, 65933, 65938, 65939, 65942, 65948, 65949, 65950, 65951, 65998,
    65999, 66001, 66002, 66003, 66004, 66005, 66079, 66080, 66081, 66082, 66212,
    66225, 66226,
  ]),
  uldah: new Set([
    65839, 65843, 65856, 65864, 65865, 65866, 65868, 65869, 65870, 65872, 66039,
    66064, 66086, 66087, 66088, 66104, 66105, 66106, 66131, 66159, 66164, 66177,
    66207, 66210, 69388, 69389,
  ]),
};

const ARR_CONVERGENCE_MSQ_IDS = [65781, 66045, 66047, 66049];

const ARR_GC_BRANCH_IDS: Record<'adder' | 'maelstrom' | 'flames', Set<number>> = {
  adder: new Set([66216, 66219]),
  maelstrom: new Set([66217, 66220]),
  flames: new Set([66218, 66221]),
};

function setHasAny(completed: Set<number>, branch: Set<number>): boolean {
  for (const id of branch) {
    if (completed.has(id)) return true;
  }
  return false;
}

/**
 * Filters out mutually exclusive ARR starting-city MSQs, Close to Home class variants,
 * and Lv. 20 Grand Company allegiance branches once synced quest data reveals which branch
 * the character actually took. Always retains any quest explicitly in completedQuestSet.
 */
export function filterReachableQuests(
  catalog: QuestCatalogEntry[],
  completedQuestSet: Set<number>
): QuestCatalogEntry[] {
  if (!completedQuestSet || completedQuestSet.size === 0) return catalog;

  const hasCloseToHome = setHasAny(completedQuestSet, ARR_CLOSE_TO_HOME_IDS);
  const gridaniaDone = setHasAny(completedQuestSet, ARR_CITY_BRANCH_IDS.gridania);
  const limsaDone = setHasAny(completedQuestSet, ARR_CITY_BRANCH_IDS.limsa);
  const uldahDone = setHasAny(completedQuestSet, ARR_CITY_BRANCH_IDS.uldah);
  const anyCityOrConvergence =
    gridaniaDone ||
    limsaDone ||
    uldahDone ||
    ARR_CONVERGENCE_MSQ_IDS.some((id) => completedQuestSet.has(id));

  const adderDone = setHasAny(completedQuestSet, ARR_GC_BRANCH_IDS.adder);
  const maelstromDone = setHasAny(completedQuestSet, ARR_GC_BRANCH_IDS.maelstrom);
  const flamesDone = setHasAny(completedQuestSet, ARR_GC_BRANCH_IDS.flames);
  const anyGcDone = adderDone || maelstromDone || flamesDone;

  if (!hasCloseToHome && !anyCityOrConvergence && !anyGcDone) {
    return catalog;
  }

  return catalog.filter((q) => {
    if (completedQuestSet.has(q.id)) return true;

    if (hasCloseToHome && ARR_CLOSE_TO_HOME_IDS.has(q.id)) {
      return false;
    }

    if (anyCityOrConvergence) {
      const inOtherCity =
        (ARR_CITY_BRANCH_IDS.gridania.has(q.id) && !gridaniaDone) ||
        (ARR_CITY_BRANCH_IDS.limsa.has(q.id) && !limsaDone) ||
        (ARR_CITY_BRANCH_IDS.uldah.has(q.id) && !uldahDone);
      if (inOtherCity) return false;
    }

    if (anyGcDone) {
      const inOtherGc =
        (ARR_GC_BRANCH_IDS.adder.has(q.id) && !adderDone) ||
        (ARR_GC_BRANCH_IDS.maelstrom.has(q.id) && !maelstromDone) ||
        (ARR_GC_BRANCH_IDS.flames.has(q.id) && !flamesDone);
      if (inOtherGc) return false;
    }

    return true;
  });
}
