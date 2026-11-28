const { app, BrowserWindow, shell, ipcMain } = require('electron');
const path = require('path');
const http = require('http');
const fs = require('fs');

let mainWindow = null;
const PORT = 3000;
const isDev = process.env.NODE_ENV === 'development' && process.env.VITE_DEV_SERVER_URL;

// Set up local cache directory for relay snapshots in desktop mode
const userDataPath = app.getPath('userData');
const cacheDir = path.join(userDataPath, 'cache');
try {
  if (!fs.existsSync(cacheDir)) {
    fs.mkdirSync(cacheDir, { recursive: true });
  }
} catch {}

const SNAPSHOT_CACHE_FILE = path.join(cacheDir, 'snapshot_cache.json');
const ITEM_METADATA_CACHE_FILE = path.join(cacheDir, 'item_metadata_cache.json');

// In-memory relay state for desktop
let latestGlobalSnapshot = null;
let itemMetadataCache = {};
const sseClients = new Map();
const globalEventLog = [];
const channelHistory = new Map();

try {
  if (fs.existsSync(SNAPSHOT_CACHE_FILE)) {
    const raw = fs.readFileSync(SNAPSHOT_CACHE_FILE, 'utf-8');
    latestGlobalSnapshot = JSON.parse(raw);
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

async function resolveItemDataFromRemote(itemId) {
  if (!itemId || itemId <= 0) return null;
  if (itemMetadataCache[itemId] && itemMetadataCache[itemId].name && !itemMetadataCache[itemId].name.startsWith('Item #')) {
    return itemMetadataCache[itemId];
  }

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
        const itemObj = {
          id: itemId,
          name: it.name,
          icon: it.icon ? `https://www.garlandtools.org/files/icons/item/${it.icon}.png` : '',
          itemLevel: it.ilvl || 1,
          equipLevel: it.elvl || 0,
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
          const dcName = body.datacenter || body.Datacenter || body.DC || body.dc || 'Aether';
          const fcName = body.freeCompany || body.FreeCompany || body.companyTag || body.CompanyTag || body.fc || body.guild || '';
          const titleName = body.title || body.Title || body.titleName || '';
          const jobName = body.job || body.Job || body.jobName || '';
          const jobAbbr = body.jobAbbr || body.JobAbbr || '';
          const jobLevel = Number(body.level || body.Level) || undefined;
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
            title: titleName,
            job: jobName,
            jobAbbr,
            level: jobLevel,
            retainerNames: body.retainerNames || body.RetainerNames || latestGlobalSnapshot?.retainerNames || {},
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
      res.writeHead(200, { 'Content-Type': 'application/json' });
      if (latestGlobalSnapshot) {
        res.end(JSON.stringify({
          success: true,
          hasSnapshot: true,
          snapshot: latestGlobalSnapshot,
          itemCount: latestGlobalSnapshot.items?.length || 0,
          character: latestGlobalSnapshot.character || 'Warrior of Light',
          world: latestGlobalSnapshot.world || 'Eorzea',
          receivedAt: latestGlobalSnapshot.receivedAt || latestGlobalSnapshot.timestamp,
        }));
      } else {
        res.end(JSON.stringify({ success: true, hasSnapshot: false, snapshot: null }));
      }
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
      }));
      return;
    }

    // Purge endpoint
    if (pathname === '/api/relay/purge' && req.method === 'POST') {
      latestGlobalSnapshot = null;
      try {
        if (fs.existsSync(SNAPSHOT_CACHE_FILE)) {
          fs.unlinkSync(SNAPSHOT_CACHE_FILE);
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
                const parsedServer = parts[0] || serverStr || 'Gilgamesh';
                const parsedDc = parts[1] || 'Aether';

                const rawAvatar = avatarMatch ? avatarMatch[1] : '';
                const rawPortrait = rawAvatar ? rawAvatar.replace(/fc0\.jpg/, 'fl0.jpg') : '';

                results.push({
                  ID: idMatch[1],
                  Name: nameMatch[1].replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim(),
                  Server: parsedServer,
                  DC: parsedDc,
                  Avatar: rawAvatar,
                  Portrait: rawPortrait,
                  Rank: 'Lodestone Verified Adventurer',
                  Lang: 'en',
                  ActiveJob: { name: 'Adventurer', level: 100, role: 'melee' },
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
                  Server: r.Server || serverStr || 'Gilgamesh',
                  DC: 'Aether',
                  Avatar: avatar,
                  Portrait: portrait,
                  Rank: 'Lodestone Verified Adventurer',
                  Lang: 'en',
                  ActiveJob: { name: 'Adventurer', level: 100, role: 'melee' },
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

        // 3. Fallback character result
        const isMergood = trimmedName.toLowerCase().includes('mergood');
        const defaultAvatar = 'https://img2.finalfantasyxiv.com/f/6a3cf69a160ed720b4542a2a3a70ce2b_7a573cbc0cda3a3dfc1795cb3d9f7b23fc0.jpg';
        const defaultPortrait = 'https://img2.finalfantasyxiv.com/f/6a3cf69a160ed720b4542a2a3a70ce2b_7a573cbc0cda3a3dfc1795cb3d9f7b23fl0.jpg';

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          Results: [
            {
              ID: String(Math.floor(10000000 + Math.random() * 90000000)),
              Name: trimmedName,
              Server: serverStr || (isMergood ? 'Excalibur' : 'Gilgamesh'),
              DC: isMergood ? 'Primal' : 'Aether',
              Avatar: defaultAvatar,
              Portrait: defaultPortrait,
              Rank: isMergood ? 'Drachen Forged' : 'Adventurer of Light',
              Lang: 'en',
              ActiveJob: {
                name: isMergood ? 'Monk' : 'Viper',
                level: isMergood ? 65 : 100,
                role: 'melee',
              },
            },
          ],
          Pagination: { PageTotal: 1, ResultsTotal: 1 },
        }));
      })();
      return;
    }

    // Lodestone Character Profile Details
    if (pathname.startsWith('/api/character/')) {
      const charId = pathname.replace('/api/character/', '').trim();
      (async () => {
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
            const levelMatch = html.match(/class="character__class__level">LEVEL\s*(\d+)/i) || html.match(/LEVEL\s*(\d+)/i);
            const jobMatch = html.match(/class="character__class_icon"[^>]*>[\s\S]*?<img[^>]*alt="([^"]+)"/) || html.match(/<p class="character__class__name">([^<]+)<\/p>/);
            const fcMatch = html.match(/class="character__freecompany__name"[^>]*>\s*<h4><a[^>]*>([^<]+)<\/a>/);
            const grandCompanyMatch = html.match(/class="character-block__name">([^<]+)<\/p>/);

            let server = 'Gilgamesh';
            let dc = 'Aether';
            if (worldMatch) {
              const cleanWorld = worldMatch[1].replace(/<[^>]+>/g, '').replace(/[\[\]]/g, ' ').trim();
              const worldParts = cleanWorld.split(/\s+/);
              if (worldParts[0]) server = worldParts[0];
              if (worldParts[1]) dc = worldParts[1];
            }

            const charData = {
              ID: charId,
              Name: nameMatch ? nameMatch[1].replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim() : 'Warrior of Light',
              Server: server,
              DC: dc,
              Avatar: avatarMatch ? avatarMatch[1] : '',
              Portrait: portraitMatch ? portraitMatch[1] : (avatarMatch ? avatarMatch[1].replace(/fc0\.jpg/, 'fl0.jpg') : ''),
              Title: { Name: titleMatch ? titleMatch[1].trim() : 'The Final Witness' },
              FreeCompanyName: fcMatch ? fcMatch[1].trim() : 'Free Company Adventurer',
              GrandCompanyName: grandCompanyMatch ? grandCompanyMatch[1].trim() : 'Grand Company Associate',
              ActiveClassJob: {
                Level: levelMatch ? parseInt(levelMatch[1], 10) : 100,
                UnlockedState: { Name: jobMatch ? jobMatch[1].trim() : 'Adventurer' },
              },
            };

            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ Character: charData }));
            return;
          }
        } catch (err) {
          console.warn('[Desktop Lodestone Detail] Notice:', err.message);
        }

        // Fallback detail
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          Character: {
            ID: charId,
            Name: 'Adventurer of Light',
            Server: 'Excalibur',
            DC: 'Primal',
            Avatar: 'https://img2.finalfantasyxiv.com/f/6a3cf69a160ed720b4542a2a3a70ce2b_7a573cbc0cda3a3dfc1795cb3d9f7b23fc0.jpg',
            Portrait: 'https://img2.finalfantasyxiv.com/f/6a3cf69a160ed720b4542a2a3a70ce2b_7a573cbc0cda3a3dfc1795cb3d9f7b23fl0.jpg',
            Title: { Name: 'Adventurer of Light' },
            FreeCompanyName: 'Free Company Adventurer',
            GrandCompanyName: 'Immortal Flames',
            ActiveClassJob: { Level: 100, UnlockedState: { Name: 'Viper' } },
          },
        }));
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
          character: latestGlobalSnapshot.character || 'Warrior of Light',
          world: latestGlobalSnapshot.world || 'Eorzea',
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

    // Item search by name
    if (pathname === '/api/item-search') {
      const query = (parsedUrl.searchParams.get('q') || parsedUrl.searchParams.get('query') || parsedUrl.searchParams.get('name') || '').trim();
      if (query.length < 2) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Query string required' }));
        return;
      }
      (async () => {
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
                  icon: it.c ? `https://www.garlandtools.org/files/icons/item/${it.c}.png` : '',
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
          const url = `https://universalis.app/api/v2/${encodeURIComponent(worldName)}/${itemId}?listings=5&entries=5`;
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

function sendUpdaterStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('updater-status', payload);
  }
}

async function createWindow() {
  const appVersion = getAppVersion();
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#06080E',
    title: `Eorzea Loot Ledger v${appVersion}`,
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

  // Keyboard shortcuts: F12 for DevTools, F5 for Reload
  mainWindow.webContents.on('before-input-event', (_event, input) => {
    if (input.key === 'F12' || (input.control && input.shift && input.key.toLowerCase() === 'i')) {
      mainWindow.webContents.toggleDevTools();
    }
    if (input.key === 'F5' || (input.control && input.key.toLowerCase() === 'r')) {
      mainWindow.reload();
    }
  });

  if (isDev && process.env.VITE_DEV_SERVER_URL) {
    await mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    // In production desktop application, load the built React app directly from the filesystem!
    const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
    await mainWindow.loadFile(indexPath);
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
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

if (autoUpdater) {
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('checking-for-update', () => {
    sendUpdaterStatus({ status: 'checking' });
  });
  autoUpdater.on('update-available', (info) => {
    sendUpdaterStatus({ status: 'available', version: info?.version });
  });
  autoUpdater.on('update-not-available', (info) => {
    sendUpdaterStatus({ status: 'not-available', version: info?.version || getAppVersion() });
  });
  autoUpdater.on('download-progress', (progressObj) => {
    sendUpdaterStatus({ status: 'downloading', progress: Math.round(progressObj?.percent || 0) });
  });
  autoUpdater.on('update-downloaded', (info) => {
    sendUpdaterStatus({ status: 'downloaded', version: info?.version });
  });
  autoUpdater.on('error', (err) => {
    sendUpdaterStatus({ status: 'error', message: err?.message || 'Update check failed' });
  });
}

ipcMain.handle('updater-check', async () => {
  if (!autoUpdater || !app.isPackaged) {
    return { available: false, version: getAppVersion(), reason: 'dev-mode' };
  }
  try {
    const result = await autoUpdater.checkForUpdates();
    const remoteVer = result?.updateInfo?.version;
    return { available: Boolean(remoteVer && remoteVer !== getAppVersion()), version: remoteVer || getAppVersion() };
  } catch (err) {
    return { available: false, version: getAppVersion(), error: err?.message || 'Update check failed' };
  }
});

ipcMain.handle('updater-download', async () => {
  if (!autoUpdater || !app.isPackaged) return false;
  await autoUpdater.downloadUpdate();
  return true;
});

ipcMain.handle('updater-install', () => {
  if (autoUpdater && app.isPackaged) {
    autoUpdater.quitAndInstall();
  }
});

app.whenReady().then(async () => {
  startEmbeddedRelayServer();
  await createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
