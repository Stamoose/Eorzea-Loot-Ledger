import { getApiUrl } from '../services/apiConfig';
import { getCachedItemIconAndIdByName, normalizeLookupItemName } from '../services/ffxivApiService';
import { buildIconLoadOrder, extractIconId, formatPaddedIconId } from './iconUrlResolver';
import type { BeveledCardTone } from '../components/BeveledItemCard';

export interface SampledIconBorderColor {
  borderColor: string;
  innerColor: string;
  boxShadow: string;
  hoverBoxShadow: string;
  activeBoxShadow: string;
  rgb: [number, number, number];
  sourceUrl?: string;
}

const TONE_RGB_FALLBACKS: Record<BeveledCardTone, [number, number, number]> = {
  emerald: [16, 185, 129],
  cyan: [56, 189, 248],
  prestige: [212, 175, 55],
  gold: [212, 175, 55],
  slate: [100, 116, 139],
};

// Session-wide cache of successful icon border color samples and failed CORS image URLs.
// Note: `failedCorsSampleUrls` is intentionally separate from `failedItemIconUrls` so an image URL
// that displays fine in <img> without CORS headers is only skipped for <canvas> getImageData(),
// without breaking normal <img> rendering.
const sampledIconColorCache = new Map<string, SampledIconBorderColor>();
const inflightColorSamples = new Map<string, Promise<SampledIconBorderColor | null>>();
const failedCorsSampleUrls = new Set<string>();
const loggedExhaustedKeys = new Set<string>();

function clampChannel(val: number): number {
  return Math.max(0, Math.min(255, Math.round(val)));
}

function rgbToHex(rgb: [number, number, number]): string {
  return `#${rgb.map((ch) => clampChannel(ch).toString(16).padStart(2, '0')).join('')}`;
}

export function buildSampledBorderStyles(
  rgb: [number, number, number],
  isDarkMode: boolean = true,
  sourceUrl?: string
): SampledIconBorderColor {
  const r = clampChannel(rgb[0]);
  const g = clampChannel(rgb[1]);
  const b = clampChannel(rgb[2]);
  const borderColor = rgbToHex([r, g, b]);
  const innerColor = `rgba(${r}, ${g}, ${b}, 0.48)`;

  if (!isDarkMode) {
    return {
      borderColor,
      innerColor,
      boxShadow: `0 2px 12px rgba(${r}, ${g}, ${b}, 0.18), 0 2px 6px rgba(15, 23, 42, 0.08)`,
      hoverBoxShadow: `0 0 0 1px rgba(14, 165, 233, 0.55), 0 4px 16px rgba(${r}, ${g}, ${b}, 0.28)`,
      activeBoxShadow: `0 0 0 2px rgba(14, 165, 233, 0.85), 0 4px 20px rgba(${r}, ${g}, ${b}, 0.36)`,
      rgb: [r, g, b],
      sourceUrl,
    };
  }

  return {
    borderColor,
    innerColor,
    boxShadow: `0 0 18px rgba(${r}, ${g}, ${b}, 0.22), 0 4px 14px rgba(7, 15, 24, 0.36)`,
    hoverBoxShadow: `0 0 0 1px rgba(34, 211, 238, 0.55), 0 0 22px rgba(${r}, ${g}, ${b}, 0.34), 0 4px 14px rgba(7, 15, 24, 0.42)`,
    activeBoxShadow: `0 0 0 2px rgba(34, 211, 238, 0.9), 0 0 24px rgba(${r}, ${g}, ${b}, 0.44), 0 4px 16px rgba(7, 15, 24, 0.48)`,
    rgb: [r, g, b],
    sourceUrl,
  };
}

export function getFallbackToneBorderColor(
  tone: BeveledCardTone,
  isDarkMode: boolean = true
): SampledIconBorderColor {
  const rgb = TONE_RGB_FALLBACKS[tone] || TONE_RGB_FALLBACKS.slate;
  return buildSampledBorderStyles(rgb, isDarkMode);
}

function tuneSampledRgbForBorder(rgb: [number, number, number], isChromatic: boolean): [number, number, number] {
  let [r, g, b] = rgb;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;

  // Lift very dark colors so borders stay crisp and visible against #080D17
  const minLum = isChromatic ? 112 : 128;
  if (lum < minLum) {
    const scale = minLum / Math.max(lum, 24);
    r = clampChannel(r * scale);
    g = clampChannel(g * scale);
    b = clampChannel(b * scale);
  }

  // Gently boost saturation for chromatic icons so sampled borders feel vibrant
  if (isChromatic) {
    const adjLum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const satBoost = 1.16;
    r = clampChannel(adjLum + (r - adjLum) * satBoost);
    g = clampChannel(adjLum + (g - adjLum) * satBoost);
    b = clampChannel(adjLum + (b - adjLum) * satBoost);
  }

  return [r, g, b];
}

function loadCorsSafeIcon(url: string, label: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (w < 8 || h < 8) {
        reject(new Error(`Icon dimensions too small (${w}x${h}) for "${label}"`));
        return;
      }
      resolve(img);
    };
    img.onerror = () => {
      reject(new Error(`CORS/network image load error for "${label}" (${url})`));
    };
    img.src = url;
  });
}

function extractInsetVibrantRgb(
  img: HTMLImageElement,
  url: string,
  label: string
): { rgb: [number, number, number]; isChromatic: boolean } {
  const sampleSize = 48;
  const canvas = document.createElement('canvas');
  canvas.width = sampleSize;
  canvas.height = sampleSize;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error(`2D canvas context unavailable when sampling "${label}"`);
  }

  ctx.clearRect(0, 0, sampleSize, sampleSize);
  ctx.drawImage(img, 0, 0, sampleSize, sampleSize);

  // Wrapped cleanly so SecurityError (tainted canvas) is caught & reported explicitly
  let pixelData: Uint8ClampedArray;
  try {
    pixelData = ctx.getImageData(0, 0, sampleSize, sampleSize).data;
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(`Canvas getImageData() blocked/tainted for "${label}" (${url}): ${detail}`);
  }

  const HUE_BUCKETS = 12;
  const buckets = Array.from({ length: HUE_BUCKETS }, () => ({
    rSum: 0,
    gSum: 0,
    bSum: 0,
    weightSum: 0,
    count: 0,
  }));

  let chromaticCount = 0;
  let neutralRSum = 0;
  let neutralGSum = 0;
  let neutralBSum = 0;
  let neutralWeightSum = 0;
  let neutralCount = 0;

  for (let y = 0; y < sampleSize; y++) {
    const ny = (y + 0.5) / sampleSize;
    for (let x = 0; x < sampleSize; x++) {
      const nx = (x + 0.5) / sampleSize;

      // Skip outermost 14% dark border bezel, drop shadow, and corner padding
      const edgeDist = Math.min(nx, 1 - nx, ny, 1 - ny);
      if (edgeDist < 0.14) continue;

      // Prioritize the inset ring (14%..34% inward from icon edge) while still sampling interior item details
      const ringBoost = edgeDist <= 0.34 ? 1.45 : 1.0;

      const idx = (y * sampleSize + x) * 4;
      const r = pixelData[idx];
      const g = pixelData[idx + 1];
      const b = pixelData[idx + 2];
      const a = pixelData[idx + 3];

      // Ignore transparent / semi-transparent padding
      if (a < 180) continue;

      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const delta = max - min;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const sat = max > 0 ? delta / max : 0;

      // Ignore pure dark/black border/background padding
      if (lum < 34 || max < 44) continue;
      // Ignore pure white specular glare
      if (lum > 242 && sat < 0.16) continue;

      if (sat >= 0.18 && delta >= 18) {
        // Compute HSV hue in [0, 360)
        let hue = 0;
        if (max === r) {
          hue = 60 * (((g - b) / delta) % 6);
        } else if (max === g) {
          hue = 60 * ((b - r) / delta + 2);
        } else {
          hue = 60 * ((r - g) / delta + 4);
        }
        if (hue < 0) hue += 360;

        const bucketIdx = Math.floor(hue / 30) % HUE_BUCKETS;
        const weight =
          ringBoost *
          (0.45 + sat * 2.2) *
          (0.5 + delta / 255) *
          (0.6 + Math.min(1, lum / 180));

        const entry = buckets[bucketIdx];
        entry.rSum += r * weight;
        entry.gSum += g * weight;
        entry.bSum += b * weight;
        entry.weightSum += weight;
        entry.count += 1;
        chromaticCount += 1;
      } else if (lum >= 48) {
        const neutralWeight = ringBoost * (0.4 + Math.min(1, lum / 200));
        neutralRSum += r * neutralWeight;
        neutralGSum += g * neutralWeight;
        neutralBSum += b * neutralWeight;
        neutralWeightSum += neutralWeight;
        neutralCount += 1;
      }
    }
  }

  if (chromaticCount >= 8) {
    let bestIdx = 0;
    let bestScore = -1;
    for (let i = 0; i < HUE_BUCKETS; i++) {
      if (buckets[i].weightSum > bestScore) {
        bestScore = buckets[i].weightSum;
        bestIdx = i;
      }
    }

    const prevIdx = (bestIdx - 1 + HUE_BUCKETS) % HUE_BUCKETS;
    const nextIdx = (bestIdx + 1) % HUE_BUCKETS;
    const primary = buckets[bestIdx];

    let totalR = primary.rSum;
    let totalG = primary.gSum;
    let totalB = primary.bSum;
    let totalW = primary.weightSum;

    // Blend adjacent hue sector at half weight when close in strength so natural gradients stay smooth
    if (buckets[prevIdx].weightSum >= primary.weightSum * 0.35) {
      totalR += buckets[prevIdx].rSum * 0.5;
      totalG += buckets[prevIdx].gSum * 0.5;
      totalB += buckets[prevIdx].bSum * 0.5;
      totalW += buckets[prevIdx].weightSum * 0.5;
    }
    if (buckets[nextIdx].weightSum >= primary.weightSum * 0.35) {
      totalR += buckets[nextIdx].rSum * 0.5;
      totalG += buckets[nextIdx].gSum * 0.5;
      totalB += buckets[nextIdx].bSum * 0.5;
      totalW += buckets[nextIdx].weightSum * 0.5;
    }

    const rawRgb: [number, number, number] = [
      totalR / totalW,
      totalG / totalW,
      totalB / totalW,
    ];
    return {
      rgb: tuneSampledRgbForBorder(rawRgb, true),
      isChromatic: true,
    };
  }

  if (neutralCount >= 6 && neutralWeightSum > 0) {
    const rawRgb: [number, number, number] = [
      neutralRSum / neutralWeightSum,
      neutralGSum / neutralWeightSum,
      neutralBSum / neutralWeightSum,
    ];
    return {
      rgb: tuneSampledRgbForBorder(rawRgb, false),
      isChromatic: false,
    };
  }

  throw new Error(`No vibrant or non-black inset pixels found in "${label}" (${url})`);
}

function buildCorsCandidateUrls(params: {
  resolvedIconUrl?: string | null;
  rawIcon?: string | null;
  itemId?: number;
  itemName: string;
}): string[] {
  const { resolvedIconUrl, rawIcon, itemId, itemName } = params;
  const cleanName = normalizeLookupItemName(itemName);
  const cachedByName = cleanName ? getCachedItemIconAndIdByName(cleanName)?.iconUrl : null;

  const seedInputs: Array<string | number | null | undefined> = [
    resolvedIconUrl,
    rawIcon,
    cachedByName,
  ];

  const ordered: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (u?: string | null) => {
    if (!u || seen.has(u) || failedCorsSampleUrls.has(u)) return;
    seen.add(u);
    ordered.push(u);
  };

  for (const seed of seedInputs) {
    if (!seed) continue;
    const candidates = buildIconLoadOrder(seed, failedCorsSampleUrls);
    for (const candidate of candidates) {
      pushUnique(candidate);
    }
  }

  // Ensure same-origin /api/icon?id=... proxy is always included whenever an icon ID can be extracted
  for (const seed of seedInputs) {
    if (typeof seed !== 'string') continue;
    const extractedId = extractIconId(seed);
    const padded = formatPaddedIconId(extractedId);
    if (padded) {
      pushUnique(getApiUrl(`/api/icon?id=${parseInt(padded, 10)}`));
    }
  }

  // Prioritize CORS-friendly sources first (same-origin /api/icon proxy, jsDelivr CDN, XIVAPI v2)
  // over hosts like garlandtools.org that often omit Access-Control-Allow-Origin headers.
  const rankUrl = (u: string): number => {
    if (u.startsWith('/') || u.includes('/api/icon?')) return 0;
    if (u.includes('cdn.jsdelivr.net')) return 1;
    if (u.includes('v2.xivapi.com')) return 2;
    if (u.includes('xivapi.com')) return 3;
    return 4;
  };

  // Preserve resolvedIconUrl first if it's already jsDelivr / XIVAPI v2 / same-origin proxy
  const sorted = [...ordered].sort((a, b) => {
    const ra = rankUrl(a);
    const rb = rankUrl(b);
    if (ra !== rb) return ra - rb;
    if (a === resolvedIconUrl) return -1;
    if (b === resolvedIconUrl) return 1;
    return 0;
  });

  if (sorted.length === 0 && itemId && itemId > 0) {
    // Nothing directly resolvable yet; caller will wait for FFXIVItemIcon onIconResolved
    return [];
  }

  return sorted;
}

export function getCachedSampledIconBorderColor(
  cacheKey: string
): SampledIconBorderColor | null {
  return sampledIconColorCache.get(cacheKey) || null;
}

export async function sampleIconBorderColor(params: {
  cacheKey: string;
  resolvedIconUrl?: string | null;
  rawIcon?: string | null;
  itemId?: number;
  itemName: string;
  isDarkMode?: boolean;
}): Promise<SampledIconBorderColor | null> {
  if (typeof document === 'undefined') return null;

  const { cacheKey, resolvedIconUrl, rawIcon, itemId, itemName, isDarkMode = true } = params;
  const fullKey = `${cacheKey}::${isDarkMode ? 'dark' : 'light'}`;

  const existing = sampledIconColorCache.get(fullKey);
  if (existing) return existing;

  const inflight = inflightColorSamples.get(fullKey);
  if (inflight) return inflight;

  const candidates = buildCorsCandidateUrls({ resolvedIconUrl, rawIcon, itemId, itemName });
  if (candidates.length === 0) {
    return null;
  }

  const label = itemName || (itemId ? `Item #${itemId}` : cacheKey);

  const task = (async (): Promise<SampledIconBorderColor | null> => {
    const failures: string[] = [];

    for (const url of candidates) {
      try {
        const img = await loadCorsSafeIcon(url, label);
        const { rgb } = extractInsetVibrantRgb(img, url, label);
        const result = buildSampledBorderStyles(rgb, isDarkMode, url);
        sampledIconColorCache.set(fullKey, result);
        return result;
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        failures.push(`${url} -> ${reason}`);
        failedCorsSampleUrls.add(url);
        console.warn(`[GearSlotColorSampler] Failed sampling "${label}" from "${url}": ${reason}`);
      }
    }

    if (!loggedExhaustedKeys.has(fullKey)) {
      loggedExhaustedKeys.add(fullKey);
      console.warn(
        `[GearSlotColorSampler] All ${candidates.length} CORS icon sources failed for "${label}"; using rarity tone fallback.`,
        failures
      );
    }
    return null;
  })().finally(() => {
    inflightColorSamples.delete(fullKey);
  });

  inflightColorSamples.set(fullKey, task);
  return task;
}
