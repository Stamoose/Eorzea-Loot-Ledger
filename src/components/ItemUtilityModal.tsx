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
  Tag,
  Pin,
  TrendingUp,
  Store,
  Compass,
  AlertCircle,
  Clock,
  Shield,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { FFXIVItem, InventorySlot, StorageLocation, VerdictType } from '../types/ffxiv';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { checkItemSafeToDiscard } from '../utils/relicProgressManager';
import { classifyFFXIVItem } from '../utils/itemClassificationHelper';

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

export const ItemUtilityModal: React.FC<ItemUtilityModalProps> = ({
  isOpen,
  onClose,
  item,
  inventorySlot,
  onUpdateInventorySlot,
  currentWorld,
  isDarkMode,
}) => {
  const [activeTab, setActiveTab] = useState<'utility' | 'quests' | 'crafting' | 'tradeins' | 'market' | 'inventory'>('utility');
  
  // Real-time resolved item state (e.g. replaces placeholder Item #14436 with real FFXIV name)
  const [displayItem, setDisplayItem] = useState<FFXIVItem | null>(item);

  // Local state for slot editing
  const [quantity, setQuantity] = useState<number>(inventorySlot?.quantity || 1);
  const [isHQ, setIsHQ] = useState<boolean>(inventorySlot?.isHQ || false);
  const [location, setLocation] = useState<StorageLocation>(inventorySlot?.location || 'inventory_1');
  const [targetGoal, setTargetGoal] = useState<number>(inventorySlot?.targetGoalQuantity || 0);
  const [purposeNote, setPurposeNote] = useState<string>(inventorySlot?.purposeNote || '');
  const [isPinned, setIsPinned] = useState<boolean>(inventorySlot?.isPinned || false);

  // Market board live data state
  const [marketData, setMarketData] = useState<any>(null);
  const [isMarketLoading, setIsMarketLoading] = useState(false);

  useEffect(() => {
    setDisplayItem(item);
  }, [item]);

  // If item is showing placeholder name (e.g. Item #14436), resolve immediately via server API proxy
  useEffect(() => {
    let isMounted = true;
    if (isOpen && item && item.id && (!item.name || item.name.startsWith('Item #'))) {
      fetch(`/api/item/${item.id}`)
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
    }

    return () => {
      isMounted = false;
    };
  }, [isOpen, item?.id, item?.name, inventorySlot?.id]);

  useEffect(() => {
    if (inventorySlot) {
      setQuantity(inventorySlot.quantity);
      setIsHQ(inventorySlot.isHQ);
      setLocation(inventorySlot.location);
      setTargetGoal(inventorySlot.targetGoalQuantity || 0);
      setPurposeNote(inventorySlot.purposeNote || '');
      setIsPinned(inventorySlot.isPinned || false);
    } else {
      setQuantity(1);
      setIsHQ(false);
      setLocation('inventory_1');
      setTargetGoal(0);
      setPurposeNote('');
      setIsPinned(false);
    }
  }, [inventorySlot, item]);

  // Fetch live market data when market tab or modal opens
  useEffect(() => {
    let isMounted = true;
    const activeItem = displayItem || item;
    if (activeItem && isOpen) {
      setIsMarketLoading(true);
      fetch(`/api/market/price?itemId=${activeItem.id}&world=${encodeURIComponent(currentWorld)}`)
        .then((res) => {
          if (!res.ok) throw new Error(`Market fetch failed: ${res.status}`);
          return res.json();
        })
        .then((data) => {
          if (isMounted) setMarketData(data);
        })
        .catch((err) => {
          console.warn('Market fetch error:', err);
        })
        .finally(() => {
          if (isMounted) setIsMarketLoading(false);
        });
    }

    return () => {
      isMounted = false;
    };
  }, [displayItem?.id, item?.id, isOpen, currentWorld]);

  if (!isOpen || (!item && !displayItem)) return null;

  const currentItem = displayItem || item!;

  const handleUpdateSlotField = (updates: Partial<InventorySlot>) => {
    if (inventorySlot && onUpdateInventorySlot) {
      const updated: InventorySlot = {
        ...inventorySlot,
        item: currentItem,
        quantity: inventorySlot.quantity,
        isHQ: updates.isHQ !== undefined ? updates.isHQ : isHQ,
        location: updates.location !== undefined ? updates.location : location,
        targetGoalQuantity:
          updates.targetGoalQuantity !== undefined
            ? updates.targetGoalQuantity > 0
              ? updates.targetGoalQuantity
              : undefined
            : targetGoal > 0
            ? targetGoal
            : undefined,
        purposeNote: updates.purposeNote !== undefined ? updates.purposeNote : purposeNote,
        isPinned: updates.isPinned !== undefined ? updates.isPinned : isPinned,
        lastUpdated: new Date().toISOString(),
      };
      onUpdateInventorySlot(updated);
    }
  };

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
  const goalProgress = targetGoal > 0 ? Math.min(100, Math.round((quantity / targetGoal) * 100)) : 0;

  const classification = classifyFFXIVItem(
    currentItem.name,
    currentItem.category,
    currentItem.itemLevel,
    currentItem.equipLevel,
    currentItem.utility?.marketBoard?.isTradable,
    isHQ,
    isDarkMode
  );

  return (
    <div
      id="item-utility-modal"
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in app-no-drag"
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
            <FFXIVItemIcon
              icon={currentItem.icon}
              name={currentItem.name}
              itemId={currentItem.id}
              category={classification.authenticCategory}
              isHQ={isHQ}
              sizeClassName="w-14 h-14"
            />

            <div>
              <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                {/* Authentic Category */}
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                    isDarkMode ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500/40' : 'bg-slate-100 text-slate-700 border-slate-300'
                  }`}
                >
                  {classification.authenticCategory}
                </span>

                {/* Source / Origin Badge */}
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${classification.badgeClass}`}
                >
                  {classification.sourceBadge}
                </span>

                {/* Item Level for Equippable Gear */}
                {Boolean(classification.authenticCategory === 'Gear & Glamour' || ((currentItem.equipLevel ?? 0) > 0)) && (
                  <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                    isDarkMode ? 'bg-indigo-950/70 text-indigo-300 border-indigo-500/40' : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                  }`}>
                    iLv {currentItem.itemLevel}
                  </span>
                )}

                {/* Authentic FFXIV Unique / Untradable flags */}
                {classification.isUnique && (
                  <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${
                    isDarkMode ? 'bg-amber-950/80 text-amber-300 border-amber-500/40' : 'bg-amber-100 text-amber-900 border-amber-300'
                  }`}>
                    Unique
                  </span>
                )}
                {classification.isUntradable ? (
                  <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${
                    isDarkMode ? 'bg-red-950/80 text-red-300 border-red-500/40' : 'bg-red-100 text-red-900 border-red-300'
                  }`}>
                    Untradable
                  </span>
                ) : (
                  <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${
                    isDarkMode ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40' : 'bg-emerald-100 text-emerald-900 border-emerald-300'
                  }`}>
                    Marketable
                  </span>
                )}

                {/* Armoire / Glamour Dresser Storable Indicators */}
                {classification.isArmoireEligible ? (
                  <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border ${
                    isDarkMode ? 'bg-pink-950/80 text-pink-300 border-pink-500/40' : 'bg-pink-100 text-pink-900 border-pink-300'
                  }`}>
                    Armoire Storable
                  </span>
                ) : classification.isGlamourEligible ? (
                  <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border ${
                    isDarkMode ? 'bg-rose-950/80 text-rose-300 border-rose-500/40' : 'bg-rose-100 text-rose-900 border-rose-300'
                  }`}>
                    Glamour Dresser
                  </span>
                ) : currentItem.name.toLowerCase().includes('dye') ? (
                  <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border ${
                    isDarkMode ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-200 text-slate-700 border-slate-300'
                  }`}>
                    Dye (Not Storable in Dresser)
                  </span>
                ) : null}

                {/* Relic badge if weapon */}
                {classification.relicInfo && (
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                    isDarkMode ? 'bg-purple-950/80 text-purple-300 border-purple-500/50 shadow-[0_0_8px_rgba(168,85,247,0.3)]' : 'bg-purple-100 text-purple-900 border-purple-300'
                  }`}>
                    {classification.relicInfo.badgeLabel}
                  </span>
                )}

                {/* Patch & Expansion version */}
                {(classification.expansion || currentItem.utility.expansion) && (
                  <span className={`text-[10px] px-2 py-0.5 rounded-full border ${
                    isDarkMode ? 'bg-cyan-950/60 text-cyan-300 border-cyan-500/30' : 'bg-sky-500/10 text-sky-600 border-sky-500/20'
                  }`}>
                    {classification.expansion || currentItem.utility.expansion} {(classification.patchVersion || currentItem.utility.patchVersion) && `• ${classification.patchVersion || currentItem.utility.patchVersion}`}
                  </span>
                )}
              </div>

              <h2 className="text-xl font-bold tracking-tight text-slate-100 flex items-center gap-2">
                <span>{currentItem.name}</span>
                {isHQ && (
                  <span className="text-xs px-1.5 py-0.5 rounded font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    HQ
                  </span>
                )}
              </h2>
              <p className={`text-xs mt-1 leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                {classification.enhancedDescription || currentItem.description}
              </p>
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

        {/* Sub-Navigation Tabs */}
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

          {currentItem.utility.quests && currentItem.utility.quests.length > 0 && (
            <button
              onClick={() => setActiveTab('quests')}
              className={`px-3 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                activeTab === 'quests'
                  ? isDarkMode ? 'border-cyan-400 text-cyan-300 shadow-[0_2px_10px_rgba(6,182,212,0.3)]' : 'border-amber-600 text-amber-600'
                  : isDarkMode ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-400 hover:text-slate-700'
              }`}
            >
              📜 Quests & Relics ({currentItem.utility.quests.length})
            </button>
          )}

          {currentItem.utility.crafting && currentItem.utility.crafting.length > 0 && (
            <button
              onClick={() => setActiveTab('crafting')}
              className={`px-3 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                activeTab === 'crafting'
                  ? isDarkMode ? 'border-cyan-400 text-cyan-300 shadow-[0_2px_10px_rgba(6,182,212,0.3)]' : 'border-amber-600 text-amber-600'
                  : isDarkMode ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-400 hover:text-slate-700'
              }`}
            >
              🔨 Crafting Recipes ({currentItem.utility.crafting.length})
            </button>
          )}

          {currentItem.utility.tradeIns && currentItem.utility.tradeIns.length > 0 && (
            <button
              onClick={() => setActiveTab('tradeins')}
              className={`px-3 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                activeTab === 'tradeins'
                  ? isDarkMode ? 'border-cyan-400 text-cyan-300 shadow-[0_2px_10px_rgba(6,182,212,0.3)]' : 'border-amber-600 text-amber-600'
                  : isDarkMode ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-400 hover:text-slate-700'
              }`}
            >
              🏪 Shops & Trade-ins ({currentItem.utility.tradeIns.length})
            </button>
          )}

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

          {inventorySlot && (
            <button
              onClick={() => setActiveTab('inventory')}
              className={`px-3 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                activeTab === 'inventory'
                  ? isDarkMode ? 'border-cyan-400 text-cyan-300 shadow-[0_2px_10px_rgba(6,182,212,0.3)]' : 'border-amber-600 text-amber-600'
                  : isDarkMode ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-400 hover:text-slate-700'
              }`}
            >
              🎒 Track & Goals
            </button>
          )}
        </div>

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

              {/* Authentic Source, Origin & Action Matrix */}
              <div className={`p-4 rounded-xl border space-y-3 ${
                isDarkMode ? 'bg-[#0E1524]/80 border-cyan-950/90' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center justify-between border-b pb-2.5 border-slate-200 dark:border-cyan-950/80">
                  <div className="flex items-center gap-2">
                    <Compass className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                      Item Origin & Acquisition
                    </span>
                  </div>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${classification.badgeClass}`}>
                    {classification.sourceBadge}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
                  {/* Where it came from */}
                  <div className="space-y-1">
                    <div className={`text-[11px] font-semibold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      Source / Origin
                    </div>
                    <p className={`text-xs font-medium leading-relaxed ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                      {classification.sourceOrigin}
                    </p>
                  </div>

                  {/* What to do with it */}
                  <div className="space-y-1">
                    <div className={`text-[11px] font-semibold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      Recommended Action
                    </div>
                    <p className="text-xs font-medium leading-relaxed text-amber-300 dark:text-amber-200">
                      <strong>{classification.actionLabel}</strong> — {classification.actionDetail}
                    </p>
                  </div>
                </div>

                {/* Glamour Dresser / Armoire Storage Guidance */}
                <div className={`pt-2.5 mt-2 border-t text-xs flex items-start gap-2 ${
                  isDarkMode ? 'border-cyan-950/60 text-slate-300' : 'border-slate-200 text-slate-700'
                }`}>
                  <Layers className="w-4 h-4 text-rose-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-bold text-rose-400">Storage Classification: </span>
                    {classification.isArmoireEligible ? (
                      <span><strong>Armoire Storable</strong> (Job AF1 / Seasonal / Promotional). Free storage with 0 Prisms and unlimited capacity. Can also be placed in Glamour Dresser.</span>
                    ) : classification.isGlamourEligible ? (
                      <span><strong>Glamour Dresser Only</strong> (Dungeon / Raid / Crafted / Poetics equipment). Requires 1 Glamour Prism and uses 1 of 800 slots. <em>Cannot be placed in the Armoire.</em></span>
                    ) : currentItem.name.toLowerCase().includes('dye') ? (
                      <span><strong>Consumable Dye</strong>. Cannot be stored in Glamour Dresser or Armoire. Store in standard bags, Chocobo Saddlebag, or Retainers and apply directly via the Dye action.</span>
                    ) : classification.authenticCategory === 'Housing & Furnishing' ? (
                      <span><strong>Housing & Furnishing</strong>. Can be placed inside private estate, apartment, or FC chamber. Cannot be stored in Glamour Dresser or Armoire.</span>
                    ) : (
                      <span><strong>Standard Inventory Asset</strong> ({classification.authenticCategory}). Not eligible for Glamour Dresser or Armoire.</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Verdict Highlight Card */}
              <div className={`p-4 rounded-xl border ${verdictStyle.bg} transition-all`}>
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-black/20 mt-0.5">{verdictStyle.icon}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded border uppercase ${verdictStyle.badgeBg}`}>
                        Recommendation
                      </span>
                      <h3 className="font-bold text-sm">{currentItem.utility.verdictLabel}</h3>
                    </div>
                    <p className="text-xs mt-1.5 leading-relaxed opacity-90">{currentItem.utility.verdictReason}</p>
                  </div>
                </div>
              </div>

              {/* Quick Utility Summary Matrix */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Grand Company Seals */}
                {currentItem.utility.grandCompany && (
                  <div
                    className={`p-3.5 rounded-xl border ${
                      isDarkMode ? 'bg-[#161620] border-[#272734]' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs mb-1">
                      <Shield className="w-4 h-4" />
                      <span>Grand Company Expert Delivery</span>
                    </div>
                    <div className="text-lg font-bold">
                      {currentItem.utility.grandCompany.sealValue?.toLocaleString()} <span className={`text-xs font-normal ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>Seals</span>
                    </div>
                    {currentItem.utility.grandCompany.expValue && (
                      <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                        +{currentItem.utility.grandCompany.expValue.toLocaleString()} Exp reward
                      </p>
                    )}
                  </div>
                )}

                {/* Market Board Estimate */}
                <div
                  className={`p-3.5 rounded-xl border ${
                    isDarkMode ? 'bg-[#161620] border-[#272734]' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className={`flex items-center gap-2 font-semibold text-xs mb-1 ${isDarkMode ? 'text-[#E5C358]' : 'text-amber-600'}`}>
                    <Coins className="w-4 h-4" />
                    <span>Market Board Value ({currentWorld})</span>
                  </div>
                  <div className="text-lg font-bold">
                    {currentItem.utility.marketBoard.isTradable ? (
                      <>
                        ~{(currentItem.utility.marketBoard.marketEstimateGil || 15000).toLocaleString()}{' '}
                        <span className={`text-xs font-normal ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>Gil</span>
                      </>
                    ) : (
                      <span className={`text-xs font-normal ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>Untradable (Personal Bound)</span>
                    )}
                  </div>
                  {currentItem.utility.marketBoard.vendorSellPrice && currentItem.utility.marketBoard.vendorSellPrice > 0 ? (
                    <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                      NPC Sell: {currentItem.utility.marketBoard.vendorSellPrice.toLocaleString()} Gil
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Current Tracked Quantity & Goals in this modal */}
              <div
                className={`p-4 rounded-xl border ${
                  isDarkMode ? 'bg-[#161620] border-[#272734]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <span className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>Your Current Stock</span>
                    <div className="text-sm font-semibold mt-0.5">
                      {STORAGE_LOCATIONS.find((l) => l.id === location)?.label || 'Bags'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`text-2xl font-bold font-mono ${isDarkMode ? 'text-[#E5C358]' : 'text-sky-600'}`}>
                      {quantity} <span className={`text-xs ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>/ {currentItem.stackSize} max</span>
                    </div>
                  </div>
                </div>

                {targetGoal > 0 && (
                  <div className={`space-y-1.5 pt-2 border-t ${isDarkMode ? 'border-[#272732]' : 'border-slate-200'}`}>
                    <div className="flex justify-between text-xs font-medium">
                      <span>Goal Progress ({quantity} / {targetGoal})</span>
                      <span className={goalProgress >= 100 ? 'text-emerald-400' : 'text-amber-400'}>{goalProgress}%</span>
                    </div>
                    <div className={`w-full h-2 rounded-full overflow-hidden ${isDarkMode ? 'bg-[#1C1C28]' : 'bg-slate-200'}`}>
                      <div
                        className={`h-full transition-all duration-300 ${
                          goalProgress >= 100 ? 'bg-emerald-500' : 'bg-gradient-to-r from-[#C9A227] to-[#E5C358]'
                        }`}
                        style={{ width: `${goalProgress}%` }}
                      />
                    </div>
                  </div>
                )}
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

          {/* TAB 3: CRAFTING RECIPES */}
          {activeTab === 'crafting' && currentItem.utility.crafting && (
            <div className="space-y-3">
              <h4 className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                Crafting Recipes that use this material
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentItem.utility.crafting.map((c, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-xl border ${
                      isDarkMode ? 'bg-[#161620] border-[#272734]' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded font-mono ${
                        isDarkMode ? 'bg-[#C9A227]/20 text-[#E5C358]' : 'bg-amber-500/20 text-amber-700'
                      }`}>
                        {c.job} Lv{c.level} {c.stars ? `★`.repeat(c.stars) : ''}
                      </span>
                      {c.isMasterRecipe && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300">
                          Master Recipe
                        </span>
                      )}
                    </div>
                    <h5 className={`font-bold text-sm ${isDarkMode ? 'text-[#E0E0E6]' : 'text-sky-600'}`}>{c.recipeName}</h5>
                    <div className={`text-xs mt-1 flex justify-between ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                      <span>Uses per synth:</span>
                      <span className={`font-bold font-mono ${isDarkMode ? 'text-[#E5C358]' : 'text-slate-700'}`}>{c.countNeeded}x</span>
                    </div>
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

              {currentItem.utility.marketBoard.isTradable ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className={`p-3 rounded-xl border ${isDarkMode ? 'bg-[#161620] border-[#272734]' : 'bg-slate-50 border-slate-200'}`}>
                      <span className={`text-xs block ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>Lowest Price</span>
                      <div className="text-lg font-bold text-emerald-400 font-mono mt-0.5">
                        {(marketData?.minPrice || currentItem.utility.marketBoard.marketEstimateGil || 18000).toLocaleString()} <span className="text-xs">Gil</span>
                      </div>
                    </div>

                    <div className={`p-3 rounded-xl border ${isDarkMode ? 'bg-[#161620] border-[#272734]' : 'bg-slate-50 border-slate-200'}`}>
                      <span className={`text-xs block ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>Average Sale Price</span>
                      <div className={`text-lg font-bold font-mono mt-0.5 ${isDarkMode ? 'text-[#E5C358]' : 'text-sky-600'}`}>
                        {(marketData?.currentAveragePrice || Math.round((currentItem.utility.marketBoard.marketEstimateGil || 18000) * 1.06)).toLocaleString()} <span className="text-xs">Gil</span>
                      </div>
                    </div>

                    <div className={`p-3 rounded-xl border col-span-2 sm:col-span-1 ${isDarkMode ? 'bg-[#161620] border-[#272734]' : 'bg-slate-50 border-slate-200'}`}>
                      <span className={`text-xs block ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>Units on Market</span>
                      <div className="text-lg font-bold text-amber-400 font-mono mt-0.5">
                        {marketData?.unitsForSale || 14} <span className="text-xs">items</span>
                      </div>
                    </div>
                  </div>

                  {marketData?.listings && marketData.listings.length > 0 && (
                    <div className="space-y-2">
                      <h5 className={`text-xs font-semibold ${isDarkMode ? 'text-[#E0E0E6]' : 'text-slate-700'}`}>Active Retainer Listings:</h5>
                      <div className="space-y-1.5">
                        {marketData.listings.map((l: any, i: number) => (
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
                              Retainer: <span className={isDarkMode ? 'text-[#E0E0E6]' : 'text-slate-700'}>{l.retainerName || 'Merchant'}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className={`p-6 rounded-xl border text-center ${isDarkMode ? 'bg-[#161620] border-[#272734]' : 'bg-slate-50 border-slate-200'}`}>
                  <AlertCircle className="w-8 h-8 text-[#E5C358] mx-auto mb-2 opacity-80" />
                  <h4 className="font-bold text-sm">Market Prohibited (Untradable)</h4>
                  <p className={`text-xs max-w-md mx-auto mt-1 ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                    This item is bound to your character and cannot be traded on the Market Board. Use it for Relic quests, raid gear trade-ins, or Grand Company seals.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 6: INVENTORY & GOALS ADJUSTMENT */}
          {activeTab === 'inventory' && (
            <div className="space-y-5">
              <h4 className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                Manage Bag Placement & Goals
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* In-Game Quantity Indicator (Read-only, synced from live game) */}
                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? 'text-[#E0E0E6]' : 'text-slate-700'}`}>
                    Live In-Game Quantity
                  </label>
                  <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border font-mono ${
                    isDarkMode ? 'border-[#272734] bg-[#16161E]' : 'border-slate-300 bg-slate-100'
                  } min-h-[38px]`}>
                    <span className={`text-sm font-bold ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                      {inventorySlot?.quantity || quantity}
                    </span>
                    <span className={`text-xs ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                      units {currentItem.stackSize > 1 ? `(Max ${currentItem.stackSize})` : '(Single)'}
                    </span>
                    {inventorySlot?.isHQ && (
                      <span className="ml-auto px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold text-[10px] border border-amber-500/30">
                        HQ
                      </span>
                    )}
                  </div>
                </div>

                {/* In-Game Storage Location (Read-only, synced from live game) */}
                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? 'text-[#E0E0E6]' : 'text-slate-700'}`}>
                    In-Game Storage Location
                  </label>
                  <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium ${
                    isDarkMode ? 'border-[#272734] bg-[#16161E] text-slate-200' : 'border-slate-300 bg-slate-100 text-slate-800'
                  } min-h-[38px]`}>
                    <span className="truncate">
                      {inventorySlot?.retainerName
                        ? `Retainer: ${inventorySlot.retainerName}`
                        : (STORAGE_LOCATIONS.find((loc) => loc.id === (inventorySlot?.location || location))?.label || inventorySlot?.location || location)}
                    </span>
                    {inventorySlot?.location === 'armory_chest' && inventorySlot?.armorySlot && (
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                        isDarkMode ? 'bg-amber-950/80 text-amber-300 border border-amber-800/40' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {inventorySlot.armorySlot}
                      </span>
                    )}
                    {typeof inventorySlot?.slotIndex === 'number' && (
                      <span className={`ml-auto px-1.5 py-0.5 rounded font-mono text-[10px] ${
                        isDarkMode ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-800/40' : 'bg-slate-200 text-slate-700'
                      }`}>
                        Slot #{inventorySlot.slotIndex + 1}
                      </span>
                    )}
                  </div>
                </div>

                {/* Target Goal Quantity */}
                <div>
                  <label className={`block text-xs font-semibold mb-1.5 flex items-center justify-between ${
                    isDarkMode ? 'text-[#E0E0E6]' : 'text-slate-700'
                  }`}>
                    <span>Target Goal (Auto-Saved)</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      placeholder="e.g. 99 for mount"
                      value={targetGoal || ''}
                      onChange={(e) => {
                        const val = Math.max(0, parseInt(e.target.value) || 0);
                        setTargetGoal(val);
                        handleUpdateSlotField({ targetGoalQuantity: val > 0 ? val : undefined });
                      }}
                      className={`w-full px-3 py-1.5 text-sm rounded-lg border outline-none ${
                        isDarkMode ? 'bg-[#16161E] border-[#272734] text-[#E0E0E6]' : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    />
                    {targetGoal > 0 && (
                      <button
                        onClick={() => {
                          setTargetGoal(0);
                          handleUpdateSlotField({ targetGoalQuantity: undefined });
                        }}
                        className="text-xs text-rose-400 hover:text-rose-300 px-2 py-1 font-semibold"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Quality & Pin Toggle */}
              <div className="flex items-center gap-4 pt-1">
                {currentItem.canBeHQ && (
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={isHQ}
                      onChange={(e) => {
                        setIsHQ(e.target.checked);
                        handleUpdateSlotField({ isHQ: e.target.checked });
                      }}
                      className="w-4 h-4 text-[#C9A227] rounded accent-[#C9A227]"
                    />
                    <span>High Quality (HQ)</span>
                  </label>
                )}

                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => {
                      setIsPinned(e.target.checked);
                      handleUpdateSlotField({ isPinned: e.target.checked });
                    }}
                    className="w-4 h-4 text-[#C9A227] rounded accent-[#C9A227]"
                  />
                  <span className="flex items-center gap-1">
                    <Pin className="w-3 h-3 text-[#E5C358]" /> Pin Item to Top
                  </span>
                </label>
              </div>

              {/* Custom Purpose Notes */}
              <div>
                <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? 'text-[#E0E0E6]' : 'text-slate-700'}`}>
                  Custom Purpose Notes (Quests, Crafting goals, Delivery dates)
                </label>
                <textarea
                  rows={2}
                  value={purposeNote}
                  onChange={(e) => {
                    setPurposeNote(e.target.value);
                    handleUpdateSlotField({ purposeNote: e.target.value });
                  }}
                  placeholder="e.g. Save for Saturday raid night, or turn in 6 to Margrat for Weekly reset."
                  className={`w-full px-3 py-2 text-xs rounded-lg border outline-none ${
                    isDarkMode ? 'bg-[#16161E] border-[#272734] text-[#E0E0E6]' : 'bg-white border-slate-300 text-slate-900'
                  }`}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
