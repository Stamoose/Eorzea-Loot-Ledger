import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Plus,
  Minus,
  Pin,
  Target,
  Star,
  Sparkles,
  Award,
  Hammer,
  Shield,
  Coins,
  BookOpen,
  ArrowUpDown,
  CheckCircle2,
  MoveRight,
  TrendingUp,
  Tag,
  Clock,
  Layers,
  Radio,
  ClipboardPaste,
  FileCode,
  Upload,
  Zap,
  RefreshCw,
} from 'lucide-react';
import { InventorySlot, StorageLocation, ItemCategory, FFXIVItem } from '../types/ffxiv';
import { getSmartIconFallback } from '../services/ffxivApiService';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { checkItemSafeToDiscard } from '../utils/relicProgressManager';
import { identifyRelicWeapon } from '../utils/relicWeaponData';

interface InventoryViewProps {
  inventory: InventorySlot[];
  onSelectItem: (item: FFXIVItem, slot: InventorySlot) => void;
  onUpdateSlotQuantity?: (slotId: string, delta: number) => void;
  onSetSlotQuantity?: (slotId: string, quantity: number) => void;
  onTogglePin: (slotId: string) => void;
  onToggleGoal?: (slotId: string) => void;
  onMoveLocation: (slotId: string, newLocation: StorageLocation) => void;
  onDeleteSlot: (slotId: string) => void;
  onOpenLiveRelay?: () => void;
  onForcePullSnapshot?: () => Promise<{ success: boolean; count: number; character?: string; world?: string }>;
  onEnrichAndFixAll?: () => void;
  onPasteClipboard?: () => Promise<{ success: boolean; count: number; error?: string }>;
  onImportRawText?: (text: string) => { success: boolean; count: number; error?: string };
  relayStatus?: string;
  isDarkMode: boolean;
}

// Helper to determine authentic FFXIV visual rarity framing & glows
const getRarityVisuals = (slot: InventorySlot, isDarkMode: boolean) => {
  const rawRarity = slot.item.rarity || 'common';
  const verdict = slot.item.utility?.verdict;
  const name = slot.item.name || '';
  const relicInfo = identifyRelicWeapon(name);
  
  let effectiveRarity: 'relic' | 'rare' | 'uncommon' | 'aetherial' | 'common' = 'common';
  if (
    relicInfo ||
    rawRarity === 'relic' ||
    verdict === 'relic_essential' ||
    name.includes('Relic') ||
    name.includes('Manderville') ||
    name.includes('Resistance') ||
    name.includes('Anima') ||
    name.includes('Zodiac') ||
    name.includes('Memory of the Dying') ||
    name.includes('Timeworn Artifact') ||
    name.includes('Raw Emotion')
  ) {
    effectiveRarity = 'relic';
  } else if (rawRarity === 'rare' || verdict === 'raid_exchange' || slot.item.category === 'Raid Totem & Token') {
    effectiveRarity = 'rare';
  } else if (rawRarity === 'uncommon' || verdict === 'gc_turnin') {
    effectiveRarity = 'uncommon';
  } else if (rawRarity === 'aetherial') {
    effectiveRarity = 'aetherial';
  }

  if (slot.isPinned) {
    return {
      effectiveRarity,
      cardClass: isDarkMode
        ? 'bg-gradient-to-b from-amber-950/25 via-[#0B101B] to-[#0B101B] border-amber-400/70 shadow-[0_0_20px_rgba(245,158,11,0.18)] ring-1 ring-amber-400/30'
        : 'bg-amber-50/70 border-amber-300 shadow-amber-100 ring-1 ring-amber-300/40',
      badgeClass: isDarkMode ? 'bg-amber-500/20 text-amber-300 border-amber-400/40' : 'bg-amber-100 text-amber-800 border-amber-300',
      label: 'Pinned',
      relicInfo,
    };
  }

  switch (effectiveRarity) {
    case 'relic': {
      let relicLabel = 'Relic Tier';
      if (relicInfo) {
        const seriesShort = relicInfo.series.replace(/ \([^)]*\)/, '');
        relicLabel = relicInfo.isComplete
          ? `${seriesShort} ${relicInfo.step}/${relicInfo.totalSteps} (Complete)`
          : `${seriesShort} ${relicInfo.step}/${relicInfo.totalSteps}`;
      }
      return {
        effectiveRarity,
        cardClass: isDarkMode
          ? 'bg-gradient-to-b from-purple-950/25 via-[#0B101B] to-[#0B101B] border-purple-500/50 hover:border-purple-400 shadow-[0_0_18px_rgba(168,85,247,0.18)] hover:shadow-[0_0_28px_rgba(168,85,247,0.3)]'
          : 'bg-white border-purple-300 hover:border-purple-400 shadow-sm hover:shadow-md',
        badgeClass: isDarkMode
          ? 'bg-purple-950/90 text-purple-300 border-purple-500/50 shadow-[0_0_10px_rgba(168,85,247,0.35)]'
          : 'bg-purple-100 text-purple-900 border-purple-300 font-semibold',
        label: relicLabel,
        relicInfo,
      };
    }
    case 'rare':
      return {
        effectiveRarity,
        cardClass: isDarkMode
          ? 'bg-gradient-to-b from-blue-950/20 via-[#0B101B] to-[#0B101B] border-blue-500/45 hover:border-cyan-400 shadow-[0_0_15px_rgba(59,130,246,0.12)] hover:shadow-[0_0_25px_rgba(6,182,212,0.25)]'
          : 'bg-white border-blue-200 hover:border-blue-400 shadow-sm hover:shadow-md',
        badgeClass: isDarkMode ? 'bg-blue-950/80 text-cyan-300 border-cyan-500/40' : 'bg-sky-100 text-sky-800 border-sky-200',
        label: 'Rare',
        relicInfo: null,
      };
    case 'uncommon':
      return {
        effectiveRarity,
        cardClass: isDarkMode
          ? 'bg-gradient-to-b from-emerald-950/20 via-[#0B101B] to-[#0B101B] border-emerald-500/45 hover:border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.12)] hover:shadow-[0_0_25px_rgba(16,185,129,0.25)]'
          : 'bg-white border-emerald-200 hover:border-emerald-400 shadow-sm hover:shadow-md',
        badgeClass: isDarkMode ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40' : 'bg-emerald-100 text-emerald-800 border-emerald-200',
        label: 'Uncommon',
        relicInfo: null,
      };
    case 'aetherial':
      return {
        effectiveRarity,
        cardClass: isDarkMode
          ? 'bg-gradient-to-b from-amber-950/20 via-[#0B101B] to-[#0B101B] border-amber-500/45 hover:border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.12)] hover:shadow-[0_0_25px_rgba(245,158,11,0.25)]'
          : 'bg-white border-amber-200 hover:border-amber-400 shadow-sm hover:shadow-md',
        badgeClass: isDarkMode ? 'bg-amber-950/80 text-amber-300 border-amber-500/40' : 'bg-amber-100 text-amber-800 border-amber-200',
        label: 'Aetherial',
        relicInfo: null,
      };
    default:
      return {
        effectiveRarity,
        cardClass: isDarkMode
          ? 'bg-[#0B101B]/85 border-cyan-950/70 hover:border-cyan-500/50 hover:shadow-[0_0_20px_rgba(34,211,238,0.15)] backdrop-blur-md'
          : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm hover:shadow-md',
        badgeClass: isDarkMode ? 'bg-[#07090E] text-slate-400 border-cyan-950/80' : 'bg-slate-100 text-slate-600 border-slate-200',
        label: slot.item.category === 'Crafting Material' ? 'Material' : 'Standard',
        relicInfo: null,
      };
  }
};

const CATEGORY_CHIPS = [
  'All',
  'Raid Totem & Token',
  'Relic Weapon Material',
  'Crafting Material',
  'Custom Delivery & Quest',
  'Currency & Scrip',
  'Miscellany & Salvage',
  'Gear & Glamour',
];

export const InventoryView: React.FC<InventoryViewProps> = ({
  inventory,
  onSelectItem,
  onUpdateSlotQuantity,
  onSetSlotQuantity,
  onTogglePin,
  onToggleGoal,
  onMoveLocation,
  onDeleteSlot,
  onOpenLiveRelay,
  onForcePullSnapshot,
  onEnrichAndFixAll,
  onPasteClipboard,
  onImportRawText,
  relayStatus,
  isDarkMode,
}) => {
  const [selectedLocation, setSelectedLocation] = useState<StorageLocation | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [filterGoalsOnly, setFilterGoalsOnly] = useState(false);
  const [filterHighValue, setFilterHighValue] = useState(false);
  const [filterHQOnly, setFilterHQOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'pinned' | 'slot' | 'quantity' | 'progress' | 'ilvl' | 'value'>('slot');
  const [isPasting, setIsPasting] = useState(false);
  const [isSyncingLive, setIsSyncingLive] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Dynamic Location Tabs based on detected retainers & custom names
  const locationTabs = useMemo(() => {
    const tabs: { id: StorageLocation | 'all'; label: string; icon: string }[] = [
      { id: 'all', label: 'All Bags', icon: '🎒' },
      { id: 'inventory_1', label: 'Bag 1', icon: '1️⃣' },
      { id: 'inventory_2', label: 'Bag 2', icon: '2️⃣' },
      { id: 'inventory_3', label: 'Bag 3', icon: '3️⃣' },
      { id: 'inventory_4', label: 'Bag 4', icon: '4️⃣' },
      { id: 'saddlebag', label: 'Chocobo Saddlebag', icon: '🐥' },
    ];

    let maxRetainerFound = 2;
    const retainerCustomNames = new Map<number, string>();

    inventory.forEach((slot) => {
      if (slot.location?.startsWith('retainer_')) {
        const num = parseInt(slot.location.replace('retainer_', ''), 10);
        if (!isNaN(num)) {
          if (num > maxRetainerFound) maxRetainerFound = Math.min(10, num);
          const rName = slot.retainerName?.trim();
          if (rName && !rName.includes('Span<') && !rName.includes('System.') && rName.toLowerCase() !== 'null' && !retainerCustomNames.has(num)) {
            retainerCustomNames.set(num, rName);
          }
        }
      }
    });

    const retainerIcons = ['👤', '👥', '🧙', '🛡️', '🏹', '⚔️', '📦', '🗝️', '💎', '🏺'];

    for (let i = 1; i <= maxRetainerFound; i++) {
      const customName = retainerCustomNames.get(i);
      const label = customName ? customName : `Retainer ${i}`;
      tabs.push({
        id: `retainer_${i}` as StorageLocation,
        label,
        icon: retainerIcons[(i - 1) % retainerIcons.length] || '👤',
      });
    }

    tabs.push({ id: 'armory_chest', label: 'Armoury Storage', icon: '🛡️' });
    const hasEquipped = inventory.some((slot) => slot.location === 'equipped');
    if (hasEquipped) {
      tabs.push({ id: 'equipped' as StorageLocation, label: 'Equipped Gear', icon: '⚔️' });
    }
    return tabs;
  }, [inventory]);

  const handleSyncFromGame = async () => {
    if (!onForcePullSnapshot) return;
    setIsSyncingLive(true);
    try {
      const res = await onForcePullSnapshot();
      if (res && (res.count > 0 || res.success)) {
        setSyncFeedback(`⚡ Synced ${res.count || inventory.length} items from ${res.character || 'game'}!`);
      } else {
        setSyncFeedback(`⚡ Live Relay up to date (${inventory.length} items).`);
      }
      setTimeout(() => setSyncFeedback(null), 3500);
    } catch {
      setSyncFeedback('⚠️ Sync check failed');
      setTimeout(() => setSyncFeedback(null), 3000);
    } finally {
      setIsSyncingLive(false);
    }
  };

  const handleQuickPaste = async () => {
    if (!onPasteClipboard) return;
    setIsPasting(true);
    try {
      const res = await onPasteClipboard();
      if (!res.success && res.error) {
        alert(res.error);
      }
    } finally {
      setIsPasting(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onImportRawText) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const res = onImportRawText(content);
        if (!res.success && res.error) {
          alert(`File import notice: ${res.error}`);
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Filtered & Sorted Inventory
  const filteredInventory = useMemo(() => {
    return inventory
      .filter((slot) => {
        if (!slot || !slot.item) return false;

        // Location filter
        if (selectedLocation !== 'all' && slot.location !== selectedLocation) {
          return false;
        }

        // Category filter
        const category = slot.item.category || 'Other';
        if (selectedCategory !== 'All' && category !== selectedCategory) {
          return false;
        }

        // Quick checkboxes
        if (filterGoalsOnly && (!slot.targetGoalQuantity || slot.targetGoalQuantity <= 0)) {
          return false;
        }
        if (filterHighValue && (!slot.item.utility?.marketBoard?.isTradable || (slot.item.utility?.marketBoard?.marketEstimateGil || 0) < 10000)) {
          return false;
        }
        if (filterHQOnly && !slot.isHQ) {
          return false;
        }

        // Search text
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = (slot.item.name || '').toLowerCase().includes(q);
          const matchNote = (slot.purposeNote || '').toLowerCase().includes(q);
          const matchCategory = category.toLowerCase().includes(q);
          const matchVerdict = (slot.item.utility?.verdictReason || '').toLowerCase().includes(q);
          const matchQuests = slot.item.utility?.quests?.some((qst) => qst.questName?.toLowerCase().includes(q));
          const matchRecipes = slot.item.utility?.crafting?.some((cr) => cr.recipeName?.toLowerCase().includes(q));
          return matchName || matchNote || matchCategory || matchVerdict || matchQuests || matchRecipes;
        }

        return true;
      })
      .sort((a, b) => {
        if (!a?.item || !b?.item) return 0;

        if (sortBy === 'slot') {
          const slotA = typeof a.slotIndex === 'number' ? a.slotIndex : 999;
          const slotB = typeof b.slotIndex === 'number' ? b.slotIndex : 999;
          if (slotA !== slotB) return slotA - slotB;
          return a.location.localeCompare(b.location);
        }

        // Always prioritize pinned if sorting by pinned
        if (sortBy === 'pinned') {
          if (a.isPinned && !b.isPinned) return -1;
          if (!a.isPinned && b.isPinned) return 1;
          // Sub-sort by in-game slot order
          const slotA = typeof a.slotIndex === 'number' ? a.slotIndex : 999;
          const slotB = typeof b.slotIndex === 'number' ? b.slotIndex : 999;
          if (slotA !== slotB) return slotA - slotB;
        }

        if (sortBy === 'quantity') {
          return (b.quantity || 0) - (a.quantity || 0);
        }
        if (sortBy === 'ilvl') {
          return (b.item.itemLevel || 0) - (a.item.itemLevel || 0);
        }
        if (sortBy === 'value') {
          const valA = (a.item.utility?.marketBoard?.marketEstimateGil || 0) * (a.quantity || 1);
          const valB = (b.item.utility?.marketBoard?.marketEstimateGil || 0) * (b.quantity || 1);
          return valB - valA;
        }
        if (sortBy === 'progress') {
          const progA = a.targetGoalQuantity ? (a.quantity || 0) / a.targetGoalQuantity : 0;
          const progB = b.targetGoalQuantity ? (b.quantity || 0) / b.targetGoalQuantity : 0;
          return progB - progA;
        }

        return 0;
      });
  }, [
    inventory,
    selectedLocation,
    selectedCategory,
    filterGoalsOnly,
    filterHighValue,
    filterHQOnly,
    searchQuery,
    sortBy,
  ]);

  // Counts by location
  const locationCounts = useMemo(() => {
    const map: Record<string, number> = { all: inventory.length };
    inventory.forEach((slot) => {
      map[slot.location] = (map[slot.location] || 0) + 1;
    });
    return map;
  }, [inventory]);

  return (
    <div className="space-y-5 animate-fade-in">
      
      {/* Location Sub-Tabs Bar */}
      <div className={`flex items-center justify-between overflow-x-auto pb-1 gap-1 border-b ${
        isDarkMode ? 'border-orange-950/50' : 'border-slate-200/50'
      }`}>
        <div className="flex space-x-1.5 min-w-max p-1">
          {locationTabs.map((tab) => {
            const count = locationCounts[tab.id] || 0;
            const isSelected = selectedLocation === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSelectedLocation(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  isSelected
                    ? isDarkMode
                      ? 'bg-orange-500/20 text-orange-300 border border-orange-400/60 shadow-[0_0_12px_rgba(249,115,22,0.3)] font-bold'
                      : 'bg-orange-600 text-white shadow-sm'
                    : isDarkMode
                    ? 'bg-[#0B101B]/70 hover:bg-[#121927] text-slate-400 hover:text-slate-100 border border-orange-950/60'
                    : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    isSelected
                      ? isDarkMode ? 'bg-orange-950 text-orange-300 border border-orange-500/40' : 'bg-orange-700 text-white'
                      : isDarkMode ? 'bg-[#07090E] text-slate-400' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search, Filter Chips & Sorting Toolbar */}
      <div
        className={`p-4 rounded-2xl border space-y-3.5 shadow-md ${
          isDarkMode
            ? 'bg-[#0B101B]/85 border-orange-950/70 backdrop-blur-xl shadow-[0_4px_30px_rgba(0,0,0,0.5)]'
            : 'bg-white border-slate-200'
        }`}
      >
        {syncFeedback && (
          <div className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-orange-500/15 border border-orange-400/50 text-orange-300 flex items-center justify-between animate-fade-in shadow-[0_0_12px_rgba(249,115,22,0.2)]">
            <span className="flex items-center gap-2">
              <Zap className="w-3.5 h-3.5 text-orange-400 animate-pulse" />
              {syncFeedback}
            </span>
            <button onClick={() => setSyncFeedback(null)} className="text-orange-400/70 hover:text-orange-200 text-xs">
              ✕
            </button>
          </div>
        )}

        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative w-full md:w-96">
            <input
              id="inventory-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by item, quest, recipe, or note..."
              className={`w-full pl-9 pr-8 py-2 text-xs rounded-xl border outline-none transition-all ${
                isDarkMode
                  ? 'bg-[#07090E]/90 border-orange-950/80 focus:border-orange-400 focus:ring-1 focus:ring-orange-400/40 text-slate-100 placeholder-slate-500'
                  : 'bg-slate-50 border-slate-300 focus:border-orange-500 text-slate-900 placeholder-slate-400'
              }`}
            />
            <Search className="w-4 h-4 text-orange-500/70 absolute left-3 top-2.5" />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-xs text-slate-400 hover:text-slate-100"
              >
                ✕
              </button>
            )}
          </div>

          {/* Quick Action Tools & Sorting */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-between md:justify-end">
            {/* Sorting */}
            <div className="flex items-center gap-1.5 text-xs">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-400 hidden sm:inline">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border outline-none cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#07090E] border-orange-950/80 text-slate-100 focus:border-orange-400'
                    : 'bg-white border-slate-300 text-slate-800'
                }`}
              >
                <option value="slot">In-Game Bag Slot (1-35)</option>
                <option value="pinned">Pinned First</option>
                <option value="quantity">Highest Quantity</option>
                <option value="progress">Goal Progress (%)</option>
                <option value="ilvl">Item Level (iLvl)</option>
                <option value="value">Est. Total Market Gil</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Chips & Quick Toggles */}
        <div className={`flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t ${
          isDarkMode ? 'border-orange-950/60' : 'border-slate-200/40'
        }`}>
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_CHIPS.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-all ${
                  selectedCategory === cat
                    ? isDarkMode
                      ? 'bg-orange-500/20 text-orange-300 border border-orange-400/50 shadow-[0_0_10px_rgba(249,115,22,0.25)]'
                      : 'bg-orange-100 text-orange-900 border border-orange-300 font-bold'
                    : isDarkMode
                    ? 'bg-[#07090E] text-slate-400 hover:bg-[#121927] hover:text-slate-200 border border-orange-950/60'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs">
            <label className={`flex items-center gap-1.5 cursor-pointer font-medium transition-colors ${
              isDarkMode ? 'text-slate-300 hover:text-orange-300' : 'text-slate-600 hover:text-slate-900'
            }`}>
              <input
                type="checkbox"
                checked={filterGoalsOnly}
                onChange={(e) => setFilterGoalsOnly(e.target.checked)}
                className="w-3.5 h-3.5 text-orange-400 rounded accent-orange-400"
              />
              <span>🎯 Goals Only</span>
            </label>

            <label className={`flex items-center gap-1.5 cursor-pointer font-medium transition-colors ${
              isDarkMode ? 'text-slate-300 hover:text-orange-300' : 'text-slate-600 hover:text-slate-900'
            }`}>
              <input
                type="checkbox"
                checked={filterHighValue}
                onChange={(e) => setFilterHighValue(e.target.checked)}
                className="w-3.5 h-3.5 text-orange-400 rounded accent-orange-400"
              />
              <span>💰 High Value</span>
            </label>

            <label className={`flex items-center gap-1.5 cursor-pointer font-medium transition-colors ${
              isDarkMode ? 'text-slate-300 hover:text-orange-300' : 'text-slate-600 hover:text-slate-900'
            }`}>
              <input
                type="checkbox"
                checked={filterHQOnly}
                onChange={(e) => setFilterHQOnly(e.target.checked)}
                className="w-3.5 h-3.5 text-orange-400 rounded accent-orange-400"
              />
              <span>✨ HQ Only</span>
            </label>
          </div>
        </div>
      </div>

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
            <h3 className="font-bold text-base text-slate-100">
              {searchQuery
                ? 'No Items Match Your Search'
                : selectedLocation === 'saddlebag'
                ? 'Chocobo Saddlebag is Empty'
                : 'No Items in This Bag'}
            </h3>
            <p className={`text-xs max-w-md mx-auto ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              {searchQuery
                ? `No inventory items matched "${searchQuery}". Try clearing search filters.`
                : selectedLocation === 'saddlebag'
                ? 'Your Chocobo Saddlebag is currently empty. Items will automatically appear here when opened in-game.'
                : 'This bag is currently empty. Items will automatically appear here when synced from your in-game inventory.'}
            </p>
          </div>

          {!searchQuery && onOpenLiveRelay && (
            <div className="flex justify-center pt-2">
              <button
                onClick={onOpenLiveRelay}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-500 to-cyan-500 hover:from-amber-400 hover:to-cyan-400 text-black shadow-lg transition-all cursor-pointer hover:scale-105"
              >
                <Radio className="w-4 h-4 animate-pulse" />
                <span>Open Dalamud Live Relay Setup Guide</span>
              </button>
            </div>
          )}

          {searchQuery && (
            <div className="flex justify-center pt-2">
              <button
                onClick={() => setSearchQuery('')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredInventory.map((slot) => {
            const hasGoal = (slot.targetGoalQuantity || 0) > 0;
            const progress = hasGoal ? Math.min(100, Math.round((slot.quantity / (slot.targetGoalQuantity || 1)) * 100)) : 0;
            const isCompleted = hasGoal && slot.quantity >= (slot.targetGoalQuantity || 0);
            const rarityVisuals = getRarityVisuals(slot, isDarkMode);
            const safeDiscardInfo = checkItemSafeToDiscard(slot.itemId);

            return (
              <div
                key={slot.id}
                className={`group relative p-4 rounded-2xl border transition-all duration-300 hover:shadow-2xl flex flex-col justify-between ${rarityVisuals.cardClass}`}
              >
                {/* Top-Right Quick Actions Cluster: Star/Goal Toggle + Pin */}
                <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5 z-10">
                  {/* Safe to Discard Indicator Pill */}
                  {safeDiscardInfo.isSafe && (
                    <span
                      className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow-xs"
                      title={safeDiscardInfo.reason}
                    >
                      ✓ Safe to Discard
                    </span>
                  )}

                  {/* Quick Goal Target Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleGoal?.(slot.id);
                    }}
                    className={`p-1.5 rounded-lg transition-all ${
                      hasGoal
                        ? isDarkMode
                          ? 'text-cyan-300 bg-cyan-500/20 border border-cyan-400/40 shadow-[0_0_8px_rgba(6,182,212,0.3)]'
                          : 'text-sky-700 bg-sky-100 border border-sky-300'
                        : isDarkMode
                        ? 'text-slate-500 hover:text-cyan-300 opacity-0 group-hover:opacity-100 hover:bg-[#121927] border border-transparent hover:border-cyan-800/40'
                        : 'text-slate-400 hover:text-sky-600 opacity-0 group-hover:opacity-100 hover:bg-slate-100 border border-transparent hover:border-slate-300'
                    }`}
                    title={
                      hasGoal
                        ? `Target Goal: ${slot.quantity}/${slot.targetGoalQuantity} (Click to remove)`
                        : 'Set as Active Quest / Crafting Goal'
                    }
                  >
                    <Target className="w-3.5 h-3.5" />
                  </button>

                  {/* Pin to Top Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePin(slot.id);
                    }}
                    className={`p-1.5 rounded-lg transition-all ${
                      slot.isPinned
                        ? isDarkMode
                          ? 'text-amber-300 bg-amber-500/20 border border-amber-400/40 shadow-[0_0_8px_rgba(245,158,11,0.3)]'
                          : 'text-amber-700 bg-amber-100 border border-amber-300'
                        : isDarkMode
                        ? 'text-slate-500 hover:text-amber-300 opacity-0 group-hover:opacity-100 hover:bg-[#121927] border border-transparent hover:border-cyan-800/40'
                        : 'text-slate-400 hover:text-amber-600 opacity-0 group-hover:opacity-100 hover:bg-slate-100 border border-transparent hover:border-slate-300'
                    }`}
                    title={slot.isPinned ? 'Unpin item' : 'Pin to top of list'}
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Top Item Summary Area (Clickable to open Utility Inspector) */}
                <div
                  onClick={() => onSelectItem(slot.item, slot)}
                  className="cursor-pointer space-y-3"
                >
                  <div className="flex items-start gap-3 pr-14">
                    {/* Item Icon */}
                    <div className="relative group-hover:scale-105 transition-transform duration-200">
                      <FFXIVItemIcon
                        icon={slot.item.icon}
                        name={slot.item.name}
                        itemId={slot.itemId}
                        category={slot.item.category}
                        isHQ={slot.isHQ}
                        sizeClassName="w-12 h-12"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center flex-wrap gap-1.5 mb-0.5">
                        {(slot.item.category === 'Gear & Glamour' || (slot.item.equipLevel && slot.item.equipLevel > 0)) ? (
                          <span className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-md border ${
                            isDarkMode ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500/40' : 'bg-slate-100 text-slate-700 border-slate-300'
                          }`}>
                            iLv {slot.item.itemLevel}
                          </span>
                        ) : (
                          <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded-md border ${
                            isDarkMode ? 'bg-[#07090E] text-slate-400 border-cyan-950/80' : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}>
                            {slot.item.category}
                          </span>
                        )}

                        {/* Rarity Tier indicator if special */}
                        {rarityVisuals.effectiveRarity !== 'common' && (
                          <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded-md border ${rarityVisuals.badgeClass}`}>
                            {rarityVisuals.label}
                          </span>
                        )}

                        <span className={`text-[10px] truncate ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          {slot.item.category === 'Gear & Glamour' ? 'Equipment' : (slot.item.stackSize > 1 ? `Max ${slot.item.stackSize}` : 'Single')}
                        </span>
                      </div>
                      <h4 className={`font-bold text-sm leading-snug truncate transition-colors ${
                        isDarkMode ? 'text-slate-100 group-hover:text-orange-300' : 'text-slate-900 group-hover:text-orange-600'
                      }`}>
                        {slot.item.name}
                      </h4>
                      <p className={`text-[11px] truncate mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                        Location: <span className="font-semibold">
                          {slot.retainerName && !slot.retainerName.includes('Span<') && !slot.retainerName.includes('System.') && slot.retainerName.toLowerCase() !== 'null'
                            ? `Retainer: ${slot.retainerName}`
                            : (locationTabs.find((t) => t.id === slot.location)?.label || (slot.location?.startsWith('retainer_') ? `Retainer ${slot.location.replace('retainer_', '')}` : (slot.location === 'equipped' ? 'Equipped Gear' : slot.location)))}
                        </span>
                        {slot.location === 'armory_chest' && slot.armorySlot && (
                          <span className={`ml-1.5 px-1.5 py-0.2 rounded text-[10px] font-medium ${
                            isDarkMode ? 'bg-amber-950/70 text-amber-300 border border-amber-800/40' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {slot.armorySlot}
                          </span>
                        )}
                        {typeof slot.slotIndex === 'number' && (
                          <span className={`ml-1.5 px-1.5 py-0.2 rounded text-[10px] font-mono ${
                            isDarkMode ? 'bg-cyan-950/70 text-cyan-300 border border-cyan-800/40' : 'bg-slate-100 text-slate-700'
                          }`}>
                            Slot #{slot.slotIndex + 1}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Relic Progression Stage Callout if identified relic weapon */}
                  {rarityVisuals.relicInfo && (
                    <div className={`px-2.5 py-1.5 rounded-xl border text-xs flex items-center justify-between transition-colors ${
                      isDarkMode
                        ? 'bg-purple-950/60 border-purple-500/50 text-purple-200 shadow-[0_0_12px_rgba(168,85,247,0.2)]'
                        : 'bg-purple-50 border-purple-200 text-purple-900'
                    }`}>
                      <div className="flex items-center gap-1.5 truncate">
                        <Award className="w-3.5 h-3.5 flex-shrink-0 text-purple-400 animate-pulse" />
                        <span className="font-semibold truncate">
                          {rarityVisuals.relicInfo.series}: {rarityVisuals.relicInfo.stepName}
                        </span>
                      </div>
                      <span className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded border flex-shrink-0 ${
                        rarityVisuals.relicInfo.isComplete
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50'
                          : 'bg-purple-900/80 text-purple-200 border-purple-400/40'
                      }`}>
                        {rarityVisuals.relicInfo.step}/{rarityVisuals.relicInfo.totalSteps} {rarityVisuals.relicInfo.isComplete ? '★ Max' : 'Steps'}
                      </span>
                    </div>
                  )}

                  {/* Primary Utility Badge ("What it's good for") */}
                  {!rarityVisuals.relicInfo && (
                    <div
                      className={`px-2.5 py-1.5 rounded-xl border text-xs flex items-center justify-between transition-colors ${
                        slot.item.utility.verdict === 'relic_essential'
                          ? isDarkMode ? 'bg-purple-950/50 border-purple-500/40 text-purple-300 shadow-[0_0_10px_rgba(168,85,247,0.15)]' : 'bg-purple-50 border-purple-200 text-purple-800'
                          : slot.item.utility.verdict === 'high_value_craft'
                          ? isDarkMode ? 'bg-amber-950/50 border-amber-500/40 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.15)]' : 'bg-amber-50 border-amber-200 text-amber-800'
                          : slot.item.utility.verdict === 'raid_exchange'
                          ? isDarkMode ? 'bg-cyan-950/50 border-cyan-500/40 text-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.15)]' : 'bg-sky-50 border-sky-200 text-sky-800'
                          : slot.item.utility.verdict === 'gc_turnin'
                          ? isDarkMode ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.15)]' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : isDarkMode ? 'bg-[#07090E] border-cyan-950/80 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        {slot.item.utility.verdict === 'relic_essential' && <Award className="w-3.5 h-3.5 flex-shrink-0 text-purple-400" />}
                        {slot.item.utility.verdict === 'high_value_craft' && <Hammer className="w-3.5 h-3.5 flex-shrink-0 text-amber-400" />}
                        {slot.item.utility.verdict === 'raid_exchange' && <Sparkles className="w-3.5 h-3.5 flex-shrink-0 text-cyan-400" />}
                        {slot.item.utility.verdict === 'gc_turnin' && <Shield className="w-3.5 h-3.5 flex-shrink-0 text-emerald-400" />}
                        {slot.item.utility.verdict === 'sell_market' && <Coins className="w-3.5 h-3.5 flex-shrink-0 text-amber-400" />}
                        <span className="font-semibold truncate">{slot.item.utility.verdictLabel}</span>
                      </div>
                      <span className="text-[10px] opacity-75 font-mono ml-1 flex-shrink-0">
                        View info &rarr;
                      </span>
                    </div>
                  )}

                  {/* Purpose Note / Quest Goal Tag */}
                  {slot.purposeNote && (
                    <div className={`flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg border ${
                      isDarkMode ? 'text-slate-300 bg-[#07090E] border-cyan-950/80' : 'text-slate-600 bg-slate-100 border-slate-200'
                    }`}>
                      <Tag className="w-3 h-3 text-cyan-400 flex-shrink-0" />
                      <span className="truncate">{slot.purposeNote}</span>
                    </div>
                  )}

                  {/* Goal Progress Bar */}
                  {hasGoal && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                          Goal: <strong className={isDarkMode ? 'text-slate-100' : 'text-slate-700'}>{slot.quantity}</strong> / {slot.targetGoalQuantity}
                        </span>
                        <span className={`font-mono font-bold ${isCompleted ? 'text-emerald-400' : 'text-cyan-300'}`}>
                          {progress}% {isCompleted && '✓ Ready'}
                        </span>
                      </div>
                      <div className={`w-full h-1.5 rounded-full overflow-hidden ${
                        isDarkMode ? 'bg-[#07090E] border border-cyan-950/60' : 'bg-slate-200'
                      }`}>
                        <div
                          className={`h-full transition-all duration-300 ${
                            isCompleted
                              ? 'bg-gradient-to-r from-emerald-400 to-teal-300 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                              : 'bg-gradient-to-r from-cyan-500 to-blue-400 shadow-[0_0_8px_rgba(6,182,212,0.4)]'
                          }`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Live Stack Count & Market Valuation Area */}
                <div className={`pt-3 mt-3 border-t flex items-center justify-between gap-2 ${
                  isDarkMode ? 'border-cyan-950/60' : 'border-slate-200/50'
                }`}>
                  {/* In-Game Live Count Badge */}
                  <div className="flex items-center gap-2">
                    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono ${
                      isDarkMode ? 'bg-[#07090E] border-cyan-950/80' : 'bg-slate-100 border-slate-200'
                    }`}>
                      <span className={`text-[10px] font-semibold uppercase tracking-wider ${
                        isDarkMode ? 'text-slate-400' : 'text-slate-500'
                      }`}>
                        Qty
                      </span>
                      <span className={`font-bold text-xs ${
                        isDarkMode ? 'text-amber-300' : 'text-amber-700'
                      }`}>
                        {slot.quantity.toLocaleString()}
                      </span>
                      {slot.item.stackSize > 1 && (
                        <span className={`text-[10px] ${
                          isDarkMode ? 'text-slate-500' : 'text-slate-400'
                        }`}>
                          / {slot.item.stackSize}
                        </span>
                      )}
                    </div>
                    {slot.isHQ && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold font-mono">
                        HQ
                      </span>
                    )}
                  </div>

                  {/* Market Board / Universalis Valuation & Freshness Area */}
                  <div className="text-right flex flex-col items-end">
                    {slot.item.utility?.marketBoard?.isTradable ? (
                      <>
                        <div className="flex items-center gap-1">
                          <TrendingUp className="w-3 h-3 text-emerald-400 flex-shrink-0" />
                          <span className={`text-[10px] font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            Est. Total Gil
                          </span>
                        </div>
                        <span className="font-mono font-bold text-xs text-amber-300 leading-tight mt-0.5">
                          {(((slot.item.utility.marketBoard.marketEstimateGil ?? 0) * slot.quantity)).toLocaleString()} Gil
                        </span>
                        <div className="flex items-center gap-1 text-[9px] font-mono mt-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          <span className={isDarkMode ? 'text-cyan-400/80' : 'text-sky-600 font-semibold'}>
                            universalis.app
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        <span className={`text-[10px] font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          Tradability
                        </span>
                        <span className={`font-mono text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                          {slot.item.utility?.marketBoard?.vendorSellPrice
                            ? `${(slot.item.utility.marketBoard.vendorSellPrice * slot.quantity).toLocaleString()} Gil`
                            : 'Untradable'}
                        </span>
                        <span className="text-[9px] text-slate-500 font-mono mt-0.5">
                          {slot.item.utility?.marketBoard?.vendorSellPrice ? 'NPC Vendor Only' : 'Soulbound / Quest'}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
