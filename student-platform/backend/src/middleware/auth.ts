import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import db from '../database/db';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    username: string;
    role: 'student' | 'teacher' | 'admin' | 'principal' | 'department_head';
    real_name: string;
    direction?: string | null;
    school_id?: number | null;
    department_id?: number | null;
  };
}

// JWT 密钥 - 固定值确保签发和验证一致
const JWT_SECRET = process.env.JWT_SECRET || 'xuebuhui_jwt_secret_2024_fixed';

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ code: 401, message: '未登录，请先登录' });
    return;
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    console.log(`[AUTH] 解码用户ID: ${decoded.id}, 用户名: ${decoded.username}`);
    const userRow = (await db.execute({
      sql: 'SELECT direction, school_id, department_id FROM users WHERE id = ?',
      args: [decoded.id]
    })).rows[0] as any;
    console.log(`[AUTH] 查询用户结果: ${JSON.stringify(userRow)}`);
    req.user = {
      id: decoded.id,
      username: decoded.username,
      role: decoded.role,
      real_name: decoded.real_name,
      direction: userRow?.direction || null,
      school_id: userRow?.school_id || null,
      department_id: userRow?.department_id || null,
    };
    next();
  } catch (err) {
    console.error('[AUTH ERROR]', err);
    res.status(401).json({ code: 401, message: 'Token 无效或已过期' });
  }
};

export const requireRole = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ code: 403, message: '权限不足' });
      return;
    }
    next();
  };
};
