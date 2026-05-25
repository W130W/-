"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUnreadCount = exports.markAsRead = exports.getMyNotifications = void 0;
const db_1 = __importDefault(require("../database/db"));
const getMyNotifications = async (req, res) => {
    const { page = 1, pageSize = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(pageSize);
    const list = await db_1.default.execute({ sql: 'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?', args: [req.user.id, Number(pageSize), offset] });
    const stats = await db_1.default.execute({ sql: 'SELECT COUNT(*) as total, SUM(CASE WHEN is_read=0 THEN 1 ELSE 0 END) as unread FROM notifications WHERE user_id = ?', args: [req.user.id] });
    const s = stats.rows[0];
    res.json({ code: 200, data: { list: list.rows, total: s.total, unread: s.unread || 0 } });
};
exports.getMyNotifications = getMyNotifications;
const markAsRead = async (req, res) => {
    const { id } = req.params;
    if (id === 'all') {
        await db_1.default.execute({ sql: 'UPDATE notifications SET is_read = 1 WHERE user_id = ?', args: [req.user.id] });
    }
    else {
        await db_1.default.execute({ sql: 'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', args: [id, req.user.id] });
    }
    res.json({ code: 200, message: '已标记为已读' });
};
exports.markAsRead = markAsRead;
const getUnreadCount = async (req, res) => {
    try {
        console.log(`[NOTIFICATION] 查询用户 ${req.user.id} 的未读通知`);
        const result = await db_1.default.execute({ sql: 'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0', args: [req.user.id] });
        console.log(`[NOTIFICATION] 查询结果: ${JSON.stringify(result.rows)}`);
        res.json({ code: 200, data: { count: result.rows[0].count } });
        console.log('[NOTIFICATION] 响应已发送');
    }
    catch (err) {
        console.error('[NOTIFICATION ERROR]', err);
        res.status(500).json({ code: 500, message: '服务器错误' });
    }
};
exports.getUnreadCount = getUnreadCount;
