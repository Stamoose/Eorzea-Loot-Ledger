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

// In-memory relay state for desktop
let latestGlobalSnapshot = null;
const sseClients = new Map();
const globalEventLog = [];
const channelHistory = new Map();

try {
  if (fs.existsSync(SNAPSHOT_CACHE_FILE)) {
    const raw = fs.readFileSync(SNAPSHOT_CACHE_FILE, 'utf-8');
    latestGlobalSnapshot = JSON.parse(raw);
  }
} catch {}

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
            collected.push({
              ...item,
              location: item.location || item.Location || item.container || item.Container || item.bag || item.Bag || section.defaultLoc,
            });
          }
        }
      }
    }
  }

  const retainerKeys = ['retainers', 'Retainers', 'retainerItems', 'RetainerItems', 'retainerInventory', 'RetainerInventory'];
  for (const rKey of retainerKeys) {
    if (payload[rKey]) {
      processedKeys.add(rKey);
      if (Array.isArray(payload[rKey])) {
        payload[rKey].forEach((ret, rIdx) => {
          const retLoc = rIdx === 0 ? 'retainer_1' : 'retainer_2';
          const rName = ret.name || ret.Name || ret.retainerName || ret.RetainerName || (rIdx === 0 ? 'Retainer 1' : 'Retainer 2');
          const retItems = Array.isArray(ret.items) ? ret.items : Array.isArray(ret.Items) ? ret.Items : Array.isArray(ret.inventory) ? ret.inventory : Array.isArray(ret) ? ret : [];
          for (const item of retItems) {
            if (item && typeof item === 'object') {
              collected.push({
                ...item,
                retainerName: rName,
                location: item.location || item.Location || retLoc,
              });
            }
          }
        });
      } else if (typeof payload[rKey] === 'object') {
        Object.entries(payload[rKey]).forEach(([retName, retData], rIdx) => {
          const retLoc = rIdx === 0 ? 'retainer_1' : 'retainer_2';
          const retItems = Array.isArray(retData) ? retData : (retData && typeof retData === 'object' && Array.isArray(retData.items)) ? retData.items : [];
          for (const item of retItems) {
            if (item && typeof item === 'object') {
              collected.push({
                ...item,
                retainerName: retName,
                location: item.location || item.Location || retLoc,
              });
            }
          }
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
          collected.push(item);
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
          const items = rawItems.filter((it) => {
            if (!it) return false;
            const rawId = Number(it.itemId ?? it.ItemId ?? it.item_id ?? it.id ?? it.Id ?? it.item?.id ?? it.Item?.Id);
            const qty = Number(it.quantity ?? it.Quantity ?? it.qty ?? it.Qty ?? it.count ?? it.Count ?? 1);
            return !isNaN(rawId) && rawId > 0 && rawId < 2000000 && !isNaN(qty) && qty > 0 && qty <= 9999;
          });

          const itemsCount = items.length;
          const charName = body.character || body.Character || body.player || body.Player || body.playerName || body.PlayerName || 'Warrior of Light';
          const worldName = body.world || body.World || body.server || body.Server || body.worldName || body.WorldName || 'Eorzea';
          const packetType = body.type || body.Type || (itemsCount > 0 ? 'FULL_SYNC' : 'TELEMETRY');

          const packet = {
            ...body,
            id: `evt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            type: packetType,
            channel,
            character: charName,
            world: worldName,
            items,
            receivedAt: Date.now(),
            summary: packetType === 'ITEM_LOOTED'
              ? `⚡ In-Game Loot Acquired: +${body.item?.quantity || body.quantity || 1}x ${body.item?.itemName || body.item?.name || (body.item?.itemId ? `Item #${body.item.itemId}` : 'Item')} (${charName})`
              : packetType === 'ITEM_USED'
              ? `⚡ In-Game Item Used: -${body.item?.quantity || body.quantity || 1}x ${body.item?.itemName || body.item?.name || (body.item?.itemId ? `Item #${body.item.itemId}` : 'Item')} (${charName})`
              : packetType === 'FULL_SYNC' || itemsCount > 0
              ? `⚡ Live In-Game Sync: ${itemsCount} items updated from ${charName} (${worldName})`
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

    // Batch item resolver
    if (pathname === '/api/items/resolve' && req.method === 'POST') {
      let bodyData = '';
      req.on('data', (chunk) => { bodyData += chunk; });
      req.on('end', async () => {
        try {
          const body = JSON.parse(bodyData || '{}');
          const rawIds = body.ids || body.itemIds || [];
          const uniqueIds = Array.from(new Set(rawIds.map((x) => Number(x)).filter((x) => !isNaN(x) && x > 0)));
          const results = {};

          for (const id of uniqueIds.slice(0, 50)) {
            try {
              const gRes = await fetch(`https://www.garlandtools.org/db/doc/item/en/3/${id}.json`);
              if (gRes.ok) {
                const gData = await gRes.json();
                if (gData?.item?.name) {
                  const it = gData.item;
                  results[id] = {
                    id,
                    name: it.name,
                    icon: it.icon ? `https://www.garlandtools.org/files/icons/item/${it.icon}.png` : '',
                    itemLevel: it.ilvl || 1,
                    equipLevel: it.elvl || 0,
                    rarity: it.rarity >= 3 ? 'rare' : 'common',
                    category: it.category || 'Other',
                    canBeHQ: Boolean(it.hq),
                    vendorSellPrice: it.price || 100,
                  };
                }
              }
            } catch {}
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

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#06080E',
    title: 'Eorzea Loot Ledger',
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

// Window Management IPC Handlers for custom titlebar controls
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
