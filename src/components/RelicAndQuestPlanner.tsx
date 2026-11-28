import React, { useState, useMemo, useEffect } from 'react';
import {
  Award,
  CheckCircle2,
  ExternalLink,
  Check,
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
import { InventorySlot, FFXIVItem } from '../types/ffxiv';
import { FFXIV_DATABASE } from '../data/ffxivDatabase';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { ItemHoverTooltip } from './ItemHoverTooltip';
import { useViewDensity } from '../contexts/ViewDensityContext';
import { ViewDensitySwitcher } from './ViewDensitySwitcher';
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
import { formatSlotLocationLabel, getItemLocations, getLocationBadgeStyle } from '../utils/locationHelper';
import { identifyRelicWeapon, RelicWeaponInfo } from '../utils/relicWeaponData';
import { shouldShowItemLevel } from '../utils/itemClassificationHelper';
import {
  checkItemSafeToDiscard,
  detectSeriesJobWeapons,
  getEffectiveJobStep,
  isOneTimePrereqCompleted,
  loadCompletedProjectIds,
  loadRelicSeriesProgress,
  RelicSeriesProgressState,
  saveCompletedProjectIds,
  saveRelicSeriesProgress,
} from '../utils/relicProgressManager';
import {
  CompletionistProgressState,
  detectDohDolRelicTools,
  getEffectiveDohDolStep,
  getOwnedInfoForDohDolReq,
  loadCompletionistProgress,
  saveCompletionistProgress,
} from '../utils/completionistProgressManager';

interface RelicAndQuestPlannerProps {
  inventory: InventorySlot[];
  onSelectItem: (item: FFXIVItem, slot?: InventorySlot | null) => void;
  isDarkMode: boolean;
}

export const RelicAndQuestPlanner: React.FC<RelicAndQuestPlannerProps> = ({
  inventory,
  onSelectItem,
  isDarkMode,
}) => {
  const { viewDensity } = useViewDensity();
  const [selectedExpansion, setSelectedExpansion] = useState<'All' | ExpansionName>('All');
  const [selectedRelicType, setSelectedRelicType] = useState<'All' | 'combat' | 'tools'>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Persisted tracker state
  const [completedIds, setCompletedIds] = useState<string[]>(() => loadCompletedProjectIds());
  const [relicProgress, setRelicProgress] = useState<RelicSeriesProgressState>(() =>
    loadRelicSeriesProgress()
  );
  const [completionistProgress, setCompletionistProgress] = useState<CompletionistProgressState>(() =>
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
  const [expandedReqKeys, setExpandedReqKeys] = useState<Record<string, boolean>>({});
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

  const handleSetJobStep = (series: RelicSeriesDefinition, jobCode: string, targetStep: number) => {
    setRelicProgress((prev) => {
      const currentManual = prev.jobSteps[series.id]?.[jobCode] || 0;
      const nextStep = currentManual === targetStep ? Math.max(0, targetStep - 1) : targetStep;
      const nextSeriesMap = {
        ...(prev.jobSteps[series.id] || {}),
        [jobCode]: nextStep,
      };
      const next: RelicSeriesProgressState = {
        ...prev,
        jobSteps: {
          ...prev.jobSteps,
          [series.id]: nextSeriesMap,
        },
      };
      saveRelicSeriesProgress(next);
      return next;
    });
  };

  const handleToggleOneTimePrereq = (prereqId: string, legacyProjectId: string) => {
    setRelicProgress((prev) => {
      const exists = prev.completedOneTimePrereqs.includes(prereqId);
      const nextPrereqs = exists
        ? prev.completedOneTimePrereqs.filter((id) => id !== prereqId)
        : [...prev.completedOneTimePrereqs, prereqId];
      const next: RelicSeriesProgressState = {
        ...prev,
        completedOneTimePrereqs: nextPrereqs,
      };
      saveRelicSeriesProgress(next);
      return next;
    });

    // Keep legacy completedIds synced for one-time prereq items
    setCompletedIds((prev) => {
      const hasLegacy = prev.includes(legacyProjectId);
      const alreadyDone = relicProgress.completedOneTimePrereqs.includes(prereqId);
      let next = prev;
      if (alreadyDone && hasLegacy) {
        next = prev.filter((id) => id !== legacyProjectId);
      } else if (!alreadyDone && !hasLegacy) {
        next = [...prev, legacyProjectId];
      }
      if (next !== prev) saveCompletedProjectIds(next);
      return next;
    });
  };

  const handleSetDohDolJobStep = (
    series: DohDolRelicSeriesDefinition,
    jobCode: string,
    targetStep: number
  ) => {
    setCompletionistProgress((prev) => {
      const currentManual = prev.dohDolToolSteps[series.id]?.[jobCode] || 0;
      const nextStep = currentManual === targetStep ? Math.max(0, targetStep - 1) : targetStep;
      const next: CompletionistProgressState = {
        ...prev,
        dohDolToolSteps: {
          ...prev.dohDolToolSteps,
          [series.id]: {
            ...(prev.dohDolToolSteps[series.id] || {}),
            [jobCode]: nextStep,
          },
        },
      };
      saveCompletionistProgress(next);
      return next;
    });
  };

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

  const detectedPartialToolsCount = useMemo(() => {
    let count = 0;
    for (const series of DOH_DOL_RELIC_SERIES) {
      const byJob = detectedDohDolBySeries[series.id];
      if (!byJob) continue;
      Object.values(byJob).forEach((tools) => {
        tools.forEach((t) => {
          if (
            t.step > 0 &&
            t.step < series.totalSteps &&
            t.slot.location !== 'glamour_dresser' &&
            t.slot.location !== 'armoire'
          ) {
            count++;
          }
        });
      });
    }
    return count;
  }, [detectedDohDolBySeries]);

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
      (s) => s.itemId === req.itemId || s.item?.name?.trim().toLowerCase() === nameKey
    );
    const dbItem = FFXIV_DATABASE.find(
      (i) => i.id === req.itemId || i.name.trim().toLowerCase() === nameKey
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
          detectedBySeries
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
    remainingJobsForStep?: number,
    totalJobsInSeries?: number
  ) => {
    const currentInBags = getOwnedCountForReq(req);
    const locations = getItemLocations(inventory, req.itemId, req.name);
    const inspectable = buildInspectableRequirement(req, hostProject, currentInBags);
    const reqKey = `${keyPrefix}-${req.itemId}`;
    const isExpanded = !!expandedReqKeys[reqKey];
    const readyNow = perWeaponCount > 0 ? Math.floor(currentInBags / perWeaponCount) : 0;
    const remainingNeeded =
      remainingJobsForStep !== undefined ? remainingJobsForStep * perWeaponCount : req.needed;
    const isCovered = currentInBags >= remainingNeeded;
    const shortfall = Math.max(0, remainingNeeded - currentInBags);
    const surplus = Math.max(0, currentInBags - remainingNeeded);
    const allJobsFinishedStep = remainingJobsForStep === 0;

    if (viewDensity === 'grid') {
      return (
        <button
          key={req.itemId}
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
            allJobsFinishedStep || isCovered
              ? isDarkMode
                ? 'bg-emerald-950/20 border-emerald-500/45 hover:border-emerald-400'
                : 'bg-emerald-50/80 border-emerald-300 hover:border-emerald-400'
              : currentInBags > 0
              ? isDarkMode
                ? 'bg-purple-950/25 border-purple-500/45 hover:border-purple-400'
                : 'bg-purple-50/60 border-purple-300 hover:border-purple-400'
              : isDarkMode
              ? 'bg-[#07090E] border-slate-800/90 hover:border-purple-400/60'
              : 'bg-slate-50 border-slate-200 hover:border-purple-400'
          }`}
        >
          <FFXIVItemIcon
            icon={inspectable.item.icon}
            name={req.name}
            itemId={inspectable.item.id}
            category={inspectable.item.category}
            sizeClassName="w-full h-full"
          />
          <span
            className={`absolute top-0.5 left-0.5 px-1 rounded text-[8.5px] font-mono font-bold leading-tight pointer-events-none ${
              isCovered || allJobsFinishedStep
                ? 'bg-emerald-950/90 text-emerald-200 border border-emerald-500/50'
                : currentInBags > 0
                ? 'bg-amber-950/90 text-amber-200 border border-amber-500/50'
                : 'bg-black/80 text-slate-300'
            }`}
          >
            {currentInBags}/{remainingNeeded}
          </span>
          <span
            className={`absolute bottom-0.5 right-0.5 w-2 h-2 rounded-full border border-black/60 pointer-events-none ${
              allJobsFinishedStep || isCovered
                ? 'bg-emerald-400'
                : currentInBags > 0
                ? 'bg-purple-400'
                : 'bg-slate-600'
            }`}
          />
        </button>
      );
    }

    if (viewDensity === 'compact') {
      return (
        <div
          key={req.itemId}
          className={`rounded-lg border transition-colors ${
            allJobsFinishedStep || isCovered
              ? isDarkMode
                ? 'bg-emerald-950/15 border-emerald-500/35 hover:border-emerald-400/50'
                : 'bg-emerald-50/40 border-emerald-200 hover:border-emerald-300'
              : currentInBags > 0
              ? isDarkMode
                ? 'bg-[#0C111E] border-purple-500/35 hover:border-purple-400/50'
                : 'bg-purple-50/30 border-purple-200 hover:border-purple-300'
              : isDarkMode
              ? 'bg-[#07090E] border-slate-800/90 hover:border-slate-700'
              : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="min-h-[34px] py-1.5 px-2.5 flex items-center justify-between gap-2">
            <button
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
              className="flex items-center gap-2 min-w-0 flex-1 text-left group cursor-pointer"
            >
              <FFXIVItemIcon
                icon={inspectable.item.icon}
                name={req.name}
                itemId={inspectable.item.id}
                category={inspectable.item.category}
                sizeClassName="w-6 h-6 shrink-0"
              />
              <span
                className={`font-semibold text-xs truncate min-w-0 transition-colors ${
                  isDarkMode
                    ? 'text-slate-100 group-hover:text-purple-300'
                    : 'text-slate-900 group-hover:text-purple-700'
                }`}
                title={req.name}
              >
                {req.name}
              </span>
              {remainingJobsForStep !== undefined && (
                <span
                  className={`hidden sm:inline-block text-[10px] font-mono px-1 rounded border whitespace-nowrap shrink-0 ${
                    isDarkMode
                      ? 'bg-slate-900/90 text-slate-300 border-slate-700/80'
                      : 'bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  {perWeaponCount}/job
                </span>
              )}
              <span
                className={`hidden lg:inline-block flex-1 min-w-0 text-[11px] truncate ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
                title={req.purpose}
              >
                {req.purpose}
              </span>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              {locations[0] && (
                <span
                  className={`hidden sm:inline-block px-1.5 py-0.2 rounded text-[10px] font-medium border whitespace-nowrap ${getLocationBadgeStyle(
                    locations[0].location,
                    locations[0].isRetainer,
                    isDarkMode
                  )}`}
                >
                  {locations[0].label}
                  {locations.length > 1 ? ` +${locations.length - 1}` : ''}
                </span>
              )}
              <span
                className={`text-xs font-mono font-bold tabular-nums whitespace-nowrap ${
                  isCovered
                    ? isDarkMode
                      ? 'text-emerald-400'
                      : 'text-emerald-700'
                    : currentInBags > 0
                    ? isDarkMode
                      ? 'text-amber-300'
                      : 'text-amber-700'
                    : isDarkMode
                    ? 'text-slate-300'
                    : 'text-slate-800'
                }`}
              >
                {currentInBags} / {remainingNeeded} {isCovered ? 'Ready' : currentInBags > 0 ? 'Owned' : 'Needed'}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleReqExpanded(reqKey);
                }}
                className={`p-1 rounded border transition-colors cursor-pointer ${
                  isExpanded
                    ? isDarkMode
                      ? 'bg-purple-600/25 border-purple-400 text-purple-200'
                      : 'bg-purple-100 border-purple-400 text-purple-900'
                    : isDarkMode
                    ? 'bg-slate-900 border-slate-700 text-slate-400 hover:border-purple-400/60 hover:text-purple-200'
                    : 'bg-white border-slate-300 text-slate-600 hover:border-purple-400'
                }`}
                title="What is this & how to obtain"
              >
                <HelpCircle className="w-3 h-3" />
              </button>
            </div>
          </div>

          {isExpanded && (
            <div
              className={`px-2.5 py-2 border-t text-[11px] space-y-1.5 ${
                isDarkMode ? 'border-slate-800 text-slate-300' : 'border-slate-200 text-slate-700'
              }`}
            >
              {req.description && (
                <p className={isDarkMode ? 'text-slate-200' : 'text-slate-800'}>{req.description}</p>
              )}
              {req.usedFor && (
                <div>
                  <strong className={isDarkMode ? 'text-purple-300' : 'text-purple-700'}>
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
    }

    return (
      <div
        key={req.itemId}
        className={`p-3 rounded-lg border h-auto flex flex-col gap-2 transition-colors ${
          allJobsFinishedStep || isCovered
            ? isDarkMode
              ? 'bg-emerald-950/15 border-emerald-500/35 hover:border-emerald-400/50'
              : 'bg-emerald-50/40 border-emerald-200 hover:border-emerald-300'
            : currentInBags > 0
            ? isDarkMode
              ? 'bg-[#0C111E] border-purple-500/35 hover:border-purple-400/50'
              : 'bg-purple-50/30 border-purple-200 hover:border-purple-300'
            : isDarkMode
            ? 'bg-[#07090E] border-slate-800/90 hover:border-slate-700'
            : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
        }`}
      >
        {/* Top Row: Item Icon + Name tightly paired with X / Y needed */}
        <div className="flex items-start justify-between gap-2.5">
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
            className="flex items-start gap-2.5 cursor-pointer min-w-0 flex-1 group"
            title={`Click to inspect ${req.name}`}
          >
            <div className="flex flex-col items-center gap-0.5 shrink-0">
              <FFXIVItemIcon
                icon={inspectable.item.icon}
                name={req.name}
                itemId={inspectable.item.id}
                category={inspectable.item.category}
                sizeClassName="w-9 h-9"
              />
              {shouldShowItemLevel(inspectable.item.itemLevel, inspectable.item.category, req.name) && (
                <span
                  className={`text-[9px] font-mono font-bold px-1 rounded border whitespace-nowrap ${
                    isDarkMode
                      ? 'bg-indigo-950/70 text-indigo-300 border-indigo-500/40'
                      : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                  }`}
                >
                  ilvl {inspectable.item.itemLevel}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`font-semibold text-xs leading-snug transition-colors ${
                    isDarkMode
                      ? 'text-slate-100 group-hover:text-purple-300'
                      : 'text-slate-900 group-hover:text-purple-700'
                  }`}
                >
                  {req.name}
                </span>
                {remainingJobsForStep !== undefined && (
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.2 rounded border whitespace-nowrap shrink-0 ${
                      isDarkMode
                        ? 'bg-slate-900/90 text-slate-300 border-slate-700/80'
                        : 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {perWeaponCount}/job
                  </span>
                )}
                <ExternalLink className="w-3 h-3 text-purple-400/70 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
              </div>
              <p className={`font-readable text-[11px] leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                {req.purpose}
              </p>
            </div>
          </div>

          <div className="text-right font-mono tabular-nums shrink-0">
            <div className="text-xs font-bold whitespace-nowrap">
              <span
                className={
                  isCovered
                    ? isDarkMode
                      ? 'text-emerald-400'
                      : 'text-emerald-700'
                    : currentInBags > 0
                    ? isDarkMode
                      ? 'text-amber-300'
                      : 'text-amber-700'
                    : isDarkMode
                    ? 'text-slate-300'
                    : 'text-slate-800'
                }
              >
                {currentInBags} / {remainingNeeded} {isCovered ? 'Ready' : currentInBags > 0 ? 'Owned' : 'Needed'}
              </span>
            </div>
            {remainingJobsForStep !== undefined ? (
              <div className={`text-[10px] whitespace-nowrap ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                {allJobsFinishedStep ? (
                  <span className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>
                    {totalJobsInSeries
                      ? `All ${totalJobsInSeries} done`
                      : 'All jobs done'}
                  </span>
                ) : isCovered ? (
                  <span className={isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}>
                    {surplus > 0 ? `Covered · ${surplus} extra` : 'Covered'}
                  </span>
                ) : (
                  <span>
                    {shortfall} more ({readyNow} ready)
                  </span>
                )}
              </div>
            ) : (
              <div className={`text-[10px] whitespace-nowrap ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                {isCovered
                  ? surplus > 0
                    ? `Ready · ${surplus} extra`
                    : 'Ready'
                  : `${shortfall} more needed`}
              </div>
            )}
          </div>
        </div>

        {/* Remaining Jobs Formula Line (for multi-job steps) */}
        {remainingJobsForStep !== undefined && (
          <div className={`text-[10px] font-mono tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
            {allJobsFinishedStep ? (
              <span className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>
                {totalJobsInSeries
                  ? `All ${totalJobsInSeries} jobs complete · Safe to discard leftovers`
                  : 'All jobs complete · Safe to discard leftovers'}
              </span>
            ) : (
              <span>
                {remainingJobsForStep} remaining {remainingJobsForStep === 1 ? 'job' : 'jobs'} × {perWeaponCount} each
              </span>
            )}
          </div>
        )}

        {/* Footer: Storage Locations + What Is This Toggle */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t ${
            isDarkMode ? 'border-slate-800/70' : 'border-slate-200/80'
          }`}
        >
          <div
            className={`flex flex-wrap items-center gap-1 text-[10px] min-w-0 ${
              isDarkMode ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            <span>Stored:</span>
            {locations.length === 0 ? (
              <span className="italic opacity-70">0 in bags</span>
            ) : (
              locations.map((loc, idx) => (
                <span
                  key={idx}
                  className={`px-1.5 py-0.5 rounded font-medium border ${getLocationBadgeStyle(
                    loc.location,
                    loc.isRetainer,
                    isDarkMode
                  )}`}
                >
                  {loc.label}: <strong className="font-mono tabular-nums">{loc.quantity}x</strong>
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
            className={`px-2 py-1 rounded-md text-[10px] font-medium border flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isExpanded
                ? isDarkMode
                  ? 'bg-purple-600/25 border-purple-400 text-purple-200'
                  : 'bg-purple-100 border-purple-400 text-purple-900'
                : isDarkMode
                ? 'bg-slate-900 border-slate-700 text-slate-300 hover:border-purple-400/60 hover:text-purple-200'
                : 'bg-white border-slate-300 text-slate-700 hover:border-purple-400'
            }`}
            title="Learn what this item is and where to obtain it"
          >
            <HelpCircle className="w-3 h-3" />
            <span>What is this?</span>
            {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>

        {/* Expandable Info Drawer */}
        {isExpanded && (
          <div
            className={`pt-2 border-t text-[11px] space-y-1.5 ${
              isDarkMode ? 'border-slate-800 text-slate-300' : 'border-slate-200 text-slate-700'
            }`}
          >
            {req.description && (
              <p className={isDarkMode ? 'text-slate-200' : 'text-slate-800'}>{req.description}</p>
            )}
            {req.usedFor && (
              <div>
                <strong className={isDarkMode ? 'text-purple-300' : 'text-purple-700'}>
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

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Control Bar */}
      <div
        className={`p-6 rounded-2xl border shadow-sm transition-colors ${
          isDarkMode
            ? 'bg-gradient-to-r from-[#0C111F] via-[#151228] to-[#1A1230] border-purple-900/50'
            : 'bg-gradient-to-r from-slate-50 via-purple-50/40 to-white border-slate-200'
        }`}
      >
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0 flex-1">
            <div className={`text-xs font-medium flex flex-wrap items-center gap-x-2 gap-y-0.5 ${isDarkMode ? 'text-purple-300' : 'text-purple-700'}`}>
              <span>Expansion Relic Matrix</span>
              <span aria-hidden="true">·</span>
              <span>Combat Weapons &amp; DoH/DoL Tools</span>
            </div>
            <h1
              className={`font-display text-xl font-bold tracking-[0.02em] ${
                isDarkMode ? 'text-white' : 'text-slate-900'
              }`}
            >
              Relic Weapon &amp; Tool Planner
            </h1>
            <p className={`text-xs max-w-2xl ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              Tracks every job&apos;s combat relic weapon and crafter/gatherer relic tool progression sorted by expansion. Repeatable materials remain protected as valuable until every job in that series completes the step.
            </p>
          </div>

          {/* Unboxed Tabular KPI Summary */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 min-w-0 font-mono tabular-nums">
            <div>
              <div className={`text-[11px] font-sans ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Combat Relics
              </div>
              <div className={`text-base font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                {totalRelicJobsSummary.done} / {totalRelicJobsSummary.total} Jobs
              </div>
            </div>
            <div className={`h-8 w-px ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
            <div>
              <div className={`text-[11px] font-sans ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Relic Tools
              </div>
              <div className={`text-base font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                {dohDolSummary.done} / {dohDolSummary.max} Tools
              </div>
            </div>
            <div className={`h-8 w-px ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
            <div>
              <div className={`text-[11px] font-sans ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                In Progress
              </div>
              <div className={`text-base font-bold ${isDarkMode ? 'text-purple-300' : 'text-purple-700'}`}>
                {inProgressRelicsCount} {inProgressRelicsCount === 1 ? 'Relic' : 'Relics'}
              </div>
            </div>
          </div>
        </div>

        {/* Expansion Filter, Relic Type & Search */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2.5 mt-5 pt-4 border-t ${
            isDarkMode ? 'border-slate-800/80' : 'border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <select
              aria-label="Filter by Expansion"
              value={selectedExpansion}
              onChange={(e) => setSelectedExpansion(e.target.value as 'All' | ExpansionName)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer focus:outline-none transition-colors max-w-full min-w-0 ${
                isDarkMode
                  ? 'bg-[#070A12] border-slate-800 text-slate-200 focus:border-purple-400/70'
                  : 'bg-white border-slate-300 text-slate-800 focus:border-purple-500'
              }`}
            >
              <option value="All">All Expansions</option>
              {EXPANSION_ORDER.map((exp) => (
                <option key={exp} value={exp}>
                  {exp}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by Relic Type"
              value={selectedRelicType}
              onChange={(e) => setSelectedRelicType(e.target.value as 'All' | 'combat' | 'tools')}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer focus:outline-none transition-colors max-w-full min-w-0 ${
                isDarkMode
                  ? 'bg-[#070A12] border-slate-800 text-slate-200 focus:border-purple-400/70'
                  : 'bg-white border-slate-300 text-slate-800 focus:border-purple-500'
              }`}
            >
              <option value="All">All Relic Types</option>
              <option value="combat">Combat Weapons</option>
              <option value="tools">Crafter &amp; Gatherer Tools</option>
            </select>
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
                    ? 'bg-[#070A12] border-slate-800 text-slate-100 placeholder-slate-500 focus:border-purple-400/70'
                    : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:border-purple-500'
                }`}
              />
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-200"
                >
                  ✕
                </button>
              )}
            </div>
            <ViewDensitySwitcher isDarkMode={isDarkMode} accent="purple" />
          </div>
        </div>
      </div>

      {/* Truly Safe-to-Discard Leftover Inventory Cleanup Banner */}
      {filteredLeftoverItems.length > 0 && (
        <div
          className={`p-4 rounded-xl border flex flex-col gap-3 ${
            isDarkMode
              ? 'bg-emerald-950/25 border-emerald-500/40'
              : 'bg-emerald-50 border-emerald-200 text-emerald-950'
          }`}
        >
          <div className="flex items-start gap-3">
            <PackageCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-1 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <strong className={isDarkMode ? 'text-emerald-300' : 'text-emerald-900'}>
                  Leftover Inventory Cleanup (Verified Safe to Discard)
                </strong>
                {selectedExpansion !== 'All' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold ${isDarkMode ? 'text-emerald-200' : 'text-emerald-800'}`}>
                      {selectedExpansion}
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className={isDarkMode ? 'text-slate-400' : 'text-emerald-800'}>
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
                      className={`px-3 py-1.5 rounded-lg border flex items-center gap-2 text-xs transition-colors ${
                        isDarkMode
                          ? 'bg-[#07090E] border-emerald-500/40 hover:border-emerald-400 text-emerald-200'
                          : 'bg-white border-emerald-300 hover:border-emerald-500 text-emerald-900'
                      }`}
                      title={reason}
                    >
                      <FFXIVItemIcon
                        icon={inspectable.item.icon}
                        name={req.name}
                        itemId={inspectable.item.id}
                        category={inspectable.item.category}
                        sizeClassName="w-5 h-5"
                      />
                      <span className="font-semibold">{req.name}</span>
                      <span className="font-mono tabular-nums text-amber-400 font-bold">
                        {currentCount}x
                      </span>
                      <span className="text-[11px] opacity-75">
                        · {locations.map((l) => l.label).join(', ')}
                      </span>
                      {selectedExpansion === 'All' && (
                        <span className="text-[11px] opacity-75">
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
          className={`p-4 rounded-xl border space-y-3 ${
            isDarkMode
              ? 'bg-[#0B101B] border-purple-500/35'
              : 'bg-purple-50/50 border-purple-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <Award className="w-4 h-4 text-purple-400 shrink-0" />
              <strong className={isDarkMode ? 'text-purple-200' : 'text-purple-950'}>
                Partial Complete Relic Weapons Detected in Your Storage
              </strong>
              <span aria-hidden="true">·</span>
              <span className={`font-mono tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                {filteredPartialWeapons.length} In-Progress
              </span>
            </div>
            <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              Click any weapon to inspect item details
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {filteredPartialWeapons.map(({ slot, info, locationLabel }) => (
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
                className={`p-3 rounded-lg border cursor-pointer transition-colors flex items-start gap-3 min-w-0 ${
                  isDarkMode
                    ? 'bg-[#07090E] border-slate-800 hover:border-purple-400/60'
                    : 'bg-white border-slate-200 hover:border-purple-400'
                }`}
              >
                <div className="flex flex-col items-center gap-1 shrink-0">
                  <FFXIVItemIcon
                    icon={slot.item.icon}
                    name={slot.item.name}
                    itemId={slot.itemId}
                    category={slot.item.category}
                    sizeClassName="w-10 h-10"
                  />
                  {shouldShowItemLevel(slot.item.itemLevel, slot.item.category, slot.item.name) && (
                    <span
                      className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border whitespace-nowrap ${
                        isDarkMode
                          ? 'bg-indigo-950/70 text-indigo-300 border-indigo-500/40'
                          : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                      }`}
                    >
                      ilvl {slot.item.itemLevel}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                    <span className={`font-mono tabular-nums font-semibold ${isDarkMode ? 'text-purple-300' : 'text-purple-700'}`}>
                      {info.badgeLabel} · {info.baseJob}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-medium break-words ${getLocationBadgeStyle(
                        slot.location,
                        Boolean(slot.retainerName),
                        isDarkMode
                      )}`}
                    >
                      {locationLabel}
                    </span>
                  </div>
                  <div className={`text-xs font-bold break-words ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                    {slot.item.name}
                  </div>
                  <div className={`text-[11px] break-words ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    Next: {info.nextStepName}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* COMBAT RELIC SERIES START-TO-FINISH TRACKERS (SORTED BY EXPANSION) */}
      {displayedRelicSeries.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className={`text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5 ${isDarkMode ? 'text-purple-300' : 'text-purple-700'}`}>
                <Swords className="w-3.5 h-3.5" />
                <span>Combat Jobs · Step-by-Step Weapon Progression</span>
              </div>
              <h2 className={`font-display text-base font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                Combat Relic Series Trackers
              </h2>
            </div>
            <span className={`text-xs font-mono tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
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
                className={`rounded-2xl border overflow-hidden transition-colors ${
                  stats.isFullyCompletedSeries
                    ? isDarkMode
                      ? 'bg-[#0A1112] border-emerald-500/40 hover:border-emerald-400/60'
                      : 'bg-emerald-50/30 border-emerald-300 hover:border-emerald-400'
                    : isDarkMode
                    ? 'bg-[#0A0E1A] border-slate-800 hover:border-purple-500/40'
                    : 'bg-white border-slate-200 hover:border-purple-300'
                }`}
              >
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
                  className={`w-full text-left p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer transition-colors ${
                    isDarkMode ? 'hover:bg-slate-900/50' : 'hover:bg-slate-50/80'
                  } ${
                    !isCollapsed
                      ? isDarkMode
                        ? 'border-b border-slate-800/90'
                        : 'border-b border-slate-200'
                      : ''
                  }`}
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div
                      className={`font-readable flex flex-wrap items-center gap-2 text-[13px] tracking-[0.01em] ${
                        isDarkMode ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      <span className={`font-sans text-xs tracking-normal font-semibold ${isDarkMode ? 'text-purple-300' : 'text-purple-700'}`}>
                        {series.expansion}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Patch {series.patchRange}</span>
                      <span aria-hidden="true">·</span>
                      <span>{series.ilvlRange}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        {series.primaryNpc} ({series.hubLocation})
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h2
                        className={`font-display text-lg font-bold tracking-[0.02em] ${
                          isDarkMode ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {series.title}
                      </h2>
                      <span className={`font-readable text-[13px] tracking-[0.01em] break-words ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                        {series.subtitle}
                      </span>
                    </div>
                  </div>

                  {/* Series Overall Progress & Minimalist Chevron Indicator */}
                  <div className="flex items-center justify-between lg:justify-end gap-3.5 w-full lg:w-auto shrink-0">
                    <div className="w-full sm:w-[300px] sm:shrink-0 text-right font-mono tabular-nums space-y-1">
                      <div className="text-[11px] font-bold flex flex-wrap justify-end items-center gap-x-1.5 tabular-nums">
                        <span className={stats.isFullyCompletedSeries ? 'text-emerald-400' : isDarkMode ? 'text-slate-100' : 'text-slate-900'}>
                          <span className="tabular-nums">{stats.completedJobs} / {stats.totalJobs}</span> Jobs Finalized
                        </span>
                        <span className={`font-normal ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                          ·
                        </span>
                        <span className={`font-normal tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          {overallPercent}% Step Progress
                        </span>
                      </div>
                      <div
                        className={`w-full h-2 rounded-full overflow-hidden ${
                          isDarkMode ? 'bg-slate-900' : 'bg-slate-200'
                        }`}
                      >
                        <div
                          className={`h-full transition-all duration-200 ${
                            stats.isFullyCompletedSeries
                              ? 'bg-emerald-500'
                              : 'bg-gradient-to-r from-purple-500 to-fuchsia-400'
                          }`}
                          style={{ width: `${overallPercent}%` }}
                        />
                      </div>
                    </div>

                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                        !isCollapsed
                          ? isDarkMode
                            ? 'rotate-180 text-purple-300'
                            : 'rotate-180 text-purple-600'
                          : isDarkMode
                            ? 'text-slate-400'
                            : 'text-slate-500'
                      }`}
                    />
                  </div>
                </button>

                {!isCollapsed && (
                  <div className="divide-y divide-slate-800/70">
                    {/* Start-to-Finish Step Pipeline Selector */}
                    <div
                      className={`p-4 space-y-3 ${
                        isDarkMode ? 'bg-[#070A12]' : 'bg-slate-50/70'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className={`font-semibold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                          Start-to-Finish Progression Steps (Click a step to inspect required materials across remaining jobs)
                        </span>
                        <span className={`font-mono tabular-nums text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                          {series.totalSteps} Total Steps
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5">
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
                              className={`p-2 rounded-lg border text-left transition-colors flex flex-col justify-between gap-1 ${
                                isSelected
                                  ? isDarkMode
                                    ? 'bg-purple-600/25 border-purple-400 text-white'
                                    : 'bg-purple-100 border-purple-500 text-purple-950'
                                  : allDoneForStep
                                  ? isDarkMode
                                    ? 'bg-emerald-950/30 border-emerald-600/40 text-emerald-200 hover:border-emerald-400'
                                    : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                  : isDarkMode
                                  ? 'bg-[#0C111E] border-slate-800 text-slate-300 hover:border-purple-500/50'
                                  : 'bg-white border-slate-200 text-slate-800 hover:border-purple-400'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1 text-[10px] font-mono tabular-nums">
                                <span className="font-bold">Step {step.stepNumber}</span>
                                <span className={allDoneForStep ? 'text-emerald-400' : isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                                  {completedStepJobs}/{series.jobs.length}
                                </span>
                              </div>
                              <div className="text-[11px] font-semibold leading-tight break-words">{step.shortTitle}</div>
                              <div className="flex items-center justify-between gap-1 text-[10px]">
                                <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                                  {step.ilvl}
                                </span>
                                {hasWeaponAtStep ? (
                                  <span
                                    className={`font-semibold truncate ${
                                      isDarkMode ? 'text-cyan-300' : 'text-cyan-700'
                                    }`}
                                    title="You own a relic weapon at this step"
                                  >
                                    Weapon Owned
                                  </span>
                                ) : allMatsReady ? (
                                  <span
                                    className={`font-semibold truncate ${
                                      isDarkMode ? 'text-emerald-300' : 'text-emerald-700'
                                    }`}
                                    title="All step materials ready for at least 1 job"
                                  >
                                    Materials Ready
                                  </span>
                                ) : someMatsOwned ? (
                                  <span
                                    className={`truncate ${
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

                      {/* Selected Step Material Breakdown */}
                      <div
                        className={`rounded-xl border overflow-hidden ${
                          isDarkMode ? 'bg-[#0A0E1A] border-slate-800' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div
                          className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
                            isDarkMode ? 'border-slate-800 bg-slate-900/40' : 'border-slate-200 bg-slate-50'
                          }`}
                        >
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className={`text-xs font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                                {activeStep.title} ({activeStep.ilvl})
                              </h3>
                              <span className={`text-[11px] font-mono tabular-nums ${
                                jobsNeedingActiveStep.length === 0
                                  ? 'text-emerald-400'
                                  : isDarkMode
                                  ? 'text-purple-300'
                                  : 'text-purple-700'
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

                          <div className={`font-readable text-[13px] tracking-[0.01em] flex items-center gap-1.5 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                            <MapPin className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                            <span>{activeStep.npc} · {activeStep.location}</span>
                          </div>
                        </div>

                        {activeStep.requirements.length === 0 ? (
                          <div className={`font-readable px-4 py-3 text-[13px] tracking-[0.01em] ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                            No bag materials required for this step — complete quest objectives / light farming / trial clears with the weapon equipped.
                          </div>
                        ) : (
                          <div
                            className={`p-3 grid items-start ${
                              viewDensity === 'grid'
                                ? 'grid-cols-5 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-[repeat(auto-fill,minmax(58px,1fr))] gap-1.5'
                                : viewDensity === 'compact'
                                ? 'grid-cols-1 gap-1.5'
                                : activeStep.requirements.length === 1
                                ? 'grid-cols-1 gap-2.5'
                                : activeStep.requirements.length === 2
                                ? 'grid-cols-1 md:grid-cols-2 gap-2.5'
                                : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5'
                            }`}
                          >
                            {activeStep.requirements.map((req) =>
                              renderRequirementRow(
                                req,
                                stepPlannerProj,
                                `${series.id}-step${activeStep.stepNumber}`,
                                req.needed,
                                jobsNeedingActiveStep.length,
                                series.jobs.length
                              )
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* One-Time Character Unlocks (if any in this series) */}
                    {series.oneTimePrereqs.length > 0 && (
                      <div
                        className={`p-4 space-y-2.5 ${
                          isDarkMode ? 'bg-[#080B14]' : 'bg-slate-50/40'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-xs">
                          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                          <strong className={isDarkMode ? 'text-slate-200' : 'text-slate-800'}>
                            One-Time Account/Character Unlocks
                          </strong>
                          <span className={`font-readable text-[13px] tracking-[0.01em] ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                            · Only required once per character (marking done lets you safely discard leftover unlock items)
                          </span>
                        </div>

                        <div className="space-y-2">
                          {series.oneTimePrereqs.map((prereq) => {
                            const isDone = isOneTimePrereqCompleted(
                              series,
                              prereq.id,
                              prereq.projectId,
                              prereq.unlocksStep,
                              relicProgress,
                              completedIds,
                              detectedBySeries
                            );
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
                                className={`rounded-lg border p-3 space-y-2 ${
                                  isDone
                                    ? isDarkMode
                                      ? 'bg-emerald-950/20 border-emerald-500/35'
                                      : 'bg-emerald-50 border-emerald-200'
                                    : isDarkMode
                                    ? 'bg-[#0C111E] border-slate-800'
                                    : 'bg-white border-slate-200'
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <div className={`text-xs font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                                      {prereq.title}
                                    </div>
                                    <p className={`font-readable text-[13px] tracking-[0.01em] ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                      {prereq.description}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleOneTimePrereq(prereq.id, prereq.projectId)
                                    }
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                                      isDone
                                        ? isDarkMode
                                          ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                                          : 'bg-emerald-600 text-white border-emerald-600'
                                        : isDarkMode
                                        ? 'bg-slate-900 border-slate-700 text-slate-200 hover:border-purple-400'
                                        : 'bg-white border-slate-300 text-slate-800 hover:border-purple-500'
                                    }`}
                                  >
                                    {isDone ? (
                                      <>
                                        <Check className="w-3.5 h-3.5" />
                                        <span>One-Time Unlock Done</span>
                                      </>
                                    ) : (
                                      <>
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>Mark One-Time Unlock Done</span>
                                      </>
                                    )}
                                  </button>
                                </div>

                                {!isDone && (
                                  <div
                                    className={`grid items-start pt-1 ${
                                      viewDensity === 'grid'
                                        ? 'grid-cols-5 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-[repeat(auto-fill,minmax(58px,1fr))] gap-1.5'
                                        : viewDensity === 'compact'
                                        ? 'grid-cols-1 gap-1.5'
                                        : prereq.requirements.length === 1
                                        ? 'grid-cols-1 gap-2.5'
                                        : prereq.requirements.length === 2
                                        ? 'grid-cols-1 md:grid-cols-2 gap-2.5'
                                        : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5'
                                    }`}
                                  >
                                    {prereq.requirements.map((req) =>
                                      renderRequirementRow(
                                        req,
                                        prereqProject,
                                        `${series.id}-${prereq.id}`,
                                        req.needed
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
                    <div className="p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <strong className={isDarkMode ? 'text-slate-100' : 'text-slate-900'}>
                            Per-Job Relic Progress ({series.jobs.length} Jobs)
                          </strong>
                          <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                            · Click step numbers 1–{series.totalSteps} for each job, or auto-detected from your storage
                          </span>
                        </div>
                        <span className={`text-[11px] font-mono tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                          {stats.completedJobs} Complete · {stats.inProgressJobs} Partial · {series.jobs.length - stats.completedJobs - stats.inProgressJobs} Not Started
                        </span>
                      </div>

                      <div
                        className={
                          viewDensity === 'compact'
                            ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-1.5'
                            : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2'
                        }
                      >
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
                              className={`${
                                viewDensity === 'compact' ? 'p-2 gap-1.5' : 'p-2.5 gap-2'
                              } rounded-lg border flex flex-col justify-between transition-colors ${
                                isJobFinished
                                  ? isDarkMode
                                    ? 'bg-emerald-950/20 border-emerald-500/40'
                                    : 'bg-emerald-50/70 border-emerald-300'
                                  : effectiveStep > 0
                                  ? isDarkMode
                                    ? 'bg-[#0C111E] border-purple-500/40'
                                    : 'bg-purple-50/40 border-purple-200'
                                  : isDarkMode
                                  ? 'bg-[#07090E] border-slate-800/90'
                                  : 'bg-slate-50/60 border-slate-200'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                    <span
                                      className={`font-mono font-bold ${
                                        isJobFinished
                                          ? 'text-emerald-400'
                                          : effectiveStep > 0
                                          ? isDarkMode
                                            ? 'text-purple-300'
                                            : 'text-purple-700'
                                          : isDarkMode
                                          ? 'text-slate-300'
                                          : 'text-slate-800'
                                      }`}
                                    >
                                      {job.code}
                                    </span>
                                    <span className={`font-semibold break-words ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                                      {job.name}
                                    </span>
                                  </div>
                                  <div className={`text-[10px] break-words mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                    {primaryDetected ? (
                                      <button
                                        type="button"
                                        onClick={() => onSelectItem(primaryDetected.slot.item, primaryDetected.slot)}
                                        className="hover:underline text-left break-words max-w-full cursor-pointer"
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
                                    className={`font-bold ${
                                      isJobFinished
                                        ? 'text-emerald-400'
                                        : effectiveStep > 0
                                        ? isDarkMode
                                          ? 'text-purple-300'
                                          : 'text-purple-700'
                                        : isDarkMode
                                        ? 'text-slate-500'
                                        : 'text-slate-400'
                                    }`}
                                  >
                                    {effectiveStep}/{series.totalSteps}
                                  </span>
                                </div>
                              </div>

                              {/* Interactive Step Checkpoints 1..N */}
                              <div className="flex items-center gap-1">
                                {series.steps.map((s) => {
                                  const isReached = effectiveStep >= s.stepNumber;
                                  const isAutoLocked = detectedStep >= s.stepNumber;
                                  return (
                                    <button
                                      type="button"
                                      key={s.stepNumber}
                                      onClick={() => handleSetJobStep(series, job.code, s.stepNumber)}
                                      title={`Mark ${job.name} Step ${s.stepNumber}: ${s.shortTitle}${isAutoLocked ? ' (Detected in storage)' : ''}`}
                                      className={`flex-1 py-1 rounded text-[10px] font-mono tabular-nums font-bold transition-colors border ${
                                        isJobFinished && isReached
                                          ? isDarkMode
                                            ? 'bg-emerald-600/35 border-emerald-500/60 text-emerald-200'
                                            : 'bg-emerald-600 border-emerald-600 text-white'
                                          : isReached
                                          ? isDarkMode
                                            ? 'bg-purple-600/35 border-purple-500/60 text-purple-200'
                                            : 'bg-purple-600 border-purple-600 text-white'
                                          : isDarkMode
                                          ? 'bg-slate-900 border-slate-800 text-slate-500 hover:border-purple-500/50 hover:text-slate-200'
                                          : 'bg-white border-slate-200 text-slate-500 hover:border-purple-400 hover:text-slate-900'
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

      {/* CRAFTER & GATHERER RELIC TOOL MATRIX (11 DoH/DoL JOBS) */}
      {displayedDohDolSeries.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className={`text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5 ${isDarkMode ? 'text-purple-300' : 'text-purple-700'}`}>
                <Hammer className="w-3.5 h-3.5" />
                <span>11 Crafter &amp; Gatherer Jobs · Step-by-Step Progression</span>
              </div>
              <h2 className={`font-display text-base font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                Crafter &amp; Gatherer Relic Tool Matrix
              </h2>
            </div>
            <span className={`text-xs font-mono tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              {dohDolSummary.done} / {dohDolSummary.max} Tools Finalized
            </span>
          </div>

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
                    className={`rounded-2xl border overflow-hidden transition-colors ${
                      isSeriesComplete
                        ? isDarkMode
                          ? 'bg-[#0A1112] border-emerald-500/40 hover:border-emerald-400/60'
                          : 'bg-emerald-50/30 border-emerald-300 hover:border-emerald-400'
                        : isDarkMode
                        ? 'bg-[#0A0E1A] border-slate-800 hover:border-purple-500/40'
                        : 'bg-white border-slate-200 hover:border-purple-300'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={!isCollapsed}
                      onClick={() =>
                        setExpandedDohDolSeries((prev) => ({
                          ...prev,
                          [series.id]: !prev[series.id],
                        }))
                      }
                      className={`w-full text-left p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer transition-colors ${
                        isDarkMode ? 'hover:bg-slate-900/50' : 'hover:bg-slate-50/80'
                      } ${
                        !isCollapsed
                          ? isDarkMode
                            ? 'border-b border-slate-800/90'
                            : 'border-b border-slate-200'
                          : ''
                      }`}
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className={`font-readable flex flex-wrap items-center gap-2 text-[13px] tracking-[0.01em] ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                          <span className={`font-sans text-xs tracking-normal font-semibold ${isDarkMode ? 'text-purple-300' : 'text-purple-700'}`}>
                            {series.expansion}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Patch {series.patchRange}</span>
                          <span aria-hidden="true">·</span>
                          <span>{series.ilvlRange}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                            {series.primaryNpc} ({series.hubLocation})
                          </span>
                        </div>
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <h3 className={`font-display text-lg font-bold tracking-[0.02em] ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                            {series.title}
                          </h3>
                          <span className={`font-readable text-[13px] tracking-[0.01em] break-words ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                            {series.subtitle}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between lg:justify-end gap-3.5 w-full lg:w-auto shrink-0">
                        <div className="w-full sm:w-[300px] sm:shrink-0 text-right font-mono tabular-nums space-y-1">
                          <div className="text-[11px] font-bold flex flex-wrap justify-end items-center gap-x-1.5 tabular-nums">
                            <span className={isSeriesComplete ? 'text-emerald-400' : isDarkMode ? 'text-slate-100' : 'text-slate-900'}>
                              <span className="tabular-nums">{completedJobs} / {DOH_DOL_JOBS.length}</span> Tools Finalized
                            </span>
                            <span className={`font-normal ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                              ·
                            </span>
                            <span className={`font-normal tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                              {overallPercent}% Step Progress
                            </span>
                          </div>
                          <div className={`w-full h-2 rounded-full overflow-hidden ${isDarkMode ? 'bg-slate-900' : 'bg-slate-200'}`}>
                            <div
                              className={`h-full transition-all duration-200 ${
                                isSeriesComplete
                                  ? 'bg-emerald-500'
                                  : 'bg-gradient-to-r from-purple-500 to-fuchsia-400'
                              }`}
                              style={{ width: `${overallPercent}%` }}
                            />
                          </div>
                        </div>

                        <ChevronDown
                          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                            !isCollapsed
                              ? isDarkMode
                                ? 'rotate-180 text-purple-300'
                                : 'rotate-180 text-purple-600'
                              : isDarkMode
                                ? 'text-slate-400'
                                : 'text-slate-500'
                          }`}
                        />
                      </div>
                    </button>

                    {!isCollapsed && (
                      <div className="divide-y divide-slate-800/70">
                        {/* Step Selector Pipeline */}
                        <div className={`p-4 space-y-3 ${isDarkMode ? 'bg-[#070A12]' : 'bg-slate-50/70'}`}>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className={`font-semibold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                              Tool Progression Steps (Click a step to inspect required components &amp; remaining jobs)
                            </span>
                            <span className={`font-mono tabular-nums text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                              {series.totalSteps} Total Steps
                            </span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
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
                                  className={`p-2 rounded-lg border text-left transition-colors flex flex-col justify-between gap-1 ${
                                    isSelected
                                      ? isDarkMode
                                        ? 'bg-purple-600/25 border-purple-400 text-white'
                                        : 'bg-purple-100 border-purple-500 text-purple-950'
                                      : allDoneStep
                                      ? isDarkMode
                                        ? 'bg-emerald-950/30 border-emerald-600/40 text-emerald-200 hover:border-emerald-400'
                                        : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                      : isDarkMode
                                      ? 'bg-[#0C111E] border-slate-800 text-slate-300 hover:border-purple-500/50'
                                      : 'bg-white border-slate-200 text-slate-800 hover:border-purple-400'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1 text-[10px] font-mono tabular-nums">
                                    <span className="font-bold">Step {step.stepNumber}</span>
                                    <span className={allDoneStep ? 'text-emerald-400' : isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                                      {doneCount}/{DOH_DOL_JOBS.length}
                                    </span>
                                  </div>
                                  <div className="text-[11px] font-semibold leading-tight break-words">{step.shortTitle}</div>
                                  <div className="flex items-center justify-between gap-1 text-[10px]">
                                    <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                                      {step.ilvl}
                                    </span>
                                    {hasToolAtStep ? (
                                      <span
                                        className={`font-semibold truncate ${
                                          isDarkMode ? 'text-cyan-300' : 'text-cyan-700'
                                        }`}
                                        title="You own a relic tool at this step"
                                      >
                                        Tool Owned
                                      </span>
                                    ) : allMatsReady ? (
                                      <span
                                        className={`font-semibold truncate ${
                                          isDarkMode ? 'text-emerald-300' : 'text-emerald-700'
                                        }`}
                                        title="All step materials ready for at least 1 job"
                                      >
                                        Materials Ready
                                      </span>
                                    ) : someMatsOwned ? (
                                      <span
                                        className={`truncate ${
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
                          <div className={`rounded-xl border overflow-hidden ${isDarkMode ? 'bg-[#0A0E1A] border-slate-800' : 'bg-white border-slate-200'}`}>
                            <div className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${isDarkMode ? 'border-slate-800 bg-slate-900/40' : 'border-slate-200 bg-slate-50'}`}>
                              <div className="space-y-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h4 className={`text-xs font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                                    {activeStep.title} ({activeStep.ilvl})
                                  </h4>
                                  <span className={`text-[11px] font-mono tabular-nums ${
                                    jobsNeedingStep.length === 0
                                      ? 'text-emerald-400'
                                      : isDarkMode
                                      ? 'text-purple-300'
                                      : 'text-purple-700'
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
                              <div className={`font-readable text-[13px] tracking-[0.01em] flex items-center gap-1.5 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                <MapPin className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                                <span>{activeStep.npc} · {activeStep.location}</span>
                              </div>
                            </div>

                            {activeStep.requirements.length === 0 ? (
                              <div className={`font-readable px-4 py-3 text-[13px] tracking-[0.01em] ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                No bag tokens required for this tier — complete Cosmic missions or Firmament/Crystalline Mean tool quest objectives with the tool equipped.
                              </div>
                            ) : (
                              <div
                                className={
                                  viewDensity === 'grid'
                                    ? 'p-3 grid grid-cols-5 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-[repeat(auto-fill,minmax(58px,1fr))] gap-1.5'
                                    : ''
                                }
                              >
                                {activeStep.requirements.map((req, rIdx) => {
                                  const { ownedCount, locations } = getOwnedInfoForDohDolReq(inventory, req);
                                  const remainingNeeded = jobsNeedingStep.length * req.needed;
                                  const isCovered = ownedCount >= remainingNeeded;
                                  const shortfall = Math.max(0, remainingNeeded - ownedCount);
                                  const surplus = Math.max(0, ownedCount - remainingNeeded);

                                  if (viewDensity === 'grid') {
                                    const synItem: FFXIVItem = {
                                      id: req.itemId > 0 ? req.itemId : 900000 + rIdx,
                                      name: req.name,
                                      icon: req.icon,
                                      itemLevel: 1,
                                      rarity: 'rare',
                                      category: 'Crafting Material',
                                      description: req.purpose,
                                      stackSize: 999,
                                      canBeHQ: false,
                                      utility: {
                                        verdict: 'relic_essential',
                                        verdictLabel: `${series.title} (${req.needed}/job)`,
                                        verdictReason: req.purpose,
                                        expansion: series.expansion,
                                        marketBoard: { isTradable: false },
                                      },
                                    };
                                    const synSlot: InventorySlot = {
                                      id: `dohdol-req-${series.id}-s${activeStep.stepNumber}-${rIdx}`,
                                      location: 'inventory_1',
                                      itemId: synItem.id,
                                      item: synItem,
                                      quantity: ownedCount,
                                      isHQ: false,
                                      purposeNote: `${ownedCount} / ${remainingNeeded} needed (${req.needed} per job)`,
                                      lastUpdated: new Date().toISOString(),
                                    };
                                    return (
                                      <button
                                        key={`${series.id}-s${activeStep.stepNumber}-r${rIdx}`}
                                        type="button"
                                        onClick={() => {
                                          setHoveredSlotState(null);
                                          onSelectItem(synItem, synSlot);
                                        }}
                                        onMouseEnter={(e) => {
                                          setHoveredSlotState({
                                            slot: synSlot,
                                            rect: e.currentTarget.getBoundingClientRect(),
                                          });
                                        }}
                                        onMouseLeave={() => setHoveredSlotState(null)}
                                        className={`group relative aspect-square rounded-xl border p-1 transition-all cursor-pointer flex items-center justify-center ${
                                          isCovered
                                            ? isDarkMode
                                              ? 'bg-emerald-950/20 border-emerald-500/45 hover:border-emerald-400'
                                              : 'bg-emerald-50/80 border-emerald-300'
                                            : ownedCount > 0
                                            ? isDarkMode
                                              ? 'bg-purple-950/20 border-purple-500/45 hover:border-purple-400'
                                              : 'bg-purple-50/50 border-purple-300'
                                            : isDarkMode
                                            ? 'bg-[#07090E] border-slate-800/90 hover:border-purple-400/60'
                                            : 'bg-slate-50 border-slate-200'
                                        }`}
                                      >
                                        <FFXIVItemIcon
                                          icon={req.icon}
                                          name={req.name}
                                          itemId={req.itemId > 0 ? req.itemId : undefined}
                                          category="Crafting Material"
                                          sizeClassName="w-full h-full"
                                        />
                                        <span className="absolute top-0.5 left-0.5 px-1 rounded text-[8.5px] font-mono font-bold bg-black/80 text-slate-200 leading-tight pointer-events-none">
                                          {ownedCount}/{remainingNeeded}
                                        </span>
                                        <span
                                          className={`absolute bottom-0.5 right-0.5 w-2 h-2 rounded-full border border-black/60 pointer-events-none ${
                                            isCovered
                                              ? 'bg-emerald-400'
                                              : ownedCount > 0
                                              ? 'bg-amber-400'
                                              : 'bg-slate-600'
                                          }`}
                                        />
                                      </button>
                                    );
                                  }

                                  if (viewDensity === 'compact') {
                                    return (
                                      <div
                                        key={`${series.id}-s${activeStep.stepNumber}-r${rIdx}`}
                                        className={`min-h-[34px] py-1.5 px-3 border-b last:border-b-0 flex items-center justify-between gap-2 ${
                                          isDarkMode ? 'border-slate-800/80' : 'border-slate-200'
                                        }`}
                                      >
                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                          <FFXIVItemIcon
                                            icon={req.icon}
                                            name={req.name}
                                            itemId={req.itemId > 0 ? req.itemId : undefined}
                                            category="Crafting Material"
                                            sizeClassName="w-6 h-6 shrink-0"
                                          />
                                          <span className={`font-semibold text-xs truncate min-w-0 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                                            {req.name}
                                          </span>
                                          <span className={`hidden sm:inline-block text-[10px] font-mono px-1 rounded border whitespace-nowrap shrink-0 ${
                                            isDarkMode ? 'bg-slate-900/90 text-slate-300 border-slate-700/80' : 'bg-slate-100 text-slate-700 border-slate-200'
                                          }`}>
                                            {req.needed}/job
                                          </span>
                                          <span className={`hidden lg:inline-block flex-1 min-w-0 text-[11px] truncate ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`} title={req.purpose}>
                                            {req.purpose}
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                          {locations[0] && (
                                            <span
                                              className={`hidden sm:inline-block px-1.5 py-0.2 rounded text-[10px] font-medium border whitespace-nowrap ${getLocationBadgeStyle(
                                                locations[0].location,
                                                !!locations[0].isRetainer,
                                                isDarkMode
                                              )}`}
                                            >
                                              {locations[0].label}
                                              {locations.length > 1 ? ` +${locations.length - 1}` : ''}
                                            </span>
                                          )}
                                          <span className={`text-xs font-mono font-bold tabular-nums whitespace-nowrap ${
                                            isCovered
                                              ? isDarkMode
                                                ? 'text-emerald-400'
                                                : 'text-emerald-700'
                                              : ownedCount > 0
                                              ? isDarkMode
                                                ? 'text-amber-300'
                                                : 'text-amber-700'
                                              : isDarkMode
                                              ? 'text-slate-300'
                                              : 'text-slate-800'
                                          }`}>
                                            {ownedCount} / {remainingNeeded} {isCovered ? 'Ready' : ownedCount > 0 ? 'Owned' : 'Needed'}
                                          </span>
                                        </div>
                                      </div>
                                    );
                                  }

                                  return (
                                    <div
                                      key={`${series.id}-s${activeStep.stepNumber}-r${rIdx}`}
                                      className={`py-2.5 px-3 border-b last:border-b-0 flex flex-col gap-2 ${
                                        isDarkMode ? 'border-slate-800/80' : 'border-slate-200'
                                      }`}
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0 flex-1">
                                          <FFXIVItemIcon
                                            icon={req.icon}
                                            name={req.name}
                                            itemId={req.itemId > 0 ? req.itemId : undefined}
                                            category="Crafting Material"
                                            sizeClassName="w-9 h-9"
                                          />
                                          <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                              <span className={`font-semibold text-xs leading-snug ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                                                {req.name}
                                              </span>
                                              <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded border whitespace-nowrap shrink-0 ${
                                                isDarkMode ? 'bg-slate-900/90 text-slate-300 border-slate-700/80' : 'bg-slate-100 text-slate-700 border-slate-200'
                                              }`}>
                                                {req.needed} per job
                                              </span>
                                            </div>
                                            <p className={`text-[11px] leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                              {req.purpose}
                                            </p>
                                          </div>
                                        </div>

                                        <div className="text-right font-mono tabular-nums shrink-0">
                                          <div className={`text-xs font-bold ${
                                            isCovered
                                              ? isDarkMode
                                                ? 'text-emerald-400'
                                                : 'text-emerald-700'
                                              : ownedCount > 0
                                              ? isDarkMode
                                                ? 'text-amber-300'
                                                : 'text-amber-700'
                                              : isDarkMode
                                              ? 'text-slate-300'
                                              : 'text-slate-800'
                                          }`}>
                                            {ownedCount} / {remainingNeeded} {isCovered ? 'Ready' : ownedCount > 0 ? 'Owned' : 'Needed'}
                                          </div>
                                          <div className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                            {jobsNeedingStep.length === 0
                                              ? 'All 11 jobs complete'
                                              : isCovered
                                              ? `${jobsNeedingStep.length} remaining jobs × ${req.needed} each • ${surplus} extra`
                                              : `${jobsNeedingStep.length} remaining jobs × ${req.needed} each • ${shortfall} more needed`}
                                          </div>
                                        </div>
                                      </div>

                                      <div className={`flex flex-wrap items-center gap-1.5 text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                        <span>Stored:</span>
                                        {locations.length === 0 ? (
                                          <span className="italic opacity-70">0 in bags (none currently stored)</span>
                                        ) : (
                                          locations.map((loc, lIdx) => (
                                            <span
                                              key={lIdx}
                                              className={`px-1.5 py-0.5 rounded font-medium border ${getLocationBadgeStyle(
                                                loc.location,
                                                !!loc.isRetainer,
                                                isDarkMode
                                              )}`}
                                            >
                                              {loc.label}: <strong className="font-mono tabular-nums">{loc.quantity}x</strong>
                                            </span>
                                          ))
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* 11-Job DoH/DoL Tile Grid */}
                        <div className="p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2">
                              <strong className={isDarkMode ? 'text-slate-100' : 'text-slate-900'}>
                                Per-Job Tool Progress ({DOH_DOL_JOBS.length} DoH/DoL Jobs)
                              </strong>
                              <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                · Click step numbers 1–{series.totalSteps} or auto-detected from your storage
                              </span>
                            </div>
                            <span className={`text-[11px] font-mono tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                              {completedJobs} Complete · {inProgressJobs} Partial · {DOH_DOL_JOBS.length - completedJobs - inProgressJobs} Not Started
                            </span>
                          </div>

                          <div
                            className={
                              viewDensity === 'compact'
                                ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-1.5'
                                : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2'
                            }
                          >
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
                                  className={`${
                                    viewDensity === 'compact' ? 'p-2 gap-1.5' : 'p-2.5 gap-2'
                                  } rounded-lg border flex flex-col justify-between transition-colors ${
                                    isJobFinished
                                      ? isDarkMode
                                        ? 'bg-emerald-950/20 border-emerald-500/40'
                                        : 'bg-emerald-50/70 border-emerald-300'
                                      : effectiveStep > 0
                                      ? isDarkMode
                                        ? 'bg-[#0C111E] border-purple-500/40'
                                        : 'bg-purple-50/40 border-purple-200'
                                      : isDarkMode
                                      ? 'bg-[#07090E] border-slate-800/90'
                                      : 'bg-slate-50/60 border-slate-200'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                        <span
                                          className={`font-mono font-bold ${
                                            isJobFinished
                                              ? 'text-emerald-400'
                                              : effectiveStep > 0
                                              ? isDarkMode
                                                ? 'text-purple-300'
                                                : 'text-purple-700'
                                              : isDarkMode
                                              ? 'text-slate-300'
                                              : 'text-slate-800'
                                          }`}
                                        >
                                          {job.code}
                                        </span>
                                        <span className={`font-semibold break-words ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                                          {job.name}
                                        </span>
                                        <span className={`text-[10px] ${isDarkMode ? 'text-slate-500' : 'text-slate-500'}`}>
                                          ({job.role})
                                        </span>
                                      </div>
                                      <div className={`text-[10px] break-words mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                        {primaryDetected ? (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              onSelectItem(primaryDetected.slot.item, primaryDetected.slot)
                                            }
                                            className="hover:underline text-left break-words max-w-full cursor-pointer"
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
                                        className={`font-bold ${
                                          isJobFinished
                                            ? 'text-emerald-400'
                                            : effectiveStep > 0
                                            ? isDarkMode
                                              ? 'text-purple-300'
                                              : 'text-purple-700'
                                            : isDarkMode
                                            ? 'text-slate-500'
                                            : 'text-slate-400'
                                        }`}
                                      >
                                        {effectiveStep}/{series.totalSteps}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1">
                                    {series.steps.map((s) => {
                                      const isReached = effectiveStep >= s.stepNumber;
                                      const isAutoLocked = detectedStep >= s.stepNumber;
                                      return (
                                        <button
                                          type="button"
                                          key={s.stepNumber}
                                          onClick={() => handleSetDohDolJobStep(series, job.code, s.stepNumber)}
                                          title={`Mark ${job.name} Step ${s.stepNumber}: ${s.shortTitle}${isAutoLocked ? ' (Detected in storage)' : ''}`}
                                          className={`flex-1 py-1 rounded text-[10px] font-mono tabular-nums font-bold transition-colors border ${
                                            isJobFinished && isReached
                                              ? isDarkMode
                                                ? 'bg-emerald-600/35 border-emerald-500/60 text-emerald-200'
                                                : 'bg-emerald-600 border-emerald-600 text-white'
                                              : isReached
                                              ? isDarkMode
                                                ? 'bg-purple-600/35 border-purple-500/60 text-purple-200'
                                                : 'bg-purple-600 border-purple-600 text-white'
                                              : isDarkMode
                                              ? 'bg-slate-900 border-slate-800 text-slate-500 hover:border-purple-500/50 hover:text-slate-200'
                                              : 'bg-white border-slate-200 text-slate-500 hover:border-purple-400 hover:text-slate-900'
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
            className={`p-12 text-center rounded-xl border space-y-2 ${
              isDarkMode
                ? 'bg-[#0B101B]/60 border-slate-800 text-slate-400'
                : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}
          >
            <Info className="w-8 h-8 mx-auto text-slate-500 opacity-60" />
            <h3 className={`font-bold text-sm ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>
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
