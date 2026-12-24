const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
const getResponseCache = new Map();
const pendingGetRequests = new Map();
let cachedPlayerId = null;

export function getCachedApiData(path) {
  return getResponseCache.get(path);
}

export function clearApiCache() {
  getResponseCache.clear();
  pendingGetRequests.clear();
  cachedPlayerId = null;
}

function cacheResponse(path, data) {
  if (path === '/api/me') {
    const nextPlayerId = data?.player?.id || null;
    if (cachedPlayerId && nextPlayerId && cachedPlayerId !== nextPlayerId) {
      getResponseCache.clear();
    }
    cachedPlayerId = nextPlayerId;
  }

  getResponseCache.set(path, data);
}

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function performApiRequest(path, options) {
  const { useCache = true, ...fetchOptions } = options;
  const headers = new Headers(fetchOptions.headers || {});
  let body = fetchOptions.body;

  if (body !== undefined && body !== null && !(body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...fetchOptions,
      headers,
      body,
      credentials: 'same-origin',
    });
  } catch {
    throw new ApiError('Cannot reach Sornelo. Check that the API server is running.', 0, 'NETWORK_ERROR');
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) {
      getResponseCache.clear();
      cachedPlayerId = null;
    }
    throw new ApiError(data.message || 'The request could not be completed.', response.status, data.code);
  }

  if (useCache && (fetchOptions.method || 'GET').toUpperCase() === 'GET') {
    cacheResponse(path, data);
  }

  return data;
}

export function apiRequest(path, options = {}) {
  if ((options.method || 'GET').toUpperCase() !== 'GET') {
    return performApiRequest(path, options);
  }

  if (options.useCache === false) return performApiRequest(path, options);

  const pendingRequest = pendingGetRequests.get(path);
  if (pendingRequest) return pendingRequest;

  const request = performApiRequest(path, options);
  pendingGetRequests.set(path, request);
  request.then(
    () => { if (pendingGetRequests.get(path) === request) pendingGetRequests.delete(path); },
    () => { if (pendingGetRequests.get(path) === request) pendingGetRequests.delete(path); },
  );
  return request;
}
