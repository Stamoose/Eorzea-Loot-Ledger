import React, { useState, useEffect } from 'react';
import {
  X,
  Sparkles,
  ExternalLink,
  Coins,
  MapPin,
  Hammer,
  Award,
  BookOpen,
  TrendingUp,
  Store,
  Compass,
  AlertCircle,
  Clock,
  Shield,
  Layers,
} from 'lucide-react';
import { CraftingUtility, FFXIVItem, InventorySlot, StorageLocation, VerdictType } from '../types/ffxiv';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { checkItemSafeToDiscard } from '../utils/relicProgressManager';
import { classifyFFXIVItem, isExplicitlyNonUniqueItem, isVendorUnsellableItem, shouldShowItemLevel } from '../utils/itemClassificationHelper';
import { apiFetch } from '../services/apiConfig';
import {
  getCachedItemIconAndIdByName,
  isGenericPlaceholderIcon,
  resolveItemIconAndIdByName,
} from '../services/ffxivApiService';
import { ItemUsageIndicator, isValidMeldableMateria } from './ItemUsageIndicator';
import {
  getMateriaStatProfile,
  getGearStatProfile,
  getConsumableBuffProfile,
} from '../utils/ffxivStatCalculator';
import { getSynthesizedCraftingSources } from './ItemHoverTooltip';

interface ItemUtilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: FFXIVItem | null;
  inventorySlot?: InventorySlot | null;
  onUpdateInventorySlot?: (updatedSlot: InventorySlot) => void;
  currentWorld: string;
  isDarkMode: boolean;
}

const STORAGE_LOCATIONS: { id: StorageLocation; label: string }[] = [
  { id: 'inventory_1', label: 'Inventory Bag 1' },
  { id: 'inventory_2', label: 'Inventory Bag 2' },
  { id: 'inventory_3', label: 'Inventory Bag 3' },
  { id: 'inventory_4', label: 'Inventory Bag 4' },
  { id: 'saddlebag', label: 'Chocobo Saddlebag' },
  { id: 'retainer_1', label: 'Retainer 1' },
  { id: 'retainer_2', label: 'Retainer 2' },
  { id: 'retainer_3', label: 'Retainer 3' },
  { id: 'retainer_4', label: 'Retainer 4' },
  { id: 'retainer_5', label: 'Retainer 5' },
  { id: 'retainer_6', label: 'Retainer 6' },
  { id: 'retainer_7', label: 'Retainer 7' },
  { id: 'retainer_8', label: 'Retainer 8' },
  { id: 'retainer_9', label: 'Retainer 9' },
  { id: 'retainer_10', label: 'Retainer 10' },
  { id: 'armory_chest', label: 'Armory Chest' },
  { id: 'equipped', label: 'Equipped Gear' },
  { id: 'glamour_dresser', label: 'Glamour Dresser' },
  { id: 'armoire', label: 'Armoire' },
  { id: 'fc_chest', label: 'Free Company Chest' },
];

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

export const ItemUtilityModal: React.FC<ItemUtilityModalProps> = ({
  isOpen,
  onClose,
  item,
  inventorySlot,
  onUpdateInventorySlot,
  currentWorld,
  isDarkMode,
}) => {
  const [activeTab, setActiveTab] = useState<'utility' | 'quests' | 'crafting' | 'tradeins' | 'market'>('utility');
  
  // Real-time resolved item state (e.g. replaces placeholder Item #14436 with real FFXIV name)
  const [displayItem, setDisplayItem] = useState<FFXIVItem | null>(item);

  // Local state for slot metadata display
  const [quantity, setQuantity] = useState<number>(inventorySlot?.quantity || 1);
  const [isHQ, setIsHQ] = useState<boolean>(inventorySlot?.isHQ || false);
  const [location, setLocation] = useState<StorageLocation>(inventorySlot?.location || 'inventory_1');

  // Market board live data state
  const [marketData, setMarketData] = useState<any>(null);
  const [isMarketLoading, setIsMarketLoading] = useState(false);

  // Real XIVAPI Recipe state (never populated with synthetic/placeholder recipes)
  const [liveRecipes, setLiveRecipes] = useState<CraftingUtility[] | null>(null);

  useEffect(() => {
    if (!item) {
      setDisplayItem(null);
      return;
    }
    const needsIconOrId =
      !item.id || item.id <= 0 || !item.icon || isGenericPlaceholderIcon(item.icon);
    const cached = needsIconOrId && item.name ? getCachedItemIconAndIdByName(item.name) : null;
    if (cached) {
      setDisplayItem({
        ...item,
        id: item.id && item.id > 0 ? item.id : cached.itemId || 0,
        icon: item.icon && !isGenericPlaceholderIcon(item.icon) ? item.icon : cached.iconUrl,
      });
    } else {
      setDisplayItem(item);
    }
  }, [item, isOpen]);

  // If item has placeholder name (Item #...) or missing/zero id/icon (generated upgrade options), resolve via API
  useEffect(() => {
    let isMounted = true;
    if (!isOpen || !item) return;

    if (item.id && item.id > 0 && (!item.name || item.name.startsWith('Item #'))) {
      apiFetch(`/api/item/${item.id}`)
        .then((res) => {
          if (!res.ok) throw new Error(`Item resolve failed: ${res.status}`);
          return res.json();
        })
        .then((resolved) => {
          if (isMounted && resolved && resolved.name && !resolved.name.startsWith('Item #')) {
            const enriched: FFXIVItem = {
              ...item,
              ...resolved,
              utility: {
                ...item.utility,
                ...(resolved.utility || {}),
                marketBoard: {
                  ...item.utility?.marketBoard,
                  ...(resolved.utility?.marketBoard || {}),
                },
              },
            };
            setDisplayItem(enriched);
            if (inventorySlot && onUpdateInventorySlot) {
              onUpdateInventorySlot({
                ...inventorySlot,
                item: enriched,
                lastUpdated: new Date().toISOString(),
              });
            }
          }
        })
        .catch((err) => {
          console.warn('[Item Modal] Failed to live resolve item name:', err);
        });
    } else if (
      (!item.id || item.id <= 0 || !item.icon || isGenericPlaceholderIcon(item.icon)) &&
      item.name &&
      !item.name.startsWith('Item #')
    ) {
      resolveItemIconAndIdByName(item.name)
        .then((resolved) => {
          if (!isMounted || !resolved) return;
          setDisplayItem((prev) => {
            const base = prev || item;
            return {
              ...base,
              id: base.id && base.id > 0 ? base.id : resolved.itemId || 0,
              icon: base.icon && !isGenericPlaceholderIcon(base.icon) ? base.icon : resolved.iconUrl,
            };
          });
        })
        .catch(() => {
          // Ignore resolution failure
        });
    }

    return () => {
      isMounted = false;
    };
  }, [isOpen, item?.id, item?.name, item?.icon, inventorySlot?.id]);

  useEffect(() => {
    setActiveTab('utility');
    if (inventorySlot) {
      setQuantity(inventorySlot.quantity);
      setIsHQ(inventorySlot.isHQ);
      setLocation(inventorySlot.location);
    } else {
      setQuantity(1);
      setIsHQ(false);
      setLocation('inventory_1');
    }
  }, [inventorySlot, item]);

  // Fetch live market data only for tradable items when modal opens
  useEffect(() => {
    let isMounted = true;
    const activeItem = displayItem || item;
    if (!activeItem || !isOpen) {
      return;
    }

    const activeClassification = classifyFFXIVItem(
      activeItem.name,
      activeItem.uiCategory || activeItem.category,
      activeItem.itemLevel,
      activeItem.equipLevel,
      activeItem.utility?.marketBoard?.isTradable,
      inventorySlot?.isHQ || false,
      isDarkMode,
      activeItem.utility?.patchVersion,
      activeItem.description
    );

    if (
      activeClassification.isUntradable ||
      activeItem.utility?.marketBoard?.isTradable === false ||
      !activeItem.id ||
      activeItem.id <= 0
    ) {
      setMarketData(null);
      setIsMarketLoading(false);
      return;
    }

    setMarketData(null);
    setIsMarketLoading(true);
    apiFetch(`/api/market/price?itemId=${activeItem.id}&world=${encodeURIComponent(currentWorld)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(data?.error || `Market fetch failed: ${res.status}`);
        }
        return data;
      })
      .then((data) => {
        if (!isMounted) return;
        setMarketData(data);
        if (data && !data.error) {
          const liveUnitPrice = Math.round(
            Number(data.minPrice) ||
              (Array.isArray(data.listings) && data.listings[0]?.pricePerUnit) ||
              Number(data.currentAveragePrice) ||
              0
          );
          const isRealTradable = data.unavailableReason !== 'not_on_market' && data.isTradable !== false;
          if (inventorySlot && onUpdateInventorySlot && (liveUnitPrice > 0 || !isRealTradable)) {
            const nextItem: FFXIVItem = {
              ...activeItem,
              utility: {
                ...activeItem.utility,
                isUntradable: !isRealTradable,
                marketBoard: {
                  ...activeItem.utility?.marketBoard,
                  isTradable: isRealTradable,
                  marketEstimateGil: isRealTradable ? liveUnitPrice : 0,
                  isLiveUniversalis: isRealTradable && liveUnitPrice > 0,
                },
              },
            };
            setDisplayItem(nextItem);
            onUpdateInventorySlot({
              ...inventorySlot,
              item: nextItem,
            });
          }
        }
      })
      .catch((err) => {
        console.warn('Market fetch error:', err);
        if (isMounted) {
          setMarketData({ error: err?.message || 'Market Board data unavailable' });
        }
      })
      .finally(() => {
        if (isMounted) setIsMarketLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [displayItem?.id, item?.id, isOpen, currentWorld, isDarkMode, inventorySlot?.isHQ]);

  // Reset activeTab away from Market Board if the selected item is untradable
  useEffect(() => {
    const activeItem = displayItem || item;
    if (!activeItem) return;
    const activeCls = classifyFFXIVItem(
      activeItem.name,
      activeItem.uiCategory || activeItem.category,
      activeItem.itemLevel,
      activeItem.equipLevel,
      activeItem.utility?.marketBoard?.isTradable,
      inventorySlot?.isHQ || false,
      isDarkMode,
      activeItem.utility?.patchVersion,
      activeItem.description
    );
    const canTrade =
      !activeCls.isUntradable &&
      activeItem.utility?.marketBoard?.isTradable !== false &&
      marketData?.unavailableReason !== 'not_on_market' &&
      marketData?.isTradable !== false;
    if (!canTrade && activeTab === 'market') {
      setActiveTab('utility');
    }
  }, [displayItem, item, inventorySlot?.isHQ, isDarkMode, marketData, activeTab]);

  // Fetch real XIVAPI Recipe records (ItemResult or Ingredient[]) for the active item
  useEffect(() => {
    let isMounted = true;
    const activeItem = displayItem || item;
    if (!isOpen || !activeItem || !activeItem.id || activeItem.id <= 0) {
      setLiveRecipes(null);
      return;
    }

    setLiveRecipes(null);
    apiFetch(`/api/item/${activeItem.id}/recipes`)
      .then((res) => {
        if (!res.ok) throw new Error(`Recipe lookup failed: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!isMounted) return;
        const recipes: CraftingUtility[] = Array.isArray(data?.recipes) ? data.recipes : [];
        setLiveRecipes(recipes);
        if (recipes.length === 0 && activeTab === 'crafting') {
          setActiveTab('utility');
        }
      })
      .catch(() => {
        if (isMounted) {
          setLiveRecipes([]);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, displayItem?.id, item?.id]);

  if (!isOpen || (!item && !displayItem)) return null;

  const currentItem = displayItem || item!;

  const getVerdictStyle = (verdict: VerdictType) => {
    switch (verdict) {
      case 'relic_essential':
        return {
          bg: isDarkMode ? 'bg-purple-950/50 border-purple-600/40 text-purple-200' : 'bg-purple-50 border-purple-200 text-purple-900',
          badgeBg: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
          icon: <Award className="w-5 h-5 text-purple-400" />,
        };
      case 'high_value_craft':
        return {
          bg: isDarkMode ? 'bg-amber-950/40 border-amber-500/40 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-900',
          badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
          icon: <Hammer className="w-5 h-5 text-amber-400" />,
        };
      case 'raid_exchange':
        return {
          bg: isDarkMode ? 'bg-sky-950/40 border-sky-500/40 text-sky-200' : 'bg-sky-50 border-sky-200 text-sky-900',
          badgeBg: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
          icon: <Sparkles className="w-5 h-5 text-sky-400" />,
        };
      case 'gc_turnin':
        return {
          bg: isDarkMode ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200' : 'bg-emerald-50 border-emerald-200 text-emerald-900',
          badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
          icon: <Shield className="w-5 h-5 text-emerald-400" />,
        };
      case 'glamour_priority':
        return {
          bg: isDarkMode ? 'bg-fuchsia-950/40 border-fuchsia-500/40 text-fuchsia-200' : 'bg-fuchsia-50 border-fuchsia-200 text-fuchsia-900',
          badgeBg: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/30',
          icon: <Sparkles className="w-5 h-5 text-fuchsia-400" />,
        };
      case 'custom_delivery':
        return {
          bg: isDarkMode ? 'bg-indigo-950/40 border-indigo-500/40 text-indigo-200' : 'bg-indigo-50 border-indigo-200 text-indigo-900',
          badgeBg: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
          icon: <BookOpen className="w-5 h-5 text-indigo-400" />,
        };
      case 'sell_market':
        return {
          bg: isDarkMode ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200' : 'bg-emerald-50 border-emerald-200 text-emerald-900',
          badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
          icon: <TrendingUp className="w-5 h-5 text-emerald-400" />,
        };
      default:
        return {
          bg: isDarkMode ? 'bg-slate-800/50 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800',
          badgeBg: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
          icon: <Coins className="w-5 h-5 text-slate-400" />,
        };
    }
  };

  const verdictStyle = getVerdictStyle(currentItem.utility?.verdict || 'safe_vendor');

  const classification = classifyFFXIVItem(
    currentItem.name,
    currentItem.uiCategory || currentItem.category,
    currentItem.itemLevel,
    currentItem.equipLevel,
    currentItem.utility?.marketBoard?.isTradable,
    isHQ,
    isDarkMode,
    currentItem.utility?.patchVersion,
    currentItem.description
  );

  const isNonUniqueOverride = isExplicitlyNonUniqueItem(currentItem.name, currentItem.id);
  const isUniqueItem = isNonUniqueOverride
    ? false
    : Boolean(classification.isUnique || currentItem.utility?.isUnique);
  const effectiveStackSize = isUniqueItem
    ? 1
    : isNonUniqueOverride
    ? Math.max(999, currentItem.stackSize || 999)
    : (currentItem.stackSize || 1);
  const effectiveQuantity = isUniqueItem ? 1 : Math.max(1, quantity || 1);

  const isMarketTradable =
    !classification.isUntradable &&
    currentItem.utility?.marketBoard?.isTradable !== false &&
    marketData?.unavailableReason !== 'not_on_market' &&
    marketData?.isTradable !== false;

  const hasItemLevel = shouldShowItemLevel(
    currentItem.itemLevel,
    classification.authenticCategory,
    currentItem.name,
    currentItem.equipLevel,
    currentItem.description
  );

  const isNpcUnsellable = isVendorUnsellableItem(
    currentItem.name,
    classification.authenticCategory,
    classification.sourceCategory,
    classification.sourceBadge,
    !isMarketTradable,
    currentItem.description
  );
  const effectiveVendorSellPrice = isNpcUnsellable
    ? 0
    : (currentItem.utility?.marketBoard?.vendorSellPrice || 0);

  const combinedSourceLabel = classification.relicInfo
    ? `${classification.sourceBadge} · Step ${classification.relicInfo.badgeLabel.replace(/^[A-Za-z]+\s+/, '')}`
    : classification.sourceBadge;

  const materiaProfile = getMateriaStatProfile(currentItem.name);
  const classifiedCurrentItem =
    currentItem.category !== classification.authenticCategory
      ? { ...currentItem, category: classification.authenticCategory }
      : currentItem;
  const gearProfile =
    classification.authenticCategory === 'Gear & Glamour'
      ? getGearStatProfile(classifiedCurrentItem, isHQ, inventorySlot?.armorySlot)
      : null;
  const consumableProfile =
    !materiaProfile && !gearProfile ? getConsumableBuffProfile(classifiedCurrentItem, isHQ) : null;

  const synthesizedCrafting = getSynthesizedCraftingSources(
    inventorySlot || {
      id: `modal-${currentItem.id}`,
      itemId: currentItem.id,
      item: currentItem,
      quantity,
      isHQ,
      location,
      lastUpdated: '',
    },
    classification
  );
  const effectiveRecipes: CraftingUtility[] =
    liveRecipes !== null
      ? liveRecipes
      : currentItem.utility.crafting && currentItem.utility.crafting.length > 0
      ? currentItem.utility.crafting
      : [];

  // Estimate Grand Company Expert Delivery seal value for Rare/Dungeon/Tomestone/Crafted gear
  const estimatedGcSeals =
    currentItem.utility.grandCompany?.sealValue ||
    (gearProfile && currentItem.itemLevel >= 50 && !classification.relicInfo
      ? Math.round(280 + currentItem.itemLevel * 2.85)
      : 0);

  return (
    <div
      id="item-utility-modal"
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in app-no-drag"
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
    >
      <div
        className={`relative w-full max-w-3xl rounded-2xl shadow-2xl border overflow-hidden transition-all duration-300 max-h-[92vh] flex flex-col app-no-drag ${
          isDarkMode ? 'bg-[#0B101B]/95 border-cyan-950/80 backdrop-blur-2xl text-slate-100 shadow-[0_0_50px_rgba(0,0,0,0.8)]' : 'bg-white border-slate-200 text-slate-900'
        }`}
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        {/* Modal Header */}
        <div
          className={`flex items-start justify-between p-6 border-b ${
            isDarkMode ? 'border-cyan-950/80 bg-[#07090E]/90' : 'border-slate-100 bg-slate-50'
          }`}
        >
          <div className="flex items-start gap-4">
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <FFXIVItemIcon
                icon={currentItem.icon}
                name={currentItem.name}
                itemId={currentItem.id}
                category={classification.authenticCategory}
                gearSlot={inventorySlot?.armorySlot}
                isHQ={isHQ}
                sizeClassName="w-14 h-14"
              />
              {hasItemLevel && (
                <span
                  className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border whitespace-nowrap ${
                    isDarkMode
                      ? 'bg-indigo-950/70 text-indigo-300 border-indigo-500/40'
                      : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                  }`}
                >
                  ilvl {currentItem.itemLevel}
                </span>
              )}
            </div>

            <div>
              {(() => {
                const subCategoryLabel =
                  classification.sourceBadge === 'Materia' && !isValidMeldableMateria(currentItem.name)
                    ? 'Crafting Material'
                    : classification.sourceBadge;
                const isArrFallbackWithoutPatch =
                  !currentItem.utility?.patchVersion &&
                  Boolean(currentItem.utility?.expansion && currentItem.utility.expansion !== 'A Realm Reborn') &&
                  classification.expansion === 'A Realm Reborn';
                const shortExp = formatShortExpansion(
                  isArrFallbackWithoutPatch
                    ? currentItem.utility.expansion
                    : classification.expansion || currentItem.utility.expansion
                );
                const patchVer = isArrFallbackWithoutPatch
                  ? undefined
                  : classification.patchVersion || currentItem.utility.patchVersion;
                const expSegment = [shortExp, patchVer].filter(Boolean).join(' ');
                const headerMetaParts = [
                  classification.authenticCategory,
                  subCategoryLabel,
                  expSegment,
                ].filter(Boolean);

                const nameLower = (currentItem.name || '').toLowerCase();
                const descLower = (currentItem.description || '').toLowerCase();
                const actionLower = (classification.actionLabel || '').toLowerCase();
                const isCollectable =
                  /\bcollectable\b|\(collectable\)/i.test(currentItem.name || '') ||
                  descLower.includes('collectable') ||
                  actionLower.includes('collectable');
                const isSoulCrystal = nameLower.includes('soul of the');
                const isDesynthable =
                  descLower.includes('desynth') ||
                  actionLower.includes('desynth') ||
                  (classification.authenticCategory === 'Gear & Glamour' &&
                    (currentItem.itemLevel || 0) > 1 &&
                    !isSoulCrystal &&
                    classification.sourceCategory !== 'relic');

                return (
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className={`text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      {headerMetaParts.join(' • ')}
                    </span>

                    {isUniqueItem && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.2 rounded border whitespace-nowrap ${
                          isDarkMode
                            ? 'bg-amber-950/80 text-amber-300 border-amber-500/40'
                            : 'bg-amber-100 text-amber-900 border-amber-300'
                        }`}
                      >
                        Unique
                      </span>
                    )}

                    {!isMarketTradable && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.2 rounded border whitespace-nowrap ${
                          isDarkMode
                            ? 'bg-red-950/80 text-red-300 border-red-500/40'
                            : 'bg-red-100 text-red-900 border-red-300'
                        }`}
                      >
                        Untradable
                      </span>
                    )}

                    {isCollectable && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.2 rounded border whitespace-nowrap ${
                          isDarkMode
                            ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500/40'
                            : 'bg-cyan-100 text-cyan-900 border-cyan-300'
                        }`}
                      >
                        Collectable
                      </span>
                    )}

                    {isDesynthable && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.2 rounded border whitespace-nowrap ${
                          isDarkMode
                            ? 'bg-indigo-950/80 text-indigo-300 border-indigo-500/40'
                            : 'bg-indigo-100 text-indigo-900 border-indigo-300'
                        }`}
                      >
                        Desynthable
                      </span>
                    )}
                  </div>
                );
              })()}

              <h2 className="font-display text-xl font-bold tracking-[0.02em] text-slate-100 flex items-center gap-2">
                <span>{currentItem.name}</span>
                {isHQ && (
                  <span className="text-xs px-1.5 py-0.5 rounded font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    HQ
                  </span>
                )}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors ${
              isDarkMode ? 'hover:bg-[#121927] text-slate-400 hover:text-slate-100' : 'hover:bg-slate-200 text-slate-600'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-Navigation Tabs (shown only when secondary detail tabs exist) */}
        {(() => {
          const hasQuestsTab = Boolean(currentItem.utility.quests && currentItem.utility.quests.length > 0);
          const hasCraftingTab = Boolean(effectiveRecipes && effectiveRecipes.length > 0);
          const hasTradeInsTab = Boolean(currentItem.utility.tradeIns && currentItem.utility.tradeIns.length > 0);
          const hasSecondaryTabs = hasQuestsTab || hasCraftingTab || hasTradeInsTab || isMarketTradable;
          if (!hasSecondaryTabs) return null;

          return (
            <div className={`flex border-b px-6 overflow-x-auto gap-1.5 ${isDarkMode ? 'border-cyan-950/80 bg-[#07090E]/60' : 'border-slate-100 bg-white'}`}>
              <button
                onClick={() => setActiveTab('utility')}
                className={`px-3 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === 'utility'
                    ? isDarkMode ? 'border-cyan-400 text-cyan-300 shadow-[0_2px_10px_rgba(6,182,212,0.3)]' : 'border-amber-600 text-amber-600'
                    : isDarkMode ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-400 hover:text-slate-700'
                }`}
              >
                ⭐ Utility & Verdict
              </button>

              {hasQuestsTab && (
                <button
                  onClick={() => setActiveTab('quests')}
                  className={`px-3 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                    activeTab === 'quests'
                      ? isDarkMode ? 'border-cyan-400 text-cyan-300 shadow-[0_2px_10px_rgba(6,182,212,0.3)]' : 'border-amber-600 text-amber-600'
                      : isDarkMode ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-400 hover:text-slate-700'
                  }`}
                >
                  📜 Quests & Relics ({currentItem.utility.quests!.length})
                </button>
              )}

              {hasCraftingTab && (
                <button
                  onClick={() => setActiveTab('crafting')}
                  className={`px-3 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                    activeTab === 'crafting'
                      ? isDarkMode ? 'border-cyan-400 text-cyan-300 shadow-[0_2px_10px_rgba(6,182,212,0.3)]' : 'border-amber-600 text-amber-600'
                      : isDarkMode ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-400 hover:text-slate-700'
                  }`}
                >
                  🔨 Crafting Recipes ({effectiveRecipes.length})
                </button>
              )}

              {hasTradeInsTab && (
                <button
                  onClick={() => setActiveTab('tradeins')}
                  className={`px-3 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                    activeTab === 'tradeins'
                      ? isDarkMode ? 'border-cyan-400 text-cyan-300 shadow-[0_2px_10px_rgba(6,182,212,0.3)]' : 'border-amber-600 text-amber-600'
                      : isDarkMode ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-400 hover:text-slate-700'
                  }`}
                >
                  🏪 Shops & Trade-ins ({currentItem.utility.tradeIns!.length})
                </button>
              )}

              {isMarketTradable && (
                <button
                  onClick={() => setActiveTab('market')}
                  className={`px-3 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                    activeTab === 'market'
                      ? isDarkMode ? 'border-cyan-400 text-cyan-300 shadow-[0_2px_10px_rgba(6,182,212,0.3)]' : 'border-amber-600 text-amber-600'
                      : isDarkMode ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-400 hover:text-slate-700'
                  }`}
                >
                  💰 Market Board
                </button>
              )}
            </div>
          );
        })()}

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          
          {/* TAB 1: UTILITY & VERDICT */}
          {activeTab === 'utility' && (
            <div className="space-y-5">
              {/* Relic Milestone Completed Alert (Safe to Discard) */}
              {checkItemSafeToDiscard(currentItem.id).isSafe && (
                <div className={`p-4 rounded-xl border flex items-start gap-3 ${
                  isDarkMode
                    ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                }`}>
                  <Shield className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.2 rounded uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                        Milestone Completed
                      </span>
                      <h4 className="font-bold text-xs text-emerald-300">Safe to Discard / Desynthesize</h4>
                    </div>
                    <p className="text-xs mt-1 leading-relaxed opacity-90">
                      {checkItemSafeToDiscard(currentItem.id).reason}
                    </p>
                  </div>
                </div>
              )}

              {/* Relic Weapon Progression Details */}
              {classification.relicInfo && (
                <div className={`p-4 rounded-xl border space-y-3 ${
                  isDarkMode
                    ? 'bg-gradient-to-b from-purple-950/40 to-[#0E1524] border-purple-500/50 text-purple-200 shadow-[0_0_15px_rgba(168,85,247,0.15)]'
                    : 'bg-purple-50 border-purple-200 text-purple-950'
                }`}>
                  <div className="flex items-center justify-between border-b pb-2.5 border-purple-500/30">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-purple-400" />
                      <span className="text-xs font-bold uppercase tracking-wider text-purple-300">
                        {classification.relicInfo.series} Relic Weapon
                      </span>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                      isDarkMode ? 'bg-purple-900/70 text-purple-200 border-purple-400/60' : 'bg-purple-100 text-purple-900 border-purple-300'
                    }`}>
                      {classification.relicInfo.badgeLabel}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs pt-1">
                    <div>
                      <span className="text-[10px] uppercase font-semibold text-purple-400/90 block">Current Stage</span>
                      <p className="font-bold text-slate-100 mt-0.5">
                        Step {classification.relicInfo.step} of {classification.relicInfo.totalSteps}: {classification.relicInfo.stepName}
                      </p>
                      <p className="text-[11px] opacity-80 mt-1">
                        Job: {classification.relicInfo.baseJob} • {classification.relicInfo.expansion} (Patch {classification.relicInfo.patchVersion})
                      </p>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-semibold text-purple-400/90 block">
                        {classification.relicInfo.isComplete ? 'Relic Status' : 'Next Progression Step'}
                      </span>
                      {classification.relicInfo.isComplete ? (
                        <p className="font-semibold text-emerald-400 mt-0.5">
                          Final form perfected! Suitable for Glamour Dresser or equipment vanity.
                        </p>
                      ) : (
                        <div>
                          <p className="font-bold text-slate-100 mt-0.5">
                            {classification.relicInfo.nextStepName || 'Next Upgrade'}
                          </p>
                          {classification.relicInfo.nextMaterials && (
                            <p className="text-[11px] opacity-90 mt-1 text-amber-300">
                              Requires: {classification.relicInfo.nextMaterials}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 1A. VALID MELDABLE MATERIA ENHANCEMENT BANNER (WITH EXACT STAT BONUS) */}
              {materiaProfile && (
                <ItemUsageIndicator
                  itemName={currentItem.name}
                  classification={classification}
                  isDarkMode={isDarkMode}
                  variant="modal"
                />
              )}

              {/* 1B. EQUIPMENT ATTRIBUTES, DEFENSE & MATERIA SOCKETS PANEL */}
              {gearProfile && (
                <div
                  className={`p-4 rounded-xl border space-y-3.5 ${
                    isDarkMode ? 'bg-[#091120] border-indigo-500/40' : 'bg-indigo-50/40 border-indigo-200'
                  }`}
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {/* Header: Slot, Equip Level & Equippable Classes/Jobs */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5 border-slate-200 dark:border-cyan-950/80">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-indigo-400" />
                      <span className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-indigo-300' : 'text-indigo-900'}`}>
                        {gearProfile.slotLabel} · {gearProfile.roleLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <span className={isDarkMode ? 'text-amber-300 font-semibold' : 'text-amber-800 font-semibold'}>
                        {gearProfile.classJobAbbrs}
                      </span>
                      <span className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>·</span>
                      <span className={isDarkMode ? 'text-slate-200 font-bold' : 'text-slate-800 font-bold'}>
                        Lv {gearProfile.equipLevel} (ilvl {gearProfile.itemLevel})
                      </span>
                    </div>
                  </div>

                  {/* Performance Strip: Weapon Damage / Shield Block / Armor Defense / Accessory Materia Sockets */}
                  <div className={gearProfile.isAccessory ? 'font-mono' : 'grid grid-cols-2 sm:grid-cols-3 gap-2.5 font-mono'}>
                    {gearProfile.isWeapon ? (
                      <>
                        <div className={`p-2.5 rounded-lg border ${isDarkMode ? 'bg-[#060A12] border-cyan-950/80' : 'bg-white border-slate-200'}`}>
                          <span className={`text-[10px] font-sans uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            Physical / Magic Damage
                          </span>
                          <div className={`text-base font-bold mt-0.5 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                            {gearProfile.physicalDamage}
                          </div>
                        </div>
                        <div className={`p-2.5 rounded-lg border ${isDarkMode ? 'bg-[#060A12] border-cyan-950/80' : 'bg-white border-slate-200'}`}>
                          <span className={`text-[10px] font-sans uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            Auto-Attack
                          </span>
                          <div className={`text-base font-bold mt-0.5 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                            {gearProfile.autoAttack}
                          </div>
                        </div>
                        <div className={`p-2.5 rounded-lg border ${isDarkMode ? 'bg-[#060A12] border-cyan-950/80' : 'bg-white border-slate-200'}`}>
                          <span className={`text-[10px] font-sans uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            Weapon Delay
                          </span>
                          <div className={`text-base font-bold mt-0.5 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                            {gearProfile.delaySeconds}s
                          </div>
                        </div>
                      </>
                    ) : gearProfile.isShield ? (
                      <>
                        <div className={`p-2.5 rounded-lg border ${isDarkMode ? 'bg-[#060A12] border-cyan-950/80' : 'bg-white border-slate-200'}`}>
                          <span className={`text-[10px] font-sans uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            Block Strength
                          </span>
                          <div className={`text-base font-bold mt-0.5 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                            {gearProfile.blockStrength}
                          </div>
                        </div>
                        <div className={`p-2.5 rounded-lg border ${isDarkMode ? 'bg-[#060A12] border-cyan-950/80' : 'bg-white border-slate-200'}`}>
                          <span className={`text-[10px] font-sans uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            Block Rate
                          </span>
                          <div className={`text-base font-bold mt-0.5 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                            {gearProfile.blockRate}
                          </div>
                        </div>
                        <div className={`p-2.5 rounded-lg border ${isDarkMode ? 'bg-[#060A12] border-cyan-950/80' : 'bg-white border-slate-200'}`}>
                          <span className={`text-[10px] font-sans uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            Def / Magic Def
                          </span>
                          <div className={`text-base font-bold mt-0.5 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                            {gearProfile.defense} / {gearProfile.magicDefense}
                          </div>
                        </div>
                      </>
                    ) : gearProfile.isAccessory ? (
                      <div className={`px-3 py-2.5 rounded-lg border flex items-center justify-between gap-3 ${isDarkMode ? 'bg-[#060A12] border-cyan-950/80' : 'bg-white border-slate-200'}`}>
                        <span className={`text-[10px] font-sans uppercase tracking-wider font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          Materia Sockets
                        </span>
                        <div className="flex items-center gap-2">
                          {gearProfile.materiaSlots > 0 ? (
                            <>
                              <div className="flex items-center gap-1">
                                {Array.from({ length: gearProfile.materiaSlots }).map((_, idx) => (
                                  <span
                                    key={idx}
                                    className="w-3 h-3 rounded-full border border-emerald-400 bg-emerald-500/20 inline-block"
                                  />
                                ))}
                              </div>
                              <span className={`text-xs font-bold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}`}>
                                {gearProfile.materiaSlots} {gearProfile.canPentameld ? '(Pentameld)' : 'Sockets'}
                              </span>
                            </>
                          ) : (
                            <span className="text-xs text-slate-400">0 Sockets</span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className={`p-2.5 rounded-lg border ${isDarkMode ? 'bg-[#060A12] border-cyan-950/80' : 'bg-white border-slate-200'}`}>
                          <span className={`text-[10px] font-sans uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            Defense
                          </span>
                          <div className={`text-base font-bold mt-0.5 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                            {gearProfile.defense}
                          </div>
                        </div>
                        <div className={`p-2.5 rounded-lg border ${isDarkMode ? 'bg-[#060A12] border-cyan-950/80' : 'bg-white border-slate-200'}`}>
                          <span className={`text-[10px] font-sans uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            Magic Defense
                          </span>
                          <div className={`text-base font-bold mt-0.5 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                            {gearProfile.magicDefense}
                          </div>
                        </div>
                        <div className={`p-2.5 rounded-lg border col-span-2 sm:col-span-1 ${isDarkMode ? 'bg-[#060A12] border-cyan-950/80' : 'bg-white border-slate-200'}`}>
                          <span className={`text-[10px] font-sans uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            Materia Sockets
                          </span>
                          <div className="flex items-center gap-1.5 mt-1">
                            {gearProfile.materiaSlots > 0 ? (
                              <>
                                <div className="flex items-center gap-1">
                                  {Array.from({ length: gearProfile.materiaSlots }).map((_, idx) => (
                                    <span
                                      key={idx}
                                      className="w-3 h-3 rounded-full border border-emerald-400 bg-emerald-500/20 inline-block"
                                    />
                                  ))}
                                </div>
                                <span className={`text-xs font-bold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}`}>
                                  {gearProfile.materiaSlots} {gearProfile.canPentameld ? '(Pentameld)' : 'Sockets'}
                                </span>
                              </>
                            ) : (
                              <span className="text-xs text-slate-400">0 Sockets</span>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Primary & Secondary Attribute Bonuses */}
                  {(gearProfile.primaryStats.length > 0 || gearProfile.secondaryStats.length > 0) && (
                    <div className="pt-1">
                      <span className={`text-[10px] font-bold uppercase tracking-wider block mb-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                        Equipment Attribute Bonuses
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono">
                        {[...gearProfile.primaryStats, ...gearProfile.secondaryStats].map((stat) => (
                          <div
                            key={stat.name}
                            className={`px-3 py-2 rounded-lg border flex items-center justify-between gap-2 ${
                              stat.isPrimary
                                ? isDarkMode
                                  ? 'bg-cyan-950/35 border-cyan-500/35 text-cyan-200'
                                  : 'bg-cyan-50 border-cyan-200 text-cyan-900'
                                : isDarkMode
                                ? 'bg-emerald-950/25 border-emerald-500/30 text-emerald-200'
                                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            }`}
                          >
                            <span className="text-xs font-sans font-medium truncate">{stat.name}</span>
                            <span className="text-xs font-bold">+{stat.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 1C. CONSUMABLE MEAL / POTION / MANUAL STAT BONUSES */}
              {consumableProfile && (
                <div
                  className={`p-4 rounded-xl border space-y-2.5 ${
                    isDarkMode ? 'bg-emerald-950/25 border-emerald-500/40' : 'bg-emerald-50/70 border-emerald-200'
                  }`}
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  <div className="flex items-center justify-between border-b pb-2 border-emerald-500/25">
                    <span className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-emerald-300' : 'text-emerald-900'}`}>
                      {consumableProfile.buffType} Effects
                    </span>
                    <span className={`text-xs font-mono font-semibold ${isDarkMode ? 'text-amber-300' : 'text-amber-800'}`}>
                      Duration: {consumableProfile.duration}
                      {consumableProfile.recastTime ? ` · Recast: ${consumableProfile.recastTime}` : ''}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono">
                    {consumableProfile.effects.map((eff, idx) => (
                      <div
                        key={idx}
                        className={`p-2.5 rounded-lg border ${
                          isDarkMode ? 'bg-[#060C14] border-emerald-500/30' : 'bg-white border-emerald-200'
                        }`}
                      >
                        <span className={`text-[10px] font-sans uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          {eff.label}
                        </span>
                        <span className={`text-xs font-bold mt-0.5 block ${isDarkMode ? 'text-emerald-300' : 'text-emerald-800'}`}>
                          {eff.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 2. UNIFIED ORIGIN, RECOMMENDED ACTION & STORAGE CLASSIFICATION */}
              <div className={`p-4 rounded-xl border space-y-3 ${
                isDarkMode ? 'bg-[#0E1524]/85 border-cyan-950/90' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center border-b pb-2.5 border-slate-200 dark:border-cyan-950/80">
                  <div className="flex items-center gap-2">
                    <Compass className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                      Origin, Usage & Storage Guidance
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  {/* Where it came from */}
                  <div className="space-y-1">
                    <div className={`text-[11px] font-semibold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      Acquisition Source
                    </div>
                    <p className={`text-xs font-semibold leading-relaxed ${isDarkMode ? 'text-slate-100' : 'text-slate-800'}`}>
                      {classification.sourceOrigin}
                    </p>
                    {synthesizedCrafting.craftingDiscipline && synthesizedCrafting.craftingDiscipline !== 'General Utility / Non-Crafted' && (
                      <p className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                        Discipline: {synthesizedCrafting.craftingDiscipline}
                      </p>
                    )}
                  </div>

                  {/* Consolidated Recommended Action */}
                  <div className="space-y-1">
                    <div className={`text-[11px] font-semibold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      Recommended Action
                    </div>
                    <p className={`text-xs font-bold leading-snug ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                      {classification.actionLabel}
                    </p>
                  </div>
                </div>

                {/* Concise Storage Rules */}
                <div className={`pt-2.5 mt-2 border-t text-xs flex items-center gap-2 ${
                  isDarkMode ? 'border-cyan-950/60 text-slate-300' : 'border-slate-200 text-slate-700'
                }`}>
                  <Layers className="w-4 h-4 text-rose-400 flex-shrink-0" />
                  <div>
                    <span className="font-bold text-rose-400">Storage Rules: </span>
                    {classification.isArmoireEligible ? (
                      <span><strong>Armoire Eligible</strong> · <strong>Glamour Dresser Eligible</strong></span>
                    ) : classification.isGlamourEligible ? (
                      <span><strong>Glamour Dresser Eligible</strong> · <span className="opacity-80">Not Armoire Eligible</span></span>
                    ) : currentItem.name.toLowerCase().includes('dye') ? (
                      <span><strong>Consumable Pigment</strong> · <span className="opacity-80">Standard Bags / Retainer</span></span>
                    ) : classification.authenticCategory === 'Music & Orchestrion' ? (
                      <span><strong>Orchestrion Roll</strong> · <span className="opacity-80">Register in Orchestrion List</span></span>
                    ) : classification.authenticCategory === 'Housing & Furnishing' ? (
                      <span><strong>Estate Furnishing</strong> · <span className="opacity-80">Housing Storeroom Eligible</span></span>
                    ) : (
                      <span><strong>Standard Inventory Stack</strong> · <span className="opacity-80">Max {effectiveStackSize} per slot</span></span>
                    )}
                  </div>
                </div>
              </div>

              {/* 3. COMPACT 3-COLUMN SUMMARY STRIP: CURRENT STOCK · MARKET VALUE · GC / DESYNTH */}
              <div
                className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {/* Col 1: Compact Stock & Location */}
                <div
                  className={`p-3 rounded-xl border flex flex-col justify-between ${
                    isDarkMode ? 'bg-[#111726] border-cyan-950/80' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <span className={`text-[10px] font-sans font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    Current Stock
                  </span>
                  <div className="flex items-baseline justify-between mt-1.5">
                    <span className={`text-xs font-sans font-semibold truncate ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                      {STORAGE_LOCATIONS.find((l) => l.id === location)?.label || 'Inventory'}
                      {typeof inventorySlot?.slotIndex === 'number' ? ` (#${inventorySlot.slotIndex + 1})` : ''}
                    </span>
                    <span className={`text-base font-bold ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                      {effectiveQuantity}
                      {effectiveStackSize > 1 ? (
                        <span className={`text-[11px] font-normal ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                          /{effectiveStackSize}
                        </span>
                      ) : (
                        <span className={`text-[11px] font-sans font-normal ml-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          held
                        </span>
                      )}
                    </span>
                  </div>
                </div>

                {/* Col 2: Market Board & NPC Value */}
                <div
                  className={`p-3 rounded-xl border flex flex-col justify-between ${
                    isDarkMode ? 'bg-[#111726] border-cyan-950/80' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10px] font-sans font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      Valuation ({currentWorld})
                    </span>
                    {isMarketTradable && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('market')}
                        className={`text-[10px] font-sans font-semibold hover:underline ${
                          isDarkMode ? 'text-cyan-400 hover:text-cyan-300' : 'text-sky-600 hover:text-sky-700'
                        }`}
                      >
                        Market &rarr;
                      </button>
                    )}
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className={`text-sm font-bold ${isMarketTradable ? (isDarkMode ? 'text-emerald-300' : 'text-emerald-700') : (isDarkMode ? 'text-rose-300' : 'text-rose-700')}`}>
                      {!isMarketTradable
                        ? 'Untradable'
                        : marketData?.minPrice > 0
                        ? `~${(marketData.minPrice * effectiveQuantity).toLocaleString()} Gil`
                        : currentItem.utility?.marketBoard?.isLiveUniversalis &&
                          (currentItem.utility?.marketBoard?.marketEstimateGil || 0) > 0
                        ? `~${((currentItem.utility.marketBoard.marketEstimateGil || 0) * effectiveQuantity).toLocaleString()} Gil`
                        : isMarketLoading
                        ? 'Checking live listings...'
                        : 'No active listings'}
                    </span>
                    <span className={`text-[10px] font-sans ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      {effectiveVendorSellPrice > 0
                        ? `NPC: ${effectiveVendorSellPrice.toLocaleString()}g`
                        : 'NPC: Unsellable'}
                    </span>
                  </div>
                </div>

                {/* Col 3: Grand Company Seals / Desynthesis */}
                <div
                  className={`p-3 rounded-xl border flex flex-col justify-between ${
                    isDarkMode ? 'bg-[#111726] border-cyan-950/80' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <span className={`text-[10px] font-sans font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    {estimatedGcSeals > 0 ? 'GC Expert Delivery' : 'Desynthesis / Salvage'}
                  </span>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    {estimatedGcSeals > 0 ? (
                      <>
                        <span className={`text-sm font-bold ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                          {estimatedGcSeals.toLocaleString()} Seals
                        </span>
                        <span className={`text-[10px] font-sans truncate max-w-[110px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          {synthesizedCrafting.desynthInfo ? synthesizedCrafting.desynthInfo.split(' ')[0] + ' Desynth' : 'GC Turn-in'}
                        </span>
                      </>
                    ) : (
                      <span className={`text-xs font-sans font-medium truncate ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                        {synthesizedCrafting.desynthInfo || (isMarketTradable ? 'Market Board / Retainer' : 'Keep for Duty / Quest')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: QUESTS & RELICS */}
          {activeTab === 'quests' && currentItem.utility.quests && (
            <div className="space-y-3">
              <h4 className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                Quests & Relic Steps Requiring this Item
              </h4>
              <div className="space-y-2.5">
                {currentItem.utility.quests.map((q, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 ${
                      isDarkMode ? 'bg-[#161620] border-[#272734]' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                          {q.type}
                        </span>
                        <h5 className="font-bold text-sm">{q.questName}</h5>
                      </div>

                      {q.npc && (
                        <div className={`flex items-center gap-1.5 text-xs ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                          <MapPin className="w-3.5 h-3.5 text-[#E5C358] flex-shrink-0" />
                          <span>
                            {q.npc} — {q.location}
                          </span>
                        </div>
                      )}

                      {q.notes && <p className={`text-xs mt-1 italic ${isDarkMode ? 'text-[#E0E0E6]/80' : 'text-slate-600'}`}>{q.notes}</p>}
                    </div>

                    {q.countNeeded && (
                      <div className="text-right flex-shrink-0">
                        <span className={`text-xs block ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>Requires:</span>
                        <span className={`font-mono font-bold text-sm ${isDarkMode ? 'text-[#E5C358]' : 'text-amber-600'}`}>
                          {q.countNeeded} pcs
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: CRAFTING RECIPES (Strictly real XIVAPI Recipe records) */}
          {activeTab === 'crafting' && effectiveRecipes.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                  Crafting Recipes ({effectiveRecipes.length})
                </h4>
                <span className={`text-[10px] font-mono ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  Verified XIVAPI Recipe Table
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {effectiveRecipes.map((c, idx) => (
                  <div
                    key={c.recipeId || `${c.job}-${c.resultItemName}-${idx}`}
                    className={`p-3.5 rounded-xl border space-y-2.5 ${
                      isDarkMode ? 'bg-[#161620] border-[#272734]' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded font-mono ${
                        isDarkMode ? 'bg-[#C9A227]/20 text-[#E5C358]' : 'bg-amber-500/20 text-amber-700'
                      }`}>
                        {c.job} Lv {c.level}{c.stars ? ` ${'★'.repeat(c.stars)}` : ''}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {c.role && (
                          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                            c.role === 'result'
                              ? isDarkMode
                                ? 'bg-cyan-950/60 text-cyan-300 border-cyan-500/35'
                                : 'bg-cyan-50 text-cyan-700 border-cyan-200'
                              : isDarkMode
                              ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/35'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}>
                            {c.role === 'result' ? 'Crafts Item' : 'Uses Material'}
                          </span>
                        )}
                        {c.isMasterRecipe && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                            {c.masterRecipeBook || 'Master Recipe'}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                      <h5 className={`font-bold text-sm leading-snug ${isDarkMode ? 'text-[#E0E0E6]' : 'text-sky-700'}`}>
                        {c.resultItemName || c.recipeName}
                      </h5>
                      {(c.amountResult || 1) > 1 && (
                        <span className={`text-xs font-mono font-bold shrink-0 ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                          ×{c.amountResult} yield
                        </span>
                      )}
                    </div>

                    {Array.isArray(c.ingredients) && c.ingredients.length > 0 ? (
                      <div className={`pt-2 border-t space-y-1 ${isDarkMode ? 'border-[#272734]' : 'border-slate-200'}`}>
                        <span className={`text-[10px] font-semibold uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          Required Ingredients
                        </span>
                        <div className="space-y-1">
                          {c.ingredients.map((ing) => {
                            const isSelf = ing.itemId === currentItem.id;
                            return (
                              <div
                                key={`${ing.itemId}-${ing.name}`}
                                className={`flex items-center justify-between gap-2 text-xs ${
                                  isSelf
                                    ? isDarkMode
                                      ? 'text-amber-300 font-semibold'
                                      : 'text-amber-700 font-semibold'
                                    : isDarkMode
                                    ? 'text-slate-300'
                                    : 'text-slate-700'
                                }`}
                              >
                                <span className="truncate">{ing.name}</span>
                                <span className="font-mono font-bold tabular-nums shrink-0">
                                  {ing.quantity}×
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className={`text-xs flex justify-between pt-1 border-t ${isDarkMode ? 'border-[#272734] text-[#9494A6]' : 'border-slate-200 text-slate-500'}`}>
                        <span>{c.role === 'result' ? 'Yield per synth:' : 'Uses per synth:'}</span>
                        <span className={`font-bold font-mono ${isDarkMode ? 'text-[#E5C358]' : 'text-slate-700'}`}>{c.countNeeded}×</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: SHOPS & TRADE-INS */}
          {activeTab === 'tradeins' && currentItem.utility.tradeIns && (
            <div className="space-y-3">
              <h4 className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                Vendor Exchanges & Token Shops
              </h4>
              <div className="space-y-2.5">
                {currentItem.utility.tradeIns.map((t, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-xl border flex items-center justify-between gap-4 ${
                      isDarkMode ? 'bg-[#161620] border-[#272734]' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          isDarkMode ? 'bg-[#C9A227]/20 text-[#E5C358]' : 'bg-sky-500/20 text-sky-700'
                        }`}>
                          {t.category}
                        </span>
                        <h5 className={`font-bold text-sm ${isDarkMode ? 'text-[#E0E0E6]' : 'text-slate-800'}`}>{t.rewardItem}</h5>
                      </div>
                      <div className={`flex items-center gap-1.5 text-xs ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                        <Store className="w-3.5 h-3.5 text-[#E5C358]" />
                        <span>
                          {t.npc} ({t.shopName}) — {t.location}
                        </span>
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <span className={`text-[11px] block ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>Cost:</span>
                      <span className={`font-mono font-bold text-sm ${isDarkMode ? 'text-[#E5C358]' : 'text-amber-600'}`}>
                        {t.costsCount}x Totems / Tokens
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: MARKET BOARD / UNIVERSALIS */}
          {activeTab === 'market' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                    Live Market Board Price
                  </h4>
                  <p className={`text-xs ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>Server: <strong className={isDarkMode ? 'text-[#E5C358]' : 'text-sky-600'}>{currentWorld}</strong></p>
                </div>
                {isMarketLoading && (
                  <span className={`text-xs flex items-center gap-1 animate-pulse ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                    <Clock className="w-3.5 h-3.5" /> Checking Universalis API...
                  </span>
                )}
              </div>

              {!isMarketTradable ? (
                <div className={`p-6 rounded-xl border text-center ${isDarkMode ? 'bg-[#161620] border-[#272734]' : 'bg-slate-50 border-slate-200'}`}>
                  <AlertCircle className="w-8 h-8 text-[#E5C358] mx-auto mb-2 opacity-80" />
                  <h4 className="font-bold text-sm">Market Prohibited (Untradable)</h4>
                  <p className={`text-xs max-w-md mx-auto mt-1 ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                    This item is bound to your character and cannot be sold on the Market Board. Use it for Relic progression, quests, Glamour Dresser, or Grand Company turn-ins.
                  </p>
                </div>
              ) : isMarketLoading && !marketData ? (
                <div className={`p-6 rounded-xl border text-center text-xs ${isDarkMode ? 'bg-[#161620] border-[#272734] text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                  Fetching live Market Board listings for {currentWorld} from Universalis...
                </div>
              ) : marketData?.error ? (
                <div className={`p-6 rounded-xl border text-center ${isDarkMode ? 'bg-[#161620] border-[#272734]' : 'bg-slate-50 border-slate-200'}`}>
                  <AlertCircle className="w-7 h-7 text-amber-400 mx-auto mb-2 opacity-80" />
                  <h4 className="font-bold text-sm">Live Market Data Unavailable</h4>
                  <p className={`text-xs max-w-md mx-auto mt-1 ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-500'}`}>
                    {marketData.error}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {(() => {
                    const listings: any[] = Array.isArray(marketData?.listings) ? marketData.listings : [];
                    const minPrice = Number(marketData?.minPrice) || (listings[0]?.pricePerUnit ?? 0);
                    const avgPrice = Number(marketData?.currentAveragePrice) || 0;
                    const unitsForSale =
                      typeof marketData?.unitsForSale === 'number'
                        ? marketData.unitsForSale
                        : listings.reduce((sum, l) => sum + (Number(l.quantity) || 0), 0);

                    return (
                      <>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          <div className={`p-3 rounded-xl border ${isDarkMode ? 'bg-[#161620] border-[#272734]' : 'bg-slate-50 border-slate-200'}`}>
                            <span className={`text-xs block ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>Lowest Price</span>
                            <div className="text-lg font-bold text-emerald-400 font-mono mt-0.5">
                              {minPrice > 0 ? (
                                <>
                                  {minPrice.toLocaleString()} <span className="text-xs">Gil</span>
                                </>
                              ) : (
                                <span className="text-sm text-slate-400">No Listings</span>
                              )}
                            </div>
                          </div>

                          <div className={`p-3 rounded-xl border ${isDarkMode ? 'bg-[#161620] border-[#272734]' : 'bg-slate-50 border-slate-200'}`}>
                            <span className={`text-xs block ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>Average Sale Price</span>
                            <div className={`text-lg font-bold font-mono mt-0.5 ${isDarkMode ? 'text-[#E5C358]' : 'text-sky-600'}`}>
                              {avgPrice > 0 ? (
                                <>
                                  {Math.round(avgPrice).toLocaleString()} <span className="text-xs">Gil</span>
                                </>
                              ) : (
                                <span className="text-sm text-slate-400">—</span>
                              )}
                            </div>
                          </div>

                          <div className={`p-3 rounded-xl border col-span-2 sm:col-span-1 ${isDarkMode ? 'bg-[#161620] border-[#272734]' : 'bg-slate-50 border-slate-200'}`}>
                            <span className={`text-xs block ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>Units on Market</span>
                            <div className="text-lg font-bold text-amber-400 font-mono mt-0.5">
                              {unitsForSale.toLocaleString()} <span className="text-xs">items</span>
                            </div>
                          </div>
                        </div>

                        {listings.length > 0 ? (
                          <div className="space-y-2">
                            <h5 className={`text-xs font-semibold ${isDarkMode ? 'text-[#E0E0E6]' : 'text-slate-700'}`}>Active Retainer Listings:</h5>
                            <div className="space-y-1.5">
                              {listings.map((l: any, i: number) => (
                                <div
                                  key={i}
                                  className={`p-2.5 rounded-lg border flex items-center justify-between text-xs ${
                                    isDarkMode ? 'bg-[#161620] border-[#272734]' : 'bg-slate-50 border-slate-200'
                                  }`}
                                >
                                  <div className="flex items-center gap-2">
                                    {l.hq && <span className="px-1.5 py-0.2 rounded bg-[#C9A227]/20 text-[#E5C358] font-bold text-[10px]">HQ</span>}
                                    <span className={`font-mono font-bold ${isDarkMode ? 'text-[#E0E0E6]' : 'text-slate-700'}`}>{l.pricePerUnit?.toLocaleString()} Gil</span>
                                    <span className={isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}>× {l.quantity}</span>
                                  </div>
                                  <div className={isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}>
                                    Retainer: <span className={isDarkMode ? 'text-[#E0E0E6]' : 'text-slate-700'}>{l.retainerName || 'Unnamed Retainer'}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className={`p-4 rounded-xl border text-center text-xs ${isDarkMode ? 'bg-[#161620] border-[#272734] text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                            No active Market Board listings currently found on {currentWorld}.
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
