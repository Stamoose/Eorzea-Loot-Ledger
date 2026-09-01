import { ALL_REPLIC_PROJECTS, PlannerProject } from '../data/relicProjectsData';
import { InventorySlot } from '../types/ffxiv';

const STORAGE_KEY_TRACKED = 'ffxiv_tracked_projects_v2';
const STORAGE_KEY_COMPLETED = 'ffxiv_completed_projects_v2';

export interface SafeDiscardStatus {
  isSafe: boolean;
  projectName?: string;
  reason?: string;
}

export function loadTrackedProjectIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TRACKED);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    // fallback
  }
  // Default tracked projects
  return ALL_REPLIC_PROJECTS.filter((p) => p.isDefaultTracked).map((p) => p.id);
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
  } catch (e) {
    // fallback
  }
  return [];
}

export function saveCompletedProjectIds(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_COMPLETED, JSON.stringify(ids));
    // Dispatch custom event so other components (InventoryView, Modals) can re-render immediately
    window.dispatchEvent(new CustomEvent('ffxiv_projects_updated', { detail: { completedIds: ids } }));
  } catch (e) {
    console.error('Failed to save completed projects:', e);
  }
}

/**
 * Checks if a specific item belongs to a relic/project that has already been completed,
 * making any leftover quantity safe to discard or vendor.
 */
export function checkItemSafeToDiscard(itemId: number, completedIds?: string[]): SafeDiscardStatus {
  const completed = completedIds || loadCompletedProjectIds();
  if (!completed || completed.length === 0) {
    return { isSafe: false };
  }

  // Find all projects requiring this itemId
  const relatedProjects = ALL_REPLIC_PROJECTS.filter((proj) =>
    proj.requirements.some((req) => req.itemId === itemId)
  );

  if (relatedProjects.length === 0) {
    return { isSafe: false };
  }

  // Check if ALL related projects are in the completed list
  const allCompleted = relatedProjects.every((proj) => completed.includes(proj.id));

  if (allCompleted) {
    const mainProject = relatedProjects[0];
    return {
      isSafe: true,
      projectName: mainProject.title,
      reason: `You have completed «${mainProject.rewardName}». Leftover ${relatedProjects[0].requirements.find(r => r.itemId === itemId)?.name || 'materials'} have no further required steps and are safe to discard or sell.`,
    };
  }

  return { isSafe: false };
}
