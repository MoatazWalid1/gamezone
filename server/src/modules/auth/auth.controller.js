const authService = require('./auth.service');
const { registerSchema, loginSchema } = require('./auth.schemas');

const REFRESH_COOKIE = 'refreshToken';

// Frontend (Vercel/Netlify) and API (Railway) are on different domains in production,
// so the cookie must be SameSite=None + Secure there. Locally, Lax over plain http.
// path limits the cookie to /api/v1/auth: the browser never sends it to other routes.
function cookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true, // JavaScript in the page can't read it (protects against XSS theft)
    sameSite: isProduction ? 'none' : 'lax',
    secure: isProduction,
    path: '/api/v1/auth',
  };
}

function setRefreshCookie(res, token) {
  res.cookie(REFRESH_COOKIE, token, { ...cookieOptions(), maxAge: authService.REFRESH_TOKEN_TTL_MS });
}

function clearRefreshCookie(res) {
  // Must use the same options as when it was set, or the browser keeps the cookie.
  res.clearCookie(REFRESH_COOKIE, cookieOptions());
}

async function register(req, res, next) {
  try {
    const data = registerSchema.parse(req.body); // throws ZodError -> 400 via errorHandler
    const user = await authService.register(data);
    res.status(201).json({ data: user });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const credentials = loginSchema.parse(req.body);
    const { accessToken, refreshToken, user } = await authService.login(credentials);
    setRefreshCookie(res, refreshToken);
    res.json({ accessToken, user });
  } catch (err) {
    next(err);
  }
}

async function refresh(req, res, next) {
  try {
    const { accessToken, refreshToken, user } = await authService.refresh(req.cookies[REFRESH_COOKIE]);
    setRefreshCookie(res, refreshToken);
    res.json({ accessToken, user });
  } catch (err) {
    // A refresh token that was rejected is useless: remove it from the browser.
    if (err.statusCode === 401) clearRefreshCookie(res);
    next(err);
  }
}

async function logout(req, res, next) {
  try {
    await authService.logout(req.cookies[REFRESH_COOKIE]);
    clearRefreshCookie(res);
    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}

async function me(req, res, next) {
  try {
    const user = await authService.getMe(req.user.id); // req.user set by authenticate
    res.json({ data: user });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, refresh, logout, me };
