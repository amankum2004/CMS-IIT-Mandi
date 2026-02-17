import jwt from 'jsonwebtoken';
import { Response, NextFunction ,Request } from "express";

export interface AuthenticatedRequest extends Request {
  user?: {
    iid: string;
    email: string;
    [key: string]: any;
  };
}
const JWT_SECRET = 'your-super-secret-jwt-key-change-this-in-production';

// Generate JWT token (longer expiry since no refresh)
export const generateToken = (payload: any) => {
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' }); // 24 hour expiry
  return token;
};

// Verify JWT middleware
export const verifyToken = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ message: 'Access token required' });
      return;
    }
    
    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ message: 'Token expired, please login again' });
      return;
    }
    
    res.status(401).json({ message: 'Invalid token' });
    return;
  }
};

// Default export for backwards compatibility
export default verifyToken;