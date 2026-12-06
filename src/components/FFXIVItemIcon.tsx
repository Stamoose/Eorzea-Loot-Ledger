import React, { useState, useEffect, useRef } from 'react';
import {
  Shield,
  Hammer,
  Award,
  Coins,
  Package,
  FlaskConical,
  Gem,
  Swords,
  Sword,
  Crown,
  Shirt,
  Footprints,
  Hand,
  Layers,
  Crosshair,
  Wand2,
  PawPrint,
  Music,
  BookOpen,
  Compass,
} from 'lucide-react';
import { FFXIVItem, ItemCategory } from '../types/ffxiv';
import { FFXIV_DATABASE } from '../data/ffxivDatabase';
import { getApiUrl } from '../services/apiConfig';
import { isNonItemQuestUnlock } from '../utils/itemClassificationHelper';
import {
  normalizeLookupItemName,
  getCachedItemIconAndIdByName,
  evictCachedItemIconByName,
  resolveItemIconByIdDirect,
  resolveItemIconAndIdByName,
} from '../services/ffxivApiService';
import { getPrimaryFieldMaterialIconUrl } from '../utils/fieldActionIcons';

const FFXIV_DB_BY_ID = new Map<number, FFXIVItem>();
const FFXIV_DB_BY_NAME = new Map<string, FFXIVItem>();
for (const entry of FFXIV_DATABASE) {
  if (entry.id && !FFXIV_DB_BY_ID.has(entry.id)) {
    FFXIV_DB_BY_ID.set(entry.id, entry);
  }
  const lower = entry.name?.trim().toLowerCase();
  if (lower && !FFXIV_DB_BY_NAME.has(lower)) {
    FFXIV_DB_BY_NAME.set(lower, entry);
  }
}

// In-memory cache for dynamic icon resolutions
const dynamicIconCache = new Map<string, string>();
const inflightIconLookups = new Map<string, Promise<string | null>>();
const permanentlyFailedIconUrls = new Set<string>();

interface FFXIVItemIconProps {
  icon?: string;
  name: string;
  itemId?: number;
  category?: ItemCategory;
  collectibleCategory?: string;
  gearSlot?: string;
  deferSelfLookup?: boolean;
  isHQ?: boolean;
  className?: string;
  sizeClassName?: string;
  borderClassName?: string;
  roundedClassName?: string;
  showHQBadge?: boolean;
}

// Extract numeric FFXIV icon ID from XIVAPI v2, XIVAPI v1, GarlandTools, or /api/icon URLs
function extractIconId(url: string): string | null {
  if (!url) return null;
  const v2Match = url.match(/ui(?:%2F|\/)icon(?:%2F|\/)\d{6}(?:%2F|\/)0*(\d+)(?:_hr1)?\.tex/i);
  if (v2Match && v2Match[1]) return v2Match[1];

  const v1Match = url.match(/\/i\/\d{6}\/0*(\d+)\.png/i);
  if (v1Match && v1Match[1]) return v1Match[1];

  const gtMatch = url.match(/\/files\/icons\/item\/(?:t\/)?(\d+)\.png/i);
  if (gtMatch && gtMatch[1]) return gtMatch[1];

  const proxyMatch = url.match(/\/api\/icon\?(?:[^#]*&)?id=(\d+)/i);
  if (proxyMatch && proxyMatch[1]) return proxyMatch[1];

  return null;
}

// Build an ordered list of fallback CDN + same-origin proxy URLs for an FFXIV icon
function buildFallbackChain(url: string): string[] {
  const iconNumStr = extractIconId(url);
  if (!iconNumStr) return [];
  const iconNum = parseInt(iconNumStr, 10);
  if (isNaN(iconNum) || iconNum <= 0) return [];
  const folder = String(Math.floor(iconNum / 1000) * 1000).padStart(6, '0');
  const padded = String(iconNum).padStart(6, '0');

  const candidates = [
    `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(`ui/icon/${folder}/${padded}_hr1.tex`)}&format=png`,
    getApiUrl(`/api/icon?id=${iconNum}`),
    `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(`ui/icon/${folder}/${padded}.tex`)}&format=png`,
    `https://xivapi.com/i/${folder}/${padded}.png`,
    `https://www.garlandtools.org/files/icons/item/${iconNum}.png`,
  ];

  return candidates.filter((c) => c !== url);
}

export const FFXIVItemIcon: React.FC<FFXIVItemIconProps> = React.memo(({
  icon,
  name,
  itemId,
  category,
  collectibleCategory,
  gearSlot,
  deferSelfLookup = false,
  isHQ = false,
  className = '',
  sizeClassName = 'w-12 h-12',
  borderClassName,
  roundedClassName = 'rounded-xl',
  showHQBadge = true,
}) => {
  const [fallbackQueue, setFallbackQueue] = useState<string[]>([]);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [dynamicIcon, setDynamicIcon] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState<number>(0);

  // 1. Check if item exists in curated database - prioritize exact itemId match, then normalized name match (stripping trailing (HQ) / (BiS))
  const cleanLookupName = normalizeLookupItemName(name);
  const hasSpecificName = cleanLookupName !== '' && !cleanLookupName.startsWith('Item #');
  const dbMatch = (itemId && itemId > 0 ? FFXIV_DB_BY_ID.get(itemId) : undefined)
    || (hasSpecificName ? FFXIV_DB_BY_NAME.get(cleanLookupName.toLowerCase()) : undefined)
    || null;

  // Detect corrupted, generic UI icons (060000-064000 are UI/crafting actions), or known legacy placeholder icons
  const isSuspectIcon =
    Boolean(
      icon &&
      (icon.includes('21203') ||
        icon.includes('021000/021203') ||
        icon.includes('020000/020001.png') ||
        icon.includes('020000/020801.png') ||
        icon.includes('020000/020501.png') ||
        icon.includes('026000/026168.png') ||
        icon.includes('065000/065089.png') ||
        icon.includes('065000/065088.png') ||
        icon.includes('031000/031521') ||
        icon.includes('files/icons/item/26880.png') ||
        icon.includes('/060000/') ||
        icon.includes('/061000/') ||
        icon.includes('/062000/') ||
        icon.includes('/063000/') ||
        icon.includes('/064000/')) &&
      category !== 'Crafting Material' &&
      (!name || !name.toLowerCase().includes('ore'))
    );

  const isDbIconValid = Boolean(
    dbMatch?.icon &&
    !permanentlyFailedIconUrls.has(dbMatch.icon) &&
    !dbMatch.icon.includes('020000/020801.png') &&
    !dbMatch.icon.includes('020000/020501.png') &&
    !dbMatch.icon.includes('026000/026168.png') &&
    !dbMatch.icon.includes('065000/065089.png') &&
    !dbMatch.icon.includes('files/icons/item/26880.png')
  );

  const cacheKey = `${itemId && itemId > 0 ? itemId : ''}_${cleanLookupName.toLowerCase()}`;
  const nameCacheKey = cleanLookupName.toLowerCase();
  const persistedCached = getCachedItemIconAndIdByName(cleanLookupName);
  const cachedUrl =
    dynamicIconCache.get(cacheKey) ||
    dynamicIconCache.get(nameCacheKey) ||
    persistedCached?.iconUrl ||
    null;

  const fieldMatUrl = hasSpecificName ? getPrimaryFieldMaterialIconUrl(cleanLookupName) : null;
  const validPropIcon = icon && icon.trim() !== '' && !icon.includes('020000/020001.png') && !isSuspectIcon && !permanentlyFailedIconUrls.has(icon) ? icon : null;
  const initialUrl = validPropIcon || (isDbIconValid ? dbMatch!.icon : null) || (cachedUrl && !permanentlyFailedIconUrls.has(cachedUrl) ? cachedUrl : null) || (fieldMatUrl && !permanentlyFailedIconUrls.has(fieldMatUrl) ? fieldMatUrl : null);
  const [activeUrl, setActiveUrl] = useState<string | null>(initialUrl);
  const prevCacheKeyRef = useRef<string>(cacheKey);
  const remoteRecoveryAttemptedKeyRef = useRef<string>('');

  // Sync if props or item identity change
  useEffect(() => {
    const directUrl = (icon && icon.trim() !== '' && !icon.includes('020000/020001.png') && !isSuspectIcon && !permanentlyFailedIconUrls.has(icon) ? icon : null)
      || (isDbIconValid ? dbMatch!.icon : null)
      || (cachedUrl && !permanentlyFailedIconUrls.has(cachedUrl) ? cachedUrl : null)
      || (fieldMatUrl && !permanentlyFailedIconUrls.has(fieldMatUrl) ? fieldMatUrl : null);

    if (prevCacheKeyRef.current !== cacheKey) {
      prevCacheKeyRef.current = cacheKey;
      remoteRecoveryAttemptedKeyRef.current = '';
      setDynamicIcon(null);
      setFallbackQueue([]);
      setFailedUrl(null);
      setRetryNonce(0);
      setActiveUrl(directUrl);
      return;
    }

    if (directUrl && directUrl !== activeUrl && !permanentlyFailedIconUrls.has(directUrl)) {
      setActiveUrl(directUrl);
      setFallbackQueue([]);
      setFailedUrl(null);
    }
  }, [icon, itemId, name, isSuspectIcon, isDbIconValid, dbMatch, cacheKey, cachedUrl, fieldMatUrl, activeUrl]);

  // Background resolution via XIVAPI v2 / GarlandTools for items missing icons or after image onError
  useEffect(() => {
    if (deferSelfLookup) return;
    if (isNonItemQuestUnlock(cleanLookupName)) return;
    if (activeUrl && !permanentlyFailedIconUrls.has(activeUrl)) return;
    if ((!cleanLookupName || cleanLookupName.length < 2) && (!itemId || itemId <= 0)) return;

    if (dynamicIconCache.has(cacheKey) && !permanentlyFailedIconUrls.has(dynamicIconCache.get(cacheKey)!)) {
      const cached = dynamicIconCache.get(cacheKey)!;
      setFailedUrl(null);
      setDynamicIcon(cached);
      setActiveUrl(cached);
      return;
    }
    if (dynamicIconCache.has(nameCacheKey) && !permanentlyFailedIconUrls.has(dynamicIconCache.get(nameCacheKey)!)) {
      const cached = dynamicIconCache.get(nameCacheKey)!;
      setFailedUrl(null);
      setDynamicIcon(cached);
      setActiveUrl(cached);
      return;
    }
    const storedEntry = getCachedItemIconAndIdByName(cleanLookupName);
    if (storedEntry?.iconUrl && !permanentlyFailedIconUrls.has(storedEntry.iconUrl)) {
      dynamicIconCache.set(cacheKey, storedEntry.iconUrl);
      dynamicIconCache.set(nameCacheKey, storedEntry.iconUrl);
      setFailedUrl(null);
      setDynamicIcon(storedEntry.iconUrl);
      setActiveUrl(storedEntry.iconUrl);
      return;
    }

    let isMounted = true;
    const inflightKey = retryNonce > 0 ? `${cacheKey}#retry${retryNonce}` : cacheKey;

    const existingPromise =
      inflightIconLookups.get(inflightKey) ||
      (retryNonce === 0 ? inflightIconLookups.get(nameCacheKey) : undefined);

    if (existingPromise) {
      existingPromise.then((resolved) => {
        if (resolved && isMounted && !permanentlyFailedIconUrls.has(resolved)) {
          setFailedUrl(null);
          setFallbackQueue([]);
          setDynamicIcon(resolved);
          setActiveUrl(resolved);
        }
      });
      return () => {
        isMounted = false;
      };
    }

    const lookupPromise = (async (): Promise<string | null> => {
      try {
        // 1. Direct Item ID lookup: /api/item/:id -> XIVAPI v2 Item/{id}?fields=Icon -> GarlandTools
        if (itemId && itemId > 0) {
          const resolvedById = await resolveItemIconByIdDirect(
            itemId,
            cleanLookupName,
            permanentlyFailedIconUrls
          );
          if (resolvedById?.iconUrl && !permanentlyFailedIconUrls.has(resolvedById.iconUrl)) {
            dynamicIconCache.set(cacheKey, resolvedById.iconUrl);
            if (nameCacheKey) dynamicIconCache.set(nameCacheKey, resolvedById.iconUrl);
            return resolvedById.iconUrl;
          }
        }

        // 2. Shared name-based XIVAPI v2 / GarlandTools resolver (bypasses any failed cached URLs)
        if (hasSpecificName) {
          const resolved = await resolveItemIconAndIdByName(cleanLookupName, permanentlyFailedIconUrls);
          if (resolved?.iconUrl && !permanentlyFailedIconUrls.has(resolved.iconUrl)) {
            dynamicIconCache.set(cacheKey, resolved.iconUrl);
            dynamicIconCache.set(nameCacheKey, resolved.iconUrl);
            return resolved.iconUrl;
          }
        }
        return null;
      } catch {
        return null;
      } finally {
        inflightIconLookups.delete(inflightKey);
        if (retryNonce === 0) {
          inflightIconLookups.delete(nameCacheKey);
        }
      }
    })();

    inflightIconLookups.set(inflightKey, lookupPromise);
    if (retryNonce === 0 && nameCacheKey) {
      inflightIconLookups.set(nameCacheKey, lookupPromise);
    }

    lookupPromise.then((resolved) => {
      if (resolved && isMounted && !permanentlyFailedIconUrls.has(resolved)) {
        setFailedUrl(null);
        setFallbackQueue([]);
        setDynamicIcon(resolved);
        setActiveUrl(resolved);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [activeUrl, cleanLookupName, hasSpecificName, itemId, cacheKey, nameCacheKey, deferSelfLookup, retryNonce]);

  const handleImageError = () => {
    const failingUrl = activeUrl || dynamicIcon;
    if (failingUrl) {
      permanentlyFailedIconUrls.add(failingUrl);
      if (dynamicIconCache.get(cacheKey) === failingUrl) {
        dynamicIconCache.delete(cacheKey);
      }
      if (dynamicIconCache.get(nameCacheKey) === failingUrl) {
        dynamicIconCache.delete(nameCacheKey);
      }
      if (getCachedItemIconAndIdByName(cleanLookupName)?.iconUrl === failingUrl) {
        evictCachedItemIconByName(cleanLookupName);
      }
    }

    const candidates = fallbackQueue.length > 0
      ? fallbackQueue
      : failingUrl
      ? buildFallbackChain(failingUrl)
      : [];

    const nextIdx = candidates.findIndex((u) => !permanentlyFailedIconUrls.has(u));
    if (nextIdx !== -1) {
      const nextUrl = candidates[nextIdx];
      setFallbackQueue(candidates.slice(nextIdx + 1));
      setActiveUrl(nextUrl);
      setFailedUrl(null);
      return;
    }

    setFallbackQueue([]);
    setFailedUrl(failingUrl || 'failed');
    setActiveUrl(null);
    setDynamicIcon(null);
    if (!deferSelfLookup && remoteRecoveryAttemptedKeyRef.current !== cacheKey) {
      remoteRecoveryAttemptedKeyRef.current = cacheKey;
      setRetryNonce((prev) => prev + 1);
    }
  };

  const currentIconUrl = (activeUrl && !permanentlyFailedIconUrls.has(activeUrl)) ? activeUrl : (dynamicIcon && !permanentlyFailedIconUrls.has(dynamicIcon) ? dynamicIcon : null);
  const isFailed = !currentIconUrl || (failedUrl && failedUrl === currentIconUrl);
  const hasValidIcon = !!currentIconUrl && !isFailed;

  // Helper to determine accurate slot-specific visual fallback
  const getSlotFallback = () => {
    const n = (name || '').toLowerCase();
    const cat = category || '';
    const cCat = (collectibleCategory || '').toLowerCase();
    const gSlot = (gearSlot || '').toLowerCase();

    if (/^aether currents?(?:\s*\(.+\))?$/i.test(n.trim())) {
      return {
        icon: <Compass className="w-1/2 h-1/2 text-emerald-400" />,
        bg: 'from-emerald-950/80 to-slate-900',
        border: 'border-emerald-500/40',
        badgeText: 'CURRENT',
      };
    }

    if (isNonItemQuestUnlock(name)) {
      const isEmote = /^(?:new\s+)?emote:/i.test(n.trim());
      return {
        icon: <BookOpen className="w-1/2 h-1/2 text-sky-400" />,
        bg: 'from-sky-950/80 to-slate-900',
        border: 'border-sky-500/40',
        badgeText: isEmote ? 'EMOTE' : 'UNLOCK',
      };
    }

    // Collectible-specific clean Lucide fallbacks (checked before armor keyword heuristics so minions like "Bluecoat Cat" never render as shirts/boots)
    if (cCat === 'minion' || cCat === 'minions') {
      return {
        icon: <PawPrint className="w-1/2 h-1/2 text-amber-400" />,
        bg: 'from-amber-950/70 to-slate-900',
        border: 'border-amber-500/40',
        badgeText: 'MINION',
      };
    }

    if (
      cCat === 'orchestrion roll' ||
      cCat === 'orchestrion rolls' ||
      cat === 'Music & Orchestrion' ||
      n.includes('orchestrion roll')
    ) {
      return {
        icon: <Music className="w-1/2 h-1/2 text-cyan-400" />,
        bg: 'from-cyan-950/70 to-slate-900',
        border: 'border-cyan-500/40',
        badgeText: 'ROLL',
      };
    }

    if (
      cCat === 'mount' ||
      cCat === 'mounts' ||
      cCat === 'hairstyle / emote' ||
      cCat === 'framing kit' ||
      cCat === 'fashion accessory' ||
      cCat === 'fashion accessories'
    ) {
      return {
        icon: <Crown className="w-1/2 h-1/2 text-amber-300" />,
        bg: 'from-amber-950/70 to-slate-900',
        border: 'border-amber-500/40',
        badgeText:
          cCat === 'mount' || cCat === 'mounts'
            ? 'MOUNT'
            : cCat === 'framing kit'
            ? 'FRAME'
            : cCat.startsWith('fashion')
            ? 'FASHION'
            : 'STYLE',
      };
    }

    if (cCat === 'triple triad card' || cCat === 'triple triad cards' || n.endsWith(' card')) {
      return {
        icon: <Layers className="w-1/2 h-1/2 text-indigo-300" />,
        bg: 'from-indigo-950/70 to-slate-900',
        border: 'border-indigo-500/40',
        badgeText: 'CARD',
      };
    }

    if (cCat === 'recipe book') {
      return {
        icon: <BookOpen className="w-1/2 h-1/2 text-emerald-400" />,
        bg: 'from-emerald-950/70 to-slate-900',
        border: 'border-emerald-500/40',
        badgeText: 'BOOK',
      };
    }

    if (gSlot === 'coffer') {
      return {
        icon: <Package className="w-1/2 h-1/2 text-[#E5C358]" />,
        bg: 'from-[#2A230B] to-[#121217]',
        border: 'border-[#C9A227]/50',
        badgeText: 'COFFER',
      };
    }

    if (gSlot === 'head') {
      return {
        icon: <Crown className="w-1/2 h-1/2 text-cyan-400" />,
        bg: 'from-cyan-950/80 to-slate-900',
        border: 'border-cyan-500/40',
        badgeText: 'HEAD',
      };
    }

    if (gSlot === 'body') {
      return {
        icon: <Shirt className="w-1/2 h-1/2 text-sky-400" />,
        bg: 'from-sky-950/80 to-slate-900',
        border: 'border-sky-500/40',
        badgeText: 'BODY',
      };
    }

    if (gSlot === 'hands') {
      return {
        icon: <Hand className="w-1/2 h-1/2 text-teal-400" />,
        bg: 'from-teal-950/80 to-slate-900',
        border: 'border-teal-500/40',
        badgeText: 'HANDS',
      };
    }

    if (gSlot === 'legs') {
      return {
        icon: <Layers className="w-1/2 h-1/2 text-indigo-400" />,
        bg: 'from-indigo-950/80 to-slate-900',
        border: 'border-indigo-500/40',
        badgeText: 'LEGS',
      };
    }

    if (gSlot === 'feet') {
      return {
        icon: <Footprints className="w-1/2 h-1/2 text-amber-400" />,
        bg: 'from-amber-950/80 to-slate-900',
        border: 'border-amber-500/40',
        badgeText: 'FEET',
      };
    }

    if (gSlot === 'ring' || gSlot === 'accessory' || cCat === 'accessory set' || cCat === 'accessory') {
      return {
        icon: <Gem className="w-1/2 h-1/2 text-cyan-300" />,
        bg: 'from-cyan-950/70 to-slate-900',
        border: 'border-cyan-500/40',
        badgeText: gSlot === 'ring' ? 'RING' : 'ACCESSORY',
      };
    }

    if (gSlot === 'weapon' || cCat === 'weapon') {
      return {
        icon: <Sword className="w-1/2 h-1/2 text-amber-400" />,
        bg: 'from-amber-950/70 to-slate-900',
        border: 'border-amber-500/40',
        badgeText: 'WEAPON',
      };
    }

    if (cCat === 'chocobo barding') {
      return {
        icon: <Shield className="w-1/2 h-1/2 text-sky-400" />,
        bg: 'from-sky-950/70 to-slate-900',
        border: 'border-sky-500/40',
        badgeText: 'BARDING',
      };
    }

    // Head / Helm / Cap / Hat / Mask / Circlet / Hood / Beret
    if (
      n.includes('cap') ||
      n.includes('helm') ||
      n.includes('helmet') ||
      n.includes('hat') ||
      n.includes('mask') ||
      n.includes('halfmask') ||
      n.includes('hood') ||
      n.includes('circlet') ||
      n.includes('beret') ||
      n.includes('chapeau') ||
      n.includes('coronet') ||
      n.includes('turban') ||
      n.includes('visor') ||
      n.includes('headband') ||
      n.includes('eyepatch') ||
      n.includes('goggles') ||
      n.includes('headdress')
    ) {
      return {
        icon: <Crown className="w-1/2 h-1/2 text-cyan-400" />,
        bg: 'from-cyan-950/80 to-slate-900',
        border: 'border-cyan-500/40',
        badgeText: n.includes('cap') ? 'CAP' : n.includes('helm') ? 'HELM' : n.includes('hood') ? 'HOOD' : 'HEAD',
      };
    }

    // Legs / Bottoms / Breeches / Trousers / Skirt / Hose / Tights
    if (
      n.includes('bottoms') ||
      n.includes('trousers') ||
      n.includes('breeches') ||
      n.includes('skirt') ||
      n.includes('tights') ||
      n.includes('hose') ||
      n.includes('slacks') ||
      n.includes('subligar') ||
      n.includes('sarouel') ||
      n.includes('culottes') ||
      n.includes('sarong') ||
      n.includes('chausses') ||
      n.includes('brais') ||
      n.includes('pantaloons')
    ) {
      return {
        icon: <Layers className="w-1/2 h-1/2 text-indigo-400" />,
        bg: 'from-indigo-950/80 to-slate-900',
        border: 'border-indigo-500/40',
        badgeText: n.includes('bottoms') ? 'BOTTOMS' : n.includes('skirt') ? 'SKIRT' : 'LEGS',
      };
    }

    // Feet / Boots / Shoes / Thighboots / Greaves / Sollerets / Slippers
    if (
      n.includes('boots') ||
      n.includes('thighboots') ||
      n.includes('shoes') ||
      n.includes('sollerets') ||
      n.includes('greaves') ||
      n.includes('caligae') ||
      n.includes('slippers') ||
      n.includes('sabotons') ||
      n.includes('sandals') ||
      n.includes('clogs') ||
      n.includes('poulaines')
    ) {
      return {
        icon: <Footprints className="w-1/2 h-1/2 text-amber-400" />,
        bg: 'from-amber-950/80 to-slate-900',
        border: 'border-amber-500/40',
        badgeText: n.includes('thighboots') ? 'THIGHBOOTS' : 'BOOTS',
      };
    }

    // Hands / Gloves / Gauntlets / Mitts / Bracers / Halfgloves
    if (
      n.includes('gloves') ||
      n.includes('gauntlets') ||
      n.includes('halfgloves') ||
      n.includes('mitts') ||
      n.includes('bracers') ||
      n.includes('vambraces') ||
      n.includes('armguards') ||
      n.includes('wristguards') ||
      n.includes('cuffs')
    ) {
      return {
        icon: <Hand className="w-1/2 h-1/2 text-teal-400" />,
        bg: 'from-teal-950/80 to-slate-900',
        border: 'border-teal-500/40',
        badgeText: n.includes('gauntlets') ? 'GAUNTLETS' : 'GLOVES',
      };
    }

    // Body / Cloak / Coat / Jacket / Robe / Top / Cuirass / Tunic / Vest
    if (
      n.includes('cloak') ||
      n.includes('coat') ||
      n.includes('jacket') ||
      n.includes('robe') ||
      n.includes('halfrobe') ||
      n.includes('cuirass') ||
      n.includes('tunic') ||
      n.includes('vest') ||
      n.includes('mail') ||
      n.includes('armor') ||
      n.includes('armour') ||
      n.includes('top') ||
      n.includes('corset') ||
      n.includes('chiton') ||
      n.includes('dalmatica') ||
      n.includes('doublet') ||
      n.includes('gambeson') ||
      n.includes('surcoat') ||
      n.includes('dress') ||
      n.includes('bustier') ||
      n.includes('suit') ||
      n.includes('tabard') ||
      n.includes('overcoat') ||
      n.includes('hauberk')
    ) {
      return {
        icon: <Shirt className="w-1/2 h-1/2 text-sky-400" />,
        bg: 'from-sky-950/80 to-slate-900',
        border: 'border-sky-500/40',
        badgeText: n.includes('cloak') ? 'CLOAK' : n.includes('robe') ? 'ROBE' : n.includes('coat') ? 'COAT' : 'BODY',
      };
    }

    // Accessories / Rings (checked before generic "of fending/aiming" armor catch-all)
    if (
      n.includes('ring ') ||
      n.includes(' ring') ||
      n.includes('earring') ||
      n.includes('choker') ||
      n.includes('necklace') ||
      n.includes('bracelet')
    ) {
      return {
        icon: <Gem className="w-1/2 h-1/2 text-cyan-300" />,
        bg: 'from-cyan-950/80 to-slate-900',
        border: 'border-cyan-500/40',
        badgeText: n.includes('ring') ? 'RING' : 'ACCESSORY',
      };
    }

    // Weapons (Ranged / Melee / Magic - checked before generic "Gear & Glamour" catch-all)
    if (n.includes('bow') || n.includes('gun') || n.includes('revolver') || n.includes('gunblade') || n.includes('pistol') || n.includes('rifle')) {
      return {
        icon: <Crosshair className="w-1/2 h-1/2 text-orange-400" />,
        bg: 'from-orange-950/80 to-slate-900',
        border: 'border-orange-500/40',
        badgeText: n.includes('bow') ? 'BOW' : 'GUN',
      };
    }

    if (n.includes('staff') || n.includes('rod') || n.includes('cane') || n.includes('wand') || n.includes('grimoire') || n.includes('codex') || n.includes('astrometer')) {
      return {
        icon: <Wand2 className="w-1/2 h-1/2 text-fuchsia-400" />,
        bg: 'from-fuchsia-950/80 to-slate-900',
        border: 'border-fuchsia-500/40',
        badgeText: 'MAGIC',
      };
    }

    if (
      n.includes('sword') ||
      n.includes('blade') ||
      n.includes('axe') ||
      n.includes('spear') ||
      n.includes('lance') ||
      n.includes('dagger') ||
      n.includes('scythe') ||
      n.includes('katana') ||
      n.includes('rapier') ||
      n.includes('knuckles') ||
      n.includes('claws') ||
      n.includes('fists') ||
      n.includes('greatsword') ||
      n.includes('greataxe') ||
      n.includes('halberd') ||
      n.includes('tonfa') ||
      n.includes('knives') ||
      n.includes('dzi') ||
      n.includes('tuck') ||
      n.includes('labrys') ||
      n.includes('hanger') ||
      n.includes('twinfangs')
    ) {
      return {
        icon: <Swords className="w-1/2 h-1/2 text-amber-400" />,
        bg: 'from-amber-950/80 to-slate-900',
        border: 'border-amber-500/40',
        badgeText: n.includes('spear') || n.includes('lance') || n.includes('halberd') ? 'LANCE' : n.includes('axe') ? 'AXE' : 'WEAPON',
      };
    }

    // General Gear & Glamour fallback
    if (
      cat === 'Gear & Glamour' ||
      n.includes('of aiming') ||
      n.includes('of healing') ||
      n.includes('of fending') ||
      n.includes('of striking') ||
      n.includes('of maiming') ||
      n.includes('of scouting') ||
      n.includes('of casting') ||
      n.includes('yorha')
    ) {
      return {
        icon: <Shield className="w-1/2 h-1/2 text-sky-400" />,
        bg: 'from-sky-950/80 to-slate-900',
        border: 'border-sky-500/40',
        badgeText: 'GEAR',
      };
    }

    // Raid Totems & Tokens
    if (cat === 'Raid Totem & Token' || n.includes('totem') || n.includes('feather') || n.includes('holosleeve') || n.includes('coffer') || n.includes('recording')) {
      return {
        icon: <Swords className="w-1/2 h-1/2 text-[#E5C358]" />,
        bg: 'from-[#2A230B] to-[#121217]',
        border: 'border-[#C9A227]/50',
        badgeText: 'TOKEN',
      };
    }

    // Relic Material
    if (cat === 'Relic Weapon Material' || n.includes('meteorite') || n.includes('artifact') || n.includes('scalepowder') || n.includes('crystal sand') || n.includes('raw emotion')) {
      return {
        icon: <Award className="w-1/2 h-1/2 text-purple-400" />,
        bg: 'from-purple-950/80 to-slate-900',
        border: 'border-purple-500/40',
        badgeText: 'RELIC',
      };
    }

    // Food & Potions
    if (cat === 'Food & Tincture' || n.includes('tincture') || n.includes('potion') || n.includes('soup') || n.includes('tea') || n.includes('draught')) {
      return {
        icon: <FlaskConical className="w-1/2 h-1/2 text-emerald-400" />,
        bg: 'from-emerald-950/80 to-slate-900',
        border: 'border-emerald-500/40',
        badgeText: 'FOOD',
      };
    }

    // Materia
    if (cat === 'Materia & Catalyst' || /\b(materia|demimateria)\b/i.test(n) || n.includes('cluster') || n.includes('crystal')) {
      return {
        icon: <Gem className="w-1/2 h-1/2 text-cyan-400" />,
        bg: 'from-cyan-950/80 to-slate-900',
        border: 'border-cyan-500/40',
        badgeText: 'MATERIA',
      };
    }

    // Currencies
    if (cat === 'Currency & Scrip' || n.includes('nuts') || n.includes('voucher') || n.includes('scrip') || n.includes('poetics')) {
      return {
        icon: <Coins className="w-1/2 h-1/2 text-amber-300" />,
        bg: 'from-amber-950/60 to-slate-900',
        border: 'border-amber-500/30',
        badgeText: 'CURRENCY',
      };
    }

    // Crafting Materials
    if (cat === 'Crafting Material' || n.includes('ingot') || n.includes('sand') || n.includes('cloth') || n.includes('leather') || n.includes('ore') || n.includes('lumber')) {
      return {
        icon: <Hammer className="w-1/2 h-1/2 text-amber-500" />,
        bg: 'from-stone-900 to-[#14141A]',
        border: 'border-amber-600/40',
        badgeText: 'MAT',
      };
    }

    return {
      icon: <Package className="w-1/2 h-1/2 text-slate-400" />,
      bg: 'from-slate-900 to-[#14141A]',
      border: 'border-[#272734]',
      badgeText: 'ITEM',
    };
  };

  return (
    <div className={`relative flex-shrink-0 ${sizeClassName} ${className}`}>
      {hasValidIcon && currentIconUrl ? (
        <img
          src={currentIconUrl}
          alt={name}
          onError={handleImageError}
          className={`w-full h-full ${roundedClassName} object-cover bg-[#0A0A0C] border ${borderClassName || 'border-[#272734]'} shadow-sm p-0.5`}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
        />
      ) : (
        (() => {
          const fallback = getSlotFallback();
          return (
            <div
              className={`w-full h-full ${roundedClassName} bg-gradient-to-br ${fallback.bg} border ${borderClassName || fallback.border} shadow-sm flex flex-col items-center justify-center p-1 relative overflow-hidden select-none`}
              title={`${name} (${category || 'FFXIV Item'})`}
            >
              <div className="absolute inset-0 bg-white/5 opacity-50 pointer-events-none" />
              <div className="relative z-10 flex items-center justify-center w-full h-full">
                {fallback.icon}
              </div>
              <div className="absolute bottom-0.5 inset-x-0 text-center pointer-events-none">
                <span className="text-[7px] font-bold font-mono tracking-tighter text-white/70 uppercase leading-none px-0.5">
                  {fallback.badgeText}
                </span>
              </div>
            </div>
          );
        })()
      )}

      {/* HQ Ribbon Badge */}
      {isHQ && showHQBadge && (
        <span className="absolute top-0.5 left-0.5 px-1 py-0 bg-[#C9A227] text-[#0A0A0C] font-black text-[8px] leading-tight rounded-full border border-[#F3E298] shadow z-20 pointer-events-none">
          HQ
        </span>
      )}
    </div>
  );
});
