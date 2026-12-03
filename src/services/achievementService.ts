import { safeGetItem, safeSetItem } from './storageService';
import {
  TitleExpansion,
  TITLE_EXPANSIONS,
  resolveExpansionFromPatchAndType,
} from './titleService';

export type AchievementExpansion = TitleExpansion;

export const ACHIEVEMENT_EXPANSIONS: AchievementExpansion[] = [...TITLE_EXPANSIONS];

export const ACHIEVEMENT_TYPES = [
  'Battle',
  'PvP',
  'Character',
  'Items',
  'Crafting & Gathering',
  'Quests',
  'Exploration',
  'Grand Company',
  'Legacy',
] as const;

export type AchievementTypeName = (typeof ACHIEVEMENT_TYPES)[number];

export type AchievementRewardType = 'none' | 'title' | 'item';

export interface FFXIVAchievement {
  id: number;
  name: string;
  description: string;
  points: number;
  order: number;
  patch: string;
  expansion: AchievementExpansion;
  rarityPercent: number | null;
  rarityLabel: string;
  icon: string;
  typeName: string;
  categoryName: string;
  rewardType: AchievementRewardType;
  rewardTitleId?: number;
  rewardTitleName?: string;
  rewardTitleFemaleName?: string;
  rewardItemName?: string;
  rewardCollectibleLabel?: string;
}

export interface CachedAchievementCatalog {
  updatedAt: number;
  achievements: FFXIVAchievement[];
}

export interface AchievementUserTrackingState {
  starredIds: number[];
  ffxivCollectUnlockedIds: number[];
  ffxivCollectLastSync?: number;
  ffxivCollectStatus?: 'ok' | 'private' | 'not_found' | 'error';
}

export interface FfxivCollectCharacterAchievementsResult {
  status: 'ok' | 'private' | 'not_found' | 'error';
  unlockedAchievementIds: number[];
}

const ACHIEVEMENT_CATALOG_STORAGE_KEY = 'ffxiv_achievements_catalog_v1';
const ACHIEVEMENT_USER_STATE_STORAGE_KEY = 'ffxiv_achievement_tracker_user_v1';
const ACHIEVEMENT_CATALOG_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

let memoryAchievementCatalog: CachedAchievementCatalog | null = null;
let inflightAchievementCatalogPromise: Promise<{
  achievements: FFXIVAchievement[];
  updatedAt: number;
  fromCache: boolean;
}> | null = null;

function stripTitleEllipsis(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  return trimmed.replace(/^[…\.]{1,3}/, '').replace(/[…\.]{1,3}$/, '').trim() || trimmed;
}

function parseRarityPercent(owned?: string | null): number | null {
  if (!owned || typeof owned !== 'string') return null;
  const num = parseFloat(owned.replace('%', '').trim());
  return Number.isFinite(num) ? num : null;
}

function inferRewardCollectibleLabel(itemName: string): string {
  const lower = itemName.toLowerCase();
  if (/\b(whistle|horn|flute|pipe|key|trumpet|bell|resonator|identification key)\b/i.test(lower)) {
    return 'Mount';
  }
  if (/\b(wind-up|clockwork|minion|mammet|pup|calf|cub|kitten|hatchling|baby)\b/i.test(lower)) {
    return 'Minion';
  }
  if (lower.includes('orchestrion roll')) return 'Orchestrion Roll';
  if (lower.endsWith(' card')) return 'Triple Triad Card';
  if (lower.includes('ballroom etiquette') || lower.startsWith('emote:')) return 'Emote';
  if (lower.includes('the faces we wear') || lower.includes('spectacles') || lower.includes('glasses') || lower.includes('parasol')) {
    return 'Fashion / Facewear';
  }
  if (lower.includes('barding')) return 'Chocobo Barding';
  if (lower.includes('framing kit')) return 'Framer Kit';
  return 'Item / Gear';
}

function normalizeFfxivCollectAchievement(raw: any): FFXIVAchievement | null {
  const id = Number(raw?.id);
  const name = String(raw?.name || '').trim();
  if (!Number.isFinite(id) || id <= 0 || !name) return null;

  const patch = String(raw?.patch || '2.0').trim();
  const ownedRaw = typeof raw?.owned === 'string' ? raw.owned.trim() : '';
  const rarityPercent = parseRarityPercent(ownedRaw);
  const typeName = String(raw?.type?.name || 'General').trim();
  const categoryName = String(raw?.category?.name || typeName || 'General').trim();

  const reward = raw?.reward && typeof raw.reward === 'object' ? raw.reward : null;
  let rewardType: AchievementRewardType = 'none';
  let rewardTitleId: number | undefined;
  let rewardTitleName: string | undefined;
  let rewardTitleFemaleName: string | undefined;
  let rewardItemName: string | undefined;
  let rewardCollectibleLabel: string | undefined;

  if (reward?.type === 'Title' && reward.title) {
    rewardType = 'title';
    const tid = Number(reward.title.id);
    if (Number.isFinite(tid) && tid > 0) rewardTitleId = tid;
    const mName = stripTitleEllipsis(String(reward.title.name || ''));
    const fName = stripTitleEllipsis(String(reward.title.female_name || mName));
    if (mName) rewardTitleName = mName;
    if (fName) rewardTitleFemaleName = fName;
  } else if (reward?.type === 'Item' && reward.name) {
    rewardType = 'item';
    rewardItemName = String(reward.name).trim();
    rewardCollectibleLabel = inferRewardCollectibleLabel(rewardItemName);
  }

  return {
    id,
    name,
    description: String(raw?.description || '').trim() || 'Achievement objective',
    points: Number(raw?.points) || 0,
    order: Number(raw?.order) || id,
    patch,
    expansion: resolveExpansionFromPatchAndType(patch, typeName),
    rarityPercent,
    rarityLabel: ownedRaw || (rarityPercent !== null ? `${rarityPercent}%` : '—'),
    icon: String(raw?.icon || '').trim(),
    typeName,
    categoryName,
    rewardType,
    ...(rewardTitleId ? { rewardTitleId } : {}),
    ...(rewardTitleName ? { rewardTitleName } : {}),
    ...(rewardTitleFemaleName ? { rewardTitleFemaleName } : {}),
    ...(rewardItemName ? { rewardItemName } : {}),
    ...(rewardCollectibleLabel ? { rewardCollectibleLabel } : {}),
  };
}

export function loadCachedAchievementCatalog(): CachedAchievementCatalog | null {
  if (memoryAchievementCatalog && memoryAchievementCatalog.achievements.length > 0) {
    return memoryAchievementCatalog;
  }
  try {
    const raw = safeGetItem(ACHIEVEMENT_CATALOG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.updatedAt === 'number' &&
      Array.isArray(parsed.achievements) &&
      parsed.achievements.length > 0
    ) {
      memoryAchievementCatalog = {
        updatedAt: parsed.updatedAt,
        achievements: (parsed.achievements as FFXIVAchievement[]).map((a) => ({
          ...a,
          expansion: resolveExpansionFromPatchAndType(a.patch, a.typeName),
        })),
      };
      return memoryAchievementCatalog;
    }
  } catch {
    // ignore corrupt cache
  }
  return null;
}

function saveCachedAchievementCatalog(catalog: CachedAchievementCatalog): void {
  memoryAchievementCatalog = catalog;
  try {
    safeSetItem(ACHIEVEMENT_CATALOG_STORAGE_KEY, JSON.stringify(catalog));
  } catch {
    // ignore storage quota errors; memoryAchievementCatalog holds it for the session
  }
}

export async function fetchMasterAchievementCatalog(): Promise<{
  achievements: FFXIVAchievement[];
  updatedAt: number;
  fromCache: boolean;
}> {
  const cached = loadCachedAchievementCatalog();
  if (
    cached &&
    cached.achievements.length > 0 &&
    Date.now() - cached.updatedAt < ACHIEVEMENT_CATALOG_TTL_MS
  ) {
    return {
      achievements: cached.achievements,
      updatedAt: cached.updatedAt,
      fromCache: true,
    };
  }

  if (inflightAchievementCatalogPromise) {
    return inflightAchievementCatalogPromise;
  }

  inflightAchievementCatalogPromise = (async () => {
    try {
      const res = await fetch('https://ffxivcollect.com/api/achievements', {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`FFXIV Collect returned HTTP ${res.status}`);
      }
      const json = await res.json();
      const rawResults = Array.isArray(json?.results)
        ? json.results
        : Array.isArray(json)
        ? json
        : [];
      const normalized: FFXIVAchievement[] = [];
      for (const item of rawResults) {
        const a = normalizeFfxivCollectAchievement(item);
        if (a) normalized.push(a);
      }

      normalized.sort((a, b) => a.order - b.order || a.id - b.id);
      if (normalized.length > 0) {
        const updatedAt = Date.now();
        saveCachedAchievementCatalog({ updatedAt, achievements: normalized });
        return { achievements: normalized, updatedAt, fromCache: false };
      }
    } catch (err) {
      if (cached && cached.achievements.length > 0) {
        return {
          achievements: cached.achievements,
          updatedAt: cached.updatedAt,
          fromCache: true,
        };
      }
      throw err;
    } finally {
      inflightAchievementCatalogPromise = null;
    }

    if (cached && cached.achievements.length > 0) {
      return {
        achievements: cached.achievements,
        updatedAt: cached.updatedAt,
        fromCache: true,
      };
    }
    return { achievements: [], updatedAt: Date.now(), fromCache: false };
  })();

  return inflightAchievementCatalogPromise;
}

export async function fetchFfxivCollectCharacterAchievements(
  lodestoneId: string
): Promise<FfxivCollectCharacterAchievementsResult> {
  const cleanId = (lodestoneId || '').replace(/\D+/g, '').trim();
  if (!cleanId) {
    return { status: 'error', unlockedAchievementIds: [] };
  }

  try {
    const profileRes = await fetch(
      `https://ffxivcollect.com/api/characters/${encodeURIComponent(cleanId)}`,
      { headers: { Accept: 'application/json' } }
    );

    if (profileRes.status === 404) {
      return { status: 'not_found', unlockedAchievementIds: [] };
    }
    if (profileRes.status === 403) {
      return { status: 'private', unlockedAchievementIds: [] };
    }
    if (!profileRes.ok) {
      return { status: 'error', unlockedAchievementIds: [] };
    }

    const profileJson = await profileRes.json();
    if (profileJson?.achievements && profileJson.achievements.public === false) {
      return { status: 'private', unlockedAchievementIds: [] };
    }

    const achRes = await fetch(
      `https://ffxivcollect.com/api/characters/${encodeURIComponent(cleanId)}/achievements/owned`,
      { headers: { Accept: 'application/json' } }
    );

    if (achRes.status === 403) {
      return { status: 'private', unlockedAchievementIds: [] };
    }
    if (achRes.status === 404) {
      return { status: 'not_found', unlockedAchievementIds: [] };
    }
    if (!achRes.ok) {
      return { status: 'error', unlockedAchievementIds: [] };
    }

    const achJson = await achRes.json();
    const arr = Array.isArray(achJson)
      ? achJson
      : Array.isArray(achJson?.results)
      ? achJson.results
      : [];

    const unlockedAchievementIds = Array.from(
      new Set<number>(
        arr
          .map((item: any) => Number(item?.id))
          .filter((id: number) => Number.isFinite(id) && id > 0)
      )
    ).sort((a, b) => a - b);

    return { status: 'ok', unlockedAchievementIds };
  } catch {
    return { status: 'error', unlockedAchievementIds: [] };
  }
}

const EMPTY_ACHIEVEMENT_USER_STATE: AchievementUserTrackingState = {
  starredIds: [],
  ffxivCollectUnlockedIds: [],
};

export function loadAchievementUserTrackingState(
  profileKey: string
): AchievementUserTrackingState {
  try {
    const raw = safeGetItem(ACHIEVEMENT_USER_STATE_STORAGE_KEY);
    if (!raw) return { ...EMPTY_ACHIEVEMENT_USER_STATE };
    const all = JSON.parse(raw);
    const entry = all?.[profileKey] || (profileKey === 'default' ? all?.default : null);
    if (!entry || typeof entry !== 'object') return { ...EMPTY_ACHIEVEMENT_USER_STATE };
    const cleanNums = (arr: any): number[] =>
      Array.isArray(arr)
        ? Array.from(new Set(arr.map(Number).filter((n) => Number.isFinite(n) && n > 0)))
        : [];
    return {
      starredIds: cleanNums(entry.starredIds),
      ffxivCollectUnlockedIds: cleanNums(entry.ffxivCollectUnlockedIds),
      ffxivCollectLastSync:
        typeof entry.ffxivCollectLastSync === 'number' ? entry.ffxivCollectLastSync : undefined,
      ffxivCollectStatus: entry.ffxivCollectStatus,
    };
  } catch {
    return { ...EMPTY_ACHIEVEMENT_USER_STATE };
  }
}

export function saveAchievementUserTrackingState(
  profileKey: string,
  state: AchievementUserTrackingState
): void {
  try {
    const raw = safeGetItem(ACHIEVEMENT_USER_STATE_STORAGE_KEY);
    const all = raw ? JSON.parse(raw) : {};
    const nextAll = all && typeof all === 'object' ? { ...all } : {};
    nextAll[profileKey] = state;
    safeSetItem(ACHIEVEMENT_USER_STATE_STORAGE_KEY, JSON.stringify(nextAll));
  } catch {
    // ignore storage errors
  }
}
