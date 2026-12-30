const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const TOKEN_STORAGE_KEY = 'sweety_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export class ApiError extends Error {
  constructor(message, status, errors = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError('Unable to reach the server. Please make sure the API is running.', 0);
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json();
  }

  if (!response.ok) {
    const message = payload?.error || `Request failed (${response.status}).`;
    throw new ApiError(message, response.status, payload?.errors || null);
  }

  return payload;
}

export const api = {
  auth: {
    register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
    login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
    me: () => request('/auth/me'),
  },
  readings: {
    list: ({ page = 1, limit = 20, date = '' } = {}) => {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (date) params.set('date', date);
      return request(`/readings?${params.toString()}`);
    },
    create: (body) => request('/readings', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/readings/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    remove: (id) => request(`/readings/${id}`, { method: 'DELETE' }),
  },
  reports: {
    get: (date) => {
      const params = new URLSearchParams();
      if (date) params.set('date', date);
      const query = params.toString();
      return request(`/reports${query ? `?${query}` : ''}`);
    },
  },
};
