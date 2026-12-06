// Base URL of the GameZone API. Set VITE_API_URL in client/.env (e.g. the Railway URL) for production.
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

// Error thrown for any non-2xx response, carrying the API's { error: { code, message, details } } body.
export class ApiError extends Error {
  constructor(status, error = {}) {
    super(error.message || 'Something went wrong. Please try again.');
    this.status = status;
    this.code = error.code;
    this.details = error.details || [];
  }
}

// One place for every API call:
// - credentials: 'include' sends and stores the httpOnly refresh cookie across domains
// - token (optional) adds "Authorization: Bearer <accessToken>"
export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, { code: 'NETWORK_ERROR', message: 'Cannot reach the server. Check your connection.' });
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error);
  return data;
}

// Turns the API's validation details [{ path, message }] into { fieldName: message }.
export function fieldErrorsFrom(err) {
  const errors = {};
  for (const { path, message } of err.details || []) {
    if (path && !errors[path]) errors[path] = message;
  }
  return errors;
}
