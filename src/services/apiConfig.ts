/**
 * Centralized API URL and fetch configuration
 * Ensures seamless compatibility whether running in web browser (relative path)
 * or inside Electron desktop packaging (file:// protocol pointing to localhost:3000 embedded server).
 */

export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const isFileProtocol = window.location.protocol === 'file:' || window.location.href.startsWith('file:');
    const isNullOrigin = !window.location.origin || window.location.origin === 'null';
    if (isFileProtocol || isNullOrigin) {
      return 'http://127.0.0.1:3000';
    }
  }
  return '';
}

export function getApiUrl(path: string): string {
  const base = getApiBaseUrl();
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return base ? `${base}${cleanPath}` : cleanPath;
}

export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const url = getApiUrl(path);
  return fetch(url, init);
}

export function createApiEventSource(path: string): EventSource {
  const url = getApiUrl(path);
  return new EventSource(url);
}
