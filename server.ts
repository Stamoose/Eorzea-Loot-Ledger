import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { applyVisualBagSortToRawItems, registerFfxivSortMeta } from './src/utils/ffxivBagSorter';
import { getAuthenticCategory, isActualEquippableGear, isExplicitlyNonUniqueItem, isGenuineMateriaOrCatalyst, isVendorUnsellableItem } from './src/utils/itemClassificationHelper';
import { extractGarlandActualStats, extractXivapiActualStats, isSoulCrystalItem } from './src/utils/actualGearStats';
import { stripFFXIVDescriptionMarkup } from './src/utils/catalogCrossReference';
import {
  COMMON_FFXIV_PLACE_NAMES,
  PHOENIX_DOWN_STARTING_VENDORS,
  mergeAndSortVendors,
} from './src/utils/vendorSortHelper';
import type { VendorPurchaseUtility } from './src/types/ffxiv';

dotenv.config();

const CACHE_DIR = path.join(process.cwd(), '.cache');
try {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }
} catch {}

const SNAPSHOT_CACHE_FILE = path.join(CACHE_DIR, 'snapshot_cache.json');
const CURRENCY_CACHE_FILE = path.join(CACHE_DIR, 'currency_cache.json');
const ITEM_METADATA_CACHE_FILE = path.join(CACHE_DIR, 'item_metadata_cache.json');
const ITEM_RECIPES_CACHE_FILE = path.join(CACHE_DIR, 'item_recipes_cache.json');

interface ServerCurrencyCacheState {
  currencies: Record<string, number>;
  currenciesById: Record<string, number>;
  character?: string;
  world?: string;
  updatedAt: number;
}

let cachedCurrencyState: ServerCurrencyCacheState | null = null;
try {
  if (fs.existsSync(CURRENCY_CACHE_FILE)) {
    const rawCur = fs.readFileSync(CURRENCY_CACHE_FILE, 'utf-8');
    const parsedCur = JSON.parse(rawCur);
    if (parsedCur && typeof parsedCur === 'object') {
      cachedCurrencyState = {
        currencies: parsedCur.currencies && typeof parsedCur.currencies === 'object' ? parsedCur.currencies : {},
        currenciesById: parsedCur.currenciesById && typeof parsedCur.currenciesById === 'object' ? parsedCur.currenciesById : {},
        character: typeof parsedCur.character === 'string' ? parsedCur.character : undefined,
        world: typeof parsedCur.world === 'string' ? parsedCur.world : undefined,
        updatedAt: Number(parsedCur.updatedAt) || Date.now(),
      };
    }
  }
} catch {}

function extractServerCurrencyMaps(payload: any): {
  currencies: Record<string, number>;
  currenciesById: Record<string, number>;
} {
  const currencies: Record<string, number> = {};
  const currenciesById: Record<string, number> = {};
  if (!payload || typeof payload !== 'object') return { currencies, currenciesById };

  const ingest = (obj: unknown, target: Record<string, number>) => {
    if (!obj || typeof obj !== 'object') return;
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      const n = Number(v);
      if (!isNaN(n) && n >= 0) {
        target[String(k)] = Math.floor(n);
      }
    }
  };

  const scan = (node: any) => {
    if (!node || typeof node !== 'object') return;
    ingest(node.currencies, currencies);
    ingest(node.Currencies, currencies);
    ingest(node.currency, currencies);
    ingest(node.Currency, currencies);
    ingest(node.currenciesById, currenciesById);
    ingest(node.CurrenciesById, currenciesById);
  };

  scan(payload);
  if (payload.data) scan(payload.data);
  if (payload.payload) scan(payload.payload);

  return { currencies, currenciesById };
}

function mergeAndPersistServerCurrencies(
  payload: any,
  charName?: string,
  worldName?: string
): ServerCurrencyCacheState | null {
  const { currencies, currenciesById } = extractServerCurrencyMaps(payload);
  const hasIncoming = Object.keys(currencies).length > 0 || Object.keys(currenciesById).length > 0;
  if (!hasIncoming) return cachedCurrencyState;

  const sameChar =
    !cachedCurrencyState ||
    !charName ||
    !cachedCurrencyState.character ||
    (cachedCurrencyState.character === charName &&
      (!worldName || !cachedCurrencyState.world || cachedCurrencyState.world === worldName));

  const nextState: ServerCurrencyCacheState = {
    currencies: sameChar
      ? { ...(cachedCurrencyState?.currencies || {}), ...currencies }
      : { ...currencies },
    currenciesById: sameChar
      ? { ...(cachedCurrencyState?.currenciesById || {}), ...currenciesById }
      : { ...currenciesById },
    character: charName || cachedCurrencyState?.character,
    world: worldName || cachedCurrencyState?.world,
    updatedAt: Date.now(),
  };

  cachedCurrencyState = nextState;
  try {
    fs.writeFileSync(CURRENCY_CACHE_FILE, JSON.stringify(nextState), 'utf-8');
  } catch {}
  return cachedCurrencyState;
}

// In-memory & persisted item metadata cache
let itemMetadataCache: Record<number, any> = {};
try {
  const legacyItemCache = path.join(process.cwd(), 'item_metadata_cache.json');
  if (fs.existsSync(ITEM_METADATA_CACHE_FILE)) {
    const raw = fs.readFileSync(ITEM_METADATA_CACHE_FILE, 'utf-8');
    itemMetadataCache = JSON.parse(raw);
    Object.values(itemMetadataCache).forEach((entry: any) => {
      if (entry && entry.id && Array.isArray(entry.sortTuple)) {
        registerFfxivSortMeta(Number(entry.id), entry.sortTuple);
      }
      if (entry && entry.name && typeof entry.itemLevel === 'number' && entry.itemLevel > 1) {
        entry.itemLevel = inferServerGearItemLevel(entry.name, entry.itemLevel);
      }
    });
    console.log(`[Item Resolver] Loaded ${Object.keys(itemMetadataCache).length} cached items from disk.`);
  } else if (fs.existsSync(legacyItemCache)) {
    const raw = fs.readFileSync(legacyItemCache, 'utf-8');
    itemMetadataCache = JSON.parse(raw);
    fs.writeFileSync(ITEM_METADATA_CACHE_FILE, raw, 'utf-8');
    try { fs.unlinkSync(legacyItemCache); } catch {}
  }
} catch (e) {
  console.warn('[Item Resolver] Failed to load item metadata cache:', e);
}

let saveCacheTimeout: ReturnType<typeof setTimeout> | null = null;
function saveItemMetadataCache() {
  if (saveCacheTimeout) clearTimeout(saveCacheTimeout);
  saveCacheTimeout = setTimeout(() => {
    try {
      fs.writeFileSync(ITEM_METADATA_CACHE_FILE, JSON.stringify(itemMetadataCache), 'utf-8');
    } catch {}
  }, 500);
}

// In-memory & persisted XIVAPI v2 Recipe cache keyed by itemId
let itemRecipesCache: Record<number, { recipes: any[]; updatedAt: number }> = {};
try {
  if (fs.existsSync(ITEM_RECIPES_CACHE_FILE)) {
    const raw = fs.readFileSync(ITEM_RECIPES_CACHE_FILE, 'utf-8');
    itemRecipesCache = JSON.parse(raw) || {};
  }
} catch {}

let saveRecipesCacheTimeout: ReturnType<typeof setTimeout> | null = null;
function saveItemRecipesCache() {
  if (saveRecipesCacheTimeout) clearTimeout(saveRecipesCacheTimeout);
  saveRecipesCacheTimeout = setTimeout(() => {
    try {
      fs.writeFileSync(ITEM_RECIPES_CACHE_FILE, JSON.stringify(itemRecipesCache), 'utf-8');
    } catch {}
  }, 500);
}

function mapCraftTypeToJobAbbr(craftTypeName: string): string {
  const c = (craftTypeName || '').toLowerCase().trim();
  if (c.includes('woodworking')) return 'CRP';
  if (c.includes('smithing')) return 'BSM';
  if (c.includes('armorcraft')) return 'ARM';
  if (c.includes('goldsmithing')) return 'GSM';
  if (c.includes('leatherworking')) return 'LTW';
  if (c.includes('clothcraft')) return 'WVR';
  if (c.includes('alchemy')) return 'ALC';
  if (c.includes('cooking')) return 'CUL';
  return craftTypeName || 'DoH';
}

function normalizeXivapiRecipeRow(row: any, targetItemId: number, role: 'result' | 'ingredient') {
  const fields = row?.fields;
  if (!fields) return null;
  const resultItemId = Number(fields.ItemResult?.row_id || fields.ItemResult?.value || 0);
  const resultItemName = String(fields.ItemResult?.fields?.Name || '').trim();
  if (!resultItemId || !resultItemName) return null;

  const resultIconPath = fields.ItemResult?.fields?.Icon?.path_hr1 || fields.ItemResult?.fields?.Icon?.path || '';
  const resultItemIcon = resultIconPath
    ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(resultIconPath)}&format=png`
    : '';

  const rawIngredients = Array.isArray(fields.Ingredient) ? fields.Ingredient : [];
  const rawAmounts = Array.isArray(fields.AmountIngredient) ? fields.AmountIngredient : [];
  const ingredients: { itemId: number; name: string; quantity: number; icon?: string }[] = [];

  for (let i = 0; i < rawIngredients.length; i++) {
    const ing = rawIngredients[i];
    const ingId = Number(ing?.row_id || ing?.value || 0);
    const ingName = String(ing?.fields?.Name || '').trim();
    const qty = Number(rawAmounts[i] || 0);
    const ingIconPath = ing?.fields?.Icon?.path_hr1 || ing?.fields?.Icon?.path || '';
    const ingIcon = ingIconPath
      ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(ingIconPath)}&format=png`
      : '';
    if (ingId > 0 && ingName && qty > 0) {
      ingredients.push({
        itemId: ingId,
        name: ingName,
        quantity: qty,
        ...(ingIcon ? { icon: ingIcon } : {}),
      });
    }
  }

  const amountResult = Math.max(1, Number(fields.AmountResult || 1));
  const targetIngTotal = ingredients
    .filter((ing) => ing.itemId === targetItemId)
    .reduce((sum, ing) => sum + ing.quantity, 0);

  const craftTypeName = String(fields.CraftType?.fields?.Name || '').trim();
  const job = mapCraftTypeToJobAbbr(craftTypeName);
  const level = Number(fields.RecipeLevelTable?.fields?.ClassJobLevel || 1);
  const stars = Number(fields.RecipeLevelTable?.fields?.Stars || 0);
  const secretBookId = Number(fields.SecretRecipeBook?.row_id || fields.SecretRecipeBook?.value || 0);
  const secretBookName = String(fields.SecretRecipeBook?.fields?.Name || '').trim();
  const isMasterRecipe = secretBookId > 0 && Boolean(secretBookName);

  return {
    recipeId: Number(row.row_id || 0),
    recipeName: resultItemName,
    job,
    level,
    stars,
    countNeeded: role === 'ingredient' ? Math.max(1, targetIngTotal) : amountResult,
    resultItemId,
    resultItemName,
    ...(resultItemIcon ? { resultItemIcon } : {}),
    amountResult,
    isMasterRecipe,
    masterRecipeBook: isMasterRecipe ? secretBookName : undefined,
    role,
    ingredients,
  };
}

async function fetchRecipesForItemFromXivapi(itemId: number): Promise<{ recipes: any[]; verified: boolean }> {
  if (!itemId || itemId <= 0) return { recipes: [], verified: true };

  const cached = itemRecipesCache[itemId];
  const RECIPE_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  const hasIconsPopulated =
    cached &&
    Array.isArray(cached.recipes) &&
    cached.recipes.every(
      (r: any) =>
        (!r.resultItemId || Boolean(r.resultItemIcon)) &&
        (!Array.isArray(r.ingredients) || r.ingredients.every((ing: any) => !ing.itemId || Boolean(ing.icon)))
    );
  if (
    cached &&
    Array.isArray(cached.recipes) &&
    hasIconsPopulated &&
    Date.now() - (cached.updatedAt || 0) < RECIPE_CACHE_TTL_MS
  ) {
    return { recipes: cached.recipes, verified: true };
  }

  const fieldsParam =
    'CraftType.Name,RecipeLevelTable.ClassJobLevel,RecipeLevelTable.Stars,ItemResult.Name,ItemResult.Icon,AmountResult,Ingredient[].Name,Ingredient[].Icon,AmountIngredient,SecretRecipeBook.Name';
  const browserHeaders = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    Accept: 'application/json, text/plain, */*',
  };

  const querySheet = async (queryExpr: string, limit: number) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    try {
      const url = `https://v2.xivapi.com/api/search?sheets=Recipe&query=${encodeURIComponent(queryExpr)}&fields=${encodeURIComponent(fieldsParam)}&limit=${limit}`;
      const r = await fetch(url, { headers: browserHeaders, signal: controller.signal });
      if (!r.ok) return { ok: false, results: [] as any[] };
      const json = await r.json();
      return { ok: true, results: Array.isArray(json?.results) ? json.results : [] };
    } catch {
      return { ok: false, results: [] as any[] };
    } finally {
      clearTimeout(timeout);
    }
  };

  const [asResult, asIngredient] = await Promise.all([
    querySheet(`ItemResult=${itemId}`, 10),
    querySheet(`Ingredient[]=${itemId}`, 24),
  ]);

  const byRecipeId = new Map<number, any>();
  for (const row of asResult.results) {
    const normalized = normalizeXivapiRecipeRow(row, itemId, 'result');
    if (normalized && normalized.recipeId > 0) {
      byRecipeId.set(normalized.recipeId, normalized);
    }
  }
  for (const row of asIngredient.results) {
    const normalized = normalizeXivapiRecipeRow(row, itemId, 'ingredient');
    if (normalized && normalized.recipeId > 0 && !byRecipeId.has(normalized.recipeId)) {
      byRecipeId.set(normalized.recipeId, normalized);
    }
  }

  const recipes = Array.from(byRecipeId.values()).sort((a, b) => {
    if (a.role !== b.role) return a.role === 'result' ? -1 : 1;
    if (a.level !== b.level) return a.level - b.level;
    return a.resultItemName.localeCompare(b.resultItemName);
  });

  const verified = asResult.ok && asIngredient.ok;
  if (verified) {
    itemRecipesCache[itemId] = { recipes, updatedAt: Date.now() };
    saveItemRecipesCache();
  }

  return { recipes, verified };
}

// Helper to normalize item category
function mapServerNumericUiCategory(numCat: number): string | undefined {
  if (isNaN(numCat)) return undefined;
  if (numCat === 94) return 'Orchestrion Roll';
  if (numCat === 57 || (numCat >= 64 && numCat <= 80) || numCat === 82 || numCat === 95) {
    return 'Furnishing';
  }
  if (numCat === 44) return 'Medicine';
  if (numCat === 46) return 'Meal';
  if (numCat === 58 || numCat === 60 || numCat === 83) return 'Materia';
  if (
    numCat === 45 ||
    (numCat >= 47 && numCat <= 56) ||
    numCat === 59 ||
    (numCat >= 90 && numCat <= 93) ||
    (numCat >= 101 && numCat <= 104)
  ) {
    return 'Ingredient';
  }
  if (numCat === 100) return 'Currency';
  if (numCat === 61 || numCat === 63 || numCat === 81 || numCat === 85 || numCat === 86) {
    return 'Miscellany';
  }
  if (
    (numCat >= 1 && numCat <= 38) ||
    (numCat >= 40 && numCat <= 43) ||
    numCat === 62 ||
    numCat === 84 ||
    (numCat >= 87 && numCat <= 89) ||
    (numCat >= 96 && numCat <= 99) ||
    (numCat >= 105 && numCat <= 115)
  ) {
    return 'Body';
  }
  return undefined;
}

function normalizeServerCategory(
  rawCategory: string | number | undefined,
  itemName: string = '',
  itemLevel: number = 1,
  equipLevel: number = 0,
  description: string = ''
): string {
  const numCat =
    typeof rawCategory === 'number'
      ? rawCategory
      : typeof rawCategory === 'string' && /^\d+$/.test(rawCategory.trim())
      ? parseInt(rawCategory.trim(), 10)
      : NaN;
  const mappedNumCat = mapServerNumericUiCategory(numCat);
  const effectiveRawCat =
    mappedNumCat || (typeof rawCategory === 'string' && !/^\d+$/.test(rawCategory.trim()) ? rawCategory : undefined);
  const c = (effectiveRawCat || '').toLowerCase().trim();
  const n = (itemName || '').toLowerCase().trim();

  if (n) {
    return getAuthenticCategory(
      itemName,
      effectiveRawCat,
      itemLevel,
      equipLevel,
      description
    );
  }

  if (c.includes('orchestrion') || c === 'music & orchestrion') {
    return 'Music & Orchestrion';
  }
  if (c.includes('furnishing') || c.includes('housing') || c.includes('painting') || c.includes('tabletop') || c.includes('wall-mounted')) {
    return 'Housing & Furnishing';
  }
  if (c.includes('token') || c.includes('totem') || c.includes('catalog')) return 'Raid Totem & Token';
  if (c.includes('currency') || c.includes('scrip') || c.includes('coin') || c.includes('tomestone') || c.includes('voucher')) return 'Currency & Scrip';
  if (isGenuineMateriaOrCatalyst(n, effectiveRawCat)) return 'Materia & Catalyst';
  if (c.includes('meal') || c.includes('medicine') || c.includes('potion') || c.includes('drink')) return 'Food & Tincture';
  if (c.includes('material') || c.includes('ingredient') || c.includes('part') || c.includes('metal') || c.includes('cloth') || c.includes('leather')) return 'Crafting Material';
  return 'Miscellany & Salvage';
}

function inferServerGearItemLevel(itemName: string, rawIlvl?: number): number {
  const nameLower = (itemName || '').toLowerCase();
  if (nameLower.startsWith('soul of the ')) return 1;
  if (nameLower.includes('aac heavyweight') || nameLower.includes('heavyweight')) {
    const isWeapon =
      nameLower.includes('twinfangs') ||
      nameLower.includes('blade') ||
      nameLower.includes('sword') ||
      nameLower.includes('axe') ||
      nameLower.includes('bow') ||
      nameLower.includes('lance') ||
      nameLower.includes('spear') ||
      nameLower.includes('rod') ||
      nameLower.includes('cane') ||
      nameLower.includes('codex') ||
      nameLower.includes('grimoire') ||
      nameLower.includes('astrometer') ||
      nameLower.includes('wings') ||
      nameLower.includes('chakrams') ||
      nameLower.includes('war quoits') ||
      nameLower.includes('scythe') ||
      nameLower.includes('zaghnal') ||
      nameLower.includes('fangs') ||
      nameLower.includes('pistol') ||
      nameLower.includes('musketoon') ||
      nameLower.includes('rapier') ||
      nameLower.includes('tuck') ||
      nameLower.includes('katana') ||
      nameLower.includes('samurai') ||
      nameLower.includes('gunblade') ||
      nameLower.includes('bayonet') ||
      nameLower.includes('fists') ||
      nameLower.includes('knuckles') ||
      nameLower.includes('tonfa') ||
      nameLower.includes('brush') ||
      nameLower.includes('round brush');
    return isWeapon ? 795 : 790;
  }
  if (nameLower.includes('augmented bygone brass')) return 790;
  if (nameLower.includes('bygone brass')) return 780;
  if (nameLower.includes("augmented courtly lover's") || nameLower.includes('augmented courtly lover')) return 780;
  if (nameLower.includes("courtly lover's") || nameLower.includes('courtly lover')) return 770;
  if (nameLower.includes('augmented historia')) return 760;
  if (nameLower.includes('aac cruiserweight') || nameLower.includes('cruiserweight')) return 760;
  if (nameLower.includes('historia')) return 750;
  if (nameLower.includes('augmented ceremonial')) return 750;
  if (nameLower.includes('ceremonial')) return 740;
  if (nameLower.includes('aac light-heavyweight') || nameLower.includes('light-heavyweight')) return 730;
  if (nameLower.includes('augmented quetzalli')) return 730;
  if (nameLower.includes('quetzalli')) return 720;
  if (nameLower.includes('augmented archeo kingdom')) return 720;
  if (nameLower.includes('archeo kingdom')) return 710;
  return rawIlvl && rawIlvl > 0 ? rawIlvl : 1;
}

// Helper to fetch item details from XIVAPI v2 / GarlandTools / XIVAPI v1
async function resolveItemDataFromRemote(itemId: number): Promise<any | null> {
  if (!itemId || itemId <= 0) return null;
  const cachedSingle = itemMetadataCache[itemId];
  const needsUiCatRefresh =
    cachedSingle &&
    !cachedSingle.uiCategory &&
    (cachedSingle.itemLevel <= 1 ||
      cachedSingle.category === 'Miscellany & Salvage' ||
      (cachedSingle.category === 'Gear & Glamour' &&
        ((cachedSingle.equipLevel || 0) <= 1 ||
          (Array.isArray(cachedSingle.sortTuple) && cachedSingle.sortTuple[1] >= 5))));
  const isSuspectCachedIlvl =
    cachedSingle &&
    (cachedSingle.equipLevel || 0) > 1 &&
    (!cachedSingle.itemLevel || cachedSingle.itemLevel <= 1);
  const needsLevelItemRefresh =
    cachedSingle &&
    cachedSingle.uiCategory !== 'Outfits' &&
    (isSuspectCachedIlvl ||
      ((cachedSingle.category === 'Gear & Glamour' || Boolean(cachedSingle.uiCategory)) &&
        (!cachedSingle.itemLevel || (cachedSingle.itemLevel <= 1 && !cachedSingle.verifiedLevelItem))));
  const needsActualStatsRefresh =
    cachedSingle &&
    (cachedSingle.category === 'Gear & Glamour' || isSoulCrystalItem(cachedSingle)) &&
    !cachedSingle.verifiedActualStats;
  if (
    cachedSingle &&
    cachedSingle.name &&
    !cachedSingle.name.startsWith('Item #') &&
    cachedSingle.itemLevel !== 710 &&
    !needsUiCatRefresh &&
    !needsLevelItemRefresh &&
    !needsActualStatsRefresh
  ) {
    const cachedGear = isActualEquippableGear(
      cachedSingle.name,
      cachedSingle.uiCategory || cachedSingle.category,
      cachedSingle.equipLevel,
      cachedSingle.description
    );
    const cachedNonUnique = isExplicitlyNonUniqueItem(cachedSingle.name, cachedSingle.id);
    const cachedUnsellable = isVendorUnsellableItem(
      cachedSingle.name,
      cachedSingle.category,
      undefined,
      undefined,
      cachedSingle.isUntradable,
      cachedSingle.description
    );
    return {
      ...cachedSingle,
      itemLevel: cachedGear ? cachedSingle.itemLevel : 0,
      vendorSellPrice: cachedUnsellable ? 0 : (cachedSingle.vendorSellPrice || 0),
      ...(cachedNonUnique ? { isUnique: false } : {}),
    };
  }

  const browserHeaders = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    Accept: 'application/json, text/plain, */*',
  };

  // 1. Try XIVAPI v2 first (complete through Dawntrail Patch 7.4 with crisp high-res icons)
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    let res: Response;
    try {
      res = await fetch(
        `https://v2.xivapi.com/api/sheet/Item/${itemId}?fields=Name,Icon,LevelItem.value,LevelEquip,EquipSlotCategory,Rarity,ItemUICategory.Name,ItemUICategory.OrderMajor,ItemUICategory.OrderMinor,ItemSortCategory.Param,PriceLow,CanBeHq,Description,IsUntradable,IsUnique,DyeCount,ClassJobCategory.Name,DefensePhys,DefenseMag,DamagePhys,DamageMag,Delayms,Block,BlockRate,MateriaSlotCount,IsAdvancedMeldingPermitted,Desynth,BaseParam[].Name,BaseParamValue`,
        {
          headers: browserHeaders,
          signal: controller.signal,
        }
      );
    } finally {
      clearTimeout(timeout);
    }

    if (res.ok) {
      const data = await res.json();
      const fields = data?.fields;
      if (fields && fields.Name && !fields.Name.startsWith('Item #')) {
        const iconPath = fields.Icon?.path_hr1 || fields.Icon?.path || '';
        const iconUrl = iconPath
          ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(iconPath)}&format=png`
          : '';
        const rawIlvl = typeof fields.LevelItem?.value === 'number'
          ? fields.LevelItem.value
          : typeof fields.LevelItem === 'number'
          ? fields.LevelItem
          : 1;
        const resolvedIlvl = inferServerGearItemLevel(fields.Name, rawIlvl);
        const uiCatName = fields.ItemUICategory?.fields?.Name || '';
        const equipSlotId =
          typeof fields.EquipSlotCategory?.row_id === 'number'
            ? fields.EquipSlotCategory.row_id
            : typeof fields.EquipSlotCategory?.value === 'number'
            ? fields.EquipSlotCategory.value
            : 0;
        const rawEquipLvl = typeof fields.LevelEquip === 'number' ? fields.LevelEquip : 0;
        const equipLvl = equipSlotId > 0 ? rawEquipLvl : 0;
        const sortParam = typeof fields.ItemSortCategory?.fields?.Param === 'number' ? fields.ItemSortCategory.fields.Param : undefined;
        const orderMajor = typeof fields.ItemUICategory?.fields?.OrderMajor === 'number' ? fields.ItemUICategory.fields.OrderMajor : 0;
        const orderMinor = typeof fields.ItemUICategory?.fields?.OrderMinor === 'number' ? fields.ItemUICategory.fields.OrderMinor : 0;
        const sortTuple: [number, number, number, number] | undefined =
          sortParam !== undefined && sortParam > 0 ? [sortParam, orderMajor, orderMinor, rawIlvl || 1] : undefined;
        if (sortTuple) {
          registerFfxivSortMeta(itemId, sortTuple);
        }
        const cleanedDesc = stripFFXIVDescriptionMarkup(fields.Description);
        const normalizedCat = normalizeServerCategory(uiCatName, fields.Name, resolvedIlvl, equipLvl, cleanedDesc);
        const isGearForIlvl = isActualEquippableGear(fields.Name, normalizedCat, equipLvl, cleanedDesc);
        const isSoulCrystal = isSoulCrystalItem({ name: fields.Name, uiCategory: uiCatName });
        const actualStats = extractXivapiActualStats(fields, isSoulCrystal);

        const itemObj = {
          id: itemId,
          name: fields.Name,
          icon: iconUrl,
          itemLevel: isGearForIlvl || equipSlotId > 0 ? resolvedIlvl : 0,
          equipLevel: equipLvl,
          equipSlotCategory: equipSlotId,
          uiCategory: uiCatName || undefined,
          classJobCategory: fields.ClassJobCategory?.fields?.Name || undefined,
          dyeCount: typeof fields.DyeCount === 'number' ? fields.DyeCount : undefined,
          rarity: fields.Rarity === 7 ? 'relic' : fields.Rarity >= 3 ? 'rare' : 'common',
          category: normalizedCat,
          description: cleanedDesc || '',
          canBeHQ: Boolean(fields.CanBeHq),
          vendorSellPrice: isVendorUnsellableItem(fields.Name, normalizedCat, undefined, undefined, Boolean(fields.IsUntradable), cleanedDesc)
            ? 0
            : (fields.PriceLow || 0),
          isUntradable: Boolean(fields.IsUntradable),
          isUnique: isExplicitlyNonUniqueItem(fields.Name, itemId) ? false : Boolean(fields.IsUnique),
          actualStats,
          sortTuple,
          verifiedLevelItem: true,
          verifiedActualStats: true,
        };

        itemMetadataCache[itemId] = itemObj;
        saveItemMetadataCache();
        return itemObj;
      }
    }
  } catch (e) {
    // XIVAPI v2 fallback
  }

  // 2. Try GarlandTools direct item document fallback
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    let res: Response;
    try {
      res = await fetch(`https://www.garlandtools.org/db/doc/item/en/3/${itemId}.json`, {
        headers: browserHeaders,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    if (res.ok) {
      const data = await res.json();
      if (data && data.item && data.item.name) {
        const it = data.item;
        const iconNum = it.icon;
        const iconUrl = iconNum
          ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(`ui/icon/${String(Math.floor(Number(iconNum) / 1000) * 1000).padStart(6, '0')}/${String(iconNum).padStart(6, '0')}_hr1.tex`)}&format=png`
          : '';

        const isUntradable = it.unlistable === 1 || it.tradeable === 0 || it.name.toLowerCase().includes('historia');
        const resolvedIlvl = inferServerGearItemLevel(it.name, it.ilvl);

        const isEquippableSlot = Number(it.slot) > 0;
        const equipLvl = isEquippableSlot ? (it.elvl || 1) : 0;
        const cleanedGtDesc = stripFFXIVDescriptionMarkup(it.description);
        const normalizedCat = isEquippableSlot ? 'Gear & Glamour' : normalizeServerCategory(it.category, it.name, resolvedIlvl, equipLvl, cleanedGtDesc);
        const isGearForIlvl = isActualEquippableGear(it.name, normalizedCat, equipLvl, cleanedGtDesc);
        const isSoulCrystal = isSoulCrystalItem({ name: it.name, uiCategory: Number(it.category) === 62 ? 'Soul Crystal' : undefined });
        const actualStats = extractGarlandActualStats(it, isSoulCrystal);
        const itemObj = {
          id: itemId,
          name: it.name,
          icon: iconUrl,
          itemLevel: isGearForIlvl ? resolvedIlvl : 0,
          equipLevel: equipLvl,
          uiCategory: Number(it.category) === 62 ? 'Soul Crystal' : (it.category !== undefined ? String(it.category) : undefined),
          classJobCategory: typeof it.jobCategories === 'string' && it.jobCategories.trim() ? it.jobCategories.trim() : undefined,
          rarity: it.rarity >= 3 ? 'rare' : 'common',
          category: normalizedCat,
          description: cleanedGtDesc || '',
          canBeHQ: Boolean(it.hq),
          vendorSellPrice: isVendorUnsellableItem(it.name, normalizedCat, undefined, undefined, isUntradable, cleanedGtDesc)
            ? 0
            : (it.sell_price || 0),
          isUntradable: isUntradable,
          isUnique: isExplicitlyNonUniqueItem(it.name, itemId) ? false : it.unique === 1,
          actualStats,
          marketBoard: {
            isTradable: !isUntradable,
            marketEstimateGil: 0,
            isLiveUniversalis: false,
          },
          verifiedLevelItem: true,
          verifiedActualStats: true,
        };

        itemMetadataCache[itemId] = itemObj;
        saveItemMetadataCache();
        return itemObj;
      }
    }
  } catch (e) {
    // Garland fallback
  }

  // 3. Try XIVAPI v1
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    let res: Response;
    try {
      res = await fetch(`https://xivapi.com/Item/${itemId}?columns=ID,Name,Icon,IconHD,LevelItem,LevelEquip,EquipSlotCategoryTargetID,Rarity,ItemUICategory,PriceLow,PriceMid,CanBeHq,Description`, {
        headers: browserHeaders,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    if (res.ok) {
      const data = await res.json();
      if (data && data.Name && !data.Name.startsWith('Item #')) {
        const iconPath = data.IconHD || data.Icon || '';
        const iconUrl = iconPath
          ? iconPath.startsWith('http')
            ? iconPath
            : `https://xivapi.com${iconPath.startsWith('/') ? '' : '/'}${iconPath}`
          : '';
        const rawIlvl = typeof data.LevelItem === 'number' ? data.LevelItem : 1;
        const equipSlotId = typeof data.EquipSlotCategoryTargetID === 'number' ? data.EquipSlotCategoryTargetID : 0;
        const equipLvl = equipSlotId > 0 && typeof data.LevelEquip === 'number' ? data.LevelEquip : 0;
        const resolvedIlvl = inferServerGearItemLevel(data.Name, rawIlvl);
        const cleanedXivDesc = stripFFXIVDescriptionMarkup(data.Description);
        const normalizedCat = normalizeServerCategory(data.ItemUICategory?.Name, data.Name, rawIlvl, equipLvl, cleanedXivDesc);
        const isGearForIlvl = isActualEquippableGear(data.Name, normalizedCat, equipLvl, cleanedXivDesc);

        const itemObj = {
          id: itemId,
          name: data.Name,
          icon: iconUrl,
          itemLevel: isGearForIlvl || equipSlotId > 0 ? resolvedIlvl : 0,
          equipLevel: equipLvl,
          uiCategory: data.ItemUICategory?.Name || undefined,
          rarity: data.Rarity === 7 ? 'relic' : data.Rarity >= 3 ? 'rare' : 'common',
          category: normalizedCat,
          description: cleanedXivDesc || '',
          canBeHQ: Boolean(data.CanBeHq),
          vendorSellPrice: isVendorUnsellableItem(data.Name, normalizedCat, undefined, undefined, undefined, cleanedXivDesc)
            ? 0
            : (data.PriceLow || 0),
          verifiedLevelItem: true,
        };

        itemMetadataCache[itemId] = itemObj;
        saveItemMetadataCache();
        return itemObj;
      }
    }
  } catch (e) {
    // XIVAPI fallback
  }

  return null;
}

/**
 * Fast multi-row batch resolver using XIVAPI v2 (`?rows=id1,id2,...`) with fallback to resolveItemDataFromRemote.
 * Resolves 50-100 item IDs per HTTP request (~150ms per 50 items) so 740 Glamour Dresser items resolve in ~1.5s.
 */
async function resolveItemBatchFromRemote(ids: number[]): Promise<Record<number, any>> {
  const results: Record<number, any> = {};
  const missingIds: number[] = [];

  for (const rawId of ids) {
    const itemId = rawId > 1000000 ? rawId % 1000000 : rawId;
    if (!itemId || isNaN(itemId) || itemId <= 0) continue;
    const cached = itemMetadataCache[itemId];
    const hasStale710 = cached && cached.itemLevel === 710 && !String(cached.name || '').toLowerCase().includes('archeo kingdom');
    const hasSortTuple = cached && Array.isArray(cached.sortTuple) && cached.sortTuple.length === 4;
    const missingUiCat =
      cached &&
      !cached.uiCategory &&
      (cached.itemLevel <= 1 ||
        cached.category === 'Miscellany & Salvage' ||
        (cached.category === 'Gear & Glamour' &&
          ((cached.equipLevel || 0) <= 1 ||
            (Array.isArray(cached.sortTuple) && cached.sortTuple[1] >= 5))));
    const isSuspectCachedIlvl =
      cached &&
      (cached.equipLevel || 0) > 1 &&
      (!cached.itemLevel || cached.itemLevel <= 1);
    const needsLevelItemRefresh =
      cached &&
      cached.uiCategory !== 'Outfits' &&
      (isSuspectCachedIlvl ||
        ((cached.category === 'Gear & Glamour' || Boolean(cached.uiCategory)) &&
          (!cached.itemLevel || (cached.itemLevel <= 1 && !cached.verifiedLevelItem))));
    const needsActualStatsRefresh =
      cached &&
      (cached.category === 'Gear & Glamour' || isSoulCrystalItem(cached)) &&
      !cached.verifiedActualStats;
    const needsClassJobRefresh =
      cached &&
      cached.category === 'Gear & Glamour' &&
      (!cached.classJobCategory || !cached.uiCategory);
    if (
      cached &&
      cached.name &&
      !cached.name.startsWith('Item #') &&
      cached.icon &&
      !hasStale710 &&
      hasSortTuple &&
      !missingUiCat &&
      !needsLevelItemRefresh &&
      !needsActualStatsRefresh &&
      !needsClassJobRefresh
    ) {
      registerFfxivSortMeta(itemId, cached.sortTuple);
      const cachedGear = isActualEquippableGear(
        cached.name,
        cached.uiCategory || cached.category,
        cached.equipLevel,
        cached.description
      );
      const cachedNonUnique = isExplicitlyNonUniqueItem(cached.name, itemId);
      const cachedUnsellable = isVendorUnsellableItem(
        cached.name,
        cached.category,
        undefined,
        undefined,
        cached.isUntradable,
        cached.description
      );
      results[itemId] = {
        ...cached,
        itemLevel: cachedGear ? cached.itemLevel : 0,
        vendorSellPrice: cachedUnsellable ? 0 : (cached.vendorSellPrice || 0),
        ...(cachedNonUnique ? { isUnique: false } : {}),
      };
    } else {
      missingIds.push(itemId);
    }
  }

  if (missingIds.length === 0) {
    return results;
  }

  const uniqueMissing = Array.from(new Set(missingIds));
  const browserHeaders = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    Accept: 'application/json, text/plain, */*',
  };

  let updatedCache = false;
  const BATCH_SIZE = 50;

  for (let i = 0; i < uniqueMissing.length; i += BATCH_SIZE) {
    const chunk = uniqueMissing.slice(i, i + BATCH_SIZE);
    const unresolvedInChunk = new Set<number>(chunk);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const url = `https://v2.xivapi.com/api/sheet/Item?rows=${chunk.join(',')}&fields=Name,Icon,LevelItem.value,LevelEquip,EquipSlotCategory,Rarity,ItemUICategory.Name,ItemUICategory.OrderMajor,ItemUICategory.OrderMinor,ItemSortCategory.Param,PriceLow,CanBeHq,Description,IsUntradable,IsUnique,DyeCount,ClassJobCategory.Name,DefensePhys,DefenseMag,DamagePhys,DamageMag,Delayms,Block,BlockRate,MateriaSlotCount,IsAdvancedMeldingPermitted,Desynth,BaseParam[].Name,BaseParamValue`;
      const res = await fetch(url, {
        headers: browserHeaders,
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.rows)) {
          for (const row of data.rows) {
            const rowId = Number(row?.row_id);
            const fields = row?.fields;
            if (rowId > 0 && fields && fields.Name && !String(fields.Name).startsWith('Item #')) {
              const iconPath = fields.Icon?.path_hr1 || fields.Icon?.path || '';
              const iconUrl = iconPath
                ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(iconPath)}&format=png`
                : '';
              const rawIlvl =
                typeof fields.LevelItem?.value === 'number'
                  ? fields.LevelItem.value
                  : typeof fields.LevelItem === 'number'
                  ? fields.LevelItem
                  : 1;
              const resolvedIlvl = inferServerGearItemLevel(fields.Name, rawIlvl);
              const equipSlotId =
                typeof fields.EquipSlotCategory?.row_id === 'number'
                  ? fields.EquipSlotCategory.row_id
                  : typeof fields.EquipSlotCategory?.value === 'number'
                  ? fields.EquipSlotCategory.value
                  : 0;
              const rawEquipLvl = typeof fields.LevelEquip === 'number' ? fields.LevelEquip : 0;
              const equipLvl = equipSlotId > 0 ? rawEquipLvl : 0;
              const uiCatName = fields.ItemUICategory?.fields?.Name || '';
              const sortParam = typeof fields.ItemSortCategory?.fields?.Param === 'number' ? fields.ItemSortCategory.fields.Param : undefined;
              const orderMajor = typeof fields.ItemUICategory?.fields?.OrderMajor === 'number' ? fields.ItemUICategory.fields.OrderMajor : 0;
              const orderMinor = typeof fields.ItemUICategory?.fields?.OrderMinor === 'number' ? fields.ItemUICategory.fields.OrderMinor : 0;
              const sortTuple: [number, number, number, number] | undefined =
                sortParam !== undefined && sortParam > 0 ? [sortParam, orderMajor, orderMinor, rawIlvl || 1] : undefined;
              if (sortTuple) {
                registerFfxivSortMeta(rowId, sortTuple);
              }
              const cleanedBatchDesc = stripFFXIVDescriptionMarkup(fields.Description);
              const normalizedCat = normalizeServerCategory(uiCatName, fields.Name, resolvedIlvl, equipLvl, cleanedBatchDesc);
              const isGearForIlvl = isActualEquippableGear(fields.Name, normalizedCat, equipLvl, cleanedBatchDesc);
              const isSoulCrystal = isSoulCrystalItem({ name: fields.Name, uiCategory: uiCatName });
              const actualStats = extractXivapiActualStats(fields, isSoulCrystal);

              const itemObj = {
                id: rowId,
                name: fields.Name,
                icon: iconUrl,
                itemLevel: isGearForIlvl || equipSlotId > 0 ? resolvedIlvl : 0,
                equipLevel: equipLvl,
                equipSlotCategory: equipSlotId,
                uiCategory: uiCatName || undefined,
                classJobCategory: fields.ClassJobCategory?.fields?.Name || undefined,
                dyeCount: typeof fields.DyeCount === 'number' ? fields.DyeCount : undefined,
                rarity: fields.Rarity === 7 ? 'relic' : fields.Rarity >= 3 ? 'rare' : 'common',
                category: normalizedCat,
                description: cleanedBatchDesc || '',
                canBeHQ: Boolean(fields.CanBeHq),
                vendorSellPrice: isVendorUnsellableItem(fields.Name, normalizedCat, undefined, undefined, Boolean(fields.IsUntradable), cleanedBatchDesc)
                  ? 0
                  : (fields.PriceLow || 0),
                isUntradable: Boolean(fields.IsUntradable),
                isUnique: isExplicitlyNonUniqueItem(fields.Name, rowId) ? false : Boolean(fields.IsUnique),
                actualStats,
                sortTuple,
                verifiedLevelItem: true,
                verifiedActualStats: true,
              };
              itemMetadataCache[rowId] = itemObj;
              results[rowId] = itemObj;
              unresolvedInChunk.delete(rowId);
              updatedCache = true;
            }
          }
        }
      }
    } catch {
      // Fallback to individual resolution below for any remaining IDs
    }

    if (unresolvedInChunk.size > 0) {
      const remaining = Array.from(unresolvedInChunk);
      for (let j = 0; j < remaining.length; j += 15) {
        const subChunk = remaining.slice(j, j + 15);
        await Promise.all(
          subChunk.map(async (id) => {
            const item = await resolveItemDataFromRemote(id);
            if (item) {
              results[id] = item;
            }
          })
        );
      }
    }
  }

  if (updatedCache) {
    saveItemMetadataCache();
  }

  return results;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Support all content types including raw strings and JSON up to 50MB
  app.use(express.json({ limit: '50mb' }));
  app.use(express.text({ limit: '50mb', type: ['text/plain', 'text/*', 'application/json', 'application/*'] }));
  app.use(express.raw({ limit: '50mb', type: '*/*' }));

  // Enable CORS for relay endpoints so native desktop plugins / external bridges can POST
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Relay-Channel, User-Agent');
    if (req.method === 'OPTIONS') {
      res.sendStatus(200);
      return;
    }
    next();
  });

  // In-memory relay subscriber and history management
  type SSEClient = {
    id: string;
    channel: string;
    res: express.Response;
  };
  const sseClients = new Map<string, SSEClient>();
  const channelHistory = new Map<string, any[]>();
  const globalEventLog: any[] = [];
  
  // Load cached snapshot or root inventory.json from disk if available
  let latestGlobalSnapshot: any = null;
  const WORKSPACE_INVENTORY_FILE = path.join(process.cwd(), 'inventory.json');
  
  function tryLoadDiskInventory() {
    try {
      // Refresh categories in itemMetadataCache using updated normalizeServerCategory (never perpetuate poisoned Gear/Miscellany!)
      const ambiguousCategories = new Set(['Gear & Glamour', 'Miscellany & Salvage', 'Materia & Catalyst']);
      const nonRareCategories = new Set(['Food & Tincture', 'Crafting Material', 'Housing & Furnishing', 'Music & Orchestrion']);
      let updatedMetaCache = false;
      for (const key of Object.keys(itemMetadataCache)) {
        const entry = itemMetadataCache[Number(key)];
        if (entry && entry.name) {
          const safeEquip = entry.uiCategory ? (entry.equipLevel || 0) : ((entry.equipLevel || 0) > 1 ? entry.equipLevel : 0);
          const rawCatHint =
            entry.uiCategory ||
            (entry.category && !ambiguousCategories.has(entry.category) ? entry.category : undefined);
          const nextCat = normalizeServerCategory(
            rawCatHint,
            entry.name,
            entry.itemLevel,
            safeEquip,
            entry.description || ''
          );
          if (nextCat && nextCat !== entry.category) {
            entry.category = nextCat;
            updatedMetaCache = true;
          }
          if (nextCat !== 'Gear & Glamour' && entry.equipLevel) {
            entry.equipLevel = 0;
            updatedMetaCache = true;
          }
          if (nonRareCategories.has(nextCat) && entry.rarity === 'rare') {
            entry.rarity = 'common';
            updatedMetaCache = true;
          }
        }
      }
      if (updatedMetaCache) {
        saveItemMetadataCache();
      }

      const legacySnapshotFile = path.join(process.cwd(), 'snapshot_cache.json');
      if (fs.existsSync(SNAPSHOT_CACHE_FILE)) {
        const raw = fs.readFileSync(SNAPSHOT_CACHE_FILE, 'utf-8');
        latestGlobalSnapshot = JSON.parse(raw);
        let updatedSnapshot = false;
        let categoriesChanged = false;
        if (Array.isArray(latestGlobalSnapshot?.items)) {
          latestGlobalSnapshot.items.forEach((it: any) => {
            const loc = String(it.location || '').toLowerCase();
            const isEquipLoc = loc === 'armory_chest' || loc === 'armoire' || loc === 'glamour_dresser' || loc === 'equipped' || Boolean(it.armoryCategory);
            const rawId = Number(it.itemId ?? it.ItemId ?? it.item_id ?? it.id ?? it.Id);
            const cached = rawId && itemMetadataCache[rawId] ? itemMetadataCache[rawId] : null;
            const itemName = it.itemName || it.name || cached?.name || '';
            const rawUiCat = it.uiCategory || cached?.uiCategory;
            const desc = it.description || cached?.description || '';
            const rawSnapHint =
              rawUiCat ||
              (it.category && !ambiguousCategories.has(it.category) ? it.category : undefined);
            const nextCat = isEquipLoc
              ? 'Gear & Glamour'
              : cached?.category ||
                normalizeServerCategory(
                  rawSnapHint,
                  itemName,
                  it.itemLevel || cached?.itemLevel,
                  cached?.equipLevel ?? ((it.equipLevel || 0) > 1 ? it.equipLevel : 0),
                  desc
                );
            if (nextCat && nextCat !== it.category) {
              it.category = nextCat;
              updatedSnapshot = true;
              categoriesChanged = true;
            }
            if (nextCat !== 'Gear & Glamour' && it.equipLevel) {
              it.equipLevel = 0;
              updatedSnapshot = true;
            }
            if (nonRareCategories.has(nextCat) && it.rarity === 'rare') {
              it.rarity = 'common';
              updatedSnapshot = true;
            }
            if (rawUiCat && it.uiCategory !== rawUiCat) {
              it.uiCategory = rawUiCat;
              updatedSnapshot = true;
            }
            if (desc && !it.description) {
              it.description = desc;
              updatedSnapshot = true;
            }
            if (cached) {
              if (cached.itemLevel && cached.itemLevel > 1 && (!it.itemLevel || it.itemLevel <= 1)) {
                it.itemLevel = cached.itemLevel;
                updatedSnapshot = true;
              }
              if (cached.equipLevel && !it.equipLevel) {
                it.equipLevel = cached.equipLevel;
                updatedSnapshot = true;
              }
              if (cached.icon && !it.icon) {
                it.icon = cached.icon;
                updatedSnapshot = true;
              }
              if (cached.name && (!it.itemName || it.itemName.startsWith('Item #'))) {
                it.itemName = cached.name;
                it.name = cached.name;
                updatedSnapshot = true;
              }
            }
          });
          const sortedItems = applyVisualBagSortToRawItems(
            latestGlobalSnapshot.items,
            latestGlobalSnapshot.bagSortMode === 'visual_odr' && !categoriesChanged,
            latestGlobalSnapshot.saddleBagSortMode === 'visual_odr',
            latestGlobalSnapshot.retainerSortMode === 'visual_odr',
            latestGlobalSnapshot.armorySortMode === 'visual_odr'
          );
          if (sortedItems !== latestGlobalSnapshot.items) {
            latestGlobalSnapshot.items = sortedItems;
            updatedSnapshot = true;
          }
        }
        if (Array.isArray(latestGlobalSnapshot?.equipped)) {
          latestGlobalSnapshot.equipped.forEach((g: any) => {
            const gId = Number(g.itemId ?? g.ItemId ?? g.id ?? g.Id);
            const cached = gId && itemMetadataCache[gId] ? itemMetadataCache[gId] : null;
            if (cached) {
              if (!g.itemName || g.itemName.startsWith('Item #')) { g.itemName = cached.name; updatedSnapshot = true; }
              if (!g.name || g.name.startsWith('Item #')) { g.name = cached.name; updatedSnapshot = true; }
              if (!g.icon && cached.icon) { g.icon = cached.icon; updatedSnapshot = true; }
            }
            const resolvedName = g.itemName || g.name || cached?.name || '';
            const inferredIlvl = inferServerGearItemLevel(
              resolvedName,
              (g.itemLevel && g.itemLevel !== 710) ? g.itemLevel : cached?.itemLevel
            );
            if (inferredIlvl && inferredIlvl !== g.itemLevel) {
              g.itemLevel = inferredIlvl;
              updatedSnapshot = true;
            }
          });
        }
        if (
          latestGlobalSnapshot &&
          (latestGlobalSnapshot.freeCompany === 'SOLAR' ||
            latestGlobalSnapshot.companyTag === 'SOLAR')
        ) {
          latestGlobalSnapshot = null;
          try { fs.unlinkSync(SNAPSHOT_CACHE_FILE); } catch {}
          return;
        }
        if (latestGlobalSnapshot) {
          const snapCur = extractServerCurrencyMaps(latestGlobalSnapshot);
          if (Object.keys(snapCur.currencies).length > 0 || Object.keys(snapCur.currenciesById).length > 0) {
            mergeAndPersistServerCurrencies(
              latestGlobalSnapshot,
              latestGlobalSnapshot.character,
              latestGlobalSnapshot.world
            );
          } else if (cachedCurrencyState) {
            if (Object.keys(cachedCurrencyState.currencies).length > 0) {
              latestGlobalSnapshot.currencies = cachedCurrencyState.currencies;
              updatedSnapshot = true;
            }
            if (Object.keys(cachedCurrencyState.currenciesById).length > 0) {
              latestGlobalSnapshot.currenciesById = cachedCurrencyState.currenciesById;
              updatedSnapshot = true;
            }
          }
        }
        if (updatedSnapshot && latestGlobalSnapshot) {
          latestGlobalSnapshot.receivedAt = Date.now();
          try { fs.writeFileSync(SNAPSHOT_CACHE_FILE, JSON.stringify(latestGlobalSnapshot), 'utf-8'); } catch {}
        }
        console.log(`[Relay Engine] Restored cached snapshot from disk with ${latestGlobalSnapshot?.items?.length || 0} items.`);
        return;
      } else if (fs.existsSync(legacySnapshotFile)) {
        const raw = fs.readFileSync(legacySnapshotFile, 'utf-8');
        latestGlobalSnapshot = JSON.parse(raw);
        try { fs.unlinkSync(legacySnapshotFile); } catch {}
        if (
          latestGlobalSnapshot &&
          (latestGlobalSnapshot.freeCompany === 'SOLAR' ||
            latestGlobalSnapshot.companyTag === 'SOLAR')
        ) {
          latestGlobalSnapshot = null;
          return;
        }
        if (latestGlobalSnapshot) {
          mergeAndPersistServerCurrencies(
            latestGlobalSnapshot,
            latestGlobalSnapshot.character,
            latestGlobalSnapshot.world
          );
        }
        fs.writeFileSync(SNAPSHOT_CACHE_FILE, raw, 'utf-8');
        console.log(`[Relay Engine] Restored and migrated cached snapshot with ${latestGlobalSnapshot?.items?.length || 0} items.`);
        return;
      }
    } catch (err) {
      console.warn('[Relay Engine] Could not restore disk snapshot:', err);
    }
  }
  tryLoadDiskInventory();

  // Background startup repair for cached items missing authentic Lumina uiCategory or canonical LevelItem
  setImmediate(async () => {
    try {
      const suspectIdSet = new Set<number>(
        Object.values(itemMetadataCache)
          .filter(
            (e: any) =>
              e &&
              e.id > 0 &&
              ((!e.uiCategory &&
                (e.itemLevel <= 1 ||
                  e.category === 'Miscellany & Salvage' ||
                  (e.category === 'Gear & Glamour' &&
                    ((e.equipLevel || 0) <= 1 ||
                      (Array.isArray(e.sortTuple) && e.sortTuple[1] >= 5))))) ||
                ((e.category === 'Gear & Glamour' || (e.equipLevel || 0) > 1) &&
                  e.uiCategory !== 'Outfits' &&
                  (!e.itemLevel || (e.itemLevel <= 1 && (!e.verifiedLevelItem || (e.equipLevel || 0) > 1)))))
          )
          .map((e: any) => Number(e.id))
      );
      if (Array.isArray(latestGlobalSnapshot?.items)) {
        for (const it of latestGlobalSnapshot.items) {
          const loc = String(it.location || '').toLowerCase();
          if (loc === 'armoire' || loc === 'glamour_dresser' || loc === 'armory_chest') {
            const rawId = Number(it.itemId ?? it.ItemId ?? it.item_id ?? it.id ?? it.Id);
            if (rawId > 0 && rawId < 500000) {
              const cached = itemMetadataCache[rawId];
              const curIlvl = Number(it.itemLevel ?? cached?.itemLevel ?? 0) || 0;
              if (curIlvl <= 1 && cached?.uiCategory !== 'Outfits' && !cached?.verifiedLevelItem) {
                suspectIdSet.add(rawId);
              }
            }
          }
        }
      }
      const suspectIds = Array.from(suspectIdSet);
      if (suspectIds.length > 0) {
        await resolveItemBatchFromRemote(suspectIds);
        if (Array.isArray(latestGlobalSnapshot?.items)) {
          let snapUpdated = false;
          latestGlobalSnapshot.items.forEach((it: any) => {
            const loc = String(it.location || '').toLowerCase();
            const isEquipLoc = loc === 'armory_chest' || loc === 'armoire' || loc === 'glamour_dresser' || loc === 'equipped' || Boolean(it.armoryCategory);
            const rawId = Number(it.itemId ?? it.ItemId ?? it.item_id ?? it.id ?? it.Id);
            const cached = rawId && itemMetadataCache[rawId] ? itemMetadataCache[rawId] : null;
            if (cached) {
              if (!isEquipLoc && cached.category && it.category !== cached.category) {
                it.category = cached.category;
                snapUpdated = true;
              }
              if (!isEquipLoc && cached.category && cached.category !== 'Gear & Glamour' && it.equipLevel) {
                it.equipLevel = 0;
                snapUpdated = true;
              }
              if (cached.uiCategory && it.uiCategory !== cached.uiCategory) {
                it.uiCategory = cached.uiCategory;
                snapUpdated = true;
              }
              if (cached.description && !it.description) {
                it.description = cached.description;
                snapUpdated = true;
              }
              if (cached.itemLevel && cached.itemLevel > 1 && (!it.itemLevel || it.itemLevel <= 1)) {
                it.itemLevel = cached.itemLevel;
                snapUpdated = true;
              }
              if (cached.equipLevel && !it.equipLevel) {
                it.equipLevel = cached.equipLevel;
                snapUpdated = true;
              }
              if (cached.icon && !it.icon) {
                it.icon = cached.icon;
                snapUpdated = true;
              }
            }
          });
          if (snapUpdated) {
            latestGlobalSnapshot.receivedAt = Date.now();
            try { fs.writeFileSync(SNAPSHOT_CACHE_FILE, JSON.stringify(latestGlobalSnapshot), 'utf-8'); } catch {}
          }
        }
        console.log(`[Item Resolver] Repaired uiCategory/LevelItem for ${suspectIds.length} cached items.`);
      }
    } catch (err) {
      console.warn('[Item Resolver] Background uiCategory repair warning:', err);
    }
  });

  // Real-Time Server-Sent Events (SSE) stream endpoint for the web browser
  app.get('/api/relay/stream', (req, res) => {
    const channel = (req.query.channel as string) || 'default';
    const clientId = `${channel}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    // Register client
    sseClients.set(clientId, { id: clientId, channel, res });

    // Send initial connected packet
    const welcome = {
      type: 'HANDSHAKE',
      channel,
      clientId,
      timestamp: Date.now(),
      summary: `Connected to Cloud Live Stream for channel [${channel}]`,
    };
    res.write(`data: ${JSON.stringify(welcome)}\n\n`);

    // If we have a cached global inventory snapshot, send it immediately upon connection
    if (latestGlobalSnapshot) {
      const snapPacket = {
        id: `snap-${Date.now()}`,
        type: 'FULL_SYNC',
        channel,
        character: latestGlobalSnapshot.character || 'Warrior of Light',
        world: latestGlobalSnapshot.world || 'Eorzea',
        data: latestGlobalSnapshot,
        timestamp: latestGlobalSnapshot.receivedAt || latestGlobalSnapshot.timestamp || Date.now(),
        receivedAt: Date.now(),
        summary: `⚡ Initial Cloud Sync: Loaded ${latestGlobalSnapshot.items?.length || 0} items from ${latestGlobalSnapshot.character || 'Warrior of Light'}`,
      };
      res.write(`data: ${JSON.stringify(snapPacket)}\n\n`);
    } else {
      // Send recent events for this channel if any exist
      const history = channelHistory.get(channel) || [];
      if (history.length > 0) {
        const lastEvent = history[history.length - 1];
        res.write(`data: ${JSON.stringify({ type: 'RECENT_SNAPSHOT', channel, data: lastEvent })}\n\n`);
      }
    }

    // Heartbeat keepalive every 15 seconds
    const pingInterval = setInterval(() => {
      try {
        res.write(`: ping\n\n`);
      } catch {
        // Socket closed
      }
    }, 15000);

    req.on('close', () => {
      clearInterval(pingInterval);
      sseClients.delete(clientId);
    });
  });

// Helper to extract items from any nested or multi-container payload (Bags, Saddlebag, Retainers, Armory, etc.)
function extractAllInventoryItems(payload: any): any[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;

  const collected: any[] = [];

  const containerSections = [
    { keys: ['saddleBag', 'saddlebag', 'SaddleBag', 'Saddlebag', 'chocoboSaddleBag', 'chocoboSaddlebag', 'ChocoboSaddleBag', 'ChocoboSaddlebag', 'chocobo', 'Chocobo', 'csb', 'CSB', 'saddleBags', 'SaddleBags'], defaultLoc: 'saddlebag' },
    { keys: ['armouryChest', 'armoryChest', 'ArmouryChest', 'ArmoryChest', 'armoury', 'armory', 'Armoury', 'Armory', 'equipment', 'Equipment', 'gear', 'Gear'], defaultLoc: 'armory_chest' },
    { keys: ['freeCompany', 'FreeCompany', 'fcChest', 'FcChest', 'fcInventory', 'companyChest'], defaultLoc: 'fc_chest' },
    { keys: ['glamourDresser', 'GlamourDresser', 'glamour_dresser', 'glamour', 'Glamour', 'dresser', 'Dresser', 'miragePrismBox', 'mirageBox', 'prismBox', 'PrismBox'], defaultLoc: 'glamour_dresser' },
    { keys: ['armoire', 'Armoire', 'cabinet', 'Cabinet'], defaultLoc: 'armoire' },
    { keys: ['inventory', 'Inventory', 'mainInventory', 'MainInventory', 'bags', 'Bags', 'playerInventory', 'bagItems'], defaultLoc: 'inventory_1' },
    { keys: ['bag0', 'Bag0', 'inv0', 'Inv0', 'tab0', 'Tab0', 'page0', 'Page0'], defaultLoc: 'inventory_1' },
    { keys: ['bag1', 'Bag1', 'inv1', 'Inv1', 'tab1', 'Tab1', 'page1', 'Page1'], defaultLoc: 'inventory_1' },
    { keys: ['bag2', 'Bag2', 'inv2', 'Inv2', 'tab2', 'Tab2', 'page2', 'Page2'], defaultLoc: 'inventory_2' },
    { keys: ['bag3', 'Bag3', 'inv3', 'Inv3', 'tab3', 'Tab3', 'page3', 'Page3'], defaultLoc: 'inventory_3' },
    { keys: ['bag4', 'Bag4', 'inv4', 'Inv4', 'tab4', 'Tab4', 'page4', 'Page4'], defaultLoc: 'inventory_4' },
    { keys: ['saddleBag0', 'SaddleBag0', 'saddlebag0', 'saddle0', 'Saddle0'], defaultLoc: 'saddlebag' },
    { keys: ['saddleBag1', 'SaddleBag1', 'saddlebag1', 'saddle1', 'Saddle1'], defaultLoc: 'saddlebag' },
  ];

  const processedKeys = new Set([
    'character', 'Character', 'player', 'Player', 'playerName', 'PlayerName',
    'world', 'World', 'server', 'Server', 'worldName', 'WorldName',
    'timestamp', 'Timestamp', 'receivedAt', 'type', 'Type', 'channel', 'Channel',
    'equipped', 'Equipped', 'equippedGear', 'EquippedGear',
    'retainerNames', 'RetainerNames', 'data', 'payload'
  ]);

  // 1. Process container sections
  for (const section of containerSections) {
    for (const key of section.keys) {
      if (Array.isArray(payload[key])) {
        processedKeys.add(key);
        for (const item of payload[key]) {
          if (item && typeof item === 'object') {
            const rawSlot = typeof item.slot === 'number' ? item.slot : typeof item.Slot === 'number' ? item.Slot : undefined;
            let computedLoc = item.location || item.Location || item.container || item.Container || item.bag || item.Bag;
            if (!computedLoc) {
              if (section.defaultLoc === 'inventory_1' && typeof rawSlot === 'number') {
                if (rawSlot >= 105) computedLoc = 'inventory_4';
                else if (rawSlot >= 70) computedLoc = 'inventory_3';
                else if (rawSlot >= 35) computedLoc = 'inventory_2';
                else computedLoc = 'inventory_1';
              } else {
                computedLoc = section.defaultLoc;
              }
            }
            collected.push({
              ...item,
              location: computedLoc,
              armorySlot: item.armorySlot || item.ArmorySlot || item.compartment || item.Compartment,
            });
          }
        }
      }
    }
  }

  // 2. Process retainers (all 7 pages: 10000..10006 / RetainerPage1..7 -> slots 0..174)
  const retainerKeys = ['retainers', 'Retainers', 'retainerItems', 'RetainerItems', 'retainerInventory', 'RetainerInventory'];
  const isRetainerPageOnlyLabel = (val: unknown): boolean => {
    if (val === undefined || val === null || val === '') return false;
    const s = String(val).trim().toLowerCase();
    return /^retainer[\s_-]*page[\s_-]*[1-7]$/i.test(s) || (/^\d+$/.test(s) && Number(s) >= 10000 && Number(s) <= 10069);
  };
  const collectRetainerContainerItems = (retObj: any, defaultLoc: string, defaultName: string, defaultRetainerId?: string | number) => {
    const parentRetId = retObj?.retainerId ?? retObj?.RetainerId ?? retObj?.retainer_id ?? retObj?.id ?? retObj?.Id ?? defaultRetainerId;
    const directItems = Array.isArray(retObj)
      ? retObj
      : Array.isArray(retObj?.items)
        ? retObj.items
        : Array.isArray(retObj?.Items)
          ? retObj.Items
          : Array.isArray(retObj?.inventory)
            ? retObj.inventory
            : [];

    for (const item of directItems) {
      if (item && typeof item === 'object') {
        const rawItemLoc = item.location || item.Location;
        const resolvedItemLoc = !rawItemLoc || isRetainerPageOnlyLabel(rawItemLoc) ? defaultLoc : rawItemLoc;
        collected.push({
          ...item,
          retainerId: item.retainerId ?? item.RetainerId ?? item.retainer_id ?? parentRetId,
          retainerName: item.retainerName || item.RetainerName || defaultName,
          location: resolvedItemLoc,
          armorySlot: item.armorySlot || item.ArmorySlot || item.compartment || item.Compartment,
        });
      }
    }

    const retEquippedItems =
      retObj?.equipped ||
      retObj?.Equipped ||
      retObj?.equippedGear ||
      retObj?.EquippedGear ||
      retObj?.retainerEquipped ||
      retObj?.RetainerEquipped;
    if (Array.isArray(retEquippedItems)) {
      for (const eqItem of retEquippedItems) {
        if (eqItem && typeof eqItem === 'object') {
          const rName = eqItem.retainerName || eqItem.RetainerName || defaultName;
          collected.push({
            ...eqItem,
            retainerId: eqItem.retainerId ?? eqItem.RetainerId ?? eqItem.retainer_id ?? parentRetId ?? defaultLoc,
            retainerName: rName,
            containerLabel: eqItem.containerLabel || eqItem.ContainerLabel || (rName ? `${rName} (Equipped)` : undefined),
            location: 'retainer_equipped',
            containerId: eqItem.containerId ?? eqItem.ContainerId ?? 10007,
            armorySlot: eqItem.armorySlot || eqItem.ArmorySlot || eqItem.compartment || eqItem.Compartment,
          });
        }
      }
    }

    const pages = retObj?.pages || retObj?.Pages;
    if (Array.isArray(pages)) {
      pages.forEach((pageData: any, pageIdx: number) => {
        const pageItems = Array.isArray(pageData)
          ? pageData
          : Array.isArray(pageData?.items)
            ? pageData.items
            : Array.isArray(pageData?.Items)
              ? pageData.Items
              : [];
        const pageCid = pageData?.containerId ?? pageData?.ContainerId ?? (pageIdx < 7 ? 10000 + pageIdx : undefined);
        for (const item of pageItems) {
          if (item && typeof item === 'object') {
            const rawSlot = item.slot ?? item.Slot ?? item.slotIndex ?? item.SlotIndex;
            const parsedSlot = typeof rawSlot === 'number' ? rawSlot : (rawSlot !== undefined && !isNaN(parseInt(String(rawSlot), 10))) ? parseInt(String(rawSlot), 10) : NaN;
            const normalizedPageSlot = !isNaN(parsedSlot) && parsedSlot >= 0 && parsedSlot < 25 ? pageIdx * 25 + parsedSlot : rawSlot;
            const rawItemLoc = item.location || item.Location;
            const resolvedItemLoc = !rawItemLoc || isRetainerPageOnlyLabel(rawItemLoc) ? defaultLoc : rawItemLoc;
            collected.push({
              ...item,
              slot: normalizedPageSlot ?? item.slot,
              page: item.page ?? item.Page ?? pageIdx,
              containerId: item.containerId ?? item.ContainerId ?? item.container_id ?? item.inventoryType ?? item.InventoryType ?? pageCid,
              retainerId: item.retainerId ?? item.RetainerId ?? item.retainer_id ?? parentRetId,
              retainerName: item.retainerName || item.RetainerName || defaultName,
              location: resolvedItemLoc,
              armorySlot: item.armorySlot || item.ArmorySlot || item.compartment || item.Compartment,
            });
          }
        }
      });
    } else if (retObj && typeof retObj === 'object' && !Array.isArray(retObj)) {
      for (let pageIdx = 0; pageIdx < 7; pageIdx++) {
        const pNum = pageIdx + 1;
        const cidKey = String(10000 + pageIdx);
        const pageVal =
          retObj[`page${pNum}`] ||
          retObj[`Page${pNum}`] ||
          retObj[`retainerPage${pNum}`] ||
          retObj[`RetainerPage${pNum}`] ||
          retObj[`retainer_page_${pNum}`] ||
          retObj[`Retainer_Page_${pNum}`] ||
          retObj[cidKey] ||
          pages?.[`page${pNum}`] ||
          pages?.[`Page${pNum}`] ||
          pages?.[`retainerPage${pNum}`] ||
          pages?.[`RetainerPage${pNum}`] ||
          pages?.[`retainer_page_${pNum}`] ||
          pages?.[cidKey] ||
          pages?.[String(pNum)] ||
          pages?.[String(pageIdx)];
        const pageItems = Array.isArray(pageVal)
          ? pageVal
          : Array.isArray(pageVal?.items)
            ? pageVal.items
            : Array.isArray(pageVal?.Items)
              ? pageVal.Items
              : [];
        for (const item of pageItems) {
          if (item && typeof item === 'object') {
            const rawSlot = item.slot ?? item.Slot ?? item.slotIndex ?? item.SlotIndex;
            const parsedSlot = typeof rawSlot === 'number' ? rawSlot : (rawSlot !== undefined && !isNaN(parseInt(String(rawSlot), 10))) ? parseInt(String(rawSlot), 10) : NaN;
            const normalizedPageSlot = !isNaN(parsedSlot) && parsedSlot >= 0 && parsedSlot < 25 ? pageIdx * 25 + parsedSlot : rawSlot;
            const rawItemLoc = item.location || item.Location;
            const resolvedItemLoc = !rawItemLoc || isRetainerPageOnlyLabel(rawItemLoc) ? defaultLoc : rawItemLoc;
            collected.push({
              ...item,
              slot: normalizedPageSlot ?? item.slot,
              page: item.page ?? item.Page ?? pageIdx,
              containerId: item.containerId ?? item.ContainerId ?? item.container_id ?? item.inventoryType ?? item.InventoryType ?? (10000 + pageIdx),
              retainerId: item.retainerId ?? item.RetainerId ?? item.retainer_id ?? parentRetId,
              retainerName: item.retainerName || item.RetainerName || defaultName,
              location: resolvedItemLoc,
              armorySlot: item.armorySlot || item.ArmorySlot || item.compartment || item.Compartment,
            });
          }
        }
      }
    }
  };

  for (let p = 1; p <= 7; p++) {
    const cidKey = String(10000 + (p - 1));
    for (const k of [`retainerPage${p}`, `RetainerPage${p}`, `retainer_page_${p}`, `Retainer_Page_${p}`, cidKey]) {
      if (Array.isArray(payload[k])) {
        processedKeys.add(k);
        for (const item of payload[k]) {
          if (item && typeof item === 'object') {
            const rawSlot = item.slot ?? item.Slot ?? item.slotIndex ?? item.SlotIndex;
            const parsedSlot = typeof rawSlot === 'number' ? rawSlot : (rawSlot !== undefined && !isNaN(parseInt(String(rawSlot), 10))) ? parseInt(String(rawSlot), 10) : NaN;
            const normalizedPageSlot = !isNaN(parsedSlot) && parsedSlot >= 0 && parsedSlot < 25 ? (p - 1) * 25 + parsedSlot : rawSlot;
            collected.push({
              ...item,
              slot: normalizedPageSlot ?? item.slot,
              page: item.page ?? item.Page ?? (p - 1),
              containerId: item.containerId ?? item.ContainerId ?? item.container_id ?? item.inventoryType ?? item.InventoryType ?? (10000 + (p - 1)),
              location: item.location || item.Location || 'retainer_1',
              armorySlot: item.armorySlot || item.ArmorySlot || item.compartment || item.Compartment,
            });
          }
        }
      }
    }
  }

  for (const rKey of retainerKeys) {
    if (payload[rKey]) {
      processedKeys.add(rKey);
      if (Array.isArray(payload[rKey])) {
        payload[rKey].forEach((ret: any, rIdx: number) => {
          const retLoc = `retainer_${rIdx + 1}`;
          const rName = ret?.name || ret?.Name || ret?.retainerName || ret?.RetainerName || `Retainer ${rIdx + 1}`;
          const rId = ret?.retainerId ?? ret?.RetainerId ?? ret?.retainer_id ?? ret?.id ?? ret?.Id;
          collectRetainerContainerItems(ret, retLoc, rName, rId);
        });
      } else if (typeof payload[rKey] === 'object') {
        Object.entries(payload[rKey]).forEach(([retName, retData]: [string, any], rIdx: number) => {
          const explicitKeyMatch = retName.trim().toLowerCase().match(/^retainer[\s_-]*([1-9]|10)$/);
          const retLoc = explicitKeyMatch ? `retainer_${explicitKeyMatch[1]}` : `retainer_${rIdx + 1}`;
          const rName =
            (retData && typeof retData === 'object' && (retData.name || retData.Name || retData.retainerName || retData.RetainerName)) ||
            (explicitKeyMatch ? `Retainer ${explicitKeyMatch[1]}` : retName) ||
            `Retainer ${rIdx + 1}`;
          const rId = retData?.retainerId ?? retData?.RetainerId ?? retData?.retainer_id ?? retData?.id ?? retData?.Id;
          collectRetainerContainerItems(retData, retLoc, rName, rId);
        });
      }
    }
  }

  // 3. Generic items / data.items / payload.items
  const genericListKeys = ['items', 'Items', 'slots', 'Slots'];
  let foundDirectItemsList = false;
  for (const gKey of genericListKeys) {
    if (Array.isArray(payload[gKey])) {
      processedKeys.add(gKey);
      foundDirectItemsList = true;
      for (const item of payload[gKey]) {
        if (item && typeof item === 'object') {
          const locStr = String(item.location ?? item.Location ?? '').toLowerCase();
          // Exclude equipped gear from general inventory collection
          if (locStr === 'equipped' || locStr === 'gear_equipped' || locStr.includes('currently_equipped')) {
            continue;
          }
          collected.push({
            ...item,
            armorySlot: item.armorySlot || item.ArmorySlot || item.compartment || item.Compartment,
          });
        }
      }
    }
  }

  if (!foundDirectItemsList) {
    if (payload.data && typeof payload.data === 'object') {
      const dataItems = extractAllInventoryItems(payload.data);
      collected.push(...dataItems);
    } else if (payload.payload && typeof payload.payload === 'object') {
      const payloadItems = extractAllInventoryItems(payload.payload);
      collected.push(...payloadItems);
    }
  }

  // 4. Any remaining unhandled array properties that look like item arrays
  for (const [key, val] of Object.entries(payload)) {
    if (!processedKeys.has(key) && Array.isArray(val) && val.length > 0) {
      const isItemArray = val.some((it: any) => it && typeof it === 'object' && (it.itemId || it.ItemId || it.id || it.Id || it.name || it.Name));
      if (isItemArray) {
        collected.push(...val);
      }
    }
  }

  return collected;
}

// Ingest endpoint for the Dalamud Plugin / desktop bridges to push live events
  app.post('/api/relay/push', async (req, res) => {
    let body = req.body;
    if (Buffer.isBuffer(body)) {
      try {
        body = JSON.parse(body.toString('utf-8'));
      } catch (e) {
        console.error('[Relay Ingest] Failed to parse Buffer body:', e);
      }
    } else if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch (e) {
        console.error('[Relay Ingest] Failed to parse JSON string body:', e);
      }
    }

    if (!body || typeof body !== 'object') {
      return res.status(400).json({ error: 'Invalid JSON payload received' });
    }

    const channel = body.channel || body.Channel || (req.headers['x-relay-channel'] as string) || (req.query.channel as string) || 'default';
    
    // Extract all items from any structure (Bags, Saddlebag, Retainers, Armory, etc.)
    const rawItems = extractAllInventoryItems(body);
    const demoScionNames = new Set(["y'shtola", 'urianger', 'tataru']);

    const rawRetainerNames = body.retainerNames || body.RetainerNames || latestGlobalSnapshot?.retainerNames || {};
    const cleanRetainerNames: Record<string, string> = {};
    const nameToRetainerLoc = new Map<string, string>();
    Object.entries(rawRetainerNames).forEach(([k, v]) => {
      if (typeof v === 'string') {
        const trimmed = v.trim();
        if (trimmed && !demoScionNames.has(trimmed.toLowerCase()) && !trimmed.includes('Span<') && !trimmed.startsWith('System.')) {
          cleanRetainerNames[k] = trimmed;
          nameToRetainerLoc.set(trimmed.toLowerCase(), k);
        }
      }
    });

    const rawRetainerJobs = body.retainerJobs || body.RetainerJobs || latestGlobalSnapshot?.retainerJobs || {};
    const cleanRetainerJobs: Record<string, string> = {};
    if (rawRetainerJobs && typeof rawRetainerJobs === 'object') {
      Object.entries(rawRetainerJobs).forEach(([k, v]) => {
        if (typeof v === 'string') {
          const trimmed = v.trim();
          if (trimmed && !trimmed.includes('Span<') && !trimmed.startsWith('System.')) {
            cleanRetainerJobs[k] = trimmed;
          }
        }
      });
    }

    // Explicit mapping across all 7 Retainer Pages (10000..10006 -> slots 0..174)
    const SERVER_RETAINER_PAGE_MAP: Record<number, { pageIndex: number; slotOffset: number }> = {
      10000: { pageIndex: 0, slotOffset: 0 },
      10001: { pageIndex: 1, slotOffset: 25 },
      10002: { pageIndex: 2, slotOffset: 50 },
      10003: { pageIndex: 3, slotOffset: 75 },
      10004: { pageIndex: 4, slotOffset: 100 },
      10005: { pageIndex: 5, slotOffset: 125 },
      10006: { pageIndex: 6, slotOffset: 150 },
    };
    const getServerRetainerPageInfo = (cid: number, rawLocStr: string): { pageIndex: number; slotOffset: number } | null => {
      if (!isNaN(cid)) {
        if (SERVER_RETAINER_PAGE_MAP[cid]) return SERVER_RETAINER_PAGE_MAP[cid];
        if (cid >= 10000 && cid <= 10069) {
          const pageIndex = (cid - 10000) % 7;
          return { pageIndex, slotOffset: pageIndex * 25 };
        }
      }
      const pageMatch = rawLocStr.match(/^retainer[\s_-]*page[\s_-]*([1-7])$/i);
      if (pageMatch) {
        const pageIndex = parseInt(pageMatch[1], 10) - 1;
        return { pageIndex, slotOffset: pageIndex * 25 };
      }
      if (/^\d+$/.test(rawLocStr)) {
        const locCid = parseInt(rawLocStr, 10);
        if (SERVER_RETAINER_PAGE_MAP[locCid]) return SERVER_RETAINER_PAGE_MAP[locCid];
        if (locCid >= 10000 && locCid <= 10069) {
          const pageIndex = (locCid - 10000) % 7;
          return { pageIndex, slotOffset: pageIndex * 25 };
        }
      }
      return null;
    };

    const retainerIdToLoc = new Map<string, string>();
    const claimedServerRetainers = new Set<number>();
    Object.keys(cleanRetainerNames).forEach((k) => {
      const m = k.match(/^retainer_(\d+)$/);
      if (m) claimedServerRetainers.add(Number(m[1]));
    });
    const rawRetainersObj = body.retainers || body.Retainers;
    if (Array.isArray(rawRetainersObj)) {
      rawRetainersObj.forEach((ret: any, idx: number) => {
        if (!ret || typeof ret !== 'object' || idx >= 10) return;
        const locKey = `retainer_${idx + 1}`;
        claimedServerRetainers.add(idx + 1);
        const rId = ret.retainerId ?? ret.RetainerId ?? ret.retainer_id ?? ret.id ?? ret.Id;
        if (rId !== undefined && rId !== null && String(rId).trim() && String(rId).trim() !== '0') {
          retainerIdToLoc.set(String(rId).trim().toLowerCase(), locKey);
        }
        const rName = typeof (ret.name ?? ret.Name ?? ret.retainerName ?? ret.RetainerName) === 'string'
          ? String(ret.name ?? ret.Name ?? ret.retainerName ?? ret.RetainerName).trim()
          : '';
        if (rName && !demoScionNames.has(rName.toLowerCase()) && !nameToRetainerLoc.has(rName.toLowerCase())) {
          nameToRetainerLoc.set(rName.toLowerCase(), locKey);
        }
      });
    } else if (rawRetainersObj && typeof rawRetainersObj === 'object') {
      Object.entries(rawRetainersObj).forEach(([key, ret]: [string, any], idx: number) => {
        if (idx >= 10) return;
        const explicitKeyMatch = key.trim().toLowerCase().match(/^retainer[\s_-]*([1-9]|10)$/);
        const retNum = explicitKeyMatch ? Number(explicitKeyMatch[1]) : idx + 1;
        const locKey = `retainer_${retNum}`;
        claimedServerRetainers.add(retNum);
        const rId = ret && typeof ret === 'object' ? (ret.retainerId ?? ret.RetainerId ?? ret.retainer_id ?? ret.id ?? ret.Id) : undefined;
        if (rId !== undefined && rId !== null && String(rId).trim() && String(rId).trim() !== '0') {
          retainerIdToLoc.set(String(rId).trim().toLowerCase(), locKey);
        }
        const rawCandidateName =
          ret && typeof ret === 'object' && typeof (ret.name ?? ret.Name ?? ret.retainerName ?? ret.RetainerName) === 'string'
            ? String(ret.name ?? ret.Name ?? ret.retainerName ?? ret.RetainerName).trim()
            : (!explicitKeyMatch ? key.trim() : '');
        if (rawCandidateName && !demoScionNames.has(rawCandidateName.toLowerCase()) && !nameToRetainerLoc.has(rawCandidateName.toLowerCase())) {
          nameToRetainerLoc.set(rawCandidateName.toLowerCase(), locKey);
        }
      });
    }
    const allocateServerRetainerLoc = (): string => {
      for (let i = 1; i <= 10; i++) {
        if (!claimedServerRetainers.has(i)) {
          claimedServerRetainers.add(i);
          return `retainer_${i}`;
        }
      }
      return 'retainer_1';
    };

    const resolveServerItemRetainerLoc = (it: any): string => {
      let locStr = String(it.location ?? it.Location ?? '').trim().toLowerCase();
      const cidVal = it.containerId ?? it.ContainerId ?? it.container_id ?? it.inventoryType ?? it.InventoryType;
      const cid = cidVal !== undefined && cidVal !== null && cidVal !== '' ? Number(cidVal) : NaN;
      const rName = String(it.retainerName ?? it.RetainerName ?? '').trim();
      const rawRetId = it.retainerId ?? it.RetainerId ?? it.retainer_id ?? it.retainerIndex ?? it.RetainerIndex;

      if (
        locStr === 'retainer_equipped' ||
        locStr === 'retainer equipped' ||
        locStr === 'retainer_equipped_items' ||
        locStr === 'retainerequippeditems' ||
        cid === 10007
      ) {
        let resolvedRetId = '';
        if (rName && nameToRetainerLoc.has(rName.toLowerCase())) {
          resolvedRetId = nameToRetainerLoc.get(rName.toLowerCase())!;
        } else if (rawRetId !== undefined && rawRetId !== null && String(rawRetId).trim() && String(rawRetId).trim() !== '0') {
          const keyLower = String(rawRetId).trim().toLowerCase();
          if (retainerIdToLoc.has(keyLower)) {
            resolvedRetId = retainerIdToLoc.get(keyLower)!;
          } else {
            const directMatch = keyLower.match(/^retainer[\s_-]*([1-9]|10)$/);
            if (directMatch) resolvedRetId = `retainer_${directMatch[1]}`;
            else if (/^(?:[1-9]|10)$/.test(keyLower)) resolvedRetId = `retainer_${keyLower}`;
          }
        }
        if (resolvedRetId) {
          it.retainerId = resolvedRetId;
          if (!rName && cleanRetainerNames[resolvedRetId]) {
            it.retainerName = cleanRetainerNames[resolvedRetId];
          }
          if (!it.retainerJob && !it.RetainerJob && cleanRetainerJobs[resolvedRetId]) {
            it.retainerJob = cleanRetainerJobs[resolvedRetId];
          }
        }
        const effectiveRetName = String(it.retainerName ?? it.RetainerName ?? '').trim();
        const existingLabel = String(it.containerLabel ?? it.ContainerLabel ?? '').trim();
        if (existingLabel) {
          it.containerLabel = existingLabel.replace(/\s*\(Equipped\)\s*$/i, '').trim() || effectiveRetName || existingLabel;
        } else if (effectiveRetName) {
          it.containerLabel = effectiveRetName;
        }
        return 'retainer_equipped';
      }

      if (rName && nameToRetainerLoc.has(rName.toLowerCase())) {
        return nameToRetainerLoc.get(rName.toLowerCase())!;
      }
      if (rawRetId !== undefined && rawRetId !== null && String(rawRetId).trim() && String(rawRetId).trim() !== '0') {
        const keyLower = String(rawRetId).trim().toLowerCase();
        if (retainerIdToLoc.has(keyLower)) {
          return retainerIdToLoc.get(keyLower)!;
        }
        const directMatch = keyLower.match(/^retainer[\s_-]*([1-9]|10)$/);
        if (directMatch) {
          const k = `retainer_${directMatch[1]}`;
          retainerIdToLoc.set(keyLower, k);
          claimedServerRetainers.add(Number(directMatch[1]));
          return k;
        }
        if (/^(?:[1-9]|10)$/.test(keyLower)) {
          const k = `retainer_${keyLower}`;
          retainerIdToLoc.set(keyLower, k);
          claimedServerRetainers.add(Number(keyLower));
          return k;
        }
      }

      const explicitLocMatch = locStr.match(/^retainer[\s_-]*([1-9]|10)$/);
      if (explicitLocMatch) {
        const k = `retainer_${explicitLocMatch[1]}`;
        if (rawRetId !== undefined && rawRetId !== null && String(rawRetId).trim() && String(rawRetId).trim() !== '0') {
          retainerIdToLoc.set(String(rawRetId).trim().toLowerCase(), k);
          claimedServerRetainers.add(Number(explicitLocMatch[1]));
        }
        return k;
      }

      const pageInfo = getServerRetainerPageInfo(cid, locStr);
      if (pageInfo) {
        if (rawRetId !== undefined && rawRetId !== null && String(rawRetId).trim() && String(rawRetId).trim() !== '0') {
          const keyLower = String(rawRetId).trim().toLowerCase();
          const k = allocateServerRetainerLoc();
          retainerIdToLoc.set(keyLower, k);
          return k;
        }
        if (!isNaN(cid) && cid >= 10000 && cid <= 10069) {
          const retainerIdx = Math.min(10, Math.max(1, Math.floor((cid - 10000) / 7) + 1));
          return `retainer_${retainerIdx}`;
        }
        return 'retainer_1';
      }

      return locStr;
    };

    const isServerRetainerVisualSorted = body.retainerSortMode === 'visual_odr';

    // Pre-pass: detect corrupted >245 dumps, 1-based retainer slots (1..175), and per-page local slots (0..24 across 10000..10006 / RetainerPage1..7)
    const rawRetainerCounts: Record<string, number> = {};
    const retainerSlotStats: Record<string, {
      minSlot: number;
      maxSlot: number;
      hasZeroSlot: boolean;
      pages: Set<number>;
      rawSlots: Set<number>;
      hasDuplicateRawSlot: boolean;
      minExplicitPage: number;
      maxExplicitPage: number;
      hasExplicitPageZero: boolean;
    }> = {};
    const resolvedRetainerLocMap = new WeakMap<object, string>();
    for (const it of rawItems) {
      if (!it) continue;
      const rawItemLocStr = String(it.location ?? it.Location ?? '').trim().toLowerCase();
      const cidVal = it.containerId ?? it.ContainerId ?? it.container_id ?? it.inventoryType ?? it.InventoryType;
      const cid = cidVal !== undefined && cidVal !== null && cidVal !== '' ? Number(cidVal) : NaN;
      const pageInfo = getServerRetainerPageInfo(cid, rawItemLocStr);
      if (pageInfo && (it.containerId === undefined || it.containerId === null || it.containerId === '')) {
        it.containerId = 10000 + pageInfo.pageIndex;
      }

      const locStr = resolveServerItemRetainerLoc(it);
      resolvedRetainerLocMap.set(it, locStr);
      if (locStr.startsWith('retainer_') && locStr !== 'retainer_equipped') {
        rawRetainerCounts[locStr] = (rawRetainerCounts[locStr] || 0) + 1;
        if (!retainerSlotStats[locStr]) {
          retainerSlotStats[locStr] = {
            minSlot: Infinity,
            maxSlot: -Infinity,
            hasZeroSlot: false,
            pages: new Set<number>(),
            rawSlots: new Set<number>(),
            hasDuplicateRawSlot: false,
            minExplicitPage: Infinity,
            maxExplicitPage: -Infinity,
            hasExplicitPageZero: false,
          };
        }
        const stats = retainerSlotStats[locStr];
        const rawSlot = it.slot ?? it.Slot ?? it.slotIndex ?? it.SlotIndex;
        const slotNum = typeof rawSlot === 'number' ? rawSlot : (rawSlot !== undefined && !isNaN(parseInt(String(rawSlot), 10))) ? parseInt(String(rawSlot), 10) : NaN;
        if (!isNaN(slotNum)) {
          if (slotNum === 0) stats.hasZeroSlot = true;
          if (slotNum < stats.minSlot) stats.minSlot = slotNum;
          if (slotNum > stats.maxSlot) stats.maxSlot = slotNum;
          if (stats.rawSlots.has(slotNum)) stats.hasDuplicateRawSlot = true;
          stats.rawSlots.add(slotNum);
        }
        if (pageInfo) {
          stats.pages.add(pageInfo.pageIndex);
        }
        const rawPage = it.page ?? it.Page;
        const pageNum = typeof rawPage === 'number' ? rawPage : (rawPage !== undefined && !isNaN(parseInt(String(rawPage), 10))) ? parseInt(String(rawPage), 10) : NaN;
        if (!isNaN(pageNum)) {
          if (pageNum === 0) stats.hasExplicitPageZero = true;
          if (pageNum < stats.minExplicitPage) stats.minExplicitPage = pageNum;
          if (pageNum > stats.maxExplicitPage) stats.maxExplicitPage = pageNum;
        }
      }
    }
    const corruptedRetainerDumps = new Set<string>(
      Object.entries(rawRetainerCounts)
        .filter(([, count]) => count > 245)
        .map(([loc]) => loc)
    );

    const seenSlots = new Set<string>();
    const containerCounts: Record<string, number> = {};

    // Filter and sanitize items
    const items = rawItems.filter((it: any) => {
      if (!it) return false;
      const rawId = Number(it.itemId ?? it.ItemId ?? it.item_id ?? it.id ?? it.Id ?? it.item?.id ?? it.Item?.Id);
      const qty = Number(it.quantity ?? it.Quantity ?? it.qty ?? it.Qty ?? it.count ?? it.Count ?? 1);
      if (isNaN(rawId) || rawId <= 0 || rawId >= 2000000 || isNaN(qty) || qty <= 0 || qty > 9999) {
        return false;
      }

      const rName = String(it.retainerName ?? it.RetainerName ?? '').trim();
      if (rName && demoScionNames.has(rName.toLowerCase())) {
        return false;
      }

      const origLocStr = String(it.location ?? it.Location ?? '').trim().toLowerCase();
      if (origLocStr === 'equipped' || origLocStr === 'gear_equipped' || origLocStr.includes('currently_equipped')) {
        return false;
      }
      const locStr = resolvedRetainerLocMap.get(it) || resolveServerItemRetainerLoc(it);
      if (locStr && locStr !== origLocStr) {
        it.location = locStr;
      }

      if (corruptedRetainerDumps.has(locStr)) {
        return false;
      }

      const rawSlot = it.slot ?? it.Slot ?? it.slotIndex ?? it.SlotIndex;
      let slotNum = typeof rawSlot === 'number' ? rawSlot : (rawSlot !== undefined && !isNaN(parseInt(String(rawSlot), 10))) ? parseInt(String(rawSlot), 10) : NaN;
      const isRetainerBagLoc = locStr.startsWith('retainer_') && locStr !== 'retainer_equipped';
      if (!isNaN(slotNum) && isRetainerBagLoc) {
        const stats = retainerSlotStats[locStr];
        if (stats) {
          const cidVal = it.containerId ?? it.ContainerId ?? it.container_id ?? it.inventoryType ?? it.InventoryType;
          const cid = cidVal !== undefined && cidVal !== null && cidVal !== '' ? Number(cidVal) : NaN;
          const pageInfo = getServerRetainerPageInfo(cid, origLocStr);
          const rawPage = it.page ?? it.Page;
          const pageNum = typeof rawPage === 'number' ? rawPage : (rawPage !== undefined && !isNaN(parseInt(String(rawPage), 10))) ? parseInt(String(rawPage), 10) : NaN;
          const usesPerPageSlots =
            stats.maxSlot < 25 ||
            (!stats.hasZeroSlot && stats.minSlot >= 1 && stats.maxSlot <= 25) ||
            stats.hasDuplicateRawSlot;
          if (!isNaN(pageNum) && usesPerPageSlots && slotNum >= 0 && slotNum <= 25) {
            const pageIdx = stats.hasExplicitPageZero ? pageNum : (stats.minExplicitPage >= 1 ? pageNum - 1 : pageNum);
            if (pageIdx >= 0 && pageIdx < 7) {
              const localSlot = (!stats.hasZeroSlot && stats.maxSlot <= 25 && slotNum >= 1) ? slotNum - 1 : slotNum;
              if (localSlot >= 0 && localSlot < 25) {
                slotNum = pageIdx * 25 + localSlot;
                it.slot = slotNum;
              }
            }
          } else if ((!isServerRetainerVisualSorted || stats.hasDuplicateRawSlot) && pageInfo) {
            if (stats.maxSlot < 25 && slotNum >= 0 && slotNum < 25) {
              slotNum = pageInfo.slotOffset + slotNum;
              it.slot = slotNum;
            } else if (!stats.hasZeroSlot && stats.minSlot >= 1 && stats.maxSlot <= 25 && slotNum >= 1 && slotNum <= 25) {
              slotNum = pageInfo.slotOffset + (slotNum - 1);
              it.slot = slotNum;
            } else if (stats.hasDuplicateRawSlot && pageInfo.pageIndex >= 1 && slotNum >= 0 && slotNum < 25) {
              slotNum = pageInfo.slotOffset + slotNum;
              it.slot = slotNum;
            }
          } else if (!stats.hasZeroSlot && stats.minSlot >= 1 && stats.maxSlot === 175) {
            slotNum = slotNum - 1;
            it.slot = slotNum;
          }
        }
      }

      if (!isNaN(slotNum)) {
        if (slotNum < 0) return false;
        if (isRetainerBagLoc && slotNum >= 175) return false;
        if (locStr === 'retainer_equipped' && slotNum >= 14) return false;
        if (locStr.startsWith('inventory_') && slotNum >= 140) return false;
        const slotKey =
          locStr === 'retainer_equipped'
            ? `${locStr}:${it.retainerId || it.RetainerId || it.retainerName || it.RetainerName || ''}:${it.armorySlot || it.ArmorySlot || ''}:${slotNum}`
            : `${locStr}:${it.armorySlot || it.ArmorySlot || ''}:${slotNum}`;
        if (seenSlots.has(slotKey)) return false;
        seenSlots.add(slotKey);
      }

      if (isRetainerBagLoc) {
        const cur = containerCounts[locStr] || 0;
        if (cur >= 175) return false;
        containerCounts[locStr] = cur + 1;
      }

      return true;
    });

    // Instant metadata resolution from cache before sorting so Chocobo Saddlebag, Retainers, and Bags have full metadata
    items.forEach((it: any) => {
      const rawId = Number(it.itemId ?? it.ItemId ?? it.item_id ?? it.id ?? it.Id ?? it.item?.id ?? it.Item?.Id);
      if (rawId && itemMetadataCache[rawId]) {
        const cached = itemMetadataCache[rawId];
        if (!it.itemName || it.itemName.startsWith('Item #')) it.itemName = cached.name;
        if (!it.name || it.name.startsWith('Item #')) it.name = cached.name;
        if (!it.icon) it.icon = cached.icon;
        if ((!it.itemLevel || (it.itemLevel <= 1 && cached.itemLevel > 1)) && cached.itemLevel > 0) {
          it.itemLevel = cached.itemLevel;
        }
        if (cached.equipLevel && !it.equipLevel) it.equipLevel = cached.equipLevel;
        if (typeof cached.equipSlotCategory === 'number') it.equipSlotCategory = cached.equipSlotCategory;
        if (cached.uiCategory) it.uiCategory = cached.uiCategory;
        if (cached.description && !it.description) it.description = cached.description;
        if (cached.category) it.category = cached.category;
        if (Array.isArray(cached.sortTuple)) {
          registerFfxivSortMeta(rawId, cached.sortTuple);
        }
      }
    });

    const sortedBagItems = applyVisualBagSortToRawItems(
      items,
      body.bagSortMode === 'visual_odr',
      body.saddleBagSortMode === 'visual_odr',
      body.retainerSortMode === 'visual_odr',
      body.armorySortMode === 'visual_odr'
    );
    if (sortedBagItems !== items) {
      items.length = 0;
      items.push(...sortedBagItems);
    }

    const itemsCount = items.length;
    const charName = body.character || body.Character || body.player || body.Player || body.playerName || body.PlayerName || '';
    const worldName = body.world || body.World || body.server || body.Server || body.worldName || body.WorldName || '';
    const dcName = body.datacenter || body.Datacenter || body.DC || body.dc || '';
    const rawFc = body.freeCompany || body.FreeCompany || body.companyTag || body.CompanyTag || body.fc || body.guild || '';
    const fcName = String(rawFc || '').trim();
    const titleName = body.title || body.Title || body.titleName || '';
    const jobName = body.job || body.Job || body.jobName || '';
    const jobAbbr = body.jobAbbr || body.JobAbbr || '';
    const rawJobLevel = Number(body.level ?? body.Level ?? body.jobLevel ?? body.activeJob?.level ?? 0);
    const sameCharPrevLevel =
      latestGlobalSnapshot &&
      latestGlobalSnapshot.character === charName &&
      latestGlobalSnapshot.world === worldName &&
      Number(latestGlobalSnapshot.level) > 0
        ? Math.floor(Number(latestGlobalSnapshot.level))
        : undefined;
    const jobLevel =
      Number.isFinite(rawJobLevel) && rawJobLevel > 0
        ? Math.floor(rawJobLevel)
        : sameCharPrevLevel;
    const rawPluginVersion = String(body.pluginVersion || body.PluginVersion || '').trim();
    const sameCharPrevPluginVersion =
      latestGlobalSnapshot &&
      latestGlobalSnapshot.character === charName &&
      latestGlobalSnapshot.world === worldName &&
      latestGlobalSnapshot.pluginVersion
        ? String(latestGlobalSnapshot.pluginVersion).trim()
        : undefined;
    const pluginVersion = rawPluginVersion || sameCharPrevPluginVersion;
    const packetType = body.type || body.Type || (itemsCount > 0 ? 'FULL_SYNC' : 'TELEMETRY');

    // Extract equipped gear list
    const rawEquipped = Array.isArray(body.equipped)
      ? body.equipped
      : Array.isArray(body.Equipped)
      ? body.Equipped
      : Array.isArray(body.equippedGear)
      ? body.equippedGear
      : Array.isArray(body.equipment)
      ? body.equipment
      : [];

    const equipped = rawEquipped.map((g: any) => {
      const gId = Number(g.itemId ?? g.ItemId ?? g.id ?? g.Id);
      const cached = gId && itemMetadataCache[gId] ? itemMetadataCache[gId] : null;
      const resolvedName = g.itemName || g.name || cached?.name || (gId ? `Item #${gId}` : 'Equipped Item');
      const rawIlvl = (g.itemLevel && g.itemLevel !== 710)
        ? g.itemLevel
        : (cached?.itemLevel && cached.itemLevel !== 710 ? cached.itemLevel : 0);
      const resolvedIlvl = inferServerGearItemLevel(resolvedName, rawIlvl);
      return {
        ...g,
        itemId: gId,
        itemName: resolvedName,
        name: resolvedName,
        icon: g.icon || cached?.icon || '',
        itemLevel: resolvedIlvl,
        category: g.category || cached?.category || 'Armor',
        isHQ: Boolean(g.isHQ || g.IsHQ),
      };
    });

    // Extract character unlocks sent by the Dalamud plugin (preserving previous character unlocks ONLY when omitted on partial syncs)
    const rawUnlockIds = body.unlockedItemIds ?? body.UnlockedItemIds ?? body.data?.unlockedItemIds;
    const rawUnlockNames = body.unlockedItemNames ?? body.UnlockedItemNames ?? body.data?.unlockedItemNames;
    const rawTitleIds = body.unlockedTitleIds ?? body.UnlockedTitleIds ?? body.data?.unlockedTitleIds;
    const rawAchievementIds =
      body.completedAchievementIds ??
      body.CompletedAchievementIds ??
      body.unlockedAchievementIds ??
      body.UnlockedAchievementIds ??
      body.achievementIds ??
      body.AchievementIds ??
      body.data?.completedAchievementIds ??
      body.data?.unlockedAchievementIds ??
      body.data?.achievementIds;
    const rawActiveTitleId = body.activeTitleId ?? body.ActiveTitleId ?? body.data?.activeTitleId;
    const rawQuestIds =
      body.completedQuestIds ??
      body.CompletedQuestIds ??
      body.questIds ??
      body.QuestIds ??
      body.data?.completedQuestIds ??
      body.data?.questIds;
    const rawCardIds =
      body.unlockedCardIds ??
      body.UnlockedCardIds ??
      body.completedCardIds ??
      body.CompletedCardIds ??
      body.cardIds ??
      body.CardIds ??
      body.data?.unlockedCardIds ??
      body.data?.completedCardIds;
    const rawFieldOps = body.fieldOperations ?? body.FieldOperations ?? body.data?.fieldOperations;
    const rawLimitedJobs = body.limitedJobs ?? body.LimitedJobs ?? body.data?.limitedJobs;
    const rawLifestyle =
      body.lifestyleProgression ?? body.LifestyleProgression ?? body.data?.lifestyleProgression;

    const hasUnlockIdPayload = Array.isArray(rawUnlockIds);
    const hasUnlockNamePayload = Array.isArray(rawUnlockNames);
    const hasTitlePayload = Array.isArray(rawTitleIds);
    const hasAchievementPayload = Array.isArray(rawAchievementIds);
    const hasQuestPayload = Array.isArray(rawQuestIds);
    const hasCardPayload = Array.isArray(rawCardIds);

    let normalizedUnlockIds: number[] = hasUnlockIdPayload
      ? Array.from(new Set(rawUnlockIds.map((id: any) => Number(id)).filter((id: number) => Number.isFinite(id) && id > 0)))
      : [];
    let normalizedUnlockNames: string[] = hasUnlockNamePayload
      ? Array.from(new Set(rawUnlockNames.map((n: any) => String(n || '').trim()).filter(Boolean)))
      : [];
    let normalizedTitleIds: number[] = hasTitlePayload
      ? Array.from(new Set(rawTitleIds.map((id: any) => Number(id)).filter((id: number) => Number.isFinite(id) && id > 0)))
      : [];
    let normalizedAchievementIds: number[] = hasAchievementPayload
      ? Array.from(new Set(rawAchievementIds.map((id: any) => Number(id)).filter((id: number) => Number.isFinite(id) && id > 0)))
      : [];
    let normalizedQuestIds: number[] = hasQuestPayload
      ? Array.from(new Set(rawQuestIds.map((id: any) => Number(id)).filter((id: number) => Number.isFinite(id) && id > 0)))
      : [];
    let normalizedCardIds: number[] = hasCardPayload
      ? Array.from(new Set(rawCardIds.map((id: any) => Number(id)).filter((id: number) => Number.isFinite(id) && id > 0)))
      : [];
    let normalizedActiveTitleId: number | undefined =
      rawActiveTitleId !== undefined && rawActiveTitleId !== null && Number.isFinite(Number(rawActiveTitleId)) && Number(rawActiveTitleId) >= 0
        ? Math.floor(Number(rawActiveTitleId))
        : undefined;

    const isSamePrevChar =
      Boolean(latestGlobalSnapshot) &&
      latestGlobalSnapshot.character === charName &&
      latestGlobalSnapshot.world === worldName;

    if (isSamePrevChar && latestGlobalSnapshot) {
      if (!hasUnlockIdPayload && Array.isArray(latestGlobalSnapshot.unlockedItemIds)) {
        normalizedUnlockIds = latestGlobalSnapshot.unlockedItemIds;
      }
      if (!hasUnlockNamePayload && Array.isArray(latestGlobalSnapshot.unlockedItemNames)) {
        normalizedUnlockNames = latestGlobalSnapshot.unlockedItemNames;
      }
      if (!hasTitlePayload && Array.isArray(latestGlobalSnapshot.unlockedTitleIds)) {
        normalizedTitleIds = latestGlobalSnapshot.unlockedTitleIds;
      }
      if (!hasAchievementPayload && Array.isArray(latestGlobalSnapshot.unlockedAchievementIds)) {
        normalizedAchievementIds = latestGlobalSnapshot.unlockedAchievementIds;
      }
      if (!hasQuestPayload && Array.isArray(latestGlobalSnapshot.completedQuestIds)) {
        normalizedQuestIds = latestGlobalSnapshot.completedQuestIds;
      }
      if (!hasCardPayload && Array.isArray(latestGlobalSnapshot.unlockedCardIds)) {
        normalizedCardIds = latestGlobalSnapshot.unlockedCardIds;
      }
      if (normalizedActiveTitleId === undefined && typeof latestGlobalSnapshot.activeTitleId === 'number') {
        normalizedActiveTitleId = latestGlobalSnapshot.activeTitleId;
      }
    }

    const mergeFieldOperationsPayload = (prev: any, next: any, sameChar: boolean) => {
      if (!next || typeof next !== 'object') {
        return sameChar && prev && typeof prev === 'object' ? prev : undefined;
      }
      const merged: Record<string, any> = sameChar && prev && typeof prev === 'object' ? { ...prev } : {};
      for (const [key, val] of Object.entries(next)) {
        if (val !== null && val !== undefined && typeof val === 'object' && !Array.isArray(val)) {
          const prevSub =
            sameChar && merged[key] && typeof merged[key] === 'object' && !Array.isArray(merged[key])
              ? { ...merged[key] }
              : {};
          const incomingCacheObserved = Boolean((val as Record<string, any>).lostFindsCacheObserved);
          for (const [subKey, subVal] of Object.entries(val as Record<string, any>)) {
            if (Array.isArray(subVal)) {
              if (subKey === 'discoveredLostActionIds' || subKey === 'discoveredMycItemIds') {
                const normalizedIds = Array.from(
                  new Set(
                    subVal
                      .map((id: any) => Number(id))
                      .filter((id: number) => Number.isFinite(id) && id > 0)
                  )
                ).sort((a, b) => a - b);
                if (
                  normalizedIds.length > 0 ||
                  incomingCacheObserved ||
                  !Array.isArray(prevSub[subKey])
                ) {
                  prevSub[subKey] = normalizedIds;
                }
              } else if (
                subVal.length > 0 ||
                (subKey === 'lostFindsCache' && incomingCacheObserved) ||
                !Array.isArray(prevSub[subKey])
              ) {
                prevSub[subKey] = subVal;
              }
            } else if (subVal !== null && subVal !== undefined) {
              if (subKey === 'lostFindsCacheObserved' && subVal === false && prevSub.lostFindsCacheObserved === true) {
                continue;
              }
              if (
                typeof subVal === 'object' &&
                Object.keys(subVal).length === 0 &&
                !incomingCacheObserved &&
                prevSub[subKey] &&
                typeof prevSub[subKey] === 'object' &&
                Object.keys(prevSub[subKey]).length > 0
              ) {
                continue;
              }
              prevSub[subKey] = subVal;
            }
          }
          merged[key] = prevSub;
        } else if (val !== null && val !== undefined) {
          merged[key] = val;
        }
      }
      return Object.keys(merged).length > 0 ? merged : undefined;
    };
    const mergedFieldOps = mergeFieldOperationsPayload(
      latestGlobalSnapshot?.fieldOperations,
      rawFieldOps,
      isSamePrevChar
    );

    const mergeLimitedJobsPayload = (prev: any, next: any, sameChar: boolean) => {
      const prevObj = sameChar && prev && typeof prev === 'object' ? prev : undefined;
      if (!next || typeof next !== 'object') {
        return prevObj;
      }
      const nextObj = next as Record<string, any>;
      const merged: Record<string, any> = prevObj ? { ...prevObj } : {};
      let hasAnyField =
        Array.isArray(merged.learnedSpellNumbers) ||
        Array.isArray(merged.caughtBeastIds) ||
        Array.isArray(merged.unlockedBeastAbilityIds);

      if (Array.isArray(nextObj.learnedSpellNumbers)) {
        merged.learnedSpellNumbers = Array.from(
          new Set(
            nextObj.learnedSpellNumbers
              .map((n: any) => Math.floor(Number(n)))
              .filter((n: number) => Number.isFinite(n) && n >= 1)
          )
        ).sort((a, b) => a - b);
        hasAnyField = true;
      }
      if (Array.isArray(nextObj.caughtBeastIds)) {
        merged.caughtBeastIds = Array.from(
          new Set(nextObj.caughtBeastIds.map((s: any) => String(s || '').trim()).filter(Boolean))
        );
        hasAnyField = true;
      }
      if (Array.isArray(nextObj.unlockedBeastAbilityIds)) {
        merged.unlockedBeastAbilityIds = Array.from(
          new Set(nextObj.unlockedBeastAbilityIds.map((s: any) => String(s || '').trim()).filter(Boolean))
        );
        hasAnyField = true;
      }
      return hasAnyField ? merged : undefined;
    };
    const mergedLimitedJobs = mergeLimitedJobsPayload(
      latestGlobalSnapshot?.limitedJobs,
      rawLimitedJobs,
      isSamePrevChar
    );
    const hasLimitedJobsPayload = Boolean(
      rawLimitedJobs &&
        typeof rawLimitedJobs === 'object' &&
        (Array.isArray(rawLimitedJobs.learnedSpellNumbers) ||
          Array.isArray(rawLimitedJobs.caughtBeastIds) ||
          Array.isArray(rawLimitedJobs.unlockedBeastAbilityIds))
    );

    const mergeLifestyleProgressionPayload = (prev: any, next: any, sameChar: boolean) => {
      const prevObj = sameChar && prev && typeof prev === 'object' ? prev : undefined;
      if (!next || typeof next !== 'object') {
        return prevObj;
      }
      const nextObj = next as Record<string, any>;
      const merged: Record<string, any> = prevObj ? { ...prevObj } : {};

      // Island Sanctuary (preserve last-seen MJIManager snapshot when leaving the island)
      const prevIsland =
        sameChar && prevObj?.islandSanctuary && typeof prevObj.islandSanctuary === 'object'
          ? { ...prevObj.islandSanctuary }
          : undefined;
      const inIsland =
        nextObj.islandSanctuary && typeof nextObj.islandSanctuary === 'object'
          ? (nextObj.islandSanctuary as Record<string, any>)
          : undefined;
      if (inIsland || prevIsland) {
        const mergedIsland: Record<string, any> = prevIsland ? { ...prevIsland } : {};
        if (inIsland) {
          const inCaptured = inIsland.snapshotCaptured === true;
          if (inCaptured) {
            mergedIsland.snapshotCaptured = true;
            if (
              typeof inIsland.sanctuaryRank === 'number' &&
              Number.isFinite(inIsland.sanctuaryRank) &&
              inIsland.sanctuaryRank >= 1
            ) {
              mergedIsland.sanctuaryRank = Math.min(20, Math.floor(inIsland.sanctuaryRank));
            }
            if (inIsland.facilityTiers && typeof inIsland.facilityTiers === 'object' && !Array.isArray(inIsland.facilityTiers)) {
              const cleanedTiers: Record<string, number> = {};
              for (const [fk, fv] of Object.entries(inIsland.facilityTiers)) {
                const n = Number(fv);
                if (Number.isFinite(n) && n >= 0) cleanedTiers[fk] = Math.floor(n);
              }
              if (Object.keys(cleanedTiers).length > 0) {
                mergedIsland.facilityTiers = cleanedTiers;
              }
            }
            if (Array.isArray(inIsland.caughtAnimalIds)) {
              mergedIsland.caughtAnimalIds = Array.from(
                new Set(inIsland.caughtAnimalIds.map((s: any) => String(s || '').trim()).filter(Boolean))
              );
            }
            if (Array.isArray(inIsland.caughtAnimalRowIds)) {
              mergedIsland.caughtAnimalRowIds = Array.from(
                new Set(
                  inIsland.caughtAnimalRowIds
                    .map((n: any) => Math.floor(Number(n)))
                    .filter((n: number) => Number.isFinite(n) && n > 0)
                )
              ).sort((a, b) => a - b);
            }
            if (typeof inIsland.syncedAt === 'number' && Number.isFinite(inIsland.syncedAt) && inIsland.syncedAt > 0) {
              mergedIsland.syncedAt = inIsland.syncedAt;
            }
          }
          if (
            typeof inIsland.seafarersCowries === 'number' &&
            Number.isFinite(inIsland.seafarersCowries) &&
            inIsland.seafarersCowries >= 0
          ) {
            mergedIsland.seafarersCowries = Math.floor(inIsland.seafarersCowries);
          }
        }
        if (Object.keys(mergedIsland).length > 0) {
          merged.islandSanctuary = mergedIsland;
        }
      }

      // Cosmic Exploration
      const prevCosmic =
        sameChar && prevObj?.cosmicExploration && typeof prevObj.cosmicExploration === 'object'
          ? { ...prevObj.cosmicExploration }
          : undefined;
      const inCosmic =
        nextObj.cosmicExploration && typeof nextObj.cosmicExploration === 'object'
          ? (nextObj.cosmicExploration as Record<string, any>)
          : undefined;
      if (inCosmic || prevCosmic) {
        const mergedCosmic: Record<string, any> = prevCosmic ? { ...prevCosmic } : {};
        if (inCosmic) {
          if (inCosmic.zoneStages && typeof inCosmic.zoneStages === 'object' && !Array.isArray(inCosmic.zoneStages)) {
            const cleanedStages: Record<string, number> =
              mergedCosmic.zoneStages && typeof mergedCosmic.zoneStages === 'object'
                ? { ...mergedCosmic.zoneStages }
                : {};
            for (const [zk, zv] of Object.entries(inCosmic.zoneStages)) {
              const n = Number(zv);
              if (Number.isFinite(n) && n >= 0) cleanedStages[zk] = Math.min(6, Math.floor(n));
            }
            if (Object.keys(cleanedStages).length > 0) {
              mergedCosmic.zoneStages = cleanedStages;
            }
          }
          if (
            typeof inCosmic.lunarCredits === 'number' &&
            Number.isFinite(inCosmic.lunarCredits) &&
            inCosmic.lunarCredits >= 0
          ) {
            mergedCosmic.lunarCredits = Math.floor(inCosmic.lunarCredits);
          }
          if (
            typeof inCosmic.cosmocredits === 'number' &&
            Number.isFinite(inCosmic.cosmocredits) &&
            inCosmic.cosmocredits >= 0
          ) {
            mergedCosmic.cosmocredits = Math.floor(inCosmic.cosmocredits);
          }
          if (typeof inCosmic.syncedAt === 'number' && Number.isFinite(inCosmic.syncedAt) && inCosmic.syncedAt > 0) {
            mergedCosmic.syncedAt = inCosmic.syncedAt;
          }
        }
        if (Object.keys(mergedCosmic).length > 0) {
          merged.cosmicExploration = mergedCosmic;
        }
      }

      return Object.keys(merged).length > 0 ? merged : undefined;
    };
    const mergedLifestyle = mergeLifestyleProgressionPayload(
      latestGlobalSnapshot?.lifestyleProgression,
      rawLifestyle,
      isSamePrevChar
    );
    const hasLifestylePayload = Boolean(
      rawLifestyle &&
        typeof rawLifestyle === 'object' &&
        (rawLifestyle.islandSanctuary || rawLifestyle.cosmicExploration)
    );

    const mergedCurrenciesState = mergeAndPersistServerCurrencies(body, charName, worldName);
    const resolvedCurrencies =
      mergedCurrenciesState && Object.keys(mergedCurrenciesState.currencies).length > 0
        ? mergedCurrenciesState.currencies
        : undefined;
    const resolvedCurrenciesById =
      mergedCurrenciesState && Object.keys(mergedCurrenciesState.currenciesById).length > 0
        ? mergedCurrenciesState.currenciesById
        : undefined;

    console.log(`[Relay Ingest] Received ${packetType} for channel [${channel}] from ${charName} (${worldName}) with ${itemsCount} items, ${equipped.length} equipped pieces, ${normalizedAchievementIds.length} achievements, ${normalizedQuestIds.length} quests, and ${normalizedCardIds.length} TT cards.`);

    const packet = {
      ...body,
      id: `evt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      type: packetType,
      channel,
      character: charName,
      world: worldName,
      datacenter: dcName,
      freeCompany: fcName,
      companyTag: fcName,
      title:
        normalizedActiveTitleId === 0 ||
        (titleName && fcName && String(titleName).trim().toLowerCase() === fcName.toLowerCase())
          ? ''
          : titleName,
      ...(normalizedActiveTitleId !== undefined ? { activeTitleId: normalizedActiveTitleId } : {}),
      job: jobName,
      jobAbbr,
      level: jobLevel,
      ...(pluginVersion ? { pluginVersion } : {}),
      hp: body.hp,
      maxHp: body.maxHp,
      mp: body.mp,
      maxMp: body.maxMp,
      retainerNames: cleanRetainerNames,
      ...(Object.keys(cleanRetainerJobs).length > 0 ? { retainerJobs: cleanRetainerJobs } : {}),
      equipped,
      items,
      ...(resolvedCurrencies ? { currencies: resolvedCurrencies } : {}),
      ...(resolvedCurrenciesById ? { currenciesById: resolvedCurrenciesById } : {}),
      unlockedItemIds: normalizedUnlockIds,
      unlockedItemNames: normalizedUnlockNames,
      unlockedTitleIds: normalizedTitleIds,
      ...(hasAchievementPayload || normalizedAchievementIds.length > 0
        ? {
            unlockedAchievementIds: normalizedAchievementIds,
            completedAchievementIds: normalizedAchievementIds,
          }
        : {}),
      ...(hasQuestPayload || normalizedQuestIds.length > 0 ? { completedQuestIds: normalizedQuestIds } : {}),
      ...(hasCardPayload || normalizedCardIds.length > 0 ? { unlockedCardIds: normalizedCardIds } : {}),
      ...(mergedFieldOps ? { fieldOperations: mergedFieldOps } : {}),
      ...(mergedLimitedJobs ? { limitedJobs: mergedLimitedJobs } : {}),
      ...(mergedLifestyle ? { lifestyleProgression: mergedLifestyle } : {}),
      receivedAt: Date.now(),
      summary: packetType === 'ITEM_LOOTED'
        ? `⚡ In-Game Loot Acquired: +${body.item?.quantity || body.quantity || 1}x ${body.item?.itemName || body.item?.name || (body.item?.itemId ? `Item #${body.item.itemId}` : 'Item')} (${charName})`
        : packetType === 'ITEM_USED'
        ? `⚡ In-Game Item Used: -${body.item?.quantity || body.quantity || 1}x ${body.item?.itemName || body.item?.name || (body.item?.itemId ? `Item #${body.item.itemId}` : 'Item')} (${charName})`
        : packetType === 'FULL_SYNC' || itemsCount > 0
        ? `⚡ Live In-Game Sync: ${itemsCount} items + ${equipped.length} gear slots updated from ${charName} (${worldName})`
        : `📡 In-Game Telemetry: ${body.summary || body.Summary || body.message || body.Message || packetType}`,
    };

    // Cache latest full snapshot for real in-game events immediately (even 0-item FULL_SYNC clears vacated bags)
    if (packet.type === 'FULL_SYNC' || packet.type === 'INVENTORY_SNAPSHOT' || itemsCount > 0) {
      latestGlobalSnapshot = packet;
      try {
        fs.writeFileSync(SNAPSHOT_CACHE_FILE, JSON.stringify(packet), 'utf-8');
      } catch (err) {
        console.warn('[Relay Ingest] Failed to persist snapshot to disk:', err);
      }
    } else if (
      latestGlobalSnapshot &&
      (resolvedCurrencies ||
        resolvedCurrenciesById ||
        hasAchievementPayload ||
        hasQuestPayload ||
        hasCardPayload ||
        mergedFieldOps ||
        hasLimitedJobsPayload ||
        hasLifestylePayload)
    ) {
      if (resolvedCurrencies) latestGlobalSnapshot.currencies = resolvedCurrencies;
      if (resolvedCurrenciesById) latestGlobalSnapshot.currenciesById = resolvedCurrenciesById;
      if (hasAchievementPayload) {
        latestGlobalSnapshot.unlockedAchievementIds = normalizedAchievementIds;
        latestGlobalSnapshot.completedAchievementIds = normalizedAchievementIds;
      }
      if (hasQuestPayload) latestGlobalSnapshot.completedQuestIds = normalizedQuestIds;
      if (hasCardPayload) latestGlobalSnapshot.unlockedCardIds = normalizedCardIds;
      if (mergedFieldOps) latestGlobalSnapshot.fieldOperations = mergedFieldOps;
      if (mergedLimitedJobs) latestGlobalSnapshot.limitedJobs = mergedLimitedJobs;
      if (mergedLifestyle) latestGlobalSnapshot.lifestyleProgression = mergedLifestyle;
      try {
        fs.writeFileSync(SNAPSHOT_CACHE_FILE, JSON.stringify(latestGlobalSnapshot), 'utf-8');
      } catch {}
    }

    // Store compact telemetry entry in globalEventLog so /api/relay/events stays lightweight (KB, not multi-MB)
    const isLargeSnapshotPacket =
      packet.type === 'FULL_SYNC' ||
      packet.type === 'INVENTORY_SNAPSHOT' ||
      (Array.isArray(packet.items) && packet.items.length > 0);
    const compactLogEntry = isLargeSnapshotPacket
      ? {
          id: packet.id,
          type: 'SYNC_LOG',
          originalType: packet.type,
          isSummaryOnly: true,
          channel: packet.channel,
          character: packet.character,
          world: packet.world,
          itemCount: itemsCount,
          timestamp: packet.timestamp,
          receivedAt: packet.receivedAt,
          summary: packet.summary,
        }
      : packet;

    globalEventLog.unshift(compactLogEntry);
    if (globalEventLog.length > 40) globalEventLog.pop();

    // Store in channel history (keep last 10 events, compacting older snapshots)
    if (!channelHistory.has(channel)) {
      channelHistory.set(channel, []);
    }
    const history = channelHistory.get(channel)!;
    history.push(compactLogEntry);
    if (history.length > 10) history.shift();

    // Broadcast immediately to ALL connected SSE clients
    let recipientCount = 0;
    sseClients.forEach((client) => {
      try {
        client.res.write(`data: ${JSON.stringify(packet)}\n\n`);
        recipientCount++;
      } catch {
        // ignore closed socket error
      }
    });

    // Respond immediately to game plugin so it never times out
    res.json({
      success: true,
      channel,
      itemsReceived: itemsCount,
      character: charName,
      world: worldName,
      broadcastedTo: recipientCount,
      timestamp: Date.now(),
    });

    // Background asynchronous enrichment for unnamed items, unverified ilvl 1 glamour/armoire gear, and equipped gear
    if (itemsCount > 0 || equipped.length > 0) {
      const itemsToEnrich = items.filter((it: any) => {
        const rawId = Number(it.itemId ?? it.ItemId ?? it.item_id ?? it.id ?? it.Id ?? it.item?.id ?? it.Item?.Id);
        const rawName = it.itemName ?? it.ItemName ?? it.name ?? it.Name ?? it.item?.name;
        if (!rawName || rawName.startsWith('Item #')) return true;
        const loc = String(it.location || '').toLowerCase();
        const isGlamOrArmoire = loc === 'armoire' || loc === 'glamour_dresser' || loc === 'armory_chest';
        const cached = rawId > 0 ? itemMetadataCache[rawId] : null;
        if (
          isGlamOrArmoire &&
          (!it.itemLevel || it.itemLevel <= 1) &&
          cached?.uiCategory !== 'Outfits' &&
          !cached?.verifiedLevelItem
        ) {
          return true;
        }
        return false;
      });

      const equippedToEnrich = equipped.filter((g: any) => {
        return !g.itemName || g.itemName.startsWith('Item #') || !g.icon || !g.itemLevel || g.itemLevel === 710;
      });

      if (itemsToEnrich.length > 0 || equippedToEnrich.length > 0) {
        setImmediate(async () => {
          try {
            const idsFromItems = itemsToEnrich.map((it: any) => Number(it.itemId ?? it.ItemId ?? it.item_id ?? it.id ?? it.Id ?? it.item?.id ?? it.Item?.Id));
            const idsFromEquipped = equippedToEnrich.map((g: any) => Number(g.itemId ?? g.ItemId ?? g.id ?? g.Id));
            const uniqueIdsToEnrich = Array.from(
              new Set([...idsFromItems, ...idsFromEquipped])
            ).filter((id) => {
              if (!id || id <= 0) return false;
              const cached = itemMetadataCache[id];
              if (!cached) return true;
              return (
                cached.uiCategory !== 'Outfits' &&
                (!cached.itemLevel || (cached.itemLevel <= 1 && !cached.verifiedLevelItem))
              );
            });

            if (uniqueIdsToEnrich.length > 0) {
              await resolveItemBatchFromRemote(uniqueIdsToEnrich);

              // Update snapshot items with resolved metadata
              items.forEach((it: any) => {
                const rawId = Number(it.itemId ?? it.ItemId ?? it.item_id ?? it.id ?? it.Id ?? it.item?.id ?? it.Item?.Id);
                if (rawId && itemMetadataCache[rawId]) {
                  const cached = itemMetadataCache[rawId];
                  if (!it.itemName || it.itemName.startsWith('Item #')) it.itemName = cached.name;
                  if (!it.name || it.name.startsWith('Item #')) it.name = cached.name;
                  if (!it.icon) it.icon = cached.icon;
                  if ((!it.itemLevel || (it.itemLevel <= 1 && cached.itemLevel > 1)) && cached.itemLevel > 0) {
                    it.itemLevel = cached.itemLevel;
                  }
                  if (cached.equipLevel && !it.equipLevel) it.equipLevel = cached.equipLevel;
                  if (cached.uiCategory) it.uiCategory = cached.uiCategory;
                  if (cached.description && !it.description) it.description = cached.description;
                  if (cached.category) it.category = cached.category;
                  if (Array.isArray(cached.sortTuple)) {
                    registerFfxivSortMeta(rawId, cached.sortTuple);
                  }
                }
              });

              const reSortedItems = applyVisualBagSortToRawItems(
                items,
                body.bagSortMode === 'visual_odr',
                body.saddleBagSortMode === 'visual_odr',
                body.retainerSortMode === 'visual_odr',
                body.armorySortMode === 'visual_odr'
              );
              if (reSortedItems !== items) {
                items.length = 0;
                items.push(...reSortedItems);
              }

              // Update equipped items with resolved metadata
              equipped.forEach((g: any) => {
                const rawId = Number(g.itemId ?? g.ItemId ?? g.id ?? g.Id);
                if (rawId && itemMetadataCache[rawId]) {
                  const cached = itemMetadataCache[rawId];
                  if (!g.itemName || g.itemName.startsWith('Item #')) g.itemName = cached.name;
                  if (!g.name || g.name.startsWith('Item #')) g.name = cached.name;
                  if (!g.icon) g.icon = cached.icon;
                  if (!g.itemLevel || g.itemLevel === 710) g.itemLevel = cached.itemLevel;
                  if (!g.category) g.category = cached.category;
                }
              });

              if (latestGlobalSnapshot && latestGlobalSnapshot.id === packet.id) {
                latestGlobalSnapshot.items = items;
                latestGlobalSnapshot.equipped = equipped;
                try {
                  fs.writeFileSync(SNAPSHOT_CACHE_FILE, JSON.stringify(latestGlobalSnapshot), 'utf-8');
                } catch {}

                // Broadcast metadata-enriched snapshot update
                const enrichedPacket = {
                  ...latestGlobalSnapshot,
                  id: `enriched-${Date.now()}`,
                  type: 'FULL_SYNC',
                  summary: `⚡ Enriched ${itemsCount} items + ${equipped.length} gear pieces for ${charName}`,
                };
                sseClients.forEach((client) => {
                  try {
                    client.res.write(`data: ${JSON.stringify(enrichedPacket)}\n\n`);
                  } catch {}
                });
              }
            }
          } catch (enrichErr) {
            console.warn('[Background Resolver] Error resolving items:', enrichErr);
          }
        });
      }
    }
  });

  // Scan root workspace for inventory.json and load/broadcast
  // Scan workspace directory or cache for inventory.json / snapshot file
  app.post('/api/relay/scan-workspace', async (_req, res) => {
    try {
      const candidatePaths = [
        SNAPSHOT_CACHE_FILE,
        path.join(process.cwd(), 'inventory.json'),
        path.join(process.cwd(), 'assets', 'inventory.json'),
        path.join(process.cwd(), 'dalamud-plugin', 'inventory.json'),
      ];

      let foundPath: string | null = null;
      let rawData: any = null;

      for (const p of candidatePaths) {
        if (fs.existsSync(p)) {
          try {
            const content = fs.readFileSync(p, 'utf-8');
            const parsed = JSON.parse(content);
            const items = extractAllInventoryItems(parsed);
            if (items.length > 0) {
              foundPath = p;
              rawData = parsed;
              break;
            }
          } catch {}
        }
      }

      if (rawData) {
        const rawItems = extractAllInventoryItems(rawData);
        if (rawItems.length > 0) {
          // Enrich metadata on server
          const uniqueIds = Array.from(
            new Set(
              rawItems
                .map((it: any) => Number(it.itemId ?? it.ItemId ?? it.item_id ?? it.id ?? it.Id ?? it.item?.id ?? it.Item?.Id))
                .filter((id) => !isNaN(id) && id > 0)
            )
          );
          await resolveItemBatchFromRemote(uniqueIds);

          rawItems.forEach((it: any) => {
            const rawId = Number(it.itemId ?? it.ItemId ?? it.item_id ?? it.id ?? it.Id ?? it.item?.id ?? it.Item?.Id);
            if (rawId && itemMetadataCache[rawId]) {
              const cached = itemMetadataCache[rawId];
              if (!it.itemName || it.itemName.startsWith('Item #')) it.itemName = cached.name;
              if (!it.name || it.name.startsWith('Item #')) it.name = cached.name;
              if (!it.icon) it.icon = cached.icon;
              if ((!it.itemLevel || (it.itemLevel <= 1 && cached.itemLevel > 1)) && cached.itemLevel > 0) {
                it.itemLevel = cached.itemLevel;
              }
              if (cached.equipLevel && !it.equipLevel) it.equipLevel = cached.equipLevel;
              if (cached.uiCategory) it.uiCategory = cached.uiCategory;
              if (cached.description && !it.description) it.description = cached.description;
              if (cached.category) it.category = cached.category;
            }
          });

          const visuallySortedRawItems = applyVisualBagSortToRawItems(
            rawItems,
            rawData.bagSortMode === 'visual_odr',
            rawData.saddleBagSortMode === 'visual_odr',
            rawData.retainerSortMode === 'visual_odr',
            rawData.armorySortMode === 'visual_odr'
          );

          const scannedUnlockIds = Array.isArray(rawData.unlockedItemIds || rawData.UnlockedItemIds)
            ? Array.from(new Set((rawData.unlockedItemIds || rawData.UnlockedItemIds).map((id: any) => Number(id)).filter((id: number) => Number.isFinite(id) && id > 0)))
            : [];
          const scannedUnlockNames = Array.isArray(rawData.unlockedItemNames || rawData.UnlockedItemNames)
            ? Array.from(new Set((rawData.unlockedItemNames || rawData.UnlockedItemNames).map((n: any) => String(n || '').trim()).filter(Boolean)))
            : [];

          const scannedChar = rawData.character || rawData.Character || '';
          const scannedWorld = rawData.world || rawData.World || '';
          const scannedCurrenciesState = mergeAndPersistServerCurrencies(rawData, scannedChar, scannedWorld);
          const scannedMountIds = Array.isArray(rawData.unlockedMountIds || rawData.unlockedMounts || rawData.UnlockedMounts)
            ? Array.from(new Set((rawData.unlockedMountIds || rawData.unlockedMounts || rawData.UnlockedMounts).map((id: any) => Number(id)).filter((id: number) => Number.isFinite(id) && id > 0)))
            : [];
          const scannedTitleIds = Array.isArray(rawData.unlockedTitleIds || rawData.UnlockedTitleIds)
            ? Array.from(new Set((rawData.unlockedTitleIds || rawData.UnlockedTitleIds).map((id: any) => Number(id)).filter((id: number) => Number.isFinite(id) && id > 0)))
            : [];
          const rawScannedAchievementIds =
            rawData.completedAchievementIds ||
            rawData.CompletedAchievementIds ||
            rawData.unlockedAchievementIds ||
            rawData.UnlockedAchievementIds ||
            rawData.achievementIds ||
            rawData.AchievementIds;
          const scannedAchievementIds = Array.isArray(rawScannedAchievementIds)
            ? Array.from(new Set(rawScannedAchievementIds.map((id: any) => Number(id)).filter((id: number) => Number.isFinite(id) && id > 0)))
            : [];
          const rawScannedQuestIds =
            rawData.completedQuestIds ||
            rawData.CompletedQuestIds ||
            rawData.questIds ||
            rawData.QuestIds;
          const scannedQuestIds = Array.isArray(rawScannedQuestIds)
            ? Array.from(new Set(rawScannedQuestIds.map((id: any) => Number(id)).filter((id: number) => Number.isFinite(id) && id > 0)))
            : [];
          const rawScannedCardIds =
            rawData.unlockedCardIds ||
            rawData.UnlockedCardIds ||
            rawData.completedCardIds ||
            rawData.CompletedCardIds;
          const scannedCardIds = Array.isArray(rawScannedCardIds)
            ? Array.from(new Set(rawScannedCardIds.map((id: any) => Number(id)).filter((id: number) => Number.isFinite(id) && id > 0)))
            : [];
          const scannedFieldOps = rawData.fieldOperations || rawData.FieldOperations;
          const scannedLimitedJobs = rawData.limitedJobs || rawData.LimitedJobs;
          const scannedLifestyle = rawData.lifestyleProgression || rawData.LifestyleProgression;
          const scannedActiveTitleId =
            rawData.activeTitleId !== undefined && Number.isFinite(Number(rawData.activeTitleId)) && Number(rawData.activeTitleId) >= 0
              ? Math.floor(Number(rawData.activeTitleId))
              : undefined;

          const packet = {
            id: `scan-${Date.now()}`,
            type: 'FULL_SYNC',
            character: scannedChar,
            world: scannedWorld,
            datacenter: rawData.datacenter || rawData.Datacenter || '',
            freeCompany: rawData.freeCompany || rawData.FreeCompany || rawData.companyTag || '',
            companyTag: rawData.companyTag || rawData.CompanyTag || rawData.freeCompany || '',
            title:
              scannedActiveTitleId === 0 ||
              (rawData.title &&
                (rawData.freeCompany || rawData.FreeCompany || rawData.companyTag) &&
                String(rawData.title).trim().toLowerCase() ===
                  String(rawData.freeCompany || rawData.FreeCompany || rawData.companyTag).trim().toLowerCase())
                ? ''
                : rawData.title || rawData.Title || '',
            ...(scannedActiveTitleId !== undefined ? { activeTitleId: scannedActiveTitleId } : {}),
            job: rawData.job || rawData.Job || '',
            jobAbbr: rawData.jobAbbr || rawData.JobAbbr || '',
            level: Number(rawData.level || rawData.Level) || 0,
            hp: rawData.hp,
            maxHp: rawData.maxHp,
            mp: rawData.mp,
            maxMp: rawData.maxMp,
            retainerNames: rawData.retainerNames || rawData.RetainerNames || {},
            ...(scannedCurrenciesState && Object.keys(scannedCurrenciesState.currencies).length > 0
              ? { currencies: scannedCurrenciesState.currencies }
              : {}),
            ...(scannedCurrenciesState && Object.keys(scannedCurrenciesState.currenciesById).length > 0
              ? { currenciesById: scannedCurrenciesState.currenciesById }
              : {}),
            equipped: rawData.equipped || rawData.Equipped || [],
            items: visuallySortedRawItems,
            unlockedItemIds: scannedUnlockIds,
            unlockedItemNames: scannedUnlockNames,
            ...(scannedMountIds.length > 0 ? { unlockedMountIds: scannedMountIds } : {}),
            ...(scannedTitleIds.length > 0 ? { unlockedTitleIds: scannedTitleIds } : {}),
            ...(scannedAchievementIds.length > 0
              ? { unlockedAchievementIds: scannedAchievementIds, completedAchievementIds: scannedAchievementIds }
              : {}),
            ...(scannedQuestIds.length > 0 ? { completedQuestIds: scannedQuestIds } : {}),
            ...(scannedCardIds.length > 0 ? { unlockedCardIds: scannedCardIds } : {}),
            ...(scannedFieldOps && typeof scannedFieldOps === 'object' ? { fieldOperations: scannedFieldOps } : {}),
            ...(scannedLimitedJobs && typeof scannedLimitedJobs === 'object' ? { limitedJobs: scannedLimitedJobs } : {}),
            ...(scannedLifestyle && typeof scannedLifestyle === 'object' ? { lifestyleProgression: scannedLifestyle } : {}),
            receivedAt: Date.now(),
            source: path.basename(foundPath || 'inventory.json'),
            summary: `⚡ Scanned ${rawItems.length} items from ${path.basename(foundPath || 'inventory.json')}`,
          };
          latestGlobalSnapshot = packet;
          try {
            fs.writeFileSync(SNAPSHOT_CACHE_FILE, JSON.stringify(packet), 'utf-8');
          } catch {}

          sseClients.forEach((client) => {
            try {
              client.res.write(`data: ${JSON.stringify(packet)}\n\n`);
            } catch {}
          });

          return res.json({
            success: true,
            found: true,
            count: rawItems.length,
            character: packet.character,
            world: packet.world,
            file: path.basename(foundPath || 'inventory.json'),
            snapshot: packet,
          });
        }
      }

      // If memory snapshot exists, return it
      if (latestGlobalSnapshot && Array.isArray(latestGlobalSnapshot.items) && latestGlobalSnapshot.items.length > 0) {
        return res.json({
          success: true,
          found: true,
          count: latestGlobalSnapshot.items.length,
          character: latestGlobalSnapshot.character || 'Warrior of Light',
          world: latestGlobalSnapshot.world || 'Eorzea',
          file: 'server-cache',
          snapshot: latestGlobalSnapshot,
        });
      }

      return res.json({
        success: true,
        found: false,
        count: 0,
        message: 'No inventory.json file found in root workspace directory. You can place inventory.json in the project root or use the file upload / sync button.',
      });
    } catch (e: any) {
      return res.status(500).json({ success: false, error: e.message });
    }
  });

  // Clear / Purge cached snapshot
  app.post('/api/relay/purge', (_req, res) => {
    latestGlobalSnapshot = null;
    cachedCurrencyState = null;
    try {
      if (fs.existsSync(SNAPSHOT_CACHE_FILE)) {
        fs.unlinkSync(SNAPSHOT_CACHE_FILE);
      }
      if (fs.existsSync(CURRENCY_CACHE_FILE)) {
        fs.unlinkSync(CURRENCY_CACHE_FILE);
      }
    } catch {}
    res.json({ success: true, message: 'Server snapshot cache cleared.' });
  });

  // Read persisted wallet currency balances (survives offline Dalamud relay / reloads)
  app.get('/api/relay/currencies', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    const currencies =
      cachedCurrencyState?.currencies ||
      (latestGlobalSnapshot?.currencies && typeof latestGlobalSnapshot.currencies === 'object'
        ? latestGlobalSnapshot.currencies
        : {});
    const currenciesById =
      cachedCurrencyState?.currenciesById ||
      (latestGlobalSnapshot?.currenciesById && typeof latestGlobalSnapshot.currenciesById === 'object'
        ? latestGlobalSnapshot.currenciesById
        : {});
    res.json({
      success: true,
      currencies,
      currenciesById,
      character: cachedCurrencyState?.character || latestGlobalSnapshot?.character || null,
      world: cachedCurrencyState?.world || latestGlobalSnapshot?.world || null,
      updatedAt: cachedCurrencyState?.updatedAt || null,
    });
  });

  // Persist updated wallet currency balances from the UI or companion tools
  app.post('/api/relay/currencies', (req, res) => {
    const body = req.body || {};
    const replace = Boolean(body.replace);
    if (replace) {
      const { currencies, currenciesById } = extractServerCurrencyMaps(body);
      cachedCurrencyState = {
        currencies,
        currenciesById,
        character: body.character || latestGlobalSnapshot?.character,
        world: body.world || latestGlobalSnapshot?.world,
        updatedAt: Date.now(),
      };
      try {
        fs.writeFileSync(CURRENCY_CACHE_FILE, JSON.stringify(cachedCurrencyState), 'utf-8');
      } catch {}
    } else {
      mergeAndPersistServerCurrencies(
        body,
        body.character || latestGlobalSnapshot?.character,
        body.world || latestGlobalSnapshot?.world
      );
    }
    if (latestGlobalSnapshot && cachedCurrencyState) {
      if (Object.keys(cachedCurrencyState.currencies).length > 0 || replace) {
        latestGlobalSnapshot.currencies = cachedCurrencyState.currencies;
      }
      if (Object.keys(cachedCurrencyState.currenciesById).length > 0 || replace) {
        latestGlobalSnapshot.currenciesById = cachedCurrencyState.currenciesById;
      }
      try {
        fs.writeFileSync(SNAPSHOT_CACHE_FILE, JSON.stringify(latestGlobalSnapshot), 'utf-8');
      } catch {}
    }
    res.json({
      success: true,
      currencies: cachedCurrencyState?.currencies || {},
      currenciesById: cachedCurrencyState?.currenciesById || {},
      updatedAt: cachedCurrencyState?.updatedAt || Date.now(),
    });
  });

  // Query recent telemetry events across all channels (polled by browser; supports ?since=<ms>)
  app.get('/api/relay/events', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    const sinceParam = Number(req.query.since);
    const sinceTs = Number.isFinite(sinceParam) && sinceParam > 0 ? sinceParam : 0;
    const filteredEvents = sinceTs > 0
      ? globalEventLog.filter((ev) => {
          const evTs = Number(ev?.receivedAt || ev?.timestamp || 0);
          return evTs > sinceTs;
        })
      : globalEventLog;
    const snapCount = latestGlobalSnapshot?.items?.length || 0;
    const latestEventAt = Number(globalEventLog[0]?.receivedAt || globalEventLog[0]?.timestamp || 0);
    res.json({
      success: true,
      count: filteredEvents.length,
      totalCount: globalEventLog.length,
      latestEventAt,
      events: filteredEvents,
      hasSnapshot: Boolean(latestGlobalSnapshot),
      needsFreshPush: !latestGlobalSnapshot,
      snapshotTimestamp: latestGlobalSnapshot?.receivedAt || latestGlobalSnapshot?.timestamp || null,
      snapshotItemCount: snapCount,
      snapshotCharacter: latestGlobalSnapshot?.character || null,
      snapshotWorld: latestGlobalSnapshot?.world || null,
    });
  });

  // Query channel history or latest state
  app.get('/api/relay/history', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    const channel = (req.query.channel as string) || 'default';
    const history = channelHistory.get(channel) || [];
    res.json({ channel, count: history.length, events: history });
  });

  // Query latest snapshot directly with full items
  app.get('/api/relay/latest', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    if (latestGlobalSnapshot) {
      res.json({
        success: true,
        hasSnapshot: true,
        snapshot: latestGlobalSnapshot,
        currencies: latestGlobalSnapshot.currencies || cachedCurrencyState?.currencies || {},
        currenciesById: latestGlobalSnapshot.currenciesById || cachedCurrencyState?.currenciesById || {},
        itemCount: latestGlobalSnapshot.items?.length || 0,
        character: latestGlobalSnapshot.character || 'Warrior of Light',
        world: latestGlobalSnapshot.world || 'Eorzea',
        receivedAt: latestGlobalSnapshot.receivedAt || latestGlobalSnapshot.timestamp,
      });
    } else {
      res.json({
        success: true,
        hasSnapshot: false,
        snapshot: null,
        currencies: cachedCurrencyState?.currencies || {},
        currenciesById: cachedCurrencyState?.currenciesById || {},
      });
    }
  });

  // Diagnostic status endpoint
  app.get('/api/relay/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.json({
      status: 'active',
      sseSubscribers: sseClients.size,
      hasSnapshot: !!latestGlobalSnapshot,
      snapshotItemCount: latestGlobalSnapshot?.items?.length || 0,
      snapshotCharacter: latestGlobalSnapshot?.character || null,
      snapshotWorld: latestGlobalSnapshot?.world || null,
      snapshotTime: latestGlobalSnapshot?.receivedAt || null,
      pluginVersion: latestGlobalSnapshot?.pluginVersion || null,
      channelCount: channelHistory.size,
      uptimeSeconds: Math.floor(process.uptime()),
    });
  });

  // Direct ZIP download endpoint for Dalamud Plugin (prefers pre-compiled bundle when available)
  app.get('/api/plugin/download-zip', async (_req, res) => {
    try {
      const candidateZipPaths = [
        path.join(process.cwd(), 'dist', 'EorzeaLootLedger-Plugin.zip'),
        path.join(process.cwd(), 'public', 'EorzeaLootLedger-Plugin.zip'),
        path.join(process.cwd(), 'release', 'EorzeaLootLedger-Plugin.zip'),
      ];
      for (const zipPath of candidateZipPaths) {
        if (fs.existsSync(zipPath)) {
          const prebuiltBuffer = fs.readFileSync(zipPath);
          res.setHeader('Content-Type', 'application/zip');
          res.setHeader('Content-Disposition', 'attachment; filename="EorzeaLootLedger-Plugin.zip"');
          res.setHeader('Content-Length', prebuiltBuffer.length);
          return res.send(prebuiltBuffer);
        }
      }

      const JSZipModule = await import('jszip');
      const JSZipConstructor = (JSZipModule.default || JSZipModule) as any;
      const zip = new JSZipConstructor();

      const pluginDir = path.join(process.cwd(), 'dalamud-plugin');
      if (!fs.existsSync(pluginDir)) {
        return res.status(404).json({ error: 'Plugin directory not found' });
      }

      // Check if compiled Release output exists locally
      const binCandidates = [
        path.join(pluginDir, 'bin', 'x64', 'Release'),
        path.join(pluginDir, 'bin', 'Release'),
      ];
      let hasCompiledDll = false;
      for (const binRoot of binCandidates) {
        if (!fs.existsSync(binRoot)) continue;
        const collectBinFiles = (dir: string, relBase = '') => {
          for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name);
            const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
            if (entry.isDirectory()) {
              collectBinFiles(full, rel);
            } else if (!entry.name.endsWith('.pdb')) {
              if (entry.name === 'EorzeaLootLedger.dll') hasCompiledDll = true;
              zip.file(rel, fs.readFileSync(full));
            }
          }
        };
        collectBinFiles(binRoot);
        if (hasCompiledDll) break;
      }

      if (!hasCompiledDll) {
        return res.redirect(
          302,
          'https://github.com/Stamoose/Eorzea-Loot-Ledger/releases/latest/download/EorzeaLootLedger-Plugin.zip'
        );
      }

      const jsonManifest = path.join(pluginDir, 'EorzeaLootLedger.json');
      if (fs.existsSync(jsonManifest)) {
        zip.file('EorzeaLootLedger.json', fs.readFileSync(jsonManifest, 'utf-8'));
      }

      const zipBuffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="EorzeaLootLedger-Plugin.zip"');
      res.setHeader('Content-Length', zipBuffer.length);
      res.send(zipBuffer);
    } catch (err: any) {
      console.error('Failed to serve plugin zip:', err);
      if (!res.headersSent) res.status(500).json({ error: err.message });
    }
  });

  // Direct JSON endpoint fallback
  app.get('/api/plugin/download', (_req, res) => {
    const pluginDir = path.join(process.cwd(), 'dalamud-plugin');
    if (!fs.existsSync(pluginDir)) {
      return res.status(404).json({ error: 'Plugin directory not found' });
    }
    const files: Record<string, string> = {};
    const fileList = ['Configuration.cs', 'EorzeaLootLedger.csproj', 'EorzeaLootLedger.json', 'Plugin.cs', 'PluginUI.cs', 'README.md'];
    for (const f of fileList) {
      const fullPath = path.join(pluginDir, f);
      if (fs.existsSync(fullPath)) {
        files[f] = fs.readFileSync(fullPath, 'utf-8');
      }
    }
    res.json({ success: true, files });
  });

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Disk-cached FFXIV Icon Proxy (bypasses browser CDN throttling/CORS and falls back across CDNs)
  const ICON_CACHE_DIR = path.join(CACHE_DIR, 'icons');
  try {
    if (!fs.existsSync(ICON_CACHE_DIR)) {
      fs.mkdirSync(ICON_CACHE_DIR, { recursive: true });
    }
  } catch {}

  app.get('/api/icon', async (req, res) => {
    const rawPath = typeof req.query.path === 'string' ? req.query.path.trim() : '';
    const rawId = typeof req.query.id === 'string' ? req.query.id.trim() : '';

    let iconNumStr = '';
    if (rawPath) {
      const m = rawPath.match(/^ui\/icon\/\d{6}\/0*(\d+)(?:_hr1)?\.tex$/i);
      if (m) iconNumStr = m[1];
    } else if (rawId && /^\d+$/.test(rawId)) {
      iconNumStr = String(parseInt(rawId, 10));
    }

    if (!iconNumStr) {
      res.status(400).json({ error: 'Valid icon path or numeric id required' });
      return;
    }

    const iconNum = parseInt(iconNumStr, 10);
    const folder = String(Math.floor(iconNum / 1000) * 1000).padStart(6, '0');
    const padded = String(iconNum).padStart(6, '0');
    const cacheFile = path.join(ICON_CACHE_DIR, `${padded}.png`);

    try {
      if (fs.existsSync(cacheFile)) {
        const buf = fs.readFileSync(cacheFile);
        if (buf.length > 0) {
          res.setHeader('Content-Type', 'image/png');
          res.setHeader('Cache-Control', 'public, max-age=604800');
          res.send(buf);
          return;
        }
      }
    } catch {}

    const candidateUrls = [
      `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(`ui/icon/${folder}/${padded}_hr1.tex`)}&format=png`,
      `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(`ui/icon/${folder}/${padded}.tex`)}&format=png`,
      `https://xivapi.com/i/${folder}/${padded}.png`,
      `https://www.garlandtools.org/files/icons/item/${iconNum}.png`,
    ];

    for (const cdnUrl of candidateUrls) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        const r = await fetch(cdnUrl, { signal: controller.signal });
        clearTimeout(timeout);
        if (r.ok) {
          const contentType = r.headers.get('content-type') || '';
          const buf = Buffer.from(await r.arrayBuffer());
          // Verify valid PNG magic header (89 50 4E 47)
          if (buf.length > 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
            try { fs.writeFileSync(cacheFile, buf); } catch {}
            res.setHeader('Content-Type', contentType.includes('image/') ? contentType : 'image/png');
            res.setHeader('Cache-Control', 'public, max-age=604800');
            res.send(buf);
            return;
          }
        }
      } catch {}
    }

    res.status(404).json({ error: `Icon ${padded} unavailable` });
  });

  // Single Item Resolver Proxy & Cache
  app.get('/api/item/:id', async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (!id || isNaN(id)) {
      res.status(400).json({ error: 'Valid item ID required' });
      return;
    }

    const item = await resolveItemDataFromRemote(id);
    if (item) {
      res.json(item);
    } else {
      res.status(404).json({ error: `Item ${id} not found` });
    }
  });

  // Real XIVAPI v2 Recipe Lookup (ItemResult & Ingredient[])
  app.get('/api/item/:id/recipes', async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (!id || isNaN(id) || id <= 0) {
      res.status(400).json({ error: 'Valid positive item ID required' });
      return;
    }

    const { recipes, verified } = await fetchRecipesForItemFromXivapi(id);
    res.json({ success: true, itemId: id, verified, recipes });
  });

  // Coffer Contents Lookup (GarlandTools loot relation + XIVAPI v2 Raid/Quest Coffer search fallback)
  const cofferContentsCache: Record<number, { isSelectOne: boolean; items: any[] }> = {};
  const JOB_SORT_ORDER = [
    'PLD', 'WAR', 'DRK', 'GNB',
    'WHM', 'SCH', 'AST', 'SGE',
    'MNK', 'DRG', 'NIN', 'SAM', 'RPR', 'VPR',
    'BRD', 'MCH', 'DNC',
    'BLM', 'SMN', 'RDM', 'PCT', 'BLU',
    'CRP', 'BSM', 'ARM', 'GSM', 'LTW', 'WVR', 'ALC', 'CUL',
    'MIN', 'BTN', 'FSH',
  ];
  const BASE_CLASS_TO_JOB: Array<[string, string]> = [
    ['GLA', 'PLD'],
    ['MRD', 'WAR'],
    ['PGL', 'MNK'],
    ['LNC', 'DRG'],
    ['ROG', 'NIN'],
    ['ARC', 'BRD'],
    ['CNJ', 'WHM'],
    ['THM', 'BLM'],
  ];

  const formatCofferJobAbbr = (classJobCategory?: string, itemName?: string): string => {
    const raw = (classJobCategory || '').trim();
    if (!raw || /^all classes$/i.test(raw)) {
      const lower = (itemName || '').toLowerCase();
      if (lower.includes('fending')) return 'PLD · WAR · DRK · GNB';
      if (lower.includes('healing')) return 'WHM · SCH · AST · SGE';
      if (lower.includes('maiming')) return 'DRG · RPR';
      if (lower.includes('striking')) return 'MNK · SAM';
      if (lower.includes('scouting')) return 'NIN · VPR';
      if (lower.includes('aiming')) return 'BRD · MCH · DNC';
      if (lower.includes('casting')) return 'BLM · SMN · RDM · PCT';
      return raw ? 'All Classes' : 'Any Job';
    }
    if (/^disciple of/i.test(raw)) return raw;
    const tokens = raw.split(/\s+/).filter(Boolean);
    const tokenSet = new Set(tokens.map((t) => t.toUpperCase()));
    const filtered = tokens.filter((t) => {
      const up = t.toUpperCase();
      if (up === 'ACN' && (tokenSet.has('SMN') || tokenSet.has('SCH'))) return false;
      for (const [baseCls, advJob] of BASE_CLASS_TO_JOB) {
        if (up === baseCls && tokenSet.has(advJob)) return false;
      }
      return true;
    });
    const finalTokens = filtered.length > 0 ? filtered : tokens;
    if (finalTokens.length <= 4) return finalTokens.join(' · ');
    return finalTokens.join(' · ');
  };

  const getCofferItemSortRank = (jobAbbr: string, equipSlotCategory: number): number => {
    const firstTok = (jobAbbr || '').split(/[\s·/]+/)[0]?.toUpperCase() || '';
    const jobIdx = JOB_SORT_ORDER.indexOf(firstTok);
    const baseRank = jobIdx >= 0 ? jobIdx * 10 : 9000;
    const slotTie = equipSlotCategory === 2 ? 1 : 0; // Keep PLD shield right next to PLD sword
    return baseRank + slotTie;
  };

  const toCofferLikeRewardItem = (resolved: any, fallbackId = 0) => {
    const equipSlotCategory = Number(resolved.equipSlotCategory || 0);
    const classJobCategory = resolved.classJobCategory || resolved.actualStats?.classJobAbbrs || '';
    const jobAbbr = formatCofferJobAbbr(classJobCategory, resolved.name);
    return {
      id: resolved.id || fallbackId,
      name: resolved.name,
      icon: resolved.icon || '',
      itemLevel: Number(resolved.itemLevel || 0),
      equipLevel: Number(resolved.equipLevel || 0),
      equipSlotCategory,
      uiCategory: resolved.uiCategory,
      classJobCategory: resolved.classJobCategory,
      jobAbbr,
      dyeCount: resolved.dyeCount,
      rarity: resolved.rarity || 'common',
      category: resolved.category || 'Gear & Glamour',
      description: resolved.description || '',
      canBeHQ: Boolean(resolved.canBeHQ),
      vendorSellPrice: Number(resolved.vendorSellPrice || 0),
      isUntradable: Boolean(resolved.isUntradable),
      isUnique: Boolean(resolved.isUnique),
      actualStats: resolved.actualStats,
    };
  };

  async function resolveCofferContentsFromRemote(
    itemId: number,
    hintName?: string,
    hintDesc?: string
  ): Promise<{ isSelectOne: boolean; items: any[] }> {
    const cached = cofferContentsCache[itemId];
    if (cached && cached.items.length > 0) {
      return cached;
    }

    const browserHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      Accept: 'application/json, text/plain, */*',
    };

    let gtDoc: any = null;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`https://www.garlandtools.org/db/doc/item/en/3/${itemId}.json`, {
        headers: browserHeaders,
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        gtDoc = await res.json();
      }
    } catch {
      // GarlandTools unavailable; continue to XIVAPI fallback
    }

    let cofferName = String(gtDoc?.item?.name || hintName || '').trim();
    let cofferDesc = stripFFXIVDescriptionMarkup(gtDoc?.item?.description) || String(hintDesc || '').trim();

    if (!cofferName || cofferName.startsWith('Item #') || !cofferDesc) {
      const meta = await resolveItemDataFromRemote(itemId).catch(() => null);
      if (meta) {
        if (!cofferName || cofferName.startsWith('Item #')) cofferName = meta.name || cofferName;
        if (!cofferDesc) cofferDesc = meta.description || cofferDesc;
      }
    }

    const isFullSet = /\b(complete|full)\s+set\s+of\b/i.test(cofferDesc);
    const isSelectOne = !isFullSet;

    const lootIdsSet = new Set<number>();
    const rawLoot = Array.isArray(gtDoc?.item?.loot)
      ? gtDoc.item.loot
      : Array.isArray(gtDoc?.item?.unpack)
      ? gtDoc.item.unpack
      : [];
    for (const rawLootId of rawLoot) {
      const lid = Number(rawLootId);
      if (Number.isInteger(lid) && lid > 0 && lid !== itemId) {
        lootIdsSet.add(lid);
      }
    }

    // Fallback: XIVAPI v2 Search when GarlandTools lacks loot relations (e.g., Savage Raid / Trial / MSQ Coffers)
    if (lootIdsSet.size === 0 && cofferName) {
      const ilMatch =
        cofferName.match(/\(IL\s*(\d+)\)/i) ||
        cofferDesc.match(/\bIL:\s*(\d+)\b/i) ||
        cofferDesc.match(/item level\s+(\d+)/i);
      const cofferIlvl = ilMatch ? Number(ilMatch[1]) : 0;
      const eqLvMatch = cofferDesc.match(/Required level:\s*(\d+)/i);
      const cofferEquipLv = eqLvMatch ? Number(eqLvMatch[1]) : 0;

      const cleanBase = cofferName
        .replace(/\s*\(IL\s*\d+\)\s*$/i, '')
        .replace(/\s*coffer$/i, '')
        .trim();

      const slotSuffixPattern =
        /\s+(?:weapon|shield|head\s*gear|body\s*gear|chest|hand\s*gear|hands|leg\s*gear|legs|foot\s*gear|feet|earring|necklace|bracelet|ring|accessory|armor|gear|attire|garb|helm|hat|kabuto|kote|gauntlets|gloves|domaru|cuirass|coat|hakama|brais|trousers|sune-ate|greaves|boots|shoes|choker|bangle|band)$/i;
      const setPrefixRaw = cleanBase.replace(slotSuffixPattern, '').trim();
      const setPrefix = setPrefixRaw.replace(/'s$/i, '').trim();

      let targetSlots: number[] = [];
      if (/\bweapon\b/i.test(cleanBase) || /\bWeapon type determined/i.test(cofferDesc)) {
        targetSlots = [1, 2, 13];
      } else if (/\bshield\b/i.test(cleanBase)) {
        targetSlots = [2];
      } else if (/\b(head\s*gear|helm|hat|cap|hood|mask|circlet|crown|kabuto)\b/i.test(cleanBase) || /\bHead gear type/i.test(cofferDesc)) {
        targetSlots = [3];
      } else if (/\b(body\s*gear|chest|coat|mail|robe|doublet|jacket|tunic|cuirass|domaru|breastplate)\b/i.test(cleanBase) || /\bBody gear type/i.test(cofferDesc)) {
        targetSlots = [4];
      } else if (/\b(hand\s*gear|hands|gloves|gauntlets|kote|mitts|vambraces|armguards|tekko)\b/i.test(cleanBase) || /\bHand gear type/i.test(cofferDesc)) {
        targetSlots = [5];
      } else if (/\b(leg\s*gear|legs|hose|trousers|chausses|slops|tights|cuisses|brais|hakama)\b/i.test(cleanBase) || /\bLeg gear type/i.test(cofferDesc)) {
        targetSlots = [7];
      } else if (/\b(foot\s*gear|feet|boots|shoes|greaves|sabatons|sollerets|sune-ate|kyahan)\b/i.test(cleanBase) || /\bFoot gear type/i.test(cofferDesc)) {
        targetSlots = [8];
      } else if (/\bearrings?\b/i.test(cleanBase) || /\bEarring type/i.test(cofferDesc)) {
        targetSlots = [9];
      } else if (/\bnecklace\b/i.test(cleanBase) || /\bNecklace type/i.test(cofferDesc)) {
        targetSlots = [10];
      } else if (/\bbracelets?\b/i.test(cleanBase) || /\bBracelet type/i.test(cofferDesc)) {
        targetSlots = [11];
      } else if (/\brings?\b/i.test(cleanBase) || /\bRing type/i.test(cofferDesc)) {
        targetSlots = [12];
      } else if (/\baccessory\b/i.test(cleanBase) || /\bAccessory type/i.test(cofferDesc)) {
        targetSlots = [9, 10, 11, 12];
      } else if (/\b(armor|gear|attire|garb)\b/i.test(cleanBase)) {
        targetSlots = [3, 4, 5, 7, 8];
      }

      const runXivSearch = async (query: string, limit = 50): Promise<any[]> => {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 5000);
          const url = `https://v2.xivapi.com/api/search?sheets=Item&query=${encodeURIComponent(query)}&fields=Name,LevelItem.value,LevelEquip,EquipSlotCategory.row_id,CanBeHq,IsUntradable&limit=${limit}`;
          const r = await fetch(url, { headers: browserHeaders, signal: controller.signal });
          clearTimeout(timeout);
          if (!r.ok) return [];
          const json = await r.json();
          return Array.isArray(json?.results) ? json.results : [];
        } catch {
          return [];
        }
      };

      const filterCandidateRow = (row: any, requirePrefixMatch: boolean): boolean => {
        const rid = Number(row?.row_id);
        const f = row?.fields;
        if (!rid || rid === itemId || !f?.Name) return false;
        const rName = String(f.Name).trim();
        const rLower = rName.toLowerCase();
        if (rLower.includes('coffer')) return false;
        const rSlot = Number(f.EquipSlotCategory?.row_id || 0);
        if (rSlot <= 0) return false;
        if (targetSlots.length > 0 && !targetSlots.includes(rSlot)) return false;
        const rIlvl = Number(f.LevelItem?.value ?? f.LevelItem ?? 0);
        if (cofferIlvl > 1 && rIlvl > 0 && rIlvl !== cofferIlvl) return false;
        if (requirePrefixMatch && setPrefix.length >= 3) {
          const prefixLower = setPrefix.toLowerCase();
          if (!rLower.includes(prefixLower)) return false;
        }
        return true;
      };

      // Query 1: Exact set prefix + iLvl (+ single slot if applicable)
      if (setPrefix.length >= 3 && !/^level\s+\d+$/i.test(setPrefix)) {
        const terms: string[] = [`+Name~"${setPrefix.replace(/"/g, '')}"`];
        if (cofferIlvl > 1) terms.push(`+LevelItem=${cofferIlvl}`);
        if (targetSlots.length === 1) terms.push(`+EquipSlotCategory=${targetSlots[0]}`);
        else terms.push('+EquipSlotCategory>0');

        const rows = await runXivSearch(terms.join(' '), 60);
        for (const row of rows) {
          if (filterCandidateRow(row, true)) {
            lootIdsSet.add(Number(row.row_id));
          }
        }
      }

      // Query 2: MSQ HQ craftable coffers (e.g. Pewter Leg Gear Coffer -> HQ gear at exact iLvl + EquipLv + Slot)
      if (lootIdsSet.size === 0 && cofferIlvl > 1 && cofferEquipLv > 1 && targetSlots.length === 1) {
        const hqQuery = `+LevelItem=${cofferIlvl} +LevelEquip=${cofferEquipLv} +EquipSlotCategory=${targetSlots[0]} +CanBeHq=true`;
        const rows = await runXivSearch(hqQuery, 30);
        for (const row of rows) {
          if (filterCandidateRow(row, false) && !row?.fields?.IsUntradable) {
            lootIdsSet.add(Number(row.row_id));
          }
        }
      }
    }

    const lootIds = Array.from(lootIdsSet).slice(0, 40);
    if (lootIds.length === 0) {
      return { isSelectOne, items: [] };
    }

    const resolvedMap = await resolveItemBatchFromRemote(lootIds);
    const items: any[] = [];
    for (const lid of lootIds) {
      const resolved = resolvedMap[lid];
      if (!resolved || !resolved.name) continue;
      items.push(toCofferLikeRewardItem(resolved, lid));
    }

    items.sort((a, b) => {
      const rankDiff = getCofferItemSortRank(a.jobAbbr, a.equipSlotCategory) - getCofferItemSortRank(b.jobAbbr, b.equipSlotCategory);
      if (rankDiff !== 0) return rankDiff;
      return a.name.localeCompare(b.name);
    });

    const result = { isSelectOne, items };
    if (items.length > 0) {
      cofferContentsCache[itemId] = result;
    }
    return result;
  }

  app.get('/api/item/:id/coffer-contents', async (req, res) => {
    const rawId = parseInt(req.params.id, 10);
    const id = rawId > 1000000 ? rawId % 1000000 : rawId;
    if (!id || isNaN(id) || id <= 0) {
      res.status(400).json({ error: 'Valid positive item ID required' });
      return;
    }
    const hintName = typeof req.query.name === 'string' ? req.query.name : undefined;
    const hintDesc = typeof req.query.description === 'string' ? req.query.description : undefined;
    const result = await resolveCofferContentsFromRemote(id, hintName, hintDesc);
    res.json({
      success: true,
      cofferItemId: id,
      isSelectOne: result.isSelectOne,
      items: result.items,
    });
  });

  // Non-Relic Gear Upgrade / Augmentation Path Resolver (GarlandTools tradeCurrency/tradeShops + XIVAPI v2 PlaceName & Augmented lookup)
  const gearUpgradePathCache: Record<number, { upgradeTarget: any | null; upgradedFrom: any | null }> = {};
  const itemVendorsCache: Record<number, VendorPurchaseUtility[]> = {};
  const placeNameCache: Record<number, string> = {
    ...COMMON_FFXIV_PLACE_NAMES,
  };

  async function resolvePlaceNamesBatch(placeIds: number[]): Promise<void> {
    const missing = Array.from(new Set(placeIds.filter((p) => Number.isInteger(p) && p > 0 && !placeNameCache[p])));
    if (missing.length === 0) return;
    const CHUNK_SIZE = 80;
    const chunks: number[][] = [];
    for (let i = 0; i < missing.length; i += CHUNK_SIZE) {
      chunks.push(missing.slice(i, i + CHUNK_SIZE));
    }
    await Promise.all(
      chunks.map(async (chunk) => {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 4500);
          const r = await fetch(
            `https://v2.xivapi.com/api/sheet/PlaceName?rows=${chunk.join(',')}&fields=Name`,
            { signal: controller.signal }
          );
          clearTimeout(timeout);
          if (r.ok) {
            const j = await r.json();
            for (const row of (Array.isArray(j?.rows) ? j.rows : [])) {
              const rid = Number(row?.row_id);
              const pname = String(row?.fields?.Name || '').trim();
              if (rid > 0 && pname) placeNameCache[rid] = pname;
            }
          }
        } catch {}
      })
    );
  }

  async function resolveItemVendorsFromRemote(itemId: number): Promise<VendorPurchaseUtility[]> {
    if (itemVendorsCache[itemId]) {
      return itemVendorsCache[itemId];
    }

    const browserHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      Accept: 'application/json, text/plain, */*',
    };

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      let gtDoc: any = null;
      try {
        const r = await fetch(`https://www.garlandtools.org/db/doc/item/en/3/${itemId}.json`, {
          headers: browserHeaders,
          signal: controller.signal,
        });
        if (r.ok) gtDoc = await r.json();
      } finally {
        clearTimeout(timeout);
      }

      const it = gtDoc?.item;
      const vendorIds = new Set<string>(
        Array.isArray(it?.vendors) ? it.vendors.map((v: any) => String(v)) : []
      );
      const rawPrice = Number(it?.price || 0);
      const effectivePrice = itemId === 4570 ? 250 : rawPrice;

      const resolvedList: VendorPurchaseUtility[] = [];
      if (effectivePrice > 0 && vendorIds.size > 0) {
        const partials: any[] = Array.isArray(gtDoc?.partials) ? gtDoc.partials : [];
        const matchingNpcs = partials.filter(
          (p: any) =>
            p?.type === 'npc' &&
            p?.obj &&
            (vendorIds.has(String(p.id)) || vendorIds.has(String(p.obj.i)))
        );

        const placeIdsToResolve: number[] = [];
        for (const p of matchingNpcs) {
          const lId = Number(p.obj.l || 0);
          const aId = Number(p.obj.a || 0);
          if (lId > 0) placeIdsToResolve.push(lId);
          if (aId > 0) placeIdsToResolve.push(aId);
        }
        await resolvePlaceNamesBatch(placeIdsToResolve);

        for (const p of matchingNpcs) {
          const obj = p.obj;
          const npcName = String(obj.n || '').trim();
          if (!npcName) continue;
          const shopName = obj.t ? String(obj.t).trim() : undefined;
          const lId = Number(obj.l || 0);
          const aId = Number(obj.a || 0);
          const zone = (lId > 0 ? placeNameCache[lId] : undefined) || 'Unknown Zone';
          const rawSub = aId > 0 ? placeNameCache[aId] : undefined;
          const subArea = rawSub && rawSub.toLowerCase() !== zone.toLowerCase() ? rawSub : undefined;
          const coords =
            Array.isArray(obj.c) && obj.c.length >= 2
              ? `(X: ${Number(obj.c[0]).toFixed(1)}, Y: ${Number(obj.c[1]).toFixed(1)})`
              : undefined;
          const location = [zone, subArea ? `(${subArea})` : '', coords || '']
            .filter(Boolean)
            .join(' ');
          resolvedList.push({
            npc: npcName,
            ...(shopName ? { shopName } : {}),
            zone,
            ...(subArea ? { subArea } : {}),
            ...(coords ? { coords } : {}),
            location,
            gilCost: effectivePrice,
          });
        }
      }

      const finalVendors = mergeAndSortVendors(
        resolvedList,
        itemId === 4570 ? PHOENIX_DOWN_STARTING_VENDORS : undefined
      );
      if (gtDoc?.item) {
        itemVendorsCache[itemId] = finalVendors;
      }
      return finalVendors;
    } catch {
      return itemId === 4570 ? PHOENIX_DOWN_STARTING_VENDORS : [];
    }
  }

  app.get('/api/item/:id/vendors', async (req, res) => {
    const rawId = parseInt(req.params.id, 10);
    const id = rawId > 1000000 ? rawId % 1000000 : rawId;
    if (!id || isNaN(id) || id <= 0) {
      res.status(400).json({ error: 'Valid positive item ID required' });
      return;
    }
    const vendors = await resolveItemVendorsFromRemote(id);
    res.json({
      success: true,
      itemId: id,
      vendors,
    });
  });

  function isIgnoredUpgradeShop(shopName: string): boolean {
    const lower = (shopName || '').toLowerCase();
    return (
      lower.includes('silver chocobo') ||
      lower.includes('calamity salvager') ||
      lower.includes('salvager') ||
      lower.includes('replica') ||
      lower.includes('desynth')
    );
  }

  const KNOWN_CURRENCY_ITEM_IDS = new Set<number>([
    1, 20, 21, 22, 25, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39,
    40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50,
    10307, 21073, 21074, 21075, 21076, 21077, 21078, 21079, 21080, 21081,
    21935, 22525, 26533, 26807, 28186, 28187, 28188, 31135, 33913, 33914,
    36656, 36657, 37854, 38952, 41784, 41785, 44472, 46178, 48084,
  ]);

  function isNonEquipUpgradeCandidate(id: number, name: string, slot: number): boolean {
    if (KNOWN_CURRENCY_ITEM_IDS.has(id)) return true;
    if (slot <= 0) return true;
    return /\b(certificate|wolf marks?|trophy crystals?|commendation crystals?|allagan tomestones?|allied seals?|centurio seals?|grand company seals?|sacks? of nuts|bicolor gemstones?|crafters'? scrips?|gatherers'? scrips?|mgp|manderville gold saucer points?|bozjan clusters?|bozjan coins?|ventures?)\b/i.test(name || '');
  }

  async function fetchGarlandDoc(itemId: number): Promise<any | null> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`https://www.garlandtools.org/db/doc/item/en/3/${itemId}.json`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          Accept: 'application/json, text/plain, */*',
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) return await res.json();
    } catch {}
    return null;
  }

  async function searchExactEquipItemByName(name: string): Promise<{ id: number; name: string; ilvl: number; slot: number } | null> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4500);
      const clean = name.replace(/"/g, '').trim();
      const url = `https://v2.xivapi.com/api/search?sheets=Item&query=${encodeURIComponent(`Name="${clean}"`)}&fields=Name,LevelItem.value,EquipSlotCategory.row_id&limit=8`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) return null;
      const json = await res.json();
      const rows = Array.isArray(json?.results) ? json.results : [];
      const exactLower = clean.toLowerCase();
      const hit = rows.find((r: any) => {
        const rName = String(r?.fields?.Name || '').trim().toLowerCase();
        const rSlot = Number(r?.fields?.EquipSlotCategory?.row_id || 0);
        return rName === exactLower && rSlot > 0;
      });
      if (!hit) return null;
      return {
        id: Number(hit.row_id),
        name: String(hit.fields.Name).trim(),
        ilvl: Number(hit.fields?.LevelItem?.value ?? hit.fields?.LevelItem ?? 0),
        slot: Number(hit.fields?.EquipSlotCategory?.row_id || 0),
      };
    } catch {
      return null;
    }
  }

  function extractNpcAndPlaceIds(shop: any, partials: any[]): { npcObj: any | null; placeId: number } {
    const npcsArr = Array.isArray(shop?.npcs) ? shop.npcs : [];
    const npcPartials = partials.filter((p: any) => p?.type === 'npc' && p?.obj);
    for (const nid of npcsArr) {
      const hit = npcPartials.find((p: any) => String(p.id) === String(nid) || Number(p.obj?.i) === Number(nid));
      if (hit?.obj) {
        return { npcObj: hit.obj, placeId: Number(hit.obj.l || 0) };
      }
    }
    return { npcObj: null, placeId: 0 };
  }

  function formatNpcLocationLabel(npcObj: any | null): { npcName?: string; location?: string } {
    if (!npcObj) return {};
    const npcName = npcObj.n ? String(npcObj.n).trim() : undefined;
    const placeId = Number(npcObj.l || 0);
    const zoneName = placeId > 0 ? placeNameCache[placeId] : undefined;
    const coords = Array.isArray(npcObj.c) && npcObj.c.length >= 2
      ? `(X: ${Number(npcObj.c[0]).toFixed(1)}, Y: ${Number(npcObj.c[1]).toFixed(1)})`
      : '';
    const locParts = [zoneName, coords].filter(Boolean);
    return {
      npcName,
      location: locParts.length > 0 ? locParts.join(' ') : undefined,
    };
  }

  function getPartialItemMeta(partials: any[], targetId: number): { id: number; name?: string; ilvl?: number; slot?: number; iconNum?: number } | null {
    const hit = partials.find(
      (p: any) => p?.type === 'item' && (String(p.id) === String(targetId) || Number(p.obj?.i) === targetId)
    );
    if (!hit?.obj) return null;
    const rawSl = typeof hit.obj.sl === 'number' ? hit.obj.sl : undefined;
    const inferredSlot = rawSl ?? (Number(hit.obj.t) === 11 ? 2 : undefined);
    return {
      id: targetId,
      name: hit.obj.n ? String(hit.obj.n) : undefined,
      ilvl: typeof hit.obj.l === 'number' ? hit.obj.l : undefined,
      slot: inferredSlot,
      iconNum: typeof hit.obj.c === 'number' ? hit.obj.c : undefined,
    };
  }

  function pickSlotMatchingCandidate(
    candidates: { id: number; ilvl: number; slot?: number; name?: string }[],
    currentSlot: number,
    currentName: string
  ) {
    if (candidates.length === 0) return null;
    if (candidates.length === 1) return candidates[0];
    const slotMatch = currentSlot > 0 ? candidates.find((c) => c.slot === currentSlot) : null;
    if (slotMatch) return slotMatch;
    const cleanLower = currentName.toLowerCase().trim();
    const words = cleanLower.split(/\s+/).filter((w) => w.length >= 3);
    const tailWord = words.length > 0 ? words[words.length - 1] : '';
    const tailMatch = tailWord
      ? candidates.find((c) => (c.name || '').toLowerCase().includes(tailWord))
      : null;
    if (tailMatch) return tailMatch;
    const stemMatch = candidates.find((c) => {
      const cn = (c.name || '').toLowerCase();
      return words.some((w) => cn.includes(w));
    });
    return stemMatch || candidates[0];
  }

  async function resolveGearUpgradePathFromRemote(
    itemId: number
  ): Promise<{ upgradeTarget: any | null; upgradedFrom: any | null }> {
    if (gearUpgradePathCache[itemId]) {
      return gearUpgradePathCache[itemId];
    }

    const baseMeta = await resolveItemDataFromRemote(itemId).catch(() => null);
    if (!baseMeta || !baseMeta.name) {
      return { upgradeTarget: null, upgradedFrom: null };
    }
    const baseSlot = Number(baseMeta.equipSlotCategory || 0);
    const baseIlvl = Number(baseMeta.itemLevel || 0);
    if (baseSlot <= 0 || baseIlvl <= 1 || baseMeta.rarity === 'relic' || /\bcoffer\b/i.test(baseMeta.name)) {
      const empty = { upgradeTarget: null, upgradedFrom: null };
      gearUpgradePathCache[itemId] = empty;
      return empty;
    }

    const gtDoc = await fetchGarlandDoc(itemId);
    const gtItem = gtDoc?.item || {};
    const partials: any[] = Array.isArray(gtDoc?.partials) ? gtDoc.partials : [];

    // 1. Resolve Forward Upgrade (`upgradeTarget`)
    let forwardCandidate: {
      targetId: number;
      shopName: string;
      npcObj: any | null;
      placeId: number;
      currencyEntries: { id: number; amount: number }[];
      notes?: string;
    } | null = null;

    const tradeCurrencyShops: any[] = Array.isArray(gtItem?.tradeCurrency) ? gtItem.tradeCurrency : [];
    const scoredDirectForward: {
      targetId: number;
      targetIlvl: number;
      targetSlot: number;
      hasNpc: boolean;
      shopName: string;
      npcObj: any | null;
      placeId: number;
      currencyEntries: { id: number; amount: number }[];
    }[] = [];

    // Collect any candidate output IDs lacking partial ilvl/slot info so we can batch-resolve them if needed
    const missingOutputMetaIds = new Set<number>();
    for (const shop of tradeCurrencyShops) {
      const shopName = String(shop?.shop || '');
      if (isIgnoredUpgradeShop(shopName)) continue;
      for (const listing of (Array.isArray(shop?.listings) ? shop.listings : [])) {
        const outList: any[] = Array.isArray(listing?.item) ? listing.item : [];
        for (const outEntry of outList) {
          const oid = Number(outEntry?.id);
          if (oid <= 0 || oid === itemId || KNOWN_CURRENCY_ITEM_IDS.has(oid)) continue;
          const pMeta = getPartialItemMeta(partials, oid);
          if (!pMeta || !pMeta.slot) {
            missingOutputMetaIds.add(oid);
          }
        }
      }
    }
    const extraOutputMetaMap = missingOutputMetaIds.size > 0
      ? await resolveItemBatchFromRemote(Array.from(missingOutputMetaIds).slice(0, 20))
      : {};

    for (const shop of tradeCurrencyShops) {
      const shopName = String(shop?.shop || '');
      if (isIgnoredUpgradeShop(shopName)) continue;
      const { npcObj, placeId } = extractNpcAndPlaceIds(shop, partials);
      const listings: any[] = Array.isArray(shop?.listings) ? shop.listings : [];
      for (const listing of listings) {
        const currencies: any[] = Array.isArray(listing?.currency) ? listing.currency : [];
        const usesSelf = currencies.some((c) => Number(c?.id) === itemId);
        if (!usesSelf) continue;

        const outCandidates: { id: number; ilvl: number; slot?: number; name?: string }[] = [];
        for (const outEntry of (Array.isArray(listing?.item) ? listing.item : [])) {
          const oid = Number(outEntry?.id);
          if (!oid || oid === itemId) continue;
          const pMeta = getPartialItemMeta(partials, oid);
          const xMeta = extraOutputMetaMap[oid];
          const oIlvl = Number(xMeta?.itemLevel ?? pMeta?.ilvl ?? 0);
          const oSlot = Number(xMeta?.equipSlotCategory ?? pMeta?.slot ?? 0);
          const oName = String(xMeta?.name ?? pMeta?.name ?? '');
          // Strictly require an equippable upgrade item with higher ilvl (never currencies, certificates, or tokens)
          if (oIlvl > baseIlvl && !isNonEquipUpgradeCandidate(oid, oName, oSlot)) {
            outCandidates.push({ id: oid, ilvl: oIlvl, slot: oSlot, name: oName });
          }
        }
        const picked = pickSlotMatchingCandidate(outCandidates, baseSlot, baseMeta.name);
        if (picked) {
          scoredDirectForward.push({
            targetId: picked.id,
            targetIlvl: picked.ilvl,
            targetSlot: picked.slot || 0,
            hasNpc: Boolean(npcObj),
            shopName,
            npcObj,
            placeId,
            currencyEntries: currencies
              .map((c) => ({ id: Number(c?.id), amount: Number(c?.amount) || 1 }))
              .filter((c) => c.id > 0 && c.id !== itemId),
          });
        }
      }
    }

    if (scoredDirectForward.length > 0) {
      scoredDirectForward.sort((a, b) => {
        if (a.hasNpc !== b.hasNpc) return a.hasNpc ? -1 : 1;
        return b.targetIlvl - a.targetIlvl;
      });
      const best = scoredDirectForward[0];
      forwardCandidate = {
        targetId: best.targetId,
        shopName: best.shopName,
        npcObj: best.npcObj,
        placeId: best.placeId,
        currencyEntries: best.currencyEntries,
      };
    }

    // Fallback for 2-step Crafted -> Certificate -> Augmented Crafted (e.g., Courtly Lover's, Archeo Kingdom)
    if (!forwardCandidate && !/^augmented\s+/i.test(baseMeta.name)) {
      const augCandidate = await searchExactEquipItemByName(`Augmented ${baseMeta.name}`);
      if (augCandidate && augCandidate.id !== itemId && augCandidate.ilvl > baseIlvl) {
        const augGtDoc = await fetchGarlandDoc(augCandidate.id);
        const augPartials: any[] = Array.isArray(augGtDoc?.partials) ? augGtDoc.partials : [];
        const augShops: any[] = Array.isArray(augGtDoc?.item?.tradeShops) ? augGtDoc.item.tradeShops : [];
        let pickedAugShop: any = null;
        let pickedAugListing: any = null;
        for (const s of augShops) {
          if (isIgnoredUpgradeShop(String(s?.shop || ''))) continue;
          const listings: any[] = Array.isArray(s?.listings) ? s.listings : [];
          const hitListing = listings.find((l) =>
            (Array.isArray(l?.item) ? l.item : []).some((x: any) => Number(x?.id) === augCandidate.id)
          );
          if (hitListing) {
            if (!pickedAugShop || (Array.isArray(s?.npcs) && s.npcs.length > 0)) {
              pickedAugShop = s;
              pickedAugListing = hitListing;
              if (Array.isArray(s?.npcs) && s.npcs.length > 0) break;
            }
          }
        }
        const { npcObj, placeId } = pickedAugShop ? extractNpcAndPlaceIds(pickedAugShop, augPartials) : { npcObj: null, placeId: 0 };
        const certNotes: string[] = [];
        // Check if current item trades into the required certificate
        for (const s of tradeCurrencyShops) {
          for (const l of (Array.isArray(s?.listings) ? s.listings : [])) {
            const outCert = (Array.isArray(l?.item) ? l.item : [])[0];
            const curSelf = (Array.isArray(l?.currency) ? l.currency : []).find((c: any) => Number(c?.id) === itemId);
            if (outCert && curSelf) {
              if (curSelf.hq) certNotes.push(`HQ turn-in = ${outCert.amount}x Certs`);
              else certNotes.push(`NQ turn-in = ${outCert.amount}x Certs`);
            }
          }
        }
        forwardCandidate = {
          targetId: augCandidate.id,
          shopName: String(pickedAugShop?.shop || 'Equipment Augmentation'),
          npcObj,
          placeId,
          currencyEntries: Array.isArray(pickedAugListing?.currency)
            ? pickedAugListing.currency
                .map((c: any) => ({ id: Number(c?.id), amount: Number(c?.amount) || 1 }))
                .filter((c: any) => c.id > 0 && c.id !== itemId)
            : [],
          notes: certNotes.length > 0 ? certNotes.join(' · ') : undefined,
        };
      }
    }

    // 2. Resolve Backward Reference (`upgradedFrom`) if this item is an upgraded/augmented piece
    let backwardCandidate: {
      baseId: number;
      shopName: string;
      npcObj: any | null;
      placeId: number;
      currencyEntries: { id: number; amount: number }[];
    } | null = null;

    const tradeShops: any[] = Array.isArray(gtItem?.tradeShops) ? gtItem.tradeShops : [];
    const backMissingIds = new Set<number>();
    for (const shop of tradeShops) {
      if (isIgnoredUpgradeShop(String(shop?.shop || ''))) continue;
      for (const l of (Array.isArray(shop?.listings) ? shop.listings : [])) {
        const curList: any[] = Array.isArray(l?.currency) ? l.currency : [];
        for (const c of curList) {
          const cid = Number(c?.id);
          if (cid <= 0 || cid === itemId || KNOWN_CURRENCY_ITEM_IDS.has(cid)) continue;
          const pMeta = getPartialItemMeta(partials, cid);
          if (!pMeta || !pMeta.slot) {
            backMissingIds.add(cid);
          }
        }
      }
    }
    const extraBackMetaMap = backMissingIds.size > 0
      ? await resolveItemBatchFromRemote(Array.from(backMissingIds).slice(0, 20))
      : {};

    const scoredBackward: {
      baseId: number;
      lowerIlvl: number;
      hasNpc: boolean;
      shopName: string;
      npcObj: any | null;
      placeId: number;
      currencyEntries: { id: number; amount: number }[];
    }[] = [];

    for (const shop of tradeShops) {
      const shopName = String(shop?.shop || '');
      if (isIgnoredUpgradeShop(shopName)) continue;
      const { npcObj, placeId } = extractNpcAndPlaceIds(shop, partials);
      const listings: any[] = Array.isArray(shop?.listings) ? shop.listings : [];
      for (const listing of listings) {
        const producesSelf = (Array.isArray(listing?.item) ? listing.item : []).some((x: any) => Number(x?.id) === itemId);
        if (!producesSelf) continue;

        const currencies: any[] = Array.isArray(listing?.currency) ? listing.currency : [];
        const baseGearCandidates: { id: number; ilvl: number; slot?: number; name?: string }[] = [];
        for (const c of currencies) {
          const cid = Number(c?.id);
          if (!cid || cid === itemId) continue;
          const pMeta = getPartialItemMeta(partials, cid);
          const xMeta = extraBackMetaMap[cid];
          const cIlvl = Number(xMeta?.itemLevel ?? pMeta?.ilvl ?? 0);
          const cSlot = Number(xMeta?.equipSlotCategory ?? pMeta?.slot ?? 0);
          const cName = String(xMeta?.name ?? pMeta?.name ?? '');
          if (cIlvl > 1 && cIlvl < baseIlvl && !isNonEquipUpgradeCandidate(cid, cName, cSlot)) {
            baseGearCandidates.push({ id: cid, ilvl: cIlvl, slot: cSlot, name: cName });
          }
        }
        const pickedBase = pickSlotMatchingCandidate(baseGearCandidates, baseSlot, baseMeta.name);
        if (pickedBase) {
          scoredBackward.push({
            baseId: pickedBase.id,
            lowerIlvl: pickedBase.ilvl,
            hasNpc: Boolean(npcObj),
            shopName,
            npcObj,
            placeId,
            currencyEntries: currencies
              .map((c) => ({ id: Number(c?.id), amount: Number(c?.amount) || 1 }))
              .filter((c) => c.id > 0 && c.id !== itemId && c.id !== pickedBase.id),
          });
        }
      }
    }

    if (scoredBackward.length > 0) {
      scoredBackward.sort((a, b) => {
        if (a.hasNpc !== b.hasNpc) return a.hasNpc ? -1 : 1;
        return b.lowerIlvl - a.lowerIlvl;
      });
      const best = scoredBackward[0];
      backwardCandidate = {
        baseId: best.baseId,
        shopName: best.shopName,
        npcObj: best.npcObj,
        placeId: best.placeId,
        currencyEntries: best.currencyEntries,
      };
    }

    // Fallback for "Augmented <Base Name>" via Certificate shop
    if (!backwardCandidate && /^augmented\s+/i.test(baseMeta.name)) {
      const strippedName = baseMeta.name.replace(/^augmented\s+/i, '').trim();
      const baseFound = await searchExactEquipItemByName(strippedName);
      if (baseFound && baseFound.id !== itemId && baseFound.ilvl > 1 && baseFound.ilvl < baseIlvl) {
        const certShop = tradeShops.find((s) => !isIgnoredUpgradeShop(String(s?.shop || '')));
        const { npcObj, placeId } = certShop ? extractNpcAndPlaceIds(certShop, partials) : { npcObj: null, placeId: 0 };
        const firstListing = Array.isArray(certShop?.listings) ? certShop.listings[0] : null;
        backwardCandidate = {
          baseId: baseFound.id,
          shopName: String(certShop?.shop || 'Equipment Augmentation'),
          npcObj,
          placeId,
          currencyEntries: Array.isArray(firstListing?.currency)
            ? firstListing.currency
                .map((c: any) => ({ id: Number(c?.id), amount: Number(c?.amount) || 1 }))
                .filter((c: any) => c.id > 0 && c.id !== itemId && c.id !== baseFound.id)
            : [],
        };
      }
    }

    if (!forwardCandidate && !backwardCandidate) {
      const none = { upgradeTarget: null, upgradedFrom: null };
      gearUpgradePathCache[itemId] = none;
      return none;
    }

    // Batch resolve all item IDs & place names cleanly
    const idsToResolve = new Set<number>();
    const placeIdsToResolve: number[] = [];
    if (forwardCandidate) {
      idsToResolve.add(forwardCandidate.targetId);
      forwardCandidate.currencyEntries.forEach((c) => idsToResolve.add(c.id));
      if (forwardCandidate.placeId > 0) placeIdsToResolve.push(forwardCandidate.placeId);
    }
    if (backwardCandidate) {
      idsToResolve.add(backwardCandidate.baseId);
      backwardCandidate.currencyEntries.forEach((c) => idsToResolve.add(c.id));
      if (backwardCandidate.placeId > 0) placeIdsToResolve.push(backwardCandidate.placeId);
    }

    const [resolvedItemsMap] = await Promise.all([
      resolveItemBatchFromRemote(Array.from(idsToResolve)),
      resolvePlaceNamesBatch(placeIdsToResolve),
    ]);

    const buildMaterialList = (entries: { id: number; amount: number }[]) => {
      const mats = entries
        .map((c) => {
          const r = resolvedItemsMap[c.id];
          const pMeta = getPartialItemMeta(partials, c.id);
          const name = r?.name || pMeta?.name || `Item #${c.id}`;
          const slot = Number(r?.equipSlotCategory ?? pMeta?.slot ?? 0);
          return {
            itemId: c.id,
            name,
            icon: r?.icon || '',
            amount: c.amount,
            isCompanionGear: slot > 0 && slot !== baseSlot,
          };
        })
        .filter((m) => m.name);
      // Put actual upgrade materials before companion gear
      mats.sort((a, b) => Number(Boolean(a.isCompanionGear)) - Number(Boolean(b.isCompanionGear)));
      return mats;
    };

    let upgradeTarget: any = null;
    if (forwardCandidate && resolvedItemsMap[forwardCandidate.targetId]?.name) {
      const targetMeta = resolvedItemsMap[forwardCandidate.targetId];
      const npcLoc = formatNpcLocationLabel(forwardCandidate.npcObj);
      upgradeTarget = {
        item: toCofferLikeRewardItem(targetMeta, forwardCandidate.targetId),
        exchange: {
          shopName: forwardCandidate.shopName,
          npcName: npcLoc.npcName,
          location: npcLoc.location,
          materials: buildMaterialList(forwardCandidate.currencyEntries),
          notes: forwardCandidate.notes,
        },
      };
    }

    let upgradedFrom: any = null;
    if (backwardCandidate && resolvedItemsMap[backwardCandidate.baseId]?.name) {
      const prevMeta = resolvedItemsMap[backwardCandidate.baseId];
      const npcLoc = formatNpcLocationLabel(backwardCandidate.npcObj);
      upgradedFrom = {
        item: toCofferLikeRewardItem(prevMeta, backwardCandidate.baseId),
        exchange: {
          shopName: backwardCandidate.shopName,
          npcName: npcLoc.npcName,
          location: npcLoc.location,
          materials: buildMaterialList(backwardCandidate.currencyEntries),
        },
      };
    }

    const finalResult = { upgradeTarget, upgradedFrom };
    gearUpgradePathCache[itemId] = finalResult;
    return finalResult;
  }

  app.get('/api/item/:id/upgrade-path', async (req, res) => {
    const rawId = parseInt(req.params.id, 10);
    const id = rawId > 1000000 ? rawId % 1000000 : rawId;
    if (!id || isNaN(id) || id <= 0) {
      res.status(400).json({ error: 'Valid positive item ID required' });
      return;
    }
    const result = await resolveGearUpgradePathFromRemote(id);
    res.json({
      success: true,
      itemId: id,
      upgradeTarget: result.upgradeTarget,
      upgradedFrom: result.upgradedFrom,
    });
  });

  // Item Search by Name Proxy & Cache (XIVAPI v2 + GarlandTools)
  app.get('/api/item-search', async (req, res) => {
    const rawQuery = (req.query.q || req.query.query || req.query.name || '') as string;
    const cleanedQuery = rawQuery
      .replace(/\s*\(HQ\)\s*$/i, '')
      .replace(/\s*\((?:BiS|Savage|Normal|N|S)\)\s*$/i, '')
      .trim();
    if (!cleanedQuery || cleanedQuery.length < 2) {
      res.status(400).json({ error: 'Query string with at least 2 characters required' });
      return;
    }

    const trimmed = cleanedQuery.toLowerCase();

    // Check memory cache first (prefer equippable armor/weapon over ilvl 1 glamour coffers/outfits)
    let bestCached: any = null;
    for (const cached of Object.values(itemMetadataCache)) {
      if (cached && cached.name && cached.name.toLowerCase() === trimmed && cached.icon) {
        if (
          !bestCached ||
          (bestCached.uiCategory === 'Outfits' && cached.uiCategory !== 'Outfits') ||
          ((bestCached.itemLevel || 0) <= 1 && (cached.itemLevel || 0) > 1)
        ) {
          bestCached = cached;
        }
      }
    }
    if (bestCached) {
      return res.json({ success: true, item: bestCached });
    }

    const browserHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      Accept: 'application/json, text/plain, */*',
    };

    // 1. Try XIVAPI v2 search first
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const v2Url = `https://v2.xivapi.com/api/search?sheets=Item&query=${encodeURIComponent(`Name~"${cleanedQuery.replace(/"/g, '')}"`)}&fields=Name,Icon,LevelItem.value,LevelEquip,EquipSlotCategory,Rarity,ItemUICategory.Name,Description,IsUntradable&limit=8`;
      const v2Res = await fetch(v2Url, { headers: browserHeaders, signal: controller.signal });
      clearTimeout(timeout);

      if (v2Res.ok) {
        const v2Json = await v2Res.json();
        const resultsList = Array.isArray(v2Json?.results) ? v2Json.results : [];
        if (resultsList.length > 0) {
          const scoreV2Result = (r: any) => {
            const rName = (r?.fields?.Name || '').toLowerCase();
            const rUiCat = (r?.fields?.ItemUICategory?.fields?.Name || '').toLowerCase();
            const rSlotId =
              typeof r?.fields?.EquipSlotCategory?.row_id === 'number'
                ? r.fields.EquipSlotCategory.row_id
                : typeof r?.fields?.EquipSlotCategory?.value === 'number'
                ? r.fields.EquipSlotCategory.value
                : 0;
            const rIlvl = typeof r?.fields?.LevelItem?.value === 'number' ? r.fields.LevelItem.value : 1;
            let score = 0;
            if (rName === trimmed) score += 100;
            if (rSlotId > 0 && rUiCat !== 'outfits') score += 50;
            if (rIlvl > 1) score += 25;
            if (rUiCat !== 'outfits' && !rName.includes('coffer')) score += 10;
            return score;
          };
          const match = [...resultsList].sort((a, b) => scoreV2Result(b) - scoreV2Result(a))[0];
          if (match && match.fields?.Name) {
            const id = Number(match.row_id);
            const iconPath = match.fields.Icon?.path_hr1 || match.fields.Icon?.path || '';
            const iconUrl = iconPath
              ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(iconPath)}&format=png`
              : '';
            const rawIlvl = typeof match.fields.LevelItem?.value === 'number' ? match.fields.LevelItem.value : 1;
            const equipSlotId =
              typeof match.fields.EquipSlotCategory?.row_id === 'number'
                ? match.fields.EquipSlotCategory.row_id
                : typeof match.fields.EquipSlotCategory?.value === 'number'
                ? match.fields.EquipSlotCategory.value
                : 0;
            const rawEquipLvl = typeof match.fields.LevelEquip === 'number' ? match.fields.LevelEquip : 0;
            const equipLvl = equipSlotId > 0 ? rawEquipLvl : 0;
            const uiCatName = match.fields.ItemUICategory?.fields?.Name || '';
            const cleanedSearchDesc = stripFFXIVDescriptionMarkup(match.fields.Description);
            const normalizedCat = normalizeServerCategory(uiCatName, match.fields.Name, rawIlvl, equipLvl, cleanedSearchDesc);
            const isGearForIlvl = isActualEquippableGear(match.fields.Name, normalizedCat, equipLvl, cleanedSearchDesc);
            const itemObj = {
              id,
              name: match.fields.Name,
              icon: iconUrl,
              itemLevel: isGearForIlvl ? inferServerGearItemLevel(match.fields.Name, rawIlvl) : 0,
              equipLevel: equipLvl,
              equipSlotCategory: equipSlotId,
              uiCategory: uiCatName || undefined,
              category: normalizedCat,
              rarity: match.fields.Rarity === 7 ? 'relic' : match.fields.Rarity >= 3 ? 'rare' : 'common',
              description: cleanedSearchDesc || '',
              isUntradable: Boolean(match.fields.IsUntradable),
            };
            if (id > 0) {
              itemMetadataCache[id] = itemObj;
              saveItemMetadataCache();
            }
            return res.json({ success: true, item: itemObj, results: resultsList });
          }
        }
      }
    } catch {}

    // 2. GarlandTools search fallback
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const searchRes = await fetch(`https://www.garlandtools.org/api/search.php?text=${encodeURIComponent(cleanedQuery)}&lang=en&type=item`, {
        headers: browserHeaders,
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (searchRes.ok) {
        const list = await searchRes.json();
        if (Array.isArray(list) && list.length > 0) {
          const scoreGtResult = (x: any) => {
            const xName = (x?.obj?.n || '').toLowerCase();
            const xIlvl = Number(x?.obj?.l || 1);
            let score = 0;
            if (xName === trimmed) score += 100;
            if (xIlvl > 1) score += 25;
            if (!xName.includes('coffer') && !xName.includes('attire')) score += 10;
            return score;
          };
          const match = [...list].sort((a, b) => scoreGtResult(b) - scoreGtResult(a))[0];
          if (match && match.obj) {
            const it = match.obj;
            const id = Number(it.i || match.id);
            const iconNum = it.c;
            const iconUrl = iconNum
              ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(`ui/icon/${String(Math.floor(Number(iconNum) / 1000) * 1000).padStart(6, '0')}/${String(iconNum).padStart(6, '0')}_hr1.tex`)}&format=png`
              : '';

            const normalizedCat = normalizeServerCategory(it.t, it.n, it.l || 1, 0);
            const isGearForIlvl = isActualEquippableGear(it.n, normalizedCat, 0);
            const itemObj = {
              id,
              name: it.n,
              icon: iconUrl,
              itemLevel: isGearForIlvl ? (it.l || 1) : 0,
              uiCategory: it.t !== undefined ? String(it.t) : undefined,
              category: normalizedCat,
              rarity: it.r >= 3 ? 'rare' : 'common',
            };

            if (id > 0) {
              itemMetadataCache[id] = itemObj;
              saveItemMetadataCache();
            }

            return res.json({ success: true, item: itemObj, results: list.slice(0, 8) });
          }
        }
      }
    } catch (err: any) {
      console.warn('[Item Search] Failed remote lookup:', err.message);
    }

    res.status(404).json({ success: false, error: `No item found for "${cleanedQuery}"` });
  });

  // Batch Item Resolver (resolves all item IDs using XIVAPI v2 multi-row lookup + GarlandTools fallback)
  app.post('/api/items/resolve', async (req, res) => {
    const rawIds = req.body.ids || req.body.itemIds || [];
    if (!Array.isArray(rawIds)) {
      res.status(400).json({ error: 'ids array required' });
      return;
    }

    const uniqueIds = Array.from(new Set(rawIds.map((x) => Number(x)).filter((x) => !isNaN(x) && x > 0)));
    const results = await resolveItemBatchFromRemote(uniqueIds);

    res.json({ success: true, count: Object.keys(results).length, items: results });
  });

  // Batch Item Resolver by Exact Name (with optional knownIds map to leverage fast multi-row sheet lookup)
  app.post('/api/items/resolve-names', async (req, res) => {
    const rawNames: unknown[] = Array.isArray(req.body?.names) ? req.body.names : [];
    const knownIdsRaw = req.body?.knownIds && typeof req.body.knownIds === 'object' ? req.body.knownIds : {};

    const uniqueNames: string[] = Array.from(
      new Set<string>(
        rawNames
          .filter((n): n is string => typeof n === 'string')
          .map((n) => n.trim())
          .filter((n) => n.length >= 2)
      )
    );

    if (uniqueNames.length === 0) {
      res.json({ success: true, count: 0, items: {} });
      return;
    }

    const resolvedByLowerName: Record<string, { id: number; name: string; icon: string }> = {};

    // Index existing memory cache by exact lowercase name (preferring equippable armor/weapon over ilvl 1 glamour coffers)
    const cacheByLowerName = new Map<string, any>();
    for (const cached of Object.values(itemMetadataCache)) {
      if (cached && cached.name && cached.icon) {
        const keyLower = String(cached.name).toLowerCase();
        const existing = cacheByLowerName.get(keyLower);
        if (
          !existing ||
          (existing.uiCategory === 'Outfits' && cached.uiCategory !== 'Outfits') ||
          ((existing.itemLevel || 0) <= 1 && (cached.itemLevel || 0) > 1)
        ) {
          cacheByLowerName.set(keyLower, cached);
        }
      }
    }

    const unresolved: string[] = [];
    const knownIdsToBatch: number[] = [];
    const nameToKnownId = new Map<string, number>();

    for (const name of uniqueNames) {
      const lower = name.toLowerCase();
      const cached = cacheByLowerName.get(lower);
      if (cached && cached.icon) {
        resolvedByLowerName[lower] = {
          id: Number(cached.id) || 0,
          name: cached.name,
          icon: cached.icon,
        };
      } else {
        const kid = Number(knownIdsRaw[name] ?? knownIdsRaw[lower] ?? 0);
        if (kid > 0 && kid < 500000) {
          knownIdsToBatch.push(kid);
          nameToKnownId.set(lower, kid);
        }
        unresolved.push(name);
      }
    }

    // Batch resolve any known item IDs via multi-row XIVAPI lookup (50 items per request)
    if (knownIdsToBatch.length > 0) {
      try {
        const batchResolved = await resolveItemBatchFromRemote(Array.from(new Set(knownIdsToBatch)));
        for (const name of [...unresolved]) {
          const lower = name.toLowerCase();
          const kid = nameToKnownId.get(lower);
          const itemObj = kid ? batchResolved[kid] : undefined;
          if (itemObj && itemObj.icon && itemObj.name && (itemObj.name.toLowerCase() === lower || nameToKnownId.has(lower))) {
            resolvedByLowerName[lower] = {
              id: Number(itemObj.id) || kid!,
              name: itemObj.name,
              icon: itemObj.icon,
            };
          }
        }
      } catch {}
    }

    const stillMissing = unresolved.filter((n) => !resolvedByLowerName[n.toLowerCase()]);
    const browserHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      Accept: 'application/json, text/plain, */*',
    };

    let updatedCache = false;
    const CONCURRENCY = 4;
    for (let i = 0; i < stillMissing.length; i += CONCURRENCY) {
      const chunk = stillMissing.slice(i, i + CONCURRENCY);
      await Promise.all(
        chunk.map(async (name) => {
          const lower = name.toLowerCase();

          // 1. XIVAPI v2 exact name search
          try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 5000);
            const cleanQuery = name.replace(/"/g, '');
            const v2Url = `https://v2.xivapi.com/api/search?sheets=Item&query=${encodeURIComponent(`Name~"${cleanQuery}"`)}&fields=Name,Icon,LevelItem.value,LevelEquip,EquipSlotCategory,Rarity,ItemUICategory.Name,Description,IsUntradable&limit=6`;
            const v2Res = await fetch(v2Url, { headers: browserHeaders, signal: controller.signal });
            clearTimeout(timeout);

            if (v2Res.ok) {
              const v2Json = await v2Res.json();
              const resultsList = Array.isArray(v2Json?.results) ? v2Json.results : [];
              const scoreV2NameMatch = (r: any) => {
                const rName = (r?.fields?.Name || '').toLowerCase();
                const rUiCat = (r?.fields?.ItemUICategory?.fields?.Name || '').toLowerCase();
                const rSlotId =
                  typeof r?.fields?.EquipSlotCategory?.row_id === 'number'
                    ? r.fields.EquipSlotCategory.row_id
                    : typeof r?.fields?.EquipSlotCategory?.value === 'number'
                    ? r.fields.EquipSlotCategory.value
                    : 0;
                const rIlvl = typeof r?.fields?.LevelItem?.value === 'number' ? r.fields.LevelItem.value : 1;
                let score = 0;
                if (rName === lower) score += 100;
                if (rSlotId > 0 && rUiCat !== 'outfits') score += 50;
                if (rIlvl > 1) score += 25;
                if (rUiCat !== 'outfits' && !rName.includes('coffer')) score += 10;
                return score;
              };
              const match = resultsList.length > 0
                ? [...resultsList].sort((a, b) => scoreV2NameMatch(b) - scoreV2NameMatch(a))[0]
                : null;
              if (match && match.fields?.Name) {
                const id = Number(match.row_id);
                const iconPath = match.fields.Icon?.path_hr1 || match.fields.Icon?.path || '';
                const iconUrl = iconPath
                  ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(iconPath)}&format=png`
                  : '';
                if (iconUrl) {
                  resolvedByLowerName[lower] = {
                    id,
                    name: match.fields.Name,
                    icon: iconUrl,
                  };
                  if (id > 0 && !itemMetadataCache[id]) {
                    const uiCatName = match.fields.ItemUICategory?.fields?.Name || '';
                    const rawIlvl = typeof match.fields.LevelItem?.value === 'number' ? match.fields.LevelItem.value : 1;
                    const equipSlotId = typeof match.fields.EquipSlotCategory?.row_id === 'number' ? match.fields.EquipSlotCategory.row_id : 0;
                    const rawEquipLvl = typeof match.fields.LevelEquip === 'number' ? match.fields.LevelEquip : 0;
                    const equipLvl = equipSlotId > 0 ? rawEquipLvl : 0;
                    const cleanedResolveNameDesc = stripFFXIVDescriptionMarkup(match.fields.Description);
                    const normalizedCat = normalizeServerCategory(uiCatName, match.fields.Name, rawIlvl, equipLvl, cleanedResolveNameDesc);
                    const isGearForIlvl = isActualEquippableGear(match.fields.Name, normalizedCat, equipLvl, cleanedResolveNameDesc);
                    itemMetadataCache[id] = {
                      id,
                      name: match.fields.Name,
                      icon: iconUrl,
                      itemLevel: isGearForIlvl ? inferServerGearItemLevel(match.fields.Name, rawIlvl) : 0,
                      equipLevel: equipLvl,
                      equipSlotCategory: equipSlotId,
                      uiCategory: uiCatName || undefined,
                      category: normalizedCat,
                      rarity: match.fields.Rarity === 7 ? 'relic' : match.fields.Rarity >= 3 ? 'rare' : 'common',
                      description: cleanedResolveNameDesc || '',
                      isUntradable: Boolean(match.fields.IsUntradable),
                    };
                    updatedCache = true;
                  }
                  return;
                }
              }
            }
          } catch {}

          // 2. GarlandTools fallback
          try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 5000);
            const searchRes = await fetch(
              `https://www.garlandtools.org/api/search.php?text=${encodeURIComponent(name)}&lang=en&type=item`,
              { headers: browserHeaders, signal: controller.signal }
            );
            clearTimeout(timeout);
            if (searchRes.ok) {
              const list = await searchRes.json();
              if (Array.isArray(list) && list.length > 0) {
                const scoreGtNameMatch = (x: any) => {
                  const xName = (x?.obj?.n || '').toLowerCase();
                  const xIlvl = Number(x?.obj?.l || 1);
                  let score = 0;
                  if (xName === lower) score += 100;
                  if (xIlvl > 1) score += 25;
                  if (!xName.includes('coffer') && !xName.includes('attire')) score += 10;
                  return score;
                };
                const match = [...list].sort((a, b) => scoreGtNameMatch(b) - scoreGtNameMatch(a))[0];
                if (match && match.obj && match.obj.c) {
                  const id = Number(match.obj.i || match.id);
                  const iconNum = Number(match.obj.c);
                  const folder = String(Math.floor(iconNum / 1000) * 1000).padStart(6, '0');
                  const padded = String(iconNum).padStart(6, '0');
                  const iconUrl = `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(`ui/icon/${folder}/${padded}_hr1.tex`)}&format=png`;
                  resolvedByLowerName[lower] = { id, name: match.obj.n, icon: iconUrl };
                  if (id > 0 && !itemMetadataCache[id]) {
                    const normalizedCat = normalizeServerCategory(match.obj.t, match.obj.n, match.obj.l || 1, 0);
                    const isGearForIlvl = isActualEquippableGear(match.obj.n, normalizedCat, 0);
                    itemMetadataCache[id] = {
                      id,
                      name: match.obj.n,
                      icon: iconUrl,
                      itemLevel: isGearForIlvl ? (match.obj.l || 1) : 0,
                      uiCategory: match.obj.t !== undefined ? String(match.obj.t) : undefined,
                      category: normalizedCat,
                      rarity: match.obj.r >= 3 ? 'rare' : 'common',
                    };
                    updatedCache = true;
                  }
                }
              }
            }
          } catch {}
        })
      );
    }

    let fullItems: Record<string, any> | undefined;
    if (req.body?.includeFull === true) {
      const resolvedIds = Array.from(
        new Set(
          Object.values(resolvedByLowerName)
            .map((x) => Number(x.id))
            .filter((x) => Number.isInteger(x) && x > 0)
        )
      );
      if (resolvedIds.length > 0) {
        const batchFull = await resolveItemBatchFromRemote(resolvedIds);
        fullItems = {};
        for (const [lowerKey, entry] of Object.entries(resolvedByLowerName)) {
          const full = batchFull[entry.id];
          if (full && full.name) {
            fullItems[lowerKey] = toCofferLikeRewardItem(full, entry.id);
          }
        }
      }
    }

    if (updatedCache) {
      saveItemMetadataCache();
    }

    res.json({
      success: true,
      count: Object.keys(resolvedByLowerName).length,
      items: resolvedByLowerName,
      ...(fullItems ? { fullItems } : {}),
    });
  });

  // CORS-Safe Lodestone Character Avatar Proxy (allows untainted HTML5 Canvas rendering)
  app.get('/api/character/avatar-proxy', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl) {
      res.status(400).json({ error: 'Avatar URL is required' });
      return;
    }

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: 'Invalid avatar URL' });
      return;
    }

    const allowedHosts = new Set([
      'img2.finalfantasyxiv.com',
      'lds-img.finalfantasyxiv.com',
      'img.finalfantasyxiv.com',
      'xivapi.com',
      'v2.xivapi.com',
    ]);
    if (parsed.protocol !== 'https:' || !allowedHosts.has(parsed.hostname.toLowerCase())) {
      res.status(403).json({ error: 'Avatar host not permitted' });
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const upstream = await fetch(parsed.toString(), {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          Accept: 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8',
          Referer: 'https://na.finalfantasyxiv.com/',
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!upstream.ok) {
        res.status(upstream.status).json({ error: 'Failed to fetch avatar image' });
        return;
      }

      const contentType = (upstream.headers.get('content-type') || '').toLowerCase();
      if (!contentType.startsWith('image/')) {
        res.status(415).json({ error: 'Upstream response is not an image' });
        return;
      }

      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.length === 0) {
        res.status(404).json({ error: 'Empty avatar response' });
        return;
      }

      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.send(buf);
    } catch {
      res.status(502).json({ error: 'Unable to proxy Lodestone avatar' });
    }
  });

  // Lodestone Character Search (Direct Lodestone Scraper + XIVAPI + Real Avatar & Portrait Photos)
  app.get('/api/character/search', async (req, res) => {
    const { name, server } = req.query;
    if (!name || typeof name !== 'string') {
      res.status(400).json({ error: 'Character name is required' });
      return;
    }

    const trimmedName = name.trim();
    const serverStr = typeof server === 'string' ? server.trim() : '';

    // 1. Direct Lodestone Official Site Scraper
    try {
      const queryParam = encodeURIComponent(trimmedName);
      const serverParam = serverStr ? `&worldname=${encodeURIComponent(serverStr)}` : '';
      const lodestoneUrl = `https://na.finalfantasyxiv.com/lodestone/character/?q=${queryParam}${serverParam}`;

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);

      const response = await fetch(lodestoneUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (response.ok) {
        const html = await response.text();
        const charBlocks = html.split('<div class="entry">');
        const results: any[] = [];

        for (let i = 1; i < charBlocks.length; i++) {
          const block = charBlocks[i];
          const idMatch = block.match(/href="\/lodestone\/character\/(\d+)\/"/);
          const nameMatch = block.match(/<p class="entry__name">([^<]+)<\/p>/);
          const worldMatch = block.match(/<p class="entry__world">([^<]+)<\/p>/);
          const avatarMatch = block.match(/class="entry__chara__face">\s*<img src="([^"]+)"/);

          if (idMatch && nameMatch) {
            const worldRaw = (worldMatch ? worldMatch[1] : '').replace(/[\[\]]/g, ' ').trim();
            const parts = worldRaw.split(/\s+/);
            const parsedServer = parts[0] || serverStr || '';
            const parsedDc = parts[1] || '';

            const rawAvatar = avatarMatch ? avatarMatch[1] : '';
            // Lodestone CDN convention: replace fc0.jpg (face crop) with fl0.jpg (full length portrait)
            const rawPortrait = rawAvatar ? rawAvatar.replace(/fc0\.jpg/, 'fl0.jpg') : '';

            results.push({
              ID: idMatch[1],
              Name: nameMatch[1].replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim(),
              Server: parsedServer,
              DC: parsedDc,
              Avatar: rawAvatar,
              Portrait: rawPortrait,
              Rank: '',
              Lang: 'en',
              ActiveJob: { name: '', level: 0, role: 'melee' },
            });
          }
        }

        if (results.length > 0) {
          res.json({
            Results: results,
            Pagination: { PageTotal: 1, ResultsTotal: results.length },
          });
          return;
        }
      }
    } catch (err: any) {
      console.warn('Lodestone live scraper error, trying XIVAPI fallback:', err.message);
    }

    // 2. Secondary XIVAPI Search
    try {
      const xivUrl = `https://xivapi.com/character/search?name=${encodeURIComponent(trimmedName)}${
        serverStr ? `&server=${encodeURIComponent(serverStr)}` : ''
      }&limit=10`;
      const xivRes = await fetch(xivUrl, {
        headers: { 'User-Agent': 'EorzeaLootLedger/1.0' },
      });
      if (xivRes.ok) {
        const xivJson = await xivRes.json();
        if (xivJson && Array.isArray(xivJson.Results) && xivJson.Results.length > 0) {
          const mapped = xivJson.Results.map((r: any) => {
            const avatar = r.Avatar || '';
            const portrait = r.Portrait || (avatar ? avatar.replace(/fc0\.jpg/, 'fl0.jpg') : '');
            return {
              ID: String(r.ID),
              Name: r.Name,
              Server: r.Server || serverStr || '',
              DC: r.DC || '',
              Avatar: avatar,
              Portrait: portrait,
              Rank: '',
              Lang: 'en',
              ActiveJob: { name: '', level: 0, role: 'melee' },
            };
          });

          res.json({
            Results: mapped,
            Pagination: { PageTotal: 1, ResultsTotal: mapped.length },
          });
          return;
        }
      }
    } catch (e: any) {
      console.warn('XIVAPI character search error:', e.message);
    }

    // 3. Return empty results if neither live source matched
    res.json({
      Results: [],
      Pagination: { PageTotal: 0, ResultsTotal: 0 },
    });
  });

  // Lodestone Character Detail Fetch (Direct Scraper + XIVAPI)
  app.get('/api/character/:id', async (req, res) => {
    const { id } = req.params;
    
    // 1. Direct Lodestone Scraper
    try {
      const url = `https://na.finalfantasyxiv.com/lodestone/character/${id}/`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);

      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (response.ok) {
        const html = await response.text();
        const decodeHtmlEntities = (str: string) =>
          str
            .replace(/&#39;/g, "'")
            .replace(/&apos;/g, "'")
            .replace(/&amp;/g, '&')
            .replace(/&quot;/g, '"')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .trim();
        const isInvalidJobLabel = (val: string) =>
          !val || /mog station|optional item|high quality|collectable|adventurer/i.test(val);

        const nameMatch = html.match(/<p class="frame__chara__name">([^<]+)<\/p>/);
        const titleMatch = html.match(/<p class="frame__chara__title">([^<]+)<\/p>/);
        const worldMatch = html.match(/class="frame__chara__world"[^>]*>([\s\S]*?)<\/p>/);
        const avatarMatch = html.match(/class="frame__chara__face">\s*<img src="([^"]+)"/);
        const portraitMatch = html.match(/class="character__detail__image">\s*<a href="([^"]+)"/);
        const levelMatch = html.match(/class="character__class__level">\s*LEVEL\s*(\d+)/i);

        // Strictly scope active job extraction inside .character__class_icon or .character__class__name
        const classIconBlockMatch = html.match(/<div class="character__class_icon"[^>]*>([\s\S]{0,450}?)<\/div>/i);
        const classNameTagMatch = html.match(/<p class="character__class__name"[^>]*>([^<]+)<\/p>/i);
        let rawJobCandidate = '';
        if (classIconBlockMatch) {
          const block = classIconBlockMatch[1];
          const attrMatch = block.match(/(?:data-tooltip|alt|title)="([^"]+)"/i);
          if (attrMatch) rawJobCandidate = decodeHtmlEntities(attrMatch[1]);
        }
        if (!rawJobCandidate && classNameTagMatch) {
          rawJobCandidate = decodeHtmlEntities(classNameTagMatch[1]);
        }
        let jobName = isInvalidJobLabel(rawJobCandidate)
          ? ''
          : rawJobCandidate.replace(/\s*\(.*?\)\s*/g, '').trim();

        const fcBlockMatch = html.match(/<div class="character__freecompany__name"[^>]*>([\s\S]{0,600}?)<\/div>/i);
        const fcAnchorMatch = fcBlockMatch ? fcBlockMatch[1].match(/<a[^>]*>([\s\S]*?)<\/a>/i) : null;
        const grandCompanyMatch = html.match(/class="character-block__name">([^<]+)<\/p>/);

        let server = '';
        let dc = '';
        if (worldMatch) {
          const cleanWorld = worldMatch[1].replace(/<[^>]+>/g, '').replace(/[\[\]]/g, ' ').trim();
          const parts = cleanWorld.split(/\s+/);
          server = parts[0] || '';
          dc = parts[1] || '';
        }

        const avatar = avatarMatch ? avatarMatch[1] : '';
        const portrait = portraitMatch ? portraitMatch[1] : (avatar ? avatar.replace(/fc0\.jpg/, 'fl0.jpg') : '');

        // Scrape all 12 equipped gear slots from Lodestone's lazy-load tooltip endpoints
        const slotIndexMap: Record<number, string> = {
          0: 'main_hand',
          1: 'off_hand',
          2: 'head',
          3: 'body',
          4: 'hands',
          6: 'legs',
          7: 'feet',
          8: 'ears',
          9: 'neck',
          10: 'wrists',
          11: 'right_ring',
          12: 'left_ring',
          13: 'soul_crystal',
        };

        const lazyUrls = [...new Set([...html.matchAll(/data-lazy_load_url="([^"]+)"/g)].map((m) => m[1]))];
        const equippedList: any[] = [];
        const equippedGearMap: Record<string, any> = {};

        if (lazyUrls.length > 0) {
          await Promise.all(
            lazyUrls.map(async (u) => {
              try {
                const idx = Number(u.split('/').pop());
                const slotKey = slotIndexMap[idx];
                if (!slotKey) return;

                const tRes = await fetch(`https://na.finalfantasyxiv.com${u}`, {
                  headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                    'X-Requested-With': 'XMLHttpRequest',
                  },
                });
                if (!tRes.ok) return;
                const tHtml = await tRes.text();
                const itemNameMatch = tHtml.match(/class="db-tooltip__item__name[^"]*">([\s\S]*?)<\/h2>/);
                const catMatch = tHtml.match(/class="db-tooltip__item__category">([^<]+)<\/p>/);
                const ilvlMatch = tHtml.match(/Item Level (\d+)/);
                const iconMatch = tHtml.match(/src="([^"]+)"[^>]*class="db-tooltip__item__icon__item_image"/);

                if (!itemNameMatch) return;
                const isHQ = itemNameMatch[1].includes('') || itemNameMatch[1].includes('icon');
                const cleanName = itemNameMatch[1]
                  .replace(/<[^>]+>/g, '')
                  .replace(//g, '')
                  .replace(/&#39;/g, "'")
                  .replace(/&amp;/g, '&')
                  .trim();
                const rawIlvl = ilvlMatch ? Number(ilvlMatch[1]) : 1;
                const finalIlvl = slotKey === 'soul_crystal' ? 1 : inferServerGearItemLevel(cleanName, rawIlvl);
                const iconUrl = iconMatch ? iconMatch[1] : '';

                if (slotKey === 'soul_crystal' && cleanName.toLowerCase().startsWith('soul of the ')) {
                  jobName = cleanName.replace(/^Soul of the /i, '').trim();
                } else if (slotKey === 'main_hand' && catMatch && isInvalidJobLabel(jobName)) {
                  const catStr = decodeHtmlEntities(catMatch[1]);
                  const armMatch = catStr.match(/^([A-Za-z\s']+)'s Arm/i);
                  if (armMatch) {
                    jobName = armMatch[1].trim();
                  }
                }

                const gearEntry = {
                  id: `lodestone-${slotKey}-${idx}`,
                  slot: slotKey,
                  slotIndex: idx,
                  slotLabel: slotKey.replace('_', ' ').toUpperCase(),
                  name: cleanName,
                  itemName: cleanName,
                  icon: iconUrl,
                  itemLevel: finalIlvl,
                  equipLevel: slotKey === 'soul_crystal' ? 30 : (levelMatch ? parseInt(levelMatch[1], 10) : 100),
                  isHQ,
                  rarity: isHQ ? 'rare' : 'magic',
                  gameTag: 'FFXIV',
                  location: 'equipped',
                };
                equippedList.push(gearEntry);
                equippedGearMap[slotKey] = gearEntry;
              } catch {}
            })
          );
        }

        if (nameMatch) {
          const fcName = fcAnchorMatch ? decodeHtmlEntities(fcAnchorMatch[1].replace(/<[^>]+>/g, '')) : '';
          const gcName = grandCompanyMatch ? decodeHtmlEntities(grandCompanyMatch[1]) : '';
          const rawScrapedTitle = titleMatch ? decodeHtmlEntities(titleMatch[1]) : '';
          const cleanScrapedTitle =
            rawScrapedTitle &&
            (!fcName || rawScrapedTitle.toLowerCase() !== fcName.toLowerCase()) &&
            (!gcName || rawScrapedTitle.toLowerCase() !== gcName.toLowerCase())
              ? rawScrapedTitle
              : '';
          res.json({
            Character: {
              ID: id,
              Name: decodeHtmlEntities(nameMatch[1]),
              Server: server,
              DC: dc,
              Avatar: avatar,
              Portrait: portrait,
              Title: { Name: cleanScrapedTitle },
              ActiveClassJob: {
                UnlockedState: { Name: jobName || '', ID: 1 },
                Level: levelMatch ? parseInt(levelMatch[1], 10) : 0,
              },
              FreeCompanyName: fcName,
              GrandCompanyName: gcName,
              EquippedGear: equippedGearMap,
              RawEquipped: equippedList,
            },
          });
          return;
        }
      }
    } catch (err: any) {
      console.warn(`Lodestone scraper failed for ID ${id}, trying XIVAPI:`, err.message);
    }

    // 2. XIVAPI Character Detail
    try {
      const xivRes = await fetch(`https://xivapi.com/character/${id}?data=CJ`);
      if (xivRes.ok) {
        const xivData = await xivRes.json();
        if (xivData && xivData.Character) {
          const c = xivData.Character;
          const avatar = c.Avatar || '';
          const portrait = c.Portrait || (avatar ? avatar.replace(/fc0\.jpg/, 'fl0.jpg') : '');
          res.json({
            Character: {
              ID: String(c.ID || id),
              Name: c.Name || '',
              Server: c.Server || '',
              DC: c.DC || '',
              Avatar: avatar,
              Portrait: portrait,
              Title: { Name: c.Title?.Name || '' },
              ActiveClassJob: {
                UnlockedState: { Name: c.ActiveClassJob?.UnlockedState?.Name || '', ID: c.ActiveClassJob?.UnlockedState?.ID || 0 },
                Level: c.ActiveClassJob?.Level || 0,
              },
              FreeCompanyName: c.FreeCompanyName || '',
              GrandCompanyName: c.GrandCompanyName || '',
            },
          });
          return;
        }
      }
    } catch (e: any) {
      console.warn(`XIVAPI detail failed for ID ${id}:`, e.message);
    }

    // 3. Return 404 instead of fabricating a mock character profile
    res.status(404).json({ error: 'Character profile could not be loaded from Lodestone.' });
  });

  async function fetchUniversalisMarketData(rawItemId: number, worldName: string) {
    const itemId = rawItemId > 1000000 ? rawItemId % 1000000 : rawItemId;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const url = `https://universalis.app/api/v2/${encodeURIComponent(worldName)}/${itemId}?listings=50&entries=200&entriesWithin=1296000`;

    try {
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);

      if (response.ok) {
        const data = await response.json();
        return {
          ok: true,
          status: 200,
          data,
        };
      }

      if (response.status === 404) {
        return {
          ok: true,
          status: 404,
          data: {
            itemId,
            worldName,
            isTradable: false,
            unavailableReason: 'not_on_market',
            minPrice: 0,
            currentAveragePrice: 0,
            unitsForSale: 0,
            listings: [],
            recentHistory: [],
          },
        };
      }

      return {
        ok: false,
        status: response.status,
        data: {
          error: `Universalis Market Board API returned HTTP ${response.status}`,
          itemId,
          worldName,
          listings: [],
        },
      };
    } catch {
      clearTimeout(timeout);
      return {
        ok: false,
        status: 502,
        data: {
          error: 'Live Universalis Market Board API is currently unreachable.',
          itemId,
          worldName,
          listings: [],
        },
      };
    }
  }

  // Glamour Catalog (Cabinet Armoire IDs + MirageStoreSetItem Outfit sets)
  const GLAMOUR_CATALOG_CACHE_FILE = path.join(CACHE_DIR, 'glamour_catalog_cache.json');
  const GLAMOUR_CATALOG_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  let glamourCatalogCache: {
    updatedAt: number;
    cabinetItemIds: number[];
    outfits: Array<{
      outfitId: number;
      outfitName: string;
      classJobCategory?: string;
      dyeCount?: number;
      pieceIds: number[];
    }>;
  } | null = null;
  let glamourCatalogPromise: Promise<typeof glamourCatalogCache> | null = null;

  try {
    if (fs.existsSync(GLAMOUR_CATALOG_CACHE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(GLAMOUR_CATALOG_CACHE_FILE, 'utf-8'));
      if (parsed && Array.isArray(parsed.cabinetItemIds) && Array.isArray(parsed.outfits)) {
        glamourCatalogCache = parsed;
      }
    }
  } catch {}

  async function fetchXivapiSheetAll(sheet: string, fields: string): Promise<any[]> {
    const rows: any[] = [];
    let after: number | undefined = undefined;
    const browserHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      Accept: 'application/json',
    };
    while (true) {
      const url = `https://v2.xivapi.com/api/sheet/${sheet}?fields=${fields}&limit=500${after !== undefined ? `&after=${after}` : ''}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(url, { headers: browserHeaders, signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) break;
      const json = await res.json();
      const batch = Array.isArray(json?.rows) ? json.rows : [];
      if (batch.length === 0) break;
      rows.push(...batch);
      if (batch.length < 500) break;
      after = batch[batch.length - 1].row_id;
    }
    return rows;
  }

  async function getOrLoadGlamourCatalog() {
    if (
      glamourCatalogCache &&
      Date.now() - glamourCatalogCache.updatedAt < GLAMOUR_CATALOG_TTL_MS &&
      glamourCatalogCache.cabinetItemIds.length > 0 &&
      glamourCatalogCache.outfits.length > 0
    ) {
      return glamourCatalogCache;
    }
    if (glamourCatalogPromise) return glamourCatalogPromise;

    glamourCatalogPromise = (async () => {
      try {
        const [cabinetRows, outfitRows] = await Promise.all([
          fetchXivapiSheetAll('Cabinet', 'Item.value'),
          fetchXivapiSheetAll(
            'MirageStoreSetItem',
            'Head.value,Body.value,Hands.value,Legs.value,Feet.value,MainHand.value,OffHand.value,Earrings.value,Necklace.value,Bracelets.value,Ring.value'
          ),
        ]);

        const cabinetItemIds = Array.from(
          new Set(
            cabinetRows
              .map((r: any) => Number(r?.fields?.Item?.value))
              .filter((id: number) => !isNaN(id) && id > 0)
          )
        );

        const rawOutfits = outfitRows
          .map((r: any) => {
            const outfitId = Number(r?.row_id);
            const f = r?.fields || {};
            const pieceIds = [
              f.MainHand?.value,
              f.OffHand?.value,
              f.Head?.value,
              f.Body?.value,
              f.Hands?.value,
              f.Legs?.value,
              f.Feet?.value,
              f.Earrings?.value,
              f.Necklace?.value,
              f.Bracelets?.value,
              f.Ring?.value,
            ]
              .map((v: any) => Number(v))
              .filter((v: number) => !isNaN(v) && v > 0);
            const repPieceId = Number(f.Body?.value || f.Head?.value || pieceIds[0] || 0);
            return { outfitId, pieceIds: Array.from(new Set(pieceIds)), repPieceId };
          })
          .filter((o) => o.outfitId > 0 && o.pieceIds.length > 0);

        // Fetch Outfit item names + ClassJobCategory, and representative piece DyeCount
        const itemIdsToLookup = Array.from(
          new Set([
            ...rawOutfits.map((o) => o.outfitId),
            ...rawOutfits.map((o) => o.repPieceId).filter((id) => id > 0),
          ])
        );
        const itemLookup: Record<number, { name?: string; classJobCategory?: string; dyeCount?: number }> = {};
        const CHUNK = 100;
        const chunks: number[][] = [];
        for (let i = 0; i < itemIdsToLookup.length; i += CHUNK) {
          chunks.push(itemIdsToLookup.slice(i, i + CHUNK));
        }

        const browserHeaders = {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          Accept: 'application/json',
        };
        for (let i = 0; i < chunks.length; i += 4) {
          await Promise.all(
            chunks.slice(i, i + 4).map(async (chunk) => {
              try {
                const controller = new AbortController();
                const timeout = setTimeout(() => controller.abort(), 8000);
                const r = await fetch(
                  `https://v2.xivapi.com/api/sheet/Item?rows=${chunk.join(',')}&fields=Name,ClassJobCategory.Name,DyeCount`,
                  { headers: browserHeaders, signal: controller.signal }
                );
                clearTimeout(timeout);
                if (r.ok) {
                  const j = await r.json();
                  for (const row of j?.rows || []) {
                    const id = Number(row?.row_id);
                    if (id > 0) {
                      itemLookup[id] = {
                        name: row.fields?.Name || undefined,
                        classJobCategory: row.fields?.ClassJobCategory?.fields?.Name || undefined,
                        dyeCount: typeof row.fields?.DyeCount === 'number' ? row.fields.DyeCount : undefined,
                      };
                    }
                  }
                }
              } catch {}
            })
          );
        }

        const outfits = rawOutfits
          .map((o) => {
            const outfitMeta = itemLookup[o.outfitId];
            const repMeta = itemLookup[o.repPieceId];
            return {
              outfitId: o.outfitId,
              outfitName: outfitMeta?.name || `Outfit #${o.outfitId}`,
              classJobCategory: outfitMeta?.classJobCategory || repMeta?.classJobCategory,
              dyeCount:
                typeof repMeta?.dyeCount === 'number'
                  ? repMeta.dyeCount
                  : outfitMeta?.dyeCount,
              pieceIds: o.pieceIds,
            };
          })
          .filter((o) => o.outfitName && !o.outfitName.startsWith('Outfit #'));

        const fresh = {
          updatedAt: Date.now(),
          cabinetItemIds,
          outfits,
        };
        glamourCatalogCache = fresh;
        try {
          fs.writeFileSync(GLAMOUR_CATALOG_CACHE_FILE, JSON.stringify(fresh), 'utf-8');
        } catch {}
        return fresh;
      } catch (err) {
        console.warn('[Glamour Catalog] Failed to load catalog:', err);
        return glamourCatalogCache;
      } finally {
        glamourCatalogPromise = null;
      }
    })();

    return glamourCatalogPromise;
  }

  app.get('/api/glamour/catalog', async (_req, res) => {
    const catalog = await getOrLoadGlamourCatalog();
    if (!catalog) {
      res.status(502).json({ success: false, cabinetItemIds: [], outfits: [] });
      return;
    }
    res.json({
      success: true,
      cabinetItemIds: catalog.cabinetItemIds,
      outfits: catalog.outfits,
    });
  });

  app.post('/api/glamour/enrich-items', async (req, res) => {
    const rawIds = req.body?.ids;
    if (!Array.isArray(rawIds)) {
      res.status(400).json({ error: 'ids array required' });
      return;
    }

    const uniqueIds = Array.from(
      new Set(
        rawIds
          .map((x) => {
            const n = Number(x);
            return n > 1000000 ? n % 1000000 : n;
          })
          .filter((x) => !isNaN(x) && x > 0 && x < 500000)
      )
    );

    const result: Record<
      number,
      { classJobCategory?: string; dyeCount?: number; uiCategory?: string; equipLevel?: number; itemLevel?: number }
    > = {};
    const missingIds: number[] = [];

    for (const id of uniqueIds) {
      const cached = itemMetadataCache[id];
      const isSuspectLowIlvlWithHighEquip =
        (cached?.equipLevel || 0) > 1 && (!cached?.itemLevel || cached.itemLevel <= 1);
      const hasValidLevelItem =
        !isSuspectLowIlvlWithHighEquip &&
        typeof cached?.itemLevel === 'number' &&
        (cached.itemLevel > 1 ||
          cached.uiCategory === 'Outfits' ||
          Boolean(cached.verifiedLevelItem));
      if (cached && cached.classJobCategory && typeof cached.dyeCount === 'number' && hasValidLevelItem) {
        result[id] = {
          classJobCategory: cached.classJobCategory,
          dyeCount: cached.dyeCount,
          uiCategory: cached.uiCategory,
          equipLevel: cached.equipLevel,
          itemLevel: cached.itemLevel,
        };
      } else {
        missingIds.push(id);
      }
    }

    if (missingIds.length > 0) {
      const browserHeaders = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Accept: 'application/json',
      };
      const chunks: number[][] = [];
      for (let i = 0; i < missingIds.length; i += 50) {
        chunks.push(missingIds.slice(i, i + 50));
      }

      let updated = false;
      for (let i = 0; i < chunks.length; i += 4) {
        await Promise.all(
          chunks.slice(i, i + 4).map(async (chunk) => {
            try {
              const controller = new AbortController();
              const timeout = setTimeout(() => controller.abort(), 8000);
              const r = await fetch(
                `https://v2.xivapi.com/api/sheet/Item?rows=${chunk.join(',')}&fields=Name,Icon,LevelItem.value,DyeCount,ClassJobCategory.Name,ItemUICategory.Name,LevelEquip,EquipSlotCategory,Rarity,IsUntradable`,
                { headers: browserHeaders, signal: controller.signal }
              );
              clearTimeout(timeout);
              if (!r.ok) return;
              const j = await r.json();
              for (const row of j?.rows || []) {
                const rowId = Number(row?.row_id);
                const f = row?.fields;
                if (rowId > 0 && f && f.Name) {
                  const classJobCategory = f.ClassJobCategory?.fields?.Name || undefined;
                  const dyeCount = typeof f.DyeCount === 'number' ? f.DyeCount : undefined;
                  const uiCategory = f.ItemUICategory?.fields?.Name || undefined;
                  const equipSlotId =
                    typeof f.EquipSlotCategory?.row_id === 'number'
                      ? f.EquipSlotCategory.row_id
                      : typeof f.EquipSlotCategory?.value === 'number'
                      ? f.EquipSlotCategory.value
                      : 0;
                  const equipLevel = equipSlotId > 0 && typeof f.LevelEquip === 'number' ? f.LevelEquip : undefined;
                  const rawIlvl =
                    typeof f.LevelItem?.value === 'number'
                      ? f.LevelItem.value
                      : typeof f.LevelItem === 'number'
                      ? f.LevelItem
                      : 1;
                  const resolvedIlvl = inferServerGearItemLevel(f.Name, rawIlvl);
                  const iconPath = f.Icon?.path_hr1 || f.Icon?.path || '';
                  const iconUrl = iconPath
                    ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(iconPath)}&format=png`
                    : '';
                  const normalizedCat = normalizeServerCategory(
                    uiCategory,
                    f.Name,
                    resolvedIlvl,
                    equipLevel || 0
                  );
                  const isGearForIlvl = isActualEquippableGear(
                    f.Name,
                    normalizedCat,
                    equipLevel || 0
                  );
                  const effectiveItemLevel = isGearForIlvl ? resolvedIlvl : (equipSlotId > 0 ? resolvedIlvl : 0);

                  result[rowId] = {
                    classJobCategory,
                    dyeCount,
                    uiCategory,
                    equipLevel,
                    itemLevel: effectiveItemLevel > 0 ? effectiveItemLevel : undefined,
                  };
                  if (itemMetadataCache[rowId]) {
                    itemMetadataCache[rowId] = {
                      ...itemMetadataCache[rowId],
                      icon: itemMetadataCache[rowId].icon || iconUrl || undefined,
                      classJobCategory: classJobCategory || itemMetadataCache[rowId].classJobCategory,
                      dyeCount: dyeCount !== undefined ? dyeCount : itemMetadataCache[rowId].dyeCount,
                      uiCategory: uiCategory || itemMetadataCache[rowId].uiCategory,
                      equipLevel: equipLevel !== undefined ? equipLevel : itemMetadataCache[rowId].equipLevel,
                      itemLevel:
                        effectiveItemLevel > 0
                          ? effectiveItemLevel
                          : itemMetadataCache[rowId].itemLevel,
                      verifiedLevelItem: true,
                    };
                  } else {
                    itemMetadataCache[rowId] = {
                      id: rowId,
                      name: f.Name,
                      icon: iconUrl || undefined,
                      category: normalizedCat,
                      classJobCategory,
                      dyeCount,
                      uiCategory,
                      equipLevel: equipLevel || 0,
                      itemLevel: effectiveItemLevel,
                      rarity: f.Rarity === 7 ? 'relic' : f.Rarity >= 3 ? 'rare' : 'common',
                      isUntradable: Boolean(f.IsUntradable),
                      verifiedLevelItem: true,
                    };
                  }
                  updated = true;
                }
              }
            } catch {}
          })
        );
      }
      if (updated) {
        saveItemMetadataCache();
      }
    }

    res.json({ success: true, count: Object.keys(result).length, items: result });
  });

  // =========================================================================
  // Duty & Drop Compendium (Dynamic XIVAPI v2 + GarlandTools Catalog & Loot)
  // =========================================================================
  const COMPENDIUM_CATALOG_CACHE_FILE = path.join(CACHE_DIR, 'compendium_catalog_cache.json');
  const COMPENDIUM_LOOT_CACHE_FILE = path.join(CACHE_DIR, 'compendium_loot_cache.json');
  const COMPENDIUM_CATALOG_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  const COMPENDIUM_CATALOG_VERSION = 6;
  const COMPENDIUM_LOOT_VERSION = 6;

  let compendiumCatalogCache: { version?: number; updatedAt: number; duties: any[] } | null = null;
  let compendiumCatalogPromise: Promise<{ version?: number; updatedAt: number; duties: any[] } | null> | null = null;
  let compendiumLootCache: Record<string, any> = {};
  let saveCompendiumLootTimeout: ReturnType<typeof setTimeout> | null = null;

  try {
    if (fs.existsSync(COMPENDIUM_CATALOG_CACHE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(COMPENDIUM_CATALOG_CACHE_FILE, 'utf-8'));
      if (
        parsed &&
        parsed.version === COMPENDIUM_CATALOG_VERSION &&
        Array.isArray(parsed.duties) &&
        parsed.duties.length > 0
      ) {
        compendiumCatalogCache = parsed;
      }
    }
    if (fs.existsSync(COMPENDIUM_LOOT_CACHE_FILE)) {
      const parsedLoot = JSON.parse(fs.readFileSync(COMPENDIUM_LOOT_CACHE_FILE, 'utf-8'));
      if (parsedLoot && typeof parsedLoot === 'object') {
        const validLoot: Record<string, any> = {};
        for (const [k, v] of Object.entries(parsedLoot)) {
          if (v && typeof v === 'object' && (v as any).version === COMPENDIUM_LOOT_VERSION) {
            validLoot[k] = v;
          }
        }
        compendiumLootCache = validLoot;
      }
    }
  } catch {}

  function scheduleSaveCompendiumLootCache() {
    if (saveCompendiumLootTimeout) clearTimeout(saveCompendiumLootTimeout);
    saveCompendiumLootTimeout = setTimeout(() => {
      try {
        fs.writeFileSync(COMPENDIUM_LOOT_CACHE_FILE, JSON.stringify(compendiumLootCache), 'utf-8');
      } catch {}
    }, 600);
  }

  function mapExVersionToExpansion(exId: number): string {
    switch (exId) {
      case 0:
        return 'A Realm Reborn';
      case 1:
        return 'Heavensward';
      case 2:
        return 'Stormblood';
      case 3:
        return 'Shadowbringers';
      case 4:
        return 'Endwalker';
      case 5:
        return 'Dawntrail';
      default:
        return 'A Realm Reborn';
    }
  }

  function defaultPatchForExpansion(exId: number, lvl: number, ilvl: number): string {
    if (exId === 0) return lvl < 50 ? '2.0' : ilvl >= 90 ? '2.4' : ilvl >= 70 ? '2.2' : '2.0';
    if (exId === 1) return lvl < 60 ? '3.0' : ilvl >= 230 ? '3.4' : ilvl >= 190 ? '3.2' : '3.0';
    if (exId === 2) return lvl < 70 ? '4.0' : ilvl >= 360 ? '4.4' : ilvl >= 320 ? '4.2' : '4.0';
    if (exId === 3) return lvl < 80 ? '5.0' : ilvl >= 500 ? '5.4' : ilvl >= 460 ? '5.2' : '5.0';
    if (exId === 4) return lvl < 90 ? '6.0' : ilvl >= 640 ? '6.4' : ilvl >= 590 ? '6.2' : '6.0';
    if (exId === 5) return lvl < 100 ? '7.0' : ilvl >= 740 ? '7.4' : ilvl >= 715 ? '7.2' : '7.0';
    return '2.0';
  }

  function formatDutyDisplayName(rawName: string): string {
    const trimmed = String(rawName || '').trim();
    if (!trimmed) return '';
    return trimmed.startsWith('the ') ? `The ${trimmed.slice(4)}` : trimmed;
  }

  function mapXivapiItemToCompendiumSlot(
    uiCatId: number,
    equipSlotId: number
  ):
    | 'Weapon'
    | 'Head'
    | 'Body'
    | 'Hands'
    | 'Legs'
    | 'Feet'
    | 'Earrings'
    | 'Necklace'
    | 'Bracelets'
    | 'Ring'
    | null {
    if (uiCatId === 34 || equipSlotId === 3) return 'Head';
    if (uiCatId === 35 || equipSlotId === 4 || equipSlotId === 15 || equipSlotId === 16) return 'Body';
    if (uiCatId === 37 || equipSlotId === 5) return 'Hands';
    if (uiCatId === 36 || equipSlotId === 7 || equipSlotId === 18) return 'Legs';
    if (uiCatId === 38 || equipSlotId === 8) return 'Feet';
    if (uiCatId === 41 || equipSlotId === 9) return 'Earrings';
    if (uiCatId === 40 || equipSlotId === 10) return 'Necklace';
    if (uiCatId === 42 || equipSlotId === 11) return 'Bracelets';
    if (uiCatId === 43 || equipSlotId === 12) return 'Ring';
    // Combat weapons & shields (exclude crafter/gatherer tools 12..33 and Fisher gig 99)
    const isCombatWeaponCat =
      (uiCatId >= 1 && uiCatId <= 11) ||
      uiCatId === 84 ||
      (uiCatId >= 87 && uiCatId <= 89) ||
      (uiCatId >= 96 && uiCatId <= 98) ||
      (uiCatId >= 105 && uiCatId <= 111);
    if (isCombatWeaponCat || equipSlotId === 1 || equipSlotId === 2 || equipSlotId === 13) {
      return isCombatWeaponCat ? 'Weapon' : null;
    }
    return null;
  }

  function inferCompendiumGearRole(
    itemName: string,
    uiCatId: number,
    jobCatName: string
  ): 'Fending' | 'Maiming' | 'Striking' | 'Scouting' | 'Aiming' | 'Casting' | 'Healing' {
    const n = (itemName || '').toLowerCase();
    if (n.includes('of fending')) return 'Fending';
    if (n.includes('of maiming')) return 'Maiming';
    if (n.includes('of striking')) return 'Striking';
    if (n.includes('of scouting')) return 'Scouting';
    if (n.includes('of aiming')) return 'Aiming';
    if (n.includes('of casting')) return 'Casting';
    if (n.includes('of healing')) return 'Healing';
    if (n.includes('of slaying')) return 'Striking';

    // Exact XIVAPI ItemUICategory -> Role mapping
    if (uiCatId === 2 || uiCatId === 3 || uiCatId === 11 || uiCatId === 87 || uiCatId === 106) return 'Fending';
    if (uiCatId === 5 || uiCatId === 108) return 'Maiming';
    if (uiCatId === 1 || uiCatId === 96) return 'Striking';
    if (uiCatId === 84 || uiCatId === 110) return 'Scouting';
    if (uiCatId === 4 || uiCatId === 88 || uiCatId === 107) return 'Aiming';
    if (uiCatId === 6 || uiCatId === 7 || uiCatId === 10 || uiCatId === 97 || uiCatId === 105 || uiCatId === 111) {
      return 'Casting';
    }
    if (uiCatId === 8 || uiCatId === 9 || uiCatId === 89 || uiCatId === 98 || uiCatId === 109) {
      return 'Healing';
    }

    const j = (jobCatName || '').toUpperCase();
    if (/\b(PLD|GLA|WAR|MRD|DRK|GNB)\b/.test(j) && !/\b(CNJ|WHM|THM|BLM)\b/.test(j)) return 'Fending';
    if (/\b(DRG|LNC|RPR)\b/.test(j) && !/\b(ARC|BRD|PGL|MNK)\b/.test(j)) return 'Maiming';
    if (/\b(MNK|PGL|SAM)\b/.test(j) && !/\b(LNC|DRG|ARC|BRD)\b/.test(j)) return 'Striking';
    if (/\b(NIN|ROG|VPR)\b/.test(j) && !/\b(ARC|BRD|MNK|PGL)\b/.test(j)) return 'Scouting';
    if (/\b(BRD|ARC|MCH|DNC)\b/.test(j) && !/\b(MNK|PGL|LNC|DRG)\b/.test(j)) return 'Aiming';
    if (/\b(WHM|CNJ|SCH|AST|SGE)\b/.test(j) && !/\b(BLM|THM|RDM|PCT)\b/.test(j)) return 'Healing';
    if (/\b(BLM|THM|SMN|ACN|RDM|PCT|BLU)\b/.test(j)) return 'Casting';
    if (j.includes('MAGIC')) {
      return /\b(healer|cleric|acolyte|cure|mender|conjurer)\b/i.test(n) ? 'Healing' : 'Casting';
    }
    if (/\b(bow|ranger|hunter|sharpshooter|archer)\b/i.test(n)) return 'Aiming';
    return 'Striking';
  }

  function classifyCollectibleCategory(
    name: string,
    uiCatId: number,
    actionId: number
  ): 'Mounts' | 'Minions' | 'Orchestrion Rolls' | 'Triple Triad Cards' | 'Fashion Accessories' | null {
    if (actionId === 1322) return 'Mounts';
    if (actionId === 20086) return 'Fashion Accessories';
    if (uiCatId === 81 || actionId === 853) return 'Minions';
    if (uiCatId === 86) return 'Triple Triad Cards';
    if (uiCatId === 94) return 'Orchestrion Rolls';
    const lower = (name || '').toLowerCase();
    if (
      uiCatId === 63 &&
      (/\b(whistle|horn|identification key|flute|trumpet)\b/.test(lower) ||
        lower.startsWith('wings of '))
    ) {
      return 'Mounts';
    }
    return null;
  }

  async function loadDynamicCompendiumCatalog(forceRefresh = false) {
    if (
      !forceRefresh &&
      compendiumCatalogCache &&
      Date.now() - compendiumCatalogCache.updatedAt < COMPENDIUM_CATALOG_TTL_MS &&
      compendiumCatalogCache.duties.length > 0
    ) {
      return compendiumCatalogCache;
    }
    if (!forceRefresh && compendiumCatalogPromise) return compendiumCatalogPromise;

    compendiumCatalogPromise = (async () => {
      const browserHeaders = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Accept: 'application/json',
      };

      try {
        const [cfcRows, gtBrowseData] = await Promise.all([
          fetchXivapiSheetAll(
            'ContentFinderCondition',
            'Name,ContentType.row_id,ContentMemberType.row_id,ClassJobLevelRequired,ItemLevelRequired,ItemLevelSync,TerritoryType.ExVersion.row_id,SortKey,Content.row_id'
          ),
          (async () => {
            try {
              const controller = new AbortController();
              const t = setTimeout(() => controller.abort(), 7000);
              const r = await fetch('https://www.garlandtools.org/db/doc/browse/en/2/instance.json', {
                headers: browserHeaders,
                signal: controller.signal,
              });
              clearTimeout(t);
              if (!r.ok) return null;
              return await r.json();
            } catch {
              return null;
            }
          })(),
        ]);

        const gtByContentId = new Map<number, any>();
        if (Array.isArray(gtBrowseData?.browse)) {
          for (const entry of gtBrowseData.browse) {
            const cid = Number(entry?.i);
            if (cid > 0) gtByContentId.set(cid, entry);
          }
        }

        const duties: any[] = [];
        for (const row of cfcRows) {
          const f = row?.fields;
          if (!f || !f.Name) continue;
          const ctId = Number(f.ContentType?.row_id || 0);
          if (ctId !== 2 && ctId !== 4 && ctId !== 5) continue;
          // Exclude 8-player Normal & Savage raids (tracked in Raid Gear & Tokens); keep only 24-player Alliance Raids (ContentMemberType === 4)
          const memberTypeId = Number(f.ContentMemberType?.row_id || 0);
          if (ctId === 5 && memberTypeId !== 4) continue;

          const sortKey = Number(f.SortKey || 0);
          if (sortKey <= 0 || sortKey >= 9000) continue;

          const exId = Number(f.TerritoryType?.fields?.ExVersion?.row_id ?? -1);
          if (exId < 0 || exId > 5) continue;

          const contentId = Number(f.Content?.row_id || 0);
          const gtEntry = contentId > 0 ? gtByContentId.get(contentId) : undefined;
          const level = Number(f.ClassJobLevelRequired || gtEntry?.min_lvl || 1);
          const ilvlReq = Number(f.ItemLevelRequired || gtEntry?.min_ilvl || 0);
          const ilvlSync = Number(f.ItemLevelSync || 0);
          const itemLevel = ilvlReq > 0 ? ilvlReq : ilvlSync > 0 ? ilvlSync : undefined;

          const dutyType = ctId === 2 ? 'dungeons' : ctId === 4 ? 'trials' : 'raids';
          const expansion = mapExVersionToExpansion(exId);
          const dutyId = `cfc-${row.row_id}`;
          const cachedLootRaw = contentId > 0 ? compendiumLootCache[String(contentId)] : undefined;
          const cachedLoot =
            cachedLootRaw && cachedLootRaw.version === COMPENDIUM_LOOT_VERSION
              ? cachedLootRaw
              : undefined;

          duties.push({
            id: dutyId,
            contentId: contentId > 0 ? contentId : undefined,
            name: formatDutyDisplayName(f.Name),
            expansion,
            dutyType,
            level,
            patch: cachedLoot?.patch || defaultPatchForExpansion(exId, level, itemLevel || 0),
            itemLevel,
            sortKey,
            summaryKeys: Array.isArray(cachedLoot?.summaryKeys) ? cachedLoot.summaryKeys : [],
          });
        }

        duties.sort((a, b) => {
          if (a.level !== b.level) return a.level - b.level;
          const pa = parseFloat(a.patch) || 0;
          const pb = parseFloat(b.patch) || 0;
          if (pa !== pb) return pa - pb;
          const ia = a.itemLevel || 0;
          const ib = b.itemLevel || 0;
          if (ia !== ib) return ia - ib;
          return (a.sortKey || 0) - (b.sortKey || 0);
        });

        const payload = { version: COMPENDIUM_CATALOG_VERSION, updatedAt: Date.now(), duties };
        compendiumCatalogCache = payload;
        try {
          fs.writeFileSync(COMPENDIUM_CATALOG_CACHE_FILE, JSON.stringify(payload), 'utf-8');
        } catch {}
        return payload;
      } catch (err) {
        console.warn('[Compendium] Failed to fetch XIVAPI catalog:', err);
        return compendiumCatalogCache;
      } finally {
        compendiumCatalogPromise = null;
      }
    })();

    return compendiumCatalogPromise;
  }

  function deriveGearSetLabel(itemName: string, role: string, dutyName?: string): string {
    const cleanName = String(itemName || '').trim();
    if (!cleanName) {
      return dutyName ? `${dutyName} ${role} Set` : `${role} Gear Set`;
    }
    // Special Trial/Dungeon naming conventions
    if (/\bof Naught$/i.test(cleanName)) {
      return `Unmaking ${role} Set`;
    }
    if (/\bof the Forgiven$/i.test(cleanName)) {
      return `Forgiven ${role} Set`;
    }
    if (/^(Book of the Doomed|Word of the Rail)$/i.test(cleanName)) {
      return `Runaway ${role} Set`;
    }
    if (/^(Book of Chivalry|Word of the Knighthood)$/i.test(cleanName)) {
      return `Queensknight ${role} Set`;
    }
    if (/coffer\b/i.test(cleanName)) {
      const base = cleanName
        .replace(/\s*\((Fending|Maiming|Striking|Scouting|Aiming|Casting|Healing)\)\s*$/i, '')
        .replace(/\s*\(IL\s*\d+\)\s*$/i, '')
        .replace(
          /\s*(Weapon|Armor|Gear|Body|Chest|Head|Hands|Legs|Feet|Accessory|Earring|Necklace|Bracelet|Ring)\s*Coffer$/i,
          ''
        )
        .trim();
      return base ? `${base} ${role} Coffer` : `${role} Coffer`;
    }

    let stem = cleanName
      .replace(/\s+of\s+(Fending|Maiming|Striking|Scouting|Aiming|Casting|Healing|Slaying)$/i, '')
      .trim();

    // Handle "<Slot> of [the] <Set>" items (e.g., "Crown of Light", "Axe of the Crimson Lotus", "Helm of the Divine War")
    const slotOfMatch = stem.match(
      /^(?:Helm|Crown|Hat|Cap|Hood|Mask|Visor|Beret|Circlet|Coronet|Headgear|Tricorne|Eyepatch|Barbut|Sallet|Armet|Armor|Armour|Coat|Cuirass|Breastplate|Mail|Hauberk|Tunic|Surcoat|Vest|Jacket|Robe|Gown|Gauntlets|Gloves|Armguards|Vambraces|Sleeves|Breeches|Trousers|Braies|Brais|Chausses|Loincloth|Greaves|Sabatons|Boots|Shoes|Sandals|Earrings|Earring|Necklace|Choker|Bracelet|Bracelets|Bangle|Armillae|Ring|Axe|Labrys|Blade|Greatsword|Sword|Shield|Buckler|Fists|Claws|Spear|Lance|Halberd|Partisan|Partizan|War Scythe|Scythe|Naigama|Bow|Longbow|Greatbow|Gun|Musketoon|Staff|Rod|Wand|Cane|Grimoire|Codex|Index|Daggers|Cleavers|Knives|Katana|Gunblade|Rapier|Brush|Glaives|Chakrams|Quoits|Van|Gaze|Beak|Wile|Will|Pain|Abandon|Lift|Tail|Blood|Honor|Spine|Plumes|Embrace|Star Globe|Planisphere|Astrometer|Torquetum|Nouliths|Pendulums)\s+of\s+(?:the\s+)?(.+)$/i
    );
    if (slotOfMatch && slotOfMatch[1] && slotOfMatch[1].trim().length >= 2) {
      return `${slotOfMatch[1].trim()} ${role} Set`;
    }

    const trailingSlotWords = new Set([
      // Head
      'helm', 'hat', 'cap', 'hood', 'mask', 'visor', 'beret', 'circlet', 'coronet', 'headgear',
      'hairpin', 'crown', 'eyepatch', 'monocle', 'spectacles', 'barbut', 'sallet', 'kabuto', 'serpus',
      'armet', 'burgonet', 'celata', 'elmo', 'calot', 'bonnet', 'chapeau', 'coif', 'cowl', 'goggles',
      'scope', 'eyeglasses', 'blinder', 'halfmask', 'headband', 'hachigane', 'hachimaki', 'mengu',
      'tiara', 'tricorne', 'turban', 'ushanka', 'wimple', 'bandana', 'klobuk', 'petasos', 'sandogasa',
      'plunder',
      // Body
      'coat', 'armor', 'armour', 'cuirass', 'mail', 'jacket', 'tunic', 'chiton', 'robe', 'gown',
      'shirt', 'top', 'surcoat', 'doublet', 'haori', 'tabard', 'cyclas', 'vest', 'poncho',
      'chestpiece', 'chestwrap', 'brigandine', 'hauberk', 'haubergeon', 'jerkin', 'bliaud', 'acton',
      'dalmatica', 'hara-ate', 'togi', 'dogi', 'joi', 'corselet', 'gambison', 'greatcoat',
      'vestments', 'breastplate', 'alb', 'bolero', 'casaque', 'chasuble', 'cloak', 'cape', 'dolman',
      'fur', 'gilet', 'harness', 'halfrobe', 'justaucorps', 'koromo', 'longcoat', 'lorica', 'mantle',
      'pelt', 'shroud', 'toga',
      // Hands
      'gloves', 'gauntlets', 'vambraces', 'armguards', 'mitts', 'halfgloves', 'grips', 'wristguards',
      'bracelets', 'bracelet', 'wristlet', 'wristlets', 'bracers', 'kote', 'sleeves', 'armlets',
      'armwraps', 'clawtips', 'fingerwraps', 'ringbands', 'tekko', 'yugake', 'wristwraps',
      'wristband', 'wristbands', 'wristdress', 'wristgloves', 'gantai',
      // Legs
      'trousers', 'hose', 'brais', 'chausses', 'breeches', 'pantaloons', 'sarouel', 'kecks', 'slops',
      'skirt', 'culottes', 'tassets', 'kilt', 'hakama', 'subligar', 'loincloth', 'bottoms', 'chaps',
      'cuisses', 'flanchard', 'gaskin', 'gaskins', 'haidate', 'halfslops', 'kohakama', 'longkilt',
      'smalls', 'tights', 'tsutsu-hakama',
      // Feet
      'boots', 'greaves', 'sollerets', 'shoes', 'sandals', 'sabatons', 'moccasins', 'leggings',
      'thigboots', 'thighboots', 'highboots', 'jackboots', 'crakows', 'caligae', 'babouches',
      'duckbills', 'espadrilles', 'gaiters', 'kyahan', 'pattens', 'pigaches', 'poleyns', 'poulaines',
      'pumps', 'sune-ate', 'zori',
      // Accessories
      'earring', 'earrings', 'choker', 'necklace', 'gorget', 'ribbon', 'ribbons', 'collar', 'ring',
      'amulet', 'band', 'bangle', 'bangles', 'chaplets', 'cuffs', 'neckband', 'scarf', 'armillae',
      // Weapons & Offhand
      'sword', 'falchion', 'shamshir', 'longsword', 'broadsword', 'scimitar', 'blade', 'shield',
      'scutum', 'buckler', 'targe', 'axe', 'battleaxe', 'labrys', 'bardiche', 'greatsword',
      'claymore', 'guillotine', 'bill', 'gunblade', 'bayonet', 'manatrigger', 'faussar', 'spear',
      'lance', 'halberd', 'partisan', 'partizan', 'trident', 'fork', 'scythe', 'sickle', 'zaghnal', 'naigama', 'fists',
      'claws', 'knuckles', 'baghnakhs', 'tonfa', 'patas', 'sainti', 'katana', 'tachi', 'odachi',
      'daggers', 'knives', 'kunai', 'cleavers', 'dzi', 'twinfangs', 'bow', 'longbow', 'shortbow', 'greatbow',
      'pistol', 'musketoon', 'arquebus', 'revolver', 'handgonne', 'culverin', 'chakrams', 'glaives',
      'tathlums', 'quoits', 'rod', 'staff', 'wand', 'cane', 'crook', 'scepter', 'grimoire', 'index',
      'codex', 'rapier', 'foil', 'brush', 'paintbrush', 'wings', 'globe', 'planisphere',
      'astrometer', 'torquetum', 'pendulums', 'nouliths', 'milpreves', 'syrinxi', 'hanbo',
    ]);

    const multiWordTrailing = new Set([
      'star globe',
      'round brush',
      'flat brush',
      'filbert brush',
      'war axe',
      'war quoits',
      'war scythe',
      'ear cuffs',
      'pot helm',
      'kite shield',
      'temple chain',
      'face guard',
      'leg guards',
      'leg wraps',
      'head wrap',
      'field dressing',
      'chain hose',
      'celestial gloves',
    ]);

    const words = stem.split(/\s+/);
    while (words.length > 1) {
      const last = words[words.length - 1].toLowerCase();
      const lastTwo = words.length >= 2 ? `${words[words.length - 2].toLowerCase()} ${last}` : '';
      if (multiWordTrailing.has(lastTwo)) {
        words.pop();
        words.pop();
      } else if (trailingSlotWords.has(last)) {
        words.pop();
      } else {
        break;
      }
    }

    const prefix = words.join(' ').trim();
    if (!prefix || prefix.length < 2) {
      return dutyName ? `${dutyName} ${role} Set` : `${role} Set`;
    }
    return `${prefix} ${role} Set`;
  }

  const CURATED_DUNGEON_XIV_SETS: Record<number, { prefix: string; ilvl: number }> = {
    101: { prefix: 'Underkeep', ilvl: 725 },
    102: { prefix: 'Mistic Memory', ilvl: 735 },
    103: { prefix: 'Mistwake', ilvl: 755 },
    104: { prefix: 'Praemagitek', ilvl: 765 },
  };

  const ACCESSORY_ONLY_DUNGEON_ARMOR_SETS: Record<number, { prefix: string; ilvl: number }> = {
    // Dawntrail
    93: { prefix: 'Origenics', ilvl: 678 },
    95: { prefix: 'Epochal', ilvl: 690 },
    98: { prefix: 'Epochal', ilvl: 690 },
    99: { prefix: 'Epochal', ilvl: 690 },
    // Endwalker
    81: { prefix: 'Etheirys', ilvl: 548 },
    84: { prefix: 'The Last', ilvl: 560 },
    85: { prefix: 'The Last', ilvl: 560 },
    // Shadowbringers
    67: { prefix: 'Amaurotine', ilvl: 430 },
    68: { prefix: 'Amaurotine', ilvl: 430 },
    71: { prefix: 'Amaurotine', ilvl: 430 },
    // A Realm Reborn
    27: { prefix: "Hero's", ilvl: 90 },
    28: { prefix: "Hero's", ilvl: 90 },
    26: { prefix: "Hero's", ilvl: 90 },
  };

  const MSQ_ZERO_GEAR_DUNGEON_CIDS = new Set<number>([15, 16, 38, 84, 86]);

  const CURATED_EX_TRIAL_SUPPLEMENTS: Record<
    number,
    {
      weaponQuery?: string;
      gearQuery?: string;
      weaponIlvl?: number;
      excludePrefixes?: string[];
      extraRares?: Array<{
        itemId: number;
        name: string;
        category: 'Mounts' | 'Minions' | 'Orchestrion Rolls' | 'Triple Triad Cards' | 'Fashion Accessories';
        dropSource: string;
      }>;
    }
  > = {
    20097: {
      gearQuery: '+Name~"Resilient" +EquipSlotCategory>0',
      weaponIlvl: 710,
      extraRares: [
        { itemId: 43593, name: 'Wings of Ruin', category: 'Mounts', dropSource: 'Zoraal Ja Chest' },
        { itemId: 43870, name: 'Zoraal Ja Card', category: 'Triple Triad Cards', dropSource: 'Duty Completion Reward' },
      ],
    },
    20099: {
      weaponIlvl: 725,
      extraRares: [
        { itemId: 44499, name: 'Wings of Eternity', category: 'Mounts', dropSource: 'Queen Eternal Chest' },
        { itemId: 43876, name: 'Sphene Card', category: 'Triple Triad Cards', dropSource: 'Duty Completion Reward' },
      ],
    },
    20101: {
      weaponQuery: '+LevelItem=745 +IsUntradable=true +EquipSlotCategory>0',
      weaponIlvl: 745,
      excludePrefixes: ['Veldian '],
      extraRares: [
        { itemId: 47976, name: 'Wings of the Knighthood', category: 'Mounts', dropSource: 'Zelenia Chest' },
        { itemId: 47998, name: 'Zelenia Card', category: 'Triple Triad Cards', dropSource: 'Duty Completion Reward' },
      ],
    },
    20103: {
      weaponQuery: '+Name~"Veldian" +LevelItem=745',
      weaponIlvl: 745,
      extraRares: [
        { itemId: 46833, name: 'Seikret Horn', category: 'Mounts', dropSource: 'Guardian Arkveld Chest / Exchange' },
        { itemId: 46780, name: 'Seikret Fledgling', category: 'Minions', dropSource: 'Guardian Arkveld Chest / Exchange' },
      ],
    },
    20105: {
      weaponQuery: '+Name~"Ageless" +EquipSlotCategory>0',
      weaponIlvl: 755,
      extraRares: [
        { itemId: 46826, name: 'Wings of Death', category: 'Mounts', dropSource: 'Necron Chest' },
        { itemId: 46815, name: 'Necron Card', category: 'Triple Triad Cards', dropSource: 'Duty Completion Reward' },
      ],
    },
    20107: {
      weaponQuery: '+LevelItem=775 +IsUntradable=true +EquipSlotCategory>0',
      weaponIlvl: 775,
      excludePrefixes: ['Phantom '],
      extraRares: [
        { itemId: 50444, name: 'Wings of Mist', category: 'Mounts', dropSource: 'Doomtrain Chest' },
        { itemId: 49785, name: 'Doomtrain Card', category: 'Triple Triad Cards', dropSource: 'Duty Completion Reward' },
      ],
    },
    20109: {
      weaponQuery: '+LevelItem=785 +IsUntradable=true +EquipSlotCategory>0',
      weaponIlvl: 785,
      extraRares: [
        { itemId: 52270, name: 'Wings of Nihility', category: 'Mounts', dropSource: 'Final Trial Chest' },
      ],
    },
  };

  async function resolveDutyLootDynamic(params: {
    contentId: number;
    dutyId: string;
    dutyName: string;
    expansion: string;
    dutyType: string;
    itemLevel?: number;
    forceRefresh?: boolean;
  }) {
    const cacheKey = String(params.contentId);
    if (!params.forceRefresh && compendiumLootCache[cacheKey]?.version === COMPENDIUM_LOOT_VERSION) {
      const existing = compendiumLootCache[cacheKey];
      return {
        ...existing,
        dutyId: params.dutyId,
      };
    }

    const browserHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      Accept: 'application/json',
    };

    const isTrial = params.dutyType === 'trials';
    const isExtremeOrUnrealTrial =
      isTrial && /(\((?:extreme|unreal)\)|minstrel's ballad|urth's fount)/i.test(params.dutyName);
    const isNormalTrial = isTrial && !isExtremeOrUnrealTrial;

    let patch: string | undefined;
    let unlockNote: string | undefined;
    const rewardIds: number[] = [];
    let gtFetchSucceeded = false;

    // 1. GarlandTools instance lookup (read rewards, top-level coffers, fight treasures, fight.coffers, and singular fight.coffer.items)
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      const gtRes = await fetch(
        `https://www.garlandtools.org/db/doc/instance/en/2/${params.contentId}.json`,
        { headers: browserHeaders, signal: controller.signal }
      );
      clearTimeout(timeout);
      if (gtRes.ok) {
        gtFetchSucceeded = true;
        const gt = await gtRes.json();
        const inst = gt?.instance;
        if (inst) {
          if (inst.patch !== undefined && inst.patch !== null) {
            const pStr = String(inst.patch);
            patch = pStr.includes('.') ? pStr : `${pStr}.0`;
          }
          if (Array.isArray(inst.rewards)) {
            for (const id of inst.rewards) {
              const num = Number(id);
              if (num > 0) rewardIds.push(num);
            }
          }
          if (Array.isArray(inst.coffers)) {
            for (const coffer of inst.coffers) {
              if (Array.isArray(coffer?.items)) {
                for (const id of coffer.items) {
                  const num = Number(id);
                  if (num > 0) rewardIds.push(num);
                }
              }
            }
          }
          if (Array.isArray(inst.fights)) {
            for (const fight of inst.fights) {
              if (Array.isArray(fight?.treasures)) {
                for (const id of fight.treasures) {
                  const num = Number(id);
                  if (num > 0) rewardIds.push(num);
                }
              }
              if (Array.isArray(fight?.coffers)) {
                for (const coffer of fight.coffers) {
                  if (Array.isArray(coffer?.items)) {
                    for (const id of coffer.items) {
                      const num = Number(id);
                      if (num > 0) rewardIds.push(num);
                    }
                  }
                }
              }
              if (Array.isArray(fight?.coffer?.items)) {
                for (const id of fight.coffer.items) {
                  const num = Number(id);
                  if (num > 0) rewardIds.push(num);
                }
              }
            }
          }
          if (Array.isArray(gt?.partials)) {
            const questPartial = gt.partials.find((p: any) => p?.type === 'quest' && p?.obj?.n);
            if (questPartial?.obj?.n) {
              unlockNote = `Unlocked via "${questPartial.obj.n}"`;
            }
          }
        }
      }
    } catch {}

    const exSupplement = isExtremeOrUnrealTrial ? CURATED_EX_TRIAL_SUPPLEMENTS[params.contentId] : undefined;
    if (exSupplement?.extraRares) {
      for (const r of exSupplement.extraRares) {
        if (r.itemId > 0) rewardIds.push(r.itemId);
      }
    }

    const uniqueRewardIds = Array.from(new Set(rewardIds));
    const itemRows: any[] = [];

    // 2. Batch resolve item details from XIVAPI v2
    const CHUNK_SIZE = 80;
    for (let i = 0; i < uniqueRewardIds.length; i += CHUNK_SIZE) {
      const chunk = uniqueRewardIds.slice(i, i + CHUNK_SIZE);
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 7000);
        const url = `https://v2.xivapi.com/api/sheet/Item?rows=${chunk.join(',')}&fields=Name,Icon,LevelItem.value,EquipSlotCategory.row_id,ItemUICategory.row_id,ItemUICategory.Name,ClassJobCategory.Name,ItemAction.Action.row_id,IsUntradable`;
        const res = await fetch(url, { headers: browserHeaders, signal: controller.signal });
        clearTimeout(timeout);
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json?.rows)) {
            itemRows.push(...json.rows);
          }
        }
      } catch {}
    }

    const rareDrops: any[] = [];
    const seenRareNames = new Set<string>();
    const gearDrops: any[] = [];
    const seenGearNames = new Set<string>();
    const cofferCandidates: Array<{ id: number; name: string; icon: string }> = [];

    const extractIconUrl = (fields: any) => {
      const p = fields?.Icon?.path_hr1 || fields?.Icon?.path || '';
      return p ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(p)}&format=png` : '';
    };

    const extraRareMap = new Map<number, { dropSource: string }>();
    if (exSupplement?.extraRares) {
      for (const er of exSupplement.extraRares) {
        extraRareMap.set(er.itemId, { dropSource: er.dropSource });
      }
    }

    for (const row of itemRows) {
      const id = Number(row?.row_id);
      const f = row?.fields;
      if (!id || !f?.Name) continue;

      const name = String(f.Name).trim();
      const lowerName = name.toLowerCase();
      const uiCatId = Number(f.ItemUICategory?.row_id || 0);
      const equipSlotId = Number(f.EquipSlotCategory?.row_id || 0);
      const actionId = Number(f.ItemAction?.fields?.Action?.row_id || 0);
      const ilvl = Number(f.LevelItem?.value || 1);
      const icon = extractIconUrl(f);

      // Check Collectible
      const collectibleCat = classifyCollectibleCategory(name, uiCatId, actionId);
      if (collectibleCat && !seenRareNames.has(lowerName)) {
        // Fix GarlandTools swapped mounts between Worqor Lar Dor (Extreme) & Everkeep (Extreme)
        let resolvedRareId = id;
        let resolvedRareName = name;
        let resolvedRareIcon = icon;
        if (params.contentId === 20094 && id === 43593) {
          resolvedRareId = 43594;
          resolvedRareName = 'Wings of Resolve';
        } else if (params.contentId === 20097 && id === 43594) {
          resolvedRareId = 43593;
          resolvedRareName = 'Wings of Ruin';
        }
        seenRareNames.add(resolvedRareName.toLowerCase());
        rareDrops.push({
          id: `${params.dutyId}-rare-${resolvedRareId}`,
          itemId: resolvedRareId,
          icon: resolvedRareIcon || undefined,
          name: resolvedRareName,
          category: collectibleCat,
          dropSource:
            extraRareMap.get(resolvedRareId)?.dropSource ||
            (collectibleCat === 'Triple Triad Cards' ? 'Duty Completion / Coffer' : 'Boss Chest Drop'),
          expansion: params.expansion,
          dutyId: params.dutyId,
          dutyName: params.dutyName,
          dutyType: params.dutyType,
        });
        continue;
      }

      // Check Coffer (On Normal Trials, never accept gear coffers; on Extreme/Unreal Trials, accept Weapon or Accessory Coffers)
      if (
        uiCatId === 61 &&
        /\bcoffer\b/i.test(name) &&
        !/material|venture|minion|orchestrion|glamour/i.test(name)
      ) {
        if (!isTrial || (isExtremeOrUnrealTrial && /(?:weapon|accessory) coffer/i.test(name))) {
          cofferCandidates.push({ id, name, icon });
        }
        continue;
      }

      // Check Equippable Combat Gear
      if (equipSlotId > 0) {
        const slot = mapXivapiItemToCompendiumSlot(uiCatId, equipSlotId);
        if (!slot) continue;
        // Normal Trials do not drop armor/accessory sets: keep only weapons on Normal Trials.
        // Extreme/Unreal Trials keep GarlandTools' verified weapons, trial accessories, or Odin armor.
        if (isNormalTrial && slot !== 'Weapon') continue;
        if (seenGearNames.has(lowerName)) continue;
        seenGearNames.add(lowerName);
        const role = inferCompendiumGearRole(name, uiCatId, f.ClassJobCategory?.fields?.Name || '');
        gearDrops.push({
          id: `${params.dutyId}-gear-${id}`,
          itemId: id,
          icon: icon || undefined,
          name,
          role,
          slot,
          itemLevel: ilvl > 1 ? ilvl : params.itemLevel || 1,
          dropSource: deriveGearSetLabel(name, role, params.dutyName),
        });
      }
    }

    // 3. Expand gear/weapon coffers when individual items aren't already listed
    if (cofferCandidates.length > 0) {
      const ALL_ROLES = ['Fending', 'Maiming', 'Striking', 'Scouting', 'Aiming', 'Casting', 'Healing'] as const;
      for (const coffer of cofferCandidates) {
        const ilMatch = coffer.name.match(/\(IL\s*(\d+)\)/i);
        const cofferIlvl = ilMatch ? Number(ilMatch[1]) : params.itemLevel || 1;
        const cleanBase = coffer.name.replace(/\s*\(IL\s*\d+\)\s*$/i, '').trim();
        const isWeaponCoffer = /weapon coffer/i.test(cleanBase);
        const isAccessoryCoffer = /(accessory|earring|necklace|bracelet|ring) coffer/i.test(cleanBase);
        const setPrefix = cleanBase
          .replace(
            /\s*(weapon|armor|gear|body|chest|head|hands|legs|feet|accessory|earring|necklace|bracelet|ring)\s*coffer$/i,
            ''
          )
          .trim();

        const alreadyHasIndividual =
          setPrefix.length >= 3 &&
          gearDrops.some((g) => {
            if (!g.name.toLowerCase().startsWith(setPrefix.toLowerCase())) return false;
            if (isWeaponCoffer) return g.slot === 'Weapon';
            if (isAccessoryCoffer) return ['Earrings', 'Necklace', 'Bracelets', 'Ring'].includes(g.slot);
            return ['Head', 'Body', 'Hands', 'Legs', 'Feet'].includes(g.slot);
          });

        if (alreadyHasIndividual) continue;

        const slotKind = isWeaponCoffer ? 'weapon' : isAccessoryCoffer ? 'accessory' : 'armor';
        const rolesForCoffer = isAccessoryCoffer
          ? (['Fending', 'Maiming', 'Aiming', 'Casting', 'Healing'] as const)
          : ALL_ROLES;

        for (const role of rolesForCoffer) {
          const entryName = `${cleanBase} (${role})`;
          const lowerEntry = entryName.toLowerCase();
          if (seenGearNames.has(lowerEntry)) continue;
          seenGearNames.add(lowerEntry);
          gearDrops.push({
            id: `${params.dutyId}-coffer-${coffer.id}-${role.toLowerCase()}`,
            itemId: undefined,
            icon: coffer.icon || undefined,
            name: entryName,
            role,
            slot: 'Coffer',
            itemLevel: cofferIlvl,
            dropSource: deriveGearSetLabel(entryName, role, params.dutyName),
            cofferMatch: setPrefix
              ? {
                  prefixes: [`${setPrefix} `],
                  roleFilter: role,
                  slotKind,
                }
              : undefined,
          });
        }
      }
    }

    // Helper for targeted XIVAPI v2 searches
    const fetchXivapiGearSearch = async (
      query: string,
      opts: { weaponsOnly?: boolean; fallbackIlvl?: number; excludePrefixes?: string[] }
    ) => {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 7000);
        const searchUrl = `https://v2.xivapi.com/api/search?sheets=Item&query=${encodeURIComponent(query)}&fields=Name,Icon,LevelItem.value,EquipSlotCategory.row_id,ItemUICategory.row_id,ClassJobCategory.Name&limit=100`;
        const sRes = await fetch(searchUrl, { headers: browserHeaders, signal: controller.signal });
        clearTimeout(timeout);
        if (!sRes.ok) return;
        const sJson = await sRes.json();
        for (const r of sJson?.results || []) {
          const id = Number(r?.row_id);
          const f = r?.fields;
          if (!id || !f?.Name) continue;
          const name = String(f.Name).trim();
          const lower = name.toLowerCase();
          if (
            opts.excludePrefixes &&
            opts.excludePrefixes.some((p) => lower.startsWith(p.toLowerCase()))
          ) {
            continue;
          }
          const uiCatId = Number(f.ItemUICategory?.row_id || 0);
          const equipSlotId = Number(f.EquipSlotCategory?.row_id || 0);
          const slot = mapXivapiItemToCompendiumSlot(uiCatId, equipSlotId);
          if (!slot) continue;
          if (opts.weaponsOnly && slot !== 'Weapon') continue;
          if (seenGearNames.has(lower)) continue;
          seenGearNames.add(lower);
          const role = inferCompendiumGearRole(name, uiCatId, f.ClassJobCategory?.fields?.Name || '');
          gearDrops.push({
            id: `${params.dutyId}-xiv-${id}`,
            itemId: id,
            icon: extractIconUrl(f) || undefined,
            name,
            role,
            slot,
            itemLevel: Number(f.LevelItem?.value || opts.fallbackIlvl || params.itemLevel || 1),
            dropSource: deriveGearSetLabel(name, role, params.dutyName),
          });
        }
      } catch {}
    };

    // 4A. Curated Extreme Trial weapon/accessory supplement when GarlandTools omits DT 7.0-7.5 EX drops
    if (isExtremeOrUnrealTrial && (exSupplement?.weaponQuery || exSupplement?.gearQuery)) {
      const targetQuery = exSupplement.weaponQuery || exSupplement.gearQuery!;
      const weaponsOnly = Boolean(exSupplement.weaponQuery);
      const alreadyHas = weaponsOnly
        ? gearDrops.some((g) => g.slot === 'Weapon')
        : gearDrops.length > 0;
      if (!alreadyHas) {
        await fetchXivapiGearSearch(targetQuery, {
          weaponsOnly,
          fallbackIlvl: exSupplement.weaponIlvl,
          excludePrefixes: exSupplement.excludePrefixes,
        });
        // If individual weapons resolved cleanly, drop redundant Weapon Coffer placeholder rows
        if (weaponsOnly && gearDrops.some((g) => g.slot === 'Weapon')) {
          const kept = gearDrops.filter((g) => g.slot !== 'Coffer');
          gearDrops.length = 0;
          gearDrops.push(...kept);
        }
      }
    }

    // 4B. Curated Dungeon gear set supplement when GarlandTools has partial/0 rewards (7.2-7.5 dungeons, Paglth'an)
    const curatedDungeonSet =
      params.dutyType === 'dungeons' ? CURATED_DUNGEON_XIV_SETS[params.contentId] : undefined;
    if (curatedDungeonSet && gearDrops.length < 55) {
      await fetchXivapiGearSearch(`+Name~"${curatedDungeonSet.prefix}" +EquipSlotCategory>0`, {
        fallbackIlvl: curatedDungeonSet.ilvl,
      });
    }

    // 4C. Generic XIVAPI v2 LevelItem fallback strictly for Dungeons / Alliance Raids with 0 GT gear
    // (NEVER run on Normal Trials, Extreme Trials, Unreal Trials, or known 0-gear MSQ story dungeons)
    if (
      !isTrial &&
      !MSQ_ZERO_GEAR_DUNGEON_CIDS.has(params.contentId) &&
      gearDrops.length === 0
    ) {
      const targetIlvl =
        params.itemLevel && params.itemLevel > 10
          ? params.dutyType === 'raids'
            ? params.itemLevel + 25
            : params.itemLevel + 15
          : 0;

      if (targetIlvl > 10) {
        await fetchXivapiGearSearch(
          `+LevelItem=${targetIlvl} +EquipSlotCategory>0 +IsUntradable=true`,
          { fallbackIlvl: targetIlvl }
        );
      }
    }

    // 4D. Populate 35-piece armor sets (7 roles x Head, Body, Hands, Legs, Feet) for level-cap dungeons
    // whose GarlandTools tables only carry their 20 right-side accessories
    const accessoryDungeonArmorSpec =
      params.dutyType === 'dungeons' ? ACCESSORY_ONLY_DUNGEON_ARMOR_SETS[params.contentId] : undefined;
    if (accessoryDungeonArmorSpec) {
      const ARMOR_SLOTS_BY_ROLE: Record<
        'Fending' | 'Maiming' | 'Striking' | 'Scouting' | 'Aiming' | 'Casting' | 'Healing',
        Array<{ slot: 'Head' | 'Body' | 'Hands' | 'Legs' | 'Feet'; word: string }>
      > = {
        Fending: [
          { slot: 'Head', word: 'Helm' },
          { slot: 'Body', word: 'Cuirass' },
          { slot: 'Hands', word: 'Gauntlets' },
          { slot: 'Legs', word: 'Breeches' },
          { slot: 'Feet', word: 'Sabatons' },
        ],
        Maiming: [
          { slot: 'Head', word: 'Helm' },
          { slot: 'Body', word: 'Mail' },
          { slot: 'Hands', word: 'Gauntlets' },
          { slot: 'Legs', word: 'Breeches' },
          { slot: 'Feet', word: 'Greaves' },
        ],
        Striking: [
          { slot: 'Head', word: 'Mask' },
          { slot: 'Body', word: 'Coat' },
          { slot: 'Hands', word: 'Armguards' },
          { slot: 'Legs', word: 'Trousers' },
          { slot: 'Feet', word: 'Boots' },
        ],
        Scouting: [
          { slot: 'Head', word: 'Hood' },
          { slot: 'Body', word: 'Jacket' },
          { slot: 'Hands', word: 'Gloves' },
          { slot: 'Legs', word: 'Bottoms' },
          { slot: 'Feet', word: 'Boots' },
        ],
        Aiming: [
          { slot: 'Head', word: 'Hat' },
          { slot: 'Body', word: 'Tunic' },
          { slot: 'Hands', word: 'Gloves' },
          { slot: 'Legs', word: 'Kecks' },
          { slot: 'Feet', word: 'Boots' },
        ],
        Casting: [
          { slot: 'Head', word: 'Circlet' },
          { slot: 'Body', word: 'Robe' },
          { slot: 'Hands', word: 'Halfgloves' },
          { slot: 'Legs', word: 'Chausses' },
          { slot: 'Feet', word: 'Shoes' },
        ],
        Healing: [
          { slot: 'Head', word: 'Circlet' },
          { slot: 'Body', word: 'Robe' },
          { slot: 'Hands', word: 'Halfgloves' },
          { slot: 'Legs', word: 'Chausses' },
          { slot: 'Feet', word: 'Sandals' },
        ],
      };

      const setIlvl =
        gearDrops.find((g) => g.itemLevel && g.itemLevel > 1)?.itemLevel ||
        accessoryDungeonArmorSpec.ilvl ||
        params.itemLevel ||
        1;

      for (const [role, pieces] of Object.entries(ARMOR_SLOTS_BY_ROLE) as Array<
        [keyof typeof ARMOR_SLOTS_BY_ROLE, Array<{ slot: 'Head' | 'Body' | 'Hands' | 'Legs' | 'Feet'; word: string }>]
      >) {
        for (const piece of pieces) {
          if (gearDrops.some((g) => g.role === role && g.slot === piece.slot)) continue;
          const itemName = `${accessoryDungeonArmorSpec.prefix} ${piece.word} of ${role}`;
          const lower = itemName.toLowerCase();
          if (seenGearNames.has(lower)) continue;
          seenGearNames.add(lower);
          gearDrops.push({
            id: `${params.dutyId}-armor-${role.toLowerCase()}-${piece.slot.toLowerCase()}`,
            itemId: undefined,
            icon: undefined,
            name: itemName,
            role,
            slot: piece.slot,
            itemLevel: setIlvl,
            dropSource: deriveGearSetLabel(itemName, role, params.dutyName),
          });
        }
      }
    }

    // Sort gear drops cleanly by Role -> Slot order -> Item Name
    const ROLE_ORDER = ['Fending', 'Maiming', 'Striking', 'Scouting', 'Aiming', 'Casting', 'Healing'];
    const SLOT_ORDER = ['Weapon', 'Head', 'Body', 'Hands', 'Legs', 'Feet', 'Earrings', 'Necklace', 'Bracelets', 'Ring', 'Coffer'];
    gearDrops.sort((a, b) => {
      const ra = ROLE_ORDER.indexOf(a.role);
      const rb = ROLE_ORDER.indexOf(b.role);
      if (ra !== rb) return (ra === -1 ? 99 : ra) - (rb === -1 ? 99 : rb);
      const sa = SLOT_ORDER.indexOf(a.slot);
      const sb = SLOT_ORDER.indexOf(b.slot);
      if (sa !== sb) return (sa === -1 ? 99 : sa) - (sb === -1 ? 99 : sb);
      return a.name.localeCompare(b.name);
    });

    const summaryKeys = [
      ...rareDrops.map((r) => ({
        name: r.name,
        itemId: r.itemId,
        kind: 'rare' as const,
        isConsumable: true,
      })),
      ...gearDrops.map((g) => ({
        name: g.name,
        itemId: g.itemId,
        kind: 'gear' as const,
        cofferMatch: g.cofferMatch,
      })),
    ];

    const resolved = {
      version: COMPENDIUM_LOOT_VERSION,
      dutyId: params.dutyId,
      contentId: params.contentId,
      patch,
      unlockNote,
      rareDrops,
      gearDrops,
      summaryKeys,
      resolvedAt: Date.now(),
    };

    if (gtFetchSucceeded || gearDrops.length > 0 || rareDrops.length > 0) {
      compendiumLootCache[cacheKey] = resolved;
      scheduleSaveCompendiumLootCache();
    }
    return resolved;
  }

  app.get('/api/compendium/catalog', async (req, res) => {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const catalog = await loadDynamicCompendiumCatalog(forceRefresh);
    if (!catalog) {
      res.status(502).json({ success: false, duties: [] });
      return;
    }
    res.json({
      success: true,
      updatedAt: catalog.updatedAt,
      count: catalog.duties.length,
      duties: catalog.duties,
    });
  });

  app.get('/api/compendium/duty/:contentId', async (req, res) => {
    const contentId = Number(req.params.contentId);
    if (!contentId || isNaN(contentId)) {
      res.status(400).json({ error: 'Valid contentId is required' });
      return;
    }
    const dutyId = String(req.query.dutyId || `cfc-${contentId}`);
    const dutyName = String(req.query.name || `Duty #${contentId}`);
    const expansion = String(req.query.expansion || 'A Realm Reborn');
    const dutyType = String(req.query.dutyType || 'dungeons');
    const itemLevel = req.query.ilvl ? Number(req.query.ilvl) : undefined;
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';

    const resolved = await resolveDutyLootDynamic({
      contentId,
      dutyId,
      dutyName,
      expansion,
      dutyType,
      itemLevel,
      forceRefresh,
    });

    res.json({
      success: true,
      ...resolved,
    });
  });

  app.post('/api/compendium/duties/prefetch', async (req, res) => {
    const list = Array.isArray(req.body?.duties) ? req.body.duties.slice(0, 12) : [];
    const results: any[] = [];
    for (let i = 0; i < list.length; i += 4) {
      const chunk = list.slice(i, i + 4);
      const settled = await Promise.all(
        chunk.map((d: any) => {
          const cid = Number(d?.contentId);
          if (!cid || isNaN(cid)) return Promise.resolve(null);
          return resolveDutyLootDynamic({
            contentId: cid,
            dutyId: String(d.dutyId || `cfc-${cid}`),
            dutyName: String(d.dutyName || ''),
            expansion: String(d.expansion || 'A Realm Reborn'),
            dutyType: String(d.dutyType || 'dungeons'),
            itemLevel: d.itemLevel ? Number(d.itemLevel) : undefined,
          }).catch(() => null);
        })
      );
      for (const r of settled) {
        if (r) results.push(r);
      }
    }
    res.json({ success: true, count: results.length, tables: results });
  });

  // Universalis Market Board Price Proxy
  app.get('/api/market/price', async (req, res) => {
    const { itemId, world } = req.query;
    if (!itemId) {
      res.status(400).json({ error: 'itemId is required' });
      return;
    }
    const worldName = (world as string) || 'Gilgamesh';
    const result = await fetchUniversalisMarketData(Number(itemId), worldName);
    if (result.ok) {
      res.json(result.data);
    } else {
      res.status(502).json(result.data);
    }
  });

  // GitHub Releases Update Check Proxy (returns 200 OK JSON even when GitHub returns 404 so browser console stays clean)
  let cachedReleaseCheck: {
    expiresAt: number;
    payload: Record<string, unknown>;
  } | null = null;
  const RELEASE_CHECK_CACHE_TTL_MS = 10 * 60 * 1000;
  const GITHUB_RELEASE_REPO = 'Stamoose/Eorzea-Loot-Ledger';

  app.get('/api/app/latest-release', async (req, res) => {
    const force = req.query.force === '1' || req.query.force === 'true';
    const now = Date.now();
    if (!force && cachedReleaseCheck && now < cachedReleaseCheck.expiresAt) {
      res.json(cachedReleaseCheck.payload);
      return;
    }

    const htmlUrlFallback = `https://github.com/${GITHUB_RELEASE_REPO}/releases`;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const ghRes = await fetch(
        `https://api.github.com/repos/${GITHUB_RELEASE_REPO}/releases/latest`,
        {
          headers: {
            Accept: 'application/vnd.github.v3+json',
            'User-Agent': 'Eorzea-Loot-Ledger-Updater',
          },
          signal: controller.signal,
        }
      );
      clearTimeout(timeout);

      if (ghRes.status === 404) {
        const payload = {
          success: true,
          unpublished: true,
          status: 404,
          htmlUrl: htmlUrlFallback,
          statusMessage: 'No published releases yet',
        };
        cachedReleaseCheck = { expiresAt: now + RELEASE_CHECK_CACHE_TTL_MS, payload };
        res.json(payload);
        return;
      }

      if (!ghRes.ok) {
        res.json({
          success: false,
          unavailable: true,
          status: ghRes.status,
          htmlUrl: htmlUrlFallback,
        });
        return;
      }

      const data = await ghRes.json();
      const tagName = String(data.tag_name || data.name || '');
      let cleanVersion = tagName.replace(/^v/i, '').trim();
      let downloadUrl = data.html_url || htmlUrlFallback;
      let latestYmlUrl: string | undefined;

      if (Array.isArray(data.assets)) {
        const latestYmlAsset = data.assets.find(
          (a: { name?: string; browser_download_url?: string }) =>
            a?.name && a.name.toLowerCase() === 'latest.yml'
        );
        if (latestYmlAsset?.browser_download_url) {
          latestYmlUrl = latestYmlAsset.browser_download_url;
        }
        const exeAsset = data.assets.find(
          (a: { name?: string; browser_download_url?: string }) =>
            a?.name && (a.name.endsWith('.exe') || a.name.includes('SETUP'))
        );
        if (exeAsset?.browser_download_url) {
          downloadUrl = exeAsset.browser_download_url;
        }
      }

      if (!cleanVersion && latestYmlUrl) {
        try {
          const ymlController = new AbortController();
          const ymlTimeout = setTimeout(() => ymlController.abort(), 4000);
          const ymlRes = await fetch(latestYmlUrl, { signal: ymlController.signal });
          clearTimeout(ymlTimeout);
          if (ymlRes.ok) {
            const ymlText = await ymlRes.text();
            const match = ymlText.match(/^version:\s*['"]?([^\s'"]+)['"]?/m);
            if (match?.[1]) {
              cleanVersion = match[1].trim();
            }
          }
        } catch {}
      }

      const payload = {
        success: true,
        unpublished: false,
        status: 200,
        release: {
          version: cleanVersion || tagName,
          releaseName: data.name || tagName,
          releaseNotes: data.body || '',
          publishedAt: data.published_at || new Date().toISOString(),
          downloadUrl,
          htmlUrl: data.html_url || htmlUrlFallback,
          latestYmlUrl,
          isPreRelease: Boolean(data.prerelease),
        },
      };
      cachedReleaseCheck = { expiresAt: now + RELEASE_CHECK_CACHE_TTL_MS, payload };
      res.json(payload);
    } catch {
      res.json({
        success: false,
        unavailable: true,
        htmlUrl: htmlUrlFallback,
      });
    }
  });

  // Local remastered item icons: serve from public/icons or dist/icons if present, else return crisp 404 (never SPA HTML)
  app.get('/icons/:filename', (req, res) => {
    const iconFile = path.basename(req.params.filename || '');
    if (!iconFile || !/^[a-zA-Z0-9._-]+$/.test(iconFile)) {
      res.status(404).end();
      return;
    }
    const candidateDirs = [
      path.join(process.cwd(), 'public', 'icons'),
      path.join(process.cwd(), 'dist', 'icons'),
    ];
    for (const dir of candidateDirs) {
      const fullPath = path.join(dir, iconFile);
      if (fullPath.startsWith(dir + path.sep) && fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
        res.setHeader('Cache-Control', 'public, max-age=604800');
        res.sendFile(fullPath);
        return;
      }
    }
    res.status(404).end();
  });

  // Vite middleware in dev, static files in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FFXIV Loot Tracker server running on http://localhost:${PORT}`);
  });
}

startServer();
