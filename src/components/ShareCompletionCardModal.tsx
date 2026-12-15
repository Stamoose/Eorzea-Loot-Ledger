import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  Check,
  Copy,
  Download,
  Layers,
  ListChecks,
  Shield,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { InventorySlot, LodestoneCharacter } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import { SyncedQuestState } from '../utils/completionistProgressManager';
import { SyncedCurrencyBalances } from '../utils/currencyTracker';
import { MODAL_GLOW_PRESETS, ModalGlowTone } from '../utils/modalThemeGlow';
import {
  fetchMasterTitleCatalog,
  getTitleCharacterProfileKey,
  loadCachedTitleCatalog,
} from '../services/titleService';
import {
  fetchMasterAchievementCatalog,
  loadCachedAchievementCatalog,
} from '../services/achievementService';
import {
  loadCachedCompendiumCatalog,
  loadAllCachedDutyLoot,
  setCachedCategoryCollectibles,
} from '../utils/compendiumDb';
import {
  DEFAULT_SUMMARY_CARD_OPTIONS,
  MAX_PINNED_SUMMARY_CATEGORIES,
  SUMMARY_CARD_DIMENSIONS,
  SUMMARY_CARD_PRESET_ORDER,
  SUMMARY_CARD_THEMES,
  SUMMARY_DOMAIN_GROUPS,
  SummaryCardAspectRatio,
  SummaryCardOptions,
  SummaryCategoryId,
  SummaryCategoryMetric,
  buildCardExportFileBaseName,
  computeCharacterSummaryMetrics,
  computeOverallCompletionFromCategories,
  fetchFfxivCollectCharacterSummary,
  hexToHsl,
  hslToHex,
  loadBrandLogoImage,
  loadCharacterSummaryCardOptions,
  loadCorsSafeAvatarImage,
  normalizeHexColor,
  pickTop6SummaryCategories,
  renderCompletionSummaryCardToCanvas,
  saveCharacterSummaryCardOptions,
} from '../utils/characterSummaryCard';

interface ShareCompletionCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  character: LodestoneCharacter;
  inventory: InventorySlot[];
  syncedCurrencies?: SyncedCurrencyBalances | null;
  syncedUnlocks?: SyncedCharacterUnlocks | null;
  syncedQuestState?: SyncedQuestState | null;
  appVersion: string;
  isDarkMode?: boolean;
}

function resolveModalGlowTone(options: SummaryCardOptions): ModalGlowTone {
  switch (options.theme) {
    case 'cyan':
      return 'cyan';
    case 'emerald':
      return 'emerald';
    case 'gold':
      return 'amber';
    case 'crimson':
      return 'rose';
    case 'violet':
      return 'purple';
    case 'cobalt':
      return 'sky';
    case 'custom': {
      const { h } = hexToHsl(options.customAccentHex);
      if (h < 18 || h >= 340) return 'rose';
      if (h < 42) return 'orange';
      if (h < 68) return 'amber';
      if (h < 110) return 'lime';
      if (h < 160) return 'emerald';
      if (h < 182) return 'teal';
      if (h < 204) return 'cyan';
      if (h < 235) return 'sky';
      if (h < 262) return 'indigo';
      if (h < 296) return 'purple';
      return 'fuchsia';
    }
    default:
      return 'cyan';
  }
}

interface CircularHueRingProps {
  hue: number;
  hex: string;
  isCustomActive: boolean;
  onSelectHue: (hue: number) => void;
  onSelectHex: (hex: string) => void;
}

const CircularHueRing: React.FC<CircularHueRingProps> = ({
  hue,
  hex,
  isCustomActive,
  onSelectHue,
  onSelectHex,
}) => {
  const ringRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const updateHueFromClientCoords = useCallback(
    (clientX: number, clientY: number) => {
      const el = ringRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      if (Math.hypot(dx, dy) < 4) return;
      // 0° at top (12 o'clock), increasing clockwise matching conic-gradient(from 0deg)
      const deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
      const normalized = (Math.round(deg) + 360) % 360;
      onSelectHue(normalized);
    },
    [onSelectHue]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      draggingRef.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture unsupported
      }
      updateHueFromClientCoords(e.clientX, e.clientY);
    },
    [updateHueFromClientCoords]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return;
      updateHueFromClientCoords(e.clientX, e.clientY);
    },
    [updateHueFromClientCoords]
  );

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        onSelectHue((hue + 5) % 360);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        onSelectHue((hue - 5 + 360) % 360);
      }
    },
    [hue, onSelectHue]
  );

  // Outer size = 84px, inner cutout = 56px -> track radius = (42 + 28)/2 = 35px
  const rad = (hue * Math.PI) / 180;
  const ringRadius = 35;
  const center = 42;
  const thumbX = center + ringRadius * Math.sin(rad);
  const thumbY = center - ringRadius * Math.cos(rad);
  const huePreviewHex = hslToHex(hue, 88, 56);

  return (
    <div className="pt-2 border-t border-slate-800/80 flex items-center gap-3">
      <div
        ref={ringRef}
        id="share-card-hue-ring"
        role="slider"
        tabIndex={0}
        aria-label="Custom Accent Hue Ring"
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={hue}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className={`relative w-[84px] h-[84px] rounded-full shrink-0 cursor-crosshair select-none touch-none focus:outline-none focus:ring-2 focus:ring-cyan-400/70 ${
          isCustomActive
            ? 'shadow-[0_0_16px_rgba(255,255,255,0.12)] ring-1 ring-white/25'
            : 'opacity-90 hover:opacity-100'
        }`}
        style={{
          background:
            'conic-gradient(from 0deg, hsl(0,90%,56%), hsl(60,90%,56%), hsl(120,90%,56%), hsl(180,90%,56%), hsl(240,90%,56%), hsl(300,90%,56%), hsl(360,90%,56%))',
        }}
      >
        {/* Inner dark cutout */}
        <div className="absolute inset-[14px] rounded-full bg-[#080D17] border border-slate-700/70 flex flex-col items-center justify-center pointer-events-none">
          <span
            className="w-3.5 h-3.5 rounded-full border border-white/40 mb-0.5"
            style={{ backgroundColor: hex }}
          />
          <span className="text-[10px] font-mono font-bold tabular-nums text-slate-200 leading-none">
            {hue}°
          </span>
        </div>

        {/* Draggable circular thumb */}
        <span
          aria-hidden="true"
          className="absolute w-4 h-4 -ml-2 -mt-2 rounded-full border-2 border-white shadow-[0_0_8px_rgba(0,0,0,0.85)] pointer-events-none transition-transform duration-75"
          style={{
            left: `${thumbX}px`,
            top: `${thumbY}px`,
            backgroundColor: huePreviewHex,
          }}
        />
      </div>

      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] font-semibold text-slate-200 truncate">
            Custom Hue Ring
          </span>
          {isCustomActive && (
            <span className="text-[9.5px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 shrink-0">
              Active
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-slate-400">
          <span>{hex}</span>
          <span>•</span>
          <span>{hue}° HSL</span>
        </div>

        <label
          htmlFor="share-card-native-color-input"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-700/90 bg-[#080D17] hover:border-slate-500 text-[11px] font-semibold text-slate-200 cursor-pointer transition-colors"
        >
          <span
            className="w-3 h-3 rounded-sm border border-white/30 shrink-0"
            style={{ backgroundColor: hex }}
          />
          <span>Pick Exact Hex</span>
          <input
            id="share-card-native-color-input"
            type="color"
            value={hex}
            onChange={(e) => onSelectHex(e.target.value)}
            className="sr-only"
          />
        </label>
      </div>
    </div>
  );
};

export const ShareCompletionCardModal: React.FC<ShareCompletionCardModalProps> = ({
  isOpen,
  onClose,
  character,
  inventory,
  syncedCurrencies,
  syncedUnlocks,
  syncedQuestState,
  appVersion,
  isDarkMode = true,
}) => {
  const characterProfileKey = getTitleCharacterProfileKey(character);
  const [options, setOptions] = useState<SummaryCardOptions>(() =>
    loadCharacterSummaryCardOptions(character)
  );
  const [hydrationTick, setHydrationTick] = useState(0);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copying' | 'copied' | 'error'>('idle');
  const [copyErrorMsg, setCopyErrorMsg] = useState<string | null>(null);
  const [avatarImage, setAvatarImage] = useState<CanvasImageSource | null>(null);
  const [brandLogoImage, setBrandLogoImage] = useState<CanvasImageSource | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sync per-character preferences when switching characters or opening modal
  useEffect(() => {
    if (!isOpen) return;
    setOptions(loadCharacterSummaryCardOptions(character));
  }, [isOpen, characterProfileKey, character]);

  const updateOptions = useCallback(
    (updater: (prev: SummaryCardOptions) => SummaryCardOptions) => {
      setOptions((prev) => {
        const next = updater(prev);
        saveCharacterSummaryCardOptions(character, next);
        return next;
      });
    },
    [character]
  );

  // Close on Escape and lock body scroll while open
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Background-hydrate Title, Achievement, Compendium, and FFXIV Collect character caches if needed
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const tasks: Promise<unknown>[] = [];

    if (!loadCachedTitleCatalog()?.titles?.length) {
      tasks.push(fetchMasterTitleCatalog().catch(() => null));
    }
    if (!loadCachedAchievementCatalog()?.achievements?.length) {
      tasks.push(fetchMasterAchievementCatalog().catch(() => null));
    }
    tasks.push(loadCachedCompendiumCatalog().catch(() => null));
    tasks.push(loadAllCachedDutyLoot().catch(() => null));
    tasks.push(
      import('../data/compendiumLootTables')
        .then((mod) => setCachedCategoryCollectibles(mod.getAllCategoryCollectibles()))
        .catch(() => null)
    );
    if (character?.id) {
      tasks.push(fetchFfxivCollectCharacterSummary(character.id).catch(() => null));
    }

    Promise.all(tasks).then(() => {
      if (!cancelled) {
        setHydrationTick((t) => t + 1);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isOpen, character?.id]);

  const metrics = useMemo(() => {
    if (!isOpen) return null;
    void hydrationTick;
    return computeCharacterSummaryMetrics({
      character,
      inventory,
      syncedCurrencies,
      syncedUnlocks,
      syncedQuestState,
      appVersion,
    });
  }, [
    isOpen,
    hydrationTick,
    character,
    inventory,
    syncedCurrencies,
    syncedUnlocks,
    syncedQuestState,
    appVersion,
  ]);

  const categoryMap = useMemo(() => {
    const map = new Map<SummaryCategoryId, SummaryCategoryMetric>();
    if (!metrics) return map;
    for (const c of metrics.completionBreakdown) {
      map.set(c.id, c);
    }
    return map;
  }, [metrics]);

  const overallSummary = useMemo(() => {
    if (!metrics) {
      return { overallPct: 0, pinnedOverallPct: 0, allOverallPct: 0, pinnedCategories: [] };
    }
    return computeOverallCompletionFromCategories(
      metrics.completionBreakdown,
      options.pinnedCategories,
      options.overallScope
    );
  }, [metrics, options.pinnedCategories, options.overallScope]);

  // Load CORS-safe Lodestone square headshot avatar when modal opens
  const avatarUrl = character?.avatar?.trim() || '';
  useEffect(() => {
    if (!isOpen || !avatarUrl) {
      setAvatarImage((prev) => {
        if (prev && typeof ImageBitmap !== 'undefined' && prev instanceof ImageBitmap) {
          prev.close();
        }
        return null;
      });
      return;
    }

    let cancelled = false;
    let loadedBitmap: ImageBitmap | null = null;

    loadCorsSafeAvatarImage(avatarUrl).then((img) => {
      if (cancelled) {
        if (img && typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) {
          img.close();
        }
        return;
      }
      if (img && typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) {
        loadedBitmap = img;
      }
      setAvatarImage((prev) => {
        if (
          prev &&
          prev !== img &&
          typeof ImageBitmap !== 'undefined' &&
          prev instanceof ImageBitmap
        ) {
          prev.close();
        }
        return img;
      });
    });

    return () => {
      cancelled = true;
      if (loadedBitmap) {
        loadedBitmap.close();
      }
    };
  }, [isOpen, avatarUrl]);

  // Preload Eorzea Loot Ledger app logo (same-origin asset / SVG crest fallback)
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    loadBrandLogoImage().then((img) => {
      if (!cancelled && img) {
        setBrandLogoImage(img);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // Re-render high-DPI Canvas preview whenever metrics, options, avatar, or brand logo update
  useEffect(() => {
    if (!isOpen || !metrics || !canvasRef.current) return;
    renderCompletionSummaryCardToCanvas(canvasRef.current, {
      metrics,
      options,
      avatarImage,
      brandLogoImage,
    });
  }, [isOpen, metrics, options, avatarImage, brandLogoImage]);

  const handleTogglePinnedCategory = useCallback(
    (categoryId: SummaryCategoryId) => {
      updateOptions((prev) => {
        const exists = prev.pinnedCategories.includes(categoryId);
        if (exists) {
          return {
            ...prev,
            pinnedCategories: prev.pinnedCategories.filter((id) => id !== categoryId),
          };
        }
        if (prev.pinnedCategories.length >= MAX_PINNED_SUMMARY_CATEGORIES) {
          return prev;
        }
        return {
          ...prev,
          pinnedCategories: [...prev.pinnedCategories, categoryId],
        };
      });
    },
    [updateOptions]
  );

  const handleAutoPickTop6 = useCallback(() => {
    if (!metrics) return;
    const top6 = pickTop6SummaryCategories(metrics.completionBreakdown);
    updateOptions((prev) => ({
      ...prev,
      pinnedCategories: top6,
    }));
  }, [metrics, updateOptions]);

  const handleSelectHue = useCallback(
    (hue: number) => {
      const hex = hslToHex(hue, 88, 56);
      updateOptions((prev) => ({
        ...prev,
        theme: 'custom',
        customAccentHex: hex,
      }));
    },
    [updateOptions]
  );

  const handleSelectCustomHex = useCallback(
    (rawHex: string) => {
      const hex = normalizeHexColor(
        rawHex,
        DEFAULT_SUMMARY_CARD_OPTIONS.customAccentHex
      );
      updateOptions((prev) => ({
        ...prev,
        theme: 'custom',
        customAccentHex: hex,
      }));
    },
    [updateOptions]
  );

  const handleCopyPngToClipboard = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setCopyStatus('copying');
    setCopyErrorMsg(null);

    try {
      if (
        typeof navigator === 'undefined' ||
        !navigator.clipboard?.write ||
        typeof ClipboardItem === 'undefined'
      ) {
        throw new Error('Clipboard image write is not supported in this environment.');
      }

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (!blob) {
        throw new Error('Failed to encode PNG image.');
      }

      await navigator.clipboard.write([
        new ClipboardItem({
          'image/png': blob,
        }),
      ]);

      setCopyStatus('copied');
      window.setTimeout(() => {
        setCopyStatus((prev) => (prev === 'copied' ? 'idle' : prev));
      }, 2400);
    } catch (err: any) {
      setCopyStatus('error');
      setCopyErrorMsg(
        err?.message || 'Clipboard permission denied. Use Download PNG instead.'
      );
      window.setTimeout(() => {
        setCopyStatus((prev) => (prev === 'error' ? 'idle' : prev));
      }, 4000);
    }
  }, []);

  const handleDownloadPng = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !metrics) return;
    const fileBase = buildCardExportFileBaseName(metrics.characterName);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileBase}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 'image/png');
  }, [metrics]);

  if (!isOpen || typeof document === 'undefined') return null;

  const glow = MODAL_GLOW_PRESETS[resolveModalGlowTone(options)];
  const activeDims = SUMMARY_CARD_DIMENSIONS[options.aspectRatio];
  const currentHue = hexToHsl(options.customAccentHex).h;
  const pinnedCount = options.pinnedCategories.length;
  const maxPinnedReached = pinnedCount >= MAX_PINNED_SUMMARY_CATEGORIES;

  return createPortal(
    <div
      id="share-completion-card-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-completion-card-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-fade-in"
    >
      {/* Ambient theme glow */}
      <div
        className={`pointer-events-none fixed inset-0 opacity-75 ${glow.radialBgClass}`}
        aria-hidden="true"
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-6xl max-h-[92vh] flex flex-col rounded-2xl border overflow-hidden transition-colors ${
          isDarkMode
            ? `bg-[#090E18] text-slate-100 ${glow.cardBorderClass} ${glow.cardShadowClass}`
            : `bg-white text-slate-900 ${glow.lightBorderClass} ${glow.lightShadowClass}`
        }`}
      >
        {/* Modal Header */}
        <div
          className={`flex items-center justify-between gap-3 px-5 py-3.5 border-b shrink-0 ${
            isDarkMode
              ? `${glow.headerBgClass} ${glow.headerBorderClass}`
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center shrink-0">
              <Camera className="w-4.5 h-4.5 text-cyan-300" />
            </div>
            <div className="min-w-0">
              <h2
                id="share-completion-card-modal-title"
                className="font-sans font-bold text-base sm:text-lg tracking-wide text-slate-100 truncate"
              >
                Character Completion Summary Card
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Pin your favorite 6 trackables, dial in a custom Hue Ring accent, and export for Discord.
              </p>
            </div>
          </div>

          <button
            id="share-card-modal-close-btn"
            type="button"
            onClick={onClose}
            aria-label="Close summary card modal"
            className="p-2 rounded-xl border border-slate-700/70 bg-slate-900/70 hover:bg-slate-800 hover:border-slate-500 text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Modal Content: Live Canvas + Trackables Picker (Left) & Theme/Export Controls (Right) */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Live High-DPI Canvas Preview + Pinned Trackables Picker */}
            <div className="lg:col-span-8 flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <div className="rounded-2xl border border-slate-800/90 bg-[#050810] p-3 sm:p-4 shadow-inner flex items-center justify-center">
                  <canvas
                    ref={canvasRef}
                    id="completion-summary-card-canvas"
                    style={{ aspectRatio: `${activeDims.width} / ${activeDims.height}` }}
                    className="max-w-full max-h-[400px] w-auto h-auto rounded-xl shadow-[0_12px_40px_rgba(0,0,0,0.65)] block"
                  />
                </div>

                <div className="flex items-center px-1 text-[11px] font-mono tabular-nums text-slate-400">
                  <span>
                    Render Resolution: {activeDims.width * 2}×{activeDims.height * 2}px PNG (2× HiDPI)
                  </span>
                </div>
              </div>

              {/* Pinned Trackables (X / 6) Selector */}
              <div className="p-3.5 sm:p-4 rounded-xl border border-slate-800 bg-[#0C1220] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    <ListChecks className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                      Pinned Trackables ({pinnedCount} / {MAX_PINNED_SUMMARY_CATEGORIES})
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Overall Ring Calculation Scope Toggle */}
                    <div
                      role="group"
                      aria-label="Overall Completion Ring Mode"
                      className="inline-flex items-center p-0.5 rounded-lg bg-[#070B14] border border-slate-800"
                    >
                      <button
                        id="share-overall-scope-pinned"
                        type="button"
                        onClick={() =>
                          updateOptions((prev) => ({ ...prev, overallScope: 'pinned' }))
                        }
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          options.overallScope === 'pinned'
                            ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                            : 'text-slate-400 hover:text-slate-200 border border-transparent'
                        }`}
                      >
                        Pinned 6 Avg ({overallSummary.pinnedOverallPct}%)
                      </button>
                      <button
                        id="share-overall-scope-all"
                        type="button"
                        onClick={() =>
                          updateOptions((prev) => ({ ...prev, overallScope: 'all' }))
                        }
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          options.overallScope === 'all'
                            ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                            : 'text-slate-400 hover:text-slate-200 border border-transparent'
                        }`}
                      >
                        All Milestones Avg ({overallSummary.allOverallPct}%)
                      </button>
                    </div>

                    <button
                      id="share-autopick-top6-btn"
                      type="button"
                      onClick={handleAutoPickTop6}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-[11px] font-semibold text-cyan-200 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Wand2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                      <span>Auto-Pick Top 6</span>
                    </button>
                  </div>
                </div>

                {/* Categorized 3-Domain Milestone Picker */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {SUMMARY_DOMAIN_GROUPS.map((group) => {
                    const isWideCollections = group.id === 'collections';
                    return (
                      <div
                        key={group.id}
                        className={`p-2.5 rounded-xl bg-[#080D17] border border-slate-800/80 space-y-2 ${
                          isWideCollections ? 'md:col-span-2' : ''
                        }`}
                      >
                        <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 px-1">
                          {group.label}
                        </div>
                        <div
                          className={
                            isWideCollections
                              ? 'grid grid-cols-1 sm:grid-cols-2 gap-1.5'
                              : 'space-y-1.5'
                          }
                        >
                          {group.categoryIds.map((catId) => {
                            const cat = categoryMap.get(catId);
                            if (!cat) return null;
                            const isPinned = options.pinnedCategories.includes(catId);
                            const isDisabled = !isPinned && maxPinnedReached;
                            return (
                              <button
                                key={catId}
                                id={`pin-trackable-${catId}`}
                                type="button"
                                role="checkbox"
                                aria-checked={isPinned}
                                disabled={isDisabled}
                                title={
                                  isDisabled
                                    ? 'Maximum of 6 pinned trackables reached. Uncheck one to swap.'
                                    : `${cat.label} — ${cat.detailText}`
                                }
                                onClick={() => handleTogglePinnedCategory(catId)}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-left transition-all ${
                                  isPinned
                                    ? 'bg-cyan-500/12 border-cyan-400/50 text-slate-100 cursor-pointer'
                                    : isDisabled
                                    ? 'bg-[#070B13] border-slate-800/60 text-slate-500 opacity-50 cursor-not-allowed'
                                    : 'bg-[#0A101C] border-slate-800 hover:border-slate-600 text-slate-300 cursor-pointer'
                                }`}
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <span
                                    className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                                      isPinned
                                        ? 'bg-cyan-500 border-cyan-400 text-slate-950'
                                        : 'bg-slate-900 border-slate-600'
                                    }`}
                                  >
                                    {isPinned && <Check className="w-3 h-3 stroke-[3]" />}
                                  </span>
                                  <span className="text-xs font-medium truncate">
                                    {cat.label}
                                  </span>
                                </span>

                                <span
                                  className={`text-[10.5px] font-mono font-bold tabular-nums px-1.5 py-0.5 rounded shrink-0 ${
                                    isPinned
                                      ? 'bg-cyan-500/20 text-cyan-200'
                                      : 'bg-slate-800/80 text-slate-400'
                                  }`}
                                >
                                  {cat.pct}%
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right: Format, Accent Presets + Hue Ring, Privacy & Snapshot Controls */}
            <div className="lg:col-span-4 space-y-4">
              {/* Aspect Ratio Presets */}
              <div className="p-3.5 rounded-xl border border-slate-800 bg-[#0C1220] space-y-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  <Layers className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Format Preset</span>
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {(['16:9', '4:3', '1:1', '3:1'] as SummaryCardAspectRatio[]).map((ratio) => {
                    const meta = SUMMARY_CARD_DIMENSIONS[ratio];
                    const active = options.aspectRatio === ratio;
                    return (
                      <button
                        key={ratio}
                        id={`share-preset-${ratio.replace(':', '-')}`}
                        type="button"
                        onClick={() =>
                          updateOptions((prev) => ({ ...prev, aspectRatio: ratio }))
                        }
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-cyan-500/15 border-cyan-400/60 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.18)]'
                            : 'bg-[#080D17] border-slate-800 hover:border-slate-600 text-slate-300'
                        }`}
                      >
                        <span className="text-xs font-semibold truncate">{meta.label}</span>
                        <span className="text-[11px] font-mono text-slate-400 shrink-0">
                          {meta.badge}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Accent Theme Presets + Interactive Circular Hue Ring */}
              <div className="p-3.5 rounded-xl border border-slate-800 bg-[#0C1220] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Accent Theme</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    {options.theme === 'custom'
                      ? options.customAccentHex
                      : SUMMARY_CARD_THEMES[options.theme]?.label}
                  </span>
                </div>

                {/* 6 Curated FFXIV Swatch Presets (Compact 2-Column Grid) */}
                <div className="grid grid-cols-2 gap-1.5">
                  {SUMMARY_CARD_PRESET_ORDER.map((themeId) => {
                    const t = SUMMARY_CARD_THEMES[themeId];
                    const active = options.theme === themeId;
                    return (
                      <button
                        key={themeId}
                        id={`share-theme-${themeId}`}
                        type="button"
                        onClick={() =>
                          updateOptions((prev) => ({
                            ...prev,
                            theme: themeId,
                            customAccentHex: t.swatchHex,
                          }))
                        }
                        className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer min-w-0 ${
                          active
                            ? 'bg-slate-800/90 border-slate-400/70 text-white shadow-sm'
                            : 'bg-[#080D17] border-slate-800 hover:border-slate-600 text-slate-300'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                            style={{ backgroundColor: t.swatchHex }}
                          />
                          <span className="text-[11.5px] font-semibold truncate">{t.label}</span>
                        </span>
                        {active && <Check className="w-3 h-3 text-cyan-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {/* Interactive Circular Hue Ring (0°–360°) */}
                <CircularHueRing
                  hue={currentHue}
                  hex={options.customAccentHex}
                  isCustomActive={options.theme === 'custom'}
                  onSelectHue={handleSelectHue}
                  onSelectHex={handleSelectCustomHex}
                />
              </div>

              {/* Privacy & Display Toggles */}
              <div className="p-3.5 rounded-xl border border-slate-800 bg-[#0C1220] space-y-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  <Shield className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Privacy & Display</span>
                </div>

                {[
                  {
                    key: 'showTotalGil' as const,
                    id: 'toggle-share-total-gil',
                    label: 'Show Total Gil',
                    hint: 'Hide exact Gil valuation before posting publicly',
                  },
                  {
                    key: 'showTimestampAndPatch' as const,
                    id: 'toggle-share-timestamp',
                    label: 'Show Patch Badge',
                    hint: 'Dawntrail 7.5',
                  },
                ].map((item) => {
                  const enabled = options[item.key];
                  return (
                    <button
                      key={item.key}
                      id={item.id}
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      onClick={() =>
                        updateOptions((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                      }
                      className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#080D17] border border-slate-800/90 hover:border-slate-700 text-left transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-200">{item.label}</div>
                        <div className="text-[10.5px] text-slate-500 truncate">{item.hint}</div>
                      </div>
                      <span
                        className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                          enabled ? 'bg-cyan-500' : 'bg-slate-700'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                            enabled ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Export Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-800/90 bg-[#070B13] shrink-0">
          <div className="text-xs text-slate-400 min-w-0">
            {copyStatus === 'error' && copyErrorMsg ? (
              <span className="text-amber-300 font-medium">{copyErrorMsg}</span>
            ) : (
              <span>
                Tip: Copy PNG pastes directly into Discord (`Ctrl+V` / `Cmd+V`).
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              id="download-summary-card-png-btn"
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-cyan-500/45 bg-cyan-950/50 hover:bg-cyan-900/60 hover:border-cyan-400 text-xs font-semibold text-cyan-200 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span>Download PNG</span>
            </button>

            <button
              id="copy-summary-card-png-btn"
              type="button"
              onClick={handleCopyPngToClipboard}
              disabled={copyStatus === 'copying'}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-cyan-400/70 bg-cyan-500 hover:bg-cyan-400 text-xs font-bold text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.28)] transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {copyStatus === 'copied' ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>Copied to Clipboard!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                  <span>{copyStatus === 'copying' ? 'Copying...' : 'Copy PNG to Clipboard'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
