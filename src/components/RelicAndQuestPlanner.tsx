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
import { PageHeader } from './PageHeader';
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
import { isRelicMaterialByName, shouldShowItemLevel } from '../utils/itemClassificationHelper';
import { buildXivapiIconUrl } from '../utils/iconUrlResolver';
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

function stripItemLevelParens(text?: string): string {
  if (!text) return '';
  return text
    .replace(/\s*\((?:i|ilvl\s*)?\d{3,4}\+?\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatRelicCardSubtitle(
  jobName: string,
  stepName?: string,
  fallbackSeriesLabel?: string
): string {
  const cleanStep = stripItemLevelParens(stepName)
    .replace(/\s+\d+\/\d+\b/g, '')
    .trim();
  const cleanSeries = stripItemLevelParens(fallbackSeriesLabel)
    .replace(/\s+\d+\/\d+\b/g, '')
    .trim();
  const lineName = cleanStep || cleanSeries;
  return lineName ? `${jobName} · ${lineName}` : jobName;
}

// Verified XIVAPI v2 item IDs & icon IDs for all 21 Dawntrail Phantom Weapons (Penumbrae stage)
const PHANTOM_STARTER_ICON_META: Record<string, { itemId: number; iconId: string }> = {
  PLD: { itemId: 47869, iconId: '030694' },
  WAR: { itemId: 47871, iconId: '031268' },
  DRK: { itemId: 47879, iconId: '034023' },
  GNB: { itemId: 47884, iconId: '036114' },
  WHM: { itemId: 47874, iconId: '032489' },
  SCH: { itemId: 47877, iconId: '037839' },
  AST: { itemId: 47881, iconId: '034716' },
  SGE: { itemId: 47887, iconId: '037080' },
  MNK: { itemId: 47870, iconId: '030858' },
  DRG: { itemId: 47872, iconId: '031670' },
  NIN: { itemId: 47878, iconId: '033644' },
  SAM: { itemId: 47882, iconId: '036572' },
  RPR: { itemId: 47886, iconId: '037284' },
  VPR: { itemId: 47888, iconId: '037447' },
  BRD: { itemId: 47873, iconId: '032058' },
  MCH: { itemId: 47880, iconId: '034517' },
  DNC: { itemId: 47885, iconId: '036313' },
  BLM: { itemId: 47875, iconId: '032904' },
  SMN: { itemId: 47876, iconId: '037838' },
  RDM: { itemId: 47883, iconId: '036871' },
  PCT: { itemId: 47889, iconId: '037657' },
};

// Verified XIVAPI v2 item IDs & icon IDs for starter relic weapons/tools needing exact disambiguation
const RELIC_STARTER_ICON_META_BY_SERIES: Record<string, Record<string, { itemId: number; iconId: string }>> = {
  'ew-manderville': {
    DRG: { itemId: 38403, iconId: '031630' }, // Manderville Spear
  },
  'dt-cosmic': {
    GSM: { itemId: 45594, iconId: '035333' }, // Cosmic Mallet Prototype v0.1
    LTW: { itemId: 45595, iconId: '035431' }, // Cosmic Round Knife v0.1
    WVR: { itemId: 45596, iconId: '035543' }, // Cosmic Needle v0.1
  },
  'ew-splendorous': {
    GSM: { itemId: 38718, iconId: '035344' }, // Splendorous Mallet
    LTW: { itemId: 38719, iconId: '035445' }, // Splendorous Knife
  },
};

function getStarterWeaponIconLookupName(baseWeaponName: string): string {
  const clean = baseWeaponName.trim();
  if (!clean.includes(' & ')) return clean;
  if (clean === 'Phantom Sword & Kite Shield Penumbrae') return 'Phantom Sword Penumbrae';
  return clean.split(' & ')[0].trim();
}

function getBaseDohDolToolName(
  seriesId: DohDolRelicSeriesDefinition['id'],
  job: (typeof DOH_DOL_JOBS)[number]
): string {
  if (seriesId === 'dt-cosmic') {
    if (job.code === 'GSM') return 'Cosmic Mallet Prototype v0.1';
    if (job.code === 'LTW') return 'Cosmic Round Knife v0.1';
    if (job.code === 'WVR') return 'Cosmic Needle v0.1';
    return `Cosmic ${job.toolLabel} Prototype v0.1`;
  }
  if (seriesId === 'ew-splendorous') {
    if (job.code === 'GSM') return 'Splendorous Mallet';
    if (job.code === 'LTW') return 'Splendorous Knife';
    return `Splendorous ${job.toolLabel}`;
  }
  const skysteelNoun = job.code === 'GSM' ? 'Lapidary Hammer' : job.toolLabel;
  return `Skysteel ${skysteelNoun}`;
}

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
    return 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300';
  }
  if (location === 'retainer_equipped' || isRetainer) {
    return 'bg-sky-950/60 border-sky-500/40 text-sky-300';
  }
  if (location === 'saddlebag') {
    return 'bg-amber-950/60 border-amber-500/40 text-amber-300';
  }
  return 'bg-[#070A12] border-slate-700 text-slate-300';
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

  // Per-series UI selection: active step number & collapsed state (defaulting to Step 1 when unsaved)
  const [selectedStepBySeries, setSelectedStepBySeries] = useState<Record<string, number>>(() => {
    try {
      const raw = window.localStorage.getItem('eorzea_relic_selected_steps_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // Ignore storage read errors and fall back to Step 1
    }
    return {};
  });
  const [selectedStepByDohDol, setSelectedStepByDohDol] = useState<Record<string, number>>(() => {
    try {
      const raw = window.localStorage.getItem('eorzea_dohdol_selected_steps_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // Ignore storage read errors and fall back to Step 1
    }
    return {};
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('eorzea_relic_selected_steps_v1', JSON.stringify(selectedStepBySeries));
    } catch {
      // Ignore storage write errors
    }
  }, [selectedStepBySeries]);

  useEffect(() => {
    try {
      window.localStorage.setItem('eorzea_dohdol_selected_steps_v1', JSON.stringify(selectedStepByDohDol));
    } catch {
      // Ignore storage write errors
    }
  }, [selectedStepByDohDol]);
  const [expandedSeries, setExpandedSeries] = useState<Record<string, boolean>>({});
  const [expandedDohDolSeries, setExpandedDohDolSeries] = useState<Record<string, boolean>>({});
  const [showPartialToolsPanel, setShowPartialToolsPanel] = useState(false);

  useEffect(() => {
    if (!externalTargetSeriesRequest?.seriesId) return;
    const { seriesId, expansion } = externalTargetSeriesRequest;
    const isDohDolSeries = DOH_DOL_RELIC_SERIES.some((s) => s.id === seriesId);
    setSelectedExpansion(expansion || 'All');
    setSearchQuery('');
    if (isDohDolSeries) {
      setSelectedRelicType('tools');
      setExpandedDohDolSeries((prev) => ({
        ...prev,
        [seriesId]: true,
      }));
    } else {
      setSelectedRelicType('combat');
      setExpandedSeries((prev) => ({
        ...prev,
        [seriesId]: true,
      }));
    }
    const timer = window.setTimeout(() => {
      const el = document.getElementById(
        isDohDolSeries ? `dohdol-series-${seriesId}` : `relic-series-${seriesId}`
      );
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 90);
    return () => window.clearTimeout(timer);
  }, [externalTargetSeriesRequest?.nonce, externalTargetSeriesRequest?.seriesId]);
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
      overrideOwned?: {
        ownedCount: number;
        locations: ReturnType<typeof getItemLocations>;
      };
      overrideSlotKey?: string;
    }
  ) => {
    const remainingJobsForStep = options?.remainingJobsForStep;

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
    const qtyPerJob = Math.max(1, Number(perWeaponCount ?? req.needed) || 1);
    const remainingNeeded =
      remainingJobsForStep !== undefined
        ? Math.max(0, remainingJobsForStep) * qtyPerJob
        : req.needed;
    const allJobsFinishedStep = remainingJobsForStep !== undefined && remainingJobsForStep === 0;
    const isCovered = allJobsFinishedStep || currentInBags >= remainingNeeded;
    const shortfall = Math.max(0, remainingNeeded - currentInBags);

    const { shortText: sourceBadgeText, fullText: sourceBadgeFull } = formatAcquisitionPill(
      req,
      hostProject.npc,
      hostProject.location
    );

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
          className={`group relative aspect-square rounded-lg border transition-colors cursor-pointer flex items-center justify-center overflow-hidden ${
            isCovered
              ? isDarkMode
                ? 'bg-emerald-950/25 border-emerald-500/45 hover:border-emerald-400'
                : 'bg-emerald-50/80 border-emerald-300 hover:border-emerald-400'
              : currentInBags > 0
              ? isDarkMode
                ? 'bg-[#0B101B] border-amber-500/45 hover:border-amber-400'
                : 'bg-amber-50/60 border-amber-300 hover:border-amber-400'
              : isDarkMode
              ? 'bg-[#0B101B] border-slate-800 hover:border-amber-500/40'
              : 'bg-slate-50 border-slate-200 hover:border-amber-400'
          }`}
        >
          <FFXIVItemIcon
            icon={inspectable.item.icon}
            name={req.name}
            itemId={inspectable.item.id > 0 ? inspectable.item.id : undefined}
            category={inspectable.item.category}
            flush
            roundedClassName="rounded-none"
            sizeClassName="w-full h-full relative z-10"
          />
          <span
            className={`absolute top-0.5 left-0.5 z-20 px-1 rounded-[3px] text-[8px] font-mono tabular-nums font-bold leading-tight pointer-events-none ${
              isCovered
                ? 'bg-emerald-950/95 text-emerald-200 border border-emerald-500/45'
                : currentInBags > 0
                ? 'bg-[#070A12]/95 text-amber-300 border border-amber-500/45'
                : 'bg-[#070A12]/90 text-slate-300 border border-slate-700'
            }`}
          >
            {currentInBags.toLocaleString()}/{remainingNeeded.toLocaleString()}
          </span>
          <span
            aria-hidden="true"
            className={`absolute inset-x-1 bottom-0.5 z-20 h-[2px] rounded-[1px] pointer-events-none ${
              isCovered
                ? 'bg-emerald-400'
                : currentInBags > 0
                ? 'bg-amber-400'
                : 'bg-slate-600/80'
            }`}
          />
        </button>
      );
    }

    return (
      <div
        key={reqKey}
        className={`relative p-4 rounded-xl border h-auto flex flex-col justify-between gap-3 transition-colors min-w-0 overflow-hidden ${
          isDarkMode
            ? isCovered
              ? 'bg-emerald-950/15 border-emerald-500/35 hover:border-emerald-400/60'
              : 'bg-[#070A12]/90 border-slate-800 hover:border-slate-700'
            : isCovered
            ? 'bg-emerald-50/40 border-emerald-200 hover:border-emerald-300'
            : currentInBags > 0
            ? 'bg-amber-50/30 border-amber-200 hover:border-amber-300'
            : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
        }`}
      >
        {/* Top Row: Icon + Material Name | Owned vs. Required Count */}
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
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <div
                className={`relative w-12 h-12 rounded-lg border flex items-center justify-center overflow-hidden transition-colors duration-200 ${
                  isDarkMode
                    ? 'border-slate-700 bg-[#0B101B] group-hover:border-amber-400/70'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <FFXIVItemIcon
                  icon={inspectable.item.icon}
                  name={req.name}
                  itemId={inspectable.item.id > 0 ? inspectable.item.id : undefined}
                  category={inspectable.item.category}
                  flush
                  roundedClassName="rounded-none"
                  sizeClassName="w-full h-full"
                />
              </div>
              {shouldShowItemLevel(inspectable.item.itemLevel, inspectable.item.category, req.name) && (
                <span
                  className={`text-[9px] font-mono tabular-nums font-bold px-1.5 py-0.5 rounded border whitespace-nowrap ${
                    isDarkMode
                      ? 'bg-[#0B101B] text-slate-300 border-slate-700'
                      : 'bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  ilvl {inspectable.item.itemLevel}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex items-start gap-1.5 min-w-0">
                <span
                  className={`font-semibold text-xs sm:text-[13px] leading-snug whitespace-normal break-words transition-colors ${
                    isDarkMode
                      ? 'text-slate-100 group-hover:text-amber-300'
                      : 'text-slate-900 group-hover:text-amber-700'
                  }`}
                >
                  {req.name}
                </span>
                <ExternalLink className="w-3 h-3 mt-1 text-amber-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
              </div>
            </div>
          </div>

          {/* Owned vs. Required Count */}
          <div className="shrink-0 flex flex-col items-end gap-1">
            <div className="flex flex-wrap items-center justify-end gap-1.5 font-mono tabular-nums text-[11px]">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border whitespace-nowrap ${
                  isCovered
                    ? isDarkMode
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : currentInBags > 0
                    ? isDarkMode
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                      : 'bg-amber-50 border-amber-300 text-amber-800'
                    : isDarkMode
                    ? 'bg-[#0B101B] border-slate-700 text-slate-300'
                    : 'bg-white border-slate-300 text-slate-700'
                }`}
              >
                <span className="text-[9px] uppercase tracking-wider opacity-80">Owned</span>
                <strong className="font-bold">{currentInBags.toLocaleString()}</strong>
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border whitespace-nowrap ${
                  isDarkMode
                    ? 'bg-[#0B101B] border-slate-700 text-slate-200'
                    : 'bg-white border-slate-300 text-slate-900'
                }`}
              >
                <span className={`text-[9px] uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  Req
                </span>
                <strong className="font-bold">{remainingNeeded.toLocaleString()}</strong>
              </span>
            </div>

            <div className="text-[10px] font-sans tabular-nums leading-snug">
              {allJobsFinishedStep ? (
                <span className={`inline-flex items-center gap-1 font-semibold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}`}>
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  <span>Complete</span>
                </span>
              ) : isCovered ? (
                <span className={`inline-flex items-center gap-1 font-semibold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}`}>
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  <span>
                    {remainingJobsForStep !== undefined && remainingJobsForStep > 0
                      ? `Ready · ${remainingJobsForStep} ${remainingJobsForStep === 1 ? 'job' : 'jobs'}`
                      : 'Ready'}
                  </span>
                </span>
              ) : (
                <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>
                  {shortfall.toLocaleString()} remaining
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Full-Width Acquisition Source Text */}
        <div
          className={`w-full flex items-start gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium border leading-snug ${
            isDarkMode
              ? 'bg-[#0B101B] border-slate-800 text-slate-300'
              : 'bg-slate-100 border-slate-200 text-slate-800'
          }`}
          title={sourceBadgeFull}
        >
          <MapPin className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`} />
          <span className="whitespace-normal break-words">{sourceBadgeText}</span>
        </div>

        {/* Footer: Recessed Storage Locations + Details Toggle */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 pt-2 border-t ${
            isDarkMode ? 'border-slate-800/80' : 'border-slate-200/80'
          }`}
        >
          <div
            className={`flex flex-wrap items-center gap-1.5 text-[10px] min-w-0 ${
              isDarkMode ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            <span className={isDarkMode ? 'text-slate-400 uppercase tracking-wider font-semibold text-[9px]' : ''}>
              Stored:
            </span>
            {locations.length === 0 ? (
              <span className="italic opacity-75">0 in bags</span>
            ) : (
              locations.map((loc, idx) => (
                <span
                  key={idx}
                  className={`px-2 py-0.5 rounded font-medium border whitespace-normal break-words ${getRelicLocationBadgeClass(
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
            className={`px-2.5 py-1 rounded-lg text-[10px] font-medium border flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isExpanded
                ? isDarkMode
                  ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                  : 'bg-amber-100 border-amber-400 text-amber-900'
                : isDarkMode
                ? 'bg-[#0B101B] border-slate-700 text-slate-300 hover:border-amber-500/45 hover:text-white'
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
              isDarkMode ? 'border-slate-800 text-slate-300' : 'border-slate-200 text-slate-700'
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
                <strong className={isDarkMode ? 'text-amber-300' : 'text-amber-700'}>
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
      {/* Clean Dark Header & Filter Container */}
      <PageHeader
        eyebrow="Expansion Relic Matrix"
        eyebrowSuffix="Combat Weapons & DoH/DoL Tools"
        title="Relic Weapon & Tool Planner"
        accent="amber"
        isDarkMode={isDarkMode}
        stats={[
          {
            label: 'Combat Relics',
            value: `${totalRelicJobsSummary.done} / ${totalRelicJobsSummary.total}`,
            subValue: `(${combatRelicPct}%)`,
          },
          {
            label: 'Relic Tools',
            value: `${dohDolSummary.done} / ${dohDolSummary.max}`,
            subValue: `(${relicToolsPct}%)`,
          },
          {
            label: 'In Progress',
            value: `${inProgressRelicsCount} ${inProgressRelicsCount === 1 ? 'Relic' : 'Relics'}`,
            valueClassName: `text-sm font-bold mt-0.5 whitespace-nowrap tabular-nums ${
              inProgressRelicsCount > 0
                ? isDarkMode
                  ? 'text-amber-300'
                  : 'text-amber-700'
                : isDarkMode
                ? 'text-slate-300'
                : 'text-slate-900'
            }`,
          },
        ]}
      >
        {/* Expansion Filter, Relic Type & Search */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <ThemedSelect
              ariaLabel="Filter by Expansion"
              accentColor="amber"
              isDarkMode={isDarkMode}
              value={selectedExpansion}
              onChange={(val) => setSelectedExpansion(val as 'All' | ExpansionName)}
              triggerClassName="h-9 font-semibold"
              options={[
                { value: 'All', label: 'All Expansions' },
                ...EXPANSION_ORDER.map((exp) => ({ value: exp, label: exp })),
              ]}
            />

            <ThemedSelect
              ariaLabel="Filter by Relic Type"
              accentColor="amber"
              isDarkMode={isDarkMode}
              value={selectedRelicType}
              onChange={(val) => setSelectedRelicType(val as 'All' | 'combat' | 'tools')}
              triggerClassName="h-9 font-semibold"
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
                className={`w-full h-9 pl-8 pr-7 text-xs rounded-xl border outline-none transition-colors ${
                  isDarkMode
                    ? 'bg-[#070A12] border-slate-800 text-slate-100 placeholder-slate-500 focus:border-amber-400/70'
                    : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:border-amber-500'
                }`}
              />
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
            <ViewDensitySwitcher
              isDarkMode={isDarkMode}
              accent="amber"
              modes={['grid', 'detailed']}
              value={viewMode}
              onChange={(mode) => setViewMode(mode === 'grid' ? 'grid' : 'detailed')}
            />
          </div>
        </div>
      </PageHeader>

      {/* Truly Safe-to-Discard Leftover Inventory Cleanup Banner */}
      {filteredLeftoverItems.length > 0 && (
        <div
          className={`relative p-4 rounded-2xl border flex flex-col gap-3 overflow-hidden ${
            isDarkMode
              ? 'bg-emerald-950/20 border-emerald-500/35 text-slate-200'
              : 'bg-emerald-50 border-emerald-200 text-emerald-950'
          }`}
        >
          <div className="flex items-start gap-3">
            <PackageCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-1.5 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <strong className={`font-display tracking-[0.03em] ${isDarkMode ? 'text-emerald-200' : 'text-emerald-900'}`}>
                  Leftover Inventory Cleanup (Verified Safe to Discard)
                </strong>
                {selectedExpansion !== 'All' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-800'}`}>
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
                      className={`group px-3 py-2 rounded-xl border flex flex-wrap items-center gap-2 text-xs text-left transition-colors cursor-pointer ${
                        isDarkMode
                          ? 'bg-[#0B101B] border-emerald-500/35 hover:border-emerald-400/70 text-emerald-100'
                          : 'bg-white border-emerald-300 hover:border-emerald-500 text-emerald-900'
                      }`}
                      title={reason}
                    >
                      <span
                        className={`relative w-7 h-7 rounded border shrink-0 flex items-center justify-center overflow-hidden ${
                          isDarkMode
                            ? 'border-slate-700 bg-[#070A12]'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <FFXIVItemIcon
                          icon={inspectable.item.icon}
                          name={req.name}
                          itemId={inspectable.item.id}
                          category={inspectable.item.category}
                          flush
                          roundedClassName="rounded-none"
                          sizeClassName="w-full h-full"
                        />
                      </span>
                      <span className="font-semibold whitespace-normal break-words">{req.name}</span>
                      <span className={`font-mono tabular-nums font-bold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}`}>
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

      {/* Partial Relic Weapons in Storage */}
      {filteredPartialWeapons.length > 0 && (
        <div
          id="relic-incomplete-weapons-panel"
          className={`rounded-2xl border overflow-hidden transition-colors p-4 space-y-3.5 ${
            isDarkMode ? 'bg-[#0B101B]/95 border-slate-800/90' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Award className={`w-4 h-4 shrink-0 ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`} />
              <strong className={`font-display tracking-[0.04em] ${isDarkMode ? 'text-white uppercase' : 'text-slate-900'}`}>
                Partial Relic Weapons in Storage
              </strong>
              <span aria-hidden="true" className={isDarkMode ? 'text-slate-600' : 'text-slate-400'}>·</span>
              <span
                className={`font-mono tabular-nums px-2 py-0.5 rounded border text-[11px] font-semibold ${
                  isDarkMode
                    ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                    : 'bg-amber-50 border-amber-200 text-amber-800'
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
              const cardSubtitle = formatRelicCardSubtitle(
                info.baseJob,
                info.stepName,
                info.badgeLabel
              );
              const cleanNextStep = stripItemLevelParens(info.nextStepName);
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
                  className={`group relative p-4 rounded-xl border cursor-pointer transition-colors flex flex-col justify-between gap-3 min-w-0 overflow-hidden ${
                    isDarkMode
                      ? 'bg-[#070A12]/90 border-slate-800 hover:border-amber-500/35'
                      : 'bg-white border-slate-200 hover:border-amber-400'
                  }`}
                >
                  {/* Top Row: High-Res 60x60 Edge-to-Edge Icon Frame + Full Weapon Name + Deduplicated Subtitle + ilvl Badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div
                        className={`relative w-[60px] h-[60px] border rounded-lg overflow-hidden shrink-0 transition-colors duration-200 ${
                          isDarkMode
                            ? 'border-slate-700 group-hover:border-amber-400/70'
                            : 'border-slate-200 group-hover:border-amber-400'
                        }`}
                      >
                        <FFXIVItemIcon
                          icon={slot.item.icon}
                          name={slot.item.name}
                          itemId={slot.itemId}
                          category={slot.item.category}
                          flush
                          roundedClassName="rounded-none"
                          sizeClassName="w-full h-full"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1 pt-0.5">
                        <div
                          className={`text-[13px] sm:text-sm font-bold leading-snug whitespace-normal break-words transition-colors ${
                            isDarkMode ? 'text-white group-hover:text-amber-300' : 'text-slate-900'
                          }`}
                        >
                          {slot.item.name}
                        </div>
                        <div
                          className={`text-[11px] font-medium leading-snug whitespace-normal break-words ${
                            isDarkMode ? 'text-amber-300' : 'text-amber-700'
                          }`}
                        >
                          {cardSubtitle}
                        </div>
                      </div>
                    </div>

                    {shouldShowItemLevel(slot.item.itemLevel, slot.item.category, slot.item.name) && (
                      <span
                        className={`text-[10px] font-mono tabular-nums font-bold px-2 py-0.5 rounded border whitespace-nowrap shrink-0 ${
                          isDarkMode
                            ? 'bg-[#0B101B] text-slate-300 border-slate-700'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        ilvl {slot.item.itemLevel}
                      </span>
                    )}
                  </div>

                  {/* Middle Row: Stage Step Readout + Interactive Glowing Progression Pips */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span
                        className={`text-[10px] uppercase tracking-[0.12em] font-semibold ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        Stage Progress
                      </span>
                      <span
                        className={`font-mono tabular-nums text-[10px] font-bold shrink-0 ${
                          isDarkMode ? 'text-slate-200' : 'text-amber-700'
                        }`}
                      >
                        Step {info.step}/{info.totalSteps}
                      </span>
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5">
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
                            className={`flex-1 min-w-[22px] py-0.5 rounded text-[10px] font-mono tabular-nums font-bold text-center border transition-colors cursor-pointer ${
                              isReached
                                ? isDarkMode
                                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 hover:border-emerald-400'
                                  : 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
                                : isDarkMode
                                ? 'bg-[#0B101B] border-slate-800 text-slate-500 hover:border-amber-500/45 hover:text-slate-200'
                                : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-amber-400'
                            }`}
                          >
                            {stepNum}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bottom Row: Clean Next Stage + Storage Location Badge */}
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t ${
                      isDarkMode ? 'border-slate-800' : 'border-slate-200/80'
                    }`}
                  >
                    <div
                      className={`text-[11px] font-medium whitespace-normal break-words flex-1 min-w-[140px] ${
                        isDarkMode ? 'text-amber-300' : 'text-amber-700'
                      }`}
                    >
                      Next: {cleanNextStep || 'Final Stage'}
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
              <div className={`text-[11px] font-bold uppercase tracking-[0.16em] flex items-center gap-1.5 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                <Swords className={`w-3.5 h-3.5 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`} />
                <span>Combat Jobs · Step-by-Step Weapon Progression</span>
              </div>
              <h2 className={`font-display text-lg font-bold tracking-[0.04em] ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                Combat Relic Series Trackers
              </h2>
            </div>
            <span
              className={`text-xs font-mono tabular-nums px-2.5 py-1 rounded-lg border ${
                isDarkMode
                  ? 'bg-[#0B101B] border-slate-800 text-slate-300'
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
            const activeStepNumber =
              selectedStepBySeries[series.id] ?? series.steps[0]?.stepNumber ?? 1;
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
                  isDarkMode
                    ? stats.isFullyCompletedSeries
                      ? 'bg-[#0B101B]/95 border-emerald-500/35'
                      : !isCollapsed
                      ? 'bg-[#0B101B]/95 border-amber-500/45'
                      : 'bg-[#0B101B]/95 border-slate-800/90 hover:border-amber-500/35'
                    : stats.isFullyCompletedSeries
                    ? 'bg-white border-emerald-300'
                    : 'bg-white border-slate-200 hover:border-amber-300'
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
                  className={`w-full px-5 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-left transition-colors cursor-pointer ${
                    isDarkMode
                      ? !isCollapsed
                        ? 'bg-[#0E1422]'
                        : 'hover:bg-[#0E1422]'
                      : !isCollapsed
                      ? 'bg-slate-50'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="space-y-2 min-w-0 flex-1">
                    {/* Clean Architectural Metadata Line with Subtle Expansion Pill */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider ${
                          isDarkMode
                            ? 'bg-amber-500/15 border-amber-400/35 text-amber-300'
                            : 'bg-amber-50 border-amber-200 text-amber-800'
                        }`}
                      >
                        {series.expansion}
                      </span>
                      <span className={`font-mono tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-amber-800'}`}>
                        Patch {series.patchRange}
                      </span>
                      <span aria-hidden="true" className={isDarkMode ? 'text-slate-600' : 'text-slate-400'}>·</span>
                      <span className={`font-mono tabular-nums font-medium ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>
                        {series.ilvlRange}
                      </span>
                      <span aria-hidden="true" className={isDarkMode ? 'text-slate-600' : 'text-slate-400'}>·</span>
                      <span className={`inline-flex items-center gap-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                        <MapPin className={`w-3 h-3 shrink-0 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`} />
                        <span className="whitespace-normal break-words">
                          {series.primaryNpc} ({series.hubLocation})
                        </span>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h2
                        className={`font-display text-base sm:text-lg font-bold tracking-[0.03em] ${
                          isDarkMode ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {series.title}
                      </h2>
                      <span className={`font-readable text-[13px] tracking-[0.01em] whitespace-normal break-words ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                        {series.subtitle}
                      </span>
                    </div>
                  </div>

                  {/* Series Overall Progress, Finalized Badge & Chevron */}
                  <div className="flex items-center justify-between lg:justify-end gap-3.5 w-full lg:w-auto shrink-0">
                    <div className="w-full sm:w-[310px] sm:shrink-0 text-right font-mono tabular-nums space-y-1.5">
                      <div className="text-[11px] font-bold flex flex-wrap justify-end items-center gap-1.5 tabular-nums">
                        {stats.isFullyCompletedSeries && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] uppercase tracking-[0.08em] bg-emerald-500/15 border-emerald-500/40 text-emerald-300">
                            <Award className="w-3 h-3 text-emerald-300" />
                            <span>Finalized</span>
                          </span>
                        )}
                        <span className={stats.isFullyCompletedSeries ? 'text-emerald-300' : isDarkMode ? 'text-white' : 'text-slate-900'}>
                          <span className="tabular-nums">{stats.completedJobs} / {stats.totalJobs}</span> Jobs
                        </span>
                        <span className={`font-normal ${isDarkMode ? 'text-slate-600' : 'text-slate-400'}`}>
                          ·
                        </span>
                        <span className={`font-semibold tabular-nums ${isDarkMode ? 'text-amber-300' : 'text-slate-500'}`}>
                          {overallPercent}% Step Progress
                        </span>
                      </div>
                      <div
                        className={`w-full h-2 rounded-full overflow-hidden border ${
                          isDarkMode
                            ? 'bg-[#070A12] border-slate-800'
                            : 'bg-slate-200 border-slate-300'
                        }`}
                      >
                        <div
                          className={`h-full transition-all duration-200 ${
                            stats.isFullyCompletedSeries
                              ? 'bg-emerald-400'
                              : 'bg-amber-400'
                          }`}
                          style={{ width: `${overallPercent}%` }}
                        />
                      </div>
                    </div>

                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                        !isCollapsed
                          ? isDarkMode
                            ? 'rotate-180 text-amber-400'
                            : 'rotate-180 text-amber-600'
                          : isDarkMode
                          ? 'text-slate-500'
                          : 'text-slate-500'
                      }`}
                    />
                  </div>
                </button>

                {!isCollapsed && (
                  <div
                    className={`p-4 sm:p-5 space-y-4 border-t ${
                      isDarkMode ? 'bg-[#070A12]/55 border-slate-800/80' : 'bg-slate-50/70 border-slate-200'
                    }`}
                  >
                    {/* Compact Horizontal Step Bar */}
                    <div
                      className="flex flex-wrap items-center gap-1.5"
                      role="tablist"
                      aria-label={`${series.title} progression steps`}
                    >
                      {series.steps.map((step) => {
                        const completedStepJobs = series.jobs.filter(
                          (j) =>
                            getEffectiveJobStep(series, j.code, relicProgress, detectedBySeries)
                              .effectiveStep >= step.stepNumber
                        ).length;
                        const isSelected = activeStep.stepNumber === step.stepNumber;
                        const allDoneForStep = completedStepJobs >= series.jobs.length;

                        return (
                          <button
                            type="button"
                            role="tab"
                            aria-selected={isSelected}
                            key={step.stepNumber}
                            title={`${step.title} (${step.ilvl}) · ${completedStepJobs}/${series.jobs.length} reached`}
                            onClick={() =>
                              setSelectedStepBySeries((prev) => ({
                                ...prev,
                                [series.id]: step.stepNumber,
                              }))
                            }
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                              isSelected
                                ? isDarkMode
                                  ? 'bg-amber-500/15 border-amber-400/80 text-amber-100'
                                  : 'bg-amber-100 border-amber-500 text-amber-950 font-semibold'
                                : allDoneForStep
                                ? isDarkMode
                                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200 hover:border-emerald-400/65'
                                  : 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:border-emerald-400'
                                : isDarkMode
                                ? 'bg-[#0B101B] border-slate-800 text-slate-300 hover:border-amber-500/40 hover:text-white'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-amber-400'
                            }`}
                          >
                            <span
                              className={`font-semibold ${
                                isSelected
                                  ? isDarkMode
                                    ? 'text-amber-300'
                                    : 'text-amber-900'
                                  : ''
                              }`}
                            >
                              {step.stepNumber}. {step.shortTitle}
                            </span>
                            <span aria-hidden="true" className="opacity-50">
                              ·
                            </span>
                            <span
                              className={`font-mono tabular-nums text-[10px] ${
                                allDoneForStep
                                  ? isDarkMode
                                    ? 'text-emerald-300'
                                    : 'text-emerald-700'
                                  : isSelected
                                  ? isDarkMode
                                    ? 'text-amber-200/90'
                                    : 'text-amber-900'
                                  : isDarkMode
                                  ? 'text-slate-400'
                                  : 'text-slate-500'
                              }`}
                            >
                              {completedStepJobs}/{series.jobs.length}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Full-Width Active Step Inspector + Compact One-Time Unlock Pills */}
                    <div
                      className={`rounded-xl border overflow-hidden ${
                        isDarkMode ? 'bg-[#0B101B] border-slate-800' : 'bg-white border-slate-200'
                      }`}
                    >
                      <div
                        className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
                          isDarkMode ? 'bg-[#0E1422] border-slate-800' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold uppercase tracking-[0.1em] shrink-0 ${
                                isDarkMode
                                  ? 'bg-amber-500/15 border-amber-400/45 text-amber-300'
                                  : 'bg-amber-50 border-amber-200 text-amber-800'
                              }`}
                            >
                              Stage {activeStep.stepNumber}
                            </span>
                            <h3
                              className={`font-display text-sm sm:text-[15px] font-bold tracking-[0.03em] whitespace-normal break-words ${
                                isDarkMode ? 'text-white' : 'text-slate-900'
                              }`}
                            >
                              {activeStep.title}
                            </h3>
                            <span
                              className={`text-[11px] font-mono tabular-nums ${
                                jobsNeedingActiveStep.length === 0
                                  ? 'text-emerald-300'
                                  : isDarkMode
                                  ? 'text-amber-300'
                                  : 'text-amber-700'
                              }`}
                            >
                              ·{' '}
                              {jobsNeedingActiveStep.length === 0
                                ? 'Completed for all jobs'
                                : `${jobsNeedingActiveStep.length} / ${series.jobs.length} jobs still need this step`}
                            </span>
                          </div>

                          <p
                            className={`font-readable text-[13px] tracking-[0.01em] whitespace-normal break-words ${
                              isDarkMode ? 'text-slate-300' : 'text-slate-700'
                            }`}
                          >
                            {activeStep.description}
                          </p>
                        </div>

                        <div
                          className={`font-readable text-[12px] tracking-[0.01em] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border max-w-full ${
                            isDarkMode
                              ? 'bg-[#070A12] border-slate-800 text-slate-300'
                              : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          <MapPin className={`w-3.5 h-3.5 shrink-0 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`} />
                          <span className="whitespace-normal break-words">
                            {activeStep.npc} · {activeStep.location}
                          </span>
                        </div>
                      </div>

                      {activeStep.requirements.length === 0 ? (
                        <div
                          className={`font-readable px-4 py-3 text-[13px] tracking-[0.01em] ${
                            isDarkMode ? 'text-slate-300' : 'text-slate-700'
                          }`}
                        >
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
                          {activeStep.requirements.map((req) =>
                            renderRequirementRow(
                              req,
                              stepPlannerProj,
                              `${series.id}-step${activeStep.stepNumber}`,
                              req.needed,
                              {
                                remainingJobsForStep: jobsNeedingActiveStep.length,
                              }
                            )
                          )}
                        </div>
                      )}

                      {/* Compact One-Time Unlock Status Pills Row */}
                      {series.oneTimePrereqs.length > 0 && (
                        <div
                          className={`px-4 py-2.5 border-t flex flex-wrap items-center gap-2 ${
                            isDarkMode
                              ? 'border-slate-800 bg-[#070A12]/70'
                              : 'border-slate-200 bg-slate-50/80'
                          }`}
                        >
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] shrink-0 ${
                              isDarkMode ? 'text-slate-300' : 'text-slate-600'
                            }`}
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span>One-Time Unlocks:</span>
                          </span>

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
                            const firstReq = prereq.requirements[0];
                            const prereqReqSummary =
                              !isDone && prereq.requirements.length > 0
                                ? ` · ${prereq.requirements
                                    .map((r) => `${getOwnedCountForReq(r)}/${r.needed} ${r.name}`)
                                    .join(', ')}`
                                : '';

                            return (
                              <span
                                key={prereq.id}
                                title={`${prereq.title}: ${prereq.description}${prereqReqSummary}`}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium max-w-full ${
                                  isDone
                                    ? isDarkMode
                                      ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                                      : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                    : isDarkMode
                                    ? 'bg-[#0B101B] border-slate-700 text-slate-300'
                                    : 'bg-white border-slate-300 text-slate-700'
                                }`}
                              >
                                <CheckCircle2
                                  className={`w-3 h-3 shrink-0 ${
                                    isDone
                                      ? isDarkMode
                                        ? 'text-emerald-300'
                                        : 'text-emerald-600'
                                      : isDarkMode
                                      ? 'text-slate-500'
                                      : 'text-slate-400'
                                  }`}
                                />
                                <span className="whitespace-normal break-words">{prereq.title}</span>
                                <span
                                  className={`text-[10px] font-mono uppercase shrink-0 ${
                                    isDone
                                      ? isDarkMode
                                        ? 'text-emerald-300/90'
                                        : 'text-emerald-700'
                                      : isDarkMode
                                      ? 'text-amber-300'
                                      : 'text-amber-700'
                                  }`}
                                >
                                  {isDone
                                    ? 'Done'
                                    : firstReq
                                    ? `${getOwnedCountForReq(firstReq)}/${firstReq.needed}`
                                    : 'Pending'}
                                </span>
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Full-Width Compact Per-Job Relic Progress */}
                    <div
                      className={`rounded-xl border p-3.5 space-y-2.5 min-w-0 ${
                        isDarkMode ? 'bg-[#0B101B] border-slate-800' : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <strong
                          className={`uppercase tracking-[0.12em] text-[11px] ${
                            isDarkMode ? 'text-slate-200' : 'text-slate-900'
                          }`}
                        >
                          Per-Job Progress ({series.jobs.length})
                        </strong>
                        <span
                          className={`text-[10px] font-mono tabular-nums px-2 py-0.5 rounded border ${
                            isDarkMode
                              ? 'bg-[#070A12] border-slate-800 text-slate-300'
                              : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}
                        >
                          <span className="text-emerald-400">{stats.completedJobs} Done</span>
                          {' · '}
                          <span className={jobsNeedingActiveStep.length > 0 ? 'text-amber-300' : 'text-emerald-400'}>
                            {jobsNeedingActiveStep.length} Need S{activeStep.stepNumber}
                          </span>
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
                        {series.jobs.map((job) => {
                          const { effectiveStep, detectedStep, detectedWeapons } =
                            getEffectiveJobStep(
                              series,
                              job.code,
                              relicProgress,
                              detectedBySeries
                            );
                          const isJobFinished = effectiveStep >= series.totalSteps;
                          const needsActiveStep = effectiveStep < activeStep.stepNumber;
                          const primaryDetected = detectedWeapons[0];

                          return (
                            <div
                              key={job.code}
                              className={`relative p-2.5 gap-2 rounded-lg border flex flex-col justify-between transition-colors min-w-0 overflow-hidden ${
                                needsActiveStep
                                  ? isDarkMode
                                    ? 'bg-[#070A12] border-amber-500/45'
                                    : 'bg-amber-50/75 border-amber-400 ring-1 ring-amber-300/40'
                                  : isJobFinished
                                  ? isDarkMode
                                    ? 'bg-emerald-950/15 border-emerald-500/35'
                                    : 'bg-emerald-50/70 border-emerald-300'
                                  : isDarkMode
                                  ? 'bg-[#070A12] border-emerald-500/25'
                                  : 'bg-emerald-50/40 border-emerald-200'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {(() => {
                                  const starterMeta =
                                    series.id === 'dt-phantom'
                                      ? PHANTOM_STARTER_ICON_META[job.code]
                                      : RELIC_STARTER_ICON_META_BY_SERIES[series.id]?.[job.code];
                                  const starterFallbackIcon = starterMeta
                                    ? buildXivapiIconUrl(starterMeta.iconId) || undefined
                                    : undefined;
                                  return (
                                    <div className="w-8 h-8 rounded-[5px] overflow-hidden border border-slate-700 shrink-0">
                                      <FFXIVItemIcon
                                        icon={primaryDetected?.slot.item.icon || starterFallbackIcon}
                                        name={
                                          primaryDetected
                                            ? primaryDetected.slot.item.name
                                            : getStarterWeaponIconLookupName(job.baseWeaponName)
                                        }
                                        itemId={primaryDetected?.slot.itemId || starterMeta?.itemId}
                                        category={
                                          primaryDetected?.slot.item.category || 'Gear & Glamour'
                                        }
                                        flush
                                        roundedClassName="rounded-none"
                                        sizeClassName="w-full h-full"
                                      />
                                    </div>
                                  );
                                })()}

                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="flex items-start justify-between gap-1.5 text-xs min-w-0">
                                    <span
                                      className={`font-semibold leading-snug whitespace-normal ${
                                        isDarkMode ? 'text-slate-100' : 'text-slate-900'
                                      }`}
                                    >
                                      {job.name}
                                    </span>
                                    {isJobFinished ? (
                                      <span className="inline-flex items-center gap-0.5 px-1 py-[1px] rounded-[3px] border text-[8px] uppercase tracking-[0.05em] font-bold bg-emerald-500/15 border-emerald-500/45 text-emerald-300 shrink-0">
                                        <Award className="w-2.5 h-2.5 text-emerald-300" />
                                        <span>Done</span>
                                      </span>
                                    ) : needsActiveStep ? (
                                      <span
                                        className={`px-1 py-[1px] rounded-[3px] border text-[8px] font-mono font-bold uppercase tracking-[0.04em] shrink-0 ${
                                          isDarkMode
                                            ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                                            : 'bg-amber-100 border-amber-300 text-amber-800'
                                        }`}
                                      >
                                        Needs S{activeStep.stepNumber}
                                      </span>
                                    ) : null}
                                  </div>

                                  <div
                                    className={`text-[10px] leading-tight min-w-0 ${
                                      isDarkMode ? 'text-slate-400' : 'text-slate-500'
                                    }`}
                                  >
                                    {primaryDetected ? (
                                      <button
                                        type="button"
                                        title={`${primaryDetected.slot.item.name} (${primaryDetected.locationLabel})`}
                                        onClick={() =>
                                          onSelectItem(
                                            primaryDetected.slot.item,
                                            primaryDetected.slot
                                          )
                                        }
                                        className={`block w-full text-left truncate cursor-pointer transition-colors ${
                                          isDarkMode
                                            ? 'text-emerald-300/90 hover:text-emerald-200 hover:underline'
                                            : 'text-emerald-700 hover:underline'
                                        }`}
                                      >
                                        {primaryDetected.slot.item.name}
                                      </button>
                                    ) : (
                                      <span
                                        title={`${job.baseWeaponName} → ${job.finalWeaponName}`}
                                        className="block truncate"
                                      >
                                        {job.baseWeaponName}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Compact Stage Pips 1..N (Emerald = Owned/Completed, Amber = Active Selected Step Needed) */}
                              <div className="flex items-center gap-0.5 select-none">
                                {series.steps.map((s) => {
                                  const isReached = effectiveStep >= s.stepNumber;
                                  const isAutoLocked = detectedStep >= s.stepNumber;
                                  const isMissingSelectedPip =
                                    needsActiveStep && s.stepNumber === activeStep.stepNumber;
                                  return (
                                    <div
                                      key={s.stepNumber}
                                      title={`${job.name} Step ${s.stepNumber}: ${s.shortTitle}${
                                        isAutoLocked ? ' (In storage)' : ''
                                      }`}
                                      className={`flex-1 min-w-0 py-[2px] rounded-[3px] text-[9.5px] font-mono tabular-nums font-bold text-center border ${
                                        isReached
                                          ? isDarkMode
                                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                                            : 'bg-emerald-600 border-emerald-600 text-white'
                                          : isMissingSelectedPip
                                          ? isDarkMode
                                            ? 'bg-amber-500/20 border-amber-400/80 text-amber-300'
                                            : 'bg-amber-100 border-amber-500 text-amber-900'
                                          : isDarkMode
                                          ? 'bg-[#0B101B] border-slate-800 text-slate-500'
                                          : 'bg-white border-slate-200 text-slate-400'
                                      }`}
                                    >
                                      {s.stepNumber}
                                    </div>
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
              <div className={`text-[11px] font-bold uppercase tracking-[0.16em] flex items-center gap-1.5 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                <Hammer className={`w-3.5 h-3.5 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`} />
                <span>11 Crafter &amp; Gatherer Jobs · Step-by-Step Progression</span>
              </div>
              <h2 className={`font-display text-lg font-bold tracking-[0.04em] ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                Crafter &amp; Gatherer Relic Series Trackers
              </h2>
            </div>
            <span
              className={`text-xs font-mono tabular-nums px-2.5 py-1 rounded-lg border ${
                isDarkMode
                  ? 'bg-[#0B101B] border-slate-800 text-slate-300'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              {dohDolSummary.done} / {dohDolSummary.max} Tools Finalized
            </span>
          </div>

          {filteredPartialTools.length > 0 && (
            <div
              id="relic-incomplete-tools-panel"
              className={`rounded-2xl border overflow-hidden transition-colors ${
                isDarkMode
                  ? showPartialToolsPanel
                    ? 'bg-[#0B101B]/95 border-amber-500/45'
                    : 'bg-[#0B101B]/95 border-slate-800/90 hover:border-amber-500/35'
                  : 'bg-white border-slate-200'
              }`}
            >
              <button
                type="button"
                aria-expanded={showPartialToolsPanel}
                onClick={() => setShowPartialToolsPanel((prev) => !prev)}
                className={`w-full px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
                  isDarkMode ? 'hover:bg-[#0E1422]' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Hammer className={`w-4 h-4 shrink-0 ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`} />
                  <strong className={`font-display tracking-[0.04em] ${isDarkMode ? 'text-white uppercase' : 'text-slate-900'}`}>
                    Partial Relic Tools in Storage
                  </strong>
                  <span aria-hidden="true" className={isDarkMode ? 'text-slate-600' : 'text-slate-400'}>·</span>
                  <span className={`font-mono tabular-nums px-2 py-0.5 rounded border text-[11px] font-semibold ${
                    isDarkMode
                      ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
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
                          ? 'rotate-180 text-amber-400'
                          : 'rotate-180 text-amber-600'
                        : isDarkMode
                        ? 'text-slate-500'
                        : 'text-slate-500'
                    }`}
                  />
                </div>
              </button>

              {showPartialToolsPanel && (
                <div
                  className={`p-4 border-t grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 ${
                    isDarkMode ? 'border-slate-800 bg-[#070A12]/55' : 'border-slate-200'
                  }`}
                >
                  {filteredPartialTools.map(({ slot, info, locationLabel }) => {
                    const matchedSeries = DOH_DOL_RELIC_SERIES.find(
                      (s) => s.id === info.seriesId
                    );
                    const cardSubtitle = formatRelicCardSubtitle(
                      info.jobName,
                      info.stepName,
                      info.seriesTitle
                    );
                    const cleanNextStep = stripItemLevelParens(info.nextStepName);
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
                        className={`group relative p-4 rounded-xl border cursor-pointer transition-colors flex flex-col justify-between gap-3 min-w-0 overflow-hidden ${
                          isDarkMode
                            ? 'bg-[#070A12]/90 border-slate-800 hover:border-amber-500/35'
                            : 'bg-white border-slate-200 hover:border-amber-400'
                        }`}
                      >
                        {/* Top Row: High-Res 60x60 Edge-to-Edge Icon Frame + Full Tool Name + Deduplicated Subtitle + ilvl Badge */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3.5 min-w-0 flex-1">
                            <div
                              className={`relative w-[60px] h-[60px] border rounded-lg overflow-hidden shrink-0 transition-colors duration-200 ${
                                isDarkMode
                                  ? 'border-slate-700 group-hover:border-amber-400/70'
                                  : 'border-slate-200 group-hover:border-amber-400'
                              }`}
                            >
                              <FFXIVItemIcon
                                icon={slot.item.icon}
                                name={slot.item.name}
                                itemId={slot.itemId}
                                category={slot.item.category}
                                flush
                                roundedClassName="rounded-none"
                                sizeClassName="w-full h-full"
                              />
                            </div>
                            <div className="min-w-0 flex-1 space-y-1 pt-0.5">
                              <div
                                className={`text-[13px] sm:text-sm font-bold leading-snug whitespace-normal break-words transition-colors ${
                                  isDarkMode ? 'text-white group-hover:text-amber-300' : 'text-slate-900'
                                }`}
                              >
                                {slot.item.name}
                              </div>
                              <div
                                className={`text-[11px] font-medium leading-snug whitespace-normal break-words ${
                                  isDarkMode ? 'text-amber-300' : 'text-amber-700'
                                }`}
                              >
                                {cardSubtitle}
                              </div>
                            </div>
                          </div>

                          {shouldShowItemLevel(slot.item.itemLevel, slot.item.category, slot.item.name) && (
                            <span
                              className={`text-[10px] font-mono tabular-nums font-bold px-2 py-0.5 rounded border whitespace-nowrap shrink-0 ${
                                isDarkMode
                                  ? 'bg-[#0B101B] text-slate-300 border-slate-700'
                                  : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              ilvl {slot.item.itemLevel}
                            </span>
                          )}
                        </div>

                        {/* Middle Row: Stage Step Readout + Interactive Glowing Progression Pips */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span
                              className={`text-[10px] uppercase tracking-[0.12em] font-semibold ${
                                isDarkMode ? 'text-slate-400' : 'text-slate-500'
                              }`}
                            >
                              Stage Progress
                            </span>
                            <span
                              className={`font-mono tabular-nums text-[10px] font-bold shrink-0 ${
                                isDarkMode ? 'text-slate-200' : 'text-amber-700'
                              }`}
                            >
                              Step {info.step}/{info.totalSteps}
                            </span>
                          </div>

                          <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5">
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
                                  className={`flex-1 min-w-[22px] py-0.5 rounded text-[10px] font-mono tabular-nums font-bold text-center border transition-colors cursor-pointer ${
                                    isReached
                                      ? isDarkMode
                                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 hover:border-emerald-400'
                                        : 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
                                      : isDarkMode
                                      ? 'bg-[#0B101B] border-slate-800 text-slate-500 hover:border-amber-500/45 hover:text-slate-200'
                                      : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-amber-400'
                                  }`}
                                >
                                  {stepNum}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Bottom Row: Clean Next Stage + Storage Location Badge */}
                        <div
                          className={`flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t ${
                            isDarkMode ? 'border-slate-800' : 'border-slate-200/80'
                          }`}
                        >
                          <div
                            className={`text-[11px] font-medium whitespace-normal break-words flex-1 min-w-[140px] ${
                              isDarkMode ? 'text-amber-300' : 'text-amber-700'
                            }`}
                          >
                            Next: {cleanNextStep || 'Final Stage'}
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
                const activeStepNum =
                  selectedStepByDohDol[series.id] ?? series.steps[0]?.stepNumber ?? 1;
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
                    id={`dohdol-series-${series.id}`}
                    className={`rounded-2xl border overflow-hidden transition-colors ${
                      isDarkMode
                        ? isSeriesComplete
                          ? 'bg-[#0B101B]/95 border-emerald-500/35'
                          : !isCollapsed
                          ? 'bg-[#0B101B]/95 border-amber-500/45'
                          : 'bg-[#0B101B]/95 border-slate-800/90 hover:border-amber-500/35'
                        : isSeriesComplete
                        ? 'bg-white border-emerald-300'
                        : 'bg-white border-slate-200 hover:border-amber-300'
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
                      className={`w-full px-5 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-left transition-colors cursor-pointer ${
                        isDarkMode
                          ? !isCollapsed
                            ? 'bg-[#0E1422]'
                            : 'hover:bg-[#0E1422]'
                          : !isCollapsed
                          ? 'bg-slate-50'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="space-y-2 min-w-0 flex-1">
                        {/* Clean Architectural Metadata Line with Subtle Expansion Pill */}
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider ${
                              isDarkMode
                                ? 'bg-amber-500/15 border-amber-400/35 text-amber-300'
                                : 'bg-amber-50 border-amber-200 text-amber-800'
                            }`}
                          >
                            {series.expansion}
                          </span>
                          <span className={`font-mono tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-amber-800'}`}>
                            Patch {series.patchRange}
                          </span>
                          <span aria-hidden="true" className={isDarkMode ? 'text-slate-600' : 'text-slate-400'}>·</span>
                          <span className={`font-mono tabular-nums font-medium ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>
                            {series.ilvlRange}
                          </span>
                          <span aria-hidden="true" className={isDarkMode ? 'text-slate-600' : 'text-slate-400'}>·</span>
                          <span className={`inline-flex items-center gap-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                            <MapPin className={`w-3 h-3 shrink-0 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`} />
                            <span className="whitespace-normal break-words">
                              {series.primaryNpc} ({series.hubLocation})
                            </span>
                          </span>
                        </div>

                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <h3
                            className={`font-display text-base sm:text-lg font-bold tracking-[0.03em] ${
                              isDarkMode ? 'text-white' : 'text-slate-900'
                            }`}
                          >
                            {series.title}
                          </h3>
                          <span className={`font-readable text-[13px] tracking-[0.01em] whitespace-normal break-words ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                            {series.subtitle}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between lg:justify-end gap-3.5 w-full lg:w-auto shrink-0">
                        <div className="w-full sm:w-[310px] sm:shrink-0 text-right font-mono tabular-nums space-y-1.5">
                          <div className="text-[11px] font-bold flex flex-wrap justify-end items-center gap-1.5 tabular-nums">
                            {isSeriesComplete && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] uppercase tracking-[0.08em] bg-emerald-500/15 border-emerald-500/40 text-emerald-300">
                                <Award className="w-3 h-3 text-emerald-300" />
                                <span>Finalized</span>
                              </span>
                            )}
                            <span className={isSeriesComplete ? 'text-emerald-300' : isDarkMode ? 'text-white' : 'text-slate-900'}>
                              <span className="tabular-nums">{completedJobs} / {DOH_DOL_JOBS.length}</span> Tools
                            </span>
                            <span className={`font-normal ${isDarkMode ? 'text-slate-600' : 'text-slate-400'}`}>
                              ·
                            </span>
                            <span className={`font-semibold tabular-nums ${isDarkMode ? 'text-amber-300' : 'text-slate-500'}`}>
                              {overallPercent}% Step Progress
                            </span>
                          </div>
                          <div
                            className={`w-full h-2 rounded-full overflow-hidden border ${
                              isDarkMode
                                ? 'bg-[#070A12] border-slate-800'
                                : 'bg-slate-200 border-slate-300'
                            }`}
                          >
                            <div
                              className={`h-full transition-all duration-200 ${
                                isSeriesComplete
                                  ? 'bg-emerald-400'
                                  : 'bg-amber-400'
                              }`}
                              style={{ width: `${overallPercent}%` }}
                            />
                          </div>
                        </div>

                        <ChevronDown
                          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                            !isCollapsed
                              ? isDarkMode
                                ? 'rotate-180 text-amber-400'
                                : 'rotate-180 text-amber-600'
                              : isDarkMode
                              ? 'text-slate-500'
                              : 'text-slate-500'
                          }`}
                        />
                      </div>
                    </button>

                    {!isCollapsed && (
                      <div
                        className={`p-4 sm:p-5 space-y-4 border-t ${
                          isDarkMode ? 'bg-[#070A12]/55 border-slate-800/80' : 'bg-slate-50/70 border-slate-200'
                        }`}
                      >
                        {/* Compact Horizontal Step Bar */}
                        <div
                          className="flex flex-wrap items-center gap-1.5"
                          role="tablist"
                          aria-label={`${series.title} tool progression steps`}
                        >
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
                            const allDoneStep = doneCount >= DOH_DOL_JOBS.length;

                            return (
                              <button
                                type="button"
                                role="tab"
                                aria-selected={isSelected}
                                key={step.stepNumber}
                                title={`${step.title} (${step.ilvl}) · ${doneCount}/${DOH_DOL_JOBS.length} reached`}
                                onClick={() =>
                                  setSelectedStepByDohDol((prev) => ({
                                    ...prev,
                                    [series.id]: step.stepNumber,
                                  }))
                                }
                                className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                                  isSelected
                                    ? isDarkMode
                                      ? 'bg-amber-500/15 border-amber-400/80 text-amber-100'
                                      : 'bg-amber-100 border-amber-500 text-amber-950 font-semibold'
                                    : allDoneStep
                                    ? isDarkMode
                                      ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200 hover:border-emerald-400/65'
                                      : 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:border-emerald-400'
                                    : isDarkMode
                                    ? 'bg-[#0B101B] border-slate-800 text-slate-300 hover:border-amber-500/40 hover:text-white'
                                    : 'bg-white border-slate-200 text-slate-700 hover:border-amber-400'
                                }`}
                              >
                                <span
                                  className={`font-semibold ${
                                    isSelected
                                      ? isDarkMode
                                        ? 'text-amber-300'
                                        : 'text-amber-900'
                                      : ''
                                  }`}
                                >
                                  {step.stepNumber}. {step.shortTitle}
                                </span>
                                <span aria-hidden="true" className="opacity-50">
                                  ·
                                </span>
                                <span
                                  className={`font-mono tabular-nums text-[10px] ${
                                    allDoneStep
                                      ? isDarkMode
                                        ? 'text-emerald-300'
                                        : 'text-emerald-700'
                                      : isSelected
                                      ? isDarkMode
                                        ? 'text-amber-200/90'
                                        : 'text-amber-900'
                                      : isDarkMode
                                      ? 'text-slate-400'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  {doneCount}/{DOH_DOL_JOBS.length}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Full-Width Active Step Inspector */}
                        <div
                          className={`rounded-xl border overflow-hidden ${
                            isDarkMode ? 'bg-[#0B101B] border-slate-800' : 'bg-white border-slate-200'
                          }`}
                        >
                          <div
                            className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
                              isDarkMode ? 'bg-[#0E1422] border-slate-800' : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            <div className="space-y-1 min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold uppercase tracking-[0.1em] shrink-0 ${
                                    isDarkMode
                                      ? 'bg-amber-500/15 border-amber-400/45 text-amber-300'
                                      : 'bg-amber-50 border-amber-200 text-amber-800'
                                  }`}
                                >
                                  Stage {activeStep.stepNumber}
                                </span>
                                <h4
                                  className={`font-display text-sm sm:text-[15px] font-bold tracking-[0.03em] whitespace-normal break-words ${
                                    isDarkMode ? 'text-white' : 'text-slate-900'
                                  }`}
                                >
                                  {activeStep.title}
                                </h4>
                                <span
                                  className={`text-[11px] font-mono tabular-nums ${
                                    jobsNeedingStep.length === 0
                                      ? 'text-emerald-300'
                                      : isDarkMode
                                      ? 'text-amber-300'
                                      : 'text-amber-700'
                                  }`}
                                >
                                  ·{' '}
                                  {jobsNeedingStep.length === 0
                                    ? 'Completed for all 11 DoH/DoL jobs'
                                    : `${jobsNeedingStep.length} / ${DOH_DOL_JOBS.length} jobs still need this step`}
                                </span>
                              </div>

                              <p
                                className={`font-readable text-[13px] tracking-[0.01em] whitespace-normal break-words ${
                                  isDarkMode ? 'text-slate-300' : 'text-slate-700'
                                }`}
                              >
                                {activeStep.description}
                              </p>
                            </div>

                            <div
                              className={`font-readable text-[12px] tracking-[0.01em] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border max-w-full ${
                                isDarkMode
                                  ? 'bg-[#070A12] border-slate-800 text-slate-300'
                                  : 'bg-white border-slate-200 text-slate-700'
                              }`}
                            >
                              <MapPin className={`w-3.5 h-3.5 shrink-0 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`} />
                              <span className="whitespace-normal break-words">
                                {activeStep.npc} · {activeStep.location}
                              </span>
                            </div>
                          </div>

                          {activeStep.requirements.length === 0 ? (
                            <div
                              className={`font-readable px-4 py-3 text-[13px] tracking-[0.01em] ${
                                isDarkMode ? 'text-slate-300' : 'text-slate-700'
                              }`}
                            >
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

                                return renderRequirementRow(
                                  req,
                                  stepPlannerProj,
                                  `${series.id}-s${activeStep.stepNumber}`,
                                  req.needed,
                                  {
                                    remainingJobsForStep: jobsNeedingStep.length,
                                    overrideOwned: ownedInfo,
                                    overrideSlotKey: `dohdol-req-${series.id}-s${activeStep.stepNumber}-r${rIdx}`,
                                  }
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Full-Width Compact Per-Job Tool Progress */}
                        <div
                          className={`rounded-xl border p-3.5 space-y-2.5 min-w-0 ${
                            isDarkMode ? 'bg-[#0B101B] border-slate-800' : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <strong
                              className={`uppercase tracking-[0.12em] text-[11px] ${
                                isDarkMode ? 'text-slate-200' : 'text-slate-900'
                              }`}
                            >
                              Per-Job Tool Progress ({DOH_DOL_JOBS.length})
                            </strong>
                            <span
                              className={`text-[10px] font-mono tabular-nums px-2 py-0.5 rounded border ${
                                isDarkMode
                                  ? 'bg-[#070A12] border-slate-800 text-slate-300'
                                  : 'bg-slate-50 border-slate-200 text-slate-600'
                              }`}
                            >
                              <span className="text-emerald-400">{completedJobs} Done</span>
                              {' · '}
                              <span className={jobsNeedingStep.length > 0 ? 'text-amber-300' : 'text-emerald-400'}>
                                {jobsNeedingStep.length} Need S{activeStep.stepNumber}
                              </span>
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
                            {DOH_DOL_JOBS.map((job) => {
                              const { effectiveStep, detectedStep, detectedTools } =
                                getEffectiveDohDolStep(
                                  series,
                                  job.code,
                                  completionistProgress.dohDolToolSteps,
                                  detectedDohDolBySeries
                                );
                              const isJobFinished = effectiveStep >= series.totalSteps;
                              const needsActiveStep = effectiveStep < activeStep.stepNumber;
                              const primaryDetected = detectedTools[0];

                              return (
                                <div
                                  key={job.code}
                                  className={`relative p-2.5 gap-2 rounded-lg border flex flex-col justify-between transition-colors min-w-0 overflow-hidden ${
                                    needsActiveStep
                                      ? isDarkMode
                                        ? 'bg-[#070A12] border-amber-500/45'
                                        : 'bg-amber-50/75 border-amber-400 ring-1 ring-amber-300/40'
                                      : isJobFinished
                                      ? isDarkMode
                                        ? 'bg-emerald-950/15 border-emerald-500/35'
                                        : 'bg-emerald-50/70 border-emerald-300'
                                      : isDarkMode
                                      ? 'bg-[#070A12] border-emerald-500/25'
                                      : 'bg-emerald-50/40 border-emerald-200'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    {(() => {
                                      const toolStarterMeta =
                                        RELIC_STARTER_ICON_META_BY_SERIES[series.id]?.[job.code];
                                      const toolFallbackIcon = toolStarterMeta
                                        ? buildXivapiIconUrl(toolStarterMeta.iconId) || undefined
                                        : undefined;
                                      return (
                                        <div className="w-8 h-8 rounded-[5px] overflow-hidden border border-slate-700 shrink-0">
                                          <FFXIVItemIcon
                                            icon={
                                              primaryDetected?.slot.item.icon || toolFallbackIcon
                                            }
                                            name={
                                              primaryDetected
                                                ? primaryDetected.slot.item.name
                                                : getBaseDohDolToolName(series.id, job)
                                            }
                                            itemId={
                                              primaryDetected?.slot.itemId ||
                                              toolStarterMeta?.itemId
                                            }
                                            category={
                                              primaryDetected?.slot.item.category ||
                                              'Gear & Glamour'
                                            }
                                            flush
                                            roundedClassName="rounded-none"
                                            sizeClassName="w-full h-full"
                                          />
                                        </div>
                                      );
                                    })()}

                                    <div className="min-w-0 flex-1 space-y-0.5">
                                      <div className="flex items-start justify-between gap-1.5 text-xs min-w-0">
                                        <span
                                          className={`font-semibold leading-snug whitespace-normal ${
                                            isDarkMode ? 'text-slate-100' : 'text-slate-900'
                                          }`}
                                        >
                                          {job.name}
                                        </span>
                                        {isJobFinished ? (
                                          <span className="inline-flex items-center gap-0.5 px-1 py-[1px] rounded-[3px] border text-[8px] uppercase tracking-[0.05em] font-bold bg-emerald-500/15 border-emerald-500/45 text-emerald-300 shrink-0">
                                            <Award className="w-2.5 h-2.5 text-emerald-300" />
                                            <span>Done</span>
                                          </span>
                                        ) : needsActiveStep ? (
                                          <span
                                            className={`px-1 py-[1px] rounded-[3px] border text-[8px] font-mono font-bold uppercase tracking-[0.04em] shrink-0 ${
                                              isDarkMode
                                                ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                                                : 'bg-amber-100 border-amber-300 text-amber-800'
                                            }`}
                                          >
                                            Needs S{activeStep.stepNumber}
                                          </span>
                                        ) : null}
                                      </div>

                                      <div
                                        className={`text-[10px] leading-tight min-w-0 ${
                                          isDarkMode ? 'text-slate-400' : 'text-slate-500'
                                        }`}
                                      >
                                        {primaryDetected ? (
                                          <button
                                            type="button"
                                            title={`${primaryDetected.slot.item.name} (${primaryDetected.locationLabel})`}
                                            onClick={() =>
                                              onSelectItem(
                                                primaryDetected.slot.item,
                                                primaryDetected.slot
                                              )
                                            }
                                            className={`block w-full text-left truncate cursor-pointer transition-colors ${
                                              isDarkMode
                                                ? 'text-emerald-300/90 hover:text-emerald-200 hover:underline'
                                                : 'text-emerald-700 hover:underline'
                                            }`}
                                          >
                                            {primaryDetected.slot.item.name}
                                          </button>
                                        ) : (
                                          <span
                                            title={`Primary Tool: ${job.toolLabel}`}
                                            className="block truncate"
                                          >
                                            Primary Tool: {job.toolLabel}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-0.5 select-none">
                                    {series.steps.map((s) => {
                                      const isReached = effectiveStep >= s.stepNumber;
                                      const isAutoLocked = detectedStep >= s.stepNumber;
                                      const isMissingSelectedPip =
                                        needsActiveStep && s.stepNumber === activeStep.stepNumber;
                                      return (
                                        <div
                                          key={s.stepNumber}
                                          title={`${job.name} Step ${s.stepNumber}: ${s.shortTitle}${
                                            isAutoLocked ? ' (In storage)' : ''
                                          }`}
                                          className={`flex-1 min-w-0 py-[2px] rounded-[3px] text-[9.5px] font-mono tabular-nums font-bold text-center border ${
                                            isReached
                                              ? isDarkMode
                                                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                                                : 'bg-emerald-600 border-emerald-600 text-white'
                                              : isMissingSelectedPip
                                              ? isDarkMode
                                                ? 'bg-amber-500/20 border-amber-400/80 text-amber-300'
                                                : 'bg-amber-100 border-amber-500 text-amber-900'
                                              : isDarkMode
                                              ? 'bg-[#0B101B] border-slate-800 text-slate-500'
                                              : 'bg-white border-slate-200 text-slate-400'
                                          }`}
                                        >
                                          {s.stepNumber}
                                        </div>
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
            className={`rounded-2xl border p-12 text-center space-y-2 ${
              isDarkMode
                ? 'bg-[#0B101B]/95 border-slate-800/90 text-slate-400'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <Info className="w-8 h-8 mx-auto text-amber-400" />
            <h3 className={`font-display font-bold text-base tracking-[0.04em] ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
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
