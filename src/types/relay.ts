import { FFXIVItem, StorageLocation, LodestoneCharacter } from './ffxiv';

export type RelayConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'waiting_for_game'
  | 'in_game_active'
  | 'in_game_synced'
  | 'connected'
  | 'error'
  | 'simulated';

export type RelayPacketType =
  | 'FULL_SYNC'
  | 'INVENTORY_SNAPSHOT'
  | 'ITEM_LOOTED'
  | 'ITEM_ADDED'
  | 'ITEM_REMOVED'
  | 'ITEM_USED'
  | 'ITEM_MOVED'
  | 'LOOT_ROLL'
  | 'CHAT_LOG'
  | 'CURRENCY_UPDATE'
  | 'CHARACTER_UPDATE'
  | 'PING'
  | 'PONG'
  | 'HANDSHAKE';

export interface InGameItemPayload {
  itemId: number;
  itemName?: string;
  quantity: number;
  isHQ?: boolean;
  location?: StorageLocation;
  destinationLocation?: StorageLocation;
  slotIndex?: number;
  retainerName?: string;
  marketPrice?: number;
}

export interface RelayRetainerSummary {
  id?: string;
  name: string;
  location: StorageLocation;
  job?: string;
  level?: number;
  gil?: number;
  itemCount?: number;
}

export interface SyncedLostFindsAction {
  itemId: number;
  actionId?: number;
  mycItemId?: number;
  name: string;
  quantity: number;
  discovered?: boolean;
  slot?: number;
}

export interface SyncedFieldOperationsProgress {
  bozja?: {
    resistanceRank?: number | null;
    mettle?: number | null;
    nextRankMettle?: number | null;
    valor?: number | null;
    fortitude?: number | null;
    succor?: number | null;
    lostFindsHolsterCount?: number | null;
    lostFindsHolster?: SyncedLostFindsAction[];
    lostFindsCacheCount?: number | null;
    lostFindsCacheTotalCount?: number | null;
    lostFindsCacheObserved?: boolean;
    lostFindsCache?:
      | SyncedLostFindsAction[]
      | Record<string, number | Partial<SyncedLostFindsAction>>;
    lostFindsCacheByActionId?: Record<string, number>;
    discoveredLostActionIds?: number[];
    discoveredMycItemIds?: number[];
  };
  eureka?: {
    elementalLevel?: number | null;
    effectiveElementalLevel?: number | null;
    elementalExp?: number | null;
    logosUnlockedCount?: number | null;
  };
  occultCrescent?: {
    knowledgeLevel?: number | null;
  };
}

export interface SyncedLimitedJobsProgress {
  learnedSpellNumbers?: number[];
  caughtBeastIds?: string[];
  unlockedBeastAbilityIds?: string[];
}

export interface SyncedIslandSanctuaryProgress {
  snapshotCaptured?: boolean;
  sanctuaryRank?: number | null;
  facilityTiers?: Record<string, number>;
  caughtAnimalIds?: string[];
  caughtAnimalRowIds?: number[];
  seafarersCowries?: number | null;
  syncedAt?: number;
}

export interface SyncedCosmicExplorationProgress {
  zoneStages?: Record<string, number>;
  lunarCredits?: number | null;
  cosmocredits?: number | null;
  syncedAt?: number;
}

export interface SyncedLifestyleProgression {
  islandSanctuary?: SyncedIslandSanctuaryProgress;
  cosmicExploration?: SyncedCosmicExplorationProgress;
}

export interface SyncedCharacterUnlocks {
  unlockedItemIds: number[];
  unlockedItemNames: string[];
  unlockedMountIds?: number[];
  unlockedMinionIds?: number[];
  unlockedOrchestrionIds?: number[];
  unlockedTitleIds?: number[];
  unlockedAchievementIds?: number[];
  unlockedCardIds?: number[];
  activeTitleId?: number;
  completedQuestIds?: number[];
  questSyncedAt?: number;
  fieldOperations?: SyncedFieldOperationsProgress;
  limitedJobs?: SyncedLimitedJobsProgress;
  lifestyleProgression?: SyncedLifestyleProgression;
  characterName?: string;
  world?: string;
  updatedAt?: number;
}

export interface RelayPacket {
  id: string;
  type: RelayPacketType;
  timestamp: string;
  source: 'dalamud' | 'act' | 'teamcraft' | 'custom_bridge' | 'simulator';
  characterName?: string;
  server?: string;
  data: {
    items?: InGameItemPayload[];
    item?: InGameItemPayload;
    retainers?: RelayRetainerSummary[];
    retainerJobs?: Record<string, string>;
    unlockedItemIds?: number[];
    unlockedItemNames?: string[];
    unlockedTitleIds?: number[];
    unlockedAchievementIds?: number[];
    completedAchievementIds?: number[];
    achievementIds?: number[];
    unlockedCardIds?: number[];
    activeTitleId?: number;
    completedQuestIds?: number[];
    questIds?: number[];
    fieldOperations?: SyncedFieldOperationsProgress;
    limitedJobs?: SyncedLimitedJobsProgress;
    lifestyleProgression?: SyncedLifestyleProgression;
    unlockedMounts?: number[];
    unlockedMinions?: number[];
    unlockedOrchestrion?: number[];
    unlockedFacewear?: number[];
    unlockedHairstyles?: number[];
    unlockedEmotes?: number[];
    unlockedFramerKits?: number[];
    currency?: {
      gil?: number;
      gcSeals?: number;
      poetics?: number;
      causality?: number;
      comedy?: number;
      heliometry?: number;
      mnemonics?: number;
      mathematics?: number;
      mgp?: number;
      wolfMarks?: number;
      trophyCrystals?: number;
      bicolorGemstones?: number;
      sacksOfNuts?: number;
    };
    currencies?: Record<string, number>;
    currenciesById?: Record<string, number>;
    character?: Partial<LodestoneCharacter>;
    activeContext?: 'shop' | 'market' | 'duty' | null;
    message?: string;
  };
}

export interface RelayLogEntry {
  id: string;
  timestamp: string;
  type: RelayPacketType;
  summary: string;
  details?: any;
  status: 'success' | 'warning' | 'info' | 'error';
}

export interface AttachedFileInfo {
  name: string;
  size?: number;
  lastModified?: number;
  itemCount: number;
  lastSyncedAt?: number | string;
  characterName?: string;
  worldName?: string;
  source?: string;
}

export interface LiveLootToast {
  id: string;
  type: 'loot' | 'used' | 'moved' | 'goal_reached' | 'currency';
  title: string;
  description: string;
  icon?: string;
  quantity?: number;
  isHQ?: boolean;
  timestamp: number;
}
