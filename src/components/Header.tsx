import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  UserCheck,
  Minus,
  Square,
  Copy,
  X,
  ArrowUpCircle,
  Search,
  Crown,
  Menu,
  ArrowUpRight,
  Loader2,
  Database,
  Package,
} from 'lucide-react';
import {
  FFXIVItem,
  InventoryLocationFilter,
  InventorySlot,
  LodestoneCharacter,
} from '../types/ffxiv';
import { AppReleaseInfo, normalizeUpdaterState } from '../services/updateService';
import { formatJobName } from '../utils/jobHelper';
import { getStorageContainersMeta, loadRetainerNames } from '../services/storageService';
import { searchFFXIVItemsOnline } from '../services/ffxivApiService';
import { shouldShowItemLevel } from '../utils/itemClassificationHelper';
import { prewarmItemInspector } from '../utils/itemInspectorPrewarm';
import { apiFetchWithTimeout } from '../services/apiConfig';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { inferDataCenterForWorld } from '../services/universalisService';

interface HeaderProps {
  character: LodestoneCharacter;
  inventory?: InventorySlot[];
  equippedTitle?: string;
  onNavigateToTitles?: () => void;
  onNavigateToGear?: () => void;
  onNavigateToInventory?: () => void;
  onNavigateToGlamour?: () => void;
  onSelectLocation?: (loc: InventoryLocationFilter) => void;
  onQuickJumpSlot?: (slot: InventorySlot) => void;
  onSelectItem?: (item: FFXIVItem, slot: InventorySlot | null, fromItemLookup?: boolean) => void;
  onOpenShareCard?: () => void;
  onOpenItemLookup?: () => void;
  releaseInfo?: AppReleaseInfo | null;
  updaterStatus?: ElectronUpdaterStatus | null;
  onOpenUpdateModal?: () => void;
  isMobileNavOpen?: boolean;
  onToggleMobileNav?: () => void;
  onCloseMobileNav?: () => void;
}

interface ArmorBorderAccent {
  primaryHex: string;
  accentHex: string;
}

const DEFAULT_ARMOR_BORDER_ACCENT: ArmorBorderAccent = {
  primaryHex: '#94743b',
  accentHex: '#475569',
};

const PROXY_ELIGIBLE_IMAGE_HOSTS = new Set([
  'img2.finalfantasyxiv.com',
  'lds-img.finalfantasyxiv.com',
  'img.finalfantasyxiv.com',
  'xivapi.com',
  'v2.xivapi.com',
]);

function clampColorChannel(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function ensureAccentVisibility(rgb: [number, number, number]): [number, number, number] {
  const lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  if (lum >= 64) return rgb;
  const boost = 64 / Math.max(lum, 24);
  return [
    clampColorChannel(rgb[0] * boost),
    clampColorChannel(rgb[1] * boost),
    clampColorChannel(rgb[2] * boost),
  ];
}

function rgbToHex(rgb: [number, number, number]): string {
  const hex = rgb
    .map((ch) => clampColorChannel(ch).toString(16).padStart(2, '0'))
    .join('');
  return `#${hex}`;
}

async function loadCorsSafeImageElement(imageUrl: string): Promise<HTMLImageElement> {
  const loadFromSrc = (src: string, withCorsAttr: boolean): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      if (withCorsAttr) {
        img.crossOrigin = 'anonymous';
      }
      img.referrerPolicy = 'no-referrer';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to decode portrait image (${src.slice(0, 64)})`));
      img.src = src;
    });

  if (
    imageUrl.startsWith('data:') ||
    imageUrl.startsWith('blob:') ||
    imageUrl.startsWith('/') ||
    imageUrl.startsWith('./')
  ) {
    return loadFromSrc(imageUrl, false);
  }

  let useProxy = false;
  try {
    const parsed = new URL(imageUrl);
    useProxy = PROXY_ELIGIBLE_IMAGE_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    useProxy = false;
  }

  if (useProxy) {
    const proxyRes = await apiFetchWithTimeout(
      `/api/character/avatar-proxy?url=${encodeURIComponent(imageUrl)}`,
      {},
      6000
    );
    if (!proxyRes.ok) {
      throw new Error(`CORS proxy returned HTTP ${proxyRes.status}`);
    }
    const blob = await proxyRes.blob();
    const objectUrl = URL.createObjectURL(blob);
    try {
      return await loadFromSrc(objectUrl, true);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  // Non-Lodestone URL: try CORS-enabled fetch first, then anonymous img loader
  const directRes = await fetch(imageUrl, { mode: 'cors', credentials: 'omit' });
  if (!directRes.ok) {
    throw new Error(`Portrait fetch returned HTTP ${directRes.status}`);
  }
  const blob = await directRes.blob();
  const objectUrl = URL.createObjectURL(blob);
  try {
    return await loadFromSrc(objectUrl, true);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function sampleArmorAccentColors(imageUrl: string): Promise<ArmorBorderAccent> {
  if (!imageUrl || typeof document === 'undefined') {
    throw new Error('Missing portrait URL or document context');
  }

  const img = await loadCorsSafeImageElement(imageUrl);
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  if (width < 8 || height < 8) {
    throw new Error(`Portrait dimensions too small (${width}x${height})`);
  }

  // Crop to central lower torso region, avoiding face/head (top) and outer background edges
  const sx = Math.floor(width * 0.3);
  const sy = Math.floor(height * 0.38);
  const sw = Math.max(4, Math.floor(width * 0.4));
  const sh = Math.max(4, Math.floor(height * 0.28));

  const sampleSize = 40;
  const canvas = document.createElement('canvas');
  canvas.width = sampleSize;
  canvas.height = sampleSize;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sampleSize, sampleSize);
  const pixels = ctx.getImageData(0, 0, sampleSize, sampleSize).data;

  const buckets = new Map<
    string,
    { rSum: number; gSum: number; bSum: number; weightSum: number }
  >();
  let validPixelCount = 0;

  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const a = pixels[i + 3];
    if (a < 180) continue;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const sat = max > 0 ? delta / max : 0;

    // Filter out low-luminance/black background and neutral grayish pixels
    if (lum < 30 || max < 40) continue;
    if (delta < 16 || sat < 0.15) continue;
    if (lum > 238 && sat < 0.25) continue;

    validPixelCount += 1;
    const weight = 1 + sat * 1.5;
    const key = `${Math.floor(r / 24)}_${Math.floor(g / 24)}_${Math.floor(b / 24)}`;
    const entry = buckets.get(key) || { rSum: 0, gSum: 0, bSum: 0, weightSum: 0 };
    entry.rSum += r * weight;
    entry.gSum += g * weight;
    entry.bSum += b * weight;
    entry.weightSum += weight;
    buckets.set(key, entry);
  }

  if (validPixelCount < 8 || buckets.size === 0) {
    throw new Error(`No non-black/non-gray torso armor pixels found (${validPixelCount} matched)`);
  }

  const sorted = Array.from(buckets.values())
    .map((entry) => ({
      rgb: [
        entry.rSum / entry.weightSum,
        entry.gSum / entry.weightSum,
        entry.bSum / entry.weightSum,
      ] as [number, number, number],
      weight: entry.weightSum,
    }))
    .sort((a, b) => b.weight - a.weight);

  const primaryRaw = sorted[0].rgb;
  const primary = ensureAccentVisibility(primaryRaw);

  const distinctCandidate =
    sorted.slice(1).find((candidate) => {
      const dr = candidate.rgb[0] - primaryRaw[0];
      const dg = candidate.rgb[1] - primaryRaw[1];
      const db = candidate.rgb[2] - primaryRaw[2];
      return Math.hypot(dr, dg, db) >= 44;
    }) ||
    sorted.slice(1).find((candidate) => {
      const dr = candidate.rgb[0] - primaryRaw[0];
      const dg = candidate.rgb[1] - primaryRaw[1];
      const db = candidate.rgb[2] - primaryRaw[2];
      return Math.hypot(dr, dg, db) >= 22;
    });

  const accent: [number, number, number] = distinctCandidate
    ? ensureAccentVisibility(distinctCandidate.rgb)
    : [
        clampColorChannel(primary[0] * 0.78 + 24),
        clampColorChannel(primary[1] * 0.78 + 24),
        clampColorChannel(primary[2] * 0.78 + 24),
      ];

  return {
    primaryHex: rgbToHex(primary),
    accentHex: rgbToHex(accent),
  };
}

export const Header: React.FC<HeaderProps> = ({
  character,
  inventory = [],
  equippedTitle,
  onNavigateToTitles,
  onNavigateToGear,
  onNavigateToInventory,
  onNavigateToGlamour,
  onSelectLocation,
  onQuickJumpSlot,
  onSelectItem,
  onOpenShareCard,
  onOpenItemLookup,
  releaseInfo,
  updaterStatus,
  onOpenUpdateModal,
  isMobileNavOpen = false,
  onToggleMobileNav,
  onCloseMobileNav,
}) => {
  const [isMaximized, setIsMaximized] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const isElectron = typeof window !== 'undefined' && Boolean((window as any).electronAPI?.isElectron);

  // Global Unified Search State (In Your Storage + Live XIVAPI v2 Catalog)
  const [quickSearch, setQuickSearch] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [catalogResults, setCatalogResults] = useState<FFXIVItem[]>([]);
  const [isSearchingCatalog, setIsSearchingCatalog] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const prewarmTimerRef = useRef<number | null>(null);
  const [armorBorderAccent, setArmorBorderAccent] = useState<ArmorBorderAccent | null>(null);

  const portraitUrl = (character?.portrait || character?.avatar || '').trim();

  useEffect(() => {
    let cancelled = false;
    if (!portraitUrl) {
      setArmorBorderAccent(null);
      return;
    }

    sampleArmorAccentColors(portraitUrl)
      .then((accent) => {
        if (cancelled) return;
        setArmorBorderAccent(accent);
        console.log('[ArmorBorder] sampled:', accent.primaryHex, accent.accentHex);
      })
      .catch((err) => {
        if (cancelled) return;
        setArmorBorderAccent(null);
        console.warn('[ArmorBorder] sampling failed:', err instanceof Error ? err.message : String(err));
      });

    return () => {
      cancelled = true;
    };
  }, [portraitUrl]);

  useEffect(() => {
    if (isElectron && (window as any).electronAPI?.isMaximized) {
      (window as any).electronAPI.isMaximized().then((max: boolean) => {
        setIsMaximized(max);
      });
    }

    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [isElectron]);

  // Close quick-jump dropdown on outside click
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  const { retainerItems } = useMemo(
    () => getStorageContainersMeta(inventory),
    [inventory]
  );

  const savedRetainerNames = useMemo(() => loadRetainerNames(), [inventory]);

  const locationLabelMap = useMemo(() => {
    const map: Record<string, string> = {
      inventory_1: 'Bag 1',
      inventory_2: 'Bag 2',
      inventory_3: 'Bag 3',
      inventory_4: 'Bag 4',
      saddlebag: 'Chocobo Saddlebag',
      armory_chest: 'Armoury Chest',
      glamour_dresser: 'Glamour Dresser',
      armoire: 'Armoire',
      fc_chest: 'Free Company Chest',
    };
    Object.entries(savedRetainerNames).forEach(([k, v]) => {
      if (k.startsWith('retainer_') && typeof v === 'string' && v.trim()) {
        map[k] = v.trim();
      }
    });
    retainerItems.forEach((r) => {
      if (r.label) map[r.id] = r.label;
    });
    return map;
  }, [savedRetainerNames, retainerItems]);

  const quickSearchResults = useMemo(() => {
    const q = quickSearch.trim().toLowerCase();
    if (!q) {
      return {
        matches: [] as { slot: InventorySlot; containerLabel: string; slotTag: string; score: number }[],
        totalCount: 0,
        containerCount: 0,
      };
    }

    const allMatches: { slot: InventorySlot; containerLabel: string; slotTag: string; score: number }[] = [];
    const distinctLocs = new Set<string>();

    for (const slot of inventory) {
      if (!slot || !slot.item || !slot.item.name || slot.itemId <= 0 || slot.quantity <= 0) continue;
      const nameLower = slot.item.name.toLowerCase();
      const catLower = (slot.item.category || '').toLowerCase();
      const retName =
        slot.retainerName &&
        !slot.retainerName.includes('Span<') &&
        !slot.retainerName.includes('System.') &&
        slot.retainerName.toLowerCase() !== 'null'
          ? slot.retainerName.trim()
          : '';
      const containerLabel =
        slot.location === 'retainer_equipped'
          ? slot.containerLabel?.trim() ||
            (retName ? `${retName} (Equipped)` : 'Retainer (Equipped)')
          : retName ||
            locationLabelMap[slot.location] ||
            (slot.location.startsWith('retainer_')
              ? `Retainer ${slot.location.replace('retainer_', '')}`
              : slot.location);

      const matchesName = nameLower.includes(q);
      const matchesCat = !matchesName && catLower.includes(q);
      if (!matchesName && !matchesCat) continue;

      let score = 3;
      if (nameLower === q) score = 0;
      else if (nameLower.startsWith(q)) score = 1;
      else if (matchesName) score = 2;

      const slotTag =
        (slot.location === 'armory_chest' || slot.location === 'retainer_equipped') && slot.armorySlot
          ? slot.armorySlot
          : typeof slot.slotIndex === 'number'
            ? `Slot #${slot.slotIndex + 1}`
            : '';

      distinctLocs.add(
        slot.location === 'retainer_equipped' ? slot.retainerId || slot.location : slot.location
      );
      allMatches.push({ slot, containerLabel, slotTag, score });
    }

    allMatches.sort((a, b) => {
      if (a.score !== b.score) return a.score - b.score;
      if (b.slot.quantity !== a.slot.quantity) return b.slot.quantity - a.slot.quantity;
      return a.slot.item.name.localeCompare(b.slot.item.name);
    });

    return {
      matches: allMatches.slice(0, 30),
      totalCount: allMatches.length,
      containerCount: distinctLocs.size,
    };
  }, [quickSearch, inventory, locationLabelMap]);

  useEffect(() => {
    return () => {
      if (prewarmTimerRef.current !== null) {
        window.clearTimeout(prewarmTimerRef.current);
      }
    };
  }, []);

  // Debounced Live XIVAPI v2 Catalog Search when typing >= 2 characters
  useEffect(() => {
    const trimmed = quickSearch.trim();
    if (!isSearchOpen || trimmed.length < 2) {
      setCatalogResults([]);
      setIsSearchingCatalog(false);
      return;
    }

    let cancelled = false;
    setIsSearchingCatalog(true);
    const timer = window.setTimeout(async () => {
      try {
        const results = await searchFFXIVItemsOnline(trimmed);
        if (!cancelled) {
          setCatalogResults(results);
        }
      } catch (err) {
        console.warn('Unified XIVAPI catalog search failed:', err);
      } finally {
        if (!cancelled) {
          setIsSearchingCatalog(false);
        }
      }
    }, 240);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [quickSearch, isSearchOpen]);

  const ownedLookupSets = useMemo(() => {
    const ids = new Set<number>();
    const names = new Set<string>();
    for (const slot of inventory) {
      if (!slot || slot.quantity <= 0) continue;
      if (slot.itemId > 0) ids.add(slot.itemId);
      if (slot.item?.id > 0) ids.add(slot.item.id);
      const rawName = (slot.item?.name || '').replace(/\s*\(hq\)\s*$/i, '').trim().toLowerCase();
      if (rawName) names.add(rawName);
    }
    return { ids, names };
  }, [inventory]);

  const unownedCatalogResults = useMemo(() => {
    if (quickSearch.trim().length < 2) return [];
    return catalogResults
      .filter((item) => {
        if (!item || !item.name) return false;
        if (item.id > 0 && ownedLookupSets.ids.has(item.id)) return false;
        const cleanName = item.name.replace(/\s*\(hq\)\s*$/i, '').trim().toLowerCase();
        if (cleanName && ownedLookupSets.names.has(cleanName)) return false;
        return true;
      })
      .slice(0, 20);
  }, [catalogResults, ownedLookupSets, quickSearch]);

  const handleInspectOwnedResult = (slot: InventorySlot) => {
    setIsSearchOpen(false);
    onCloseMobileNav?.();
    onSelectItem?.(slot.item, slot, false);
  };

  const handleInspectCatalogResult = (item: FFXIVItem) => {
    setIsSearchOpen(false);
    onCloseMobileNav?.();
    onSelectItem?.(item, null, true);
  };

  const schedulePrewarm = (item: FFXIVItem) => {
    if (prewarmTimerRef.current !== null) {
      window.clearTimeout(prewarmTimerRef.current);
    }
    prewarmTimerRef.current = window.setTimeout(() => {
      prewarmItemInspector(item);
    }, 75);
  };

  const cancelPrewarm = () => {
    if (prewarmTimerRef.current !== null) {
      window.clearTimeout(prewarmTimerRef.current);
      prewarmTimerRef.current = null;
    }
  };

  const handleMinimize = () => {
    if (isElectron && (window as any).electronAPI?.minimizeWindow) {
      (window as any).electronAPI.minimizeWindow();
    }
  };

  const handleMaximize = () => {
    if (isElectron && (window as any).electronAPI?.maximizeWindow) {
      (window as any).electronAPI.maximizeWindow();
      setIsMaximized(!isMaximized);
    } else {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    }
  };

  const handleClose = () => {
    if (isElectron && (window as any).electronAPI?.closeWindow) {
      (window as any).electronAPI.closeWindow();
    }
  };

  return (
    <header
      id="app-header"
      className="border-b shrink-0 relative z-40 transition-all duration-200 bg-[#12202E]/95 border-[rgba(148,197,233,0.22)] text-slate-100 backdrop-blur-xl shadow-[0_6px_28px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(148,197,233,0.08)] select-none app-drag-region"
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
    >
      {/* Top Main Navigation & Window Bar - 98px Header Bar with Safe Filigree Clearance */}
      <div
        className="w-full h-[98px] min-h-[98px] px-4 pt-2.5 pb-1.5 flex items-center justify-between gap-4 overflow-visible relative app-drag-region"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        {/* Left Column: App Branding & Badges (cleared from top-left diamond corner filigree) */}
        <div className="flex items-center gap-3 min-w-0 shrink-0 pl-4">
          {onToggleMobileNav && (
            <button
              id="mobile-nav-drawer-toggle"
              type="button"
              onClick={onToggleMobileNav}
              aria-label={isMobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={isMobileNavOpen}
              className="app-no-drag lg:hidden p-1.5 rounded-lg border border-[rgba(148,197,233,0.22)] bg-[#101C28]/95 hover:bg-[#172838] hover:border-cyan-400/50 text-slate-300 hover:text-cyan-200 transition-colors shrink-0 cursor-pointer"
              style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
            >
              {isMobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          )}
          <div
            id="brand-logo"
            className="relative w-[72px] h-[72px] rounded-lg overflow-hidden border border-amber-400/25 bg-[#0D1721] flex items-center justify-center shrink-0"
          >
            <img
              src="./logo.png?v=2"
              alt="Eorzea Loot Ledger"
              className="w-full h-full object-cover block scale-[1.35] brightness-[0.82] contrast-[1.18]"
              referrerPolicy="no-referrer"
              onError={(e) => {
                const img = e.currentTarget;
                if (!img.dataset.fallbackApplied) {
                  img.dataset.fallbackApplied = '1';
                  img.src = './icon.png?v=2';
                }
              }}
            />
            {/* Centered Internal Aetheryte Crystal Glow Overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 m-auto w-11 h-14 rounded-full bg-[radial-gradient(circle,rgba(125,211,252,0.85)_0%,rgba(56,189,248,0.45)_45%,transparent_75%)] blur-[5px] mix-blend-screen animate-aether-crystal-glow"
            />
          </div>
          <div className="h-[72px] flex flex-col justify-center gap-0.5 min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="font-display text-[22px] lg:text-[26px] font-bold tracking-wider leading-none bg-gradient-to-r from-cyan-300 via-slate-100 to-amber-300 bg-clip-text text-transparent whitespace-nowrap">
                Eorzea Loot Ledger
              </h1>
              {(() => {
                const uState = normalizeUpdaterState(updaterStatus?.status);
                const showHeaderUpdate =
                  Boolean(releaseInfo?.hasUpdate) ||
                  uState === 'available' ||
                  uState === 'progress' ||
                  uState === 'downloaded';
                if (!showHeaderUpdate || !onOpenUpdateModal) return null;
                const uVer = String(updaterStatus?.version || releaseInfo?.version || '')
                  .replace(/^v/i, '')
                  .trim();
                const uPct = Math.max(
                  0,
                  Math.min(100, Math.round(Number(updaterStatus?.percent ?? updaterStatus?.progress ?? 0)))
                );
                return (
                  <button
                    id="header-update-available-btn"
                    type="button"
                    onClick={onOpenUpdateModal}
                    className={`app-no-drag inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold transition-all cursor-pointer flex-shrink-0 ${
                      uState === 'downloaded'
                        ? 'bg-teal-500/20 hover:bg-teal-500/30 text-teal-200 border border-teal-400/60 shadow-[0_0_10px_rgba(45,212,191,0.3)]'
                        : uState === 'progress'
                        ? 'bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border border-cyan-400/60 shadow-[0_0_10px_rgba(34,211,238,0.25)]'
                        : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/60 shadow-[0_0_10px_rgba(251,191,36,0.3)]'
                    }`}
                    style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
                    title={
                      uState === 'downloaded'
                        ? `Update v${uVer} downloaded! Click to restart and install.`
                        : uState === 'progress'
                        ? `Downloading update (${uPct}%). Click to view progress.`
                        : `Update v${uVer} is available! Click to view patch notes & update.`
                    }
                  >
                    <ArrowUpCircle
                      className={`w-3 h-3 ${
                        uState === 'downloaded'
                          ? 'text-teal-300'
                          : uState === 'progress'
                          ? 'text-cyan-300'
                          : 'text-amber-300'
                      }`}
                    />
                    <span className="hidden xl:inline">
                      {uState === 'downloaded'
                        ? 'Restart'
                        : uState === 'progress'
                        ? `${uPct}%`
                        : 'Update'}
                    </span>
                    <span className="font-sans">
                      {uState === 'progress' ? `${uPct}%` : uVer ? `v${uVer}` : ''}
                    </span>
                  </button>
                );
              })()}
            </div>
            <p className="font-sans text-[13px] font-medium text-slate-400 leading-snug hidden lg:block truncate">
              FFXIV Loot, Utility & Lodestone Inventory Tracker
            </p>
          </div>
        </div>

        {/* Center Column: Unified Global Search Bar (Owned Storage + Live XIVAPI v2 Catalog) */}
        <div className="flex-1 flex items-center justify-center min-w-[180px] max-w-[540px]">
          <div
            ref={searchBoxRef}
            className="app-no-drag relative w-full"
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          >
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none shrink-0" />
              <input
                ref={searchInputRef}
                id="header-global-quick-find"
                type="text"
                value={quickSearch}
                onChange={(e) => {
                  setQuickSearch(e.target.value);
                  setIsSearchOpen(e.target.value.trim().length > 0);
                }}
                onFocus={() => {
                  if (quickSearch.trim().length > 0) setIsSearchOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    if (isSearchOpen) {
                      setIsSearchOpen(false);
                    } else if (quickSearch) {
                      setQuickSearch('');
                    }
                    searchInputRef.current?.blur();
                  } else if (e.key === 'Enter') {
                    if (quickSearchResults.matches.length > 0) {
                      e.preventDefault();
                      handleInspectOwnedResult(quickSearchResults.matches[0].slot);
                    } else if (unownedCatalogResults.length > 0) {
                      e.preventDefault();
                      handleInspectCatalogResult(unownedCatalogResults[0]);
                    }
                  }
                }}
                placeholder="Search all items"
                aria-label="Search all items"
                className="w-full h-10 pl-10 pr-9 rounded-full text-xs sm:text-[13px] bg-[#101C28]/95 border border-[rgba(148,197,233,0.25)] text-slate-100 placeholder:text-slate-400/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_2px_10px_rgba(0,0,0,0.28)] backdrop-blur-md focus:outline-none focus:border-cyan-400/70 focus:ring-1 focus:ring-cyan-400/30 transition-all select-text"
              />
              {isSearchingCatalog ? (
                <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin absolute right-8 top-1/2 -translate-y-1/2 pointer-events-none" />
              ) : null}
              {quickSearch && (
                <button
                  type="button"
                  aria-label="Clear global item search"
                  onClick={() => {
                    setQuickSearch('');
                    setIsSearchOpen(false);
                    setCatalogResults([]);
                    searchInputRef.current?.focus();
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Unified 2-Section Dropdown: In Your Storage + FFXIV Item Database (Unowned / Catalog) */}
            {isSearchOpen && quickSearch.trim().length > 0 && (
              <div
                role="listbox"
                aria-label="Unified storage and FFXIV item database search results"
                className="absolute left-1/2 -translate-x-1/2 w-[min(560px,calc(100vw-2rem))] min-w-[420px] top-full mt-2 z-50 rounded-xl border border-cyan-500/45 bg-[#12202E]/98 backdrop-blur-xl shadow-[0_18px_48px_rgba(0,0,0,0.8)] overflow-hidden"
              >
                <div className="px-3.5 py-2 border-b border-[rgba(148,197,233,0.18)] bg-[#101C28] flex items-center justify-between text-[10.5px] font-medium text-slate-400">
                  <span>
                    {quickSearchResults.totalCount} in storage
                    {quickSearch.trim().length >= 2 && (
                      <>
                        {' • '}
                        {isSearchingCatalog && unownedCatalogResults.length === 0
                          ? 'searching XIVAPI v2...'
                          : `${unownedCatalogResults.length} in FFXIV catalog`}
                      </>
                    )}
                  </span>
                  <span className="font-sans text-slate-400">Click to open Item Details</span>
                </div>

                <div className="max-h-[430px] overflow-y-auto themed-select-scroll">
                  {/* Section 1: In Your Storage */}
                  <div>
                    <div className="sticky top-0 z-10 px-3.5 py-1.5 bg-[#0F1B27]/95 backdrop-blur-md border-b border-[rgba(148,197,233,0.16)] flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider uppercase text-emerald-300">
                        <Package className="w-3 h-3 text-emerald-400" />
                        In Your Storage
                      </span>
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] font-sans font-semibold tabular-nums bg-emerald-500/15 text-emerald-200 border border-emerald-400/35">
                        {quickSearchResults.totalCount}
                      </span>
                    </div>

                    {quickSearchResults.matches.length > 0 ? (
                      <div className="divide-y divide-slate-800/45">
                        {quickSearchResults.matches.map(({ slot, containerLabel, slotTag }) => {
                          const isRetainerEquipped = slot.location === 'retainer_equipped';
                          const isRetainer = slot.location.startsWith('retainer_') && !isRetainerEquipped;
                          const isGlamour = slot.location === 'glamour_dresser' || slot.location === 'armoire';
                          const locBadgeClass = isRetainerEquipped
                            ? 'bg-violet-500/15 text-violet-200 border-violet-400/35'
                            : isRetainer
                            ? 'bg-amber-500/15 text-amber-200 border-amber-400/35'
                            : isGlamour
                            ? 'bg-rose-500/15 text-rose-200 border-rose-400/35'
                            : 'bg-sky-500/15 text-sky-200 border-sky-400/35';
                          return (
                            <button
                              key={`qf-${slot.id}`}
                              type="button"
                              role="option"
                              aria-selected={false}
                              onMouseEnter={() => schedulePrewarm(slot.item)}
                              onMouseLeave={cancelPrewarm}
                              onClick={() => handleInspectOwnedResult(slot)}
                              className="w-full px-3 py-2 flex items-center gap-3 text-left hover:bg-cyan-500/12 transition-colors cursor-pointer group"
                            >
                              <div className="w-9 h-9 shrink-0 rounded-lg overflow-hidden border border-emerald-400/60 bg-[#0F1B26]">
                                <FFXIVItemIcon
                                  icon={slot.item.icon}
                                  name={slot.item.name}
                                  itemId={slot.itemId}
                                  category={slot.item.category}
                                  isHQ={slot.isHQ}
                                  showHQBadge={false}
                                  flush
                                  sizeClassName="w-full h-full"
                                  roundedClassName="rounded-none"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="text-xs font-semibold text-slate-100 group-hover:text-cyan-200 truncate">
                                    {slot.item.name}
                                  </span>
                                  {slot.isHQ && (
                                    <span className="px-1 py-0 rounded bg-emerald-950/90 text-emerald-200 border border-emerald-400/60 text-[9px] font-bold font-sans shrink-0">
                                      HQ
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 text-[10.5px] mt-0.5 min-w-0">
                                  <span
                                    className={`inline-flex items-center px-1.5 py-[0.5px] rounded border font-medium truncate ${locBadgeClass}`}
                                  >
                                    {containerLabel}
                                    {slotTag ? ` • ${slotTag}` : ''}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="px-2 py-0.5 rounded-md bg-[#101C28] border border-[rgba(148,197,233,0.24)] text-[11px] font-sans font-bold text-amber-300 tabular-nums">
                                  ×{slot.quantity.toLocaleString()}
                                </span>
                                <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-300 transition-colors" />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="px-3.5 py-3 text-xs text-slate-400">
                        No matching items currently in your synced storage.
                      </div>
                    )}
                  </div>

                  {/* Section 2: FFXIV Item Database (Unowned / Catalog) */}
                  <div className="border-t border-[rgba(148,197,233,0.2)]">
                    <div className="sticky top-0 z-10 px-3.5 py-1.5 bg-[#0F1B27]/95 backdrop-blur-md border-b border-[rgba(148,197,233,0.16)] flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold tracking-wider uppercase text-cyan-300">
                        <Database className="w-3 h-3 text-cyan-400" />
                        FFXIV Item Database (Unowned / Catalog)
                      </span>
                      {isSearchingCatalog ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-cyan-300">
                          <Loader2 className="w-3 h-3 animate-spin" />
                          Searching
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] font-sans font-semibold tabular-nums bg-cyan-500/15 text-cyan-200 border border-cyan-400/35">
                          {unownedCatalogResults.length}
                        </span>
                      )}
                    </div>

                    {quickSearch.trim().length < 2 ? (
                      <div className="px-3.5 py-3 text-xs text-slate-400">
                        Type at least 2 characters to search the live XIVAPI v2 item database.
                      </div>
                    ) : isSearchingCatalog && unownedCatalogResults.length === 0 ? (
                      <div className="px-3.5 py-4 flex items-center justify-center gap-2 text-xs text-slate-300">
                        <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                        <span>Searching XIVAPI v2 database...</span>
                      </div>
                    ) : unownedCatalogResults.length > 0 ? (
                      <div className="divide-y divide-slate-800/45">
                        {unownedCatalogResults.map((item) => {
                          const showIlvl = shouldShowItemLevel(
                            item.itemLevel,
                            item.category,
                            item.name,
                            item.equipLevel,
                            item.description
                          );
                          const catLabel =
                            item.uiCategory && item.uiCategory !== item.category
                              ? `${item.category} • ${item.uiCategory}`
                              : item.category;
                          return (
                            <button
                              key={`cat-${item.id}`}
                              type="button"
                              role="option"
                              aria-selected={false}
                              onMouseEnter={() => schedulePrewarm(item)}
                              onMouseLeave={cancelPrewarm}
                              onClick={() => handleInspectCatalogResult(item)}
                              className="w-full px-3 py-2 flex items-center gap-3 text-left hover:bg-cyan-500/12 transition-colors cursor-pointer group"
                            >
                              <div className="w-9 h-9 shrink-0 rounded-lg overflow-hidden border border-sky-400/55 bg-[#0F1B26]">
                                <FFXIVItemIcon
                                  icon={item.icon}
                                  name={item.name}
                                  itemId={item.id}
                                  category={item.category}
                                  showHQBadge={false}
                                  flush
                                  sizeClassName="w-full h-full"
                                  roundedClassName="rounded-none"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="text-xs font-semibold text-slate-100 group-hover:text-cyan-200 truncate">
                                    {item.name}
                                  </span>
                                  {showIlvl && (
                                    <span className="px-1.5 py-[0.5px] rounded bg-sky-950/80 text-sky-200 border border-sky-400/45 text-[9.5px] font-sans font-semibold shrink-0">
                                      iLvl {item.itemLevel}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10.5px] text-slate-400 truncate mt-0.5">
                                  {catLabel}
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="text-[10px] font-medium text-cyan-300/80 group-hover:text-cyan-200">
                                  Inspect
                                </span>
                                <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-300 transition-colors" />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="px-3.5 py-3 text-xs text-slate-400">
                        No unowned catalog items matched &ldquo;{quickSearch.trim()}&rdquo;.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Character Nameplate & Window Controls (shrink-0, vertically centered inside 98px header) */}
        <div className="flex items-center justify-end gap-2.5 shrink-0 pr-1">
          {/* Flush Recessed Header Character Card */}
          {(() => {
            const hasCharacter = Boolean(character?.name && character.name.trim());
            const levelNum = Number(character.activeJob?.level);
            const jobText = character.activeJob?.name
              ? `${levelNum > 0 ? `Level ${Math.floor(levelNum)} ` : ''}${formatJobName(character.activeJob.name)}`
              : 'Adventurer';
            const displayDc = inferDataCenterForWorld(character.server) || character.datacenter;
            const serverText = character.server
              ? `${character.server}${displayDc ? ` [${displayDc}]` : ''}`
              : 'Lodestone Synced';

            const activeColors = armorBorderAccent ?? DEFAULT_ARMOR_BORDER_ACCENT;

            return (
              <div
                id="character-sync-btn"
                role={onNavigateToGear ? 'button' : undefined}
                tabIndex={onNavigateToGear ? 0 : undefined}
                onClick={onNavigateToGear}
                onKeyDown={onNavigateToGear ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onNavigateToGear();
                  }
                } : undefined}
                className={`app-no-drag relative p-[1px] rounded-lg shrink-0 transition-all ${
                  onNavigateToGear ? 'cursor-pointer' : ''
                }`}
                style={{
                  WebkitAppRegion: 'no-drag',
                  '--armor-primary': activeColors.primaryHex,
                  '--armor-accent': activeColors.accentHex,
                  backgroundImage:
                    'linear-gradient(135deg, color-mix(in srgb, var(--armor-primary) 68%, transparent), color-mix(in srgb, var(--armor-accent) 55%, transparent))',
                  boxShadow: armorBorderAccent
                    ? '0 0 12px -4px color-mix(in srgb, var(--armor-primary) 38%, transparent)'
                    : undefined,
                } as React.CSSProperties}
                title={onNavigateToGear ? 'View Gear & Upgrades' : undefined}
              >
                <div
                  className={`flex items-center gap-2.5 px-2.5 py-1 rounded-[7px] bg-[#0D1722]/95 text-slate-100 transition-colors ${
                    onNavigateToGear ? 'hover:bg-[#101D2B]' : ''
                  }`}
                  style={{
                    boxShadow:
                      'inset 0 0 0 1px color-mix(in srgb, var(--armor-accent) 26%, transparent), inset 0 1px 2px rgba(0, 0, 0, 0.35)',
                  }}
                >
                  {hasCharacter ? (
                    <>
                      {/* Compact Square Avatar */}
                      <div
                        className="w-9 h-9 shrink-0 rounded-md overflow-hidden border bg-[#07090E] transition-colors"
                        style={{
                          borderColor: 'color-mix(in srgb, var(--armor-primary) 60%, transparent)',
                        }}
                      >
                        <img
                          src={character.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(character.name)}`}
                          alt={character.name}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(character.name)}`;
                          }}
                        />
                      </div>

                      {/* Compact 3-Line Stacked Character Identity */}
                      <div className="text-left flex flex-col justify-center min-w-0 shrink-0">
                        <div className="font-bold text-[13.5px] leading-tight text-white truncate max-w-[190px]">
                          {character.name}
                        </div>
                        <div className="text-[11px] leading-tight font-medium text-slate-200 truncate">
                          {jobText}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] leading-tight text-slate-400 truncate">
                          <span className="truncate">{serverText}</span>
                          {onNavigateToTitles && equippedTitle && (
                            <button
                              id="header-equipped-title-badge"
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onNavigateToTitles();
                              }}
                              onKeyDown={(e) => {
                                e.stopPropagation();
                              }}
                              title={`Equipped Title: ${equippedTitle} — Open Titles & Achievements`}
                              className="hidden 2xl:inline-flex items-center gap-0.5 px-1.5 py-[0.5px] rounded border text-[9px] font-medium transition-colors whitespace-nowrap shrink-0 max-w-[115px] cursor-pointer bg-amber-950/35 border-amber-500/30 text-[#FDE68A] hover:bg-amber-500/20 hover:border-amber-400/50"
                            >
                              <Crown className="w-2.5 h-2.5 shrink-0 text-[#E6CE9A]" />
                              <span className="truncate">{equippedTitle}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Integrated Share Card Button */}
                      {onOpenShareCard && (
                        <button
                          id="header-share-card-btn"
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenShareCard();
                          }}
                          onKeyDown={(e) => {
                            e.stopPropagation();
                          }}
                          title="Generate & export Character Completion Summary Card"
                          className="app-no-drag inline-flex items-center justify-center ml-0.5 px-3 py-1 rounded-md border border-slate-700/70 bg-[#152232]/90 hover:bg-[#1B2C40] hover:border-cyan-400/45 text-xs font-medium text-slate-200 hover:text-cyan-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
                        >
                          Share Card
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <div
                        className="w-9 h-9 rounded-md border bg-cyan-950/40 flex items-center justify-center shrink-0 text-cyan-300 transition-colors"
                        style={{
                          borderColor: 'color-mix(in srgb, var(--armor-primary) 60%, transparent)',
                        }}
                      >
                        <UserCheck className="w-4 h-4" />
                      </div>
                      <div className="text-left min-w-0 pr-1">
                        <div className="font-bold text-[13.5px] text-slate-100 leading-tight">
                          Link Character
                        </div>
                        <div className="text-[11px] leading-tight text-slate-400 truncate">
                          Sync Lodestone or Dalamud
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Desktop / Window Controls */}
          <div
            id="app-window-controls"
            className="flex items-center shrink-0 h-9 rounded-lg overflow-hidden app-no-drag border border-[rgba(148,197,233,0.2)] bg-[#101C28]/90 select-none"
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          >
            {/* Minimize */}
            <button
              id="titlebar-minimize-btn"
              onClick={handleMinimize}
              className="app-no-drag w-9 h-full flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 active:bg-slate-700/80 transition-colors cursor-pointer"
              style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
              title="Minimize Window"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            {/* Maximize / Restore */}
            <button
              id="titlebar-maximize-btn"
              onClick={handleMaximize}
              className="app-no-drag w-9 h-full flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 active:bg-slate-700/80 transition-colors border-l border-slate-800/60 cursor-pointer"
              style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
              title={isMaximized || isFullscreen ? 'Restore Window' : 'Maximize Window'}
            >
              {isMaximized || isFullscreen ? (
                <Copy className="w-3 h-3 rotate-180" />
              ) : (
                <Square className="w-3 h-3" />
              )}
            </button>

            {/* Close / Exit */}
            <button
              id="titlebar-close-btn"
              onClick={handleClose}
              className="app-no-drag w-9 h-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-red-600 active:bg-red-700 transition-colors border-l border-slate-800/60 group cursor-pointer"
              style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
              title="Close Application"
            >
              <X className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
