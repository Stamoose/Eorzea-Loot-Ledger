import React, { useMemo } from 'react';
import { Lock } from 'lucide-react';
import { InventoryLocationFilter, InventorySlot } from '../types/ffxiv';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { getBeveledIconSocketStyle, resolveSlotBeveledTone } from './BeveledItemCard';
import { deriveAuthenticRarity } from './ItemHoverTooltip';
import { classifyFFXIVItem, isExplicitlyNonUniqueItem, shouldShowItemLevel } from '../utils/itemClassificationHelper';
import { checkItemSafeToDiscard } from '../utils/relicProgressManager';
import { RaidOwnershipIndex } from '../utils/raidProgressManager';
import { cleanRetainerDisplayName, formatSlotLocationLabel } from '../utils/locationHelper';
import { isNewLootActive } from '../services/storageService';
import {
  UniversalisPriceEntry,
  MarketPriceScope,
  UNIVERSALIS_NA_REGION,
  getCachedUniversalisPrice,
  getEffectiveMarketPriceInfo,
  getHomePriceInfoFromRegionCache,
  resolveValidWorldName,
} from '../services/universalisService';

interface InventoryGridSectionProps {
  slots: InventorySlot[];
  selectedLocation: InventoryLocationFilter;
  isCrossBagSearchActive: boolean;
  sortBy: 'slot' | 'quantity' | 'ilvl' | 'value';
  activeInGamePage: 'all' | number;
  isDarkMode: boolean;
  highlightedSlotId: string | null;
  naPrices: Record<number, UniversalisPriceEntry>;
  homePrices: Record<number, UniversalisPriceEntry>;
  marketScope: MarketPriceScope;
  activeWorld: string;
  raidOwnershipIndex: RaidOwnershipIndex;
  onHoverShow: (slot: InventorySlot, rect: DOMRect) => void;
  onHoverHide: (slotId: string) => void;
  onInspectSlot: (slot: InventorySlot) => void;
}

interface GridTileProps {
  slot: InventorySlot;
  isDarkMode: boolean;
  isHighlighted: boolean;
  naEntry?: UniversalisPriceEntry;
  homeEntry?: UniversalisPriceEntry;
  marketScope: MarketPriceScope;
  activeWorld: string;
  raidOwnershipIndex: RaidOwnershipIndex;
  onHoverShow: (slot: InventorySlot, rect: DOMRect) => void;
  onHoverHide: (slotId: string) => void;
  onInspectSlot: (slot: InventorySlot) => void;
}

const InventoryGridTile: React.FC<GridTileProps> = React.memo(
  ({
    slot,
    isDarkMode,
    isHighlighted,
    naEntry,
    homeEntry,
    marketScope,
    activeWorld,
    raidOwnershipIndex,
    onHoverShow,
    onHoverHide,
    onInspectSlot,
  }) => {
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

    const classification = classifyFFXIVItem(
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
      isDarkMode,
      slot.item.utility?.patchVersion,
      slot.item.description
    );

    const rarityInfo = deriveAuthenticRarity(slot, classification, isDarkMode);
    const safeDiscard = checkItemSafeToDiscard(
      slot.itemId,
      undefined,
      undefined,
      undefined,
      raidOwnershipIndex
    );
    const isUnique = isExplicitlyNonUniqueItem(slot.item.name, slot.itemId)
      ? false
      : Boolean(classification.isUnique || slot.item.utility?.isUnique);
    const effectiveQty = isUnique ? 1 : Math.max(1, slot.quantity || 1);
    const showIlvl = shouldShowItemLevel(
      slot.item.itemLevel,
      classification.authenticCategory,
      slot.item.name,
      slot.item.equipLevel,
      slot.item.description
    );

    const mb = slot.item.utility?.marketBoard;
    const activeEntry = marketScope === 'all_na' ? naEntry : homeEntry;
    const homeFromRegion =
      marketScope === 'home' && !homeEntry
        ? getHomePriceInfoFromRegionCache(naEntry, slot.isHQ, activeWorld)
        : null;
    const isTradable =
      !classification.isUntradable &&
      mb?.isTradable !== false &&
      activeEntry?.isTradable !== false &&
      !(marketScope === 'home' && naEntry?.isTradable === false);

    const liveGil = !isTradable
      ? 0
      : homeFromRegion
      ? homeFromRegion.price
      : activeEntry
      ? getEffectiveMarketPriceInfo(activeEntry, slot.isHQ, activeWorld).price
      : mb?.isLiveUniversalis &&
        !(
          marketScope === 'home' &&
          (() => {
            const mbWorld = resolveValidWorldName(mb.marketWorldName);
            return Boolean(
              mbWorld &&
                activeWorld &&
                mbWorld.toLowerCase() !== activeWorld.trim().toLowerCase()
            );
          })()
        )
      ? mb.marketEstimateGil || 0
      : 0;

    const isRelic = Boolean(classification.relicInfo);
    const isSafeDiscard = safeDiscard.isSafe;
    const isHighValue = isTradable && liveGil >= 10000;
    const isNewActive = isNewLootActive(slot);
    const beveledTone = resolveSlotBeveledTone(slot, classification, rarityInfo.tier);

    const slotTag =
      typeof slot.slotIndex === 'number'
        ? `#${String(slot.slotIndex + 1).padStart(3, '0')}`
        : null;

    return (
      <button
        type="button"
        data-slot-id={slot.id}
        title={`${slot.item.name}${slotTag ? ` (${slotTag})` : ''}`}
        onMouseEnter={(e) => onHoverShow(slot, e.currentTarget.getBoundingClientRect())}
        onMouseLeave={() => onHoverHide(slot.id)}
        onFocus={(e) => onHoverShow(slot, e.currentTarget.getBoundingClientRect())}
        onBlur={() => onHoverHide(slot.id)}
        onClick={() => onInspectSlot(slot)}
        style={
          isNewActive
            ? {
                ...getBeveledIconSocketStyle(beveledTone, isDarkMode),
                borderColor: 'transparent',
                boxShadow: 'none',
              }
            : getBeveledIconSocketStyle(beveledTone, isDarkMode)
        }
        className={`group relative w-24 h-24 shrink-0 rounded-xl p-0 flex items-center justify-center transition-transform duration-150 hover:scale-[1.03] cursor-pointer select-none ${
          isNewActive ? 'new-loot-rgb-glow' : ''
        } ${isHighlighted && !isNewActive ? 'ring-2 ring-cyan-400' : ''}`}
      >
        <div className="w-full h-full overflow-hidden rounded-[9.5px]">
          <FFXIVItemIcon
            icon={slot.item.icon}
            name={slot.item.name}
            itemId={slot.itemId || slot.item.id}
            category={classification.authenticCategory}
            isHQ={slot.isHQ}
            showHQBadge={false}
            flush
            sizeClassName="w-full h-full"
            roundedClassName="rounded-none"
          />
        </div>

        {/* Top-left: HQ pill & New indicator */}
        {(slot.isHQ || isNewActive) && (
          <div className="absolute -top-1 -left-1 flex items-center gap-1 pointer-events-none z-20">
            {slot.isHQ && (
              <span
                className={`px-1.5 py-[1px] font-black text-[9px] leading-tight rounded-full shadow-[0_2px_6px_rgba(0,0,0,0.8)] ${
                  beveledTone === 'prestige'
                    ? 'bg-[#3B0764] text-purple-100 border border-purple-300/85'
                    : beveledTone === 'gold'
                    ? 'bg-[#78350F] text-amber-100 border border-amber-300/85'
                    : beveledTone === 'cyan'
                    ? 'bg-[#0C4A6E] text-sky-100 border border-sky-300/85'
                    : 'bg-[#064E3B] text-emerald-100 border border-emerald-400/90'
                }`}
              >
                HQ
              </span>
            )}
            {isNewActive && (
              <span className="w-2.5 h-2.5 rounded-full new-loot-rgb-badge ring-1 ring-white/40" />
            )}
          </div>
        )}

        {/* Top-right: Compact status dots / untradable lock */}
        <div className="absolute top-1.5 right-1.5 z-20 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#0A101A]/75 pointer-events-none">
          {isSafeDiscard && (
            <span
              className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]"
              title="Safe to Discard"
            />
          )}
          {isRelic && (
            <span
              className="w-2 h-2 rounded-full bg-purple-400 shadow-[0_0_6px_rgba(192,132,252,0.9)]"
              title="Relic Material / Gear"
            />
          )}
          {isTradable ? (
            <span
              className={`w-2 h-2 rounded-full ${
                isHighValue
                  ? 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)]'
                  : 'bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.85)]'
              }`}
              title={isHighValue ? `High Value (${liveGil.toLocaleString()}g/ea)` : 'Marketable'}
            />
          ) : (
            <Lock className="w-2.5 h-2.5 text-slate-300/90" />
          )}
        </div>

        {/* Bottom-left: Subtle slot index on hover */}
        {slotTag && (
          <span className="absolute bottom-1.5 left-1.5 z-20 px-1 rounded text-[9.5px] font-sans tabular-nums opacity-0 group-hover:opacity-95 transition-opacity pointer-events-none bg-[#0A101A]/85 text-slate-200">
            {slotTag}
          </span>
        )}

        {/* Bottom-right: Stack count or ilvl */}
        {effectiveQty > 1 ? (
          <span
            className={`absolute bottom-1.5 right-1.5 z-20 px-1.5 py-0 rounded text-[11px] font-sans font-bold tabular-nums leading-tight border pointer-events-none ${
              isDarkMode
                ? 'bg-[#05080F]/95 text-amber-300 border-slate-700/80'
                : 'bg-white/95 text-amber-800 border-slate-300'
            }`}
          >
            {effectiveQty > 999 ? '999+' : effectiveQty}
          </span>
        ) : showIlvl ? (
          <span
            className={`absolute bottom-1.5 right-1.5 z-20 px-1.5 py-0 rounded text-[10px] font-sans font-bold tabular-nums leading-tight border pointer-events-none ${
              isDarkMode
                ? 'bg-[#05080F]/95 text-indigo-300 border-indigo-500/40'
                : 'bg-white/95 text-indigo-800 border-indigo-200'
            }`}
          >
            {slot.item.itemLevel}
          </span>
        ) : null}
      </button>
    );
  }
);
InventoryGridTile.displayName = 'InventoryGridTile';

export const InventoryGridSection: React.FC<InventoryGridSectionProps> = ({
  slots,
  selectedLocation,
  isCrossBagSearchActive,
  sortBy,
  activeInGamePage,
  isDarkMode,
  highlightedSlotId,
  naPrices,
  homePrices,
  marketScope,
  activeWorld,
  raidOwnershipIndex,
  onHoverShow,
  onHoverHide,
  onInspectSlot,
}) => {
  const isMultiContainerLoc =
    !isCrossBagSearchActive &&
    (selectedLocation === 'all_storage' ||
      selectedLocation === 'all_character_bags' ||
      selectedLocation === 'all_retainers');
  const isRetainerLoc =
    !isCrossBagSearchActive &&
    selectedLocation.startsWith('retainer_') &&
    selectedLocation !== 'retainer_equipped';
  const isSaddlebagLoc = !isCrossBagSearchActive && selectedLocation === 'saddlebag';
  const isBagLoc = !isCrossBagSearchActive && selectedLocation.startsWith('inventory_');
  const isArmoryLoc = !isCrossBagSearchActive && selectedLocation === 'armory_chest';

  const pageGroups = useMemo(() => {
    if (isCrossBagSearchActive || sortBy !== 'slot') {
      return [{ id: 'all', title: null as string | null, items: slots }];
    }

    if (isMultiContainerLoc) {
      const byContainer = new Map<string, { label: string; items: InventorySlot[] }>();
      for (const s of slots) {
        const containerKey =
          s.location === 'retainer_equipped'
            ? `retainer_equipped:${s.retainerId || s.retainerName || 'default'}`
            : s.location;
        const containerLabel =
          s.location === 'retainer_equipped'
            ? formatSlotLocationLabel(s)
            : cleanRetainerDisplayName(s.retainerName) || formatSlotLocationLabel(s);
        const existing = byContainer.get(containerKey);
        if (existing) existing.items.push(s);
        else byContainer.set(containerKey, { label: containerLabel, items: [s] });
      }
      return Array.from(byContainer.entries()).map(([key, group]) => ({
        id: `container-${key}`,
        title: `${group.label} (${group.items.length})`,
        items: group.items,
      }));
    }

    if (isRetainerLoc || isSaddlebagLoc) {
      const pageSize = isRetainerLoc ? 25 : 35;
      const maxPages = isRetainerLoc ? 7 : 2;
      const byPage = new Map<number, InventorySlot[]>();

      for (const s of slots) {
        const idx = typeof s.slotIndex === 'number' && s.slotIndex >= 0 ? s.slotIndex : 0;
        const pageNum = Math.min(maxPages, Math.floor(idx / pageSize) + 1);
        const list = byPage.get(pageNum);
        if (list) list.push(s);
        else byPage.set(pageNum, [s]);
      }

      const groups: Array<{ id: string; title: string | null; items: InventorySlot[] }> = [];
      const pagesToRender =
        activeInGamePage !== 'all'
          ? [activeInGamePage]
          : Array.from(byPage.keys()).sort((a, b) => a - b);

      for (const p of pagesToRender) {
        const items = byPage.get(p) || [];
        if (items.length === 0) continue;
        const startSlot = (p - 1) * pageSize + 1;
        const endSlot = p * pageSize;
        groups.push({
          id: `page-${p}`,
          title: `Page ${p} · Slots #${String(startSlot).padStart(3, '0')}–#${String(endSlot).padStart(3, '0')} (${items.length}/${pageSize})`,
          items,
        });
      }
      return groups;
    }

    if (isArmoryLoc) {
      const byCompartment = new Map<string, InventorySlot[]>();
      for (const s of slots) {
        const comp = s.armorySlot?.trim() || 'Armoury';
        const list = byCompartment.get(comp);
        if (list) list.push(s);
        else byCompartment.set(comp, [s]);
      }
      return Array.from(byCompartment.entries()).map(([comp, items]) => ({
        id: `armory-${comp}`,
        title: `${comp} (${items.length})`,
        items,
      }));
    }

    if (isBagLoc) {
      return [
        {
          id: selectedLocation,
          title: `35-Slot Bag Grid (${slots.length}/35)`,
          items: slots,
        },
      ];
    }

    return [{ id: 'default', title: null as string | null, items: slots }];
  }, [
    slots,
    isCrossBagSearchActive,
    sortBy,
    isMultiContainerLoc,
    isRetainerLoc,
    isSaddlebagLoc,
    isArmoryLoc,
    isBagLoc,
    activeInGamePage,
    selectedLocation,
  ]);

  return (
    <div className="space-y-3">
      {/* Compact Grid Legend */}
      <div
        className={`px-3 py-1.5 rounded-lg border flex flex-wrap items-center justify-between gap-2 text-[10.5px] ${
          isDarkMode
            ? 'bg-[#07090E]/85 border-slate-800/80 text-slate-400'
            : 'bg-slate-50 border-slate-200 text-slate-600'
        }`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span>High Value (10k+)</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            <span>Marketable</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-purple-400" />
            <span>Relic</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Safe to Discard</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Lock className="w-2.5 h-2.5" />
            <span>Untradable</span>
          </span>
        </div>
        <span className="opacity-80 hidden sm:inline">
          Hover icon for full details · Click to inspect
        </span>
      </div>

      {pageGroups.map((group) => (
        <div key={group.id} className="space-y-1.5">
          {group.title && (
            <div
              className={`px-2.5 py-1 rounded-md text-[11px] font-sans font-semibold flex items-center justify-between ${
                isDarkMode
                  ? 'bg-[#080D18] text-slate-300 border border-slate-800/80'
                  : 'bg-slate-100 text-slate-700 border border-slate-200'
              }`}
            >
              <span>{group.title}</span>
            </div>
          )}
          <div className="grid grid-cols-[repeat(auto-fill,96px)] gap-2.5">
            {group.items.map((slot) => {
              const resolvedItemId = slot.itemId || slot.item.id;
              const naEntry =
                naPrices[resolvedItemId] ||
                getCachedUniversalisPrice(resolvedItemId, UNIVERSALIS_NA_REGION) ||
                undefined;
              const homeEntry =
                homePrices[resolvedItemId] ||
                getCachedUniversalisPrice(resolvedItemId, activeWorld) ||
                undefined;
              return (
                <InventoryGridTile
                  key={slot.id}
                  slot={slot}
                  isDarkMode={isDarkMode}
                  isHighlighted={highlightedSlotId === slot.id}
                  naEntry={naEntry}
                  homeEntry={homeEntry}
                  marketScope={marketScope}
                  activeWorld={activeWorld}
                  raidOwnershipIndex={raidOwnershipIndex}
                  onHoverShow={onHoverShow}
                  onHoverHide={onHoverHide}
                  onInspectSlot={onInspectSlot}
                />
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};
