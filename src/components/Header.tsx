import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  UserCheck,
  Minus,
  Square,
  Copy,
  X,
  ArrowUpCircle,
  Search,
  Crown,
  Menu,
  ArrowUpRight,
  Loader2,
  Database,
  Package,
} from 'lucide-react';
import {
  FFXIVItem,
  InventoryLocationFilter,
  InventorySlot,
  LodestoneCharacter,
} from '../types/ffxiv';
import { AppReleaseInfo } from '../services/updateService';
import { formatJobName } from '../utils/jobHelper';
import { getStorageContainersMeta, loadRetainerNames } from '../services/storageService';
import { searchFFXIVItemsOnline } from '../services/ffxivApiService';
import { shouldShowItemLevel } from '../utils/itemClassificationHelper';
import { prewarmItemInspector } from '../utils/itemInspectorPrewarm';
import { FFXIVItemIcon } from './FFXIVItemIcon';

interface HeaderProps {
  character: LodestoneCharacter;
  inventory?: InventorySlot[];
  equippedTitle?: string;
  onNavigateToTitles?: () => void;
  onNavigateToGear?: () => void;
  onNavigateToInventory?: () => void;
  onNavigateToGlamour?: () => void;
  onSelectLocation?: (loc: InventoryLocationFilter) => void;
  onQuickJumpSlot?: (slot: InventorySlot) => void;
  onSelectItem?: (item: FFXIVItem, slot: InventorySlot | null, fromItemLookup?: boolean) => void;
  onOpenShareCard?: () => void;
  onOpenItemLookup?: () => void;
  releaseInfo?: AppReleaseInfo | null;
  onOpenUpdateModal?: () => void;
  isMobileNavOpen?: boolean;
  onToggleMobileNav?: () => void;
  onCloseMobileNav?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  character,
  inventory = [],
  equippedTitle,
  onNavigateToTitles,
  onNavigateToGear,
  onNavigateToInventory,
  onNavigateToGlamour,
  onSelectLocation,
  onQuickJumpSlot,
  onSelectItem,
  onOpenShareCard,
  onOpenItemLookup,
  releaseInfo,
  onOpenUpdateModal,
  isMobileNavOpen = false,
  onToggleMobileNav,
  onCloseMobileNav,
}) => {
  const [isMaximized, setIsMaximized] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const isElectron = typeof window !== 'undefined' && Boolean((window as any).electronAPI?.isElectron);

  // Global Unified Search State (In Your Storage + Live XIVAPI v2 Catalog)
  const [quickSearch, setQuickSearch] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [catalogResults, setCatalogResults] = useState<FFXIVItem[]>([]);
  const [isSearchingCatalog, setIsSearchingCatalog] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const prewarmTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isElectron && (window as any).electronAPI?.isMaximized) {
      (window as any).electronAPI.isMaximized().then((max: boolean) => {
        setIsMaximized(max);
      });
    }

    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [isElectron]);

  // Close quick-jump dropdown on outside click
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  const { retainerItems } = useMemo(
    () => getStorageContainersMeta(inventory),
    [inventory]
  );

  const savedRetainerNames = useMemo(() => loadRetainerNames(), [inventory]);

  const locationLabelMap = useMemo(() => {
    const map: Record<string, string> = {
      inventory_1: 'Bag 1',
      inventory_2: 'Bag 2',
      inventory_3: 'Bag 3',
      inventory_4: 'Bag 4',
      saddlebag: 'Chocobo Saddlebag',
      armory_chest: 'Armoury Chest',
      glamour_dresser: 'Glamour Dresser',
      armoire: 'Armoire',
      fc_chest: 'Free Company Chest',
    };
    Object.entries(savedRetainerNames).forEach(([k, v]) => {
      if (k.startsWith('retainer_') && typeof v === 'string' && v.trim()) {
        map[k] = v.trim();
      }
    });
    retainerItems.forEach((r) => {
      if (r.label) map[r.id] = r.label;
    });
    return map;
  }, [savedRetainerNames, retainerItems]);

  const quickSearchResults = useMemo(() => {
    const q = quickSearch.trim().toLowerCase();
    if (!q) {
      return {
        matches: [] as { slot: InventorySlot; containerLabel: string; slotTag: string; score: number }[],
        totalCount: 0,
        containerCount: 0,
      };
    }

    const allMatches: { slot: InventorySlot; containerLabel: string; slotTag: string; score: number }[] = [];
    const distinctLocs = new Set<string>();

    for (const slot of inventory) {
      if (!slot || !slot.item || !slot.item.name || slot.itemId <= 0 || slot.quantity <= 0) continue;
      const nameLower = slot.item.name.toLowerCase();
      const catLower = (slot.item.category || '').toLowerCase();
      const retName =
        slot.retainerName &&
        !slot.retainerName.includes('Span<') &&
        !slot.retainerName.includes('System.') &&
        slot.retainerName.toLowerCase() !== 'null'
          ? slot.retainerName.trim()
          : '';
      const containerLabel =
        slot.location === 'retainer_equipped'
          ? slot.containerLabel?.trim() ||
            (retName ? `${retName} (Equipped)` : 'Retainer (Equipped)')
          : retName ||
            locationLabelMap[slot.location] ||
            (slot.location.startsWith('retainer_')
              ? `Retainer ${slot.location.replace('retainer_', '')}`
              : slot.location);

      const matchesName = nameLower.includes(q);
      const matchesCat = !matchesName && catLower.includes(q);
      if (!matchesName && !matchesCat) continue;

      let score = 3;
      if (nameLower === q) score = 0;
      else if (nameLower.startsWith(q)) score = 1;
      else if (matchesName) score = 2;

      const slotTag =
        (slot.location === 'armory_chest' || slot.location === 'retainer_equipped') && slot.armorySlot
          ? slot.armorySlot
          : typeof slot.slotIndex === 'number'
            ? `Slot #${slot.slotIndex + 1}`
            : '';

      distinctLocs.add(
        slot.location === 'retainer_equipped' ? slot.retainerId || slot.location : slot.location
      );
      allMatches.push({ slot, containerLabel, slotTag, score });
    }

    allMatches.sort((a, b) => {
      if (a.score !== b.score) return a.score - b.score;
      if (b.slot.quantity !== a.slot.quantity) return b.slot.quantity - a.slot.quantity;
      return a.slot.item.name.localeCompare(b.slot.item.name);
    });

    return {
      matches: allMatches.slice(0, 30),
      totalCount: allMatches.length,
      containerCount: distinctLocs.size,
    };
  }, [quickSearch, inventory, locationLabelMap]);

  useEffect(() => {
    return () => {
      if (prewarmTimerRef.current !== null) {
        window.clearTimeout(prewarmTimerRef.current);
      }
    };
  }, []);

  // Debounced Live XIVAPI v2 Catalog Search when typing >= 2 characters
  useEffect(() => {
    const trimmed = quickSearch.trim();
    if (!isSearchOpen || trimmed.length < 2) {
      setCatalogResults([]);
      setIsSearchingCatalog(false);
      return;
    }

    let cancelled = false;
    setIsSearchingCatalog(true);
    const timer = window.setTimeout(async () => {
      try {
        const results = await searchFFXIVItemsOnline(trimmed);
        if (!cancelled) {
          setCatalogResults(results);
        }
      } catch (err) {
        console.warn('Unified XIVAPI catalog search failed:', err);
      } finally {
        if (!cancelled) {
          setIsSearchingCatalog(false);
        }
      }
    }, 240);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [quickSearch, isSearchOpen]);

  const ownedLookupSets = useMemo(() => {
    const ids = new Set<number>();
    const names = new Set<string>();
    for (const slot of inventory) {
      if (!slot || slot.quantity <= 0) continue;
      if (slot.itemId > 0) ids.add(slot.itemId);
      if (slot.item?.id > 0) ids.add(slot.item.id);
      const rawName = (slot.item?.name || '').replace(/\s*\(hq\)\s*$/i, '').trim().toLowerCase();
      if (rawName) names.add(rawName);
    }
    return { ids, names };
  }, [inventory]);

  const unownedCatalogResults = useMemo(() => {
    if (quickSearch.trim().length < 2) return [];
    return catalogResults
      .filter((item) => {
        if (!item || !item.name) return false;
        if (item.id > 0 && ownedLookupSets.ids.has(item.id)) return false;
        const cleanName = item.name.replace(/\s*\(hq\)\s*$/i, '').trim().toLowerCase();
        if (cleanName && ownedLookupSets.names.has(cleanName)) return false;
        return true;
      })
      .slice(0, 20);
  }, [catalogResults, ownedLookupSets, quickSearch]);

  const handleInspectOwnedResult = (slot: InventorySlot) => {
    setIsSearchOpen(false);
    onCloseMobileNav?.();
    onSelectItem?.(slot.item, slot, false);
  };

  const handleInspectCatalogResult = (item: FFXIVItem) => {
    setIsSearchOpen(false);
    onCloseMobileNav?.();
    onSelectItem?.(item, null, true);
  };

  const schedulePrewarm = (item: FFXIVItem) => {
    if (prewarmTimerRef.current !== null) {
      window.clearTimeout(prewarmTimerRef.current);
    }
    prewarmTimerRef.current = window.setTimeout(() => {
      prewarmItemInspector(item);
    }, 75);
  };

  const cancelPrewarm = () => {
    if (prewarmTimerRef.current !== null) {
      window.clearTimeout(prewarmTimerRef.current);
      prewarmTimerRef.current = null;
    }
  };

  const handleMinimize = () => {
    if (isElectron && (window as any).electronAPI?.minimizeWindow) {
      (window as any).electronAPI.minimizeWindow();
    }
  };

  const handleMaximize = () => {
    if (isElectron && (window as any).electronAPI?.maximizeWindow) {
      (window as any).electronAPI.maximizeWindow();
      setIsMaximized(!isMaximized);
    } else {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    }
  };

  const handleClose = () => {
    if (isElectron && (window as any).electronAPI?.closeWindow) {
      (window as any).electronAPI.closeWindow();
    }
  };

  return (
    <header
      id="app-header"
      className="border-b sticky top-0 z-40 transition-all duration-200 bg-[#12202E]/95 border-[rgba(148,197,233,0.22)] text-slate-100 backdrop-blur-xl shadow-[0_6px_28px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(148,197,233,0.08)] select-none app-drag-region"
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
    >
      {/* Top Main Navigation & Window Bar - 98px Header Bar with Safe Filigree Clearance */}
      <div
        className="w-full h-[98px] min-h-[98px] px-4 pt-2.5 pb-1.5 flex items-center justify-between gap-4 overflow-visible relative app-drag-region"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        {/* Left Column: App Branding & Badges (cleared from top-left diamond corner filigree) */}
        <div className="flex items-center gap-3 min-w-0 shrink-0 pl-4">
          {onToggleMobileNav && (
            <button
              id="mobile-nav-drawer-toggle"
              type="button"
              onClick={onToggleMobileNav}
              aria-label={isMobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={isMobileNavOpen}
              className="app-no-drag lg:hidden p-1.5 rounded-lg border border-[rgba(148,197,233,0.22)] bg-[#101C28]/95 hover:bg-[#172838] hover:border-cyan-400/50 text-slate-300 hover:text-cyan-200 transition-colors shrink-0 cursor-pointer"
              style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
            >
              {isMobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          )}
          <div
            id="brand-logo"
            className="relative w-[72px] h-[72px] rounded-lg overflow-hidden border border-amber-400/25 bg-[#0D1721] flex items-center justify-center shrink-0"
          >
            <img
              src="./icons/logo.png?v=2"
              alt="Eorzea Loot Ledger"
              className="w-full h-full object-cover block scale-[1.35] brightness-[0.82] contrast-[1.18]"
              referrerPolicy="no-referrer"
              onError={(e) => {
                const img = e.currentTarget;
                if (!img.dataset.fallbackApplied) {
                  img.dataset.fallbackApplied = '1';
                  img.src = './icon.png?v=2';
                }
              }}
            />
            {/* Centered Internal Aetheryte Crystal Glow Overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 m-auto w-11 h-14 rounded-full bg-[radial-gradient(circle,rgba(125,211,252,0.85)_0%,rgba(56,189,248,0.45)_45%,transparent_75%)] blur-[5px] mix-blend-screen animate-aether-crystal-glow"
            />
          </div>
          <div className="h-[72px] flex flex-col justify-center gap-0.5 min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="font-display text-[22px] lg:text-[26px] font-bold tracking-wider leading-none bg-gradient-to-r from-cyan-300 via-slate-100 to-amber-300 bg-clip-text text-transparent whitespace-nowrap">
                Eorzea Loot Ledger
              </h1>
              {releaseInfo?.hasUpdate && onOpenUpdateModal && (
                <button
                  id="header-update-available-btn"
                  type="button"
                  onClick={onOpenUpdateModal}
                  className="app-no-drag inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/60 shadow-[0_0_10px_rgba(251,191,36,0.3)] transition-all cursor-pointer flex-shrink-0"
                  style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
                  title={`Update v${releaseInfo.version} is available! Click to view patch notes & download.`}
                >
                  <ArrowUpCircle className="w-3 h-3 text-amber-300" />
                  <span className="hidden xl:inline">Update</span>
                  <span className="font-sans">v{releaseInfo.version}</span>
                </button>
              )}
            </div>
            <p className="font-sans text-[13px] font-medium text-slate-400 leading-snug hidden lg:block truncate">
              FFXIV Loot, Utility & Lodestone Inventory Tracker
            </p>
          </div>
        </div>

        {/* Center Column: Unified Global Search Bar (Owned Storage + Live XIVAPI v2 Catalog) */}
        <div className="flex-1 flex items-center justify-center min-w-[180px] max-w-[540px]">
          <div
            ref={searchBoxRef}
            className="app-no-drag relative w-full"
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          >
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none shrink-0" />
              <input
                ref={searchInputRef}
                id="header-global-quick-find"
                type="text"
                value={quickSearch}
                onChange={(e) => {
                  setQuickSearch(e.target.value);
                  setIsSearchOpen(e.target.value.trim().length > 0);
                }}
                onFocus={() => {
                  if (quickSearch.trim().length > 0) setIsSearchOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    if (isSearchOpen) {
                      setIsSearchOpen(false);
                    } else if (quickSearch) {
                      setQuickSearch('');
                    }
                    searchInputRef.current?.blur();
                  } else if (e.key === 'Enter') {
                    if (quickSearchResults.matches.length > 0) {
                      e.preventDefault();
                      handleInspectOwnedResult(quickSearchResults.matches[0].slot);
                    } else if (unownedCatalogResults.length > 0) {
                      e.preventDefault();
                      handleInspectCatalogResult(unownedCatalogResults[0]);
                    }
                  }
                }}
                placeholder="Search all items"
                aria-label="Search all items"
                className="w-full h-10 pl-10 pr-9 rounded-full text-xs sm:text-[13px] bg-[#101C28]/95 border border-[rgba(148,197,233,0.25)] text-slate-100 placeholder:text-slate-400/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_2px_10px_rgba(0,0,0,0.28)] backdrop-blur-md focus:outline-none focus:border-cyan-400/70 focus:ring-1 focus:ring-cyan-400/30 transition-all select-text"
              />
              {isSearchingCatalog ? (
                <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin absolute right-8 top-1/2 -translate-y-1/2 pointer-events-none" />
              ) : null}
              {quickSearch && (
                <button
                  type="button"
                  aria-label="Clear global item search"
                  onClick={() => {
                    setQuickSearch('');
                    setIsSearchOpen(false);
                    setCatalogResults([]);
                    searchInputRef.current?.focus();
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Unified 2-Section Dropdown: In Your Storage + FFXIV Item Database (Unowned / Catalog) */}
            {isSearchOpen && quickSearch.trim().length > 0 && (
              <div
                role="listbox"
                aria-label="Unified storage and FFXIV item database search results"
                className="absolute left-1/2 -translate-x-1/2 w-[min(560px,calc(100vw-2rem))] min-w-[420px] top-full mt-2 z-50 rounded-xl border border-cyan-500/45 bg-[#12202E]/98 backdrop-blur-xl shadow-[0_18px_48px_rgba(0,0,0,0.8)] overflow-hidden"
              >
                <div className="px-3.5 py-2 border-b border-[rgba(148,197,233,0.18)] bg-[#101C28] flex items-center justify-between text-[10.5px] font-medium text-slate-400">
                  <span>
                    {quickSearchResults.totalCount} in storage
                    {quickSearch.trim().length >= 2 && (
                      <>
                        {' • '}
                        {isSearchingCatalog && unownedCatalogResults.length === 0
                          ? 'searching XIVAPI v2...'
                          : `${unownedCatalogResults.length} in FFXIV catalog`}
                      </>
                    )}
                  </span>
                  <span className="font-sans text-slate-400">Click to open Item Details</span>
                </div>

                <div className="max-h-[430px] overflow-y-auto themed-select-scroll">
                  {/* Section 1: In Your Storage */}
                  <div>
                    <div className="sticky top-0 z-10 px-3.5 py-1.5 bg-[#0F1B27]/95 backdrop-blur-md border-b border-[rgba(148,197,233,0.16)] flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider uppercase text-emerald-300">
                        <Package className="w-3 h-3 text-emerald-400" />
                        In Your Storage
                      </span>
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] font-sans font-semibold tabular-nums bg-emerald-500/15 text-emerald-200 border border-emerald-400/35">
                        {quickSearchResults.totalCount}
                      </span>
                    </div>

                    {quickSearchResults.matches.length > 0 ? (
                      <div className="divide-y divide-slate-800/45">
                        {quickSearchResults.matches.map(({ slot, containerLabel, slotTag }) => {
                          const isRetainerEquipped = slot.location === 'retainer_equipped';
                          const isRetainer = slot.location.startsWith('retainer_') && !isRetainerEquipped;
                          const isGlamour = slot.location === 'glamour_dresser' || slot.location === 'armoire';
                          const locBadgeClass = isRetainerEquipped
                            ? 'bg-violet-500/15 text-violet-200 border-violet-400/35'
                            : isRetainer
                            ? 'bg-amber-500/15 text-amber-200 border-amber-400/35'
                            : isGlamour
                            ? 'bg-rose-500/15 text-rose-200 border-rose-400/35'
                            : 'bg-sky-500/15 text-sky-200 border-sky-400/35';
                          return (
                            <button
                              key={`qf-${slot.id}`}
                              type="button"
                              role="option"
                              aria-selected={false}
                              onMouseEnter={() => schedulePrewarm(slot.item)}
                              onMouseLeave={cancelPrewarm}
                              onClick={() => handleInspectOwnedResult(slot)}
                              className="w-full px-3 py-2 flex items-center gap-3 text-left hover:bg-cyan-500/12 transition-colors cursor-pointer group"
                            >
                              <div className="w-9 h-9 shrink-0 rounded-lg overflow-hidden border border-emerald-400/60 bg-[#0F1B26]">
                                <FFXIVItemIcon
                                  icon={slot.item.icon}
                                  name={slot.item.name}
                                  itemId={slot.itemId}
                                  category={slot.item.category}
                                  isHQ={slot.isHQ}
                                  showHQBadge={false}
                                  flush
                                  sizeClassName="w-full h-full"
                                  roundedClassName="rounded-none"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="text-xs font-semibold text-slate-100 group-hover:text-cyan-200 truncate">
                                    {slot.item.name}
                                  </span>
                                  {slot.isHQ && (
                                    <span className="px-1 py-0 rounded bg-emerald-950/90 text-emerald-200 border border-emerald-400/60 text-[9px] font-bold font-sans shrink-0">
                                      HQ
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 text-[10.5px] mt-0.5 min-w-0">
                                  <span
                                    className={`inline-flex items-center px-1.5 py-[0.5px] rounded border font-medium truncate ${locBadgeClass}`}
                                  >
                                    {containerLabel}
                                    {slotTag ? ` • ${slotTag}` : ''}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="px-2 py-0.5 rounded-md bg-[#101C28] border border-[rgba(148,197,233,0.24)] text-[11px] font-sans font-bold text-amber-300 tabular-nums">
                                  ×{slot.quantity.toLocaleString()}
                                </span>
                                <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-300 transition-colors" />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="px-3.5 py-3 text-xs text-slate-400">
                        No matching items currently in your synced storage.
                      </div>
                    )}
                  </div>

                  {/* Section 2: FFXIV Item Database (Unowned / Catalog) */}
                  <div className="border-t border-[rgba(148,197,233,0.2)]">
                    <div className="sticky top-0 z-10 px-3.5 py-1.5 bg-[#0F1B27]/95 backdrop-blur-md border-b border-[rgba(148,197,233,0.16)] flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider uppercase text-cyan-300">
                        <Database className="w-3 h-3 text-cyan-400" />
                        FFXIV Item Database (Unowned / Catalog)
                      </span>
                      {isSearchingCatalog ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-cyan-300">
                          <Loader2 className="w-3 h-3 animate-spin" />
                          Searching
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] font-sans font-semibold tabular-nums bg-cyan-500/15 text-cyan-200 border border-cyan-400/35">
                          {unownedCatalogResults.length}
                        </span>
                      )}
                    </div>

                    {quickSearch.trim().length < 2 ? (
                      <div className="px-3.5 py-3 text-xs text-slate-400">
                        Type at least 2 characters to search the live XIVAPI v2 item database.
                      </div>
                    ) : isSearchingCatalog && unownedCatalogResults.length === 0 ? (
                      <div className="px-3.5 py-4 flex items-center justify-center gap-2 text-xs text-slate-300">
                        <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                        <span>Searching XIVAPI v2 database...</span>
                      </div>
                    ) : unownedCatalogResults.length > 0 ? (
                      <div className="divide-y divide-slate-800/45">
                        {unownedCatalogResults.map((item) => {
                          const showIlvl = shouldShowItemLevel(
                            item.itemLevel,
                            item.category,
                            item.name,
                            item.equipLevel,
                            item.description
                          );
                          const catLabel =
                            item.uiCategory && item.uiCategory !== item.category
                              ? `${item.category} • ${item.uiCategory}`
                              : item.category;
                          return (
                            <button
                              key={`cat-${item.id}`}
                              type="button"
                              role="option"
                              aria-selected={false}
                              onMouseEnter={() => schedulePrewarm(item)}
                              onMouseLeave={cancelPrewarm}
                              onClick={() => handleInspectCatalogResult(item)}
                              className="w-full px-3 py-2 flex items-center gap-3 text-left hover:bg-cyan-500/12 transition-colors cursor-pointer group"
                            >
                              <div className="w-9 h-9 shrink-0 rounded-lg overflow-hidden border border-sky-400/55 bg-[#0F1B26]">
                                <FFXIVItemIcon
                                  icon={item.icon}
                                  name={item.name}
                                  itemId={item.id}
                                  category={item.category}
                                  showHQBadge={false}
                                  flush
                                  sizeClassName="w-full h-full"
                                  roundedClassName="rounded-none"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="text-xs font-semibold text-slate-100 group-hover:text-cyan-200 truncate">
                                    {item.name}
                                  </span>
                                  {showIlvl && (
                                    <span className="px-1.5 py-[0.5px] rounded bg-sky-950/80 text-sky-200 border border-sky-400/45 text-[9.5px] font-sans font-semibold shrink-0">
                                      iLvl {item.itemLevel}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10.5px] text-slate-400 truncate mt-0.5">
                                  {catLabel}
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="text-[10px] font-medium text-cyan-300/80 group-hover:text-cyan-200">
                                  Inspect
                                </span>
                                <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-300 transition-colors" />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="px-3.5 py-3 text-xs text-slate-400">
                        No unowned catalog items matched &ldquo;{quickSearch.trim()}&rdquo;.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Character Nameplate & Window Controls (shrink-0, vertically centered inside 98px header) */}
        <div className="flex items-center justify-end gap-2.5 shrink-0 pr-1 mt-0.5">
          {/* Ornate Gold-Trimmed Top-Right Character Plaque */}
          {(() => {
            const hasCharacter = Boolean(character?.name && character.name.trim());
            const levelNum = Number(character.activeJob?.level);
            const jobText = character.activeJob?.name
              ? `${levelNum > 0 ? `Level ${Math.floor(levelNum)} ` : ''}${formatJobName(character.activeJob.name)}`
              : 'Adventurer';
            const serverText = character.server
              ? `${character.server}${character.datacenter ? ` [${character.datacenter}]` : ''}`
              : 'Lodestone Synced';

            const CyanEdgeGem: React.FC<{ className: string }> = ({ className }) => (
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                className={`pointer-events-none absolute w-3 h-3 z-20 drop-shadow-[0_0_5px_rgba(34,211,238,0.85)] ${className}`}
              >
                <polygon points="8,1 15,8 8,15 1,8" fill="#12202E" stroke="#C8A96E" strokeWidth="1.2" />
                <polygon points="8,3 8,8 3,8" fill="#CFFAFE" />
                <polygon points="8,3 13,8 8,8" fill="#22D3EE" />
                <polygon points="8,8 13,8 8,13" fill="#0891B2" />
                <polygon points="8,8 8,13 3,8" fill="#06B6D4" />
              </svg>
            );

            return (
              <div
                id="character-sync-btn"
                role={onNavigateToGear ? 'button' : undefined}
                tabIndex={onNavigateToGear ? 0 : undefined}
                onClick={onNavigateToGear}
                onKeyDown={onNavigateToGear ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onNavigateToGear();
                  }
                } : undefined}
                className={`app-no-drag relative h-[68px] flex items-center gap-3 px-3.5 py-2 rounded-[5px] bg-gradient-to-b from-[#152338]/95 via-[#0E182A]/95 to-[#09111E]/98 border border-[#C8A96E]/80 shadow-[0_6px_22px_rgba(0,0,0,0.68),inset_0_0_0_1px_rgba(34,211,238,0.28),inset_0_1px_0_rgba(255,255,255,0.08)] text-slate-100 shrink-0 transition-all ${
                  onNavigateToGear ? 'hover:border-[#E6CE9A] hover:shadow-[0_6px_24px_rgba(34,211,238,0.18),inset_0_0_0_1px_rgba(34,211,238,0.42)] cursor-pointer' : ''
                }`}
                style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
                title={onNavigateToGear ? 'View Gear & Upgrades' : undefined}
              >
                {/* Stepped Brushed-Gold Corner Brackets + Inner Cyan Corner Hairlines */}
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="pointer-events-none absolute -top-[3px] -left-[3px] w-4 h-4 z-10">
                  <path d="M2 16V6L6 2H16" stroke="#D9BE87" strokeWidth="1.5" />
                  <path d="M5 14V7.5L7.5 5H14" stroke="#22D3EE" strokeWidth="0.9" strokeOpacity="0.6" />
                </svg>
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="pointer-events-none absolute -top-[3px] -right-[3px] w-4 h-4 z-10">
                  <path d="M18 16V6L14 2H4" stroke="#D9BE87" strokeWidth="1.5" />
                  <path d="M15 14V7.5L12.5 5H6" stroke="#22D3EE" strokeWidth="0.9" strokeOpacity="0.6" />
                </svg>
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="pointer-events-none absolute -bottom-[3px] -left-[3px] w-4 h-4 z-10">
                  <path d="M2 4V14L6 18H16" stroke="#D9BE87" strokeWidth="1.5" />
                  <path d="M5 6V12.5L7.5 15H14" stroke="#22D3EE" strokeWidth="0.9" strokeOpacity="0.6" />
                </svg>
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="pointer-events-none absolute -bottom-[3px] -right-[3px] w-4 h-4 z-10">
                  <path d="M18 4V14L14 18H4" stroke="#D9BE87" strokeWidth="1.5" />
                  <path d="M15 6V12.5L12.5 15H6" stroke="#22D3EE" strokeWidth="0.9" strokeOpacity="0.6" />
                </svg>

                {/* 4 Cardinal Faceted Aether Cyan Diamond Gems on Plaque Edges (clear below outer window cyan rail) */}
                <CyanEdgeGem className="-top-[6px] left-1/2 -translate-x-1/2" />
                <CyanEdgeGem className="-bottom-[6px] left-1/2 -translate-x-1/2" />
                <CyanEdgeGem className="-left-[6px] top-1/2 -translate-y-1/2" />
                <CyanEdgeGem className="-right-[6px] top-1/2 -translate-y-1/2" />

                {hasCharacter ? (
                  <>
                    {/* Square Avatar inside Clean Gold-and-Teal Frame (no inner diamonds) */}
                    <div className="relative w-[52px] h-[52px] shrink-0 p-[2px] rounded-[3px] bg-gradient-to-br from-[#0F2A2E] via-[#0B1C24] to-[#08151B] border border-[#C8A96E]/90 shadow-[0_0_10px_rgba(45,212,191,0.2)]">
                      <img
                        src={character.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(character.name)}`}
                        alt={character.name}
                        className="w-full h-full rounded-[2px] object-cover bg-[#07090E]"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(character.name)}`;
                        }}
                      />
                      {/* Clean Double-Line Gold-and-Teal Bezel Overlay */}
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 48 48"
                        fill="none"
                        className="pointer-events-none absolute -inset-[3px] w-[calc(100%+6px)] h-[calc(100%+6px)] z-10 overflow-visible"
                      >
                        <rect x="3" y="3" width="42" height="42" rx="2.5" stroke="#C8A96E" strokeWidth="1.4" />
                        <rect x="4.5" y="4.5" width="39" height="39" rx="1.5" stroke="#2DD4BF" strokeWidth="0.75" strokeOpacity="0.65" />
                      </svg>
                    </div>

                    {/* 3-Line Stacked Character Identity */}
                    <div className="text-left flex flex-col justify-center min-w-0 shrink-0">
                      <div className="font-bold text-[15px] leading-tight text-white truncate max-w-[200px]">
                        {character.name}
                      </div>
                      <div className="text-xs leading-snug font-medium text-slate-200 truncate">
                        {jobText}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs leading-snug text-slate-400 truncate">
                        <span className="truncate">{serverText}</span>
                        {onNavigateToTitles && equippedTitle && (
                          <button
                            id="header-equipped-title-badge"
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onNavigateToTitles();
                            }}
                            onKeyDown={(e) => {
                              e.stopPropagation();
                            }}
                            title={`Equipped Title: ${equippedTitle} — Open Titles & Achievements`}
                            className="hidden 2xl:inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded border text-[9px] font-medium transition-colors whitespace-nowrap shrink-0 max-w-[115px] cursor-pointer bg-amber-950/35 border-[#C8A96E]/45 text-[#FDE68A] hover:bg-amber-500/20 hover:border-[#E6CE9A]"
                          >
                            <Crown className="w-2.5 h-2.5 shrink-0 text-[#E6CE9A]" />
                            <span className="truncate">{equippedTitle}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Integrated Share Card Button */}
                    {onOpenShareCard && (
                      <button
                        id="header-share-card-btn"
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenShareCard();
                        }}
                        onKeyDown={(e) => {
                          e.stopPropagation();
                        }}
                        title="Generate & export Character Completion Summary Card"
                        className="app-no-drag inline-flex items-center justify-center ml-0.5 px-3.5 py-1.5 rounded-[5px] border border-cyan-300/35 bg-[#1B2B42]/85 hover:bg-[#233957] hover:border-cyan-300/70 text-xs font-medium text-slate-100 hover:text-cyan-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_6px_rgba(0,0,0,0.45)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
                      >
                        Share Card
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <div className="w-[52px] h-[52px] rounded-[4px] border border-[#C8A96E]/60 bg-cyan-950/50 flex items-center justify-center shrink-0 text-cyan-300">
                      <UserCheck className="w-5 h-5" />
                    </div>
                    <div className="text-left min-w-0 pr-1">
                      <div className="font-bold text-[15px] text-slate-100 leading-tight">
                        Link Character
                      </div>
                      <div className="text-xs leading-snug text-slate-400 truncate">
                        Sync Lodestone or Dalamud
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })()}

          {/* Desktop / Window Controls */}
          <div
            id="app-window-controls"
            className="flex items-center shrink-0 h-9 rounded-lg overflow-hidden app-no-drag border border-[rgba(148,197,233,0.2)] bg-[#101C28]/90 select-none"
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          >
            {/* Minimize */}
            <button
              id="titlebar-minimize-btn"
              onClick={handleMinimize}
              className="app-no-drag w-9 h-full flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 active:bg-slate-700/80 transition-colors cursor-pointer"
              style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
              title="Minimize Window"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            {/* Maximize / Restore */}
            <button
              id="titlebar-maximize-btn"
              onClick={handleMaximize}
              className="app-no-drag w-9 h-full flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 active:bg-slate-700/80 transition-colors border-l border-slate-800/60 cursor-pointer"
              style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
              title={isMaximized || isFullscreen ? 'Restore Window' : 'Maximize Window'}
            >
              {isMaximized || isFullscreen ? (
                <Copy className="w-3 h-3 rotate-180" />
              ) : (
                <Square className="w-3 h-3" />
              )}
            </button>

            {/* Close / Exit */}
            <button
              id="titlebar-close-btn"
              onClick={handleClose}
              className="app-no-drag w-9 h-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-red-600 active:bg-red-700 transition-colors border-l border-slate-800/60 group cursor-pointer"
              style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
              title="Close Application"
            >
              <X className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
