export interface UniversalisListingSummary {
  pricePerUnit: number;
  worldName: string;
  hq: boolean;
}

export interface UniversalisPriceEntry {
  itemId: number;
  world: string; // e.g. 'North-America' or 'Excalibur'
  minPrice: number;
  minPriceNQ: number;
  minPriceHQ: number;
  currentAveragePrice: number;
  unitsForSale: number;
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
const UNIVERSALIS_BATCH_CHUNK_SIZE = 100;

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

function buildCacheKey(itemId: number, scopeTarget: string): string {
  return `${(scopeTarget || UNIVERSALIS_NA_REGION).trim().toLowerCase()}:${itemId}`;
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
  if (!itemId || itemId <= 0 || itemId >= 500000) return null;
  hydrateCacheFromStorage();

  const key = buildCacheKey(itemId, scopeTarget);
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
  const isSingleWorldQuery = entry.world.toLowerCase() !== UNIVERSALIS_NA_REGION.toLowerCase();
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
    const resolvedWorld = chosen.worldName || (isSingleWorldQuery ? entry.world : null);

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

  const fallbackWorld = isSingleWorldQuery ? entry.world : null;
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
  const isRegion = scopeTarget.toLowerCase() === UNIVERSALIS_NA_REGION.toLowerCase();
  const rawListings = Array.isArray(raw?.listings) ? raw.listings : [];
  const listings: UniversalisListingSummary[] = rawListings
    .slice(0, 3)
    .map((l: any) => ({
      pricePerUnit: Math.round(Number(l?.pricePerUnit) || 0),
      worldName: String(l?.worldName || (isRegion ? '' : scopeTarget)).trim(),
      hq: Boolean(l?.hq),
    }))
    .filter((l: UniversalisListingSummary) => l.pricePerUnit > 0);

  const firstListing = listings[0];
  const firstListingPrice = firstListing?.pricePerUnit || 0;

  const rawMinPrice = Math.round(Number(raw?.minPrice) || 0);
  const rawMinPriceNQ = Math.round(Number(raw?.minPriceNQ) || 0);
  const rawMinPriceHQ = Math.round(Number(raw?.minPriceHQ) || 0);
  const avgPrice = Math.round(Number(raw?.currentAveragePrice) || Number(raw?.averagePrice) || 0);

  const minPrice = rawMinPrice > 0 ? rawMinPrice : firstListingPrice;
  const minPriceNQ =
    rawMinPriceNQ > 0
      ? rawMinPriceNQ
      : !firstListing?.hq && firstListingPrice > 0
      ? firstListingPrice
      : minPrice;
  const minPriceHQ =
    rawMinPriceHQ > 0
      ? rawMinPriceHQ
      : firstListing?.hq && firstListingPrice > 0
      ? firstListingPrice
      : minPrice;

  const unitsForSale =
    typeof raw?.unitsForSale === 'number'
      ? raw.unitsForSale
      : rawListings.reduce((sum: number, l: any) => sum + (Number(l?.quantity) || 0), 0);

  return {
    itemId,
    world: scopeTarget,
    minPrice,
    minPriceNQ,
    minPriceHQ,
    currentAveragePrice: avgPrice,
    unitsForSale,
    isTradable: true,
    listings,
    fetchedAt,
  };
}

function storeEntry(entry: UniversalisPriceEntry): void {
  const key = buildCacheKey(entry.itemId, entry.world);
  memoryPriceCache.set(key, entry);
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
  options?: { forceRefresh?: boolean; listingsCount?: number }
): Promise<Record<number, UniversalisPriceEntry>> {
  hydrateCacheFromStorage();
  const target = (scopeTarget || UNIVERSALIS_NA_REGION).trim() || UNIVERSALIS_NA_REGION;
  const forceRefresh = Boolean(options?.forceRefresh);
  const listingsCount =
    options?.listingsCount ??
    (target.toLowerCase() === UNIVERSALIS_NA_REGION.toLowerCase() ? 3 : 1);

  const uniqueIds = Array.from(
    new Set(
      itemIds
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0 && id < 500000)
    )
  );

  const results: Record<number, UniversalisPriceEntry> = {};
  const idsNeedingFetch: number[] = [];
  const pendingPromisesToAwait: Promise<void>[] = [];

  for (const id of uniqueIds) {
    if (!forceRefresh) {
      const cached = getCachedUniversalisPrice(id, target);
      if (cached) {
        results[id] = cached;
        continue;
      }
    }

    const inflightKey = buildCacheKey(id, target);
    const existingInflight = inflightItemRequests.get(inflightKey);
    if (existingInflight && !forceRefresh) {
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
        const url = `https://universalis.app/api/v2/${encodeURIComponent(target)}/${chunk.join(',')}?listings=${listingsCount}&entries=0`;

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
