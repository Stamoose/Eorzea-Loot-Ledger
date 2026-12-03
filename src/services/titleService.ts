import { safeGetItem, safeSetItem } from './storageService';

export type TitleCategoryFilter =
  | 'All'
  | 'Raids'
  | 'Trials'
  | 'Deep Dungeon'
  | 'Eureka & Bozja'
  | 'Crafting & Gathering'
  | 'PvP'
  | 'Quests'
  | 'General';

export type TitleExpansion =
  | 'Dawntrail'
  | 'Endwalker'
  | 'Shadowbringers'
  | 'Stormblood'
  | 'Heavensward'
  | 'A Realm Reborn'
  | 'General & Legacy';

export interface FFXIVTitle {
  id: number;
  name: string;
  femaleName: string;
  rawName: string;
  rawFemaleName: string;
  isPrefix: boolean;
  order: number;
  patch: string;
  expansion: TitleExpansion;
  rarityPercent: number | null;
  rarityLabel: string;
  icon: string;
  achievementId?: number;
  achievementName: string;
  unlockRequirement: string;
  achievementPoints?: number;
  achievementType: string;
  achievementCategory: string;
  category: Exclude<TitleCategoryFilter, 'All'>;
}

export interface CachedTitleCatalog {
  updatedAt: number;
  titles: FFXIVTitle[];
}

export interface NewlyUnlockedTitleEntry {
  id: number;
  detectedAt: number;
}

export interface TitleUserTrackingState {
  starredIds: number[];
  ffxivCollectUnlockedIds: number[];
  ffxivCollectActiveTitleId?: number;
  ffxivCollectActiveTitleName?: string;
  ffxivCollectLastSync?: number;
  ffxivCollectStatus?: 'ok' | 'private' | 'not_found' | 'error';
  baselineInitialized?: boolean;
  hasFullSyncBaseline?: boolean;
  knownUnlockedIds?: number[];
  newlyUnlockedEntries?: NewlyUnlockedTitleEntry[];
}

export interface FfxivCollectCharacterTitlesResult {
  status: 'ok' | 'private' | 'not_found' | 'error';
  unlockedTitleIds: number[];
  activeTitleId?: number;
  activeTitleName?: string;
  characterName?: string;
}

const TITLE_CATALOG_STORAGE_KEY = 'ffxiv_titles_catalog_v1';
const TITLE_USER_STATE_STORAGE_KEY = 'ffxiv_title_tracker_user_v1';
const TITLE_CATALOG_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
export const TITLE_NEW_UNLOCK_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export const TITLE_CATEGORIES: Exclude<TitleCategoryFilter, 'All'>[] = [
  'Raids',
  'Trials',
  'Deep Dungeon',
  'Eureka & Bozja',
  'Crafting & Gathering',
  'PvP',
  'Quests',
  'General',
];

export const TITLE_EXPANSIONS: TitleExpansion[] = [
  'Dawntrail',
  'Endwalker',
  'Shadowbringers',
  'Stormblood',
  'Heavensward',
  'A Realm Reborn',
  'General & Legacy',
];

export type BroadCategoryPillar =
  | 'Battle & Raids'
  | 'PvP'
  | 'Crafting & Gathering'
  | 'Quests & Story'
  | 'Exploration'
  | 'Character & General'
  | 'Grand Company'
  | 'Legacy';

export const BROAD_CATEGORY_PILLARS: BroadCategoryPillar[] = [
  'Battle & Raids',
  'PvP',
  'Crafting & Gathering',
  'Quests & Story',
  'Exploration',
  'Character & General',
  'Grand Company',
  'Legacy',
];

export function resolveBroadCategoryPillar(
  achievementType?: string | null,
  fallbackTitleCategory?: Exclude<TitleCategoryFilter, 'All'> | null
): BroadCategoryPillar {
  const t = (achievementType || '').trim().toLowerCase();
  if (t === 'battle') return 'Battle & Raids';
  if (t === 'pvp') return 'PvP';
  if (t === 'crafting & gathering') return 'Crafting & Gathering';
  if (t === 'quests') return 'Quests & Story';
  if (t === 'exploration') return 'Exploration';
  if (t === 'grand company') return 'Grand Company';
  if (t === 'legacy') return 'Legacy';
  if (t === 'character' || t === 'items' || t === 'general') {
    return 'Character & General';
  }

  if (fallbackTitleCategory) {
    if (
      fallbackTitleCategory === 'Raids' ||
      fallbackTitleCategory === 'Trials' ||
      fallbackTitleCategory === 'Deep Dungeon' ||
      fallbackTitleCategory === 'Eureka & Bozja'
    ) {
      return 'Battle & Raids';
    }
    if (fallbackTitleCategory === 'PvP') return 'PvP';
    if (fallbackTitleCategory === 'Crafting & Gathering') return 'Crafting & Gathering';
    if (fallbackTitleCategory === 'Quests') return 'Quests & Story';
  }

  return 'Character & General';
}

function stripTitleEllipsis(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  return trimmed.replace(/^[…\.]{1,3}/, '').replace(/[…\.]{1,3}$/, '').trim() || trimmed;
}

export function resolveExpansionFromPatchAndType(
  patchStr?: string | null,
  typeName?: string | null
): TitleExpansion {
  if ((typeName || '').trim().toLowerCase() === 'legacy') {
    return 'General & Legacy';
  }
  const clean = (patchStr || '').trim();
  const major = parseFloat(clean);
  if (!Number.isFinite(major) || major < 2.0) return 'General & Legacy';
  if (major >= 7.0) return 'Dawntrail';
  if (major >= 6.0) return 'Endwalker';
  if (major >= 5.0) return 'Shadowbringers';
  if (major >= 4.0) return 'Stormblood';
  if (major >= 3.0) return 'Heavensward';
  return 'A Realm Reborn';
}

function parseRarityPercent(owned?: string | null): number | null {
  if (!owned || typeof owned !== 'string') return null;
  const num = parseFloat(owned.replace('%', '').trim());
  return Number.isFinite(num) ? num : null;
}

function classifyTitleCategory(raw: {
  name?: string;
  achievementName?: string;
  achievementDesc?: string;
  achievementType?: string;
  achievementCategory?: string;
}): Exclude<TitleCategoryFilter, 'All'> {
  const type = (raw.achievementType || '').trim();
  const cat = (raw.achievementCategory || '').trim();
  const hay = `${raw.name || ''} ${raw.achievementName || ''} ${raw.achievementDesc || ''}`.toLowerCase();

  // Deep Dungeon (check before general Battle/Items)
  if (
    cat === 'Deep Dungeon Weapons' ||
    /\b(deep dungeon|palace of the dead|heaven-on-high|eureka orthos|pilgrim's traverse|potd|kinna|padjali|empyrean|orthos|necromancer|lone hero)\b/i.test(
      hay
    )
  ) {
    return 'Deep Dungeon';
  }

  // Eureka & Bozja / Field Operations
  if (
    cat === 'Field Operations' ||
    /\b(eureka|anemos|pagos|pyros|hydatos|baldesion|bozja|bozjan|zadnor|delubrum reginae|castrum lacus litore|dalriada|southern front|occult crescent|forked tower)\b/i.test(
      hay
    )
  ) {
    return 'Eureka & Bozja';
  }

  // PvP
  if (
    type === 'PvP' ||
    cat === 'Frontline' ||
    cat === 'Rival Wings' ||
    cat === "The Wolves' Den" ||
    cat === 'Ranking' ||
    /\b(crystalline conflict|frontline|rival wings|wolves' den|feast|series malmstone)\b/i.test(hay)
  ) {
    return 'PvP';
  }

  // Crafting & Gathering
  if (
    type === 'Crafting & Gathering' ||
    [
      'Fisher',
      'Botanist',
      'Miner',
      'Culinarian',
      'Alchemist',
      'Weaver',
      'Leatherworker',
      'Goldsmith',
      'Armorer',
      'Blacksmith',
      'Carpenter',
      'Collectables',
      'All Disciplines',
      'Gathering',
      'Desynthesis',
      'Materia',
    ].includes(cat) ||
    /\b(cosmic tool|resplendent|skysteel|ishgardian restoration|firmament|diadem|ocean fishing|splendorous)\b/i.test(
      hay
    )
  ) {
    return 'Crafting & Gathering';
  }

  // Trials
  if (
    cat === 'Trials' ||
    /\b(trial|extreme|unreal|warring triad|four lords|sorrow of werlyt|minstrel's ballad)\b/i.test(hay)
  ) {
    return 'Trials';
  }

  // Raids
  if (
    cat === 'Raids' ||
    /\b(savage|ultimate|binding coil|second coil|final coil|alexander|omega|eden|pandaemonium|pandæmonium|arcadion|criterion|another sil'dihn|another mount rokkon|another aloalo|chaotic|cloud of darkness \(chaotic\))\b/i.test(
      hay
    )
  ) {
    return 'Raids';
  }

  // Quests
  if (
    type === 'Quests' ||
    [
      'Main Scenario',
      'Allied Society Quests',
      'Job/Role Quests',
      'Seasonal Events',
      'Quests',
      'Levequests',
    ].includes(cat) ||
    /complete the quest|main scenario/i.test(hay)
  ) {
    return 'Quests';
  }

  return 'General';
}

function normalizeFfxivCollectTitle(raw: any): FFXIVTitle | null {
  const id = Number(raw?.id);
  if (!Number.isFinite(id) || id <= 0) return null;

  const rawName = String(raw?.name || '').trim();
  const rawFemaleName = String(raw?.female_name || rawName).trim();
  if (!rawName && !rawFemaleName) return null;

  const name = stripTitleEllipsis(rawName || rawFemaleName);
  const femaleName = stripTitleEllipsis(rawFemaleName || rawName);
  const isPrefix = rawName.endsWith('…') || rawName.endsWith('...');

  const ach = raw?.achievement && typeof raw.achievement === 'object' ? raw.achievement : null;
  const achName = String(ach?.name || '').trim();
  const achDesc = String(ach?.description || '').trim();
  const achType = String(ach?.type?.name || '').trim();
  const achCategory = String(ach?.category?.name || '').trim();
  const patch = String(raw?.patch || ach?.patch || '2.0').trim();
  const ownedRaw =
    typeof raw?.owned === 'string'
      ? raw.owned.trim()
      : typeof ach?.owned === 'string'
      ? ach.owned.trim()
      : '';
  const rarityPercent = parseRarityPercent(ownedRaw);

  return {
    id,
    name,
    femaleName,
    rawName: rawName || name,
    rawFemaleName: rawFemaleName || femaleName,
    isPrefix,
    order: Number(raw?.order) || id,
    patch,
    expansion: resolveExpansionFromPatchAndType(patch, achType),
    rarityPercent,
    rarityLabel: ownedRaw || (rarityPercent !== null ? `${rarityPercent}%` : '—'),
    icon: String(raw?.icon || ach?.icon || '').trim(),
    achievementId: ach?.id ? Number(ach.id) : undefined,
    achievementName: achName,
    unlockRequirement: achDesc || achName || 'Special / Promotional Unlock',
    achievementPoints: ach?.points ? Number(ach.points) : undefined,
    achievementType: achType,
    achievementCategory: achCategory,
    category: classifyTitleCategory({
      name,
      achievementName: achName,
      achievementDesc: achDesc,
      achievementType: achType,
      achievementCategory: achCategory,
    }),
  };
}

let memoryTitleCatalog: CachedTitleCatalog | null = null;

export function loadCachedTitleCatalog(): CachedTitleCatalog | null {
  if (memoryTitleCatalog && memoryTitleCatalog.titles.length > 0) {
    return memoryTitleCatalog;
  }
  try {
    const raw = safeGetItem(TITLE_CATALOG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.updatedAt === 'number' &&
      Array.isArray(parsed.titles) &&
      parsed.titles.length > 0
    ) {
      memoryTitleCatalog = {
        updatedAt: parsed.updatedAt,
        titles: (parsed.titles as FFXIVTitle[]).map((t) => ({
          ...t,
          expansion: resolveExpansionFromPatchAndType(t.patch, t.achievementType),
        })),
      };
      return memoryTitleCatalog;
    }
  } catch {
    // ignore corrupt cache
  }
  return null;
}

function saveCachedTitleCatalog(catalog: CachedTitleCatalog): void {
  memoryTitleCatalog = catalog;
  try {
    safeSetItem(TITLE_CATALOG_STORAGE_KEY, JSON.stringify(catalog));
  } catch {
    // ignore quota errors
  }
}

export async function fetchMasterTitleCatalog(): Promise<{
  titles: FFXIVTitle[];
  updatedAt: number;
  fromCache: boolean;
}> {
  const cached = loadCachedTitleCatalog();
  if (
    cached &&
    cached.titles.length > 0 &&
    Date.now() - cached.updatedAt < TITLE_CATALOG_TTL_MS
  ) {
    return { titles: cached.titles, updatedAt: cached.updatedAt, fromCache: true };
  }

  try {
    const res = await fetch('https://ffxivcollect.com/api/titles', {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`FFXIV Collect returned HTTP ${res.status}`);
    }
    const json = await res.json();
    const rawResults = Array.isArray(json?.results) ? json.results : Array.isArray(json) ? json : [];
    const normalized: FFXIVTitle[] = [];
    for (const item of rawResults) {
      const t = normalizeFfxivCollectTitle(item);
      if (t) normalized.push(t);
    }

    normalized.sort((a, b) => a.order - b.order || a.id - b.id);
    if (normalized.length > 0) {
      const updatedAt = Date.now();
      saveCachedTitleCatalog({ updatedAt, titles: normalized });
      return { titles: normalized, updatedAt, fromCache: false };
    }
  } catch (err) {
    if (cached && cached.titles.length > 0) {
      return { titles: cached.titles, updatedAt: cached.updatedAt, fromCache: true };
    }
    throw err;
  }

  if (cached && cached.titles.length > 0) {
    return { titles: cached.titles, updatedAt: cached.updatedAt, fromCache: true };
  }
  return { titles: [], updatedAt: Date.now(), fromCache: false };
}

function extractVerifiedFfxivCollectTitle(profileJson: any): {
  activeTitleId: number;
  activeTitleName: string;
} {
  const rawTitle = profileJson?.title;
  if (!rawTitle) {
    return { activeTitleId: 0, activeTitleName: '' };
  }

  const fcRaw =
    typeof profileJson?.free_company === 'string'
      ? profileJson.free_company
      : typeof profileJson?.free_company?.name === 'string'
      ? profileJson.free_company.name
      : '';
  const fcLower = fcRaw.trim().toLowerCase();

  if (typeof rawTitle === 'object') {
    const rawId = Number(rawTitle.id);
    const activeTitleId = Number.isFinite(rawId) && rawId > 0 ? Math.floor(rawId) : 0;
    const rawName = typeof rawTitle.name === 'string' ? rawTitle.name.trim() : '';
    const activeTitleName =
      rawName && (!fcLower || rawName.toLowerCase() !== fcLower) ? rawName : '';
    return { activeTitleId, activeTitleName };
  }

  if (typeof rawTitle === 'string') {
    const trimmed = rawTitle.trim();
    if (trimmed && (!fcLower || trimmed.toLowerCase() !== fcLower)) {
      return { activeTitleId: 0, activeTitleName: trimmed };
    }
  }

  return { activeTitleId: 0, activeTitleName: '' };
}

export async function fetchFfxivCollectCharacterTitles(
  lodestoneId: string
): Promise<FfxivCollectCharacterTitlesResult> {
  const cleanId = (lodestoneId || '').replace(/\D+/g, '').trim();
  if (!cleanId) {
    return {
      status: 'error',
      unlockedTitleIds: [],
    };
  }

  try {
    const profileRes = await fetch(
      `https://ffxivcollect.com/api/characters/${encodeURIComponent(cleanId)}`,
      { headers: { Accept: 'application/json' } }
    );

    if (profileRes.status === 404) {
      return {
        status: 'not_found',
        unlockedTitleIds: [],
      };
    }

    if (profileRes.status === 403) {
      return {
        status: 'private',
        unlockedTitleIds: [],
      };
    }

    if (!profileRes.ok) {
      return {
        status: 'error',
        unlockedTitleIds: [],
      };
    }

    const profileJson = await profileRes.json();
    const characterName = typeof profileJson?.name === 'string' ? profileJson.name : undefined;
    const { activeTitleId, activeTitleName } = extractVerifiedFfxivCollectTitle(profileJson);

    if (profileJson?.achievements && profileJson.achievements.public === false) {
      return {
        status: 'private',
        unlockedTitleIds: [],
        activeTitleId,
        activeTitleName,
        characterName,
      };
    }

    const titlesRes = await fetch(
      `https://ffxivcollect.com/api/characters/${encodeURIComponent(cleanId)}/titles/owned`,
      { headers: { Accept: 'application/json' } }
    );

    if (titlesRes.status === 403) {
      return {
        status: 'private',
        unlockedTitleIds: [],
        activeTitleId,
        activeTitleName,
        characterName,
      };
    }

    if (titlesRes.status === 404) {
      return {
        status: 'not_found',
        unlockedTitleIds: [],
        activeTitleId,
        activeTitleName,
        characterName,
      };
    }

    if (!titlesRes.ok) {
      return {
        status: 'error',
        unlockedTitleIds: [],
        activeTitleId,
        activeTitleName,
        characterName,
      };
    }

    const titlesJson = await titlesRes.json();
    const arr = Array.isArray(titlesJson)
      ? titlesJson
      : Array.isArray(titlesJson?.results)
      ? titlesJson.results
      : [];

    const unlockedTitleIds = Array.from(
      new Set<number>(
        arr
          .map((item: any) => Number(item?.id))
          .filter((id: number) => Number.isFinite(id) && id > 0)
      )
    ).sort((a, b) => a - b);

    return {
      status: 'ok',
      unlockedTitleIds,
      activeTitleId,
      activeTitleName,
      characterName,
    };
  } catch {
    return {
      status: 'error',
      unlockedTitleIds: [],
    };
  }
}

export function resolveVerifiedEquippedTitle(params: {
  syncedActiveTitleId?: number;
  characterActiveTitleId?: number;
  characterTitle?: string;
  ffxivCollectActiveTitleId?: number;
  ffxivCollectActiveTitleName?: string;
  freeCompany?: string;
  companyTag?: string;
  titles: FFXIVTitle[];
}): { activeTitleId: number; matchedTitle: FFXIVTitle | null } {
  const {
    syncedActiveTitleId,
    characterActiveTitleId,
    characterTitle,
    ffxivCollectActiveTitleId,
    ffxivCollectActiveTitleName,
    freeCompany,
    companyTag,
    titles,
  } = params;

  // Explicit 0 from live Dalamud sync or character state means no title is equipped
  if (typeof syncedActiveTitleId === 'number') {
    if (syncedActiveTitleId <= 0) {
      return { activeTitleId: 0, matchedTitle: null };
    }
    const matched = titles.find((t) => t.id === syncedActiveTitleId) || null;
    return { activeTitleId: syncedActiveTitleId, matchedTitle: matched };
  }

  if (typeof characterActiveTitleId === 'number') {
    if (characterActiveTitleId <= 0) {
      return { activeTitleId: 0, matchedTitle: null };
    }
    const matched = titles.find((t) => t.id === characterActiveTitleId) || null;
    return { activeTitleId: characterActiveTitleId, matchedTitle: matched };
  }

  if (typeof ffxivCollectActiveTitleId === 'number' && ffxivCollectActiveTitleId > 0) {
    const matched = titles.find((t) => t.id === ffxivCollectActiveTitleId) || null;
    return { activeTitleId: ffxivCollectActiveTitleId, matchedTitle: matched };
  }

  const fcLower = (freeCompany || '').trim().toLowerCase();
  const tagLower = (companyTag || '').trim().toLowerCase();

  const matchInCatalog = (rawCandidate?: string): FFXIVTitle | null => {
    const clean = (rawCandidate || '').trim();
    if (!clean || titles.length === 0) return null;
    const lower = clean.toLowerCase();
    // Never accept a Free Company name or tag as an equipped title
    if ((fcLower && lower === fcLower) || (tagLower && lower === tagLower)) {
      return null;
    }
    return (
      titles.find(
        (t) =>
          t.name.toLowerCase() === lower ||
          t.femaleName.toLowerCase() === lower ||
          t.rawName.toLowerCase() === lower ||
          t.rawFemaleName.toLowerCase() === lower
      ) || null
    );
  };

  const fromCollectName = matchInCatalog(ffxivCollectActiveTitleName);
  if (fromCollectName) {
    return { activeTitleId: fromCollectName.id, matchedTitle: fromCollectName };
  }

  const fromLodestoneName = matchInCatalog(characterTitle);
  if (fromLodestoneName) {
    return { activeTitleId: fromLodestoneName.id, matchedTitle: fromLodestoneName };
  }

  return { activeTitleId: 0, matchedTitle: null };
}

export function getTitleCharacterProfileKey(character?: {
  id?: string;
  name?: string;
  server?: string;
}): string {
  const id = (character?.id || '').trim();
  if (id) return `lodestone:${id}`;
  const name = (character?.name || '').trim().toLowerCase();
  const server = (character?.server || '').trim().toLowerCase();
  if (name && name !== 'warrior of light') {
    return `char:${name}@${server || 'eorzea'}`;
  }
  return 'default';
}

const EMPTY_USER_STATE: TitleUserTrackingState = {
  starredIds: [],
  ffxivCollectUnlockedIds: [],
  baselineInitialized: false,
  knownUnlockedIds: [],
  newlyUnlockedEntries: [],
};

function pruneNewlyUnlockedEntries(
  entries: any,
  now = Date.now()
): NewlyUnlockedTitleEntry[] {
  if (!Array.isArray(entries)) return [];
  const seen = new Set<number>();
  const result: NewlyUnlockedTitleEntry[] = [];
  for (const item of entries) {
    const id = Number(item?.id);
    const detectedAt = Number(item?.detectedAt);
    if (
      Number.isFinite(id) &&
      id > 0 &&
      Number.isFinite(detectedAt) &&
      detectedAt > 0 &&
      now - detectedAt < TITLE_NEW_UNLOCK_TTL_MS &&
      !seen.has(id)
    ) {
      seen.add(id);
      result.push({ id, detectedAt });
    }
  }
  return result;
}

export function loadTitleUserTrackingState(profileKey: string): TitleUserTrackingState {
  try {
    const raw = safeGetItem(TITLE_USER_STATE_STORAGE_KEY);
    if (!raw) return { ...EMPTY_USER_STATE };
    const all = JSON.parse(raw);
    const entry = all?.[profileKey] || (profileKey === 'default' ? all?.default : null);
    if (!entry || typeof entry !== 'object') return { ...EMPTY_USER_STATE };
    const cleanNums = (arr: any): number[] =>
      Array.isArray(arr)
        ? Array.from(new Set(arr.map(Number).filter((n) => Number.isFinite(n) && n > 0)))
        : [];
    return {
      starredIds: cleanNums(entry.starredIds),
      ffxivCollectUnlockedIds: cleanNums(entry.ffxivCollectUnlockedIds),
      ffxivCollectActiveTitleId:
        typeof entry.ffxivCollectActiveTitleId === 'number' && entry.ffxivCollectActiveTitleId >= 0
          ? entry.ffxivCollectActiveTitleId
          : undefined,
      ffxivCollectActiveTitleName:
        typeof entry.ffxivCollectActiveTitleName === 'string'
          ? entry.ffxivCollectActiveTitleName
          : undefined,
      ffxivCollectLastSync:
        typeof entry.ffxivCollectLastSync === 'number' ? entry.ffxivCollectLastSync : undefined,
      ffxivCollectStatus: entry.ffxivCollectStatus,
      baselineInitialized: Boolean(entry.baselineInitialized),
      hasFullSyncBaseline: Boolean(entry.hasFullSyncBaseline),
      knownUnlockedIds: cleanNums(entry.knownUnlockedIds),
      newlyUnlockedEntries: pruneNewlyUnlockedEntries(entry.newlyUnlockedEntries),
    };
  } catch {
    return { ...EMPTY_USER_STATE };
  }
}

export function reconcileNewlyUnlockedTitles(
  state: TitleUserTrackingState,
  currentUnlockedIds: number[],
  now = Date.now(),
  hasFullSyncedList = true
): {
  nextState: TitleUserTrackingState;
  changed: boolean;
  activeNewEntries: NewlyUnlockedTitleEntry[];
} {
  const cleanCurrent = Array.from(
    new Set(currentUnlockedIds.filter((id) => Number.isFinite(id) && id > 0))
  ).sort((a, b) => a - b);

  const rawEntries = state.newlyUnlockedEntries || [];
  const activeExisting = pruneNewlyUnlockedEntries(rawEntries, now);
  const expiredCount = rawEntries.length - activeExisting.length;

  // Never establish a sync baseline solely from the character's single equipped title
  if (!hasFullSyncedList && cleanCurrent.length <= 1) {
    if (expiredCount > 0) {
      return {
        nextState: { ...state, newlyUnlockedEntries: activeExisting },
        changed: true,
        activeNewEntries: activeExisting,
      };
    }
    return { nextState: state, changed: false, activeNewEntries: activeExisting };
  }

  if (!state.baselineInitialized) {
    if (cleanCurrent.length === 0) {
      if (expiredCount > 0) {
        return {
          nextState: { ...state, newlyUnlockedEntries: activeExisting },
          changed: true,
          activeNewEntries: activeExisting,
        };
      }
      return { nextState: state, changed: false, activeNewEntries: activeExisting };
    }

    // Seed baseline silently on first non-empty sync so bulk imports never flood the banner
    return {
      nextState: {
        ...state,
        baselineInitialized: true,
        hasFullSyncBaseline: hasFullSyncedList || cleanCurrent.length > 1,
        knownUnlockedIds: cleanCurrent,
        newlyUnlockedEntries: [],
      },
      changed: true,
      activeNewEntries: [],
    };
  }

  const knownSet = new Set(state.knownUnlockedIds || []);
  const addedIds = cleanCurrent.filter((id) => !knownSet.has(id));

  // Suppress bulk baseline floods (e.g. first full title sync upgrading a pre-seeded active title)
  const isInitialFullBaselineUpgrade =
    hasFullSyncedList &&
    !state.hasFullSyncBaseline &&
    knownSet.size <= 1 &&
    cleanCurrent.length > 1;
  const isBulkSyncImport = knownSet.size <= 5 && addedIds.length >= 10;

  if (isInitialFullBaselineUpgrade || isBulkSyncImport) {
    const mergedSeed = Array.from(new Set([...knownSet, ...cleanCurrent])).sort((a, b) => a - b);
    return {
      nextState: {
        ...state,
        baselineInitialized: true,
        hasFullSyncBaseline: true,
        knownUnlockedIds: mergedSeed,
        newlyUnlockedEntries: [],
      },
      changed: true,
      activeNewEntries: [],
    };
  }

  if (addedIds.length === 0 && expiredCount === 0) {
    if (hasFullSyncedList && !state.hasFullSyncBaseline && cleanCurrent.length > 1) {
      return {
        nextState: { ...state, hasFullSyncBaseline: true },
        changed: true,
        activeNewEntries: activeExisting,
      };
    }
    return { nextState: state, changed: false, activeNewEntries: activeExisting };
  }

  const mergedKnown = Array.from(new Set([...knownSet, ...cleanCurrent])).sort((a, b) => a - b);
  const activeMap = new Map<number, NewlyUnlockedTitleEntry>(
    activeExisting.map((entry) => [entry.id, entry])
  );
  for (const id of addedIds) {
    if (!activeMap.has(id)) {
      activeMap.set(id, { id, detectedAt: now });
    }
  }
  const nextEntries = Array.from(activeMap.values());

  return {
    nextState: {
      ...state,
      baselineInitialized: true,
      hasFullSyncBaseline: state.hasFullSyncBaseline || hasFullSyncedList,
      knownUnlockedIds: mergedKnown,
      newlyUnlockedEntries: nextEntries,
    },
    changed: true,
    activeNewEntries: nextEntries,
  };
}

export function acknowledgeNewlyUnlockedTitles(
  state: TitleUserTrackingState
): TitleUserTrackingState {
  const knownSet = new Set(state.knownUnlockedIds || []);
  for (const entry of state.newlyUnlockedEntries || []) {
    if (entry.id > 0) knownSet.add(entry.id);
  }
  return {
    ...state,
    baselineInitialized: true,
    hasFullSyncBaseline: state.hasFullSyncBaseline,
    knownUnlockedIds: Array.from(knownSet).sort((a, b) => a - b),
    newlyUnlockedEntries: [],
  };
}

export function saveTitleUserTrackingState(
  profileKey: string,
  state: TitleUserTrackingState
): void {
  try {
    const raw = safeGetItem(TITLE_USER_STATE_STORAGE_KEY);
    const all = raw ? JSON.parse(raw) : {};
    const nextAll = all && typeof all === 'object' ? { ...all } : {};
    nextAll[profileKey] = state;
    safeSetItem(TITLE_USER_STATE_STORAGE_KEY, JSON.stringify(nextAll));
  } catch {
    // ignore storage errors
  }
}
