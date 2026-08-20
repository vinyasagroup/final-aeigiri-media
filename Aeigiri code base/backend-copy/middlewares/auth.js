import jwt from 'jsonwebtoken';

const ADMIN_COOKIE_NAME = 'news_admin_session';
const JWT_SECRET = process.env.JWT_SECRET || process.env.ADMIN_SESSION_SECRET || 'local-dev-jwt-secret';

/**
 * Parse cookies from request header
 */
const parseCookies = (cookieHeader = '') =>
  cookieHeader.split(';').reduce((cookies, pair) => {
    const [rawKey, ...rawValue] = pair.split('=');
    const key = rawKey?.trim();
    if (!key) return cookies;
    const value = rawValue.join('=').trim();
    cookies[key] = decodeURIComponent(value);
    return cookies;
  }, {});

/**
 * Middleware: Verify admin session via JWT
 */
export const authMiddleware = (req, res, next) => {
  try {
    let token = null;

    // 1. Check Authorization header: Bearer <token>
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }

    // 2. Fallback to cookie
    if (!token && req.headers.cookie) {
      const cookies = parseCookies(req.headers.cookie);
      token = cookies[ADMIN_COOKIE_NAME];
    }

    if (!token) {
      req.user = null;
      return next();
    }

    // Verify JWT
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
      if (err) {
        console.error('JWT Verification Error:', err.message);
        
        // If the token was from a cookie and is invalid, clear it
        if (req.headers.cookie) {
          const cookies = parseCookies(req.headers.cookie);
          if (cookies[ADMIN_COOKIE_NAME] === token) {
            res.clearCookie(ADMIN_COOKIE_NAME, { path: '/' });
          }
        }
        
        req.user = null;
        return next();
      }

      req.user = decoded;
      next();
    });
  } catch (error) {
    console.error('Auth middleware error:', error);
    req.user = null;
    next();
  }
};

/**
 * Middleware: Require admin authentication
 */
export const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(401).json({ error: 'Admin authentication required' });
  }
  next();
};

/**
 * Middleware: Require admin or area_manager authentication
 */
export const requireAdminOrAreaManager = (req, res, next) => {
  if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'area_manager')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
};

