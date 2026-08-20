import multer from 'multer';

/**
 * Middleware: Error handler for express and multer
 */
export const errorHandler = (error, req, res, next) => {
  const MAX_REQUEST_BODY_SIZE = process.env.MAX_REQUEST_BODY_SIZE || '2mb';

  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Malformed JSON payload.',
    });
  }

  if (error?.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'Payload Too Large',
      message: `Request exceeds the configured limit (${MAX_REQUEST_BODY_SIZE}).`,
    });
  }

  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        error: 'Payload Too Large',
        message: 'Uploaded image exceeds the 12MB per-file limit.',
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        error: 'Too Many Files',
        message: 'Too many files uploaded.',
      });
    }
  }

  if (error?.message === 'Only image uploads are allowed') {
    return res.status(400).json({ error: error.message });
  }

  if (error?.code === 'ENOENT') {
    return res.status(404).json({ error: 'File not found' });
  }

  console.error('Unhandled API error:', error);
  res.status(500).json({ error: 'Internal Server Error' });
};

/**
 * Middleware: 404 handler
 */
export const notFoundHandler = (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Endpoint ${req.method} ${req.path} does not exist`,
  });
};

/**
 * Middleware: Validate JSON request body
 */
export const validateJsonBody = (req, res, next) => {
  if (!(req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH')) {
    return next();
  }

  // Allow upload and form endpoints.
  if (req.is('multipart/form-data') || req.is('application/x-www-form-urlencoded')) {
    return next();
  }

  // Allow bodyless POST calls such as logout.
  const hasBody = Number(req.headers['content-length'] || 0) > 0 || Boolean(req.headers['transfer-encoding']);
  if (!hasBody) {
    return next();
  }

  if (!req.is('application/json')) {
    return res.status(415).json({
      error: 'Unsupported Media Type',
      message: 'Content-Type must be application/json',
    });
  }

  next();
};
