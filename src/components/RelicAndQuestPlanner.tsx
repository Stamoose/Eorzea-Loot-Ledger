import React, { useState, useMemo, useEffect } from 'react';
import {
  Award,
  CheckCircle2,
  ExternalLink,
  Search,
  PackageCheck,
  MapPin,
  HelpCircle,
  Info,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Hammer,
  Swords,
} from 'lucide-react';
import { InventorySlot, FFXIVItem, StorageLocation } from '../types/ffxiv';
import { FFXIV_DATABASE } from '../data/ffxivDatabase';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { ItemHoverTooltip } from './ItemHoverTooltip';
import { useCardGridViewMode } from '../contexts/ViewDensityContext';
import { ViewDensitySwitcher } from './ViewDensitySwitcher';
import { ThemedSelect } from './ThemedSelect';
import { ALL_REPLIC_PROJECTS, PlannerProject, ProjectRequirement } from '../data/relicProjectsData';
import {
  EXPANSION_ORDER,
  ExpansionName,
  RELIC_SERIES_CATALOG,
  RelicSeriesDefinition,
  RelicStepDefinition,
  stepToPlannerProject,
} from '../data/relicSeriesData';
import {
  DOH_DOL_JOBS,
  DOH_DOL_RELIC_SERIES,
  DohDolRelicSeriesDefinition,
  DohDolRelicStep,
} from '../data/completionistMatrixData';
import { formatSlotLocationLabel, getItemLocations } from '../utils/locationHelper';
import { identifyRelicWeapon, RelicWeaponInfo } from '../utils/relicWeaponData';
import { getRelicStageDisplayName } from '../utils/relicChainData';
import { isRelicMaterialByName, shouldShowItemLevel } from '../utils/itemClassificationHelper';
import {
  checkItemSafeToDiscard,
  detectPartialRelicTools,
  detectSeriesJobWeapons,
  evaluateOneTimePrereqStatus,
  getEffectiveJobStep,
  loadCompletedProjectIds,
  loadRelicSeriesProgress,
  RelicSeriesProgressState,
} from '../utils/relicProgressManager';
import {
  CompletionistProgressState,
  detectDohDolRelicTools,
  getEffectiveDohDolStep,
  getOwnedInfoForDohDolReq,
  loadCompletionistProgress,
  SyncedQuestState,
} from '../utils/completionistProgressManager';

const AllaganBannerCorners: React.FC<{ isDarkMode: boolean }> = ({ isDarkMode }) => {
  if (!isDarkMode) return null;
  const bracket = (posClass: string, transform?: string) => (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={`pointer-events-none absolute w-5 h-5 z-10 ${posClass}`}
    >
      <g transform={transform}>
        <path
          d="M 1 22 L 1 8 L 8 8 L 8 1 L 22 1"
          stroke="rgba(245, 158, 11, 0.7)"
          strokeWidth="1.4"
          strokeLinejoin="miter"
          strokeLinecap="square"
        />
        <path
          d="M 4 22 L 4 11 L 11 11 L 11 4 L 22 4"
          stroke="rgba(34, 211, 238, 0.42)"
          strokeWidth="0.9"
          strokeLinejoin="miter"
          strokeLinecap="square"
        />
        <rect x="2.5" y="2.5" width="2.5" height="2.5" fill="rgba(251, 191, 36, 0.85)" />
      </g>
    </svg>
  );

  return (
    <>
      {bracket('top-0 left-0')}
      {bracket('top-0 right-0', 'translate(24, 0) scale(-1, 1)')}
      {bracket('bottom-0 left-0', 'translate(0, 24) scale(1, -1)')}
      {bracket('bottom-0 right-0', 'translate(24, 24) scale(-1, -1)')}
    </>
  );
};

const AllaganCardTicks: React.FC<{ isDarkMode: boolean; tone?: 'gold' | 'emerald' | 'cyan' }> = ({
  isDarkMode,
  tone = 'gold',
}) => {
  if (!isDarkMode) return null;
  const borderColor =
    tone === 'emerald'
      ? 'border-emerald-400/55'
      : tone === 'cyan'
      ? 'border-cyan-400/50'
      : 'border-amber-400/50';
  return (
    <>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-1.5 left-1.5 w-2 h-2 border-t border-l ${borderColor}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-1.5 right-1.5 w-2 h-2 border-t border-r ${borderColor}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-1.5 left-1.5 w-2 h-2 border-b border-l ${borderColor}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-1.5 right-1.5 w-2 h-2 border-b border-r ${borderColor}`}
      />
    </>
  );
};

function getRelicLocationBadgeClass(
  location: StorageLocation,
  isRetainer: boolean,
  isDarkMode: boolean
): string {
  if (!isDarkMode) {
    if (location === 'armory_chest') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    if (location === 'saddlebag') return 'bg-amber-50 text-amber-800 border-amber-200';
    if (isRetainer || location === 'retainer_equipped') return 'bg-sky-50 text-sky-800 border-sky-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  }
  if (location === 'armory_chest') {
    return 'bg-[#070b12]/95 border-emerald-400/35 text-emerald-200 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]';
  }
  if (location === 'retainer_equipped' || isRetainer) {
    return 'bg-[#070b12]/95 border-cyan-400/35 text-cyan-200 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]';
  }
  if (location === 'saddlebag' || location === 'equipped' || location === 'glamour_dresser' || location === 'armoire') {
    return 'bg-[#070b12]/95 border-amber-400/35 text-amber-200 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]';
  }
  return 'bg-[#070b12]/95 border-amber-500/25 text-slate-200 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]';
}

const DOH_DOL_CHAIN_SERIES_MAP: Record<DohDolRelicSeriesDefinition['id'], string> = {
  'dt-cosmic': 'Cosmic & Stellar (DT)',
  'ew-splendorous': 'Splendorous (EW)',
  'shb-skysteel': 'Skysteel (ShB)',
};

interface RelicBreakdownEntry {
  jobCode: string;
  jobName: string;
  weaponName: string;
  perItemCount: number;
  isDoneForStep: boolean;
}

function stripTrailingTotals(text: string): string {
  return text
    .replace(/\s*\([^)]*\btotal\b[^)]*\)\s*$/i, '')
    .replace(/\s+each\s*$/i, '')
    .trim();
}

function formatAcquisitionPill(
  req: ProjectRequirement,
  npc: string,
  location: string
): { shortText: string; fullText: string } {
  const primary = req.howToObtain?.[0]?.trim();
  const cleanLoc = location.replace(/^The Forbidden Land,\s*/i, '').trim();
  const fallback = primary || req.purpose?.trim() || `${npc}, ${cleanLoc}`;

  if (!primary) {
    return { shortText: fallback, fullText: fallback };
  }

  // Pattern: "NPC in Zone (Coords) — Cost"
  const inMatch = primary.match(/^(.+?)\s+in\s+(.+?)\s*[—–]\s*(.+)$/);
  if (inMatch) {
    const [, vendor, zone, costRaw] = inMatch;
    const cost = stripTrailingTotals(costRaw);
    const formatted = `${cost} · ${vendor.trim()}, ${zone.trim()}`;
    return { shortText: formatted, fullText: primary };
  }

  // Pattern: "NPC (Zone Coords) [/ Alt Vendors] :|— Cost"
  const parenVendorMatch = primary.match(
    /^([A-Z][^(:—–/]+?)\s*\(([^)]+)\)(?:\s*\/[^—–:]+)?\s*(?:[—–]|:\s*)(.+)$/
  );
  if (parenVendorMatch) {
    const [, vendor, zone, costRaw] = parenVendorMatch;
    const cost = stripTrailingTotals(costRaw);
    const formatted = `${cost} · ${vendor.trim()}, ${zone.trim()}`;
    return { shortText: formatted, fullText: primary };
  }

  // Pattern: "Vendor / Quartermaster: Cost"
  const colonMatch = primary.match(/^([^:]{3,42}):\s*(.+)$/);
  if (colonMatch) {
    const [, sourceLabel, detailRaw] = colonMatch;
    const detail = stripTrailingTotals(detailRaw);
    const isVendor = /quartermaster|vendor|merchant|salvager|billmaster|npc/i.test(sourceLabel);
    const formatted = isVendor
      ? `${detail} · ${sourceLabel.trim()}`
      : `${sourceLabel.trim()} · ${detail}`;
    return { shortText: formatted, fullText: primary };
  }

  // Pattern: "Convert ... at Gerolt (yields 2–5 ... each)"
  const convertGeroltMatch = primary.match(
    /^Convert\s+(.+?)\s+at\s+Gerolt\s*\((?:yields\s*)?([^)]+)\)/i
  );
  if (convertGeroltMatch) {
    const [, inputMat, yieldNote] = convertGeroltMatch;
    const formatted = `Convert ${inputMat.trim()} (${stripTrailingTotals(yieldNote)}) · Gerolt, ${cleanLoc}`;
    return { shortText: formatted, fullText: primary };
  }

  // Fallback: concise primary howToObtain + zone/NPC context when absent
  const concisePrimary = stripTrailingTotals(primary);
  const hasNpcOrLoc =
    concisePrimary.toLowerCase().includes(npc.split(' ')[0].toLowerCase()) ||
    concisePrimary.toLowerCase().includes(cleanLoc.split('(')[0].split('—')[0].trim().toLowerCase());

  if (!hasNpcOrLoc && cleanLoc) {
    return {
      shortText: `${concisePrimary} · ${npc}, ${cleanLoc}`,
      fullText: primary,
    };
  }

  return { shortText: concisePrimary, fullText: primary };
}


interface RelicAndQuestPlannerProps {
  inventory: InventorySlot[];
  syncedQuestState?: SyncedQuestState | null;
  onSelectItem: (item: FFXIVItem, slot?: InventorySlot | null) => void;
  externalTargetSeriesRequest?: {
    seriesId: string;
    expansion: ExpansionName;
    nonce: number;
  } | null;
  isDarkMode: boolean;
}

export const RelicAndQuestPlanner: React.FC<RelicAndQuestPlannerProps> = ({
  inventory,
  syncedQuestState,
  onSelectItem,
  externalTargetSeriesRequest,
  isDarkMode,
}) => {
  const { viewMode, setViewMode } = useCardGridViewMode();
  const [selectedExpansion, setSelectedExpansion] = useState<'All' | ExpansionName>('All');
  const [selectedRelicType, setSelectedRelicType] = useState<'All' | 'combat' | 'tools'>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Persisted tracker state (read-only; relic progress is driven automatically by synced quests & storage weapons)
  const [completedIds] = useState<string[]>(() => loadCompletedProjectIds());
  const [relicProgress] = useState<RelicSeriesProgressState>(() =>
    loadRelicSeriesProgress()
  );
  const [completionistProgress] = useState<CompletionistProgressState>(() =>
    loadCompletionistProgress()
  );

  // Per-series UI selection: active step number & collapsed state
  const [selectedStepBySeries, setSelectedStepBySeries] = useState<Record<string, number>>(() => ({
    'dt-phantom': 1,
    'ew-manderville': 1,
    'shb-resistance': 1,
    'sb-eureka': 2,
    'hw-anima': 6,
    'arr-zodiac': 3,
  }));
  const [selectedStepByDohDol, setSelectedStepByDohDol] = useState<Record<string, number>>(() => ({
    'dt-cosmic': 1,
    'ew-splendorous': 1,
    'shb-skysteel': 1,
  }));
  const [expandedSeries, setExpandedSeries] = useState<Record<string, boolean>>({});
  const [expandedDohDolSeries, setExpandedDohDolSeries] = useState<Record<string, boolean>>({});
  const [showPartialToolsPanel, setShowPartialToolsPanel] = useState(false);

  useEffect(() => {
    if (!externalTargetSeriesRequest?.seriesId) return;
    const { seriesId, expansion } = externalTargetSeriesRequest;
    setSelectedExpansion(expansion || 'All');
    setSelectedRelicType('combat');
    setSearchQuery('');
    setExpandedSeries((prev) => ({
      ...prev,
      [seriesId]: true,
    }));
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`relic-series-${seriesId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 90);
    return () => window.clearTimeout(timer);
  }, [externalTargetSeriesRequest?.nonce, externalTargetSeriesRequest?.seriesId]);
  const [expandedReqKeys, setExpandedReqKeys] = useState<Record<string, boolean>>({});
  const [expandedBreakdownKeys, setExpandedBreakdownKeys] = useState<Record<string, boolean>>({});
  const [hoveredSlotState, setHoveredSlotState] = useState<{
    slot: InventorySlot;
    rect: DOMRect;
  } | null>(null);

  useEffect(() => {
    if (!hoveredSlotState) return;
    const handleScrollOrResize = () => setHoveredSlotState(null);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [hoveredSlotState]);

  const toggleReqExpanded = (key: string) => {
    setExpandedReqKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleBreakdownExpanded = (key: string) => {
    setExpandedBreakdownKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const completedQuestSet = useMemo(
    () => new Set<number>(syncedQuestState?.completedQuestIds || []),
    [syncedQuestState?.completedQuestIds]
  );

  // Detect weapons & DoH/DoL relic tools across all storage (bags, saddlebag, retainers, armoury, glamour dresser)
  const detectedBySeries = useMemo(() => detectSeriesJobWeapons(inventory), [inventory]);
  const detectedDohDolBySeries = useMemo(() => detectDohDolRelicTools(inventory), [inventory]);

  // Auto-select the most relevant step per series based on detected partial-complete weapons or owned materials
  useEffect(() => {
    setSelectedStepBySeries((prev) => {
      const updated = { ...prev };
      for (const series of RELIC_SERIES_CATALOG) {
        const jobWeapons = detectedBySeries[series.id];
        if (jobWeapons) {
          const incompleteWeaponSteps: number[] = [];
          Object.values(jobWeapons).forEach((weapons) => {
            weapons.forEach((w) => {
              if (!w.info.isComplete && w.slot.location !== 'glamour_dresser' && w.slot.location !== 'armoire') {
                incompleteWeaponSteps.push(Math.min(series.totalSteps, w.info.step + 1));
              }
            });
          });
          if (incompleteWeaponSteps.length > 0 && prev[series.id] === undefined) {
            updated[series.id] = incompleteWeaponSteps[0];
          }
        }
      }
      return updated;
    });
  }, [detectedBySeries]);

  // Partial Complete (in-progress, non-replica, upgradeable storage) weapons list
  const detectedPartialWeapons = useMemo(() => {
    const detected: {
      slot: InventorySlot;
      info: RelicWeaponInfo;
      locationLabel: string;
      seriesId?: string;
    }[] = [];
    inventory.forEach((slot) => {
      if (!slot || !slot.item?.name) return;
      if (slot.location === 'glamour_dresser' || slot.location === 'armoire') return;
      if (
        isRelicMaterialByName(slot.item.name) ||
        slot.item.category === 'Relic Weapon Material' ||
        slot.item.category === 'Food & Tincture'
      ) {
        return;
      }
      const info = identifyRelicWeapon(slot.item.name);
      if (!info || info.isComplete || info.isReplica) return;
      const matchingSeries = RELIC_SERIES_CATALOG.find((s) => s.weaponSeriesKey === info.series);
      const locationLabel = formatSlotLocationLabel(slot);
      detected.push({ slot, info, locationLabel, seriesId: matchingSeries?.id });
    });
    return detected.sort(
      (a, b) => EXPANSION_ORDER.indexOf(a.info.expansion) - EXPANSION_ORDER.indexOf(b.info.expansion)
    );
  }, [inventory]);

  const detectedPartialTools = useMemo(() => detectPartialRelicTools(inventory), [inventory]);
  const detectedPartialToolsCount = detectedPartialTools.length;

  const inProgressRelicsCount = detectedPartialWeapons.length + detectedPartialToolsCount;

  // Calculate quantities in inventory by both itemId and normalized name
  const { inventoryCountsById, inventoryCountsByName } = useMemo(() => {
    const byId: Record<number, number> = {};
    const byName: Record<string, number> = {};
    inventory.forEach((slot) => {
      const qty = Number(slot?.quantity) || 0;
      if (!slot || qty <= 0) return;
      byId[slot.itemId] = (byId[slot.itemId] || 0) + qty;
      const n = slot.item?.name?.trim().toLowerCase();
      if (n) {
        byName[n] = (byName[n] || 0) + qty;
      }
    });
    return { inventoryCountsById: byId, inventoryCountsByName: byName };
  }, [inventory]);

  const getOwnedCountForReq = (req: ProjectRequirement): number => {
    const byId = inventoryCountsById[req.itemId] || 0;
    if (byId > 0) return byId;
    return inventoryCountsByName[req.name.trim().toLowerCase()] || 0;
  };

  // Build an enriched FFXIVItem + InventorySlot wrapper so clicking or hovering ANY requirement ALWAYS works
  const buildInspectableRequirement = (
    req: ProjectRequirement,
    project: PlannerProject,
    ownedCount: number
  ): { item: FFXIVItem; slot: InventorySlot } => {
    const nameKey = req.name.trim().toLowerCase();
    const realSlot = inventory.find(
      (s) => (req.itemId > 0 && s.itemId === req.itemId) || s.item?.name?.trim().toLowerCase() === nameKey
    );
    const dbItem = FFXIV_DATABASE.find(
      (i) => (req.itemId > 0 && i.id === req.itemId) || i.name.trim().toLowerCase() === nameKey
    );

    const isCurrency =
      project.category === 'Dawntrail Raid & Ex' && req.name.toLowerCase().includes('tomestone');
    const isMateria = req.name.toLowerCase().includes('materia');
    const isCrafting = project.category === 'Master Crafting' && !isMateria;
    const inferredCategory =
      dbItem?.category ||
      realSlot?.item?.category ||
      (isCurrency
        ? 'Currency & Scrip'
        : isMateria
        ? 'Materia & Catalyst'
        : isCrafting
        ? 'Crafting Material'
        : project.category === 'Dawntrail Raid & Ex' || project.category === 'Trial Mounts'
        ? 'Raid Totem & Token'
        : 'Relic Weapon Material');

    const combinedDescription =
      dbItem?.description ||
      req.description ||
      (realSlot?.item?.description && !realSlot.item.description.startsWith('Synced from')
        ? realSlot.item.description
        : `${req.purpose}. Required for ${project.title} (${project.expansion}).`);

    const howToText =
      req.howToObtain && req.howToObtain.length > 0 ? req.howToObtain.join(' · ') : req.purpose;

    const baseItem: FFXIVItem = dbItem
      ? {
          ...dbItem,
          icon: req.icon || dbItem.icon,
          description: combinedDescription,
        }
      : {
          id: realSlot?.itemId || req.itemId,
          name: req.name,
          icon: realSlot?.item?.icon || req.icon,
          itemLevel: realSlot?.item?.itemLevel || 1,
          rarity: realSlot?.item?.rarity || 'rare',
          category: inferredCategory,
          description: combinedDescription,
          stackSize: realSlot?.item?.stackSize || 999,
          canBeHQ: realSlot?.item?.canBeHQ || false,
          utility: {
            ...(realSlot?.item?.utility || {}),
            expansion: project.expansion,
            patchVersion: project.patchVersion,
            verdict: project.category.includes('Relic')
              ? 'relic_essential'
              : project.category === 'Dawntrail Raid & Ex' || project.category === 'Trial Mounts'
              ? 'raid_exchange'
              : 'high_value_craft',
            verdictLabel: `${project.category} Requirement (${req.needed} Needed)`,
            verdictReason: `${req.usedFor || req.purpose}. How to obtain: ${howToText}.`,
            sourceOrigin: howToText,
            marketBoard: realSlot?.item?.utility?.marketBoard || {
              isTradable: isMateria || isCrafting,
              marketEstimateGil: 0,
              vendorSellPrice: 0,
            },
            quests: [
              {
                questName: `${project.title} — ${project.rewardName}`,
                type: project.category.includes('Relic')
                  ? 'RelicStep'
                  : project.category === 'Custom Delivery & Allied'
                  ? 'CustomDelivery'
                  : 'SideQuest',
                npc: project.npc,
                location: project.location,
                countNeeded: req.needed,
                notes: req.usedFor || req.purpose,
              },
            ],
            tradeIns: [
              {
                shopName: project.category,
                npc: project.npc,
                location: project.location,
                rewardItem: project.rewardName,
                costsCount: req.needed,
                costCurrency: req.name,
                category:
                  project.rewardType === 'Mount'
                    ? 'Mount'
                    : project.rewardType === 'Minion'
                    ? 'Minion'
                    : project.category.includes('Relic')
                    ? 'Relic'
                    : project.rewardType === 'Armor' || project.rewardType === 'Weapon'
                    ? 'Gear'
                    : 'Other',
              },
            ],
          },
        };

    const inspectSlot: InventorySlot = realSlot
      ? {
          ...realSlot,
          item: baseItem,
          quantity: ownedCount || realSlot.quantity,
        }
      : {
          id: `planner-${project.id}-${req.itemId}`,
          location: 'inventory_1',
          itemId: baseItem.id,
          item: baseItem,
          quantity: ownedCount,
          isHQ: false,
          purposeNote: req.usedFor || req.purpose,
          lastUpdated: new Date().toISOString(),
        };

    return { item: baseItem, slot: inspectSlot };
  };

  // TRUE Safe-to-Discard Leftovers:
  // Repeatable relic tokens are NEVER flagged unless ALL jobs in that series have completed that step.
  const trulyLeftoverItems = useMemo(() => {
    const leftovers: {
      itemId: number;
      req: ProjectRequirement;
      project: PlannerProject;
      currentCount: number;
      reason: string;
    }[] = [];
    const seenIds = new Set<number>();

    for (const proj of ALL_REPLIC_PROJECTS) {
      if (!proj.category.includes('Relic')) continue;
      for (const req of proj.requirements) {
        if (seenIds.has(req.itemId)) continue;
        const count = getOwnedCountForReq(req);
        if (count <= 0) continue;

        const discardStatus = checkItemSafeToDiscard(
          req.itemId,
          completedIds,
          relicProgress,
          detectedBySeries,
          undefined,
          completedQuestSet
        );
        if (discardStatus.isSafe) {
          seenIds.add(req.itemId);
          leftovers.push({
            itemId: req.itemId,
            req,
            project: proj,
            currentCount: count,
            reason: discardStatus.reason || `Completed «${proj.title}»`,
          });
        }
      }
    }

    return leftovers;
  }, [
    completedIds,
    relicProgress,
    detectedBySeries,
    completedQuestSet,
    inventoryCountsById,
    inventoryCountsByName,
  ]);

  // Aggregate metrics across all 6 Relic Series
  const seriesStatsMap = useMemo(() => {
    const map: Record<
      string,
      {
        completedJobs: number;
        inProgressJobs: number;
        totalJobs: number;
        totalStepUnitsDone: number;
        totalStepUnitsMax: number;
        ownedMaterialTypes: number;
        hasPartialWeapons: boolean;
        isFullyCompletedSeries: boolean;
      }
    > = {};

    for (const series of RELIC_SERIES_CATALOG) {
      let completedJobs = 0;
      let inProgressJobs = 0;
      let totalStepUnitsDone = 0;
      let hasPartialWeapons = false;
      const seenMaterialIds = new Set<number>();

      for (const job of series.jobs) {
        const eff = getEffectiveJobStep(series, job.code, relicProgress, detectedBySeries);
        totalStepUnitsDone += eff.effectiveStep;
        if (eff.effectiveStep >= series.totalSteps) completedJobs++;
        else if (eff.effectiveStep > 0) inProgressJobs++;
        if (eff.detectedWeapons.some((w) => !w.info.isComplete)) {
          hasPartialWeapons = true;
        }
      }

      for (const step of series.steps) {
        for (const req of step.requirements) {
          if (getOwnedCountForReq(req) > 0) seenMaterialIds.add(req.itemId);
        }
      }
      for (const prereq of series.oneTimePrereqs) {
        for (const req of prereq.requirements) {
          if (getOwnedCountForReq(req) > 0) seenMaterialIds.add(req.itemId);
        }
      }

      map[series.id] = {
        completedJobs,
        inProgressJobs,
        totalJobs: series.jobs.length,
        totalStepUnitsDone,
        totalStepUnitsMax: series.jobs.length * series.totalSteps,
        ownedMaterialTypes: seenMaterialIds.size,
        hasPartialWeapons,
        isFullyCompletedSeries: completedJobs === series.jobs.length,
      };
    }

    return map;
  }, [relicProgress, detectedBySeries, inventoryCountsById, inventoryCountsByName]);

  const totalRelicJobsSummary = useMemo(() => {
    let done = 0;
    let total = 0;
    Object.values(seriesStatsMap).forEach((s) => {
      done += s.completedJobs;
      total += s.totalJobs;
    });
    return { done, total };
  }, [seriesStatsMap]);

  // Filter Relic Series based on expansion, relic type, and search query (strictly sorted by EXPANSION_ORDER)
  const displayedRelicSeries = useMemo(() => {
    if (selectedRelicType === 'tools') return [];
    let list = [...RELIC_SERIES_CATALOG];

    if (selectedExpansion !== 'All') {
      list = list.filter((s) => s.expansion === selectedExpansion);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.subtitle.toLowerCase().includes(q) ||
          s.expansion.toLowerCase().includes(q) ||
          s.primaryNpc.toLowerCase().includes(q) ||
          s.jobs.some(
            (j) =>
              j.name.toLowerCase().includes(q) ||
              j.code.toLowerCase().includes(q) ||
              j.baseWeaponName.toLowerCase().includes(q) ||
              j.finalWeaponName.toLowerCase().includes(q)
          ) ||
          s.steps.some(
            (st) =>
              st.title.toLowerCase().includes(q) ||
              st.requirements.some((r) => r.name.toLowerCase().includes(q))
          )
      );
    }

    return list.sort(
      (a, b) => EXPANSION_ORDER.indexOf(a.expansion) - EXPANSION_ORDER.indexOf(b.expansion)
    );
  }, [selectedExpansion, selectedRelicType, searchQuery]);

  // Filtered DoH/DoL Relic Tool Series (11 Jobs)
  const displayedDohDolSeries = useMemo(() => {
    if (selectedRelicType === 'combat') return [];
    let list = [...DOH_DOL_RELIC_SERIES];
    if (selectedExpansion !== 'All') {
      list = list.filter((s) => s.expansion === selectedExpansion);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.subtitle.toLowerCase().includes(q) ||
          s.expansion.toLowerCase().includes(q) ||
          s.primaryNpc.toLowerCase().includes(q) ||
          DOH_DOL_JOBS.some(
            (j) =>
              j.name.toLowerCase().includes(q) ||
              j.code.toLowerCase().includes(q) ||
              j.toolLabel.toLowerCase().includes(q)
          ) ||
          s.steps.some(
            (st) =>
              st.title.toLowerCase().includes(q) ||
              st.requirements.some((r) => r.name.toLowerCase().includes(q))
          )
      );
    }
    return list.sort(
      (a, b) => EXPANSION_ORDER.indexOf(a.expansion) - EXPANSION_ORDER.indexOf(b.expansion)
    );
  }, [selectedExpansion, selectedRelicType, searchQuery]);

  // Auto-expand matching relic series whenever a search query is entered
  useEffect(() => {
    if (!searchQuery.trim()) return;
    if (displayedRelicSeries.length > 0) {
      setExpandedSeries((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const s of displayedRelicSeries) {
          if (!next[s.id]) {
            next[s.id] = true;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }
    if (displayedDohDolSeries.length > 0) {
      setExpandedDohDolSeries((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const s of displayedDohDolSeries) {
          if (!next[s.id]) {
            next[s.id] = true;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }
  }, [searchQuery, displayedRelicSeries, displayedDohDolSeries]);

  // DoH/DoL Relic Tools Completion Summary
  const dohDolSummary = useMemo(() => {
    let done = 0;
    let max = 0;
    for (const series of DOH_DOL_RELIC_SERIES) {
      for (const job of DOH_DOL_JOBS) {
        max++;
        const eff = getEffectiveDohDolStep(
          series,
          job.code,
          completionistProgress.dohDolToolSteps,
          detectedDohDolBySeries
        );
        if (eff.effectiveStep >= series.totalSteps) done++;
      }
    }
    return { done, max };
  }, [completionistProgress.dohDolToolSteps, detectedDohDolBySeries]);

  // Filter Partial Complete Weapons banner
  const filteredPartialWeapons = useMemo(() => {
    if (selectedRelicType === 'tools') return [];
    let list = detectedPartialWeapons;
    if (selectedExpansion !== 'All') {
      list = list.filter(({ info }) => info.expansion === selectedExpansion);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        ({ slot, info, locationLabel }) =>
          slot.item.name.toLowerCase().includes(q) ||
          info.series.toLowerCase().includes(q) ||
          info.baseJob.toLowerCase().includes(q) ||
          info.stepName.toLowerCase().includes(q) ||
          locationLabel.toLowerCase().includes(q)
      );
    }
    return list;
  }, [detectedPartialWeapons, selectedExpansion, selectedRelicType, searchQuery]);

  // Filter Partial Complete DoH/DoL Relic Tools sub-panel
  const filteredPartialTools = useMemo(() => {
    if (selectedRelicType === 'combat') return [];
    let list = detectedPartialTools;
    if (selectedExpansion !== 'All') {
      list = list.filter(({ info }) => info.expansion === selectedExpansion);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        ({ slot, info, locationLabel }) =>
          slot.item.name.toLowerCase().includes(q) ||
          info.seriesTitle.toLowerCase().includes(q) ||
          info.jobName.toLowerCase().includes(q) ||
          info.jobCode.toLowerCase().includes(q) ||
          info.stepName.toLowerCase().includes(q) ||
          locationLabel.toLowerCase().includes(q)
      );
    }
    return list;
  }, [detectedPartialTools, selectedExpansion, selectedRelicType, searchQuery]);

  // Filter Leftover Inventory Cleanup banner so it only pertains to the active expansion/search
  const filteredLeftoverItems = useMemo(() => {
    let list = trulyLeftoverItems;

    if (selectedExpansion !== 'All') {
      list = list.filter(({ project }) => project.expansion === selectedExpansion);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        ({ req, project, reason }) =>
          req.name.toLowerCase().includes(q) ||
          project.title.toLowerCase().includes(q) ||
          project.expansion.toLowerCase().includes(q) ||
          reason.toLowerCase().includes(q)
      );
    }

    return list;
  }, [trulyLeftoverItems, selectedExpansion, searchQuery]);

  const renderRequirementRow = (
    req: ProjectRequirement,
    hostProject: PlannerProject,
    keyPrefix: string,
    perWeaponCount: number,
    options?: {
      remainingJobsForStep?: number;
      totalJobsInSeries?: number;
      breakdownEntries?: RelicBreakdownEntry[];
      breakdownUnit?: 'relic' | 'tool';
      overrideOwned?: {
        ownedCount: number;
        locations: ReturnType<typeof getItemLocations>;
      };
      overrideSlotKey?: string;
      isSingleReqRow?: boolean;
    }
  ) => {
    const remainingJobsForStep = options?.remainingJobsForStep;
    const totalJobsInSeries = options?.totalJobsInSeries;
    const breakdownEntries = options?.breakdownEntries;
    const breakdownUnit = options?.breakdownUnit || 'relic';
    const isSingleReqRow = Boolean(options?.isSingleReqRow);

    const currentInBags = options?.overrideOwned
      ? options.overrideOwned.ownedCount
      : getOwnedCountForReq(req);
    const locations = options?.overrideOwned
      ? options.overrideOwned.locations
      : getItemLocations(inventory, req.itemId, req.name);

    const inspectable = buildInspectableRequirement(req, hostProject, currentInBags);
    if (options?.overrideSlotKey && inspectable.slot.id.startsWith('planner-')) {
      inspectable.slot = {
        ...inspectable.slot,
        id: options.overrideSlotKey,
      };
    }

    const reqKey = options?.overrideSlotKey || `${keyPrefix}-${req.itemId}`;
    const isExpanded = !!expandedReqKeys[reqKey];
    const isBreakdownExpanded = !!expandedBreakdownKeys[reqKey];
    const remainingNeeded =
      remainingJobsForStep !== undefined ? remainingJobsForStep * perWeaponCount : req.needed;
    const allJobsFinishedStep = remainingJobsForStep === 0;
    const isCovered = allJobsFinishedStep || currentInBags >= remainingNeeded;
    const shortfall = Math.max(0, remainingNeeded - currentInBags);
    const progressPct = allJobsFinishedStep
      ? 100
      : remainingNeeded > 0
      ? Math.min(100, Math.round((currentInBags / remainingNeeded) * 1000) / 10)
      : 100;

    const { shortText: sourceBadgeText, fullText: sourceBadgeFull } = formatAcquisitionPill(
      req,
      hostProject.npc,
      hostProject.location
    );

    const remainingBreakdown = breakdownEntries
      ? breakdownEntries.filter((entry) => !entry.isDoneForStep)
      : [];
    const completedBreakdown = breakdownEntries
      ? breakdownEntries.filter((entry) => entry.isDoneForStep)
      : [];
    const shownBreakdownEntries =
      remainingBreakdown.length > 0 ? remainingBreakdown : breakdownEntries || [];

    if (viewMode === 'grid') {
      return (
        <button
          key={reqKey}
          type="button"
          onClick={() => {
            setHoveredSlotState(null);
            onSelectItem(inspectable.item, inspectable.slot);
          }}
          onMouseEnter={(e) => {
            setHoveredSlotState({
              slot: inspectable.slot,
              rect: e.currentTarget.getBoundingClientRect(),
            });
          }}
          onMouseLeave={() => {
            setHoveredSlotState((prev) =>
              prev?.slot.id === inspectable.slot.id ? null : prev
            );
          }}
          className={`group relative aspect-square rounded-xl border p-1 transition-all cursor-pointer flex items-center justify-center ${
            isCovered
              ? isDarkMode
                ? 'bg-gradient-to-b from-emerald-950/45 to-[#0a0f18] border-emerald-400/45 hover:border-amber-400/60 shadow-[inset_0_1px_0_rgba(251,191,36,0.14)]'
                : 'bg-emerald-50/80 border-emerald-300 hover:border-emerald-400'
              : currentInBags > 0
              ? isDarkMode
                ? 'bg-gradient-to-b from-[#0e1522] to-[#0a0f18] border-cyan-400/40 hover:border-cyan-300/70 shadow-[inset_0_1px_0_rgba(34,211,238,0.14)]'
                : 'bg-sky-50/60 border-sky-300 hover:border-sky-400'
              : isDarkMode
              ? 'bg-gradient-to-b from-[#0e1522] to-[#0a0f18] border-amber-500/25 hover:border-amber-400/55 shadow-[inset_0_1px_0_rgba(251,191,36,0.1)]'
              : 'bg-slate-50 border-slate-200 hover:border-amber-400'
          }`}
        >
          <FFXIVItemIcon
            icon={inspectable.item.icon}
            name={req.name}
            itemId={inspectable.item.id > 0 ? inspectable.item.id : undefined}
            category={inspectable.item.category}
            sizeClassName="w-full h-full"
          />
          <span
            className={`absolute top-0.5 left-0.5 px-1 rounded text-[8px] font-mono tabular-nums font-bold leading-tight pointer-events-none ${
              isCovered
                ? 'bg-emerald-950/90 text-emerald-200 border border-emerald-400/50'
                : currentInBags > 0
                ? 'bg-[#070b12]/95 text-amber-200 border border-amber-400/45'
                : 'bg-[#070b12]/90 text-slate-300 border border-amber-500/20'
            }`}
          >
            {currentInBags.toLocaleString()}/{remainingNeeded.toLocaleString()}
          </span>
          <span
            className={`absolute bottom-0.5 right-0.5 w-2 h-2 rounded-full border border-black/60 pointer-events-none ${
              isCovered
                ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.85)]'
                : currentInBags > 0
                ? 'bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.85)]'
                : 'bg-slate-600'
            }`}
          />
        </button>
      );
    }

    const unitSingular = breakdownUnit === 'tool' ? 'tool' : 'relic';
    const unitPlural = breakdownUnit === 'tool' ? 'tools' : 'relics';

    return (
      <div
        key={reqKey}
        className={`relative p-4 rounded-xl border h-auto flex flex-col gap-3 transition-all min-w-0 ${
          isCovered
            ? isDarkMode
              ? 'bg-gradient-to-b from-emerald-950/30 via-[#0c161b]/95 to-[#0a0f18] border-emerald-400/40 hover:border-amber-400/55 shadow-[inset_0_1px_0_rgba(251,191,36,0.14),0_6px_18px_rgba(0,0,0,0.45)]'
              : 'bg-emerald-50/40 border-emerald-200 hover:border-emerald-300'
            : currentInBags > 0
            ? isDarkMode
              ? 'bg-gradient-to-b from-[#0e1522] to-[#0a0f18] border-cyan-400/35 hover:border-cyan-300/60 shadow-[inset_0_1px_0_rgba(34,211,238,0.14),0_6px_18px_rgba(0,0,0,0.45)]'
              : 'bg-sky-50/30 border-sky-200 hover:border-sky-300'
            : isDarkMode
            ? 'bg-gradient-to-b from-[#0e1522] to-[#0a0f18] border-amber-500/25 hover:border-amber-400/50 shadow-[inset_0_1px_0_rgba(251,191,36,0.12),0_6px_18px_rgba(0,0,0,0.45)]'
            : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
        }`}
      >
        <AllaganCardTicks
          isDarkMode={isDarkMode}
          tone={isCovered ? 'emerald' : currentInBags > 0 ? 'cyan' : 'gold'}
        />

        {/* Structured Header: 40x40 Gold-Trimmed Icon Socket + Title + Full Acquisition Pill | Unified Counter + Gradient Progress Bar */}
        <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-3">
          <div
            onClick={() => {
              setHoveredSlotState(null);
              onSelectItem(inspectable.item, inspectable.slot);
            }}
            onMouseEnter={(e) => {
              setHoveredSlotState({
                slot: inspectable.slot,
                rect: e.currentTarget.getBoundingClientRect(),
              });
            }}
            onMouseLeave={() => {
              setHoveredSlotState((prev) =>
                prev?.slot.id === inspectable.slot.id ? null : prev
              );
            }}
            className="flex items-start gap-3 cursor-pointer min-w-0 flex-1 group"
            title={`Click to inspect ${req.name}`}
          >
            <div className="flex flex-col items-center gap-1 shrink-0">
              <div
                className={`w-10 h-10 p-0.5 rounded-lg border flex items-center justify-center overflow-hidden ${
                  isDarkMode
                    ? 'border-amber-400/45 bg-gradient-to-b from-[#141d2e] to-[#070b12] shadow-[inset_0_1px_0_rgba(251,191,36,0.2),0_0_12px_rgba(245,158,11,0.14)]'
                    : 'border-amber-300 bg-white'
                }`}
              >
                <FFXIVItemIcon
                  icon={inspectable.item.icon}
                  name={req.name}
                  itemId={inspectable.item.id > 0 ? inspectable.item.id : undefined}
                  category={inspectable.item.category}
                  sizeClassName="w-full h-full rounded-[5px]"
                />
              </div>
              {shouldShowItemLevel(inspectable.item.itemLevel, inspectable.item.category, req.name) && (
                <span
                  className={`text-[9px] font-mono tabular-nums font-bold px-1.5 rounded border whitespace-nowrap ${
                    isDarkMode
                      ? 'bg-[#070b12] text-amber-200 border-amber-500/35'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  ilvl {inspectable.item.itemLevel}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-start gap-1.5 min-w-0">
                <span
                  className={`font-semibold text-xs sm:text-[13px] leading-snug whitespace-normal break-words transition-colors ${
                    isDarkMode
                      ? 'text-amber-50 group-hover:text-cyan-300'
                      : 'text-slate-900 group-hover:text-sky-700'
                  }`}
                >
                  {req.name}
                </span>
                <ExternalLink className="w-3 h-3 mt-1 text-cyan-400/80 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
              </div>

              <div
                className={`inline-flex items-start gap-1.5 max-w-full rounded-md px-2.5 py-1 text-[11px] font-medium border leading-snug ${
                  isDarkMode
                    ? 'bg-[#070b12]/95 border-amber-500/20 text-amber-200/90 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]'
                    : 'bg-amber-50/90 border-amber-200 text-amber-900'
                }`}
                title={sourceBadgeFull}
              >
                <MapPin className={`w-3 h-3 shrink-0 mt-0.5 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`} />
                <span className="whitespace-normal break-words">{sourceBadgeText}</span>
              </div>
            </div>
          </div>

          {/* Single Unified Quantity Display */}
          <div className="w-24 sm:w-28 shrink-0 text-right space-y-1.5">
            <div
              className={`font-mono tabular-nums text-xs font-bold leading-tight ${
                isCovered
                  ? isDarkMode
                    ? 'text-emerald-300'
                    : 'text-emerald-700'
                  : currentInBags > 0
                  ? isDarkMode
                    ? 'text-cyan-300'
                    : 'text-sky-700'
                  : isDarkMode
                  ? 'text-amber-50'
                  : 'text-slate-900'
              }`}
            >
              {currentInBags.toLocaleString()} / {remainingNeeded.toLocaleString()}
            </div>

            <div
              className={`w-full h-1.5 rounded-full overflow-hidden border ${
                isDarkMode
                  ? 'bg-[#070b12] border-amber-500/20 shadow-[inset_0_1px_2px_rgba(0,0,0,0.7)]'
                  : 'bg-slate-200 border-slate-300'
              }`}
              role="progressbar"
              aria-valuenow={Math.min(currentInBags, remainingNeeded)}
              aria-valuemin={0}
              aria-valuemax={remainingNeeded}
            >
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  isCovered
                    ? 'bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 shadow-[0_0_8px_rgba(52,211,153,0.45)]'
                    : 'bg-gradient-to-r from-amber-400 via-amber-300 to-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.35)]'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="text-[10px] font-sans tabular-nums leading-snug whitespace-normal break-words">
              {isCovered ? (
                <span className={`font-semibold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}`}>
                  Complete
                </span>
              ) : (
                <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>
                  {shortfall.toLocaleString()} remaining
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Collapsible Relic / Tool Breakdown Drawer */}
        {breakdownEntries && breakdownEntries.length > 0 && (
          <div className="space-y-2">
            <button
              type="button"
              aria-expanded={isBreakdownExpanded}
              onClick={() => toggleBreakdownExpanded(reqKey)}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-[11px] transition-colors cursor-pointer ${
                isBreakdownExpanded
                  ? isDarkMode
                    ? 'border-amber-400/50 bg-amber-500/10 text-amber-100 shadow-[0_0_14px_rgba(251,191,36,0.12)]'
                    : 'border-sky-300 bg-sky-50 text-sky-900'
                  : isDarkMode
                  ? 'bg-[#070b12]/95 border-amber-500/20 hover:border-amber-400/45 text-slate-300 hover:text-amber-100 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]'
                  : 'bg-slate-50 border-slate-200 hover:border-amber-400 text-slate-700'
              }`}
            >
              <span className="font-medium tabular-nums whitespace-normal break-words text-left leading-snug">
                {allJobsFinishedStep ? (
                  <span className={isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}>
                    All {totalJobsInSeries || breakdownEntries.length} {unitPlural} complete · 0 remaining
                  </span>
                ) : (
                  <>
                    Used by <span className="font-mono font-semibold text-cyan-300">{remainingBreakdown.length}</span>{' '}
                    {remainingBreakdown.length === 1 ? unitSingular : unitPlural} ·{' '}
                    <span className="font-mono font-semibold text-amber-300">{perWeaponCount.toLocaleString()}</span> each
                  </>
                )}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                  isBreakdownExpanded ? 'rotate-180 text-amber-300' : 'text-amber-400/75'
                }`}
              />
            </button>

            {isBreakdownExpanded && (
              <div
                className={`p-3 rounded-lg border space-y-2.5 ${
                  isDarkMode
                    ? 'bg-[#070b12]/95 border-amber-500/20 shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)]'
                    : 'bg-slate-50/90 border-slate-200'
                }`}
              >
                <div
                  className={`grid gap-2 ${
                    isSingleReqRow
                      ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
                      : 'grid-cols-1 sm:grid-cols-2'
                  }`}
                >
                  {shownBreakdownEntries.map((entry) => (
                    <div
                      key={entry.jobCode}
                      className={`px-2.5 py-2 rounded-md border flex items-start justify-between gap-2 text-[11px] min-w-0 ${
                        entry.isDoneForStep
                          ? isDarkMode
                            ? 'bg-emerald-950/30 border-emerald-400/30 text-emerald-200'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : isDarkMode
                          ? 'bg-gradient-to-b from-[#0e1522] to-[#0a0f18] border-amber-500/20 text-slate-200'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    >
                      <div className="flex items-start gap-1.5 min-w-0 flex-1">
                        <span
                          className={`font-mono font-bold text-[10px] shrink-0 mt-0.5 ${
                            entry.isDoneForStep
                              ? isDarkMode
                                ? 'text-emerald-300'
                                : 'text-emerald-700'
                              : isDarkMode
                              ? 'text-amber-300'
                              : 'text-amber-700'
                          }`}
                        >
                          {entry.jobCode}
                        </span>
                        <span
                          className="font-medium whitespace-normal break-words leading-snug"
                          title={`${entry.jobName} · ${entry.weaponName}`}
                        >
                          {entry.weaponName}
                        </span>
                      </div>
                      <span
                        className={`font-mono tabular-nums text-[10px] font-semibold shrink-0 mt-0.5 ${
                          entry.isDoneForStep
                            ? isDarkMode
                              ? 'text-emerald-300'
                              : 'text-emerald-700'
                            : isDarkMode
                            ? 'text-cyan-300'
                            : 'text-sky-700'
                        }`}
                      >
                        {entry.isDoneForStep ? 'Done' : `${entry.perItemCount.toLocaleString()}x`}
                      </span>
                    </div>
                  ))}
                </div>
                {completedBreakdown.length > 0 && remainingBreakdown.length > 0 && (
                  <div className={`text-[10px] px-0.5 whitespace-normal break-words ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    {completedBreakdown.length}{' '}
                    {completedBreakdown.length === 1 ? unitSingular : unitPlural} already completed this step (excluded from total)
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer: Recessed Storage Locations + Details Toggle */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 pt-2 border-t ${
            isDarkMode ? 'border-amber-500/15' : 'border-slate-200/80'
          }`}
        >
          <div
            className={`flex flex-wrap items-center gap-1.5 text-[10px] min-w-0 ${
              isDarkMode ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            <span className={isDarkMode ? 'text-amber-300/75 uppercase tracking-wider font-semibold text-[9px]' : ''}>
              Stored:
            </span>
            {locations.length === 0 ? (
              <span className="italic opacity-70">0 in bags</span>
            ) : (
              locations.map((loc, idx) => (
                <span
                  key={idx}
                  className={`px-2 py-0.5 rounded font-medium border ${getRelicLocationBadgeClass(
                    loc.location,
                    !!loc.isRetainer,
                    isDarkMode
                  )}`}
                >
                  {loc.label}: <strong className="font-mono tabular-nums">{loc.quantity.toLocaleString()}x</strong>
                </span>
              ))
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleReqExpanded(reqKey);
            }}
            className={`px-2.5 py-1 rounded-md text-[10px] font-medium border flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isExpanded
                ? isDarkMode
                  ? 'border-amber-400/55 bg-amber-500/15 text-amber-100 shadow-[0_0_10px_rgba(251,191,36,0.16)]'
                  : 'bg-sky-100 border-sky-400 text-sky-900'
                : isDarkMode
                ? 'bg-[#070b12] border-amber-500/25 text-slate-300 hover:border-amber-400/50 hover:text-amber-100'
                : 'bg-white border-slate-300 text-slate-700 hover:border-amber-400'
            }`}
            title="Learn what this item is and all ways to obtain it"
          >
            <HelpCircle className="w-3 h-3" />
            <span>Details</span>
            {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>

        {/* Expandable Info Drawer */}
        {isExpanded && (
          <div
            className={`pt-2 border-t text-[11px] space-y-1.5 ${
              isDarkMode ? 'border-amber-400/15 text-slate-300' : 'border-slate-200 text-slate-700'
            }`}
          >
            {req.description && (
              <p className={isDarkMode ? 'text-slate-200' : 'text-slate-800'}>{req.description}</p>
            )}
            {req.purpose && (
              <div>
                <strong className={isDarkMode ? 'text-amber-300' : 'text-amber-700'}>
                  Requirement:{' '}
                </strong>
                <span>{req.purpose}</span>
              </div>
            )}
            {req.usedFor && (
              <div>
                <strong className={isDarkMode ? 'text-sky-300' : 'text-sky-700'}>
                  Used for:{' '}
                </strong>
                <span>{req.usedFor}</span>
              </div>
            )}
            {req.howToObtain && req.howToObtain.length > 0 && (
              <div>
                <strong className={isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}>
                  How to obtain:
                </strong>
                <ul className="list-disc list-inside mt-0.5 space-y-0.5 pl-1">
                  {req.howToObtain.map((src, i) => (
                    <li key={i}>{src}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const combatRelicPct =
    totalRelicJobsSummary.total > 0
      ? Math.round((totalRelicJobsSummary.done / totalRelicJobsSummary.total) * 100)
      : 0;
  const relicToolsPct =
    dohDolSummary.max > 0
      ? Math.round((dohDolSummary.done / dohDolSummary.max) * 100)
      : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Unified Gilded Eorzean Header & Filter Container */}
      <section
        className={`relative p-5 sm:px-6 sm:py-5 rounded-2xl border overflow-hidden transition-colors ${
          isDarkMode
            ? 'bg-gradient-to-b from-[#0e1522]/95 via-[#0b111c]/95 to-[#0a0f18]/98 border-amber-500/25 shadow-[inset_0_1px_0_rgba(251,191,36,0.14),0_12px_36px_rgba(0,0,0,0.62)]'
            : 'bg-gradient-to-r from-slate-50 via-sky-50/40 to-white border-amber-300'
        }`}
      >
        {isDarkMode && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(251,191,36,0.08),transparent_48%),radial-gradient(ellipse_at_bottom_right,rgba(34,211,238,0.06),transparent_52%)]"
          />
        )}
        <AllaganBannerCorners isDarkMode={isDarkMode} />

        <div className="relative z-10 flex flex-col xl:flex-row xl:flex-wrap xl:items-center xl:justify-between gap-x-5 gap-y-4">
          {/* Left Side: Tracked Gold/Cyan Small-Caps Kicker & Display Heading */}
          <div className="space-y-1.5 shrink-0 min-w-0">
            <div
              className={`text-[11px] font-bold uppercase tracking-[0.16em] sm:whitespace-nowrap flex items-center gap-2 ${
                isDarkMode ? 'text-amber-400/90' : 'text-amber-700'
              }`}
            >
              <span>Expansion Relic Matrix</span>
              <span aria-hidden="true" className={isDarkMode ? 'text-cyan-400/70' : 'text-slate-400'}>·</span>
              <span className={isDarkMode ? 'text-cyan-400' : 'text-sky-700'}>
                Combat Weapons &amp; DoH/DoL Tools
              </span>
            </div>
            <h1
              className={`font-display text-xl sm:text-2xl font-bold uppercase tracking-[0.04em] leading-tight sm:whitespace-nowrap ${
                isDarkMode
                  ? 'bg-gradient-to-b from-amber-50 via-slate-100 to-slate-300 bg-clip-text text-transparent'
                  : 'text-slate-900'
              }`}
            >
              Relic Weapon &amp; Tool Planner
            </h1>
          </div>

          {/* Right Side: Recessed Obsidian Metric Sockets */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-sans tabular-nums xl:shrink-0">
            <div
              className={`px-3.5 py-2.5 rounded-xl border whitespace-nowrap ${
                isDarkMode
                  ? 'bg-[#070b12]/95 border-amber-500/25 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(251,191,36,0.08)]'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className={`text-[10px] font-bold uppercase tracking-[0.12em] ${isDarkMode ? 'text-amber-400/85' : 'text-slate-600'}`}>
                Combat Relics
              </div>
              <div className={`text-sm font-bold mt-0.5 tabular-nums ${isDarkMode ? 'text-amber-50' : 'text-slate-900'}`}>
                {totalRelicJobsSummary.done} / {totalRelicJobsSummary.total}{' '}
                <span className={`text-xs font-semibold ${isDarkMode ? 'text-cyan-300' : 'text-slate-500'}`}>
                  ({combatRelicPct}%)
                </span>
              </div>
            </div>

            <div
              className={`px-3.5 py-2.5 rounded-xl border whitespace-nowrap ${
                isDarkMode
                  ? 'bg-[#070b12]/95 border-amber-500/25 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(251,191,36,0.08)]'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className={`text-[10px] font-bold uppercase tracking-[0.12em] ${isDarkMode ? 'text-amber-400/85' : 'text-slate-600'}`}>
                Relic Tools
              </div>
              <div className={`text-sm font-bold mt-0.5 tabular-nums ${isDarkMode ? 'text-amber-50' : 'text-slate-900'}`}>
                {dohDolSummary.done} / {dohDolSummary.max}{' '}
                <span className={`text-xs font-semibold ${isDarkMode ? 'text-cyan-300' : 'text-slate-500'}`}>
                  ({relicToolsPct}%)
                </span>
              </div>
            </div>

            <div
              className={`px-3.5 py-2.5 rounded-xl border whitespace-nowrap ${
                isDarkMode
                  ? inProgressRelicsCount > 0
                    ? 'bg-[#070b12]/95 border-cyan-400/40 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6),0_0_16px_rgba(34,211,238,0.12)]'
                    : 'bg-[#070b12]/95 border-amber-500/25 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className={`text-[10px] font-bold uppercase tracking-[0.12em] ${isDarkMode ? 'text-cyan-400' : 'text-slate-600'}`}>
                In Progress
              </div>
              <div
                className={`text-sm font-bold mt-0.5 tabular-nums ${
                  inProgressRelicsCount > 0
                    ? isDarkMode
                      ? 'text-cyan-300'
                      : 'text-sky-700'
                    : isDarkMode
                    ? 'text-amber-50'
                    : 'text-slate-900'
                }`}
              >
                {inProgressRelicsCount} {inProgressRelicsCount === 1 ? 'Relic' : 'Relics'}
              </div>
            </div>
          </div>
        </div>

        {/* Ornamental Gold Hairline Divider */}
        <div
          aria-hidden="true"
          className={`relative z-10 mt-4 h-px w-full ${
            isDarkMode
              ? 'bg-gradient-to-r from-amber-500/45 via-cyan-400/20 to-transparent'
              : 'bg-slate-200'
          }`}
        />

        {/* Expansion Filter, Relic Type & Search */}
        <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <ThemedSelect
              ariaLabel="Filter by Expansion"
              accentColor="blue"
              value={selectedExpansion}
              onChange={(val) => setSelectedExpansion(val as 'All' | ExpansionName)}
              triggerClassName={
                isDarkMode
                  ? '!bg-[#070b12] !border-amber-500/25 hover:!border-amber-400/50 text-amber-50'
                  : undefined
              }
              menuClassName={isDarkMode ? '!bg-[#0e1522] !border-amber-500/30' : undefined}
              options={[
                { value: 'All', label: 'All Expansions' },
                ...EXPANSION_ORDER.map((exp) => ({ value: exp, label: exp })),
              ]}
            />

            <ThemedSelect
              ariaLabel="Filter by Relic Type"
              accentColor="blue"
              value={selectedRelicType}
              onChange={(val) => setSelectedRelicType(val as 'All' | 'combat' | 'tools')}
              triggerClassName={
                isDarkMode
                  ? '!bg-[#070b12] !border-amber-500/25 hover:!border-amber-400/50 text-amber-50'
                  : undefined
              }
              menuClassName={isDarkMode ? '!bg-[#0e1522] !border-amber-500/30' : undefined}
              options={[
                { value: 'All', label: 'All Relic Types' },
                { value: 'combat', label: 'Combat Weapons' },
                { value: 'tools', label: 'Crafter & Gatherer Tools' },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto flex-1 justify-end">
            <div className="relative w-full md:w-72 flex-1 min-w-[200px] max-w-full md:max-w-sm">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search weapon, job, NPC, or material..."
                className={`w-full pl-8 pr-7 py-1.5 text-xs rounded-xl border outline-none transition-colors ${
                  isDarkMode
                    ? 'bg-[#070b12] border-amber-500/25 text-amber-50 placeholder-slate-500 focus:border-amber-400/60 shadow-[inset_0_2px_4px_rgba(0,0,0,0.55)]'
                    : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:border-sky-500'
                }`}
              />
              <Search className="w-3.5 h-3.5 text-amber-400/80 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-amber-200"
                >
                  ✕
                </button>
              )}
            </div>
            <ViewDensitySwitcher
              isDarkMode={isDarkMode}
              accent="allagan"
              modes={['grid', 'detailed']}
              value={viewMode}
              onChange={(mode) => setViewMode(mode === 'grid' ? 'grid' : 'detailed')}
            />
          </div>
        </div>
      </section>

      {/* Truly Safe-to-Discard Leftover Inventory Cleanup Banner */}
      {filteredLeftoverItems.length > 0 && (
        <div
          className={`relative p-4 rounded-2xl border flex flex-col gap-3 ${
            isDarkMode
              ? 'bg-gradient-to-b from-emerald-950/35 via-[#0b161b]/95 to-[#0a0f18] border-emerald-400/35 shadow-[inset_0_1px_0_rgba(251,191,36,0.14),0_8px_24px_rgba(0,0,0,0.5)]'
              : 'bg-emerald-50 border-emerald-200 text-emerald-950'
          }`}
        >
          <AllaganCardTicks isDarkMode={isDarkMode} tone="emerald" />
          <div className="flex items-start gap-3">
            <PackageCheck className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
            <div className="space-y-1.5 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <strong className={isDarkMode ? 'text-emerald-200' : 'text-emerald-900'}>
                  Leftover Inventory Cleanup (Verified Safe to Discard)
                </strong>
                {selectedExpansion !== 'All' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold ${isDarkMode ? 'text-amber-300' : 'text-emerald-800'}`}>
                      {selectedExpansion}
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className={isDarkMode ? 'text-slate-300' : 'text-emerald-800'}>
                  {filteredLeftoverItems.length} obsolete item type{filteredLeftoverItems.length > 1 ? 's' : ''}
                </span>
              </div>
              <p className={`text-xs ${isDarkMode ? 'text-slate-300' : 'text-emerald-900'}`}>
                All jobs for these relic steps (or their one-time unlock / single-claim goals) are complete. Repeatable materials for unfinished jobs stay protected.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {filteredLeftoverItems.map(({ project, req, currentCount, reason }) => {
                  const locations = getItemLocations(inventory, req.itemId, req.name);
                  const inspectable = buildInspectableRequirement(req, project, currentInBagsSafe(currentCount));
                  return (
                    <button
                      type="button"
                      key={req.itemId}
                      onClick={() => {
                        setHoveredSlotState(null);
                        onSelectItem(inspectable.item, inspectable.slot);
                      }}
                      onMouseEnter={(e) => {
                        setHoveredSlotState({
                          slot: inspectable.slot,
                          rect: e.currentTarget.getBoundingClientRect(),
                        });
                      }}
                      onMouseLeave={() => {
                        setHoveredSlotState((prev) =>
                          prev?.slot.id === inspectable.slot.id ? null : prev
                        );
                      }}
                      className={`px-3 py-2 rounded-lg border flex flex-wrap items-center gap-2 text-xs text-left transition-colors cursor-pointer ${
                        isDarkMode
                          ? 'bg-[#070b12]/95 border-emerald-400/30 hover:border-amber-400/55 text-emerald-100 shadow-[inset_0_1px_2px_rgba(0,0,0,0.6)]'
                          : 'bg-white border-emerald-300 hover:border-emerald-500 text-emerald-900'
                      }`}
                      title={reason}
                    >
                      <span
                        className={`p-0.5 rounded-md border shrink-0 ${
                          isDarkMode
                            ? 'border-amber-400/45 bg-gradient-to-b from-[#141d2e] to-[#070b12]'
                            : 'border-amber-300 bg-white'
                        }`}
                      >
                        <FFXIVItemIcon
                          icon={inspectable.item.icon}
                          name={req.name}
                          itemId={inspectable.item.id}
                          category={inspectable.item.category}
                          sizeClassName="w-5 h-5"
                        />
                      </span>
                      <span className="font-semibold whitespace-normal break-words">{req.name}</span>
                      <span className="font-mono tabular-nums text-amber-300 font-bold">
                        {currentCount}x
                      </span>
                      <span className="text-[11px] opacity-85 whitespace-normal break-words">
                        · {locations.map((l) => l.label).join(', ')}
                      </span>
                      {selectedExpansion === 'All' && (
                        <span className="text-[11px] opacity-75 whitespace-normal break-words">
                          · {project.expansion}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Partial Complete Relic Weapons Detected in Storage */}
      {filteredPartialWeapons.length > 0 && (
        <div
          id="relic-incomplete-weapons-panel"
          className={`relative p-4 rounded-2xl border space-y-3.5 ${
            isDarkMode
              ? 'bg-gradient-to-b from-[#0e1522]/95 via-[#0b111c]/95 to-[#0a0f18]/98 border-amber-500/25 shadow-[inset_0_1px_0_rgba(251,191,36,0.12),0_10px_28px_rgba(0,0,0,0.55)]'
              : 'bg-slate-50/80 border-amber-200'
          }`}
        >
          <AllaganCardTicks isDarkMode={isDarkMode} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Award className="w-4 h-4 text-amber-400 shrink-0" />
              <strong className={isDarkMode ? 'text-amber-100 uppercase tracking-[0.06em]' : 'text-slate-900'}>
                Partial Complete Relic Weapons Detected in Your Storage
              </strong>
              <span aria-hidden="true" className="text-amber-500/50">·</span>
              <span
                className={`font-mono tabular-nums px-2 py-0.5 rounded-md border text-[11px] font-semibold ${
                  isDarkMode
                    ? 'bg-[#070b12] border-cyan-400/30 text-cyan-300'
                    : 'bg-sky-50 border-sky-200 text-sky-700'
                }`}
              >
                {filteredPartialWeapons.length} In-Progress
              </span>
            </div>
            <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              Click any weapon to inspect item details
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredPartialWeapons.map(({ slot, info, locationLabel }) => {
              const matchedSeries = RELIC_SERIES_CATALOG.find(
                (s) => s.weaponSeriesKey === info.series
              );
              return (
                <div
                  key={slot.id}
                  onClick={() => {
                    setHoveredSlotState(null);
                    onSelectItem(slot.item, slot);
                  }}
                  onMouseEnter={(e) => {
                    setHoveredSlotState({
                      slot,
                      rect: e.currentTarget.getBoundingClientRect(),
                    });
                  }}
                  onMouseLeave={() => {
                    setHoveredSlotState((prev) => (prev?.slot.id === slot.id ? null : prev));
                  }}
                  className={`relative p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between gap-3 min-w-0 ${
                    isDarkMode
                      ? 'bg-gradient-to-b from-[#0e1522] to-[#0a0f18] border-amber-500/25 hover:border-amber-400/55 shadow-[inset_0_1px_0_rgba(251,191,36,0.12),0_6px_18px_rgba(0,0,0,0.48)]'
                      : 'bg-white border-slate-200 hover:border-amber-400'
                  }`}
                >
                  <AllaganCardTicks isDarkMode={isDarkMode} />

                  {/* Top Row: Gold-trimmed Icon Socket + Full Weapon Name + ilvl Pill */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div
                        className={`p-1 rounded-lg border shrink-0 ${
                          isDarkMode
                            ? 'border-amber-400/45 bg-gradient-to-b from-[#141d2e] to-[#070b12] shadow-[inset_0_1px_0_rgba(251,191,36,0.2),0_0_12px_rgba(245,158,11,0.14)]'
                            : 'border-amber-300 bg-white'
                        }`}
                      >
                        <FFXIVItemIcon
                          icon={slot.item.icon}
                          name={slot.item.name}
                          itemId={slot.itemId}
                          category={slot.item.category}
                          sizeClassName="w-10 h-10"
                        />
                      </div>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <div
                          className={`text-xs sm:text-[13px] font-bold leading-snug whitespace-normal break-words ${
                            isDarkMode ? 'text-amber-50' : 'text-slate-900'
                          }`}
                        >
                          {slot.item.name}
                        </div>
                      </div>
                    </div>

                    {shouldShowItemLevel(slot.item.itemLevel, slot.item.category, slot.item.name) && (
                      <span
                        className={`text-[10px] font-mono tabular-nums font-bold px-2 py-0.5 rounded border whitespace-nowrap shrink-0 ${
                          isDarkMode
                            ? 'bg-[#070b12] text-amber-200 border-amber-500/35 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        ilvl {slot.item.itemLevel}
                      </span>
                    )}
                  </div>

                  {/* Middle Row: Full Stage Name + Interactive Glowing Progression Pips */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-1.5 text-[11px]">
                      <span
                        className={`font-semibold whitespace-normal break-words ${
                          isDarkMode ? 'text-amber-300' : 'text-amber-700'
                        }`}
                      >
                        {info.badgeLabel} · {info.baseJob}
                        {info.stepName ? ` · ${info.stepName}` : ''}
                      </span>
                      <span
                        className={`font-mono tabular-nums text-[10px] font-bold shrink-0 ${
                          isDarkMode ? 'text-cyan-300' : 'text-sky-700'
                        }`}
                      >
                        Step {info.step}/{info.totalSteps}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {Array.from({ length: info.totalSteps }, (_, idx) => {
                        const stepNum = idx + 1;
                        const isReached = info.step >= stepNum;
                        const stepTitle = matchedSeries?.steps.find(
                          (s) => s.stepNumber === stepNum
                        )?.shortTitle;
                        return (
                          <button
                            key={stepNum}
                            type="button"
                            onClick={(e) => {
                              if (!matchedSeries) return;
                              e.stopPropagation();
                              setExpandedSeries((prev) => ({
                                ...prev,
                                [matchedSeries.id]: true,
                              }));
                              setSelectedStepBySeries((prev) => ({
                                ...prev,
                                [matchedSeries.id]: stepNum,
                              }));
                              const el = document.getElementById(`relic-series-${matchedSeries.id}`);
                              if (el) {
                                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                              }
                            }}
                            title={
                              stepTitle
                                ? `Step ${stepNum}: ${stepTitle} (Click to inspect step)`
                                : `Step ${stepNum}`
                            }
                            className={`flex-1 py-0.5 rounded text-[10px] font-mono tabular-nums font-bold text-center border transition-all cursor-pointer ${
                              isReached
                                ? isDarkMode
                                  ? 'bg-gradient-to-b from-cyan-400/25 to-sky-500/15 border-cyan-400/60 text-cyan-100 shadow-[0_0_10px_rgba(34,211,238,0.28),inset_0_1px_0_rgba(165,243,252,0.25)] hover:border-cyan-300'
                                  : 'bg-sky-600 border-sky-600 text-white hover:bg-sky-700'
                                : isDarkMode
                                ? 'bg-[#070b12] border-amber-500/20 text-slate-500 hover:border-amber-400/50 hover:text-amber-200'
                                : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-amber-400'
                            }`}
                          >
                            {stepNum}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bottom Row: Full Next Requirement + Storage Location Badge */}
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t ${
                      isDarkMode ? 'border-amber-500/15' : 'border-slate-200/80'
                    }`}
                  >
                    <div
                      className={`text-[11px] font-medium whitespace-normal break-words flex-1 min-w-[140px] ${
                        isDarkMode ? 'text-cyan-300' : 'text-sky-700'
                      }`}
                    >
                      Next: {info.nextStepName || 'Final Stage'}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded border text-[10px] font-medium whitespace-normal break-words max-w-full ${getRelicLocationBadgeClass(
                        slot.location,
                        Boolean(slot.retainerName),
                        isDarkMode
                      )}`}
                    >
                      {locationLabel}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* COMBAT RELIC SERIES START-TO-FINISH TRACKERS (SORTED BY EXPANSION) */}
      {displayedRelicSeries.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="space-y-0.5">
              <div className={`text-[11px] font-bold uppercase tracking-[0.16em] flex items-center gap-1.5 ${isDarkMode ? 'text-amber-400/90' : 'text-sky-700'}`}>
                <Swords className={`w-3.5 h-3.5 ${isDarkMode ? 'text-cyan-400' : 'text-sky-700'}`} />
                <span>Combat Jobs · Step-by-Step Weapon Progression</span>
              </div>
              <h2 className={`font-display text-lg font-bold tracking-[0.03em] ${isDarkMode ? 'text-amber-50' : 'text-slate-900'}`}>
                Combat Relic Series Trackers
              </h2>
            </div>
            <span
              className={`text-xs font-mono tabular-nums px-2.5 py-1 rounded-lg border ${
                isDarkMode
                  ? 'bg-[#070b12] border-amber-500/25 text-amber-200'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              {totalRelicJobsSummary.done} / {totalRelicJobsSummary.total} Jobs Finalized
            </span>
          </div>
          {displayedRelicSeries.map((series) => {
            const stats = seriesStatsMap[series.id];
            const overallPercent =
              stats.totalStepUnitsMax > 0
                ? Math.round((stats.totalStepUnitsDone / stats.totalStepUnitsMax) * 100)
                : 0;
            const activeStepNumber = selectedStepBySeries[series.id] || 1;
            const activeStep: RelicStepDefinition =
              series.steps.find((s) => s.stepNumber === activeStepNumber) || series.steps[0];
            const isCollapsed = !expandedSeries[series.id];

            // Compute remaining jobs needing this specific selected step
            const jobsNeedingActiveStep = series.jobs.filter(
              (job) =>
                getEffectiveJobStep(series, job.code, relicProgress, detectedBySeries).effectiveStep <
                activeStep.stepNumber
            );
            const stepPlannerProj = stepToPlannerProject(series, activeStep);

            return (
              <section
                id={`relic-series-${series.id}`}
                key={series.id}
                className={`relative rounded-2xl border overflow-hidden transition-colors ${
                  stats.isFullyCompletedSeries
                    ? isDarkMode
                      ? 'bg-gradient-to-b from-emerald-950/35 via-[#0b161b]/95 to-[#0a0f18] border-emerald-400/40 hover:border-amber-400/55 shadow-[inset_0_1px_0_rgba(251,191,36,0.14),0_10px_28px_rgba(0,0,0,0.55)]'
                      : 'bg-emerald-50/30 border-emerald-300 hover:border-emerald-400'
                    : isDarkMode
                    ? 'bg-gradient-to-b from-[#0e1522]/95 via-[#0b111c]/95 to-[#0a0f18]/98 border-amber-500/25 hover:border-amber-400/50 shadow-[inset_0_1px_0_rgba(251,191,36,0.12),0_10px_28px_rgba(0,0,0,0.55)]'
                    : 'bg-white border-slate-200 hover:border-amber-400'
                }`}
              >
                <AllaganCardTicks
                  isDarkMode={isDarkMode}
                  tone={stats.isFullyCompletedSeries ? 'emerald' : 'gold'}
                />
                {/* Full-Row Clickable Series Header */}
                <button
                  type="button"
                  aria-expanded={!isCollapsed}
                  onClick={() =>
                    setExpandedSeries((prev) => ({
                      ...prev,
                      [series.id]: !prev[series.id],
                    }))
                  }
                  className={`relative w-full text-left p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer transition-colors ${
                    isDarkMode ? 'hover:bg-amber-500/[0.04]' : 'hover:bg-slate-50/80'
                  } ${
                    !isCollapsed
                      ? isDarkMode
                        ? 'border-b border-amber-500/20'
                        : 'border-b border-slate-200'
                      : ''
                  }`}
                >
                  <div className="space-y-2 min-w-0 flex-1">
                    {/* Recessed Obsidian Metadata Pills */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span
                        className={`px-2 py-0.5 rounded-md border font-bold uppercase tracking-[0.1em] ${
                          isDarkMode
                            ? 'bg-[#070b12] border-amber-500/30 text-amber-300 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]'
                            : 'bg-amber-50 border-amber-200 text-amber-800'
                        }`}
                      >
                        {series.expansion}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md border font-mono tabular-nums ${
                          isDarkMode
                            ? 'bg-[#070b12] border-cyan-400/25 text-cyan-200 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]'
                            : 'bg-sky-50 border-sky-200 text-sky-800'
                        }`}
                      >
                        Patch {series.patchRange}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md border font-mono tabular-nums ${
                          isDarkMode
                            ? 'bg-[#070b12] border-amber-500/25 text-amber-200 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]'
                            : 'bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        {series.ilvlRange}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border ${
                          isDarkMode
                            ? 'bg-[#070b12] border-amber-500/20 text-slate-200 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                        <span className="whitespace-normal break-words">
                          {series.primaryNpc} ({series.hubLocation})
                        </span>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h2
                        className={`font-display text-lg sm:text-[19px] font-bold tracking-[0.03em] ${
                          isDarkMode ? 'text-amber-50' : 'text-slate-900'
                        }`}
                      >
                        {series.title}
                      </h2>
                      <span className={`font-readable text-[13px] tracking-[0.01em] break-words ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                        {series.subtitle}
                      </span>
                    </div>
                  </div>

                  {/* Series Overall Progress, Emerald-Gold Finalized Pill & Chevron */}
                  <div className="flex items-center justify-between lg:justify-end gap-3.5 w-full lg:w-auto shrink-0">
                    <div className="w-full sm:w-[310px] sm:shrink-0 text-right font-mono tabular-nums space-y-1.5">
                      <div className="text-[11px] font-bold flex flex-wrap justify-end items-center gap-1.5 tabular-nums">
                        {stats.isFullyCompletedSeries && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] uppercase tracking-[0.08em] bg-gradient-to-r from-emerald-950/80 via-emerald-900/45 to-amber-950/50 border-emerald-400/50 text-emerald-200 shadow-[inset_0_1px_0_rgba(251,191,36,0.2),0_0_12px_rgba(16,185,129,0.2)]">
                            <Award className="w-3 h-3 text-amber-300" />
                            <span>Finalized</span>
                          </span>
                        )}
                        <span className={stats.isFullyCompletedSeries ? 'text-emerald-300' : isDarkMode ? 'text-amber-50' : 'text-slate-900'}>
                          <span className="tabular-nums">{stats.completedJobs} / {stats.totalJobs}</span> Jobs
                        </span>
                        <span className={`font-normal ${isDarkMode ? 'text-amber-500/45' : 'text-slate-400'}`}>
                          ·
                        </span>
                        <span className={`font-semibold tabular-nums ${stats.isFullyCompletedSeries ? 'text-amber-300' : isDarkMode ? 'text-cyan-300' : 'text-slate-500'}`}>
                          {overallPercent}% Step Progress
                        </span>
                      </div>
                      <div
                        className={`w-full h-2 rounded-full overflow-hidden border ${
                          isDarkMode
                            ? 'bg-[#070b12] border-amber-500/25 shadow-[inset_0_1px_2px_rgba(0,0,0,0.75)]'
                            : 'bg-slate-200 border-slate-300'
                        }`}
                      >
                        <div
                          className={`h-full transition-all duration-200 ${
                            stats.isFullyCompletedSeries
                              ? 'bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 shadow-[0_0_12px_rgba(52,211,153,0.45)]'
                              : 'bg-gradient-to-r from-amber-400 via-amber-300 to-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.3)]'
                          }`}
                          style={{ width: `${overallPercent}%` }}
                        />
                      </div>
                    </div>

                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                        !isCollapsed
                          ? isDarkMode
                            ? 'rotate-180 text-amber-300'
                            : 'rotate-180 text-sky-600'
                          : isDarkMode
                            ? 'text-amber-400/75'
                            : 'text-slate-500'
                      }`}
                    />
                  </div>
                </button>

                {!isCollapsed && (
                  <div className={`divide-y ${isDarkMode ? 'divide-amber-500/15' : 'divide-slate-200'}`}>
                    {/* Start-to-Finish Step Pipeline Selector */}
                    <div
                      className={`p-4 space-y-3 ${
                        isDarkMode ? 'bg-[#070b12]/70' : 'bg-slate-50/70'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className={`font-semibold uppercase tracking-[0.12em] text-[11px] ${isDarkMode ? 'text-amber-400/90' : 'text-slate-800'}`}>
                          Start-to-Finish Progression Steps (Click a step to inspect required materials)
                        </span>
                        <span className={`font-mono tabular-nums text-[11px] ${isDarkMode ? 'text-cyan-300/85' : 'text-slate-600'}`}>
                          {series.totalSteps} Total Steps
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                        {series.steps.map((step) => {
                          const completedStepJobs = series.jobs.filter(
                            (j) =>
                              getEffectiveJobStep(series, j.code, relicProgress, detectedBySeries)
                                .effectiveStep >= step.stepNumber
                          ).length;
                          const isSelected = activeStep.stepNumber === step.stepNumber;
                          const hasWeaponAtStep = series.jobs.some((j) =>
                            (detectedBySeries[series.id]?.[j.code] || []).some(
                              (w) => w.info.step === step.stepNumber
                            )
                          );
                          const hasReqs = step.requirements.length > 0;
                          const allMatsReady =
                            hasReqs &&
                            step.requirements.every((r) => getOwnedCountForReq(r) >= r.needed);
                          const someMatsOwned =
                            hasReqs &&
                            step.requirements.some((r) => getOwnedCountForReq(r) > 0);
                          const allDoneForStep = completedStepJobs === series.jobs.length;

                          return (
                            <button
                              type="button"
                              key={step.stepNumber}
                              onClick={() =>
                                setSelectedStepBySeries((prev) => ({
                                  ...prev,
                                  [series.id]: step.stepNumber,
                                }))
                              }
                              className={`relative p-4 rounded-xl border text-left transition-all flex flex-col justify-between gap-2.5 cursor-pointer min-w-0 ${
                                isSelected
                                  ? isDarkMode
                                    ? 'ring-1 ring-amber-400/60 bg-amber-500/10 border-amber-400/60 text-amber-50 shadow-[0_0_20px_rgba(251,191,36,0.16),inset_0_1px_0_rgba(253,230,138,0.22)]'
                                    : 'bg-sky-100 border-sky-500 text-sky-950'
                                  : allDoneForStep
                                  ? isDarkMode
                                    ? 'bg-gradient-to-b from-emerald-950/35 to-[#0a0f18] border-emerald-400/35 text-emerald-200 hover:border-amber-400/50 shadow-[inset_0_1px_0_rgba(251,191,36,0.12)]'
                                    : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                  : isDarkMode
                                  ? 'bg-gradient-to-b from-[#0e1522] to-[#0a0f18] border-amber-500/25 text-slate-200 hover:border-amber-400/50 shadow-[inset_0_1px_0_rgba(251,191,36,0.1)]'
                                  : 'bg-white border-slate-200 text-slate-800 hover:border-amber-400'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums">
                                <span className={`font-bold uppercase tracking-wider ${isSelected ? (isDarkMode ? 'text-amber-300' : 'text-sky-900') : ''}`}>
                                  Step {step.stepNumber}
                                </span>
                                <span className={allDoneForStep ? 'text-emerald-300 font-semibold' : isDarkMode ? 'text-cyan-300/85' : 'text-slate-500'}>
                                  {completedStepJobs}/{series.jobs.length}
                                </span>
                              </div>
                              <div className="text-xs font-semibold leading-snug whitespace-normal break-words">
                                {step.shortTitle}
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                                <span
                                  className={`font-mono tabular-nums px-1.5 py-0.5 rounded border ${
                                    isDarkMode
                                      ? 'bg-[#070b12] border-amber-500/20 text-slate-300'
                                      : 'bg-slate-50 border-slate-200 text-slate-600'
                                  }`}
                                >
                                  {step.ilvl}
                                </span>
                                {hasWeaponAtStep ? (
                                  <span
                                    className={`font-semibold whitespace-normal break-words leading-tight text-right ${
                                      isDarkMode ? 'text-cyan-300' : 'text-sky-700'
                                    }`}
                                    title="You own a relic weapon at this step"
                                  >
                                    Weapon Owned
                                  </span>
                                ) : allMatsReady ? (
                                  <span
                                    className={`font-semibold whitespace-normal break-words leading-tight text-right ${
                                      isDarkMode ? 'text-emerald-300' : 'text-emerald-700'
                                    }`}
                                    title="All step materials ready for at least 1 job"
                                  >
                                    Materials Ready
                                  </span>
                                ) : someMatsOwned ? (
                                  <span
                                    className={`whitespace-normal break-words leading-tight text-right ${
                                      isDarkMode ? 'text-amber-300' : 'text-amber-700'
                                    }`}
                                    title="Some required step materials owned in storage"
                                  >
                                    Partial Mats
                                  </span>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Selected Step Material Breakdown Drawer */}
                      <div
                        className={`rounded-xl border overflow-hidden ${
                          isDarkMode
                            ? 'bg-[#070b12]/95 border-amber-500/25 shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)]'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <div
                          className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
                            isDarkMode
                              ? 'border-amber-500/20 bg-gradient-to-r from-[#0e1522] via-[#0b111c] to-[#0a0f18]'
                              : 'border-slate-200 bg-slate-50'
                          }`}
                        >
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className={`text-xs font-bold ${isDarkMode ? 'text-amber-100' : 'text-slate-900'}`}>
                                {activeStep.title} ({activeStep.ilvl})
                              </h3>
                              <span className={`text-[11px] font-mono tabular-nums ${
                                jobsNeedingActiveStep.length === 0
                                  ? 'text-emerald-300'
                                  : isDarkMode
                                  ? 'text-cyan-300'
                                  : 'text-sky-700'
                              }`}>
                                · {jobsNeedingActiveStep.length === 0
                                  ? 'Completed for all jobs'
                                  : `${jobsNeedingActiveStep.length} / ${series.jobs.length} jobs still need this step`}
                              </span>
                            </div>
                            <p className={`font-readable text-[13px] tracking-[0.01em] ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                              {activeStep.description}
                            </p>
                          </div>

                          <div
                            className={`font-readable text-[12px] tracking-[0.01em] flex items-center gap-1.5 px-2.5 py-1 rounded-md border ${
                              isDarkMode
                                ? 'bg-[#070b12] border-amber-500/20 text-amber-200/90'
                                : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          >
                            <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                            <span>{activeStep.npc} · {activeStep.location}</span>
                          </div>
                        </div>

                        {activeStep.requirements.length === 0 ? (
                          <div className={`font-readable px-4 py-3 text-[13px] tracking-[0.01em] ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                            No bag materials required for this step — complete quest objectives / light farming / trial clears with the weapon equipped.
                          </div>
                        ) : (
                          <div
                            className={`p-4 grid items-start ${
                              viewMode === 'grid'
                                ? 'grid-cols-5 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-[repeat(auto-fill,minmax(58px,1fr))] gap-2'
                                : activeStep.requirements.length === 1
                                ? 'grid-cols-1 gap-3'
                                : activeStep.requirements.length === 2
                                ? 'grid-cols-1 md:grid-cols-2 gap-3'
                                : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3'
                            }`}
                          >
                            {activeStep.requirements.map((req) => {
                              const breakdownEntries: RelicBreakdownEntry[] = series.jobs.map((job) => {
                                const eff = getEffectiveJobStep(
                                  series,
                                  job.code,
                                  relicProgress,
                                  detectedBySeries
                                );
                                const isDoneForStep = eff.effectiveStep >= activeStep.stepNumber;
                                const stageName =
                                  getRelicStageDisplayName(
                                    series.weaponSeriesKey,
                                    job.name,
                                    activeStep.stepNumber
                                  ) ||
                                  (activeStep.stepNumber === 1
                                    ? job.baseWeaponName
                                    : job.finalWeaponName);
                                return {
                                  jobCode: job.code,
                                  jobName: job.name,
                                  weaponName: stageName,
                                  perItemCount: req.needed,
                                  isDoneForStep,
                                };
                              });

                              return renderRequirementRow(
                                req,
                                stepPlannerProj,
                                `${series.id}-step${activeStep.stepNumber}`,
                                req.needed,
                                {
                                  remainingJobsForStep: jobsNeedingActiveStep.length,
                                  totalJobsInSeries: series.jobs.length,
                                  breakdownEntries,
                                  breakdownUnit: 'relic',
                                  isSingleReqRow: activeStep.requirements.length === 1,
                                }
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* One-Time Character Unlocks (if any in this series) */}
                    {series.oneTimePrereqs.length > 0 && (
                      <div
                        className={`p-4 space-y-3 ${
                          isDarkMode ? 'bg-[#070b12]/80' : 'bg-slate-50/40'
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                          <strong className={`uppercase tracking-[0.1em] text-[11px] ${isDarkMode ? 'text-amber-400/90' : 'text-slate-800'}`}>
                            One-Time Account/Character Unlocks
                          </strong>
                          <span className={`font-readable text-[13px] tracking-[0.01em] ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                            · Automatically verified from synced Quests &amp; Weapons in your storage
                          </span>
                        </div>

                        <div className="space-y-2.5">
                          {series.oneTimePrereqs.map((prereq) => {
                            const status = evaluateOneTimePrereqStatus(
                              series,
                              prereq.id,
                              prereq.projectId,
                              prereq.unlocksStep,
                              relicProgress,
                              completedIds,
                              detectedBySeries,
                              completedQuestSet,
                              prereq.questIds
                            );
                            const isDone = status.completed;
                            const prereqProject: PlannerProject = {
                              id: prereq.projectId,
                              title: prereq.title,
                              category:
                                series.expansion === 'Dawntrail' ? 'Phantom Relic' : 'Resistance Relic',
                              expansion: series.expansion,
                              patchVersion: series.patchRange,
                              npc: series.primaryNpc,
                              location: series.hubLocation,
                              rewardName: prereq.title,
                              rewardType: 'Title / Scrips',
                              description: prereq.description,
                              requirements: prereq.requirements,
                            };

                            return (
                              <div
                                key={prereq.id}
                                className={`relative rounded-xl border p-4 space-y-3 transition-colors ${
                                  isDone
                                    ? isDarkMode
                                      ? 'bg-gradient-to-b from-emerald-950/35 via-[#0b161b]/95 to-[#0a0f18] border-emerald-400/40 shadow-[inset_0_1px_0_rgba(251,191,36,0.12)]'
                                      : 'bg-emerald-50 border-emerald-200'
                                    : isDarkMode
                                    ? 'bg-gradient-to-b from-[#0e1522] to-[#0a0f18] border-amber-500/25 shadow-[inset_0_1px_0_rgba(251,191,36,0.1)]'
                                    : 'bg-white border-slate-200'
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="space-y-0.5">
                                    <div className={`text-xs font-bold ${isDarkMode ? 'text-amber-50' : 'text-slate-900'}`}>
                                      <span>{prereq.title}</span>
                                    </div>
                                    <p className={`font-readable text-[13px] tracking-[0.01em] ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                      {prereq.description}
                                    </p>
                                  </div>
                                  <span
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 whitespace-normal break-words shrink-0 select-none ${
                                      isDone
                                        ? isDarkMode
                                          ? 'bg-gradient-to-r from-emerald-950/80 via-emerald-900/45 to-amber-950/50 border-emerald-400/50 text-emerald-200 shadow-[inset_0_1px_0_rgba(251,191,36,0.2)]'
                                          : 'bg-emerald-100 border-emerald-300 text-emerald-800'
                                        : isDarkMode
                                        ? 'bg-[#070b12] border-amber-500/20 text-slate-400 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]'
                                        : 'bg-slate-100 border-slate-300 text-slate-600'
                                    }`}
                                  >
                                    <CheckCircle2
                                      className={`w-3.5 h-3.5 shrink-0 ${
                                        isDone ? 'text-amber-300' : 'text-slate-500'
                                      }`}
                                    />
                                    <span>
                                      {isDone
                                        ? `One-Time Unlock Done · ${
                                            status.reason === 'quest' ? 'Quest Synced' : 'Weapon Synced'
                                          }`
                                        : 'Unlock Pending · Auto-Synced'}
                                    </span>
                                  </span>
                                </div>

                                {!isDone && (
                                  <div
                                    className={`grid items-start pt-1 ${
                                      viewMode === 'grid'
                                        ? 'grid-cols-5 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-[repeat(auto-fill,minmax(58px,1fr))] gap-2'
                                        : prereq.requirements.length === 1
                                        ? 'grid-cols-1 gap-3'
                                        : prereq.requirements.length === 2
                                        ? 'grid-cols-1 md:grid-cols-2 gap-3'
                                        : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3'
                                    }`}
                                  >
                                    {prereq.requirements.map((req) =>
                                      renderRequirementRow(
                                        req,
                                        prereqProject,
                                        `${series.id}-${prereq.id}`,
                                        req.needed,
                                        {
                                          isSingleReqRow: prereq.requirements.length === 1,
                                        }
                                      )
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Per-Job Start-to-Finish Checklist Grid */}
                    <div className={`p-4 space-y-3 ${isDarkMode ? 'bg-[#070b12]/55' : ''}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className={`uppercase tracking-[0.12em] text-[11px] ${isDarkMode ? 'text-amber-400/90' : 'text-slate-900'}`}>
                            Per-Job Relic Progress ({series.jobs.length} Jobs)
                          </strong>
                          <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                            · Auto-detected from weapons and tools in your storage
                          </span>
                        </div>
                        <span
                          className={`text-[11px] font-mono tabular-nums px-2.5 py-0.5 rounded-md border ${
                            isDarkMode
                              ? 'bg-[#070b12] border-amber-500/20 text-slate-300 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]'
                              : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}
                        >
                          {stats.completedJobs} Complete · {stats.inProgressJobs} Partial · {series.jobs.length - stats.completedJobs - stats.inProgressJobs} Not Started
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                        {series.jobs.map((job) => {
                          const { effectiveStep, detectedStep, detectedWeapons } = getEffectiveJobStep(
                            series,
                            job.code,
                            relicProgress,
                            detectedBySeries
                          );
                          const isJobFinished = effectiveStep >= series.totalSteps;
                          const primaryDetected = detectedWeapons[0];

                          return (
                            <div
                              key={job.code}
                              className={`relative p-4 gap-3 rounded-xl border flex flex-col justify-between transition-all min-w-0 ${
                                isJobFinished
                                  ? isDarkMode
                                    ? 'bg-gradient-to-b from-emerald-950/35 via-[#0b161b]/95 to-[#0a0f18] border-emerald-400/40 hover:border-amber-400/55 shadow-[inset_0_1px_0_rgba(251,191,36,0.14),0_6px_18px_rgba(0,0,0,0.48)]'
                                    : 'bg-emerald-50/70 border-emerald-300'
                                  : effectiveStep > 0
                                  ? isDarkMode
                                    ? 'bg-gradient-to-b from-[#0e1522] to-[#0a0f18] border-amber-500/30 hover:border-amber-400/55 shadow-[inset_0_1px_0_rgba(251,191,36,0.12),0_6px_18px_rgba(0,0,0,0.48)]'
                                    : 'bg-sky-50/40 border-sky-200'
                                  : isDarkMode
                                  ? 'bg-[#070b12]/90 border-amber-500/20 hover:border-amber-400/45 shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)]'
                                  : 'bg-slate-50/60 border-slate-200'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 flex-1 space-y-1.5">
                                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                    <span
                                      className={`px-1.5 py-0.5 rounded border font-mono text-[10px] font-bold tracking-wider ${
                                        isJobFinished
                                          ? isDarkMode
                                            ? 'bg-[#070b12] border-emerald-400/45 text-emerald-300'
                                            : 'bg-emerald-100 border-emerald-300 text-emerald-800'
                                          : effectiveStep > 0
                                          ? isDarkMode
                                            ? 'bg-[#070b12] border-cyan-400/40 text-cyan-300'
                                            : 'bg-sky-100 border-sky-300 text-sky-800'
                                          : isDarkMode
                                          ? 'bg-[#070b12] border-amber-500/20 text-slate-300'
                                          : 'bg-white border-slate-200 text-slate-800'
                                      }`}
                                    >
                                      {job.code}
                                    </span>
                                    <span className={`font-semibold whitespace-normal break-words ${isDarkMode ? 'text-amber-50' : 'text-slate-900'}`}>
                                      {job.name}
                                    </span>
                                    {isJobFinished && (
                                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] uppercase tracking-[0.08em] font-bold bg-gradient-to-r from-emerald-950/80 via-emerald-900/45 to-amber-950/50 border-emerald-400/50 text-emerald-200 shadow-[inset_0_1px_0_rgba(251,191,36,0.2)]">
                                        <Award className="w-2.5 h-2.5 text-amber-300" />
                                        <span>Finalized</span>
                                      </span>
                                    )}
                                  </div>
                                  <div className={`text-[11px] whitespace-normal break-words leading-snug ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                    {primaryDetected ? (
                                      <button
                                        type="button"
                                        onClick={() => onSelectItem(primaryDetected.slot.item, primaryDetected.slot)}
                                        className={`inline-block text-left whitespace-normal break-words max-w-full cursor-pointer px-2 py-1 rounded-md border transition-colors ${
                                          isDarkMode
                                            ? 'bg-[#070b12] border-cyan-400/25 text-cyan-200 hover:border-amber-400/50 hover:text-amber-100'
                                            : 'bg-white border-sky-200 text-sky-700 hover:underline'
                                        }`}
                                      >
                                        Detected: {primaryDetected.slot.item.name} ({primaryDetected.locationLabel})
                                      </button>
                                    ) : (
                                      <span>
                                        {job.baseWeaponName} → {job.finalWeaponName}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums text-[11px]">
                                  <span
                                    className={`px-2 py-0.5 rounded border font-bold ${
                                      isJobFinished
                                        ? isDarkMode
                                          ? 'bg-[#070b12] border-emerald-400/40 text-emerald-300'
                                          : 'text-emerald-600 border-emerald-200 bg-emerald-50'
                                        : effectiveStep > 0
                                        ? isDarkMode
                                          ? 'bg-[#070b12] border-cyan-400/35 text-cyan-300'
                                          : 'text-sky-700 border-sky-200 bg-sky-50'
                                        : isDarkMode
                                        ? 'bg-[#070b12] border-amber-500/20 text-slate-500'
                                        : 'text-slate-400 border-slate-200 bg-white'
                                    }`}
                                  >
                                    {effectiveStep}/{series.totalSteps}
                                  </span>
                                </div>
                              </div>

                              {/* Interactive Step Checkpoints 1..N (Auto-detected from storage) */}
                              <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 select-none">
                                {series.steps.map((s) => {
                                  const isReached = effectiveStep >= s.stepNumber;
                                  const isAutoLocked = detectedStep >= s.stepNumber;
                                  return (
                                    <button
                                      key={s.stepNumber}
                                      type="button"
                                      onClick={() =>
                                        setSelectedStepBySeries((prev) => ({
                                          ...prev,
                                          [series.id]: s.stepNumber,
                                        }))
                                      }
                                      title={`${job.name} Step ${s.stepNumber}: ${s.shortTitle}${isAutoLocked ? ' (Detected in storage)' : ''} — Click to inspect step`}
                                      className={`flex-1 py-1 rounded text-[10px] font-mono tabular-nums font-bold text-center border transition-all cursor-pointer ${
                                        isJobFinished && isReached
                                          ? isDarkMode
                                            ? 'bg-gradient-to-b from-emerald-400/25 to-amber-500/15 border-emerald-400/55 text-emerald-100 shadow-[0_0_10px_rgba(52,211,153,0.25),inset_0_1px_0_rgba(251,191,36,0.22)] hover:border-amber-300'
                                            : 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
                                          : isReached
                                          ? isDarkMode
                                            ? 'bg-gradient-to-b from-cyan-400/25 to-sky-500/15 border-cyan-400/60 text-cyan-100 shadow-[0_0_10px_rgba(34,211,238,0.28),inset_0_1px_0_rgba(165,243,252,0.25)] hover:border-cyan-300'
                                            : 'bg-sky-600 border-sky-600 text-white hover:bg-sky-700'
                                          : isDarkMode
                                          ? 'bg-[#070b12] border-amber-500/20 text-slate-500 hover:border-amber-400/50 hover:text-amber-200'
                                          : 'bg-white border-slate-200 text-slate-500 hover:border-amber-400'
                                      }`}
                                    >
                                      {s.stepNumber}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </section>
      )}

      {/* CRAFTER & GATHERER RELIC SERIES TRACKERS (11 DoH/DoL JOBS) */}
      {displayedDohDolSeries.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="space-y-0.5">
              <div className={`text-[11px] font-bold uppercase tracking-[0.16em] flex items-center gap-1.5 ${isDarkMode ? 'text-amber-400/90' : 'text-sky-700'}`}>
                <Hammer className={`w-3.5 h-3.5 ${isDarkMode ? 'text-cyan-400' : 'text-sky-700'}`} />
                <span>11 Crafter &amp; Gatherer Jobs · Step-by-Step Progression</span>
              </div>
              <h2 className={`font-display text-lg font-bold tracking-[0.03em] ${isDarkMode ? 'text-amber-50' : 'text-slate-900'}`}>
                Crafter &amp; Gatherer Relic Series Trackers
              </h2>
            </div>
            <span
              className={`text-xs font-mono tabular-nums px-2.5 py-1 rounded-lg border ${
                isDarkMode
                  ? 'bg-[#070b12] border-amber-500/25 text-amber-200'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              {dohDolSummary.done} / {dohDolSummary.max} Tools Finalized
            </span>
          </div>

          {filteredPartialTools.length > 0 && (
            <div
              id="relic-incomplete-tools-panel"
              className={`relative rounded-2xl border overflow-hidden ${
                isDarkMode
                  ? 'bg-gradient-to-b from-[#0e1522]/95 via-[#0b111c]/95 to-[#0a0f18]/98 border-amber-500/25 shadow-[inset_0_1px_0_rgba(251,191,36,0.12),0_10px_28px_rgba(0,0,0,0.55)]'
                  : 'bg-slate-50/80 border-amber-200'
              }`}
            >
              <AllaganCardTicks isDarkMode={isDarkMode} />
              <button
                type="button"
                aria-expanded={showPartialToolsPanel}
                onClick={() => setShowPartialToolsPanel((prev) => !prev)}
                className={`w-full px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
                  isDarkMode ? 'hover:bg-amber-500/[0.04]' : 'hover:bg-slate-100/70'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Hammer className="w-4 h-4 text-amber-300 shrink-0" />
                  <strong className={isDarkMode ? 'text-amber-100' : 'text-slate-900'}>
                    Partial Complete Relic Tools Detected in Your Storage
                  </strong>
                  <span aria-hidden="true" className="text-amber-500/45">·</span>
                  <span className={`font-mono tabular-nums px-2 py-0.5 rounded border text-[11px] ${
                    isDarkMode
                      ? 'bg-[#070b12] border-cyan-400/25 text-cyan-300'
                      : 'bg-sky-50 border-sky-200 text-sky-700'
                  }`}>
                    {filteredPartialTools.length} In-Progress
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    {showPartialToolsPanel
                      ? 'Click any tool to inspect item details'
                      : 'Click to view in-progress tools'}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                      showPartialToolsPanel
                        ? isDarkMode
                          ? 'rotate-180 text-amber-300'
                          : 'rotate-180 text-sky-600'
                        : isDarkMode
                        ? 'text-amber-400/75'
                        : 'text-slate-500'
                    }`}
                  />
                </div>
              </button>

              {showPartialToolsPanel && (
                <div
                  className={`p-4 border-t grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 ${
                    isDarkMode ? 'border-amber-500/20 bg-[#070b12]/60' : 'border-slate-200'
                  }`}
                >
                  {filteredPartialTools.map(({ slot, info, locationLabel }) => {
                    const matchedSeries = DOH_DOL_RELIC_SERIES.find(
                      (s) => s.id === info.seriesId
                    );
                    return (
                      <div
                        key={slot.id}
                        onClick={() => {
                          setHoveredSlotState(null);
                          onSelectItem(slot.item, slot);
                        }}
                        onMouseEnter={(e) => {
                          setHoveredSlotState({
                            slot,
                            rect: e.currentTarget.getBoundingClientRect(),
                          });
                        }}
                        onMouseLeave={() => {
                          setHoveredSlotState((prev) => (prev?.slot.id === slot.id ? null : prev));
                        }}
                        className={`relative p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between gap-3 min-w-0 ${
                          isDarkMode
                            ? 'bg-gradient-to-b from-[#0e1522] to-[#0a0f18] border-amber-500/25 hover:border-amber-400/55 shadow-[inset_0_1px_0_rgba(251,191,36,0.12),0_6px_18px_rgba(0,0,0,0.48)]'
                            : 'bg-white border-slate-200 hover:border-amber-400'
                        }`}
                      >
                        <AllaganCardTicks isDarkMode={isDarkMode} />

                        {/* Top Row: Gold-trimmed Icon Socket + Full Tool Name + ilvl Pill */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <div
                              className={`p-1 rounded-lg border shrink-0 ${
                                isDarkMode
                                  ? 'border-amber-400/45 bg-gradient-to-b from-[#141d2e] to-[#070b12] shadow-[inset_0_1px_0_rgba(251,191,36,0.2),0_0_12px_rgba(245,158,11,0.14)]'
                                  : 'border-amber-300 bg-white'
                              }`}
                            >
                              <FFXIVItemIcon
                                icon={slot.item.icon}
                                name={slot.item.name}
                                itemId={slot.itemId}
                                category={slot.item.category}
                                sizeClassName="w-10 h-10"
                              />
                            </div>
                            <div className="min-w-0 flex-1 pt-0.5">
                              <div
                                className={`text-xs sm:text-[13px] font-bold leading-snug whitespace-normal break-words ${
                                  isDarkMode ? 'text-amber-50' : 'text-slate-900'
                                }`}
                              >
                                {slot.item.name}
                              </div>
                            </div>
                          </div>

                          {shouldShowItemLevel(slot.item.itemLevel, slot.item.category, slot.item.name) && (
                            <span
                              className={`text-[10px] font-mono tabular-nums font-bold px-2 py-0.5 rounded border whitespace-nowrap shrink-0 ${
                                isDarkMode
                                  ? 'bg-[#070b12] text-amber-200 border-amber-500/35 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              ilvl {slot.item.itemLevel}
                            </span>
                          )}
                        </div>

                        {/* Middle Row: Full Stage Name + Interactive Glowing Progression Pips */}
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-baseline justify-between gap-1.5 text-[11px]">
                            <span
                              className={`font-semibold whitespace-normal break-words ${
                                isDarkMode ? 'text-amber-300' : 'text-amber-700'
                              }`}
                            >
                              {info.badgeLabel} · {info.jobName}
                              {info.stepName ? ` · ${info.stepName}` : ''}
                            </span>
                            <span
                              className={`font-mono tabular-nums text-[10px] font-bold shrink-0 ${
                                isDarkMode ? 'text-cyan-300' : 'text-sky-700'
                              }`}
                            >
                              Step {info.step}/{info.totalSteps}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {Array.from({ length: info.totalSteps }, (_, idx) => {
                              const stepNum = idx + 1;
                              const isReached = info.step >= stepNum;
                              const stepTitle = matchedSeries?.steps.find(
                                (s) => s.stepNumber === stepNum
                              )?.shortTitle;
                              return (
                                <button
                                  key={stepNum}
                                  type="button"
                                  onClick={(e) => {
                                    if (!matchedSeries) return;
                                    e.stopPropagation();
                                    setExpandedDohDolSeries((prev) => ({
                                      ...prev,
                                      [matchedSeries.id]: true,
                                    }));
                                    setSelectedStepByDohDol((prev) => ({
                                      ...prev,
                                      [matchedSeries.id]: stepNum,
                                    }));
                                  }}
                                  title={
                                    stepTitle
                                      ? `Step ${stepNum}: ${stepTitle} (Click to inspect step)`
                                      : `Step ${stepNum}`
                                  }
                                  className={`flex-1 py-0.5 rounded text-[10px] font-mono tabular-nums font-bold text-center border transition-all cursor-pointer ${
                                    isReached
                                      ? isDarkMode
                                        ? 'bg-gradient-to-b from-cyan-400/25 to-sky-500/15 border-cyan-400/60 text-cyan-100 shadow-[0_0_10px_rgba(34,211,238,0.28),inset_0_1px_0_rgba(165,243,252,0.25)] hover:border-cyan-300'
                                        : 'bg-sky-600 border-sky-600 text-white hover:bg-sky-700'
                                      : isDarkMode
                                      ? 'bg-[#070b12] border-amber-500/20 text-slate-500 hover:border-amber-400/50 hover:text-amber-200'
                                      : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-amber-400'
                                  }`}
                                >
                                  {stepNum}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Bottom Row: Full Next Requirement + Storage Location Badge */}
                        <div
                          className={`flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t ${
                            isDarkMode ? 'border-amber-500/15' : 'border-slate-200/80'
                          }`}
                        >
                          <div
                            className={`text-[11px] font-medium whitespace-normal break-words flex-1 min-w-[140px] ${
                              isDarkMode ? 'text-cyan-300' : 'text-sky-700'
                            }`}
                          >
                            Next: {info.nextStepName || 'Final Stage'}
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-medium whitespace-normal break-words max-w-full ${getRelicLocationBadgeClass(
                              slot.location,
                              Boolean(slot.retainerName),
                              isDarkMode
                            )}`}
                          >
                            {locationLabel}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

              {displayedDohDolSeries.map((series) => {
                let completedJobs = 0;
                let inProgressJobs = 0;
                let totalUnitsDone = 0;
                const totalUnitsMax = DOH_DOL_JOBS.length * series.totalSteps;

                for (const job of DOH_DOL_JOBS) {
                  const eff = getEffectiveDohDolStep(
                    series,
                    job.code,
                    completionistProgress.dohDolToolSteps,
                    detectedDohDolBySeries
                  );
                  totalUnitsDone += eff.effectiveStep;
                  if (eff.effectiveStep >= series.totalSteps) completedJobs++;
                  else if (eff.effectiveStep > 0) inProgressJobs++;
                }

                const isSeriesComplete = completedJobs === DOH_DOL_JOBS.length;
                const overallPercent = totalUnitsMax > 0 ? Math.round((totalUnitsDone / totalUnitsMax) * 100) : 0;
                const activeStepNum = selectedStepByDohDol[series.id] || 1;
                const activeStep: DohDolRelicStep =
                  series.steps.find((s) => s.stepNumber === activeStepNum) || series.steps[0];
                const isCollapsed = !expandedDohDolSeries[series.id];

                const jobsNeedingStep = DOH_DOL_JOBS.filter(
                  (j) =>
                    getEffectiveDohDolStep(
                      series,
                      j.code,
                      completionistProgress.dohDolToolSteps,
                      detectedDohDolBySeries
                    ).effectiveStep < activeStep.stepNumber
                );

                return (
                  <div
                    key={series.id}
                    className={`relative rounded-2xl border overflow-hidden transition-colors ${
                      isSeriesComplete
                        ? isDarkMode
                          ? 'bg-gradient-to-b from-emerald-950/35 via-[#0b161b]/95 to-[#0a0f18] border-emerald-400/40 hover:border-amber-400/55 shadow-[inset_0_1px_0_rgba(251,191,36,0.14),0_10px_28px_rgba(0,0,0,0.55)]'
                          : 'bg-emerald-50/30 border-emerald-300 hover:border-emerald-400'
                        : isDarkMode
                        ? 'bg-gradient-to-b from-[#0e1522]/95 via-[#0b111c]/95 to-[#0a0f18]/98 border-amber-500/25 hover:border-amber-400/50 shadow-[inset_0_1px_0_rgba(251,191,36,0.12),0_10px_28px_rgba(0,0,0,0.55)]'
                        : 'bg-white border-slate-200 hover:border-amber-400'
                    }`}
                  >
                    <AllaganCardTicks
                      isDarkMode={isDarkMode}
                      tone={isSeriesComplete ? 'emerald' : 'gold'}
                    />
                    <button
                      type="button"
                      aria-expanded={!isCollapsed}
                      onClick={() =>
                        setExpandedDohDolSeries((prev) => ({
                          ...prev,
                          [series.id]: !prev[series.id],
                        }))
                      }
                      className={`relative w-full text-left p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer transition-colors ${
                        isDarkMode ? 'hover:bg-amber-500/[0.04]' : 'hover:bg-slate-50/80'
                      } ${
                        !isCollapsed
                          ? isDarkMode
                            ? 'border-b border-amber-500/20'
                            : 'border-b border-slate-200'
                          : ''
                      }`}
                    >
                      <div className="space-y-2 min-w-0 flex-1">
                        {/* Recessed Obsidian Metadata Pills */}
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span
                            className={`px-2 py-0.5 rounded-md border font-bold uppercase tracking-[0.1em] ${
                              isDarkMode
                                ? 'bg-[#070b12] border-amber-500/30 text-amber-300 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]'
                                : 'bg-amber-50 border-amber-200 text-amber-800'
                            }`}
                          >
                            {series.expansion}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md border font-mono tabular-nums ${
                              isDarkMode
                                ? 'bg-[#070b12] border-cyan-400/25 text-cyan-200 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]'
                                : 'bg-sky-50 border-sky-200 text-sky-800'
                            }`}
                          >
                            Patch {series.patchRange}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md border font-mono tabular-nums ${
                              isDarkMode
                                ? 'bg-[#070b12] border-amber-500/25 text-amber-200 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]'
                                : 'bg-slate-100 border-slate-200 text-slate-700'
                            }`}
                          >
                            {series.ilvlRange}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border ${
                              isDarkMode
                                ? 'bg-[#070b12] border-amber-500/20 text-slate-200 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]'
                                : 'bg-slate-50 border-slate-200 text-slate-700'
                            }`}
                          >
                            <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                            <span className="whitespace-normal break-words">
                              {series.primaryNpc} ({series.hubLocation})
                            </span>
                          </span>
                        </div>

                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <h3 className={`font-display text-lg sm:text-[19px] font-bold tracking-[0.03em] ${isDarkMode ? 'text-amber-50' : 'text-slate-900'}`}>
                            {series.title}
                          </h3>
                          <span className={`font-readable text-[13px] tracking-[0.01em] break-words ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                            {series.subtitle}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between lg:justify-end gap-3.5 w-full lg:w-auto shrink-0">
                        <div className="w-full sm:w-[310px] sm:shrink-0 text-right font-mono tabular-nums space-y-1.5">
                          <div className="text-[11px] font-bold flex flex-wrap justify-end items-center gap-1.5 tabular-nums">
                            {isSeriesComplete && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] uppercase tracking-[0.08em] bg-gradient-to-r from-emerald-950/80 via-emerald-900/45 to-amber-950/50 border-emerald-400/50 text-emerald-200 shadow-[inset_0_1px_0_rgba(251,191,36,0.2),0_0_12px_rgba(16,185,129,0.2)]">
                                <Award className="w-3 h-3 text-amber-300" />
                                <span>Finalized</span>
                              </span>
                            )}
                            <span className={isSeriesComplete ? 'text-emerald-300' : isDarkMode ? 'text-amber-50' : 'text-slate-900'}>
                              <span className="tabular-nums">{completedJobs} / {DOH_DOL_JOBS.length}</span> Tools
                            </span>
                            <span className={`font-normal ${isDarkMode ? 'text-amber-500/45' : 'text-slate-400'}`}>
                              ·
                            </span>
                            <span className={`font-semibold tabular-nums ${isSeriesComplete ? 'text-amber-300' : isDarkMode ? 'text-cyan-300' : 'text-slate-500'}`}>
                              {overallPercent}% Step Progress
                            </span>
                          </div>
                          <div
                            className={`w-full h-2 rounded-full overflow-hidden border ${
                              isDarkMode
                                ? 'bg-[#070b12] border-amber-500/25 shadow-[inset_0_1px_2px_rgba(0,0,0,0.75)]'
                                : 'bg-slate-200 border-slate-300'
                            }`}
                          >
                            <div
                              className={`h-full transition-all duration-200 ${
                                isSeriesComplete
                                  ? 'bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 shadow-[0_0_12px_rgba(52,211,153,0.45)]'
                                  : 'bg-gradient-to-r from-amber-400 via-amber-300 to-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.3)]'
                              }`}
                              style={{ width: `${overallPercent}%` }}
                            />
                          </div>
                        </div>

                        <ChevronDown
                          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                            !isCollapsed
                              ? isDarkMode
                                ? 'rotate-180 text-amber-300'
                                : 'rotate-180 text-sky-600'
                              : isDarkMode
                                ? 'text-amber-400/75'
                                : 'text-slate-500'
                          }`}
                        />
                      </div>
                    </button>

                    {!isCollapsed && (
                      <div className={`divide-y ${isDarkMode ? 'divide-amber-500/15' : 'divide-slate-200'}`}>
                        {/* Step Selector Pipeline */}
                        <div className={`p-4 space-y-3 ${isDarkMode ? 'bg-[#070b12]/70' : 'bg-slate-50/70'}`}>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className={`font-semibold uppercase tracking-[0.12em] text-[11px] ${isDarkMode ? 'text-amber-400/90' : 'text-slate-800'}`}>
                              Tool Progression Steps (Click a step to inspect required components &amp; remaining jobs)
                            </span>
                            <span className={`font-mono tabular-nums text-[11px] ${isDarkMode ? 'text-cyan-300/85' : 'text-slate-600'}`}>
                              {series.totalSteps} Total Steps
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                            {series.steps.map((step) => {
                              const doneCount = DOH_DOL_JOBS.filter(
                                (j) =>
                                  getEffectiveDohDolStep(
                                    series,
                                    j.code,
                                    completionistProgress.dohDolToolSteps,
                                    detectedDohDolBySeries
                                  ).effectiveStep >= step.stepNumber
                              ).length;
                              const isSelected = activeStep.stepNumber === step.stepNumber;
                              const allDoneStep = doneCount === DOH_DOL_JOBS.length;
                              const hasToolAtStep = DOH_DOL_JOBS.some((j) =>
                                (detectedDohDolBySeries[series.id]?.[j.code] || []).some(
                                  (t) => t.step === step.stepNumber
                                )
                              );
                              const hasReqs = step.requirements.length > 0;
                              const allMatsReady =
                                hasReqs &&
                                step.requirements.every(
                                  (r) => getOwnedInfoForDohDolReq(inventory, r).ownedCount >= r.needed
                                );
                              const someMatsOwned =
                                hasReqs &&
                                step.requirements.some(
                                  (r) => getOwnedInfoForDohDolReq(inventory, r).ownedCount > 0
                                );

                              return (
                                <button
                                  type="button"
                                  key={step.stepNumber}
                                  onClick={() =>
                                    setSelectedStepByDohDol((prev) => ({
                                      ...prev,
                                      [series.id]: step.stepNumber,
                                    }))
                                  }
                                  className={`relative p-4 rounded-xl border text-left transition-all flex flex-col justify-between gap-2.5 cursor-pointer min-w-0 ${
                                    isSelected
                                      ? isDarkMode
                                        ? 'ring-1 ring-amber-400/60 bg-amber-500/10 border-amber-400/60 text-amber-50 shadow-[0_0_20px_rgba(251,191,36,0.16),inset_0_1px_0_rgba(253,230,138,0.22)]'
                                        : 'bg-sky-100 border-sky-500 text-sky-950'
                                      : allDoneStep
                                      ? isDarkMode
                                        ? 'bg-gradient-to-b from-emerald-950/35 to-[#0a0f18] border-emerald-400/35 text-emerald-200 hover:border-amber-400/50 shadow-[inset_0_1px_0_rgba(251,191,36,0.12)]'
                                        : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                      : isDarkMode
                                      ? 'bg-gradient-to-b from-[#0e1522] to-[#0a0f18] border-amber-500/25 text-slate-200 hover:border-amber-400/50 shadow-[inset_0_1px_0_rgba(251,191,36,0.1)]'
                                      : 'bg-white border-slate-200 text-slate-800 hover:border-amber-400'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums">
                                    <span className={`font-bold uppercase tracking-wider ${isSelected ? (isDarkMode ? 'text-amber-300' : 'text-sky-900') : ''}`}>
                                      Step {step.stepNumber}
                                    </span>
                                    <span className={allDoneStep ? 'text-emerald-300 font-semibold' : isDarkMode ? 'text-cyan-300/85' : 'text-slate-500'}>
                                      {doneCount}/{DOH_DOL_JOBS.length}
                                    </span>
                                  </div>
                                  <div className="text-xs font-semibold leading-snug whitespace-normal break-words">
                                    {step.shortTitle}
                                  </div>
                                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                                    <span
                                      className={`font-mono tabular-nums px-1.5 py-0.5 rounded border ${
                                        isDarkMode
                                          ? 'bg-[#070b12] border-amber-500/20 text-slate-300'
                                          : 'bg-slate-50 border-slate-200 text-slate-600'
                                      }`}
                                    >
                                      {step.ilvl}
                                    </span>
                                    {hasToolAtStep ? (
                                      <span
                                        className={`font-semibold whitespace-normal break-words leading-tight text-right ${
                                          isDarkMode ? 'text-cyan-300' : 'text-sky-700'
                                        }`}
                                        title="You own a relic tool at this step"
                                      >
                                        Tool Owned
                                      </span>
                                    ) : allMatsReady ? (
                                      <span
                                        className={`font-semibold whitespace-normal break-words leading-tight text-right ${
                                          isDarkMode ? 'text-emerald-300' : 'text-emerald-700'
                                        }`}
                                        title="All step materials ready for at least 1 job"
                                      >
                                        Materials Ready
                                      </span>
                                    ) : someMatsOwned ? (
                                      <span
                                        className={`whitespace-normal break-words leading-tight text-right ${
                                          isDarkMode ? 'text-amber-300' : 'text-amber-700'
                                        }`}
                                        title="Some required step materials owned in storage"
                                      >
                                        Partial Mats
                                      </span>
                                    ) : null}
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          {/* Active Step Material Details */}
                          <div
                            className={`rounded-xl border overflow-hidden ${
                              isDarkMode
                                ? 'bg-[#070b12]/95 border-amber-500/25 shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)]'
                                : 'bg-white border-slate-200'
                            }`}
                          >
                            <div
                              className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
                                isDarkMode
                                  ? 'border-amber-500/20 bg-gradient-to-r from-[#0e1522] via-[#0b111c] to-[#0a0f18]'
                                  : 'border-slate-200 bg-slate-50'
                              }`}
                            >
                              <div className="space-y-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h4 className={`text-xs font-bold ${isDarkMode ? 'text-amber-100' : 'text-slate-900'}`}>
                                    {activeStep.title} ({activeStep.ilvl})
                                  </h4>
                                  <span className={`text-[11px] font-mono tabular-nums ${
                                    jobsNeedingStep.length === 0
                                      ? 'text-emerald-300'
                                      : isDarkMode
                                      ? 'text-cyan-300'
                                      : 'text-sky-700'
                                  }`}>
                                    · {jobsNeedingStep.length === 0
                                      ? 'Completed for all 11 DoH/DoL jobs'
                                      : `${jobsNeedingStep.length} / ${DOH_DOL_JOBS.length} jobs still need this step`}
                                  </span>
                                </div>
                                <p className={`font-readable text-[13px] tracking-[0.01em] ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                  {activeStep.description}
                                </p>
                              </div>
                              <div
                                className={`font-readable text-[12px] tracking-[0.01em] flex items-center gap-1.5 px-2.5 py-1 rounded-md border ${
                                  isDarkMode
                                    ? 'bg-[#070b12] border-amber-500/20 text-amber-200/90'
                                    : 'bg-white border-slate-200 text-slate-700'
                                }`}
                              >
                                <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                                <span>{activeStep.npc} · {activeStep.location}</span>
                              </div>
                            </div>

                            {activeStep.requirements.length === 0 ? (
                              <div className={`font-readable px-4 py-3 text-[13px] tracking-[0.01em] ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                No bag tokens required for this tier — complete Cosmic missions or Firmament/Crystalline Mean tool quest objectives with the tool equipped.
                              </div>
                            ) : (
                              <div
                                className={`p-4 grid items-start ${
                                  viewMode === 'grid'
                                    ? 'grid-cols-5 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-[repeat(auto-fill,minmax(58px,1fr))] gap-2'
                                    : activeStep.requirements.length === 1
                                    ? 'grid-cols-1 gap-3'
                                    : activeStep.requirements.length === 2
                                    ? 'grid-cols-1 md:grid-cols-2 gap-3'
                                    : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3'
                                }`}
                              >
                                {activeStep.requirements.map((req, rIdx) => {
                                  const ownedInfo = getOwnedInfoForDohDolReq(inventory, req);
                                  const stepPlannerProj: PlannerProject = {
                                    id: `${series.id}-step${activeStep.stepNumber}`,
                                    title: `${series.title} · ${activeStep.title} (${activeStep.ilvl})`,
                                    category: 'Master Crafting',
                                    expansion: series.expansion,
                                    patchVersion: series.patchRange,
                                    npc: activeStep.npc,
                                    location: activeStep.location,
                                    rewardName: `${activeStep.shortTitle} (${activeStep.ilvl})`,
                                    rewardType: 'Weapon',
                                    description: activeStep.description,
                                    requirements: activeStep.requirements,
                                  };
                                  const chainSeriesKey = DOH_DOL_CHAIN_SERIES_MAP[series.id];
                                  const breakdownEntries: RelicBreakdownEntry[] = DOH_DOL_JOBS.map(
                                    (job) => {
                                      const eff = getEffectiveDohDolStep(
                                        series,
                                        job.code,
                                        completionistProgress.dohDolToolSteps,
                                        detectedDohDolBySeries
                                      );
                                      const isDoneForStep = eff.effectiveStep >= activeStep.stepNumber;
                                      const stageName =
                                        getRelicStageDisplayName(
                                          chainSeriesKey,
                                          job.name,
                                          activeStep.stepNumber
                                        ) || `${activeStep.shortTitle} ${job.toolLabel}`;
                                      return {
                                        jobCode: job.code,
                                        jobName: job.name,
                                        weaponName: stageName,
                                        perItemCount: req.needed,
                                        isDoneForStep,
                                      };
                                    }
                                  );

                                  return renderRequirementRow(
                                    req,
                                    stepPlannerProj,
                                    `${series.id}-s${activeStep.stepNumber}`,
                                    req.needed,
                                    {
                                      remainingJobsForStep: jobsNeedingStep.length,
                                      totalJobsInSeries: DOH_DOL_JOBS.length,
                                      breakdownEntries,
                                      breakdownUnit: 'tool',
                                      overrideOwned: ownedInfo,
                                      overrideSlotKey: `dohdol-req-${series.id}-s${activeStep.stepNumber}-r${rIdx}`,
                                      isSingleReqRow: activeStep.requirements.length === 1,
                                    }
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* 11-Job DoH/DoL Tile Grid */}
                        <div className={`p-4 space-y-3 ${isDarkMode ? 'bg-[#070b12]/55' : ''}`}>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex flex-wrap items-center gap-2">
                              <strong className={`uppercase tracking-[0.12em] text-[11px] ${isDarkMode ? 'text-amber-400/90' : 'text-slate-900'}`}>
                                Per-Job Tool Progress ({DOH_DOL_JOBS.length} DoH/DoL Jobs)
                              </strong>
                              <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                · Auto-detected from weapons and tools in your storage
                              </span>
                            </div>
                            <span
                              className={`text-[11px] font-mono tabular-nums px-2.5 py-0.5 rounded-md border ${
                                isDarkMode
                                  ? 'bg-[#070b12] border-amber-500/20 text-slate-300 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]'
                                  : 'bg-slate-50 border-slate-200 text-slate-600'
                              }`}
                            >
                              {completedJobs} Complete · {inProgressJobs} Partial · {DOH_DOL_JOBS.length - completedJobs - inProgressJobs} Not Started
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                            {DOH_DOL_JOBS.map((job) => {
                              const { effectiveStep, detectedStep, detectedTools } = getEffectiveDohDolStep(
                                series,
                                job.code,
                                completionistProgress.dohDolToolSteps,
                                detectedDohDolBySeries
                              );
                              const isJobFinished = effectiveStep >= series.totalSteps;
                              const primaryDetected = detectedTools[0];

                              return (
                                <div
                                  key={job.code}
                                  className={`relative p-4 gap-3 rounded-xl border flex flex-col justify-between transition-all min-w-0 ${
                                    isJobFinished
                                      ? isDarkMode
                                        ? 'bg-gradient-to-b from-emerald-950/35 via-[#0b161b]/95 to-[#0a0f18] border-emerald-400/40 hover:border-amber-400/55 shadow-[inset_0_1px_0_rgba(251,191,36,0.14),0_6px_18px_rgba(0,0,0,0.48)]'
                                        : 'bg-emerald-50/70 border-emerald-300'
                                      : effectiveStep > 0
                                      ? isDarkMode
                                        ? 'bg-gradient-to-b from-[#0e1522] to-[#0a0f18] border-amber-500/30 hover:border-amber-400/55 shadow-[inset_0_1px_0_rgba(251,191,36,0.12),0_6px_18px_rgba(0,0,0,0.48)]'
                                        : 'bg-sky-50/40 border-sky-200'
                                      : isDarkMode
                                      ? 'bg-[#070b12]/90 border-amber-500/20 hover:border-amber-400/45 shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)]'
                                      : 'bg-slate-50/60 border-slate-200'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                        <span
                                          className={`px-1.5 py-0.5 rounded border font-mono text-[10px] font-bold tracking-wider ${
                                            isJobFinished
                                              ? isDarkMode
                                                ? 'bg-[#070b12] border-emerald-400/45 text-emerald-300'
                                                : 'bg-emerald-100 border-emerald-300 text-emerald-800'
                                              : effectiveStep > 0
                                              ? isDarkMode
                                                ? 'bg-[#070b12] border-cyan-400/40 text-cyan-300'
                                                : 'bg-sky-100 border-sky-300 text-sky-800'
                                              : isDarkMode
                                              ? 'bg-[#070b12] border-amber-500/20 text-slate-300'
                                              : 'bg-white border-slate-200 text-slate-800'
                                          }`}
                                        >
                                          {job.code}
                                        </span>
                                        <span className={`font-semibold whitespace-normal break-words ${isDarkMode ? 'text-amber-50' : 'text-slate-900'}`}>
                                          {job.name}
                                        </span>
                                        <span className={`text-[10px] ${isDarkMode ? 'text-slate-500' : 'text-slate-500'}`}>
                                          ({job.role})
                                        </span>
                                        {isJobFinished && (
                                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] uppercase tracking-[0.08em] font-bold bg-gradient-to-r from-emerald-950/80 via-emerald-900/45 to-amber-950/50 border-emerald-400/50 text-emerald-200 shadow-[inset_0_1px_0_rgba(251,191,36,0.2)]">
                                            <Award className="w-2.5 h-2.5 text-amber-300" />
                                            <span>Finalized</span>
                                          </span>
                                        )}
                                      </div>
                                      <div className={`text-[11px] whitespace-normal break-words leading-snug ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                        {primaryDetected ? (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              onSelectItem(primaryDetected.slot.item, primaryDetected.slot)
                                            }
                                            className={`inline-block text-left whitespace-normal break-words max-w-full cursor-pointer px-2 py-1 rounded-md border transition-colors ${
                                              isDarkMode
                                                ? 'bg-[#070b12] border-cyan-400/25 text-cyan-200 hover:border-amber-400/50 hover:text-amber-100'
                                                : 'bg-white border-sky-200 text-sky-700 hover:underline'
                                            }`}
                                          >
                                            Detected: {primaryDetected.slot.item.name} ({primaryDetected.locationLabel})
                                          </button>
                                        ) : (
                                          <span>Primary Tool: {job.toolLabel}</span>
                                        )}
                                      </div>
                                    </div>

                                    <div className="font-mono tabular-nums text-[11px] shrink-0">
                                      <span
                                        className={`px-2 py-0.5 rounded border font-bold ${
                                          isJobFinished
                                            ? isDarkMode
                                              ? 'bg-[#070b12] border-emerald-400/40 text-emerald-300'
                                              : 'text-emerald-600 border-emerald-200 bg-emerald-50'
                                            : effectiveStep > 0
                                            ? isDarkMode
                                              ? 'bg-[#070b12] border-cyan-400/35 text-cyan-300'
                                              : 'text-sky-700 border-sky-200 bg-sky-50'
                                            : isDarkMode
                                            ? 'bg-[#070b12] border-amber-500/20 text-slate-500'
                                            : 'text-slate-400 border-slate-200 bg-white'
                                        }`}
                                      >
                                        {effectiveStep}/{series.totalSteps}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 select-none">
                                    {series.steps.map((s) => {
                                      const isReached = effectiveStep >= s.stepNumber;
                                      const isAutoLocked = detectedStep >= s.stepNumber;
                                      return (
                                        <button
                                          key={s.stepNumber}
                                          type="button"
                                          onClick={() =>
                                            setSelectedStepByDohDol((prev) => ({
                                              ...prev,
                                              [series.id]: s.stepNumber,
                                            }))
                                          }
                                          title={`${job.name} Step ${s.stepNumber}: ${s.shortTitle}${isAutoLocked ? ' (Detected in storage)' : ''} — Click to inspect step`}
                                          className={`flex-1 py-1 rounded text-[10px] font-mono tabular-nums font-bold text-center border transition-all cursor-pointer ${
                                            isJobFinished && isReached
                                              ? isDarkMode
                                                ? 'bg-gradient-to-b from-emerald-400/25 to-amber-500/15 border-emerald-400/55 text-emerald-100 shadow-[0_0_10px_rgba(52,211,153,0.25),inset_0_1px_0_rgba(251,191,36,0.22)] hover:border-amber-300'
                                                : 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
                                              : isReached
                                              ? isDarkMode
                                                ? 'bg-gradient-to-b from-cyan-400/25 to-sky-500/15 border-cyan-400/60 text-cyan-100 shadow-[0_0_10px_rgba(34,211,238,0.28),inset_0_1px_0_rgba(165,243,252,0.25)] hover:border-cyan-300'
                                                : 'bg-sky-600 border-sky-600 text-white hover:bg-sky-700'
                                              : isDarkMode
                                              ? 'bg-[#070b12] border-amber-500/20 text-slate-500 hover:border-amber-400/50 hover:text-amber-200'
                                              : 'bg-white border-slate-200 text-slate-500 hover:border-amber-400'
                                          }`}
                                        >
                                          {s.stepNumber}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
        </section>
      )}

      {/* Empty State */}
      {displayedRelicSeries.length === 0 &&
        filteredPartialWeapons.length === 0 &&
        displayedDohDolSeries.length === 0 && (
          <div
            className={`relative p-12 text-center rounded-2xl border space-y-2 ${
              isDarkMode
                ? 'bg-gradient-to-b from-[#0e1522]/95 via-[#0b111c]/95 to-[#0a0f18]/98 border-amber-500/25 text-slate-400 shadow-[inset_0_1px_0_rgba(251,191,36,0.12),0_10px_28px_rgba(0,0,0,0.55)]'
                : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}
          >
            <AllaganCardTicks isDarkMode={isDarkMode} />
            <Info className="w-8 h-8 mx-auto text-amber-400/75" />
            <h3 className={`font-display font-bold text-base tracking-[0.03em] ${isDarkMode ? 'text-amber-50' : 'text-slate-900'}`}>
              No Trackers Match This Filter
            </h3>
            <p className="text-xs max-w-md mx-auto">
              Try clearing your search filter or adjusting your expansion and relic type filters.
            </p>
          </div>
        )}

      {/* Interactive Tooltip */}
      {hoveredSlotState && (
        <ItemHoverTooltip
          slot={hoveredSlotState.slot}
          anchorRect={hoveredSlotState.rect}
          isDarkMode={isDarkMode}
        />
      )}
    </div>
  );
};

function currentInBagsSafe(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}
