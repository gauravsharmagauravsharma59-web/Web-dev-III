const API_BASE = '/api';

export function getStoredToken() {
  return localStorage.getItem('cartcraft_token');
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('cartcraft_token', token);
  } else {
    localStorage.removeItem('cartcraft_token');
  }
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = { message: 'Unexpected server response.' };
  }

  if (!response.ok) {
    const err = new Error(data.message || `Request failed (${response.status})`);
    err.status = response.status;
    err.errors = data.errors;
    throw err;
  }

  return data;
}
