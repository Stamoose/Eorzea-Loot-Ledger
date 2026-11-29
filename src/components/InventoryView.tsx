import React, { useState, useMemo, useDeferredValue, useEffect, useCallback, useRef, useImperativeHandle } from 'react';
import {
  Search,
  Award,
  ArrowUpDown,
  Tag,
  Clock,
  Layers,
  RefreshCw,
  Compass,
  Loader2,
  Globe,
  Lock,
} from 'lucide-react';
import { InventorySlot, StorageLocation, FFXIVItem } from '../types/ffxiv';
import { getSmartIconFallback } from '../services/ffxivApiService';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { ItemHoverTooltip, deriveAuthenticRarity } from './ItemHoverTooltip';
import { checkItemSafeToDiscard } from '../utils/relicProgressManager';
import { buildRaidOwnershipIndex, RaidOwnershipIndex } from '../utils/raidProgressManager';
import { cleanRetainerDisplayName, formatSlotLocationLabel } from '../utils/locationHelper';
import { classifyFFXIVItem, getAuthenticCategory, isActualEquippableGear, isExplicitlyNonUniqueItem, isVendorUnsellableItem, shouldShowItemLevel } from '../utils/itemClassificationHelper';
import {
  getStorageContainersMeta,
  getContainerLastUpdated,
  formatContainerTimestamp,
  isNewLootActive,
} from '../services/storageService';
import {
  UniversalisPriceEntry,
  MarketPriceScope,
  DEFAULT_UNIVERSALIS_WORLD,
  UNIVERSALIS_NA_REGION,
  getAllFreshCachedPrices,
  getCachedUniversalisPrice,
  getEffectiveMarketPriceInfo,
  getHomePriceInfoFromRegionCache,
  fetchUniversalisBatchPrices,
  fetchUniversalisSinglePrice,
} from '../services/universalisService';
import { ItemUsageIndicator, isValidMeldableMateria } from './ItemUsageIndicator';
import { RetainerEquippedPaperdoll } from './RetainerEquippedPaperdoll';
import { useViewDensity } from '../contexts/ViewDensityContext';
import { ViewDensitySwitcher } from './ViewDensitySwitcher';
import { InventoryGridSection } from './InventoryGridSection';

interface InventoryViewProps {
  inventory: InventorySlot[];
  selectedLocation: StorageLocation;
  onSelectLocation: (loc: StorageLocation) => void;
  quickJumpRequest?: { slotId: string; nonce: number } | null;
  onSelectItem: (item: FFXIVItem, slot: InventorySlot) => void;
  onUpdateSlotQuantity?: (slotId: string, delta: number) => void;
  onSetSlotQuantity?: (slotId: string, quantity: number) => void;
  onMoveLocation: (slotId: string, newLocation: StorageLocation) => void;
  onDeleteSlot: (slotId: string) => void;
  onOpenLiveRelay?: () => void;
  onForcePullSnapshot?: () => Promise<{ success: boolean; count: number; character?: string; world?: string }>;
  onEnrichAndFixAll?: () => void;
  onPasteClipboard?: () => Promise<{ success: boolean; count: number; error?: string }>;
  onImportRawText?: (text: string) => { success: boolean; count: number; error?: string };
  onApplyMarketPrices?: (pricesByItemId: Record<number, UniversalisPriceEntry>) => void;
  worldName?: string;
  relayStatus?: string;
  isDarkMode: boolean;
}

// Short FFXIV expansion code helper for clean inline metadata display
function formatShortExpansion(expansion?: string): string {
  switch (expansion) {
    case 'A Realm Reborn':
      return 'ARR';
    case 'Heavensward':
      return 'HW';
    case 'Stormblood':
      return 'SB';
    case 'Shadowbringers':
      return 'ShB';
    case 'Endwalker':
      return 'EW';
    case 'Dawntrail':
      return 'DT';
    default:
      return expansion || '';
  }
}

// Identify functional item restrictions/states that warrant an actionable exception pill
function getActionableItemExceptions(slot: InventorySlot, classification: { authenticCategory: string; sourceCategory: string; isUnique: boolean; actionLabel?: string }) {
  const nameLower = (slot.item.name || '').toLowerCase();
  const descLower = (slot.item.description || '').toLowerCase();
  const actionLower = (classification.actionLabel || '').toLowerCase();

  const isCollectable =
    /\bcollectable\b|\(collectable\)/i.test(slot.item.name || '') ||
    descLower.includes('collectable') ||
    actionLower.includes('collectable');

  const isSoulCrystal = nameLower.includes('soul of the');
  const isDesynthable =
    descLower.includes('desynth') ||
    actionLower.includes('desynth') ||
    (classification.authenticCategory === 'Gear & Glamour' &&
      (slot.item.itemLevel || 0) > 1 &&
      !isSoulCrystal &&
      classification.sourceCategory !== 'relic');

  return {
    isUnique: isExplicitlyNonUniqueItem(slot.item.name, slot.itemId) ? false : classification.isUnique,
    isCollectable,
    isDesynthable,
  };
}

// Helper to determine authentic FFXIV visual card framing & glows based on classification
const getRarityVisuals = (slot: InventorySlot, isDarkMode: boolean) => {
  const name = slot.item.name || '';
  const isEquipmentContainer =
    slot.location === 'armory_chest' ||
    slot.location === 'glamour_dresser' ||
    slot.location === 'armoire' ||
    slot.location === 'equipped' ||
    slot.location === 'retainer_equipped';
  const effectiveCategory = isEquipmentContainer
    ? 'Gear & Glamour'
    : slot.item.uiCategory ||
      (slot.item.category &&
      slot.item.category !== 'Gear & Glamour' &&
      slot.item.category !== 'Miscellany & Salvage'
        ? slot.item.category
        : undefined);
  const safeEquip =
    isEquipmentContainer || slot.item.uiCategory
      ? slot.item.equipLevel
      : (slot.item.equipLevel || 0) > 1
      ? slot.item.equipLevel
      : 0;
  const classification = classifyFFXIVItem(
    name,
    effectiveCategory,
    slot.item.itemLevel,
    safeEquip,
    slot.item.utility?.marketBoard?.isTradable,
    slot.isHQ,
    isDarkMode,
    slot.item.utility?.patchVersion,
    slot.item.description
  );
  const relicInfo = classification.relicInfo ?? null;

  // Relic Weapon or Relic Material
  if (relicInfo || classification.sourceCategory === 'relic') {
    return {
      cardClass: isDarkMode
        ? 'bg-gradient-to-b from-purple-950/25 via-[#0B101B] to-[#0B101B] border-purple-500/50 hover:border-purple-400'
        : 'bg-white border-purple-300 hover:border-purple-400 shadow-sm',
      badgeClass: isDarkMode
        ? 'bg-purple-950/90 text-purple-300 border-purple-500/50'
        : 'bg-purple-100 text-purple-900 border-purple-300 font-semibold',
      label: classification.sourceBadge,
      relicInfo,
      classification,
    };
  }

  // Raid Totem & Token
  if (classification.sourceCategory === 'raid') {
    return {
      cardClass: isDarkMode
        ? 'bg-gradient-to-b from-cyan-950/20 via-[#0B101B] to-[#0B101B] border-cyan-500/45 hover:border-cyan-400'
        : 'bg-white border-sky-200 hover:border-sky-400 shadow-sm',
      badgeClass: isDarkMode ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500/40' : 'bg-sky-100 text-sky-800 border-sky-200',
      label: classification.sourceBadge,
      relicInfo: null,
      classification,
    };
  }

  // Music & Orchestrion Rolls
  if (classification.sourceCategory === 'music') {
    return {
      cardClass: isDarkMode
        ? 'bg-gradient-to-b from-violet-950/20 via-[#0B101B] to-[#0B101B] border-violet-500/45 hover:border-violet-400'
        : 'bg-white border-violet-200 hover:border-violet-300 shadow-sm',
      badgeClass: isDarkMode ? 'bg-violet-950/80 text-violet-300 border-violet-500/40' : 'bg-violet-100 text-violet-800 border-violet-200',
      label: classification.sourceBadge,
      relicInfo: null,
      classification,
    };
  }

  // Housing & Furnishing
  if (classification.sourceCategory === 'housing') {
    return {
      cardClass: isDarkMode
        ? 'bg-gradient-to-b from-rose-950/20 via-[#0B101B] to-[#0B101B] border-rose-500/45 hover:border-rose-400'
        : 'bg-white border-rose-200 hover:border-rose-300 shadow-sm',
      badgeClass: isDarkMode ? 'bg-rose-950/80 text-rose-300 border-rose-500/40' : 'bg-rose-100 text-rose-800 border-rose-200',
      label: classification.sourceBadge,
      relicInfo: null,
      classification,
    };
  }

  // Standard Item Card (lightweight solid surface & border transitions for 60fps hover)
  return {
    cardClass: isDarkMode
      ? 'bg-[#0B101B]/95 border-cyan-950/70 hover:border-cyan-500/55 hover:bg-[#0E1524]'
      : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm',
    badgeClass: isDarkMode ? 'bg-[#07090E] text-slate-400 border-cyan-950/80' : 'bg-slate-100 text-slate-600 border-slate-200',
    label: classification.sourceBadge,
    relicInfo: null,
    classification,
  };
};

interface InventoryTooltipHostHandle {
  show: (slot: InventorySlot, rect: DOMRect) => void;
  hide: (slotId?: string) => void;
}

const InventoryTooltipHost = React.forwardRef<InventoryTooltipHostHandle, { isDarkMode: boolean }>(
  ({ isDarkMode }, ref) => {
    const [hoveredSlotState, setHoveredSlotState] = useState<{
      slot: InventorySlot;
      rect: DOMRect;
    } | null>(null);

    useImperativeHandle(
      ref,
      () => ({
        show: (slot, rect) => setHoveredSlotState({ slot, rect }),
        hide: (slotId) =>
          setHoveredSlotState((prev) => {
            if (!prev) return null;
            if (slotId && prev.slot.id !== slotId) return prev;
            return null;
          }),
      }),
      []
    );

    const hasHovered = Boolean(hoveredSlotState);
    useEffect(() => {
      if (!hasHovered) return;
      const handleScrollOrResize = () => setHoveredSlotState(null);
      window.addEventListener('scroll', handleScrollOrResize, true);
      window.addEventListener('resize', handleScrollOrResize);
      return () => {
        window.removeEventListener('scroll', handleScrollOrResize, true);
        window.removeEventListener('resize', handleScrollOrResize);
      };
    }, [hasHovered]);

    if (!hoveredSlotState) return null;
    return (
      <ItemHoverTooltip
        slot={hoveredSlotState.slot}
        anchorRect={hoveredSlotState.rect}
        isDarkMode={isDarkMode}
      />
    );
  }
);
InventoryTooltipHost.displayName = 'InventoryTooltipHost';

interface InventoryRowProps {
  slot: InventorySlot;
  isDarkMode: boolean;
  viewDensity: 'compact' | 'detailed';
  omitContainerLabel?: boolean;
  isNewActive: boolean;
  isHighlighted: boolean;
  isPriceLoading: boolean;
  naEntry?: UniversalisPriceEntry;
  homeEntry?: UniversalisPriceEntry;
  marketScope: MarketPriceScope;
  activeWorld: string;
  locationLabel: string;
  raidOwnershipIndex: RaidOwnershipIndex;
  onHoverShow: (slot: InventorySlot, rect: DOMRect) => void;
  onHoverHide: (slotId: string) => void;
  onInspectSlot: (slot: InventorySlot) => void;
  onFetchSingleLivePrice: (itemId: number) => void;
}

const InventoryRow: React.FC<InventoryRowProps> = React.memo(
  ({
    slot,
    isDarkMode,
    viewDensity,
    omitContainerLabel = false,
    isNewActive,
    isHighlighted,
    isPriceLoading,
    naEntry,
    homeEntry,
    marketScope,
    activeWorld,
    locationLabel,
    raidOwnershipIndex,
    onHoverShow,
    onHoverHide,
    onInspectSlot,
    onFetchSingleLivePrice,
  }) => {
    const resolvedItemId = slot.itemId || slot.item.id;

    const derived = useMemo(() => {
      const rarityVisuals = getRarityVisuals(slot, isDarkMode);
      const rarityTierInfo = deriveAuthenticRarity(slot, rarityVisuals.classification, isDarkMode);
      const safeDiscardInfo = checkItemSafeToDiscard(
        slot.itemId,
        undefined,
        undefined,
        undefined,
        raidOwnershipIndex
      );
      const isUniqueItem = isExplicitlyNonUniqueItem(slot.item.name, slot.itemId)
        ? false
        : Boolean(rarityVisuals.classification.isUnique || slot.item.utility?.isUnique);
      const effectiveStackSize = isUniqueItem
        ? 1
        : isExplicitlyNonUniqueItem(slot.item.name, slot.itemId)
        ? Math.max(999, slot.item.stackSize || 999)
        : (slot.item.stackSize || 1);
      const effectiveQuantity = isUniqueItem ? 1 : Math.max(1, slot.quantity || 1);
      const isEquippableGear = isActualEquippableGear(
        slot.item.name,
        rarityVisuals.classification.authenticCategory,
        slot.item.equipLevel,
        slot.item.description
      );
      const exceptions = getActionableItemExceptions(slot, rarityVisuals.classification);
      const subCategoryLabel =
        rarityVisuals.classification.sourceBadge === 'Materia' && !isValidMeldableMateria(slot.item.name)
          ? 'Crafting Material'
          : rarityVisuals.classification.sourceBadge;
      const shortExpansion = formatShortExpansion(rarityVisuals.classification.expansion);
      const metadataParts = [
        rarityVisuals.classification.authenticCategory,
        subCategoryLabel,
        shortExpansion,
      ].filter(Boolean);
      const showIlvl = shouldShowItemLevel(
        slot.item.itemLevel,
        rarityVisuals.classification.authenticCategory,
        slot.item.name,
        slot.item.equipLevel,
        slot.item.description
      );

      return {
        rarityVisuals,
        rarityTierInfo,
        safeDiscardInfo,
        isUniqueItem,
        effectiveStackSize,
        effectiveQuantity,
        isEquippableGear,
        exceptions,
        subCategoryLabel,
        metadataParts,
        showIlvl,
      };
    }, [slot, isDarkMode]);

    const {
      rarityVisuals,
      rarityTierInfo,
      safeDiscardInfo,
      isUniqueItem,
      effectiveStackSize,
      effectiveQuantity,
      isEquippableGear,
      exceptions,
      subCategoryLabel,
      metadataParts,
      showIlvl,
    } = derived;

    const mb = slot.item.utility?.marketBoard;
    const activeEntry = marketScope === 'all_na' ? naEntry : homeEntry;
    const homeFromRegion =
      marketScope === 'home' && !homeEntry
        ? getHomePriceInfoFromRegionCache(naEntry, slot.isHQ, activeWorld)
        : null;

    const isItemTradable =
      !rarityVisuals.classification.isUntradable &&
      mb?.isTradable !== false &&
      activeEntry?.isTradable !== false &&
      !(marketScope === 'home' && naEntry?.isTradable === false);

    const resolvedPriceInfo = !isItemTradable
      ? { price: 0, worldName: null, isHomeWorld: false }
      : homeFromRegion
        ? homeFromRegion
        : activeEntry
          ? getEffectiveMarketPriceInfo(activeEntry, slot.isHQ, activeWorld)
          : mb?.isLiveUniversalis && (mb.marketEstimateGil || 0) > 0
            ? {
                price: mb.marketEstimateGil || 0,
                worldName: activeWorld,
                isHomeWorld: true,
              }
            : { price: 0, worldName: null, isHomeWorld: false };

    const liveGil = resolvedPriceInfo.price;
    const priceWorld = resolvedPriceInfo.worldName;
    const isHomeWorldLowest = resolvedPriceInfo.isHomeWorld;
    const isNpcUnsellable = isVendorUnsellableItem(
      slot.item.name,
      rarityVisuals.classification.authenticCategory,
      rarityVisuals.classification.sourceCategory,
      rarityVisuals.classification.sourceBadge,
      !isItemTradable,
      slot.item.description
    );
    const vendorGil = isNpcUnsellable ? 0 : (mb?.vendorSellPrice || 0);

    if (viewDensity === 'compact') {
      const compactSlotPill =
        slot.location === 'retainer_equipped'
          ? slot.armorySlot || 'Equipped'
          : typeof slot.slotIndex === 'number'
          ? `#${String(slot.slotIndex + 1).padStart(3, '0')}`
          : slot.armorySlot || '—';
      const compactUtilityText =
        slot.purposeNote ||
        (rarityVisuals.relicInfo
          ? `${rarityVisuals.relicInfo.series}: ${rarityVisuals.relicInfo.stepName}`
          : rarityVisuals.classification.actionLabel || metadataParts.join(' · '));

      return (
        <div
          data-slot-id={slot.id}
          onMouseEnter={(e) => {
            onHoverShow(slot, e.currentTarget.getBoundingClientRect());
          }}
          onMouseLeave={() => {
            onHoverHide(slot.id);
          }}
          onFocus={(e) => {
            onHoverShow(slot, e.currentTarget.getBoundingClientRect());
          }}
          onBlur={() => {
            onHoverHide(slot.id);
          }}
          onClick={() => onInspectSlot(slot)}
          className={`inventory-row-card group relative min-h-[34px] px-3 py-1.5 rounded-lg border transition-colors duration-150 flex flex-wrap xl:flex-nowrap xl:grid xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1.45fr)_minmax(86px,0.6fr)_84px_152px] items-center gap-x-2.5 gap-y-1 cursor-pointer ${rarityVisuals.cardClass} ${
            isNewActive ? 'new-loot-rgb-glow' : ''
          } ${isHighlighted ? 'ring-2 ring-cyan-400 border-cyan-400/80' : ''}`}
        >
          {/* Col 1: 24x24 Icon + Single-line Item Name + HQ / ilvl */}
          <div className="flex items-center gap-2 min-w-0 flex-1 xl:flex-none">
            <FFXIVItemIcon
              icon={slot.item.icon}
              name={slot.item.name}
              itemId={slot.itemId}
              category={rarityVisuals.classification.authenticCategory}
              isHQ={slot.isHQ}
              sizeClassName="w-6 h-6 shrink-0"
              borderClassName={rarityTierInfo.iconBorderClass}
            />
            {isNewActive && (
              <span className="px-1 py-0 rounded text-[9px] font-extrabold text-white new-loot-rgb-badge shrink-0">
                New!
              </span>
            )}
            <span
              className={`font-semibold text-xs truncate min-w-0 ${rarityTierInfo.titleTintClass}`}
              title={slot.item.name}
            >
              {slot.item.name}
            </span>
            {slot.isHQ && (
              <span className="px-1 py-0 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] font-bold font-mono shrink-0">
                HQ
              </span>
            )}
            {showIlvl && (
              <span
                className={`text-[9.5px] font-mono font-bold px-1 py-0 rounded border whitespace-nowrap shrink-0 ${
                  isDarkMode
                    ? 'bg-indigo-950/70 text-indigo-300 border-indigo-500/40'
                    : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                }`}
              >
                i{slot.item.itemLevel}
              </span>
            )}
          </div>

          {/* Col 2: Compact Category Badge + Truncated Utility Note */}
          <div className="flex items-center gap-1.5 min-w-0 w-full xl:w-auto">
            <span
              className={`text-[10px] font-medium px-1.5 py-0 rounded border whitespace-nowrap shrink-0 ${
                isDarkMode
                  ? 'bg-[#07090E]/90 text-slate-300 border-slate-700/80'
                  : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              {subCategoryLabel || rarityVisuals.classification.authenticCategory}
            </span>
            {safeDiscardInfo.isSafe && (
              <span
                className="px-1 py-0 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/45 whitespace-nowrap shrink-0"
                title={safeDiscardInfo.reason}
              >
                ✓ Safe
              </span>
            )}
            {rarityVisuals.relicInfo && (
              <span className="px-1 py-0 rounded text-[9px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/45 whitespace-nowrap shrink-0">
                Relic
              </span>
            )}
            <span
              className={`text-[11px] truncate min-w-0 ${
                slot.purposeNote
                  ? isDarkMode
                    ? 'text-cyan-300/95'
                    : 'text-sky-700'
                  : isDarkMode
                  ? 'text-slate-400'
                  : 'text-slate-500'
              }`}
              title={compactUtilityText}
            >
              {compactUtilityText}
            </span>
          </div>

          {/* Col 3: Slot Pill (#001 — omitting redundant container label inside single container view) */}
          <div className="flex items-center gap-1 min-w-0">
            {!omitContainerLabel && (
              <span
                className={`text-[10.5px] font-medium truncate ${
                  isDarkMode ? 'text-slate-300' : 'text-slate-700'
                }`}
                title={locationLabel}
              >
                {locationLabel}
              </span>
            )}
            {slot.location === 'armory_chest' && slot.armorySlot && (
              <span
                className={`px-1 py-0 rounded text-[9.5px] font-medium whitespace-nowrap shrink-0 ${
                  isDarkMode ? 'bg-amber-950/70 text-amber-300 border border-amber-800/40' : 'bg-amber-100 text-amber-800'
                }`}
              >
                {slot.armorySlot}
              </span>
            )}
            <span
              className={`px-1.5 py-0 rounded text-[10px] font-mono tabular-nums whitespace-nowrap shrink-0 ${
                isDarkMode
                  ? 'bg-cyan-950/60 text-cyan-300 border border-cyan-800/40'
                  : 'bg-slate-100 text-slate-700 border border-slate-200'
              }`}
            >
              {compactSlotPill}
            </span>
          </div>

          {/* Col 4: Qty / Max */}
          <div className="flex items-center justify-end font-mono tabular-nums text-[11px] whitespace-nowrap ml-auto xl:ml-0">
            <span className={`font-bold ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
              {effectiveQuantity.toLocaleString()}
            </span>
            {effectiveStackSize > 1 && (
              <span className={`text-[10px] ml-0.5 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                / {effectiveStackSize}
              </span>
            )}
          </div>

          {/* Col 5: Compact Lock / Gil Badge */}
          <div className="flex items-center justify-end font-mono tabular-nums whitespace-nowrap">
            {isItemTradable && liveGil > 0 ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onFetchSingleLivePrice(resolvedItemId);
                }}
                disabled={isPriceLoading}
                title={`Stack: ${(liveGil * effectiveQuantity).toLocaleString()} Gil · Unit: ${liveGil.toLocaleString()} Gil${priceWorld ? ` (${priceWorld})` : ''}. Click to refresh.`}
                className="inline-flex items-center gap-1 text-[11px] cursor-pointer hover:opacity-85"
              >
                {isPriceLoading && <Loader2 className="w-2.5 h-2.5 animate-spin text-cyan-400 shrink-0" />}
                <span className={`font-bold ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                  {(liveGil * effectiveQuantity).toLocaleString()}g
                </span>
                <span
                  className={`text-[9px] font-sans font-semibold px-1 py-0 rounded border ${
                    isHomeWorldLowest
                      ? isDarkMode
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : isDarkMode
                      ? 'bg-cyan-950/70 text-cyan-300 border-cyan-500/30'
                      : 'bg-sky-50 text-sky-700 border-sky-200'
                  }`}
                >
                  {priceWorld || 'MB'}
                </span>
              </button>
            ) : isItemTradable ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onFetchSingleLivePrice(resolvedItemId);
                }}
                disabled={isPriceLoading}
                title={`Fetch live ${marketScope === 'all_na' ? 'North America' : activeWorld} Market Board price`}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-sans font-semibold cursor-pointer transition-colors ${
                  isDarkMode
                    ? 'bg-emerald-950/40 text-emerald-300 border-emerald-500/35 hover:border-cyan-400'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:border-sky-400'
                }`}
              >
                {isPriceLoading ? (
                  <Loader2 className="w-2.5 h-2.5 animate-spin shrink-0" />
                ) : (
                  <span>Marketable</span>
                )}
              </button>
            ) : (
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-sans font-medium ${
                  isDarkMode
                    ? 'bg-[#07090E]/90 text-slate-400 border-slate-800'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
                title={
                  vendorGil > 0
                    ? `Untradable · NPC Vendor: ${(vendorGil * effectiveQuantity).toLocaleString()} Gil`
                    : isEquippableGear
                    ? 'Untradable · Soulbound'
                    : 'Untradable · Market Prohibited'
                }
              >
                <Lock className="w-2.5 h-2.5 shrink-0 opacity-80" />
                <span>
                  {vendorGil > 0
                    ? `${(vendorGil * effectiveQuantity).toLocaleString()}g NPC`
                    : isEquippableGear
                    ? 'Soulbound'
                    : 'Untradable'}
                </span>
              </span>
            )}
          </div>
        </div>
      );
    }

    return (
      <div
        data-slot-id={slot.id}
        onMouseEnter={(e) => {
          onHoverShow(slot, e.currentTarget.getBoundingClientRect());
        }}
        onMouseLeave={() => {
          onHoverHide(slot.id);
        }}
        onFocus={(e) => {
          onHoverShow(slot, e.currentTarget.getBoundingClientRect());
        }}
        onBlur={() => {
          onHoverHide(slot.id);
        }}
        className={`inventory-row-card group relative px-3.5 py-2 rounded-xl border transition-colors duration-150 flex flex-col xl:grid xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1.7fr)_minmax(130px,0.9fr)_96px_164px] xl:items-center gap-2.5 ${rarityVisuals.cardClass} ${
          isNewActive ? 'new-loot-rgb-glow' : ''
        } ${
          isHighlighted
            ? 'ring-2 ring-cyan-400 border-cyan-400/80'
            : ''
        }`}
      >
        {/* Column 1: Icon, Full Item Name, HQ, ilvl & RGB New! tag */}
        <div
          onClick={() => onInspectSlot(slot)}
          className="flex items-center gap-2.5 min-w-0 cursor-pointer"
        >
          <div className="relative shrink-0">
            <FFXIVItemIcon
              icon={slot.item.icon}
              name={slot.item.name}
              itemId={slot.itemId}
              category={rarityVisuals.classification.authenticCategory}
              isHQ={slot.isHQ}
              sizeClassName="w-9 h-9"
              borderClassName={rarityTierInfo.iconBorderClass}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center flex-wrap gap-1.5">
              {isNewActive && (
                <span className="px-1.5 py-0.2 rounded-md text-[10px] font-extrabold tracking-wide text-white shadow-sm border border-white/25 new-loot-rgb-badge select-none shrink-0">
                  New!
                </span>
              )}
              <h4
                className={`font-bold text-sm leading-snug transition-colors break-words ${rarityTierInfo.titleTintClass}`}
              >
                {slot.item.name}
              </h4>
              {slot.isHQ && (
                <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold font-mono shrink-0">
                  HQ
                </span>
              )}
              {showIlvl && (
                <span
                  className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded border whitespace-nowrap shrink-0 ${
                    isDarkMode
                      ? 'bg-indigo-950/70 text-indigo-300 border-indigo-500/40'
                      : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                  }`}
                >
                  ilvl {slot.item.itemLevel}
                </span>
              )}
            </div>

            {slot.purposeNote && (
              <div className="flex items-start gap-1 text-[11px] text-cyan-300/90 mt-0.5 min-w-0">
                <Tag className="w-3 h-3 text-cyan-400 shrink-0 mt-0.5" />
                <span className="break-words min-w-0">{slot.purposeNote}</span>
              </div>
            )}
          </div>
        </div>

        {/* Column 2: Clean Plain-Text Metadata, Actionable Exceptions & Prominent Utility Bar */}
        <div
          onClick={() => onInspectSlot(slot)}
          className="flex flex-col gap-1 min-w-0 overflow-hidden cursor-pointer"
        >
          <div className="flex items-center flex-wrap gap-x-2 gap-y-1 min-w-0">
            <span
              className={`text-[11px] font-medium leading-tight ${
                isDarkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
              title={`${rarityVisuals.classification.authenticCategory} • ${subCategoryLabel}${
                rarityVisuals.classification.expansion ? ` • ${rarityVisuals.classification.expansion}` : ''
              } • ${rarityTierInfo.label}`}
            >
              {metadataParts.join(' • ')}
            </span>

            {(exceptions.isUnique || isUniqueItem) && (
              <span
                className={`text-[9.5px] font-bold px-1.5 py-0.2 rounded border whitespace-nowrap ${
                  isDarkMode ? 'bg-amber-950/70 text-amber-300 border-amber-500/40' : 'bg-amber-100 text-amber-800 border-amber-300'
                }`}
              >
                Unique
              </span>
            )}

            {exceptions.isCollectable && (
              <span
                className={`text-[9.5px] font-bold px-1.5 py-0.2 rounded border whitespace-nowrap ${
                  isDarkMode ? 'bg-cyan-950/70 text-cyan-300 border-cyan-500/40' : 'bg-cyan-100 text-cyan-800 border-cyan-300'
                }`}
              >
                Collectable
              </span>
            )}

            {exceptions.isDesynthable && (
              <span
                className={`text-[9.5px] font-bold px-1.5 py-0.2 rounded border whitespace-nowrap ${
                  isDarkMode ? 'bg-indigo-950/70 text-indigo-300 border-indigo-500/40' : 'bg-indigo-100 text-indigo-800 border-indigo-300'
                }`}
              >
                Desynthable
              </span>
            )}

            {safeDiscardInfo.isSafe && (
              <span
                className="px-1.5 py-0.2 rounded text-[9.5px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 whitespace-nowrap"
                title={safeDiscardInfo.reason}
              >
                ✓ Safe to Discard
              </span>
            )}
          </div>

          {rarityVisuals.relicInfo ? (
            <div
              className={`w-fit max-w-full px-2.5 py-1 rounded-lg border text-[11px] flex flex-wrap items-center justify-between gap-x-3 gap-y-1 min-w-0 ${
                isDarkMode
                  ? 'bg-purple-950/55 border-purple-500/45 text-purple-200'
                  : 'bg-purple-50 border-purple-200 text-purple-900'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                <Award className="w-3.5 h-3.5 shrink-0 text-purple-400" />
                <span className="font-semibold break-words leading-snug">
                  {rarityVisuals.relicInfo.series}: {rarityVisuals.relicInfo.stepName}
                </span>
              </div>
              <span
                className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded border shrink-0 ${
                  rarityVisuals.relicInfo.isComplete
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50'
                    : 'bg-purple-900/80 text-purple-200 border-purple-400/40'
                }`}
              >
                {rarityVisuals.relicInfo.step}/{rarityVisuals.relicInfo.totalSteps} {rarityVisuals.relicInfo.isComplete ? '★ Max' : 'Steps'}
              </span>
            </div>
          ) : (
            <ItemUsageIndicator
              itemName={slot.item.name}
              classification={rarityVisuals.classification}
              isDarkMode={isDarkMode}
              variant="card"
              className="w-fit max-w-full"
            />
          )}
        </div>

        {/* Column 3: Location & Bag Slot */}
        <div
          onClick={() => onInspectSlot(slot)}
          className="flex flex-wrap xl:flex-col items-center xl:items-start gap-1.5 xl:gap-1 min-w-0 text-xs cursor-pointer"
        >
          <span className={`font-semibold break-words max-w-full ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`} title={locationLabel}>
            {locationLabel}
          </span>
          <div className="flex items-center flex-wrap gap-1">
            {slot.location === 'retainer_equipped' && (
              <span
                className={`px-1.5 py-0.2 rounded text-[10px] font-semibold whitespace-nowrap ${
                  isDarkMode
                    ? 'bg-violet-950/80 text-violet-300 border border-violet-500/45'
                    : 'bg-violet-100 text-violet-800 border border-violet-200'
                }`}
              >
                Equipped
              </span>
            )}
            {(slot.location === 'armory_chest' || slot.location === 'retainer_equipped') && slot.armorySlot && (
              <span
                className={`px-1.5 py-0.2 rounded text-[10px] font-medium whitespace-nowrap ${
                  isDarkMode ? 'bg-amber-950/70 text-amber-300 border border-amber-800/40' : 'bg-amber-100 text-amber-800'
                }`}
              >
                {slot.armorySlot}
              </span>
            )}
            {slot.location !== 'retainer_equipped' && typeof slot.slotIndex === 'number' && (
              <span
                className={`px-1.5 py-0.2 rounded text-[10px] font-mono whitespace-nowrap ${
                  isDarkMode ? 'bg-cyan-950/70 text-cyan-300 border border-cyan-800/40' : 'bg-slate-100 text-slate-700'
                }`}
              >
                Slot #{slot.slotIndex + 1}
              </span>
            )}
          </div>
        </div>

        {/* Column 4: Clean Quantity Badge */}
        <div className="flex xl:flex-col items-center xl:items-end justify-between gap-1.5 font-mono tabular-nums">
          <div
            className={`inline-flex items-center justify-center gap-1 px-2.5 py-0.5 rounded-lg border text-xs whitespace-nowrap shrink-0 ${
              isDarkMode ? 'bg-[#07090E] border-cyan-950/80' : 'bg-slate-100 border-slate-200'
            }`}
          >
            <span className={`font-bold whitespace-nowrap ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
              {effectiveQuantity.toLocaleString()}
            </span>
            {effectiveStackSize > 1 && (
              <span className={`text-[10px] whitespace-nowrap ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                / {effectiveStackSize}
              </span>
            )}
          </div>
        </div>

        {/* Column 5: Market Board / Vendor Valuation */}
        <div className="flex xl:flex-col items-center xl:items-end justify-between xl:justify-center text-right font-mono tabular-nums">
          {isItemTradable && liveGil > 0 ? (
            (() => {
              const stackTotal = liveGil * effectiveQuantity;
              const isVendorTrash = vendorGil > 0 && liveGil < vendorGil;
              return (
                <div className="flex flex-col items-end">
                  <div
                    className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap"
                    title={`Stack: ${stackTotal.toLocaleString()} Gil • Unit: ${liveGil.toLocaleString()} Gil${priceWorld ? ` (${priceWorld})` : ''}`}
                  >
                    <span
                      className={`font-bold text-xs ${
                        isDarkMode ? 'text-amber-300' : 'text-amber-700'
                      }`}
                    >
                      {stackTotal.toLocaleString()} Gil
                    </span>
                    <span
                      className={`text-[9px] font-sans font-semibold px-1 py-0.2 rounded border uppercase tracking-wide ${
                        isDarkMode
                          ? 'bg-cyan-950/70 text-cyan-300/90 border-cyan-500/30'
                          : 'bg-sky-50 text-sky-700 border-sky-200'
                      }`}
                    >
                      {effectiveQuantity > 1 ? 'MB Total' : 'MB'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onFetchSingleLivePrice(resolvedItemId);
                    }}
                    disabled={isPriceLoading}
                    title={`Lowest ${marketScope === 'all_na' ? 'NA' : activeWorld} listing: ${liveGil.toLocaleString()} Gil${priceWorld ? ` on ${priceWorld}` : ''}. Click to refresh.`}
                    className="inline-flex items-center justify-end gap-1 text-[10px] mt-0.5 whitespace-nowrap cursor-pointer group/price"
                  >
                    {isPriceLoading && (
                      <Loader2 className="w-2.5 h-2.5 animate-spin text-cyan-400 shrink-0" />
                    )}

                    {effectiveQuantity > 1 && (
                      <>
                        <span
                          className={
                            isDarkMode
                              ? 'text-slate-300 group-hover/price:text-cyan-200'
                              : 'text-slate-600 group-hover/price:text-sky-700'
                          }
                        >
                          {liveGil.toLocaleString()} Gil ea
                        </span>
                        <span className="text-slate-500">•</span>
                      </>
                    )}

                    {priceWorld ? (
                      isHomeWorldLowest ? (
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded font-semibold ${
                            isDarkMode
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                          <span>{priceWorld}</span>
                        </span>
                      ) : (
                        <span
                          className={
                            isDarkMode
                              ? 'text-slate-400 group-hover/price:text-cyan-300'
                              : 'text-slate-500 group-hover/price:text-sky-700'
                          }
                        >
                          {priceWorld}
                        </span>
                      )
                    ) : (
                      <span
                        className={
                          isDarkMode
                            ? 'text-cyan-400/80 group-hover/price:text-cyan-300'
                            : 'text-sky-600 group-hover/price:text-sky-700'
                        }
                      >
                        All NA
                      </span>
                    )}
                  </button>

                  {vendorGil > 0 && (
                    <span
                      className={`text-[9.5px] mt-0.5 whitespace-nowrap inline-flex items-center gap-1 ${
                        isVendorTrash
                          ? isDarkMode
                            ? 'px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-300 border border-amber-500/35 font-semibold'
                            : 'px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 border border-amber-300 font-semibold'
                          : 'text-slate-500'
                      }`}
                      title={
                        isVendorTrash
                          ? `NPC Vendor pays ${(vendorGil * effectiveQuantity).toLocaleString()} Gil (${vendorGil.toLocaleString()} Gil/ea), which is higher than the Market Board (${liveGil.toLocaleString()} Gil/ea). Sell to an NPC vendor instead!`
                          : `NPC Vendor value: ${(vendorGil * effectiveQuantity).toLocaleString()} Gil`
                      }
                    >
                      <span>NPC: {(vendorGil * effectiveQuantity).toLocaleString()} Gil</span>
                      {isVendorTrash && (
                        <span className={isDarkMode ? 'text-rose-300' : 'text-rose-700'}>
                          • Vendor &gt; MB
                        </span>
                      )}
                    </span>
                  )}
                </div>
              );
            })()
          ) : isItemTradable ? (
            (() => {
              const noActiveListings = Boolean(
                activeEntry &&
                  activeEntry.isTradable &&
                  activeEntry.unitsForSale === 0 &&
                  liveGil === 0
              );
              return (
                <div className="flex flex-col items-end">
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      isDarkMode ? 'text-emerald-300/90' : 'text-emerald-700'
                    }`}
                  >
                    {noActiveListings
                      ? marketScope === 'home'
                        ? `No ${activeWorld} Listings`
                        : 'No MB Listings'
                      : 'Market Tradable'}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onFetchSingleLivePrice(resolvedItemId);
                    }}
                    disabled={isPriceLoading}
                    title={`Fetch live ${marketScope === 'all_na' ? 'North America' : activeWorld} Market Board price from Universalis`}
                    className={`inline-flex items-center gap-1 text-[9.5px] mt-0.5 transition-colors cursor-pointer whitespace-nowrap ${
                      isPriceLoading
                        ? 'text-cyan-400 cursor-wait'
                        : isDarkMode
                        ? 'text-cyan-400/90 hover:text-cyan-300 underline decoration-cyan-500/40 underline-offset-2'
                        : 'text-sky-600 hover:text-sky-700 underline decoration-sky-400/50 underline-offset-2'
                    }`}
                  >
                    {isPriceLoading ? (
                      <>
                        <Loader2 className="w-2.5 h-2.5 animate-spin shrink-0" />
                        <span>Fetching price...</span>
                      </>
                    ) : noActiveListings ? (
                      <>
                        <RefreshCw className="w-2.5 h-2.5 shrink-0" />
                        <span>0 listings • Retry</span>
                      </>
                    ) : (
                      <span>Click for live price</span>
                    )}
                  </button>
                  {vendorGil > 0 && (
                    <span className="text-[9.5px] text-slate-500 mt-0.5 whitespace-nowrap">
                      NPC: {(vendorGil * effectiveQuantity).toLocaleString()} Gil
                    </span>
                  )}
                </div>
              );
            })()
          ) : (
            <div className="flex flex-col items-end">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-sans font-medium whitespace-nowrap ${
                  isDarkMode
                    ? 'bg-[#07090E]/90 text-slate-400 border-slate-800'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
                title={isEquippableGear ? 'Untradable / Soulbound' : 'Untradable / Market Prohibited'}
              >
                <Lock className="w-3 h-3 shrink-0 opacity-80" />
                <span>
                  {vendorGil > 0
                    ? `${(vendorGil * effectiveQuantity).toLocaleString()} Gil · NPC`
                    : isEquippableGear
                    ? 'Untradable · Soulbound'
                    : 'Untradable'}
                </span>
              </span>
            </div>
          )}
        </div>

        {/* End of 5-Column Grid Row */}
      </div>
    );
  },
  (prev, next) =>
    prev.slot === next.slot &&
    prev.isDarkMode === next.isDarkMode &&
    prev.viewDensity === next.viewDensity &&
    prev.omitContainerLabel === next.omitContainerLabel &&
    prev.isNewActive === next.isNewActive &&
    prev.isHighlighted === next.isHighlighted &&
    prev.isPriceLoading === next.isPriceLoading &&
    prev.naEntry === next.naEntry &&
    prev.homeEntry === next.homeEntry &&
    prev.marketScope === next.marketScope &&
    prev.activeWorld === next.activeWorld &&
    prev.locationLabel === next.locationLabel &&
    prev.raidOwnershipIndex === next.raidOwnershipIndex &&
    prev.onHoverShow === next.onHoverShow &&
    prev.onHoverHide === next.onHoverHide &&
    prev.onInspectSlot === next.onInspectSlot &&
    prev.onFetchSingleLivePrice === next.onFetchSingleLivePrice
);
InventoryRow.displayName = 'InventoryRow';

const CATEGORY_OPTIONS = [
  'All',
  'Gear & Glamour',
  'Housing & Furnishing',
  'Music & Orchestrion',
  'Raid Totem & Token',
  'Relic Weapon Material',
  'Crafting Material',
  'Custom Delivery & Quest',
  'Currency & Scrip',
  'Food & Tincture',
  'Materia & Catalyst',
  'Miscellany & Salvage',
];

const InventoryViewComponent: React.FC<InventoryViewProps> = ({
  inventory,
  selectedLocation,
  onSelectLocation,
  quickJumpRequest,
  onSelectItem,
  onUpdateSlotQuantity,
  onSetSlotQuantity,
  onMoveLocation,
  onDeleteSlot,
  onOpenLiveRelay,
  onForcePullSnapshot,
  onEnrichAndFixAll,
  onPasteClipboard,
  onImportRawText,
  onApplyMarketPrices,
  worldName = DEFAULT_UNIVERSALIS_WORLD,
  relayStatus,
  isDarkMode,
}) => {
  const activeWorld = (worldName || DEFAULT_UNIVERSALIS_WORLD).trim() || DEFAULT_UNIVERSALIS_WORLD;
  const { viewDensity } = useViewDensity();
  const PAGE_SIZE = 90;
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [searchAllBags, setSearchAllBags] = useState(true);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [activeInGamePage, setActiveInGamePage] = useState<'all' | number>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [filterHighValue, setFilterHighValue] = useState(false);
  const [filterHQOnly, setFilterHQOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'slot' | 'quantity' | 'ilvl' | 'value'>('slot');
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const tooltipHostRef = useRef<InventoryTooltipHostHandle>(null);
  const [isRetainerEquippedExpanded, setIsRetainerEquippedExpanded] = useState<boolean>(() => {
    try {
      const saved =
        typeof window !== 'undefined'
          ? window.localStorage.getItem('eorzea_retainer_equipped_open')
          : null;
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const toggleRetainerEquippedExpanded = useCallback(() => {
    setIsRetainerEquippedExpanded((prev) => {
      const next = !prev;
      try {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('eorzea_retainer_equipped_open', String(next));
        }
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);
  const [marketScope, setMarketScope] = useState<MarketPriceScope>(() => {
    try {
      const saved = typeof window !== 'undefined' ? window.localStorage.getItem('ffxiv_market_scope_v1') : null;
      return saved === 'home' ? 'home' : 'all_na';
    } catch {
      return 'all_na';
    }
  });
  const [naPrices, setNaPrices] = useState<Record<number, UniversalisPriceEntry>>(() =>
    getAllFreshCachedPrices(UNIVERSALIS_NA_REGION)
  );
  const [homePrices, setHomePrices] = useState<Record<number, UniversalisPriceEntry>>(() =>
    getAllFreshCachedPrices(activeWorld)
  );
  const [priceRevision, setPriceRevision] = useState(0);
  const naPricesRef = useRef(naPrices);
  const homePricesRef = useRef(homePrices);
  naPricesRef.current = naPrices;
  homePricesRef.current = homePrices;

  const [highlightedSlotId, setHighlightedSlotId] = useState<string | null>(null);
  const [loadingPriceIds, setLoadingPriceIds] = useState<Set<number>>(() => new Set());
  const attemptedBatchKeysRef = useRef<Set<string>>(new Set());
  const isMountedRef = useRef(true);
  const onApplyMarketPricesRef = useRef(onApplyMarketPrices);
  onApplyMarketPricesRef.current = onApplyMarketPrices;

  useEffect(() => {
    if (!quickJumpRequest?.slotId) return;
    const targetSlot = inventory.find((s) => s.id === quickJumpRequest.slotId);
    if (targetSlot?.location === 'retainer_equipped') {
      setIsRetainerEquippedExpanded(true);
    }
    setSearchQuery('');
    setSelectedCategory('All');
    setFilterHighValue(false);
    setFilterHQOnly(false);
    setVisibleCount((prev) => Math.max(prev, 250));
    setHighlightedSlotId(quickJumpRequest.slotId);

    const scrollTimer = window.setTimeout(() => {
      const targetEl = document.querySelector(`[data-slot-id="${CSS.escape(quickJumpRequest.slotId)}"]`);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);

    const clearTimer = window.setTimeout(() => {
      setHighlightedSlotId((cur) => (cur === quickJumpRequest.slotId ? null : cur));
    }, 2800);

    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(clearTimer);
    };
  }, [quickJumpRequest, inventory]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setNaPrices(getAllFreshCachedPrices(UNIVERSALIS_NA_REGION));
    setHomePrices(getAllFreshCachedPrices(activeWorld));
    setPriceRevision((r) => r + 1);
  }, [activeWorld]);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('ffxiv_market_scope_v1', marketScope);
      }
    } catch {
      // Ignore storage errors
    }
  }, [marketScope]);

  // Shared container metadata for Bags, Chocobo Saddlebag, Retainers, and Armoury Chest
  const {
    bagItems,
    retainerItems,
    armoryItem,
    allItems: locationTabs,
  } = useMemo(() => getStorageContainersMeta(inventory), [inventory]);

  const raidOwnershipIndex = useMemo(() => buildRaidOwnershipIndex(inventory), [inventory]);

  const locationLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    locationTabs.forEach((t) => {
      if (t.label) map[t.id] = t.label;
    });
    return map;
  }, [locationTabs]);

  const activeSearchTerm = deferredSearchQuery.trim().toLowerCase();
  const isCrossBagSearchActive = activeSearchTerm.length > 0 && searchAllBags;

  // Reset pagination when active filter/tab/search changes
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    selectedLocation,
    activeSearchTerm,
    searchAllBags,
    selectedCategory,
    filterHighValue,
    filterHQOnly,
    sortBy,
    activeInGamePage,
  ]);

  // Reset quick page-jump pill when switching containers or entering cross-bag search
  useEffect(() => {
    setActiveInGamePage('all');
  }, [selectedLocation, isCrossBagSearchActive]);

  const activePriceSortVersion = filterHighValue || sortBy === 'value' ? priceRevision : 0;
  const activePriceSortScope =
    filterHighValue || sortBy === 'value' ? `${marketScope}:${activeWorld}` : '';

  // Filtered & Sorted Inventory (only re-runs on price updates when filtering/sorting by market value)
  const filteredInventory = useMemo(() => {
    const curNaPrices = naPricesRef.current;
    const curHomePrices = homePricesRef.current;

    const getContainerOrder = (loc: string): number => {
      if (loc === 'inventory_1') return 1;
      if (loc === 'inventory_2') return 2;
      if (loc === 'inventory_3') return 3;
      if (loc === 'inventory_4') return 4;
      if (loc === 'saddlebag') return 5;
      if (loc === 'retainer_equipped') return 9;
      if (loc.startsWith('retainer_')) {
        const rNum = parseInt(loc.replace('retainer_', ''), 10);
        return 10 + (isNaN(rNum) ? 0 : rNum);
      }
      if (loc === 'armory_chest') return 30;
      if (loc === 'fc_chest') return 40;
      if (loc === 'glamour_dresser') return 50;
      if (loc === 'armoire') return 60;
      return 99;
    };

    const getArmoryCompartmentOrder = (comp?: string): number => {
      const c = (comp || '').toLowerCase();
      if (c.includes('main')) return 1;
      if (c.includes('off')) return 2;
      if (c.includes('head')) return 3;
      if (c.includes('body')) return 4;
      if (c.includes('hand')) return 5;
      if (c.includes('leg')) return 6;
      if (c.includes('feet') || c.includes('foot')) return 7;
      if (c.includes('ear')) return 8;
      if (c.includes('neck')) return 9;
      if (c.includes('wrist')) return 10;
      if (c.includes('ring')) return 11;
      if (c.includes('soul') || c.includes('crystal')) return 12;
      return 20;
    };

    const compareByInGameSlot = (slotX: InventorySlot, slotY: InventorySlot): number => {
      const locOrderX = getContainerOrder(slotX.location);
      const locOrderY = getContainerOrder(slotY.location);
      if (locOrderX !== locOrderY) return locOrderX - locOrderY;

      if (slotX.location === 'armory_chest' && slotY.location === 'armory_chest') {
        const compX = getArmoryCompartmentOrder(slotX.armorySlot);
        const compY = getArmoryCompartmentOrder(slotY.armorySlot);
        if (compX !== compY) return compX - compY;
      }

      const sX = typeof slotX.slotIndex === 'number' ? slotX.slotIndex : 999;
      const sY = typeof slotY.slotIndex === 'number' ? slotY.slotIndex : 999;
      if (sX !== sY) return sX - sY;

      const idDiff = (slotX.itemId || 0) - (slotY.itemId || 0);
      if (idDiff !== 0) return idDiff;

      return String(slotX.id || '').localeCompare(String(slotY.id || ''));
    };

    const getSortValue = (s: InventorySlot): number => {
      const id = s.itemId || s.item.id;
      const naEntry = curNaPrices[id] || getCachedUniversalisPrice(id, UNIVERSALIS_NA_REGION);
      const homeEntry = curHomePrices[id] || getCachedUniversalisPrice(id, activeWorld);
      if (marketScope === 'all_na') {
        if (naEntry) {
          return naEntry.isTradable
            ? getEffectiveMarketPriceInfo(naEntry, s.isHQ, activeWorld).price * (s.quantity || 1)
            : 0;
        }
      } else {
        if (homeEntry) {
          return homeEntry.isTradable
            ? getEffectiveMarketPriceInfo(homeEntry, s.isHQ, activeWorld).price * (s.quantity || 1)
            : 0;
        }
        const homeFromRegion = getHomePriceInfoFromRegionCache(naEntry, s.isHQ, activeWorld);
        if (homeFromRegion) {
          return homeFromRegion.price * (s.quantity || 1);
        }
      }
      if (s.item.utility?.marketBoard?.isTradable && s.item.utility?.marketBoard?.isLiveUniversalis) {
        return (s.item.utility.marketBoard.marketEstimateGil || 0) * (s.quantity || 1);
      }
      return 0;
    };

    return inventory
      .filter((slot) => {
        if (!slot || !slot.item) return false;

        // Location filter: when a search query is entered and searchAllBags is on, search across ALL bags!
        if (!isCrossBagSearchActive) {
          if (selectedLocation.startsWith('retainer_') && selectedLocation !== 'retainer_equipped') {
            if (slot.location === 'retainer_equipped') {
              const selectedRetName = locationLabelMap[selectedLocation]?.trim().toLowerCase();
              const slotRetName = cleanRetainerDisplayName(slot.retainerName)?.toLowerCase();
              const matchesRetId = slot.retainerId === selectedLocation;
              const matchesRetName = Boolean(selectedRetName && slotRetName && slotRetName === selectedRetName);
              if (!matchesRetId && !matchesRetName) {
                return false;
              }
            } else if (slot.location !== selectedLocation) {
              return false;
            }
          } else if (slot.location !== selectedLocation) {
            return false;
          }
        }

        // Category filter matching authentic category
        if (selectedCategory !== 'All') {
          const rawCat = slot.item.uiCategory || slot.item.category || 'Other';
          const authCat = getAuthenticCategory(slot.item.name, rawCat, slot.item.itemLevel, slot.item.equipLevel, slot.item.description);
          if (authCat !== selectedCategory && slot.item.category !== selectedCategory) {
            return false;
          }
        }

        // Quick checkboxes
        if (filterHighValue) {
          const itemId = slot.itemId || slot.item.id;
          const naEntry = curNaPrices[itemId] || getCachedUniversalisPrice(itemId, UNIVERSALIS_NA_REGION);
          const homeEntry = curHomePrices[itemId] || getCachedUniversalisPrice(itemId, activeWorld);
          const activeEntry = marketScope === 'all_na' ? naEntry : homeEntry;
          const homeFromRegion =
            marketScope === 'home' && !homeEntry
              ? getHomePriceInfoFromRegionCache(naEntry, slot.isHQ, activeWorld)
              : null;
          const isSlotTradable =
            slot.item.utility?.marketBoard?.isTradable !== false &&
            activeEntry?.isTradable !== false;
          const liveUnitGil = homeFromRegion
            ? homeFromRegion.price
            : activeEntry
              ? getEffectiveMarketPriceInfo(activeEntry, slot.isHQ, activeWorld).price
              : slot.item.utility?.marketBoard?.isLiveUniversalis
                ? slot.item.utility?.marketBoard?.marketEstimateGil || 0
                : 0;
          if (!isSlotTradable || liveUnitGil < 10000) {
            return false;
          }
        }
        if (filterHQOnly && !slot.isHQ) {
          return false;
        }

        // Search text (keeps all passive/hidden metadata searchable & filterable)
        if (activeSearchTerm) {
          const q = activeSearchTerm;
          const rawCat = slot.item.uiCategory || slot.item.category || '';
          const cls = classifyFFXIVItem(
            slot.item.name || '',
            rawCat,
            slot.item.itemLevel,
            slot.item.equipLevel,
            slot.item.utility?.marketBoard?.isTradable,
            slot.isHQ,
            true,
            slot.item.utility?.patchVersion,
            slot.item.description
          );
          const authCat = cls.authenticCategory;
          const subCat =
            cls.sourceBadge === 'Materia' && !isValidMeldableMateria(slot.item.name)
              ? 'Crafting Material'
              : cls.sourceBadge;
          const expFull = (cls.expansion || '').toLowerCase();
          const expShort = formatShortExpansion(cls.expansion).toLowerCase();
          const rarityInfo = deriveAuthenticRarity(slot, cls, true);
          const exceptions = getActionableItemExceptions(slot, cls);

          const matchName = (slot.item.name || '').toLowerCase().includes(q);
          const matchNote = (slot.purposeNote || '').toLowerCase().includes(q);
          const matchCategory = (slot.item.category || '').toLowerCase().includes(q) || authCat.toLowerCase().includes(q);
          const matchSubCategory = subCat.toLowerCase().includes(q);
          const matchExpansion = (expFull && expFull.includes(q)) || (expShort && expShort.includes(q));
          const matchRarity = rarityInfo.tier.toLowerCase().includes(q) || rarityInfo.label.toLowerCase().includes(q);
          const matchFlags =
            (exceptions.isUnique && 'unique'.includes(q)) ||
            (exceptions.isCollectable && 'collectable'.includes(q)) ||
            (exceptions.isDesynthable && 'desynthable'.includes(q)) ||
            (cls.isUntradable && 'untradable'.includes(q));
          const matchOrigin = (slot.item.utility?.sourceOrigin || cls.sourceOrigin || '').toLowerCase().includes(q);
          const matchAction = (slot.item.utility?.actionLabel || cls.actionLabel || '').toLowerCase().includes(q);
          const matchVerdict = (slot.item.utility?.verdictReason || '').toLowerCase().includes(q);
          const matchQuests = slot.item.utility?.quests?.some((qst) => qst.questName?.toLowerCase().includes(q));
          const matchRecipes = slot.item.utility?.crafting?.some((cr) => cr.recipeName?.toLowerCase().includes(q));
          return (
            matchName ||
            matchNote ||
            matchCategory ||
            matchSubCategory ||
            matchExpansion ||
            matchRarity ||
            matchFlags ||
            matchOrigin ||
            matchAction ||
            matchVerdict ||
            matchQuests ||
            matchRecipes
          );
        }

        return true;
      })
      .sort((a, b) => {
        if (!a?.item || !b?.item) return 0;

        if (sortBy === 'slot') {
          return compareByInGameSlot(a, b);
        }

        if (sortBy === 'quantity') {
          return (b.quantity || 0) - (a.quantity || 0) || compareByInGameSlot(a, b);
        }
        if (sortBy === 'ilvl') {
          return (b.item.itemLevel || 0) - (a.item.itemLevel || 0) || compareByInGameSlot(a, b);
        }
        if (sortBy === 'value') {
          return getSortValue(b) - getSortValue(a) || compareByInGameSlot(a, b);
        }

        return compareByInGameSlot(a, b);
      });
  }, [
    inventory,
    selectedLocation,
    locationLabelMap,
    isCrossBagSearchActive,
    selectedCategory,
    filterHighValue,
    filterHQOnly,
    activeSearchTerm,
    sortBy,
    activePriceSortVersion,
    activePriceSortScope,
  ]);

  const isRetainerView =
    !isCrossBagSearchActive &&
    selectedLocation.startsWith('retainer_') &&
    selectedLocation !== 'retainer_equipped';
  const isSaddlebagView = !isCrossBagSearchActive && selectedLocation === 'saddlebag';

  const multiPageMeta = useMemo(() => {
    if (isRetainerView) {
      return { totalPages: 7, pageSize: 25, maxSlots: 175, label: 'Retainer Bags' };
    }
    if (isSaddlebagView) {
      return { totalPages: 2, pageSize: 35, maxSlots: 70, label: 'Chocobo Saddlebag' };
    }
    return null;
  }, [isRetainerView, isSaddlebagView]);

  const retainerEquippedItems = useMemo(
    () => (isRetainerView ? filteredInventory.filter((s) => s.location === 'retainer_equipped') : []),
    [isRetainerView, filteredInventory]
  );

  const retainerBagItems = useMemo(
    () => (isRetainerView ? filteredInventory.filter((s) => s.location !== 'retainer_equipped') : []),
    [isRetainerView, filteredInventory]
  );

  const baseBagListForPages = isRetainerView ? retainerBagItems : filteredInventory;

  const pageCounts = useMemo(() => {
    if (!multiPageMeta) return {} as Record<number, number>;
    const counts: Record<number, number> = {};
    for (let p = 1; p <= multiPageMeta.totalPages; p++) counts[p] = 0;
    for (const s of baseBagListForPages) {
      const idx = typeof s.slotIndex === 'number' && s.slotIndex >= 0 ? s.slotIndex : 0;
      const pageNum = Math.min(
        multiPageMeta.totalPages,
        Math.floor(idx / multiPageMeta.pageSize) + 1
      );
      counts[pageNum] = (counts[pageNum] || 0) + 1;
    }
    return counts;
  }, [multiPageMeta, baseBagListForPages]);

  const pageFilteredBagList = useMemo(() => {
    if (!multiPageMeta || activeInGamePage === 'all') return baseBagListForPages;
    return baseBagListForPages.filter((s) => {
      const idx = typeof s.slotIndex === 'number' && s.slotIndex >= 0 ? s.slotIndex : 0;
      const pageNum = Math.min(
        multiPageMeta.totalPages,
        Math.floor(idx / multiPageMeta.pageSize) + 1
      );
      return pageNum === activeInGamePage;
    });
  }, [multiPageMeta, activeInGamePage, baseBagListForPages]);

  const showRetainerEquippedSplit = isRetainerView && retainerEquippedItems.length > 0;
  const activePaginatedList = multiPageMeta ? pageFilteredBagList : filteredInventory;

  const displayedInventory = useMemo(() => {
    const limit = viewDensity === 'grid' ? Math.max(visibleCount, 200) : visibleCount;
    return activePaginatedList.slice(0, limit);
  }, [activePaginatedList, visibleCount, viewDensity]);

  // Batch-fetch live Universalis Market Board prices for tradable items in the active bag/view
  useEffect(() => {
    if (displayedInventory.length === 0) return;

    const targetEndpointScope =
      marketScope === 'all_na' ? UNIVERSALIS_NA_REGION : activeWorld;
    const missingIds: number[] = [];
    const seenIds = new Set<number>();

    displayedInventory.forEach((slot) => {
      const itemId = slot.itemId || slot.item.id;
      if (!itemId || itemId <= 0 || itemId >= 500000 || seenIds.has(itemId)) return;

      const isEquipContainer =
        slot.location === 'armory_chest' ||
        slot.location === 'glamour_dresser' ||
        slot.location === 'armoire' ||
        slot.location === 'equipped' ||
        slot.location === 'retainer_equipped';
      const effectiveCategory = isEquipContainer
        ? 'Gear & Glamour'
        : slot.item.uiCategory ||
          (slot.item.category &&
          slot.item.category !== 'Gear & Glamour' &&
          slot.item.category !== 'Miscellany & Salvage'
            ? slot.item.category
            : undefined);
      const cls = classifyFFXIVItem(
        slot.item.name || '',
        effectiveCategory,
        slot.item.itemLevel,
        isEquipContainer || slot.item.uiCategory
          ? slot.item.equipLevel
          : (slot.item.equipLevel || 0) > 1
          ? slot.item.equipLevel
          : 0,
        slot.item.utility?.marketBoard?.isTradable,
        slot.isHQ,
        true,
        slot.item.utility?.patchVersion,
        slot.item.description
      );

      if (cls.isUntradable || slot.item.utility?.marketBoard?.isTradable === false) return;

      const cached = getCachedUniversalisPrice(itemId, targetEndpointScope);
      if (cached) {
        seenIds.add(itemId);
        return;
      }

      // When viewing Excalibur (home), reuse cached North-America response if Excalibur already appears in its listings
      if (marketScope === 'home') {
        const naEntry = getCachedUniversalisPrice(itemId, UNIVERSALIS_NA_REGION);
        if (naEntry && !naEntry.isTradable) {
          seenIds.add(itemId);
          return;
        }
        if (getHomePriceInfoFromRegionCache(naEntry, slot.isHQ, activeWorld)) {
          seenIds.add(itemId);
          return;
        }
      }

      const attemptKey = `${targetEndpointScope.toLowerCase()}:${itemId}`;
      if (attemptedBatchKeysRef.current.has(attemptKey)) return;

      seenIds.add(itemId);
      attemptedBatchKeysRef.current.add(attemptKey);
      missingIds.push(itemId);
    });

    if (missingIds.length === 0) return;

    setLoadingPriceIds((prev) => {
      const next = new Set(prev);
      missingIds.forEach((id) => next.add(id));
      return next;
    });

    fetchUniversalisBatchPrices(missingIds, targetEndpointScope)
      .then((fetchedMap) => {
        if (!isMountedRef.current) return;
        if (Object.keys(fetchedMap).length > 0) {
          if (marketScope === 'all_na') {
            setNaPrices((prev) => ({ ...prev, ...fetchedMap }));
          } else {
            setHomePrices((prev) => ({ ...prev, ...fetchedMap }));
          }
          setPriceRevision((r) => r + 1);
          onApplyMarketPricesRef.current?.(fetchedMap);
        }
      })
      .finally(() => {
        if (!isMountedRef.current) return;
        setLoadingPriceIds((prev) => {
          const next = new Set(prev);
          missingIds.forEach((id) => next.delete(id));
          return next;
        });
      });
  }, [displayedInventory, marketScope, activeWorld]);

  const handleFetchSingleLivePrice = useCallback(async (itemId: number) => {
    if (!itemId || itemId <= 0 || itemId >= 500000) return;
    const targetEndpointScope =
      marketScope === 'all_na' ? UNIVERSALIS_NA_REGION : activeWorld;

    setLoadingPriceIds((prev) => {
      const next = new Set(prev);
      next.add(itemId);
      return next;
    });

    try {
      const entry = await fetchUniversalisSinglePrice(itemId, targetEndpointScope, true);
      if (!isMountedRef.current) return;
      if (entry) {
        if (marketScope === 'all_na') {
          setNaPrices((prev) => ({ ...prev, [itemId]: entry }));
        } else {
          setHomePrices((prev) => ({ ...prev, [itemId]: entry }));
        }
        setPriceRevision((r) => r + 1);
        onApplyMarketPricesRef.current?.({ [itemId]: entry });
      }
    } finally {
      if (isMountedRef.current) {
        setLoadingPriceIds((prev) => {
          const next = new Set(prev);
          next.delete(itemId);
          return next;
        });
      }
    }
  }, [marketScope, activeWorld]);

  const handleHoverShow = useCallback((slot: InventorySlot, rect: DOMRect) => {
    tooltipHostRef.current?.show(slot, rect);
  }, []);

  const handleHoverHide = useCallback((slotId: string) => {
    tooltipHostRef.current?.hide(slotId);
  }, []);

  const handleInspectSlot = useCallback(
    (slot: InventorySlot) => {
      tooltipHostRef.current?.hide();
      onSelectItem(slot.item, slot);
    },
    [onSelectItem]
  );

  // Ensure selectedLocation remains valid if retainers change (never reset standard bags or during empty transient state)
  useEffect(() => {
    if (inventory.length === 0) return;
    const isStandardContainer =
      selectedLocation.startsWith('inventory_') ||
      selectedLocation === 'saddlebag' ||
      selectedLocation === 'armory_chest';
    if (!isStandardContainer && !locationTabs.some((t) => t.id === selectedLocation)) {
      onSelectLocation('inventory_1');
    }
  }, [inventory.length, locationTabs, selectedLocation, onSelectLocation]);

  // Active tab label & Last Updated timestamp for the selected bag/saddlebag/retainer/armoury
  const activeLocationLabel = useMemo(() => {
    const found = locationTabs.find((t) => t.id === selectedLocation);
    return found ? found.label : 'Bag 1';
  }, [locationTabs, selectedLocation]);

  const activeLocationLastUpdated = useMemo(() => {
    const rawIso = getContainerLastUpdated(selectedLocation, inventory);
    return formatContainerTimestamp(rawIso);
  }, [selectedLocation, inventory]);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Search, Filter Chips & Sorting Toolbar */}
      <div
        className={`p-4 rounded-2xl border flex flex-col gap-3.5 shadow-md ${
          isDarkMode
            ? 'bg-[#0B101B]/85 border-orange-950/70 backdrop-blur-xl shadow-[0_4px_30px_rgba(0,0,0,0.5)]'
            : 'bg-white border-slate-200'
        }`}
      >
        {/* Mobile / Tablet Container Picker (< lg where left sidebar is hidden) */}
        <div
          className={`flex items-center justify-between gap-2 pb-2.5 border-b lg:hidden ${
            isDarkMode ? 'border-orange-950/50' : 'border-slate-200/60'
          }`}
        >
          <label htmlFor="mobile-container-select" className="text-[11px] font-medium text-slate-400">
            Container:
          </label>
          <select
            id="mobile-container-select"
            value={selectedLocation}
            onChange={(e) => onSelectLocation(e.target.value as StorageLocation)}
            className={`px-2.5 py-1 rounded-xl text-xs font-semibold border outline-none cursor-pointer ${
              isDarkMode
                ? 'bg-[#07090E] border-orange-950/80 text-slate-100 focus:border-orange-400'
                : 'bg-white border-slate-300 text-slate-800'
            }`}
          >
            <optgroup label="Inventory & Bags">
              {bagItems.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label} ({b.count})
                </option>
              ))}
              <option value={armoryItem.id}>
                {armoryItem.label} ({armoryItem.count})
              </option>
            </optgroup>
            {retainerItems.length > 0 && (
              <optgroup label="Retainers">
                {retainerItems.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label} ({r.count})
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>
        {syncFeedback && (
          <div className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-orange-500/15 border border-orange-400/50 text-orange-300 flex items-center justify-between animate-fade-in">
            <span className="flex items-center gap-2">
              <Compass className="w-3.5 h-3.5 text-orange-400" />
              {syncFeedback}
            </span>
            <button onClick={() => setSyncFeedback(null)} className="text-orange-400/70 hover:text-orange-200 text-xs">
              ✕
            </button>
          </div>
        )}

        {/* Row 1: Primary Filter Bar */}
        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 w-full">
          <div className="relative flex-1 min-w-[220px]">
            <input
              id="inventory-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                searchAllBags
                  ? 'Search all bags by item, quest, recipe, or note...'
                  : `Search ${activeLocationLabel} by item, quest, recipe, or note...`
              }
              className={`w-full h-9 pl-8 pr-7 text-xs rounded-xl border outline-none transition-all ${
                isDarkMode
                  ? 'bg-[#07090E]/90 border-orange-950/80 focus:border-orange-400 focus:ring-1 focus:ring-orange-400/40 text-slate-100 placeholder-slate-500'
                  : 'bg-slate-50 border-slate-300 focus:border-orange-500 text-slate-900 placeholder-slate-400'
              }`}
            />
            <Search className="w-3.5 h-3.5 text-orange-500/70 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-100 cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          <select
            aria-label="Filter by Category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className={`h-9 max-w-full min-w-0 px-3 rounded-xl text-xs font-semibold border outline-none cursor-pointer transition-colors shrink-0 ${
              isDarkMode
                ? 'bg-[#07090E] border-orange-950/80 text-slate-100 focus:border-orange-400'
                : 'bg-white border-slate-300 text-slate-800'
            }`}
          >
            {CATEGORY_OPTIONS.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          <button
            type="button"
            aria-pressed={filterHighValue}
            onClick={() => setFilterHighValue((prev) => !prev)}
            className={`h-9 inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              filterHighValue
                ? isDarkMode
                  ? 'bg-orange-500/20 text-orange-300 border-orange-400/50 shadow-[0_0_8px_rgba(249,115,22,0.25)]'
                  : 'bg-orange-100 text-orange-900 border-orange-300'
                : isDarkMode
                ? 'bg-[#07090E]/90 text-slate-400 hover:text-slate-200 border-orange-950/70'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900 border-slate-300'
            }`}
          >
            <span>💰 High Value</span>
          </button>

          <button
            type="button"
            aria-pressed={filterHQOnly}
            onClick={() => setFilterHQOnly((prev) => !prev)}
            className={`h-9 inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              filterHQOnly
                ? isDarkMode
                  ? 'bg-amber-500/20 text-amber-300 border-amber-400/50 shadow-[0_0_8px_rgba(245,158,11,0.25)]'
                  : 'bg-amber-100 text-amber-900 border-amber-300'
                : isDarkMode
                ? 'bg-[#07090E]/90 text-slate-400 hover:text-slate-200 border-orange-950/70'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900 border-slate-300'
            }`}
          >
            <span>✨ HQ Only</span>
          </button>

          <button
            type="button"
            onClick={() => setSearchAllBags((prev) => !prev)}
            className={`h-9 inline-flex items-center gap-1.5 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              searchAllBags
                ? isDarkMode
                  ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/25'
                  : 'bg-sky-50 text-sky-700 border-sky-300 hover:bg-sky-100'
                : isDarkMode
                ? 'bg-[#07090E]/90 text-slate-400 border-orange-950/70 hover:text-slate-200'
                : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
            }`}
            title={
              searchAllBags
                ? 'Search checks every bag, saddlebag, retainer, and storage container. Click to restrict search to the active tab only.'
                : `Search is restricted to ${activeLocationLabel}. Click to search across all bags.`
            }
          >
            <Compass className="w-3.5 h-3.5 flex-shrink-0" />
            <span>{searchAllBags ? 'Search: All Bags' : `Search: ${activeLocationLabel}`}</span>
          </button>
        </div>

        {/* Row 2: Context & View Controls Bar */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t ${
            isDarkMode ? 'border-orange-950/40' : 'border-slate-200/80'
          }`}
        >
          {/* Far Left: Last Updated Indicator for the active container */}
          <div
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-[11px] max-w-full whitespace-nowrap ${
              isDarkMode
                ? 'bg-[#07090E]/90 border-orange-950/70 text-slate-300'
                : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}
            title={`Last time ${activeLocationLabel} was updated from FFXIV`}
          >
            <Clock className="w-3.5 h-3.5 text-orange-400/80 flex-shrink-0" />
            <span className="text-slate-400 font-medium hidden sm:inline">
              {activeLocationLabel} Last Updated:
            </span>
            <span
              className={`font-mono font-semibold ${
                activeLocationLastUpdated === 'Not yet synced'
                  ? 'text-slate-500'
                  : isDarkMode
                  ? 'text-orange-300'
                  : 'text-orange-700'
              }`}
            >
              {activeLocationLastUpdated}
            </span>
          </div>

          {/* Far Right: Market Scope Toggle, Sort Dropdown & View Mode Switcher */}
          <div className="flex flex-wrap items-center justify-end gap-2 ml-auto min-w-0 max-w-full">
            <div className="flex items-center gap-1.5 h-9 text-xs shrink-0">
              <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-500'} hidden sm:inline`}>
                MB Prices:
              </span>
              <div
                role="group"
                aria-label="Market Board price scope"
                className={`inline-flex items-center h-9 p-0.5 rounded-xl border text-[11px] font-semibold shrink-0 ${
                  isDarkMode
                    ? 'bg-[#07090E] border-cyan-950/80'
                    : 'bg-slate-100 border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setMarketScope('home')}
                  title={`Show Market Board prices on ${activeWorld}`}
                  className={`h-full px-2.5 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    marketScope === 'home'
                      ? isDarkMode
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                        : 'bg-white text-emerald-700 border border-emerald-300 shadow-sm'
                      : isDarkMode
                      ? 'text-slate-400 hover:text-slate-200 border border-transparent'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  {activeWorld}
                </button>
                <button
                  type="button"
                  onClick={() => setMarketScope('all_na')}
                  title="Show lowest Market Board prices across all NA Data Centers"
                  className={`h-full px-2.5 rounded-lg transition-all whitespace-nowrap cursor-pointer flex items-center gap-1 ${
                    marketScope === 'all_na'
                      ? isDarkMode
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.2)]'
                        : 'bg-white text-sky-700 border border-sky-300 shadow-sm'
                      : isDarkMode
                      ? 'text-slate-400 hover:text-slate-200 border border-transparent'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  <Globe className="w-3 h-3 shrink-0" />
                  <span>All NA</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5 h-9 text-xs min-w-0 max-w-full shrink-0">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="text-slate-400 hidden sm:inline">Sort:</span>
              <select
                aria-label="Sort inventory"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className={`h-9 max-w-full min-w-0 px-2.5 rounded-xl text-xs font-semibold border outline-none cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#07090E] border-orange-950/80 text-slate-100 focus:border-orange-400'
                    : 'bg-white border-slate-300 text-slate-800'
                }`}
              >
                <option value="slot">
                  {selectedLocation.startsWith('retainer_') && selectedLocation !== 'retainer_equipped'
                    ? 'In-Game Retainer Slot (1-175)'
                    : selectedLocation === 'saddlebag'
                      ? 'In-Game Saddlebag Slot (1-70)'
                      : selectedLocation === 'armory_chest'
                        ? 'In-Game Armoury Slot (1-50)'
                        : 'In-Game Bag Slot (1-35)'}
                </option>
                <option value="quantity">Highest Quantity</option>
                <option value="ilvl">Item Level (ilvl)</option>
                <option value="value">Est. Total Market Gil</option>
              </select>
            </div>

            <ViewDensitySwitcher isDarkMode={isDarkMode} accent="orange" />
          </div>
        </div>
      </div>

      {/* Cross-Bag Search Status Banner */}
      {isCrossBagSearchActive && (
        <div
          className={`px-3.5 py-2 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
            isDarkMode
              ? 'bg-cyan-950/30 border-cyan-500/35 text-cyan-200'
              : 'bg-sky-50 border-sky-200 text-sky-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
            <span>
              Searching across <strong>all bags, retainers &amp; storage</strong> —{' '}
              <strong className="font-mono">{filteredInventory.length.toLocaleString()}</strong>{' '}
              {filteredInventory.length === 1 ? 'match' : 'matches'} found
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
              isDarkMode
                ? 'bg-[#07090E] border-cyan-800/60 text-cyan-300 hover:bg-[#121927]'
                : 'bg-white border-sky-300 text-sky-700 hover:bg-sky-100'
            }`}
          >
            Clear Search &amp; Return to {activeLocationLabel}
          </button>
        </div>
      )}

      {/* Inventory Slot Cards Grid / List */}
      {filteredInventory.length === 0 ? (
        <div
          className={`p-12 rounded-2xl border text-center space-y-4 ${
            isDarkMode ? 'bg-[#0B101B]/80 border-cyan-950/70' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto text-2xl ${
            selectedLocation === 'saddlebag'
              ? isDarkMode ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.2)]' : 'bg-amber-100 border-amber-300 text-amber-600'
              : isDarkMode ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.2)]' : 'bg-sky-500/10 border-sky-500/20 text-sky-400'
          }`}>
            {selectedLocation === 'saddlebag' ? '🐥' : <Layers className="w-6 h-6" />}
          </div>

          <div className="space-y-1">
            <h3 className={`font-bold text-base ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
              {searchQuery
                ? 'No Items Match Your Search'
                : selectedLocation === 'saddlebag'
                ? 'Chocobo Saddlebag is Empty'
                : 'No Items in This Bag'}
            </h3>
            <p className={`text-xs max-w-md mx-auto ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              {searchQuery
                ? isCrossBagSearchActive
                  ? `No items across any of your bags matched "${searchQuery}". Try clearing search filters.`
                  : `No items in ${activeLocationLabel} matched "${searchQuery}". Try searching all bags or clearing filters.`
                : selectedLocation === 'saddlebag'
                ? 'Your Chocobo Saddlebag is currently empty. Items will automatically appear here when opened in-game.'
                : 'This bag is currently empty. Items will automatically appear here when synced from your in-game inventory.'}
            </p>
          </div>

          {searchQuery && (
            <div className="flex justify-center gap-2 pt-2">
              {!searchAllBags && (
                <button
                  onClick={() => setSearchAllBags(true)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    isDarkMode
                      ? 'bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-500/40 text-cyan-300'
                      : 'bg-sky-50 hover:bg-sky-100 border-sky-300 text-sky-700'
                  }`}
                >
                  Search All Bags
                </button>
              )}
              <button
                onClick={() => setSearchQuery('')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#07090E] hover:bg-[#121927] border-cyan-900/50 hover:border-cyan-500/50 text-cyan-300'
                    : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700'
                }`}
              >
                Clear Search Filter
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="space-y-1.5">
            {(() => {
              const omitContainerLabel =
                !isCrossBagSearchActive && selectedLocation !== 'retainer_equipped';

              const renderTableColumnHeader = () => {
                if (viewDensity === 'grid') return null;
                if (viewDensity === 'compact') {
                  return (
                    <div
                      className={`hidden xl:grid grid-cols-[minmax(0,1.4fr)_minmax(0,1.45fr)_minmax(86px,0.6fr)_84px_152px] items-center gap-2.5 px-3 py-1.5 rounded-lg border text-[10.5px] font-semibold tracking-wide ${
                        isDarkMode
                          ? 'bg-[#07090E]/90 border-cyan-950/70 text-slate-400'
                          : 'bg-slate-100 border-slate-200 text-slate-600'
                      }`}
                    >
                      <div>Item</div>
                      <div>Category &amp; Utility</div>
                      <div>{omitContainerLabel ? 'Slot' : 'Location & Slot'}</div>
                      <div className="text-right">Qty / Max</div>
                      <div className="text-right">Market / Status</div>
                    </div>
                  );
                }
                return (
                  <div
                    className={`hidden xl:grid grid-cols-[minmax(0,1.4fr)_minmax(0,1.7fr)_minmax(130px,0.9fr)_96px_164px] items-center gap-2.5 px-3.5 py-2 rounded-xl border text-[11px] font-semibold tracking-wide ${
                      isDarkMode
                        ? 'bg-[#07090E]/90 border-cyan-950/70 text-slate-400'
                        : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}
                  >
                    <div>Item</div>
                    <div>Tags &amp; Utility</div>
                    <div>{omitContainerLabel ? 'Slot' : 'Location & Slot'}</div>
                    <div className="text-right">Qty</div>
                    <div className="text-right">Market Value</div>
                  </div>
                );
              };

              const renderMultiPageBar = () => {
                if (!multiPageMeta) return null;
                const totalCount = baseBagListForPages.length;
                return (
                  <div
                    className={`px-3 py-1.5 rounded-lg border flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold ${
                      isRetainerView
                        ? isDarkMode
                          ? 'bg-teal-950/30 border-teal-500/30 text-teal-200'
                          : 'bg-teal-50 border-teal-200 text-teal-800'
                        : isDarkMode
                        ? 'bg-amber-950/25 border-amber-500/30 text-amber-200'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span>{multiPageMeta.label}</span>
                      <span className="font-mono tabular-nums opacity-90">
                        {totalCount} / {multiPageMeta.maxSlots} slots
                      </span>
                    </div>

                    <div
                      role="group"
                      aria-label="In-game page jump"
                      className="flex flex-wrap items-center gap-1 font-mono"
                    >
                      <button
                        type="button"
                        onClick={() => setActiveInGamePage('all')}
                        className={`px-2 py-0.5 rounded-md border text-[10.5px] transition-colors cursor-pointer ${
                          activeInGamePage === 'all'
                            ? isDarkMode
                              ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-200'
                              : 'bg-white border-sky-400 text-sky-800 shadow-xs'
                            : isDarkMode
                            ? 'bg-[#07090E]/70 border-slate-800 text-slate-400 hover:text-slate-200'
                            : 'bg-white/60 border-slate-300 text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        All
                      </button>
                      {Array.from({ length: multiPageMeta.totalPages }, (_, i) => i + 1).map((pageNum) => {
                        const countOnPage = pageCounts[pageNum] || 0;
                        const isSelectedPage = activeInGamePage === pageNum;
                        const startSlot = (pageNum - 1) * multiPageMeta.pageSize + 1;
                        const endSlot = pageNum * multiPageMeta.pageSize;
                        return (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => setActiveInGamePage(pageNum)}
                            title={`Page ${pageNum} (Slots #${String(startSlot).padStart(3, '0')}–#${String(endSlot).padStart(3, '0')}) · ${countOnPage} item${countOnPage === 1 ? '' : 's'}`}
                            className={`px-2 py-0.5 rounded-md border text-[10.5px] transition-colors cursor-pointer tabular-nums ${
                              isSelectedPage
                                ? isDarkMode
                                  ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-200'
                                  : 'bg-white border-sky-400 text-sky-800 shadow-xs'
                                : countOnPage === 0
                                ? isDarkMode
                                  ? 'bg-[#07090E]/40 border-slate-800/60 text-slate-600 hover:text-slate-300'
                                  : 'bg-white/40 border-slate-200 text-slate-400 hover:text-slate-700'
                                : isDarkMode
                                ? 'bg-[#07090E]/80 border-slate-800 text-slate-300 hover:text-cyan-200 hover:border-cyan-500/40'
                                : 'bg-white/80 border-slate-300 text-slate-700 hover:border-sky-400'
                            }`}
                          >
                            P{pageNum}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              };

              const renderInventoryRow = (slot: InventorySlot) => {
                const resolvedItemId = slot.itemId || slot.item.id;
                const isNewActive = isNewLootActive(slot);
                const naEntry =
                  naPrices[resolvedItemId] ||
                  getCachedUniversalisPrice(resolvedItemId, UNIVERSALIS_NA_REGION) ||
                  undefined;
                const homeEntry =
                  homePrices[resolvedItemId] ||
                  getCachedUniversalisPrice(resolvedItemId, activeWorld) ||
                  undefined;
                const cleanRName = cleanRetainerDisplayName(slot.retainerName);
                const locationLabel =
                  slot.location === 'retainer_equipped'
                    ? formatSlotLocationLabel(slot)
                    : cleanRName ||
                      locationLabelMap[slot.location] ||
                      (slot.location?.startsWith('retainer_')
                        ? `Retainer ${slot.location.replace('retainer_', '')}`
                        : formatSlotLocationLabel(slot));

                return (
                  <InventoryRow
                    key={slot.id}
                    slot={slot}
                    isDarkMode={isDarkMode}
                    viewDensity={viewDensity === 'detailed' ? 'detailed' : 'compact'}
                    omitContainerLabel={omitContainerLabel}
                    isNewActive={isNewActive}
                    isHighlighted={highlightedSlotId === slot.id}
                    isPriceLoading={loadingPriceIds.has(resolvedItemId)}
                    naEntry={naEntry}
                    homeEntry={homeEntry}
                    marketScope={marketScope}
                    activeWorld={activeWorld}
                    locationLabel={locationLabel}
                    raidOwnershipIndex={raidOwnershipIndex}
                    onHoverShow={handleHoverShow}
                    onHoverHide={handleHoverHide}
                    onInspectSlot={handleInspectSlot}
                    onFetchSingleLivePrice={handleFetchSingleLivePrice}
                  />
                );
              };

              const renderContentBody = () => {
                if (displayedInventory.length === 0) {
                  return multiPageMeta && activeInGamePage !== 'all' ? (
                    <div
                      className={`p-8 rounded-xl border text-center text-xs ${
                        isDarkMode
                          ? 'bg-[#07090E]/70 border-slate-800 text-slate-400'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      Page {activeInGamePage} is currently empty.{' '}
                      <button
                        type="button"
                        onClick={() => setActiveInGamePage('all')}
                        className="underline font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer ml-1"
                      >
                        Show All Pages
                      </button>
                    </div>
                  ) : null;
                }

                if (viewDensity === 'grid') {
                  return (
                    <InventoryGridSection
                      slots={displayedInventory}
                      selectedLocation={selectedLocation}
                      isCrossBagSearchActive={isCrossBagSearchActive}
                      sortBy={sortBy}
                      activeInGamePage={activeInGamePage}
                      isDarkMode={isDarkMode}
                      highlightedSlotId={highlightedSlotId}
                      naPrices={naPrices}
                      homePrices={homePrices}
                      marketScope={marketScope}
                      activeWorld={activeWorld}
                      raidOwnershipIndex={raidOwnershipIndex}
                      onHoverShow={handleHoverShow}
                      onHoverHide={handleHoverHide}
                      onInspectSlot={handleInspectSlot}
                    />
                  );
                }

                return (
                  <>
                    {renderTableColumnHeader()}
                    {displayedInventory.map(renderInventoryRow)}
                  </>
                );
              };

              return (
                <>
                  {showRetainerEquippedSplit && (
                    <RetainerEquippedPaperdoll
                      equippedSlots={retainerEquippedItems}
                      isExpanded={isRetainerEquippedExpanded}
                      onToggleExpand={toggleRetainerEquippedExpanded}
                      isDarkMode={isDarkMode}
                      highlightedSlotId={highlightedSlotId}
                      onHoverShow={handleHoverShow}
                      onHoverHide={handleHoverHide}
                      onInspectSlot={handleInspectSlot}
                    />
                  )}

                  {renderMultiPageBar()}
                  {renderContentBody()}
                </>
              );
            })()}
          </div>

        {activePaginatedList.length > displayedInventory.length && (
          <div
            className={`mt-4 p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
              isDarkMode
                ? 'bg-[#0B101B]/85 border-orange-950/70 text-slate-300'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            <span>
              Showing <strong className="font-mono">{displayedInventory.length.toLocaleString()}</strong> of{' '}
              <strong className="font-mono">{activePaginatedList.length.toLocaleString()}</strong> items
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className={`px-3.5 py-1.5 rounded-xl font-semibold border transition-colors cursor-pointer ${
                  isDarkMode
                    ? 'bg-orange-500/20 hover:bg-orange-500/30 border-orange-400/50 text-orange-300'
                    : 'bg-orange-50 hover:bg-orange-100 border-orange-300 text-orange-800'
                }`}
              >
                Load {Math.min(PAGE_SIZE, activePaginatedList.length - displayedInventory.length)} More
              </button>
              {activePaginatedList.length - displayedInventory.length > PAGE_SIZE && (
                <button
                  type="button"
                  onClick={() => setVisibleCount(activePaginatedList.length)}
                  className={`px-3.5 py-1.5 rounded-xl font-semibold border transition-colors cursor-pointer ${
                    isDarkMode
                      ? 'bg-[#07090E] hover:bg-[#121927] border-slate-700 text-slate-300'
                      : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
                  }`}
                >
                  Show All ({activePaginatedList.length.toLocaleString()})
                </button>
              )}
            </div>
          </div>
        )}
        </>
      )}

      {/* Isolated Floating FFXIV Hover Tooltip Host (zero parent re-renders on mouse move) */}
      <InventoryTooltipHost ref={tooltipHostRef} isDarkMode={isDarkMode} />
    </div>
  );
};

export const InventoryView = React.memo(InventoryViewComponent);
InventoryView.displayName = 'InventoryView';
