const { AppError } = require('./errorHandler');

// Role guard factory. Use after authenticate:
//   router.post('/products', authenticate, authorize('ADMIN', 'STAFF'), controller.create);
function authorize(...allowedRoles) {
  return function (req, res, next) {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(new AppError(403, 'FORBIDDEN', 'You do not have permission to perform this action'));
    }
    next();
  };
}

module.exports = authorize;
