// Update checker service for Eorzea Loot Ledger
// Checks GitHub releases for Stamoose/Eorzea-Loot-Ledger

export const CURRENT_APP_VERSION = '1.0.10';
export const GITHUB_REPO = 'Stamoose/Eorzea-Loot-Ledger';

export interface AppReleaseInfo {
  version: string;
  hasUpdate: boolean;
  releaseName: string;
  releaseNotes: string;
  publishedAt: string;
  downloadUrl: string;
  htmlUrl: string;
  isPreRelease?: boolean;
}

// Compare semantic versions (e.g. "1.0.5" > "1.0.4", "v1.1.0" > "1.0.4")
export function isNewerVersion(latestVersion: string, currentVersion: string = CURRENT_APP_VERSION): boolean {
  try {
    const cleanLatest = latestVersion.replace(/^v/i, '').trim();
    const cleanCurrent = currentVersion.replace(/^v/i, '').trim();

    const latestParts = cleanLatest.split('.').map((p) => parseInt(p, 10) || 0);
    const currentParts = cleanCurrent.split('.').map((p) => parseInt(p, 10) || 0);

    const maxLength = Math.max(latestParts.length, currentParts.length);

    for (let i = 0; i < maxLength; i++) {
      const l = latestParts[i] || 0;
      const c = currentParts[i] || 0;
      if (l > c) return true;
      if (l < c) return false;
    }
    return false;
  } catch {
    return false;
  }
}

export async function checkGitHubForUpdates(): Promise<AppReleaseInfo | null> {
  try {
    const response = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, {
      headers: {
        Accept: 'application/vnd.github.v3+json',
      },
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const tagName: string = data.tag_name || data.name || '';
    const cleanVersion = tagName.replace(/^v/i, '').trim();

    const hasUpdate = isNewerVersion(cleanVersion, CURRENT_APP_VERSION);

    // Look for Windows installer asset
    let downloadUrl = data.html_url || `https://github.com/${GITHUB_REPO}/releases`;
    if (data.assets && Array.isArray(data.assets)) {
      const exeAsset = data.assets.find((a: { name?: string; browser_download_url?: string }) => 
        a.name && (a.name.endsWith('.exe') || a.name.includes('SETUP'))
      );
      if (exeAsset && exeAsset.browser_download_url) {
        downloadUrl = exeAsset.browser_download_url;
      }
    }

    return {
      version: cleanVersion || tagName,
      hasUpdate,
      releaseName: data.name || tagName,
      releaseNotes: data.body || '',
      publishedAt: data.published_at || new Date().toISOString(),
      downloadUrl,
      htmlUrl: data.html_url || `https://github.com/${GITHUB_REPO}/releases`,
      isPreRelease: data.prerelease,
    };
  } catch (err) {
    console.warn('Unable to query GitHub for latest release:', err);
    return null;
  }
}
