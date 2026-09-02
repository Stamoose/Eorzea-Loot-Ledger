import React, { useState, useEffect } from 'react';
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
  Crown,
  Shirt,
  Footprints,
  Hand,
  Layers,
  Crosshair,
  Wand2,
} from 'lucide-react';
import { ItemCategory } from '../types/ffxiv';
import { FFXIV_DATABASE } from '../data/ffxivDatabase';

// In-memory cache for dynamic icon resolutions
const dynamicIconCache = new Map<string, string>();
const pendingIconRequests = new Set<string>();
const permanentlyFailedIconUrls = new Set<string>();

interface FFXIVItemIconProps {
  icon?: string;
  name: string;
  itemId?: number;
  category?: ItemCategory;
  isHQ?: boolean;
  className?: string;
  sizeClassName?: string;
  showHQBadge?: boolean;
}

// Convert GarlandTools / XIVAPI URLs back and forth for multi-CDN resilience
function getAlternateCdnUrl(url: string): string | null {
  if (!url) return null;
  
  // If it is XIVAPI: e.g. https://xivapi.com/i/022000/022001.png -> https://www.garlandtools.org/files/icons/item/22001.png
  const xivMatch = url.match(/\/i\/\d{6}\/0*(\d+)\.png/);
  if (xivMatch && xivMatch[1]) {
    return `https://www.garlandtools.org/files/icons/item/${xivMatch[1]}.png`;
  }

  // If it is GarlandTools: e.g. https://www.garlandtools.org/files/icons/item/22001.png -> https://xivapi.com/i/022000/022001.png
  const gtMatch = url.match(/\/files\/icons\/item\/(\d+)\.png/);
  if (gtMatch && gtMatch[1]) {
    const iconNum = parseInt(gtMatch[1], 10);
    const folder = String(Math.floor(iconNum / 1000) * 1000).padStart(6, '0');
    const file = String(iconNum).padStart(6, '0');
    return `https://xivapi.com/i/${folder}/${file}.png`;
  }

  return null;
}

export const FFXIVItemIcon: React.FC<FFXIVItemIconProps> = React.memo(({
  icon,
  name,
  itemId,
  category,
  isHQ = false,
  className = '',
  sizeClassName = 'w-12 h-12',
  showHQBadge = true,
}) => {
  const [triedAltCdn, setTriedAltCdn] = useState(false);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [dynamicIcon, setDynamicIcon] = useState<string | null>(null);

  // 1. Check if item exists in curated database - prioritize exact name match
  const hasSpecificName = name && name.trim() !== '' && !name.startsWith('Item #');
  const dbMatch = hasSpecificName
    ? FFXIV_DATABASE.find((i) => i.name.toLowerCase() === name.toLowerCase())
    : itemId
    ? FFXIV_DATABASE.find((i) => i.id === itemId)
    : null;

  // Detect corrupted, generic UI icons (060000 series are UI/crafting actions), mismatched ore icons or broken legacy icon textures
  const isSuspectIcon =
    Boolean(
      icon &&
      (icon.includes('21203') ||
        icon.includes('021000/021203') ||
        icon.includes('020000/020001.png') ||
        icon.includes('031000/03152') ||
        icon.includes('031000/03153') ||
        icon.includes('/060000/') ||
        icon.includes('/061000/') ||
        icon.includes('/062000/') ||
        icon.includes('/063000/') ||
        icon.includes('/064000/') ||
        icon.includes('/065000/')) &&
      category !== 'Crafting Material' &&
      (!name || !name.toLowerCase().includes('ore'))
    );

  const cacheKey = `${itemId || ''}_${(name || '').toLowerCase()}`;
  const nameCacheKey = (name || '').toLowerCase();
  const cachedUrl = dynamicIconCache.get(cacheKey) || dynamicIconCache.get(nameCacheKey) || null;

  const validPropIcon = icon && icon.trim() !== '' && !icon.includes('020000/020001.png') && !isSuspectIcon && !permanentlyFailedIconUrls.has(icon) ? icon : null;
  const initialUrl = (dbMatch?.icon && !permanentlyFailedIconUrls.has(dbMatch.icon) ? dbMatch.icon : null) || validPropIcon || (cachedUrl && !permanentlyFailedIconUrls.has(cachedUrl) ? cachedUrl : null);
  const [activeUrl, setActiveUrl] = useState<string | null>(initialUrl);

  // Sync if props change
  useEffect(() => {
    const directUrl = (dbMatch?.icon && !permanentlyFailedIconUrls.has(dbMatch.icon) ? dbMatch.icon : null)
      || (icon && icon.trim() !== '' && !icon.includes('020000/020001.png') && !isSuspectIcon && !permanentlyFailedIconUrls.has(icon) ? icon : null)
      || (cachedUrl && !permanentlyFailedIconUrls.has(cachedUrl) ? cachedUrl : null);
    
    if (directUrl && directUrl !== activeUrl && !permanentlyFailedIconUrls.has(directUrl)) {
      setActiveUrl(directUrl);
      setTriedAltCdn(false);
      setFailedUrl(null);
    }
  }, [icon, itemId, name, isSuspectIcon, dbMatch?.icon, cacheKey, cachedUrl, activeUrl]);

  // Background resolution for custom items without icons or with invalid icons
  useEffect(() => {
    if (activeUrl && !permanentlyFailedIconUrls.has(activeUrl)) return;
    if ((!name || name.length < 2) && (!itemId || itemId <= 0)) return;

    if (dynamicIconCache.has(cacheKey) && !permanentlyFailedIconUrls.has(dynamicIconCache.get(cacheKey)!)) {
      setDynamicIcon(dynamicIconCache.get(cacheKey)!);
      return;
    }
    if (dynamicIconCache.has(nameCacheKey) && !permanentlyFailedIconUrls.has(dynamicIconCache.get(nameCacheKey)!)) {
      setDynamicIcon(dynamicIconCache.get(nameCacheKey)!);
      return;
    }

    if (pendingIconRequests.has(cacheKey) || pendingIconRequests.has(nameCacheKey)) return;
    pendingIconRequests.add(cacheKey);
    pendingIconRequests.add(nameCacheKey);

    let isMounted = true;
    const resolveAsync = async () => {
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
                if (isMounted) {
                  setDynamicIcon(itemObj.icon);
                  setActiveUrl(itemObj.icon);
                }
                return;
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
                if (isMounted) {
                  setDynamicIcon(searchObj.item.icon);
                  setActiveUrl(searchObj.item.icon);
                }
                return;
              }
            }
          } catch {}
        }

        // 3. GarlandTools client-side text search fallback
        if (name && !name.startsWith('Item #')) {
          const res = await fetch(`https://www.garlandtools.org/api/search.php?text=${encodeURIComponent(name)}&lang=en&type=item`);
          if (res.ok) {
            const list = await res.json();
            if (Array.isArray(list) && list.length > 0) {
              const found = list.find((x: any) => x.obj?.n?.toLowerCase() === name.toLowerCase()) || list[0];
              if (found && found.obj && found.obj.c) {
                const fetchedIcon = `https://www.garlandtools.org/files/icons/item/${found.obj.c}.png`;
                if (!permanentlyFailedIconUrls.has(fetchedIcon)) {
                  dynamicIconCache.set(cacheKey, fetchedIcon);
                  dynamicIconCache.set(nameCacheKey, fetchedIcon);
                  if (isMounted) {
                    setDynamicIcon(fetchedIcon);
                    setActiveUrl(fetchedIcon);
                  }
                }
              }
            }
          }
        }
      } catch (e) {
        // Silently fail to SVG fallback
      } finally {
        pendingIconRequests.delete(cacheKey);
        pendingIconRequests.delete(nameCacheKey);
      }
    };

    resolveAsync();
    return () => {
      isMounted = false;
    };
  }, [activeUrl, name, itemId, cacheKey, nameCacheKey]);

  const handleImageError = () => {
    const failingUrl = activeUrl || dynamicIcon;
    if (failingUrl) {
      permanentlyFailedIconUrls.add(failingUrl);
    }
    
    if (failingUrl && !triedAltCdn) {
      const altUrl = getAlternateCdnUrl(failingUrl);
      if (altUrl && altUrl !== failingUrl && !permanentlyFailedIconUrls.has(altUrl)) {
        setTriedAltCdn(true);
        setActiveUrl(altUrl);
        return;
      }
    }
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

    // Weapons (Ranged / Melee / Magic)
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
      n.includes('halberd')
    ) {
      return {
        icon: <Swords className="w-1/2 h-1/2 text-amber-400" />,
        bg: 'from-amber-950/80 to-slate-900',
        border: 'border-amber-500/40',
        badgeText: n.includes('spear') || n.includes('lance') ? 'LANCE' : n.includes('axe') ? 'AXE' : 'WEAPON',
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
    if (cat === 'Materia & Catalyst' || n.includes('materia') || n.includes('cluster') || n.includes('crystal')) {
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
          className="w-full h-full rounded-xl object-cover bg-[#0A0A0C] border border-[#272734] shadow-sm p-0.5"
          referrerPolicy="no-referrer"
          loading="lazy"
        />
      ) : (
        (() => {
          const fallback = getSlotFallback();
          return (
            <div
              className={`w-full h-full rounded-xl bg-gradient-to-br ${fallback.bg} border ${fallback.border} shadow-sm flex flex-col items-center justify-center p-1 relative overflow-hidden select-none`}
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
