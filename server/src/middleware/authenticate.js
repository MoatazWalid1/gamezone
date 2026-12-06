const jwt = require('jsonwebtoken');
const { AppError } = require('./errorHandler');

// Protects a route: requires "Authorization: Bearer <access token>".
// On success sets req.user = { id, role }; otherwise passes a 401 to the error handler.
function authenticate(req, res, next) {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) {
    // Server misconfiguration, not the client's fault -> 500
    return next(new Error('JWT_ACCESS_SECRET is not configured'));
  }

  // Expect exactly two parts: "Bearer" (any letter case, per RFC 6750) and the token.
  const parts = (req.headers.authorization || '').split(' ');
  const [scheme, token] = parts;
  if (parts.length !== 2 || scheme.toLowerCase() !== 'bearer' || !token) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
  }

  try {
    // Pin the algorithm so a token signed with a different algorithm is rejected.
    // Expired or tampered tokens throw, and the error handler maps them to 401.
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });

    const id = Number(payload.sub);
    // User ids are positive integers; the role must be a non-empty string.
    if (!Number.isInteger(id) || id <= 0 || typeof payload.role !== 'string' || !payload.role) {
      return next(new AppError(401, 'INVALID_TOKEN', 'Invalid access token'));
    }

    req.user = { id, role: payload.role };
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = authenticate;
