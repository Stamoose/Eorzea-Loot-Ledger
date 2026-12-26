// Update checker service for Eorzea Loot Ledger
// Checks GitHub releases & electron-updater latest.yml metadata for Stamoose/Eorzea-Loot-Ledger
import { apiFetch } from './apiConfig';

const RAW_ENV_VERSION =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_APP_VERSION
    ? String(import.meta.env.VITE_APP_VERSION)
    : '1.7.3';

export const CURRENT_APP_VERSION = RAW_ENV_VERSION.replace(/^v/i, '').trim() || '1.7.3';
export const GITHUB_REPO = 'Stamoose/Eorzea-Loot-Ledger';
export const UPDATE_LAST_CHECKED_STORAGE_KEY = 'eorzea_loot_ledger_last_update_check';
export const UPDATE_CHECK_COOLDOWN_MS = 5000;
export const UPDATE_MIN_SPINNER_MS = 600;

export function getLastUpdateCheckTimestamp(): number | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(UPDATE_LAST_CHECKED_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function saveLastUpdateCheckTimestamp(timestamp: number = Date.now()): number {
  const safeTimestamp = Number.isFinite(timestamp) && timestamp > 0 ? timestamp : Date.now();
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(UPDATE_LAST_CHECKED_STORAGE_KEY, String(safeTimestamp));
    }
  } catch {
    // Ignore storage quota / restricted environment errors
  }
  return safeTimestamp;
}

export function formatLastCheckedLabel(timestamp: number | null, now: number = Date.now()): string {
  if (!timestamp || !Number.isFinite(timestamp) || timestamp <= 0) {
    return 'Last checked: Never';
  }
  const elapsedMs = now - timestamp;
  if (elapsedMs >= 0 && elapsedMs < 30_000) {
    return 'Last checked: Just now';
  }

  const dateObj = new Date(timestamp);
  const datePart = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(dateObj);
  const timePart = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(dateObj);

  return `Last checked: ${datePart} • ${timePart}`;
}

export interface AppReleaseInfo {
  version: string;
  hasUpdate: boolean;
  releaseName: string;
  releaseNotes: string;
  publishedAt: string;
  downloadUrl: string;
  htmlUrl: string;
  latestYmlUrl?: string;
  isPreRelease?: boolean;
  statusMessage?: string;
}

export interface ParsedSemVer {
  major: number;
  minor: number;
  patch: number;
  prerelease: string[];
}

export function parseSemVer(rawVersion: string): ParsedSemVer {
  const withoutPrefix = String(rawVersion || '')
    .trim()
    .replace(/^v/i, '')
    .split('+')[0]; // Strip build metadata

  const [corePart, ...preParts] = withoutPrefix.split('-');
  const coreNums = (corePart || '0.0.0')
    .split('.')
    .map((segment) => {
      const n = parseInt(segment, 10);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    });

  const prereleaseRaw = preParts.join('-').trim();
  const prerelease = prereleaseRaw ? prereleaseRaw.split('.').filter(Boolean) : [];

  return {
    major: coreNums[0] ?? 0,
    minor: coreNums[1] ?? 0,
    patch: coreNums[2] ?? 0,
    prerelease,
  };
}

export function compareSemVer(a: string, b: string): number {
  const va = parseSemVer(a);
  const vb = parseSemVer(b);

  if (va.major !== vb.major) return va.major > vb.major ? 1 : -1;
  if (va.minor !== vb.minor) return va.minor > vb.minor ? 1 : -1;
  if (va.patch !== vb.patch) return va.patch > vb.patch ? 1 : -1;

  // Release without prerelease tag is newer than prerelease (e.g. 1.3.0 > 1.3.0-beta.1)
  if (va.prerelease.length === 0 && vb.prerelease.length > 0) return 1;
  if (va.prerelease.length > 0 && vb.prerelease.length === 0) return -1;

  const maxPre = Math.max(va.prerelease.length, vb.prerelease.length);
  for (let i = 0; i < maxPre; i++) {
    const pa = va.prerelease[i];
    const pb = vb.prerelease[i];
    if (pa === undefined) return -1;
    if (pb === undefined) return 1;
    const na = /^\d+$/.test(pa) ? Number(pa) : NaN;
    const nb = /^\d+$/.test(pb) ? Number(pb) : NaN;
    if (!Number.isNaN(na) && !Number.isNaN(nb)) {
      if (na !== nb) return na > nb ? 1 : -1;
    } else if (!Number.isNaN(na) && Number.isNaN(nb)) {
      return -1;
    } else if (Number.isNaN(na) && !Number.isNaN(nb)) {
      return 1;
    } else if (pa !== pb) {
      return pa > pb ? 1 : -1;
    }
  }

  return 0;
}

// Compare semantic versions (e.g. "1.3.1" > "1.3.0", "v1.3.0" > "1.2.0", "1.3.0" > "1.3.0-beta.1")
export function isNewerVersion(
  latestVersion: string,
  currentVersion: string = CURRENT_APP_VERSION
): boolean {
  try {
    if (!latestVersion || !latestVersion.trim()) return false;
    return compareSemVer(latestVersion, currentVersion) > 0;
  } catch {
    return false;
  }
}

export async function resolveAppVersion(): Promise<string> {
  try {
    if (typeof window !== 'undefined' && window.electronAPI?.getVersion) {
      const ipcVersion = await window.electronAPI.getVersion();
      if (ipcVersion && String(ipcVersion).trim()) {
        return String(ipcVersion).replace(/^v/i, '').trim();
      }
    }
  } catch {
    // Fallback to Vite-injected package.json version
  }
  return CURRENT_APP_VERSION;
}

export async function checkGitHubForUpdates(
  installedVersion: string = CURRENT_APP_VERSION,
  options?: { force?: boolean }
): Promise<AppReleaseInfo | null> {
  try {
    const querySuffix = options?.force ? '?force=1' : '';
    const response = await apiFetch(`/api/app/latest-release${querySuffix}`);
    if (!response.ok) {
      return null;
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return null;
    }

    const payload = await response.json();
    const fallbackUrl = payload?.htmlUrl || `https://github.com/${GITHUB_REPO}/releases`;

    if (payload?.unpublished) {
      saveLastUpdateCheckTimestamp();
      return {
        version: installedVersion,
        hasUpdate: false,
        releaseName: '',
        releaseNotes: '',
        publishedAt: '',
        downloadUrl: fallbackUrl,
        htmlUrl: fallbackUrl,
        statusMessage: payload.statusMessage || 'No published releases yet',
      };
    }

    if (!payload?.success || !payload?.release) {
      return null;
    }

    const release = payload.release;
    const version = String(release.version || '').trim();
    const hasUpdate = isNewerVersion(version, installedVersion);

    saveLastUpdateCheckTimestamp();

    return {
      version: version || installedVersion,
      hasUpdate,
      releaseName: release.releaseName || version,
      releaseNotes: release.releaseNotes || '',
      publishedAt: release.publishedAt || '',
      downloadUrl: release.downloadUrl || fallbackUrl,
      htmlUrl: release.htmlUrl || fallbackUrl,
      latestYmlUrl: release.latestYmlUrl,
      isPreRelease: Boolean(release.isPreRelease),
    };
  } catch {
    return null;
  }
}

export type NormalizedUpdaterState =
  | 'idle'
  | 'checking'
  | 'available'
  | 'progress'
  | 'downloaded'
  | 'up-to-date'
  | 'error';

export function normalizeUpdaterState(rawStatus?: string): NormalizedUpdaterState {
  switch (rawStatus) {
    case 'checking':
      return 'checking';
    case 'available':
      return 'available';
    case 'progress':
    case 'downloading':
      return 'progress';
    case 'downloaded':
      return 'downloaded';
    case 'up-to-date':
    case 'not-available':
      return 'up-to-date';
    case 'error':
      return 'error';
    default:
      return 'idle';
  }
}

export function formatBytesMB(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '0.0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb < 0.1) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${mb.toFixed(1)} MB`;
}

export function formatTransferSpeed(bytesPerSecond?: number): string {
  if (!bytesPerSecond || !Number.isFinite(bytesPerSecond) || bytesPerSecond <= 0) return '';
  const mbps = bytesPerSecond / (1024 * 1024);
  if (mbps >= 1) return `${mbps.toFixed(1)} MB/s`;
  return `${Math.max(1, Math.round(bytesPerSecond / 1024))} KB/s`;
}

export function hasElectronAutoUpdater(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.electronAPI?.isElectron) &&
    typeof window.electronAPI?.checkForUpdates === 'function' &&
    typeof window.electronAPI?.downloadUpdate === 'function' &&
    typeof window.electronAPI?.quitAndInstall === 'function'
  );
}

