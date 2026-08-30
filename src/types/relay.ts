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
    currency?: {
      gil?: number;
      gcSeals?: number;
      poetics?: number;
      causality?: number;
      comedy?: number;
      heliometry?: number;
    };
    character?: Partial<LodestoneCharacter>;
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
