import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthContext } from './authContext.js';
import { apiRequest } from '../api/http.js';

// Only one refresh request may be in flight at a time. The server rotates the refresh token on
// every refresh, so two parallel refreshes with the same cookie would look like token theft
// (reuse detection) and log the user out. React StrictMode runs effects twice in development,
// and several API calls can expire at once, so every caller shares the same pending promise.
let refreshPromise = null;
function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = apiRequest('/api/v1/auth/refresh', { method: 'POST' }).finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // The access token lives only in memory (never localStorage), so injected scripts can't steal it
  // from storage. A page reload loses it, and the httpOnly refresh cookie gets a new one.
  const [accessToken, setAccessToken] = useState(null);
  const [loading, setLoading] = useState(true); // true until we know whether a session exists
  const tokenRef = useRef(null); // latest token for authFetch, without re-creating it on every change

  const applySession = useCallback(({ accessToken: token, user: nextUser }) => {
    tokenRef.current = token;
    setAccessToken(token);
    setUser(nextUser);
  }, []);

  const clearSession = useCallback(() => {
    tokenRef.current = null;
    setAccessToken(null);
    setUser(null);
  }, []);

  // On page load: if the browser has a valid refresh cookie, this restores the session.
  useEffect(() => {
    let active = true;
    refreshSession()
      .then((data) => active && applySession(data))
      .catch(() => active && clearSession()) // no cookie or expired: simply logged out
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [applySession, clearSession]);

  // For protected API calls: adds the access token, and if it has expired,
  // refreshes once and retries the request.
  const authFetch = useCallback(
    async (path, options = {}) => {
      try {
        return await apiRequest(path, { ...options, token: tokenRef.current });
      } catch (err) {
        if (err.status !== 401 || err.code !== 'TOKEN_EXPIRED') throw err;
        try {
          applySession(await refreshSession());
        } catch (refreshErr) {
          clearSession(); // refresh token also invalid: the user must log in again
          throw refreshErr;
        }
        return apiRequest(path, { ...options, token: tokenRef.current });
      }
    },
    [applySession, clearSession]
  );

  const login = useCallback(
    async (email, password) => {
      const data = await apiRequest('/api/v1/auth/login', { method: 'POST', body: { email, password } });
      applySession(data);
      return data.user;
    },
    [applySession]
  );

  // Register doesn't return tokens, so log in right after with the same credentials.
  const register = useCallback(
    async (fields) => {
      await apiRequest('/api/v1/auth/register', { method: 'POST', body: fields });
      return login(fields.email, fields.password);
    },
    [login]
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/v1/auth/logout', { method: 'POST' }); // revokes the token, clears the cookie
    } catch {
      /* server unreachable: still log out locally */
    }
    clearSession();
  }, [clearSession]);

  // Reloads the profile, e.g. after the user edits it.
  const refreshUser = useCallback(async () => {
    const { data } = await authFetch('/api/v1/auth/me');
    setUser(data);
    return data;
  }, [authFetch]);

  const value = useMemo(
    () => ({ user, accessToken, loading, login, register, logout, authFetch, refreshUser }),
    [user, accessToken, loading, login, register, logout, authFetch, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
