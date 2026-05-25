"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRole = exports.authenticate = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const db_1 = __importDefault(require("../database/db"));
// JWT 密钥 - 固定值确保签发和验证一致
const JWT_SECRET = process.env.JWT_SECRET || 'xuebuhui_jwt_secret_2024_fixed';
const authenticate = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({ code: 401, message: '未登录，请先登录' });
        return;
    }
    const token = authHeader.split(' ')[1];
    try {
        const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        console.log(`[AUTH] 解码用户ID: ${decoded.id}, 用户名: ${decoded.username}`);
        const userRow = (await db_1.default.execute({
            sql: 'SELECT direction, school_id, department_id FROM users WHERE id = ?',
            args: [decoded.id]
        })).rows[0];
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
    }
    catch (err) {
        console.error('[AUTH ERROR]', err);
        res.status(401).json({ code: 401, message: 'Token 无效或已过期' });
    }
};
exports.authenticate = authenticate;
const requireRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            res.status(403).json({ code: 403, message: '权限不足' });
            return;
        }
        next();
    };
};
exports.requireRole = requireRole;
