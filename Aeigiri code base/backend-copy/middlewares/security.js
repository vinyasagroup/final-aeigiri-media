/**
 * Middleware: Security headers
 */
export const securityHeaders = (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
};

/**
 * Middleware: Request logging
 */
export const requestLogger = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const color = res.statusCode >= 400 ? '\x1b[31m' : '\x1b[32m';
    const reset = '\x1b[0m';
    
    console.log(
      `${color}${res.statusCode}${reset} ${req.method} ${req.path} - ${duration}ms`
    );
  });
  
  next();
};

/**
 * Configure app-level settings
 */
export const configureApp = (app) => {
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
};
