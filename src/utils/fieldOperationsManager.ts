import { InventorySlot, LodestoneCharacter } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import { SyncedQuestState } from './completionistProgressManager';
import {
  loadCachedAchievementCatalog,
  loadAchievementUserTrackingState,
} from '../services/achievementService';
import {
  getTitleCharacterProfileKey,
  loadCachedTitleCatalog,
  loadTitleUserTrackingState,
} from '../services/titleService';
import {
  BOZJA_LOST_ACTIONS,
  BOZJA_MILESTONES,
  EUREKA_MILESTONES,
  LostActionDef,
  OCCULT_MILESTONES,
  buildInventoryCountByName,
  getOwnedQuantityByName,
} from './fieldOperationsData';

export const DEMIATMA_NAMES = [
  'Verdigris Demiatma',
  'Azurite Demiatma',
  'Malachite Demiatma',
  'Realgar Demiatma',
  'Orpiment Demiatma',
  'Caput Mortuum Demiatma',
] as const;

export interface SyncedMilestoneResult {
  cleared: boolean;
  sourceLabel: string;
}

export interface SyncedBozjaActionEntry {
  name: string;
  quantity: number;
  itemId?: number;
  actionId?: number;
  mycItemId?: number;
  discovered?: boolean;
}

const normalizeActionKey = (value?: string | null): string =>
  (value || '').trim().toLowerCase().replace(/\s+/g, ' ');

const LOST_BY_ID = new Map<string, LostActionDef>();
const LOST_BY_MYC_ID = new Map<number, LostActionDef>();
const LOST_BY_ACTION_ID = new Map<number, LostActionDef>();
const LOST_BY_NAME = new Map<string, LostActionDef>();

for (const act of BOZJA_LOST_ACTIONS) {
  LOST_BY_ID.set(act.id.toLowerCase(), act);
  if (act.mycItemId) LOST_BY_MYC_ID.set(act.mycItemId, act);
  if (act.actionId) LOST_BY_ACTION_ID.set(act.actionId, act);
  LOST_BY_NAME.set(normalizeActionKey(act.name), act);
}

export function resolveLostActionDef(entry: {
  id?: string;
  name?: string;
  mycItemId?: number;
  actionId?: number;
  itemId?: number;
}): LostActionDef | null {
  if (entry.id && LOST_BY_ID.has(entry.id.trim().toLowerCase())) {
    return LOST_BY_ID.get(entry.id.trim().toLowerCase()) || null;
  }
  if (entry.mycItemId && LOST_BY_MYC_ID.has(entry.mycItemId)) {
    return LOST_BY_MYC_ID.get(entry.mycItemId) || null;
  }
  if (entry.actionId && LOST_BY_ACTION_ID.has(entry.actionId)) {
    return LOST_BY_ACTION_ID.get(entry.actionId) || null;
  }
  if (entry.itemId && LOST_BY_ACTION_ID.has(entry.itemId)) {
    return LOST_BY_ACTION_ID.get(entry.itemId) || null;
  }
  const norm = normalizeActionKey(entry.name);
  if (norm && LOST_BY_NAME.has(norm)) {
    return LOST_BY_NAME.get(norm) || null;
  }
  return null;
}

export interface FieldOperationsSyncSummary {
  hasSyncedProfile: boolean;
  hasSyncedQuests: boolean;
  hasSyncedAchievements: boolean;

  // Occult Crescent
  occultKnowledgeCapVerified: boolean;
  occultKnowledgeLevel: number | null;
  occultMilestones: Record<string, SyncedMilestoneResult>;
  occultClearedCount: number;
  demiatmaOwnedTotal: number;
  demiatmaReadyTypes: number;
  arcanautPlus2PiecesCount: number;

  // Bozja & Zadnor
  bozjaRank25Verified: boolean;
  bozjaResistanceRank: number | null;
  bozjaMettle: number | null;
  bozjaNextRankMettle: number | null;
  bozjaValorRank: number | null;
  bozjaFortitudeRank: number | null;
  bozjaSuccorRank: number | null;
  bozjaLostFindsHolsterCount: number | null;
  bozjaLostFindsHolster: SyncedBozjaActionEntry[];
  bozjaLostFindsCacheCount: number | null;
  bozjaLostFindsCacheTotalCount: number | null;
  bozjaLostFindsCacheObserved: boolean;
  bozjaLostFindsCache: SyncedBozjaActionEntry[];
  bozjaCacheCountByLostId: Record<string, number>;
  bozjaHolsterCountByLostId: Record<string, number>;
  bozjaDiscoveredLostIds: string[];
  bozjaDiscoveredCount: number;
  bozjaMilestones: Record<string, SyncedMilestoneResult>;
  bozjaClearedCount: number;

  // Eureka
  eurekaLevel60Verified: boolean;
  eurekaElementalLevel: number | null;
  eurekaEffectiveLevel: number | null;
  eurekaElementalExp: number | null;
  eurekaLogosUnlockedCount: number | null;
  eurekaLogosManipulatorVerified: boolean;
  eurekaMilestones: Record<string, SyncedMilestoneResult>;
  eurekaClearedCount: number;
  elementalPlus2PiecesCount: number;

  // Aggregate
  totalClearedMilestones: number;
  totalMilestones: number;
  occultPercent: number;
  bozjaPercent: number;
  eurekaPercent: number;
}

export function deriveFieldOperationsSyncSummary(params: {
  inventory: InventorySlot[];
  character?: LodestoneCharacter | null;
  syncedUnlocks?: SyncedCharacterUnlocks | null;
  syncedQuestState?: SyncedQuestState | null;
}): FieldOperationsSyncSummary {
  const { inventory, character, syncedUnlocks, syncedQuestState } = params;
  const profileKey = getTitleCharacterProfileKey(character || undefined);

  // 1. Collect all synced completed quests
  const completedQuests = new Set<number>([
    ...(syncedQuestState?.completedQuestIds || []),
    ...(syncedUnlocks?.completedQuestIds || []),
  ]);

  // 2. Collect all synced achievements & unlocked titles
  const achState = loadAchievementUserTrackingState(profileKey);
  const titleState = loadTitleUserTrackingState(profileKey);
  const achCatalog = loadCachedAchievementCatalog()?.achievements || [];
  const titleCatalog = loadCachedTitleCatalog()?.titles || [];

  const unlockedAchievementIds = new Set<number>([
    ...(syncedUnlocks?.unlockedAchievementIds || []),
    ...(achState.ffxivCollectUnlockedIds || []),
  ]);

  const unlockedTitleIds = new Set<number>([
    ...(syncedUnlocks?.unlockedTitleIds || []),
    ...(titleState.ffxivCollectUnlockedIds || []),
  ]);
  if (syncedUnlocks?.activeTitleId && syncedUnlocks.activeTitleId > 0) {
    unlockedTitleIds.add(syncedUnlocks.activeTitleId);
  }
  if (character?.activeTitleId && character.activeTitleId > 0) {
    unlockedTitleIds.add(character.activeTitleId);
  }

  for (const t of titleCatalog) {
    if (unlockedTitleIds.has(t.id) && t.achievementId && t.achievementId > 0) {
      unlockedAchievementIds.add(t.achievementId);
    }
  }
  for (const a of achCatalog) {
    if (a.rewardTitleId && unlockedTitleIds.has(a.rewardTitleId)) {
      unlockedAchievementIds.add(a.id);
    }
  }

  const unlockedAchievementNames = new Set<string>();
  for (const a of achCatalog) {
    if (unlockedAchievementIds.has(a.id)) {
      unlockedAchievementNames.add(a.name.trim().toLowerCase());
    }
  }

  const unlockedTitleNames = new Set<string>();
  if (character?.title && character.title.trim()) {
    unlockedTitleNames.add(character.title.trim().toLowerCase());
  }
  for (const t of titleCatalog) {
    if (unlockedTitleIds.has(t.id)) {
      if (t.name) unlockedTitleNames.add(t.name.trim().toLowerCase());
      if (t.femaleName) unlockedTitleNames.add(t.femaleName.trim().toLowerCase());
    }
  }

  const unlockedItemIds = new Set<number>(syncedUnlocks?.unlockedItemIds || []);
  const unlockedItemNames = new Set<string>(
    (syncedUnlocks?.unlockedItemNames || []).map((n) => n.trim().toLowerCase())
  );

  const hasAchievementMatching = (patterns: string[]): boolean => {
    for (const name of unlockedAchievementNames) {
      if (patterns.some((p) => name.includes(p.toLowerCase()))) return true;
    }
    return false;
  };

  const hasTitleMatching = (patterns: string[]): boolean => {
    for (const name of unlockedTitleNames) {
      if (patterns.some((p) => name === p.toLowerCase() || name.includes(p.toLowerCase()))) {
        return true;
      }
    }
    return false;
  };

  // 3. Scan inventory + equipped gear for armor sets & Demiatmas
  const countsByName = buildInventoryCountByName(inventory);
  let demiatmaOwnedTotal = 0;
  let demiatmaReadyTypes = 0;
  for (const name of DEMIATMA_NAMES) {
    const qty = getOwnedQuantityByName(countsByName, name);
    demiatmaOwnedTotal += Math.min(3, qty);
    if (qty >= 3) demiatmaReadyTypes += 1;
  }

  const allItemNames: string[] = [];
  for (const slot of inventory) {
    if (slot.item?.name) allItemNames.push(slot.item.name.trim().toLowerCase());
  }
  if (character?.equippedGear) {
    for (const eq of Object.values(character.equippedGear)) {
      if (eq?.name) allItemNames.push(eq.name.trim().toLowerCase());
    }
  }

  const arcanautPlus2Names = new Set<string>();
  const elementalPlus2Names = new Set<string>();
  for (const name of allItemNames) {
    if (name.startsWith("arcanaut's ") && name.endsWith('+2')) {
      arcanautPlus2Names.add(name);
    }
    if (name.startsWith('elemental ') && name.endsWith('+2')) {
      elementalPlus2Names.add(name);
    }
  }

  // Live Dalamud PlayerState / Content telemetry (when available)
  const fo = syncedUnlocks?.fieldOperations;
  const liveOccultLv =
    typeof fo?.occultCrescent?.knowledgeLevel === 'number' &&
    Number.isFinite(fo.occultCrescent.knowledgeLevel) &&
    fo.occultCrescent.knowledgeLevel > 0
      ? Math.floor(fo.occultCrescent.knowledgeLevel)
      : null;
  const liveBozjaRank =
    typeof fo?.bozja?.resistanceRank === 'number' &&
    Number.isFinite(fo.bozja.resistanceRank) &&
    fo.bozja.resistanceRank > 0
      ? Math.floor(fo.bozja.resistanceRank)
      : null;
  const liveBozjaMettle =
    typeof fo?.bozja?.mettle === 'number' && Number.isFinite(fo.bozja.mettle) && fo.bozja.mettle >= 0
      ? Math.floor(fo.bozja.mettle)
      : null;
  const liveBozjaNextRankMettle =
    typeof fo?.bozja?.nextRankMettle === 'number' &&
    Number.isFinite(fo.bozja.nextRankMettle) &&
    fo.bozja.nextRankMettle >= 0
      ? Math.floor(fo.bozja.nextRankMettle)
      : null;
  const liveBozjaValorRank =
    typeof fo?.bozja?.valor === 'number' && Number.isFinite(fo.bozja.valor) && fo.bozja.valor >= 0
      ? Math.floor(fo.bozja.valor)
      : null;
  const liveBozjaFortitudeRank =
    typeof fo?.bozja?.fortitude === 'number' &&
    Number.isFinite(fo.bozja.fortitude) &&
    fo.bozja.fortitude >= 0
      ? Math.floor(fo.bozja.fortitude)
      : null;
  const liveBozjaSuccorRank =
    typeof fo?.bozja?.succor === 'number' && Number.isFinite(fo.bozja.succor) && fo.bozja.succor >= 0
      ? Math.floor(fo.bozja.succor)
      : null;
  const liveBozjaHolster: SyncedBozjaActionEntry[] = Array.isArray(fo?.bozja?.lostFindsHolster)
    ? fo.bozja.lostFindsHolster
        .filter((h) => h && (h.name || h.actionId || h.itemId || h.mycItemId) && Number(h.quantity ?? (h as any).count) > 0)
        .map((h) => ({
          ...h,
          name:
            typeof h.name === 'string' && h.name.trim()
              ? h.name.trim()
              : `Lost Action #${h.actionId || h.itemId || h.mycItemId}`,
          quantity: Math.floor(Number(h.quantity ?? (h as any).count) || 0),
          discovered: true,
        }))
    : [];

  const bozjaCacheObserved = Boolean(fo?.bozja?.lostFindsCacheObserved);
  const rawCache = fo?.bozja?.lostFindsCache;
  const rawCacheByAction = fo?.bozja?.lostFindsCacheByActionId;
  const liveBozjaCache: SyncedBozjaActionEntry[] = [];

  if (Array.isArray(rawCache)) {
    for (const c of rawCache) {
      if (!c || (!c.name && !c.actionId && !c.itemId && !c.mycItemId)) continue;
      const qty = Math.max(0, Math.floor(Number(c.quantity ?? (c as any).count) || 0));
      const isDisc = qty > 0 || c.discovered === true;
      if (qty <= 0 && !isDisc) continue;
      liveBozjaCache.push({
        name:
          typeof c.name === 'string' && c.name.trim()
            ? c.name.trim()
            : `Lost Action #${c.actionId || c.itemId || c.mycItemId}`,
        quantity: qty,
        itemId: c.itemId,
        actionId: c.actionId,
        mycItemId: c.mycItemId,
        discovered: isDisc,
      });
    }
  } else if (rawCache && typeof rawCache === 'object') {
    for (const [key, val] of Object.entries(rawCache)) {
      const numericKey = Number(key);
      const isNumKey = Number.isFinite(numericKey) && numericKey > 0;
      const matched = resolveLostActionDef({
        id: !isNumKey ? key : undefined,
        name: !isNumKey ? key : undefined,
        mycItemId: isNumKey && numericKey < 1000 ? numericKey : undefined,
        actionId: isNumKey && numericKey >= 1000 ? numericKey : undefined,
      });
      if (typeof val === 'number') {
        const qty = Math.max(0, Math.floor(val));
        if (qty <= 0) continue;
        liveBozjaCache.push({
          name: matched?.name || key,
          quantity: qty,
          itemId: matched?.actionId,
          actionId: matched?.actionId,
          mycItemId: matched?.mycItemId,
          discovered: true,
        });
      } else if (val && typeof val === 'object') {
        const qty = Math.max(0, Math.floor(Number((val as any).quantity ?? (val as any).count) || 0));
        const isDisc = qty > 0 || (val as any).discovered === true;
        if (qty <= 0 && !isDisc) continue;
        liveBozjaCache.push({
          name:
            (typeof (val as any).name === 'string' && (val as any).name.trim()) ||
            matched?.name ||
            key,
          quantity: qty,
          itemId: (val as any).itemId ?? matched?.actionId,
          actionId: (val as any).actionId ?? matched?.actionId,
          mycItemId: (val as any).mycItemId ?? matched?.mycItemId,
          discovered: isDisc,
        });
      }
    }
  } else if (rawCacheByAction && typeof rawCacheByAction === 'object') {
    for (const [key, val] of Object.entries(rawCacheByAction)) {
      const qty = Math.max(0, Math.floor(Number(val) || 0));
      if (qty <= 0) continue;
      const num = Number(key);
      const matched = resolveLostActionDef({
        name: Number.isFinite(num) ? undefined : key,
        actionId: Number.isFinite(num) && num >= 1000 ? num : undefined,
        mycItemId: Number.isFinite(num) && num > 0 && num < 1000 ? num : undefined,
      });
      liveBozjaCache.push({
        name: matched?.name || key,
        quantity: qty,
        itemId: matched?.actionId,
        actionId: matched?.actionId,
        mycItemId: matched?.mycItemId,
        discovered: true,
      });
    }
  }

  const hasDedicatedHolsterCount =
    typeof fo?.bozja?.lostFindsHolsterCount === 'number' &&
    Number.isFinite(fo.bozja.lostFindsHolsterCount) &&
    fo.bozja.lostFindsHolsterCount >= 0;

  const hasDedicatedCachePayload =
    bozjaCacheObserved ||
    liveBozjaCache.length > 0 ||
    typeof fo?.bozja?.lostFindsCacheTotalCount === 'number';

  const liveBozjaHolsterCount = hasDedicatedHolsterCount
    ? Math.floor(fo!.bozja!.lostFindsHolsterCount!)
    : liveBozjaHolster.length > 0
    ? liveBozjaHolster.reduce((sum, h) => sum + (h.quantity || 0), 0)
    : !hasDedicatedCachePayload &&
      typeof fo?.bozja?.lostFindsCacheCount === 'number' &&
      Number.isFinite(fo.bozja.lostFindsCacheCount) &&
      fo.bozja.lostFindsCacheCount >= 0
    ? Math.floor(fo.bozja.lostFindsCacheCount)
    : null;

  const liveBozjaCacheTotalCount =
    typeof fo?.bozja?.lostFindsCacheTotalCount === 'number' &&
    Number.isFinite(fo.bozja.lostFindsCacheTotalCount) &&
    fo.bozja.lostFindsCacheTotalCount >= 0
      ? Math.floor(fo.bozja.lostFindsCacheTotalCount)
      : hasDedicatedCachePayload &&
        typeof fo?.bozja?.lostFindsCacheCount === 'number' &&
        Number.isFinite(fo.bozja.lostFindsCacheCount) &&
        fo.bozja.lostFindsCacheCount >= 0
      ? Math.floor(fo.bozja.lostFindsCacheCount)
      : liveBozjaCache.length > 0
      ? liveBozjaCache.reduce((sum, c) => sum + (c.quantity || 0), 0)
      : bozjaCacheObserved
      ? 0
      : null;

  const bozjaCacheCountByLostId: Record<string, number> = {};
  const bozjaHolsterCountByLostId: Record<string, number> = {};
  const discoveredLostIdSet = new Set<string>();

  for (const h of liveBozjaHolster) {
    const matched = resolveLostActionDef(h);
    if (!matched) continue;
    if (h.quantity > 0) {
      bozjaHolsterCountByLostId[matched.id] =
        (bozjaHolsterCountByLostId[matched.id] || 0) + h.quantity;
      discoveredLostIdSet.add(matched.id);
    }
  }

  for (const c of liveBozjaCache) {
    const matched = resolveLostActionDef(c);
    if (!matched) continue;
    if (c.quantity > 0) {
      bozjaCacheCountByLostId[matched.id] =
        (bozjaCacheCountByLostId[matched.id] || 0) + c.quantity;
    }
    if (c.quantity > 0 || c.discovered === true) {
      discoveredLostIdSet.add(matched.id);
    }
  }

  if (Array.isArray(fo?.bozja?.discoveredLostActionIds)) {
    for (const rawId of fo.bozja.discoveredLostActionIds) {
      const id = Number(rawId);
      if (!Number.isFinite(id) || id <= 0) continue;
      const matched = resolveLostActionDef({ actionId: id });
      if (matched) discoveredLostIdSet.add(matched.id);
    }
  }
  if (Array.isArray(fo?.bozja?.discoveredMycItemIds)) {
    for (const rawId of fo.bozja.discoveredMycItemIds) {
      const id = Number(rawId);
      if (!Number.isFinite(id) || id <= 0) continue;
      const matched = resolveLostActionDef({ mycItemId: id });
      if (matched) discoveredLostIdSet.add(matched.id);
    }
  }
  const liveEurekaLv =
    typeof fo?.eureka?.elementalLevel === 'number' &&
    Number.isFinite(fo.eureka.elementalLevel) &&
    fo.eureka.elementalLevel > 0
      ? Math.floor(fo.eureka.elementalLevel)
      : null;
  const liveEurekaEffectiveLv =
    typeof fo?.eureka?.effectiveElementalLevel === 'number' &&
    Number.isFinite(fo.eureka.effectiveElementalLevel) &&
    fo.eureka.effectiveElementalLevel > 0
      ? Math.floor(fo.eureka.effectiveElementalLevel)
      : null;
  const liveEurekaExp =
    typeof fo?.eureka?.elementalExp === 'number' &&
    Number.isFinite(fo.eureka.elementalExp) &&
    fo.eureka.elementalExp >= 0
      ? Math.floor(fo.eureka.elementalExp)
      : null;
  const liveEurekaLogosCount =
    typeof fo?.eureka?.logosUnlockedCount === 'number' &&
    Number.isFinite(fo.eureka.logosUnlockedCount) &&
    fo.eureka.logosUnlockedCount >= 0
      ? Math.floor(fo.eureka.logosUnlockedCount)
      : null;

  // -------------------------------------------------------------------------
  // Occult Crescent Synced Milestones
  // -------------------------------------------------------------------------
  const ocSouthHornQuest =
    completedQuests.has(70846) || // The Phantom Village
    completedQuests.has(70847) || // Unfamiliar Territory
    completedQuests.has(70848) || // New Job, Old Tricks
    (liveOccultLv !== null && liveOccultLv > 0);

  const ocForkedTowerCleared =
    completedQuests.has(71053) || // In the Shadow of the Tower
    hasAchievementMatching(['a fork to be reckoned with']) ||
    hasTitleMatching(['infamy of blood']);

  const ocKnowledgeCap =
    (liveOccultLv !== null && liveOccultLv >= 20) ||
    ocForkedTowerCleared ||
    hasAchievementMatching(['knowledge level 20', 'south horn']) ||
    arcanautPlus2Names.size > 0;

  const occultKnowledgeLevel = liveOccultLv !== null ? liveOccultLv : ocKnowledgeCap ? 20 : null;

  const ocArcanautPlus2Cleared = arcanautPlus2Names.size > 0;

  const ocArcaneArtistryCleared =
    completedQuests.has(70855) || // Arcane Artistry
    demiatmaReadyTypes >= DEMIATMA_NAMES.length;

  const occultMilestones: Record<string, SyncedMilestoneResult> = {
    oc_south_horn_unlock: {
      cleared: ocSouthHornQuest || ocForkedTowerCleared || demiatmaOwnedTotal > 0,
      sourceLabel: ocSouthHornQuest || ocForkedTowerCleared || demiatmaOwnedTotal > 0 ? 'Cleared' : '',
    },
    oc_knowledge_20: {
      cleared: ocKnowledgeCap,
      sourceLabel: ocKnowledgeCap ? 'Cleared' : '',
    },
    oc_forked_tower_blood: {
      cleared: ocForkedTowerCleared,
      sourceLabel: ocForkedTowerCleared ? 'Cleared' : '',
    },
    oc_arcanaut_plus2: {
      cleared: ocArcanautPlus2Cleared,
      sourceLabel: ocArcanautPlus2Cleared
        ? `${arcanautPlus2Names.size} Piece${arcanautPlus2Names.size > 1 ? 's' : ''} in Storage`
        : '0 Pieces in Storage',
    },
    oc_arcane_artistry: {
      cleared: ocArcaneArtistryCleared,
      sourceLabel: completedQuests.has(70855)
        ? 'Cleared'
        : `${demiatmaOwnedTotal} / 18 in Bags`,
    },
  };

  // -------------------------------------------------------------------------
  // Bozja & Zadnor Synced Milestones
  // -------------------------------------------------------------------------
  const bzCllCleared =
    completedQuests.has(69487) || // The Lady of Blades
    completedQuests.has(69505) || // A Sober Proposal
    hasAchievementMatching(["operation: eagle's nest"]) ||
    hasTitleMatching(['siege liege']);

  const bzDrNormalCleared =
    completedQuests.has(69562) || // Fit for a Queen
    completedQuests.has(69564) || // One Man's Relic
    hasAchievementMatching(['queen of swords']) ||
    hasTitleMatching(['gunnhildr']);

  const bzDrSavageCleared =
    hasAchievementMatching(['savage queen of swords']) ||
    hasTitleMatching(['delubrum delver']) ||
    unlockedItemNames.has('cerberus horn');

  const bzDalriadaCleared =
    completedQuests.has(69624) || // March of the Bloody Queen
    hasAchievementMatching(['hell to pay']) ||
    hasTitleMatching(['dalriada raider', "queen's elect"]);

  const bozjaRank25Verified = liveBozjaRank !== null && liveBozjaRank >= 25;

  const bozjaResistanceRank = liveBozjaRank;

  const bozjaMilestones: Record<string, SyncedMilestoneResult> = {
    bz_cll: {
      cleared: bzCllCleared,
      sourceLabel: bzCllCleared ? 'Cleared' : '',
    },
    bz_dr_normal: {
      cleared: bzDrNormalCleared,
      sourceLabel: bzDrNormalCleared ? 'Cleared' : '',
    },
    bz_dr_savage: {
      cleared: bzDrSavageCleared,
      sourceLabel: bzDrSavageCleared ? 'Cleared' : '',
    },
    bz_dalriada: {
      cleared: bzDalriadaCleared,
      sourceLabel: bzDalriadaCleared ? 'Cleared' : '',
    },
  };

  // -------------------------------------------------------------------------
  // Eureka Synced Milestones
  // -------------------------------------------------------------------------
  const euAnemosPagosCleared =
    (liveEurekaLv !== null && liveEurekaLv >= 35) ||
    hasAchievementMatching(['making the most of pagos', 'making the most of pyros']) ||
    completedQuests.has(68614); // And We Shall Call It Eureka (entry)

  const euLogosVerified =
    (liveEurekaLogosCount !== null && liveEurekaLogosCount > 0) ||
    hasAchievementMatching(['making the most of hydatos', 'really making the most of hydatos']) ||
    hasTitleMatching(['eurekan explorer']) ||
    elementalPlus2Names.size > 0;

  const euBaCleared =
    hasAchievementMatching(["we're on your side", 'really making the most of hydatos']) ||
    unlockedItemIds.has(24626) || // Demi-Ozma
    unlockedItemNames.has('demi-ozma');

  const euElementalPlus2Cleared = elementalPlus2Names.size > 0;

  const eurekaLevel60Verified =
    (liveEurekaLv !== null && liveEurekaLv >= 60) ||
    euBaCleared ||
    euLogosVerified ||
    hasAchievementMatching(['making the most of hydatos']);

  const eurekaElementalLevel = liveEurekaLv !== null ? liveEurekaLv : eurekaLevel60Verified ? 60 : null;

  const eurekaMilestones: Record<string, SyncedMilestoneResult> = {
    eu_anemos_pagos: {
      cleared: euAnemosPagosCleared,
      sourceLabel: euAnemosPagosCleared ? 'Cleared' : '',
    },
    eu_logos_manipulator: {
      cleared: euLogosVerified,
      sourceLabel: euLogosVerified ? 'Cleared' : '',
    },
    eu_baldesion_arsenal: {
      cleared: euBaCleared,
      sourceLabel: euBaCleared ? 'Cleared' : '',
    },
    eu_elemental_plus2: {
      cleared: euElementalPlus2Cleared,
      sourceLabel: euElementalPlus2Cleared
        ? `${elementalPlus2Names.size} Piece${elementalPlus2Names.size > 1 ? 's' : ''} in Storage`
        : '0 Pieces in Storage',
    },
  };

  const occultClearedCount = OCCULT_MILESTONES.filter(
    (m) => occultMilestones[m.id]?.cleared
  ).length;
  const bozjaClearedCount = BOZJA_MILESTONES.filter(
    (m) => bozjaMilestones[m.id]?.cleared
  ).length;
  const eurekaClearedCount = EUREKA_MILESTONES.filter(
    (m) => eurekaMilestones[m.id]?.cleared
  ).length;

  const totalClearedMilestones = occultClearedCount + bozjaClearedCount + eurekaClearedCount;
  const totalMilestones =
    OCCULT_MILESTONES.length + BOZJA_MILESTONES.length + EUREKA_MILESTONES.length;

  return {
    hasSyncedProfile: Boolean(character?.id || character?.name),
    hasSyncedQuests: completedQuests.size > 0,
    hasSyncedAchievements: unlockedAchievementIds.size > 0 || unlockedTitleIds.size > 0,
    occultKnowledgeCapVerified: ocKnowledgeCap,
    occultKnowledgeLevel,
    occultMilestones,
    occultClearedCount,
    demiatmaOwnedTotal,
    demiatmaReadyTypes,
    arcanautPlus2PiecesCount: arcanautPlus2Names.size,
    bozjaRank25Verified,
    bozjaResistanceRank,
    bozjaMettle: liveBozjaMettle,
    bozjaNextRankMettle: liveBozjaNextRankMettle,
    bozjaValorRank: liveBozjaValorRank,
    bozjaFortitudeRank: liveBozjaFortitudeRank,
    bozjaSuccorRank: liveBozjaSuccorRank,
    bozjaLostFindsHolsterCount: liveBozjaHolsterCount,
    bozjaLostFindsHolster: liveBozjaHolster,
    bozjaLostFindsCacheCount: liveBozjaCacheTotalCount ?? liveBozjaHolsterCount,
    bozjaLostFindsCacheTotalCount: liveBozjaCacheTotalCount,
    bozjaLostFindsCacheObserved: bozjaCacheObserved || liveBozjaCache.length > 0,
    bozjaLostFindsCache: liveBozjaCache,
    bozjaCacheCountByLostId,
    bozjaHolsterCountByLostId,
    bozjaDiscoveredLostIds: Array.from(discoveredLostIdSet),
    bozjaDiscoveredCount: discoveredLostIdSet.size,
    bozjaMilestones,
    bozjaClearedCount,
    eurekaLevel60Verified,
    eurekaElementalLevel,
    eurekaEffectiveLevel: liveEurekaEffectiveLv,
    eurekaElementalExp: liveEurekaExp,
    eurekaLogosUnlockedCount: liveEurekaLogosCount,
    eurekaLogosManipulatorVerified: euLogosVerified,
    eurekaMilestones,
    eurekaClearedCount,
    elementalPlus2PiecesCount: elementalPlus2Names.size,
    totalClearedMilestones,
    totalMilestones,
    occultPercent: Math.round((occultClearedCount / OCCULT_MILESTONES.length) * 100),
    bozjaPercent: Math.round((bozjaClearedCount / BOZJA_MILESTONES.length) * 100),
    eurekaPercent: Math.round((eurekaClearedCount / EUREKA_MILESTONES.length) * 100),
  };
}
