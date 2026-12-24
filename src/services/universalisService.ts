import { apiFetch } from './apiConfig';

export interface UniversalisListingSummary {
  pricePerUnit: number;
  worldName: string;
  hq: boolean;
}

export interface UniversalisPriceEntry {
  itemId: number;
  world: string; // e.g. 'North-America' or 'Excalibur'
  recentSaleWorld?: string;
  minPrice: number;
  minPriceNQ: number;
  minPriceHQ: number;
  currentAveragePrice: number;
  unitsForSale: number;
  recentSalesCount?: number;
  saleVelocity?: number;
  isTradable: boolean;
  listings: UniversalisListingSummary[];
  fetchedAt: number;
}

export interface EffectiveMarketPriceInfo {
  price: number;
  worldName: string | null;
  isHomeWorld: boolean;
}

export type MarketPriceScope = 'home' | 'all_na';

const UNIVERSALIS_CACHE_KEY = 'ffxiv_universalis_price_cache_v2';
const UNIVERSALIS_LAST_REFRESH_KEY = 'ffxiv_universalis_last_refreshed_at_v1';
export const UNIVERSALIS_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
export const DEFAULT_UNIVERSALIS_WORLD = 'North-America';
export const UNIVERSALIS_NA_REGION = 'North-America';
export const MARKET_SCOPE_STORAGE_KEY = 'ffxiv_market_scope_v2';
const UNIVERSALIS_BATCH_CHUNK_SIZE = 100;

/**
 * Reads the persisted Market Board price scope, defaulting to 'home'
 * unless the user has explicitly opted into 'all_na'.
 */
export function getStoredMarketScope(): MarketPriceScope {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'home';
    return window.localStorage.getItem(MARKET_SCOPE_STORAGE_KEY) === 'all_na'
      ? 'all_na'
      : 'home';
  } catch {
    return 'home';
  }
}

/**
 * Resolves a MarketPriceScope + character home world into a Universalis API target.
 */
export function resolveMarketScopeTarget(
  scope: MarketPriceScope,
  homeWorld?: string | null
): string {
  if (scope === 'all_na') return UNIVERSALIS_NA_REGION;
  return resolveValidWorldName(homeWorld) || DEFAULT_UNIVERSALIS_WORLD;
}

const WORLD_TO_DATACENTER_MAP: Record<string, string> = {
  // NA — Aether
  adamantoise: 'Aether',
  cactuar: 'Aether',
  faerie: 'Aether',
  gilgamesh: 'Aether',
  jenova: 'Aether',
  midgardsormr: 'Aether',
  sargatanas: 'Aether',
  siren: 'Aether',
  // NA — Primal
  behemoth: 'Primal',
  excalibur: 'Primal',
  exodus: 'Primal',
  famfrit: 'Primal',
  hyperion: 'Primal',
  lamia: 'Primal',
  leviathan: 'Primal',
  ultros: 'Primal',
  // NA — Crystal
  balmung: 'Crystal',
  brynhildr: 'Crystal',
  coeurl: 'Crystal',
  diabolos: 'Crystal',
  goblin: 'Crystal',
  malboro: 'Crystal',
  mateus: 'Crystal',
  zalera: 'Crystal',
  // NA — Dynamis
  cuchulainn: 'Dynamis',
  golem: 'Dynamis',
  halicarnassus: 'Dynamis',
  kraken: 'Dynamis',
  maduin: 'Dynamis',
  marilith: 'Dynamis',
  rafflesia: 'Dynamis',
  seraph: 'Dynamis',
  // EU — Chaos
  cerberus: 'Chaos',
  louisoix: 'Chaos',
  moogle: 'Chaos',
  omega: 'Chaos',
  phantom: 'Chaos',
  ragnarok: 'Chaos',
  sagittarius: 'Chaos',
  spriggan: 'Chaos',
  // EU — Light
  alpha: 'Light',
  lich: 'Light',
  odin: 'Light',
  phoenix: 'Light',
  raiden: 'Light',
  shiva: 'Light',
  twintania: 'Light',
  zodiark: 'Light',
  // OCE — Materia
  bismarck: 'Materia',
  ravana: 'Materia',
  sephirot: 'Materia',
  sophia: 'Materia',
  zurvan: 'Materia',
};

export function inferDataCenterForWorld(worldName?: string): string {
  const key = (worldName || '').trim().toLowerCase();
  if (!key) return '';
  return WORLD_TO_DATACENTER_MAP[key] || '';
}

/**
 * Returns the authoritative data center for a known world name (e.g., Excalibur -> Primal),
 * overriding any stale or incorrect fallback data center value.
 */
export function resolveCanonicalDataCenter(
  worldName?: string | null,
  fallbackDc?: string | null
): string {
  return inferDataCenterForWorld(worldName || undefined) || (fallbackDc || '').trim() || '';
}

const NON_WORLD_SCOPE_NAMES = new Set<string>([
  'north-america',
  'north america',
  'all na',
  'na',
  'europe',
  'eu',
  'japan',
  'jp',
  'oceania',
  'oce',
  'all',
  'aether',
  'primal',
  'crystal',
  'dynamis',
  'chaos',
  'light',
  'elemental',
  'gaia',
  'mana',
  'meteor',
  'materia',
]);

/**
 * Returns a valid FFXIV server/world name, or null if the candidate is empty,
 * a region name ('North-America', 'All NA'), or a Data Center name ('Primal', 'Aether', etc.).
 */
export function resolveValidWorldName(candidate?: string | null): string | null {
  const trimmed = (candidate || '').trim();
  if (!trimmed) return null;
  if (NON_WORLD_SCOPE_NAMES.has(trimmed.toLowerCase())) return null;
  return trimmed;
}

export interface FilteredSaleAverageResult {
  averagePrice: number;
  medianPrice: number;
  includedCount: number;
  excludedOutliers: number;
}

/**
 * Computes a trimmed average sale price from Universalis `recentHistory`,
 * filtering out extreme RMT spikes (>10x median) whenever history entries exist,
 * and falling back to `fallbackAverage` only when `recentHistory` is empty.
 */
export function computeOutlierFilteredSaleAverage(
  recentHistory: unknown,
  fallbackAverage: number = 0
): FilteredSaleAverageResult {
  const prices = Array.isArray(recentHistory)
    ? recentHistory
        .map((entry: any) => Number(entry?.pricePerUnit))
        .filter((price: number) => Number.isFinite(price) && price > 0)
    : [];

  if (prices.length === 0) {
    const safeFallback = Number.isFinite(fallbackAverage) && fallbackAverage > 0 ? fallbackAverage : 0;
    return {
      averagePrice: safeFallback,
      medianPrice: 0,
      includedCount: 0,
      excludedOutliers: 0,
    };
  }

  const sorted = [...prices].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const medianPrice =
    sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;

  const trimmed =
    medianPrice > 0 ? prices.filter((price) => price <= medianPrice * 10) : prices;
  const effectivePrices = trimmed.length > 0 ? trimmed : prices;
  const averagePrice =
    effectivePrices.reduce((sum, price) => sum + price, 0) / effectivePrices.length;

  return {
    averagePrice,
    medianPrice,
    includedCount: effectivePrices.length,
    excludedOutliers: prices.length - effectivePrices.length,
  };
}

const memoryPriceCache = new Map<string, UniversalisPriceEntry>();
const inflightItemRequests = new Map<string, Promise<UniversalisPriceEntry | null>>();
let cacheHydratedFromStorage = false;
let lastRefreshedAtMemory: number | null = null;
const lastRefreshedListeners = new Set<(ts: number | null) => void>();

export function getLastUniversalisRefreshAt(): number | null {
  if (lastRefreshedAtMemory && lastRefreshedAtMemory > 0) {
    return lastRefreshedAtMemory;
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(UNIVERSALIS_LAST_REFRESH_KEY);
      if (raw) {
        const parsed = Number(raw);
        if (Number.isFinite(parsed) && parsed > 0) {
          lastRefreshedAtMemory = parsed;
          return parsed;
        }
      }
    } catch {
      // Ignore storage errors
    }
  }
  hydrateCacheFromStorage();
  let newestCachedTs = 0;
  memoryPriceCache.forEach((entry) => {
    if (entry.fetchedAt > newestCachedTs) {
      newestCachedTs = entry.fetchedAt;
    }
  });
  if (newestCachedTs > 0) {
    lastRefreshedAtMemory = newestCachedTs;
    return newestCachedTs;
  }
  return null;
}

export function recordUniversalisRefreshAt(timestamp: number = Date.now()): number {
  const validTs = Number.isFinite(timestamp) && timestamp > 0 ? timestamp : Date.now();
  lastRefreshedAtMemory = validTs;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(UNIVERSALIS_LAST_REFRESH_KEY, String(validTs));
    } catch {
      // Ignore storage errors
    }
  }
  lastRefreshedListeners.forEach((listener) => {
    try {
      listener(validTs);
    } catch {
      // Ignore listener errors
    }
  });
  return validTs;
}

export function subscribeUniversalisRefreshAt(
  listener: (ts: number | null) => void
): () => void {
  lastRefreshedListeners.add(listener);
  return () => {
    lastRefreshedListeners.delete(listener);
  };
}

export function normalizeUniversalisItemId(itemId: number): number {
  const num = Math.round(Number(itemId) || 0);
  if (num <= 0) return 0;
  return num > 1000000 ? num % 1000000 : num;
}

function buildCacheKey(itemId: number, scopeTarget: string): string {
  const baseId = normalizeUniversalisItemId(itemId);
  return `${(scopeTarget || UNIVERSALIS_NA_REGION).trim().toLowerCase()}:${baseId}`;
}

function hydrateCacheFromStorage(): void {
  if (cacheHydratedFromStorage) return;
  cacheHydratedFromStorage = true;

  if (typeof window === 'undefined' || !window.localStorage) return;

  try {
    const raw = window.localStorage.getItem(UNIVERSALIS_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, UniversalisPriceEntry>;
    if (!parsed || typeof parsed !== 'object') return;

    const now = Date.now();
    Object.entries(parsed).forEach(([key, entry]) => {
      if (
        entry &&
        typeof entry.itemId === 'number' &&
        typeof entry.fetchedAt === 'number' &&
        now - entry.fetchedAt < UNIVERSALIS_CACHE_TTL_MS
      ) {
        memoryPriceCache.set(key, {
          ...entry,
          listings: Array.isArray(entry.listings) ? entry.listings : [],
        });
      }
    });
  } catch {
    // Ignore malformed localStorage entries
  }
}

function persistCacheToStorage(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;

  try {
    const now = Date.now();
    const serializedObj: Record<string, UniversalisPriceEntry> = {};

    memoryPriceCache.forEach((entry, key) => {
      if (now - entry.fetchedAt < UNIVERSALIS_CACHE_TTL_MS) {
        serializedObj[key] = entry;
      } else {
        memoryPriceCache.delete(key);
      }
    });

    window.localStorage.setItem(UNIVERSALIS_CACHE_KEY, JSON.stringify(serializedObj));
  } catch {
    // Ignore quota / storage errors
  }
}

export function getCachedUniversalisPrice(
  itemId: number,
  scopeTarget: string = UNIVERSALIS_NA_REGION
): UniversalisPriceEntry | null {
  const baseId = normalizeUniversalisItemId(itemId);
  if (!baseId || baseId <= 0 || baseId >= 500000) return null;
  hydrateCacheFromStorage();

  const key = buildCacheKey(baseId, scopeTarget);
  const entry = memoryPriceCache.get(key);
  if (!entry) return null;

  if (Date.now() - entry.fetchedAt >= UNIVERSALIS_CACHE_TTL_MS) {
    memoryPriceCache.delete(key);
    return null;
  }

  return entry;
}

export function getAllFreshCachedPrices(
  scopeTarget: string = UNIVERSALIS_NA_REGION
): Record<number, UniversalisPriceEntry> {
  hydrateCacheFromStorage();
  const targetPrefix = `${(scopeTarget || UNIVERSALIS_NA_REGION).trim().toLowerCase()}:`;
  const now = Date.now();
  const result: Record<number, UniversalisPriceEntry> = {};

  memoryPriceCache.forEach((entry, key) => {
    if (key.startsWith(targetPrefix) && now - entry.fetchedAt < UNIVERSALIS_CACHE_TTL_MS) {
      result[entry.itemId] = entry;
    }
  });

  return result;
}

/**
 * Resolves the best unit price and world tag from a cached Universalis entry
 * (either 'North-America' region or a specific home server like 'Excalibur').
 */
export function getEffectiveMarketPriceInfo(
  entry: UniversalisPriceEntry | null | undefined,
  isHQ?: boolean,
  homeWorld: string = DEFAULT_UNIVERSALIS_WORLD
): EffectiveMarketPriceInfo {
  if (!entry || !entry.isTradable) {
    return { price: 0, worldName: null, isHomeWorld: false };
  }

  const normalizedHome = (homeWorld || DEFAULT_UNIVERSALIS_WORLD).trim().toLowerCase();
  const validScopeWorld = resolveValidWorldName(entry.world);
  const validRecentSaleWorld = resolveValidWorldName(entry.recentSaleWorld);
  const listings = Array.isArray(entry.listings) ? entry.listings : [];

  // Filter listings matching HQ/NQ quality when HQ is requested, or NQ when NQ is requested
  const qualityListings = listings.filter((l) =>
    l.pricePerUnit > 0 && (isHQ ? l.hq : !l.hq)
  );
  const candidateListings =
    qualityListings.length > 0
      ? qualityListings
      : isHQ
      ? [] // Don't misreport an NQ listing's price/world as an HQ listing when none exist in top 3
      : listings.filter((l) => l.pricePerUnit > 0);

  if (candidateListings.length > 0) {
    const sorted = [...candidateListings].sort((a, b) => a.pricePerUnit - b.pricePerUnit);
    const minListingPrice = sorted[0].pricePerUnit;

    // Prefer homeWorld if tied at the exact lowest price
    const tiedHomeListing = sorted.find(
      (l) =>
        l.pricePerUnit === minListingPrice &&
        l.worldName &&
        l.worldName.toLowerCase() === normalizedHome
    );
    const chosen = tiedHomeListing || sorted[0];
    const resolvedWorld =
      resolveValidWorldName(chosen.worldName) ||
      validRecentSaleWorld ||
      validScopeWorld;

    return {
      price: chosen.pricePerUnit,
      worldName: resolvedWorld,
      isHomeWorld: Boolean(resolvedWorld && resolvedWorld.toLowerCase() === normalizedHome),
    };
  }

  // Fallback to top-level minPriceNQ / minPriceHQ / minPrice / currentAveragePrice
  const fallbackPrice = isHQ
    ? entry.minPriceHQ > 0
      ? entry.minPriceHQ
      : entry.minPrice > 0
      ? entry.minPrice
      : Math.round(entry.currentAveragePrice || 0)
    : entry.minPriceNQ > 0
    ? entry.minPriceNQ
    : entry.minPrice > 0
    ? entry.minPrice
    : Math.round(entry.currentAveragePrice || 0);

  if (fallbackPrice <= 0) {
    return { price: 0, worldName: null, isHomeWorld: false };
  }

  const fallbackWorld = validRecentSaleWorld || validScopeWorld;
  return {
    price: fallbackPrice,
    worldName: fallbackWorld,
    isHomeWorld: Boolean(fallbackWorld && fallbackWorld.toLowerCase() === normalizedHome),
  };
}

export function getEffectiveMarketPrice(
  entry: UniversalisPriceEntry | null | undefined,
  isHQ?: boolean,
  homeWorld: string = DEFAULT_UNIVERSALIS_WORLD
): number {
  return getEffectiveMarketPriceInfo(entry, isHQ, homeWorld).price;
}

/**
 * Extracts a home-world (e.g. Excalibur) price directly from a cached North-America
 * response whenever Excalibur already appears in its listings.
 */
export function getHomePriceInfoFromRegionCache(
  regionEntry: UniversalisPriceEntry | null | undefined,
  isHQ?: boolean,
  homeWorld: string = DEFAULT_UNIVERSALIS_WORLD
): EffectiveMarketPriceInfo | null {
  if (!regionEntry || !regionEntry.isTradable) return null;
  const normalizedHome = (homeWorld || DEFAULT_UNIVERSALIS_WORLD).trim().toLowerCase();
  const homeListings = (regionEntry.listings || []).filter(
    (l) =>
      l.pricePerUnit > 0 &&
      l.worldName &&
      l.worldName.toLowerCase() === normalizedHome &&
      (isHQ ? l.hq : !l.hq)
  );
  if (homeListings.length === 0) return null;

  const sorted = [...homeListings].sort((a, b) => a.pricePerUnit - b.pricePerUnit);
  return {
    price: sorted[0].pricePerUnit,
    worldName: sorted[0].worldName,
    isHomeWorld: true,
  };
}

function parseRawUniversalisItem(
  itemId: number,
  raw: any,
  scopeTarget: string,
  fetchedAt: number
): UniversalisPriceEntry {
  const validScopeWorld = resolveValidWorldName(scopeTarget) || '';
  const validTopWorld = resolveValidWorldName(raw?.worldName) || '';
  const rawListings = Array.isArray(raw?.listings) ? raw.listings : [];
  const listings: UniversalisListingSummary[] = rawListings
    .slice(0, 3)
    .map((l: any) => ({
      pricePerUnit: Math.round(Number(l?.pricePerUnit) || 0),
      worldName: resolveValidWorldName(l?.worldName) || validTopWorld || validScopeWorld,
      hq: Boolean(l?.hq),
    }))
    .filter((l: UniversalisListingSummary) => l.pricePerUnit > 0);

  const rawHistory = Array.isArray(raw?.recentHistory) ? raw.recentHistory : [];
  const sortedHistory = [...rawHistory].sort(
    (a: any, b: any) => Number(b?.timestamp || 0) - Number(a?.timestamp || 0)
  );
  const recentSaleWorld =
    resolveValidWorldName(sortedHistory[0]?.worldName) ||
    validTopWorld ||
    validScopeWorld ||
    undefined;

  const firstListing = listings[0];
  const firstListingPrice = firstListing?.pricePerUnit || 0;

  const rawMinPrice = Math.round(Number(raw?.minPrice) || 0);
  const rawMinPriceNQ = Math.round(Number(raw?.minPriceNQ) || 0);
  const rawMinPriceHQ = Math.round(Number(raw?.minPriceHQ) || 0);
  const rawFallbackAvg = Number(raw?.currentAveragePrice) || Number(raw?.averagePrice) || 0;
  const avgPrice = Math.round(
    computeOutlierFilteredSaleAverage(raw?.recentHistory, rawFallbackAvg).averagePrice
  );

  const minPrice = rawMinPrice > 0 ? rawMinPrice : firstListingPrice;
  const firstNqListing = rawListings.find((l: any) => !l?.hq && Number(l?.pricePerUnit) > 0);
  const firstHqListing = rawListings.find((l: any) => Boolean(l?.hq) && Number(l?.pricePerUnit) > 0);
  const minPriceNQ =
    rawMinPriceNQ > 0
      ? rawMinPriceNQ
      : firstNqListing
      ? Math.round(Number(firstNqListing.pricePerUnit))
      : minPrice;
  const minPriceHQ =
    rawMinPriceHQ > 0
      ? rawMinPriceHQ
      : firstHqListing
      ? Math.round(Number(firstHqListing.pricePerUnit))
      : minPrice;

  const histogramEntries =
    raw?.stackSizeHistogram && typeof raw.stackSizeHistogram === 'object'
      ? Object.entries(raw.stackSizeHistogram)
      : null;
  const histogramUnitsForSale = histogramEntries
    ? histogramEntries.reduce(
        (sum, [stackSize, count]) => sum + (Number(stackSize) || 0) * (Number(count) || 0),
        0
      )
    : null;
  const unitsForSale =
    histogramUnitsForSale !== null &&
    (histogramUnitsForSale > 0 || Number(raw?.unitsForSale ?? 0) === 0)
      ? histogramUnitsForSale
      : typeof raw?.unitsForSale === 'number'
      ? raw.unitsForSale
      : rawListings.reduce((sum: number, l: any) => sum + (Number(l?.quantity) || 0), 0);

  const recentSalesCount =
    rawHistory.length > 0
      ? rawHistory.length
      : typeof raw?.regularSaleVelocity === 'number' && raw.regularSaleVelocity > 0
      ? Math.max(1, Math.round(raw.regularSaleVelocity * 7))
      : undefined;
  const saleVelocity =
    typeof raw?.regularSaleVelocity === 'number' ? raw.regularSaleVelocity : undefined;

  return {
    itemId,
    world: scopeTarget,
    recentSaleWorld,
    minPrice,
    minPriceNQ,
    minPriceHQ,
    currentAveragePrice: avgPrice,
    unitsForSale,
    recentSalesCount,
    saleVelocity,
    isTradable: true,
    listings,
    fetchedAt,
  };
}

const cacheUpdateListeners = new Set<(entry: UniversalisPriceEntry) => void>();

export function subscribeUniversalisCacheUpdate(
  listener: (entry: UniversalisPriceEntry) => void
): () => void {
  cacheUpdateListeners.add(listener);
  return () => {
    cacheUpdateListeners.delete(listener);
  };
}

function storeEntry(entry: UniversalisPriceEntry): void {
  const key = buildCacheKey(entry.itemId, entry.world);
  memoryPriceCache.set(key, entry);
}

/**
 * Stores a fresh Universalis response (e.g. from the inspection modal) into the
 * memory + localStorage cache and notifies InventoryView subscribers immediately.
 */
export function upsertUniversalisPriceEntry(
  itemId: number,
  rawPayload: any,
  scopeTarget: string = UNIVERSALIS_NA_REGION
): UniversalisPriceEntry | null {
  const baseId = normalizeUniversalisItemId(itemId);
  if (!baseId || baseId <= 0 || baseId >= 500000 || !rawPayload || rawPayload.error) return null;
  hydrateCacheFromStorage();
  const fetchedAt = Date.now();
  const isUntradable =
    rawPayload.unavailableReason === 'not_on_market' || rawPayload.isTradable === false;
  const entry: UniversalisPriceEntry = isUntradable
    ? {
        itemId: baseId,
        world: scopeTarget,
        minPrice: 0,
        minPriceNQ: 0,
        minPriceHQ: 0,
        currentAveragePrice: 0,
        unitsForSale: 0,
        isTradable: false,
        listings: [],
        fetchedAt,
      }
    : parseRawUniversalisItem(baseId, rawPayload, scopeTarget, fetchedAt);

  storeEntry(entry);
  persistCacheToStorage();
  cacheUpdateListeners.forEach((listener) => {
    try {
      listener(entry);
    } catch {
      // Ignore listener errors
    }
  });
  return entry;
}

/**
 * Batch-queries Universalis API:
 * - NA Region: `https://universalis.app/api/v2/North-America/{ids}?listings=3&entries=0`
 * - Home World: `https://universalis.app/api/v2/Excalibur/{ids}?listings=1&entries=0`
 * with 15-minute memory + localStorage caching and in-flight deduplication.
 */
export async function fetchUniversalisBatchPrices(
  itemIds: number[],
  scopeTarget: string = UNIVERSALIS_NA_REGION,
  options?: { forceRefresh?: boolean; listingsCount?: number; entriesCount?: number; requireSalesHistory?: boolean }
): Promise<Record<number, UniversalisPriceEntry>> {
  hydrateCacheFromStorage();
  const target = (scopeTarget || UNIVERSALIS_NA_REGION).trim() || UNIVERSALIS_NA_REGION;
  const forceRefresh = Boolean(options?.forceRefresh);
  const requireSalesHistory = Boolean(options?.requireSalesHistory);
  const entriesCount = Math.max(0, Math.min(100, Math.floor(options?.entriesCount ?? 0)));
  const listingsCount =
    options?.listingsCount ??
    (target.toLowerCase() === UNIVERSALIS_NA_REGION.toLowerCase() ? 3 : 1);

  const uniqueIds = Array.from(
    new Set(
      itemIds
        .map((id) => normalizeUniversalisItemId(id))
        .filter((id) => Number.isInteger(id) && id > 0 && id < 500000)
    )
  );

  const results: Record<number, UniversalisPriceEntry> = {};
  const idsNeedingFetch: number[] = [];
  const pendingPromisesToAwait: Promise<void>[] = [];

  for (const id of uniqueIds) {
    if (!forceRefresh) {
      const cached = getCachedUniversalisPrice(id, target);
      if (cached && (!requireSalesHistory || !cached.isTradable || typeof cached.recentSalesCount === 'number')) {
        results[id] = cached;
        continue;
      }
    }

    const inflightKey = buildCacheKey(id, target);
    const existingInflight = inflightItemRequests.get(inflightKey);
    if (existingInflight && !forceRefresh && !requireSalesHistory) {
      pendingPromisesToAwait.push(
        existingInflight.then((entry) => {
          if (entry) {
            results[id] = entry;
          }
        })
      );
      continue;
    }

    idsNeedingFetch.push(id);
  }

  if (idsNeedingFetch.length > 0) {
    for (let i = 0; i < idsNeedingFetch.length; i += UNIVERSALIS_BATCH_CHUNK_SIZE) {
      const chunk = idsNeedingFetch.slice(i, i + UNIVERSALIS_BATCH_CHUNK_SIZE);
      const resolvers = new Map<number, (entry: UniversalisPriceEntry | null) => void>();

      chunk.forEach((id) => {
        const key = buildCacheKey(id, target);
        const promise = new Promise<UniversalisPriceEntry | null>((resolve) => {
          resolvers.set(id, resolve);
        });
        inflightItemRequests.set(key, promise);
      });

      const chunkPromise = (async () => {
        const url = `https://universalis.app/api/v2/${encodeURIComponent(target)}/${chunk.join(',')}?listings=${listingsCount}&entries=${entriesCount}`;

        try {
          const response = await fetch(url);
          const fetchedAt = Date.now();

          if (response.status === 404 && chunk.length === 1) {
            const untradableEntry: UniversalisPriceEntry = {
              itemId: chunk[0],
              world: target,
              minPrice: 0,
              minPriceNQ: 0,
              minPriceHQ: 0,
              currentAveragePrice: 0,
              unitsForSale: 0,
              isTradable: false,
              listings: [],
              fetchedAt,
            };
            storeEntry(untradableEntry);
            results[chunk[0]] = untradableEntry;
            resolvers.get(chunk[0])?.(untradableEntry);
            persistCacheToStorage();
            recordUniversalisRefreshAt(fetchedAt);
            return;
          }

          if (!response.ok) {
            chunk.forEach((id) => resolvers.get(id)?.(null));
            return;
          }

          const payload = await response.json();

          if (chunk.length === 1 && payload && !payload.items) {
            const id = chunk[0];
            const entry = parseRawUniversalisItem(id, payload, target, fetchedAt);
            storeEntry(entry);
            results[id] = entry;
            resolvers.get(id)?.(entry);
          } else if (payload && typeof payload === 'object') {
            const itemsDict = (payload.items || {}) as Record<string, any>;
            const unresolvedSet = new Set<number>(
              Array.isArray(payload.unresolvedItems)
                ? payload.unresolvedItems.map((x: any) => Number(x))
                : []
            );

            chunk.forEach((id) => {
              const rawItem = itemsDict[String(id)];
              if (rawItem) {
                const entry = parseRawUniversalisItem(id, rawItem, target, fetchedAt);
                storeEntry(entry);
                results[id] = entry;
                resolvers.get(id)?.(entry);
              } else if (unresolvedSet.has(id)) {
                const untradableEntry: UniversalisPriceEntry = {
                  itemId: id,
                  world: target,
                  minPrice: 0,
                  minPriceNQ: 0,
                  minPriceHQ: 0,
                  currentAveragePrice: 0,
                  unitsForSale: 0,
                  isTradable: false,
                  listings: [],
                  fetchedAt,
                };
                storeEntry(untradableEntry);
                results[id] = untradableEntry;
                resolvers.get(id)?.(untradableEntry);
              } else {
                resolvers.get(id)?.(null);
              }
            });
          } else {
            chunk.forEach((id) => resolvers.get(id)?.(null));
          }

          persistCacheToStorage();
          recordUniversalisRefreshAt(fetchedAt);
        } catch {
          chunk.forEach((id) => resolvers.get(id)?.(null));
        } finally {
          chunk.forEach((id) => {
            inflightItemRequests.delete(buildCacheKey(id, target));
          });
        }
      })();

      pendingPromisesToAwait.push(chunkPromise);
    }
  }

  if (pendingPromisesToAwait.length > 0) {
    await Promise.all(pendingPromisesToAwait);
  }

  for (const rawId of itemIds) {
    const baseId = normalizeUniversalisItemId(rawId);
    if (rawId !== baseId && results[baseId] && !results[rawId]) {
      results[rawId] = results[baseId];
    }
  }

  return results;
}

export async function fetchUniversalisSinglePrice(
  itemId: number,
  scopeTarget: string = UNIVERSALIS_NA_REGION,
  forceRefresh: boolean = true
): Promise<UniversalisPriceEntry | null> {
  const map = await fetchUniversalisBatchPrices([itemId], scopeTarget, { forceRefresh });
  return map[itemId] || null;
}

const MAX_MARKET_DETAIL_CACHE_ENTRIES = 250;
const memoryMarketDetailCache = new Map<string, { data: any; fetchedAt: number }>();
const inflightMarketDetailRequests = new Map<string, Promise<any>>();

/**
 * Returns the full cached Universalis market board payload (including listings & 15-day recentHistory)
 * synchronously if still within the 15-minute TTL.
 */
export function getCachedUniversalisMarketDetail(
  itemId: number,
  scopeTarget: string = UNIVERSALIS_NA_REGION
): any | null {
  const baseId = normalizeUniversalisItemId(itemId);
  if (!baseId || baseId <= 0 || baseId >= 500000) return null;
  const key = buildCacheKey(baseId, scopeTarget);
  const entry = memoryMarketDetailCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.fetchedAt >= UNIVERSALIS_CACHE_TTL_MS) {
    memoryMarketDetailCache.delete(key);
    return null;
  }
  return entry.data;
}

/**
 * Fetches full Universalis market board listings & 15-day combined (HQ + NQ) sale history
 * for a single base item ID (`itemId % 1000000`) with in-memory caching and in-flight
 * deduplication so hover pre-warming and modal opening share the exact same promise.
 */
export async function fetchUniversalisMarketDetail(
  itemId: number,
  scopeTarget: string = UNIVERSALIS_NA_REGION,
  options?: { forceRefresh?: boolean }
): Promise<any> {
  const baseId = normalizeUniversalisItemId(itemId);
  if (!baseId || baseId <= 0 || baseId >= 500000) return null;
  const target = (scopeTarget || UNIVERSALIS_NA_REGION).trim() || UNIVERSALIS_NA_REGION;
  const forceRefresh = Boolean(options?.forceRefresh);

  if (!forceRefresh) {
    const cached = getCachedUniversalisMarketDetail(baseId, target);
    if (cached) return cached;
  }

  const key = buildCacheKey(baseId, target);
  if (!forceRefresh) {
    const existing = inflightMarketDetailRequests.get(key);
    if (existing) return existing;
  }

  const task = (async () => {
    let data: any = null;
    const directUrl = `https://universalis.app/api/v2/${encodeURIComponent(target)}/${baseId}?listings=50&entries=200&entriesWithin=1296000`;
    try {
      const directRes = await fetch(directUrl);
      if (directRes.ok) {
        data = await directRes.json();
      } else if (directRes.status === 404) {
        data = {
          itemId: baseId,
          worldName: target,
          isTradable: false,
          unavailableReason: 'not_on_market',
          minPrice: 0,
          currentAveragePrice: 0,
          unitsForSale: 0,
          listings: [],
          recentHistory: [],
        };
      }
    } catch {
      // Fall through to backend proxy if direct fetch fails
    }

    if (!data) {
      const proxyRes = await apiFetch(
        `/api/market/price?itemId=${baseId}&world=${encodeURIComponent(target)}`
      );
      const proxyData = await proxyRes.json().catch(() => null);
      if (!proxyRes.ok) {
        throw new Error(proxyData?.error || `Market fetch failed: ${proxyRes.status}`);
      }
      data = proxyData;
    }

    if (data && !data.error) {
      if (memoryMarketDetailCache.size >= MAX_MARKET_DETAIL_CACHE_ENTRIES) {
        const oldestKey = memoryMarketDetailCache.keys().next().value;
        if (oldestKey !== undefined) {
          memoryMarketDetailCache.delete(oldestKey);
        }
      }
      memoryMarketDetailCache.set(key, { data, fetchedAt: Date.now() });
      upsertUniversalisPriceEntry(baseId, data, target);
    }

    return data;
  })().finally(() => {
    inflightMarketDetailRequests.delete(key);
  });

  inflightMarketDetailRequests.set(key, task);
  return task;
}
