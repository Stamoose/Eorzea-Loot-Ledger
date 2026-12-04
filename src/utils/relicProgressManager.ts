import {
  EXPANSION_ORDER,
  RELIC_SERIES_CATALOG,
  RelicSeriesDefinition,
  findRelicUsagesForItem,
} from '../data/relicSeriesData';
import { findRaidCurrencyByItemIdOrName } from '../data/raidGearData';
import { isTurnInComplete, RaidOwnershipIndex } from './raidProgressManager';
import { InventorySlot } from '../types/ffxiv';
import { formatSlotLocationLabel } from './locationHelper';
import {
  identifyRelicTool,
  identifyRelicWeapon,
  JOB_NAME_TO_CODE,
  RelicToolInfo,
  RelicWeaponInfo,
} from './relicWeaponData';
import { isRelicMaterialByName } from './itemClassificationHelper';

const STORAGE_KEY_TRACKED = 'ffxiv_tracked_projects_v3';
const STORAGE_KEY_COMPLETED = 'ffxiv_completed_projects_v3';
const STORAGE_KEY_RELIC_PROGRESS = 'ffxiv_relic_series_progress_v1';

export interface SafeDiscardStatus {
  isSafe: boolean;
  projectName?: string;
  reason?: string;
}

export interface RelicSeriesProgressState {
  // seriesId -> jobCode -> manually recorded highest step completed (0..totalSteps)
  jobSteps: Record<string, Record<string, number>>;
  // one-time prerequisite IDs marked complete by the player
  completedOneTimePrereqs: string[];
  // one-time prerequisite IDs explicitly dismissed/unchecked by the player despite auto-verification
  dismissedOneTimePrereqs?: string[];
}

export interface DetectedJobWeapon {
  slot: InventorySlot;
  info: RelicWeaponInfo;
  locationLabel: string;
}

export function loadTrackedProjectIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TRACKED);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback
  }
  return [];
}

export function saveTrackedProjectIds(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_TRACKED, JSON.stringify(ids));
  } catch (e) {
    console.error('Failed to save tracked projects:', e);
  }
}

export function loadCompletedProjectIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_COMPLETED);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback
  }
  return [];
}

export function saveCompletedProjectIds(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_COMPLETED, JSON.stringify(ids));
    window.dispatchEvent(new CustomEvent('ffxiv_projects_updated', { detail: { completedIds: ids } }));
  } catch (e) {
    console.error('Failed to save completed projects:', e);
  }
}

export function loadRelicSeriesProgress(): RelicSeriesProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_RELIC_PROGRESS);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        jobSteps: {},
        completedOneTimePrereqs: Array.isArray(parsed?.completedOneTimePrereqs)
          ? parsed.completedOneTimePrereqs
          : [],
        dismissedOneTimePrereqs: Array.isArray(parsed?.dismissedOneTimePrereqs)
          ? parsed.dismissedOneTimePrereqs
          : [],
      };
    }
  } catch {
    // fallback
  }
  return { jobSteps: {}, completedOneTimePrereqs: [], dismissedOneTimePrereqs: [] };
}

export function saveRelicSeriesProgress(state: RelicSeriesProgressState): void {
  try {
    const sanitized: RelicSeriesProgressState = {
      jobSteps: {},
      completedOneTimePrereqs: Array.isArray(state.completedOneTimePrereqs)
        ? state.completedOneTimePrereqs
        : [],
      dismissedOneTimePrereqs: Array.isArray(state.dismissedOneTimePrereqs)
        ? state.dismissedOneTimePrereqs
        : [],
    };
    localStorage.setItem(STORAGE_KEY_RELIC_PROGRESS, JSON.stringify(sanitized));
    window.dispatchEvent(new CustomEvent('ffxiv_projects_updated', { detail: { relicProgress: sanitized } }));
  } catch (e) {
    console.error('Failed to save relic series progress:', e);
  }
}

function loadCachedSyncedQuestIdsSet(): Set<number> {
  const set = new Set<number>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith('ffxiv_synced_quests_v1:')) continue;
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.completedQuestIds)) {
        for (const id of parsed.completedQuestIds) {
          const n = Math.floor(Number(id));
          if (Number.isFinite(n) && n > 0) set.add(n);
        }
      }
    }
  } catch {
    // ignore storage read error
  }
  return set;
}

/**
 * Scans inventory across Bags, Chocobo Saddlebag, Retainers, Armoury Chest, Glamour Dresser, and Armoire
 * for non-replica relic weapons to infer per-job current relic step.
 */
export function detectSeriesJobWeapons(
  inventory: InventorySlot[]
): Record<string, Record<string, DetectedJobWeapon[]>> {
  const result: Record<string, Record<string, DetectedJobWeapon[]>> = {};

  for (const slot of inventory) {
    if (!slot || !slot.item?.name) continue;
    if (isRelicMaterialByName(slot.item.name) || slot.item.category === 'Relic Weapon Material' || slot.item.category === 'Food & Tincture') {
      continue;
    }
    const info = identifyRelicWeapon(slot.item.name);
    if (!info || info.isReplica) continue;

    const series = RELIC_SERIES_CATALOG.find((s) => s.weaponSeriesKey === info.series);
    if (!series) continue;

    const jobCode = JOB_NAME_TO_CODE[info.baseJob];
    if (!jobCode) continue;

    const formattedLabel = formatSlotLocationLabel(slot);
    const locationLabel = formattedLabel.startsWith('Retainer: ')
      ? formattedLabel.slice('Retainer: '.length)
      : formattedLabel;

    if (!result[series.id]) result[series.id] = {};
    if (!result[series.id][jobCode]) result[series.id][jobCode] = [];
    result[series.id][jobCode].push({ slot, info, locationLabel });
  }

  return result;
}

export interface DetectedPartialRelicTool {
  slot: InventorySlot;
  info: RelicToolInfo;
  locationLabel: string;
}

/**
 * Scans upgradeable storage (Armoury Chest, Bags, Chocobo Saddlebag, Retainers)
 * for non-final, non-replica Crafter & Gatherer (DoH/DoL) relic tools.
 */
export function detectPartialRelicTools(inventory: InventorySlot[]): DetectedPartialRelicTool[] {
  const detected: DetectedPartialRelicTool[] = [];

  for (const slot of inventory) {
    if (!slot || !slot.item?.name) continue;
    if (slot.location === 'glamour_dresser' || slot.location === 'armoire') continue;
    if (
      isRelicMaterialByName(slot.item.name) ||
      slot.item.category === 'Relic Weapon Material' ||
      slot.item.category === 'Food & Tincture' ||
      slot.item.category === 'Crafting Material'
    ) {
      continue;
    }

    const info = identifyRelicTool(slot.item.name);
    if (!info || info.isComplete || info.isReplica) continue;

    const locationLabel = formatSlotLocationLabel(slot);
    detected.push({ slot, info, locationLabel });
  }

  return detected.sort(
    (a, b) => EXPANSION_ORDER.indexOf(a.info.expansion) - EXPANSION_ORDER.indexOf(b.info.expansion)
  );
}

export function getEffectiveJobStep(
  series: RelicSeriesDefinition,
  jobCode: string,
  _progress: RelicSeriesProgressState,
  detectedBySeries?: Record<string, Record<string, DetectedJobWeapon[]>>
): {
  effectiveStep: number;
  manualStep: number;
  detectedStep: number;
  detectedWeapons: DetectedJobWeapon[];
} {
  const detectedWeapons = detectedBySeries?.[series.id]?.[jobCode] || [];
  const detectedStep = detectedWeapons.reduce((max, w) => Math.max(max, w.info.step), 0);
  return {
    effectiveStep: Math.min(series.totalSteps, detectedStep),
    manualStep: 0,
    detectedStep,
    detectedWeapons,
  };
}

export interface OneTimePrereqEvaluation {
  completed: boolean;
  autoVerified: boolean;
  reason?: 'manual' | 'quest' | 'weapon';
}

export function evaluateOneTimePrereqStatus(
  series: RelicSeriesDefinition,
  prereqId: string,
  prereqProjectId: string,
  unlocksStep: number,
  progress: RelicSeriesProgressState,
  completedIds: string[],
  detectedBySeries?: Record<string, Record<string, DetectedJobWeapon[]>>,
  completedQuestIds?: Set<number>,
  prereqQuestIds?: number[]
): OneTimePrereqEvaluation {
  if (progress.dismissedOneTimePrereqs?.includes(prereqId)) {
    return { completed: false, autoVerified: false };
  }
  if (progress.completedOneTimePrereqs.includes(prereqId) || completedIds.includes(prereqProjectId)) {
    return { completed: true, autoVerified: false, reason: 'manual' };
  }
  if (prereqQuestIds && prereqQuestIds.length > 0 && completedQuestIds && completedQuestIds.size > 0) {
    if (prereqQuestIds.some((qid) => completedQuestIds.has(qid))) {
      return { completed: true, autoVerified: true, reason: 'quest' };
    }
  }
  // If any job has already reached or passed unlocksStep, that one-time unlock quest was already cleared on this character.
  const anyJobPassed = series.jobs.some(
    (j) => getEffectiveJobStep(series, j.code, progress, detectedBySeries).effectiveStep >= unlocksStep
  );
  if (anyJobPassed) {
    return { completed: true, autoVerified: true, reason: 'weapon' };
  }
  return { completed: false, autoVerified: false };
}

export function isOneTimePrereqCompleted(
  series: RelicSeriesDefinition,
  prereqId: string,
  prereqProjectId: string,
  unlocksStep: number,
  progress: RelicSeriesProgressState,
  completedIds: string[],
  detectedBySeries?: Record<string, Record<string, DetectedJobWeapon[]>>,
  completedQuestIds?: Set<number>,
  prereqQuestIds?: number[]
): boolean {
  return evaluateOneTimePrereqStatus(
    series,
    prereqId,
    prereqProjectId,
    unlocksStep,
    progress,
    completedIds,
    detectedBySeries,
    completedQuestIds,
    prereqQuestIds
  ).completed;
}

/**
 * Checks if a specific item is genuinely safe to discard:
 * - For repeatable per-job relic materials (Scalepowder, Bleak/Lurid/Loathsome/Bitter Memories, Raw Emotion, Arcanite, Atmas, etc.),
 *   returns FALSE unless EVERY job in that expansion's relic series has completed that step!
 * - For one-time character unlock items (Demiatmas, Haunting/Vexatious Memories, Compact Axle/Spring),
 *   returns TRUE once that one-time unlock prerequisite is completed.
 */
export function checkItemSafeToDiscard(
  itemId: number,
  completedIds?: string[],
  relicProgress?: RelicSeriesProgressState,
  detectedBySeries?: Record<string, Record<string, DetectedJobWeapon[]>>,
  raidOwnershipIndex?: RaidOwnershipIndex,
  completedQuestIds?: Set<number>
): SafeDiscardStatus {
  const completed = completedIds || loadCompletedProjectIds();
  const progress = relicProgress || loadRelicSeriesProgress();
  const resolvedQuests = completedQuestIds || loadCachedSyncedQuestIdsSet();

  const { repeatableSteps, oneTimePrereqs } = findRelicUsagesForItem(itemId);

  // 1. If the item is used by ANY repeatable per-job relic step, EVERY job in those series must finish that step
  if (repeatableSteps.length > 0) {
    let totalRemainingJobs = 0;
    for (const { series, step } of repeatableSteps) {
      const remainingJobs = series.jobs.filter(
        (job) => getEffectiveJobStep(series, job.code, progress, detectedBySeries).effectiveStep < step.stepNumber
      ).length;
      totalRemainingJobs += remainingJobs;
    }

    if (totalRemainingJobs > 0) {
      return { isSafe: false };
    }

    const first = repeatableSteps[0];
    return {
      isSafe: true,
      projectName: `${first.series.title} — ${first.step.title}`,
      reason: `All ${first.series.jobs.length}/${first.series.jobs.length} jobs in «${first.series.title}» have completed ${first.step.shortTitle}. Remaining ${first.req.name} are genuinely safe to discard or vendor.`,
    };
  }

  // 2. If the item is ONLY used by a one-time-per-character relic unlock quest
  if (oneTimePrereqs.length > 0) {
    const allDone = oneTimePrereqs.every(({ series, prereq }) =>
      isOneTimePrereqCompleted(
        series,
        prereq.id,
        prereq.projectId,
        prereq.unlocksStep,
        progress,
        completed,
        detectedBySeries,
        resolvedQuests,
        prereq.questIds
      )
    );
    if (allDone) {
      const first = oneTimePrereqs[0];
      return {
        isSafe: true,
        projectName: first.prereq.title,
        reason: `You have completed the one-time unlock «${first.prereq.title}». Leftover ${first.req.name} are not needed for additional jobs and are safe to discard.`,
      };
    }
    return { isSafe: false };
  }

  // 3. Raid Gear & Tokens currencies (safe to discard only once all exchangeable pieces are automatically detected in storage)
  const raidMatch = findRaidCurrencyByItemIdOrName(itemId);
  if (raidMatch && raidOwnershipIndex) {
    const allTurnInsDone =
      raidMatch.currency.turnIns.length > 0 &&
      raidMatch.currency.turnIns.every((opt) => isTurnInComplete(opt, raidOwnershipIndex));
    if (allTurnInsDone) {
      return {
        isSafe: true,
        projectName: `${raidMatch.tier.title} — ${raidMatch.currency.name}`,
        reason: `All gear pieces for «${raidMatch.currency.name}» are automatically detected in your storage. Leftovers are safe to discard or spend on extra desynth/glamour.`,
      };
    }
    return { isSafe: false };
  }

  return { isSafe: false };
}
