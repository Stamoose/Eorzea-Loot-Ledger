import React, { useState, useMemo, useEffect, useDeferredValue, useRef } from 'react';
import {
  Search,
  Shirt,
  Box,
  Wand2,
  Radio,
  Clock,
  Sparkles,
  PackagePlus,
  Layers,
  Palette,
} from 'lucide-react';
import { InventorySlot, FFXIVItem, StorageLocation } from '../types/ffxiv';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { ItemHoverTooltip } from './ItemHoverTooltip';
import { useViewDensity } from '../contexts/ViewDensityContext';
import { ViewDensitySwitcher } from './ViewDensitySwitcher';
import {
  isArmoireStorable,
  isEquippableGear,
  GLAMOUR_ROLE_FILTERS,
  GLAMOUR_SLOT_FILTERS,
  GlamourRoleFilter,
  GlamourSlotFilter,
  getGlamourSlotCategory,
  getGlamourJobRoleInfo,
  getGlamourDyeInfo,
  getGlamourAcquisitionSource,
  getContainerDisplayLabel,
  isExcludedFromOutfitSet,
} from '../utils/glamourHelper';
import { shouldShowItemLevel } from '../utils/itemClassificationHelper';
import { getContainerLastUpdated, formatContainerTimestamp } from '../services/storageService';
import { getLocationBadgeStyle } from '../utils/locationHelper';
import { apiFetch } from '../services/apiConfig';
import { isSuspectPoisonedIlvl400 } from '../services/ffxivApiService';

interface GlamourOutfitInfo {
  outfitId: number;
  outfitName: string;
  classJobCategory?: string;
  dyeCount?: number;
  pieceIds: number[];
}

interface GlamourItemMeta {
  classJobCategory?: string;
  dyeCount?: number;
  uiCategory?: string;
  equipLevel?: number;
  itemLevel?: number;
}

interface CondensableOutfitMatch {
  outfitId: number;
  outfitName: string;
  totalPieces: number;
  inDresserCount: number;
  slotsSaved: number;
  isAllInDresser: boolean;
}

interface GlamourViewProps {
  inventory: InventorySlot[];
  onSelectItem: (item: FFXIVItem, slot: InventorySlot | null) => void;
  onUpdateInventorySlot?: (updatedSlot: InventorySlot) => void;
  onUploadJsonPayload?: (
    rawJson: string,
    fileName?: string
  ) => Promise<{ success: boolean; count: number; character?: string; world?: string; error?: string }>;
  isDarkMode: boolean;
}

type GlamourStorageTab = 'all' | 'glamour_dresser' | 'armoire' | 'ready_to_store';

function isReadyToStoreSourceLocation(location: string): boolean {
  return (
    location === 'inventory_1' ||
    location === 'inventory_2' ||
    location === 'inventory_3' ||
    location === 'inventory_4' ||
    location === 'saddlebag' ||
    location === 'armory_chest' ||
    location.startsWith('retainer_')
  );
}

function getRoleBadgeClasses(
  tone: 'all' | 'tank' | 'healer' | 'melee' | 'ranged' | 'caster' | 'dohdol' | 'neutral',
  isDarkMode: boolean
): string {
  if (!isDarkMode) {
    switch (tone) {
      case 'tank':
        return 'bg-sky-50 text-sky-800 border-sky-200';
      case 'healer':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'melee':
        return 'bg-rose-50 text-rose-800 border-rose-200';
      case 'ranged':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'caster':
        return 'bg-violet-50 text-violet-800 border-violet-200';
      case 'dohdol':
        return 'bg-teal-50 text-teal-800 border-teal-200';
      case 'all':
        return 'bg-slate-100 text-slate-800 border-slate-300';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  }
  switch (tone) {
    case 'tank':
      return 'bg-sky-950/70 text-sky-300 border-sky-500/40';
    case 'healer':
      return 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40';
    case 'melee':
      return 'bg-rose-950/70 text-rose-300 border-rose-500/40';
    case 'ranged':
      return 'bg-amber-950/70 text-amber-300 border-amber-500/40';
    case 'caster':
      return 'bg-violet-950/70 text-violet-300 border-violet-500/40';
    case 'dohdol':
      return 'bg-teal-950/70 text-teal-300 border-teal-500/40';
    case 'all':
      return 'bg-cyan-950/60 text-cyan-200 border-cyan-500/40';
    default:
      return 'bg-slate-900 text-slate-300 border-slate-700';
  }
}

function getDyeBadgeClasses(channels: 0 | 1 | 2, isDarkMode: boolean): string {
  if (!isDarkMode) {
    if (channels === 2) return 'bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200';
    if (channels === 1) return 'bg-teal-50 text-teal-800 border-teal-200';
    return 'bg-slate-100 text-slate-500 border-slate-200';
  }
  if (channels === 2) return 'bg-fuchsia-950/70 text-fuchsia-300 border-fuchsia-500/45';
  if (channels === 1) return 'bg-teal-950/60 text-teal-300 border-teal-500/40';
  return 'bg-slate-900/90 text-slate-400 border-slate-800';
}

export const GlamourView: React.FC<GlamourViewProps> = ({
  inventory,
  onSelectItem,
  isDarkMode,
}) => {
  const PAGE_SIZE = 96;
  const { viewDensity } = useViewDensity();
  const [selectedStorage, setSelectedStorage] = useState<GlamourStorageTab>('all');
  const [selectedSlotCategory, setSelectedSlotCategory] = useState<GlamourSlotFilter>('All');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<GlamourRoleFilter>('All Roles');
  const [onlySpaceSavers, setOnlySpaceSavers] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [hoveredSlotState, setHoveredSlotState] = useState<{
    slot: InventorySlot;
    rect: DOMRect;
  } | null>(null);

  const [cabinetItemIds, setCabinetItemIds] = useState<number[]>([]);
  const [outfitCatalog, setOutfitCatalog] = useState<GlamourOutfitInfo[]>([]);
  const [glamourMetaById, setGlamourMetaById] = useState<Record<number, GlamourItemMeta>>({});
  const glamourMetaByIdRef = useRef<Record<number, GlamourItemMeta>>({});
  glamourMetaByIdRef.current = glamourMetaById;
  const requestedEnrichIdsRef = useRef<Set<number>>(new Set());

  // Load authoritative Armoire (Cabinet) and Outfit Glamour (MirageStoreSetItem) catalog
  useEffect(() => {
    let active = true;
    apiFetch('/api/glamour/catalog')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.success) return;
        if (Array.isArray(data.cabinetItemIds)) {
          setCabinetItemIds(data.cabinetItemIds);
        }
        if (Array.isArray(data.outfits)) {
          setOutfitCatalog(data.outfits);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const cabinetItemIdSet = useMemo(() => new Set<number>(cabinetItemIds), [cabinetItemIds]);

  const { outfitById, outfitsByPieceId } = useMemo(() => {
    const byId = new Map<number, GlamourOutfitInfo>();
    const byPiece = new Map<number, GlamourOutfitInfo[]>();
    for (const outfit of outfitCatalog) {
      byId.set(outfit.outfitId, outfit);
      for (const pid of outfit.pieceIds) {
        const list = byPiece.get(pid);
        if (list) list.push(outfit);
        else byPiece.set(pid, [outfit]);
      }
    }
    return { outfitById: byId, outfitsByPieceId: byPiece };
  }, [outfitCatalog]);

  // Stored glamour items (Glamour Dresser & Armoire)
  const storedGlamourItems = useMemo(() => {
    return inventory.filter(
      (slot) => slot.location === 'glamour_dresser' || slot.location === 'armoire'
    );
  }, [inventory]);

  const dresserCount = useMemo(() => {
    return storedGlamourItems.filter((s) => s.location === 'glamour_dresser').length;
  }, [storedGlamourItems]);

  const armoireCount = useMemo(() => {
    return storedGlamourItems.filter((s) => s.location === 'armoire').length;
  }, [storedGlamourItems]);

  const glamourPrismTotal = useMemo(() => {
    return inventory
      .filter((s) => s.item.name.toLowerCase() === 'glamour prism')
      .reduce((acc, curr) => acc + curr.quantity, 0);
  }, [inventory]);

  // Ready to Store: scan Bags, Armoury Chest & Retainers for glamour-eligible gear not yet in Dresser or Armoire
  const readyToStoreEntries = useMemo(() => {
    const storedIds = new Set<number>();
    const storedNames = new Set<string>();
    const coveredByOutfitIds = new Set<number>();

    for (const s of storedGlamourItems) {
      if (s.itemId > 0) storedIds.add(s.itemId);
      const lower = s.item.name.toLowerCase().trim();
      if (lower) storedNames.add(lower);
      if (s.location === 'glamour_dresser') {
        const outfit = outfitById.get(s.itemId);
        if (outfit) {
          outfit.pieceIds.forEach((pid) => coveredByOutfitIds.add(pid));
        }
      }
    }

    const grouped = new Map<
      string,
      {
        primarySlot: InventorySlot;
        locations: Array<{ location: StorageLocation; retainerName?: string; label: string }>;
      }
    >();

    for (const slot of inventory) {
      if (!isReadyToStoreSourceLocation(slot.location)) continue;
      if (slot.armorySlot === 'SoulCrystals') continue;
      if (!isEquippableGear(slot.item)) continue;

      const lowerName = slot.item.name.toLowerCase().trim();
      if (
        (slot.itemId > 0 && storedIds.has(slot.itemId)) ||
        storedNames.has(lowerName) ||
        (slot.itemId > 0 && coveredByOutfitIds.has(slot.itemId))
      ) {
        continue;
      }

      const groupKey = slot.itemId > 1 ? `id:${slot.itemId}` : `name:${lowerName}`;
      const locLabel = getContainerDisplayLabel(slot.location, slot.retainerName, slot.containerLabel);
      const existing = grouped.get(groupKey);
      if (existing) {
        if (!existing.locations.some((l) => l.location === slot.location && l.label === locLabel)) {
          existing.locations.push({
            location: slot.location,
            retainerName: slot.retainerName,
            label: locLabel,
          });
        }
      } else {
        grouped.set(groupKey, {
          primarySlot: slot,
          locations: [
            {
              location: slot.location,
              retainerName: slot.retainerName,
              label: locLabel,
            },
          ],
        });
      }
    }

    return Array.from(grouped.values());
  }, [inventory, storedGlamourItems, outfitById]);

  const readyToStoreLocationsBySlotId = useMemo(() => {
    const map = new Map<string, Array<{ location: StorageLocation; retainerName?: string; label: string }>>();
    for (const entry of readyToStoreEntries) {
      map.set(entry.primarySlot.id, entry.locations);
    }
    return map;
  }, [readyToStoreEntries]);

  const readyToStoreItems = useMemo(
    () => readyToStoreEntries.map((e) => e.primarySlot),
    [readyToStoreEntries]
  );

  // Background enrichment for ClassJobCategory, DyeCount, uiCategory & LevelItem on stored + ready-to-store items
  useEffect(() => {
    const idsToFetch: number[] = [];
    const currentMetaMap = glamourMetaByIdRef.current;
    const checkSlot = (slot: InventorySlot) => {
      const id = slot.itemId > 1000000 ? slot.itemId % 1000000 : slot.itemId;
      if (!id || id <= 0 || id >= 500000) return;
      if (requestedEnrichIdsRef.current.has(id)) return;
      const existingMeta = currentMetaMap[id];
      const hasClassJob = Boolean(slot.item.classJobCategory || existingMeta?.classJobCategory);
      const hasDye =
        typeof slot.item.dyeCount === 'number' || typeof existingMeta?.dyeCount === 'number';
      const effectiveUiCat = (existingMeta?.uiCategory || slot.item.uiCategory || '').toLowerCase();
      const hasSuspect400 =
        isSuspectPoisonedIlvl400(slot.item.itemLevel, slot.item.name) &&
        (!existingMeta?.itemLevel || isSuspectPoisonedIlvl400(existingMeta.itemLevel, slot.item.name));
      const needsIlvl =
        hasSuspect400 ||
        ((slot.item.itemLevel || 0) <= 1 &&
          (!existingMeta?.itemLevel || existingMeta.itemLevel <= 1) &&
          effectiveUiCat !== 'outfits');
      if (!hasClassJob || !hasDye || needsIlvl) {
        idsToFetch.push(id);
      }
    };

    storedGlamourItems.forEach(checkSlot);
    readyToStoreItems.forEach(checkSlot);

    if (idsToFetch.length === 0) return;
    const uniqueToFetch = Array.from(new Set(idsToFetch));
    uniqueToFetch.forEach((id) => requestedEnrichIdsRef.current.add(id));

    let active = true;
    (async () => {
      const CHUNK = 200;
      for (let i = 0; i < uniqueToFetch.length; i += CHUNK) {
        if (!active) {
          for (let j = i; j < uniqueToFetch.length; j++) {
            requestedEnrichIdsRef.current.delete(uniqueToFetch[j]);
          }
          break;
        }
        const slice = uniqueToFetch.slice(i, i + CHUNK);
        try {
          const res = await apiFetch('/api/glamour/enrich-items', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ids: slice }),
          });
          if (res.ok && active) {
            const json = await res.json();
            if (json?.items && typeof json.items === 'object') {
              setGlamourMetaById((prev) => ({ ...prev, ...json.items }));
            }
          }
        } catch {
          slice.forEach((id) => requestedEnrichIdsRef.current.delete(id));
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [storedGlamourItems, readyToStoreItems]);

  // Space Saver analysis for items currently inside the Glamour Dresser & condensable outfits in Ready to Store
  const {
    armoireEligibleDresserSlotIds,
    condensableOutfitByDresserItemId,
    readyCondensableOutfitByItemId,
    spaceSaverDresserCount,
    armoireMovableCount,
    condensableSetCount,
    reclaimableSlotsTotal,
  } = useMemo(() => {
    const dresserItems = storedGlamourItems.filter((s) => s.location === 'glamour_dresser');
    const dresserIds = new Set<number>();
    const allOwnedIds = new Set<number>();

    for (const s of inventory) {
      if (s.itemId > 0) {
        allOwnedIds.add(s.itemId);
        if (s.location === 'glamour_dresser') {
          dresserIds.add(s.itemId);
        }
      }
    }

    const armoireSlotIds = new Set<string>();
    const outfitMatchByPieceId = new Map<number, CondensableOutfitMatch>();
    const readyOutfitByPieceId = new Map<number, { outfitId: number; outfitName: string; totalPieces: number }>();
    const countedOutfitIds = new Set<number>();
    let outfitSlotsSavedTotal = 0;
    let movableCount = 0;

    for (const slot of dresserItems) {
      const meta = glamourMetaById[slot.itemId];
      const uiCat = meta?.uiCategory || slot.item.uiCategory;
      const isExcludedOutfit = isExcludedFromOutfitSet(slot.item.name);
      const isOutfitBundle =
        !isExcludedOutfit &&
        (outfitById.has(slot.itemId) || (uiCat || '').toLowerCase() === 'outfits');

      // 1. Armoire-eligible check for items inside the Glamour Dresser
      const isArmoire =
        !isOutfitBundle &&
        (cabinetItemIdSet.has(slot.itemId) ||
          isArmoireStorable(slot.item) ||
          Boolean(slot.item.utility?.isArmoireEligible));

      if (isArmoire) {
        armoireSlotIds.add(slot.id);
        movableCount += 1;
      }

      // 2. Complete Outfit Glamour set check
      if (!isOutfitBundle && !isExcludedOutfit) {
        const candidateOutfits = outfitsByPieceId.get(slot.itemId);
        if (candidateOutfits && candidateOutfits.length > 0) {
          for (const outfit of candidateOutfits) {
            const allInDresser = outfit.pieceIds.every((pid) => dresserIds.has(pid));
            const allOwned = outfit.pieceIds.every((pid) => allOwnedIds.has(pid));
            const inDresserCount = outfit.pieceIds.filter((pid) => dresserIds.has(pid)).length;

            if (allInDresser || (allOwned && inDresserCount >= 2)) {
              const slotsSaved = Math.max(1, inDresserCount - 1);
              const existing = outfitMatchByPieceId.get(slot.itemId);
              if (!existing || slotsSaved > existing.slotsSaved) {
                outfitMatchByPieceId.set(slot.itemId, {
                  outfitId: outfit.outfitId,
                  outfitName: outfit.outfitName,
                  totalPieces: outfit.pieceIds.length,
                  inDresserCount,
                  slotsSaved,
                  isAllInDresser: allInDresser,
                });
              }
            }
          }
        }
      }
    }

    for (const slot of readyToStoreItems) {
      if (slot.itemId <= 0 || isExcludedFromOutfitSet(slot.item.name)) continue;
      const candidateOutfits = outfitsByPieceId.get(slot.itemId);
      if (!candidateOutfits || candidateOutfits.length === 0) continue;
      for (const outfit of candidateOutfits) {
        if (outfit.pieceIds.every((pid) => allOwnedIds.has(pid))) {
          readyOutfitByPieceId.set(slot.itemId, {
            outfitId: outfit.outfitId,
            outfitName: outfit.outfitName,
            totalPieces: outfit.pieceIds.length,
          });
          break;
        }
      }
    }

    for (const match of outfitMatchByPieceId.values()) {
      if (!countedOutfitIds.has(match.outfitId)) {
        countedOutfitIds.add(match.outfitId);
        outfitSlotsSavedTotal += match.slotsSaved;
      }
    }

    let saverCount = 0;
    for (const slot of dresserItems) {
      if (armoireSlotIds.has(slot.id) || outfitMatchByPieceId.has(slot.itemId)) {
        saverCount += 1;
      }
    }

    return {
      armoireEligibleDresserSlotIds: armoireSlotIds,
      condensableOutfitByDresserItemId: outfitMatchByPieceId,
      readyCondensableOutfitByItemId: readyOutfitByPieceId,
      spaceSaverDresserCount: saverCount,
      armoireMovableCount: movableCount,
      condensableSetCount: countedOutfitIds.size,
      reclaimableSlotsTotal: movableCount + outfitSlotsSavedTotal,
    };
  }, [storedGlamourItems, readyToStoreItems, inventory, glamourMetaById, outfitById, outfitsByPieceId, cabinetItemIdSet]);

  // Reset pagination whenever storage tab, filters, or search change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    selectedStorage,
    selectedSlotCategory,
    selectedRoleFilter,
    onlySpaceSavers,
    deferredSearchQuery,
  ]);

  const baseItemsForActiveTab = useMemo(() => {
    if (selectedStorage === 'ready_to_store') return readyToStoreItems;
    if (onlySpaceSavers) {
      return storedGlamourItems.filter((s) => s.location === 'glamour_dresser');
    }
    if (selectedStorage === 'glamour_dresser') {
      return storedGlamourItems.filter((s) => s.location === 'glamour_dresser');
    }
    if (selectedStorage === 'armoire') {
      return storedGlamourItems.filter((s) => s.location === 'armoire');
    }
    return storedGlamourItems;
  }, [selectedStorage, onlySpaceSavers, readyToStoreItems, storedGlamourItems]);

  const filteredItems = useMemo(() => {
    const q = deferredSearchQuery.toLowerCase().trim();

    return baseItemsForActiveTab.filter((slot) => {
      const meta = glamourMetaById[slot.itemId];
      const outfitMeta = outfitById.get(slot.itemId);
      const effectiveUiCategory = meta?.uiCategory || slot.item.uiCategory;
      const effectiveClassJob =
        meta?.classJobCategory || outfitMeta?.classJobCategory || slot.item.classJobCategory;

      // Space Saver filter (strictly items inside Glamour Dresser that are Armoire-eligible or condensable Outfit sets)
      if (onlySpaceSavers) {
        if (slot.location !== 'glamour_dresser') return false;
        const isSaver =
          armoireEligibleDresserSlotIds.has(slot.id) ||
          condensableOutfitByDresserItemId.has(slot.itemId);
        if (!isSaver) return false;
      }

      // Slot filter
      if (selectedSlotCategory !== 'All') {
        const slotCat = getGlamourSlotCategory(slot.item, effectiveUiCategory);
        if (slotCat !== selectedSlotCategory) return false;
      }

      const hydratedItemLvl =
        meta?.itemLevel && meta.itemLevel > 0 ? meta.itemLevel : (slot.item.itemLevel || 1);
      const effectiveItemForFilter: FFXIVItem =
        hydratedItemLvl !== slot.item.itemLevel || effectiveUiCategory !== slot.item.uiCategory
          ? {
              ...slot.item,
              itemLevel: hydratedItemLvl,
              uiCategory: effectiveUiCategory,
            }
          : slot.item;
      const isOutfitBundleForFilter =
        !isExcludedFromOutfitSet(slot.item.name) &&
        (Boolean(outfitMeta && outfitMeta.pieceIds.length > 1) ||
          (effectiveUiCategory || '').toLowerCase() === 'outfits');

      // Role / Job filter
      if (selectedRoleFilter !== 'All Roles') {
        const roleInfo = getGlamourJobRoleInfo(
          effectiveItemForFilter,
          effectiveClassJob,
          effectiveUiCategory,
          isOutfitBundleForFilter
        );
        const effectiveEquipLvl = meta?.equipLevel ?? slot.item.equipLevel ?? 1;
        if (selectedRoleFilter === 'All Classes / Lv 1') {
          const matchesAllClassesOrLv1 =
            roleInfo.roles.includes('All Classes / Lv 1') ||
            (effectiveEquipLvl <= 1 && hydratedItemLvl <= 1 && roleInfo.badgeLabel === 'All Classes');
          if (!matchesAllClassesOrLv1) return false;
        } else if (!roleInfo.roles.includes(selectedRoleFilter)) {
          return false;
        }
      }

      if (q) {
        const sourceLabel = getGlamourAcquisitionSource(effectiveItemForFilter).toLowerCase();
        const roleLabel = getGlamourJobRoleInfo(
          effectiveItemForFilter,
          effectiveClassJob,
          effectiveUiCategory,
          isOutfitBundleForFilter
        ).badgeLabel.toLowerCase();
        const outfitMatch = condensableOutfitByDresserItemId.get(slot.itemId);
        return (
          slot.item.name.toLowerCase().includes(q) ||
          sourceLabel.includes(q) ||
          roleLabel.includes(q) ||
          (outfitMatch ? outfitMatch.outfitName.toLowerCase().includes(q) : false) ||
          (slot.item.description && slot.item.description.toLowerCase().includes(q))
        );
      }

      return true;
    });
  }, [
    baseItemsForActiveTab,
    glamourMetaById,
    outfitById,
    onlySpaceSavers,
    armoireEligibleDresserSlotIds,
    condensableOutfitByDresserItemId,
    selectedSlotCategory,
    selectedRoleFilter,
    deferredSearchQuery,
  ]);

  const displayedGlamourItems = useMemo(
    () => filteredItems.slice(0, visibleCount),
    [filteredItems, visibleCount]
  );

  const activeGlamourLabel = useMemo(() => {
    if (selectedStorage === 'glamour_dresser') return 'Glamour Dresser';
    if (selectedStorage === 'armoire') return 'Armoire';
    if (selectedStorage === 'ready_to_store') return 'Bags & Retainers';
    return 'Glamour & Armoire';
  }, [selectedStorage]);

  const activeGlamourLastUpdated = useMemo(() => {
    if (selectedStorage === 'ready_to_store') {
      const rawIso = getContainerLastUpdated('all', inventory);
      return formatContainerTimestamp(rawIso);
    }
    if (selectedStorage === 'all') {
      const d = getContainerLastUpdated('glamour_dresser', storedGlamourItems);
      const a = getContainerLastUpdated('armoire', storedGlamourItems);
      const tD = d ? Date.parse(d) : 0;
      const tA = a ? Date.parse(a) : 0;
      const maxT = Math.max(tD, tA);
      return formatContainerTimestamp(maxT > 0 ? new Date(maxT).toISOString() : null);
    }
    const rawIso = getContainerLastUpdated(selectedStorage, storedGlamourItems);
    return formatContainerTimestamp(rawIso);
  }, [selectedStorage, storedGlamourItems, inventory]);

  const handleSelectSpaceSavers = () => {
    setSelectedStorage('glamour_dresser');
    setOnlySpaceSavers(true);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner & Storage Metrics */}
      <div
        id="glamour-header-banner"
        className={`rounded-2xl p-5 border transition-all ${
          isDarkMode
            ? 'bg-gradient-to-r from-[#0C111F] via-[#1A0E1C] to-[#250F1E] border-rose-900/40 shadow-[0_4px_24px_rgba(0,0,0,0.6)]'
            : 'bg-gradient-to-r from-rose-50 via-pink-50 to-amber-50 border-rose-200'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                  isDarkMode
                    ? 'bg-rose-950/80 border-rose-800 text-rose-300'
                    : 'bg-rose-100 border-rose-200 text-rose-800'
                }`}
              >
                Glamour &amp; Style Wardrobe
              </span>
            </div>
            <div>
              <h1
                className={`font-display text-xl font-bold tracking-[0.02em] ${
                  isDarkMode ? 'text-white' : 'text-slate-900'
                }`}
              >
                Glamour Dresser &amp; Armoire
              </h1>
              <p
                className={`font-readable text-[13px] tracking-[0.01em] ${
                  isDarkMode ? 'text-slate-300' : 'text-slate-600'
                } mt-0.5`}
              >
                Manage your 800-slot Glamour Dresser, Armoire, dye channels, condensable Outfit sets, and storable gear waiting in Bags &amp; Retainers.
              </p>
            </div>
          </div>

          {/* Quick Metrics & Last Updated */}
          <div className="flex flex-col items-start lg:items-end gap-2 min-w-0 shrink-0">
            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
              <div
                id="metric-glamour-dresser"
                className={`px-3.5 py-2 rounded-xl border flex items-center gap-2.5 ${
                  isDarkMode ? 'bg-[#0A0E1A]/90 border-rose-900/60' : 'bg-white border-rose-200 shadow-sm'
                }`}
              >
                <Box className="w-4 h-4 text-rose-400 flex-shrink-0" />
                <div className="leading-tight">
                  <div className={`text-[10px] uppercase font-bold ${isDarkMode ? 'text-rose-300' : 'text-rose-700'}`}>
                    Glamour Dresser
                  </div>
                  <div className={`text-xs font-mono font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                    {dresserCount}{' '}
                    <span className="text-slate-500 font-normal">/ 800 Slots</span>
                  </div>
                </div>
              </div>

              <div
                id="metric-armoire"
                className={`px-3.5 py-2 rounded-xl border flex items-center gap-2.5 whitespace-nowrap ${
                  isDarkMode ? 'bg-[#0A0E1A]/90 border-pink-900/60' : 'bg-white border-pink-200 shadow-sm'
                }`}
              >
                <Shirt className="w-4 h-4 text-pink-400 flex-shrink-0" />
                <div className="leading-tight">
                  <div className={`text-[10px] uppercase font-bold ${isDarkMode ? 'text-pink-300' : 'text-pink-700'}`}>
                    Armoire Outfits
                  </div>
                  <div className={`text-xs font-mono font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                    {armoireCount}{' '}
                    <span className="text-slate-500 font-normal">Stored (Unlimited)</span>
                  </div>
                </div>
              </div>

              <div
                id="metric-glamour-prisms"
                className={`px-3.5 py-2 rounded-xl border flex items-center gap-2.5 whitespace-nowrap ${
                  isDarkMode ? 'bg-[#0A0E1A]/90 border-cyan-900/60' : 'bg-white border-cyan-200 shadow-sm'
                }`}
              >
                <Wand2 className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                <div className="leading-tight">
                  <div className={`text-[10px] uppercase font-bold ${isDarkMode ? 'text-cyan-300' : 'text-cyan-700'}`}>
                    Glamour Prisms
                  </div>
                  <div className={`text-xs font-mono font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                    {glamourPrismTotal} in Bags
                  </div>
                </div>
              </div>
            </div>

            <div
              id="glamour-last-updated-badge"
              className={`inline-flex items-center gap-x-2 px-3 py-1 rounded-xl border text-[11px] max-w-full whitespace-nowrap ${
                isDarkMode
                  ? 'bg-[#07090E]/90 border-rose-950/70 text-slate-300'
                  : 'bg-white/80 border-rose-200 text-slate-600'
              }`}
              title={`Last time ${activeGlamourLabel} was updated from FFXIV`}
            >
              <Clock className="w-3.5 h-3.5 text-rose-400/80 flex-shrink-0" />
              <span className="text-slate-400 font-medium">{activeGlamourLabel} Last Updated:</span>
              <span
                className={`font-mono font-semibold ${
                  activeGlamourLastUpdated === 'Not yet synced'
                    ? 'text-slate-500'
                    : isDarkMode
                    ? 'text-rose-300'
                    : 'text-rose-700'
                }`}
              >
                {activeGlamourLastUpdated}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div
        id="glamour-filter-bar"
        className={`p-3.5 rounded-2xl border space-y-3 ${
          isDarkMode ? 'bg-[#090D17]/90 border-cyan-950/80' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        {/* Top Strip: Single-Row Storage Scope Selector */}
        <div className="flex items-center">
          <div
            className={`flex flex-nowrap items-center gap-1 p-1 rounded-xl border w-fit max-w-full overflow-x-auto ${
              isDarkMode
                ? 'bg-[#060911] border-cyan-950/60'
                : 'bg-slate-100 border-slate-200'
            }`}
          >
            <button
              type="button"
              id="filter-storage-all"
              onClick={() => {
                setSelectedStorage('all');
                setOnlySpaceSavers(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                selectedStorage === 'all' && !onlySpaceSavers
                  ? 'bg-rose-600 text-white shadow-[0_0_12px_rgba(244,63,94,0.45)]'
                  : isDarkMode
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Stored ({storedGlamourItems.length})
            </button>
            <button
              type="button"
              id="filter-storage-dresser"
              onClick={() => {
                setSelectedStorage('glamour_dresser');
                setOnlySpaceSavers(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                selectedStorage === 'glamour_dresser' && !onlySpaceSavers
                  ? 'bg-rose-600 text-white shadow-[0_0_12px_rgba(244,63,94,0.45)]'
                  : isDarkMode
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Glamour Dresser ({dresserCount})
            </button>
            <button
              type="button"
              id="filter-storage-armoire"
              onClick={() => {
                setSelectedStorage('armoire');
                setOnlySpaceSavers(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                selectedStorage === 'armoire' && !onlySpaceSavers
                  ? 'bg-pink-600 text-white shadow-[0_0_12px_rgba(236,72,153,0.45)]'
                  : isDarkMode
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Armoire ({armoireCount})
            </button>
            <button
              type="button"
              id="filter-storage-ready-to-store"
              onClick={() => {
                setSelectedStorage('ready_to_store');
                setOnlySpaceSavers(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                selectedStorage === 'ready_to_store' && !onlySpaceSavers
                  ? 'bg-emerald-600 text-white shadow-[0_0_12px_rgba(16,185,129,0.45)]'
                  : isDarkMode
                  ? 'text-emerald-300/90 hover:text-white'
                  : 'text-emerald-700 hover:text-emerald-900'
              }`}
            >
              <PackagePlus className="w-3.5 h-3.5" />
              <span>Ready to Store ({readyToStoreItems.length})</span>
            </button>
            <button
              type="button"
              id="filter-space-savers"
              onClick={handleSelectSpaceSavers}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                onlySpaceSavers
                  ? 'bg-amber-500 text-slate-950 shadow-[0_0_12px_rgba(245,158,11,0.4)]'
                  : isDarkMode
                  ? 'text-amber-300/90 hover:text-white'
                  : 'text-amber-700 hover:text-amber-900'
              }`}
              title="Show items inside your Glamour Dresser that can be moved to the Armoire or condensed into a single Outfit Glamour slot"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Space Savers ({spaceSaverDresserCount})</span>
            </button>
          </div>
        </div>

        {/* Compact Inline Search & Dropdown Toolbar */}
        <div
          className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-2.5 border-t ${
            isDarkMode ? 'border-cyan-950/40' : 'border-slate-200/80'
          }`}
        >
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              id="input-glamour-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                selectedStorage === 'ready_to_store'
                  ? 'Search storable gear in bags...'
                  : 'Search name, job, source...'
              }
              className={`w-full pl-8 pr-8 py-1.5 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-rose-400 ${
                isDarkMode
                  ? 'bg-[#07090E] border-slate-800 text-white placeholder-slate-500'
                  : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className={`absolute right-2.5 top-1/2 -translate-y-1/2 text-xs cursor-pointer ${
                  isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <select
              id="select-glamour-slot"
              aria-label="Filter by Slot"
              value={selectedSlotCategory}
              onChange={(e) => setSelectedSlotCategory(e.target.value as GlamourSlotFilter)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border outline-none cursor-pointer transition-colors max-w-full min-w-0 ${
                isDarkMode
                  ? 'bg-[#07090E] border-slate-800 text-slate-100 focus:border-rose-400'
                  : 'bg-white border-slate-300 text-slate-800 focus:border-rose-400'
              }`}
            >
              {GLAMOUR_SLOT_FILTERS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot === 'All' ? 'All Slots' : slot}
                </option>
              ))}
            </select>

            <select
              id="select-glamour-role"
              aria-label="Filter by Role"
              value={selectedRoleFilter}
              onChange={(e) => setSelectedRoleFilter(e.target.value as GlamourRoleFilter)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border outline-none cursor-pointer transition-colors max-w-full min-w-0 ${
                isDarkMode
                  ? 'bg-[#07090E] border-slate-800 text-slate-100 focus:border-rose-400'
                  : 'bg-white border-slate-300 text-slate-800 focus:border-rose-400'
              }`}
            >
              {GLAMOUR_ROLE_FILTERS.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>

            <ViewDensitySwitcher isDarkMode={isDarkMode} accent="rose" />
          </div>
        </div>
      </div>

      {/* Space Saver Optimization Banner when active */}
      {onlySpaceSavers && (
        <div
          className={`px-4 py-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
            isDarkMode
              ? 'bg-amber-950/20 border-amber-500/40 text-amber-200'
              : 'bg-amber-50 border-amber-300 text-amber-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>Glamour Dresser Space Optimization:</strong>{' '}
              {spaceSaverDresserCount > 0 ? (
                <>
                  Reclaim up to <strong className="font-mono">{reclaimableSlotsTotal}</strong> Dresser slot
                  {reclaimableSlotsTotal === 1 ? '' : 's'} ({armoireMovableCount} Armoire-eligible ·{' '}
                  {condensableSetCount} complete Outfit Glamour set{condensableSetCount === 1 ? '' : 's'}).
                </>
              ) : (
                'Your Glamour Dresser has no Armoire-eligible items or uncondensed complete Outfit sets right now.'
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setOnlySpaceSavers(false)}
            className="text-[11px] font-semibold underline hover:opacity-80 cursor-pointer"
          >
            Show All Dresser Items
          </button>
        </div>
      )}

      {/* Main Grid or Empty State */}
      {selectedStorage !== 'ready_to_store' && storedGlamourItems.length === 0 ? (
        <div
          id="glamour-empty-state-no-items"
          className={`rounded-2xl p-8 sm:p-10 text-center border ${
            isDarkMode
              ? 'bg-[#090D17]/80 border-cyan-950/80 text-slate-400'
              : 'bg-white border-slate-200 text-slate-600'
          }`}
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-rose-950/40 border border-rose-500/30 flex items-center justify-center text-rose-400 shadow-[0_0_24px_rgba(244,63,94,0.2)]">
            <Shirt className="w-8 h-8 text-rose-400" />
          </div>
          <h3 className={`text-base font-bold mb-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            Waiting for In-Game Glamour Dresser / Armoire
          </h3>
          <p className="text-xs max-w-lg mx-auto text-slate-400 mb-5 leading-relaxed">
            In Final Fantasy XIV, your Glamour Dresser (800 slots) and Armoire are only sent by the game server when you open them inside an Inn Room (or Squadron Barracks). Simply open your Glamour Dresser or Armoire in-game and the Dalamud plugin will stream them here automatically in real time.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto mt-4 text-left">
            <div className="p-3.5 rounded-xl bg-[#06080F] border border-rose-950/60 flex items-start gap-3">
              <Box className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-white">1. Open Glamour Dresser in Inn Room</h4>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-normal">
                  Interact with the Glamour Dresser in any Inn Room so FFXIV loads your 800-slot PrismBox array into memory.
                </p>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#06080F] border border-pink-950/60 flex items-start gap-3">
              <Radio className="w-5 h-5 text-pink-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-white">2. Automatic Real-Time Sync</h4>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-normal">
                  As soon as opened, the plugin automatically streams and caches your Glamour Dresser and Armoire items—even after you leave the Inn Room.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : filteredItems.length === 0 ? (
        <div
          className={`p-10 text-center rounded-2xl border ${
            isDarkMode ? 'border-slate-800 bg-[#070A14] text-slate-400' : 'border-slate-200 bg-slate-50 text-slate-600'
          }`}
        >
          {selectedStorage === 'armoire' && armoireCount === 0 ? (
            <>
              <Shirt className="w-8 h-8 mx-auto mb-2.5 text-pink-400" />
              <h4 className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                Waiting for In-Game Armoire
              </h4>
              <p className="text-xs text-slate-400 mt-1.5 max-w-xl mx-auto leading-relaxed">
                FFXIV only loads your Armoire bitmask (<code className="text-pink-300 font-mono">UIState.Instance()-&gt;Cabinet</code>) when you interact with the <strong>Armoire</strong> in an Inn Room and select <strong>Remove from Armoire</strong> (or click <strong>Open Armoire</strong> inside the Glamour Dresser). Once opened in-game, it will stream here automatically in real time.
              </p>
            </>
          ) : selectedStorage === 'ready_to_store' && readyToStoreItems.length === 0 ? (
            <>
              <PackagePlus className="w-8 h-8 mx-auto mb-2.5 text-emerald-400" />
              <h4 className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                All Storable Gear Is Already in Your Wardrobe
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                Every glamour-eligible piece in your Bags, Armoury Chest, and Retainers is already stored in your Glamour Dresser or Armoire.
              </p>
            </>
          ) : (
            <>
              <Search className="w-8 h-8 mx-auto mb-2 text-slate-600" />
              <h4 className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                No Matching Glamour Pieces
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                Try adjusting your search query, slot filter, or role filter above.
              </p>
            </>
          )}
        </div>
      ) : (
        <>
          <div
            id="glamour-items-rows"
            className={
              viewDensity === 'grid'
                ? 'grid grid-cols-5 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-[repeat(auto-fill,minmax(58px,1fr))] gap-1.5'
                : viewDensity === 'compact'
                ? `rounded-xl border divide-y overflow-hidden ${
                    isDarkMode
                      ? 'bg-[#080D1A] border-rose-950/60 divide-rose-950/40'
                      : 'bg-white border-rose-200/80 divide-rose-100'
                  }`
                : 'grid grid-cols-1 xl:grid-cols-2 gap-3'
            }
          >
            {displayedGlamourItems.map((slot) => {
              const isReadyTab = selectedStorage === 'ready_to_store';
              const isDresserStored = slot.location === 'glamour_dresser';
              const meta = glamourMetaById[slot.itemId];
              const outfitMeta = outfitById.get(slot.itemId);
              const effectiveUiCategory = meta?.uiCategory || slot.item.uiCategory;
              const effectiveClassJob =
                meta?.classJobCategory || outfitMeta?.classJobCategory || slot.item.classJobCategory;
              const effectiveItemLevel =
                meta?.itemLevel && meta.itemLevel > 0
                  ? meta.itemLevel
                  : isSuspectPoisonedIlvl400(slot.item.itemLevel, slot.item.name)
                  ? 0
                  : (slot.item.itemLevel || 1);
              const effectiveEquipLevel =
                typeof meta?.equipLevel === 'number' && meta.equipLevel > 0
                  ? meta.equipLevel
                  : slot.item.equipLevel;

              // For Outfit Glamour bundles, prefer representative armor piece's DyeCount if bundle reports 0
              const effectiveDyeCount =
                outfitMeta && typeof outfitMeta.dyeCount === 'number' && outfitMeta.dyeCount > 0
                  ? outfitMeta.dyeCount
                  : meta?.dyeCount ?? slot.item.dyeCount;

              const effectiveItem: FFXIVItem =
                effectiveItemLevel !== slot.item.itemLevel ||
                effectiveEquipLevel !== slot.item.equipLevel ||
                effectiveUiCategory !== slot.item.uiCategory ||
                effectiveClassJob !== slot.item.classJobCategory ||
                effectiveDyeCount !== slot.item.dyeCount
                  ? {
                      ...slot.item,
                      itemLevel: effectiveItemLevel,
                      equipLevel: effectiveEquipLevel,
                      uiCategory: effectiveUiCategory,
                      classJobCategory: effectiveClassJob,
                      dyeCount: effectiveDyeCount,
                    }
                  : slot.item;
              const effectiveSlot: InventorySlot =
                effectiveItem === slot.item ? slot : { ...slot, item: effectiveItem };

              const isOutfitBundle =
                !isExcludedFromOutfitSet(slot.item.name) &&
                (Boolean(outfitMeta && outfitMeta.pieceIds.length > 1) ||
                  (effectiveUiCategory || '').toLowerCase() === 'outfits');

              const isArmoireEligible =
                !isOutfitBundle &&
                (cabinetItemIdSet.has(slot.itemId) ||
                  isArmoireStorable(effectiveItem) ||
                  Boolean(slot.item.utility?.isArmoireEligible));

              const outfitCondenseMatch = isDresserStored
                ? condensableOutfitByDresserItemId.get(slot.itemId)
                : undefined;

              const readyOutfitMatch = isReadyTab
                ? readyCondensableOutfitByItemId.get(slot.itemId)
                : undefined;

              const isSpaceSaverHighlight =
                isDresserStored && (isArmoireEligible || Boolean(outfitCondenseMatch));

              const roleInfo = getGlamourJobRoleInfo(
                effectiveItem,
                effectiveClassJob,
                effectiveUiCategory,
                isOutfitBundle
              );
              const dyeInfo = getGlamourDyeInfo(effectiveItem, effectiveDyeCount);
              const acquisitionSource = getGlamourAcquisitionSource(effectiveItem);
              const readyLocations = isReadyTab
                ? readyToStoreLocationsBySlotId.get(slot.id) || [
                    {
                      location: slot.location,
                      retainerName: slot.retainerName,
                      label: getContainerDisplayLabel(slot.location, slot.retainerName, slot.containerLabel),
                    },
                  ]
                : [];

              if (viewDensity === 'grid') {
                const showIlvl = shouldShowItemLevel(
                  effectiveItemLevel,
                  'Gear & Glamour',
                  slot.item.name
                );
                return (
                  <button
                    key={slot.id}
                    id={`glamour-row-${slot.id}`}
                    type="button"
                    onClick={() => {
                      setHoveredSlotState(null);
                      onSelectItem(effectiveItem, effectiveSlot);
                    }}
                    onMouseEnter={(e) => {
                      setHoveredSlotState({
                        slot: effectiveSlot,
                        rect: e.currentTarget.getBoundingClientRect(),
                      });
                    }}
                    onMouseLeave={() => {
                      setHoveredSlotState((prev) => (prev?.slot.id === slot.id ? null : prev));
                    }}
                    className={`group relative aspect-square rounded-xl border p-1 transition-all cursor-pointer flex items-center justify-center ${
                      isSpaceSaverHighlight
                        ? isDarkMode
                          ? 'bg-[#10121E] border-amber-500/60 hover:border-amber-400'
                          : 'bg-amber-50/70 border-amber-400 hover:border-amber-500'
                        : isDresserStored
                        ? isDarkMode
                          ? 'bg-[#080D1A] border-rose-950/60 hover:border-rose-400/70'
                          : 'bg-white border-rose-200 hover:border-rose-400'
                        : isDarkMode
                        ? 'bg-[#080D1A] border-pink-950/60 hover:border-pink-400/70'
                        : 'bg-white border-pink-200 hover:border-pink-400'
                    }`}
                  >
                    <FFXIVItemIcon
                      icon={slot.item.icon}
                      name={slot.item.name}
                      itemId={slot.itemId}
                      category="Gear & Glamour"
                      isHQ={slot.isHQ}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                      sizeClassName="w-full h-full"
                    />
                    {isOutfitBundle ? (
                      <span className="absolute top-0.5 left-0.5 px-1 rounded text-[8px] font-bold bg-violet-950/90 text-violet-200 border border-violet-500/50 leading-tight pointer-events-none">
                        SET
                      </span>
                    ) : showIlvl ? (
                      <span className="absolute top-0.5 left-0.5 px-1 rounded text-[8.5px] font-mono font-bold bg-black/80 text-indigo-200 leading-tight pointer-events-none">
                        i{effectiveItemLevel}
                      </span>
                    ) : null}
                    <span
                      className={`absolute bottom-0.5 right-0.5 w-2 h-2 rounded-full border border-black/60 pointer-events-none ${
                        isSpaceSaverHighlight || (isReadyTab && isArmoireEligible)
                          ? 'bg-amber-400'
                          : isDresserStored
                          ? 'bg-rose-400'
                          : slot.location === 'armoire'
                          ? 'bg-pink-400'
                          : 'bg-emerald-400'
                      }`}
                    />
                  </button>
                );
              }

              if (viewDensity === 'compact') {
                return (
                  <div
                    key={slot.id}
                    id={`glamour-row-${slot.id}`}
                    onClick={() => {
                      setHoveredSlotState(null);
                      onSelectItem(effectiveItem, effectiveSlot);
                    }}
                    onMouseEnter={(e) => {
                      setHoveredSlotState({
                        slot: effectiveSlot,
                        rect: e.currentTarget.getBoundingClientRect(),
                      });
                    }}
                    onMouseLeave={() => {
                      setHoveredSlotState((prev) => (prev?.slot.id === slot.id ? null : prev));
                    }}
                    className={`group min-h-[34px] py-1.5 px-3 transition-colors cursor-pointer flex items-center justify-between gap-2.5 min-w-0 ${
                      isSpaceSaverHighlight
                        ? isDarkMode
                          ? 'bg-amber-950/15 hover:bg-amber-950/25'
                          : 'bg-amber-50/50 hover:bg-amber-50'
                        : isDarkMode
                        ? 'hover:bg-[#0E1528]'
                        : 'hover:bg-rose-50/50'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="relative w-6 h-6 rounded bg-black/50 border border-slate-800/80 p-0.5 flex items-center justify-center shrink-0">
                        <FFXIVItemIcon
                          icon={slot.item.icon}
                          name={slot.item.name}
                          itemId={slot.itemId}
                          category="Gear & Glamour"
                          isHQ={slot.isHQ}
                          className="w-full h-full object-contain"
                          sizeClassName="w-5 h-5"
                        />
                      </div>

                      <span
                        className={`text-xs font-semibold truncate min-w-0 group-hover:text-rose-300 ${
                          isDarkMode ? 'text-white' : 'text-slate-900'
                        }`}
                        title={slot.item.name}
                      >
                        {slot.item.name}
                      </span>

                      {shouldShowItemLevel(effectiveItemLevel, 'Gear & Glamour', slot.item.name) && (
                        <span className="text-[10px] font-mono font-bold px-1 rounded border bg-indigo-950/70 text-indigo-300 border-indigo-500/40 whitespace-nowrap shrink-0">
                          i{effectiveItemLevel}
                        </span>
                      )}

                      {isOutfitBundle && (
                        <span
                          className={`text-[9.5px] font-semibold px-1.5 rounded border whitespace-nowrap shrink-0 ${
                            isDarkMode
                              ? 'bg-violet-950/70 text-violet-300 border-violet-500/40'
                              : 'bg-violet-100 text-violet-800 border-violet-300'
                          }`}
                        >
                          Outfit
                        </span>
                      )}

                      <span
                        className={`hidden sm:inline-block text-[10px] font-semibold px-1.5 py-0.2 rounded border whitespace-nowrap shrink-0 ${getRoleBadgeClasses(
                          roleInfo.tone,
                          isDarkMode
                        )}`}
                      >
                        {roleInfo.badgeLabel}
                      </span>

                      <span
                        className={`hidden lg:inline-block flex-1 min-w-0 text-[11px] truncate ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-600'
                        }`}
                        title={acquisitionSource}
                      >
                        {acquisitionSource}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`hidden md:inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.2 rounded border whitespace-nowrap ${getDyeBadgeClasses(
                          dyeInfo.channels,
                          isDarkMode
                        )}`}
                      >
                        <Palette className="w-2.5 h-2.5 shrink-0" />
                        <span>{dyeInfo.channels > 0 ? `${dyeInfo.channels}x` : '0'}</span>
                      </span>

                      {isReadyTab ? (
                        <>
                          {readyLocations[0] && (
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border whitespace-nowrap ${getLocationBadgeStyle(
                                readyLocations[0].location,
                                readyLocations[0].location.startsWith('retainer_'),
                                isDarkMode
                              )}`}
                            >
                              {readyLocations[0].label}
                              {readyLocations.length > 1 ? ` +${readyLocations.length - 1}` : ''}
                            </span>
                          )}
                          {isArmoireEligible && (
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.2 rounded border whitespace-nowrap ${
                                isDarkMode
                                  ? 'bg-pink-950/70 text-pink-300 border-pink-500/45'
                                  : 'bg-pink-100 text-pink-800 border-pink-300'
                              }`}
                            >
                              Armoire
                            </span>
                          )}
                        </>
                      ) : isDresserStored ? (
                        <>
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border whitespace-nowrap ${
                              isDarkMode
                                ? 'bg-rose-950/60 text-rose-300 border-rose-500/40'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            Dresser
                          </span>
                          {isArmoireEligible && (
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.2 rounded border whitespace-nowrap ${
                                isDarkMode
                                  ? 'bg-pink-950/75 text-pink-200 border-pink-500/45'
                                  : 'bg-pink-100 text-pink-800 border-pink-300'
                              }`}
                              title="Move to Armoire to free 1 slot"
                            >
                              Armoire (-1)
                            </span>
                          )}
                          {outfitCondenseMatch && (
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.2 rounded border whitespace-nowrap ${
                                isDarkMode
                                  ? 'bg-amber-950/75 text-amber-200 border-amber-500/45'
                                  : 'bg-amber-100 text-amber-900 border-amber-300'
                              }`}
                              title={`Condense into ${outfitCondenseMatch.outfitName}`}
                            >
                              Condense (-{outfitCondenseMatch.slotsSaved})
                            </span>
                          )}
                        </>
                      ) : (
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border whitespace-nowrap ${
                            isDarkMode
                              ? 'bg-pink-950/60 text-pink-300 border-pink-500/40'
                              : 'bg-pink-50 text-pink-700 border-pink-200'
                          }`}
                        >
                          Armoire
                        </span>
                      )}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={slot.id}
                  id={`glamour-row-${slot.id}`}
                  onClick={() => {
                    setHoveredSlotState(null);
                    onSelectItem(effectiveItem, effectiveSlot);
                  }}
                  onMouseEnter={(e) => {
                    setHoveredSlotState({
                      slot: effectiveSlot,
                      rect: e.currentTarget.getBoundingClientRect(),
                    });
                  }}
                  onMouseLeave={() => {
                    setHoveredSlotState((prev) => (prev?.slot.id === slot.id ? null : prev));
                  }}
                  className={`group py-2.5 px-3.5 rounded-xl border transition-all duration-200 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0 ${
                    isSpaceSaverHighlight
                      ? isDarkMode
                        ? 'bg-[#10121E] hover:bg-[#16192A] border-amber-500/50 hover:border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.12)]'
                        : 'bg-amber-50/40 hover:bg-amber-50 border-amber-300 hover:border-amber-400 shadow-xs'
                      : isDarkMode
                      ? 'bg-[#080D1A] hover:bg-[#0E1528] border-rose-950/60 hover:border-rose-500/60 shadow-sm hover:shadow-[0_0_16px_rgba(244,63,94,0.2)]'
                      : 'bg-white hover:bg-rose-50/50 border-rose-200/80 hover:border-rose-400 shadow-xs'
                  }`}
                >
                  {/* Left: Icon, Name, ilvl, Role/Job, Origin Source & Dyeability */}
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="relative w-10 h-10 rounded-lg bg-black/60 border border-slate-800/80 p-1 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform mt-0.5">
                      <FFXIVItemIcon
                        icon={slot.item.icon}
                        name={slot.item.name}
                        itemId={slot.itemId}
                        category="Gear & Glamour"
                        isHQ={slot.isHQ}
                        className="w-full h-full object-contain"
                        sizeClassName="w-8 h-8"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center flex-nowrap gap-1.5 min-w-0">
                        <h4
                          className={`text-sm font-bold leading-snug truncate min-w-0 group-hover:text-rose-300 ${
                            isDarkMode ? 'text-white' : 'text-slate-900'
                          }`}
                          title={slot.item.name}
                        >
                          {slot.item.name}
                        </h4>
                        {shouldShowItemLevel(
                          effectiveItemLevel,
                          'Gear & Glamour',
                          slot.item.name
                        ) && (
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded border bg-indigo-950/70 text-indigo-300 border-indigo-500/40 whitespace-nowrap shrink-0">
                            ilvl {effectiveItemLevel}
                          </span>
                        )}
                        {isOutfitBundle && (
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border whitespace-nowrap shrink-0 ${
                              isDarkMode
                                ? 'bg-violet-950/70 text-violet-300 border-violet-500/40'
                                : 'bg-violet-100 text-violet-800 border-violet-300'
                            }`}
                            title={
                              outfitMeta
                                ? `Condensed Outfit Glamour (${outfitMeta.pieceIds.length} pieces stored in 1 slot)`
                                : 'Condensed Outfit Glamour (stored in 1 slot)'
                            }
                          >
                            Outfit Set
                          </span>
                        )}
                      </div>

                      <div className="flex items-center flex-nowrap gap-1.5 min-w-0 overflow-hidden">
                        <span
                          className={`text-[10.5px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap shrink-0 ${getRoleBadgeClasses(
                            roleInfo.tone,
                            isDarkMode
                          )}`}
                        >
                          {roleInfo.badgeLabel}
                        </span>

                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded border whitespace-nowrap truncate min-w-0 ${
                            isDarkMode
                              ? 'bg-[#07090E] text-slate-300 border-slate-800'
                              : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                          title={acquisitionSource}
                        >
                          {acquisitionSource}
                        </span>

                        <span
                          className={`text-[10.5px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${getDyeBadgeClasses(
                            dyeInfo.channels,
                            isDarkMode
                          )}`}
                        >
                          <Palette className="w-3 h-3 opacity-80 shrink-0" />
                          <span>{dyeInfo.label}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Storage Badge / Bag & Retainer Locations + Actionable Slot-Saving Callouts */}
                  <div className="flex flex-col items-start sm:items-end justify-center gap-1.5 shrink-0 text-left sm:text-right pl-13 sm:pl-0 max-w-full">
                    {isReadyTab ? (
                      <>
                        <div className="flex flex-wrap items-center justify-start sm:justify-end gap-1 max-w-full sm:max-w-[220px]">
                          {readyLocations.map((loc, idx) => (
                            <span
                              key={`${loc.location}-${idx}`}
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap ${getLocationBadgeStyle(
                                loc.location,
                                loc.location.startsWith('retainer_'),
                                isDarkMode
                              )}`}
                            >
                              {loc.label}
                            </span>
                          ))}
                        </div>
                        {isArmoireEligible ? (
                          <span
                            className={`text-[10.5px] font-bold px-2 py-0.5 rounded border whitespace-nowrap inline-flex items-center gap-1 ${
                              isDarkMode
                                ? 'bg-pink-950/70 text-pink-300 border-pink-500/45'
                                : 'bg-pink-100 text-pink-800 border-pink-300'
                            }`}
                            title="Can be stored in the unlimited Armoire for free"
                          >
                            <Sparkles className="w-3 h-3 shrink-0" />
                            <span>Armoire Eligible</span>
                          </span>
                        ) : readyOutfitMatch ? (
                          <span
                            className={`text-[10.5px] font-bold px-2 py-0.5 rounded border whitespace-nowrap inline-flex items-center gap-1 ${
                              isDarkMode
                                ? 'bg-amber-950/75 text-amber-200 border-amber-500/45'
                                : 'bg-amber-100 text-amber-900 border-amber-300'
                            }`}
                            title={`Part of condensable Outfit Set: ${readyOutfitMatch.outfitName} (${readyOutfitMatch.totalPieces} pieces owned — condenses into 1 Dresser slot)`}
                          >
                            <Layers className="w-3 h-3 shrink-0" />
                            <span>Outfit Set</span>
                          </span>
                        ) : null}
                      </>
                    ) : isDresserStored ? (
                      <>
                        <span
                          className={`text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                            isDarkMode ? 'text-rose-300' : 'text-rose-700'
                          }`}
                        >
                          <Box className={`w-3.5 h-3.5 ${isDarkMode ? 'text-rose-400' : 'text-rose-600'}`} />
                          <span>Glamour Dresser</span>
                        </span>

                        {isArmoireEligible && (
                          <span
                            className={`text-[10.5px] font-bold px-2 py-0.5 rounded border whitespace-nowrap inline-flex items-center gap-1 ${
                              isDarkMode
                                ? 'bg-pink-950/75 text-pink-200 border-pink-500/45'
                                : 'bg-pink-100 text-pink-800 border-pink-300'
                            }`}
                            title="Move this item out of your Glamour Dresser into the unlimited Armoire to free 1 slot"
                          >
                            <Sparkles className="w-3 h-3 shrink-0" />
                            <span>Armoire Eligible · Frees 1 slot</span>
                          </span>
                        )}

                        {outfitCondenseMatch && (
                          <span
                            className={`text-[10.5px] font-bold px-2 py-0.5 rounded border whitespace-nowrap inline-flex items-center gap-1 ${
                              isDarkMode
                                ? 'bg-amber-950/75 text-amber-200 border-amber-500/45'
                                : 'bg-amber-100 text-amber-900 border-amber-300'
                            }`}
                            title={`Condense into ${outfitCondenseMatch.outfitName} (${outfitCondenseMatch.inDresserCount}/${outfitCondenseMatch.totalPieces} pieces in Dresser)`}
                          >
                            <Layers className="w-3 h-3 shrink-0" />
                            <span>
                              Outfit Condense · Frees {outfitCondenseMatch.slotsSaved} slot
                              {outfitCondenseMatch.slotsSaved === 1 ? '' : 's'}
                            </span>
                          </span>
                        )}

                        {onlySpaceSavers && outfitCondenseMatch && (
                          <span
                            className={`text-[10px] font-medium break-words max-w-full sm:max-w-[220px] ${
                              isDarkMode ? 'text-amber-300/85' : 'text-amber-800'
                            }`}
                            title={outfitCondenseMatch.outfitName}
                          >
                            {outfitCondenseMatch.outfitName}
                          </span>
                        )}
                      </>
                    ) : (
                      <span
                        className={`text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                          isDarkMode ? 'text-pink-300' : 'text-pink-700'
                        }`}
                      >
                        <Shirt className={`w-3.5 h-3.5 ${isDarkMode ? 'text-pink-400' : 'text-pink-600'}`} />
                        <span>Armoire</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {filteredItems.length > displayedGlamourItems.length && (
            <div
              id="glamour-pagination-bar"
              className={`mt-4 p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
                isDarkMode
                  ? 'bg-[#0B101B]/85 border-rose-950/70 text-slate-300'
                  : 'bg-white border-rose-200 text-slate-700 shadow-sm'
              }`}
            >
              <span>
                Showing{' '}
                <strong className="font-mono">{displayedGlamourItems.length.toLocaleString()}</strong>{' '}
                of <strong className="font-mono">{filteredItems.length.toLocaleString()}</strong> pieces
              </span>
              <div className="flex items-center gap-2">
                <button
                  id="btn-glamour-load-more"
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className={`px-3.5 py-1.5 rounded-xl font-semibold border transition-all cursor-pointer ${
                    isDarkMode
                      ? 'bg-rose-500/20 hover:bg-rose-500/30 border-rose-400/50 text-rose-300'
                      : 'bg-rose-50 hover:bg-rose-100 border-rose-300 text-rose-800'
                  }`}
                >
                  Load {Math.min(PAGE_SIZE, filteredItems.length - displayedGlamourItems.length)} More
                </button>
                {filteredItems.length - displayedGlamourItems.length > PAGE_SIZE && (
                  <button
                    id="btn-glamour-show-all"
                    type="button"
                    onClick={() => setVisibleCount(filteredItems.length)}
                    className={`px-3.5 py-1.5 rounded-xl font-semibold border transition-all cursor-pointer ${
                      isDarkMode
                        ? 'bg-[#07090E] hover:bg-[#121927] border-slate-700 text-slate-300'
                        : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
                    }`}
                  >
                    Show All ({filteredItems.length.toLocaleString()})
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {hoveredSlotState && (
        <ItemHoverTooltip
          slot={hoveredSlotState.slot}
          anchorRect={hoveredSlotState.rect}
          isDarkMode={isDarkMode}
        />
      )}
    </div>
  );
};
