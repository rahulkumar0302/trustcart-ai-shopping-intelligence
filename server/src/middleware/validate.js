import { AppError } from '../utils/errors.js';

export function validate({ body, query, params } = {}) {
  return (req, _res, next) => {
    try {
      if (body) {
        req.body = body.parse(req.body);
      }
      if (query) {
        req.query = query.parse(req.query);
      }
      if (params) {
        req.params = params.parse(req.params);
      }
      next();
    } catch (err) {
      if (err?.issues) {
        const formatted = err.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        }));
        return next(new AppError('Request validation failed', 400, 'VALIDATION_ERROR', formatted));
      }
      next(err);
    }
  };
}
