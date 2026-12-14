export const TOKEN_STORAGE_KEY = 'deltashield_auth_token';

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string, public details?: unknown) {
    super(message);
    this.name = 'ApiError';
  }
}

interface ApiRequestOptions extends RequestInit {
  timeoutMs?: number;
}

export async function apiRequest<T>(
  url: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const token =
    typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_STORAGE_KEY) : null;

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const { timeoutMs, ...fetchOptions } = options;
  const controller = timeoutMs ? new AbortController() : null;
  const abort = () => controller?.abort(options.signal?.reason);
  let timedOut = false;
  if (options.signal?.aborted) abort();
  else if (controller) options.signal?.addEventListener('abort', abort, { once: true });
  const timer = controller ? setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs) : undefined;

  try {
    const res = await fetch(url, {
      ...fetchOptions,
      signal: controller?.signal ?? options.signal,
      headers,
    });

    const text = await res.text();
    let data: unknown = {};
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = { error: text };
      }
    }

    if (!res.ok) {
      const errMsg =
        typeof data === 'object' && data !== null && 'error' in data
          ? String((data as { error: unknown }).error)
          : `Request failed with status ${res.status}`;
      const code = typeof data === 'object' && data !== null && 'code' in data && typeof data.code === 'string'
        ? data.code : undefined;
      throw new ApiError(errMsg, res.status, code, data);
    }

    return data as T;
  } catch (error) {
    if (timedOut) throw new ApiError('অনুরোধের সময়সীমা শেষ হয়েছে। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।', 408, 'REQUEST_TIMEOUT');
    throw error;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    options.signal?.removeEventListener('abort', abort);
  }
}
