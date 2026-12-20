import jwt from 'jsonwebtoken';
import User from '../models/User.js';

/**
 * Verify JWT bearer token and attach req.user.
 */
export async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication token required' });
    }
    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'smartgym_dev_secret');
    const user = await User.findById(decoded.id);
    if (!user || user.status === 'inactive') {
      return res.status(401).json({ message: 'User account is unavailable or inactive' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired authentication token' });
  }
}

/**
 * Restrict route access to specific user roles.
 */
export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Access forbidden for your role' });
    }
    next();
  };
}
