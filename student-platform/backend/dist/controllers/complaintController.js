"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPendingCount = exports.getComplaintStats = exports.markResolved = exports.deleteComplaint = exports.toggleTopComplaint = exports.updateComplaintStatus = exports.replyComplaint = exports.getAllComplaints = exports.getMyComplaintStats = exports.getMyComplaints = exports.getPublicComplaints = exports.createComplaint = void 0;
const db_1 = __importDefault(require("../database/db"));
// 敏感词列表（简单示例，实际可扩展）
const SENSITIVE_WORDS = ['辱骂', '造谣', '攻击', '低俗', '色情', '暴力', 'fuck', 'shit'];
// 问题分类
const CATEGORIES = ['dormitory', 'teaching', 'canteen', 'discipline', 'management', 'other'];
// ==================== 匿名留言模块 ====================
// 学生提交匿名留言
const createComplaint = async (req, res) => {
    const { title, content, category } = req.body;
    // 验证输入
    if (!title?.trim() || !content?.trim()) {
        res.status(400).json({ code: 400, message: '标题和内容不能为空' });
        return;
    }
    if (!CATEGORIES.includes(category)) {
        res.status(400).json({ code: 400, message: '无效的问题分类' });
        return;
    }
    // 敏感词过滤
    const contentLower = content.toLowerCase();
    for (const word of SENSITIVE_WORDS) {
        if (contentLower.includes(word.toLowerCase())) {
            res.status(400).json({ code: 400, message: '内容包含敏感词，请文明用语' });
            return;
        }
    }
    // 获取客户端IP
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    // 检查今日提交数量限制（每个IP每日3条）
    const today = new Date().toISOString().split('T')[0];
    const todayCount = (await db_1.default.execute({
        sql: 'SELECT COUNT(*) as c FROM anonymous_complaints WHERE ip_address = ? AND created_at LIKE ?',
        args: [ip, `${today}%`]
    })).rows[0];
    if (todayCount.c >= 3) {
        res.status(400).json({ code: 400, message: '今日留言已达上限（每日3条），请明天再试' });
        return;
    }
    // 检查重复内容
    const duplicateCheck = (await db_1.default.execute({
        sql: 'SELECT id FROM anonymous_complaints WHERE content = ? AND created_at LIKE ?',
        args: [content, `${today}%`]
    })).rows;
    if (duplicateCheck.length > 0) {
        res.status(400).json({ code: 400, message: '请勿重复提交相同内容' });
        return;
    }
    try {
        const result = await db_1.default.execute({
            sql: 'INSERT INTO anonymous_complaints (title, content, category, school_id, department_id, ip_address, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
            args: [title.trim(), content.trim(), category, req.user?.school_id || null, req.user?.department_id || null, ip, req.user?.id || null]
        });
        res.status(201).json({
            code: 201,
            message: '留言提交成功，感谢您的意见！',
            data: { id: Number(result.lastInsertRowid) }
        });
    }
    catch (e) {
        console.error('[ERROR] createComplaint:', e);
        console.error('[ERROR] createComplaint - user:', req.user);
        console.error('[ERROR] createComplaint - body:', req.body);
        res.status(500).json({ code: 500, message: e.message || '提交失败' });
    }
};
exports.createComplaint = createComplaint;
// 学生查看公共留言墙（已公开回复的留言）
const getPublicComplaints = async (req, res) => {
    const { page = 1, pageSize = 20 } = req.query;
    const result = await db_1.default.execute({
        sql: `SELECT c.*, u.real_name as reply_by_name 
          FROM anonymous_complaints c 
          LEFT JOIN users u ON c.reply_by = u.id
          WHERE c.status = 'replied' AND c.reply_type = 'public' AND c.is_deleted = 0
          ORDER BY c.is_top DESC, c.replied_at DESC
          LIMIT ? OFFSET ?`,
        args: [Number(pageSize), (Number(page) - 1) * Number(pageSize)]
    });
    res.json({ code: 200, data: result.rows });
};
exports.getPublicComplaints = getPublicComplaints;
// 学生查看自己提交的留言
const getMyComplaints = async (req, res) => {
    const { page = 1, pageSize = 20 } = req.query;
    const result = await db_1.default.execute({
        sql: `SELECT c.*, u.real_name as reply_by_name 
          FROM anonymous_complaints c 
          LEFT JOIN users u ON c.reply_by = u.id
          WHERE c.user_id = ? AND c.is_deleted = 0
          ORDER BY c.created_at DESC
          LIMIT ? OFFSET ?`,
        args: [req.user?.id, Number(pageSize), (Number(page) - 1) * Number(pageSize)]
    });
    res.json({ code: 200, data: result.rows });
};
exports.getMyComplaints = getMyComplaints;
// 学生获取自己的留言统计
const getMyComplaintStats = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            res.status(400).json({ code: 400, message: '用户ID不能为空' });
            return;
        }
        // 统计各状态数量
        const statusStats = (await db_1.default.execute({
            sql: `SELECT status, COUNT(*) as count 
            FROM anonymous_complaints 
            WHERE user_id = ? AND is_deleted = 0 
            GROUP BY status`,
            args: [userId]
        })).rows;
        // 未解决数量（is_resolved = 0）
        const unresolvedCount = (await db_1.default.execute({
            sql: `SELECT COUNT(*) as count 
            FROM anonymous_complaints 
            WHERE user_id = ? AND is_deleted = 0 AND is_resolved = 0`,
            args: [userId]
        })).rows[0];
        // 已解决数量
        const resolvedCount = (await db_1.default.execute({
            sql: `SELECT COUNT(*) as count 
            FROM anonymous_complaints 
            WHERE user_id = ? AND is_deleted = 0 AND is_resolved = 1`,
            args: [userId]
        })).rows[0];
        res.json({
            code: 200,
            data: {
                status_stats: statusStats,
                unresolved_count: unresolvedCount.count || 0,
                resolved_count: resolvedCount.count || 0
            }
        });
    }
    catch (e) {
        console.error('[ERROR] getMyComplaintStats:', e);
        res.status(500).json({ code: 500, message: '获取统计数据失败' });
    }
};
exports.getMyComplaintStats = getMyComplaintStats;
// 校长查看所有留言
const getAllComplaints = async (req, res) => {
    const { page = 1, pageSize = 20, status, category } = req.query;
    let sql = `SELECT c.*, u.real_name as reply_by_name 
             FROM anonymous_complaints c 
             LEFT JOIN users u ON c.reply_by = u.id
             WHERE c.school_id = ? AND c.is_deleted = 0`;
    const args = [req.user?.school_id];
    if (status && status !== 'all') {
        sql += ' AND c.status = ?';
        args.push(status);
    }
    if (category && category !== 'all') {
        sql += ' AND c.category = ?';
        args.push(category);
    }
    sql += ' ORDER BY c.is_top DESC, c.created_at DESC LIMIT ? OFFSET ?';
    args.push(Number(pageSize), (Number(page) - 1) * Number(pageSize));
    const result = await db_1.default.execute({ sql, args });
    res.json({ code: 200, data: result.rows });
};
exports.getAllComplaints = getAllComplaints;
// 校长回复留言
const replyComplaint = async (req, res) => {
    const { id } = req.params;
    const { reply_content, reply_type } = req.body;
    if (!reply_content?.trim()) {
        res.status(400).json({ code: 400, message: '回复内容不能为空' });
        return;
    }
    if (!['public', 'private'].includes(reply_type)) {
        res.status(400).json({ code: 400, message: '无效的回复类型' });
        return;
    }
    await db_1.default.execute({
        sql: 'UPDATE anonymous_complaints SET status = ?, reply_content = ?, reply_type = ?, reply_by = ?, replied_at = datetime(\'now\',\'localtime\') WHERE id = ?',
        args: ['replied', reply_content.trim(), reply_type, req.user?.id, id]
    });
    res.json({ code: 200, message: '回复成功' });
};
exports.replyComplaint = replyComplaint;
// 校长更新留言状态
const updateComplaintStatus = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    if (!['pending', 'replied', 'archived', 'resolved'].includes(status)) {
        res.status(400).json({ code: 400, message: '无效的状态值' });
        return;
    }
    await db_1.default.execute({
        sql: 'UPDATE anonymous_complaints SET status = ? WHERE id = ?',
        args: [status, id]
    });
    res.json({ code: 200, message: '状态更新成功' });
};
exports.updateComplaintStatus = updateComplaintStatus;
// 校长置顶留言
const toggleTopComplaint = async (req, res) => {
    const { id } = req.params;
    const current = (await db_1.default.execute({
        sql: 'SELECT is_top FROM anonymous_complaints WHERE id = ?',
        args: [id]
    })).rows[0];
    await db_1.default.execute({
        sql: 'UPDATE anonymous_complaints SET is_top = ? WHERE id = ?',
        args: [current.is_top ? 0 : 1, id]
    });
    res.json({ code: 200, message: current.is_top ? '已取消置顶' : '已置顶' });
};
exports.toggleTopComplaint = toggleTopComplaint;
// 校长删除留言（软删除）
const deleteComplaint = async (req, res) => {
    const { id } = req.params;
    await db_1.default.execute({
        sql: 'UPDATE anonymous_complaints SET is_deleted = 1 WHERE id = ?',
        args: [id]
    });
    res.json({ code: 200, message: '已删除' });
};
exports.deleteComplaint = deleteComplaint;
// 学生标记问题解决状态
const markResolved = async (req, res) => {
    const { id } = req.params;
    const { is_resolved } = req.body;
    // 验证该留言属于当前用户
    const complaint = (await db_1.default.execute({
        sql: 'SELECT user_id FROM anonymous_complaints WHERE id = ?',
        args: [id]
    })).rows[0];
    if (!complaint || complaint.user_id !== req.user?.id) {
        res.status(403).json({ code: 403, message: '无权操作此留言' });
        return;
    }
    await db_1.default.execute({
        sql: 'UPDATE anonymous_complaints SET is_resolved = ?, status = ? WHERE id = ?',
        args: [is_resolved ? 1 : 0, is_resolved ? 'resolved' : 'replied', id]
    });
    res.json({ code: 200, message: is_resolved ? '已标记为解决' : '已标记为未解决' });
};
exports.markResolved = markResolved;
// 获取统计数据
const getComplaintStats = async (req, res) => {
    try {
        const schoolId = req.user?.school_id;
        if (!schoolId) {
            res.status(400).json({ code: 400, message: '您还没有分配学校，请联系管理员' });
            return;
        }
        // 本月留言数量
        const monthStart = new Date();
        monthStart.setDate(1);
        monthStart.setHours(0, 0, 0, 0);
        const monthStr = monthStart.toISOString().split('T')[0];
        const monthCount = (await db_1.default.execute({
            sql: 'SELECT COUNT(*) as c FROM anonymous_complaints WHERE school_id = ? AND created_at >= ? AND is_deleted = 0',
            args: [schoolId, monthStr]
        })).rows[0];
        // 各状态数量
        const statusStats = (await db_1.default.execute({
            sql: `SELECT status, COUNT(*) as count 
            FROM anonymous_complaints 
            WHERE school_id = ? AND is_deleted = 0 
            GROUP BY status`,
            args: [schoolId]
        })).rows;
        // 各类问题占比
        const categoryStats = (await db_1.default.execute({
            sql: `SELECT category, COUNT(*) as count 
            FROM anonymous_complaints 
            WHERE school_id = ? AND is_deleted = 0 
            GROUP BY category`,
            args: [schoolId]
        })).rows;
        // 高频问题排行（按内容关键词统计）
        const topIssues = (await db_1.default.execute({
            sql: `SELECT category, COUNT(*) as count 
            FROM anonymous_complaints 
            WHERE school_id = ? AND is_deleted = 0 
            GROUP BY category 
            ORDER BY count DESC LIMIT 5`,
            args: [schoolId]
        })).rows;
        // 待回复数量（超过24小时未回复）
        const pendingCount = (await db_1.default.execute({
            sql: `SELECT COUNT(*) as c 
            FROM anonymous_complaints 
            WHERE school_id = ? AND status = 'pending' AND is_deleted = 0 
            AND created_at < datetime('now', '-1 day')`,
            args: [schoolId]
        })).rows[0];
        res.json({
            code: 200,
            data: {
                month_count: monthCount.c,
                status_stats: statusStats,
                category_stats: categoryStats,
                top_issues: topIssues,
                pending_overdue: pendingCount.c
            }
        });
    }
    catch (e) {
        console.error('[ERROR] getComplaintStats:', e);
        res.status(500).json({ code: 500, message: '获取统计数据失败' });
    }
};
exports.getComplaintStats = getComplaintStats;
// 获取待处理数量（用于红点提醒）
const getPendingCount = async (req, res) => {
    try {
        const schoolId = req.user?.school_id;
        if (!schoolId) {
            res.status(400).json({ code: 400, message: '您还没有分配学校，请联系管理员' });
            return;
        }
        const count = (await db_1.default.execute({
            sql: 'SELECT COUNT(*) as c FROM anonymous_complaints WHERE school_id = ? AND status = ? AND is_deleted = 0',
            args: [schoolId, 'pending']
        })).rows[0];
        res.json({ code: 200, data: { count: count.c } });
    }
    catch (e) {
        console.error('[ERROR] getPendingCount:', e);
        res.status(500).json({ code: 500, message: '获取待处理数量失败' });
    }
};
exports.getPendingCount = getPendingCount;
