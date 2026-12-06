const { Prisma } = require('@prisma/client');

// An error we throw on purpose, carrying the HTTP status and a machine-readable code.
// Usage: throw new AppError(404, 'NOT_FOUND', 'Product not found');
class AppError extends Error {
  constructor(statusCode, code, message) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

// Default codes for errors that only carry a status (e.g. err.status = 404 from older modules).
const CODE_BY_STATUS = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  429: 'TOO_MANY_REQUESTS',
};

// Turns any error into { statusCode, code, message, details? }.
function normalizeError(err) {
  // 1. Our own intentional errors
  if (err instanceof AppError) {
    return { statusCode: err.statusCode, code: err.code, message: err.message };
  }

  // 2. Zod validation errors (checked by name so we don't depend on a specific zod version)
  if (err.name === 'ZodError') {
    return {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      details: err.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    };
  }

  // 3. JWT errors thrown by jsonwebtoken's verify()
  if (err.name === 'TokenExpiredError') {
    return { statusCode: 401, code: 'TOKEN_EXPIRED', message: 'Access token has expired' };
  }
  if (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') {
    return { statusCode: 401, code: 'INVALID_TOKEN', message: 'Invalid access token' };
  }

  // 4. Known Prisma errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const fields = [].concat(err.meta?.target || []).join(', ');
      return {
        statusCode: 409,
        code: 'CONFLICT',
        message: fields ? `A record with this ${fields} already exists` : 'Record already exists',
      };
    }
    if (err.code === 'P2025') {
      return { statusCode: 404, code: 'NOT_FOUND', message: 'Record not found' };
    }
  }

  // 5. File upload errors from multer (e.g. file too large)
  if (err.name === 'MulterError') {
    return { statusCode: 400, code: 'UPLOAD_ERROR', message: err.message };
  }

  // 6. Errors that already carry an HTTP status: our older modules (err.status = 404)
  //    and Express's JSON body parser (status 400 on malformed JSON).
  const status = err.statusCode || err.status;
  if (status >= 400 && status < 500) {
    return {
      statusCode: status,
      code: CODE_BY_STATUS[status] || 'BAD_REQUEST',
      message: err.message || 'Request failed',
    };
  }

  // 7. Anything else is a bug or an outage: hide the internal message from the client.
  return { statusCode: 500, code: 'INTERNAL_ERROR', message: 'Internal Server Error' };
}

// Central error handler: Express recognizes it by its 4 arguments. Mount it after all routes.
function errorHandler(err, req, res, next) {
  // If a response was already partly sent we can't send JSON anymore: let Express close it.
  if (res.headersSent) return next(err);

  const { statusCode, code, message, details } = normalizeError(err);

  if (statusCode >= 500) console.error(err);

  const body = { error: { code, message } };
  if (details) body.error.details = details;
  res.status(statusCode).json(body);
}

// Catch-all for URLs no route matched, so unknown routes also get the JSON error format.
function notFound(req, res, next) {
  next(new AppError(404, 'NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`));
}

module.exports = { AppError, errorHandler, notFound };
