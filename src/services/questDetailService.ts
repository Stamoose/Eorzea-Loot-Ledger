import { FFXIVItem, InventorySlot } from '../types/ffxiv';
import { QUEST_REWARD_ICONS, QuestCatalogEntry } from '../data/questCatalogData';
import { getCachedItemIconAndIdByName, resolveItemSynchronous } from './ffxivApiService';
import {
  UNIVERSALIS_NA_REGION,
  getCachedUniversalisPrice,
  getEffectiveMarketPriceInfo,
  getStoredMarketScope,
  resolveMarketScopeTarget,
} from './universalisService';
import { stripFFXIVDescriptionMarkup } from '../utils/catalogCrossReference';
import { getQuestUnlockInfo } from '../utils/itemClassificationHelper';

export interface QuestLinkedRef {
  id: number;
  name: string;
  location?: string;
  genre?: string;
}

export interface QuestDialogueLine {
  speaker: string;
  text: string;
}

export interface QuestRewardItemDetail {
  itemId: number;
  name: string;
  quantity: number;
  icon?: string;
  isOptional?: boolean;
}

export interface QuestDetailRecord {
  questId: number;
  name: string;
  internalId?: string;
  patch?: string;
  level?: number;
  issuerNpc?: string;
  targetNpc?: string;
  location?: string;
  journalEntries: string[];
  objectives: string[];
  dialogue: QuestDialogueLine[];
  prerequisiteQuests: QuestLinkedRef[];
  nextQuests: QuestLinkedRef[];
  requiredItems: Array<{ itemId: number; name: string; quantity: number }>;
  gilReward: number;
  xpReward: number;
  guaranteedRewards: QuestRewardItemDetail[];
  optionalRewards: QuestRewardItemDetail[];
  source: 'live' | 'fallback';
  fetchedAt: number;
}

const QUEST_DETAILS_STORAGE_KEY = 'ffxiv_quest_details_cache_v1';
const QUEST_DETAILS_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_CACHED_QUEST_DETAILS = 120;

const memoryQuestCache = new Map<number, QuestDetailRecord>();
const inflightQuestRequests = new Map<number, Promise<QuestDetailRecord>>();
let questCacheHydrated = false;

function hydrateQuestCache(): void {
  if (questCacheHydrated) return;
  questCacheHydrated = true;
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(QUEST_DETAILS_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, QuestDetailRecord>;
    if (!parsed || typeof parsed !== 'object') return;
    const now = Date.now();
    Object.entries(parsed).forEach(([idKey, entry]) => {
      const id = Number(idKey);
      if (
        Number.isInteger(id) &&
        id > 0 &&
        entry &&
        entry.source === 'live' &&
        typeof entry.fetchedAt === 'number' &&
        now - entry.fetchedAt < QUEST_DETAILS_TTL_MS
      ) {
        memoryQuestCache.set(id, entry);
      }
    });
  } catch {
    // Ignore malformed localStorage cache
  }
}

function persistQuestCache(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const entries = Array.from(memoryQuestCache.entries())
      .filter(([, entry]) => entry.source === 'live')
      .sort((a, b) => b[1].fetchedAt - a[1].fetchedAt)
      .slice(0, MAX_CACHED_QUEST_DETAILS);

    const out: Record<string, QuestDetailRecord> = {};
    for (const [id, entry] of entries) {
      out[String(id)] = entry;
    }
    window.localStorage.setItem(QUEST_DETAILS_STORAGE_KEY, JSON.stringify(out));
  } catch {
    // Ignore storage quota errors
  }
}

export function getCachedQuestDetails(questId: number): QuestDetailRecord | null {
  if (!questId || questId <= 0) return null;
  hydrateQuestCache();
  const cached = memoryQuestCache.get(questId);
  if (!cached) return null;
  if (cached.source === 'live' && Date.now() - cached.fetchedAt >= QUEST_DETAILS_TTL_MS) {
    memoryQuestCache.delete(questId);
    return null;
  }
  return cached;
}

function cleanQuestText(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';
  const stripped = stripFFXIVDescriptionMarkup(raw)
    .replace(/<[^>]+>/g, ' ')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return stripped.replace(/\s+([.,!?;:])/g, '$1');
}

function formatSpeakerLabel(rawSpeaker: string): string {
  const cleaned = rawSpeaker
    .replace(/(?:_\d+)+$/g, '')
    .replace(/^0+/, '')
    .trim();
  if (!cleaned) return 'NPC';

  // Preserve classic Miqo'te apostrophe patterns like Y_SHTOLA or G_RAHA
  const parts = cleaned.split('_').filter(Boolean);
  if (parts.length === 0) return 'NPC';

  return parts
    .map((token) => {
      if (/^[A-Z]$/i.test(token)) return token.toUpperCase();
      return token.charAt(0).toUpperCase() + token.slice(1).toLowerCase();
    })
    .join(' ');
}

function parseXivapiQuestTextRows(rows: any[]): {
  journalEntries: string[];
  objectives: string[];
  dialogue: QuestDialogueLine[];
} {
  const seqEntries: Array<{ idx: number; text: string }> = [];
  const todoEntries: Array<{ idx: number; text: string }> = [];
  const dialogue: QuestDialogueLine[] = [];

  for (const row of rows) {
    const key = String(row?.fields?.unknown0 || '').trim();
    const rawVal = row?.fields?.unknown4;
    if (!key || typeof rawVal !== 'string') continue;

    const text = cleanQuestText(rawVal);
    if (!text) continue;

    const seqMatch = key.match(/_SEQ_(\d+)$/i);
    if (seqMatch) {
      seqEntries.push({ idx: Number(seqMatch[1]), text });
      continue;
    }

    const todoMatch = key.match(/_TODO_(\d+)$/i);
    if (todoMatch) {
      todoEntries.push({ idx: Number(todoMatch[1]), text });
      continue;
    }

    // Skip non-dialogue system/popover/choice markers
    if (/_(POP|SYSTEM|QST|ANN|LOG|EVENT|SELECT|CHOICE|CAPTION|HELP)_/i.test(key)) {
      continue;
    }

    // Format: TEXT_{INTERNAL_ID}_{SPEAKER}_{STEP}
    const dlgMatch = key.match(/^TEXT_[A-Z0-9]+_\d+_(.+)$/i);
    if (dlgMatch && dlgMatch[1]) {
      const rawTail = dlgMatch[1];
      const speakerRaw = rawTail.replace(/(?:_\d+)+$/g, '');
      if (!speakerRaw || /^\d+$/.test(speakerRaw)) continue;
      dialogue.push({
        speaker: formatSpeakerLabel(speakerRaw),
        text,
      });
    }
  }

  seqEntries.sort((a, b) => a.idx - b.idx);
  todoEntries.sort((a, b) => a.idx - b.idx);

  return {
    journalEntries: seqEntries.map((e) => e.text),
    objectives: todoEntries.map((e) => e.text),
    dialogue,
  };
}

export function buildFallbackQuestDetail(quest: QuestCatalogEntry): QuestDetailRecord {
  const guaranteedRewards: QuestRewardItemDetail[] = (quest.rewards || []).map((rewardName) => {
    const meta = QUEST_REWARD_ICONS[rewardName];
    return {
      itemId: meta?.itemId || 0,
      name: rewardName,
      quantity: 1,
      icon: meta?.icon,
      isOptional: false,
    };
  });

  return {
    questId: quest.id,
    name: quest.name,
    level: quest.level,
    issuerNpc: quest.npc?.trim() || undefined,
    location: quest.startZone || quest.zone,
    journalEntries: [],
    objectives: [],
    dialogue: [],
    prerequisiteQuests: [],
    nextQuests: [],
    requiredItems: quest.reqItems ? [...quest.reqItems] : [],
    gilReward: 0,
    xpReward: 0,
    guaranteedRewards,
    optionalRewards: [],
    source: 'fallback',
    fetchedAt: Date.now(),
  };
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 6000): Promise<any | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchQuestDetails(quest: QuestCatalogEntry): Promise<QuestDetailRecord> {
  const cached = getCachedQuestDetails(quest.id);
  if (cached) return cached;

  const existing = inflightQuestRequests.get(quest.id);
  if (existing) return existing;

  const task = (async (): Promise<QuestDetailRecord> => {
    const fallback = buildFallbackQuestDetail(quest);

    const xivapiFields =
      'Id,Name,GilReward,ExpFactor,ClassJobLevel,PreviousQuest,OptionalItemReward,OptionalItemCountReward,Reward,ItemCountReward,ItemCatalyst,ItemCountCatalyst,JournalGenre,PlaceName,IssuerStart,TargetEnd';

    const [garlandData, xivapiQuestInitial] = await Promise.all([
      quest.id > 0
        ? fetchJsonWithTimeout(`https://www.garlandtools.org/db/doc/quest/en/2/${quest.id}.json`, 6500)
        : Promise.resolve(null),
      quest.id > 0
        ? fetchJsonWithTimeout(
            `https://v2.xivapi.com/api/sheet/Quest/${quest.id}?fields=${xivapiFields}`,
            6500
          )
        : Promise.resolve(null),
    ]);

    let xivapiQuest = xivapiQuestInitial;
    if (!xivapiQuest?.fields?.Id && quest.name) {
      const searchRes = await fetchJsonWithTimeout(
        `https://v2.xivapi.com/api/search?sheets=Quest&query=${encodeURIComponent(`Name~"${quest.name}"`)}&fields=Id,Name`,
        6000
      );
      const exactRow = Array.isArray(searchRes?.results)
        ? searchRes.results.find(
            (r: any) => String(r?.fields?.Name || '').trim().toLowerCase() === quest.name.trim().toLowerCase()
          ) || searchRes.results[0]
        : null;
      if (exactRow?.row_id) {
        xivapiQuest = await fetchJsonWithTimeout(
          `https://v2.xivapi.com/api/sheet/Quest/${exactRow.row_id}?fields=${xivapiFields}`,
          6000
        );
      }
    }

    const internalId =
      typeof xivapiQuest?.fields?.Id === 'string' && xivapiQuest.fields.Id
        ? xivapiQuest.fields.Id
        : undefined;

    let questTextData: any = null;
    if (internalId) {
      const folderMatch = internalId.match(/_(\d+)$/);
      const folder = folderMatch
        ? String(Math.floor(Number(folderMatch[1]) / 100)).padStart(3, '0')
        : '000';
      const encodedSheet = encodeURIComponent(`quest/${folder}/${internalId}`);
      questTextData = await fetchJsonWithTimeout(
        `https://v2.xivapi.com/api/sheet/${encodedSheet}?fields=*`,
        7000
      );
    }

    // Build GarlandTools partials lookup map
    const partialsByKey = new Map<string, any>();
    if (Array.isArray(garlandData?.partials)) {
      for (const p of garlandData.partials) {
        if (p?.type && p?.id !== undefined) {
          partialsByKey.set(`${p.type}:${p.id}`, p.obj || {});
        }
      }
    }

    const gQuest = garlandData?.quest;
    const xFields = xivapiQuest?.fields;

    const issuerNpc =
      (gQuest?.issuer ? partialsByKey.get(`npc:${gQuest.issuer}`)?.n : undefined) ||
      (typeof xFields?.IssuerStart?.fields?.Name === 'string' && xFields.IssuerStart.fields.Name) ||
      fallback.issuerNpc;

    const targetNpc =
      (gQuest?.target ? partialsByKey.get(`npc:${gQuest.target}`)?.n : undefined) ||
      (typeof xFields?.TargetEnd?.fields?.Name === 'string' && xFields.TargetEnd.fields.Name) ||
      undefined;

    const location =
      (typeof gQuest?.location === 'string' && gQuest.location) ||
      (typeof xFields?.PlaceName?.fields?.Name === 'string' && xFields.PlaceName.fields.Name) ||
      fallback.location;

    const prerequisiteQuests: QuestLinkedRef[] = [];
    const seenPrereq = new Set<number>();
    if (Array.isArray(gQuest?.reqs?.quests)) {
      for (const qid of gQuest.reqs.quests) {
        const idNum = Number(qid);
        if (!idNum || seenPrereq.has(idNum)) continue;
        seenPrereq.add(idNum);
        const partial = partialsByKey.get(`quest:${idNum}`);
        prerequisiteQuests.push({
          id: idNum,
          name: partial?.n || `Quest #${idNum}`,
          location: partial?.l,
        });
      }
    }
    if (prerequisiteQuests.length === 0 && Array.isArray(xFields?.PreviousQuest)) {
      for (const pq of xFields.PreviousQuest) {
        const idNum = Number(pq?.row_id || pq?.value || 0);
        if (!idNum || seenPrereq.has(idNum)) continue;
        seenPrereq.add(idNum);
        prerequisiteQuests.push({
          id: idNum,
          name: pq?.fields?.Name || `Quest #${idNum}`,
        });
      }
    }

    const nextQuests: QuestLinkedRef[] = [];
    const seenNext = new Set<number>();
    if (Array.isArray(gQuest?.next)) {
      for (const qid of gQuest.next) {
        const idNum = Number(qid);
        if (!idNum || seenNext.has(idNum)) continue;
        seenNext.add(idNum);
        const partial = partialsByKey.get(`quest:${idNum}`);
        nextQuests.push({
          id: idNum,
          name: partial?.n || `Quest #${idNum}`,
          location: partial?.l,
        });
      }
    }

    // Rewards (GarlandTools + XIVAPI + local catalog merge)
    const guaranteedRewards: QuestRewardItemDetail[] = [];
    const optionalRewards: QuestRewardItemDetail[] = [];
    const seenGuaranteed = new Set<string>();
    const seenOptional = new Set<string>();

    const pushReward = (target: QuestRewardItemDetail[], seen: Set<string>, item: QuestRewardItemDetail) => {
      const key = item.itemId > 0 ? `id:${item.itemId}` : `name:${item.name.toLowerCase()}`;
      if (!item.name || seen.has(key)) return;
      seen.add(key);
      target.push(item);
    };

    if (Array.isArray(gQuest?.reward?.items)) {
      for (const rw of gQuest.reward.items) {
        const itemId = Number(rw?.id || 0);
        if (!itemId) continue;
        const partial = partialsByKey.get(`item:${itemId}`);
        const localResolved = resolveItemSynchronous(itemId, partial?.n);
        const name =
          partial?.n ||
          (!localResolved.name.startsWith('Item #') ? localResolved.name : `Item #${itemId}`);
        const icon = partial?.c
          ? `https://www.garlandtools.org/files/icons/item/${partial.c}.png`
          : localResolved.icon || undefined;
        const entry: QuestRewardItemDetail = {
          itemId,
          name,
          quantity: Math.max(1, Number(rw?.num || rw?.count || 1)),
          icon,
          isOptional: Boolean(rw?.one),
        };
        if (entry.isOptional) {
          pushReward(optionalRewards, seenOptional, entry);
        } else {
          pushReward(guaranteedRewards, seenGuaranteed, entry);
        }
      }
    }

    if (Array.isArray(xFields?.Reward)) {
      const counts = Array.isArray(xFields?.ItemCountReward) ? xFields.ItemCountReward : [];
      xFields.Reward.forEach((rw: any, idx: number) => {
        const itemId = Number(rw?.row_id || rw?.value || 0);
        const name = String(rw?.fields?.Name || '').trim();
        if (!itemId || !name) return;
        const iconObj = rw?.fields?.Icon;
        const iconUrl =
          typeof iconObj?.path_hr1 === 'string' && iconObj.path_hr1
            ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(iconObj.path_hr1)}&format=png`
            : typeof iconObj?.path === 'string' && iconObj.path
            ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(iconObj.path)}&format=png`
            : undefined;
        pushReward(guaranteedRewards, seenGuaranteed, {
          itemId,
          name,
          quantity: Math.max(1, Number(counts[idx] || 1)),
          icon: iconUrl,
          isOptional: false,
        });
      });
    }

    if (Array.isArray(xFields?.OptionalItemReward)) {
      const counts = Array.isArray(xFields?.OptionalItemCountReward) ? xFields.OptionalItemCountReward : [];
      xFields.OptionalItemReward.forEach((rw: any, idx: number) => {
        const itemId = Number(rw?.row_id || rw?.value || 0);
        const name = String(rw?.fields?.Name || '').trim();
        if (!itemId || !name) return;
        const iconObj = rw?.fields?.Icon;
        const iconUrl =
          typeof iconObj?.path_hr1 === 'string' && iconObj.path_hr1
            ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(iconObj.path_hr1)}&format=png`
            : typeof iconObj?.path === 'string' && iconObj.path
            ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(iconObj.path)}&format=png`
            : undefined;
        pushReward(optionalRewards, seenOptional, {
          itemId,
          name,
          quantity: Math.max(1, Number(counts[idx] || 1)),
          icon: iconUrl,
          isOptional: true,
        });
      });
    }

    // Ensure local catalog reward items are never dropped
    for (const localRw of fallback.guaranteedRewards) {
      pushReward(guaranteedRewards, seenGuaranteed, localRw);
    }

    // Required turn-in items
    const requiredItems: Array<{ itemId: number; name: string; quantity: number }> = [
      ...fallback.requiredItems,
    ];
    if (requiredItems.length === 0 && Array.isArray(xFields?.ItemCatalyst)) {
      const catCounts = Array.isArray(xFields?.ItemCountCatalyst) ? xFields.ItemCountCatalyst : [];
      xFields.ItemCatalyst.forEach((cat: any, idx: number) => {
        const idNum = Number(cat?.row_id || cat?.value || 0);
        const name = String(cat?.fields?.Name || '').trim();
        if (idNum > 0 && name) {
          requiredItems.push({
            itemId: idNum,
            name,
            quantity: Math.max(1, Number(catCounts[idx] || 1)),
          });
        }
      });
    }

    const parsedText = Array.isArray(questTextData?.rows)
      ? parseXivapiQuestTextRows(questTextData.rows)
      : { journalEntries: [], objectives: [], dialogue: [] };

    const gilReward = Number(gQuest?.reward?.gil ?? xFields?.GilReward ?? 0) || 0;
    const xpReward = Number(gQuest?.reward?.xp ?? 0) || 0;
    const patch =
      gQuest?.patch !== undefined && gQuest?.patch !== null
        ? String(gQuest.patch)
        : undefined;

    const hasLiveData = Boolean(garlandData?.quest || xivapiQuest?.fields || questTextData?.rows);

    const record: QuestDetailRecord = {
      questId: quest.id,
      name: quest.name,
      internalId,
      patch,
      level: Number(xFields?.ClassJobLevel?.[0] ?? quest.level) || quest.level,
      issuerNpc,
      targetNpc,
      location,
      journalEntries: parsedText.journalEntries,
      objectives: parsedText.objectives,
      dialogue: parsedText.dialogue,
      prerequisiteQuests,
      nextQuests,
      requiredItems,
      gilReward,
      xpReward,
      guaranteedRewards,
      optionalRewards,
      source: hasLiveData ? 'live' : 'fallback',
      fetchedAt: Date.now(),
    };

    if (record.source === 'live' && quest.id > 0) {
      memoryQuestCache.set(quest.id, record);
      persistQuestCache();
    }

    return record;
  })().finally(() => {
    inflightQuestRequests.delete(quest.id);
  });

  inflightQuestRequests.set(quest.id, task);
  return task;
}

export function resolveQuestRewardItemAndSlot(
  reward: {
    name: string;
    itemId?: number;
    quantity?: number;
    icon?: string;
    questName?: string;
    zone?: string;
  },
  inventory: InventorySlot[]
): {
  item: FFXIVItem;
  matchedInventorySlot: InventorySlot | null;
  tooltipSlot: InventorySlot;
  ownedQty: number;
} {
  const cleanName = reward.name.trim();
  const cleanNameLower = cleanName.toLowerCase();
  const targetId = reward.itemId && reward.itemId > 0 ? reward.itemId : 0;

  let matchedSlot: InventorySlot | null = null;
  let ownedQty = 0;

  for (const slot of inventory) {
    if (!slot || !slot.item?.name) continue;
    const slotId = slot.itemId > 1000000 ? slot.itemId % 1000000 : slot.itemId;
    const matches =
      (targetId > 0 && slotId === targetId) ||
      slot.item.name.trim().toLowerCase() === cleanNameLower;
    if (matches) {
      if (!matchedSlot) matchedSlot = slot;
      ownedQty += Number(slot.quantity) || 0;
    }
  }

  const unlockInfo = !matchedSlot
    ? getQuestUnlockInfo(cleanName, {
        zone: reward.zone,
        questName: reward.questName,
        id: targetId,
      })
    : null;

  if (unlockInfo) {
    const unlockItem: FFXIVItem = {
      id: 0,
      name: cleanName,
      icon: reward.icon || '',
      itemLevel: 0,
      equipLevel: 0,
      uiCategory: 'Quest Unlock',
      rarity: 'rare',
      category: 'Custom Delivery & Quest',
      description: unlockInfo.summary,
      stackSize: 1,
      canBeHQ: false,
      utility: {
        verdict: 'collectible',
        verdictLabel: unlockInfo.badgeLabel,
        verdictReason: unlockInfo.summary,
        sourceOrigin: reward.questName
          ? `Quest Completion: ${reward.questName}${reward.zone ? ` (${reward.zone})` : ''}`
          : 'Quest Completion Unlock',
        sourceBadge: unlockInfo.unlockType,
        actionLabel: unlockInfo.badgeLabel,
        actionDetail: unlockInfo.details.join(' '),
        isUntradable: true,
        isUnique: false,
        marketBoard: {
          isTradable: false,
          vendorSellPrice: 0,
          marketEstimateGil: 0,
        },
        expansion: 'A Realm Reborn',
      },
    };

    const tooltipSlot: InventorySlot = {
      id: `quest-reward-preview-unlock-${cleanNameLower}`,
      itemId: 0,
      location: 'inventory_1',
      quantity: Math.max(1, reward.quantity || 1),
      isHQ: false,
      lastUpdated: '',
      item: unlockItem,
    };

    return {
      item: unlockItem,
      matchedInventorySlot: null,
      tooltipSlot,
      ownedQty: 0,
    };
  }

  const cachedIconMeta =
    !targetId || !reward.icon ? getCachedItemIconAndIdByName(cleanName) : null;
  const effectiveId = targetId || cachedIconMeta?.itemId || matchedSlot?.itemId || 0;
  const effectiveIcon = reward.icon || cachedIconMeta?.iconUrl || matchedSlot?.item.icon;

  let item: FFXIVItem;
  if (matchedSlot) {
    item = matchedSlot.item;
  } else {
    const resolved = resolveItemSynchronous(effectiveId, cleanName, false, effectiveIcon);
    item = {
      ...resolved,
      id: resolved.id > 0 ? resolved.id : effectiveId,
      name: cleanName || resolved.name,
      icon: resolved.icon || effectiveIcon || '',
      description:
        resolved.description ||
        `${cleanName} — Obtained as a quest reward or unlock in Eorzea.`,
    };
  }

  // Enrich tooltip Market Board cache if available
  const resolvedId = item.id > 0 ? item.id : effectiveId;
  if (resolvedId > 0 && !item.utility?.marketBoard?.isLiveUniversalis) {
    const activeScope = getStoredMarketScope();
    let storedWorld = '';
    try {
      const rawChar =
        typeof window !== 'undefined' ? window.localStorage.getItem('ffxiv_character') : null;
      if (rawChar) {
        const parsed = JSON.parse(rawChar);
        if (typeof parsed?.server === 'string') storedWorld = parsed.server.trim();
      }
    } catch {
      // Ignore storage errors
    }
    const targetScope = resolveMarketScopeTarget(activeScope, storedWorld);
    const cachedMb =
      getCachedUniversalisPrice(resolvedId, targetScope) ||
      (activeScope === 'all_na'
        ? getCachedUniversalisPrice(resolvedId, UNIVERSALIS_NA_REGION)
        : null);
    if (cachedMb) {
      const info = getEffectiveMarketPriceInfo(cachedMb, false, targetScope);
      item = {
        ...item,
        utility: {
          ...item.utility,
          isUntradable: !cachedMb.isTradable,
          marketBoard: {
            ...item.utility?.marketBoard,
            isTradable: cachedMb.isTradable,
            marketEstimateGil: info.price,
            marketWorldName: info.worldName || undefined,
            isLiveUniversalis: cachedMb.isTradable && info.price > 0,
          },
        },
      };
    }
  }

  const tooltipSlot: InventorySlot = matchedSlot
    ? matchedSlot
    : {
        id: `quest-reward-preview-${resolvedId || cleanNameLower}`,
        itemId: resolvedId,
        location: 'inventory_1',
        quantity: Math.max(1, reward.quantity || 1),
        isHQ: false,
        lastUpdated: '',
        item,
      };

  return {
    item,
    matchedInventorySlot: matchedSlot,
    tooltipSlot,
    ownedQty,
  };
}
