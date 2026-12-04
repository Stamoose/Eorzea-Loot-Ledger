import {
  CompendiumDutyLootTable,
  CompendiumDutySummary,
  CompendiumRareDrop,
} from '../types/compendium';

const DB_NAME = 'eorzea_compendium_db_v1';
const DB_VERSION = 1;
const STORE_META = 'catalog_meta';
const STORE_DUTY_LOOT = 'duty_loot';

const LOCAL_CATALOG_KEY = 'ffxiv_compendium_catalog_cache_v6';
const LOCAL_COLLECTIBLES_KEY = 'ffxiv_compendium_collectibles_cache_v1';
const LOCAL_LOOT_VERSION_KEY = 'ffxiv_compendium_loot_schema_v';
const CATALOG_SCHEMA_VERSION = 6;
const LOOT_SCHEMA_VERSION = 6;

export interface CachedCatalogPayload {
  duties: CompendiumDutySummary[];
  updatedAt: number;
  version?: number;
}

let inMemoryCatalog: CachedCatalogPayload | null = null;
let inMemoryCatalogLoadedFromDb = false;
let inMemoryLootTables: Record<string, CompendiumDutyLootTable> | null = null;
let inMemoryLootLoadedFromDb = false;
let inMemoryCategoryCollectibles: CompendiumRareDrop[] | null = null;
let prewarmPromise: Promise<void> | null = null;

function readCatalogFromLocalStorage(): CachedCatalogPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LOCAL_CATALOG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      parsed.version === CATALOG_SCHEMA_VERSION &&
      Array.isArray(parsed.duties) &&
      parsed.duties.length > 0
    ) {
      return {
        duties: parsed.duties as CompendiumDutySummary[],
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
        version: CATALOG_SCHEMA_VERSION,
      };
    }
  } catch {
    // ignore
  }
  return null;
}

export function getCachedCompendiumCatalogSync(): CachedCatalogPayload | null {
  if (inMemoryCatalog && Array.isArray(inMemoryCatalog.duties) && inMemoryCatalog.duties.length > 0) {
    return inMemoryCatalog;
  }
  const lsCatalog = readCatalogFromLocalStorage();
  if (lsCatalog) {
    inMemoryCatalog = lsCatalog;
    return lsCatalog;
  }
  return null;
}

export function getCachedDutyLootSync(): Record<string, CompendiumDutyLootTable> {
  return inMemoryLootTables ? { ...inMemoryLootTables } : {};
}

export function isCompendiumCacheHydratedSync(): boolean {
  return inMemoryCatalogLoadedFromDb && inMemoryLootLoadedFromDb;
}

export function getCachedCategoryCollectiblesSync(): CompendiumRareDrop[] | null {
  return inMemoryCategoryCollectibles;
}

export function setCachedCategoryCollectibles(items: CompendiumRareDrop[]): void {
  inMemoryCategoryCollectibles = items;
}

function openCompendiumDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_DUTY_LOOT)) {
          db.createObjectStore(STORE_DUTY_LOOT, { keyPath: 'dutyId' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadCachedCompendiumCatalog(): Promise<CachedCatalogPayload | null> {
  if (inMemoryCatalogLoadedFromDb && inMemoryCatalog) {
    return inMemoryCatalog;
  }

  const db = await openCompendiumDb();
  if (db) {
    try {
      const record = await new Promise<any>((resolve) => {
        const tx = db.transaction(STORE_META, 'readonly');
        const req = tx.objectStore(STORE_META).get('duties_catalog');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
      if (
        record &&
        record.version === CATALOG_SCHEMA_VERSION &&
        Array.isArray(record.duties) &&
        record.duties.length > 0
      ) {
        const payload: CachedCatalogPayload = {
          duties: record.duties as CompendiumDutySummary[],
          updatedAt: typeof record.updatedAt === 'number' ? record.updatedAt : Date.now(),
          version: CATALOG_SCHEMA_VERSION,
        };
        inMemoryCatalog = payload;
        inMemoryCatalogLoadedFromDb = true;
        return payload;
      }
    } catch {
      // fall through to localStorage fallback
    }
  }

  const lsPayload = readCatalogFromLocalStorage();
  if (lsPayload) {
    inMemoryCatalog = lsPayload;
    inMemoryCatalogLoadedFromDb = true;
    return lsPayload;
  }
  inMemoryCatalogLoadedFromDb = true;
  return null;
}

export async function saveCachedCompendiumCatalog(payload: CachedCatalogPayload): Promise<void> {
  const stamped: CachedCatalogPayload = { ...payload, version: CATALOG_SCHEMA_VERSION };
  inMemoryCatalog = stamped;
  inMemoryCatalogLoadedFromDb = true;

  const db = await openCompendiumDb();
  if (db) {
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_META, 'readwrite');
        tx.objectStore(STORE_META).put({
          key: 'duties_catalog',
          duties: stamped.duties,
          updatedAt: stamped.updatedAt,
          version: CATALOG_SCHEMA_VERSION,
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // ignore IndexedDB write error
    }
  }

  try {
    for (let v = 1; v < CATALOG_SCHEMA_VERSION; v++) {
      localStorage.removeItem(`ffxiv_compendium_catalog_cache_v${v}`);
    }
    localStorage.setItem(LOCAL_CATALOG_KEY, JSON.stringify(stamped));
  } catch {
    // ignore storage quota errors on large catalogs; IndexedDB & in-memory cache handle full storage
  }
}

export async function loadAllCachedDutyLoot(): Promise<Record<string, CompendiumDutyLootTable>> {
  if (inMemoryLootLoadedFromDb && inMemoryLootTables) {
    return { ...inMemoryLootTables };
  }

  const db = await openCompendiumDb();
  if (!db) {
    inMemoryLootTables = inMemoryLootTables || {};
    inMemoryLootLoadedFromDb = true;
    return { ...inMemoryLootTables };
  }
  try {
    let storedSchema = '';
    try {
      storedSchema = localStorage.getItem(LOCAL_LOOT_VERSION_KEY) || '';
    } catch {}

    if (storedSchema !== String(LOOT_SCHEMA_VERSION)) {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_DUTY_LOOT, 'readwrite');
        tx.objectStore(STORE_DUTY_LOOT).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
      try {
        localStorage.setItem(LOCAL_LOOT_VERSION_KEY, String(LOOT_SCHEMA_VERSION));
      } catch {}
      inMemoryLootTables = {};
      inMemoryLootLoadedFromDb = true;
      return {};
    }

    const list = await new Promise<Array<CompendiumDutyLootTable & { version?: number }>>((resolve) => {
      const tx = db.transaction(STORE_DUTY_LOOT, 'readonly');
      const req = tx.objectStore(STORE_DUTY_LOOT).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    });
    const map: Record<string, CompendiumDutyLootTable> = { ...(inMemoryLootTables || {}) };
    for (const item of list) {
      if (
        item &&
        item.dutyId &&
        item.version === LOOT_SCHEMA_VERSION &&
        !(item.gearDrops || []).some((g) => g.dropSource === 'XIVAPI Matched Duty Item Level')
      ) {
        map[item.dutyId] = item;
      }
    }
    inMemoryLootTables = map;
    inMemoryLootLoadedFromDb = true;
    return { ...map };
  } catch {
    return inMemoryLootTables ? { ...inMemoryLootTables } : {};
  }
}

export async function saveCachedDutyLoot(table: CompendiumDutyLootTable): Promise<void> {
  if (table && table.dutyId) {
    inMemoryLootTables = {
      ...(inMemoryLootTables || {}),
      [table.dutyId]: {
        ...table,
        resolvedAt: table.resolvedAt || Date.now(),
      },
    };
  }
  const db = await openCompendiumDb();
  if (!db) return;
  try {
    try {
      localStorage.setItem(LOCAL_LOOT_VERSION_KEY, String(LOOT_SCHEMA_VERSION));
    } catch {}
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_DUTY_LOOT, 'readwrite');
      tx.objectStore(STORE_DUTY_LOOT).put({
        ...table,
        version: LOOT_SCHEMA_VERSION,
        resolvedAt: table.resolvedAt || Date.now(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

export async function saveCachedDutyLootBatch(tables: CompendiumDutyLootTable[]): Promise<void> {
  if (tables.length === 0) return;
  const now = Date.now();
  const nextMem: Record<string, CompendiumDutyLootTable> = { ...(inMemoryLootTables || {}) };
  for (const table of tables) {
    if (table && table.dutyId) {
      nextMem[table.dutyId] = {
        ...table,
        resolvedAt: table.resolvedAt || now,
      };
    }
  }
  inMemoryLootTables = nextMem;

  const db = await openCompendiumDb();
  if (!db) return;
  try {
    try {
      localStorage.setItem(LOCAL_LOOT_VERSION_KEY, String(LOOT_SCHEMA_VERSION));
    } catch {}
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_DUTY_LOOT, 'readwrite');
      const store = tx.objectStore(STORE_DUTY_LOOT);
      for (const table of tables) {
        if (table && table.dutyId) {
          store.put({
            ...table,
            version: LOOT_SCHEMA_VERSION,
            resolvedAt: table.resolvedAt || now,
          });
        }
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

export async function prewarmCompendiumCache(): Promise<void> {
  if (prewarmPromise) return prewarmPromise;
  prewarmPromise = (async () => {
    try {
      const [cachedCatalog] = await Promise.all([
        loadCachedCompendiumCatalog(),
        loadAllCachedDutyLoot(),
      ]);

      if (!inMemoryCategoryCollectibles) {
        import('../data/compendiumLootTables')
          .then((mod) => {
            inMemoryCategoryCollectibles = mod.getAllCategoryCollectibles();
          })
          .catch(() => {});
      }

      const CATALOG_TTL_MS = 7 * 24 * 60 * 60 * 1000;
      const hasFreshCache =
        Boolean(cachedCatalog && cachedCatalog.duties.length > 50) &&
        Date.now() - (cachedCatalog?.updatedAt || 0) < CATALOG_TTL_MS;

      if (!hasFreshCache) {
        try {
          const res = await fetch('/api/compendium/catalog');
          if (res.ok) {
            const json = await res.json();
            if (Array.isArray(json?.duties) && json.duties.length > 0) {
              const updatedAt = typeof json.updatedAt === 'number' ? json.updatedAt : Date.now();
              await saveCachedCompendiumCatalog({ duties: json.duties, updatedAt });
            }
          }
        } catch {
          // keep offline fallback if server is unavailable
        }
      }
    } finally {
      prewarmPromise = null;
    }
  })();
  return prewarmPromise;
}

export async function clearCompendiumCache(): Promise<void> {
  inMemoryCatalog = null;
  inMemoryCatalogLoadedFromDb = false;
  inMemoryLootTables = null;
  inMemoryLootLoadedFromDb = false;
  try {
    localStorage.removeItem(LOCAL_CATALOG_KEY);
    localStorage.removeItem(LOCAL_COLLECTIBLES_KEY);
  } catch {
    // ignore
  }

  const db = await openCompendiumDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction([STORE_META, STORE_DUTY_LOOT], 'readwrite');
      tx.objectStore(STORE_META).clear();
      tx.objectStore(STORE_DUTY_LOOT).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}
