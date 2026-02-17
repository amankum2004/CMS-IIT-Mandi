import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';


export interface AuthRequest extends Request {
  user?: {
    student_id: string;
    user_uid: string;
    email: string;
  };
}

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production';

// Generate JWT token (longer expiry since no refresh)
export const generateToken = (payload: { student_id: string; user_uid: string; email: string }) => {
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' }); // 24 hour expiry
  return token;
};

// Verify JWT middleware
export const verifyToken = (req: AuthRequest, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ message: 'Access token required' });
      return;
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    const decoded = jwt.verify(token, JWT_SECRET) as { student_id: string; user_uid: string; email: string };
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



