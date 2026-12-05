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

export const METADATA_FETCH_TIMEOUT_MS = 4000;

export async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit = {},
  timeoutMs: number = METADATA_FETCH_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const externalSignal = init.signal;
  const onExternalAbort = () => controller.abort();

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    globalThis.clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const url = getApiUrl(path);
  return fetch(url, init);
}

export async function apiFetchWithTimeout(
  path: string,
  init: RequestInit = {},
  timeoutMs: number = METADATA_FETCH_TIMEOUT_MS
): Promise<Response> {
  return fetchWithTimeout(getApiUrl(path), init, timeoutMs);
}

export function createApiEventSource(path: string): EventSource {
  const url = getApiUrl(path);
  return new EventSource(url);
}
