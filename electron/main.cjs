const { app, BrowserWindow, shell, ipcMain, dialog } = require('electron');
const path = require('path');
const http = require('http');
const fs = require('fs');
let originalFs = fs;
try {
  originalFs = require('original-fs');
} catch {}
const os = require('os');
const { execFile, spawn } = require('child_process');

let mainWindow = null;
const PORT = 3000;
const isDev = process.env.NODE_ENV === 'development' && process.env.VITE_DEV_SERVER_URL;

function getCliArgValue(prefix) {
  const match = process.argv.find((arg) => typeof arg === 'string' && arg.startsWith(prefix));
  return match ? match.slice(prefix.length) : '';
}

const isInstallerMode = process.argv.includes('--installer');
const execBaseName = path.basename(process.execPath || '').toLowerCase();
const isUninstallMode = process.argv.includes('--uninstall') || execBaseName.startsWith('uninstall');
const isSilentUninstall = process.argv.includes('--silent');
const elevatedInstallConfigPath = getCliArgValue('--elevated-install=');
const elevatedUninstallConfigPath = getCliArgValue('--elevated-uninstall=');
const isElevatedWorkerMode = Boolean(elevatedInstallConfigPath || elevatedUninstallConfigPath);

const isUtilityMode = isInstallerMode || isUninstallMode || isElevatedWorkerMode;
const REAL_USER_DATA_DIR = app.getPath('userData');
const UPDATER_CACHE_DIR = process.platform === 'win32' && process.env.LOCALAPPDATA
  ? path.join(process.env.LOCALAPPDATA, 'eorzea-loot-ledger-updater')
  : '';
const utilityUserDataDir = isUtilityMode
  ? path.join(os.tmpdir(), `ell-utility-${process.pid}`)
  : '';

if (isUtilityMode && utilityUserDataDir) {
  try {
    app.setPath('userData', utilityUserDataDir);
  } catch {}
}

// Set up local cache directory for relay snapshots in desktop mode (never inside REAL_USER_DATA_DIR during utility modes)
const userDataPath = isUtilityMode ? utilityUserDataDir : REAL_USER_DATA_DIR;
const cacheDir = path.join(userDataPath, 'cache');
if (!isUtilityMode) {
  try {
    if (!fs.existsSync(cacheDir)) {
      fs.mkdirSync(cacheDir, { recursive: true });
    }
  } catch {}
}

const SNAPSHOT_CACHE_FILE = path.join(cacheDir, 'snapshot_cache.json');
const CURRENCY_CACHE_FILE = path.join(cacheDir, 'currency_cache.json');
const ITEM_METADATA_CACHE_FILE = path.join(cacheDir, 'item_metadata_cache.json');
const DESKTOP_CONFIG_FILE = path.join(REAL_USER_DATA_DIR, 'desktop_config.json');

// In-memory relay state for desktop
let latestGlobalSnapshot = null;
let cachedCurrencyState = null;
let itemMetadataCache = {};
const sseClients = new Map();
const globalEventLog = [];
const channelHistory = new Map();

if (!isUtilityMode) {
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
}

function extractDesktopCurrencyMaps(payload) {
  const currencies = {};
  const currenciesById = {};
  if (!payload || typeof payload !== 'object') return { currencies, currenciesById };
  const ingest = (obj, target) => {
    if (!obj || typeof obj !== 'object') return;
    for (const [k, v] of Object.entries(obj)) {
      const n = Number(v);
      if (!isNaN(n) && n >= 0) {
        target[String(k)] = Math.floor(n);
      }
    }
  };
  const scan = (node) => {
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

function mergeAndPersistDesktopCurrencies(payload, charName, worldName) {
  const { currencies, currenciesById } = extractDesktopCurrencyMaps(payload);
  const hasIncoming = Object.keys(currencies).length > 0 || Object.keys(currenciesById).length > 0;
  if (!hasIncoming) return cachedCurrencyState;

  const sameChar =
    !cachedCurrencyState ||
    !charName ||
    !cachedCurrencyState.character ||
    (cachedCurrencyState.character === charName &&
      (!worldName || !cachedCurrencyState.world || cachedCurrencyState.world === worldName));

  const nextState = {
    currencies: sameChar ? { ...(cachedCurrencyState?.currencies || {}), ...currencies } : { ...currencies },
    currenciesById: sameChar ? { ...(cachedCurrencyState?.currenciesById || {}), ...currenciesById } : { ...currenciesById },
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

try {
  if (fs.existsSync(SNAPSHOT_CACHE_FILE)) {
    const raw = fs.readFileSync(SNAPSHOT_CACHE_FILE, 'utf-8');
    latestGlobalSnapshot = JSON.parse(raw);
    if (latestGlobalSnapshot) {
      const snapCur = extractDesktopCurrencyMaps(latestGlobalSnapshot);
      if (Object.keys(snapCur.currencies).length > 0 || Object.keys(snapCur.currenciesById).length > 0) {
        mergeAndPersistDesktopCurrencies(latestGlobalSnapshot, latestGlobalSnapshot.character, latestGlobalSnapshot.world);
      } else if (cachedCurrencyState) {
        if (Object.keys(cachedCurrencyState.currencies).length > 0) latestGlobalSnapshot.currencies = cachedCurrencyState.currencies;
        if (Object.keys(cachedCurrencyState.currenciesById).length > 0) latestGlobalSnapshot.currenciesById = cachedCurrencyState.currenciesById;
      }
    }
  }
} catch {}

try {
  if (fs.existsSync(ITEM_METADATA_CACHE_FILE)) {
    const raw = fs.readFileSync(ITEM_METADATA_CACHE_FILE, 'utf-8');
    itemMetadataCache = JSON.parse(raw);
  }
} catch {}

let saveCacheTimeout = null;
function saveItemMetadataCache() {
  if (saveCacheTimeout) clearTimeout(saveCacheTimeout);
  saveCacheTimeout = setTimeout(() => {
    try {
      fs.writeFileSync(ITEM_METADATA_CACHE_FILE, JSON.stringify(itemMetadataCache), 'utf-8');
    } catch {}
  }, 500);
}

function formatXivapiAssetUrl(iconNumOrPath) {
  if (!iconNumOrPath) return '';
  const str = String(iconNumOrPath).trim();
  if (!str) return '';
  if (str.includes('ui/icon/')) {
    return `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(str)}&format=png`;
  }
  const iconNum = parseInt(str, 10);
  if (isNaN(iconNum) || iconNum <= 0) return '';
  const folder = String(Math.floor(iconNum / 1000) * 1000).padStart(6, '0');
  const padded = String(iconNum).padStart(6, '0');
  return `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(`ui/icon/${folder}/${padded}_hr1.tex`)}&format=png`;
}

async function resolveItemDataFromRemote(itemId) {
  if (!itemId || itemId <= 0) return null;
  const existing = itemMetadataCache[itemId];
  const needsGearJobMeta =
    existing &&
    (existing.equipSlotCategory > 0 || String(existing.category || '').toLowerCase().includes('gear')) &&
    (!existing.classJobCategory || !existing.uiCategory);
  if (
    existing &&
    existing.name &&
    !existing.name.startsWith('Item #') &&
    existing.icon &&
    !existing.icon.includes('garlandtools.org/files/icons/') &&
    !needsGearJobMeta
  ) {
    return existing;
  }

  // 1. Try XIVAPI v2 first for crisp _hr1 icons
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const v2Res = await fetch(
      `https://v2.xivapi.com/api/sheet/Item/${itemId}?fields=Name,Icon,LevelItem.value,LevelEquip,EquipSlotCategory.row_id,Rarity,ItemUICategory.Name,ClassJobCategory.Name,IsUntradable`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);
    if (v2Res.ok) {
      const data = await v2Res.json();
      const f = data?.fields;
      if (f?.Name) {
        const iconPath = f.Icon?.path_hr1 || f.Icon?.path || '';
        const equipSlotId = Number(f.EquipSlotCategory?.row_id || f.EquipSlotCategory?.value || 0);
        const uiCatName = f.ItemUICategory?.fields?.Name || undefined;
        const classJobCategory =
          typeof f.ClassJobCategory?.fields?.Name === 'string' && f.ClassJobCategory.fields.Name.trim()
            ? f.ClassJobCategory.fields.Name.trim()
            : undefined;
        const itemObj = {
          id: itemId,
          name: String(f.Name).trim(),
          icon: iconPath ? formatXivapiAssetUrl(iconPath) : '',
          itemLevel: Number(f.LevelItem?.value || 1),
          equipLevel: equipSlotId > 0 ? Number(f.LevelEquip || 0) : 0,
          equipSlotCategory: equipSlotId,
          uiCategory: uiCatName,
          classJobCategory,
          rarity: f.Rarity === 7 ? 'relic' : f.Rarity >= 3 ? 'rare' : 'common',
          category: uiCatName || 'Gear & Glamour',
          canBeHQ: false,
          vendorSellPrice: 100,
          isUntradable: Boolean(f.IsUntradable),
        };
        itemMetadataCache[itemId] = itemObj;
        saveItemMetadataCache();
        return itemObj;
      }
    }
  } catch {}

  // 2. Fallback to GarlandTools
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`https://www.garlandtools.org/db/doc/item/en/3/${itemId}.json`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (res.ok) {
      const data = await res.json();
      if (data?.item?.name) {
        const it = data.item;
        const isUntradable = it.unlistable === 1 || it.tradeable === 0;
        const uiCatName = Number(it.category) === 62 ? 'Soul Crystal' : (typeof it.category === 'string' ? it.category : undefined);
        const classJobCategory =
          typeof it.jobCategories === 'string' && it.jobCategories.trim()
            ? it.jobCategories.trim()
            : undefined;
        const itemObj = {
          id: itemId,
          name: it.name,
          icon: it.icon ? formatXivapiAssetUrl(it.icon) : '',
          itemLevel: it.ilvl || 1,
          equipLevel: it.elvl || 0,
          equipSlotCategory: Number(it.slot) || 0,
          uiCategory: uiCatName,
          classJobCategory,
          rarity: it.rarity >= 3 ? 'rare' : 'common',
          category: typeof it.category === 'string' ? it.category : 'Crafting Material',
          canBeHQ: Boolean(it.hq),
          vendorSellPrice: it.sell_price || it.price || 100,
          isUntradable,
        };
        itemMetadataCache[itemId] = itemObj;
        saveItemMetadataCache();
        return itemObj;
      }
    }
  } catch {}
  return null;
}

// Helper to extract items from any nested or multi-container payload
function extractAllInventoryItems(payload) {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;

  const collected = [];
  const containerSections = [
    { keys: ['saddleBag', 'saddlebag', 'SaddleBag', 'Saddlebag', 'chocoboSaddleBag', 'chocoboSaddlebag', 'ChocoboSaddleBag', 'ChocoboSaddlebag', 'chocobo', 'Chocobo', 'csb', 'CSB', 'saddleBags', 'SaddleBags'], defaultLoc: 'saddlebag' },
    { keys: ['armouryChest', 'armoryChest', 'ArmouryChest', 'ArmoryChest', 'armoury', 'armory', 'Armoury', 'Armory', 'equipment', 'Equipment', 'gear', 'Gear'], defaultLoc: 'armory_chest' },
    { keys: ['freeCompany', 'FreeCompany', 'fcChest', 'FcChest', 'fcInventory', 'companyChest'], defaultLoc: 'fc_chest' },
    { keys: ['glamourDresser', 'GlamourDresser', 'dresser', 'armoire'], defaultLoc: 'glamour_dresser' },
    { keys: ['inventory', 'Inventory', 'mainInventory', 'MainInventory', 'bags', 'Bags', 'playerInventory', 'bagItems'], defaultLoc: 'inventory_1' },
    { keys: ['bag0', 'Bag0', 'inv0', 'Inv0', 'tab0', 'Tab0', 'page0', 'Page0'], defaultLoc: 'inventory_1' },
    { keys: ['bag1', 'Bag1', 'inv1', 'Inv1', 'tab1', 'Tab1', 'page1', 'Page1'], defaultLoc: 'inventory_1' },
    { keys: ['bag2', 'Bag2', 'inv2', 'Inv2', 'tab2', 'Tab2', 'page2', 'Page2'], defaultLoc: 'inventory_2' },
    { keys: ['bag3', 'Bag3', 'inv3', 'Inv3', 'tab3', 'Tab3', 'page3', 'Page3'], defaultLoc: 'inventory_3' },
    { keys: ['bag4', 'Bag4', 'inv4', 'Inv4', 'tab4', 'Tab4', 'page4', 'Page4'], defaultLoc: 'inventory_4' },
    { keys: ['saddleBag0', 'SaddleBag0', 'saddlebag0', 'saddle0', 'Saddle0'], defaultLoc: 'saddlebag' },
    { keys: ['saddleBag1', 'SaddleBag1', 'saddlebag1', 'saddle1', 'Saddle1'], defaultLoc: 'saddlebag' },
  ];

  const processedKeys = new Set(['character', 'Character', 'player', 'Player', 'playerName', 'PlayerName', 'world', 'World', 'server', 'Server', 'worldName', 'WorldName', 'timestamp', 'Timestamp', 'receivedAt', 'type', 'Type', 'channel', 'Channel']);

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

  const retainerKeys = ['retainers', 'Retainers', 'retainerItems', 'RetainerItems', 'retainerInventory', 'RetainerInventory'];
  const isRetainerPageOnlyLabel = (val) => {
    if (val === undefined || val === null || val === '') return false;
    const s = String(val).trim().toLowerCase();
    return /^retainer[\s_-]*page[\s_-]*[1-7]$/i.test(s) || (/^\d+$/.test(s) && Number(s) >= 10000 && Number(s) <= 10069);
  };
  const collectRetainerContainerItems = (retObj, defaultLoc, defaultName, defaultRetainerId) => {
    const parentRetId = (retObj && (retObj.retainerId ?? retObj.RetainerId ?? retObj.retainer_id ?? retObj.id ?? retObj.Id)) ?? defaultRetainerId;
    const directItems = Array.isArray(retObj)
      ? retObj
      : Array.isArray(retObj && retObj.items)
        ? retObj.items
        : Array.isArray(retObj && retObj.Items)
          ? retObj.Items
          : Array.isArray(retObj && retObj.inventory)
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
      (retObj && (retObj.equipped || retObj.Equipped || retObj.equippedGear || retObj.EquippedGear || retObj.retainerEquipped || retObj.RetainerEquipped)) ||
      null;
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

    const pages = (retObj && (retObj.pages || retObj.Pages)) || null;
    if (Array.isArray(pages)) {
      pages.forEach((pageData, pageIdx) => {
        const pageItems = Array.isArray(pageData)
          ? pageData
          : Array.isArray(pageData && pageData.items)
            ? pageData.items
            : Array.isArray(pageData && pageData.Items)
              ? pageData.Items
              : [];
        const pageCid = (pageData && (pageData.containerId ?? pageData.ContainerId)) ?? (pageIdx < 7 ? 10000 + pageIdx : undefined);
        for (const item of pageItems) {
          if (item && typeof item === 'object') {
            const rawSlot = item.slot ?? item.Slot ?? item.slotIndex ?? item.SlotIndex;
            const parsedSlot = typeof rawSlot === 'number' ? rawSlot : (rawSlot !== undefined && !isNaN(parseInt(String(rawSlot), 10))) ? parseInt(String(rawSlot), 10) : NaN;
            const normalizedPageSlot = !isNaN(parsedSlot) && parsedSlot >= 0 && parsedSlot < 25 ? pageIdx * 25 + parsedSlot : rawSlot;
            const rawItemLoc = item.location || item.Location;
            const resolvedItemLoc = !rawItemLoc || isRetainerPageOnlyLabel(rawItemLoc) ? defaultLoc : rawItemLoc;
            collected.push({
              ...item,
              slot: normalizedPageSlot !== undefined ? normalizedPageSlot : item.slot,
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
          (pages && pages[`page${pNum}`]) ||
          (pages && pages[`Page${pNum}`]) ||
          (pages && pages[`retainerPage${pNum}`]) ||
          (pages && pages[`RetainerPage${pNum}`]) ||
          (pages && pages[`retainer_page_${pNum}`]) ||
          (pages && pages[cidKey]) ||
          (pages && pages[String(pNum)]) ||
          (pages && pages[String(pageIdx)]);
        const pageItems = Array.isArray(pageVal)
          ? pageVal
          : Array.isArray(pageVal && pageVal.items)
            ? pageVal.items
            : Array.isArray(pageVal && pageVal.Items)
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
              slot: normalizedPageSlot !== undefined ? normalizedPageSlot : item.slot,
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
              slot: normalizedPageSlot !== undefined ? normalizedPageSlot : item.slot,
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
        payload[rKey].forEach((ret, rIdx) => {
          const retLoc = `retainer_${rIdx + 1}`;
          const rName = (ret && (ret.name || ret.Name || ret.retainerName || ret.RetainerName)) || `Retainer ${rIdx + 1}`;
          const rId = ret && (ret.retainerId ?? ret.RetainerId ?? ret.retainer_id ?? ret.id ?? ret.Id);
          collectRetainerContainerItems(ret, retLoc, rName, rId);
        });
      } else if (typeof payload[rKey] === 'object') {
        Object.entries(payload[rKey]).forEach(([retName, retData], rIdx) => {
          const explicitKeyMatch = retName.trim().toLowerCase().match(/^retainer[\s_-]*([1-9]|10)$/);
          const retLoc = explicitKeyMatch ? `retainer_${explicitKeyMatch[1]}` : `retainer_${rIdx + 1}`;
          const rName =
            (retData && typeof retData === 'object' && (retData.name || retData.Name || retData.retainerName || retData.RetainerName)) ||
            (explicitKeyMatch ? `Retainer ${explicitKeyMatch[1]}` : retName) ||
            `Retainer ${rIdx + 1}`;
          const rId = retData && typeof retData === 'object' ? (retData.retainerId ?? retData.RetainerId ?? retData.retainer_id ?? retData.id ?? retData.Id) : undefined;
          collectRetainerContainerItems(retData, retLoc, rName, rId);
        });
      }
    }
  }

  const genericListKeys = ['items', 'Items', 'slots', 'Slots'];
  for (const gKey of genericListKeys) {
    if (Array.isArray(payload[gKey])) {
      processedKeys.add(gKey);
      for (const item of payload[gKey]) {
        if (item && typeof item === 'object') {
          const locStr = String(item.location ?? item.Location ?? '').toLowerCase();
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

  if (payload.data && typeof payload.data === 'object') {
    collected.push(...extractAllInventoryItems(payload.data));
  }
  if (payload.payload && typeof payload.payload === 'object') {
    collected.push(...extractAllInventoryItems(payload.payload));
  }

  for (const [key, val] of Object.entries(payload)) {
    if (!processedKeys.has(key) && Array.isArray(val) && val.length > 0) {
      const isItemArray = val.some((it) => it && typeof it === 'object' && (it.itemId || it.ItemId || it.id || it.Id || it.name || it.Name));
      if (isItemArray) {
        collected.push(...val);
      }
    }
  }

  return collected;
}

// Built-in Lightweight HTTP Server (Zero npm dependencies, 100% crash-proof in desktop environment)
function startEmbeddedRelayServer() {
  const server = http.createServer((req, res) => {
    // Enable CORS for Dalamud plugin & webviews
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Relay-Channel, User-Agent');

    if (req.method === 'OPTIONS') {
      res.writeHead(200);
      res.end();
      return;
    }

    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname;

    // Health check
    if (pathname === '/api/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', mode: 'electron-desktop', timestamp: new Date().toISOString() }));
      return;
    }

    // Bundled Dalamud Plugin ZIP download endpoint (prefers pre-compiled DLL + manifest bundle)
    if (pathname === '/api/plugin/download-zip') {
      const candidateZipPaths = [
        path.join(__dirname, '..', 'dist', 'EorzeaLootLedger-Plugin.zip'),
        path.join(__dirname, '..', 'public', 'EorzeaLootLedger-Plugin.zip'),
        path.join(process.cwd(), 'dist', 'EorzeaLootLedger-Plugin.zip'),
        path.join(process.cwd(), 'public', 'EorzeaLootLedger-Plugin.zip'),
        path.join(process.cwd(), 'release', 'EorzeaLootLedger-Plugin.zip'),
        process.resourcesPath ? path.join(process.resourcesPath, 'EorzeaLootLedger-Plugin.zip') : '',
      ].filter(Boolean);

      for (const zipPath of candidateZipPaths) {
        try {
          if (fs.existsSync(zipPath)) {
            const zipBuf = fs.readFileSync(zipPath);
            res.writeHead(200, {
              'Content-Type': 'application/zip',
              'Content-Disposition': 'attachment; filename="EorzeaLootLedger-Plugin.zip"',
              'Content-Length': zipBuf.length,
            });
            res.end(zipBuf);
            return;
          }
        } catch {}
      }

      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Pre-compiled plugin archive not bundled' }));
      return;
    }

    // SSE Stream endpoint for live UI updates
    if (pathname === '/api/relay/stream') {
      const channel = parsedUrl.searchParams.get('channel') || 'default';
      const clientId = `${channel}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      });

      sseClients.set(clientId, { id: clientId, channel, res });

      const welcome = {
        type: 'HANDSHAKE',
        channel,
        clientId,
        timestamp: Date.now(),
        summary: `Connected to Desktop Live Stream for channel [${channel}]`,
      };
      res.write(`data: ${JSON.stringify(welcome)}\n\n`);

      if (latestGlobalSnapshot) {
        const snapPacket = {
          id: `snap-${Date.now()}`,
          type: 'FULL_SYNC',
          channel,
          character: latestGlobalSnapshot.character || 'Warrior of Light',
          world: latestGlobalSnapshot.world || 'Eorzea',
          items: latestGlobalSnapshot.items || [],
          data: latestGlobalSnapshot,
          timestamp: latestGlobalSnapshot.receivedAt || latestGlobalSnapshot.timestamp || Date.now(),
          receivedAt: Date.now(),
          summary: `⚡ Desktop Initial Sync: Loaded ${latestGlobalSnapshot.items?.length || 0} items from ${latestGlobalSnapshot.character || 'Warrior of Light'}`,
        };
        res.write(`data: ${JSON.stringify(snapPacket)}\n\n`);
      }

      const ping = setInterval(() => {
        try {
          res.write(`: ping\n\n`);
        } catch {
          clearInterval(ping);
          sseClients.delete(clientId);
        }
      }, 15000);

      req.on('close', () => {
        clearInterval(ping);
        sseClients.delete(clientId);
      });
      return;
    }

    // Ingest endpoint for Dalamud plugin
    if (pathname === '/api/relay/push' && req.method === 'POST') {
      let bodyData = '';
      req.on('data', (chunk) => {
        bodyData += chunk;
      });

      req.on('end', () => {
        try {
          const body = JSON.parse(bodyData);
          const channel = body.channel || body.Channel || req.headers['x-relay-channel'] || 'default';
          const rawItems = extractAllInventoryItems(body);
          const demoScionNames = new Set(["y'shtola", 'urianger', 'tataru']);
          const rawRetainerNames = body.retainerNames || body.RetainerNames || (latestGlobalSnapshot && latestGlobalSnapshot.retainerNames) || {};
          const cleanRetainerNames = {};
          const nameToRetainerLoc = new Map();
          Object.entries(rawRetainerNames).forEach(([k, v]) => {
            if (typeof v === 'string') {
              const trimmed = v.trim();
              if (trimmed && !demoScionNames.has(trimmed.toLowerCase()) && !trimmed.includes('Span<') && !trimmed.startsWith('System.')) {
                cleanRetainerNames[k] = trimmed;
                nameToRetainerLoc.set(trimmed.toLowerCase(), k);
              }
            }
          });
          const rawRetainerJobs = body.retainerJobs || body.RetainerJobs || (latestGlobalSnapshot && latestGlobalSnapshot.retainerJobs) || {};
          const cleanRetainerJobs = {};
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
          const SERVER_RETAINER_PAGE_MAP = {
            10000: { pageIndex: 0, slotOffset: 0 },
            10001: { pageIndex: 1, slotOffset: 25 },
            10002: { pageIndex: 2, slotOffset: 50 },
            10003: { pageIndex: 3, slotOffset: 75 },
            10004: { pageIndex: 4, slotOffset: 100 },
            10005: { pageIndex: 5, slotOffset: 125 },
            10006: { pageIndex: 6, slotOffset: 150 },
          };
          const getServerRetainerPageInfo = (cid, rawLocStr) => {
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

          const retainerIdToLoc = new Map();
          const claimedServerRetainers = new Set();
          Object.keys(cleanRetainerNames).forEach((k) => {
            const m = k.match(/^retainer_(\d+)$/);
            if (m) claimedServerRetainers.add(Number(m[1]));
          });
          const rawRetainersObj = body.retainers || body.Retainers;
          if (Array.isArray(rawRetainersObj)) {
            rawRetainersObj.forEach((ret, idx) => {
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
            Object.entries(rawRetainersObj).forEach(([key, ret], idx) => {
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
          const allocateServerRetainerLoc = () => {
            for (let i = 1; i <= 10; i++) {
              if (!claimedServerRetainers.has(i)) {
                claimedServerRetainers.add(i);
                return `retainer_${i}`;
              }
            }
            return 'retainer_1';
          };

          const resolveServerItemRetainerLoc = (it) => {
            const locStr = String(it.location ?? it.Location ?? '').trim().toLowerCase();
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
                resolvedRetId = nameToRetainerLoc.get(rName.toLowerCase());
              } else if (rawRetId !== undefined && rawRetId !== null && String(rawRetId).trim() && String(rawRetId).trim() !== '0') {
                const keyLower = String(rawRetId).trim().toLowerCase();
                if (retainerIdToLoc.has(keyLower)) {
                  resolvedRetId = retainerIdToLoc.get(keyLower);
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
              if (!it.containerLabel && !it.ContainerLabel && effectiveRetName) {
                it.containerLabel = `${effectiveRetName} (Equipped)`;
              }
              return 'retainer_equipped';
            }

            if (rName && nameToRetainerLoc.has(rName.toLowerCase())) {
              return nameToRetainerLoc.get(rName.toLowerCase());
            }
            if (rawRetId !== undefined && rawRetId !== null && String(rawRetId).trim() && String(rawRetId).trim() !== '0') {
              const keyLower = String(rawRetId).trim().toLowerCase();
              if (retainerIdToLoc.has(keyLower)) {
                return retainerIdToLoc.get(keyLower);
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
          const rawRetainerCounts = {};
          const retainerSlotStats = {};
          const resolvedRetainerLocMap = new WeakMap();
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
                  pages: new Set(),
                  rawSlots: new Set(),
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
              if (pageInfo) stats.pages.add(pageInfo.pageIndex);
              const rawPage = it.page ?? it.Page;
              const pageNum = typeof rawPage === 'number' ? rawPage : (rawPage !== undefined && !isNaN(parseInt(String(rawPage), 10))) ? parseInt(String(rawPage), 10) : NaN;
              if (!isNaN(pageNum)) {
                if (pageNum === 0) stats.hasExplicitPageZero = true;
                if (pageNum < stats.minExplicitPage) stats.minExplicitPage = pageNum;
                if (pageNum > stats.maxExplicitPage) stats.maxExplicitPage = pageNum;
              }
            }
          }
          const corruptedRetainerDumps = new Set(
            Object.entries(rawRetainerCounts)
              .filter(([, count]) => count > 245)
              .map(([loc]) => loc)
          );
          const seenSlots = new Set();
          const containerCounts = {};

          const items = rawItems.filter((it) => {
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

          const itemsCount = items.length;
          const charName = body.character || body.Character || body.player || body.Player || body.playerName || body.PlayerName || 'Warrior of Light';
          const worldName = body.world || body.World || body.server || body.Server || body.worldName || body.WorldName || 'Eorzea';
          const dcName = body.datacenter || body.Datacenter || body.DC || body.dc || (worldName.toLowerCase() === 'excalibur' ? 'Primal' : '');
          const fcName = body.freeCompany || body.FreeCompany || body.companyTag || body.CompanyTag || body.fc || body.guild || '';
          const titleName = body.title || body.Title || body.titleName || '';
          const rawActiveTitleId = body.activeTitleId ?? body.ActiveTitleId ?? body.data?.activeTitleId;
          const rawTitleIds = body.unlockedTitleIds || body.UnlockedTitleIds || body.data?.unlockedTitleIds;
          const samePrevChar = Boolean(
            latestGlobalSnapshot &&
            latestGlobalSnapshot.character === charName &&
            latestGlobalSnapshot.world === worldName
          );
          let normalizedTitleIds = Array.isArray(rawTitleIds)
            ? Array.from(new Set(rawTitleIds.map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0)))
            : [];
          if (normalizedTitleIds.length === 0 && samePrevChar && Array.isArray(latestGlobalSnapshot.unlockedTitleIds)) {
            normalizedTitleIds = latestGlobalSnapshot.unlockedTitleIds;
          }
          let normalizedActiveTitleId =
            rawActiveTitleId !== undefined && rawActiveTitleId !== null && Number.isFinite(Number(rawActiveTitleId)) && Number(rawActiveTitleId) >= 0
              ? Math.floor(Number(rawActiveTitleId))
              : undefined;
          if (normalizedActiveTitleId === undefined && samePrevChar && typeof latestGlobalSnapshot.activeTitleId === 'number') {
            normalizedActiveTitleId = latestGlobalSnapshot.activeTitleId;
          }
          const jobName = body.job || body.Job || body.jobName || '';
          const jobAbbr = body.jobAbbr || body.JobAbbr || '';
          const jobLevel = Number(body.level || body.Level) || undefined;
          const rawPluginVersion = String(body.pluginVersion || body.PluginVersion || '').trim();
          const pluginVersion = rawPluginVersion || (latestGlobalSnapshot?.character === charName ? latestGlobalSnapshot?.pluginVersion : undefined);
          const packetType = body.type || body.Type || (itemsCount > 0 ? 'FULL_SYNC' : 'TELEMETRY');

          const rawEquipped = Array.isArray(body.equipped)
            ? body.equipped
            : Array.isArray(body.Equipped)
            ? body.Equipped
            : Array.isArray(body.equippedGear)
            ? body.equippedGear
            : Array.isArray(body.equipment)
            ? body.equipment
            : [];

          const equipped = rawEquipped.map((g) => {
            const gId = Number(g.itemId ?? g.ItemId ?? g.id ?? g.Id);
            const cached = gId && itemMetadataCache[gId] ? itemMetadataCache[gId] : null;
            return {
              ...g,
              itemId: gId,
              itemName: g.itemName || cached?.name || (gId ? `Item #${gId}` : 'Equipped Item'),
              name: g.name || cached?.name || (gId ? `Item #${gId}` : 'Equipped Item'),
              icon: g.icon || cached?.icon || '',
              itemLevel: g.itemLevel || cached?.itemLevel || 710,
              category: g.category || cached?.category || 'Armor',
              isHQ: Boolean(g.isHQ || g.IsHQ),
            };
          });

          items.forEach((it) => {
            const rawId = Number(it.itemId ?? it.ItemId ?? it.item_id ?? it.id ?? it.Id ?? it.item?.id ?? it.Item?.Id);
            if (rawId && itemMetadataCache[rawId]) {
              const cached = itemMetadataCache[rawId];
              if (!it.itemName || it.itemName.startsWith('Item #')) it.itemName = cached.name;
              if (!it.name || it.name.startsWith('Item #')) it.name = cached.name;
              if (!it.icon) it.icon = cached.icon;
              if (!it.itemLevel) it.itemLevel = cached.itemLevel;
              if (!it.category) it.category = cached.category;
            }
          });

          const rawUnlockIds = body.unlockedItemIds ?? body.UnlockedItemIds ?? body.data?.unlockedItemIds;
          const rawUnlockNames = body.unlockedItemNames ?? body.UnlockedItemNames ?? body.data?.unlockedItemNames;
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
          const rawLifestyle = body.lifestyleProgression ?? body.LifestyleProgression ?? body.data?.lifestyleProgression;

          const hasUnlockIdPayload = Array.isArray(rawUnlockIds);
          const hasUnlockNamePayload = Array.isArray(rawUnlockNames);
          const hasAchievementPayload = Array.isArray(rawAchievementIds);
          const hasQuestPayload = Array.isArray(rawQuestIds);
          const hasCardPayload = Array.isArray(rawCardIds);

          let normalizedUnlockIds = hasUnlockIdPayload
            ? Array.from(new Set(rawUnlockIds.map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0)))
            : [];
          let normalizedUnlockNames = hasUnlockNamePayload
            ? Array.from(new Set(rawUnlockNames.map((n) => String(n || '').trim()).filter(Boolean)))
            : [];
          let normalizedAchievementIds = hasAchievementPayload
            ? Array.from(new Set(rawAchievementIds.map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0)))
            : [];
          let normalizedQuestIds = hasQuestPayload
            ? Array.from(new Set(rawQuestIds.map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0)))
            : [];
          let normalizedCardIds = hasCardPayload
            ? Array.from(new Set(rawCardIds.map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0)))
            : [];

          if (samePrevChar && latestGlobalSnapshot) {
            if (!hasUnlockIdPayload && Array.isArray(latestGlobalSnapshot.unlockedItemIds)) normalizedUnlockIds = latestGlobalSnapshot.unlockedItemIds;
            if (!hasUnlockNamePayload && Array.isArray(latestGlobalSnapshot.unlockedItemNames)) normalizedUnlockNames = latestGlobalSnapshot.unlockedItemNames;
            if (!hasAchievementPayload && Array.isArray(latestGlobalSnapshot.unlockedAchievementIds)) normalizedAchievementIds = latestGlobalSnapshot.unlockedAchievementIds;
            if (!hasQuestPayload && Array.isArray(latestGlobalSnapshot.completedQuestIds)) normalizedQuestIds = latestGlobalSnapshot.completedQuestIds;
            if (!hasCardPayload && Array.isArray(latestGlobalSnapshot.unlockedCardIds)) normalizedCardIds = latestGlobalSnapshot.unlockedCardIds;
          }

          const mergeFieldOpsPayload = (prev, next, sameChar) => {
            if (!next || typeof next !== 'object') {
              return sameChar && prev && typeof prev === 'object' ? prev : undefined;
            }
            const merged = sameChar && prev && typeof prev === 'object' ? { ...prev } : {};
            for (const [key, val] of Object.entries(next)) {
              if (val !== null && val !== undefined && typeof val === 'object' && !Array.isArray(val)) {
                const prevSub = sameChar && merged[key] && typeof merged[key] === 'object' && !Array.isArray(merged[key]) ? { ...merged[key] } : {};
                for (const [subKey, subVal] of Object.entries(val)) {
                  if (Array.isArray(subVal)) {
                    if (subVal.length > 0 || !Array.isArray(prevSub[subKey])) prevSub[subKey] = subVal;
                  } else if (subVal !== null && subVal !== undefined) {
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
          const mergedFieldOps = mergeFieldOpsPayload(latestGlobalSnapshot?.fieldOperations, rawFieldOps, samePrevChar);
          const mergeLimitedJobsPayload = (prev, next, sameChar) => {
            const prevObj = sameChar && prev && typeof prev === 'object' ? prev : undefined;
            if (!next || typeof next !== 'object') {
              return prevObj;
            }
            const merged = prevObj ? { ...prevObj } : {};
            let hasAnyField =
              Array.isArray(merged.learnedSpellNumbers) ||
              Array.isArray(merged.caughtBeastIds) ||
              Array.isArray(merged.unlockedBeastAbilityIds);

            if (Array.isArray(next.learnedSpellNumbers)) {
              merged.learnedSpellNumbers = Array.from(
                new Set(
                  next.learnedSpellNumbers
                    .map((n) => Math.floor(Number(n)))
                    .filter((n) => Number.isFinite(n) && n >= 1)
                )
              ).sort((a, b) => a - b);
              hasAnyField = true;
            }
            if (Array.isArray(next.caughtBeastIds)) {
              merged.caughtBeastIds = Array.from(
                new Set(next.caughtBeastIds.map((s) => String(s || '').trim()).filter(Boolean))
              );
              hasAnyField = true;
            }
            if (Array.isArray(next.unlockedBeastAbilityIds)) {
              merged.unlockedBeastAbilityIds = Array.from(
                new Set(next.unlockedBeastAbilityIds.map((s) => String(s || '').trim()).filter(Boolean))
              );
              hasAnyField = true;
            }
            return hasAnyField ? merged : undefined;
          };
          const mergedLimitedJobs = mergeLimitedJobsPayload(latestGlobalSnapshot?.limitedJobs, rawLimitedJobs, samePrevChar);
          const hasLimitedJobsPayload = Boolean(
            rawLimitedJobs &&
              typeof rawLimitedJobs === 'object' &&
              (Array.isArray(rawLimitedJobs.learnedSpellNumbers) ||
                Array.isArray(rawLimitedJobs.caughtBeastIds) ||
                Array.isArray(rawLimitedJobs.unlockedBeastAbilityIds))
          );
          const mergeLifestyleProgressionPayload = (prev, next, sameChar) => {
            const prevObj = sameChar && prev && typeof prev === 'object' ? prev : undefined;
            if (!next || typeof next !== 'object') {
              return prevObj;
            }
            const merged = prevObj ? { ...prevObj } : {};
            const prevIsland =
              sameChar && prevObj?.islandSanctuary && typeof prevObj.islandSanctuary === 'object'
                ? { ...prevObj.islandSanctuary }
                : undefined;
            const inIsland =
              next.islandSanctuary && typeof next.islandSanctuary === 'object'
                ? next.islandSanctuary
                : undefined;
            if (inIsland || prevIsland) {
              const mergedIsland = prevIsland ? { ...prevIsland } : {};
              if (inIsland) {
                if (inIsland.snapshotCaptured === true) {
                  mergedIsland.snapshotCaptured = true;
                  if (typeof inIsland.sanctuaryRank === 'number' && Number.isFinite(inIsland.sanctuaryRank) && inIsland.sanctuaryRank >= 1) {
                    mergedIsland.sanctuaryRank = Math.min(20, Math.floor(inIsland.sanctuaryRank));
                  }
                  if (inIsland.facilityTiers && typeof inIsland.facilityTiers === 'object' && !Array.isArray(inIsland.facilityTiers)) {
                    const cleanedTiers = {};
                    for (const [fk, fv] of Object.entries(inIsland.facilityTiers)) {
                      const n = Number(fv);
                      if (Number.isFinite(n) && n >= 0) cleanedTiers[fk] = Math.floor(n);
                    }
                    if (Object.keys(cleanedTiers).length > 0) mergedIsland.facilityTiers = cleanedTiers;
                  }
                  if (Array.isArray(inIsland.caughtAnimalIds)) {
                    mergedIsland.caughtAnimalIds = Array.from(
                      new Set(inIsland.caughtAnimalIds.map((s) => String(s || '').trim()).filter(Boolean))
                    );
                  }
                  if (Array.isArray(inIsland.caughtAnimalRowIds)) {
                    mergedIsland.caughtAnimalRowIds = Array.from(
                      new Set(
                        inIsland.caughtAnimalRowIds
                          .map((n) => Math.floor(Number(n)))
                          .filter((n) => Number.isFinite(n) && n > 0)
                      )
                    ).sort((a, b) => a - b);
                  }
                  if (typeof inIsland.syncedAt === 'number' && Number.isFinite(inIsland.syncedAt) && inIsland.syncedAt > 0) {
                    mergedIsland.syncedAt = inIsland.syncedAt;
                  }
                }
                if (typeof inIsland.seafarersCowries === 'number' && Number.isFinite(inIsland.seafarersCowries) && inIsland.seafarersCowries >= 0) {
                  mergedIsland.seafarersCowries = Math.floor(inIsland.seafarersCowries);
                }
              }
              if (Object.keys(mergedIsland).length > 0) merged.islandSanctuary = mergedIsland;
            }
            const prevCosmic =
              sameChar && prevObj?.cosmicExploration && typeof prevObj.cosmicExploration === 'object'
                ? { ...prevObj.cosmicExploration }
                : undefined;
            const inCosmic =
              next.cosmicExploration && typeof next.cosmicExploration === 'object'
                ? next.cosmicExploration
                : undefined;
            if (inCosmic || prevCosmic) {
              const mergedCosmic = prevCosmic ? { ...prevCosmic } : {};
              if (inCosmic) {
                if (inCosmic.zoneStages && typeof inCosmic.zoneStages === 'object' && !Array.isArray(inCosmic.zoneStages)) {
                  const cleanedStages = mergedCosmic.zoneStages && typeof mergedCosmic.zoneStages === 'object' ? { ...mergedCosmic.zoneStages } : {};
                  for (const [zk, zv] of Object.entries(inCosmic.zoneStages)) {
                    const n = Number(zv);
                    if (Number.isFinite(n) && n >= 0) cleanedStages[zk] = Math.min(6, Math.floor(n));
                  }
                  if (Object.keys(cleanedStages).length > 0) mergedCosmic.zoneStages = cleanedStages;
                }
                if (typeof inCosmic.lunarCredits === 'number' && Number.isFinite(inCosmic.lunarCredits) && inCosmic.lunarCredits >= 0) {
                  mergedCosmic.lunarCredits = Math.floor(inCosmic.lunarCredits);
                }
                if (typeof inCosmic.cosmocredits === 'number' && Number.isFinite(inCosmic.cosmocredits) && inCosmic.cosmocredits >= 0) {
                  mergedCosmic.cosmocredits = Math.floor(inCosmic.cosmocredits);
                }
                if (typeof inCosmic.syncedAt === 'number' && Number.isFinite(inCosmic.syncedAt) && inCosmic.syncedAt > 0) {
                  mergedCosmic.syncedAt = inCosmic.syncedAt;
                }
              }
              if (Object.keys(mergedCosmic).length > 0) merged.cosmicExploration = mergedCosmic;
            }
            return Object.keys(merged).length > 0 ? merged : undefined;
          };
          const mergedLifestyle = mergeLifestyleProgressionPayload(latestGlobalSnapshot?.lifestyleProgression, rawLifestyle, samePrevChar);
          const hasLifestylePayload = Boolean(
            rawLifestyle &&
              typeof rawLifestyle === 'object' &&
              (rawLifestyle.islandSanctuary || rawLifestyle.cosmicExploration)
          );
          const mergedCurrenciesState = mergeAndPersistDesktopCurrencies(body, charName, worldName);
          const resolvedCurrencies = mergedCurrenciesState && Object.keys(mergedCurrenciesState.currencies).length > 0 ? mergedCurrenciesState.currencies : undefined;
          const resolvedCurrenciesById = mergedCurrenciesState && Object.keys(mergedCurrenciesState.currenciesById).length > 0 ? mergedCurrenciesState.currenciesById : undefined;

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
            unlockedTitleIds: normalizedTitleIds,
            job: jobName,
            jobAbbr,
            level: jobLevel,
            ...(pluginVersion ? { pluginVersion } : {}),
            retainerNames: cleanRetainerNames,
            ...(Object.keys(cleanRetainerJobs).length > 0 ? { retainerJobs: cleanRetainerJobs } : {}),
            ...(resolvedCurrencies ? { currencies: resolvedCurrencies } : {}),
            ...(resolvedCurrenciesById ? { currenciesById: resolvedCurrenciesById } : {}),
            unlockedItemIds: normalizedUnlockIds,
            unlockedItemNames: normalizedUnlockNames,
            ...(hasAchievementPayload || normalizedAchievementIds.length > 0
              ? { unlockedAchievementIds: normalizedAchievementIds, completedAchievementIds: normalizedAchievementIds }
              : {}),
            ...(hasQuestPayload || normalizedQuestIds.length > 0 ? { completedQuestIds: normalizedQuestIds } : {}),
            ...(hasCardPayload || normalizedCardIds.length > 0 ? { unlockedCardIds: normalizedCardIds } : {}),
            ...(mergedFieldOps ? { fieldOperations: mergedFieldOps } : {}),
            ...(mergedLimitedJobs ? { limitedJobs: mergedLimitedJobs } : {}),
            ...(mergedLifestyle ? { lifestyleProgression: mergedLifestyle } : {}),
            equipped,
            items,
            receivedAt: Date.now(),
            summary: packetType === 'ITEM_LOOTED'
              ? `⚡ In-Game Loot Acquired: +${body.item?.quantity || body.quantity || 1}x ${body.item?.itemName || body.item?.name || (body.item?.itemId ? `Item #${body.item.itemId}` : 'Item')} (${charName})`
              : packetType === 'ITEM_USED'
              ? `⚡ In-Game Item Used: -${body.item?.quantity || body.quantity || 1}x ${body.item?.itemName || body.item?.name || (body.item?.itemId ? `Item #${body.item.itemId}` : 'Item')} (${charName})`
              : packetType === 'FULL_SYNC' || itemsCount > 0
              ? `⚡ Live In-Game Sync: ${itemsCount} items + ${equipped.length} gear slots updated from ${charName} (${worldName})`
              : `📡 In-Game Telemetry: ${body.summary || body.Summary || body.message || body.Message || packetType}`,
          };

          if (packet.type === 'FULL_SYNC' || packet.type === 'INVENTORY_SNAPSHOT' || itemsCount > 0) {
            latestGlobalSnapshot = packet;
            try {
              fs.writeFileSync(SNAPSHOT_CACHE_FILE, JSON.stringify(packet), 'utf-8');
            } catch {}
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

          globalEventLog.unshift(packet);
          if (globalEventLog.length > 100) globalEventLog.pop();

          if (!channelHistory.has(channel)) {
            channelHistory.set(channel, []);
          }
          const history = channelHistory.get(channel);
          history.push(packet);
          if (history.length > 50) history.shift();

          let recipientCount = 0;
          sseClients.forEach((client) => {
            try {
              client.res.write(`data: ${JSON.stringify(packet)}\n\n`);
              recipientCount++;
            } catch {}
          });

          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: true,
            channel,
            itemsReceived: itemsCount,
            character: charName,
            world: worldName,
            broadcastedTo: recipientCount,
            timestamp: Date.now(),
          }));
        } catch (err) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Failed to process JSON payload' }));
        }
      });
      return;
    }

    // Query latest snapshot
    if (pathname === '/api/relay/latest') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      if (latestGlobalSnapshot) {
        res.end(JSON.stringify({
          success: true,
          hasSnapshot: true,
          snapshot: latestGlobalSnapshot,
          currencies: latestGlobalSnapshot.currencies || cachedCurrencyState?.currencies || {},
          currenciesById: latestGlobalSnapshot.currenciesById || cachedCurrencyState?.currenciesById || {},
          itemCount: latestGlobalSnapshot.items?.length || 0,
          character: latestGlobalSnapshot.character || 'Warrior of Light',
          world: latestGlobalSnapshot.world || 'Eorzea',
          receivedAt: latestGlobalSnapshot.receivedAt || latestGlobalSnapshot.timestamp,
        }));
      } else {
        res.end(JSON.stringify({
          success: true,
          hasSnapshot: false,
          snapshot: null,
          currencies: cachedCurrencyState?.currencies || {},
          currenciesById: cachedCurrencyState?.currenciesById || {},
        }));
      }
      return;
    }

    // Read / persist wallet currency balances in Desktop mode
    if (pathname === '/api/relay/currencies') {
      if (req.method === 'POST') {
        let bodyData = '';
        req.on('data', (chunk) => { bodyData += chunk; });
        req.on('end', () => {
          try {
            const body = JSON.parse(bodyData || '{}');
            const replace = Boolean(body.replace);
            if (replace) {
              const { currencies, currenciesById } = extractDesktopCurrencyMaps(body);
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
              mergeAndPersistDesktopCurrencies(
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
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
              success: true,
              currencies: cachedCurrencyState?.currencies || {},
              currenciesById: cachedCurrencyState?.currenciesById || {},
              updatedAt: cachedCurrencyState?.updatedAt || Date.now(),
            }));
          } catch {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Invalid currency JSON payload' }));
          }
        });
        return;
      }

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
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({
        success: true,
        currencies,
        currenciesById,
        character: cachedCurrencyState?.character || latestGlobalSnapshot?.character || null,
        world: cachedCurrencyState?.world || latestGlobalSnapshot?.world || null,
        updatedAt: cachedCurrencyState?.updatedAt || null,
      }));
      return;
    }

    // Query events
    if (pathname === '/api/relay/events') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        success: true,
        count: globalEventLog.length,
        events: globalEventLog,
        hasSnapshot: !!latestGlobalSnapshot,
        snapshotTimestamp: latestGlobalSnapshot?.receivedAt || latestGlobalSnapshot?.timestamp || null,
        snapshotItemCount: latestGlobalSnapshot?.items?.length || 0,
        snapshotCharacter: latestGlobalSnapshot?.character || null,
        snapshotWorld: latestGlobalSnapshot?.world || null,
      }));
      return;
    }

    // Status diagnostic
    if (pathname === '/api/relay/status') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        status: 'active',
        mode: 'electron-desktop',
        sseSubscribers: sseClients.size,
        hasSnapshot: !!latestGlobalSnapshot,
        snapshotItemCount: latestGlobalSnapshot?.items?.length || 0,
        snapshotCharacter: latestGlobalSnapshot?.character || null,
        snapshotWorld: latestGlobalSnapshot?.world || null,
        snapshotTime: latestGlobalSnapshot?.receivedAt || null,
        pluginVersion: latestGlobalSnapshot?.pluginVersion || null,
      }));
      return;
    }

    // Purge endpoint
    if (pathname === '/api/relay/purge' && req.method === 'POST') {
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
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: true, message: 'Desktop cache cleared' }));
      return;
    }

    // Lodestone Character Search
    if (pathname === '/api/character/search') {
      const name = parsedUrl.searchParams.get('name') || '';
      const server = parsedUrl.searchParams.get('server') || '';

      if (!name) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Character name is required' }));
        return;
      }

      const trimmedName = name.trim();
      const serverStr = server.trim();

      (async () => {
        // 1. Official Lodestone Web Scraper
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
            const results = [];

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
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({
                Results: results,
                Pagination: { PageTotal: 1, ResultsTotal: results.length },
              }));
              return;
            }
          }
        } catch (err) {
          console.warn('[Desktop Lodestone] Scraper notice:', err.message);
        }

        // 2. Secondary XIVAPI fallback
        try {
          const xivUrl = `https://xivapi.com/character/search?name=${encodeURIComponent(trimmedName)}${
            serverStr ? `&server=${encodeURIComponent(serverStr)}` : ''
          }&limit=10`;
          const xivRes = await fetch(xivUrl, {
            headers: { 'User-Agent': 'EorzeaLootLedger-Desktop/2.0' },
          });
          if (xivRes.ok) {
            const xivJson = await xivRes.json();
            if (xivJson && Array.isArray(xivJson.Results) && xivJson.Results.length > 0) {
              const mapped = xivJson.Results.map((r) => {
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

              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({
                Results: mapped,
                Pagination: { PageTotal: 1, ResultsTotal: mapped.length },
              }));
              return;
            }
          }
        } catch (e) {
          console.warn('[Desktop XIVAPI] Notice:', e.message);
        }

        // 3. Return empty list instead of fabricating mock character entries
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          Results: [],
          Pagination: { PageTotal: 0, ResultsTotal: 0 },
        }));
      })();
      return;
    }

    // Lodestone Character Profile Details
    if (pathname.startsWith('/api/character/')) {
      const charId = pathname.replace('/api/character/', '').trim();
      (async () => {
        const decodeHtmlEntities = (str) =>
          String(str || '')
            .replace(/&#39;/g, "'")
            .replace(/&apos;/g, "'")
            .replace(/&amp;/g, '&')
            .replace(/&quot;/g, '"')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .trim();
        const isInvalidJobLabel = (val) =>
          !val || /mog station|optional item|high quality|collectable|adventurer/i.test(val);

        try {
          const url = `https://na.finalfantasyxiv.com/lodestone/character/${charId}/`;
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
            const nameMatch = html.match(/<p class="frame__chara__name">([^<]+)<\/p>/);
            const titleMatch = html.match(/<p class="frame__chara__title">([^<]+)<\/p>/);
            const worldMatch = html.match(/class="frame__chara__world"[^>]*>([\s\S]*?)<\/p>/);
            const avatarMatch = html.match(/class="frame__chara__face">\s*<img src="([^"]+)"/);
            const portraitMatch = html.match(/class="character__detail__image">\s*<a href="([^"]+)"/);
            const levelMatch = html.match(/class="character__class__level">\s*LEVEL\s*(\d+)/i);

            const classIconBlockMatch = html.match(/<div class="character__class_icon"[^>]*>([\s\S]{0,450}?)<\/div>/i);
            const classNameTagMatch = html.match(/<p class="character__class__name"[^>]*>([^<]+)<\/p>/i);
            let rawJobCandidate = '';
            if (classIconBlockMatch) {
              const attrMatch = classIconBlockMatch[1].match(/(?:data-tooltip|alt|title)="([^"]+)"/i);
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
              const worldParts = cleanWorld.split(/\s+/);
              if (worldParts[0]) server = worldParts[0];
              if (worldParts[1]) dc = worldParts[1];
            }

            // Scrape equipped gear tooltips from Lodestone lazy_load_url endpoints
            const slotIndexMap = {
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
            const lazyUrls = Array.from(new Set(Array.from(html.matchAll(/data-lazy_load_url="([^"]+)"/g)).map((m) => m[1])));
            const equippedList = [];
            const equippedGearMap = {};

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
                    const isHQ = itemNameMatch[1].includes('\uE03C') || itemNameMatch[1].includes('icon');
                    const cleanName = decodeHtmlEntities(
                      itemNameMatch[1].replace(/<[^>]+>/g, '').replace(/\uE03C/g, '')
                    );
                    const rawIlvl = ilvlMatch ? Number(ilvlMatch[1]) : 1;
                    const finalIlvl = slotKey === 'soul_crystal' ? 1 : rawIlvl;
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
              const charData = {
                ID: charId,
                Name: decodeHtmlEntities(nameMatch[1]),
                Server: server,
                DC: dc,
                Avatar: avatarMatch ? avatarMatch[1] : '',
                Portrait: portraitMatch ? portraitMatch[1] : (avatarMatch ? avatarMatch[1].replace(/fc0\.jpg/, 'fl0.jpg') : ''),
                Title: { Name: cleanScrapedTitle },
                FreeCompanyName: fcName,
                GrandCompanyName: gcName,
                ActiveClassJob: {
                  Level: levelMatch ? parseInt(levelMatch[1], 10) : 0,
                  UnlockedState: { Name: jobName || '' },
                },
                EquippedGear: equippedGearMap,
                RawEquipped: equippedList,
              };

              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ Character: charData }));
              return;
            }
          }
        } catch (err) {
          console.warn('[Desktop Lodestone Detail] Notice:', err.message);
        }

        // XIVAPI fallback
        try {
          const xivRes = await fetch(`https://xivapi.com/character/${charId}?data=CJ`);
          if (xivRes.ok) {
            const xivData = await xivRes.json();
            if (xivData && xivData.Character) {
              const c = xivData.Character;
              const avatar = c.Avatar || '';
              const portrait = c.Portrait || (avatar ? avatar.replace(/fc0\.jpg/, 'fl0.jpg') : '');
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({
                Character: {
                  ID: String(c.ID || charId),
                  Name: c.Name || '',
                  Server: c.Server || '',
                  DC: c.DC || '',
                  Avatar: avatar,
                  Portrait: portrait,
                  Title: { Name: c.Title?.Name || '' },
                  FreeCompanyName: c.FreeCompanyName || '',
                  GrandCompanyName: c.GrandCompanyName || '',
                  ActiveClassJob: {
                    Level: c.ActiveClassJob?.Level || 0,
                    UnlockedState: { Name: c.ActiveClassJob?.UnlockedState?.Name || '' },
                  },
                },
              }));
              return;
            }
          }
        } catch {}

        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Character profile could not be loaded from Lodestone.' }));
      })();
      return;
    }

    // Channel history endpoint
    if (pathname === '/api/relay/history') {
      const channel = parsedUrl.searchParams.get('channel') || 'default';
      const history = channelHistory.get(channel) || [];
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ channel, count: history.length, events: history }));
      return;
    }

    // Scan workspace / cache endpoint
    if (pathname === '/api/relay/scan-workspace' && req.method === 'POST') {
      if (latestGlobalSnapshot && Array.isArray(latestGlobalSnapshot.items) && latestGlobalSnapshot.items.length > 0) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          found: true,
          count: latestGlobalSnapshot.items.length,
          character: latestGlobalSnapshot.character || '',
          world: latestGlobalSnapshot.world || '',
          file: 'desktop-cache',
          snapshot: latestGlobalSnapshot,
        }));
      } else {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          found: false,
          count: 0,
          message: 'No cached inventory snapshot found yet.',
        }));
      }
      return;
    }

    // Single item resolver
    if (pathname.startsWith('/api/item/')) {
      const id = parseInt(pathname.replace('/api/item/', '').trim(), 10);
      if (!id || isNaN(id)) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Valid item ID required' }));
        return;
      }
      (async () => {
        const item = await resolveItemDataFromRemote(id);
        if (item) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(item));
        } else {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: `Item ${id} not found` }));
        }
      })();
      return;
    }

    // Item search by name (XIVAPI v2 first, GarlandTools fallback with _hr1 icons)
    if (pathname === '/api/item-search') {
      const query = (parsedUrl.searchParams.get('q') || parsedUrl.searchParams.get('query') || parsedUrl.searchParams.get('name') || '').trim();
      if (query.length < 2) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Query string required' }));
        return;
      }
      (async () => {
        try {
          const cleanQ = query.replace(/"/g, '');
          const v2Url = `https://v2.xivapi.com/api/search?sheets=Item&query=${encodeURIComponent(`Name~"${cleanQ}"`)}&fields=Name,Icon,LevelItem.value,EquipSlotCategory.row_id,Rarity,ItemUICategory.Name&limit=8`;
          const v2Res = await fetch(v2Url);
          if (v2Res.ok) {
            const v2Json = await v2Res.json();
            const v2Results = Array.isArray(v2Json?.results) ? v2Json.results : [];
            if (v2Results.length > 0) {
              const lowerQ = query.toLowerCase();
              const best =
                v2Results.find((r) => String(r?.fields?.Name || '').toLowerCase() === lowerQ && Number(r?.fields?.EquipSlotCategory?.row_id || 0) > 0) ||
                v2Results.find((r) => String(r?.fields?.Name || '').toLowerCase() === lowerQ) ||
                v2Results[0];
              if (best?.fields?.Name) {
                const id = Number(best.row_id);
                const iconPath = best.fields.Icon?.path_hr1 || best.fields.Icon?.path || '';
                const equipSlotId = Number(best.fields.EquipSlotCategory?.row_id || best.fields.EquipSlotCategory?.value || 0);
                const itemObj = {
                  id,
                  name: best.fields.Name,
                  icon: iconPath ? formatXivapiAssetUrl(iconPath) : '',
                  itemLevel: Number(best.fields.LevelItem?.value || 1),
                  equipSlotCategory: equipSlotId,
                  category: best.fields.ItemUICategory?.fields?.Name || 'Gear & Glamour',
                  rarity: best.fields.Rarity === 7 ? 'relic' : best.fields.Rarity >= 3 ? 'rare' : 'common',
                };
                if (id > 0) {
                  itemMetadataCache[id] = itemObj;
                  saveItemMetadataCache();
                }
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: true, item: itemObj, results: v2Results }));
                return;
              }
            }
          }
        } catch {}

        try {
          const searchRes = await fetch(`https://www.garlandtools.org/api/search.php?text=${encodeURIComponent(query)}&lang=en&type=item`);
          if (searchRes.ok) {
            const list = await searchRes.json();
            if (Array.isArray(list) && list.length > 0) {
              const match = list.find((x) => x.obj?.n?.toLowerCase() === query.toLowerCase()) || list[0];
              if (match?.obj) {
                const it = match.obj;
                const id = Number(it.i || match.id);
                const itemObj = {
                  id,
                  name: it.n,
                  icon: it.c ? formatXivapiAssetUrl(it.c) : '',
                  itemLevel: it.l || 1,
                  category: it.t || 'Gear & Glamour',
                  rarity: it.r >= 3 ? 'rare' : 'common',
                };
                if (id > 0) {
                  itemMetadataCache[id] = itemObj;
                  saveItemMetadataCache();
                }
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: true, item: itemObj, results: list.slice(0, 8) }));
                return;
              }
            }
          }
        } catch {}
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: `No item found for "${query}"` }));
      })();
      return;
    }

    // Universalis Market Board Price Proxy
    if (pathname === '/api/market/price') {
      const itemId = parsedUrl.searchParams.get('itemId');
      const worldName = parsedUrl.searchParams.get('world') || 'Gilgamesh';
      if (!itemId) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'itemId is required' }));
        return;
      }
      (async () => {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 5000);
          const url = `https://universalis.app/api/v2/${encodeURIComponent(worldName)}/${itemId}?listings=50&entries=50`;
          const response = await fetch(url, { signal: controller.signal });
          clearTimeout(timeout);
          if (response.ok) {
            const data = await response.json();
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(data));
            return;
          }
        } catch {}
        const mockPrice = Math.floor(Math.random() * 45000) + 1200;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          itemId: Number(itemId),
          worldName,
          minPrice: mockPrice,
          currentAveragePrice: Math.round(mockPrice * 1.08),
          unitsForSale: 12,
          lastUploadTime: Date.now() - 3600000,
          listings: [
            { pricePerUnit: mockPrice, quantity: 10, total: mockPrice * 10, hq: true, retainerName: 'IronworksBot' },
          ],
        }));
      })();
      return;
    }

    // Batch item resolver (parallel chunks with disk cache)
    if (pathname === '/api/items/resolve' && req.method === 'POST') {
      let bodyData = '';
      req.on('data', (chunk) => { bodyData += chunk; });
      req.on('end', async () => {
        try {
          const body = JSON.parse(bodyData || '{}');
          const rawIds = body.ids || body.itemIds || [];
          const uniqueIds = Array.from(new Set(rawIds.map((x) => Number(x)).filter((x) => !isNaN(x) && x > 0)));
          const results = {};

          for (let i = 0; i < uniqueIds.length; i += 25) {
            const chunk = uniqueIds.slice(i, i + 25);
            await Promise.all(
              chunk.map(async (id) => {
                const item = await resolveItemDataFromRemote(id);
                if (item) {
                  results[id] = item;
                }
              })
            );
          }

          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true, count: Object.keys(results).length, items: results }));
        } catch {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true, count: 0, items: {} }));
        }
      });
      return;
    }

    // Batch resolve items by exact English name (used by Duty Loot & Collectibles icons in Desktop mode)
    if (pathname === '/api/items/resolve-names' && req.method === 'POST') {
      let bodyData = '';
      req.on('data', (chunk) => { bodyData += chunk; });
      req.on('end', async () => {
        try {
          const body = JSON.parse(bodyData || '{}');
          const rawNames = Array.isArray(body.names) ? body.names : [];
          const knownIdsRaw = body.knownIds && typeof body.knownIds === 'object' ? body.knownIds : {};
          const uniqueNames = Array.from(
            new Set(rawNames.map((n) => (typeof n === 'string' ? n.trim() : '')).filter((n) => n.length >= 2))
          ).slice(0, 80);

          const resolvedByLowerName = {};
          const cacheByLowerName = new Map();
          for (const cached of Object.values(itemMetadataCache)) {
            if (cached && cached.name && cached.icon && !cached.icon.includes('garlandtools.org/files/icons/')) {
              cacheByLowerName.set(String(cached.name).toLowerCase(), cached);
            }
          }

          const stillMissing = [];
          for (const name of uniqueNames) {
            const lower = name.toLowerCase();
            const cached = cacheByLowerName.get(lower);
            if (cached && cached.icon) {
              resolvedByLowerName[lower] = { id: Number(cached.id) || 0, name: cached.name, icon: cached.icon };
              continue;
            }
            const kid = Number(knownIdsRaw[name] ?? knownIdsRaw[lower] ?? 0);
            if (kid > 0 && kid < 500000) {
              const resolved = await resolveItemDataFromRemote(kid);
              if (resolved?.icon && resolved.name?.toLowerCase() === lower) {
                resolvedByLowerName[lower] = { id: Number(resolved.id) || kid, name: resolved.name, icon: resolved.icon };
                continue;
              }
            }
            stillMissing.push(name);
          }

          for (let i = 0; i < stillMissing.length; i += 4) {
            const chunk = stillMissing.slice(i, i + 4);
            await Promise.all(
              chunk.map(async (name) => {
                const lower = name.toLowerCase();
                try {
                  const cleanQuery = name.replace(/"/g, '');
                  const v2Res = await fetch(
                    `https://v2.xivapi.com/api/search?sheets=Item&query=${encodeURIComponent(`Name~"${cleanQuery}"`)}&fields=Name,Icon,LevelItem.value,EquipSlotCategory.row_id,ItemUICategory.Name&limit=6`
                  );
                  if (v2Res.ok) {
                    const v2Json = await v2Res.json();
                    const list = Array.isArray(v2Json?.results) ? v2Json.results : [];
                    const best = list.sort((a, b) => {
                      const aScore = (String(a?.fields?.Name || '').toLowerCase() === lower ? 100 : 0) + (Number(a?.fields?.EquipSlotCategory?.row_id || 0) > 0 ? 50 : 0);
                      const bScore = (String(b?.fields?.Name || '').toLowerCase() === lower ? 100 : 0) + (Number(b?.fields?.EquipSlotCategory?.row_id || 0) > 0 ? 50 : 0);
                      return bScore - aScore;
                    })[0];
                    if (best?.fields?.Name) {
                      const iconPath = best.fields.Icon?.path_hr1 || best.fields.Icon?.path || '';
                      const iconUrl = iconPath ? formatXivapiAssetUrl(iconPath) : '';
                      if (iconUrl) {
                        const id = Number(best.row_id);
                        resolvedByLowerName[lower] = { id, name: best.fields.Name, icon: iconUrl };
                        if (id > 0) {
                          const equipSlotId = Number(best.fields.EquipSlotCategory?.row_id || best.fields.EquipSlotCategory?.value || 0);
                          itemMetadataCache[id] = {
                            id,
                            name: best.fields.Name,
                            icon: iconUrl,
                            itemLevel: Number(best.fields.LevelItem?.value || 1),
                            equipSlotCategory: equipSlotId,
                            category: best.fields.ItemUICategory?.fields?.Name || 'Gear & Glamour',
                          };
                          saveItemMetadataCache();
                        }
                        return;
                      }
                    }
                  }
                } catch {}

                try {
                  const gtRes = await fetch(`https://www.garlandtools.org/api/search.php?text=${encodeURIComponent(name)}&lang=en&type=item`);
                  if (gtRes.ok) {
                    const list = await gtRes.json();
                    if (Array.isArray(list) && list.length > 0) {
                      const best = list.find((x) => x.obj?.n?.toLowerCase() === lower) || list[0];
                      if (best?.obj?.c) {
                        const id = Number(best.obj.i || best.id);
                        const iconUrl = formatXivapiAssetUrl(best.obj.c);
                        if (iconUrl) {
                          resolvedByLowerName[lower] = { id, name: best.obj.n, icon: iconUrl };
                        }
                      }
                    }
                  }
                } catch {}
              })
            );
          }

          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true, count: Object.keys(resolvedByLowerName).length, items: resolvedByLowerName }));
        } catch {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true, count: 0, items: {} }));
        }
      });
      return;
    }

    // Dynamic Duty Loot endpoint for Desktop mode (resolves GarlandTools + XIVAPI v2 _hr1 icons)
    if (pathname.startsWith('/api/compendium/duty/')) {
      const contentId = Number(pathname.replace('/api/compendium/duty/', '').trim());
      if (!contentId || isNaN(contentId)) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Valid contentId is required' }));
        return;
      }
      const dutyId = parsedUrl.searchParams.get('dutyId') || `cfc-${contentId}`;
      const dutyName = parsedUrl.searchParams.get('name') || `Duty #${contentId}`;
      const expansion = parsedUrl.searchParams.get('expansion') || 'A Realm Reborn';
      const dutyType = parsedUrl.searchParams.get('dutyType') || 'dungeons';
      const itemLevelParam = parsedUrl.searchParams.get('ilvl');
      const fallbackIlvl = itemLevelParam ? Number(itemLevelParam) : 1;

      (async () => {
        try {
          const isTrial = dutyType === 'trials';
          const isExOrUnreal = isTrial && /(\((?:extreme|unreal)\)|minstrel's ballad|urth's fount)/i.test(dutyName);
          const isNormalTrial = isTrial && !isExOrUnreal;

          const rewardIds = [];
          let patch;
          let unlockNote;

          const gtRes = await fetch(`https://www.garlandtools.org/db/doc/instance/en/2/${contentId}.json`);
          if (gtRes.ok) {
            const gt = await gtRes.json();
            const inst = gt?.instance;
            if (inst) {
              if (inst.patch !== undefined && inst.patch !== null) {
                const pStr = String(inst.patch);
                patch = pStr.includes('.') ? pStr : `${pStr}.0`;
              }
              if (Array.isArray(inst.rewards)) inst.rewards.forEach((id) => Number(id) > 0 && rewardIds.push(Number(id)));
              if (Array.isArray(inst.coffers)) inst.coffers.forEach((c) => Array.isArray(c?.items) && c.items.forEach((id) => Number(id) > 0 && rewardIds.push(Number(id))));
              if (Array.isArray(inst.fights)) {
                inst.fights.forEach((f) => {
                  if (Array.isArray(f?.treasures)) f.treasures.forEach((id) => Number(id) > 0 && rewardIds.push(Number(id)));
                  if (Array.isArray(f?.coffers)) f.coffers.forEach((c) => Array.isArray(c?.items) && c.items.forEach((id) => Number(id) > 0 && rewardIds.push(Number(id))));
                  if (Array.isArray(f?.coffer?.items)) f.coffer.items.forEach((id) => Number(id) > 0 && rewardIds.push(Number(id)));
                });
              }
              if (Array.isArray(gt?.partials)) {
                const q = gt.partials.find((p) => p?.type === 'quest' && p?.obj?.n);
                if (q?.obj?.n) unlockNote = `Unlocked via "${q.obj.n}"`;
              }
            }
          }

          const uniqueIds = Array.from(new Set(rewardIds));
          const itemRows = [];
          for (let i = 0; i < uniqueIds.length; i += 80) {
            const chunk = uniqueIds.slice(i, i + 80);
            try {
              const xRes = await fetch(
                `https://v2.xivapi.com/api/sheet/Item?rows=${chunk.join(',')}&fields=Name,Icon,LevelItem.value,EquipSlotCategory.row_id,ItemUICategory.row_id,ItemUICategory.Name,ClassJobCategory.Name,ItemAction.Action.row_id`
              );
              if (xRes.ok) {
                const xJson = await xRes.json();
                if (Array.isArray(xJson?.rows)) itemRows.push(...xJson.rows);
              }
            } catch {}
          }

          const rareDrops = [];
          const seenRare = new Set();
          const gearDrops = [];
          const seenGear = new Set();

          const mapSlot = (uiCatId, equipSlotId) => {
            if (uiCatId === 34 || equipSlotId === 3) return 'Head';
            if (uiCatId === 35 || equipSlotId === 4 || equipSlotId === 15 || equipSlotId === 16) return 'Body';
            if (uiCatId === 37 || equipSlotId === 5) return 'Hands';
            if (uiCatId === 36 || equipSlotId === 7 || equipSlotId === 18) return 'Legs';
            if (uiCatId === 38 || equipSlotId === 8) return 'Feet';
            if (uiCatId === 41 || equipSlotId === 9) return 'Earrings';
            if (uiCatId === 40 || equipSlotId === 10) return 'Necklace';
            if (uiCatId === 42 || equipSlotId === 11) return 'Bracelets';
            if (uiCatId === 43 || equipSlotId === 12) return 'Ring';
            const isWeapon = (uiCatId >= 1 && uiCatId <= 11) || uiCatId === 84 || (uiCatId >= 87 && uiCatId <= 89) || (uiCatId >= 96 && uiCatId <= 98) || (uiCatId >= 105 && uiCatId <= 111);
            if (isWeapon || equipSlotId === 1 || equipSlotId === 2 || equipSlotId === 13) return isWeapon ? 'Weapon' : null;
            return null;
          };

          const inferRole = (itemName, uiCatId, jobCat) => {
            const n = String(itemName || '').toLowerCase();
            if (n.includes('of fending')) return 'Fending';
            if (n.includes('of maiming')) return 'Maiming';
            if (n.includes('of striking') || n.includes('of slaying')) return 'Striking';
            if (n.includes('of scouting')) return 'Scouting';
            if (n.includes('of aiming')) return 'Aiming';
            if (n.includes('of casting')) return 'Casting';
            if (n.includes('of healing')) return 'Healing';
            if ([2, 3, 11, 87, 106].includes(uiCatId)) return 'Fending';
            if ([5, 108].includes(uiCatId)) return 'Maiming';
            if ([1, 96].includes(uiCatId)) return 'Striking';
            if ([84, 110].includes(uiCatId)) return 'Scouting';
            if ([4, 88, 107].includes(uiCatId)) return 'Aiming';
            if ([6, 7, 10, 97, 105, 111].includes(uiCatId)) return 'Casting';
            if ([8, 9, 89, 98, 109].includes(uiCatId)) return 'Healing';
            const j = String(jobCat || '').toUpperCase();
            if (/\b(WHM|CNJ|SCH|AST|SGE)\b/.test(j) && !/\b(BLM|THM)\b/.test(j)) return 'Healing';
            if (/\b(BLM|THM|SMN|RDM|PCT|BLU)\b/.test(j)) return 'Casting';
            return 'Striking';
          };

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
            const iconPath = f.Icon?.path_hr1 || f.Icon?.path || '';
            const icon = iconPath ? formatXivapiAssetUrl(iconPath) : undefined;

            let colCat = null;
            if (actionId === 1322 || (uiCatId === 63 && (/\b(whistle|horn|identification key|flute|trumpet)\b/.test(lowerName) || lowerName.startsWith('wings of ')))) colCat = 'Mounts';
            else if (actionId === 20086) colCat = 'Fashion Accessories';
            else if (uiCatId === 81 || actionId === 853) colCat = 'Minions';
            else if (uiCatId === 86) colCat = 'Triple Triad Cards';
            else if (uiCatId === 94) colCat = 'Orchestrion Rolls';

            if (colCat && !seenRare.has(lowerName)) {
              seenRare.add(lowerName);
              rareDrops.push({
                id: `${dutyId}-rare-${id}`,
                itemId: id,
                icon,
                name,
                category: colCat,
                dropSource: colCat === 'Triple Triad Cards' ? 'Duty Completion / Coffer' : 'Boss Chest Drop',
                expansion,
                dutyId,
                dutyName,
                dutyType,
              });
              continue;
            }

            if (equipSlotId > 0) {
              const slot = mapSlot(uiCatId, equipSlotId);
              if (!slot) continue;
              if (isNormalTrial && slot !== 'Weapon') continue;
              if (seenGear.has(lowerName)) continue;
              seenGear.add(lowerName);
              const role = inferRole(name, uiCatId, f.ClassJobCategory?.fields?.Name || '');
              gearDrops.push({
                id: `${dutyId}-gear-${id}`,
                itemId: id,
                icon,
                name,
                role,
                slot,
                itemLevel: ilvl > 1 ? ilvl : fallbackIlvl,
                dropSource: `${dutyName} ${role} Set`,
              });
            }
          }

          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: true,
            dutyId,
            contentId,
            patch,
            unlockNote,
            rareDrops,
            gearDrops,
            resolvedAt: Date.now(),
          }));
        } catch {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, dutyId, contentId, rareDrops: [], gearDrops: [] }));
        }
      })();
      return;
    }

    // GitHub Releases Update Check Proxy (returns 200 OK JSON even when GitHub returns 404)
    if (pathname === '/api/app/latest-release') {
      const GITHUB_RELEASE_REPO = 'Stamoose/Eorzea-Loot-Ledger';
      const htmlUrlFallback = `https://github.com/${GITHUB_RELEASE_REPO}/releases`;
      (async () => {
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
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(
              JSON.stringify({
                success: true,
                unpublished: true,
                status: 404,
                htmlUrl: htmlUrlFallback,
                statusMessage: 'No published releases yet',
              })
            );
            return;
          }

          if (!ghRes.ok) {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(
              JSON.stringify({
                success: false,
                unavailable: true,
                status: ghRes.status,
                htmlUrl: htmlUrlFallback,
              })
            );
            return;
          }

          const data = await ghRes.json();
          const tagName = String(data.tag_name || data.name || '');
          let cleanVersion = tagName.replace(/^v/i, '').trim();
          let downloadUrl = data.html_url || htmlUrlFallback;
          let latestYmlUrl;

          if (Array.isArray(data.assets)) {
            const latestYmlAsset = data.assets.find(
              (a) => a && a.name && a.name.toLowerCase() === 'latest.yml'
            );
            if (latestYmlAsset && latestYmlAsset.browser_download_url) {
              latestYmlUrl = latestYmlAsset.browser_download_url;
            }
            const exeAsset = data.assets.find(
              (a) => a && a.name && (a.name.endsWith('.exe') || a.name.includes('SETUP'))
            );
            if (exeAsset && exeAsset.browser_download_url) {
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
                if (match && match[1]) {
                  cleanVersion = match[1].trim();
                }
              }
            } catch {}
          }

          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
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
            })
          );
        } catch {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              success: false,
              unavailable: true,
              htmlUrl: htmlUrlFallback,
            })
          );
        }
      })();
      return;
    }

    // Default 404 for unhandled API routes
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Endpoint not found' }));
  });

  server.listen(PORT, '127.0.0.1', () => {
    console.log(`[Desktop Engine] Embedded Relay Server listening on http://127.0.0.1:${PORT}`);
  });

  server.on('error', (e) => {
    console.warn(`[Desktop Engine] Embedded Relay Server port ${PORT} busy or restricted:`, e.message);
  });
}

let autoUpdater = null;
try {
  ({ autoUpdater } = require('electron-updater'));
} catch {}

function getAppVersion() {
  try {
    const pkgPath = path.join(__dirname, '..', 'package.json');
    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
      if (pkg && pkg.version) return String(pkg.version).trim();
    }
  } catch {}
  return app.getVersion();
}

function isPortableBuild() {
  if (process.env.PORTABLE_EXECUTABLE_DIR || process.env.PORTABLE_EXECUTABLE_FILE) {
    return true;
  }
  if (!app.isPackaged) {
    return false;
  }
  try {
    const execDir = path.dirname(process.execPath);
    const execDirLower = execDir.toLowerCase();
    const exeNameLower = path.basename(process.execPath).toLowerCase();
    const tempDirLower = app.getPath('temp').toLowerCase();

    if (
      exeNameLower.includes('portable') ||
      (tempDirLower && execDirLower.startsWith(tempDirLower))
    ) {
      return true;
    }

    const hasAppUpdateYml = fs.existsSync(
      path.join(process.resourcesPath || execDir, 'app-update.yml')
    );
    const hasUninstaller = fs.existsSync(
      path.join(execDir, 'Uninstall Eorzea Loot Ledger.exe')
    );
    if (hasAppUpdateYml || hasUninstaller) {
      return false;
    }

    const isStandardInstallPath =
      execDirLower.includes('\\program files') ||
      execDirLower.includes('\\appdata\\local\\programs');
    if (!isStandardInstallPath) {
      return true;
    }
  } catch {}
  return false;
}

function loadDesktopConfig() {
  try {
    if (fs.existsSync(DESKTOP_CONFIG_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DESKTOP_CONFIG_FILE, 'utf-8'));
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {}
  return {};
}

function saveDesktopConfig(nextConfig) {
  try {
    fs.writeFileSync(DESKTOP_CONFIG_FILE, JSON.stringify(nextConfig, null, 2), 'utf-8');
  } catch {}
}

function getBundledPluginStatus() {
  const candidates = [];
  if (process.resourcesPath) {
    candidates.push(path.join(process.resourcesPath, 'dalamud-plugin'));
  }
  candidates.push(path.join(__dirname, '..', 'dist-plugin'));

  for (const dir of candidates) {
    try {
      const dllPath = path.join(dir, 'EorzeaLootLedger.dll');
      const jsonPath = path.join(dir, 'EorzeaLootLedger.json');
      if (fs.existsSync(dllPath) && fs.existsSync(jsonPath)) {
        return { available: true, dir, dllPath, jsonPath };
      }
    } catch {}
  }

  return {
    available: false,
    dir: candidates[0] || '',
    dllPath: '',
    jsonPath: '',
  };
}

function syncBundledPluginToFolder(targetDir) {
  const cleanDir = typeof targetDir === 'string' ? targetDir.trim() : '';
  if (!cleanDir) {
    return { success: false, error: 'No Dalamud plugin folder is linked.' };
  }

  const bundled = getBundledPluginStatus();
  if (!bundled.available) {
    return {
      success: false,
      targetDir: cleanDir,
      error: 'Bundled plugin files were not found in this build. Download EorzeaLootLedger-Plugin.zip from GitHub Releases.',
    };
  }

  try {
    if (!fs.existsSync(cleanDir)) {
      fs.mkdirSync(cleanDir, { recursive: true });
    }

    const copiedFiles = [];
    const destDll = path.join(cleanDir, 'EorzeaLootLedger.dll');
    const destJson = path.join(cleanDir, 'EorzeaLootLedger.json');

    fs.copyFileSync(bundled.dllPath, destDll);
    copiedFiles.push('EorzeaLootLedger.dll');
    fs.copyFileSync(bundled.jsonPath, destJson);
    copiedFiles.push('EorzeaLootLedger.json');

    const bundledIcon = path.join(bundled.dir, 'images', 'icon.png');
    if (fs.existsSync(bundledIcon)) {
      const destImagesDir = path.join(cleanDir, 'images');
      if (!fs.existsSync(destImagesDir)) {
        fs.mkdirSync(destImagesDir, { recursive: true });
      }
      fs.copyFileSync(bundledIcon, path.join(destImagesDir, 'icon.png'));
      copiedFiles.push('images/icon.png');
    }

    const appVersion = getAppVersion();
    const cfg = loadDesktopConfig();
    saveDesktopConfig({
      ...cfg,
      dalamudPluginDir: cleanDir,
      lastSyncedAppVersion: appVersion,
      lastPluginSyncAt: Date.now(),
    });

    return {
      success: true,
      targetDir: cleanDir,
      copiedFiles,
      appVersion,
    };
  } catch (err) {
    const code = err && err.code ? ` (${err.code})` : '';
    const isLocked = err && (err.code === 'EBUSY' || err.code === 'EPERM' || err.code === 'EACCES');
    return {
      success: false,
      targetDir: cleanDir,
      error: isLocked
        ? `Could not overwrite EorzeaLootLedger.dll${code} because FFXIV/Dalamud may currently have it open. Close FFXIV or disable the plugin in /xlplugins and retry.`
        : `Failed to copy plugin files${code}: ${err?.message || 'Unknown error'}`,
    };
  }
}

function getPluginSyncInfo() {
  const cfg = loadDesktopConfig();
  const bundled = getBundledPluginStatus();
  return {
    isPortable: isPortableBuild(),
    linkedDir: typeof cfg.dalamudPluginDir === 'string' ? cfg.dalamudPluginDir : '',
    bundledAvailable: bundled.available,
    bundledDir: bundled.dir,
    lastSyncedAppVersion: cfg.lastSyncedAppVersion || '',
    lastPluginSyncAt: cfg.lastPluginSyncAt || 0,
  };
}

let currentUpdaterStatus = { status: 'idle', version: getAppVersion() };
let pendingUpdateVersion = '';

function sendUpdaterStatus(payload) {
  const next = {
    ...(payload || {}),
    timestamp: Date.now(),
  };
  currentUpdaterStatus = next;
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('updater-status', next);
  }
}

function parseSemVerParts(rawVersion) {
  const cleaned = String(rawVersion || '')
    .trim()
    .replace(/^v/i, '')
    .split('+')[0];
  const [corePart, ...preParts] = cleaned.split('-');
  const core = (corePart || '0.0.0').split('.').map((seg) => {
    const n = parseInt(seg, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  });
  const preRaw = preParts.join('-').trim();
  const prerelease = preRaw ? preRaw.split('.').filter(Boolean) : [];
  return {
    major: core[0] ?? 0,
    minor: core[1] ?? 0,
    patch: core[2] ?? 0,
    prerelease,
  };
}

function compareSemVer(a, b) {
  const va = parseSemVerParts(a);
  const vb = parseSemVerParts(b);
  if (va.major !== vb.major) return va.major > vb.major ? 1 : -1;
  if (va.minor !== vb.minor) return va.minor > vb.minor ? 1 : -1;
  if (va.patch !== vb.patch) return va.patch > vb.patch ? 1 : -1;
  if (va.prerelease.length === 0 && vb.prerelease.length > 0) return 1;
  if (va.prerelease.length > 0 && vb.prerelease.length === 0) return -1;
  const maxLen = Math.max(va.prerelease.length, vb.prerelease.length);
  for (let i = 0; i < maxLen; i += 1) {
    const pa = va.prerelease[i];
    const pb = vb.prerelease[i];
    if (pa === undefined) return -1;
    if (pb === undefined) return 1;
    const na = /^\d+$/.test(pa) ? Number(pa) : NaN;
    const nb = /^\d+$/.test(pb) ? Number(pb) : NaN;
    if (!Number.isNaN(na) && !Number.isNaN(nb)) {
      if (na !== nb) return na > nb ? 1 : -1;
    } else if (!Number.isNaN(na)) {
      return -1;
    } else if (!Number.isNaN(nb)) {
      return 1;
    } else if (pa !== pb) {
      return pa > pb ? 1 : -1;
    }
  }
  return 0;
}

function normalizeUpdaterReleaseNotes(rawNotes) {
  if (!rawNotes) return '';
  if (typeof rawNotes === 'string') return rawNotes;
  if (Array.isArray(rawNotes)) {
    return rawNotes
      .map((entry) => {
        if (!entry) return '';
        const title = entry.version ? `### v${String(entry.version).replace(/^v/i, '')}\n` : '';
        const note = typeof entry.note === 'string' ? entry.note : '';
        return `${title}${note}`.trim();
      })
      .filter(Boolean)
      .join('\n\n');
  }
  return '';
}

function sendInstallerProgress(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('installer-progress', payload);
  }
}

function getDefaultInstallPaths() {
  const sourceArg = getCliArgValue('--installer-source=').replace(/^"(.*)"$/, '$1').trim();
  const devUnpacked = path.join(__dirname, '..', 'release', 'win-unpacked');
  const defaultSourceDir = sourceArg && originalFs.existsSync(sourceArg)
    ? sourceArg
    : app.isPackaged
      ? path.dirname(process.execPath)
      : originalFs.existsSync(devUnpacked)
        ? devUnpacked
        : path.join(__dirname, '..');

  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const programFiles = process.env.ProgramFiles || 'C:\\Program Files';
  return {
    sourceDir: defaultSourceDir,
    currentUserDir: process.platform === 'win32'
      ? path.join(localAppData, 'Programs', 'Eorzea Loot Ledger')
      : path.join(os.homedir(), 'Applications', 'Eorzea Loot Ledger'),
    allUsersDir: process.platform === 'win32'
      ? path.join(programFiles, 'Eorzea Loot Ledger')
      : '/opt/eorzea-loot-ledger',
  };
}

function isProtectedWindowsPath(targetDir) {
  if (process.platform !== 'win32' || !targetDir) return false;
  const normalized = path.resolve(targetDir).toLowerCase();
  const protectedRoots = [
    process.env.ProgramFiles,
    process.env['ProgramFiles(x86)'],
    process.env.ProgramW6432,
    process.env.ProgramData,
    process.env.SystemRoot,
    process.env.windir,
    'C:\\Program Files',
    'C:\\Program Files (x86)',
    'C:\\ProgramData',
    'C:\\Windows',
  ]
    .filter(Boolean)
    .map((p) => path.resolve(String(p)).toLowerCase());

  if (
    protectedRoots.some(
      (root) => normalized === root || normalized.startsWith(root.endsWith(path.sep) ? root : root + path.sep)
    )
  ) {
    return true;
  }

  // Also treat installing directly under drive root (e.g. C:\Eorzea Loot Ledger) as protected
  const parsed = path.parse(normalized);
  if (path.dirname(normalized) === parsed.root) {
    return true;
  }

  return false;
}

function canWriteToInstallDir(targetDir) {
  if (process.platform !== 'win32') return true;
  try {
    let checkDir = path.resolve(targetDir);
    while (checkDir && !originalFs.existsSync(checkDir)) {
      const parent = path.dirname(checkDir);
      if (parent === checkDir) break;
      checkDir = parent;
    }
    if (!originalFs.existsSync(checkDir)) return false;
    const probeFile = path.join(checkDir, `.ell_write_probe_${process.pid}_${Date.now()}.tmp`);
    originalFs.writeFileSync(probeFile, 'ok');
    originalFs.unlinkSync(probeFile);
    return true;
  } catch {
    return false;
  }
}

function execFileAsync(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { timeout: 15000, windowsHide: true, ...opts }, (err, stdout, stderr) => {
      if (err) {
        reject(new Error(stderr?.trim() || stdout?.trim() || err.message));
      } else {
        resolve({ stdout: stdout || '', stderr: stderr || '' });
      }
    });
  });
}

async function isWindowsElevated() {
  if (process.platform !== 'win32') return false;
  try {
    await execFileAsync('net', ['session']);
    return true;
  } catch {
    return false;
  }
}

function collectFilesRecursively(rootDir) {
  const files = [];
  let totalBytes = 0;
  const hasExeAtRoot = originalFs.existsSync(path.join(rootDir, 'Eorzea Loot Ledger.exe'));

  function walk(currentDir, relPrefix) {
    const entries = originalFs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name === 'node_modules' && !app.isPackaged && !getCliArgValue('--installer-source=') && !hasExeAtRoot) {
        // Avoid copying massive dev workspace node_modules during non-packaged UI preview
        continue;
      }
      const fullPath = path.join(currentDir, entry.name);
      const relPath = relPrefix ? path.join(relPrefix, entry.name) : entry.name;
      if (entry.isDirectory()) {
        walk(fullPath, relPath);
      } else if (entry.isFile()) {
        const stat = originalFs.statSync(fullPath);
        totalBytes += stat.size;
        files.push({ fullPath, relPath, size: stat.size });
      }
    }
  }

  walk(rootDir, '');
  return { files, totalBytes };
}

function escapeRegValue(val) {
  return String(val || '').replace(/"/g, '\\"');
}

function escapePsSingleQuote(val) {
  return String(val || '').replace(/'/g, "''");
}

async function stopRunningInstanceAt(targetDir) {
  if (process.platform !== 'win32') return;
  const resolvedDir = path.resolve(targetDir);
  if (!originalFs.existsSync(resolvedDir)) return;
  const exePath = path.join(resolvedDir, 'Eorzea Loot Ledger.exe');
  const tempPrefix = path.resolve(os.tmpdir());
  try {
    const psCmd = [
      `$dirPrefix = '${escapePsSingleQuote(resolvedDir)}';`,
      `$exePath = '${escapePsSingleQuote(exePath)}';`,
      `$tempPrefix = '${escapePsSingleQuote(tempPrefix)}';`,
      `Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Id -ne ${process.pid} -and (($_.Path -and ($_.Path -ieq $exePath -or $_.Path.StartsWith($dirPrefix, [System.StringComparison]::OrdinalIgnoreCase))) -or ($_.ProcessName -eq 'Eorzea Loot Ledger' -and (-not $_.Path -or -not $_.Path.StartsWith($tempPrefix, [System.StringComparison]::OrdinalIgnoreCase)))) } | Stop-Process -Force -ErrorAction SilentlyContinue`,
    ].join(' ');
    await execFileAsync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', psCmd]);
    await new Promise((r) => setTimeout(r, 450));
  } catch {}
}

async function performInstallCore(options, reportProgress) {
  const { sourceDir } = getDefaultInstallPaths();
  const effectiveSource = options.sourceDir && originalFs.existsSync(options.sourceDir) ? options.sourceDir : sourceDir;
  const defaults = getDefaultInstallPaths();
  const targetDir = path.resolve(
    (typeof options.installDir === 'string' && options.installDir.trim())
      ? options.installDir.trim()
      : (options.scope === 'all_users' ? defaults.allUsersDir : defaults.currentUserDir)
  );
  const scope = (options.scope === 'all_users' || isProtectedWindowsPath(targetDir)) ? 'all_users' : 'current_user';
  const appVersion = getAppVersion();

  reportProgress({ percent: 3, stage: 'Preparing installation environment...', detail: targetDir });

  if (!originalFs.existsSync(effectiveSource)) {
    throw new Error(`Installer payload source not found: ${effectiveSource}`);
  }

  if (process.platform !== 'win32') {
    // Graceful non-Windows simulation preview for testing in Linux/macOS dev environments
    const steps = [
      { percent: 18, stage: 'Extracting core modules...', detail: 'resources/app.asar' },
      { percent: 45, stage: 'Extracting core modules...', detail: 'resources/dalamud-plugin/EorzeaLootLedger.dll' },
      { percent: 72, stage: 'Extracting core modules...', detail: 'Eorzea Loot Ledger.exe' },
      { percent: 86, stage: 'Writing uninstaller...', detail: 'Registering Windows Uninstall metadata' },
      { percent: 94, stage: 'Registering shortcuts...', detail: options.createDesktopShortcut ? 'Start Menu & Desktop shortcuts' : 'Start Menu shortcut' },
      { percent: 100, stage: 'Installation complete', detail: targetDir },
    ];
    for (const s of steps) {
      reportProgress(s);
      await new Promise((r) => setTimeout(r, 320));
    }
    return {
      success: true,
      installDir: targetDir,
      exePath: path.join(targetDir, 'Eorzea Loot Ledger.exe'),
    };
  }

  await stopRunningInstanceAt(targetDir);
  await originalFs.promises.mkdir(targetDir, { recursive: true });

  reportProgress({ percent: 6, stage: 'Indexing application modules...', detail: effectiveSource });
  const { files, totalBytes } = collectFilesRecursively(effectiveSource);
  if (files.length === 0) {
    throw new Error('No application files were found in installer package.');
  }

  let copiedBytes = 0;
  let lastEmitAt = 0;
  const createdDirs = new Set([targetDir]);

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const destPath = path.join(targetDir, file.relPath);
    const destDir = path.dirname(destPath);
    if (!createdDirs.has(destDir)) {
      await originalFs.promises.mkdir(destDir, { recursive: true });
      createdDirs.add(destDir);
    }
    await originalFs.promises.copyFile(file.fullPath, destPath);
    copiedBytes += file.size;

    const now = Date.now();
    if (now - lastEmitAt >= 45 || i === files.length - 1) {
      lastEmitAt = now;
      const ratio = totalBytes > 0 ? copiedBytes / totalBytes : (i + 1) / files.length;
      const percent = Math.min(82, Math.max(8, Math.round(8 + ratio * 74)));
      reportProgress({
        percent,
        stage: 'Extracting core modules...',
        detail: file.relPath,
      });
    }
  }

  const installedExe = path.join(targetDir, 'Eorzea Loot Ledger.exe');
  if (!originalFs.existsSync(installedExe)) {
    throw new Error('Eorzea Loot Ledger.exe was not found after extraction.');
  }

  reportProgress({ percent: 85, stage: 'Writing uninstaller...', detail: 'Configuring updater, uninstaller & Add/Remove Programs' });

  const uninstallerExe = path.join(targetDir, 'Uninstall Eorzea Loot Ledger.exe');
  if (!originalFs.existsSync(uninstallerExe)) {
    await originalFs.promises.copyFile(installedExe, uninstallerExe);
  }

  const resourcesDir = path.join(targetDir, 'resources');
  await originalFs.promises.mkdir(resourcesDir, { recursive: true });
  const appUpdateYml = [
    'provider: github',
    'owner: Stamoose',
    'repo: Eorzea-Loot-Ledger',
    'updaterCacheDirName: eorzea-loot-ledger-updater',
    '',
  ].join('\n');
  await originalFs.promises.writeFile(path.join(resourcesDir, 'app-update.yml'), appUpdateYml, 'utf-8');

  reportProgress({ percent: 90, stage: 'Registering shortcuts...', detail: 'Creating Start Menu & Desktop shortcuts' });

  const shortcutDescription = 'FFXIV Loot, Raid & Market Ledger Companion with Live Dalamud Plugin Sync';
  const startMenuBase = scope === 'all_users'
    ? path.join(process.env.ProgramData || 'C:\\ProgramData', 'Microsoft', 'Windows', 'Start Menu', 'Programs')
    : path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs');
  const startMenuAppFolder = path.join(startMenuBase, 'Eorzea Loot Ledger');
  await originalFs.promises.mkdir(startMenuAppFolder, { recursive: true });

  // Remove any legacy root Start Menu shortcut so Programs\Eorzea Loot Ledger\ stays clean
  const legacyRootStartMenuShortcut = path.join(startMenuBase, 'Eorzea Loot Ledger.lnk');
  try {
    if (originalFs.existsSync(legacyRootStartMenuShortcut)) {
      originalFs.unlinkSync(legacyRootStartMenuShortcut);
    }
  } catch {}

  const startMenuShortcut = path.join(startMenuAppFolder, 'Eorzea Loot Ledger.lnk');
  shell.writeShortcutLink(startMenuShortcut, 'create', {
    target: installedExe,
    cwd: targetDir,
    icon: installedExe,
    iconIndex: 0,
    description: shortcutDescription,
    appUserModelId: 'com.eorzealootledger.app',
  });

  const startMenuUninstallShortcut = path.join(startMenuAppFolder, 'Uninstall Eorzea Loot Ledger.lnk');
  shell.writeShortcutLink(startMenuUninstallShortcut, 'create', {
    target: installedExe,
    args: `--uninstall --install-dir="${targetDir}" --scope="${scope}"`,
    cwd: targetDir,
    icon: uninstallerExe,
    iconIndex: 0,
    description: 'Uninstall Eorzea Loot Ledger',
  });

  if (options.createDesktopShortcut) {
    const desktopBase = scope === 'all_users'
      ? path.join(process.env.PUBLIC || 'C:\\Users\\Public', 'Desktop')
      : app.getPath('desktop');
    await originalFs.promises.mkdir(desktopBase, { recursive: true });
    const desktopShortcut = path.join(desktopBase, 'Eorzea Loot Ledger.lnk');
    shell.writeShortcutLink(desktopShortcut, 'create', {
      target: installedExe,
      cwd: targetDir,
      icon: installedExe,
      iconIndex: 0,
      description: shortcutDescription,
      appUserModelId: 'com.eorzealootledger.app',
    });
  }

  if (options.launchOnStartup) {
    reportProgress({ percent: 93, stage: 'Registering shortcuts...', detail: 'Configuring Windows Startup entry' });
    await execFileAsync('reg.exe', [
      'add',
      'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run',
      '/v',
      'Eorzea Loot Ledger',
      '/t',
      'REG_SZ',
      '/d',
      `"${installedExe}"`,
      '/f',
    ]);
  }

  reportProgress({ percent: 96, stage: 'Writing uninstaller...', detail: 'Registering Windows Add/Remove Programs' });

  const regHive = scope === 'all_users' ? 'HKLM' : 'HKCU';
  const uninstallRegKey = `${regHive}\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\EorzeaLootLedger`;
  const estimatedSizeKb = Math.max(1024, Math.round(totalBytes / 1024));
  const uninstallCmd = `"${installedExe}" --uninstall --install-dir="${targetDir}" --scope="${scope}"`;

  const regEntries = [
    ['DisplayName', 'REG_SZ', 'Eorzea Loot Ledger'],
    ['DisplayVersion', 'REG_SZ', appVersion],
    ['Publisher', 'REG_SZ', 'Stamoose'],
    ['InstallLocation', 'REG_SZ', targetDir],
    ['DisplayIcon', 'REG_SZ', `${installedExe},0`],
    ['UninstallString', 'REG_SZ', uninstallCmd],
    ['QuietUninstallString', 'REG_SZ', `${uninstallCmd} --silent`],
    ['EstimatedSize', 'REG_DWORD', String(estimatedSizeKb)],
    ['NoModify', 'REG_DWORD', '1'],
    ['NoRepair', 'REG_DWORD', '1'],
  ];

  for (const [valName, valType, valData] of regEntries) {
    await execFileAsync('reg.exe', [
      'add',
      uninstallRegKey,
      '/v',
      valName,
      '/t',
      valType,
      '/d',
      valData,
      '/f',
    ]);
  }

  reportProgress({ percent: 100, stage: 'Installation complete', detail: targetDir });
  return {
    success: true,
    installDir: targetDir,
    exePath: installedExe,
  };
}

async function runInstallerWithElevationIfNeeded(options) {
  const defaults = getDefaultInstallPaths();
  const initialScope = options?.scope === 'all_users' ? 'all_users' : 'current_user';
  const targetDir = path.resolve(
    (typeof options?.installDir === 'string' && options.installDir.trim())
      ? options.installDir.trim()
      : (initialScope === 'all_users' ? defaults.allUsersDir : defaults.currentUserDir)
  );
  const isProtectedDir = isProtectedWindowsPath(targetDir);
  const scope = isProtectedDir ? 'all_users' : initialScope;

  const needsElevation =
    process.platform === 'win32' &&
    !(await isWindowsElevated()) &&
    (scope === 'all_users' || isProtectedDir || !canWriteToInstallDir(targetDir));

  if (!needsElevation) {
    return performInstallCore({ ...options, scope, installDir: targetDir, sourceDir: defaults.sourceDir }, sendInstallerProgress);
  }

  sendInstallerProgress({
    percent: 2,
    stage: 'Requesting administrator permission...',
    detail: 'Approve the Windows UAC prompt to install into a protected directory',
  });

  const jobId = `ell_install_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const configPath = path.join(os.tmpdir(), `${jobId}_cfg.json`);
  const statusPath = path.join(os.tmpdir(), `${jobId}_status.json`);

  originalFs.writeFileSync(
    configPath,
    JSON.stringify({
      ...options,
      scope,
      installDir: targetDir,
      sourceDir: defaults.sourceDir,
      statusPath,
    }),
    'utf-8'
  );

  let poller = setInterval(() => {
    try {
      if (originalFs.existsSync(statusPath)) {
        const parsed = JSON.parse(originalFs.readFileSync(statusPath, 'utf-8'));
        if (parsed?.progress) {
          sendInstallerProgress(parsed.progress);
        }
      }
    } catch {}
  }, 150);

  try {
    const argItems = app.isPackaged
      ? [`--elevated-install=${configPath}`]
      : [app.getAppPath(), `--elevated-install=${configPath}`];
    const psArgsArray = argItems.map((a) => `'${escapePsSingleQuote(a)}'`).join(', ');
    const psScript = `Start-Process -FilePath '${escapePsSingleQuote(process.execPath)}' -ArgumentList @(${psArgsArray}) -Verb RunAs -Wait`;
    await execFileAsync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', psScript], { timeout: 60000 });

    if (!originalFs.existsSync(statusPath)) {
      return { success: false, canceled: true, error: 'Administrator elevation was canceled.' };
    }
    const finalStatus = JSON.parse(originalFs.readFileSync(statusPath, 'utf-8'));
    if (finalStatus?.result) {
      return finalStatus.result;
    }
    throw new Error(finalStatus?.error || 'Elevated installation did not report completion.');
  } catch (err) {
    const msg = err?.message || 'Administrator elevation failed or was canceled.';
    if (/canceled|cancelled|1223/i.test(msg)) {
      return { success: false, canceled: true, error: 'Administrator permission was canceled.' };
    }
    return { success: false, error: msg };
  } finally {
    if (poller) clearInterval(poller);
    try { if (originalFs.existsSync(configPath)) originalFs.unlinkSync(configPath); } catch {}
    try { if (originalFs.existsSync(statusPath)) originalFs.unlinkSync(statusPath); } catch {}
  }
}

async function handleElevatedWorkerStartup() {
  let statusPath = '';
  try {
    const raw = originalFs.readFileSync(elevatedInstallConfigPath, 'utf-8');
    const cfg = JSON.parse(raw);
    statusPath = cfg.statusPath || '';
    const writeStatus = (payload) => {
      if (!statusPath) return;
      try {
        originalFs.writeFileSync(statusPath, JSON.stringify(payload), 'utf-8');
      } catch {}
    };
    const result = await performInstallCore(cfg, (progress) => {
      writeStatus({ progress });
    });
    writeStatus({ progress: { percent: 100, stage: 'Installation complete', detail: result.installDir }, result });
  } catch (err) {
    if (statusPath) {
      try {
        originalFs.writeFileSync(
          statusPath,
          JSON.stringify({ result: { success: false, error: err?.message || 'Elevated install failed' } }),
          'utf-8'
        );
      } catch {}
    }
  } finally {
    app.quit();
  }
}

let pendingUninstallCleanup = null;
let uninstallCleanupDispatched = false;

function sendUninstallerProgress(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('uninstaller-progress', payload);
  }
}

async function getUninstallerInitInfo() {
  const dirArg = (getCliArgValue('--install-dir=') || getCliArgValue('--uninstall-dir='))
    .replace(/^"(.*)"$/, '$1')
    .trim();
  const defaults = getDefaultInstallPaths();
  const installDir = dirArg
    ? path.resolve(dirArg)
    : app.isPackaged
      ? path.dirname(process.execPath)
      : defaults.currentUserDir;

  const scopeArg = (getCliArgValue('--scope=') || getCliArgValue('--uninstall-scope=')).trim();
  let scope = scopeArg === 'all_users' ? 'all_users' : scopeArg === 'current_user' ? 'current_user' : null;
  if (!scope) {
    if (isProtectedWindowsPath(installDir)) {
      scope = 'all_users';
    } else if (process.platform === 'win32') {
      try {
        await execFileAsync('reg.exe', ['query', 'HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\EorzeaLootLedger']);
        scope = 'all_users';
      } catch {
        scope = 'current_user';
      }
    } else {
      scope = 'current_user';
    }
  }

  return {
    appVersion: getAppVersion(),
    installDir,
    scope,
    appDataDir: REAL_USER_DATA_DIR,
    isWindows: process.platform === 'win32',
  };
}

function buildCleanupTargets(installDir, extraAppDataDir = '') {
  return Array.from(
    new Set(
      [installDir, extraAppDataDir, UPDATER_CACHE_DIR, utilityUserDataDir]
        .filter((d) => typeof d === 'string' && d.trim())
        .map((d) => path.resolve(d))
    )
  );
}

function scheduleDetachedFolderCleanup(installDir, extraAppDataDir = '') {
  if (process.platform !== 'win32' || uninstallCleanupDispatched) return;
  uninstallCleanupDispatched = true;

  const targets = buildCleanupTargets(installDir, extraAppDataDir);
  if (targets.length === 0) return;

  const psTargets = targets
    .map((d) => `'${escapePsSingleQuote(d)}'`)
    .join(', ');
  const psScript = `
Wait-Process -Id ${process.pid} -Timeout 8 -ErrorAction SilentlyContinue;
$targets = @(${psTargets});
for ($i = 0; $i -lt 12; $i++) {
  Start-Sleep -Milliseconds 450;
  $allGone = $true;
  foreach ($dir in $targets) {
    if (Test-Path -LiteralPath $dir) {
      Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith($dir, [System.StringComparison]::OrdinalIgnoreCase) } | Stop-Process -Force -ErrorAction SilentlyContinue;
      Remove-Item -LiteralPath $dir -Recurse -Force -ErrorAction SilentlyContinue;
      if (Test-Path -LiteralPath $dir) { $allGone = $false }
    }
  }
  if ($allGone) { break }
}
foreach ($dir in $targets) {
  if (Test-Path -LiteralPath $dir) {
    cmd.exe /c "rmdir /s /q \`"$dir\`"" | Out-Null
  }
}`;

  const child = spawn(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', psScript],
    {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
      cwd: os.tmpdir(),
    }
  );
  child.unref();
}

function scheduleElevatedWaitCleanup(parentPid, installDir, extraAppDataDir = '') {
  if (process.platform !== 'win32' || !parentPid) return;
  const targets = buildCleanupTargets(installDir, extraAppDataDir)
    .filter((d) => originalFs.existsSync(d))
    .map((d) => `'${escapePsSingleQuote(d)}'`);
  if (targets.length === 0) return;

  const psScript = `
Wait-Process -Id ${Number(parentPid)} -Timeout 10 -ErrorAction SilentlyContinue;
$targets = @(${targets.join(', ')});
for ($i = 0; $i -lt 12; $i++) {
  Start-Sleep -Milliseconds 450;
  $allGone = $true;
  foreach ($dir in $targets) {
    if (Test-Path -LiteralPath $dir) {
      Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith($dir, [System.StringComparison]::OrdinalIgnoreCase) } | Stop-Process -Force -ErrorAction SilentlyContinue;
      Remove-Item -LiteralPath $dir -Recurse -Force -ErrorAction SilentlyContinue;
      if (Test-Path -LiteralPath $dir) { $allGone = $false }
    }
  }
  if ($allGone) { break }
}
foreach ($dir in $targets) {
  if (Test-Path -LiteralPath $dir) {
    cmd.exe /c "rmdir /s /q \`"$dir\`"" | Out-Null
  }
}`;
  const child = spawn(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', psScript],
    {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
      cwd: os.tmpdir(),
    }
  );
  child.unref();
}

async function stopOtherInstancesAt(targetDir, excludePids = []) {
  if (process.platform !== 'win32') return;
  const resolvedDir = path.resolve(targetDir);
  const exePath = path.join(resolvedDir, 'Eorzea Loot Ledger.exe');
  const tempPrefix = path.resolve(os.tmpdir());
  const excluded = [process.pid, ...excludePids].filter((id) => Number.isFinite(Number(id)));
  const filterExpr = excluded.map((id) => `$_.Id -ne ${Number(id)}`).join(' -and ');
  try {
    const psCmd = [
      `$dirPrefix = '${escapePsSingleQuote(resolvedDir)}';`,
      `$exePath = '${escapePsSingleQuote(exePath)}';`,
      `$tempPrefix = '${escapePsSingleQuote(tempPrefix)}';`,
      `Get-Process -ErrorAction SilentlyContinue | Where-Object { (${filterExpr}) -and (($_.Path -and ($_.Path -ieq $exePath -or $_.Path.StartsWith($dirPrefix, [System.StringComparison]::OrdinalIgnoreCase))) -or ($_.ProcessName -eq 'Eorzea Loot Ledger' -and (-not $_.Path -or -not $_.Path.StartsWith($tempPrefix, [System.StringComparison]::OrdinalIgnoreCase)))) } | Stop-Process -Force -ErrorAction SilentlyContinue`,
    ].join(' ');
    await execFileAsync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', psCmd]);
    await new Promise((r) => setTimeout(r, 350));
  } catch {}
}

async function performUninstallCore(options, reportProgress) {
  const defaults = getDefaultInstallPaths();
  const targetDir = path.resolve(
    (typeof options?.installDir === 'string' && options.installDir.trim())
      ? options.installDir.trim()
      : (app.isPackaged ? path.dirname(process.execPath) : defaults.currentUserDir)
  );
  const scope = (options?.scope === 'all_users' || isProtectedWindowsPath(targetDir)) ? 'all_users' : 'current_user';
  const removeAppData = Boolean(options?.removeAppData);
  const appDataDir = options?.appDataDir || REAL_USER_DATA_DIR;
  const excludePids = options?.parentPid ? [options.parentPid] : [];

  reportProgress({ percent: 12, stage: 'Closing running application instances...', detail: targetDir });

  if (process.platform !== 'win32') {
    const steps = [
      { percent: 34, stage: 'Removing Desktop & Start Menu shortcuts...', detail: 'Eorzea Loot Ledger.lnk' },
      { percent: 58, stage: 'Cleaning Windows Startup entry...', detail: 'HKCU\\...\\Run' },
      { percent: 80, stage: 'Unregistering Add/Remove Programs...', detail: 'Uninstall\\EorzeaLootLedger' },
      { percent: 100, stage: 'Uninstallation complete', detail: targetDir },
    ];
    for (const s of steps) {
      reportProgress(s);
      await new Promise((r) => setTimeout(r, 260));
    }
    return {
      success: true,
      installDir: targetDir,
      removedAppData: removeAppData,
      elevatedCleanupScheduled: false,
    };
  }

  await stopOtherInstancesAt(targetDir, excludePids);

  reportProgress({ percent: 34, stage: 'Removing Desktop & Start Menu shortcuts...', detail: 'Cleaning Windows shortcuts' });
  const shortcutFiles = [
    path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Eorzea Loot Ledger.lnk'),
    path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Uninstall Eorzea Loot Ledger.lnk'),
    path.join(process.env.ProgramData || 'C:\\ProgramData', 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Eorzea Loot Ledger.lnk'),
    path.join(app.getPath('desktop'), 'Eorzea Loot Ledger.lnk'),
    path.join(process.env.PUBLIC || 'C:\\Users\\Public', 'Desktop', 'Eorzea Loot Ledger.lnk'),
  ];
  for (const lnk of shortcutFiles) {
    try {
      if (originalFs.existsSync(lnk)) originalFs.unlinkSync(lnk);
    } catch {}
  }

  const startMenuFolders = [
    path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Eorzea Loot Ledger'),
    path.join(process.env.ProgramData || 'C:\\ProgramData', 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Eorzea Loot Ledger'),
  ];
  for (const folder of startMenuFolders) {
    try {
      if (originalFs.existsSync(folder)) {
        await originalFs.promises.rm(folder, { recursive: true, force: true });
      }
    } catch {}
  }

  reportProgress({ percent: 56, stage: 'Cleaning Windows Startup registry...', detail: 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' });
  try {
    await execFileAsync('reg.exe', ['delete', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run', '/v', 'Eorzea Loot Ledger', '/f']);
  } catch {}

  reportProgress({ percent: 76, stage: 'Removing Add/Remove Programs entry...', detail: `${scope === 'all_users' ? 'HKLM' : 'HKCU'}\\...\\Uninstall\\EorzeaLootLedger` });
  for (const hive of scope === 'all_users' ? ['HKLM', 'HKCU'] : ['HKCU']) {
    try {
      await execFileAsync('reg.exe', ['delete', `${hive}\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\EorzeaLootLedger`, '/f']);
    } catch {}
  }

  if (UPDATER_CACHE_DIR && originalFs.existsSync(UPDATER_CACHE_DIR)) {
    try {
      await originalFs.promises.rm(UPDATER_CACHE_DIR, { recursive: true, force: true });
    } catch {}
  }

  if (removeAppData && appDataDir && originalFs.existsSync(appDataDir)) {
    reportProgress({ percent: 90, stage: 'Removing saved local profiles & cache...', detail: appDataDir });
    const unlockedSubItems = ['cache', 'desktop_config.json', 'snapshot_cache.json', 'item_metadata_cache.json'];
    for (const sub of unlockedSubItems) {
      try {
        const subPath = path.join(appDataDir, sub);
        if (originalFs.existsSync(subPath)) {
          await originalFs.promises.rm(subPath, { recursive: true, force: true });
        }
      } catch {}
    }
  }

  let elevatedCleanupScheduled = false;
  if (options?.parentPid) {
    scheduleElevatedWaitCleanup(options.parentPid, targetDir, removeAppData ? appDataDir : '');
    elevatedCleanupScheduled = true;
    uninstallCleanupDispatched = true;
  } else {
    pendingUninstallCleanup = {
      installDir: targetDir,
      userDataDir: removeAppData ? appDataDir : '',
    };
  }

  reportProgress({ percent: 100, stage: 'Uninstallation complete', detail: targetDir });
  return {
    success: true,
    installDir: targetDir,
    removedAppData: removeAppData,
    elevatedCleanupScheduled,
  };
}

async function runUninstallerWithElevationIfNeeded(options) {
  const initInfo = await getUninstallerInitInfo();
  const targetDir = path.resolve(
    (typeof options?.installDir === 'string' && options.installDir.trim())
      ? options.installDir.trim()
      : initInfo.installDir
  );
  const scope = (options?.scope === 'all_users' || initInfo.scope === 'all_users' || isProtectedWindowsPath(targetDir))
    ? 'all_users'
    : 'current_user';

  const needsElevation =
    process.platform === 'win32' &&
    !(await isWindowsElevated()) &&
    (scope === 'all_users' || isProtectedWindowsPath(targetDir) || !canWriteToInstallDir(targetDir));

  if (!needsElevation) {
    return performUninstallCore(
      { ...options, installDir: targetDir, scope, appDataDir: REAL_USER_DATA_DIR },
      sendUninstallerProgress
    );
  }

  sendUninstallerProgress({
    percent: 4,
    stage: 'Requesting administrator permission...',
    detail: 'Approve the Windows UAC prompt to uninstall from a protected folder',
  });

  const jobId = `ell_uninstall_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const configPath = path.join(os.tmpdir(), `${jobId}_cfg.json`);
  const statusPath = path.join(os.tmpdir(), `${jobId}_status.json`);

  originalFs.writeFileSync(
    configPath,
    JSON.stringify({
      ...options,
      installDir: targetDir,
      scope,
      appDataDir: REAL_USER_DATA_DIR,
      parentPid: process.pid,
      statusPath,
    }),
    'utf-8'
  );

  let poller = setInterval(() => {
    try {
      if (originalFs.existsSync(statusPath)) {
        const parsed = JSON.parse(originalFs.readFileSync(statusPath, 'utf-8'));
        if (parsed?.progress) {
          sendUninstallerProgress(parsed.progress);
        }
      }
    } catch {}
  }, 150);

  try {
    const argItems = app.isPackaged
      ? [`--elevated-uninstall=${configPath}`]
      : [app.getAppPath(), `--elevated-uninstall=${configPath}`];
    const psArgsArray = argItems.map((a) => `'${escapePsSingleQuote(a)}'`).join(', ');
    const psScript = `Start-Process -FilePath '${escapePsSingleQuote(process.execPath)}' -ArgumentList @(${psArgsArray}) -Verb RunAs -Wait`;
    await execFileAsync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', psScript], { timeout: 60000 });

    if (!originalFs.existsSync(statusPath)) {
      return { success: false, canceled: true, error: 'Administrator permission was canceled.' };
    }
    const finalStatus = JSON.parse(originalFs.readFileSync(statusPath, 'utf-8'));
    if (finalStatus?.result) {
      if (finalStatus.result.elevatedCleanupScheduled) {
        uninstallCleanupDispatched = true;
      }
      return finalStatus.result;
    }
    throw new Error(finalStatus?.error || 'Elevated uninstallation did not report completion.');
  } catch (err) {
    const msg = err?.message || 'Administrator elevation failed or was canceled.';
    if (/canceled|cancelled|1223/i.test(msg)) {
      return { success: false, canceled: true, error: 'Administrator permission was canceled.' };
    }
    return { success: false, error: msg };
  } finally {
    if (poller) clearInterval(poller);
    try { if (originalFs.existsSync(configPath)) originalFs.unlinkSync(configPath); } catch {}
    try { if (originalFs.existsSync(statusPath)) originalFs.unlinkSync(statusPath); } catch {}
  }
}

async function handleElevatedUninstallWorkerStartup() {
  let statusPath = '';
  try {
    const raw = originalFs.readFileSync(elevatedUninstallConfigPath, 'utf-8');
    const cfg = JSON.parse(raw);
    statusPath = cfg.statusPath || '';
    const writeStatus = (payload) => {
      if (!statusPath) return;
      try {
        originalFs.writeFileSync(statusPath, JSON.stringify(payload), 'utf-8');
      } catch {}
    };
    const result = await performUninstallCore(cfg, (progress) => {
      writeStatus({ progress });
    });
    writeStatus({ progress: { percent: 100, stage: 'Uninstallation complete', detail: result.installDir }, result });
  } catch (err) {
    if (statusPath) {
      try {
        originalFs.writeFileSync(
          statusPath,
          JSON.stringify({ result: { success: false, error: err?.message || 'Elevated uninstall failed' } }),
          'utf-8'
        );
      } catch {}
    }
  } finally {
    app.quit();
  }
}

async function handleSilentUninstallStartup() {
  const initInfo = await getUninstallerInitInfo();
  if (process.platform === 'win32' && (initInfo.scope === 'all_users' || isProtectedWindowsPath(initInfo.installDir)) && !(await isWindowsElevated())) {
    try {
      const forwardArgs = process.argv.slice(app.isPackaged ? 1 : 2).map((a) => `'${escapePsSingleQuote(a)}'`).join(', ');
      const psCmd = `Start-Process -FilePath '${escapePsSingleQuote(process.execPath)}' -ArgumentList @(${forwardArgs}) -Verb RunAs`;
      await execFileAsync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', psCmd], { timeout: 60000 });
    } catch {}
    app.quit();
    return;
  }

  await performUninstallCore({ ...initInfo, removeAppData: false }, () => {});
  if (pendingUninstallCleanup) {
    scheduleDetachedFolderCleanup(pendingUninstallCleanup.installDir, pendingUninstallCleanup.userDataDir);
  }
  app.quit();
}

function getWindowIconPath() {
  const iconCandidates =
    process.platform === 'win32'
      ? [
          path.join(__dirname, 'icon.ico'),
          path.join(__dirname, '..', 'build', 'icon.ico'),
          path.join(__dirname, 'icon.png'),
          path.join(__dirname, '..', 'public', 'icon.ico'),
        ]
      : [
          path.join(__dirname, 'icon.png'),
          path.join(__dirname, '..', 'build', 'icon.png'),
          path.join(__dirname, '..', 'public', 'icon.png'),
        ];
  return iconCandidates.find((p) => {
    try {
      return fs.existsSync(p);
    } catch {
      return false;
    }
  });
}

async function createUtilityWizardWindow(mode, windowTitle) {
  const windowIcon = getWindowIconPath();

  mainWindow = new BrowserWindow({
    width: 680,
    height: 460,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    backgroundColor: '#0c1118',
    title: windowTitle,
    ...(windowIcon ? { icon: windowIcon } : {}),
    frame: false,
    transparent: false,
    titleBarStyle: 'hidden',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs'),
      webSecurity: false,
    },
  });

  mainWindow.setMenu(null);

  const revealUtilityWindow = () => {
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) {
      mainWindow.show();
    }
  };
  mainWindow.once('ready-to-show', revealUtilityWindow);
  mainWindow.webContents.once('did-finish-load', () => {
    setTimeout(revealUtilityWindow, 120);
  });
  const showFallbackTimer = setTimeout(revealUtilityWindow, 1500);

  mainWindow.on('closed', () => {
    clearTimeout(showFallbackTimer);
    mainWindow = null;
    if (pendingUninstallCleanup && !uninstallCleanupDispatched) {
      scheduleDetachedFolderCleanup(pendingUninstallCleanup.installDir, pendingUninstallCleanup.userDataDir);
    }
  });

  if (isDev && process.env.VITE_DEV_SERVER_URL) {
    const baseUrl = process.env.VITE_DEV_SERVER_URL;
    const sep = baseUrl.includes('?') ? '&' : '?';
    await mainWindow.loadURL(`${baseUrl}${sep}mode=${encodeURIComponent(mode)}`);
  } else {
    const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
    await mainWindow.loadFile(indexPath, { query: { mode } });
  }
}

async function createInstallerWindow() {
  await createUtilityWizardWindow('installer', `Eorzea Loot Ledger Setup v${getAppVersion()}`);
}

async function createUninstallerWindow() {
  await createUtilityWizardWindow('uninstall', `Uninstall Eorzea Loot Ledger v${getAppVersion()}`);
}

async function createWindow() {
  const appVersion = getAppVersion();
  const iconCandidates =
    process.platform === 'win32'
      ? [
          path.join(__dirname, 'icon.ico'),
          path.join(__dirname, '..', 'build', 'icon.ico'),
          path.join(__dirname, 'icon.png'),
          path.join(__dirname, '..', 'public', 'icon.ico'),
          path.join(__dirname, '..', 'dist', 'icon.ico'),
        ]
      : [
          path.join(__dirname, 'icon.png'),
          path.join(__dirname, '..', 'build', 'icon.png'),
          path.join(__dirname, '..', 'public', 'icon.png'),
          path.join(__dirname, '..', 'dist', 'icon.png'),
        ];
  const windowIcon = iconCandidates.find((p) => {
    try {
      return fs.existsSync(p);
    } catch {
      return false;
    }
  });

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#06080E',
    title: `Eorzea Loot Ledger v${appVersion}`,
    ...(windowIcon ? { icon: windowIcon } : {}),
    frame: false, // Custom frameless gaming companion window!
    titleBarStyle: 'hidden',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs'),
      webSecurity: false, // Allow local file & external assets in desktop window
    },
  });

  // Handle external links in native default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https:') || url.startsWith('http:')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    const devOrigin = process.env.VITE_DEV_SERVER_URL
      ? new URL(process.env.VITE_DEV_SERVER_URL).origin
      : null;
    if ((url.startsWith('https:') || url.startsWith('http:')) && (!devOrigin || !url.startsWith(devOrigin))) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  // Keyboard shortcuts: F12 for DevTools, F5 for Reload
  mainWindow.webContents.on('before-input-event', (_event, input) => {
    if (input.key === 'F12' || (input.control && input.shift && input.key.toLowerCase() === 'i')) {
      mainWindow.webContents.toggleDevTools();
    }
    if (input.key === 'F5' || (input.control && input.key.toLowerCase() === 'r')) {
      mainWindow.reload();
    }
  });

  const revealMainWindow = () => {
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) {
      mainWindow.show();
    }
  };
  mainWindow.once('ready-to-show', revealMainWindow);
  mainWindow.webContents.once('did-finish-load', () => {
    setTimeout(revealMainWindow, 120);
  });
  const mainShowFallback = setTimeout(revealMainWindow, 2000);

  mainWindow.on('closed', () => {
    clearTimeout(mainShowFallback);
    mainWindow = null;
  });

  if (isDev && process.env.VITE_DEV_SERVER_URL) {
    await mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    // In production desktop application, load the built React app directly from the filesystem!
    const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
    await mainWindow.loadFile(indexPath);
  }
}

// Window Management & App Metadata IPC Handlers
ipcMain.on('window-minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on('window-maximize', () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.on('window-close', () => {
  if (mainWindow) mainWindow.close();
});

ipcMain.handle('window-is-maximized', () => {
  return mainWindow ? mainWindow.isMaximized() : false;
});

ipcMain.handle('app-get-version', () => {
  return getAppVersion();
});

ipcMain.handle('app-is-portable', () => {
  return isPortableBuild();
});

ipcMain.handle('installer-get-info', () => {
  const defaults = getDefaultInstallPaths();
  return {
    appVersion: getAppVersion(),
    sourceDir: defaults.sourceDir,
    currentUserDir: defaults.currentUserDir,
    allUsersDir: defaults.allUsersDir,
    isWindows: process.platform === 'win32',
    isPackaged: app.isPackaged,
  };
});

ipcMain.handle('installer-select-dir', async (_event, defaultPath) => {
  const result = await dialog.showOpenDialog(mainWindow || undefined, {
    title: 'Choose Eorzea Loot Ledger Installation Folder',
    ...(defaultPath ? { defaultPath } : {}),
    properties: ['openDirectory', 'createDirectory'],
  });
  if (result.canceled || !Array.isArray(result.filePaths) || result.filePaths.length === 0) {
    return { canceled: true };
  }
  const chosen = result.filePaths[0];
  const folderName = path.basename(chosen).toLowerCase() === 'eorzea loot ledger'
    ? chosen
    : path.join(chosen, 'Eorzea Loot Ledger');
  return {
    canceled: false,
    dir: folderName,
    isProtected: isProtectedWindowsPath(folderName),
  };
});

ipcMain.handle('installer-run', async (_event, options) => {
  try {
    return await runInstallerWithElevationIfNeeded(options || {});
  } catch (err) {
    return {
      success: false,
      error: err?.message || 'Installation failed unexpectedly.',
    };
  }
});

ipcMain.handle('installer-launch-app', async (_event, exePath) => {
  if (typeof exePath === 'string' && exePath && originalFs.existsSync(exePath)) {
    const child = spawn(exePath, [], {
      cwd: path.dirname(exePath),
      detached: true,
      stdio: 'ignore',
    });
    child.unref();
  }
  setTimeout(() => app.quit(), 120);
  return true;
});

ipcMain.handle('uninstaller-get-info', async () => {
  return getUninstallerInitInfo();
});

ipcMain.handle('uninstaller-run', async (_event, options) => {
  try {
    return await runUninstallerWithElevationIfNeeded(options || {});
  } catch (err) {
    return {
      success: false,
      error: err?.message || 'Uninstallation failed unexpectedly.',
    };
  }
});

ipcMain.handle('uninstaller-finalize', () => {
  if (pendingUninstallCleanup && !uninstallCleanupDispatched) {
    scheduleDetachedFolderCleanup(pendingUninstallCleanup.installDir, pendingUninstallCleanup.userDataDir);
  }
  setTimeout(() => app.quit(), 90);
});

ipcMain.handle('plugin-get-sync-info', () => {
  return getPluginSyncInfo();
});

ipcMain.handle('plugin-select-folder', async () => {
  const cfg = loadDesktopConfig();
  const defaultPath = cfg.dalamudPluginDir && fs.existsSync(cfg.dalamudPluginDir)
    ? cfg.dalamudPluginDir
    : undefined;

  const result = await dialog.showOpenDialog(mainWindow || undefined, {
    title: 'Select Dalamud Dev Plugin Folder (EorzeaLootLedger)',
    ...(defaultPath ? { defaultPath } : {}),
    properties: ['openDirectory', 'createDirectory'],
  });

  if (result.canceled || !Array.isArray(result.filePaths) || result.filePaths.length === 0) {
    return { canceled: true };
  }

  const chosenDir = result.filePaths[0];
  const nextCfg = { ...cfg, dalamudPluginDir: chosenDir };
  saveDesktopConfig(nextCfg);

  const syncResult = syncBundledPluginToFolder(chosenDir);
  return {
    canceled: false,
    dir: chosenDir,
    syncResult,
  };
});

ipcMain.handle('plugin-set-folder', (_event, dir) => {
  const cleanDir = typeof dir === 'string' ? dir.trim() : '';
  const cfg = loadDesktopConfig();
  saveDesktopConfig({ ...cfg, dalamudPluginDir: cleanDir });
  return getPluginSyncInfo();
});

ipcMain.handle('plugin-clear-folder', () => {
  const cfg = loadDesktopConfig();
  delete cfg.dalamudPluginDir;
  saveDesktopConfig(cfg);
  return getPluginSyncInfo();
});

ipcMain.handle('plugin-sync-now', (_event, dir) => {
  const cfg = loadDesktopConfig();
  const targetDir = (typeof dir === 'string' && dir.trim()) ? dir.trim() : cfg.dalamudPluginDir;
  return syncBundledPluginToFolder(targetDir);
});

if (autoUpdater) {
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowPrerelease = false;
  autoUpdater.disableDifferentialDownload = true;

  autoUpdater.on('checking-for-update', () => {
    sendUpdaterStatus({ status: 'checking', version: getAppVersion() });
  });
  autoUpdater.on('update-available', (info) => {
    const targetVersion = String(info?.version || '').replace(/^v/i, '').trim();
    pendingUpdateVersion = targetVersion;
    sendUpdaterStatus({
      status: 'available',
      version: targetVersion || undefined,
      releaseName: info?.releaseName ? String(info.releaseName) : undefined,
      releaseNotes: normalizeUpdaterReleaseNotes(info?.releaseNotes),
      releaseDate: info?.releaseDate ? String(info.releaseDate) : undefined,
    });
  });
  autoUpdater.on('update-not-available', (info) => {
    pendingUpdateVersion = '';
    sendUpdaterStatus({
      status: 'up-to-date',
      version: String(info?.version || getAppVersion()).replace(/^v/i, '').trim(),
    });
  });
  autoUpdater.on('download-progress', (progressObj) => {
    const rawPercent = Number(progressObj?.percent || 0);
    const clampedPercent = Math.max(0, Math.min(100, rawPercent));
    sendUpdaterStatus({
      status: 'progress',
      version: pendingUpdateVersion || undefined,
      progress: Math.round(clampedPercent),
      percent: clampedPercent,
      transferred: Number(progressObj?.transferred || 0),
      total: Number(progressObj?.total || 0),
      bytesPerSecond: Number(progressObj?.bytesPerSecond || 0),
    });
  });
  autoUpdater.on('update-downloaded', (info) => {
    const downloadedVersion = String(info?.version || pendingUpdateVersion || '').replace(/^v/i, '').trim();
    pendingUpdateVersion = downloadedVersion;
    sendUpdaterStatus({
      status: 'downloaded',
      version: downloadedVersion || undefined,
      progress: 100,
      percent: 100,
      releaseName: info?.releaseName ? String(info.releaseName) : undefined,
      releaseNotes: normalizeUpdaterReleaseNotes(info?.releaseNotes),
      releaseDate: info?.releaseDate ? String(info.releaseDate) : undefined,
    });
  });
  autoUpdater.on('error', (err) => {
    sendUpdaterStatus({
      status: 'error',
      version: pendingUpdateVersion || getAppVersion(),
      message: err?.message || 'Unable to check for or download updates.',
    });
  });
}

ipcMain.handle('updater-get-state', () => {
  return currentUpdaterStatus;
});

ipcMain.handle('updater-check', async () => {
  const localVersion = getAppVersion();
  if (isPortableBuild()) {
    return { available: false, version: localVersion, reason: 'portable' };
  }
  if (!autoUpdater) {
    const msg = 'Auto-updater module is not available in this build.';
    sendUpdaterStatus({ status: 'error', version: localVersion, message: msg });
    return { available: false, version: localVersion, error: msg, reason: 'unavailable' };
  }
  if (!app.isPackaged) {
    sendUpdaterStatus({ status: 'up-to-date', version: localVersion, reason: 'dev-mode' });
    return { available: false, version: localVersion, reason: 'dev-mode' };
  }
  try {
    sendUpdaterStatus({ status: 'checking', version: localVersion });
    const result = await autoUpdater.checkForUpdates();
    const info = result?.updateInfo;
    const remoteVer = String(info?.version || localVersion).replace(/^v/i, '').trim();
    const available = Boolean(remoteVer && compareSemVer(remoteVer, localVersion) > 0);
    if (!available) {
      pendingUpdateVersion = '';
      sendUpdaterStatus({ status: 'up-to-date', version: localVersion });
    }
    return {
      available,
      version: remoteVer || localVersion,
      releaseName: info?.releaseName ? String(info.releaseName) : undefined,
      releaseNotes: normalizeUpdaterReleaseNotes(info?.releaseNotes),
      releaseDate: info?.releaseDate ? String(info.releaseDate) : undefined,
    };
  } catch (err) {
    const msg = err?.message || 'Update check failed.';
    sendUpdaterStatus({ status: 'error', version: localVersion, message: msg });
    return { available: false, version: localVersion, error: msg };
  }
});

ipcMain.handle('updater-download', async () => {
  const localVersion = getAppVersion();
  if (isPortableBuild()) {
    return { started: false, error: 'Portable builds must be updated manually from GitHub Releases.' };
  }
  if (!autoUpdater || !app.isPackaged) {
    return { started: false, error: 'In-app update downloads are available only in installed desktop builds.' };
  }
  try {
    sendUpdaterStatus({
      status: 'progress',
      version: pendingUpdateVersion || undefined,
      progress: 0,
      percent: 0,
      transferred: 0,
      total: 0,
      bytesPerSecond: 0,
    });
    await autoUpdater.downloadUpdate();
    return { started: true };
  } catch (err) {
    const msg = err?.message || 'Failed to download the update package.';
    sendUpdaterStatus({ status: 'error', version: pendingUpdateVersion || localVersion, message: msg });
    return { started: false, error: msg };
  }
});

ipcMain.handle('updater-install', () => {
  if (!autoUpdater || !app.isPackaged || isPortableBuild()) {
    return { ok: false, error: 'Restart to update is only available in installed desktop builds.' };
  }
  try {
    setImmediate(() => {
      autoUpdater.quitAndInstall(false, true);
    });
    return { ok: true };
  } catch (err) {
    const msg = err?.message || 'Failed to launch the updater installer.';
    sendUpdaterStatus({ status: 'error', version: pendingUpdateVersion || getAppVersion(), message: msg });
    return { ok: false, error: msg };
  }
});

app.whenReady().then(async () => {
  if (process.platform === 'win32') {
    app.setAppUserModelId('com.eorzealootledger.app');
  }

  if (elevatedInstallConfigPath) {
    await handleElevatedWorkerStartup();
    return;
  }

  if (elevatedUninstallConfigPath) {
    await handleElevatedUninstallWorkerStartup();
    return;
  }

  if (isUninstallMode && isSilentUninstall) {
    await handleSilentUninstallStartup();
    return;
  }

  if (isUninstallMode) {
    await createUninstallerWindow();
    return;
  }

  if (isInstallerMode) {
    await createInstallerWindow();
    return;
  }

  startEmbeddedRelayServer();
  await createWindow();

  // Automatically keep linked Dalamud dev-plugin folder updated on startup for installed desktop builds
  if (!isPortableBuild()) {
    const cfg = loadDesktopConfig();
    if (cfg.dalamudPluginDir && getBundledPluginStatus().available) {
      const startupSyncResult = syncBundledPluginToFolder(cfg.dalamudPluginDir);
      if (startupSyncResult.success && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.once('did-finish-load', () => {
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('plugin-auto-synced', startupSyncResult);
          }
        });
      }
    }
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      if (isUninstallMode) {
        createUninstallerWindow();
      } else if (isInstallerMode) {
        createInstallerWindow();
      } else {
        createWindow();
      }
    }
  });
});

app.on('window-all-closed', () => {
  if (pendingUninstallCleanup && !uninstallCleanupDispatched) {
    scheduleDetachedFolderCleanup(pendingUninstallCleanup.installDir, pendingUninstallCleanup.userDataDir);
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  if (isUtilityMode && utilityUserDataDir && !uninstallCleanupDispatched) {
    try {
      if (originalFs.existsSync(utilityUserDataDir)) {
        originalFs.rmSync(utilityUserDataDir, { recursive: true, force: true });
      }
    } catch {}
  }
});
