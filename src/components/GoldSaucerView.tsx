import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Coins,
  Compass,
  Copy,
  Crown,
  Dices,
  ExternalLink,
  Feather,
  Gem,
  Layers,
  LayoutGrid,
  MapPin,
  PackageCheck,
  Rows3,
  Search,
  Store,
  Swords,
  Ticket,
  Trophy,
  X,
} from 'lucide-react';
import { FFXIVItem, InventorySlot, LodestoneCharacter } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import { SyncedQuestState } from '../utils/completionistProgressManager';
import {
  SyncedCurrencyBalances,
  buildInventoryTokenLookup,
  buildLiveCurrencyBalanceMap,
} from '../utils/currencyTracker';
import {
  loadAchievementUserTrackingState,
  loadCachedAchievementCatalog,
} from '../services/achievementService';
import {
  getTitleCharacterProfileKey,
  loadCachedTitleCatalog,
  loadTitleUserTrackingState,
} from '../services/titleService';
import { MODAL_GLOW_PRESETS } from '../utils/modalThemeGlow';
import {
  buildSyncedCollectibleUnlockSet,
  isCollectibleUnlockedInSet,
} from '../utils/compendiumTracker';
import { formatSlotLocationLabel } from '../utils/locationHelper';
import {
  CARDIAN_MOUNT_THRESHOLD,
  CHOCOBO_RACING_MILESTONES,
  CHOCOBO_RACING_SUPPLIES,
  CHOCOBO_RATING_CLASSES,
  CURATED_TRIPLE_TRIAD_CARDS,
  GOLD_SAUCER_ACHIEVEMENTS,
  GOLD_SAUCER_PRIZE_CATALOG,
  GOLD_SAUCER_WEEKLY_ACTIVITIES,
  GoldSaucerPrizeCategory,
  GoldSaucerPrizePiece,
  TRIPLE_TRIAD_TOTAL_REFERENCE,
  TripleTriadCardDef,
  TripleTriadSourceCategory,
  fetchMasterTripleTriadCatalog,
  formatCardNumber,
  formatTriadStatValue,
  loadCachedTripleTriadCatalog,
  normalizeTriadItemKey,
  resolveNearestAetheryte,
} from '../data/tripleTriadData';
import { ThemedSelect } from './ThemedSelect';
import { FFXIVItemIcon } from './FFXIVItemIcon';

interface GoldSaucerViewProps {
  inventory: InventorySlot[];
  character?: LodestoneCharacter | null;
  syncedUnlocks?: SyncedCharacterUnlocks | null;
  syncedQuestState?: SyncedQuestState | null;
  syncedCurrencies: SyncedCurrencyBalances;
  onSelectItem: (item: FFXIVItem, slot?: InventorySlot | null) => void;
  isDarkMode?: boolean;
}

type SectionKey = 'codex' | 'mgp_prizes' | 'chocobo';
type CardViewMode = 'compact' | 'detailed';
type CardOwnershipFilter = 'all' | 'missing' | 'owned' | 'unregistered_bags';
type CardSortMode = 'number_asc' | 'rarity_desc' | 'alpha_asc';
type PrizeCategoryFilter = 'All' | GoldSaucerPrizeCategory;

type PrizeOwnershipKind = 'glamour_dresser' | 'armoire' | 'inventory' | 'unlocked' | 'missing';

interface ResolvedPrizeItemStatus {
  owned: boolean;
  kind: PrizeOwnershipKind;
  badgeText: string;
  locationLabel: string | null;
  primarySlot: InventorySlot | null;
}

const CARD_SORT_OPTIONS = [
  { value: 'number_asc', label: 'Card Number #' },
  { value: 'rarity_desc', label: 'Rarity (High → Low)' },
  { value: 'alpha_asc', label: 'Alphabetical (A → Z)' },
];

const SOURCE_FILTER_OPTIONS: ('All Sources' | TripleTriadSourceCategory)[] = [
  'All Sources',
  'NPC Duel',
  'Duty / Raid Drop',
  'MGP / Card Pack',
  'Achievement / Quest',
];

const PRIZE_CATEGORIES: PrizeCategoryFilter[] = [
  'All',
  'Mount',
  'Minion',
  'Hairstyle',
  'Glamour',
  'Fashion Accessory',
  'Emote',
  'Barding',
  "Framer's Kit",
  'Orchestrion',
  'Furnishing',
];

const CARD_TYPE_ACCENT: Record<string, string> = {
  Primal: 'text-amber-300',
  Scion: 'text-sky-300',
  Beastman: 'text-emerald-300',
  Garlean: 'text-rose-300',
  Normal: 'text-slate-400',
};

function renderStars(count: number): string {
  return '★'.repeat(Math.max(1, Math.min(5, count)));
}

const MiniTriadDiamond: React.FC<{
  stats: TripleTriadCardDef['stats'];
  size?: 'sm' | 'lg';
}> = ({ stats, size = 'sm' }) => {
  if (size === 'lg') {
    return (
      <div
        aria-label={`Card stats: Top ${formatTriadStatValue(stats.top)}, Right ${formatTriadStatValue(stats.right)}, Bottom ${formatTriadStatValue(stats.bottom)}, Left ${formatTriadStatValue(stats.left)}`}
        className="w-24 h-24 rounded-xl border border-fuchsia-500/40 bg-[#070A12] grid grid-cols-3 grid-rows-3 place-items-center p-1.5 font-mono tabular-nums shadow-inner"
      >
        <span />
        <span className="text-base font-black text-white">{formatTriadStatValue(stats.top)}</span>
        <span />
        <span className="text-base font-black text-white">{formatTriadStatValue(stats.left)}</span>
        <span className="w-2 h-2 rotate-45 bg-fuchsia-500/60 border border-fuchsia-300/70" />
        <span className="text-base font-black text-white">{formatTriadStatValue(stats.right)}</span>
        <span />
        <span className="text-base font-black text-white">{formatTriadStatValue(stats.bottom)}</span>
        <span />
      </div>
    );
  }

  return (
    <div
      aria-label={`Stats ${formatTriadStatValue(stats.top)}/${formatTriadStatValue(stats.right)}/${formatTriadStatValue(stats.bottom)}/${formatTriadStatValue(stats.left)}`}
      className="w-11 h-11 rounded-lg border border-slate-700/80 bg-[#060911] grid grid-cols-3 grid-rows-3 place-items-center text-[10px] font-mono tabular-nums font-bold text-slate-100 leading-none shrink-0"
    >
      <span />
      <span>{formatTriadStatValue(stats.top)}</span>
      <span />
      <span>{formatTriadStatValue(stats.left)}</span>
      <span className="w-1 h-1 rotate-45 bg-fuchsia-400/70" />
      <span>{formatTriadStatValue(stats.right)}</span>
      <span />
      <span>{formatTriadStatValue(stats.bottom)}</span>
      <span />
    </div>
  );
};

const CardArtThumb: React.FC<{
  card: TripleTriadCardDef;
  sizeClass?: string;
}> = ({ card, sizeClass = 'w-11 h-11' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const src = card.image || card.icon;

  if (!src || imgFailed) {
    return (
      <div
        className={`${sizeClass} rounded-lg border border-fuchsia-500/35 bg-gradient-to-br from-fuchsia-950/60 via-[#110b1c] to-[#070A12] flex flex-col items-center justify-center text-fuchsia-300 shrink-0 select-none`}
      >
        <Dices className="w-4 h-4 opacity-85" />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-lg border border-fuchsia-500/35 bg-[#070A12] overflow-hidden shrink-0 flex items-center justify-center`}
    >
      <img
        src={src}
        alt={`${card.name} Triple Triad card artwork`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
};

export const GoldSaucerView: React.FC<GoldSaucerViewProps> = ({
  inventory,
  character,
  syncedUnlocks,
  syncedQuestState,
  syncedCurrencies,
  onSelectItem,
}) => {
  // All three section accordions CLOSED by default
  const [expandedSections, setExpandedSections] = useState<Record<SectionKey, boolean>>({
    codex: false,
    mgp_prizes: false,
    chocobo: false,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [cardViewMode, setCardViewMode] = useState<CardViewMode>('detailed');
  const [ownershipFilter, setOwnershipFilter] = useState<CardOwnershipFilter>('all');
  const [rarityFilter, setRarityFilter] = useState<number>(0); // 0 = All ★
  const [sourceFilter, setSourceFilter] = useState<'All Sources' | TripleTriadSourceCategory>('All Sources');
  const [cardSortMode, setCardSortMode] = useState<CardSortMode>('number_asc');
  const [inspectedCard, setInspectedCard] = useState<TripleTriadCardDef | null>(null);
  const [copiedNpcKey, setCopiedNpcKey] = useState<string | null>(null);

  const [prizeCategoryFilter, setPrizeCategoryFilter] = useState<PrizeCategoryFilter>('All');
  const [onlyAffordablePrizes, setOnlyAffordablePrizes] = useState(false);
  const [inspectedPrizeId, setInspectedPrizeId] = useState<string | null>(null);

  // Hydrate full 430+ Triple Triad Card Catalog from FFXIV Collect (cached 24h)
  const [cardsCatalog, setCardsCatalog] = useState<TripleTriadCardDef[]>(() => {
    const cached = loadCachedTripleTriadCatalog();
    return cached && cached.cards.length > 0 ? cached.cards : CURATED_TRIPLE_TRIAD_CARDS;
  });

  useEffect(() => {
    let cancelled = false;
    fetchMasterTripleTriadCatalog()
      .then((res) => {
        if (!cancelled && res.cards.length > 0) {
          setCardsCatalog(res.cards);
        }
      })
      .catch(() => {
        // Keep curated / cached cards silently
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Close Card / Prize Inspector modals on Escape (respecting stacked ItemUtilityModal)
  useEffect(() => {
    if (!inspectedCard && !inspectedPrizeId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.getElementById('item-utility-modal')) return;
        if (inspectedPrizeId) {
          setInspectedPrizeId(null);
        } else if (inspectedCard) {
          setInspectedCard(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspectedCard, inspectedPrizeId]);

  // Lock background body scroll while Card or Prize Inspection modal is open
  useEffect(() => {
    if ((!inspectedCard && !inspectedPrizeId) || typeof document === 'undefined') return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [inspectedCard, inspectedPrizeId]);

  useEffect(() => {
    setCopiedNpcKey(null);
  }, [inspectedCard?.id]);

  const handleCopyNpcLocation = async (npcKey: string, locationText: string) => {
    let copied = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(locationText);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied && typeof document !== 'undefined') {
      try {
        const ta = document.createElement('textarea');
        ta.value = locationText;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopiedNpcKey(npcKey);
      window.setTimeout(() => {
        setCopiedNpcKey((prev) => (prev === npcKey ? null : prev));
      }, 2000);
    }
  };

  // 1. Live Inventory Indexing (Strictly isolate Triple Triad Card items vs general items)
  const inventoryStats = useMemo(() => {
    const bagCardsByNormalizedName = new Map<string, { qty: number; slots: InventorySlot[] }>();
    const bagCardsById = new Map<number, { qty: number; slots: InventorySlot[] }>();
    const bagItemsByName = new Map<string, { qty: number; slots: InventorySlot[] }>();
    const bagItemsById = new Map<number, { qty: number; slots: InventorySlot[] }>();

    for (const slot of inventory) {
      if (!slot || !slot.item || slot.quantity <= 0) continue;
      const itemName = slot.item.name?.trim() || '';
      const key = normalizeTriadItemKey(itemName);
      const uiCat = (slot.item.uiCategory || '').toLowerCase();
      const cat = (slot.item.category || '').toLowerCase();
      const cleanId = slot.itemId > 0 ? (slot.itemId > 1000000 ? slot.itemId % 1000000 : slot.itemId) : 0;
      const isActualTripleTriadCard =
        (uiCat.includes('triple triad') ||
          cat.includes('triple triad') ||
          key.endsWith(' card')) &&
        (cleanId === 0 || cleanId >= 9772);

      if (key) {
        const entry = bagItemsByName.get(key) || { qty: 0, slots: [] };
        entry.qty += slot.quantity;
        entry.slots.push(slot);
        bagItemsByName.set(key, entry);

        if (isActualTripleTriadCard) {
          const cardEntry = bagCardsByNormalizedName.get(key) || { qty: 0, slots: [] };
          cardEntry.qty += slot.quantity;
          cardEntry.slots.push(slot);
          bagCardsByNormalizedName.set(key, cardEntry);
        }
      }

      if (cleanId > 0) {
        const idEntry = bagItemsById.get(cleanId) || { qty: 0, slots: [] };
        idEntry.qty += slot.quantity;
        idEntry.slots.push(slot);
        bagItemsById.set(cleanId, idEntry);

        if (isActualTripleTriadCard) {
          const cardIdEntry = bagCardsById.get(cleanId) || { qty: 0, slots: [] };
          cardIdEntry.qty += slot.quantity;
          cardIdEntry.slots.push(slot);
          bagCardsById.set(cleanId, cardIdEntry);
        }
      }
    }

    return { bagCardsByNormalizedName, bagCardsById, bagItemsByName, bagItemsById };
  }, [inventory]);

  // 2. Synced Collectibles, Achievements, Titles, Quests & Live MGP Balance
  const syncData = useMemo(() => {
    const profileKey = getTitleCharacterProfileKey(character || undefined);
    const achState = loadAchievementUserTrackingState(profileKey);
    const titleState = loadTitleUserTrackingState(profileKey);
    const achCatalog = loadCachedAchievementCatalog()?.achievements || [];
    const titleCatalog = loadCachedTitleCatalog()?.titles || [];

    const unlockedAchievementIds = new Set<number>([
      ...(syncedUnlocks?.unlockedAchievementIds || []),
      ...(achState.ffxivCollectUnlockedIds || []),
    ]);

    const unlockedTitleIds = new Set<number>([
      ...(syncedUnlocks?.unlockedTitleIds || []),
      ...(titleState.ffxivCollectUnlockedIds || []),
    ]);
    if (syncedUnlocks?.activeTitleId && syncedUnlocks.activeTitleId > 0) {
      unlockedTitleIds.add(syncedUnlocks.activeTitleId);
    }
    if (character?.activeTitleId && character.activeTitleId > 0) {
      unlockedTitleIds.add(character.activeTitleId);
    }

    for (const t of titleCatalog) {
      if (unlockedTitleIds.has(t.id) && t.achievementId && t.achievementId > 0) {
        unlockedAchievementIds.add(t.achievementId);
      }
    }
    for (const a of achCatalog) {
      if (a.rewardTitleId && unlockedTitleIds.has(a.rewardTitleId)) {
        unlockedAchievementIds.add(a.id);
      }
    }

    const unlockedAchievementNames = new Set<string>();
    for (const a of achCatalog) {
      if (unlockedAchievementIds.has(a.id) && a.name) {
        unlockedAchievementNames.add(a.name.trim().toLowerCase());
      }
    }

    const unlockedTitleNames = new Set<string>();
    if (character?.title && character.title.trim()) {
      unlockedTitleNames.add(character.title.trim().toLowerCase());
    }
    for (const t of titleCatalog) {
      if (unlockedTitleIds.has(t.id)) {
        if (t.name) unlockedTitleNames.add(t.name.trim().toLowerCase());
        if (t.femaleName) unlockedTitleNames.add(t.femaleName.trim().toLowerCase());
      }
    }

    const completedQuests = new Set<number>([
      ...(syncedQuestState?.completedQuestIds || []),
      ...(syncedUnlocks?.completedQuestIds || []),
    ]);

    const collectibleUnlockSet = buildSyncedCollectibleUnlockSet(syncedUnlocks);
    const unlockedMountIdSet = new Set<number>(
      (syncedUnlocks?.unlockedMountIds || []).filter((n) => Number.isFinite(n) && n > 0)
    );

    const tokenLookup = buildInventoryTokenLookup(inventory);
    const balanceMap = buildLiveCurrencyBalanceMap(syncedCurrencies, tokenLookup);
    const mgpBalance = balanceMap.walletBalances.mgp ?? null;

    const hasAchievementMatch = (patterns: string[]): boolean => {
      for (const n of unlockedAchievementNames) {
        if (patterns.some((p) => n.includes(p.toLowerCase()))) return true;
      }
      return false;
    };

    const hasTitleMatch = (patterns?: string[]): boolean => {
      if (!patterns || patterns.length === 0) return false;
      for (const n of unlockedTitleNames) {
        if (patterns.some((p) => n === p.toLowerCase() || n.includes(p.toLowerCase()))) {
          return true;
        }
      }
      return false;
    };

    return {
      unlockedAchievementNames,
      unlockedTitleNames,
      completedQuests,
      collectibleUnlockSet,
      unlockedMountIdSet,
      mgpBalance,
      hasAchievementMatch,
      hasTitleMatch,
    };
  }, [character, syncedUnlocks, syncedQuestState, syncedCurrencies, inventory]);

  // 3. Per-Card Ownership & Bag Status Resolution (Read-Only)
  const resolvedCards = useMemo(() => {
    const unlockedCardIdSet = new Set<number>(
      (syncedUnlocks?.unlockedCardIds || []).filter((id) => Number.isFinite(id) && id > 0)
    );
    return cardsCatalog.map((card) => {
      const cardItemKey = normalizeTriadItemKey(card.itemName);
      const cardNameKey = normalizeTriadItemKey(card.name);
      const fallbackCardKey = normalizeTriadItemKey(`${card.name} Card`);

      const isOwned =
        unlockedCardIdSet.has(card.id) ||
        syncData.collectibleUnlockSet.has(`card:${card.id}`) ||
        isCollectibleUnlockedInSet(syncData.collectibleUnlockSet, card.itemName, card.itemId) ||
        isCollectibleUnlockedInSet(syncData.collectibleUnlockSet, `${card.name} Card`) ||
        syncData.collectibleUnlockSet.has(normalizeTriadItemKey(`${card.name} Card`));

      const bagMatch =
        inventoryStats.bagCardsByNormalizedName.get(cardItemKey) ||
        inventoryStats.bagCardsByNormalizedName.get(fallbackCardKey) ||
        (cardNameKey.endsWith(' card') ? inventoryStats.bagCardsByNormalizedName.get(cardNameKey) : undefined) ||
        (card.itemId && card.itemId >= 9772 ? inventoryStats.bagCardsById.get(card.itemId) : undefined);

      const bagQty = bagMatch?.qty || 0;
      const bagSlot = bagMatch?.slots[0] || null;
      const isUnregisteredInBags = !isOwned && bagQty > 0;

      return {
        card,
        isOwned,
        bagQty,
        bagSlot,
        isUnregisteredInBags,
      };
    });
  }, [cardsCatalog, syncData.collectibleUnlockSet, syncedUnlocks?.unlockedCardIds, inventoryStats]);

  const cardTotals = useMemo(() => {
    let ownedCount = 0;
    let unregisteredBagCount = 0;
    for (const entry of resolvedCards) {
      if (entry.isOwned) ownedCount += 1;
      if (entry.isUnregisteredInBags) unregisteredBagCount += 1;
    }
    const catalogCount = resolvedCards.length;
    const denominator = Math.max(catalogCount, TRIPLE_TRIAD_TOTAL_REFERENCE);
    const percent = denominator > 0 ? Math.min(100, Math.round((ownedCount / denominator) * 100)) : 0;

    const cardianMountUnlocked =
      ownedCount >= CARDIAN_MOUNT_THRESHOLD ||
      syncData.completedQuests.has(69693) ||
      syncData.hasAchievementMatch(['a card in the hand']) ||
      isCollectibleUnlockedInSet(syncData.collectibleUnlockSet, 'Magicked Card') ||
      isCollectibleUnlockedInSet(syncData.collectibleUnlockSet, 'Cardian');

    return {
      ownedCount,
      unregisteredBagCount,
      catalogCount,
      denominator,
      percent,
      cardianMountUnlocked,
    };
  }, [resolvedCards, syncData]);

  // 4. Filtered & Sorted Cards
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredCards = useMemo(() => {
    const list = resolvedCards.filter(({ card, isOwned, isUnregisteredInBags }) => {
      if (ownershipFilter === 'owned' && !isOwned) return false;
      if (ownershipFilter === 'missing' && isOwned) return false;
      if (ownershipFilter === 'unregistered_bags' && !isUnregisteredInBags) return false;
      if (rarityFilter > 0 && card.stars !== rarityFilter) return false;
      if (sourceFilter !== 'All Sources' && !card.sourceCategories.includes(sourceFilter)) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        card.name.toLowerCase().includes(normalizedQuery) ||
        formatCardNumber(card.cardNumber).toLowerCase().includes(normalizedQuery) ||
        card.cardType.toLowerCase().includes(normalizedQuery) ||
        card.npcs.some(
          (n) =>
            n.npcName.toLowerCase().includes(normalizedQuery) ||
            n.zone.toLowerCase().includes(normalizedQuery) ||
            n.rules.some((r) => r.toLowerCase().includes(normalizedQuery))
        ) ||
        card.duties.some((d) => d.toLowerCase().includes(normalizedQuery)) ||
        card.packs.some((p) => p.packName.toLowerCase().includes(normalizedQuery))
      );
    });

    return [...list].sort((a, b) => {
      if (cardSortMode === 'rarity_desc') {
        if (b.card.stars !== a.card.stars) return b.card.stars - a.card.stars;
        return a.card.cardNumber - b.card.cardNumber;
      }
      if (cardSortMode === 'alpha_asc') {
        return a.card.name.localeCompare(b.card.name);
      }
      return a.card.cardNumber - b.card.cardNumber;
    });
  }, [
    resolvedCards,
    ownershipFilter,
    rarityFilter,
    sourceFilter,
    normalizedQuery,
    cardSortMode,
  ]);

  // 5. Synced Gold Saucer Achievements & Prize Catalog
  const resolvedAchievements = useMemo(() => {
    return GOLD_SAUCER_ACHIEVEMENTS.map((ach) => {
      const synced =
        syncData.hasAchievementMatch(ach.achievementPatterns) ||
        syncData.hasTitleMatch(ach.titlePatterns) ||
        Boolean(ach.questIds?.some((qId) => syncData.completedQuests.has(qId))) ||
        (ach.id === 'ach_cardian_mount' && cardTotals.cardianMountUnlocked);
      return { ...ach, synced };
    });
  }, [syncData, cardTotals.cardianMountUnlocked]);

  const syncedSaucerAchCount = resolvedAchievements.filter((a) => a.synced).length;
  const saucerAchPercent = Math.round(
    (syncedSaucerAchCount / Math.max(1, resolvedAchievements.length)) * 100
  );

  const resolvePrizeItemStatus = (
    itemName: string,
    itemId?: number,
    mountId?: number,
    outfitFallback?: ResolvedPrizeItemStatus | null
  ): ResolvedPrizeItemStatus => {
    const keyItem = normalizeTriadItemKey(itemName);
    const idMatch = itemId && itemId > 0 ? inventoryStats.bagItemsById.get(itemId) : undefined;
    const nameMatch = keyItem ? inventoryStats.bagItemsByName.get(keyItem) : undefined;

    const combinedSlots: InventorySlot[] = [];
    const seenSlotIds = new Set<string>();
    for (const s of [...(idMatch?.slots || []), ...(nameMatch?.slots || [])]) {
      if (!seenSlotIds.has(s.id)) {
        seenSlotIds.add(s.id);
        combinedSlots.push(s);
      }
    }

    const dresserSlot = combinedSlots.find((s) => s.location === 'glamour_dresser') || null;
    if (dresserSlot) {
      return {
        owned: true,
        kind: 'glamour_dresser',
        badgeText: 'In Glamour Dresser',
        locationLabel: 'Glamour Dresser',
        primarySlot: dresserSlot,
      };
    }

    const armoireSlot = combinedSlots.find((s) => s.location === 'armoire') || null;
    if (armoireSlot) {
      return {
        owned: true,
        kind: 'armoire',
        badgeText: 'In Armoire',
        locationLabel: 'Armoire',
        primarySlot: armoireSlot,
      };
    }

    if (combinedSlots.length > 0) {
      const firstSlot = combinedSlots[0];
      const locLabel = formatSlotLocationLabel(firstSlot);
      return {
        owned: true,
        kind: 'inventory',
        badgeText: 'Owned',
        locationLabel: locLabel,
        primarySlot: firstSlot,
      };
    }

    const unlockedViaCompendium =
      Boolean(mountId && syncData.unlockedMountIdSet.has(mountId)) ||
      isCollectibleUnlockedInSet(syncData.collectibleUnlockSet, itemName, itemId);

    if (unlockedViaCompendium) {
      return {
        owned: true,
        kind: 'unlocked',
        badgeText: 'Owned',
        locationLabel: 'Synced Compendium',
        primarySlot: null,
      };
    }

    if (outfitFallback && outfitFallback.owned) {
      return outfitFallback;
    }

    return {
      owned: false,
      kind: 'missing',
      badgeText: 'Not Owned',
      locationLabel: null,
      primarySlot: null,
    };
  };

  const resolvedPrizes = useMemo(() => {
    const hasKnownMgp = syncData.mgpBalance !== null;
    const mgpBalance = syncData.mgpBalance ?? 0;

    return GOLD_SAUCER_PRIZE_CATALOG.map((prize) => {
      const outfitStatus =
        prize.outfitItemId || prize.outfitName
          ? resolvePrizeItemStatus(
              prize.outfitName || prize.name,
              prize.outfitItemId,
              undefined,
              null
            )
          : null;

      if (prize.pieces && prize.pieces.length > 0) {
        const pieceStatuses = prize.pieces.map((piece) => ({
          piece,
          status: resolvePrizeItemStatus(
            piece.itemName,
            piece.itemId,
            undefined,
            outfitStatus
          ),
        }));

        const ownedCount = pieceStatuses.filter((p) => p.status.owned).length;
        const totalCount = pieceStatuses.length;
        const isOwned = ownedCount === totalCount;
        const isPartiallyOwned = ownedCount > 0 && ownedCount < totalCount;

        const hasPieceMgpPrices = pieceStatuses.some((p) => p.piece.mgpCost !== null);
        const remainingMgpCost =
          hasPieceMgpPrices && !isOwned
            ? pieceStatuses.reduce(
                (sum, p) => sum + (!p.status.owned && p.piece.mgpCost !== null ? p.piece.mgpCost : 0),
                0
              )
            : prize.mgpCost;

        const effectiveMgpCost = isPartiallyOwned && prize.mgpCost !== null ? remainingMgpCost : prize.mgpCost;
        const isAffordable =
          effectiveMgpCost !== null && hasKnownMgp && mgpBalance >= effectiveMgpCost;
        const mgpDeficit =
          effectiveMgpCost !== null && hasKnownMgp
            ? Math.max(0, effectiveMgpCost - mgpBalance)
            : effectiveMgpCost;

        const firstOwnedSlot =
          pieceStatuses.find((p) => p.status.primarySlot)?.status.primarySlot ||
          outfitStatus?.primarySlot ||
          null;

        const hasDresserPiece = pieceStatuses.some((p) => p.status.kind === 'glamour_dresser');
        const hasArmoirePiece = pieceStatuses.some((p) => p.status.kind === 'armoire');

        return {
          prize,
          isOwned,
          isPartiallyOwned,
          ownedCount,
          totalCount,
          pieceStatuses,
          singleStatus: null as ResolvedPrizeItemStatus | null,
          hasDresserMatch: hasDresserPiece,
          hasArmoireMatch: hasArmoirePiece,
          bagSlot: firstOwnedSlot,
          hasKnownMgp,
          effectiveMgpCost,
          isAffordable,
          mgpDeficit,
        };
      }

      const primaryStatus = resolvePrizeItemStatus(
        prize.itemName,
        prize.itemId,
        prize.mountId,
        outfitStatus
      );
      const fallbackNameStatus =
        !primaryStatus.owned && normalizeTriadItemKey(prize.name) !== normalizeTriadItemKey(prize.itemName)
          ? resolvePrizeItemStatus(prize.name, undefined, prize.mountId, outfitStatus)
          : primaryStatus;

      const singleStatus = fallbackNameStatus.owned ? fallbackNameStatus : primaryStatus;
      const isOwned = singleStatus.owned;
      const effectiveMgpCost = prize.mgpCost;
      const isAffordable =
        effectiveMgpCost !== null && hasKnownMgp && mgpBalance >= effectiveMgpCost;
      const mgpDeficit =
        effectiveMgpCost !== null && hasKnownMgp
          ? Math.max(0, effectiveMgpCost - mgpBalance)
          : effectiveMgpCost;

      return {
        prize,
        isOwned,
        isPartiallyOwned: false,
        ownedCount: isOwned ? 1 : 0,
        totalCount: 1,
        pieceStatuses: [] as Array<{ piece: GoldSaucerPrizePiece; status: ResolvedPrizeItemStatus }>,
        singleStatus,
        hasDresserMatch: singleStatus.kind === 'glamour_dresser',
        hasArmoireMatch: singleStatus.kind === 'armoire',
        bagSlot: singleStatus.primarySlot,
        hasKnownMgp,
        effectiveMgpCost,
        isAffordable,
        mgpDeficit,
      };
    });
  }, [inventoryStats, syncData]);

  const filteredPrizes = useMemo(() => {
    return resolvedPrizes.filter(({ prize, isOwned, isAffordable }) => {
      if (prizeCategoryFilter !== 'All' && prize.category !== prizeCategoryFilter) return false;
      if (onlyAffordablePrizes && (isOwned || !isAffordable)) return false;
      if (!normalizedQuery) return true;
      return (
        prize.name.toLowerCase().includes(normalizedQuery) ||
        prize.itemName.toLowerCase().includes(normalizedQuery) ||
        prize.category.toLowerCase().includes(normalizedQuery) ||
        prize.vendor.toLowerCase().includes(normalizedQuery) ||
        (prize.costNote?.toLowerCase().includes(normalizedQuery) ?? false) ||
        (prize.unlockNote?.toLowerCase().includes(normalizedQuery) ?? false) ||
        Boolean(
          prize.pieces?.some(
            (p) =>
              p.itemName.toLowerCase().includes(normalizedQuery) ||
              p.slot.toLowerCase().includes(normalizedQuery)
          )
        )
      );
    });
  }, [resolvedPrizes, prizeCategoryFilter, onlyAffordablePrizes, normalizedQuery]);

  const inspectedPrizeEntry = useMemo(
    () =>
      inspectedPrizeId
        ? resolvedPrizes.find((r) => r.prize.id === inspectedPrizeId) || null
        : null,
    [inspectedPrizeId, resolvedPrizes]
  );

  const openPrizeItemInspector = (
    itemName: string,
    itemId: number | undefined,
    icon: string | undefined,
    category: GoldSaucerPrizeCategory,
    slot: InventorySlot | null,
    vendorNote: string
  ) => {
    if (slot) {
      onSelectItem(slot.item, slot);
      return;
    }
    const isGlamour =
      category === 'Glamour' || category === 'Fashion Accessory';
    const syntheticItem: FFXIVItem = {
      id: itemId || 0,
      name: itemName,
      icon: icon || '',
      category: isGlamour
        ? 'Gear & Glamour'
        : category === 'Orchestrion'
        ? 'Music & Orchestrion'
        : category === 'Furnishing'
        ? 'Housing & Furnishing'
        : 'Miscellany & Salvage',
      uiCategory: category,
      itemLevel: 1,
      equipLevel: 1,
      rarity: 'rare',
      description: vendorNote,
      stackSize: 1,
      canBeHQ: false,
      utility: {
        marketBoard: {
          isTradable: false,
        },
        verdict: isGlamour ? 'glamour_priority' : 'collectible',
        verdictLabel: 'Gold Saucer Prize',
        verdictReason: vendorNote,
        sourceOrigin: 'The Manderville Gold Saucer',
        sourceBadge: 'Gold Saucer',
        actionLabel: 'Inspect Gold Saucer Prize',
        actionDetail: vendorNote,
        isUntradable: true,
        isGlamourEligible: isGlamour,
        expansion: 'A Realm Reborn',
      },
    };
    onSelectItem(syntheticItem, null);
  };

  // 6. Chocobo Racing Milestones & Live Supplies
  const resolvedChocoboMilestones = useMemo(() => {
    return CHOCOBO_RACING_MILESTONES.map((ms) => {
      const syncedByAch = syncData.hasAchievementMatch(ms.achievementPatterns);
      const syncedByTitle = syncData.hasTitleMatch(ms.titlePatterns);
      const syncedByItem = Boolean(
        ms.itemPatterns?.some((pat) => {
          const k = normalizeTriadItemKey(pat);
          return (
            inventoryStats.bagItemsByName.has(k) ||
            isCollectibleUnlockedInSet(syncData.collectibleUnlockSet, pat)
          );
        })
      );
      return {
        ...ms,
        synced: syncedByAch || syncedByTitle || syncedByItem,
      };
    });
  }, [syncData, inventoryStats.bagItemsByName]);

  const syncedChocoboCount = resolvedChocoboMilestones.filter((m) => m.synced).length;
  const chocoboPercent = Math.round(
    (syncedChocoboCount / Math.max(1, resolvedChocoboMilestones.length)) * 100
  );

  const resolvedChocoboSupplies = useMemo(() => {
    return CHOCOBO_RACING_SUPPLIES.map((sup) => {
      let totalQty = 0;
      const matchedSlots: InventorySlot[] = [];
      for (const slot of inventory) {
        if (!slot || !slot.item || slot.quantity <= 0) continue;
        const lower = slot.item.name.trim().toLowerCase();
        const matches =
          (sup.itemId && slot.itemId === sup.itemId) ||
          sup.matchNames.some((m) => lower === m || lower.includes(m));
        if (matches) {
          totalQty += slot.quantity;
          matchedSlots.push(slot);
        }
      }
      return {
        sup,
        totalQty,
        matchedSlots,
      };
    });
  }, [inventory]);

  const totalRacingSupplyItems = resolvedChocoboSupplies.reduce((s, e) => s + e.totalQty, 0);

  // Auto-expand matching sections when user types in search bar
  useEffect(() => {
    if (!normalizedQuery) return;
    setExpandedSections({
      codex: filteredCards.length > 0 || 'triple triad cardian magicked card'.includes(normalizedQuery),
      mgp_prizes:
        filteredPrizes.length > 0 ||
        'mgp fashion report cactpot sabotender fenrir blackjack'.includes(normalizedQuery),
      chocobo:
        'chocobo racing pedigree breeding jockey trainer gysahl permit feed r-300'.includes(
          normalizedQuery
        ),
    });
  }, [normalizedQuery, filteredCards.length, filteredPrizes.length]);

  const anyExpanded = Object.values(expandedSections).some(Boolean);
  const toggleAllSections = () => {
    const next = !anyExpanded;
    setExpandedSections({
      codex: next,
      mgp_prizes: next,
      chocobo: next,
    });
  };

  const toggleSection = (key: SectionKey) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div id="gold-saucer-view" className="space-y-5">
      {/* Top Hero Header */}
      <section className="rounded-2xl border border-fuchsia-500/40 bg-[#0d1018] bg-gradient-to-r from-fuchsia-950/35 via-[#13101d] to-[#0d1018] px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 shadow-[0_4px_24px_rgba(0,0,0,0.5)] shadow-fuchsia-500/10">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="p-2.5 rounded-xl bg-fuchsia-950/55 border border-fuchsia-500/40 text-fuchsia-400 shrink-0 shadow-[0_0_12px_rgba(217,70,239,0.18)]">
            <Dices className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-fuchsia-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>Manderville Gold Saucer</span>
              <span aria-hidden="true">·</span>
              <span>Triple Triad · MGP Prizes · Chocobo Racing</span>
            </div>
            <h1 className="font-display text-xl font-bold tracking-[0.02em] text-white truncate">
              Triple Triad &amp; Gold Saucer
            </h1>
            <p className="text-xs text-slate-400 truncate mt-0.5">
              Synced Triple Triad codex, live bag card detection, MGP prize affordability, and Chocobo Racing progression
            </p>
          </div>
        </div>

        {/* Summary KPIs (Strictly Synced & Inventory Driven) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
          <div className="rounded-xl border border-slate-800/90 bg-[#070A12] px-3 py-2">
            <div className="text-[10.5px] text-slate-400">Cards Collected</div>
            <div className="text-sm font-bold font-mono tabular-nums text-fuchsia-400 mt-0.5">
              {cardTotals.ownedCount} / {cardTotals.denominator}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800/90 bg-[#070A12] px-3 py-2">
            <div className="text-[10.5px] text-slate-400">Mount: Cardian (312)</div>
            <div
              className={`text-sm font-bold font-mono tabular-nums mt-0.5 ${
                cardTotals.cardianMountUnlocked ? 'text-emerald-400' : 'text-fuchsia-300'
              }`}
            >
              {cardTotals.cardianMountUnlocked
                ? 'Unlocked'
                : `${Math.min(cardTotals.ownedCount, CARDIAN_MOUNT_THRESHOLD)} / ${CARDIAN_MOUNT_THRESHOLD}`}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800/90 bg-[#070A12] px-3 py-2">
            <div className="text-[10.5px] text-slate-400">Synced MGP Balance</div>
            <div className="text-sm font-bold font-mono tabular-nums text-amber-300 mt-0.5">
              {syncData.mgpBalance !== null
                ? `${syncData.mgpBalance.toLocaleString()} MGP`
                : 'Not Synced'}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800/90 bg-[#070A12] px-3 py-2">
            <div className="text-[10.5px] text-slate-400">Unregistered in Bags</div>
            <div
              className={`text-sm font-bold font-mono tabular-nums mt-0.5 ${
                cardTotals.unregisteredBagCount > 0 ? 'text-fuchsia-300' : 'text-slate-400'
              }`}
            >
              {cardTotals.unregisteredBagCount}
            </div>
          </div>
        </div>
      </section>

      {/* Search & Expand/Collapse Bar */}
      <div className="rounded-xl border border-slate-800/90 bg-[#0B101B] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search cards, NPC opponents, rulesets, MGP prizes, or Chocobo Racing..."
            aria-label="Search Triple Triad and Gold Saucer catalog"
            className="w-full pl-9 pr-8 py-2 rounded-xl text-xs bg-[#070A12] border border-slate-800 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-fuchsia-400/70 focus:ring-1 focus:ring-fuchsia-400/25"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={toggleAllSections}
          className="px-3.5 py-2 rounded-xl border border-fuchsia-500/40 bg-fuchsia-950/35 hover:bg-fuchsia-950/55 text-fuchsia-300 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {anyExpanded ? 'Collapse All Sections' : 'Expand All Sections'}
        </button>
      </div>

      {/* =================================================================== */}
      {/* ACCORDION 1: TRIPLE TRIAD CARD CODEX                                */}
      {/* =================================================================== */}
      <section className="rounded-2xl border border-fuchsia-500/35 bg-[#0B101B] overflow-hidden shadow-fuchsia-500/10">
        <button
          type="button"
          aria-expanded={expandedSections.codex}
          onClick={() => toggleSection('codex')}
          className="w-full px-5 py-4 flex flex-col gap-3 text-left hover:bg-[#0E1422] transition-colors cursor-pointer"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-fuchsia-950/55 border border-fuchsia-500/40 flex items-center justify-center text-fuchsia-400 shrink-0">
                <Dices className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-white">
                    Triple Triad Card Codex
                  </h2>
                  <span className="font-mono tabular-nums text-xs font-semibold text-fuchsia-400">
                    {cardTotals.ownedCount} / {cardTotals.denominator} Cards Collected ({cardTotals.percent}%)
                  </span>
                </div>
                <div className="text-xs text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span
                    className={
                      cardTotals.cardianMountUnlocked
                        ? 'text-emerald-400 font-semibold'
                        : 'text-fuchsia-300'
                    }
                  >
                    Mount: Cardian (312 Unique Cards) —{' '}
                    {cardTotals.cardianMountUnlocked
                      ? 'Synced / Unlocked'
                      : `${Math.max(0, CARDIAN_MOUNT_THRESHOLD - cardTotals.ownedCount)} remaining`}
                  </span>
                  {cardTotals.unregisteredBagCount > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-300 font-semibold">
                        {cardTotals.unregisteredBagCount} unregistered in bags
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-semibold text-fuchsia-300 whitespace-nowrap">
                {expandedSections.codex ? 'Hide Codex' : 'Open Codex'}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-fuchsia-400 transition-transform duration-200 ${
                  expandedSections.codex ? 'rotate-180' : ''
                }`}
              />
            </div>
          </div>

          {/* Wide Fuchsia Completion Progress Bar */}
          <div className="w-full h-2 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-fuchsia-600 via-fuchsia-500 to-fuchsia-400 transition-all duration-300"
              style={{ width: `${cardTotals.percent}%` }}
            />
          </div>
        </button>

        {expandedSections.codex && (
          <div className="border-t border-slate-800/80 p-5 space-y-4 bg-[#080C15]">
            {/* Filter, View Mode & Sort Controls */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                {/* Ownership Filters */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'missing', label: 'Missing Only' },
                      { id: 'owned', label: 'Owned Only' },
                      {
                        id: 'unregistered_bags',
                        label: `Unregistered in Bags (${cardTotals.unregisteredBagCount})`,
                      },
                    ] as const
                  ).map((opt) => {
                    const active = ownershipFilter === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setOwnershipFilter(opt.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-fuchsia-950/60 border-fuchsia-400/70 text-fuchsia-200 shadow-fuchsia-500/10'
                            : 'bg-[#0B101B] border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {/* View Mode Toggle + ThemedSelect Sort */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div
                    role="group"
                    aria-label="Card layout density"
                    className="inline-flex items-center p-0.5 rounded-lg border border-slate-800 bg-[#070A12]"
                  >
                    <button
                      type="button"
                      onClick={() => setCardViewMode('compact')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        cardViewMode === 'compact'
                          ? 'bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-400/50'
                          : 'text-slate-400 hover:text-slate-200 border border-transparent'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span>Compact Grid</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCardViewMode('detailed')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        cardViewMode === 'detailed'
                          ? 'bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-400/50'
                          : 'text-slate-400 hover:text-slate-200 border border-transparent'
                      }`}
                    >
                      <Rows3 className="w-3.5 h-3.5" />
                      <span>Detailed Cards</span>
                    </button>
                  </div>

                  <ThemedSelect
                    id="triple-triad-sort"
                    ariaLabel="Sort Triple Triad cards"
                    value={cardSortMode}
                    onChange={(v) => setCardSortMode(v as CardSortMode)}
                    options={CARD_SORT_OPTIONS}
                    accentColor="rose"
                    className="w-52"
                  />
                </div>
              </div>

              {/* Rarity & Source Filters */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[0, 1, 2, 3, 4, 5].map((starVal) => {
                    const active = rarityFilter === starVal;
                    return (
                      <button
                        key={starVal}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setRarityFilter(starVal)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                            : 'bg-[#0B101B] border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {starVal === 0 ? 'All ★' : `${starVal}★`}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {SOURCE_FILTER_OPTIONS.map((src) => {
                    const active = sourceFilter === src;
                    return (
                      <button
                        key={src}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSourceFilter(src)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-fuchsia-950/55 border-fuchsia-400/60 text-fuchsia-200'
                            : 'bg-[#0B101B] border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {src}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Cards Grid */}
            {filteredCards.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-[#0B101B] p-8 text-center text-xs text-slate-400">
                No Triple Triad cards match your current filters.
              </div>
            ) : cardViewMode === 'compact' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
                {filteredCards.map(({ card, isOwned, isUnregisteredInBags, bagQty }) => (
                  <button
                    key={`${card.cardNumber}-${card.id}`}
                    type="button"
                    onClick={() => setInspectedCard(card)}
                    className={`group rounded-xl border p-2.5 text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                      isOwned
                        ? 'bg-[#0B1117] border-emerald-500/40 hover:border-emerald-400/75'
                        : isUnregisteredInBags
                        ? 'bg-[#170c1c] border-fuchsia-400/65 hover:border-fuchsia-300 shadow-fuchsia-500/10'
                        : 'bg-[#070A12] border-slate-800/90 hover:border-fuchsia-500/50 hover:bg-[#0D101B]'
                    }`}
                  >
                    <CardArtThumb card={card} sizeClass="w-10 h-10" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1 text-[10.5px]">
                        <span className="font-mono tabular-nums text-slate-400">
                          {formatCardNumber(card.cardNumber)}
                        </span>
                        <span className="text-amber-300 tracking-tighter">
                          {renderStars(card.stars)}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-white group-hover:text-fuchsia-200 truncate mt-0.5">
                        {card.name}
                      </div>
                      <div className="text-[10.5px] mt-0.5 flex items-center gap-1 truncate">
                        {isOwned ? (
                          <span className="text-emerald-400 font-semibold inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            <span>Owned</span>
                          </span>
                        ) : isUnregisteredInBags ? (
                          <span className="text-fuchsia-300 font-semibold inline-flex items-center gap-1">
                            <PackageCheck className="w-3 h-3 shrink-0" />
                            <span>In Bag ×{bagQty}</span>
                          </span>
                        ) : (
                          <span className="text-slate-500">Missing</span>
                        )}
                      </div>
                    </div>
                    <MiniTriadDiamond stats={card.stats} size="sm" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {filteredCards.map(({ card, isOwned, isUnregisteredInBags, bagQty }) => {
                  const primarySourceSummary =
                    card.npcs.length > 0
                      ? `NPC: ${card.npcs[0].npcName} (${card.npcs[0].zone})`
                      : card.duties.length > 0
                      ? `Drop: ${card.duties[0]}`
                      : card.packs.length > 0
                      ? `${card.packs[0].packName} (${card.packs[0].mgpCost.toLocaleString()} MGP)`
                      : card.mgpCost
                      ? `${card.mgpCost.toLocaleString()} MGP`
                      : card.achievementsOrQuests[0] || 'Triple Triad Source';

                  return (
                    <button
                      key={`${card.cardNumber}-${card.id}`}
                      type="button"
                      onClick={() => setInspectedCard(card)}
                      className={`group rounded-xl border p-3.5 text-left transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                        isOwned
                          ? 'bg-[#0B1117] border-emerald-500/40 hover:border-emerald-400/75'
                          : isUnregisteredInBags
                          ? 'bg-[#170c1c] border-fuchsia-400/65 hover:border-fuchsia-300'
                          : 'bg-[#070A12] border-slate-800/90 hover:border-fuchsia-500/50'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <CardArtThumb card={card} sizeClass="w-12 h-12" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-1.5 text-[11px]">
                            <span className="font-mono tabular-nums text-fuchsia-300 font-semibold">
                              {formatCardNumber(card.cardNumber)}
                            </span>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="text-amber-300">{renderStars(card.stars)}</span>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className={CARD_TYPE_ACCENT[card.cardType] || 'text-slate-400'}>
                              {card.cardType}
                            </span>
                          </div>
                          <div className="text-sm font-bold text-white group-hover:text-fuchsia-200 truncate mt-0.5">
                            {card.name}
                          </div>
                          <div className="text-xs text-slate-400 truncate mt-1">
                            {primarySourceSummary}
                          </div>
                          <div className="text-[11px] mt-1.5 flex items-center gap-1.5">
                            {isOwned ? (
                              <span className="text-emerald-400 font-semibold inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Registered in Card List</span>
                              </span>
                            ) : isUnregisteredInBags ? (
                              <span className="text-fuchsia-300 font-semibold inline-flex items-center gap-1">
                                <PackageCheck className="w-3.5 h-3.5" />
                                <span>Unregistered in Bags (×{bagQty})</span>
                              </span>
                            ) : (
                              <span className="text-slate-500 inline-flex items-center gap-1">
                                <Circle className="w-3 h-3" />
                                <span>Missing</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <MiniTriadDiamond stats={card.stats} size="sm" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* =================================================================== */}
      {/* ACCORDION 2: MGP & GOLD SAUCER MILESTONES & PRIZE CATALOG           */}
      {/* =================================================================== */}
      <section className="rounded-2xl border border-fuchsia-500/35 bg-[#0B101B] overflow-hidden shadow-fuchsia-500/10">
        <button
          type="button"
          aria-expanded={expandedSections.mgp_prizes}
          onClick={() => toggleSection('mgp_prizes')}
          className="w-full px-5 py-4 flex flex-col gap-3 text-left hover:bg-[#0E1422] transition-colors cursor-pointer"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-fuchsia-950/55 border border-fuchsia-500/40 flex items-center justify-center text-fuchsia-400 shrink-0">
                <Coins className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-white">
                    MGP &amp; Gold Saucer Milestones &amp; Prize Catalog
                  </h2>
                  <span className="font-mono tabular-nums text-xs font-semibold text-amber-300">
                    {syncData.mgpBalance !== null
                      ? `${syncData.mgpBalance.toLocaleString()} MGP`
                      : 'MGP Not Synced'}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="font-mono tabular-nums text-xs font-semibold text-fuchsia-400">
                    {syncedSaucerAchCount} / {resolvedAchievements.length} Achievements Synced
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5 truncate">
                  Weekly Gold Saucer reset guide, synced attraction achievements, and live MGP prize affordability
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-semibold text-fuchsia-300 whitespace-nowrap">
                {expandedSections.mgp_prizes ? 'Hide MGP & Prizes' : 'Open MGP & Prizes'}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-fuchsia-400 transition-transform duration-200 ${
                  expandedSections.mgp_prizes ? 'rotate-180' : ''
                }`}
              />
            </div>
          </div>

          <div className="w-full h-2 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-fuchsia-600 via-fuchsia-500 to-fuchsia-400 transition-all duration-300"
              style={{ width: `${saucerAchPercent}%` }}
            />
          </div>
        </button>

        {expandedSections.mgp_prizes && (
          <div className="border-t border-slate-800/80 p-5 space-y-6 bg-[#080C15]">
            {/* Weekly Gold Saucer Reset Reference Card */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Calendar className="w-4 h-4 text-fuchsia-400" />
                <h3>Weekly Gold Saucer Reset Reference</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                {GOLD_SAUCER_WEEKLY_ACTIVITIES.map((act) => (
                  <div
                    key={act.id}
                    className="rounded-xl border border-slate-800/90 bg-[#0B101B] p-3.5 space-y-1.5"
                  >
                    <div className="text-xs font-bold text-white">{act.title}</div>
                    <div className="text-[11px] font-medium text-fuchsia-400">
                      {act.resetSchedule}
                    </div>
                    <div className="text-xs font-mono tabular-nums font-semibold text-amber-300">
                      {act.rewardSummary}
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{act.details}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Synced Gold Saucer Achievements */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-fuchsia-400" />
                  <span>Synced Gold Saucer Achievements</span>
                </h3>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {syncedSaucerAchCount} / {resolvedAchievements.length} Unlocked
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {resolvedAchievements.map((ach) => (
                  <div
                    key={ach.id}
                    className={`rounded-xl border p-3.5 flex items-start gap-3 ${
                      ach.synced
                        ? 'bg-[#0B1117] border-emerald-500/40'
                        : 'bg-[#070A12] border-slate-800/90'
                    }`}
                  >
                    {ach.synced ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-medium text-fuchsia-400 flex items-center gap-1.5">
                        <span>{ach.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className={ach.synced ? 'text-emerald-400' : 'text-slate-500'}>
                          {ach.synced ? 'Synced' : 'Not Synced'}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-white mt-0.5">{ach.name}</div>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {ach.requirement}
                      </p>
                      {(ach.rewardTitle || ach.rewardItem) && (
                        <div className="text-xs text-amber-300 font-semibold mt-1.5">
                          Reward: {ach.rewardTitle ? `Title "${ach.rewardTitle}"` : ach.rewardItem}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Gold Saucer MGP Prize Catalog */}
            <div className="space-y-3">
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Crown className="w-4 h-4 text-fuchsia-400" />
                    <span>Gold Saucer MGP Prize Catalog</span>
                    <span className="font-mono tabular-nums text-xs font-semibold text-fuchsia-300">
                      ({filteredPrizes.length} / {GOLD_SAUCER_PRIZE_CATALOG.length})
                    </span>
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Click any prize for vendor details, set breakdown &amp; Glamour Dresser status
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {PRIZE_CATEGORIES.map((cat) => {
                    const active = prizeCategoryFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setPrizeCategoryFilter(cat)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-fuchsia-950/60 border-fuchsia-400/70 text-fuchsia-200'
                            : 'bg-[#0B101B] border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    aria-pressed={onlyAffordablePrizes}
                    onClick={() => setOnlyAffordablePrizes((v) => !v)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      onlyAffordablePrizes
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                        : 'bg-[#0B101B] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Affordable Now
                  </button>
                </div>
              </div>

              {filteredPrizes.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-[#0B101B] p-6 text-center text-xs text-slate-400">
                  No Gold Saucer prizes match the active filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {filteredPrizes.map(
                    ({
                      prize,
                      isOwned,
                      isPartiallyOwned,
                      ownedCount,
                      totalCount,
                      singleStatus,
                      hasDresserMatch,
                      hasArmoireMatch,
                      hasKnownMgp,
                      effectiveMgpCost,
                      isAffordable,
                      mgpDeficit,
                    }) => {
                      const hasPieces = Boolean(prize.pieces && prize.pieces.length > 0);
                      const statusText = isOwned
                        ? hasDresserMatch
                          ? 'In Glamour Dresser'
                          : hasArmoireMatch
                          ? 'In Armoire'
                          : 'Owned'
                        : isPartiallyOwned
                        ? `${ownedCount}/${totalCount} Pieces Owned`
                        : effectiveMgpCost === null
                        ? prize.shopTab || 'Non-MGP Source'
                        : !hasKnownMgp
                        ? 'Sync MGP to Check'
                        : isAffordable
                        ? 'Affordable Now'
                        : `Need ${(mgpDeficit || 0).toLocaleString()} More MGP`;

                      const statusColor = isOwned
                        ? 'text-emerald-400'
                        : isPartiallyOwned
                        ? 'text-cyan-300'
                        : effectiveMgpCost === null
                        ? 'text-slate-300'
                        : !hasKnownMgp
                        ? 'text-slate-400'
                        : isAffordable
                        ? 'text-fuchsia-300'
                        : 'text-amber-300';

                      return (
                        <button
                          key={prize.id}
                          type="button"
                          onClick={() => setInspectedPrizeId(prize.id)}
                          className={`group rounded-xl border p-3.5 text-left transition-all cursor-pointer flex items-start justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400/70 ${
                            isOwned
                              ? 'bg-[#0B1117] border-emerald-500/40 hover:border-emerald-400/80 hover:bg-[#0E181E]'
                              : isPartiallyOwned
                              ? 'bg-[#0A111A] border-cyan-500/45 hover:border-cyan-400/80 hover:bg-[#0D1724]'
                              : isAffordable
                              ? 'bg-[#140c1b] border-fuchsia-500/45 hover:border-fuchsia-400/85 hover:bg-[#190f22]'
                              : 'bg-[#070A12] border-slate-800/90 hover:border-fuchsia-500/55 hover:bg-[#0C111E]'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <FFXIVItemIcon
                              icon={prize.icon || ''}
                              name={prize.itemName}
                              itemId={prize.itemId}
                              category={
                                prize.category === 'Glamour' || prize.category === 'Fashion Accessory'
                                  ? 'Gear & Glamour'
                                  : prize.category === 'Orchestrion'
                                  ? 'Music & Orchestrion'
                                  : 'Miscellany & Salvage'
                              }
                              sizeClassName="w-10 h-10 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-1.5">
                                <span className="text-fuchsia-400 font-medium">
                                  {prize.category}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className={`font-semibold ${statusColor}`}>
                                  {statusText}
                                </span>
                              </div>
                              <div className="text-sm font-bold text-white group-hover:text-fuchsia-200 truncate mt-0.5">
                                {prize.name}
                              </div>
                              <div className="text-xs text-slate-400 truncate mt-0.5">
                                {prize.vendor} · {prize.coords}
                              </div>
                              {(prize.costNote || prize.unlockNote) && (
                                <div className="text-[11px] text-slate-500 mt-1 leading-snug line-clamp-2">
                                  {prize.costNote || prize.unlockNote}
                                </div>
                              )}
                              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                                {hasPieces && (
                                  <span className="inline-flex items-center gap-1 text-fuchsia-300 font-medium">
                                    <Layers className="w-3 h-3" />
                                    <span>{totalCount}-Piece Set Breakdown</span>
                                  </span>
                                )}
                                {!hasPieces && singleStatus?.locationLabel && singleStatus.owned && (
                                  <span className="text-emerald-400/90 font-medium">
                                    {singleStatus.locationLabel}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="text-right font-mono tabular-nums shrink-0">
                            {effectiveMgpCost !== null ? (
                              <>
                                <div className="text-xs font-bold text-amber-300 whitespace-nowrap">
                                  {effectiveMgpCost.toLocaleString()}
                                </div>
                                <div className="text-[10px] text-slate-500">
                                  {isPartiallyOwned ? 'MGP left' : 'MGP'}
                                </div>
                              </>
                            ) : (
                              <div className="text-[11px] font-semibold text-slate-400">
                                {prize.shopTab === 'Enter Boutique'
                                  ? 'Gil'
                                  : prize.shopTab === 'Crafted / Tradeable'
                                  ? 'Crafted'
                                  : 'Special'}
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    }
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* =================================================================== */}
      {/* ACCORDION 3: CHOCOBO RACING PEDIGREE & RANK                         */}
      {/* =================================================================== */}
      <section className="rounded-2xl border border-fuchsia-500/35 bg-[#0B101B] overflow-hidden shadow-fuchsia-500/10">
        <button
          type="button"
          aria-expanded={expandedSections.chocobo}
          onClick={() => toggleSection('chocobo')}
          className="w-full px-5 py-4 flex flex-col gap-3 text-left hover:bg-[#0E1422] transition-colors cursor-pointer"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-fuchsia-950/55 border border-fuchsia-500/40 flex items-center justify-center text-fuchsia-400 shrink-0">
                <Feather className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-white">
                    Chocobo Racing Pedigree &amp; Rank
                  </h2>
                  <span className="font-mono tabular-nums text-xs font-semibold text-fuchsia-400">
                    {syncedChocoboCount} / {resolvedChocoboMilestones.length} Milestones Synced ({chocoboPercent}%)
                  </span>
                </div>
                <div className="text-xs text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span>Pedigree 1–9 · Maiden through R-300 Rating Classes</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-300">
                    {totalRacingSupplyItems.toLocaleString()} Racing Supplies in Storage
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-semibold text-fuchsia-300 whitespace-nowrap">
                {expandedSections.chocobo ? 'Hide Chocobo Racing' : 'Open Chocobo Racing'}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-fuchsia-400 transition-transform duration-200 ${
                  expandedSections.chocobo ? 'rotate-180' : ''
                }`}
              />
            </div>
          </div>

          <div className="w-full h-2 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-fuchsia-600 via-fuchsia-500 to-fuchsia-400 transition-all duration-300"
              style={{ width: `${chocoboPercent}%` }}
            />
          </div>
        </button>

        {expandedSections.chocobo && (
          <div className="border-t border-slate-800/80 p-5 space-y-6 bg-[#080C15]">
            {/* Synced Chocobo Racing Milestones */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-fuchsia-400" />
                <span>Synced Chocobo Racing Achievements, Titles &amp; Barding</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {resolvedChocoboMilestones.map((ms) => (
                  <div
                    key={ms.id}
                    className={`rounded-xl border p-3.5 flex items-start gap-3 ${
                      ms.synced
                        ? 'bg-[#0B1117] border-emerald-500/40'
                        : 'bg-[#070A12] border-slate-800/90'
                    }`}
                  >
                    {ms.synced ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-medium text-fuchsia-400 flex items-center gap-1.5">
                        <span>{ms.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className={ms.synced ? 'text-emerald-400' : 'text-slate-500'}>
                          {ms.synced ? 'Synced' : 'Not Synced'}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-white mt-0.5">{ms.name}</div>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {ms.requirement}
                      </p>
                      {(ms.rewardTitle || ms.rewardItem) && (
                        <div className="text-xs text-amber-300 font-semibold mt-1.5">
                          Reward: {ms.rewardTitle ? `Title "${ms.rewardTitle}"` : ms.rewardItem}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Pedigree 1-9 & Rating Class Reference Table */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-fuchsia-400" />
                  <span>Pedigree 1–9 &amp; Rating Class Reference (Maiden → R-300)</span>
                </h3>
                <span className="text-xs text-slate-400">
                  Retire at Rank 40+ to breed Fledglings &amp; Covering stock (max Rank 50)
                </span>
              </div>

              <div className="rounded-xl border border-slate-800/90 bg-[#0B101B] overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-[11px] font-semibold text-slate-400 bg-[#070A12]">
                      <th className="py-2.5 px-3.5 whitespace-nowrap">Class</th>
                      <th className="py-2.5 px-3.5 whitespace-nowrap">Rating</th>
                      <th className="py-2.5 px-3.5 whitespace-nowrap">Recommended Pedigree</th>
                      <th className="py-2.5 px-3.5">Track / Progression Notes</th>
                      <th className="py-2.5 px-3.5">Retirement &amp; Covering Strategy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {CHOCOBO_RATING_CLASSES.map((row) => (
                      <tr
                        key={row.ratingClass}
                        className="hover:bg-fuchsia-950/15 transition-colors"
                      >
                        <td className="py-2 px-3.5 font-mono tabular-nums font-bold text-fuchsia-300 whitespace-nowrap">
                          {row.ratingClass}
                        </td>
                        <td className="py-2 px-3.5 font-mono tabular-nums text-slate-200 whitespace-nowrap">
                          {row.ratingRange}
                        </td>
                        <td className="py-2 px-3.5 font-medium text-amber-300 whitespace-nowrap">
                          {row.recommendedPedigree}
                        </td>
                        <td className="py-2 px-3.5 text-slate-300">{row.mgpAndExpNote}</td>
                        <td className="py-2 px-3.5 text-slate-400">{row.breedingNote}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Live Racing Supplies in Storage */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <PackageCheck className="w-4 h-4 text-fuchsia-400" />
                <span>Live Racing Supplies in Storage (Bags &amp; Retainers)</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {resolvedChocoboSupplies.map(({ sup, totalQty, matchedSlots }) => {
                  const primarySlot = matchedSlots[0] || null;
                  return (
                    <div
                      key={sup.id}
                      className={`rounded-xl border p-3.5 flex items-start justify-between gap-3 ${
                        totalQty > 0
                          ? 'bg-[#120b19] border-fuchsia-500/45'
                          : 'bg-[#070A12] border-slate-800/90'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-medium text-fuchsia-400">
                          {sup.category}
                        </div>
                        <div className="text-xs font-bold text-white mt-0.5">{sup.name}</div>
                        <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                          {sup.purpose}
                        </p>
                        {primarySlot && (
                          <button
                            type="button"
                            onClick={() => onSelectItem(primarySlot.item, primarySlot)}
                            className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-fuchsia-300 hover:text-fuchsia-200 cursor-pointer"
                          >
                            <span>
                              {formatSlotLocationLabel(primarySlot)}
                              {matchedSlots.length > 1 ? ` +${matchedSlots.length - 1}` : ''}
                            </span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <div
                          className={`text-sm font-bold ${
                            totalQty > 0 ? 'text-fuchsia-300' : 'text-slate-500'
                          }`}
                        >
                          ×{totalQty.toLocaleString()}
                        </div>
                        <div className="text-[10px] text-slate-500">Owned</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* =================================================================== */}
      {/* VIEWPORT-CENTERED TRIPLE TRIAD CARD INSPECTOR MODAL                 */}
      {/* =================================================================== */}
      {inspectedCard &&
        typeof document !== 'undefined' &&
        (() => {
          const matchEntry = resolvedCards.find(
            (r) =>
              r.card.cardNumber === inspectedCard.cardNumber &&
              r.card.id === inspectedCard.id
          );
          const isOwned = matchEntry?.isOwned || false;
          const bagSlot = matchEntry?.bagSlot || null;
          const bagQty = matchEntry?.bagQty || 0;
          const mgpBal = syncData.mgpBalance;

          return createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="triad-inspector-title"
              onClick={() => setInspectedCard(null)}
              className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overscroll-contain"
            >
              <div className="relative w-full max-w-2xl pointer-events-none">
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -inset-10 sm:-inset-12 rounded-[44px] blur-3xl opacity-85 ${MODAL_GLOW_PRESETS.fuchsia.radialBgClass}`}
                />
                <div
                  onClick={(e) => e.stopPropagation()}
                  className={`pointer-events-auto relative z-10 w-full max-h-[88vh] flex flex-col overflow-hidden rounded-2xl border bg-[#0B101B] overscroll-contain ${MODAL_GLOW_PRESETS.fuchsia.cardBorderClass} ${MODAL_GLOW_PRESETS.fuchsia.cardShadowClass}`}
                >
                  {/* Modal Header */}
                  <div className={`px-5 py-4 border-b flex items-start justify-between gap-3 ${MODAL_GLOW_PRESETS.fuchsia.headerBgClass} ${MODAL_GLOW_PRESETS.fuchsia.headerBorderClass}`}>
                  <div className="flex items-center gap-3.5 min-w-0">
                    <CardArtThumb card={inspectedCard} sizeClass="w-16 h-16" />
                    <div className="min-w-0">
                      <div className="text-xs text-slate-400 flex flex-wrap items-center gap-x-2">
                        <span className="font-mono tabular-nums font-bold text-fuchsia-400">
                          {formatCardNumber(inspectedCard.cardNumber)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-300">
                          {renderStars(inspectedCard.stars)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            CARD_TYPE_ACCENT[inspectedCard.cardType] || 'text-slate-300'
                          }
                        >
                          Type: {inspectedCard.cardType}
                        </span>
                        {inspectedCard.patch && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              Patch {inspectedCard.patch}
                            </span>
                          </>
                        )}
                      </div>
                      <h3
                        id="triad-inspector-title"
                        className="text-lg font-bold text-white mt-0.5 truncate"
                      >
                        {inspectedCard.name}
                      </h3>
                      <div className="text-xs mt-1">
                        {isOwned ? (
                          <span className="text-emerald-400 font-semibold inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Registered in Triple Triad Card List</span>
                          </span>
                        ) : bagQty > 0 ? (
                          <span className="text-fuchsia-300 font-semibold inline-flex items-center gap-1">
                            <PackageCheck className="w-3.5 h-3.5" />
                            <span>
                              Unregistered Card Item in Storage (×{bagQty}
                              {bagSlot ? ` · ${formatSlotLocationLabel(bagSlot)}` : ''})
                            </span>
                          </span>
                        ) : (
                          <span className="text-slate-400">Not Yet Synced / Missing</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label="Close card inspector"
                    onClick={() => setInspectedCard(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Modal Body */}
                <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-5">
                  {/* Stat Diamond + Lore */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <MiniTriadDiamond stats={inspectedCard.stats} size="lg" />
                    <div className="space-y-2.5 flex-1 min-w-0">
                      {inspectedCard.description ? (
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {inspectedCard.description}
                        </p>
                      ) : (
                        <p className="text-xs text-slate-500 italic">
                          No card flavor lore recorded in catalog.
                        </p>
                      )}
                      {bagSlot && (
                        <button
                          type="button"
                          onClick={() => {
                            setInspectedCard(null);
                            onSelectItem(bagSlot.item, bagSlot);
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-fuchsia-300 hover:text-fuchsia-200 cursor-pointer"
                        >
                          <span>Open {inspectedCard.itemName} in Item Inspector</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* NPC Opponents Breakdown */}
                  {inspectedCard.npcs.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-fuchsia-400 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>NPC Duels &amp; Regional Rulesets</span>
                      </h4>
                      <div className="space-y-2">
                        {inspectedCard.npcs.map((npc, idx) => {
                          const npcKey = `${npc.npcName}-${idx}`;
                          const nearestAetheryte =
                            npc.nearestAetheryte ||
                            resolveNearestAetheryte(npc.zone, npc.coords);
                          const formattedCoords =
                            npc.coords && !/^see map$/i.test(npc.coords)
                              ? npc.coords.startsWith('(')
                                ? npc.coords
                                : `(${npc.coords})`
                              : '';
                          const copyPayload = `${npc.zone}${
                            formattedCoords ? ` ${formattedCoords}` : ''
                          } — ${npc.npcName}${
                            nearestAetheryte ? ` · Nearest: ${nearestAetheryte}` : ''
                          }`;
                          const isCopied = copiedNpcKey === npcKey;

                          return (
                            <div
                              key={npcKey}
                              className="rounded-xl border border-slate-800 bg-[#070A12] p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                            >
                              <div className="space-y-1 min-w-0 flex-1">
                                <div className="text-xs font-bold text-white">
                                  {npc.npcName}
                                </div>
                                <div className="text-[11px] text-slate-300 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                                  <span className="font-medium text-slate-200">
                                    {npc.zone}
                                  </span>
                                  {formattedCoords && (
                                    <>
                                      <span aria-hidden="true" className="text-slate-600">
                                        ·
                                      </span>
                                      <span className="font-mono tabular-nums font-semibold text-fuchsia-300">
                                        {formattedCoords}
                                      </span>
                                    </>
                                  )}
                                </div>
                                {nearestAetheryte && (
                                  <div className="text-[11px] text-cyan-300/90 flex items-start gap-1.5">
                                    <Compass className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                                    <span>
                                      <span className="text-slate-400">Nearest Aetheryte:</span>{' '}
                                      {nearestAetheryte}
                                    </span>
                                  </div>
                                )}
                                {npc.unlockQuest && (
                                  <div className="text-[11px] text-amber-300">
                                    Prerequisite Quest: {npc.unlockQuest}
                                  </div>
                                )}
                              </div>

                              <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0">
                                <div className="text-[11px] text-slate-300 font-medium sm:text-right">
                                  Rules: {npc.rules.join(' · ')}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleCopyNpcLocation(npcKey, copyPayload)}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                                    isCopied
                                      ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                                      : 'border-slate-700/80 bg-slate-900/90 hover:border-fuchsia-500/45 hover:bg-fuchsia-950/40 text-slate-200 hover:text-fuchsia-200'
                                  }`}
                                >
                                  {isCopied ? (
                                    <>
                                      <Check className="w-3 h-3 shrink-0" />
                                      <span>Copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3 h-3 shrink-0" />
                                      <span>Copy Location</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Duty / Raid / Field Op Drops */}
                  {inspectedCard.duties.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-fuchsia-400 flex items-center gap-1.5">
                        <Swords className="w-3.5 h-3.5" />
                        <span>Duty / Raid / Field Operation Drop</span>
                      </h4>
                      <div className="rounded-xl border border-slate-800 bg-[#070A12] p-3 space-y-1">
                        {inspectedCard.duties.map((duty) => (
                          <div key={duty} className="text-xs text-slate-200">
                            {duty}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* MGP / Card Pack Sources with Live MGP Balance Comparison */}
                  {(inspectedCard.mgpCost !== undefined || inspectedCard.packs.length > 0) && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-fuchsia-400 flex items-center gap-1.5">
                        <Gem className="w-3.5 h-3.5" />
                        <span>Gold Saucer MGP &amp; Card Packs</span>
                      </h4>
                      <div className="space-y-2">
                        {inspectedCard.mgpCost !== undefined && (
                          <div className="rounded-xl border border-slate-800 bg-[#070A12] p-3 flex items-center justify-between gap-2 text-xs">
                            <div>
                              <div className="font-bold text-white">
                                Triple Triad Trader Direct Purchase
                              </div>
                              <div className="text-[11px] text-slate-400">
                                The Gold Saucer · Card Square (X:4.1, Y:7.4)
                              </div>
                            </div>
                            <div className="text-right font-mono tabular-nums">
                              <div className="font-bold text-amber-300">
                                {inspectedCard.mgpCost.toLocaleString()} MGP
                              </div>
                              <div
                                className={`text-[11px] font-semibold ${
                                  mgpBal === null
                                    ? 'text-slate-500'
                                    : mgpBal >= inspectedCard.mgpCost
                                    ? 'text-emerald-400'
                                    : 'text-rose-300'
                                }`}
                              >
                                {mgpBal === null
                                  ? 'Sync MGP to Check'
                                  : mgpBal >= inspectedCard.mgpCost
                                  ? `Affordable (Have ${mgpBal.toLocaleString()} MGP)`
                                  : `Need ${(inspectedCard.mgpCost - mgpBal).toLocaleString()} More MGP`}
                              </div>
                            </div>
                          </div>
                        )}
                        {inspectedCard.packs.map((pack, idx) => (
                          <div
                            key={`${pack.packName}-${idx}`}
                            className="rounded-xl border border-slate-800 bg-[#070A12] p-3 flex items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <div className="font-bold text-white">{pack.packName}</div>
                              <div className="text-[11px] text-slate-400">
                                {pack.vendorLocation}
                              </div>
                            </div>
                            <div className="text-right font-mono tabular-nums">
                              <div className="font-bold text-amber-300">
                                {pack.mgpCost > 0
                                  ? `${pack.mgpCost.toLocaleString()} MGP / pack`
                                  : 'Tournament Reward'}
                              </div>
                              {pack.mgpCost > 0 && (
                                <div
                                  className={`text-[11px] font-semibold ${
                                    mgpBal === null
                                      ? 'text-slate-500'
                                      : mgpBal >= pack.mgpCost
                                      ? 'text-emerald-400'
                                      : 'text-rose-300'
                                  }`}
                                >
                                  {mgpBal === null
                                    ? 'Sync MGP to Check'
                                    : mgpBal >= pack.mgpCost
                                    ? 'Affordable Pack'
                                    : `Need ${(pack.mgpCost - mgpBal).toLocaleString()} More MGP`}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Achievements / Quests */}
                  {inspectedCard.achievementsOrQuests.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-fuchsia-400 flex items-center gap-1.5">
                        <Trophy className="w-3.5 h-3.5" />
                        <span>Achievements &amp; Quests</span>
                      </h4>
                      <div className="rounded-xl border border-slate-800 bg-[#070A12] p-3 space-y-1">
                        {inspectedCard.achievementsOrQuests.map((note) => (
                          <div key={note} className="text-xs text-slate-200">
                            {note}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                </div>
              </div>
            </div>,
            document.body
          );
        })()}

      {/* =================================================================== */}
      {/* VIEWPORT-CENTERED GOLD SAUCER PRIZE & SET INSPECTION MODAL          */}
      {/* =================================================================== */}
      {inspectedPrizeEntry &&
        typeof document !== 'undefined' &&
        (() => {
          const {
            prize,
            isOwned,
            isPartiallyOwned,
            ownedCount,
            totalCount,
            pieceStatuses,
            singleStatus,
            hasDresserMatch,
            hasArmoireMatch,
            hasKnownMgp,
            effectiveMgpCost,
            isAffordable,
            mgpDeficit,
          } = inspectedPrizeEntry;

          const mgpBal = syncData.mgpBalance;
          const hasPieces = pieceStatuses.length > 0;
          const itemCategoryProp =
            prize.category === 'Glamour' || prize.category === 'Fashion Accessory'
              ? 'Gear & Glamour'
              : prize.category === 'Orchestrion'
              ? 'Music & Orchestrion'
              : 'Miscellany & Salvage';

          const overallStatusBadge = isOwned
            ? hasDresserMatch
              ? 'In Glamour Dresser'
              : hasArmoireMatch
              ? 'In Armoire'
              : 'Owned'
            : isPartiallyOwned
            ? `Partial Set · ${ownedCount} / ${totalCount} Owned`
            : 'Not Owned';

          const overallBadgeClass = isOwned
            ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
            : isPartiallyOwned
            ? 'bg-cyan-500/15 border-cyan-500/45 text-cyan-200'
            : 'bg-slate-800/80 border-slate-700 text-slate-300';

          const vendorSummaryNote = `${prize.vendor} · ${prize.coords}${
            prize.shopTab ? ` (${prize.shopTab})` : ''
          }`;

          return createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="gold-saucer-prize-modal-title"
              onClick={() => setInspectedPrizeId(null)}
              className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overscroll-contain"
            >
              <div className="relative w-full max-w-2xl pointer-events-none">
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -inset-10 sm:-inset-12 rounded-[44px] blur-3xl opacity-85 ${MODAL_GLOW_PRESETS.fuchsia.radialBgClass}`}
                />
                <div
                  onClick={(e) => e.stopPropagation()}
                  className={`pointer-events-auto relative z-10 w-full max-h-[88vh] flex flex-col overflow-hidden rounded-2xl border bg-[#0B101B] overscroll-contain ${MODAL_GLOW_PRESETS.fuchsia.cardBorderClass} ${MODAL_GLOW_PRESETS.fuchsia.cardShadowClass}`}
                >
                  {/* Modal Header */}
                  <div className={`px-5 py-4 border-b flex items-start justify-between gap-3 shrink-0 ${MODAL_GLOW_PRESETS.fuchsia.headerBgClass} ${MODAL_GLOW_PRESETS.fuchsia.headerBorderClass}`}>
                  <div className="flex items-center gap-3.5 min-w-0">
                    <FFXIVItemIcon
                      icon={prize.icon || ''}
                      name={prize.itemName}
                      itemId={prize.itemId}
                      category={itemCategoryProp}
                      sizeClassName="w-14 h-14 shrink-0"
                      borderClassName="border-fuchsia-400/55"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-fuchsia-300">{prize.category}</span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${overallBadgeClass}`}
                        >
                          {isOwned ? (
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                          ) : (
                            <Circle className="w-3 h-3 shrink-0" />
                          )}
                          <span>{overallStatusBadge}</span>
                        </span>
                      </div>
                      <h3
                        id="gold-saucer-prize-modal-title"
                        className="text-lg font-bold text-white mt-0.5 truncate"
                      >
                        {prize.name}
                      </h3>
                      {prize.itemName !== prize.name && !hasPieces && (
                        <div className="text-xs text-slate-400 truncate">
                          Item: {prize.itemName}
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label="Close prize inspector"
                    onClick={() => setInspectedPrizeId(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Scrollable Body (overscroll-contain prevents background page scroll bleed) */}
                <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-5">
                  {/* Vendor Location & MGP Cost Summary */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-800 bg-[#070A12] p-3.5 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-fuchsia-400 flex items-center gap-1.5">
                        <Store className="w-3.5 h-3.5" />
                        <span>Vendor &amp; Location</span>
                      </div>
                      <div className="text-xs font-bold text-white">{prize.vendor}</div>
                      <div className="text-xs text-slate-300 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-fuchsia-400 shrink-0" />
                        <span>{prize.coords}</span>
                      </div>
                      {prize.shopTab && (
                        <div className="text-[11px] text-slate-400">
                          Shop Tab: <span className="text-slate-200 font-medium">{prize.shopTab}</span>
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-[#070A12] p-3.5 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-fuchsia-400 flex items-center gap-1.5">
                        <Coins className="w-3.5 h-3.5" />
                        <span>{isPartiallyOwned ? 'Remaining Set Cost' : 'Prize Cost & Affordability'}</span>
                      </div>
                      {prize.mgpCost !== null ? (
                        <>
                          <div className="text-base font-bold font-mono tabular-nums text-amber-300">
                            {(effectiveMgpCost ?? prize.mgpCost).toLocaleString()} MGP
                            {isPartiallyOwned && (
                              <span className="text-xs font-normal text-slate-400 ml-1.5">
                                (of {prize.mgpCost.toLocaleString()} MGP total)
                              </span>
                            )}
                          </div>
                          <div
                            className={`text-xs font-semibold ${
                              isOwned
                                ? 'text-emerald-400'
                                : !hasKnownMgp
                                ? 'text-slate-400'
                                : isAffordable
                                ? 'text-emerald-400'
                                : 'text-amber-300'
                            }`}
                          >
                            {isOwned
                              ? 'All items owned — 0 MGP needed'
                              : !hasKnownMgp || mgpBal === null
                              ? 'Sync MGP balance to check affordability'
                              : isAffordable
                              ? `Affordable Now (Have ${mgpBal.toLocaleString()} MGP)`
                              : `Need ${(mgpDeficit || 0).toLocaleString()} More MGP (Have ${mgpBal.toLocaleString()} MGP)`}
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="text-sm font-bold text-slate-200">
                            {prize.shopTab === 'Enter Boutique'
                              ? 'Gil (Kasumi Boutique)'
                              : prize.shopTab === 'Crafted / Tradeable'
                              ? 'Crafted / Market Board'
                              : 'Special / Event Source'}
                          </div>
                          <div className="text-xs text-slate-400">
                            {prize.costNote || 'Not purchased directly with MGP'}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {(prize.costNote || prize.unlockNote) && (
                    <div className="rounded-xl border border-slate-800/90 bg-[#070A12] px-3.5 py-2.5 text-xs text-slate-300 leading-relaxed space-y-1">
                      {prize.costNote && prize.mgpCost !== null && (
                        <div>{prize.costNote}</div>
                      )}
                      {prize.unlockNote && (
                        <div className="text-slate-400">{prize.unlockNote}</div>
                      )}
                    </div>
                  )}

                  {/* Multi-Piece Set Breakdown OR Single Item Storage Details */}
                  {hasPieces ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-fuchsia-400 flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5" />
                          <span>Set Piece Breakdown</span>
                        </h4>
                        <span className="text-xs font-mono tabular-nums font-semibold text-slate-300">
                          {ownedCount} / {totalCount} Pieces Owned
                        </span>
                      </div>

                      <div className="w-full h-1.5 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
                          style={{
                            width: `${Math.round((ownedCount / Math.max(1, totalCount)) * 100)}%`,
                          }}
                        />
                      </div>

                      <div className="space-y-2">
                        {pieceStatuses.map(({ piece, status }) => {
                          const pieceBadgeStyle =
                            status.kind === 'glamour_dresser' || status.kind === 'armoire'
                              ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                              : status.owned
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : 'bg-slate-900/90 border-slate-700/80 text-slate-400';

                          const pieceStatusText =
                            status.kind === 'glamour_dresser'
                              ? 'In Glamour Dresser'
                              : status.kind === 'armoire'
                              ? 'In Armoire'
                              : status.owned
                              ? status.locationLabel
                                ? `Owned · ${status.locationLabel}`
                                : 'Owned'
                              : 'Not Owned';

                          return (
                            <div
                              key={`${prize.id}-${piece.itemId}-${piece.itemName}`}
                              className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                                status.owned
                                  ? 'bg-[#0B1117] border-emerald-500/35'
                                  : 'bg-[#070A12] border-slate-800/90'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <FFXIVItemIcon
                                  icon={piece.icon}
                                  name={piece.itemName}
                                  itemId={piece.itemId}
                                  category={itemCategoryProp}
                                  sizeClassName="w-10 h-10 shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-xs font-bold text-white truncate">
                                      {piece.itemName}
                                    </span>
                                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-800/90 border border-slate-700 text-slate-300">
                                      {piece.slot}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2 mt-1">
                                    <span className="text-[11px] font-mono tabular-nums font-semibold text-amber-300">
                                      {piece.mgpCost !== null
                                        ? `${piece.mgpCost.toLocaleString()} MGP`
                                        : piece.costNote || 'Crafted / Special'}
                                    </span>
                                    <span aria-hidden="true" className="text-slate-600">
                                      ·
                                    </span>
                                    <span
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-semibold ${pieceBadgeStyle}`}
                                    >
                                      {status.owned ? (
                                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                                      ) : (
                                        <Circle className="w-3 h-3 shrink-0" />
                                      )}
                                      <span>{pieceStatusText}</span>
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  openPrizeItemInspector(
                                    piece.itemName,
                                    piece.itemId,
                                    piece.icon,
                                    prize.category,
                                    status.primarySlot,
                                    `${vendorSummaryNote} · ${piece.slot}${
                                      piece.mgpCost !== null
                                        ? ` (${piece.mgpCost.toLocaleString()} MGP)`
                                        : ''
                                    }`
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-fuchsia-500/35 bg-fuchsia-950/35 hover:bg-fuchsia-950/60 text-[11px] font-semibold text-fuchsia-200 transition-colors shrink-0 self-end sm:self-center cursor-pointer"
                              >
                                <span>Inspect Item</span>
                                <ExternalLink className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-slate-800 bg-[#070A12] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-fuchsia-400">
                          Storage &amp; Unlock Status
                        </div>
                        <div className="text-xs font-semibold text-white">
                          {singleStatus?.owned
                            ? singleStatus.kind === 'glamour_dresser'
                              ? 'Stored in Glamour Dresser'
                              : singleStatus.kind === 'armoire'
                              ? 'Stored in Armoire'
                              : singleStatus.locationLabel
                              ? `Owned (${singleStatus.locationLabel})`
                              : 'Owned / Unlocked'
                            : 'Not currently owned in inventory, Glamour Dresser, Armoire, or Compendium'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          openPrizeItemInspector(
                            prize.itemName,
                            prize.itemId,
                            prize.icon,
                            prize.category,
                            singleStatus?.primarySlot || null,
                            vendorSummaryNote
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-fuchsia-500/40 bg-fuchsia-950/40 hover:bg-fuchsia-950/65 text-xs font-semibold text-fuchsia-200 transition-colors shrink-0 cursor-pointer"
                      >
                        <span>Open in Item Inspector</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                </div>
              </div>
            </div>,
            document.body
          );
        })()}
    </div>
  );
};
