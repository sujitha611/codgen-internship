import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getJwtSecret } from '../config/env.js';
import { isValidObjectId } from '../utils/validators.js';

/**
 * Verify Authorization: Bearer <token> and attach the authenticated user to req.user.
 */
export async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      return res
        .status(401)
        .json({ error: 'Authentication required. Missing Bearer token.' });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res
        .status(401)
        .json({ error: 'Authentication required. Empty token.' });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    if (!decoded?.userId || !isValidObjectId(String(decoded.userId))) {
      return res.status(401).json({ error: 'Invalid authentication token.' });
    }

    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({ error: 'User account not found.' });
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error?.name === 'TokenExpiredError') {
      return res
        .status(401)
        .json({ error: 'Session expired. Please log in again.' });
    }
    if (error?.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid authentication token.' });
    }
    return next(error);
  }
}
