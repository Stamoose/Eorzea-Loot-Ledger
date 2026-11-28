// Update checker service for Eorzea Loot Ledger
// Checks GitHub releases & electron-updater latest.yml metadata for Stamoose/Eorzea-Loot-Ledger
import { apiFetch } from './apiConfig';

const RAW_ENV_VERSION =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_APP_VERSION
    ? String(import.meta.env.VITE_APP_VERSION)
    : '1.3.2';

export const CURRENT_APP_VERSION = RAW_ENV_VERSION.replace(/^v/i, '').trim() || '1.3.2';
export const GITHUB_REPO = 'Stamoose/Eorzea-Loot-Ledger';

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
