import { EX_TRIAL_TOTEMS } from '../data/completionistMatrixData';
import { COMPENDIUM_DUTIES } from '../data/compendiumCatalog';
import { CURRENCY_CHEAT_SHEET_DATA } from '../data/currencyCheatSheetData';
import { QUEST_CATALOG, filterReachableQuests } from '../data/questCatalogData';
import { RAID_TIER_CATALOG } from '../data/raidGearData';
import { RELIC_SERIES_CATALOG } from '../data/relicSeriesData';
import {
  CURATED_TRIPLE_TRIAD_CARDS,
  TRIPLE_TRIAD_TOTAL_REFERENCE,
  loadCachedTripleTriadCatalog,
  normalizeTriadItemKey,
} from '../data/tripleTriadData';
import {
  loadAchievementUserTrackingState,
  loadCachedAchievementCatalog,
} from '../services/achievementService';
import { apiFetchWithTimeout, fetchWithTimeout } from '../services/apiConfig';
import { loadRetainerNames, safeGetItem, safeSetItem } from '../services/storageService';
import {
  getTitleCharacterProfileKey,
  loadCachedTitleCatalog,
  loadTitleUserTrackingState,
  resolveVerifiedEquippedTitle,
} from '../services/titleService';
import {
  DEFAULT_UNIVERSALIS_WORLD,
  UNIVERSALIS_NA_REGION,
  getAllFreshCachedPrices,
  getEffectiveMarketPrice,
  getStoredMarketScope,
  inferDataCenterForWorld,
  resolveMarketScopeTarget,
  resolveValidWorldName,
} from '../services/universalisService';
import { CompendiumDutySummary } from '../types/compendium';
import { InventorySlot, LodestoneCharacter } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import { SyncedQuestState, scanExTrialTotems } from './completionistProgressManager';
import {
  getCachedCategoryCollectiblesSync,
  getCachedCompendiumCatalogSync,
  getCachedDutyLootSync,
} from './compendiumDb';
import {
  buildOwnedItemLookup,
  buildSyncedCollectibleUnlockSet,
  computeDutyProgress,
  isCollectibleUnlockedInSet,
} from './compendiumTracker';
import { SyncedCurrencyBalances } from './currencyTracker';
import {
  BOZJA_LOST_ACTIONS,
  BOZJA_MILESTONES,
  EUREKA_LOGOS_ACTIONS,
  EUREKA_MILESTONES,
} from './fieldOperationsData';
import { deriveFieldOperationsSyncSummary } from './fieldOperationsManager';
import { formatJobName, resolveJobProfile } from './jobHelper';
import { cleanRetainerDisplayName } from './locationHelper';
import { buildRaidOwnershipIndex, scanRaidTierRoleMatrix } from './raidProgressManager';
import { detectSeriesJobWeapons, getEffectiveJobStep } from './relicProgressManager';
import {
  buildPhysicalInventoryOwnershipIndex,
  buildSyncedUnlockLookup,
  detectCollectibleOwnership,
  normalizeCollectibleMatchName,
} from './vendorCollectibleTracker';

export type SummaryCardAspectRatio = '16:9' | '4:3' | '1:1' | '3:1';
export type SummaryCardPresetThemeId =
  | 'cyan'
  | 'emerald'
  | 'gold'
  | 'crimson'
  | 'violet'
  | 'cobalt';
export type SummaryCardThemeId = SummaryCardPresetThemeId | 'custom';
export type SummaryOverallScope = 'pinned' | 'all';
export type SummaryDomainGroupId = 'combat' | 'field_ops' | 'collections';

export type SummaryCategoryId =
  | 'relic_weapons'
  | 'savage_bis'
  | 'ultimate_totems'
  | 'eureka_bozja'
  | 'deep_dungeons'
  | 'blue_mage'
  | 'mounts'
  | 'minions'
  | 'triple_triad'
  | 'orchestrion'
  | 'titles_achievements'
  | 'big_fish_gathering';

export const MAX_PINNED_SUMMARY_CATEGORIES = 6;

export const DEFAULT_PINNED_SUMMARY_CATEGORIES: SummaryCategoryId[] = [
  'relic_weapons',
  'eureka_bozja',
  'savage_bis',
  'mounts',
  'triple_triad',
  'titles_achievements',
];

export const SUMMARY_DOMAIN_GROUPS: Array<{
  id: SummaryDomainGroupId;
  label: string;
  categoryIds: SummaryCategoryId[];
}> = [
  {
    id: 'combat',
    label: 'Combat & Endgame',
    categoryIds: ['relic_weapons', 'savage_bis', 'ultimate_totems'],
  },
  {
    id: 'field_ops',
    label: 'Field Operations & Side Content',
    categoryIds: ['eureka_bozja', 'deep_dungeons', 'blue_mage'],
  },
  {
    id: 'collections',
    label: 'Collections & Prestige',
    categoryIds: [
      'mounts',
      'minions',
      'triple_triad',
      'orchestrion',
      'titles_achievements',
      'big_fish_gathering',
    ],
  },
];

export const ALL_SUMMARY_CATEGORY_IDS: SummaryCategoryId[] = SUMMARY_DOMAIN_GROUPS.flatMap(
  (g) => g.categoryIds
);

export interface SummaryCardOptions {
  aspectRatio: SummaryCardAspectRatio;
  theme: SummaryCardThemeId;
  customAccentHex: string;
  pinnedCategories: SummaryCategoryId[];
  overallScope: SummaryOverallScope;
  showTotalGil: boolean;
  showRetainerBreakdown: boolean;
  showTimestampAndPatch: boolean;
}

export interface SummaryCategoryMetric {
  id: SummaryCategoryId;
  group: SummaryDomainGroupId;
  label: string;
  subtitle: string;
  owned: number;
  total: number;
  pct: number;
  secondaryOwned?: number;
  detailText: string;
}

export interface SummaryStorageMetrics {
  trackedSlots: number;
  totalItemUnits: number;
  retainerCount: number;
  retainerUsedSlots: number;
  retainerMaxSlots: number;
  totalMarketGil: number;
}

export interface CharacterSummaryMetrics {
  characterName: string;
  avatarUrl: string;
  server: string;
  datacenter: string;
  activeJobLabel: string;
  equippedTitle: string;
  overallPct: number;
  achievementPoints: number;
  achievementPointsTotal: number;
  completedRelics: number;
  totalRelics: number;
  completionBreakdown: SummaryCategoryMetric[];
  storageMetrics: SummaryStorageMetrics;
  patchLabel: string;
  appVersion: string;
  generatedAt: string;
}

export interface CharacterCompletionSnapshotJson {
  schemaVersion: 1;
  appVersion: string;
  patchLabel: string;
  exportedAt: string;
  character: {
    name: string;
    server: string;
    datacenter: string;
    activeJobLabel: string;
    equippedTitle: string;
  };
  overallPct: number;
  achievementPoints?: number;
  completedRelics?: number;
  completionBreakdown: SummaryCategoryMetric[];
  storageMetrics: SummaryStorageMetrics;
}

export interface CategorySnapshotDelta {
  pctDelta: number;
  ownedDelta: number;
}

export interface SnapshotComparisonDeltas {
  overallPctDelta: number;
  categoriesById: Partial<Record<SummaryCategoryId, CategorySnapshotDelta>>;
  achievementPointsDelta?: number;
  completedRelicsDelta?: number;
  trackedSlotsDelta: number;
  totalItemUnitsDelta: number;
  totalMarketGilDelta: number;
}

export const SUMMARY_CARD_DIMENSIONS: Record<
  SummaryCardAspectRatio,
  { width: number; height: number; label: string; badge: string }
> = {
  '16:9': {
    width: 960,
    height: 540,
    label: 'Discord Banner',
    badge: '16:9 · 960×540',
  },
  '4:3': {
    width: 800,
    height: 600,
    label: 'Compact Profile Card',
    badge: '4:3 · 800×600',
  },
  '1:1': {
    width: 800,
    height: 800,
    label: 'Square Social Post',
    badge: '1:1 · 800×800',
  },
  '3:1': {
    width: 1200,
    height: 400,
    label: 'Forum & X/Twitter Banner',
    badge: '3:1 · 1200×400',
  },
};

export interface SummaryCardThemePalette {
  id: SummaryCardThemeId;
  label: string;
  swatchHex: string;
  bgTop: string;
  bgBottom: string;
  glowPrimary: string;
  glowSecondary: string;
  cardBg: string;
  cardBorder: string;
  accent: string;
  accentBright: string;
  accentMuted: string;
  accentTrackBg: string;
  badgeBg: string;
  badgeBorder: string;
}

export const SUMMARY_CARD_PRESET_ORDER: SummaryCardPresetThemeId[] = [
  'cyan',
  'emerald',
  'gold',
  'crimson',
  'violet',
  'cobalt',
];

export const SUMMARY_CARD_THEMES: Record<SummaryCardPresetThemeId, SummaryCardThemePalette> = {
  cyan: {
    id: 'cyan',
    label: 'Aether Cyan',
    swatchHex: '#22D3EE',
    bgTop: '#050A14',
    bgBottom: '#081424',
    glowPrimary: 'rgba(34, 211, 238, 0.22)',
    glowSecondary: 'rgba(56, 189, 248, 0.14)',
    cardBg: 'rgba(12, 20, 36, 0.86)',
    cardBorder: 'rgba(34, 211, 238, 0.30)',
    accent: '#06B6D4',
    accentBright: '#67E8F9',
    accentMuted: 'rgba(6, 182, 212, 0.20)',
    accentTrackBg: 'rgba(14, 29, 50, 0.95)',
    badgeBg: 'rgba(8, 51, 68, 0.60)',
    badgeBorder: 'rgba(34, 211, 238, 0.48)',
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald Ledger',
    swatchHex: '#10B981',
    bgTop: '#060B12',
    bgBottom: '#08121B',
    glowPrimary: 'rgba(16, 185, 129, 0.22)',
    glowSecondary: 'rgba(20, 184, 166, 0.14)',
    cardBg: 'rgba(13, 21, 35, 0.86)',
    cardBorder: 'rgba(16, 185, 129, 0.30)',
    accent: '#10B981',
    accentBright: '#6EE7B7',
    accentMuted: 'rgba(16, 185, 129, 0.20)',
    accentTrackBg: 'rgba(15, 32, 46, 0.95)',
    badgeBg: 'rgba(6, 78, 59, 0.55)',
    badgeBorder: 'rgba(52, 211, 153, 0.48)',
  },
  gold: {
    id: 'gold',
    label: 'Allagan Gold',
    swatchHex: '#F59E0B',
    bgTop: '#080A11',
    bgBottom: '#14111B',
    glowPrimary: 'rgba(245, 158, 11, 0.21)',
    glowSecondary: 'rgba(234, 179, 8, 0.13)',
    cardBg: 'rgba(17, 19, 30, 0.88)',
    cardBorder: 'rgba(245, 158, 11, 0.30)',
    accent: '#F59E0B',
    accentBright: '#FCD34D',
    accentMuted: 'rgba(245, 158, 11, 0.20)',
    accentTrackBg: 'rgba(28, 25, 38, 0.95)',
    badgeBg: 'rgba(69, 26, 3, 0.58)',
    badgeBorder: 'rgba(251, 191, 36, 0.48)',
  },
  crimson: {
    id: 'crimson',
    label: 'Crimson Dragoon',
    swatchHex: '#F43F5E',
    bgTop: '#09070F',
    bgBottom: '#170B16',
    glowPrimary: 'rgba(244, 63, 94, 0.22)',
    glowSecondary: 'rgba(251, 113, 133, 0.13)',
    cardBg: 'rgba(20, 14, 28, 0.88)',
    cardBorder: 'rgba(244, 63, 94, 0.32)',
    accent: '#F43F5E',
    accentBright: '#FDA4AF',
    accentMuted: 'rgba(244, 63, 94, 0.20)',
    accentTrackBg: 'rgba(34, 18, 32, 0.95)',
    badgeBg: 'rgba(76, 5, 25, 0.58)',
    badgeBorder: 'rgba(251, 113, 133, 0.48)',
  },
  violet: {
    id: 'violet',
    label: 'Voidsent Violet',
    swatchHex: '#A855F7',
    bgTop: '#070812',
    bgBottom: '#120C21',
    glowPrimary: 'rgba(168, 85, 247, 0.22)',
    glowSecondary: 'rgba(192, 132, 252, 0.14)',
    cardBg: 'rgba(16, 15, 33, 0.88)',
    cardBorder: 'rgba(168, 85, 247, 0.32)',
    accent: '#A855F7',
    accentBright: '#D8B4FE',
    accentMuted: 'rgba(168, 85, 247, 0.20)',
    accentTrackBg: 'rgba(27, 20, 44, 0.95)',
    badgeBg: 'rgba(59, 7, 100, 0.58)',
    badgeBorder: 'rgba(192, 132, 252, 0.48)',
  },
  cobalt: {
    id: 'cobalt',
    label: 'Bozjan Cobalt',
    swatchHex: '#3B82F6',
    bgTop: '#050914',
    bgBottom: '#0A1328',
    glowPrimary: 'rgba(59, 130, 246, 0.22)',
    glowSecondary: 'rgba(96, 165, 250, 0.14)',
    cardBg: 'rgba(12, 19, 36, 0.88)',
    cardBorder: 'rgba(59, 130, 246, 0.32)',
    accent: '#3B82F6',
    accentBright: '#93C5FD',
    accentMuted: 'rgba(59, 130, 246, 0.20)',
    accentTrackBg: 'rgba(16, 28, 52, 0.95)',
    badgeBg: 'rgba(23, 37, 84, 0.62)',
    badgeBorder: 'rgba(96, 165, 250, 0.48)',
  },
};

export function normalizeHexColor(input?: string | null, fallback: string = '#22D3EE'): string {
  const raw = (input || '').trim();
  const six = /^#?([0-9a-fA-F]{6})$/.exec(raw);
  if (six) return `#${six[1].toUpperCase()}`;
  const three = /^#?([0-9a-fA-F]{3})$/.exec(raw);
  if (three) {
    const [r, g, b] = three[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = normalizeHexColor(hex).slice(1);
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const light = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hue < 60) {
    r1 = c;
    g1 = x;
  } else if (hue < 120) {
    r1 = x;
    g1 = c;
  } else if (hue < 180) {
    g1 = c;
    b1 = x;
  } else if (hue < 240) {
    g1 = x;
    b1 = c;
  } else if (hue < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

export function hslToHex(h: number, s: number, l: number): string {
  const { r, g, b } = hslToRgb(h, s, l);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const { r, g, b } = hexToRgb(hex);
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;

  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  const delta = max - min;
  const l = (max + min) / 2;

  if (delta === 0) {
    return { h: 0, s: 0, l: Math.round(l * 100) };
  }

  const s = delta / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (max === rNorm) {
    h = ((gNorm - bNorm) / delta) % 6;
  } else if (max === gNorm) {
    h = (bNorm - rNorm) / delta + 2;
  } else {
    h = (rNorm - gNorm) / delta + 4;
  }

  h = Math.round(h * 60);
  if (h < 0) h += 360;

  return {
    h,
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function buildCustomSummaryCardPalette(customHex: string): SummaryCardThemePalette {
  const normalized = normalizeHexColor(customHex, '#22D3EE');
  const { h, s } = hexToHsl(normalized);
  const isNeutral = s < 10;
  const sat = isNeutral ? s : Math.max(68, Math.min(94, s));

  const accent = hslToHex(h, sat, isNeutral ? 64 : 54);
  const accentBright = hslToHex(h, isNeutral ? sat : Math.min(96, sat + 4), 76);

  const acRgb = hexToRgb(accent);
  const brRgb = hexToRgb(accentBright);
  const secRgb = hslToRgb((h + 22) % 360, sat, 58);

  const bgTop = hslToHex(h, isNeutral ? 8 : 26, 5);
  const bgBottom = hslToHex(h, isNeutral ? 12 : 34, 8);

  return {
    id: 'custom',
    label: 'Custom Accent',
    swatchHex: normalized,
    bgTop,
    bgBottom,
    glowPrimary: `rgba(${acRgb.r}, ${acRgb.g}, ${acRgb.b}, 0.23)`,
    glowSecondary: `rgba(${secRgb.r}, ${secRgb.g}, ${secRgb.b}, 0.14)`,
    cardBg: 'rgba(12, 19, 34, 0.88)',
    cardBorder: `rgba(${acRgb.r}, ${acRgb.g}, ${acRgb.b}, 0.32)`,
    accent,
    accentBright,
    accentMuted: `rgba(${acRgb.r}, ${acRgb.g}, ${acRgb.b}, 0.21)`,
    accentTrackBg: `rgba(${Math.round(acRgb.r * 0.14 + 14)}, ${Math.round(
      acRgb.g * 0.14 + 22
    )}, ${Math.round(acRgb.b * 0.14 + 34)}, 0.96)`,
    badgeBg: `rgba(${Math.round(acRgb.r * 0.33)}, ${Math.round(acRgb.g * 0.33)}, ${Math.round(
      acRgb.b * 0.33
    )}, 0.58)`,
    badgeBorder: `rgba(${brRgb.r}, ${brRgb.g}, ${brRgb.b}, 0.50)`,
  };
}

export function resolveSummaryCardPalette(options: SummaryCardOptions): SummaryCardThemePalette {
  if (options.theme === 'custom') {
    return buildCustomSummaryCardPalette(options.customAccentHex);
  }
  return SUMMARY_CARD_THEMES[options.theme] || SUMMARY_CARD_THEMES.cyan;
}

const SHARE_CARD_PREFS_PREFIX = 'ffxiv_share_card_prefs_v1';

export const DEFAULT_SUMMARY_CARD_OPTIONS: SummaryCardOptions = {
  aspectRatio: '16:9',
  theme: 'cyan',
  customAccentHex: '#22D3EE',
  pinnedCategories: [...DEFAULT_PINNED_SUMMARY_CATEGORIES],
  overallScope: 'pinned',
  showTotalGil: true,
  showRetainerBreakdown: true,
  showTimestampAndPatch: true,
};

const LEGACY_SUMMARY_CATEGORY_MAP: Record<string, SummaryCategoryId> = {
  savage_raids: 'savage_bis',
  ultimate_raids: 'ultimate_totems',
  field_ops: 'eureka_bozja',
  field_ops_zones: 'eureka_bozja',
  lost_logos_actions: 'eureka_bozja',
  deep_variant_dungeons: 'deep_dungeons',
  gold_saucer: 'triple_triad',
};

export function sanitizePinnedCategories(
  raw: unknown,
  milestoneSchemaVersion?: unknown
): SummaryCategoryId[] {
  if (!Array.isArray(raw)) return [...DEFAULT_PINNED_SUMMARY_CATEGORIES];
  const validSet = new Set<SummaryCategoryId>(ALL_SUMMARY_CATEGORY_IDS);
  const out: SummaryCategoryId[] = [];
  let sawLegacyOrRemoved = false;

  for (const item of raw) {
    const rawStr = typeof item === 'string' ? item : '';
    const mapped = LEGACY_SUMMARY_CATEGORY_MAP[rawStr] || rawStr;
    if (rawStr && (LEGACY_SUMMARY_CATEGORY_MAP[rawStr] || !validSet.has(rawStr as SummaryCategoryId))) {
      sawLegacyOrRemoved = true;
    }
    if (
      mapped &&
      validSet.has(mapped as SummaryCategoryId) &&
      !out.includes(mapped as SummaryCategoryId)
    ) {
      out.push(mapped as SummaryCategoryId);
      if (out.length >= MAX_PINNED_SUMMARY_CATEGORIES) break;
    }
  }

  // When migrating from pre-v2 saved preferences, fall back to curated defaults if < 2 valid milestones remain
  if (milestoneSchemaVersion !== 2 && (sawLegacyOrRemoved || raw.length > 0) && out.length < 2) {
    return [...DEFAULT_PINNED_SUMMARY_CATEGORIES];
  }

  return out;
}

export function loadCharacterSummaryCardOptions(
  character?: LodestoneCharacter | null
): SummaryCardOptions {
  const key = `${SHARE_CARD_PREFS_PREFIX}:${getTitleCharacterProfileKey(character || undefined)}`;
  try {
    const raw = safeGetItem(key);
    if (!raw) return { ...DEFAULT_SUMMARY_CARD_OPTIONS, pinnedCategories: [...DEFAULT_PINNED_SUMMARY_CATEGORIES] };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_SUMMARY_CARD_OPTIONS, pinnedCategories: [...DEFAULT_PINNED_SUMMARY_CATEGORIES] };
    }

    const validTheme =
      parsed.theme === 'custom' ||
      (typeof parsed.theme === 'string' &&
        SUMMARY_CARD_PRESET_ORDER.includes(parsed.theme as SummaryCardPresetThemeId))
        ? (parsed.theme as SummaryCardThemeId)
        : DEFAULT_SUMMARY_CARD_OPTIONS.theme;

    const validAspectRatio: SummaryCardAspectRatio =
      parsed.aspectRatio === '4:3' ||
      parsed.aspectRatio === '1:1' ||
      parsed.aspectRatio === '3:1' ||
      parsed.aspectRatio === '16:9'
        ? parsed.aspectRatio
        : '16:9';

    return {
      aspectRatio: validAspectRatio,
      theme: validTheme,
      customAccentHex: normalizeHexColor(parsed.customAccentHex, '#22D3EE'),
      pinnedCategories: Array.isArray(parsed.pinnedCategories)
        ? sanitizePinnedCategories(parsed.pinnedCategories, parsed.milestoneSchema)
        : [...DEFAULT_PINNED_SUMMARY_CATEGORIES],
      overallScope: parsed.overallScope === 'all' ? 'all' : 'pinned',
      showTotalGil: typeof parsed.showTotalGil === 'boolean' ? parsed.showTotalGil : true,
      showRetainerBreakdown:
        typeof parsed.showRetainerBreakdown === 'boolean' ? parsed.showRetainerBreakdown : true,
      showTimestampAndPatch:
        typeof parsed.showTimestampAndPatch === 'boolean' ? parsed.showTimestampAndPatch : true,
    };
  } catch {
    return { ...DEFAULT_SUMMARY_CARD_OPTIONS, pinnedCategories: [...DEFAULT_PINNED_SUMMARY_CATEGORIES] };
  }
}

export function saveCharacterSummaryCardOptions(
  character: LodestoneCharacter | null | undefined,
  options: SummaryCardOptions
): void {
  const key = `${SHARE_CARD_PREFS_PREFIX}:${getTitleCharacterProfileKey(character || undefined)}`;
  try {
    safeSetItem(key, JSON.stringify({ ...options, milestoneSchema: 2 }));
  } catch {
    // Ignore storage write errors
  }
}

export interface FfxivCollectCountMetric {
  count: number;
  total: number;
}

export interface FfxivCollectCharacterSummary {
  lodestoneId: string;
  updatedAt: number;
  mounts?: FfxivCollectCountMetric;
  minions?: FfxivCollectCountMetric;
  orchestrions?: FfxivCollectCountMetric;
  spells?: FfxivCollectCountMetric;
  triad?: FfxivCollectCountMetric;
  achievements?: FfxivCollectCountMetric & { points?: number; pointsTotal?: number };
}

const FFXIV_COLLECT_SUMMARY_PREFIX = 'ffxiv_collect_char_summary_v1';
const FFXIV_COLLECT_SUMMARY_TTL_MS = 30 * 60 * 1000;
const memoryFfxivCollectSummary = new Map<string, FfxivCollectCharacterSummary>();
const inflightFfxivCollectSummary = new Map<
  string,
  Promise<FfxivCollectCharacterSummary | null>
>();

function parseCountTotal(raw: any): FfxivCollectCountMetric | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  if (raw.public === false) return undefined;
  const count = Number(raw.count);
  const total = Number(raw.total);
  if (!Number.isFinite(count) || count < 0 || !Number.isFinite(total) || total <= 0) {
    return undefined;
  }
  return { count: Math.round(count), total: Math.round(total) };
}

export function loadCachedFfxivCollectSummary(
  lodestoneId?: string | null
): FfxivCollectCharacterSummary | null {
  const cleanId = (lodestoneId || '').replace(/\D+/g, '').trim();
  if (!cleanId) return null;

  const mem = memoryFfxivCollectSummary.get(cleanId);
  if (mem) return mem;

  try {
    const raw = safeGetItem(`${FFXIV_COLLECT_SUMMARY_PREFIX}:${cleanId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && typeof parsed.updatedAt === 'number') {
      const normalized: FfxivCollectCharacterSummary = {
        lodestoneId: cleanId,
        updatedAt: parsed.updatedAt,
        mounts: parsed.mounts,
        minions: parsed.minions,
        orchestrions: parsed.orchestrions,
        spells: parsed.spells,
        triad: parsed.triad,
        achievements: parsed.achievements,
      };
      memoryFfxivCollectSummary.set(cleanId, normalized);
      return normalized;
    }
  } catch {
    // Ignore corrupt cache
  }
  return null;
}

export async function fetchFfxivCollectCharacterSummary(
  lodestoneId?: string | null
): Promise<FfxivCollectCharacterSummary | null> {
  const cleanId = (lodestoneId || '').replace(/\D+/g, '').trim();
  if (!cleanId) return null;

  const cached = loadCachedFfxivCollectSummary(cleanId);
  if (cached && Date.now() - cached.updatedAt < FFXIV_COLLECT_SUMMARY_TTL_MS) {
    return cached;
  }

  const inflight = inflightFfxivCollectSummary.get(cleanId);
  if (inflight) return inflight;

  const task = (async (): Promise<FfxivCollectCharacterSummary | null> => {
    try {
      const res = await fetchWithTimeout(
        `https://ffxivcollect.com/api/characters/${encodeURIComponent(cleanId)}`,
        { headers: { Accept: 'application/json' } },
        6000
      );
      if (!res.ok) return cached;
      const json = await res.json();
      if (!json || typeof json !== 'object') return cached;

      const achRaw = json.achievements;
      let achievements: FfxivCollectCharacterSummary['achievements'];
      const baseAch = parseCountTotal(achRaw);
      if (baseAch) {
        const pts = Number(achRaw?.points);
        const ptsTotal = Number(achRaw?.points_total);
        achievements = {
          ...baseAch,
          ...(Number.isFinite(pts) && pts >= 0 ? { points: Math.round(pts) } : {}),
          ...(Number.isFinite(ptsTotal) && ptsTotal > 0 ? { pointsTotal: Math.round(ptsTotal) } : {}),
        };
      }

      const summary: FfxivCollectCharacterSummary = {
        lodestoneId: cleanId,
        updatedAt: Date.now(),
        mounts: parseCountTotal(json.mounts),
        minions: parseCountTotal(json.minions),
        orchestrions: parseCountTotal(json.orchestrions),
        spells: parseCountTotal(json.spells),
        triad: parseCountTotal(json.triad || json.cards),
        achievements,
      };

      memoryFfxivCollectSummary.set(cleanId, summary);
      try {
        safeSetItem(`${FFXIV_COLLECT_SUMMARY_PREFIX}:${cleanId}`, JSON.stringify(summary));
      } catch {
        // Ignore storage quota errors
      }
      return summary;
    } catch {
      return cached;
    } finally {
      inflightFfxivCollectSummary.delete(cleanId);
    }
  })();

  inflightFfxivCollectSummary.set(cleanId, task);
  return task;
}

const PRESTIGE_CATEGORY_WEIGHT: Record<SummaryCategoryId, number> = {
  relic_weapons: 18,
  ultimate_totems: 18,
  savage_bis: 16,
  eureka_bozja: 15,
  mounts: 14,
  titles_achievements: 13,
  triple_triad: 12,
  blue_mage: 11,
  deep_dungeons: 11,
  minions: 9,
  orchestrion: 8,
  big_fish_gathering: 8,
};

export function pickTop6SummaryCategories(
  categories: SummaryCategoryMetric[]
): SummaryCategoryId[] {
  const ranked = [...categories].sort((a, b) => {
    const aHasOwned = a.owned > 0 ? 100 : 0;
    const bHasOwned = b.owned > 0 ? 100 : 0;
    const aScore = aHasOwned + a.pct * 1.15 + (PRESTIGE_CATEGORY_WEIGHT[a.id] || 0);
    const bScore = bHasOwned + b.pct * 1.15 + (PRESTIGE_CATEGORY_WEIGHT[b.id] || 0);
    if (bScore !== aScore) return bScore - aScore;
    return b.owned - a.owned;
  });
  return ranked.slice(0, MAX_PINNED_SUMMARY_CATEGORIES).map((c) => c.id);
}

export function computeOverallCompletionFromCategories(
  categories: SummaryCategoryMetric[],
  pinnedIds: SummaryCategoryId[],
  scope: SummaryOverallScope
): {
  overallPct: number;
  pinnedOverallPct: number;
  allOverallPct: number;
  pinnedCategories: SummaryCategoryMetric[];
} {
  const byId = new Map<SummaryCategoryId, SummaryCategoryMetric>();
  for (const cat of categories) {
    byId.set(cat.id, cat);
  }

  const pinnedCategories = pinnedIds
    .map((id) => byId.get(id))
    .filter((c): c is SummaryCategoryMetric => Boolean(c))
    .slice(0, MAX_PINNED_SUMMARY_CATEGORIES);

  const pinnedActive = pinnedCategories.filter((c) => c.total > 0);
  const pinnedSource = pinnedActive.length > 0 ? pinnedActive : pinnedCategories;
  const pinnedOverallPct =
    pinnedSource.length > 0
      ? Math.round(pinnedSource.reduce((sum, c) => sum + c.pct, 0) / pinnedSource.length)
      : 0;

  const allActive = categories.filter((c) => c.total > 0);
  const allOverallPct =
    allActive.length > 0
      ? Math.round(allActive.reduce((sum, c) => sum + c.pct, 0) / allActive.length)
      : 0;

  return {
    overallPct: scope === 'all' ? allOverallPct : pinnedOverallPct,
    pinnedOverallPct,
    allOverallPct,
    pinnedCategories,
  };
}

const KNOWN_ZERO_DROP_DUTY_CIDS = new Set<number>([
  20001, 20002, 20003, 20019, 20020, 20029, 20035, 20053, 20082, 64013, 20102, 20104, 20106,
  20108,
]);

function getActiveMarketScope(worldName?: string): string {
  return resolveMarketScopeTarget(getStoredMarketScope(), worldName);
}

export function formatShortGil(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '0 Gil';
  return `${Math.round(amount).toLocaleString()} Gil`;
}

export function computeCharacterSummaryMetrics(params: {
  character?: LodestoneCharacter | null;
  inventory: InventorySlot[];
  syncedCurrencies?: SyncedCurrencyBalances | null;
  syncedUnlocks?: SyncedCharacterUnlocks | null;
  syncedQuestState?: SyncedQuestState | null;
  appVersion: string;
}): CharacterSummaryMetrics {
  const { character, inventory, syncedCurrencies, syncedUnlocks, syncedQuestState, appVersion } =
    params;

  const equippedItems = Object.values(character?.equippedGear || {});
  const worldName = character?.server || '';
  const profileKey = getTitleCharacterProfileKey(character || undefined);

  const ffxivCollectSummary = loadCachedFfxivCollectSummary(character?.id);

  const physicalOwnershipIndex = buildPhysicalInventoryOwnershipIndex(inventory, equippedItems);
  const syncedUnlockLookup = buildSyncedUnlockLookup(syncedUnlocks);
  const ownedItemIds = new Set<number>(physicalOwnershipIndex.ownedIds);
  const ownedItemNames = new Set<string>(physicalOwnershipIndex.ownedNames);
  syncedUnlockLookup.byId.forEach((id) => ownedItemIds.add(id));
  syncedUnlockLookup.byName.forEach((name) => ownedItemNames.add(name));

  const ownedItemLookup = buildOwnedItemLookup(inventory);
  const unlockedCollectibleSet = buildSyncedCollectibleUnlockSet(syncedUnlocks);

  const inventoryWithEquipped: InventorySlot[] = [...inventory];
  for (const eq of equippedItems) {
    if (!eq || !eq.name) continue;
    const eqId = eq.itemId || Number(eq.id) || 0;
    inventoryWithEquipped.push({
      id: `summary-eq-${eq.slot}-${eqId || eq.name}`,
      itemId: eqId,
      location: 'equipped',
      quantity: 1,
      isHQ: Boolean(eq.isHQ),
      lastUpdated: '',
      item: {
        id: eqId,
        name: eq.name,
        icon: eq.icon || '',
        itemLevel: eq.itemLevel || 1,
        equipLevel: eq.equipLevel,
        rarity: eq.rarity || 'relic',
        category: 'Gear & Glamour',
        description: eq.shortSummary || '',
        stackSize: 1,
        canBeHQ: false,
        utility: {
          expansion: 'Dawntrail',
          verdict: 'bis_gear',
          verdictLabel: 'Equipped',
          verdictReason: '',
          marketBoard: { isTradable: false, marketEstimateGil: 0, vendorSellPrice: 0 },
        },
      },
    });
  }

  // Catalogs shared across multiple endgame & collection milestones
  const titles = loadCachedTitleCatalog()?.titles || [];
  const achievements = loadCachedAchievementCatalog()?.achievements || [];
  const titleState = loadTitleUserTrackingState(profileKey);
  const achState = loadAchievementUserTrackingState(profileKey);

  const activeEquippedTitleId =
    syncedUnlocks?.activeTitleId && syncedUnlocks.activeTitleId > 0
      ? syncedUnlocks.activeTitleId
      : character?.activeTitleId && character.activeTitleId > 0
      ? character.activeTitleId
      : 0;

  const unlockedTitleIdSet = new Set<number>([
    ...(syncedUnlocks?.unlockedTitleIds || []),
    ...(titleState.ffxivCollectUnlockedIds || []),
  ]);
  if (activeEquippedTitleId > 0) unlockedTitleIdSet.add(activeEquippedTitleId);

  const unlockedAchievementIdSet = new Set<number>([
    ...(syncedUnlocks?.unlockedAchievementIds || []),
    ...(achState.ffxivCollectUnlockedIds || []),
  ]);
  for (const t of titles) {
    if (unlockedTitleIdSet.has(t.id) && t.achievementId && t.achievementId > 0) {
      unlockedAchievementIdSet.add(t.achievementId);
    }
  }
  for (const a of achievements) {
    if (a.rewardTitleId && unlockedTitleIdSet.has(a.rewardTitleId)) {
      unlockedAchievementIdSet.add(a.id);
    }
  }

  const unlockedTitleNameSet = new Set<string>();
  for (const t of titles) {
    if (unlockedTitleIdSet.has(t.id)) {
      if (t.name) unlockedTitleNameSet.add(t.name.trim().toLowerCase());
      if (t.femaleName) unlockedTitleNameSet.add(t.femaleName.trim().toLowerCase());
    }
  }
  if (character?.title) unlockedTitleNameSet.add(character.title.trim().toLowerCase());

  const unlockedAchNameSet = new Set<string>();
  for (const a of achievements) {
    if (unlockedAchievementIdSet.has(a.id)) {
      unlockedAchNameSet.add(a.name.trim().toLowerCase());
    }
  }

  const completedQuestSet = new Set<number>([
    ...(syncedQuestState?.completedQuestIds || []),
    ...(syncedUnlocks?.completedQuestIds || []),
  ]);
  const reachableQuests = filterReachableQuests(QUEST_CATALOG, completedQuestSet);

  const syncCatalog = getCachedCompendiumCatalogSync();
  const baseDuties =
    syncCatalog && syncCatalog.duties.length > 0
      ? syncCatalog.duties.filter((d) => d.dutyType !== 'field_operations')
      : COMPENDIUM_DUTIES.filter((d) => d.dutyType !== 'field_operations');
  const fieldOpsDuties = COMPENDIUM_DUTIES.filter((d) => d.dutyType === 'field_operations');
  const cachedLoot = getCachedDutyLootSync();

  const catalogDuties: CompendiumDutySummary[] = [
    ...baseDuties.map((d) => {
      const table = cachedLoot[d.id];
      if (!table) return d;
      return {
        ...d,
        summaryKeys: [
          ...table.rareDrops.map((r) => ({
            name: r.name,
            itemId: r.itemId,
            kind: 'rare' as const,
            isConsumable: true,
            ...(r.unobtainable ? { unobtainable: true, retiredPatch: r.retiredPatch } : {}),
          })),
          ...table.gearDrops.map((g) => ({
            name: g.name,
            itemId: g.itemId,
            kind: 'gear' as const,
            cofferMatch: g.cofferMatch,
            ...(g.unobtainable ? { unobtainable: true, retiredPatch: g.retiredPatch } : {}),
          })),
        ],
      };
    }),
    ...fieldOpsDuties,
  ];

  // =========================================================================
  // COMBAT & ENDGAME
  // =========================================================================

  // 1. Relic Weapons Completed (Final-Stage Combat Relics across Zodiac -> Phantom)
  const detectedCombatRelics = detectSeriesJobWeapons(inventoryWithEquipped);
  let completedCombatRelics = 0;
  let totalCombatRelics = 0;
  let inProgressRelics = 0;
  let completedRelicSeriesCount = 0;
  const emptyRelicProgress = {
    jobSteps: {},
    completedOneTimePrereqs: [],
    dismissedOneTimePrereqs: [],
  };

  for (const series of RELIC_SERIES_CATALOG) {
    let seriesDone = 0;
    for (const job of series.jobs) {
      totalCombatRelics += 1;
      const eff = getEffectiveJobStep(series, job.code, emptyRelicProgress, detectedCombatRelics);
      if (eff.effectiveStep >= series.totalSteps) {
        completedCombatRelics += 1;
        seriesDone += 1;
      } else if (eff.effectiveStep > 0) {
        inProgressRelics += 1;
      }
    }
    if (seriesDone > 0) completedRelicSeriesCount += 1;
  }
  const relicPct =
    totalCombatRelics > 0
      ? Math.min(100, Math.round((completedCombatRelics / totalCombatRelics) * 100))
      : 0;

  // 2. Current Tier Savage & BiS (AAC Heavyweight M9S–M12S, ilvl 790–795)
  const currentSavageTier = RAID_TIER_CATALOG[0];
  const activeJobProfile = character?.activeJob?.name
    ? resolveJobProfile({
        jobName: character.activeJob.name,
        fallbackRole: character.activeJob.role,
      })
    : null;
  const isActiveDohDol =
    activeJobProfile?.role === 'crafter' || activeJobProfile?.role === 'gatherer';

  const COMBAT_BIS_SLOTS = new Set([
    'main_hand',
    'head',
    'body',
    'hands',
    'legs',
    'feet',
    'earrings',
    'necklace',
    'bracelets',
    'ring1',
    'ring2',
  ]);
  if (
    activeJobProfile?.abbr === 'PLD' ||
    activeJobProfile?.abbr === 'GLA' ||
    Boolean(character?.equippedGear?.off_hand)
  ) {
    COMBAT_BIS_SLOTS.add('off_hand');
  }

  let bisEquippedSlots = 0;
  if (!isActiveDohDol) {
    for (const slotKey of COMBAT_BIS_SLOTS) {
      const piece = character?.equippedGear?.[slotKey];
      if (piece && (piece.itemLevel || 0) >= 790) {
        bisEquippedSlots += 1;
      }
    }
  }
  const totalBisGearSlots = COMBAT_BIS_SLOTS.size;

  // Scan current-tier AAC Illustrated: HW Edition I–IV books (49760–49763) & coffers
  const HW_BOOK_IDS = new Set([49760, 49761, 49762, 49763]);
  let hwBooksCount = 0;
  let hwCoffersCount = 0;
  for (const slot of inventory) {
    if (!slot) continue;
    const qty = slot.quantity || 1;
    const itemNameLower = (slot.item?.name || '').trim().toLowerCase();
    if (HW_BOOK_IDS.has(slot.itemId) || itemNameLower.includes('aac illustrated: hw edition')) {
      hwBooksCount += qty;
    } else if (
      itemNameLower.includes('coffer') &&
      (itemNameLower.includes('heavyweight') || itemNameLower.includes('grand champion'))
    ) {
      hwCoffersCount += qty;
    }
  }

  const raidOwnershipIndex = buildRaidOwnershipIndex(inventory, equippedItems);
  const currentTierMatrix = currentSavageTier
    ? scanRaidTierRoleMatrix(currentSavageTier, 'savage', inventory, raidOwnershipIndex)
    : null;

  const useArmoryMatrixForSavage =
    isActiveDohDol && currentTierMatrix && currentTierMatrix.totalUniqueMax > 0;
  const savageBisOwned = useArmoryMatrixForSavage
    ? currentTierMatrix.totalUniqueOwned
    : bisEquippedSlots;
  const savageBisTotal = useArmoryMatrixForSavage
    ? currentTierMatrix.totalUniqueMax
    : totalBisGearSlots;
  const savageBisPct =
    savageBisTotal > 0 ? Math.min(100, Math.round((savageBisOwned / savageBisTotal) * 100)) : 0;
  const savageTokenNote =
    hwBooksCount > 0 && hwCoffersCount > 0
      ? ` · ${hwBooksCount} Books · ${hwCoffersCount} Coffers`
      : hwBooksCount > 0
      ? ` · ${hwBooksCount} Books`
      : hwCoffersCount > 0
      ? ` · ${hwCoffersCount} Coffers`
      : '';
  const savageBisDetail = useArmoryMatrixForSavage
    ? `${savageBisOwned}/${savageBisTotal} Role Pieces${savageTokenNote}`
    : `${bisEquippedSlots}/${totalBisGearSlots} BiS (ilvl 790+)${savageTokenNote}`;

  // 3. Ultimate Totems & Clears (UCoB, UwU, TEA, DSR, TOP, FRU)
  const ULTIMATE_DEFS: Array<{
    id: string;
    totemIds: number[];
    totemNames: string[];
    titleNames: string[];
    achSubstrings: string[];
    weaponIlvl: number;
    weaponRegex: RegExp;
  }> = [
    {
      id: 'ucob',
      totemIds: [21197],
      totemNames: ['dreadwyrm totem'],
      titleNames: ['the legend'],
      achSubstrings: ['binds that bind us', 'unending coil of bahamut'],
      weaponIlvl: 345,
      weaponRegex: /\bultimate$/i,
    },
    {
      id: 'uwu',
      totemIds: [23175],
      totemNames: ['ultima totem'],
      titleNames: ['the ultimate legend'],
      achSubstrings: ["weapon's refrain"],
      weaponIlvl: 375,
      weaponRegex: /\bultima$/i,
    },
    {
      id: 'tea',
      totemIds: [],
      totemNames: ['alexander totem', 'gilded alexander totem'],
      titleNames: ['the perfect legend'],
      achSubstrings: ['when i ruled the world', 'epic of alexander'],
      weaponIlvl: 475,
      weaponRegex: /^ultimate\s+/i,
    },
    {
      id: 'dsr',
      totemIds: [36810],
      totemNames: ['dragonsong totem'],
      titleNames: ["the heavens' legend", 'the heavens’ legend'],
      achSubstrings: ['as you reminisce', "dragonsong's reprise"],
      weaponIlvl: 605,
      weaponRegex: /\bultimate\b|\bof the heavens\b/i,
    },
    {
      id: 'top',
      totemIds: [38951],
      totemNames: ['omega totem'],
      titleNames: ['the alpha legend'],
      achSubstrings: ['omega protocol'],
      weaponIlvl: 635,
      weaponRegex: /\bultimate omega\b/i,
    },
    {
      id: 'fru',
      totemIds: [44743],
      totemNames: ['oracle totem'],
      titleNames: ['genesis of legends'],
      achSubstrings: ['futures rewritten', 'as you wish'],
      weaponIlvl: 735,
      weaponRegex: /\bultimate edenmorn\b/i,
    },
  ];

  let ultCleared = 0;
  let totalUltTotems = 0;
  for (const ult of ULTIMATE_DEFS) {
    let totemCountForUlt = 0;
    let hasUltWeapon = false;
    for (const slot of inventoryWithEquipped) {
      if (!slot) continue;
      const nTrim = slot.item?.name?.trim() || '';
      const nLower = nTrim.toLowerCase();
      if (
        ult.totemIds.includes(slot.itemId) ||
        ult.totemNames.some((tn) => nLower === tn)
      ) {
        totemCountForUlt += slot.quantity || 1;
      } else if (
        slot.item?.itemLevel === ult.weaponIlvl &&
        (slot.item.rarity === 'rare' || slot.item.rarity === 'relic') &&
        ult.weaponRegex.test(nTrim)
      ) {
        hasUltWeapon = true;
      }
    }
    totalUltTotems += totemCountForUlt;

    const hasTitle = ult.titleNames.some((tn) => unlockedTitleNameSet.has(tn));
    const hasAch = Array.from(unlockedAchNameSet).some((an) =>
      ult.achSubstrings.some((sub) => an.includes(sub))
    );
    if (hasTitle || hasAch || hasUltWeapon || totemCountForUlt > 0) {
      ultCleared += 1;
    }
  }
  const ultPct = Math.min(100, Math.round((ultCleared / ULTIMATE_DEFS.length) * 100));

  // =========================================================================
  // FIELD OPERATIONS & SIDE CONTENT
  // =========================================================================

  // 4. Eureka & Bozja Progression
  const fieldOpsSummary = deriveFieldOperationsSyncSummary({
    inventory,
    character,
    syncedUnlocks,
    syncedQuestState,
  });

  const eurekaLevel = Math.min(60, Math.max(0, fieldOpsSummary.eurekaElementalLevel || 0));
  const bozjaRank = Math.min(25, Math.max(0, fieldOpsSummary.bozjaResistanceRank || 0));
  const bozjaLostOwned = fieldOpsSummary.bozjaDiscoveredCount;
  const bozjaLostTotal = BOZJA_LOST_ACTIONS.length;
  const eurekaLogosOwned =
    fieldOpsSummary.eurekaLogosUnlockedCount !== null
      ? Math.min(EUREKA_LOGOS_ACTIONS.length, fieldOpsSummary.eurekaLogosUnlockedCount)
      : fieldOpsSummary.eurekaLogosManipulatorVerified
      ? EUREKA_LOGOS_ACTIONS.length
      : 0;
  const eurekaLogosTotal = EUREKA_LOGOS_ACTIONS.length;
  const fieldZoneClears = fieldOpsSummary.eurekaClearedCount + fieldOpsSummary.bozjaClearedCount;
  const fieldZoneTotal = EUREKA_MILESTONES.length + BOZJA_MILESTONES.length;

  const fieldArmorOwned = inventoryWithEquipped.filter((slot) => {
    const n = slot?.item?.name || '';
    return /\bElemental\b.*\+2|\bAugmented Law's Order\b|\bBlade's\b|\bPhyseos\b/i.test(n);
  }).length;

  const eurekaBozjaOwned =
    eurekaLevel + bozjaRank + bozjaLostOwned + eurekaLogosOwned + fieldZoneClears;
  const eurekaBozjaTotal = 60 + 25 + bozjaLostTotal + eurekaLogosTotal + fieldZoneTotal;
  const eurekaBozjaPct =
    eurekaBozjaTotal > 0 ? Math.min(100, Math.round((eurekaBozjaOwned / eurekaBozjaTotal) * 100)) : 0;

  // 5. Deep Dungeons & Criterion (PotD / HoH / Orthos / Pilgrim's Traverse / Criterion)
  const DEEP_VARIANT_GENRES = new Set([
    'Palace of the Dead',
    'Heaven-on-High',
    'Eureka Orthos',
    'Variant Dungeons',
    "Pilgrim's Traverse",
  ]);
  let deepVariantQuestsDone = 0;
  let deepVariantQuestsTotal = 0;
  for (const q of reachableQuests) {
    if (DEEP_VARIANT_GENRES.has(q.genre)) {
      deepVariantQuestsTotal += 1;
      if (completedQuestSet.has(q.id)) deepVariantQuestsDone += 1;
    }
  }

  const VARIANT_DUTY_IDS = new Set([
    'ew-sildihn-subterrane',
    'ew-mount-rokkon',
    'ew-aloalo-island',
  ]);
  let variantDropsOwned = 0;
  let variantDropsTotal = 0;
  for (const duty of catalogDuties) {
    if (!VARIANT_DUTY_IDS.has(duty.id)) continue;
    const prog = computeDutyProgress(duty, ownedItemLookup, unlockedCollectibleSet);
    variantDropsOwned += prog.collected;
    variantDropsTotal += prog.total;
  }

  const DEEP_VARIANT_ACH_REGEX =
    /\b(palace of the dead|heaven-on-high|eureka orthos|pilgrim's traverse|sil'dihn|mount rokkon|aloalo|necromancer|lone hero|once and future|epic hero|deep dungeon|criterion)\b/i;
  let deepVariantAchDone = 0;
  let deepVariantAchTotal = 0;
  for (const a of achievements) {
    const text = `${a.categoryName} ${a.name} ${a.description}`;
    if (DEEP_VARIANT_ACH_REGEX.test(text)) {
      deepVariantAchTotal += 1;
      if (unlockedAchievementIdSet.has(a.id)) deepVariantAchDone += 1;
    }
  }

  let deepWeaponsCount = 0;
  for (const slot of inventoryWithEquipped) {
    const n = slot?.item?.name || '';
    if (/\b(Padjali|Kinna|Empyrean|Orthos)\b/i.test(n) && slot?.item?.category === 'Gear & Glamour') {
      deepWeaponsCount += 1;
    }
  }

  const deepDungeonsOwned = variantDropsOwned + deepVariantQuestsDone + deepVariantAchDone;
  const deepDungeonsTotal = variantDropsTotal + deepVariantQuestsTotal + deepVariantAchTotal;
  const deepDungeonsPct =
    deepDungeonsTotal > 0
      ? Math.min(100, Math.round((deepDungeonsOwned / deepDungeonsTotal) * 100))
      : 0;

  // 6. Blue Mage & Masked Carnivale
  let bluAchDone = 0;
  let bluAchTotal = 0;
  const BLU_ACH_REGEX =
    /\b(blue mage|masked carnivale|carnivale|true blue|blue blood|morbol|azure and|golden blue|master of the carnivale)\b/i;
  for (const a of achievements) {
    const text = `${a.categoryName} ${a.name} ${a.description}`;
    if (a.categoryName.toLowerCase() === 'blue mage' || BLU_ACH_REGEX.test(text)) {
      bluAchTotal += 1;
      if (unlockedAchievementIdSet.has(a.id)) bluAchDone += 1;
    }
  }

  let bluQuestsDone = 0;
  let bluQuestsTotal = 0;
  for (const q of reachableQuests) {
    if (q.genre === 'Blue Mage Quests') {
      bluQuestsTotal += 1;
      if (completedQuestSet.has(q.id)) bluQuestsDone += 1;
    }
  }

  const bluSpellsOwned = ffxivCollectSummary?.spells?.count || 0;
  const bluSpellsTotal = ffxivCollectSummary?.spells?.total || 0;
  const charJobs = Array.isArray(character?.jobs) ? character!.jobs! : [];
  const bluJobLevel = Number(
    charJobs.find(
      (j) =>
        j.name?.trim().toUpperCase() === 'BLU' ||
        j.name?.toLowerCase().includes('blue mage')
    )?.level || 0
  );

  const blueMageOwned = bluSpellsOwned + bluAchDone + bluQuestsDone;
  const blueMageTotal = bluSpellsTotal + bluAchTotal + bluQuestsTotal;
  const blueMagePct =
    blueMageTotal > 0 ? Math.min(100, Math.round((blueMageOwned / blueMageTotal) * 100)) : 0;
  const blueMageDetail =
    bluSpellsTotal > 0
      ? `${bluSpellsOwned}/${bluSpellsTotal} Spells · ${bluAchDone}/${bluAchTotal} Carnivale`
      : bluJobLevel > 0
      ? `Lv.${bluJobLevel} BLU · ${bluAchDone}/${bluAchTotal} Achievs`
      : `${bluAchDone}/${bluAchTotal} Achievs · ${bluQuestsDone}/${bluQuestsTotal} Quests`;

  // =========================================================================
  // COLLECTIONS & PRESTIGE
  // =========================================================================

  const cachedCategoryCollectibles = getCachedCategoryCollectiblesSync() || [];

  // 7. Mounts Collected
  const seenMountKeys = new Set<string>();
  let localMatchedMounts = 0;
  const exTrialSummary = scanExTrialTotems(inventory, syncedUnlocks);
  for (const trial of exTrialSummary) {
    if (trial.isMountObtained && trial.mountName) {
      const k = normalizeCollectibleMatchName(trial.mountName);
      if (k && !seenMountKeys.has(k)) {
        seenMountKeys.add(k);
        localMatchedMounts += 1;
      }
    }
  }
  for (const item of cachedCategoryCollectibles) {
    if (item.category !== 'Mounts') continue;
    const k = normalizeCollectibleMatchName(item.name);
    if (!k || seenMountKeys.has(k)) continue;
    if (
      isCollectibleUnlockedInSet(unlockedCollectibleSet, item.name, item.itemId) ||
      (item.itemId ? ownedItemLookup.byId.has(item.itemId) : false) ||
      ownedItemLookup.byName.has(k)
    ) {
      seenMountKeys.add(k);
      localMatchedMounts += 1;
    }
  }
  for (const cat of CURRENCY_CHEAT_SHEET_DATA) {
    for (const ex of cat.exchanges) {
      if (ex.category !== 'Mount') continue;
      const k = normalizeCollectibleMatchName(ex.representativeItemName || ex.name);
      if (!k || seenMountKeys.has(k)) continue;
      if (
        detectCollectibleOwnership(
          ex,
          inventory,
          syncedUnlockLookup,
          equippedItems,
          physicalOwnershipIndex
        ).isOwned
      ) {
        seenMountKeys.add(k);
        localMatchedMounts += 1;
      }
    }
  }
  const mountsOwned = Math.max(
    syncedUnlocks?.unlockedMountIds?.length || 0,
    ffxivCollectSummary?.mounts?.count || 0,
    localMatchedMounts
  );
  const mountsTotal = Math.max(ffxivCollectSummary?.mounts?.total || 0, mountsOwned, 318);
  const mountsPct =
    mountsTotal > 0 ? Math.min(100, Math.round((mountsOwned / mountsTotal) * 100)) : 0;

  // 8. Minions Collected
  const seenMinionKeys = new Set<string>();
  let localMatchedMinions = 0;
  for (const item of cachedCategoryCollectibles) {
    if (item.category !== 'Minions') continue;
    const k = normalizeCollectibleMatchName(item.name);
    if (!k || seenMinionKeys.has(k)) continue;
    if (
      isCollectibleUnlockedInSet(unlockedCollectibleSet, item.name, item.itemId) ||
      (item.itemId ? ownedItemLookup.byId.has(item.itemId) : false) ||
      ownedItemLookup.byName.has(k)
    ) {
      seenMinionKeys.add(k);
      localMatchedMinions += 1;
    }
  }
  for (const cat of CURRENCY_CHEAT_SHEET_DATA) {
    for (const ex of cat.exchanges) {
      if (ex.category !== 'Minion') continue;
      const k = normalizeCollectibleMatchName(ex.representativeItemName || ex.name);
      if (!k || seenMinionKeys.has(k)) continue;
      if (
        detectCollectibleOwnership(
          ex,
          inventory,
          syncedUnlockLookup,
          equippedItems,
          physicalOwnershipIndex
        ).isOwned
      ) {
        seenMinionKeys.add(k);
        localMatchedMinions += 1;
      }
    }
  }
  const minionsOwned = Math.max(
    syncedUnlocks?.unlockedMinionIds?.length || 0,
    ffxivCollectSummary?.minions?.count || 0,
    localMatchedMinions
  );
  const minionsTotal = Math.max(ffxivCollectSummary?.minions?.total || 0, minionsOwned, 520);
  const minionsPct =
    minionsTotal > 0 ? Math.min(100, Math.round((minionsOwned / minionsTotal) * 100)) : 0;

  // 9. Triple Triad Cards
  const cachedTriad = loadCachedTripleTriadCatalog();
  const cardsCatalog =
    cachedTriad && cachedTriad.cards.length > 0 ? cachedTriad.cards : CURATED_TRIPLE_TRIAD_CARDS;
  const unlockedCardIdSet = new Set<number>(
    (syncedUnlocks?.unlockedCardIds || []).filter((id) => Number.isFinite(id) && id > 0)
  );

  let catalogOwnedCards = 0;
  for (const card of cardsCatalog) {
    const isOwned =
      unlockedCardIdSet.has(card.id) ||
      unlockedCollectibleSet.has(`card:${card.id}`) ||
      isCollectibleUnlockedInSet(unlockedCollectibleSet, card.itemName, card.itemId) ||
      isCollectibleUnlockedInSet(unlockedCollectibleSet, `${card.name} Card`) ||
      unlockedCollectibleSet.has(normalizeTriadItemKey(`${card.name} Card`));
    if (isOwned) catalogOwnedCards += 1;
  }
  const ownedCardsCount = Math.max(
    catalogOwnedCards,
    unlockedCardIdSet.size,
    ffxivCollectSummary?.triad?.count || 0
  );
  const cardsDenominator = Math.max(
    cardsCatalog.length,
    TRIPLE_TRIAD_TOTAL_REFERENCE,
    ffxivCollectSummary?.triad?.total || 0,
    ownedCardsCount
  );
  const cardsPct =
    cardsDenominator > 0
      ? Math.min(100, Math.round((ownedCardsCount / cardsDenominator) * 100))
      : 0;

  // 10. Orchestrion Rolls
  const seenOrchestrionKeys = new Set<string>();
  for (const rawName of syncedUnlocks?.unlockedItemNames || []) {
    const lower = String(rawName || '').trim().toLowerCase();
    if (lower.endsWith(' orchestrion roll')) {
      seenOrchestrionKeys.add(lower);
    }
  }
  for (const slot of inventory) {
    const lower = slot?.item?.name?.trim().toLowerCase() || '';
    if (lower.endsWith(' orchestrion roll')) {
      seenOrchestrionKeys.add(lower);
    }
  }
  const orchestrionOwned = Math.max(
    syncedUnlocks?.unlockedOrchestrionIds?.length || 0,
    ffxivCollectSummary?.orchestrions?.count || 0,
    seenOrchestrionKeys.size
  );
  const orchestrionTotal = Math.max(
    ffxivCollectSummary?.orchestrions?.total || 0,
    orchestrionOwned,
    710
  );
  const orchestrionPct =
    orchestrionTotal > 0 ? Math.min(100, Math.round((orchestrionOwned / orchestrionTotal) * 100)) : 0;

  // 11. Titles & Achievements (Achievement Points + Rare Prestige Titles)
  let unlockedTitlesCount = 0;
  let rareTitlesUnlocked = 0;
  if (titles.length > 0) {
    for (const t of titles) {
      if (unlockedTitleIdSet.has(t.id)) {
        unlockedTitlesCount += 1;
        if (t.rarityPercent !== null && t.rarityPercent < 10) {
          rareTitlesUnlocked += 1;
        }
      }
    }
  } else {
    unlockedTitlesCount = unlockedTitleIdSet.size;
  }

  let localEarnedAchPoints = 0;
  let localTotalAchPoints = 0;
  for (const a of achievements) {
    const pts = Number(a.points) || 0;
    localTotalAchPoints += pts;
    if (unlockedAchievementIdSet.has(a.id)) {
      localEarnedAchPoints += pts;
    }
  }

  const earnedAchPoints = Math.max(
    localEarnedAchPoints,
    ffxivCollectSummary?.achievements?.points || 0
  );
  const totalAchPoints = Math.max(
    localTotalAchPoints,
    ffxivCollectSummary?.achievements?.pointsTotal || 0,
    earnedAchPoints
  );

  const honorsOwned = totalAchPoints > 0 ? earnedAchPoints : unlockedTitlesCount + unlockedAchievementIdSet.size;
  const honorsTotal = totalAchPoints > 0 ? totalAchPoints : Math.max(1, titles.length + achievements.length);
  const honorsPct =
    honorsTotal > 0 ? Math.min(100, Math.round((honorsOwned / honorsTotal) * 100)) : 0;
  const honorsDetail =
    rareTitlesUnlocked > 0
      ? `${earnedAchPoints.toLocaleString()} Pts · ${unlockedTitlesCount} Titles (${rareTitlesUnlocked} Rare)`
      : `${earnedAchPoints.toLocaleString()} Pts · ${unlockedTitlesCount} Titles`;

  // 12. Big Fish & Gathering Log (Regional Folklore Tomes + Big Fish / Gatherer Honors)
  const DT_FOLKLORE_IDS = new Set([43878, 43879, 43880, 43881, 43882, 43883, 43884, 43885, 43886]);
  const FOLKLORE_NAME_REGEX = /^tome of (geological|botanical|ichthyological) folklore\b/i;
  const ownedFolkloreKeys = new Set<string>();
  for (const id of ownedItemIds) {
    if (DT_FOLKLORE_IDS.has(id)) {
      ownedFolkloreKeys.add(`id:${id}`);
    }
  }
  for (const rawName of ownedItemNames) {
    if (FOLKLORE_NAME_REGEX.test(rawName)) {
      ownedFolkloreKeys.add(rawName);
    }
  }
  const folkloreCount = Math.min(45, ownedFolkloreKeys.size);
  const folkloreTotal = 45;

  const BIG_FISH_GATHER_ACH_REGEX =
    /\b(big fish|i caught that|legendary|ocean fishing|folklore|feast of famine|final fish|neptunian|fisher|gathering log|miner|botanist)\b/i;
  let fishGatherAchDone = 0;
  let fishGatherAchTotal = 0;
  for (const a of achievements) {
    const catLower = a.categoryName.toLowerCase();
    const text = `${a.categoryName} ${a.name} ${a.description}`;
    if (
      catLower === 'fisher' ||
      catLower === 'miner' ||
      catLower === 'botanist' ||
      catLower === 'gathering' ||
      BIG_FISH_GATHER_ACH_REGEX.test(text)
    ) {
      fishGatherAchTotal += 1;
      if (unlockedAchievementIdSet.has(a.id)) fishGatherAchDone += 1;
    }
  }

  let fishQuestsDone = 0;
  let fishQuestsTotal = 0;
  for (const q of reachableQuests) {
    if (
      q.genre === 'Fisher Quests' ||
      /\b(feast of famine|factual folklore|big, big fish|way of the fisher|go big or go home)\b/i.test(
        q.name
      )
    ) {
      fishQuestsTotal += 1;
      if (completedQuestSet.has(q.id)) fishQuestsDone += 1;
    }
  }

  const bigFishOwned = folkloreCount + fishGatherAchDone + fishQuestsDone;
  const bigFishTotal = folkloreTotal + fishGatherAchTotal + fishQuestsTotal;
  const bigFishPct =
    bigFishTotal > 0 ? Math.min(100, Math.round((bigFishOwned / bigFishTotal) * 100)) : 0;

  // -------------------------------------------------------------------------
  // Header Character Title & Active Job Label
  // -------------------------------------------------------------------------
  const resolvedTitle = resolveVerifiedEquippedTitle({
    syncedActiveTitleId: syncedUnlocks?.activeTitleId,
    characterActiveTitleId: character?.activeTitleId,
    characterTitle: character?.title,
    freeCompany: character?.freeCompany,
    titles,
  });
  const equippedTitle = resolvedTitle.matchedTitle?.name || '';

  const jobLevelNum =
    character?.activeJob?.level && Number(character.activeJob.level) > 0
      ? Math.floor(Number(character.activeJob.level))
      : 0;
  const jobLevel = jobLevelNum > 0 ? `Lv${jobLevelNum} ` : '';
  const jobName = character?.activeJob?.name ? formatJobName(character.activeJob.name) : '';
  const activeJobLabel = jobName ? `${jobLevel}${jobName}` : 'Adventurer';

  const completionBreakdown: SummaryCategoryMetric[] = [
    {
      id: 'relic_weapons',
      group: 'combat',
      label: 'Relic Weapons Completed',
      subtitle: 'Final-Stage Combat Relics (6 Series)',
      owned: completedCombatRelics,
      total: totalCombatRelics,
      pct: relicPct,
      secondaryOwned: completedRelicSeriesCount,
      detailText:
        inProgressRelics > 0
          ? `${completedCombatRelics}/${totalCombatRelics} Relics · ${inProgressRelics} WIP`
          : `${completedCombatRelics}/${totalCombatRelics} Relics · ${completedRelicSeriesCount}/6 Series`,
    },
    {
      id: 'savage_bis',
      group: 'combat',
      label: 'Current Tier Savage & BiS',
      subtitle: 'AAC Heavyweight (M9S–M12S)',
      owned: savageBisOwned,
      total: savageBisTotal,
      pct: savageBisPct,
      secondaryOwned: hwBooksCount,
      detailText: savageBisDetail,
    },
    {
      id: 'ultimate_totems',
      group: 'combat',
      label: 'Ultimate Totems & Clears',
      subtitle: 'UCoB · UwU · TEA · DSR · TOP · FRU',
      owned: ultCleared,
      total: ULTIMATE_DEFS.length,
      pct: ultPct,
      secondaryOwned: totalUltTotems,
      detailText: `${ultCleared} / ${ULTIMATE_DEFS.length} Cleared · ${totalUltTotems} Totems`,
    },
    {
      id: 'eureka_bozja',
      group: 'field_ops',
      label: 'Eureka & Bozja Progression',
      subtitle: 'EL / Rank · Lost & Logos · Zones',
      owned: eurekaBozjaOwned,
      total: eurekaBozjaTotal,
      pct: eurekaBozjaPct,
      secondaryOwned: fieldArmorOwned,
      detailText:
        fieldArmorOwned > 0
          ? `EL ${eurekaLevel}/60 · Rank ${bozjaRank}/25 · ${fieldArmorOwned} Gear`
          : `EL ${eurekaLevel}/60 · Rank ${bozjaRank}/25 · ${bozjaLostOwned + eurekaLogosOwned}/${bozjaLostTotal + eurekaLogosTotal} Actions`,
    },
    {
      id: 'deep_dungeons',
      group: 'field_ops',
      label: 'Deep Dungeons & Criterion',
      subtitle: 'PotD · HoH · Orthos · Criterion',
      owned: deepDungeonsOwned,
      total: deepDungeonsTotal,
      pct: deepDungeonsPct,
      secondaryOwned: deepWeaponsCount,
      detailText: `${deepVariantAchDone}/${deepVariantAchTotal} Achievs · ${variantDropsOwned}/${variantDropsTotal} Variant`,
    },
    {
      id: 'blue_mage',
      group: 'field_ops',
      label: 'Blue Mage & Masked Carnivale',
      subtitle: 'Spellbook · Carnivale · Blue Quests',
      owned: blueMageOwned,
      total: blueMageTotal,
      pct: blueMagePct,
      detailText: blueMageDetail,
    },
    {
      id: 'mounts',
      group: 'collections',
      label: 'Mounts Collected',
      subtitle: 'Mount Guide & Unlocked Whistles',
      owned: mountsOwned,
      total: mountsTotal,
      pct: mountsPct,
      detailText: `${mountsOwned.toLocaleString()} / ${mountsTotal.toLocaleString()} Mounts`,
    },
    {
      id: 'minions',
      group: 'collections',
      label: 'Minions Collected',
      subtitle: 'Minion Guide & Companions',
      owned: minionsOwned,
      total: minionsTotal,
      pct: minionsPct,
      detailText: `${minionsOwned.toLocaleString()} / ${minionsTotal.toLocaleString()} Minions`,
    },
    {
      id: 'triple_triad',
      group: 'collections',
      label: 'Triple Triad Cards',
      subtitle: 'Triple Triad Codex',
      owned: ownedCardsCount,
      total: cardsDenominator,
      pct: cardsPct,
      detailText: `${ownedCardsCount.toLocaleString()} / ${cardsDenominator.toLocaleString()} Cards`,
    },
    {
      id: 'orchestrion',
      group: 'collections',
      label: 'Orchestrion Rolls',
      subtitle: 'Unlocked Music Rolls',
      owned: orchestrionOwned,
      total: orchestrionTotal,
      pct: orchestrionPct,
      detailText: `${orchestrionOwned.toLocaleString()} / ${orchestrionTotal.toLocaleString()} Rolls`,
    },
    {
      id: 'titles_achievements',
      group: 'collections',
      label: 'Titles & Achievements',
      subtitle: 'Achievement Points & Rare Titles',
      owned: honorsOwned,
      total: honorsTotal,
      pct: honorsPct,
      secondaryOwned: unlockedTitlesCount,
      detailText: honorsDetail,
    },
    {
      id: 'big_fish_gathering',
      group: 'collections',
      label: 'Big Fish & Gathering Log',
      subtitle: 'Folklore Tomes & Fishing Honors',
      owned: bigFishOwned,
      total: bigFishTotal,
      pct: bigFishPct,
      secondaryOwned: folkloreCount,
      detailText: `${folkloreCount}/${folkloreTotal} Folklore · ${fishGatherAchDone}/${fishGatherAchTotal} Achievs`,
    },
  ];

  const activeCategories = completionBreakdown.filter((c) => c.total > 0);
  const overallPct =
    activeCategories.length > 0
      ? Math.round(activeCategories.reduce((sum, c) => sum + c.pct, 0) / activeCategories.length)
      : 0;

  // -------------------------------------------------------------------------
  // Storage & Gil Valuation Metrics
  // -------------------------------------------------------------------------
  const savedRetainers = loadRetainerNames();
  const slotCountsByLocation = new Map<string, number>();
  let totalItemUnits = 0;

  for (const slot of inventory) {
    if (!slot) continue;
    totalItemUnits += slot.quantity || 0;
    if (slot.location) {
      slotCountsByLocation.set(slot.location, (slotCountsByLocation.get(slot.location) || 0) + 1);
    }
  }

  let maxRetainerFound = 0;
  Object.entries(savedRetainers).forEach(([key, name]) => {
    if (key.startsWith('retainer_') && typeof name === 'string') {
      const num = parseInt(key.replace('retainer_', ''), 10);
      const clean = name.trim();
      if (!isNaN(num) && num >= 1 && num <= 10 && clean && !clean.includes('Span<') && !clean.includes('System.')) {
        if (num > maxRetainerFound) maxRetainerFound = num;
      }
    }
  });
  for (const slot of inventory) {
    const targetRetLoc = slot.location === 'retainer_equipped' ? slot.retainerId : slot.location;
    if (targetRetLoc?.startsWith('retainer_') && targetRetLoc !== 'retainer_equipped') {
      const num = parseInt(targetRetLoc.replace('retainer_', ''), 10);
      const rName = cleanRetainerDisplayName(slot.retainerName);
      if (!isNaN(num) && (rName || (slotCountsByLocation.get(targetRetLoc) || 0) > 0)) {
        if (num > maxRetainerFound) maxRetainerFound = Math.min(10, num);
      }
    }
  }

  let retainerUsedSlots = 0;
  for (let i = 1; i <= maxRetainerFound; i++) {
    retainerUsedSlots += slotCountsByLocation.get(`retainer_${i}`) || 0;
  }
  const retainerMaxSlots = maxRetainerFound * 175;

  const activeScope = getStoredMarketScope();
  const homeWorld = resolveValidWorldName(worldName) || DEFAULT_UNIVERSALIS_WORLD;
  const cachedPrices = getAllFreshCachedPrices(getActiveMarketScope(worldName));
  let totalMarketGil = 0;
  for (const curr of inventory) {
    if (!curr || !curr.item) continue;
    if (
      curr.location === 'glamour_dresser' ||
      curr.location === 'armoire' ||
      curr.location === 'equipped' ||
      curr.location === 'retainer_equipped'
    ) {
      continue;
    }
    const mb = curr.item.utility?.marketBoard;
    if (curr.item.utility?.isUntradable || mb?.isTradable === false) continue;

    const itemId = curr.itemId || curr.item.id;
    const cached = cachedPrices[itemId];
    if (cached) {
      if (!cached.isTradable) continue;
      const unitGil = getEffectiveMarketPrice(cached, curr.isHQ, homeWorld);
      if (unitGil > 0) totalMarketGil += unitGil * (curr.quantity || 1);
      continue;
    }
    const mbWorld = resolveValidWorldName(mb?.marketWorldName);
    const isForeignWorldFallback =
      activeScope === 'home' &&
      Boolean(mbWorld) &&
      mbWorld!.toLowerCase() !== homeWorld.toLowerCase();
    if (
      !isForeignWorldFallback &&
      mb?.isTradable &&
      mb?.isLiveUniversalis &&
      (mb.marketEstimateGil || 0) > 0
    ) {
      totalMarketGil += mb.marketEstimateGil! * (curr.quantity || 1);
    }
  }

  // Include pocket Gil if present in syncedCurrencies or raw Gil slot
  const walletGil =
    typeof syncedCurrencies?.gil === 'number' && syncedCurrencies.gil > 0
      ? syncedCurrencies.gil
      : 0;
  const bagGil = inventory
    .filter((s) => s && (s.itemId === 1 || s.item?.name?.toLowerCase() === 'gil'))
    .reduce((sum, s) => sum + (s.quantity || 0), 0);

  const combinedGil = totalMarketGil + Math.max(walletGil, bagGil);

  return {
    characterName: character?.name?.trim() || 'Warrior of Light',
    avatarUrl: character?.avatar?.trim() || '',
    server: character?.server?.trim() || 'Excalibur',
    datacenter:
      inferDataCenterForWorld(character?.server?.trim() || 'Excalibur') ||
      character?.datacenter?.trim() ||
      'Primal',
    activeJobLabel,
    equippedTitle,
    overallPct,
    achievementPoints: earnedAchPoints,
    achievementPointsTotal: totalAchPoints,
    completedRelics: completedCombatRelics,
    totalRelics: totalCombatRelics,
    completionBreakdown,
    storageMetrics: {
      trackedSlots: inventory.length,
      totalItemUnits,
      retainerCount: maxRetainerFound,
      retainerUsedSlots,
      retainerMaxSlots,
      totalMarketGil: Math.round(combinedGil),
    },
    patchLabel: 'Dawntrail 7.5',
    appVersion: appVersion || '1.7.3',
    generatedAt: new Date().toISOString(),
  };
}

export function buildCharacterSnapshotJson(
  metrics: CharacterSummaryMetrics
): CharacterCompletionSnapshotJson {
  return {
    schemaVersion: 1,
    appVersion: metrics.appVersion,
    patchLabel: metrics.patchLabel,
    exportedAt: metrics.generatedAt,
    character: {
      name: metrics.characterName,
      server: metrics.server,
      datacenter: metrics.datacenter,
      activeJobLabel: metrics.activeJobLabel,
      equippedTitle: metrics.equippedTitle,
    },
    overallPct: metrics.overallPct,
    achievementPoints: metrics.achievementPoints,
    completedRelics: metrics.completedRelics,
    completionBreakdown: metrics.completionBreakdown.map((c) => ({ ...c })),
    storageMetrics: { ...metrics.storageMetrics },
  };
}

export function parseCharacterSnapshotJson(rawText: string): {
  snapshot: CharacterCompletionSnapshotJson | null;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object') {
      return { snapshot: null, error: 'Snapshot file is not a valid JSON object.' };
    }
    if (
      typeof parsed.overallPct !== 'number' ||
      !Array.isArray(parsed.completionBreakdown) ||
      !parsed.character ||
      !parsed.storageMetrics
    ) {
      return {
        snapshot: null,
        error: 'Unrecognized JSON format. Please upload a Snapshot JSON exported from Eorzea Loot Ledger.',
      };
    }
    return { snapshot: parsed as CharacterCompletionSnapshotJson };
  } catch {
    return { snapshot: null, error: 'Unable to parse Snapshot JSON file.' };
  }
}

export function computeSnapshotDeltas(
  current: CharacterSummaryMetrics,
  previous: CharacterCompletionSnapshotJson | null,
  pinnedCategories?: SummaryCategoryId[],
  overallScope: SummaryOverallScope = 'all'
): SnapshotComparisonDeltas | null {
  if (!previous) return null;

  const prevById = new Map<string, SummaryCategoryMetric>();
  for (const cat of previous.completionBreakdown || []) {
    if (!cat?.id) continue;
    const rawId = String(cat.id);
    const mapped = LEGACY_SUMMARY_CATEGORY_MAP[rawId] || rawId;
    if (!prevById.has(mapped)) {
      prevById.set(mapped, cat);
    }
  }

  const categoriesById: Partial<Record<SummaryCategoryId, CategorySnapshotDelta>> = {};
  for (const curCat of current.completionBreakdown) {
    const prevCat = prevById.get(curCat.id);
    if (prevCat) {
      categoriesById[curCat.id] = {
        pctDelta: curCat.pct - (Number(prevCat.pct) || 0),
        ownedDelta: curCat.owned - (Number(prevCat.owned) || 0),
      };
    }
  }

  let currentOverall = current.overallPct;
  let prevOverall = Number(previous.overallPct) || 0;
  if (overallScope === 'pinned' && Array.isArray(pinnedCategories) && pinnedCategories.length > 0) {
    const curPinned = computeOverallCompletionFromCategories(
      current.completionBreakdown,
      pinnedCategories,
      'pinned'
    );
    currentOverall = curPinned.overallPct;

    const prevMatched = pinnedCategories
      .map((id) => prevById.get(id))
      .filter((c): c is SummaryCategoryMetric => Boolean(c) && (Number(c.total) || 0) > 0);
    if (prevMatched.length > 0) {
      prevOverall = Math.round(
        prevMatched.reduce((sum, c) => sum + (Number(c.pct) || 0), 0) / prevMatched.length
      );
    }
  }

  const prevAchPoints =
    typeof previous.achievementPoints === 'number'
      ? previous.achievementPoints
      : undefined;
  const prevRelics =
    typeof previous.completedRelics === 'number'
      ? previous.completedRelics
      : prevById.get('relic_weapons')?.owned;

  return {
    overallPctDelta: currentOverall - prevOverall,
    categoriesById,
    ...(typeof prevAchPoints === 'number'
      ? { achievementPointsDelta: current.achievementPoints - prevAchPoints }
      : {}),
    ...(typeof prevRelics === 'number'
      ? { completedRelicsDelta: current.completedRelics - prevRelics }
      : {}),
    trackedSlotsDelta:
      current.storageMetrics.trackedSlots - (Number(previous.storageMetrics.trackedSlots) || 0),
    totalItemUnitsDelta:
      current.storageMetrics.totalItemUnits - (Number(previous.storageMetrics.totalItemUnits) || 0),
    totalMarketGilDelta:
      current.storageMetrics.totalMarketGil - (Number(previous.storageMetrics.totalMarketGil) || 0),
  };
}

export function buildCardExportFileBaseName(characterName: string): string {
  const slug = (characterName || 'character')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'character';
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `eorzea-loot-ledger-${slug}-${yyyy}-${mm}-${dd}`;
}

// ============================================================================
// Pure High-DPI HTML5 Canvas2D Summary Card Renderer (Zero external CORS risk)
// ============================================================================

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fillAndStrokeRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fillStyle: string | CanvasGradient,
  strokeStyle?: string,
  lineWidth: number = 1
) {
  drawRoundedRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fillStyle;
  ctx.fill();
  if (strokeStyle && lineWidth > 0) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawTruncatedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number
): number {
  let output = text;
  if (ctx.measureText(output).width > maxWidth) {
    while (output.length > 1 && ctx.measureText(`${output}…`).width > maxWidth) {
      output = output.slice(0, -1);
    }
    output = `${output}…`;
  }
  ctx.fillText(output, x, y);
  return ctx.measureText(output).width;
}

// Exact Eorzea Loot Ledger header crest SVG (matches Header.tsx #brand-logo & public/icon.png)
const EORZEA_LOOT_LEDGER_CREST_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <defs>
    <linearGradient id="frameGrad" x1="6" y1="58" x2="58" y2="6" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#C9A227"/>
      <stop offset="50%" stop-color="#06B6D4"/>
      <stop offset="100%" stop-color="#E5C358"/>
    </linearGradient>
    <radialGradient id="aetherGlow" cx="50%" cy="50%" r="48%">
      <stop offset="0%" stop-color="#22D3EE" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#07090E" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="goldRing" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#E5C358"/>
      <stop offset="50%" stop-color="#C9A227"/>
      <stop offset="100%" stop-color="#FDE68A"/>
    </linearGradient>
    <linearGradient id="crystalMain" x1="32" y1="6" x2="32" y2="58" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#CFFAFE"/>
      <stop offset="45%" stop-color="#22D3EE"/>
      <stop offset="100%" stop-color="#0891B2"/>
    </linearGradient>
    <linearGradient id="crystalDark" x1="32" y1="12" x2="44" y2="54" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#06B6D4"/>
      <stop offset="100%" stop-color="#164E63"/>
    </linearGradient>
  </defs>
  <rect x="2" y="2" width="60" height="60" rx="14" fill="#07090E" stroke="url(#frameGrad)" stroke-width="3"/>
  <rect x="5" y="5" width="54" height="54" rx="11" fill="url(#aetherGlow)"/>
  <circle cx="32" cy="32" r="20.5" stroke="url(#goldRing)" stroke-width="1.6" stroke-opacity="0.7" stroke-dasharray="7.5 4.2"/>
  <path d="M32 6.5V11M32 53V57.5M6.5 32H11M53 32H57.5" stroke="url(#goldRing)" stroke-width="2.1" stroke-linecap="round" stroke-opacity="0.9"/>
  <path d="M16 25.5L19 32L16 38.5L13 32Z" fill="#22D3EE" fill-opacity="0.9"/>
  <path d="M48 25.5L51 32L48 38.5L45 32Z" fill="#22D3EE" fill-opacity="0.9"/>
  <polygon points="32,11 23,29.5 32,53" fill="url(#crystalMain)"/>
  <polygon points="32,11 41,29.5 32,53" fill="url(#crystalDark)"/>
  <polygon points="32,18 27,29.5 32,44.5 37,29.5" fill="#A5F3FC" fill-opacity="0.35"/>
  <polygon points="32,11 41,29.5 32,53 23,29.5" stroke="#A5F3FC" stroke-width="1.5" stroke-linejoin="round"/>
  <line x1="32" y1="11.5" x2="32" y2="52.5" stroke="#ECFEFF" stroke-width="1.2" stroke-opacity="0.75"/>
  <line x1="23.5" y1="29.5" x2="40.5" y2="29.5" stroke="#67E8F9" stroke-width="1.1" stroke-opacity="0.65"/>
  <circle cx="32" cy="29.5" r="2.6" fill="#FDE68A" stroke="#07090E" stroke-width="1"/>
</svg>`;

function decodeSvgDataUrl(svgMarkup: string): Promise<CanvasImageSource | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => {
      resolve(img.naturalWidth > 0 && img.naturalHeight > 0 ? img : null);
    };
    img.onerror = () => resolve(null);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
  });
}

let cachedBrandLogoPromise: Promise<CanvasImageSource | null> | null = null;

function normalizeBrandLogoForCard(source: CanvasImageSource): CanvasImageSource {
  if (typeof document === 'undefined') return source;
  const dims = getCanvasImageDimensions(source);
  if (dims.width <= 0 || dims.height <= 0) return source;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return source;

  // Match Header.tsx 1.35x zoom (center-crop ~13% per edge) & #0D1721 background
  const cropRatio = 1 / 1.35;
  const sw = dims.width * cropRatio;
  const sh = dims.height * cropRatio;
  const sx = (dims.width - sw) / 2;
  const sy = (dims.height - sh) / 2;

  ctx.fillStyle = '#0D1721';
  ctx.fillRect(0, 0, size, size);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, size, size);

  try {
    const imgData = ctx.getImageData(0, 0, size, size);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      for (let c = 0; c < 3; c++) {
        const toned = (data[i + c] * 0.82 - 127.5) * 1.18 + 127.5;
        data[i + c] = Math.max(0, Math.min(255, Math.round(toned)));
      }
    }
    ctx.putImageData(imgData, 0, 0);
  } catch {
    // Ignore pixel read failure; un-toned canvas draw remains intact
  }

  return canvas;
}

export function loadBrandLogoImage(): Promise<CanvasImageSource | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (cachedBrandLogoPromise) return cachedBrandLogoPromise;

  cachedBrandLogoPromise = (async () => {
    // 1. Load custom logo artwork and apply 1.35x center-crop + #0D1721 tone-match
    try {
      const logoUrl = new URL('./logo.png?v=2', window.location.href).href;
      const res = await fetchWithTimeout(logoUrl, { credentials: 'same-origin' }, 2500);
      if (res.ok) {
        const blob = await res.blob();
        const decoded = await blobToCanvasImage(blob);
        if (decoded) return normalizeBrandLogoForCard(decoded);
      }
    } catch {
      // Fall through to pre-processed icon.png
    }

    // 2. Fallback: already cropped & #0D1721 tone-matched bundled icon.png
    try {
      const iconUrl = new URL('./icon.png?v=2', window.location.href).href;
      const res = await fetchWithTimeout(iconUrl, { credentials: 'same-origin' }, 2500);
      if (res.ok) {
        const blob = await res.blob();
        const decoded = await blobToCanvasImage(blob);
        if (decoded) return decoded;
      }
    } catch {
      // Fall through to inline crest SVG
    }

    // 3. Fallback: inline crest SVG via same-origin data URI (0 CORS taint)
    return decodeSvgDataUrl(EORZEA_LOOT_LEDGER_CREST_SVG);
  })();

  return cachedBrandLogoPromise;
}

function getCharacterMonogram(name: string): string {
  const parts = (name || 'WL').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
  }
  return (parts[0] || 'WL').slice(0, 2).toUpperCase();
}

async function blobToCanvasImage(blob: Blob): Promise<CanvasImageSource | null> {
  if (!blob || !blob.type.startsWith('image/') || blob.size === 0) return null;

  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(blob);
    } catch {
      // Fall through to ObjectURL Image decoding
    }
  }

  return await new Promise<CanvasImageSource | null>((resolve) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img.naturalWidth > 0 && img.naturalHeight > 0 ? img : null);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    img.src = objectUrl;
  });
}

function loadImageWithAnonymousCors(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, 3500);

    img.onload = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(img.naturalWidth > 0 && img.naturalHeight > 0 ? img : null);
    };
    img.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

export async function loadCorsSafeAvatarImage(
  avatarUrl?: string | null
): Promise<CanvasImageSource | null> {
  const cleanUrl = (avatarUrl || '').trim();
  if (!cleanUrl || typeof window === 'undefined') return null;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;

  // 1. Direct CORS fetch -> Blob -> ObjectURL / ImageBitmap (keeps canvas 100% untainted)
  try {
    const directRes = await fetchWithTimeout(
      cleanUrl,
      { mode: 'cors', credentials: 'omit' },
      3200
    );
    if (directRes.ok) {
      const blob = await directRes.blob();
      const decoded = await blobToCanvasImage(blob);
      if (decoded) return decoded;
    }
  } catch {
    // Expected for hosts without Access-Control-Allow-Origin headers (e.g. img2.finalfantasyxiv.com)
  }

  // 2. Fallback through app backend CORS-safe avatar proxy -> Blob -> ImageBitmap / ObjectURL
  if (/^https?:\/\//i.test(cleanUrl)) {
    try {
      const proxyRes = await apiFetchWithTimeout(
        `/api/character/avatar-proxy?url=${encodeURIComponent(cleanUrl)}`,
        {},
        4500
      );
      if (proxyRes.ok) {
        const blob = await proxyRes.blob();
        const decoded = await blobToCanvasImage(blob);
        if (decoded) return decoded;
      }
    } catch {
      // Offline or server unavailable
    }

    // 3. Final attempt via crossOrigin="anonymous" image loader
    const anonImg = await loadImageWithAnonymousCors(cleanUrl);
    if (anonImg) return anonImg;
  }

  return null;
}

function getCanvasImageDimensions(img: CanvasImageSource): { width: number; height: number } {
  if (typeof HTMLImageElement !== 'undefined' && img instanceof HTMLImageElement) {
    return { width: img.naturalWidth || img.width, height: img.naturalHeight || img.height };
  }
  const anyImg = img as { width?: number; height?: number };
  return {
    width: typeof anyImg.width === 'number' ? anyImg.width : 0,
    height: typeof anyImg.height === 'number' ? anyImg.height : 0,
  };
}

export function renderCompletionSummaryCardToCanvas(
  canvas: HTMLCanvasElement,
  params: {
    metrics: CharacterSummaryMetrics;
    options: SummaryCardOptions;
    deltas?: SnapshotComparisonDeltas | null;
    avatarImage?: CanvasImageSource | null;
    brandLogoImage?: CanvasImageSource | null;
  }
): void {
  const { metrics, options, deltas, avatarImage, brandLogoImage } = params;
  const dims = SUMMARY_CARD_DIMENSIONS[options.aspectRatio];
  const palette = resolveSummaryCardPalette(options);
  const { overallPct: displayOverallPct, pinnedCategories: displayedCategories } =
    computeOverallCompletionFromCategories(
      metrics.completionBreakdown,
      options.pinnedCategories,
      options.overallScope
    );
  const dpr = 2;

  canvas.width = dims.width * dpr;
  canvas.height = dims.height * dpr;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = dims.width;
  const H = dims.height;
  const isCompact43 = options.aspectRatio === '4:3';
  const isSquare11 = options.aspectRatio === '1:1';
  const isBanner31 = options.aspectRatio === '3:1';

  ctx.save();
  ctx.scale(dpr, dpr);

  // 1. Deep Atmospheric Dark Slate Canvas Background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, palette.bgTop);
  bgGrad.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Top-left & bottom-right ambient radial glows
  const g1 = ctx.createRadialGradient(W * 0.16, H * 0.14, 10, W * 0.16, H * 0.14, W * 0.45);
  g1.addColorStop(0, palette.glowPrimary);
  g1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  const g2 = ctx.createRadialGradient(W * 0.86, H * 0.88, 10, W * 0.86, H * 0.88, W * 0.42);
  g2.addColorStop(0, palette.glowSecondary);
  g2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural dot/grid pattern
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
  ctx.lineWidth = 1;
  const gridStep = 32;
  for (let gx = gridStep; gx < W; gx += gridStep) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = gridStep; gy < H; gy += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Outer ledger border frame
  drawRoundedRectPath(ctx, 10, 10, W - 20, H - 20, 16);
  ctx.strokeStyle = palette.cardBorder;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  const padX = isCompact43 ? 28 : isBanner31 ? 28 : 32;
  const padTop = isBanner31 ? 16 : isSquare11 ? 28 : 24;

  // -------------------------------------------------------------------------
  // 2. Identity Header Band
  // -------------------------------------------------------------------------
  const headerH = isBanner31 ? 76 : isSquare11 ? 108 : isCompact43 ? 96 : 92;
  const headerGrad = ctx.createLinearGradient(padX, padTop, W - padX, padTop + headerH);
  headerGrad.addColorStop(0, 'rgba(14, 22, 37, 0.94)');
  headerGrad.addColorStop(1, 'rgba(9, 15, 27, 0.90)');
  fillAndStrokeRoundedRect(
    ctx,
    padX,
    padTop,
    W - padX * 2,
    headerH,
    14,
    headerGrad,
    palette.cardBorder,
    1.1
  );

  // Character Avatar Frame (Lodestone Square Headshot when available, else monogram fallback)
  const crestSize = isBanner31 ? 50 : isSquare11 ? 66 : isCompact43 ? 58 : 56;
  const crestX = padX + 18;
  const crestY = padTop + (headerH - crestSize) / 2;
  const crestGrad = ctx.createLinearGradient(crestX, crestY, crestX + crestSize, crestY + crestSize);
  crestGrad.addColorStop(0, palette.accentMuted);
  crestGrad.addColorStop(1, 'rgba(10, 16, 28, 0.95)');
  ctx.save();
  ctx.shadowColor = palette.accent;
  ctx.shadowBlur = 12;
  fillAndStrokeRoundedRect(
    ctx,
    crestX,
    crestY,
    crestSize,
    crestSize,
    14,
    crestGrad,
    palette.badgeBorder,
    1.6
  );
  ctx.restore();

  const avatarDims = avatarImage ? getCanvasImageDimensions(avatarImage) : { width: 0, height: 0 };
  if (avatarImage && avatarDims.width > 0 && avatarDims.height > 0) {
    ctx.save();
    drawRoundedRectPath(ctx, crestX + 1.5, crestY + 1.5, crestSize - 3, crestSize - 3, 12.5);
    ctx.clip();

    // Center-square cover crop matching object-fit: cover
    const side = Math.min(avatarDims.width, avatarDims.height);
    const sx = (avatarDims.width - side) / 2;
    const sy = (avatarDims.height - side) / 2;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      avatarImage,
      sx,
      sy,
      side,
      side,
      crestX + 1.5,
      crestY + 1.5,
      crestSize - 3,
      crestSize - 3
    );
    ctx.restore();

    // Crisp outer accent border glow over clipped headshot
    ctx.save();
    ctx.shadowColor = palette.accent;
    ctx.shadowBlur = 10;
    drawRoundedRectPath(ctx, crestX, crestY, crestSize, crestSize, 14);
    ctx.strokeStyle = palette.badgeBorder;
    ctx.lineWidth = 1.75;
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.font = `700 ${isBanner31 ? 18 : 20}px "Cinzel", "Plus Jakarta Sans", Georgia, serif`;
    ctx.fillStyle = palette.accentBright;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      getCharacterMonogram(metrics.characterName),
      crestX + crestSize / 2,
      crestY + crestSize / 2 + 1
    );
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  // Character Name & Badges
  const infoX = crestX + crestSize + 16;
  const ringAreaW = isBanner31 ? 200 : isSquare11 ? 180 : isCompact43 ? 170 : 185;
  const maxNameAreaW = W - padX - infoX - ringAreaW - 14;

  const nameBaselineY = padTop + (isBanner31 ? 27 : isSquare11 ? 41 : 37);
  const jobPillY = padTop + (isBanner31 ? 12 : isSquare11 ? 24 : 21);
  const jobPillH = isBanner31 ? 19 : 20;
  const serverBaselineY = padTop + (isBanner31 ? 47 : isSquare11 ? 66 : 60);
  const titlePillY = padTop + (isBanner31 ? 34 : isSquare11 ? 52 : 46);
  const brandBaselineY = padTop + (isBanner31 ? 65 : isSquare11 ? 90 : 80);

  ctx.font = `700 ${isBanner31 ? 20 : isSquare11 ? 23 : 22}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
  ctx.fillStyle = '#F8FAFC';
  const nameWidth = drawTruncatedText(
    ctx,
    metrics.characterName,
    infoX,
    nameBaselineY,
    maxNameAreaW - 130
  );

  // Active Job Pill right beside Character Name
  const jobText = metrics.activeJobLabel;
  ctx.font = '700 11px "JetBrains Mono", ui-monospace, monospace';
  const jobPillW = Math.min(130, ctx.measureText(jobText).width + 18);
  const jobPillX = infoX + nameWidth + 10;
  if (jobPillX + jobPillW < W - padX - ringAreaW) {
    fillAndStrokeRoundedRect(
      ctx,
      jobPillX,
      jobPillY,
      jobPillW,
      jobPillH,
      6,
      palette.badgeBg,
      palette.badgeBorder,
      1
    );
    ctx.fillStyle = palette.accentBright;
    ctx.fillText(jobText, jobPillX + 9, jobPillY + (isBanner31 ? 13 : 13.5));
  }

  // Server • Data Center + Equipped Title
  ctx.font = `500 ${isBanner31 ? 11.5 : 12.5}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
  ctx.fillStyle = '#94A3B8';
  const serverLabel = `${metrics.server} • ${metrics.datacenter}`;
  const serverWidth = drawTruncatedText(ctx, serverLabel, infoX, serverBaselineY, 240);

  if (metrics.equippedTitle) {
    const titleX = infoX + serverWidth + 12;
    const availTitleW = W - padX - ringAreaW - titleX - 10;
    if (availTitleW > 75) {
      ctx.font = '600 11px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
      const titleText = `★ ${metrics.equippedTitle}`;
      const measured = Math.min(availTitleW, ctx.measureText(titleText).width + 16);
      fillAndStrokeRoundedRect(
        ctx,
        titleX,
        titlePillY,
        measured,
        19,
        6,
        'rgba(124, 45, 18, 0.42)',
        'rgba(249, 115, 22, 0.42)',
        1
      );
      ctx.fillStyle = '#FDBA74';
      drawTruncatedText(ctx, titleText, titleX + 8, titlePillY + 13, measured - 16);
    }
  }

  // Brand signature line inside header bottom-left using the real Eorzea Loot Ledger app logo
  const brandLogoSize = isBanner31 ? 15 : isSquare11 ? 18 : 17;
  const brandLogoX = infoX;
  const brandLogoY = brandBaselineY - brandLogoSize + 3.5;
  const brandLogoDims = brandLogoImage
    ? getCanvasImageDimensions(brandLogoImage)
    : { width: 0, height: 0 };

  if (brandLogoImage && brandLogoDims.width > 0 && brandLogoDims.height > 0) {
    ctx.save();
    drawRoundedRectPath(ctx, brandLogoX, brandLogoY, brandLogoSize, brandLogoSize, 4.5);
    ctx.fillStyle = '#0D1721';
    ctx.fill();
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(brandLogoImage, brandLogoX, brandLogoY, brandLogoSize, brandLogoSize);
    ctx.restore();

    ctx.save();
    drawRoundedRectPath(ctx, brandLogoX, brandLogoY, brandLogoSize, brandLogoSize, 4.5);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  } else {
    fillAndStrokeRoundedRect(
      ctx,
      brandLogoX,
      brandLogoY,
      brandLogoSize,
      brandLogoSize,
      4.5,
      '#0D1721',
      'rgba(251, 191, 36, 0.25)',
      1
    );
  }

  ctx.font = `700 ${isBanner31 ? 9.5 : isSquare11 ? 11 : 10.5}px "Cinzel", "Plus Jakarta Sans", serif`;
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText('EORZEA LOOT LEDGER', brandLogoX + brandLogoSize + 7, brandBaselineY);

  // Overall Completion Ring & Percentage (Right of Header)
  const ringRadius = isBanner31 ? 26 : isSquare11 ? 34 : 31;
  const ringCx = W - padX - (isBanner31 ? 42 : 48);
  const ringCy = padTop + headerH / 2;

  // Ring background track
  ctx.beginPath();
  ctx.arc(ringCx, ringCy, ringRadius, 0, Math.PI * 2);
  ctx.strokeStyle = palette.accentTrackBg;
  ctx.lineWidth = isBanner31 ? 5.5 : 6.5;
  ctx.stroke();

  // Ring progress arc
  const startAngle = -Math.PI / 2;
  const endAngle =
    startAngle + (Math.max(0, Math.min(100, displayOverallPct)) / 100) * Math.PI * 2;
  if (displayOverallPct > 0) {
    const ringGrad = ctx.createLinearGradient(
      ringCx - ringRadius,
      ringCy - ringRadius,
      ringCx + ringRadius,
      ringCy + ringRadius
    );
    ringGrad.addColorStop(0, palette.accent);
    ringGrad.addColorStop(1, palette.accentBright);
    ctx.beginPath();
    ctx.arc(ringCx, ringCy, ringRadius, startAngle, endAngle);
    ctx.strokeStyle = ringGrad;
    ctx.lineCap = 'round';
    ctx.lineWidth = isBanner31 ? 5.5 : 6.5;
    ctx.stroke();
    ctx.lineCap = 'butt';
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${isBanner31 ? 15 : 17}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText(`${displayOverallPct}%`, ringCx, ringCy + 1);

  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 ${isBanner31 ? 9.5 : 10}px "Plus Jakarta Sans", Inter, sans-serif`;
  ctx.fillStyle = '#94A3B8';
  ctx.fillText('OVERALL COMPLETION', ringCx - ringRadius - 12, ringCy - 2);

  if (deltas && deltas.overallPctDelta !== 0) {
    const sign = deltas.overallPctDelta > 0 ? '+' : '';
    const deltaLabel = `${sign}${deltas.overallPctDelta}% vs snapshot`;
    ctx.font = '700 10.5px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = deltas.overallPctDelta > 0 ? '#34D399' : '#FB7185';
    ctx.fillText(deltaLabel, ringCx - ringRadius - 12, ringCy + 14);
  } else {
    ctx.font = '600 11px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillStyle = palette.accentBright;
    ctx.fillText(
      options.overallScope === 'all'
        ? `All ${metrics.completionBreakdown.length} Milestones`
        : 'Pinned Trackables',
      ringCx - ringRadius - 12,
      ringCy + 14
    );
  }
  ctx.textAlign = 'left';

  // -------------------------------------------------------------------------
  // 3. Collectible Completion Grid (Dynamic Layout for 0 to 6 Pinned Trackables)
  // -------------------------------------------------------------------------
  const pinnedCount = displayedCategories.length;
  const gridGapTop = isBanner31 ? 10 : isSquare11 ? 18 : 16;
  const gridGapBottom = isBanner31 ? 10 : isSquare11 ? 18 : 14;
  const footerBottomPad = isBanner31 ? 18 : isSquare11 ? 26 : 22;
  const footerH = isBanner31 ? 52 : isSquare11 ? 80 : isCompact43 ? 72 : 66;
  const footerY = H - footerBottomPad - footerH;
  const gridTop = padTop + headerH + gridGapTop;
  const gridBottom = footerY - gridGapBottom;
  const gridW = W - padX * 2;
  const gridH = gridBottom - gridTop;

  let cols = isCompact43 || isSquare11 ? 2 : 3;
  let rows = isCompact43 || isSquare11 ? 3 : 2;

  if (pinnedCount <= 1) {
    cols = 1;
    rows = 1;
  } else if (pinnedCount === 2) {
    if (isCompact43 || isSquare11) {
      cols = 1;
      rows = 2;
    } else {
      cols = 2;
      rows = 1;
    }
  } else if (pinnedCount === 3) {
    if (isSquare11) {
      cols = 1;
      rows = 3;
    } else {
      cols = 3;
      rows = 1;
    }
  } else if (pinnedCount === 4) {
    cols = 2;
    rows = 2;
  }

  const gapX = isSquare11 ? 14 : 12;
  const gapY = isBanner31 ? 8 : isSquare11 ? 16 : 12;
  const cardW = (gridW - gapX * (cols - 1)) / cols;
  const cardH = (gridH - gapY * (rows - 1)) / rows;

  if (pinnedCount === 0) {
    fillAndStrokeRoundedRect(
      ctx,
      padX,
      gridTop,
      gridW,
      gridH,
      14,
      palette.cardBg,
      palette.cardBorder,
      1
    );
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 15px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillStyle = palette.accentBright;
    ctx.fillText('No Trackables Pinned', W / 2, gridTop + gridH / 2 - 11);
    ctx.font = '500 12.5px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(
      'Select up to 6 categories or click Auto-Pick Top 6 to populate your summary card.',
      W / 2,
      gridTop + gridH / 2 + 13
    );
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  // Compute proportional tile scale from tile dimensions & pinned count
  const isHeroSingle = pinnedCount === 1;
  const heightScale =
    cardH >= 340
      ? 1.56
      : cardH >= 280
      ? 1.44
      : cardH >= 230
      ? 1.32
      : cardH >= 195
      ? 1.24
      : cardH >= 158
      ? 1.14
      : 1.0;

  const widthTextCap =
    cardW < 260 ? 1.1 : cardW < 325 ? 1.24 : cardW < 420 ? 1.36 : 1.65;
  const textScale = Math.min(heightScale, widthTextCap);
  const barScale = Math.min(isHeroSingle ? 2.25 : 1.75, Math.max(0.88, cardH / 145));

  const cardRadius = isHeroSingle ? 16 : 12;
  const innerPad = Math.round(
    Math.min(30, Math.max(14, Math.min(cardW * 0.045, cardH * 0.13)))
  );
  const topPad = Math.round(Math.max(12, Math.min(44, cardH * 0.115)));
  const bottomPad = Math.round(Math.max(12, Math.min(44, cardH * 0.115)));

  const titleFontSize = Number(
    (isBanner31 && pinnedCount >= 4 ? 13 : 13.5 * textScale).toFixed(1)
  );
  const subtitleFontSize = Number(
    (isBanner31 && pinnedCount >= 4 ? 10 : Math.min(15, 10.5 * textScale)).toFixed(1)
  );
  const pctFontSize = Number(
    (isBanner31 && pinnedCount >= 4 ? 13 : Math.min(22, 14 * textScale)).toFixed(1)
  );
  const detailFontSize = Number(
    (isBanner31 && pinnedCount >= 4 ? 11 : Math.min(17, 11 * textScale)).toFixed(1)
  );
  const segH = Math.round(
    isBanner31 && pinnedCount >= 4 ? 7 : Math.max(7, Math.min(20, 8 * barScale))
  );

  displayedCategories.forEach((cat, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const rowItemsCount = row === rows - 1 ? pinnedCount - row * cols : cols;
    const rowWidth = rowItemsCount * cardW + (rowItemsCount - 1) * gapX;
    const rowStartX = padX + (gridW - rowWidth) / 2;

    const x = rowStartX + col * (cardW + gapX);
    const y = gridTop + row * (cardH + gapY);

    fillAndStrokeRoundedRect(
      ctx,
      x,
      y,
      cardW,
      cardH,
      cardRadius,
      palette.cardBg,
      palette.cardBorder,
      isHeroSingle ? 1.25 : 1
    );

    // Subtle top accent hairline
    ctx.save();
    ctx.fillStyle = palette.accentMuted;
    ctx.fillRect(x + innerPad, y + 1, Math.max(28, (cardW - innerPad * 2) * 0.28), 2);
    ctx.restore();

    const contentW = cardW - innerPad * 2;
    const labelY = y + topPad + Math.round(titleFontSize * 0.85);
    const subtitleY = labelY + Math.round(subtitleFontSize * 1.45);
    const pillY = y + topPad;
    const pillH = Math.round(pctFontSize * 1.68);
    const bottomY = y + cardH - bottomPad;

    const headerBottom = subtitleY + 4;
    const detailTop = bottomY - Math.round(detailFontSize * 1.3);
    const barY = Math.round(headerBottom + (detailTop - headerBottom - segH) * 0.48);

    // Measure % Pill first so title/subtitle truncate accurately with zero overlap
    const pctStr = `${cat.pct}%`;
    ctx.font = `800 ${pctFontSize}px "JetBrains Mono", ui-monospace, monospace`;
    const pctW = Math.max(Math.round(46 * textScale), ctx.measureText(pctStr).width + Math.round(14 * textScale));
    const maxHeaderTextW = Math.max(60, contentW - pctW - 14);

    // Title + Subtitle (left)
    ctx.font = `700 ${titleFontSize}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
    ctx.fillStyle = '#F1F5F9';
    drawTruncatedText(ctx, cat.label, x + innerPad, labelY, maxHeaderTextW);

    ctx.font = `500 ${subtitleFontSize}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
    ctx.fillStyle = '#64748B';
    drawTruncatedText(ctx, cat.subtitle, x + innerPad, subtitleY, maxHeaderTextW);

    // % Pill top-right (vertically centered with textBaseline='middle')
    fillAndStrokeRoundedRect(
      ctx,
      x + cardW - innerPad - pctW,
      pillY,
      pctW,
      pillH,
      isHeroSingle ? 10 : 7,
      palette.badgeBg,
      palette.badgeBorder,
      1
    );
    ctx.font = `800 ${pctFontSize}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.fillStyle = palette.accentBright;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pctStr, x + cardW - innerPad - pctW / 2, pillY + pillH / 2 + 0.5);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // Segmented Progress Bar (10 crisp segments scaled to tile width & height)
    const segCount = 10;
    const segGap = Math.max(3.5, Math.min(7.5, contentW * 0.008));
    const segW = (contentW - segGap * (segCount - 1)) / segCount;
    const segRadius = Math.max(2.5, Math.min(5, segH * 0.3));
    const filledFloat = (Math.max(0, Math.min(100, cat.pct)) / 100) * segCount;

    for (let s = 0; s < segCount; s++) {
      const sx = x + innerPad + s * (segW + segGap);
      fillAndStrokeRoundedRect(ctx, sx, barY, segW, segH, segRadius, palette.accentTrackBg);

      const segFill = Math.max(0, Math.min(1, filledFloat - s));
      if (segFill > 0.02) {
        const segGrad = ctx.createLinearGradient(sx, barY, sx + segW, barY);
        segGrad.addColorStop(0, palette.accent);
        segGrad.addColorStop(1, palette.accentBright);
        fillAndStrokeRoundedRect(ctx, sx, barY, segW * segFill, segH, segRadius, segGrad);
      }
    }

    // Bottom detail row: count text + optional Snapshot Delta badge
    const catDelta = deltas?.categoriesById[cat.id];
    let deltaPillWidth = 0;

    if (catDelta && (catDelta.pctDelta !== 0 || catDelta.ownedDelta !== 0)) {
      const parts: string[] = [];
      if (catDelta.ownedDelta !== 0) {
        parts.push(`${catDelta.ownedDelta > 0 ? '+' : ''}${catDelta.ownedDelta.toLocaleString()}`);
      }
      if (catDelta.pctDelta !== 0) {
        parts.push(`${catDelta.pctDelta > 0 ? '+' : ''}${catDelta.pctDelta}%`);
      }
      const dStr = parts.join(' · ');
      const deltaFontSize = Math.round(Math.max(10, detailFontSize * 0.88));
      const deltaPillH = Math.round(deltaFontSize * 1.7);
      const deltaPillY = Math.round(bottomY - detailFontSize * 0.36 - deltaPillH / 2);

      ctx.font = `700 ${deltaFontSize}px "JetBrains Mono", ui-monospace, monospace`;
      deltaPillWidth = ctx.measureText(dStr).width + 14;
      const isPositive = catDelta.ownedDelta >= 0 && catDelta.pctDelta >= 0;
      fillAndStrokeRoundedRect(
        ctx,
        x + cardW - innerPad - deltaPillWidth,
        deltaPillY,
        deltaPillWidth,
        deltaPillH,
        5,
        isPositive ? 'rgba(6, 78, 59, 0.7)' : 'rgba(136, 19, 55, 0.55)',
        isPositive ? 'rgba(52, 211, 153, 0.55)' : 'rgba(251, 113, 133, 0.5)',
        1
      );
      ctx.fillStyle = isPositive ? '#6EE7B7' : '#FDA4AF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        dStr,
        x + cardW - innerPad - deltaPillWidth / 2,
        deltaPillY + deltaPillH / 2 + 0.5
      );
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    }

    ctx.font = `600 ${detailFontSize}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.fillStyle = '#CBD5E1';
    drawTruncatedText(
      ctx,
      cat.detailText,
      x + innerPad,
      bottomY,
      contentW - (deltaPillWidth > 0 ? deltaPillWidth + 10 : 0)
    );
  });

  // -------------------------------------------------------------------------
  // 4. High-Signal Summary Footer Strip (Dynamic Non-Truncating Columns)
  // -------------------------------------------------------------------------
  fillAndStrokeRoundedRect(
    ctx,
    padX,
    footerY,
    W - padX * 2,
    footerH,
    12,
    'rgba(10, 16, 29, 0.92)',
    palette.cardBorder,
    1
  );

  // Subtle accent highlight bar along top edge of footer strip
  ctx.save();
  ctx.fillStyle = palette.accentMuted;
  ctx.fillRect(padX + 18, footerY + 1, Math.min(180, (W - padX * 2) * 0.24), 2);
  ctx.restore();

  // Measure and position optional Dawntrail 7.5 patch badge first so stats use all remaining width
  let badgeX = W - padX - 16;
  if (options.showTimestampAndPatch) {
    ctx.font = `700 ${isBanner31 ? 10.5 : 11}px "JetBrains Mono", ui-monospace, monospace`;
    const patchText = metrics.patchLabel;
    const badgeW = Math.ceil(ctx.measureText(patchText).width + 22);
    const badgeH = isBanner31 ? 24 : 28;
    badgeX = W - padX - 16 - badgeW;
    const badgeY = footerY + (footerH - badgeH) / 2;

    fillAndStrokeRoundedRect(
      ctx,
      badgeX,
      badgeY,
      badgeW,
      badgeH,
      8,
      palette.badgeBg,
      palette.badgeBorder,
      1
    );

    ctx.fillStyle = palette.accentBright;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(patchText, badgeX + badgeW / 2, badgeY + badgeH / 2 + 0.5);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  interface FooterStat {
    label: string;
    value: string;
    highlight?: boolean;
    delta?: number;
  }

  const footerStats: FooterStat[] = [
    {
      label: 'ACHIEVEMENT POINTS',
      value: `${metrics.achievementPoints.toLocaleString()} Pts`,
      delta: deltas?.achievementPointsDelta,
    },
    {
      label: 'COMPLETED RELICS',
      value: `${metrics.completedRelics} / ${metrics.totalRelics}`,
      delta: deltas?.completedRelicsDelta,
    },
  ];

  if (options.showTotalGil) {
    footerStats.push({
      label: 'TOTAL GIL',
      value: formatShortGil(metrics.storageMetrics.totalMarketGil),
      highlight: true,
      delta: deltas?.totalMarketGilDelta,
    });
  }

  const leftPad = isSquare11 || isCompact43 ? 16 : 18;
  const statsStartX = padX + leftPad;
  const statsRightLimit = options.showTimestampAndPatch ? badgeX - 16 : W - padX - 16;
  const availStatsW = Math.max(180, statsRightLimit - statsStartX);

  let labelFontSize = isBanner31 ? 9 : 9.5;
  let valueFontSize = isBanner31 ? 13.5 : isSquare11 ? 15 : 14;
  let colGap = isBanner31 ? 26 : 22;
  let showDeltasInFooter = true;

  const measureFooterLayout = (
    lblSz: number,
    valSz: number,
    gap: number,
    withDeltas: boolean
  ): { colWidths: number[]; totalW: number } => {
    const colWidths = footerStats.map((st) => {
      ctx.font = `700 ${lblSz}px "Plus Jakarta Sans", Inter, sans-serif`;
      const lblW = ctx.measureText(st.label).width;
      ctx.font = `700 ${valSz}px "JetBrains Mono", ui-monospace, monospace`;
      const valW = ctx.measureText(st.value).width;

      let deltaW = 0;
      if (withDeltas && typeof st.delta === 'number' && st.delta !== 0) {
        const sign = st.delta > 0 ? '+' : '';
        ctx.font = `700 ${Math.max(9, valSz - 4)}px "JetBrains Mono", ui-monospace, monospace`;
        deltaW = 6 + ctx.measureText(`${sign}${st.delta.toLocaleString()}`).width;
      }

      return Math.ceil(Math.max(lblW, valW + deltaW));
    });

    const gapsTotal = Math.max(0, footerStats.length - 1) * gap;
    const totalW = colWidths.reduce((s, w) => s + w, 0) + gapsTotal;
    return { colWidths, totalW };
  };

  let layout = measureFooterLayout(labelFontSize, valueFontSize, colGap, showDeltasInFooter);
  if (layout.totalW > availStatsW) {
    showDeltasInFooter = false;
    layout = measureFooterLayout(labelFontSize, valueFontSize, colGap, false);
  }

  while (layout.totalW > availStatsW && valueFontSize > 9.5) {
    valueFontSize = Number((valueFontSize - 0.5).toFixed(1));
    labelFontSize = Math.max(8, Number((labelFontSize - 0.25).toFixed(2)));
    colGap = Math.max(12, colGap - 1.5);
    layout = measureFooterLayout(labelFontSize, valueFontSize, colGap, false);
  }

  const extraSlack = Math.max(0, availStatsW - layout.totalW);
  const perColExtraGap =
    footerStats.length > 1
      ? Math.min(34, extraSlack / (footerStats.length + 0.5))
      : 0;
  const effectiveGap = colGap + perColExtraGap;

  const footerLabelY = footerY + (isBanner31 ? 20 : isSquare11 ? 30 : 24);
  const footerValueY = footerY + (isBanner31 ? 40 : isSquare11 ? 54 : 46);

  let cursorX = statsStartX;
  footerStats.forEach((st, i) => {
    const colWidth = layout.colWidths[i];
    if (i > 0) {
      const dividerX = cursorX - effectiveGap / 2;
      ctx.beginPath();
      ctx.moveTo(dividerX, footerY + (isBanner31 ? 10 : 14));
      ctx.lineTo(dividerX, footerY + footerH - (isBanner31 ? 10 : 14));
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.font = `700 ${labelFontSize}px "Plus Jakarta Sans", Inter, sans-serif`;
    ctx.fillStyle = '#64748B';
    ctx.fillText(st.label, cursorX, footerLabelY);

    ctx.font = `700 ${valueFontSize}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.fillStyle = st.highlight ? palette.accentBright : '#F1F5F9';
    ctx.fillText(st.value, cursorX, footerValueY);
    const renderedValW = ctx.measureText(st.value).width;

    if (showDeltasInFooter && typeof st.delta === 'number' && st.delta !== 0) {
      const sign = st.delta > 0 ? '+' : '';
      ctx.font = `700 ${Math.max(9, valueFontSize - 4)}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.fillStyle = st.delta > 0 ? '#34D399' : '#FB7185';
      ctx.fillText(
        `${sign}${st.delta.toLocaleString()}`,
        cursorX + renderedValW + 6,
        footerValueY - 1
      );
    }

    cursorX += colWidth + effectiveGap;
  });

  ctx.restore();
}
