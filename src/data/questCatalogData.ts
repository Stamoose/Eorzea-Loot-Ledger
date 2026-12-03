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

export const QUEST_CATALOG: QuestCatalogEntry[] = (
  rawQuestCatalog as QuestCatalogEntry[]
)
  .slice()
  .sort((a, b) => {
    const expDiff = (EXPANSION_RANK[a.expansion] ?? 99) - (EXPANSION_RANK[b.expansion] ?? 99);
    if (expDiff !== 0) return expDiff;
    const catDiff = (CATEGORY_RANK[a.category] ?? 99) - (CATEGORY_RANK[b.category] ?? 99);
    if (catDiff !== 0) return catDiff;
    const lvlDiff = (a.level || 1) - (b.level || 1);
    if (lvlDiff !== 0) return lvlDiff;
    return a.id - b.id;
  });

export const QUEST_CATALOG_BY_ID = new Map<number, QuestCatalogEntry>(
  QUEST_CATALOG.map((q) => [q.id, q])
);
