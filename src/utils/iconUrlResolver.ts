import { getApiUrl } from '../services/apiConfig';

/**
 * Base CDN URL for custom remastered FFXIV item & action icons.
 */
export const CUSTOM_ICON_CDN_BASE =
  'https://cdn.jsdelivr.net/gh/Stamoose/Eorzea-Loot-Icons@main/icons';

/**
 * Shared session-wide set of icon URLs (custom CDN or remote fallback) that failed to load,
 * so missing icon overrides or dead CDN URLs are only tried once per session.
 */
export const failedItemIconUrls = new Set<string>();

/**
 * Extracts the numeric FFXIV icon ID (without leading zeros) from:
 * - Custom CDN icon paths (`https://cdn.jsdelivr.net/gh/Stamoose/Eorzea-Loot-Icons@main/icons/030703.png`)
 * - Legacy local icon paths (`/icons/030703.png` or `/icons/30703.png`)
 * - XIVAPI v2 asset URLs (`ui/icon/030000/030703_hr1.tex`, URL-encoded or plain)
 * - XIVAPI v1 icon URLs (`/i/030000/030703.png`)
 * - GarlandTools item icon URLs (`/files/icons/item/30703.png`)
 * - Same-origin `/api/icon?id=30703` or `/api/icon?path=...` proxy URLs
 */
export function extractIconId(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  const localMatch = trimmed.match(/(?:^|\/)icons\/0*(\d+)\.png(?:[?#].*)?$/i);
  if (localMatch && localMatch[1]) return localMatch[1];

  const v2Match = trimmed.match(
    /ui(?:%2F|\/)icon(?:%2F|\/)\d{6}(?:(?:%2F|\/)[a-z]{2,4})?(?:%2F|\/)0*(\d+)(?:_hr1)?\.tex/i
  );
  if (v2Match && v2Match[1]) return v2Match[1];

  const v1Match = trimmed.match(/\/i\/\d{6}\/(?:hq\/)?0*(\d+)\.png/i);
  if (v1Match && v1Match[1]) return v1Match[1];

  const gtMatch = trimmed.match(/\/files\/icons\/item\/(?:t\/)?0*(\d+)\.png/i);
  if (gtMatch && gtMatch[1]) return gtMatch[1];

  const proxyIdMatch = trimmed.match(/\/api\/icon\?(?:[^#]*&)?id=0*(\d+)/i);
  if (proxyIdMatch && proxyIdMatch[1]) return proxyIdMatch[1];

  return null;
}

/**
 * Formats an FFXIV numeric icon ID into the standard 6-digit zero-padded string (e.g. "030703").
 */
export function formatPaddedIconId(iconId?: string | number | null): string | null {
  if (iconId === null || iconId === undefined) return null;
  const numericStr =
    typeof iconId === 'number'
      ? String(Math.floor(iconId))
      : /^\d+$/.test(iconId.trim())
      ? iconId.trim()
      : extractIconId(iconId);
  if (!numericStr) return null;
  const iconNum = parseInt(numericStr, 10);
  if (isNaN(iconNum) || iconNum <= 0) return null;
  return String(iconNum).padStart(6, '0');
}

/**
 * Resolves the custom remastered CDN icon URL
 * (`https://cdn.jsdelivr.net/gh/Stamoose/Eorzea-Loot-Icons@main/icons/{paddedId}.png`)
 * from an icon ID or remote icon URL.
 */
export function getLocalIconUrl(iconIdOrUrl?: string | number | null): string | null {
  const padded = formatPaddedIconId(iconIdOrUrl);
  return padded ? `${CUSTOM_ICON_CDN_BASE}/${padded}.png` : null;
}

/**
 * Builds the canonical XIVAPI v2 icon URL for an FFXIV numeric icon ID.
 */
export function buildXivapiIconUrl(iconId: string | number, hr1 = true): string | null {
  const padded = formatPaddedIconId(iconId);
  if (!padded) return null;
  const iconNum = parseInt(padded, 10);
  const folder = String(Math.floor(iconNum / 1000) * 1000).padStart(6, '0');
  const suffix = hr1 ? '_hr1' : '';
  return `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(
    `ui/icon/${folder}/${padded}${suffix}.tex`
  )}&format=png`;
}

/**
 * Builds an ordered list of candidate icon URLs for rendering an FFXIV item/action icon:
 * 1. Custom remastered CDN icon (`https://cdn.jsdelivr.net/gh/Stamoose/Eorzea-Loot-Icons@main/icons/${paddedIconId}.png`) FIRST
 * 2. Original/primary XIVAPI URL (if provided and distinct)
 * 3. Standard XIVAPI v2 _hr1 -> /api/icon proxy -> XIVAPI v2 -> XIVAPI v1 -> GarlandTools
 *
 * Any URL present in `failedUrls` (defaults to `failedItemIconUrls`) is filtered out.
 */
export function buildIconLoadOrder(
  primaryUrlOrId?: string | number | null,
  failedUrls: Set<string> = failedItemIconUrls
): string[] {
  if (primaryUrlOrId === null || primaryUrlOrId === undefined) return [];

  const isNumericInput =
    typeof primaryUrlOrId === 'number' || /^\d+$/.test(String(primaryUrlOrId).trim());
  const rawStr = String(primaryUrlOrId).trim();
  if (!rawStr) return [];

  const iconIdStr = isNumericInput ? rawStr : extractIconId(rawStr);
  const padded = formatPaddedIconId(iconIdStr);

  if (!padded) {
    return failedUrls.has(rawStr) ? [] : [rawStr];
  }

  const iconNum = parseInt(padded, 10);
  const folder = String(Math.floor(iconNum / 1000) * 1000).padStart(6, '0');
  const customCdnUrl = `${CUSTOM_ICON_CDN_BASE}/${padded}.png`;

  const rawCandidates: (string | null)[] = [
    customCdnUrl,
    !isNumericInput && rawStr !== customCdnUrl && !rawStr.startsWith('/icons/') ? rawStr : null,
    `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(
      `ui/icon/${folder}/${padded}_hr1.tex`
    )}&format=png`,
    getApiUrl(`/api/icon?id=${iconNum}`),
    `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(
      `ui/icon/${folder}/${padded}.tex`
    )}&format=png`,
    `https://xivapi.com/i/${folder}/${padded}.png`,
    `https://www.garlandtools.org/files/icons/item/${iconNum}.png`,
  ];

  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const candidate of rawCandidates) {
    if (!candidate || seen.has(candidate)) continue;
    seen.add(candidate);
    if (!failedUrls.has(candidate)) {
      ordered.push(candidate);
    }
  }
  return ordered;
}
