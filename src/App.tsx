import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { InventoryView } from './components/InventoryView';
import { LodestoneSyncModal } from './components/LodestoneSyncModal';
import { ItemUtilityModal } from './components/ItemUtilityModal';
import { AddItemModal } from './components/AddItemModal';
import { RelicAndQuestPlanner } from './components/RelicAndQuestPlanner';
import { EncyclopediaView } from './components/EncyclopediaView';
import { StorageAnalytics } from './components/StorageAnalytics';
import { AiLootAdvisor } from './components/AiLootAdvisor';
import { CharacterGearView } from './components/CharacterGearView';
import { LiveRelayModal, AttachedFileInfo } from './components/LiveRelayModal';
import { LootToastContainer } from './components/LootToastContainer';
import { FFXIV_DATABASE, INITIAL_DEFAULT_INVENTORY } from './data/ffxivDatabase';
import {
  FFXIVItem,
  InventorySlot,
  LodestoneCharacter,
  StorageLocation,
} from './types/ffxiv';
import {
  RelayConnectionStatus,
  RelayLogEntry,
  LiveLootToast,
  InGameItemPayload,
} from './types/relay';
import { resolveItemFromDatabase, SIMULATION_PRESETS } from './services/liveRelayService';
import {
  parseStorageLocation,
  fetchLiveItemData,
  getSmartIconFallback,
  resolveItemSynchronous,
  enrichInventoryItems,
  extractAllInventoryItems,
} from './services/ffxivApiService';
import {
  saveInventoryToStorage,
  loadInventoryFromStorage,
  safeSetItem,
  safeGetItem,
} from './services/storageService';

const DEFAULT_CHARACTER: LodestoneCharacter = {
  id: '48192304',
  name: 'Mergood Windwalker',
  server: 'Excalibur',
  datacenter: 'Primal',
  avatar: 'https://img2.finalfantasyxiv.com/f/6a3cf69a160ed720b4542a2a3a70ce2b_7a573cbc0cda3a3dfc1795cb3d9f7b23fc0.jpg?1787620861',
  portrait: 'https://img2.finalfantasyxiv.com/f/6a3cf69a160ed720b4542a2a3a70ce2b_7a573cbc0cda3a3dfc1795cb3d9f7b23fl0.jpg?1787620861',
  title: 'Drachen Forged',
  freeCompany: 'Drachen Forged',
  grandCompany: 'Immortal Flames',
  activeJob: { name: 'Monk', level: 65, role: 'melee' },
  lastSynced: new Date().toISOString(),
};

export default function App() {
  // Theme State
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = safeGetItem('ffxiv_theme');
    return saved ? saved === 'dark' : true;
  });

  // Active Navigation Tab
  const [activeTab, setActiveTab] = useState<
    'inventory' | 'gear' | 'relic_planner' | 'encyclopedia' | 'analytics'
  >('inventory');

  // AI Advisor Prompt State
  const [aiAdvisorPrompt, setAiAdvisorPrompt] = useState<string | undefined>(undefined);

  // Character State
  const [character, setCharacter] = useState<LodestoneCharacter>(() => {
    const saved = safeGetItem('ffxiv_character');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.name === 'Warrior of Light' || !parsed.name) {
          return DEFAULT_CHARACTER;
        }
        if (parsed.avatar && parsed.avatar.includes('unsplash.com')) {
          parsed.avatar = DEFAULT_CHARACTER.avatar;
          parsed.portrait = DEFAULT_CHARACTER.portrait;
        }
        return parsed;
      } catch (e) {
        return DEFAULT_CHARACTER;
      }
    }
    return DEFAULT_CHARACTER;
  });

  // Inventory Slots State with deep sanitation and hydration
  const [inventory, setInventory] = useState<InventorySlot[]>(() => {
    const savedInventory = loadInventoryFromStorage();
    if (savedInventory && savedInventory.length > 0) {
      // Check if saddlebag has items; if not, supplement default saddlebag supplies
      const hasSaddlebag = savedInventory.some((s) => s.location === 'saddlebag');
      if (!hasSaddlebag) {
        const saddlebagDefaults = INITIAL_DEFAULT_INVENTORY.filter((s) => s.location === 'saddlebag').map((slot) => {
          const item = FFXIV_DATABASE.find((i) => i.id === slot.itemId) || resolveItemSynchronous(slot.itemId, undefined, slot.isHQ);
          return {
            ...slot,
            isHQ: !!slot.isHQ,
            item,
            lastUpdated: new Date().toISOString(),
          };
        });
        return [...savedInventory, ...saddlebagDefaults];
      }
      return savedInventory;
    }

    // Hydrate default slots with item data
    return INITIAL_DEFAULT_INVENTORY.map((slot) => {
      const item = FFXIV_DATABASE.find((i) => i.id === slot.itemId) || resolveItemSynchronous(slot.itemId, undefined, slot.isHQ);
      return {
        ...slot,
        isHQ: !!slot.isHQ,
        item,
        lastUpdated: new Date().toISOString(),
      };
    });
  });

  // Modals state
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState(false);
  const [isAiAdvisorOpen, setIsAiAdvisorOpen] = useState(false);
  const [isLiveRelayOpen, setIsLiveRelayOpen] = useState(false);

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
  const wsRef = useRef<WebSocket | null>(null);
  const localWsRef = useRef<WebSocket | null>(null);
  const sseRef = useRef<EventSource | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const relayStatusRef = useRef<RelayConnectionStatus>(relayStatus);

  useEffect(() => {
    relayStatusRef.current = relayStatus;
  }, [relayStatus]);

  // Selected item for Utility Inspector Modal
  const [selectedInspectItem, setSelectedInspectItem] = useState<{
    item: FFXIVItem;
    slot: InventorySlot | null;
  } | null>(null);

  // Sync theme with DOM class
  useEffect(() => {
    safeSetItem('ffxiv_theme', isDarkMode ? 'dark' : 'light');
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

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

  // Background auto-enrichment: query official GarlandTools/XIVAPI for any items needing verified names, thumbnails, or ilvls
  const prevInventorySignatureRef = useRef<string>('');
  useEffect(() => {
    if (inventory.length === 0) return;

    // Create signature based on length and unnamed items count
    const unnamedCount = inventory.filter((s) => !s.item?.name || s.item.name.startsWith('Item #')).length;
    const signature = `${inventory.length}-${unnamedCount}`;

    if (prevInventorySignatureRef.current === signature) return;
    prevInventorySignatureRef.current = signature;

    const timer = setTimeout(() => {
      enrichInventoryItems(
        inventory,
        (updated) => {
          setInventory(updated);
        },
        character.datacenter
      );
    }, 400);

    return () => clearTimeout(timer);
  }, [character.datacenter, inventory]);

  // Persist Relay URL
  useEffect(() => {
    safeSetItem('ffxiv_relay_url', relayEndpoint);
  }, [relayEndpoint]);

  const toggleDarkMode = () => {
    setIsDarkMode((prev) => !prev);
  };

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
    const rawId = Number(payload.itemId ?? payload.ItemId ?? payload.id ?? payload.Id ?? payload.item?.id ?? payload.Item?.Id) || 1;
    const qty = Number(payload.quantity ?? payload.Quantity ?? payload.qty ?? payload.Qty ?? payload.count ?? payload.Count) || 1;
    const isHq = Boolean(payload.isHQ ?? payload.IsHQ ?? payload.ishq ?? payload.is_hq);
    const rawName = payload.itemName ?? payload.ItemName ?? payload.name ?? payload.Name ?? payload.item?.name;
    const rawContainerId = Number(payload.containerId ?? payload.ContainerId ?? payload.container_id ?? payload.inventoryType ?? payload.InventoryType);
    const rawLoc = payload.bag ?? payload.Bag ?? payload.bagNumber ?? payload.BagNumber ?? payload.page ?? payload.Page ?? payload.tab ?? payload.Tab ?? payload.location ?? payload.Location ?? payload.loc ?? payload.Loc ?? payload.container ?? payload.Container ?? (isNaN(rawContainerId) ? undefined : rawContainerId) ?? 'inventory_1';
    const rawSlot = payload.slot ?? payload.Slot ?? payload.slotIndex ?? payload.SlotIndex ?? payload.index ?? payload.Index;
    const loc = parseStorageLocation(rawLoc, rawSlot, isNaN(rawContainerId) ? undefined : rawContainerId);

    const item = resolveItemSynchronous(rawId, rawName, isHq);
    let reachedGoal = false;

    setInventory((prev) => {
      const existingIndex = prev.findIndex(
        (s) => s.itemId === item.id && s.location === loc && s.isHQ === isHq
      );

      if (existingIndex >= 0) {
        return prev.map((slot, idx) => {
          if (idx === existingIndex) {
            const updatedQty = slot.quantity + qty;
            if (slot.targetGoalQuantity && updatedQty >= slot.targetGoalQuantity && slot.quantity < slot.targetGoalQuantity) {
              reachedGoal = true;
            }
            return {
              ...slot,
              quantity: updatedQty,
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
          quantity: qty,
          isHQ: isHq,
          location: loc,
          isPinned: false,
          lastUpdated: new Date().toISOString(),
        };
        return [newSlot, ...prev];
      }
    });

    // Toasts & Logs
    if (reachedGoal) {
      triggerLootToast({
        type: 'goal_reached',
        title: `Goal Accomplished!`,
        description: `You've gathered all required stacks for ${item.name}!`,
        icon: item.icon,
      });
    } else {
      triggerLootToast({
        type: 'loot',
        title: `+${qty} ${item.name}`,
        description: `Deposited into ${loc.replace('_', ' ').toUpperCase()}`,
        icon: item.icon,
        quantity: qty,
        isHQ: isHq,
      });
    }

    addRelayLog({
      type: 'ITEM_LOOTED',
      summary: `Acquired +${qty}x ${item.name} (${isHq ? 'HQ' : 'NQ'}) into ${loc}`,
      status: 'success',
      details: { itemId: item.id, location: loc, qty },
    });

    // Asynchronous background catalog enrichment for newly looted item
    if (item.id && (!item.name || item.name.startsWith('Item #'))) {
      fetchLiveItemData(item.id, rawName, character.datacenter).then((liveData) => {
        if (liveData && liveData.name) {
          setInventory((current) =>
            current.map((s) => (s.itemId === item.id ? { ...s, item: { ...s.item, ...liveData } } : s))
          );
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
    const loc = parseStorageLocation(rawLoc, rawSlot, isNaN(rawContainerId) ? undefined : rawContainerId);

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
    const srcLoc = parseStorageLocation(payload.sourceLocation ?? payload.location ?? payload.Location ?? 'inventory_1', payload.slot ?? payload.Slot, isNaN(rawSrcContainerId) ? undefined : rawSrcContainerId);
    const dstLoc = parseStorageLocation(payload.destinationLocation ?? payload.DestinationLocation ?? payload.targetLocation ?? payload.TargetLocation ?? 'retainer_1', payload.destinationSlot ?? payload.DestinationSlot, isNaN(rawDstContainerId) ? undefined : rawDstContainerId);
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
          targetGoalQuantity: srcSlot.targetGoalQuantity,
          purposeNote: srcSlot.purposeNote,
          isPinned: srcSlot.isPinned,
          lastUpdated: new Date().toISOString(),
        };
        nextInventory = [newSlot, ...nextInventory];
      }

      return nextInventory;
    });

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

  const lastAppliedSnapshotTimeRef = useRef<number>(0);
  const lastInGameActivityTimeRef = useRef<number>(0);
  const seenEventIdsRef = useRef<Set<string>>(new Set());

  const applyFullInventorySnapshot = (payloadData: any, sourceLabel: string = 'Live In-Game Sync') => {
    if (!payloadData) return false;
    const items = extractAllInventoryItems(payloadData);
      
    if (!Array.isArray(items) || items.length === 0) return false;

    // Support all casing (camelCase, PascalCase, or snake_case) and filter phantom slots
    const validItems = items.filter((it: any) => {
      if (!it) return false;
      const rawId = Number(it.itemId ?? it.ItemId ?? it.item_id ?? it.id ?? it.Id ?? it.item?.id ?? it.Item?.Id);
      const qty = Number(it.quantity ?? it.Quantity ?? it.qty ?? it.Qty ?? it.count ?? it.Count ?? 1);
      return !isNaN(rawId) && rawId > 0 && rawId < 2000000 && !isNaN(qty) && qty > 0 && qty <= 9999;
    });

    if (validItems.length === 0) return false;

    const formatted: InventorySlot[] = validItems.map((it: any, idx: number) => {
      const rawId = Number(it.itemId ?? it.ItemId ?? it.item_id ?? it.id ?? it.Id ?? it.item?.id ?? it.Item?.Id) || 1;
      const isHQ = Boolean(it.isHQ ?? it.IsHQ ?? it.ishq ?? it.is_hq) || rawId > 1000000;
      const itemId = rawId > 1000000 ? rawId % 1000000 : rawId;
      const rawContainerId = Number(it.containerId ?? it.ContainerId ?? it.container_id ?? it.inventoryType ?? it.InventoryType);
      const rawLoc = it.bag ?? it.Bag ?? it.bagNumber ?? it.BagNumber ?? it.page ?? it.Page ?? it.tab ?? it.Tab ?? it.location ?? it.Location ?? it.loc ?? it.Loc ?? it.container ?? it.Container ?? (isNaN(rawContainerId) ? undefined : rawContainerId) ?? 'inventory_1';
      const rawSlot = it.slot ?? it.Slot ?? it.slotIndex ?? it.SlotIndex ?? it.index ?? it.Index;
      const slotNum = typeof rawSlot === 'number' ? rawSlot : (rawSlot !== undefined && !isNaN(parseInt(rawSlot, 10))) ? parseInt(rawSlot, 10) : idx;
      const loc = parseStorageLocation(rawLoc, slotNum, isNaN(rawContainerId) ? undefined : rawContainerId);
      const rawName = it.itemName ?? it.ItemName ?? it.name ?? it.Name ?? it.item?.name;
      const rawIcon = it.icon ?? it.Icon ?? it.item?.icon;
      const rawIlvl = Number(it.itemLevel ?? it.ItemLevel ?? it.ilvl ?? it.Ilvl ?? it.item?.itemLevel) || undefined;
      const rawCategory = it.category ?? it.Category ?? it.item?.category;
      const itemObj = resolveItemSynchronous(itemId, rawName, isHQ, rawIcon, rawIlvl, rawCategory);
      const qty = Math.min(9999, Math.max(1, Number(it.quantity ?? it.Quantity ?? it.qty ?? it.Qty ?? it.count ?? it.Count) || 1));
      return {
        id: `cloud-sync-${loc}-${itemId}-${isHQ ? 'hq' : 'nq'}-${slotNum}-${idx}`,
        itemId: itemId,
        item: itemObj,
        quantity: qty,
        location: loc,
        slotIndex: slotNum,
        retainerName: it.retainerName || it.RetainerName,
        isHQ: isHQ,
        lastUpdated: new Date().toISOString(),
      };
    });

    setInventory(formatted);
    saveInventoryToStorage(formatted);

    // Update active character info from in-game payload
    const charName = payloadData.character || payloadData.Character || payloadData.player || payloadData.Player || payloadData.playerName || payloadData.PlayerName || 'Warrior of Light';
    const worldName = payloadData.world || payloadData.World || payloadData.server || payloadData.Server || payloadData.worldName || payloadData.WorldName || 'Eorzea';
    if (charName && charName !== 'Warrior of Light') {
      setCharacter((prev) => ({
        ...prev,
        name: charName,
        server: worldName,
        lastSynced: new Date().toISOString(),
      }));
    }

    const packetTime = Number(payloadData.receivedAt || payloadData.timestamp || Date.now());
    const isRecent = Date.now() - packetTime < 45000;

    lastInGameActivityTimeRef.current = packetTime;
    if (isRecent) {
      setRelayStatus('in_game_active');
      setIsGameRunning(true);
      // Show immediate in-app toast notification for live arrivals
      setLootToasts((prev) => [
        {
          id: `sync-toast-${Date.now()}`,
          timestamp: Date.now(),
          type: 'loot',
          title: `⚡ Live Inventory Synced`,
          description: `Synchronized ${formatted.length} active items directly from ${charName} (${worldName})`,
          icon: formatted[0]?.item?.icon || 'https://assets.gamerescape.com/ffxiv/icons/020000/020001.png',
          quantity: formatted.length,
        },
        ...prev.slice(0, 3),
      ]);
    } else if (Date.now() - packetTime < 90000) {
      setRelayStatus('in_game_synced');
      setIsGameRunning(true);
    } else {
      setRelayStatus('waiting_for_game');
    }

    // Auto-update attached file info if not yet set
    setAttachedFile((prev) => {
      const updated: AttachedFileInfo = {
        name: prev?.name || 'inventory.json',
        itemCount: formatted.length,
        lastSyncedAt: Date.now(),
        characterName: charName,
        worldName: worldName,
      };
      safeSetItem('ffxiv_attached_file_info', JSON.stringify(updated));
      return updated;
    });

    addRelayLog({
      type: 'FULL_SYNC',
      summary: `⚡ ${sourceLabel}: Loaded ${formatted.length} active inventory items from ${charName} (${worldName})!`,
      status: 'success',
      details: {
        character: charName,
        world: worldName,
        itemCount: formatted.length,
        timestamp: new Date().toISOString(),
      },
    });

    // Background asynchronous enrichment for market prices and icons
    enrichInventoryItems(formatted, (enriched) => {
      setInventory(enriched);
      saveInventoryToStorage(enriched);
    });

    return true;
  };

  // Helper to fetch latest snapshot directly from server
  const fetchLatestServerSnapshot = async (force: boolean = false): Promise<{ success: boolean; count: number; character?: string; world?: string }> => {
    try {
      const res = await fetch(`/api/relay/latest?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.hasSnapshot && data.snapshot) {
          const snapshotTime = Number(data.snapshot.receivedAt || data.snapshot.timestamp || 1);
          if (force || snapshotTime !== lastAppliedSnapshotTimeRef.current) {
            lastAppliedSnapshotTimeRef.current = snapshotTime;
            const applied = applyFullInventorySnapshot(data.snapshot, 'Live In-Game Sync');
            return {
              success: applied,
              count: data.itemCount || data.snapshot.items?.length || 0,
              character: data.character || data.snapshot.character,
              world: data.world || data.snapshot.world,
            };
          }
        }
      }
    } catch (e) {
      console.warn('Snapshot fetch error:', e);
    }
    return { success: false, count: 0 };
  };

  // Helper to scan workspace files for inventory.json and auto-apply
  const handleScanWorkspace = async (): Promise<{ success: boolean; found: boolean; count: number; character?: string; world?: string; file?: string; message?: string }> => {
    try {
      const res = await fetch(`/api/relay/scan-workspace?t=${Date.now()}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.success && data.found && data.snapshot) {
        applyFullInventorySnapshot(data.snapshot, 'Scanned Workspace JSON');
        return {
          success: true,
          found: true,
          count: data.itemCount || data.snapshot.items?.length || 0,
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

  // Poll server for new telemetry events & snapshot changes
  const pollServerTelemetry = async () => {
    try {
      const res = await fetch(`/api/relay/events?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' }
      });
      if (!res.ok) return;
      const data = await res.json();

      if (Array.isArray(data.events)) {
        // Reverse so oldest new events are processed first
        const eventsReversed = [...data.events].reverse();
        for (const ev of eventsReversed) {
          const evId = ev.id || `${ev.type}-${ev.receivedAt || ev.timestamp}`;
          if (!seenEventIdsRef.current.has(evId)) {
            seenEventIdsRef.current.add(evId);
            handleIncomingPacket(ev);
          }
        }
      }

      // Check if global snapshot timestamp is newer than what we applied
      if (data.hasSnapshot && (data.snapshotTimestamp || data.snapshotItemCount > 0)) {
        const snapTime = Number(data.snapshotTimestamp || 1);
        if (snapTime > lastAppliedSnapshotTimeRef.current) {
          await fetchLatestServerSnapshot(true);
        }
      }

      // Update in-game activity timer based on actual elapsed time since last in-game packet
      const now = Date.now();
      if (lastInGameActivityTimeRef.current > 0) {
        const elapsed = now - lastInGameActivityTimeRef.current;
        if (elapsed < 60000) {
          setRelayStatus('in_game_active');
          setIsGameRunning(true);
        } else if (elapsed < 300000) {
          setRelayStatus('in_game_synced');
          setIsGameRunning(true);
        } else if (data.hasSnapshot) {
          setRelayStatus('in_game_synced');
          setIsGameRunning(false);
        } else {
          setRelayStatus('waiting_for_game');
          setIsGameRunning(false);
        }
      } else if (data.hasSnapshot) {
        setRelayStatus('in_game_synced');
        setIsGameRunning(false);
      } else {
        setRelayStatus('waiting_for_game');
        setIsGameRunning(false);
      }
    } catch (e) {
      // transient network poll error
    }
  };

  const handleIncomingPacket = (packet: any) => {
    if (!packet) return;

    const packetTime = Number(packet.receivedAt || packet.timestamp || Date.now());
    lastInGameActivityTimeRef.current = Date.now();
    setRelayStatus('in_game_active');

    const packetType = (packet.type || packet.Type || '').toUpperCase();
    const itemData = packet.item || packet.Item || packet.data?.item || packet.data?.Item || packet.payload?.item || packet.payload?.Item || packet.payload;
    const itemsList = packet.items || packet.Items || packet.data?.items || packet.data?.Items || packet.payload?.items || packet.payload?.Items;

    if (packetType === 'ITEM_LOOTED' || packetType === 'ITEM_ADDED') {
      if (itemData) handleLiveLootAction(itemData);
      if (Array.isArray(itemsList) && itemsList.length > 0) {
        applyFullInventorySnapshot(packet.data || packet, 'Live Loot Ingest');
      }
    } else if (packetType === 'ITEM_USED' || packetType === 'ITEM_REMOVED') {
      if (itemData) handleLiveConsumeAction(itemData);
      if (Array.isArray(itemsList) && itemsList.length > 0) {
        applyFullInventorySnapshot(packet.data || packet, 'Live Item Used Ingest');
      }
    } else if (packetType === 'ITEM_MOVED') {
      if (itemData) handleLiveMoveAction(itemData);
      if (Array.isArray(itemsList) && itemsList.length > 0) {
        applyFullInventorySnapshot(packet.data || packet, 'Live Item Move Ingest');
      }
    } else if (
      packetType === 'FULL_SYNC' ||
      packetType === 'INVENTORY_SNAPSHOT' ||
      packetType === 'RECENT_SNAPSHOT' ||
      (Array.isArray(itemsList) && itemsList.length > 0)
    ) {
      const payloadData = packet.data || packet;
      lastAppliedSnapshotTimeRef.current = packetTime;
      applyFullInventorySnapshot(payloadData, 'Live In-Game Sync');
    } else {
      addRelayLog({
        type: packet.type || 'PONG',
        summary: packet.summary || `📡 In-Game Telemetry: ${packet.message || JSON.stringify(packet)}`,
        status: 'info',
        details: packet,
      });
    }
  };

  // WebSocket & Cloud Live Connection
  const connectLiveWebSocket = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }

    setRelayStatus('waiting_for_game');

    // Cloud Live Stream (SSE)
    const streamUrl = `/api/relay/stream?channel=${encodeURIComponent(syncChannel)}`;
    addRelayLog({
      type: 'PING',
      summary: `Connecting to Cloud Live Stream for Channel [${syncChannel}]...`,
      status: 'info',
    });

    try {
      const sse = new EventSource(streamUrl);
      sseRef.current = sse;

      sse.onopen = () => {
        if (lastInGameActivityTimeRef.current === 0) {
          setRelayStatus('waiting_for_game');
        }
        addRelayLog({
          type: 'HANDSHAKE',
          summary: `✅ Web server stream connected. Polling standby: waiting for in-game automatic sync...`,
          status: 'info',
        });
        // Check for any snapshot already waiting on server
        fetchLatestServerSnapshot(true);
      };

      sse.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);
          if (data.type === 'HANDSHAKE') return;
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
        // EventSource automatically reconnects
        if (lastInGameActivityTimeRef.current === 0) {
          setRelayStatus('connecting');
        }
      };
    } catch (err: any) {
      setRelayStatus('error');
      addRelayLog({
        type: 'PONG',
        summary: `SSE stream connection notice: ${err.message}`,
        status: 'error',
      });
    }

    // Continuous 1.0s background polling ensures 100% sync reliability
    pollTimerRef.current = window.setInterval(() => {
      pollServerTelemetry();
    }, 1000);
  };

  // Direct Local Bridge WebSocket (Direct connection to FFXIV on user's PC)
  const connectDirectLocalBridge = () => {
    if (localWsRef.current) {
      try {
        localWsRef.current.close();
      } catch {}
      localWsRef.current = null;
    }

    try {
      const ws = new WebSocket('ws://127.0.0.1:48921/');
      localWsRef.current = ws;

      ws.onopen = () => {
        setRelayStatus('in_game_active');
        lastInGameActivityTimeRef.current = Date.now();
        addRelayLog({
          type: 'HANDSHAKE',
          summary: '🟢 Direct Local Bridge connected (ws://127.0.0.1:48921). Real-time in-game auto-sync active!',
          status: 'success',
        });
      };

      ws.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);
          if (data) {
            handleIncomingPacket(data);
          }
        } catch (err) {
          console.error('Error parsing direct local bridge packet:', err);
        }
      };

      ws.onerror = () => {
        // Direct local bridge not running if game is not launched
      };

      ws.onclose = () => {
        localWsRef.current = null;
        setTimeout(() => {
          if (relayStatusRef.current !== 'disconnected') {
            connectDirectLocalBridge();
          }
        }, 3000);
      };
    } catch {
      setTimeout(connectDirectLocalBridge, 4000);
    }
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
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    setRelayStatus('disconnected');
  };

  // Auto-connect to Cloud Live Stream and Direct Local Bridge on mount
  useEffect(() => {
    fetchLatestServerSnapshot(true);
    connectLiveWebSocket();
    connectDirectLocalBridge();
    return () => {
      disconnectLiveWebSocket();
    };
  }, [syncChannel, relayEndpoint]);

  // In-Game Simulation Trigger
  const handleTriggerSimulation = (presetId: string) => {
    setRelayStatus('simulated');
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
    setRelayStatus('simulated');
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
      let importedItems: { itemId?: number; name?: string; quantity: number; location: StorageLocation; isHQ: boolean }[] = [];

      if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        const parsed = JSON.parse(trimmed);
        if (parsed.character && parsed.character !== 'Warrior of Light') {
          setCharacter((prev) => ({
            ...prev,
            name: parsed.character || prev.name,
            server: parsed.world || prev.server,
            lastSynced: new Date().toISOString(),
          }));
        }

        const list = extractAllInventoryItems(parsed);
        list.forEach((entry) => {
          const rawId = entry.itemId ?? entry.ItemId ?? entry.item_id ?? entry.id ?? entry.Id ?? entry.rowId ?? entry.RowId;
          const rawName = entry.name ?? entry.Name ?? entry.itemName ?? entry.ItemName ?? entry.item_name ?? entry.english ?? entry.English;
          const rawCount = entry.quantity ?? entry.Quantity ?? entry.count ?? entry.Count ?? entry.qty ?? entry.Qty ?? entry.amount ?? entry.Amount ?? 1;
          const rawContainerId = Number(entry.containerId ?? entry.ContainerId ?? entry.container_id ?? entry.inventoryType ?? entry.InventoryType);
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

          if (rawId || rawName) {
            importedItems.push({
              itemId: typeof rawId === 'number' ? rawId : parseInt(String(rawId), 10) || undefined,
              name: rawName,
              quantity: Math.max(1, typeof rawCount === 'number' ? rawCount : parseInt(String(rawCount), 10) || 1),
              location: parseStorageLocation(rawLoc, typeof rawSlot === 'number' ? rawSlot : parseInt(String(rawSlot), 10), isNaN(rawContainerId) ? undefined : rawContainerId),
              isHQ: rawHQ,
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

      // Format clean inventory snapshot
      const formatted: InventorySlot[] = importedItems.map((it, idx) => {
        const rawId = it.itemId || 1;
        const isHQ = it.isHQ || rawId > 1000000;
        const cleanId = rawId > 1000000 ? rawId % 1000000 : rawId;
        const itemObj = resolveItemSynchronous(cleanId, it.name, isHQ);
        return {
          id: `import-${it.location}-${cleanId}-${isHQ ? 'hq' : 'nq'}-${idx}`,
          itemId: cleanId,
          item: itemObj,
          quantity: Math.min(9999, Math.max(1, it.quantity)),
          location: it.location,
          isHQ: isHQ,
          lastUpdated: new Date().toISOString(),
        };
      });

      setInventory(formatted);
      saveInventoryToStorage(formatted);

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
      setRelayStatus('in_game_active');
      setIsGameRunning(true);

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

  // Direct Local Bridge probe (http://127.0.0.1:48921/)
  const probeLocalPluginBridge = async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1200);
      const res = await fetch('http://127.0.0.1:48921/', {
        signal: controller.signal,
        mode: 'cors',
      });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.items) && data.items.length > 0) {
          const snapTime = Number(data.timestamp || Date.now());
          if (snapTime > lastAppliedSnapshotTimeRef.current) {
            lastAppliedSnapshotTimeRef.current = snapTime;
            lastInGameActivityTimeRef.current = Date.now();
            setRelayStatus('in_game_active');
            applyFullInventorySnapshot(data, 'Local Native Bridge (127.0.0.1:48921)');
          }
        }
      }
    } catch {
      // Local bridge not running or game not focused
    }
  };

  const lastPastedClipboardTextRef = useRef<string>('');

  // Global window paste listener and window focus listener: auto-syncs when switching back from FFXIV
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

    const handleWindowFocus = async () => {
      try {
        if (document.hasFocus() && navigator.clipboard && navigator.clipboard.readText) {
          const text = await navigator.clipboard.readText();
          if (
            text &&
            text.length > 50 &&
            (text.includes('FULL_SYNC') || text.includes('Dalamud Native Plugin') || (text.includes('itemId') && text.includes('location')))
          ) {
            if (text !== lastPastedClipboardTextRef.current) {
              lastPastedClipboardTextRef.current = text;
              handleImportRawInventory(text);
            }
          }
        }
      } catch {
        // Clipboard read may need direct user permission
      }
    };

    window.addEventListener('paste', handleGlobalPaste);
    window.addEventListener('focus', handleWindowFocus);
    return () => {
      window.removeEventListener('paste', handleGlobalPaste);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, []);

  // Background probe for local bridge every 3 seconds
  useEffect(() => {
    const localProbeTimer = window.setInterval(() => {
      probeLocalPluginBridge();
    }, 3000);
    return () => clearInterval(localProbeTimer);
  }, []);

  // Inventory Slot Handlers
  const handleUpdateSlotQuantity = (slotId: string, delta: number) => {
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
  };

  const handleSetSlotQuantity = (slotId: string, quantity: number) => {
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
  };

  const handleTogglePin = (slotId: string) => {
    setInventory((prev) =>
      prev.map((slot) => {
        if (slot.id === slotId) {
          return { ...slot, isPinned: !slot.isPinned };
        }
        return slot;
      })
    );
  };

  const handleMoveLocation = (slotId: string, newLocation: StorageLocation) => {
    setInventory((prev) =>
      prev.map((slot) => {
        if (slot.id === slotId) {
          return { ...slot, location: newLocation };
        }
        return slot;
      })
    );
  };

  const handleDeleteSlot = (slotId: string) => {
    setInventory((prev) => prev.filter((slot) => slot.id !== slotId));
  };

  const handleUpdateInventorySlot = (updatedSlot: InventorySlot) => {
    setInventory((prev) =>
      prev.map((s) => (s.id === updatedSlot.id ? updatedSlot : s))
    );
  };

  const handleAddToInventory = (
    item: FFXIVItem,
    quantity: number,
    location: StorageLocation,
    isHQ: boolean,
    targetGoal?: number,
    note?: string
  ) => {
    // Check if slot with same item & location already exists
    const existingIndex = inventory.findIndex(
      (s) => s.itemId === item.id && s.location === location && s.isHQ === isHQ
    );

    if (existingIndex >= 0) {
      setInventory((prev) =>
        prev.map((s, idx) => {
          if (idx === existingIndex) {
            return {
              ...s,
              quantity: s.quantity + quantity,
              targetGoalQuantity: targetGoal !== undefined ? targetGoal : s.targetGoalQuantity,
              purposeNote: note || s.purposeNote,
              lastUpdated: new Date().toISOString(),
            };
          }
          return s;
        })
      );
    } else {
      const newSlot: InventorySlot = {
        id: 'slot-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
        itemId: item.id,
        item,
        quantity,
        isHQ,
        location,
        targetGoalQuantity: targetGoal,
        purposeNote: note,
        isPinned: false,
        lastUpdated: new Date().toISOString(),
      };
      setInventory((prev) => [newSlot, ...prev]);
    }
  };

  // Quick goal addition from planner
  const handleQuickAddRequirement = (itemId: number, countNeeded: number, note: string) => {
    const item = FFXIV_DATABASE.find((i) => i.id === itemId);
    if (!item) return;

    handleAddToInventory(item, 0, 'inventory_1', false, countNeeded, note);
    setActiveTab('inventory');
  };

  // Quick add from encyclopedia
  const handleQuickAddToBag = (item: FFXIVItem) => {
    handleAddToInventory(item, 1, 'inventory_1', false, undefined, 'Added from Encyclopedia');
  };

  // Clear all items from active inventory
  const handleClearAllItems = () => {
    setInventory([]);
    safeSetItem('ffxiv_inventory', '[]');
  };

  // Attached File handlers
  const handleAttachFile = async (file: File): Promise<{ success: boolean; count: number; error?: string }> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        if (!text || !text.trim()) {
          resolve({ success: false, count: 0, error: 'The selected file was empty.' });
          return;
        }
        const res = handleImportRawInventory(text);
        if (res.success) {
          const fileInfo: AttachedFileInfo = {
            name: file.name,
            itemCount: res.count,
            lastSyncedAt: Date.now(),
            characterName: character.name,
            worldName: character.server,
          };
          setAttachedFile(fileInfo);
          safeSetItem('ffxiv_attached_file_info', JSON.stringify(fileInfo));
          setIsGameRunning(true);
          resolve({ success: true, count: res.count });
        } else {
          resolve({ success: false, count: 0, error: res.error });
        }
      };
      reader.onerror = () => {
        resolve({ success: false, count: 0, error: 'Could not read file from disk.' });
      };
      reader.readAsText(file);
    });
  };

  const handleResetToDefault = () => {
    const freshDefaults = INITIAL_DEFAULT_INVENTORY.map((slot) => {
      const item = FFXIV_DATABASE.find((i) => i.id === slot.itemId) || resolveItemSynchronous(slot.itemId, undefined, slot.isHQ);
      return {
        ...slot,
        isHQ: !!slot.isHQ,
        item,
        lastUpdated: new Date().toISOString(),
      };
    });
    setInventory(freshDefaults);
    saveInventoryToStorage(freshDefaults);
    triggerLootToast({
      type: 'goal_reached',
      title: 'Reset to Full 11-Item Loadout',
      description: 'Restored Bags 1-4 and Chocobo Saddlebag with verified item names and icons.',
    });
  };

  const handleEnrichAndFixAll = () => {
    enrichInventoryItems(inventory, (updated) => {
      setInventory(updated);
      saveInventoryToStorage(updated);
    }, character.datacenter);
    triggerLootToast({
      type: 'loot',
      title: 'Auto-Resolved Item Names',
      description: 'Looked up all placeholder and missing items in the Eorzean database.',
    });
  };

  const handleAddSampleSaddlebagItems = () => {
    const saddlebagDefaults = INITIAL_DEFAULT_INVENTORY.filter((s) => s.location === 'saddlebag').map((slot) => {
      const item = FFXIV_DATABASE.find((i) => i.id === slot.itemId) || resolveItemSynchronous(slot.itemId, undefined, slot.isHQ);
      return {
        ...slot,
        id: `slot-saddlebag-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        isHQ: !!slot.isHQ,
        item,
        lastUpdated: new Date().toISOString(),
      };
    });
    setInventory((prev) => {
      const filtered = prev.filter((s) => s.location !== 'saddlebag');
      const updated = [...filtered, ...saddlebagDefaults];
      saveInventoryToStorage(updated);
      return updated;
    });
    triggerLootToast({
      type: 'loot',
      title: 'Chocobo Saddlebag Populated',
      description: 'Added Grade 8 Dark Matter, Hi-Cordials, and Competence Materia X to Saddlebag.',
    });
  };

  const handleDetachFile = () => {
    setAttachedFile(null);
    safeSetItem('ffxiv_attached_file_info', '');
  };

  const handleTriggerGamePulse = () => {
    lastInGameActivityTimeRef.current = Date.now();
    setRelayStatus('in_game_active');
    setIsGameRunning(true);
  };

  return (
    <div
      className={`min-h-screen relative transition-colors duration-200 ${
        isDarkMode ? 'bg-[#06080E] text-slate-100' : 'bg-[#F8FAFC] text-slate-900'
      }`}
    >
      {/* Global Atmospheric Backdrop in Dark Mode */}
      {isDarkMode && (
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
          <div
            className="absolute inset-0 bg-cover bg-center opacity-25 mix-blend-screen scale-105"
            style={{
              backgroundImage: `radial-gradient(circle at 50% 30%, rgba(14, 116, 144, 0.25) 0%, rgba(8, 47, 73, 0.35) 40%, rgba(6, 8, 14, 0.95) 80%, #06080E 100%), url('https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1600&auto=format&fit=crop&q=80')`,
            }}
          />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-900/15 via-transparent to-black/80" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#06080E] via-transparent to-[#06080E]/70" />
        </div>
      )}

      {/* Top Application Header & Character Status */}
      <Header
        character={character}
        inventory={inventory}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isDarkMode={isDarkMode}
        toggleDarkMode={toggleDarkMode}
        onOpenSyncModal={() => setIsSyncModalOpen(true)}
        onOpenAddItemModal={() => setIsAddItemModalOpen(true)}
        onOpenAiAdvisor={() => setIsAiAdvisorOpen(true)}
        onOpenLiveRelay={() => setIsLiveRelayOpen(true)}
        relayStatus={relayStatus}
        isJsonAttached={attachedFile !== null}
        isGameRunning={isGameRunning}
        attachedFileName={attachedFile?.name}
      />

      {/* Main Container Body */}
      <main className={activeTab === 'gear' ? 'w-full relative z-10' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 relative z-10'}>
        {activeTab === 'inventory' && (
          <InventoryView
            inventory={inventory}
            onSelectItem={(item, slot) => setSelectedInspectItem({ item, slot })}
            onUpdateSlotQuantity={handleUpdateSlotQuantity}
            onSetSlotQuantity={handleSetSlotQuantity}
            onTogglePin={handleTogglePin}
            onMoveLocation={handleMoveLocation}
            onDeleteSlot={handleDeleteSlot}
            onOpenAddItemModal={() => setIsAddItemModalOpen(true)}
            onOpenLiveRelay={() => setIsLiveRelayOpen(true)}
            onClearAllItems={handleClearAllItems}
            onResetToDefaultLoadout={handleResetToDefault}
            onEnrichAndFixAll={handleEnrichAndFixAll}
            onAddSampleSaddlebagItems={handleAddSampleSaddlebagItems}
            onPasteClipboard={handlePasteFromClipboard}
            onImportRawText={handleImportRawInventory}
            relayStatus={relayStatus}
            isDarkMode={isDarkMode}
          />
        )}

        {activeTab === 'gear' && (
          <CharacterGearView
            character={character}
            isDarkMode={isDarkMode}
            onNavigateToTab={(tab) => setActiveTab(tab)}
            onOpenAiAdvisorWithPrompt={(prompt) => {
              setAiAdvisorPrompt(prompt);
              setIsAiAdvisorOpen(true);
            }}
            onOpenLodestoneSyncModal={() => setIsSyncModalOpen(true)}
          />
        )}

        {activeTab === 'relic_planner' && (
          <RelicAndQuestPlanner
            inventory={inventory}
            onSelectItem={(item) => setSelectedInspectItem({ item, slot: null })}
            onQuickAddRequirement={handleQuickAddRequirement}
            isDarkMode={isDarkMode}
          />
        )}

        {activeTab === 'encyclopedia' && (
          <EncyclopediaView
            onSelectItem={(item) => setSelectedInspectItem({ item, slot: null })}
            onQuickAddToBag={handleQuickAddToBag}
            isDarkMode={isDarkMode}
          />
        )}

        {activeTab === 'analytics' && (
          <StorageAnalytics
            inventory={inventory}
            onImportBackup={(imported) => {
              const sanitized = (imported || [])
                .map((slot: any) => {
                  if (!slot) return null;
                  const itemId = Number(slot.itemId) || 10001;
                  const rawName = slot.item?.name || slot.name;
                  const cleanItem = resolveItemFromDatabase(itemId, rawName, slot.isHQ);

                  return {
                    id: slot.id || 'slot-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
                    itemId: cleanItem.id,
                    item: {
                      ...cleanItem,
                      ...(slot.item || {}),
                      utility: {
                        ...cleanItem.utility,
                        ...(slot.item?.utility || {}),
                        marketBoard: {
                          ...cleanItem.utility.marketBoard,
                          ...(slot.item?.utility?.marketBoard || {}),
                        },
                      },
                    },
                    quantity: typeof slot.quantity === 'number' && !isNaN(slot.quantity) ? Math.max(1, slot.quantity) : 1,
                    isHQ: !!slot.isHQ,
                    location: slot.location || 'inventory_1',
                    targetGoalQuantity: slot.targetGoalQuantity,
                    purposeNote: slot.purposeNote,
                    isPinned: !!slot.isPinned,
                    lastUpdated: slot.lastUpdated || new Date().toISOString(),
                  } as InventorySlot;
                })
                .filter((s): s is InventorySlot => {
                  if (!s || !s.item || !s.item.name) return false;
                  const nameLower = s.item.name.toLowerCase();
                  return nameLower !== 'false' && nameLower !== 'true' && nameLower !== 'null';
                });
              setInventory(sanitized);
            }}
            isDarkMode={isDarkMode}
          />
        )}
      </main>

      {/* Real-time In-Game Loot Toast Notifications */}
      <LootToastContainer
        toasts={lootToasts}
        onDismiss={(id) => setLootToasts((prev) => prev.filter((t) => t.id !== id))}
        isDarkMode={isDarkMode}
      />

      {/* Live In-Game Relay & Cloud Sync Modal */}
      <LiveRelayModal
        isOpen={isLiveRelayOpen}
        onClose={() => setIsLiveRelayOpen(false)}
        isDarkMode={isDarkMode}
        status={relayStatus}
        isJsonAttached={attachedFile !== null}
        isGameRunning={isGameRunning}
        attachedFile={attachedFile}
        onAttachFile={handleAttachFile}
        onDetachFile={handleDetachFile}
        onForcePullSnapshot={() => fetchLatestServerSnapshot(true)}
        onScanWorkspace={handleScanWorkspace}
        onImportRawText={handleImportRawInventory}
        onTriggerGamePulse={handleTriggerGamePulse}
        onTriggerSimulation={handleTriggerSimulation}
      />

      {/* Deep Item Utility Inspector Modal */}
      {selectedInspectItem && (
        <ItemUtilityModal
          isOpen={!!selectedInspectItem}
          onClose={() => setSelectedInspectItem(null)}
          item={selectedInspectItem.item}
          inventorySlot={selectedInspectItem.slot}
          onUpdateInventorySlot={handleUpdateInventorySlot}
          onRemoveFromInventory={handleDeleteSlot}
          onAddToInventory={handleAddToInventory}
          currentWorld={character.server}
          isDarkMode={isDarkMode}
        />
      )}

      {/* Lodestone Character Sync Modal */}
      <LodestoneSyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        currentCharacter={character}
        onSelectCharacter={(char) => setCharacter(char)}
        isDarkMode={isDarkMode}
      />

      {/* Add Item to Inventory Modal */}
      <AddItemModal
        isOpen={isAddItemModalOpen}
        onClose={() => setIsAddItemModalOpen(false)}
        onAddItem={handleAddToInventory}
        isDarkMode={isDarkMode}
      />

      {/* Tataru & Ironworks AI Advisor Drawer */}
      <AiLootAdvisor
        isOpen={isAiAdvisorOpen}
        onClose={() => {
          setIsAiAdvisorOpen(false);
          setAiAdvisorPrompt(undefined);
        }}
        inventory={inventory}
        character={character}
        isDarkMode={isDarkMode}
        initialPrompt={aiAdvisorPrompt}
      />
    </div>
  );
}
