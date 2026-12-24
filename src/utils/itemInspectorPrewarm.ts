import { FFXIVItem } from '../types/ffxiv';
import {
  enrichItemSynchronously,
  fetchCofferContentsCached,
  fetchItemNpcSellPrice,
  fetchItemRecipesCached,
  fetchItemTradabilityAndMetadata,
  getCachedCofferContents,
  getCachedItemMetadata,
  getCachedItemRecipes,
  getCachedItemTradability,
  resolveItemIconAndIdByName,
} from '../services/ffxivApiService';
import {
  UNIVERSALIS_NA_REGION,
  fetchUniversalisMarketDetail,
  getCachedUniversalisMarketDetail,
  getStoredMarketScope,
  normalizeUniversalisItemId,
  resolveMarketScopeTarget,
} from '../services/universalisService';
import {
  classifyFFXIVItem,
  getNpcSellPrice,
  getQuestUnlockInfo,
} from './itemClassificationHelper';
import { isSoulCrystalItem } from './actualGearStats';

/**
 * Resolves the user's currently active Market Board lookup target (character home world or `North-America`)
 * so card hover pre-warming targets the exact same Universalis endpoint as ItemUtilityModal.
 */
export function getActiveMarketPrewarmTarget(): string {
  if (typeof window === 'undefined' || !window.localStorage) {
    return UNIVERSALIS_NA_REGION;
  }
  const scope = getStoredMarketScope();
  if (scope === 'all_na') {
    return UNIVERSALIS_NA_REGION;
  }
  try {
    const rawChar = window.localStorage.getItem('ffxiv_character');
    if (rawChar) {
      const parsed = JSON.parse(rawChar);
      const world = typeof parsed?.server === 'string' ? parsed.server.trim() : '';
      if (world) return resolveMarketScopeTarget('home', world);
    }
  } catch {
    // Fall back to default target below
  }
  return UNIVERSALIS_NA_REGION;
}

/**
 * Pre-warms ItemUtilityModal metadata, XIVAPI recipes, and live Universalis Market Board
 * data on card hover (`onMouseEnter`) so opening the modal renders completely populated on frame 1.
 */
export async function prewarmItemInspector(
  item: FFXIVItem | null | undefined,
  options?: { scopeTarget?: string; isHQ?: boolean }
): Promise<void> {
  if (!item) return;

  const isUnlock = Boolean(
    getQuestUnlockInfo(item.name, {
      uiCategory: item.uiCategory,
      description: item.description,
      id: item.id,
    })
  );
  if (isUnlock) return;

  const enriched = enrichItemSynchronously(item, Boolean(options?.isHQ));
  let resolvedId = enriched.id;

  if ((!resolvedId || resolvedId <= 0) && enriched.name && !enriched.name.startsWith('Item #')) {
    const nameMeta = await resolveItemIconAndIdByName(enriched.name).catch(() => null);
    if (nameMeta?.itemId && nameMeta.itemId > 0) {
      resolvedId = nameMeta.itemId;
    }
  }

  if (!resolvedId || resolvedId <= 0) return;

  const tasks: Promise<unknown>[] = [];

  // 1. Pre-warm XIVAPI recipes
  if (getCachedItemRecipes(resolvedId) === null) {
    tasks.push(fetchItemRecipesCached(resolvedId).catch(() => []));
  }

  // 1b. Pre-warm Coffer reward contents when hovering a Coffer item
  if (/\bcoffer\b/i.test(enriched.name || '') && getCachedCofferContents(resolvedId) === null) {
    tasks.push(
      fetchCofferContentsCached(resolvedId, enriched.name, enriched.description).catch(() => null)
    );
  }

  // 2. Pre-warm tradability / stats / NPC sell price metadata
  const cachedTradable = getCachedItemTradability(resolvedId, enriched.name);
  const cls = classifyFFXIVItem(
    enriched.name,
    enriched.uiCategory || enriched.category,
    enriched.itemLevel,
    enriched.equipLevel,
    enriched.utility?.marketBoard?.isTradable,
    Boolean(options?.isHQ),
    true,
    enriched.utility?.patchVersion,
    enriched.description
  );
  const needsGearStats =
    !enriched.actualStats &&
    !getCachedItemMetadata(resolvedId)?.actualStats &&
    (cls.authenticCategory === 'Gear & Glamour' || isSoulCrystalItem(enriched));

  if (cachedTradable === null || needsGearStats) {
    tasks.push(fetchItemTradabilityAndMetadata(resolvedId, enriched.name).catch(() => null));
  } else if (getNpcSellPrice(enriched) === 0) {
    tasks.push(fetchItemNpcSellPrice(resolvedId, enriched.name).catch(() => 0));
  }

  // 3. Pre-warm live Universalis Market Board listings & 15-day history
  const explicitlyUntradable =
    cls.isUntradable ||
    enriched.utility?.isUntradable === true ||
    enriched.utility?.marketBoard?.isTradable === false ||
    cachedTradable === false;

  if (!explicitlyUntradable) {
    const baseMarketId = normalizeUniversalisItemId(resolvedId);
    const scopeTarget = (options?.scopeTarget || '').trim() || getActiveMarketPrewarmTarget();
    if (baseMarketId > 0 && !getCachedUniversalisMarketDetail(baseMarketId, scopeTarget)) {
      tasks.push(fetchUniversalisMarketDetail(baseMarketId, scopeTarget).catch(() => null));
    }
  }

  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }
}
