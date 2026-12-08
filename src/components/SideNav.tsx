import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  Layers,
  Shield,
  Award,
  Swords,
  Coins,
  Compass,
  Shirt,
  PieChart,
  ChevronDown,
  ChevronRight,
  Users,
  User,
  Feather,
  Archive,
  Search,
  X,
  ArrowUpRight,
  ScrollText,
  Crown,
  Flag,
  Dices,
  RefreshCw,
} from 'lucide-react';
import { FFXIVItem, InventoryLocationFilter, InventorySlot, StorageLocation } from '../types/ffxiv';
import { RelayConnectionStatus } from '../types/relay';
import { getStorageContainersMeta, loadRetainerNames } from '../services/storageService';
import { FFXIVItemIcon } from './FFXIVItemIcon';

export type AppTabId =
  | 'inventory'
  | 'gear'
  | 'relic_planner'
  | 'raid_gear'
  | 'encyclopedia'
  | 'compendium'
  | 'field_ops'
  | 'gold_saucer'
  | 'quests'
  | 'glamour'
  | 'titles'
  | 'analytics';

interface SideNavProps {
  inventory: InventorySlot[];
  activeTab: AppTabId;
  setActiveTab: (tab: AppTabId) => void;
  selectedLocation: InventoryLocationFilter;
  onSelectLocation: (loc: InventoryLocationFilter) => void;
  onQuickJumpSlot?: (slot: InventorySlot) => void;
  onSelectItem?: (item: FFXIVItem, slot: InventorySlot) => void;
  onOpenLiveRelay?: () => void;
  onReconnectRelay?: () => void;
  isBridgePollingPaused?: boolean;
  isBridgeReconnecting?: boolean;
  relayStatus?: RelayConnectionStatus;
  isGameRunning?: boolean;
  isPluginOutdated?: boolean;
  connectedPluginVersion?: string;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

interface NavTabItem {
  id: AppTabId;
  domId: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
  hoverClass: string;
  activeIconClass: string;
  idleIconClass: string;
  badgeText?: string;
  badgeActiveClass?: string;
  badgeIdleClass?: string;
}

const BAG_MAX_SLOTS = 35;
const SADDLEBAG_MAX_SLOTS = 70;
const RETAINER_MAX_SLOTS = 175;
const ARMOURY_MAX_SLOTS = 700;

function getCapacityPillClasses(
  used: number,
  max: number,
  isSelected: boolean,
  accent: 'sky' | 'teal'
): string {
  const isFull = max > 0 && used >= max;
  const isNearFull = max > 0 && !isFull && used / max >= 0.85;

  if (isFull) {
    return 'bg-rose-500/20 text-rose-200 border border-rose-400/60 shadow-[0_0_6px_rgba(244,63,94,0.2)] font-semibold';
  }
  if (isNearFull) {
    return 'bg-amber-500/20 text-amber-200 border border-amber-400/55 font-semibold';
  }
  if (isSelected) {
    return accent === 'sky'
      ? 'bg-sky-950/90 text-sky-200 border border-sky-500/40'
      : 'bg-teal-950/90 text-teal-200 border border-teal-500/40';
  }
  return 'bg-[#0B101B]/80 text-slate-400 border border-slate-800/70';
}

const SideNavComponent: React.FC<SideNavProps> = ({
  inventory,
  activeTab,
  setActiveTab,
  selectedLocation,
  onSelectLocation,
  onQuickJumpSlot,
  onSelectItem,
  onOpenLiveRelay,
  onReconnectRelay,
  isBridgePollingPaused = false,
  isBridgeReconnecting = false,
  relayStatus = 'disconnected',
  isGameRunning = false,
  isPluginOutdated = false,
  connectedPluginVersion = '',
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const isRelayConnected =
    isGameRunning && (relayStatus === 'in_game_active' || relayStatus === 'simulated');
  const totalItemsCount = inventory.reduce((acc, curr) => acc + curr.quantity, 0);
  const [quickSearch, setQuickSearch] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!isMobileOpen || !onCloseMobile) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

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

  const { bagItems, retainerItems, armoryItem } = useMemo(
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
    if (!q) return { matches: [] as { slot: InventorySlot; containerLabel: string; slotTag: string; score: number }[], totalCount: 0, containerCount: 0 };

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

      distinctLocs.add(slot.location === 'retainer_equipped' ? (slot.retainerId || slot.location) : slot.location);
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

  const [isBagsOpen, setIsBagsOpen] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('eorzea_nav_bags_open');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const toggleBagsOpen = (next?: boolean) => {
    setIsBagsOpen((prev) => {
      const val = typeof next === 'boolean' ? next : !prev;
      try {
        localStorage.setItem('eorzea_nav_bags_open', String(val));
      } catch {}
      return val;
    });
  };

  // Auto-expand the storage tree if a bag or retainer is activated externally (e.g., Quick Jump)
  useEffect(() => {
    if (activeTab !== 'inventory') return;
    if (
      selectedLocation.startsWith('retainer_') ||
      selectedLocation === 'all_retainers' ||
      selectedLocation === 'all_character_bags' ||
      selectedLocation.startsWith('inventory_') ||
      selectedLocation === 'saddlebag' ||
      selectedLocation === 'armory_chest'
    ) {
      setIsBagsOpen(true);
    }
  }, [activeTab, selectedLocation]);

  const isRetainerLocationActive =
    activeTab === 'inventory' &&
    (selectedLocation === 'all_retainers' || selectedLocation.startsWith('retainer_'));
  const isPersonalBagLocationActive =
    activeTab === 'inventory' &&
    selectedLocation !== 'all_retainers' &&
    !selectedLocation.startsWith('retainer_');

  const personalBagsTotalCount = bagItems.reduce((sum, b) => sum + b.count, 0) + armoryItem.count;
  const personalBagsMaxTotal = BAG_MAX_SLOTS * 4 + SADDLEBAG_MAX_SLOTS + ARMOURY_MAX_SLOTS; // 910
  const retainersTotalCount = retainerItems.reduce((sum, r) => sum + r.count, 0);
  const retainersMaxTotal = retainerItems.length > 0 ? retainerItems.length * RETAINER_MAX_SLOTS : 1575;

  const secondaryNavItems: NavTabItem[] = [
    {
      id: 'gear',
      domId: 'nav-tab-gear',
      label: 'Gear & Upgrades',
      icon: Shield,
      activeClass:
        'bg-cyan-500/20 text-cyan-300 border border-cyan-400/50 shadow-[0_0_14px_rgba(34,211,238,0.28)]',
      hoverClass: 'text-slate-400 hover:text-cyan-300 hover:bg-slate-800/45 border border-transparent',
      activeIconClass: 'text-cyan-400',
      idleIconClass: 'text-cyan-400',
    },
    {
      id: 'relic_planner',
      domId: 'nav-tab-relic-planner',
      label: 'Relic Weapon & Tool Planner',
      icon: Award,
      activeClass:
        'bg-purple-500/20 text-purple-300 border border-purple-400/50 shadow-[0_0_12px_rgba(168,85,247,0.28)]',
      hoverClass: 'text-slate-400 hover:text-purple-300 hover:bg-slate-800/45 border border-transparent',
      activeIconClass: 'text-purple-400',
      idleIconClass: 'text-purple-400',
    },
    {
      id: 'raid_gear',
      domId: 'nav-tab-raid-gear',
      label: 'Raid Gear & Tokens',
      icon: Swords,
      activeClass:
        'bg-indigo-500/20 text-indigo-300 border border-indigo-400/50 shadow-[0_0_12px_rgba(99,102,241,0.28)]',
      hoverClass: 'text-slate-400 hover:text-indigo-300 hover:bg-slate-800/45 border border-transparent',
      activeIconClass: 'text-indigo-400',
      idleIconClass: 'text-indigo-400',
    },
    {
      id: 'encyclopedia',
      domId: 'nav-tab-encyclopedia',
      label: 'Currency Exchange',
      icon: Coins,
      activeClass:
        'bg-amber-500/20 text-amber-300 border border-amber-400/50 shadow-[0_0_12px_rgba(245,158,11,0.25)]',
      hoverClass: 'text-slate-400 hover:text-amber-300 hover:bg-slate-800/45 border border-transparent',
      activeIconClass: 'text-amber-400',
      idleIconClass: 'text-amber-400',
    },
    {
      id: 'compendium',
      domId: 'nav-tab-compendium',
      label: 'Duty Loot & Collectibles',
      icon: Compass,
      activeClass:
        'bg-cyan-500/20 text-cyan-200 border border-cyan-400/55 shadow-[0_0_12px_rgba(34,211,238,0.24)]',
      hoverClass: 'text-slate-400 hover:text-cyan-300 hover:bg-slate-800/45 border border-transparent',
      activeIconClass: 'text-cyan-400',
      idleIconClass: 'text-cyan-400',
    },
    {
      id: 'field_ops',
      domId: 'nav-tab-field-ops',
      label: 'Field Operations',
      icon: Flag,
      activeClass:
        'bg-lime-950/35 text-lime-400 border border-lime-500/40 shadow-[0_0_12px_rgba(132,204,22,0.16)] shadow-lime-500/10',
      hoverClass: 'text-slate-400 hover:text-lime-400 hover:bg-slate-800/45 border border-transparent',
      activeIconClass: 'text-lime-400',
      idleIconClass: 'text-lime-400',
    },
    {
      id: 'gold_saucer',
      domId: 'nav-tab-gold-saucer',
      label: 'Triple Triad & Gold Saucer',
      icon: Dices,
      activeClass:
        'bg-fuchsia-950/35 text-fuchsia-400 border border-fuchsia-500/40 shadow-[0_0_12px_rgba(217,70,239,0.16)] shadow-fuchsia-500/10',
      hoverClass: 'text-slate-400 hover:text-fuchsia-400 hover:bg-slate-800/45 border border-transparent',
      activeIconClass: 'text-fuchsia-400',
      idleIconClass: 'text-fuchsia-400',
    },
    {
      id: 'quests',
      domId: 'nav-tab-quests',
      label: 'Quest Progression',
      icon: ScrollText,
      activeClass:
        'bg-sky-500/20 text-sky-200 border border-sky-400/55 shadow-[0_0_12px_rgba(56,189,248,0.24)]',
      hoverClass: 'text-slate-400 hover:text-sky-300 hover:bg-slate-800/45 border border-transparent',
      activeIconClass: 'text-sky-400',
      idleIconClass: 'text-sky-400',
    },
    {
      id: 'glamour',
      domId: 'nav-tab-glamour',
      label: 'Glamour & Armoire',
      icon: Shirt,
      activeClass:
        'bg-rose-500/20 text-rose-300 border border-rose-400/50 shadow-[0_0_12px_rgba(244,63,94,0.28)]',
      hoverClass: 'text-slate-400 hover:text-rose-300 hover:bg-slate-800/45 border border-transparent',
      activeIconClass: 'text-rose-400',
      idleIconClass: 'text-rose-400',
    },
    {
      id: 'titles',
      domId: 'nav-tab-titles',
      label: 'Titles & Achievements',
      icon: Crown,
      activeClass:
        'bg-orange-950/35 text-orange-300 border border-orange-500/40 shadow-[0_0_12px_rgba(249,115,22,0.16)] shadow-orange-500/10',
      hoverClass: 'text-slate-400 hover:text-orange-400 hover:bg-slate-800/45 border border-transparent',
      activeIconClass: 'text-orange-400',
      idleIconClass: 'text-orange-400',
    },
    {
      id: 'analytics',
      domId: 'nav-tab-analytics',
      label: 'Storage & Gil',
      icon: PieChart,
      activeClass:
        'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 shadow-[0_0_12px_rgba(16,185,129,0.25)]',
      hoverClass: 'text-slate-400 hover:text-emerald-300 hover:bg-slate-800/45 border border-transparent',
      activeIconClass: 'text-emerald-400',
      idleIconClass: 'text-emerald-400',
    },
  ];

  const handleBagParentClick = () => {
    if (activeTab !== 'inventory') {
      setActiveTab('inventory');
      toggleBagsOpen(true);
      return;
    }
    toggleBagsOpen();
  };

  const selectContainer = (loc: InventoryLocationFilter) => {
    onSelectLocation(loc);
    if (activeTab !== 'inventory') {
      setActiveTab('inventory');
    }
    onCloseMobile?.();
  };

  const handleQuickJump = (slot: InventorySlot) => {
    setIsSearchOpen(false);
    onCloseMobile?.();
    if (slot.location === 'glamour_dresser' || slot.location === 'armoire') {
      setActiveTab('glamour');
      onSelectItem?.(slot.item, slot);
      return;
    }
    let targetLoc: StorageLocation = slot.location;
    if (slot.location === 'retainer_equipped') {
      toggleBagsOpen(true);
      const rawRetName = slot.retainerName?.trim().toLowerCase();
      if (slot.retainerId && /^retainer_([1-9]|10)$/.test(slot.retainerId)) {
        targetLoc = slot.retainerId as StorageLocation;
      } else if (rawRetName) {
        const matchedRet = retainerItems.find((r) => r.label.toLowerCase() === rawRetName);
        targetLoc = matchedRet ? matchedRet.id : (retainerItems[0]?.id || 'retainer_1');
      } else {
        targetLoc = retainerItems[0]?.id || 'retainer_1';
      }
    } else if (
      slot.location.startsWith('retainer_') ||
      slot.location.startsWith('inventory_') ||
      slot.location === 'saddlebag' ||
      slot.location === 'armory_chest'
    ) {
      toggleBagsOpen(true);
    }
    onSelectLocation(targetLoc);
    if (activeTab !== 'inventory') {
      setActiveTab('inventory');
    }
    onQuickJumpSlot?.(slot);
  };

  return (
    <>
      {/* Mobile / Tablet Slide-Over Backdrop (< lg) */}
      {isMobileOpen && onCloseMobile && (
        <div
          id="mobile-side-nav-backdrop"
          className="fixed inset-0 top-13 sm:top-14 z-30 bg-black/70 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar Navigation (fixed drawer < lg when open, sticky sidebar >= lg) */}
      <aside
        id="app-side-nav"
        aria-label="Primary Navigation"
        className={`${
          isMobileOpen
            ? 'flex flex-col fixed top-13 sm:top-14 left-0 bottom-0 z-40 shadow-[12px_0_40px_rgba(0,0,0,0.85)]'
            : 'hidden lg:flex lg:flex-col sticky top-14 z-30'
        } w-[268px] xl:w-[276px] shrink-0 lg:h-[calc(100vh-3.5rem)] pb-11 border-r border-cyan-950/70 bg-[#07090E] select-none`}
      >
        {/* Global Quick-Find Search Bar Above Navigation */}
        <div ref={searchBoxRef} className="px-2.5 pt-3 pb-1.5 relative shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              id="sidebar-global-quick-find"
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
                } else if (e.key === 'Enter' && quickSearchResults.matches.length > 0) {
                  e.preventDefault();
                  handleQuickJump(quickSearchResults.matches[0].slot);
                }
              }}
              placeholder="Find item across all storage..."
              aria-label="Find item across all storage"
              className="w-full pl-8 pr-7 py-1.5 rounded-xl text-[11.5px] bg-[#0B101B]/95 border border-cyan-950/80 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/70 focus:ring-1 focus:ring-cyan-400/25 transition-all select-text"
            />
            {quickSearch && (
              <button
                type="button"
                aria-label="Clear global item search"
                onClick={() => {
                  setQuickSearch('');
                  setIsSearchOpen(false);
                  searchInputRef.current?.focus();
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 transition-colors cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Quick-Jump Results Dropdown */}
          {isSearchOpen && quickSearch.trim().length > 0 && (
            <div
              role="listbox"
              aria-label="Matching items across storage"
              className="absolute left-2.5 w-[328px] max-w-[calc(100vw-2rem)] top-full mt-1 z-50 rounded-xl border border-cyan-500/45 bg-[#090D16]/98 backdrop-blur-xl shadow-[0_14px_40px_rgba(0,0,0,0.85)] overflow-hidden"
            >
              <div className="px-3 py-1.5 border-b border-slate-800/80 bg-[#070A12] flex items-center justify-between text-[10px] font-medium text-slate-400">
                <span>
                  {quickSearchResults.totalCount === 0
                    ? 'No items matched'
                    : `${quickSearchResults.totalCount} ${quickSearchResults.totalCount === 1 ? 'match' : 'matches'} across ${quickSearchResults.containerCount} ${quickSearchResults.containerCount === 1 ? 'container' : 'containers'}`}
                </span>
                <span className="font-mono text-slate-500">Click to jump</span>
              </div>

              {quickSearchResults.matches.length > 0 ? (
                <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-800/50">
                  {quickSearchResults.matches.map(({ slot, containerLabel, slotTag }) => {
                    const isRetainerEquipped = slot.location === 'retainer_equipped';
                    const isRetainer = slot.location.startsWith('retainer_') && !isRetainerEquipped;
                    const isGlamour = slot.location === 'glamour_dresser' || slot.location === 'armoire';
                    const locColorClass = isRetainerEquipped
                      ? 'text-violet-300'
                      : isRetainer
                        ? 'text-teal-300'
                        : isGlamour
                          ? 'text-rose-300'
                          : 'text-sky-300';
                    return (
                      <button
                        key={`qf-${slot.id}`}
                        type="button"
                        role="option"
                        aria-selected={false}
                        onClick={() => handleQuickJump(slot)}
                        className="w-full px-2.5 py-2 flex items-center gap-2.5 text-left hover:bg-cyan-500/12 transition-colors cursor-pointer group"
                      >
                        <FFXIVItemIcon
                          icon={slot.item.icon}
                          name={slot.item.name}
                          itemId={slot.itemId}
                          category={slot.item.category}
                          isHQ={slot.isHQ}
                          sizeClassName="w-7 h-7"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1 min-w-0">
                            <span className="text-xs font-semibold text-slate-100 group-hover:text-cyan-200 truncate">
                              {slot.item.name}
                            </span>
                            {slot.isHQ && (
                              <span className="px-1 py-0 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] font-bold font-mono shrink-0">
                                HQ
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-[10.5px] text-slate-400 truncate mt-0.5">
                            <span className={`font-medium truncate ${locColorClass}`}>
                              {containerLabel}
                            </span>
                            {slotTag && (
                              <>
                                <span className="text-slate-600">•</span>
                                <span className="font-mono text-slate-400 shrink-0">{slotTag}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="px-1.5 py-0.5 rounded-md bg-[#0B101B] border border-slate-700/80 text-[10.5px] font-mono font-bold text-amber-300 tabular-nums">
                            ×{slot.quantity.toLocaleString()}
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-300 transition-colors" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="px-3 py-5 text-center text-xs text-slate-500">
                  No items matching &ldquo;{quickSearch.trim()}&rdquo; found across your storage.
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-4 pt-2 pb-1.5 flex items-center justify-between shrink-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Navigation
          </span>
        </div>

        <nav className="flex-1 px-2.5 space-y-1.5 overflow-y-auto no-scrollbar pb-2" aria-label="Tabs">
          {/* 1. Collapsible Inventory & Bags Group (controls both Character Bags and Retainers trees) */}
          <div className="space-y-1.5">
            <div
              role="button"
              tabIndex={0}
              id="nav-tab-inventory"
              onClick={handleBagParentClick}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleBagParentClick();
                }
              }}
              aria-expanded={isBagsOpen}
              className={`w-full flex items-center justify-between gap-1.5 px-2.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                isPersonalBagLocationActive
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-400/60 shadow-[0_0_14px_rgba(56,189,248,0.28)]'
                  : 'text-slate-400 hover:text-sky-300 hover:bg-slate-800/45 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Layers className="w-4 h-4 shrink-0 text-sky-400" />
                <span className="truncate">Inventory &amp; Bags</span>
              </span>
              <span className="flex items-center gap-1 shrink-0">
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono tabular-nums whitespace-nowrap ${getCapacityPillClasses(
                    personalBagsTotalCount,
                    personalBagsMaxTotal,
                    isPersonalBagLocationActive,
                    'sky'
                  )}`}
                >
                  {personalBagsTotalCount} / {personalBagsMaxTotal}
                </span>
                <button
                  type="button"
                  aria-label={isBagsOpen ? 'Collapse Inventory & Bags' : 'Expand Inventory & Bags'}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleBagsOpen();
                  }}
                  className="p-0.5 rounded-md hover:bg-white/10 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                >
                  {isBagsOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                </button>
              </span>
            </div>

            {isBagsOpen && (
              <>
                <div className="ml-3.5 pl-2.5 border-l border-sky-500/25 space-y-0.5 py-0.5">
                  {(() => {
                    const isAllBagsSelected =
                      activeTab === 'inventory' && selectedLocation === 'all_character_bags';
                    return (
                      <button
                        id="nav-loc-all_character_bags"
                        type="button"
                        onClick={() => selectContainer('all_character_bags')}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium transition-all cursor-pointer ${
                          isAllBagsSelected
                            ? 'bg-sky-500/18 text-sky-200 border border-sky-400/50 shadow-[0_0_10px_rgba(56,189,248,0.2)] font-semibold'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/45 border border-transparent'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <Layers
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isAllBagsSelected ? 'text-sky-300' : 'text-sky-400/75'
                            }`}
                          />
                          <span className="truncate">All Character Bags</span>
                        </span>
                      </button>
                    );
                  })()}

                  {bagItems.map((bag) => {
                    const isSelected = activeTab === 'inventory' && selectedLocation === bag.id;
                    const isSaddlebag = bag.id === 'saddlebag';
                    const maxSlots = isSaddlebag ? SADDLEBAG_MAX_SLOTS : BAG_MAX_SLOTS;
                    return (
                      <button
                        key={bag.id}
                        id={`nav-loc-${bag.id}`}
                        type="button"
                        onClick={() => selectContainer(bag.id)}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-sky-500/18 text-sky-200 border border-sky-400/50 shadow-[0_0_10px_rgba(56,189,248,0.2)] font-semibold'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/45 border border-transparent'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {isSaddlebag ? (
                            <Feather
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isSelected ? 'text-sky-300' : 'text-sky-400/75'
                              }`}
                            />
                          ) : (
                            <span
                              className={`w-4 h-4 rounded text-[10px] font-mono font-bold flex items-center justify-center shrink-0 border ${
                                isSelected
                                  ? 'bg-sky-500/30 border-sky-400/70 text-sky-200'
                                  : 'bg-[#0B101B] border-slate-700/80 text-slate-400'
                              }`}
                            >
                              {bag.shortNumber}
                            </span>
                          )}
                          <span className="truncate">{bag.label}</span>
                        </span>
                        <span
                          className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono tabular-nums whitespace-nowrap shrink-0 ${getCapacityPillClasses(
                            bag.count,
                            maxSlots,
                            isSelected,
                            'sky'
                          )}`}
                        >
                          {bag.count} / {maxSlots}
                        </span>
                      </button>
                    );
                  })}

                  <div className="pt-1 mt-1 border-t border-slate-800/60">
                    {(() => {
                      const isArmourySelected = activeTab === 'inventory' && selectedLocation === armoryItem.id;
                      return (
                        <button
                          id="nav-loc-armory_chest"
                          type="button"
                          onClick={() => selectContainer(armoryItem.id)}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium transition-all cursor-pointer ${
                            isArmourySelected
                              ? 'bg-sky-500/18 text-sky-200 border border-sky-400/50 shadow-[0_0_10px_rgba(56,189,248,0.2)] font-semibold'
                              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/45 border border-transparent'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <Archive
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isArmourySelected ? 'text-sky-300' : 'text-sky-400/75'
                              }`}
                            />
                            <span className="truncate">{armoryItem.label}</span>
                          </span>
                          <span
                            className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono tabular-nums whitespace-nowrap shrink-0 ${getCapacityPillClasses(
                              armoryItem.count,
                              ARMOURY_MAX_SLOTS,
                              isArmourySelected,
                              'sky'
                            )}`}
                          >
                            {armoryItem.count} / {ARMOURY_MAX_SLOTS}
                          </span>
                        </button>
                      );
                    })()}
                  </div>
                </div>

                {/* 2. Retainers Block (controlled by Inventory & Bags toggle, flush alignment, no separate chevron) */}
                <div className="space-y-1">
                  <button
                    id="nav-tab-retainers"
                    type="button"
                    onClick={() => selectContainer('all_retainers')}
                    className={`w-full flex items-center justify-between gap-1.5 px-2.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isRetainerLocationActive
                        ? 'bg-teal-500/20 text-teal-200 border border-teal-400/60 shadow-[0_0_14px_rgba(45,212,191,0.26)]'
                        : 'text-slate-400 hover:text-teal-300 hover:bg-slate-800/45 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Users className="w-4 h-4 shrink-0 text-teal-400" />
                      <span className="truncate">Retainers</span>
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono tabular-nums whitespace-nowrap shrink-0 ${getCapacityPillClasses(
                        retainerItems.length > 0 ? retainersTotalCount : 0,
                        retainersMaxTotal,
                        isRetainerLocationActive,
                        'teal'
                      )}`}
                    >
                      {retainerItems.length > 0 ? retainersTotalCount : 0} / {retainersMaxTotal}
                    </span>
                  </button>

                  <div className="ml-3.5 pl-2.5 border-l border-teal-500/25 space-y-0.5 py-0.5">
                    {retainerItems.length > 0 ? (
                      retainerItems.map((ret) => {
                        const isSelected = activeTab === 'inventory' && selectedLocation === ret.id;
                        return (
                          <button
                            key={ret.id}
                            id={`nav-loc-${ret.id}`}
                            type="button"
                            onClick={() => selectContainer(ret.id)}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-teal-500/20 text-teal-200 border border-teal-400/50 shadow-[0_0_10px_rgba(45,212,191,0.2)] font-semibold'
                                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/45 border border-transparent'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <User
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isSelected ? 'text-teal-300' : 'text-teal-400/75'
                                }`}
                              />
                              <span className="truncate">{ret.label}</span>
                            </span>
                            <span
                              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono tabular-nums whitespace-nowrap shrink-0 ${getCapacityPillClasses(
                                ret.count,
                                RETAINER_MAX_SLOTS,
                                isSelected,
                                'teal'
                              )}`}
                            >
                              {ret.count} / {RETAINER_MAX_SLOTS}
                            </span>
                          </button>
                        );
                      })
                    ) : (
                      <div className="px-2.5 py-1.5 text-[11px] text-slate-500 italic">
                        No retainers synced yet
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* 3. Remaining Top-Level Sections */}
          {secondaryNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={item.domId}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  onCloseMobile?.();
                }}
                className={`w-full flex items-center justify-between gap-1.5 px-2.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isActive ? item.activeClass : item.hoverClass
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? item.activeIconClass : item.idleIconClass
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badgeText && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono tabular-nums shrink-0 ${
                      isActive ? item.badgeActiveClass : item.badgeIdleClass
                    }`}
                  >
                    {item.badgeText}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer: Dalamud Relay Button + Storage Summary Card */}
        <div className="mt-auto px-3 pb-1 space-y-2 shrink-0">
          {onOpenLiveRelay && (
            isRelayConnected ? (
              <button
                id="live-relay-trigger-btn"
                type="button"
                onClick={() => {
                  onCloseMobile?.();
                  onOpenLiveRelay();
                }}
                className="w-full group relative flex flex-col gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer shadow-sm text-left bg-emerald-950/70 hover:bg-emerald-900/80 border-emerald-500/60 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.25)] ring-1 ring-emerald-500/35"
                title={
                  isPluginOutdated
                    ? `Dalamud plugin v${connectedPluginVersion} is older than Eorzea Loot Ledger. Click to update your plugin.`
                    : 'Dalamud Live Relay: Connected & streaming live from FFXIV.'
                }
              >
                <div className="w-full flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400 shadow-[0_0_6px_#34d399]"></span>
                    </span>
                    <span className="font-bold text-[11.5px] text-slate-100 group-hover:text-white transition-colors truncate">
                      Dalamud Relay
                    </span>
                  </span>

                  <span className="flex items-center gap-1 shrink-0">
                    <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold tracking-tight whitespace-nowrap bg-emerald-500/30 text-emerald-200 border border-emerald-500/40">
                      Connected
                    </span>
                    <ChevronRight className="w-3 h-3 opacity-60 group-hover:translate-x-0.5 group-hover:opacity-100 transition-all text-current shrink-0" />
                  </span>
                </div>

                {isPluginOutdated && (
                  <span
                    id="header-plugin-update-badge"
                    className="w-full text-center text-[10px] px-1.5 py-0.5 rounded font-semibold bg-amber-500/25 text-amber-200 border border-amber-400/60 shadow-[0_0_8px_rgba(251,191,36,0.25)]"
                  >
                    Plugin Update Available
                  </span>
                )}
              </button>
            ) : (
              <div
                id="live-relay-trigger-card"
                className="w-full relative flex flex-col gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-xl border transition-all shadow-sm bg-gradient-to-r from-amber-950/75 via-[#0B101B]/95 to-amber-950/55 border-amber-400/70 hover:border-amber-300 text-amber-200 shadow-[0_0_14px_rgba(251,191,36,0.22)] ring-1 ring-amber-400/40"
              >
                <div className="w-full flex items-center justify-between gap-2">
                  <button
                    id="live-relay-trigger-btn"
                    type="button"
                    onClick={() => {
                      onCloseMobile?.();
                      onOpenLiveRelay();
                    }}
                    title="Open Dalamud Relay setup & plugin auto-sync"
                    className="group flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400 shadow-[0_0_6px_#fbbf24]"></span>
                    </span>
                    <span className="font-bold text-[11.5px] text-slate-100 group-hover:text-white transition-colors truncate">
                      Dalamud Relay
                    </span>
                    <ChevronRight className="w-3 h-3 opacity-60 group-hover:translate-x-0.5 group-hover:opacity-100 transition-all text-current shrink-0" />
                  </button>

                  <button
                    id="live-relay-reconnect-pill"
                    type="button"
                    onClick={() => {
                      onReconnectRelay?.();
                    }}
                    disabled={isBridgeReconnecting}
                    title={
                      isBridgeReconnecting
                        ? 'Checking Dalamud plugin connection...'
                        : isBridgePollingPaused
                        ? 'Dalamud Relay Offline (polling paused) — Click to reconnect'
                        : 'Dalamud Relay Offline — Click to reconnect'
                    }
                    aria-label="Dalamud Relay Offline — Click to reconnect"
                    className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold tracking-tight whitespace-nowrap shrink-0 bg-amber-400/20 hover:bg-amber-400/35 text-amber-200 hover:text-white border border-amber-400/60 hover:border-amber-300 transition-all cursor-pointer disabled:opacity-70"
                  >
                    <RefreshCw
                      className={`w-2.5 h-2.5 shrink-0 ${isBridgeReconnecting ? 'animate-spin' : ''}`}
                    />
                    <span>{isBridgeReconnecting ? 'Checking' : 'Offline'}</span>
                  </button>
                </div>

                {isPluginOutdated && (
                  <button
                    id="header-plugin-update-badge"
                    type="button"
                    onClick={() => {
                      onCloseMobile?.();
                      onOpenLiveRelay();
                    }}
                    className="w-full text-center text-[10px] px-1.5 py-0.5 rounded font-semibold bg-amber-500/25 hover:bg-amber-500/35 text-amber-200 border border-amber-400/60 shadow-[0_0_8px_rgba(251,191,36,0.25)] cursor-pointer transition-colors"
                  >
                    Plugin Update Available
                  </button>
                )}
              </div>
            )
          )}

          {/* Storage Summary Footer Card */}
          <div className="w-full p-3 rounded-xl border border-cyan-950/60 bg-[#0B101B]/80 space-y-1.5 text-xs font-mono tabular-nums">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-sans text-slate-400">Tracked Slots</span>
              <strong className="text-slate-100">{inventory.length}</strong>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-sans text-slate-400">Total Items</span>
              <strong className="text-slate-300">{totalItemsCount.toLocaleString()}</strong>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export const SideNav = React.memo(SideNavComponent);
SideNav.displayName = 'SideNav';


