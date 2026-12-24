import React, { useState, useMemo, useDeferredValue, useEffect, useCallback, useRef, useImperativeHandle } from 'react';
import {
  Search,
  ArrowUpDown,
  Tag,
  Clock,
  Layers,
  RefreshCw,
  Compass,
  Loader2,
  Globe,
} from 'lucide-react';
import { InventoryLocationFilter, InventorySlot, StorageLocation, FFXIVItem } from '../types/ffxiv';
import { batchFetchNpcSellPrices, getSmartIconFallback } from '../services/ffxivApiService';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { ItemHoverTooltip, deriveAuthenticRarity } from './ItemHoverTooltip';
import { checkItemSafeToDiscard } from '../utils/relicProgressManager';
import { buildRaidOwnershipIndex, RaidOwnershipIndex } from '../utils/raidProgressManager';
import { cleanRetainerDisplayName, formatSlotLocationLabel } from '../utils/locationHelper';
import { classifyFFXIVItem, getAuthenticCategory, getNpcSellPrice, hasCachedNpcSellPriceEntry, isExplicitlyNonUniqueItem, isVendorUnsellableItem, shouldShowItemLevel } from '../utils/itemClassificationHelper';
import {
  getStorageContainersMeta,
  getContainerLastUpdated,
  formatContainerTimestamp,
  isNewLootActive,
} from '../services/storageService';
import {
  UniversalisPriceEntry,
  MarketPriceScope,
  MARKET_SCOPE_STORAGE_KEY,
  DEFAULT_UNIVERSALIS_WORLD,
  UNIVERSALIS_NA_REGION,
  getAllFreshCachedPrices,
  getCachedUniversalisPrice,
  getEffectiveMarketPriceInfo,
  getHomePriceInfoFromRegionCache,
  getStoredMarketScope,
  fetchUniversalisBatchPrices,
  fetchUniversalisSinglePrice,
  resolveValidWorldName,
  subscribeUniversalisCacheUpdate,
} from '../services/universalisService';
import { ItemUsageIndicator, hasVisibleUsageIndicator, isValidMeldableMateria } from './ItemUsageIndicator';
import { RetainerEquippedPaperdoll } from './RetainerEquippedPaperdoll';
import { useCardGridViewMode } from '../contexts/ViewDensityContext';
import { ViewDensitySwitcher } from './ViewDensitySwitcher';
import { InventoryGridSection } from './InventoryGridSection';
import { ThemedSelect } from './ThemedSelect';
import { PageHeader } from './PageHeader';
import {
  BeveledItemCard,
  BeveledIconSocket,
  BeveledCardTone,
  resolveSlotBeveledTone,
} from './BeveledItemCard';

interface InventoryViewProps {
  inventory: InventorySlot[];
  selectedLocation: InventoryLocationFilter;
  onSelectLocation: (loc: InventoryLocationFilter) => void;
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
  onApplyNpcSellPrices?: (pricesByItemId: Record<number, number>) => void;
  marketScope?: MarketPriceScope;
  onMarketScopeChange?: (scope: MarketPriceScope) => void;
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
  const relicToolInfo = classification.relicToolInfo ?? null;

  // Relic Weapon, Relic Tool, or Relic Material
  if (relicInfo || relicToolInfo || classification.sourceCategory === 'relic') {
    return {
      cardClass: isDarkMode
        ? 'bg-gradient-to-b from-purple-950/25 via-[#0B101B] to-[#0B101B] border-purple-500/50 hover:border-purple-400'
        : 'bg-white border-purple-300 hover:border-purple-400 shadow-sm',
      badgeClass: isDarkMode
        ? 'bg-purple-950/90 text-purple-300 border-purple-500/50'
        : 'bg-purple-100 text-purple-900 border-purple-300 font-semibold',
      label: classification.sourceBadge,
      relicInfo,
      relicToolInfo,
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

function resolveBeveledCardTone(
  slot: InventorySlot,
  rarityVisuals: ReturnType<typeof getRarityVisuals>,
  rarityTierInfo: ReturnType<typeof deriveAuthenticRarity>
): BeveledCardTone {
  return resolveSlotBeveledTone(slot, rarityVisuals.classification, rarityTierInfo.tier);
}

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
      const isForgottenFragment = /^forgotten fragment of\b/i.test(slot.item.name || '');
      const effectiveStackSize = isUniqueItem
        ? 1
        : isExplicitlyNonUniqueItem(slot.item.name, slot.itemId) || isForgottenFragment
        ? Math.max(999, slot.item.stackSize || 999)
        : (slot.item.stackSize || 1);
      const effectiveQuantity = isUniqueItem ? 1 : Math.max(1, slot.quantity || 1);
      const exceptions = getActionableItemExceptions(slot, rarityVisuals.classification);
      const subCategoryLabel =
        rarityVisuals.classification.sourceBadge === 'Materia' && !isValidMeldableMateria(slot.item.name)
          ? 'Crafting Material'
          : rarityVisuals.classification.sourceBadge;
      const shortExpansion = formatShortExpansion(rarityVisuals.classification.expansion);
      const includeTopCategory =
        rarityVisuals.classification.authenticCategory !== 'Gear & Glamour' || !subCategoryLabel;
      const metadataParts = [
        includeTopCategory ? rarityVisuals.classification.authenticCategory : '',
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

      const beveledTone = resolveBeveledCardTone(slot, rarityVisuals, rarityTierInfo);

      return {
        rarityVisuals,
        rarityTierInfo,
        beveledTone,
        safeDiscardInfo,
        isUniqueItem,
        effectiveStackSize,
        effectiveQuantity,
        exceptions,
        subCategoryLabel,
        metadataParts,
        showIlvl,
      };
    }, [slot, isDarkMode, raidOwnershipIndex]);

    const {
      rarityVisuals,
      rarityTierInfo,
      beveledTone,
      safeDiscardInfo,
      isUniqueItem,
      effectiveStackSize,
      effectiveQuantity,
      exceptions,
      subCategoryLabel,
      metadataParts,
      showIlvl,
    } = derived;

    const titleToneClass =
      beveledTone === 'prestige'
        ? isDarkMode
          ? 'text-purple-100 group-hover:text-white'
          : 'text-purple-900 group-hover:text-purple-950'
        : isDarkMode
        ? 'text-slate-100 group-hover:text-white'
        : 'text-slate-900 group-hover:text-slate-950';

    const ilvlToneClass =
      beveledTone === 'prestige'
        ? isDarkMode
          ? 'text-purple-300'
          : 'text-purple-700'
        : beveledTone === 'gold'
        ? isDarkMode
          ? 'text-amber-300'
          : 'text-amber-700'
        : beveledTone === 'cyan'
        ? isDarkMode
          ? 'text-sky-300'
          : 'text-cyan-700'
        : beveledTone === 'emerald'
        ? isDarkMode
          ? 'text-emerald-300'
          : 'text-emerald-700'
        : isDarkMode
        ? 'text-slate-300'
        : 'text-slate-600';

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
          ? (() => {
              const info = getEffectiveMarketPriceInfo(activeEntry, slot.isHQ, activeWorld);
              const validWorld =
                resolveValidWorldName(info.worldName) ||
                (info.price > 0 && mb?.marketEstimateGil === info.price
                  ? resolveValidWorldName(mb?.marketWorldName)
                  : null);
              return {
                price: info.price,
                worldName: validWorld,
                isHomeWorld: Boolean(
                  validWorld &&
                    activeWorld &&
                    validWorld.toLowerCase() === activeWorld.trim().toLowerCase()
                ),
              };
            })()
          : mb?.isLiveUniversalis && (mb.marketEstimateGil || 0) > 0
            ? (() => {
                const mbWorld = resolveValidWorldName(mb.marketWorldName);
                const normalizedActiveHome = activeWorld.trim().toLowerCase();
                if (
                  marketScope === 'home' &&
                  mbWorld &&
                  normalizedActiveHome &&
                  mbWorld.toLowerCase() !== normalizedActiveHome
                ) {
                  return { price: 0, worldName: null, isHomeWorld: false };
                }
                const validWorld =
                  mbWorld ||
                  (marketScope === 'home' ? resolveValidWorldName(activeWorld) : null);
                return {
                  price: mb.marketEstimateGil || 0,
                  worldName: validWorld,
                  isHomeWorld: Boolean(
                    validWorld &&
                      normalizedActiveHome &&
                      validWorld.toLowerCase() === normalizedActiveHome
                  ),
                };
              })()
            : { price: 0, worldName: null, isHomeWorld: false };

    const liveGil = resolvedPriceInfo.price;
    const priceWorld = resolveValidWorldName(resolvedPriceInfo.worldName);
    const isNpcUnsellable = isVendorUnsellableItem(
      slot.item.name,
      rarityVisuals.classification.authenticCategory,
      rarityVisuals.classification.sourceCategory,
      rarityVisuals.classification.sourceBadge,
      !isItemTradable,
      slot.item.description
    );
    const vendorGil = isNpcUnsellable ? 0 : getNpcSellPrice(slot.item);
    const showActionHint = hasVisibleUsageIndicator(slot.item.name, rarityVisuals.classification);

    return (
      <BeveledItemCard
        tone={beveledTone}
        isDarkMode={isDarkMode}
        isNewActive={isNewActive}
        isHighlighted={isHighlighted}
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
      >
        {/* Left: 68x68 Single-Frame Icon Socket, Single-Line Name+iLvl, Metadata & Utility */}
        <div className="flex items-center gap-3 min-w-0 flex-1 overflow-hidden">
          <div className="shrink-0">
            <BeveledIconSocket tone={beveledTone} isDarkMode={isDarkMode} isHQ={slot.isHQ}>
              <FFXIVItemIcon
                icon={slot.item.icon}
                name={slot.item.name}
                itemId={slot.itemId}
                category={rarityVisuals.classification.authenticCategory}
                isHQ={slot.isHQ}
                showHQBadge={false}
                flush
                sizeClassName="w-full h-full"
                roundedClassName="rounded-none"
              />
            </BeveledIconSocket>
          </div>

          <div
            className={`min-w-0 flex-1 h-[68px] flex flex-col py-0.5 overflow-hidden ${
              showActionHint ? 'justify-between' : 'justify-center gap-0.5'
            }`}
          >
            {/* Line 1: Single-line Item Name + pinned iLvl */}
            <div className="flex items-center gap-2 min-w-0">
              {isNewActive && (
                <span className="px-1.5 py-0.2 rounded-md text-[10px] font-extrabold tracking-wide text-white shadow-sm border border-white/25 new-loot-rgb-badge select-none shrink-0">
                  New!
                </span>
              )}
              <h4
                title={slot.item.name}
                className={`font-bold text-[17px] leading-snug transition-colors truncate whitespace-nowrap min-w-0 ${titleToneClass}`}
              >
                {slot.item.name}
              </h4>
              {showIlvl && (
                <span
                  className={`font-sans text-sm font-semibold whitespace-nowrap shrink-0 ${ilvlToneClass}`}
                >
                  iLvl {slot.item.itemLevel}
                </span>
              )}
            </div>

            {/* Line 2: Single-line Metadata & Flags */}
            <div className="flex items-center gap-x-1.5 text-[13px] leading-snug min-w-0 overflow-hidden whitespace-nowrap">
              <span
                className={`font-medium truncate min-w-0 ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
                title={`${metadataParts.join(' • ')} • ${rarityTierInfo.label}`}
              >
                {metadataParts.join(' • ')}
              </span>

              {(exceptions.isUnique || isUniqueItem) && (
                <>
                  <span className={`shrink-0 ${isDarkMode ? 'text-slate-600' : 'text-slate-400'}`} aria-hidden="true">
                    •
                  </span>
                  <span
                    className={`font-medium whitespace-nowrap shrink-0 ${
                      isDarkMode ? 'text-amber-400' : 'text-amber-600'
                    }`}
                  >
                    Unique
                  </span>
                </>
              )}

              {exceptions.isCollectable && (
                <>
                  <span className={`shrink-0 ${isDarkMode ? 'text-slate-600' : 'text-slate-400'}`} aria-hidden="true">
                    •
                  </span>
                  <span
                    className={`font-medium whitespace-nowrap shrink-0 ${
                      isDarkMode ? 'text-cyan-400' : 'text-cyan-700'
                    }`}
                  >
                    Collectable
                  </span>
                </>
              )}

              {exceptions.isDesynthable && (
                <>
                  <span className={`shrink-0 ${isDarkMode ? 'text-slate-600' : 'text-slate-400'}`} aria-hidden="true">
                    •
                  </span>
                  <span
                    className={`font-medium whitespace-nowrap shrink-0 ${
                      isDarkMode ? 'text-indigo-400' : 'text-indigo-600'
                    }`}
                  >
                    Desynthable
                  </span>
                </>
              )}

              {safeDiscardInfo.isSafe && (
                <>
                  <span className={`shrink-0 ${isDarkMode ? 'text-slate-600' : 'text-slate-400'}`} aria-hidden="true">
                    •
                  </span>
                  <span
                    className={`font-medium whitespace-nowrap shrink-0 ${
                      isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
                    }`}
                    title={safeDiscardInfo.reason}
                  >
                    ✓ Safe to Discard
                  </span>
                </>
              )}

              {slot.purposeNote && (
                <>
                  <span className={`shrink-0 ${isDarkMode ? 'text-slate-600' : 'text-slate-400'}`} aria-hidden="true">
                    •
                  </span>
                  <span
                    title={slot.purposeNote}
                    className="inline-flex items-center gap-1 text-cyan-300/90 truncate min-w-0 shrink"
                  >
                    <Tag className="w-2.5 h-2.5 text-cyan-400 shrink-0" />
                    <span className="truncate">{slot.purposeNote}</span>
                  </span>
                </>
              )}
            </div>

            {/* Line 3: Single-line Inline Action Indicator */}
            {showActionHint && (
              <ItemUsageIndicator
                itemName={slot.item.name}
                classification={rarityVisuals.classification}
                isDarkMode={isDarkMode}
                variant="card"
                accentTone={beveledTone}
                className="w-full min-w-0"
              />
            )}
          </div>
        </div>

        {/* Right: Location/Slot, Quantity & Market Board Valuation */}
        <div className="h-[68px] flex flex-col items-end justify-between py-0.5 shrink-0 max-w-[46%] text-right pl-2 overflow-hidden">
          {(() => {
            const showContainer = !omitContainerLabel;
            const showEquipped = slot.location === 'retainer_equipped';
            const showArmorySlot =
              (slot.location === 'armory_chest' || slot.location === 'retainer_equipped') &&
              Boolean(slot.armorySlot);
            const showSlotIdx =
              !omitContainerLabel &&
              slot.location !== 'retainer_equipped' &&
              typeof slot.slotIndex === 'number';
            const dotClass = isDarkMode ? 'text-slate-600' : 'text-slate-400';

            return (
              <div className="flex items-center justify-end gap-x-1.5 text-[13px] leading-snug whitespace-nowrap min-w-0 max-w-full overflow-hidden">
                {showContainer && (
                  <span
                    className={`font-semibold truncate max-w-[140px] ${
                      isDarkMode ? 'text-slate-300' : 'text-slate-700'
                    }`}
                    title={locationLabel}
                  >
                    {locationLabel}
                  </span>
                )}
                {showEquipped && (
                  <>
                    {showContainer && (
                      <span className={dotClass} aria-hidden="true">
                        ·
                      </span>
                    )}
                    <span
                      className={`font-medium whitespace-nowrap ${
                        isDarkMode ? 'text-purple-400' : 'text-purple-700'
                      }`}
                    >
                      Equipped
                    </span>
                  </>
                )}
                {showArmorySlot && (
                  <>
                    {(showContainer || showEquipped) && (
                      <span className={dotClass} aria-hidden="true">
                        ·
                      </span>
                    )}
                    <span
                      className={`font-medium whitespace-nowrap ${
                        isDarkMode ? 'text-amber-400' : 'text-amber-700'
                      }`}
                    >
                      {slot.armorySlot}
                    </span>
                  </>
                )}
                {showSlotIdx && (
                  <>
                    {(showContainer || showEquipped || showArmorySlot) && (
                      <span className={dotClass} aria-hidden="true">
                        ·
                      </span>
                    )}
                    <span
                      className={`font-sans text-xs whitespace-nowrap ${
                        isDarkMode ? 'text-cyan-400/90' : 'text-cyan-700'
                      }`}
                    >
                      Slot #{slot.slotIndex! + 1}
                    </span>
                  </>
                )}
                <div
                  className={`inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-lg border font-sans tabular-nums whitespace-nowrap shrink-0 ml-0.5 ${
                    isDarkMode ? 'bg-[#101C28]/90 border-[rgba(148,197,233,0.22)]' : 'bg-slate-100 border-slate-200'
                  }`}
                >
                  <span className={`text-sm font-bold leading-none whitespace-nowrap ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                    {effectiveQuantity.toLocaleString()}
                  </span>
                  {effectiveStackSize > 1 && (
                    <span className={`text-xs leading-none whitespace-nowrap ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                      / {effectiveStackSize}
                    </span>
                  )}
                </div>
              </div>
            );
          })()}

          <div className="flex flex-col items-end text-right font-sans tabular-nums min-w-0 max-w-full">
          {isItemTradable && liveGil > 0 ? (
            (() => {
              const isNpcBest = vendorGil > 0 && vendorGil >= liveGil;
              const isMbBest = !isNpcBest;
              return (
                <div className="flex flex-col items-end min-w-0 max-w-full">
                  <span
                    title={
                      marketScope === 'all_na'
                        ? `Lowest All NA unit listing: ${liveGil.toLocaleString()} Gil${priceWorld ? ` on ${priceWorld}` : ''}`
                        : resolvedPriceInfo.isHomeWorld || !priceWorld
                        ? `Lowest ${activeWorld} unit listing: ${liveGil.toLocaleString()} Gil`
                        : `Fallback listing from ${priceWorld}: ${liveGil.toLocaleString()} Gil (no ${activeWorld} listing found)`
                    }
                    className={`inline-flex items-center justify-end gap-1 text-[13px] font-medium leading-snug whitespace-nowrap max-w-full truncate ${
                      isMbBest
                        ? isDarkMode
                          ? 'text-emerald-400 font-semibold'
                          : 'text-emerald-600 font-semibold'
                        : isDarkMode
                        ? 'text-slate-300'
                        : 'text-slate-600'
                    }`}
                  >
                    {isPriceLoading && (
                      <Loader2 className="w-3 h-3 animate-spin text-cyan-400 shrink-0" />
                    )}
                    <span className="truncate">
                      {marketScope === 'all_na'
                        ? priceWorld
                          ? `MB (${priceWorld}): `
                          : 'MB (All NA): '
                        : priceWorld
                        ? resolvedPriceInfo.isHomeWorld
                          ? `MB (${priceWorld}): `
                          : `MB (${priceWorld} · fallback): `
                        : 'MB: '}
                      {liveGil.toLocaleString()} Gil
                    </span>
                  </span>

                  {vendorGil > 0 && (
                    <span
                      className={`text-[13px] font-medium leading-snug whitespace-nowrap max-w-full truncate ${
                        isNpcBest
                          ? isDarkMode
                            ? 'text-emerald-400 font-semibold'
                            : 'text-emerald-600 font-semibold'
                          : isDarkMode
                          ? 'text-slate-300'
                          : 'text-slate-600'
                      }`}
                      title={
                        isNpcBest
                          ? `NPC Vendor pays ${vendorGil.toLocaleString()} Gil per unit, which equals or exceeds the Market Board (${liveGil.toLocaleString()} Gil per unit). Sell to an NPC vendor instead!`
                          : `NPC Vendor unit value: ${vendorGil.toLocaleString()} Gil`
                      }
                    >
                      NPC: {vendorGil.toLocaleString()} Gil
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
                    className={`text-[13px] font-medium leading-snug whitespace-nowrap ${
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
                    className={`inline-flex items-center gap-1 text-[11px] leading-tight transition-colors cursor-pointer whitespace-nowrap ${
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
                    <span
                      className={`text-[13px] font-medium leading-snug whitespace-nowrap ${
                        noActiveListings
                          ? isDarkMode
                            ? 'text-emerald-400 font-semibold'
                            : 'text-emerald-600 font-semibold'
                          : isDarkMode
                          ? 'text-slate-300'
                          : 'text-slate-600'
                      }`}
                    >
                      NPC: {vendorGil.toLocaleString()} Gil
                    </span>
                  )}
                </div>
              );
            })()
          ) : (
            <div className="flex flex-col items-end min-w-0 max-w-full">
              <span
                className={`text-[13px] font-medium leading-snug text-right whitespace-nowrap max-w-full truncate ${
                  isDarkMode ? 'text-rose-400/90' : 'text-rose-600'
                }`}
              >
                Untradable
              </span>
              {vendorGil > 0 && (
                <span
                  className={`text-[13px] font-medium leading-snug whitespace-nowrap max-w-full truncate ${
                    isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
                  }`}
                  title={`NPC Vendor unit value: ${vendorGil.toLocaleString()} Gil`}
                >
                  NPC: {vendorGil.toLocaleString()} Gil
                </span>
              )}
            </div>
          )}
          </div>

          {(rarityVisuals.relicInfo || rarityVisuals.relicToolInfo) && (() => {
            const rInfo = rarityVisuals.relicInfo;
            const rTool = rarityVisuals.relicToolInfo;
            const relicKind = rInfo ? 'Relic Weapon' : 'Relic Tool';
            const stepName = rInfo ? rInfo.stepName : rTool!.stepName;
            const step = rInfo ? rInfo.step : rTool!.step;
            const totalSteps = rInfo ? rInfo.totalSteps : rTool!.totalSteps;
            const isComplete = rInfo ? rInfo.isComplete : rTool!.isComplete;
            return (
              <div className="flex flex-col items-end text-right tabular-nums min-w-0 max-w-full leading-tight">
                <span
                  className={`text-[11px] font-semibold whitespace-nowrap truncate max-w-full ${
                    isDarkMode ? 'text-amber-300' : 'text-amber-700'
                  }`}
                >
                  {relicKind} ({isComplete ? 'Max Form' : `${step}/${totalSteps} Steps`})
                </span>
                <span
                  className={`text-[11px] font-medium whitespace-nowrap truncate max-w-full mt-0.5 ${
                    isDarkMode ? 'text-amber-300/90' : 'text-purple-700'
                  }`}
                >
                  ★ {stepName}
                </span>
              </div>
            );
          })()}
        </div>
      </BeveledItemCard>
    );
  },
  (prev, next) =>
    prev.slot === next.slot &&
    prev.isDarkMode === next.isDarkMode &&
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
  onApplyNpcSellPrices,
  marketScope: controlledMarketScope,
  onMarketScopeChange,
  worldName = DEFAULT_UNIVERSALIS_WORLD,
  relayStatus,
  isDarkMode,
}) => {
  const activeWorld = (worldName || DEFAULT_UNIVERSALIS_WORLD).trim() || DEFAULT_UNIVERSALIS_WORLD;
  const { viewMode, setViewMode } = useCardGridViewMode();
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
  const [internalMarketScope, setInternalMarketScope] = useState<MarketPriceScope>(() =>
    getStoredMarketScope()
  );
  const marketScope = controlledMarketScope ?? internalMarketScope;
  const setMarketScope = useCallback(
    (nextScope: MarketPriceScope) => {
      if (onMarketScopeChange) {
        onMarketScopeChange(nextScope);
      } else {
        setInternalMarketScope(nextScope);
      }
    },
    [onMarketScopeChange]
  );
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
  const attemptedNpcBatchIdsRef = useRef<Set<number>>(new Set());
  const isMountedRef = useRef(true);
  const onApplyMarketPricesRef = useRef(onApplyMarketPrices);
  onApplyMarketPricesRef.current = onApplyMarketPrices;
  const onApplyNpcSellPricesRef = useRef(onApplyNpcSellPrices);
  onApplyNpcSellPricesRef.current = onApplyNpcSellPrices;

  useEffect(() => {
    setHomePrices(getAllFreshCachedPrices(activeWorld));
    const unsubscribe = subscribeUniversalisCacheUpdate((entry) => {
      if (!isMountedRef.current) return;
      const entryScope = (entry.world || '').trim().toLowerCase();
      if (entryScope === UNIVERSALIS_NA_REGION.toLowerCase()) {
        setNaPrices((prev) => ({ ...prev, [entry.itemId]: entry }));
        setPriceRevision((r) => r + 1);
      } else if (activeWorld && entryScope === activeWorld.trim().toLowerCase()) {
        setHomePrices((prev) => ({ ...prev, [entry.itemId]: entry }));
        setPriceRevision((r) => r + 1);
      }
    });
    return unsubscribe;
  }, [activeWorld]);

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

  const prevActiveWorldRef = useRef<string>(activeWorld);
  useEffect(() => {
    setNaPrices(getAllFreshCachedPrices(UNIVERSALIS_NA_REGION));
    setHomePrices(getAllFreshCachedPrices(activeWorld));
    setPriceRevision((r) => r + 1);
    if (prevActiveWorldRef.current !== activeWorld) {
      prevActiveWorldRef.current = activeWorld;
      if (controlledMarketScope === undefined) {
        setInternalMarketScope('home');
      }
    }
  }, [activeWorld, controlledMarketScope]);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(MARKET_SCOPE_STORAGE_KEY, marketScope);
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
        const mbWorld = resolveValidWorldName(s.item.utility.marketBoard.marketWorldName);
        if (
          marketScope === 'home' &&
          mbWorld &&
          activeWorld &&
          mbWorld.toLowerCase() !== activeWorld.trim().toLowerCase()
        ) {
          return 0;
        }
        return (s.item.utility.marketBoard.marketEstimateGil || 0) * (s.quantity || 1);
      }
      return 0;
    };

    return inventory
      .filter((slot) => {
        if (!slot || !slot.item) return false;

        // Location filter: when a search query is entered and searchAllBags is on, search across ALL bags!
        if (!isCrossBagSearchActive) {
          if (selectedLocation === 'all_storage') {
            const isTrackedStorageLoc =
              slot.location.startsWith('inventory_') ||
              slot.location === 'saddlebag' ||
              slot.location === 'armory_chest' ||
              slot.location.startsWith('retainer_');
            if (!isTrackedStorageLoc) {
              return false;
            }
          } else if (selectedLocation === 'all_character_bags') {
            const isCharacterStorageLoc =
              slot.location.startsWith('inventory_') ||
              slot.location === 'saddlebag' ||
              slot.location === 'armory_chest';
            if (!isCharacterStorageLoc) {
              return false;
            }
          } else if (selectedLocation === 'all_retainers') {
            if (!slot.location.startsWith('retainer_')) {
              return false;
            }
          } else if (selectedLocation.startsWith('retainer_') && selectedLocation !== 'retainer_equipped') {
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

  const multiPageMeta = useMemo(() => {
    if (isRetainerView) {
      return { totalPages: 7, pageSize: 25, maxSlots: 175, label: 'Retainer Bags' };
    }
    return null;
  }, [isRetainerView]);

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
    const limit = viewMode === 'grid' ? Math.max(visibleCount, 200) : visibleCount;
    return activePaginatedList.slice(0, limit);
  }, [activePaginatedList, visibleCount, viewMode]);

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

  // Background pre-fetch missing NPC vendor sell prices (PriceLow) for visible tradable items
  useEffect(() => {
    if (displayedInventory.length === 0) return;

    const missingVendorItems: Array<{ id: number; name?: string }> = [];
    const seenIds = new Set<number>();

    displayedInventory.forEach((slot) => {
      const itemId = slot.itemId || slot.item.id;
      if (!itemId || itemId <= 0 || itemId >= 500000 || seenIds.has(itemId)) return;
      seenIds.add(itemId);

      if (attemptedNpcBatchIdsRef.current.has(itemId)) return;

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

      const isNpcUnsellable = isVendorUnsellableItem(
        slot.item.name,
        cls.authenticCategory,
        cls.sourceCategory,
        cls.sourceBadge,
        false,
        slot.item.description
      );
      if (isNpcUnsellable) return;

      if (getNpcSellPrice(slot.item) > 0 || hasCachedNpcSellPriceEntry(itemId)) return;

      attemptedNpcBatchIdsRef.current.add(itemId);
      missingVendorItems.push({ id: itemId, name: slot.item.name });
    });

    if (missingVendorItems.length === 0) return;

    batchFetchNpcSellPrices(missingVendorItems).then((fetchedMap) => {
      if (!isMountedRef.current) return;
      if (Object.keys(fetchedMap).length > 0) {
        onApplyNpcSellPricesRef.current?.(fetchedMap);
        setPriceRevision((r) => r + 1);
      }
    });
  }, [displayedInventory]);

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
    const isStandardOrAggregate =
      selectedLocation === 'all_storage' ||
      selectedLocation === 'all_character_bags' ||
      selectedLocation === 'all_retainers' ||
      selectedLocation.startsWith('inventory_') ||
      selectedLocation === 'saddlebag' ||
      selectedLocation === 'armory_chest';
    if (!isStandardOrAggregate && !locationTabs.some((t) => t.id === selectedLocation)) {
      onSelectLocation('inventory_1');
    }
  }, [inventory.length, locationTabs, selectedLocation, onSelectLocation]);

  // Active tab label & Last Updated timestamp for the selected bag/saddlebag/retainer/armoury
  const activeLocationLabel = useMemo(() => {
    if (selectedLocation === 'all_storage') return 'All Storage';
    if (selectedLocation === 'all_character_bags') return 'All Character Bags';
    if (selectedLocation === 'all_retainers') return 'All Retainers';
    const found = locationTabs.find((t) => t.id === selectedLocation);
    return found ? found.label : 'Bag 1';
  }, [locationTabs, selectedLocation]);

  const activeLocationLastUpdated = useMemo(() => {
    const rawIso = getContainerLastUpdated(selectedLocation, inventory);
    return formatContainerTimestamp(rawIso);
  }, [selectedLocation, inventory]);

  const activeContainerMetrics = useMemo(() => {
    let maxSlots = 35;
    let usedSlots = 0;
    if (selectedLocation === 'all_storage') {
      usedSlots =
        bagItems.reduce((s, b) => s + b.count, 0) +
        armoryItem.count +
        retainerItems.reduce((s, r) => s + r.count, 0);
      maxSlots = 140 + 70 + 700 + retainerItems.length * 175;
    } else if (selectedLocation === 'all_character_bags') {
      usedSlots = bagItems.reduce((s, b) => s + b.count, 0) + armoryItem.count;
      maxSlots = 910;
    } else if (selectedLocation === 'all_retainers') {
      usedSlots = retainerItems.reduce((s, r) => s + r.count, 0);
      maxSlots = Math.max(175, retainerItems.length * 175);
    } else if (selectedLocation === 'saddlebag') {
      usedSlots = locationTabs.find((t) => t.id === 'saddlebag')?.count || 0;
      maxSlots = 70;
    } else if (selectedLocation === 'armory_chest') {
      usedSlots = armoryItem.count;
      maxSlots = 700;
    } else if (selectedLocation.startsWith('retainer_')) {
      usedSlots = locationTabs.find((t) => t.id === selectedLocation)?.count || 0;
      maxSlots = 175;
    } else {
      usedSlots = locationTabs.find((t) => t.id === selectedLocation)?.count || 0;
      maxSlots = 35;
    }
    const slotPct = maxSlots > 0 ? Math.min(100, Math.round((usedSlots / maxSlots) * 100)) : 0;
    const totalUnits = filteredInventory.reduce((sum, s) => sum + (s.quantity || 1), 0);
    const hqCount = filteredInventory.filter((s) => s.isHQ).length;
    return { usedSlots, maxSlots, slotPct, totalUnits, hqCount };
  }, [selectedLocation, bagItems, retainerItems, armoryItem, locationTabs, filteredInventory]);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Unified Header, KPI & Filter Container */}
      <PageHeader
        eyebrow={`Inventory & Storage · ${activeLocationLabel}`}
        title="Inventory & Bags"
        accent="sky"
        isDarkMode={isDarkMode}
        stats={[
          {
            id: 'inventory-stat-capacity',
            label: activeLocationLabel,
            value: `${activeContainerMetrics.usedSlots.toLocaleString()} / ${activeContainerMetrics.maxSlots.toLocaleString()}`,
            subValue: `(${activeContainerMetrics.slotPct}%)`,
            valueClassName: `text-sm font-bold mt-0.5 whitespace-nowrap ${
              isDarkMode ? 'text-sky-300' : 'text-sky-700'
            }`,
            subValueClassName: `text-xs font-medium ${
              isDarkMode ? 'text-sky-400/80' : 'text-sky-600/80'
            }`,
          },
          {
            id: 'inventory-stat-filtered',
            label: 'Filtered Items',
            value: filteredInventory.length.toLocaleString(),
            valueClassName: `text-sm font-bold mt-0.5 whitespace-nowrap ${
              isDarkMode ? 'text-sky-300' : 'text-sky-700'
            }`,
          },
          {
            id: 'inventory-stat-units',
            label: 'Total Units',
            value: activeContainerMetrics.totalUnits.toLocaleString(),
            valueClassName: `text-sm font-bold mt-0.5 whitespace-nowrap ${
              isDarkMode ? 'text-sky-300' : 'text-sky-700'
            }`,
          },
        ]}
      >
        <div className="flex flex-col gap-3.5">
        {/* Mobile / Tablet Container Picker (< lg where left sidebar is hidden) */}
        <div
          className={`flex items-center justify-between gap-2 pb-2.5 border-b lg:hidden ${
            isDarkMode ? 'border-slate-800/70' : 'border-slate-200/60'
          }`}
        >
          <label htmlFor="mobile-container-select" className="text-[11px] font-medium text-slate-400">
            Container:
          </label>
          <ThemedSelect
            id="mobile-container-select"
            ariaLabel="Select storage container"
            accentColor="blue"
            value={selectedLocation}
            onChange={(val) => onSelectLocation(val as InventoryLocationFilter)}
            triggerClassName="px-2.5 py-1 font-semibold"
            groups={[
              {
                label: 'Inventory & Bags',
                tone: 'blue',
                options: [
                  {
                    value: 'all_character_bags',
                    label: 'All Character Bags',
                  },
                  ...bagItems.map((b) => ({
                    value: b.id,
                    label: b.label,
                    subLabel: String(b.count),
                  })),
                  {
                    value: armoryItem.id,
                    label: armoryItem.label,
                    subLabel: String(armoryItem.count),
                  },
                ],
              },
              ...(retainerItems.length > 0
                ? [
                    {
                      label: 'Retainers',
                      tone: 'teal' as const,
                      options: retainerItems.map((r) => ({
                        value: r.id,
                        label: r.label,
                        subLabel: String(r.count),
                      })),
                    },
                  ]
                : []),
            ]}
          />
        </div>
        {syncFeedback && (
          <div className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-sky-500/15 border border-sky-400/50 text-sky-300 flex items-center justify-between animate-fade-in">
            <span className="flex items-center gap-2">
              <Compass className="w-3.5 h-3.5 text-sky-400" />
              {syncFeedback}
            </span>
            <button onClick={() => setSyncFeedback(null)} className="text-sky-400/70 hover:text-sky-200 text-xs">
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
                  ? 'bg-[#101C28] border-[rgba(148,197,233,0.22)] focus:border-sky-400/70 focus:ring-1 focus:ring-sky-400/30 text-slate-100 placeholder-slate-400/80'
                  : 'bg-slate-50 border-slate-300 focus:border-sky-500 text-slate-900 placeholder-slate-400'
              }`}
            />
            <Search className="w-3.5 h-3.5 text-sky-400/80 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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

          <ThemedSelect
            ariaLabel="Filter by Category"
            accentColor="blue"
            value={selectedCategory}
            onChange={setSelectedCategory}
            className="shrink-0"
            triggerClassName="h-9 font-semibold"
            options={CATEGORY_OPTIONS.map((cat) => ({
              value: cat,
              label: cat === 'All' ? 'All Categories' : cat,
            }))}
          />

          <button
            type="button"
            aria-pressed={filterHighValue}
            onClick={() => setFilterHighValue((prev) => !prev)}
            className={`h-9 inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              filterHighValue
                ? isDarkMode
                  ? 'bg-sky-500/20 text-sky-300 border-sky-400/50 shadow-[0_0_8px_rgba(56,189,248,0.2)]'
                  : 'bg-sky-100 text-sky-900 border-sky-300'
                : isDarkMode
                ? 'bg-[#101C28] text-slate-300 hover:text-slate-100 border-[rgba(148,197,233,0.22)] hover:border-[rgba(148,197,233,0.38)]'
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
                ? 'bg-[#101C28] text-slate-300 hover:text-slate-100 border-[rgba(148,197,233,0.22)] hover:border-[rgba(148,197,233,0.38)]'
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
                  ? 'bg-sky-500/15 text-sky-300 border-sky-500/40 hover:bg-sky-500/25'
                  : 'bg-sky-50 text-sky-700 border-sky-300 hover:bg-sky-100'
                : isDarkMode
                ? 'bg-[#101C28] text-slate-300 border-[rgba(148,197,233,0.22)] hover:text-slate-100 hover:border-[rgba(148,197,233,0.38)]'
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
            isDarkMode ? 'border-[rgba(148,197,233,0.16)]' : 'border-slate-200/80'
          }`}
        >
          {/* Far Left: Last Updated Indicator for the active container */}
          <div
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-[11px] max-w-full whitespace-nowrap ${
              isDarkMode
                ? 'bg-[#101C28] border-[rgba(148,197,233,0.22)] text-slate-300'
                : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}
            title={`Last time ${activeLocationLabel} was updated from FFXIV`}
          >
            <Clock className="w-3.5 h-3.5 text-sky-400/80 flex-shrink-0" />
            <span className="text-slate-400 font-medium hidden sm:inline">
              {activeLocationLabel} Last Updated:
            </span>
            <span
              className={`font-sans font-semibold ${
                activeLocationLastUpdated === 'Not yet synced'
                  ? 'text-slate-500'
                  : isDarkMode
                  ? 'text-sky-300'
                  : 'text-sky-700'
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
                    ? 'bg-[#101C28] border-[rgba(148,197,233,0.22)]'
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
              <ThemedSelect
                ariaLabel="Sort inventory"
                accentColor="blue"
                value={sortBy}
                onChange={(val) => setSortBy(val as any)}
                triggerClassName="h-9 px-2.5 font-semibold"
                options={[
                  {
                    value: 'slot',
                    label:
                      selectedLocation === 'all_storage' ||
                      selectedLocation === 'all_character_bags' ||
                      selectedLocation === 'all_retainers'
                        ? 'Container & In-Game Slot'
                        : selectedLocation.startsWith('retainer_') &&
                          selectedLocation !== 'retainer_equipped'
                        ? 'In-Game Retainer Slot (1-175)'
                        : selectedLocation === 'saddlebag'
                        ? 'In-Game Saddlebag Slot (1-70)'
                        : selectedLocation === 'armory_chest'
                        ? 'In-Game Armoury Slot (1-50)'
                        : 'In-Game Bag Slot (1-35)',
                  },
                  { value: 'quantity', label: 'Highest Quantity' },
                  { value: 'ilvl', label: 'Item Level (ilvl)' },
                  { value: 'value', label: 'Est. Total Market Gil' },
                ]}
              />
            </div>

            <ViewDensitySwitcher
              isDarkMode={isDarkMode}
              accent="cyan"
              modes={['grid', 'detailed']}
              value={viewMode}
              onChange={(mode) => setViewMode(mode === 'grid' ? 'grid' : 'detailed')}
            />
          </div>
        </div>
        </div>
      </PageHeader>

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
              <strong className="font-sans">{filteredInventory.length.toLocaleString()}</strong>{' '}
              {filteredInventory.length === 1 ? 'match' : 'matches'} found
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
              isDarkMode
                ? 'bg-[#101C28] border-[rgba(148,197,233,0.25)] text-cyan-300 hover:bg-[#172838]'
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
            isDarkMode ? 'bg-[#172838]/90 border-[rgba(148,197,233,0.22)]' : 'bg-slate-50 border-slate-200'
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
                    ? 'bg-[#101C28] hover:bg-[#172838] border-[rgba(148,197,233,0.25)] hover:border-cyan-500/50 text-cyan-300'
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
              const isMultiContainerView =
                selectedLocation === 'all_storage' ||
                selectedLocation === 'all_character_bags' ||
                selectedLocation === 'all_retainers';
              const omitContainerLabel =
                !isCrossBagSearchActive &&
                !isMultiContainerView &&
                selectedLocation !== 'retainer_equipped';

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
                      <span className="font-sans tabular-nums opacity-90">
                        {totalCount} / {multiPageMeta.maxSlots} slots
                      </span>
                    </div>

                    <div
                      role="group"
                      aria-label="In-game page jump"
                      className="flex flex-wrap items-center gap-1 font-sans"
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
                            ? 'bg-[#101C28]/80 border-[rgba(148,197,233,0.22)] text-slate-300 hover:text-slate-100'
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
                                  ? 'bg-[#101C28]/45 border-[rgba(148,197,233,0.14)] text-slate-500 hover:text-slate-300'
                                  : 'bg-white/40 border-slate-200 text-slate-400 hover:text-slate-700'
                                : isDarkMode
                                ? 'bg-[#101C28]/85 border-[rgba(148,197,233,0.22)] text-slate-300 hover:text-cyan-200 hover:border-cyan-500/40'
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
                const rawEquippedContainerLabel =
                  cleanRName ||
                  (slot.retainerId ? locationLabelMap[slot.retainerId] : undefined) ||
                  formatSlotLocationLabel(slot);
                const locationLabel =
                  slot.location === 'retainer_equipped'
                    ? rawEquippedContainerLabel.replace(/\s*\(Equipped\)\s*$/i, '').trim() || 'Retainer'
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
                          ? 'bg-[#101C28]/80 border-[rgba(148,197,233,0.22)] text-slate-300'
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

                if (viewMode === 'grid') {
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
                  <div className="w-full overflow-x-auto pb-1">
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(560px,1fr))] gap-3">
                      {displayedInventory.map(renderInventoryRow)}
                    </div>
                  </div>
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
                ? 'bg-[#172838]/90 border-[rgba(148,197,233,0.22)] text-slate-300'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            <span>
              Showing <strong className="font-sans">{displayedInventory.length.toLocaleString()}</strong> of{' '}
              <strong className="font-sans">{activePaginatedList.length.toLocaleString()}</strong> items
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
                      ? 'bg-[#101C28] hover:bg-[#1E3347] border-[rgba(148,197,233,0.22)] text-slate-200'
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
