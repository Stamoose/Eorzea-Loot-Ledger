import React, { useState, useEffect, useRef } from 'react';
import {
  Shield,
  Hammer,
  Award,
  Sparkles,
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
} from 'lucide-react';
import { FFXIVItem, ItemCategory } from '../types/ffxiv';
import { FFXIV_DATABASE } from '../data/ffxivDatabase';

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
    `/api/icon?id=${iconNum}`,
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
  showHQBadge = true,
}) => {
  const [fallbackQueue, setFallbackQueue] = useState<string[]>([]);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [dynamicIcon, setDynamicIcon] = useState<string | null>(null);

  // 1. Check if item exists in curated database - prioritize exact itemId match, then exact name match
  const hasSpecificName = name && name.trim() !== '' && !name.startsWith('Item #');
  const dbMatch = (itemId ? FFXIV_DB_BY_ID.get(itemId) : undefined)
    || (hasSpecificName ? FFXIV_DB_BY_NAME.get(name.trim().toLowerCase()) : undefined)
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
        icon.includes('031000/03152') ||
        icon.includes('031000/03153') ||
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

  const cacheKey = `${itemId || ''}_${(name || '').toLowerCase()}`;
  const nameCacheKey = (name || '').toLowerCase();
  const cachedUrl = dynamicIconCache.get(cacheKey) || dynamicIconCache.get(nameCacheKey) || null;

  const validPropIcon = icon && icon.trim() !== '' && !icon.includes('020000/020001.png') && !isSuspectIcon && !permanentlyFailedIconUrls.has(icon) ? icon : null;
  const initialUrl = validPropIcon || (isDbIconValid ? dbMatch!.icon : null) || (cachedUrl && !permanentlyFailedIconUrls.has(cachedUrl) ? cachedUrl : null);
  const [activeUrl, setActiveUrl] = useState<string | null>(initialUrl);
  const prevCacheKeyRef = useRef<string>(cacheKey);

  // Sync if props or item identity change
  useEffect(() => {
    const directUrl = (icon && icon.trim() !== '' && !icon.includes('020000/020001.png') && !isSuspectIcon && !permanentlyFailedIconUrls.has(icon) ? icon : null)
      || (isDbIconValid ? dbMatch!.icon : null)
      || (cachedUrl && !permanentlyFailedIconUrls.has(cachedUrl) ? cachedUrl : null);

    if (prevCacheKeyRef.current !== cacheKey) {
      prevCacheKeyRef.current = cacheKey;
      setDynamicIcon(null);
      setFallbackQueue([]);
      setFailedUrl(null);
      setActiveUrl(directUrl);
      return;
    }

    if (directUrl && directUrl !== activeUrl && !permanentlyFailedIconUrls.has(directUrl)) {
      setActiveUrl(directUrl);
      setFallbackQueue([]);
      setFailedUrl(null);
    }
  }, [icon, itemId, name, isSuspectIcon, isDbIconValid, dbMatch, cacheKey, cachedUrl, activeUrl]);

  // Background resolution for custom items without icons or with invalid icons
  useEffect(() => {
    if (deferSelfLookup) return;
    if (activeUrl && !permanentlyFailedIconUrls.has(activeUrl)) return;
    if ((!name || name.length < 2) && (!itemId || itemId <= 0)) return;

    if (dynamicIconCache.has(cacheKey) && !permanentlyFailedIconUrls.has(dynamicIconCache.get(cacheKey)!)) {
      const cached = dynamicIconCache.get(cacheKey)!;
      setDynamicIcon(cached);
      setActiveUrl(cached);
      return;
    }
    if (dynamicIconCache.has(nameCacheKey) && !permanentlyFailedIconUrls.has(dynamicIconCache.get(nameCacheKey)!)) {
      const cached = dynamicIconCache.get(nameCacheKey)!;
      setDynamicIcon(cached);
      setActiveUrl(cached);
      return;
    }

    let isMounted = true;

    const existingPromise =
      inflightIconLookups.get(cacheKey) || inflightIconLookups.get(nameCacheKey);

    if (existingPromise) {
      existingPromise.then((resolved) => {
        if (resolved && isMounted && !permanentlyFailedIconUrls.has(resolved)) {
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
        // 1. If itemId is provided, resolve directly via server cache / GarlandTools / XIVAPI
        if (itemId && itemId > 0) {
          try {
            const apiRes = await fetch(`/api/item/${itemId}`);
            if (apiRes.ok) {
              const itemObj = await apiRes.json();
              if (itemObj && itemObj.icon && !permanentlyFailedIconUrls.has(itemObj.icon)) {
                dynamicIconCache.set(cacheKey, itemObj.icon);
                dynamicIconCache.set(nameCacheKey, itemObj.icon);
                return itemObj.icon;
              }
            }
          } catch {}
        }

        // 2. Try server-side name search endpoint
        if (name && !name.startsWith('Item #')) {
          try {
            const searchApiRes = await fetch(`/api/item-search?name=${encodeURIComponent(name)}`);
            if (searchApiRes.ok) {
              const searchObj = await searchApiRes.json();
              if (searchObj && searchObj.item && searchObj.item.icon && !permanentlyFailedIconUrls.has(searchObj.item.icon)) {
                dynamicIconCache.set(cacheKey, searchObj.item.icon);
                dynamicIconCache.set(nameCacheKey, searchObj.item.icon);
                return searchObj.item.icon;
              }
            }
          } catch {}
        }

        // 3. Direct XIVAPI v2 name search fallback (crisp _hr1 icons)
        if (name && !name.startsWith('Item #')) {
          try {
            const cleanQ = name.replace(/"/g, '');
            const v2Res = await fetch(
              `https://v2.xivapi.com/api/search?sheets=Item&query=${encodeURIComponent(`Name~"${cleanQ}"`)}&fields=Name,Icon,EquipSlotCategory.row_id&limit=6`
            );
            if (v2Res.ok) {
              const v2Json = await v2Res.json();
              const list = Array.isArray(v2Json?.results) ? v2Json.results : [];
              if (list.length > 0) {
                const lower = name.trim().toLowerCase();
                const found =
                  list.find((r: any) => String(r?.fields?.Name || '').toLowerCase() === lower && Number(r?.fields?.EquipSlotCategory?.row_id || 0) > 0) ||
                  list.find((r: any) => String(r?.fields?.Name || '').toLowerCase() === lower) ||
                  list[0];
                const iconPath = found?.fields?.Icon?.path_hr1 || found?.fields?.Icon?.path || '';
                if (iconPath) {
                  const fetchedIcon = `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(iconPath)}&format=png`;
                  if (!permanentlyFailedIconUrls.has(fetchedIcon)) {
                    dynamicIconCache.set(cacheKey, fetchedIcon);
                    dynamicIconCache.set(nameCacheKey, fetchedIcon);
                    return fetchedIcon;
                  }
                }
              }
            }
          } catch {}
        }

        // 4. GarlandTools client-side text search fallback (rendered via XIVAPI v2 _hr1 asset URL)
        if (name && !name.startsWith('Item #')) {
          const res = await fetch(`https://www.garlandtools.org/api/search.php?text=${encodeURIComponent(name)}&lang=en&type=item`);
          if (res.ok) {
            const list = await res.json();
            if (Array.isArray(list) && list.length > 0) {
              const found = list.find((x: any) => x.obj?.n?.toLowerCase() === name.toLowerCase()) || list[0];
              if (found && found.obj && found.obj.c) {
                const iconNum = Number(found.obj.c);
                const folder = String(Math.floor(iconNum / 1000) * 1000).padStart(6, '0');
                const padded = String(iconNum).padStart(6, '0');
                const fetchedIcon = `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(`ui/icon/${folder}/${padded}_hr1.tex`)}&format=png`;
                if (!permanentlyFailedIconUrls.has(fetchedIcon)) {
                  dynamicIconCache.set(cacheKey, fetchedIcon);
                  dynamicIconCache.set(nameCacheKey, fetchedIcon);
                  return fetchedIcon;
                }
              }
            }
          }
        }
        return null;
      } catch {
        return null;
      } finally {
        inflightIconLookups.delete(cacheKey);
        inflightIconLookups.delete(nameCacheKey);
      }
    })();

    inflightIconLookups.set(cacheKey, lookupPromise);
    inflightIconLookups.set(nameCacheKey, lookupPromise);

    lookupPromise.then((resolved) => {
      if (resolved && isMounted && !permanentlyFailedIconUrls.has(resolved)) {
        setDynamicIcon(resolved);
        setActiveUrl(resolved);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [activeUrl, name, itemId, cacheKey, nameCacheKey, deferSelfLookup]);

  const handleImageError = () => {
    const failingUrl = activeUrl || dynamicIcon;
    if (failingUrl) {
      permanentlyFailedIconUrls.add(failingUrl);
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
        icon: <Sparkles className="w-1/2 h-1/2 text-amber-300" />,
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
        icon: <Sparkles className="w-1/2 h-1/2 text-[#E5C358]" />,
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
          className={`w-full h-full rounded-xl object-cover bg-[#0A0A0C] border ${borderClassName || 'border-[#272734]'} shadow-sm p-0.5`}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
        />
      ) : (
        (() => {
          const fallback = getSlotFallback();
          return (
            <div
              className={`w-full h-full rounded-xl bg-gradient-to-br ${fallback.bg} border ${borderClassName || fallback.border} shadow-sm flex flex-col items-center justify-center p-1 relative overflow-hidden select-none`}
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
        <span className="absolute -top-1 -right-1 px-1 py-0.2 bg-[#C9A227] text-[#0A0A0C] font-black text-[8px] rounded-full border border-[#F3E298] shadow z-20 pointer-events-none">
          HQ
        </span>
      )}
    </div>
  );
});
