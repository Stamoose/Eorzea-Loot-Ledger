import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Search, X, Loader2 } from 'lucide-react';
import { FFXIVItem, InventorySlot } from '../types/ffxiv';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { searchFFXIVItemsOnline, getExpansionAndPatchForItem } from '../services/ffxivApiService';
import { shouldShowItemLevel, getRetiredItemInfo } from '../utils/itemClassificationHelper';
import { checkInventoryQuantity } from '../utils/wishlistManager';
import { ThemedSelect } from './ThemedSelect';
import { prewarmItemInspector } from '../utils/itemInspectorPrewarm';
import type { AppTabId } from './SideNav';
import { getTabModalGlowPreset } from '../utils/modalThemeGlow';

interface ItemLookupModalProps {
  isOpen: boolean;
  onClose: () => void;
  inventory: InventorySlot[];
  onSelectItem: (item: FFXIVItem) => void;
  activeSectionTab?: AppTabId;
  isDarkMode: boolean;
}

const CATEGORIES = [
  'All Categories',
  'Gear & Glamour',
  'Housing & Furnishing',
  'Music & Orchestrion',
  'Raid Totem & Token',
  'Relic Weapon Material',
  'Crafting Material',
  'Custom Delivery & Quest',
  'Currency & Scrip',
  'Miscellany & Salvage',
];

const EXPANSIONS = [
  'All Expansions',
  'Dawntrail',
  'Endwalker',
  'Shadowbringers',
  'Stormblood',
  'Heavensward',
  'A Realm Reborn',
];

export const ItemLookupModal: React.FC<ItemLookupModalProps> = ({
  isOpen,
  onClose,
  inventory,
  onSelectItem,
  activeSectionTab,
  isDarkMode,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [selectedExpansion, setSelectedExpansion] = useState('All Expansions');
  const [onlineResults, setOnlineResults] = useState<FFXIVItem[]>([]);
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const prewarmTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (prewarmTimerRef.current !== null) {
        window.clearTimeout(prewarmTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setOnlineResults([]);
      setIsSearchingOnline(false);
      return;
    }

    let cancelled = false;
    setIsSearchingOnline(true);
    const timeout = window.setTimeout(async () => {
      try {
        const results = await searchFFXIVItemsOnline(trimmed);
        if (!cancelled) {
          setOnlineResults(results);
        }
      } catch (err) {
        console.warn('Online item search failed:', err);
      } finally {
        if (!cancelled) {
          setIsSearchingOnline(false);
        }
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [searchQuery, isOpen]);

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

  if (!isOpen || typeof document === 'undefined') return null;

  const modalGlow = getTabModalGlowPreset(activeSectionTab);

  return createPortal(
    <div
      id="global-item-lookup-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Item Lookup"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md animate-fade-in app-no-drag"
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
    >
      <div className="relative w-full max-w-5xl pointer-events-none">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-10 sm:-inset-12 rounded-[44px] blur-3xl opacity-85 ${modalGlow.radialBgClass}`}
        />
        <div
          className={`pointer-events-auto relative z-10 w-full max-h-[88vh] flex flex-col rounded-2xl border overflow-hidden ${
            isDarkMode
              ? `bg-[#07090E]/95 text-slate-100 ${modalGlow.cardBorderClass} ${modalGlow.cardShadowClass}`
              : `bg-white text-slate-900 ${modalGlow.lightBorderClass} ${modalGlow.lightShadowClass}`
          }`}
        >
          {/* Header */}
          <div
            className={`flex items-center justify-between gap-3 px-5 py-4 border-b ${
              isDarkMode ? `${modalGlow.headerBgClass} ${modalGlow.headerBorderClass}` : 'border-slate-200 bg-slate-50'
            }`}
          >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center shrink-0">
              <Search className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-slate-100 leading-tight">
                Item Lookup
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Search 40,000+ FFXIV items across all expansions, check owned quantities, and inspect market utility.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Item Lookup"
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Compact Filter Bar */}
        <div className="p-4 border-b border-cyan-950/60 bg-[#0B101B]/75 flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-cyan-400" />
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Type any item name (e.g. Wings of Resolve, Leather, Holosleeve, Materia)..."
              className="w-full pl-9 pr-14 py-2 text-xs sm:text-sm rounded-xl border outline-none transition-all bg-[#07090E] border-cyan-950/80 focus:border-cyan-400/80 focus:shadow-[0_0_15px_rgba(6,182,212,0.2)] text-slate-200 placeholder-slate-500"
            />
            {isSearchingOnline ? (
              <Loader2 className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-cyan-400 animate-spin" />
            ) : searchQuery.trim().length >= 2 ? (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-cyan-950/80 border border-cyan-800/40 text-cyan-300">
                Live
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            <ThemedSelect
              ariaLabel="Filter by Expansion"
              accentColor="teal"
              value={selectedExpansion}
              onChange={setSelectedExpansion}
              triggerClassName="py-2 font-semibold"
              options={EXPANSIONS.map((exp) => ({ value: exp, label: exp }))}
            />

            <ThemedSelect
              ariaLabel="Filter by Category"
              accentColor="teal"
              value={selectedCategory}
              onChange={setSelectedCategory}
              triggerClassName="py-2 font-semibold"
              options={CATEGORIES.map((cat) => ({ value: cat, label: cat }))}
            />
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {searchQuery.trim().length >= 2 ? (
            <>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>
                  Found <strong className="text-cyan-300">{filteredSearchResults.length}</strong> items matching "{searchQuery}"
                </span>
              </div>

              {filteredSearchResults.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {filteredSearchResults.map((item) => {
                    const invCheck = checkInventoryQuantity(item.id, item.name, inventory);
                    const retiredInfo = getRetiredItemInfo(item.name, {
                      category: item.category,
                      uiCategory: item.uiCategory,
                      itemLevel: item.itemLevel,
                      equipSlotCategory: item.equipSlotCategory,
                      unobtainable: item.unobtainable ?? item.utility?.unobtainable,
                      retiredPatch: item.retiredPatch ?? item.utility?.retiredPatch,
                    });
                    return (
                      <div
                        key={item.id}
                        onMouseEnter={() => {
                          if (prewarmTimerRef.current !== null) {
                            window.clearTimeout(prewarmTimerRef.current);
                          }
                          prewarmTimerRef.current = window.setTimeout(() => {
                            prewarmItemInspector(item);
                          }, 75);
                        }}
                        onMouseLeave={() => {
                          if (prewarmTimerRef.current !== null) {
                            window.clearTimeout(prewarmTimerRef.current);
                            prewarmTimerRef.current = null;
                          }
                        }}
                        onClick={() => onSelectItem(item)}
                        className="p-3.5 rounded-2xl border cursor-pointer flex flex-col justify-between space-y-2.5 transition-all duration-200 shadow-md bg-[#0B101B]/85 border-cyan-950/70 hover:border-cyan-500/50 hover:shadow-[0_0_20px_rgba(6,182,212,0.15)] text-slate-200"
                      >
                        <div>
                          <div className="flex items-start gap-3">
                            <div className="flex flex-col items-center gap-1 shrink-0">
                              <FFXIVItemIcon
                                icon={item.icon}
                                name={item.name}
                                itemId={item.id}
                                category={item.category}
                                sizeClassName="w-11 h-11"
                              />
                              {shouldShowItemLevel(item.itemLevel, item.category, item.name) && (
                                <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded border bg-[#07090E] text-indigo-300 border-indigo-500/40 whitespace-nowrap">
                                  ilvl {item.itemLevel}
                                </span>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <span className="text-[10px] font-medium text-cyan-400 block mb-0.5 truncate">
                                {item.utility?.expansion || getExpansionAndPatchForItem(item.name, item.itemLevel).expansion}
                                {item.utility?.patchVersion ? ` · Patch ${item.utility.patchVersion}` : ''}
                              </span>
                              <h3 className="font-bold text-sm leading-snug truncate text-slate-100 hover:text-cyan-300 transition-colors" title={item.name}>
                                {item.name}
                              </h3>
                              <p className="text-[11px] truncate text-slate-400 mt-0.5">
                                {item.uiCategory && item.uiCategory !== item.category
                                  ? `${item.category} · ${item.uiCategory}`
                                  : item.category}
                                {retiredInfo && (
                                  <span className="ml-1.5 text-rose-300 font-semibold">
                                    · Legacy ({retiredInfo.retiredPatch === 'Legacy' ? 'Retired' : `Patch ${retiredInfo.retiredPatch}`})
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>

                          {item.description && (
                            <p className="text-xs mt-2 line-clamp-3 text-slate-300/90 leading-relaxed" title={item.description}>
                              {item.description}
                            </p>
                          )}
                        </div>

                        <div className="p-2 rounded-xl border text-xs bg-cyan-950/40 border-cyan-500/40 text-cyan-300">
                          <span className="font-bold block text-[11px] truncate" title={item.utility.verdictLabel}>
                            {item.utility.verdictLabel}
                          </span>
                          <span className="text-[11px] opacity-90 line-clamp-2 mt-0.5 leading-snug" title={item.utility.verdictReason}>
                            {item.utility.verdictReason}
                          </span>
                        </div>

                        <div className="pt-2 border-t border-cyan-950/60 flex items-center justify-between">
                          <span
                            className="text-[11px] font-mono text-slate-400 truncate max-w-[180px]"
                            title={
                              invCheck.totalOwned > 0
                                ? invCheck.breakdown.map((b) => `${b.locationName}: ${b.count}`).join(', ')
                                : undefined
                            }
                          >
                            {invCheck.totalOwned > 0 ? (
                              <span className="text-emerald-400 font-semibold">
                                In Storage: {invCheck.totalOwned}
                                {invCheck.breakdown.length > 0 && (
                                  <span className="text-emerald-300/80 font-normal">
                                    {' '}· {invCheck.breakdown[0].locationName}
                                    {invCheck.breakdown.length > 1 ? ` +${invCheck.breakdown.length - 1}` : ''}
                                  </span>
                                )}
                              </span>
                            ) : item.utility.marketBoard?.isTradable && !item.utility?.isUntradable ? (
                              item.utility.marketBoard.isLiveUniversalis &&
                              (item.utility.marketBoard.marketEstimateGil || 0) > 0
                                ? `~${item.utility.marketBoard.marketEstimateGil.toLocaleString()} Gil`
                                : 'Market Tradable'
                            ) : (
                              'Untradable'
                            )}
                          </span>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectItem(item);
                            }}
                            className="text-xs font-semibold px-2.5 py-1 rounded-lg text-cyan-400 hover:text-cyan-300 hover:bg-cyan-950/40 transition-colors cursor-pointer"
                          >
                            Details →
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-10 text-center rounded-2xl bg-[#0B101B]/80 border border-cyan-950/80 space-y-2">
                  <p className="text-sm font-bold text-slate-200">
                    {isSearchingOnline ? 'Searching Eorzean database...' : `No items found for "${searchQuery}"`}
                  </p>
                  {!isSearchingOnline && (
                    <p className="text-xs text-slate-400">
                      Try searching for a different keyword or broadening your expansion/category filter.
                    </p>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="p-12 rounded-2xl bg-[#0B101B]/80 border border-cyan-950/80 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mx-auto text-cyan-400">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-100">Global Item Lookup</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                Type at least 2 characters above to search 40,000+ Final Fantasy XIV items, check live ownership in your synced bags, and open full item details from anywhere in the app.
              </p>
            </div>
          )}
        </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
