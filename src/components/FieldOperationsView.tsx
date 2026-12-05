import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  Circle,
  Cpu,
  ExternalLink,
  FlaskConical,
  Gem,
  LayoutGrid,
  PackageCheck,
  Rows3,
  Search,
  Swords,
  X,
} from 'lucide-react';
import { FFXIVItem, InventorySlot, LodestoneCharacter } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import { SyncedQuestState } from '../utils/completionistProgressManager';
import { SyncedCurrencyBalances } from '../utils/currencyTracker';
import { ExpansionName } from '../data/relicSeriesData';
import {
  BOZJA_LOST_ACTIONS,
  BOZJA_MATERIALS,
  BOZJA_MAX_HONOR_RANK,
  BOZJA_MAX_RESISTANCE_RANK,
  BOZJA_MILESTONES,
  EUREKA_LOGOS_ACTIONS,
  EUREKA_MATERIALS,
  EUREKA_MAX_ELEMENTAL_LEVEL,
  EUREKA_MAX_MAGICITE_SLOTS,
  EUREKA_MILESTONES,
  FIELD_OPERATION_ZONES,
  FieldOperationMaterialDef,
  FieldOperationZoneId,
  LogosActionCategory,
  LostActionCategory,
  OCCULT_MATERIALS,
  OCCULT_MAX_KNOWLEDGE_LEVEL,
  OCCULT_MILESTONES,
  PHANTOM_JOBS,
  buildFieldOpInspectableItem,
  buildInventoryCountByName,
  getOwnedQuantityByName,
} from '../utils/fieldOperationsData';
import { deriveFieldOperationsSyncSummary } from '../utils/fieldOperationsManager';
import { formatSlotLocationLabel, getItemLocations } from '../utils/locationHelper';
import { prewarmItemInspector } from '../utils/itemInspectorPrewarm';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { FieldActionIcon } from './FieldActionIcon';
import { FieldActionHoverTooltip } from './FieldActionHoverTooltip';
import { ItemHoverTooltip } from './ItemHoverTooltip';
import { ThemedSelect } from './ThemedSelect';
import { InspectedFieldActionTarget } from './FieldActionDetailModal';
import { FieldOperationMapPanel } from './FieldOperationMapPanel';

interface FieldOperationsViewProps {
  inventory: InventorySlot[];
  character?: LodestoneCharacter | null;
  syncedUnlocks?: SyncedCharacterUnlocks | null;
  syncedQuestState?: SyncedQuestState | null;
  syncedCurrencies?: SyncedCurrencyBalances | null;
  onSelectItem: (item: FFXIVItem, slot?: InventorySlot | null) => void;
  onInspectAction: (target: InspectedFieldActionTarget) => void;
  onJumpToRelicSeries: (seriesId: string, expansion: ExpansionName) => void;
  isDarkMode?: boolean;
}

const LOST_CATEGORY_OPTIONS: ('All' | LostActionCategory)[] = [
  'All',
  'Offensive',
  'Defensive',
  'Restorative',
  'Item-Related',
];

const LOGOS_CATEGORY_OPTIONS: ('All' | LogosActionCategory)[] = [
  'All',
  'Wisdom',
  'Offensive',
  'Defensive',
  'Restorative',
  'Tactical',
];

type ActionViewMode = 'compact' | 'detailed';
type ActionSortMode = 'owned_desc' | 'rank_asc' | 'alpha_asc' | 'category';

const ACTION_SORT_OPTIONS = [
  { value: 'owned_desc', label: 'Fragments / Logograms Owned (High → Low)' },
  { value: 'rank_asc', label: 'Resistance / Elemental Rank (Low → High)' },
  { value: 'alpha_asc', label: 'Alphabetical (A → Z)' },
  { value: 'category', label: 'Category' },
];

const LOST_CATEGORY_ORDER: Record<LostActionCategory, number> = {
  Offensive: 0,
  Defensive: 1,
  Restorative: 2,
  'Item-Related': 3,
};

const LOGOS_CATEGORY_ORDER: Record<LogosActionCategory, number> = {
  Wisdom: 0,
  Offensive: 1,
  Defensive: 2,
  Restorative: 3,
  Tactical: 4,
};

function getLogosElementalRank(primaryLogograms: string[]): number {
  return primaryLogograms.includes('Obscure Logogram') ? 50 : 35;
}

export const FieldOperationsView: React.FC<FieldOperationsViewProps> = ({
  inventory,
  character,
  syncedUnlocks,
  syncedQuestState,
  syncedCurrencies,
  onSelectItem,
  onInspectAction,
  onJumpToRelicSeries,
  isDarkMode = true,
}) => {
  // All three zone accordions start CLOSED by default
  const [expandedZones, setExpandedZones] = useState<Record<FieldOperationZoneId, boolean>>({
    occult_crescent: false,
    bozja_zadnor: false,
    eureka: false,
  });

  // Read-only Search, Layout Mode & Sub-filters
  const [searchQuery, setSearchQuery] = useState('');
  const [actionViewMode, setActionViewMode] = useState<ActionViewMode>('compact');
  const [lostCategoryFilter, setLostCategoryFilter] = useState<'All' | LostActionCategory>('All');
  const [lostOwnedOnly, setLostOwnedOnly] = useState(false);
  const [lostSortMode, setLostSortMode] = useState<ActionSortMode>('owned_desc');
  const [logosCategoryFilter, setLogosCategoryFilter] = useState<'All' | LogosActionCategory>('All');
  const [logosOwnedOnly, setLogosOwnedOnly] = useState(false);
  const [logosSortMode, setLogosSortMode] = useState<ActionSortMode>('owned_desc');
  const [bozjaMaterialTab, setBozjaMaterialTab] = useState<'all' | 'currency' | 'relic' | 'fragment'>('all');
  const [eurekaMaterialTab, setEurekaMaterialTab] = useState<'all' | 'crystal' | 'lockbox' | 'logogram'>('all');

  const [hoveredSlotState, setHoveredSlotState] = useState<{
    slot: InventorySlot;
    rect: DOMRect;
  } | null>(null);

  const [hoveredActionState, setHoveredActionState] = useState<{
    target: InspectedFieldActionTarget;
    rect: DOMRect;
    ownedMaterialCount: number;
    materialLabel: string;
  } | null>(null);

  useEffect(() => {
    if (!hoveredSlotState && !hoveredActionState) return;
    const clear = () => {
      setHoveredSlotState(null);
      setHoveredActionState(null);
    };
    window.addEventListener('scroll', clear, true);
    window.addEventListener('resize', clear);
    return () => {
      window.removeEventListener('scroll', clear, true);
      window.removeEventListener('resize', clear);
    };
  }, [hoveredSlotState, hoveredActionState]);

  const countsByName = useMemo(() => buildInventoryCountByName(inventory), [inventory]);

  const syncSummary = useMemo(
    () =>
      deriveFieldOperationsSyncSummary({
        inventory,
        character,
        syncedUnlocks,
        syncedQuestState,
      }),
    [inventory, character, syncedUnlocks, syncedQuestState]
  );

  const getWalletCurrencyOwned = (matName: string, itemId?: number): number => {
    const keyLower = matName.trim().toLowerCase();
    if (keyLower === 'bozjan cluster' || itemId === 31135) {
      const raw =
        syncedCurrencies?.bozjan_cluster ??
        syncedCurrencies?.['31135'] ??
        syncedCurrencies?.['Bozjan Cluster'];
      if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
        return Math.floor(raw);
      }
    }
    return 0;
  };

  const holsterCountByName = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of syncSummary.bozjaLostFindsHolster || []) {
      const nameLower = entry?.name?.trim().toLowerCase().replace(/\s+/g, ' ');
      const qty = Math.floor(Number(entry?.quantity) || 0);
      if (!nameLower || qty <= 0) continue;
      map.set(nameLower, (map.get(nameLower) || 0) + qty);
    }
    return map;
  }, [syncSummary.bozjaLostFindsHolster]);

  const getLostActionHolsterCount = (actionName: string): number => {
    const lower = actionName.trim().toLowerCase().replace(/\s+/g, ' ');
    return holsterCountByName.get(lower) || 0;
  };

  // Live total tracked Field Operations items in bags/retainers + Currency wallet
  const totalFieldMaterialsOwned = useMemo(() => {
    let total = 0;
    const seenNames = new Set<string>();
    for (const mat of [...OCCULT_MATERIALS, ...BOZJA_MATERIALS, ...EUREKA_MATERIALS]) {
      const key = mat.name.trim().toLowerCase();
      if (seenNames.has(key)) continue;
      seenNames.add(key);
      const bagQty = getOwnedQuantityByName(countsByName, mat.name);
      const walletQty = getWalletCurrencyOwned(mat.name);
      total += Math.max(bagQty, walletQty);
    }
    return total;
  }, [countsByName, syncedCurrencies]);

  const lostReadyCount = useMemo(
    () =>
      BOZJA_LOST_ACTIONS.filter(
        (act) =>
          getOwnedQuantityByName(countsByName, act.fragmentName) > 0 ||
          getLostActionHolsterCount(act.name) > 0
      ).length,
    [countsByName, holsterCountByName]
  );

  const logosReadyCount = useMemo(
    () =>
      EUREKA_LOGOS_ACTIONS.filter((act) =>
        act.primaryLogograms.some((name) => getOwnedQuantityByName(countsByName, name) > 0)
      ).length,
    [countsByName]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Filtered & Sorted Lost Actions
  const filteredLostActions = useMemo(() => {
    const list = BOZJA_LOST_ACTIONS.filter((act) => {
      if (lostCategoryFilter !== 'All' && act.category !== lostCategoryFilter) return false;
      const ownedFrags = getOwnedQuantityByName(countsByName, act.fragmentName);
      const ownedHolster = getLostActionHolsterCount(act.name);
      if (lostOwnedOnly && ownedFrags <= 0 && ownedHolster <= 0) return false;
      if (!normalizedQuery) return true;
      return (
        act.name.toLowerCase().includes(normalizedQuery) ||
        act.fragmentName.toLowerCase().includes(normalizedQuery) ||
        act.effect.toLowerCase().includes(normalizedQuery) ||
        act.subType.toLowerCase().includes(normalizedQuery)
      );
    });

    return [...list].sort((a, b) => {
      const ownedA =
        getOwnedQuantityByName(countsByName, a.fragmentName) + getLostActionHolsterCount(a.name);
      const ownedB =
        getOwnedQuantityByName(countsByName, b.fragmentName) + getLostActionHolsterCount(b.name);
      if (lostSortMode === 'owned_desc') {
        if (ownedB !== ownedA) return ownedB - ownedA;
        if (a.rankRequired !== b.rankRequired) return a.rankRequired - b.rankRequired;
        return a.name.localeCompare(b.name);
      }
      if (lostSortMode === 'rank_asc') {
        if (a.rankRequired !== b.rankRequired) return a.rankRequired - b.rankRequired;
        return a.name.localeCompare(b.name);
      }
      if (lostSortMode === 'category') {
        const catDiff = LOST_CATEGORY_ORDER[a.category] - LOST_CATEGORY_ORDER[b.category];
        if (catDiff !== 0) return catDiff;
        if (ownedB !== ownedA) return ownedB - ownedA;
        return a.name.localeCompare(b.name);
      }
      return a.name.localeCompare(b.name);
    });
  }, [lostCategoryFilter, lostOwnedOnly, lostSortMode, normalizedQuery, countsByName, holsterCountByName]);

  // Filtered & Sorted Logos Actions (driven strictly by live Logogram inventory)
  const filteredLogosActions = useMemo(() => {
    const list = EUREKA_LOGOS_ACTIONS.filter((act) => {
      if (logosCategoryFilter !== 'All' && act.category !== logosCategoryFilter) return false;
      const ownedLogoCount = act.primaryLogograms.reduce(
        (sum, name) => sum + getOwnedQuantityByName(countsByName, name),
        0
      );
      if (logosOwnedOnly && ownedLogoCount <= 0) return false;
      if (!normalizedQuery) return true;
      return (
        act.name.toLowerCase().includes(normalizedQuery) ||
        act.effect.toLowerCase().includes(normalizedQuery) ||
        act.primaryLogograms.some((l) => l.toLowerCase().includes(normalizedQuery)) ||
        act.recipes.some((r) => r.mnemes.some((m) => m.toLowerCase().includes(normalizedQuery)))
      );
    });

    return [...list].sort((a, b) => {
      const ownedA = a.primaryLogograms.reduce(
        (sum, name) => sum + getOwnedQuantityByName(countsByName, name),
        0
      );
      const ownedB = b.primaryLogograms.reduce(
        (sum, name) => sum + getOwnedQuantityByName(countsByName, name),
        0
      );
      if (logosSortMode === 'owned_desc') {
        if (ownedB !== ownedA) return ownedB - ownedA;
        return a.number - b.number;
      }
      if (logosSortMode === 'rank_asc') {
        const rankA = getLogosElementalRank(a.primaryLogograms);
        const rankB = getLogosElementalRank(b.primaryLogograms);
        if (rankA !== rankB) return rankA - rankB;
        return a.number - b.number;
      }
      if (logosSortMode === 'category') {
        const catDiff = LOGOS_CATEGORY_ORDER[a.category] - LOGOS_CATEGORY_ORDER[b.category];
        if (catDiff !== 0) return catDiff;
        if (ownedB !== ownedA) return ownedB - ownedA;
        return a.number - b.number;
      }
      return a.name.localeCompare(b.name);
    });
  }, [logosCategoryFilter, logosOwnedOnly, logosSortMode, normalizedQuery, countsByName]);

  const filteredOccultMaterials = useMemo(() => {
    if (!normalizedQuery) return OCCULT_MATERIALS;
    return OCCULT_MATERIALS.filter(
      (m) =>
        m.name.toLowerCase().includes(normalizedQuery) ||
        m.purpose.toLowerCase().includes(normalizedQuery) ||
        m.groupLabel.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredBozjaMaterials = useMemo(() => {
    return BOZJA_MATERIALS.filter((m) => {
      if (bozjaMaterialTab !== 'all' && m.group !== bozjaMaterialTab) return false;
      if (!normalizedQuery) return true;
      return (
        m.name.toLowerCase().includes(normalizedQuery) ||
        m.purpose.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [bozjaMaterialTab, normalizedQuery]);

  const filteredEurekaMaterials = useMemo(() => {
    return EUREKA_MATERIALS.filter((m) => {
      if (eurekaMaterialTab !== 'all' && m.group !== eurekaMaterialTab) return false;
      if (!normalizedQuery) return true;
      return (
        m.name.toLowerCase().includes(normalizedQuery) ||
        m.purpose.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [eurekaMaterialTab, normalizedQuery]);

  const filteredPhantomJobs = useMemo(() => {
    if (!normalizedQuery) return PHANTOM_JOBS;
    return PHANTOM_JOBS.filter(
      (j) =>
        j.name.toLowerCase().includes(normalizedQuery) ||
        j.roleTag.toLowerCase().includes(normalizedQuery) ||
        j.signatureActions.some((a) => a.toLowerCase().includes(normalizedQuery))
    );
  }, [normalizedQuery]);

  // Auto-expand matching zones only when searchQuery is non-empty
  useEffect(() => {
    if (!normalizedQuery) return;
    setExpandedZones({
      occult_crescent:
        filteredPhantomJobs.length > 0 ||
        filteredOccultMaterials.length > 0 ||
        'occult crescent south horn forked tower'.includes(normalizedQuery),
      bozja_zadnor:
        filteredLostActions.length > 0 ||
        filteredBozjaMaterials.length > 0 ||
        'bozja zadnor resistance delubrum dalriada castrum'.includes(normalizedQuery),
      eureka:
        filteredLogosActions.length > 0 ||
        filteredEurekaMaterials.length > 0 ||
        'eureka anemos pagos pyros hydatos baldesion logos'.includes(normalizedQuery),
    });
  }, [
    normalizedQuery,
    filteredPhantomJobs.length,
    filteredOccultMaterials.length,
    filteredLostActions.length,
    filteredBozjaMaterials.length,
    filteredLogosActions.length,
    filteredEurekaMaterials.length,
  ]);

  const anyExpanded = Object.values(expandedZones).some(Boolean);

  const toggleAllZones = () => {
    const nextState = !anyExpanded;
    setExpandedZones({
      occult_crescent: nextState,
      bozja_zadnor: nextState,
      eureka: nextState,
    });
  };

  const renderMaterialCard = (mat: FieldOperationMaterialDef) => {
    const bagOwned = getOwnedQuantityByName(countsByName, mat.name);
    const { item, slot } = buildFieldOpInspectableItem(mat, inventory);
    const walletOwned = getWalletCurrencyOwned(mat.name, item.id);
    const owned = Math.max(bagOwned, walletOwned);
    const effectiveSlot: InventorySlot =
      walletOwned > 0 && slot.quantity === 0 ? { ...slot, quantity: walletOwned } : slot;
    const locs = getItemLocations(inventory, item.id || -1, mat.name);
    const primaryLoc =
      locs.length > 0
        ? formatSlotLocationLabel(locs[0])
        : walletOwned > 0
        ? 'Currency Wallet'
        : 'Not in storage';
    const extraLocs = locs.length > 1 ? ` +${locs.length - 1}` : '';

    return (
      <button
        key={mat.id}
        type="button"
        onMouseEnter={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setHoveredSlotState({ slot: effectiveSlot, rect });
          prewarmItemInspector(item);
        }}
        onMouseLeave={() => setHoveredSlotState(null)}
        onClick={() => {
          setHoveredSlotState(null);
          onSelectItem(item, effectiveSlot);
        }}
        className={`group rounded-xl border p-3 text-left transition-colors cursor-pointer flex items-center justify-between gap-2.5 ${
          owned > 0
            ? isDarkMode
              ? 'bg-[#08100C] border-lime-500/35 hover:border-lime-400/75 hover:bg-lime-950/25'
              : 'bg-lime-50/50 border-lime-300 hover:border-lime-500'
            : isDarkMode
            ? 'bg-[#070A12] border-slate-800/90 hover:border-lime-500/45 hover:bg-[#0B1117]'
            : 'bg-white border-slate-200 hover:border-lime-400'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <FFXIVItemIcon
            icon={item.icon}
            name={item.name}
            itemId={item.id || undefined}
            category={item.category}
            sizeClassName="w-9 h-9"
          />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-100 group-hover:text-lime-200 truncate flex items-center gap-1">
              <span className="truncate">{mat.name}</span>
              <ExternalLink className="w-3 h-3 opacity-40 group-hover:opacity-100 shrink-0" />
            </div>
            <div className="text-[11px] text-slate-400 truncate mt-0.5">
              {mat.groupLabel} · {primaryLoc}
              {extraLocs}
            </div>
          </div>
        </div>

        <div className="shrink-0 text-right font-mono tabular-nums">
          <div
            className={`text-sm font-bold ${
              owned > 0 ? 'text-lime-400' : 'text-slate-500'
            }`}
          >
            ×{owned.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-500">Owned</div>
        </div>
      </button>
    );
  };

  const milestonesPct =
    syncSummary.totalMilestones > 0
      ? Math.round((syncSummary.totalClearedMilestones / syncSummary.totalMilestones) * 100)
      : 0;
  const demiatmaPct = Math.round((syncSummary.demiatmaOwnedTotal / 18) * 100);
  const logosReadyPct = Math.round((logosReadyCount / 56) * 100);

  return (
    <div id="field-operations-view" className="space-y-5">
      {/* Unified Header & Control Container */}
      <section className="rounded-2xl border border-lime-500/35 bg-[#0d1018] bg-gradient-to-r from-lime-950/45 via-[#111520] to-[#0d1018] p-5 sm:px-6 sm:py-5 shadow-[0_4px_24px_rgba(0,0,0,0.5)]">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="text-xs font-semibold tracking-wide text-lime-400">
              Exploratory Forays · Occult Crescent · Bozja &amp; Zadnor · Eureka
            </div>
            <h1 className="font-display text-xl font-bold tracking-[0.02em] text-white truncate">
              Field Operations
            </h1>
            <p className="text-xs text-slate-400 mt-0.5 max-w-2xl">
              Progression, Phantom Jobs, Lost Actions, all 56 Logos recipes, and bag/retainer currencies &amp; fragments
            </p>
          </div>

          {/* Summary KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0 font-mono tabular-nums">
            <div className="rounded-xl border border-slate-800/90 bg-[#070A12] px-3 py-2">
              <div className="text-[11px] font-sans text-slate-400">Milestones</div>
              <div className="text-sm font-bold text-lime-300 mt-0.5">
                {syncSummary.totalClearedMilestones} / {syncSummary.totalMilestones}{' '}
                <span className="text-xs font-normal text-lime-400/90">({milestonesPct}%)</span>
              </div>
            </div>
            <div className="rounded-xl border border-slate-800/90 bg-[#070A12] px-3 py-2">
              <div className="text-[11px] font-sans text-slate-400">Demiatmas (7.25)</div>
              <div className="text-sm font-bold text-lime-300 mt-0.5">
                {syncSummary.demiatmaOwnedTotal} / 18{' '}
                <span className="text-xs font-normal text-lime-400/90">({demiatmaPct}%)</span>
              </div>
            </div>
            <div className="rounded-xl border border-slate-800/90 bg-[#070A12] px-3 py-2">
              <div className="text-[11px] font-sans text-slate-400">Logos w/ Mats</div>
              <div className="text-sm font-bold text-lime-300 mt-0.5">
                {logosReadyCount} / 56{' '}
                <span className="text-xs font-normal text-lime-400/90">({logosReadyPct}%)</span>
              </div>
            </div>
            <div className="rounded-xl border border-slate-800/90 bg-[#070A12] px-3 py-2">
              <div className="text-[11px] font-sans text-slate-400">Field Mats Owned</div>
              <div className="text-sm font-bold text-lime-300 mt-0.5">
                {totalFieldMaterialsOwned.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        {/* Search & Expand/Collapse Control Bar */}
        <div className="mt-4 pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="field-ops-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Phantom Jobs, Lost Actions, Logos recipes, Logograms, Fragments, Crystals..."
              className="w-full pl-9 pr-8 py-2 rounded-xl text-xs bg-[#070A12] border border-slate-800 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-lime-400/70 focus:ring-1 focus:ring-lime-400/30 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear Field Operations search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            id="field-ops-expand-toggle"
            type="button"
            onClick={toggleAllZones}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-lime-500/35 bg-lime-950/30 hover:bg-lime-950/55 text-lime-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{anyExpanded ? 'Collapse All Zones' : 'Expand All Zones'}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                anyExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </section>

      {/* Three Collapsible Zone Accordion Bars (Newest-to-Oldest, Closed by Default) */}
      <div className="space-y-4">
        {FIELD_OPERATION_ZONES.map((zone) => {
          const isOpen = expandedZones[zone.id];
          const percent =
            zone.id === 'occult_crescent'
              ? syncSummary.occultPercent
              : zone.id === 'bozja_zadnor'
              ? syncSummary.bozjaPercent
              : syncSummary.eurekaPercent;

          const headerMetricText =
            zone.id === 'occult_crescent'
              ? `${syncSummary.occultClearedCount}/${OCCULT_MILESTONES.length} Milestones · ${syncSummary.demiatmaOwnedTotal}/18 Demiatmas`
              : zone.id === 'bozja_zadnor'
              ? `${syncSummary.bozjaClearedCount}/${BOZJA_MILESTONES.length} Raids Cleared · ${lostReadyCount}/${BOZJA_LOST_ACTIONS.length} Actions w/ Fragments`
              : `${syncSummary.eurekaClearedCount}/${EUREKA_MILESTONES.length} Milestones · ${logosReadyCount}/56 Actions w/ Logograms`;

          return (
            <section
              key={zone.id}
              id={`field-zone-${zone.id}`}
              className={`rounded-2xl border overflow-hidden transition-colors ${
                isOpen
                  ? 'bg-[#0B101B] border-lime-500/45 shadow-[0_6px_28px_rgba(0,0,0,0.45)]'
                  : 'bg-[#0A0E1A] border-slate-800 hover:border-lime-500/40'
              }`}
            >
              {/* Accordion Header Row */}
              <div
                role="button"
                tabIndex={0}
                aria-expanded={isOpen}
                onClick={() =>
                  setExpandedZones((prev) => ({
                    ...prev,
                    [zone.id]: !prev[zone.id],
                  }))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setExpandedZones((prev) => ({
                      ...prev,
                      [zone.id]: !prev[zone.id],
                    }));
                  }
                }}
                className={`w-full text-left p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 cursor-pointer transition-colors hover:bg-slate-900/45 ${
                  isOpen ? 'border-b border-slate-800/90' : ''
                }`}
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="font-readable flex flex-wrap items-center gap-2 text-[13px] text-slate-300">
                    <span className="font-sans text-xs font-semibold text-lime-400">
                      {zone.expansion}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Patch {zone.patchRange}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-400">{zone.hubLocation}</span>
                  </div>

                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2 className="font-display text-lg font-bold tracking-[0.02em] text-white">
                      {zone.title}
                    </h2>
                    <span className="font-readable text-[13px] text-slate-300">
                      {zone.subtitle}
                    </span>
                  </div>
                </div>

                {/* Progress Bar + Open Relic Planner Button + Chevron */}
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between xl:justify-end gap-3.5 shrink-0">
                  <div className="w-full sm:w-64 text-right font-mono tabular-nums space-y-1">
                    <div className="text-[11px] font-bold flex items-center justify-end gap-1.5 text-slate-200">
                      <span className="truncate">{headerMetricText}</span>
                      <span className="text-slate-500">·</span>
                      <span className="text-lime-400 shrink-0">{percent}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full overflow-hidden bg-slate-900">
                      <div
                        className="h-full bg-gradient-to-r from-lime-500 to-emerald-400 transition-all duration-200"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onJumpToRelicSeries(zone.relicSeriesId, zone.expansion);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-purple-500/45 bg-purple-950/35 hover:bg-purple-900/45 text-purple-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    title={`Jump to ${zone.relicSeriesTitle} in Relic Weapon & Tool Planner`}
                  >
                    <Award className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                    <span>Open Relic Planner</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>

                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-lime-400' : 'text-slate-400'
                    }`}
                  />
                </div>
              </div>

              {/* Expanded Zone Body */}
              {isOpen && (
                <div className="p-5 space-y-6 bg-[#070A12]">
                  {/* ========================================================== */}
                  {/* ZONE 1: OCCULT CRESCENT (DAWNTRAIL 7.25+)                 */}
                  {/* ========================================================== */}
                  {zone.id === 'occult_crescent' && (
                    <>
                      {/* Knowledge Level & Milestones Row (Strictly Read-Only) */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        {/* Read-Only Knowledge Level Summary */}
                        <div className="lg:col-span-5 rounded-xl border border-slate-800/90 bg-[#0B101B] p-4 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-bold text-white">Knowledge Level</h3>
                              <p className="text-xs text-slate-400">
                                South Horn cap (Lv. {OCCULT_MAX_KNOWLEDGE_LEVEL}) · Forked Tower: Blood prerequisite
                              </p>
                            </div>
                            <span
                              className={`text-xs font-bold font-mono tabular-nums shrink-0 ${
                                syncSummary.occultKnowledgeCapVerified
                                  ? 'text-lime-400'
                                  : syncSummary.occultKnowledgeLevel !== null
                                  ? 'text-cyan-300'
                                  : 'text-slate-300'
                              }`}
                            >
                              {syncSummary.occultKnowledgeLevel !== null
                                ? `Lv. ${syncSummary.occultKnowledgeLevel} / ${OCCULT_MAX_KNOWLEDGE_LEVEL}${syncSummary.occultKnowledgeCapVerified ? ' · Max' : ''}`
                                : `Cap Lv. ${OCCULT_MAX_KNOWLEDGE_LEVEL}`}
                            </span>
                          </div>

                          <div className="w-full h-2 rounded-full overflow-hidden bg-slate-900">
                            <div
                              className="h-full bg-gradient-to-r from-lime-500 to-emerald-400 transition-all duration-200"
                              style={{
                                width: `${
                                  syncSummary.occultKnowledgeLevel !== null
                                    ? Math.min(100, Math.round((syncSummary.occultKnowledgeLevel / OCCULT_MAX_KNOWLEDGE_LEVEL) * 100))
                                    : syncSummary.occultKnowledgeCapVerified
                                    ? 100
                                    : 0
                                }%`,
                              }}
                            />
                          </div>

                          <div className="pt-2 border-t border-slate-800/80 space-y-1.5 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="text-slate-400">Demiatmas in Storage</span>
                              <span className="font-mono tabular-nums font-bold text-lime-300">
                                {syncSummary.demiatmaOwnedTotal} / 18 ({syncSummary.demiatmaReadyTypes}/6 Types Ready)
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-slate-400">Arcanaut&apos;s +2 Pieces</span>
                              <span className="font-mono tabular-nums font-semibold text-slate-200">
                                {syncSummary.arcanautPlus2PiecesCount} Owned
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* South Horn & Forked Tower Milestones */}
                        <div className="lg:col-span-7 rounded-xl border border-slate-800/90 bg-[#0B101B] p-4 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-white">
                              South Horn &amp; Forked Tower: Blood Milestones
                            </h3>
                            <span className="text-[11px] font-mono tabular-nums text-slate-400">
                              {syncSummary.occultClearedCount} / {OCCULT_MILESTONES.length} Cleared
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {OCCULT_MILESTONES.map((ms) => {
                              const status = syncSummary.occultMilestones[ms.id];
                              const done = Boolean(status?.cleared);
                              return (
                                <div
                                  key={ms.id}
                                  className={`rounded-xl border p-2.5 text-left flex items-start gap-2.5 ${
                                    done
                                      ? 'bg-lime-950/30 border-lime-500/45 text-lime-100'
                                      : 'bg-[#070A12] border-slate-800 text-slate-400 opacity-75'
                                  }`}
                                >
                                  {done ? (
                                    <CheckCircle2 className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
                                  ) : (
                                    <Circle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <div className="text-xs font-semibold truncate">{ms.title}</div>
                                    <div className={`text-[11px] truncate ${done ? 'text-slate-300' : 'text-slate-500'}`}>
                                      {ms.subtitle}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Phantom Jobs Mastery Compact Grid (Strictly Read-Only) */}
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-bold text-white">
                              Phantom Jobs Mastery ({PHANTOM_JOBS.length - 1} Jobs + Phantom Freelancer)
                            </h3>
                            <p className="text-xs text-slate-400">
                              Hover or click any Phantom Job for unlock source &amp; signature actions · Lv. 6 grants a Phantom Mastery stack
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-2.5">
                          {filteredPhantomJobs.map((job) => {
                            const target: InspectedFieldActionTarget = {
                              kind: 'phantom',
                              action: job,
                            };
                            return (
                              <button
                                key={job.id}
                                type="button"
                                onMouseEnter={(e) => {
                                  setHoveredActionState({
                                    target,
                                    rect: e.currentTarget.getBoundingClientRect(),
                                    ownedMaterialCount: 0,
                                    materialLabel: '',
                                  });
                                }}
                                onMouseLeave={() => setHoveredActionState(null)}
                                onClick={() => {
                                  setHoveredActionState(null);
                                  onInspectAction(target);
                                }}
                                className="group rounded-xl border border-slate-800/90 bg-[#0B101B] hover:border-lime-500/45 hover:bg-[#0F1624] p-2.5 text-left transition-colors cursor-pointer flex flex-col justify-between gap-2"
                              >
                                <div className="min-w-0 space-y-1">
                                  <div className="text-[10.5px] font-medium text-lime-400 truncate">
                                    {job.roleTag}
                                  </div>
                                  <h4 className="text-xs font-bold text-white group-hover:text-lime-200 leading-snug truncate">
                                    {job.name}
                                  </h4>
                                </div>

                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="px-1.5 py-0.5 rounded bg-[#070A12] border border-slate-800 text-[10px] font-mono tabular-nums font-bold text-slate-300">
                                    Max Lv. {job.maxLevel}
                                  </span>
                                  <ExternalLink className="w-3 h-3 text-slate-600 group-hover:text-lime-300 shrink-0" />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Occult Crescent Interactive Zone Map & Spawn Coordinates */}
                      <FieldOperationMapPanel
                        zoneId="occult_crescent"
                        inventory={inventory}
                        countsByName={countsByName}
                        onSelectItem={onSelectItem}
                        isDarkMode={isDarkMode}
                      />

                      {/* Occult Crescent Live Currencies, Coffers & Relic Materials */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <PackageCheck className="w-4 h-4 text-lime-400" />
                            <span>Occult Crescent Currencies, Coffers &amp; Relic Materials (Live Bags &amp; Retainers)</span>
                          </h3>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                          {filteredOccultMaterials.map(renderMaterialCard)}
                        </div>
                      </div>
                    </>
                  )}

                  {/* ========================================================== */}
                  {/* ZONE 2: BOZJA & ZADNOR (SHADOWBRINGERS 5.35–5.55)          */}
                  {/* ========================================================== */}
                  {zone.id === 'bozja_zadnor' && (
                    <>
                      {/* Resistance Rank, Honors & Raid Milestones (Strictly Read-Only) */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        {/* Read-Only Resistance Rank + Honors */}
                        <div className="lg:col-span-6 rounded-xl border border-slate-800/90 bg-[#0B101B] p-4 space-y-4">
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="text-sm font-bold text-white">Resistance Rank</h3>
                                <p className="text-xs text-slate-400">
                                  Rank 10 unlocks Castrum · Rank {BOZJA_MAX_RESISTANCE_RANK} unlocks Resistance Honors
                                </p>
                              </div>
                              <span
                                className={`text-xs font-bold font-mono tabular-nums shrink-0 ${
                                  syncSummary.bozjaRank25Verified
                                    ? 'text-lime-400'
                                    : syncSummary.bozjaResistanceRank !== null
                                    ? 'text-cyan-300'
                                    : 'text-slate-400'
                                }`}
                              >
                                {syncSummary.bozjaResistanceRank !== null
                                  ? `Rank ${syncSummary.bozjaResistanceRank} / ${BOZJA_MAX_RESISTANCE_RANK}${syncSummary.bozjaRank25Verified ? ' · Max Rank' : ''}`
                                  : `Rank — / ${BOZJA_MAX_RESISTANCE_RANK}`}
                              </span>
                            </div>

                            <div className="w-full h-2 rounded-full overflow-hidden bg-slate-900">
                              <div
                                className="h-full bg-gradient-to-r from-lime-500 to-emerald-400 transition-all duration-200"
                                style={{
                                  width: `${
                                    syncSummary.bozjaResistanceRank !== null
                                      ? Math.min(100, Math.round((syncSummary.bozjaResistanceRank / BOZJA_MAX_RESISTANCE_RANK) * 100))
                                      : 0
                                  }%`,
                                }}
                              />
                            </div>

                            {(syncSummary.bozjaMettle !== null || syncSummary.bozjaLostFindsCacheCount !== null) && (
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-300 pt-0.5">
                                {syncSummary.bozjaMettle !== null && (
                                  <span>
                                    Mettle: <strong className="text-lime-300">{syncSummary.bozjaMettle.toLocaleString()}</strong>
                                    {syncSummary.bozjaNextRankMettle !== null && syncSummary.bozjaNextRankMettle > 0 && (
                                      <span className="text-slate-400">
                                        {' '}/ {syncSummary.bozjaNextRankMettle.toLocaleString()} next
                                      </span>
                                    )}
                                  </span>
                                )}
                                {syncSummary.bozjaLostFindsCacheCount !== null && (
                                  <span>
                                    Lost Finds Holster: <strong className="text-cyan-300">{syncSummary.bozjaLostFindsCacheCount}</strong>
                                  </span>
                                )}
                              </div>
                            )}

                            {syncSummary.bozjaLostFindsHolster.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {syncSummary.bozjaLostFindsHolster.slice(0, 8).map((item, idx) => (
                                  <span
                                    key={`${item.name}-${idx}`}
                                    className="px-2 py-0.5 rounded bg-[#070A12] border border-cyan-500/30 text-[10.5px] font-mono text-cyan-200"
                                  >
                                    {item.name} ×{item.quantity}
                                  </span>
                                ))}
                                {syncSummary.bozjaLostFindsHolster.length > 8 && (
                                  <span className="px-2 py-0.5 rounded bg-[#070A12] border border-slate-800 text-[10.5px] font-mono text-slate-400">
                                    +{syncSummary.bozjaLostFindsHolster.length - 8} more
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Read-Only Resistance Honors / Rays */}
                          <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-200">
                                Resistance Honors / Rays
                              </span>
                              <span className="font-mono tabular-nums text-slate-400">
                                {syncSummary.bozjaValorRank !== null &&
                                syncSummary.bozjaFortitudeRank !== null &&
                                syncSummary.bozjaSuccorRank !== null
                                  ? `${syncSummary.bozjaValorRank + syncSummary.bozjaFortitudeRank + syncSummary.bozjaSuccorRank} / ${BOZJA_MAX_HONOR_RANK * 3} Stacks`
                                  : `— / ${BOZJA_MAX_HONOR_RANK * 3} Stacks`}
                              </span>
                            </div>

                            <div className="grid grid-cols-3 gap-2">
                              {(
                                [
                                  ['valor', 'Valor', '+Damage', syncSummary.bozjaValorRank],
                                  ['fortitude', 'Fortitude', '+Max HP', syncSummary.bozjaFortitudeRank],
                                  ['succor', 'Succor', '+Healing', syncSummary.bozjaSuccorRank],
                                ] as const
                              ).map(([key, label, sub, rankVal]) => (
                                <div
                                  key={key}
                                  className="rounded-lg border border-slate-800 bg-[#070A12] p-2.5 space-y-1"
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-white">
                                      {label}
                                    </span>
                                    <span
                                      className={`text-[11px] font-mono tabular-nums font-bold ${
                                        rankVal !== null && rankVal > 0 ? 'text-lime-300' : 'text-slate-400'
                                      }`}
                                    >
                                      {rankVal !== null ? `${rankVal}/${BOZJA_MAX_HONOR_RANK}` : `— / ${BOZJA_MAX_HONOR_RANK}`}
                                    </span>
                                  </div>
                                  <div className="text-[10.5px] text-slate-400">{sub}</div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Bozja & Zadnor Raid Milestones */}
                        <div className="lg:col-span-6 rounded-xl border border-slate-800/90 bg-[#0B101B] p-4 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-white">
                              Bozja &amp; Zadnor Raid Clears
                            </h3>
                            <span className="text-[11px] font-mono tabular-nums text-slate-400">
                              {syncSummary.bozjaClearedCount} / {BOZJA_MILESTONES.length} Cleared
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {BOZJA_MILESTONES.map((ms) => {
                              const status = syncSummary.bozjaMilestones[ms.id];
                              const done = Boolean(status?.cleared);
                              return (
                                <div
                                  key={ms.id}
                                  className={`rounded-xl border p-3 text-left flex items-start gap-2.5 ${
                                    done
                                      ? 'bg-lime-950/30 border-lime-500/45 text-lime-100'
                                      : 'bg-[#070A12] border-slate-800 text-slate-400 opacity-75'
                                  }`}
                                >
                                  {done ? (
                                    <CheckCircle2 className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
                                  ) : (
                                    <Circle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold">{ms.title}</div>
                                    <div className={`text-[11px] mt-0.5 ${done ? 'text-slate-300' : 'text-slate-500'}`}>
                                      {ms.subtitle}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Bozja & Zadnor Interactive Zone Maps & Spawn Coordinates */}
                      <FieldOperationMapPanel
                        zoneId="bozja_zadnor"
                        inventory={inventory}
                        countsByName={countsByName}
                        onSelectItem={onSelectItem}
                        isDarkMode={isDarkMode}
                      />

                      {/* Lost Actions Codex (Icons + Compact Grid / Detailed Cards + Sort & Filter) */}
                      <div className="space-y-3">
                        <div className="flex flex-col gap-2.5">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div>
                              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                                <Swords className="w-4 h-4 text-lime-400" />
                                <span>
                                  Lost Actions Codex ({lostReadyCount} / {BOZJA_LOST_ACTIONS.length} with Fragments or Holster)
                                </span>
                              </h3>
                              <p className="text-xs text-slate-400">
                                Hover for full effects or click any Lost Action to inspect Forgotten Fragments in your bags/retainers
                              </p>
                            </div>

                            {/* Compact Grid / Detailed Cards Toggle */}
                            <div
                              role="group"
                              aria-label="Lost Actions layout mode"
                              className="inline-flex items-center h-9 p-0.5 rounded-xl border text-[11px] font-semibold shrink-0 bg-[#07090E] border-slate-800/90 self-start sm:self-auto"
                            >
                              <button
                                type="button"
                                aria-pressed={actionViewMode === 'compact'}
                                onClick={() => setActionViewMode('compact')}
                                className={`inline-flex items-center gap-1.5 h-full px-2.5 rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                                  actionViewMode === 'compact'
                                    ? 'bg-lime-500/20 text-lime-200 border-lime-400/50 shadow-[0_0_8px_rgba(132,204,22,0.2)]'
                                    : 'border-transparent text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                                <span>Compact Grid</span>
                              </button>
                              <button
                                type="button"
                                aria-pressed={actionViewMode === 'detailed'}
                                onClick={() => setActionViewMode('detailed')}
                                className={`inline-flex items-center gap-1.5 h-full px-2.5 rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                                  actionViewMode === 'detailed'
                                    ? 'bg-lime-500/20 text-lime-200 border-lime-400/50 shadow-[0_0_8px_rgba(132,204,22,0.2)]'
                                    : 'border-transparent text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                <Rows3 className="w-3.5 h-3.5 shrink-0" />
                                <span>Detailed Cards</span>
                              </button>
                            </div>
                          </div>

                          {/* Category Pills + Owned Mats Only + Sort Dropdown */}
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {LOST_CATEGORY_OPTIONS.map((cat) => (
                                <button
                                  key={cat}
                                  type="button"
                                  onClick={() => setLostCategoryFilter(cat)}
                                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                    lostCategoryFilter === cat
                                      ? 'bg-lime-500/20 border-lime-400/60 text-lime-300'
                                      : 'bg-[#0B101B] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                                  }`}
                                >
                                  {cat}
                                </button>
                              ))}

                              <button
                                type="button"
                                aria-pressed={lostOwnedOnly}
                                onClick={() => setLostOwnedOnly((v) => !v)}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                  lostOwnedOnly
                                    ? 'bg-lime-500/20 border-lime-400/60 text-lime-200'
                                    : 'bg-[#0B101B] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                                }`}
                              >
                                Owned Mats Only
                              </button>
                            </div>

                            <ThemedSelect
                              ariaLabel="Sort Lost Actions"
                              accentColor="lime"
                              value={lostSortMode}
                              onChange={(val) => setLostSortMode(val as ActionSortMode)}
                              options={ACTION_SORT_OPTIONS}
                              className="w-full lg:w-72"
                            />
                          </div>
                        </div>

                        {filteredLostActions.length === 0 ? (
                          <div className="rounded-xl border border-slate-800/90 bg-[#0B101B] p-6 text-center text-xs text-slate-400">
                            No Lost Actions match the active filter.
                          </div>
                        ) : actionViewMode === 'compact' ? (
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-2">
                            {filteredLostActions.map((act) => {
                              const fragCount = getOwnedQuantityByName(countsByName, act.fragmentName);
                              const holsterCount = getLostActionHolsterCount(act.name);
                              const hasReady = fragCount > 0 || holsterCount > 0;
                              const target: InspectedFieldActionTarget = { kind: 'lost', action: act };

                              return (
                                <button
                                  key={act.id}
                                  type="button"
                                  onMouseEnter={(e) => {
                                    setHoveredActionState({
                                      target,
                                      rect: e.currentTarget.getBoundingClientRect(),
                                      ownedMaterialCount: fragCount,
                                      materialLabel: act.fragmentName,
                                    });
                                  }}
                                  onMouseLeave={() => setHoveredActionState(null)}
                                  onClick={() => {
                                    setHoveredActionState(null);
                                    onInspectAction(target);
                                  }}
                                  className={`group rounded-xl border p-2.5 text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                                    hasReady
                                      ? 'bg-[#09120D] border-lime-500/35 hover:border-lime-400/75'
                                      : 'bg-[#0B101B] border-slate-800/90 hover:border-lime-500/45'
                                  }`}
                                >
                                  <div className="flex items-start gap-2 min-w-0">
                                    <FieldActionIcon
                                      actionId={act.id}
                                      name={act.name}
                                      category={act.category}
                                      cornerMaterialName={act.fragmentName}
                                      cornerOwned={hasReady}
                                      sizeClassName="w-9 h-9"
                                      cornerSizeClassName="w-3.5 h-3.5"
                                    />
                                    <div className="min-w-0 flex-1">
                                      <h4 className="text-xs font-bold text-white group-hover:text-lime-200 line-clamp-2 leading-snug">
                                        {act.name}
                                      </h4>
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono tabular-nums">
                                    <span className="px-1.5 py-0.5 rounded bg-[#070A12] border border-slate-800 text-slate-300 font-semibold">
                                      R{act.rankRequired}+
                                    </span>
                                    <div className="flex items-center gap-1 flex-wrap justify-end">
                                      {holsterCount > 0 && (
                                        <span className="px-1.5 py-0.5 rounded border font-bold whitespace-nowrap bg-cyan-500/15 border-cyan-500/40 text-cyan-300">
                                          ×{holsterCount} Holster
                                        </span>
                                      )}
                                      <span
                                        className={`px-1.5 py-0.5 rounded border font-bold whitespace-nowrap ${
                                          fragCount > 0
                                            ? 'bg-lime-500/15 border-lime-500/40 text-lime-300'
                                            : 'bg-[#070A12] border-slate-800/80 text-slate-500'
                                        }`}
                                      >
                                        ×{fragCount.toLocaleString()} {holsterCount > 0 ? 'Frags' : 'Owned'}
                                      </span>
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                            {filteredLostActions.map((act) => {
                              const fragCount = getOwnedQuantityByName(countsByName, act.fragmentName);
                              const holsterCount = getLostActionHolsterCount(act.name);
                              const hasReady = fragCount > 0 || holsterCount > 0;
                              const target: InspectedFieldActionTarget = { kind: 'lost', action: act };

                              return (
                                <button
                                  key={act.id}
                                  type="button"
                                  onMouseEnter={(e) => {
                                    setHoveredActionState({
                                      target,
                                      rect: e.currentTarget.getBoundingClientRect(),
                                      ownedMaterialCount: fragCount,
                                      materialLabel: act.fragmentName,
                                    });
                                  }}
                                  onMouseLeave={() => setHoveredActionState(null)}
                                  onClick={() => {
                                    setHoveredActionState(null);
                                    onInspectAction(target);
                                  }}
                                  className={`group rounded-xl border p-3.5 text-left transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                                    hasReady
                                      ? 'bg-[#09120D] border-lime-500/35 hover:border-lime-400/75'
                                      : 'bg-[#0B101B] border-slate-800/90 hover:border-lime-500/45'
                                  }`}
                                >
                                  <div className="space-y-2">
                                    <div className="flex items-start justify-between gap-2.5">
                                      <div className="flex items-start gap-2.5 min-w-0">
                                        <FieldActionIcon
                                          actionId={act.id}
                                          name={act.name}
                                          category={act.category}
                                          cornerMaterialName={act.fragmentName}
                                          cornerOwned={hasReady}
                                          sizeClassName="w-10 h-10"
                                          cornerSizeClassName="w-4 h-4"
                                        />
                                        <div className="min-w-0">
                                          <div className="text-[11px] text-lime-400 font-medium">
                                            {act.category} · {act.subType} · Rank {act.rankRequired}+
                                          </div>
                                          <h4 className="text-sm font-bold text-white group-hover:text-lime-200 truncate">
                                            {act.name}
                                          </h4>
                                        </div>
                                      </div>
                                      <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-lime-300 shrink-0 mt-0.5" />
                                    </div>

                                    <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                                      {act.effect}
                                    </p>
                                  </div>

                                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2 text-[11px]">
                                    <span className="text-slate-400 truncate">
                                      {act.fragmentName}
                                    </span>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      {holsterCount > 0 && (
                                        <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/35 font-mono tabular-nums font-bold text-cyan-300 whitespace-nowrap">
                                          ×{holsterCount} in Holster
                                        </span>
                                      )}
                                      <span
                                        className={`font-mono tabular-nums font-bold whitespace-nowrap ${
                                          fragCount > 0 ? 'text-lime-400' : 'text-slate-500'
                                        }`}
                                      >
                                        ×{fragCount.toLocaleString()} {holsterCount > 0 ? 'Frags' : 'Owned'}
                                      </span>
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Bozja Currencies, Relic Memories & Forgotten Fragments */}
                      <div className="space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <PackageCheck className="w-4 h-4 text-lime-400" />
                            <span>
                              Bozjan Currencies, Resistance Relic Memories &amp; Fragments (Live Bags &amp; Retainers)
                            </span>
                          </h3>
                          <ThemedSelect
                            ariaLabel="Filter Bozja Materials"
                            accentColor="lime"
                            value={bozjaMaterialTab}
                            onChange={(val) =>
                              setBozjaMaterialTab(
                                val as 'all' | 'currency' | 'relic' | 'fragment'
                              )
                            }
                            options={[
                              { value: 'all', label: 'All Bozja Items' },
                              { value: 'currency', label: 'Clusters & Coins' },
                              { value: 'relic', label: 'Resistance Relic Memories' },
                              { value: 'fragment', label: 'Forgotten Fragments' },
                            ]}
                            className="w-full sm:w-56"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                          {filteredBozjaMaterials.map(renderMaterialCard)}
                        </div>
                      </div>
                    </>
                  )}

                  {/* ========================================================== */}
                  {/* ZONE 3: EUREKA (STORMBLOOD 4.25–4.55)                     */}
                  {/* ========================================================== */}
                  {zone.id === 'eureka' && (
                    <>
                      {/* Elemental Level, Magicite Board & Milestones (Strictly Read-Only) */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        <div className="lg:col-span-6 rounded-xl border border-slate-800/90 bg-[#0B101B] p-4 space-y-4">
                          {/* Read-Only Elemental Level */}
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="text-sm font-bold text-white">Elemental Level</h3>
                                <p className="text-xs text-slate-400">
                                  Anemos (1–20) · Pagos (20–35) · Pyros (35–50) · Hydatos (50–60)
                                </p>
                              </div>
                              <span
                                className={`text-xs font-bold font-mono tabular-nums shrink-0 ${
                                  syncSummary.eurekaLevel60Verified
                                    ? 'text-lime-400'
                                    : syncSummary.eurekaElementalLevel !== null
                                    ? 'text-cyan-300'
                                    : 'text-slate-300'
                                }`}
                              >
                                {syncSummary.eurekaElementalLevel !== null
                                  ? `Lv. ${syncSummary.eurekaElementalLevel} / ${EUREKA_MAX_ELEMENTAL_LEVEL}${syncSummary.eurekaLevel60Verified ? ' · Max' : ''}`
                                  : `Cap Lv. ${EUREKA_MAX_ELEMENTAL_LEVEL}`}
                              </span>
                            </div>

                            <div className="w-full h-2 rounded-full overflow-hidden bg-slate-900">
                              <div
                                className="h-full bg-gradient-to-r from-lime-500 to-emerald-400 transition-all duration-200"
                                style={{
                                  width: `${
                                    syncSummary.eurekaElementalLevel !== null
                                      ? Math.min(100, Math.round((syncSummary.eurekaElementalLevel / EUREKA_MAX_ELEMENTAL_LEVEL) * 100))
                                      : syncSummary.eurekaLevel60Verified
                                      ? 100
                                      : 0
                                  }%`,
                                }}
                              />
                            </div>

                            {syncSummary.eurekaElementalExp !== null && syncSummary.eurekaElementalExp > 0 && (
                              <div className="text-[11px] font-mono tabular-nums text-slate-400">
                                Elemental EXP: <strong className="text-cyan-300">{syncSummary.eurekaElementalExp.toLocaleString()}</strong>
                              </div>
                            )}
                          </div>

                          {/* Read-Only Magicite Board + Logos Manipulator */}
                          <div className="pt-3 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-2">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-slate-200">Magicite Board</span>
                                <span className="font-mono tabular-nums text-slate-400">
                                  Max {EUREKA_MAX_MAGICITE_SLOTS} Slots
                                </span>
                              </div>
                              <div className="grid grid-cols-7 gap-1">
                                {[1, 2, 3, 4, 5, 6, 7].map((slotNum) => {
                                  const isBaseSlot = slotNum <= 3;
                                  const verifiedUnlocked =
                                    syncSummary.eurekaLevel60Verified || isBaseSlot;
                                  return (
                                    <div
                                      key={slotNum}
                                      className={`py-1.5 rounded-lg border text-xs font-mono font-bold text-center ${
                                        verifiedUnlocked
                                          ? 'bg-lime-500/15 border-lime-500/45 text-lime-300'
                                          : 'bg-[#070A12] border-slate-800 text-slate-500'
                                      }`}
                                      title={
                                        isBaseSlot
                                          ? `Magicite Slot ${slotNum} (Base)`
                                          : `Magicite Slot ${slotNum} (Optional Upgrade)`
                                      }
                                    >
                                      {slotNum}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="space-y-2">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-slate-200">
                                  Logos Manipulator
                                </span>
                                <span className="font-mono tabular-nums text-slate-400">
                                  {syncSummary.eurekaLogosUnlockedCount !== null
                                    ? `${syncSummary.eurekaLogosUnlockedCount} / 56 Unlocked`
                                    : '56 Actions'}
                                </span>
                              </div>
                              <div
                                className={`w-full py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                                  syncSummary.eurekaLogosManipulatorVerified
                                    ? 'bg-lime-500/15 border-lime-500/45 text-lime-300'
                                    : 'bg-[#070A12] border-slate-800 text-slate-400'
                                }`}
                              >
                                {syncSummary.eurekaLogosManipulatorVerified ? (
                                  <>
                                    <CheckCircle2 className="w-3.5 h-3.5 text-lime-400" />
                                    <span>
                                      {syncSummary.eurekaLogosUnlockedCount !== null
                                        ? `${syncSummary.eurekaLogosUnlockedCount} / 56 Logos Unlocked`
                                        : 'Logos Manipulator Unlocked'}
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <Cpu className="w-3.5 h-3.5 text-slate-400" />
                                    <span>Pyros &amp; Hydatos System</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Eureka Milestones */}
                        <div className="lg:col-span-6 rounded-xl border border-slate-800/90 bg-[#0B101B] p-4 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-white">
                              Eureka &amp; Baldesion Arsenal Progression
                            </h3>
                            <span className="text-[11px] font-mono tabular-nums text-slate-400">
                              {syncSummary.eurekaClearedCount} / {EUREKA_MILESTONES.length} Cleared
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {EUREKA_MILESTONES.map((ms) => {
                              const status = syncSummary.eurekaMilestones[ms.id];
                              const done = Boolean(status?.cleared);
                              return (
                                <div
                                  key={ms.id}
                                  className={`rounded-xl border p-3 text-left flex items-start gap-2.5 ${
                                    done
                                      ? 'bg-lime-950/30 border-lime-500/45 text-lime-100'
                                      : 'bg-[#070A12] border-slate-800 text-slate-400 opacity-75'
                                  }`}
                                >
                                  {done ? (
                                    <CheckCircle2 className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
                                  ) : (
                                    <Circle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold">{ms.title}</div>
                                    <div className={`text-[11px] mt-0.5 ${done ? 'text-slate-300' : 'text-slate-500'}`}>
                                      {ms.subtitle}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Eureka Interactive Zone Maps & Spawn Coordinates */}
                      <FieldOperationMapPanel
                        zoneId="eureka"
                        inventory={inventory}
                        countsByName={countsByName}
                        onSelectItem={onSelectItem}
                        isDarkMode={isDarkMode}
                      />

                      {/* All 56 Logos Actions Codex (Icons + Compact Grid / Detailed Cards + Sort & Filter) */}
                      <div className="space-y-3">
                        <div className="flex flex-col gap-2.5">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div>
                              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                                <FlaskConical className="w-4 h-4 text-lime-400" />
                                <span>
                                  Logos Actions Codex ({logosReadyCount} / 56 with Logograms in Storage)
                                </span>
                              </h3>
                              <p className="text-xs text-slate-400">
                                All 56 Logos Actions unlock Elemental Armor +2 forging. Hover for full effects or click to view Mneme synthesis recipes &amp; Logograms.
                              </p>
                            </div>

                            {/* Compact Grid / Detailed Cards Toggle */}
                            <div
                              role="group"
                              aria-label="Logos Actions layout mode"
                              className="inline-flex items-center h-9 p-0.5 rounded-xl border text-[11px] font-semibold shrink-0 bg-[#07090E] border-slate-800/90 self-start sm:self-auto"
                            >
                              <button
                                type="button"
                                aria-pressed={actionViewMode === 'compact'}
                                onClick={() => setActionViewMode('compact')}
                                className={`inline-flex items-center gap-1.5 h-full px-2.5 rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                                  actionViewMode === 'compact'
                                    ? 'bg-lime-500/20 text-lime-200 border-lime-400/50 shadow-[0_0_8px_rgba(132,204,22,0.2)]'
                                    : 'border-transparent text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                                <span>Compact Grid</span>
                              </button>
                              <button
                                type="button"
                                aria-pressed={actionViewMode === 'detailed'}
                                onClick={() => setActionViewMode('detailed')}
                                className={`inline-flex items-center gap-1.5 h-full px-2.5 rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                                  actionViewMode === 'detailed'
                                    ? 'bg-lime-500/20 text-lime-200 border-lime-400/50 shadow-[0_0_8px_rgba(132,204,22,0.2)]'
                                    : 'border-transparent text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                <Rows3 className="w-3.5 h-3.5 shrink-0" />
                                <span>Detailed Cards</span>
                              </button>
                            </div>
                          </div>

                          {/* Category Pills + Owned Mats Only + Sort Dropdown */}
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {LOGOS_CATEGORY_OPTIONS.map((cat) => (
                                <button
                                  key={cat}
                                  type="button"
                                  onClick={() => setLogosCategoryFilter(cat)}
                                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                    logosCategoryFilter === cat
                                      ? 'bg-lime-500/20 border-lime-400/60 text-lime-300'
                                      : 'bg-[#0B101B] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                                  }`}
                                >
                                  {cat}
                                </button>
                              ))}

                              <button
                                type="button"
                                aria-pressed={logosOwnedOnly}
                                onClick={() => setLogosOwnedOnly((v) => !v)}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                  logosOwnedOnly
                                    ? 'bg-lime-500/20 border-lime-400/60 text-lime-200'
                                    : 'bg-[#0B101B] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                                }`}
                              >
                                Owned Mats Only
                              </button>
                            </div>

                            <ThemedSelect
                              ariaLabel="Sort Logos Actions"
                              accentColor="lime"
                              value={logosSortMode}
                              onChange={(val) => setLogosSortMode(val as ActionSortMode)}
                              options={ACTION_SORT_OPTIONS}
                              className="w-full lg:w-72"
                            />
                          </div>
                        </div>

                        {filteredLogosActions.length === 0 ? (
                          <div className="rounded-xl border border-slate-800/90 bg-[#0B101B] p-6 text-center text-xs text-slate-400">
                            No Logos Actions match the active filter.
                          </div>
                        ) : actionViewMode === 'compact' ? (
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-2">
                            {filteredLogosActions.map((act) => {
                              const primaryLogo = act.primaryLogograms[0];
                              const ownedLogoCount = act.primaryLogograms.reduce(
                                (sum, name) => sum + getOwnedQuantityByName(countsByName, name),
                                0
                              );
                              const elRank = getLogosElementalRank(act.primaryLogograms);
                              const target: InspectedFieldActionTarget = { kind: 'logos', action: act };
                              const matLabel =
                                primaryLogo +
                                (act.primaryLogograms.length > 1
                                  ? ` +${act.primaryLogograms.length - 1}`
                                  : '');

                              return (
                                <button
                                  key={act.id}
                                  type="button"
                                  onMouseEnter={(e) => {
                                    setHoveredActionState({
                                      target,
                                      rect: e.currentTarget.getBoundingClientRect(),
                                      ownedMaterialCount: ownedLogoCount,
                                      materialLabel: matLabel,
                                    });
                                  }}
                                  onMouseLeave={() => setHoveredActionState(null)}
                                  onClick={() => {
                                    setHoveredActionState(null);
                                    onInspectAction(target);
                                  }}
                                  className={`group rounded-xl border p-2.5 text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                                    ownedLogoCount > 0
                                      ? 'bg-[#09120D] border-lime-500/35 hover:border-lime-400/75'
                                      : 'bg-[#0B101B] border-slate-800/90 hover:border-lime-500/45'
                                  }`}
                                >
                                  <div className="flex items-start gap-2 min-w-0">
                                    <FieldActionIcon
                                      actionId={act.id}
                                      name={act.name}
                                      category={act.category}
                                      cornerMaterialName={primaryLogo}
                                      cornerOwned={ownedLogoCount > 0}
                                      sizeClassName="w-9 h-9"
                                      cornerSizeClassName="w-3.5 h-3.5"
                                    />
                                    <div className="min-w-0 flex-1">
                                      <h4 className="text-xs font-bold text-white group-hover:text-lime-200 line-clamp-2 leading-snug">
                                        {act.name}
                                      </h4>
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between gap-1 text-[10px] font-mono tabular-nums">
                                    <span className="px-1.5 py-0.5 rounded bg-[#070A12] border border-slate-800 text-slate-300 font-semibold">
                                      EL {elRank}+
                                    </span>
                                    <span
                                      className={`px-1.5 py-0.5 rounded border font-bold whitespace-nowrap ${
                                        ownedLogoCount > 0
                                          ? 'bg-lime-500/15 border-lime-500/40 text-lime-300'
                                          : 'bg-[#070A12] border-slate-800/80 text-slate-500'
                                      }`}
                                    >
                                      ×{ownedLogoCount.toLocaleString()} Owned
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                            {filteredLogosActions.map((act) => {
                              const primaryLogo = act.primaryLogograms[0];
                              const ownedLogoCount = act.primaryLogograms.reduce(
                                (sum, name) => sum + getOwnedQuantityByName(countsByName, name),
                                0
                              );
                              const elRank = getLogosElementalRank(act.primaryLogograms);
                              const firstRecipeText = act.recipes[0]?.mnemes.join(' + ') || '';
                              const target: InspectedFieldActionTarget = { kind: 'logos', action: act };
                              const matLabel =
                                primaryLogo +
                                (act.primaryLogograms.length > 1
                                  ? ` +${act.primaryLogograms.length - 1}`
                                  : '');

                              return (
                                <button
                                  key={act.id}
                                  type="button"
                                  onMouseEnter={(e) => {
                                    setHoveredActionState({
                                      target,
                                      rect: e.currentTarget.getBoundingClientRect(),
                                      ownedMaterialCount: ownedLogoCount,
                                      materialLabel: matLabel,
                                    });
                                  }}
                                  onMouseLeave={() => setHoveredActionState(null)}
                                  onClick={() => {
                                    setHoveredActionState(null);
                                    onInspectAction(target);
                                  }}
                                  className={`group rounded-xl border p-3.5 text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                                    ownedLogoCount > 0
                                      ? 'bg-[#09120D] border-lime-500/35 hover:border-lime-400/75'
                                      : 'bg-[#0B101B] border-slate-800/90 hover:border-lime-500/45'
                                  }`}
                                >
                                  <div className="space-y-2">
                                    <div className="flex items-start justify-between gap-2.5">
                                      <div className="flex items-start gap-2.5 min-w-0">
                                        <FieldActionIcon
                                          actionId={act.id}
                                          name={act.name}
                                          category={act.category}
                                          cornerMaterialName={primaryLogo}
                                          cornerOwned={ownedLogoCount > 0}
                                          sizeClassName="w-10 h-10"
                                          cornerSizeClassName="w-4 h-4"
                                        />
                                        <div className="min-w-0">
                                          <div className="text-[11px] font-medium text-lime-400 flex items-center gap-1.5">
                                            <span className="font-mono tabular-nums">
                                              #{String(act.number).padStart(2, '0')} · EL {elRank}+
                                            </span>
                                            <span aria-hidden="true">·</span>
                                            <span>{act.category}</span>
                                          </div>
                                          <h4 className="text-sm font-bold text-white group-hover:text-lime-200 truncate">
                                            {act.name}
                                          </h4>
                                        </div>
                                      </div>
                                      <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-lime-300 shrink-0 mt-0.5" />
                                    </div>

                                    <div className="text-[11.5px] text-slate-300 truncate">
                                      <span className="text-slate-500">Recipe:</span> {firstRecipeText}
                                    </div>
                                  </div>

                                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2 text-[11px]">
                                    <span className="text-slate-400 truncate">
                                      {matLabel}
                                    </span>
                                    <span
                                      className={`font-mono tabular-nums font-bold shrink-0 whitespace-nowrap ${
                                        ownedLogoCount > 0 ? 'text-lime-400' : 'text-slate-500'
                                      }`}
                                    >
                                      ×{ownedLogoCount.toLocaleString()} Owned
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Eureka Crystals, Lockboxes & Logograms */}
                      <div className="space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <Gem className="w-4 h-4 text-lime-400" />
                            <span>
                              Eureka Crystals, Lockboxes &amp; Logograms (Live Bags &amp; Retainers)
                            </span>
                          </h3>
                          <ThemedSelect
                            ariaLabel="Filter Eureka Materials"
                            accentColor="lime"
                            value={eurekaMaterialTab}
                            onChange={(val) =>
                              setEurekaMaterialTab(
                                val as 'all' | 'crystal' | 'lockbox' | 'logogram'
                              )
                            }
                            options={[
                              { value: 'all', label: 'All Eureka Items' },
                              { value: 'crystal', label: 'Crystals & Boss Drops' },
                              { value: 'lockbox', label: 'Lockboxes' },
                              { value: 'logogram', label: 'Unidentified Logograms' },
                            ]}
                            className="w-full sm:w-56"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                          {filteredEurekaMaterials.map(renderMaterialCard)}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {hoveredSlotState && (
        <ItemHoverTooltip
          slot={hoveredSlotState.slot}
          anchorRect={hoveredSlotState.rect}
          isDarkMode={isDarkMode}
        />
      )}

      {hoveredActionState && (
        <FieldActionHoverTooltip
          target={hoveredActionState.target}
          anchorRect={hoveredActionState.rect}
          ownedMaterialCount={hoveredActionState.ownedMaterialCount}
          materialLabel={hoveredActionState.materialLabel}
        />
      )}
    </div>
  );
};
