import { ZodError } from 'zod';

export function errorHandler(error, _req, res, _next) {
  if (error instanceof ZodError) {
    return res.status(422).json({
      message: 'Validation failed.',
      details: error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message
      }))
    });
  }

  const status = error.status || 500;

  res.status(status).json({
    message: status === 500 ? 'Something went wrong.' : error.message
  });
}

