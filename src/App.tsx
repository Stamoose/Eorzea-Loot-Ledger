import React, { useState, useEffect, useRef, useCallback, useMemo, lazy, Suspense } from 'react';
import { Radio, UserCheck, Zap, X } from 'lucide-react';
import { Header } from './components/Header';
import { SideNav, AppTabId } from './components/SideNav';
import { InventoryView } from './components/InventoryView';
import type { InspectedFieldActionTarget } from './components/FieldActionDetailModal';
import type { ExpansionName } from './data/relicSeriesData';
import type { InspectedHonorTarget } from './components/TitleAchievementDetailModal';
import { LootToastContainer } from './components/LootToastContainer';
import { AtmosphericBackdrop } from './components/AtmosphericBackdrop';
import { BottomBar } from './components/BottomBar';
import { RpgFrame } from './components/RpgFrame';
import { ViewDensityProvider } from './contexts/ViewDensityContext';

const CharacterGearView = lazy(() => import('./components/CharacterGearView').then((m) => ({ default: m.CharacterGearView })));

const LodestoneSyncModal = lazy(() => import('./components/LodestoneSyncModal').then((m) => ({ default: m.LodestoneSyncModal })));
const ItemUtilityModal = lazy(() => import('./components/ItemUtilityModal').then((m) => ({ default: m.ItemUtilityModal })));
const RelicAndQuestPlanner = lazy(() => import('./components/RelicAndQuestPlanner').then((m) => ({ default: m.RelicAndQuestPlanner })));
const RaidGearTracker = lazy(() => import('./components/RaidGearTracker').then((m) => ({ default: m.RaidGearTracker })));
const EncyclopediaView = lazy(() => import('./components/EncyclopediaView').then((m) => ({ default: m.EncyclopediaView })));
const CompendiumView = lazy(() => import('./components/CompendiumView').then((m) => ({ default: m.CompendiumView })));
const FieldOperationsView = lazy(() => import('./components/FieldOperationsView').then((m) => ({ default: m.FieldOperationsView })));
const LimitedJobsCodexView = lazy(() => import('./components/LimitedJobsCodexView').then((m) => ({ default: m.LimitedJobsCodexView })));
const LifestyleProgressionView = lazy(() => import('./components/LifestyleProgressionView').then((m) => ({ default: m.LifestyleProgressionView })));
const GoldSaucerView = lazy(() => import('./components/GoldSaucerView').then((m) => ({ default: m.GoldSaucerView })));
const FieldActionDetailModal = lazy(() => import('./components/FieldActionDetailModal').then((m) => ({ default: m.FieldActionDetailModal })));
const QuestTrackerView = lazy(() => import('./components/QuestTrackerView').then((m) => ({ default: m.QuestTrackerView })));
const QuestDetailsModal = lazy(() => import('./components/QuestDetailsModal').then((m) => ({ default: m.QuestDetailsModal })));
const StorageAnalytics = lazy(() => import('./components/StorageAnalytics').then((m) => ({ default: m.StorageAnalytics })));
const GlamourView = lazy(() => import('./components/GlamourView').then((m) => ({ default: m.GlamourView })));
const TitlesAndAchievementsView = lazy(() => import('./components/TitlesAndAchievementsView').then((m) => ({ default: m.TitlesAndAchievementsView })));
const TitleAchievementDetailModal = lazy(() => import('./components/TitleAchievementDetailModal').then((m) => ({ default: m.TitleAchievementDetailModal })));
const LiveRelayModal = lazy(() => import('./components/LiveRelayModal').then((m) => ({ default: m.LiveRelayModal })));
const UpdateNotificationModal = lazy(() => import('./components/UpdateNotificationModal').then((m) => ({ default: m.UpdateNotificationModal })));
const ItemLookupModal = lazy(() => import('./components/ItemLookupModal').then((m) => ({ default: m.ItemLookupModal })));
const ShareCompletionCardModal = lazy(() => import('./components/ShareCompletionCardModal').then((m) => ({ default: m.ShareCompletionCardModal })));

function normalizeQuestLookupName(raw: string): string {
  return (raw || '')
    .replace(/[\uE000-\uF8FF]/g, '')
    .replace(/[“”"「」『』]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}
import {
  checkGitHubForUpdates,
  compareSemVer,
  AppReleaseInfo,
  CURRENT_APP_VERSION,
  resolveAppVersion,
  getLastUpdateCheckTimestamp,
  saveLastUpdateCheckTimestamp,
  hasElectronAutoUpdater,
  UPDATE_CHECK_COOLDOWN_MS,
  UPDATE_MIN_SPINNER_MS,
} from './services/updateService';
import { FFXIV_DATABASE } from './data/ffxivDatabase';
import { inferGearItemLevel } from './data/gearDatabase';
import {
  FFXIVItem,
  InventoryLocationFilter,
  InventorySlot,
  LodestoneCharacter,
  StorageLocation,
  GearSlotKey,
  RecentLootEntry,
} from './types/ffxiv';
import {
  RelayConnectionStatus,
  RelayLogEntry,
  LiveLootToast,
  InGameItemPayload,
  AttachedFileInfo,
  SyncedCharacterUnlocks,
} from './types/relay';
import { resolveItemFromDatabase, SIMULATION_PRESETS } from './services/liveRelayService';
import {
  parseStorageLocation,
  getRetainerPageInfo,
  resolveExplicitRetainerRef,
  normalizeRetainerSlotIndex,
  RetainerSlotStats,
  fetchLiveItemData,
  getSmartIconFallback,
  resolveItemSynchronous,
  batchResolveItemsFromServer,
  enrichInventoryItems,
  extractAllInventoryItems,
  isSlotMissingCanonicalLevelItem,
  isSuspectPoisonedIlvl400,
} from './services/ffxivApiService';
import { getNpcSellPrice } from './utils/itemClassificationHelper';
export { getNpcSellPrice };
import {
  saveInventoryToStorage,
  loadInventoryFromStorage,
  saveRetainerNames,
  loadRetainerNames,
  sanitizeInventorySlots,
  safeSetItem,
  safeGetItem,
  touchContainerTimestamps,
  loadRecentLootHistory,
  appendRecentLootEntries,
  saveRecentLootHistory,
  clearRecentLootHistory,
  classifyLootAcquisitionSource,
  isNewLootActive,
  NEW_LOOT_DURATION_MS,
  buildInventoryBaselineCharacterKey,
  areInventoryBaselineKeysCompatible,
  getInventorySlotBaselineContainerKey,
  computeInventoryBaselineTotals,
  loadCharacterInventoryBaseline,
  saveCharacterInventoryBaseline,
  loadInventoryOwnerKey,
  saveInventoryOwnerKey,
} from './services/storageService';
import { apiFetch, getApiUrl } from './services/apiConfig';
import {
  MARKET_SCOPE_STORAGE_KEY,
  MarketPriceScope,
  UniversalisPriceEntry,
  getEffectiveMarketPriceInfo,
  getStoredMarketScope,
  resolveCanonicalDataCenter,
  resolveValidWorldName,
} from './services/universalisService';
import { formatJobName, resolveJobRole } from './utils/jobHelper';
import { applyVisualBagSortToInventorySlots } from './utils/ffxivBagSorter';
import { classifyFFXIVItem, isExplicitlyNonUniqueItem, isVendorUnsellableItem, shouldShowItemLevel } from './utils/itemClassificationHelper';
import {
  CURRENCY_DEF_BY_KEY,
  SyncedCurrencyBalances,
  loadSyncedCurrencies,
  saveSyncedCurrencies,
  extractCurrenciesFromRelayPayload,
} from './utils/currencyTracker';
import {
  SyncedQuestState,
  extractCompletedQuestIdsFromPayload,
  getQuestCharacterKey,
  loadSyncedQuestState,
  saveSyncedQuestState,
} from './utils/completionistProgressManager';
import type { QuestCatalogEntry } from './data/questCatalogData';
import {
  FFXIVTitle,
  fetchMasterTitleCatalog,
  getTitleCharacterProfileKey,
  loadCachedTitleCatalog,
  loadTitleUserTrackingState,
  resolveVerifiedEquippedTitle,
} from './services/titleService';
import { prewarmCompendiumCache } from './utils/compendiumDb';

const DEFAULT_CHARACTER: LodestoneCharacter = {
  id: '',
  name: '',
  server: '',
  datacenter: '',
  avatar: '',
  portrait: '',
  title: '',
  freeCompany: '',
  companyTag: '',
  grandCompany: '',
  activeJob: { name: '', level: 0, role: 'melee' },
  equippedGear: {},
  jobs: [],
  lastSynced: '',
};

function haveSameSlotItemMeta(a: InventorySlot, b: InventorySlot): boolean {
  if (a === b) return true;
  if (
    a.id !== b.id ||
    a.itemId !== b.itemId ||
    a.quantity !== b.quantity ||
    Boolean(a.isHQ) !== Boolean(b.isHQ) ||
    a.location !== b.location ||
    a.slotIndex !== b.slotIndex ||
    (a.armorySlot || '') !== (b.armorySlot || '') ||
    (a.retainerId || '') !== (b.retainerId || '') ||
    (a.retainerName || '') !== (b.retainerName || '') ||
    (a.containerLabel || '') !== (b.containerLabel || '') ||
    Boolean(a.isPinned) !== Boolean(b.isPinned) ||
    (a.purposeNote || '') !== (b.purposeNote || '') ||
    (a.targetGoalQuantity || 0) !== (b.targetGoalQuantity || 0) ||
    Boolean(a.isNewInSession) !== Boolean(b.isNewInSession)
  ) {
    return false;
  }
  const itemA = a.item;
  const itemB = b.item;
  if (!itemA || !itemB) return itemA === itemB;
  return (
    itemA.name === itemB.name &&
    (itemA.icon || '') === (itemB.icon || '') &&
    itemA.category === itemB.category &&
    (itemA.uiCategory || '') === (itemB.uiCategory || '') &&
    (itemA.itemLevel || 0) === (itemB.itemLevel || 0) &&
    (itemA.equipLevel || 0) === (itemB.equipLevel || 0) &&
    Boolean(itemA.utility?.isUntradable) === Boolean(itemB.utility?.isUntradable) &&
    (itemA.utility?.marketBoard?.isTradable !== false) === (itemB.utility?.marketBoard?.isTradable !== false) &&
    (itemA.utility?.marketBoard?.marketEstimateGil || 0) === (itemB.utility?.marketBoard?.marketEstimateGil || 0) &&
    (itemA.utility?.marketBoard?.marketWorldName || '') === (itemB.utility?.marketBoard?.marketWorldName || '') &&
    getNpcSellPrice(itemA) === getNpcSellPrice(itemB)
  );
}

function areInventoryArraysEquivalent(prevList: InventorySlot[], nextList: InventorySlot[]): boolean {
  if (prevList === nextList) return true;
  if (prevList.length !== nextList.length) return false;
  for (let i = 0; i < prevList.length; i++) {
    if (!haveSameSlotItemMeta(prevList[i], nextList[i])) {
      return false;
    }
  }
  return true;
}

function hashStringFnv1a(h: number, str: string): number {
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function computeSnapshotPayloadFingerprint(payloadData: any): string {
  if (!payloadData || typeof payloadData !== 'object') return '';
  const items = extractAllInventoryItems(payloadData);
  let h1 = 2166136261;
  let h2 = 0x9e3779b9;

  const charName = String(payloadData.character ?? payloadData.Character ?? payloadData.player ?? payloadData.playerName ?? '');
  const worldName = String(payloadData.world ?? payloadData.World ?? payloadData.server ?? payloadData.worldName ?? '');
  const jobName = String(payloadData.job ?? payloadData.Job ?? '');
  const rawJobLvl = Number(
    payloadData.level ??
    payloadData.Level ??
    payloadData.jobLevel ??
    payloadData.JobLevel ??
    payloadData.activeJob?.level ??
    0
  );
  const jobLvl = Number.isFinite(rawJobLvl) && rawJobLvl > 0 ? Math.floor(rawJobLvl) : 0;
  const sortModes = `${payloadData.bagSortMode || ''}|${payloadData.saddleBagSortMode || ''}|${payloadData.retainerSortMode || ''}|${payloadData.armorySortMode || ''}`;
  h1 = hashStringFnv1a(h1, `${charName}|${worldName}|${jobName}|${jobLvl}|${sortModes}`);

  const retNames = payloadData.retainerNames || payloadData.RetainerNames;
  if (retNames && typeof retNames === 'object') {
    const keys = Object.keys(retNames).sort();
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      h1 = hashStringFnv1a(h1, `${k}=${retNames[k] || ''};`);
    }
  }
  const retJobs = payloadData.retainerJobs || payloadData.RetainerJobs;
  if (retJobs && typeof retJobs === 'object') {
    const keys = Object.keys(retJobs).sort();
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      h1 = hashStringFnv1a(h1, `job:${k}=${retJobs[k] || ''};`);
    }
  }

  const equipped = payloadData.equipped || payloadData.Equipped || payloadData.equippedGear || payloadData.EquippedGear || payloadData.equipment;
  let eqCount = 0;
  if (Array.isArray(equipped)) {
    eqCount = equipped.length;
    for (let i = 0; i < equipped.length; i++) {
      const g = equipped[i];
      if (!g) continue;
      const gSlot = String(g.slot || g.Slot || '');
      const gId = Number(g.itemId ?? g.ItemId ?? g.id ?? g.Id) || 0;
      const gHq = (g.isHQ ?? g.IsHQ) ? 1 : 0;
      h2 = hashStringFnv1a(h2, `${gSlot}:${gId}:${gHq};`);
    }
  }

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (!it) continue;
    const itemId = Number(it.itemId ?? it.ItemId ?? it.item_id ?? it.id ?? it.Id ?? it.item?.id ?? it.Item?.Id) || 0;
    const qty = Number(it.quantity ?? it.Quantity ?? it.qty ?? it.Qty ?? it.count ?? it.Count ?? 1) || 0;
    const hq = (it.isHQ ?? it.IsHQ ?? it.ishq ?? it.is_hq) ? 1 : 0;
    const loc = String(it.location ?? it.Location ?? it.containerId ?? it.ContainerId ?? '');
    const cid = String(it.containerId ?? it.ContainerId ?? '');
    const slot = String(it.slot ?? it.Slot ?? it.slotIndex ?? it.SlotIndex ?? '');
    const armory = String(it.armorySlot ?? it.ArmorySlot ?? it.compartment ?? '');
    const rId = String(it.retainerId ?? it.RetainerId ?? '');
    const rName = String(it.retainerName ?? it.RetainerName ?? '');
    const sig = `${itemId}:${qty}:${hq}:${loc}:${cid}:${slot}:${armory}:${rId}:${rName}`;
    h1 = hashStringFnv1a(h1, sig);
    h2 = (h2 ^ ((Math.imul(itemId, 2654435761) + Math.imul(qty, 374761393) + (i + 1)) >>> 0)) >>> 0;
  }

  const rawUnlockIds = payloadData.unlockedItemIds ?? payloadData.UnlockedItemIds;
  const rawMountIds = payloadData.unlockedMountIds ?? payloadData.unlockedMounts ?? payloadData.UnlockedMounts;
  const rawMinionIds = payloadData.unlockedMinionIds ?? payloadData.unlockedMinions ?? payloadData.UnlockedMinions;
  const rawOrchestrionIds =
    payloadData.unlockedOrchestrionIds ??
    payloadData.unlockedOrchestrion ??
    payloadData.UnlockedOrchestrion;
  const rawTitleIds = payloadData.unlockedTitleIds ?? payloadData.UnlockedTitleIds ?? payloadData.data?.unlockedTitleIds;
  const rawAchievementIds =
    payloadData.completedAchievementIds ??
    payloadData.CompletedAchievementIds ??
    payloadData.unlockedAchievementIds ??
    payloadData.UnlockedAchievementIds ??
    payloadData.achievementIds ??
    payloadData.AchievementIds ??
    payloadData.data?.completedAchievementIds ??
    payloadData.data?.unlockedAchievementIds ??
    payloadData.data?.achievementIds;
  const rawCardIds =
    payloadData.unlockedCardIds ??
    payloadData.UnlockedCardIds ??
    payloadData.completedCardIds ??
    payloadData.CompletedCardIds ??
    payloadData.data?.unlockedCardIds;
  const rawFieldOps =
    payloadData.fieldOperations ??
    payloadData.FieldOperations ??
    payloadData.data?.fieldOperations;
  const fieldOpsSig = rawFieldOps && typeof rawFieldOps === 'object' ? JSON.stringify(rawFieldOps) : '';
  const rawLimitedJobs =
    payloadData.limitedJobs ??
    payloadData.LimitedJobs ??
    payloadData.data?.limitedJobs;
  const limitedJobsSig =
    rawLimitedJobs && typeof rawLimitedJobs === 'object' ? JSON.stringify(rawLimitedJobs) : '';
  const rawLifestyle =
    payloadData.lifestyleProgression ??
    payloadData.LifestyleProgression ??
    payloadData.data?.lifestyleProgression;
  const lifestyleSig =
    rawLifestyle && typeof rawLifestyle === 'object' ? JSON.stringify(rawLifestyle) : '';
  const curByName = payloadData.currencies ?? payloadData.Currencies ?? payloadData.data?.currencies;
  const curById = payloadData.currenciesById ?? payloadData.CurrenciesById ?? payloadData.data?.currenciesById;
  const currencySig =
    (curByName && typeof curByName === 'object' ? JSON.stringify(curByName) : '') +
    '|' +
    (curById && typeof curById === 'object' ? JSON.stringify(curById) : '');
  const rawActiveTitleId = payloadData.activeTitleId ?? payloadData.ActiveTitleId ?? payloadData.data?.activeTitleId ?? '';
  const { questIds: rawQuestIds } = extractCompletedQuestIdsFromPayload(payloadData);
  let questHash = 0;
  for (let i = 0; i < rawQuestIds.length; i++) {
    questHash = (Math.imul(questHash ^ rawQuestIds[i], 16777619)) >>> 0;
  }
  let achHash = 0;
  if (Array.isArray(rawAchievementIds)) {
    for (let i = 0; i < rawAchievementIds.length; i++) {
      achHash = (Math.imul(achHash ^ Number(rawAchievementIds[i] || 0), 16777619)) >>> 0;
    }
  }
  let cardHash = 0;
  if (Array.isArray(rawCardIds)) {
    for (let i = 0; i < rawCardIds.length; i++) {
      cardHash = (Math.imul(cardHash ^ Number(rawCardIds[i] || 0), 16777619)) >>> 0;
    }
  }
  const unlockCount =
    (Array.isArray(rawUnlockIds) ? rawUnlockIds.length : 0) +
    (Array.isArray(rawMountIds) ? rawMountIds.length : 0) +
    (Array.isArray(rawMinionIds) ? rawMinionIds.length : 0) +
    (Array.isArray(rawOrchestrionIds) ? rawOrchestrionIds.length : 0) +
    (Array.isArray(rawTitleIds) ? rawTitleIds.length : 0) +
    (Array.isArray(rawAchievementIds) ? rawAchievementIds.length : 0) +
    (Array.isArray(rawCardIds) ? rawCardIds.length : 0);

  return `${items.length}:${eqCount}:${unlockCount}:${rawActiveTitleId}:${rawQuestIds.length}:${questHash.toString(16)}:${achHash.toString(16)}:${cardHash.toString(16)}:${hashStringFnv1a(2166136261, fieldOpsSig).toString(16)}:${hashStringFnv1a(2166136261, limitedJobsSig).toString(16)}:${hashStringFnv1a(2166136261, lifestyleSig).toString(16)}:${hashStringFnv1a(2166136261, currencySig).toString(16)}:${h1.toString(16)}:${h2.toString(16)}`;
}

function areEquippedGearMapsEquivalent(
  a?: Record<string, any>,
  b?: Record<string, any>
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (let i = 0; i < keysA.length; i++) {
    const k = keysA[i];
    const ga = a[k];
    const gb = b[k];
    if (!ga || !gb) return ga === gb;
    if (
      ga.itemId !== gb.itemId ||
      ga.name !== gb.name ||
      (ga.itemLevel || 0) !== (gb.itemLevel || 0) ||
      Boolean(ga.isHQ) !== Boolean(gb.isHQ)
    ) {
      return false;
    }
  }
  return true;
}

export default function App() {
  // Theme State (Dark mode locked)
  const isDarkMode = true;

  // Active Navigation Tab & Selected Inventory Container
  const [activeTab, setActiveTab] = useState<AppTabId>('inventory');
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [syncedCurrencies, setSyncedCurrencies] = useState<SyncedCurrencyBalances>(() =>
    loadSyncedCurrencies()
  );
  const syncedCurrenciesRef = useRef<SyncedCurrencyBalances>(syncedCurrencies);
  syncedCurrenciesRef.current = syncedCurrencies;

  const applyIncomingCurrencySnapshot = useCallback((payloadData: any): { anySpent: boolean; spentNames: string[] } => {
    const incoming = extractCurrenciesFromRelayPayload(payloadData);
    if (Object.keys(incoming).length === 0) return { anySpent: false, spentNames: [] };

    const prevSnap = syncedCurrenciesRef.current || {};
    const spentNames: string[] = [];
    const nextSnap: SyncedCurrencyBalances = { ...prevSnap };
    let changed = false;

    for (const [key, val] of Object.entries(incoming)) {
      const prevVal = prevSnap[key];
      if (typeof prevVal === 'number' && prevVal > val && val >= 0) {
        const label = CURRENCY_DEF_BY_KEY.get(key)?.label || key.replace(/_/g, ' ');
        if (!spentNames.includes(label)) {
          spentNames.push(label);
        }
      }
      if (nextSnap[key] !== val) {
        nextSnap[key] = val;
        changed = true;
      }
    }

    if (changed) {
      syncedCurrenciesRef.current = nextSnap;
      saveSyncedCurrencies(nextSnap);
      setSyncedCurrencies(nextSnap);
    }

    return { anySpent: spentNames.length > 0, spentNames };
  }, []);

  const [syncedUnlocks, setSyncedUnlocks] = useState<SyncedCharacterUnlocks>(() => {
    try {
      const saved = safeGetItem('ffxiv_synced_character_unlocks_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.unlockedItemIds)) {
          return {
            unlockedItemIds: parsed.unlockedItemIds.map(Number).filter((n: number) => Number.isFinite(n) && n > 0),
            unlockedItemNames: Array.isArray(parsed.unlockedItemNames)
              ? parsed.unlockedItemNames.map((n: any) => String(n || '').trim()).filter(Boolean)
              : [],
            unlockedMountIds: Array.isArray(parsed.unlockedMountIds)
              ? parsed.unlockedMountIds.map(Number).filter((n: number) => Number.isFinite(n) && n > 0)
              : [],
            unlockedMinionIds: Array.isArray(parsed.unlockedMinionIds)
              ? parsed.unlockedMinionIds.map(Number).filter((n: number) => Number.isFinite(n) && n > 0)
              : [],
            unlockedOrchestrionIds: Array.isArray(parsed.unlockedOrchestrionIds)
              ? parsed.unlockedOrchestrionIds.map(Number).filter((n: number) => Number.isFinite(n) && n > 0)
              : [],
            unlockedTitleIds: Array.isArray(parsed.unlockedTitleIds)
              ? parsed.unlockedTitleIds.map(Number).filter((n: number) => Number.isFinite(n) && n > 0)
              : [],
            unlockedAchievementIds: Array.isArray(parsed.unlockedAchievementIds)
              ? parsed.unlockedAchievementIds.map(Number).filter((n: number) => Number.isFinite(n) && n > 0)
              : [],
            unlockedCardIds: Array.isArray(parsed.unlockedCardIds)
              ? parsed.unlockedCardIds.map(Number).filter((n: number) => Number.isFinite(n) && n > 0)
              : [],
            activeTitleId: typeof parsed.activeTitleId === 'number' ? parsed.activeTitleId : undefined,
            completedQuestIds: Array.isArray(parsed.completedQuestIds)
              ? parsed.completedQuestIds.map(Number).filter((n: number) => Number.isFinite(n) && n > 0)
              : undefined,
            questSyncedAt: typeof parsed.questSyncedAt === 'number' ? parsed.questSyncedAt : undefined,
            fieldOperations:
              parsed.fieldOperations && typeof parsed.fieldOperations === 'object'
                ? parsed.fieldOperations
                : undefined,
            limitedJobs:
              parsed.limitedJobs && typeof parsed.limitedJobs === 'object'
                ? {
                    ...(Array.isArray(parsed.limitedJobs.learnedSpellNumbers)
                      ? {
                          learnedSpellNumbers: Array.from(
                            new Set<number>(
                              parsed.limitedJobs.learnedSpellNumbers
                                .map((n: any) => Math.floor(Number(n)))
                                .filter((n: number) => Number.isFinite(n) && n >= 1)
                            )
                          ).sort((a, b) => a - b),
                        }
                      : {}),
                    ...(Array.isArray(parsed.limitedJobs.caughtBeastIds)
                      ? {
                          caughtBeastIds: Array.from(
                            new Set<string>(
                              parsed.limitedJobs.caughtBeastIds
                                .map((s: any) => String(s || '').trim())
                                .filter(Boolean)
                            )
                          ),
                        }
                      : {}),
                    ...(Array.isArray(parsed.limitedJobs.unlockedBeastAbilityIds)
                      ? {
                          unlockedBeastAbilityIds: Array.from(
                            new Set<string>(
                              parsed.limitedJobs.unlockedBeastAbilityIds
                                .map((s: any) => String(s || '').trim())
                                .filter(Boolean)
                            )
                          ),
                        }
                      : {}),
                  }
                : undefined,
            lifestyleProgression:
              parsed.lifestyleProgression && typeof parsed.lifestyleProgression === 'object'
                ? parsed.lifestyleProgression
                : undefined,
            characterName: typeof parsed.characterName === 'string' ? parsed.characterName : undefined,
            world: typeof parsed.world === 'string' ? parsed.world : undefined,
            updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : undefined,
          };
        }
      }
    } catch {}
    return {
      unlockedItemIds: [],
      unlockedItemNames: [],
      unlockedMountIds: [],
      unlockedMinionIds: [],
      unlockedOrchestrionIds: [],
      unlockedTitleIds: [],
      unlockedAchievementIds: [],
      unlockedCardIds: [],
    };
  });

  const applyIncomingUnlockSnapshot = useCallback((payloadData: any) => {
    if (!payloadData || typeof payloadData !== 'object') return;
    const rawIds =
      payloadData.unlockedItemIds ??
      payloadData.UnlockedItemIds ??
      payloadData.data?.unlockedItemIds;
    const rawNames =
      payloadData.unlockedItemNames ??
      payloadData.UnlockedItemNames ??
      payloadData.data?.unlockedItemNames;
    const rawMountIds =
      payloadData.unlockedMountIds ??
      payloadData.unlockedMounts ??
      payloadData.UnlockedMounts ??
      payloadData.data?.unlockedMountIds ??
      payloadData.data?.unlockedMounts;
    const rawMinionIds =
      payloadData.unlockedMinionIds ??
      payloadData.unlockedMinions ??
      payloadData.UnlockedMinions ??
      payloadData.data?.unlockedMinionIds ??
      payloadData.data?.unlockedMinions;
    const rawOrchestrionIds =
      payloadData.unlockedOrchestrionIds ??
      payloadData.unlockedOrchestrion ??
      payloadData.UnlockedOrchestrion ??
      payloadData.data?.unlockedOrchestrionIds ??
      payloadData.data?.unlockedOrchestrion;
    const rawTitleIds =
      payloadData.unlockedTitleIds ??
      payloadData.UnlockedTitleIds ??
      payloadData.data?.unlockedTitleIds;
    const rawAchievementIds =
      payloadData.completedAchievementIds ??
      payloadData.CompletedAchievementIds ??
      payloadData.unlockedAchievementIds ??
      payloadData.UnlockedAchievementIds ??
      payloadData.achievementIds ??
      payloadData.AchievementIds ??
      payloadData.data?.completedAchievementIds ??
      payloadData.data?.unlockedAchievementIds ??
      payloadData.data?.achievementIds;
    const rawCardIds =
      payloadData.unlockedCardIds ??
      payloadData.UnlockedCardIds ??
      payloadData.completedCardIds ??
      payloadData.CompletedCardIds ??
      payloadData.cardIds ??
      payloadData.CardIds ??
      payloadData.data?.unlockedCardIds ??
      payloadData.data?.completedCardIds;
    const rawFieldOps =
      payloadData.fieldOperations ??
      payloadData.FieldOperations ??
      payloadData.data?.fieldOperations;
    const rawLimitedJobs =
      payloadData.limitedJobs ??
      payloadData.LimitedJobs ??
      payloadData.data?.limitedJobs;
    const rawLifestyle =
      payloadData.lifestyleProgression ??
      payloadData.LifestyleProgression ??
      payloadData.data?.lifestyleProgression;
    const rawActiveTitleId =
      payloadData.activeTitleId ??
      payloadData.ActiveTitleId ??
      payloadData.data?.activeTitleId;
    const { questIds: incomingQuestIds, hasQuestPayload } =
      extractCompletedQuestIdsFromPayload(payloadData);

    const hasAchievementPayload = Array.isArray(rawAchievementIds);
    const hasCardPayload = Array.isArray(rawCardIds);
    const hasFieldOpsPayload = Boolean(rawFieldOps && typeof rawFieldOps === 'object');
    const hasLimitedJobsPayload = Boolean(
      rawLimitedJobs &&
        typeof rawLimitedJobs === 'object' &&
        (Array.isArray(rawLimitedJobs.learnedSpellNumbers) ||
          Array.isArray(rawLimitedJobs.caughtBeastIds) ||
          Array.isArray(rawLimitedJobs.unlockedBeastAbilityIds))
    );
    const hasLifestylePayload = Boolean(
      rawLifestyle &&
        typeof rawLifestyle === 'object' &&
        (rawLifestyle.islandSanctuary || rawLifestyle.cosmicExploration)
    );
    const hasIncomingActiveTitle =
      rawActiveTitleId !== undefined &&
      rawActiveTitleId !== null &&
      Number.isFinite(Number(rawActiveTitleId)) &&
      Number(rawActiveTitleId) >= 0;

    if (
      !Array.isArray(rawIds) &&
      !Array.isArray(rawNames) &&
      !Array.isArray(rawMountIds) &&
      !Array.isArray(rawMinionIds) &&
      !Array.isArray(rawOrchestrionIds) &&
      !Array.isArray(rawTitleIds) &&
      !hasAchievementPayload &&
      !hasCardPayload &&
      !hasFieldOpsPayload &&
      !hasLimitedJobsPayload &&
      !hasLifestylePayload &&
      !hasIncomingActiveTitle &&
      !hasQuestPayload
    ) {
      return;
    }

    const incomingIds = Array.isArray(rawIds)
      ? Array.from(new Set(rawIds.map((id: any) => Number(id)).filter((id: number) => Number.isFinite(id) && id > 0)))
      : [];
    const incomingNames = Array.isArray(rawNames)
      ? Array.from(new Set(rawNames.map((n: any) => String(n || '').trim()).filter(Boolean)))
      : [];
    const incomingMountIds = Array.isArray(rawMountIds)
      ? Array.from(new Set(rawMountIds.map((id: any) => Number(id)).filter((id: number) => Number.isFinite(id) && id > 0)))
      : [];
    const incomingMinionIds = Array.isArray(rawMinionIds)
      ? Array.from(new Set(rawMinionIds.map((id: any) => Number(id)).filter((id: number) => Number.isFinite(id) && id > 0)))
      : [];
    const incomingOrchestrionIds = Array.isArray(rawOrchestrionIds)
      ? Array.from(new Set(rawOrchestrionIds.map((id: any) => Number(id)).filter((id: number) => Number.isFinite(id) && id > 0)))
      : [];
    const incomingTitleIds = Array.isArray(rawTitleIds)
      ? Array.from(new Set(rawTitleIds.map((id: any) => Number(id)).filter((id: number) => Number.isFinite(id) && id > 0)))
      : [];
    const incomingAchievementIds = hasAchievementPayload
      ? Array.from(new Set(rawAchievementIds.map((id: any) => Number(id)).filter((id: number) => Number.isFinite(id) && id > 0)))
      : [];
    const incomingCardIds = hasCardPayload
      ? Array.from(new Set(rawCardIds.map((id: any) => Number(id)).filter((id: number) => Number.isFinite(id) && id > 0)))
      : [];
    const incomingActiveTitleId = hasIncomingActiveTitle ? Math.floor(Number(rawActiveTitleId)) : undefined;

    if (
      incomingIds.length === 0 &&
      incomingNames.length === 0 &&
      incomingMountIds.length === 0 &&
      incomingMinionIds.length === 0 &&
      incomingOrchestrionIds.length === 0 &&
      incomingTitleIds.length === 0 &&
      !hasAchievementPayload &&
      !hasCardPayload &&
      !hasFieldOpsPayload &&
      !hasLimitedJobsPayload &&
      incomingActiveTitleId === undefined &&
      !hasQuestPayload
    ) {
      return;
    }

    const charName = typeof (payloadData.character || payloadData.Character || payloadData.playerName || payloadData.PlayerName) === 'string'
      ? String(payloadData.character || payloadData.Character || payloadData.playerName || payloadData.PlayerName).trim()
      : undefined;
    const worldName = typeof (payloadData.world || payloadData.World || payloadData.server || payloadData.Server) === 'string'
      ? String(payloadData.world || payloadData.World || payloadData.server || payloadData.Server).trim()
      : undefined;

    if (hasQuestPayload) {
      const targetName = charName || characterRef.current?.name;
      const targetWorld = worldName || characterRef.current?.server;
      const targetKey = getQuestCharacterKey(targetName, targetWorld);
      const existingStored = loadSyncedQuestState(targetName, targetWorld);
      const questsChanged =
        existingStored.updatedAt === 0 ||
        existingStored.completedQuestIds.length !== incomingQuestIds.length ||
        existingStored.completedQuestIds.some((id, idx) => incomingQuestIds[idx] !== id);

      if (questsChanged) {
        const nextQuestState: SyncedQuestState = {
          characterKey: targetKey,
          completedQuestIds: incomingQuestIds,
          updatedAt: Date.now(),
          characterName: targetName || undefined,
          world: targetWorld || undefined,
        };
        saveSyncedQuestState(nextQuestState);
        const activeKey = getQuestCharacterKey(characterRef.current?.name, characterRef.current?.server);
        if (targetKey === activeKey || activeKey === 'default') {
          setSyncedQuestState(nextQuestState);
        }
      }
    }

    setSyncedUnlocks((prev) => {
      const sameChar =
        (!charName || !prev.characterName || prev.characterName === charName) &&
        (!worldName || !prev.world || prev.world === worldName);
      const nextIds = sameChar
        ? Array.from(new Set([...prev.unlockedItemIds, ...incomingIds])).sort((a, b) => a - b)
        : incomingIds.sort((a, b) => a - b);
      const nextNames = sameChar
        ? Array.from(new Set([...prev.unlockedItemNames, ...incomingNames]))
        : incomingNames;
      const prevMountIds = prev.unlockedMountIds || [];
      const nextMountIds = sameChar
        ? Array.from(new Set([...prevMountIds, ...incomingMountIds])).sort((a, b) => a - b)
        : incomingMountIds.sort((a, b) => a - b);
      const prevMinionIds = prev.unlockedMinionIds || [];
      const nextMinionIds = sameChar
        ? Array.from(new Set([...prevMinionIds, ...incomingMinionIds])).sort((a, b) => a - b)
        : incomingMinionIds.sort((a, b) => a - b);
      const prevOrchestrionIds = prev.unlockedOrchestrionIds || [];
      const nextOrchestrionIds = sameChar
        ? Array.from(new Set([...prevOrchestrionIds, ...incomingOrchestrionIds])).sort((a, b) => a - b)
        : incomingOrchestrionIds.sort((a, b) => a - b);
      const prevTitleIds = prev.unlockedTitleIds || [];
      const nextTitleIds = sameChar
        ? Array.from(new Set([...prevTitleIds, ...incomingTitleIds])).sort((a, b) => a - b)
        : incomingTitleIds.sort((a, b) => a - b);
      // Achievements & Triple Triad cards replace wholesale when explicitly included in the sync packet
      const prevAchievementIds = prev.unlockedAchievementIds || [];
      const nextAchievementIds = hasAchievementPayload
        ? [...incomingAchievementIds].sort((a, b) => a - b)
        : sameChar
        ? prevAchievementIds
        : [];
      const prevCardIds = prev.unlockedCardIds || [];
      const nextCardIds = hasCardPayload
        ? [...incomingCardIds].sort((a, b) => a - b)
        : sameChar
        ? prevCardIds
        : [];
      const nextActiveTitleId =
        incomingActiveTitleId !== undefined
          ? incomingActiveTitleId
          : sameChar
          ? prev.activeTitleId
          : undefined;
      const prevQuestIds = prev.completedQuestIds || [];
      const nextQuestIds = hasQuestPayload
        ? incomingQuestIds
        : sameChar
        ? prevQuestIds
        : [];
      const questsEqual =
        nextQuestIds.length === prevQuestIds.length &&
        nextQuestIds.every((id, idx) => prevQuestIds[idx] === id);
      const nextQuestSyncedAt = hasQuestPayload
        ? questsEqual && prev.questSyncedAt
          ? prev.questSyncedAt
          : Date.now()
        : sameChar
        ? prev.questSyncedAt
        : undefined;

      const prevFieldOps = sameChar ? prev.fieldOperations : undefined;
      let nextFieldOps = prevFieldOps;
      if (hasFieldOpsPayload) {
        const mergedOps: Record<string, any> = prevFieldOps ? { ...prevFieldOps } : {};
        for (const [k, v] of Object.entries(rawFieldOps)) {
          if (v !== null && v !== undefined && typeof v === 'object' && !Array.isArray(v)) {
            const prevSub =
              mergedOps[k] && typeof mergedOps[k] === 'object' && !Array.isArray(mergedOps[k])
                ? { ...mergedOps[k] }
                : {};
            const incomingCacheObserved = Boolean((v as Record<string, any>).lostFindsCacheObserved);
            for (const [subKey, subVal] of Object.entries(v as Record<string, any>)) {
              if (Array.isArray(subVal)) {
                if (subKey === 'discoveredLostActionIds' || subKey === 'discoveredMycItemIds') {
                  const normalizedIds = Array.from(
                    new Set(
                      subVal
                        .map((id: any) => Number(id))
                        .filter((id: number) => Number.isFinite(id) && id > 0)
                    )
                  ).sort((a, b) => a - b);
                  if (
                    normalizedIds.length > 0 ||
                    incomingCacheObserved ||
                    !Array.isArray(prevSub[subKey])
                  ) {
                    prevSub[subKey] = normalizedIds;
                  }
                } else if (
                  subVal.length > 0 ||
                  (subKey === 'lostFindsCache' && incomingCacheObserved) ||
                  !Array.isArray(prevSub[subKey])
                ) {
                  prevSub[subKey] = subVal;
                }
              } else if (subVal !== null && subVal !== undefined) {
                if (subKey === 'lostFindsCacheObserved' && subVal === false && prevSub.lostFindsCacheObserved === true) {
                  continue;
                }
                if (
                  typeof subVal === 'object' &&
                  Object.keys(subVal).length === 0 &&
                  !incomingCacheObserved &&
                  prevSub[subKey] &&
                  typeof prevSub[subKey] === 'object' &&
                  Object.keys(prevSub[subKey]).length > 0
                ) {
                  continue;
                }
                prevSub[subKey] = subVal;
              }
            }
            mergedOps[k] = prevSub;
          } else if (v !== null && v !== undefined) {
            mergedOps[k] = v;
          }
        }
        nextFieldOps = Object.keys(mergedOps).length > 0 ? mergedOps : undefined;
      }
      const fieldOpsEqual =
        JSON.stringify(prev.fieldOperations || null) === JSON.stringify(nextFieldOps || null);

      const prevLimitedJobs = sameChar ? prev.limitedJobs : undefined;
      let nextLimitedJobs = prevLimitedJobs;
      if (hasLimitedJobsPayload) {
        const mergedLimited: NonNullable<SyncedCharacterUnlocks['limitedJobs']> = prevLimitedJobs
          ? { ...prevLimitedJobs }
          : {};
        if (Array.isArray(rawLimitedJobs.learnedSpellNumbers)) {
          mergedLimited.learnedSpellNumbers = Array.from(
            new Set<number>(
              rawLimitedJobs.learnedSpellNumbers
                .map((n: any) => Math.floor(Number(n)))
                .filter((n: number) => Number.isFinite(n) && n >= 1)
            )
          ).sort((a, b) => a - b);
        }
        if (Array.isArray(rawLimitedJobs.caughtBeastIds)) {
          mergedLimited.caughtBeastIds = Array.from(
            new Set<string>(
              rawLimitedJobs.caughtBeastIds
                .map((s: any) => String(s || '').trim())
                .filter(Boolean)
            )
          );
        }
        if (Array.isArray(rawLimitedJobs.unlockedBeastAbilityIds)) {
          mergedLimited.unlockedBeastAbilityIds = Array.from(
            new Set<string>(
              rawLimitedJobs.unlockedBeastAbilityIds
                .map((s: any) => String(s || '').trim())
                .filter(Boolean)
            )
          );
        }
        nextLimitedJobs = mergedLimited;
      }
      const limitedJobsEqual =
        JSON.stringify(prev.limitedJobs || null) === JSON.stringify(nextLimitedJobs || null);

      const prevLifestyle = sameChar ? prev.lifestyleProgression : undefined;
      let nextLifestyle = prevLifestyle;
      if (hasLifestylePayload) {
        const mergedLife: NonNullable<SyncedCharacterUnlocks['lifestyleProgression']> = prevLifestyle
          ? { ...prevLifestyle }
          : {};

        const inIsland =
          rawLifestyle.islandSanctuary && typeof rawLifestyle.islandSanctuary === 'object'
            ? rawLifestyle.islandSanctuary
            : undefined;
        if (inIsland || prevLifestyle?.islandSanctuary) {
          const mergedIsland: NonNullable<
            NonNullable<SyncedCharacterUnlocks['lifestyleProgression']>['islandSanctuary']
          > = prevLifestyle?.islandSanctuary ? { ...prevLifestyle.islandSanctuary } : {};
          if (inIsland) {
            if (inIsland.snapshotCaptured === true) {
              mergedIsland.snapshotCaptured = true;
              if (
                typeof inIsland.sanctuaryRank === 'number' &&
                Number.isFinite(inIsland.sanctuaryRank) &&
                inIsland.sanctuaryRank >= 1
              ) {
                mergedIsland.sanctuaryRank = Math.min(20, Math.floor(inIsland.sanctuaryRank));
              }
              if (
                inIsland.facilityTiers &&
                typeof inIsland.facilityTiers === 'object' &&
                !Array.isArray(inIsland.facilityTiers)
              ) {
                const cleanedTiers: Record<string, number> = {};
                for (const [fk, fv] of Object.entries(inIsland.facilityTiers)) {
                  const n = Number(fv);
                  if (Number.isFinite(n) && n >= 0) cleanedTiers[fk] = Math.floor(n);
                }
                if (Object.keys(cleanedTiers).length > 0) {
                  mergedIsland.facilityTiers = cleanedTiers;
                }
              }
              if (Array.isArray(inIsland.caughtAnimalIds)) {
                mergedIsland.caughtAnimalIds = Array.from(
                  new Set<string>(
                    inIsland.caughtAnimalIds.map((s: any) => String(s || '').trim()).filter(Boolean)
                  )
                );
              }
              if (Array.isArray(inIsland.caughtAnimalRowIds)) {
                mergedIsland.caughtAnimalRowIds = Array.from(
                  new Set<number>(
                    inIsland.caughtAnimalRowIds
                      .map((n: any) => Math.floor(Number(n)))
                      .filter((n: number) => Number.isFinite(n) && n > 0)
                  )
                ).sort((a, b) => a - b);
              }
              if (
                typeof inIsland.syncedAt === 'number' &&
                Number.isFinite(inIsland.syncedAt) &&
                inIsland.syncedAt > 0
              ) {
                mergedIsland.syncedAt = inIsland.syncedAt;
              }
            }
            if (
              typeof inIsland.seafarersCowries === 'number' &&
              Number.isFinite(inIsland.seafarersCowries) &&
              inIsland.seafarersCowries >= 0
            ) {
              mergedIsland.seafarersCowries = Math.floor(inIsland.seafarersCowries);
            }
          }
          if (Object.keys(mergedIsland).length > 0) {
            mergedLife.islandSanctuary = mergedIsland;
          }
        }

        const inCosmic =
          rawLifestyle.cosmicExploration && typeof rawLifestyle.cosmicExploration === 'object'
            ? rawLifestyle.cosmicExploration
            : undefined;
        if (inCosmic || prevLifestyle?.cosmicExploration) {
          const mergedCosmic: NonNullable<
            NonNullable<SyncedCharacterUnlocks['lifestyleProgression']>['cosmicExploration']
          > = prevLifestyle?.cosmicExploration ? { ...prevLifestyle.cosmicExploration } : {};
          if (inCosmic) {
            if (
              inCosmic.zoneStages &&
              typeof inCosmic.zoneStages === 'object' &&
              !Array.isArray(inCosmic.zoneStages)
            ) {
              const cleanedStages: Record<string, number> =
                mergedCosmic.zoneStages && typeof mergedCosmic.zoneStages === 'object'
                  ? { ...mergedCosmic.zoneStages }
                  : {};
              for (const [zk, zv] of Object.entries(inCosmic.zoneStages)) {
                const n = Number(zv);
                if (Number.isFinite(n) && n >= 0) cleanedStages[zk] = Math.min(6, Math.floor(n));
              }
              if (Object.keys(cleanedStages).length > 0) {
                mergedCosmic.zoneStages = cleanedStages;
              }
            }
            if (
              typeof inCosmic.lunarCredits === 'number' &&
              Number.isFinite(inCosmic.lunarCredits) &&
              inCosmic.lunarCredits >= 0
            ) {
              mergedCosmic.lunarCredits = Math.floor(inCosmic.lunarCredits);
            }
            if (
              typeof inCosmic.cosmocredits === 'number' &&
              Number.isFinite(inCosmic.cosmocredits) &&
              inCosmic.cosmocredits >= 0
            ) {
              mergedCosmic.cosmocredits = Math.floor(inCosmic.cosmocredits);
            }
            if (
              typeof inCosmic.syncedAt === 'number' &&
              Number.isFinite(inCosmic.syncedAt) &&
              inCosmic.syncedAt > 0
            ) {
              mergedCosmic.syncedAt = inCosmic.syncedAt;
            }
          }
          if (Object.keys(mergedCosmic).length > 0) {
            mergedLife.cosmicExploration = mergedCosmic;
          }
        }

        nextLifestyle = Object.keys(mergedLife).length > 0 ? mergedLife : undefined;
      }
      const lifestyleEqual =
        JSON.stringify(prev.lifestyleProgression || null) === JSON.stringify(nextLifestyle || null);

      if (
        nextIds.length === prev.unlockedItemIds.length &&
        nextNames.length === prev.unlockedItemNames.length &&
        nextMountIds.length === prevMountIds.length &&
        nextMinionIds.length === prevMinionIds.length &&
        nextOrchestrionIds.length === prevOrchestrionIds.length &&
        nextTitleIds.length === prevTitleIds.length &&
        nextAchievementIds.length === prevAchievementIds.length &&
        nextCardIds.length === prevCardIds.length &&
        nextActiveTitleId === prev.activeTitleId &&
        questsEqual &&
        fieldOpsEqual &&
        limitedJobsEqual &&
        lifestyleEqual &&
        (!hasQuestPayload || Boolean(prev.questSyncedAt)) &&
        nextIds.every((id, idx) => prev.unlockedItemIds[idx] === id) &&
        nextMountIds.every((id, idx) => prevMountIds[idx] === id) &&
        nextMinionIds.every((id, idx) => prevMinionIds[idx] === id) &&
        nextOrchestrionIds.every((id, idx) => prevOrchestrionIds[idx] === id) &&
        nextTitleIds.every((id, idx) => prevTitleIds[idx] === id) &&
        nextAchievementIds.every((id, idx) => prevAchievementIds[idx] === id) &&
        nextCardIds.every((id, idx) => prevCardIds[idx] === id)
      ) {
        return prev;
      }

      const nextState: SyncedCharacterUnlocks = {
        unlockedItemIds: nextIds,
        unlockedItemNames: nextNames,
        unlockedMountIds: nextMountIds,
        unlockedMinionIds: nextMinionIds,
        unlockedOrchestrionIds: nextOrchestrionIds,
        unlockedTitleIds: nextTitleIds,
        unlockedAchievementIds: nextAchievementIds,
        unlockedCardIds: nextCardIds,
        activeTitleId: nextActiveTitleId,
        completedQuestIds: nextQuestIds,
        questSyncedAt: nextQuestSyncedAt,
        fieldOperations: nextFieldOps,
        limitedJobs: nextLimitedJobs,
        lifestyleProgression: nextLifestyle,
        characterName: charName || prev.characterName,
        world: worldName || prev.world,
        updatedAt: Date.now(),
      };
      safeSetItem('ffxiv_synced_character_unlocks_v1', JSON.stringify(nextState));
      return nextState;
    });
  }, []);
  const [selectedLocation, setSelectedLocation] = useState<InventoryLocationFilter>('inventory_1');
  const [quickJumpRequest, setQuickJumpRequest] = useState<{ slotId: string; nonce: number } | null>(null);

  // Character State
  const [character, setCharacter] = useState<LodestoneCharacter>(() => {
    const saved = safeGetItem('ffxiv_character');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (
          !parsed ||
          !parsed.name ||
          parsed.name === 'Warrior of Light' ||
          parsed.freeCompany === 'SOLAR' ||
          parsed.companyTag === 'SOLAR'
        ) {
          safeSetItem('ffxiv_character', JSON.stringify(DEFAULT_CHARACTER));
          return DEFAULT_CHARACTER;
        }
        if (
          parsed.freeCompany === 'Free Company Adventurer' ||
          parsed.freeCompany === 'Scions of the Seventh Dawn'
        ) {
          parsed.freeCompany = '';
        }
        if (
          parsed.activeTitleId === 0 ||
          parsed.title === 'Lodestone Verified Adventurer' ||
          parsed.title === 'Lodestone verified adventurer' ||
          parsed.title === 'Eorzean Adventurer' ||
          parsed.title === 'The Final Witness' ||
          (parsed.title &&
            ((parsed.freeCompany &&
              String(parsed.title).trim().toLowerCase() ===
                String(parsed.freeCompany).trim().toLowerCase()) ||
              (parsed.companyTag &&
                String(parsed.title).trim().toLowerCase() ===
                  String(parsed.companyTag).trim().toLowerCase())))
        ) {
          parsed.title = '';
        }
        if (parsed.avatar && parsed.avatar.includes('unsplash.com')) {
          parsed.avatar = '';
          parsed.portrait = '';
        }
        if (parsed.activeJob) {
          const parsedLvl = Number(parsed.activeJob.level);
          parsed.activeJob.level = Number.isFinite(parsedLvl) && parsedLvl > 0 ? Math.floor(parsedLvl) : 0;
          if (parsed.activeJob.name) {
            parsed.activeJob.name = formatJobName(parsed.activeJob.name);
            parsed.activeJob.role = resolveJobRole(parsed.activeJob.name, parsed.activeJob.role);
          }
        }
        if (parsed.server) {
          const canonicalDc = resolveCanonicalDataCenter(parsed.server, parsed.datacenter);
          if (canonicalDc !== parsed.datacenter) {
            parsed.datacenter = canonicalDc;
            safeSetItem('ffxiv_character', JSON.stringify(parsed));
          }
        }
        return parsed;
      } catch (e) {
        return DEFAULT_CHARACTER;
      }
    }
    return DEFAULT_CHARACTER;
  });

  // Per-character Dalamud-synced quest bitmask state (strictly read-only, persisted per character)
  const [syncedQuestState, setSyncedQuestState] = useState<SyncedQuestState>(() =>
    loadSyncedQuestState(character.name, character.server)
  );

  useEffect(() => {
    setSyncedQuestState(loadSyncedQuestState(character.name, character.server));
  }, [character.name, character.server]);

  const handleToggleQuestCompleted = useCallback((questId: number) => {
    setSyncedQuestState((prev) => {
      const exists = prev.completedQuestIds.includes(questId);
      const nextIds = exists
        ? prev.completedQuestIds.filter((id) => id !== questId)
        : [...prev.completedQuestIds, questId].sort((a, b) => a - b);
      const nextState: SyncedQuestState = {
        ...prev,
        completedQuestIds: nextIds,
        updatedAt: Date.now(),
      };
      saveSyncedQuestState(nextState);
      return nextState;
    });
  }, []);

  // Title catalog preload & derived equipped title for Header
  const [titleCatalog, setTitleCatalog] = useState<FFXIVTitle[]>(
    () => loadCachedTitleCatalog()?.titles || []
  );

  useEffect(() => {
    if (titleCatalog.length > 0) return;
    let cancelled = false;
    fetchMasterTitleCatalog()
      .then((res) => {
        if (!cancelled && res.titles.length > 0) {
          setTitleCatalog(res.titles);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [titleCatalog.length]);

  const titleProfileKey = useMemo(() => getTitleCharacterProfileKey(character), [character]);

  const { headerEquippedTitle, headerEquippedTitleIsPrefix } = useMemo(() => {
    const userState = loadTitleUserTrackingState(titleProfileKey);
    const { matchedTitle } = resolveVerifiedEquippedTitle({
      syncedActiveTitleId: syncedUnlocks.activeTitleId,
      characterActiveTitleId: character.activeTitleId,
      characterTitle: character.title,
      ffxivCollectActiveTitleId: userState.ffxivCollectActiveTitleId,
      ffxivCollectActiveTitleName: userState.ffxivCollectActiveTitleName,
      freeCompany: character.freeCompany,
      companyTag: character.companyTag,
      titles: titleCatalog,
    });

    const fcLower = (character.freeCompany || '').trim().toLowerCase();
    const tagLower = (character.companyTag || '').trim().toLowerCase();
    const fallbackCandidates = [character.title, userState.ffxivCollectActiveTitleName]
      .map((c) => (c || '').trim())
      .filter((c) => {
        if (!c) return false;
        const lower = c.toLowerCase();
        return (!fcLower || lower !== fcLower) && (!tagLower || lower !== tagLower);
      });

    const explicitNoTitle =
      syncedUnlocks.activeTitleId === 0 ||
      (syncedUnlocks.activeTitleId === undefined && character.activeTitleId === 0);

    const resolvedName =
      matchedTitle?.name ||
      (!explicitNoTitle ? fallbackCandidates[0] || '' : '');

    let resolvedIsPrefix: boolean | undefined = matchedTitle?.isPrefix;
    if (resolvedIsPrefix === undefined && resolvedName && titleCatalog.length > 0) {
      const lowerName = resolvedName.toLowerCase();
      const catalogHit = titleCatalog.find(
        (t) => t.name.toLowerCase() === lowerName || t.femaleName.toLowerCase() === lowerName
      );
      if (catalogHit) {
        resolvedIsPrefix = catalogHit.isPrefix;
      }
    }
    if (resolvedIsPrefix === undefined) {
      if (typeof character.titleIsPrefix === 'boolean') {
        resolvedIsPrefix = character.titleIsPrefix;
      } else if (typeof character.titleTop === 'boolean') {
        resolvedIsPrefix = character.titleTop;
      } else if (resolvedName) {
        resolvedIsPrefix = !/^(of|the|from|in|by)\b/i.test(resolvedName);
      }
    }

    return {
      headerEquippedTitle: resolvedName,
      headerEquippedTitleIsPrefix: resolvedIsPrefix,
    };
  }, [
    titleProfileKey,
    syncedUnlocks.activeTitleId,
    character.activeTitleId,
    character.title,
    character.titleIsPrefix,
    character.titleTop,
    character.freeCompany,
    character.companyTag,
    titleCatalog,
  ]);

  // Track which storage locations have already established a baseline in this open app session
  // so items looted BEFORE opening the app are never falsely marked as "New!"
  const seenContainerBaselinesRef = useRef<Set<string>>(new Set());
  // Tracks whether at least one live relay snapshot has established a session baseline
  // so the first relay sync after login/reload never diff-flags existing items as "New!"
  const hasReceivedRelaySyncInSessionRef = useRef<boolean>(false);

  // Inventory Slots State with deep sanitation, per-character baseline enforcement, and hydration
  const [inventory, setInventory] = useState<InventorySlot[]>(() => {
    const initialCharKey = buildInventoryBaselineCharacterKey({
      characterId: character.id,
      name: character.name,
      world: character.server,
    });
    const savedOwnerKey = loadInventoryOwnerKey();
    const savedInventory = loadInventoryFromStorage();
    if (savedInventory && savedInventory.length > 0) {
      if (
        initialCharKey &&
        savedOwnerKey &&
        !areInventoryBaselineKeysCompatible(savedOwnerKey, initialCharKey)
      ) {
        return [];
      }

      const existingBaseline = initialCharKey
        ? loadCharacterInventoryBaseline(initialCharKey)
        : null;
      const shouldEstablishBaselineNow = Boolean(initialCharKey && !existingBaseline);

      const sanitizedSaved =
        !existingBaseline
          ? savedInventory.map((s) =>
              s.isNewInSession || s.newDetectedAt
                ? { ...s, isNewInSession: false, newDetectedAt: undefined }
                : s
            )
          : savedInventory;

      if (existingBaseline) {
        existingBaseline.baselinedContainers.forEach((locKey) =>
          seenContainerBaselinesRef.current.add(locKey)
        );
      }

      sanitizedSaved.forEach((s) => {
        if (!s.location) return;
        seenContainerBaselinesRef.current.add(getInventorySlotBaselineContainerKey(s));
      });

      if (shouldEstablishBaselineNow && initialCharKey) {
        const now = Date.now();
        const { globalTotals, containerTotals } = computeInventoryBaselineTotals(
          sanitizedSaved,
          seenContainerBaselinesRef.current
        );
        saveCharacterInventoryBaseline({
          characterKey: initialCharKey,
          baselinedContainers: Array.from(seenContainerBaselinesRef.current),
          globalTotals,
          containerTotals,
          establishedAt: now,
          updatedAt: now,
        });
        saveInventoryOwnerKey(initialCharKey);
      } else if (initialCharKey && !savedOwnerKey) {
        saveInventoryOwnerKey(initialCharKey);
      }

      return sanitizedSaved;
    }
    return [];
  });

  // Automatically expire the "New!" RGB tag and border glow after 60 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setInventory((prev) => {
        const hasExpired = prev.some(
          (slot) => slot.isNewInSession && typeof slot.newDetectedAt === 'number' && now - slot.newDetectedAt >= NEW_LOOT_DURATION_MS
        );
        if (!hasExpired) return prev;
        const cleaned = prev.map((slot) =>
          slot.isNewInSession && typeof slot.newDetectedAt === 'number' && now - slot.newDetectedAt >= NEW_LOOT_DURATION_MS
            ? { ...slot, isNewInSession: false, newDetectedAt: undefined }
            : slot
        );
        saveInventoryToStorage(cleaned);
        return cleaned;
      });
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  // Chronological Recently Looted History (up to 75 items)
  const [recentLootHistory, setRecentLootHistory] = useState<RecentLootEntry[]>(() =>
    loadRecentLootHistory()
  );

  // Modals state
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isLiveRelayOpen, setIsLiveRelayOpen] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isItemLookupOpen, setIsItemLookupOpen] = useState(false);
  const [isShareCardOpen, setIsShareCardOpen] = useState(false);
  const [isQuickSetupDismissed, setIsQuickSetupDismissed] = useState<boolean>(() => {
    return safeGetItem('ffxiv_quick_setup_dismissed') === '1';
  });

  // Resolved Application Version (Vite package.json define + Electron app.getVersion() IPC bridge)
  const [appVersion, setAppVersion] = useState<string>(CURRENT_APP_VERSION);
  const [isPortable, setIsPortable] = useState<boolean>(false);
  const [connectedPluginVersion, setConnectedPluginVersion] = useState<string>('');

  // GitHub Release & Electron Auto-Updater State (passive 5s-delayed startup + 45m periodic checks + manual trigger)
  const [releaseInfo, setReleaseInfo] = useState<AppReleaseInfo | null>(null);
  const [updaterStatus, setUpdaterStatus] = useState<ElectronUpdaterStatus | null>(null);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState<boolean>(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<number | null>(() =>
    getLastUpdateCheckTimestamp()
  );
  const [cooldownUntil, setCooldownUntil] = useState<number>(0);
  const isCheckingUpdateRef = useRef<boolean>(false);
  const cooldownUntilRef = useRef<number>(0);
  const isPortableRef = useRef<boolean>(false);

  useEffect(() => {
    isPortableRef.current = isPortable;
  }, [isPortable]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.electronAPI?.isElectron) return;
    let active = true;

    if (window.electronAPI.getUpdaterState) {
      window.electronAPI
        .getUpdaterState()
        .then((initial) => {
          if (active && initial && initial.status && initial.status !== 'idle') {
            setUpdaterStatus(initial);
          }
        })
        .catch(() => {});
    }

    const unsubscribe = window.electronAPI.onUpdateStatus?.((payload) => {
      if (!active || !payload) return;
      setUpdaterStatus(payload);
      if (payload.status === 'available' && payload.version) {
        setReleaseInfo((prev) => ({
          version: String(payload.version).replace(/^v/i, '').trim(),
          hasUpdate: true,
          releaseName: payload.releaseName || prev?.releaseName || `v${payload.version}`,
          releaseNotes: payload.releaseNotes || prev?.releaseNotes || '',
          publishedAt: payload.releaseDate || prev?.publishedAt || '',
          downloadUrl: prev?.downloadUrl || 'https://github.com/Stamoose/Eorzea-Loot-Ledger/releases',
          htmlUrl: prev?.htmlUrl || 'https://github.com/Stamoose/Eorzea-Loot-Ledger/releases',
          latestYmlUrl: prev?.latestYmlUrl,
          isPreRelease: prev?.isPreRelease,
        }));
      }
      if (
        payload.status === 'up-to-date' ||
        payload.status === 'not-available' ||
        payload.status === 'available'
      ) {
        const ts = saveLastUpdateCheckTimestamp();
        setLastCheckedAt(ts);
      }
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const performUpdateCheck = useCallback(
    async (versionOverride?: string, options?: { silent?: boolean; force?: boolean }) => {
      const isSilent = Boolean(options?.silent);
      if (isCheckingUpdateRef.current) return;
      if (!isSilent && Date.now() < cooldownUntilRef.current) return;

      isCheckingUpdateRef.current = true;
      const startedAt = Date.now();
      if (!isSilent) {
        setIsCheckingUpdate(true);
      }

      try {
        const resolved = versionOverride || (await resolveAppVersion());
        setAppVersion((prev) => (prev === resolved ? prev : resolved));

        const useDesktopUpdater =
          hasElectronAutoUpdater() && !isPortableRef.current;

        const [latest, nativeResult] = await Promise.all([
          checkGitHubForUpdates(resolved, { force: options?.force }),
          useDesktopUpdater
            ? window.electronAPI!.checkForUpdates!().catch((err) => ({
                available: false,
                version: resolved,
                error: err instanceof Error ? err.message : 'Update check failed.',
              }))
            : Promise.resolve(null),
        ]);

        if (!isSilent) {
          const elapsed = Date.now() - startedAt;
          if (elapsed < UPDATE_MIN_SPINNER_MS) {
            await new Promise<void>((resolve) =>
              setTimeout(resolve, UPDATE_MIN_SPINNER_MS - elapsed)
            );
          }
        }

        if (latest) {
          setReleaseInfo((prev) => {
            if (
              prev &&
              prev.version === latest.version &&
              prev.hasUpdate === latest.hasUpdate &&
              (prev.statusMessage || '') === (latest.statusMessage || '')
            ) {
              return prev;
            }
            return latest;
          });
        } else if (nativeResult?.available && nativeResult.version) {
          const cleanVer = String(nativeResult.version).replace(/^v/i, '').trim();
          setReleaseInfo((prev) => ({
            version: cleanVer,
            hasUpdate: true,
            releaseName: nativeResult.releaseName || prev?.releaseName || `v${cleanVer}`,
            releaseNotes: nativeResult.releaseNotes || prev?.releaseNotes || '',
            publishedAt: nativeResult.releaseDate || prev?.publishedAt || '',
            downloadUrl:
              prev?.downloadUrl || 'https://github.com/Stamoose/Eorzea-Loot-Ledger/releases',
            htmlUrl:
              prev?.htmlUrl || 'https://github.com/Stamoose/Eorzea-Loot-Ledger/releases',
          }));
        }

        const persistedTimestamp = getLastUpdateCheckTimestamp();
        if (persistedTimestamp) {
          setLastCheckedAt(persistedTimestamp);
        }
      } finally {
        isCheckingUpdateRef.current = false;
        if (!isSilent) {
          setIsCheckingUpdate(false);
          const nextCooldown = Date.now() + UPDATE_CHECK_COOLDOWN_MS;
          cooldownUntilRef.current = nextCooldown;
          setCooldownUntil(nextCooldown);
        }
      }
    },
    []
  );

  const handleDownloadUpdate = useCallback(async () => {
    if (!hasElectronAutoUpdater() || isPortableRef.current) return;
    await window.electronAPI!.downloadUpdate!();
  }, []);

  const handleInstallUpdate = useCallback(async () => {
    if (!hasElectronAutoUpdater() || isPortableRef.current) return;
    await window.electronAPI!.quitAndInstall!();
  }, []);

  const handleOpenUpdateModal = useCallback(() => {
    setIsUpdateModalOpen(true);
    // Avoid interrupting an active download or ready-to-install state when re-opening the modal
    if (
      updaterStatus?.status === 'progress' ||
      updaterStatus?.status === 'downloading' ||
      updaterStatus?.status === 'downloaded'
    ) {
      return;
    }
    performUpdateCheck(appVersion, { force: true });
  }, [appVersion, performUpdateCheck, updaterStatus?.status]);

  useEffect(() => {
    document.title = `Eorzea Loot Ledger v${appVersion}`;
  }, [appVersion]);

  useEffect(() => {
    let active = true;
    void prewarmCompendiumCache();
    resolveAppVersion().then((resolved) => {
      if (!active) return;
      setAppVersion(resolved);
    });
    if (typeof window !== 'undefined' && window.electronAPI?.isPortable) {
      window.electronAPI
        .isPortable()
        .then((portable) => {
          if (active) setIsPortable(Boolean(portable));
        })
        .catch(() => {});
    }
    const savedPluginDir = safeGetItem('ffxiv_dalamud_plugin_dir');
    if (savedPluginDir && typeof window !== 'undefined' && window.electronAPI?.getPluginSyncInfo) {
      window.electronAPI
        .getPluginSyncInfo()
        .then((info) => {
          if (active && info && !info.linkedDir && window.electronAPI?.setPluginFolder) {
            window.electronAPI.setPluginFolder(savedPluginDir).catch(() => {});
          }
        })
        .catch(() => {});
    }

    const startupTimer = setTimeout(() => {
      if (active) {
        performUpdateCheck(undefined, { silent: true });
      }
    }, 5000);

    const periodicTimer = setInterval(() => {
      if (active) {
        performUpdateCheck(undefined, { silent: true });
      }
    }, 45 * 60 * 1000);

    return () => {
      active = false;
      clearTimeout(startupTimer);
      clearInterval(periodicTimer);
    };
  }, [performUpdateCheck]);

  // Live Relay & Real-Time Sync State
  const [syncChannel, setSyncChannel] = useState<string>(() => {
    let saved = safeGetItem('ffxiv_sync_channel');
    if (!saved) {
      saved = 'XIV-' + Math.floor(1000 + Math.random() * 9000);
      safeSetItem('ffxiv_sync_channel', saved);
    }
    return saved;
  });
  const [relayStatus, setRelayStatus] = useState<RelayConnectionStatus>('disconnected');
  const [relayEndpoint, setRelayEndpoint] = useState<string>(() => {
    return safeGetItem('ffxiv_relay_url') || 'cloud:stream';
  });

  // Attached Game JSON File State
  const [attachedFile, setAttachedFile] = useState<AttachedFileInfo | null>(() => {
    const saved = safeGetItem('ffxiv_attached_file_info');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null;
  });

  // Actively Running Detection (Game activity within last 5m OR active local bridge / live relay)
  const [isGameRunning, setIsGameRunning] = useState<boolean>(false);
  const [relayLogs, setRelayLogs] = useState<RelayLogEntry[]>([
    {
      id: 'log-init',
      timestamp: new Date().toISOString(),
      type: 'HANDSHAKE',
      summary: 'Eorzea Loot Ledger Live Relay engine initialized and ready for in-game push sync.',
      status: 'info',
    },
  ]);
  const [lootToasts, setLootToasts] = useState<LiveLootToast[]>([]);
  const [isBridgePollingPaused, setIsBridgePollingPaused] = useState<boolean>(false);
  const [isBridgeReconnecting, setIsBridgeReconnecting] = useState<boolean>(false);
  const wsRef = useRef<WebSocket | null>(null);
  const localWsRef = useRef<WebSocket | null>(null);
  const sseRef = useRef<EventSource | null>(null);
  const sseConnectedRef = useRef<boolean>(false);
  const sseErrorCountRef = useRef<number>(0);
  const sseReconnectTimerRef = useRef<number | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const isRelayUnmountedRef = useRef<boolean>(false);
  const lastEventTimestampRef = useRef<number>(0);
  const lastSnapshotFetchAtRef = useRef<number>(0);
  const lastPollAtRef = useRef<number>(0);
  const pollBackoffMsRef = useRef<number>(0);
  const rateLimitedUntilRef = useRef<number>(0);
  const bridgeTimerRef = useRef<number | null>(null);
  const consecutiveBridgeFailuresRef = useRef<number>(0);
  const isBridgePausedRef = useRef<boolean>(false);
  const isBridgeUnmountedRef = useRef<boolean>(false);
  const lastResumeRetryAtRef = useRef<number>(0);
  const runBridgeProbeCycleRef = useRef<((forcePushToServer?: boolean) => Promise<void>) | null>(null);
  const relayStatusRef = useRef<RelayConnectionStatus>(relayStatus);
  const isGameRunningRef = useRef<boolean>(isGameRunning);
  const isPollingTelemetryRef = useRef<boolean>(false);
  const isProbingBridgeRef = useRef<boolean>(false);
  const lastForcePushRef = useRef<number>(0);

  useEffect(() => {
    relayStatusRef.current = relayStatus;
  }, [relayStatus]);

  useEffect(() => {
    isGameRunningRef.current = isGameRunning;
  }, [isGameRunning]);

  const setRelayStatusSafe = useCallback((nextStatus: RelayConnectionStatus) => {
    if (relayStatusRef.current !== nextStatus) {
      relayStatusRef.current = nextStatus;
      setRelayStatus((prev) => (prev === nextStatus ? prev : nextStatus));
    }
  }, []);

  const setIsGameRunningSafe = useCallback((nextRunning: boolean) => {
    if (isGameRunningRef.current !== nextRunning) {
      isGameRunningRef.current = nextRunning;
      setIsGameRunning((prev) => (prev === nextRunning ? prev : nextRunning));
    }
  }, []);

  const setBridgePollingPausedSafe = useCallback((nextPaused: boolean) => {
    isBridgePausedRef.current = nextPaused;
    setIsBridgePollingPaused((prev) => (prev === nextPaused ? prev : nextPaused));
  }, []);

  const setBridgeReconnectingSafe = useCallback((nextReconnecting: boolean) => {
    setIsBridgeReconnecting((prev) => (prev === nextReconnecting ? prev : nextReconnecting));
  }, []);

  const updateConnectionTelemetry = useCallback(
    (nextStatus: RelayConnectionStatus, nextRunning: boolean) => {
      setRelayStatusSafe(nextStatus);
      setIsGameRunningSafe(nextRunning);
    },
    [setRelayStatusSafe, setIsGameRunningSafe]
  );

  // Selected item for Utility Inspector Modal
  const [selectedInspectItem, setSelectedInspectItem] = useState<{
    item: FFXIVItem;
    slot: InventorySlot | null;
    fromItemLookup?: boolean;
  } | null>(null);

  // Selected quest for Quest Details Modal (mounted at App root level)
  const [selectedQuestDetails, setSelectedQuestDetails] = useState<QuestCatalogEntry | null>(null);
  const [inspectedHonor, setInspectedHonor] = useState<InspectedHonorTarget | null>(null);
  const [questCatalogList, setQuestCatalogList] = useState<QuestCatalogEntry[]>([]);

  useEffect(() => {
    if ((!inspectedHonor && !selectedQuestDetails) || questCatalogList.length > 0) return;
    let active = true;
    import('./data/questCatalogData')
      .then((mod) => {
        if (active && Array.isArray(mod.QUEST_CATALOG)) {
          setQuestCatalogList(mod.QUEST_CATALOG);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [inspectedHonor, selectedQuestDetails, questCatalogList.length]);

  const questByIdMap = useMemo(
    () => new Map<number, QuestCatalogEntry>(questCatalogList.map((q) => [q.id, q])),
    [questCatalogList]
  );

  const questByNormalizedNameMap = useMemo(() => {
    const map = new Map<string, QuestCatalogEntry[]>();
    for (const q of questCatalogList) {
      const key = normalizeQuestLookupName(q.name);
      if (!key) continue;
      const existing = map.get(key);
      if (existing) {
        existing.push(q);
      } else {
        map.set(key, [q]);
      }
    }
    return map;
  }, [questCatalogList]);
  const [honorStarSyncNonce, setHonorStarSyncNonce] = useState<number>(0);
  const [externalTitleJumpRequest, setExternalTitleJumpRequest] = useState<{
    query: string;
    nonce: number;
  } | null>(null);
  const [inspectedFieldAction, setInspectedFieldAction] =
    useState<InspectedFieldActionTarget | null>(null);
  const [topInspectorModal, setTopInspectorModal] = useState<'item' | 'field_action'>('item');
  const [externalRelicJumpRequest, setExternalRelicJumpRequest] = useState<{
    seriesId: string;
    expansion: ExpansionName;
    nonce: number;
  } | null>(null);

  const completedQuestSet = useMemo(
    () => new Set<number>(syncedQuestState.completedQuestIds || []),
    [syncedQuestState.completedQuestIds]
  );

  // Active Market Board price scope shared across InventoryView, StorageAnalytics, and ItemUtilityModal
  const [marketScope, setMarketScope] = useState<MarketPriceScope>(() => getStoredMarketScope());

  useEffect(() => {
    safeSetItem(MARKET_SCOPE_STORAGE_KEY, marketScope);
  }, [marketScope]);

  // Reset MB scope back to Home World whenever switching active characters or home servers
  const lastMarketCharKeyRef = useRef<string | null>(null);
  useEffect(() => {
    const nextCharKey = `${(character.name || '').trim().toLowerCase()}|${(character.server || '').trim().toLowerCase()}`;
    if (lastMarketCharKeyRef.current === null) {
      lastMarketCharKeyRef.current = nextCharKey;
      return;
    }
    if (lastMarketCharKeyRef.current !== nextCharKey) {
      lastMarketCharKeyRef.current = nextCharKey;
      setMarketScope('home');
    }
  }, [character.name, character.server]);

  // Enforce dark theme and purge legacy test items
  useEffect(() => {
    safeSetItem('ffxiv_theme', 'dark');
    document.documentElement.classList.add('dark');

    // Automatically purge legacy test demo slots only if present in active state
    setInventory((prev) => {
      const hasLegacyDemo = prev.some((s) => String(s.id).startsWith('inv-init-'));
      if (!hasLegacyDemo) return prev;
      const cleaned = sanitizeInventorySlots(
        prev.filter((s) => !String(s.id).startsWith('inv-init-'))
      );
      saveInventoryToStorage(cleaned);
      return cleaned;
    });
  }, []);

  // Persist Character
  useEffect(() => {
    try {
      safeSetItem('ffxiv_character', JSON.stringify(character));
    } catch {
      // Ignore
    }
  }, [character]);

  // Persist Inventory safely with compact serialization and debouncing
  useEffect(() => {
    const timer = setTimeout(() => {
      saveInventoryToStorage(inventory);
    }, 300);
    return () => clearTimeout(timer);
  }, [inventory]);

  // Background auto-enrichment: query official GarlandTools/XIVAPI only for items missing verified names or icons
  const prevEnrichSignatureRef = useRef<string>('');
  useEffect(() => {
    if (inventory.length === 0) return;

    const needsResolveSlots = inventory.filter(
      (s) =>
        !s.item?.name ||
        s.item.name.startsWith('Item #') ||
        !s.item.icon ||
        s.item.icon.includes('020000/020001.png') ||
        isSlotMissingCanonicalLevelItem(s)
    );
    if (needsResolveSlots.length === 0) return;

    const signature = needsResolveSlots
      .slice(0, 40)
      .map((s) => `${s.id}:${s.itemId}:${s.item?.itemLevel || 0}`)
      .join('|') + `:${needsResolveSlots.length}`;

    if (prevEnrichSignatureRef.current === signature) return;
    prevEnrichSignatureRef.current = signature;

    let cancelled = false;
    const timer = setTimeout(() => {
      enrichInventoryItems(
        needsResolveSlots,
        (updatedSubset) => {
          if (cancelled || updatedSubset.length === 0) return;
          const byId = new Map(updatedSubset.map((u) => [u.id, u]));
          setInventory((curr) => {
            let changed = false;
            const next = curr.map((slot) => {
              const enriched = byId.get(slot.id);
              if (!enriched) return slot;
              const mergedSlot: InventorySlot = {
                ...slot,
                itemId: enriched.itemId,
                item: enriched.item,
              };
              if (!haveSameSlotItemMeta(slot, mergedSlot)) {
                changed = true;
                return mergedSlot;
              }
              return slot;
            });
            if (!changed) return curr;
            saveInventoryToStorage(next);
            return next;
          });
        },
        character.datacenter
      );
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [character.datacenter, inventory]);

  // Persist Relay URL
  useEffect(() => {
    safeSetItem('ffxiv_relay_url', relayEndpoint);
  }, [relayEndpoint]);

  // Toast Dispatcher Helper
  const triggerLootToast = (toast: Omit<LiveLootToast, 'id' | 'timestamp'>) => {
    const newToast: LiveLootToast = {
      ...toast,
      id: 'toast-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      timestamp: Date.now(),
    };
    setLootToasts((prev) => [newToast, ...prev.slice(0, 4)]);

    // Auto dismiss after 4.5 seconds
    setTimeout(() => {
      setLootToasts((current) => current.filter((t) => t.id !== newToast.id));
    }, 4500);
  };

  // Log Dispatcher Helper
  const addRelayLog = (entry: Omit<RelayLogEntry, 'id' | 'timestamp'>) => {
    const newLog: RelayLogEntry = {
      ...entry,
      id: 'log-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      timestamp: new Date().toISOString(),
    };
    setRelayLogs((prev) => [newLog, ...prev.slice(0, 49)]);
  };

  // Core Live In-Game Actions
  const handleLiveLootAction = (payload: InGameItemPayload | any) => {
    if (!payload) return;
    const activeCharKey =
      activeSyncCharacterKeyRef.current ||
      buildInventoryBaselineCharacterKey({
        characterId: characterRef.current?.id,
        name: characterRef.current?.name,
        world: characterRef.current?.server,
      });
    const existingBaseline = activeCharKey
      ? loadCharacterInventoryBaseline(activeCharKey)
      : null;
    const pktTimestamp = Number(payload.timestamp ?? payload.Timestamp ?? payload.receivedAt ?? 0);
    if (
      pktTimestamp > 0 &&
      existingBaseline &&
      existingBaseline.establishedAt > 0 &&
      pktTimestamp < existingBaseline.establishedAt
    ) {
      return;
    }
    const rawId = Number(payload.itemId ?? payload.ItemId ?? payload.id ?? payload.Id ?? payload.item?.id ?? payload.Item?.Id) || 1;
    const qty = Number(payload.quantity ?? payload.Quantity ?? payload.qty ?? payload.Qty ?? payload.count ?? payload.Count) || 1;
    const isHq = Boolean(payload.isHQ ?? payload.IsHQ ?? payload.ishq ?? payload.is_hq);
    const rawName = payload.itemName ?? payload.ItemName ?? payload.name ?? payload.Name ?? payload.item?.name;
    const rawContainerId = Number(payload.containerId ?? payload.ContainerId ?? payload.container_id ?? payload.inventoryType ?? payload.InventoryType);
    const rawLoc = payload.bag ?? payload.Bag ?? payload.bagNumber ?? payload.BagNumber ?? payload.page ?? payload.Page ?? payload.tab ?? payload.Tab ?? payload.location ?? payload.Location ?? payload.loc ?? payload.Loc ?? payload.container ?? payload.Container ?? (isNaN(rawContainerId) ? undefined : rawContainerId) ?? 'inventory_1';
    const rawSlot = payload.slot ?? payload.Slot ?? payload.slotIndex ?? payload.SlotIndex ?? payload.index ?? payload.Index;
    const rawRetId = payload.retainerId ?? payload.RetainerId ?? payload.retainer_id ?? payload.retainerIndex ?? payload.RetainerIndex;
    const loc = parseStorageLocation(rawLoc, rawSlot, isNaN(rawContainerId) ? undefined : rawContainerId, rawRetId);

    const item = resolveItemSynchronous(rawId, rawName, isHq);
    const lootCls = classifyFFXIVItem(item.name, item.category, item.itemLevel, item.equipLevel || 0, item.utility?.marketBoard?.isTradable, isHq, true, item.utility?.patchVersion, item.description);
    const isUniqueItem = isExplicitlyNonUniqueItem(item.name, item.id)
      ? false
      : Boolean(item.utility?.isUnique || lootCls.isUnique);
    const effectiveQty = isUniqueItem ? 1 : qty;

    setInventory((prev) => {
      const existingIndex = prev.findIndex(
        (s) => s.itemId === item.id && s.location === loc && s.isHQ === isHq
      );

      let nextList: InventorySlot[];
      if (existingIndex >= 0) {
        nextList = prev.map((slot, idx) => {
          if (idx === existingIndex) {
            const updatedQty = isUniqueItem ? 1 : slot.quantity + effectiveQty;
            return {
              ...slot,
              quantity: updatedQty,
              isNewInSession: true,
              newDetectedAt: Date.now(),
              lastUpdated: new Date().toISOString(),
            };
          }
          return slot;
        });
      } else {
        const newSlot: InventorySlot = {
          id: `live-slot-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          itemId: item.id,
          item,
          quantity: effectiveQty,
          isHQ: isHq,
          location: loc,
          isPinned: false,
          isNewInSession: true,
          newDetectedAt: Date.now(),
          lastUpdated: new Date().toISOString(),
        };
        nextList = [newSlot, ...prev];
      }

      if (activeCharKey) {
        const now = Date.now();
        const baselineSet = new Set([
          ...(existingBaseline?.baselinedContainers || []),
          ...Array.from(seenContainerBaselinesRef.current),
          loc,
        ]);
        const { globalTotals, containerTotals } = computeInventoryBaselineTotals(
          nextList,
          baselineSet
        );
        saveCharacterInventoryBaseline({
          characterKey: activeCharKey,
          baselinedContainers: Array.from(baselineSet),
          globalTotals,
          containerTotals,
          establishedAt: existingBaseline?.establishedAt || now,
          updatedAt: now,
        });
        saveInventoryOwnerKey(activeCharKey);
      }

      return nextList;
    });
    touchContainerTimestamps(['all', loc]);
    seenContainerBaselinesRef.current.add(loc);

    // Record in the 75-item Recently Looted ledger
    const singleLootContext = (payload.activeContext ?? payload.ActiveContext ?? null) as string | null;
    const sourceInfo = classifyLootAcquisitionSource(item, isHq, payload.source || payload.Source, {
      activeContext: singleLootContext,
    });
    const displayIlvl = shouldShowItemLevel(item.itemLevel, item.category, item.name, item.equipLevel, item.description)
      ? (item.itemLevel || 0)
      : 0;
    const lootEntry: RecentLootEntry = {
      id: `recent-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      itemId: item.id,
      name: item.name,
      icon: item.icon,
      quantity: effectiveQty,
      isHQ: isHq,
      itemLevel: displayIlvl,
      category: item.category,
      location: loc,
      sourceType: sourceInfo.sourceType,
      sourceDetail: sourceInfo.sourceDetail,
      estimatedGil:
        !item.utility?.isUntradable && item.utility?.marketBoard?.isTradable !== false && item.utility?.marketBoard?.isLiveUniversalis
          ? item.utility.marketBoard.marketEstimateGil
          : undefined,
      isLiveUniversalis: Boolean(
        !item.utility?.isUntradable &&
          item.utility?.marketBoard?.isTradable !== false &&
          item.utility?.marketBoard?.isLiveUniversalis &&
          (item.utility?.marketBoard?.marketEstimateGil || 0) > 0
      ),
      timestamp: new Date().toISOString(),
    };
    setRecentLootHistory(appendRecentLootEntries([lootEntry]));

    // Toasts & Logs
    triggerLootToast({
      type: 'loot',
      title: `+${effectiveQty} ${item.name}`,
      description: `Deposited into ${loc.replace('_', ' ').toUpperCase()}`,
      icon: item.icon,
      quantity: effectiveQty,
      isHQ: isHq,
    });

    addRelayLog({
      type: 'ITEM_LOOTED',
      summary: `Acquired +${effectiveQty}x ${item.name} (${isHq ? 'HQ' : 'NQ'}) into ${loc}`,
      status: 'success',
      details: { itemId: item.id, location: loc, qty: effectiveQty },
    });

    // Asynchronous background catalog enrichment for newly looted item
    if (item.id && (!item.name || item.name.startsWith('Item #'))) {
      fetchLiveItemData(item.id, rawName, character.datacenter).then((liveData) => {
        if (liveData && liveData.name) {
          setInventory((current) => {
            let changed = false;
            const next = current.map((s) => {
              if (s.itemId !== item.id) return s;
              const mergedItem = { ...s.item, ...liveData };
              const candidate: InventorySlot = { ...s, item: mergedItem };
              if (!haveSameSlotItemMeta(s, candidate)) {
                changed = true;
                return candidate;
              }
              return s;
            });
            return changed ? next : current;
          });
          setRecentLootHistory((prevLoot) => {
            const updatedLoot = prevLoot.map((entry) => {
              if (entry.itemId === item.id) {
                const enrichedItem = { ...item, ...liveData } as FFXIVItem;
                const keepContextExchange =
                  entry.sourceType === 'Vendor / Token Exchange' ||
                  Boolean(entry.sourceDetail?.startsWith('Exchanged using '));
                const nextSrc = keepContextExchange
                  ? { sourceType: entry.sourceType, sourceDetail: entry.sourceDetail }
                  : classifyLootAcquisitionSource(enrichedItem, entry.isHQ);
                const enrichedCls = classifyFFXIVItem(
                  enrichedItem.name,
                  enrichedItem.category,
                  enrichedItem.itemLevel,
                  enrichedItem.equipLevel || 0,
                  enrichedItem.utility?.marketBoard?.isTradable,
                  entry.isHQ,
                  true,
                  enrichedItem.utility?.patchVersion,
                  enrichedItem.description
                );
                const enrichedIsUnique = isExplicitlyNonUniqueItem(enrichedItem.name, enrichedItem.id)
                  ? false
                  : Boolean(enrichedItem.utility?.isUnique || enrichedCls.isUnique);
                const nextIlvl = shouldShowItemLevel(
                  enrichedItem.itemLevel,
                  enrichedItem.category,
                  enrichedItem.name,
                  enrichedItem.equipLevel,
                  enrichedItem.description
                )
                  ? (enrichedItem.itemLevel || 0)
                  : 0;
                return {
                  ...entry,
                  name: liveData.name || entry.name,
                  icon: liveData.icon || entry.icon,
                  quantity: enrichedIsUnique ? 1 : entry.quantity,
                  itemLevel: nextIlvl,
                  category: (liveData.category as any) || entry.category,
                  sourceType: nextSrc.sourceType,
                  sourceDetail: nextSrc.sourceDetail,
                  estimatedGil:
                    !liveData.utility?.isUntradable &&
                    liveData.utility?.marketBoard?.isTradable !== false &&
                    liveData.utility?.marketBoard?.isLiveUniversalis
                      ? liveData.utility.marketBoard.marketEstimateGil
                      : liveData.utility?.isUntradable || liveData.utility?.marketBoard?.isTradable === false
                        ? undefined
                        : entry.isLiveUniversalis
                          ? entry.estimatedGil
                          : undefined,
                  isLiveUniversalis: Boolean(
                    (!liveData.utility?.isUntradable &&
                      liveData.utility?.marketBoard?.isTradable !== false &&
                      liveData.utility?.marketBoard?.isLiveUniversalis &&
                      (liveData.utility?.marketBoard?.marketEstimateGil || 0) > 0) ||
                      (!(liveData.utility?.isUntradable || liveData.utility?.marketBoard?.isTradable === false) &&
                        entry.isLiveUniversalis &&
                        (entry.estimatedGil || 0) > 0)
                  ),
                };
              }
              return entry;
            });
            saveRecentLootHistory(updatedLoot);
            return updatedLoot;
          });
        }
      });
    }
  };

  const handleLiveConsumeAction = (payload: InGameItemPayload | any) => {
    if (!payload) return;
    const rawId = Number(payload.itemId ?? payload.ItemId ?? payload.id ?? payload.Id ?? payload.item?.id ?? payload.Item?.Id) || 1;
    const qty = Number(payload.quantity ?? payload.Quantity ?? payload.qty ?? payload.Qty ?? payload.count ?? payload.Count) || 1;
    const isHq = Boolean(payload.isHQ ?? payload.IsHQ ?? payload.ishq ?? payload.is_hq);
    const rawName = payload.itemName ?? payload.ItemName ?? payload.name ?? payload.Name ?? payload.item?.name;
    const rawContainerId = Number(payload.containerId ?? payload.ContainerId ?? payload.container_id ?? payload.inventoryType ?? payload.InventoryType);
    const rawLoc = payload.bag ?? payload.Bag ?? payload.bagNumber ?? payload.BagNumber ?? payload.page ?? payload.Page ?? payload.tab ?? payload.Tab ?? payload.location ?? payload.Location ?? payload.loc ?? payload.Loc ?? payload.container ?? payload.Container ?? (isNaN(rawContainerId) ? undefined : rawContainerId) ?? 'inventory_1';
    const rawSlot = payload.slot ?? payload.Slot ?? payload.slotIndex ?? payload.SlotIndex ?? payload.index ?? payload.Index;
    const rawRetId = payload.retainerId ?? payload.RetainerId ?? payload.retainer_id ?? payload.retainerIndex ?? payload.RetainerIndex;
    const loc = parseStorageLocation(rawLoc, rawSlot, isNaN(rawContainerId) ? undefined : rawContainerId, rawRetId);

    const item = resolveItemSynchronous(rawId, rawName, isHq);

    setInventory((prev) => {
      return prev
        .map((slot) => {
          if (slot.itemId === rawId && slot.location === loc) {
            const newQty = slot.quantity - qty;
            return {
              ...slot,
              quantity: Math.max(0, newQty),
              lastUpdated: new Date().toISOString(),
            };
          }
          return slot;
        })
        .filter((slot) => slot.quantity > 0);
    });
    touchContainerTimestamps(['all', loc]);

    triggerLootToast({
      type: 'used',
      title: `-${qty} ${item.name}`,
      description: `Consumed / removed from ${loc.replace('_', ' ')}`,
      icon: item.icon,
      quantity: qty,
    });

    addRelayLog({
      type: 'ITEM_USED',
      summary: `Used / Discarded -${qty}x ${item.name} from ${loc}`,
      status: 'warning',
      details: { itemId: item.id, location: loc, qty },
    });
  };

  const handleLiveMoveAction = (payload: InGameItemPayload | any) => {
    if (!payload) return;
    const rawId = Number(payload.itemId ?? payload.ItemId ?? payload.id ?? payload.Id ?? payload.item?.id ?? payload.Item?.Id) || 1;
    const qty = Number(payload.quantity ?? payload.Quantity ?? payload.qty ?? payload.Qty ?? payload.count ?? payload.Count) || 1;
    const isHq = Boolean(payload.isHQ ?? payload.IsHQ ?? payload.ishq ?? payload.is_hq);
    const rawName = payload.itemName ?? payload.ItemName ?? payload.name ?? payload.Name ?? payload.item?.name;
    const rawSrcContainerId = Number(payload.sourceContainerId ?? payload.sourceContainer ?? payload.containerId ?? payload.ContainerId);
    const rawDstContainerId = Number(payload.destinationContainerId ?? payload.destinationContainer ?? payload.targetContainerId ?? payload.TargetContainerId);
    const rawSrcRetId = payload.sourceRetainerId ?? payload.SourceRetainerId ?? payload.retainerId ?? payload.RetainerId ?? payload.retainer_id;
    const rawDstRetId = payload.destinationRetainerId ?? payload.DestinationRetainerId ?? payload.targetRetainerId ?? payload.TargetRetainerId ?? payload.retainerId ?? payload.RetainerId ?? payload.retainer_id;
    const srcLoc = parseStorageLocation(payload.sourceLocation ?? payload.location ?? payload.Location ?? 'inventory_1', payload.slot ?? payload.Slot, isNaN(rawSrcContainerId) ? undefined : rawSrcContainerId, rawSrcRetId);
    const dstLoc = parseStorageLocation(payload.destinationLocation ?? payload.DestinationLocation ?? payload.targetLocation ?? payload.TargetLocation ?? 'retainer_1', payload.destinationSlot ?? payload.DestinationSlot, isNaN(rawDstContainerId) ? undefined : rawDstContainerId, rawDstRetId);
    const item = resolveItemSynchronous(rawId, rawName, isHq);

    setInventory((prev) => {
      // Find source slot
      const srcSlot = prev.find((s) => s.itemId === rawId && s.location === srcLoc);
      if (!srcSlot) return prev;

      const moveCount = Math.min(srcSlot.quantity, qty);
      const remainingSrc = srcSlot.quantity - moveCount;

      let nextInventory = prev.map((s) => {
        if (s.id === srcSlot.id) {
          return { ...s, quantity: remainingSrc, lastUpdated: new Date().toISOString() };
        }
        return s;
      }).filter((s) => s.quantity > 0);

      // Check destination slot
      const existingDst = nextInventory.find((s) => s.itemId === rawId && s.location === dstLoc);
      if (existingDst) {
        nextInventory = nextInventory.map((s) => {
          if (s.id === existingDst.id) {
            return { ...s, quantity: s.quantity + moveCount, lastUpdated: new Date().toISOString() };
          }
          return s;
        });
      } else {
        const newSlot: InventorySlot = {
          id: `slot-move-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          itemId: item.id,
          item,
          quantity: moveCount,
          isHQ: srcSlot.isHQ,
          location: dstLoc,
          purposeNote: srcSlot.purposeNote,
          isPinned: srcSlot.isPinned,
          lastUpdated: new Date().toISOString(),
        };
        nextInventory = [newSlot, ...nextInventory];
      }

      return nextInventory;
    });
    touchContainerTimestamps(['all', srcLoc, dstLoc]);

    triggerLootToast({
      type: 'moved',
      title: `Moved ${qty}x ${item.name}`,
      description: `${srcLoc.replace('_', ' ')} → ${dstLoc.replace('_', ' ')}`,
      icon: item.icon,
      quantity: qty,
    });

    addRelayLog({
      type: 'ITEM_MOVED',
      summary: `Transferred ${qty}x ${item.name} from ${srcLoc} to ${dstLoc}`,
      status: 'info',
      details: { itemId: item.id, from: srcLoc, to: dstLoc },
    });
  };

  const LAST_SNAPSHOT_TS_KEY = 'ffxiv_last_snapshot_ts_v1_3';
  const lastAppliedSnapshotTimeRef = useRef<number>((() => {
    try {
      const saved = safeGetItem('ffxiv_last_snapshot_ts_v1_3');
      const parsed = saved ? Number(saved) : 0;
      return !isNaN(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  })());
  const lastInGameActivityTimeRef = useRef<number>(0);
  const lastSyncToastTimeRef = useRef<number>(0);
  const seenEventIdsRef = useRef<Set<string>>(new Set());
  const hasLoadedInitialInventoryRef = useRef<boolean>(inventory.length > 0);
  const activeSyncCharacterKeyRef = useRef<string>(
    buildInventoryBaselineCharacterKey({
      characterId: character.id,
      name: character.name,
      world: character.server,
    })
  );
  const inventoryRef = useRef<InventorySlot[]>(inventory);
  inventoryRef.current = inventory;
  const characterRef = useRef<LodestoneCharacter>(character);
  characterRef.current = character;
  const lastAppliedPayloadFingerprintRef = useRef<string>('');

  const applyFullInventorySnapshot = (
    payloadData: any,
    sourceLabel: string = 'Live In-Game Sync',
    options?: { replaceAlwaysLoaded?: boolean }
  ) => {
    if (!payloadData) return false;
    const pktTypeUpper = String(payloadData.type || payloadData.Type || '').toUpperCase();
    const replaceAlwaysLoaded =
      options?.replaceAlwaysLoaded ??
      (pktTypeUpper === 'FULL_SYNC' ||
        pktTypeUpper === 'INVENTORY_SNAPSHOT' ||
        pktTypeUpper === 'RECENT_SNAPSHOT' ||
        !pktTypeUpper);

    const rawPluginVer = String(payloadData.pluginVersion || payloadData.PluginVersion || '').trim();
    if (rawPluginVer) {
      setConnectedPluginVersion((prev) => (prev === rawPluginVer ? prev : rawPluginVer));
    }
    const currencySpendInfo = applyIncomingCurrencySnapshot(payloadData);
    const incomingActiveContext = (
      payloadData.activeContext ??
      payloadData.ActiveContext ??
      payloadData.data?.activeContext ??
      null
    ) as string | null;
    applyIncomingUnlockSnapshot(payloadData);
    const packetTime = Math.max(Number(payloadData.timestamp || 0), Number(payloadData.receivedAt || 0));
    const isLiveSource =
      sourceLabel.includes('Live Bridge') ||
      sourceLabel.includes('Live Loot') ||
      sourceLabel.includes('Live Item');
    const isFreshLivePacket = isLiveSource || (packetTime > 0 && Date.now() - packetTime < 15000);

    const rawIncomingLevel = Number(
      payloadData.level ??
      payloadData.Level ??
      payloadData.jobLevel ??
      payloadData.JobLevel ??
      payloadData.activeJob?.level ??
      0
    );
    const jobLvl = Number.isFinite(rawIncomingLevel) && rawIncomingLevel > 0 ? Math.floor(rawIncomingLevel) : 0;
    const currentKnownLevel = Number(characterRef.current?.activeJob?.level) || 0;
    const needsCharacterLevelHydration = jobLvl > 0 && currentKnownLevel <= 0;

    const payloadFingerprint = computeSnapshotPayloadFingerprint(payloadData);
    if (
      hasLoadedInitialInventoryRef.current &&
      !needsCharacterLevelHydration &&
      payloadFingerprint &&
      lastAppliedPayloadFingerprintRef.current === payloadFingerprint
    ) {
      if (packetTime > 0) {
        lastAppliedSnapshotTimeRef.current = Math.max(lastAppliedSnapshotTimeRef.current, packetTime);
        safeSetItem(LAST_SNAPSHOT_TS_KEY, String(lastAppliedSnapshotTimeRef.current));
      }
      if (isFreshLivePacket) {
        lastInGameActivityTimeRef.current = Date.now();
        updateConnectionTelemetry('in_game_active', true);
      } else if (lastInGameActivityTimeRef.current === 0 || Date.now() - lastInGameActivityTimeRef.current >= 15000) {
        updateConnectionTelemetry('waiting_for_game', false);
      }
      return true;
    }

    const items = extractAllInventoryItems(payloadData);
      
    if (!Array.isArray(items) || (items.length === 0 && !replaceAlwaysLoaded)) return false;

    const charName = payloadData.character || payloadData.Character || payloadData.player || payloadData.Player || payloadData.playerName || payloadData.PlayerName;
    const worldName = payloadData.world || payloadData.World || payloadData.server || payloadData.Server || payloadData.worldName || payloadData.WorldName;
    const dcName = payloadData.datacenter || payloadData.Datacenter || payloadData.dc || payloadData.DC;
    const titleName = payloadData.title || payloadData.Title || payloadData.titleName;
    const rawIncomingActiveTitleId =
      payloadData.activeTitleId ?? payloadData.ActiveTitleId ?? payloadData.data?.activeTitleId;
    const incomingActiveTitleId =
      rawIncomingActiveTitleId !== undefined &&
      rawIncomingActiveTitleId !== null &&
      Number.isFinite(Number(rawIncomingActiveTitleId)) &&
      Number(rawIncomingActiveTitleId) >= 0
        ? Math.floor(Number(rawIncomingActiveTitleId))
        : undefined;
    const fcName = payloadData.freeCompany || payloadData.FreeCompany || payloadData.fc || payloadData.guild;
    const companyTag = payloadData.companyTag || payloadData.CompanyTag || payloadData.freeCompanyTag;
    const jobName = payloadData.job || payloadData.Job || payloadData.jobName;
    const rawEquippedList = payloadData.equipped || payloadData.Equipped || payloadData.equippedGear || payloadData.EquippedGear || payloadData.equipment;
    const statsData = payloadData.stats || (payloadData.hp ? { hp: payloadData.hp, mp: payloadData.mp } : undefined);

    const rawIncomingCharId =
      payloadData.characterId ??
      payloadData.CharacterId ??
      payloadData.contentId ??
      payloadData.ContentId ??
      payloadData.character?.id ??
      payloadData.Character?.id;
    const normalizedIncomingName =
      typeof charName === 'string' && charName.trim() && charName.trim() !== 'Warrior of Light'
        ? charName.trim()
        : '';
    const normalizedIncomingWorld =
      typeof worldName === 'string' && worldName.trim() && worldName.trim() !== 'Eorzea'
        ? worldName.trim()
        : '';
    const currentKnownName = (characterRef.current?.name || '').trim();
    const currentKnownWorld = (characterRef.current?.server || '').trim();
    const effectiveWorldForBaseline =
      normalizedIncomingWorld ||
      (!normalizedIncomingName || (currentKnownName && normalizedIncomingName.toLowerCase() === currentKnownName.toLowerCase())
        ? currentKnownWorld
        : '');
    const incomingCharKey = buildInventoryBaselineCharacterKey({
      characterId: rawIncomingCharId,
      name: normalizedIncomingName || (currentKnownName !== 'Warrior of Light' ? currentKnownName : ''),
      world: effectiveWorldForBaseline,
    });
    const prevCharKey = activeSyncCharacterKeyRef.current;
    const isCharacterSwitch = Boolean(
      incomingCharKey &&
      prevCharKey &&
      !areInventoryBaselineKeysCompatible(incomingCharKey, prevCharKey)
    );
    if (incomingCharKey) {
      activeSyncCharacterKeyRef.current = incomingCharKey;
    }
    if (isCharacterSwitch) {
      seenContainerBaselinesRef.current.clear();
      hasLoadedInitialInventoryRef.current = false;
      hasReceivedRelaySyncInSessionRef.current = false;
    }

    // Persist any custom retainer names dictionary sent directly by the Dalamud plugin
    const incomingRetainerNames = payloadData.retainerNames || payloadData.RetainerNames;
    let activeRetainerNames = loadRetainerNames();
    const incomingRetainerJobs = payloadData.retainerJobs || payloadData.RetainerJobs;
    const activeRetainerJobs: Record<string, string> = {};
    if (incomingRetainerJobs && typeof incomingRetainerJobs === 'object') {
      Object.entries(incomingRetainerJobs).forEach(([k, v]) => {
        if (typeof v === 'string') {
          const trimmed = v.trim();
          if (trimmed && !trimmed.includes('Span<') && !trimmed.startsWith('System.')) {
            activeRetainerJobs[k] = trimmed;
          }
        }
      });
    }
    const demoScionNames = new Set(["y'shtola", 'urianger', 'tataru']);
    if (incomingRetainerNames && typeof incomingRetainerNames === 'object') {
      const validIncoming: Record<string, string> = {};
      Object.entries(incomingRetainerNames).forEach(([k, v]) => {
        if (typeof v === 'string') {
          const trimmed = v.trim();
          if (
            trimmed &&
            !trimmed.includes('Span<') &&
            !trimmed.startsWith('System.') &&
            !demoScionNames.has(trimmed.toLowerCase())
          ) {
            validIncoming[k] = trimmed;
          }
        }
      });
      if (Object.keys(validIncoming).length > 0) {
        activeRetainerNames = { ...activeRetainerNames, ...validIncoming };
        saveRetainerNames(activeRetainerNames);
      }
    }

    // Support all casing (camelCase, PascalCase, or snake_case) and filter phantom slots
    const validItems = items.filter((it: any) => {
      if (!it) return false;
      const rawId = Number(it.itemId ?? it.ItemId ?? it.item_id ?? it.id ?? it.Id ?? it.item?.id ?? it.Item?.Id);
      const qty = Number(it.quantity ?? it.Quantity ?? it.qty ?? it.Qty ?? it.count ?? it.Count ?? 1);
      return !isNaN(rawId) && rawId > 0 && rawId < 2000000 && !isNaN(qty) && qty > 0 && qty <= 9999;
    });

    if (validItems.length === 0 && !replaceAlwaysLoaded) return false;

    const retainerSlotMeta = new Map<StorageLocation, RetainerSlotStats>();

    const retainerNameToLoc = new Map<string, StorageLocation>();
    Object.entries(activeRetainerNames).forEach(([k, v]) => {
      if (k.startsWith('retainer_') && typeof v === 'string' && v.trim()) {
        retainerNameToLoc.set(v.trim().toLowerCase(), k as StorageLocation);
      }
    });

    const retainerIdToLoc = new Map<string, StorageLocation>();
    const claimedRetainerSlots = new Set<number>();
    for (let rIdx = 1; rIdx <= 10; rIdx++) {
      if (activeRetainerNames[`retainer_${rIdx}`]) {
        claimedRetainerSlots.add(rIdx);
      }
    }
    const rawRetainersCollection = payloadData.retainers || payloadData.Retainers;
    if (Array.isArray(rawRetainersCollection)) {
      rawRetainersCollection.forEach((ret: any, idx: number) => {
        if (!ret || typeof ret !== 'object' || idx >= 10) return;
        const locKey = `retainer_${idx + 1}` as StorageLocation;
        claimedRetainerSlots.add(idx + 1);
        const rId = ret.retainerId ?? ret.RetainerId ?? ret.retainer_id ?? ret.id ?? ret.Id;
        if (rId !== undefined && rId !== null && String(rId).trim() && String(rId).trim() !== '0') {
          retainerIdToLoc.set(String(rId).trim().toLowerCase(), locKey);
        }
        const rName = typeof (ret.name ?? ret.Name ?? ret.retainerName ?? ret.RetainerName) === 'string'
          ? String(ret.name ?? ret.Name ?? ret.retainerName ?? ret.RetainerName).trim()
          : '';
        if (rName && !demoScionNames.has(rName.toLowerCase()) && !retainerNameToLoc.has(rName.toLowerCase())) {
          retainerNameToLoc.set(rName.toLowerCase(), locKey);
        }
      });
    } else if (rawRetainersCollection && typeof rawRetainersCollection === 'object') {
      Object.entries(rawRetainersCollection).forEach(([key, ret]: [string, any], idx: number) => {
        if (idx >= 10) return;
        const explicitKeyMatch = key.trim().toLowerCase().match(/^retainer[\s_-]*([1-9]|10)$/);
        const retNum = explicitKeyMatch ? Number(explicitKeyMatch[1]) : idx + 1;
        const locKey = `retainer_${retNum}` as StorageLocation;
        claimedRetainerSlots.add(retNum);
        const rId = ret && typeof ret === 'object' ? (ret.retainerId ?? ret.RetainerId ?? ret.retainer_id ?? ret.id ?? ret.Id) : undefined;
        if (rId !== undefined && rId !== null && String(rId).trim() && String(rId).trim() !== '0') {
          retainerIdToLoc.set(String(rId).trim().toLowerCase(), locKey);
        }
        const rawCandidateName =
          ret && typeof ret === 'object' && typeof (ret.name ?? ret.Name ?? ret.retainerName ?? ret.RetainerName) === 'string'
            ? String(ret.name ?? ret.Name ?? ret.retainerName ?? ret.RetainerName).trim()
            : (!explicitKeyMatch ? key.trim() : '');
        if (rawCandidateName && !demoScionNames.has(rawCandidateName.toLowerCase()) && !retainerNameToLoc.has(rawCandidateName.toLowerCase())) {
          retainerNameToLoc.set(rawCandidateName.toLowerCase(), locKey);
        }
      });
    }
    const allocateNextRetainerLoc = (): StorageLocation => {
      for (let i = 1; i <= 10; i++) {
        if (!claimedRetainerSlots.has(i)) {
          claimedRetainerSlots.add(i);
          return `retainer_${i}` as StorageLocation;
        }
      }
      return 'retainer_1';
    };

    const isRetainerVisualSorted = payloadData.retainerSortMode === 'visual_odr';

    const preParsed = validItems.map((it: any) => {
      const rawCidVal = it.containerId ?? it.ContainerId ?? it.container_id ?? it.inventoryType ?? it.InventoryType;
      const rawContainerId = rawCidVal !== undefined && rawCidVal !== null && rawCidVal !== '' ? Number(rawCidVal) : NaN;
      const rawLoc = it.location ?? it.Location ?? it.loc ?? it.Loc ?? it.bag ?? it.Bag ?? it.bagNumber ?? it.BagNumber ?? it.page ?? it.Page ?? it.tab ?? it.Tab ?? it.container ?? it.Container ?? (isNaN(rawContainerId) ? undefined : rawContainerId) ?? 'inventory_1';
      const rawSlot = it.slot ?? it.Slot ?? it.slotIndex ?? it.SlotIndex ?? it.index ?? it.Index;
      const slotNum = typeof rawSlot === 'number' ? rawSlot : (rawSlot !== undefined && rawSlot !== null && rawSlot !== '' && !isNaN(parseInt(String(rawSlot), 10))) ? parseInt(String(rawSlot), 10) : undefined;
      const rawPage = it.page ?? it.Page;
      const pageNum = typeof rawPage === 'number' ? rawPage : (rawPage !== undefined && rawPage !== null && rawPage !== '' && !isNaN(parseInt(String(rawPage), 10))) ? parseInt(String(rawPage), 10) : undefined;
      const rawRetainerId = it.retainerId ?? it.RetainerId ?? it.retainer_id ?? it.retainerIndex ?? it.RetainerIndex;
      let loc = parseStorageLocation(rawLoc, slotNum, isNaN(rawContainerId) ? undefined : rawContainerId, rawRetainerId);
      const itemRetName = typeof (it.retainerName ?? it.RetainerName) === 'string' ? String(it.retainerName ?? it.RetainerName).trim() : '';

      // Group items under their parent retainerId or retainerName across all 7 pages (10000..10006),
      // while keeping 'retainer_equipped' intact with a resolved retainerId
      const explicitRetFromMap = resolveExplicitRetainerRef(rawRetainerId, retainerIdToLoc);
      let resolvedRetainerId: string | undefined = explicitRetFromMap;
      if (loc === 'retainer_equipped') {
        if (itemRetName && retainerNameToLoc.has(itemRetName.toLowerCase())) {
          resolvedRetainerId = retainerNameToLoc.get(itemRetName.toLowerCase())!;
        } else if (!resolvedRetainerId && rawRetainerId !== undefined && rawRetainerId !== null && String(rawRetainerId).trim() && String(rawRetainerId).trim() !== '0') {
          const retIdKey = String(rawRetainerId).trim().toLowerCase();
          const directMatch = retIdKey.match(/^retainer[\s_-]*([1-9]|10)$/);
          if (directMatch) resolvedRetainerId = `retainer_${directMatch[1]}`;
          else if (/^(?:[1-9]|10)$/.test(retIdKey)) resolvedRetainerId = `retainer_${retIdKey}`;
        }
      } else if (itemRetName && retainerNameToLoc.has(itemRetName.toLowerCase())) {
        loc = retainerNameToLoc.get(itemRetName.toLowerCase())!;
      } else if (explicitRetFromMap) {
        loc = explicitRetFromMap;
      } else if (loc.startsWith('retainer_') && rawRetainerId !== undefined && rawRetainerId !== null && String(rawRetainerId).trim() && String(rawRetainerId).trim() !== '0') {
        const retIdKey = String(rawRetainerId).trim().toLowerCase();
        const isPageOnlyLoc =
          getRetainerPageInfo(isNaN(rawContainerId) ? undefined : rawContainerId, rawLoc) !== null &&
          !/^retainer[\s_-]*([1-9]|10)$/i.test(String(rawLoc ?? '').trim());
        const assignedLoc = isPageOnlyLoc ? allocateNextRetainerLoc() : loc;
        const retNumMatch = assignedLoc.match(/^retainer_(\d+)$/);
        if (retNumMatch) claimedRetainerSlots.add(Number(retNumMatch[1]));
        retainerIdToLoc.set(retIdKey, assignedLoc);
        loc = assignedLoc;
      }

      if (loc.startsWith('retainer_') && loc !== 'retainer_equipped') {
        if (!retainerSlotMeta.has(loc)) {
          retainerSlotMeta.set(loc, {
            minSlot: Infinity,
            maxSlot: -Infinity,
            hasZeroSlot: false,
            pages: new Set<number>(),
            rawSlots: new Set<number>(),
            hasDuplicateRawSlot: false,
            minExplicitPage: Infinity,
            hasExplicitPageZero: false,
          });
        }
        const meta = retainerSlotMeta.get(loc)!;
        if (slotNum !== undefined && !isNaN(slotNum)) {
          if (slotNum === 0) meta.hasZeroSlot = true;
          if (slotNum < meta.minSlot) meta.minSlot = slotNum;
          if (slotNum > meta.maxSlot) meta.maxSlot = slotNum;
          if (meta.rawSlots.has(slotNum)) meta.hasDuplicateRawSlot = true;
          meta.rawSlots.add(slotNum);
        }
        const pageInfo = getRetainerPageInfo(isNaN(rawContainerId) ? undefined : rawContainerId, rawLoc);
        if (pageInfo) {
          meta.pages.add(pageInfo.pageIndex);
        }
        if (pageNum !== undefined && !isNaN(pageNum)) {
          if (pageNum === 0) meta.hasExplicitPageZero = true;
          if (pageNum < meta.minExplicitPage) meta.minExplicitPage = pageNum;
        }
      }

      return { it, rawContainerId, rawLoc, slotNum, pageNum, loc, resolvedRetainerId };
    });

    const rawFormatted: InventorySlot[] = preParsed.map(({ it, rawContainerId, rawLoc, slotNum, pageNum, loc, resolvedRetainerId }, idx: number) => {
      const rawId = Number(it.itemId ?? it.ItemId ?? it.item_id ?? it.id ?? it.Id ?? it.item?.id ?? it.Item?.Id) || 1;
      const isHQ = Boolean(it.isHQ ?? it.IsHQ ?? it.ishq ?? it.is_hq) || rawId > 1000000;
      const itemId = rawId > 1000000 ? rawId % 1000000 : rawId;

      // Normalize slot index within bags (0..34) and across all 7 retainer pages (10000..10006 -> 0..174)
      let normalizedSlot = slotNum;
      if (normalizedSlot !== undefined && !isNaN(normalizedSlot)) {
        if (loc === 'inventory_2' && normalizedSlot >= 35 && normalizedSlot < 70) {
          normalizedSlot = normalizedSlot - 35;
        } else if (loc === 'inventory_3' && normalizedSlot >= 70 && normalizedSlot < 105) {
          normalizedSlot = normalizedSlot - 70;
        } else if (loc === 'inventory_4' && normalizedSlot >= 105 && normalizedSlot < 140) {
          normalizedSlot = normalizedSlot - 105;
        } else if (loc.startsWith('retainer_') && loc !== 'retainer_equipped') {
          const meta = retainerSlotMeta.get(loc);
          const pageInfo = getRetainerPageInfo(isNaN(rawContainerId) ? undefined : rawContainerId, rawLoc);
          normalizedSlot = normalizeRetainerSlotIndex(
            normalizedSlot,
            pageInfo,
            pageNum,
            meta,
            isRetainerVisualSorted
          );
        }
      }

      const rawName = it.itemName ?? it.ItemName ?? it.name ?? it.Name ?? it.item?.name;
      const rawIcon = it.icon ?? it.Icon ?? it.item?.icon;
      const rawIlvl = Number(it.itemLevel ?? it.ItemLevel ?? it.ilvl ?? it.Ilvl ?? it.item?.itemLevel) || undefined;
      const rawUiCategory = it.uiCategory ?? it.UiCategory ?? it.item?.uiCategory;
      const rawCategory = rawUiCategory ?? it.category ?? it.Category ?? it.item?.category;
      const resolvedBaseObj = resolveItemSynchronous(itemId, rawName, isHQ, rawIcon, rawIlvl, rawCategory);
      const itemObj = rawUiCategory ? { ...resolvedBaseObj, uiCategory: rawUiCategory } : resolvedBaseObj;
      const snapCls = classifyFFXIVItem(itemObj.name, itemObj.category, itemObj.itemLevel, itemObj.equipLevel || 0, itemObj.utility?.marketBoard?.isTradable, isHQ, true, itemObj.utility?.patchVersion, itemObj.description);
      const isUniqueSnapItem = isExplicitlyNonUniqueItem(itemObj.name, itemObj.id)
        ? false
        : Boolean(itemObj.utility?.isUnique || snapCls.isUnique);
      const qty = isUniqueSnapItem
        ? 1
        : Math.min(9999, Math.max(1, Number(it.quantity ?? it.Quantity ?? it.qty ?? it.Qty ?? it.count ?? it.Count) || 1));
      const resolvedRetainerName =
        it.retainerName ||
        it.RetainerName ||
        (loc === 'retainer_equipped' && resolvedRetainerId
          ? activeRetainerNames[resolvedRetainerId]
          : loc.startsWith('retainer_')
            ? activeRetainerNames[loc]
            : undefined);
      const resolvedContainerLabel =
        String(it.containerLabel || it.ContainerLabel || '')
          .replace(/\s*\(Equipped\)\s*$/i, '')
          .trim() ||
        (loc === 'retainer_equipped' && resolvedRetainerName ? resolvedRetainerName : undefined);
      const rawMateriaSlotCount =
        typeof it.materiaSlotCount === 'number'
          ? it.materiaSlotCount
          : typeof it.materiaSlots === 'number'
          ? it.materiaSlots
          : typeof itemObj.actualStats?.materiaSlots === 'number'
          ? itemObj.actualStats.materiaSlots
          : undefined;
      const rawCanPentameld =
        typeof it.canPentameld === 'boolean'
          ? it.canPentameld
          : typeof itemObj.actualStats?.canPentameld === 'boolean'
          ? itemObj.actualStats.canPentameld
          : undefined;
      const rawMeldedMateria = Array.isArray(it.materia)
        ? it.materia
        : Array.isArray(it.meldedMateria)
        ? it.meldedMateria
        : undefined;
      const rawEquipSlotCat =
        typeof it.equipSlotCategory === 'number'
          ? it.equipSlotCategory
          : typeof it.EquipSlotCategory === 'number'
          ? it.EquipSlotCategory
          : typeof itemObj.equipSlotCategory === 'number'
          ? itemObj.equipSlotCategory
          : undefined;
      const itemWithEquipCat =
        typeof rawEquipSlotCat === 'number' && typeof itemObj.equipSlotCategory !== 'number'
          ? { ...itemObj, equipSlotCategory: rawEquipSlotCat }
          : itemObj;
      const enrichedItemObj =
        typeof rawMateriaSlotCount === 'number' && typeof itemWithEquipCat.actualStats?.materiaSlots !== 'number'
          ? {
              ...itemWithEquipCat,
              actualStats: {
                ...(itemWithEquipCat.actualStats || {}),
                materiaSlots: rawMateriaSlotCount,
                ...(typeof rawCanPentameld === 'boolean' ? { canPentameld: rawCanPentameld } : {}),
              },
            }
          : itemWithEquipCat;

      const resolvedRetainerJobRaw =
        it.retainerJob ||
        it.RetainerJob ||
        (loc === 'retainer_equipped' && resolvedRetainerId ? activeRetainerJobs[resolvedRetainerId] : undefined) ||
        (loc.startsWith('retainer_') && loc !== 'retainer_equipped' ? activeRetainerJobs[loc] : undefined);
      const resolvedRetainerJob =
        typeof resolvedRetainerJobRaw === 'string' && resolvedRetainerJobRaw.trim()
          ? resolvedRetainerJobRaw.trim()
          : undefined;

      const rawSpiritbond =
        typeof it.spiritbond === 'number'
          ? it.spiritbond
          : typeof it.Spiritbond === 'number'
          ? it.Spiritbond
          : undefined;

      return {
        id:
          loc === 'retainer_equipped'
            ? `cloud-sync-${loc}-${resolvedRetainerId || resolvedRetainerName || 'ret'}-${itemId}-${isHQ ? 'hq' : 'nq'}-${normalizedSlot ?? idx}`
            : `cloud-sync-${loc}-${itemId}-${isHQ ? 'hq' : 'nq'}-${normalizedSlot ?? idx}`,
        itemId: itemId,
        item: enrichedItemObj,
        quantity: qty,
        location: loc,
        slotIndex: normalizedSlot,
        armorySlot: it.armorySlot || it.ArmorySlot || it.compartment || it.Compartment,
        retainerId: resolvedRetainerId,
        retainerName: resolvedRetainerName,
        ...(resolvedRetainerJob ? { retainerJob: resolvedRetainerJob } : {}),
        containerLabel: resolvedContainerLabel,
        isHQ: isHQ,
        ...(typeof rawMateriaSlotCount === 'number' ? { materiaSlots: rawMateriaSlotCount } : {}),
        ...(typeof rawCanPentameld === 'boolean' ? { canPentameld: rawCanPentameld } : {}),
        ...(rawMeldedMateria && rawMeldedMateria.length > 0 ? { meldedMateria: rawMeldedMateria } : {}),
        ...(typeof rawSpiritbond === 'number' && rawSpiritbond > 0 ? { spiritbond: rawSpiritbond } : {}),
        lastUpdated: new Date().toISOString(),
      };
    })
    // Filter out player equipped items from general inventory (kept strictly in equippedGear), while preserving retainer_equipped
    .filter((slot) => slot.location !== 'equipped');

    const sortModes = {
      isBagVisualSorted: payloadData.bagSortMode === 'visual_odr',
      isSaddleBagVisualSorted: payloadData.saddleBagSortMode === 'visual_odr',
      isRetainerVisualSorted: payloadData.retainerSortMode === 'visual_odr',
      isArmoryVisualSorted: payloadData.armorySortMode === 'visual_odr',
    };

    // Track all locations present in the raw payload (even if a retainer was stripped as a phantom slab dump)
    const rawIncomingLocations = new Set(rawFormatted.map((it) => it.location));
    const formatted = sanitizeInventorySlots(rawFormatted, activeRetainerNames, sortModes);

    const incomingLocations = new Set([
      ...Array.from(rawIncomingLocations),
      ...formatted.map((it) => it.location),
    ]);

    const snapshotTimeMs = Number(payloadData.timestamp || payloadData.receivedAt || Date.now());
    const snapshotIso = !isNaN(snapshotTimeMs) && snapshotTimeMs > 0
      ? new Date(snapshotTimeMs).toISOString()
      : new Date().toISOString();

    const getBaselineKey = getInventorySlotBaselineContainerKey;

    const allSnapshotContainers = Array.from(
      new Set([
        ...Array.from(incomingLocations).filter((l) => l !== 'retainer_equipped'),
        ...formatted.map((s) => getBaselineKey(s)),
      ])
    );

    const persistedOwnerKey = loadInventoryOwnerKey();
    const persistedBaseline = incomingCharKey
      ? loadCharacterInventoryBaseline(incomingCharKey)
      : null;
    const isOwnerMismatch = Boolean(
      incomingCharKey &&
      persistedOwnerKey &&
      !areInventoryBaselineKeysCompatible(persistedOwnerKey, incomingCharKey)
    );

    const prevSnapshotList = isCharacterSwitch || isOwnerMismatch ? [] : inventoryRef.current;
    const hasPriorBaselineForCharacter = Boolean(
      persistedBaseline && persistedBaseline.baselinedContainers.length > 0
    );
    const isInitialSessionSync =
      !incomingCharKey ||
      !hasPriorBaselineForCharacter ||
      !hasLoadedInitialInventoryRef.current ||
      !hasReceivedRelaySyncInSessionRef.current ||
      isCharacterSwitch ||
      isOwnerMismatch ||
      prevSnapshotList.length === 0;
    const shouldClearPreviousNewFlags =
      !incomingCharKey ||
      !hasPriorBaselineForCharacter ||
      isCharacterSwitch ||
      isOwnerMismatch ||
      prevSnapshotList.length === 0;

    const previouslyBaselined = shouldClearPreviousNewFlags
      ? new Set<string>()
      : new Set<string>([
          ...(persistedBaseline?.baselinedContainers || []),
          ...Array.from(seenContainerBaselinesRef.current),
        ]);
    allSnapshotContainers.forEach((locKey) => seenContainerBaselinesRef.current.add(locKey));

    const nowMs = Date.now();
    // Preserve active "New!" flags (up to 60 minutes), pins, notes, and already-resolved rich metadata
    const prevNewSlotTimestamps = new Map<string, number>();
    const prevSlotByKey = new Map<string, InventorySlot>();
    const prevContainerTotals = new Map<string, number>();
    const prevContainerItemCounts = new Map<string, number>();
    const prevGlobalTotals = new Map<string, number>();

    prevSnapshotList.forEach((s) => {
      const slotKey =
        s.location === 'retainer_equipped'
          ? `${s.location}:${s.retainerId || s.retainerName || ''}:${s.itemId}:${s.isHQ ? '1' : '0'}:${s.slotIndex ?? ''}`
          : `${s.location}:${s.itemId}:${s.isHQ ? '1' : '0'}:${s.slotIndex ?? ''}`;
      prevSlotByKey.set(slotKey, s);
      if (!shouldClearPreviousNewFlags && isNewLootActive(s, nowMs)) {
        prevNewSlotTimestamps.set(slotKey, s.newDetectedAt || nowMs);
      }
      const baselineKey = getBaselineKey(s);
      prevContainerItemCounts.set(baselineKey, (prevContainerItemCounts.get(baselineKey) || 0) + 1);
      const locItemKey = `${s.location}:${s.itemId}:${s.isHQ ? '1' : '0'}`;
      prevContainerTotals.set(locItemKey, (prevContainerTotals.get(locItemKey) || 0) + (s.quantity || 1));
      if (previouslyBaselined.has(baselineKey)) {
        const globalKey = `${s.itemId}:${s.isHQ ? '1' : '0'}`;
        prevGlobalTotals.set(globalKey, (prevGlobalTotals.get(globalKey) || 0) + (s.quantity || 1));
      }
    });

    if (!isInitialSessionSync && prevSnapshotList.length === 0 && persistedBaseline) {
      Object.entries(persistedBaseline.globalTotals || {}).forEach(([k, val]) => {
        if (typeof val === 'number' && val > 0) prevGlobalTotals.set(k, val);
      });
      Object.entries(persistedBaseline.containerTotals || {}).forEach(([k, val]) => {
        if (typeof val === 'number' && val > 0) prevContainerTotals.set(k, val);
      });
    }

    const preservedFormatted = formatted.map((slot) => {
      const slotKey =
        slot.location === 'retainer_equipped'
          ? `${slot.location}:${slot.retainerId || slot.retainerName || ''}:${slot.itemId}:${slot.isHQ ? '1' : '0'}:${slot.slotIndex ?? ''}`
          : `${slot.location}:${slot.itemId}:${slot.isHQ ? '1' : '0'}:${slot.slotIndex ?? ''}`;
      const existing = prevSlotByKey.get(slotKey);
      if (!existing) return slot;

      const keepExistingName =
        (!slot.item.name || slot.item.name.startsWith('Item #')) &&
        existing.item.name &&
        !existing.item.name.startsWith('Item #');
      const keepExistingIcon =
        (!slot.item.icon || slot.item.icon.includes('020000/020001.png')) &&
        existing.item.icon &&
        !existing.item.icon.includes('020000/020001.png');
      const keepExistingUiCat = !slot.item.uiCategory && existing.item.uiCategory;
      const keepExistingIlvl =
        (existing.item.itemLevel || 0) > 1 &&
        !isSuspectPoisonedIlvl400(existing.item.itemLevel, existing.item.name) &&
        (slot.item.itemLevel || 0) <= 1;
      const keepExistingEquipLvl =
        (existing.item.equipLevel || 0) > 1 &&
        !isSuspectPoisonedIlvl400(existing.item.itemLevel, existing.item.name) &&
        (slot.item.equipLevel || 0) <= 1;
      const keepExistingClassJob =
        !slot.item.classJobCategory && existing.item.classJobCategory;
      const keepExistingDyeCount =
        typeof slot.item.dyeCount !== 'number' && typeof existing.item.dyeCount === 'number';
      const keepExistingActualStats =
        !slot.item.actualStats && Boolean(existing.item.actualStats);
      const keepExistingMarket =
        !slot.item.utility?.marketBoard?.isLiveUniversalis &&
        existing.item.utility?.marketBoard?.isLiveUniversalis &&
        !slot.item.utility?.isUntradable;

      return {
        ...slot,
        isPinned: existing.isPinned ?? slot.isPinned,
        purposeNote: existing.purposeNote ?? slot.purposeNote,
        targetGoalQuantity: existing.targetGoalQuantity ?? slot.targetGoalQuantity,
        lastUpdated: existing.lastUpdated || slot.lastUpdated,
        materiaSlots: typeof slot.materiaSlots === 'number' ? slot.materiaSlots : existing.materiaSlots,
        canPentameld: typeof slot.canPentameld === 'boolean' ? slot.canPentameld : existing.canPentameld,
        meldedMateria:
          slot.meldedMateria && slot.meldedMateria.length > 0
            ? slot.meldedMateria
            : existing.meldedMateria,
        item: {
          ...slot.item,
          name: keepExistingName ? existing.item.name : slot.item.name,
          icon: keepExistingIcon ? existing.item.icon : slot.item.icon,
          uiCategory: keepExistingUiCat ? existing.item.uiCategory : slot.item.uiCategory,
          itemLevel: keepExistingIlvl ? existing.item.itemLevel : slot.item.itemLevel,
          equipLevel: keepExistingEquipLvl ? existing.item.equipLevel : slot.item.equipLevel,
          classJobCategory: keepExistingClassJob
            ? existing.item.classJobCategory
            : slot.item.classJobCategory,
          dyeCount: keepExistingDyeCount ? existing.item.dyeCount : slot.item.dyeCount,
          actualStats: keepExistingActualStats ? existing.item.actualStats : slot.item.actualStats,
          utility: keepExistingMarket
            ? {
                ...slot.item.utility,
                marketBoard: existing.item.utility?.marketBoard,
              }
            : slot.item.utility,
        },
      };
    });

    const syncedRetainerEquippedSet = new Set<string>();
    const hasExplicitSyncedRetainerIds = Array.isArray(payloadData.syncedRetainerEquippedIds);
    if (hasExplicitSyncedRetainerIds) {
      for (const rId of payloadData.syncedRetainerEquippedIds) {
        if (typeof rId === 'string' && rId.trim()) {
          syncedRetainerEquippedSet.add(rId.trim().toLowerCase());
        }
      }
    } else {
      for (const loc of incomingLocations) {
        if (loc.startsWith('retainer_') && loc !== 'retainer_equipped') {
          syncedRetainerEquippedSet.add(loc.toLowerCase());
        }
      }
    }
    for (const s of formatted) {
      if (s.location === 'retainer_equipped') {
        const key = (s.retainerId || s.retainerName || '').trim().toLowerCase();
        if (key) syncedRetainerEquippedSet.add(key);
      }
    }

    // Always-loaded containers replace wholesale even when emptied (items.length === 0 for a bag),
    // while on-demand containers (Chocobo Saddlebag, Retainers, Glamour Dresser, Armoire) keep their empty-snapshot guard.
    const ALWAYS_LOADED_LOCATIONS = new Set<StorageLocation>([
      'inventory_1',
      'inventory_2',
      'inventory_3',
      'inventory_4',
      'armory_chest',
    ]);

    const untouchedSlots = prevSnapshotList.filter((slot) => {
      if (replaceAlwaysLoaded && ALWAYS_LOADED_LOCATIONS.has(slot.location)) {
        return false;
      }
      if (slot.location === 'retainer_equipped') {
        if (syncedRetainerEquippedSet.size === 0) return true;
        const rIdKey = (slot.retainerId || '').trim().toLowerCase();
        const rNameKey = (slot.retainerName || '').trim().toLowerCase();
        const rLocFromName = rNameKey && retainerNameToLoc.has(rNameKey) ? retainerNameToLoc.get(rNameKey)!.toLowerCase() : '';
        if (rIdKey && syncedRetainerEquippedSet.has(rIdKey)) return false;
        if (rLocFromName && syncedRetainerEquippedSet.has(rLocFromName)) return false;
        if (rNameKey && syncedRetainerEquippedSet.has(rNameKey)) return false;
        return true;
      }
      return !incomingLocations.has(slot.location);
    });
    const nextCombined = sanitizeInventorySlots([...untouchedSlots, ...preservedFormatted], activeRetainerNames, sortModes);

    // Compute new totals across baselined containers to distinguish genuine loot/purchases from bag-to-bag moves
    const nextGlobalTotals = new Map<string, number>();
    const nextContainerTotals = new Map<string, number>();
    nextCombined.forEach((s) => {
      if (previouslyBaselined.has(getBaselineKey(s))) {
        const globalKey = `${s.itemId}:${s.isHQ ? '1' : '0'}`;
        nextGlobalTotals.set(globalKey, (nextGlobalTotals.get(globalKey) || 0) + (s.quantity || 1));
      }
      const locItemKey = `${s.location}:${s.itemId}:${s.isHQ ? '1' : '0'}`;
      nextContainerTotals.set(locItemKey, (nextContainerTotals.get(locItemKey) || 0) + (s.quantity || 1));
    });

    const spentTokenNames: string[] = [...currencySpendInfo.spentNames];
    if (!isInitialSessionSync && prevSnapshotList.length > 0) {
      const prevSlotItemByGlobalKey = new Map<string, FFXIVItem>();
      for (const prevSlot of prevSnapshotList) {
        const gKey = `${prevSlot.itemId}:${prevSlot.isHQ ? '1' : '0'}`;
        if (!prevSlotItemByGlobalKey.has(gKey) && prevSlot.item) {
          prevSlotItemByGlobalKey.set(gKey, prevSlot.item);
        }
      }
      const TOKEN_OR_CURRENCY_REGEX =
        /tomestone|totem|manifesto|token|scrip|seal|voucher|coin|book|certificate|gemstone|bicolor|nut|cluster|pana|omnitoken|carat|fancy|compliment|frogment|sango|koban|whitebone|oaknot|goldleaf|cobaltpiece|pelplume|nanook|ward|irregular|mogpendium/i;

      prevGlobalTotals.forEach((prevQty, globalKey) => {
        const nextQty = nextGlobalTotals.get(globalKey) || 0;
        if (nextQty < prevQty) {
          const prevItem = prevSlotItemByGlobalKey.get(globalKey);
          const prevName = prevItem?.name || '';
          const prevCat = prevItem?.category || '';
          const isBagCurrencyOrToken =
            prevCat === 'Currency & Scrip' ||
            prevCat === 'Raid Totem & Token' ||
            prevCat === 'Allied Society Token' ||
            TOKEN_OR_CURRENCY_REGEX.test(prevName);
          if (isBagCurrencyOrToken && prevName && !spentTokenNames.includes(prevName)) {
            spentTokenNames.push(prevName);
          }
        }
      });
    }
    const currencySpentInTick = currencySpendInfo.anySpent || spentTokenNames.length > 0;

    const newlyDetectedLootEntries: RecentLootEntry[] = [];
    const recordedGainKeys = new Set<string>();

    // Pre-scan container sizes and newly gained stack counts for the bulk/mass-change guard
    const nextContainerItemCounts = new Map<string, number>();
    const candidateGainCountsByContainer = new Map<string, number>();
    let totalCandidateGainCount = 0;

    if (!isInitialSessionSync) {
      const seenCandidateLocItems = new Set<string>();
      nextCombined.forEach((slot) => {
        const containerKey = getBaselineKey(slot);
        nextContainerItemCounts.set(containerKey, (nextContainerItemCounts.get(containerKey) || 0) + 1);
        if (
          !previouslyBaselined.has(containerKey) ||
          (prevContainerItemCounts.get(containerKey) || 0) === 0
        ) {
          return;
        }
        const slotKey =
          slot.location === 'retainer_equipped'
            ? `${slot.location}:${slot.retainerId || slot.retainerName || ''}:${slot.itemId}:${slot.isHQ ? '1' : '0'}:${slot.slotIndex ?? ''}`
            : `${slot.location}:${slot.itemId}:${slot.isHQ ? '1' : '0'}:${slot.slotIndex ?? ''}`;
        if (typeof prevNewSlotTimestamps.get(slotKey) === 'number') return;

        const globalKey = `${slot.itemId}:${slot.isHQ ? '1' : '0'}`;
        const locItemKey = `${slot.location}:${slot.itemId}:${slot.isHQ ? '1' : '0'}`;
        const prevGlobal = prevGlobalTotals.get(globalKey) || 0;
        const nextGlobal = nextGlobalTotals.get(globalKey) || 0;
        const prevLoc = prevContainerTotals.get(locItemKey) || 0;
        const nextLoc = nextContainerTotals.get(locItemKey) || 0;
        if (nextGlobal > prevGlobal && nextLoc > prevLoc && !seenCandidateLocItems.has(locItemKey)) {
          seenCandidateLocItems.add(locItemKey);
          candidateGainCountsByContainer.set(
            containerKey,
            (candidateGainCountsByContainer.get(containerKey) || 0) + 1
          );
          totalCandidateGainCount++;
        }
      });
    }

    const suppressedMassChangeContainers = new Set<string>();
    const isGlobalMassChange =
      totalCandidateGainCount > 25 &&
      totalCandidateGainCount / Math.max(1, nextCombined.length) > 0.35;
    if (!isGlobalMassChange) {
      candidateGainCountsByContainer.forEach((gainCount, containerKey) => {
        const containerSize = nextContainerItemCounts.get(containerKey) || 1;
        if (gainCount > 10 && gainCount / containerSize >= 0.4) {
          suppressedMassChangeContainers.add(containerKey);
        }
      });
    }

    const mergedInventory: InventorySlot[] = nextCombined.map((slot) => {
      const cleanSlot =
        slot.isNewInSession || slot.newDetectedAt
          ? { ...slot, isNewInSession: false, newDetectedAt: undefined }
          : slot;

      const slotKey =
        cleanSlot.location === 'retainer_equipped'
          ? `${cleanSlot.location}:${cleanSlot.retainerId || cleanSlot.retainerName || ''}:${cleanSlot.itemId}:${cleanSlot.isHQ ? '1' : '0'}:${cleanSlot.slotIndex ?? ''}`
          : `${cleanSlot.location}:${cleanSlot.itemId}:${cleanSlot.isHQ ? '1' : '0'}:${cleanSlot.slotIndex ?? ''}`;
      const existingNewTs = prevNewSlotTimestamps.get(slotKey);
      if (!shouldClearPreviousNewFlags && typeof existingNewTs === 'number') {
        return { ...cleanSlot, isNewInSession: true, newDetectedAt: existingNewTs };
      }

      if (isInitialSessionSync || isGlobalMassChange) {
        return cleanSlot;
      }

      const containerKey = getBaselineKey(cleanSlot);
      // Only mark as "New!" when comparing two valid non-empty snapshots for a previously baselined container
      if (
        previouslyBaselined.has(containerKey) &&
        (prevContainerItemCounts.get(containerKey) || 0) > 0 &&
        !suppressedMassChangeContainers.has(containerKey)
      ) {
        const globalKey = `${cleanSlot.itemId}:${cleanSlot.isHQ ? '1' : '0'}`;
        const locItemKey = `${cleanSlot.location}:${cleanSlot.itemId}:${cleanSlot.isHQ ? '1' : '0'}`;
        const prevGlobal = prevGlobalTotals.get(globalKey) || 0;
        const nextGlobal = nextGlobalTotals.get(globalKey) || 0;
        const prevLoc = prevContainerTotals.get(locItemKey) || 0;
        const nextLoc = nextContainerTotals.get(locItemKey) || 0;

        if (nextGlobal > prevGlobal && nextLoc > prevLoc) {
          const slotCls = classifyFFXIVItem(cleanSlot.item.name, cleanSlot.item.category, cleanSlot.item.itemLevel, cleanSlot.item.equipLevel || 0, cleanSlot.item.utility?.marketBoard?.isTradable, cleanSlot.isHQ, true, cleanSlot.item.utility?.patchVersion, cleanSlot.item.description);
          const slotIsUnique = isExplicitlyNonUniqueItem(cleanSlot.item.name, cleanSlot.itemId)
            ? false
            : Boolean(cleanSlot.item.utility?.isUnique || slotCls.isUnique);
          const gainedQty = slotIsUnique ? 1 : Math.min(nextGlobal - prevGlobal, nextLoc - prevLoc);
          if (!recordedGainKeys.has(locItemKey) && gainedQty > 0) {
            recordedGainKeys.add(locItemKey);
            const srcInfo = classifyLootAcquisitionSource(cleanSlot.item, cleanSlot.isHQ, undefined, {
              activeContext: incomingActiveContext,
              currencySpentInTick,
              spentCurrencyNames: spentTokenNames,
            });
            const snapDisplayIlvl = shouldShowItemLevel(
              cleanSlot.item.itemLevel,
              cleanSlot.item.category,
              cleanSlot.item.name,
              cleanSlot.item.equipLevel,
              cleanSlot.item.description
            )
              ? (cleanSlot.item.itemLevel || 0)
              : 0;
            newlyDetectedLootEntries.push({
              id: `recent-${Date.now()}-${cleanSlot.itemId}-${Math.random().toString(36).substring(2, 6)}`,
              itemId: cleanSlot.itemId,
              name: cleanSlot.item.name,
              icon: cleanSlot.item.icon,
              quantity: gainedQty,
              isHQ: cleanSlot.isHQ,
              itemLevel: snapDisplayIlvl,
              category: cleanSlot.item.category,
              location: cleanSlot.location,
              sourceType: srcInfo.sourceType,
              sourceDetail: srcInfo.sourceDetail,
              estimatedGil:
                !cleanSlot.item.utility?.isUntradable &&
                cleanSlot.item.utility?.marketBoard?.isTradable !== false &&
                cleanSlot.item.utility?.marketBoard?.isLiveUniversalis
                  ? cleanSlot.item.utility.marketBoard.marketEstimateGil
                  : undefined,
              isLiveUniversalis: Boolean(
                !cleanSlot.item.utility?.isUntradable &&
                  cleanSlot.item.utility?.marketBoard?.isTradable !== false &&
                  cleanSlot.item.utility?.marketBoard?.isLiveUniversalis &&
                  (cleanSlot.item.utility?.marketBoard?.marketEstimateGil || 0) > 0
              ),
              timestamp: snapshotIso,
            });
          }
          return { ...cleanSlot, isNewInSession: true, newDetectedAt: nowMs };
        }
      }

      return cleanSlot;
    });

    hasLoadedInitialInventoryRef.current = mergedInventory.length > 0 || replaceAlwaysLoaded;
    if (mergedInventory.length > 0 || replaceAlwaysLoaded) {
      hasReceivedRelaySyncInSessionRef.current = true;
    }
    if (payloadFingerprint) {
      lastAppliedPayloadFingerprintRef.current = payloadFingerprint;
    }

    if (incomingCharKey) {
      const updatedBaselinedContainers = new Set<string>([
        ...Array.from(previouslyBaselined),
        ...allSnapshotContainers,
      ]);
      const { globalTotals: updatedGlobalTotals, containerTotals: updatedContainerTotals } =
        computeInventoryBaselineTotals(mergedInventory, updatedBaselinedContainers);
      saveCharacterInventoryBaseline({
        characterKey: incomingCharKey,
        baselinedContainers: Array.from(updatedBaselinedContainers),
        globalTotals: updatedGlobalTotals,
        containerTotals: updatedContainerTotals,
        establishedAt: persistedBaseline?.establishedAt || nowMs,
        updatedAt: nowMs,
      });
      saveInventoryOwnerKey(incomingCharKey);
    }

    const didInventoryMutate = !areInventoryArraysEquivalent(inventoryRef.current, mergedInventory);

    if (didInventoryMutate) {
      inventoryRef.current = mergedInventory;
      setInventory(mergedInventory);
      saveInventoryToStorage(mergedInventory);
      touchContainerTimestamps(['all', ...Array.from(incomingLocations)], snapshotIso);
    }

    if (newlyDetectedLootEntries.length > 0) {
      setRecentLootHistory(appendRecentLootEntries(newlyDetectedLootEntries));
    }

    // Build structured equipped gear dictionary with resolved metadata & icons
    const resolvedEquippedGear: Record<string, any> = {};
    if (Array.isArray(rawEquippedList)) {
      rawEquippedList.forEach((rawG: any) => {
        const slotKey = (rawG.slot || rawG.Slot || '').toLowerCase();
        const rawId = Number(rawG.itemId ?? rawG.ItemId ?? rawG.id ?? rawG.Id) || 1;
        const isHQ = Boolean(rawG.isHQ ?? rawG.IsHQ ?? rawG.ishq);
        const name = rawG.name || rawG.itemName || rawG.ItemName;
        const icon = rawG.icon || rawG.Icon;
        const ilvl = Number(rawG.itemLevel ?? rawG.ItemLevel ?? rawG.ilvl);
        const category = rawG.category || rawG.Category || (slotKey === 'soul_crystal' ? 'Soul Crystal' : 'Gear & Glamour');
        const resolved = resolveItemSynchronous(rawId, name, isHQ, icon, ilvl, category);

        if (slotKey) {
          const candidateIlvl = (resolved.itemLevel && resolved.itemLevel > 1 && resolved.itemLevel !== 400 && resolved.itemLevel !== 710)
            ? resolved.itemLevel
            : (ilvl && ilvl > 1 ? ilvl : undefined);
          const effectiveIlvl = inferGearItemLevel(resolved.name, candidateIlvl, slotKey as GearSlotKey, jobLvl || 100);
          const effectiveIcon = (resolved.icon && !resolved.icon.includes('020000/020001.png'))
            ? resolved.icon
            : (icon || (rawId ? getSmartIconFallback(resolved.name, rawId) : ''));

          const explicitMateriaSlots =
            typeof rawG.materiaSlotCount === 'number'
              ? rawG.materiaSlotCount
              : typeof rawG.materiaSlots === 'number'
              ? rawG.materiaSlots
              : typeof resolved.actualStats?.materiaSlots === 'number'
              ? resolved.actualStats.materiaSlots
              : undefined;
          const explicitCanPentameld =
            typeof rawG.canPentameld === 'boolean'
              ? rawG.canPentameld
              : typeof resolved.actualStats?.canPentameld === 'boolean'
              ? resolved.actualStats.canPentameld
              : undefined;

          resolvedEquippedGear[slotKey] = {
            id: `live-${slotKey}-${rawId}`,
            itemId: rawId,
            name: resolved.name,
            slot: slotKey,
            slotLabel: slotKey.replace('_', ' ').toUpperCase(),
            itemLevel: effectiveIlvl,
            equipLevel: slotKey === 'soul_crystal' ? 30 : ((resolved.equipLevel && resolved.equipLevel > 0) ? resolved.equipLevel : (jobLvl || 100)),
            rarity: (resolved.rarity as any) || 'rare',
            icon: effectiveIcon,
            isHQ: isHQ,
            gameTag: 'FFXIV',
            shortSummary: slotKey === 'soul_crystal' ? `Soul Crystal • Lv ${jobLvl || 100}` : undefined,
            actualStats: resolved.actualStats,
            materiaSlots: typeof explicitMateriaSlots === 'number' ? explicitMateriaSlots : undefined,
            canPentameld: explicitCanPentameld,
            meldedMateria: Array.isArray(rawG.materia) ? rawG.materia : (rawG.meldedMateria || []),
            upgrades: [],
          };
        }
      });
    }

    const isStaleSolarPayload =
      fcName === 'SOLAR' || companyTag === 'SOLAR';
    const cleanFcName =
      fcName && fcName !== 'SOLAR' && fcName.trim() !== '' ? fcName.trim() : undefined;
    const cleanCompanyTag =
      companyTag && companyTag !== 'SOLAR' && companyTag.trim() !== '' ? companyTag.trim() : undefined;

    if (didInventoryMutate || (charName && charName !== 'Warrior of Light') || Object.keys(resolvedEquippedGear).length >= 5) {
      setCharacter((prev) => {
        const nextName = (charName && charName !== 'Warrior of Light') ? String(charName).trim() : prev.name;
        const nextServer = (worldName && worldName !== 'Eorzea') ? String(worldName).trim() : '';
        const isDifferentCharacter = Boolean(
          (nextName && prev.name && prev.name.toLowerCase() !== nextName.toLowerCase()) ||
          (nextServer && prev.server && prev.server.toLowerCase() !== nextServer.toLowerCase())
        );
        const resolvedServer = nextServer || (isDifferentCharacter ? '' : prev.server);
        const nextDc = resolveCanonicalDataCenter(
          resolvedServer,
          dcName || (isDifferentCharacter ? '' : prev.datacenter)
        );
        const rawIncomingTitle = typeof titleName === 'string' ? titleName.trim() : '';
        const trimmedIncomingTitle =
          rawIncomingTitle &&
          (!cleanFcName || rawIncomingTitle.toLowerCase() !== cleanFcName.toLowerCase()) &&
          (!cleanCompanyTag || rawIncomingTitle.toLowerCase() !== cleanCompanyTag.toLowerCase())
            ? rawIncomingTitle
            : '';
        const nextTitle =
          incomingActiveTitleId === 0
            ? ''
            : trimmedIncomingTitle
            ? trimmedIncomingTitle
            : isDifferentCharacter
            ? ''
            : prev.title;
        const nextActiveTitleId =
          incomingActiveTitleId !== undefined
            ? incomingActiveTitleId
            : isDifferentCharacter
            ? undefined
            : prev.activeTitleId;
        const nextFc = cleanFcName ?? (isDifferentCharacter ? '' : prev.freeCompany);
        const nextTag = cleanCompanyTag ?? cleanFcName ?? (isDifferentCharacter ? '' : prev.companyTag);
        const rawJobCandidate = (!isStaleSolarPayload && jobName) ? jobName : (isDifferentCharacter ? '' : (prev.activeJob?.name || ''));
        const nextJobName = rawJobCandidate ? formatJobName(rawJobCandidate) : '';
        const existingLevel = Number(prev.activeJob?.level) > 0 ? Math.floor(Number(prev.activeJob.level)) : 0;
        const nextJobLvl = jobLvl > 0 ? jobLvl : (isDifferentCharacter ? 0 : existingLevel);
        const nextJobRole = nextJobName ? resolveJobRole(nextJobName, isDifferentCharacter ? undefined : prev.activeJob?.role) : 'melee';
        const jobChanged = isDifferentCharacter || prev.activeJob?.name !== nextJobName;
        const hasEquippedPayload = !isStaleSolarPayload && Object.keys(resolvedEquippedGear).length > 0;
        const equippedChanged =
          hasEquippedPayload && !areEquippedGearMapsEquivalent(prev.equippedGear, resolvedEquippedGear);

        if (
          !isDifferentCharacter &&
          !didInventoryMutate &&
          !equippedChanged &&
          prev.name === nextName &&
          prev.server === resolvedServer &&
          prev.datacenter === nextDc &&
          prev.title === nextTitle &&
          prev.activeTitleId === nextActiveTitleId &&
          prev.freeCompany === nextFc &&
          prev.companyTag === nextTag &&
          prev.activeJob?.name === nextJobName &&
          prev.activeJob?.level === nextJobLvl &&
          prev.activeJob?.role === nextJobRole
        ) {
          return prev;
        }

        const updated: LodestoneCharacter = {
          ...(isDifferentCharacter ? DEFAULT_CHARACTER : prev),
          id: isDifferentCharacter ? '' : prev.id,
          name: nextName,
          server: resolvedServer,
          datacenter: nextDc,
          avatar: isDifferentCharacter ? '' : prev.avatar,
          portrait: isDifferentCharacter ? '' : prev.portrait,
          title: nextTitle,
          activeTitleId: nextActiveTitleId,
          freeCompany: nextFc,
          companyTag: nextTag,
          grandCompany: isDifferentCharacter ? '' : prev.grandCompany,
          activeJob: {
            ...(isDifferentCharacter ? { name: '', level: 0, role: 'melee' as const } : prev.activeJob),
            name: nextJobName,
            level: nextJobLvl,
            role: nextJobRole,
          },
          rawEquipped:
            !isStaleSolarPayload && Array.isArray(rawEquippedList) && rawEquippedList.length > 0
              ? rawEquippedList
              : (isDifferentCharacter ? undefined : prev.rawEquipped),
          equippedGear:
            hasEquippedPayload
              ? resolvedEquippedGear
              : (isDifferentCharacter ? {} : (prev.equippedGear || {})),
          stats: statsData
            ? (jobChanged ? statsData : { ...prev.stats, ...statsData })
            : (jobChanged ? undefined : prev.stats),
          lastSynced: new Date().toISOString(),
        };
        safeSetItem('ffxiv_character', JSON.stringify(updated));
        return updated;
      });
    }

    // Asynchronously resolve any gear that has placeholder names, missing icons, unverified 710 item levels, or missing materia/stats metadata
    const unresolvedGearIds = Object.values(resolvedEquippedGear)
      .filter((g: any) =>
        g &&
        g.slot !== 'soul_crystal' &&
        (
          g.name?.startsWith('Item #') ||
          !g.icon ||
          g.icon.includes('020000/020001.png') ||
          (g.itemLevel === 710 && !g.name?.toLowerCase().includes('archeo kingdom')) ||
          typeof g.materiaSlots !== 'number' ||
          !g.actualStats
        )
      )
      .map((g: any) => g.itemId)
      .filter((id: any) => typeof id === 'number' && id > 0);

    if (unresolvedGearIds.length > 0) {
      batchResolveItemsFromServer(unresolvedGearIds).then((batchResult) => {
        if (batchResult && Object.keys(batchResult).length > 0) {
          setCharacter((prev) => {
            if (!prev || !prev.equippedGear) return prev;
            const updatedGear = { ...prev.equippedGear };
            let changed = false;
            Object.keys(updatedGear).forEach((slot) => {
              const currentG = updatedGear[slot as any];
              if (!currentG) return;
              const remote = batchResult[currentG.itemId];
              if (remote && remote.name && !remote.name.startsWith('Item #')) {
                const nextIlvl = inferGearItemLevel(
                  remote.name,
                  (remote.itemLevel && remote.itemLevel > 1) ? remote.itemLevel : currentG.itemLevel,
                  slot as GearSlotKey,
                  prev.activeJob?.level || 100
                );
                const nextMateriaSlots =
                  typeof currentG.materiaSlots === 'number'
                    ? currentG.materiaSlots
                    : typeof remote.actualStats?.materiaSlots === 'number'
                    ? remote.actualStats.materiaSlots
                    : undefined;
                const nextCanPentameld =
                  typeof currentG.canPentameld === 'boolean'
                    ? currentG.canPentameld
                    : remote.actualStats?.canPentameld;
                changed = true;
                updatedGear[slot as any] = {
                  ...currentG,
                  name: remote.name,
                  icon: remote.icon || currentG.icon,
                  itemLevel: nextIlvl,
                  equipLevel: remote.equipLevel || currentG.equipLevel,
                  rarity: remote.rarity || currentG.rarity,
                  actualStats: remote.actualStats || currentG.actualStats,
                  materiaSlots: nextMateriaSlots,
                  canPentameld: nextCanPentameld,
                  shortSummary: slot === 'soul_crystal' ? `Soul Crystal • Lv ${prev.activeJob?.level || 100}` : undefined,
                };
              }
            });
            if (!changed) return prev;
            const nextChar = { ...prev, equippedGear: updatedGear };
            safeSetItem('ffxiv_character', JSON.stringify(nextChar));
            return nextChar;
          });
        }
      });
    }

    // Advance lastAppliedSnapshotTimeRef so background telemetry polling never overwrites a newer snapshot
    if (packetTime > 0) {
      lastAppliedSnapshotTimeRef.current = Math.max(
        lastAppliedSnapshotTimeRef.current,
        packetTime
      );
      safeSetItem(LAST_SNAPSHOT_TS_KEY, String(lastAppliedSnapshotTimeRef.current));
    }

    if (isFreshLivePacket) {
      lastInGameActivityTimeRef.current = Date.now();
      updateConnectionTelemetry('in_game_active', true);
    } else {
      updateConnectionTelemetry('waiting_for_game', false);
    }

    if (!didInventoryMutate) {
      return true;
    }

    // Auto-update attached file info
    setAttachedFile((prev) => {
      const updated: AttachedFileInfo = {
        name: prev?.name || 'inventory.json',
        itemCount: mergedInventory.length || formatted.length,
        lastSyncedAt: Date.now(),
        characterName: charName,
        worldName: worldName,
      };
      safeSetItem('ffxiv_attached_file_info', JSON.stringify(updated));
      return updated;
    });

    addRelayLog({
      type: 'FULL_SYNC',
      summary: `⚡ ${sourceLabel}: Synced ${formatted.length} slots from ${charName} (${worldName})!`,
      status: 'success',
      details: {
        character: charName,
        world: worldName,
        itemCount: formatted.length,
        timestamp: new Date().toISOString(),
      },
    });

    // Background asynchronous enrichment for market prices, icons, and exact FFXIV sort tuples
    enrichInventoryItems(formatted, (enriched) => {
      setInventory((curr) => {
        const enrichedMap = new Map(enriched.map((e) => [e.id, e]));
        let fieldChanged = false;
        const updated = curr.map((slot) => {
          const match = enrichedMap.get(slot.id);
          if (!match) return slot;
          const candidate: InventorySlot = {
            ...match,
            isNewInSession: slot.isNewInSession,
            newDetectedAt: slot.newDetectedAt,
            isPinned: slot.isPinned,
            purposeNote: slot.purposeNote,
            targetGoalQuantity: slot.targetGoalQuantity,
          };
          if (!haveSameSlotItemMeta(slot, candidate)) {
            fieldChanged = true;
            return candidate;
          }
          return slot;
        });
        if (!fieldChanged) return curr;

        const reSorted = applyVisualBagSortToInventorySlots(
          updated,
          Boolean(sortModes.isBagVisualSorted),
          Boolean(sortModes.isSaddleBagVisualSorted),
          Boolean(sortModes.isRetainerVisualSorted),
          Boolean(sortModes.isArmoryVisualSorted)
        );
        if (areInventoryArraysEquivalent(curr, reSorted)) {
          return curr;
        }
        saveInventoryToStorage(reSorted);
        return reSorted;
      });
      setRecentLootHistory((prevLoot) => {
        if (prevLoot.length === 0) return prevLoot;
        const enrichedByItemId = new Map(enriched.map((e) => [e.itemId, e.item]));
        let changed = false;
        const updatedLoot = prevLoot.map((entry) => {
          const resolvedItem = enrichedByItemId.get(entry.itemId);
          if (resolvedItem && resolvedItem.name && !resolvedItem.name.startsWith('Item #')) {
            const keepContextExchange =
              entry.sourceType === 'Vendor / Token Exchange' ||
              Boolean(entry.sourceDetail?.startsWith('Exchanged using '));
            const nextSrc = keepContextExchange
              ? { sourceType: entry.sourceType, sourceDetail: entry.sourceDetail }
              : classifyLootAcquisitionSource(resolvedItem, entry.isHQ);
            const resolvedCls = classifyFFXIVItem(
              resolvedItem.name,
              resolvedItem.category,
              resolvedItem.itemLevel,
              resolvedItem.equipLevel || 0,
              resolvedItem.utility?.marketBoard?.isTradable,
              entry.isHQ,
              true,
              resolvedItem.utility?.patchVersion,
              resolvedItem.description
            );
            const resolvedIsUnique = isExplicitlyNonUniqueItem(resolvedItem.name, resolvedItem.id)
              ? false
              : Boolean(resolvedItem.utility?.isUnique || resolvedCls.isUnique);
            const resolvedDisplayIlvl = shouldShowItemLevel(
              resolvedItem.itemLevel,
              resolvedItem.category,
              resolvedItem.name,
              resolvedItem.equipLevel,
              resolvedItem.description
            )
              ? (resolvedItem.itemLevel || 0)
              : 0;
            if (
              entry.name !== resolvedItem.name ||
              entry.icon !== resolvedItem.icon ||
              entry.sourceType !== nextSrc.sourceType ||
              entry.itemLevel !== resolvedDisplayIlvl ||
              (resolvedIsUnique && entry.quantity !== 1)
            ) {
              changed = true;
              return {
                ...entry,
                name: resolvedItem.name,
                icon: resolvedItem.icon || entry.icon,
                quantity: resolvedIsUnique ? 1 : entry.quantity,
                itemLevel: resolvedDisplayIlvl,
                category: resolvedItem.category || entry.category,
                sourceType: nextSrc.sourceType,
                sourceDetail: nextSrc.sourceDetail,
                estimatedGil:
                  !resolvedItem.utility?.isUntradable &&
                  resolvedItem.utility?.marketBoard?.isTradable !== false &&
                  resolvedItem.utility?.marketBoard?.isLiveUniversalis
                    ? resolvedItem.utility.marketBoard.marketEstimateGil
                    : resolvedItem.utility?.isUntradable || resolvedItem.utility?.marketBoard?.isTradable === false
                      ? undefined
                      : entry.isLiveUniversalis
                        ? entry.estimatedGil
                        : undefined,
                isLiveUniversalis: Boolean(
                  (!resolvedItem.utility?.isUntradable &&
                    resolvedItem.utility?.marketBoard?.isTradable !== false &&
                    resolvedItem.utility?.marketBoard?.isLiveUniversalis &&
                    (resolvedItem.utility?.marketBoard?.marketEstimateGil || 0) > 0) ||
                    (!(resolvedItem.utility?.isUntradable || resolvedItem.utility?.marketBoard?.isTradable === false) &&
                      entry.isLiveUniversalis &&
                      (entry.estimatedGil || 0) > 0)
                ),
              };
            }
          }
          return entry;
        });
        if (changed) {
          saveRecentLootHistory(updatedLoot);
        }
        return changed ? updatedLoot : prevLoot;
      });
    });

    return true;
  };

  // Helper to fetch latest snapshot directly from server
  const fetchLatestServerSnapshotImpl = async (force: boolean = false): Promise<{ success: boolean; count: number; character?: string; world?: string }> => {
    try {
      lastSnapshotFetchAtRef.current = Date.now();
      const res = await apiFetch(`/api/relay/latest?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' }
      });
      if (res.status === 429 || res.status === 503) {
        const retryAfterSec = Number(res.headers.get('Retry-After'));
        const retryMs = Number.isFinite(retryAfterSec) && retryAfterSec > 0
          ? Math.min(120000, Math.max(10000, retryAfterSec * 1000))
          : 30000;
        rateLimitedUntilRef.current = Math.max(rateLimitedUntilRef.current, Date.now() + retryMs);
        return { success: false, count: 0 };
      }
      if (res.ok) {
        const data = await res.json();
        applyIncomingCurrencySnapshot(data);
        if (data.hasSnapshot && data.snapshot) {
          applyIncomingCurrencySnapshot(data.snapshot);
          applyIncomingUnlockSnapshot(data.snapshot);
          const snapshotTime = Math.max(Number(data.snapshot.receivedAt || 0), Number(data.snapshot.timestamp || 0)) || 1;
          const rawItems = data.snapshot.items || [];
          const snapItemCount = data.itemCount || (Array.isArray(rawItems) ? rawItems.length : 0);

          if (force || snapshotTime > lastAppliedSnapshotTimeRef.current || !hasLoadedInitialInventoryRef.current) {
            lastAppliedSnapshotTimeRef.current = snapshotTime;
            const applied = applyFullInventorySnapshot(data.snapshot, 'Live In-Game Sync');
            return {
              success: applied,
              count: snapItemCount,
              character: data.character || data.snapshot.character,
              world: data.world || data.snapshot.world,
            };
          }
          return {
            success: true,
            count: snapItemCount,
            character: data.character || data.snapshot.character,
            world: data.world || data.snapshot.world,
          };
        } else if (force || !hasLoadedInitialInventoryRef.current) {
          const scanned = await handleScanWorkspace();
          if (scanned.success && scanned.found) {
            return {
              success: true,
              count: scanned.count,
              character: scanned.character,
              world: scanned.world,
            };
          }
        }
      }
    } catch (e) {
      console.warn('Snapshot fetch error:', e);
    }
    return { success: false, count: 0 };
  };
  const fetchLatestServerSnapshotRef = useRef(fetchLatestServerSnapshotImpl);
  fetchLatestServerSnapshotRef.current = fetchLatestServerSnapshotImpl;
  const fetchLatestServerSnapshot = useCallback(
    (force: boolean = false) => fetchLatestServerSnapshotRef.current(force),
    []
  );

  // Helper to scan workspace files for inventory.json and auto-apply
  const handleScanWorkspace = async (): Promise<{ success: boolean; found: boolean; count: number; character?: string; world?: string; file?: string; message?: string }> => {
    try {
      const res = await apiFetch(`/api/relay/scan-workspace?t=${Date.now()}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.success && data.found && data.snapshot) {
        applyFullInventorySnapshot(data.snapshot, 'Scanned Workspace JSON');
        return {
          success: true,
          found: true,
          count: data.count || data.itemCount || data.snapshot.items?.length || 0,
          character: data.character || data.snapshot.character,
          world: data.world || data.snapshot.world,
          file: data.file,
        };
      }
      return {
        success: data.success || false,
        found: data.found || false,
        count: 0,
        message: data.message || 'No inventory.json found in workspace',
      };
    } catch (e: any) {
      console.warn('Scan workspace error:', e);
      return { success: false, found: false, count: 0, message: e.message };
    }
  };

  // Helper to upload a local inventory.json file from the user's PC directly into the relay and client state
  const handleUploadJsonPayload = async (
    rawJson: string,
    fileName: string = 'inventory.json'
  ): Promise<{ success: boolean; count: number; character?: string; world?: string; error?: string }> => {
    try {
      const parsed = JSON.parse(rawJson);
      const uploadTimestamp = Date.now();
      parsed.receivedAt = uploadTimestamp;

      // 1. Immediately apply the uploaded snapshot on the client so all bags, retainers, and glamour_dresser items update right away
      const extractedItems = extractAllInventoryItems(parsed);
      const appliedClient = applyFullInventorySnapshot(parsed, `Uploaded ${fileName}`);
      lastAppliedSnapshotTimeRef.current = Math.max(lastAppliedSnapshotTimeRef.current, uploadTimestamp, Date.now());

      // 2. Also push to the backend relay server so server cache & metadata resolver stay in sync
      try {
        const res = await apiFetch('/api/relay/push', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parsed),
        });
        if (res.ok) {
          const pushRes = await res.json();
          lastAppliedSnapshotTimeRef.current = Math.max(
            lastAppliedSnapshotTimeRef.current,
            Number(pushRes.timestamp || Date.now())
          );
          return {
            success: true,
            count: pushRes.itemsReceived || extractedItems.length || parsed.items?.length || 0,
            character: pushRes.character || parsed.character,
            world: pushRes.world || parsed.world,
          };
        }
      } catch {
        // Ignore network error if client already applied the snapshot locally
      }

      return {
        success: appliedClient,
        count: extractedItems.length || parsed.items?.length || 0,
        character: parsed.character,
        world: parsed.world,
      };
    } catch (e: any) {
      return { success: false, count: 0, error: e?.message || 'Invalid JSON file' };
    }
  };

  // Poll server for new telemetry events & snapshot changes (adaptive interval + 429 backoff)
  const pollServerTelemetry = async (): Promise<'ok' | 'rate_limited' | 'error'> => {
    if (isPollingTelemetryRef.current) return 'ok';
    if (Date.now() < rateLimitedUntilRef.current) return 'rate_limited';
    isPollingTelemetryRef.current = true;
    lastPollAtRef.current = Date.now();
    try {
      const sinceQs = lastEventTimestampRef.current > 0 ? `&since=${lastEventTimestampRef.current}` : '';
      const res = await apiFetch(`/api/relay/events?t=${Date.now()}${sinceQs}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' }
      });
      if (res.status === 429 || res.status === 503) {
        const retryAfterSec = Number(res.headers.get('Retry-After'));
        const nextBackoff = Number.isFinite(retryAfterSec) && retryAfterSec > 0
          ? Math.min(120000, Math.max(15000, retryAfterSec * 1000))
          : Math.min(120000, Math.max(15000, (pollBackoffMsRef.current || 15000) * 2));
        pollBackoffMsRef.current = nextBackoff;
        rateLimitedUntilRef.current = Date.now() + nextBackoff;
        return 'rate_limited';
      }
      if (!res.ok) {
        pollBackoffMsRef.current = Math.min(60000, Math.max(10000, (pollBackoffMsRef.current || 5000) * 2));
        return 'error';
      }
      pollBackoffMsRef.current = 0;
      const data = await res.json();

      if (typeof data.latestEventAt === 'number' && data.latestEventAt > lastEventTimestampRef.current) {
        lastEventTimestampRef.current = data.latestEventAt;
      }

      if (Array.isArray(data.events) && data.events.length > 0) {
        // Reverse so oldest new events are processed first
        const eventsReversed = [...data.events].reverse();
        for (const ev of eventsReversed) {
          const evTs = Number(ev?.receivedAt || ev?.timestamp || 0);
          if (evTs > lastEventTimestampRef.current) {
            lastEventTimestampRef.current = evTs;
          }
          const evId = ev.id || `${ev.type}-${ev.receivedAt || ev.timestamp}`;
          if (!seenEventIdsRef.current.has(evId)) {
            seenEventIdsRef.current.add(evId);
            handleIncomingPacket(ev);
          }
        }
      }

      // Check if global snapshot timestamp is newer than what we applied or if no initial inventory was loaded yet
      if (data.hasSnapshot && (data.snapshotTimestamp || data.snapshotItemCount > 0 || !hasLoadedInitialInventoryRef.current)) {
        const snapTime = Number(data.snapshotTimestamp || 1);
        if (snapTime > lastAppliedSnapshotTimeRef.current || !hasLoadedInitialInventoryRef.current) {
          await fetchLatestServerSnapshot(false);
        }
      } else if (data.needsFreshPush && !isBridgePausedRef.current && !isProbingBridgeRef.current) {
        const now = Date.now();
        if (now - lastForcePushRef.current > 15000) {
          lastForcePushRef.current = now;
          void runBridgeProbeCycleRef.current?.(true);
        }
      }

      // Update in-game activity timer based strictly on live heartbeat from the running game (within last 15s)
      const now = Date.now();
      if (lastInGameActivityTimeRef.current > 0 && now - lastInGameActivityTimeRef.current < 15000) {
        updateConnectionTelemetry('in_game_active', true);
      } else {
        updateConnectionTelemetry('waiting_for_game', false);
      }
      return 'ok';
    } catch {
      pollBackoffMsRef.current = Math.min(60000, Math.max(10000, (pollBackoffMsRef.current || 5000) * 2));
      return 'error';
    } finally {
      isPollingTelemetryRef.current = false;
    }
  };

  const handleIncomingPacket = (packet: any) => {
    if (!packet) return;

    const packetType = (packet.type || packet.Type || '').toUpperCase();
    const payloadData = packet.data || packet;
    if (packetType === 'SYNC_LOG' || payloadData?.isSummaryOnly) {
      return;
    }
    const packetTime = Math.max(
      Number(payloadData.timestamp || packet.timestamp || 0),
      Number(payloadData.receivedAt || packet.receivedAt || 0)
    );
    const isFreshLivePacket =
      packetType !== 'RECENT_SNAPSHOT' &&
      packetTime > 0 &&
      Date.now() - packetTime < 15000;

    if (isFreshLivePacket) {
      lastInGameActivityTimeRef.current = Date.now();
      updateConnectionTelemetry('in_game_active', true);
    }

    const itemData = packet.item || packet.Item || packet.data?.item || packet.data?.Item || packet.payload?.item || packet.payload?.Item || packet.payload;
    const itemsList = packet.items || packet.Items || packet.data?.items || packet.data?.Items || packet.payload?.items || packet.payload?.Items;
    applyIncomingCurrencySnapshot(payloadData);
    if (payloadData !== packet) {
      applyIncomingCurrencySnapshot(packet);
    }
    applyIncomingUnlockSnapshot(payloadData);

    if (packetType === 'CURRENCY_UPDATE') {
      return;
    } else if (packetType === 'ITEM_LOOTED' || packetType === 'ITEM_ADDED') {
      if (itemData) handleLiveLootAction(itemData);
      if (Array.isArray(itemsList) && itemsList.length > 0) {
        applyFullInventorySnapshot(payloadData, 'Live Loot Ingest', { replaceAlwaysLoaded: false });
      }
    } else if (packetType === 'ITEM_USED' || packetType === 'ITEM_REMOVED') {
      if (itemData) handleLiveConsumeAction(itemData);
      if (Array.isArray(itemsList) && itemsList.length > 0) {
        applyFullInventorySnapshot(payloadData, 'Live Item Used Ingest', { replaceAlwaysLoaded: false });
      }
    } else if (packetType === 'ITEM_MOVED') {
      if (itemData) handleLiveMoveAction(itemData);
      if (Array.isArray(itemsList) && itemsList.length > 0) {
        applyFullInventorySnapshot(payloadData, 'Live Item Move Ingest', { replaceAlwaysLoaded: false });
      }
    } else if (
      packetType === 'FULL_SYNC' ||
      packetType === 'INVENTORY_SNAPSHOT' ||
      packetType === 'RECENT_SNAPSHOT' ||
      (Array.isArray(itemsList) && itemsList.length > 0)
    ) {
      const isInitialOrCachedSseSnap =
        packetType === 'RECENT_SNAPSHOT' || String(packet.id || '').startsWith('snap-');
      if (
        isInitialOrCachedSseSnap &&
        hasLoadedInitialInventoryRef.current &&
        packetTime > 0 &&
        packetTime <= lastAppliedSnapshotTimeRef.current
      ) {
        return;
      }
      if (packetTime > 0) {
        lastAppliedSnapshotTimeRef.current = Math.max(lastAppliedSnapshotTimeRef.current, packetTime);
        safeSetItem(LAST_SNAPSHOT_TS_KEY, String(lastAppliedSnapshotTimeRef.current));
      }
      applyFullInventorySnapshot(
        payloadData,
        packetType === 'RECENT_SNAPSHOT' ? 'Cached Snapshot' : 'Live In-Game Sync',
        { replaceAlwaysLoaded: true }
      );
    } else {
      addRelayLog({
        type: packet.type || 'PONG',
        summary: packet.summary || `📡 In-Game Telemetry: ${packet.message || JSON.stringify(packet)}`,
        status: 'info',
        details: packet,
      });
    }
  };

  const clearTelemetryPollTimer = () => {
    if (pollTimerRef.current !== null) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const scheduleNextTelemetryPoll = (overrideDelayMs?: number) => {
    clearTelemetryPollTimer();
    if (isRelayUnmountedRef.current) return;

    const now = Date.now();
    const rateLimitDelay = rateLimitedUntilRef.current > now ? rateLimitedUntilRef.current - now : 0;
    const isHidden = typeof document !== 'undefined' && document.hidden;
    const baseDelay = isHidden
      ? 60000
      : sseConnectedRef.current
      ? 20000
      : 5000;
    const delayMs = Math.max(
      overrideDelayMs ?? baseDelay,
      pollBackoffMsRef.current,
      rateLimitDelay
    );

    pollTimerRef.current = window.setTimeout(async () => {
      if (isRelayUnmountedRef.current) return;
      await pollServerTelemetry();
      scheduleNextTelemetryPoll();
    }, delayMs);
  };

  const openSseStream = () => {
    if (isRelayUnmountedRef.current) return;
    if (sseReconnectTimerRef.current !== null) {
      clearTimeout(sseReconnectTimerRef.current);
      sseReconnectTimerRef.current = null;
    }
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }

    const streamUrl = getApiUrl(`/api/relay/stream?channel=${encodeURIComponent(syncChannel)}`);
    try {
      const sse = new EventSource(streamUrl);
      sseRef.current = sse;

      sse.onopen = () => {
        sseConnectedRef.current = true;
        sseErrorCountRef.current = 0;
        if (lastInGameActivityTimeRef.current === 0) {
          setRelayStatusSafe('waiting_for_game');
        }
        addRelayLog({
          type: 'HANDSHAKE',
          summary: `✅ Web server stream connected. Polling standby: waiting for in-game automatic sync...`,
          status: 'info',
        });
        // Avoid redundant duplicate /api/relay/latest request if we already fetched within the last 4s
        if (Date.now() - lastSnapshotFetchAtRef.current > 4000) {
          void fetchLatestServerSnapshot(false);
        }
        scheduleNextTelemetryPoll(20000);
      };

      sse.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);
          if (data.type === 'HANDSHAKE') return;
          const evTs = Number(data?.receivedAt || data?.timestamp || 0);
          if (evTs > lastEventTimestampRef.current) {
            lastEventTimestampRef.current = evTs;
          }
          const evId = data.id || `${data.type}-${data.receivedAt || data.timestamp}`;
          if (!seenEventIdsRef.current.has(evId)) {
            seenEventIdsRef.current.add(evId);
            handleIncomingPacket(data);
          }
        } catch (err) {
          console.error('Error parsing SSE packet:', err);
        }
      };

      sse.onerror = () => {
        sseConnectedRef.current = false;
        sseErrorCountRef.current += 1;
        if (lastInGameActivityTimeRef.current === 0) {
          setRelayStatusSafe('connecting');
        }
        // Prevent EventSource auto-reconnect storms when proxy returns 429 or drops repeatedly
        if (sseErrorCountRef.current >= 2) {
          if (sseRef.current) {
            sseRef.current.close();
            sseRef.current = null;
          }
          const backoffMs = Math.min(120000, 15000 * Math.pow(2, Math.min(3, sseErrorCountRef.current - 2)));
          sseReconnectTimerRef.current = window.setTimeout(() => {
            if (!isRelayUnmountedRef.current) {
              openSseStream();
            }
          }, backoffMs);
        }
        scheduleNextTelemetryPoll(5000);
      };
    } catch (err: any) {
      sseConnectedRef.current = false;
      setRelayStatusSafe('error');
      addRelayLog({
        type: 'PONG',
        summary: `SSE stream connection notice: ${err.message}`,
        status: 'error',
      });
    }
  };

  // WebSocket & Cloud Live Connection
  const connectLiveWebSocket = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (sseReconnectTimerRef.current !== null) {
      clearTimeout(sseReconnectTimerRef.current);
      sseReconnectTimerRef.current = null;
    }
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
    clearTelemetryPollTimer();
    sseConnectedRef.current = false;
    sseErrorCountRef.current = 0;

    setRelayStatusSafe('waiting_for_game');
    addRelayLog({
      type: 'PING',
      summary: `Connecting to Cloud Live Stream for Channel [${syncChannel}]...`,
      status: 'info',
    });

    openSseStream();
    scheduleNextTelemetryPoll(10000);
  };

  // Direct Local Bridge WebSocket (disabled by default since HTTP relay on localhost:3000 is active)
  const connectDirectLocalBridge = () => {
    // No-op: Live syncing is handled via /api/relay and SSE stream
  };

  const disconnectLiveWebSocket = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (localWsRef.current) {
      localWsRef.current.close();
      localWsRef.current = null;
    }
    if (sseReconnectTimerRef.current !== null) {
      clearTimeout(sseReconnectTimerRef.current);
      sseReconnectTimerRef.current = null;
    }
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
    sseConnectedRef.current = false;
    clearTelemetryPollTimer();
    setRelayStatusSafe('disconnected');
  };

  // Auto-connect to Cloud Live Stream and Direct Local Bridge on mount
  useEffect(() => {
    isRelayUnmountedRef.current = false;
    fetchLatestServerSnapshot(false);
    // Hydrate saved wallet balances from server cache (or seed server cache from localStorage if empty)
    apiFetch(`/api/relay/currencies?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((curData) => {
        if (!curData) return;
        const incoming = extractCurrenciesFromRelayPayload(curData);
        if (Object.keys(incoming).length > 0) {
          applyIncomingCurrencySnapshot(curData);
        } else {
          const localCur = loadSyncedCurrencies();
          if (Object.keys(localCur).length > 0) {
            apiFetch('/api/relay/currencies', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ currencies: localCur }),
            }).catch(() => {});
          }
        }
      })
      .catch(() => {});
    connectLiveWebSocket();
    connectDirectLocalBridge();

    const handleVisibilityPoll = () => {
      if (document.visibilityState === 'visible' && !isRelayUnmountedRef.current) {
        if (Date.now() - lastPollAtRef.current > 3000 && Date.now() >= rateLimitedUntilRef.current) {
          scheduleNextTelemetryPoll(250);
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityPoll);

    return () => {
      isRelayUnmountedRef.current = true;
      document.removeEventListener('visibilitychange', handleVisibilityPoll);
      disconnectLiveWebSocket();
    };
  }, [syncChannel, relayEndpoint]);

  // In-Game Simulation Trigger
  const handleTriggerSimulation = (presetId: string) => {
    setRelayStatusSafe('simulated');
    const preset = SIMULATION_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;

    if (preset.packets) {
      preset.packets.forEach((p) => handleLiveLootAction(p));
    }
    if (preset.consume) {
      handleLiveConsumeAction(preset.consume);
    }
    if (preset.loot) {
      handleLiveLootAction(preset.loot);
    }
    if (preset.move) {
      handleLiveMoveAction({
        itemId: preset.move.itemId,
        itemName: preset.move.itemName,
        quantity: preset.move.quantity,
        location: preset.move.sourceLocation,
        destinationLocation: preset.move.targetLocation,
      });
    }
  };

  const handleCustomSimulate = (
    itemPayload: InGameItemPayload,
    actionType: 'loot' | 'consume' | 'move'
  ) => {
    setRelayStatusSafe('simulated');
    if (actionType === 'loot') {
      handleLiveLootAction(itemPayload);
    } else if (actionType === 'consume') {
      handleLiveConsumeAction(itemPayload);
    } else if (actionType === 'move') {
      handleLiveMoveAction(itemPayload);
    }
  };

  // Universal text/JSON importer with intelligent parser and location mapping
  const handleImportRawInventory = (rawText: string): { success: boolean; count: number; error?: string } => {
    try {
      const trimmed = rawText.trim();
      let importedItems: {
        itemId?: number;
        name?: string;
        quantity: number;
        location: StorageLocation;
        isHQ: boolean;
        slotIndex?: number;
        armorySlot?: string;
        retainerId?: string;
        retainerName?: string;
        containerLabel?: string;
        rawPage?: number;
        rawContainerId?: number;
        rawLoc?: string | number;
      }[] = [];
      let isRetainerVisualSortedImport = false;
      const activeImportRetainerNames = loadRetainerNames();

      if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        const parsed = JSON.parse(trimmed);
        applyIncomingCurrencySnapshot(parsed);
        applyIncomingUnlockSnapshot(parsed);
        isRetainerVisualSortedImport = !Array.isArray(parsed) && parsed.retainerSortMode === 'visual_odr';
        if (parsed.character && parsed.character !== 'Warrior of Light') {
          setCharacter((prev) => {
            const rawImportLvl = Number(parsed.level ?? parsed.Level ?? parsed.activeJob?.level ?? 0);
            const importLvl = Number.isFinite(rawImportLvl) && rawImportLvl > 0 ? Math.floor(rawImportLvl) : 0;
            const existingLvl = Number(prev.activeJob?.level) > 0 ? Math.floor(Number(prev.activeJob.level)) : 0;
            const rawImportJob = parsed.job || parsed.Job || parsed.activeJob?.name;
            const nextJobName = rawImportJob ? formatJobName(rawImportJob) : (prev.activeJob?.name || '');
            return {
              ...prev,
              name: parsed.character || prev.name,
              server: parsed.world || prev.server,
              datacenter: resolveCanonicalDataCenter(
                parsed.world || prev.server,
                parsed.datacenter || parsed.DC || parsed.dc || prev.datacenter
              ),
              activeJob: {
                ...prev.activeJob,
                name: nextJobName,
                level: importLvl > 0 ? importLvl : existingLvl,
                role: nextJobName ? resolveJobRole(nextJobName, prev.activeJob?.role) : (prev.activeJob?.role || 'melee'),
              },
              lastSynced: new Date().toISOString(),
            };
          });
        }

        const retainerNameToLoc = new Map<string, StorageLocation>();
        const retainerIdToLoc = new Map<string, StorageLocation>();
        const claimedImportRetainers = new Set<number>();

        const incomingRetNames = !Array.isArray(parsed) ? (parsed.retainerNames || parsed.RetainerNames) : undefined;
        if (incomingRetNames && typeof incomingRetNames === 'object') {
          Object.entries(incomingRetNames).forEach(([k, v]) => {
            if (k.startsWith('retainer_') && typeof v === 'string' && v.trim()) {
              activeImportRetainerNames[k] = v.trim();
            }
          });
        }
        Object.entries(activeImportRetainerNames).forEach(([k, v]) => {
          if (k.startsWith('retainer_') && typeof v === 'string' && v.trim()) {
            const num = parseInt(k.replace('retainer_', ''), 10);
            if (!isNaN(num)) claimedImportRetainers.add(num);
            retainerNameToLoc.set(v.trim().toLowerCase(), k as StorageLocation);
          }
        });

        const parsedRetainers = !Array.isArray(parsed) ? (parsed.retainers || parsed.Retainers) : undefined;
        if (Array.isArray(parsedRetainers)) {
          parsedRetainers.forEach((ret: any, idx: number) => {
            if (!ret || typeof ret !== 'object' || idx >= 10) return;
            const locKey = `retainer_${idx + 1}` as StorageLocation;
            claimedImportRetainers.add(idx + 1);
            const rId = ret.retainerId ?? ret.RetainerId ?? ret.retainer_id ?? ret.id ?? ret.Id;
            if (rId !== undefined && rId !== null && String(rId).trim() && String(rId).trim() !== '0') {
              retainerIdToLoc.set(String(rId).trim().toLowerCase(), locKey);
            }
            const rName = typeof (ret.name ?? ret.Name ?? ret.retainerName ?? ret.RetainerName) === 'string'
              ? String(ret.name ?? ret.Name ?? ret.retainerName ?? ret.RetainerName).trim()
              : '';
            if (rName) {
              activeImportRetainerNames[locKey] = rName;
              retainerNameToLoc.set(rName.toLowerCase(), locKey);
            }
          });
        } else if (parsedRetainers && typeof parsedRetainers === 'object') {
          Object.entries(parsedRetainers).forEach(([key, ret]: [string, any], idx: number) => {
            if (idx >= 10) return;
            const explicitKeyMatch = key.trim().toLowerCase().match(/^retainer[\s_-]*([1-9]|10)$/);
            const retNum = explicitKeyMatch ? Number(explicitKeyMatch[1]) : idx + 1;
            const locKey = `retainer_${retNum}` as StorageLocation;
            claimedImportRetainers.add(retNum);
            const rId = ret && typeof ret === 'object' ? (ret.retainerId ?? ret.RetainerId ?? ret.retainer_id ?? ret.id ?? ret.Id) : undefined;
            if (rId !== undefined && rId !== null && String(rId).trim() && String(rId).trim() !== '0') {
              retainerIdToLoc.set(String(rId).trim().toLowerCase(), locKey);
            }
            const rName =
              ret && typeof ret === 'object' && typeof (ret.name ?? ret.Name ?? ret.retainerName ?? ret.RetainerName) === 'string'
                ? String(ret.name ?? ret.Name ?? ret.retainerName ?? ret.RetainerName).trim()
                : (!explicitKeyMatch ? key.trim() : '');
            if (rName) {
              activeImportRetainerNames[locKey] = rName;
              retainerNameToLoc.set(rName.toLowerCase(), locKey);
            }
          });
        }
        if (Object.keys(activeImportRetainerNames).length > 0) {
          saveRetainerNames(activeImportRetainerNames);
        }

        const allocateNextImportRetainerLoc = (): StorageLocation => {
          for (let i = 1; i <= 10; i++) {
            if (!claimedImportRetainers.has(i)) {
              claimedImportRetainers.add(i);
              return `retainer_${i}` as StorageLocation;
            }
          }
          return 'retainer_1';
        };

        const list = extractAllInventoryItems(parsed);
        list.forEach((entry) => {
          const rawId = entry.itemId ?? entry.ItemId ?? entry.item_id ?? entry.id ?? entry.Id ?? entry.rowId ?? entry.RowId;
          const rawName = entry.name ?? entry.Name ?? entry.itemName ?? entry.ItemName ?? entry.item_name ?? entry.english ?? entry.English;
          const rawCount = entry.quantity ?? entry.Quantity ?? entry.count ?? entry.Count ?? entry.qty ?? entry.Qty ?? entry.amount ?? entry.Amount ?? 1;
          const rawCidVal = entry.containerId ?? entry.ContainerId ?? entry.container_id ?? entry.inventoryType ?? entry.InventoryType;
          const rawContainerId = rawCidVal !== undefined && rawCidVal !== null && rawCidVal !== '' ? Number(rawCidVal) : NaN;
          const rawLoc =
            entry.location ??
            entry.Location ??
            entry.container ??
            entry.Container ??
            entry.bag ??
            entry.Bag ??
            entry.inventoryType ??
            entry.InventoryType ??
            entry.tab ??
            entry.Tab ??
            entry.storage ??
            entry.Storage ??
            entry.holder ??
            entry.Holder ??
            entry.retainerName ??
            entry.RetainerName ??
            entry.retainer ??
            entry.Retainer ??
            (isNaN(rawContainerId) ? undefined : rawContainerId);
          const rawSlot =
            entry.slot ??
            entry.Slot ??
            entry.bagSlot ??
            entry.BagSlot ??
            entry.slotIndex ??
            entry.SlotIndex ??
            entry.index ??
            entry.Index;
          const parsedSlot =
            typeof rawSlot === 'number'
              ? rawSlot
              : rawSlot !== undefined && rawSlot !== null && rawSlot !== '' && !isNaN(parseInt(String(rawSlot), 10))
                ? parseInt(String(rawSlot), 10)
                : undefined;
          const rawPageVal = entry.page ?? entry.Page;
          const parsedPage =
            typeof rawPageVal === 'number'
              ? rawPageVal
              : rawPageVal !== undefined && rawPageVal !== null && rawPageVal !== '' && !isNaN(parseInt(String(rawPageVal), 10))
                ? parseInt(String(rawPageVal), 10)
                : undefined;
          const rawHQ = !!(
            entry.isHQ ??
            entry.isHq ??
            entry.IsHq ??
            entry.IsHQ ??
            entry.hq ??
            entry.Hq ??
            entry.highQuality ??
            entry.HighQuality
          );
          const rawRetainerId = entry.retainerId ?? entry.RetainerId ?? entry.retainer_id ?? entry.retainerIndex ?? entry.RetainerIndex;
          let resolvedLoc = parseStorageLocation(rawLoc, parsedSlot, isNaN(rawContainerId) ? undefined : rawContainerId, rawRetainerId);
          const entryRetainerName =
            typeof (entry.retainerName ?? entry.RetainerName) === 'string'
              ? String(entry.retainerName ?? entry.RetainerName).trim()
              : undefined;

          const explicitRetFromMap = resolveExplicitRetainerRef(rawRetainerId, retainerIdToLoc);
          let resolvedImportRetId: string | undefined = explicitRetFromMap;
          if (resolvedLoc === 'retainer_equipped') {
            if (entryRetainerName && retainerNameToLoc.has(entryRetainerName.toLowerCase())) {
              resolvedImportRetId = retainerNameToLoc.get(entryRetainerName.toLowerCase())!;
            } else if (!resolvedImportRetId && rawRetainerId !== undefined && rawRetainerId !== null && String(rawRetainerId).trim() && String(rawRetainerId).trim() !== '0') {
              const retIdKey = String(rawRetainerId).trim().toLowerCase();
              const directMatch = retIdKey.match(/^retainer[\s_-]*([1-9]|10)$/);
              if (directMatch) resolvedImportRetId = `retainer_${directMatch[1]}`;
              else if (/^(?:[1-9]|10)$/.test(retIdKey)) resolvedImportRetId = `retainer_${retIdKey}`;
            }
          } else if (entryRetainerName && retainerNameToLoc.has(entryRetainerName.toLowerCase())) {
            resolvedLoc = retainerNameToLoc.get(entryRetainerName.toLowerCase())!;
          } else if (explicitRetFromMap) {
            resolvedLoc = explicitRetFromMap;
          } else if (resolvedLoc.startsWith('retainer_') && rawRetainerId !== undefined && rawRetainerId !== null && String(rawRetainerId).trim() && String(rawRetainerId).trim() !== '0') {
            const retIdKey = String(rawRetainerId).trim().toLowerCase();
            const isPageOnlyLoc =
              getRetainerPageInfo(isNaN(rawContainerId) ? undefined : rawContainerId, rawLoc) !== null &&
              !/^retainer[\s_-]*([1-9]|10)$/i.test(String(rawLoc ?? '').trim());
            const assignedLoc = isPageOnlyLoc ? allocateNextImportRetainerLoc() : resolvedLoc;
            const retNumMatch = assignedLoc.match(/^retainer_(\d+)$/);
            if (retNumMatch) claimedImportRetainers.add(Number(retNumMatch[1]));
            retainerIdToLoc.set(retIdKey, assignedLoc);
            resolvedLoc = assignedLoc;
          }

          if (rawId || rawName) {
            const finalRetainerName =
              entryRetainerName ||
              (resolvedLoc === 'retainer_equipped' && resolvedImportRetId
                ? activeImportRetainerNames[resolvedImportRetId]
                : resolvedLoc.startsWith('retainer_')
                  ? activeImportRetainerNames[resolvedLoc]
                  : undefined);
            importedItems.push({
              itemId: typeof rawId === 'number' ? rawId : parseInt(String(rawId), 10) || undefined,
              name: rawName,
              quantity: Math.max(1, typeof rawCount === 'number' ? rawCount : parseInt(String(rawCount), 10) || 1),
              location: resolvedLoc,
              isHQ: rawHQ,
              slotIndex: parsedSlot,
              armorySlot: entry.armorySlot || entry.ArmorySlot || entry.compartment || entry.Compartment,
              retainerId: resolvedImportRetId,
              retainerName: finalRetainerName,
              containerLabel:
                entry.containerLabel ||
                entry.ContainerLabel ||
                (resolvedLoc === 'retainer_equipped' && finalRetainerName ? `${finalRetainerName} (Equipped)` : undefined),
              rawPage: parsedPage,
              rawContainerId: isNaN(rawContainerId) ? undefined : rawContainerId,
              rawLoc,
            });
          }
        });
      } else {
        // Parse CSV, TSV, Allagan Tools exported rows, or line-by-line format
        const lines = trimmed.split('\n');
        
        let headerCols: string[] = [];
        let nameIdx = -1;
        let idIdx = -1;
        let qtyIdx = -1;
        let locIdx = -1;
        let slotIdx = -1;
        let hqIdx = -1;

        lines.forEach((line) => {
          const l = line.trim();
          if (!l) return;

          // Check if this line is a CSV/TSV header row
          const lower = l.toLowerCase();
          if (
            (lower.includes('name') || lower.includes('item') || lower.includes('itemid') || lower.includes('quantity')) &&
            (l.includes(',') || l.includes('\t') || l.includes(';'))
          ) {
            const delim = l.includes('\t') ? '\t' : l.includes(';') ? ';' : ',';
            const headers = l.split(delim).map((h) => h.replace(/^["']|["']$/g, '').trim().toLowerCase());
            
            headers.forEach((h, idx) => {
              if (h === 'name' || h === 'item name' || h === 'item' || h === 'itemname' || h === 'english') nameIdx = idx;
              else if (h === 'id' || h === 'item id' || h === 'itemid' || h === 'rowid') idIdx = idx;
              else if (h === 'qty' || h === 'quantity' || h === 'count' || h === 'amount') qtyIdx = idx;
              else if (h === 'location' || h === 'container' || h === 'bag' || h === 'holder' || h === 'inventory' || h === 'tab' || h === 'retainer' || h === 'storage') locIdx = idx;
              else if (h === 'slot' || h === 'slotindex' || h === 'bagslot' || h === 'index') slotIdx = idx;
              else if (h === 'hq' || h === 'ishq' || h === 'is hq' || h === 'high quality') hqIdx = idx;
            });

            if (nameIdx !== -1 || idIdx !== -1 || qtyIdx !== -1) {
              headerCols = headers;
              return; // Skip processing the header row as an item
            }
          }

          // Parse CSV/TSV data row
          if (l.includes(',') || l.includes('\t') || l.includes(';')) {
            const delim = l.includes('\t') ? '\t' : l.includes(';') ? ';' : ',';
            // Parse with quote safety
            const parts: string[] = [];
            let inQuotes = false;
            let current = '';
            for (let c = 0; c < l.length; c++) {
              const char = l[c];
              if (char === '"' || char === "'") {
                inQuotes = !inQuotes;
              } else if (char === delim && !inQuotes) {
                parts.push(current.trim().replace(/^["']|["']$/g, ''));
                current = '';
              } else {
                current += char;
              }
            }
            parts.push(current.trim().replace(/^["']|["']$/g, ''));

            let itemName = '';
            let itemId: number | undefined;
            let qty = 1;
            let rawLocationStr: string | undefined;
            let rawSlotNum: number | undefined;
            let isHQ = false;

            // If header was detected, use column indexes
            if (headerCols.length > 0) {
              if (nameIdx !== -1 && parts[nameIdx]) itemName = parts[nameIdx];
              if (idIdx !== -1 && parts[idIdx]) itemId = parseInt(parts[idIdx]);
              if (qtyIdx !== -1 && parts[qtyIdx]) qty = parseInt(parts[qtyIdx]) || 1;
              if (locIdx !== -1 && parts[locIdx]) rawLocationStr = parts[locIdx];
              if (slotIdx !== -1 && parts[slotIdx]) rawSlotNum = parseInt(parts[slotIdx]);
              if (hqIdx !== -1 && parts[hqIdx]) {
                const hqVal = parts[hqIdx].toLowerCase();
                isHQ = hqVal === 'true' || hqVal === '1' || hqVal === 'hq' || hqVal === 'yes';
              }
            } else {
              // Heuristic scanning: explicitly ignore boolean keywords
              for (const part of parts) {
                const pLower = part.toLowerCase();
                if (
                  pLower === 'false' ||
                  pLower === 'none' ||
                  pLower === 'null' ||
                  pLower === '0' ||
                  pLower === 'n/a'
                ) {
                  continue;
                }
                if (pLower === 'true' || pLower === 'hq' || pLower === 'yes') {
                  isHQ = true;
                  continue;
                }

                // Check location indicators
                if (
                  pLower.includes('retainer') ||
                  pLower.includes('saddlebag') ||
                  pLower.includes('chocobo') ||
                  pLower.includes('bag') ||
                  pLower.includes('armoury') ||
                  pLower.includes('armory') ||
                  pLower.includes('free company') ||
                  pLower.includes('fc') ||
                  pLower.includes('dresser') ||
                  pLower.includes('inventory')
                ) {
                  rawLocationStr = part;
                  continue;
                }

                // Check numeric ID vs Quantity vs Slot
                const num = parseInt(part);
                if (!isNaN(num) && String(num) === part) {
                  if (num > 1000 && !itemId) {
                    itemId = num;
                  } else if (!qty || qty === 1) {
                    qty = num;
                  }
                  continue;
                }

                // Legitimate item name string (not boolean)
                if (
                  part.length >= 2 &&
                  isNaN(Number(part)) &&
                  pLower !== 'false' &&
                  pLower !== 'true' &&
                  !itemName
                ) {
                  itemName = part;
                }
              }
            }

            const loc = parseStorageLocation(rawLocationStr, rawSlotNum);

            // Reject if name is still 'false' or 'true'
            if (itemName.toLowerCase() === 'false' || itemName.toLowerCase() === 'true') {
              itemName = '';
            }

            if (itemName || itemId) {
              const hasSpecificName = itemName && itemName.trim() !== '' && !itemName.startsWith('Item #');
              const dbMatch = hasSpecificName
                ? FFXIV_DATABASE.find((i) => i.name.toLowerCase() === itemName.toLowerCase())
                : itemId
                ? FFXIV_DATABASE.find((i) => i.id === itemId)
                : null;

              const finalName = dbMatch ? dbMatch.name : (itemName || `Item #${itemId}`);
              if (finalName.toLowerCase() !== 'false' && finalName.toLowerCase() !== 'true') {
                importedItems.push({
                  itemId: dbMatch ? dbMatch.id : (itemId || Math.floor(10000 + Math.random() * 80000)),
                  name: finalName,
                  quantity: Math.max(1, qty),
                  location: loc,
                  isHQ,
                  slotIndex: rawSlotNum !== undefined && !isNaN(rawSlotNum) ? rawSlotNum : undefined,
                  retainerName: loc.startsWith('retainer_') && rawLocationStr && !/^retainer[\s_-]*\d+$/i.test(rawLocationStr.trim()) ? rawLocationStr.trim() : undefined,
                });
                return;
              }
            }
          }

          // Fallback line regex (e.g. "Wings of Resolve Totem x99 [Bag 2]" or "Mythrite Sand: 15 [Retainer 1]")
          const match = l.match(/^(.+?)(?:\s*[xX:]\s*|\s+)(\d+)(?:\s*\(?(HQ)\)?)?(?:\s*\[(.+?)\])?$/i);
          if (match) {
            const rawName = match[1].trim();
            if (rawName.toLowerCase() !== 'false' && rawName.toLowerCase() !== 'true') {
              const count = parseInt(match[2]);
              const isHQ = !!match[3];
              const locStr = match[4];
              const dbMatch = FFXIV_DATABASE.find((i) => i.name.toLowerCase() === rawName.toLowerCase());
              importedItems.push({
                itemId: dbMatch ? dbMatch.id : Math.floor(10000 + Math.random() * 80000),
                name: dbMatch ? dbMatch.name : rawName,
                quantity: Math.max(1, count),
                location: locStr ? parseStorageLocation(locStr) : 'inventory_1',
                isHQ,
              });
            }
          }
        });
      }

      if (importedItems.length === 0) {
        return { success: false, count: 0, error: 'Could not find valid items in the pasted text.' };
      }

      // Pre-pass retainer slot stats for 7-page (10000..10006 -> 0..174) & 1-based (1..175) normalization
      const importRetainerStats = new Map<StorageLocation, RetainerSlotStats>();
      importedItems.forEach((it) => {
        if (!it.location.startsWith('retainer_') || it.location === 'retainer_equipped') return;
        if (!importRetainerStats.has(it.location)) {
          importRetainerStats.set(it.location, {
            minSlot: Infinity,
            maxSlot: -Infinity,
            hasZeroSlot: false,
            pages: new Set<number>(),
            rawSlots: new Set<number>(),
            hasDuplicateRawSlot: false,
            minExplicitPage: Infinity,
            hasExplicitPageZero: false,
          });
        }
        const meta = importRetainerStats.get(it.location)!;
        if (typeof it.slotIndex === 'number' && !isNaN(it.slotIndex)) {
          if (it.slotIndex === 0) meta.hasZeroSlot = true;
          if (it.slotIndex < meta.minSlot) meta.minSlot = it.slotIndex;
          if (it.slotIndex > meta.maxSlot) meta.maxSlot = it.slotIndex;
          if (meta.rawSlots.has(it.slotIndex)) meta.hasDuplicateRawSlot = true;
          meta.rawSlots.add(it.slotIndex);
        }
        const pageInfo = getRetainerPageInfo(it.rawContainerId, it.rawLoc);
        if (pageInfo) {
          meta.pages.add(pageInfo.pageIndex);
        }
        if (typeof it.rawPage === 'number' && !isNaN(it.rawPage)) {
          if (it.rawPage === 0) meta.hasExplicitPageZero = true;
          if (it.rawPage < meta.minExplicitPage) meta.minExplicitPage = it.rawPage;
        }
      });

      // Format clean inventory snapshot
      const rawFormatted: InventorySlot[] = importedItems.map((it, idx) => {
        const rawId = it.itemId || 1;
        const isHQ = it.isHQ || rawId > 1000000;
        const cleanId = rawId > 1000000 ? rawId % 1000000 : rawId;
        const itemObj = resolveItemSynchronous(cleanId, it.name, isHQ);
        let normalizedSlot = it.slotIndex;
        if (
          typeof normalizedSlot === 'number' &&
          !isNaN(normalizedSlot) &&
          it.location.startsWith('retainer_') &&
          it.location !== 'retainer_equipped'
        ) {
          const meta = importRetainerStats.get(it.location);
          const pageInfo = getRetainerPageInfo(it.rawContainerId, it.rawLoc);
          normalizedSlot = normalizeRetainerSlotIndex(
            normalizedSlot,
            pageInfo,
            it.rawPage,
            meta,
            isRetainerVisualSortedImport
          );
        }
        return {
          id:
            it.location === 'retainer_equipped'
              ? `import-${it.location}-${it.retainerId || it.retainerName || 'ret'}-${cleanId}-${isHQ ? 'hq' : 'nq'}-${normalizedSlot ?? idx}`
              : `import-${it.location}-${cleanId}-${isHQ ? 'hq' : 'nq'}-${normalizedSlot ?? idx}`,
          itemId: cleanId,
          item: itemObj,
          quantity: Math.min(9999, Math.max(1, it.quantity)),
          location: it.location,
          slotIndex: normalizedSlot,
          armorySlot: it.armorySlot,
          retainerId: it.retainerId,
          retainerName: it.retainerName,
          containerLabel: it.containerLabel,
          isHQ: isHQ,
          lastUpdated: new Date().toISOString(),
        };
      });

      const formatted = sanitizeInventorySlots(
        rawFormatted,
        activeImportRetainerNames,
        { isRetainerVisualSorted: isRetainerVisualSortedImport }
      );

      const importedLocs = Array.from(new Set(formatted.map((s) => s.location)));
      touchContainerTimestamps(['all', ...importedLocs]);

      const importTs = Date.now();
      lastAppliedSnapshotTimeRef.current = Math.max(lastAppliedSnapshotTimeRef.current, importTs);
      lastAppliedPayloadFingerprintRef.current = '';
      safeSetItem(LAST_SNAPSHOT_TS_KEY, String(lastAppliedSnapshotTimeRef.current));

      inventoryRef.current = formatted;
      setInventory(formatted);
      saveInventoryToStorage(formatted);
      importedLocs.forEach((l) => seenContainerBaselinesRef.current.add(l));
      const importCharKey =
        activeSyncCharacterKeyRef.current ||
        buildInventoryBaselineCharacterKey({
          characterId: characterRef.current?.id,
          name: characterRef.current?.name,
          world: characterRef.current?.server,
        });
      if (importCharKey) {
        const importContainers = new Set(formatted.map((s) => getInventorySlotBaselineContainerKey(s)));
        const { globalTotals, containerTotals } = computeInventoryBaselineTotals(formatted, importContainers);
        saveCharacterInventoryBaseline({
          characterKey: importCharKey,
          baselinedContainers: Array.from(importContainers),
          globalTotals,
          containerTotals,
          establishedAt: importTs,
          updatedAt: importTs,
        });
        saveInventoryOwnerKey(importCharKey);
      }

      // Background asynchronous enrichment for market prices, real names, and icons
      enrichInventoryItems(formatted, (enriched) => {
        setInventory(enriched);
        saveInventoryToStorage(enriched);
      });

      triggerLootToast({
        type: 'loot',
        title: `⚡ Imported ${formatted.length} Items`,
        description: `Your bags have been populated with ${formatted.length} items.`,
        icon: formatted[0]?.item?.icon || 'https://assets.gamerescape.com/ffxiv/icons/020000/020001.png',
        quantity: formatted.length,
      });

      addRelayLog({
        type: 'FULL_SYNC',
        summary: `📋 Clipboard/File Import: Loaded ${formatted.length} active inventory items!`,
        status: 'success',
      });

      lastInGameActivityTimeRef.current = Date.now();
      updateConnectionTelemetry('in_game_active', true);

      // Auto update attached file metadata
      setAttachedFile((prev) => {
        const updated: AttachedFileInfo = {
          name: prev?.name || 'inventory.json',
          itemCount: formatted.length,
          lastSyncedAt: Date.now(),
          characterName: character.name,
          worldName: character.server,
        };
        safeSetItem('ffxiv_attached_file_info', JSON.stringify(updated));
        return updated;
      });

      return { success: true, count: importedItems.length };
    } catch (e) {
      return { success: false, count: 0, error: (e as Error).message };
    }
  };

  const handlePasteFromClipboard = async (): Promise<{ success: boolean; count: number; error?: string }> => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text || text.trim().length === 0) {
        return {
          success: false,
          count: 0,
          error: 'Clipboard is empty. Make sure the Dalamud plugin is enabled in FFXIV.',
        };
      }
      return handleImportRawInventory(text);
    } catch (e: any) {
      return {
        success: false,
        count: 0,
        error: `Could not read system clipboard (${e.message}). You can also press Ctrl+V directly on the web page.`,
      };
    }
  };

  const BRIDGE_ONLINE_INTERVAL_MS = 2000;
  const BRIDGE_BACKOFF_DELAYS_MS = [3000, 10000, 30000, 60000];
  const MAX_CONSECUTIVE_BRIDGE_FAILURES = 3;

  const clearBridgeTimer = useCallback(() => {
    if (bridgeTimerRef.current !== null) {
      clearTimeout(bridgeTimerRef.current);
      bridgeTimerRef.current = null;
    }
  }, []);

  // Direct Local Bridge probe (http://127.0.0.1:48921/) for zero-config real-time sync
  const probeLocalPluginBridge = async (
    forcePushToServer: boolean = false
  ): Promise<'ok' | 'failed' | 'busy'> => {
    if (isProbingBridgeRef.current) return 'busy';
    isProbingBridgeRef.current = true;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    try {
      const controller = new AbortController();
      timeoutId = setTimeout(() => controller.abort(), 1400);
      const res = await fetch('http://127.0.0.1:48921/', {
        signal: controller.signal,
        mode: 'cors',
      });
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      if (!res.ok) {
        consecutiveBridgeFailuresRef.current += 1;
        return 'failed';
      }

      const data = await res.json();
      consecutiveBridgeFailuresRef.current = 0;
      setBridgePollingPausedSafe(false);

      if (data) {
        const bridgePluginVer = String(data.pluginVersion || data.PluginVersion || '').trim();
        if (bridgePluginVer) {
          setConnectedPluginVersion((prev) => (prev === bridgePluginVer ? prev : bridgePluginVer));
        }
        applyIncomingCurrencySnapshot(data);
        applyIncomingUnlockSnapshot(data);
      }
      const bridgePacketType = String(data?.type || data?.Type || 'FULL_SYNC').toUpperCase();
      const isFullBridgeSync = bridgePacketType === 'FULL_SYNC' || bridgePacketType === 'INVENTORY_SNAPSHOT';
      if (data && Array.isArray(data.items) && (data.items.length > 0 || isFullBridgeSync)) {
        const snapTime = Number(data.timestamp || Date.now());
        lastInGameActivityTimeRef.current = Date.now();
        updateConnectionTelemetry('in_game_active', true);

        const bridgeFingerprint = computeSnapshotPayloadFingerprint(data);
        const incomingBridgeLevel = Number(data.level ?? data.Level ?? data.jobLevel ?? data.activeJob?.level ?? 0) || 0;
        const needsCharacterLevelSync =
          incomingBridgeLevel > 0 &&
          !(Number(characterRef.current?.activeJob?.level) > 0);
        const isUnchangedBridgePayload =
          hasLoadedInitialInventoryRef.current &&
          !needsCharacterLevelSync &&
          bridgeFingerprint !== '' &&
          bridgeFingerprint === lastAppliedPayloadFingerprintRef.current;

        if (isUnchangedBridgePayload && !forcePushToServer) {
          if (snapTime > lastAppliedSnapshotTimeRef.current) {
            lastAppliedSnapshotTimeRef.current = snapTime;
            safeSetItem(LAST_SNAPSHOT_TS_KEY, String(snapTime));
          }
        } else if (snapTime > lastAppliedSnapshotTimeRef.current || forcePushToServer || needsCharacterLevelSync) {
          if ((snapTime > lastAppliedSnapshotTimeRef.current || needsCharacterLevelSync) && !isUnchangedBridgePayload) {
            lastAppliedSnapshotTimeRef.current = Math.max(lastAppliedSnapshotTimeRef.current, snapTime);
            applyFullInventorySnapshot(data, 'Dalamud Live Bridge (127.0.0.1:48921)', {
              replaceAlwaysLoaded: isFullBridgeSync,
            });
          }
          // Also forward to backend relay so server-side item metadata enrichment stays warm
          fetch('/api/relay/push', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          }).catch(() => {});
        }
      }
      return 'ok';
    } catch {
      consecutiveBridgeFailuresRef.current += 1;
      return 'failed';
    } finally {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
      isProbingBridgeRef.current = false;
    }
  };

  const scheduleNextBridgeProbe = useCallback(
    (delayMs: number) => {
      clearBridgeTimer();
      if (isBridgeUnmountedRef.current || isBridgePausedRef.current) return;
      bridgeTimerRef.current = window.setTimeout(() => {
        void runBridgeProbeCycleRef.current?.(false);
      }, delayMs);
    },
    [clearBridgeTimer]
  );

  const runBridgeProbeCycle = async (forcePushToServer: boolean = false) => {
    if (isBridgeUnmountedRef.current) return;
    const outcome = await probeLocalPluginBridge(forcePushToServer);
    if (isBridgeUnmountedRef.current) return;

    if (outcome === 'busy') {
      if (!isBridgePausedRef.current && bridgeTimerRef.current === null) {
        scheduleNextBridgeProbe(1500);
      }
      return;
    }

    if (outcome === 'ok') {
      scheduleNextBridgeProbe(BRIDGE_ONLINE_INTERVAL_MS);
      return;
    }

    const failures = consecutiveBridgeFailuresRef.current;
    if (failures >= MAX_CONSECUTIVE_BRIDGE_FAILURES) {
      setBridgePollingPausedSafe(true);
      clearBridgeTimer();
      if (isGameRunningRef.current && Date.now() - lastInGameActivityTimeRef.current >= 6000) {
        updateConnectionTelemetry('waiting_for_game', false);
      }
      return;
    }

    const backoffIdx = Math.min(
      Math.max(0, failures - 1),
      BRIDGE_BACKOFF_DELAYS_MS.length - 1
    );
    scheduleNextBridgeProbe(BRIDGE_BACKOFF_DELAYS_MS[backoffIdx]);
  };

  runBridgeProbeCycleRef.current = runBridgeProbeCycle;

  const handleReconnectLocalBridge = useCallback(async () => {
    if (isBridgeUnmountedRef.current) return;
    clearBridgeTimer();
    consecutiveBridgeFailuresRef.current = 0;
    setBridgePollingPausedSafe(false);
    setBridgeReconnectingSafe(true);
    try {
      await runBridgeProbeCycleRef.current?.(true);
    } finally {
      setBridgeReconnectingSafe(false);
    }
  }, [clearBridgeTimer, setBridgePollingPausedSafe, setBridgeReconnectingSafe]);

  // Keep hasLoadedInitialInventoryRef in sync with inventory state
  useEffect(() => {
    hasLoadedInitialInventoryRef.current = inventory.length > 0;
  }, [inventory.length]);

  // Global window paste listener: allows quick Ctrl+V of JSON/CSV inventory anywhere in the app
  useEffect(() => {
    const handleGlobalPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      const pastedText = e.clipboardData?.getData('text');
      if (pastedText && (pastedText.includes('{') || pastedText.includes('[') || pastedText.includes('itemId') || pastedText.includes('itemName'))) {
        const res = handleImportRawInventory(pastedText);
        if (res.success) {
          e.preventDefault();
        }
      }
    };

    window.addEventListener('paste', handleGlobalPaste);
    return () => {
      window.removeEventListener('paste', handleGlobalPaste);
    };
  }, []);

  // Automatic real-time polling of the headless Dalamud Local Bridge (http://127.0.0.1:48921/)
  // Uses exponential backoff on connection failure and auto-pauses after 3 consecutive refusals.
  useEffect(() => {
    isBridgeUnmountedRef.current = false;
    consecutiveBridgeFailuresRef.current = 0;
    isBridgePausedRef.current = false;
    void runBridgeProbeCycleRef.current?.(false);

    const triggerResumeRetryIfPaused = () => {
      if (isBridgeUnmountedRef.current || !isBridgePausedRef.current) return;
      const now = Date.now();
      if (now - lastResumeRetryAtRef.current < 1000) return;
      lastResumeRetryAtRef.current = now;
      void handleReconnectLocalBridge();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        triggerResumeRetryIfPaused();
      }
    };

    const handleWindowFocus = () => {
      triggerResumeRetryIfPaused();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      isBridgeUnmountedRef.current = true;
      clearBridgeTimer();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [clearBridgeTimer, handleReconnectLocalBridge]);

  // Inventory Slot Handlers
  const handleUpdateSlotQuantity = useCallback((slotId: string, delta: number) => {
    setInventory((prev) =>
      prev.map((slot) => {
        if (slot.id === slotId) {
          const newQty = Math.max(0, slot.quantity + delta);
          return {
            ...slot,
            quantity: newQty,
            lastUpdated: new Date().toISOString(),
          };
        }
        return slot;
      })
    );
  }, []);

  const handleSetSlotQuantity = useCallback((slotId: string, quantity: number) => {
    setInventory((prev) =>
      prev.map((slot) => {
        if (slot.id === slotId) {
          return {
            ...slot,
            quantity: Math.max(0, quantity),
            lastUpdated: new Date().toISOString(),
          };
        }
        return slot;
      })
    );
  }, []);

  const handleMoveLocation = useCallback((slotId: string, newLocation: StorageLocation) => {
    setInventory((prev) =>
      prev.map((slot) => {
        if (slot.id === slotId) {
          return { ...slot, location: newLocation };
        }
        return slot;
      })
    );
  }, []);

  const handleDeleteSlot = useCallback((slotId: string) => {
    setInventory((prev) => prev.filter((slot) => slot.id !== slotId));
  }, []);

  const handleUpdateInventorySlot = useCallback((updatedSlot: InventorySlot) => {
    setInventory((prev) =>
      prev.map((s) => (s.id === updatedSlot.id ? updatedSlot : s))
    );
  }, []);

  const openInspectItem = useCallback(
    (item: FFXIVItem, slot: InventorySlot | null = null, fromItemLookup = false) => {
      setSelectedInspectItem({ item, slot, ...(fromItemLookup ? { fromItemLookup: true } : {}) });
      setTopInspectorModal('item');
    },
    []
  );

  const openInspectFieldAction = useCallback((target: InspectedFieldActionTarget) => {
    setInspectedFieldAction(target);
    setTopInspectorModal('field_action');
  }, []);

  const handleSelectInspectItem = useCallback(
    (item: FFXIVItem, slot: InventorySlot | null = null, fromItemLookup = false) => {
      openInspectItem(item, slot, fromItemLookup);
    },
    [openInspectItem]
  );

  const handleOpenLiveRelay = useCallback(() => {
    setIsLiveRelayOpen(true);
  }, []);

  const handleApplyMarketPrices = useCallback(
    (priceMap: Record<number, UniversalisPriceEntry>) => {
      if (!priceMap || Object.keys(priceMap).length === 0) return;
      setInventory((prev) => {
        let changed = false;
        const next = prev.map((slot) => {
          const itemId = slot.itemId || slot.item.id;
          const entry = priceMap[itemId];
          if (!entry) return slot;

          const nextIsTradable = entry.isTradable;
          const priceInfo = nextIsTradable
            ? getEffectiveMarketPriceInfo(entry, slot.isHQ, character.server || '')
            : { price: 0, worldName: null, isHomeWorld: false };
          const nextGil = priceInfo.price;
          const nextWorld =
            nextIsTradable && nextGil > 0
              ? resolveValidWorldName(priceInfo.worldName) || undefined
              : undefined;
          const existingMb = slot.item.utility?.marketBoard;
          const prevGil = existingMb?.marketEstimateGil || 0;
          const prevWorld = existingMb?.marketWorldName || '';
          const prevTradable = existingMb?.isTradable !== false;
          const prevLive = Boolean(existingMb?.isLiveUniversalis);
          const nextLive = nextIsTradable && nextGil > 0;

          if (
            prevGil === nextGil &&
            prevWorld === (nextWorld || '') &&
            prevTradable === nextIsTradable &&
            prevLive === nextLive
          ) {
            return slot;
          }

          changed = true;
          return {
            ...slot,
            item: {
              ...slot.item,
              utility: {
                ...slot.item.utility,
                isUntradable: !nextIsTradable,
                marketBoard: {
                  ...existingMb,
                  isTradable: nextIsTradable,
                  marketEstimateGil: nextGil,
                  marketWorldName: nextWorld,
                  isLiveUniversalis: nextLive,
                },
              },
            },
          };
        });
        return changed ? next : prev;
      });
    },
    [character.server]
  );

  const handleApplyNpcSellPrices = useCallback((npcPricesByItemId: Record<number, number>) => {
    if (!npcPricesByItemId || Object.keys(npcPricesByItemId).length === 0) return;
    setInventory((prev) => {
      let changed = false;
      const next = prev.map((slot) => {
        const itemId = slot.itemId || slot.item.id;
        const fetchedVendor = npcPricesByItemId[itemId];
        if (
          typeof fetchedVendor !== 'number' ||
          !Number.isFinite(fetchedVendor) ||
          fetchedVendor <= 0
        ) {
          return slot;
        }
        const isUnsellable = isVendorUnsellableItem(
          slot.item.name,
          slot.item.category,
          undefined,
          undefined,
          Boolean(slot.item.utility?.isUntradable) ||
            slot.item.utility?.marketBoard?.isTradable === false,
          slot.item.description
        );
        if (isUnsellable) return slot;

        const roundedVendor = Math.round(fetchedVendor);
        const existingMb = slot.item.utility?.marketBoard;
        const prevVendor = existingMb?.vendorSellPrice || 0;
        if (prevVendor === roundedVendor) return slot;

        changed = true;
        return {
          ...slot,
          item: {
            ...slot.item,
            utility: {
              ...slot.item.utility,
              marketBoard: {
                isTradable: existingMb?.isTradable !== false && !slot.item.utility?.isUntradable,
                ...existingMb,
                vendorSellPrice: roundedVendor,
              },
            },
          },
        };
      });
      return changed ? next : prev;
    });
  }, []);

  const handleEnrichAndFixAll = useCallback(() => {
    enrichInventoryItems(inventoryRef.current, (updated) => {
      inventoryRef.current = updated;
      setInventory(updated);
      saveInventoryToStorage(updated);
    }, character.datacenter);
    triggerLootToast({
      type: 'loot',
      title: 'Auto-Resolved Item Names',
      description: 'Looked up all placeholder and missing items in the Eorzean database.',
    });
  }, [character.datacenter]);

  const handlePasteFromClipboardRef = useRef(handlePasteFromClipboard);
  handlePasteFromClipboardRef.current = handlePasteFromClipboard;
  const handlePasteFromClipboardStable = useCallback(
    () => handlePasteFromClipboardRef.current(),
    []
  );

  const handleImportRawInventoryRef = useRef(handleImportRawInventory);
  handleImportRawInventoryRef.current = handleImportRawInventory;
  const handleImportRawInventoryStable = useCallback(
    (rawText: string) => handleImportRawInventoryRef.current(rawText),
    []
  );

  const handleQuickJumpSlot = useCallback((slot: InventorySlot) => {
    setQuickJumpRequest({ slotId: slot.id, nonce: Date.now() });
  }, []);

  const handleDetachFile = () => {
    setAttachedFile(null);
    safeSetItem('ffxiv_attached_file_info', '');
  };

  const handleTriggerGamePulse = () => {
    lastInGameActivityTimeRef.current = Date.now();
    updateConnectionTelemetry('in_game_active', true);
  };

  const isPluginOutdated = Boolean(
    connectedPluginVersion &&
      compareSemVer(connectedPluginVersion, appVersion) < 0
  );

  return (
    <ViewDensityProvider>
    <div
      className={`h-screen overflow-hidden flex flex-col p-2.5 relative transition-colors duration-200 ${
        isDarkMode ? 'bg-[#070c12] text-slate-100' : 'bg-[#F8FAFC] text-slate-900'
      }`}
    >
      <RpgFrame
        id="app-shell-frame"
        isDarkMode={isDarkMode}
        className="flex-1 min-h-0 flex flex-col"
      >

      {/* Unified Static Application Header, Global Search, Character Status & Window Controls */}
      <Header
        character={character}
        inventory={inventory}
        equippedTitle={headerEquippedTitle}
        onNavigateToTitles={() => setActiveTab('titles')}
        onNavigateToGear={() => setActiveTab('gear')}
        onNavigateToInventory={() => setActiveTab('inventory')}
        onNavigateToGlamour={() => setActiveTab('glamour')}
        onSelectLocation={setSelectedLocation}
        onQuickJumpSlot={handleQuickJumpSlot}
        onSelectItem={handleSelectInspectItem}
        onOpenShareCard={() => setIsShareCardOpen(true)}
        releaseInfo={releaseInfo}
        updaterStatus={updaterStatus}
        onOpenUpdateModal={handleOpenUpdateModal}
        isMobileNavOpen={isMobileNavOpen}
        onToggleMobileNav={() => setIsMobileNavOpen((prev) => !prev)}
        onCloseMobileNav={() => setIsMobileNavOpen(false)}
      />

      {/* Left Sidebar Navigation + Fluid Main Workspace */}
      <div className="flex flex-1 min-h-0 flex-col lg:flex-row relative z-10 overflow-hidden">
        <SideNav
          inventory={inventory}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          selectedLocation={selectedLocation}
          onSelectLocation={setSelectedLocation}
          onQuickJumpSlot={handleQuickJumpSlot}
          onSelectItem={handleSelectInspectItem}
          isMobileOpen={isMobileNavOpen}
          onCloseMobile={() => setIsMobileNavOpen(false)}
        />

        {/* Main Container Body (strictly right of SideNav; primary vertical scroll container) */}
        <main
          className={`flex-1 min-w-0 min-h-0 h-full relative z-10 overflow-y-auto overflow-x-clip ${
            isDarkMode
              ? activeTab === 'gear'
                ? 'bg-[#080D17]'
                : activeTab === 'raid_gear'
                ? 'bg-[#0E1824]'
                : activeTab === 'compendium'
                ? 'bg-[#12202E]'
                : 'bg-[#172838]'
              : ''
          }`}
        >
          {/* Dynamic Thematic FFXIV Atmospheric Backdrop scoped strictly to <main> */}
          {activeTab !== 'gear' && (
            <AtmosphericBackdrop activeTab={activeTab} isDarkMode={isDarkMode} opacity={40} scoped />
          )}

          {(() => {
            const hasSyncedItems = inventory.length > 0;
            const hasLinkedCharacter = Boolean(
              (character?.id && character.id.trim()) ||
                (character?.name && character.name.trim())
            );
            const showQuickSetup = !(isQuickSetupDismissed || hasSyncedItems || hasLinkedCharacter);

            const handleDismissQuickSetup = () => {
              setIsQuickSetupDismissed(true);
              safeSetItem('ffxiv_quick_setup_dismissed', '1');
            };

            const quickSetupBanner = showQuickSetup ? (
              <div
                id="quick-setup-onboarding-banner"
                className={
                  activeTab === 'gear'
                    ? 'max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-7 pt-5 pb-2 relative z-20'
                    : 'mb-5 relative z-10'
                }
              >
                <div className="relative rounded-2xl border border-[rgba(148,197,233,0.28)] bg-gradient-to-r from-[#172838]/95 via-[#12202E]/95 to-[#172838]/95 px-4 py-3.5 sm:px-5 sm:py-4 shadow-[0_10px_30px_rgba(0,0,0,0.4)] backdrop-blur-md">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5 pr-8 lg:pr-0">
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center shrink-0 text-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.2)]">
                        <Zap className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-sm font-bold text-white tracking-wide">
                          Quick Setup
                        </h2>
                        <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                          Connect live in-game inventory sync or link your Lodestone profile to populate your bags, retainers, and equipped gear.{' '}
                          <span className="text-cyan-300 font-medium">
                            Requires FFXIV running via XIVLauncher with Dalamud enabled.
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0 lg:mr-7">
                      <button
                        id="quick-setup-relay-btn"
                        type="button"
                        onClick={() => setIsLiveRelayOpen(true)}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 border border-cyan-400/50 hover:border-cyan-300 transition-all shadow-[0_0_14px_rgba(34,211,238,0.18)] cursor-pointer"
                      >
                        <Radio className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                        <span>Step 1: Connect Dalamud Relay</span>
                      </button>
                      <button
                        id="quick-setup-lodestone-btn"
                        type="button"
                        onClick={() => setIsSyncModalOpen(true)}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-400/50 hover:border-amber-300 transition-all shadow-[0_0_14px_rgba(245,158,11,0.16)] cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span>Step 2: Link Lodestone Character</span>
                      </button>
                    </div>
                  </div>

                  <button
                    id="quick-setup-dismiss-btn"
                    type="button"
                    onClick={handleDismissQuickSetup}
                    aria-label="Dismiss Quick Setup banner"
                    title="Dismiss Quick Setup"
                    className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : null;

            return (
              <>
                {activeTab === 'gear' && quickSetupBanner}

                {activeTab === 'gear' && (
                  <div className="block relative z-10">
                    <Suspense
                      fallback={
                        <div className="flex items-center justify-center py-20 text-xs uppercase tracking-widest text-slate-400">
                          Loading Character Gear...
                        </div>
                      }
                    >
                      <CharacterGearView
                        character={character}
                        inventory={inventory}
                        equippedTitle={headerEquippedTitle}
                        equippedTitleIsPrefix={headerEquippedTitleIsPrefix}
                        isDarkMode={isDarkMode}
                        isActive={activeTab === 'gear'}
                        onUpdateCharacter={setCharacter}
                        onSelectItem={handleSelectInspectItem}
                        onNavigateToTab={(tab) => setActiveTab(tab)}
                        onNavigateToTitles={() => setActiveTab('titles')}
                        onOpenLodestoneSyncModal={() => setIsSyncModalOpen(true)}
                        onOpenShareCard={() => setIsShareCardOpen(true)}
                      />
                    </Suspense>
                  </div>
                )}

                {activeTab !== 'gear' && (
                  <div
                    className={`relative z-10 w-full ${
                      activeTab === 'raid_gear' ? 'max-w-[1720px]' : 'max-w-[1680px]'
                    } mx-auto px-4 sm:px-6 lg:px-7 py-5 pb-16`}
                  >
                    {quickSetupBanner}

                    {activeTab === 'inventory' && (
                      <InventoryView
                        inventory={inventory}
                        selectedLocation={selectedLocation}
                        onSelectLocation={setSelectedLocation}
                        quickJumpRequest={quickJumpRequest}
                        onSelectItem={handleSelectInspectItem}
                        onUpdateSlotQuantity={handleUpdateSlotQuantity}
                        onSetSlotQuantity={handleSetSlotQuantity}
                        onMoveLocation={handleMoveLocation}
                        onDeleteSlot={handleDeleteSlot}
                        onOpenLiveRelay={handleOpenLiveRelay}
                        onForcePullSnapshot={fetchLatestServerSnapshot}
                        onEnrichAndFixAll={handleEnrichAndFixAll}
                        onPasteClipboard={handlePasteFromClipboardStable}
                        onImportRawText={handleImportRawInventoryStable}
                        onApplyMarketPrices={handleApplyMarketPrices}
                        onApplyNpcSellPrices={handleApplyNpcSellPrices}
                        marketScope={marketScope}
                        onMarketScopeChange={setMarketScope}
                        worldName={character.server || ''}
                        relayStatus={relayStatus}
                        isDarkMode={isDarkMode}
                      />
                    )}

                    <Suspense
                      fallback={
                        <div className="flex items-center justify-center py-20 text-xs uppercase tracking-widest text-slate-400">
                          Loading section...
                        </div>
                      }
                    >
                      {activeTab === 'relic_planner' && (
                        <RelicAndQuestPlanner
                          inventory={inventory}
                          syncedQuestState={syncedQuestState}
                          onSelectItem={(item, slot) => setSelectedInspectItem({ item, slot: slot || null })}
                          externalTargetSeriesRequest={externalRelicJumpRequest}
                          isDarkMode={isDarkMode}
                        />
                      )}

                      {activeTab === 'raid_gear' && (
                        <RaidGearTracker
                          inventory={inventory}
                          equippedItems={Object.values(character.equippedGear || {})}
                          onSelectItem={(item, slot) => setSelectedInspectItem({ item, slot: slot || null })}
                          isDarkMode={isDarkMode}
                        />
                      )}

                      {activeTab === 'encyclopedia' && (
                        <EncyclopediaView
                          inventory={inventory}
                          equippedItems={Object.values(character.equippedGear || {})}
                          syncedCurrencies={syncedCurrencies}
                          syncedUnlocks={syncedUnlocks}
                          worldName={character.server || ''}
                          datacenter={character.datacenter || ''}
                          marketScope={marketScope}
                          onSelectItem={(item, slot) => setSelectedInspectItem({ item, slot: slot || null })}
                          isDarkMode={isDarkMode}
                        />
                      )}

                      {activeTab === 'compendium' && (
                        <CompendiumView
                          inventory={inventory}
                          character={character}
                          syncedUnlocks={syncedUnlocks}
                          onSelectItem={(item, slot) => setSelectedInspectItem({ item, slot: slot || null })}
                          isDarkMode={isDarkMode}
                        />
                      )}

                      {activeTab === 'field_ops' && (
                        <FieldOperationsView
                          inventory={inventory}
                          character={character}
                          syncedUnlocks={syncedUnlocks}
                          syncedQuestState={syncedQuestState}
                          syncedCurrencies={syncedCurrencies}
                          onSelectItem={(item, slot) => openInspectItem(item, slot || null)}
                          onInspectAction={(target) => openInspectFieldAction(target)}
                          onJumpToRelicSeries={(seriesId, expansion) => {
                            setExternalRelicJumpRequest({ seriesId, expansion, nonce: Date.now() });
                            setActiveTab('relic_planner');
                          }}
                          isDarkMode={isDarkMode}
                        />
                      )}

                      {activeTab === 'limited_jobs' && (
                        <LimitedJobsCodexView
                          character={character}
                          syncedUnlocks={syncedUnlocks}
                          isDarkMode={isDarkMode}
                        />
                      )}

                      {activeTab === 'lifestyle' && (
                        <LifestyleProgressionView
                          inventory={inventory}
                          character={character}
                          syncedUnlocks={syncedUnlocks}
                          syncedCurrencies={syncedCurrencies}
                          onJumpToRelicSeries={(seriesId, expansion) => {
                            setExternalRelicJumpRequest({ seriesId, expansion, nonce: Date.now() });
                            setActiveTab('relic_planner');
                          }}
                          isDarkMode={isDarkMode}
                        />
                      )}

                      {activeTab === 'gold_saucer' && (
                        <GoldSaucerView
                          inventory={inventory}
                          character={character}
                          syncedUnlocks={syncedUnlocks}
                          syncedQuestState={syncedQuestState}
                          syncedCurrencies={syncedCurrencies}
                          onSelectItem={(item, slot) => setSelectedInspectItem({ item, slot: slot || null })}
                          isDarkMode={isDarkMode}
                        />
                      )}

                      {activeTab === 'quests' && (
                        <QuestTrackerView
                          inventory={inventory}
                          syncedQuestState={syncedQuestState}
                          onSelectItem={(item, slot) => setSelectedInspectItem({ item, slot: slot || null })}
                          onSelectQuest={(quest) => setSelectedQuestDetails(quest)}
                          onToggleQuestCompleted={handleToggleQuestCompleted}
                          isDarkMode={isDarkMode}
                        />
                      )}

                      {activeTab === 'glamour' && (
                        <GlamourView
                          inventory={inventory}
                          onSelectItem={(item, slot) => setSelectedInspectItem({ item, slot })}
                          onUpdateInventorySlot={handleUpdateInventorySlot}
                          onUploadJsonPayload={handleUploadJsonPayload}
                          isDarkMode={isDarkMode}
                        />
                      )}

                      {activeTab === 'titles' && (
                        <TitlesAndAchievementsView
                          inventory={inventory}
                          character={character}
                          syncedUnlocks={syncedUnlocks}
                          onSelectItem={(item, slot) => setSelectedInspectItem({ item, slot: slot || null })}
                          onInspectTitle={(title) => setInspectedHonor({ kind: 'title', title })}
                          onInspectAchievement={(achievement) =>
                            setInspectedHonor({ kind: 'achievement', achievement })
                          }
                          externalJumpToTitleRequest={externalTitleJumpRequest}
                          starSyncNonce={honorStarSyncNonce}
                          onStarChanged={() => setHonorStarSyncNonce((n) => n + 1)}
                          isDarkMode={isDarkMode}
                        />
                      )}

                      {activeTab === 'analytics' && (
                        <StorageAnalytics
                          inventory={inventory}
                          recentLoot={recentLootHistory}
                          onClearRecentLoot={() => {
                            clearRecentLootHistory();
                            setRecentLootHistory([]);
                          }}
                          onSelectItem={(item) => setSelectedInspectItem({ item, slot: null })}
                          onApplyMarketPrices={handleApplyMarketPrices}
                          onOpenShareCard={() => setIsShareCardOpen(true)}
                          worldName={character.server || ''}
                          marketScope={marketScope}
                          isDarkMode={isDarkMode}
                        />
                      )}
                    </Suspense>
                  </div>
                )}
              </>
            );
          })()}
        </main>
      </div>

      {/* Bottom Status Bar inside RpgFrame flow */}
      <BottomBar
        releaseInfo={releaseInfo}
        updaterStatus={updaterStatus}
        appVersion={appVersion}
        onOpenUpdateModal={handleOpenUpdateModal}
        onOpenLiveRelay={handleOpenLiveRelay}
        onReconnectRelay={handleReconnectLocalBridge}
        isBridgePollingPaused={isBridgePollingPaused}
        isBridgeReconnecting={isBridgeReconnecting}
        relayStatus={relayStatus}
        isGameRunning={isGameRunning}
        isPluginOutdated={isPluginOutdated}
        connectedPluginVersion={connectedPluginVersion}
        isDarkMode={isDarkMode}
      />
      </RpgFrame>

      {/* Real-time In-Game Loot Toast Notifications */}
      <LootToastContainer
        toasts={lootToasts}
        onDismiss={(id) => setLootToasts((prev) => prev.filter((t) => t.id !== id))}
        isDarkMode={isDarkMode}
      />

      {/* Lazy-loaded Modals */}
      <Suspense fallback={null}>
        {isLiveRelayOpen && (
          <LiveRelayModal
            isOpen={isLiveRelayOpen}
            onClose={() => setIsLiveRelayOpen(false)}
            isDarkMode={isDarkMode}
            activeSectionTab={activeTab}
            appVersion={appVersion}
            isPortable={isPortable}
            pluginVersion={connectedPluginVersion}
            isPluginOutdated={isPluginOutdated}
            status={relayStatus}
            isGameRunning={isGameRunning}
            isBridgePollingPaused={isBridgePollingPaused}
            isBridgeReconnecting={isBridgeReconnecting}
            onReconnectRelay={handleReconnectLocalBridge}
            onScanWorkspace={handleScanWorkspace}
            onUploadJsonPayload={handleUploadJsonPayload}
          />
        )}

        {isShareCardOpen && (
          <ShareCompletionCardModal
            isOpen={isShareCardOpen}
            onClose={() => setIsShareCardOpen(false)}
            character={character}
            inventory={inventory}
            syncedCurrencies={syncedCurrencies}
            syncedUnlocks={syncedUnlocks}
            syncedQuestState={syncedQuestState}
            appVersion={appVersion}
            isDarkMode={isDarkMode}
          />
        )}

        {inspectedHonor && (
          <TitleAchievementDetailModal
            key={`${inspectedHonor.kind}:${inspectedHonor.kind === 'title' ? inspectedHonor.title.id : inspectedHonor.achievement.id}`}
            target={inspectedHonor}
            character={character}
            syncedUnlocks={syncedUnlocks}
            inventory={inventory}
            questByNormalizedNameMap={questByNormalizedNameMap}
            completedQuestSet={completedQuestSet}
            starSyncNonce={honorStarSyncNonce}
            onStarChanged={() => setHonorStarSyncNonce((n) => n + 1)}
            onClose={() => setInspectedHonor(null)}
            onInspectTarget={(next) => setInspectedHonor(next)}
            onSelectQuest={(quest) => setSelectedQuestDetails(quest)}
            onSelectItem={(item, slot) => setSelectedInspectItem({ item, slot: slot || null })}
            onJumpToTitle={(titleName) =>
              setExternalTitleJumpRequest({ query: titleName, nonce: Date.now() })
            }
            activeSectionTab={activeTab}
            isDarkMode={isDarkMode}
          />
        )}

        {selectedQuestDetails && (
          <QuestDetailsModal
            key={selectedQuestDetails.id}
            quest={selectedQuestDetails}
            isCompleted={completedQuestSet.has(selectedQuestDetails.id)}
            completedQuestSet={completedQuestSet}
            questByIdMap={questByIdMap}
            inventory={inventory}
            activeSectionTab={activeTab}
            isDarkMode={isDarkMode}
            onClose={() => setSelectedQuestDetails(null)}
            onSelectQuest={(q) => setSelectedQuestDetails(q)}
            onSelectItem={(item, slot) => setSelectedInspectItem({ item, slot: slot || null })}
          />
        )}

        {inspectedFieldAction && (
          <FieldActionDetailModal
            key={`${inspectedFieldAction.kind}:${inspectedFieldAction.action.id}`}
            target={inspectedFieldAction}
            inventory={inventory}
            syncedUnlocks={syncedUnlocks}
            activeSectionTab={activeTab}
            onClose={() => {
              setInspectedFieldAction(null);
              if (selectedInspectItem) setTopInspectorModal('item');
            }}
            onSelectItem={(item, slot) => openInspectItem(item, slot || null)}
            isTopMost={!selectedInspectItem || topInspectorModal === 'field_action'}
            modalZIndexClass={
              selectedInspectItem && topInspectorModal === 'field_action' ? 'z-[95]' : 'z-50'
            }
            isDarkMode={isDarkMode}
          />
        )}

        {selectedInspectItem && (
          <ItemUtilityModal
            key={`${selectedInspectItem.slot?.id || ''}:${selectedInspectItem.item.id || ''}:${selectedInspectItem.item.name}`}
            isOpen={!!selectedInspectItem}
            onClose={() => {
              setSelectedInspectItem(null);
              if (inspectedFieldAction) setTopInspectorModal('field_action');
            }}
            item={selectedInspectItem.item}
            inventorySlot={selectedInspectItem.slot}
            inventory={inventory}
            onUpdateInventorySlot={handleUpdateInventorySlot}
            currentWorld={character.server}
            currentDataCenter={character.datacenter}
            marketScope={marketScope}
            activeSectionTab={activeTab}
            useItemAccentGlow={Boolean(selectedInspectItem.fromItemLookup)}
            onInspectFieldAction={openInspectFieldAction}
            isTopMost={!inspectedFieldAction || topInspectorModal === 'item'}
            modalZIndexClass={
              inspectedFieldAction && topInspectorModal === 'item' ? 'z-[95]' : 'z-[80]'
            }
            isDarkMode={isDarkMode}
          />
        )}

        {isSyncModalOpen && (
          <LodestoneSyncModal
            isOpen={isSyncModalOpen}
            onClose={() => setIsSyncModalOpen(false)}
            currentCharacter={character}
            onSelectCharacter={(char) => {
              setCharacter((prev) => {
                const prevName = (prev.name || '').trim().toLowerCase();
                const nextName = (char.name || '').trim().toLowerCase();
                const prevServer = (prev.server || '').trim().toLowerCase();
                const nextServer = (char.server || '').trim().toLowerCase();
                const isSameChar = Boolean(
                  prevName &&
                    nextName &&
                    prevName === nextName &&
                    (!prevServer || !nextServer || prevServer === nextServer)
                );
                const rawIncomingLevel = Number(char.activeJob?.level);
                const incomingLevel =
                  Number.isFinite(rawIncomingLevel) && rawIncomingLevel > 0 ? Math.floor(rawIncomingLevel) : 0;
                const prevLevel =
                  isSameChar && Number.isFinite(Number(prev.activeJob?.level)) && Number(prev.activeJob.level) > 0
                    ? Math.floor(Number(prev.activeJob.level))
                    : 0;
                const mergedChar: LodestoneCharacter = {
                  ...char,
                  datacenter: resolveCanonicalDataCenter(char.server, char.datacenter),
                  activeJob: {
                    name: char.activeJob?.name || (isSameChar ? prev.activeJob?.name || '' : ''),
                    level: incomingLevel > 0 ? incomingLevel : prevLevel,
                    role: char.activeJob?.role || (isSameChar ? prev.activeJob?.role || 'melee' : 'melee'),
                  },
                  stats: char.stats ?? (isSameChar ? prev.stats : undefined),
                };
                const nextKey = buildInventoryBaselineCharacterKey({
                  characterId: mergedChar.id,
                  name: mergedChar.name,
                  world: mergedChar.server,
                });
                if (
                  nextKey &&
                  activeSyncCharacterKeyRef.current &&
                  !areInventoryBaselineKeysCompatible(nextKey, activeSyncCharacterKeyRef.current)
                ) {
                  seenContainerBaselinesRef.current.clear();
                  hasReceivedRelaySyncInSessionRef.current = false;
                }
                if (nextKey) {
                  activeSyncCharacterKeyRef.current = nextKey;
                }
                safeSetItem('ffxiv_character', JSON.stringify(mergedChar));
                return mergedChar;
              });
            }}
            activeSectionTab={activeTab}
            isDarkMode={isDarkMode}
          />
        )}

        {isUpdateModalOpen && (
          <UpdateNotificationModal
            isOpen={isUpdateModalOpen}
            onClose={() => setIsUpdateModalOpen(false)}
            releaseInfo={releaseInfo}
            appVersion={appVersion}
            isPortable={isPortable}
            isChecking={isCheckingUpdate}
            lastCheckedAt={lastCheckedAt}
            cooldownUntil={cooldownUntil}
            onManualCheck={() => performUpdateCheck(appVersion, { force: true })}
            activeSectionTab={activeTab}
            updaterStatus={updaterStatus}
            onDownloadUpdate={handleDownloadUpdate}
            onInstallUpdate={handleInstallUpdate}
          />
        )}

        {isItemLookupOpen && (
          <ItemLookupModal
            isOpen={isItemLookupOpen}
            onClose={() => setIsItemLookupOpen(false)}
            inventory={inventory}
            onSelectItem={(item) =>
              setSelectedInspectItem({ item, slot: null, fromItemLookup: true })
            }
            activeSectionTab={activeTab}
            isDarkMode={isDarkMode}
          />
        )}
      </Suspense>

    </div>
    </ViewDensityProvider>
  );
}
