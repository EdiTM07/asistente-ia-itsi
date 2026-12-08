import { ENV } from '../../config/env.js';
import { ApiError } from './api-error.js';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/** @type {Set<() => void>} */
const unauthorizedListeners = new Set();

/**
 * Registers a callback invoked whenever the API responds with HTTP 401.
 * @param {() => void} listener
 * @returns {() => void} unsubscribe function
 */
export function onApiUnauthorized(listener) {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

/**
 * Builds an absolute or base-prefixed API URL.
 * @param {string} path
 * @param {string} baseUrl
 * @returns {string}
 */
function resolveUrl(path, baseUrl) {
  if (/^https?:\/\//.test(path)) {
    return path;
  }
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}

/**
 * Creates a fetch-based HTTP client speaking exclusively with `/api/v1` (cookie auth + CSRF header).
 * @param {{ baseUrl?: string, fetchImpl?: typeof fetch }} [options]
 */
export function createHttpClient({ baseUrl = ENV.apiBaseUrl, fetchImpl = globalThis.fetch } = {}) {
  /**
   * @param {string} path
   * @param {{ method?: string, body?: unknown, headers?: Record<string, string>, signal?: AbortSignal, notifyUnauthorized?: boolean, responseType?: 'json'|'text'|'blob' }} [options]
   */
  async function request(
    path,
    {
      method = 'GET',
      body,
      headers = {},
      signal,
      notifyUnauthorized = true,
      responseType = 'json',
    } = {},
  ) {
    const upperMethod = method.toUpperCase();
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    /** @type {Record<string, string>} */
    const requestHeaders = { ...headers };

    if (MUTATING_METHODS.has(upperMethod)) {
      requestHeaders['X-Requested-With'] = 'XMLHttpRequest';
    }
    if (body !== undefined && !isFormData && !requestHeaders['Content-Type']) {
      requestHeaders['Content-Type'] = 'application/json';
    }

    let response;
    try {
      response = await fetchImpl(resolveUrl(path, baseUrl), {
        method: upperMethod,
        credentials: 'include',
        headers: requestHeaders,
        body:
          body === undefined
            ? undefined
            : isFormData
              ? /** @type {FormData} */ (body)
              : JSON.stringify(body),
        signal,
      });
    } catch {
      throw new ApiError({
        status: 0,
        code: 'NETWORK_ERROR',
        message: 'No se pudo conectar con el servidor. Verifica tu conexión e intenta nuevamente.',
      });
    }

    if (!response.ok) {
      let parsed = null;
      try {
        parsed = await response.json();
      } catch {
        parsed = null;
      }

      if (response.status === 401 && notifyUnauthorized) {
        for (const listener of unauthorizedListeners) {
          listener();
        }
      }

      const apiErr = parsed?.error;
      throw new ApiError({
        status: response.status,
        code: apiErr?.code || 'HTTP_ERROR',
        message: apiErr?.message || 'Ocurrió un error al procesar la solicitud.',
        details: Array.isArray(apiErr?.details) ? apiErr.details : [],
        requestId: apiErr?.requestId || null,
      });
    }

    if (response.status === 204) {
      return null;
    }
    if (responseType === 'text') {
      return response.text();
    }
    if (responseType === 'blob') {
      return response.blob();
    }
    return response.json();
  }

  return {
    request,
    get: (path, opts) => request(path, { ...opts, method: 'GET' }),
    post: (path, body, opts) => request(path, { ...opts, method: 'POST', body }),
    put: (path, body, opts) => request(path, { ...opts, method: 'PUT', body }),
    patch: (path, body, opts) => request(path, { ...opts, method: 'PATCH', body }),
    delete: (path, opts) => request(path, { ...opts, method: 'DELETE' }),
  };
}

export const httpClient = createHttpClient();
