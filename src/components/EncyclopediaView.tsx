import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  BookOpen,
  Sparkles,
  Award,
  Hammer,
  Shield,
  Coins,
  MapPin,
  ExternalLink,
  Tag,
  CheckCircle2,
  Globe,
  Loader2,
  Star,
  Plus,
  Trash2,
  Edit3,
  Check,
  Compass,
  ArrowRight,
  TrendingUp,
  Sliders,
  Filter,
  CheckCircle,
  HelpCircle,
  Clock,
  ChevronRight,
} from 'lucide-react';
import { FFXIVItem, InventorySlot } from '../types/ffxiv';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { searchFFXIVItemsOnline, getExpansionAndPatchForItem } from '../services/ffxivApiService';
import { CURRENCY_CHEAT_SHEET_DATA, CurrencyExchangeItem } from '../data/currencyCheatSheetData';
import {
  WishlistItem,
  getSavedWishlist,
  addToWishlist,
  removeFromWishlist,
  updateWishlistItem,
  checkInventoryQuantity,
} from '../utils/wishlistManager';

interface EncyclopediaViewProps {
  inventory?: InventorySlot[];
  onSelectItem: (item: FFXIVItem) => void;
  isDarkMode: boolean;
}

const CATEGORIES = [
  'All Categories',
  'Raid Totem & Token',
  'Relic Weapon Material',
  'Crafting Material',
  'Custom Delivery & Quest',
  'Currency & Scrip',
  'Miscellany & Salvage',
  'Gear & Glamour',
];

const EXPANSIONS = ['All Expansions', 'Dawntrail', 'Endwalker', 'Shadowbringers', 'Stormblood', 'Heavensward', 'A Realm Reborn'];

export const EncyclopediaView: React.FC<EncyclopediaViewProps> = ({
  inventory = [],
  onSelectItem,
  isDarkMode,
}) => {
  // Navigation Tabs: 'wishlist' | 'cheatsheet' | 'search'
  const [activeTab, setActiveTab] = useState<'wishlist' | 'cheatsheet' | 'search'>('wishlist');

  // Wishlist Filter: 'all' | 'in_progress' | 'completed'
  const [wishlistFilter, setWishlistFilter] = useState<'all' | 'in_progress' | 'completed'>('all');

  // Wishlist State
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [wishlistModalItem, setWishlistModalItem] = useState<{
    item: FFXIVItem | CurrencyExchangeItem | null;
    targetQuantity: number;
    note: string;
    source: string;
    vendorOrLocation: string;
    isSearchingPicker?: boolean;
  } | null>(null);

  // Goal Modal Live In-Game Item Search State
  const [modalSearchQuery, setModalSearchQuery] = useState('');
  const [modalSearchResults, setModalSearchResults] = useState<FFXIVItem[]>([]);
  const [isModalSearching, setIsModalSearching] = useState(false);

  // Main Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [selectedExpansion, setSelectedExpansion] = useState('All Expansions');
  const [onlineResults, setOnlineResults] = useState<FFXIVItem[]>([]);
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);

  // Cheat Sheet Currency Filter
  const [selectedCurrencyCat, setSelectedCurrencyCat] = useState<string>('all');

  // Load wishlist on mount
  useEffect(() => {
    setWishlist(getSavedWishlist());
  }, []);

  // Debounced online search across all 40,000+ FFXIV items via XIVAPI & GarlandTools for main search tab
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setOnlineResults([]);
      setIsSearchingOnline(false);
      return;
    }

    setIsSearchingOnline(true);
    const timeout = setTimeout(async () => {
      try {
        const results = await searchFFXIVItemsOnline(trimmed);
        setOnlineResults(results);
      } catch (err) {
        console.warn('Online item search failed:', err);
      } finally {
        setIsSearchingOnline(false);
      }
    }, 280);

    return () => clearTimeout(timeout);
  }, [searchQuery]);

  // Debounced search for the Goal Modal Item Picker
  useEffect(() => {
    const trimmed = modalSearchQuery.trim();
    if (trimmed.length < 2) {
      setModalSearchResults([]);
      setIsModalSearching(false);
      return;
    }

    setIsModalSearching(true);
    const timeout = setTimeout(async () => {
      try {
        const results = await searchFFXIVItemsOnline(trimmed);
        setModalSearchResults(results);
      } catch (err) {
        console.warn('Goal modal search failed:', err);
      } finally {
        setIsModalSearching(false);
      }
    }, 250);

    return () => clearTimeout(timeout);
  }, [modalSearchQuery]);

  // Filtered search results for the main search tab
  const filteredSearchResults = useMemo(() => {
    return onlineResults.filter((item) => {
      if (selectedCategory !== 'All Categories' && item.category !== selectedCategory) {
        return false;
      }
      const exp = item.utility?.expansion || getExpansionAndPatchForItem(item.name, item.itemLevel).expansion;
      if (selectedExpansion !== 'All Expansions' && exp !== selectedExpansion) {
        return false;
      }
      return true;
    });
  }, [onlineResults, selectedCategory, selectedExpansion]);

  // Wishlist handlers
  const handleOpenAddModal = (
    item: FFXIVItem | CurrencyExchangeItem,
    defaultTarget: number = 1,
    defaultNote: string = '',
    source: string = '',
    vendor: string = ''
  ) => {
    setWishlistModalItem({
      item,
      targetQuantity: (item as any).defaultTarget || defaultTarget || 1,
      note: (item as any).notes || defaultNote || '',
      source: (item as any).source || (item as any).zone || source || (item as any).utility?.verdictLabel || '',
      vendorOrLocation: (item as any).vendorOrLocation || ((item as any).vendorName ? `${(item as any).vendorName || ''} (${(item as any).zone || ''} ${(item as any).coordinates || ''})`.trim() : vendor || ''),
      isSearchingPicker: false,
    });
    setModalSearchQuery('');
    setModalSearchResults([]);
  };

  const handleOpenNewGoalModal = () => {
    setWishlistModalItem({
      item: null,
      targetQuantity: 1,
      note: '',
      source: '',
      vendorOrLocation: '',
      isSearchingPicker: true,
    });
    setModalSearchQuery('');
    setModalSearchResults([]);
  };

  const handleSelectGoalItem = (item: FFXIVItem) => {
    setWishlistModalItem({
      item,
      targetQuantity: wishlistModalItem?.targetQuantity && wishlistModalItem.targetQuantity > 1 ? wishlistModalItem.targetQuantity : 1,
      note: wishlistModalItem?.note || '',
      source: item.utility?.verdictLabel || item.utility?.expansion || wishlistModalItem?.source || '',
      vendorOrLocation: wishlistModalItem?.vendorOrLocation || '',
      isSearchingPicker: false,
    });
  };

  const handleSaveWishlistModal = () => {
    if (!wishlistModalItem || !wishlistModalItem.item) return;
    const { item, targetQuantity, note, source, vendorOrLocation } = wishlistModalItem;
    const updated = addToWishlist(item as any, targetQuantity, note, source, vendorOrLocation);
    setWishlist(updated);
    setWishlistModalItem(null);
    setActiveTab('wishlist');
  };

  const handleRemoveFromWishlist = (itemId: number) => {
    const updated = removeFromWishlist(itemId);
    setWishlist(updated);
  };

  const handleToggleCompleteWishlist = (itemId: number, currentCompleted?: boolean) => {
    const updated = updateWishlistItem(itemId, { isCompleted: !currentCompleted });
    setWishlist(updated);
  };

  const handleAdjustTarget = (itemId: number, delta: number) => {
    const found = wishlist.find((w) => w.id === itemId);
    if (!found) return;
    const newQty = Math.max(1, (found.targetQuantity || 1) + delta);
    const updated = updateWishlistItem(itemId, { targetQuantity: newQty });
    setWishlist(updated);
  };

  // Convert CurrencyExchangeItem to a full FFXIVItem for the inspection modal
  const handleInspectCurrencyItem = (curr: CurrencyExchangeItem) => {
    const convertedItem: FFXIVItem = {
      id: curr.id,
      name: curr.name,
      icon: curr.currencyIcon || 'https://xivapi.com/i/065000/065089.png',
      itemLevel: curr.itemLevel || 710,
      rarity: 'rare',
      category: curr.category === 'Gear' ? 'Gear & Glamour' : curr.category === 'Crafting' ? 'Crafting Material' : 'Miscellany & Salvage',
      description: curr.description,
      stackSize: curr.category === 'Gear' ? 1 : 999,
      canBeHQ: true,
      utility: {
        expansion: 'Dawntrail',
        patchVersion: '7.1',
        verdict: curr.category === 'Gear' ? 'raid_exchange' : 'high_value_craft',
        verdictLabel: `${curr.currencyName} Exchange`,
        verdictReason: `Traded at ${curr.vendorName} in ${curr.zone} (${curr.coordinates}).`,
        marketBoard: {
          isTradable: curr.category !== 'Gear' && !curr.name.includes('Quetzalli'),
          marketEstimateGil: 25000,
          vendorSellPrice: 100,
        },
      },
    };
    onSelectItem(convertedItem);
  };

  // Wishlist statistics and filtering
  const wishlistStats = useMemo(() => {
    let completed = 0;
    wishlist.forEach((item) => {
      const inv = checkInventoryQuantity(item.id, item.name, inventory);
      if (item.isCompleted || (item.targetQuantity > 0 && inv.totalOwned >= item.targetQuantity)) {
        completed++;
      }
    });
    return {
      total: wishlist.length,
      completed,
      inProgress: wishlist.length - completed,
    };
  }, [wishlist, inventory]);

  const filteredWishlist = useMemo(() => {
    if (wishlistFilter === 'all') return wishlist;
    return wishlist.filter((item) => {
      const inv = checkInventoryQuantity(item.id, item.name, inventory);
      const isComp = item.isCompleted || (item.targetQuantity > 0 && inv.totalOwned >= item.targetQuantity);
      if (wishlistFilter === 'completed') return isComp;
      if (wishlistFilter === 'in_progress') return !isComp;
      return true;
    });
  }, [wishlist, wishlistFilter, inventory]);

  // Filtered Cheat Sheet items
  const filteredCurrencyData = useMemo(() => {
    if (selectedCurrencyCat === 'all') return CURRENCY_CHEAT_SHEET_DATA;
    return CURRENCY_CHEAT_SHEET_DATA.filter((cat) => cat.id === selectedCurrencyCat);
  }, [selectedCurrencyCat]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Banner with Sub-Nav */}
      <div
        className={`p-6 rounded-2xl border relative overflow-hidden shadow-md transition-all ${
          isDarkMode
            ? 'bg-gradient-to-r from-[#0C111F] via-[#1E150A] to-[#2B1D0A] border-amber-900/50 backdrop-blur-xl shadow-[0_4px_30px_rgba(245,158,11,0.18)]'
            : 'bg-gradient-to-r from-amber-50 via-yellow-50 to-white border-amber-200'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-bold border tracking-wide ${
                  isDarkMode
                    ? 'bg-amber-950/80 text-amber-300 border-amber-500/40 shadow-[0_0_10px_rgba(245,158,11,0.2)]'
                    : 'bg-amber-500/20 text-amber-700 border-amber-500/30'
                }`}
              >
                Loot Hub & Tracker
              </span>
              <span className={`text-xs ${isDarkMode ? 'text-amber-300/80' : 'text-slate-500'}`}>
                {wishlist.length} Tracked Targets
              </span>
            </div>
            <div>
              <h1 className={`text-xl font-extrabold tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                Loot Database & Farm Tracker
              </h1>
              <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'} mt-0.5 max-w-xl`}>
                Search 40,000+ FFXIV items across all expansions, track your custom farming wishlists with live inventory counts, and reference endgame currency vendors.
              </p>
            </div>
          </div>

          {/* Sub Navigation Segmented Switcher */}
          <div className="flex items-center p-1 rounded-xl bg-[#07090E] border border-amber-950/80 shadow-inner">
            <button
              onClick={() => setActiveTab('wishlist')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'wishlist'
                  ? 'bg-amber-500/25 text-amber-300 border border-amber-500/50 shadow-[0_0_10px_rgba(245,158,11,0.3)] font-bold'
                  : 'text-slate-400 hover:text-amber-200'
              }`}
            >
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400/20" />
              <span>Farm Wishlist</span>
              {wishlist.length > 0 && (
                <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-amber-950 text-amber-300 border border-amber-500/40">
                  {wishlist.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('cheatsheet')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'cheatsheet'
                  ? 'bg-amber-500/25 text-amber-300 border border-amber-500/50 shadow-[0_0_10px_rgba(245,158,11,0.3)] font-bold'
                  : 'text-slate-400 hover:text-amber-200'
              }`}
            >
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span>Currency Cheat Sheet</span>
            </button>

            <button
              onClick={() => setActiveTab('search')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'search'
                  ? 'bg-amber-500/25 text-amber-300 border border-amber-500/50 shadow-[0_0_10px_rgba(245,158,11,0.3)] font-bold'
                  : 'text-slate-400 hover:text-amber-200'
              }`}
            >
              <Search className="w-3.5 h-3.5 text-amber-400" />
              <span>Item Search</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: FARM WISHLIST & TARGETS                                            */}
      {/* ========================================================================= */}
      {activeTab === 'wishlist' && (
        <div className="space-y-6 animate-fade-in">
          {/* Wishlist Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#0B101B]/70 border border-cyan-950/70">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                <Star className="w-4 h-4 fill-amber-400/20" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-100">Personal Farming & Loot Wishlist</h3>
                <p className="text-xs text-slate-400">
                  Tracked items automatically cross-reference your bags, saddlebags, and retainers.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
              {wishlist.length > 0 && (
                <div className="flex items-center gap-1 bg-[#07090E] p-1 rounded-xl border border-cyan-950/80">
                  <button
                    onClick={() => setWishlistFilter('all')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                      wishlistFilter === 'all'
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.2)]'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    All ({wishlistStats.total})
                  </button>
                  <button
                    onClick={() => setWishlistFilter('in_progress')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                      wishlistFilter === 'in_progress'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    In Progress ({wishlistStats.inProgress})
                  </button>
                  <button
                    onClick={() => setWishlistFilter('completed')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                      wishlistFilter === 'completed'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Completed ({wishlistStats.completed})
                  </button>
                </div>
              )}

              <button
                onClick={handleOpenNewGoalModal}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 transition-all shadow-[0_0_10px_rgba(245,158,11,0.15)] shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Goal</span>
              </button>
            </div>
          </div>

          {/* Wishlist Cards Grid */}
          {wishlist.length > 0 ? (
            filteredWishlist.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredWishlist.map((target) => {
                  const invCheck = checkInventoryQuantity(target.id, target.name, inventory);
                  const isComplete = target.isCompleted || (target.targetQuantity > 0 && invCheck.totalOwned >= target.targetQuantity);
                  const progressPct = target.targetQuantity > 0
                    ? Math.min(100, Math.round((invCheck.totalOwned / target.targetQuantity) * 100))
                    : 0;

                  return (
                    <div
                      key={target.id}
                      className={`p-4 rounded-2xl border flex flex-col justify-between space-y-3 transition-all duration-200 shadow-md ${
                        isComplete
                          ? 'bg-emerald-950/20 border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.1)] text-slate-200'
                          : isDarkMode
                          ? 'bg-[#0B101B]/85 border-cyan-950/70 hover:border-cyan-500/50 hover:shadow-[0_0_20px_rgba(6,182,212,0.15)] backdrop-blur-md text-slate-200'
                          : 'bg-white border-slate-200 hover:border-amber-400'
                      }`}
                    >
                    <div>
                      {/* Top Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <FFXIVItemIcon
                            icon={target.icon}
                            name={target.name}
                            itemId={target.id}
                            category={target.category as any}
                            sizeClassName="w-12 h-12"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded border bg-[#07090E] text-slate-400 border-cyan-950/80">
                                iLv {target.itemLevel}
                              </span>
                              <span className="text-[10px] font-medium text-cyan-400">{target.expansion}</span>
                            </div>
                            <h4 className="font-bold text-sm leading-snug truncate text-slate-100" title={target.name}>
                              {target.name}
                            </h4>
                            <p className="text-[11px] truncate text-slate-400">{target.category}</p>
                          </div>
                        </div>

                        {/* Delete & Complete Action Buttons */}
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleToggleCompleteWishlist(target.id, target.isCompleted)}
                            className={`p-1.5 rounded-lg transition-colors ${
                              isComplete
                                ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                                : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/50'
                            }`}
                            title={isComplete ? 'Mark as in progress' : 'Mark as completed'}
                          >
                            <CheckCircle className={`w-4 h-4 ${isComplete ? 'text-emerald-400 fill-emerald-400/20' : ''}`} />
                          </button>

                          <button
                            onClick={() => handleRemoveFromWishlist(target.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
                            title="Remove from Wishlist"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Source & Location Notes */}
                      {(target.source || target.vendorOrLocation) && (
                        <div className="mt-2.5 p-2 rounded-xl bg-[#07090E]/80 border border-cyan-950/60 text-xs space-y-1">
                          {target.source && (
                            <div className="flex items-center gap-1.5 text-slate-300">
                              <Compass className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              <span className="truncate">Source: <strong className="text-slate-100">{target.source}</strong></span>
                            </div>
                          )}
                          {target.vendorOrLocation && (
                            <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
                              <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
                              <span className="truncate">{target.vendorOrLocation}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* User Custom Note */}
                      {target.note && (
                        <p className="text-xs mt-2 italic text-amber-300/90 flex items-center gap-1">
                          <Tag className="w-3 h-3 text-amber-400" />
                          <span>{target.note}</span>
                        </p>
                      )}
                    </div>

                    {/* Progress & Live Inventory Breakdown */}
                    <div className="pt-2 border-t border-cyan-950/60 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400 font-medium">Progress / Target:</span>
                        <div className="flex items-center gap-1.5 font-mono">
                          <span className={invCheck.totalOwned >= target.targetQuantity ? 'text-emerald-400 font-bold' : 'text-slate-200 font-semibold'}>
                            {invCheck.totalOwned}
                          </span>
                          <span className="text-slate-500">/</span>
                          <span className="text-amber-300 font-bold">{target.targetQuantity}</span>
                          <span className="text-[10px] text-slate-400">({progressPct}%)</span>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full h-2 bg-[#07090E] rounded-full overflow-hidden border border-cyan-950/80">
                        <div
                          className={`h-full transition-all duration-300 ${
                            isComplete ? 'bg-emerald-400' : 'bg-gradient-to-r from-cyan-500 to-amber-400'
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>

                      {/* Storage Locations Breakdown */}
                      <div className="flex flex-wrap items-center justify-between gap-1 pt-1">
                        <div className="flex flex-wrap gap-1">
                          {invCheck.breakdown.length > 0 ? (
                            invCheck.breakdown.map((b, idx) => (
                              <span
                                key={idx}
                                className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950/60 border border-cyan-800/40 text-cyan-300 font-mono"
                              >
                                {b.locationName}: {b.count}
                              </span>
                            ))
                          ) : (
                            <span className="text-[10px] text-slate-500 italic">0 in inventory / retainers</span>
                          )}
                        </div>

                        {/* Adjust Target Controls */}
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleAdjustTarget(target.id, -1)}
                            className="w-5 h-5 rounded bg-[#121927] hover:bg-[#1a2336] text-slate-300 text-xs flex items-center justify-center border border-cyan-950/80"
                            title="Decrease target by 1"
                          >
                            -
                          </button>
                          <button
                            onClick={() => handleAdjustTarget(target.id, 1)}
                            className="w-5 h-5 rounded bg-[#121927] hover:bg-[#1a2336] text-slate-300 text-xs flex items-center justify-center border border-cyan-950/80"
                            title="Increase target by 1"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Empty Filter View (when items exist in wishlist but none in selected filter) */
            <div className="p-8 rounded-2xl bg-[#0B101B]/80 border border-cyan-950/80 text-center space-y-3 shadow-md">
              <p className="text-sm font-bold text-slate-200">
                No items match the "{wishlistFilter === 'completed' ? 'Completed' : 'In Progress'}" filter.
              </p>
              <button
                onClick={() => setWishlistFilter('all')}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-cyan-950/80 hover:bg-cyan-900 text-cyan-300 border border-cyan-500/40"
              >
                Show All Goals ({wishlistStats.total})
              </button>
            </div>
          )) : (
            /* Clean Empty State: Informative and uncluttered */
            <div className="p-12 rounded-2xl bg-[#0B101B]/80 border border-cyan-950/80 text-center space-y-3 shadow-lg">
              <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400">
                <Star className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-100">Your Farm Wishlist is Empty</h3>
              <p className="text-xs text-slate-400 leading-relaxed max-w-md mx-auto">
                Use the <strong className="text-amber-400">+ Add Goal</strong> button above to track any in-game item, mount, raid token, or crafting material and monitor progress against your storage in real time.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: CURRENCY & EXCHANGE CHEAT SHEET                                    */}
      {/* ========================================================================= */}
      {activeTab === 'cheatsheet' && (
        <div className="space-y-6 animate-fade-in">
          {/* Currency Category Filter Chips */}
          <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-[#0B101B]/70 border border-cyan-950/70">
            <span className="text-xs text-slate-400 font-semibold flex items-center gap-1.5 mr-1">
              <Filter className="w-3.5 h-3.5 text-cyan-400" />
              <span>Filter Currency:</span>
            </span>

            <button
              onClick={() => setSelectedCurrencyCat('all')}
              className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all ${
                selectedCurrencyCat === 'all'
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50 font-bold'
                  : 'bg-[#07090E] text-slate-400 hover:bg-[#121927] hover:text-slate-200 border border-cyan-950/60'
              }`}
            >
              All Endgame Currencies
            </button>

            {CURRENCY_CHEAT_SHEET_DATA.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCurrencyCat(cat.id)}
                className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all ${
                  selectedCurrencyCat === cat.id
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50 font-bold'
                    : 'bg-[#07090E] text-slate-400 hover:bg-[#121927] hover:text-slate-200 border border-cyan-950/60'
                }`}
              >
                {cat.name.split(' (')[0]}
              </button>
            ))}
          </div>

          {/* Currency Categories and Exchanges List */}
          <div className="space-y-6">
            {filteredCurrencyData.map((cat) => (
              <div
                key={cat.id}
                className="p-5 rounded-2xl bg-[#0B101B]/85 border border-cyan-950/80 shadow-md space-y-4"
              >
                {/* Category Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-cyan-950/60">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-slate-100">{cat.name}</h3>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/40">
                        {cat.badge}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{cat.shortDesc}</p>
                  </div>

                  {cat.capInfo && (
                    <span className="text-[11px] text-amber-300/90 font-mono bg-[#07090E] px-2.5 py-1 rounded-lg border border-cyan-950/80 shrink-0">
                      {cat.capInfo}
                    </span>
                  )}
                </div>

                {/* Exchanges Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {cat.exchanges.map((item) => {
                    const invCheck = checkInventoryQuantity(item.id, item.name, inventory);
                    const isTracked = wishlist.some((w) => w.id === item.id);

                    return (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-xl bg-[#07090E] border border-cyan-950/70 hover:border-cyan-500/50 flex flex-col justify-between space-y-3 transition-all"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-[#121927] text-cyan-400 border border-cyan-950/80">
                                {item.category}
                              </span>
                              <h4 className="font-bold text-xs text-slate-100 mt-1 truncate" title={item.name}>
                                {item.name}
                              </h4>
                            </div>

                            <span className="text-xs font-bold text-amber-400 font-mono bg-amber-950/50 px-2 py-0.5 rounded border border-amber-500/30 shrink-0">
                              {item.costQuantity} {item.currencyName.split(' ')[0]}
                            </span>
                          </div>

                          <p className="text-xs text-slate-400 line-clamp-2">{item.description}</p>

                          {/* Vendor & Location info */}
                          <div className="text-[11px] text-slate-300 space-y-0.5 pt-1">
                            <div className="flex items-center gap-1 text-slate-300">
                              <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                              <span className="truncate">{item.vendorName} — <strong className="text-slate-200">{item.zone}</strong> ({item.coordinates})</span>
                            </div>
                          </div>
                        </div>

                        {/* Bottom Actions & Inventory Count */}
                        <div className="pt-2 border-t border-cyan-950/60 flex items-center justify-between gap-2">
                          <span className="text-[10px] text-slate-400 font-mono">
                            {invCheck.totalOwned > 0 ? (
                              <strong className="text-emerald-400 font-semibold">Owned: {invCheck.totalOwned}</strong>
                            ) : (
                              'Not in bags'
                            )}
                          </span>

                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleInspectCurrencyItem(item)}
                              className="text-[11px] text-slate-400 hover:text-cyan-300 px-2 py-1 rounded hover:bg-slate-800/40 transition-colors"
                            >
                              Details
                            </button>

                            <button
                              onClick={() => handleOpenAddModal(item)}
                              className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg transition-all ${
                                isTracked
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                  : 'bg-cyan-950/80 hover:bg-cyan-900 text-cyan-300 border border-cyan-500/40'
                              }`}
                            >
                              {isTracked ? '✓ Wishlist' : '+ Wishlist'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: ON-DEMAND ITEM SEARCH & ENCYCLOPEDIA (No Dummy Cards Clutter)      */}
      {/* ========================================================================= */}
      {activeTab === 'search' && (
        <div className="space-y-6 animate-fade-in">
          {/* Search Header Bar */}
          <div className="p-5 rounded-2xl bg-[#0B101B]/85 border border-cyan-950/80 space-y-4 shadow-md">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Type any item name to search 40,000+ FFXIV items (e.g. Wings of Resolve, Leather, Holosleeve, Materia)..."
                  className="w-full pl-9 pr-10 py-3 text-xs sm:text-sm rounded-xl border outline-none transition-all bg-[#07090E] border-cyan-950/80 focus:border-cyan-400/80 focus:shadow-[0_0_15px_rgba(6,182,212,0.25)] text-slate-200 placeholder-slate-500"
                  autoFocus
                />
                <Search className="w-4 h-4 absolute left-3 top-3.5 text-cyan-400" />
                {isSearchingOnline ? (
                  <Loader2 className="w-4 h-4 absolute right-3 top-3.5 text-cyan-400 animate-spin" />
                ) : searchQuery.trim().length >= 2 ? (
                  <span className="absolute right-3 top-3 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-cyan-950/80 border border-cyan-800/40 text-cyan-300">
                    Live
                  </span>
                ) : null}
              </div>

              {/* Expansion Selector */}
              <div className="flex items-center gap-2 text-xs shrink-0">
                <span className="text-slate-400">Expansion:</span>
                <select
                  value={selectedExpansion}
                  onChange={(e) => setSelectedExpansion(e.target.value)}
                  className="px-3 py-2 rounded-xl text-xs font-semibold border outline-none bg-[#07090E] border-cyan-950/80 focus:border-cyan-500 text-slate-200"
                >
                  {EXPANSIONS.map((exp) => (
                    <option key={exp} value={exp}>
                      {exp}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-cyan-950/60">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all ${
                    selectedCategory === cat
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50 shadow-[0_0_10px_rgba(6,182,212,0.25)] font-bold'
                      : 'bg-[#07090E] text-slate-400 hover:bg-[#121927] hover:text-slate-200 border border-cyan-950/60'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Search Content Results OR Clean Landing State */}
          {searchQuery.trim().length >= 2 ? (
            <div>
              <div className="flex items-center justify-between mb-3 text-xs text-slate-400">
                <span>
                  Found <strong className="text-cyan-300">{filteredSearchResults.length}</strong> items matching "{searchQuery}"
                </span>
              </div>

              {filteredSearchResults.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredSearchResults.map((item) => {
                    const isTracked = wishlist.some((w) => w.id === item.id);
                    const invCheck = checkInventoryQuantity(item.id, item.name, inventory);

                    return (
                      <div
                        key={item.id}
                        onClick={() => onSelectItem(item)}
                        className="p-4 rounded-2xl border cursor-pointer flex flex-col justify-between space-y-3 transition-all duration-200 shadow-md bg-[#0B101B]/85 border-cyan-950/70 hover:border-cyan-500/50 hover:shadow-[0_0_20px_rgba(6,182,212,0.15)] backdrop-blur-md text-slate-200"
                      >
                        <div>
                          <div className="flex items-start gap-3">
                            <FFXIVItemIcon
                              icon={item.icon}
                              name={item.name}
                              itemId={item.id}
                              category={item.category}
                              sizeClassName="w-12 h-12"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded border bg-[#07090E] text-slate-400 border-cyan-950/80">
                                  iLv {item.itemLevel}
                                </span>
                                <span className="text-[10px] font-medium text-cyan-400">
                                  {item.utility?.expansion || getExpansionAndPatchForItem(item.name, item.itemLevel).expansion}
                                </span>
                              </div>
                              <h3 className="font-bold text-sm leading-snug truncate text-slate-100 hover:text-cyan-300 transition-colors">
                                {item.name}
                              </h3>
                              <p className="text-[11px] truncate text-slate-400 mt-0.5">{item.category}</p>
                            </div>
                          </div>

                          <p className="text-xs mt-2.5 line-clamp-2 text-slate-400">
                            {item.description}
                          </p>
                        </div>

                        {/* Verdict Box */}
                        <div className="p-2.5 rounded-xl border text-xs bg-cyan-950/40 border-cyan-500/40 text-cyan-300">
                          <span className="font-bold block text-[11px]">{item.utility.verdictLabel}</span>
                          <span className="text-[11px] opacity-85 line-clamp-1 mt-0.5">{item.utility.verdictReason}</span>
                        </div>

                        {/* Bottom Actions */}
                        <div className="pt-2 border-t border-cyan-950/60 flex items-center justify-between">
                          <span className="text-[11px] font-mono text-slate-400">
                            {invCheck.totalOwned > 0 ? (
                              <span className="text-emerald-400 font-semibold">In Bags: {invCheck.totalOwned}</span>
                            ) : item.utility.marketBoard?.isTradable ? (
                              `~${(item.utility.marketBoard.marketEstimateGil || 15000).toLocaleString()} Gil`
                            ) : (
                              'Untradable'
                            )}
                          </span>

                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenAddModal(item);
                              }}
                              className={`text-xs font-semibold px-2.5 py-1 rounded-lg transition-colors ${
                                isTracked
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                  : 'bg-cyan-950/80 hover:bg-cyan-900 text-cyan-300 border border-cyan-500/40'
                              }`}
                            >
                              {isTracked ? '✓ Tracked' : '+ Wishlist'}
                            </button>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectItem(item);
                              }}
                              className="text-xs font-semibold px-2.5 py-1 rounded-lg text-cyan-400 hover:text-cyan-300 hover:bg-cyan-950/40 transition-colors"
                            >
                              Details →
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-12 text-center rounded-2xl bg-[#0B101B]/80 border border-cyan-950/80 space-y-2">
                  <p className="text-sm font-bold text-slate-200">No items found for "{searchQuery}"</p>
                  <p className="text-xs text-slate-400">Try searching for a different keyword or checking your spelling.</p>
                </div>
              )}
            </div>
          ) : (
            /* Clean Search Landing State */
            <div className="p-12 rounded-2xl bg-[#0B101B]/80 border border-cyan-950/80 text-center space-y-4 shadow-lg">
              <div className="max-w-md mx-auto space-y-2">
                <div className="w-12 h-12 rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mx-auto text-cyan-400">
                  <Search className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-100">Live Item Search</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Type at least 2 characters in the search box above to search 40,000+ items across all Final Fantasy XIV expansions.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD / EDIT WISHLIST TARGET DIALOG (Portaled to document.body)      */}
      {/* ========================================================================= */}
      {wishlistModalItem && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md animate-fade-in app-no-drag"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <div
            className="relative w-full max-w-4xl max-h-[88vh] min-h-[440px] rounded-2xl bg-[#0B101B] border border-cyan-500/50 shadow-[0_0_60px_rgba(6,182,212,0.3)] flex flex-col overflow-hidden my-auto app-no-drag"
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 shrink-0 p-4 sm:p-5 border-b border-cyan-950/80 bg-[#07090E]/90">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                  <Star className="w-5 h-5 fill-amber-400/20" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-base text-slate-100 truncate">
                    {wishlistModalItem.isSearchingPicker || !wishlistModalItem.item
                      ? 'Select In-Game Item to Track'
                      : 'Configure Farming Goal'}
                  </h3>
                  <p className="text-xs text-slate-400 truncate">
                    {wishlistModalItem.isSearchingPicker || !wishlistModalItem.item
                      ? 'Search verified in-game items across Final Fantasy XIV'
                      : (wishlistModalItem.item as any)?.name}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setWishlistModalItem(null)}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800/50 transition-colors text-base shrink-0"
              >
                ✕
              </button>
            </div>

            {/* Modal Body: STEP 1 - SELECT IN-GAME ITEM */}
            {(wishlistModalItem.isSearchingPicker || !wishlistModalItem.item) ? (
              <div className="flex-1 min-h-0 flex flex-col p-4 sm:p-5 overflow-hidden">
                {/* Search Bar */}
                <div className="relative shrink-0 mb-3">
                  <Search className="absolute left-4 top-3 w-4 h-4 text-cyan-400" />
                  <input
                    type="text"
                    value={modalSearchQuery}
                    onChange={(e) => setModalSearchQuery(e.target.value)}
                    placeholder="Search 40,000+ items (e.g. Wings of Ruin, Totem, Whistle, Leather, Ingot, Materia)..."
                    className="w-full pl-11 pr-10 py-2.5 rounded-xl text-sm font-semibold bg-[#07090E] border border-cyan-950/80 focus:border-cyan-400 text-slate-100 outline-none placeholder:text-slate-500 transition-colors shadow-inner"
                    autoFocus
                  />
                  {modalSearchQuery && (
                    <button
                      onClick={() => setModalSearchQuery('')}
                      className="absolute right-3.5 top-2.5 text-slate-400 hover:text-white text-xs p-1"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Search Results Header */}
                <div className="flex items-center justify-between text-xs font-bold text-slate-400 shrink-0 mb-2 px-0.5">
                  <span>
                    {modalSearchQuery.trim().length >= 2
                      ? `Search Results (${modalSearchResults.length})`
                      : 'Search for an item to set as a goal'}
                  </span>
                  {isModalSearching && (
                    <span className="flex items-center gap-1.5 text-cyan-400 font-mono text-xs">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Searching FFXIV database...
                    </span>
                  )}
                </div>

                {/* Search Results Scrollable List */}
                <div className="flex-1 min-h-0 overflow-y-auto pr-1">
                  {modalSearchQuery.trim().length >= 2 ? (
                    modalSearchResults.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pb-2">
                        {modalSearchResults.map((item) => {
                          const inv = checkInventoryQuantity(item.id, item.name, inventory);
                          return (
                            <button
                              key={item.id}
                              onClick={() => handleSelectGoalItem(item)}
                              className="w-full p-3 rounded-xl bg-[#07090E]/90 hover:bg-[#121927] border border-cyan-950/80 hover:border-cyan-500/50 flex items-center justify-between gap-3 text-left transition-all group shadow-sm hover:shadow-[0_0_15px_rgba(6,182,212,0.15)]"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <FFXIVItemIcon
                                  icon={item.icon}
                                  name={item.name}
                                  itemId={item.id}
                                  category={item.category as any}
                                  sizeClassName="w-10 h-10 shrink-0"
                                />
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-slate-100 group-hover:text-cyan-300 truncate transition-colors">
                                    {item.name}
                                  </p>
                                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400 flex-wrap mt-0.5">
                                    <span className="text-amber-400 font-mono">iLvl {item.itemLevel}</span>
                                    <span>•</span>
                                    <span className="truncate max-w-[130px]">{item.category}</span>
                                    {(() => {
                                      const exp = item.utility?.expansion || getExpansionAndPatchForItem(item.name, item.itemLevel).expansion;
                                      return exp ? (
                                        <>
                                          <span>•</span>
                                          <span className="text-cyan-400">{exp}</span>
                                        </>
                                      ) : null;
                                    })()}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {inv.totalOwned > 0 ? (
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-500/40">
                                    {inv.totalOwned} owned
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono text-slate-500 bg-slate-900 border border-slate-800">
                                    0 in bags
                                  </span>
                                )}
                                <span className="text-xs text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity font-bold">
                                  Select →
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : !isModalSearching ? (
                      <div className="p-8 text-center rounded-xl bg-[#07090E]/60 border border-cyan-950/60 text-xs text-slate-400 space-y-2 my-auto">
                        <p className="font-bold text-slate-200 text-sm">No in-game items found for "{modalSearchQuery}"</p>
                        <p className="text-slate-400">
                          Search for Mount Whistles, Totems, Savage Books, Vouchers, or Crafting Reagents.
                        </p>
                      </div>
                    ) : null
                  ) : (
                    <div className="p-10 text-center rounded-xl bg-[#07090E]/40 border border-cyan-950/40 text-xs text-slate-400 space-y-2 my-auto">
                      <Search className="w-8 h-8 mx-auto text-slate-500 mb-1" />
                      <h4 className="text-slate-200 font-bold text-sm">Search 40,000+ Items</h4>
                      <p className="text-slate-400 max-w-md mx-auto">
                        Type any item name in the box above to find and set your farming target.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Modal Body: STEP 2 - CONFIGURE TARGET QUANTITY & NOTES */
              <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
                {/* Selected Item Summary Card */}
                {wishlistModalItem.item && (() => {
                  const item = wishlistModalItem.item as FFXIVItem;
                  const inv = checkInventoryQuantity(item.id, item.name, inventory);
                  return (
                    <div className="p-4 rounded-xl bg-[#07090E] border border-cyan-500/40 flex items-center justify-between gap-4 shadow-inner">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <FFXIVItemIcon
                          icon={item.icon}
                          name={item.name}
                          itemId={item.id}
                          category={item.category as any}
                          sizeClassName="w-12 h-12 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-cyan-300 truncate">
                            {item.name}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5 flex-wrap">
                            <span className="text-amber-400 font-mono font-bold">iLvl {item.itemLevel || 710}</span>
                            <span>•</span>
                            <span>{item.category || 'Miscellany'}</span>
                            <span>•</span>
                            <span className="text-slate-300 font-mono">ID: {item.id}</span>
                          </div>
                          {/* Live Inventory Status */}
                          <div className="mt-1.5 flex items-center gap-2 text-xs">
                            <span className={`font-semibold ${inv.totalOwned > 0 ? 'text-emerald-400' : 'text-slate-400'}`}>
                              📦 Currently in Storage: <strong className="font-mono">{inv.totalOwned}</strong> owned
                            </span>
                            {inv.breakdown && inv.breakdown.length > 0 && (
                              <span className="text-[11px] text-slate-500">
                                ({inv.breakdown.map((b) => `${b.locationName}: ${b.count}`).join(', ')})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() =>
                          setWishlistModalItem({
                            ...wishlistModalItem,
                            isSearchingPicker: true,
                          })
                        }
                        className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-cyan-950/80 hover:bg-cyan-900 text-cyan-300 border border-cyan-500/40 transition-colors shrink-0"
                      >
                        Change Item
                      </button>
                    </div>
                  );
                })()}

                {/* 2-Column Inputs Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Target Quantity Input & Presets */}
                  <div className="p-4 rounded-xl bg-[#07090E]/80 border border-cyan-950/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-slate-200">
                        Target Farming Quantity: <span className="text-amber-400">*</span>
                      </label>
                      <span className="text-[11px] text-slate-400">
                        Goal for tracker
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          setWishlistModalItem({
                            ...wishlistModalItem,
                            targetQuantity: Math.max(1, (wishlistModalItem.targetQuantity || 1) - 1),
                          })
                        }
                        className="w-10 h-10 rounded-xl bg-[#121927] border border-cyan-950/80 hover:border-cyan-500 text-slate-200 font-bold flex items-center justify-center text-base transition-colors"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={9999}
                        value={wishlistModalItem.targetQuantity}
                        onChange={(e) =>
                          setWishlistModalItem({
                            ...wishlistModalItem,
                            targetQuantity: Math.max(1, parseInt(e.target.value) || 1),
                          })
                        }
                        className="flex-1 px-3 py-2 rounded-xl text-center text-base font-mono font-bold bg-[#0B101B] border border-cyan-950/80 focus:border-cyan-400 text-slate-100 outline-none"
                      />
                      <button
                        onClick={() =>
                          setWishlistModalItem({
                            ...wishlistModalItem,
                            targetQuantity: Math.min(9999, (wishlistModalItem.targetQuantity || 1) + 1),
                          })
                        }
                        className="w-10 h-10 rounded-xl bg-[#121927] border border-cyan-950/80 hover:border-cyan-500 text-slate-200 font-bold flex items-center justify-center text-base transition-colors"
                      >
                        +
                      </button>
                    </div>

                    {/* Preset Shortcuts */}
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[11px] text-slate-400 font-semibold">Quick Presets:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { label: '1x (Mount/Gear)', val: 1 },
                          { label: '4x (Gear)', val: 4 },
                          { label: '8x (Books)', val: 8 },
                          { label: '10x (Materia)', val: 10 },
                          { label: '20x (Crafting)', val: 20 },
                          { label: '99x (EX Totems)', val: 99 },
                          { label: '100x (Vouchers)', val: 100 },
                          { label: '500x (Mount Vouchers)', val: 500 },
                        ].map((preset) => (
                          <button
                            key={preset.val}
                            onClick={() =>
                              setWishlistModalItem({
                                ...wishlistModalItem,
                                targetQuantity: preset.val,
                              })
                            }
                            className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold transition-colors ${
                              wishlistModalItem.targetQuantity === preset.val
                                ? 'bg-amber-500/30 text-amber-300 border border-amber-500/60 shadow-[0_0_8px_rgba(245,158,11,0.2)]'
                                : 'bg-[#121927] text-slate-400 hover:text-slate-200 border border-cyan-950/80'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Notes and Location */}
                  <div className="p-4 rounded-xl bg-[#07090E]/80 border border-cyan-950/80 space-y-3">
                    {/* Personal Note / Purpose */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-200">
                        Personal Note / Purpose (Optional):
                      </label>
                      <input
                        type="text"
                        value={wishlistModalItem.note}
                        onChange={(e) =>
                          setWishlistModalItem({
                            ...wishlistModalItem,
                            note: e.target.value,
                          })
                        }
                        placeholder="e.g., Exchange 99 Totems for Wings of Ruin Mount whistle..."
                        className="w-full px-3.5 py-2 rounded-xl text-xs bg-[#0B101B] border border-cyan-950/80 focus:border-cyan-400 text-slate-200 outline-none placeholder:text-slate-600"
                      />
                    </div>

                    {/* Source / Location */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-200">
                        Source / Vendor Location (Optional):
                      </label>
                      <input
                        type="text"
                        value={wishlistModalItem.source}
                        onChange={(e) =>
                          setWishlistModalItem({
                            ...wishlistModalItem,
                            source: e.target.value,
                          })
                        }
                        placeholder="e.g., Worqor Lar Dor (Zoraal Ja Extreme) - Uah'shepya in Tuliyollal..."
                        className="w-full px-3.5 py-2 rounded-xl text-xs bg-[#0B101B] border border-cyan-950/80 focus:border-cyan-400 text-slate-200 outline-none placeholder:text-slate-600"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Modal Footer Actions */}
            <div className="flex items-center justify-between gap-2 p-3 sm:p-4 px-4 sm:px-5 border-t border-cyan-950/80 bg-[#07090E]/90 shrink-0">
              {wishlistModalItem.item && wishlistModalItem.isSearchingPicker ? (
                <button
                  onClick={() =>
                    setWishlistModalItem({
                      ...wishlistModalItem,
                      isSearchingPicker: false,
                    })
                  }
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-cyan-300 hover:text-cyan-200"
                >
                  ← Keep Selected Item
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setWishlistModalItem(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-slate-200"
                >
                  Cancel
                </button>
                {wishlistModalItem.item && !wishlistModalItem.isSearchingPicker && (
                  <button
                    onClick={handleSaveWishlistModal}
                    className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.3)] transition-all"
                  >
                    <Star className="w-4 h-4 fill-slate-950/30" />
                    <span>Save to Farm Wishlist</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
