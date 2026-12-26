import React, { useMemo, useState, useEffect } from 'react';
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
  ScrollText,
  Crown,
  Flag,
  Dices,
  BookOpen,
  Palmtree,
} from 'lucide-react';
import { FFXIVItem, InventoryLocationFilter, InventorySlot } from '../types/ffxiv';
import { getStorageContainersMeta } from '../services/storageService';

export type AppTabId =
  | 'inventory'
  | 'gear'
  | 'relic_planner'
  | 'raid_gear'
  | 'encyclopedia'
  | 'compendium'
  | 'field_ops'
  | 'limited_jobs'
  | 'lifestyle'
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
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

interface NavTabItem {
  id: AppTabId;
  domId: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeText?: string;
}

const BAG_MAX_SLOTS = 35;
const SADDLEBAG_MAX_SLOTS = 70;
const RETAINER_MAX_SLOTS = 175;
const ARMOURY_MAX_SLOTS = 700;

interface NavThemeStyle {
  active: string;
  inactive: string;
  iconActive: string;
  iconHover: string;
  focusRing: string;
}

const NAV_THEME_STYLES: Record<AppTabId, NavThemeStyle> = {
  inventory: {
    active: 'bg-sky-500/18 text-white border border-sky-400/50 shadow-[0_0_14px_rgba(56,189,248,0.22)]',
    inactive: 'text-[#F1F5F9] hover:text-sky-100 hover:bg-sky-500/12 border border-transparent hover:border-sky-400/35',
    iconActive: 'text-sky-300',
    iconHover: 'text-[#D4AF37] group-hover:text-sky-300',
    focusRing: 'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400/65',
  },
  gear: {
    active: 'bg-cyan-500/18 text-white border border-cyan-400/50 shadow-[0_0_14px_rgba(34,211,238,0.22)]',
    inactive: 'text-[#F1F5F9] hover:text-cyan-100 hover:bg-cyan-500/12 border border-transparent hover:border-cyan-400/35',
    iconActive: 'text-cyan-300',
    iconHover: 'text-[#D4AF37] group-hover:text-cyan-300',
    focusRing: 'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400/65',
  },
  relic_planner: {
    active: 'bg-purple-500/18 text-white border border-purple-400/50 shadow-[0_0_14px_rgba(168,85,247,0.24)]',
    inactive: 'text-[#F1F5F9] hover:text-purple-100 hover:bg-purple-500/12 border border-transparent hover:border-purple-400/35',
    iconActive: 'text-purple-300',
    iconHover: 'text-[#D4AF37] group-hover:text-purple-300',
    focusRing: 'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-purple-400/65',
  },
  raid_gear: {
    active: 'bg-indigo-500/18 text-white border border-indigo-400/50 shadow-[0_0_14px_rgba(99,102,241,0.24)]',
    inactive: 'text-[#F1F5F9] hover:text-indigo-100 hover:bg-indigo-500/12 border border-transparent hover:border-indigo-400/35',
    iconActive: 'text-indigo-300',
    iconHover: 'text-[#D4AF37] group-hover:text-indigo-300',
    focusRing: 'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-indigo-400/65',
  },
  encyclopedia: {
    active: 'bg-amber-500/18 text-white border border-amber-400/50 shadow-[0_0_14px_rgba(245,158,11,0.22)]',
    inactive: 'text-[#F1F5F9] hover:text-amber-100 hover:bg-amber-500/12 border border-transparent hover:border-amber-400/35',
    iconActive: 'text-amber-300',
    iconHover: 'text-[#D4AF37] group-hover:text-amber-300',
    focusRing: 'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/65',
  },
  compendium: {
    active: 'bg-teal-500/18 text-white border border-teal-400/50 shadow-[0_0_14px_rgba(45,212,191,0.22)]',
    inactive: 'text-[#F1F5F9] hover:text-teal-100 hover:bg-teal-500/12 border border-transparent hover:border-teal-400/35',
    iconActive: 'text-teal-300',
    iconHover: 'text-[#D4AF37] group-hover:text-teal-300',
    focusRing: 'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-teal-400/65',
  },
  field_ops: {
    active: 'bg-lime-500/18 text-white border border-lime-400/50 shadow-[0_0_14px_rgba(132,204,22,0.22)]',
    inactive: 'text-[#F1F5F9] hover:text-lime-100 hover:bg-lime-500/12 border border-transparent hover:border-lime-400/35',
    iconActive: 'text-lime-300',
    iconHover: 'text-[#D4AF37] group-hover:text-lime-300',
    focusRing: 'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-lime-400/65',
  },
  limited_jobs: {
    active: 'bg-amber-500/18 text-white border border-amber-400/50 shadow-[0_0_14px_rgba(245,158,11,0.22)]',
    inactive: 'text-[#F1F5F9] hover:text-amber-100 hover:bg-amber-500/12 border border-transparent hover:border-amber-400/35',
    iconActive: 'text-[#E7C66B]',
    iconHover: 'text-[#D4AF37] group-hover:text-amber-300',
    focusRing: 'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/65',
  },
  lifestyle: {
    active: 'bg-pink-500/18 text-white border border-pink-400/50 shadow-[0_0_14px_rgba(236,72,153,0.22)]',
    inactive: 'text-[#F1F5F9] hover:text-pink-100 hover:bg-pink-500/12 border border-transparent hover:border-pink-400/35',
    iconActive: 'text-pink-300',
    iconHover: 'text-[#D4AF37] group-hover:text-pink-300',
    focusRing: 'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-pink-400/65',
  },
  gold_saucer: {
    active: 'bg-fuchsia-500/18 text-white border border-fuchsia-400/50 shadow-[0_0_14px_rgba(217,70,239,0.22)]',
    inactive: 'text-[#F1F5F9] hover:text-fuchsia-100 hover:bg-fuchsia-500/12 border border-transparent hover:border-fuchsia-400/35',
    iconActive: 'text-fuchsia-300',
    iconHover: 'text-[#D4AF37] group-hover:text-fuchsia-300',
    focusRing: 'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-fuchsia-400/65',
  },
  quests: {
    active: 'bg-sky-500/18 text-white border border-sky-400/50 shadow-[0_0_14px_rgba(56,189,248,0.22)]',
    inactive: 'text-[#F1F5F9] hover:text-sky-100 hover:bg-sky-500/12 border border-transparent hover:border-sky-400/35',
    iconActive: 'text-sky-300',
    iconHover: 'text-[#D4AF37] group-hover:text-sky-300',
    focusRing: 'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400/65',
  },
  glamour: {
    active: 'bg-rose-500/18 text-white border border-rose-400/50 shadow-[0_0_14px_rgba(244,63,94,0.22)]',
    inactive: 'text-[#F1F5F9] hover:text-rose-100 hover:bg-rose-500/12 border border-transparent hover:border-rose-400/35',
    iconActive: 'text-rose-300',
    iconHover: 'text-[#D4AF37] group-hover:text-rose-300',
    focusRing: 'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-rose-400/65',
  },
  titles: {
    active: 'bg-orange-500/18 text-white border border-orange-400/50 shadow-[0_0_14px_rgba(249,115,22,0.22)]',
    inactive: 'text-[#F1F5F9] hover:text-orange-100 hover:bg-orange-500/12 border border-transparent hover:border-orange-400/35',
    iconActive: 'text-orange-300',
    iconHover: 'text-[#D4AF37] group-hover:text-orange-300',
    focusRing: 'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-orange-400/65',
  },
  analytics: {
    active: 'bg-emerald-500/18 text-white border border-emerald-400/50 shadow-[0_0_14px_rgba(16,185,129,0.22)]',
    inactive: 'text-[#F1F5F9] hover:text-emerald-100 hover:bg-emerald-500/12 border border-transparent hover:border-emerald-400/35',
    iconActive: 'text-emerald-300',
    iconHover: 'text-[#D4AF37] group-hover:text-emerald-300',
    focusRing: 'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400/65',
  },
};

const RETAINER_NAV_THEME: NavThemeStyle = {
  active: 'bg-teal-500/18 text-white border border-teal-400/50 shadow-[0_0_14px_rgba(45,212,191,0.22)]',
  inactive: 'text-[#F1F5F9] hover:text-teal-100 hover:bg-teal-500/12 border border-transparent hover:border-teal-400/35',
  iconActive: 'text-teal-300',
  iconHover: 'text-[#D4AF37] group-hover:text-teal-300',
  focusRing: 'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-teal-400/65',
};

function getCapacityPillClasses(
  used: number,
  max: number,
  isSelected: boolean
): string {
  const isFull = max > 0 && used >= max;
  const isNearFull = max > 0 && !isFull && used / max >= 0.85;

  if (isFull) {
    return 'bg-rose-500/20 text-rose-200 border border-rose-400/65 shadow-[0_0_8px_rgba(244,63,94,0.22)] font-semibold';
  }
  if (isNearFull) {
    return 'bg-amber-500/20 text-amber-200 border border-amber-400/60 font-semibold';
  }
  if (isSelected) {
    return 'bg-cyan-500/25 text-white border border-cyan-400/65 shadow-[0_0_8px_rgba(34,211,238,0.2)] font-semibold';
  }
  return 'bg-[#101C28]/90 text-cyan-100/90 border border-[rgba(148,197,233,0.25)]';
}

const SidebarCornerBracket: React.FC<{ className: string }> = ({ className }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    className={`pointer-events-none absolute w-[24px] h-[24px] z-20 ${className}`}
  >
    {/* Cut outer chamfer notch cleanly against #12202E outer canvas */}
    <polygon points="0,0 9,0 0,9" fill="#12202E" />
    {/* Outer Aether Cyan chamfered bevel rail */}
    <path
      d="M 0.75 24 L 0.75 9 L 9 0.75 L 24 0.75"
      stroke="#22D3EE"
      strokeOpacity="0.88"
      strokeWidth="1.5"
      strokeLinejoin="miter"
    />
    {/* 4px-Inset Inner Aether Cyan hairline rail */}
    <path
      d="M 4.75 24 L 4.75 11.2 L 11.2 4.75 L 24 4.75"
      stroke="#22D3EE"
      strokeOpacity="0.48"
      strokeWidth="1"
      strokeLinejoin="miter"
    />
    {/* Subtle chamfered facet brace */}
    <line x1="9" y1="0.75" x2="11.2" y2="4.75" stroke="#67E8F9" strokeOpacity="0.42" strokeWidth="0.8" />
    <line x1="0.75" y1="9" x2="4.75" y2="11.2" stroke="#67E8F9" strokeOpacity="0.42" strokeWidth="0.8" />
  </svg>
);

const SideNavComponent: React.FC<SideNavProps> = ({
  inventory,
  activeTab,
  setActiveTab,
  selectedLocation,
  onSelectLocation,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const totalItemsCount = inventory.reduce((acc, curr) => acc + curr.quantity, 0);

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!isMobileOpen || !onCloseMobile) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const { bagItems, retainerItems, armoryItem } = useMemo(
    () => getStorageContainersMeta(inventory),
    [inventory]
  );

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
    },
    {
      id: 'relic_planner',
      domId: 'nav-tab-relic-planner',
      label: 'Relic Weapon & Tool Planner',
      icon: Award,
    },
    {
      id: 'raid_gear',
      domId: 'nav-tab-raid-gear',
      label: 'Raid Gear & Tokens',
      icon: Swords,
    },
    {
      id: 'encyclopedia',
      domId: 'nav-tab-encyclopedia',
      label: 'Currency Exchange',
      icon: Coins,
    },
    {
      id: 'compendium',
      domId: 'nav-tab-compendium',
      label: 'Duty Loot & Collectibles',
      icon: Compass,
    },
    {
      id: 'field_ops',
      domId: 'nav-tab-field-ops',
      label: 'Field Operations',
      icon: Flag,
    },
    {
      id: 'limited_jobs',
      domId: 'nav-tab-limited-jobs',
      label: 'Limited Jobs Codex',
      icon: BookOpen,
    },
    {
      id: 'lifestyle',
      domId: 'nav-tab-lifestyle',
      label: 'Lifestyle Progression',
      icon: Palmtree,
    },
    {
      id: 'gold_saucer',
      domId: 'nav-tab-gold-saucer',
      label: 'Triple Triad & Gold Saucer',
      icon: Dices,
    },
    {
      id: 'quests',
      domId: 'nav-tab-quests',
      label: 'Quest Progression',
      icon: ScrollText,
    },
    {
      id: 'glamour',
      domId: 'nav-tab-glamour',
      label: 'Glamour & Armoire',
      icon: Shirt,
    },
    {
      id: 'titles',
      domId: 'nav-tab-titles',
      label: 'Titles & Achievements',
      icon: Crown,
    },
    {
      id: 'analytics',
      domId: 'nav-tab-analytics',
      label: 'Storage & Gil',
      icon: PieChart,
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

  return (
    <>
      {/* Mobile / Tablet Slide-Over Backdrop (< lg) */}
      {isMobileOpen && onCloseMobile && (
        <div
          id="mobile-side-nav-backdrop"
          className="fixed inset-0 top-[98px] z-30 bg-black/70 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar Navigation (fixed drawer < lg when open, anchored independently scrollable sidebar >= lg) */}
      <aside
        id="app-side-nav"
        aria-label="Primary Navigation"
        className={`${
          isMobileOpen
            ? 'flex flex-col fixed top-[98px] left-0 bottom-0 z-40 shadow-[12px_0_40px_rgba(0,0,0,0.85)]'
            : 'hidden lg:flex lg:flex-col relative z-30'
        } w-[268px] xl:w-[278px] shrink-0 lg:h-full overflow-y-auto pb-2.5 px-2.5 pt-2.5 bg-[#12202E]/95 select-none`}
      >
        {/* In-Game FFXIV Double-Line Aether Cyan Beveled Frame */}
        <div className="relative flex-1 min-h-0 flex flex-col bg-[#172838]/95 shadow-[0_14px_38px_rgba(0,0,0,0.48),0_0_24px_rgba(34,211,238,0.08)] overflow-visible">
          {/* Subtle Top Aether Cyan Glow Gradient */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(ellipse_90%_100%_at_50%_0%,rgba(34,211,238,0.16)_0%,transparent_75%)] z-0"
          />

          {/* Stepped Double-Line Cyan Perimeter Rails & 4 Chamfered Corner Brackets */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
            {/* Top Outer + 4px-Inset Inner */}
            <div className="absolute top-0 left-[24px] right-[24px] h-[1.5px] bg-[#22D3EE]/88" />
            <div className="absolute top-[4.25px] left-[24px] right-[24px] h-[1px] bg-[#22D3EE]/48" />
            {/* Bottom Outer + 4px-Inset Inner */}
            <div className="absolute bottom-0 left-[24px] right-[24px] h-[1.5px] bg-[#22D3EE]/88" />
            <div className="absolute bottom-[4.25px] left-[24px] right-[24px] h-[1px] bg-[#22D3EE]/48" />
            {/* Left Outer + 4px-Inset Inner */}
            <div className="absolute left-0 top-[24px] bottom-[24px] w-[1.5px] bg-[#22D3EE]/88" />
            <div className="absolute left-[4.25px] top-[24px] bottom-[24px] w-[1px] bg-[#22D3EE]/48" />
            {/* Right Outer + 4px-Inset Inner */}
            <div className="absolute right-0 top-[24px] bottom-[24px] w-[1.5px] bg-[#22D3EE]/88" />
            <div className="absolute right-[4.25px] top-[24px] bottom-[24px] w-[1px] bg-[#22D3EE]/48" />

            <SidebarCornerBracket className="top-0 left-0" />
            <SidebarCornerBracket className="top-0 right-0 scale-x-[-1]" />
            <SidebarCornerBracket className="bottom-0 left-0 scale-y-[-1]" />
            <SidebarCornerBracket className="bottom-0 right-0 scale-[-1]" />
          </div>

          <nav
            className="relative z-10 flex-1 px-3 pt-3 space-y-1 overflow-y-auto no-scrollbar pb-2"
            aria-label="Tabs"
          >
            {/* 1. Collapsible Inventory & Bags Group */}
            <div className="space-y-1">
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
                className={`w-full flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg text-[12.5px] font-semibold transition-all cursor-pointer group ${
                  NAV_THEME_STYLES.inventory.focusRing
                } ${
                  isPersonalBagLocationActive
                    ? NAV_THEME_STYLES.inventory.active
                    : NAV_THEME_STYLES.inventory.inactive
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Layers
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isPersonalBagLocationActive
                        ? NAV_THEME_STYLES.inventory.iconActive
                        : NAV_THEME_STYLES.inventory.iconHover
                    }`}
                  />
                  <span className="truncate">Inventory &amp; Bags</span>
                </span>
                <span className="flex items-center gap-1 shrink-0">
                  <span
                    className={`px-2 py-[1px] rounded-full text-[10.5px] font-sans tabular-nums whitespace-nowrap ${getCapacityPillClasses(
                      personalBagsTotalCount,
                      personalBagsMaxTotal,
                      isPersonalBagLocationActive
                    )}`}
                  >
                    {personalBagsTotalCount.toLocaleString()} / {personalBagsMaxTotal.toLocaleString()}
                  </span>
                  <button
                    type="button"
                    aria-label={isBagsOpen ? 'Collapse Inventory & Bags' : 'Expand Inventory & Bags'}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleBagsOpen();
                    }}
                    className="p-0.5 rounded-md hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    {isBagsOpen ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                </span>
              </div>

              {isBagsOpen && (
                <>
                  {/* Character Bags Sub-Tree (clean tree connector lines, no numbered boxes) */}
                  <div className="ml-4 pl-3 border-l border-slate-400/25 space-y-0.5 py-0.5">
                    {(() => {
                      const isAllBagsSelected =
                        activeTab === 'inventory' && selectedLocation === 'all_character_bags';
                      return (
                        <button
                          id="nav-loc-all_character_bags"
                          type="button"
                          onClick={() => selectContainer('all_character_bags')}
                          className={`relative before:content-[''] before:absolute before:-left-3 before:top-1/2 before:w-2.5 before:h-px before:bg-slate-400/25 w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-all cursor-pointer ${
                            NAV_THEME_STYLES.inventory.focusRing
                          } ${
                            isAllBagsSelected
                              ? `${NAV_THEME_STYLES.inventory.active} font-semibold`
                              : NAV_THEME_STYLES.inventory.inactive
                          }`}
                        >
                          <span className="truncate">All Character Bags</span>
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
                          className={`relative before:content-[''] before:absolute before:-left-3 before:top-1/2 before:w-2.5 before:h-px before:bg-slate-400/25 w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-all cursor-pointer ${
                            NAV_THEME_STYLES.inventory.focusRing
                          } ${
                            isSelected
                              ? `${NAV_THEME_STYLES.inventory.active} font-semibold`
                              : NAV_THEME_STYLES.inventory.inactive
                          }`}
                        >
                          <span className="truncate">{bag.label}</span>
                          <span
                            className={`px-2 py-[1px] rounded-full text-[10.5px] font-sans tabular-nums whitespace-nowrap shrink-0 ${getCapacityPillClasses(
                              bag.count,
                              maxSlots,
                              isSelected
                            )}`}
                          >
                            {bag.count} / {maxSlots}
                          </span>
                        </button>
                      );
                    })}

                    {(() => {
                      const isArmourySelected =
                        activeTab === 'inventory' && selectedLocation === armoryItem.id;
                      return (
                        <button
                          id="nav-loc-armory_chest"
                          type="button"
                          onClick={() => selectContainer(armoryItem.id)}
                          className={`relative before:content-[''] before:absolute before:-left-3 before:top-1/2 before:w-2.5 before:h-px before:bg-slate-400/25 w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-all cursor-pointer ${
                            NAV_THEME_STYLES.inventory.focusRing
                          } ${
                            isArmourySelected
                              ? `${NAV_THEME_STYLES.inventory.active} font-semibold`
                              : NAV_THEME_STYLES.inventory.inactive
                          }`}
                        >
                          <span className="truncate">{armoryItem.label}</span>
                          <span
                            className={`px-2 py-[1px] rounded-full text-[10.5px] font-sans tabular-nums whitespace-nowrap shrink-0 ${getCapacityPillClasses(
                              armoryItem.count,
                              ARMOURY_MAX_SLOTS,
                              isArmourySelected
                            )}`}
                          >
                            {armoryItem.count} / {ARMOURY_MAX_SLOTS}
                          </span>
                        </button>
                      );
                    })()}
                  </div>

                  {/* 2. Retainers Block (cohesive brushed metallic gold icons + threshold capacity pills) */}
                  <div className="space-y-1 pt-0.5">
                    <button
                      id="nav-tab-retainers"
                      type="button"
                      onClick={() => selectContainer('all_retainers')}
                      className={`w-full flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg text-[12.5px] font-semibold transition-all cursor-pointer group ${
                        RETAINER_NAV_THEME.focusRing
                      } ${
                        isRetainerLocationActive
                          ? RETAINER_NAV_THEME.active
                          : RETAINER_NAV_THEME.inactive
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Users
                          className={`w-4 h-4 shrink-0 transition-colors ${
                            isRetainerLocationActive
                              ? RETAINER_NAV_THEME.iconActive
                              : RETAINER_NAV_THEME.iconHover
                          }`}
                        />
                        <span className="truncate">Retainers</span>
                      </span>
                      <span
                        className={`px-2 py-[1px] rounded-full text-[10.5px] font-sans tabular-nums whitespace-nowrap shrink-0 ${getCapacityPillClasses(
                          retainerItems.length > 0 ? retainersTotalCount : 0,
                          retainersMaxTotal,
                          isRetainerLocationActive
                        )}`}
                      >
                        {(retainerItems.length > 0 ? retainersTotalCount : 0).toLocaleString()} /{' '}
                        {retainersMaxTotal.toLocaleString()}
                      </span>
                    </button>

                    <div className="ml-4 pl-3 border-l border-slate-400/25 space-y-0.5 py-0.5">
                      {retainerItems.length > 0 ? (
                        retainerItems.map((ret) => {
                          const isSelected = activeTab === 'inventory' && selectedLocation === ret.id;
                          return (
                            <button
                              key={ret.id}
                              id={`nav-loc-${ret.id}`}
                              type="button"
                              onClick={() => selectContainer(ret.id)}
                              className={`relative before:content-[''] before:absolute before:-left-3 before:top-1/2 before:w-2.5 before:h-px before:bg-slate-400/25 w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-all cursor-pointer ${
                                RETAINER_NAV_THEME.focusRing
                              } ${
                                isSelected
                                  ? `${RETAINER_NAV_THEME.active} font-semibold`
                                  : RETAINER_NAV_THEME.inactive
                              }`}
                            >
                              <span className="truncate text-left">{ret.label}</span>
                              <span
                                className={`px-2 py-[1px] rounded-full text-[10.5px] font-sans tabular-nums whitespace-nowrap shrink-0 ${getCapacityPillClasses(
                                  ret.count,
                                  RETAINER_MAX_SLOTS,
                                  isSelected
                                )}`}
                              >
                                {ret.count} / {RETAINER_MAX_SLOTS}
                              </span>
                            </button>
                          );
                        })
                      ) : (
                        <div className="px-2.5 py-1.5 text-[11px] text-slate-400 italic">
                          No retainers synced yet
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* 3. Remaining Top-Level Sections (uniform brushed metallic gold icons + crisp white text) */}
            {secondaryNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const theme = NAV_THEME_STYLES[item.id];
              return (
                <button
                  key={item.id}
                  id={item.domId}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    onCloseMobile?.();
                  }}
                  className={`w-full flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg text-[12.5px] font-semibold transition-all cursor-pointer group ${
                    theme.focusRing
                  } ${isActive ? theme.active : theme.inactive}`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-colors ${
                        isActive ? theme.iconActive : theme.iconHover
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badgeText && (
                    <span className="px-2 py-[1px] rounded-full text-[10px] font-sans tabular-nums shrink-0 bg-[#0C1829]/90 text-cyan-100/85 border border-cyan-400/30">
                      {item.badgeText}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Sidebar Footer: Storage Summary */}
          <div className="relative z-10 mt-auto px-3 pb-3 pt-2 shrink-0">
            <div className="w-full px-3 py-2 rounded-lg border border-[rgba(148,197,233,0.22)] bg-[#101C28]/90 flex items-center justify-between gap-2 text-[11px] font-sans tabular-nums shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <span className="text-slate-400">
                Tracked Slots:{' '}
                <strong className="text-white">{inventory.length.toLocaleString()}</strong>
              </span>
              <span className="text-slate-600" aria-hidden="true">
                |
              </span>
              <span className="text-slate-400">
                Total Items:{' '}
                <strong className="text-slate-200">{totalItemsCount.toLocaleString()}</strong>
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export const SideNav = React.memo(SideNavComponent);
SideNav.displayName = 'SideNav';
